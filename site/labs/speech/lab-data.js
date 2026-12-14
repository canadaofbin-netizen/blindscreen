// Sample protocol data for Bloomsbury Speech & Psycholinguistics Lab (Demo Site).
// Grounded in published UK human research ethics & audiology screening guidance:
// - British Psychological Society (2021) Code of Human Research Ethics
// - British Society of Audiology (2018) Recommended Procedure: Pure-tone air-conduction audiometry
// - UK GDPR Article 9 (Special category health data minimisation principles)

export const LAB_META = {
  labId: "bloomsbury-speech-lang",
  labName: "Bloomsbury Speech & Psycholinguistics Lab (Demo Site)",
  isDemoSite: true,
  demoNotice:
    "Sample academic lab site created for the Open Agentic Web Challenge. Study protocols are illustrative demos grounded in BPS Code of Human Research Ethics (2021) and BSA audiology screening practices.",
  campusArea: "Bloomsbury, London (Sample Campus)",
  privacyPolicySummary:
    "Publishes structured public eligibility criteria so participants' personal browser agents evaluate language, hearing, and sleep-protocol rules locally without sending health records to this lab.",
  standardsCited: [
    {
      title: "British Psychological Society Code of Human Research Ethics (2021)",
      url: "https://www.bps.org.uk/guideline/bps-code-human-research-ethics",
    },
    {
      title: "UK ICO Guide to Special Category Data (UK GDPR Article 9)",
      url: "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/special-category-data/",
    },
  ],
};

export const LAB_PROTOCOLS = [
  {
    studyId: "speech-bilingual-sin",
    labId: LAB_META.labId,
    labName: LAB_META.labName,
    title: "Bilingual Speech-in-Noise Eye-Tracking Study (Sample Protocol)",
    modality: "behavioural_eyetracking",
    durationMinutes: 60,
    compensation: "GBP 15 voucher or 1.0 course credit",
    ethicsRef: "DEMO-SPEECH-2026-201",
    protocolVersion: "2026.12",
    washoutGroup: "behavioural",
    minWashoutDays: 0,
    summary:
      "Listen to spoken sentences in background café noise inside a quiet booth while a non-invasive desk camera tracks eye movements toward pictures. Safe with dental retainers or implants.",
    preparationNotes: "Bring glasses or contact lenses if you normally wear them for reading.",
    criteria: [
      { field: "age", op: "gte", value: 18, category: "AGE_RANGE", publicLabel: "Age 18 or older" },
      { field: "age", op: "lte", value: 45, category: "AGE_RANGE", publicLabel: "Age 45 or younger" },
      { field: "fluentLanguages", op: "includes", value: "english", category: "LANGUAGE_PROFILE", publicLabel: "Fluent in English" },
      { field: "fluentLanguages", op: "min_length", value: 2, category: "BILINGUAL_COHORT", publicLabel: "Fluent in at least 2 languages (bilingual cohort)" },
      { field: "normalHearing", op: "eq", value: true, category: "SENSORY_REQUIREMENT", publicLabel: "Normal or corrected-to-normal hearing" },
      { field: "normalOrCorrectedVision", op: "eq", value: true, category: "SENSORY_REQUIREMENT", publicLabel: "Normal or corrected-to-normal vision" },
    ],
    slots: [
      { slotId: "SIN-20270114-1300", date: "2027-01-14", time: "13:00 GMT", seatsOpen: 3 },
      { slotId: "SIN-20270117-1000", date: "2027-01-17", time: "10:00 GMT", seatsOpen: 2 },
      { slotId: "SIN-20270121-1500", date: "2027-01-21", time: "15:00 GMT", seatsOpen: 4 },
    ],
  },
  {
    studyId: "speech-turntaking-acoustics",
    labId: LAB_META.labId,
    labName: LAB_META.labName,
    title: "Conversational Turn-Taking Acoustics Study (Sample Protocol)",
    modality: "audio_behavioural",
    durationMinutes: 45,
    compensation: "GBP 12 voucher",
    ethicsRef: "DEMO-SPEECH-2026-205",
    protocolVersion: "2026.12",
    washoutGroup: "behavioural",
    minWashoutDays: 0,
    summary:
      "Complete a short cooperative map-navigation dialogue recorded via studio microphone to measure conversational timing and intonation.",
    preparationNotes: "No medical devices involved; please reschedule if experiencing a sore throat or vocal strain.",
    criteria: [
      { field: "age", op: "gte", value: 18, category: "AGE_RANGE", publicLabel: "Age 18 or older" },
      { field: "age", op: "lte", value: 50, category: "AGE_RANGE", publicLabel: "Age 50 or younger" },
      { field: "fluentLanguages", op: "includes", value: "english", category: "LANGUAGE_PROFILE", publicLabel: "Fluent in English" },
      { field: "normalHearing", op: "eq", value: true, category: "SENSORY_REQUIREMENT", publicLabel: "Normal or corrected-to-normal hearing" },
      { field: "vocalStrain", op: "eq", value: false, category: "SPEECH_TASK_FITNESS", publicLabel: "No current acute vocal strain or laryngitis" },
    ],
    slots: [
      { slotId: "TT-20270115-1100", date: "2027-01-15", time: "11:00 GMT", seatsOpen: 2 },
      { slotId: "TT-20270118-1600", date: "2027-01-18", time: "16:00 GMT", seatsOpen: 3 },
    ],
  },
  {
    studyId: "speech-sleep-vocab",
    labId: LAB_META.labId,
    labName: LAB_META.labName,
    title: "Overnight Novel-Word & Sleep Consolidation Study (Sample Protocol)",
    modality: "behavioural_sleep",
    durationMinutes: 90,
    compensation: "GBP 30 voucher (2 visits, 48h apart)",
    ethicsRef: "DEMO-SPEECH-2026-212",
    protocolVersion: "2026.12",
    washoutGroup: "sleep_protocol",
    minWashoutDays: 2,
    summary:
      "Learn novel spoken pseudowords on Day 1 and test recall 48 hours later alongside a brief home sleep diary. Requires a 48-hour buffer from neuroimaging or caffeine-restricted sessions.",
    preparationNotes: "Keep normal sleep hours during the 48-hour window; do not overlap with fMRI/EEG/TMS appointments.",
    criteria: [
      { field: "age", op: "gte", value: 18, category: "AGE_RANGE", publicLabel: "Age 18 or older" },
      { field: "age", op: "lte", value: 35, category: "AGE_RANGE", publicLabel: "Age 35 or younger" },
      { field: "fluentLanguages", op: "includes", value: "english", category: "LANGUAGE_PROFILE", publicLabel: "Fluent in English" },
      { field: "normalHearing", op: "eq", value: true, category: "SENSORY_REQUIREMENT", publicLabel: "Normal or corrected-to-normal hearing" },
      { field: "sleepDisorder", op: "eq", value: false, category: "SLEEP_PROTOCOL_EXCLUSION", publicLabel: "No diagnosed chronic sleep disorder or current shift work" },
    ],
    slots: [
      { slotId: "SLP-20270115-0930", date: "2027-01-15", time: "09:30 GMT", seatsOpen: 2 },
      { slotId: "SLP-20270121-0930", date: "2027-01-21", time: "09:30 GMT", seatsOpen: 2 },
    ],
  },
];

export function getLabCatalog() {
  return {
    lab: LAB_META,
    today: new Date().toISOString().slice(0, 10),
    studyCount: LAB_PROTOCOLS.length,
    studies: structuredClone(LAB_PROTOCOLS),
  };
}

export function getProtocolById(studyId) {
  const found = LAB_PROTOCOLS.find((p) => p.studyId === studyId);
  if (!found) {
    return { ok: false, reason: `Unknown studyId "${studyId}". Available studies: ${LAB_PROTOCOLS.map((p) => p.studyId).join(", ")}.` };
  }
  return { ok: true, protocol: structuredClone(found) };
}

export function getOpenSlots(studyId = "") {
  if (studyId) {
    const found = LAB_PROTOCOLS.find((p) => p.studyId === studyId);
    if (!found) {
      return { ok: false, reason: `Unknown studyId "${studyId}".` };
    }
    return {
      ok: true,
      studyId: found.studyId,
      title: found.title,
      slots: structuredClone(found.slots),
    };
  }
  return {
    ok: true,
    slotsByStudy: LAB_PROTOCOLS.map((p) => ({
      studyId: p.studyId,
      title: p.title,
      modality: p.modality,
      durationMinutes: p.durationMinutes,
      compensation: p.compensation,
      slots: structuredClone(p.slots),
    })),
  };
}
