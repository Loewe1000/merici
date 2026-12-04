# E-Mail-Benachrichtigungen

Code: `packages/kern/server/mail/` (Server), `packages/kern/src/ui/MailSettings.tsx` (Dialog im Kontomenü),
Tests: `packages/kern/server/tests/mit-app/mail.test.ts` (laufen mit `npm run test:kern` in jeder App).

## Was verschickt wird

| Art | Wer | Vorgabe | Wann |
|---|---|---|---|
| Neue Rückmeldungen | nur Admins (`ADMIN_ACCOUNTS`): alle Meldungen zu Aufgaben, Feedback und Vorschläge, nach Art gezählt. Lehrkräfte bekommen keine Übersicht, sie sehen Meldungen ihrer Klassen nur in der App | an | zur gewählten Uhrzeit (7, 12, 16 oder 18 Uhr, Vorgabe 16 Uhr) im gewählten Rhythmus: jeden Tag, nur an Schultagen (Vorgabe; Mo bis Fr ohne Ferien und Feiertage) oder freitags. Nur wenn es seit der letzten Übersicht dieser Person Neues gibt; Ausgelassenes kommt in der nächsten mit |
| Klasse gegen Klasse: Einladungen | Lehrkraft der eingeladenen Klasse (Owner, Freigabe mit Bearbeiten), einladende Lehrkraft | an | Einladung, Erinnerung nach 2 Tagen ohne Entscheidung, Zusage/Absage (Prüfung alle 5 Minuten) |
| Klasse gegen Klasse: Start und Ergebnis | Lehrkräfte aller beteiligten Klassen und die einladende | an | Start, Ende mit Ergebnis (getrennt abschaltbar) |
| Antworten auf Rückmeldungen | nur Kinder, die gemeldet haben | aus | wenn Lehrkraft oder Admin antwortet (ohne den Text der Antwort); Lehrkräfte bekommen keine, ihre Meldungen werden nur abgehakt |
| Erinnerung an Hausaufgaben | nur Kinder | aus | am Tag vor der Abgabe zur gewählten Uhrzeit (13, 15, 17 oder 19 Uhr, Vorgabe 15 Uhr), nur wenn noch nicht erledigt („erledigt“ wie in `audience.ts`/`partDone`); kommt später am Tag noch eine Hausaufgabe für morgen dazu, folgt die Erinnerung bis 21 Uhr |

Lehrkräfte bekommen damit nur Mails zu Klasse gegen Klasse, Admins zusätzlich die Übersicht der Rückmeldungen (Vorgaben in `prefs.ts`, `defaultFor`; Admin-Konten über `setMailAdmins` aus `config.adminAccounts`).

Zeiten nach Europe/Berlin. Die Uhrzeit der beiden täglichen Arten wählt jede Person selbst im Dialog (`mail_times`); Duelle und Antworten kommen sofort. In Mails an Lehrkräfte stehen keine Kindernamen, nur Klassen, Zahlen und Übungstitel.

Bewusst weggelassen: eine Wochenübersicht „Lange nicht geübt“ / „Häufige Fehler“ (steht schon auf der Startseite der Lehrkraft,
eine weitere regelmäßige Mail wäre eher Lärm) und ein Annehmen/Ablehnen-Link ohne Anmeldung (Virenscanner öffnen Links
automatisch und würden zustimmen; entscheiden darf ohnehin nur die angemeldete Lehrkraft der Klasse).
Kurs-Hausaufgaben von Merici Informatik (`course_homework`) sind in der Erinnerung noch nicht enthalten.

## Ablauf

- Alles entsteht aus vorhandenen Daten (keine Haken in den Routen): `jobs.ts` fragt Duelle, Antworten, Meldungen und
  Hausaufgaben ab. Merker in `mail_keys` verhindern doppelten Versand. Ereignisse vor dem ersten Start des Moduls
  (`meta.mail_started_at`) und älter als 10 Tage lösen nichts aus.
- `queue.ts`: jede Mail kommt erst in `mail_queue`, der Zeitgeber verschickt jede Minute. Fehlversuch: neuer Versuch nach 5, 10,
  20, 40, 80 Minuten, nach 6 Versuchen Zustand „fehler“. Vor dem Versand wird die Einstellung noch einmal geprüft.
  Erledigte Zeilen werden nach 30 Tagen gelöscht, Merker nach 90 Tagen.
- Ohne `SMTP_HOST` ist alles ein Probelauf: Mails werden nur protokolliert (gekürzte Adresse, Betreff), Zustand „probelauf“.
- Fehler werden protokolliert, nie geworfen.

## Adressen und Einstellungen

- Die Adresse kommt aus dem IServ-Login (Scope `email`, Claim `email`) und steht in `mail_addresses`.
  Lehrkräfte: immer. Kinder: nur, solange sie selbst mindestens eine Benachrichtigung eingeschaltet haben; schalten sie alles
  aus, wird die Adresse gelöscht. Schaltet ein Kind etwas ein, kommt die Adresse mit der nächsten Anmeldung.
- Einstellungen je Person und Art in `mail_prefs`, Uhrzeit in `mail_times`, Rhythmus in `mail_rhythm` (fehlt die Zeile, gilt die Vorgabe). Die letzte Übersicht je Person steht in `mail_digest`. Dialog „E-Mail-Benachrichtigungen“ im
  Kontomenü; ohne Adresse zeigt er einen Hinweis.
- Abmelden: Jede Mail hat einen Link `PUBLIC_URL/mail/abmelden?t=…` (HMAC-signiert mit dem Server-Geheimnis, ohne Anmeldung)
  und die Kopfzeilen `List-Unsubscribe` / `List-Unsubscribe-Post` (RFC 8058). GET zeigt nur eine Seite mit Knopf, erst POST bestellt ab.

## Einrichtung

In `REMOTE_DIR/.env` auf dem Server. Im gemeinsamen Container ([apps/merici-alle](../../../apps/merici-alle/README.md)) gelten
die Werte für alle Fächer, für nur ein Fach mit Präfix (z. B. `PHYSIK__MAIL_FROM`); beim einzelnen Container in der
`.env` der jeweiligen App:

```
SMTP_HOST=mail.example.org
SMTP_PORT=587
SMTP_USER=merici
SMTP_PASS=…
MAIL_FROM=merici@example.org
```

`SMTP_SECURE=true` nur für Port 465. Steht dort `OIDC_SCOPES`, muss `email` ergänzt werden (Vorgabe im Code enthält es).
Im IServ-Client (Verwaltung → System → Single-Sign-On) muss der Scope `email` erlaubt sein.
