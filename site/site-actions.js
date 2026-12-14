// Registers BlindScreen Participant Desk site actions with the official WWAW browser runtime.
// Uses real slyData reads/writes so private screening tokens stay outside LLM messages.

import { App, ALL_STUDY_IDS, ALL_LABS } from "./app.js";

const LAB_IDS = ALL_LABS.map((l) => l.labId);

export function registerActions(actions) {
  actions.register({
    name: "get_desk_state",
    description:
      "Read today's date, page version, linked peer lab URLs, public study list, current shortlist, latest minimal eligibility verdicts, cross-study washout summary, and issued receipts. Never returns raw health answers. Changes nothing. Call this before answering state questions or locking an enrollment.",
    effect: "read",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    execute: () => App.page.getDeskState(),
  });

  actions.register({
    name: "screen_studies",
    description:
      "Evaluate public study protocols locally against the participant's sealed browser vault. Returns only yes/no eligibility verdicts and opaque failure categories (never medical diagnoses, medications, or personal notes). Changes nothing. Call whenever checking eligibility.",
    effect: "read",
    slyData: {
      reads: ["last_screening_token"],
      writes: ["last_screening_token"],
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        labId: {
          type: "string",
          enum: LAB_IDS,
          description: "Optional exact labId to screen only one lab.",
        },
        modality: {
          type: "string",
          maxLength: 40,
          description: "Optional modality filter such as fmri, tms, eeg, or behavioural.",
        },
      },
    },
    execute: (args) => App.page.screenStudies(args),
  });

  actions.register({
    name: "check_washout_plan",
    description:
      "Deterministically check a set of studies for cross-study safety washout rules (7-day brain stimulation gap, 48h sleep protocol separation), slot collisions, and weekly hour limits without revealing sealed health answers. Changes nothing.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        studyIds: {
          type: "array",
          minItems: 1,
          maxItems: 6,
          items: { type: "string", enum: ALL_STUDY_IDS },
          description: "Exact studyIds to check together.",
        },
      },
    },
    execute: (args) => App.page.checkWashoutPlan(args),
  });

  actions.register({
    name: "save_shortlist",
    description:
      "Replace the participant's study shortlist on the page and recompute cross-study washout checks. Call only when the visitor asks to update their shortlist.",
    effect: "write",
    inputSchema: {
      type: "object",
      required: ["studyIds"],
      additionalProperties: false,
      properties: {
        studyIds: {
          type: "array",
          minItems: 0,
          maxItems: 6,
          items: { type: "string", enum: ALL_STUDY_IDS },
          description: "Exact studyIds to keep on the shortlist.",
        },
      },
    },
    execute: (args) => App.page.saveShortlist(args),
  });

  actions.register({
    name: "issue_blind_enrollment",
    description:
      "Sign a minimal-disclosure Web Crypto ECDSA P-256 enrollment receipt (pseudonym, studyId, slotId, eligibilityProof PASS, protocolSha256; 0 raw health fields) after the browser's confirmation dialog. Call website_get_desk_state in the same turn first to pass the latest expectedVersion. Never ask for real names, emails, or medical details; ask only for studyId, slotId, and an anonymous pseudonym.",
    effect: "irreversible",
    slyData: {
      writes: ["sealed_enrollment_audit_key"],
    },
    inputSchema: {
      type: "object",
      required: ["studyId", "slotId", "pseudonym", "expectedVersion"],
      additionalProperties: false,
      properties: {
        studyId: {
          type: "string",
          enum: ALL_STUDY_IDS,
          description: "Exact eligible studyId from website_screen_studies.",
        },
        slotId: {
          type: "string",
          minLength: 4,
          maxLength: 40,
          description: "Exact open slotId for that study from website_get_desk_state.",
        },
        pseudonym: {
          type: "string",
          minLength: 3,
          maxLength: 24,
          description: "Anonymous participant code (no spaces or emails, e.g. P-BLIND-2027).",
        },
        expectedVersion: {
          type: "integer",
          minimum: 1,
          maximum: 100000,
          description: "Latest desk version returned by website_get_desk_state in this same turn.",
        },
      },
    },
    execute: (args) => App.page.issueBlindEnrollment(args),
  });
}
