# Muster: Datenschutzhinweise für Merici an der Schule

Diese Vorlage hilft Schulen, die Merici selbst betreiben, ihre Datenschutzhinweise für Schülerinnen, Schüler, Eltern und
Lehrkräfte zu schreiben. Sie beschreibt, was die Software tatsächlich verarbeitet (Stand Dezember 2026).

**Wichtig:**

1. Verantwortlich für die Daten ist die Schule (bzw. der Schulträger), nicht das Merici-Projekt. Das Projekt liefert nur
   Software und bekommt keine Daten.
2. Die Vorlage ist keine Rechtsberatung. Bitte mit der oder dem Datenschutzbeauftragten der Schule abstimmen.
3. Alles in `[eckigen Klammern]` anpassen. Abschnitte zu Funktionen, die ihr nicht nutzt, streichen (markiert mit *optional*).
4. Die Verarbeitung gehört ins **Verzeichnis der Verarbeitungstätigkeiten** der Schule. Die Angaben unten lassen sich dafür übernehmen.
5. Läuft Merici bei einem externen Hoster, braucht die Schule mit ihm einen Vertrag zur Auftragsverarbeitung (Art. 28 DSGVO).
   Das gilt auch für Microsoft oder Google, falls die Anmeldung darüber läuft.

Die technischen Einzelheiten stehen in [ANMELDUNG.md, Abschnitt A5](ANMELDUNG.md#a5-datenschutz) und [EMAIL.md](EMAIL.md).

---

## Vorlage zum Kopieren

### Datenschutzhinweise zur Lernplattform Merici

**Verantwortlich**
[Name der Schule], [Anschrift], vertreten durch die Schulleitung [Name], E-Mail: [Adresse]

**Datenschutzbeauftragte:r**
[Name], [Kontakt]

**Wozu wir Merici nutzen**
Merici ist eine Übungsplattform für [Mathematik, Physik und Informatik]. Schülerinnen und Schüler üben dort Aufgaben mit
sofortiger Rückmeldung, Lehrkräfte stellen Übungen und sehen, wo ihre Klasse Unterstützung braucht. Die Verarbeitung dient
dem Unterricht. Rechtsgrundlage ist [§ … des Schulgesetzes des Landes …] in Verbindung mit Art. 6 Abs. 1 lit. e DSGVO.

**Wo die Daten liegen**
Merici läuft auf [einem Server der Schule / einem Server des Schulträgers / einem Server von Anbieter X in Deutschland].
Die Software ist frei (Open Source). Es gibt keine Werbung, kein Tracking und keine Weitergabe an das Merici-Projekt.
Der Server fragt einmal am Tag bei GitHub nach, ob es eine neue Version gibt. Dabei werden keine Daten von Schülerinnen,
Schülern oder Lehrkräften übertragen.

**Anmeldung**
Die Anmeldung erfolgt über [IServ / Microsoft 365 / …] *oder* über einen Zugangscode, den die Lehrkraft ausgibt.
Merici übernimmt dabei Name, Rolle (Schüler:in oder Lehrkraft) und Klassen. Passwörter des Schulkontos erhält Merici nicht.
Eigene Merici-Passwörter werden nur als nicht umkehrbarer Hash gespeichert.
Für die Anmeldung setzt Merici ein technisch notwendiges Sitzungs-Cookie. Es gilt [30] Tage ab der letzten Nutzung und endet sofort beim Abmelden.

**Was gespeichert wird**

- Name, Anmeldename, Rolle und Klassen
- Übungsergebnisse (welche Übung, wie viele Aufgaben richtig, Zeitpunkt) und der Lernstand je Übung
- häufige Fehlerarten als kurze Stichworte, z. B. „Vorzeichen vergessen“
- Lösungsprotokolle: die gestellten Aufgaben und die eingegebenen Antworten, damit die Lehrkraft sehen kann, was falsch war.
  Sie werden nach [365] Tagen automatisch gelöscht.
- Hausaufgaben und Übungen, die Lehrkräfte stellen
- Rückmeldungen, die jemand selbst schreibt („Ergibt keinen Sinn?“)

Nicht gespeichert werden: Tastatur- oder Mausverläufe, Standortdaten, IP-Adressen (nur kurzzeitig im Arbeitsspeicher, um Missbrauch zu bremsen).

**Wer was sieht**

- Schülerinnen und Schüler sehen nur ihre eigenen Ergebnisse.
- Lehrkräfte sehen Ergebnisse nur für Klassen, die sie selbst betreuen oder die ihnen freigegeben wurden.
- Rückmeldungen zu Aufgaben lesen nur die Administratorinnen und Administratoren von Merici an der Schule.
- Ranglisten oder Wettbewerbe zwischen Klassen zeigen [keine Namen / nur Vornamen bzw. Spitznamen].

*optional:* **E-Mail-Benachrichtigungen**
Lehrkräfte erhalten Hinweise per E-Mail (z. B. zu Klassenwettbewerben). Schülerinnen und Schüler erhalten nur dann E-Mails
(z. B. Erinnerung an Hausaufgaben), wenn sie das selbst einschalten. Die E-Mail-Adresse stammt aus dem Schulkonto. Schaltet
ein Kind alle Benachrichtigungen aus, wird die Adresse gelöscht. Die Mails verschickt [der Mailserver der Schule / …].

*optional:* **Mitteilungen auf dem Gerät**
Wer Mitteilungen einschaltet, erhält Hinweise direkt auf Tablet, Handy oder Computer. Dafür speichert Merici die Adresse,
die der Browser vergibt, und eine kurze Gerätebezeichnung. Die Mitteilungen laufen über den Push-Dienst des
Browser-Herstellers (Apple, Google, Mozilla oder Microsoft). Ihr Inhalt ist Ende-zu-Ende verschlüsselt, der Dienst kann ihn
nicht lesen. Mitteilungen lassen sich jederzeit abschalten, die Adresse wird dann gelöscht.

*optional:* **KI-Prüfung bei Freitext-Aufgaben (Physik)**
Bei einzelnen Aufgaben (z. B. „Nenne ein Gerät, das …“) wird die eingegebene Antwort zur Bewertung an [die Schul-KI auf
unserem Server / den Dienst OpenRouter, Sitz USA] geschickt. Übertragen wird nur dieser kurze Text, ohne Namen, Konto oder Klasse.
[Bei OpenRouter: Grundlage der Übermittlung ist … ; alternativ die KI-Prüfung ausschalten.]

**Wie lange die Daten bleiben**
Lösungsprotokolle werden nach [365] Tagen gelöscht. Ergebnisse und Lernstand bleiben, solange jemand die Schule besucht,
und werden [zum Ende des Schuljahres / beim Verlassen der Schule] gelöscht. Rückmeldungen löschen die Administratoren,
sobald sie bearbeitet sind.

**Ihre Rechte**
Sie haben das Recht auf Auskunft, Berichtigung, Löschung und Einschränkung der Verarbeitung sowie auf Widerspruch
(Art. 15 bis 21 DSGVO). Wenden Sie sich dazu an [Kontakt]. Sie können sich außerdem bei der Aufsichtsbehörde beschweren:
[Landesbeauftragte:r für den Datenschutz, Anschrift].

Stand: [Datum]

---

## Für das Verzeichnis der Verarbeitungstätigkeiten

| Feld | Angabe |
|---|---|
| Bezeichnung | Lernplattform Merici ([Fächer]) |
| Zweck | Üben mit Rückmeldung, Hausaufgaben, Lernstandsübersicht für Lehrkräfte |
| Rechtsgrundlage | Landesschulgesetz [§ …] i. V. m. Art. 6 Abs. 1 lit. e DSGVO |
| Betroffene | Schülerinnen und Schüler, Lehrkräfte |
| Datenkategorien | Name, Anmeldename, Rolle, Klasse, Übungsergebnisse, Lernstand, Eingaben in Aufgaben, freiwillige Rückmeldungen; optional E-Mail-Adresse und Push-Adresse |
| Empfänger | nur schulintern; optional Push-Dienste der Browser-Hersteller (verschlüsselter Inhalt), optional KI-Dienst (nur Freitext ohne Personenbezug) |
| Drittland | nein, außer bei Push-Diensten bzw. OpenRouter (falls genutzt) |
| Löschfristen | Lösungsprotokolle nach [365] Tagen (`ATTEMPT_LOG_DAYS`), übrige Daten [zum Schuljahresende / beim Abgang] |
| Technische Maßnahmen | HTTPS, Sitzungs-Cookies HttpOnly/Secure, Passwörter als scrypt-Hash, Zugangsgeheimnisse verschlüsselt, Rechte je Klasse, [regelmäßige] Sicherung der Datenbank |
