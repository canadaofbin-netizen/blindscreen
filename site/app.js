// BlindScreen Participant Desk core page module.
// Keeps participant health/screening answers inside a browser-local private vault (#sealedVault)
// and runs deterministic local eligibility, washout, and Web Crypto receipt signing.

import {
  evaluateProtocol,
  checkCrossStudyConflicts,
  generateSigningKeyPair,
  issueMinimalDisclosureReceipt,
  verifyDisclosureReceipt,
  inspectOutgoingRequest,
} from "./lib/index.js";
import { LAB_PROTOCOLS as NEURO_PROTOCOLS, LAB_META as NEURO_META } from "./labs/neuroimaging/lab-data.js";
import { LAB_PROTOCOLS as SPEECH_PROTOCOLS, LAB_META as SPEECH_META } from "./labs/speech/lab-data.js";

export const ALL_LABS = [NEURO_META, SPEECH_META];
export const ALL_PROTOCOLS = [...NEURO_PROTOCOLS, ...SPEECH_PROTOCOLS];
export const ALL_STUDY_IDS = ALL_PROTOCOLS.map((p) => p.studyId);

export const SAMPLE_PROFILES = {
  bilingual_retainer: {
    presetId: "bilingual_retainer",
    presetLabel: "Sample A — Bilingual undergrad with bonded metal retainer",
    age: 20,
    handedness: "right",
    fluentLanguages: ["english", "korean"],
    normalHearing: true,
    normalOrCorrectedVision: true,
    mriMetalImplant: true,
    claustrophobia: false,
    pregnancyPossible: false,
    seizureOrEpilepsyHistory: false,
    psychoactiveMedication: false,
    scalpSkinCondition: false,
    vocalStrain: false,
    sleepDisorder: false,
    priorStimulationDaysAgo: 30,
    weeklyStudyHoursCap: 4,
    privateImplantDetails: "Bonded titanium lingual orthodontic retainer",
    privateMedicationName: "",
    privateMedicalNotes: "Demo note: dental retainer fitted 2023; never share with labs.",
    privateEmail: "sample.participant.a@example.ac.uk",
  },
  english_ssri: {
    presetId: "english_ssri",
    presetLabel: "Sample B — Monolingual English student taking SSRI medication",
    age: 21,
    handedness: "right",
    fluentLanguages: ["english"],
    normalHearing: true,
    normalOrCorrectedVision: true,
    mriMetalImplant: false,
    claustrophobia: false,
    pregnancyPossible: false,
    seizureOrEpilepsyHistory: false,
    psychoactiveMedication: true,
    scalpSkinCondition: false,
    vocalStrain: false,
    sleepDisorder: false,
    priorStimulationDaysAgo: 30,
    weeklyStudyHoursCap: 3,
    privateImplantDetails: "",
    privateMedicationName: "Sertraline 50mg daily",
    privateMedicalNotes: "Demo note: stable SSRI prescription; excluded from TMS without naming drug.",
    privateEmail: "sample.participant.b@example.ac.uk",
  },
  recent_tdcs: {
    presetId: "recent_tdcs",
    presetLabel: "Sample C — Bilingual student with tDCS session 3 days ago",
    age: 23,
    handedness: "right",
    fluentLanguages: ["english", "spanish"],
    normalHearing: true,
    normalOrCorrectedVision: true,
    mriMetalImplant: false,
    claustrophobia: false,
    pregnancyPossible: false,
    seizureOrEpilepsyHistory: false,
    psychoactiveMedication: false,
    scalpSkinCondition: false,
    vocalStrain: false,
    sleepDisorder: false,
    priorStimulationDaysAgo: 3,
    weeklyStudyHoursCap: 4,
    privateImplantDetails: "",
    privateMedicationName: "",
    privateMedicalNotes: "Demo note: participated in unrelated tDCS pilot 3 days ago.",
    privateEmail: "sample.participant.c@example.ac.uk",
  },
};

function todayInfo() {
  const now = new Date();
  const iso = now.toISOString().slice(0, 10);
  const weekday = now.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return { iso, display: weekday };
}

function defaultPseudonym() {
  return "P-BLIND-2027";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export class App {
  #sealedVault;
  #signingKeyPair;

  constructor() {
    this.#sealedVault = structuredClone(SAMPLE_PROFILES.bilingual_retainer);
    this.#signingKeyPair = null;
    this.version = 1;
    this.shortlist = ["speech-bilingual-sin", "neuro-eeg-vis-wm"];
    this.slotByStudy = {
      "speech-bilingual-sin": "SIN-20270114-1300",
      "neuro-eeg-vis-wm": "EEG-20270115-1000",
    };
    this.latestVerdicts = [];
    this.latestWashout = null;
    this.receipts = [];
    this.egressLog = [];
    this.pseudonym = defaultPseudonym();
    this.lastNotice = "";
    this.peerLinks = [
      {
        labId: NEURO_META.labId,
        label: NEURO_META.labName,
        pagePath: "./labs/neuroimaging/index.html",
        networkName: "neuroimaging_lab",
      },
      {
        labId: SPEECH_META.labId,
        label: SPEECH_META.labName,
        pagePath: "./labs/speech/index.html",
        networkName: "speech_language_lab",
      },
    ];
  }

  /**
   * Internal accessor used ONLY by local deterministic browser code (evaluator & egress guard).
   * Never exposed directly to LLM tool receipts or peer bridges.
   */
  getSealedVaultForLocalCodeOnly() {
    return structuredClone(this.#sealedVault);
  }

  getProtocol(studyId) {
    return ALL_PROTOCOLS.find((p) => p.studyId === studyId) || null;
  }

  getSlot(protocol, slotId) {
    if (!protocol) return null;
    if (slotId) {
      return protocol.slots.find((s) => s.slotId === slotId) || null;
    }
    return protocol.slots[0] || null;
  }

  async ensureKeyPair() {
    if (!this.#signingKeyPair) {
      this.#signingKeyPair = await generateSigningKeyPair();
    }
    return this.#signingKeyPair;
  }

  loadPreset(presetId) {
    const preset = SAMPLE_PROFILES[presetId];
    if (!preset) {
      return { ok: false, reason: `Unknown sample preset "${presetId}".` };
    }
    this.#sealedVault = structuredClone(preset);
    this.version += 1;
    this.lastNotice = `Loaded ${preset.presetLabel} into the local sealed vault (0 fields shared).`;
    this.syncFormFromVault();
    void this.refreshComputedStateAndRender();
    return { ok: true, version: this.version, presetId };
  }

  updateVaultFromInput(fields) {
    const next = structuredClone(this.#sealedVault);
    if (fields.age !== undefined) {
      const n = Number(fields.age);
      if (Number.isFinite(n) && n >= 16 && n <= 99) next.age = Math.round(n);
    }
    if (typeof fields.handedness === "string" && ["right", "left", "ambidextrous"].includes(fields.handedness)) {
      next.handedness = fields.handedness;
    }
    if (Array.isArray(fields.fluentLanguages)) {
      next.fluentLanguages = fields.fluentLanguages
        .map((s) => String(s).trim().toLowerCase())
        .filter(Boolean);
    }
    const boolFields = [
      "normalHearing",
      "normalOrCorrectedVision",
      "mriMetalImplant",
      "claustrophobia",
      "pregnancyPossible",
      "seizureOrEpilepsyHistory",
      "psychoactiveMedication",
      "scalpSkinCondition",
      "vocalStrain",
      "sleepDisorder",
    ];
    for (const key of boolFields) {
      if (typeof fields[key] === "boolean") {
        next[key] = fields[key];
      }
    }
    if (fields.priorStimulationDaysAgo !== undefined) {
      const d = Number(fields.priorStimulationDaysAgo);
      if (Number.isFinite(d) && d >= 0 && d <= 365) next.priorStimulationDaysAgo = Math.round(d);
    }
    if (fields.weeklyStudyHoursCap !== undefined) {
      const h = Number(fields.weeklyStudyHoursCap);
      if (Number.isFinite(h) && h >= 0.5 && h <= 20) next.weeklyStudyHoursCap = Number(h.toFixed(1));
    }
    for (const privKey of ["privateImplantDetails", "privateMedicationName", "privateMedicalNotes", "privateEmail"]) {
      if (typeof fields[privKey] === "string") {
        next[privKey] = fields[privKey].slice(0, 160);
      }
    }
    next.presetId = "custom";
    next.presetLabel = "Custom browser-local profile";
    this.#sealedVault = next;
    this.version += 1;
    this.lastNotice = "Updated local sealed screening vault. Re-evaluated all 6 demo protocols in browser code.";
    void this.refreshComputedStateAndRender();
    return { ok: true, version: this.version };
  }

  /**
   * Public desk state returned to the LLM and website_get_desk_state.
   * Strictly omits all raw medical/health/contact fields from #sealedVault.
   */
  getDeskState() {
    const baseHref = typeof window !== "undefined" ? new URL("./", window.location.href).href : "http://127.0.0.1:8080/";
    const date = todayInfo();
    return {
      deskName: "BlindScreen Participant Desk",
      isDemoDataset: true,
      today: date.iso,
      todayDisplay: date.display,
      version: this.version,
      vaultConfigured: true,
      vaultPresetLabel: this.#sealedVault.presetLabel,
      sealedFieldCount: 15,
      rawHealthFieldsExposedToModel: 0,
      weeklyStudyHoursCap: this.#sealedVault.weeklyStudyHoursCap,
      defaultPseudonym: this.pseudonym,
      linkedLabs: this.peerLinks.map((p) => ({
        labId: p.labId,
        label: p.label,
        pageUrl: new URL(p.pagePath, baseHref).href,
        networkName: p.networkName,
      })),
      availableStudies: ALL_PROTOCOLS.map((p) => ({
        studyId: p.studyId,
        labId: p.labId,
        labName: p.labName,
        title: p.title,
        modality: p.modality,
        durationMinutes: p.durationMinutes,
        compensation: p.compensation,
        ethicsRef: p.ethicsRef,
        washoutGroup: p.washoutGroup,
        minWashoutDays: p.minWashoutDays,
        slotIds: p.slots.map((s) => s.slotId),
      })),
      shortlist: [...this.shortlist],
      slotByStudy: { ...this.slotByStudy },
      latestVerdicts: structuredClone(this.latestVerdicts),
      latestWashout: structuredClone(this.latestWashout),
      issuedReceipts: this.receipts.map((r) => ({
        receiptId: r.receiptId,
        studyId: r.payload.studyId,
        slotId: r.payload.slotId,
        participantPseudonym: r.payload.participantPseudonym,
        eligibilityProof: r.payload.eligibilityProof,
        rawHealthFieldsShared: r.payload.rawHealthFieldsShared,
        payloadSha256: r.payloadSha256,
      })),
      egressAuditCount: this.egressLog.length,
    };
  }

  /**
   * Evaluate all (or filtered) study protocols strictly locally against #sealedVault.
   * Returns only minimal yes/no eligibility verdicts + opaque failure categories.
   */
  async screenStudies(args = {}) {
    const labFilter = args?.labId ? String(args.labId) : "";
    const modalityFilter = args?.modality ? String(args.modality).toLowerCase() : "";

    let list = ALL_PROTOCOLS;
    if (labFilter) {
      list = list.filter((p) => p.labId === labFilter);
    }
    if (modalityFilter) {
      list = list.filter((p) => p.modality.toLowerCase().includes(modalityFilter));
    }

    const verdicts = [];
    for (const protocol of list) {
      verdicts.push(await evaluateProtocol(this.#sealedVault, protocol));
    }

    if (!labFilter && !modalityFilter) {
      this.latestVerdicts = verdicts;
    }

    const eligibleCount = verdicts.filter((v) => v.eligible).length;
    const ineligibleCount = verdicts.length - eligibleCount;

    return {
      ok: true,
      version: this.version,
      screenedCount: verdicts.length,
      eligibleCount,
      ineligibleCount,
      rawHealthFieldsDisclosed: 0,
      verdicts,
      sly_data: {
        last_screening_token: `sealed-v${this.version}-${eligibleCount}of${verdicts.length}`,
      },
    };
  }

  /**
   * Deterministically check cross-study washout intervals, slot overlaps, and weekly hours.
   */
  async checkWashoutPlan(args = {}) {
    const requestedIds = Array.isArray(args?.studyIds) && args.studyIds.length
      ? args.studyIds
      : this.shortlist;

    const unknown = requestedIds.filter((id) => !this.getProtocol(id));
    if (unknown.length) {
      return {
        ok: false,
        reason: `Unknown studyId(s): ${unknown.join(", ")}.`,
        field: "studyIds",
      };
    }

    const uniqueIds = [...new Set(requestedIds)];
    const selectedProtocols = [];
    const ineligibleStudyIds = [];

    for (const id of uniqueIds) {
      const protocol = this.getProtocol(id);
      const verdict = await evaluateProtocol(this.#sealedVault, protocol);
      if (!verdict.eligible) {
        ineligibleStudyIds.push(id);
      }
      const chosenSlotId = args?.slotByStudy?.[id] || this.slotByStudy[id] || protocol.slots[0]?.slotId;
      const slot = this.getSlot(protocol, chosenSlotId);
      selectedProtocols.push({
        ...protocol,
        selectedSlotId: slot?.slotId || null,
        selectedSlotDate: slot?.date || null,
        selectedSlotTime: slot?.time || null,
      });
    }

    const washout = checkCrossStudyConflicts(selectedProtocols, this.#sealedVault);
    if (!args?.studyIds) {
      this.latestWashout = washout;
    }

    return {
      ok: true,
      version: this.version,
      studyIds: uniqueIds,
      ineligibleStudyIds,
      allEligible: ineligibleStudyIds.length === 0,
      ...washout,
    };
  }

  /**
   * Update participant shortlist (write action — undoable on page).
   */
  async saveShortlist(args = {}) {
    const rawIds = Array.isArray(args?.studyIds) ? args.studyIds : null;
    if (!rawIds) {
      return { ok: false, reason: "Provide a studyIds array.", field: "studyIds" };
    }
    const unknown = rawIds.filter((id) => !this.getProtocol(id));
    if (unknown.length) {
      return { ok: false, reason: `Unknown studyId(s): ${unknown.join(", ")}.`, field: "studyIds" };
    }
    const nextShortlist = [...new Set(rawIds)];
    const nextSlots = { ...this.slotByStudy };

    if (args?.slotByStudy && typeof args.slotByStudy === "object") {
      for (const [studyId, slotId] of Object.entries(args.slotByStudy)) {
        const protocol = this.getProtocol(studyId);
        if (!protocol) {
          return { ok: false, reason: `Unknown studyId "${studyId}" in slotByStudy.`, field: "slotByStudy" };
        }
        const slot = protocol.slots.find((s) => s.slotId === slotId);
        if (!slot) {
          return {
            ok: false,
            reason: `Slot "${slotId}" does not exist for ${studyId}. Valid slots: ${protocol.slots.map((s) => s.slotId).join(", ")}.`,
            field: "slotByStudy",
          };
        }
        nextSlots[studyId] = slotId;
      }
    }

    for (const id of nextShortlist) {
      const protocol = this.getProtocol(id);
      if (!nextSlots[id] && protocol.slots[0]) {
        nextSlots[id] = protocol.slots[0].slotId;
      }
    }

    this.shortlist = nextShortlist;
    this.slotByStudy = nextSlots;
    this.version += 1;
    this.lastNotice = `Updated shortlist (${this.shortlist.length} studies, version ${this.version}).`;
    await this.refreshComputedStateAndRender();

    return {
      ok: true,
      version: this.version,
      shortlist: [...this.shortlist],
      slotByStudy: { ...this.slotByStudy },
      washout: structuredClone(this.latestWashout),
    };
  }

  /**
   * Synchronous/pure read-only validation called BOTH before opening the confirmation dialog
   * in site.js AND at the start of issueBlindEnrollment().
   */
  checkEnrollmentSync(args = {}) {
    const studyId = String(args?.studyId || "").trim();
    const protocol = this.getProtocol(studyId);
    if (!protocol) {
      return { ok: false, reason: `Unknown studyId "${studyId}".`, field: "studyId" };
    }

    const slotId = String(args?.slotId || this.slotByStudy[studyId] || "").trim();
    const slot = protocol.slots.find((s) => s.slotId === slotId);
    if (!slot) {
      return {
        ok: false,
        reason: `Unknown slotId "${slotId}" for ${studyId}. Available slots: ${protocol.slots.map((s) => s.slotId).join(", ")}.`,
        field: "slotId",
      };
    }

    const pseudonym = String(args?.pseudonym || "").trim();
    if (pseudonym.length < 3 || pseudonym.length > 24) {
      return {
        ok: false,
        reason: "Pseudonym must be 3 to 24 characters (for example, P-BLIND-2027).",
        field: "pseudonym",
      };
    }
    if (pseudonym.includes("@") || /\s/.test(pseudonym)) {
      return {
        ok: false,
        reason: "Use an anonymous code without spaces or email addresses (for example, P-BLIND-2027).",
        field: "pseudonym",
      };
    }
    if (!/^[A-Za-z0-9_-]+$/.test(pseudonym)) {
      return {
        ok: false,
        reason: "Pseudonym may contain only letters, digits, hyphens, and underscores.",
        field: "pseudonym",
      };
    }

    const expectedVersion = Number(args?.expectedVersion);
    if (!Number.isInteger(expectedVersion) || expectedVersion !== this.version) {
      return {
        ok: false,
        reason: `Page state changed (expected version ${expectedVersion}, current version ${this.version}). Read the latest desk state before confirming.`,
        field: "expectedVersion",
      };
    }

    // Check cached/recomputed synchronous eligibility rules
    const failedCategories = [];
    for (const rule of protocol.criteria) {
      let passed = false;
      const val = this.#sealedVault[rule.field];
      if (rule.op === "eq") passed = val === rule.value;
      else if (rule.op === "neq") passed = val !== rule.value;
      else if (rule.op === "gte") passed = typeof val === "number" && val >= rule.value;
      else if (rule.op === "lte") passed = typeof val === "number" && val <= rule.value;
      else if (rule.op === "includes") passed = Array.isArray(val) && val.includes(rule.value);
      else if (rule.op === "min_length") passed = Array.isArray(val) && val.length >= rule.value;
      if (!passed && !failedCategories.includes(rule.category)) {
        failedCategories.push(rule.category);
      }
    }

    if (failedCategories.length > 0) {
      return {
        ok: false,
        reason: `Participant is not eligible for ${studyId} (${failedCategories.join(", ")}). BlindScreen blocks unsafe enrollment; underlying health details stay sealed.`,
        field: "studyId",
      };
    }

    // Check duplicate receipt for same study+slot
    const duplicate = this.receipts.find(
      (r) => r.payload.studyId === studyId && r.payload.slotId === slotId,
    );
    if (duplicate) {
      return {
        ok: false,
        reason: `A blind enrollment receipt (${duplicate.receiptId}) already exists for ${studyId} at slot ${slotId}.`,
        field: "slotId",
      };
    }

    return {
      ok: true,
      protocol,
      slot,
      pseudonym,
      version: this.version,
    };
  }

  /**
   * Irreversible action: issues a cryptographically signed minimal-disclosure eligibility receipt.
   */
  async issueBlindEnrollment(args = {}) {
    const check = this.checkEnrollmentSync(args);
    if (!check.ok) {
      return { ok: false, reason: check.reason, field: check.field };
    }

    const verdict = await evaluateProtocol(this.#sealedVault, check.protocol);
    if (!verdict.eligible) {
      return { ok: false, reason: "Local safety screening failed; enrollment refused.", field: "studyId" };
    }

    const keyPair = await this.ensureKeyPair();
    const receipt = await issueMinimalDisclosureReceipt({
      pseudonym: check.pseudonym,
      verdict,
      slot: check.slot,
      keyPair,
    });

    this.pseudonym = check.pseudonym;
    this.receipts.unshift(receipt);
    this.version += 1;
    this.lastNotice = `Signed minimal-disclosure receipt ${receipt.receiptId} for ${check.protocol.studyId} (0 raw health fields shared).`;
    await this.refreshComputedStateAndRender();

    return {
      ok: true,
      version: this.version,
      receiptId: receipt.receiptId,
      studyId: receipt.payload.studyId,
      labName: receipt.payload.labName,
      slotId: receipt.payload.slotId,
      slotDate: receipt.payload.slotDate,
      slotTime: receipt.payload.slotTime,
      compensation: receipt.payload.compensation,
      participantPseudonym: receipt.payload.participantPseudonym,
      eligibilityProof: receipt.payload.eligibilityProof,
      protocolSha256: receipt.payload.protocolSha256,
      payloadSha256: receipt.payloadSha256,
      rawHealthFieldsShared: 0,
      note: "Demo enrollment receipt signed locally with Web Crypto ECDSA P-256. No real hospital or university form was submitted.",
      sly_data: {
        sealed_enrollment_audit_key: `audit-${receipt.receiptId}-${receipt.payloadSha256.slice(0, 8)}`,
      },
    };
  }

  recordEgressAudit(peerOrigin, requestText, report, decision) {
    this.egressLog.unshift({
      timestamp: new Date().toISOString().slice(11, 19) + " UTC",
      peerOrigin: peerOrigin || "unknown",
      charCount: report.charCount,
      severity: report.severity,
      decision,
      preview: String(requestText || "").slice(0, 90),
      findings: report.findings.map((f) => `${f.code}: ${f.label}`),
    });
    if (this.egressLog.length > 12) this.egressLog.pop();
    this.renderEgressLog();
  }

  runEgressSelfTest(text, peerOrigin = "neuroimaging-lab.demo") {
    const report = inspectOutgoingRequest(text, this.#sealedVault);
    const decision = report.safe ? "passed_guard_to_consent_card" : "blocked_before_network";
    this.recordEgressAudit(peerOrigin, text, report, decision);
    return report;
  }

  async refreshComputedStateAndRender() {
    const screened = await this.screenStudies();
    this.latestVerdicts = screened.verdicts;
    const wash = await this.checkWashoutPlan();
    this.latestWashout = wash;
    this.renderAll();
  }

  syncFormFromVault() {
    if (typeof document === "undefined") return;
    const v = this.#sealedVault;
    const setVal = (id, val) => {
      const el = document.querySelector(`#${id}`);
      if (el) el.value = String(val);
    };
    const setCheck = (id, val) => {
      const el = document.querySelector(`#${id}`);
      if (el) el.checked = Boolean(val);
    };
    setVal("vault-age", v.age);
    setVal("vault-handedness", v.handedness);
    setVal("vault-languages", v.fluentLanguages.join(", "));
    setVal("vault-washout-days", v.priorStimulationDaysAgo);
    setVal("vault-hours-cap", v.weeklyStudyHoursCap);
    setCheck("vault-mri-implant", v.mriMetalImplant);
    setCheck("vault-claustrophobia", v.claustrophobia);
    setCheck("vault-pregnancy", v.pregnancyPossible);
    setCheck("vault-seizure", v.seizureOrEpilepsyHistory);
    setCheck("vault-medication", v.psychoactiveMedication);
    setCheck("vault-hearing", v.normalHearing);
    setCheck("vault-vision", v.normalOrCorrectedVision);
    setCheck("vault-scalp", v.scalpSkinCondition);
    setCheck("vault-vocal", v.vocalStrain);
    setCheck("vault-sleep", v.sleepDisorder);
    setVal("vault-private-notes", v.privateMedicalNotes || "");
    setVal("vault-private-implant", v.privateImplantDetails || "");
    setVal("vault-private-med", v.privateMedicationName || "");
  }

  renderAll() {
    if (typeof document === "undefined") return;
    const verEl = document.querySelector("#desk-version");
    if (verEl) verEl.textContent = `v${this.version}`;
    const statusEl = document.querySelector("#vault-status");
    if (statusEl) {
      statusEl.textContent = this.lastNotice
        || `Active profile: ${this.#sealedVault.presetLabel} · Sealed in browser memory (0 fields sent to LLM or labs).`;
    }
    this.renderMatrix();
    this.renderWashout();
    this.renderDisclosureDiff();
    this.renderReceipts();
    this.renderEgressLog();
  }

  renderMatrix() {
    const tbody = document.querySelector("#screening-tbody");
    if (!tbody) return;
    tbody.innerHTML = "";

    for (const verdict of this.latestVerdicts) {
      const protocol = this.getProtocol(verdict.studyId);
      const inShortlist = this.shortlist.includes(verdict.studyId);
      const chosenSlotId = this.slotByStudy[verdict.studyId] || protocol?.slots[0]?.slotId || "";
      const tr = document.createElement("tr");
      tr.className = verdict.eligible ? "row-eligible" : "row-ineligible";

      const slotOptions = (protocol?.slots || [])
        .map(
          (s) =>
            `<option value="${escapeHtml(s.slotId)}" ${s.slotId === chosenSlotId ? "selected" : ""}>${escapeHtml(s.date)} ${escapeHtml(s.time)}</option>`,
        )
        .join("");

      const statusBadge = verdict.eligible
        ? `<span class="pill pill-pass">ELIGIBLE</span>`
        : `<span class="pill pill-fail">INELIGIBLE</span><div class="fail-cat">${escapeHtml(verdict.failedCategories.join(", "))}</div>`;

      tr.innerHTML = `
        <td>
          <strong>${escapeHtml(verdict.title)}</strong>
          <div class="sub">${escapeHtml(verdict.labName)} · <code>${escapeHtml(verdict.studyId)}</code></div>
        </td>
        <td><span class="tag">${escapeHtml(verdict.modality.toUpperCase())}</span><div class="sub">${verdict.durationMinutes} min</div></td>
        <td>${escapeHtml(verdict.compensation)}</td>
        <td>${statusBadge}</td>
        <td>
          <select class="slot-select" data-study-id="${escapeHtml(verdict.studyId)}" aria-label="Select slot for ${escapeHtml(verdict.studyId)}">
            ${slotOptions}
          </select>
        </td>
        <td class="actions-cell">
          <button type="button" class="btn-small btn-toggle-shortlist" data-study-id="${escapeHtml(verdict.studyId)}">
            ${inShortlist ? "Remove" : "Shortlist"}
          </button>
          <button type="button" class="btn-small btn-primary btn-enroll" data-study-id="${escapeHtml(verdict.studyId)}" ${verdict.eligible ? "" : "disabled"}>
            Blind Enroll
          </button>
        </td>
      `;
      tbody.append(tr);
    }
  }

  renderWashout() {
    const box = document.querySelector("#washout-panel");
    if (!box || !this.latestWashout) return;
    const w = this.latestWashout;
    const shortlistNames = this.shortlist.length ? this.shortlist.join(", ") : "None selected";

    if (w.conflictCount === 0 && w.allEligible) {
      box.className = "washout-box washout-ok";
      box.innerHTML = `
        <strong>Cross-Study Washout &amp; Safety Check: CLEAR</strong>
        <p>Shortlist (${escapeHtml(shortlistNames)}): ${w.totalHours}h / ${w.weeklyHoursCap}h weekly cap, 0 stimulation washout or 48h sleep-protocol conflicts.</p>
      `;
    } else {
      const items = [];
      if (w.ineligibleStudyIds?.length) {
        items.push(`<li>Ineligible study in shortlist: <code>${escapeHtml(w.ineligibleStudyIds.join(", "))}</code> (cannot issue blind receipt).</li>`);
      }
      for (const c of w.conflicts || []) {
        items.push(`<li><strong>${escapeHtml(c.code)}:</strong> ${escapeHtml(c.message)}</li>`);
      }
      box.className = "washout-box washout-warn";
      box.innerHTML = `
        <strong>Cross-Study Washout &amp; Safety Check: ${items.length} ISSUE(S) DETECTED</strong>
        <ul>${items.join("")}</ul>
      `;
    }
  }

  renderDisclosureDiff() {
    const sealedEl = document.querySelector("#diff-sealed");
    const sharedEl = document.querySelector("#diff-shared");
    if (!sealedEl || !sharedEl) return;
    const v = this.#sealedVault;
    const firstEligible = this.latestVerdicts.find((x) => x.eligible);

    sealedEl.textContent = JSON.stringify(
      {
        storage: "Browser memory only (#sealedVault / sly_data)",
        age: v.age,
        handedness: v.handedness,
        fluentLanguages: v.fluentLanguages,
        mriMetalImplant: v.mriMetalImplant,
        privateImplantDetails: v.privateImplantDetails || "(none)",
        psychoactiveMedication: v.psychoactiveMedication,
        privateMedicationName: v.privateMedicationName || "(none)",
        priorStimulationDaysAgo: v.priorStimulationDaysAgo,
        privateMedicalNotes: v.privateMedicalNotes || "(none)",
        privateEmail: v.privateEmail || "(none)",
      },
      null,
      2,
    );

    sharedEl.textContent = JSON.stringify(
      {
        destination: firstEligible ? firstEligible.labName : "(select an eligible study)",
        participantPseudonym: this.pseudonym,
        studyId: firstEligible ? firstEligible.studyId : null,
        slotId: firstEligible ? (this.slotByStudy[firstEligible.studyId] || null) : null,
        eligibilityProof: firstEligible ? "PASS" : "NONE",
        protocolSha256: firstEligible ? `${firstEligible.protocolSha256.slice(0, 24)}...` : null,
        rawHealthFieldsShared: 0,
      },
      null,
      2,
    );
  }

  renderReceipts() {
    const container = document.querySelector("#receipts-list");
    if (!container) return;
    if (!this.receipts.length) {
      container.innerHTML = `<p class="muted">No receipts signed yet. Click <strong>Blind Enroll</strong> on any eligible study (or ask the assistant) to review the Informed-Consent Dialog and sign a Web Crypto ECDSA P-256 receipt.</p>`;
      return;
    }
    container.innerHTML = "";
    for (const r of this.receipts) {
      const card = document.createElement("div");
      card.className = "receipt-card";
      card.dataset.receiptId = r.receiptId;
      card.innerHTML = `
        <div class="receipt-head">
          <strong>${escapeHtml(r.receiptId)}</strong>
          <span class="pill pill-pass">${escapeHtml(r.payload.eligibilityProof)} · 0 health fields</span>
        </div>
        <p class="sub">${escapeHtml(r.payload.studyTitle)} · Slot <code>${escapeHtml(r.payload.slotId)}</code> (${escapeHtml(r.payload.slotDate)} ${escapeHtml(r.payload.slotTime)}) · Pseudonym <code>${escapeHtml(r.payload.participantPseudonym)}</code></p>
        <p class="sub mono">Payload SHA-256: ${escapeHtml(r.payloadSha256)}</p>
        <div class="receipt-actions">
          <button type="button" class="btn-small btn-verify-receipt" data-receipt-id="${escapeHtml(r.receiptId)}">Verify Signature</button>
          <button type="button" class="btn-small btn-tamper-receipt" data-receipt-id="${escapeHtml(r.receiptId)}">Simulate 1-Byte Tamper</button>
        </div>
        <div class="verify-output" id="verify-${escapeHtml(r.receiptId)}"></div>
        <details>
          <summary>View Minimal-Disclosure Receipt JSON</summary>
          <pre>${escapeHtml(JSON.stringify(r, null, 2))}</pre>
        </details>
      `;
      container.append(card);
    }
  }

  renderEgressLog() {
    const list = document.querySelector("#egress-log");
    if (!list) return;
    if (!this.egressLog.length) {
      list.innerHTML = `<li class="muted">No outgoing peer requests inspected yet. Try the Safe vs. Leak buttons above or run an agent query.</li>`;
      return;
    }
    list.innerHTML = this.egressLog
      .map((entry) => {
        const cls = entry.severity === "block" ? "log-block" : entry.severity === "warn" ? "log-warn" : "log-allow";
        return `
          <li class="${cls}">
            <span class="mono">[${escapeHtml(entry.timestamp)}]</span>
            <strong>${escapeHtml(entry.severity.toUpperCase())}</strong> (${escapeHtml(entry.decision)}) -> <code>${escapeHtml(entry.peerOrigin)}</code> (${entry.charCount} chars):
            "${escapeHtml(entry.preview)}"
            ${entry.findings.length ? `<div class="sub">${escapeHtml(entry.findings.join(" | "))}</div>` : ""}
          </li>
        `;
      })
      .join("");
  }

  bindDom() {
    if (typeof document === "undefined") return;

    const presetRow = document.querySelector("#preset-row");
    if (presetRow) {
      presetRow.addEventListener("click", (event) => {
        const btn = event.target?.closest?.("[data-preset]");
        if (btn) {
          this.loadPreset(btn.dataset.preset);
        }
      });
    }

    const vaultForm = document.querySelector("#vault-form");
    if (vaultForm) {
      vaultForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const langs = String(document.querySelector("#vault-languages")?.value || "english")
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        this.updateVaultFromInput({
          age: Number(document.querySelector("#vault-age")?.value || 20),
          handedness: document.querySelector("#vault-handedness")?.value || "right",
          fluentLanguages: langs,
          priorStimulationDaysAgo: Number(document.querySelector("#vault-washout-days")?.value || 30),
          weeklyStudyHoursCap: Number(document.querySelector("#vault-hours-cap")?.value || 4),
          mriMetalImplant: Boolean(document.querySelector("#vault-mri-implant")?.checked),
          claustrophobia: Boolean(document.querySelector("#vault-claustrophobia")?.checked),
          pregnancyPossible: Boolean(document.querySelector("#vault-pregnancy")?.checked),
          seizureOrEpilepsyHistory: Boolean(document.querySelector("#vault-seizure")?.checked),
          psychoactiveMedication: Boolean(document.querySelector("#vault-medication")?.checked),
          normalHearing: Boolean(document.querySelector("#vault-hearing")?.checked),
          normalOrCorrectedVision: Boolean(document.querySelector("#vault-vision")?.checked),
          scalpSkinCondition: Boolean(document.querySelector("#vault-scalp")?.checked),
          vocalStrain: Boolean(document.querySelector("#vault-vocal")?.checked),
          sleepDisorder: Boolean(document.querySelector("#vault-sleep")?.checked),
          privateImplantDetails: document.querySelector("#vault-private-implant")?.value || "",
          privateMedicationName: document.querySelector("#vault-private-med")?.value || "",
          privateMedicalNotes: document.querySelector("#vault-private-notes")?.value || "",
        });
      });
    }

    const pseudoInput = document.querySelector("#pseudonym-input");
    if (pseudoInput) {
      pseudoInput.value = this.pseudonym;
      pseudoInput.addEventListener("input", () => {
        this.pseudonym = pseudoInput.value.trim() || defaultPseudonym();
        this.renderDisclosureDiff();
      });
    }

    const tbody = document.querySelector("#screening-tbody");
    if (tbody) {
      tbody.addEventListener("change", (event) => {
        const sel = event.target.closest(".slot-select");
        if (!sel) return;
        const studyId = sel.dataset.studyId;
        this.slotByStudy[studyId] = sel.value;
        this.version += 1;
        void this.refreshComputedStateAndRender();
      });

      tbody.addEventListener("click", async (event) => {
        const toggleBtn = event.target.closest(".btn-toggle-shortlist");
        if (toggleBtn) {
          const id = toggleBtn.dataset.studyId;
          const next = this.shortlist.includes(id)
            ? this.shortlist.filter((x) => x !== id)
            : [...this.shortlist, id];
          await this.saveShortlist({ studyIds: next });
          return;
        }
        const enrollBtn = event.target.closest(".btn-enroll");
        if (enrollBtn) {
          const id = enrollBtn.dataset.studyId;
          const slotId = this.slotByStudy[id] || this.getProtocol(id)?.slots[0]?.slotId;
          const args = {
            studyId: id,
            slotId,
            pseudonym: this.pseudonym,
            expectedVersion: this.version,
          };
          const reviewHook = window.__blindscreenReviewEnrollment;
          if (typeof reviewHook === "function") {
            const ok = await reviewHook(args);
            if (!ok) return;
          }
          const result = await this.issueBlindEnrollment(args);
          if (!result.ok) {
            this.lastNotice = `Enrollment refused: ${result.reason}`;
            this.renderAll();
          }
        }
      });
    }

    const receiptsContainer = document.querySelector("#receipts-list");
    if (receiptsContainer) {
      receiptsContainer.addEventListener("click", async (event) => {
        const verifyBtn = event.target.closest(".btn-verify-receipt");
        if (verifyBtn) {
          const receipt = this.receipts.find((r) => r.receiptId === verifyBtn.dataset.receiptId);
          if (!receipt) return;
          const out = document.querySelector(`#verify-${receipt.receiptId}`);
          const res = await verifyDisclosureReceipt(receipt);
          if (out) {
            out.className = `verify-output ${res.valid ? "verify-ok" : "verify-fail"}`;
            out.textContent = `${res.valid ? "VERIFIED" : "FAILED"}: ${res.reason}`;
          }
          return;
        }
        const tamperBtn = event.target.closest(".btn-tamper-receipt");
        if (tamperBtn) {
          const receipt = this.receipts.find((r) => r.receiptId === tamperBtn.dataset.receiptId);
          if (!receipt) return;
          const tampered = structuredClone(receipt);
          tampered.payload.slotId = `${tampered.payload.slotId}-TAMPERED`;
          const out = document.querySelector(`#verify-${receipt.receiptId}`);
          const res = await verifyDisclosureReceipt(tampered);
          if (out) {
            out.className = "verify-output verify-fail";
            out.textContent = `1-BYTE TAMPER DETECTED (Original kept intact): ${res.reason}`;
          }
        }
      });
    }
  }
}

App.page = new App();

if (typeof document !== "undefined") {
  const init = () => {
    App.page.syncFormFromVault();
    App.page.bindDom();
    void App.page.refreshComputedStateAndRender();
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}
