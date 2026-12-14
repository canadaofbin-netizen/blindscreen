# BlindScreen — Consent-First Research-Participant Matching

**BlindScreen** is an Open Agentic Web application (Worldwide Agentic Web MVP Profile 0.3) that lets students and volunteers screen themselves for psychology, cognitive neuroscience, and speech/language research studies **locally inside their own browser**, without disclosing raw health, medication, or MRI-implant details to labs that reject them — or to any central commercial participant broker.

> **Demo / Sample Data Notice:** The two Bloomsbury peer lab sites, six study protocols, and three participant presets in this repository are **demo/sample datasets** created for the Open Agentic Web Challenge. Their safety and screening rules are grounded in published UK research ethics and neuroimaging guidelines (cited below). No real participant health records are collected or transmitted to any server.

---

## Why an Open Agentic Website?

A plain university lab webpage cannot solve participant screening privacy:

1. **Over-disclosure to rejecting labs:** Today, a volunteer who fills out a lab's online pre-screener must reveal sensitive special-category health data (UK GDPR Article 9 — e.g., SSRI medication, metallic orthodontic retainers, seizure history, sleep disorders) just to discover they are ineligible.
2. **Centralized brokers:** Commercial recruitment platforms concentrate every participant's complete medical and demographic profile on one company's server and charge academic labs high service fees.
3. **Cross-study washout blind spots:** Independent labs cannot see whether a participant recently completed another brain-stimulation (TMS/tDCS) or overnight sleep study without pooling medical records across institutions.

With **BlindScreen**, each independent lab publishes its own lightweight static agentified study page with structured public eligibility rule tables and a read-only Action Bridge. The participant's own browser desk keeps sensitive screening answers sealed in browser memory (`#sealedVault` and the runtime's `sly_data` boundary), evaluates every lab's rules deterministically in local JavaScript, checks cross-study washout conflicts (such as 7-day stimulation gaps and 48-hour sleep buffers), and signs a minimal-disclosure Web Crypto ECDSA P-256 receipt (`eligibilityProof: "PASS"`, `rawHealthFieldsShared: 0`) only after an explicit human Informed-Consent Dialog.

---

## Architecture & Conformance (MVP Profile 0.3)

| Site / Package | Network Name | Agents | Role |
|---|---|---|---|
| **Participant Desk** (`site/`) | `blindscreen_desk` | `participant_coordinator` (front agent) + `enrollment_desk` (separate-permission specialist for `irreversible` receipt signing) | Holds local sealed screening vault (`#sealedVault`), runs local deterministic eligibility & cross-study washout checks, wraps `engine.onConsent` with `egress-guard.js`, and signs verifiable ECDSA P-256 receipts. |
| **Bloomsbury Cognitive Neuroimaging Lab (Demo)** (`site/labs/neuroimaging/`) | `neuroimaging_lab` | `neuroimaging_lab_desk` | Independent agentified demo lab publishing 3 sample protocols (3T fMRI, single-pulse TMS, 64-channel EEG) and sharing 3 public read-only bridge actions (`get_lab_state`, `get_study_protocol`, `list_open_slots`, `callerOrigins: ["*"]`). |
| **Bloomsbury Speech & Psycholinguistics Lab (Demo)** (`site/labs/speech/`) | `speech_language_lab` | `speech_lab_desk` | Independent agentified demo lab publishing 3 sample protocols (bilingual speech-in-noise, conversational acoustics, 48h overnight vocabulary & sleep consolidation) and sharing 3 public read-only bridge actions (`callerOrigins: ["*"]`). |
| **Community Reusable Library** (`packages/sly-eligibility-kit/`) | MIT ESM package (zero dependencies) | — | Standalone `sly-proof-evaluator.js` (deterministic rule evaluation, cross-study washout checker, Web Crypto SHA-256 + ECDSA P-256 receipt signing/verification) and `egress-guard.js` (drop-in PII & health-term scanner wrapping `engine.onConsent`). |

### Key Specification Guarantees
- **Unmodified Official Browser Runtime:** `site/runtime/`, `site/labs/neuroimaging/runtime/`, and `site/labs/speech/runtime/` are copied verbatim from `cognizant-ai-labs/agentic-web` (`skills/agentify-website/runtime/`, post-Dec-11 commit `c664b0f`).
- **Declarative Neuro SAN HOCON:** All three networks are authored in `.hocon` and compiled/checked via `build_network.mjs --manifest --check` (`0` errors, `0` warnings, prompt + tool budget well below the `16,000`-character limit).
- **Real `sly_data` Isolation:** Local actions declare `slyData.reads` / `slyData.writes`; the official runtime strips `sly_data` before returning receipts to the LLM, and `participant_coordinator` enforces `allow.to_downstream.sly_data: false` so peer labs receive zero private context.
- **Pluggable BYOK Inference (Mozilla Otari + OpenRouter):** Default router is `https://api.otari.ai/api/v1` (`alibaba/qwen3.8-flash`) with one-click **Connect with Otari**, **Connect with OpenRouter**, or any CORS-enabled OpenAI-compatible key. Without an API key, every deterministic workbench check runs locally, and an explicitly labelled **Recorded Demo Walkthrough (No Live LLM)** previews the 5-step flow without simulating a live model response.
- **No Unhosted Endpoints:** Pure static hosting (`deployment.mode: "static"`, `agent_mcp.available: false`). Every URL declared in manifests and links exists in the static bundle.

---

## Linked Sites & Consent Boundary

- **Default GitHub Pages Bundle (`site/`):** Points to the two co-hosted demo labs at `./labs/neuroimaging/neuroimaging_lab` and `./labs/speech/speech_language_lab` so a single GitHub Pages repository serves every manifest, network file, and action bridge with HTTP 200.
- **True 3-Origin Local Mode (`npm run serve`):** Serves the three sites on three distinct loopback origins so the unmodified runtime enforces real third-party Consent Cards and keeps BYOK cookies isolated across hosts:
  - Participant Desk: `http://127.0.0.1:8080/`
  - Neuroimaging Lab (Demo): `http://localhost:8081/` (`http://localhost:8081/neuroimaging_lab`)
  - Speech & Language Lab (Demo): `http://[::1]:8082/` (`http://[::1]:8082/speech_language_lab`)
- **Multi-Origin Production Hosting:** If you deploy `site/labs/neuroimaging` and `site/labs/speech` to separate HTTPS origins (such as Cloudflare Pages or Netlify), run:
  ```bash
  node scripts/configure_origins.mjs \
    --neuro https://your-neuro-lab.pages.dev \
    --speech https://your-speech-lab.pages.dev
  ```
- **What the Consent Card & Egress Guard Do:**
  - Before any cross-origin peer fetch, `egress-guard.js` inspects the outgoing request for emails, phone numbers, UK postcodes, NHS numbers, special-category health keywords, and raw values from the participant's sealed vault. Any match is automatically blocked (`decline`) before the partner is contacted.
  - Clean requests (`<140` characters) open the runtime's Consent Card showing the partner label, host, and first 140 characters. **Always allow** skips the card for that host until page reload. Partner networks run in the visitor's browser on the visitor's own API key (actual token cost may exceed the card's initial estimate) and receive only the read-only actions shared by their own `bridge/bridge-actions.js`.
  - **Privacy & Key Hygiene:** When you enter an API key in **AI model settings**, your chat messages and minimal tool receipts (yes/no verdicts and opaque failure categories — never raw sealed health notes) are sent to the LLM provider you pick. When testing on `localhost` or `127.0.0.1`, use a low-limit key; afterward, select **Delete setup** under Advanced settings and close the browser tab.

---

## Quick Start & Verification (Node.js 22+)

```bash
# 1. Run unit tests, scripted runtime tests, sly_data zero-leakage checks,
#    and live 3-origin official check_partner.mjs verification:
npm test

# 2. Verify all 3 HOCON -> .network.json builds and manifests (requires official agentic-web clone at ./agentic-web-spec):
npm run check

# 3. Serve all 3 sites locally on 3 separate loopback origins (127.0.0.1:8080, localhost:8081, [::1]:8082):
npm run serve
```

### Static Hosting Headers (`site/_headers`)
Serve `agent-manifest.json`, `<network>.network.json`, `links.json`, `agent-mcp.json`, and `.well-known/nsdeploy*.json` with `Access-Control-Allow-Origin: *`, serve `runtime/sandbox-worker.js` with `Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'`, and leave `bridge/` without `X-Frame-Options` so calling sites can load `bridge/action-bridge.html` in a hidden frame.

---

## Published Standards Cited

1. **MHRA (2021)** — *Safety Guidelines for Magnetic Resonance Imaging Equipment in Clinical Use* (`https://www.gov.uk/government/publications/safety-guidelines-for-magnetic-resonance-imaging-equipment-in-clinical-use`)
2. **Rossi et al. (2021)** — *Safety and recommendations for TMS use in healthy subjects and patient populations, with updates on training, ethical and regulatory issues: Expert Guidelines* (*Clinical Neurophysiology*, `https://doi.org/10.1016/j.clinph.2020.10.003`)
3. **British Psychological Society (2021)** — *Code of Human Research Ethics* (`https://www.bps.org.uk/guideline/bps-code-human-research-ethics`)
4. **UK ICO** — *Guide to the UK GDPR: Special Category Data (Article 9)* (`https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/special-category-data/`)

---

## License

MIT License — see [LICENSE](LICENSE). The vendored official browser runtime in `*/runtime/` retains its upstream license (`runtime/LICENSE.txt`).
