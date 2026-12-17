// Gemerkte Bewerbungen: laden, anlegen, ändern, löschen.
// Gespeichert wird lokal im Browser (storage.local), jede Bewerbung unter einem eigenen Schlüssel
// "application:<id>". So überschreiben sich Fenster und Übersichtsseite nicht gegenseitig.
//
// Eine Bewerbung sieht so aus:
// { id, url, title, company, location, datePosted, validThrough,
//   status, notes, markdown, savedAt, statusChangedAt }
import { api } from "./api.js";

const KEY_PREFIX = "application:";

export const STATUSES = [
  { id: "gemerkt", label: "Gemerkt" },
  { id: "beworben", label: "Beworben" },
  { id: "gespraech", label: "Gespräch" },
  { id: "zusage", label: "Zusage" },
  { id: "absage", label: "Absage" }
];

export function statusLabel(statusId) {
  const status = STATUSES.find((s) => s.id === statusId);
  return status ? status.label : statusId;
}

export function isApplicationKey(key) {
  return key.startsWith(KEY_PREFIX);
}

// Neueste zuerst.
export async function loadApplications() {
  const stored = await api.storage.local.get(null);
  return Object.keys(stored)
    .filter(isApplicationKey)
    .map((key) => stored[key])
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

// Dieselbe Anzeige mit anderem #Anker zählt als dieselbe Seite.
export async function findApplicationByUrl(url) {
  const wanted = normalizeUrl(url);
  const applications = await loadApplications();
  return applications.find((application) => normalizeUrl(application.url) === wanted) || null;
}

export async function addApplication(data) {
  const now = new Date().toISOString();
  const application = {
    id: crypto.randomUUID(),
    status: "gemerkt",
    notes: "",
    savedAt: now,
    statusChangedAt: now,
    ...data
  };
  await api.storage.local.set({ [KEY_PREFIX + application.id]: application });
  return application;
}

export async function updateApplication(id, changes) {
  const key = KEY_PREFIX + id;
  const stored = (await api.storage.local.get(key))[key];
  if (!stored) throw new Error("Diese Bewerbung gibt es nicht mehr.");
  const updated = { ...stored, ...changes };
  if (changes.status && changes.status !== stored.status) {
    updated.statusChangedAt = new Date().toISOString();
  }
  await api.storage.local.set({ [key]: updated });
  return updated;
}

export function deleteApplication(id) {
  return api.storage.local.remove(KEY_PREFIX + id);
}

function normalizeUrl(url) {
  try {
    const parsed = new URL(url);
    parsed.hash = "";
    return parsed.href;
  } catch (error) {
    return url || "";
  }
}

// Übernimmt Bewerbungen aus einer Sicherung. Vorhandene (gleiche id) bleiben unverändert.
export async function importApplications(applications) {
  const stored = await api.storage.local.get(null);
  const fresh = applications.filter((application) => !((KEY_PREFIX + application.id) in stored));
  const entries = Object.fromEntries(fresh.map((application) => [KEY_PREFIX + application.id, application]));
  if (fresh.length) await api.storage.local.set(entries);
  return { added: fresh.length, skipped: applications.length - fresh.length };
}
