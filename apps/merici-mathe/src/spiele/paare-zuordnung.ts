// Darstellungs-Memory (Klasse 7, Kapitel 1 Zuordnungen): Quartette aus Text, Tabelle, Graph und Term.
// Stufe 1: 4 proportionale Zuordnungen. Stufe 2: 4 Quartette, je zwei proportional und antiproportional.
// Stufe 3: 5 Quartette mit Dezimalzahlen, anderen Tabellen und Termformen und einer Zuordnung mit Startwert (y = m x + b).
import { euro, fmt, fmtTex, ganz, mische, stapel, waehle, type Karte, type PaareAufgabe, type Trophaee, type Zufall } from "./paare";

type Art = "prop" | "anti" | "lin";
interface Zuordnung { art: Art; k: number; b: number }

const FEHLER: Record<1 | 2 | 3, number> = { 1: 5, 2: 5, 3: 10 };
/** gemeinsame Achsen aller Graphen, damit sich Steigungen und Hyperbeln sichtbar unterscheiden */
const XMAX = 12;
const YMAX = 24;

const yBei = (z: Zuordnung, x: number): number => (z.art === "prop" ? z.k * x : z.art === "anti" ? z.k / x : z.k * x + z.b);
const key = (z: Zuordnung) => `${z.art}:${z.k}:${z.b}`;

function zuordnungen(r: Zufall, stufe: 1 | 2 | 3): Zuordnung[] {
  const prop = (pool: number[], n: number) => mische(r, pool).slice(0, n).map((k): Zuordnung => ({ art: "prop", k, b: 0 }));
  const anti = (n: number) => mische(r, [12, 24, 36, 48, 60]).slice(0, n).map((k): Zuordnung => ({ art: "anti", k, b: 0 }));
  if (stufe === 1) return prop([2, 3, 4, 5, 6], 4);
  if (stufe === 2) return mische(r, [...prop([2, 3, 4, 5, 6], 2), ...anti(2)]);
  const lin: Zuordnung = { art: "lin", k: ganz(r, 1, 3), b: ganz(r, 2, 6) };
  return mische(r, [...prop([0.5, 1.5, 2.5, 2, 3, 4, 5], 2), ...anti(2), lin]);
}

// ---- Texte: jede Geschichte nennt genau ein Wertepaar ----
type Geschichte = (z: Zuordnung, r: Zufall, gross: boolean) => string;
/** Höchstfaktor je Geschichte, damit die Preise echt wirken */
const PROP_MAX = [3, 6, 2.5, 99, 6];
const PROP_TEXTE: Geschichte[] = [
  (z, r, g) => { const n = zahlN(z, r, g); return `${n} kg Kartoffeln kosten ${euro(n * z.k)}.`; },
  (z, r, g) => { const n = zahlN(z, r, g); return `${n} m Stoff kosten ${euro(n * z.k)}.`; },
  (z, r, g) => { const n = zahlN(z, r, g); return `${n} Hefte kosten ${euro(n * z.k)}.`; },
  (z, r, g) => { const n = zahlN(z, r, g); return `Ein Hahn liefert in ${n} Minuten ${fmt(n * z.k)} Liter Wasser.`; },
  (z, r, g) => { const n = zahlN(z, r, g); return `Eine Wanderin legt in ${n} Stunden ${fmt(n * z.k)} km zurück.`; },
];
const ANTI_TEXTE: Geschichte[] = [
  (z, r) => { const a = waehle(r, [2, 3, 4, 6]); return `${a} Arbeiter brauchen ${z.k / a} Tage für ein Beet.`; },
  (z, r) => { const a = waehle(r, [2, 3, 4, 6]); return `${a} Pumpen leeren ein Becken in ${z.k / a} Stunden.`; },
  (z, r) => { const a = waehle(r, [2, 3, 4, 6]); return `Bei ${a} Kindern bekommt jedes ${z.k / a} Bonbons.`; },
  (z, r) => { const a = waehle(r, [2, 3, 4, 6]); return `Mit ${a} Lastwagen dauert der Transport ${z.k / a} Tage.`; },
  (z, r) => { const a = waehle(r, [2, 3, 4, 6]); return `${a} gleiche Bagger heben die Grube in ${z.k / a} Stunden aus.`; },
];
const LIN_TEXTE: Geschichte[] = [
  (z) => `Ein Taxi kostet ${euro(z.b)} Grundgebühr und ${euro(z.k)} je Kilometer.`,
  (z) => `Eine Kletterhalle verlangt ${euro(z.b)} Eintritt und ${euro(z.k)} je Stunde.`,
];
function zahlN(z: Zuordnung, r: Zufall, schwer: boolean): number {
  const dezimal = !Number.isInteger(z.k);
  if (schwer) return waehle(r, [6, 8, 10]);
  return dezimal ? waehle(r, [2, 4, 6]) : waehle(r, [2, 3, 4, 5]);
}

function tabellenXs(r: Zufall, z: Zuordnung, stufe: number): number[] {
  if (z.art === "lin") return [0, 1, 2, 3];
  if (stufe < 3) return [1, 2, 3, 4];
  return z.art === "anti" ? waehle(r, [[1, 2, 3, 4], [2, 3, 4, 6]]) : waehle(r, [[1, 2, 3, 4], [2, 4, 6, 8], [3, 6, 9, 12]]);
}

function termTex(z: Zuordnung, alt: boolean): string {
  if (z.art === "prop") return alt ? `\\frac{y}{x} = ${fmtTex(z.k)}` : `y = ${fmtTex(z.k)} \\cdot x`;
  if (z.art === "anti") return alt ? `x \\cdot y = ${z.k}` : `y = \\frac{${z.k}}{x}`;
  return `y = ${z.k === 1 ? "" : z.k}x + ${z.b}`;
}

const NOM: Record<string, string> = { text: "Der Text", tabelle: "Die Tabelle", graph: "Der Graph", term: "Der Term" };
const DAT: Record<string, string> = { text: "dem Text", tabelle: "der Tabelle", graph: "dem Graphen", term: "dem Term" };
/** Haben beide Karten dieselbe Art, hilft nur die Nummer auf der Karte */
const nenne = (k: Karte, u: Karte, f: Record<string, string>): string => (k.sorte === u.sorte ? `Karte ${k.id + 1}` : f[k.sorte]);
const ART_TEXT: Record<Art, string> = {
  prop: "einer proportionalen Zuordnung",
  anti: "einer antiproportionalen Zuordnung",
  lin: "einer Zuordnung mit Startwert, die weder proportional noch antiproportional ist",
};

/** Zug am Sternenhimmel: welches y gehört zu einem neuen x? Das Kind setzt den Stern selbst. */
function trophaee(z: Zuordnung, bekannt: number[], geschichte: string): Trophaee {
  // eine Stelle, die im Bild liegt, eine glatte Zahl ergibt und weder in der Tabelle noch im Text steht (sonst wäre sie verraten).
  // Ungerade Stellen zuerst: dort hat der Graph auf der Karte keinen Punkt. Kommazahlen nur zur Not.
  const x = [5, 7, 9, 11, 3, 8, 6, 10, 12, 4.5, 3.5, 2.5, 1.5].find((c) => { const y = yBei(z, c); return !bekannt.includes(c) && y <= YMAX && Number.isInteger(y * 2); }) ?? 1;
  return {
    zeile: `$${termTex(z, false)}$`,
    zug: "himmel",
    himmel: { kurve: { typ: z.art, k: z.k, b: z.art === "lin" ? z.b : undefined }, x, y: yBei(z, x), geschichte },
  };
}

export function zuordnungsMemory(stufe: 1 | 2 | 3, r: Zufall): PaareAufgabe {
  const zs = zuordnungen(r, stufe);
  const schwer = stufe === 3;
  const unbenutzt = { prop: mische(r, PROP_TEXTE.map((_f, i) => i)), anti: mische(r, ANTI_TEXTE), lin: mische(r, LIN_TEXTE) };

  /** je Gruppe: Stellen x, die auf Tabelle oder Text schon zu sehen sind */
  const bekannt: number[][] = [];
  const gruppen = zs.map((z): Omit<Karte, "id" | "gruppe">[] => {
    let text: string;
    if (z.art === "prop") {
      const frei = unbenutzt.prop.filter((i) => z.k <= PROP_MAX[i]);
      const i = frei.length ? frei[0] : unbenutzt.prop[0];
      unbenutzt.prop.splice(unbenutzt.prop.indexOf(i), 1);
      text = PROP_TEXTE[i](z, r, schwer);
    } else text = (unbenutzt[z.art] as Geschichte[]).pop()!(z, r, schwer);
    const xs = tabellenXs(r, z, stufe);
    const alt = schwer && r() < 0.5;
    bekannt.push([...xs, ...[...text.matchAll(/\d+(?:,\d+)?/g)].map((m) => Number(m[0].replace(",", ".")))]);
    return [
      { sorte: "text", inhalt: { art: "text", text }, label: text },
      { sorte: "tabelle", inhalt: { art: "tabelle", kopf: ["x", "y"], zeilen: xs.map((x): [string, string] => [fmt(x), fmt(yBei(z, x))]) }, label: "Wertetabelle" },
      { sorte: "graph", inhalt: { art: "graph", kurve: { typ: z.art, k: z.k, b: z.art === "lin" ? z.b : undefined }, xmax: XMAX, ymax: YMAX, xschritt: 4, yschritt: 8 }, label: "Graph" },
      { sorte: "term", inhalt: { art: "text", text: `$${termTex(z, alt)}$` }, label: "Term" },
    ];
  });

  return {
    karten: stapel(r, gruppen),
    gruppen: zs.length,
    groesse: 4,
    fehlerMax: FEHLER[stufe],
    breite: 200,
    schluessel: zs.map(key),
    trophaeen: zs.map((z, g) => trophaee(z, bekannt[g], gruppen[g][0].label)),
    warum: (a, b) => {
      const A = zs[a.gruppe], B = zs[b.gruppe];
      if (A.art !== B.art) return `${nenne(a, b, NOM)} gehört zu ${ART_TEXT[A.art]}. ${nenne(b, a, NOM)} gehört zu ${ART_TEXT[B.art]}.`;
      const x = 2;
      return `Beide sind ${A.art === "prop" ? "proportional" : "antiproportional"}, aber die Werte passen nicht. Für $x = ${x}$ gehört zu ${nenne(a, b, DAT)} der Wert $y = ${fmtTex(yBei(A, x))}$, zu ${nenne(b, a, DAT)} der Wert $y = ${fmtTex(yBei(B, x))}$.`;
    },
    gefunden: (g) => {
      const z = zs[g];
      const f = `$${termTex(z, false)}$`;
      if (z.art === "prop") return `Passt. Zum doppelten x gehört das doppelte y, ${f}.`;
      if (z.art === "anti") return `Passt. Doppelt so viel x, halb so viel y, ${f}.`;
      return `Passt. Start bei ${z.b}, je Schritt ${z.k} mehr, ${f}.`;
    },
  };
}

export const ZUORDNUNG_ZIEL = "Finde alle Vierergruppen und hole im Schnitt einen Punkt je Fund. Ein Herz verlierst du nur, wenn die falsche oder die passende Karte schon einmal offen war.";
export const ZUORDNUNG_STUFEN = {
  1: "4 proportionale Zuordnungen.",
  2: "4 Zuordnungen, proportional und antiproportional.",
  3: "5 Zuordnungen, auch mit Dezimalzahlen und einem Startwert.",
} as const;
