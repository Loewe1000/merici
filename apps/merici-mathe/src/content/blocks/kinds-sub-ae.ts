// Fehlerarten-Texte für die Subtraktion „Abziehen mit Entbündeln“ (sub=ae): überschreiben einzelne Einträge aus k2-kinds.ts
// (Stichwort, Regel, nächster Handgriff, Lösungsweg-Zeile), wenn das Kind dieses Verfahren gewählt hat.
// Nur Arten eintragen, deren Text sich je Verfahren unterscheidet – jede eingetragene Art macht die Aufgabe
// verfahrensabhängig (util-k2a.ts kindInfo fragt dann useMethod ab). Neue Codes ohne Gegenstück dürfen hier stehen.
//
// Zuordnung (PLAN 2.3): gleiche Codes, damit die Statistik beider Verfahren zusammenpasst –
// ss.uebertrag-vergessen = Nachbarziffer nicht verringert, ss.uebertrag-zu-viel = unnötig entbündelt,
// ss.hole-uebertrag = entbündelte Spalte, sw.kleinere-groessere = nicht entbündelt, umgedreht,
// sw.null-oben / sw.untere-ziffer-stehen = Entbündeln über die Null, sw.ergaenzung = Spalte falsch abgezogen,
// sl.ergaenzung-zehn = hier wurde entbündelt (Ziffernlücken).
// sl.ergaenzung bleibt bewusst ohne Überschreibung (auch beim Addieren benutzt); die Entbündeln-Fassung nimmt dort sw.ergaenzung.
// Neu (ohne Gegenstück): sd.verringert-falsch (verringerte Ziffer in der Notizzeile falsch), sd.zehn-fehlt (Notation steht da,
// gerechnet wurde aber ohne die entbündelte 10).

import type { Kind, KindInfo } from "./k2-kinds";

const k = (tag: string, rule: string | undefined, next: string, short: string): KindInfo => ({ tag, ...(rule ? { rule } : {}), next, short });

/** neue Fehlerarten des Entbündelns (ohne Gegenstück beim Ergänzen) */
export const AE_KIND = {
  verringertFalsch: "sd.verringert-falsch" as Kind,
  zehnFehlt: "sd.zehn-fehlt" as Kind,
} as const;

export const SUB_AE_KINDS: Readonly<Record<string, KindInfo>> = {
  "ss.uebertrag-vergessen": k("Nachbarziffer nicht verringert", "Wird rechts daneben entbündelt, gibt diese Stelle 1 ab: Ihre Ziffer wird durchgestrichen und um 1 kleiner.",
    "Prüfe, ob in der Spalte rechts daneben entbündelt wurde.", "Die obere Ziffer ist nach dem Entbündeln kleiner."),
  "ss.uebertrag-zu-viel": k("Unnötig entbündelt", "Entbündelt wird nur, wenn die obere Ziffer kleiner ist als die untere.",
    "Prüfe, ob in der Spalte rechts daneben wirklich entbündelt werden musste.", "Hier wurde nichts entbündelt."),
  "ss.hole-uebertrag": k("Entbündelte Spalte", "Wurde rechts daneben entbündelt, ist die obere Ziffer dieser Spalte um 1 kleiner.",
    "Prüfe, ob in der Spalte rechts daneben entbündelt wurde.", "Hier ist die obere Ziffer um 1 kleiner."),
  "sw.kleinere-groessere": k("Nicht entbündelt, umgedreht", "Ist die obere Ziffer kleiner als die untere, wird entbündelt – die Ziffern werden nicht vertauscht.",
    "Entbündele: Nimm links daneben 1 weg und rechne hier mit 10 mehr.", "Hier wird entbündelt, nicht umgedreht."),
  "sw.null-oben": k("Entbündeln über die Null", "Steht links eine 0, entbündelst du bei der nächsten Ziffer, die keine 0 ist; jede 0 dazwischen wird zur 9.",
    "Gehe nach links bis zur ersten Ziffer, die keine 0 ist.", "Aus der 0 wird beim Entbündeln eine 9."),
  "sw.untere-ziffer-stehen": k("Untere Ziffer stehen gelassen", "Auch bei einer 0 oben wird abgezogen; dafür wird entbündelt.",
    "Entbündele und ziehe dann die untere Ziffer ab.", "Die untere Ziffer wird nicht abgeschrieben."),
  "sw.ergaenzung": k("Spalte falsch abgezogen", "In jeder Spalte ziehst du die untere Ziffer von der oberen ab – nach dem Entbündeln von der größeren Zahl.",
    "Rechne die Spalte noch einmal: obere Zahl minus untere Ziffer.", "Die Spalte ist falsch abgezogen."),
  "sl.ergaenzung-zehn": k("Hier wurde entbündelt", "Reicht die obere Ziffer nicht, wird entbündelt: Oben stehen dann 10 mehr.",
    "Rechne mit der oberen Ziffer plus 10.", "In dieser Spalte wurde entbündelt."),
  "sach.cent-entbuendeln": k("Euro für die Cent", "Reichen die Cent nicht aus, wird ein Euro in 100 Cent entbündelt.",
    "Prüfe, ob die Euro nach dem Entbündeln um 1 kleiner sind.", "Für die Cent geht ein Euro weg."),
  [AE_KIND.verringertFalsch]: k("Verringerte Ziffer falsch", "Beim Entbündeln wird die Ziffer links daneben um genau 1 kleiner; eine 0 wird zur 9.",
    "Ziehe von der durchgestrichenen Ziffer 1 ab.", "Die Ziffer wird um 1 kleiner."),
  [AE_KIND.zehnFehlt]: k("Entbündelte 10 vergessen", "Nach dem Entbündeln hat die Spalte 10 mehr; mit dieser größeren Zahl wird gerechnet.",
    "Rechne mit der oberen Ziffer plus 10.", "Hier wird mit 10 mehr gerechnet."),
};
