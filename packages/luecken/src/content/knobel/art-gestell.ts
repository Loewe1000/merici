// Gestell aus Stäben: Jedes Feld ist ein Viereck aus vier Stäben, Antippen setzt eine Querstrebe. Eine Strebe koppelt ihre ganze Reihe mit ihrer
// ganzen Spalte. Starr ist das Gestell genau dann, wenn darüber alle Reihen und Spalten zusammenhängen.
import { knobelArt } from "./arten";
import { feldText, kleineZahlen } from "./deckung";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Brett, Zelle } from "./typen";

export interface GestellBrett {
  art: "gestell";
  spalten: number;
  zeilen: number;
  /** hier passt keine Strebe */
  fenster: Zelle[];
  /** Streben mit Schloss */
  fest?: Zelle[];
  /** bewegliche Streben am Anfang; „Leeren“ führt hierher zurück */
  start?: Zelle[];
  /** nach „Prüfen“ bricht reihum jede Strebe einmal */
  bruch?: true;
}
/** je Feld 1 = Strebe */
export interface GestellStand { art: "gestell"; streben: number[] }
declare module "./typen" { interface BrettArten { gestell: GestellBrett } interface StandArten { gestell: GestellStand } }

const drin = (liste: readonly Zelle[] | undefined, x: number, y: number): boolean => !!liste?.some((z) => z[0] === x && z[1] === y);
export const istFenster = (b: GestellBrett, i: number): boolean => drin(b.fenster, i % b.spalten, Math.floor(i / b.spalten));
export const istStrebeFest = (b: GestellBrett, i: number): boolean => drin(b.fest, i % b.spalten, Math.floor(i / b.spalten));
export const warStrebe = (b: GestellBrett, i: number): boolean => drin(b.start, i % b.spalten, Math.floor(i / b.spalten));

/** lose Teile: zu welchem Teil gehört jede Zeile und jede Spalte (Nummern ab 0, 0 = größtes Teil)? */
export function loseTeile(b: GestellBrett, streben: readonly number[]): { zeilen: number[]; spalten: number[]; anzahl: number } {
  const n = b.zeilen + b.spalten, wer = Array.from({ length: n }, (_, i) => i), wurzel = (i: number): number => (wer[i] === i ? i : (wer[i] = wurzel(wer[i])));
  streben.forEach((s, i) => { if (s) wer[wurzel(Math.floor(i / b.spalten))] = wurzel(b.zeilen + (i % b.spalten)); });
  const zu = wer.map((_, i) => wurzel(i)), arten = [...new Set(zu)].sort((p, q) => zu.filter((z) => z === q).length - zu.filter((z) => z === p).length), nr = zu.map((z) => arten.indexOf(z));
  return { zeilen: nr.slice(0, b.zeilen), spalten: nr.slice(b.zeilen), anzahl: arten.length };
}
/** erste Strebe (Nummer des Feldes), ohne die das Gestell wackelt; -1 = keine */
export const schwacheStrebe = (b: GestellBrett, streben: readonly number[]): number => streben.findIndex((s, i) => s === 1 && loseTeile(b, streben.map((q, j) => (j === i ? 0 : q))).anzahl > 1);
const von = (v: Versuch): [GestellBrett, GestellStand] => [v.brett as Brett as GestellBrett, v.stand as GestellStand];

knobelArt("gestell", {
  leer: (b) => ({ art: "gestell", streben: Array.from({ length: b.spalten * b.zeilen }, (_, i) => (istStrebeFest(b, i) || warStrebe(b, i) ? 1 : 0)) }),
  istStand: (w) => kleineZahlen(w.streben, 1),
  passt: (b, s) => s.streben.length === b.spalten * b.zeilen && s.streben.every((q, i) => (q ? !istFenster(b, i) : !istStrebeFest(b, i))),
  fehlt: (_, s) => (s.streben.some(Boolean) ? null : "Setz zuerst eine Strebe."),
  brettText: (b) => `Gestell aus Stäben (F = Fenster, x = Strebe${b.fest ? " mit Schloss" : ""}, . = frei), Reihen von oben: ${feldText(Array.from({ length: b.spalten * b.zeilen }, () => 0), b.spalten, (_, i) => (istFenster(b, i) ? "F" : istStrebeFest(b, i) || warStrebe(b, i) ? "x" : "."))}.`,
  standText: (b, s) => feldText(s.streben, b.spalten, (q, i) => (q ? "x" : istFenster(b, i) ? "F" : ".")),
  // eine bewegliche Strebe an eine andere Stelle
  nachbarn: (b, l) => l.streben.flatMap((s, i) => (!s || istStrebeFest(b, i) ? [] : l.streben.flatMap((q, j) => (q || istFenster(b, j) ? [] : [{ ...l, streben: l.streben.map((r, k) => (k === i ? 0 : k === j ? 1 : r)) }])))),
  teile: (s) => s.streben.map((q, i) => `${i}:${q}`),
});
/** Zahl der Streben. Daten: neu: true = ohne die mit Schloss */
knobelMessung("gestell.streben", (v, d) => { const [b, s] = von(v); return s.streben.filter((q, i) => q && !(d.neu && istStrebeFest(b, i))).length; });
/** Streben auf Feldern, die am Anfang frei waren */
knobelMessung("gestell.versetzt", (v) => { const [b, s] = von(v); return s.streben.filter((q, i) => q && !warStrebe(b, i)).length; });
/** Daten: anzahl, neu: true = ohne die mit Schloss */
knobelRegel("gestell.anzahl", (v, d) => {
  const [b, s] = von(v), n = s.streben.filter((q, i) => q && !(d.neu && istStrebeFest(b, i))).length;
  const ist = n === 0 ? `gibt noch keine ${d.neu ? "neuen " : ""}Streben` : n === 1 ? `ist 1 ${d.neu ? "neue " : ""}Strebe` : `sind ${n} ${d.neu ? "neue " : ""}Streben`;
  return n === d.anzahl ? null : `Es ${ist}. Gesucht sind ${d.anzahl}.`;
});
/** Daten: hoechstens */
knobelRegel("gestell.versetzt", (v, d) => { const [b, s] = von(v), n = s.streben.filter((q, i) => q && !warStrebe(b, i)).length; return n <= Number(d.hoechstens) ? null : `Du hast ${n} Streben versetzt. Erlaubt sind ${d.hoechstens}.`; });
knobelRegel("gestell.starr", (v) => { const [b, s] = von(v); return loseTeile(b, s.streben).anzahl === 1 ? null : b.bruch ? "Das Gestell wackelt schon ohne Bruch." : "Das Gestell wackelt noch."; });
knobelRegel("gestell.sicher", (v) => { const [b, s] = von(v), i = schwacheStrebe(b, s.streben); return i < 0 ? null : { text: "Bricht die rote Strebe, wackelt das Gestell.", stellen: [[i % b.spalten, Math.floor(i / b.spalten)]] }; });
