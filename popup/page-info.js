// Zeigt oben im Fenster, welche Seite gespeichert wird – oder warum das nicht geht.
import { api } from "../shared/api.js";

// Seiten, auf denen Browser keinen Erweiterungs-Code zulassen.
const BLOCKED_HOSTS = ["chromewebstore.google.com", "chrome.google.com", "addons.mozilla.org", "microsoftedge.microsoft.com"];

const pageInfo = document.getElementById("pageInfo");

// Gibt zurück, ob die Seite gelesen werden kann.
export function showPageInfo(tab) {
  const readable = isReadableUrl(tab.url);
  pageInfo.replaceChildren(createLine("page-title", tab.title || "Unbenannte Seite"));
  if (readable) {
    pageInfo.append(createLine("page-host", getHost(tab.url)));
  } else {
    pageInfo.append(createLine("page-warning", getBlockedMessage(tab.url)));
  }
  pageInfo.classList.toggle("blocked", !readable);
  return readable;
}

function getBlockedMessage(url) {
  if (url && url.startsWith(api.runtime.getURL(""))) {
    return "Das ist eine Seite dieser Erweiterung. Wechsle zum Tab mit der Webseite, die du speichern möchtest.";
  }
  return "Diese Seite kann nicht gespeichert werden. Wechsle zu einem Tab mit einer normalen Webseite, z. B. einer Stellenanzeige.";
}

function isReadableUrl(url) {
  if (!url) return true; // URL unbekannt → beim Speichern zeigt sich, ob es klappt
  try {
    const { protocol, hostname } = new URL(url);
    return ["http:", "https:", "file:"].includes(protocol) && !BLOCKED_HOSTS.includes(hostname);
  } catch (error) {
    return false;
  }
}

function getHost(url) {
  if (!url) return "";
  const { protocol, hostname } = new URL(url);
  return protocol === "file:" ? "Lokale Datei" : hostname.replace(/^www\./, "");
}

function createLine(className, text) {
  const line = document.createElement("div");
  line.className = className;
  line.textContent = text;
  return line;
}
