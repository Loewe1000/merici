// Faktor-Falle (Kl. 11 · Kap. 3): Ein Polynom f hängt als „Schloss“ im Bild. Das Kind setzt Linearfaktoren (px + q) aus einer
// Leiste in die Zerlegung. Passt das Produkt, springt das Schloss auf. Mit dem Einsetz-Rechner kann es Stellen testen
// (f(x) = 0 verrät die Nullstelle). Reine Logik ohne React (Oberfläche: ui/FaktorFalle.tsx).

export type Stufe = 1 | 2 | 3;

/** Linearfaktor p·x + q mit p > 0 und ggT(p, q) = 1 */
export interface Faktor { p: number; q: number }
/** Koeffizienten aufsteigend: c[k] ist der Koeffizient von x^k */
export type Poly = number[];

export interface FRunde {
  stufe: Stufe;
  schloss: Poly;
  grad: number;
  /** die Lösung (Reihenfolge ist egal) */
  loesung: Faktor[];
  /** die Leiste, gemischt; jede Karte darf beliebig oft benutzt werden */
  karten: Faktor[];
  /** Stufe 1: das Absolutglied des Produkts der gesetzten Faktoren wird gezeigt */
  vorschau: boolean;
}

export const gleicheFaktoren = (a: Faktor, b: Faktor) => a.p === b.p && a.q === b.q;

export function mal(a: Poly, b: Poly): Poly {
  const c = new Array(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => { c[i + j] += x * y; }));
  return c;
}

export function produkt(fs: readonly Faktor[]): Poly {
  return fs.reduce<Poly>((acc, f) => mal(acc, [f.q, f.p]), [1]);
}

export function auswerten(c: Poly, x: number): number {
  let y = 0;
  for (let k = c.length - 1; k >= 0; k--) y = y * x + c[k];
  return Math.round(y * 1e9) / 1e9;
}

export const gleichPoly = (a: Poly, b: Poly) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Ist (p·x + q) ein Teiler von f? Exakt mit ganzen Zahlen: f(−q/p) · p^grad = 0 */
export function istTeiler(c: Poly, f: Faktor): boolean {
  const g = c.length - 1;
  let s = 0;
  for (let k = 0; k <= g; k++) s += c[k] * Math.pow(-f.q, k) * Math.pow(f.p, g - k);
  return s === 0;
}

export const nullstelle = (f: Faktor) => -f.q / f.p;

const ggT = (a: number, b: number): number => (b === 0 ? Math.abs(a) : ggT(b, a % b));

// ---------- Schreibweisen (TeX) ----------

export function faktorTex(f: Faktor): string {
  const px = f.p === 1 ? "x" : `${f.p}x`;
  if (f.q === 0) return px;
  return `(${px} ${f.q < 0 ? "−" : "+"} ${Math.abs(f.q)})`;
}

export function polyTex(c: Poly): string {
  let s = "";
  for (let k = c.length - 1; k >= 0; k--) {
    const a = c[k];
    if (a === 0) continue;
    const x = k === 0 ? "" : k === 1 ? "x" : `x^{${k}}`;
    const betrag = Math.abs(a);
    const zahl = betrag === 1 && k > 0 ? "" : String(betrag);
    s += s === "" ? (a < 0 ? "−" : "") + zahl + x : ` ${a < 0 ? "−" : "+"} ${zahl}${x}`;
  }
  return s === "" ? "0" : s;
}

/** Zerlegung mit Potenzen für mehrfache Faktoren: (x − 2)^2 (x + 1) */
export function zerlegungTex(fs: readonly Faktor[]): string {
  const gruppen: { f: Faktor; n: number }[] = [];
  for (const f of fs) {
    const g = gruppen.find((x) => gleicheFaktoren(x.f, f));
    if (g) g.n++; else gruppen.push({ f, n: 1 });
  }
  gruppen.sort((a, b) => nullstelle(a.f) - nullstelle(b.f));
  return gruppen.map(({ f, n }) => {
    const t = faktorTex(f);
    return n === 1 ? t : `${t.startsWith("(") ? t : `(${t})`}^{${n}}`;
  }).join(" ");
}

// ---------- Erzeugen ----------

const ganz = (rnd: () => number, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
function mischen<T>(rnd: () => number, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const fakt = (p: number, q: number): Faktor => ({ p, q });
const einzigartig = (fs: Faktor[]): Faktor[] => fs.filter((f, i) => fs.findIndex((g) => gleicheFaktoren(f, g)) === i);

/**
 * Stufe 1: Grad 3, drei verschiedene ganze Nullstellen (verschiedene Beträge), drei Ablenker (zwei mit umgedrehtem Vorzeichen, einer mit anderer Zahl).
 * Stufe 2: Grad 3 mit einer doppelten Nullstelle, dazu ein Faktor mit Leitkoeffizient 2 in der Hälfte der Fälle, ohne Vorschau.
 * Stufe 3: Grad 4: doppelte Nullstelle, ein Faktor (2x − c) und ein weiterer einfacher Faktor, ohne Vorschau.
 */
export function bauen(stufe: Stufe, rnd: () => number): FRunde {
  for (let versuch = 0; versuch < 2000; versuch++) {
    let loesung: Faktor[];
    let karten: Faktor[];
    if (stufe === 1) {
      const [b1, b2, b3, andere] = mischen(rnd, [1, 2, 3, 4, 5]);
      const betraege = [b1, b2, b3];
      const nst = betraege.map((b) => (rnd() < 0.5 ? b : -b));
      loesung = nst.map((a) => fakt(1, -a));
      // nicht nur Vorzeichenpaare, sonst reicht das Durchprobieren von 8 Kombinationen
      karten = [...loesung, fakt(1, nst[0]), fakt(1, nst[1]), fakt(1, rnd() < 0.5 ? andere : -andere)];
    } else if (stufe === 2) {
      const [a, b, c] = mischen(rnd, [1, 2, 3, 4, 5]).slice(0, 3).map((x) => (rnd() < 0.5 ? x : -x));
      if (rnd() < 0.5) {
        loesung = [fakt(1, -a), fakt(1, -a), fakt(1, -b)];
        karten = [fakt(1, -a), fakt(1, a), fakt(1, -b), fakt(1, b), fakt(1, -c), fakt(1, c)];
      } else {
        const z = 2 * ganz(rnd, 0, 1) + 1; // 1 oder 3
        const vz = rnd() < 0.5 ? 1 : -1;
        const mit = fakt(2, -vz * z);
        loesung = [mit, fakt(1, -a), fakt(1, -b)];
        karten = [mit, fakt(2, vz * z), fakt(1, -a), fakt(1, a), fakt(1, -b), fakt(1, b), fakt(1, -c)];
      }
    } else {
      const [a, d, e] = mischen(rnd, [1, 2, 3, 4]).slice(0, 3).map((x) => (rnd() < 0.5 ? x : -x));
      const c = [1, 3, 5][ganz(rnd, 0, 2)] * (rnd() < 0.5 ? 1 : -1);
      const mit = fakt(2, -c);
      loesung = [fakt(1, -a), fakt(1, -a), mit, fakt(1, -d)];
      karten = [fakt(1, -a), fakt(1, a), mit, fakt(2, c), fakt(1, -d), fakt(1, d), fakt(1, -e), fakt(Math.abs(c), -2 * Math.sign(c))];
    }
    karten = einzigartig(karten);
    if (karten.some((f) => ggT(f.p, f.q) !== 1 || f.p <= 0)) continue;
    const schloss = produkt(loesung);
    const r: FRunde = { stufe, schloss, grad: loesung.length, loesung, karten: mischen(rnd, karten), vorschau: stufe === 1 };
    if (rundeFehler(r) === null) return r;
  }
  throw new Error("Faktor-Falle: keine Runde gefunden");
}

export function baueRunden(stufe: Stufe, anzahl: number, rnd: () => number): FRunde[] {
  const alle: FRunde[] = [];
  let versuche = 0;
  while (alle.length < anzahl && versuche++ < 200) {
    const r = bauen(stufe, rnd);
    if (alle.some((x) => gleichPoly(x.schloss, r.schloss))) continue;
    alle.push(r);
  }
  return alle;
}

/** Selbstprüfung (für Tests): null = in Ordnung */
export function rundeFehler(r: FRunde): string | null {
  if (!gleichPoly(produkt(r.loesung), r.schloss)) return "Lösung ergibt nicht das Schloss";
  if (r.schloss.length - 1 !== r.grad) return "Grad stimmt nicht";
  if (!r.loesung.every((f) => r.karten.some((k) => gleicheFaktoren(k, f)))) return "Lösung nicht in der Leiste";
  if (r.karten.length < 6) return "zu wenige Karten";
  // eindeutig: nur die Lösung als Multimenge ergibt das Schloss (Eindeutigkeit der Primfaktorzerlegung); Gegenprobe über alle Wahlen
  let treffer = 0;
  const wahl = (i: number, start: number, gewaehlt: Faktor[]) => {
    if (i === r.grad) { if (gleichPoly(produkt(gewaehlt), r.schloss)) treffer++; return; }
    for (let k = start; k < r.karten.length; k++) wahl(i + 1, k, [...gewaehlt, r.karten[k]]);
  };
  wahl(0, 0, []);
  if (treffer !== 1) return `Zerlegung nicht eindeutig (${treffer})`;
  // keine Nullstelle über Ablenker: Ablenker, die auch Teiler sind, müssen zur Lösung gehören
  const teilerKarten = r.karten.filter((k) => istTeiler(r.schloss, k));
  if (!teilerKarten.every((k) => r.loesung.some((l) => gleicheFaktoren(l, k)))) return "Ablenker ist Teiler";
  return null;
}

export interface Urteil { ok: boolean; text: string }

/** Prüft die gesetzten Faktoren (alle Plätze voll). Die Rückmeldung nennt die Lösung nie. */
export function urteil(r: FRunde, gesetzt: readonly Faktor[]): Urteil {
  if (gleichPoly(produkt(gesetzt), r.schloss)) return { ok: true, text: "" };
  const falsch = gesetzt.find((f) => !istTeiler(r.schloss, f));
  if (falsch) {
    // den falschen Faktor nicht nennen, sonst lässt sich die Zerlegung durch Ausschluss finden
    void falsch;
    return { ok: false, text: "Mindestens ein Faktor passt nicht. Prüfe die Nullstellen der Faktoren mit dem Einsetz-Rechner: Kommt 0 heraus?" };
  }
  return { ok: false, text: r.stufe === 1
    ? "Jeder Faktor passt, aber dir fehlt noch einer, oder einer ist doppelt gesetzt. Vergleiche mit den Nullstellen aus dem Rechner."
    : "Jeder Faktor teilt f, aber ihre Häufigkeit stimmt noch nicht. Kommt eine Nullstelle doppelt vor, oder fehlt eine?" };
}

/** Nullstelle als TeX, Brüche mit \frac (Faktoren sind gekürzt) */
export function nullstelleTex(f: Faktor): string {
  const q = -f.q;
  if (f.p === 1) return String(q).replace("-", "−");
  return `${q < 0 ? "−" : ""}\\frac{${Math.abs(q)}}{${f.p}}`;
}

/** Eingabe des Einsetz-Rechners: Zahl oder Bruch wie 2/3 (Komma oder Punkt, Minus als − oder -); null = keine Zahl */
export function leseBruch(text: string): number | null {
  const t = text.trim().replace(/\s/g, "").replace("−", "-");
  const m = t.match(/^(-?\d+(?:[.,]\d+)?)\/(\d+(?:[.,]\d+)?)$/);
  if (m) {
    const a = Number(m[1].replace(",", ".")), b = Number(m[2].replace(",", "."));
    return b === 0 ? null : a / b;
  }
  if (!/^-?\d+(?:[.,]\d+)?$/.test(t)) return null;
  return Number(t.replace(",", "."));
}
