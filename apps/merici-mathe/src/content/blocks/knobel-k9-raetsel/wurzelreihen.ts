// knobel-wurzel-summe: Ganz genau gleich lang. Stäbe der Länge √n auf Reihen verteilen, das Auge täuscht: fast gleich zählt nicht.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { kleinText, laenge, sorte, sorten, sortenText } from "@schule/luecken/src/content/knobel/art-wurzelreihen";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";

/** nur die Zahlen unter den Wurzeln; Aufteilungen, Tipps und Weg rechnet der Generator aus */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => e.split(".").map(Number));
/** 6 bis 8 Stäbe, alle gebraucht, dazu eine falsche Aufteilung mit weniger als 0,3 Unterschied */
const ALLE_STAEBE = liste(`2.6.6.7.8.18.28.63 2.5.6.6.18.20.32.45 2.5.6.6.8.18.20.45 2.2.3.6.12.24.27.54 2.3.8.12.18.24.24.27 2.3.5.5.12.27.32.50 2.3.5.5.12.18.27.32 2.3.6.6.12.18.27.32 2.3.6.6.8.18.27.48
  2.3.3.5.8.18.20.45 3.5.8.8.12.20.27.45 3.5.7.7.12.20.27.45 3.7.7.27.28.48 2.3.8.12.18.27.28.28 3.7.7.12.27.28.48 3.3.7.12.28.48.63 3.7.7.12.27.28 3.7.27.28.48.63 7.7.12.27.28.75
  2.2.3.5.12.20.27.45 2.3.5.5.8.18.27.48 2.3.5.5.8.12.18.27 3.5.5.8.12.18.27.50 2.3.7.7.8.12.18.27 3.7.7.8.12.18.27.50 3.8.12.12.18.27.50 2.12.12.32.48.50 3.3.8.12.18.48.50 2.3.12.12.27.32.50
  2.3.8.8.27.48.50 2.3.8.12.12.18.27.32 2.3.3.8.8.27.27.50 3.3.6.6.12.20.20.48 2.2.3.3.12.18.48.50 3.7.7.12.12.28.75 2.2.18.48.48.50 2.6.8.12.12.18.24.54 3.3.5.12.20.24.24.45 3.7.7.12.12.27.28
  8.12.12.18.48.50 2.2.3.12.24.24.27 2.3.3.6.6.8.12.18 3.3.12.12.28.28.48 3.5.5.8.8.12.27 2.2.3.3.18.27.27.50 2.2.3.6.6.8.12.27 3.7.12.12.27.28.63 3.3.6.6.7.7.12.48 2.3.3.8.8.18.54.54
  3.3.7.20.20.28.63 3.5.5.6.12.24.27.54 2.3.8.8.12.12.27.50 3.7.12.27.28.63 2.3.3.8.12.18.32.48 3.3.7.12.12.28.63 3.12.12.28.28.75 2.5.5.7.7.20.32.50 3.7.7.12.12.20.20.27 2.2.3.7.12.27.28.63
  2.3.3.12.32.48.50 2.2.5.20.28.28.45 2.3.6.6.8.12.18.27 3.3.8.8.12.18.18.48 3.12.12.27.28.28 2.8.12.12.18.32.48 5.7.7.20.24.24.45 6.6.7.7.27.27.28 3.7.7.12.12.27.28.28 3.8.18.27.48.50
  3.3.12.28.28.48 3.7.7.8.8.27.28.48 2.3.8.18.27.32.48 2.3.27.32.48.50 2.2.3.8.18.18.27.48 2.3.3.6.6.18.18.50 5.6.6.7.7.20.24.45 2.2.5.5.8.12.12.32 2.3.6.6.18.27.32.48 3.6.6.12.18.18.27
  3.5.5.12.27.28.28 3.7.7.27.28.28.48 3.3.7.27.27.28.63 2.6.6.8.18.28.28 3.6.6.12.18.18.24.27 3.3.7.7.27.27.28 2.3.3.27.27.32.50 5.5.6.6.7.24.28.63 6.6.8.18.20.20.50 2.3.3.8.8.12.48.50
  2.2.7.7.28.45.45`);
/** 9 Stäbe, einer bleibt übrig, dazu zwei Reihen mit weniger als 0,03 Unterschied */
const EINER_UEBRIG = liste(`3.3.5.5.7.7.20.28.63 3.3.5.5.7.7.12.20.63 3.3.5.7.7.20.20.28.45 3.5.5.7.7.12.12.27.28 2.5.5.7.7.8.18.20.45 2.5.7.7.8.18.20.20.28 2.2.5.5.7.18.20.28.63 2.5.7.7.8.18.18.20.45
  2.2.5.7.7.8.20.28.45 3.5.5.6.6.12.20.27.54 3.3.5.5.6.6.20.24.48 3.5.5.6.6.12.20.20.27 3.3.7.7.8.8.12.27.32 2.2.3.7.7.8.12.27.63 2.2.3.7.7.12.27.28.28 2.2.3.5.8.12.20.20.27
  2.3.5.5.8.12.18.27.45 2.5.5.8.12.12.18.20.45 2.3.5.8.8.12.20.27.45 3.3.5.5.6.6.20.27.48 2.6.6.7.7.8.18.24.28 2.6.6.7.7.8.18.28.32 2.6.6.7.7.18.24.28.32 2.2.6.6.7.8.24.28.63
  2.6.6.8.12.12.18.18.24 2.3.6.6.8.8.12.24.27 2.2.3.6.6.8.24.27.48 2.2.6.6.12.12.18.32.48 2.3.6.6.8.12.18.27.32 2.2.6.6.7.7.18.28.32 3.5.5.7.7.20.27.28.48 2.6.6.7.7.8.18.28.28
  3.6.7.7.12.24.27.54.63 3.3.5.5.7.20.28.28.63 2.3.6.6.8.18.24.27.48 2.2.3.6.8.12.24.27.54 2.3.6.6.8.12.18.18.27 5.7.7.8.8.20.28.32.45 5.5.6.7.7.20.24.54.63 2.3.3.6.6.8.12.12.18
  2.3.6.6.12.12.27.32.50 3.6.6.7.7.12.24.27.63 2.5.5.8.18.20.20.28.28 2.3.8.12.18.27.28.28.63 3.3.5.5.7.12.12.28.63 2.3.3.6.6.8.18.18.24 3.3.5.5.7.12.28.45.63 2.5.7.7.8.8.20.28.45
  3.3.6.6.8.12.18.18.24 2.2.5.7.8.20.20.28.63 2.6.6.7.7.8.18.28.54 3.6.6.7.7.12.27.28.54 3.6.6.8.8.18.24.27.48 3.5.7.7.12.20.27.28.45 2.3.6.6.12.18.27.32.50 5.5.6.6.7.20.28.63.80
  2.3.3.6.8.18.24.32.54 3.5.5.7.12.20.27.28.28 2.6.6.8.8.18.24.28.28 2.2.7.8.20.20.28.45.63 2.2.3.7.12.27.28.63.63 3.5.5.8.12.12.18.20.50 3.6.7.7.12.24.27.54.54 2.2.6.6.8.18.28.28.32
  2.3.3.7.7.28.28.32.50 2.2.3.3.6.12.18.24.54 3.6.7.7.12.24.27.28.54 5.6.6.12.12.20.20.24.45 2.3.7.8.12.18.27.28.28 2.2.6.6.8.12.12.18.24 3.3.5.6.6.12.20.20.45 2.2.3.6.6.12.24.27.48
  2.7.7.12.12.18.28.32.75 2.5.5.7.7.8.18.20.50 2.2.5.5.8.12.12.45.48 5.7.7.8.8.20.20.28.45 2.3.6.6.12.12.18.27.32 3.5.8.8.12.18.20.27.45 2.2.3.6.6.8.12.27.32 3.6.6.8.12.18.27.32.50
  5.5.6.6.20.24.27.27.48 3.5.5.6.6.12.20.27.80 5.5.7.8.8.20.20.28.63 3.5.6.6.12.20.27.45.54 2.5.5.7.7.8.18.28.80 2.2.3.6.6.8.27.32.48 2.6.6.7.8.8.18.28.63 2.7.7.8.18.20.20.28.45
  2.3.7.7.8.18.27.48.63 2.3.3.6.6.8.8.24.32`);
/** 11 Stäbe, vier Reihen, einer bleibt übrig */
const VIER_REIHEN = liste(`3.3.5.12.12.12.20.45.45.45.80 2.5.5.8.18.20.20.20.50.50.50 2.6.6.8.18.18.18.24.24.24.32 2.5.5.8.18.18.18.20.20.20.80 2.2.3.8.8.8.12.27.75.75.75 2.5.5.8.18.20.20.20.32.32.32
  3.7.7.12.27.27.27.28.28.28.48 2.3.3.8.12.12.12.18.50.50.50 2.3.8.8.12.27.27.27.32.32.32 2.3.8.12.18.18.18.27.27.27.32 2.2.3.8.8.8.27.32.48.48.48 2.3.3.12.12.12.18.32.32.32.48
  3.5.5.12.20.20.20.27.48.48.48 2.3.12.18.18.27.27.27.32.32.32 2.3.8.12.18.18.18.27.48.48.48 2.2.3.8.8.8.18.27.48.48.48 2.3.3.12.18.27.27.27.32.32.32 3.3.8.12.12.12.18.27.50.50.50
  2.3.8.12.12.18.18.18.48.48.48 2.3.8.8.18.18.18.27.48.48.48 2.3.3.8.18.18.18.27.48.48.48 2.2.3.12.18.27.27.27.32.32.32 2.2.7.8.8.8.28.32.63.63.63 2.2.3.8.8.8.12.27.48.48.48
  3.5.5.12.20.20.20.27.27.27.48 2.3.8.12.18.27.27.27.32.32.32 2.8.12.12.18.18.18.27.48.48.48 3.3.8.12.12.12.18.48.50.50.50 2.3.3.8.12.12.12.32.50.50.50 2.6.6.8.18.24.24.24.50.50.50
  5.6.6.20.24.24.24.45.45.45.54 3.7.7.12.27.27.27.28.28.28.63 3.3.5.5.12.12.12.20.20.20.45 2.2.7.8.8.8.28.28.63.63.63 6.6.7.7.24.24.24.28.28.28.63 5.5.6.20.20.20.24.24.54.54.54
  5.5.7.7.20.20.20.28.28.28.45 6.6.7.7.24.24.24.28.28.28.54 3.5.5.5.12.20.20.20.27.27.27 2.2.3.8.8.8.12.18.27.27.27 2.2.3.8.8.8.12.27.27.27.75 2.2.7.7.8.18.18.18.28.28.28
  2.3.3.8.12.18.18.18.27.27.27 2.2.2.3.3.8.8.8.12.12.12 5.5.6.6.20.20.20.24.24.24.54 2.3.3.8.12.12.12.18.18.18.48 2.3.8.8.12.18.18.18.27.27.27 2.2.6.8.8.8.24.24.54.54.54
  2.2.6.8.18.18.18.24.54.54.54 5.7.7.20.20.28.28.28.45.45.45 2.6.6.8.18.18.18.24.24.24.50 2.3.3.8.12.12.12.18.18.18.50 5.7.7.20.28.28.28.45.45.45.63 2.3.8.12.18.18.18.27.27.27.50
  2.2.7.7.8.8.8.28.63.63.63 3.3.6.12.12.12.24.27.54.54.54 2.2.7.7.8.8.8.28.28.28.63 3.3.5.12.20.27.27.27.45.45.45 3.6.6.12.12.24.24.24.27.27.27 2.6.8.18.18.18.24.32.54.54.54
  2.2.6.6.8.18.18.18.24.24.24 5.5.6.6.20.24.24.24.45.45.45 2.2.7.8.8.8.28.50.63.63.63 3.3.3.7.7.12.12.12.28.28.28 3.3.6.12.12.12.24.24.54.54.54 3.3.5.5.12.12.12.20.20.20.80
  2.2.3.3.8.8.8.12.12.12.18 2.5.8.18.18.18.20.20.45.45.45 2.3.3.12.12.12.18.27.32.32.32 3.3.5.12.12.12.20.27.45.45.45 2.2.5.5.8.8.8.20.20.20.50 2.2.5.8.8.8.45.50.80.80.80
  2.2.5.8.8.8.20.45.45.45.80 2.2.5.8.8.8.20.32.45.45.45 2.2.3.3.8.8.8.12.12.12.50 2.2.6.6.8.8.8.18.24.24.24 2.2.6.8.8.8.24.32.54.54.54 3.3.7.12.12.12.28.28.63.63.63
  3.3.5.5.12.12.12.20.45.45.45 5.5.6.20.20.20.24.45.54.54.54 3.5.5.12.20.20.20.27.27.27.45 2.6.6.8.18.18.18.24.24.24.54 3.5.12.20.20.27.27.27.45.45.45 2.2.5.5.8.8.8.18.20.20.20
  2.3.8.12.12.18.18.18.27.27.27 3.8.8.12.12.27.27.27.32.32.32 2.3.12.18.27.27.27.32.32.32.48 2.3.3.12.12.12.18.32.32.32.75 2.7.7.7.8.18.18.18.28.28.28 2.2.2.8.8.8.12.27.75.75.75`);

/** Nummern der Stäbe je Reihe, Nummer des übrigen Stabs */
type Loesung = { reihen: number[][]; rest: number | null };
/** alle Aufteilungen in gleich lange Reihen; gleiche Stäbe zählen als einer */
function loesungen(staebe: readonly number[], anzahl: number, uebrig: boolean): Loesung[] {
  const out = new Map<string, Loesung>(), gibt = staebe.map(sorte);
  const ohne: (number | null)[] = uebrig ? staebe.flatMap((n, i) => (staebe.indexOf(n) === i ? [i] : [])) : [null];
  for (const rest of ohne) {
    const summe = new Map<number, number>();
    gibt.forEach((s, i) => { if (i !== rest) summe.set(s.kern, (summe.get(s.kern) ?? 0) + s.mal); });
    if ([...summe.values()].some((v) => v % anzahl)) continue;
    const folge = staebe.map((_, i) => i).filter((i) => i !== rest).sort((a, b) => staebe[b] - staebe[a]), reihen: number[][] = Array.from({ length: anzahl }, () => []), frei = reihen.map(() => new Map([...summe].map(([k, v]) => [k, v / anzahl])));
    const lege = (i: number) => {
      if (i === folge.length) { const text = `${rest === null ? "" : staebe[rest]}|${reihen.map((r) => r.map((k) => staebe[k]).join(".")).sort().join("|")}`; if (!out.has(text)) out.set(text, { reihen: reihen.map((r) => [...r]), rest }); return; }
      const k = folge[i], { mal, kern } = gibt[k], gesehen = new Set<string>();
      for (let r = 0; r < anzahl; r++) {
        const da = frei[r].get(kern)!, bild = reihen[r].map((q) => staebe[q]).join(".");
        if (da < mal || gesehen.has(bild)) continue;
        gesehen.add(bild); frei[r].set(kern, da - mal); reihen[r].push(k); lege(i + 1); reihen[r].pop(); frei[r].set(kern, da);
      }
    };
    lege(0);
  }
  return [...out.values()];
}
/** kleinster Unterschied zweier Reihen, die nicht gleich lang sind */
function fastGleich(staebe: readonly number[], uebrig: boolean): number {
  let beste = 99;
  for (let raus = uebrig ? 0 : -1; raus < (uebrig ? staebe.length : 0); raus++) {
    const w = staebe.filter((_, i) => i !== raus).map(Math.sqrt);
    for (let m = 0; m < 1 << (w.length - 1); m++) { const um = Math.abs(w.reduce((s, x, i) => s + (i && (m >> (i - 1)) & 1 ? -x : x), 0)); if (um > 1e-9 && um < beste) beste = um; }
  }
  return beste;
}
/** zwei Stäbe einer Sorte, möglichst beide zerlegbar: „√8 ist 2√2 und √18 ist 3√2“ */
function vergleich(staebe: readonly number[]): { a: number; b: number; satz: string } {
  const einmal = [...new Set(staebe)].sort((x, y) => x - y), paare = einmal.flatMap((a, i) => einmal.slice(i + 1).filter((b) => sorte(b).kern === sorte(a).kern).map((b) => [a, b]));
  const [a, b] = paare.find(([x]) => sorte(x).mal > 1) ?? paare[0], teil = (n: number) => `√${n} ist ${sorte(n).mal}√${sorte(n).kern}`;
  return { a, b, satz: sorte(a).mal > 1 ? `${teil(a)} und ${teil(b)}.` : `√${b} ist genau ${sorte(b).mal}-mal so lang wie √${a}.` };
}

function erzeuge(level: Level, rng: Rng): Draft {
  const staebe = pick(rng, level === 1 ? ALLE_STAEBE : level === 2 ? EINER_UEBRIG : VIER_REIHEN), anzahl = level === 3 ? 4 : 2, uebrig = level > 1;
  const alle = loesungen(staebe, anzahl, uebrig), wahl = pick(rng, alle), eigen = { ...wahl, reihen: shuffle(rng, wahl.reihen) }, werte = (l: Loesung) => l.reihen.map((r) => r.map((k) => staebe[k]).sort((a, b) => a - b)), eine = sortenText(sorten(werte(eigen)[0]));
  const stand = (l: Loesung) => ({ art: "wurzelreihen" as const, faecher: l.reihen }), schau = vergleich(staebe), rest = eigen.rest === null ? 0 : staebe[eigen.rest];
  const ungerade = sorten(staebe).find(([, mal]) => mal % 2), zerlegbar = [...new Set(staebe)].filter((n) => sorte(n).mal > 1).map((n) => `√${n} = ${sortenText(sorten([n]))}`);
  const drei = uebrig ? tippDrei(alle, eigen, stand, (l) => `√${staebe[l.rest!]} bleibt übrig.`, (l) => `Bei einer Lösung bleibt √${staebe[l.rest!]} übrig.`) : { tipp: `Jede Reihe ist genau ${eine} lang.`, mehr: {} };
  return knobelAufgabe({
    frage: level === 1 ? "Lege alle Stäbe in zwei Reihen. Beide sollen genau gleich lang sein, fast gleich zählt nicht." : level === 2 ? "Lege zwei Reihen, die genau gleich lang sind. Ein Stab bleibt übrig, fast gleich zählt nicht." : "Lege vier Reihen, die genau gleich lang sind. Ein Stab bleibt übrig.",
    brett: { art: "wurzelreihen", staebe, reihen: anzahl, uebrig: uebrig ? 1 : 0, platz: Math.ceil(Math.max(...alle.map((l) => laenge(werte(l)[0]))) * 12.6) / 10 },
    regeln: [{ r: "wurzelreihen.gleich" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 3.4 },
    tipps: [`Welche Stäbe kannst du genau vergleichen, ohne zu messen? Schau dir √${schau.a} und √${schau.b} an.`, `${schau.satz} Zerlege alle Stäbe so und verteile jede Sorte für sich.`, drei.tipp], ...drei.mehr,
    weg: [
      { titel: "Stäbe zerlegen", text: "Zieh teilweise die Wurzel", rechnung: zerlegbar },
      { titel: "Jede Sorte für sich", text: "Verschiedene Sorten lassen sich nicht gegeneinander tauschen. Darum muss jede Sorte für sich aufgehen." },
      ...(level === 2 ? [{ titel: "Der übrige Stab", text: ungerade ? `Alle Stäbe der Sorte √${ungerade[0]} sind zusammen ${ungerade[1]}√${ungerade[0]}. ${ungerade[1]} ist ungerade, also bleibt ein Stab dieser Sorte übrig.` : `Von jeder Sorte gibt es eine gerade Zahl von Stücken. Übrig bleiben kann also nur ein Stab aus einer geraden Zahl von Stücken, zum Beispiel √${rest}.` }] : []),
      ...(level === 3 ? [{ titel: "Der übrige Stab", text: `${alle.every((l) => staebe[l.rest!] === rest) ? "Nur ohne" : "Ohne"} √${rest} lässt sich die Zahl der Stücke bei jeder Sorte durch 4 teilen.` }] : []),
      { titel: "Eine Reihe", text: uebrig ? `Bleibt √${rest} übrig, braucht jede Reihe dasselbe` : "Jede Reihe braucht dasselbe", rechnung: [eine] },
      { titel: "Verteilen", text: "Eine Lösung, Reihe für Reihe", rechnung: werte(eigen).map((r) => r.map((n) => `√${n}`).join(" + ")) },
    ],
    ueberraschung: level === 1 ? `In beiden Reihen stecken genau dieselben Stücke: ${eine}.` : level === 2 ? `Es gibt auch zwei Reihen, die nur um ${kleinText(fastGleich(staebe, true))} verschieden sind. Mit bloßem Auge sieht das genauso gleich aus.` : `Aus den vier Reihen wird ein Quadrat mit der Seite ${eine}. Mit einem Lineal könntest du das nie genau prüfen, mit den Wurzeln schon.`,
  });
}
export const wurzelreihen = raetselBlock("knobel-wurzel-summe", erzeuge);
