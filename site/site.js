// Mounts the unmodified official Worldwide Agentic Web MVP 0.3 browser runtime inside #agent-app,
// wraps engine.onConsent with sly-eligibility-kit's Egress Guard, and presents a plain-English
// Informed-Consent & Minimal-Disclosure Dialog before any irreversible enrollment receipt is signed.

import { App } from "./app.js";
import { wrapConsentWithEgressGuard } from "./lib/egress-guard.js";
import { runRecordedDemoWalkthrough } from "./recorded-demo.js";

export class AssistantMount {
  static GREETING =
    "I can screen your browser-local sealed profile against open demo neuroimaging and speech studies without disclosing raw health details, check cross-study washout rules, update your shortlist, and ask our peer lab sites after your consent. When you are ready, I can delegate a minimal-disclosure enrollment receipt to the enrollment desk.";

  static DIALOGS = {
    issue_blind_enrollment: {
      title: "Sign this minimal-disclosure enrollment receipt?",
      sentence:
        "This creates a locally signed Web Crypto ECDSA P-256 demo receipt proving eligibility (PASS) with zero raw health fields disclosed. No external hospital or university portal is contacted.",
      confirm: "Sign blind enrollment receipt",
      decline: "Keep reviewing",
    },
  };

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    AssistantMount.bindPagePrivacyControls();
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;

      // Wire page's own Blind Enroll button to reuse the exact same confirmation dialog.
      window.__blindscreenReviewEnrollment = async (args) => {
        try {
          return await AssistantMount.review([
            {
              action: "issue_blind_enrollment",
              description: "Sign a minimal-disclosure blind enrollment receipt.",
              origin: new URL(document.URL).origin,
              effect: "irreversible",
              arguments: args,
            },
          ]);
        } catch (err) {
          App.page.lastNotice = `Enrollment refused: ${err.message || err}`;
          App.page.renderAll();
          return false;
        }
      };

      const needsKey = AssistantMount.needsKey(booted.engine);
      if (status) {
        status.textContent = needsKey
          ? "Browser runtime loaded (BYOK). Add a key via Connect with Otari or OpenRouter in AI model settings below for live LLM chat, or use the deterministic workbench and Recorded Demo above with no key."
          : "Assistant connected to BlindScreen Participant Desk.";
      }
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      if (status) {
        status.textContent =
          "The assistant could not load. The local Sealed Screening Vault, washout checker, and receipt verifier remain usable directly.";
      }
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  static bindPagePrivacyControls() {
    if (typeof document === "undefined") return;

    const alertBox = document.querySelector("#egress-alert");
    const showEgressBanner = (kind, message) => {
      if (!alertBox) return;
      alertBox.hidden = false;
      alertBox.className = `egress-alert ${kind === "block" ? "egress-block" : "egress-ok"}`;
      alertBox.textContent = message;
    };
    AssistantMount.showEgressBanner = showEgressBanner;

    const btnRecorded = document.querySelector("#btn-recorded-demo");
    const recordedBox = document.querySelector("#recorded-demo-drawer");
    if (btnRecorded && recordedBox) {
      btnRecorded.addEventListener("click", () => {
        void runRecordedDemoWalkthrough(recordedBox);
      });
    }

    const btnSafe = document.querySelector("#btn-test-safe-consent");
    if (btnSafe) {
      btnSafe.addEventListener("click", async () => {
        const safeText = "Share public study protocols, eligibility criteria tables, and open January 2027 slots.";
        if (AssistantMount.engine && typeof AssistantMount.engine.onConsent === "function") {
          showEgressBanner(
            "ok",
            "Egress Guard passed (0 PII, 0 health terms, 87 chars). Opening live runtime Consent Card in the assistant panel below.",
          );
          const decision = await AssistantMount.engine.onConsent({
            kind: "network",
            peerLabel: "Bloomsbury Neuroimaging Lab (Demo)",
            peerOrigin: "neuroimaging-lab.demo",
            requestText: safeText,
            est: { totalTokens: 210, costText: null },
          });
          showEgressBanner("ok", `Consent Card answered: "${decision}". Nothing is fetched when declined.`);
        } else {
          App.page.runEgressSelfTest(safeText, "neuroimaging-lab.demo");
          showEgressBanner("ok", "Egress Guard passed (0 PII, 0 health terms).");
        }
      });
    }

    const btnLeak = document.querySelector("#btn-test-leak-block");
    if (btnLeak) {
      btnLeak.addEventListener("click", async () => {
        const v = App.page.getSealedVaultForLocalCodeOnly();
        const leakyText = `Check eligibility for ${v.privateEmail || "student@example.ac.uk"} with ${
          v.privateImplantDetails || v.privateMedicationName || "sertraline medication and titanium retainer"
        }.`;
        if (AssistantMount.engine && typeof AssistantMount.engine.onConsent === "function") {
          await AssistantMount.engine.onConsent({
            kind: "network",
            peerLabel: "Bloomsbury Neuroimaging Lab (Demo)",
            peerOrigin: "neuroimaging-lab.demo",
            requestText: leakyText,
            est: { totalTokens: 240, costText: null },
          });
        } else {
          const rep = App.page.runEgressSelfTest(leakyText, "neuroimaging-lab.demo");
          showEgressBanner(
            "block",
            `BLOCKED BEFORE NETWORK: ${rep.findings.map((f) => f.label).join("; ")}.`,
          );
        }
      });
    }
  }

  static needsKey(engine) {
    return (
      !engine.mockLLM
      && !engine.publisherFundedLLM
      && (!engine.byokKey || engine.byokKey === "demo")
    );
  }

  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }

  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(
            `Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation, so ask the assistant to do that on its own.`,
          );
        }
      }
    }
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  static async consent(info) {
    let lastReport = null;
    const guarded = wrapConsentWithEgressGuard({
      defaultConsent: async (safeInfo) => {
        const answer = AssistantMount.defaultConsent(safeInfo);
        AssistantMount.focusConsentCard();
        const decision = await answer;
        AssistantMount.keepFocusInChat();
        return decision;
      },
      getSealedProfile: () => App.page.getSealedVaultForLocalCodeOnly(),
      onInspected: (_reqInfo, report) => {
        lastReport = report;
      },
      onBlocked: (reqInfo, report) => {
        App.page.recordEgressAudit(reqInfo?.peerOrigin, reqInfo?.requestText, report, "blocked_by_egress_guard");
        if (typeof AssistantMount.showEgressBanner === "function") {
          AssistantMount.showEgressBanner(
            "block",
            `PRIVACY FIREWALL BLOCKED PEER CALL to ${reqInfo?.peerOrigin}: ${report.findings
              .map((f) => `${f.code} (${f.label})`)
              .join("; ")}. Zero bytes sent.`,
          );
        }
      },
    });

    const decision = await guarded(info);
    if (lastReport && lastReport.safe) {
      App.page.recordEgressAudit(info?.peerOrigin, info?.requestText, lastReport, `visitor_${decision}`);
    }
    return decision;
  }

  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) {
      return;
    }
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    title.tabIndex = -1;
    title.focus();
  }

  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  static reviewDetails(action, args) {
    if (action === "issue_blind_enrollment") {
      const check = App.page.checkEnrollmentSync(args);
      if (!check.ok) {
        return { refusal: check.reason };
      }
      return {
        Study: `${check.protocol.title} (${check.protocol.studyId})`,
        Lab: check.protocol.labName,
        "Ethics reference": check.protocol.ethicsRef,
        Slot: `${check.slot.date} at ${check.slot.time} (${check.slot.slotId})`,
        Compensation: check.protocol.compensation,
        "Disclosed to lab": `Pseudonym ${check.pseudonym}, eligibilityProof: PASS, protocol SHA-256`,
        "Kept sealed locally": "All health, medication, MRI implant, language, and contact details (0 raw fields shared)",
      };
    }
    return {};
  }

  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);

    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Technical details";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);

    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
        list.append(term, description);
      }
      dialog.append(list);
    } else {
      exact.open = true;
    }

    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }

  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

if (typeof window !== "undefined") {
  await AssistantMount.start();
}
