// Genau rechnen mit Brüchen: ganze Zahlen und Brüche, auch negativ, immer gekürzt, Nenner immer positiv. Ein Bruch ist [Zähler, Nenner] und damit
// JSON-tauglich. Zwischenergebnisse dürfen beliebig groß werden (dann rechnet BigInt); passt das Ergebnis nicht mehr genau in eine Zahl,
// wirft die Rechnung, statt zu runden. Für ganze Vektoren und Ebenen gibt es content/exact.ts.
export type Bruch = readonly [zaehler: number, nenner: number];

const ggt = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const passt = Number.isSafeInteger;

function ausBig(z: bigint, n: bigint): Bruch {
  if (n === 0n) throw new Error("Bruch: Nenner 0");
  if (n < 0n) { z = -z; n = -n; }
  let a = z < 0n ? -z : z, b = n;
  while (b) [a, b] = [b, a % b];
  const zaehler = Number(z / (a || 1n)), nenner = Number(n / (a || 1n));
  if (!passt(zaehler) || !passt(nenner)) throw new Error("Bruch: Zahl zu groß");
  return [zaehler, nenner];
}

/** gekürzter Bruch: bruch(6, −8) = [−3, 4], bruch(5) = [5, 1] */
export function bruch(zaehler: number, nenner = 1): Bruch {
  if (!passt(zaehler) || !passt(nenner)) throw new Error(`Bruch: ${zaehler}/${nenner} ist kein Bruch aus ganzen Zahlen`);
  if (nenner === 0) throw new Error("Bruch: Nenner 0");
  const t = ggt(zaehler, nenner) * (nenner < 0 ? -1 : 1);
  return [zaehler / t || 0, nenner / t];
}
export const NULL: Bruch = [0, 1], EINS: Bruch = [1, 1];

const kreuz = (a: Bruch, b: Bruch, um: 1 | -1): Bruch => {
  const links = a[0] * b[1], rechts = b[0] * a[1], n = a[1] * b[1], z = links + um * rechts;
  return passt(links) && passt(rechts) && passt(n) && passt(z) ? bruch(z, n) : ausBig(BigInt(a[0]) * BigInt(b[1]) + BigInt(um) * BigInt(b[0]) * BigInt(a[1]), BigInt(a[1]) * BigInt(b[1]));
};
export const plus = (a: Bruch, b: Bruch): Bruch => kreuz(a, b, 1);
export const minus = (a: Bruch, b: Bruch): Bruch => kreuz(a, b, -1);
export const mal = (a: Bruch, b: Bruch): Bruch => { const z = a[0] * b[0], n = a[1] * b[1]; return passt(z) && passt(n) ? bruch(z, n) : ausBig(BigInt(a[0]) * BigInt(b[0]), BigInt(a[1]) * BigInt(b[1])); };
/** null = durch 0 geteilt */
export const durch = (a: Bruch, b: Bruch): Bruch | null => (b[0] === 0 ? null : mal(a, b[0] < 0 ? [-b[1], -b[0]] : [b[1], b[0]]));
export const negativ = (a: Bruch): Bruch => [-a[0] || 0, a[1]];
/** negativ: a ist kleiner, 0: gleich, positiv: a ist größer */
export const vergleiche = (a: Bruch, b: Bruch): number => Math.sign(minus(a, b)[0]);
export const gleich = (a: Bruch, b: Bruch): boolean => vergleiche(a, b) === 0;
export const summeVon = (liste: readonly Bruch[]): Bruch => liste.reduce(plus, NULL);
export const istGanz = (a: Bruch): boolean => a[1] === 1;
/** nur zum Zeichnen, nie zum Vergleichen */
export const alsZahl = (a: Bruch): number => a[0] / a[1];

/** „5/12“, „−3/4“, Nenner 1 als ganze Zahl „2“. gemischt: „2 1/3“ */
export function bruchText([z, n]: Bruch, gemischt = false): string {
  const vor = z < 0 ? "−" : "", betrag = Math.abs(z), ganz = Math.floor(betrag / n);
  if (n === 1) return vor + betrag;
  return gemischt && ganz > 0 ? `${vor}${ganz} ${betrag % n}/${n}` : `${vor}${betrag}/${n}`;
}

const ATOM = /^(?:(\d+) (\d+)\/(\d+)|(\d+)\/(\d+)|(\d+)(?:,(\d+))?)/;
/** als Kommazahl „−3,5“; geht sie nicht auf (höchstens 6 Stellen), als Bruch */
export function kommaText(b: Bruch): string {
  for (let k = 0, zehn = 1; k <= 6; k++, zehn *= 10) {
    const oben = mal(b, [zehn, 1]);
    if (!istGanz(oben)) continue;
    const ziffern = String(Math.abs(oben[0])).padStart(k + 1, "0");
    return `${oben[0] < 0 ? "−" : ""}${k ? `${ziffern.slice(0, -k)},${ziffern.slice(-k)}` : ziffern}`;
  }
  return bruchText(b);
}

/** Zahl am Anfang des Texts: „2 1/3“, „5/12“, „0,35“, „7“ */
function atom(text: string): { wert: Bruch; laenge: number } | null {
  const t = ATOM.exec(text);
  if (!t) return null;
  if (t[1] !== undefined) return t[3] === "0" || Number(t[3]) === 0 ? null : { wert: plus([Number(t[1]), 1], bruch(Number(t[2]), Number(t[3]))), laenge: t[0].length };
  if (t[4] !== undefined) return Number(t[5]) === 0 ? null : { wert: bruch(Number(t[4]), Number(t[5])), laenge: t[0].length };
  return { wert: bruch(Number(t[6] + (t[7] ?? "")), 10 ** (t[7]?.length ?? 0)), laenge: t[0].length };
}
const glatt = (text: string): string => text.replace(/[\u202f\u00a0]/g, " ").replace(/(\d) (?=\d{3}(?!\d|\/))/g, "$1").trim();

/** „−3/4“, „0,35“, „2 1/3“, „1 200“ → Bruch; null = keine Zahl */
export function bruchLesen(text: string): Bruch | null {
  const t = glatt(text), minusDavor = /^[−-]\s*/.exec(t)?.[0] ?? "", a = atom(t.slice(minusDavor.length));
  return a && a.laenge + minusDavor.length === t.length ? (minusDavor ? negativ(a.wert) : a.wert) : null;
}

/**
 * Wert einer Rechnung, genau: „3/4 + x · (2 − 1/3)“, „−2x + 5“. Punkt vor Strich, Klammern, Vorzeichen; ein Bruch „3/4“ (ohne Leerzeichen) ist EINE Zahl,
 * also 3 : 1/2 = 6. Buchstaben stehen für werte. null = unlesbar, Wert fehlt oder durch 0 geteilt.
 */
export function rechneGenau(term: string, werte: Readonly<Record<string, Bruch | null | undefined>> = {}): Bruch | null {
  const t = glatt(term);
  let i = 0;
  const luecke = () => { while (t[i] === " ") i++; };
  const zeichen = () => { luecke(); return t[i]; };
  const faktor = (): Bruch | null => {
    const z = zeichen();
    if (z === undefined) return null;
    if (z === "−" || z === "-") { i++; const f = faktor(); return f && negativ(f); }
    if (z === "(") { i++; const innen = summe(); if (zeichen() !== ")") return null; i++; return innen; }
    if (/[A-Za-z]/.test(z)) { i++; return werte[z] ?? null; }
    const a = atom(t.slice(i));
    if (!a) return null;
    i += a.laenge;
    return a.wert;
  };
  const produkt = (): Bruch | null => {
    let links = faktor();
    for (;;) {
      const op = zeichen();
      // „2x“, „3(x + 1)“: ohne Zeichen heißt mal
      const still = op !== undefined && /[A-Za-z(]/.test(op);
      if (!still && !/[·*:/]/.test(op ?? " ")) return links;
      if (!still) i++;
      const rechts = faktor();
      if (!links || !rechts) return null;
      links = still || op === "·" || op === "*" ? mal(links, rechts) : durch(links, rechts);
    }
  };
  const summe = (): Bruch | null => {
    let links = produkt();
    for (let op = zeichen(); op !== undefined && /[+−-]/.test(op); op = zeichen()) {
      i++;
      const rechts = produkt();
      if (!links || !rechts) return null;
      links = op === "+" ? plus(links, rechts) : minus(links, rechts);
    }
    return links;
  };
  const wert = summe();
  luecke();
  return i === t.length ? wert : null;
}
