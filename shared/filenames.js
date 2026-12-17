// Erzeugt eindeutige, gültige Dateinamen aus Seitentitel und Zeitstempel.

export function makeTimestamp(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
}

// Macht aus dem Seitentitel einen gültigen Dateinamen-Teil.
export function makeSafeTitle(title) {
  const safeTitle = String(title || "webseite")
    .replace(/[\\/:*?\"<>|\u0000-\u001f]/g, "_")
    .replace(/[. ]+$/g, "")
    .trim();
  return !safeTitle || /^_+$/.test(safeTitle) ? "webseite" : safeTitle;
}

// z. B. { main: "webseite_Titel_2026-11-30T14-05-09.md", zip: "webseite_mit_dateien_….zip" }
export function buildFileNames(title, extension) {
  const base = `${makeSafeTitle(title)}_${makeTimestamp(new Date())}`;
  return { main: `webseite_${base}.${extension}`, zip: `webseite_mit_dateien_${base}.zip` };
}
