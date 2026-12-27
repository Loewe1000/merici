// knobel-pyth-tripel: Der Floh. Sprünge mit fester Weite über das Gitter, zum Haus oder im Kreis über drei Blumen.
import { gleicherPunkt, knobelAufgabe } from "@schule/luecken/src/content/knobel";
import type { FlohBrett } from "@schule/luecken/src/content/knobel/art-floh";
import { laengenQuadrat, laengeText } from "@schule/luecken/src/content/knobel/laengen";
import type { Level, Rng } from "../../types";
import { zahlwort } from "../knobel-k5-raetsel/suche";
import { GITTER, ort, type P, punkte } from "../knobel-k7-raetsel/gitterpunkte";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { eintraege, spiegelung } from "./fassungen";

/**
 * Stufe 1 und 2: Sprungweite (0 = 5, 5 = √50, 8 = √65), Zahl der Sprünge, Start, Haus, Pfützen.
 * Stufe 3: Start, drei Blumen, Pfützen, dahinter mit Punkt getrennt je Rundweg seine Landepunkte (rückwärts gilt er auch)
 */
const RAETSEL: Record<Level, string> = {
  1: `03405290 03305101 03335257 03844393 03765521 03755682a6 03674617 03145327 03846347 03203263 03907164 03835140 03273564 03022336 03a58471 03a28376
    03456414 03240574 03936350 03556762 03120017 03917265 03416034 03576552 03756325a6 03866531 03a59367 03547541 03422392 03824393 03254696 03836414
    03859792 03241255 03223460 03845404`,
  2: `535021 534071 533001 543171 541151 542060 845081 841030 841232 841203 540220 542240 543250 841140 841131 841324 841322 841304 543135 541234 540224
    541252 543034 540141 540105 545052`,
  3: `6065155294.101552a265.2357521565 0084470534.0542478450 74a0506337.24501363a0 8253871666.4511165387 246374a037.501363a074 86945257.5257944481
    4564907195.4090642171 a0508497.5084479763 12811786.1743868155 95539087.4582875390 06322501.0151257532 2756a6a1.2256a6a164 80a46130.303561a454
    23516094.5714519460 84914165.3460659141 77a3467203.72469653a3 7121a764.2164a7a276 750454a4.410454a470 6546729196.2272464191 30a43580.3561a45480
    42760500.0500347176 44450782.0702458287 a500055542506286.55050043773471.55813105003471 02075786317394.07338357528636.0757a7a2528636.36868144075752
    834676331526427172.3376a265914146.3376a265919646 0531936243.00509367623631.31366267935055 03063732014656a3.37320643772753
    935672461267a6.50844146722256 8155a03631.5550a0a5623686 435630930613647285.80303501515693 0763202652.33762663207044 04171354244393.47135055121754
    923376662370a4.42763367246166 a2763356.65225693673376 4062837446a5.74313662673383 55268120.21266320704481`,
};

const dabei = (liste: readonly P[], p: P) => liste.some((q) => gleicherPunkt(p, q));
/** Alle Wege mit so vielen Sprüngen, die nirgends zweimal landen; ohne den Start */
function flohWege(b: FlohBrett): P[][] {
  const out: P[][] = [];
  const geh = (weg: P[]) => {
    const hier = weg[weg.length - 1], noch = b.spruenge - weg.length + 1;
    if (noch === 1) { if (laengenQuadrat(hier, b.ziel) === b.quadrat) out.push([...weg.slice(1), b.ziel]); return; }
    for (const p of GITTER) if (laengenQuadrat(hier, p) === b.quadrat && !dabei(weg, p) && !dabei(b.pfuetzen, p) && !gleicherPunkt(p, b.ziel)) geh([...weg, p]);
  };
  geh([b.start]);
  return out;
}
/** erlaubte Schritte zu einer Weite */
const SCHRITTE: Record<number, string> = { 25: "5 geradeaus oder 3 und 4 über Eck", 50: "5 und 5 über Eck oder 1 und 7 über Eck", 65: "1 und 8 über Eck oder 4 und 7 über Eck" };
const SUMMEN: Record<number, string[]> = { 25: ["3² + 4² = 5²"], 50: ["5² + 5² = 50", "1² + 7² = 50"], 65: ["1² + 8² = 65", "4² + 7² = 65"] };

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, eintraege(RAETSEL[level])), um = spiegelung(rng, 10, 7), [kopf, ...rund] = eintrag.split("."), lies = (s: string) => punkte(s).map(um), rundweg = level === 3;
  const [start, ...rest] = lies(rundweg ? kopf : kopf.slice(2)), quadrat = rundweg ? 25 : (parseInt(kopf[0], 36) + 5) * 5, spruenge = rundweg ? rund[0].length / 2 + 1 : Number(kopf[1]);
  const brett: FlohBrett = { art: "floh", xMax: 10, yMax: 7, start, ziel: rundweg ? start : rest[0], quadrat, spruenge, blumen: rundweg ? rest.slice(0, 3) : [], pfuetzen: rest.slice(rundweg ? 3 : 1) };
  const alle = rundweg ? rund.flatMap((s) => { const w = lies(s); return [[...w, start], [...w.reverse(), start]]; }) : flohWege(brett), eigen = alle[0], weite = laengeText(quadrat), n = zahlwort(spruenge);
  const erster = (w: P[]) => `Der erste Sprung landet auf ${ort(w[0])}.`, drei = tippDrei(alle, eigen, (w) => ({ art: "floh", punkte: w, merk: [] }), erster, (w) => `Bei einer Lösung landet der erste Sprung auf ${ort(w[0])}.`);
  const gerade = quadrat % 2 === 0, vorletzter = eigen[spruenge - 2];
  return knobelAufgabe({
    frage: `Der Floh springt immer genau ${weite} Kästchen weit. Bring ihn mit genau ${n} Sprüngen ${rundweg ? "zu allen drei Blumen und zurück nach Hause" : "zum Haus"}.`,
    regelzeile: `Er landet nur auf Gitterpunkten${brett.pfuetzen.length ? ", nie in einer Pfütze" : ""} und nie zweimal auf demselben Punkt.${rundweg ? " Nur nach Hause kommt er zurück." : ""}`,
    brett, formeln: true, ablauf: { dauer: Math.min(3.9, 0.7 + 0.45 * spruenge) }, regeln: [{ r: "floh.weg" }], loesung: { art: "floh", punkte: eigen, merk: [] },
    anzeige: [{ name: "Sprünge", wert: { m: "floh.spruenge" }, ziel: spruenge }, ...(rundweg ? [{ name: "Blumen", wert: { m: "floh.blumen" }, ziel: 3 }] : [])],
    tipps: [
      ["Der Floh kann auch schräg springen. Welche schrägen Sprünge sind genau 5 lang?", "Geradeaus geht hier nie. Welche schrägen Sprünge haben genau die richtige Länge?", "Von welchen Punkten aus erreicht der Floh eine Blume mit einem Sprung?"][level - 1],
      ["Es gilt 3² + 4² = 5². Schau vom Haus aus zurück, von wo der letzte Sprung kommen kann.", `Suche zwei Quadratzahlen, deren Summe ${quadrat} ist. Geh dann vom Haus aus rückwärts.`, "Merke dir alle Punkte, die einen Sprung vom Haus weg sind. Zwei davon gehören zu deinem Rundweg."][level - 1],
      drei.tipp,
    ],
    ...drei.mehr,
    weg: [
      { titel: "Erlaubte Sprünge", text: `Ein Sprung der Weite ${weite} geht ${SCHRITTE[quadrat]}.`, rechnung: SUMMEN[quadrat] },
      rundweg ? { titel: "Blumen verbinden", text: "Zu jeder Blume führt ein Sprung hin und einer weg. Dafür kommen nur wenige Punkte infrage, und das legt fast alles fest." }
        : { titel: "Vom Haus aus zurück", text: `Alle Punkte suchen, von denen ein Sprung zum Haus führt. Einer davon ist ${ort(vorletzter)}. Dann vom Start aus einen Weg dorthin suchen.` },
      { titel: "Eine Lösung", text: `Der Floh landet auf ${eigen.slice(0, -1).map(ort).join(", ")} und dann am Haus.` },
    ],
    ueberraschung: rundweg ? "Mit einer ungeraden Zahl von Sprüngen kommt dieser Floh nie wieder nach Hause."
      : gerade ? "Dieser Floh kommt nur auf jeden zweiten Punkt, egal wie oft er springt." : level === 1 ? "Auf den Punkt direkt neben dem Start kommt dieser Floh nie mit einer geraden Zahl von Sprüngen." : "Nach einer geraden Zahl von Sprüngen ist dieser Floh nie direkt neben seinem Start.",
  });
}

export const floh = raetselBlock("knobel-pyth-tripel", erzeuge);
