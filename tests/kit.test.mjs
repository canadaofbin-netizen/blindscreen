import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateProtocol,
  checkCrossStudyConflicts,
  generateSigningKeyPair,
  issueMinimalDisclosureReceipt,
  verifyDisclosureReceipt,
  inspectOutgoingRequest,
  wrapConsentWithEgressGuard,
} from "../packages/sly-eligibility-kit/index.js";

const SAMPLE_FMRI_PROTOCOL = {
  studyId: "neuro-fmri-word-pred",
  labId: "bloomsbury-neuroimaging",
  labName: "Bloomsbury Cognitive Neuroimaging Lab (Demo)",
  title: "Auditory Word Prediction 3T fMRI Study",
  modality: "fmri",
  durationMinutes: 90,
  compensation: "GBP 25 bank voucher",
  ethicsRef: "DEMO-ETH-2026-101",
  protocolVersion: "2026.12",
  washoutGroup: "neuroimaging",
  minWashoutDays: 0,
  criteria: [
    { field: "age", op: "gte", value: 18, category: "AGE_RANGE" },
    { field: "age", op: "lte", value: 45, category: "AGE_RANGE" },
    { field: "handedness", op: "eq", value: "right", category: "LATERALITY" },
    { field: "fluentLanguages", op: "includes", value: "english", category: "LANGUAGE_PROFILE" },
    { field: "mriMetalImplant", op: "eq", value: false, category: "MRI_SAFETY_CONTRAINDICATION" },
    { field: "claustrophobia", op: "eq", value: false, category: "MRI_SAFETY_CONTRAINDICATION" },
    { field: "seizureOrEpilepsyHistory", op: "eq", value: false, category: "NEUROLOGICAL_SAFETY" },
  ],
};

const SEALED_PROFILE_INELIGIBLE_MRI = {
  age: 20,
  handedness: "right",
  fluentLanguages: ["english", "korean"],
  mriMetalImplant: true,
  claustrophobia: false,
  seizureOrEpilepsyHistory: false,
  psychoactiveMedication: false,
  privateImplantDetails: "Bonded titanium lingual orthodontic retainer",
  privateMedicalNotes: "Takes 50mg sertraline daily",
  privateEmail: "student.private@example.ac.uk",
  weeklyStudyHoursCap: 4,
};

const SEALED_PROFILE_ELIGIBLE = {
  ...SEALED_PROFILE_INELIGIBLE_MRI,
  mriMetalImplant: false,
  privateImplantDetails: "",
};

test("evaluateProtocol returns opaque category on exclusion and leaks zero raw medical strings", async () => {
  const verdict = await evaluateProtocol(SEALED_PROFILE_INELIGIBLE_MRI, SAMPLE_FMRI_PROTOCOL);
  assert.equal(verdict.eligible, false);
  assert.equal(verdict.failedRuleCount, 1);
  assert.deepEqual(verdict.failedCategories, ["MRI_SAFETY_CONTRAINDICATION"]);

  const serialized = JSON.stringify(verdict).toLowerCase();
  assert.equal(serialized.includes("retainer"), false);
  assert.equal(serialized.includes("titanium"), false);
  assert.equal(serialized.includes("sertraline"), false);
  assert.equal(serialized.includes("student.private"), false);
});

test("issueMinimalDisclosureReceipt signs and verifies intact, and detects 1-byte tamper", async () => {
  const verdict = await evaluateProtocol(SEALED_PROFILE_ELIGIBLE, SAMPLE_FMRI_PROTOCOL);
  assert.equal(verdict.eligible, true);

  const keyPair = await generateSigningKeyPair();
  const receipt = await issueMinimalDisclosureReceipt({
    pseudonym: "P-9A2F4C",
    verdict,
    slot: { slotId: "FMRI-TUE-1000", date: "2027-01-14", time: "10:00 GMT" },
    keyPair,
  });

  assert.equal(receipt.payload.eligibilityProof, "PASS");
  assert.equal(receipt.payload.rawHealthFieldsShared, 0);
  const verified = await verifyDisclosureReceipt(receipt);
  assert.equal(verified.valid, true);

  // 1-byte tamper test on slotId
  const tampered = structuredClone(receipt);
  tampered.payload.slotId = "FMRI-TUE-1001";
  const failed = await verifyDisclosureReceipt(tampered);
  assert.equal(failed.valid, false);
  assert.match(failed.reason, /SHA-256 digest mismatch/i);
});

test("checkCrossStudyConflicts catches brain stimulation washout, sleep separation, and time caps", () => {
  const result = checkCrossStudyConflicts(
    [
      {
        studyId: "neuro-tms-motor-rt",
        modality: "tms",
        washoutGroup: "brain_stimulation",
        minWashoutDays: 7,
        durationMinutes: 60,
        selectedSlotDate: "2027-01-14",
        selectedSlotTime: "14:00 GMT",
      },
      {
        studyId: "speech-sleep-vocab",
        modality: "behavioural_sleep",
        washoutGroup: "sleep_protocol",
        minWashoutDays: 2,
        durationMinutes: 120,
        selectedSlotDate: "2027-01-15",
        selectedSlotTime: "09:30 GMT",
      },
    ],
    { weeklyStudyHoursCap: 2.5 },
  );
  assert.equal(result.ok, false);
  const codes = result.conflicts.map((c) => c.code);
  assert.ok(codes.includes("WEEKLY_TIME_BUDGET_EXCEEDED"));
  assert.ok(codes.includes("SLEEP_PROTOCOL_SEPARATION_REQUIRED"));
  assert.ok(codes.includes("SLEEP_WINDOW_DATE_CONFLICT"));
});

test("egress-guard blocks PII, health disclosures, and sealed vault tokens before consent", async () => {
  const safe = inspectOutgoingRequest(
    "Share public study protocols, eligibility criteria tables, and open slots for January 2027.",
    SEALED_PROFILE_INELIGIBLE_MRI,
  );
  assert.equal(safe.safe, true);
  assert.equal(safe.severity, "allow");

  const leakedHealth = inspectOutgoingRequest(
    "Is someone with a titanium orthodontic retainer taking sertraline eligible?",
    SEALED_PROFILE_INELIGIBLE_MRI,
  );
  assert.equal(leakedHealth.safe, false);
  assert.equal(leakedHealth.severity, "block");

  const leakedEmail = inspectOutgoingRequest(
    "Contact student.private@example.ac.uk about available slots.",
    SEALED_PROFILE_INELIGIBLE_MRI,
  );
  assert.equal(leakedEmail.safe, false);

  let reachedDefaultConsent = false;
  let blockedReason = null;
  const wrapped = wrapConsentWithEgressGuard({
    defaultConsent: async () => {
      reachedDefaultConsent = true;
      return "allow";
    },
    getSealedProfile: () => SEALED_PROFILE_INELIGIBLE_MRI,
    onBlocked: (_info, report) => {
      blockedReason = report.findings[0]?.code;
    },
  });

  const decision = await wrapped({
    peerOrigin: "neuro-lab.example",
    requestText: "Check if a participant with epilepsy and retainer fits.",
  });
  assert.equal(decision, "decline");
  assert.equal(reachedDefaultConsent, false);
  assert.ok(blockedReason);
});
