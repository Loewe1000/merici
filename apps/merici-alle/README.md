# Merici in einem Container

Mathe, Physik und Informatik laufen in einem Container unter einer Adresse:

| Adresse | Inhalt |
|---|---|
| `https://merici.meine-schule.de/` | Fach wählen |
| `https://merici.meine-schule.de/mathe/` | Merici Mathe |
| `https://merici.meine-schule.de/physik/` | Merici Physik |
| `https://merici.meine-schule.de/informatik/` | Merici Informatik |
| `https://merici.meine-schule.de/musik/` | Merici Musik (nur mit `FAECHER=…,musik`; auf der Startseite klein unter „Im Aufbau“, solange `FAECHER_IM_AUFBAU` es nennt) |

Die Schul-IT braucht also eine Domain, ein Zertifikat und eine Regel im Reverse-Proxy. Die einzelnen Container
(`apps/merici-mathe` usw.) gibt es weiter; wer schon je Fach eine eigene Adresse hat, muss nichts ändern.

## Startseite

`start/index.html`: ein Logo, der Gruß und je Fachart eine Spalte („Sprachen“, „Mathe und Naturwissenschaften“, „Musik und Gesellschaft“) mit
einem farbigen Knopf je Fach, am Telefon untereinander. Der Verteiler baut sie beim Ausliefern (`startseiteFaecherTeile` in `faecher.mjs`):
Nicht laufende Fächer und leere Gruppen fallen weg, die Spaltenzahl folgt den übrigen Gruppen. Angemeldet sind Fächer ohne Konto weiße Knöpfe
mit farbigem Rand. Die Knopffarbe ist `feld` in `branding/faecher.mjs` und steht im HTML am Knopf; ein neues Fach braucht dort einen Eintrag
und in `start/index.html` einen Knopf in genau einer Gruppe (prüft `fach-zeichen.test.ts`).

## So ist es gebaut

- Ein Prozess: `verteiler.mjs` startet jedes Fach als Worker-Thread (`fach-worker.mjs`, intern auf 8801 bis 8809, nur für Tests mit `FACH_PORT_BASIS` verschiebbar) und leitet
  nach dem Pfad weiter: `/mathe/api/me` geht als `/api/me` an den Mathe-Server. Stürzt ein Fach ab, startet er es neu.
- Jede App bekommt als `PUBLIC_URL` die Adresse mit ihrem Fach (`…/mathe`). Daraus ergeben sich Anmelde-Adressen,
  Links in Mails und das `<base>` in der Oberfläche (`packages/kern/server/basis.ts`, `packages/kern/src/basis.ts`).
- Eine Datenbank für alle Fächer: `data/merici.sqlite`. Jedes Fach hat darin eigene Tabellen (`mathe__users`, `physik__users` …),
  Konten, Klassen und Einstellungen sind je Fach getrennt, genau wie bei einzelnen Containern.
- Beim Start prüft der Verteiler den Datenordner (`startentscheidung.mjs`) und lässt dann jedes Fach nacheinander sein
  Datenbankschema anheben, bevor Anfragen ankommen. Stimmt etwas mit den Daten nicht, startet er nicht und sagt warum.
- Auf `/` liegt die Fach-Auswahl (`start/`). Alte Links ohne Fach (`…/#/tp/ausprobieren`) leitet sie ins
  `STANDARD_FACH` weiter.
- `/healthz` meldet die Phase (`pruefen`, `schema`, `laeuft`) und ob alle Fächer antworten. WebSockets nutzt kein Fach, der Verteiler lehnt sie ab.

## Einrichten

Am einfachsten mit dem fertigen Image, ohne Git und ohne Build, auf Wunsch mit automatischen Updates:
[installation/README.md](installation/README.md).

Selbst bauen aus dem Quelltext:

```bash
mkdir -p /srv/docker/merici && cd /srv/docker/merici
git clone https://github.com/Loewe1000/merici.git app
cp app/apps/merici-alle/.env.example .env     # anpassen: PUBLIC_URL, SESSION_SECRET, Anmeldung
mkdir data
cd app
docker compose -p merici -f apps/merici-alle/docker-compose.yml --env-file ../.env up -d --build
```

Oder vom eigenen Rechner aus per SSH, z. B. auf eine Synology: `scripts/deploy-merici-alle.sh` lädt den letzten Commit
hoch, baut ihn als Kandidat (der laufende Container bleibt so lange stehen), sichert die Datenbank, tauscht den Container aus,
wartet, bis jedes Fach unter `/<fach>/api/config` antwortet, und zeigt die Einrichtungslinks. Einstellungen
(`MERICI_ALLE_HOST`, `MERICI_ALLE_REMOTE_DIR`) in `deploy.local.env`, Vorlage `deploy.example.env`; auf dem Host muss nur
die `.env` mit `PUBLIC_URL` (und am besten `SESSION_SECRET`) liegen. Den Besitzer von `data/` trägt das Skript als
`MERICI_UID`/`MERICI_GID` ein, falls die Werte fehlen. Gesichert wird im laufenden Betrieb mit `merici-daten sichern`
(seitengenau, danach geprüft), bei gestopptem Container die Datei samt `-wal` und `-shm`, nie eine halbe Datei.

Auf dem eigenen Server mit den bisherigen einzelnen Fach-Containern übernimmt `scripts/deploy-merici.sh` die Umstellung
(siehe „Umzug von einzelnen Containern“ unten) und danach die Updates.

Der Reverse-Proxy leitet die ganze Domain an `127.0.0.1:8787` (oder `MERICI_PORT`). Beispiel Caddy:

```
merici.meine-schule.de {
    reverse_proxy 127.0.0.1:8787
}
```

Beim ersten Start schreibt jedes Fach einen Einrichtungslink ins Protokoll (`docker logs merici`), z. B.
`[mathe] [einrichtung] … https://merici.meine-schule.de/mathe/einrichtung#token=…`.

Für jedes Fach einen eigenen Anmeldenamen wählen (z. B. `mathe-admin`, `physik-admin`). Alle Fächer liegen unter einer
Adresse, für den Passwortmanager ist das eine Website.

### Skripte für ein Fach

`fach.mjs` startet ein Skript aus `packages/kern/scripts` mit der Umgebung eines Fachs (seine Datenbank, seine Adresse,
die `FACH__`-Variablen), genau wie der Verteiler den Fach-Server startet:

```bash
docker exec -it merici node fach.mjs mathe admin-reset-password <anmeldename>   # Passwort vergessen
docker exec merici node fach.mjs informatik vapid-keys                          # feste Schlüssel für Mitteilungen
```

### Anmeldung mit dem Schulkonto

Ein OpenID-Connect-Client reicht. Im IServ (oder beim anderen Anbieter) alle drei Redirect-URIs eintragen:

```
https://merici.meine-schule.de/mathe/auth/iserv/callback
https://merici.meine-schule.de/physik/auth/iserv/callback
https://merici.meine-schule.de/informatik/auth/iserv/callback
```

Mit `OIDC_GEMEINSAMER_CALLBACK=an` (Standard `aus`) genügt **eine** Redirect-URI für alle Fächer, am Wurzelpfad ohne Fach:

```
https://merici.meine-schule.de/auth/iserv/callback
```

`PUBLIC_URL` ist die Adresse ohne Fach. Der Verteiler liest das Fach aus dem Anfang des `state` (`mathe.<Zufall>`), prüft es gegen die laufenden
Fächer und reicht die Anfrage intern an `/<fach>/auth/iserv/callback` weiter; fehlt das Fach oder ist es unbekannt, antwortet er mit einer neutralen
Seite (400). Gilt für alle Fächer gleich (kein Fach-Präfix, sonst bricht der Start ab), wirkt nach einem Neustart.

## Einstellungen

Alle Variablen der einzelnen Apps (`apps/merici-mathe/.env.example`) gelten für alle Fächer. Für nur ein Fach das
Fach mit zwei Unterstrichen davor setzen, z. B. `MATHE__ADMIN_ACCOUNTS=…` oder `INFORMATIK__CLASS_GROUP_PATTERN=…`.

| Variable | Bedeutung |
|---|---|
| `PUBLIC_URL` | Adresse ohne Fach, z. B. `https://merici.meine-schule.de` |
| `FAECHER` | welche Fächer laufen, Standard `mathe,physik,informatik`, Musik mit `…,musik`; Sprachfächer (im Aufbau): `deutsch`, `englisch`, `franzoesisch`, `spanisch`, `latein` |
| `FAECHER_NUR_ADMIN` | Fächer, die nur Plattform-Admins sehen und erreichen, Standard (nicht gesetzt) die fünf Sprachfächer, leer = keine Sperre, ohne Fach-Präfix; siehe „Fächer nur für Plattform-Admins“ |
| `FAECHER_IM_AUFBAU` | laufende Fächer, die die Startseite nur klein im Fuß zeigt („Im Aufbau“), Standard `musik`; leer = alle als Knopf in ihrer Gruppe |
| `STANDARD_FACH` | Ziel alter Links ohne Fach, Standard: das erste Fach |
| `KONTO_SCHICHT` | gemeinsames Konto über die Fächer (Tabellen `konto__*`, Personen, Zuordnungen), Standard `aus`; gilt für alle Fächer gleich (ohne Fach-Präfix, `MATHE__KONTO_SCHICHT` bricht den Start ab), wirkt erst nach Neustart des Containers und nur mit mindestens zwei Fächern in `FAECHER`. Der Verteiler setzt `FAECHER` und die internen Ports der laufenden Fächer (`FACH_PORTS`, Form `mathe:8801,physik:8802`, nicht einzustellen) sowie die Fächer mit Konto-Sitzung (`KONTO_SITZUNG_FAECHER`, nicht einzustellen) in jeder Fach-Umgebung ausdrücklich |
| `KONTO_SITZUNG` | Konto-Sitzung (ein Cookie für alle Fächer), Standard `aus`, braucht `KONTO_SCHICHT`. Je Fach einstellbar (`MATHE__KONTO_SITZUNG=an`). Dauer in Tagen: `KONTO_SESSION_DAYS` (gleitend, 1 bis 365, Standard 30, ohne Fach-Präfix). Damit gibt es auch die Merici-App als Ganzes: `/manifest.webmanifest` und `/sw.js` an der Wurzel, Mitteilungen aus allen Fächern auf der Startseite (Schlüssel aus `KONTO_CODE_GEHEIMNIS`, ohne es keine Mitteilungen der Merici-App) und „Benachrichtigungen“ in „Mein Konto“ (dort nur Fächer mit Konto-Sitzung, die übrigen mit Hinweis). Ein neues `KONTO_CODE_GEHEIMNIS` (oder ein neues `SESSION_SECRET`, wenn es daraus abgeleitet ist) ergibt neue Schlüssel: Anmeldungen mit dem alten Schlüssel fallen vor dem nächsten Versand weg, jedes Gerät meldet sich beim nächsten Öffnen der Startseite von selbst neu an und bekommt bis dahin nichts. „Abmelden“ beendet in Fächern mit `KONTO_SITZUNG=an` die Konto-Sitzung dieses Browsers in allen Fächern, andere Geräte bleiben angemeldet; „Überall abmelden“ setzt zusätzlich eine Abmelde-Marke für die Person (alle Geräte). In Fächern ohne Konto-Sitzung endet wie vorher nur die Fach-Sitzung dieses Browsers. **Deckel für alte Fach-Sitzungen:** Der erste Start mit `KONTO_SITZUNG=an` merkt sich je Fach den Tag (`konto__meta`, Schlüssel `einschaltstichtag:<fach>`). 30 Tage danach gelten gleitende Fach-Sitzungen, die vor diesem Tag angelegt wurden und deren Person noch keine Zuordnung hat, obwohl eine möglich wäre (IServ-Anmeldung mit `sub` oder `iserv_uuid`), nicht mehr; die Person meldet sich einmal neu an. Demo-, lokale und Code-Sitzungen bleiben unberührt |
| `KONTO_LEERLAUF_MINUTEN` | Abmelden nach Inaktivität: so viele Minuten ohne Eingabe (ganze Zahl von 1 bis 1440), Standard leer oder `0` = aus, ohne Fach-Präfix, wirkt nur in Fächern mit `KONTO_SITZUNG=an`. Gilt im Browser ohne den Haken „Auf diesem Gerät angemeldet bleiben“, für IServ-Anmeldung und Anmeldecode. Mit Haken und in der installierten App bleibt es bei `KONTO_SESSION_DAYS`. Beim Einschalten beginnt die Frist laufender Anmeldungen mit ihrer nächsten Anfrage. Nur mit einem Stand einschalten, der die Frage „Bist du noch da?“ in allen Fächern mitbringt: Offene Tabs mit einem älteren Stand melden keine Eingaben, dort endet die Anmeldung auch bei laufender Arbeit. Empfohlen zusammen mit `OIDC_NACH_ABMELDEN`. Einzelheiten: `packages/kern/docs/ANMELDUNG.md`, „Abmelden nach Inaktivität“ |
| `KONTO_CODE_GEHEIMNIS` | Schlüssel für die Anmeldecodes, die Merici-Karten und die Mitteilungen der Merici-App, mindestens 32 Zeichen, ohne Fach-Präfix. Erzeugen mit `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`; `env-zusammenfuehren.mjs` legt bei der Umstellung eines an, wenn keine Quelle eines hat. Fehlt es, leitet Merici es aus `SESSION_SECRET` ab (Warnung im Log); mit `KONTO_SCHICHT=an` und `KONTO_SITZUNG=an` (global oder in einem Fach) bricht der Start dann ab, `deploy-merici-alle.sh` prüft das vor dem Bau. **Nie ändern:** ein neuer Wert macht alle Karten und offenen Codes ungültig |
| `OIDC_NACH_ABMELDEN` | nach „Abmelden“ fragt der Anmeldeanbieter beim nächsten Anmelden in diesem Browser wieder nach dem Passwort: `login` (Parameter `prompt=login`) oder `max_age` (`max_age=0`), Standard `aus`, ohne Fach-Präfix, wirkt nur mit `KONTO_SCHICHT`. Vor dem Einschalten im Testsystem prüfen, ob IServ den Parameter beachtet. Ohne den Schalter bleibt die IServ-Sitzung im Browser bestehen; „Mein Konto“ weist beim Abmelden darauf hin (geteilte Geräte: auch bei IServ abmelden) |
| `KONTO_ADMIN_UUIDS` | Plattform-Admins: `iserv_uuid`-Werte (nie Anmeldenamen) durch Komma oder Leerzeichen getrennt, ohne Fach-Präfix, wirkt nach Neustart. Leer: keine Plattform-Admins. Sie verknüpfen Fach-Personen von Hand, führen zusammen, trennen, sperren und lösen Zweifelsfälle. Eine Änderung wirkt erst, wenn der Container neu angelegt ist (`docker compose … up -d --no-build`, ein bloßes `restart` liest die `.env` nicht). Ab zwei Werten verlangen heikle Vorgänge eine zweite Person (24 Stunden Frist), bei einem Wert entfällt sie ausdrücklich und das Audit vermerkt es |
| `KONTO_VERWALTUNG` | fachunabhängige Verwaltung unter `<PUBLIC_URL>/verwaltung/`, Standard `aus`, ohne Fach-Präfix (mit `MATHE__KONTO_VERWALTUNG` bricht der Start ab). Wirkt nur mit `KONTO_SCHICHT`, mindestens zwei Fächern und einem Fach mit `KONTO_SITZUNG=an` (dasselbe Fach wie die Merici-App an der Wurzel). Dann leitet `/verwaltung` auf `/verwaltung/` um, der Verteiler reicht die Seite, `/verwaltung/api/…`, `/verwaltung/auth/…` (Anmeldung über IServ mit Rückkehr in die Verwaltung) und Dateien an dieses Fach weiter, andere Pfade unter `/verwaltung/` antworten mit 404. Bei Konto-Sitzung zeigen die Fach-Apps Admins den Hinweis „Schulweite Einstellungen: Verwaltung“; die Reiter „Konten“, „Ferien“ und „Version“ entfallen im Fach. Konten stehen dort auch für Fach-Admins (Personen ihrer Fächer suchen und trennen), die Version nur für Plattform-Admins. Wer nur im Fach angemeldet ist (Notfallzugang), behält „Konten“ und „Version“ im Fach. Ohne Konto-Sitzung antwortet jede Route unter `/api/verwaltung/` mit 401 oder 403. Dazu kommt ein MCP-Server für alle Fächer unter `<PUBLIC_URL>/mcp` (nur POST, eigene Schlüssel `mmg_…` aus „Mein Zugang“, Anleitung in `apps/merici-mathe/docs/MCP.md`); die Zugänge `/<fach>/mcp` bleiben. Ein Fach nimmt nur teil, wenn dort `MCP_ENABLED` an ist. Ohne den Schalter antworten `/verwaltung` und `/mcp` wie vorher mit 404 |
| `KONTO_UEBERSICHT`, `KLASSENLEHRKRAFT_BESTAETIGUNG`, `KONTO_KLASSENGRUPPEN` | Klassenleitung, Standard aus (siehe `packages/kern/docs/ANMELDUNG.md`, Abschnitt „Klassenleitung“). Gesprächsbögen, Klassenblatt für den Elternabend, Seite „Schuljahr“ und Änderungsprotokoll gibt es nur mit `KONTO_UEBERSICHT` und `KONTO_VERWALTUNG` zusammen |
| `KONTO_MCP_ABLAUF` | MCP-Schlüssel laufen 90 Tage nach der letzten Benutzung ab, ein neuer entsteht nur nach einer Anmeldung, die höchstens 15 Minuten zurückliegt. Standard `aus`, unabhängig von `KONTO_SCHICHT`. Ein Schlüssel eines Fachs gilt immer nur für sein Fach (`/<fach>/mcp`). Der Ablauf gilt ebenso für die Schlüssel für alle Fächer (`/mcp`, mit `KONTO_VERWALTUNG`); dort ist die frische Anmeldung immer nötig |
| `OIDC_GEMEINSAMER_CALLBACK` | eine einzige Redirect-URI beim Anmeldeanbieter für alle Fächer (`PUBLIC_URL/auth/iserv/callback`, siehe „Anmeldung mit dem Schulkonto“), Standard `aus`; gilt für alle Fächer gleich (ohne Fach-Präfix, `MATHE__OIDC_GEMEINSAMER_CALLBACK` bricht den Start ab), wirkt nach Neustart. Ohne den Schalter bleibt alles wie bisher (eine Redirect-URI je Fach) |
| `KONTO_INTERN` | nicht einzustellen: Zufallsgeheimnis für die internen Kennzahlen-Routen der Fächer (`/api/konto/kennzahlen/…`, Header `x-konto-intern`). Der Verteiler erzeugt es bei jedem Start, setzt es in jede Fach-Umgebung und entfernt den Header aus Browser-Anfragen; Browser-Anfragen an diese Pfade (auch `/<fach>/…`, auch über den Referer-Rückfall) beantwortet er mit 404. Mit `MATHE__KONTO_INTERN` bricht der Start ab; ein Wert in der `.env` gilt nie. Die Routen antworten außerdem nur mit `KONTO_UEBERSICHT` |
| `FACH_PORT_BASIS` | nur für Tests: erster interner Fach-Port (Mathe, danach die übrigen Fächer je +1), Standard 8801. Im Betrieb nicht setzen; parallele Testläufe auf einem Rechner geben jedem Verteiler einen eigenen Block |
| `TRUST_PROXY_HOPS` | Proxys vor dem Container, Standard 1 (der Verteiler zählt sich selbst dazu) |
| `MERICI_PORT`, `MERICI_UID`, `MERICI_GID`, `MERICI_NAME` | Port, Besitzer von `data/`, Name des Containers |

### Hinweise für den Betrieb

- **Merge auf main heißt Deploy:** Mit `NACHT_DEPLOY_MERICI=an` liefert der Nacht-Deploy jeden Stand von main aus. Konto-Änderungen erst
  mergen, wenn sie ausgeliefert werden dürfen, und an Tagen mit Konto-Schritten den Nacht-Deploy ausschalten.
- **Schalter wirken nach dem Neuanlegen:** Alle Konto-Schalter (`KONTO_*`, `OIDC_*`) liest der Container beim Start aus der `.env`. Ein
  `docker restart` reicht nicht, es braucht `docker compose -p merici … up -d --no-build`.
- **Anmeldeanbieter:** Die Konto-Schicht verknüpft nur Anmeldungen über den IServ aus der `.env` (`ISERV_*`). Wer sich über einen
  Anbieter aus der Verwaltung eines Fachs anmeldet (Kennung `sso:` oder Zeile in `user_identities`), bekommt keine Zuordnung, keine
  Klassenleitung und keinen Deckel; er bleibt bei seiner Fach-Sitzung. Fehlt einem Fach bei `KONTO_SCHICHT=an` der IServ aus der `.env`
  (`ISERV_URL` oder `OIDC_ISSUER`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`, mit oder ohne Fach-Präfix), meldet der Verteiler das beim Start
  mit einer Warnzeile. `OIDC_GEMEINSAMER_CALLBACK` ändert die Redirect-URI: vor dem Einschalten die
  neue URI beim Anbieter eintragen, die alten bis zum Ende stehen lassen. Für einen anderen Anbieter als IServ gilt dasselbe.
- **Reverse-Proxy:** Plesk muss `Host` unverändert durchreichen und `X-Forwarded-Host` selbst setzen, also einen Kopf `X-Forwarded-Host`
  aus der Anfrage des Browsers **überschreiben, nie durchreichen**. Der Verteiler übernimmt einen vorhandenen Kopf (`??=` in `verteiler.mjs`),
  und die Herkunftsprüfung für Formulare und der Rückfall über den Referer nehmen den Host aus diesem Kopf als eigene Adresse an. In nginx
  (Plesk, „Zusätzliche nginx-Anweisungen“) heißt das `proxy_set_header X-Forwarded-Host $host;`. Einmal vor dem Einschalten der Schicht
  gegen die Produktion prüfen: `curl -s -o /dev/null -w '%{http_code}\n' -X POST -H 'Origin: https://boese.example' -H 'X-Forwarded-Host: boese.example' -H 'Content-Type: application/json' -d '{}' https://<adresse>/mathe/api/logout`
  muss `403` liefern (mit durchgereichtem Kopf käme `200`). Hinter einem zweiten Proxy `TRUST_PROXY_HOPS` erhöhen.
- **Konto-Schema Stand 2 (Schuleinstellungen):** Der erste Start mit dieser Version legt `konto__schul_einstellung` an und hebt
  `schema_version` in `konto__meta` auf 2, sobald die Konto-Schicht läuft, auch ohne `KONTO_VERWALTUNG`. Ein älteres Image bricht danach
  beim Start in allen Fächern mit „Konto-Schema steht auf Version 2“ ab. Ein Zurück auf das vorige Image geht also nur, wenn man vorher im
  Stillstand `UPDATE konto__meta SET value = '1' WHERE key = 'schema_version'` ausführt (die neue Tabelle darf bleiben, der alte Code kennt sie nicht).
- **Konto-Schema Stand 3 (Einstellungen der Personen):** Der erste Start mit dieser Version legt `konto__person_einstellung` an und hebt
  `schema_version` auf 3 (wie bei Stand 2 auch ohne `KONTO_VERWALTUNG`). Zurück auf ein Image mit Stand 2 nur nach
  `UPDATE konto__meta SET value = '2' WHERE key = 'schema_version'` im Stillstand. Die Einstellungen stehen zusätzlich in `user_prefs` jedes Fachs;
  das alte Image liest dann wieder nur diese (Abweichungen je Fach und der Ton gehen dabei nicht verloren, sie wirken nur nicht).
- **Konto-Schema Stand 4 (MCP-Schlüssel für alle Fächer):** Der erste Start mit dieser Version legt `konto__mcp_schluessel` an und hebt
  `schema_version` auf 4 (auch ohne `KONTO_VERWALTUNG`). Zurück auf ein Image mit Stand 3 nur nach
  `UPDATE konto__meta SET value = '3' WHERE key = 'schema_version'` im Stillstand. Das alte Image kennt `/mcp` an der Wurzel nicht, die
  Schlüssel ruhen dann. Achtung: Es widerruft sie beim Sperren einer Person und beim Entzug der Rolle „MCP“ nicht. Vor einem späteren Wechsel
  zurück auf Stand 4 deshalb `UPDATE konto__mcp_schluessel SET revoked_at = datetime('now') WHERE revoked_at IS NULL` ausführen.
- **Handelnde Person im Protokoll des Kontos:** Der erste Start mit dieser Version ergänzt `konto__audit` um die leere Spalte `von_person_id`. `schema_version`
  bleibt 4, ein älteres Image mit Stand 4 läuft damit ohne Eingriff weiter: Es schreibt seine Einträge ohne handelnde Person („nicht erfasst“). Löscht es eine Person, bleibt deren
  Kennung als handelnde Person stehen, bis der Aufräumlauf der neuen Version sie leert.
- **Abmelden je Browser und nach Inaktivität:** Der erste Start mit dieser Version legt `konto__fach_sitzung` und `konto__abo_anmeldung` an und ergänzt
  `konto__sitzung` um `aktiv_am` und `geraet`, auch ohne `KONTO_LEERLAUF_MINUTEN`. `schema_version` bleibt 4, ein älteres Image mit Stand 4 läuft ohne
  Eingriff weiter. Es kennt die Frist nicht, und „Abmelden“ gilt dort wieder auf allen Geräten.
- **MCP für alle Fächer:** Der Verteiler reicht `<PUBLIC_URL>/mcp` an das Wurzel-Fach weiter, das die Fächer intern unter `/<fach>/mcp` fragt
  (Geheimnis `KONTO_INTERN` und signierter Beleg). Anfragen von außen mit `x-konto-intern` oder `x-konto-beleg` und der interne Pfad
  `/mcp-gesamt` antworten mit 404. Ein vorgeschalteter Proxy muss `/mcp` durchlassen. Ein Werkzeugaufruf darf bis zu 170 Sekunden dauern (Bilder
  erzeugen); ist die Lesefrist des Proxys kürzer, bricht er lange Aufrufe ab.
- **Einstellungen der Personen:** Mit `KONTO_VERWALTUNG` gelten Tastenfeld, Schriften, Formelschreibweise, Ton und gesehene Touren in allen
  Fächern mit `KONTO_SITZUNG=an` gemeinsam, je Fach abweichend einstellbar in „Mein Konto“. Beim ersten Lesen übernimmt das Konto je Einstellung
  den zuletzt geänderten Wert aus den Fächern (über die internen Routen). Ein Fach mit `KONTO_SITZUNG=aus` bleibt bei seinen eigenen Werten.
  Ist `KONTO_VERWALTUNG` oder `KONTO_SITZUNG` aus oder die Person gesperrt, wirkt nur `user_prefs`. Ist nur `KONTO_VERWALTUNG` aus oder die
  Person gesperrt, geht eine Wahl in einem Fach mit Konto-Sitzung trotzdem in die Konto-Zeile mit, damit nach dem Wiedereinschalten oder
  Entsperren nicht still der ältere Konto-Wert zurückkommt. Ein Fach mit `KONTO_SITZUNG=aus` schreibt nichts in die Konto-Zeile.
  Nach dem Zusammenführen zweier Personen läuft die Erstbefüllung für die Zielperson neu, wenn die weggeführte Person noch keine hatte; das
  wirkt sofort in allen Fächern, auch wenn das Werkzeug zusammenführt (die Merkzeile wird bei jedem Lesen aus der Tabelle gelesen).
- **Schuleinstellungen und Ferien:** Mit `KONTO_VERWALTUNG` lesen alle Fächer mit `KONTO_SITZUNG=an` Schulname, Ferien und die Vorgaben
  der Mitteilungen und E-Mails aus der Verwaltung („Einstellungen“). Ein Fach mit `KONTO_SITZUNG=aus` bleibt bei seinen eigenen Werten.
  Die Fach-Routen für den Ferien-Abruf antworten dann mit 409, der Reiter „Ferien“ fehlt im Fach. Bis ein Plattform-Admin unter
  „Einstellungen“ einmal „Für alle Fächer übernehmen“ drückt, gilt in jedem Fach weiter seine eigene Ferienliste; die Übernahme braucht
  ein erreichbares OpenHolidays. Nach dem Einschalten also gleich übernehmen und prüfen, dass die Liste stimmt.
- **Testsystem:** `TESTSYSTEM_HINWEIS` zeigt das Banner und schaltet zugleich die Messseite `/spike-0b` und das Callback-Präfix `spike.`
  frei. In der Produktion nie setzen: `scripts/deploy-merici.sh` (Update) und `neu-anlegen` brechen ab, wenn die `.env` der Produktion ihn setzt.
- **Abmelden und IServ:** „Abmelden“ beendet nur die Sitzung in Merici, mit `KONTO_SITZUNG=an` in allen Fächern dieses Browsers
  („Überall abmelden“: auf allen Geräten). Ohne `OIDC_NACH_ABMELDEN` meldet der nächste Klick auf „Mit IServ
  anmelden“ im selben Browser ohne Passwort wieder an, solange die IServ-Sitzung läuft.

## Fächer nur für Plattform-Admins

`FAECHER_NUR_ADMIN` hält Fächer im Aufbau verborgen, auch wenn sie ausgeliefert sind und in `FAECHER` stehen. Die Sperre sitzt im Verteiler
(`nur-admin.mjs`), vor jeder Weiterleitung an ein solches Fach: Seite, Dateien, `/api`, `/auth`, `/mcp`, `/<fach>` ohne Schrägstrich, der
Rückfall über den Referer und der gemeinsame Callback.

- Ohne Recht antwortet alles mit 404 (Seiten mit Hinweis und Link zur Startseite). Die Startseite enthält weder Knopf noch Name noch Farbe (eine Gruppe ohne sichtbares Fach fehlt ganz), `/healthz`
  nennt das Fach nicht (es zählt trotzdem mit).
- Plattform-Admins (`KONTO_ADMIN_UUIDS`) sehen diese Fächer auf der Startseite in ihrer Gruppe mit „Nur für dich sichtbar“ (im Gruppenkopf, wenn die ganze Gruppe gesperrt ist, sonst am Fach). Antworten aus diesen Fächern werden nie
  zwischengespeichert.
- Der Verteiler fragt dafür die offenen Fächer mit `KONTO_SITZUNG=an` intern. Nötig sind also `KONTO_SCHICHT=an`, `KONTO_ADMIN_UUIDS` und
  mindestens ein offenes Fach mit Konto-Sitzung, sonst sieht die Fächer niemand. Der Admin braucht in diesem Fach ein Konto als Lehrkraft.
- `KONTO_SITZUNG=an` auch in den gesperrten Fächern, sonst beendet eine Anmeldung dort die Konto-Sitzung. Ohne
  `OIDC_GEMEINSAMER_CALLBACK` braucht jedes dieser Fächer seine Redirect-URI beim Anmeldeanbieter.
- Wer nicht angemeldet ist, kommt auch als Admin nicht hinein: zuerst in einem offenen Fach anmelden. Endet die Anmeldung in einem offenen
  Sprachfach (auch durch „Abmelden“), wechselt die App zur Startseite.
- Nach dem Ausliefern allein sieht auch der Admin noch nichts: Fächer in `FAECHER` eintragen, die Punkte unten erfüllen und in jedem dieser
  Fächer einmal über den Anmeldeanbieter anmelden (die Konto-Sitzung allein reicht beim ersten Mal nicht).
- MCP je Fach (`/<fach>/mcp`, Schlüssel ohne Cookie) ist für gesperrte Fächer zu. Auch das Web-Manifest holt der Browser ohne Cookie, ein
  gesperrtes Fach lässt sich deshalb nicht als eigene App installieren.
- Auch die Ansichten über mehrere Fächer („Mein Konto“, Verwaltung, „Alle Fächer“, Verknüpfungs-Antrag, Mitteilungen der Merici-App, MCP für
  alle Fächer) nennen ein gesperrtes Fach nur Plattform-Admins (`packages/kern/server/konto/sichtbare-faecher.ts`). Drosselung und Kalender
  zählen im ersten nicht gesperrten Fach.
- Freigeben: das Fach aus der Liste nehmen und den Container neu anlegen. Alle freigeben: `FAECHER_NUR_ADMIN=` (leer).
- Ohne Verteiler (`npm run dev` in einer App) gilt die Sperre nicht.

## Speicher

Ein Node-Prozess mit einem Thread je Fach, jeder Thread mit eigenem Speicher (höchstens 1 GB). Wer nur ein oder zwei
Fächer nutzt, lässt die anderen mit `FAECHER` weg. Im Leerlauf sind es mit vier Fächern rund 0,8 GB, mit allen neun 1,1 bis 1,4 GB (gemessen
ohne Container). Vor dem Eintragen weiterer Fächer in `FAECHER` den freien Speicher und `MERICI_MEM` prüfen: `1500m` wird mit neun Fächern knapp.
Das Image baut immer alle Apps, auch die nicht genannten.

## Daten sichern und prüfen

`packages/kern/scripts/merici-daten.ts` kennt die Gesamtdatei (Aufruf im laufenden Container mit `npx tsx`, Pfad
`/repo/packages/kern/scripts/merici-daten.ts`):

| Befehl | Wirkung |
|---|---|
| `inventar` | Tabellen und Zeilen je Fach (nur Zahlen) |
| `sichern` | Sicherung von `merici.sqlite` nach `data/backups/`, danach geprüft |
| `heraus --fach mathe --ziel datei` | ein Fach als eigene Datei (z. B. für einen Umzug) |
| `zusammenfuehren`, `pruefen`, `zurueck` | Umstieg von einer Datei je Fach und zurück (siehe unten) |
| `konten-inventar`, `konten-pruefen` | Zahlen über die Fach-Personen und Prüfung der Konto-Tabellen; arbeiten auf einer Kopie, ändern nichts |
| `konten-verknuepfen` | legt die Konto-Personen an. Ohne `--ausfuehren` ein Trockenlauf auf einer Kopie (auch bei laufendem Container); der Echtlauf braucht **ausdrücklich `--ausfuehren`** und den Stillstand des Containers (Abweichung vom Plan, der „ohne `--trocken`“ nennt: sicherer). Danach `konten-pruefen`; der Fach-Hash vorher und nachher steht im Bericht. Mehr im Kopf von `merici-daten.ts` |
| `konten-export` | schreibt die Entscheidungen von Menschen (manuelle Verknüpfungen, Zweifelsfälle samt Sperrliste, Sperren, Klassenlehrkraft, Rechte) verschlüsselt in `data/konten-export-<Zeit>.enc`, mit Schlüsseln statt Konto-IDs. Läuft im laufenden Betrieb |
| `konten-zurueck` | entfernt alle `konto__*`-Tabellen (Rückweg), Fach-Tabellen unverändert. Ohne `--ausfuehren` ein Trockenlauf auf einer Kopie, der Echtlauf braucht den Stillstand und einen Export, dessen Stand dem aktuellen entspricht (ohne `--export` schreibt der Befehl ihn im selben Lauf) |
| `konten-import --datei NAME` | spielt einen Export zurück (nach `konten-zurueck` und dem Wiedereinschalten). `--trocken` auf einer Kopie, der Echtlauf braucht den Stillstand. Die Datei wird nur gelöscht, wenn nichts übrig blieb; bei Konflikten, abweichendem Stand oder verworfenen Zeilen bleibt sie liegen und die Ausgabe nennt den Grund |
| `konten-rueckweg-aufheben` | hebt die Sperre nach einem Rückweg ohne Import auf (Stillstand): danach legt der nächste Start mit `KONTO_SCHICHT=an` ein leeres Schema mit neuem Salz an. Nur, wenn der Export ausdrücklich verworfen wird |
| `konten-wiederanwenden` | wendet das Löschprotokoll nach einer Wiederherstellung der Datenbank erneut an (gelöschte Kinder und Personen, Sperren, Abmelde-Marken). Ohne `--ausfuehren` ein Trockenlauf, der Echtlauf braucht den Stillstand. Wiederholbar |

**In der Produktion** laufen diese Befehle nur über `scripts/deploy-merici.sh konten …` (Stand von main, `deploy.local.env`; Ablauf und
Schutzprüfungen im Kopf von `scripts/konten-produktion.sh`):

```bash
scripts/deploy-merici.sh konten pruefen                                             # nur Schutzprüfungen, ändert nichts
scripts/deploy-merici.sh konten live konten-verknuepfen                             # Trockenlauf bei laufendem Container
scripts/deploy-merici.sh konten stillstand konten-verknuepfen --ausfuehren          # Stillstand aller Fächer
scripts/deploy-merici.sh konten --tty stillstand konten-zurueck --ausfuehren        # Passphrase am Terminal
scripts/deploy-merici.sh konten --trocken stillstand konten-import --datei NAME     # druckt nur die Aufrufe
```

`live` arbeitet im laufenden Container (`docker exec`), Echtläufe von `konten-verknuepfen`, `-zurueck`, `-wiederanwenden` und `-import`
lehnt es ab. `stillstand` hält den Container „merici“ an (alle Fächer sind solange nicht erreichbar), schreibt zuerst eine Sicherung, führt
den Befehl in einem zweiten Gefäß mit demselben Image und Datenordner ohne Netz aus, startet „merici“ **in jedem Fall** wieder (auch nach
einem Fehler) und wartet, bis `/healthz` und jedes Fach antworten. Vorher prüft das Skript `UMGESTELLT`, den laufenden Container und seinen
`/data`-Mount, beim Rückweg `KONTO_SCHICHT` im Container und in der `.env`, und verlangt die Zustimmung (das Wort „merici“ eintippen; ohne
Terminal `MERICI_KONTEN_ZUSTIMMUNG=merici`). Während des Stillstands hält es die Sperren der Umstellung, des Baus und der Server-Sicherung
(`/run/schulplattform-backup.lock`; fehlt `flock`, warnt es und läuft ohne Sperren). Reißt die Verbindung ab (auch mit `--tty`), läuft der
Ablauf auf dem Server weiter und startet „merici“ trotzdem wieder; jeder Schritt steht mit Zeit und Ausgang in
`<Ordner>/konten-stillstand.log` (letzte Zeile „Ende: …“). Danach `scripts/deploy-merici.sh konten pruefen`. Ein Update-Deploy der
Produktion sichert und tauscht den Container ebenfalls unter `/tmp/merici-umstellung.lock`: er wartet, bis ein Stillstand oder `neu-anlegen`
fertig ist, und tauscht erst danach. Den Nacht-Deploy (Repository-Variable `NACHT_DEPLOY_MERICI`) trotzdem für den Tag ausschalten: ein
Merge auf main wird sonst nachts zwischen zwei Konto-Schritten ausgeliefert.

**Vor dem Live-Tag:** `konten-bereinigen` einmal ohne `--ausfuehren` laufen lassen (zeigt, was weg würde), `konten-pruefen`, und in der
`.env` `KONTO_CODE_GEHEIMNIS` setzen. `docker-compose.yml` setzt `cpus: ${MERICI_CPUS:-0}` und `mem_limit: ${MERICI_MEM:-0}`: Ohne die
beiden Werte in der `.env` steht dort der Standard `0` (ohne Grenze). Ob Plesks `docker compose` diese `0` annimmt, ist auf dem Schulserver noch
nicht belegt. Deshalb vor dem ersten Deploy dieses Stands einmal in `<Ordner>/app` ausführen (ändert nichts):
`docker compose -p merici -f apps/merici-alle/docker-compose.yml --env-file ../.env config` (muss ohne Fehler durchlaufen und bei
`cpus` und `mem_limit` den Wert 0 oder die gesetzte Grenze zeigen). Nach dem Deploy zeigt
`docker inspect merici --format '{{.HostConfig.NanoCpus}} {{.HostConfig.Memory}}'`, welche Grenzen gelten (`0 0` heißt ohne Grenze).

### Konten: Export und Rückweg

Die Konto-Schicht lässt sich zurücknehmen, ohne dass Entscheidungen verloren gehen. Die Fach-Tabellen werden dabei nie verändert
(Hash vorher und nachher steht im Bericht).

- **Passphrase:** Export, Rückweg und Import verschlüsseln und entschlüsseln mit einer Passphrase (mindestens 16 Zeichen, scrypt und
  AES-256-GCM). Sie wird **nie als Argument** übergeben, sondern am Terminal ohne Anzeige eingegeben (beim Anlegen zweimal) oder mit
  `--passphrase-stdin` als erste Zeile der Standardeingabe. Sie wird nirgends gespeichert; ohne sie ist die Datei nicht lesbar, und
  die Sperrliste und die Marken gelöschter Kinder sind dann verloren (die Verknüpfungen entstehen als Vorschläge neu).
- **Frist:** Exportdateien enthalten Entscheidungen über Personen. Höchstens 30 Tage aufbewahren; `konten-pruefen` warnt bei
  älteren Dateien. Nach dem Zurückspielen löschen (der Import tut es selbst, wenn alles zurückgespielt ist).
- **Rückweg:** zuerst `KONTO_SCHICHT=aus` in die `.env` und den Container neu anlegen (`scripts/deploy-merici.sh neu-anlegen`), dann
  `scripts/deploy-merici.sh konten --tty stillstand konten-zurueck --ausfuehren` (schreibt den Export im selben Lauf, entfernt das Schema).
  Das Werkzeug lehnt den Echtlauf ab, solange `KONTO_SCHICHT` in seiner Umgebung an ist (Fehler „schicht-an“). In der Produktion bekommt
  das zweite Gefäß die `.env` aber nicht, diese Prüfung greift dort also nie: Es schützen das Skript (prüft den Container und die `.env`)
  und die Sperre `konto_rueckweg`. Der Rückweg setzt in `merici_meta` die Sperre `konto_rueckweg`: Solange sie steht, legt kein Start das
  Konto-Schema neu an, auch nicht mit `KONTO_SCHICHT=an` (Warnung im Log, die Fächer laufen ohne Konto weiter). So kann ein versehentlich
  wieder eingeschalteter Schalter das alte Salz nicht durch ein neues ersetzen.
- **Was der Rückweg verliert:** die Merici-Karten und alle Codes der Konto-Schicht (`konto__login_code` steht nicht im Export; `/anmelden`
  antwortet ohne Schicht 404), die Abos der Merici-App (`push_abo`) und ihre Mitteilungs-Einstellungen (`benachrichtigung`), alle
  Konto-Sitzungen und das Audit (es steht samt der handelnden Person in der Exportdatei, der Import spielt es nicht zurück). Die gültigen MCP-Schlüssel für alle Fächer (`mcp_schluessel`, nur Hashes) stehen im Export, gelten bis zum
  Import nicht und kommen dann nur für Fächer zurück, in denen die Person die Rolle „MCP“ noch hat. Die Einstellungen der Personen (`person_einstellung`) stehen im Export und kommen mit `konten-import` zurück;
  bis dahin gilt in jedem Fach sein `user_prefs`. Nach dem Import vergleicht das erste Lesen je Person die Zeilen aus der Datei mit `user_prefs`:
  Wurde in einem Fach in der Zwischenzeit gewählt (jüngeres `user_prefs`), gilt diese Wahl, sonst der Wert aus der Datei. Grenze: `user_prefs`
  hat nur eine Zeit je Person, eine jüngere Änderung einer anderen Spalte (etwa der Rechenverfahren) zählt mit. Sie stehen bewusst vollständig im Export (auch die Schrift, die auf eine Lese-Rechtschreib-Schwäche
  hinweisen kann): Abweichungen je Fach, der Ton und Werte, die in „Mein Konto“ gewählt wurden, stehen nicht in jedem `user_prefs` und gingen
  sonst verloren. Die Datei ist verschlüsselt und höchstens 30 Tage aufzubewahren (siehe „Frist“). Fach-Codes, die beim Drucken der Karten ersetzt wurden, bleiben zurückgezogen. **Jedes Kind braucht danach
  eine neue Karte** aus seinem Fach (Fach-Code), auch nach einem späteren Import. Mitteilungen der Merici-App muss jedes Gerät nach dem
  Wiedereinschalten neu erlauben.
- **Karten beim schnellen Rückfall:** Mit `KONTO_SCHICHT=an`, `KONTO_SITZUNG=aus`, gültigem `KONTO_CODE_GEHEIMNIS` und mindestens zwei
  Fächern bleiben die Merici-Karten brauchbar: `/anmelden` nimmt den Code an und meldet das Kind im Standard-Fach an (eine Fach-Sitzung
  höchstens 12 Stunden, wie ein Fach-Code), in jedem Fach lässt sich der Code auch direkt eingeben. Hat das Kind in diesem Fach keine Zeile,
  sagt die Anmeldung, dass der Code gerade nur in seinen Fächern geht.
- **Wieder einschalten:** Container im Stillstand lassen (oder `stillstand`) und **zuerst `konten-import`** (legt das Schema mit dem alten
  Salz an und hebt die Sperre `konto_rueckweg` auf), **danach** `KONTO_SCHICHT=an` in die `.env` und den Container neu anlegen. Gibt es
  vorher schon neue Sperrmarken gelöschter Kinder im Konto (ihr Klartext ist weg), bricht der Import mit „salz“ ab; ausdrücklich verwerfen
  mit `--sperrmarken-verlieren` oder den Stand vor dem Import wiederherstellen. Scheitert der Import, bleibt die Sperre stehen. Danach
  `konten-pruefen`. Ohne Export: `konten-rueckweg-aufheben` und dann `konten-verknuepfen` (alles als neue Vorschläge).
  Achtung: Auch `konten-verknuepfen --ausfuehren` hebt die Sperre auf und legt das Schema mit einem neuen Salz an. Ein späterer
  `konten-import` setzt das alte Salz nur ein, solange keine neuen Sperrmarken gelöschter Kinder entstanden sind, sonst bricht er mit
  „salz“ ab. Mit Export also immer zuerst `konten-import`, erst danach verknüpfen.
- **Schneller Rückfall ohne Rückweg:** `KONTO_SITZUNG=aus` (global oder je Fach) in die `.env`, dann `scripts/deploy-merici.sh neu-anlegen`
  (Prüfung der `.env` wie beim Start, Sicherung, `docker compose -p merici … up -d --no-build` mit dem vorhandenen Image, KI-Netz, Probe
  bis jedes Fach antwortet; ohne Bau, in etwa einer Minute; `--trocken` druckt nur die Aufrufe). Die Prüfung läuft vor dem Neuanlegen in
  einem eigenen Gefäß mit demselben Image (`docker compose … run --rm`): Bräche der Start ab (`KONTO_CODE_GEHEIMNIS` fehlt bei
  `KONTO_SITZUNG=an` oder ist kürzer als 32 Zeichen, ein globaler Konto-Schalter mit Fach-Präfix, ein unbekanntes Fach in `FAECHER`,
  `TESTSYSTEM_HINWEIS` gesetzt), endet `neu-anlegen` ohne Änderung, und der laufende Container bleibt. Die Fächer laufen dann
  wieder mit ihren eigenen Sitzungen, Konto, Sperren und Abmelde-Marken bleiben erhalten und gelten weiter. **Nicht** `KONTO_SCHICHT=aus`
  als Rückfall nehmen: damit fallen auch alle Sperren und Abmelde-Marken weg, gesperrte Kinder kommen mit ihrer Fach-Sitzung wieder hinein.
- **Nach einer Wiederherstellung der Datenbank** (Sicherung zurückspielen): `konten-wiederanwenden` im Stillstand, erst als Trockenlauf.
  Das Löschprotokoll (`data/.konten-loeschprotokoll`) liegt bei einer Wiederherstellung unverändert daneben.
- **Testsystem:** `scripts/konten-test.sh` führt diese Befehle gegen einen Testcontainer aus (Einstellungen in `deploy.test.env`, nie die
  Produktion): `pruefen`, `live <befehl>` bei laufendem Container, `stillstand <befehl>` mit angehaltenem Container (zweites Gefäß ohne
  Netz, danach Start und Probe). `--passphrase-stdin` reicht die Passphrase bis ins zweite Gefäß durch, `--tty` fragt am Terminal.
  `--trocken` druckt nur die Aufrufe.

## Umzug von einzelnen Containern und von älteren Versionen

Ältere Versionen hatten eine Datei je Fach (`mericimathe.sqlite`, `angelektron.sqlite`, `nutrotto.sqlite`,
`mericimusik.sqlite`). Liegen nur diese in `data/`, führt der Verteiler sie beim ersten Start einmal zu `merici.sqlite`
zusammen (`merici-daten zusammenfuehren`): Die alten Dateien bleiben unverändert liegen, jede Tabelle wird per Prüfsumme
verglichen, `merici.sqlite` entsteht erst ganz am Ende. Klappt etwas nicht, startet Merici nicht und die alten Dateien gelten
weiter. Mit `MERICI_MIGRATION=aus` macht er das nicht selbst; dann vorher von Hand, bei gestopptem Container:

```bash
docker compose run --rm --no-deps merici npx tsx /repo/packages/kern/scripts/merici-daten.ts zusammenfuehren --trocken
docker compose run --rm --no-deps merici npx tsx /repo/packages/kern/scripts/merici-daten.ts zusammenfuehren
```

Verschlüsselte Einstellungen (Anmeldung, KI-Schlüssel, Mitteilungen) hängen am `SESSION_SECRET` des Fachs. Hatten die Fächer
verschiedene Geheimnisse, je Fach `MATHE__SESSION_SECRET=…` usw. setzen; das Zusammenführen prüft das und bricht sonst ab.
Die alten Dateien werden danach nicht mehr benutzt. Ändert sich eine davon später doch noch (weil eine alte Version lief),
startet Merici nicht, bis geklärt ist, welche Daten gelten. Zurück geht es mit `zurueck --ziel-ordner …` (schreibt die
Fächer wieder als einzelne Dateien).

### Von einzelnen Containern auf demselben Server

`scripts/deploy-merici.sh` stellt einen Server mit den einzelnen Fach-Containern (bisher `scripts/deploy-app.sh`) in einer
Nacht um. Einstellungen in `deploy.local.env`: die alten Ordner wie bisher, dazu `MERICI_GESAMT_REMOTE_DIR` (neuer Ordner),
`MERICI_GESAMT_PUBLIC_URL` (neue Adresse ohne Fach) und `MERICI_GESAMT_PORT` (freier Port für den Reverse-Proxy).

```bash
scripts/deploy-merici.sh pruefen     # ändert nichts: Ordner, Datenbanken, Port, Platz, neue .env als Trockenlauf (nur Namen)
scripts/deploy-merici.sh umstellen   # die Umstellung
scripts/deploy-merici.sh             # danach: Updates (Kandidat bauen, sichern, austauschen, prüfen)
scripts/deploy-merici.sh zurueck     # Rückweg: alte Container mit ihren alten Datenbanken wieder an
```

`umstellen` führt die alten `.env` zu einer zusammen (`env-zusammenfuehren.mjs`: Gleiches einmal, Abweichendes je Fach,
`SESSION_SECRET` immer je Fach), baut das Image, während die alten Container noch laufen, stoppt sie dann (Neustart-Regel aus,
Datei `STILLGELEGT` in ihren Ordnern; `deploy-app.sh` und der Nacht-Deploy halten dort an), kopiert die Datenbanken samt
`-wal`/`-shm` mit Prüfsummenvergleich, führt mit `merici-daten zusammenfuehren` zusammen und startet. Die alten Dateien werden
dabei nie verändert. Schlägt ein Schritt nach dem Stoppen fehl, laufen die alten Container automatisch wieder; die neue `.env`
und die Kopien liegen dann als `*.fehlversuch-…` beiseite, ein neuer Versuch beginnt sauber. Das gilt auch bei Strg-C oder
geschlossenem Terminal (der Rückweg ignoriert weitere Signale, wartet über eine Sperre auf Server-Schritte, die noch laufen,
und schreibt sein Protokoll nach `$TMPDIR/merici-umstellung.*`). Vor dem Stoppen wird nur die neue `.env` beiseitegelegt. War der
gemeinsame Container schon erfolgreich gestartet, bleibt er. Erst eine ganz gelungene Umstellung legt `UMGESTELLT` in den neuen
Ordner; ohne diese Datei verweigert `deploy-merici.sh` jedes Update. `pruefen` bricht ab, solange ein Deploy der alten Fächer
baut oder die Server-Sicherung `merici.sqlite` nicht kennt (`MERICI_SICHERUNG_PRUEFEN=aus` übersteuert), und die alten
Deploy-Skripte prüfen `STILLGELEGT` noch einmal unmittelbar vor dem Austausch.

Vorher: die neuen Redirect-URIs beim Anmelde-Anbieter ergänzen (die alten bleiben bis zum Ende gültig). Eine Server-Sicherung
muss `merici.sqlite` kennen; `scripts/server/schulplattform-backup.sh` sichert sie, sobald sie fertig ist, und lässt alte
Fächer erst dann weg, wenn sie stillgelegt sind und `merici.sqlite` da ist (keine Lücke während der Umstellung).

Danach von Hand (das Skript gibt die Liste aus): Reverse-Proxy der neuen Adresse, dauerhafte Umleitung (301) von den alten
Adressen auf `/<fach>/` mit Pfad, MCP-Verbindungen auf `<neu>/<fach>/mcp` umstellen (die Schlüssel bleiben gültig, einer
Umleitung folgen MCP-Programme nicht). Alle melden sich einmal neu an; installierte Web-Apps neu hinzufügen. Was nur im
Browser liegt (noch nicht gesendete Ergebnisse, lokale Editor-Sicherungen), bleibt an der alten Adresse; die App sendet
ausstehende Ergebnisse beim nächsten Öffnen mit Netz, deshalb vorher einmal online öffnen lassen.

`zurueck` stoppt den gemeinsamen Container und startet die alten wieder. Was seit der Umstellung geschrieben wurde, steht nur
in `merici.sqlite`; vorher bei Bedarf mit `merici-daten heraus` oder `zurueck` herausholen.

Ohne die Skripte: die Datenbankdateien der einzelnen Container (Namen wie oben, samt `-wal`) bei gestoppten Containern in
`data/` dieses Containers kopieren, dann wie eben. Danach Redirect-URIs und Umleitungen wie beschrieben.
