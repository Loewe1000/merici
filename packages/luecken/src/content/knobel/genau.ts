// Genau rechnen für die Bilder und Regeln der Bretter „Karten legen“ und „Zahlen einstellen“: Kommazahlen ohne Rundungsreste,
// Brüche über die Reste beim Teilen, Aussagen über Zahlen, Diebe am Korb, Zahlenmaschine, Seerosen, Zahlenfolge, Würfelnetz.
// Alles rein, ohne Brett: dieselben Funktionen benutzen Oberfläche, Prüfung, Tests und Aufgabenautoren.
import { formatNumber } from "../check";
import type { Aussage, Karte, Maschine, Zelle } from "./typen";

/** Summen und Unterschiede von Kommazahlen: 0.1 + 0.2 → 0.3 */
export const genau = (wert: number): number => Math.round(wert * 1e6) / 1e6;
export const zeigZahl = (wert: number): string => formatNumber(genau(wert));

// ---------------------------------------------------------------------------
// Brüche als Kommazahl

export interface Dezimalzahl { ganz: number; /** Ziffern vor der Wiederholung bzw. alle, wenn sie aufhört */ vor: string; /** sich wiederholende Ziffern, "" = hört auf */ periode: string }

/** Kommazahl eines Bruchs über die Reste beim schriftlichen Teilen. null = Nenner 0 */
export function dezimalzahl(zaehler: number, nenner: number): Dezimalzahl | null {
  if (!Number.isInteger(zaehler) || !Number.isInteger(nenner) || nenner < 1 || zaehler < 0) return null;
  const gesehen = new Map<number, number>();
  let rest = zaehler % nenner, ziffern = "";
  while (rest !== 0 && !gesehen.has(rest)) {
    gesehen.set(rest, ziffern.length);
    rest *= 10;
    ziffern += Math.floor(rest / nenner);
    rest %= nenner;
  }
  const ab = rest === 0 ? ziffern.length : gesehen.get(rest)!;
  return { ganz: Math.floor(zaehler / nenner), vor: ziffern.slice(0, ab), periode: ziffern.slice(ab) };
}

/** „0,75“ oder mit so vielen Stellen „0,777777777…“ */
export function dezimalText(zahl: Dezimalzahl, stellen = 9): string {
  let ziffern = zahl.vor;
  if (zahl.periode) while (ziffern.length < stellen) ziffern += zahl.periode;
  const weiter = !!zahl.periode || ziffern.length > stellen;
  ziffern = ziffern.slice(0, stellen);
  return `${zahl.ganz}${ziffern ? "," + ziffern : ""}${weiter ? "…" : ""}`;
}

/** „0,65“ → [65, 100] */
export function bruchAus(text: string): [number, number] {
  const [ganz, nach = ""] = text.trim().split(",");
  return [Number(ganz + nach), 10 ** nach.length];
}
/** Liegt der Bruch echt zwischen den Grenzen („0,6“, „0,7“)? Verglichen wird über Kreuz, nie gerundet. */
export function liegtZwischen(zaehler: number, nenner: number, von?: string, bis?: string): boolean {
  if (von !== undefined) { const [z, n] = bruchAus(von); if (zaehler * n <= z * nenner) return false; }
  if (bis !== undefined) { const [z, n] = bruchAus(bis); if (zaehler * n >= z * nenner) return false; }
  return true;
}

// ---------------------------------------------------------------------------
// Aussagen über die Zahlen 1 bis 100

const quersumme = (n: number): number => [...String(n)].reduce((s, z) => s + Number(z), 0);
const istPrim = (n: number): boolean => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };

export function trifftZu(aussage: Aussage, zahl: number): boolean {
  switch (aussage.a) {
    case "teilbar": return zahl % aussage.n === 0;
    case "nichtTeilbar": return zahl % aussage.n !== 0;
    case "groesser": return zahl > aussage.n;
    case "kleiner": return zahl < aussage.n;
    case "quersumme": return quersumme(zahl) === aussage.n;
    case "einer": return zahl % 10 === aussage.n;
    case "primzahl": return istPrim(zahl);
    case "quadratzahl": return Number.isInteger(Math.sqrt(zahl));
    case "gleicheZiffern": return zahl >= 10 && new Set(String(zahl)).size === 1;
  }
}

const AUSSAGEN: [RegExp, Aussage["a"]][] = [
  [/^nicht durch (\d+) teilbar$/, "nichtTeilbar"], [/^durch (\d+) teilbar$/, "teilbar"], [/^größer als (\d+)$/, "groesser"], [/^kleiner als (\d+)$/, "kleiner"],
  [/^Quersumme (\d+)$/, "quersumme"], [/^Einerziffer (\d)$/, "einer"], [/^Primzahl$/, "primzahl"], [/^Quadratzahl$/, "quadratzahl"], [/^zwei gleiche Ziffern$/, "gleicheZiffern"],
];
/** Karte aus dem Wortlaut: aussage("durch 9 teilbar"), aussage("größer als 50"), aussage("Quersumme 9"), aussage("Primzahl") … */
export function aussage(text: string): Karte {
  for (const [muster, a] of AUSSAGEN) {
    const treffer = muster.exec(text);
    if (treffer) return { text, form: "aussage", aussage: (treffer[1] === undefined ? { a } : { a, n: Number(treffer[1]) }) as Aussage };
  }
  throw new Error(`Knobelbrett: unbekannte Aussage „${text}“`);
}

const HUNDERT = Array.from({ length: 100 }, (_, i) => i + 1);
/** Zahlen von 1 bis 100, auf die alle Aussagen zutreffen */
export const uebrigeZahlen = (aussagen: readonly Aussage[]): number[] => HUNDERT.filter((n) => aussagen.every((a) => trifftZu(a, n)));

// ---------------------------------------------------------------------------
// Diebe am Korb

const TEIL_NAMEN: Record<number, string> = { 2: "die Hälfte", 3: "ein Drittel", 4: "ein Viertel", 5: "ein Fünftel", 6: "ein Sechstel", 8: "ein Achtel", 10: "ein Zehntel" };
/** Karte eines Diebs: dieb("b", 3) = „nimmt ein Drittel“, dieb("s", 8) = „nimmt 8 Stück“ */
export const dieb = (art: "b" | "s", n: number): Karte => {
  if (art === "s") return { text: `nimmt ${n} Stück`, form: "dieb", nimmt: { stueck: n } };
  if (!TEIL_NAMEN[n]) throw new Error(`Knobelbrett: kein Name für den Teil 1/${n}`);
  return { text: `nimmt ${TEIL_NAMEN[n]}`, form: "dieb", nimmt: { teil: n } };
};

/** Bestand vor dem ersten und nach jedem Dieb; an der ersten Stelle, an der es nicht geht, steht der Grund und die Kette endet */
export function korbKette(start: number, karten: readonly (Karte | null)[]): { mengen: number[]; grund: string | null; dieb: number | null } {
  const mengen = [start];
  for (const [i, karte] of karten.entries()) {
    if (!karte?.nimmt) break;
    const da = mengen[mengen.length - 1], nimmt = karte.nimmt;
    if ("stueck" in nimmt) {
      if (nimmt.stueck > da) return { mengen, grund: "So viele sind nicht mehr im Korb.", dieb: i };
      mengen.push(da - nimmt.stueck);
    } else {
      if (da === 0) return { mengen, grund: "Der Korb ist schon leer.", dieb: i };
      if (da % nimmt.teil !== 0) return { mengen, grund: `${TEIL_NAMEN[nimmt.teil][0].toUpperCase()}${TEIL_NAMEN[nimmt.teil].slice(1)} von ${da} geht nicht auf.`, dieb: i };
      mengen.push(da - da / nimmt.teil);
    }
  }
  return { mengen, grund: null, dieb: null };
}

// ---------------------------------------------------------------------------
// Zahlenmaschine, Seerosen, Zahlenfolge

/** Rechnung und Ergebnis der Maschine; das Ergebnis hat (mit Nullen vorn) mindestens so viele Stellen wie die Zahl */
export function maschine(m: Maschine, ziffern: string): { rechnung: string; ergebnis: string } {
  const einzeln = [...ziffern].map(Number);
  const [rechnung, wert] = m.rechne === "ziffernsumme"
    ? [`(${einzeln.join(" + ")}) · ${m.mal}`, einzeln.reduce((a, b) => a + b, 0) * m.mal]
    : (() => {
      const klein = [...einzeln].sort((a, b) => a - b).join(""), gross = [...klein].reverse().join("");
      return [`${gross} − ${klein}${m.dazu ? ` + ${m.dazu}` : ""}`, Number(gross) - Number(klein) + m.dazu] as const;
    })();
  return { rechnung, ergebnis: String(wert).padStart(ziffern.length, "0") };
}

/** Blätter an jedem Abend: über Nacht vervielfacht sich alles, am Tag kommt etwas dazu oder weg */
export function seerosen(faktor: number, tage: readonly number[]): number[] {
  const abende: number[] = [];
  tage.forEach((dazu, i) => abende.push((i === 0 ? 0 : abende[i - 1] * faktor) + dazu));
  return abende;
}

/** Folge aus zwei Startzahlen: genau stellen Zahlen oder alle bis zur ersten, die größer als bis ist */
export function summenfolge(a: number, b: number, { stellen, bis }: { stellen?: number; bis?: number }): number[] {
  const folge = [a, b];
  while (folge.length < (stellen ?? 40) && (bis === undefined || folge[folge.length - 1] <= bis)) folge.push(folge[folge.length - 1] + folge[folge.length - 2]);
  return stellen === undefined ? folge : folge.slice(0, stellen);
}

// ---------------------------------------------------------------------------
// Würfelnetz falten

type Vektor = [number, number, number];
const minus = (a: Vektor): Vektor => a.map((x) => (x === 0 ? 0 : -x)) as Vektor;
/** gefaltete Fläche: Richtung nach außen, dazu wohin rechts und unten im Netz zeigen */
export interface Flaeche { nach: Vektor; rechts: Vektor; unten: Vektor }

/** Faltet ein Netz aus sechs Kästchen zum Würfel (Kästchen 0 liegt vorn). null = kein Würfelnetz */
export function falte(netz: readonly Zelle[]): Flaeche[] | null {
  const flaechen: (Flaeche | undefined)[] = netz.map(() => undefined);
  flaechen[0] = { nach: [0, 0, 1], rechts: [1, 0, 0], unten: [0, -1, 0] };
  const offen = [0];
  while (offen.length) {
    const i = offen.pop()!, f = flaechen[i]!;
    netz.forEach(([x, y], j) => {
      if (flaechen[j]) return;
      const dx = x - netz[i][0], dy = y - netz[i][1];
      if (Math.abs(dx) + Math.abs(dy) !== 1) return;
      // über die gemeinsame Kante nach hinten klappen
      flaechen[j] = dx === 1 ? { nach: f.rechts, rechts: minus(f.nach), unten: f.unten } : dx === -1 ? { nach: minus(f.rechts), rechts: f.nach, unten: f.unten }
        : dy === 1 ? { nach: f.unten, rechts: f.rechts, unten: minus(f.nach) } : { nach: minus(f.unten), rechts: f.rechts, unten: f.nach };
      offen.push(j);
    });
  }
  if (netz.length !== 6 || flaechen.some((f) => !f) || new Set(flaechen.map((f) => String(f!.nach))).size !== 6) return null;
  return flaechen as Flaeche[];
}

/** je Kästchen die Nummer des Kästchens, das nach dem Falten gegenüberliegt */
export function gegenueber(netz: readonly Zelle[]): number[] {
  const f = falte(netz);
  return f ? f.map((a) => f.findIndex((b) => String(b.nach) === String(minus(a.nach)))) : [];
}

/** die acht Ecken: je drei Kästchen des Netzes, die dort zusammenstoßen */
export function wuerfelEcken(netz: readonly Zelle[]): [number, number, number][] {
  const f = falte(netz);
  if (!f) return [];
  const bei = (richtung: Vektor) => f.findIndex((a) => String(a.nach) === String(richtung));
  const ecken: [number, number, number][] = [];
  for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) ecken.push([bei([x, 0, 0]), bei([0, y, 0]), bei([0, 0, z])]);
  return ecken;
}

/** Die elf Würfelnetze, breiter als hoch: Kästchen (Spalte, Zeile) */
export const WUERFELNETZE: readonly (readonly Zelle[])[] = [
  "#.../####/#...", ".#../####/#...", "..#./####/#...", "...#/####/#...", ".#../####/.#..", ".#../####/..#.",
  "##../.###/.#..", "##../.###/..#.", "##../.###/...#", "##../.##./..##", "###../..###",
].map((bild) => bild.split("/").flatMap((zeile, y) => [...zeile].flatMap((z, x): Zelle[] => (z === "#" ? [[x, y]] : []))));
