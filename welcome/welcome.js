// Zeigt das tatsächlich eingestellte Tastenkürzel an
// (der Nutzer kann es ändern, oder es ist wegen eines Konflikts nicht belegt).
const api = globalThis.browser ?? globalThis.chrome;

async function showShortcut() {
  const commands = await api.commands.getAll();
  const command = commands.find((c) => c.name === "_execute_action");
  const shortcut = document.getElementById("shortcut");
  if (command && command.shortcut) {
    shortcut.textContent = command.shortcut;
  } else {
    shortcut.replaceWith("das Tastenkürzel (in den Erweiterungs-Einstellungen festlegbar)");
  }
}

showShortcut();
