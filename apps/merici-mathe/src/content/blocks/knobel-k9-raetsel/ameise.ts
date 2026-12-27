// knobel-pyth-ameise: Zucker für die Ameise. Der kürzeste Weg über den Quader soll genau so lang sein wie verlangt oder so lang wie möglich.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type AmeiseBrett, hellePunkte, kuerzesterWeg, type Ort } from "@schule/luecken/src/content/knobel/art-ameise";
import type { Level, Rng } from "../../types";
import { merke, reihenfolgen } from "../knobel-k5-raetsel/suche";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** Quader (breit, tief, hoch), Ameisen (von links, nach hinten, nach oben), verlangte Längen. Jedes gibt es auch gedreht: bis zu sechs Fassungen. */
const RAETSEL: Record<Level, string> = {
  1: `
    245 104 5, 443 401 5, 255 104 5, 426 103 5, 642 401 5, 345 204 5, 543 402 5, 562 401 5, 436 204 5, 634 402 5, 535 303 5, 553 401 5, 553 402 5, 454 301 5, 445 103 5,
    266 104 5, 464 301 5, 455 302 5, 554 402 5, 554 301 5, 365 104 5, 465 303 5, 663 402 5, 466 204 5, 466 106 a, 845 800 a`,
  2: `
    335 000 035 55, 422 400 420 55, 323 003 023 55, 324 004 024 55, 324 000 004 55, 423 000 400 55, 626 006 620 55, 622 000 600 55, 523 500 520 55, 722 700 720 55,
    362 000 002 55, 362 300 360 55, 632 600 002 55, 326 000 006 55, 326 006 026 55, 533 500 003 55, 462 000 400 55, 363 300 360 55, 336 000 006 55, 633 000 600 55,
    832 000 800 55, 543 540 043 55, 823 800 820 55, 534 000 530 55, 652 650 052 55, 346 000 006 55, 364 004 064 55, 553 500 003 55, 824 004 820 55, 662 660 062 55,
    366 000 006 55, 664 000 004 aa, 836 000 006 aa, 746 700 006 a5, 566 000 006 aa, 846 000 800 aa`,
  3: `
    822 000, 822 002, 922 000, 922 100, 833 000, 833 003, 933 000, 933 100, 835 102, 844 000, 844 004, 547 201, 664 302, 556 201, 655 102, 944 100, 944 000, 854 402,
    845 102, 845 202, 674 302, 467 204, 557 202, 557 201, 755 202, 477 204, 855 302, 855 102, 567 201, 567 202, 765 102, 765 202, 675 102, 576 201, 677 301, 677 003`,
};
const DREHUNGEN = reihenfolgen([0, 1, 2]), SEITEN = ["links", "rechts", "vorn", "hinten", "unten", "oben"];

/** Quadrate der kürzesten Wege zu allen hellen Punkten, je Ameise */
const weiten = merke((quader: string, ameise: string) => { const q = ziffern(quader) as Ort, a = ziffern(ameise) as Ort; return hellePunkte(q).map((p) => kuerzesterWeg(q, a, p).quadrat); });
const kurz = (o: Ort) => o.join("");

/** Wo liegt der Zucker? */
function platz(q: Ort, [x, y, z]: Ort): string {
  const auf = [...(y === 0 ? ["Vorderseite"] : []), ...(z === q[2] ? ["Oberseite"] : []), ...(x === q[0] ? ["rechter Seite"] : [])];
  if (auf.length === 3) return "auf der Ecke, an der die drei hellen Seiten zusammenstoßen";
  if (auf.length === 2) return `auf der Kante zwischen ${auf.join(" und ")}`;
  if (z === q[2]) return `auf der Oberseite, ${x ? `${x} von links` : "ganz links"}`;
  return `auf der ${y === 0 ? "Vorderseite" : "rechten Seite"}, ${z ? `${z} hoch` : "ganz unten"}`;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const teile = pick(rng, RAETSEL[level].trim().split(/,\s+/)).split(" ").map(ziffern), d = pick(rng, DREHUNGEN), roh = teile[0];
  // die Ecke vorn oben rechts bleibt, die drei Richtungen von ihr aus tauschen die Plätze: helle Seiten bleiben hell
  const quader = d.map((i) => roh[i]) as Ort, dreh = (p: number[]): Ort => { const ab = [roh[0] - p[0], p[1], roh[2] - p[2]], neu = d.map((i) => ab[i]); return [quader[0] - neu[0], neu[1], quader[2] - neu[2]]; };
  const ameisen = teile.slice(1, level === 2 ? 3 : 2).map(dreh), laengen = level === 3 ? undefined : teile.at(-1)!, w = ameisen.map((a) => weiten(kurz(quader), kurz(a))), groesste = Math.max(...w[0]);
  const alle = hellePunkte(quader).filter((_, i) => (laengen ? laengen.every((l, k) => w[k][i] === l * l) : w[0][i] === groesste)), eigen = alle[0], [a, b] = laengen ?? [0, 0];
  const brett: AmeiseBrett = { art: "ameise", quader, ameisen, ...(level === 2 ? { namen: ["Lea", "Ben"] } : {}), ...(laengen ? { laengen } : {}) };
  const drei = tippDrei(alle, eigen, (zucker) => ({ art: "ameise", zucker }), (o) => `Der Zucker liegt ${platz(quader, o)}.`, (o) => `Bei einer Lösung liegt der Zucker ${platz(quader, o)}.`);
  const wege = ameisen.map((o) => kuerzesterWeg(quader, o, eigen)), ueber = (i: number) => wege[i].seiten.map(([x, y]) => SEITEN[2 * x + y]).join(", ").replace(/, ([^,]+)$/, " und $1");
  return knobelAufgabe({
    frage: level === 1 ? `Lege den Zucker so, dass der kürzeste Weg der Ameise genau ${a} Kästchen lang ist.`
      : level === 2 ? (a === b ? `Lea und Ben sind Ameisen. Lege den Zucker so, dass für beide der kürzeste Weg genau ${a} Kästchen lang ist.` : `Lea und Ben sind Ameisen. Lege den Zucker so, dass Leas kürzester Weg genau ${a} Kästchen lang ist und Bens genau ${b}.`)
        : "Lege den Zucker so, dass die Ameise auf ihrem kürzesten Weg möglichst weit krabbeln muss.",
    regelzeile: `Zucker nur auf die hellen Seiten. ${level === 2 ? "Die Ameisen dürfen" : "Die Ameise darf"} überall krabbeln, auch unten und hinten.`,
    brett, regeln: level === 3 ? [{ r: "ameise.weit", weiter: true, quadrat: groesste }] : [{ r: "ameise.laenge" }], loesung: { art: "ameise", zucker: eigen }, formeln: true, ablauf: { dauer: 3.4 },
    tipps: [
      ["Klapp eine Seite in Gedanken flach an die nächste. Wie sieht der Weg dann aus?", "Beginne mit einer Ameise. Welche Punkte passen für sie?", "Ist die Ecke gegenüber wirklich am weitesten weg? Probiere auch Punkte daneben."][level - 1],
      ["Such zwei Quadratzahlen, deren Summe das Quadrat der Länge ist. So weit geht es auf den flachen Seiten in die eine und in die andere Richtung.", "Such für jede Ameise die passenden Punkte auf den flach geklappten Seiten. Gesucht ist der gemeinsame Punkt.", "Zur Ecke führen mehrere verschieden lange Wege, der kürzeste zählt. Rücke den Zucker so, dass die Wege etwa gleich lang werden."][level - 1],
      drei.tipp,
    ],
    ...drei.mehr,
    weg: [
      ["Länge zerlegen", "Eine Ameise nach der anderen", "Von der Ecke weg"].map((titel, i) => ({ titel, text: ["Das Quadrat der Länge als Summe von zwei Quadratzahlen schreiben. Auch 0 ist erlaubt.", "Für Lea alle Punkte mit der richtigen Länge suchen, dann dasselbe für Ben.", "Zur Ecke gegenüber gibt es Wege über verschiedene Seiten, einer davon ist eine Abkürzung. Der Zucker muss von ihr wegrücken, bis ein anderer Weg der kürzeste wird."][i] }))[level - 1],
      { titel: "Flach klappen", text: `Auf flachen Seiten ist der Weg gerade. ${ameisen.map((_, i) => `${level === 2 ? ["Lea", "Ben"][i] : "Er"} läuft über ${ueber(i)}.`).join(" ")}` },
      { titel: "Der Zucker", text: `Er liegt ${platz(quader, eigen)}. Prüfe, ob kein anderer Klappweg kürzer ist.`, rechnung: wege.map((q) => { const l = Math.sqrt(q.quadrat); return Number.isInteger(l) ? `√${q.quadrat} = ${l}` : `√${q.quadrat} ≈ ${(Math.round(l * 10) / 10).toString().replace(".", ",")}`; }) },
    ],
    ueberraschung: ["Auf einem Quader ist der kürzeste Weg erst gerade, wenn man die Seiten flach auseinanderklappt.", "Je nachdem, wie man die Seiten aufklappt, entsteht ein anderer gerader Weg, und nur der kürzeste zählt.", "Zu jeder Ecke des Quaders hätte es die Ameise kürzer als zu deinem Zucker."][level - 1],
  });
}

export const ameise = raetselBlock("knobel-pyth-ameise", erzeuge);
