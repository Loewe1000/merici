// knobel-gl-bruchsumme: Das geliehene Kamel. Jedem Kind einen Bruchteil aller Kamele geben, sodass genau die geliehenen übrig bleiben.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { bruch, bruchText, type Bruch, minus, plus } from "@schule/luecken/src/content/knobel/bruch";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „23+1:2.3.8“: Herde und geliehene, danach die Nenner der Musterlösung */
const FEST = `23+1:2.3.8 41+1:2.3.7 22+2:2.3.12 28+2:2.3.10 34+2:2.3.9 38+2:2.4.5 46+2:2.3.8 21+3:2.3.24 27+3:2.3.15 33+3:2.3.12 51+3:2.3.9 57+3:2.4.5 20+4:2.4.12 26+4:2.3.30 32+4:2.3.18 38+4:2.3.14 44+4:2.3.12 56+4:2.3.10 19+5:2.4.24
  31+5:2.3.36 35+5:2.4.8 37+5:2.3.21 43+5:2.3.16 55+5:2.3.12`.trim().split(/\s+/).map((e) => { const [herde, geliehen, ...nenner] = e.split(/[+:.]/).map(Number); return { herde, geliehen, nenner }; });
/** „1.10.30:11:3.2.12“: geliehene, Grenzen der Herde, Herde und Nenner der Musterlösung (Stufe 2: der erste steht fest) */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => { const [geliehen, von, bis, herde, ...nenner] = e.split(/[:.]/).map(Number); return { geliehen, von, bis, herde, nenner }; });
const EIN_TEIL_FEST = liste(`1.10.30:11:3.2.12 1.20.50:23:3.2.8 1.10.30:11:4.2.6 2.30.60:34:2.3.9 2.40.70:46:2.3.8 2.10.30:16:3.2.18 2.20.50:22:3.2.12 2.10.30:10:4.2.12 2.30.60:38:4.2.5 2.30.60:38:5.2.4 2.20.50:22:6.2.4 3.20.50:21:3.2.24 3.30.60:33:4.2.6
  3.40.70:57:4.2.5 4.10.30:26:3.2.30 4.30.60:32:3.2.18 4.40.70:44:4.2.6 4.15.40:16:5.2.10 4.20.50:26:5.2.6 4.10.30:14:6.2.9 4.20.50:26:6.2.5 4.40.70:44:6.2.4 5.15.40:31:3.2.36 5.20.50:31:3.2.36 5.40.70:43:3.2.16 5.10.30:13:6.2.18
  5.15.40:19:6.2.8 5.40.70:55:6.2.4 6.15.40:18:3.4.6 6.20.50:24:5.2.10`);
const OHNE_HAELFTE = liste(`2.10.50:10:3.4.6.12 3.10.50:21:3.4.6.8 3.20.70:21:3.4.6.8 3.50.80:57:3.4.5.6 4.20.70:20:3.4.6.12 5.10.50:19:3.4.6.24 5.20.70:31:3.4.6.9 6.15.40:18:3.4.8.24 6.20.70:24:3.5.6.10 6.30.60:30:3.4.6.12 6.40.70:42:3.4.6.8
  7.10.50:17:3.4.12.24 7.20.50:23:3.5.6.15 7.20.70:23:3.5.6.15 7.50.80:53:3.4.5.10 8.20.50:22:3.5.6.30 8.40.70:40:3.4.6.12 8.50.80:52:3.4.5.12 9.20.50:21:3.5.10.15 9.30.60:39:3.4.6.16 9.40.70:51:3.4.5.15 9.50.80:51:3.4.5.15
  10.30.60:38:3.4.6.24 10.50.80:50:3.4.5.20`);

const reihe = (z: readonly (string | number)[]): string => (z.length < 2 ? z.join("") : `${z.slice(0, -1).join(", ")} und ${z.at(-1)}`);
const EINS: Bruch = [1, 1];

/** Gibt es genau eine Möglichkeit? Herde von bis bis, kleinster Nenner ab, das feste erste Kind */
function einzig(geliehen: number, von: number, bis: number, kinder: number, ab: number, fest?: number): boolean {
  let n = 0;
  const suche = (T: number, rest: number, noch: number, letzter: number) => {
    if (!noch) { if (rest === 0) n++; return; }
    for (let k = letzter + 1; k <= 99 && n < 2; k++) if (T % k === 0 && k !== fest && T / k <= rest) suche(T, rest - T / k, noch - 1, k);
  };
  for (let herde = von; herde <= bis; herde++) { const T = herde + geliehen; if (fest === undefined) suche(T, herde, kinder, ab - 1); else if (T % fest === 0) suche(T, herde - T / fest, kinder - 1, ab - 1); }
  return n === 1;
}

const feld = (name: string, titel: string, mehr: object) => ({ name, titel, stellen: 2, ...mehr });
const DAS = { eins: "das geliehene", viele: (n: number) => `die ${n} geliehenen` };

function erzeuge(level: Level, rng: Rng): Draft {
  const e = level === 1 ? { ...pick(rng, FEST), von: 0, bis: 0 } : pick(rng, level === 2 ? EIN_TEIL_FEST : OHNE_HAELFTE), { herde, geliehen, nenner, von, bis } = e, T = herde + geliehen, eins = geliehen === 1;
  const basis = {
    brett: {
      art: "zahlen" as const, form: "herde" as const, herde: { geliehen, ...(level > 1 ? { von, bis } : {}), ...(level === 3 ? { ohneHaelfte: true as const } : {}) },
      felder: [feld("h", "Herde", level === 1 ? { fest: String(herde) } : { von: 1, bis: 99 }), ...nenner.map((n, i) => feld(`k${i + 1}`, `${i + 1}. Kind`, { von: 2, bis: 99, ...(level === 2 && i === 0 ? { fest: String(n) } : {}) }))],
    },
    regeln: [{ r: "herde.teile" }], loesung: { art: "zahlen" as const, texte: [herde, ...nenner].map(String) }, ablauf: { dauer: 3 }, formeln: true,
  };
  if (level === 1) {
    const gross = Math.min(...nenner), rest = nenner.filter((n) => n !== gross), teile = Array.from({ length: T }, (_, i) => T - i).filter((n) => n < T / gross && T % n === 0), fehlt = herde - T / gross;
    const [a, b] = rest.map((n) => T / n), viele = teile.filter((n) => n < fehlt - n && teile.includes(fehlt - n)).length > 1;
    return knobelAufgabe({
      ...basis, frage: `Drei Kinder erben ${herde} Kamele, der Nachbar leiht ${geliehen} dazu. Gib jedem Kind einen anderen Teil aller ${T} Kamele, sodass genau ${eins ? "das geliehene übrig bleibt" : `die ${geliehen} geliehenen übrig bleiben`}.`, regelzeile: "Jedes Kind bekommt ganze Kamele.",
      tipps: [`Welche Brüche von ${T} Kamelen gehen auf? Schreib dir auf, wie viele Kamele das jeweils sind.`, `Fang mit einem großen Teil an. Wie viele fehlen dann noch bis ${herde}?`, `${einzig(geliehen, herde, herde, 3, 2) ? "Ein Kind bekommt" : "Bei einer Lösung bekommt ein Kind"} 1/${rest[0]} der Kamele.`],
      weg: [
        { titel: "Ein großer Teil", text: `Fang mit einem großen Teil an. Mit 1/${gross} bekommt ein Kind ${T / gross} Kamele, dann fehlen noch`, rechnung: [`${herde} − ${T / gross} = ${fehlt}`] },
        { titel: "Die anderen zwei", text: `Die anderen Teile sind ${reihe(teile)}. ${viele ? "Zum Beispiel" : "Nur"} ${a} und ${b} ergeben zusammen ${fehlt}.` },
        { titel: "Als Brüche", text: `Das sind 1/${rest[0]} und 1/${rest[1]} der Kamele.` },
      ],
      ueberraschung: `Die drei Brüche ergeben zusammen nicht 1, sondern nur ${herde}/${T}. Darum bleibt etwas übrig.`,
    });
  }
  const vorn = nenner.slice(0, -1), letzter = nenner.at(-1)!, teil = (n: number) => bruch(1, n), davor = vorn.map(teil).reduce(plus), offen = minus(EINS, davor), bleibt = minus(offen, teil(letzter));
  const das = eins ? DAS.eins : DAS.viele(geliehen), mitDen = eins ? "mit dem geliehenen" : "mit den geliehenen", zusammen = `${einzig(geliehen, von, bis, nenner.length, level === 3 ? 3 : 2, level === 2 ? nenner[0] : undefined) ? "Es sind" : "Bei einer Lösung sind es"} ${mitDen} ${T} Kamele.`;
  const weg = [
    { titel: "Knapp unter 1", text: `${reihe(vorn.map((n) => `1/${n}`))} sind zusammen ${bruchText(davor)}. Bis zum Ganzen fehlt noch ${bruchText(offen)}.` },
    { titel: "Was übrig bleibt", text: `Das letzte Kind bekommt 1/${letzter}. Dann bleibt ${bruchText(bleibt)} von allen übrig, und das ${eins ? "soll das geliehene Kamel" : `sollen die ${geliehen} geliehenen Kamele`} sein`, rechnung: [`${bleibt[0] === 1 ? "x" : `${bleibt[0]}x`}/${bleibt[1]} = ${geliehen}`] },
    { titel: "Alle Kamele", text: `Also sind es zusammen x = ${T} Kamele, ohne ${eins ? "das geliehene" : "die geliehenen"} ${herde}.` },
    { titel: "Probe", text: "Zur Probe, was die Kinder bekommen", rechnung: [`${nenner.map((n) => T / n).join(" + ")} = ${herde}`] },
  ];
  if (level === 2) return knobelAufgabe({
    ...basis, weg, frage: `Der Nachbar leiht ${geliehen} ${eins ? "Kamel" : "Kamele"}, und das erste Kind bekommt 1/${nenner[0]} von allen. Wähle Herde und die zwei anderen Teile so, dass genau ${eins ? "das geliehene Kamel übrig bleibt" : `die ${geliehen} geliehenen übrig bleiben`}.`,
    regelzeile: `Drei verschiedene Teile, lauter ganze Kamele. Die Herde hat ${von} bis ${bis} Tiere, ohne ${das}.`,
    tipps: ["1/8 geht nur auf, wenn alle Kamele zusammen durch 8 teilbar sind. Welche Brüche passen gut zueinander?", `Mit 1/${nenner[0]} zusammen sollen die Brüche knapp unter 1 liegen. Was zum Ganzen fehlt, ${eins ? "ist das geliehene Kamel" : `sind die ${geliehen} geliehenen Kamele`}.`, zusammen],
    ueberraschung: `Der Nachbar bekommt ${eins ? "sein Kamel" : "seine Kamele"} zurück, und trotzdem hat jedes Kind seinen ganzen Teil.`,
  });
  return knobelAufgabe({
    ...basis, weg, frage: `Vier Kinder bekommen vier verschiedene Teile, keines die Hälfte. Der Nachbar leiht ${geliehen} Kamele. Am Ende sollen genau die ${geliehen} geliehenen Kamele übrig sein.`,
    regelzeile: `Lauter ganze Kamele. Die Herde hat ${von} bis ${bis} Tiere, ohne ${das}.`,
    tipps: ["Rechne aus, wie viel 1/3, 1/4, 1/5 und 1/6 zusammen sind. Wie weit ist das von 1 weg?", "Ohne die Hälfte brauchst du lauter große Teile. Suche dazu eine Zahl, die durch alle vier Nenner teilbar ist.", zusammen],
    ueberraschung: "Vier verschiedene Teile ohne die Hälfte ergeben zusammen nie mehr als 57/60 der Kamele.",
  });
}

export const kamele = raetselBlock("knobel-gl-bruchsumme", erzeuge);
