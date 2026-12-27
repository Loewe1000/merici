// Knobelaufgabe „Glatt gebügelt“ (knobel-k11-kombi): Krumme Graphen übereinanderlegen, bis die Summe gerade ist. Lage und Neigung einer Karte sind egal,
// nur ihre Biegung zählt: links + rechts − 2 · Mitte. Je Eintrag die Höhen (+ 4) aller Karten bei x = −2 bis 2, dazu Spiegelbilder in beiden Richtungen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { biegung, type GraphenBrett, type GraphenStand, kartenAuf, kartenName, krumm, summeVon } from "@schule/luecken/src/content/knobel/art-graphen";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { teilTipp } from "../knobel-k10-raetsel/teil-tipp";

const LISTE = [
  "86556.03430.06860.04664.36763.11247.37861 66530.67764.26750.52125.24554.06860.37861 42248.83126.51027.82028.20026.67764.56653 15775.16873.11247.65568.14541.06860.03430 82028.10013.36763.83126.31001.72015.22358 77641.82028.62138.63236.02332.84224.85458 63100.83126.15775.51027.43346.82028.10013 47874.03430.10013.85322.06860.57751.05762 22358.36763.16873.26750.06860.04664.53223 83126.82028.51027.47874.85322.32235.31001 82028.31137.52125.51027.24554.85458.78875 63236.77641.37861.14677.13443.06860.26750 05762.22358.46640.10013.26750.06860.36763 52125.82028.72015.51027.63236.25788.02332 06860.74211.36763.57751.16873.75445.46640 68862.21124.64334.46640.47874.26750.06860 05762.14677.34431.37861.24554.31137.06860 82028.72015.20026.73113.77641.34431.51027 04664.15775.54457.68862.06860.22358.16873 24554.72015.34431.84224.82028.42248.73113 42112.06860.26750.25652.26886.85322.04664 06860.57887.63236.26750.03566.37861.13443 83126.20026.56653.62138.63236.82028.03566 05762.03430.31001.54457.06860.15775.68862 83126.62002.78875.82028.23320.74347.84224 82028.63236.66530.62138.78875.62002.31137 64334.31001.83126.57751.43346.72015.82028 57887.84224.62002.83126.41014.82028.25788",
  "55541.61026.44660.78631.03552.46762.38635 04664.06644.85566.87302.54551.82366.62138 50483.12575.70265.08408.54673.33441.62570 78537.75431.77885.03336.63222.42464.70265 23780.51243.38513.64672.17525.57521.43102 31353.84332.74563.24324.82460.38757.36317 72137.52111.23334.17863.48648.40146.76787 01464.12561.31015.43116.64104.26534.03106 77763.81484.01450.24310.17525.02210.46668 76327.32681.34445.03782.11017.55311.35787 44214.11233.48620.50375.84210.30011.84116 61012.11003.06414.42450.27416.50483.42342 74577.74563.14447.80480.43562.65676.57643 45786.24338.65202.42464.83234.35543.18745 60360.31353.75661.13105.74225.03336.02440 56531.03458.76205.42126.27740.25544.41460 10365.62354.33117.17417.66328.74685.85674 21584.87532.23550.62016.43684.38405.23104 83586.50375.80250.10365.42126.07850.85106 74671.72001.24540.13781.30485.77533.20242 51365.63560.27402.57657.67520.81484.71485 52233.38513.26426.16535.53575.74685.65202 11125.22236.82474.01478.52247.26872.33211 27862.03660.47630.42220.55203.42478.83342 64212.34323.06766.40132.81268.18407.70251 46884.42356.50253.61364.61120.54551.46316 41474.03660.57535.41028.16413.07756.82122 07742.32221.65446.10243.56301.15437.35313",
  "11341.38513.31123.71025.16873.45786.83464.25328 50361.18515.34553.85458.37307.00028.82582.04772 42248.07404.35787.87640.02576.07648.70157.72461 08624.87546.50131.00258.86664.53223.00244.15775 02562.80372.35313.42586.26412.70265.37307.06414 47658.20378.44782.18407.40376.05438.40268.14785 87316.81010.71363.48404.67764.03552.46410.86772 67778.01248.13227.16873.80156.20148.13781.17647 04420.84440.85336.12683.36655.30241.74117.36303 68632.75445.82258.03444.22452.47860.74347.77411 35313.72367.05668.83018.16873.04326.32451.53683 36763.67778.06644.53331.64564.65784.55217.72137 36411.34201.23226.14677.71255.62246.45650.34553 70251.67426.22466.28622.23334.02684.24338.30011 25788.05668.57765.85336.06522.60158.83234.01450 02670.81146.06644.77763.85782.65108.15667.87438 42234.53237.33563.26764.64212.28758.42680.86326 55785.83018.75445.26764.32451.65784.64226.07634 13321.82136.22452.74671.16413.64104.44322.13443 88874.43238.41352.57305.64456.51473.58511.47874 46654.27538.51027.03660.12101.42464.63682.76327 16521.77763.37861.63236.81146.84332.35773.44106 02562.62476.20148.61120.81484.08408.07418.16873 40240.75783.60144.47536.26304.57427.35557.02684 51365.42220.18637.14447.73465.76205.13321.11571 22560.01018.15653.71025.60374.77655.02332.08638 64550.32343.06536.81146.26778.51135.84210.07620 31123.26656.52233.18407.34661.63222.14677.81240",
];
const minus = (x: number) => String(x).replace("-", "−"), namen = (l: readonly number[]) => l.map(kartenName).join(", ");

function erzeuge(level: Level, rng: Rng): Draft {
  const seite = coin(rng), kopf = coin(rng), zwei = level === 3;
  const karten = shuffle(rng, pick(rng, LISTE[level - 1].split(" ")).split(".").map((k) => { const h = [...k].map((z) => (Number(z) - 4) * (kopf ? -1 : 1) || 0); return seite ? h.reverse() : h; })), n = karten.length;
  const brett: GraphenBrett = { art: "graphen", karten, stapel: zwei ? 2 : 1 }, gerade = (l: number[]) => l.length > 0 && !krumm(summeVon(brett, l));
  // alle Auswahlen; bei zwei Stapeln liegt Karte A auf Stapel 1
  const alle = Array.from({ length: 2 ** n }, (_, z): GraphenStand => ({ art: "graphen", liegt: karten.map((_, i) => ((z >> i) & 1 ? 1 : zwei ? 2 : 0)) })).filter((s) => (!zwei || s.liegt[0] === 1) && gerade(kartenAuf(s, 1)) && (!zwei || gerade(kartenAuf(s, 2))));
  const eigen = pick(rng, alle), { tipp, mehr } = teilTipp(rng, alle, eigen, (s) => s, (s) => (zwei ? [1, 2].flatMap((st) => kartenAuf(s, st).flatMap((x, i, l) => l.slice(i + 1).map((y) => `liegen die Karten ${kartenName(x)} und ${kartenName(y)} auf demselben Stapel`))) : kartenAuf(s, 1).map((i) => `gehört Karte ${kartenName(i)} dazu`)));
  const MESSEN = "Höhe eins links + Höhe eins rechts − 2 · Höhe hier";
  return knobelAufgabe({
    frage: zwei ? "Lege alle acht Karten auf zwei Stapel. Auf jedem Stapel soll die Summe eine gerade Linie sein." : "Lege Karten übereinander, bis ihre Summe eine gerade Linie ist. Die Linie darf auch schräg sein.",
    regelzeile: `Beim Übereinanderlegen werden die Höhen an jeder Stelle addiert.${zwei ? " Kein Stapel bleibt leer." : ""}`,
    brett, regeln: [{ r: "graphen.gerade" }], loesung: eigen, formeln: true, ablauf: { dauer: 3.8 },
    tipps: [
      "Lege in Gedanken eine schräge gerade Linie auf eine Karte. Was ändert sich an der Kurve, was bleibt?",
      `Nur die Biegungen zählen, sie müssen sich aufheben. Miss sie ${level === 1 ? "zum Beispiel bei 0" : "bei −1, 0 und 1"}:\n${MESSEN}`,
      tipp,
    ], ...mehr,
    weg: [
      { titel: "Was egal ist", text: "Eine gerade Linie dazuzulegen kippt oder hebt eine Kurve nur. Für das Ergebnis zählt allein, wie stark sich jede Karte biegt." },
      { titel: "Biegung messen", text: `So misst man die Biegung an einer Stelle:\n${MESSEN}` },
      { titel: "Alle Karten", text: `${level === 1 ? "Bei Parabeln ist sie überall gleich. Die Biegungen aller Karten" : "Die Biegungen an den Stellen −1, 0 und 1"}:\n${karten.map((k, i) => `${kartenName(i)}: ${(level === 1 ? [biegung(k)[1]] : biegung(k)).map(minus).join(", ")}`).join("\n")}` },
      { titel: "Aufheben", text: zwei ? `Auf jedem Stapel müssen sie sich aufheben. So passt es:\nStapel 1: ${namen(kartenAuf(eigen, 1))}\nStapel 2: ${namen(kartenAuf(eigen, 2))}` : `Sie müssen sich aufheben. So passt es:\n${namen(kartenAuf(eigen, 1))}` },
      ...(level > 1 ? [{ titel: "Dazwischen", text: "Zwischen den Stellen stimmt es auch. Alle Karten haben höchstens Grad 3, und so eine Funktion ist durch vier Stellen schon festgelegt." }] : []),
    ],
    ueberraschung: ["Krumm und krumm kann gerade ergeben. Die Zahlen vor x² heben sich auf, alles andere ist egal.", "Auch S-Kurven lassen sich glatt bügeln. Die Zahlen vor x³ und die vor x² heben sich auf, alles andere ist egal.", `Von 127 Aufteilungen ${alle.length === 1 ? "klappt nur diese eine" : `klappen nur ${alle.length === 2 ? "zwei" : alle.length}`}. Alle acht Karten auf einem Stapel wären übrigens auch gerade.`][level - 1],
  });
}

export const gebuegelt = raetselBlock("knobel-k11-kombi", erzeuge);
