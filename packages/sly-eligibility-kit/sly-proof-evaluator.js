// Deterministic minimal-disclosure eligibility evaluator & Web Crypto receipt signer.
// Zero dependencies; runs identically in browsers and Node.js 22+.
// MIT License (c) 2026 Kyubin Yun.

const encoder = new TextEncoder();

/**
 * Deterministically serialize any JSON-compatible value with sorted object keys.
 */
export function canonicalJson(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(",")}]`;
  }
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(",")}}`;
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, "0")).join("");
}

function toBase64Url(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = "";
  for (let i = 0; i < arr.length; i += 1) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Compute lowercase hex SHA-256 over a string or canonicalized JSON object.
 */
export async function sha256Hex(input) {
  const text = typeof input === "string" ? input : canonicalJson(input);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", encoder.encode(text));
  return toHex(digest);
}

/**
 * Evaluate a single declarative criterion rule against a sealed profile.
 * Never returns raw profile values — only a boolean pass/fail.
 */
export function evaluateRule(profile, rule) {
  if (!profile || typeof profile !== "object") return false;
  const val = profile[rule.field];
  switch (rule.op) {
    case "eq":
      return val === rule.value;
    case "neq":
      return val !== rule.value;
    case "gte":
      return typeof val === "number" && Number.isFinite(val) && val >= rule.value;
    case "lte":
      return typeof val === "number" && Number.isFinite(val) && val <= rule.value;
    case "includes":
      return Array.isArray(val) && val.map((x) => String(x).toLowerCase()).includes(String(rule.value).toLowerCase());
    case "min_length":
      return Array.isArray(val) && val.length >= rule.value;
    case "one_of":
      return Array.isArray(rule.value) && rule.value.includes(val);
    default:
      // Fail closed on unknown rule operators.
      return false;
  }
}

/**
 * Evaluate a study protocol against a participant's sealed browser-local profile.
 * Returns ONLY minimal public eligibility output (never raw health/medical answers).
 */
export async function evaluateProtocol(sealedProfile, protocol) {
  const rules = Array.isArray(protocol?.criteria) ? protocol.criteria : [];
  const failedCategoriesSet = new Set();
  let failedRuleCount = 0;

  for (const rule of rules) {
    const passed = evaluateRule(sealedProfile, rule);
    if (!passed) {
      failedRuleCount += 1;
      failedCategoriesSet.add(rule.category || "GENERAL_ELIGIBILITY");
    }
  }

  const eligible = failedRuleCount === 0 && rules.length > 0;
  const failedCategories = [...failedCategoriesSet];
  const protocolSha256 = await sha256Hex({
    studyId: protocol.studyId,
    labId: protocol.labId,
    ethicsRef: protocol.ethicsRef,
    protocolVersion: protocol.protocolVersion,
    criteria: rules,
  });

  const summary = eligible
    ? `Eligible (all ${rules.length} screening checks passed locally; 0 raw health fields disclosed).`
    : `Ineligible (${failedRuleCount} screening criterion not met in: ${failedCategories.join(", ")}; underlying personal answers remain sealed).`;

  return {
    studyId: protocol.studyId,
    labId: protocol.labId,
    labName: protocol.labName,
    title: protocol.title,
    modality: protocol.modality,
    durationMinutes: protocol.durationMinutes,
    compensation: protocol.compensation,
    ethicsRef: protocol.ethicsRef,
    protocolVersion: protocol.protocolVersion,
    protocolSha256,
    eligible,
    checkedRuleCount: rules.length,
    failedRuleCount,
    failedCategories,
    summary,
  };
}

/**
 * Deterministic cross-study safety, washout, and weekly time-budget conflict checker.
 * Evaluates multiple protocols across independent labs without disclosing private details.
 */
export function checkCrossStudyConflicts(selectedProtocols, sealedProfile = {}) {
  const protocols = Array.isArray(selectedProtocols) ? selectedProtocols : [];
  const conflicts = [];

  const totalMinutes = protocols.reduce((acc, p) => acc + (Number(p.durationMinutes) || 0), 0);
  const totalHours = Number((totalMinutes / 60).toFixed(2));
  const weeklyHoursCap = Number(sealedProfile.weeklyStudyHoursCap) > 0
    ? Number(sealedProfile.weeklyStudyHoursCap)
    : 6;

  if (totalHours > weeklyHoursCap) {
    conflicts.push({
      code: "WEEKLY_TIME_BUDGET_EXCEEDED",
      studyIds: protocols.map((p) => p.studyId),
      requiredGapDays: 0,
      message: `Selected studies total ${totalHours} hours, above your weekly cap of ${weeklyHoursCap} hours.`,
    });
  }

  // 1) Brain stimulation washout rule (Rossi et al., 2021 IFCN safety consensus)
  const stimStudies = protocols.filter((p) => p.washoutGroup === "brain_stimulation");
  if (stimStudies.length > 1) {
    const gap = Math.max(...stimStudies.map((p) => Number(p.minWashoutDays) || 7));
    conflicts.push({
      code: "STIMULATION_WASHOUT_GAP_REQUIRED",
      studyIds: stimStudies.map((p) => p.studyId),
      requiredGapDays: gap,
      message: `Schedule brain-stimulation studies at least ${gap} days apart per safety washout rules.`,
    });
  }

  // 2) Overnight sleep protocol conflict with same-window neuroimaging/caffeine-restricted tasks
  const sleepStudies = protocols.filter((p) => p.washoutGroup === "sleep_protocol");
  const neuroStudies = protocols.filter((p) =>
    ["fmri", "eeg", "tms"].includes(String(p.modality || "").toLowerCase()),
  );
  if (sleepStudies.length > 0 && neuroStudies.length > 0) {
    const gap = Math.max(...sleepStudies.map((p) => Number(p.minWashoutDays) || 2));
    conflicts.push({
      code: "SLEEP_PROTOCOL_SEPARATION_REQUIRED",
      studyIds: [...sleepStudies.map((p) => p.studyId), ...neuroStudies.map((p) => p.studyId)],
      requiredGapDays: gap,
      message: `Keep at least ${gap} days (48h) between the overnight sleep study and neuroimaging sessions so sleep/caffeine controls stay valid.`,
    });
  }

  // 3) Check chosen slot date collisions if slots are attached
  const withSlots = protocols.filter((p) => p.selectedSlotDate);
  for (let i = 0; i < withSlots.length; i += 1) {
    for (let j = i + 1; j < withSlots.length; j += 1) {
      const a = withSlots[i];
      const b = withSlots[j];
      const dayDiff = Math.abs(
        Math.round((Date.parse(a.selectedSlotDate) - Date.parse(b.selectedSlotDate)) / 86400000),
      );
      if (a.selectedSlotDate === b.selectedSlotDate && a.selectedSlotTime === b.selectedSlotTime) {
        conflicts.push({
          code: "SLOT_TIME_OVERLAP",
          studyIds: [a.studyId, b.studyId],
          requiredGapDays: 0,
          message: `Slot collision on ${a.selectedSlotDate} at ${a.selectedSlotTime} between ${a.studyId} and ${b.studyId}.`,
        });
      }
      if (
        (a.washoutGroup === "sleep_protocol" || b.washoutGroup === "sleep_protocol")
        && dayDiff < 2
      ) {
        conflicts.push({
          code: "SLEEP_WINDOW_DATE_CONFLICT",
          studyIds: [a.studyId, b.studyId],
          requiredGapDays: 2,
          message: `Chosen dates (${a.selectedSlotDate} and ${b.selectedSlotDate}) are under 48 hours apart during a sleep consolidation protocol.`,
        });
      }
    }
  }

  return {
    ok: conflicts.length === 0,
    studyCount: protocols.length,
    conflictCount: conflicts.length,
    totalMinutes,
    totalHours,
    weeklyHoursCap,
    conflicts,
  };
}

/**
 * Generate an ephemeral browser-local ECDSA P-256 keypair for signing minimal-disclosure receipts.
 */
export async function generateSigningKeyPair() {
  const keyPair = await globalThis.crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"],
  );
  const publicKeyJwk = await globalThis.crypto.subtle.exportKey("jwk", keyPair.publicKey);
  return {
    privateKey: keyPair.privateKey,
    publicKey: keyPair.publicKey,
    publicKeyJwk,
  };
}

/**
 * Issue a signed, minimal-disclosure eligibility and enrollment receipt.
 * Refuses to sign if the study verdict is not eligible.
 */
export async function issueMinimalDisclosureReceipt({
  pseudonym,
  verdict,
  slot,
  keyPair,
  issuedAt = new Date().toISOString(),
}) {
  if (!verdict || verdict.eligible !== true) {
    throw new Error("Cannot issue eligibility receipt for an ineligible protocol.");
  }
  if (!pseudonym || typeof pseudonym !== "string" || pseudonym.trim().length < 3) {
    throw new Error("A pseudonymous participant code (at least 3 characters) is required.");
  }
  if (!slot || !slot.slotId) {
    throw new Error("A valid study slot is required.");
  }

  const activeKeys = keyPair || (await generateSigningKeyPair());
  const payload = {
    schemaVersion: "blindscreen-receipt/v1",
    issuedAt,
    participantPseudonym: pseudonym.trim(),
    labId: verdict.labId,
    labName: verdict.labName,
    studyId: verdict.studyId,
    studyTitle: verdict.title,
    ethicsRef: verdict.ethicsRef,
    protocolVersion: verdict.protocolVersion,
    protocolSha256: verdict.protocolSha256,
    slotId: slot.slotId,
    slotDate: slot.date,
    slotTime: slot.time,
    compensation: verdict.compensation,
    eligibilityProof: "PASS",
    checkedRuleCount: verdict.checkedRuleCount,
    rawHealthFieldsShared: 0,
    disclosedFields: [
      "participantPseudonym",
      "studyId",
      "slotId",
      "eligibilityProof",
      "protocolSha256",
    ],
    withheldCategories: [
      "medical_history",
      "medications",
      "mri_implant_details",
      "language_background",
      "real_name_and_email",
    ],
  };

  const payloadCanonical = canonicalJson(payload);
  const payloadSha256 = await sha256Hex(payloadCanonical);
  const sigBuffer = await globalThis.crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    activeKeys.privateKey,
    encoder.encode(payloadCanonical),
  );

  return {
    receiptId: `BS-${payloadSha256.slice(0, 10).toUpperCase()}`,
    payload,
    payloadSha256,
    signatureAlg: "ECDSA-P256-SHA256",
    signature: toBase64Url(sigBuffer),
    publicKeyJwk: activeKeys.publicKeyJwk,
  };
}

/**
 * Verify both SHA-256 digest and ECDSA P-256 signature of a BlindScreen receipt.
 * Detects any 1-byte modification to the payload or digest.
 */
export async function verifyDisclosureReceipt(receipt) {
  if (!receipt || !receipt.payload || !receipt.signature || !receipt.publicKeyJwk) {
    return { valid: false, reason: "Missing receipt payload, signature, or public key." };
  }
  try {
    const payloadCanonical = canonicalJson(receipt.payload);
    const recomputedHash = await sha256Hex(payloadCanonical);
    if (recomputedHash !== receipt.payloadSha256) {
      return {
        valid: false,
        reason: "SHA-256 digest mismatch: receipt payload was modified after signing.",
        expectedHash: receipt.payloadSha256,
        recomputedHash,
      };
    }
    const pubKey = await globalThis.crypto.subtle.importKey(
      "jwk",
      receipt.publicKeyJwk,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"],
    );
    const sigOk = await globalThis.crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      pubKey,
      fromBase64Url(receipt.signature),
      encoder.encode(payloadCanonical),
    );
    if (!sigOk) {
      return {
        valid: false,
        reason: "ECDSA P-256 signature verification failed.",
      };
    }
    if (receipt.payload.rawHealthFieldsShared !== 0) {
      return {
        valid: false,
        reason: "Receipt violates minimal-disclosure invariant (rawHealthFieldsShared !== 0).",
      };
    }
    return {
      valid: true,
      receiptId: receipt.receiptId,
      payloadSha256: recomputedHash,
      reason: "SHA-256 digest and ECDSA P-256 signature verified intact.",
    };
  } catch (error) {
    return {
      valid: false,
      reason: `Verification error: ${error.message || String(error)}`,
    };
  }
}
