#!/usr/bin/env node
// Local 3-origin static server for testing true cross-origin Consent Cards and Action Bridges
// without leaking BYOK cookies across ports (following agentify-website/references/linking.md):
//   - BlindScreen Participant Desk : http://127.0.0.1:8080/
//   - Neuroimaging Lab (Demo Peer) : http://localhost:8081/
//   - Speech & Lang Lab (Demo Peer): http://[::1]:8082/
//
// Builds a clean temporary multi-origin copy in .tmp_multi_origin/ so the committed production
// GitHub Pages URLs inside site/ stay untouched.

import http from "node:http";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TMP_ROOT = path.join(ROOT, ".tmp_multi_origin");
const SPEC_BUILD = path.join(
  ROOT,
  "agentic-web-spec",
  "skills",
  "agentify-website",
  "scripts",
  "build_network.mjs",
);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".hocon": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
};

const CORS_FILES = new Set([
  "agent-manifest.json",
  "links.json",
  "agent-mcp.json",
  "nsdeploy.json",
  "nsdeploy-agent.json",
]);

function prepareMultiOriginCopy(deskPort = 8080, neuroPort = 8081, speechPort = 8082) {
  rmSync(TMP_ROOT, { recursive: true, force: true });
  mkdirSync(TMP_ROOT, { recursive: true });
  const deskDir = path.join(TMP_ROOT, "desk");
  cpSync(path.join(ROOT, "site"), deskDir, { recursive: true });

  const neuroOrigin = `http://localhost:${neuroPort}`;
  const speechOrigin = `http://[::1]:${speechPort}`;
  const neuroUrl = `${neuroOrigin}/neuroimaging_lab`;
  const speechUrl = `${speechOrigin}/speech_language_lab`;

  const hoconPath = path.join(deskDir, "blindscreen_desk.hocon");
  let hocon = readFileSync(hoconPath, "utf8");
  hocon = hocon.replace(/"https?:\/\/[^"]+\/neuroimaging_lab"/g, `"${neuroUrl}"`);
  hocon = hocon.replace(/"https?:\/\/[^"]+\/speech_language_lab"/g, `"${speechUrl}"`);
  hocon = hocon.replace(/ask [A-Za-z0-9_]*neuroimaging_lab without/, "ask neuroimaging_lab without");
  hocon = hocon.replace(/ask [A-Za-z0-9_]*speech_language_lab without/, "ask speech_language_lab without");
  const { writeFileSync } = requireFs();
  writeFileSync(hoconPath, hocon);

  const manifestPath = path.join(deskDir, "agent-manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  manifest.allowed_peers = [neuroOrigin, speechOrigin];
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

  if (existsSync(SPEC_BUILD)) {
    const res = spawnSync(
      process.execPath,
      [SPEC_BUILD, hoconPath, "--manifest", manifestPath],
      { stdio: "pipe", encoding: "utf8" },
    );
    if (res.status !== 0) {
      throw new Error(`Multi-origin desk build failed:\n${res.stdout}\n${res.stderr}`);
    }
  }

  return {
    deskDir,
    neuroDir: path.join(deskDir, "labs", "neuroimaging"),
    speechDir: path.join(deskDir, "labs", "speech"),
    urls: {
      desk: `http://127.0.0.1:${deskPort}/`,
      neuro: `${neuroOrigin}/`,
      speech: `${speechOrigin}/`,
      neuroNetwork: neuroUrl,
      speechNetwork: speechUrl,
      deskNetwork: `http://127.0.0.1:${deskPort}/blindscreen_desk`,
    },
  };
}

import { writeFileSync as fsWriteFileSync } from "node:fs";
function requireFs() {
  return { writeFileSync: fsWriteFileSync };
}

function createStaticServer(rootDir, host, port) {
  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || "/", `http://${req.headers.host || "127.0.0.1"}`);
    let relPath = decodeURIComponent(reqUrl.pathname);
    if (relPath.endsWith("/")) relPath += "index.html";
    const fullPath = path.resolve(rootDir, `.${relPath}`);
    if (!fullPath.startsWith(path.resolve(rootDir))) {
      res.writeHead(403, { "Content-Type": "text/plain" });
      res.end("Forbidden");
      return;
    }
    if (!existsSync(fullPath) || statSync(fullPath).isDirectory()) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not found");
      return;
    }
    const base = path.basename(fullPath);
    const ext = path.extname(fullPath);
    const headers = {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": "no-store",
    };
    if (CORS_FILES.has(base) || base.endsWith(".network.json")) {
      headers["Access-Control-Allow-Origin"] = "*";
    }
    if (base === "sandbox-worker.js") {
      headers["Content-Security-Policy"] =
        "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'";
    }
    res.writeHead(200, headers);
    res.end(readFileSync(fullPath));
  });

  return new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(port, host, () => resolve(server));
  });
}

export async function startMultiOriginServers({ deskPort = 8080, neuroPort = 8081, speechPort = 8082 } = {}) {
  const prep = prepareMultiOriginCopy(deskPort, neuroPort, speechPort);
  const deskServer = await createStaticServer(prep.deskDir, "127.0.0.1", deskPort);
  const neuroServer = await createStaticServer(prep.neuroDir, "127.0.0.1", neuroPort);
  const speechServer = await createStaticServer(prep.speechDir, "::1", speechPort);
  return {
    ...prep,
    async close() {
      await Promise.all([
        new Promise((r) => deskServer.close(r)),
        new Promise((r) => neuroServer.close(r)),
        new Promise((r) => speechServer.close(r)),
      ]);
      rmSync(TMP_ROOT, { recursive: true, force: true });
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const srv = await startMultiOriginServers();
  console.log("BlindScreen 3-Origin Local Server running (separate origins = real runtime Consent Cards):");
  console.log(`  Participant Desk : ${srv.urls.desk}`);
  console.log(`  Neuroimaging Lab : ${srv.urls.neuro}  (network: ${srv.urls.neuroNetwork})`);
  console.log(`  Speech & Lang Lab: ${srv.urls.speech}  (network: ${srv.urls.speechNetwork})`);
  console.log("\nPress Ctrl+C to stop.");
  process.on("SIGINT", async () => {
    await srv.close();
    process.exit(0);
  });
}
