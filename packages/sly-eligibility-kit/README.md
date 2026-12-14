# `sly-eligibility-kit` (MIT, Zero Dependencies)

Reusable browser + Node.js 22+ ES module toolkit for privacy-preserving, consent-first eligibility screening on the Open Agentic Web (MVP Profile 0.3).

## Why this kit exists

In sensitive domains (human-subjects research, healthcare, housing, benefits), visitors should not have to disclose raw personal or medical records to every external website or to an LLM prompt just to learn whether they qualify. This kit separates **agent coordination** from **deterministic local rule evaluation** and **egress privacy enforcement**.

## Modules

1. **`sly-proof-evaluator.js`**
   - `evaluateProtocol(sealedProfile, protocol)`: Evaluates a declarative JSON rule table locally against a sealed profile and returns only `{ eligible, failedRuleCount, failedCategories, protocolSha256 }` — never raw private field values.
   - `checkCrossStudyConflicts(selectedProtocols, sealedProfile)`: Deterministically enforces washout intervals (e.g., 7-day brain-stimulation gap, 48h sleep protocol separation), time-slot overlaps, and weekly hour caps across independent sites.
   - `issueMinimalDisclosureReceipt(...)` & `verifyDisclosureReceipt(receipt)`: Signs minimal-disclosure eligibility proofs with Web Crypto SHA-256 + ECDSA P-256 and detects any 1-byte tamper.

2. **`egress-guard.js`**
   - `inspectOutgoingRequest(requestText, sealedProfile)`: Scans outgoing peer requests for PII (email, phone, UK postcode, NHS number), special-category health keywords, raw sealed-vault values, and >140-character consent-card truncation.
   - `wrapConsentWithEgressGuard({ defaultConsent, getSealedProfile, onBlocked })`: Drop-in wrapper for `engine.onConsent` in the official `cognizant-ai-labs/agentic-web` runtime. Automatically declines leaking requests before any network fetch happens.

## Quick Usage (Official `agentify-website` Runtime)

```js
import { wrapConsentWithEgressGuard } from "./lib/egress-guard.js";

const defaultConsent = booted.engine.onConsent;
booted.engine.onConsent = wrapConsentWithEgressGuard({
  defaultConsent,
  getSealedProfile: () => App.page.getSealedVaultForLocalCodeOnly(),
  onBlocked: (info, report) => {
    console.warn("Blocked unsafe peer request to", info.peerOrigin, report.findings);
  },
});
```
