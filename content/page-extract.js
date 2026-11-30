// Diese Datei wird NICHT im Fenster geladen, sondern per scripting.executeScript
// in den geöffneten Tab eingefügt. Danach ruft popup/tab.js extractPageInTab(format) auf.
//
// "var" statt "const": Die Datei kann mehrmals in denselben Tab eingefügt werden,
// "const" würde dann den Fehler "already declared" auslösen.

var SKIP_TAGS = new Set([
  "script", "style", "noscript", "template", "svg", "canvas", "iframe",
  "head", "button", "input", "select", "textarea", "option"
]);

var BLOCK_TAGS = new Set([
  "div", "section", "article", "main", "header", "footer", "nav", "aside",
  "figure", "figcaption", "address", "details", "summary", "dl", "dt", "dd", "form"
]);

var CONTENT_SELECTORS = ["main", "article", ".content", "#content", ".post", ".entry"];

var MARKDOWN_HANDLERS = {
  h1: heading, h2: heading, h3: heading, h4: heading, h5: heading, h6: heading,
  p: paragraph,
  br: () => "\n",
  hr: () => "\n\n---\n\n",
  strong: (node, depth) => wrapInline(node, depth, "**"),
  b: (node, depth) => wrapInline(node, depth, "**"),
  em: (node, depth) => wrapInline(node, depth, "*"),
  i: (node, depth) => wrapInline(node, depth, "*"),
  code: (node) => `\`${node.textContent}\``,
  pre: codeBlock,
  a: link,
  img: image,
  ul: list,
  ol: list,
  blockquote: blockquote,
  table: table
};

// ---------- Einstieg ----------

// format = "html" → komplettes HTML, format = "markdown" → Hauptinhalt als Markdown
function extractPageInTab(format) {
  const frames = readFrames();
  const content = format === "html" ? buildHtml(frames) : buildMarkdown(frames);
  return { title: document.title, content };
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
  const root = CONTENT_SELECTORS.map((s) => document.querySelector(s)).find(Boolean) || document.body;
  const title = document.title ? `# ${document.title}\n\n` : "";
  const body = root ? convert(root, 0) : "";
  return tidyMarkdown(title + body + frames.map(frameToMarkdown).join(""));
}

function frameToMarkdown(frame) {
  const body = frame.doc && frame.doc.body
    ? convert(frame.doc.body, 0)
    : "_Inhalt nicht zugänglich (fremde Seite)_";
  return `\n\n---\n**IFrame Content** (Source: ${frame.src})\n\n${body}`;
}

// Wandelt einen Knoten (und alles darin) in Markdown um.
function convert(node, depth) {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent.replace(/\s+/g, " ");
  if (node.nodeType !== Node.ELEMENT_NODE || SKIP_TAGS.has(node.localName)) return "";
  const handler = MARKDOWN_HANDLERS[node.localName];
  if (handler) return handler(node, depth);
  const inner = convertChildren(node, depth);
  return BLOCK_TAGS.has(node.localName) ? `\n${inner}\n` : inner;
}

function convertChildren(node, depth) {
  return Array.from(node.childNodes).map((child) => convert(child, depth)).join("");
}

// **fett** / *kursiv* – Leerzeichen am Rand bleiben außerhalb der Sternchen.
function wrapInline(node, depth, marker) {
  const raw = convertChildren(node, depth);
  const text = raw.trim();
  if (!text) return raw;
  const lead = /^\s/.test(raw) ? " " : "";
  const trail = /\s$/.test(raw) ? " " : "";
  return `${lead}${marker}${text}${marker}${trail}`;
}

function heading(node, depth) {
  const text = convertChildren(node, depth).trim();
  return text ? `\n\n${"#".repeat(Number(node.localName[1]))} ${text}\n\n` : "";
}

function paragraph(node, depth) {
  return `\n\n${convertChildren(node, depth).trim()}\n\n`;
}

function codeBlock(node) {
  return `\n\n\`\`\`\n${node.textContent.replace(/\n$/, "")}\n\`\`\`\n\n`;
}

function link(node, depth) {
  const text = convertChildren(node, depth).trim();
  const href = node.getAttribute("href") ? node.href : "";
  if (text && href && !href.startsWith("javascript:")) return `[${text}](${href})`;
  return text;
}

function image(node) {
  return node.src ? `![${node.alt || ""}](${node.src})` : "";
}

function list(node, depth) {
  const items = Array.from(node.children).filter((child) => child.localName === "li");
  const lines = items.map((li, i) => listItem(li, i, node.localName, depth));
  return `\n${lines.join("\n")}\n`;
}

function listItem(li, index, listTag, depth) {
  const prefix = listTag === "ol" ? `${index + 1}. ` : "- ";
  const text = convertChildren(li, depth + 1).replace(/\n{2,}/g, "\n").trim();
  return `${"  ".repeat(depth)}${prefix}${text}`;
}

function blockquote(node, depth) {
  const text = convertChildren(node, depth).trim();
  return `\n\n${text.split("\n").map((line) => "> " + line).join("\n")}\n\n`;
}

function table(node, depth) {
  const rows = Array.from(node.querySelectorAll("tr"))
    .map((tr) => tableRow(tr, depth))
    .filter((cells) => cells.length);
  if (!rows.length) return "";
  const lines = rows.map((cells) => `| ${cells.join(" | ")} |`);
  lines.splice(1, 0, `|${" --- |".repeat(rows[0].length)}`);
  return `\n\n${lines.join("\n")}\n\n`;
}

function tableRow(tr, depth) {
  return Array.from(tr.children)
    .filter((cell) => cell.localName === "td" || cell.localName === "th")
    .map((cell) => tableCell(cell, depth));
}

function tableCell(cell, depth) {
  return convertChildren(cell, depth).replace(/\s+/g, " ").replace(/\|/g, "\\|").trim();
}

// ---------- Aufräumen ----------

// Leerzeichen/Leerzeilen aufräumen – Codeblöcke (ungerade Teile) bleiben unverändert.
function tidyMarkdown(markdown) {
  return markdown
    .split(/(\n```\n[\s\S]*?\n```\n)/)
    .map((part, i) => (i % 2 === 1 ? part : tidySegment(part)))
    .join("")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function tidySegment(text) {
  return text.split("\n").map(tidyLine).join("\n");
}

// Listenzeilen behalten ihre Einrückung, alle anderen Zeilen werden getrimmt.
function tidyLine(line) {
  return /^\s*(- |\d+\. )/.test(line) ? line.trimEnd() : line.trim();
}
