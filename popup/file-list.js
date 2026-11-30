// Liste der Zusatzdateien: auswählen, per Drag & Drop hinzufügen, anzeigen, entfernen.

const FILE_TYPE_NAMES = {
  "image/jpeg": "JPEG",
  "image/png": "PNG",
  "image/gif": "GIF",
  "application/pdf": "PDF",
  "text/plain": "Text",
  "text/html": "HTML",
  "application/json": "JSON",
  "application/zip": "ZIP",
  "application/msword": "Word",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "Word",
  "application/vnd.ms-excel": "Excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "Excel",
  "application/vnd.ms-powerpoint": "PowerPoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "PowerPoint"
};

const fileInput = document.getElementById("additionalFiles");
const dropArea = document.getElementById("fileDropArea");
const fileList = document.getElementById("fileList");

let selectedFiles = [];

// ---------- Öffentlich ----------

export function getSelectedFiles() {
  return selectedFiles;
}

export function resetFiles() {
  fileInput.value = "";
  selectedFiles = [];
  updateFileList();
}

export function setupFileSelection() {
  dropArea.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => {
    addFiles(fileInput.files);
    fileInput.value = ""; // damit dieselbe Datei erneut gewählt werden kann
  });
  setupDragAndDrop();
}

// ---------- Anzeige ----------

function formatFileSize(bytes) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

function getFileTypeDescription(type) {
  if (!type) return "Unbekannt";
  return FILE_TYPE_NAMES[type] || type.split("/")[1]?.toUpperCase() || "Unbekannt";
}

function createCell(className, text) {
  const cell = document.createElement("div");
  cell.className = className;
  cell.textContent = text;
  return cell;
}

// Kopfzeile behalten, Rest neu aufbauen.
function updateFileList() {
  fileList.replaceChildren(fileList.querySelector(".file-header"));
  if (selectedFiles.length === 0) {
    fileList.appendChild(createCell("file-list-empty", "Keine Dateien ausgewählt"));
    return;
  }
  selectedFiles.forEach((file, index) => fileList.appendChild(createFileItem(file, index)));
}

function createFileItem(file, index) {
  const item = document.createElement("div");
  item.className = "file-item";
  item.append(
    createCell("file-name", file.name),
    createCell("file-size", formatFileSize(file.size)),
    createCell("file-type", getFileTypeDescription(file.type)),
    createRemoveButton(index)
  );
  return item;
}

function createRemoveButton(index) {
  const button = document.createElement("span");
  button.className = "remove-file";
  button.textContent = "×";
  button.addEventListener("click", () => removeFile(index));
  return button;
}

// ---------- Ändern ----------

function addFiles(files) {
  selectedFiles.push(...files);
  updateFileList();
}

function removeFile(index) {
  selectedFiles.splice(index, 1);
  updateFileList();
}

// ---------- Drag & Drop ----------

function preventDefaults(event) {
  event.preventDefault();
  event.stopPropagation();
}

function setupDragAndDrop() {
  ["dragenter", "dragover", "dragleave", "drop"].forEach((name) => {
    dropArea.addEventListener(name, preventDefaults);
    document.body.addEventListener(name, preventDefaults);
  });
  ["dragenter", "dragover"].forEach((name) =>
    dropArea.addEventListener(name, () => dropArea.classList.add("dragover")));
  ["dragleave", "drop"].forEach((name) =>
    dropArea.addEventListener(name, () => dropArea.classList.remove("dragover")));
  dropArea.addEventListener("drop", (event) => addFiles(event.dataTransfer.files));
}
