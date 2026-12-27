// knobel-kreis-pizza: Pizza in Wellen. Ein Schnitt aus Halbkreisen läuft abwechselnd oben und unten herum; ein Bogen über d Feldern zählt d².
// Oliven liegen zufällig, aber so, dass die naheliegenden Schnitte (genau durch die Mitte, bei drei Stücken einfach bei den Dritteln) gesperrt sind.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { anteilWort, boegen, darueber, lage, type WellenBrett } from "@schule/luecken/src/content/knobel/art-wellen";
import type { Level, Rng } from "../../types";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { type Draft, pick, raetselBlock, retry, sample } from "../util-knobel5";

type Schnitt = readonly number[];
const merke = <T>(f: (k: string) => T) => { const da = new Map<string, T>(); return (k: string) => { if (!da.has(k)) da.set(k, f(k)); return da.get(k)!; }; };
/** alle Schnitte über n Feldern mit z/m der Pizza darüber; Schlüssel „12 5/8“ */
const schnitte = merke((k: string): Schnitt[] => {
  const [n, z, m] = k.split(/[ /]/).map(Number), out: Schnitt[] = [];
  for (let b = 1; b < 2 ** (n - 1); b++) { const l = Array.from({ length: n - 1 }, (_, i) => i + 1).filter((i) => b & (1 << (i - 1))); if (darueber(n, l) * m === 2 * n * n * z) out.push(l); }
  return out;
});
/** Paare für drei gleiche Stücke, die sich nur am Rand treffen */
const paare = merke((n: string): [Schnitt, Schnitt][] => schnitte(`${n} 1/3`).flatMap((a) => schnitte(`${n} 2/3`).filter((b) => !a.some((m) => b.includes(m)) && lage(Number(n), a, b) === "ja").map((b): [Schnitt, Schnitt] => [a, b])));

/** Felder, Anteil, so viele Oliven */
const HALB: [number, number][] = [[8, 2], [10, 3], [10, 4], [12, 4], [12, 5]];
const ANTEIL: [string, number][] = [["10 3/5", 3], ["10 2/5", 3], ["12 5/12", 5], ["12 7/12", 4], ["12 3/8", 4], ["12 5/8", 2], ["12 1/3", 2], ["12 2/3", 2]];
const quadrate = (l: readonly { von: number; bis: number }[]) => l.map((b) => `${b.bis - b.von}²`).join(" + "), summe = (l: readonly { von: number; bis: number }[]) => l.reduce((s, b) => s + (b.bis - b.von) ** 2, 0);
const REGEL = "Jeder Schnitt geht in Halbkreisen abwechselnd oben und unten herum";

function erzeuge(level: Level, rng: Rng): Draft {
  const innen = (n: number) => Array.from({ length: n - 1 }, (_, i) => i + 1), stand = (n: number, a: Schnitt, b: Schnitt = []) => ({ art: "wellen" as const, marken: Array.from({ length: n + 1 }, (_, i) => (a.includes(i) ? 1 : b.includes(i) ? 2 : 0)) }), mitte = (l: Schnitt) => l[Math.floor(l.length / 2)];
  if (level === 3) {
    const [n, oliven, alle] = retry(() => {
      const f = pick(rng, [9, 12, 12, 12]), o = sample(rng, innen(f), f === 9 ? 2 : pick(rng, [3, 4])).sort((x, y) => x - y), da = paare(String(f)).filter((p) => !p.flat().some((m) => o.includes(m)));
      return da.length >= 1 && da.length <= 4 && da.every((p) => p.flat().length > 2) ? [f, o, da] as const : null;
    }), l = pick(rng, alle), t = tippDrei(alle, l, ([a, b]) => stand(n, a, b), ([a, b]) => `Der obere Schnitt geht durch Marke ${mitte(a)} und der untere durch Marke ${mitte(b)}.`, ([a, b]) => `Bei einer Lösung geht der obere Schnitt durch Marke ${mitte(a)} und der untere durch Marke ${mitte(b)}.`), drittel = (2 * n * n) / 3;
    const teil = (s: Schnitt) => { const b = boegen(n, s), o = b.filter((x) => x.hoch), u = b.filter((x) => !x.hoch); const kl = (x: typeof b) => (x.length > 1 ? `(${quadrate(x)})` : quadrate(x)); return `${n * n} − ${kl(o)} + ${kl(u)} = ${darueber(n, s)}`; };
    return knobelAufgabe({
      frage: "Teile die Pizza mit zwei Wellenschnitten in drei gleich große Stücke.", regelzeile: `${REGEL}, nie durch Oliven. Die Schnitte treffen sich nur am Rand.`,
      brett: { art: "wellen", n, oliven: [...oliven], schnitte: 2 }, regeln: [{ r: "wellen.getrennt" }, { r: "wellen.anteil" }], formeln: true, ablauf: { dauer: 2.4 }, loesung: stand(n, ...l), ...t.mehr,
      tipps: ["Kümmere dich zuerst nur um den oberen Schnitt. Wie viel soll über ihm liegen?", "Drehe die Pizza in Gedanken um. Dann ist der untere Schnitt auch einer, über dem ein Drittel liegt.", t.tipp],
      weg: [
        { titel: "Breite im Quadrat", text: `Zähle einen Halbkreis über 3 Feldern als 3². Dann zählt die ganze Pizza ${2 * n * n}, die obere Hälfte ${n * n} und jedes Stück ${drittel}.` },
        { titel: "Oberer Schnitt", text: `Bögen nach oben nehmen dem Stück darüber etwas weg, Bögen nach unten geben etwas dazu. Es sollen ${drittel} sein`, rechnung: [teil(l[0])] },
        { titel: "Unterer Schnitt", text: `Darüber sollen zwei Stücke liegen, also ${2 * drittel}`, rechnung: [teil(l[1])] },
        { titel: "Zusammen", text: "Es bleiben die Paare, die sich nicht kreuzen und keine Olive treffen." },
      ],
      ueberraschung: "Alle drei Stücke haben auch gleich viel Rand, wenn man die Schnitte mitzählt.",
    });
  }
  const [n, oben, oliven, alle] = retry(() => {
    const [k, zahl] = level === 1 ? (() => { const [f, o] = pick(rng, HALB); return [`${f} 1/2`, o] as const; })() : pick(rng, ANTEIL), [f, z, m] = k.split(/[ /]/).map(Number);
    const o = (level === 1 ? [f / 2, ...sample(rng, innen(f).filter((i) => i !== f / 2), zahl - 1)] : sample(rng, innen(f), zahl)).sort((x, y) => x - y), da = schnitte(k).filter((s) => !s.some((i) => o.includes(i)));
    return da.length >= 1 && da.length <= (level === 1 ? 5 : 4) && da.every((s) => s.length > 1) ? [f, [z, m] as [number, number], o, da] as const : null;
  }), l = pick(rng, alle), t = tippDrei(alle, l, (s) => stand(n, s), (s) => `Der Schnitt geht durch Marke ${mitte(s)}.`, (s) => `Bei einer Lösung geht der Schnitt durch Marke ${mitte(s)}.`), b = boegen(n, l), o = b.filter((x) => x.hoch), u = b.filter((x) => !x.hoch), soll = darueber(n, l), weg = n * n - soll;
  const brett: WellenBrett = { art: "wellen", n, oliven, schnitte: 1, oben };
  return knobelAufgabe({
    frage: level === 1 ? "Teile die Pizza mit einem Wellenschnitt in zwei gleich große Stücke." : `Teile die Pizza mit einem Wellenschnitt. Über dem Schnitt ${oben[0] === 1 ? "soll" : "sollen"} genau ${anteilWort(oben)} der Pizza liegen.`,
    regelzeile: `${REGEL}. Durch Oliven geht kein Schnitt.`, brett, regeln: [{ r: "wellen.anteil" }], formeln: true, ablauf: { dauer: 2.4 }, loesung: stand(n, l), ...t.mehr,
    tipps: level === 1 ? ["Wo nimmt ein Bogen dem oberen Stück etwas weg, wo gibt er ihm etwas dazu?", "Ein doppelt so breiter Bogen ist viermal so groß. Vergleiche die Quadrate der Breiten.", t.tipp]
      : ["Muss der Schnitt mehr nach oben oder mehr nach unten ausweichen?", "Ein Bogen über die ganze Breite würde die halbe Pizza wegnehmen. Rechne aus, wie viele Quadrate du davon brauchst.", t.tipp],
    weg: [
      { titel: "Breite im Quadrat", text: "Doppelt so breit heißt viermal so groß. Darum zählt man einen Halbkreis über 3 Feldern als 3²." },
      level === 1 ? { titel: "Ausgleich", text: "Die Bögen nach oben müssen zusammen so viel zählen wie die Bögen nach unten." }
        : { titel: "Was fehlt", text: `Die ganze Pizza zählt ${2 * n * n}, die obere Hälfte ${n * n}. Über dem Schnitt sollen ${soll} liegen. Die Bögen nach ${weg > 0 ? "oben" : "unten"} müssen also um ${Math.abs(weg)} größer sein.` },
      { titel: "Breiten", text: `Alle Breiten zusammen ergeben ${n}. Erst die Bögen nach oben, dann die nach unten`, rechnung: [`${quadrate(o)} = ${summe(o)}`, `${quadrate(u)} = ${summe(u)}`] },
      { titel: "Oliven", text: `Die Reihenfolge wählt man so, dass keine Olive im Weg liegt. Der Schnitt geht durch ${l.slice(0, -1).join(", ")} und ${l.at(-1)}.` },
    ],
    ueberraschung: level === 1 ? "Jeder solche Schnitt ist genau so lang wie der halbe Rand der Pizza, egal wie viele Bögen er hat." : "Zwei halb so breite Halbkreise sind zusammen nur halb so groß wie der große, aber ihr Rand ist genauso lang.",
  });
}
export const kreisPizza = raetselBlock("knobel-kreis-pizza", erzeuge);
