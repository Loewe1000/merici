// knobel-volumen-quader-aus-wuerfeln: aus lauter kleinen Würfeln größere bauen, ohne dass einer übrig bleibt.
import { einstellung, knobelAufgabe, wuerfelBrett } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { bilder } from "./felder";
import { merke, reihe } from "./suche";

/** kleine Würfel / gebaute Würfel. Immer zuerst den größten zu nehmen führt nie ans Ziel; in Stufe 3 geht es mit weniger nicht. */
const paare = (text: string) => bilder(text).map((p) => p.split("/").map(Number) as [number, number]);
export const WUERFEL: Record<Level, [number, number][]> = {
  1: paare(`24/10 27/6 28/7 29/8 30/9 31/10 33/5 34/6 35/7 35/9 36/8 36/10 37/9 38/10 41/6 42/7 43/8 43/10 44/9 45/10 49/7 50/8 51/9 52/10 54/7 55/8 56/9 57/8 57/10 58/9 59/5 59/10
    60/6 61/7 62/8 62/10 63/9 64/10 65/9 66/10 67/6 68/7 69/8 70/9 71/10 73/10 75/7 76/8 77/9 78/10 81/8 82/9 83/8 83/10 84/9 85/10 86/6 87/7 88/8 89/9 90/10 91/9 92/10 94/7
    95/8 96/9 97/10 99/10`),
  2: paare(`60/6 61/7 70/5 71/5 78/5 79/6 83/5 84/6 85/7 86/8 87/9 90/5 97/6 98/7 105/7 106/8 109/5 110/6 111/7 112/8 113/8 114/9 116/5 117/6 124/7 125/8 134/5 135/6 142/6 143/7 146/5 147/6
    148/7 149/8 150/9 151/8 153/5 154/6 161/7 162/7 169/8 170/8`),
  3: paare(`128/2 129/3 130/4 131/5 132/6 136/3 137/4 138/5 139/6 140/7 144/4 145/4 146/5 147/6 148/7 155/3 156/4 157/5 158/6 159/7 163/4 164/5 165/6 166/7 171/5 172/5 173/6 174/7 182/4 183/5 184/6 185/7
    192/3 193/4 194/5 195/5 196/6 200/4 201/5 202/6 203/6 204/7 208/5 209/5 210/6 211/7 216/6`),
};
/** der auseinandergefallene Würfel mit Kante 6: genau 6 Würfel, denn mit 3 ginge es auch */
const GROSSER = 216;

const volumen = (kante: number) => kante * kante * kante;
/** alle Möglichkeiten, n kleine Würfel ganz zu verbauen: Anzahlen für Kante 1, 2, 3 … */
export const verteilungen = merke((n: number, groesste: number): number[][] => {
  if (groesste === 1) return [[n]];
  return Array.from({ length: Math.floor(n / volumen(groesste)) + 1 }, (_, k) => k).flatMap((k) => verteilungen(n - k * volumen(groesste), groesste - 1).map((l) => [...l, k]));
});
const zusammen = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);

function erzeuge(level: Level, rng: Rng): Draft {
  const [n, anzahl] = pick(rng, WUERFEL[level]), groesste = level + 2, genau = level === 1 || n === GROSSER;
  const loesungen = verteilungen(n, groesste).filter((l) => (genau ? zusammen(l) === anzahl : zusammen(l) <= anzahl)).sort((a, b) => (level === 2 ? b[2] - a[2] : 0) || zusammen(a) - zusammen(b));
  const loesung = loesungen[0], b = wuerfelBrett({ kleine: n, anzahl, groesste, hoechstens: !genau });
  let rest = n;
  const gierig = Array.from({ length: groesste }, (_, i) => groesste - i).reduce((s, k) => { const m = Math.floor(rest / volumen(k)); rest -= m * volumen(k); return s + m; }, 0);
  const kante = level; // Stufe 1: Kante 1, Stufe 2: Kante 3, Stufe 3: Kante 4
  const gefragt = [1, 3, 4][kante - 1];
  const tipp = (l: readonly number[]) => { const k = l[gefragt - 1]; return k === 0 ? (gefragt === 1 ? "Eine Lösung kommt ohne einzelne Würfel aus." : `Eine Lösung kommt ohne Kante ${gefragt} aus.`) : `In einer Lösung ${k === 1 ? "hat genau ein Würfel" : `haben genau ${fmt(k)} Würfel`} die Kante ${gefragt}.`; };
  const da = loesung.map((k, i) => ({ k, kante: i + 1 })).filter((t) => t.k > 0).reverse(), mal = (k: number, v: number) => (k === 1 ? fmt(v) : v === 1 ? fmt(k) : `${fmt(k)} · ${fmt(v)}`);
  return knobelAufgabe({
    ...b,
    frage: n === GROSSER ? `Ein großer Würfel aus ${fmt(n)} kleinen ist auseinandergefallen. Baue daraus genau ${fmt(anzahl)} Würfel, sodass kein kleiner übrig bleibt.`
      : `Du hast ${fmt(n)} kleine Würfel. Baue daraus ${genau ? "genau" : "höchstens"} ${fmt(anzahl)} Würfel, sodass kein kleiner übrig bleibt.`,
    loesung: einstellung(...loesung),
    tipps: [
      level === 1 ? "Wie viele kleine Würfel stecken in einem mit Kante 2? Und in einem mit Kante 3?" : level === 2 ? "Nimm den größten Würfel, der passt. Wie viele einzelne bleiben am Ende?" : "Ein Würfel mit Kante 5 braucht 125 kleine. Lohnt er sich hier?",
      level === 1 ? "Tausche 8 einzelne gegen einen mit Kante 2. Dann sind es 7 Würfel weniger."
        : level === 2 ? "Der größte ist nicht immer der beste. Nimm einen weniger davon und fülle den Rest neu auf."
          : loesungen.every((l) => l[4] > 0) ? "Beginne mit einem Würfel mit Kante 5. Nimm danach nicht gleich den nächstgrößten."
            : `Probiere es ganz ohne Kante 5. Wie nah kommst du an ${fmt(n)} heran?`,
      tipp(loesung),
    ],
    ...(loesungen.length > 1 ? { tippJeLoesung: loesungen.map((l) => ({ loesung: einstellung(...l), tipp: tipp(l) })) } : {}),
    weg: [
      { titel: "Kleine Würfel zählen", text: "So viele kleine Würfel stecken in einem großen.", rechnung: Array.from({ length: groesste - 1 }, (_, i) => i + 2).map((k) => `${k} · ${k} · ${k} = ${volumen(k)}`) },
      { titel: "Tauschen", text: genau ? `Tausche hin und her, bis die Zahl der Würfel stimmt. ${level === 1 ? "8 einzelne werden zu einem Würfel mit Kante 2." : "8 Würfel mit Kante 2 werden zu einem mit Kante 4."}` : `Wer immer den größten zuerst nimmt, braucht ${fmt(gierig)} Würfel. Nimm von den großen weniger, dann bleiben am Ende nicht so viele einzelne.` },
      { titel: "Diese Lösung", text: `Sie hat ${reihe(da.map((t) => `${t.k === 1 ? "einen Würfel" : `${fmt(t.k)} Würfel`} mit Kante ${t.kante}`))}.`, rechnung: [`${da.map((t) => mal(t.k, volumen(t.kante))).join(" + ")} = ${n}`, ...(da.length > 1 ? [`${da.map((t) => fmt(t.k)).join(" + ")} = ${zusammen(loesung)}`] : [])] },
    ],
    ueberraschung: n === GROSSER ? "Es geht sogar mit drei Würfeln. Kante 3, 4 und 5 sind zusammen genau so groß wie Kante 6."
      : level === 1 ? "Doppelt so lange Kanten, aber achtmal so viele kleine Würfel." : `Wer immer den größten zuerst nimmt, braucht hier ${fmt(gierig)} Würfel.`,
  });
}

export const wuerfelAusWuerfeln = raetselBlock("knobel-volumen-quader-aus-wuerfeln", erzeuge);
