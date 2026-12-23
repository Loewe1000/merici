<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="branding/merici-logo-hell.svg">
    <img src="branding/merici-logo.svg" alt="Merici" width="360">
  </picture>
</p>

<h3 align="center">Üben im eigenen Tempo, mit Rückmeldung genau zum gemachten Fehler.</h3>

<p align="center">Kostenlose Lernplattform für Mathe, Physik und Informatik. Läuft im Browser, auch auf dem iPad,<br>
selbst betreibbar, ohne Ranglisten, ohne Dienste von Dritten.</p>

<p align="center">
  <a href="https://github.com/Loewe1000/merici/actions/workflows/check.yml"><img alt="Prüfung" src="https://github.com/Loewe1000/merici/actions/workflows/check.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="Code: PolyForm Noncommercial" src="https://img.shields.io/badge/Code-PolyForm_Noncommercial-3da88b"></a>
  <a href="LICENSE-CONTENT.md"><img alt="Inhalte: CC BY-NC-SA 4.0" src="https://img.shields.io/badge/Inhalte-CC_BY--NC--SA_4.0-e8762e"></a>
  <img alt="Status: Work in Progress" src="https://img.shields.io/badge/Status-Work_in_Progress-27509b">
</p>

<p align="center">
  <a href="#ausprobieren"><strong>Ausprobieren</strong></a> ·
  <a href="#für-lehrkräfte"><strong>Für Lehrkräfte</strong></a> ·
  <a href="#für-entwicklerinnen"><strong>Für Entwickler:innen</strong></a> ·
  <a href="#selbst-betreiben"><strong>Selbst betreiben</strong></a>
</p>

<p align="center">
  <img src="docs/screenshots/uebung-fehlerkarte.webp" width="820" alt="Mathe-Übung: Gefragt sind die Nachbarzehner von 2682, das Kind tippt 2600 und 2700. Die App meldet „Das ist ein Hunderter. Gesucht ist ein Zehner.“ und sagt, wie es weitergeht">
  <br><sub>Gefragt sind die Zehner um 2682, das Kind tippt 2600 und 2700. Merici sagt nicht nur „falsch“, sondern erkennt den Fehler:<br>„Das ist ein Hunderter. Gesucht ist ein Zehner.“</sub>
</p>

**English:** Merici is a free, source-available learning platform for practising at your own pace. Pupils work on generated exercises in
three levels and get immediate, targeted feedback on typical mistakes. Teachers see the learning status of a class without
rankings. The platform is self-hostable, privacy-friendly and designed for several school subjects (maths, physics and
computer science are included). **Status: work in progress.** Contributions from teachers and developers are very welcome.
The user interface and the documentation are in German.

---

## Drei Apps, eine Plattform

<table>
  <tr>
    <td width="45%" valign="top"><img src="docs/screenshots/ipad-haeufigkeitstabelle.webp" alt="Hausaufgabe auf dem iPad: Strichliste in eine Häufigkeitstabelle übertragen, mit Zifferntastatur"></td>
    <td valign="top"><a href="apps/merici-mathe/README.md"><img src="apps/merici-mathe/public/icon.svg" width="40" alt="" align="left"></a> <a href="apps/merici-mathe/README.md"><b>Merici Mathe</b></a><br>Klasse 5 bis 13<br clear="left"><br>
    Rund 2 400 Übungen mit Aufgaben-Generator. Eingaben direkt im Satz, in der Tabelle, im schriftlichen Rechenschema, am Zahlenstrahl oder im Koordinatensystem.<br><br>
    <sub><b>Stand:</b> Klasse 5 bis 7 am weitesten ausgebaut, Klasse 8 bis 12 wachsen (Sek I und Oberstufe, eA/gA), Klasse 13 geplant.</sub></td>
  </tr>
  <tr>
    <td width="45%" valign="top"><img src="docs/screenshots/physik-simulation.webp" alt="Physik-Simulation zum Doppelspalt und Gitter mit Aufgabe und Messwerten"></td>
    <td valign="top"><a href="apps/merici-physik/README.md"><img src="apps/merici-physik/public/icon.svg" width="40" alt="" align="left"></a> <a href="apps/merici-physik/README.md"><b>Merici Physik</b></a><br>Übungen und Simulationen<br clear="left"><br>
    Interaktive Simulationen zum Messen, Ablesen und Ausprobieren, vom Fadenstrahlrohr bis zum Potenzialtopf. Dazu Übungen wie Energieketten legen.<br><br>
    <sub><b>Stand:</b> Energie (Jahrgang 7) weitgehend ausgebaut, Jahrgang 11 und 12 im Aufbau, elf Simulationen.</sub></td>
  </tr>
  <tr>
    <td width="45%" valign="top"><img src="docs/screenshots/informatik-level.webp" alt="Informatik-Level mit Nutrotto im Garten, Blockeditor und Aufgabentext"></td>
    <td valign="top"><a href="apps/merici-informatik/README.md"><img src="apps/merici-informatik/public/icon.svg" width="40" alt="" align="left"></a> <a href="apps/merici-informatik/README.md"><b>Merici Informatik</b></a><br>Kodieren und Programmieren<br clear="left"><br>
    Kodierungen von Binär bis Braille. Programmierkurse mit Nutrotto in Welten, mit Blöcken oder in JavaScript, Python und SQL.<br><br>
    <sub><b>Stand:</b> Kodierungs-Übungen und mehrere Welten spielbar, weitere entstehen.</sub></td>
  </tr>
</table>

Alle drei teilen denselben Kern: Klassen, Hausaufgaben, Lernstand, Lob und Challenges funktionieren überall gleich.
Weitere Fächer sind ausdrücklich willkommen, siehe [Gemeinsam statt teuer](#gemeinsam-statt-teuer).

## Was Merici anders macht

<table>
  <tr>
    <td width="50%" valign="top"><b>Rückmeldung zum Fehler, nicht nur „falsch“</b><br>Typische Fehler werden erkannt und benannt. Nach dem ersten Fehler kommt ein Tipp, nach dem zweiten die Lösung mit einem Lösungsweg.</td>
    <td width="50%" valign="top"><b>Das Kind wählt die Stufe</b><br>Jede Übung gibt es leicht, mittel und schwer. Die App fragt „schwerer?“ oder „leichter?“, stellt aber nie von selbst um.</td>
  </tr>
  <tr>
    <td valign="top"><b>Immer neue Aufgaben</b><br>Zahlen und Sachkontexte werden bei jeder Aufgabe neu erzeugt. Wer eine Übung wiederholt, übt an neuen Beispielen.</td>
    <td valign="top"><b>Gemacht für das iPad</b><br>Läuft im Browser, ohne Installation. Eigene Tastenfelder, Eingaben direkt in der Aufgabe.</td>
  </tr>
  <tr>
    <td valign="top"><b>Lernstand ohne Rangliste</b><br>Vier Stände je Kind und Übung: sicher, auf dem Weg, noch schwierig, noch nicht geübt. Kein Vergleich von Kindern, kein Zeitdruck.</td>
    <td valign="top"><b>Daten bleiben an der Schule</b><br>Ein Docker-Container, eine SQLite-Datei je Fach, keine nachgeladenen Schriften, Skripte oder Dienste. Gespeichert wird nur, was nötig ist.</td>
  </tr>
</table>

## Ausprobieren

Merici ist **Work in Progress:** Vieles funktioniert und wird im Unterricht erprobt, vieles ist noch im Aufbau, Inhalte und
Schnittstellen ändern sich noch. Ansehen kannst du es in der Demo auf dem eigenen Rechner (Node.js 22.15 oder neuer):

```sh
git clone https://github.com/Loewe1000/merici.git
cd merici
npm install
npm run dev:mathe         # Oberfläche http://localhost:5173, API-Server Port 8787
```

Ohne Einrichtung startet der **Demo-Modus**: Auf der Anmeldeseite „als Schüler:in“ oder „als Lehrkraft“ wählen, mit der
Beispielklasse 5a. Physik und Informatik starten mit `npm run dev:physik` und `npm run dev:informatik`.

**Online-Demo:** Merici Mathe läuft zum Ausprobieren unter [merici-demo.mathemensch.de](https://merici-demo.mathemensch.de),
mit eigener Beispielklasse. Den Einladungscode gibt es auf Anfrage per Mail an kontakt@mathemensch.de oder als
Nachricht an [@mathemenschen auf Instagram](https://www.instagram.com/mathemenschen/).

## Gemeinsam statt teuer

Für Lernsoftware und Material zahlen Schulen und Lehrkräfte oft viel Geld, Jahr für Jahr. Merici geht den anderen Weg:
kostenlos und mit offenem Quellcode, für alle Schulen. Das klappt, wenn viele ein kleines Stück beitragen. Jede Idee und jede
Rückmeldung aus dem Unterricht macht Merici für alle besser.

**Weitere Fächer? Sehr gern.** Der Kern ist nicht an ein Fach gebunden: Klassen, Hausaufgaben, Lernstand, Rückmeldung und
Challenges funktionieren überall gleich. Deutsch, Englisch, Chemie, Biologie oder Erdkunde wären technisch kein Problem.
Selbst konzentriere ich mich erst einmal auf Mathe, Physik und Informatik. Wer Lust auf sein Fach hat: Lass es uns
zusammen angehen.

**Dezentral betrieben, gemeinsam gepflegt.** Jede Schule betreibt Merici auf ihrem eigenen Server, die Daten bleiben vor
Ort. Aufgaben und Verbesserungen pflegen wir gemeinsam in diesem Repository. Das Ziel: Neue Übungen und bessere
Rückmeldungen kommen als Update zu allen Schulen, einfach einzuspielen oder ganz automatisch. Daran arbeiten wir noch,
und genau dafür braucht es viele Köpfe.

**So kannst du helfen**

- **Einfach schreiben:** Eine Idee, ein Wunsch, etwas, das dir wichtig ist? Eine Nachricht an
  [@mathemenschen auf Instagram](https://www.instagram.com/mathemenschen/) oder eine Mail an kontakt@mathemensch.de genügt.
  Ein Satz reicht, kein Konto und keine Vorkenntnisse nötig.
- **Im Unterricht ausprobieren:** Lass eine Klasse mit Merici üben (Demo-Zugang anfragen) und erzähl, was gut lief und wo
  es hakt.
- **Typische Fehler beschreiben:** Welche Fehler machen Kinder bei einem Thema wirklich, und wie würdest du sie erklären?
  Daraus werden Rückmeldungen, die genau zum Fehler passen.
- **Fehler melden:** Welche Aufgabe, welche Eingabe, was hat die App gesagt, was wäre besser gewesen? Per Nachricht oder als
  [Issue](https://github.com/Loewe1000/merici/issues). Bitte keine Namen von Kindern hineinschreiben.
- **Ein Fach anstoßen:** Sammle mit uns, welche Übungen in deinem Fach am meisten helfen würden. Die ersten Aufgaben bauen wir
  gemeinsam.
- **Mitprogrammieren:** Eine Rückmeldung verbessern, einen Generator ausbauen, ein neues Fach anlegen oder beim Update-Weg
  für Schulen helfen. Wie das geht, steht unter [Für Entwickler:innen](#für-entwicklerinnen) und in
  [CONTRIBUTING.md](CONTRIBUTING.md).
- **Weitersagen:** Erzähl im Kollegium oder in der Fachgruppe von Merici. Jede Schule, die mitmacht, macht Merici für alle
  besser.

## Für Lehrkräfte

**Was du im Unterricht damit machen kannst**

- **Hausaufgaben und freies Üben:** Übungen mit Startstufe und Frist an Klassen oder einzelne Kinder verteilen, Aufgabenserien
  und Trainingspläne zusammenstellen.
- **Sehen, wo es hakt:** Die Klassenübersicht sagt unter „Jetzt wichtig“, was zu tun ist. Ein Tipp auf das Lernstand-Raster
  zeigt den Verlauf eines Kindes mit jeder Übungsrunde.
- **Übungsseiten zur Klassenarbeit:** öffentliche Checklisten („Ich kann …“) mit Link und QR-Code. Geübt wird ohne Konto,
  gespeichert wird nichts.
- **Tests ohne Note:** kurze Tests und Ersatzleistungen ohne Rückmeldung während des Tests, mit Auswertung für die Lehrkraft
  ([Testmodus](apps/merici-mathe/docs/TEST-MODUS.md)).
- **Challenges und Lob:** Teams in der Klasse und „Klasse gegen Klasse“, freiwillig und ohne Bloßstellung einzelner Kinder
  ([Challenges](packages/kern/docs/CHALLENGES.md)). Lob und Rückmeldungen gezielt an einzelne Kinder schicken.
- **Eigene Übungen** in der Aufgaben-Werkstatt schreiben, testen und freigeben.

<table>
  <tr>
    <td width="55%" valign="top"><img src="docs/screenshots/klasse-uebersicht.webp" alt="Klassenübersicht mit „Jetzt wichtig“, Wochenverlauf und „Gerade aktiv“"><br><sub>Klassenübersicht mit „Jetzt wichtig“, Woche und „Gerade aktiv“</sub></td>
    <td width="45%" valign="top" rowspan="2"><img src="docs/screenshots/kind-startseite.webp" alt="Startseite eines Kindes mit Team-Challenge, Klasse gegen Klasse und „Dein nächster Schritt“"><br><sub>Das sieht das Kind: „Dein nächster Schritt“, Team-Challenge und Klasse gegen Klasse</sub></td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/screenshots/lernstand-raster.webp" alt="Lernstand-Raster einer Klasse mit vier Ständen je Kind und Übung"><br><sub>Lernstand je Kind und Übung in vier Ständen</sub></td>
  </tr>
</table>
<sub>Alle Bilder zeigen Beispieldaten mit ausgedachten Namen.</sub>

**Wie kommt Merici an meine Schule?** Merici läuft auf einem Server der Schule oder des Schulträgers, betreut zum Beispiel von
der Schul-IT ([Selbst betreiben](#selbst-betreiben)). Das Wichtigste für die Entscheidung:

- **Anmeldung über das Schulkonto:** Single Sign-on über OpenID Connect (IServ, Microsoft, Google, Keycloak, Moodle), in der
  Verwaltung einzurichten und zu testen. Klassen kommen aus den Gruppen, Kinder können sich auch mit QR-Anmeldekarten anmelden
  ([Anleitung](packages/kern/docs/ANMELDUNG.md)).
- **Datenschutz:** Gespeichert werden Name, Rolle, Klassen, Zuweisungen, Übungsrunden und der Lernstand. Keine Passwörter.
  Lösungsprotokolle sehen nur Lehrkräfte der Klasse, sie werden nach einem Jahr gelöscht (einstellbar).
- **Inhalte:** Die Mathematik ist am Kerncurriculum Niedersachsen orientiert, in eigener Gliederung. Merici ersetzt kein
  Schulbuch und keinen Lehrplan.

**Mitmachen ohne Programmieren:** Gerade die Erfahrung aus dem Unterricht ist am wertvollsten. Wie du helfen kannst, steht
unter [Gemeinsam statt teuer](#gemeinsam-statt-teuer).

## Für Entwickler:innen

**Technik:** TypeScript überall, React 19 und Vite, Hono auf Node.js, SQLite über `node:sqlite`, npm-Workspaces, im Betrieb ein
Docker-Container für alle Fächer (oder einer je App).

**So entsteht eine Aufgabe.** Inhalte sind gegliedert in Jahrgang, Kapitel, Abschnitt und Block; ein Block übt genau eine
Kompetenz. Zu jedem Block gehört ein Generator, der aus einem Zufallswert eine Aufgabe in drei Stufen erzeugt, mit Lösung,
Tipps, Lösungsweg und Hinweisen auf typische Fehler. Gleicher Wert, gleiche Aufgabe: Ein Selbsttest prüft jeden Generator
auf Korrektheit, Vielfalt und Stufen.

```sh
cd apps/merici-mathe
npx tsx scripts/dump-tasks.ts runden-stelle    # Aufgaben eines Blocks als Text lesen
npx tsx src/content/selftest.ts --changed      # nur geänderte Blöcke prüfen
```

**Aufbau des Repositorys**

| Ordner | Inhalt |
|---|---|
| [`packages/kern`](packages/kern/README.md) | Plattform: Server (Anmeldung, Klassen, Rechte, Verteilen, Lernstand, Lob, Challenges) und Oberfläche |
| [`packages/luecken`](packages/luecken/README.md) | Aufgabenformat aller Fächer: Inhaltsmodell, Prüfung, Tastenfelder, Darstellungen, Aufgaben-Werkstatt |
| [`packages/kurse`](packages/kurse/README.md) | Kurse mit Levels (Programmieren, im Browser geprüfte Simulationen) |
| [`apps/merici-mathe`](apps/merici-mathe/README.md) | Mathematik, Klasse 5 bis 13 |
| [`apps/merici-physik`](apps/merici-physik/README.md) | Physik mit interaktiven Simulationen |
| [`apps/merici-informatik`](apps/merici-informatik/README.md) | Informatik: Kodierungen und Programmierkurse |
| [`docs`](docs/GEMEINSAMER-KERN.md) | Architektur der gemeinsamen Plattform |

**Gute Einstiege:** einen Fehler in einer Rückmeldung beheben, einen Generator verbessern, eine neue Darstellung in
`packages/luecken` bauen oder ein neues Fach anlegen. Ein Fach meldet sich über kleine Weichen-Dateien `*.app.ts(x)` beim
Kern an, ohne dass der Kern etwas aus der App importiert ([Liste der Weichen](packages/kern/README.md)). Als Vorlage eignen
sich `apps/merici-informatik` und `apps/merici-physik`.

**Zeichen und Fachfarben** stehen in [`branding/faecher.mjs`](branding/faecher.mjs); `node branding/icons-bauen.mjs` baut daraus die Symbole aller Apps (braucht Chrome).

Vor einem Pull Request bitte [CONTRIBUTING.md](CONTRIBUTING.md) lesen; dort stehen die Prüfungen und die Stilregeln.
Alle Prüfungen einer App: `npm run check:mathe`, `npm run check:physik`, `npm run check:informatik`.

<details>
<summary><b>Mehrere Apps gleichzeitig starten</b></summary>

Alle drei Apps benutzen standardmäßig Port 8787 für den Server; Vite weicht für die Oberfläche selbst auf einen freien Port
aus. Sollen mehrere Apps zugleich laufen, bekommt jeder Server einen eigenen Port, zum Beispiel
`PORT=8788 npm run dev:physik` (Vite leitet dann an diesen Port weiter).

</details>

## Selbst betreiben

Empfohlen: alle Fächer in **einem** Docker-Container ([`apps/merici-alle`](apps/merici-alle/README.md)) unter einer
Adresse, die Fächer unter `/mathe/`, `/physik/` und `/informatik/`, auf `/` die Fachauswahl. Jedes Fach hat darin einen
eigenen Node-Server und eine eigene SQLite-Datei im Volume `/data`.

<details>
<summary><b>Schritte für den Betrieb</b></summary>

1. **Konfiguration:** `apps/merici-alle/.env.example` nach `.env` kopieren und anpassen (`PUBLIC_URL` ohne Fach,
   `SESSION_SECRET`, Anmeldung). Jede Einstellung gilt für alle Fächer; für nur ein Fach das Fach mit zwei Unterstrichen
   davor, z. B. `MATHE__ADMIN_ACCOUNTS=…`. Die `.env` gehört nicht ins Repository. Ohne Anbieter gibt es in Produktion
   keine Demo-Anmeldung, außer mit `DEMO_MODE=true`.
2. **Bauen und starten** aus dem Wurzelordner des Repositorys:

   ```sh
   docker compose -p merici -f apps/merici-alle/docker-compose.yml --env-file ../.env up -d --build
   ```

   Die Compose-Datei erwartet `.env` und den Ordner `data/` eine Ebene über dem Checkout (siehe Kommentar am Dateianfang).
   Der Container `merici` ist nur lokal erreichbar (`127.0.0.1:8787`, änderbar mit `MERICI_PORT`); davor gehört ein
   Reverse-Proxy mit HTTPS für die ganze Domain. `/healthz` meldet, ob alle Fächer antworten.
3. **Einrichten:** Beim ersten Start schreibt jedes Fach einen Einrichtungslink ins Protokoll (`docker logs merici`). Die
   Anmeldung richtest du danach in der Verwaltung jedes Fachs ein oder über die `.env`; beim Anbieter je Fach eine
   Redirect-URI eintragen, z. B. `https://merici.meine-schule.de/mathe/auth/iserv/callback`.
4. **Skripte für ein Fach** (z. B. Passwort zurücksetzen) laufen über `fach.mjs`:
   `docker exec -it merici node fach.mjs mathe admin-reset-password <anmeldename>`.
5. **Sicherung:** Die Datenbank eines Fachs ist eine SQLite-Datei in `data/` (`mericimathe.sqlite`, `angelektron.sqlite`,
   `nutrotto.sqlite`); ohne Docker sichert `server/backup.ts` sie im laufenden Betrieb.

**Alternative: jedes Fach einzeln.** Wer je Fach eine eigene Adresse möchte, betreibt jede App als eigenen Container,
z. B. `docker compose -p mericimathe -f apps/merici-mathe/docker-compose.yml --env-file ../.env up -d --build` mit der
Vorlage `apps/<app>/.env.example`. Deploy per SSH: `deploy.example.env` nach `deploy.local.env` kopieren und ausfüllen
(`apps/<app>/scripts/deploy-schulserver.sh`, alle Apps auf einmal: `scripts/deploy-alle.sh`; Schalter `ALLOW_DIRTY=1`,
`SKIP_CHECK=1`). Die Datei `deploy.local.env` wird nicht eingecheckt.

</details>

Anleitungen: [Betrieb in einem Container](apps/merici-alle/README.md) · [Anmeldung und Datenschutz](packages/kern/docs/ANMELDUNG.md) · [Betrieb eines einzelnen Fachs mit Docker](apps/merici-mathe/docs/DEPLOY-SYNOLOGY.md) · [E-Mail-Benachrichtigungen](packages/kern/docs/EMAIL.md)

## Warum „Merici“?

Der Name erinnert an Angela Merici (1474 bis 1540). Sie gründete 1535 in Brescia die Gemeinschaft der Ursulinen, die sich
besonders der Bildung von Mädchen widmete, damals alles andere als selbstverständlich. Ihr Gedanke, jedem Menschen
zuzutrauen, mit guter Begleitung selbst weiterzukommen, ist auch der Gedanke dieser Plattform.

## Lizenzen

Merici ist für alle Schulen kostenlos und soll es bleiben. Niemand darf es verkaufen.

- Quellcode: PolyForm Noncommercial 1.0.0, siehe [LICENSE](LICENSE). Nutzen, ändern und weitergeben ist erlaubt, nur nicht
  kommerziell. Dienstleister dürfen Merici im Auftrag einer Schule gegen Bezahlung betreiben (Zusatz am Ende der Datei).
- Crypto-Castle (`packages/crypto-castle`, Teil von Merici Informatik): Code und Inhalte ganz unter CC BY-NC-SA 4.0, nach einer Vorlage
  von Tobias Fuchs und Dr. Wolfgang Pfeffer. Der Zusatz für bezahlte Dienstleister gilt dafür nicht, siehe [LICENSE](packages/crypto-castle/LICENSE).
- Inhalte (Aufgaben-Kataloge, Rückmeldetexte, Dokumentation, Bilder): CC BY-NC-SA 4.0, siehe [LICENSE-CONTENT.md](LICENSE-CONTENT.md).
- Schriften und Bibliotheken: eigene Lizenzen, siehe [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
- Fassungen vor dem Lizenzwechsel im Dezember 2026 standen unter MIT (Code) und CC BY-SA 4.0 (Inhalte). Für diese alten Fassungen gilt das weiter.
- Herkunft der Bilder: [BILDER-HERKUNFT.md](BILDER-HERKUNFT.md).
