// Diese Datei wird NICHT im Fenster geladen, sondern per scripting.executeScript
// in den geöffneten Tab eingefügt. Danach ruft popup/tab.js extractPageInTab(format) auf.
//
// Vorher lädt tab.js die Bibliotheken aus lib/ in den Tab:
//   Readability (lib/readability.js)  → findet den Hauptinhalt, wie die Leseansicht in Firefox
//   TurndownService (lib/turndown.js) → wandelt HTML in Markdown um
//   turndownPluginGfm (lib/turndown-plugin-gfm.js) → Tabellen und Durchgestrichenes
//
// "var" statt "const": Die Datei kann mehrmals in denselben Tab eingefügt werden,
// "const" würde dann den Fehler "already declared" auslösen.

// Wird nur gebraucht, wenn Readability keinen Hauptinhalt findet und die ganze Seite umgewandelt wird.
var REMOVE_TAGS = [
  "script", "style", "noscript", "template", "iframe", "canvas",
  "button", "input", "select", "textarea", "nav"
];

// ---------- Einstieg ----------

// format = "html" → komplettes HTML
// format = "markdown" → Hauptinhalt als Markdown, dazu Stellendaten (job), falls die Seite welche hat
function extractPageInTab(format) {
  const frames = readFrames();
  if (format === "html") return { title: document.title, content: buildHtml(frames) };
  return { title: document.title, content: buildMarkdown(frames), job: readJobPosting() };
}

function readFrames() {
  return Array.from(document.querySelectorAll("iframe")).map((iframe, index) => ({
    index,
    src: iframe.src || "",
    doc: readFrameDocument(iframe)
  }));
}

// Klappt nur bei iframes derselben Seite, sonst null.
function readFrameDocument(iframe) {
  try {
    return iframe.contentDocument;
  } catch (e) {
    return null;
  }
}

// ---------- HTML ----------

function buildHtml(frames) {
  return document.documentElement.outerHTML + frames.map(frameToHtml).join("");
}

function frameToHtml(frame) {
  const content = frame.doc && frame.doc.documentElement
    ? frame.doc.documentElement.outerHTML
    : "<!-- Cross-origin iframe content not accessible -->";
  return `<!-- IFRAME_CONTENT_START_${frame.index} -->
<!-- Source: ${frame.src} -->
${content}
<!-- IFRAME_CONTENT_END_${frame.index} -->`;
}

// ---------- Markdown ----------

function buildMarkdown(frames) {
  const turndown = createTurndown();
  const article = readArticle();
  const title = (article && article.title) || document.title;
  const body = turndown.turndown(article ? article.content : document.body);
  const parts = [markdownHeader(title), body, ...frames.map((frame) => frameToMarkdown(frame, turndown))];
  return parts.filter(Boolean).join("\n\n").trim() + "\n";
}

// Readability verändert das Dokument, das es liest – deshalb bekommt es eine Kopie.
// Gibt null zurück, wenn kein Hauptinhalt erkannt wird.
function readArticle() {
  try {
    const article = new Readability(document.cloneNode(true)).parse();
    return article && article.content ? article : null;
  } catch (error) {
    console.warn("Readability failed, converting the whole page:", error);
    return null;
  }
}

function createTurndown() {
  const turndown = new TurndownService({
    headingStyle: "atx",        // # Überschrift
    codeBlockStyle: "fenced",   // ``` Codeblöcke ```
    bulletListMarker: "-",
    emDelimiter: "*"
  });
  turndown.use(turndownPluginGfm.gfm);
  turndown.remove(REMOVE_TAGS);
  return turndown;
}

// Titel und Quelle oben in der Datei – so sieht man später, woher die Anzeige stammt.
function markdownHeader(title) {
  const heading = title ? `# ${title.trim()}\n\n` : "";
  return `${heading}Quelle: <${location.href}>`;
}

function frameToMarkdown(frame, turndown) {
  const body = frame.doc && frame.doc.body
    ? turndown.turndown(frame.doc.body)
    : "_Inhalt nicht zugänglich (fremde Seite)_";
  return `---\n\n**IFrame Content** (Source: ${frame.src})\n\n${body}`;
}

// ---------- Stellendaten ----------

// Viele Jobportale beschreiben die Stelle zusätzlich maschinenlesbar im Format schema.org/JobPosting,
// versteckt in <script type="application/ld+json">. Gibt null zurück, wenn es das nicht gibt.
function readJobPosting() {
  const posting = readJsonLd().flatMap(flattenJsonLd).find(isJobPosting);
  if (!posting) return null;
  const organization = posting.hiringOrganization;
  return {
    title: cleanText(posting.title),
    company: cleanText(typeof organization === "string" ? organization : organization && organization.name),
    location: readJobLocation(posting.jobLocation),
    datePosted: cleanText(posting.datePosted),
    validThrough: cleanText(posting.validThrough)
  };
}

function readJsonLd() {
  return Array.from(document.querySelectorAll('script[type="application/ld+json"]'))
    .map(parseJson)
    .filter(Boolean);
}

function parseJson(script) {
  try {
    return JSON.parse(script.textContent);
  } catch (error) {
    return null;
  }
}

// Die Daten können eine Liste sein oder in "@graph" stecken – alles zu einer flachen Liste machen.
function flattenJsonLd(data) {
  if (Array.isArray(data)) return data.flatMap(flattenJsonLd);
  if (!data || typeof data !== "object") return [];
  return Array.isArray(data["@graph"]) ? [data, ...data["@graph"].flatMap(flattenJsonLd)] : [data];
}

function isJobPosting(item) {
  const type = item["@type"];
  return Array.isArray(type) ? type.includes("JobPosting") : type === "JobPosting";
}

// Bei mehreren Arbeitsorten werden alle Orte genannt, z. B. "Berlin, Hamburg".
function readJobLocation(jobLocation) {
  const places = Array.isArray(jobLocation) ? jobLocation : [jobLocation];
  const towns = places.map((place) => {
    const address = place && place.address;
    return cleanText(typeof address === "string" ? address : address && address.addressLocality);
  });
  return [...new Set(towns.filter(Boolean))].join(", ");
}

// Texte können HTML-Zeichen wie &amp; enthalten. DOMParser wandelt sie um, ohne etwas auszuführen.
function cleanText(value) {
  if (typeof value !== "string") return "";
  const text = new DOMParser().parseFromString(value, "text/html").documentElement.textContent;
  return text.replace(/\s+/g, " ").trim();
}
