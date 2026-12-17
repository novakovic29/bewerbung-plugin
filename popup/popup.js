// Einstieg des Fensters: verbindet die Buttons mit den Funktionen der anderen Module.
import { getActiveTab } from "./tab.js";
import { saveAsHtml, saveAsMarkdown, saveAsPdf } from "./save.js";
import { getSelectedFiles, resetFiles, setupFileSelection } from "./file-list.js";
import { showPageInfo } from "./page-info.js";
import { saveAsApplication, openTracker } from "./track.js";

const status = document.getElementById("status");
const SAVE_BUTTON_IDS = ["trackJob", "saveHtml", "saveMarkdown", "savePdf"];

function showStatus(text, className = "") {
  status.className = className;
  status.textContent = text;
}

function setupSaveButton(buttonId, saveFunction, label) {
  const button = document.getElementById(buttonId);
  button.addEventListener("click", () => handleSave(button, saveFunction, label));
}

// Während des Speicherns: Button gesperrt und Lade-Cursor.
function setBusy(button, busy) {
  button.disabled = busy;
  button.classList.toggle("busy", busy);
}

async function handleSave(button, saveFunction, label) {
  setBusy(button, true);
  showStatus(`Speichern${label ? " als " + label : ""} …`);
  try {
    const tab = await getActiveTab();
    showStatus(`✔ ${await saveFunction(tab, getSelectedFiles())}`, "success");
  } catch (error) {
    showStatus(`Fehler: ${error && error.message ? error.message : String(error)}`, "error");
  } finally {
    setBusy(button, false);
  }
}

function handleReset() {
  resetFiles();
  showStatus("");
}

// Zeigt die aktuelle Seite an und sperrt die Buttons, wenn sie nicht gelesen werden kann.
async function showCurrentPage() {
  try {
    const readable = showPageInfo(await getActiveTab());
    SAVE_BUTTON_IDS.forEach((id) => { document.getElementById(id).disabled = !readable; });
  } catch (error) {
    showStatus(`Fehler: ${error.message}`, "error");
  }
}

function init() {
  showCurrentPage();
  setupFileSelection();
  document.getElementById("closeButton").addEventListener("click", () => window.close());
  document.getElementById("resetButton").addEventListener("click", handleReset);
  document.getElementById("openTracker").addEventListener("click", openTracker);
  setupSaveButton("trackJob", saveAsApplication, "Bewerbung");
  setupSaveButton("saveHtml", saveAsHtml, "");
  setupSaveButton("saveMarkdown", saveAsMarkdown, "Markdown");
  setupSaveButton("savePdf", saveAsPdf, "PDF");
}

init();
