<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="branding/merici-logo-hell.svg">
    <img src="branding/merici-logo.svg" alt="Merici" width="380">
  </picture>
</p>

<p align="center"><strong>Lernplattform zum Üben im eigenen Tempo</strong><br>
Aufgaben in drei Stufen, Rückmeldung zum gemachten Fehler, Lernstand ohne Ranglisten. Selbst betreibbar, Open Source.</p>

<p align="center">
  <a href="https://github.com/Loewe1000/merici/actions/workflows/check.yml"><img alt="Prüfung" src="https://github.com/Loewe1000/merici/actions/workflows/check.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="Code: MIT" src="https://img.shields.io/badge/Code-MIT-3da88b"></a>
  <a href="LICENSE-CONTENT.md"><img alt="Inhalte: CC BY-SA 4.0" src="https://img.shields.io/badge/Inhalte-CC_BY--SA_4.0-e8762e"></a>
  <img alt="Status: Work in Progress" src="https://img.shields.io/badge/Status-Work_in_Progress-27509b">
</p>

<table align="center">
  <tr>
    <td align="center" width="200"><a href="apps/merici-mathe/README.md"><img src="apps/merici-mathe/public/icon.svg" width="56" alt=""><br><strong>Merici Mathe</strong></a><br>Klasse 5 bis 13</td>
    <td align="center" width="200"><a href="apps/merici-physik/README.md"><img src="apps/merici-physik/public/icon.svg" width="56" alt=""><br><strong>Merici Physik</strong></a><br>mit Simulationen</td>
    <td align="center" width="200"><a href="apps/merici-informatik/README.md"><img src="apps/merici-informatik/public/icon.svg" width="56" alt=""><br><strong>Merici Informatik</strong></a><br>Kodieren und Programmieren mit Nutrotto</td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/uebung-fehlerkarte.webp" width="820" alt="Mathe-Übung mit Fehlerkarte: Auf die falsche Eingabe folgt eine Erklärung, die zum gemachten Fehler passt">
</p>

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

## Warum „Merici“?

Der Name erinnert an Angela Merici (1474 bis 1540). Sie setzte sich in Brescia für Menschen in Not ein und gründete 1535 die
Gemeinschaft der Ursulinen, die sich besonders der Bildung von Mädchen widmete. Damals war das alles andere als
selbstverständlich. Ihr Gedanke, jedem Menschen zuzutrauen, mit guter Begleitung selbst weiterzukommen, passt zu dieser
Plattform: üben im eigenen Tempo, mit Hilfe genau dort, wo man gerade hängt.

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
| [`apps/merici-mathe`](apps/merici-mathe/README.md) | Fach Mathematik, Klassen 5 bis 13 (rund 2 300 Übungsblöcke, unterschiedlich weit ausgebaut) |
| [`apps/merici-physik`](apps/merici-physik/README.md) | Fach Physik mit interaktiven Simulationen |
| [`apps/merici-informatik`](apps/merici-informatik/README.md) | Fach Informatik: Kodierungen und Programmierkurse |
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
  Lehrkraft ([Beschreibung](apps/merici-mathe/docs/TEST-MODUS.md)).
- **Challenges:** Teams in der Klasse und „Klasse gegen Klasse“, freiwillig und ohne Bloßstellung einzelner Kinder
  ([Beschreibung](packages/kern/docs/CHALLENGES.md)).
- **Lernstand:** Ansichten je Klasse, Kapitel und Kind mit vier Ständen (sicher, auf dem Weg, noch schwierig, noch nicht geübt).
- **Lob:** Lehrkräfte können Kindern gezielt Rückmeldungen und Lob schicken.
- **Anmeldung über die Schule:** Single Sign-on über OpenID Connect (IServ, Microsoft, Google, Keycloak, Moodle), in der
  Verwaltung einzurichten und zu testen; Klassen kommen aus den Gruppen ([Anleitung](packages/kern/docs/ANMELDUNG.md)).
  Dazu ein lokaler Admin-Zugang für die Einrichtung und als Notfallzugang, und Anmeldecodes für Kinder als QR-Karten zum
  Ausdrucken. In der Entwicklung ohne Anbieter läuft die App im Demo-Modus.
- **Demo-Modus:** Start mit Beispielklasse und Anmeldung als Schüler:in oder Lehrkraft, ohne Einrichtung.
- **Aufgaben-Werkstatt:** Lehrkräfte schreiben eigene Übungen als Vorlage, testen und geben sie frei.
- **MCP-Zugang (optional):** Zugriff auf Lernstände und Verteilen für KI-Werkzeuge, nur für freigeschaltete Lehrkräfte.

## So sieht es aus

Alle Bilder zeigen Beispieldaten mit ausgedachten Namen.

### Für Kinder

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/kind-startseite.webp" alt="Startseite eines Kindes mit Team-Challenge, Klasse gegen Klasse und „Dein nächster Schritt“"><br><sub>Startseite mit „Dein nächster Schritt“, Team-Challenge und Klasse gegen Klasse</sub></td>
    <td width="50%" valign="top"><img src="docs/screenshots/ipad-haeufigkeitstabelle.webp" alt="Hausaufgabe auf dem iPad: Strichliste in eine Häufigkeitstabelle übertragen, mit Zifferntastatur"><br><sub>Auf dem iPad: Eingaben direkt in der Tabelle, eigene Zifferntastatur</sub></td>
  </tr>
</table>

### Für Lehrkräfte

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/klasse-uebersicht.webp" alt="Klassenübersicht mit „Jetzt wichtig“, Wochenverlauf und „Gerade aktiv“"><br><sub>Klassenübersicht: „Jetzt wichtig“ sagt, was zu tun ist</sub></td>
    <td width="50%" valign="top"><img src="docs/screenshots/lernstand-raster.webp" alt="Lernstand-Raster einer Klasse mit vier Ständen je Kind und Übung"><br><sub>Lernstand je Kind und Übung in vier Ständen, ohne Rangliste</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/aufgaben-verteilen.webp" alt="Dialog „Übungen verteilen“ mit Termin, Klasse und Vorschau für die Kinder"><br><sub>Übungen als Hausaufgabe oder zum freien Üben verteilen</sub></td>
    <td width="50%" valign="top"><img src="docs/screenshots/klasse-uebersicht-dunkel.webp" alt="Klassenübersicht im dunklen Modus"><br><sub>Auch im dunklen Modus</sub></td>
  </tr>
</table>

### Physik und Informatik

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/physik-simulation.webp" alt="Physik-Simulation zum Doppelspalt und Gitter mit Aufgabe und Messwerten"><br><sub>Physik: interaktive Simulationen mit Messwerten</sub></td>
    <td width="50%" valign="top"><img src="docs/screenshots/physik-energiekette.webp" alt="Physik-Übung: Energiekette aus Karten legen"><br><sub>Physik: Energieketten legen</sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/informatik-level.webp" alt="Informatik-Level mit Nutrotto im Garten, Blockeditor und Aufgabentext"><br><sub>Informatik: Nutrotto mit Blöcken programmieren</sub></td>
    <td width="50%"></td>
  </tr>
</table>

## Schnellstart (lokal)

Voraussetzung: Node.js 22.15 oder neuer.

```sh
git clone https://github.com/Loewe1000/merici.git
cd merici
npm install
npm run dev:mathe         # Mathe: Oberfläche http://localhost:5173, API-Server Port 8787
```

Ohne `.env` startet der Server im **Demo-Modus**. Auf der Anmeldeseite stehen „als Schüler:in“ und „als Lehrkraft“ zum
Ausprobieren, mit der Beispielklasse 5a.

Die anderen Apps starten genauso: `npm run dev:physik` (Physik) und `npm run dev:informatik` (Informatik). Alle drei
benutzen standardmäßig Port 8787 für den Server; Vite weicht für die Oberfläche selbst auf einen freien Port aus. Sollen
mehrere Apps zugleich laufen, bekommt jeder Server einen eigenen Port, zum Beispiel `PORT=8788 npm run dev:physik`
(Vite leitet dann an diesen Port weiter).

Prüfungen: `npm run check:mathe`, `npm run check:physik`, `npm run check:informatik`. Einzelheiten stehen in
[CONTRIBUTING.md](CONTRIBUTING.md) und in den READMEs der Apps.

## Selbst betreiben

Jede App läuft als ein Docker-Container (Node-Server, der API und Oberfläche ausliefert; die Datenbank liegt im Volume `/data`).

1. Konfiguration: `apps/<app>/.env.example` nach `.env` kopieren und anpassen (öffentliche Adresse, Schulname, Lehrkraft-Rollen).
   Die `.env` gehört nicht ins Repository. Die Anmeldung (IServ, Moodle, Microsoft, Google, Keycloak oder ein anderer
   OpenID-Connect-Anbieter) richtest du nach dem ersten Start in der Verwaltung ein; den Link zur Einrichtung schreibt der Server
   beim ersten Start ins Protokoll. Ohne Anbieter gibt es in Produktion keine Demo-Anmeldung, außer mit `DEMO_MODE=true`.
2. Bauen und starten: aus dem Wurzelordner des Repositorys, zum Beispiel für Mathe

   ```sh
   docker compose -p mericimathe -f apps/merici-mathe/docker-compose.yml --env-file ../.env up -d --build
   ```

   Die Compose-Datei erwartet `.env` und den Ordner `data/` eine Ebene über dem Checkout (siehe Kommentar am Dateianfang).
   Der Container ist nur lokal erreichbar (`127.0.0.1:8787`); davor gehört ein Reverse-Proxy mit HTTPS.
3. Für Deploy-Skripte per SSH: `deploy.example.env` nach `deploy.local.env` kopieren und ausfüllen
   (`apps/<app>/scripts/deploy-schulserver.sh`, alle Apps auf einmal: `scripts/deploy-alle.sh`; Schalter `ALLOW_DIRTY=1`,
   `SKIP_CHECK=1`). Die Datei `deploy.local.env` wird nicht eingecheckt.
4. Sicherung: die Datenbank ist eine SQLite-Datei, `server/backup.ts` sichert sie im laufenden Betrieb.

Anleitungen: [Anmeldung und Datenschutz](packages/kern/docs/ANMELDUNG.md), [Betrieb mit Docker](apps/merici-mathe/docs/DEPLOY-SYNOLOGY.md), [E-Mail-Benachrichtigungen](packages/kern/docs/EMAIL.md).

## Erweiterbar auf weitere Fächer

Die drei Apps sind dieselbe Plattform mit je einem Fach. Ein weiteres Fach entsteht als neue App in `apps/`:

1. **Fach-Weichen:** Die App liefert kleine Dateien `*.app.ts(x)` (Name, Fach, Farben, Schlüssel, Wortschatz, Logo,
   Challenge-Fach, Teamnamen). Über sie greift der Kern auf das Fachliche zu, ohne etwas aus der App zu importieren.
   Die Liste steht in [packages/kern/README.md](packages/kern/README.md).
2. **Katalog:** Ein Buch aus Jahrgang, Kapitel, Abschnitt und Block (`src/content/`). Jeder Block übt genau eine Kompetenz.
3. **Generatoren:** Zu jedem Block gehört ein Generator, der aus einem Zufallswert eine Aufgabe in drei Stufen mit Lösung, Tipps,
   Lösungsweg und Fehlerhinweisen erzeugt. Aufgabenarten wie Lückenaufgaben kommen aus `packages/luecken`, andere Arten
   (zum Beispiel Programmierkurse) lassen sich als eigene Aufgabenart mit eigener Ansicht anmelden.

Am einfachsten startet man mit `apps/merici-informatik` oder `apps/merici-physik` als Vorlage.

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
