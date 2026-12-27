// knobel-qwachs-dgl: Heiße Kartoffeln. Den Ofen so schalten, dass am Ende die richtige Kartoffel am heißesten ist (beschränktes Wachstum und Zerfall).
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { MINUTEN, type OfenBrett, type OfenStand, SORTEN, temperaturen, zielGilt } from "@schule/luecken/src/content/knobel/art-ofen";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { reihung } from "../knobel-k10-raetsel/fassungen";

/** Ofentemperatur . Nenner klein-mittel-groß . Abschnitte . Vorsprung in °C, in Stufe 3 der Abschnitt der ersten Prüfzeit. Draußen sind immer 20 °C. */
const RAETSEL: Record<Level, string> = {
  1: `220.2-3-6.6.4 180.2-4-7.9.6 220.2-4-8.8.3 180.2-3-8.7.4 220.2-3-7.6.4 220.2-4-5.8.4 180.2-3-9.7.3 220.3-4-8.9.8 200.2-3-5.6.4 180.2-4-6.9.6 220.3-4-7.8.5 200.2-3-8.7.6 200.2-3-6.6.4 180.2-4-8.8.3 220.2-3-9.7.4 180.3-4-7.9.6
    180.2-3-7.6.3 220.2-4-7.8.5 220.2-3-5.7.8 180.3-4-8.9.6 220.2-4-6.8.5 180.2-4-5.8.3 180.2-3-6.6.3 220.2-3-8.7.5 200.2-3-9.9.15 200.2-3-7.7.5 180.2-3-5.6.3 200.3-4-8.8.4 200.2-4-8.8.4 220.2-4-5.9.6 220.3-4-7.9.8 220.2-4-7.9.8
    220.2-3-7.6.3 200.2-3-6.7.8 180.2-4-6.8.4 180.2-3-9.7.4 200.2-3-5.6.3 220.2-4-8.9.8 200.2-3-8.7.4 220.3-4-8.8.3 200.2-3-7.6.3 220.2-3-6.7.8 180.2-4-8.9.6 220.2-3-5.6.3 220.2-3-9.8.10 180.2-3-8.7.5 180.3-4-8.8.4 180.2-3-7.9.15
    200.2-3-9.7.3 220.2-3-8.7.6 200.2-3-6.6.3 220.2-4-8.8.4 220.2-3-6.6.3 180.3-4-8.8.3 220.2-3-7.7.5 200.2-3-8.8.10 220.2-3-9.7.3 180.2-4-8.8.4 220.3-4-8.8.4 180.2-3-7.7.6 200.2-3-9.7.4 180.2-3-8.8.10 200.2-3-7.7.8 180.2-3-9.8.8`,
  2: `220.2-3-5.10.10 200.2-4-6.9.12 180.2-3-6.8.12 180.2-4-7.9.15 220.2-3-8.8.20 190.2-3-7.10.15 180.2-3-9.9.20 220.3-5-10.10.15 180.2-5-9.10.20 180.2-5-8.9.15 160.2-3-7.8.12 190.2-4-8.9.20 240.2-3-5.8.10 190.2-3-6.10.12 190.2-4-7.8.15
    210.2-4-6.9.12 160.2-3-8.10.15 200.2-3-9.9.20 180.3-5-10.10.12 160.2-3-6.8.10 200.2-4-8.9.20 200.2-3-7.8.15 180.2-3-5.10.8 160.2-4-7.8.12 190.2-3-9.9.20 210.2-3-8.8.20 210.3-5-10.10.15 210.2-3-5.9.10 220.2-3-6.10.15 180.2-5-9.9.20
    200.2-4-6.8.12 200.2-3-5.10.10 200.2-3-6.8.12 190.2-4-8.10.20 190.2-3-7.9.15 160.2-3-8.8.15 180.2-4-7.10.15 210.2-4-6.8.12 180.2-3-9.10.20 160.2-3-7.9.12 190.2-4-7.9.15 220.2-3-8.9.20 220.2-3-5.8.10 180.2-3-6.10.12 180.2-3-5.8.8
    190.2-3-6.9.12 200.2-4-6.10.12 210.2-3-5.8.10 220.2-3-6.9.15 210.2-4-6.10.12 180.2-4-7.8.15 220.2-3-8.10.20 190.2-3-7.8.15 240.2-3-5.9.10 160.2-3-6.9.10 160.2-3-8.9.15 200.2-3-5.8.10 160.2-3-6.10.10 240.2-3-5.10.10 220.2-3-6.8.15
    180.2-3-6.9.12 210.2-3-5.10.10 190.2-3-6.8.12 180.2-3-5.9.8`,
  3: `180.2-3-9.11.3.6 200.2-3-8.12.8.7 200.2-3-7.10.3.6 180.2-4-7.12.5.8 200.2-3-6.11.5.6 200.2-3-5.10.3.5 220.2-4-8.12.5.8 180.2-3-4.10.2.6 200.2-4-6.11.3.7 180.2-3-8.11.5.7 220.2-3-9.10.2.6 180.2-3-7.12.8.8 200.2-4-7.12.5.8
    180.2-3-5.10.3.5 180.2-4-8.11.2.7 220.2-4-6.12.5.8 180.2-3-6.11.5.7 220.2-3-4.10.2.5 200.2-3-9.10.2.6 220.2-3-7.11.5.6 220.2-3-5.12.6.8 220.2-3-8.11.6.7 180.2-4-6.12.4.8 220.2-3-6.10.4.6 220.2-4-7.11.3.7 200.2-3-4.12.3.6
    200.2-4-8.11.2.7 180.2-3-8.10.3.6 200.2-3-7.12.8.7 180.2-3-9.10.2.6 180.2-3-5.11.3.5 200.2-4-6.12.5.8 200.2-3-6.10.3.6 220.2-4-8.11.2.7 220.2-4-7.12.5.8 220.2-3-4.10.3.6 180.2-3-7.11.5.6 220.2-3-9.12.6.7 200.2-3-5.10.4.6
    220.2-3-8.12.8.7 180.2-3-4.11.2.5 180.2-3-6.10.4.6 220.2-4-6.11.3.7 180.2-4-8.12.2.7 200.2-4-7.11.2.7 220.2-3-7.10.4.6 220.2-3-5.12.6.6 200.2-3-8.10.3.6 220.2-3-6.11.8.7 200.2-3-9.12.6.7 220.2-4-8.12.3.7 180.2-3-7.10.3.6
    180.2-3-8.11.4.6 200.2-3-5.12.5.8 200.2-3-6.11.5.7 220.2-3-8.10.3.6 180.2-3-9.11.5.7 180.2-4-8.12.4.8 220.2-3-5.11.6.6 200.2-3-9.12.8.8 180.2-3-6.11.4.6 200.2-3-7.11.5.6 180.2-3-5.11.5.7 200.2-3-8.11.4.6`,
};

function erzeuge(level: Level, rng: Rng): Draft {
  const teile = pick(rng, RAETSEL[level].split(/\s+/)).split("."), anteile = teile[1].split("-").map(Number) as [number, number, number], [ofen, , n, vorsprung, mitte] = teile.map(Number), kueche = 20;
  const brett: OfenBrett = { art: "ofen", ofen, kueche, anteile, abschnitte: n, vorsprung, ziele: level === 1 ? [{ nach: n, sorte: 2 }] : level === 2 ? [{ nach: n, sorte: 1 }] : [{ nach: mitte, sorte: 2 }, { nach: n, sorte: 1 }] };
  // alle Schaltpläne durchgehen (höchstens 4096), eine Kartoffel nach der anderen weitergerechnet
  const alle: number[][] = [], tiefer = (an: number[], t: number[]) => {
    const ziel = brett.ziele.find((z) => z.nach === an.length);
    if (ziel && !zielGilt(brett, ziel, t)) return;
    if (an.length === n) { alle.push(an); return; }
    for (const a of [1, 0]) tiefer([...an, a], t.map((w, k) => w + ((a ? ofen : kueche) - w) / anteile[k]));
  };
  tiefer([], [kueche, kueche, kueche]);
  // Musterlösung: so wenige Heizphasen wie möglich
  const phasen = (an: number[]) => an.filter((a, i) => a && !an[i - 1]).length, eigen = [...alle].sort((a, b) => phasen(a) - phasen(b))[0], stand = (an: number[]): OfenStand => ({ art: "ofen", an }), tag = (an: number[]) => an.flatMap((a, i) => (a ? [i + 1] : []));
  // Tipp 3: Stufe 1 und 2 das letzte Heizen, Stufe 3 die erste Heizphase
  const phase = (an: number[]) => { const von = an.indexOf(1), bis = an.indexOf(0, von); return Array.from({ length: bis - von }, (_, i) => von + i + 1); };
  const teil = (an: number[]) => (level < 3 ? `der Ofen in Abschnitt ${an.lastIndexOf(1) + 1} zum letzten Mal an.` : `der Ofen zuerst in ${phase(an).length > 1 ? "den Abschnitten" : "Abschnitt"} ${reihung(phase(an))} an, danach erst einmal aus.`);
  const { tipp, mehr } = tippDrei(alle, eigen, stand, (an) => `Bei jeder Lösung ist ${teil(an)}`, (an) => `Bei einer Lösung ist ${teil(an)}`);
  const grade = (t: readonly number[]) => SORTEN.map((s, k) => `die ${s} ${Math.round(t[k])} °C`).join(", "), durch = temperaturen(brett, Array(n).fill(1)).at(-1)!, meine = temperaturen(brett, eigen);
  const soll = level === 3 ? `Nach ${mitte * MINUTEN} Minuten soll die große Kartoffel mindestens ${vorsprung}\u00a0°C heißer sein als jede andere, nach ${n * MINUTEN} Minuten die mittlere.` : `Am Ende soll die ${SORTEN[level === 1 ? 2 : 1]} Kartoffel mindestens ${vorsprung}\u00a0°C heißer sein als jede andere.`;
  return knobelAufgabe({
    frage: `Schalte den Ofen alle 5 Minuten an oder aus. ${soll}`,
    regelzeile: `Der Ofen hat ${ofen}\u00a0°C, ausgeschaltet ${kueche}\u00a0°C. Alle 5 Minuten schrumpft der Unterschied zur Ofentemperatur um den Bruchteil an der Kartoffel.`,
    brett, loesung: stand(eigen), formeln: true, ablauf: { dauer: 3.6 },
    regeln: [{ r: "ofen.vorn" }],
    tipps: [
      "Lass den Ofen einmal die ganze Zeit an. Welche Kartoffel führt, und welche kühlt nach dem Ausschalten am schnellsten ab?",
      ["Erst muss genug Wärme in die große hinein. Danach müssen die anderen schneller abkühlen als sie.", "Die kleine verliert nur, wenn der Ofen zuletzt aus ist. Die große verliert nur, wenn sie wenig Zeit zum Aufheizen hatte.", "Bis zur ersten Prüfzeit braucht es eine Pause, in der die große vorn landet. Danach muss die mittlere die große noch einmal überholen, das geht nur mit Heizen."][level - 1],
      tipp,
    ], ...mehr,
    weg: [
      { titel: "Immer an", text: `Bleibt der Ofen an, ist die kleine immer vorn. Am Ende hätte ${grade(durch)}.` },
      { titel: "Pause", text: ["Nach dem Ausschalten fällt die kleine am schnellsten und die große am langsamsten. Darum braucht es am Ende eine Pause.", "Nach kurzem Heizen liegt die große noch weit zurück. Dann eine kurze Pause: Die kleine stürzt ab, die mittlere hält die Wärme besser.", "Damit die große vorn liegt, heizt man und wartet dann lange. Damit danach die mittlere vorn liegt, heizt man noch einmal und wartet nur kurz."][level - 1] },
      { titel: "Schaltplan", text: `So passt es: Der Ofen ist in ${tag(eigen).length > 1 ? "den Abschnitten" : "Abschnitt"} ${reihung(tag(eigen))} an.` },
      { titel: "Ergebnis", text: brett.ziele.map((z) => `Nach ${z.nach * MINUTEN} Minuten hat ${grade(meine[z.nach])}.`).join(" ") },
    ],
    ueberraschung: ["Beim Heizen ist die große die langsamste. Vorn liegt sie nur, weil sie auch beim Abkühlen die langsamste ist.", "Weder am schnellsten noch am langsamsten zu sein kann reichen, um vorn zu liegen. Es kommt nur auf den Zeitpunkt an.", "Mit einem einzigen Schalter lässt sich steuern, welche von drei Kartoffeln vorn liegt."][level - 1],
  });
}

export const qwachsDgl = raetselBlock("knobel-qwachs-dgl", erzeuge);
