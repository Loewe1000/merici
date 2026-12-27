// knobel-fehlerdetektiv: Kein Strich am Krug. Mit zwei oder drei Krügen durch Füllen, Leeren und Umgießen eine genaue Menge abmessen.
import { bruchLesen, bruchrechnen, knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { krugName, schrittText, type KettenBrett } from "@schule/luecken/src/content/knobel/art-kette";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { merke } from "../knobel-k5-raetsel/suche";
import { aufzaehlung } from "../knobel-k5-raetsel/suche-c";

/** „Krüge gesucht Nenner“: „3/4,1/3 1/12 12“ */
const liste = (text: string) => text.split("|").map((s) => { const [kruege, ziel, nenner] = s.trim().split(/\s+/); return { kruege: kruege.split(","), ziel, nenner: Number(nenner) }; });
const KURZ = liste(`5/12,1/3 1/4 12 | 3/4,5/8 1/2 8 | 5/6,1/4 1/3 12 | 7/10,1/5 3/10 10 | 3/4,1/3 1/12 12 | 3/5,1/2 2/5 10 | 1/2,3/8 1/4 8 | 5/6,1/3 1/6 6
  | 7/10,2/5 1/10 10 | 7/12,1/4 1/12 12 | 3/5,1/3 1/15 15 | 2/5,3/10 1/5 10 | 5/12,1/4 1/12 12 | 1/2,5/12 1/3 12 | 7/8,1/4 3/8 8 | 4/5,1/2 1/5 10
  | 11/12,5/6 3/4 12 | 7/8,3/4 5/8 8 | 3/4,2/3 7/12 12 | 7/12,1/2 5/12 12 | 1/2,1/5 1/10 10 | 7/12,1/3 1/12 12 | 1/3,1/4 1/6 12 | 2/3,1/5 4/15 15
  | 4/5,1/3 2/15 15 | 2/3,3/5 8/15 15 | 5/6,3/4 2/3 12 | 9/10,1/2 1/10 10 | 3/4,7/12 5/12 12 | 2/3,5/12 1/6 12 | 9/10,2/5 1/10 10 | 5/8,1/2 3/8 8
  | 5/6,2/3 1/2 6 | 2/3,1/4 1/6 12 | 1/2,2/5 3/10 10 | 7/10,3/5 1/2 10 | 2/3,7/12 1/2 12 | 11/12,3/4 7/12 12 | 5/6,7/12 1/3 12 | 11/12,1/4 5/12 12
  | 1/2,3/10 1/10 10 | 7/10,1/2 3/10 10 | 2/5,1/3 4/15 15 | 11/12,2/3 5/12 12 | 1/3,1/5 1/15 15`);
const LANG = liste(`2/3,7/12 5/12 12 | 3/4,2/3 1/2 12 | 9/10,1/4 1/10 20 | 4/5,1/3 3/5 15 | 7/8,1/2 1/4 8 | 7/12,1/3 1/2 12 | 11/12,1/4 1/6 12 | 3/4,1/3 1/2 12
  | 5/12,1/4 1/3 12 | 3/5,1/2 3/10 10 | 7/10,2/5 1/5 10 | 3/4,5/12 2/3 12 | 3/4,7/12 1/3 12 | 7/12,1/2 1/6 12 | 9/10,1/5 1/10 10 | 4/5,1/3 1/5 15
  | 1/3,1/5 4/15 15 | 1/2,5/12 1/6 12 | 7/10,1/4 13/20 20 | 5/8,1/2 1/4 8 | 9/10,2/5 3/10 10 | 5/6,1/4 1/12 12 | 4/5,1/2 3/5 10 | 2/3,5/12 7/12 12
  | 1/2,5/12 1/4 12 | 3/10,1/4 3/20 20 | 3/4,2/5 7/10 20 | 5/6,3/4 1/6 12 | 1/2,2/5 1/5 10 | 11/12,2/3 1/6 12 | 2/3,3/5 7/15 15 | 7/8,1/2 5/8 8
  | 5/6,7/12 1/2 12 | 5/6,2/3 1/3 6 | 3/5,1/4 3/20 20 | 1/2,3/10 2/5 10 | 9/10,2/5 3/5 10 | 7/8,3/4 1/4 8 | 2/3,3/5 2/15 15 | 4/5,3/10 1/10 10
  | 11/12,2/3 1/2 12 | 3/4,5/12 1/2 12 | 4/5,1/4 1/5 20 | 4/5,1/2 7/10 10 | 4/5,1/4 1/20 20`);
/** Krug A ist voll, gesucht ist zweimal die Hälfte */
const HALB = liste(`1,7/10,2/5 1/2 10 | 4/5,7/15,4/15 2/5 15 | 3/5,7/20,1/5 3/10 20 | 5/6,7/12,1/3 5/12 12 | 1,7/10,3/10 1/2 10 | 2/3,7/15,4/15 1/3 15
  | 4/5,3/5,4/15 2/5 15 | 3/5,9/20,1/5 3/10 20 | 1,3/4,1/3 1/2 12 | 1,3/4,5/12 1/2 12 | 1/2,7/20,3/20 1/4 20 | 3/5,9/20,1/4 3/10 20 | 1/2,7/20,1/5 1/4 20
  | 8/15,1/3,1/5 4/15 15 | 1/2,9/20,1/10 1/4 20 | 1,9/10,1/5 1/2 10 | 1,5/8,3/8 1/2 8 | 1,7/12,1/3 1/2 12 | 4/5,8/15,1/3 2/5 15 | 2/3,5/12,1/4 1/3 12
  | 2/5,1/4,3/20 1/5 20 | 2/3,3/5,2/15 1/3 15 | 3/5,2/5,1/4 3/10 20 | 1,2/3,5/12 1/2 12 | 4/5,1/2,3/10 2/5 10 | 5/6,7/12,1/4 5/12 12 | 5/6,3/4,1/6 5/12 12
  | 4/5,3/5,1/3 2/5 15 | 2/3,7/15,1/5 1/3 15`);

const HAHN = ["voll 0", "voll 1", "leer 0", "leer 1", "um 0 1", "um 1 0"], UM = ["um 0 1", "um 1 0", "um 0 2", "um 2 0", "um 1 2", "um 2 1"];
const TEILE: Record<number, string> = { 6: "Sechstel", 8: "Achtel", 10: "Zehntel", 12: "Zwölftel", 15: "Fünfzehntel", 20: "Zwanzigstel" };

/** Füllstände in Teilen des gemeinsamen Nenners */
function giesse(da: readonly number[], fasst: readonly number[], schritt: string): number[] {
  const [was, a, b] = schritt.split(" "), von = Number(a), nach = Number(b);
  if (was !== "um") return da.map((m, i) => (i === von ? (was === "voll" ? fasst[i] : 0) : m));
  const menge = Math.min(da[von], fasst[nach] - da[nach]);
  return da.map((m, i) => (i === von ? m - menge : i === nach ? m + menge : m));
}
/** kürzeste Schrittfolge, bis die Menge in so vielen Krügen ist */
const kuerzeste = merke((kruege: string, ziel: number, anzahl: number): number[] => {
  const fasst = kruege.split(",").map(Number), schritte = anzahl === 2 ? UM : HAHN, start = fasst.map((f, i) => (anzahl === 2 && i === 0 ? f : 0)), da = new Set([start.join()]);
  let stand = [{ m: start, weg: [] as number[] }];
  while (stand.length) {
    const weiter: typeof stand = [];
    for (const s of stand) for (let k = 0; k < schritte.length; k++) {
      const m = giesse(s.m, fasst, schritte[k]);
      if (da.has(m.join())) continue;
      if (m.filter((x) => x === ziel).length >= anzahl) return [...s.weg, k];
      da.add(m.join());
      weiter.push({ m, weg: [...s.weg, k] });
    }
    stand = weiter;
  }
  throw new Error(`Mit ${kruege} geht ${ziel} nicht`);
});

function erzeuge(level: Level, rng: Rng): Draft {
  const { kruege, ziel, nenner } = pick(rng, level === 1 ? KURZ : level === 2 ? LANG : HALB), halb = level === 3;
  const teile = (text: string) => { const [z, n] = bruchrechnen.mal(bruchLesen(text)!, [nenner, 1]); return z / n; }, fasst = kruege.map(teile), soll = teile(ziel);
  const schritte = halb ? UM : HAHN, weg = kuerzeste(fasst.join(), soll, halb ? 2 : 1), texte = weg.map((k) => schrittText(schritte[k]));
  const staende = weg.reduce<number[][]>((l, k) => [...l, giesse(l[l.length - 1], fasst, schritte[k])], [fasst.map((f, i) => (halb && i === 0 ? f : 0))]);
  const brett: KettenBrett = { art: "kette", plaetze: [6, 8, 10][level - 1], start: { kruege: kruege.map((k) => { const [z, n] = bruchLesen(k)!; return [z, n]; }), ...(halb ? { voll: true as const } : {}) }, schritte };
  const in_ = `${TEILE[nenner]}n`, mit = (n: number) => `${n}/${nenner}`;
  // Umgießen, bei dem ein Rest bleibt, ist eine Subtraktion
  const rechnung = weg.flatMap((k, i) => { const [was, a] = schritte[k].split(" "), vor = staende[i][Number(a)], nach = staende[i + 1][Number(a)]; return was === "um" && nach > 0 && vor !== nach ? [`${mit(vor)} − ${mit(vor - nach)} = ${mit(nach)}`] : []; });
  const start = (n: number) => `Eine Lösung beginnt mit „${texte.slice(0, n).join("“, „")}“.`;
  return knobelAufgabe({
    frage: halb ? `Krug A ist voll. Teile ${kruege[0] === "1" ? "den Liter" : `die ${kruege[0]} Liter`} in zwei gleiche Hälften. Einen Wasserhahn gibt es nicht.` : `Miss genau ${ziel} Liter ab. Du hast einen Wasserhahn und zwei Krüge ohne Striche.`,
    brett, loesung: { art: "kette", schritte: weg }, formeln: true,
    regeln: [{ r: "kette.krug", ziel, ...(halb ? { anzahl: 2 } : {}) }],
    regelzeile: "Gießt du um, läuft es, bis der eine Krug leer oder der andere voll ist.",
    ablauf: { dauer: 3.6, wann: "geloest" },
    tipps: halb
      ? [`Wie viel ist die Hälfte von ${kruege[0]}? In welchen Krügen hat sie Platz?`, `Rechne mit gleichem Nenner:\n${aufzaehlung(fasst.map(mit))}. Gesucht sind zweimal ${mit(soll)}.`, start(3)]
      : [level === 1 ? "Fülle einen Krug und gieße in den anderen um. Was ist dann wo?" : "Womit fängst du an, mit dem großen oder dem kleinen Krug? Probiere beides.", `Schreib die Krüge mit gleichem Nenner:\n${mit(fasst[0])} und ${mit(fasst[1])}. Gesucht ${soll === 1 ? "ist" : "sind"} ${mit(soll)}.`, start(level === 1 ? 2 : 3)],
    weg: [
      { titel: "Gleicher Nenner", text: `In ${in_}: ${fasst.map((f, i) => `Krug ${krugName(i)} fasst ${f}`).join(", ")}. Gesucht ${halb ? `sind zweimal ${soll}` : `${soll === 1 ? "ist" : "sind"} ${soll}`}.` },
      ...(rechnung.length ? [{ titel: "Was beim Umgießen übrig bleibt", text: "Ist der andere Krug voll, bleibt ein Rest zurück.", rechnung }] : []),
      { titel: "Schritt für Schritt", text: `Zum Beispiel ${texte.map((t, i) => `${t} (${staende[i + 1].join(" | ")})`).join(", ")}. In den Klammern steht, wie viele ${TEILE[nenner]} in den Krügen sind.` },
    ],
    ueberraschung: halb ? "Halbiert, ohne einen einzigen Strich und ohne einen Tropfen zu verlieren." : `Mit diesen zwei Krügen kannst du jedes ${TEILE[nenner]} bis ${kruege[0]} Liter abmessen.`,
  });
}

export const krugOhneStrich = raetselBlock("knobel-fehlerdetektiv", erzeuge);
