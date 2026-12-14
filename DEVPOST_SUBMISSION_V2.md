# Devpost Submission Copy — BlindScreen (Open Agentic Web Challenge)

> **User Action Required Before Pasting:** Replace `<YOUR_PUBLIC_URL>`, `<YOUR_GITHUB_REPO_URL>`, and `<YOUR_YOUTUBE_VIDEO_URL>` with your live links after pushing and recording.

---

## Project Name
**BlindScreen — Consent-First Research-Participant Matching**

## Tagline (Short Description)
Screen for psychology, neuroscience, and speech research studies privately inside your own browser — sharing only a signed yes/no eligibility proof after consent, never raw health data.

## Public Website URL
`<YOUR_PUBLIC_URL>` *(e.g. `https://canadaofbin-netizen.github.io/blindscreen/`)*

## Public Source Repository (MIT License)
`<YOUR_GITHUB_REPO_URL>`

## Demo Video (YouTube, Public, < 2 min, Own Voice)
`<YOUR_YOUTUBE_VIDEO_URL>`

---

## What It Does & The Problem It Solves

As a Psychology and Language Sciences undergraduate, I saw a quiet privacy problem in how university labs recruit human research participants. Before joining an fMRI, TMS, EEG, or psycholinguistics study, volunteers must answer pre-screening questionnaires covering sensitive special-category health data (UK GDPR Article 9): metallic implants or bonded orthodontic retainers, psychoactive medications, seizure history, claustrophobia, pregnancy, hearing/vision, and sleep disorders.

Today, participants face two bad choices:
1. Fill out separate web forms on every lab's site — disclosing sensitive health conditions even to labs that reject them; or
2. Store a permanent medical and demographic dossier with a centralized commercial recruitment broker that takes high platform fees and locks out smaller academic labs.

A plain website cannot fix this. **BlindScreen** solves it natively on the Open Agentic Web (MVP Profile 0.3):
- **Independent agentified lab pages:** Each demo lab (`Bloomsbury Cognitive Neuroimaging Lab` and `Bloomsbury Speech & Psycholinguistics Lab`) publishes a static open agentic website with structured public inclusion/exclusion rule tables, safety washout intervals, open slots, and a read-only Action Bridge (`bridge/action-bridge.html`).
- **Browser-local sealed screening (`sly_data` boundary):** On the BlindScreen Participant Desk, the participant's screening profile stays strictly inside browser memory (`#sealedVault` and the official runtime's `sly_data`). Deterministic browser code evaluates every lab's public rule table locally, returning only yes/no verdicts and opaque public category codes (such as `MRI_SAFETY_CONTRAINDICATION`) — never telling the lab or the LLM *why* someone was excluded (e.g., never exposing `"titanium retainer"` or `"sertraline"`).
- **Cross-study safety & washout enforcement:** Because the participant's desk sees all shortlisted studies across independent labs, deterministic JavaScript enforces cross-study safety rules — such as a 7-day brain stimulation washout (Rossi et al., 2021) and a 48-hour sleep-consolidation buffer — without any lab seeing the participant's other enrollments.
- **Active Egress Privacy Firewall & Informed-Consent Receipts:** Every outgoing peer request passes through `egress-guard.js` before a Consent Card is shown, blocking emails, phone numbers, NHS IDs, special-category health keywords, and raw vault values before any network fetch. Final enrollment is isolated on a separate specialist agent (`enrollment_desk`) behind an optimistic `expectedVersion` lock and an Informed-Consent Dialog that signs a Web Crypto SHA-256 + ECDSA P-256 minimal-disclosure receipt (`eligibilityProof: "PASS"`, `rawHealthFieldsShared: 0`) with built-in 1-byte tamper detection.

*(Demo data note: Both Bloomsbury peer labs, all six study protocols, and the three sample participant presets are clearly labelled demo/sample datasets grounded in published MHRA MRI 2021, Rossi et al. IFCN TMS 2021, BPS Ethics 2021, and UK ICO Article 9 guidelines.)*

---

## How We Built It (Open Agentic Web Specification Conformance)

- **Unmodified Official Browser Runtime:** Vendors `cognizant-ai-labs/agentic-web/skills/agentify-website/runtime/` verbatim (`c664b0f`) across all three static sites (`0` diffs).
- **Portable 2-Agent Neuro SAN Network + Two Callable Peer Lab Networks:** Authored in Neuro SAN HOCON (`blindscreen_desk.hocon`, `neuroimaging_lab.hocon`, `speech_language_lab.hocon`) and compiled/checked with official `build_network.mjs --manifest --check` (`0` errors, `0` warnings; all agents well under the `16,000`-character call budget).
- **Deny-by-Default `sly_data`:** Local site actions declare `slyData.reads`/`writes`; `ActionRegistry` strips `sly_data` before model consumption, and `participant_coordinator` sets `allow.to_downstream.sly_data: false` so peer labs receive zero private context.
- **Cross-Origin Action Bridges:** All three sites publish `bridge/action-bridge.html` and read-only `bridge/bridge-actions.js` (`callerOrigins: ["*"]`), verified with official `check_partner.mjs` and live 3-origin Chromium E2E tests (`engine.resolveRemote()` + hidden-frame bridge execution).
- **Pluggable Inference (BYOK via Mozilla Otari / OpenRouter):** Default router is `https://api.otari.ai/api/v1` with `alibaba/qwen3.8-flash` and one-click **Connect with Otari** / **Connect with OpenRouter**. Visitors without an API key can test every deterministic screening, washout, egress firewall, and Web Crypto receipt verification step directly on the page, plus view an explicitly labelled **Recorded Demo Walkthrough (No Live LLM)**.

---

## Community Tooling Built & Shared (Potential Impact)

We extracted the privacy and verification core into a standalone, zero-dependency MIT-licensed library at **`packages/sly-eligibility-kit/`** (`README.md`, `sly-proof-evaluator.js`, `egress-guard.js`):
1. **`sly-proof-evaluator.js`:** Deterministic declarative rule evaluator, cross-study washout conflict engine, and Web Crypto SHA-256 + ECDSA P-256 minimal-disclosure receipt signer/verifier for any browser or Node 22+ agentic website.
2. **`egress-guard.js`:** Drop-in wrapper for `engine.onConsent` in the official `agentify-website` runtime that scans outgoing peer requests for PII, health disclosures, sealed vault tokens, and >140-character consent-card truncation before any network contact.

---

## Testing Instructions for Judges

1. **Without an API Key (30-second check):**
   - Open the public site URL. Switch between **Sample A (Bilingual + Metal Retainer)**, **Sample B (Native English + SSRI)**, and **Sample C (Recent tDCS 3 Days Ago)** in Step 1 and watch the local eligibility matrix update with opaque category codes only.
   - Select both `neuro-eeg-vis-wm` and `speech-sleep-vocab` to trigger the deterministic 48-hour cross-study washout warning.
   - In Step 3, click **Simulate Health/PII Leak Attempt (Blocked)** to see `egress-guard.js` block raw vault data before network contact, and click **Blind Enroll** on any eligible study to inspect the Informed-Consent Dialog, sign an ECDSA P-256 receipt, verify it, and test **Simulate 1-Byte Tamper**.
   - In Step 4, click **Play Recorded Demo Walkthrough (No Live LLM)** or click **Test Safe Lab Request (Consent Card)** to preview the live runtime Consent Card.
2. **With Your Own API Key (BYOK — Mozilla Otari, OpenRouter, or OpenAI-compatible):**
   - Expand **AI model settings** in Step 4, click **Connect with Otari** (or paste your key), and try any sample query (e.g., *"Screen my sealed profile against all open demo studies and sign a blind enrollment receipt for speech-bilingual-sin at slot SIN-20270114-1300 using pseudonym P-BLIND-2027."*).
3. **Local 3-Origin Cross-Origin Testing:**
   - Clone the repo and run `npm test` (11/11 Node + runtime + `check_partner.mjs` tests) or `npm run serve` to run the Desk and both Peer Labs across three distinct loopback origins (`127.0.0.1:8080`, `localhost:8081`, `[::1]:8082`).

---

## Mozilla Otari Account & Developer Feedback

- **Otari Account Email:** `canadaofbin@gmail.com`
- **Otari Feedback (1–2 sentences):** When configuring static browser-BYOK agents against hosted Otari, two rough edges slowed onboarding: EU-region keys (`otk_v1_eu_...`) return HTTP 421 against the default `api.otari.ai` host until manually routed to `eu.api.otari.ai/api/v1`, and omitting `max_tokens` (as the stock browser runtime does) triggers HTTP 400 context-window reservation errors on models like `alibaba/qwen3-14b` and `alibaba/qwen3-30b-a3b`. Auto-redirecting or clearly surfacing region mismatches and applying a sensible server-side default `max_tokens` cap for browser clients would make static BYOK onboarding much smoother.
