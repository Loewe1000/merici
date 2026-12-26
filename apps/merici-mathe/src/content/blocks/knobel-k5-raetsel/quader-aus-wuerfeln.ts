// knobel-volumen-quader-aus-wuerfeln: Kantenlängen eines Quaders einstellen, bis Würfelzahl und Karton passen.
import { knobelAufgabe, type ZahlenBrett } from "@schule/luecken/src/content/knobel";
import type { Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock, randInt, retry } from "../util-knobel5";

type Kanten = [number, number, number];
const karton = ([a, b, c]: Kanten) => 2 * (a * b + a * c + b * c);

/** alle Quader aus n Würfeln, a ≤ b ≤ c, wenig Karton zuerst */
export function quader(n: number): Kanten[] {
  const out: Kanten[] = [];
  for (let a = 1; a * a * a <= n; a++) if (n % a === 0) for (let b = a; a * b * b <= n; b++) if ((n / a) % b === 0) out.push([a, b, n / a / b]);
  return out.sort((p, q) => karton(p) - karton(q));
}

/** Quader mit den meisten Würfeln bei höchstens k Karton */
export function dickster(k: number): { best: number; alle: Kanten[] } {
  let best = 0, alle: Kanten[] = [];
  for (let a = 1; 6 * a * a <= k; a++) for (let b = a; 2 * (a * b + (a + b) * b) <= k; b++) {
    const c = Math.floor((k / 2 - a * b) / (a + b));
    if (c < b) continue;
    if (a * b * c > best) { best = a * b * c; alle = [[a, b, c]]; } else if (a * b * c === best) alle.push([a, b, c]);
  }
  return { best, alle };
}

const BRETT: ZahlenBrett = {
  art: "zahlen", felder: [{ name: "a", titel: "Breite", stellen: 2 }, { name: "b", titel: "Tiefe", stellen: 2 }, { name: "c", titel: "Höhe", stellen: 2 }],
  zwischen: ["·", "·"], bild: { art: "quader", kanten: [0, 1, 2] },
};
const WUERFEL = { m: "rechnung", term: "a · b · c" }, KARTON = { m: "rechnung", term: "(a · b + a · c + b · c) · 2" };
const ECHT = { r: "mindestens", wert: WUERFEL, ziel: 1, satz: "Jede Kante muss mindestens 1 lang sein." };
const flaechen = ([a, b, c]: Kanten) => [`2 · ${a} · ${b} = ${2 * a * b}`, `2 · ${a} · ${c} = ${2 * a * c}`, `2 · ${b} · ${c} = ${2 * b * c}`];
const gemischt = (rng: Rng, k: Kanten): Kanten => { const [a, b, c] = k; return pick(rng, [[b, c, a], [c, b, a], [c, a, b]] as Kanten[]); };
const stand = (k: Kanten) => ({ art: "zahlen" as const, texte: k.map(String) });

const ZAHLEN = { 1: [12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 48, 54, 56, 60], 2: [36, 40, 42, 48, 54, 56, 60, 64, 70, 72, 80, 84, 90, 96, 100, 108, 120] } as const;

function genauSoViele(level: 1 | 2, rng: Rng): Draft {
  const { n, k, loesung } = retry(() => {
    const n = pick(rng, [...ZAHLEN[level]]), alle = quader(n);
    if (alle.length < 4) return null;
    if (level === 1) {
      // Grenze zwischen dem besten und dem übernächsten Quader: ein bis zwei Formen passen
      const i = randInt(rng, 0, 1);
      const k = karton(alle[i]) + 2 * randInt(rng, 0, Math.floor((karton(alle[i + 1]) - karton(alle[i]) - 1) / 2));
      return { n, k, loesung: alle[0] };
    }
    // genau so viel Karton: weder die sparsamste noch die längste Schachtel, und die Zahl passt nur zu einer Form
    const mitte = alle.slice(1, -1).filter((q) => Math.max(...q) <= 24 && alle.filter((p) => karton(p) === karton(q)).length === 1);
    if (!mitte.length) return null;
    const q = pick(rng, mitte);
    return { n, k: karton(q), loesung: q };
  });
  const [a, b, c] = loesung;
  return knobelAufgabe({
    frage: level === 1
      ? `Baue eine Schachtel, in die genau ${fmt(n)} Würfel passen. Du hast höchstens ${fmt(k)} Quadrate Karton für ihre sechs Seiten.`
      : `In eine Schachtel passen genau ${fmt(n)} Würfel. Ihre sechs Seiten brauchen genau ${fmt(k)} Quadrate Karton. Finde die Schachtel.`,
    brett: BRETT,
    regeln: [
      ECHT,
      { r: "soll", wert: WUERFEL, ziel: n, satz: "In deine Schachtel passen {ist} Würfel, es sollen {soll} sein." },
      level === 1
        ? { r: "hoechstens", wert: KARTON, ziel: k, satz: "Deine Schachtel braucht {ist} Quadrate Karton, du hast nur {soll}." }
        : { r: "soll", wert: KARTON, ziel: k, satz: "Deine Schachtel braucht {ist} Quadrate Karton, es sollen {soll} sein." },
    ],
    anzeige: [{ name: "Würfel", wert: WUERFEL, ziel: n }, { name: "Karton", wert: KARTON, ziel: level === 1 ? `bis ${fmt(k)}` : k }],
    loesung: stand(gemischt(rng, loesung)),
    tipps: [
      `Finde zuerst irgendeine Schachtel für ${fmt(n)} Würfel. Ändere dann zwei Kanten und beobachte den Karton.`,
      "Lange, dünne Schachteln brauchen viel Karton. Sind die Kanten ähnlich lang, brauchst du wenig.",
      level === 1 ? `Bei einer Lösung ist eine Kante ${fmt(b)} lang.` : `Eine Kante ist ${fmt(b)} lang.`,
    ],
    weg: [
      { titel: "Schachteln suchen", text: `Drei Kanten müssen malgenommen ${fmt(n)} ergeben. Schreibe sie der Reihe nach auf, erst mit der Kante 1, dann mit 2.` },
      { titel: "Karton vergleichen", text: `Die Schachtel mit den Kanten ${fmt(a)}, ${fmt(b)} und ${fmt(c)} passt. Je zwei Seiten sind gleich groß.`, rechnung: [`${a} · ${b} · ${c} = ${n}`, ...flaechen(loesung), `${2 * a * b} + ${2 * a * c} + ${2 * b * c} = ${karton(loesung)}`] },
    ],
    ueberraschung: `Die Schachtel mit der Höhe 1 und der Breite 1 fasst auch ${fmt(n)} Würfel, braucht aber ${fmt(karton([1, 1, n]))} Quadrate Karton.`,
  });
}

function moeglichstViele(rng: Rng): Draft {
  const { k, best, alle } = retry(() => { const k = 2 * randInt(rng, 15, 90); const d = dickster(k); return d.best >= 6 && d.alle.length === 1 ? { k, ...d } : null; });
  const loesung = alle[0], [a, b, c] = loesung;
  return knobelAufgabe({
    frage: `Du hast ${fmt(k)} Quadrate Karton für die sechs Seiten einer Schachtel. Baue die Schachtel, in die am meisten Würfel passen. Karton darf übrig bleiben.`,
    brett: BRETT,
    regeln: [
      ECHT,
      { r: "hoechstens", wert: KARTON, ziel: k, satz: "Deine Schachtel braucht {ist} Quadrate Karton, du hast nur {soll}." },
      { r: "bestes", wert: WUERFEL, ziel: best, satz: "In deine Schachtel passen {ist} Würfel. Es geht noch eine größere." },
    ],
    anzeige: [{ name: "Würfel", wert: WUERFEL }, { name: "Karton", wert: KARTON, ziel: `bis ${fmt(k)}` }],
    loesung: stand(gemischt(rng, loesung)),
    tipps: [
      "Mach eine Kante länger und eine andere kürzer. Was passiert mit Würfeln und Karton?",
      "Am besten sind Schachteln, die fast ein Würfel sind. Probiere von dort aus kleine Änderungen.",
      `Die kürzeste Kante der besten Schachtel ist ${fmt(a)} lang.`,
    ],
    weg: [
      { titel: "Fast ein Würfel", text: "Lange, dünne Schachteln brauchen viel Karton für wenige Würfel. Beginne darum mit drei gleich langen Kanten." },
      { titel: "Karton ausnutzen", text: `Verlängere einzelne Kanten, solange der Karton reicht. Am besten sind die Kanten ${fmt(a)}, ${fmt(b)} und ${fmt(c)}.`, rechnung: [`${a} · ${b} · ${c} = ${best}`, ...flaechen(loesung), `${2 * a * b} + ${2 * a * c} + ${2 * b * c} = ${karton(loesung)}`] },
    ],
    ueberraschung: karton(loesung) < k ? `Die beste Schachtel braucht nur ${fmt(karton(loesung))} Quadrate. Der ganze Karton hilft hier nicht weiter.` : "Hier geht der Karton genau auf. Das klappt nicht bei jeder Zahl.",
  });
}

export const quaderAusWuerfeln = raetselBlock("knobel-volumen-quader-aus-wuerfeln", (level, rng) => (level === 3 ? moeglichstViele(rng) : genauSoViele(level, rng)));
