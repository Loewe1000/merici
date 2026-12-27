// knobel-gl-loesungen: Wer steht auf? Termkarten auf zwei Seiten verteilen, sodass genau die richtigen Kinder aufstehen.
import { linear, linearText, seitenSumme, type SeitenBrett, type SeitenStand } from "@schule/luecken/src/content/knobel/art-seiten";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { merke, reihe } from "../knobel-k5-raetsel/suche";
import { formel, termAufgabe } from "./rechenkarten";

/** „Zahl des Kindes: Karten“ bzw. in Stufe 2 und 3 nur die Karten */
const LISTEN = [`-2: 4x x-5 x+3 2x x+2 x-4 | 5: x x+7 2x-3 6 2x-5 x-2 | 2: 3x 3x-4 x+4 1 2 2x+7 | 5: 3x 8 x-1 2x+3 x-2 3x+6 | 5: x 2x+7 x-5 8 3x 5
  | 3: 3x-3 2x-5 3x-4 8 7 x | 4: 3x-1 2 7 3x x+7 3x-5 | -1: 7 1 4x 2x+3 2x+7 2x+2 | -3: x 1 2x+3 2x+4 x-4 4x | -3: 9 x-3 2x+2 7 3x-5 2x
  | -2: x-2 x+6 x-3 3 4x 3x | -2: 2x 2x+5 2x-5 2x+6 7 x-1 | -3: 3x+2 2x+6 x x+7 x-5 2x | 4: x-4 2x+7 x 6 4 x-3 | 3: 5 x+4 2x+4 4x 6 3x+7
  | 2: 2x+7 x-3 x 1 4 2x+3 | -2: 2x+5 2x 3x-3 x+4 x-2 x-4 | -4: x+7 3x+7 2x+2 2x x+5 7 | -4: 2x 2 x+7 4x 9 2x-4 | -3: 6 x-3 x 2x+3 2x+7 3x-4
  | 3: x-1 x+6 4 3x 1 2x-3 | 5: x+7 x+1 x-1 2x+5 7 4x | 4: 3 2x+4 3x+2 2x 3x-2 1 | -4: x-1 4 6 x+7 x 2x | 2: x+2 3x 2x-2 2x-5 x+7 x+4
  | -1: x x+5 2 2x+6 3x+5 7 | -1: 9 3x 3x+2 3x+3 3 x+5 | -1: 2x 5 x+2 3x-5 2x-3 3 | 2: 3x 3x-2 8 x+1 9 2x-2 | 3: x-3 2x+3 1 2x-1 x+5 x`, `x-2 2x x-4 x-3 x 3x-5 3 3x+1 | 2x+6 3x-2 x+6 2x 5 3x+7 x-2 2x+2 | 4x 5 3x-1 4 2x 2x-2 2x-5 x+3 | 3x 2x+4 x+4 3 x x-3 3x-1 x-5
  | 3 8-x 2x-1 3x-3 x-4 x+1 4x 2x+6 | 2-x 2 2x-4 2x+7 3x 3x-3 3x-4 6 | 3 3x-1 2x x-4 2 2x+3 2x-2 2x+5 | 3x x-5 6-x 3 2 4x x+4 2x+2
  | 1 x+3 2x+4 2x-2 4x 2x-1 7 3x+4 | 4 4x 3-x 3x+3 2x+1 2x+2 2x 2x-5 | 6 2x+3 x+7 1 x-2 3x-3 4x x | 2x+6 3x-2 2x-3 3x-4 x 5 9 x+3
  | 2x-3 2x+4 4 4x 3 2x x+7 5-x | 3x+5 x+2 2x+7 3x x-3 3x-4 x 5 | 8 2x 2x-2 x+1 x-4 2x+1 2x+2 4x | 2x+4 2x-5 x 2-x x-3 6 3x+5 7
  | 8-x 2x 2x-2 2x-4 2x+1 x+4 3x-4 3x-5 | 7 x+3 3x+1 5-x 2x+4 2x-4 3x 4x | 2x+2 2x-5 3x 3 5 3x+3 x 8-x | 2x+2 2x+4 x-5 3x-1 2x 3 x+4 x+1
  | 3x-4 2x+4 3x-3 3x 6-x x+7 2x-1 x-1 | x+7 2x+1 x-2 x+4 x 2x 2x+3 5 | 3x+4 x+2 9 x+5 2x 4 2-x 2x-4 | 3x+4 3x+1 2x-1 x 2x-3 2x+1 x+4 4
  | x-3 4x 5 7-x x+7 x 2x-5 7 | 3x-4 3x x-3 2x+4 6-x x+1 3x+7 2x+5 | x-2 4x 2x-3 6 3x-5 x-4 2 3x | 2x+3 4x x-4 2x+2 x+3 2x-5 2-x x+1
  | 3x-3 3x-1 2x-1 x 7 x-5 5 4x | x-2 5 2x-2 2x 3 3x+7 3x+3 x`, `2x 3x-2 3x 3 x-4 x-1 3x+4 3x-4 | 3 4x 6 3x+7 3x+6 x+3 x-2 2x+7 | 5 3x-4 7-x 2x+2 2x+7 1 3x 3x-2 | x 8 7 x+1 x+2 3x-3 3x+3 3x+6
  | x-3 x+5 3x+7 3x-2 5 3 3x 8-x | x+2 4 2x 3x-4 x-4 6-x 4x 7 | x+7 3x-2 x-5 2x-2 4 7-x 4x 1 | x+3 2x-3 7 3x 2x-4 8 2x 2x-2 | 2x 3x-4 3 4x x+2 6 3x+6 3x+7
  | x x+1 3x-5 4 8-x 3x+3 1 3x | 3x+1 6-x x x+7 2x+4 2x-4 x+3 3x-5 | 3x 2x+7 x+2 4 9 9-x x-4 2x+5 | 8 2x-3 x+2 2x+4 x+7 8-x 2x 3x-5
  | 2x-5 3x-3 4x 3x 3-x 6 2x+4 3x+2 | x-1 3-x x+6 8 3x+2 3x-3 x 4x | 3x+2 3 3x+1 x-5 3x+6 x+4 2x-5 3x | 2x-1 3x+7 2x+3 9 5 x+7 3x 3x+1
  | 5 x+6 4x 3x+7 8-x 3x 2x+3 2x+4 | 2x+3 9-x x+6 3x+1 3x 2x+5 4x 5 | 2x+4 x+4 6 5 3x-2 2x-3 2x+6 4x | x-4 4x 6-x 8 5 x-2 x 2x+5
  | 3x-5 x-3 3x+1 2 7 2x+2 4x 3x | 7-x 7 2x+1 x+4 3x-2 x-4 2x-4 4x | 7-x x-3 3x 3x+6 x+6 x+5 5 2x+5 | x-3 2x 2x+3 4x 2x+2 9 x+4 2x+6
  | 9-x 2x+3 3x+3 5 2x+2 4x 3x-4 3x-1 | 2x 4x x+1 x-5 3x+7 x-2 2x-3 2 | x+2 x-3 4x 9 2x+6 1 3x 3x+6 | 2x+4 3 2x-3 2x-1 3x-2 8 x+3 4x
  | 2x-1 3x-5 3x-3 2x 3x-4 4 6 8-x`].map((l) => l.split("|").map((s) => s.trim()));
/** Karte im Satz, auch einzelne Zahlen als Formel */
const als = (karte: string): string => (/^\d+$/.test(karte) ? `$${karte}$` : formel(karte));
const term = (kurz: string): string => kurz.replace("+", " + ").replace("-", " − ");

/** alle Lösungen als Fächer; Karte 0 liegt immer vorn links (Seiten vertauschen zählt nicht als neue Lösung) */
const loesungen = merke((text: string, kind: number | null, gleichungen: number): number[][][] => {
  const w = text.split(" ").map((k) => linear(term(k))), n = w.length, aus: number[][][] = [];
  const summe = (f: readonly number[]) => f.reduce((s, k) => [s[0] + w[k][0], s[1] + w[k][1]], [0, 0]);
  /** Teilungen dieser Karten in zwei Seiten, die erste Karte links */
  const teilungen = (karten: readonly number[]) => Array.from({ length: Math.max(0, 2 ** (karten.length - 1) - 1) }, (_, m) => [[karten[0], ...karten.slice(1).filter((_, i) => m & (1 << i))], karten.slice(1).filter((_, i) => !(m & (1 << i)))]).filter(([, r]) => r.length > 0);
  if (gleichungen === 1) {
    for (const [l, r] of teilungen(w.map((_, i) => i))) { const [a, b] = summe(l), [c, d] = summe(r); if (kind === null ? a === c && b === d : a !== c && (a - c) * kind === d - b) aus.push([l, r]); }
    return aus;
  }
  for (let m = 1; m < 2 ** n - 1; m++) {
    const oben = w.flatMap((_, i) => (m & (1 << i) ? [i] : [])), unten = w.flatMap((_, i) => (m & (1 << i) ? [] : [i])), so = summe(oben), su = summe(unten);
    if (oben.length < 2 || unten.length < 2 || so[0] % 2 || so[1] % 2 || su[0] % 2) continue;
    const gutO = teilungen(oben).filter(([l]) => { const [a, b] = summe(l); return 2 * a === so[0] && 2 * b === so[1]; });
    if (!gutO.length) continue;
    const gutU = teilungen(unten).filter(([l]) => { const [a, b] = summe(l); return 2 * a === su[0] && 2 * b !== su[1]; });
    for (const o of gutO) for (const u of gutU) aus.push([...o, ...u]);
  }
  return aus;
});

function erzeuge(level: Level, rng: Rng): Draft {
  const roh = pick(rng, LISTEN[level - 1]), text = level === 1 ? roh.split(":")[1].trim() : roh, kind = level === 1 ? Number(roh.split(":")[0]) : null, karten = text.split(" ").map(term), alle = loesungen(text, kind, level === 3 ? 2 : 1), muster = alle[0], einer = alle.length === 1;
  const brett: SeitenBrett = { art: "seiten", karten, gleichungen: level === 3 ? 2 : 1, von: -5, bis: 5 }, stand = (faecher: number[][]): SeitenStand => ({ art: "seiten", faecher }), nenne = (f: readonly number[]) => reihe(f.map((k) => `„${als(karten[k])}“`)), lin = (f: readonly number[]) => linearText(...seitenSumme(karten, f)), plus = (f: readonly number[]) => f.map((k) => karten[k]).join(" + ");
  // Stufe 1: zwei Karten, die in jeder Lösung auf derselben Seite liegen
  const paare = karten.flatMap((_, i) => karten.slice(i + 1).map((_, j) => [i, i + 1 + j])), fest = paare.find(([i, j]) => alle.every((l) => l.some((f) => f.includes(i) && f.includes(j))));
  const verrat = (l: number[][]): string => {
    if (level === 2) return `Auf jeder Seite liegt zusammen ${formel(lin(l[0]))}.`;
    if (level === 1) { const [i, j] = fest ?? l.find((f) => f.length > 1)!; return `${fest ? "Die Karten" : "Bei einer Lösung liegen die Karten"} „${als(karten[i])}“ und „${als(karten[j])}“ ${fest ? "liegen " : ""}auf derselben Seite.`; }
    const unten = l[2].length + l[3].length < l[0].length + l[1].length;
    return `${einer ? (unten ? "Unten liegen" : "Oben liegen") : `Bei einer Lösung liegen ${unten ? "unten" : "oben"}`} nur ${nenne([...(unten ? [...l[2], ...l[3]] : [...l[0], ...l[1]])].sort((p, q) => p - q))}.`;
  };
  const tipps3 = [...new Map(alle.map((l) => [verrat(l), l])).values()].slice(0, 12), werte = kind === null ? [] : karten.map((k) => { const [a, b] = linear(k); return a * kind + b; }), ganz = werte.reduce((a, b) => a + b, 0);
  return termAufgabe({
    frage: level === 1 ? `Lege alle Karten auf die zwei Seiten. Aufstehen soll nur das Kind mit der ${fmt(kind!)}.` : level === 2 ? "Lege alle Karten auf die zwei Seiten, sodass alle Kinder aufstehen." : "Verteile alle Karten auf zwei Gleichungen. Oben sollen alle Kinder aufstehen, unten soll die Gleichung für keine Zahl stimmen.",
    regelzeile: level === 3 ? "Ein Kind steht auf, wenn mit seiner Zahl für x beide Seiten gleich viel ergeben." : "Jedes Kind setzt seine Zahl für x ein und rechnet jede Seite zusammen. Es steht auf, wenn beide Seiten gleich viel ergeben.",
    brett, regeln: level === 3 ? [{ r: "seiten.steht", gleichung: 0, soll: "alle" }, { r: "seiten.steht", gleichung: 1, soll: "keins" }] : [{ r: "seiten.steht", gleichung: 0, ...(level === 1 ? { soll: "nur", kind: kind! } : { soll: "alle" }) }],
    loesung: stand(muster), formeln: true, ablauf: { dauer: level === 3 ? 2.2 : 1.7 },
    tipps: [
      ["Unter den Kindern steht, welche Seite größer ist. Wo wechselt das Zeichen?", "Wann steht unter allen Kindern dasselbe Zeichen? Achte auf die x links und rechts.", "Wann ist es egal, welche Zahl man für x einsetzt?"][level - 1],
      level === 1 ? `Setze ${fmt(kind!)} für x in jede Karte ein. Dann hat jede Karte einen festen Wert, und beide Seiten brauchen gleich viel.` : level === 2 ? "Links und rechts müssen gleich viele x liegen. Auch die Zahlen ohne x müssen auf beiden Seiten gleich viel ergeben." : "In beiden Gleichungen müssen links und rechts gleich viele x liegen. Nur oben stimmen auch die Zahlen ohne x überein.",
      verrat(muster),
    ],
    ...(tipps3.length > 1 ? { tippJeLoesung: tipps3.map((l) => ({ loesung: stand(l), tipp: verrat(l) })) } : {}),
    weg: level === 1 ? [
      { titel: "Einsetzen", text: `Für x = ${fmt(kind!)} hat jede Karte einen festen Wert:`, rechnung: karten.map((k, i) => `${k} → ${fmt(werte[i])}`) },
      { titel: "Die Hälfte", text: `Zusammen sind das ${fmt(ganz)}. Jede Seite braucht die Hälfte, also ${fmt(ganz / 2)}.` },
      { titel: "Verteilen", text: `Zum Beispiel ${muster[0].length > 1 ? "liegen" : "liegt"} links ${nenne(muster[0])} und rechts ${nenne(muster[1])}.` },
    ] : level === 2 ? [
      { titel: "Alles zusammen", text: `Alle Karten zusammen ergeben ${formel(lin(muster.flat()))}. Jede Seite braucht die Hälfte, also ${formel(lin(muster[0]))}.` },
      { titel: "Verteilen", text: `Zum Beispiel ${muster[0].length > 1 ? "liegen" : "liegt"} links ${nenne(muster[0])} und rechts ${nenne(muster[1])}.` },
      { titel: "Prüfen", text: "Beide Seiten zusammengefasst:", rechnung: [`${plus(muster[0])} = ${lin(muster[0])}`, `${plus(muster[1])} = ${lin(muster[1])}`] },
    ] : [
      { titel: "Gleich viele x", text: "Links und rechts müssen oben und unten gleich viele x liegen. Oben sind auch die Zahlen ohne x gleich, unten nicht." },
      { titel: "Oben", text: `Beide Seiten ergeben ${formel(lin(muster[0]))}:`, rechnung: [`${plus(muster[0])} = ${plus(muster[1])}`] },
      { titel: "Unten", text: "Das kann für keine Zahl stimmen:", rechnung: [`${plus(muster[2])} = ${plus(muster[3])}`, ...(muster[2].length + muster[3].length > 2 ? [`${lin(muster[2])} = ${lin(muster[3])}`] : [])] },
    ],
    ueberraschung: level === 1 ? `Auch von allen Brüchen und Kommazahlen passt keine einzige außer ${fmt(kind!)}.` : level === 2 ? `Zusammengefasst steht links und rechts ${formel(lin(muster[0]))}. Darum passt jede Zahl, auch 1000.` : "Unten sind die zwei Seiten bei jedem Kind gleich weit auseinander. Darum hilft keine Zahl.",
    ...(level === 3 ? { ueberraschungen: [{ text: "Unten sind die zwei Seiten bei jedem Kind um {1} auseinander. Darum hilft keine Zahl.", werte: [{ m: "seiten.abstand", gleichung: 1 }] }] } : {}),
  });
}
export const werStehtAuf = raetselBlock("knobel-gl-loesungen", erzeuge);
