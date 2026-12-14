#!/usr/bin/env node
// Updates peer lab URLs, tool names, link_labels, and allowed_peers in site/blindscreen_desk.hocon
// and site/agent-manifest.json, then rebuilds with official build_network.mjs.
//
// Examples:
//   Single GitHub Pages repo:
//     node scripts/configure_origins.mjs --base https://USERNAME.github.io/blindscreen
//   Multi-origin (GitHub Pages desk + Cloudflare Pages labs):
//     node scripts/configure_origins.mjs \
//       --neuro https://blindscreen-neuro-lab.pages.dev \
//       --speech https://blindscreen-speech-lab.pages.dev

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function parseArgs(argv) {
  const out = { base: null, neuro: null, speech: null, outDir: path.join(ROOT, "site") };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--base") out.base = argv[++i];
    else if (a === "--neuro") out.neuro = argv[++i];
    else if (a === "--speech") out.speech = argv[++i];
    else if (a === "--site-dir") out.outDir = path.resolve(argv[++i]);
  }
  return out;
}

function trimSlash(url) {
  return String(url || "").replace(/\/+$/, "");
}

function safeToolNameFromUrl(networkUrl) {
  const u = new URL(networkUrl);
  const segs = u.pathname.replace(/^\/+|\/+$/g, "");
  return segs.replace(/[^A-Za-z0-9_]/g, "_").replace(/^_+/, "").slice(0, 60);
}

const opts = parseArgs(process.argv.slice(2));
if (!opts.base && (!opts.neuro || !opts.speech)) {
  console.error(
    "Usage:\n"
      + "  node scripts/configure_origins.mjs --base https://<user>.github.io/<repo>\n"
      + "  node scripts/configure_origins.mjs --neuro https://<neuro-origin> --speech https://<speech-origin>",
  );
  process.exit(2);
}

const neuroBase = trimSlash(opts.neuro || `${trimSlash(opts.base)}/labs/neuroimaging`);
const speechBase = trimSlash(opts.speech || `${trimSlash(opts.base)}/labs/speech`);

const neuroUrl = `${neuroBase}/neuroimaging_lab`;
const speechUrl = `${speechBase}/speech_language_lab`;

const neuroTool = safeToolNameFromUrl(neuroUrl);
const speechTool = safeToolNameFromUrl(speechUrl);

const allowedOrigins = [...new Set([new URL(neuroUrl).origin, new URL(speechUrl).origin])];

// Rewrite blindscreen_desk.hocon deterministically
const hoconPath = path.join(opts.outDir, "blindscreen_desk.hocon");
let hocon = readFileSync(hoconPath, "utf8");

hocon = hocon.replace(
  /"https?:\/\/[^"]+\/neuroimaging_lab"/g,
  `"${neuroUrl}"`,
);
hocon = hocon.replace(
  /"https?:\/\/[^"]+\/speech_language_lab"/g,
  `"${speechUrl}"`,
);
hocon = hocon.replace(
  /ask [A-Za-z0-9_]*neuroimaging_lab without/,
  `ask ${neuroTool} without`,
);
hocon = hocon.replace(
  /ask [A-Za-z0-9_]*speech_language_lab without/,
  `ask ${speechTool} without`,
);
writeFileSync(hoconPath, hocon);

// Rewrite agent-manifest.json
const manifestPath = path.join(opts.outDir, "agent-manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
manifest.allowed_peers = allowedOrigins;
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

console.log("Configured origins:");
console.log(`  Neuroimaging peer : ${neuroUrl} (tool: ${neuroTool})`);
console.log(`  Speech peer       : ${speechUrl} (tool: ${speechTool})`);
console.log(`  allowed_peers     : ${allowedOrigins.join(", ")}`);

const res = spawnSync(process.execPath, [path.join(ROOT, "scripts", "build_all.mjs")], { stdio: "inherit" });
process.exit(res.status ?? 1);
