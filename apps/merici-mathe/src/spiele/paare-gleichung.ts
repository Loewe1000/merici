// Gleichungs-Memory (Klasse 8, Kapitel 1 Gleichungen): Quartette zu einer Gleichung.
// Stufe 1 und 2: Wortaufgabe, Waagenbild, Gleichung und Lösung (Stufe 1: x + a = b, a · x = b, a · x + c = b;
// Stufe 2: Klammern und x auf beiden Seiten). Stufe 3: Wortaufgabe, Gleichung, Umformung und Lösungsmenge mit Brüchen,
// negativer Lösung und den Sonderfällen „keine Lösung“ und „alle Zahlen“ als eigene Gruppen.
import { ganz, mische, stapel, waehle, type Karte, type PaareAufgabe, type WaageStueck, type Zufall } from "./paare";

type Loes = { art: "eine"; w: number } | { art: "keine" } | { art: "alle" };
type Teil = Omit<Karte, "id" | "gruppe">;
type Stufe = 1 | 2 | 3;

const FEHLER: Record<Stufe, number> = { 1: 5, 2: 4, 3: 10 };
const MW: Record<number, string> = { 2: "Doppelte", 3: "Dreifache", 4: "Vierfache", 5: "Fünffache" };
const VERB: Record<number, string> = { 2: "verdopple", 3: "verdreifache", 4: "vervierfache" };
const BRUCH: Record<number, string> = { 2: "Die Hälfte", 3: "Ein Drittel", 4: "Ein Viertel", 5: "Ein Fünftel" };

const coef = (a: number) => (a === 1 ? "x" : `${a}x`);
const sack = (n: number): WaageStueck[] => Array.from({ length: n }, () => ({ t: "x" }));
const gew = (wert: number): WaageStueck => ({ t: "g", wert });

const text = (sorte: string, t: string): Teil => ({ sorte, inhalt: { art: "text", text: t }, label: sorte === "aufgabe" ? t : sorte === "schritt" ? "Umformung" : sorte === "gleichung" ? "Gleichung" : "Lösung" });
const tex = (sorte: string, t: string): Teil => text(sorte, `$${t}$`);
const waage = (links: WaageStueck[], rechts: WaageStueck[]): Teil => ({ sorte: "waage", inhalt: { art: "waage", links, rechts }, label: "Waage" });
const loesungKarte = (stufe: Stufe, l: Loes): Teil => {
  if (l.art === "keine") return tex("loesung", "L = \\{\\}");
  if (l.art === "alle") return tex("loesung", "L = \\mathbb{Q}");
  return tex("loesung", stufe === 1 ? `x = ${l.w}` : `L = \\{${l.w}\\}`);
};

interface Gruppe { loes: Loes; teile: Teil[] }
const schl = (l: Loes) => (l.art === "eine" ? `L:${l.w}` : `L:${l.art}`);

/** Gruppe erzeugen, bis ihre Lösung noch nicht vorkommt */
function frei(benutzt: Set<string>, erzeuge: () => Gruppe | null): Gruppe {
  for (let i = 0; i < 500; i++) {
    const g = erzeuge();
    if (!g || benutzt.has(schl(g.loes))) continue;
    benutzt.add(schl(g.loes));
    return g;
  }
  throw new Error("Keine freie Lösung gefunden");
}

type Bauer = (r: Zufall, stufe: Stufe) => Gruppe | null;
const vier = (stufe: Stufe, loes: Loes, aufgabe: string, waageKarte: Teil, gleichung: string): Gruppe =>
  ({ loes, teile: [text("aufgabe", aufgabe), waageKarte, tex("gleichung", gleichung), loesungKarte(stufe, loes)] });

const plus: Bauer = (r, s) => {
  const a = ganz(r, 2, 9), x = ganz(r, 2, 12), b = a + x;
  return vier(s, { art: "eine", w: x }, `Ich denke mir eine Zahl. Addiere ich ${a}, erhalte ich ${b}.`, waage([...sack(1), gew(a)], [gew(b)]), `x + ${a} = ${b}`);
};
const mal: Bauer = (r, s) => {
  const a = ganz(r, 2, 5), x = ganz(r, 2, 9), b = a * x;
  return vier(s, { art: "eine", w: x }, `Das ${MW[a]} einer Zahl ist ${b}.`, waage(sack(a), [gew(b)]), `${a}x = ${b}`);
};
const malPlus: Bauer = (r, s) => {
  const a = s === 1 ? ganz(r, 2, 3) : ganz(r, 2, 4), c = ganz(r, 1, 8), x = ganz(r, s === 1 ? 2 : 1, 9), b = a * x + c;
  return vier(s, { art: "eine", w: x }, `Das ${MW[a]} einer Zahl, vermehrt um ${c}, ist ${b}.`, waage([...sack(a), gew(c)], [gew(b)]), `${a}x + ${c} = ${b}`);
};
const beideSeiten: Bauer = (r, s) => {
  const d = ganz(r, 1, 2), a = ganz(r, d + 1, 4), x = ganz(r, 1, 8), c = ganz(r, 1, 8), e = (a - d) * x + c;
  const rechts = d === 1 ? "die Zahl" : `das ${MW[d]} der Zahl`;
  return vier(s, { art: "eine", w: x }, `Das ${MW[a]} einer Zahl, vermehrt um ${c}, ist so groß wie ${rechts}, vermehrt um ${e}.`,
    waage([...sack(a), gew(c)], [...sack(d), gew(e)]), `${coef(a)} + ${c} = ${coef(d)} + ${e}`);
};
const klammer: Bauer = (r, s) => {
  const a = ganz(r, 2, 4), c = ganz(r, 1, 6), x = ganz(r, 1, 8), b = a * (x + c);
  const buendel: WaageStueck = { t: "b", inhalt: [{ t: "x" }, gew(c)] };
  return vier(s, { art: "eine", w: x }, `Addiere ich zu einer Zahl ${c} und ${VERB[a]} die Summe, erhalte ich ${b}.`,
    waage(Array.from({ length: a }, () => buendel), [gew(b)]), `${a}(x + ${c}) = ${b}`);
};

// Stufe 3: Wortaufgabe, Gleichung, Umformung, Lösungsmenge
const drei = (loes: Loes, aufgabe: string, gleichung: string, schritt: string): Gruppe =>
  ({ loes, teile: [text("aufgabe", aufgabe), tex("gleichung", gleichung), tex("schritt", schritt), loesungKarte(3, loes)] });

const bruch: Bauer = (r) => {
  const a = ganz(r, 2, 5), c = ganz(r, 1, 5), b = ganz(r, c + 1, c + 6);
  return drei({ art: "eine", w: a * (b - c) }, `${BRUCH[a]} einer Zahl, vermehrt um ${c}, ergibt ${b}.`, `\\frac{x}{${a}} + ${c} = ${b}`, `\\frac{x}{${a}} = ${b - c}`);
};
const klammerMinus: Bauer = (r) => {
  const a = ganz(r, 2, 4), c = ganz(r, 1, 4), x = ganz(r, c + 1, c + 6), b = a * (x - c);
  return drei({ art: "eine", w: x }, `Subtrahiere ich von einer Zahl ${c} und ${VERB[a]} das Ergebnis, erhalte ich ${b}.`, `${a}(x - ${c}) = ${b}`, `${a}x - ${a * c} = ${b}`);
};
const negativ: Bauer = (r) => {
  // a − d ≥ 2, sonst steht „x = −t“ schon als Umformung da und ist mit der Lösungskarte geschenkt
  const d = ganz(r, 1, 2), a = ganz(r, d + 2, 4), t = ganz(r, 1, 6), c = ganz(r, (a - d) * t + 1, (a - d) * t + 6), e = c - (a - d) * t;
  const rechts = d === 1 ? "die Zahl" : `das ${MW[d]} der Zahl`;
  return drei({ art: "eine", w: -t }, `Das ${MW[a]} einer Zahl, vermehrt um ${c}, ist so groß wie ${rechts}, vermehrt um ${e}.`,
    `${coef(a)} + ${c} = ${coef(d)} + ${e}`, `${coef(a - d)} = ${e - c}`);
};
const sonder = (alle: boolean): Bauer => (r) => {
  const a = ganz(r, 2, 4), c = ganz(r, 1, 5), e = alle ? a * c : a * c + waehle(r, [-2, -1, 1, 2, 3]);
  if (e < 1) return null;
  return drei(alle ? { art: "alle" } : { art: "keine" }, `Das ${MW[a]} der Summe aus einer Zahl und ${c} ist so groß wie das ${MW[a]} der Zahl, vermehrt um ${e}.`,
    `${a}(x + ${c}) = ${a}x + ${e}`, `${a}x + ${a * c} = ${a}x + ${e}`);
};

const NOM: Record<string, string> = { aufgabe: "der Aufgabe", waage: "der Waage", gleichung: "der Gleichung", schritt: "dem Umformungsschritt", loesung: "der Lösungskarte" };
/** Haben beide Karten dieselbe Art, hilft nur die Nummer auf der Karte */
const nenne = (k: Karte, u: Karte): string => (k.sorte === u.sorte ? `Karte ${k.id + 1}` : NOM[k.sorte]);
const AUSSAGE: Record<string, string> = { eine: "gibt es genau eine Lösung", keine: "gibt es keine Lösung", alle: "ist die Gleichung für jede Zahl wahr" };

export function gleichungsMemory(stufe: Stufe, r: Zufall): PaareAufgabe {
  const benutzt = new Set<string>();
  const bauer: Bauer[] =
    stufe === 1 ? [plus, mal, malPlus, waehle(r, [plus, mal, malPlus])]
    : stufe === 2 ? [malPlus, beideSeiten, klammer, waehle(r, [malPlus, beideSeiten, klammer])]
    : [bruch, klammerMinus, negativ, sonder(false), sonder(true)];
  const gs = mische(r, bauer).map((b) => frei(benutzt, () => b(r, stufe)));
  const loes = gs.map((g) => g.loes);

  return {
    karten: stapel(r, gs.map((g) => g.teile)),
    gruppen: gs.length,
    groesse: 4,
    fehlerMax: FEHLER[stufe],
    breite: 210,
    schluessel: loes.map(schl),
    start: stufe === 3
      ? "Vier Karten gehören zusammen: Aufgabe, Gleichung, Umformung und Lösung. Decke eine nach der anderen auf." + " Passt eine Karte nicht, drehen sich die Karten wieder um. Hättest du es wissen können, kostet das ein Herz."
      : "Vier Karten gehören zusammen: Aufgabe, Waage, Gleichung und Lösung. Decke eine nach der anderen auf." + " Passt eine Karte nicht, drehen sich die Karten wieder um. Hättest du es wissen können, kostet das ein Herz.",
    warum: (a, b) => {
      const A = loes[a.gruppe], B = loes[b.gruppe];
      if (A.art !== B.art) return `Bei ${nenne(a, b)} ${AUSSAGE[A.art]}, bei ${nenne(b, a)} ${AUSSAGE[B.art]}.`;
      if (A.art !== "eine" || B.art !== "eine") return "Diese Karten gehören zu verschiedenen Gleichungen.";
      if (A.w < 0 !== B.w < 0) {
        const [neg, pos] = A.w < 0 ? [a, b] : [b, a];
        return `Die gesuchte Zahl ist bei ${nenne(neg, pos)} negativ, bei ${nenne(pos, neg)} positiv.`;
      }
      const [lo, hi] = A.w < B.w ? [a, b] : [b, a];
      return `Die gesuchte Zahl ist bei ${nenne(lo, hi)} kleiner als bei ${nenne(hi, lo)}.`;
    },
    gefunden: (g) => {
      const l = loes[g];
      if (l.art === "keine") return "Passt. Die Gleichung wird nie wahr, $L = \\{\\}$.";
      if (l.art === "alle") return "Passt. Die Gleichung ist immer wahr, $L = \\mathbb{Q}$.";
      return stufe === 1 ? `Passt. Die Lösung ist $x = ${l.w}$.` : `Passt. Die Lösungsmenge ist $L = \\{${l.w}\\}$.`;
    },
  };
}

export const GLEICHUNG_ZIEL = "Finde alle Vierergruppen. Ein Herz verlierst du nur, wenn die falsche oder die passende Karte schon einmal offen war.";
export const GLEICHUNG_STUFEN = {
  1: "4 einfache Gleichungen mit Waage.",
  2: "4 Gleichungen mit Klammern und x auf beiden Seiten.",
  3: "5 Gleichungen mit Brüchen, negativer Lösung und Sonderfällen.",
} as const;
