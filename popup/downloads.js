// Dateien herunterladen – einzeln oder als ZIP.
// JSZip kommt als globale Variable aus lib/jszip.min.js (in popup.html geladen).
import { api } from "../shared/api.js";
import { buildFileNames } from "../shared/filenames.js";

// Lädt einen Blob (oder eine vom Nutzer gewählte Datei) herunter und gibt den Namen zurück.
export async function downloadBlob(blob, filename) {
  const objectUrl = URL.createObjectURL(blob);
  try {
    await api.downloads.download({ url: objectUrl, filename, saveAs: false, conflictAction: "uniquify" });
    return filename;
  } finally {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
  }
}

export async function downloadFilesIndividually(files) {
  for (const file of files) {
    try {
      await downloadBlob(file, file.name);
    } catch (error) {
      console.warn("Could not save additional file:", file.name, error);
    }
  }
}

async function saveAsZip(content, names, files) {
  const zip = new JSZip();
  zip.file(names.main, content);
  files.forEach((file) => zip.file(file.name, file));
  const zipBlob = await zip.generateAsync({ type: "blob" });
  return downloadBlob(zipBlob, names.zip);
}

// Mit Zusatzdateien als ZIP, sonst als einzelne Datei. Klappt das ZIP nicht: alles einzeln.
export async function saveContent(content, mimeType, extension, title, files) {
  const names = buildFileNames(title, extension);
  const mainBlob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  if (files.length === 0) return downloadBlob(mainBlob, names.main);
  try {
    return await saveAsZip(content, names, files);
  } catch (error) {
    console.warn("ZIP creation failed, saving files individually:", error);
    await downloadBlob(mainBlob, names.main);
    await downloadFilesIndividually(files);
    return `${names.main} und ${files.length} zusätzliche Datei(en)`;
  }
}
