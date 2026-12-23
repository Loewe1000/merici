// Bruch-Memory (Klasse 5, Kapitel 7 Brüche und Dezimalzahlen): Karten mit Bild, Bruch, Dezimalzahl und Prozent zusammenfinden.
// Stufe 1: Bild und Bruch (6 Paare). Stufe 2: Bruch und Dezimalzahl (8 Paare, Nenner 2 bis 100). Stufe 3: Vierergruppen
// aus Bild, Bruch, Dezimalzahl und Prozent (5 Gruppen). Jede Gruppe hat einen anderen Wert.
import { fmt, fmtTex, ganz, gross, stapel, waehle, type Karte, type PaareAufgabe, type Zufall } from "./paare";

interface Wert { z: number; n: number; w: number }
const schl = (w: number) => String(Math.round(w * 1e6));

const NENNER: Record<1 | 2 | 3, number[]> = {
  1: [2, 3, 4, 5, 6, 8, 10],
  2: [2, 4, 5, 10, 20, 25, 50, 100],
  3: [2, 4, 5, 8, 10, 20, 25],
};
const ANZAHL: Record<1 | 2 | 3, number> = { 1: 6, 2: 8, 3: 5 };
const FEHLER: Record<1 | 2 | 3, number> = { 1: 1, 2: 3, 3: 10 };
/** Nenner 10 und 100 sind fast nur Ablesen: höchstens ein Paar je Spiel (Stufe 2) */
const ABLESEN = [10, 100];

function werte(r: Zufall, stufe: 1 | 2 | 3): Wert[] {
  const aus: Wert[] = [];
  const gesehen = new Set<string>();
  let ablesen = 0;
  for (let versuch = 0; aus.length < ANZAHL[stufe] && versuch < 2000; versuch++) {
    const n = waehle(r, NENNER[stufe]);
    const z = ganz(r, 1, n - 1);
    const w = z / n;
    if (stufe === 2 && ABLESEN.includes(n) && ablesen >= 1) continue;
    if (gesehen.has(schl(w))) continue;
    gesehen.add(schl(w));
    if (ABLESEN.includes(n)) ablesen++;
    aus.push({ z, n, w });
  }
  return aus;
}

function bildForm(r: Zufall, n: number): "kreis" | "streifen" | "raster" {
  const f: ("kreis" | "streifen" | "raster")[] = [];
  if (n <= 10) f.push("kreis", "streifen");
  if ([4, 8, 10, 20, 25].includes(n)) f.push("raster");
  return waehle(r, f);
}

const prozent = (w: number) => `${fmt(w * 100)} %`;
const bruchTex = (v: Wert) => `\\frac{${v.z}}{${v.n}}`;

export function bruchMemory(stufe: 1 | 2 | 3, r: Zufall): PaareAufgabe {
  const ws = werte(r, stufe);
  const bild = (v: Wert): Omit<Karte, "id" | "gruppe"> => ({ sorte: "bild", inhalt: { art: "bruchbild", form: bildForm(r, v.n), z: v.z, n: v.n }, label: "Bild mit gefärbten Teilen" });
  const bruch = (v: Wert): Omit<Karte, "id" | "gruppe"> => ({ sorte: "bruch", inhalt: { art: "text", text: `$${bruchTex(v)}$` }, label: `Bruch ${v.z}/${v.n}` });
  const dezimal = (v: Wert): Omit<Karte, "id" | "gruppe"> => ({ sorte: "dezimal", inhalt: { art: "text", text: `$${fmtTex(v.w)}$` }, label: `Dezimalzahl ${fmt(v.w)}` });
  const proz = (v: Wert): Omit<Karte, "id" | "gruppe"> => ({ sorte: "prozent", inhalt: { art: "text", text: prozent(v.w) }, label: `Prozent ${fmt(v.w * 100)}` });
  const gruppen = ws.map((v) => (stufe === 1 ? [bild(v), bruch(v)] : stufe === 2 ? [bruch(v), dezimal(v)] : [bild(v), bruch(v), dezimal(v), proz(v)]));

  const name = (k: Karte): string => {
    const v = ws[k.gruppe];
    switch (k.sorte) {
      case "bild": return "der Anteil im Bild";
      case "bruch": return `$${bruchTex(v)}$`;
      case "dezimal": return `$${fmtTex(v.w)}$`;
      default: return prozent(v.w);
    }
  };

  return {
    karten: stapel(r, gruppen),
    gruppen: ws.length,
    groesse: gruppen[0].length,
    fehlerMax: FEHLER[stufe],
    breite: stufe === 2 ? 120 : 130,
    schluessel: ws.map((v) => `bruch:${schl(v.w)}`),
    start: stufe === 3
      ? "Vier Karten gehören zusammen. Decke eine nach der anderen auf." + " Passt eine Karte nicht, drehen sich die Karten wieder um. Hättest du es wissen können, kostet das ein Herz."
      : "Decke zwei Karten auf. Gehören sie zusammen, bleiben sie offen." + " Passt eine Karte nicht, drehen sich die Karten wieder um. Hättest du es wissen können, kostet das ein Herz.",
    warum: (a, b) => {
      const [lo, hi] = ws[a.gruppe].w < ws[b.gruppe].w ? [a, b] : [b, a];
      if (a.sorte === "bild" && b.sorte === "bild") {
        if (ws[lo.gruppe].w < 0.5 && ws[hi.gruppe].w > 0.5) return "Ein Bild zeigt mehr als die Hälfte, das andere weniger.";
        return "Die beiden Bilder zeigen verschieden große Anteile. Vergleiche gefärbte Teile und alle Teile.";
      }
      if (ws[lo.gruppe].w < 0.5 && ws[hi.gruppe].w > 0.5) return `${gross(name(hi))} ist mehr als die Hälfte, ${name(lo)} weniger.`;
      return `${gross(name(hi))} ist größer als ${name(lo)}.`;
    },
    gefunden: (g) => {
      const v = ws[g];
      if (stufe === 1) return `Passt. Das Bild zeigt $${bruchTex(v)}$.`;
      if (stufe === 2) return `Passt. $${bruchTex(v)} = ${fmtTex(v.w)}$.`;
      return `Passt. $${bruchTex(v)} = ${fmtTex(v.w)} = ${fmtTex(v.w * 100)}\\,\\%$.`;
    },
  };
}

export const BRUCH_ZIEL = "Finde alle Paare oder Gruppen. Ein Herz verlierst du nur, wenn die falsche oder die passende Karte schon einmal offen war.";
export const BRUCH_STUFEN = {
  1: "Bild und Bruch: 6 Paare.",
  2: "Bruch und Dezimalzahl: 8 Paare, auch Hundertstel.",
  3: "Bild, Bruch, Dezimalzahl und Prozent: 5 Vierergruppen.",
} as const;
