# Merici in einem Container

Mathe, Physik und Informatik laufen in einem Container unter einer Adresse:

| Adresse | Inhalt |
|---|---|
| `https://merici.meine-schule.de/` | Fach wählen |
| `https://merici.meine-schule.de/mathe/` | Merici Mathe |
| `https://merici.meine-schule.de/physik/` | Merici Physik |
| `https://merici.meine-schule.de/informatik/` | Merici Informatik |
| `https://merici.meine-schule.de/musik/` | Merici Musik (nur mit `FAECHER=…,musik`) |

Die Schul-IT braucht also eine Domain, ein Zertifikat und eine Regel im Reverse-Proxy. Die einzelnen Container
(`apps/merici-mathe` usw.) gibt es weiter; wer schon je Fach eine eigene Adresse hat, muss nichts ändern.

## So ist es gebaut

- `verteiler.mjs` ist der Hauptprozess. Er startet die drei Fach-Server (intern auf 8801 bis 8803) und leitet nach dem
  Pfad weiter: `/mathe/api/me` geht als `/api/me` an den Mathe-Server. Stürzt ein Fach ab, startet er es neu.
- Jede App bekommt als `PUBLIC_URL` die Adresse mit ihrem Fach (`…/mathe`). Daraus ergeben sich Anmelde-Adressen,
  Links in Mails und das `<base>` in der Oberfläche (`packages/kern/server/basis.ts`, `packages/kern/src/basis.ts`).
- Jedes Fach hat weiter seine eigene Datenbank in `data/`: `mericimathe.sqlite`, `angelektron.sqlite`, `nutrotto.sqlite`.
  Konten, Klassen und Einstellungen sind je Fach getrennt, genau wie bei drei Containern.
- Auf `/` liegt die Fach-Auswahl (`start/`). Alte Links ohne Fach (`…/#/tp/ausprobieren`) leitet sie ins
  `STANDARD_FACH` weiter.
- `/healthz` meldet, ob alle Fächer antworten. WebSockets nutzt kein Fach, der Verteiler lehnt sie ab.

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
hoch, sichert die Datenbanken, baut und startet den Container und zeigt die Einrichtungslinks. Einstellungen
(`MERICI_ALLE_HOST`, `MERICI_ALLE_REMOTE_DIR`) in `deploy.local.env`, Vorlage `deploy.example.env`; auf dem Host muss nur
die `.env` mit `PUBLIC_URL` und `SESSION_SECRET` liegen. Den Besitzer von `data/` trägt das Skript als `MERICI_UID`/`MERICI_GID`
ein, falls die Werte fehlen.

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
| `STANDARD_FACH` | Ziel alter Links ohne Fach, Standard: das erste Fach |
| `TRUST_PROXY_HOPS` | Proxys vor dem Container, Standard 1 (der Verteiler zählt sich selbst dazu) |
| `MERICI_PORT`, `MERICI_UID`, `MERICI_GID`, `MERICI_NAME` | Port, Besitzer von `data/`, Name des Containers |

## Speicher

Drei Node-Prozesse brauchen zusammen etwa so viel Arbeitsspeicher wie drei einzelne Container. Wer nur ein oder zwei
Fächer nutzt, lässt die anderen mit `FAECHER` weg.

## Umzug von einzelnen Containern

Die Datenbankdateien der einzelnen Container in `data/` dieses Containers legen (Namen wie oben). Danach im
Anmelde-Anbieter die neuen Redirect-URIs eintragen und die alten Adressen auf die neue weiterleiten.
