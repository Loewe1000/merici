// knobel-qwachs-modell: Petri Heil. Über mehrere Jahre möglichst viele Karpfen angeln: Am schnellsten wächst ein halb voller Teich (logistisches Wachstum).
import { knobelAufgabe, type ZahlenBrett } from "@schule/luecken/src/content/knobel";
import type { KarpfenAngabe } from "@schule/luecken/src/content/knobel/form-karpfen";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { reihung } from "../knobel-k10-raetsel/fassungen";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";

/** je Rätsel: Platz im Teich . Zahl für die Höhe der Säulen . Karpfen am Anfang . Jahre */
const RAETSEL: Record<Level, string> = {
  1: `22.16.6.5 14.13.3.6 21.19.6.5 24.22.6.5 20.12.2.5 14.8.3.5 20.15.3.6 18.14.2.6 16.14.4.6 15.9.2.5 18.16.3.5 21.16.2.6 16.10.2.5 12.7.2.5 22.20.2.6 18.11.2.5 15.11.2.5 20.18.5.6 14.10.3.5 24.14.2.5 21.13.3.5 22.13.2.5
    24.18.3.5 24.22.2.6 20.18.3.5 22.16.5.6 16.14.5.5 21.19.2.6 14.13.2.6 20.15.5.5 22.13.3.5 21.13.2.5 14.10.2.5 18.14.4.5 14.8.2.5 21.16.3.5 22.20.4.5 20.12.3.5 16.14.2.6 24.22.6.6 20.15.2.6 21.19.3.6 22.16.2.6 20.18.3.6
    18.14.3.5 21.16.4.5 14.13.4.5 24.22.3.6 16.14.3.6 22.16.3.6 20.18.2.6 20.15.4.5 14.13.3.5 21.19.4.5 16.14.3.5 24.22.4.6 22.16.3.5 20.15.3.5 20.18.6.5 21.19.5.5 24.22.8.5 16.14.4.5 20.15.5.6 22.16.5.5`,
  2: `24.22.23.6 20.18.14.5 22.16.15.5 21.19.20.5 14.13.12.6 16.14.15.5 12.7.12.5 20.15.18.6 14.8.14.5 16.14.16.6 22.16.20.6 24.22.23.5 14.13.12.5 20.15.20.6 21.19.21.5 20.18.19.5 14.13.14.6 24.22.17.5 22.16.22.6 16.14.14.6
    20.18.18.5 21.19.18.5 20.15.16.5 16.14.12.5 22.16.19.5 24.22.22.6 20.18.17.6 14.13.13.5 20.15.17.5 24.22.20.6 22.16.18.5 16.14.11.5 14.13.14.5 20.18.19.6 20.15.15.5 16.14.15.6 24.22.18.5 22.16.22.5 20.18.20.6 14.13.10.5
    20.15.14.5 24.22.20.5 16.14.14.5 22.16.17.5 14.13.11.5 24.22.24.6 20.15.19.5 16.14.16.5 20.18.16.5 22.16.16.5 24.22.22.5 16.14.13.5 20.18.15.5 22.16.21.5 20.15.20.5 24.22.21.5 22.16.20.5 20.15.18.5 20.18.20.5 24.22.19.5 20.18.17.5 24.22.24.5`,
  3: `15.11.2.6 24.18.10.6 21.13.12.7 16.14.2.6 21.16.11.6 15.14.5.7 22.16.10.8 14.8.2.6 22.20.12.7 24.14.7.8 18.14.4.7 18.16.5.8 12.9.6.8 20.15.2.7 18.11.4.6 20.18.6.6 22.13.7.6 15.9.7.8 21.19.8.8 16.10.7.7 24.22.8.7 12.7.3.6
    12.11.4.7 14.10.2.7 20.12.4.8 16.12.2.8 14.13.6.8 14.13.5.8 16.12.3.8 20.12.7.8 14.10.6.7 12.11.3.7 12.7.2.6 24.22.11.7 16.10.4.7 21.19.4.8 15.9.5.8 22.13.8.6 20.18.5.6 18.11.2.6 20.15.8.7 12.9.4.8 18.16.7.8 18.14.8.7
    24.14.11.8 22.20.4.7 14.8.7.6 22.16.2.8 15.14.9.7 21.16.5.6 16.14.5.6 21.13.10.7 24.18.4.6 15.11.3.6 15.11.5.6 24.18.3.6 21.13.11.7 16.14.3.6 21.16.3.6 15.14.2.7 22.16.7.8 14.8.3.6 22.20.3.7 24.14.5.8`,
};

/** bester Gesamtfang und alle Pläne dazu */
function beste(k: KarpfenAngabe, jahre: number): { fang: number; plaene: number[][] } {
  const merk = new Map<number, { fang: number; plaene: number[][] }>(), rest = k.mindestens ?? 0;
  const ab = (j: number, da: number, noch: number): { fang: number; plaene: number[][] } => {
    const nr = (j * 32 + da) * 16 + noch, alt = merk.get(nr);
    if (alt) return alt;
    let out = { fang: -1, plaene: [] as number[][] };
    for (let f = 0; f <= (noch ? da : 0); f++) {
      const uebrig = da - f, spaeter = j === jahre - 1 ? (uebrig >= rest ? { fang: 0, plaene: [[]] as number[][] } : null) : ab(j + 1, uebrig + k.zuwachs[uebrig], noch - (f ? 1 : 0));
      if (!spaeter || spaeter.fang < 0) continue;
      const fang = f + spaeter.fang;
      if (fang < out.fang) continue;
      const plaene = spaeter.plaene.map((p) => [f, ...p]);
      out = fang > out.fang ? { fang, plaene } : { fang, plaene: [...out.plaene, ...plaene] };
    }
    merk.set(nr, out);
    return out;
  };
  return ab(0, k.start, k.jahre ?? jahre);
}

function erzeuge(level: Level, rng: Rng): Draft {
  const [platz, hoch, start, jahre] = pick(rng, RAETSEL[level].split(/\s+/)).split(".").map(Number);
  // Zuwachs n · (platz − n) / hoch, gerundet, höchstens bis der Teich voll ist
  const zuwachs = Array.from({ length: platz + 1 }, (_, n) => Math.min(platz - n, Math.floor((2 * n * (platz - n) + hoch) / (2 * hoch))));
  const karpfen: KarpfenAngabe = { start, zuwachs, ...(level === 2 ? { mindestens: start } : {}), ...(level === 3 ? { jahre: 3 } : {}) }, { fang, plaene } = beste(karpfen, jahre);
  const brett: ZahlenBrett = { art: "zahlen", form: "karpfen", felder: Array.from({ length: jahre }, (_, i) => ({ name: `Jahr ${i + 1}`, titel: `${i + 1}. Herbst`, stell: "stufen" as const, von: 0, bis: platz })), karpfen };
  const eigen = pick(rng, plaene), stand = (p: number[]) => ({ art: "zahlen" as const, texte: p.map(String) }), erstes = (p: number[]) => p.findIndex((f) => f > 0);
  // höchstens zwölf verschiedene erste Fänge
  const verschieden = [eigen, ...plaene].filter((p, i, l) => l.findIndex((q) => erstes(q) === erstes(p) && q[erstes(q)] === p[erstes(p)]) === i).slice(0, 12), satz = (p: number[]) => { const i = erstes(p); return `${i ? `zum ersten Mal im ${i + 1}. Herbst` : "schon im 1. Herbst"}, und zwar ${p[i]} Karpfen.`; };
  const { tipp, mehr } = tippDrei(verschieden, eigen, stand, (p) => `Für den besten Fang angelst du ${satz(p)}`, (p) => `Bei einer besten Lösung angelst du ${satz(p)}`);
  const hoechster = Math.max(...zuwachs), gut = zuwachs.flatMap((g, n) => (g === hoechster ? [n] : []));
  let ohne = start;
  for (let j = 1; j < jahre; j++) ohne += zuwachs[ohne];
  const nur = ohne - (karpfen.mindestens ?? 0);
  return knobelAufgabe({
    frage: [`Im Teich sind ${start} Karpfen. Angle in ${jahre} Jahren zusammen so viele wie möglich.`, `Im Teich sind ${start} Karpfen. Angle in ${jahre} Jahren zusammen so viele wie möglich. Am Ende müssen wieder mindestens ${start} da sein.`, `Im Teich sind ${start} Karpfen. Du darfst in ${jahre} Jahren nur dreimal angeln. Hol zusammen so viele heraus wie möglich.`][level - 1],
    regelzeile: "Du angelst im Herbst. Im Winter kommen so viele dazu, wie die Säule zu den übrigen Karpfen zeigt.",
    brett, loesung: stand(eigen), formeln: true, ablauf: { dauer: 4 },
    regeln: [{ r: "karpfen.genug" }, ...(level === 3 ? [{ r: "karpfen.jahre" }] : level === 2 ? [{ r: "karpfen.ende" }] : []), { r: "bestes", wert: { m: "karpfen.fang" }, ziel: fang, richtung: "gross", satz: "Du hast zusammen {ist} Karpfen geangelt. Es geht noch mehr." }],
    tipps: [
      "Schau auf die Säulen. Bei wie vielen Karpfen kommen im Winter die meisten dazu, bei wie vielen fast keine?",
      ["Bring den Teich zuerst in den Bereich mit den hohen Säulen und halte ihn dort. Nach dem letzten Herbst muss nichts mehr übrig sein.", "Ein fast voller Teich wächst kaum. Rechne auch vom Ende her: Wie viele müssen nach dem vorletzten Angeln drin bleiben, damit es am Schluss wieder reicht?", "Zwischen zwei Terminen wächst der Teich mehrere Jahre. Lass nur so viele übrig, dass er die hohen Säulen bis zum nächsten Termin gut ausnutzt."][level - 1],
      tipp,
    ], ...mehr,
    weg: [
      { titel: "Säulen lesen", text: `Am meisten kommt dazu, wenn nach dem Angeln ${gut.length > 1 ? `${gut[0]} bis ${gut.at(-1)}` : gut[0]} Karpfen im Teich sind, nämlich ${hoechster}. Ein fast leerer und ein fast voller Teich wachsen kaum.` },
      { titel: "Ein bester Plan", text: `So geht es zum Beispiel: Angle ${reihung(eigen.flatMap((f, i) => (f ? [`${f} im ${i + 1}. Herbst`] : [])))}.` },
      { titel: "Zusammen", text: "Alle Fänge zusammengezählt:", rechnung: [`${eigen.filter((f) => f > 0).join(" + ")} = ${fang}`] },
    ],
    ueberraschung: [`Wer bis zum letzten Herbst wartet, bekommt nur ${nur}. Ein fast voller Teich wächst kaum noch.`, `Du hast ${fang} Karpfen geangelt, und am Ende sind trotzdem wieder mindestens ${start} da.`, `Wer nur im letzten Herbst angelt, bekommt ${nur}. Am schnellsten wächst ein halb voller Teich.`][level - 1],
  });
}

export const qwachsModell = raetselBlock("knobel-qwachs-modell", erzeuge);
