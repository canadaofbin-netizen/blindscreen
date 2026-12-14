// Sample protocol data for Bloomsbury Cognitive Neuroimaging Lab (Demo Site).
// Clearly labelled sample/demo protocols grounded in published UK research ethics & neuroimaging safety standards:
// - MHRA (2021) Safety Guidelines for Magnetic Resonance Imaging Equipment in Clinical Use
// - Rossi et al. (2021) Safety and recommendations for TMS use in healthy subjects (Clinical Neurophysiology)
// - British Psychological Society (2021) Code of Human Research Ethics

export const LAB_META = {
  labId: "bloomsbury-neuroimaging",
  labName: "Bloomsbury Cognitive Neuroimaging Lab (Demo Site)",
  isDemoSite: true,
  demoNotice:
    "Sample academic lab site created for the Open Agentic Web Challenge. Study protocols are illustrative demos grounded in published MHRA MRI (2021), Rossi et al. IFCN TMS (2021), and BPS Ethics (2021) safety guidance.",
  campusArea: "Bloomsbury, London (Sample Campus)",
  privacyPolicySummary:
    "Publishes structured public eligibility rule tables so participants' personal browser agents can screen locally without sending health or medication answers to this lab.",
  standardsCited: [
    {
      title: "MHRA Safety Guidelines for MRI Equipment in Clinical Use (2021)",
      url: "https://www.gov.uk/government/publications/safety-guidelines-for-magnetic-resonance-imaging-equipment-in-clinical-use",
    },
    {
      title: "Rossi et al. (2021) IFCN Safety & Recommendations for TMS Use (Clinical Neurophysiology)",
      url: "https://doi.org/10.1016/j.clinph.2020.10.003",
    },
    {
      title: "British Psychological Society Code of Human Research Ethics (2021)",
      url: "https://www.bps.org.uk/guideline/bps-code-human-research-ethics",
    },
  ],
};

export const LAB_PROTOCOLS = [
  {
    studyId: "neuro-fmri-word-pred",
    labId: LAB_META.labId,
    labName: LAB_META.labName,
    title: "Auditory Word Prediction 3T fMRI Study (Sample Protocol)",
    modality: "fmri",
    durationMinutes: 90,
    compensation: "GBP 25 voucher",
    ethicsRef: "DEMO-NEURO-2026-101",
    protocolVersion: "2026.12",
    washoutGroup: "neuroimaging",
    minWashoutDays: 0,
    summary:
      "Listen to spoken English sentences inside a 3T MRI scanner while brain responses to predictable vs. unexpected words are recorded. Includes safety pre-check.",
    preparationNotes: "No metal jewellery or ferromagnetic items in scanner room; non-metallic clothing provided.",
    criteria: [
      { field: "age", op: "gte", value: 18, category: "AGE_RANGE", publicLabel: "Age 18 or older" },
      { field: "age", op: "lte", value: 45, category: "AGE_RANGE", publicLabel: "Age 45 or younger" },
      { field: "handedness", op: "eq", value: "right", category: "LATERALITY", publicLabel: "Right-handed (standard language lateralisation cohort)" },
      { field: "fluentLanguages", op: "includes", value: "english", category: "LANGUAGE_PROFILE", publicLabel: "Fluent in English" },
      { field: "normalHearing", op: "eq", value: true, category: "SENSORY_REQUIREMENT", publicLabel: "Normal or corrected-to-normal hearing" },
      { field: "mriMetalImplant", op: "eq", value: false, category: "MRI_SAFETY_CONTRAINDICATION", publicLabel: "No ferromagnetic implants, pacemaker, or bonded metal retainer" },
      { field: "claustrophobia", op: "eq", value: false, category: "MRI_SAFETY_CONTRAINDICATION", publicLabel: "Comfortable in enclosed MRI bore" },
      { field: "pregnancyPossible", op: "eq", value: false, category: "MRI_SAFETY_CONTRAINDICATION", publicLabel: "Not currently pregnant (precautionary research 3T MRI rule)" },
      { field: "seizureOrEpilepsyHistory", op: "eq", value: false, category: "NEUROLOGICAL_SAFETY", publicLabel: "No history of epilepsy or unexplained seizures" },
    ],
    slots: [
      { slotId: "FMRI-20270114-1000", date: "2027-01-14", time: "10:00 GMT", seatsOpen: 2 },
      { slotId: "FMRI-20270116-1400", date: "2027-01-16", time: "14:00 GMT", seatsOpen: 1 },
      { slotId: "FMRI-20270120-1100", date: "2027-01-20", time: "11:00 GMT", seatsOpen: 3 },
    ],
  },
  {
    studyId: "neuro-tms-motor-rt",
    labId: LAB_META.labId,
    labName: LAB_META.labName,
    title: "Single-Pulse TMS Motor Plasticity Study (Sample Protocol)",
    modality: "tms",
    durationMinutes: 60,
    compensation: "GBP 20 voucher",
    ethicsRef: "DEMO-NEURO-2026-104",
    protocolVersion: "2026.12",
    washoutGroup: "brain_stimulation",
    minWashoutDays: 7,
    summary:
      "Measure finger reaction times paired with gentle single-pulse transcranial magnetic stimulation over motor cortex. Requires 7-day stimulation washout.",
    preparationNotes: "Follows Rossi et al. (2021) IFCN screening rules; requires at least 7 days since any prior TMS/tDCS session.",
    criteria: [
      { field: "age", op: "gte", value: 18, category: "AGE_RANGE", publicLabel: "Age 18 or older" },
      { field: "age", op: "lte", value: 40, category: "AGE_RANGE", publicLabel: "Age 40 or younger" },
      { field: "seizureOrEpilepsyHistory", op: "eq", value: false, category: "NEURO_STIMULATION_SAFETY", publicLabel: "No personal history of seizures or epilepsy" },
      { field: "psychoactiveMedication", op: "eq", value: false, category: "MEDICATION_EXCLUSION", publicLabel: "Not currently taking seizure-threshold-lowering or psychoactive medication" },
      { field: "mriMetalImplant", op: "eq", value: false, category: "METALLIC_HEAD_SAFETY", publicLabel: "No metallic cranial or cochlear implants" },
      { field: "pregnancyPossible", op: "eq", value: false, category: "PRECAUTIONARY_SAFETY", publicLabel: "Not currently pregnant" },
      { field: "priorStimulationDaysAgo", op: "gte", value: 7, category: "WASHOUT_INTERVAL", publicLabel: "At least 7 days since any prior TMS or tDCS session" },
    ],
    slots: [
      { slotId: "TMS-20270115-1500", date: "2027-01-15", time: "15:00 GMT", seatsOpen: 2 },
      { slotId: "TMS-20270119-1030", date: "2027-01-19", time: "10:30 GMT", seatsOpen: 2 },
    ],
  },
  {
    studyId: "neuro-eeg-vis-wm",
    labId: LAB_META.labId,
    labName: LAB_META.labName,
    title: "64-Channel EEG Visual Working Memory Study (Sample Protocol)",
    modality: "eeg",
    durationMinutes: 75,
    compensation: "GBP 18 voucher or 1.5 course credits",
    ethicsRef: "DEMO-NEURO-2026-109",
    protocolVersion: "2026.12",
    washoutGroup: "neuroimaging",
    minWashoutDays: 0,
    summary:
      "Non-invasive scalp EEG recording while remembering coloured shapes across brief delays. No strong magnetic fields (metal retainers are safe).",
    preparationNotes: "Avoid caffeine for 3 hours before arrival; wash-out gel towels provided.",
    criteria: [
      { field: "age", op: "gte", value: 18, category: "AGE_RANGE", publicLabel: "Age 18 or older" },
      { field: "age", op: "lte", value: 50, category: "AGE_RANGE", publicLabel: "Age 50 or younger" },
      { field: "normalOrCorrectedVision", op: "eq", value: true, category: "SENSORY_REQUIREMENT", publicLabel: "Normal or corrected-to-normal vision" },
      { field: "scalpSkinCondition", op: "eq", value: false, category: "EEG_CAP_SAFETY", publicLabel: "No open scalp wounds or active severe scalp dermatitis" },
      { field: "seizureOrEpilepsyHistory", op: "eq", value: false, category: "NEUROLOGICAL_SAFETY", publicLabel: "No history of photosensitive epilepsy" },
    ],
    slots: [
      { slotId: "EEG-20270115-1000", date: "2027-01-15", time: "10:00 GMT", seatsOpen: 3 },
      { slotId: "EEG-20270118-1330", date: "2027-01-18", time: "13:30 GMT", seatsOpen: 2 },
      { slotId: "EEG-20270122-1100", date: "2027-01-22", time: "11:00 GMT", seatsOpen: 4 },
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
