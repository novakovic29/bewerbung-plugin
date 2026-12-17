// "Als Bewerbung merken": Anzeige auslesen und in der Bewerbungsliste speichern.
import { api } from "../shared/api.js";
import { addApplication, findApplicationByUrl, statusLabel } from "../shared/applications.js";
import { extractFromTab } from "./tab.js";

// Gleiche Form wie die anderen Speicherfunktionen (tab, files) – Zusatzdateien werden hier nicht gebraucht.
export async function saveAsApplication(tab) {
  const existing = await findApplicationByUrl(tab.url);
  if (existing) {
    return `Schon gemerkt (Status: ${statusLabel(existing.status)}): ${describe(existing)}`;
  }
  const page = await extractFromTab(tab.id, "markdown");
  const application = await addApplication(buildApplication(tab, page));
  return `Gemerkt: ${describe(application)}`;
}

// Stellendaten der Seite haben Vorrang, sonst der Seitentitel.
function buildApplication(tab, page) {
  const job = page.job || {};
  return {
    url: tab.url,
    title: job.title || page.title || tab.title || "Unbenannte Stelle",
    company: job.company || "",
    location: job.location || "",
    datePosted: job.datePosted || "",
    validThrough: job.validThrough || "",
    markdown: page.content
  };
}

function describe(application) {
  return application.company ? `${application.title} – ${application.company}` : application.title;
}

// Öffnet die Übersicht in einem neuen Tab.
export async function openTracker() {
  await api.tabs.create({ url: api.runtime.getURL("tracker/tracker.html") });
  window.close();
}
