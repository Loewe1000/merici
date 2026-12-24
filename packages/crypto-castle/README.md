# Crypto-Castle

Ein Escape-Spiel in 3D zu Codierung und Kryptologie: Man geht selbst durch eine Burg, findet Hinweise und öffnet Schlösser. Nachbau des
Escape-Rooms „The Mystery of Crypto-Castle“ von Tobias Fuchs und Dr. Wolfgang Pfeffer, Lizenz CC BY-NC-SA 4.0 ([LICENSE](LICENSE)).

Der Ordner ist kein npm-Paket. Das Spiel ist eine fertige Seite aus ES-Modulen mit eigenem three.js und braucht keinen Bauschritt.

| Ordner | Inhalt |
|---|---|
| `spiel/` | Die Seite, so wie der Browser sie lädt. Alles hier ist ohne Anmeldung erreichbar |
| `lehrkraft/` | Lösungen der Fundstücke, nur für Lehrkräfte (`/api/burg/loesungen.pdf`) |
| `pruefen/` | Prüfungen ohne Browser und ein Durchlauf zu Fuß |
| `werkstatt/` | Quellen: Blender-Skripte der Modelle, Typst-Quellen der Fundstücke |
| `aufgaben.mjs` | schreibt die Aufgabenliste für Merici |

## In Merici Informatik

- Der Kurs „Crypto-Castle“ hat vier Level: Turm, Burghof, Gruft und Schatzhöhle. Jedes ist einzeln freizugeben. Bis zum Veröffentlichen ist er ein Entwurf
  (`apps/merici-informatik/src/content/kursEntwurf.ts`).
- Die Levelseite (`packages/kurse/src/ui/burg/`) öffnet das Spiel im selben Tab: `burg/<Fassung>/index.html?konto=<Level>`. Die Fassung ist eine Prüfsumme
  über alle Dateien, darum darf der Browser sie dauerhaft behalten (`packages/kurse/server/burg-seite.ts`).
- Auswahl, Spielstand und Rolle kommen vom Server (`packages/kurse/server/burg.ts`, im Spiel `spiel/src/game/konto.js`). Ein Level ist geschafft, wenn
  alle Aufgaben gelöst sind.
- Die Lehrkraft wählt je Klasse, welche Bereiche und Themen dabei sind: „Bereiche und Themen“ im Kopf des Kurses unter Aufgaben › Kurse oder
  „Themen wählen“ auf der Levelseite (`packages/kurse/server/burg-wahl.ts`, Tabelle `burg_auswahl`). Ohne Wahl gilt `STANDARD` in `aufgaben.mjs`.
  Ändert sie das später, zählt Gelöstes weiter und Neues ist offen.
- Die Auswahl sagt, was zur Burg der Klasse gehört, die Freigabe, wann die Kinder es sehen. Ein abgewählter Bereich fehlt den Kindern also auch dann,
  wenn der ganze Kurs freigegeben ist (`packages/kurse/server/course-access.ts`). Lehrkräfte können ihn weiter ausprobieren. Turm, Burghof oder Gruft
  bleibt immer dabei, und die Schatzhöhle stellt Aufgaben zu allem, was dabei ist.
- Was auf einem abgewählten Thema aufbaut, passt sich an: Ohne die Freimaurer-Schrift fehlt die Burg der Geheimzeichen, ohne die Häufigkeitsanalyse
  das Zählbrett, dazu wechseln Texte und Werkzeuge. Die Auswahl steht im Spiel in `WAHL` (`spiel/src/inhalt/finale.js`). Fundstück 3 und 6 gibt es in
  mehreren Fassungen, welche gilt, sagt `blattFuer` in `spiel/src/chapters.js`, gebaut werden sie mit `werkstatt/fund/bauen.sh`.
- `aufgaben.mjs` rechnet für jede mögliche Auswahl aus, welche Aufgaben, Minuten und Fundstücke dazugehören. Nach jeder Änderung daran, an
  `spiel/src/chapters.js` oder an Namen und Minuten in `spiel/src/inhalt/`: `node packages/crypto-castle/aufgaben.mjs`. Ein Test vergleicht beides.

## Prüfen

```bash
node packages/crypto-castle/pruefen/system_test.mjs
```

```bash
node packages/crypto-castle/pruefen/spielstand_test.mjs
```

```bash
node packages/crypto-castle/pruefen/notiz_test.mjs
```

Gesteuert wird mit Maus und Tastatur. Auf dem iPad laufen die Fundstücke (PDF) und das Notizbuch, nicht die Burg.
