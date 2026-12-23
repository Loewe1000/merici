// „Schräge Quadrate“ (Kl. 9, Kap. 2 Satz des Pythagoras): Auf einem Gitter setzen zwei Personen abwechselnd je einen Punkt.
// Wer mit seinem Punkt vier eigene Punkte zu einem Quadrat vervollständigt (auch schräg!), rechnet die Fläche selbst aus
// und trägt sie ein. Stimmt sie, gibt es so viele Punkte, wie das Quadrat Kästchen groß ist; sonst verfallen die Punkte. Liegt die Seite a nach rechts und b nach oben, ist die Seitenlänge √(a² + b²) und der
// Flächeninhalt a² + b². Wer zuerst das Punkteziel erreicht, gewinnt; ist das Gitter voll, zählt der Punktestand.
import { anderer, type SpielDef, type Sitz } from "@schule/kern/src/spiele/types";

/** `flaeche`: Summe der Flächen in Kästchen, wenn der Punkt ein Quadrat vollendet (das Kind sieht das Quadrat selbst und rechnet) */
export interface QuadratZug { x: number; y: number; flaeche?: number }

export interface Quadrat {
  /** vier Ecken der Reihe nach */
  ecken: [number, number][];
  /** Seite: a nach rechts, b nach oben (a > 0, b ≥ 0) */
  a: number;
  b: number;
  flaeche: number;
}

export interface QuadratSchritt {
  sitz: Sitz;
  x: number;
  y: number;
  quadrate: Quadrat[];
  /** Fläche falsch eingetragen: die Punkte verfallen */
  verfallen?: boolean;
  /** was das Kind als Fläche eingetragen hat */
  eingabe?: number;
}

export interface QuadratStand {
  variante: string;
  /** Gitter n × n Punkte, Koordinaten 0 bis n − 1 */
  n: number;
  nurGerade: boolean;
  ziel: number;
  /** wem der Punkt gehört, Index = y * n + x */
  felder: (Sitz | null)[];
  punkte: [number, number];
  beginnt: Sitz;
  amZug: Sitz;
  verlauf: QuadratSchritt[];
  sieger: Sitz | null;
}

interface Regel { n: number; nurGerade: boolean; ziel: number; titel: string; kurz: string }

export const QUADRAT_VARIANTEN: Record<string, Regel> = {
  schraeg: { n: 5, nurGerade: false, ziel: 12, titel: "Auch schräge Quadrate", kurz: "Auch schiefe Quadrate zählen." },
  gross: { n: 7, nurGerade: false, ziel: 20, titel: "Großes Gitter", kurz: "Auf 7 × 7 Punkten zählen auch schräge Quadrate." },
  gerade: { n: 6, nurGerade: true, ziel: 12, titel: "Gerade Quadrate", kurz: "Nur gerade stehende Quadrate zählen." },
};

const cache = new Map<string, [number, number][][]>();
/** Alle Quadrate im Gitter (Ecken als Punktlisten). Jedes Quadrat kommt genau einmal vor. */
export function alleQuadrate(n: number, nurGerade: boolean): [number, number][][] {
  const key = `${n}-${nurGerade}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const liste: [number, number][][] = [];
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
    for (let a = 1; a < n; a++) for (let b = 0; b < n; b++) {
      if (nurGerade && b !== 0) continue;
      const ecken: [number, number][] = [[x, y], [x + a, y + b], [x + a - b, y + b + a], [x - b, y + a]];
      if (ecken.every(([px, py]) => px >= 0 && px < n && py >= 0 && py < n)) liste.push(ecken);
    }
  }
  cache.set(key, liste);
  return liste;
}

/** Seitenvektor (a nach rechts, b nach oben) eines Quadrats aus der Liste von alleQuadrate */
const seite = (ecken: [number, number][]) => ({ a: ecken[1][0] - ecken[0][0], b: ecken[1][1] - ecken[0][1] });
const flaecheVon = (ecken: [number, number][]) => { const { a, b } = seite(ecken); return a * a + b * b; };

export const feldIndex = (n: number, x: number, y: number) => y * n + x;

/** Quadrate, die der Punkt (x|y) für `sitz` vervollständigt (die anderen drei Ecken gehören schon `sitz`) */
export function vollendet(stand: Pick<QuadratStand, "n" | "nurGerade" | "felder">, sitz: Sitz, x: number, y: number): Quadrat[] {
  const aus: Quadrat[] = [];
  for (const ecken of alleQuadrate(stand.n, stand.nurGerade)) {
    if (!ecken.some(([px, py]) => px === x && py === y)) continue;
    if (!ecken.every(([px, py]) => (px === x && py === y) || stand.felder[feldIndex(stand.n, px, py)] === sitz)) continue;
    const { a, b } = seite(ecken);
    aus.push({ ecken, a, b, flaeche: a * a + b * b });
  }
  return aus;
}

/** Text zur Seitenlänge: „√(2² + 1²) = √5“, bei ganzer Seite „√(3² + 4²) = √25 = 5“ */
export function seitenText(a: number, b: number): string {
  const f = a * a + b * b;
  const w = Math.round(Math.sqrt(f));
  const kern = b === 0 ? `√(${a}²)` : `√(${a}² + ${b}²)`;
  if (b === 0) return `${kern} = ${a}`;
  return w * w === f ? `${kern} = √${f} = ${w}` : `${kern} = √${f}`;
}

/** Zahlen der Zeile „Punkte: 5 + 8 = 13“ für den Verlauf */
export const punkteRechnung = (vorher: number, plus: number[]) => `${vorher} + ${plus.join(" + ")} = ${vorher + plus.reduce((x, y) => x + y, 0)}`;

export const koord = (x: number, y: number) => `(${x}|${y})`;

export const quadratspiel: SpielDef<QuadratStand, QuadratZug> = {
  id: "schraege-quadrate",
  titel: "Schräge Quadrate",
  tippNachNiederlage: "Pass auf, wenn der andere schon drei Ecken eines Quadrats hat. Die vierte musst du besetzen.",
  varianten: Object.entries(QUADRAT_VARIANTEN).map(([id, v]) => ({ id, titel: v.titel, kurz: v.kurz, ziel: `Wer zuerst ${v.ziel} Punkte hat, gewinnt. Ist das Gitter voll, zählt der Punktestand. Bei Gleichstand gewinnt, wer nicht angefangen hat.`, anleitung: "Setze abwechselnd einen Punkt. Vollendet dein Punkt ein Quadrat? Dann tippe erst auf „Quadrat!“, wähle den Punkt und trage die Fläche ein. Bei mehreren Quadraten zählst du die Flächen zusammen. Ohne Ruf oder mit falscher Fläche gibt es keine Punkte." })),
  start(variante, _rnd, beginnt) {
    const id = QUADRAT_VARIANTEN[variante] ? variante : "schraeg";
    const v = QUADRAT_VARIANTEN[id];
    return {
      variante: id, n: v.n, nurGerade: v.nurGerade, ziel: v.ziel, felder: Array.from({ length: v.n * v.n }, () => null),
      punkte: [0, 0], beginnt, amZug: beginnt, verlauf: [], sieger: null,
    };
  },
  zug(stand, sitz, zug) {
    if (stand.sieger !== null) return "Das Spiel ist schon vorbei.";
    if (stand.amZug !== sitz) return "Du bist gerade nicht dran.";
    const x = zug?.x, y = zug?.y;
    if (typeof x !== "number" || typeof y !== "number" || !Number.isInteger(x) || !Number.isInteger(y)) return "Tippe einen Punkt im Gitter an.";
    if (x < 0 || y < 0 || x >= stand.n || y >= stand.n) return `Setze deinen Punkt ins Gitter, mit x und y von 0 bis ${stand.n - 1}.`;
    const wer = stand.felder[feldIndex(stand.n, x, y)];
    if (wer !== null) return wer === sitz ? `Auf ${koord(x, y)} steht schon dein Punkt. Wähle einen freien Punkt.` : `Auf ${koord(x, y)} steht schon ein Punkt des Gegners. Wähle einen freien Punkt.`;
    const felder = [...stand.felder];
    felder[feldIndex(stand.n, x, y)] = sitz;
    const quadrate = vollendet({ n: stand.n, nurGerade: stand.nurGerade, felder }, sitz, x, y);
    const punkte: [number, number] = [stand.punkte[0], stand.punkte[1]];
    const summe = quadrate.reduce((t, q) => t + q.flaeche, 0);
    let verfallen = false;
    let eingabe: number | undefined;
    if (quadrate.length > 0) {
      // wer ein Quadrat nicht meldet oder die Fläche falsch einträgt, bekommt keine Punkte (das Quadrat steht trotzdem)
      eingabe = typeof zug.flaeche === "number" && Number.isFinite(zug.flaeche) ? zug.flaeche : undefined;
      verfallen = eingabe !== summe;
    }
    if (!verfallen) punkte[sitz] += summe;
    let sieger: Sitz | null = null;
    if (punkte[sitz] >= stand.ziel) sieger = sitz;
    else if (felder.every((f) => f !== null)) {
      // Gitter voll: Punktestand; bei Gleichstand gewinnt, wer nicht angefangen hat (der Anfang ist ein Vorteil)
      sieger = punkte[0] === punkte[1] ? anderer(stand.beginnt) : punkte[0] > punkte[1] ? 0 : 1;
    }
    return { ...stand, felder, punkte, amZug: anderer(sitz), verlauf: [...stand.verlauf, { sitz, x, y, quadrate, ...(quadrate.length ? { verfallen, eingabe } : {}) }], sieger };
  },
  amZug: (stand) => (stand.sieger === null ? stand.amZug : null),
  sieger: (stand) => stand.sieger,
  sicht: (stand) => stand,
  appZug(stand, sitz, stufe, rnd) {
    const frei: [number, number][] = [];
    for (let y = 0; y < stand.n; y++) for (let x = 0; x < stand.n; x++) if (stand.felder[feldIndex(stand.n, x, y)] === null) frei.push([x, y]);
    const zufall = () => { const [x, y] = frei[Math.floor(rnd() * frei.length)]; return { x, y }; };
    let z: QuadratZug;
    // Stufe 3 übersieht manchmal eine schräge Falle des Gegners (30 %), Stufe 2 öfter (50 %): so ist sie mit einer Doppeldrohung zu schlagen
    if (stufe === 1) z = zufall();
    else if (stufe === 2 && rnd() < 0.5) z = zufall();
    else z = klugerZug(stand, sitz, frei, rnd, stufe === 3 ? 0.3 : 0.5);
    // die App rechnet die Fläche richtig aus
    const felder = [...stand.felder];
    felder[feldIndex(stand.n, z.x, z.y)] = sitz;
    const q = vollendet({ n: stand.n, nurGerade: stand.nurGerade, felder }, sitz, z.x, z.y);
    return q.length ? { ...z, flaeche: q.reduce((t, k) => t + k.flaeche, 0) } : z;
  },
};

/**
 * Nachvollziehbare Regel der App: Sie bewertet jeden freien Punkt über die Quadrate, zu denen er gehört.
 *  1. Ein Punkt, der ein eigenes Quadrat vollendet, zählt am meisten (je größer das Quadrat, desto besser).
 *  2. Ein Punkt, der das Quadrat des Gegners verhindert (dort fehlt nur noch dieser Punkt), kommt danach.
 *  3. Sonst baut die App Quadrate vor, in denen noch kein Punkt des Gegners steht: zwei eigene Ecken sind viel wert,
 *     weil dann mit einem weiteren Punkt zwei Quadrate gleichzeitig bedroht sein können. Gegnerische Quadrate mit
 *     zwei Ecken stört sie leicht.
 */
function klugerZug(stand: QuadratStand, sitz: Sitz, frei: [number, number][], rnd: () => number, uebersieht: number): QuadratZug {
  const gegner = anderer(sitz);
  const quadrate = alleQuadrate(stand.n, stand.nurGerade);
  const wert = new Map<number, number>();
  for (const q of quadrate) {
    const eigene = q.filter(([x, y]) => stand.felder[feldIndex(stand.n, x, y)] === sitz).length;
    const fremde = q.filter(([x, y]) => stand.felder[feldIndex(stand.n, x, y)] === gegner).length;
    const f = flaecheVon(q);
    const leere = q.filter(([x, y]) => stand.felder[feldIndex(stand.n, x, y)] === null);
    if (leere.length === 0) continue;
    let w = 0;
    if (fremde === 0) w += [0.3, 1, 8, 1000 + 30 * f][eigene];
    // schräge Drohungen des Gegners (nur dort fehlt noch ein Punkt) übersieht die App manchmal
    const uebersehen = fremde === 3 && q[1][1] !== q[0][1] && rnd() < uebersieht;
    if (eigene === 0 && !uebersehen) w += [0.3, 1, 5, 400 + 15 * f][fremde];
    if (w === 0) continue;
    for (const [x, y] of leere) wert.set(feldIndex(stand.n, x, y), (wert.get(feldIndex(stand.n, x, y)) ?? 0) + w);
  }
  let besteWerte = -Infinity;
  let beste: [number, number][] = [];
  for (const [x, y] of frei) {
    const w = wert.get(feldIndex(stand.n, x, y)) ?? 0;
    if (w > besteWerte) { besteWerte = w; beste = [[x, y]]; } else if (w === besteWerte) beste.push([x, y]);
  }
  const [x, y] = beste[Math.floor(rnd() * beste.length)];
  return { x, y };
}
