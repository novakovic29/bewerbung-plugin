// Einstieg der Übersichtsseite "Meine Bewerbungen": Liste anzeigen, filtern, zählen.
import { api } from "../shared/api.js";
import { STATUSES, statusLabel, loadApplications, isApplicationKey } from "../shared/applications.js";
import { createCard } from "./card.js";

const list = document.getElementById("list");
const empty = document.getElementById("empty");
const summary = document.getElementById("summary");
const statusFilter = document.getElementById("statusFilter");

async function render() {
  const applications = await loadApplications();
  const visible = statusFilter.value
    ? applications.filter((application) => application.status === statusFilter.value)
    : applications;
  showSummary(applications);
  list.replaceChildren(...visible.map((application) => createCard(application, render)));
  if (applications.length && !visible.length) list.append(createFilterHint());
  empty.hidden = applications.length > 0;
}

// z. B. "5 Bewerbungen · 2 Gemerkt · 3 Beworben"
function showSummary(applications) {
  const total = applications.length === 1 ? "1 Bewerbung" : `${applications.length} Bewerbungen`;
  const counts = STATUSES
    .map((status) => ({ label: status.label, count: applications.filter((a) => a.status === status.id).length }))
    .filter((entry) => entry.count > 0)
    .map((entry) => `${entry.count} ${entry.label}`);
  summary.textContent = [total, ...counts].join(" · ");
}

function createFilterHint() {
  const hint = document.createElement("p");
  hint.className = "empty";
  hint.textContent = `Keine Bewerbungen mit dem Status „${statusLabel(statusFilter.value)}“.`;
  return hint;
}

// Neu gemerkt (im Fenster) oder gelöscht → Liste neu aufbauen.
// Bei bloßen Änderungen nicht, sonst verliert man beim Tippen den Cursor.
function handleStorageChange(changes, areaName) {
  if (areaName !== "local") return;
  const addedOrRemoved = Object.entries(changes)
    .some(([key, change]) => isApplicationKey(key) && (!change.oldValue || !change.newValue));
  if (addedOrRemoved) render();
}

function init() {
  STATUSES.forEach((status) => statusFilter.add(new Option(status.label, status.id)));
  statusFilter.addEventListener("change", render);
  api.storage.onChanged.addListener(handleStorageChange);
  render();
}

init();
