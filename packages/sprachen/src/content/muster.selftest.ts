// Musterprüfung für Auswahlaufgaben: Lässt sich die Lösung an der Form der Optionen erraten, ohne die Aufgabe zu können?
// Ratestrategien, die nur die Optionen ansehen (Länge, Ähnlichkeit, Endung). Für jede Strategie wird über alle Seeds einer Stufe
// gemessen, wie oft sie träfe (wählt sie mehrere Optionen, zählt der Anteil). Liegt eine Strategie deutlich über dem reinen Raten,
// ist das ein Fehler. Gilt für alle Auswahlübungen aller Sprachen.
import type { Aufgabe, AufgabeS } from "./sprache/aufgaben";

/** Strategie: Welche Optionen (ids) hält der Ratende für richtig? Leere Liste = kein Hinweis, er rät unter allen. */
type Strategie = { name: string; waehle: (a: AufgabeS) => string[] };

/** Trefferquote ab der eine Strategie als Fehler gilt (Mehrfaches des reinen Ratens, höchstens 0,6) */
const FAKTOR = 1.8;

const laenge = (t: string) => [...t].length;
const extrem = (a: AufgabeS, wert: (t: string) => number, max: boolean) => {
  const werte = a.optionen.map((o) => wert(o.text));
  const ziel = max ? Math.max(...werte) : Math.min(...werte);
  const l = a.optionen.filter((_, i) => werte[i] === ziel);
  return l.length === a.optionen.length ? [] : l.map((o) => o.id);
};
/** gemeinsamer Anfang zweier Texte */
const anfang = (x: string, y: string) => { let i = 0; while (i < x.length && x[i] === y[i]) i++; return i; };
/** Ähnlichkeit einer Option zu den anderen: Summe der gemeinsamen Anfänge (die Lösung als „Mitte“ der Ablenker) */
const naehe = (a: AufgabeS) => (t: string) => a.optionen.reduce((s, o) => s + (o.text === t ? 0 : anfang(o.text, t)), 0);
const endung = (t: string) => t.slice(-2).toLowerCase();

const STRATEGIEN: Strategie[] = [
  { name: "längste Option", waehle: (a) => extrem(a, laenge, true) },
  { name: "kürzeste Option", waehle: (a) => extrem(a, laenge, false) },
  { name: "Option mit den meisten Gemeinsamkeiten zu den anderen", waehle: (a) => extrem(a, naehe(a), true) },
  {
    name: "einzige Option mit ihrer Endung",
    waehle: (a) => { const l = a.optionen.filter((o) => a.optionen.filter((p) => endung(p.text) === endung(o.text)).length === 1); return l.length === 1 ? [l[0].id] : []; },
  },
];

export interface MusterBefund { regel: string; beispiel: string }

/** Musterprüfung einer Stufe: alle Aufgaben derselben Übung und Stufe */
export function musterBefunde(_id: string, stufe: number, aufgaben: readonly Aufgabe[]): MusterBefund[] {
  const out: MusterBefund[] = [];
  const alle = aufgaben.filter((a): a is AufgabeS => a.format === "S" && a.optionen.length >= 3);
  if (alle.length < 20) return out;
  for (const s of STRATEGIEN) {
    let treffer = 0;
    let raten = 0;
    for (const a of alle) {
      const n = a.optionen.length;
      raten += 1 / n;
      const wahl = s.waehle(a);
      if (!wahl.length) treffer += 1 / n;
      else if (wahl.includes(a.richtig)) treffer += 1 / wahl.length;
    }
    const quote = treffer / alle.length;
    const grenze = Math.min(0.6, (FAKTOR * raten) / alle.length);
    if (quote > grenze) out.push({ regel: `Stufe ${stufe}: Lösung an der Form der Optionen erratbar („${s.name}“)`, beispiel: `trifft ${Math.round(quote * 100)} %, Grenze ${Math.round(grenze * 100)} %` });
  }
  return out;
}
