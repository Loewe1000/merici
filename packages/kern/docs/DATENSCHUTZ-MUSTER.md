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
Die Software ist kostenlos, ihr Quellcode ist öffentlich einsehbar. Es gibt keine Werbung, kein Tracking und keine Weitergabe an das Merici-Projekt.
Der Server fragt einmal am Tag bei GitHub nach, ob es eine neue Version gibt. Dabei werden keine Daten von Schülerinnen,
Schülern oder Lehrkräften übertragen.

**Anmeldung**
Die Anmeldung erfolgt über [IServ / Microsoft 365 / …] *oder* über einen Zugangscode, den die Lehrkraft ausgibt.
Merici übernimmt dabei Name, Rolle (Schüler:in oder Lehrkraft) und Klassen. Passwörter des Schulkontos erhält Merici nicht.
Eigene Merici-Passwörter werden nur als nicht umkehrbarer Hash gespeichert.
Für die Anmeldung setzt Merici ein technisch notwendiges Sitzungs-Cookie. Es gilt [30] Tage ab der letzten Nutzung und endet sofort beim Abmelden.
*optional, mit Abmelden nach Inaktivität:* Ohne den Haken „Auf diesem Gerät angemeldet bleiben“ endet die Anmeldung im Browser nach [45] Minuten ohne Eingabe. Danach zeigt ein
technisch notwendiges Cookie (`mer_leerlauf`, höchstens 8 Stunden) den Hinweis darauf auf der Anmeldeseite.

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
- Administratorinnen und Administratoren von Merici an der Schule können alle Klassen ihres Fachs einsehen und bearbeiten. Das sind: [Namen oder Funktion].
- Fragen und Rückmeldungen zu Aufgaben lesen die Lehrkräfte der Klasse und die Administratorinnen und Administratoren.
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

*optional:* **Gemeinsames Konto über die Fächer**
Nur streichen oder anpassen, wenn `KONTO_SCHICHT` eingeschaltet ist. Dann verknüpft Merici die Fach-Personen eines Menschen (Mathe, Physik, Informatik,
Musik) zu einer Konto-Person, damit sich die Person nur einmal anmelden muss und die Lehrkraft einer Klasse sie in mehreren Fächern sieht.

- Verknüpft wird nach der Kennung des Schulkontos ([IServ-Kennung]). Ist die Zuordnung nicht eindeutig, entscheidet ein Mensch (Plattform-Administration),
  nie eine stille Vermutung. Kinder, die sich nur mit Zugangscode anmelden, verknüpfen die Plattform-Administratorinnen und -Administratoren
  bei Bedarf von Hand. Ergebnisse, Klassen und Rechte bleiben je Fach getrennt, die Verknüpfung führt keine Ergebnisse zusammen.
- Gespeichert wird je Fach-Person eine Zuordnung zur Konto-Person mit Rolle und Stand der Zuordnung sowie die Schulkonto-Kennung. Bei Zweifelsfällen kommen
  die Kennungen der beteiligten Fach-Personen hinzu (bei gelöschten Kindern nur ein Hash), bei Anträgen von Lehrkräften ein Freitext, der Namen enthalten kann, bis zur Entscheidung.
  Ein Anmeldecode oder ein lokales Konto bekommt dadurch
  keinen Zugang zu einem anderen Fach.
- Wer verknüpfen darf: nur [die benannten Plattform-Administratorinnen und -Administratoren]. Heikle Vorgänge (Lehrkräfte, verschiedene Rollen,
  Sperren) bestätigt eine zweite Person, sobald es mindestens zwei gibt. Jeder Vorgang steht im Protokoll, mit der Kennung der betroffenen und der
  handelnden Person (nur Zahlen und Kennungen, keine Namen; bei automatischen Läufen „system“ statt einer Person). Einsehen kann es nur die Plattform-Administration,
  die Namen löst Merici erst beim Anzeigen auf. Frist: 180 Tage. Wird eine Person gelöscht, entfallen ihre Kennungen darin sofort.
- Eltern, Kinder und Lehrkräfte können die Verknüpfung über [Kontakt] prüfen und lösen lassen. Gelöst wird sie von der Plattform-Administration, das Paar
  wird danach nie wieder automatisch verknüpft.

*optional:* **Klassenlehrkraft-Übersicht** (nur mit `KONTO_UEBERSICHT`)
Klassenlehrkräfte sehen ihre Klasse über alle Fächer. Zweck: Überblick über Lernstand und Aktivität der eigenen Klasse für die Klassenführung.
Empfänger: die bestätigte Klassenlehrkraft (höchstens drei je Klasse) und die Plattform-Administration. Eine Klassenlehrkraft wird erst nach Bestätigung
wirksam, die Zuordnung endet am 30. September des folgenden Schuljahres und muss ab 1. August neu beantragt werden. Kinder zählen nur, wenn sie im
Fach über das Schulkonto in der Klasse stehen. Von Hand angelegte Klassen erweitern die Ansicht nicht. Einzelkind-Rechte (Kurs, Tutorium) vergibt
nur die Plattform-Administration.

*optional:* **Gesprächsbögen** (nur mit `KONTO_UEBERSICHT` und `KONTO_VERWALTUNG`)
Für den Elternsprechtag können die bestätigte Klassenlehrkraft und die Plattform-Administration je Kind ihrer Klasse einen Gesprächsbogen über alle Fächer erstellen.
Zweck: Vorbereitung und Führung von Elterngesprächen. Der Bogen nennt je Fach die Übungstage, die Hausaufgaben (pünktlich, spät, versäumt, offen), gelöste
Kurs-Level, bis zu drei Themen, die schon klappen, bis zu drei Themen zum Weiterüben und den Verlauf der letzten 12 Wochen. Er enthält keine Noten, keine
Vergleiche mit anderen Kindern, keine Uhrzeiten und keine einzelnen Antworten. Empfänger: die genannten Personen und, wenn der Bogen im Gespräch gezeigt oder
ausgehändigt wird, das Kind und seine Eltern. Merici verschickt den Bogen nicht. Texte, die die Lehrkraft auf dem Bogen ergänzt (Bemerkung, Vereinbarungen),
speichert Merici nicht: Beim Drucken gehen sie an den Server, stehen im PDF und in einem Arbeitsordner, der gleich danach gelöscht wird, und in keinem
Protokoll. Jeder Abruf steht je Kind im Zugriffsprotokoll, jeder Druck zusätzlich mit der Klasse (Art „druck“, Frist: 180 Tage). Für gedruckte oder als PDF gesicherte Bögen gelten die
Aufbewahrungsregeln der Schule: [Regelung].
Vor dem ersten Einsatz muss die Schule Kinder und Eltern darüber informieren, dass es die Gesprächsbögen gibt, was darauf steht und wer sie sieht: [Weg und Datum der Information].

*optional:* **Klassenblatt für den Elternabend** (nur mit `KONTO_UEBERSICHT` und `KONTO_VERWALTUNG`)
Für den Elternabend können die bestätigte Klassenlehrkraft und die Plattform-Administration ein Blatt über die ganze Klasse drucken.
Zweck: Eltern einen Überblick geben, wie die Klasse mit Merici übt. Das Blatt nennt je Fach, wie viele Kinder in den letzten 28 Tagen geübt haben, den Verlauf der
letzten 12 Wochen und bis zu fünf Kapitel, an denen mindestens 5 Kinder geübt haben. Es enthält keine Namen und keine Hausaufgabenquote, nur Fächer mit mindestens
5 Kindern, und es nennt nie die genaue Zahl der Kinder, die geübt haben, sondern nur Stufen (etwa „weniger als 5“, „mindestens die Hälfte“, „die meisten oder alle“). Empfänger: die genannten Personen und die Eltern der Klasse, denen das Blatt
gezeigt oder ausgehändigt wird. Merici verschickt das Blatt nicht und speichert die Texte nicht, die die Lehrkraft darauf ändert. Jeder Abruf steht im
Zugriffsprotokoll mit der Klasse (Art „elternabend“), jedes erstellte PDF zusätzlich als Druck (Art „druck“). Frist: 180 Tage.

*optional:* **Seite „Schuljahr“** (nur mit `KONTO_UEBERSICHT` und `KONTO_VERWALTUNG`)
Zweck: Die Plattform-Administration sieht, was zum Wechsel des Schuljahres noch offen ist. Die Seite nennt, ob die Ferien eingetragen sind, und zählt offene Anträge
auf Klassenleitung, bald endende Klassenleitungen und Rechte an einzelnen Kindern sowie Klassen ohne Klassenleitung, auch mit den Namen der betroffenen Klassen. Dazu zählt sie die Konten ohne Anmeldung seit
Beginn des Schuljahres, getrennt nach Lehrkräften und Kindern. Dafür wertet Merici die vorhandenen Anmeldezeitpunkte aus und zeigt nur die Zahl je Rolle, keine Namen und keine
Zeitpunkte einzelner Personen. Empfänger: nur die Plattform-Administration. Die Seite ändert und speichert nichts. Weil sie keine Daten einzelner Personen zeigt, steht ihr Aufruf nicht im Zugriffsprotokoll.

*optional:* **Änderungsprotokoll** (Anzeige nur mit `KONTO_UEBERSICHT` und `KONTO_VERWALTUNG`)
Zweck: nachvollziehen, wer Konten, Rollen, Rechte und Schuleinstellungen geändert hat, Fehler und Missbrauch aufklären und die Rechenschaftspflicht der Schule erfüllen
(Art. 5 Abs. 2 DSGVO). Es dient nicht der Kontrolle von Leistung oder Verhalten der Lehrkräfte und zeigt keine Vorgänge aus dem Unterricht. Inhalt: Zeitpunkt, Vorgang, betroffene und handelnde
Person, Fach, Rolle oder Zahl. Empfänger: nur die Plattform-Administration. Gespeichert werden nur Kennungen, die Namen löst Merici erst beim Anzeigen auf. Frist: 180 Tage.
Das Ansehen des Änderungsprotokolls wird nicht eigens protokolliert.

*optional:* **Zugriffsprotokoll der Übersichten**
Jeder Aufruf einer fachübergreifenden Ansicht wird je Lehrkraft, Art, Gegenstand (Klasse oder Kind als Kennung) und Tag gezählt, ohne Inhalte. Die Plattform-Administration
kann die Zähler einsehen. Frist: 180 Tage.

**Wie lange die Daten bleiben**
Lösungsprotokolle werden nach [365] Tagen gelöscht. Ergebnisse und Lernstand bleiben, solange jemand die Schule besucht,
und werden [nach 400 Tagen ohne Aktivität automatisch (`KINDER_LOESCHEN_TAGE`) / beim Verlassen der Schule von Hand] gelöscht. Rückmeldungen löschen die Administratoren,
sobald sie bearbeitet sind.
Mit gemeinsamem Konto kommen diese Fristen hinzu (der Aufräumlauf des Betreibers wendet sie an):

- Konto-Sitzungen laufen nach [30] Tagen ab (gleitend) und werden beim Abmelden und beim Aufräumen entfernt. Mit Abmelden nach Inaktivität enden sie im Browser ohne den Haken schon nach [45] Minuten ohne Eingabe; gespeichert wird dafür nur der Zeitpunkt der letzten Eingabe.
- Begonnene Kurs-Level (Einstellungen, Messwerte, noch ungeprüfte Antworten) werden in Physik im Konto des Kindes gesichert, damit nach dem Abmelden nichts verloren geht. Sie werden gelöscht, sobald das Level geschafft ist, sonst mit dem Lernstand. Die Lehrkraft sieht nur, dass ein Level begonnen ist.
- Die Zuordnung der Fach-Sitzungen zur Konto-Sitzung (`konto__fach_sitzung`) wird beim Aufräumen gelöscht, sobald es die Fach-Sitzung nicht mehr gibt.
- Der Vermerk, in welcher Anmeldung ein Gerät Mitteilungen eingeschaltet hat (`konto__abo_anmeldung`, nur Hashes, kein Name), wird mit dem Abo gelöscht, sonst nach 400 Tagen.
- Das Protokoll des Kontos (Verknüpfen, Trennen, Sperren, Klassenleitung, Rollen, Rechte, Schuleinstellungen, jeweils mit der Kennung der handelnden Person) und das Zugriffsprotokoll der Übersichten werden nach 180 Tagen gelöscht.
- Abmelde-Marken (damit eine Abmeldung überall wirkt) werden nach 400 Tagen gelöscht.
- Die Sperrmarke eines gelöschten Kindes im Vorschlags-Bestand (nur ein Hash, kein Klartext) bleibt bis zum Ende des Schuljahres, höchstens 12 Monate.
- Zweifelsfälle (Vorschläge zur Verknüpfung): bestätigte 180 Tage nach der Entscheidung, offene nach einem Jahr.
- Abgelehnte und getrennte Paare (die Sperrliste, damit das Paar nie wieder automatisch verknüpft wird) bleiben nicht nach 180 Tagen, sondern so lange, wie beide Fach-Personen
  im Fach bestehen. Sie werden gelöscht, sobald eine der beiden Fach-Personen nicht mehr existiert oder 24 Monate lang keine Aktivität war. Bei gelöschten Kindern bleibt nur eine Marke aus einem Hash
  (kein Klartext) bis zum Ende des Schuljahres, höchstens 12 Monate.
- Zweitbestätigungen sind 24 Stunden gültig und werden 180 Tage nach der Entscheidung gelöscht.
- Anträge von Lehrkräften („dieses Kind hat auch in einem anderen Fach Zugang“): entschiedene nach 30 Tagen, offene nach 90 Tagen. Der Freitext (Namen) ist schon nach der Entscheidung weg.
- Anträge zur Klassenleitung: offene nach 30 Tagen abgelehnt, die Namen darin sofort gelöscht; beendete und abgelehnte Zeilen nach 180 Tagen.
- Konto-Personen, deren Fach-Person es nicht mehr gibt oder die 24 Monate nicht aktiv war, werden entfernt. Gesperrte Personen bleiben, solange die Sperre gilt.
- Löscht eine Lehrkraft ein Kind im Fach, löscht Merici die Zuordnung im Konto mit. Ein Löschprotokoll (`data/.konten-loeschprotokoll`) merkt sich, was nach einer Wiederherstellung einer Sicherung erneut zu löschen ist (keine Namen).
- **Sicherungen:** Sie enthalten den Stand des Kontos wie der Fächer. Die Aufbewahrung legt die Schule fest ([x] Tage); das Werkzeug des Betreibers
  `konten-wiederanwenden` wendet nach einer Wiederherstellung die Löschungen und Sperren erneut an, damit gelöschte Kinder nicht zurückkehren.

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
| *optional:* gemeinsames Konto | Zweck: einmalige Anmeldung und Klassenüberblick über Fächer; Datenkategorien: Kennung des Schulkontos, Zuordnung Fach-Person zu Konto-Person mit Rolle und Stand, Zweifelsfälle mit Kennungen (bei gelöschten Kindern nur ein Hash), Freitext von Anträgen bis zur Entscheidung, Protokoll (ohne Namen); Empfänger: [Plattform-Administration], Klassenlehrkräfte (nur Übersicht der eigenen Klasse); Fristen siehe Abschnitt „Wie lange die Daten bleiben“ (Protokolle 180 Tage, bestätigte Zweifelsfälle 180 Tage, abgelehnte und getrennte Paare, solange beide Fach-Personen bestehen, höchstens bis 24 Monate ohne Aktivität, Marken 400 Tage, Konto-Personen nach 24 Monaten ohne Aktivität) |
| *optional:* Übersichten und Protokolle der Verwaltung | Zweck: Elterngespräche (Gesprächsbogen), Elternabend (Klassenblatt ohne Namen), Wechsel des Schuljahres (Seite „Schuljahr“, nur Zahlen und Klassennamen), Nachvollziehen von Änderungen an Konten und Rechten (Änderungsprotokoll); Datenkategorien: Übungstage, Hausaufgaben, Kurs-Level, Themen und Verlauf je Kind und Fach, Zahlen je Klasse, Zahl der Konten ohne Anmeldung je Rolle, Vorgänge mit Kennung der betroffenen und der handelnden Person; Empfänger: bestätigte Klassenlehrkraft (nur Gesprächsbogen und Klassenblatt der eigenen Klasse), [Plattform-Administration], Kind und Eltern beim Gespräch, Eltern der Klasse beim Elternabend; Fristen: Bögen und Blätter werden nicht gespeichert, Zugriffs- und Änderungsprotokoll 180 Tage |
| Technische Maßnahmen | HTTPS, Sitzungs-Cookies HttpOnly/Secure, Passwörter als scrypt-Hash, Zugangsgeheimnisse verschlüsselt, Rechte je Klasse, [regelmäßige] Sicherung der Datenbank |

---

## Für die Datenschutz-Abstimmung: Restrisiken des gemeinsamen Kontos

Diese Punkte bleiben auch mit der Umsetzung bestehen und gehören offen in die Abwägung der Schule (nur relevant mit `KONTO_SCHICHT`):

1. **Alle Fächer laufen im selben Prozess und in derselben Datei.** Die Trennung der Fächer ist eine Frage der Programmierung, nicht des Betriebssystems.
   Ein Fehler in einem Fach kann Daten eines anderen betreffen. Gemildert durch Zugriff auf das Konto nur über eine Schicht mit Prüftest, getrennte Tabellen je Fach und die Möglichkeit, das Konto vollständig zurückzubauen.
2. **Die IServ-Sitzung bleibt nach dem Abmelden bei Merici bestehen.** Merici meldet nur sich selbst ab. Wer an einem fremden Gerät IServ nicht abmeldet, kann sich dort mit einem Klick wieder anmelden.
   Die Abmeldung in Merici wirkt in allen Fächern dieses Browsers sofort, „Überall abmelden“ auf allen Geräten (Abmelde-Marke), die Sitzung bei IServ liegt außerhalb.
3. **Folgeschaden bei einer Sicherheitslücke in der Oberfläche (XSS).** Mit einer gültigen Sitzung kann ein Angreifer in einem Fach vieles tun. Das gemeinsame Konto verlängert diese Reichweite
   auf die verknüpften Fächer, soweit die Konto-Sitzung gilt. Gemildert durch kurze Frische für heikle Aktionen (15 Minuten), Ablauf der MCP-Schlüssel (`KONTO_MCP_ABLAUF`) und die Zweitbestätigung.
4. **Falsche Verknüpfung durch Menschen.** Eine von Hand verknüpfte Person kann die falsche sein. Jeder Vorgang steht im Protokoll und lässt sich trennen (das Paar bleibt danach gesperrt).
5. **Sicherungen** enthalten gelöschte Daten bis zum Ende ihrer Aufbewahrung. Nach einer Wiederherstellung sind die Löschungen erneut anzuwenden (`konten-wiederanwenden`).
