# Anmeldung einrichten (Merici Mathe, Merici Physik, Merici Informatik)

Diese Anleitung gilt für alle drei Apps. Schüler:innen und Lehrkräfte melden sich mit dem Konto ihrer Schule an
(OpenID Connect). Merici übernimmt dabei Name, Rolle und Klassen, sodass niemand Konten von Hand anlegen muss.

Es gibt zwei Wege, die Anmeldung einzurichten:

1. **In der Verwaltung** (empfohlen): Kontomenü → Verwaltung → Zugänge → „Anmeldung“. Dort lassen sich ein oder
   mehrere Anbieter anlegen, prüfen und testen. Nur Admins sehen den Reiter.
2. **Über die .env** des Servers (bisheriger Weg, nur IServ): `ISERV_URL` bzw. `OIDC_ISSUER`, `OIDC_CLIENT_ID`,
   `OIDC_CLIENT_SECRET`. Teil A unten beschreibt ihn ausführlich; er funktioniert unverändert weiter.

**Gemeinsamer Container** ([apps/merici-alle](../../../apps/merici-alle/README.md), empfohlen): In der `.env` steht `PUBLIC_URL` ohne Fach,
jedes Fach läuft darunter und bekommt als eigene `PUBLIC_URL` die Adresse mit Fach, z. B.
`https://merici.meine-schule.de/mathe`. Wo unten eine Adresse aus `PUBLIC_URL` gebildet wird (Redirect-URI), ist diese
Adresse mit Fach gemeint. Konten, Klassen und die Anbieter aus der Verwaltung
sind je Fach getrennt. Die `.env`-Werte gelten für alle Fächer, für nur ein Fach mit Präfix (z. B. `MATHE__ADMIN_ACCOUNTS`).

> **Legende:** ✅ = durch IServ-Doku oder echte IServ-Daten belegt · ⚠️ = Annahme oder nicht offiziell dokumentiert, bitte beim ersten Einrichten prüfen.

---

## 1. Anbieter in der Verwaltung

Vorlagen: **IServ**, **Moodle**, **Microsoft Entra ID**, **Google Workspace**, **Keycloak** und **allgemein (OpenID Connect)**.
Je Anbieter:

| Feld | Bedeutung |
|---|---|
| Beschriftung | Text des Knopfs auf der Anmeldeseite |
| Issuer | Adresse des Anbieters; das Discovery-Dokument liegt unter `<Issuer>/.well-known/openid-configuration`. In Produktion nur `https://`. Microsoft: aus der Tenant-ID (`https://login.microsoftonline.com/<Tenant>/v2.0`) |
| Client-ID, Client-Geheimnis | vom Anbieter; das Geheimnis wird verschlüsselt gespeichert (AES-256-GCM, Schlüssel per HKDF aus dem Server-Geheimnis) und nie wieder angezeigt. Ändert sich `SESSION_SECRET`, muss es neu eingetragen werden |
| Scopes, PKCE | Standard `openid profile email` (IServ zusätzlich `iserv:groups iserv:roles iserv:uuid`), PKCE an |
| Gruppen-Claim, Rollen-Claim | Pfad im Token, Punkte trennen Ebenen (`groups`, `roles`, `realm_access.roles`). Gruppenpfade wie `/Schule/Klasse 6b` zählen mit dem letzten Teil |
| Wer ist Lehrkraft? | Rollen, Gruppen, E-Mail-Domains oder einzelne E-Mail-Adressen |
| Klassen | aus Gruppen des Anbieters (Standardmuster, eigenes Muster oder Liste) oder von Hand in der App |
| Admin-Gruppen | Mitglieder sind Admins der App |
| Eingeschaltet | erst dann erscheint der Knopf auf der Anmeldeseite (braucht ein Client-Geheimnis) |

**Redirect-URI** zum Eintragen beim Anbieter: `PUBLIC_URL/auth/sso/<ID>/callback` (die Verwaltung zeigt sie nach dem
Speichern mit Knopf zum Kopieren). Im gemeinsamen Container mit Fachpfad, z. B.
`https://merici.meine-schule.de/mathe/auth/sso/<ID>/callback`.

**Verbindung prüfen** lädt das Discovery-Dokument und die Schlüssel (JWKS), ohne Geheimnis.

**Testanmeldung** führt die Anmeldung beim Anbieter durch, legt aber niemanden an und startet keine Sitzung. Danach
zeigt die Verwaltung die erhaltenen Angaben (Claims), Gruppen und Rollen und eine Vorschau („würde Lehrkraft,
Klassen: …“). Gruppen und Rollen lassen sich dort per Klick als Lehrkraft-, Klassen- oder Admin-Gruppe markieren; die
Vorschau folgt sofort. Die Angaben liegen nur im Arbeitsspeicher des Servers (zehn Minuten, nur für die Admin-Person,
die getestet hat) und werden nicht gespeichert.

**Protokoll:** Jede Änderung, Prüfung und Testanmeldung steht in `auth_audit` (wer, was, wann, welche Felder; ohne Werte).

### Hinweise je Anbieter

- **IServ:** Client wie in Teil A anlegen, als Redirect-URI die aus der Verwaltung. Gruppen und Rollen kommen wie bisher.
- **Microsoft Entra ID:** App-Registrierung (Web) mit Redirect-URI und Geheimnis. Gruppen stehen nur im Token, wenn in
  „Token configuration“ der Gruppen-Claim eingeschaltet ist; sie kommen als IDs (GUID). Diese IDs per Testanmeldung als
  Lehrkraft- oder Admin-Gruppe markieren. Bei mehr als 200 Gruppen schickt Microsoft keine Liste (Overage-Claim): dann
  Lehrkräfte über E-Mail-Domain oder App-Rollen (`roles`) erkennen. Nur ein Tenant (kein `common`).
- **Google Workspace:** OAuth-Client (Webanwendung). Google liefert keine Gruppen: Lehrkräfte über E-Mail-Domain oder
  Liste, Klassen von Hand (die Lehrkraft legt sie in der App an).
- **Keycloak:** Mapper „Group Membership“ (Claim `groups`) anlegen; Realm-Rollen stehen unter `realm_access.roles`.
- **Moodle:** braucht ein Plugin, das Moodle zum OpenID-Connect-Anbieter macht; Gruppen meist nicht: Klassen von Hand.

### Auftragsverarbeitung (Microsoft, Google)

Bei Microsoft und Google verarbeitet ein Anbieter außerhalb der Schule die Anmeldedaten. Die Schule braucht dafür einen
Vertrag zur Auftragsverarbeitung (Art. 28 DSGVO) mit dem Anbieter und muss die Nutzung im Verzeichnis der
Verarbeitungstätigkeiten aufführen. Merici selbst bekommt nur die Angaben aus dem Token (Name, E-Mail, Gruppen, Rollen)
und speichert davon Name, Rolle, Klassen und das Subject. Die Datenschutzhinweise von Teil A5 gelten sinngemäß.

## 2. .env und Verwaltung zusammen (Vorrang)

- Sind `OIDC_*`/`ISERV_URL` gesetzt, gibt es den festen Anbieter „aus .env“ unter `/auth/iserv/login` und
  `/auth/iserv/callback`, genau wie bisher: gleiche Redirect-URI, gleiche Konten (`users.sub`), `ADMIN_ACCOUNTS` gilt.
  In der Verwaltung erscheint er schreibgeschützt.
- **In Datenbank übernehmen** legt aus den .env-Werten einen IServ-Anbieter in der Datenbank an (Geheimnis
  verschlüsselt). Solange die .env-Werte gesetzt sind, haben sie Vorrang. Danach die Einträge `ISERV_URL`/`OIDC_*` aus
  der .env entfernen und den Server neu starten: der übernommene Anbieter läuft unter derselben Redirect-URI
  `/auth/iserv/callback` weiter, alle Konten bleiben verbunden.
- Weitere Anbieter laufen unter `/auth/sso/<ID>/…`; jeder bekommt einen eigenen Knopf. Konten dieser Anbieter heißen
  intern `sso:<ID>:<sub>` (Subjects verschiedener Anbieter können sich nie überschneiden); `user_identities` hält fest,
  wer sich über welchen Anbieter anmeldet.
- `/auth/iserv/login` führt ohne .env-Anbieter zum ersten eingeschalteten Anbieter.

## 3. Demo-Anmeldung und „noch nicht eingerichtet“

- `DEMO_MODE=true` schaltet die Demo-Anmeldung immer ein, `DEMO_MODE=false` immer aus.
- Ohne `DEMO_MODE`: in Produktion (`NODE_ENV=production`) aus; in der Entwicklung an, solange kein Anbieter eingerichtet ist.
- Ohne Anbieter und ohne Demo zeigt die Anmeldeseite „Noch keine Anmeldung eingerichtet“ mit einem Link zur
  Einrichtung (`/einrichtung`).
- Klassen von Hand anlegen geht, solange kein eingeschalteter Anbieter Klassen aus Gruppen liefert.

## 4. Technik

| Teil | Datei |
|---|---|
| Tabellen `sso_providers`, `user_identities`, `auth_audit` (additiv) | `packages/kern/server/sso-schema.ts` |
| Anbieter zur Laufzeit, `authState`, `/api/config` | `packages/kern/server/sso-providers.ts` |
| Anmeldeablauf, Testanmeldung, Discovery-Zwischenspeicher | `packages/kern/server/oidc.ts` |
| Claims und Zuordnung je Anbieter | `packages/kern/server/sso-provision.ts` |
| Admin-API `/api/admin/sso` | `packages/kern/server/sso-admin-routes.ts` |
| Admins aus Admin-Gruppen | `packages/kern/server/sso-admins.ts` (`isSsoGroupAdmin`) |
| Verschlüsselung | `packages/kern/server/secret-box.ts` |
| Oberfläche | `packages/kern/src/ui/AdminAnmeldung.tsx`, Knöpfe der Anmeldeseite `AnmeldeKnoepfe.tsx` |
| Tests | `packages/kern/server/tests/mit-app/sso.test.ts` (mit `mock-oidc.ts`), `packages/kern/server/tests/secret-box.test.ts` |

---

# Teil A: IServ über die .env


## A1. Was IServ bereitstellt (Rechercheergebnis)

| Thema | Stand | Quelle |
|---|---|---|
| Clients werden unter **Verwaltung → System → Single-Sign-On** angelegt | ✅ | [IServ-Doku: Single-Sign-On](https://doku.iserv.de/manage/system/sso/) |
| Felder: Name, *Vertrauenswürdig*, Client-ID + Client-Geheimnis, Zugriff nur für bestimmte Gruppen/Rollen, erlaubte Grant-Types, erlaubte Scopes, Redirect-URIs | ✅ | ebd. |
| Endpunkte: `/iserv/auth/auth` (Autorisierung), `/iserv/auth/public/token` (Token), `/iserv/auth/userinfo`, `/iserv/auth/public/jwk` | ✅ | ebd. |
| Scopes `openid`, `email`, `profile`, `iserv:groups`, `iserv:roles`, `iserv:uuid` | ✅ | ebd. |
| Benutzer:innen brauchen das Recht **„OAuth verwenden“** | ✅ | ebd. |
| Discovery-Dokument unter `https://<iserv>/.well-known/openid-configuration`, `issuer` = Basis-URL (z. B. `https://meine-schule.de`), Token-Authentifizierung nur `client_secret_post`, ID-Token mit RS256, `subject_types_supported: pairwise` | ✅ (echte Instanz) | [well-known.dev: hittorf-iserv.de](https://well-known.dev/resources/openid_configuration/sites/hittorf-iserv.de) |
| Gruppen-Claim `groups` als Objekt, Schlüssel = Gruppen-ID, Einträge `{ id, uuid, act, name }` (z. B. `act: "schueler"`, `name: "Schüler"`), dazu `preferred_username`, `name`, `given_name`, `family_name`, `email` | ✅ (echter Token-Dump) | [BookStack-Issue #5496](https://github.com/BookStackApp/BookStack/issues/5496) |
| Der Gruppen-Claim heißt je nach Version evtl. `iserv:groups` statt `groups` | ⚠️ (Bericht eines anderen Projekts) | [curriculr-terminplan](https://github.com/juwagn/curriculr-terminplan) |
| Format des Rollen-Claims (`roles`/`iserv:roles`) | ⚠️ nicht dokumentiert – Merici akzeptiert Strings, Objekt-Listen und Objekt-Maps | – |
| Standardrollen „Lehrer“ und „Schüler“ (aus dem Paket Schulserver) | ✅ | [IServ-Doku: Rollen](https://doku.iserv.eu/manage/user/roles/) |
| **PKCE** (`code_challenge`, S256) | ⚠️ nicht offiziell dokumentiert; das Discovery-Dokument nennt keine `code_challenge_methods_supported`. Merici sendet PKCE trotzdem (schadet nicht, wenn IServ es ignoriert). Falls die Anmeldung scheitert: `OIDC_PKCE=false`. | – |
| Öffentliche Clients (ohne Geheimnis) | ⚠️ nicht dokumentiert – Merici nutzt einen **vertraulichen** Client, das Geheimnis bleibt auf dem Server | – |
| Gruppen-Mitgliederlisten per API (OneRoster, `iserv:oneroster`, `iserv:idm:api-read`) | ⚠️ tauchen in `scopes_supported` echter Instanzen auf und IServ wirbt mit OneRoster, eine öffentliche Doku für Drittanbieter gibt es aber nicht → **nicht implementiert**, siehe Abschnitt 6 | [IServ: Schnittstellen](https://iserv.de/die-iserv-schulplattform/funktionen/identitaetsmanagement-und-schnittstellen) |

---

## A2. Client in IServ anlegen (Schritt für Schritt)

Voraussetzung: Merici läuft bereits unter einer festen HTTPS-Adresse, z. B. `https://mathe.meine-schule.de` beim
einzelnen Container (siehe Abschnitt 7). Diese Adresse ist `PUBLIC_URL`. Im gemeinsamen Container ist es die Adresse mit
Fach, z. B. `https://merici.meine-schule.de/mathe`.

1. Als Admin in IServ anmelden → **Verwaltung → System → Single-Sign-On** → **Hinzufügen** (OAuth/OpenID-Connect-Client).
2. **Name:** `Merici` (sehen die Nutzer:innen auf der Zustimmungsseite).
3. **Vertrauenswürdig:** *Ja* ist bequemer (keine Zustimmungsfrage bei jeder Anmeldung). Laut IServ-Doku nur für
   Anwendungen, die ihr selbst betreibt und deren Datenschutz geklärt ist; sonst *Nein*.
4. **Zugriff (Gruppen/Rollen):** Empfohlen: nur Rollen **Lehrer** und **Schüler** (sonst könnten sich z. B. Eltern
   anmelden und würden als Schüler:in ohne Klasse behandelt). Leer = alle.
5. **Grant-Types:** nur **Authorization Code** anhaken. (Password, Client Credentials, Implicit und Refresh Token
   werden nicht gebraucht.)
6. **Scopes:** `openid`, `profile`, `iserv:groups`, `iserv:roles`, `iserv:uuid` freigeben
   (oder das Feld leer lassen = alle erlaubt). `email` nur, wenn ihr CSV-Listen mit E-Mail-Adressen importiert.
7. **Redirect-URI:** genau `PUBLIC_URL` + `/auth/iserv/callback`. Im gemeinsamen Container reicht ein Client, dort
   für jedes laufende Fach eine Redirect-URI eintragen:

   ```
   https://merici.meine-schule.de/mathe/auth/iserv/callback
   https://merici.meine-schule.de/physik/auth/iserv/callback
   https://merici.meine-schule.de/informatik/auth/iserv/callback
   ```

   Beim einzelnen Container z. B. `https://mathe.meine-schule.de/auth/iserv/callback`.
   Der Server gibt die richtige Adresse beim Start aus (`[sso] Im IServ-Client als Redirect-URI eintragen: …`).

   **Nur eine Redirect-URI im gemeinsamen Container:** Mit `OIDC_GEMEINSAMER_CALLBACK=an` (Standard aus) genügt
   genau eine Adresse am Wurzelpfad, ohne Fach:

   ```
   https://merici.meine-schule.de/auth/iserv/callback
   ```

   `PUBLIC_URL` ist dabei die Adresse des Verteilers ohne Fach. Jedes Fach schickt diese eine Adresse als `redirect_uri`
   (bei der Anmeldung und beim Tausch des Codes), der `state` beginnt mit dem Fach (`mathe.<Zufall>`). Der Verteiler
   liest das Fach aus dem `state`, prüft es gegen die laufenden Fächer und reicht die Anfrage intern an
   `/<fach>/auth/iserv/callback` weiter (der Browser wird nicht weitergeleitet). Fehlt das Fach oder ist es unbekannt,
   antwortet der Verteiler mit einer neutralen Seite (400). Der Schalter gilt für alle Fächer gleich (ohne Fach-Präfix,
   `MATHE__OIDC_GEMEINSAMER_CALLBACK` bricht den Start ab) und wirkt nach einem Neustart des Containers. Die Pfad-Adressen
   je Fach bleiben bei IServ eingetragen, bis alle auf die neue Anmeldung umgestellt sind; eine laufende Anmeldung vor
   dem Umschalten endet mit dem Hinweis „abgelaufen“. Auch die stille Anmeldung („Fach öffnen“) und die Messseite des
   Testsystems nutzen dieselbe Adresse. Die Kennung einer Person (`sub`) hängt am Client, nicht an der Redirect-URI:
   Das Umstellen ändert keine Konten. Für Anbieter aus der Verwaltung zeigt die Oberfläche dann die Adresse
   `…/auth/sso/<ID>/callback` ohne Fach an, je Anbieter genau eine.

   **Bewusste Abweichung beim Flow-Cookie:** Im gemeinsamen Modus liegt das kurzlebige Anmelde-Cookie am Wurzelpfad
   (`/auth/iserv`, bei Anbietern aus der Verwaltung `/auth/sso/<ID>`) und heißt `<alter Name>_<fach>`. Unter dem Fach-Pfad
   würde der Browser es nicht an `/auth/iserv/callback` schicken. Eine Verwechslung zwischen Fächern ist ausgeschlossen:
   Der Name trägt das Fach, die Anmeldezeile liegt in der Tabelle des Fachs, und das Fach prüft zuerst sein `state`-Präfix,
   bevor es Cookie oder Zeile anfasst. Das Cookie ist für alle Fächer unter diesem Pfad sichtbar, aber `HttpOnly` und zufällig.
8. Speichern. **Client-ID** und **Client-Geheimnis** kopieren und in die `.env` von Merici eintragen:

   ```ini
   ISERV_URL=https://meine-schule.de
   OIDC_CLIENT_ID=…
   OIDC_CLIENT_SECRET=…
   PUBLIC_URL=https://mathe.meine-schule.de
   DEMO_MODE=false
   ```

   Im gemeinsamen Container steht `PUBLIC_URL` ohne Fach (`https://merici.meine-schule.de`), die Fächer hängt der
   Container selbst an.

9. Prüfen, dass alle Nutzer:innen das Recht **„OAuth verwenden“** haben (Verwaltung → Benutzer → Rollen, bei
   „Lehrer“ und „Schüler“). Ohne dieses Recht lehnt IServ die Anmeldung ab.
10. Merici neu starten. Im Log erscheint `[sso] IServ-SSO aktiv`. Auf der Startseite gibt es jetzt den Knopf
    **„Mit IServ anmelden“**.

**Test:** Erst mit einem Lehrer-Konto, dann mit einem Schüler-Konto anmelden. Im Server-Log steht pro Anmeldung
eine Zeile wie `[sso] Anmeldung: Lehrkraft 3f64…, 2 Klasse(n)`. Steht dort
`Gruppen-Claim fehlt`, ist der Scope `iserv:groups` nicht freigegeben.

**Wenn es nicht klappt:**

| Meldung im Log | Ursache / Lösung |
|---|---|
| `Discovery … fehlgeschlagen … verwende die bekannten IServ-Endpunkte` | Discovery nicht erreichbar. Meist unkritisch. Scheitert die Anmeldung danach mit „unexpected iss“, `OIDC_ISSUER` auf den Wert von `issuer` aus `https://<iserv>/.well-known/openid-configuration` setzen. |
| `invalid_client` | Client-ID/Geheimnis falsch kopiert. |
| `redirect_uri` / „Ungültige Weiterleitung“ bei IServ | Redirect-URI im IServ-Client stimmt nicht exakt mit `PUBLIC_URL/auth/iserv/callback` überein (http/https, Schrägstrich, Subdomain). |
| `invalid_scope` | Einer der Scopes aus `OIDC_SCOPES` ist im Client nicht freigegeben. |
| `invalid_grant` beim Token-Abruf | evtl. PKCE nicht unterstützt → `OIDC_PKCE=false` versuchen. |
| Alle landen als Schüler:in | Rollen-/Gruppennamen passen nicht zu `TEACHER_ROLES`/`TEACHER_GROUPS`, siehe Abschnitt 3. |

Nach einem Fehler leitet der Server auf `/?anmeldung=<grund>` weiter (`abgebrochen`, `abgelaufen`, `fehler`,
`iserv-nicht-erreichbar`).

---

## A3. Wer ist Lehrkraft, was ist eine Klasse?

**Lehrkräfte** erkennt Merici bei jeder Anmeldung neu:

- an einer **Rolle** aus `TEACHER_ROLES` (Standard: `Lehrer, Lehrerin, Lehrkraft, Lehrkräfte, ROLE_TEACHER, teacher`), oder
- an einer **Gruppe** aus `TEACHER_GROUPS` (Standard: `lehrer, lehrerinnen, lehrkraefte`).

Groß-/Kleinschreibung, Umlaute (ä = ae), Punkte, Binde- und Leerzeichen spielen keine Rolle. Alle anderen gelten als
Schüler:innen. „Kollegium“ ist absichtlich nicht voreingestellt, weil darin oft auch Verwaltungspersonal ist – bei
Bedarf ergänzen.

**Klassen** entstehen aus den IServ-Gruppen der Person, die sich anmeldet. Eine Gruppe gilt als Klasse/Kurs, wenn
ihr Name oder Account zu `CLASS_GROUP_PATTERN` passt **oder** in `CLASS_GROUP_ALLOWLIST` steht. Das Standardmuster

```
^(?:klasse|kl|mathematik|mathe|ma|m)?[\s._-]*0?(?<grade>[1-9]|1[0-3])[\s._-]?[a-z]{1,2}$
```

trifft z. B. `Klasse 5a`, `klasse.5a`, `klasse-05a`, `5a`, `10b`, `MA-5a`, `Mathe 6c`, `Mathematik 7b`, `Kl. 9d` –
aber nicht `Schüler`, `Kollegium`, `Eltern 5a`, `Abitur 2025`, `Q1`. Der Jahrgang wird aus dem Namen gelesen.
In den Sprach-Apps trifft es neben Klassen auch die Kurse des eigenen Fachs, z. B. `la6`, `fr6-1` oder `sn6-2`.
Eigene Muster sind reguläre Ausdrücke (JavaScript, ohne Groß-/Kleinschreibung); die benannte Gruppe `(?<grade>…)`
liefert den Jahrgang, fehlt sie, nimmt Merici die erste Zahl 1–13 im Namen. Beispiele:

```ini
# nur Mathe-Kurse wie „M-7a“ oder „mathe.7a“
CLASS_GROUP_PATTERN=^(?:m|mathe)[.-]0?(?<grade>\d{1,2})[a-z]$
# nur die Allowlist verwenden
CLASS_GROUP_PATTERN=
CLASS_GROUP_ALLOWLIST=klasse.5a,klasse.5b,foerderkurs-mathe
```

Tipp: Wie eure Gruppen heißen, seht ihr unter Verwaltung → Benutzer → Gruppen (Spalten „Name“ und „Account“).

**Beispiel aus dem Betrieb:** Klassengruppen heißen dort „Klasse5a“, Oberstufenkurse z. B. „eA12-MA2“ oder
„ga13-ma1“. Übernommen werden sollen nur die Mathe-Kurse. Lehrkräfte sind Mitglied der Klassengruppen, die Lehrerrolle
heißt „Lehrer“. In der `.env` steht das Muster **in einfachen Anführungszeichen**, sonst deutet Docker Compose das `$`
am Ende als Variable:

```ini
TEACHER_ROLES=Lehrer
CLASS_GROUP_PATTERN='^(?:klasse[\s._-]*0?(?:[5-9]|1[0-3])[a-z]|(?:ea|ga)[\s._-]*1[1-3][\s._-]*ma\d*)$'
```

Erkannt: `Klasse5a`, `klasse10b`, `eA12-MA2`, `ga13-ma1` (Jahrgang 5/10/12/13). Nicht erkannt: `ga13-de1`, `Lehrer`,
`Schüler`, `Klasse14a`.

**Kursniveau (Jahrgang 12/13):** Aus dem Gruppennamen bzw. -account wird zusätzlich das Niveau erkannt (nur bei Jahrgang
12 oder 13): `eA…`/`lk`/„erhöht“ → eA (Leistungskurs), `ga…`/`gk`/„grund“ → gA (Grundkurs), z. B. `eA12-MA2` → eA,
`ga13-ma1` → gA. Nicht erkennbare Kurse (`ma1`, `Klasse 12b`) stellt die Lehrkraft in den Klasseneinstellungen ein. Siehe
docs/EAGA.md.

### Erste Anmeldung testen

1. Nach dem Deploy im Server-Log prüfen: `[sso] IServ-SSO aktiv …`, die Redirect-URI und `[demo] Demo-Anmeldung aus.`
   Die Client-ID steht dort nur gekürzt.
2. Log mitlesen, im gemeinsamen Container: `docker logs -f merici | grep "\[sso\]"` (jede Zeile trägt das Fach vorne,
   z. B. `[mathe]`). Beim einzelnen Container den Namen des Fach-Containers nehmen, z. B. `docker logs -f mericimathe`.
3. Als Lehrkraft anmelden. Im Log erscheint `[sso] Anmeldung: Lehrkraft …, N Klasse(n)`. Danach als Schüler:in anmelden,
   dort erscheint `Schüler:in …, N Klasse(n)`.
4. `Keine der N Gruppen passt zu CLASS_GROUP_PATTERN …` bedeutet: Das Konto ist in keiner passenden Gruppe. Bei Testkonten
   ohne Klassengruppe ist das erwartet. Solche Konten können frei üben, erscheinen aber in keiner Klasse.
5. Scheitert die Anmeldung, steht der Grund als `[sso] IServ meldet: …` bzw. `[sso] Anmeldung fehlgeschlagen: …` im Log.
   Typische Ursachen: Das Recht „OAuth verwenden“ fehlt, die Redirect-URI weicht ab, oder IServ lehnt PKCE ab
   (dann `OIDC_PKCE=false`).

---

## A4. Wie Klassenlisten nach Merici kommen („Roster-Sync“) – und wo die Grenzen sind

**Ehrlich gesagt:** Über OpenID Connect sieht Merici nur die Gruppen der Person, **die sich gerade anmeldet**.
Eine vollständige Klassenliste vorab liefert IServ über diese Schnittstelle nicht. Merici kombiniert deshalb zwei Wege:

**a) Just-in-time beim Anmelden (automatisch)**
- Beim Login werden Person, Rolle und passende Gruppen → Klassen angelegt bzw. aktualisiert.
- Schüler:innen werden Mitglied der Klasse. Lehrkräfte der IServ-Gruppe werden ebenfalls als Mitglied geführt – das
  gibt aber **keinen Einblick in Daten** (siehe „Wer sieht welche Klassendaten?“ in Abschnitt 5). Die Mathe-Lehrkraft
  übernimmt die Klasse mit „Ich unterrichte hier Mathe“ oder mit ihrer ersten Zuweisung. Wer nicht in der IServ-Gruppe
  ist, lässt sich vom Admin aufnehmen, bekommt eine Freigabe vom Owner oder legt eine eigene Klasse an (b).
- Gruppen, die beim nächsten Login nicht mehr im Token stehen, werden aus Merici entfernt (nur Mitgliedschaften,
  die aus IServ stammen – von Hand oder per CSV hinzugefügte bleiben).
- Fehlt der Gruppen-Claim ganz (Scope nicht freigegeben), bleibt alles, wie es ist; im Log steht ein Hinweis.
- **Folge:** Eine Schülerin erscheint in der Klassenansicht erst, nachdem sie sich einmal angemeldet hat.

**b) CSV-Import (Lehrkraft, in der Klassenansicht)**
- Damit die Lehrkraft schon vorher die ganze Klasse sieht, kann sie eine Liste importieren, z. B. den Export aus
  IServ (Verwaltung → Benutzer → **Exportieren**; laut IServ-Doku enthält die CSV die Spalten der aktuellen
  Tabellenansicht ✅ – vorher nach der Klassengruppe filtern ⚠️ und die Spalte „Account“ einblenden)
  oder eine selbst geschriebene Liste.
- Erkannt werden Kopfzeilen wie `Vorname`, `Nachname`/`Name`, `Account`/`Benutzername`/`Login`, `E-Mail`;
  Trennzeichen `;`, `,` oder Tab; ohne Kopfzeile werden Accountnamen (`vorname.nachname`) und E-Mails erkannt,
  der Rest ist der Name. Beispiel:

  ```csv
  Vorname;Nachname;Account
  Anna;Test;anna.test
  Ben;Muster;ben.muster
  ```

- Importierte Schüler:innen erscheinen als „noch nicht angemeldet“. **Beim ersten IServ-Login** werden sie über den
  **Accountnamen** (`preferred_username`) automatisch mit ihrem Konto verknüpft – Fortschritt und Klasse bleiben erhalten.
  Ohne Accountnamen geht das nur über die E-Mail-Adresse (dann Scope `email` freigeben); sie wird bis zur
  Verknüpfung nur als HMAC-Prüfsumme gespeichert und danach gelöscht.
- Einträge nur mit Namen (ohne Account/E-Mail) lassen sich **nicht** automatisch verknüpfen.
- Lehrkräfte werden per CSV nie hinzugefügt (sonst könnte man Kolleg:innen Zugriff auf eine Klasse geben).

---

## A5. Datenschutz

Eine Vorlage für die Datenschutzhinweise der Schule (mit Angaben fürs Verarbeitungsverzeichnis) steht in [DATENSCHUTZ-MUSTER.md](DATENSCHUTZ-MUSTER.md).

- **Gespeichert** werden nur: Name, IServ-Accountname, IServ-ID (`sub`, bei IServ pro Client pseudonymisiert, und
  ggf. die IServ-UUID), Rolle, Klassen-Mitgliedschaften, Zuweisungen, Übungsrunden (Block, Startstufe, Anzahl
  richtig/gesamt, Punkte, Zeitpunkt) und der Lernstand je Block = Kompetenz (aktuelle Stufe, Serie, gemeisterte
  Stufe mit Zeitpunkt, Versuche/gelöst, beste Runde, Anzahl Runden, zuletzt geübt).
- **Fehlerarten je Runde** (Schema 16, `results.mistakes_json`): höchstens 5 Stichworte je Runde, z. B. „Spalte
  verrutscht · 2× · 1× selbst verbessert“, dazu die Regel aus der Aufgabe – **keine Eingaben**. Das ist Lernstand wie
  die Punkte einer Runde: Es bleibt auch bei `ATTEMPT_LOG_DAYS=0` und wird nur mit der Runde gelöscht (Konto
  löschen). Daraus entstehen „Darauf achten“ für das Kind und der Überblick für die Lehrkraft.
- **Lösungsprotokolle:** Damit die Lehrkraft sehen kann, *was* ein Kind abgeschickt hat („Was war falsch, was
  richtig?“), wird zu jeder Runde ein Protokoll gespeichert: die gestellten Aufgaben (wie das Kind sie gesehen hat)
  und bei jeder Prüfung die Eingaben je Lücke (Zahlen, gewählte Optionen, gesetzte Punkte) mit Bewertung und
  Uhrzeit, dazu ob Tipp/Lösung geöffnet wurden. **Keine Freitexte**, keine Tastatur- oder Mausverläufe.
  Sichtbar nur für Lehrkräfte der Klasse des Kindes. Aufbewahrung: `ATTEMPT_LOG_DAYS` (Standard 365 Tage); ältere
  Protokolle löscht der Server beim Start und stündlich – Ergebnis und Lernstand bleiben. `ATTEMPT_LOG_DAYS=0`
  schaltet die Protokolle ganz ab. Ein Protokoll über 300 KB je Runde wird nicht gespeichert. **Keine** E-Mail-Adressen im Klartext, keine Passwörter, keine IServ-Tokens (Access-
  und ID-Token werden nur während der Anmeldung verwendet und verworfen). Nicht passende IServ-Gruppen (z. B. AGs,
  „Schüler“) werden nicht gespeichert.
- Standard-Scopes ohne `email` – nur freigeben, wenn für den CSV-Abgleich nötig.
- **Öffentliche Übungsseiten** (`/#/tp/<adresse>`, alte Links `/#/uebungsseite/<adresse>` gehen weiter): Zusammenstellungen von Blöcken, die Kinder **ohne
  Konto** üben können – dabei wird **nichts gespeichert**. Lehrkräfte legen eigene Seiten an und entscheiden, ob sie
  veröffentlicht sind; die öffentliche Antwort enthält nur Titel, Texte und Blöcke, **keinen Namen der Lehrkraft**
  (bitte auch in Titel/Einleitung keine Namen von Kindern schreiben). Wer die Adresse kennt, kann die Seite öffnen.
  Änderungen/Zurückziehen werden nach spätestens einer Minute sichtbar (kurzes Zwischenspeichern im Browser/Proxy).
- **Übungsblätter** (von Lehrkräften zusammengestellte konkrete Aufgaben): gespeichert werden Titel, Hinweis, Art und
  die Aufgaben selbst – keine Daten über Kinder. Zugewiesene Blätter sehen nur Kinder der Klasse; mit Adresse und
  „veröffentlicht“ sind sie unter `/#/blatt/<adresse>` ohne Konto übbar (ohne Speicherung, ohne Namen der Lehrkraft).
  Wird ein Blatt gelöscht, verschwinden die Zuweisungen darauf; die Ergebnisse der Kinder bleiben (mit dem damaligen Titel).
- **Rückmeldungen „Ergibt keinen Sinn?“:** Im Aufgaben-Player kann jede:r (auch ohne Konto auf öffentlichen Seiten)
  melden, dass eine Aufgabe, ein Tipp, eine Rückmeldung oder ein Lösungsweg keinen Sinn ergibt – mit Kategorie und
  kurzem **Freitext** (3–500 Zeichen). Gespeichert werden dazu: Zeitpunkt, Konto (falls angemeldet) mit Rolle und erster
  Klasse, Block/Stufe/Aufgabe (die Aufgabe selbst, höchstens 60 KB), die Versuche und Eingaben im aktuellen Schritt,
  der Stand (bearbeiten/falsch/Lösung gezeigt), Adresse und Quelle (Block, Zuweisung, Übungsseite, öffentliche Seite).
  **Keine IP-Adressen** (sie werden nur kurz im Arbeitsspeicher zum Drosseln genutzt: höchstens 20 Meldungen je
  Person bzw. IP und Stunde). Alles lesen und löschen können **nur Admins** (`ADMIN_ACCOUNTS`). Lehrkräfte lesen die Meldungen der Kinder
  aus ihren Klassen, mit eigenem Status und kurzer Notiz.
  Wird ein Konto gelöscht, bleibt die Meldung ohne Personenbezug erhalten.
- **Vorschläge „Aufgabentyp vorschlagen“:** Lehrkräfte können auf der Übersicht, auf Kapitel-/Blockseiten und in der
  Übungsauswahl einen neuen Aufgabentyp vorschlagen (Thema, was geübt werden soll, optional Beispiel und Eingabeform).
  Gespeichert mit Name der Lehrkraft; lesen und bearbeiten (neu/geplant/umgesetzt/abgelehnt, Notiz) nur Admins.
- **Klassen ausblenden:** Jede Lehrkraft kann Klassen aus ihrer Liste ausblenden (nur Anzeige – Rechte, Zuweisungen
  und Ergebnisse bleiben; die Übersicht und Auswahllisten zeigen sie nicht mehr). Löschen lassen sich nur von Hand
  angelegte Klassen (durch die betreuende Lehrkraft; Zuweisungen und Klassenliste verschwinden, Ergebnisse und
  Lernstand der Kinder bleiben). Mit IServ-SSO kommen Klassen nur aus IServ – „Klasse anlegen“ gibt es dann nicht.
- **Startseite der Lehrkraft:** zeigt nur Kinder der eigenen Klassen (Aktivität der letzten 7 Tage, offene Zuweisungen,
  wer Unterstützung braucht). Es werden dafür keine zusätzlichen Daten gespeichert.
- **Rechte:** siehe „Wer sieht welche Klassendaten?“ unten. Schüler:innen sehen nur ihre eigenen Klassen,
  Zuweisungen und ihren eigenen Fortschritt. Ergebnisse von Lehrkräften werden nicht gespeichert.
- **Serverstandort:** Merici sollte auf einem Server in der EU laufen, idealerweise bei der Schule bzw. dem
  Schulträger. Wird ein externer Hoster genutzt, ist ein **Auftragsverarbeitungsvertrag (AV-Vertrag, Art. 28 DSGVO)**
  mit dem Hoster nötig; der Schulträger bzw. die Schulleitung ist Verantwortliche:r.
- Die Verarbeitung gehört ins **Verzeichnis der Verarbeitungstätigkeiten** der Schule; die Datenschutzbeauftragten
  vorher einbinden. Rechtsgrundlage ist in der Regel das jeweilige Landesschulgesetz (Unterrichtszweck).
- **Löschen:** Admins löschen ein Kind mit allen Daten in der Klassenansicht („Ganz löschen“). Mit `KINDER_LOESCHEN_TAGE` (Standard aus, ab 180)
  löscht Merici Konten von Kindern ohne Aktivität selbst, mit `KINDER_LOESCHEN_NUR_ZAEHLEN=an` zuerst als Probelauf. Konten von Lehrkräften
  haben noch keine Löschfrist. Gelöschte Daten bleiben in den Sicherungen bis zum Ende ihrer Aufbewahrung.
- **KI bei Freitextaufgaben (Physik):** `KI_FREITEXT=aus` sperrt die Auswertung durch OpenRouter und Schul-KI. MCP-Zugang (`MCP_ENABLED`) und
  Werkstatt-KI (Verwaltung) haben eigene Einstellungen und bleiben davon unberührt.
- Sitzungs-Cookies sind HttpOnly, SameSite=Lax und – mit HTTPS – Secure; die Sitzung gilt 30 Tage ab letzter Nutzung
  (damit Schüler:innen auf Schul-iPads angemeldet bleiben; `SESSION_DAYS` anpassbar). Abmelden beendet sie sofort.

---

### Wer sieht welche Klassendaten?

IServ-Klassengruppen enthalten **alle** Lehrkräfte einer Klasse – auch die anderer Fächer. Deshalb gilt:

| Rolle in Merici | Namen der Kinder, Ergebnisse, Protokolle, Zuweisungen | Aufgaben stellen | Klassenliste importieren | Freigeben/Abgeben |
|---|---|---|---|---|
| **Betreuende Lehrkraft (Owner)** | ja | ja | ja | ja |
| **Freigabe „bearbeiten“** | ja | ja (eigene Zuweisungen auch löschen) | ja | nein |
| **Freigabe „nur ansehen“** | ja | nein | nein | nein |
| **Nur Mitglied der IServ-Gruppe** | **nein** (sieht nur Klassenname und wer betreut) | nur wenn noch niemand betreut – dann wird sie Owner | nein | nein |
| **Andere Lehrkraft** | nein (Klasse unsichtbar) | nein | nein | nein |

- **Owner werden:** mit „Ich unterrichte hier Mathe“ oder automatisch mit der ersten Zuweisung auf eine Klasse ohne
  Owner (bei gleichzeitigen Versuchen gewinnt genau eine Lehrkraft). Wer eine Klasse von Hand anlegt, betreut sie.
- **Freigeben:** nur der Owner, pro Lehrkraft „nur ansehen“ oder „bearbeiten“, jederzeit widerrufbar. Vorgeschlagen
  werden zuerst die Lehrkräfte der IServ-Gruppe, dann alle anderen angemeldeten Lehrkräfte.
- **Abgeben / übertragen:** Beim Abgeben enden alle Freigaben; die Daten bleiben erhalten, bis jemand die Klasse
  übernimmt. Beim Übertragen wird die gewählte Lehrkraft Owner, die bisherige verliert den Zugriff.
- **Halbjahreswechsel:** Verliert eine Lehrkraft in IServ die Mitgliedschaft, **bleibt** sie Owner bzw. behält ihre
  Freigabe (Klassen wechseln oft nicht zum Halbjahr). Wechselt die Mathe-Lehrkraft, sollte die bisherige die Klasse
  **übertragen oder abgeben** – das ist bewusst eine Handlung, kein Automatismus.
- **Startseite:** zeigt nur Klassen mit Zugriff und mindestens einer Zuweisung.
- Bei der Umstellung (Schema 7) wurde Owner, wer auf der Klasse die älteste Zuweisung gestellt hat; manuell angelegte
  Klassen gehören ihrem Ersteller; alle übrigen Klassen haben zunächst keinen Owner.

### Wer sieht die Rückmeldungen „Ergibt keinen Sinn?“

| Rolle | melden | lesen (Kommentar, Aufgabe, Name, Klasse) | erledigen / Notiz / löschen |
|---|---|---|---|
| **Admin** (`ADMIN_ACCOUNTS`, nur Lehrkraft-Konten; im Demo-Modus die Demo-Lehrkraft) | ja | ja, alle | ja |
| **Andere Lehrkräfte** | ja (Meldungen und Vorschläge) | nur Meldungen der Kinder aus Klassen, auf die sie Zugriff haben | eigener Status und Notiz mit Bearbeitungsrecht in der Klasse, nicht löschen |
| **Schüler:innen** | ja (nur Meldungen, keine Vorschläge) | nein (nur die eigene Bestätigung „Danke!“) | nein |
| **Ohne Anmeldung** (öffentliche Übungsseite/-blatt) | ja (ohne Personenbezug) | nein | nein |

- Admins tragen ihren IServ-Accountnamen in `ADMIN_ACCOUNTS` ein (Kommaliste, z. B. `ADMIN_ACCOUNTS=vorname.nachname`);
  danach erscheint in ihrer Kopfzeile „Rückmeldungen“ mit der Zahl neuer Meldungen.
- Kommentare können Namen enthalten, wenn ein Kind sie hineinschreibt. Admins können sie löschen. Erledigte
  Meldungen regelmäßig löschen.

## A6. Mögliche Erweiterung: Klassenlisten direkt aus IServ

Echte IServ-Instanzen melden in ihrem Discovery-Dokument weitere Scopes, u. a. `iserv:oneroster`,
`iserv:idm:api-read` und `iserv:access-groups`, und IServ nennt **OneRoster** als unterstützte Schnittstelle. Damit
ließen sich Klassenlisten vermutlich vorab abrufen (OneRoster 1.1: `/classes`, `/classes/{id}/students`). Diese
Scopes können im Admin-Formular aber nicht ausgewählt werden („interne Scopes für IServ-Module“), und eine
öffentliche API-Doku gibt es nicht. **Deshalb ist das nicht implementiert.** Wer es angehen will: beim IServ-Support
nach Zugang zur OneRoster-/IDM-Schnittstelle für Drittanwendungen fragen; der Client-Credentials-Grant wäre dafür
der passende Weg.

---

## A7. Betrieb

Mit Docker: alle Fächer in einem Container nach [apps/merici-alle/README.md](../../../apps/merici-alle/README.md) (empfohlen), dort auch der Reverse-Proxy.
Die folgenden Punkte beschreiben den Betrieb einer einzelnen App ohne Docker.

```bash
npm ci
npm run build          # baut die Oberfläche nach dist/ und prüft die Typen
npm start              # NODE_ENV=production, liest .env, liefert dist/ + API auf PORT (Standard 8787)
```

- **HTTPS über Reverse-Proxy** (nginx, Caddy, Traefik …) vor Port 8787. Beispiel Caddy:

  ```
  mathe.meine-schule.de {
      reverse_proxy 127.0.0.1:8787
  }
  ```

  Beispiel nginx (Ausschnitt): `proxy_pass http://127.0.0.1:8787; proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;`. Wichtig: der `Host`-Header muss durchgereicht werden (Schutz
  gegen Cross-Site-Anfragen vergleicht Origin und Host), und `PUBLIC_URL` muss die https-Adresse sein.
- Den Node-Prozess dauerhaft betreiben, z. B. mit einer systemd-Unit (`ExecStart=/usr/bin/npm start`,
  `WorkingDirectory=/opt/mericimathe`, `Restart=always`) oder im Container.
- **Backup:** Die gesamte Datenbank ist eine Datei (`DATABASE_PATH`, Standard `data/mericimathe.sqlite`, dazu
  `-wal`/`-shm` im laufenden Betrieb). Konsistente Sicherung im laufenden Betrieb:

  ```bash
  npx tsx --env-file-if-exists=.env server/backup.ts            # → data/backups/merici-mathe-JJJJ-MM-TT-HHMM.sqlite
  ```

  z. B. nächtlich per cron, und die Sicherungen verschlüsselt außerhalb des Servers aufbewahren. Wiederherstellen:
  Server stoppen, Sicherung an `DATABASE_PATH` kopieren, starten.
- **Demo-Modus** im Schulbetrieb ausschalten (`DEMO_MODE=false`), sonst kann sich jede:r als Demo-Lehrkraft anmelden.
  Die Demo-Daten (Klasse „5a“, Frau Demo, zehn Kinder) sind in der Datenbank markiert. Kommen neue fertige Blöcke
  (mit Aufgaben-Generator) hinzu oder ändert sich das Demo-Format, erzeugt der Server sie beim Start automatisch neu – echte Konten
  und Klassen bleiben dabei unberührt. Ganz von vorn beginnen: Server stoppen, `data/mericimathe.sqlite*` löschen.
- **Updates:** **Vorher eine Sicherung ziehen** (`server/backup.ts`, siehe oben). Dann `git pull && npm ci && npm run build`
  und den Dienst neu starten. Das Datenbankschema wird beim
  Start automatisch angelegt/aktualisiert; die Umbauten ab Schema 4 erhalten alle Daten (Schema 6 baut die Tabellen
  der Zuweisungen und Ergebnisse verlustfrei neu auf und bricht bei Unstimmigkeiten ohne Änderung ab). Beim Umstieg auf Blöcke (Schema 3) wurden alte Themen-Zuweisungen und
  -Ergebnisse verworfen; Konten, Klassen und importierte Listen blieben erhalten.
- Beim Start meldet der Server, wie viele Blöcke der Katalog hat und wie viele davon schon Aufgaben haben –
  nur diese können geübt und zugewiesen werden.

### Lokal testen ohne echtes IServ

Im Ordner `server/dev/` liegt ein nachgebauter IServ-Anmeldeserver (nur für Tests!):

```bash
npx tsx server/dev/mock-iserv.ts      # Port 9400, Client-ID "mericimathe", Geheimnis "geheim"
ISERV_URL=http://localhost:9400 OIDC_CLIENT_ID=mericimathe OIDC_CLIENT_SECRET=geheim npm run dev
```

Beim Klick auf „Mit IServ anmelden“ kann man dann zwischen einer Lehrkraft (Gruppe „Klasse 5a“), einer Schülerin
und einem Konto ohne Gruppen wählen. Unit-Tests der Claim-Verarbeitung: `npx tsx --test server/tests/*.test.ts`.

### Gemeinsames Konto über die Fächer (optional, Standard aus)

Mit `KONTO_SCHICHT=an` (nur im gemeinsamen Container `apps/merici-alle`, mindestens zwei Fächer in `FAECHER`) legt Merici in der Gesamtdatei Tabellen
`konto__*` an. Eine Konto-Person fasst die Fach-Personen eines Menschen zusammen (je Fach höchstens eine). Fach-Tabellen, Ergebnisse, Klassen und
Rechte bleiben je Fach. Ohne den Schalter gibt es keine Tabelle und kein verändertes Verhalten. Alle Schalter gelten für alle Fächer gleich
(ohne Fach-Präfix), nur `KONTO_SITZUNG` lässt sich je Fach setzen. Änderungen wirken nach einem Neustart des Containers.

| Schalter | Standard | Wirkung |
|---|---|---|
| `KONTO_SCHICHT` | aus | Tabellen, Konto-Personen, Zuordnung der Fach-Personen, Zweifelsfälle, Sperrliste |
| `KONTO_SITZUNG` | aus | eine Konto-Sitzung (Cookie `__Host-mer_session`) für alle Fächer; `KONTO_SESSION_DAYS` (1 bis 365, Standard 30, gleitend) |
| `KONTO_LEERLAUF_MINUTEN` | aus (leer oder 0) | Abmelden nach so vielen Minuten ohne Eingabe (1 bis 1440) in einem Browser ohne den Haken „Auf diesem Gerät angemeldet bleiben“ (Abschnitt „Abmelden nach Inaktivität“ unten). Wirkt nur mit `KONTO_SITZUNG=an` |
| `KONTO_CODE_GEHEIMNIS` | leer | Schlüssel für Anmeldecodes über alle Fächer, Karten „Merici“ und Mitteilungen der Merici-App (mindestens 32 Zeichen, nie ändern). Leer: aus `SESSION_SECRET` abgeleitet; mit `KONTO_SITZUNG=an` bricht der Start dann ab |
| `OIDC_NACH_ABMELDEN` | aus | `login` oder `max_age`: nach „Abmelden“ fragt der Anbieter beim nächsten Anmelden in diesem Browser wieder nach dem Passwort (`prompt=login` bzw. `max_age=0`) |
| `KONTO_ADMIN_UUIDS` | leer | Plattform-Admins als `iserv_uuid`-Werte (Komma oder Leerzeichen), nie Anmeldenamen. Leer: niemand. Ab zwei Werten verlangen heikle Vorgänge eine zweite Person |
| `KONTO_MCP_ABLAUF` | aus | MCP-Schlüssel laufen nach 90 Tagen ohne Benutzung ab, neue nur nach einer Anmeldung von höchstens 15 Minuten. Ein Schlüssel eines Fachs gilt immer nur für sein Fach. Der Ablauf gilt auch für die Schlüssel für alle Fächer (`KONTO_VERWALTUNG`, `<PUBLIC_URL>/mcp`) |
| `KONTO_UEBERSICHT`, `KLASSENLEHRKRAFT_BESTAETIGUNG`, `KONTO_KLASSENGRUPPEN` | aus, `an`, leer | Klassenleitung (nächster Abschnitt) |
| `KONTO_VERWALTUNG` | aus | fachunabhängige Verwaltung unter `<PUBLIC_URL>/verwaltung/` und ein MCP-Server für alle Fächer unter `<PUBLIC_URL>/mcp`. Wirkt nur mit `KONTO_SCHICHT` und einem Fach mit `KONTO_SITZUNG=an` (Einzelheiten: `apps/merici-alle/README.md`). Wer eine Konto-Sitzung hat, findet „Konten“ und „Klassenleitung“ dann dort statt in der Verwaltung des Fachs, alte Adressen leiten um |
| `OIDC_GEMEINSAMER_CALLBACK` | `aus` (Standard), `an` | eine einzige Redirect-URI für alle Fächer (`PUBLIC_URL/auth/iserv/callback`), nur global im Verteiler, nie mit Fach-Präfix (Abschnitt „Nur eine Redirect-URI“ oben) |

**Wie Personen zusammenkommen.**

1. *Automatisch:* Beim Anmelden mit IServ und beim Anlegen der Konto-Personen (`merici-daten konten-verknuepfen`) gilt die IServ-Kennung (`uuid`).
   Passt sie eindeutig, wird verknüpft. Sonst entsteht ein Zweifelsfall (Verwaltung › Konten › Zweifelsfälle), nie eine stille Verknüpfung.
2. *Von Hand (Plattform-Admins):* Verwaltung › Konten › „Fach-Personen verknüpfen“. Gewählt werden zwei Fach-Personen aus zwei verschiedenen
   Fächern (Suche nach dem Namen, mindestens zwei Zeichen, nie eine Liste aller Personen). Das geht auch für Kinder, die sich nur mit Anmeldecode oder
   lokal anmelden und deshalb keine Konto-Person haben: **Die Konto-Person entsteht erst beim Verknüpfen**, in derselben Transaktion. Der Dialog zeigt
   vorher, was geschieht (Vorprüfung ohne Wirkung). Für ausdrückliche Bestätigungen (verschiedene Rollen, Einzelkind-Rechte, Sperrliste) und
   die Zweitbestätigung gelten dieselben Regeln wie beim Zusammenführen. Ein lokales Konto bekommt dadurch keine Konto-Sitzung.
   Ein alter Fach-Anmeldecode eines Kindes, das so einer Konto-Person zugeordnet ist, gibt dagegen in Fächern mit `KONTO_SITZUNG=an` eine
   Konto-Sitzung, die alle Fächer öffnet, in denen es als Kind zugeordnet ist (Paket 15). Ebenso der Anmeldecode für alle Fächer (Karte „Merici“): Er gibt einem Kind eine
   Konto-Sitzung, die nur die Fächer öffnet, in denen es als Kind zugeordnet ist (nie für Personen mit Lehrkraft-Zuordnung), und nur in Fächern mit
   `KONTO_SITZUNG=an`. Auch für eine IServ-Person öffnet eine von Hand angelegte Zuordnung kein anderes Fach still: Sie gilt nicht als frisch bestätigt (kein `claims_stand`), das andere Fach verlangt dort weiter seine eigene Anmeldung. Das Verknüpfen ist im Audit ohne Namen vermerkt (nur Zahlen), Trennen macht es rückgängig, das Paar steht dann auf der Sperrliste.
3. *Antrag einer Lehrkraft:* Lehrkräfte melden unter „Mein Konto“, dass ein Kind ihres Fachs auch in einem anderen Fach Zugang hat. Der Antrag
   verknüpft nichts. Ein Plattform-Admin übernimmt das Kind mit „Verknüpfen“ in die Auswahl, sucht die Gegenseite und prüft sie selbst.

**Passwort vergessen (lokales Konto).** Der Weg bleibt unverändert: `docker exec -it merici node fach.mjs <fach> admin-reset-password <anmeldename>`.
Das Zurücksetzen beendet auch die Konto-Sitzungen der Person (alle Fächer), sie meldet sich danach überall neu an. Ein manuell verknüpftes Konto
verhält sich dabei wie jedes andere.

**Zweitbestätigung.** Mit zwei oder mehr Plattform-Admins wirken heikle Vorgänge (Zusammenführen und Verknüpfen mit Lehrkräften, über Rollen
hinweg, mit Einzelkind-Rechten oder gegen die Sperrliste, Entsperren, Rechte) erst, wenn eine zweite Person sie bestätigt (Frist 24 Stunden,
ein neues Anmelden der bestätigenden Person innerhalb von 15 Minuten ist nötig). Mit einem Wert in `KONTO_ADMIN_UUIDS` entfällt die zweite Bestätigung ausdrücklich, das Audit
vermerkt es. Empfohlen sind zwei Personen.

**Abmelden.** Es gibt zwei Wege. „Abmelden“ (`POST /api/logout`) gilt für diesen Browser: Mit `KONTO_SITZUNG=an` endet die Konto-Sitzung dieses
Browsers und mit ihr jede Fach-Sitzung, die daraus entstanden ist, also in allen Fächern. Andere Geräte bleiben angemeldet, und nur die Push-Abos
dieses Geräts enden. „Überall abmelden“ (`POST /api/konto/abmelden-ueberall`) setzt zusätzlich eine Abmelde-Marke für die Person: Dann gelten auch ihre
Sitzungen und Push-Abos auf allen anderen Geräten nicht mehr. In einem Fach ohne Konto-Sitzung wirkt beides wie vorher nur hier. Die IServ-Sitzung im Browser bleibt bestehen; mit `OIDC_NACH_ABMELDEN` fragt IServ beim nächsten
Anmelden im selben Browser (8 Stunden lang gemerkt) wieder nach dem Passwort. Ohne den Schalter weist „Mein Konto“ darauf hin, aber nur nach
einer Anmeldung über den IServ der `.env` (nicht bei Code-Kindern ohne IServ, lokalen Konten und Anbietern aus der Verwaltung). „Überall abmelden“ fragt
in Mein Konto, im Menü, auf der Startseite und in der Verwaltung (dort im Menü „Mehr“ neben „Abmelden“) mit demselben Dialog nach (`frageUeberall` in `leerlauf-kern.mjs`); Menü, Startseite und Dialog nennen
unter derselben Bedingung, dass IServ angemeldet bleibt. Ohne Konto-Person
(etwa ein Code-Kind ohne Zuordnung) bleibt es beim einfachen Abmelden in diesem Fach.

**Abmelden nach Inaktivität.** Nur mit `KONTO_LEERLAUF_MINUTEN`. In einem Browser endet die Anmeldung nach dieser Zeit ohne Eingabe, für Kinder und
Lehrkräfte, nach einer Anmeldung über IServ ebenso wie mit Anmeldecode. Das wirkt wie „Abmelden“ in diesem Browser, nie wie „Überall abmelden“.

- *Ausnahmen:* Mit dem Haken „Auf diesem Gerät angemeldet bleiben“ und in der installierten App bleibt es bei `KONTO_SESSION_DAYS` (gleitend). Die
  Seite gibt die Wahl beim Anmelden mit: `?geraet=bleiben` oder `?geraet=app` an `/auth/iserv/login` und `/auth/sso/<id>/login` (der Server merkt sie
  im Anmeldeablauf, sie steht nie in der Redirect-URI), `geraet` im Körper von `/api/login-code`, `/api/invitation`, `/api/admin-login` und `/api/setup`.
- *Anmeldecodes:* Ohne Haken höchstens 12 Stunden wie bisher. Mit Haken oder in der App gilt ein Code für alle Fächer bis zu `KONTO_SESSION_DAYS` gleitend,
  ein Dauercode eines Fachs ebenso lange fest, beide nie länger als der Code. Ein Tagescode, der nur einmal gilt, bleibt bei 12 Stunden.
- *Was als Eingabe zählt:* nur, was die Oberfläche an `POST /api/konto/aktivitaet` meldet (`{ "eingabe": true }`, gedrosselt, nur JSON und nur von der eigenen
  Adresse). Andere Anfragen verlängern nie. Die Antwort nennt die Restzeit, `GET` auf dieselbe Adresse liest sie ohne Verlängerung.
  Nach dem Ablauf nennt sie `abgelaufen`, aber nur ohne den Kopf `X-MM-User`: Mit ihm antwortet das Fach wie überall mit 401 (`signed-out` oder `other-account`),
  den Grund nennt dann `/api/me`.
- *Wer entscheidet:* der Server, bei jeder Anfrage. Ein geschlossener Tab oder zugeklappter Laptop meldet deshalb auch ab. Die Frist steht an der
  Konto-Sitzung und gilt für alle Fächer dieses Browsers zusammen. Anmeldungen ohne Konto-Sitzung haben ihre eigene Frist im Fach.
- *Danach:* `/api/me` antwortet mit 401 und Code `leerlauf`, `/api/konto/me` nennt `abgelaufen`, beides bis zur nächsten Anmeldung (höchstens 8
  Stunden). Eine stille Anmeldung gibt es nicht. Mit `OIDC_NACH_ABMELDEN` fragt IServ bei der nächsten Anmeldung wieder nach dem Passwort. Ohne diesen
  Schalter kann ein Klick auf „Mit IServ anmelden“ ins vorige Konto führen, solange IServ im selben Browser noch offen ist.
- *Was die Seiten tun:* Fächer, Verwaltung und Startseite nutzen denselben Baustein (`packages/kern/src/leerlauf/leerlauf-kern.mjs`). Er meldet Tippen,
  Klicken und Scrollen gedrosselt und fragt den Stand sonst nur ab. Zwei Minuten vor dem Ende (bei kurzen Fristen später) erscheint „Bist du noch da?“
  (in der Verwaltung „Sind Sie noch da?“) in allen offenen Tabs und Fächern. „Weiter üben“ oder „Angemeldet bleiben“ in einem schließt die Frage überall. Nach dem Ende steht auf der Anmeldeseite, dass man länger nicht aktiv war, dass Angefangenes gesichert ist und dass die letzten Eingaben fehlen können. Standen noch Texte offen, die nirgends
  gespeichert werden, sagt der Hinweis im Fach auch das. Der Haken nennt die eingestellte Frist.
- *Begonnene Arbeit:* Vor der Frage sichert die Seite laufende Runden samt Eingaben, Kursstände, Klassenarbeiten und Entwürfe im Konto der Person.
  Dazu gehören auch begonnene, noch ungeprüfte Level der Simulations-Kurse in Physik (Regler, Messtabelle, eingetippte Antwort, gewählte Antworten, Tipps).
  Die Lehrkraft sieht davon nur „begonnen“, nicht die Eingaben. Sie werden gelöscht, sobald das Level geschafft ist. Ohne Konto-Sitzung gibt es diese Entwürfe nicht.
  Wer sich wieder anmeldet, macht dort weiter. Einer anderen Person zeigt der Tab nichts davon, auch Adresse und Verlauf der App sind geleert.
  Das gilt auch, wenn sich in einem anderen Tab jemand anderes angemeldet hat: Die Seite räumt auf und bittet dann um ein Neuladen.
  Eine Runde, in der noch nichts geprüft war, verwirft „Aufhören“ wieder.
- *Sichern vorab:* Solange eine Frist läuft, sichert die Seite auch, wenn sie in den Hintergrund geht, und 30 Sekunden nach der letzten Eingabe. So geht auch
  die erste, noch ungeprüfte Aufgabe nicht verloren, wenn das Gerät zugeklappt wird und erst nach der Frist aufwacht. Verloren ist, was seit der
  letzten Sicherung eingegeben wurde, wenn das Gerät das Zuklappen nicht meldet oder keine Verbindung hat. Mit Haken, in der
  installierten App und ohne Frist bleibt es beim bisherigen Sichern.
- *Abmelden von Hand* sendet vorher Runden, Ergebnisse und offene Editoren, im eigenen Tab und in allen anderen Tabs und Fächern dieses Browsers, auch beim
  Abmelden auf der Startseite und in der Verwaltung (zusammen wenige Sekunden). Antwortet der Server nicht, bleibt die Person angemeldet und sieht
  einen Fehler. „Überall abmelden“ erreicht offene Seiten auf anderen Geräten nicht vorher: Dort gilt der zuletzt gesicherte Stand.
- *Nirgends gespeichert* sind Texte, die es nur auf der offenen Seite gibt: geänderte Gesprächsbögen, das Blatt für den Elternabend, Rückmeldungen, Anträge,
  Lob, Notizen und Kommentare, Hinweise zu Hausaufgaben, eingefügte Listen, Textfelder der Verwaltung und Messwerte aus dem freien Experimentieren (`useUngespeichert`). Sie werden absichtlich nicht gesichert, weil Geräte geteilt werden. „Bist du noch da?“ nennt sie in allen
  Tabs, und vor dem Abmelden von Hand fragt die Seite nach. Wer nicht antwortet, verliert sie mit dem Ablauf.
- *Nur in diesem Browser* liegen ungespeicherte Änderungen der Werkstatt und Serien oder Pläne, die sich nicht speichern ließen (gesperrt, Konflikt, Fehler).
  Läuft die Anmeldung ab, bleiben sie für dieselbe Person liegen, andere sehen sie nicht. Jedes Abmelden von Hand löscht sie im Fach, auch die
  Sicherungen anderer Personen an diesem Gerät (ohne Hinweis auf diese). Deshalb sichert die Seite erst und fragt dann nach, solange dort noch
  etwas liegt, auch wenn der Editor schon geschlossen ist (`packages/kern/src/ui/entwuerfe.ts`).
- *Vor dem Einschalten* muss diese Oberfläche in allen Fächern ausgeliefert sein. Sonst endet jede Anmeldung ohne Haken nach der Frist, auch mitten in der
  Arbeit. Offene Tabs mit einem älteren Stand melden keine Eingaben.
- *Beim Einschalten* gelten laufende Anmeldungen als Browser ohne Haken, ihre Frist beginnt mit der nächsten Anfrage. Eine installierte App meldet sich
  selbst (`{ "app": true }`).

**Deckel für alte Fach-Sitzungen.** Der erste Start mit `KONTO_SITZUNG=an` merkt sich je Fach den Tag (`konto__meta`, `einschaltstichtag:<fach>`).
Ab 30 Tagen danach gilt eine gleitende Fach-Sitzung, die vor diesem Tag angelegt wurde, nicht mehr, wenn ihre Person über den IServ der `.env`
angemeldet ist und noch keine Zuordnung hat. Die Person meldet sich einmal neu an und bekommt dabei die Zuordnung. Demo, lokale Konten,
Anbieter aus der Verwaltung und Code-Sitzungen (feste Dauer) bleiben unberührt. Die Oberfläche warnt vorher nicht; jeder Start nennt bis
dahin das Datum im Protokoll („Am … laufen alte Fach-Sitzungen ohne Zuordnung ab“), damit der Betrieb die Lehrkräfte vorher erinnern kann.

**Zusätzliche Spalten in Fach-Tabellen.** Zwei Fach-Tabellen bekommen Spalten, nur hinzugefügt, nie geändert oder entfernt: `login_codes.code_enc`
(verschlüsselter Code zum erneuten Drucken, auch ohne Konto-Schicht) und mit der Konto-Schicht `oidc_flows.stille`, `ruecksprung_fach`,
`ruecksprung_pfad`, `erwartete_person` (stille Anmeldung über die Fächer) und `geraet` (Haken „Auf diesem Gerät angemeldet bleiben“). Ältere Versionen lesen die Tabellen weiter, die Spalten bleiben nach
einem Rückweg leer stehen.

**Rückweg.** Die Konto-Schicht lässt sich vollständig zurücknehmen (Export der Entscheidungen, `konten-zurueck`, `KONTO_SCHICHT=aus`), die Fach-Tabellen
bleiben dabei unverändert. Der Rückweg setzt eine Sperre, die ein leeres Neuanlegen des Schemas verhindert, bis ein Import (oder ausdrücklich
`konten-rueckweg-aufheben`) sie aufhebt. Verloren gehen die Karten „Merici“ (danach neue Karten aus dem Fach), die Abos und Mitteilungs-Einstellungen
der Merici-App, die Konto-Sitzungen und das Audit. Ablauf und Befehle: `apps/merici-alle/README.md`, Abschnitt „Konten: Export und Rückweg“.

**Datenschutz.** Löschfristen, Zugriffsprotokoll, Backup-Fristen und Restrisiken stehen in `packages/kern/docs/DATENSCHUTZ-MUSTER.md`, Abschnitt
„Gemeinsames Konto über die Fächer“. Vor dem Einschalten ist die Abstimmung mit der Datenschutzbeauftragten der Schule nötig.

### Klassenleitung im gemeinsamen Konto (optional, Standard aus)

Läuft die Konto-Schicht (`KONTO_SCHICHT=an`, mehrere Fächer in einem Container, `KONTO_SITZUNG=an`), können Klassenlehrkräfte eine Klasse
über alle Fächer hinweg sehen. Das ist ein eigener Schalter und gilt für alle Fächer gleich (kein Fach-Präfix):

| Schalter | Wirkung |
|---|---|
| `KONTO_UEBERSICHT=an` | schaltet die Klassenleitung ein (Abschnitt in „Mein Konto“, Bereich in der Verwaltung). Ohne den Schalter antworten alle Routen mit 404, das Verhalten bleibt wie vorher. |
| `KLASSENLEHRKRAFT_BESTAETIGUNG` | `an` (Standard): Anträge bestätigen die Plattform-Admins. `zweite-lehrkraft`: zusätzlich darf eine bereits bestätigte Lehrkraft derselben Klasse einen Antrag bestätigen (nur als Kette, nie eine Verlängerung, nie sich selbst, nie ein Einzelkind). Einen Wert `aus` gibt es nicht, jeder andere Wert gilt als `an`. |
| `KONTO_KLASSENGRUPPEN` | regulärer Ausdruck für die Namen der IServ-Gruppen, die als Klasse gelten (Groß- und Kleinschreibung egal). Leer: nackte Klassen wie `7b`, `Klasse 7b` und `Klasse11a`. Kurs- und Wahlgruppen zählen nicht. |

Regeln, die der Server erzwingt:

- Angekreuzt werden kann nur eine Klassengruppe mit IServ-Schlüssel (`uuid:` oder `act:`), in der die Person in IServ selbst Lehrkraft ist.
  Auch die Oberstufe (Jahrgang 11 bis 13) gilt, wenn ihre Klassengruppen zum Muster passen.
- Ein Antrag gilt erst nach der Bestätigung. Je Klasse sind höchstens drei Klassenlehrkräfte gleichzeitig möglich, offene Anträge zählen nicht mit.
- Die Zuordnung gilt bis zum 30. September des folgenden Schuljahres. Ab dem 1. August fragt „Mein Konto“, ob sie verlängert werden soll: Ja ist ein
  neuer Antrag mit derselben Bestätigung. Ein Einzelkind-Recht (Kurs, Tutorium) braucht immer die Bestätigung der Plattform-Admins.
- Kinder zählen nur, wenn sie in ihrem Fach über IServ in der Klasse stehen. Per CSV oder von Hand in eine Klasse gelegte Kinder erweitern die
  Ansicht der Klassenlehrkraft nicht.
- Die Rechte `ansicht-admin` (sieht wie ein Plattform-Admin, ohne Verwaltung) und `schulzahlen` (nur Zahlen) vergeben die Plattform-Admins.
  `ansicht-admin` braucht ab zwei Plattform-Admins eine Zweitbestätigung; ein Widerruf wirkt sofort.
- Namen stehen nur bis zur Entscheidung im Antrag. Beendete und abgelehnte Zeilen werden nach 180 Tagen gelöscht, offene Anträge nach 30 Tagen
  abgelehnt. Zugriffe der Ansichten zählt der Server je Tag und Gegenstand, ohne Inhalte.
- Jede Abfrage prüft Konto-Sitzung, Rolle, Frische der Anmeldung (7 Tage) und den Gegenstand neu. Bei einer Störung der Datenbank wird nichts
  freigegeben (503).

Im Testsystem lässt sich der Schuljahreswechsel mit `KONTO_TEST_DATUM=JJJJ-MM-TT` durchspielen. Der Schalter wirkt nur, wenn `TESTSYSTEM_HINWEIS` gesetzt ist.

Mit `KONTO_UEBERSICHT=an` und `KONTO_VERWALTUNG=an` liegen die Ansichten „Alle Fächer“ in der Verwaltung (`<PUBLIC_URL>/verwaltung/#/uebersicht`, Routen unter
`/api/verwaltung/uebersicht/…`). Nur dort gibt es Gesprächsbögen, das Klassenblatt für den Elternabend, die Seite „Schuljahr“ und das Änderungsprotokoll.

Fachübergreifende Ansichten „Alle Fächer“ (Paket 11, `KONTO_UEBERSICHT=an`, nur im gemeinsamen Container mit `KONTO_INTERN` vom Verteiler): Der vom Browser
angesprochene Fach-Worker ist der Koordinator (`kennzahlen/koordinator.ts`, Routen unter `/api/konto/uebersicht/…`). Er prüft das Recht auf Konto-Ebene, fragt in
drei Runden alle Fächer (Mitglieder, Vereinigung nach Konto-Person, Daten) und führt zusammen (`kennzahlen/zusammenfuehren.ts`). Jede Runde hat eine Teilfrist von
3 Sekunden: Rechnet ein Fach noch, steht `wird-gerechnet`, die Oberfläche fragt mit `?nachfrage=1` erneut (zählt nicht gegen die Drosselung, steht nicht im Zugriffsprotokoll). Das Flag allein genügt nie: Der Koordinator merkt sich je Person und Ansicht, dass er „wird-gerechnet“ ausgeliefert hat (2 Minuten, höchstens 60 Nachfragen, bis die Ansicht fertig ist); ohne diesen Auftrag ist ein Aufruf mit `?nachfrage=1` eine ganz normale Ansicht, die zählt und im Protokoll steht. Solange ein Fach fehlt (`nicht-erreichbar`, `wird-gerechnet`), entfallen die Hinweise A1, A2, A5, A6, A8 und die Reichweite (`hinweiseUnvollstaendig`).
Fällt ein Fach aus, bleibt der Rest sichtbar (Teilstatus `nicht-erreichbar`). Mit `KONTO_TEST_AUSFALL=<fach>` (nur mit `TESTSYSTEM_HINWEIS`) lässt sich der Ausfall üben, mit `<fach>:haengt` ein Fach, das zu lange braucht; beides wirkt auch auf die Rollen der Verwaltung und den MCP-Server für alle Fächer.
