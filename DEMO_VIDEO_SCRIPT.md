# BlindScreen — Demo Video Script & Shot List (< 2 Minutes)

**Target Runtime:** `1:45 – 1:52` (strictly under the 2:00 Devpost limit)
**Voice:** Record in **your own voice** (no AI/TTS voiceover).
**Visuals:** Real Chrome screen capture of the live hosted BlindScreen site (no AI-generated footage, no background music, no third-party trademarks).
**Spoken Word Count:** ~265 words (~145 wpm natural speaking pace = ~1 minute 50 seconds).

---

## Pre-Recording Setup Checklist

1. Open Chrome at `1440×900` (or `1280×720`) at 100% zoom, bookmarks bar hidden, clean tab bar.
2. Have the hosted BlindScreen Participant Desk open (or local 3-origin `npm run serve` if recording multi-origin Consent Cards before Cloudflare Pages setup — **prefer the live public URL** so footage matches the submitted URL!).
3. If showing a live BYOK turn, connect a low-limit Otari or OpenRouter key ahead of time (do NOT show your raw API key on screen!).
4. Keep the microphone close and speak calmly and plainly.

---

## Shot List & Spoken Script

### Shot 1 (0:00 – 0:18) — The Problem & BlindScreen Header + Sealed Vault
- **On screen:** Top of **BlindScreen Participant Desk**, hovering briefly over the demo notice and **Step 1: Sealed Browser Screening Vault** with **Sample A: Bilingual + Metal Retainer** selected.
- **Say (~42 words):**
  > "Hi, I'm Kyubin, a Psychology and Language Sciences student at UCL. When you volunteer for psychology or neuroimaging studies today, you either hand sensitive health details to every lab that rejects you, or store everything with a centralized broker. BlindScreen flips that using the Open Agentic Web."

### Shot 2 (0:18 – 0:42) — Local Blind Screening & Minimal-Disclosure Diff
- **On screen:** Scroll to **Step 2: Local Blind Eligibility Matrix**. Point to the 2 red `INELIGIBLE` rows (`MRI_SAFETY_CONTRAINDICATION` for 3T fMRI, `METALLIC_HEAD_SAFETY` for TMS) and 4 green `ELIGIBLE` rows (EEG, Bilingual Speech-in-Noise, Turn-Taking, Sleep Vocabulary). Then scroll briefly to the side-by-side **Kept Sealed vs. Minimal Proof Shared** panels.
- **Say (~58 words):**
  > "Here is a sample profile of a bilingual student with a bonded metal dental retainer. That health profile stays sealed inside browser memory and the runtime's `sly_data` boundary. Local JavaScript evaluates two independent demo lab sites' public rule tables: it excludes fMRI and TMS with opaque safety codes — without ever telling the lab or the LLM about the retainer."

### Shot 3 (0:42 – 1:02) — Deterministic Cross-Study Washout & Egress Privacy Firewall
- **On screen:** Add `speech-sleep-vocab` (2027-01-15) alongside `neuro-eeg-vis-wm` (2027-01-15) so the amber **Cross-Study Washout Check** flags `SLEEP_PROTOCOL_SEPARATION_REQUIRED`. Then scroll to **Step 3** and click **"Simulate Health/PII Leak Attempt (Blocked)"** so the red Privacy Firewall alert fires.
- **Say (~50 words):**
  > "Deterministic code also catches cross-study safety rules across independent labs — like this 48-hour sleep-protocol conflict with an EEG session. And our reusable `egress-guard` module wraps the runtime's consent hook: if any outgoing peer request mentions an email, medication, or sealed vault note, it blocks the call before any network fetch."

### Shot 4 (1:02 – 1:26) — Informed-Consent Dialog & Tamper-Evident Web Crypto Receipt
- **On screen:** Click **Blind Enroll** on `speech-bilingual-sin` -> show the **Informed-Consent Dialog** (`Disclosed to lab: Pseudonym P-BLIND-2027, PASS` vs `Kept sealed locally: 0 raw fields shared`) -> click **Sign blind enrollment receipt** -> click **Verify Signature** (green `VERIFIED`) -> click **Simulate 1-Byte Tamper** (red `TAMPER DETECTED`).
- **Say (~55 words):**
  > "Enrollment is an irreversible action isolated on a separate specialist agent with optimistic version locking. Before signing, the browser opens an Informed-Consent Dialog showing exactly what the lab receives and confirming zero raw health fields leave the page. Confirming signs an ECDSA P-256 and SHA-256 receipt that verifies cleanly and catches any single-byte tamper."

### Shot 5 (1:26 – 1:50) — Unmodified Official Runtime, Consent Card, Otari BYOK & Peer Lab
- **On screen:** Scroll to **Step 4 (`#agent-app`)**. Click **"Test Safe Lab Request (Consent Card)"** to show the live yellow Consent Card (`Allow` / `Always allow` / `Decline`), point to the two peer lab networks in the Agents sidebar and **Connect with Otari** in **AI model settings**, then switch briefly to the **Bloomsbury Cognitive Neuroimaging Lab** peer tab showing its public protocols and read-only action bridge.
- **Say (~60 words):**
  > "Under the hood, BlindScreen runs the unmodified official agentic-web browser runtime with two Neuro SAN agents, visitor Bring-Your-Own-Key support via Mozilla Otari or OpenRouter, and two independent agentified lab peers connected through read-only action bridges after explicit consent cards. We also open-sourced `sly-eligibility-kit` under the MIT license so any lab or privacy-first agentic site can reuse our screening and egress guard modules. Thanks for watching."
