import { LabApp } from "./lab-page.js";
import { LAB_PROTOCOLS } from "./lab-data.js";

const STUDY_IDS = LAB_PROTOCOLS.map((p) => p.studyId);

export function registerActions(actions) {
  actions.register({
    name: "get_lab_state",
    description:
      "Read this lab's public study catalog, structured eligibility rule tables, washout rules, compensation, ethics references, and cited safety guidelines. Changes nothing. Call before answering questions about available studies.",
    effect: "read",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    execute: () => LabApp.page.getState(),
  });

  actions.register({
    name: "get_study_protocol",
    description:
      "Read one study's full public protocol, declarative eligibility criteria rules, and open slots by studyId. Changes nothing.",
    effect: "read",
    inputSchema: {
      type: "object",
      required: ["studyId"],
      additionalProperties: false,
      properties: {
        studyId: {
          type: "string",
          enum: STUDY_IDS,
          description: "Exact studyId from website_get_lab_state.",
        },
      },
    },
    execute: (args) => LabApp.page.getStudyProtocol(args),
  });

  actions.register({
    name: "list_open_slots",
    description:
      "List open January 2027 appointment slots for all studies or one optional studyId. Changes nothing.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        studyId: {
          type: "string",
          enum: STUDY_IDS,
          description: "Optional exact studyId to filter slots.",
        },
      },
    },
    execute: (args) => LabApp.page.listOpenSlots(args),
  });
}
