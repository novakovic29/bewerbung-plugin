document.getElementById("save").addEventListener("click", async () => {
  const button = document.getElementById("save");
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
