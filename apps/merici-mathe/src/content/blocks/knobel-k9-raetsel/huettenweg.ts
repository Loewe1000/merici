// knobel-trig-steigung: Der Weg zur Hütte. Von Höhenlinie zu Höhenlinie, nicht zu steil und nicht zu lang.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { wanderwege, type WanderwegBrett } from "@schule/luecken/src/content/knobel/art-wanderweg";
import type { Level, Rng } from "../../types";
import { ort, type P, punkte, ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { eintraege, spiegelung } from "./fassungen";

/**
 * Art des Hangs, doppelte Höchstlänge (zwei Stellen). Stufe 1 und 2: x von Start und Hütte, Lage der Linien, zwei Seen (links, unten, rechts, oben).
 * Stufe 3: Start, Hütte, dann mit Punkt getrennt vier Ringe von außen nach innen
 */
const RAETSEL: Record<Level, string> = {
  1: `00w410135 10v840146 212710124 212390135 10w520124 211830346 10w360145 00zaa0125 10x270456 10y550245 313290137 10w270135 00u420156 211720126 215a10126
    00s620236 10w820367 00w280256 211390456 40o7a0234 10x070345 10v510267 310810234 10v150126 40m150134 40r820235 10v590467 10ua30256 40r990467 50q690357
    50n860135 40p8a0247 40m560346 50k250124 50p480237 10q260347
    00u710157 00s500147 40m530136 10u930124 00y9a0146 212830157 00v340367 00w630135 30y740347 50r220135 00w700347 10t000156 10u720236 10u660147
    40k550356 313370367 10v520257 10r5a0456 40q000234 40p6a0137 312190124 213810237 3110a0156 40o760124 40l740235 50p720467`,
  2: `01ga001367356672a3 110900234520510334 50ua60236772a32052 510110356730622446 10z4004567638582b3 40x850124681a20224 40u760234783b56193
    110500126723450032 015120345612330325 0109903567113383a4 014430123755861435 50w800245761920022 011a70156743650224 112140234771a26091
    112900125742730233 50s3801247133473a5 10y290124715364567 010aa0125614451244 016050145613344162 40u340123780a26586 40r3102567224485b6
    40w840145713354566 40u220125712334264 40v000125674a52345 50s3701567709173a4 510820123713456596 50u2401257133571a3 50w9101347123481b2
    1138701267032483b5 112870346701227596 40s530256786a73163 50t050145781a31547 10ya10256786b70123 10y600123736672445 00z1404567062781b3
    50r2a0146702242142
    40t160125702233355 40v890146733550526 10z960126705370223 00z050156716470425 50u750234581a25172 117a60135781a385a6 40t9a0134583a41041
    415920124751720436 217320456750810133 50u580145721537394 40s650123620412445 50r260256781a20627 50s920136772930426 40t640156704262243
    1134a0123604266586 0146a0125763957091 50s700456780a15677 50s150234786a70324 00y100346730516182 112700356771a26394 21b200345780a10536
    011450345665965072 011670234680a185a6 10y5601456416285a6 012030145673a470a2 1108001457567782a4`,
  3: `50r0073.0090a1a6971706.1191962615.227283847525.33737434 50n2073.2090a1a5870702.21919586261512.22728384753524.33737434
    50p9033.10a0a7270501.11819295863614.32828475352423.33737434 60pa744.10a0a70701.218192961612.328285352423.33737434
    50p9734.1080a2a697270501.118192962615.2282853524.33737434 60n2073.2080a2a587170602.2181929476361412.228284753524.43737444
    50n2073.0080a2a72705.118192962615.22728384753524.33737434 60n8734.20a0a587270502.3181929586261513.327283852523.33737434
    50n2774.1080a2a5870701.21719395861612.32728384752523.43737444 60n2774.2090a1a587270502.3181929586261513.327283852523.33737434
    60n8033.1090a1a587270501.119194762615.328284752523.33737434 60p0063.0090a1a707.11919616.2272838525.33737434
    50n2073.0090a1a707.1191962615.2272838525.33737434 60n2774.10a0a697170601.21819296261512.2272838525.33737434
    50n7744.10a0a6970701.3191961613.427283853533.43737444 60n4073.10a0a587170601.21919476261512.228284753524.33737434
    60n2774.1080a2a7170601.31819295861613.3282852523.33737434 60n9043.10a0a587170601.119195863614.428285453433.43737444
    60q0774.1090a1a70701.21719396361412.427283853533.43737444 60q0073.00a0a58707.21919476261512.327283847535.53737454
    60l3073.00a0a5872705.2181929586261512.2272838525.33737434 60n1063.10a0a697270501.119195862615.22728384753524.43737444
    50l7033.1080a2a6970701.11819294762615.32828475352423.33737434 60l3774.00a0a5871706.21919586261512.327283852523.33737434
    60l7033.00a0a69707.21819296361412.2282853524.33737434 60n1063.10a0a7270501.21919586361412.228284753524.43737444
    60l3774.1080a2a697270501.11719395862615.327283852523.33737434 50l3073.0080a2a69707.21819296261512.2282847525.33737434
    60l7734.1090a1a587170601.31719395861613.327283852523.33737434 50n1764.2080a2a7170602.218192961612.3282852523.33737434
    60l2764.0090a1a71706.217193961612.327283852523.33737434 50l7033.1090a1a587270501.119195862615.2282847525.33737434`,
};
/** Höhe je Linie in m, erlaubte Steigung in % */
const HANG: [number, number][] = [[40, 10], [100, 25], [100, 20], [50, 10], [30, 10], [60, 20], [50, 20]];
/** so viel länger ist die echte Straße als der Strich auf der Karte */
const LAENGER: Record<number, string> = { 10: "0,5", 20: "2", 25: "3" };

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, eintraege(RAETSEL[level])), [hoehe, prozent] = HANG[Number(eintrag[0])], hoechstens = parseInt(eintrag.slice(1, 3), 36) / 2, um = spiegelung(rng, 10, 7, level === 3), [kopf, ...rest] = eintrag.slice(3).split(".");
  const z = ziffern(kopf), n = level + 3, linien = z.slice(2, 2 + n), paar = (a: number[], b: number[]) => { const [p, q] = [um(a), um(b)]; return [Math.min(p[0], q[0]), p[1], Math.max(p[0], q[0]), q[1]] as [number, number, number, number]; };
  const brett: WanderwegBrett = {
    art: "wanderweg", xMax: 10, yMax: 7, hoehe, prozent, hoechstens,
    ...(level === 3 ? { ringe: rest.map((r) => punkte(r).map(um)), start: um(z.slice(0, 2)), huette: um(z.slice(2, 4)) } : { linien, start: um([z[0], 0]), huette: um([z[1], linien[n - 1]]) }),
    ...(level === 2 ? { seen: [2 + n, 6 + n].map((i) => paar(z.slice(i, i + 2), z.slice(i + 2, i + 4))) } : {}),
  };
  const alle = wanderwege(brett) as P[][], eigen = alle[0], stuecke = eigen.length + 1, noetig = hoehe / prozent, wo = level === 3 ? "direkt vor der Hütte" : "auf der zweiten Linie von oben", letzter = (w: P[]) => ort(w[w.length - 1]);
  const drei = tippDrei(alle, eigen, (w) => ({ art: "wanderweg", punkte: w }), (w) => `Es geht ${wo} durch ${letzter(w)}.`, (w) => `Bei einer Lösung geht es ${wo} durch ${letzter(w)}.`);
  return knobelAufgabe({
    frage: level === 3 ? `Der Berg ist steil. Führe den Weg von Linie zu Linie zur Hütte: kein Stück steiler als ${prozent} %, der ganze Weg höchstens ${fmt(hoechstens)} Kästchen lang.` : `Führe den Weg von Linie zu Linie bis zur Hütte. Kein Stück darf steiler als ${prozent} % sein, der ganze Weg höchstens ${fmt(hoechstens)} Kästchen lang.`,
    regelzeile: `Ein Kästchen ist 100 m breit. Von Linie zu Linie steigt es um ${hoehe} m.${["", " Der Weg darf keinen See berühren.", " Dazwischen darf der Weg keine Linie kreuzen."][level - 1]}`,
    brett, formeln: true, ablauf: { dauer: Math.min(3.8, 0.8 + 0.7 * stuecke) }, regeln: [{ r: "wanderweg.geht" }], loesung: { art: "wanderweg", punkte: eigen },
    anzeige: [{ name: "Weg in Kästchen", wert: { m: "wanderweg.laenge" }, ziel: `bis ${fmt(hoechstens)}` }],
    tipps: [
      ["Wo die Linien dicht liegen, ist es geradeaus nach oben zu steil. Wie wird derselbe Anstieg flacher?", "Wo lassen die Seen Platz für eine Kehre?", "Auf welcher Seite des Bergs ist Platz für eine Kehre?"][level - 1],
      ["Rechne aus, wie weit du bis zur nächsten Linie mindestens gehen musst. Achte auf das schräge Stück im Gitter.", "Bestimme den Mindestabstand von Linie zu Linie. Plane dann von beiden Enden und triff dich in der Mitte.", "Rechne aus, wie weit du bis zur nächsten Linie mindestens gehen musst. Geh lieber am Hang hin und zurück als um den Berg herum."][level - 1],
      drei.tipp,
    ],
    ...drei.mehr,
    weg: [
      { titel: "Mindestabstand", text: `${hoehe} m Anstieg bei ${prozent} % brauchen ${fmt(noetig * 100)} m Weg auf der Karte. Jedes Stück muss also mindestens ${fmt(noetig)} Kästchen lang sein.`, rechnung: [`${hoehe} : ${fmt(prozent / 100)} = ${fmt(noetig * 100)}`] },
      { titel: "Von der Hütte zurück", text: ["Auf jeder Linie gibt es nur wenige Punkte, die weit genug weg sind. Von oben und von unten her bleiben noch weniger.", "Vom Start und von der Hütte aus sucht man die Punkte, die weit genug weg sind und die man ohne See erreicht.", "Von der Hütte aus sucht man rückwärts die Punkte, die weit genug weg sind und nicht hinter einer Linie liegen."][level - 1] },
      { titel: "Kehren legen", text: `Am Hang hin und zurück bleibt der Weg kurz. Er geht zum Beispiel durch ${eigen.map(ort).join(", ")}.` },
    ],
    ueberraschung: level === 2 ? `Bis zur Hütte sind es ${hoehe * stuecke} m Höhe. Geradeaus zur Hütte läge die Steigung im Schnitt bei etwa ${fmt(Math.round((hoehe * stuecke) / Math.hypot(brett.start[0] - brett.huette[0], brett.start[1] - brett.huette[1])))} %.`
      : `Bei ${prozent} % Steigung ist die echte Straße nur etwa ${LAENGER[prozent]} % länger als der Strich auf der Karte.`,
  });
}

export const huettenweg = raetselBlock("knobel-trig-steigung", erzeuge);
