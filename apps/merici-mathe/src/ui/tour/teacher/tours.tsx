// Die Touren der Lehrkräfte: je Tour 3–8 Schritte, ein bis zwei Sätze je Schritt, dazu eine animierte Szene.
// Die Basis-Tour wird beim ersten Anmelden angeboten; alle anderen startest du auf der Seite „Touren“ oder über das „?“.
import { Award, BookOpenCheck, ChartColumn, ClipboardCheck, GraduationCap, KeyRound, LifeBuoy, ListChecks, ListOrdered, MessageSquare, Rocket, Settings2, TrendingUp, UserRound, LockOpen } from "lucide-react";
import type { ReactNode } from "react";
import { href } from "../../router";
import type { Scene } from "@schule/kern/src/ui/tour/teacher/stage";
import * as A from "./scenes-assign";
import * as E from "./scenes-editors";
import * as I from "./scenes-insight";
import * as P from "./scenes-praise";
import { profil } from "@schule/kern/src/shared/profil";

export interface TourStep {
  title: string;
  text: string;
  scene: Scene;
  /** echtes Element der Oberfläche umranden (nur am Rechner; sonst gilt die Szene) */
  spot?: string;
}
export interface TourDef {
  id: string;
  title: string;
  blurb: string;
  icon: ReactNode;
  steps: readonly TourStep[];
  /** „Jetzt selbst ansehen“: echte Seite */
  goto?: { label: string; href: string };
  /** nur mit Rolle „MCP“ oder Admin */
  mcpOnly?: boolean;
  /** nur für Admins */
  adminOnly?: boolean;
}

export const BASIS_ID = "basis";
const sendPlan = E.sendScene("plan");
const sendSeries = E.sendScene("series");

export const TOURS: readonly TourDef[] = [
  {
    id: BASIS_ID, title: "Erste Schritte", blurb: "Was es gibt und wie Aufgaben zur Klasse kommen", icon: <Rocket size={22} aria-hidden="true" />,
    goto: { label: "Zu den Aufgaben", href: href.teacherAssign() },
    steps: [
      { title: "Das gibt es", text: "Oben stehen „Start“, „Klassen“ und „Aufgaben“, rechts das Kontomenü. Mehr brauchst du für den Alltag nicht.", scene: A.overview, spot: ".teacher-bar .teacher-nav" },
      { title: "Klasse finden", text: "Tippe unter „Klassen“ auf deine Klasse. Sie öffnet mit dem „Überblick“, daneben stehen die Reiter Verteilt, Lernstand, Fragen, Lob und Einstellungen.", scene: A.findClass },
      { title: "Übungen auswählen", text: "Der grüne Knopf „Verteilen …“ führt zu den Aufgaben, die Klasse ist schon vorgewählt. Hake Übungen an und tippe unten auf „Verteilen …“.", scene: A.selectScene(true) },
      { title: "Hausaufgabe oder freiwillig", text: "Wähle im Dialog Klasse und Art, bei Hausaufgaben einen Termin. Den letzten Klick auf „Verteilen“ machst immer du.", scene: A.dialogHw },
      { title: "Stand der Klasse", text: "Unter „Verteilt“ siehst du je Hausaufgabe, wer noch fehlt. „Hausaufgabe ansehen ›“ öffnet eine Seite mit allen Schüler:innen.", scene: A.classTasks },
      { title: "Hilfe und Touren", text: "Im Kontomenü findest du unter „Hilfe“ die „Touren“ und „Meine Nachrichten“, unter „Einstellungen“ „Tastenfeld und Anzeige“. Das „?“ oben auf den Seiten startet die passende Tour.", scene: I.menuScene, spot: ".user-menu .pop-button" },
    ],
  },
  {
    id: "hausaufgaben", title: "Hausaufgabe verteilen", blurb: "Übungen wählen, Termin setzen, Stand verfolgen", icon: <ClipboardCheck size={22} aria-hidden="true" />,
    goto: { label: "Zu den Aufgaben", href: href.teacherAssign() },
    steps: [
      { title: "Übungen wählen", text: "Öffne ein Kapitel und hake Übungen oder ganze Abschnitte an. Die Leiste unten zählt mit.", scene: A.selectScene(false) },
      { title: "Verteilen öffnen", text: "„Verteilen …“ öffnet den Dialog, eine vorgewählte Klasse steht schon darin. „Als Serie“ und „Zum Plan“ bauen aus der Auswahl eine Liste.", scene: A.selectScene(true) },
      { title: "Hausaufgabe und Termin", text: `Wähle „Hausaufgabe“ und bis wann. Die Vorschläge richten sich nach den ${profil.stunden} der Klasse. Bei „Anzahl“ legst du fest, wie viele Aufgaben je Übung zählen.`, scene: A.dialogHw },
      { title: "Nur einzelne Schüler:innen", text: "Stelle bei „Schüler:innen“ auf „Einzelne Schüler:innen“ um und tippe die Namen an, etwa für eine gezielte Wiederholung.", scene: A.dialogKids },
      { title: "Stand verfolgen", text: "Unter „Verteilt“ siehst du je Hausaufgabe, wer fehlt. „Hausaufgabe ansehen ›“ zeigt, wie viele fertig sind und wie sicher die Klasse in der Übung ist.", scene: A.classTasks },
    ],
  },
  {
    id: "freigeben", title: "Freiwillig anbieten", blurb: "Ohne Termin, jederzeit zurücknehmen", icon: <LockOpen size={22} aria-hidden="true" />,
    goto: { label: "Zu den Aufgaben", href: href.teacherAssign() },
    steps: [
      { title: "Freigeben statt Hausaufgabe", text: "Du wählst dasselbe aus, im Dialog aber „Freiwillig anbieten“: ohne Termin, ohne Pflicht.", scene: A.dialogFree },
      { title: "So sehen es die Schüler:innen", text: "Bei den Schüler:innen erscheint das Angebot unter „Als Nächstes“. Es gibt keine Pflicht und kein Fälligkeitsdatum.", scene: A.kidFree },
      { title: "Wieder zurücknehmen", text: "Tippe in der Klasse unter „Verteilt“ („Freiwillig“) am Eintrag auf ⋯ und wähle „Nicht mehr anbieten …“. Bereits geübte Runden bleiben erhalten.", scene: A.revoke },
    ],
  },
  {
    id: "trainingsplan", title: "Trainingsplan erstellen", blurb: "Eine Liste mit Übungen, aus der die Schüler:innen selbst wählen", icon: <ListChecks size={22} aria-hidden="true" />,
    goto: { label: "Zu den Trainingsplänen", href: href.teacherSheets() },
    steps: [
      { title: "Neuen Plan anlegen", text: "Öffne unter „Aufgaben“ den Reiter „Trainingspläne“ und wähle „Neuer Trainingsplan“. Gespeichert wird automatisch.", scene: E.newScene("plan") },
      { title: "Übungen in den Plan legen", text: "Tippe links auf eine Übung oder ziehe sie in den Plan, auch ganze Kapitel und Abschnitte. Gedrückt halten zeigt eine Beispielaufgabe.", scene: E.planDrag },
      { title: "Ordnung schaffen", text: "Überschriften gliedern den Plan, Hinweise geben Tipps. Die Einleitung sehen die Schüler:innen über dem Plan.", scene: E.marksScene("plan") },
      { title: "Anzahl und Stufe", text: "Bei „Für jeden Eintrag“ legst du fest, ob die Schüler:innen Anzahl und Stufe wählen oder ob du sie vorgibst.", scene: E.planRule },
      { title: "Verteilen", text: "Mit „Verteilen …“ oben rechts gibst du den Plan zum Üben frei oder stellst ihn als Hausaufgabe. Danach ist er bei den Schüler:innen.", scene: sendPlan },
    ],
  },
  {
    id: "serie", title: "Aufgabenserie erstellen", blurb: "Feste Liste konkreter Aufgaben, höchstens 30", icon: <ListOrdered size={22} aria-hidden="true" />,
    goto: { label: "Zu den Aufgabenserien", href: href.teacherWorksheets() },
    steps: [
      { title: "Neue Serie", text: "Öffne den Reiter „Aufgabenserien“, dann „Neue Aufgabenserie“. Eine Serie besteht aus einzelnen, festen Aufgaben.", scene: E.newScene("series") },
      { title: "Aufgaben hinzufügen", text: "Tippe links auf eine Übung: Je Tippen kommt genau eine Aufgabe in die Serie, Ziehen setzt sie an eine Stelle. Überfahren oder gedrückt halten zeigt die Aufgabe.", scene: E.seriesAdd },
      { title: "Zahlen und Stufe", text: "Bei „Für alle“ wählst du: neue Zahlen für jede Schüler:in oder gleiche für alle, Stufe fest oder frei wählbar.", scene: E.seriesForAll },
      { title: "Zwischenkarten", text: "Eine Zwischenkarte hat eine Überschrift und/oder einen Text. Sie erscheint im Durchgang als Karte vor der nächsten Aufgabe.", scene: E.marksScene("series") },
      { title: "Verteilen", text: "Wie bei Plänen: „Verteilen …“, dann Klasse und Art wählen. Du kannst die Serie auch in einen Plan einbauen.", scene: sendSeries },
    ],
  },
  {
    id: "lernstand", title: "Die Klasse im Blick", blurb: "Überblick, Lernstand, Kapitelseite und häufige Fehler", icon: <TrendingUp size={22} aria-hidden="true" />,
    goto: { label: "Klasse öffnen", href: href.teacherClasses() },
    steps: [
      { title: "Überblick", text: "Die Klasse öffnet mit dem Überblick: links „Jetzt wichtig“, rechts die Woche und wer gerade aktiv ist. Darunter stehen die nächsten Termine und das Kapitel im Blick.", scene: I.ueberblick, spot: ".class-nav" },
      { title: "Jetzt wichtig", text: "Fällige Hausaufgaben, häufige Fehler, „Lange nicht geübt“ und Lob stehen hier mit einem Knopf zum Handeln, höchstens fünf Zeilen. Wie viele Schüler:innen seit deiner letzten Stunde geübt haben, steht im Satz ganz oben.", scene: I.lsCards, spot: ".ls-now" },
      { title: "Lernstand: Kapitel", text: "„Lernstand“ zeigt zuerst einen Balken je Kapitel: wie viele Schüler:innen sicher, auf dem Weg, noch schwierig oder noch nicht geübt sind. Was „sicher“ genau heißt, steht im Glossar (i).", scene: I.lsKapitel, spot: ".ls-subnav" },
      { title: "Kapitelseite", text: "Eine Kapitelzeile öffnet die Kapitelseite: je Schüler:in und Übung ein Zeichen (✓ sicher, ◐ auf dem Weg, ! noch schwierig, ○ noch nicht geübt). ‹ › blättert, eine Zelle öffnet den Verlauf.", scene: I.lsRaster },
      { title: "Schüler:innen", text: "„Schüler:innen“ listet alle mit Stand im Kapitel, Hausaufgaben, Aufgaben und dem, was auffällt. Die Filter zeigen etwa nur „Lange nicht geübt“ oder „Lob passt“. Bei „auf dem Weg“ steht klein, wie viele davon leicht schon geschafft haben, zum Beispiel „3 auf dem Weg, davon 2 leicht geschafft“. Das Ziel mittel ist dort noch nicht erreicht. Das ist kein eigener Stand.", scene: I.lsKinder },
      { title: "Häufige Fehler", text: "„Häufige Fehler“ sammelt die häufigen Fehler der Klasse. Antippen zeigt Regel, Beispiel und die betroffenen Schüler:innen; „Gezielt üben …“ verteilt die Übung an sie.", scene: I.lsFehler },
      { title: "Zeitraum und Export", text: "Rechts über dem Lernstand stellst du den Zeitraum um. „Export“ bietet ein PDF zum Ablegen oder Drucken, eine Excel-Tabelle und die Kennzahlen als CSV.", scene: I.lsRange, spot: ".ls-toolbar-right" },
    ],
  },
  {
    id: "lob", title: "Lob schicken", blurb: "Lob-Karten mit Anlass, eigene Vorlagen, Rückmeldung", icon: <Award size={22} aria-hidden="true" />,
    goto: { label: "Klasse öffnen", href: href.teacherClasses() },
    steps: [
      { title: "Wann lohnt sich Lob?", text: "In „Jetzt wichtig“ steht „Lob passt: n Schüler:innen“: wer mehrere Übungen neu sicher geschafft hat, ein Kapitel ganz sicher kann, viel geübt hat oder seit Wochen sein Wochenziel erreicht. „Lob schicken …“ öffnet den Dialog.", scene: P.praiseFromNow },
      { title: "Lob schicken", text: "Links stehen die Schüler:innen, die mit Anlass zuerst, rechts Anlass und ein Satz zum Ändern. „Schicken und weiter“ springt zur Nächsten, „Ohne Lob weiter“ lässt sie aus.", scene: P.praiseBatch },
      { title: "Eigene Vorlagen", text: "Unter „Vorlagen …“ stehen Sätze je Anlass, nur für dich sichtbar. Mehrere Sätze wechseln sich ab; Platzhalter wie {name}, {anzahl} und {übungen} setzt die App ein.", scene: P.praiseTemplates },
      { title: "Der Reiter Lob", text: "Der Reiter „Lob“ zeigt, was du geschickt hast und ob die Karte geöffnet wurde. Mit „Zurückziehen“ nimmst du eine Karte zurück.", scene: P.praiseTab, spot: ".class-nav" },
      { title: "Auf der Seite der Schüler:in", text: "Auch im Kopf der Seite einer Schüler:in gibt es „Lob schicken …“. Ganz unten auf ihrer Seite stehen die letzten Lob-Karten an sie.", scene: I.kidPraise },
    ],
  },
  {
    id: "kind", title: "Eine Schüler:in genauer ansehen", blurb: "Fürs Gespräch, Auffälliges, Hausaufgaben, Runden", icon: <UserRound size={22} aria-hidden="true" />,
    goto: { label: "Klasse öffnen", href: href.teacherClasses() },
    steps: [
      { title: "Schüler:in öffnen", text: "Tippe unter „Lernstand → Schüler:innen“ auf den Namen. Die Seite öffnet sich innerhalb der Klassenseite, über „‹ Alle Schüler:innen“ kommst du zurück.", scene: I.kidOpen },
      { title: "Fürs Gespräch", text: "Oben steht „Fürs Gespräch“: Stärke, was noch zu üben ist, ein häufiger Fehler und die Hausaufgaben. Der Knopf an einer Zeile verteilt die passende Übung nur an diese Schüler:in. In der Kapitelliste der Seite zeigt „auf dem Weg, davon auf leicht geschafft“ (dunkler Streifen unten am Zeichen), wie viele Übungen leicht schon geschafft sind; Ziel ist mittel.", scene: I.kidOverview },
      { title: "Hausaufgaben und Runden", text: "„Hausaufgaben“ zeigt dir pünktlich, später und versäumt, „Runden & Fehler“ das Protokoll jeder Runde. Bei schriftlichen Rechnungen steht dort auch, mit welchem Rechenweg die Schüler:in gerechnet hat; den wählt sie selbst.", scene: I.kidTabs },
      { title: "Weiter zur nächsten Schüler:in", text: "Mit den Pfeilen neben „Alle Schüler:innen“ springst du durch die Klassenliste, ohne zurück in die Liste zu müssen.", scene: I.kidNext },
    ],
  },
  {
    id: "gespraech", title: "Gesprächsbogen", blurb: "Ein Blatt für Elternsprechtag oder Kindgespräch", icon: <BookOpenCheck size={22} aria-hidden="true" />,
    goto: { label: "Klasse öffnen", href: href.teacherClasses() },
    steps: [
      { title: "Bogen öffnen", text: "Wähle oben auf der Seite der Schüler:in „Gesprächsbogen ›“. Links erscheint sofort die Vorschau.", scene: I.talkOpen },
      { title: "Vorlage und Zeitraum", text: "Wähle eine Vorlage wie „Elternsprechtag“ oder „Gespräch mit Schüler:in“. Den Zeitraum stellst du darunter ein.", scene: I.talkPreset },
      { title: "Abschnitte anpassen", text: "Du kannst Abschnitte wie „Häufige Fehler“ und einzelne Kapitel ab- und zuschalten. Die Vorschau folgt direkt und zeigt, ob alles auf eine A4-Seite passt.", scene: I.talkSections },
      { title: "PDF oder Drucken", text: "Wähle „PDF herunterladen“ oder „Drucken“. Die Vorschau wird nicht gespeichert, PDF und Druck werden protokolliert.", scene: I.talkPdf },
    ],
  },
  {
    id: "klasse", title: "Klasse einrichten", blurb: `${profil.stunden}, Klassenliste, Teilen und Betreuung`, icon: <Settings2 size={22} aria-hidden="true" />,
    goto: { label: "Klasse öffnen", href: href.teacherClasses() },
    steps: [
      { title: "Einstellungen der Klasse", text: `Öffne auf der Klassenseite den Reiter „Einstellungen“. Hier findest du ${profil.stunden}, Jahrgang, Klassenliste, Teilen und Betreuung.`, scene: I.setOverview, spot: ".class-nav" },
      { title: profil.stunden, text: `Stelle die Wochentage der ${profil.stunden} ein. Termine „bis zur ${profil.stunde}“ richten sich danach.`, scene: I.setDays },
      { title: "Klassenliste", text: "Neue Schüler:innen holst du mit „Klassenliste importieren …“ in die Klasse: CSV-Datei aus IServ wählen oder den Inhalt einfügen.", scene: I.setRoster },
      { title: "Aus der Klasse nehmen", text: "Wer die Klasse verlässt, nimmst du auf ihrer Seite über ⋯ → „Aus der Klasse nehmen …“ heraus. Ergebnisse, Lob und Rückmeldungen bleiben erhalten, wieder aufnehmen geht in den Einstellungen.", scene: I.kidLeave },
      { title: "Klasse teilen", text: "Teile die Klasse mit Kolleg:innen, die Aufgaben verteilen und den Stand sehen sollen. Geteilt werden Namen und Ergebnisse.", scene: I.setShare },
    ],
  },
  {
    id: "feedback", title: "Feedback und Fehler melden", blurb: "Rückmeldung an das Entwicklungsteam, Antworten lesen", icon: <MessageSquare size={22} aria-hidden="true" />,
    steps: [
      { title: "Im Kontomenü", text: "Das Kreissymbol mit deinen Initialen oben rechts öffnet das Menü. Dort wählst du unter „Hilfe“ „Meine Nachrichten“ und dann „Feedback zur App“.", scene: I.feedbackMenu, spot: ".user-menu .pop-button" },
      { title: "Kurz beschreiben", text: "Wähle die Art, schreibe ein paar Worte und sende ab. Die aktuelle Seite, die Fenstergröße und der Browser gehen automatisch mit.", scene: I.feedbackForm },
      { title: "Fehler in einer Aufgabe", text: "Unter jeder Aufgabe, auch beim Ausprobieren, steht „Aufgabe melden“. Wähle, was nicht stimmt: Aufgabe, Eingabe, Tipp, Rückmeldung, Lösungsweg oder etwas anderes.", scene: I.reportTask },
      { title: "Antworten lesen", text: "Links steht alles, was du geschickt hast, nach Stand geordnet: „Für dich“ (neue Antwort), „Offen“ und „Abgeschlossen“. Rechts liest du den Eintrag mit der Antwort. Ein Punkt am Kreis zeigt neue Antworten.", scene: I.myFeedback },
    ],
  },
  {
    id: "schulueberblick", title: "Schulüberblick", blurb: "Zahlen der ganzen Schule für die Fachkonferenz, ohne Namen", icon: <ChartColumn size={22} aria-hidden="true" />, adminOnly: true,
    goto: { label: "Zum Schulüberblick", href: href.teacherAdmin("schule") },
    steps: [
      { title: "Diese Woche und das Schuljahr", text: "Kontomenü → Verwaltung → „Überblick“ → „Schulüberblick“: die Zahlen dieser Woche mit der Vorwoche, darunter die Aufgaben je Woche seit Schuljahresbeginn. Namen von Schüler:innen kommen nie vor.", scene: P.schoolWeek },
      { title: "Klassen und Übungen", text: "Die Tabelle „Klassen“ hat eine Zeile je Klasse, nach Namen sortiert und ohne Rangliste. Bei „Übungen“ siehst du die meistgeübten und die vielleicht hakeligen: ein Hinweis auf missverständliche Aufgaben, kein Urteil über Klassen.", scene: P.schoolClasses },
      { title: "Ansicht anpassen", text: "Mit „Ansicht anpassen …“ oder dem Auge am Abschnitt blendest du Abschnitte aus, etwa für den Beamer. Die Wahl wird für dein Konto gespeichert.", scene: P.schoolView },
    ],
  },
  {
    id: "mcp", title: "Claude-Zugang (MCP)", blurb: "Aufgaben und Stand per Claude Code bedienen", icon: <KeyRound size={22} aria-hidden="true" />, mcpOnly: true,
    goto: { label: "Zum MCP-Zugang", href: href.teacherAdmin("mcp") },
    steps: [
      { title: "Was möglich ist", text: "Claude Code ist ein KI-Assistent auf deinem Rechner; „MCP“ ist die Verbindung zu dieser App. Er kann mit deiner Berechtigung Aufgaben suchen, Serien und Pläne anlegen, verteilen und den Stand lesen.", scene: I.mcpChat },
      { title: "Schlüssel anlegen", text: "Öffne Kontomenü → Verwaltung → „Zugänge“ → „MCP-Zugang“ (dafür brauchst du die Rolle „MCP“), wähle, was der Schlüssel darf, und erstelle ihn. Er wird nur einmal angezeigt, mit fertigem Befehl.", scene: I.mcpKey },
      { title: "Ohne Namen", text: "Ergebnisse kommen mit Kürzeln wie K-7QX2, nie mit Namen. Die Zuordnung bleibt in der App bei dir.", scene: I.mcpPseudo },
    ],
  },
];

export const tourById = (id: string) => TOURS.find((tour) => tour.id === id) ?? null;
export const TOURS_ICON = <GraduationCap size={18} aria-hidden="true" />;
export const HELP_ICON = <LifeBuoy size={18} aria-hidden="true" />;
