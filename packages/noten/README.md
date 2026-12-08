# @schule/noten (Prototyp)

Bausteine für das Fach Musik: Notensystem, Noteneingabe per Finger und Stift, Klaviatur und Klang.
Noch nicht in einer App eingebunden; zuerst wird auf echten iPads getestet.

- `src/tonhoehe.ts`: Töne mit deutschen Namen (c′, fis′, b, Es), Positionen im Violin- und Bassschlüssel, MIDI.
- `src/Notensystem.tsx`: Notensystem als SVG mit Glyphen aus dem Notenfont Bravura (SMuFL).
- `src/NoteSetzen.tsx`: „Note setzen“ mit Geisternote über dem Finger, Setzen beim Loslassen, Antippen ohne Versatz, höher, tiefer, ♯, ♭.
- `src/Klaviatur.tsx`: Klaviatur als SVG, mehrere Finger, Markierungen mit Zeichen.
- `src/klang.ts`: Web-Audio-Synthese ohne Dateien, Metronom mit Vorausplanung, Zeitmessung gegen die Audio-Uhr.

## Testseite

```bash
npm run demo --workspace packages/noten
```

Läuft auf Port 5990 und ist im WLAN erreichbar (Adresse steht in der Ausgabe von Vite, „Network“).
Prüfen: `npm run check --workspace packages/noten`.

## Fremde Bestandteile

Notenfont Bravura (Steinberg Media Technologies GmbH), SIL Open Font License 1.1 mit Reserved Font Name „Bravura“,
über das npm-Paket `@vexflow-fonts/bravura`; Lizenztext in `node_modules/@vexflow-fonts/bravura/LICENSE.txt`.
