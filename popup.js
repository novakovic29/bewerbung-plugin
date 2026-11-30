// Format file size for display
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Get file type description
function getFileTypeDescription(type) {
  if (!type) return 'Unbekannt';
  const typeMap = {
    'image/jpeg': 'JPEG',
    'image/png': 'PNG',
    'image/gif': 'GIF',
    'application/pdf': 'PDF',
    'text/plain': 'Text',
    'text/html': 'HTML',
    'application/json': 'JSON',
    'application/zip': 'ZIP',
    'application/msword': 'Word',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word',
    'application/vnd.ms-excel': 'Excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel',
    'application/vnd.ms-powerpoint': 'PowerPoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PowerPoint'
  };
  
  return typeMap[type] || type.split('/')[1]?.toUpperCase() || 'Unbekannt';
}

// Handle file selection
document.getElementById("additionalFiles").addEventListener("change", function(event) {
  const files = event.target.files;
  const fileList = document.getElementById("fileList");
  
  // Keep the header and remove only the file items
  const header = fileList.querySelector('.file-header');
  fileList.innerHTML = '';
  fileList.appendChild(header);
  
  if (files.length > 0) {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileItem = document.createElement("div");
      fileItem.className = "file-item";
      
      const fileName = document.createElement("div");
      fileName.className = "file-name";
      fileName.textContent = file.name;
      
      const fileSize = document.createElement("div");
      fileSize.className = "file-size";
      fileSize.textContent = formatFileSize(file.size);
      
      const fileType = document.createElement("div");
      fileType.className = "file-type";
      fileType.textContent = getFileTypeDescription(file.type);
      
      fileItem.appendChild(fileName);
      fileItem.appendChild(fileSize);
      fileItem.appendChild(fileType);
      
      fileList.appendChild(fileItem);
    }
  } else {
    // Show a message when no files are selected
    const emptyMessage = document.createElement("div");
    emptyMessage.textContent = "Keine Dateien ausgewählt";
    emptyMessage.style.fontStyle = "italic";
    emptyMessage.style.color = "#999";
    emptyMessage.style.padding = "5px";
    fileList.appendChild(emptyMessage);
  }
  
  // Ensure the popup stays focused after file selection
  setTimeout(() => {
    window.focus();
  }, 100);
});

// Handle close button
document.getElementById("closeButton").addEventListener("click", function() {
  window.close();
});

// Handle reset button
document.getElementById("resetButton").addEventListener("click", function() {
  // Reset file input
  document.getElementById("additionalFiles").value = "";
  
  // Clear file list
  const fileList = document.getElementById("fileList");
  const header = fileList.querySelector('.file-header');
  fileList.innerHTML = '';
  fileList.appendChild(header);
  
  // Add empty message
  const emptyMessage = document.createElement("div");
  emptyMessage.textContent = "Keine Dateien ausgewählt";
  emptyMessage.style.fontStyle = "italic";
  emptyMessage.style.color = "#999";
  emptyMessage.style.padding = "5px";
  fileList.appendChild(emptyMessage);
  
  // Clear status
  document.getElementById("status").textContent = "";
});

document.getElementById("saveHtml").addEventListener("click", async () => {
  const button = document.getElementById("saveHtml");
  const status = document.getElementById("status");
  const fileInput = document.getElementById("additionalFiles");
  button.disabled = true;
  status.className = "";
  status.textContent = "Speichern …";

  try {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tabs.length || typeof tabs[0].id !== "number") {
      throw new Error("Kein aktiver Tab gefunden.");
    }
    
    // Get additional files
    const files = fileInput.files;
    const fileData = [];
    if (files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const reader = new FileReader();
        const fileContent = await new Promise((resolve, reject) => {
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsArrayBuffer(file);
        });
        fileData.push({
          name: file.name,
          type: file.type,
          size: file.size,
          content: Array.from(new Uint8Array(fileContent))
        });
      }
    }
    
    const response = await browser.runtime.sendMessage({ 
      action: "savePage", 
      tabId: tabs[0].id,
      additionalFiles: fileData
    });
    if (response && response.success) {
      status.className = "success";
      status.textContent = `✔ Gespeichert: ${response.filename}`;
    } else {
      throw new Error(response && response.error ? response.error : "Speichern fehlgeschlagen.");
    }
  } catch (error) {
    status.className = "error";
    status.textContent = `Fehler: ${error && error.message ? error.message : String(error)}`;
  } finally {
    button.disabled = false;
  }
});

document.getElementById("saveMarkdown").addEventListener("click", async () => {
  const button = document.getElementById("saveMarkdown");
  const status = document.getElementById("status");
  const fileInput = document.getElementById("additionalFiles");
  button.disabled = true;
  status.className = "";
  status.textContent = "Speichern als Markdown …";

  try {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tabs.length || typeof tabs[0].id !== "number") {
      throw new Error("Kein aktiver Tab gefunden.");
    }
    
    // Get additional files
    const files = fileInput.files;
    const fileData = [];
    if (files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const reader = new FileReader();
        const fileContent = await new Promise((resolve, reject) => {
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsArrayBuffer(file);
        });
        fileData.push({
          name: file.name,
          type: file.type,
          size: file.size,
          content: Array.from(new Uint8Array(fileContent))
        });
      }
    }
    
    const response = await browser.runtime.sendMessage({ 
      action: "saveMarkdown", 
      tabId: tabs[0].id,
      additionalFiles: fileData
    });
    if (response && response.success) {
      status.className = "success";
      status.textContent = `✔ Markdown gespeichert: ${response.filename}`;
    } else {
      throw new Error(response && response.error ? response.error : "Markdown-Speicherung fehlgeschlagen.");
    }
  } catch (error) {
    status.className = "error";
    status.textContent = `Fehler: ${error && error.message ? error.message : String(error)}`;
  } finally {
    button.disabled = false;
  }
});

document.getElementById("savePdf").addEventListener("click", async () => {
  const button = document.getElementById("savePdf");
  const status = document.getElementById("status");
  const fileInput = document.getElementById("additionalFiles");
  button.disabled = true;
  status.className = "";
  status.textContent = "Speichern als PDF …";

  try {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tabs.length || typeof tabs[0].id !== "number") {
      throw new Error("Kein aktiver Tab gefunden.");
    }
    
    // Get additional files
    const files = fileInput.files;
    const fileData = [];
    if (files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const reader = new FileReader();
        const fileContent = await new Promise((resolve, reject) => {
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsArrayBuffer(file);
        });
        fileData.push({
          name: file.name,
          type: file.type,
          size: file.size,
          content: Array.from(new Uint8Array(fileContent))
        });
      }
    }
    
    const response = await browser.runtime.sendMessage({ 
      action: "savePdf", 
      tabId: tabs[0].id,
      additionalFiles: fileData
    });
    if (response && response.success) {
      status.className = "success";
      status.textContent = `✔ PDF gespeichert: ${response.filename}`;
    } else {
      throw new Error(response && response.error ? response.error : "PDF-Speicherung fehlgeschlagen.");
    }
  } catch (error) {
    status.className = "error";
    status.textContent = `Fehler: ${error && error.message ? error.message : String(error)}`;
  } finally {
    button.disabled = false;
  }
});
