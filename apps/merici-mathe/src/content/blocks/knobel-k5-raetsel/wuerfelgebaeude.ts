// knobel-volumen-wuerfelgebaeude: ein Gebäude mit vorgegebener Würfelzahl und Oberfläche bauen (Stufe 1, 2),
// möglichst viele Würfel mit begrenzter Oberfläche verbauen (Stufe 3).
import { knobelAufgabe, oberflaeche, type BauenBrett } from "@schule/luecken/src/content/knobel";
import type { Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock, randInt, retry } from "../util-knobel5";

type Turm = [number, number, number];
const SPALTEN = 3, ZEILEN = 3, HOCH = 3;

/** alle Gebäude auf 3 mal 3 Feldern mit diesen festen Türmen, nach „Würfel,Oberfläche“ sortiert (höchstens je 40 gemerkt) */
export function gebaeude(fest: readonly Turm[]): Map<string, { n: number; o: number; zahl: number; beispiele: number[][] }> {
  const out = new Map<string, { n: number; o: number; zahl: number; beispiele: number[][] }>();
  const h = Array.from({ length: SPALTEN * ZEILEN }, () => 0);
  const frei = h.map((_, i) => i).filter((i) => !fest.some(([x, y]) => y * SPALTEN + x === i));
  for (const [x, y, z] of fest) h[y * SPALTEN + x] = z;
  const setze = (k: number, n: number) => {
    if (k === frei.length) {
      const o = oberflaeche(h, SPALTEN), key = `${n},${o}`, eintrag = out.get(key);
      if (!eintrag) out.set(key, { n, o, zahl: 1, beispiele: [[...h]] });
      else { eintrag.zahl++; if (eintrag.beispiele.length < 40) eintrag.beispiele.push([...h]); }
      return;
    }
    for (let z = 0; z <= HOCH; z++) { h[frei[k]] = z; setze(k + 1, n + z); }
    h[frei[k]] = 0;
  };
  setze(0, fest.reduce((s, t) => s + t[2], 0));
  return out;
}

const bleibt = (n: number) => `${n === 1 ? "Der umrandete Turm bleibt" : "Die umrandeten Türme bleiben"} stehen, auch die Quadrate unten zählen.`;
const brettMit = (fest: Turm[]): BauenBrett => ({ art: "bauen", spalten: SPALTEN, zeilen: ZEILEN, hoch: HOCH, ...(fest.length ? { fest } : {}) });
const felder = (rng: Rng, anzahl: number, hoehen: () => number): Turm[] => {
  const orte: Turm[] = [];
  while (orte.length < anzahl) { const x = randInt(rng, 0, SPALTEN - 1), y = randInt(rng, 0, ZEILEN - 1); if (!orte.some((t) => t[0] === x && t[1] === y)) orte.push([x, y, hoehen()]); }
  return orte;
};
/** Zeilen des Bauplans zum Vorlesen im Lösungsweg */
const plan = (h: readonly number[]) => Array.from({ length: ZEILEN }, (_, y) => h.slice(y * SPALTEN, (y + 1) * SPALTEN).join(" "));
const WUERFEL = { m: "wuerfel" }, FLAECHE = { m: "oberflaeche" };

/** Gebäude mit den meisten Würfeln in einer Schicht unten als Musterlösung nehmen: leichter nachzubauen */
const ruhigstes = (liste: readonly number[][]) => [...liste].sort((a, b) => Math.max(...a) - Math.max(...b) || a.filter((z) => z === 0).length - b.filter((z) => z === 0).length)[0];

function vorgabe(level: 1 | 2, rng: Rng): Draft {
  const { fest, ziel } = retry(() => {
    const fest = felder(rng, level === 1 ? 1 : 2, () => randInt(rng, level === 1 ? 1 : 2, level === 1 ? 2 : 3));
    const alle = [...gebaeude(fest).values()];
    const passend = alle.filter((g) => {
      if (g.n < (level === 1 ? 5 : 8) || g.n > (level === 1 ? 7 : 11)) return false;
      const nachbarn = alle.filter((q) => q.n === g.n).map((q) => q.o);
      return g.o !== Math.max(...nachbarn) && g.zahl >= 2 && g.zahl <= (level === 1 ? 60 : 24);
    });
    return passend.length ? { fest, ziel: pick(rng, passend) } : null;
  });
  const muster = ruhigstes(ziel.beispiele);
  const ersparnis = (6 * ziel.n - ziel.o) / 2;
  return knobelAufgabe({
    frage: `Baue ein Gebäude aus genau ${fmt(ziel.n)} Würfeln, dessen Oberfläche aus ${fmt(ziel.o)} Quadraten besteht. ${bleibt(fest.length)}`,
    brett: brettMit(fest),
    regeln: [
      { r: "soll", wert: WUERFEL, ziel: ziel.n, satz: "Dein Gebäude hat {ist} Würfel, gesucht sind {soll}." },
      { r: "soll", wert: FLAECHE, ziel: ziel.o, satz: "Die Oberfläche hat {ist} Quadrate, gesucht sind {soll}." },
    ],
    anzeige: [{ name: "Würfel", wert: WUERFEL, ziel: ziel.n }, { name: "Oberfläche", wert: FLAECHE, ziel: ziel.o }],
    loesung: { art: "bauen", hoehen: muster },
    tipps: [
      "Setze einen Würfel dazu und schau auf die Oberfläche. An welchen Stellen wächst sie wenig?",
      "Wo sich zwei Würfel berühren, verschwinden zwei Quadrate. Zu große Oberfläche: enger bauen. Zu kleine: weiter auseinander.",
      `Bei einer Lösung stehen vorn, von links nach rechts, ${muster.slice(-SPALTEN).map(fmt).join(", ").replace(/, (\d+)$/, " und $1")} Würfel.`,
    ],
    weg: [
      { titel: "Ohne Berührung", text: `${fmt(ziel.n)} einzelne Würfel hätten je 6 Quadrate.`, rechnung: [`${ziel.n} · 6 = ${6 * ziel.n}`] },
      { titel: "Berührungen zählen", text: `Jede Berührung spart zwei Quadrate. Du brauchst also ${fmt(ersparnis)} Berührungen.`, rechnung: [`${6 * ziel.n} − ${ersparnis} · 2 = ${ziel.o}`] },
      { titel: "Bauen", text: `So geht es zum Beispiel, von hinten nach vorn: ${plan(muster).join(", dann ")}.` },
    ],
    ueberraschung: `In deinem Gebäude berühren sich Würfel an genau ${fmt(ersparnis)} Stellen. Das gilt für jede Lösung.`,
  });
}

function moeglichstViele(rng: Rng): Draft {
  const { fest, grenze, best, muster } = retry(() => {
    const fest = felder(rng, 2, () => randInt(rng, 1, 3));
    const alle = [...gebaeude(fest).values()];
    const start = oberflaeche(alle.reduce((a, b) => (b.n < a.n ? b : a)).beispiele[0], SPALTEN);
    const grenze = 2 * randInt(rng, 13, 20);
    if (grenze < start + 6) return null;
    const erlaubt = alle.filter((g) => g.o <= grenze);
    const best = Math.max(...erlaubt.map((g) => g.n));
    const beste = erlaubt.filter((g) => g.n === best);
    const zahl = beste.reduce((s, g) => s + g.zahl, 0);
    return zahl <= 12 && best >= 8 && best < 26 ? { fest, grenze, best, muster: ruhigstes(beste.flatMap((g) => g.beispiele)) } : null;
  });
  const o = oberflaeche(muster, SPALTEN), tuerme = muster.filter((z) => z > 0).length;
  return knobelAufgabe({
    frage: `Verbaue so viele Würfel wie möglich. Die Oberfläche darf höchstens ${fmt(grenze)} Quadrate haben. ${bleibt(fest.length)}`,
    brett: brettMit(fest),
    regeln: [
      { r: "hoechstens", wert: FLAECHE, ziel: grenze, satz: "Die Oberfläche hat {ist} Quadrate, erlaubt sind höchstens {soll}." },
      { r: "bestes", wert: WUERFEL, ziel: best, satz: "Dein Gebäude hat {ist} Würfel. Es passen noch mehr hinein." },
    ],
    anzeige: [{ name: "Würfel", wert: WUERFEL }, { name: "Oberfläche", wert: FLAECHE, ziel: `bis ${fmt(grenze)}` }],
    loesung: { art: "bauen", hoehen: muster },
    tipps: [
      "Suche eine Stelle, an der ein neuer Würfel die Oberfläche nicht größer macht.",
      "Berührt ein neuer Würfel drei andere, bleibt die Oberfläche gleich. Fülle also Lücken und Ecken.",
      `Bei einer besten Lösung stehen am Ende ${fmt(tuerme)} Türme.`,
    ],
    weg: [
      { titel: "Neue Würfel", text: "Ein Würfel, der einen anderen berührt, bringt 4 Quadrate mehr. Bei zwei Berührungen sind es 2, bei drei Berührungen keine." },
      { titel: "Lücken füllen", text: "Setze Würfel zuerst dorthin, wo sie drei andere berühren. So bleibt das Gebäude dicht." },
      { titel: "Bauen", text: `Mit ${fmt(best)} Würfeln geht es zum Beispiel so, von hinten nach vorn: ${plan(muster).join(", dann ")}. Die Oberfläche hat ${fmt(o)} Quadrate.` },
    ],
    ueberraschung: "Je dichter ein Gebäude ist, desto weniger Oberfläche hat es. Darum rücken Tiere bei Kälte zusammen.",
  });
}

export const wuerfelgebaeude = raetselBlock("knobel-volumen-wuerfelgebaeude", (level, rng) => (level === 3 ? moeglichstViele(rng) : vorgabe(level, rng)));
