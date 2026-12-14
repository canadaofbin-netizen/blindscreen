#!/usr/bin/env node
// Real Chromium (CDP) end-to-end verification + screenshot capture for BlindScreen.
// Uses shared Chrome CDP via cdp_tab_manager.py when present (single background tab, released once at end),
// or launches local headless Chrome when run on a developer's own laptop.

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startMultiOriginServers } from "./serve_multi_origin.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SHOTS_DIR = path.join(ROOT, "screenshots");
mkdirSync(SHOTS_DIR, { recursive: true });

const TAB_MANAGER = path.join(os.homedir(), ".local/bin/cdp_tab_manager.py");
const LEASE_OWNER = "blindscreen-v2-verify";

async function trySharedChrome(initialUrl) {
  try {
    const r = await fetch("http://127.0.0.1:9222/json/version");
    if (!r.ok || !existsSync(TAB_MANAGER)) return null;
  } catch {
    return null;
  }
  const acq = spawnSync(
    TAB_MANAGER,
    ["acquire", "--owner", LEASE_OWNER, "--url", "about:blank", "--background", "--ttl", "180"],
    { encoding: "utf8" },
  );
  if (acq.status !== 0) {
    throw new Error(`cdp_tab_manager acquire failed: ${acq.stderr || acq.stdout}`);
  }
  const info = JSON.parse(acq.stdout.trim());
  const targetId = info.target_id || info.id;
  const targets = await (await fetch("http://127.0.0.1:9222/json/list")).json();
  const target = targets.find((t) => t.id === targetId);
  if (!target?.webSocketDebuggerUrl) {
    throw new Error(`Could not find webSocketDebuggerUrl for target ${targetId}`);
  }
  return {
    wsUrl: target.webSocketDebuggerUrl,
    cleanup() {
      spawnSync(TAB_MANAGER, ["release", "--owner", LEASE_OWNER], { stdio: "ignore" });
    },
  };
}

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    path.join(os.homedir(), ".cache/ms-playwright/chromium-1248/chrome-linux64/chrome"),
  ].filter(Boolean);
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  throw new Error("Could not locate Chrome/Chromium binary. Set CHROME_BIN.");
}

async function waitForJson(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return await r.json();
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function startLocalHeadlessChrome() {
  const chromeBin = findChromeBinary();
  const tmpProfile = path.join(os.tmpdir(), `blindscreen-cdp-${Date.now()}`);
  const debugPort = 19229;
  const chrome = spawn(
    chromeBin,
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${tmpProfile}`,
      "--window-size=1440,900",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  const targets = await waitForJson(`http://127.0.0.1:${debugPort}/json/list`);
  const pageTarget = targets.find((t) => t.type === "page") || targets[0];
  return {
    wsUrl: pageTarget.webSocketDebuggerUrl,
    cleanup() {
      chrome.kill("SIGTERM");
      rmSync(tmpProfile, { recursive: true, force: true });
    },
  };
}

class SimpleCDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", () => resolve());
      this.ws.addEventListener("error", (e) => reject(e));
    });
    this.ws.addEventListener("message", (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) fn(msg.params);
      }
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }

  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(
        `Page eval exception: ${res.exceptionDetails.exception?.description || res.exceptionDetails.text}`,
      );
    }
    return res.result?.value;
  }

  async screenshot(filename) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    const outPath = path.join(SHOTS_DIR, filename);
    writeFileSync(outPath, Buffer.from(data, "base64"));
    console.log(`  Saved screenshot: screenshots/${filename}`);
    return outPath;
  }

  close() {
    this.ws.close();
  }
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const srv = await startMultiOriginServers({ deskPort: 18480, neuroPort: 18481, speechPort: 18482 });
let session = null;
let cdp = null;

try {
  session = (await trySharedChrome(srv.urls.desk)) || (await startLocalHeadlessChrome());
  cdp = new SimpleCDP(session.wsUrl);

  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];

  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Network.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  cdp.on("Runtime.consoleAPICalled", (p) => {
    if (p.type === "error") {
      const msg = (p.args || []).map((a) => a.value ?? a.description ?? "").join(" ");
      consoleErrors.push(msg);
    }
  });
  cdp.on("Runtime.exceptionThrown", (p) => {
    pageErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || "unknown");
  });
  cdp.on("Network.responseReceived", (p) => {
    if (p.response.status >= 400 && !p.response.url.endsWith("favicon.ico")) {
      httpErrors.push(`${p.response.status} ${p.response.url}`);
    }
  });

  // 1) Load Main Participant Desk
  console.log(`1) Opening Participant Desk: ${srv.urls.desk}`);
  await cdp.send("Page.navigate", { url: srv.urls.desk });
  await sleep(1600);

  const deskCheck = await cdp.eval(`(async () => {
    const appEl = document.querySelector("#agent-app");
    const rows = document.querySelectorAll("#screening-tbody tr").length;
    const eligibleRows = document.querySelectorAll("#screening-tbody .pill-pass").length;
    const ineligibleRows = document.querySelectorAll("#screening-tbody .pill-fail").length;
    const booted = Boolean(appEl && appEl.classList.contains("ns-composed-app") && window.__nsweb?.engine);
    const settingsText = document.querySelector("#agent-app")?.textContent || "";
    return {
      rows,
      eligibleRows,
      ineligibleRows,
      booted,
      hasOtari: settingsText.includes("Otari"),
      hasOpenRouter: settingsText.includes("OpenRouter"),
    };
  })()`);
  console.log("  Desk state:", JSON.stringify(deskCheck));
  if (!deskCheck.booted || deskCheck.rows !== 6 || deskCheck.eligibleRows !== 4 || deskCheck.ineligibleRows !== 2) {
    console.error("  consoleErrors:", consoleErrors);
    console.error("  pageErrors:", pageErrors);
    console.error("  httpErrors:", httpErrors);
    const bodySnippet = await cdp.eval(`document.body?.innerText?.slice(0, 400) || ""`);
    console.error("  location/body:", await cdp.eval(`location.href`), bodySnippet);
    throw new Error(`Unexpected desk initial state: ${JSON.stringify(deskCheck)}`);
  }

  await cdp.screenshot("01_desk_vault_and_screening.png");

  // 2) Live 3-Origin Cross-Origin resolveRemote() + Hidden-Frame Action Bridge test in real Chrome!
  console.log("2) Testing REAL 3-origin engine.resolveRemote() + Action Bridge iframes in Chrome...");
  const remoteCheck = await cdp.eval(`(async () => {
    const engine = window.__nsweb.engine;
    const neuroSession = await engine.resolveRemote(${JSON.stringify(srv.urls.neuroNetwork)}, [], null);
    const speechSession = await engine.resolveRemote(${JSON.stringify(srv.urls.speechNetwork)}, [], null);
    const neuroActions = engine.actions.catalog({ base: new URL(${JSON.stringify(srv.urls.neuroNetwork)}).origin, network: "neuroimaging_lab" }).map(a => a.name);
    const speechActions = engine.actions.catalog({ base: new URL(${JSON.stringify(srv.urls.speechNetwork)}).origin, network: "speech_language_lab" }).map(a => a.name);
    const neuroEntry = engine.actions.catalog({ base: new URL(${JSON.stringify(srv.urls.neuroNetwork)}).origin, network: "neuroimaging_lab" }).find(a => a.name === "get_lab_state");
    const plan = engine.actions.prepare({ kind: "action", action: neuroEntry.ref, arguments: {} });
    const bridgeReceipts = await engine.actions.execute(plan, async () => true, "browser-verify");
    return {
      neuroLoaded: neuroSession?.network?.name,
      speechLoaded: speechSession?.network?.name,
      neuroActions,
      speechActions,
      bridgeStudyCount: bridgeReceipts?.[0]?.result?.studyCount,
      bridgeStatus: bridgeReceipts?.[0]?.status,
    };
  })()`);
  console.log("  3-origin bridge result:", JSON.stringify(remoteCheck));
  if (
    remoteCheck.neuroLoaded !== "neuroimaging_lab"
    || remoteCheck.speechLoaded !== "speech_language_lab"
    || remoteCheck.bridgeStudyCount !== 3
    || remoteCheck.bridgeStatus !== "succeeded"
  ) {
    throw new Error(`Cross-origin bridge verification failed: ${JSON.stringify(remoteCheck)}`);
  }

  // 3) Scroll to Matrix + open Informed-Consent Confirmation Dialog on speech-bilingual-sin
  console.log("3) Opening Informed-Consent Confirmation Dialog & signing Web Crypto receipt...");
  await cdp.eval(`(() => {
    const btn = document.querySelector('.btn-enroll[data-study-id="speech-bilingual-sin"]');
    btn.scrollIntoView({ block: "center" });
    btn.click();
  })()`);
  await sleep(500);
  const dialogText = await cdp.eval(`document.querySelector("dialog.assistant-review")?.textContent || ""`);
  if (!dialogText.includes("Sign this minimal-disclosure enrollment receipt?") || !dialogText.includes("0 raw fields shared")) {
    throw new Error(`Confirmation dialog missing expected content: ${dialogText.slice(0, 200)}`);
  }
  await cdp.screenshot("02_informed_consent_dialog.png");

  // Confirm the dialog -> sign receipt -> verify intact + trigger Egress Guard leak block
  await cdp.eval(`(() => {
    const dlg = document.querySelector("dialog.assistant-review");
    const confirmBtn = Array.from(dlg.querySelectorAll("button")).find(b => b.textContent.includes("Sign blind enrollment receipt"));
    confirmBtn.click();
  })()`);
  await sleep(700);

  await cdp.eval(`(() => {
    document.querySelector(".btn-verify-receipt")?.click();
    document.querySelector("#btn-test-leak-block")?.click();
  })()`);
  await sleep(500);

  const securityCheck = await cdp.eval(`(() => {
    const verifyText = document.querySelector(".verify-output")?.textContent || "";
    const alertText = document.querySelector("#egress-alert")?.textContent || "";
    const logCount = document.querySelectorAll("#egress-log li").length;
    document.querySelector("#security-heading")?.scrollIntoView({ block: "start" });
    return { verifyText, alertText, logCount };
  })()`);
  console.log("  Security & receipt check:", JSON.stringify(securityCheck));
  if (!securityCheck.verifyText.includes("VERIFIED") || !securityCheck.alertText.includes("BLOCKED")) {
    throw new Error(`Security check failed: ${JSON.stringify(securityCheck)}`);
  }
  await sleep(250);
  await cdp.screenshot("03_egress_firewall_and_receipt.png");

  // Also test 1-byte tamper detection
  const tamperText = await cdp.eval(`(async () => {
    document.querySelector(".btn-tamper-receipt")?.click();
    await new Promise(r => setTimeout(r, 250));
    return document.querySelector(".verify-output")?.textContent || "";
  })()`);
  console.log("  1-byte tamper result:", tamperText);
  if (!tamperText.includes("TAMPER DETECTED")) {
    throw new Error(`Expected tamper detection, got: ${tamperText}`);
  }

  // 4) Trigger Recorded Demo Walkthrough + Safe Consent Card + open AI Model Settings
  console.log("4) Opening Recorded Demo Walkthrough + Live Consent Card + Otari BYOK panel...");
  await cdp.eval(`(() => {
    document.querySelector("#btn-recorded-demo")?.click();
    document.querySelector("#btn-test-safe-consent")?.click();
    const settingsSummary = document.querySelector("#agent-app details summary");
    if (settingsSummary && !settingsSummary.parentElement.open) settingsSummary.click();
    document.querySelector("#assistant-heading")?.scrollIntoView({ block: "start" });
  })()`);
  await sleep(800);

  const assistantCheck = await cdp.eval(`(() => {
    const recVisible = !document.querySelector("#recorded-demo-drawer")?.hidden;
    const consentCard = document.querySelector("#ns-msgs .ns-consent")?.textContent || "";
    const washoutText = document.querySelector("#washout-panel")?.textContent || "";
    return {
      recVisible,
      hasConsentCard: consentCard.includes("Bloomsbury Neuroimaging Lab"),
      hasWashoutConflict: washoutText.includes("SLEEP_PROTOCOL_SEPARATION_REQUIRED"),
    };
  })()`);
  console.log("  Assistant + Recorded Demo + Consent Card check:", JSON.stringify(assistantCheck));
  if (!assistantCheck.recVisible || !assistantCheck.hasConsentCard || !assistantCheck.hasWashoutConflict) {
    throw new Error(`Assistant check failed: ${JSON.stringify(assistantCheck)}`);
  }
  await cdp.screenshot("04_runtime_assistant_and_consent_card.png");

  // 5) Visit Peer Lab 1 on its separate origin -> verify boot + capture screenshot
  console.log(`5) Opening Peer Lab 1: ${srv.urls.neuro}`);
  await cdp.send("Page.navigate", { url: srv.urls.neuro });
  await sleep(1400);
  const lab1Check = await cdp.eval(`(() => ({
    cards: document.querySelectorAll("#study-list .lab-card").length,
    booted: Boolean(document.querySelector("#agent-app.ns-composed-app")),
  }))()`);
  console.log("  Neuroimaging Lab check:", JSON.stringify(lab1Check));
  if (lab1Check.cards !== 3 || !lab1Check.booted) {
    throw new Error(`Neuro Lab check failed: ${JSON.stringify(lab1Check)}`);
  }
  await cdp.screenshot("05_peer_neuroimaging_lab.png");

  // 6) Visit Peer Lab 2 on its separate origin -> verify boot
  console.log(`6) Opening Peer Lab 2: ${srv.urls.speech}`);
  await cdp.send("Page.navigate", { url: srv.urls.speech });
  await sleep(1400);
  const lab2Check = await cdp.eval(`(() => ({
    cards: document.querySelectorAll("#study-list .lab-card").length,
    booted: Boolean(document.querySelector("#agent-app.ns-composed-app")),
  }))()`);
  console.log("  Speech Lab check:", JSON.stringify(lab2Check));
  if (lab2Check.cards !== 3 || !lab2Check.booted) {
    throw new Error(`Speech Lab check failed: ${JSON.stringify(lab2Check)}`);
  }

  console.log("\n=== Browser Error Audit ===");
  console.log("  Console errors:", consoleErrors.length, consoleErrors);
  console.log("  Page exceptions:", pageErrors.length, pageErrors);
  console.log("  HTTP >=400 errors:", httpErrors.length, httpErrors);

  if (consoleErrors.length || pageErrors.length || httpErrors.length) {
    throw new Error("Browser verification recorded runtime/network errors.");
  }
  console.log("\nALL CHROME E2E VERIFICATION CHECKS PASSED!");
} finally {
  if (cdp) cdp.close();
  if (session) session.cleanup();
  await srv.close();
}
