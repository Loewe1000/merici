#!/bin/sh
# Vorschaubilder der Simulations-Kurse neu aufnehmen: je Kurs ein Bild der Bühne (#/dev/sim/<sim>/bild) mit Chrome ohne Fenster.
# Voraussetzung: der Entwicklungsserver läuft (npm run dev), Adresse als erstes Argument (Standard http://127.0.0.1:5173).
# Ergebnis: public/kurse/<kurs>.webp, 800 × 500 Pixel (cwebp nötig: brew install webp).
# Ausnahme: energieketten und energieumgebung (Spiel ohne #/dev/sim) sind Ausschnitte einer laufenden Maschine aus dem Kurs.
set -e
URL="${1:-http://127.0.0.1:5173}"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
cd "$(dirname "$0")/.."
mkdir -p public/kurse
TMP="$(mktemp -d)"
# Kurs-Id und Simulation (wie in src/sim/kurse.ts)
for paar in \
  energiekonten:energiekonten \
  fahrbahn:fahrbahn fahrbahnkraft:fahrbahn fall:fall kreis:kreis akustik:akustik \
  coulomb:coulomb kondensator:kondensator rc:rc-kreis ablenkroehre:ablenkroehre stromwaage:stromwaage spulenfeld:spulenfeld fadenstrahl:fadenstrahlrohr wienfilter:wienfilter halleffekt:halleffekt induktion:induktion \
  pendel:pendel schwingkreis:schwingkreis stehendewellen:stehendewellen interferenz:interferenz michelson:michelson polarisation:polarisation \
  fotoeffekt:fotoeffekt einzelobjekte:einzelobjekte beugung:elektronenbeugung machzehnder:machzehnder spektrometer:spektrometer franckhertz:franck-hertz potenzialtopf:potenzialtopf roentgen:roentgen radioaktivitaet:radioaktivitaet; do
  kurs="${paar%%:*}"; sim="${paar#*:}"
  # Versuche ohne 3D-Bühne (nur Anzeigen): kleineres Fenster, damit Schaltung und Diagramm im Bild groß genug sind
  # 3D-Versuche: Rand etwas abschneiden (Ausschnitt 87 %), damit der Aufbau im kleinen Bild groß genug ist
  # Versuche ohne 3D-Bühne: nur die erste Anzeige (Oszilloskop, Schaltung), doppelt aufgelöst, damit sie im kleinen Bild lesbar bleibt
  skala=1
  case "$sim" in schwingkreis|rc-kreis|potenzialtopf) groesse=480,300; skala=2; ausschnitt="" ;; energiekonten) groesse=500,500; skala=2; ausschnitt="-crop 110 208 736 460" ;; kondensator) groesse=1280,800; ausschnitt="-crop 128 30 1024 640" ;; *) groesse=1280,800; ausschnitt="-crop 80 50 1120 700" ;; esac
  "$CHROME" --headless=new --disable-gpu-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars \
    --window-size=$groesse --force-device-scale-factor=$skala --virtual-time-budget=9000 --user-data-dir="$TMP/profil" \
    --screenshot="$TMP/$kurs.png" "$URL/#/dev/sim/$sim/bild" >/dev/null 2>&1
  # shellcheck disable=SC2086
  cwebp -quiet -q 80 $ausschnitt -resize 800 500 "$TMP/$kurs.png" -o "public/kurse/$kurs.webp"
  echo "public/kurse/$kurs.webp"
done
rm -rf "$TMP"
