// knobel-flaeche-fliesen: aus einer festen Ecke und drei Punkten eine Platte aufspannen, die genau so viele Kästchen groß ist wie bestellt.
// Mit geraden Seiten geht es nie. Das Wort „schief“ kommt erst in Tipp 2 vor.
import { flaeche, hatGeradeSeite, knobelAufgabe, type Zelle } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock, retry } from "../util-knobel5";
import { gleich } from "./felder";
import { merke } from "./suche";

/**
 * Ecken aller schiefen Quadrate (oder Rechtecke, die keine Quadrate sind) mit dieser Größe im Gitter von 0 bis max. Eine Kante geht a zur Seite
 * und b nach oben, die andere steht im rechten Winkel dazu und besteht aus m gleichen Schritten.
 */
export const platten = merke((max: number, form: "quadrat" | "rechteck", groesse: number): { ecken: Zelle[] }[] => {
  const out: { ecken: Zelle[] }[] = [], teiler = (x: number, y: number): number => (y ? teiler(y, x % y) : x);
  for (let a = 1; a <= max; a++) for (let b = 1; b <= max; b++) {
    const g = teiler(a, b);
    for (let m = 1; m <= max; m++) {
      if (m === g ? form !== "quadrat" : form !== "rechteck") continue;
      const u: Zelle = [a, b], v: Zelle = [(-b / g) * m, (a / g) * m];
      for (let x = 0; x <= max; x++) for (let y = 0; y <= max; y++) {
        const ecken: Zelle[] = [[x, y], [x + u[0], y + u[1]], [x + u[0] + v[0], y + u[1] + v[1]], [x + v[0], y + v[1]]];
        if (ecken.every((p) => p.every((q) => q >= 0 && q <= max)) && flaeche(ecken) === groesse && !hatGeradeSeite(ecken)) out.push({ ecken });
      }
    }
  }
  return out;
});

const BESTELLT: Record<Level, readonly [max: number, form: "quadrat" | "rechteck", groesse: number][]> = {
  1: [[4, "quadrat", 2], [4, "quadrat", 5], [4, "quadrat", 5], [4, "quadrat", 8]],
  2: [[6, "quadrat", 10], [6, "quadrat", 13], [6, "quadrat", 17], [6, "quadrat", 18], [6, "quadrat", 20]],
  3: [[6, "rechteck", 4], [6, "rechteck", 6], [6, "rechteck", 8], [6, "rechteck", 10], [6, "rechteck", 12], [6, "rechteck", 16], [7, "quadrat", 25]],
};

function erzeuge(level: Level, rng: Rng): Draft {
  const [max, form, groesse] = pick(rng, BESTELLT[level]), alle = platten(max, form, groesse);
  // höchstens vier Platten mit dieser festen Ecke
  const { ecken, fest } = retry(() => {
    const platte = pick(rng, alle).ecken, ecke = pick(rng, platte);
    return alle.filter((q) => q.ecken.some((e) => gleich(e, ecke))).length <= 4 ? { ecken: platte, fest: ecke } : null;
  });
  const rechteck = form === "rechteck", Form = rechteck ? "Rechteck" : "Quadrat";
  // Schritte der beiden Kanten, die kürzere zuerst, jeweils die größere Zahl zuerst
  const kanten = [1, 3].map((i) => [Math.abs(ecken[i][0] - ecken[0][0]), Math.abs(ecken[i][1] - ecken[0][1])]).sort((p, q) => p[0] + p[1] - q[0] - q[1]);
  const [seitwaerts, hoch] = kanten[0], [a, b] = [Math.max(seitwaerts, hoch), Math.min(seitwaerts, hoch)];
  // Baustein: das kleinste schiefe Quadrat, das in beide Kanten passt
  const [p, q] = [1, 2, 3, 4, 5].flatMap((k) => (a % k === 0 && b % k === 0 ? [[a / k, b / k]] : [])).at(-1)!, baustein = p * p + q * q, anzahl = groesse / baustein;
  const aussen = (a + b) * (a + b);
  const schritt = `Von einer Ecke zur nächsten geht es ${fmt(a)} zur Seite und ${fmt(b)} nach oben oder unten.`;
  return knobelAufgabe({
    frage: `Eine Ecke liegt schon. Setze drei Punkte dazu, sodass ein ${Form} entsteht, das so groß ist wie ${fmt(groesse)} Kästchen.`,
    regelzeile: `${rechteck ? "Es darf kein Quadrat sein. " : ""}${level === 3 ? "Keine Seite darf auf einer Gitterlinie liegen." : "Die Ecken liegen auf Gitterpunkten."}`,
    brett: { art: "punkte", xMax: max, yMax: max, achsen: "zahlen", hoechstens: 3, figur: "zusammen", fest: [{ bei: fest }] },
    regeln: [{ r: "platte", form, flaeche: groesse, ...(level === 3 ? { ohneGitter: true } : {}) }],
    anzeige: [{ name: "Fläche", wert: { m: "flaeche" }, ziel: groesse }, { name: "Form", wert: { m: "form" }, breit: true }],
    loesung: { art: "punkte", punkte: ecken.filter((e) => !gleich(e, fest)) },
    tipps: [
      rechteck ? "Eine Seite geht 2 nach rechts und 1 nach oben. In welche Richtung muss die nächste gehen?"
        : level === 3 ? "25 ist 5 mal 5. Deine Seite muss also so lang sein wie 5 Kästchen."
          : `Welche Größen bekommst du mit den Quadraten, die du sofort siehst? Ist ${fmt(groesse)} dabei?`,
      rechteck ? "Nimm ein kleines schiefes Quadrat als Baustein. Lege mehrere davon aneinander."
        : level === 3 ? "Geh von einer Ecke 1 zur Seite und 4 nach oben. Ändere danach immer nur einen der beiden Schritte."
          : level === 2 ? "Probiere schiefe Quadrate der Reihe nach. Beginne mit den Schritten 1 und 1, dann 1 und 2."
            : "Ein Quadrat darf schief liegen. Geh zur Seite und auch ein Stück nach oben oder unten.",
      `In einer Lösung geht eine Seite ${rechteck ? `${fmt(seitwaerts)} waagerecht und ${fmt(hoch)} senkrecht` : level === 1 ? `${fmt(a)} waagerecht und ${fmt(b)} senkrecht` : `${fmt(level === 3 ? 3 : a)} Kästchen waagerecht`}.`,
    ],
    weg: rechteck ? [
      { titel: "Baustein", text: `Ein schiefes Quadrat mit den Schritten ${fmt(p)} und ${fmt(q)} hat ${fmt(baustein)} Kästchen.`, rechnung: [`${p} · ${p} + ${q} · ${q} = ${baustein}`] },
      { titel: "Aneinanderlegen", text: `Das Rechteck besteht aus ${fmt(anzahl)} solchen Quadraten.`, rechnung: [`${anzahl} · ${baustein} = ${groesse}`] },
    ] : [
      { titel: "Schief legen", text: `Mit geraden Seiten gibt es nur 1, 4, 9${{ 4: " oder 16", 6: ", 16, 25 oder 36", 7: ", 16, 25, 36 oder 49" }[max]} Kästchen. ${schritt}` },
      { titel: "Außen herum", text: `Das schiefe Quadrat passt genau in ein gerades aus ${fmt(a + b)} mal ${fmt(a + b)} Kästchen. In den Ecken bleiben vier gleiche Dreiecke, je zwei ergeben zusammen ${fmt(a * b)} Kästchen.`, rechnung: [`${a + b} · ${a + b} = ${aussen}`, `${aussen} − 2 · ${a * b} = ${groesse}`] },
    ],
    ueberraschung: rechteck ? "Jedes schiefe Rechteck im Gitter besteht aus gleich großen schiefen Quadraten."
      : level === 3 ? "Geht man 3 zur Seite und 4 nach oben, ist der gerade Weg genau 5 lang."
        : level === 1 ? `Mit geraden Seiten gibt es kein Quadrat mit ${fmt(groesse)} Kästchen.`
          : `In den Schritten ${fmt(a)} und ${fmt(b)} steckt die Größe. ${`${a} · ${a} + ${b} · ${b}`.replaceAll(" ", "\u00a0")} ist ${fmt(groesse)}. Das klappt bei jedem schiefen Quadrat.`,
  });
}

export const einePlatte = raetselBlock("knobel-flaeche-fliesen", erzeuge);
