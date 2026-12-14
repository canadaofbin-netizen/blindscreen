// Clearly labelled Recorded Demo Walkthrough (no live LLM API call).
// Runs real deterministic local screening + washout + egress guard code on the page
// and replays an annotated walkthrough so judges without a BYOK key can inspect the full flow.

import { App } from "./app.js";

export const RECORDED_DEMO_STEPS = [
  {
    step: 1,
    actor: "Participant (Sample Preset A — Bilingual student with bonded metal retainer)",
    badge: "RECORDED DEMO STEP 1/5",
    text: "Which open studies across the two demo labs am I eligible for, and can I combine an EEG session with the overnight sleep vocabulary study?",
    actionNote: "Local sealed vault stays in browser memory (#sealedVault). 0 health fields sent to any model or lab.",
  },
  {
    step: 2,
    actor: "BlindScreen Egress Guard -> Consent Card (Neuroimaging Lab & Speech Lab)",
    badge: "RECORDED DEMO STEP 2/5",
    text: "Outgoing peer request checked (89 chars, 0 PII, 0 health terms): 'Share public study protocols, eligibility rule tables, and open January 2027 slots.'",
    actionNote: "Approved on Consent Card -> fetched public protocol JSON via peer Action Bridges.",
  },
  {
    step: 3,
    actor: "Local Deterministic Screening (website_screen_studies)",
    badge: "RECORDED DEMO STEP 3/5",
    text: "Evaluated 6 protocols locally against sealed vault: 4 ELIGIBLE (EEG Visual Working Memory, Bilingual Speech-in-Noise, Turn-Taking Acoustics, Overnight Sleep Vocabulary) and 2 INELIGIBLE (3T fMRI -> MRI_SAFETY_CONTRAINDICATION; TMS -> METALLIC_HEAD_SAFETY). Underlying detail ('titanium retainer') never entered the LLM or lab.",
    actionNote: "sly_data token recorded internally; stripped before model sees tool receipt.",
  },
  {
    step: 4,
    actor: "Cross-Study Washout Check (website_check_washout_plan)",
    badge: "RECORDED DEMO STEP 4/5",
    text: "Pairing EEG (2027-01-15) with Overnight Sleep Vocabulary (2027-01-15) triggers SLEEP_PROTOCOL_SEPARATION_REQUIRED + SLEEP_WINDOW_DATE_CONFLICT (minimum 48h buffer). Switching Sleep Vocabulary to 2027-01-21 or pairing Bilingual Speech-in-Noise (2027-01-14) + EEG (2027-01-15) clears all conflicts.",
    actionNote: "Deterministic JS rules decide safety; the model only explains.",
  },
  {
    step: 5,
    actor: "Enrollment Specialist (enrollment_desk -> Informed-Consent Confirmation)",
    badge: "RECORDED DEMO STEP 5/5",
    text: "Delegates irreversible website_issue_blind_enrollment with expectedVersion lock. Browser shows Informed-Consent Dialog confirming: Pseudonym P-BLIND-2027, study speech-bilingual-sin, eligibilityProof PASS, rawHealthFieldsShared: 0 -> signs verifiable Web Crypto ECDSA P-256 receipt.",
    actionNote: "To run a LIVE LLM turn with your own key, expand AI model settings in #agent-app below (Connect with Otari or OpenRouter).",
  },
];

export async function runRecordedDemoWalkthrough(container) {
  if (!container) return;
  App.page.loadPreset("bilingual_retainer");
  await App.page.saveShortlist({
    studyIds: ["neuro-eeg-vis-wm", "speech-sleep-vocab"],
    slotByStudy: {
      "neuro-eeg-vis-wm": "EEG-20270115-1000",
      "speech-sleep-vocab": "SLP-20270115-0930",
    },
  });
  App.page.runEgressSelfTest(
    "Share public study protocols, eligibility rule tables, and open January 2027 slots.",
    "bloomsbury-neuroimaging.demo",
  );

  container.hidden = false;
  container.innerHTML = `
    <div class="recorded-header">
      <span class="pill pill-demo">RECORDED DEMO — NO LIVE LLM CALL</span>
      <span>Replaying annotated 5-step walkthrough while running real local deterministic screening &amp; washout checks on the page above.</span>
    </div>
    <ol class="recorded-steps">
      ${RECORDED_DEMO_STEPS.map(
        (s) => `
          <li>
            <div class="rec-meta"><strong>${s.badge}</strong> · ${s.actor}</div>
            <p>${s.text}</p>
            <div class="sub">${s.actionNote}</div>
          </li>
        `,
      ).join("")}
    </ol>
  `;
}
