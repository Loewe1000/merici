// knobel-geo-vierter-punkt: alle Punkte setzen, die ein Parallelogramm (Stufe 1, 2) bzw. ein Quadrat (Stufe 3) möglich machen.
// Wie viele es sind, sagt die Aufgabe nicht.
import { knobelAufgabe, parallelogrammPunkte, type PunkteBrett, type Zelle } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, raetselBlock, randInt, retry } from "../util-knobel5";

const XMAX = 9, YMAX = 7;
const drin = ([x, y]: Zelle) => x >= 0 && y >= 0 && x <= XMAX && y <= YMAX;
const zeig = ([x, y]: Zelle) => `(${x} | ${y})`;
const flaeche2 = (a: Zelle, b: Zelle, c: Zelle) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]));
const zufall = (rng: Rng): Zelle => [randInt(rng, 0, XMAX), randInt(rng, 0, YMAX)];
const wort = (n: number) => ["keine", "eine", "zwei", "drei", "vier", "fünf", "sechs"][n];
const schritte = (von: Zelle, nach: Zelle) => {
  const dx = nach[0] - von[0], dy = nach[1] - von[1], teile: string[] = [];
  if (dx) teile.push(`${fmt(Math.abs(dx))} nach ${dx > 0 ? "rechts" : "links"}`);
  if (dy) teile.push(`${fmt(Math.abs(dy))} nach ${dy > 0 ? "oben" : "unten"}`);
  return teile.join(" und ");
};

function parallelogramme(level: 1 | 2, rng: Rng): Draft {
  // Stufe 1: alle drei Punkte passen ins Gitter; Stufe 2: manchmal liegt einer außerhalb
  const wieviele = level === 1 || rng() < 0.5 ? 3 : 2;
  const { a, b, c, punkte } = retry(() => {
    const a = zufall(rng), b = zufall(rng), c = zufall(rng);
    const f = flaeche2(a, b, c), waagerecht = [[a, b], [b, c], [a, c]].filter(([p, q]) => p[1] === q[1] || p[0] === q[0]).length;
    if (f < 6 || f > 26 || Math.max(Math.abs(a[0] - b[0]), Math.abs(b[0] - c[0]), Math.abs(a[0] - c[0])) > 7) return null;
    if (level === 1 ? waagerecht !== 1 : waagerecht > 0) return null;
    const alle = parallelogrammPunkte(a, b, c), punkte = alle.filter(drin);
    return punkte.length === wieviele ? { a, b, c, punkte } : null;
  });
  const [ac, ab, bc] = parallelogrammPunkte(a, b, c);
  // Punkt gegenüber von B, C bzw. A
  const erster = drin(ac) ? { d: ac, von: a, nach: b, ab: c } : drin(ab) ? { d: ab, von: a, nach: c, ab: b } : { d: bc, von: b, nach: a, ab: c };
  // d = ab − (nach − von): „von B nach A“ an C antragen
  const brett: PunkteBrett = { art: "punkte", xMax: XMAX, yMax: YMAX, ...(level === 2 ? { achsen: true } : {}), fest: [{ bei: a, name: "A" }, { bei: b, name: "B" }, { bei: c, name: "C" }], figur: "einzeln" };
  const nameVon = (z: Zelle) => (z === a ? "A" : z === b ? "B" : "C");
  return knobelAufgabe({
    frage: "A, B und C sind drei Ecken eines Parallelogramms. Setze alle Punkte, die die vierte Ecke sein können.",
    brett,
    regeln: [{ r: "genauPunkte", menge: punkte }],
    loesung: { art: "punkte", punkte },
    tipps: [
      "In einem Parallelogramm sind gegenüberliegende Seiten parallel und gleich lang. Zähle Kästchen.",
      "Gehe einen Weg wie von A nach B, aber starte bei C. Welche anderen Ecken kannst du so verbinden?",
      level === 1 ? `Ein passender Punkt liegt von ${nameVon(erster.ab)} aus ${schritte(erster.nach, erster.von)}. Es gibt noch andere.` : `Ein passender Punkt ist ${zeig(erster.d)}. Es gibt noch andere.`,
    ],
    weg: [
      { titel: "Seite verschieben", text: `Von ${nameVon(erster.nach)} nach ${nameVon(erster.von)} geht es ${schritte(erster.nach, erster.von)}. Derselbe Weg ab ${nameVon(erster.ab)} führt zu ${zeig(erster.d)}.` },
      { titel: "Andere Seiten", text: "Jede der drei Strecken AB, BC und AC kann eine Diagonale sein. Gegenüber von jeder Ecke liegt also ein möglicher Punkt." },
      { titel: "Alle Punkte", text: `Im Gitter liegen ${punkte.map(zeig).join(", ")}.${punkte.length < 3 ? " Der dritte Punkt läge außerhalb." : ""}` },
    ],
    ueberraschung: punkte.length === 3 ? "Verbinde deine drei Punkte zu einem Dreieck. A, B und C liegen genau in der Mitte seiner Seiten." : "Eigentlich gibt es immer drei solche Punkte. Hier liegt einer außerhalb des Gitters.",
  });
}

/** alle Gitterpunkte, die mit A und B zu einem Quadrat gehören können: AB als Seite (zwei Quadrate) oder als Diagonale (eines) */
export function quadratPunkte(a: Zelle, b: Zelle): { seite: Zelle[][]; diagonale: Zelle[] } {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const seite: Zelle[][] = [[[a[0] - dy, a[1] + dx], [b[0] - dy, b[1] + dx]], [[a[0] + dy, a[1] - dx], [b[0] + dy, b[1] - dx]]];
  const diagonale: Zelle[] = (dx + dy) % 2 === 0 ? [[(a[0] + b[0] - dy) / 2, (a[1] + b[1] + dx) / 2], [(a[0] + b[0] + dy) / 2, (a[1] + b[1] - dx) / 2]] : [];
  return { seite, diagonale };
}

function quadrate(rng: Rng): Draft {
  const mitDiagonale = rng() < 0.6;
  const { a, b, seite, diagonale } = retry(() => {
    const a = zufall(rng), b = zufall(rng), l = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (l < 2 || l > 4.6 || a[0] === b[0] || a[1] === b[1] || Math.abs(a[0] - b[0]) === Math.abs(a[1] - b[1])) return null;
    const q = quadratPunkte(a, b);
    // ganze Quadrate müssen im Gitter liegen, damit keine einzelne Ecke übrig bleibt
    if (q.seite.some((paar) => paar.some(drin) && !paar.every(drin)) || !q.diagonale.every(drin)) return null;
    const seite = q.seite.filter((paar) => paar.every(drin));
    return !!q.diagonale.length === mitDiagonale && seite.length + (mitDiagonale ? 1 : 0) >= 2 ? { a, b, seite, diagonale: q.diagonale } : null;
  });
  const punkte = [...seite.flat(), ...diagonale], anzahl = seite.length + (diagonale.length ? 1 : 0);
  return knobelAufgabe({
    frage: "A und B sind zwei Ecken eines Quadrats. Setze alle Punkte, die eine der anderen Ecken sein können.",
    brett: { art: "punkte", xMax: XMAX, yMax: YMAX, achsen: true, fest: [{ bei: a, name: "A" }, { bei: b, name: "B" }], linien: [[a, b]] },
    regeln: [{ r: "genauPunkte", menge: punkte }],
    loesung: { art: "punkte", punkte },
    tipps: [
      "Das Quadrat darf schräg liegen. Zähle, wie du von A nach B kommst.",
      `Dreh diesen Weg um eine Vierteldrehung: Aus rechts wird oben, aus oben wird links. ${diagonale.length ? "Und muss AB wirklich eine Seite sein?" : "Das geht in zwei Richtungen."}`,
      `Der Punkt ${zeig(seite[0][0])} gehört zu einem Quadrat. Es gibt noch andere.`,
    ],
    weg: [
      { titel: "AB als Seite", text: `Von A nach B geht es ${schritte(a, b)}. Um eine Vierteldrehung gedreht wird daraus der Weg zur nächsten Ecke. So entsteht zum Beispiel das Quadrat mit ${seite[0].map(zeig).join(" und ")}.` },
      ...(seite[1] ? [{ titel: "Andere Seite", text: `Auf der anderen Seite von AB liegt das Quadrat mit ${seite[1].map(zeig).join(" und ")}.` }] : []),
      diagonale.length
        ? { titel: "AB als Diagonale", text: `AB kann auch die Diagonale sein. Dann sind die anderen Ecken ${diagonale.map(zeig).join(" und ")}.` }
        : { titel: "AB als Diagonale", text: "Als Diagonale passt AB hier nicht. Die anderen Ecken lägen zwischen den Gitterpunkten." },
    ],
    ueberraschung: `Zu diesen zwei Punkten gehören ${wort(anzahl)} Quadrate. Kein einziges steht gerade.`,
  });
}

export const vierterPunkt = raetselBlock("knobel-geo-vierter-punkt", (level: Level, rng: Rng) => (level === 3 ? quadrate(rng) : parallelogramme(level, rng)));
