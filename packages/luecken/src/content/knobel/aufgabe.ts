// Aufgabe aus einem Rätsel bauen: EIN Schritt mit einem Brett, drei Tipps und einem Weg zur Lösung.
import type { Content, Step, Task, WorkedLine } from "../types";
import { eigeneArt } from "./arten";
import "./fach";
import { loesungText } from "./text";
import type { AblaufAngabe, Anzeige, Brett, GrundStand, KnobelRaetsel, RegelAngabe, Stand } from "./typen";

export interface KnobelVorlage {
  /** Das Rätsel in ein bis zwei Sätzen */
  frage: string;
  brett: Brett;
  regeln: RegelAngabe[];
  /** Messwerte des eigenen Versuchs; weglassen, wenn sie zu viel verraten */
  anzeige?: Anzeige[];
  loesung: Stand;
  /** Tipp 1 lenkt den Blick, Tipp 2 gibt eine Strategie, Tipp 3 verrät einen Teil der Lösung */
  tipps: [string, string, string];
  /** So kommt man darauf (bei „Lösung ansehen“ und in der Vorschau der Lehrkraft): mindestens zwei Zeilen */
  weg: { titel: string; text: string; rechnung?: string[] }[];
  /** ein Satz nach dem Lösen */
  ueberraschung?: string;
  /** statt des festen Satzes: der erste, dessen Bedingung zum gelösten Versuch passt; {1}, {2} … = Messwerte */
  ueberraschungen?: KnobelRaetsel["ueberraschungen"];
  /** kleine Zeile unter dem Rätsel, immer sichtbar */
  regelzeile?: string;
  /** Zettel mit den letzten Versuchen */
  verlauf?: KnobelRaetsel["verlauf"];
  /** Bewegung im Bild nach „Prüfen“, bevor die Antwort kommt (höchstens 4 Sekunden) */
  ablauf?: AblaufAngabe;
  /** Meldungen, Messwerte und Zettel als Formel setzen: bei neuen Rätseln immer true */
  formeln?: boolean;
  /** Brett bleibt nach dem Lösen beweglich */
  weiterspielen?: boolean;
  /** Tipp 3 je Lösung: gezeigt wird der zur Lösung, die dem Brett gerade am nächsten ist (sonst tipps[2]) */
  tippJeLoesung?: KnobelRaetsel["tippJeLoesung"];
  tippFolgt?: boolean;
  /** Bild oder Text über dem Brett (ohne Lücken), nur wenn nötig */
  davor?: Content[];
}

export function knobelAufgabe(v: KnobelVorlage): Pick<Task, "steps"> {
  const raetsel = {
    gap: "knobel" as const, brett: v.brett, regeln: v.regeln, ...(v.anzeige?.length ? { anzeige: v.anzeige } : {}), loesung: v.loesung,
    ...(v.ueberraschung ? { ueberraschung: v.ueberraschung } : {}), ...(v.ueberraschungen?.length ? { ueberraschungen: v.ueberraschungen } : {}),
    ...(v.regelzeile ? { regelzeile: v.regelzeile } : {}), ...(v.verlauf ? { verlauf: v.verlauf } : {}), ...(v.weiterspielen ? { weiterspielen: true as const } : {}),
    ...(v.ablauf ? { ablauf: v.ablauf } : {}), ...(v.formeln ? { formeln: true as const } : {}),
    ...(v.tippJeLoesung?.length ? { tippJeLoesung: v.tippJeLoesung } : {}), ...(v.tippFolgt ? { tippFolgt: true as const } : {}),
  };
  const step: Step = {
    instruction: v.frage,
    content: [...(v.davor ?? []), { t: "knobel", raetsel }],
    hint: v.tipps[0],
    hintMore: v.tipps.slice(1),
    explanation: v.weg.at(-1)?.text ?? loesungText(raetsel),
    worked: v.weg.map((zeile): WorkedLine => ({ title: zeile.titel, text: zeile.text, ...(zeile.rechnung?.length ? { calc: zeile.rechnung } : {}) })),
  };
  return { steps: [step] };
}

/** Wie viel haben zwei Stände gemeinsam? (für den Tipp zur nächsten Lösung) */
function gemeinsam(ganzA: Stand, ganzB: Stand): number {
  const eigen = eigeneArt(ganzA.art);
  if (eigen) { const da = [...(eigen.teile?.(ganzB) ?? [])]; return (eigen.teile?.(ganzA) ?? []).filter((t) => { const i = da.indexOf(t); if (i < 0) return false; da.splice(i, 1); return true; }).length; }
  const a = ganzA as GrundStand, b = ganzB as GrundStand;
  const teile = (s: GrundStand): unknown[] => (s.art === "karten" ? s.plaetze : s.art === "faerben" ? s.farben : s.art === "bauen" ? s.hoehen : s.art === "zahlen" ? s.texte : s.punkte.map(String));
  const x = teile(a), y = teile(b);
  return a.art === "punkte" ? x.filter((p) => y.includes(p)).length : x.filter((t, i) => t !== null && t === y[i]).length;
}
/** Nummer der Lösung in tippJeLoesung, die dem Brett am nächsten ist (bei Gleichstand die erste); -1 = keine */
export function naechsteLoesung(raetsel: Pick<KnobelRaetsel, "tippJeLoesung">, stand: Stand): number {
  let beste = -1, viel = -1;
  raetsel.tippJeLoesung?.forEach((eintrag, i) => { const n = gemeinsam(stand, eintrag.loesung); if (n > viel) { viel = n; beste = i; } });
  return beste;
}

/** Alle Tipps eines Schritts */
export const tippsVon = (step: Pick<Step, "hint" | "hintMore">): string[] => [step.hint, ...(step.hintMore ?? [])].filter((text) => !!text?.trim());

const zahlenIn = (text: string): string[] => (text.match(/\d+(?:,\d+)?/g) ?? []);

/**
 * Verrät dieser Tipp die ganze Musterlösung? Grobe Prüfung für den Selbsttest: alle Karten in der Reihenfolge der Plätze, alle Punkte,
 * alle Feldwerte. Gefärbte Figuren und Gebäude lassen sich in Worten kaum verraten; dort zählt der Blick des Autors.
 */
export function tippVerraet(brett: Brett, loesung: Stand, tipp: string): boolean {
  const eigen = eigeneArt(brett.art);
  if (eigen) return eigen.verraet?.(brett, loesung, tipp) ?? false;
  if (brett.art === "karten" && loesung.art === "karten") {
    if (brett.schalter) return false;
    const soll = loesung.plaetze.map((k) => (k === null ? "" : brett.karten[k].text));
    if (soll.length < 2) return false;
    const eng = (s: string) => s.replace(/[\s,;.]|und/g, "");
    return eng(tipp).includes(eng(soll.join("")));
  }
  if (brett.art === "punkte" && loesung.art === "punkte") return loesung.punkte.every(([x, y]) => new RegExp(`\\(\\s*${x}\\s*\\|\\s*${y}\\s*\\)`).test(tipp));
  if (brett.art === "zahlen" && loesung.art === "zahlen") {
    const da = zahlenIn(tipp);
    return loesung.texte.every((t, k) => { if (brett.felder[k]?.fest !== undefined) return true; const i = da.indexOf(t); if (i < 0) return false; da.splice(i, 1); return true; });
  }
  return false;
}
