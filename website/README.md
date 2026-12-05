# Werbeseite für Merici

Kleine, statische Seite, die Lehrkräften Merici vorstellt. Reines HTML, CSS und JavaScript, ohne Bibliotheken,
ohne Build-Schritt, ohne Cookies und ohne Inhalte von fremden Servern.

| Datei | Inhalt |
|---|---|
| `index.html` | die Seite |
| `schul-it/index.html` | Seite für die Schul-IT (Adresse …/merici/schul-it/): oben für Lehrkräfte und Schulleitung, darunter die Schritte für Admins; Kopierknopf der Befehle in `js/kopieren.js` |
| `css/stil.css` | Gestaltung, hell und dunkel (`prefers-color-scheme`) |
| `js/seite.js` | Probeaufgabe, Stufen-Beispiel, Sprungleiste des Rundgangs, Großansicht der Bilder |
| `bilder/` | Logo und App-Symbole (aus `branding/` und `apps/*/public/icon.svg`), Screenshots in zwei Größen (`gross/` höchstens 1600 px, `klein/` 800 px breit, gleiche Dateinamen; `dunkel-…` sind die Varianten für den dunklen Modus) |
| `fonts/` | Lexend (SIL Open Font License, Lizenztext liegt bei) |

## Demo-Knopf

„Demo-Zugang anfragen“ öffnet eine Mail (`mailto:`-Link direkt in `index.html`, dreimal). Die Demo selbst läuft unter
merici-demo.mathemensch.de, der Einladungscode kommt auf Anfrage.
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

Die Screenshots stammen aus einer lokalen Demo (iPad quer, 1180 × 820 CSS-Pixel, Faktor 2, ausgedachte Namen). Neue Aufnahmen
in beiden Größen ablegen, gleicher Dateiname:

```sh
magick roh.png -resize '1600x1600>' -quality 82 website/bilder/gross/name.webp
magick roh.png -resize '800x>' -quality 78 website/bilder/klein/name.webp
```

Im Rundgang (`#funktionen`) hat jedes Kapitel ein großes Bild (`bild--gross`, volles Seitenverhältnis) und bis zu zwei
kleine (Ausschnitt 4 : 3, `bild--fokus-unten` zeigt den unteren Teil). `width`/`height` im HTML auf die Maße des
kleinen Bildes setzen, `srcset` nennt beide Größen.
