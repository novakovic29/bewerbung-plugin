document.getElementById("saveHtml").addEventListener("click", async () => {
  const button = document.getElementById("saveHtml");
  const status = document.getElementById("status");
  button.disabled = true;
  status.className = "";
  status.textContent = "Speichern …";

  try {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tabs.length || typeof tabs[0].id !== "number") {
      throw new Error("Kein aktiver Tab gefunden.");
    }
    const response = await browser.runtime.sendMessage({ action: "savePage", tabId: tabs[0].id });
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
  button.disabled = true;
  status.className = "";
  status.textContent = "Speichern als Markdown …";

  try {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tabs.length || typeof tabs[0].id !== "number") {
      throw new Error("Kein aktiver Tab gefunden.");
    }
    const response = await browser.runtime.sendMessage({ action: "saveMarkdown", tabId: tabs[0].id });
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
  button.disabled = true;
  status.className = "";
  status.textContent = "Speichern als PDF …";

  try {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tabs.length || typeof tabs[0].id !== "number") {
      throw new Error("Kein aktiver Tab gefunden.");
    }
    const response = await browser.runtime.sendMessage({ action: "savePdf", tabId: tabs[0].id });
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
