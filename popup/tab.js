// Zugriff auf den geöffneten Tab: Tab finden, Code darin ausführen, Seite auslesen.
import { api } from "../shared/api.js";

const PAGE_NOT_ACCESSIBLE =
  "Auf diese Seite hat die Erweiterung keinen Zugriff (z. B. Browser-Einstellungsseiten oder der Web Store).";

export async function getActiveTab() {
  const tabs = await api.tabs.query({ active: true, currentWindow: true });
  if (!tabs.length || typeof tabs[0].id !== "number") {
    throw new Error("Kein aktiver Tab gefunden.");
  }
  return tabs[0];
}

// Führt Code im Tab aus (details = { files } oder { func, args }).
export async function runInTab(tabId, details) {
  try {
    return await api.scripting.executeScript({ target: { tabId }, ...details });
  } catch (error) {
    throw new Error(PAGE_NOT_ACCESSIBLE);
  }
}

// Bibliotheken zuerst, page-extract.js zuletzt – es benutzt die Bibliotheken.
const EXTRACT_FILES = [
  "lib/readability.js",
  "lib/turndown.js",
  "lib/turndown-plugin-gfm.js",
  "content/page-extract.js"
];

// Lädt die Dateien in den Tab und ruft dort extractPageInTab(format) auf.
export async function extractFromTab(tabId, format) {
  await runInTab(tabId, { files: EXTRACT_FILES });
  const results = await runInTab(tabId, { func: (f) => extractPageInTab(f), args: [format] });
  const result = results && results[0] && results[0].result;
  if (!result || !result.content) {
    throw new Error("Der Inhalt der Webseite konnte nicht gelesen werden.");
  }
  return result;
}
