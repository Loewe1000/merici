# Merici installieren (fertiges Image)

Der einfachste Weg für Schulen: Merici kommt als fertiges Image von GitHub, gebaut und geprüft bei jeder Änderung.
Auf dem Server braucht ihr kein Git und keinen Build, nur Docker mit Compose.

## Einrichten

```bash
mkdir -p /srv/docker/merici && cd /srv/docker/merici
curl -fsSLO https://github.com/Loewe1000/merici/raw/main/apps/merici-alle/installation/docker-compose.yml
curl -fsSL -o .env https://github.com/Loewe1000/merici/raw/main/apps/merici-alle/installation/.env.example
mkdir data backup
# .env anpassen: PUBLIC_URL, SESSION_SECRET, Anmeldung
docker compose up -d
```

Danach wie bei der Anleitung für den gemeinsamen Container weiter: Reverse-Proxy auf `127.0.0.1:8787`, Einrichtungslinks
aus `docker logs merici` ([../README.md](../README.md)).

Synology: Container Manager › Projekt › Erstellen, als Pfad den Ordner mit `docker-compose.yml` und `.env` wählen.
Den Besitzer von `data/` als `MERICI_UID` und `MERICI_GID` in die `.env` eintragen (meist 1024 und 100).

## Gemeinsames Konto

`KONTO_SCHICHT` steht standardmäßig auf `aus`, auch mit mehreren Fächern: Ohne ausdrücklichen Eintrag in der `.env` legt Merici
keine Konto-Tabellen an und verknüpft keine Personen über Fächer hinweg. Der Aktualisierer ändert den Schalter nie.

Die Klassenleitung (Klassenlehrkräfte sehen ihre Klasse über alle Fächer) ist ein weiterer Schritt und steht ebenfalls auf `aus`
(`KONTO_UEBERSICHT`). Sie braucht `KONTO_SCHICHT` und `KONTO_SITZUNG` und gilt für alle Fächer gleich. Anträge der Lehrkräfte bestätigen
die Plattform-Admins (`KONTO_ADMIN_UUIDS`); `KLASSENLEHRKRAFT_BESTAETIGUNG` kennt nur `an` (Standard) und `zweite-lehrkraft`, einen Wert `aus`
gibt es nicht. Welche IServ-Gruppen als Klasse gelten (nicht Kurs- und Wahlgruppen), steht in `KONTO_KLASSENGRUPPEN`; leer gelten nackte Klassen
wie `7b`, `Klasse 7b` und `Klasse11a`.

Alles Weitere zum gemeinsamen Konto steht in `packages/kern/docs/ANMELDUNG.md` (Abschnitt „Gemeinsames Konto“): Konto-Sitzung
(`KONTO_SITZUNG`, `KONTO_SESSION_DAYS`, Abmelden nach Inaktivität mit `KONTO_LEERLAUF_MINUTEN`), Plattform-Admins (`KONTO_ADMIN_UUIDS`, `iserv_uuid`-Werte statt Anmeldenamen) und der Ablauf der
MCP-Schlüssel (`KONTO_MCP_ABLAUF`). Alle drei stehen auf `aus` beziehungsweise leer. Wer das Konto nicht einschaltet, sieht keinen Unterschied.
Wer es einschaltet, braucht vorher die Abstimmung zum Datenschutz (Vorlage: `packages/kern/docs/DATENSCHUTZ-MUSTER.md`).

## Versionen

| Kanal | Inhalt |
|---|---|
| `stabil` (Standard) | einmal pro Woche freigegeben, jeweils samstags |
| `neu` | jeder Stand, der die automatische Prüfung bestanden hat |

Den Kanal wählt `MERICI_KANAL` in der `.env`. Jede Version gibt es außerdem fest als `sha-<commit>`, z. B. zum Zurückgehen:
`MERICI_KANAL=sha-81d99f0`.

## Aktualisieren

### Automatisch (Aktualisierer)

Mit `COMPOSE_PROFILES=aktualisierer` in der `.env` läuft neben Merici ein kleiner zweiter Container. Er schaut zur
eingestellten Zeit nach einer neuen Version:

```
MERICI_UPDATE=woechentlich    # aus, taeglich oder woechentlich
MERICI_UPDATE_ZEIT=03:00
MERICI_UPDATE_TAG=so          # mo di mi do fr sa so
```

Gibt es eine neue Version, läuft immer dasselbe ab:

1. Neues Image holen. Merici läuft dabei weiter.
2. Merici anhalten und die Datenbanken nach `backup/vor-update-<Zeit>/` kopieren. Die letzten 10 bleiben.
3. Mit der neuen Version starten und warten, bis Merici gesund meldet (höchstens 5 Minuten).
4. Startet die neue Version nicht: Datenbanken zurückkopieren, alte Version wieder starten. Die fehlerhafte Version wird
   danach übersprungen, bis es eine neuere gibt.

Merici ist dabei etwa eine halbe Minute nicht erreichbar, deshalb nachts. Den letzten Lauf zeigt Merici Admins unter
Verwaltung › Version. Sofort prüfen und aktualisieren:

```bash
docker exec merici-aktualisierer aktualisierer jetzt
docker exec merici-aktualisierer aktualisierer status
```

**Sicherheit:** Der Aktualisierer bekommt den Docker-Socket des Servers (`/var/run/docker.sock`). Damit könnte er alle
Container steuern. Er tut nur das oben Beschriebene, sein Quelltext liegt in `apps/merici-alle/aktualisierer/`. Wer das
nicht möchte, lässt `COMPOSE_PROFILES` weg und aktualisiert von Hand oder per Zeitplan.

### Von Hand oder per Zeitplan

```bash
cd /srv/docker/merici && docker compose pull && docker compose up -d
```

Als nächtlicher Cron-Eintrag oder auf der Synology im Aufgabenplaner (benutzerdefiniertes Skript, als root). Vorher
sichern:

```bash
cd /srv/docker/merici && docker compose pull && docker compose stop merici \
  && mkdir -p backup/vor-update-$(date +%F) && cp -p data/*.sqlite* backup/vor-update-$(date +%F)/ \
  && docker compose up -d
```

### Hinweis in der Verwaltung

Merici fragt einmal am Tag bei GitHub nach, ob es eine neuere stabile Version gibt, und zeigt Admins unter
Verwaltung › Version, was sich geändert hat. Dabei gehen keine Daten der Schule an GitHub, nur die übliche Anfrage des
Servers. Abschalten mit `UPDATE_HINWEIS=false` in der `.env`.
