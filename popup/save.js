// Die drei Speicherarten: HTML, Markdown, PDF.
import { api } from "../shared/api.js";
import { buildFileNames } from "../shared/filenames.js";
import { extractFromTab, runInTab } from "./tab.js";
import { saveContent, downloadFilesIndividually } from "./downloads.js";

export async function saveAsHtml(tab, files) {
  const page = await extractFromTab(tab.id, "html");
  return saveContent(page.content, "text/html", "html", page.title || tab.title, files);
}

export async function saveAsMarkdown(tab, files) {
  const page = await extractFromTab(tab.id, "markdown");
  return saveContent(page.content, "text/markdown", "md", page.title || tab.title, files);
}

// Zusatzdateien zuerst speichern: Der PDF-Dialog schließt das Fenster meist.
// Ein ZIP mit dem PDF geht nicht, weil wir den PDF-Inhalt nicht in die Hand bekommen.
export async function saveAsPdf(tab, files) {
  const fileName = buildFileNames(tab.title, "pdf").main;
  await downloadFilesIndividually(files);
  const extra = files.length ? ` (+ ${files.length} zusätzliche Datei(en))` : "";
  const isFirefox = typeof api.tabs.saveAsPDF === "function";
  const result = isFirefox ? await saveWithFirefoxPdf(fileName) : await openPrintDialog(tab.id);
  return result + extra;
}

async function saveWithFirefoxPdf(fileName) {
  let pdfStatus;
  try {
    pdfStatus = await api.tabs.saveAsPDF({ toFileName: fileName });
  } catch (error) {
    throw new Error("PDF-Speicherung ist fehlgeschlagen: " + (error.message || String(error)));
  }
  checkPdfStatus(pdfStatus);
  return fileName;
}

function checkPdfStatus(pdfStatus) {
  if (pdfStatus === "saved" || pdfStatus === "replaced") return;
  if (pdfStatus === "canceled") throw new Error("PDF-Speicherung wurde vom Benutzer abgebrochen.");
  if (pdfStatus === "not_saved" || pdfStatus === "not_replaced") throw new Error("PDF-Speicherung wurde nicht durchgeführt.");
  throw new Error("PDF-Speicherung fehlgeschlagen mit Status: " + pdfStatus);
}

// Chrome: Druckdialog öffnen, dort „Als PDF speichern“ wählen.
async function openPrintDialog(tabId) {
  await runInTab(tabId, { func: () => { setTimeout(() => window.print(), 0); } });
  return "Druckdialog geöffnet – dort „Als PDF speichern“ wählen";
}
