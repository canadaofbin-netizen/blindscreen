import "./lab-page.js";

export class AssistantMount {
  static GREETING =
    "I can list our sample bilingual speech-in-noise, conversational acoustics, and overnight vocabulary consolidation studies, their eligibility criteria tables, and open January 2027 slots. Never enter personal health records here — screen locally on the BlindScreen Participant Desk.";

  static DIALOGS = {};

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      const needsKey =
        !booted.engine.mockLLM
        && !booted.engine.publisherFundedLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      if (status) {
        status.textContent = needsKey
          ? "Lab agent ready (BYOK). Add a key in AI model settings below, or browse all study protocols above directly."
          : "Lab agent connected to public study protocols.";
      }
      if (!needsKey) {
        const first = document.querySelector("#ns-msgs .ns-msg.bot");
        if (first) first.textContent = AssistantMount.GREETING;
      }
      return booted.engine;
    } catch (error) {
      if (status) {
        status.textContent = "Assistant could not load. All study protocols above remain readable directly.";
      }
      console.error("Lab assistant startup failed", error);
      return null;
    }
  }
}

if (typeof window !== "undefined") {
  await AssistantMount.start();
}
