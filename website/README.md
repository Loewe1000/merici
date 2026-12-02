# Werbeseite für Merici

Kleine, statische Seite, die Lehrkräften Merici vorstellt. Reines HTML, CSS und JavaScript, ohne Bibliotheken,
ohne Build-Schritt, ohne Cookies und ohne Inhalte von fremden Servern.

| Datei | Inhalt |
|---|---|
| `index.html` | die Seite |
| `css/stil.css` | Gestaltung, hell und dunkel (`prefers-color-scheme`) |
| `js/seite.js` | Probeaufgabe, Stufen-Beispiel, Galerie mit Großansicht |
| `bilder/` | Logo und App-Symbole (aus `branding/` und `apps/*/public/icon.svg`), Screenshots aus `docs/screenshots/` in zwei Größen (`gross/`, `klein/`) |
| `fonts/` | Lexend (SIL Open Font License, Lizenztext liegt bei) |

## Demo-Knopf

„Demo-Zugang anfragen“ öffnet eine Mail, das Ziel steht ganz oben in `js/seite.js` als `DEMO_ANFRAGE_LINK`.
Die Links auf Impressum und Datenschutz zeigen auf `/impressum.html` und `/datenschutz.html` der Website, in die diese Seite
eingebunden wird (sie liegen nicht in diesem Repository).

## Lokal ansehen

Die Seite funktioniert direkt aus dem Dateisystem: `website/index.html` im Browser öffnen. Oder mit einem kleinen
Webserver aus dem Repository-Wurzelordner:

```sh
npx serve website          # oder: python3 -m http.server -d website 8080
```

## Hochladen

Es sind nur statische Dateien. Den Inhalt des Ordners `website/` (ohne diese README) unverändert in den
Web-Ordner des Servers kopieren, im Wurzelverzeichnis oder in einem Unterordner (alle Pfade sind relativ), zum Beispiel per
Datei-Freigabe, SFTP oder `rsync`:

```sh
rsync -av --delete --exclude README.md website/ <benutzer>@<server>:<web-ordner>/
```

Auf der Synology reicht dafür ein Ordner der Web Station (oder ein anderer statischer Webserver) mit HTTPS.
Der Server muss `.woff2`, `.webp` und `.svg` mit passendem Typ ausliefern; das tun gängige Webserver von selbst.

## Bilder aktualisieren

Die Screenshots sind Kopien aus `docs/screenshots/`. Nach einer Änderung dort neu verkleinern:

```sh
cd docs/screenshots
for f in *.webp; do
  magick "$f" -resize '1440x1440>' -quality 82 ../../website/bilder/gross/$f
  magick "$f" -resize '760x>' -quality 78 ../../website/bilder/klein/$f
done
```
