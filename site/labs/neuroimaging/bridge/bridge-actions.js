// Public read-only actions shared by Bloomsbury Cognitive Neuroimaging Lab (Demo Site)
// with any calling Open Agentic Website through its action bridge.
// Returns ONLY public study protocols, rule tables, and anonymous open slot counts.
import { LAB_PROTOCOLS, getLabCatalog, getProtocolById, getOpenSlots } from "../lab-data.js";

const STUDY_IDS = LAB_PROTOCOLS.map((p) => p.studyId);

export function registerActions(actions) {
  actions.register({
    name: "get_lab_state",
    description:
      "Read this lab's public study catalog, structured eligibility rule tables, washout rules, compensation, ethics references, and cited safety guidelines. Changes nothing.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    execute: () => getLabCatalog(),
  });

  actions.register({
    name: "get_study_protocol",
    description:
      "Read one study's full public protocol, declarative eligibility criteria rules, and open slots by studyId. Changes nothing.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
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
    execute: (args) => getProtocolById(args?.studyId || ""),
  });

  actions.register({
    name: "list_open_slots",
    description:
      "List open January 2027 appointment slots for all studies or one optional studyId. Changes nothing.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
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
    execute: (args) => getOpenSlots(args?.studyId || ""),
  });
}
