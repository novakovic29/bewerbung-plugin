// Einstieg des Fensters: verbindet die Buttons mit den Funktionen der anderen Module.
import { getActiveTab } from "./tab.js";
import { saveAsHtml, saveAsMarkdown, saveAsPdf } from "./save.js";
import { getSelectedFiles, resetFiles, setupFileSelection } from "./file-list.js";

const status = document.getElementById("status");

function showStatus(text, className = "") {
  status.className = className;
  status.textContent = text;
}

function setupSaveButton(buttonId, saveFunction, label) {
  const button = document.getElementById(buttonId);
  button.addEventListener("click", () => handleSave(button, saveFunction, label));
}

async function handleSave(button, saveFunction, label) {
  button.disabled = true;
  showStatus(`Speichern${label ? " als " + label : ""} …`);
  try {
    const tab = await getActiveTab();
    showStatus(`✔ ${await saveFunction(tab, getSelectedFiles())}`, "success");
  } catch (error) {
    showStatus(`Fehler: ${error && error.message ? error.message : String(error)}`, "error");
  } finally {
    button.disabled = false;
  }
}

function handleReset() {
  resetFiles();
  showStatus("");
}

function init() {
  setupFileSelection();
  document.getElementById("closeButton").addEventListener("click", () => window.close());
  document.getElementById("resetButton").addEventListener("click", handleReset);
  setupSaveButton("saveHtml", saveAsHtml, "");
  setupSaveButton("saveMarkdown", saveAsMarkdown, "Markdown");
  setupSaveButton("savePdf", saveAsPdf, "PDF");
}

init();
