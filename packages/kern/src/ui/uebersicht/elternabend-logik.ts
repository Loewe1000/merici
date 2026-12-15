// Klassenblatt für den Elternabend (Paket 18, F2): Texte und Bearbeitung ohne React und ohne Browser. Gemerkt werden wie beim Gesprächsbogen nur die
// Abweichungen vom Vorschlag, nur im Arbeitsspeicher der Seite: kein Server, kein localStorage, kein sessionStorage.
import type { ElternabendAntwort, ElternabendFach, ElternabendStufe } from "../../shared/kennzahlen";
import { begrenzeText, druckSperre, fehlendeFaecher } from "./bogen-logik";

export const UEBERSCHRIFT_MAX_ZEICHEN = 60;
export const UEBERSCHRIFT_VORSCHLAG = "So übt unsere Klasse";
export const UNTERSTUETZEN_TITEL = "So können Sie zu Hause unterstützen";
/** Drei neutrale Sätze, ohne Versprechen über Noten oder Erfolg */
export const UNTERSTUETZEN_VORSCHLAG =
  "Planen Sie mit Ihrem Kind kurze, regelmäßige Übungszeiten ein. Lassen Sie sich zeigen, an welchem Thema es gerade arbeitet. Bei Fragen zu einem Fach sprechen Sie bitte die Fachlehrkraft an.";

/** `null`: Es gilt der Vorschlag */
export interface ElternabendTexte { ueberschrift: string | null; unterstuetzen: string | null }
export const OHNE_AENDERUNG: ElternabendTexte = { ueberschrift: null, unterstuetzen: null };

export const ueberschriftVon = (t: ElternabendTexte): string => t.ueberschrift ?? UEBERSCHRIFT_VORSCHLAG;
export const unterstuetzenVon = (t: ElternabendTexte): string => t.unterstuetzen ?? UNTERSTUETZEN_VORSCHLAG;
/** Im Druck steht nie eine leere Überschrift */
export const gedruckteUeberschrift = (t: ElternabendTexte): string => ueberschriftVon(t).trim() || UEBERSCHRIFT_VORSCHLAG;

const abweichung = (neu: string, vorschlag: string): string | null => (neu === vorschlag ? null : neu);
export const setzeUeberschrift = (t: ElternabendTexte, neu: string): ElternabendTexte =>
  ({ ...t, ueberschrift: abweichung(neu.replace(/\s*[\r\n]+\s*/g, " ").slice(0, UEBERSCHRIFT_MAX_ZEICHEN), UEBERSCHRIFT_VORSCHLAG) });
export const setzeUnterstuetzen = (t: ElternabendTexte, neu: string): ElternabendTexte => ({ ...t, unterstuetzen: abweichung(begrenzeText(neu), UNTERSTUETZEN_VORSCHLAG) });
export const textGeaendert = (t: ElternabendTexte): boolean => t.ueberschrift !== null || t.unterstuetzen !== null;

/** Dokumenttitel beim Drucken (Name der PDF-Datei): „Elternabend Klasse 7a“ */
export const elternabendTitel = (klasse: string): string => `Elternabend ${klasse}`;

export const ZU_WENIGE_KINDER = "Für ein Blatt ohne Rückschluss auf einzelne Kinder sind es zu wenige Kinder.";
export const KEINE_ZAHLEN = "Zurzeit liegen keine Zahlen für ein Blatt vor. Bitte später erneut versuchen.";

/** Fächer ohne Auskunft: Hinweis auf der Seite und auf dem Blatt */
export const ausgefalleneFaecher = (a: Pick<ElternabendAntwort, "faecher">): string[] => fehlendeFaecher(a, { nurFach: null });

/** Nur auf der Seite, nie im Druck: warum ein Fach mit Auskunft nicht auf dem Blatt steht */
export const FACH_FEHLT_SATZ = "Fächer, die nicht genutzt werden oder weniger als 5 Kinder haben, stehen nicht auf dem Blatt.";
export const fachFehltAufBlatt = (a: Pick<ElternabendAntwort, "faecher" | "uebung">): boolean =>
  a.uebung.length > 0 && a.faecher.some((f) => f.status === "ok" && !a.uebung.some((u) => u.fach === f.fach));

/**
 * Warum es gerade kein druckbares Blatt gibt, sonst `null`. „Zu wenige Kinder“ steht erst da, wenn alle Fächer Auskunft gegeben haben: Sonst könnte das
 * fehlende Fach genug Kinder haben.
 */
export function blattSperre(a: Pick<ElternabendAntwort, "faecher" | "uebung">): { art: "rechnet" | "keine-zahlen" | "zu-wenige"; text: string } | null {
  const rechnet = druckSperre(a);
  if (rechnet) return { art: "rechnet", text: rechnet };
  if (a.uebung.length > 0) return null;
  return ausgefalleneFaecher(a).length > 0 ? { art: "keine-zahlen", text: KEINE_ZAHLEN } : { art: "zu-wenige", text: ZU_WENIGE_KINDER };
}

/** Der Satz zu den letzten 28 Tagen; verdeckte Zahlen in Worten */
export function geuebtSatz(f: Pick<ElternabendFach, "kinder" | "geuebt28">): string {
  const ende = "in den letzten 28 Tagen geübt.";
  if (f.geuebt28 === "wenige") return `Weniger als 5 von ${f.kinder} Kindern haben ${ende}`;
  if (f.geuebt28 === "fast-alle") return `Fast alle oder alle ${f.kinder} Kinder haben ${ende}`;
  return f.geuebt28 === 0 ? "In den letzten 28 Tagen hat kein Kind geübt." : `${f.geuebt28} von ${f.kinder} Kindern haben ${ende}`;
}

/** Stufen im Wochendiagramm, Stelle = Höhe des Balkens */
export const STUFEN: readonly { stufe: ElternabendStufe; text: string }[] = [
  { stufe: "keine", text: "kein Kind" },
  { stufe: "wenige", text: "weniger als 5 Kinder" },
  { stufe: "mehrere", text: "mindestens 5 Kinder" },
  { stufe: "fast-alle", text: "fast alle oder alle" },
];
export const stufenHoehe = (s: ElternabendStufe): number => STUFEN.findIndex((x) => x.stufe === s);
export const STUFEN_SATZ = "Höhe der Balken: flach kein Kind, niedrig weniger als 5 Kinder, mittel mindestens 5 Kinder, hoch fast alle oder alle.";
export const VERDECKT_SATZ = "Kleine Zahlen stehen nicht genau da. „Fast alle oder alle“ heißt: Höchstens 4 Kinder fehlen.";
