# PLAN_V2 — Open Agentic Web Challenge (2026-12-14)

## 1. Past Winners & Competitive Landscape Analysis

This challenge is the inaugural **Open Agentic Web Challenge** (winners announced at Davos in Jan 2027), so no prior winners of this exact event exist yet. We studied its two closest predecessors plus the live 128-site public directory (`cognizant-ai-labs/agentic-web/docs/agentic_websites.md`, fetched 2026-12-14):

### Closest Predecessors
1. **MIT NANDAHack (July 2026, MIT Media Lab — co-organized by Judge Ramesh Raskar's Project NANDA):**
   - **1st Place — AgentPress:** Autonomous agent-to-agent newsroom with a deterministic 8-factor rubric and deterministic 80% revenue share (agents discover/file, deterministic code scores and settles).
   - **2nd Place — 2036 Agentic Town (Civil Ledger):** Civic governance & verifiable records for agent interactions.
   - **3rd Place — Litmus (Secure NANDA):** Agent-safety honeypot testing untrusted web-reading tools.
   - **Why they won:** Each solved an agent-native coordination or trust problem that a single ordinary web page cannot solve, and separated LLM coordination from deterministic code guarantees.
2. **Cognizant Neuro SAN Multi-Agent Accelerator Hackathon (2026, 300+ submissions, 20 winners):**
   - **Why winners stood out:** Grounded specialist networks with narrow, reliable tool schemas rather than bloated chat wrappers, paired with clear operational accountability.
3. **Judge #1 Babak Hodjat's Blueprint (Cognizant AI Lab Blog, Nov 19 2026):**
   - Explicitly calls for architectures where **agents coordinate across independent sites while deterministic code enforces binding constraints and protects private information** that neither side wants to disclose raw.
4. **Live Competitive Audit (`docs/agentic_websites.md`, 128+ registered entries as of Dec 14, 2026):**
   - **Direct collisions with v1 (`OpportunityNode`):** Three live entries already do hackathon/opportunity discovery and scheduling (`Deadline Desk`, `Spare Hours`, `Opportunity Compass`).
   - **Standout patterns among strong live contenders** (`Overlap`, `Steward + Saffron Table`, `One Notice`, `Jeonse Guard`, `CommonTable`, `ColdRelay Desk`, `MoMo Proof`):
     - Real privacy asymmetry solved by browser-local code (e.g., answering yes/no eligibility or availability without exposing underlying private records).
     - Multi-site agent composition with real consent cards and read-only action bridges.
     - Deterministic code handles calculations, rules, and cryptographic receipts; the LLM explains and coordinates.
     - A standalone, zero-dependency reusable library/module shared with the community (`Potential Impact`).
   - **Completely unoccupied high-value gap (0 of 128+ entries):** **Consent-first human-subjects research participant matching** (psychology, cognitive neuroscience, speech & language studies).

---

## 2. Topic Decision: Comparing 3 Candidate Directions

Official Stage-Two criteria are equally weighted at 25% each (1–10 scale below):

| Candidate Direction | Tech Impl (25%) | Design (25%) | Potential Impact (25%) | Quality of Idea (25%) | Weighted Avg | Fit w/ UCL Psych & Language Sciences + US Trip (12/16–1/10) |
|---|---:|---:|---:|---:|---:|---|
| **A. Keep & Fix v1 (`OpportunityNode`, shrunk to 15–20 verified opportunities)** | 7.0 | 6.5 | 4.5 | 4.0 | **5.50** | Weak fit. Collides directly with `Deadline Desk`, `Spare Hours`, and `Opportunity Compass`. Plain HTML filter table works without agents. |
| **B. Pivot to `BlindScreen` — Consent-First Research-Participant Matching** | 9.0 | 8.5 | 9.0 | 9.5 | **9.00** | **Best fit.** Directly draws on Kyubin's UCL PALS Year 2 experience (ethics, neuroimaging/language study screening). 100% static HTML/JS, low maintenance during US trip. |
| **C. Pivot to `ConsentPlain` — Plain-Language Study Ethics Sheet Reader** | 7.5 | 7.5 | 6.0 | 6.0 | **6.75** | Good domain fit, but overlaps heavily with `Plainly` and `Rulecard`; does not use `sly_data` privacy sealing or multi-lab composition naturally. |

### Scoring Reasoning

- **Why Candidate A fails to win 1st place:**
  - *Quality of Idea (4/10):* An opportunity directory is generic and already duplicated by three live entrants (`Deadline Desk`, `Spare Hours`, `Opportunity Compass`). Judges explicitly warned in Office Hours (Nov 24) that a plain filterable table gains little from agents.
  - *Potential Impact (4.5/10):* Static hackathon lists go stale weekly; no reusable privacy/agentic primitive for the community.
  - *v1 Audit Damage:* v1 had fabricated/unverified listings, wrong dates on its own hackathon, fake DOM-injected "live" turns, 404 `/mcp` and `/ask` claims, and a 402 peer (`spare-hours-agent.vercel.app`). Fixing it only produces a cleaner version of a crowded, low-differentiation idea.

- **Why Candidate B (`BlindScreen`) clearly wins:**
  - *Quality of Idea (9.5/10):* Solves a real, non-obvious privacy paradox in human-subjects research. Today, university students and volunteers either disclose sensitive GDPR Article 9 special-category health data (psychiatric/neurological history, SSRI medication, MRI metal implants, pregnancy, hearing/vision, bilingualism) to every individual lab's Qualtrics form — even labs that reject them — or hand their entire health dossier to a centralized commercial broker (Prolific/SONA) that takes ~33% fees and concentrates sensitive data. With `BlindScreen`, each lab agentifies its own study page with structured public eligibility rules; the participant's browser keeps health/screening fields sealed inside `sly_data` and deterministic local code computes a minimal yes/no eligibility proof plus cross-study washout safety checks (e.g., preventing a TMS session within 7 days of another brain-stimulation study) across independent labs.
  - *Technological Implementation (9.0/10):* Uses the **unmodified official `cognizant-ai-labs/agentic-web` browser runtime** (`c664b0f`, post-Dec-11 fix), Neuro SAN HOCON compiled via `build_network.mjs --check`, genuine `sly_data` boundary (`slyData.reads`/`writes` + `allow.to_downstream.sly_data: false`), real cross-site composition with `<140`-char consent cards and `bridge/action-bridge.html` read-only bridges, separate-permission specialist agent (`enrollment_desk`) for `irreversible` enrollment with optimistic `expectedVersion` locking, real BYOK via **Mozilla Otari** (`Connect with Otari` + EU region handling + `alibaba/qwen3.8-flash`) / OpenRouter / OpenAI-compatible routers, and Web Crypto SHA-256 + ECDSA P-256 verifiable eligibility receipts.
  - *Design (8.5/10):* Coherent, calm clinical/academic participant workbench: Sealed Screening Vault -> Cross-Lab Protocol Discovery -> Deterministic Eligibility & Cross-Study Washout Matrix -> Minimal-Disclosure Diff ("What stays sealed vs. what the lab receives") -> Informed-Consent Confirmation & Signed Receipt -> Optional Built-in Recorded Demo Walkthrough (clearly labelled "Recorded Demo — no live LLM call").
  - *Potential Impact (9.0/10):* Directly serves psychology, neuroscience, speech/language, and clinical trials labs plus student participants; grounded in real cited UK ethics & neuroimaging standards (BPS Code of Human Research Ethics 2021, MHRA Safety Guidelines for MRI Equipment 2021, Rossi et al. 2021 IFCN TMS Consensus, UK GDPR Art. 9). Ships a **reusable MIT-licensed community kit (`packages/sly-eligibility-kit/`)** — `sly-proof-evaluator.js` (zero-disclosure rule evaluation + Web Crypto receipt signing/verification) and `egress-guard.js` (drop-in PII/health leak scanner for `engine.onConsent`) — that any agentic website can drop in.
  - *Judge Panel Alignment:* Speaks directly to Babak Hodjat (deterministic code enforces binding constraints & private info), Ramesh Raskar (privacy-preserving selective disclosure in health/research), Risto Miikkulainen (academic neuroscience/psych research rigor), Toto Bille (Mozilla Otari + static open-web privacy), and Madisen Taylor (open-source social-good community building block).

### Decision
**Full topic pivot to `BlindScreen` (Consent-First Research-Participant Matching).** Move all v1 files cleanly into `_archive_v1/` (nothing deleted).

---

## 3. Architecture Overview (Zero 404/402, Pure Static Open Web)

All three agentified sites are 100% static HTML/CSS/ES-module bundles built with the official `agentic-web-spec/skills/agentify-website` tooling (no backend server required; zero 404 `/mcp` or `/ask` claims; zero dead external peers):

1. **Main Site (`site/` — BlindScreen Participant Desk, `blindscreen_desk`):**
   - **2-agent Neuro SAN HOCON network** (`blindscreen_desk.hocon` -> `blindscreen_desk.network.json`):
     - `participant_coordinator` (front agent): Reads desk state, runs local sealed eligibility & cross-study washout checks, manages shortlist, queries the two peer lab networks after visitor consent, delegates enrollment to `enrollment_desk`.
     - `enrollment_desk` (specialist): Owns ONLY the `irreversible` action (`issue_blind_enrollment`) and read-only pre-check, isolating irreversible commitments from conversational turns.
   - **Real `sly_data` boundary:** Participant health/screening fields are held strictly inside browser-local sealed state and action `slyData` (never written into chat text, tool results, or peer requests; `allow.to_downstream.sly_data: false`).
   - **Two modes clearly distinguished:**
     - **Live Agent Mode (BYOK):** Real LLM turns via Mozilla Otari (`Connect with Otari`, `https://api.otari.ai/api/v1`, `alibaba/qwen3.8-flash`), OpenRouter, or any CORS-enabled OpenAI-compatible provider.
     - **Deterministic Workbench + Recorded Demo Walkthrough:** Every screening rule, washout check, minimal-disclosure diff, Egress Guard PII-leak test, and Web Crypto receipt verification runs deterministically in browser code without an API key; an explicit **"Play Recorded Demo"** button walks through a clearly labelled recorded agent transcript (never labelled "Live AI").
2. **Peer Lab Site 1 (`site/labs/neuroimaging/` — Bloomsbury Cognitive Neuroimaging Lab, Demo Site, `neuroimaging_lab`):**
   - Clearly labelled **Demo / Sample Academic Lab Site** with 3 protocols grounded in cited MHRA MRI (2021) & IFCN TMS (Rossi et al., 2021) safety screening criteria:
     - `neuro-fmri-word-pred`: 3T fMRI Auditory Word Prediction (90 min, £25)
     - `neuro-tms-motor-rt`: Single-Pulse TMS Motor Plasticity (60 min, £20, 7-day stimulation washout)
     - `neuro-eeg-vis-wm`: 64-Channel EEG Visual Working Memory (75 min, £18 or 1.5 credits)
   - Full WWAW MVP 0.3 bundle + `bridge/action-bridge.html` + `bridge/bridge-actions.js` sharing 3 public read-only actions (`get_lab_state`, `get_study_protocol`, `list_open_slots`, `callerOrigins: ["*"]`).
3. **Peer Lab Site 2 (`site/labs/speech/` — Bloomsbury Speech & Psycholinguistics Lab, Demo Site, `speech_language_lab`):**
   - Clearly labelled **Demo / Sample Academic Lab Site** with 3 protocols grounded in cited BPS Ethics (2021) & BSA audiology screening practices:
     - `speech-bilingual-sin`: Bilingual Speech-in-Noise Eye-Tracking (60 min, £15 or 1.0 credit)
     - `speech-turntaking-acoustics`: Conversational Turn-Taking Acoustics (45 min, £12)
     - `speech-sleep-vocab`: 48h Overnight Vocabulary & Sleep Consolidation (2 sessions, £30, 48h sleep-schedule conflict rule)
   - Full WWAW MVP 0.3 bundle + `bridge/action-bridge.html` + `bridge/bridge-actions.js` sharing 3 public read-only actions (`callerOrigins: ["*"]`).
4. **Community Open-Source Package (`packages/sly-eligibility-kit/`):**
   - Zero-dependency MIT-licensed ESM modules usable in both browser and Node.js 22+:
     - `sly-proof-evaluator.js`: Evaluates declarative JSON inclusion/exclusion + cross-study washout rules against sealed private profiles; returns minimal yes/no verdicts + opaque rule category codes + Web Crypto SHA-256 / ECDSA P-256 receipts with tamper verification.
     - `egress-guard.js`: Drop-in wrapper for the official `agentify-website` runtime (`engine.onConsent`) that inspects outgoing peer request text before consent, catches accidental PII / medical-term leakage (emails, phones, NHS numbers, postcodes, raw sealed vault values, sensitive medical keywords), and enforces the `<140`-char transparency rule.
5. **Dual-Mode Origin Configuration (`scripts/configure_origins.mjs` + `scripts/serve_multi_origin.mjs`):**
   - **GitHub Pages Ready (Zero 404/402):** Out of the box, `site/` contains the Participant Desk at root plus both labs under `site/labs/neuroimaging/` and `site/labs/speech/` so a single GitHub Pages push serves 100% of manifests, networks, bridges, and lab pages with HTTP 200.
   - **True Multi-Origin Mode:** Locally, `scripts/serve_multi_origin.mjs` serves the 3 sites on 3 distinct loopback origins (`http://127.0.0.1:8080`, `http://localhost:8081`, `http://[::1]:8082`) so the unmodified runtime fires real third-party Consent Cards and cross-origin hidden-frame Action Bridges. In production, `scripts/configure_origins.mjs` updates all 3 sites in one command if the user deploys the two lab folders to Cloudflare Pages / Netlify (giving 3 distinct HTTPS origins) OR stamps the single GitHub Pages base URL cleanly.

---

## 4. MUST-HAVE Checklist (Stage One & Disqualification Gates)

| # | Requirement (Source) | How We Meet It | Verification Method |
|---|---|---|---|
| 1 | Publicly accessible conforming `.network.json` + `agent-manifest.json` (Rules §4, MVP Spec §3.3) | Compiled directly from `blindscreen_desk.hocon` (and both lab `.hocon` files) via official `build_network.mjs --manifest` | `node agentic-web-spec/skills/agentify-website/scripts/build_network.mjs ... --check` exits `0` with `0` errors, `0` warnings |
| 2 | Unmodified official browser `runtime/` (Rules §4, Forum #46157 post-Dec-11 fix) | Copied verbatim from `agentic-web-spec/skills/agentify-website/runtime/` (`c664b0f`) into all 3 sites; `diff -r` verified identical | `diff -rq` against `agentic-web-spec/skills/agentify-website/runtime/` returns `0` diffs |
| 3 | Interactive browser interface + BYOK LLM configuration (Rules §4, Spec §4) | Official `#agent-app` mounted via `site.js` with `⚙ AI model settings`, `Connect with Otari`, OpenRouter, and OpenAI-compatible BYOK; default `https://api.otari.ai/api/v1` + `alibaba/qwen3.8-flash` | Headless Chrome render + DOM/screenshot inspection + Node runtime tests |
| 4 | Site actions registered via `actions` block in `agent-manifest.json`, asking before `irreversible` actions (Forum #46157, Spec §3.1) | `site-actions.js` wraps `App.page` methods; `issue_blind_enrollment` has `effect: "irreversible"`, `expectedVersion` guard, read-only pre-check, and custom Informed-Consent Confirmation Dialog (`AssistantMount.review`) | Node tests using official `templates/tests/` harness (verify refusal, cancel, version mismatch, approval, no leakage) + headless Chrome modal screenshot |
| 5 | Action Bridge (`bridge/action-bridge.html`, `bridge/bridge-actions.js`) for callable peers (Spec §3.2, Forum #46157) | All 3 sites publish `bridge/action-bridge.html` (generated by `build_network.mjs`) and read-only `bridge/bridge-actions.js` | Official `check_partner.mjs` run on all 3 sites over HTTP returns exit `0` with CORS + bridge verification |
| 6 | Zero 404/402 endpoints or unverified external peers (`TASK_V2.md`) | Only advertise endpoints and peer sites actually published in our static bundle; `agent_mcp.available: false` (no fake `/mcp` or `/ask`) | Automated HTTP link/manifest crawler across all served JSON/HTML URLs confirms 100% HTTP 200 |
| 7 | Zero fabricated facts on real people/orgs; honest "demo/sample" labelling (`00_REPLAN_BRIEF`) | All 2 demo lab sites, 6 study protocols, and 3 sample participant profiles explicitly labelled "Demo / Sample"; real UK ethics/MRI/TMS guidelines cited with official URLs | Automated text audit + manual inspection of UI & README |
| 8 | Real `sly_data` privacy boundary & zero leakage into LLM/peer/traces (Spec §5) | Sealed health answers live in `App.page` sealed vault + `slyData.reads`/`writes`; `allow.to_downstream.sly_data: false`; `egress-guard.js` blocks PII/health leakage before consent | Automated leakage scan tests in `tests/blindscreen.test.mjs` verifying 0 raw health values in LLM messages, traces, peer requests, and receipts |
| 9 | Open-source `LICENSE` (MIT) + clean `.gitignore` + local git history (`TASK_V2.md`) | Root `LICENSE` (MIT), `.gitignore` blocking secrets, promo codes, `SPEC_AND_DOCS.md`, `_archive_v1` ignored or kept clean (note: keep `_archive_v1/` untracked or clearly isolated — better: keep `_archive_v1/` in `.gitignore` so the submitted repo stays crisp while preserving all v1 files locally on disk!) | `git status`, `git log`, secret scan check |
| 10 | Demo video (<2 min, YouTube, own voice, real browser footage) + Screenshots + Otari email & feedback (`TASK_V2.md`, Rules §4) | Complete shot-by-shot <115s script (`DEMO_VIDEO_SCRIPT.md`), verified headless Chrome screenshots (`screenshots/`), draft Devpost text (`DEVPOST_SUBMISSION_V2.md`) with placeholder/verified Otari email + real Otari developer feedback | Script word-count timing check (~250–280 words = ~105–115s), screenshot visual inspection via `read_file` |

---

## 5. Five Concrete 1st-Place Differentiators

1. **Genuine Double-Blind Privacy Solved Only by the Agentic Web:** Sensitive GDPR Art. 9 screening data never leaves the participant's browser (`sly_data` + local sealed vault); independent lab pages never learn *why* an ineligible student was excluded, and no commercial broker sits in the middle.
2. **Deterministic Cross-Study Washout & Safety Engine (Code Decides, LLM Explains):** Directly embodies Babak Hodjat's Arbiter philosophy — pure deterministic JS enforces MHRA MRI safety rules, Rossi et al. (2021) IFCN TMS 7-day washout intervals, and 48h sleep-study conflict checks so an LLM can never hallucinate an unsafe "eligible" result.
3. **Active Egress Privacy Firewall (`egress-guard.js`) + Live Leak Stress-Test:** Wraps the official runtime's `engine.onConsent` to inspect every `<140`-char outgoing peer request before the Consent Card renders, blocking accidental PII or sealed medical-field leaks with a 1-click "Simulate Leak Attempt" test directly in the UI.
4. **Web Crypto SHA-256 + ECDSA P-256 Minimal-Disclosure Receipts with 1-Byte Tamper Check:** When the participant approves the irreversible enrollment dialog, the browser signs a minimal-disclosure proof receipt (`participant_pseudonym`, `study_id`, `protocol_sha256`, `eligibility: "PASS"`, `raw_health_fields_shared: 0`) that any lab can verify locally without seeing the participant's medical answers.
5. **Reusable Open-Source Community Kit (`packages/sly-eligibility-kit/`):** Zero-dependency MIT-licensed ESM modules (`sly-proof-evaluator.js` + `egress-guard.js`) plus a 10-minute lab-agentification guide so any university psychology/clinical lab or privacy-first agentic site can reuse our screening and egress-guard primitives (`Potential Impact` criterion).

---

## 6. Milestone Schedule (Dec 14, 2026 -> Jan 11, 2027)

Accounts for Kyubin's **PALS0013 mock exam (Dec 14 13:00 GMT)** and **US trip (Dec 16 07:15 -> Jan 10, laptop only)**.

| Date | Owner | Milestone |
|---|---|---|
| **2026-12-14 (Today)** | Agent (Phase B) | Archive v1 to `_archive_v1/`, build complete `BlindScreen` v2 (3 static agentified sites + `sly-eligibility-kit` + full Node/runtime tests + `build_network.mjs --check` + `check_partner.mjs` + headless Chrome verification & screenshots + `<2 min` demo video script + `DEVPOST_SUBMISSION_V2.md` + `README.md` + `LICENSE` + local git commits). |
| **2026-12-15 (Pre-trip, ~45 min)** | **USER** | Review `BlindScreen` locally (`node scripts/serve_multi_origin.mjs`), create public GitHub repo (`blindscreen`), push local git commits, enable GitHub Pages (and optionally deploy the 2 lab folders to Cloudflare Pages for 3 distinct HTTPS origins), run `configure_origins.mjs` + push. |
| **2026-12-15 (Pre-trip, ~20 min)** | **USER** | Run 1 live BYOK check in browser using Otari (`Connect with Otari`) or OpenRouter key; verify live Consent Card + enrollment confirmation dialog + Otari feedback note. |
| **2026-12-20 – 2027-01-05 (During US trip, ~30 min)** | **USER** | Watch Devpost Updates for the official Stage One validator script release (`Forum #46157`) and run it against the live HTTPS URL; fix any warning if needed. |
| **2027-01-06 – 2027-01-08 (~30 min)** | **USER** | Record `<2 min` demo video in own voice using `DEMO_VIDEO_SCRIPT.md` on the live hosted site; upload publicly to YouTube. |
| **2027-01-09 (2-day buffer before deadline)** | **USER** | Submit full entry on Devpost (`cognizant-agenticweb.devpost.com`): public URL, description, YouTube link, screenshots, Otari email (`canadaofbin@gmail.com`) + 1–2 sentence Otari feedback. Optionally submit PR adding `BlindScreen` to `cognizant-ai-labs/agentic-web/docs/agentic_websites.md`. |
| **2027-01-11 16:00 UTC** | Hard Deadline | Devpost submissions close. Keep hosted site(s) live until at least **2027-01-19 01:00 UTC** (and through Davos Jan 2027). |

---

## 7. USER-ONLY Task List (Exact Steps & Deadlines)

1. **Create Public GitHub Repo & Deploy Static Site (Recommended by Dec 15, before US trip):**
   - Create a public GitHub repo (e.g., `canadaofbin-netizen/blindscreen`).
   - Run `node scripts/configure_origins.mjs --base https://canadaofbin-netizen.github.io/blindscreen` (or pass `--neuro` / `--speech` if deploying the two labs on separate Cloudflare Pages origins for live cross-origin Consent Cards).
   - Commit the origin config, `git remote add origin ...`, `git push -u origin main`, and enable GitHub Pages serving `/site` (or copy `site/` to `docs/` / GitHub Actions Pages workflow included in `.github/workflows/pages.yml`).
   - Verify HTTP 200 on `/`, `/agent-manifest.json`, `/blindscreen_desk.network.json`, `/labs/neuroimaging/agent-manifest.json`, and `/labs/speech/agent-manifest.json`.
2. **Optional 2-Minute Multi-Origin Lab Hosting (Recommended by Dec 15 for Live Cross-Origin Consent Cards):**
   - In Cloudflare Pages (free tier), connect the repo twice with output directories `site/labs/neuroimaging` and `site/labs/speech` (or upload via Wrangler/drag-and-drop).
   - Run `node scripts/configure_origins.mjs --desk https://canadaofbin-netizen.github.io/blindscreen --neuro https://<neuro-lab>.pages.dev --speech https://<speech-lab>.pages.dev` and push.
   - Note: Even on GitHub Pages alone (single origin), every manifest, network, and bridge returns HTTP 200 and zero 404/402 errors; multi-origin hosting additionally triggers the unmodified runtime's third-party Consent Card on the live public URL (which is already proven locally on `127.0.0.1` / `localhost` / `[::1]`).
3. **Live BYOK / Mozilla Otari Verification (by Dec 15 or Jan 8):**
   - Open your hosted site, click **⚙ AI model settings** -> **Connect with Otari** (or paste an OpenRouter/OpenAI key), run 2 sample queries (eligibility screening + cross-lab slot check + enrollment dialog), confirm no errors, then click **Delete setup** before closing if testing on localhost.
4. **Run Official Stage One Validator Once Released (watch Devpost Updates between Dec 16 – Jan 8):**
   - Organizer `Noravee` confirmed (Forum #46157) an official Stage One validator script will be added to `cognizant-ai-labs/agentic-web` before Jan 11. Run it against your live HTTPS URL and verify PASS.
5. **Record & Upload <2-Minute Demo Video in Your Own Voice (by Jan 8):**
   - Use `DEMO_VIDEO_SCRIPT.md` (~105–115 seconds, own voice, real Chrome screen recording of the live hosted site, zero copyrighted music or third-party trademarks).
   - Upload to YouTube as **Public** (or Unlisted if Devpost allows, though Rules §4 explicitly say **"must be uploaded to and made publicly visible on YouTube"** — set to **Public**!).
6. **Submit on Devpost (by Jan 9, 48h before Jan 11 16:00 UTC deadline):**
   - Paste the public website URL, public GitHub repo URL, YouTube video link, description from `DEVPOST_SUBMISSION_V2.md`, screenshots from `screenshots/`, your Otari account email (`canadaofbin@gmail.com`), and the 1–2 sentence Otari developer feedback.
   - Double-check the Employee checkbox bug noted in Forum #46136 (select "No" / non-employee option if fixed).
7. **Optional Community Visibility PR (by Jan 9):**
   - Open a PR on `github.com/cognizant-ai-labs/agentic-web` adding `BlindScreen` to `docs/agentic_websites.md`.
8. **Post-Deadline Uptime & Prize Verification (Jan 11 – Jan 25):**
   - Keep GitHub Pages (and optional Cloudflare Pages) live through Jan 19+ (and Davos). If selected as a winner, return Devpost affidavit + W-8BEN tax form within 10 business days.

---

## 8. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **Single-origin GitHub Pages skips unmodified runtime's third-party Consent Card** (`requiresThirdPartyApproval` checks `target.origin !== base.origin`) | High if only 1 origin deployed | Medium | (1) `egress-guard.js` also provides an explicit pre-dispatch privacy inspection gate; (2) `serve_multi_origin.mjs` demonstrates true 3-origin runtime Consent Cards locally (`127.0.0.1`, `localhost`, `[::1]`); (3) `configure_origins.mjs` lets user point labs to Cloudflare Pages in 2 minutes for 3 real HTTPS origins. |
| **Upcoming official Stage One validator checks a detail we missed** | Medium | High | Strictly follow `agentic-web-spec/skills/agentify-website/SKILL.md` (`c664b0f`), pass `build_network.mjs --check` (0 errors, 0 warnings), pass `check_partner.mjs` on all 3 sites, pass official `templates/tests/` harness, and flag validator check in USER-ONLY tasks before Jan 11. |
| **Small models (e.g., 3B–8B or `alibaba/qwen3.8-flash`) struggle with large prompts or too many tools** | Medium | Medium | Keep network tiny (2 agents on main desk, 1 agent per lab peer), keep every agent's instructions well under 4,500 chars and total call budget well under 16,000 chars (`CALL_BUDGET`), and keep all math/eligibility/washout logic in deterministic JS actions, not LLM reasoning. |
| **User has limited time during Dec 16 – Jan 10 US trip** | High | Medium | Deliver 100% finished, tested static bundles, GitHub Pages Actions workflow, screenshots, Devpost copy, and a ready-to-read `<2 min` script today (Dec 14) so user tasks require <2 hours total. |
| **Otari free credits exhausted (`$0` balance)** | Confirmed | Low | Site uses visitor BYOK (judges bring their own key per Forum #46134) + supports `Connect with Otari`, OpenRouter, and any OpenAI-compatible provider; deterministic workbench + clearly labelled Recorded Demo works with zero API key. |
