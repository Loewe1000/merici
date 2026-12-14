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

## So ist es gebaut

- Ein Prozess: `verteiler.mjs` startet jedes Fach als Worker-Thread (`fach-worker.mjs`, intern auf 8801 bis 8804) und leitet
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

## Einstellungen

Alle Variablen der einzelnen Apps (`apps/merici-mathe/.env.example`) gelten für alle Fächer. Für nur ein Fach das
Fach mit zwei Unterstrichen davor setzen, z. B. `MATHE__ADMIN_ACCOUNTS=…` oder `INFORMATIK__CLASS_GROUP_PATTERN=…`.

| Variable | Bedeutung |
|---|---|
| `PUBLIC_URL` | Adresse ohne Fach, z. B. `https://merici.meine-schule.de` |
| `FAECHER` | welche Fächer laufen, Standard `mathe,physik,informatik`, Musik mit `…,musik` |
| `FAECHER_IM_AUFBAU` | laufende Fächer, die die Startseite nur klein im Fuß zeigt („Im Aufbau“), Standard `musik`; leer = alle als Kachel |
| `STANDARD_FACH` | Ziel alter Links ohne Fach, Standard: das erste Fach |
| `KONTO_SCHICHT` | gemeinsames Konto über die Fächer (Tabellen `konto__*`, Personen, Zuordnungen), Standard `aus`; gilt für alle Fächer gleich (ohne Fach-Präfix, `MATHE__KONTO_SCHICHT` bricht den Start ab), wirkt erst nach Neustart des Containers und nur mit mindestens zwei Fächern in `FAECHER`. Der Verteiler setzt `FAECHER` und die internen Ports der laufenden Fächer (`FACH_PORTS`, Form `mathe:8801,physik:8802`, nicht einzustellen) in jeder Fach-Umgebung ausdrücklich |
| `TRUST_PROXY_HOPS` | Proxys vor dem Container, Standard 1 (der Verteiler zählt sich selbst dazu) |
| `MERICI_PORT`, `MERICI_UID`, `MERICI_GID`, `MERICI_NAME` | Port, Besitzer von `data/`, Name des Containers |

## Speicher

Ein Node-Prozess mit einem Thread je Fach, jeder Thread mit eigenem Speicher (höchstens 1 GB). Wer nur ein oder zwei
Fächer nutzt, lässt die anderen mit `FAECHER` weg.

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
