// knobel-qint-bilanz: Das Wehr. Der Seestand ist die Bilanz aus Zufluss und Abfluss. Wer den Zufluss aufsummiert, sucht nur noch einen Streckenzug mit
// wenigen Knicken zwischen zwei Kurven im Abstand eines vollen Sees.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { MONATE, seeJahr, stufenAus, type WehrBrett, wehrLoesungen } from "@schule/luecken/src/content/knobel/art-wehr";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, randInt } from "../util-knobel5";
import { oft, reihe } from "./oft";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// Stufe 2: zehn Zuflüsse, Fassung, Anfang (ab 10 Buchstaben). Solche Jahre sind selten, darum eine Liste; Stufe 1 und 3 sucht der Generator selbst.
const ZEHN = eintraege(`905882090186 129998002092 513996027984 800179293286 959017943084 820088883096 9230138999a8 109833198985 009889795185 954009958086 098640096182 965103099986 159900670983 690299400984 297803075582
  710990177183 922389715486 227912989982 699020983184 095870192982 739121898986 119581198986 101698120982 019791029382 919888008782 469800982085 018840027786 078005777782 089216307883 089712029482
  900677954184 009934405983 905900659386 039982109486 098810050983 920871801986 339991179483 905878028586 569006880192 797510107985 880609793097 089911783983 925104989985 934339771386 490200881085
  169991168786 832093920786 904380219997 881049988986 199100555082 940011958197 399997129683 730029901982 069900920883 559993089682 540098108784 139999234892 038811415983 007989008996 770179211886
  009881155982 199960032583 800108964084 981360319984 309800478385 199980478182 708691065982 076375009983 913088994282 900892988985 236999820682 914910987086 737480009885 922013098086 869701993884
  792114993285 800134899985 018991351784 923095606186 922039820586 910359770286 902168602486 289910106582 923129906486 812749108886 019992307694 088742409783 088971007794 974000937086 099330608882`);
const MONATE_JE = [8, 10, 12], HOECHSTENS = [6, 7, 7], VIELE = [8, 6, 4], WORT = ["", "einmal", "zweimal", "dreimal"], KNICK = ["", "einem Knick", "zwei Knicken", "drei Knicken"];

function rohes(level: Level, rng: Rng): { brett: WehrBrett; alle: number[][] } | null {
  let zufluss: number[], fassung: number, anfang: number;
  if (level === 2) { const z = ziffern(pick(rng, ZEHN)); zufluss = z.slice(0, 10); [fassung, anfang] = z.slice(10); }
  else { zufluss = Array.from({ length: MONATE_JE[level - 1] }, () => randInt(rng, 0, 9)); fassung = randInt(rng, 8, 14); anfang = randInt(rng, 2, fassung - 2); }
  if (Math.max(...zufluss) < 7 || Math.min(...zufluss) > 1 || (level === 3 && zufluss.reduce((a, b) => a + b, 0) < 36)) return null;
  const umstellungen = level === 3 ? randInt(rng, 2, 3) : level, brett: WehrBrett = { art: "wehr", zufluss, fassung, anfang, umstellungen, hoechstens: HOECHSTENS[level - 1], ...(level === 3 ? { ende: anfang } : {}), ...(level === 1 ? { sofort: true as const } : {}) };
  const alle = wehrLoesungen(brett, umstellungen, VIELE[level - 1] + 1);
  // nicht zu viele Lösungen, und mit einer Umstellung weniger geht es nicht
  return !alle.length || alle.length > VIELE[level - 1] || wehrLoesungen(brett, umstellungen - 1, 1).length ? null : { brett, alle };
}

function erzeuge(level: Level, rng: Rng): Draft {
  const { brett, alle } = oft(() => rohes(level, rng)), { zufluss, fassung, anfang, umstellungen } = brett, eigen = pick(rng, alle), stufen = stufenAus(eigen);
  const wann = (a: number[]) => stufenAus(a).slice(1).map(([m]) => `ab ${MONATE[m]}`).join(" und ");
  const drei = tippDrei(alle, eigen, (a) => ({ art: "wehr", stufen: stufenAus(a) }), (a) => `Du stellst das Wehr ${wann(a)} um.`, (a) => `Bei einer Lösung stellst du das Wehr ${wann(a)} um.`);
  let summe = anfang;
  const summen = zufluss.map((z) => (summe += z));
  return knobelAufgabe({
    frage: `Du darfst das Wehr am Stausee nur ${WORT[umstellungen]} umstellen. Der See darf nie überlaufen, und nie darf mehr abfließen, als darin ist.${level === 3 ? " Am Jahresende soll er so voll sein wie am Anfang." : ""}`,
    regelzeile: `Die Säulen zeigen den Zufluss je Monat. In den See passen ${fassung} Einheiten, am Anfang sind ${anfang} darin.`,
    brett, regeln: [{ r: "wehr.haelt" }], loesung: { art: "wehr", stufen }, formeln: true, ablauf: { dauer: level === 1 ? 2.4 : 3.8 },
    tipps: [
      "Welche Monate sind gefährlich? Such die Stelle, an der der See zuerst überläuft, und die, an der er zuerst leer wird.",
      level === 3 ? `Zeichne auf Papier, wie viel bis zu jedem Monat insgesamt da war, und dieselbe Linie um ${fassung} tiefer. Dein gesamter Abfluss läuft als Streckenzug dazwischen.`
        : `Schreib für jeden Monat auf, wie viel bis dahin insgesamt da war, der Anfang mitgezählt. Dein gesamter Abfluss darf nie größer sein und höchstens um ${fassung} kleiner.`,
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Zufluss aufsummieren", text: "Zähle zusammen, wie viel Wasser bis zu jedem Monatsende da war, der Anfang mitgezählt:", rechnung: [reihe(summen)] },
      { titel: "Zwei Grenzen", text: `Der gesamte Abfluss darf nie größer sein als diese Zahlen und nie um mehr als ${fassung} kleiner. Gleichmäßiger Abfluss ist dabei eine gerade Linie.` },
      { titel: "Streckenzug", text: `Mit ${KNICK[umstellungen]} passt zum Beispiel:`, rechnung: stufen.map(([m, a]) => `ab ${MONATE[m]}: ${a}`) },
      { titel: "Probe", text: "Der See steht dann am Monatsende auf:", rechnung: [reihe(seeJahr(brett, stufen).stand)] },
    ],
    ueberraschung: level === 1 ? "Mit einem festen Abfluss ohne Umstellen wäre es unmöglich gewesen." : level === 2 ? "Weniger als zweimal umstellen geht hier mit keiner Einstellung." : "Mit genau solchen Summenkurven hat man Talsperren geplant, lange bevor es Computer gab.",
  });
}
export const dasWehr = raetselBlock("knobel-qint-bilanz", erzeuge);
