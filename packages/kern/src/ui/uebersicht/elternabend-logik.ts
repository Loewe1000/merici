// Klassenblatt für den Elternabend (Paket 18, F2): Texte und Bearbeitung ohne React und ohne Browser. Gemerkt werden wie beim Gesprächsbogen nur die
// Abweichungen vom Vorschlag, nur im Arbeitsspeicher der Seite: kein Server, kein localStorage, kein sessionStorage.
import type { ElternabendAntwort, ElternabendFach, ElternabendStufe } from "../../shared/kennzahlen";
import { begrenzeText, druckSperre, fehlendeFaecher } from "./bogen-logik";
import { wocheLaeuft } from "./text";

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

/** „Elternabend Klasse 7a“ */
export const elternabendTitel = (klasse: string): string => `Elternabend ${klasse}`;

/** Satz und Grund */
export const ZU_WENIGE_KINDER = ["Für ein Blatt sind es zu wenige Kinder.", "Das Blatt zeigt nur genutzte Fächer mit mindestens 5 Kindern der Klasse, damit niemand zu erkennen ist."] as const;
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
  return ausgefalleneFaecher(a).length > 0 ? { art: "keine-zahlen", text: KEINE_ZAHLEN } : { art: "zu-wenige", text: ZU_WENIGE_KINDER.join(" ") };
}

/** Der Satz zu den letzten 28 Tagen: immer dieselbe Form, immer eine Stufe, nie die genaue Zahl der Kinder */
export function geuebtSatz(f: Pick<ElternabendFach, "kinder" | "geuebt28">): string {
  const satz = (wer: string, hat = "haben") => `In den letzten 28 Tagen ${hat} ${wer} geübt.`;
  switch (f.geuebt28) {
    case "keine": return satz(`keines der ${f.kinder} Kinder`, "hat");
    case "wenige": return satz(`weniger als 5 der ${f.kinder} Kinder`);
    case "mehrere": return satz(`mindestens 5 der ${f.kinder} Kinder`);
    case "haelfte": return satz(`mindestens die Hälfte der ${f.kinder} Kinder`);
    case "fast-alle": return satz(`die meisten oder alle ${f.kinder} Kinder`);
  }
}

/** Stufen im Wochendiagramm, Stelle = Höhe des Balkens; `achse`: dieselben Worte kurz, links neben den Balken */
export const STUFEN: readonly { stufe: ElternabendStufe; text: string; achse: string }[] = [
  { stufe: "keine", text: "kein Kind", achse: "kein Kind" },
  { stufe: "wenige", text: "weniger als 5 Kinder", achse: "weniger als 5" },
  { stufe: "mehrere", text: "mindestens 5 Kinder", achse: "mindestens 5" },
  { stufe: "haelfte", text: "mindestens die Hälfte", achse: "mindestens die Hälfte" },
  { stufe: "fast-alle", text: "die meisten oder alle", achse: "die meisten oder alle" },
];
export const stufenHoehe = (s: ElternabendStufe): number => STUFEN.findIndex((x) => x.stufe === s);
export const verlaufLaeuft = (wochen: readonly { ab: string }[], heute: string): boolean => wochen.length > 0 && wocheLaeuft(wochen[wochen.length - 1]!.ab, heute);
/** Was die Zeichenerklärung nennt: nur, was in einem der Diagramme zu sehen ist */
export const blattLegende = (a: Pick<ElternabendAntwort, "uebung" | "heute">): { ferien: boolean; laufend: boolean } => ({
  ferien: a.uebung.some((f) => f.verlauf.some((w) => w.ferien && w.stufe === "keine")),
  laufend: a.uebung.some((f) => verlaufLaeuft(f.verlauf, a.heute) && f.verlauf.at(-1)!.stufe !== "keine"),
});
export const OHNE_KAPITEL_SATZ = "Noch an keinem Kapitel haben mindestens 5 Kinder geübt.";
export const BALKEN_SATZ = "Je höher der Balken, desto mehr Kinder haben in der Woche geübt.";
