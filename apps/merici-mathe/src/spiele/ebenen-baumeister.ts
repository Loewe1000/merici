// Ebenen-Baumeister (Q Kapitel 6): Das Kind baut zu einem Auftrag die Ebene als Koordinatengleichung a·x₁ + b·x₂ + c·x₃ = d.
// Die App prüft die Bedingungen des Auftrags der Reihe nach und nennt bei einem Fehler das Gegenbeispiel (ein Punkt, der
// nicht passt, oder ein Skalarprodukt, das 0 sein müsste), nie die Lösung. Rechnung exakt mit ganzen Zahlen.
import type { Rnd } from "./zufallslabor";
import { benannt, ganz, geradeTex, gitterVektoren, kreuz, mal, minus, parallel, plus, punktText, skalar, spalte, istNull, waehle, z, type V3 } from "./raum";

export type BStufe = 1 | 2 | 3;

export type Regel =
  /** der Punkt liegt in der Ebene (`name` zur Meldung) */
  | { art: "punkt"; name: string; at: V3 }
  /** der Normalenvektor ist ein Vielfaches von v */
  | { art: "parallel"; v: V3; text: string }
  /** der Normalenvektor steht senkrecht auf v */
  | { art: "ortho"; v: V3; text: string };

export interface BRunde {
  stufe: BStufe;
  auftrag: string;
  /** Punkte und Geraden, die im Bild stehen (die Gleichung der Referenzebene steht im Auftragstext) */
  punkte: { name: string; at: V3 }[];
  gerade?: { name: string; p: V3; u: V3 };
  ref?: { n: V3; d: number };
  regeln: Regel[];
  /** eine richtige Ebene: [a, b, c, d] */
  loesung: [number, number, number, number];
}

export const BAU_RUNDEN = 5;
export const BAU_FEHLER = 2;

export type BPruefung = { ok: true } | { ok: false; text: string; /** Punkt, der nicht passt (im Bild markieren) */ punkt?: V3; /** Formfehler der Eingabe (kein Rechenfehler, kostet keinen Versuch) */ form?: boolean };

const sub = (i: number) => ["₁", "₂", "₃"][i];
const unbekannte = (n: V3, d: number) => {
  const teile = n.map((c, i) => (c === 0 ? "" : `${c === 1 ? "" : c === -1 ? "−" : z(c)}x${sub(i)}`)).filter(Boolean);
  const links = teile.reduce((s, t, i) => (i === 0 ? t : t.startsWith("−") ? `${s} − ${t.slice(1)}` : `${s} + ${t}`), "");
  return `${links || "0"} = ${z(d)}`;
};
export const ebeneText = unbekannte;

export function pruefeEbene(r: BRunde, a: number, b: number, c: number, d: number): BPruefung {
  const n: V3 = [a, b, c];
  if (![a, b, c, d].every(Number.isInteger)) return { ok: false, form: true, text: "Trage ganze Zahlen ein. Bei Brüchen hilft es, die ganze Gleichung mit dem Nenner zu multiplizieren." };
  if (istNull(n)) return { ok: false, form: true, text: "Mit a = b = c = 0 ist es keine Ebene. Der Normalenvektor darf nicht der Nullvektor sein." };
  for (const g of r.regeln) {
    if (g.art === "punkt") {
      if (skalar(n, g.at) !== d) return { ok: false, text: `${g.name} ${punktText(g.at)} liegt nicht in deiner Ebene. Setze die Koordinaten in a · x₁ + b · x₂ + c · x₃ ein: Kommt genau d heraus?`, punkt: g.at };
    } else if (g.art === "parallel") {
      if (!parallel(n, g.v)) return { ok: false, text: `Dein Normalenvektor ${spalte(n)} ist kein Vielfaches von ${spalte(g.v)}. ${g.text}` };
    } else {
      const s = skalar(n, g.v);
      if (s !== 0) return { ok: false, text: `Dein Normalenvektor steht nicht senkrecht auf ${spalte(g.v)}: Das Skalarprodukt ist ${z(s)}, es müsste 0 sein. ${g.text}` };
    }
  }
  return { ok: true };
}

/** Die ganzzahligen Vektoren, die zu n senkrecht stehen (Beträge der Komponenten höchstens m) */
const senkrechte = (n: V3, m: number) => gitterVektoren(m).filter((v) => skalar(v, n) === 0);

const NORMALEN: V3[] = [[1, 2, -1], [2, 1, 1], [1, -2, 2], [2, 3, 1], [1, 1, 2], [3, 1, -1], [1, 2, 2], [2, -1, 3], [0, 1, 2], [2, 0, -1], [1, 1, 1]];

function randPunkt(rnd: Rnd, m = 3): V3 {
  return [ganz(rnd, -m, m), ganz(rnd, -m, m), ganz(rnd, -m, m)];
}

function stufe1(rnd: Rnd): BRunde {
  const n = waehle(rnd, NORMALEN);
  const vorzeichen = waehle(rnd, [1, -1]);
  const nn = mal(vorzeichen, n);
  const p = randPunkt(rnd, 3);
  if (rnd() < 0.5) {
    return {
      stufe: 1,
      auftrag: `Baue die Ebene durch den Punkt ${benannt("P", p)} mit dem Normalenvektor $\\vec{n}$ = ${spalte(nn)}.`,
      punkte: [{ name: "P", at: p }],
      regeln: [{ art: "punkt", name: "P", at: p }, { art: "parallel", v: nn, text: "Die Ebene soll genau diesen Normalenvektor haben (oder ein Vielfaches)." }],
      loesung: [nn[0], nn[1], nn[2], skalar(nn, p)],
    };
  }
  // parallel zu E, durch P, nicht E selbst
  let dE = ganz(rnd, -4, 4);
  while (skalar(nn, p) === dE) dE = ganz(rnd, -4, 4);
  return {
    stufe: 1,
    auftrag: `Baue die Ebene durch ${benannt("P", p)}, die zu E: ${unbekannte(nn, dE)} parallel ist, aber nicht E selbst.`,
    punkte: [{ name: "P", at: p }],
    ref: { n: nn, d: dE },
    regeln: [{ art: "punkt", name: "P", at: p }, { art: "parallel", v: nn, text: "Parallele Ebenen haben denselben Normalenvektor (oder ein Vielfaches)." }],
    loesung: [nn[0], nn[1], nn[2], skalar(nn, p)],
  };
}

function stufe2(rnd: Rnd): BRunde {
  if (rnd() < 0.3) {
    // Achsenabschnitte
    const w = [1, 2, 3, 4, 6, -1, -2, -3, -4, -6];
    const a = waehle(rnd, w), b = waehle(rnd, w), c = waehle(rnd, w);
    const n: V3 = [b * c, a * c, a * b];
    const g = n.reduce((s, x) => (s === 0 ? Math.abs(x) : gcd(s, x)), 0) || 1;
    const nn: V3 = [n[0] / g, n[1] / g, n[2] / g];
    const d = (a * b * c) / g;
    return {
      stufe: 2,
      auftrag: `Baue die Ebene, die die x₁-Achse bei ${z(a)}, die x₂-Achse bei ${z(b)} und die x₃-Achse bei ${z(c)} schneidet.`,
      punkte: [],
      regeln: [
        { art: "punkt", name: "Der Schnittpunkt mit der x₁-Achse", at: [a, 0, 0] },
        { art: "punkt", name: "Der Schnittpunkt mit der x₂-Achse", at: [0, b, 0] },
        { art: "punkt", name: "Der Schnittpunkt mit der x₃-Achse", at: [0, 0, c] },
      ],
      loesung: [nn[0], nn[1], nn[2], d],
    };
  }
  for (let v = 0; v < 500; v++) {
    const n = waehle(rnd, NORMALEN);
    const a = randPunkt(rnd, 2);
    const s = senkrechte(n, 3);
    const u = waehle(rnd, s), w = waehle(rnd, s);
    if (parallel(u, w)) continue;
    const b = plus(a, u), c = plus(a, w);
    const nn = kreuz(u, w);
    return {
      stufe: 2,
      auftrag: `Baue die Ebene durch die drei Punkte ${benannt("A", a)}, ${benannt("B", b)} und ${benannt("C", c)}.`,
      punkte: [{ name: "A", at: a }, { name: "B", at: b }, { name: "C", at: c }],
      regeln: [{ art: "punkt", name: "A", at: a }, { art: "punkt", name: "B", at: b }, { art: "punkt", name: "C", at: c }],
      loesung: [nn[0], nn[1], nn[2], skalar(nn, a)],
    };
  }
  throw new Error("baumeister stufe 2");
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

function stufe3(rnd: Rnd): BRunde {
  const art = waehle(rnd, ["senkrecht", "spann", "gerade-punkt"] as const);
  const kleine = gitterVektoren(2);
  for (let v = 0; v < 800; v++) {
    const p = randPunkt(rnd, 2);
    const u = waehle(rnd, kleine);
    if (art === "senkrecht") {
      const nE = waehle(rnd, NORMALEN);
      const nn = kreuz(u, nE);
      if (istNull(nn) || Math.max(...nn.map(Math.abs)) > 6) continue;
      const dE = ganz(rnd, -3, 3);
      return {
        stufe: 3,
        auftrag: `Baue eine Ebene, die die Gerade g: ${geradeTex(p, u)} enthält und auf E: ${unbekannte(nE, dE)} senkrecht steht.`,
        punkte: [],
        gerade: { name: "g", p, u },
        ref: { n: nE, d: dE },
        regeln: [
          { art: "ortho", v: u, text: "Die Gerade g muss in der Ebene liegen, also steht n senkrecht auf ihrer Richtung." },
          { art: "punkt", name: "Der Aufpunkt von g", at: p },
          { art: "ortho", v: nE, text: "Zwei Ebenen stehen senkrecht aufeinander, wenn ihre Normalenvektoren senkrecht aufeinander stehen." },
        ],
        loesung: [nn[0], nn[1], nn[2], skalar(nn, p)],
      };
    }
    const w = waehle(rnd, kleine);
    const nn = kreuz(u, w);
    if (parallel(u, w) || Math.max(...nn.map(Math.abs)) > 6) continue;
    if (art === "spann") {
      return {
        stufe: 3,
        auftrag: `Baue die Ebene durch ${benannt("P", p)}, die zu den Richtungen $\\vec{u}$ = ${spalte(u)} und $\\vec{v}$ = ${spalte(w)} parallel ist.`,
        punkte: [{ name: "P", at: p }],
        regeln: [
          { art: "punkt", name: "P", at: p },
          { art: "ortho", v: u, text: "Liegt u in der Ebene, steht n senkrecht auf u." },
          { art: "ortho", v: w, text: "Dasselbe gilt für v." },
        ],
        loesung: [nn[0], nn[1], nn[2], skalar(nn, p)],
      };
    }
    // Gerade und ein Punkt Q außerhalb: Q = p + w (w nicht parallel zu u)
    const q = plus(p, w);
    return {
      stufe: 3,
      auftrag: `Baue die Ebene, die die Gerade g: ${geradeTex(p, u)} enthält und durch ${benannt("Q", q)} geht.`,
      punkte: [{ name: "Q", at: q }],
      gerade: { name: "g", p, u },
      regeln: [
        { art: "ortho", v: u, text: "Die Gerade g muss in der Ebene liegen, also steht n senkrecht auf ihrer Richtung." },
        { art: "punkt", name: "Der Aufpunkt von g", at: p },
        { art: "punkt", name: "Q", at: q },
      ],
      loesung: [nn[0], nn[1], nn[2], skalar(nn, p)],
    };
  }
  throw new Error("baumeister stufe 3");
}

export function bauRunde(stufe: BStufe, rnd: Rnd): BRunde {
  return stufe === 1 ? stufe1(rnd) : stufe === 2 ? stufe2(rnd) : stufe3(rnd);
}

// ---------------------------------------------------------------------------------------------------------------
// Bild (Angaben für das räumliche Koordinatensystem coord3)
// ---------------------------------------------------------------------------------------------------------------

type Plane = { p: V3; u: V3; v: V3; r: [number, number]; s: [number, number] };

/** Ebenenstück um die Projektion von `mitte` auf die Ebene n·x = d (Halbseite `radius`) */
export function ebenenStueck(n: V3, d: number, mitte: V3, radius = 3): Plane {
  const nn = skalar(n, n);
  const f = (skalar(n, mitte) - d) / nn;
  const p = minus(mitte, mal(f, n)) as V3;
  const w = Math.abs(n[0]) <= Math.abs(n[1]) && Math.abs(n[0]) <= Math.abs(n[2]) ? ([1, 0, 0] as V3) : Math.abs(n[1]) <= Math.abs(n[2]) ? ([0, 1, 0] as V3) : ([0, 0, 1] as V3);
  const e1 = kreuz(n, w);
  const l1 = Math.sqrt(skalar(e1, e1));
  const u = mal(1 / l1, e1);
  const e2 = kreuz(n, u);
  const l2 = Math.sqrt(skalar(e2, e2));
  const v = mal(1 / l2, e2);
  return { p, u, v, r: [-radius, radius], s: [-radius, radius] };
}

export function schwerpunkt(ps: V3[]): V3 {
  const s = ps.reduce<V3>((a, b) => plus(a, b), [0, 0, 0]);
  return mal(1 / Math.max(1, ps.length), s);
}

/** Wichtige Punkte der Runde (für die Lage der Ebenenstücke im Bild) */
export function bildPunkte(r: BRunde): V3[] {
  const ps: V3[] = r.punkte.map((p) => p.at);
  if (r.gerade) ps.push(r.gerade.p);
  for (const g of r.regeln) if (g.art === "punkt") ps.push(g.at);
  return ps;
}
