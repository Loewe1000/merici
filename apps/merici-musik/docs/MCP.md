# MCP-Zugang für Claude Code

Merici Musik hat einen eingebauten MCP-Server, derselbe Baustein wie in Mathe, Physik und Informatik. Damit kann eine Lehrkraft mit Claude Code (auch in der Claude-Desktop-App) Aufgabenserien und Trainingspläne erstellen, ändern und verteilen und die Ergebnisse auswerten. Claude arbeitet dabei mit genau den Rechten der Lehrkraft. Namen, Konten und andere personenbezogene Daten der Kinder gelangen nie in den Kontext, Ergebnisse gibt es nur pseudonymisiert.

Die ausführliche Beschreibung (Bereiche, Datenschutz, Markierung fremder Texte, Aufbau) steht in `apps/merici-mathe/docs/MCP.md`. Sie gilt hier sinngemäß. Hier steht nur, was bei Musik und im gemeinsamen Container anders ist.

## Einrichtung (Server)

1. In der `.env` einschalten (Standard: aus). Im gemeinsamen Container nur für Musik: `MUSIK__MCP_ENABLED=true`, für alle Fächer `MCP_ENABLED=true`:
   ```
   MUSIK__MCP_ENABLED=true
   ```
2. `PUBLIC_URL` ist die Adresse ohne Fach, zum Beispiel `https://merici.meine-schule.de`. Der MCP-Server liegt im gemeinsamen Container unter `PUBLIC_URL/musik/mcp`, als eigener Container unter `PUBLIC_URL/mcp`.
3. `SESSION_SECRET` fest setzen. Aus ihm werden die Pseudonyme abgeleitet. Ändert es sich, ändern sich alle Pseudonyme.
4. Neu starten. Im Log steht `[mcp] MCP-Server AN: …/mcp`.

Hinter einem Reverse-Proxy muss der Pfad `/<fach>/mcp` wie `/<fach>/api` an den Container weitergereicht werden. Es gibt nur POST-Anfragen mit JSON-Antworten, SSE oder Websockets braucht der Proxy nicht.

## Der Schlüssel gilt nur für dieses Fach

Ein Schlüssel (`mmk_…`) wird in einem Fach angelegt und gilt nur dort, auch wenn alle Fächer in einem Container laufen und ein gemeinsames Konto (`KONTO_SCHICHT=an`) besteht. Wer MCP in Mathe und in Musik nutzen will, legt je Fach einen eigenen Schlüssel an und trägt zwei Server ein:

```
claude mcp add --transport http merici-musik https://merici.meine-schule.de/musik/mcp --header "Authorization: Bearer mmk_…"
claude mcp add --transport http merici-mathe https://merici.meine-schule.de/mathe/mcp --header "Authorization: Bearer mmk_…"
```

Die Rolle „MCP“ wird ebenfalls je Fach vergeben. Das gemeinsame Konto verändert daran nichts: Es verknüpft Personen, aber keine Schlüssel und keine Rollen.

Im gemeinsamen Container mit `KONTO_VERWALTUNG=an` gibt es zusätzlich einen Zugang für alle Fächer unter `PUBLIC_URL/mcp` mit eigenen Schlüsseln (`mmg_…`), siehe „Ein Zugang für alle Fächer“ in `apps/merici-mathe/docs/MCP.md`.

## Schlüssel anlegen, Rolle vergeben

Wie in Mathe: Ein Admin des Fachs vergibt unter **MCP** die Rolle, die Lehrkraft legt dort Schlüssel an (Bereiche Lesen, Bearbeiten, Verteilen, Ergebnisse). Der Schlüssel wird nur einmal angezeigt, gespeichert wird nur der SHA-256-Hash. Höchstens 10 gültige Schlüssel je Lehrkraft, höchstens 120 Anfragen je Schlüssel und Minute. Das Entziehen der Rolle macht alle Schlüssel sofort ungültig.

Mit `KONTO_MCP_ABLAUF=an` (Standard aus, gilt für alle Fächer) läuft ein Schlüssel 90 Tage nach der letzten Benutzung ab, ein nie benutzter 90 Tage nach dem Anlegen, und ein neuer Schlüssel entsteht nur nach einer Anmeldung, die höchstens 15 Minuten zurückliegt.

## Werkzeuge

`katalog_lesen`, `katalog_suchen`, `aufgaben_vorschau`, `klassen_auflisten`, `klassenstand`, `unterrichtstage_setzen`, `serien_auflisten`, `serie_lesen`, `serie_erstellen`, `serie_aendern`, `serie_loeschen`, `plaene_auflisten`, `plan_lesen`, `plan_erstellen`, `plan_aendern`, `plan_loeschen`, `ordner_auflisten`, `ordner_anlegen`, `ordner_umbenennen`, `ordner_verschieben`, `ordner_loeschen`, `in_ordner_legen`, `verteilen`, `rueckgaengig`, `freigabe_zuruecknehmen`, `termin_aendern`, `empfaenger_aendern`, `verteilungen_auflisten`, `ergebnisse`, `ergebnis_details`, `klassen_ueberblick`, `lernstand`, `klasse_aktivitaet`, `challenges_auflisten`, `challenge_stand`, `duell_klassen_auflisten`, `challenge_anlegen`, `duell_anlegen`, `challenge_aendern`, `challenge_steuern`, `challenge_loeschen`, `challenge_einstellungen`, `ferien_lesen`, `kapitel_im_blick_setzen`, `lob_anlaesse`, `lob_senden`, `pruefstatus`, `pruefung_setzen`, `pruefrechte_auflisten`, `pruefrecht_setzen`, `rollen_auflisten`, `rolle_setzen`, `entwuerfe_auflisten`, `veroeffentlichen`, `meldungen_lesen`, `meldung_bearbeiten`, `rueckmeldungen_lesen`, `rueckmeldung_bearbeiten`, `rueckmeldung_anhang`, `feedback_senden`.

Bedeutung, Bereich und Parameter der Werkzeuge stehen in `apps/merici-mathe/docs/MCP.md` (Abschnitt „Werkzeuge“).
