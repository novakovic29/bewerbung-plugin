// Eine Bewerbung als Karte: Felder bearbeiten, Status ändern, Anzeige ansehen/herunterladen, löschen.
// Alle Texte werden mit textContent/value gesetzt, nie als HTML – so kann eine Anzeige keinen Code einschleusen.
import { STATUSES, statusLabel, updateApplication, deleteApplication } from "../shared/applications.js";
import { makeSafeTitle } from "../shared/filenames.js";

const template = document.getElementById("cardTemplate");
const SAVE_DELAY_MS = 400;

// onStatusChange wird nach einer Statusänderung aufgerufen, damit die Übersicht neu sortiert/zählt.
export function createCard(application, onStatusChange) {
  const card = template.content.firstElementChild.cloneNode(true);
  card.dataset.status = application.status;
  setupTextFields(card, application.id, application);
  setupStatusSelect(card, application, onStatusChange);
  card.querySelector(".meta").textContent = describeDates(application);
  card.querySelector(".posting-text").textContent = application.markdown || "(keine Anzeige gespeichert)";
  setupOriginalLink(card, application.url);
  card.querySelector(".download-button").addEventListener("click", () => downloadMarkdown(card, application));
  card.querySelector(".delete-button").addEventListener("click", () => confirmDelete(card, application.id));
  return card;
}

// ---------- Bearbeiten ----------

// Gespeichert wird kurz nach dem Tippen – kein extra Speichern-Button nötig.
function setupTextFields(card, id, application) {
  card.querySelectorAll("[data-field]").forEach((field) => {
    let timer;
    field.value = application[field.dataset.field] || "";
    field.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => saveChanges(id, { [field.dataset.field]: field.value.trim() }), SAVE_DELAY_MS);
    });
  });
}

function setupStatusSelect(card, application, onStatusChange) {
  const select = card.querySelector(".field-status");
  STATUSES.forEach((status) => select.add(new Option(status.label, status.id)));
  select.value = application.status;
  select.addEventListener("change", async () => {
    if (await saveChanges(application.id, { status: select.value })) onStatusChange();
  });
}

async function saveChanges(id, changes) {
  try {
    await updateApplication(id, changes);
    return true;
  } catch (error) {
    alert(`Speichern fehlgeschlagen: ${error.message}`);
    return false;
  }
}

async function confirmDelete(card, id) {
  const title = card.querySelector(".field-title").value || "diese Bewerbung";
  if (!confirm(`„${title}“ wirklich löschen?\nDie gespeicherte Anzeige und deine Notizen gehen dabei verloren.`)) return;
  await deleteApplication(id); // Die Übersicht merkt das selbst und baut sich neu auf.
}

// ---------- Anzeige ----------

function describeDates(application) {
  const parts = [`Gemerkt am ${formatDate(application.savedAt)}`];
  if (application.status !== "gemerkt") {
    parts.push(`${statusLabel(application.status)} seit ${formatDate(application.statusChangedAt)}`);
  }
  if (application.validThrough) parts.push(`Anzeige gültig bis ${formatDate(application.validThrough)}`);
  return parts.join(" · ");
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
}

// Nur echte Webadressen verlinken (kein "javascript:" o. Ä.).
function setupOriginalLink(card, url) {
  const link = card.querySelector(".original-link");
  if (/^https?:/i.test(url || "")) {
    link.href = url;
  } else {
    link.remove();
  }
}

function downloadMarkdown(card, application) {
  const title = card.querySelector(".field-title").value;
  const blob = new Blob([application.markdown || ""], { type: "text/markdown;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${makeSafeTitle(title)}.md`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
