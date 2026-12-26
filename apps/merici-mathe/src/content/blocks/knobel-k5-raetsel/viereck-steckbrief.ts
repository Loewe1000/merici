// knobel-geo-viereck-steckbrief: ein paar Punkte setzen, in denen sich mehrere besondere Vierecke verstecken.
import { knobelAufgabe, VIERECKE, vierecke, type Viereck, type Zelle } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock, sample } from "../util-knobel5";
import { bilder, gedreht, gleich, punkteIn, punktText } from "./felder";
import { reihe } from "./suche";

const FORM: Record<string, Viereck> = { Q: "quadrat", E: "rechteck", R: "raute", P: "parallelogramm", T: "trapez", D: "drachen" };
/** Gesuchte Formen (Q Quadrat, E Rechteck, R Raute, P Parallelogramm, T Trapez, D Drachen), dann das Bild: X fester Punkt, o Punkt einer Lösung */
export const PUNKTBILDER: Record<Level, string[]> = {
  1: bilder(`QT:...../oo.../XX.../...../o.... QT:..o.o/..X../..o.X/...../..... QT:...../...../...../...oo/..XXo QT:.X.o./....X/.o.o./...../..... QT:...X./X..o./...../...../o..o.
    QT:...../...../..o.X/.X.o./..o.. QD:...../.X.o./...../.o.o./....X QD:oo.../oX.../..X../...../..... QD:..X../.o.Xo/..o../...../..... QD:...../..oX./..oo./.X.../.....
    QD:...../o.X../...../o.X../...o. QD:...../...../..o../...Xo/...Xo QP:...../...oX/...oo/...X./..... QP:...../..X../.o.../o.o../.X... QP:o.o.X/...../X.o../...../.....
    QP:o..../..X../....X/.o.../...o. QP:...../...../..oX./..oX./..o.. QP:...../...oX/..ooX/...../..... ET:..o.X/...../..X../...../..o.o ET:...../...../...Xo/...../.X.oo
    ET:.X.../o..../...o./..o../...X. ET:o..../...../o..X./X..o./..... ET:..oX./...../...../...../o.Xo. ET:X..../...../..o.X/..o.o/..... EP:...../X..o./X..o./o..../.....
    EP:..o.X/...../...../o.o.X/..... EP:.o.X./.o.X./.o.../...../..... EP:.Xo../...../.Xoo./...../..... EP:..XX./...../...../..ooo/..... EP:X..../...../o..X./...../o..o.
    PD:....X/..X../.o.../..o../o.... PD:..o../o..../oX.../.X.../..... PD:..o../.o.o./...../...../..X.X PD:..o../.o..X/..X../....o/..... PD:o..o./....o/...../...../.X..X
    PD:X..o./...../...../o..../.o..X DT:...../..o../....X/X...o/..o.. DT:X..../....o/.o.../...../.X..o DT:o..X./...../..o../o..../..X.. DT:...X./....o/..o../...../.X..o
    DT:X.o../...../o..../...../..X.o DT:....o/.o.../...../.o.X./....X`),
  2: bilder(`QET:...../...../...../Xoo../ooX.. QET:...../..o.o/...../..X.o/..X.o QET:...../o..o./...../X..o./X..o. QET:.X.o./...../..o../.o.o./..X.. QET:...../..o../.o.X./..o.X/...o.
    QPD:o..X./...../...../o..o./.o..X QPD:.X.o./..o.o/...o./X..../..... QPD:....X/...../.oo../Xoo../..... QPD:...../.o.../....o/...oo/...XX QPD:..X../...../oo..o/...../..oX.
    EPD:..Xo./...o./o..../Xo.../..... EPD:...../X..o./o..oo/...X./..... EPD:...o./....X/...../oX.../.oo.. EPD:.o..o/X..../...../....X/o..o. EPD:X.o../X.oo./..o../...../.....
    EDT:.Xoo./...../...../.o.o./..X.. EDT:....o/...../o..X./...../X.oo. EDT:.Xo../...../.oo.X/...../..o.. EDT:..Xo./...../o...o/...../..oX. EDT:..X../...../.o..o/.o..X/..o..
    RDT:o..../...oX/...../.o.../X...o RDT:...X./.o.../...o./o.o../....X RDT:...../X..../..oX./.o.../o..o. RDT:...X./...../X.o.o/...../...oo RDT:...../.o.../...o./..o.X/.o..X
    RPD:...../...../..o../Xo..X/..oo. RPD:..o../o..XX/..o../o..../..... RPD:....X/.Xo../..oo./.o.../..... RPD:.XX../...../.o.oo/...../..o.. RPD:.o.../..Xo./..o../....o/....X
    RPT:...oo/...../.Xo.o/...../...X. RPT:...X./.oo../..o../o..../X.... RPT:.X.../...o./..o../...Xo/..o.. RPT:X..../..oX./o...o/..o../..... RPT:...../.X.../o..o./..o../.X..o`),
  3: bilder(`QEPD:...../Xoo../...../o.o../Xo... QEPD:o.X../...../o.o../...../X.o.o QEPD:.o..X/X.oo./.o..o/...../..... QEPD:...oo/...oo/....X/X..../.o... QEPD:....X/.o.o./o..../.X.o./..o..
    QRPD:o.o../..o.X/.o.../...o./....X QRPD:...../..o../o.o../o...X/X.o.. QRPD:..X../.o.o./..oo./..o../....X QRPD:.ooo./.oX../..o../X..../..... QRPD:..o../X...o/.oo../..Xo./.....
    ERPD:...../.oo../o..o./.Xo../....X ERPD:...../.oX../o...o/Xoo../..... ERPD:Xoo../...../oo.X./...../..o.. ERPD:o.o../...o./X..../.o.X./....o ERPD:.o.../X..../..oo./.Xo../...o.
    QER:.Xoo./...../.o.o./...../.oX.. QER:.o.../...X./o.o.o/..o.X/..... QER:...../...oo/..o.o/...Xo/.X... QER:.o.../...o./.Xo../....o/.oX.. QER:...../.X.../...o./o.o../o.X.o
    ERD:....o/.o.oX/...../...oX/o.... ERD:..o../X...o/..o../..o../o...X ERD:o.X../...o./o..../.o.../...Xo ERD:.X.../...../ooo../o..../.oX.. ERD:X.o.X/o...o/..o../...../..o..
    QRD:...../..o../X.o../o...o/X.o.. QRD:XXo../.o.o./..o../....o/..... QRD:....X/..o../.o.o./.oo../.X... QRD:o..../X..o./...../.o.../o..oX QRD:..o../X...o/..ooX/.o.../.....
    QERPDT:.o.../o.X../o.X../...o./.o... QERPDT:..Xo./X...o/..oo./.o.../..... QERPDT:.o.../o.o../X.o../...o./.X... QERPDT:...o./.XX../o...o/.oo../..... QERPDT:...../...o./.Xo../o...X/.oo..`),
};

const PUNKTE = { m: "punkte", alle: true }, ALLE = { m: "vierecke" };
const ein = (v: Viereck) => VIERECKE[v].ein, einen = (v: Viereck) => VIERECKE[v].einen;
/** „zu einem Drachen“, „zu einer Raute“ */
const zu = (v: Viereck) => `${v === "raute" ? "einer" : "einem"} ${VIERECKE[v].name}`;

function erzeuge(level: Level, rng: Rng): Draft {
  const [kuerzel, muster] = pick(rng, PUNKTBILDER[level]).split(":"), sucht = [...kuerzel].map((k) => FORM[k]), bild = gedreht(rng, muster);
  const fest = punkteIn(bild, "X"), dazu = punkteIn(bild, "o"), punkte = [...fest, ...dazu], n = punkte.length, alleSechs = sucht.length === 6;
  // je Form ein Viereck der Lösung, möglichst eines, das viele Punkte mit den vorigen teilt
  const funde = sucht.reduce<{ name: Viereck; ecken: Zelle[] }[]>((da, name) => {
    const benutzt = da.flatMap((f) => f.ecken), teilt = (e: Zelle[]) => e.filter((p) => benutzt.some((q) => gleich(p, q))).length;
    return [...da, vierecke(punkte, [name]).reduce((a, b) => (teilt(b.ecken) > teilt(a.ecken) ? b : a))];
  }, []);
  const mehrfach = punkte.filter((p) => funde.filter((f) => f.ecken.some((q) => gleich(p, q))).length > 1).length;
  const raute = funde.find((f) => f.name === "raute")?.ecken.filter((p) => dazu.some((q) => gleich(p, q))) ?? [];
  const nenne = level === 3 && raute.length >= 2 ? sample(rng, raute, 2) : sample(rng, dazu, level === 1 ? 1 : 2);
  return knobelAufgabe({
    frage: `Setze weitere Punkte, bis es ${fmt(n)} sind. Darin sollen ${alleSechs ? "alle sechs Vierecke" : reihe(sucht.map(ein))} stecken.`,
    regelzeile: "Die Ecken sind immer deine Punkte. Jedes Viereck zählt nur mit seinem genauesten Namen, ein Quadrat also nicht auch als Rechteck.",
    brett: { art: "punkte", xMax: 4, yMax: 4, gitter: "punkte", achsen: "zahlen", hoechstens: n - fest.length, fest: fest.map((bei) => ({ bei })), vierecke: { sucht } },
    regeln: [{ r: "soll", wert: PUNKTE, ziel: n, satz: "Es sind {ist} Punkte. Gesucht sind {soll}." }, { r: "vierecke" }],
    anzeige: [{ name: "Punkte", wert: PUNKTE, ziel: n }],
    loesung: { art: "punkte", punkte: dazu },
    tipps: [
      level === 1 ? "Ein Punkt darf zu beiden Vierecken gehören." : level === 2 ? "Zwei Vierecke dürfen sich sogar drei Punkte teilen." : "Eine Strecke darf hier Seite sein und dort Diagonale.",
      level === 1 ? `Baue erst ${einen(sucht[0])}. Welche drei Punkte passen schon zu ${zu(sucht[1])}?`
        : level === 2 ? "Bringe erst zwei der Vierecke in 5 Punkten unter. Suche dann den besten Platz für den letzten Punkt."
          : "Fang mit der Form an, für die es am wenigsten Möglichkeiten gibt." + (sucht.includes("trapez") ? " Trapeze entstehen oft von allein." : ""),
      `Eine Lösung hat ${nenne.length === 1 ? "einen Punkt" : "Punkte"} bei ${reihe(nenne.map(punktText))}.`,
    ],
    weg: [
      ...funde.map((f) => ({ titel: VIERECKE[f.name].name, text: `Die Ecken sind ${reihe(f.ecken.map(punktText))}.` })),
      { titel: "Gemeinsame Punkte", text: `${mehrfach === n ? "Alle" : fmt(mehrfach)} ${mehrfach === n ? `${fmt(n)} ` : ""}Punkte gehören hier zu mehreren Vierecken. Darum reichen ${fmt(n)} Punkte.` },
    ],
    ueberraschungen: alleSechs ? [{ text: "Mit 6 Punkten schafft das niemand. 7 ist das Beste." }] : [
      { text: `In deinen ${fmt(n)} Punkten stecken sogar {1} besondere Vierecke.`, wenn: [{ r: "mindestens", wert: ALLE, ziel: sucht.length + 1 }], werte: [ALLE] },
      { text: level === 1 ? "Vier Punkte, ein Viereck. Ein Punkt mehr, und schon sind es zwei." : `Einzeln hätten die ${sucht.length === 3 ? "drei" : "vier"} Vierecke ${fmt(4 * sucht.length)} Ecken. Dir reichen ${fmt(n)} Punkte.` },
    ],
  });
}

export const vieleVierecke = raetselBlock("knobel-geo-viereck-steckbrief", erzeuge);
