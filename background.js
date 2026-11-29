function makeTimestamp(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
}

async function savePageAsTempFile(tabId) {
  const results = await browser.tabs.executeScript(tabId, {
    code: "document.documentElement ? document.documentElement.outerHTML : ''"
  });
  const html = results && results.length ? results[0] : "";
  if (!html) {
    throw new Error("Der Inhalt der Webseite konnte nicht gelesen werden.");
  }

  const tab = await browser.tabs.get(tabId);
  let safeTitle = String((tab && tab.title) || "webseite")
    .replace(/[\\/:*?\"<>|\u0000-\u001f]/g, "_")
    .replace(/[. ]+$/g, "")
    .trim();
  if (!safeTitle || /^_+$/.test(safeTitle)) safeTitle = "webseite";

  const filename = `tmp_webseite_${safeTitle}_${makeTimestamp(new Date())}.html`;
  const blob = new Blob([html], { type: "text/html" });
  const objectUrl = URL.createObjectURL(blob);
  try {
    await browser.downloads.download({
      url: objectUrl,
      filename,
      saveAs: false,
      conflictAction: "uniquify"
    });
  } finally {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
  }
  return filename;
}

async function savePageAsPdf(tabId) {
  const tab = await browser.tabs.get(tabId);
  let safeTitle = String((tab && tab.title) || "webseite")
    .replace(/[\\/:*?\"<>|\u0000-\u001f]/g, "_")
    .replace(/[. ]+$/g, "")
    .trim();
  if (!safeTitle || /^_+$/.test(safeTitle)) safeTitle = "webseite";

  const filename = `webseite_${safeTitle}_${makeTimestamp(new Date())}.pdf`;
  
  // Use the browser's print to PDF functionality
  try {
    const status = await browser.tabs.saveAsPDF({
      toFileName: filename,
      silentMode: true
    });
    
    // Check the status returned by the saveAsPDF API
    if (status === "saved" || status === "replaced") {
      return filename;
    } else if (status === "canceled") {
      throw new Error("PDF-Speicherung wurde vom Benutzer abgebrochen.");
    } else {
      throw new Error("PDF-Speicherung fehlgeschlagen mit Status: " + status);
    }
  } catch (error) {
    // Handle case where the API itself throws an error
    throw new Error("PDF-Speicherung wird von diesem Browser nicht unterstützt oder ist fehlgeschlagen: " + (error.message || String(error)));
  }
}

browser.runtime.onMessage.addListener((message) => {
  if (!message || !message.action) return undefined;
  
  if (message.action === "savePage") {
    return savePageAsTempFile(message.tabId)
      .then((filename) => ({ success: true, filename }))
      .catch((error) => ({
        success: false,
        error: error && error.message ? error.message : String(error)
      }));
  } else if (message.action === "savePdf") {
    return savePageAsPdf(message.tabId)
      .then((filename) => ({ success: true, filename }))
      .catch((error) => ({
        success: false,
        error: error && error.message ? error.message : String(error)
      }));
  }
});
