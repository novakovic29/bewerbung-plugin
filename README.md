# Bewerbungs-Plugin – Webseite speichern

Browser-Erweiterung für **Chrome** und **Firefox**: Sie merkt sich Stellenanzeigen in einer **Bewerbungsliste** mit Status und Notizen. Außerdem speichert sie die gerade geöffnete Webseite (z. B. eine Stellenanzeige) als **HTML**, **Markdown** oder **PDF**. Auf Wunsch packt sie eigene Dateien (z. B. Lebenslauf und Zeugnisse) mit dazu, dann als **ZIP**.

## Funktionen

- **Als Bewerbung merken**: übernimmt die Anzeige in die Bewerbungsliste, mit dem kompletten Anzeigentext als Markdown
  - Stellentitel, Firma, Ort und „gültig bis“ werden automatisch erkannt, wenn die Seite Stellendaten im Format [schema.org/JobPosting](https://schema.org/JobPosting) enthält (das tun viele Jobportale). Sonst wird der Seitentitel übernommen.
  - Dieselbe Anzeige wird nicht doppelt gemerkt.
- **Meine Bewerbungen** (Übersichtsseite): alle gemerkten Stellen, neueste zuerst
  - Status: Gemerkt → Beworben → Gespräch → Zusage / Absage, mit Datum der letzten Änderung
  - Titel, Firma, Ort und Notizen direkt bearbeiten, wird automatisch gespeichert
  - Nach Status filtern, Zähler oben
  - Gespeicherte Anzeige ansehen, als Markdown herunterladen, Original öffnen, löschen
  - **Sicherung**: alle Bewerbungen als JSON-Datei herunterladen und wieder einspielen (z. B. auf einem anderen Rechner oder nach einer Neuinstallation). Beim Einspielen wird nur ergänzt, vorhandene Bewerbungen bleiben unverändert.
- **Als HTML speichern**: die komplette Seite, inklusive lesbarer iframes
- **Als Markdown speichern**: nur der Hauptinhalt (ohne Menüs, Cookie-Banner, „Ähnliche Jobs“ usw.) als gut lesbarer Text, mit Überschriften, Listen, Links, Tabellen, Bildern und Codeblöcken. Oben stehen Titel und Quell-Adresse der Seite.
- **Als PDF speichern**
  - Firefox: eigener PDF-Speicherdialog
  - Chrome: Druckdialog, dort „Als PDF speichern“ wählen
- **Zusätzliche Dateien**: per Drag & Drop oder Klick auswählen, einzeln entfernen oder alle zurücksetzen
  - Bei HTML und Markdown entsteht ein ZIP mit der Seite und allen Dateien.
  - Bei PDF werden die Dateien einzeln heruntergeladen, weil die Erweiterung den PDF-Inhalt nicht selbst erhält.

Die Dateinamen enthalten den Seitentitel und einen Zeitstempel, z. B. `webseite_Junior_Entwickler_2026-11-30T14-05-09.md`.

### Bedienung
- **Willkommensseite:** öffnet sich einmalig nach der Installation (nicht bei Updates) und erklärt die Bedienung.
- **Seiten-Info:** Oben im Fenster stehen Titel und Domain der Seite, die gespeichert wird. Auf Seiten, die nicht gelesen werden können, erscheint ein Hinweis, und die Speicher-Buttons sind gesperrt.
- **Tastenkürzel:** `Alt+Shift+S` öffnet das Fenster. Ändern lässt es sich unter `chrome://extensions/shortcuts` bzw. in Firefox unter Add-ons → Zahnrad → „Tastenkombinationen verwalten“.

## Installation (Entwicklung)

### Chrome / Edge
1. `chrome://extensions` (bzw. `edge://extensions`) öffnen
2. **Entwicklermodus** einschalten
3. **Entpackte Erweiterung laden** und den Projektordner auswählen

Der Hinweis „Unrecognized manifest key 'browser_specific_settings'“ ist harmlos. Dieser Eintrag ist nur für Firefox gedacht.

### Firefox (ab Version 121)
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
  track.js              „Als Bewerbung merken“ und Übersicht öffnen
  file-list.js          Zusatzdateien: Auswahl, Drag & Drop, Liste, Entfernen
  save.js               Die drei Speicherarten (HTML, Markdown, PDF)
  downloads.js          Downloads und ZIP-Erstellung
  page-info.js          Zeigt an, welche Seite gespeichert wird
  tab.js                Aktiven Tab finden, Code im Tab ausführen
tracker/              Übersichtsseite „Meine Bewerbungen“
  tracker.html, tracker.css
  tracker.js            Einstieg: Liste anzeigen, filtern, zählen
  card.js               Eine Bewerbung als Karte: bearbeiten, Status, Anzeige, löschen
  backup.js             Sicherung herunterladen und einspielen (mit Prüfung jedes Eintrags)
  download.js           Text als Datei herunterladen
shared/               Wird von popup/ und tracker/ gemeinsam benutzt
  applications.js       Bewerbungen laden, anlegen, ändern, löschen (storage.local)
  filenames.js          Dateinamen aus Titel und Zeitstempel
  api.js                Browser-Weiche (browser / chrome)
content/              Läuft im Tab der Webseite
  page-extract.js       Liest die Seite aus und erzeugt HTML bzw. Markdown (mit den Bibliotheken aus lib/),
                        dazu die Stellendaten (JobPosting)
background/           Läuft unsichtbar im Hintergrund
  background.js         Öffnet nach der Installation die Willkommensseite
welcome/              Willkommensseite mit Anleitung
  welcome.html, welcome.css
  welcome.js            Zeigt das tatsächlich eingestellte Tastenkürzel an
lib/                  Fremder Code, nicht verändern
  jszip.min.js          JSZip 3.10.1 (https://stuk.github.io/jszip/)
  readability.js        Mozilla Readability 0.6.0, Apache-2.0: findet den Hauptinhalt (https://github.com/mozilla/readability)
  turndown.js           Turndown 7.2.5, MIT: HTML → Markdown (https://github.com/mixmark-io/turndown)
  turndown-plugin-gfm.js  turndown-plugin-gfm 1.0.2, MIT: Tabellen und Durchgestrichenes
icons/                Symbol in 48 und 128 px
```

## Funktionsweise

```
Klick auf Button (popup.js)
  └─▶ aktiven Tab ermitteln (tab.js)
  └─▶ lib/readability.js, lib/turndown*.js und content/page-extract.js in den Tab laden,
      dann extractPageInTab(format) aufrufen
        └─▶ HTML:     komplette Seite
            Markdown: Readability findet den Hauptinhalt, Turndown macht Markdown daraus
                      (findet Readability nichts, wird die ganze Seite umgewandelt)
        └─▶ liefert { title, content }
  └─▶ ohne Zusatzdateien: Datei herunterladen (downloads.js)
      mit Zusatzdateien:  ZIP bauen (JSZip) und herunterladen
                          (schlägt das ZIP fehl, wird alles einzeln heruntergeladen)
```

- **Arbeit im Fenster:** Das Speichern passiert komplett im Fenster selbst. Das funktioniert in beiden Browsern gleich. Das Hintergrundskript öffnet nur die Willkommensseite.
- **Hintergrundskript für beide Browser:** Im Manifest steht es zweimal. Chrome nutzt `service_worker`, Firefox nutzt `scripts`. Deshalb meldet `npm run lint` (ein Firefox-Werkzeug) eine Warnung zu `service_worker`. Sie ist gewollt.
- **ES-Module:** Die Dateien in `popup/` nutzen `import`/`export`. `jszip.min.js` wird vorher als normales Skript geladen und stellt `JSZip` global bereit.
- **Browser-Weiche:** `api.js` exportiert `globalThis.browser ?? globalThis.chrome`, damit derselbe Code in Firefox und Chrome läuft.
- **Tab-Skript:** `content/page-extract.js` läuft im Tab, nicht im Fenster. Es darf daher nichts aus `popup/` verwenden. Oben in der Datei steht `var` statt `const`, weil sie bei jedem Klick erneut in den Tab geladen wird. Aus demselben Grund dürfen die Bibliotheken in `lib/` oben keine `const`/`let`/`class` haben (die jetzigen Versionen haben keine).
- **Readability arbeitet auf einer Kopie:** Readability verändert das Dokument, das es liest. Deshalb bekommt es `document.cloneNode(true)`, damit die geöffnete Seite unverändert bleibt.
- **Bewerbungen speichern:** Jede Bewerbung liegt in `storage.local` unter einem eigenen Schlüssel `application:<id>`. Fenster und Übersicht können so gleichzeitig schreiben, ohne sich gegenseitig zu überschreiben. Die Übersicht hört auf `storage.onChanged` und baut sich neu auf, wenn im Fenster eine Bewerbung dazukommt. Bei bloßen Änderungen baut sie sich nicht neu auf, sonst ginge beim Tippen der Cursor verloren.
- **Sicherung:** Die Datei hat die Form `{ format: "bewerbung-plugin-sicherung", version: 1, exportedAt, applications: [...] }`. Beim Einspielen wird jeder Eintrag geprüft (id, gültiger Status, Datum) und auf die bekannten Felder reduziert. Ungültige Einträge werden übersprungen und gezählt. Ändert sich das Format später, wird `version` erhöht. Sicherungen einer neueren Version werden abgelehnt.
- **Sicherheit:** Texte aus Anzeigen werden in der Übersicht nur per `textContent`/`value` eingesetzt, nie als HTML. Der Link zur Original-Anzeige wird nur für `http(s)`-Adressen gesetzt.
- **Code-Stil:** Jede Funktion hat höchstens 14 Zeilen. Jede Datei in `popup/` hat genau eine Aufgabe.

### Berechtigungen

| Berechtigung | Wofür |
|---|---|
| `activeTab` | Zugriff auf den aktuellen Tab, nur nach Klick auf das Symbol |
| `scripting` | Code im Tab ausführen, um die Seite auszulesen |
| `downloads` | Dateien herunterladen |
| `storage` | Bewerbungsliste lokal im Browser speichern |

## Bekannte Einschränkungen

- Die Bewerbungsliste liegt **nur in diesem Browser** und wird nicht synchronisiert. Wird die Erweiterung deinstalliert, ist die Liste weg. Deshalb regelmäßig über „Sicherung herunterladen“ sichern.
- Browser-eigene Seiten (`chrome://…`, `about:…`) und die Web-Stores können nicht gelesen werden.
- Inhalte aus iframes fremder Webseiten sind aus Sicherheitsgründen nicht zugänglich. Sie werden im Ergebnis nur als Hinweis vermerkt.
- PDF und Zusatzdateien können nicht in ein gemeinsames ZIP gepackt werden.
- Der PDF-Dialog schließt das Erweiterungsfenster. Die Erfolgsmeldung ist danach nicht mehr sichtbar.
- `npm run lint` meldet eine Warnung `DANGEROUS_EVAL` in `lib/jszip.min.js` und zwei Warnungen `UNSAFE_VAR_ASSIGNMENT` in `lib/readability.js`. Sie stammen aus den Bibliotheken selbst und sind bekannt. Readability setzt `innerHTML` nur in der Kopie der Seite.
- Readability erkennt den Hauptinhalt nicht auf jeder Seite perfekt. Bei sehr kurzen Seiten wird im Zweifel die ganze Seite umgewandelt.
- Ist `Alt+Shift+S` schon von einer anderen Erweiterung belegt, bleibt das Kürzel leer. Die Willkommensseite weist dann darauf hin.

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
