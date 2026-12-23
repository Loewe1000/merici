// Schiffe versenken im Koordinatensystem mit vier Quadranten (Kl. 7, Rationale Zahlen): Schiffe liegen auf Gitterpunkten.
// Wer dran ist, schießt, indem er die Koordinaten (x | y) eintippt, auch mit Minus. Den Schuss des Gegners findet man
// danach selbst auf dem eigenen Feld (das prüft die Oberfläche). So wird Koordinaten Schreiben und Lesen in allen vier
// Quadranten geübt. Treffer, daneben und versenkt werden gemeldet; der Schütze ist nach jedem Schuss gewechselt.
import { anderer, type SpielDef, type Sitz } from "./types";

export type Pt = [number, number];
export type SchiffeZug = { t: "flotte"; schiffe: Pt[][] } | { t: "schuss"; x: number; y: number };

export interface Schuss { x: number; y: number; treffer: boolean; versenkt: boolean }

export interface SchiffeStand {
  variante: string;
  /** Feld von −g bis g in beide Richtungen */
  g: number;
  laengen: number[];
  schraeg: boolean;
  /** Flotte je Sitz (null = noch nicht aufgestellt); in der Sicht des anderen nur versenkte Schiffe */
  flotte: [Pt[][] | null, Pt[][] | null];
  /** Schüsse je Schütze */
  schuesse: [Schuss[], Schuss[]];
  amZug: Sitz;
  sieger: Sitz | null;
}

const VARIANTEN: Record<string, { g: number; laengen: number[]; schraeg: boolean; titel: string; kurz: string }> = {
  klein: { g: 3, laengen: [2, 2], schraeg: false, titel: "Kleines Meer", kurz: "Von −3 bis 3, zwei Schiffe mit je 2 Feldern." },
  gross: { g: 5, laengen: [3, 3, 2], schraeg: false, titel: "Großes Meer", kurz: "Von −5 bis 5, drei Schiffe." },
  schraeg: { g: 5, laengen: [3, 2, 2], schraeg: true, titel: "Schräge Schiffe", kurz: "Von −5 bis 5, Schiffe dürfen auch schräg liegen." },
};

const key = (p: Pt) => `${p[0]}|${p[1]}`;
const RICHTUNGEN: Pt[] = [[1, 0], [0, 1], [1, 1], [1, -1]];

/** Flotte prüfen: richtige Längen, gerade (bzw. schräge) Linien, im Feld, keine Überlappung, nicht direkt nebeneinander */
export function flotteFehler(stand: Pick<SchiffeStand, "g" | "laengen" | "schraeg">, schiffe: unknown): string | null {
  if (!Array.isArray(schiffe) || schiffe.length !== stand.laengen.length) return "Die Flotte ist nicht vollständig.";
  const belegt = new Set<string>();
  const laengen = [...stand.laengen].sort();
  const ist = (schiffe as unknown[]).map((s) => (Array.isArray(s) ? s.length : -1)).sort();
  if (laengen.join() !== ist.join()) return "Die Schiffe haben nicht die richtigen Längen.";
  for (const schiff of schiffe as Pt[][]) {
    for (const p of schiff) {
      if (!Array.isArray(p) || !Number.isInteger(p[0]) || !Number.isInteger(p[1])) return "Ein Schiff liegt nicht auf Gitterpunkten.";
      if (Math.abs(p[0]) > stand.g || Math.abs(p[1]) > stand.g) return "Ein Schiff liegt außerhalb des Meeres.";
    }
    const [a, b] = schiff;
    const d: Pt = [b[0] - a[0], b[1] - a[1]];
    const erlaubt = RICHTUNGEN.slice(0, stand.schraeg ? 4 : 2).flatMap((r) => [r, [-r[0], -r[1]] as Pt]);
    if (!erlaubt.some((r) => r[0] === d[0] && r[1] === d[1])) return "Ein Schiff liegt nicht in einer geraden Reihe.";
    for (let i = 1; i < schiff.length; i++) if (schiff[i][0] - schiff[i - 1][0] !== d[0] || schiff[i][1] - schiff[i - 1][1] !== d[1]) return "Ein Schiff liegt nicht in einer geraden Reihe.";
  }
  for (const schiff of schiffe as Pt[][]) {
    for (const p of schiff) {
      if (belegt.has(key(p))) return "Zwei Schiffe dürfen sich nicht berühren.";
    }
    // eigenes Schiff plus Rand markieren, damit sich Schiffe nicht berühren
    for (const p of schiff) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) belegt.add(key([p[0] + dx, p[1] + dy]));
  }
  return null;
}

/** zufällige gültige Flotte */
export function zufallsFlotte(stand: Pick<SchiffeStand, "g" | "laengen" | "schraeg">, rnd: () => number): Pt[][] {
  for (let versuch = 0; versuch < 500; versuch++) {
    const schiffe: Pt[][] = [];
    let ok = true;
    for (const len of stand.laengen) {
      let gesetzt = false;
      for (let k = 0; k < 100 && !gesetzt; k++) {
        const r = RICHTUNGEN[Math.floor(rnd() * (stand.schraeg ? 4 : 2))];
        const x0 = Math.floor(rnd() * (2 * stand.g + 1)) - stand.g;
        const y0 = Math.floor(rnd() * (2 * stand.g + 1)) - stand.g;
        const schiff: Pt[] = Array.from({ length: len }, (_, i) => [x0 + r[0] * i, y0 + r[1] * i] as Pt);
        const probe = [...schiffe, schiff];
        if (flotteFehler({ ...stand, laengen: probe.map((s) => s.length) }, probe) === null) { schiffe.push(schiff); gesetzt = true; }
      }
      if (!gesetzt) { ok = false; break; }
    }
    if (ok) return schiffe;
  }
  throw new Error("Keine Flotte gefunden");
}

const versenktesSchiff = (flotte: Pt[][], schuesse: Schuss[], x: number, y: number) => {
  const getroffen = new Set(schuesse.filter((s) => s.treffer).map((s) => key([s.x, s.y])));
  getroffen.add(key([x, y]));
  const schiff = flotte.find((s) => s.some((p) => p[0] === x && p[1] === y));
  return !!schiff && schiff.every((p) => getroffen.has(key(p)));
};

export const schiffe: SpielDef<SchiffeStand, SchiffeZug> = {
  id: "schiffe-koordinaten",
  titel: "Schiffe versenken mit vier Quadranten",
  tippNachNiederlage: "Nach einem Treffer lohnt es sich, in der Nähe weiterzusuchen.",
  varianten: Object.entries(VARIANTEN).map(([id, v]) => ({ id, titel: v.titel, kurz: v.kurz, ziel: "Wer zuerst alle Schiffe des Gegners versenkt, gewinnt.", anleitung: "Zieh die Schiffe an ihren Platz oder tippe sie und einen freien Punkt an, nochmal antippen dreht. Schieße mit x, y und „Feuer!“. Die App schießt zurück, tippe ihren Punkt auf deinem Meer an." })),
  start(variante, _rnd, beginnt) {
    const id = VARIANTEN[variante] ? variante : "klein";
    const v = VARIANTEN[id];
    return { variante: id, g: v.g, laengen: v.laengen, schraeg: v.schraeg, flotte: [null, null], schuesse: [[], []], amZug: beginnt, sieger: null };
  },
  zug(stand, sitz, zug) {
    if (stand.sieger !== null) return "Das Spiel ist schon vorbei.";
    if (zug?.t === "flotte") {
      if (stand.flotte[sitz]) return "Deine Flotte steht schon.";
      const fehler = flotteFehler(stand, zug.schiffe);
      if (fehler) return fehler;
      const flotte: SchiffeStand["flotte"] = [...stand.flotte];
      flotte[sitz] = zug.schiffe;
      return { ...stand, flotte };
    }
    if (zug?.t !== "schuss") return "Unbekannter Zug.";
    if (!stand.flotte[0] || !stand.flotte[1]) return "Erst stellen beide ihre Flotte auf.";
    if (stand.amZug !== sitz) return "Du bist gerade nicht dran.";
    const { x, y } = zug;
    if (!Number.isInteger(x) || !Number.isInteger(y)) return "Gib zwei ganze Zahlen ein.";
    if (Math.abs(x) > stand.g || Math.abs(y) > stand.g) return `Das Meer geht nur von −${stand.g} bis ${stand.g}.`;
    if (stand.schuesse[sitz].some((s) => s.x === x && s.y === y)) return "Auf diesen Punkt hast du schon geschossen.";
    const ziel = stand.flotte[anderer(sitz)]!;
    const treffer = ziel.some((s) => s.some((p) => p[0] === x && p[1] === y));
    const versenkt = treffer && versenktesSchiff(ziel, stand.schuesse[sitz], x, y);
    const schuesse: SchiffeStand["schuesse"] = [...stand.schuesse];
    schuesse[sitz] = [...stand.schuesse[sitz], { x, y, treffer, versenkt }];
    const felder = ziel.reduce((n, s) => n + s.length, 0);
    const sieger = schuesse[sitz].filter((s) => s.treffer).length === felder ? sitz : null;
    return { ...stand, schuesse, amZug: anderer(sitz), sieger };
  },
  amZug: (stand) => (stand.sieger !== null || !stand.flotte[0] || !stand.flotte[1] ? null : stand.amZug),
  sieger: (stand) => stand.sieger,
  sicht(stand, sitz) {
    const anders = anderer(sitz);
    const gegner = stand.flotte[anders];
    if (!gegner || stand.sieger !== null) return stand;
    const getroffen = new Set(stand.schuesse[sitz].filter((s) => s.treffer).map((s) => key([s.x, s.y])));
    const flotte: SchiffeStand["flotte"] = [...stand.flotte];
    // vom Gegner nur versenkte Schiffe zeigen (aber: steht die Flotte? → leere Liste statt null)
    flotte[anders] = gegner.filter((s) => s.every((p) => getroffen.has(key(p))));
    return { ...stand, flotte };
  },
  appZug(stand, sitz, stufe, rnd) {
    if (!stand.flotte[sitz]) return { t: "flotte", schiffe: zufallsFlotte(stand, rnd) };
    const meine = stand.schuesse[sitz];
    const versucht = new Set(meine.map((s) => key([s.x, s.y])));
    const alle: Pt[] = [];
    for (let x = -stand.g; x <= stand.g; x++) for (let y = -stand.g; y <= stand.g; y++) if (!versucht.has(key([x, y]))) alle.push([x, y]);
    const wahl = (pts: Pt[]): SchiffeZug => { const p = pts[Math.floor(rnd() * pts.length)]; return { t: "schuss", x: p[0], y: p[1] }; };
    if (stufe === 1) return wahl(alle);
    // Treffer, deren Schiff noch nicht versenkt ist: Nachbarn absuchen (in einer Linie, wenn schon zwei Treffer)
    const offen = meine.filter((s) => s.treffer && !meine.some((v) => v.versenkt && sameShip(stand, sitz, v, s)));
    const nachbarn: Pt[] = [];
    const richtungen = RICHTUNGEN.slice(0, stand.schraeg ? 4 : 2).flatMap((r) => [r, [-r[0], -r[1]] as Pt]);
    for (const s of offen) for (const r of richtungen) {
      const p: Pt = [s.x + r[0], s.y + r[1]];
      if (Math.abs(p[0]) <= stand.g && Math.abs(p[1]) <= stand.g && !versucht.has(key(p))) nachbarn.push(p);
    }
    if (nachbarn.length && (stufe === 3 || rnd() < 0.7)) return wahl(nachbarn);
    if (stufe === 3 && !stand.schraeg) {
      // Schachbrettmuster: kürzestes Schiff hat mindestens 2 Felder (schräge Schiffe liegen ganz auf einer Farbe, darum dort nicht)
      const schach = alle.filter((p) => (p[0] + p[1]) % 2 === 0);
      if (schach.length) return wahl(schach);
    }
    return wahl(alle);
  },
};

/** gehört Schuss b zum selben (versenkten) Schiff wie Treffer a? Nur mit voller Flotte im Stand (Spiel gegen die App) */
function sameShip(stand: SchiffeStand, sitz: Sitz, a: Schuss, b: Schuss): boolean {
  const flotte = stand.flotte[anderer(sitz)];
  if (!flotte) return false;
  return flotte.some((s) => s.some((p) => p[0] === a.x && p[1] === a.y) && s.some((p) => p[0] === b.x && p[1] === b.y));
}

/** Punkt als Text: „(−2 | 3)“ */
export function punktText(x: number, y: number): string {
  const f = (n: number) => (n < 0 ? "−" + Math.abs(n) : String(n));
  return `(${f(x)} | ${f(y)})`;
}
