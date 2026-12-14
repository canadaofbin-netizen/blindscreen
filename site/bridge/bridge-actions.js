// Public read-only bridge exposed by BlindScreen Participant Desk to other agentic websites.
// Strictly shares ONLY non-personal protocol capabilities — NEVER exposes participant vault,
// shortlist, verdicts, or receipts across origins.

export function registerActions(actions) {
  actions.register({
    name: "get_desk_state",
    description:
      "Read BlindScreen's public non-personal capabilities, supported eligibility rule operators, and linked demo lab catalog metadata. Returns zero participant data. Changes nothing.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    execute: () => ({
      deskName: "BlindScreen Participant Desk",
      bridgePolicy: "zero_participant_data_exposed",
      supportedRuleOperators: ["eq", "neq", "gte", "lte", "includes", "min_length", "one_of"],
      receiptFormat: "blindscreen-receipt/v1 (SHA-256 + ECDSA-P256)",
      note: "Participant screening profiles stay sealed in the visitor's own browser tab and are never accessible over the action bridge.",
    }),
  });
}
