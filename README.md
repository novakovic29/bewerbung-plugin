# Bewerbungs-Plugin – Webseite speichern

Browser-Erweiterung für **Chrome** und **Firefox**: Sie speichert die gerade geöffnete Webseite (z. B. eine Stellenanzeige) als **HTML**, **Markdown** oder **PDF**. Auf Wunsch packt sie eigene Dateien (z. B. Lebenslauf und Zeugnisse) mit dazu, dann als **ZIP**.

## Funktionen

- **Als HTML speichern**: die komplette Seite, inklusive lesbarer iframes
- **Als Markdown speichern**: der Hauptinhalt als gut lesbarer Text, mit Überschriften, Listen, Links, Tabellen, Bildern und Codeblöcken
- **Als PDF speichern**
  - Firefox: eigener PDF-Speicherdialog
  - Chrome: Druckdialog, dort „Als PDF speichern“ wählen
- **Zusätzliche Dateien**: per Drag & Drop oder Klick auswählen, einzeln entfernen oder alle zurücksetzen
  - Bei HTML und Markdown entsteht ein ZIP mit der Seite und allen Dateien.
  - Bei PDF werden die Dateien einzeln heruntergeladen, weil die Erweiterung den PDF-Inhalt nicht selbst erhält.

Die Dateinamen enthalten den Seitentitel und einen Zeitstempel, z. B. `webseite_Junior_Entwickler_2026-11-30T14-05-09.md`.

## Installation (Entwicklung)

### Chrome / Edge
1. `chrome://extensions` (bzw. `edge://extensions`) öffnen
2. **Entwicklermodus** einschalten
3. **Entpackte Erweiterung laden** und den Projektordner auswählen

Der Hinweis „Unrecognized manifest key 'browser_specific_settings'“ ist harmlos. Dieser Eintrag ist nur für Firefox gedacht.

### Firefox (ab Version 109)
1. `about:debugging#/runtime/this-firefox` öffnen
2. **Temporäres Add-on laden** und die Datei `manifest.json` auswählen

Temporäre Add-ons werden beim Schließen von Firefox entfernt.

### Mit npm (optional)
Voraussetzung ist [Node.js](https://nodejs.org/). Einmalig `npm install` ausführen, danach:

| Befehl | Was passiert |
|---|---|
| `npm run start:firefox` | Startet Firefox mit geladener Erweiterung, lädt bei Änderungen automatisch neu |
| `npm run start:chrome` | Dasselbe für Chrome |

Beide Befehle starten den Browser mit einem leeren Test-Profil und öffnen eine Testseite. Die Erweiterung findest du oben rechts über das Puzzle-Symbol, mit der Stecknadel heftest du sie an.
| `npm run lint` | Prüft Manifest und Code auf Fehler |
| `npm run build` | Erstellt das Paket für die Stores in `dist/` |

## Projektstruktur

Die Dateien sind danach geordnet, **wo** der Code läuft:

```
manifest.json         Beschreibung der Erweiterung (Manifest V3, Chrome + Firefox)
popup/                Das Fenster, das sich beim Klick auf das Symbol öffnet
  popup.html            Aufbau des Fensters
  popup.css             Aussehen
  popup.js              Einstieg: verbindet Buttons mit den Funktionen
  file-list.js          Zusatzdateien: Auswahl, Drag & Drop, Liste, Entfernen
  save.js               Die drei Speicherarten (HTML, Markdown, PDF)
  downloads.js          Downloads und ZIP-Erstellung
  tab.js                Aktiven Tab finden, Code im Tab ausführen
  filenames.js          Dateinamen aus Titel und Zeitstempel
  api.js                Browser-Weiche (browser / chrome)
content/              Läuft im Tab der Webseite
  page-extract.js       Liest die Seite aus und erzeugt HTML bzw. Markdown
lib/                  Fremder Code, nicht verändern
  jszip.min.js          JSZip 3.10.1 (https://stuk.github.io/jszip/)
icons/                Symbol in 48 und 128 px
```

## Funktionsweise

```
Klick auf Button (popup.js)
  └─▶ aktiven Tab ermitteln (tab.js)
  └─▶ content/page-extract.js in den Tab laden und extractPageInTab(format) aufrufen
        └─▶ liefert { title, content } als HTML oder Markdown
  └─▶ ohne Zusatzdateien: Datei herunterladen (downloads.js)
      mit Zusatzdateien:  ZIP bauen (JSZip) und herunterladen
                          (schlägt das ZIP fehl, wird alles einzeln heruntergeladen)
```

- **Kein Hintergrundskript:** Die ganze Arbeit passiert im Fenster selbst. Das funktioniert in beiden Browsern gleich.
- **ES-Module:** Die Dateien in `popup/` nutzen `import`/`export`. `jszip.min.js` wird vorher als normales Skript geladen und stellt `JSZip` global bereit.
- **Browser-Weiche:** `api.js` exportiert `globalThis.browser ?? globalThis.chrome`, damit derselbe Code in Firefox und Chrome läuft.
- **Tab-Skript:** `content/page-extract.js` läuft im Tab, nicht im Fenster. Es darf daher nichts aus `popup/` verwenden. Oben in der Datei steht `var` statt `const`, weil sie bei jedem Klick erneut in den Tab geladen wird.
- **Code-Stil:** Jede Funktion hat höchstens 14 Zeilen. Jede Datei in `popup/` hat genau eine Aufgabe.

### Berechtigungen

| Berechtigung | Wofür |
|---|---|
| `activeTab` | Zugriff auf den aktuellen Tab, nur nach Klick auf das Symbol |
| `scripting` | Code im Tab ausführen, um die Seite auszulesen |
| `downloads` | Dateien herunterladen |

## Bekannte Einschränkungen

- Browser-eigene Seiten (`chrome://…`, `about:…`) und die Web-Stores können nicht gelesen werden.
- Inhalte aus iframes fremder Webseiten sind aus Sicherheitsgründen nicht zugänglich. Sie werden im Ergebnis nur als Hinweis vermerkt.
- PDF und Zusatzdateien können nicht in ein gemeinsames ZIP gepackt werden.
- Der PDF-Dialog schließt das Erweiterungsfenster. Die Erfolgsmeldung ist danach nicht mehr sichtbar.
- `npm run lint` meldet eine Warnung `DANGEROUS_EVAL` in `lib/jszip.min.js`. Sie stammt aus der Bibliothek selbst und ist bekannt.

## Veröffentlichung

1. `npm run build`: Das Paket landet in `dist/`. Dieselbe ZIP-Datei passt für alle Stores.
2. Hochladen:
   - **Chrome Web Store:** einmalige Entwicklergebühr (5 $), Prüfung durch Google; Veröffentlichung auch „nicht gelistet“ möglich
   - **Firefox Add-ons (addons.mozilla.org):** kostenlos, Signierung durch Mozilla
   - **Edge Add-ons:** kostenlos

Vor der ersten Veröffentlichung:
- Die Platzhalter-ID `bewerbung-plugin@example.com` in `manifest.json` durch eine eigene ersetzen
- Eine Datenschutzerklärung erstellen (verlangen beide Stores)
- Die Versionsnummer in `manifest.json` bei jedem Update erhöhen

## Geplant

Anbindung an eine KI, die zum Beispiel Bewerbungsunterlagen zur gespeicherten Stellenanzeige erstellt. Grundsatz dafür:

- Der API-Schlüssel der KI kommt **nie** in die Erweiterung. Jeder kann den Code einer Erweiterung lesen.
- Die Anfragen laufen über einen eigenen Server: Erweiterung → eigener Server (Login, API-Schlüssel) → KI.
- Bewerbungsunterlagen sind personenbezogene Daten. Deshalb sind Einwilligung, Datenschutzerklärung und ein DSGVO-konformer Vertrag mit dem KI-Anbieter nötig. Sobald Daten gesendet werden, muss außerdem `data_collection_permissions` in `manifest.json` angepasst werden.
