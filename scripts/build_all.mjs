#!/usr/bin/env node
// Syncs packages/sly-eligibility-kit into site/lib and builds/checks all three WWAW networks
// using the official cognizant-ai-labs/agentic-web build_network.mjs script.

import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const checkOnly = process.argv.includes("--check");

const SPEC_DIR = process.env.AGENTIC_WEB_SPEC_DIR
  ? path.resolve(process.env.AGENTIC_WEB_SPEC_DIR)
  : path.join(ROOT, "agentic-web-spec");
const BUILD_SCRIPT = path.join(SPEC_DIR, "skills", "agentify-website", "scripts", "build_network.mjs");

if (!existsSync(BUILD_SCRIPT)) {
  console.error(
    `Missing official build_network.mjs at ${BUILD_SCRIPT}.\n`
      + "Clone https://github.com/cognizant-ai-labs/agentic-web into ./agentic-web-spec or set AGENTIC_WEB_SPEC_DIR.",
  );
  process.exit(1);
}

// 1. Sync reusable kit modules into site/lib/
if (!checkOnly) {
  const libDir = path.join(ROOT, "site", "lib");
  mkdirSync(libDir, { recursive: true });
  for (const file of ["index.js", "sly-proof-evaluator.js", "egress-guard.js"]) {
    copyFileSync(
      path.join(ROOT, "packages", "sly-eligibility-kit", file),
      path.join(libDir, file),
    );
  }
}

// 2. Build / check all 3 sites
const sites = [
  {
    name: "BlindScreen Participant Desk",
    hocon: path.join(ROOT, "site", "blindscreen_desk.hocon"),
    manifest: path.join(ROOT, "site", "agent-manifest.json"),
  },
  {
    name: "Bloomsbury Neuroimaging Lab (Demo)",
    hocon: path.join(ROOT, "site", "labs", "neuroimaging", "neuroimaging_lab.hocon"),
    manifest: path.join(ROOT, "site", "labs", "neuroimaging", "agent-manifest.json"),
  },
  {
    name: "Bloomsbury Speech & Language Lab (Demo)",
    hocon: path.join(ROOT, "site", "labs", "speech", "speech_language_lab.hocon"),
    manifest: path.join(ROOT, "site", "labs", "speech", "agent-manifest.json"),
  },
];

let failed = false;
for (const s of sites) {
  console.log(`\n=== ${checkOnly ? "Checking" : "Building"}: ${s.name} ===`);
  const args = [BUILD_SCRIPT, s.hocon, "--manifest", s.manifest];
  if (checkOnly) args.push("--check");
  const res = spawnSync(process.execPath, args, { stdio: "inherit" });
  if (res.status !== 0) {
    failed = true;
  }
}

if (failed) {
  console.error("\nOne or more networks failed official build_network.mjs checks.");
  process.exit(1);
}
console.log(`\nAll 3 Open Agentic Web networks ${checkOnly ? "passed --check" : "built cleanly"}!`);
