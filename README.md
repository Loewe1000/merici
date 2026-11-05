# Merici: Lernplattform zum Üben im eigenen Tempo

**English:** Merici is an open-source learning platform for practising at your own pace. Pupils work on generated exercises in
three levels and get immediate, targeted feedback on typical mistakes. Teachers see the learning status of a class without
rankings. The platform is self-hostable, privacy-friendly and designed for several school subjects (maths, physics and
computer science are included). **Status: work in progress.** Contributions from teachers and developers are very welcome.
The user interface and the documentation are in German.

---

Merici ist eine Lernplattform für Schulen. Kinder üben Aufgaben, die bei jedem Durchgang neu erzeugt werden, in ihrem eigenen
Tempo und bekommen sofort eine Rückmeldung, die zum gemachten Fehler passt. Lehrkräfte sehen, wer wo steht, ohne dass Kinder
miteinander verglichen werden.

**Status: Work in Progress.** Vieles funktioniert und wird im Unterricht erprobt, vieles ist noch im Aufbau. Inhalte und
Programmierschnittstellen ändern sich noch.

## Ziele

- **Lernen im eigenen Tempo:** Jede Übung gibt es in drei Stufen (leicht, mittel, schwer). Die Kinder wählen die Stufe selbst,
  die App schlägt nur vor.
- **Sofortige, gezielte Rückmeldung:** Typische Fehler werden erkannt und benannt. Es gibt zwei Versuche je Schritt, einen
  Tipp und einen Lösungsweg, der zur eigenen Antwort passt.
- **Lehrkräfte sehen den Lernstand, ohne Ranglisten:** Übersichten je Klasse und Kind zeigen, was sicher sitzt und wo es hakt.
  Es gibt keine Rangliste von Kindern und keinen Zeitdruck.
- **Datenschutz und Selbstbetrieb:** Die Plattform läuft auf einem eigenen Server (ein Docker-Container, eine SQLite-Datei).
  Es werden keine Schriften, Skripte oder Dienste von Dritten nachgeladen. Es werden nur so wenige Daten gespeichert wie nötig.
- **Open Source:** Code unter MIT-Lizenz, Inhalte unter CC BY-SA 4.0. Alle dürfen mitnutzen, anpassen und beitragen.

## Aufbau des Repositorys

Das Repository ist ein npm-Workspace aus gemeinsamen Paketen und Fach-Apps. Jede App wird getrennt gebaut und betrieben
(eigenes Image, eigene Datenbank).

| Ordner | Inhalt |
|---|---|
| [`packages/kern`](packages/kern/README.md) | Plattform: Server (Hono, SQLite, Anmeldung, Klassen, Rechte, Verteilen, Lernstand, Lob, Challenges) und Oberfläche (Shell, Player-Rahmen, Verwaltung) |
| [`packages/luecken`](packages/luecken/README.md) | Lückenaufgaben-Player: Inhaltsmodell, Prüfung, Tastenfelder, Darstellungen, Aufgaben-Werkstatt |
| [`packages/kurse`](packages/kurse/README.md) | Kurse mit Levels (Programmieren, im Browser geprüfte Simulationen) |
| [`apps/merici`](apps/merici/README.md) | Fach Mathematik, Klassen 5 bis 13 (rund 2 300 Übungsblöcke, unterschiedlich weit ausgebaut) |
| [`apps/angelektron`](apps/angelektron/README.md) | Fach Physik mit interaktiven Simulationen |
| [`apps/nutrotto`](apps/nutrotto/README.md) | Fach Informatik: Kodierungen und Programmierkurse |
| [`docs`](docs/GEMEINSAMER-KERN.md) | Architektur der gemeinsamen Plattform |
| [`scripts`](scripts) | Hilfsskripte (Deploy-Einstellungen, Prüfläufe) |

Die Gliederung der Mathematik-Inhalte orientiert sich am Kerncurriculum Niedersachsen. Sie ist eine eigene Ordnung in
Kapiteln, Abschnitten und Blöcken und ersetzt kein Schulbuch und keinen Lehrplan.

## Funktionen

- **Üben mit Stufen:** Eingaben sitzen in der Aufgabe (im Satz, in der Tabelle, am Zahlenstrahl, im Koordinatensystem, im
  schriftlichen Rechenschema). Fehlerkarten erklären typische Fehler.
- **Hausaufgaben, Pläne und Serien:** Lehrkräfte verteilen Übungen mit Frist an Klassen oder einzelne Kinder und stellen
  Aufgabenserien und Trainingspläne zusammen. Öffentliche Übungsseiten und Übungsblätter funktionieren ohne Konto.
- **Tests:** Testmodus für kurze Tests und Ersatzleistungen ohne Note: keine Rückmeldung während des Tests, Auswertung für die
  Lehrkraft ([Beschreibung](apps/merici/docs/TEST-MODUS.md)).
- **Challenges:** Teams in der Klasse und „Klasse gegen Klasse“, freiwillig und ohne Bloßstellung einzelner Kinder
  ([Beschreibung](packages/kern/docs/CHALLENGES.md)).
- **Lernstand:** Ansichten je Klasse, Kapitel und Kind mit vier Ständen (sicher, auf dem Weg, noch schwierig, noch nicht geübt).
- **Lob:** Lehrkräfte können Kindern gezielt Rückmeldungen und Lob schicken.
- **IServ-Anmeldung (optional):** Single Sign-on über OpenID Connect, Klassen kommen aus den IServ-Gruppen
  ([Anleitung](apps/merici/docs/ISERV-SSO.md)). Ohne IServ läuft die App im Demo-Modus.
- **Demo-Modus:** Start mit Beispielklasse und Anmeldung als Schüler:in oder Lehrkraft, ohne Einrichtung.
- **Aufgaben-Werkstatt:** Lehrkräfte schreiben eigene Übungen als Vorlage, testen und geben sie frei.
- **MCP-Zugang (optional):** Zugriff auf Lernstände und Verteilen für KI-Werkzeuge, nur für freigeschaltete Lehrkräfte.

## Schnellstart (lokal)

Voraussetzung: Node.js 22.12 oder neuer.

```sh
git clone <adresse-dieses-repositorys> merici
cd merici
npm install
npm run dev:merici        # Mathe: Oberfläche http://localhost:5173, API-Server Port 8787
```

Ohne `.env` startet der Server im **Demo-Modus**. Auf der Anmeldeseite stehen „als Schüler:in“ und „als Lehrkraft“ zum
Ausprobieren, mit der Beispielklasse 5a.

Die anderen Apps starten genauso: `npm run dev:angelektron` (Physik) und `npm run dev:nutrotto` (Informatik). Alle drei
benutzen standardmäßig Port 8787 für den Server; Vite weicht für die Oberfläche selbst auf einen freien Port aus. Sollen
mehrere Apps zugleich laufen, bekommt jeder Server einen eigenen Port, zum Beispiel `PORT=8788 npm run dev:angelektron`
(Vite leitet dann an diesen Port weiter).

Prüfungen: `npm run check:merici`, `npm run check:angelektron`, `npm run check:nutrotto`. Einzelheiten stehen in
[CONTRIBUTING.md](CONTRIBUTING.md) und in den READMEs der Apps.

## Selbst betreiben

Jede App läuft als ein Docker-Container (Node-Server, der API und Oberfläche ausliefert; die Datenbank liegt im Volume `/data`).

1. Konfiguration: `apps/<app>/.env.example` nach `.env` kopieren und anpassen (öffentliche Adresse, Schulname, IServ-Client,
   Lehrkraft-Rollen). Die `.env` gehört nicht ins Repository. Im echten Betrieb `DEMO_MODE=false` setzen.
2. Bauen und starten: aus dem Wurzelordner des Repositorys, zum Beispiel für Mathe

   ```sh
   docker compose -p mericimathe -f apps/merici/docker-compose.yml --env-file ../.env up -d --build
   ```

   Die Compose-Datei erwartet `.env` und den Ordner `data/` eine Ebene über dem Checkout (siehe Kommentar am Dateianfang).
   Der Container ist nur lokal erreichbar (`127.0.0.1:8787`); davor gehört ein Reverse-Proxy mit HTTPS.
3. Für Deploy-Skripte per SSH: `deploy.example.env` nach `deploy.local.env` kopieren und ausfüllen
   (`apps/<app>/scripts/deploy-schulserver.sh`). Die Datei `deploy.local.env` wird nicht eingecheckt.
4. Sicherung: die Datenbank ist eine SQLite-Datei, `server/backup.ts` sichert sie im laufenden Betrieb.

Anleitungen: [IServ-Anmeldung und Datenschutz](apps/merici/docs/ISERV-SSO.md), [Deploy mit Docker](apps/merici/docs/DEPLOY-SYNOLOGY.md).

## Erweiterbar auf weitere Fächer

Die drei Apps sind dieselbe Plattform mit je einem Fach. Ein weiteres Fach entsteht als neue App in `apps/`:

1. **Fach-Weichen:** Die App liefert kleine Dateien `*.app.ts(x)` (Name, Fach, Farben, Schlüssel, Wortschatz, Logo,
   Challenge-Fach, Teamnamen). Über sie greift der Kern auf das Fachliche zu, ohne etwas aus der App zu importieren.
   Die Liste steht in [packages/kern/README.md](packages/kern/README.md).
2. **Katalog:** Ein Buch aus Jahrgang, Kapitel, Abschnitt und Block (`src/content/`). Jeder Block übt genau eine Kompetenz.
3. **Generatoren:** Zu jedem Block gehört ein Generator, der aus einem Zufallswert eine Aufgabe in drei Stufen mit Lösung, Tipps,
   Lösungsweg und Fehlerhinweisen erzeugt. Aufgabenarten wie Lückenaufgaben kommen aus `packages/luecken`, andere Arten
   (zum Beispiel Programmierkurse) lassen sich als eigene Aufgabenart mit eigener Ansicht anmelden.

Am einfachsten startet man mit `apps/nutrotto` oder `apps/angelektron` als Vorlage.

## Mitarbeit erwünscht

Mitarbeit ist ausdrücklich erwünscht, besonders von Lehrkräften:

- **Aufgaben-Ideen:** Welche Fehler machen Kinder wirklich? Was fehlt im Katalog? Ein Issue mit einem Beispiel genügt.
- **Fehler und Unklarheiten** in Aufgaben, Rückmeldungen oder der Oberfläche melden.
- **Pull Requests** für neue Blöcke, Fixes, Dokumentation und Übersetzungen. Bitte zuerst [CONTRIBUTING.md](CONTRIBUTING.md) lesen.
- **Neue Fächer** und Anpassungen für andere Schulformen und Bundesländer.

## Lizenzen

- Quellcode: MIT, siehe [LICENSE](LICENSE).
- Inhalte (Aufgaben-Kataloge, Rückmeldetexte, Dokumentation, Bilder): CC BY-SA 4.0, siehe [LICENSE-CONTENT.md](LICENSE-CONTENT.md).
- Schriften und Bibliotheken: eigene Lizenzen, siehe [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
- Herkunft der Bilder: [BILDER-HERKUNFT.md](BILDER-HERKUNFT.md).
