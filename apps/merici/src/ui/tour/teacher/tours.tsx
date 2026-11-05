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
      { title: "Das gibt es", text: "Oben stehen „Übersicht“, „Klassen“ und „Aufgaben“, rechts das Kontomenü. Mehr brauchst du für den Alltag nicht.", scene: A.overview, spot: ".teacher-bar .teacher-nav" },
      { title: "Klasse finden", text: "Tippe unter „Klassen“ auf deine Klasse. Sie öffnet mit der Übersicht: was jetzt wichtig ist, die Woche, die nächsten Termine. Dazu gibt es die Reiter Aufgaben, Lernstand, Fragen, Lob und Einstellungen. Zu einer anderen Klasse kommst du über „Klassen“.", scene: A.findClass },
      { title: "Übungen auswählen", text: "Der grüne Knopf „Aufgabe verteilen …“ führt zu den Aufgaben, die Klasse ist schon vorgewählt. Öffne ein Kapitel und hake Übungen an. Unten erscheint die Leiste mit „Verteilen …“.", scene: A.selectScene(true) },
      { title: "Hausaufgabe oder freiwillig", text: "Wähle im Dialog Klasse und Art, bei Hausaufgaben einen Termin. Den letzten Klick auf „Verteilen“ machst immer du.", scene: A.dialogHw },
      { title: "Stand der Klasse", text: "Unter „Aufgaben“ der Klasse siehst du je Hausaufgabe, wer noch fehlt. „Hausaufgabe ansehen ›“ öffnet eine Seite mit allen Schüler:innen.", scene: A.classTasks },
      { title: "Hilfe und Touren", text: "Im Kontomenü findest du „Touren“ mit einer Anleitung je Bereich, dazu „Meine Rückmeldungen“ (Feedback zur App, Aufgabentyp vorschlagen) und „Einstellungen“. Das „?“ oben auf den Seiten startet die passende Tour.", scene: I.menuScene, spot: ".user-menu .pop-button" },
    ],
  },
  {
    id: "hausaufgaben", title: "Hausaufgabe verteilen", blurb: "Übungen wählen, Termin setzen, Stand verfolgen", icon: <ClipboardCheck size={22} aria-hidden="true" />,
    goto: { label: "Zu den Aufgaben", href: href.teacherAssign() },
    steps: [
      { title: "Übungen wählen", text: "Öffne ein Kapitel und hake Übungen oder ganze Abschnitte an. Die Leiste unten zählt mit.", scene: A.selectScene(false) },
      { title: "Verteilen öffnen", text: "„Verteilen …“ öffnet den Dialog. Ist die Klasse vorgewählt („Für 5a“ oben), steht sie schon darin. „Als Serie“ und „Zum Plan“ bauen aus der Auswahl eine Liste.", scene: A.selectScene(true) },
      { title: "Hausaufgabe und Termin", text: `Wähle „Hausaufgabe“ und bis wann. Die Vorschläge richten sich nach den ${profil.stunden} der Klasse. Bei „Anzahl“ legst du fest, wie viele Aufgaben je Übung zählen.`, scene: A.dialogHw },
      { title: "Nur einzelne Schüler:innen", text: "Stelle bei „Für wen“ auf „Einzelne Schüler:innen“ um und tippe die Namen an, etwa für eine gezielte Wiederholung.", scene: A.dialogKids },
      { title: "Stand verfolgen", text: "Auf der Klassenseite unter „Ausgeteilt“ siehst du je Hausaufgabe, wer fehlt. „Hausaufgabe ansehen ›“ zeigt oben, wie viele fertig sind und wie sicher die Klasse in der Übung ist, darunter „Noch offen“ und „Erledigt“.", scene: A.classTasks },
    ],
  },
  {
    id: "freigeben", title: "Zum Üben freigeben", blurb: "Freiwillig, ohne Termin, jederzeit zurücknehmen", icon: <LockOpen size={22} aria-hidden="true" />,
    goto: { label: "Zu den Aufgaben", href: href.teacherAssign() },
    steps: [
      { title: "Freigeben statt Hausaufgabe", text: "Du wählst dasselbe aus, im Dialog aber „Zum Üben freigeben“: freiwillig und ohne Termin.", scene: A.dialogFree },
      { title: "So sehen es die Schüler:innen", text: "Bei den Schüler:innen erscheint die Freigabe unter „Als Nächstes“. Es gibt keine Pflicht und kein Fälligkeitsdatum.", scene: A.kidFree },
      { title: "Wieder zurücknehmen", text: "Tippe in der Klasse unter „Ausgeteilt“ („Frei zum Üben“) am Eintrag auf ⋯ und wähle „Freigabe zurücknehmen …“. Bereits geübte Runden bleiben erhalten.", scene: A.revoke },
    ],
  },
  {
    id: "trainingsplan", title: "Trainingsplan erstellen", blurb: "Eine Liste mit Übungen, aus der die Schüler:innen selbst wählen", icon: <ListChecks size={22} aria-hidden="true" />,
    goto: { label: "Zu den Trainingsplänen", href: href.teacherSheets() },
    steps: [
      { title: "Neuen Plan anlegen", text: "Öffne unter „Aufgaben“ den Reiter „Trainingspläne“ und wähle „Neuer Trainingsplan“. Gespeichert wird automatisch.", scene: E.newScene("plan") },
      { title: "Übungen in den Plan legen", text: "Tippe links auf eine Übung oder ziehe sie in den Plan. Überfahren oder gedrückt halten zeigt eine Beispielaufgabe. Auch Kapitel und Abschnitte gehen.", scene: E.planDrag },
      { title: "Ordnung schaffen", text: "Überschriften gliedern den Plan, Hinweise geben Tipps. Die Einleitung sehen die Schüler:innen über dem Plan.", scene: E.marksScene("plan") },
      { title: "Anzahl und Stufe", text: "Bei „Für jeden Eintrag“ legst du fest, ob die Kinder Anzahl und Stufe wählen oder ob du sie vorgibst.", scene: E.planRule },
      { title: "Verteilen", text: "Mit „Verteilen …“ oben rechts gibst du den Plan zum Üben frei oder stellst ihn als Hausaufgabe. Danach ist er bei den Schüler:innen.", scene: sendPlan },
    ],
  },
  {
    id: "serie", title: "Aufgabenserie erstellen", blurb: "Feste Liste konkreter Aufgaben, höchstens 30", icon: <ListOrdered size={22} aria-hidden="true" />,
    goto: { label: "Zu den Aufgabenserien", href: href.teacherWorksheets() },
    steps: [
      { title: "Neue Serie", text: "Öffne den Reiter „Aufgabenserien“, dann „Neue Aufgabenserie“. Eine Serie besteht aus einzelnen, festen Aufgaben.", scene: E.newScene("series") },
      { title: "Aufgaben hinzufügen", text: "Tippe links auf eine Übung: Je Tippen kommt genau eine Aufgabe in die Serie, Ziehen setzt sie an eine Stelle. Überfahren oder gedrückt halten zeigt die Aufgabe.", scene: E.seriesAdd },
      { title: "Zahlen und Stufe", text: "Bei „Für alle“ wählst du: neue Zahlen für jedes Kind oder gleiche Zahlen für alle, Stufe fest oder vom Kind gewählt.", scene: E.seriesForAll },
      { title: "Zwischenkarten", text: "Eine Zwischenkarte hat eine Überschrift und/oder einen Text. Sie erscheint im Durchgang als Karte vor der nächsten Aufgabe.", scene: E.marksScene("series") },
      { title: "Verteilen", text: "Wie bei Plänen: „Verteilen …“, dann Klasse und Art wählen. Du kannst die Serie auch in einen Plan einbauen.", scene: sendSeries },
    ],
  },
  {
    id: "lernstand", title: "Die Klasse im Blick", blurb: "Übersicht, Lernstand, Raster und häufige Fehler", icon: <TrendingUp size={22} aria-hidden="true" />,
    goto: { label: "Klasse öffnen", href: href.teacherClasses() },
    steps: [
      { title: "Übersicht", text: "Die Klasse öffnet mit der Übersicht. Oben steht, was seit Schuljahresbeginn geschafft wurde, links „Jetzt wichtig“, rechts die Woche und wer gerade übt, unten die nächsten Termine und das aktuelle Kapitel.", scene: I.ueberblick, spot: ".class-nav" },
      { title: "Jetzt wichtig", text: "Fällige Hausaufgaben, häufige Fehler, Nachfragen und Lob stehen hier mit einem Knopf zum Handeln. Darunter steht, wie viele Schüler:innen seit deiner letzten Stunde geübt haben.", scene: I.lsCards, spot: ".ls-now" },
      { title: "Lernstand: Kapitel", text: "Unter „Lernstand → Kapitel“ zeigt ein Balken je Kapitel und Abschnitt, wie viele Schüler:innen sicher, auf dem Weg, noch schwierig oder noch nicht geübt sind. Eine Übung gilt als „sicher“, wenn auf mittel oder schwer 8 der letzten 10 Aufgaben ohne Lösungsweg gelöst sind. Ein Kapitel ist sicher, wenn mindestens die Hälfte der Übungen geübt ist, davon mindestens 2/3 sicher.", scene: I.lsKapitel, spot: ".ls-subnav" },
      { title: "Raster", text: "Das Raster zeigt pro Schüler:in und Übung ein Zeichen: ✓ sicher, ◐ auf dem Weg, ! noch schwierig, ○ noch nicht geübt, darunter die Stufen. Antippen öffnet den Verlauf.", scene: I.lsRaster },
      { title: "Schüler:innen", text: "„Schüler:innen“ listet alle mit Stand im gewählten Kapitel, Hausaufgaben, Aufgaben und dem, was auffällt. Sortieren kannst du nach Name, Stand und mehr, zeigen lassen etwa nur „Nachfragen“ oder „Lob fällig“.", scene: I.lsKinder },
      { title: "Fehler", text: "„Fehler“ sammelt die häufigen Fehler der Klasse. Antippen zeigt Regel, Beispiel und die betroffenen Schüler:innen; „Gezielt üben …“ verteilt die Übung an sie.", scene: I.lsFehler },
      { title: "Zeitraum und Export", text: "Rechts über dem Lernstand stellst du den Zeitraum um. „Export“ bietet ein PDF zum Ablegen oder Drucken, eine Excel-Tabelle und die Kennzahlen als CSV.", scene: I.lsRange, spot: ".ls-toolbar-right" },
    ],
  },
  {
    id: "lob", title: "Lob schicken", blurb: "Lob-Karten mit Anlass, eigene Vorlagen, Rückmeldung", icon: <Award size={22} aria-hidden="true" />,
    goto: { label: "Klasse öffnen", href: href.teacherClasses() },
    steps: [
      { title: "Wann lohnt sich Lob?", text: "In „Jetzt wichtig“ steht „Lob: n Schüler:innen“: wer mehrere Übungen neu sicher geschafft hat, ein Kapitel ganz sicher kann, viel geübt hat oder seit Wochen sein Wochenziel erreicht. „Loben …“ öffnet den Dialog.", scene: P.praiseFromNow },
      { title: "Lob schicken", text: "Links stehen die Schüler:innen, die mit Anlass zuerst. Rechts ist der Anlass schon angehakt und ein Satz eingesetzt, den du noch ändern kannst. „Schicken und weiter“ springt zur Nächsten, „Ohne Lob weiter“ lässt sie aus.", scene: P.praiseBatch },
      { title: "Eigene Vorlagen", text: "Unter „Vorlagen …“ stehen Sätze je Anlass, nur für dich sichtbar. Mehrere Sätze wechseln sich ab; Platzhalter wie {name}, {anzahl} und {übungen} setzt die App ein.", scene: P.praiseTemplates },
      { title: "Der Reiter Lob", text: "Der Reiter „Lob“ zeigt, was du geschickt hast, und ob die Karte geöffnet wurde oder sich das Kind gefreut hat. Mit den Filtern findest du Karten, die noch ungeöffnet sind. Über „Zurückziehen“ nimmst du eine Karte zurück.", scene: P.praiseTab, spot: ".class-nav" },
      { title: "Auf der Seite der Schüler:in", text: "Auch im Kopf der Seite einer Schüler:in gibt es „Lob schicken …“. Ganz unten auf ihrer Seite stehen die letzten Lob-Karten an sie.", scene: I.kidPraise },
    ],
  },
  {
    id: "kind", title: "Eine Schüler:in genauer ansehen", blurb: "Fürs Gespräch, Auffälliges, Hausaufgaben, Runden", icon: <UserRound size={22} aria-hidden="true" />,
    goto: { label: "Klasse öffnen", href: href.teacherClasses() },
    steps: [
      { title: "Schüler:in öffnen", text: "Tippe unter „Lernstand → Schüler:innen“ auf den Namen. Die Seite öffnet sich innerhalb der Klassenseite, über „‹ Alle Schüler:innen“ kommst du zurück.", scene: I.kidOpen },
      { title: "Fürs Gespräch", text: "Oben steht „Fürs Gespräch“: Stärke, was noch zu üben ist, ein häufiger Fehler und die Hausaufgaben. Mit dem Knopf an einer Zeile verteilst du gleich die passende Übung, nur an diese Schüler:in. Weiter unten folgen „Das fällt auf“, die Wochen und die Kapitel.", scene: I.kidOverview },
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
      { title: "Aus der Klasse nehmen", text: "Wer die Klasse verlässt, nimmst du auf ihrer Seite über ⋯ → „Aus der Klasse nehmen …“ heraus. Ergebnisse, Lob und Rückmeldungen bleiben beim Kind; wieder aufnehmen kannst du es in den Einstellungen.", scene: I.kidLeave },
      { title: "Klasse teilen", text: "Teile die Klasse mit Kolleg:innen, die Aufgaben verteilen und den Stand sehen sollen. Geteilt werden Namen und Ergebnisse.", scene: I.setShare },
    ],
  },
  {
    id: "feedback", title: "Feedback und Fehler melden", blurb: "Rückmeldung an das Entwicklungsteam, Antworten lesen", icon: <MessageSquare size={22} aria-hidden="true" />,
    steps: [
      { title: "Im Kontomenü", text: "Das Kreissymbol mit deinen Initialen oben rechts öffnet das Menü. Dort öffnest du „Meine Rückmeldungen“ und wählst „Feedback zur App“.", scene: I.feedbackMenu, spot: ".user-menu .pop-button" },
      { title: "Kurz beschreiben", text: "Wähle die Art, schreibe ein paar Worte und sende ab. Die aktuelle Seite, die Fenstergröße und der Browser gehen automatisch mit.", scene: I.feedbackForm },
      { title: "Fehler in einer Aufgabe", text: "Unter jeder Aufgabe, auch beim Ausprobieren, steht „Aufgabe melden“. Wähle, was nicht stimmt: Aufgabe, Eingabe, Tipp, Rückmeldung, Lösungsweg oder etwas anderes.", scene: I.reportTask },
      { title: "Antworten lesen", text: "Dieselbe Seite zeigt alles, was du geschickt hast: Feedback, Vorschläge und Meldungen zu Aufgaben, mit Stand und Antworten. Ein Punkt am Kreis zeigt neue Antworten.", scene: I.myFeedback },
    ],
  },
  {
    id: "schulueberblick", title: "Schulüberblick", blurb: "Zahlen der ganzen Schule für die Fachkonferenz, ohne Namen", icon: <ChartColumn size={22} aria-hidden="true" />, adminOnly: true,
    goto: { label: "Zum Schulüberblick", href: href.teacherAdmin("schule") },
    steps: [
      { title: "Diese Woche und das Schuljahr", text: "Kontomenü → Verwaltung → „Überblick“ → „Schulüberblick“. Oben stehen die Zahlen dieser Woche mit der Vorwoche zum Vergleich, darunter die Aufgaben je Woche seit Schuljahresbeginn und wann geübt wird. Es kommen nie Namen von Kindern vor.", scene: P.schoolWeek },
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
