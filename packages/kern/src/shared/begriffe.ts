// Begriffe der Lehrkraft-Oberfläche an einer Stelle (UI-Plan P7), für alle drei Apps, Server (Export) und Touren.
// Regel: ein Ding, ein Wort. Bereichsnamen ändern sich nur, wo die Lehrkraft es entschieden hat (Start, Überblick, Verteilt);
// „Aufgaben“ und „Werkstatt“ bleiben. Die übrigen Begriffe klären eine Bedeutung („Lange nicht geübt“ statt „Nachfragen“).
// Alte Namen erscheinen nirgends mehr, auch nicht als Unterzeile.

export const BEGRIFF = {
  // oberste Leiste
  start: "Start",
  klassen: "Klassen",
  aufgaben: "Aufgaben",
  challenges: "Challenges",
  werkstatt: "Werkstatt",
  // Reiter der Klasse
  ueberblick: "Überblick",
  verteilt: "Verteilt",
  lernstand: "Lernstand",
  fragen: "Fragen",
  lob: "Lob",
  einstellungen: "Einstellungen",
  // Aktionen
  verteilen: "Verteilen …",
  lobSchicken: "Lob schicken …",
  weitereAktionen: "Weitere Aktionen",
  // Listen und Karten
  jetztWichtig: "Jetzt wichtig",
  naechsteTermine: "Nächste Termine",
  zuletztAktiv: "Zuletzt aktiv",
  kapitelImBlick: "Kapitel im Blick",
  haeufigeFehler: "Häufige Fehler",
  langeNichtGeuebt: "Lange nicht geübt",
  lobPasst: "Lob passt",
  // Etiketten
  hausaufgabe: "Hausaufgabe",
  freiwillig: "Freiwillig",
  selbstGewaehlt: "selbst gewählt",
  schuelerinnen: "Schüler:innen",
  schuelerin: "Schüler:in",
  // Avatar-Menü und Verwaltung
  meineNachrichten: "Meine Nachrichten",
  tastenfeldAnzeige: "Tastenfeld und Anzeige",
  ohneRueckmeldung: "Eingaben ohne Rückmeldung",
  bearbeitet: "Bearbeitet",
} as const;

export type Begriff = keyof typeof BEGRIFF;

/** Beschriftung der Klassenreiter (Reiter, Brotkrumen, Touren) */
export const CLASS_TAB_LABEL: Record<string, string> = {
  uebersicht: BEGRIFF.ueberblick,
  aufgaben: BEGRIFF.verteilt,
  lernstand: BEGRIFF.lernstand,
  fragen: BEGRIFF.fragen,
  lob: BEGRIFF.lob,
  einstellungen: BEGRIFF.einstellungen,
};

