# V2_STATUS — Open Agentic Web Challenge (`BlindScreen`)

## 한국어 요약 (Korean Summary)

- **주제 피벗 완료 (`OpportunityNode` → `BlindScreen`):** 기존 v1(`OpportunityNode`)은 이미 공개 디렉토리에 유사 프로젝트(`Deadline Desk`, `Spare Hours`, `Opportunity Compass`) 3개가 존재하고, 가짜 공고·404/402 엔드포인트·가짜 DOM 채팅 등 치명적 결함이 있어 `_archive_v1/`로 안전하게 보관했습니다. 대신 UCL 심리·언어과학 전공 배경과 심사위원단(Babak Hodjat, Ramesh Raskar, Risto Miikkulainen, Toto Bille, Madisen Taylor)의 핵심 관심사에 정확히 부합하는 **동의 기반·비공개 연구참가자 매칭 플랫폼 `BlindScreen`**으로 전면 재구축했습니다.
- **구현 및 실제 검증 완료:**
  - 수정하지 않은 공식 `cognizant-ai-labs/agentic-web` 브라우저 런타임(`c664b0f`) 기반 3개 정적 에이전트 사이트(참가자 데스크 + 독립 데모 연구실 2곳: 뇌영상 연구실, 음성·심리언어학 연구실) 구축.
  - 재사용 가능한 MIT 오픈소스 라이브러리 `packages/sly-eligibility-kit/`(결정론적 자격·워시아웃 평가기 + Web Crypto ECDSA P-256 영수증 서명/1바이트 위변조 탐지 + `engine.onConsent` PII/의료정보 유출 차단 방화벽 `egress-guard.js`) 제작.
  - 공식 `build_network.mjs --check` 3개 사이트 모두 0 에러/0 경고 통과, `npm test` 11/11 통과(공식 `check_partner.mjs` 3-origin 검증 포함), 실제 Chromium 3-origin E2E 실행(실제 교차 출처 `resolveRemote()` + hidden iframe Action Bridge 호출 + 0 콘솔/페이지/HTTP 에러) 및 스크린샷 6장 직접 육안 검수 완료.
- **남은 사용자 전용 작업 (미국 여행 12/16~1/10 일정 반영):** GitHub 공개 저장소 생성·push 및 GitHub Pages 활성화(선택: 연구실 2곳 Cloudflare Pages 별도 오리진 배포), 본인 BYOK(Otari/OpenRouter)로 라이브 채팅 1회 확인, 1월 11일 이전 공개될 공식 Stage 1 검증 스크립트 실행, 본인 목소리 2분 미만 데모 영상 촬영·유튜브 공개 업로드, Devpost 최종 제출(1월 9일 목표, 마감 1월 11일 16:00 UTC).

---

## 1. What Was Done

### Phase A (Planning & Rules Verification)
- Re-fetched live official Devpost pages (`overview`, `rules`, `resources`, `details/dates`, `updates`, Nov 24 Office Hour Q&A, Dec 2026 Forum clarifications) and `worldwideagenticweb.org`, plus the live 128-site competitive registry (`docs/agentic_websites.md`). Saved exact quotes in [RULES_V2_SNAPSHOT.md](RULES_V2_SNAPSHOT.md).
- Audited v1 and scored 3 candidate directions against all 4 equally weighted official criteria (`Technological Implementation`, `Design`, `Potential Impact`, `Quality of the Idea`) in [PLAN_V2.md](PLAN_V2.md). Chose a full pivot to **BlindScreen** and archived all v1 artifacts into `_archive_v1/` (nothing deleted).

### Phase B (Build & Documentation)
- **Repository Hygiene:** Initialized local git (`main` branch, 5 clean commits so far), added MIT [LICENSE](LICENSE), strict [.gitignore](.gitignore) blocking secrets, promo codes, `SPEC_AND_DOCS.md`, `otari_docs_*.md`, `_archive_v1/`, and `agentic-web-spec/`, plus a ready-to-use GitHub Pages workflow ([.github/workflows/pages.yml](.github/workflows/pages.yml)).
- **Reusable Community Kit ([packages/sly-eligibility-kit/](packages/sly-eligibility-kit/)):**
  - `sly-proof-evaluator.js`: Deterministic inclusion/exclusion rule evaluator returning opaque failure categories only (zero raw health strings), cross-study safety/washout checker (7-day stimulation gap, 48-hour sleep buffer, weekly time cap, slot overlap), and Web Crypto SHA-256 + ECDSA P-256 minimal-disclosure receipt signer & 1-byte tamper verifier.
  - `egress-guard.js`: Drop-in wrapper around `engine.onConsent` blocking PII (email, phone, UK postcode, NHS number), special-category health keywords, and raw sealed vault values before any network fetch.
- **Three Static Open Agentic Websites ([site/](site/)):**
  - **Main Participant Desk (`site/` — `blindscreen_desk`):** 2-agent Neuro SAN HOCON network (`participant_coordinator` + separate-permission `enrollment_desk` owning the `irreversible` `issue_blind_enrollment` action), browser-local private `#sealedVault`, real `slyData.reads`/`writes` + `allow.to_downstream.sly_data: false`, Egress Guard stress-tester, Informed-Consent Dialog with `expectedVersion` lock, Web Crypto receipt verifier, official unmodified `#agent-app` runtime with Mozilla Otari / OpenRouter BYOK, and an explicitly labelled **Recorded Demo Walkthrough (No Live LLM)**.
  - **Bloomsbury Cognitive Neuroimaging Lab (`site/labs/neuroimaging/` — `neuroimaging_lab`):** Sample/demo lab with 3 cited protocols (3T fMRI, single-pulse TMS, 64-channel EEG) and public read-only Action Bridge (`callerOrigins: ["*"]`).
  - **Bloomsbury Speech & Psycholinguistics Lab (`site/labs/speech/` — `speech_language_lab`):** Sample/demo lab with 3 cited protocols (bilingual speech-in-noise, conversational acoustics, 48h overnight vocabulary & sleep consolidation) and public read-only Action Bridge (`callerOrigins: ["*"]`).
- **Submission Assets:** Wrote [README.md](README.md), [DEMO_VIDEO_SCRIPT.md](DEMO_VIDEO_SCRIPT.md) (<2 min own-voice script + shot list), and [DEVPOST_SUBMISSION_V2.md](DEVPOST_SUBMISSION_V2.md) (including Otari email + concrete developer feedback), and captured 6 inspected screenshots in [screenshots/](screenshots/).

---

## 2. What Was Verified & Exact Proof

1. **Unmodified Official Runtime Diff:**
   - Command: `diff -rq agentic-web-spec/skills/agentify-website/runtime site/runtime` (and both lab copies)
   - Result: `0` differences across all 3 sites (exact `c664b0f` post-Dec-11 runtime).
2. **Official Network & Manifest Build Check (`npm run check`):**
   - Command: `node scripts/build_all.mjs --check` (invokes official `agentic-web-spec/skills/agentify-website/scripts/build_network.mjs --manifest --check` on all 3 sites)
   - Result: Exit `0`, `0` errors, `0` warnings. Instruction sizes: `participant_coordinator` 4,686 chars, `enrollment_desk` 2,168 chars, `neuroimaging_lab_desk` 3,454 chars, `speech_lab_desk` 3,485 chars (all within the 5,000-char instruction limit and 16,000-char total model call budget).
3. **Unit, Scripted Runtime, `sly_data` Privacy, & Live 3-Origin `check_partner.mjs` Suite (`npm test`):**
   - Command: `node --test "tests/*.test.mjs"`
   - Result: **11/11 passed (0 failed)** in ~740 ms:
     - `sly-eligibility-kit` opaque category filtering, Web Crypto ECDSA P-256 signing & 1-byte tamper detection, washout/sleep/cap conflict detection, and Egress Guard PII/health blocking.
     - Official `runAgent` scripted turns proving `last_screening_token` and `sealed_enrollment_audit_key` stay inside `ctx.slyData` and never leak into LLM messages or traces, and `allow.to_downstream.sly_data: false` forwards `{}` to peer labs.
     - `issue_blind_enrollment` hidden without confirmation callback, refuses ineligible studies / stale `expectedVersion` / email pseudonyms, does nothing on cancel, signs verifiable receipt on confirm, rejects bundled CRUSE actions, and passes partner-origin actions to runtime `defaultReview`.
     - Official `check_partner.mjs` exited `0` against all 3 sites over live 3-origin HTTP (`127.0.0.1`, `localhost`, `[::1]`) with HTTP 200, `Access-Control-Allow-Origin: *` on all public JSON artifacts, and worker CSP on `runtime/sandbox-worker.js`.
4. **Real Chromium 3-Origin E2E & Visual Screenshot Inspection:**
   - Verified in live Chrome (`Chrome/155`) across 3 distinct origins (`127.0.0.1:18480`, `localhost:18481`, `[::1]:18482`):
     - `console_errors: 0`, `page_errors: 0`, `http_errors: 0`.
     - Executed live `window.__nsweb.engine.resolveRemote()` against both cross-origin peer labs and executed `get_lab_state` through the cross-origin hidden iframe `bridge/action-bridge.html` (`bridgeStatus: "succeeded"`, `bridgeStudyCount: 3`).
     - Opened Informed-Consent Dialog, signed ECDSA P-256 receipt, verified intact (`VERIFIED`), triggered 1-byte tamper (`TAMPER DETECTED`), triggered Egress Guard leak block (`BLOCKED`), rendered live Consent Card in `#agent-app`, and verified both peer lab pages booted cleanly.
   - Visually opened and inspected all screenshots via `read_file`; caught and fixed 3 real UI issues (SHA-256 right-edge overflow in `.receipt-card`, confirmation dialog button styling, and duplicate `SEALED_VAULT_LEAK` label text), then re-captured and re-inspected all 6 final screenshots in `screenshots/`.

---

## 3. Honest Remaining Weaknesses & Gaps

1. **No Live Paid LLM API Call Verified in This Session:** Because the local Otari account balance is `$0` (first-100 free vouchers exhausted globally) and agents cannot perform browser logins or spend user funds, live model tool-calling behavior (e.g., `alibaba/qwen3.8-flash` via Otari or OpenRouter) has been verified through `ScriptedModel` runtime tests rather than a live paid API turn. The user should run 1 live BYOK check before submitting.
2. **Single-Origin GitHub Pages vs. Multi-Origin Runtime Consent Cards:** The unmodified official runtime (`runtime/runner.js:48`) only triggers its automatic third-party Consent Card when `target.origin !== base.origin`. If deployed solely on one GitHub Pages origin (`canadaofbin-netizen.github.io`), all URLs return HTTP 200 and the hidden-frame Action Bridge runs cleanly, but the runtime skips its automatic cross-origin card unless the two lab folders are hosted on separate HTTPS origins (e.g., two free Cloudflare Pages deploys + running `scripts/configure_origins.mjs`). Our local 3-origin server (`npm run serve`) and Chrome E2E verification already prove full multi-origin Consent Card behavior.
3. **Upcoming Official Stage One Validator Script Not Yet Published:** Per Organizer `Noravee` (Devpost Forum #46157, Dec 12), Cognizant plans to publish an official Stage One validation script to `cognizant-ai-labs/agentic-web` before Jan 11. BlindScreen passes all currently available official tools (`build_network.mjs --check`, `check_partner.mjs`), but the user must run the official validator once announced.
4. **Demo / Sample Lab Protocols (Not Live University IRB Portals):** The two Bloomsbury lab sites are clearly labelled sample demos grounded in real UK standards (MHRA 2021, Rossi et al. 2021, BPS 2021), not live integrations with UCL SONA or NHS databases.
5. **Egress Guard Uses Heuristic Pattern + Sealed-Vault Matching:** `egress-guard.js` catches emails, phones, postcodes, NHS numbers, listed health keywords, and exact values from the sealed vault, but cannot guarantee blocking arbitrary paraphrased medical disclosures typed manually by a user into the chat box.

---

## 4. USER-ONLY Tasks & Deadlines

*(No git push, no repo visibility changes, no Devpost submissions, no browser logins, and no external posts were performed by the agent.)*

| Priority | Deadline | Task | Exact Steps |
|---|---|---|---|
| **1** | **2026-12-15** (before Dec 16 US trip) | **Create public GitHub repo & deploy to GitHub Pages** | 1. Create public repo `canadaofbin-netizen/blindscreen` on GitHub.<br>2. If using a different repo name, run `node scripts/configure_origins.mjs --base https://<user>.github.io/<repo>` and commit.<br>3. `git remote add origin git@github.com:canadaofbin-netizen/blindscreen.git && git push -u origin main`.<br>4. In GitHub Settings → Pages, set Source = **GitHub Actions** (`.github/workflows/pages.yml` is already committed). Confirm HTTP 200 on `/`, `/agent-manifest.json`, `/blindscreen_desk.network.json`, and both `/labs/.../agent-manifest.json`. |
| **2 (Recommended)** | **2026-12-15** | **Deploy 2 Lab Peer Folders to Separate HTTPS Origins (for live cross-origin Consent Cards)** | 1. In Cloudflare Pages (free tier), create 2 static projects pointing to `site/labs/neuroimaging` and `site/labs/speech` (e.g., `blindscreen-neuro-lab.pages.dev` and `blindscreen-speech-lab.pages.dev`).<br>2. Run `node scripts/configure_origins.mjs --neuro https://<neuro>.pages.dev --speech https://<speech>.pages.dev`, commit, and `git push`. |
| **3** | **2026-12-15** (or by Jan 8) | **Run 1 Live BYOK Smoke Test (Otari / OpenRouter)** | Open the live hosted URL, expand **AI model settings** → **Connect with Otari** (or paste a low-limit OpenRouter/OpenAI key), run sample queries #1 and #4 from `agent-manifest.json`, confirm tool calls + Consent Card + Informed-Consent Dialog work cleanly. |
| **4** | **2026-12-20 – 2027-01-08** | **Run Official Stage One Validator Once Released** | Watch `cognizant-agenticweb.devpost.com/updates` for the official Stage One validator script announcement (`Forum #46157`) and run it against your live public URL. |
| **5** | **2027-01-08** | **Record & Upload <2-Minute Own-Voice Demo Video** | Follow [DEMO_VIDEO_SCRIPT.md](DEMO_VIDEO_SCRIPT.md) (~1:50 runtime, own voice, real Chrome recording of the live site, no copyrighted music). Upload to YouTube as **Public**. |
| **6** | **2027-01-09** (48h before Jan 11 16:00 UTC) | **Submit on Devpost** | Submit on `https://cognizant-agenticweb.devpost.com/` using [DEVPOST_SUBMISSION_V2.md](DEVPOST_SUBMISSION_V2.md), your live URL, public GitHub URL, YouTube link, screenshots from `screenshots/`, Otari email (`canadaofbin@gmail.com`), and the 2-sentence Otari feedback. |
| **7 (Optional)** | **2027-01-09** | **PR to Community Directory** | Open a pull request on `cognizant-ai-labs/agentic-web` adding BlindScreen to `docs/agentic_websites.md`. |
| **8** | **2027-01-11 – 2027-01-25** | **Keep Site Live & Complete Winner Forms if Selected** | Keep GitHub Pages (and optional Cloudflare Pages) live through at least Jan 19, 2027 (and Davos). If selected as a potential winner, return Devpost affidavit + W-8BEN tax form within 10 business days. |
