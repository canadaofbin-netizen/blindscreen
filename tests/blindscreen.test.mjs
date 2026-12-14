import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

import { StubDocument } from "./stub_document.mjs";
import { StubElement } from "./stub_element.mjs";
import { ScriptedModel } from "./scripted_model.mjs";

function runNodeAsync(args) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => { stdout += d.toString(); });
    child.stderr.on("data", (d) => { stderr += d.toString(); });
    child.on("close", (code) => resolve({ status: code, stdout, stderr }));
  });
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE_DIR = path.join(ROOT, "site");
const BASE_URL = "http://127.0.0.1:8080/";

// Install lightweight DOM stand-ins BEFORE importing browser modules.
const htmlText = readFileSync(path.join(SITE_DIR, "index.html"), "utf8");
const stubDoc = StubDocument.fromHtml(htmlText, BASE_URL);
stubDoc.provide("#ns-msgs .ns-consent", []);
const nsInput = new StubElement("input");
nsInput.id = "ns-input";
stubDoc.knownIds.add("ns-input");
stubDoc.elements.set("ns-input", nsInput);
globalThis.document = stubDoc;

const { App } = await import("../site/app.js");
const { registerActions: registerDeskActions } = await import("../site/site-actions.js");
const { registerActions: registerDeskBridge } = await import("../site/bridge/bridge-actions.js");

globalThis.document = StubDocument.fromHtml(
  readFileSync(path.join(SITE_DIR, "labs", "neuroimaging", "index.html"), "utf8"),
  "http://localhost:8081/",
);
const { registerActions: registerNeuroActions } = await import("../site/labs/neuroimaging/site-actions.js");
const { registerActions: registerNeuroBridge } = await import("../site/labs/neuroimaging/bridge/bridge-actions.js");

globalThis.document = StubDocument.fromHtml(
  readFileSync(path.join(SITE_DIR, "labs", "speech", "index.html"), "utf8"),
  "http://[::1]:8082/",
);
const { registerActions: registerSpeechActions } = await import("../site/labs/speech/site-actions.js");
const { registerActions: registerSpeechBridge } = await import("../site/labs/speech/bridge/bridge-actions.js");

globalThis.document = stubDoc;
const { AssistantMount } = await import("../site/site.js");
const { verifyDisclosureReceipt } = await import("../packages/sly-eligibility-kit/index.js");

const { AgentNetwork, validateNetwork, filterSlyData, allowedDownstreamSly } = await import("../site/runtime/kernel.js");
const { ActionRegistry } = await import("../site/runtime/actions.js");
const { TraceBus } = await import("../site/runtime/trace.js");
const { runAgent, buildToolTable } = await import("../site/runtime/runner.js");
const { agentPresentationContext } = await import("../site/runtime/cruse.js");
const { startMultiOriginServers } = await import("../scripts/serve_multi_origin.mjs");

const CALL_BUDGET = 16000;

function loadNetworkAndManifest(dir, networkName) {
  const manifest = JSON.parse(readFileSync(path.join(dir, "agent-manifest.json"), "utf8"));
  const netJson = JSON.parse(readFileSync(path.join(dir, `${networkName}.network.json`), "utf8"));
  const network = new AgentNetwork(netJson, networkName);
  return { manifest, netJson, network };
}

function makeRegistry(base, networkName, registrar) {
  const registry = new ActionRegistry();
  const scope = { base, network: networkName };
  registrar({
    register(def) {
      return registry.register(scope, def);
    },
  });
  return registry;
}

test("All three published networks validate cleanly and stay within the 16,000-char model call budget", async () => {
  const cases = [
    { dir: SITE_DIR, name: "blindscreen_desk", reg: registerDeskActions },
    { dir: path.join(SITE_DIR, "labs", "neuroimaging"), name: "neuroimaging_lab", reg: registerNeuroActions },
    { dir: path.join(SITE_DIR, "labs", "speech"), name: "speech_language_lab", reg: registerSpeechActions },
  ];

  for (const c of cases) {
    const { manifest, network } = loadNetworkAndManifest(c.dir, c.name);
    const validation = validateNetwork(network);
    assert.deepEqual(validation.errors, [], `${c.name} validation errors: ${validation.errors.join("; ")}`);

    const actions = makeRegistry(BASE_URL.replace(/\/$/, ""), c.name, c.reg);
    const catalog = actions.catalog({ base: BASE_URL.replace(/\/$/, ""), network: c.name });
    for (const toolName of manifest.actions.agentTools) {
      const entry = catalog.find((e) => e.name === toolName);
      assert.ok(entry, `${c.name}: missing registered action ${toolName}`);
      assert.equal(entry.availability, "local-only");
    }

    const frontMan = network.findFrontMan();
    for (const agent of network.config.tools) {
      if (agent.toolbox) continue;
      const ctx = {
        network,
        manifest,
        actions,
        baseOrigin: BASE_URL.replace(/\/$/, ""),
        displayOrigin: BASE_URL.replace(/\/$/, ""),
        isTop: true,
        frontMan,
        confirmWebsiteActions: async () => true,
        trace: new TraceBus(),
      };
      const { toolSchemas } = await buildToolTable(ctx, agent, [], null);
      const totalChars =
        (agent.instructions || "").length
        + agentPresentationContext(ctx, agent.name).length
        + JSON.stringify(toolSchemas).length;
      assert.ok(
        totalChars <= CALL_BUDGET,
        `${c.name}/${agent.name} call budget ${totalChars} exceeds ${CALL_BUDGET}`,
      );
    }
  }
});

test("Bridge actions on both lab sites are read-only and open to callerOrigins ['*'], and Desk bridge leaks zero participant data", async () => {
  for (const [label, reg, expectedCount] of [
    ["desk bridge", registerDeskBridge, 1],
    ["neuro bridge", registerNeuroBridge, 3],
    ["speech bridge", registerSpeechBridge, 3],
  ]) {
    const registry = makeRegistry("http://127.0.0.1:8080", "test", reg);
    assert.equal(registry.entries.size, expectedCount, `${label} action count`);
    for (const entry of registry.entries.values()) {
      assert.equal(entry.effect, "read", `${label} ${entry.name} must be read`);
      assert.equal(entry.availability, "bridge");
      assert.deepEqual(entry.callerOrigins, ["*"]);
      const out = await entry.execute(entry.name === "get_study_protocol" ? { studyId: label.includes("neuro") ? "neuro-fmri-word-pred" : "speech-bilingual-sin" } : {});
      const text = JSON.stringify(out).toLowerCase();
      assert.equal(text.includes("bonded titanium lingual"), false);
      assert.equal(text.includes("sertraline 50mg"), false);
      assert.equal(text.includes("sample.participant"), false);
    }
  }
});

test("Scripted runtime turn: local blind screening seals raw health data from LLM, traces, and downstream peers", async () => {
  App.page.loadPreset("bilingual_retainer");
  const { manifest, network } = loadNetworkAndManifest(SITE_DIR, "blindscreen_desk");
  const actions = makeRegistry("http://127.0.0.1:8080", "blindscreen_desk", registerDeskActions);
  const trace = new TraceBus();

  // Verify deny-by-default downstream sly_data policy on front agent
  const frontSpec = network.getAgentSpec("participant_coordinator");
  const downstream = filterSlyData(
    { last_screening_token: "secret-tok", privateImplantDetails: "titanium retainer" },
    allowedDownstreamSly(frontSpec) || [],
  );
  assert.deepEqual(downstream, {}, "Peer labs must receive 0 sly_data keys");

  const model = new ScriptedModel([
    { tool: "website_screen_studies", arguments: {} },
    { text: "You qualify for 4 studies and are excluded from 2 based on local checks. Zero medical details were shared." },
  ]);

  const ctx = {
    network,
    manifest,
    actions,
    baseOrigin: "http://127.0.0.1:8080",
    displayOrigin: "http://127.0.0.1:8080",
    isTop: true,
    frontMan: "participant_coordinator",
    llm: model,
    trace,
    slyData: {},
    confirmWebsiteActions: async () => true,
    composition: {
      maxAgentCalls: 24,
      agentCalls: 0,
      maxRemoteCalls: 4,
      remoteCalls: 0,
      maxCallsPerPeer: 1,
      peerCalls: new Map(),
      deadline: Date.now() + 60000,
    },
  };

  const result = await runAgent(ctx, "participant_coordinator", "Which studies do I qualify for?", null, []);
  assert.match(result.text, /4 studies/);

  // sly_data token written into ctx.slyData, NOT exposed in LLM tool message!
  assert.ok(ctx.slyData.last_screening_token, "Expected last_screening_token in ctx.slyData");
  const llmPayload = JSON.stringify(model.calls).toLowerCase();
  const tracePayload = JSON.stringify(trace.spans || []).toLowerCase();
  for (const secret of ["retainer", "titanium", "sertraline", "sample.participant.a@example.ac.uk", "last_screening_token"]) {
    assert.equal(llmPayload.includes(secret), false, `LLM messages leaked "${secret}"`);
  }
  assert.equal(tracePayload.includes("titanium"), false);
  assert.equal(tracePayload.includes("sample.participant.a"), false);
});

test("Irreversible blind enrollment requires confirmation, checks expectedVersion & eligibility, and signs verifiable receipt", async () => {
  App.page.loadPreset("bilingual_retainer");
  App.page.receipts = [];
  const { manifest, network } = loadNetworkAndManifest(SITE_DIR, "blindscreen_desk");
  const actions = makeRegistry("http://127.0.0.1:8080", "blindscreen_desk", registerDeskActions);

  // 1) Hidden when confirmWebsiteActions is absent
  const ctxNoConfirm = {
    network,
    manifest,
    actions,
    baseOrigin: "http://127.0.0.1:8080",
    displayOrigin: "http://127.0.0.1:8080",
    isTop: true,
    frontMan: "participant_coordinator",
    trace: new TraceBus(),
  };
  const specialistSpec = network.getAgentSpec("enrollment_desk");
  const { toolByName: toolsWithoutConfirm } = await buildToolTable(ctxNoConfirm, specialistSpec, [], null);
  assert.equal(toolsWithoutConfirm.has("website_issue_blind_enrollment"), false);

  // 2) Refusals via reviewDetails (ineligible study, stale version, email pseudonym)
  const vNow = App.page.version;
  const ineligibleCheck = AssistantMount.reviewDetails("issue_blind_enrollment", {
    studyId: "neuro-fmri-word-pred",
    slotId: "FMRI-20270114-1000",
    pseudonym: "P-BLIND-2027",
    expectedVersion: vNow,
  });
  assert.match(ineligibleCheck.refusal, /not eligible/i);

  const staleCheck = AssistantMount.reviewDetails("issue_blind_enrollment", {
    studyId: "speech-bilingual-sin",
    slotId: "SIN-20270114-1300",
    pseudonym: "P-BLIND-2027",
    expectedVersion: vNow - 1,
  });
  assert.match(staleCheck.refusal, /Page state changed/i);

  const emailPseudo = AssistantMount.reviewDetails("issue_blind_enrollment", {
    studyId: "speech-bilingual-sin",
    slotId: "SIN-20270114-1300",
    pseudonym: "me@ucl.ac.uk",
    expectedVersion: vNow,
  });
  assert.match(emailPseudo.refusal, /anonymous code/i);

  // 3) Decline changes nothing
  const modelDecline = new ScriptedModel([
    {
      tool: "website_issue_blind_enrollment",
      arguments: {
        studyId: "speech-bilingual-sin",
        slotId: "SIN-20270114-1300",
        pseudonym: "P-BLIND-2027",
        expectedVersion: vNow,
      },
    },
    { text: "Cancelled as requested." },
  ]);

  const ctxDecline = {
    ...ctxNoConfirm,
    llm: modelDecline,
    slyData: {},
    confirmWebsiteActions: async () => false,
    composition: { maxAgentCalls: 10, agentCalls: 0, maxRemoteCalls: 4, remoteCalls: 0, maxCallsPerPeer: 1, peerCalls: new Map(), deadline: Date.now() + 60000 },
  };
  await runAgent(ctxDecline, "enrollment_desk", "Enroll speech-bilingual-sin", null, []);
  assert.equal(App.page.receipts.length, 0);

  // 4) Confirm signs valid receipt + writes sealed_enrollment_audit_key to sly_data only
  const modelConfirm = new ScriptedModel([
    {
      tool: "website_issue_blind_enrollment",
      arguments: {
        studyId: "speech-bilingual-sin",
        slotId: "SIN-20270114-1300",
        pseudonym: "P-BLIND-2027",
        expectedVersion: App.page.version,
      },
    },
    { text: "Receipt signed." },
  ]);
  const ctxConfirm = {
    ...ctxNoConfirm,
    llm: modelConfirm,
    slyData: {},
    confirmWebsiteActions: async () => true,
    composition: { maxAgentCalls: 10, agentCalls: 0, maxRemoteCalls: 4, remoteCalls: 0, maxCallsPerPeer: 1, peerCalls: new Map(), deadline: Date.now() + 60000 },
  };
  await runAgent(ctxConfirm, "enrollment_desk", "Enroll speech-bilingual-sin", null, []);
  assert.equal(App.page.receipts.length, 1);
  assert.ok(ctxConfirm.slyData.sealed_enrollment_audit_key);
  assert.equal(JSON.stringify(modelConfirm.calls).includes(ctxConfirm.slyData.sealed_enrollment_audit_key), false);

  const verified = await verifyDisclosureReceipt(App.page.receipts[0]);
  assert.equal(verified.valid, true);
});

test("AssistantMount.review rejects bundled irreversible actions and delegates partner-origin actions to runtime defaultReview", async () => {
  let runtimeReviewCalled = false;
  AssistantMount.defaultReview = async () => {
    runtimeReviewCalled = true;
    return true;
  };

  await assert.rejects(
    AssistantMount.review([
      { action: "save_shortlist", origin: "http://127.0.0.1:8080", effect: "write", arguments: { studyIds: [] } },
      { action: "issue_blind_enrollment", origin: "http://127.0.0.1:8080", effect: "irreversible", arguments: {} },
    ]),
    /needs its own confirmation/i,
  );

  const partnerOk = await AssistantMount.review([
    { action: "issue_blind_enrollment", origin: "http://localhost:8081", effect: "irreversible", arguments: {} },
  ]);
  assert.equal(partnerOk, true);
  assert.equal(runtimeReviewCalled, true);
});

test("AssistantMount.consent blocks leaking peer requests before defaultConsent and allows clean requests", async () => {
  App.page.loadPreset("bilingual_retainer");
  let defaultCalls = 0;
  AssistantMount.defaultConsent = async () => {
    defaultCalls += 1;
    return "allow";
  };

  const blocked = await AssistantMount.consent({
    peerOrigin: "localhost:8081",
    requestText: "Check if a student with titanium retainer can join.",
  });
  assert.equal(blocked, "decline");
  assert.equal(defaultCalls, 0);

  const allowed = await AssistantMount.consent({
    peerOrigin: "localhost:8081",
    requestText: "Share public study protocols and open January 2027 slots.",
  });
  assert.equal(allowed, "allow");
  assert.equal(defaultCalls, 1);
});

test("Official check_partner.mjs passes on all 3 sites over live 3-origin HTTP with 100% HTTP 200 and proper CORS/CSP headers", async () => {
  const checkPartnerScript = path.join(
    ROOT,
    "agentic-web-spec",
    "skills",
    "agentify-website",
    "scripts",
    "check_partner.mjs",
  );
  if (!existsSync(checkPartnerScript)) {
    return;
  }

  const srv = await startMultiOriginServers({ deskPort: 18380, neuroPort: 18381, speechPort: 18382 });
  try {
    // 1) Check Neuroimaging Lab from Desk origin
    const neuroRes = await runNodeAsync([checkPartnerScript, srv.urls.neuroNetwork, "--origin", "http://127.0.0.1:18380"]);
    assert.equal(neuroRes.status, 0, `check_partner neuro failed:\n${neuroRes.stdout}\n${neuroRes.stderr}`);

    // 2) Check Speech Lab from Desk origin
    const speechRes = await runNodeAsync([checkPartnerScript, srv.urls.speechNetwork, "--origin", "http://127.0.0.1:18380"]);
    assert.equal(speechRes.status, 0, `check_partner speech failed:\n${speechRes.stdout}\n${speechRes.stderr}`);

    // 3) Check Participant Desk itself as callable by any origin
    const deskRes = await runNodeAsync([checkPartnerScript, srv.urls.deskNetwork]);
    assert.equal(deskRes.status, 0, `check_partner desk failed:\n${deskRes.stdout}\n${deskRes.stderr}`);

    // 4) Zero 404/402 audit + CORS + sandbox worker CSP check
    const urlsToCheck = [
      `${srv.urls.desk}agent-manifest.json`,
      `${srv.urls.desk}blindscreen_desk.network.json`,
      `${srv.urls.desk}links.json`,
      `${srv.urls.desk}agent-mcp.json`,
      `${srv.urls.desk}.well-known/nsdeploy.json`,
      `${srv.urls.desk}.well-known/nsdeploy-agent.json`,
      `${srv.urls.desk}bridge/action-bridge.html`,
      `${srv.urls.desk}bridge/agent-manifest.json`,
      `${srv.urls.neuro}agent-manifest.json`,
      `${srv.urls.neuro}neuroimaging_lab.network.json`,
      `${srv.urls.neuro}bridge/action-bridge.html`,
      `${srv.urls.speech}agent-manifest.json`,
      `${srv.urls.speech}speech_language_lab.network.json`,
      `${srv.urls.speech}bridge/action-bridge.html`,
    ];
    for (const u of urlsToCheck) {
      const resp = await fetch(u);
      assert.equal(resp.status, 200, `Expected HTTP 200 for ${u}, got ${resp.status}`);
      if (u.endsWith(".json") && !u.includes("/bridge/")) {
        assert.equal(resp.headers.get("access-control-allow-origin"), "*", `Missing CORS header on ${u}`);
      }
    }

    const workerResp = await fetch(`${srv.urls.desk}runtime/sandbox-worker.js`);
    assert.equal(workerResp.status, 200);
    assert.match(workerResp.headers.get("content-security-policy") || "", /default-src 'none'/);
  } finally {
    await srv.close();
  }
});
