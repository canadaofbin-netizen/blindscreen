import { LAB_META, LAB_PROTOCOLS, getLabCatalog, getProtocolById, getOpenSlots } from "./lab-data.js";

export class LabApp {
  constructor() {
    this.meta = LAB_META;
    this.protocols = LAB_PROTOCOLS;
  }

  getState() {
    const base = getLabCatalog();
    return {
      ...base,
      pageUrl: typeof window !== "undefined" ? window.location.href : "",
    };
  }

  getStudyProtocol(args) {
    return getProtocolById(args?.studyId || "");
  }

  listOpenSlots(args) {
    return getOpenSlots(args?.studyId || "");
  }

  render() {
    const list = document.querySelector("#study-list");
    if (!list) return;
    list.innerHTML = "";
    for (const study of this.protocols) {
      const card = document.createElement("article");
      card.className = "lab-card";
      const criteriaItems = study.criteria
        .map((c) => `<li><code>${c.category}</code> — ${c.publicLabel}</li>`)
        .join("");
      const slotItems = study.slots
        .map((s) => `<li><strong>${s.slotId}</strong>: ${s.date} at ${s.time} (${s.seatsOpen} open)</li>`)
        .join("");
      card.innerHTML = `
        <div class="lab-card-head">
          <span class="badge">${study.modality.replace("_", " ").toUpperCase()}</span>
          <span class="meta">${study.durationMinutes} min · ${study.compensation} · Ethics: ${study.ethicsRef}</span>
        </div>
        <h3>${study.title}</h3>
        <p>${study.summary}</p>
        <p class="prep"><strong>Preparation:</strong> ${study.preparationNotes}</p>
        <details>
          <summary>Structured Public Eligibility Criteria (${study.criteria.length} rules — evaluated locally in participant browser)</summary>
          <ul>${criteriaItems}</ul>
        </details>
        <details>
          <summary>Open January 2027 Slots (${study.slots.length})</summary>
          <ul>${slotItems}</ul>
        </details>
      `;
      list.append(card);
    }
  }
}

LabApp.page = new LabApp();

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => LabApp.page.render());
  } else {
    LabApp.page.render();
  }
}
