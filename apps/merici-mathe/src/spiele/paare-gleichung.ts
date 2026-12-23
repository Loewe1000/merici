// Gleichungs-Memory (Klasse 8, Kapitel 1 Gleichungen): Quartette zu einer Gleichung.
// Stufe 1 und 2: Wortaufgabe, Waagenbild, Gleichung und Lösung (Stufe 1: x + a = b, a · x = b, a · x + c = b;
// Stufe 2: Klammern und x auf beiden Seiten). Stufe 3: Wortaufgabe, Gleichung, Umformung und Lösungsmenge mit Brüchen,
// negativer Lösung und den Sonderfällen „keine Lösung“ und „alle Zahlen“ als eigene Gruppen.
import { ganz, mische, stapel, waehle, type Karte, type PaareAufgabe, type Schloss, type Trophaee, type WaageStueck, type Zufall } from "./paare";

type Loes = { art: "eine"; w: number } | { art: "keine" } | { art: "alle" };
type Teil = Omit<Karte, "id" | "gruppe">;
type Stufe = 1 | 2 | 3;

const FEHLER: Record<Stufe, number> = { 1: 5, 2: 5, 3: 10 };
const MW: Record<number, string> = { 2: "Doppelte", 3: "Dreifache", 4: "Vierfache", 5: "Fünffache" };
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

/** eine Seite der Gleichung a·(x + c)/n + d, als Term zum Zeigen und zum Ausrechnen */
interface Seite { tex: string; wert: (x: number) => number }
const seite = (tex: string, wert: (x: number) => number): Seite => ({ tex, wert });
const zahlSeite = (b: number): Seite => seite(String(b), () => b);
interface Gruppe { loes: Loes; teile: Teil[]; links: Seite; rechts: Seite }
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
const vier = (stufe: Stufe, loes: Loes, aufgabe: string, waageKarte: Teil, links: Seite, rechts: Seite): Gruppe =>
  ({ loes, links, rechts, teile: [text("aufgabe", aufgabe), waageKarte, tex("gleichung", `${links.tex} = ${rechts.tex}`), loesungKarte(stufe, loes)] });

const plus: Bauer = (r, s) => {
  const a = ganz(r, 2, 9), x = ganz(r, 2, 12), b = a + x;
  return vier(s, { art: "eine", w: x }, `Eine Zahl plus ${a} ergibt ${b}.`, waage([...sack(1), gew(a)], [gew(b)]), seite(`x + ${a}`, (v) => v + a), zahlSeite(b));
};
const mal: Bauer = (r, s) => {
  const a = ganz(r, 2, 5), x = ganz(r, 2, 9), b = a * x;
  return vier(s, { art: "eine", w: x }, `Das ${MW[a]} einer Zahl ist ${b}.`, waage(sack(a), [gew(b)]), seite(`${a}x`, (v) => a * v), zahlSeite(b));
};
const malPlus: Bauer = (r, s) => {
  const a = s === 1 ? ganz(r, 2, 3) : ganz(r, 2, 4), c = ganz(r, 1, 8), x = ganz(r, s === 1 ? 2 : 1, 9), b = a * x + c;
  return vier(s, { art: "eine", w: x }, `Das ${MW[a]} einer Zahl plus ${c} ist ${b}.`, waage([...sack(a), gew(c)], [gew(b)]), seite(`${a}x + ${c}`, (v) => a * v + c), zahlSeite(b));
};
const beideSeiten: Bauer = (r, s) => {
  const d = ganz(r, 1, 2), a = ganz(r, d + 1, 4), x = ganz(r, 1, 8), c = ganz(r, 1, 8), e = (a - d) * x + c;
  const rechts = d === 1 ? "die Zahl" : `das ${MW[d]}`;
  return vier(s, { art: "eine", w: x }, `Das ${MW[a]} einer Zahl plus ${c} ist so viel wie ${rechts} plus ${e}.`,
    waage([...sack(a), gew(c)], [...sack(d), gew(e)]), seite(`${coef(a)} + ${c}`, (v) => a * v + c), seite(`${coef(d)} + ${e}`, (v) => d * v + e));
};
const klammer: Bauer = (r, s) => {
  const a = ganz(r, 2, 4), c = ganz(r, 1, 6), x = ganz(r, 1, 8), b = a * (x + c);
  const buendel: WaageStueck = { t: "b", inhalt: [{ t: "x" }, gew(c)] };
  return vier(s, { art: "eine", w: x }, `Eine Zahl plus ${c}, alles mal ${a}, ergibt ${b}.`,
    waage(Array.from({ length: a }, () => buendel), [gew(b)]), seite(`${a}(x + ${c})`, (v) => a * (v + c)), zahlSeite(b));
};

// Stufe 3: Wortaufgabe, Gleichung, Umformung, Lösungsmenge
const drei = (loes: Loes, aufgabe: string, links: Seite, rechts: Seite, schritt: string): Gruppe =>
  ({ loes, links, rechts, teile: [text("aufgabe", aufgabe), tex("gleichung", `${links.tex} = ${rechts.tex}`), tex("schritt", schritt), loesungKarte(3, loes)] });

const bruch: Bauer = (r) => {
  const a = ganz(r, 2, 5), c = ganz(r, 1, 5), b = ganz(r, c + 1, c + 6);
  return drei({ art: "eine", w: a * (b - c) }, `${BRUCH[a]} einer Zahl plus ${c} ergibt ${b}.`, seite(`\\frac{x}{${a}} + ${c}`, (v) => v / a + c), zahlSeite(b), `\\frac{x}{${a}} = ${b - c}`);
};
const klammerMinus: Bauer = (r) => {
  const a = ganz(r, 2, 4), c = ganz(r, 1, 4), x = ganz(r, c + 1, c + 6), b = a * (x - c);
  return drei({ art: "eine", w: x }, `Eine Zahl minus ${c}, alles mal ${a}, ergibt ${b}.`, seite(`${a}(x - ${c})`, (v) => a * (v - c)), zahlSeite(b), `${a}x - ${a * c} = ${b}`);
};
const negativ: Bauer = (r) => {
  // a − d ≥ 2, sonst steht „x = −t“ schon als Umformung da und ist mit der Lösungskarte geschenkt
  const d = ganz(r, 1, 2), a = ganz(r, d + 2, 4), t = ganz(r, 1, 6), c = ganz(r, (a - d) * t + 1, (a - d) * t + 6), e = c - (a - d) * t;
  const rechts = d === 1 ? "die Zahl" : `das ${MW[d]}`;
  return drei({ art: "eine", w: -t }, `Das ${MW[a]} einer Zahl plus ${c} ist so viel wie ${rechts} plus ${e}.`,
    seite(`${coef(a)} + ${c}`, (v) => a * v + c), seite(`${coef(d)} + ${e}`, (v) => d * v + e), `${coef(a - d)} = ${e - c}`);
};
const sonder = (alle: boolean): Bauer => (r) => {
  const a = ganz(r, 2, 4), c = ganz(r, 1, 5), e = alle ? a * c : a * c + waehle(r, [-2, -1, 1, 2, 3]);
  if (e < 1) return null;
  return drei(alle ? { art: "alle" } : { art: "keine" }, `Eine Zahl plus ${c}, alles mal ${a}, ist so viel wie das ${MW[a]} der Zahl plus ${e}.`,
    seite(`${a}(x + ${c})`, (v) => a * (v + c)), seite(`${a}x + ${e}`, (v) => a * v + e), `${a}x + ${a * c} = ${a}x + ${e}`);
};

const NOM: Record<string, string> = { aufgabe: "der Aufgabe", waage: "der Waage", gleichung: "der Gleichung", schritt: "dem Umformungsschritt", loesung: "der Lösungskarte" };
/** Haben beide Karten dieselbe Art, hilft nur die Nummer auf der Karte */
const nenne = (k: Karte, u: Karte): string => (k.sorte === u.sorte ? `Karte ${k.id + 1}` : NOM[k.sorte]);
const AUSSAGE: Record<string, string> = { eine: "gibt es genau eine Lösung", keine: "gibt es keine Lösung", alle: "ist die Gleichung für jede Zahl wahr" };

/**
 * Neues Schloss gleicher Bauart mit neuer Lösung: die Lösung stand eben noch auf der Karte, hier muss wirklich gerechnet werden.
 * Bei den Sonderfällen entscheidet der Zufall, ob das neue Schloss mit jeder oder mit keiner Zahl aufgeht.
 */
function schloss(r: Zufall, g: Gruppe, probe: number): Schloss {
  const l = g.loes;
  const a = g.links.wert(1) - g.links.wert(0);
  if (l.art !== "eine") {
    const alle = r() < 0.5, null0 = g.links.wert(0), e = alle ? null0 : null0 + waehle(r, [1, 2, 3]);
    return { linksTerm: g.links.tex, rechtsTerm: `${a}x + ${e}`, code: alle ? "alle" : "keine", links: g.links.wert, rechts: (v) => a * v + e };
  }
  const d = g.rechts.wert(1) - g.rechts.wert(0);
  const zahlen = l.w < 0 ? [-1, -2, -3, -4, -5, -6, -7, -8] : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  // bei negativer Lösung passt manchmal keine zweite negative Zahl zur linken Seite, dann darf die neue Lösung positiv sein
  const reihe = [...mische(r, zahlen), ...(l.w < 0 ? [1, 2, 3, 4, 5, 6] : [15, 18, 20, 24, 25])];
  for (const w of reihe) {
    if (w === l.w || w === probe) continue;
    const links = g.links.wert(w), e = links - d * w;
    // x : a muss aufgehen und die neue rechte Zahl positiv sein
    if (!Number.isInteger(links) || e < 1) continue;
    return { linksTerm: g.links.tex, rechtsTerm: d === 0 ? String(e) : `${coef(d)} + ${e}`, code: w, links: g.links.wert, rechts: (v) => d * v + e };
  }
  return { linksTerm: g.links.tex, rechtsTerm: g.rechts.tex, code: l.w, links: g.links.wert, rechts: g.rechts.wert };
}

/** Zug an der Waage: erst vorhersagen (nie mit der Lösung selbst geprobt, so kippt die Waage), dann das neue Schloss */
function trophaee(r: Zufall, g: Gruppe, stufe: Stufe): Trophaee {
  const l = g.loes;
  // nur ganze Zahlen abfragen: bei Brüchen passt die nächste Zahl oft erst um den Nenner weiter
  const nah = l.art === "eine" ? mische(r, [-1, 1, 2]).map((d) => l.w + d) : [ganz(r, 2, 4)];
  const weiter = l.art === "eine" ? [3, -2, 4, 5, -3, -4, -5, 6].map((d) => l.w + d) : [];
  const x = [...nah, ...weiter].find((v) => Number.isInteger(g.links.wert(v))) ?? 0;
  const zeile = l.art === "keine" ? "$L = \\{\\}$" : l.art === "alle" ? "$L = \\mathbb{Q}$" : stufe === 1 ? `$x = ${l.w}$` : `$L = \\{${l.w}\\}$`;
  return {
    zeile,
    zug: "waage",
    waage: { probe: { x, linksTerm: g.links.tex, rechtsTerm: g.rechts.tex, links: g.links.wert(x), rechts: g.rechts.wert(x) }, schloss: schloss(r, g, x) },
  };
}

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
    trophaeen: gs.map((g) => trophaee(r, g, stufe)),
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

export const GLEICHUNG_ZIEL = "Finde alle Vierergruppen und hole im Schnitt einen Punkt je Fund. Ein Herz verlierst du nur, wenn die falsche oder die passende Karte schon einmal offen war.";
export const GLEICHUNG_STUFEN = {
  1: "4 einfache Gleichungen mit Waage.",
  2: "4 Gleichungen mit Klammern und x auf beiden Seiten.",
  3: "5 Gleichungen mit Brüchen, negativer Lösung und Sonderfällen.",
} as const;
