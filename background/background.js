// Hintergrundskript: öffnet nach der Installation einmalig die Willkommensseite.
// Chrome lädt diese Datei als Service Worker, Firefox als Hintergrundskript.
const api = globalThis.browser ?? globalThis.chrome;

function handleInstalled(details) {
  if (details.reason !== "install") return; // nicht bei Updates
  api.tabs.create({ url: api.runtime.getURL("welcome/welcome.html") });
}

api.runtime.onInstalled.addListener(handleInstalled);
