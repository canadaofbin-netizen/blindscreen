// Active Egress Privacy Guard for Open Agentic Web (MVP Profile 0.3) peer calls.
// Drop-in wrapper around runtime engine.onConsent that inspects outgoing peer requests
// for PII, GDPR Art. 9 health disclosures, and sealed vault values before any fetch.
// Zero dependencies; works in browsers and Node.js 22+. MIT License (c) 2026 Kyubin Yun.

const PII_PATTERNS = [
  {
    code: "PII_EMAIL",
    label: "Email address",
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/gi,
  },
  {
    code: "PII_PHONE",
    label: "Phone number",
    regex: /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,4}\)?[\s.-]?)\d{3,4}[\s.-]?\d{3,4}\b/g,
  },
  {
    code: "PII_UK_POSTCODE",
    label: "UK postcode",
    regex: /\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/gi,
  },
  {
    code: "PII_NHS_NUMBER",
    label: "NHS / 10-digit health ID",
    regex: /\b\d{3}[\s-]?\d{3}[\s-]?\d{4}\b/g,
  },
];

const HEALTH_KEYWORDS = [
  "ssri",
  "sertraline",
  "fluoxetine",
  "citalopram",
  "antidepressant",
  "adhd",
  "autism",
  "epilepsy",
  "seizure",
  "pacemaker",
  "cochlear implant",
  "metal implant",
  "orthodontic retainer",
  "titanium retainer",
  "claustrophobia",
  "pregnant",
  "pregnancy",
  "depression",
  "bipolar",
  "schizophrenia",
  "psychiatric",
  "diagnosis",
  "medication",
  "medical record",
  "nhs number",
];

/**
 * Extract sensitive string values from a sealed browser-local profile to guard against echo leaks.
 */
export function extractSealedTokens(sealedProfile) {
  if (!sealedProfile || typeof sealedProfile !== "object") return [];
  const candidateKeys = [
    "privateRealName",
    "privateEmail",
    "privateMedicalNotes",
    "privateMedicationName",
    "privateImplantDetails",
  ];
  const tokens = [];
  for (const key of candidateKeys) {
    const raw = sealedProfile[key];
    if (typeof raw === "string" && raw.trim().length >= 4) {
      tokens.push({ key, value: raw.trim() });
    }
  }
  return tokens;
}

/**
 * Inspect an outgoing peer request string before contact.
 * Returns { safe, severity: "allow" | "warn" | "block", findings, charCount, truncatedDisplayWarning }.
 */
export function inspectOutgoingRequest(requestText, sealedProfile = null, options = {}) {
  const maxConsentCardChars = Number(options.maxConsentCardChars) || 140;
  const text = String(requestText || "");
  const lower = text.toLowerCase();
  const findings = [];

  for (const rule of PII_PATTERNS) {
    rule.regex.lastIndex = 0;
    const match = rule.regex.exec(text);
    if (match) {
      findings.push({
        code: rule.code,
        severity: "block",
        label: rule.label,
        detail: `Matched sensitive pattern (${rule.label}). Never send personal contact or ID numbers to a peer site.`,
      });
    }
  }

  for (const kw of HEALTH_KEYWORDS) {
    if (lower.includes(kw)) {
      findings.push({
        code: "HEALTH_DISCLOSURE",
        severity: "block",
        label: "Special-category health/screening disclosure",
        detail: `Request mentions a sensitive health term ("${kw}"). Screening must stay local in the browser vault.`,
      });
      break;
    }
  }

  for (const token of extractSealedTokens(sealedProfile)) {
    if (lower.includes(token.value.toLowerCase())) {
      findings.push({
        code: "SEALED_VAULT_LEAK",
        severity: "block",
        label: "Sealed browser vault value detected",
        detail: `Request contains a value from sealed field "${token.key}". Blocked before network contact.`,
      });
    }
  }

  const truncatedDisplayWarning = text.length > maxConsentCardChars;
  if (truncatedDisplayWarning) {
    findings.push({
      code: "EXCEEDS_CONSENT_CARD_PREVIEW",
      severity: "warn",
      label: "Longer than 140-char consent preview",
      detail: `Request is ${text.length} chars; the runtime Consent Card displays the first ${maxConsentCardChars} chars while sending the full text.`,
    });
  }

  const hasBlock = findings.some((f) => f.severity === "block");
  const hasWarn = findings.some((f) => f.severity === "warn");
  const severity = hasBlock ? "block" : hasWarn ? "warn" : "allow";

  return {
    safe: !hasBlock,
    severity,
    charCount: text.length,
    truncatedDisplayWarning,
    findings,
  };
}

/**
 * Drop-in wrapper around the official agentify-website runtime's engine.onConsent hook.
 * Automatically blocks and declines any peer request containing PII, health terms, or sealed values
 * BEFORE the partner manifest or network is fetched.
 */
export function wrapConsentWithEgressGuard({
  defaultConsent,
  getSealedProfile = () => null,
  onBlocked = null,
  onInspected = null,
}) {
  return async function guardedConsent(info) {
    const profile = typeof getSealedProfile === "function" ? getSealedProfile() : null;
    const report = inspectOutgoingRequest(info?.requestText || "", profile);
    if (typeof onInspected === "function") {
      onInspected(info, report);
    }
    if (!report.safe) {
      if (typeof onBlocked === "function") {
        onBlocked(info, report);
      }
      return "decline";
    }
    if (typeof defaultConsent === "function") {
      return defaultConsent(info);
    }
    return "decline";
  };
}
