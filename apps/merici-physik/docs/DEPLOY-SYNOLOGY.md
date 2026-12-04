# Merici Physik auf der Synology (Docker)

> **Veraltet:** Merici Physik läuft auf dem Schulserver (Deploy mit `scripts/deploy-schulserver.sh`). Diese Anleitung bleibt als Vorlage für einen Docker-Betrieb auf anderer Hardware.

> **Empfohlen: alle Fächer in einem Container.** Mathe, Physik und Informatik laufen gemeinsam im Container `merici` unter einer Adresse (`…/physik/` für dieses Fach). Anleitung: [apps/merici-alle/README.md](../../merici-alle/README.md). Auf der Synology gilt dasselbe wie dort, mit diesen Abweichungen: Ordner z. B. `/volume1/docker/merici/`, in der `.env` `MERICI_UID=1024` und `MERICI_GID=100` (für `admin`), der DSM-Reverse-Proxy (Schritt 7) zielt auf Port 8787 (bzw. `MERICI_PORT`) für die ganze Domain. Deploy vom eigenen Rechner: `scripts/deploy-merici-alle.sh` (Einstellungen `MERICI_ALLE_HOST`, `MERICI_ALLE_REMOTE_DIR` in `deploy.local.env`; die sudo-Regel aus Schritt 4 gilt genauso). Die Anleitung unten beschreibt den **einzelnen** Container dieses Fachs als Alternative.

Merici Physik läuft als **ein Container**. Der Node-Server liefert die API, die IServ-Anmeldung und die Oberfläche aus. Die Daten liegen in einer SQLite-Datei im Ordner `data/` auf der Synology.
Gebaut wird **auf der Synology selbst**. So passt das Image automatisch zur CPU des NAS (Intel/AMD oder ARM).

```
/volume1/docker/angelektron/
├── .env        ← Einstellungen (IServ-Client, PUBLIC_URL …), legst du einmal an
├── data/       ← Datenbank, wird bei jedem Deploy behalten → ins Backup (Hyper Backup)!
└── app/        ← Quellcode, wird bei jedem Deploy ersetzt
```

Voraussetzungen: DSM 7.2 mit dem Paket **Container Manager**, ein DSM-Konto in der Gruppe **administrators**.

---

## 1. SSH auf der Synology einschalten

1. DSM → **Systemsteuerung → Terminal & SNMP → Terminal** → „SSH-Dienst aktivieren“. Den Port merken (Standard 22).
2. DSM → **Systemsteuerung → Benutzer und Gruppe → Erweitert** → ganz unten „**Benutzer-Home-Dienst aktivieren**“.
   Ohne Home-Ordner gibt es kein `~/.ssh/authorized_keys`.

## 2. SSH-Schlüssel (auf dem Mac)

Der Deploy-Schlüssel liegt schon auf dem Mac:

- `~/.ssh/synology_angelektron`: **privat**, verlässt den Mac nie.
- `~/.ssh/synology_angelektron.pub`: **öffentlich**, kommt auf die Synology.

Neu erzeugen könnte man ihn so:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/synology_angelektron -C "angelektron-deploy"
```

Eintrag in `~/.ssh/config` auf dem Mac (Werte anpassen):

```
Host synology-angelektron
  HostName 192.168.178.XX
  Port 22
  User DEIN-DSM-BENUTZER
  IdentityFile ~/.ssh/synology_angelektron
  IdentitiesOnly yes
```

## 3. Öffentlichen Schlüssel auf die Synology kopieren

Im Terminal auf dem Mac. Einmalig fragt es nach deinem **DSM-Passwort**:

```bash
ssh-copy-id -i ~/.ssh/synology_angelektron.pub synology-angelektron
```

DSM setzt die Rechte des Home-Ordners oft zu offen, und dann ignoriert SSH den Schlüssel. Deshalb einmal anmelden (mit Passwort) und die Rechte korrigieren:

```bash
ssh synology-angelektron
chmod 755 ~ && chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys
exit
```

Test: Das hier muss **ohne Passwortabfrage** „ok“ ausgeben:

```bash
ssh -o BatchMode=yes synology-angelektron echo ok
```

Klappt es nicht, ist oft die Schlüsselanmeldung im SSH-Dienst aus. Dann `sudo vi /etc/ssh/sshd_config`, dort `PubkeyAuthentication yes` und `AuthorizedKeysFile .ssh/authorized_keys` einkommentieren. Danach den SSH-Dienst in DSM aus- und wieder einschalten.

## 4. Docker ohne Passwort erlauben (nur für den Docker-Befehl)

Das Deploy-Skript ruft `sudo docker …` auf. Damit es ohne Passwortabfrage läuft, legst du eine eng begrenzte sudo-Regel an. Sie gilt **nur** für `/usr/local/bin/docker`.

```bash
ssh synology-angelektron
# „sudo echo … >“ funktioniert nicht (die Umleitung läuft ohne Root-Rechte) – deshalb tee:
echo "DEIN-DSM-BENUTZER ALL=(root) NOPASSWD: /usr/local/bin/docker" | sudo tee /etc/sudoers.d/angelektron-docker > /dev/null
sudo chmod 440 /etc/sudoers.d/angelektron-docker
sudo -k                      # gemerktes Passwort vergessen, damit der Test echt ist
exit
```

Test (ohne Passwortabfrage):

```bash
ssh synology-angelektron "sudo -n /usr/local/bin/docker version --format '{{.Server.Version}}'"
```

> ⚠️ Wer Docker steuern kann, hat praktisch Root-Rechte auf dem NAS. Diese Rechte hat nur, wer den privaten Schlüssel `~/.ssh/synology_angelektron` besitzt. Ist der Mac weg oder der Schlüssel nicht mehr nötig, entfernst du die Zeile aus `~/.ssh/authorized_keys` auf der Synology und löschst `/etc/sudoers.d/angelektron-docker`.
> DSM-Updates können `/etc/sudoers.d` zurücksetzen. Meldet das Deploy-Skript fehlende Rechte, Schritt 4 wiederholen.

## 5. Einstellungen (`.env`) auf der Synology

```bash
ssh synology-angelektron "mkdir -p /volume1/docker/angelektron/data"
scp .env.example synology-angelektron:/volume1/docker/angelektron/.env
ssh synology-angelektron
vi /volume1/docker/angelektron/.env
```

Mindestens diese Werte setzen:

```ini
PUBLIC_URL=https://physik.deine-schule.de      # Adresse, unter der die Kinder die App öffnen
SESSION_SECRET=<langer Zufallswert>           # z. B. mit: openssl rand -hex 32
SCHOOL_NAME=Gymnasium …
DEMO_MODE=false                               # true nur zum Ausprobieren
ISERV_URL=https://deine-schule.de
OIDC_CLIENT_ID=…
OIDC_CLIENT_SECRET=…
```

Außerdem: Der Container läuft als Besitzer des `data/`-Ordners, sonst darf er die Datenbank nicht anlegen. Mit `id` auf der Synology nachsehen, für `admin` gilt meist:

```ini
ANGELEKTRON_UID=1024
ANGELEKTRON_GID=100
```

Alle Werte erklärt `.env.example`, den IServ-Client beschreibt [ISERV-SSO.md](ISERV-SSO.md). Die Redirect-URI im IServ-Client ist `PUBLIC_URL` + `/auth/iserv/callback`.

## 6. Deployen

Im Projektordner auf dem Mac:

```bash
scripts/deploy-synology.sh
```

Das Skript prüft SSH und Docker-Rechte und lädt den Quellcode nach `/volume1/docker/angelektron/app` hoch. Dort baut es das Image (beim ersten Mal einige Minuten), startet den Container neu und wartet auf den Healthcheck. `.env` und `data/` bleiben dabei erhalten.

## 7. HTTPS über den DSM-Reverse-Proxy

Der Container lauscht nur auf `127.0.0.1:8787`. Nach außen geht es über DSM:

1. **Systemsteuerung → Anmeldeportal → Erweitert → Reverse Proxy → Erstellen**
   - Quelle: HTTPS, Hostname `physik.deine-schule.de`, Port 443
   - Ziel: HTTP, `localhost`, Port 8787
2. **Systemsteuerung → Sicherheit → Zertifikat**: Let's-Encrypt-Zertifikat für den Hostnamen anlegen und dem Reverse-Proxy-Eintrag zuordnen.
3. DNS bzw. Portfreigabe (443) im Router, falls die App auch von zu Hause erreichbar sein soll.

## Betrieb

- Logs: `ssh synology-angelektron "sudo -n /usr/local/bin/docker logs -f angelektron"` oder in Container Manager.
- Backup: Den Ordner `/volume1/docker/angelektron/data` in Hyper Backup aufnehmen.
- Update: Einfach wieder `scripts/deploy-synology.sh`.
