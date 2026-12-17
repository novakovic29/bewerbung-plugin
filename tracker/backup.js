// Sicherung: alle Bewerbungen als JSON-Datei herunterladen und wieder einspielen.
//
// Aufbau der Datei:
// { "format": "bewerbung-plugin-sicherung", "version": 1, "exportedAt": "…", "applications": [ … ] }
//
// Beim Einspielen wird nur ergänzt, nie überschrieben. Jeder Eintrag wird geprüft und auf die
// bekannten Felder reduziert – eine fremde oder bearbeitete Datei kann so nichts Unerwartetes speichern.
import { api } from "../shared/api.js";
import { STATUSES, loadApplications, importApplications } from "../shared/applications.js";
import { makeTimestamp } from "../shared/filenames.js";
import { downloadText } from "./download.js";

const BACKUP_FORMAT = "bewerbung-plugin-sicherung";
const BACKUP_VERSION = 1;
const LAST_EXPORT_KEY = "backup:lastExportAt";
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const TEXT_FIELDS = ["url", "title", "company", "location", "datePosted", "validThrough", "notes", "markdown"];

// ---------- Herunterladen ----------

// Gibt die Anzahl der gesicherten Bewerbungen zurück.
export async function exportBackup() {
  const applications = await loadApplications();
  const now = new Date();
  const backup = { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), applications };
  downloadText(JSON.stringify(backup, null, 2), `bewerbungen_sicherung_${makeTimestamp(now)}.json`, "application/json");
  await api.storage.local.set({ [LAST_EXPORT_KEY]: now.toISOString() });
  return applications.length;
}

// ISO-Datum der letzten Sicherung oder null.
export async function getLastExportDate() {
  return (await api.storage.local.get(LAST_EXPORT_KEY))[LAST_EXPORT_KEY] || null;
}

// ---------- Einspielen ----------

// Gibt zurück, wie viele Bewerbungen neu sind, schon vorhanden waren oder ungültig sind.
export async function importBackup(file) {
  if (file.size > MAX_FILE_BYTES) throw new Error("Die Datei ist zu groß für eine Sicherung.");
  const entries = parseBackup(await file.text()).applications;
  const valid = entries.map(sanitizeApplication).filter(Boolean);
  const unique = uniqueById(valid);
  const result = await importApplications(unique);
  return {
    added: result.added,
    skipped: result.skipped + (valid.length - unique.length),
    invalid: entries.length - valid.length
  };
}

function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    throw new Error("Die Datei ist keine gültige Sicherung (kein JSON).");
  }
  if (!data || data.format !== BACKUP_FORMAT || !Array.isArray(data.applications)) {
    throw new Error("Die Datei ist keine Sicherung dieser Erweiterung.");
  }
  if (data.version > BACKUP_VERSION) {
    throw new Error("Die Sicherung stammt aus einer neueren Version der Erweiterung. Bitte erst die Erweiterung aktualisieren.");
  }
  return data;
}

// Ungültige Einträge → null. Gültige werden auf die bekannten Felder reduziert.
function sanitizeApplication(item) {
  if (!item || typeof item.id !== "string" || !item.id) return null;
  if (!STATUSES.some((status) => status.id === item.status) || !toIsoDate(item.savedAt)) return null;
  const clean = {
    id: item.id,
    status: item.status,
    savedAt: toIsoDate(item.savedAt),
    statusChangedAt: toIsoDate(item.statusChangedAt) || toIsoDate(item.savedAt)
  };
  TEXT_FIELDS.forEach((field) => { clean[field] = typeof item[field] === "string" ? item[field] : ""; });
  clean.title = clean.title.trim() || "Unbenannte Stelle";
  return clean;
}

function toIsoDate(value) {
  if (typeof value !== "string") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

// Kommt dieselbe id mehrfach in der Datei vor, zählt nur der erste Eintrag.
function uniqueById(applications) {
  const seen = new Set();
  return applications.filter((application) => !seen.has(application.id) && seen.add(application.id));
}
