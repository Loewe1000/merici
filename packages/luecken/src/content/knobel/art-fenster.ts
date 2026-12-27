// Buntes Fenster: ein Rechteck aus Scheiben, Tippen färbt eine ganze Scheibe. Auf jeder steht ihr Anteil am Fenster.
import { knobelArt } from "./arten";
import { bruch, bruchText } from "./bruch";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

/** [x, y, Breite, Höhe] in Kästchen, y nach unten */
export type Scheibe = [number, number, number, number];
export interface FensterBrett {
  art: "fenster";
  breite: number;
  hoehe: number;
  scheiben: Scheibe[];
  /** Tippen geht der Reihe nach durch Rot, Blau (nur bei 2) und Weiß */
  farben: 1 | 2;
}
/** je Scheibe 0 = weiß, 1 = rot, 2 = blau */
export interface FensterStand { art: "fenster"; farben: number[] }
declare module "./typen" { interface BrettArten { fenster: FensterBrett } interface StandArten { fenster: FensterStand } }

export const GLAS = ["Weiß", "Rot", "Blau"] as const;
/** Anteil einer Scheibe bzw. mehrerer als gekürzter Bruch „5/12“ */
export const glasAnteil = (brett: FensterBrett, scheiben: readonly Scheibe[]): string => bruchText(bruch(scheiben.reduce((n, [, , b, h]) => n + b * h, 0), brett.breite * brett.hoehe));

/** gemeinsames Kantenstück zweier Scheiben als [x1, y1, x2, y2]; nur eine Ecke gemeinsam = null */
export function gemeinsameKante([ax, ay, ab, ah]: Scheibe, [bx, by, bb, bh]: Scheibe): [number, number, number, number] | null {
  const links = Math.max(ax, bx), rechts = Math.min(ax + ab, bx + bb), oben = Math.max(ay, by), unten = Math.min(ay + ah, by + bh);
  if (links === rechts && unten > oben) return [links, oben, links, unten];
  if (oben === unten && rechts > links) return [links, oben, rechts, oben];
  return null;
}

/** Ort einer Scheibe im Fenster in Worten: „oben links“, „in der Mitte“ */
export function scheibenOrt({ breite, hoehe }: FensterBrett, [x, y, b, h]: Scheibe): string {
  const drittel = (von: number, laenge: number, ganz: number) => (von === 0 && laenge < ganz ? 0 : von + laenge === ganz && von > 0 ? 2 : 1), s = drittel(x, b, breite), z = drittel(y, h, hoehe);
  const quer = ["links", "", "rechts"][s], hoch = ["oben", "", "unten"][z];
  return hoch && quer ? `${hoch} ${quer}` : hoch ? `${hoch} in der Mitte` : quer ? `${quer} in der Mitte` : "in der Mitte";
}

const farben = (v: Versuch): { brett: FensterBrett; farben: number[] } => ({ brett: v.brett as Brett as FensterBrett, farben: (v.stand as FensterStand).farben });

knobelArt("fenster", {
  leer: (b) => ({ art: "fenster", farben: b.scheiben.map(() => 0) }),
  istStand: (w) => Array.isArray(w.farben) && w.farben.length <= 40 && w.farben.every((f) => f === 0 || f === 1 || f === 2),
  passt: (b, s) => s.farben.length === b.scheiben.length && s.farben.every((f) => f <= b.farben),
  fehlt: (_, s) => (s.farben.some(Boolean) ? null : "Färbe zuerst eine Scheibe."),
  brettText: (b) => `Fenster, ${b.breite} breit und ${b.hoehe} hoch, aus ${b.scheiben.length} Scheiben (Anteil: Spalten, Zeilen): ${b.scheiben.map((s) => `${glasAnteil(b, [s])}: ${s[0] + 1} bis ${s[0] + s[2]}, ${s[1] + 1} bis ${s[1] + s[3]}`).join("; ")}.`,
  standText: (b, s) => [1, 2, 0].slice(0, b.farben === 1 ? 1 : 3).map((f) => { const da = b.scheiben.filter((_, i) => s.farben[i] === f); return `${GLAS[f]}: ${da.length ? da.map((q) => `${glasAnteil(b, [q])} ${scheibenOrt(b, q)}`).join(", ") : "keine Scheibe"}`; }).join("; "),
  nachbarn: (b, l) => l.farben.flatMap((f, i) => Array.from({ length: b.farben + 1 }, (_, neu) => neu).filter((neu) => neu !== f).map((neu) => ({ ...l, farben: l.farben.map((q, j) => (j === i ? neu : q)) }))),
  teile: (s) => s.farben.map((f, i) => `${i}:${f}`),
  maengel: (b) => {
    const felder = new Set<string>();
    let doppelt = false;
    for (const [x, y, br, h] of b.scheiben) for (let i = x; i < x + br; i++) for (let j = y; j < y + h; j++) { if (felder.has(`${i},${j}`)) doppelt = true; felder.add(`${i},${j}`); }
    return doppelt || felder.size !== b.breite * b.hoehe ? ["Die Scheiben füllen das Fenster nicht genau."] : [];
  },
});

/** Anteile je Farbe. Daten: anteile = [[Farbe, „1/2“], …] in der Reihenfolge der Meldungen */
knobelRegel("fenster.anteil", (v, d) => {
  const { brett, farben: f } = farben(v);
  for (const [farbe, soll] of d.anteile as [number, string][]) {
    const da = brett.scheiben.filter((_, i) => f[i] === farbe), ist = glasAnteil(brett, da);
    if (ist !== soll) return da.length ? `${GLAS[farbe]} ${ist.startsWith("1/") ? "ist" : "sind"} ${ist} des Fensters. Gesucht ist ${soll}.` : `${GLAS[farbe]} ist noch keine Scheibe. Gesucht ist ${soll}.`;
  }
  return null;
});
/** Keine zwei Scheiben derselben Farbe mit gemeinsamer Kante. Daten: farben. stellen = das gemeinsame Kantenstück [x1, y1, x2, y2] */
knobelRegel("fenster.getrennt", (v, d) => {
  const { brett, farben: f } = farben(v);
  for (const farbe of d.farben as number[]) for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) {
    const kante = f[i] === farbe && f[j] === farbe ? gemeinsameKante(brett.scheiben[i], brett.scheiben[j]) : null;
    if (kante) return { text: `Hier berühren sich zwei ${["weiße", "rote", "blaue"][farbe]} Scheiben.`, stellen: [kante] };
  }
  return null;
});
