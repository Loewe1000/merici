// Würfelstadt (früher Bauplan-Baumeister), Klasse 5, Kapitel 5 „Volumen und Oberflächeninhalt“. Rein rechnerisch, ohne
// React; Oberfläche: ui/Bauplan.tsx, 3D-Darstellung: ui/wuerfelstadt/szene.ts.
//
// Auf einem Grundstück aus 4 mal 4 Feldern baut das Kind ein Haus aus Einheitswürfeln (Türme, Höhe 0 bis 5 je Feld). Das
// Volumen ist die Zahl der Würfel, die Oberfläche die Zahl aller Würfelflächen, die außen liegen (auch unten und in Mulden).
// Ein Haus ist gültig, wenn alle Türme Seite an Seite zusammenhängen.
//   Stufe 1: Bauplan nachbauen (nur in der Baustelle), möglichst klein, möglichst groß, genau treffen.
//   Stufe 2: größere Häuser: genau treffen, möglichst klein, möglichst groß.
//   „Möglichst groß“ begrenzt Höhe und Zahl der Felder (sonst genügt ein Turm oder eine Reihe). Bei „genau treffen“
//   sieht man die Oberfläche erst beim Abnehmen (sonst genügt Probieren).
//   Stufe 3: Die Oberfläche wird nicht angezeigt. Das Kind tippt selbst ein, was sein Haus hat.
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

export const GROESSE = 4;
export const MAX_HOEHE = 5;
export const MAX_WUERFEL = 30;

/** Höhen je Feld, Zeile y von hinten nach vorn, Spalte x von links nach rechts */
export type Plan = number[][];

export const neuerPlan = (): Plan => Array.from({ length: GROESSE }, () => new Array<number>(GROESSE).fill(0));
export const kopie = (p: Plan): Plan => p.map((z) => [...z]);
export const gleich = (a: Plan, b: Plan): boolean => a.every((z, y) => z.every((h, x) => h === b[y][x]));

export const volumen = (p: Plan): number => p.reduce((s, z) => s + z.reduce((a, b) => a + b, 0), 0);

export interface Flaechen { oben: number; unten: number; vorne: number; hinten: number; links: number; rechts: number }

const RICHTUNGEN = [["rechts", 1, 0], ["links", -1, 0], ["vorne", 0, 1], ["hinten", 0, -1]] as const;
const hoehe = (p: Plan, x: number, y: number) => (x < 0 || y < 0 || x >= GROESSE || y >= GROESSE ? 0 : p[y][x]);

/** Zahl der belegten Felder (Grundfläche des Hauses) */
export const belegt = (p: Plan): number => p.flat().filter((h) => h > 0).length;

/** Außenflächen nach Blickrichtung: oben und unten je Turm, an jeder Seite der Höhenunterschied zum Nachbarn */
export function flaechen(p: Plan): Flaechen {
  const f: Flaechen = { oben: 0, unten: 0, vorne: 0, hinten: 0, links: 0, rechts: 0 };
  for (let y = 0; y < GROESSE; y++) for (let x = 0; x < GROESSE; x++) {
    const h = p[y][x];
    if (h > 0) { f.oben++; f.unten++; }
    for (const [name, dx, dy] of RICHTUNGEN) f[name] += Math.max(0, h - hoehe(p, x + dx, y + dy));
  }
  return f;
}

export function oberflaeche(p: Plan): number {
  const f = flaechen(p);
  return f.oben + f.unten + f.vorne + f.hinten + f.links + f.rechts;
}

/** Hängen alle Türme Seite an Seite zusammen? (leer gilt als nicht zusammen) */
export function zusammen(p: Plan): boolean {
  const belegt: [number, number][] = [];
  p.forEach((z, y) => z.forEach((h, x) => { if (h > 0) belegt.push([x, y]); }));
  if (!belegt.length) return false;
  const da = new Set<number>([belegt[0][1] * GROESSE + belegt[0][0]]);
  const stapel = [belegt[0]];
  while (stapel.length) {
    const [x, y] = stapel.pop()!;
    for (const [, dx, dy] of RICHTUNGEN) {
      const nx = x + dx, ny = y + dy, k = ny * GROESSE + nx;
      if (hoehe(p, nx, ny) > 0 && !da.has(k)) { da.add(k); stapel.push([nx, ny]); }
    }
  }
  return da.size === belegt.length;
}

/** Würfel auf das Feld setzen (+1) oder wegnehmen (−1); gleicher Plan, wenn es nicht geht */
export function aendere(p: Plan, x: number, y: number, delta: 1 | -1): Plan {
  const h = p[y][x] + delta;
  if (h < 0 || h > MAX_HOEHE) return p;
  if (delta === 1 && volumen(p) >= MAX_WUERFEL) return p;
  const q = kopie(p);
  q[y][x] = h;
  return q;
}

/** Kleinste Oberfläche für n Würfel auf dem 4 × 4-Feld mit Höhe bis 5 (Dynamische Programmierung über die Spalten) */
export function berechneMinimum(maxV: number): number[] {
  const zustaende: number[][] = [];
  const bau = (i: number, cur: number[]) => {
    if (i === GROESSE) { zustaende.push([...cur]); return; }
    for (let h = 0; h <= MAX_HOEHE; h++) { cur.push(h); bau(i + 1, cur); cur.pop(); }
  };
  bau(0, []);
  const vol = (s: number[]) => s.reduce((a, b) => a + b, 0);
  const innen = (s: number[]) => {
    let o = s[0] + s[GROESSE - 1];
    for (let i = 0; i < GROESSE; i++) { if (s[i] > 0) o += 2; if (i + 1 < GROESSE) o += Math.abs(s[i] - s[i + 1]); }
    return o;
  };
  const zwischen = (a: number[], b: number[]) => a.reduce((s, h, i) => s + Math.abs(h - b[i]), 0);
  let dp = zustaende.map((s) => { const a = new Array<number>(maxV + 1).fill(Infinity); if (vol(s) <= maxV) a[vol(s)] = innen(s) + vol(s); return a; });
  for (let c = 1; c < GROESSE; c++) {
    const nd = zustaende.map(() => new Array<number>(maxV + 1).fill(Infinity));
    zustaende.forEach((s, si) => {
      const vs = vol(s), is = innen(s);
      zustaende.forEach((p, pi) => {
        const z = zwischen(s, p), zeile = dp[pi], aus = nd[si];
        for (let v = 0; v + vs <= maxV; v++) { const x = zeile[v]; if (x === Infinity) continue; const y = x + is + z; if (y < aus[v + vs]) aus[v + vs] = y; }
      });
    });
    dp = nd;
  }
  const res = new Array<number>(maxV + 1).fill(Infinity);
  zustaende.forEach((s, si) => { for (let v = 0; v <= maxV; v++) { const x = dp[si][v] + vol(s); if (x < res[v]) res[v] = x; } });
  return res;
}

/** Kleinste Oberfläche für 0 bis 24 Würfel (mit berechneMinimum im Test geprüft) */
export const MIN_OBERFLAECHE: readonly number[] = [0, 6, 10, 14, 16, 20, 22, 24, 24, 28, 30, 32, 32, 36, 38, 40, 40, 42, 42, 46, 48, 50, 50, 52, 52];

/**
 * Größte Oberfläche eines zusammenhängenden Hauses aus n Würfeln: Jeder Würfel nach dem ersten berührt mindestens
 * einen anderen und versteckt damit 2 Flächen, also 6n − 2(n − 1) = 4n + 2. Auf 4 mal 4 Feldern geht das bis n = 10
 * (eine Schlange aus 10 Feldern, die sich nirgends selbst berührt).
 */
export const maxOberflaeche = (n: number): number => 4 * n + 2;
export const MAX_GROSS_N = 10;

// ---------------------------------------------------------------------------------------------------------------
// Aufträge

export type Auftrag =
  | { art: "plan"; v: number; plan: Plan }
  | { art: "genau"; v: number; o: number }
  | { art: "minimal"; v: number; min: number }
  /** deckel: höchstens so viele Würfel übereinander; felder: höchstens so viele Felder belegt */
  | { art: "maximal"; v: number; max: number; deckel: number; felder: number };

export interface BauRunde {
  stufe: GegnerStufe;
  auftrag: Auftrag;
  /** Oberfläche live zeigen; sonst tippt das Kind sie selbst ein */
  zeigeOberflaeche: boolean;
  /** Oberfläche erst beim Abnehmen zeigen */
  verdeckt: boolean;
}

export interface Zufall { (): number }
const ganz = (rnd: Zufall, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
const waehle = <T>(rnd: Zufall, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];

/** zufälliger zusammenhängender Bau mit v Würfeln */
export function zufallsBau(rnd: Zufall, v: number, maxHoehe = MAX_HOEHE): Plan {
  let p = neuerPlan();
  p = aendere(p, ganz(rnd, 0, GROESSE - 1), ganz(rnd, 0, GROESSE - 1), 1);
  while (volumen(p) < v) {
    const kandidaten: [number, number][] = [];
    for (let y = 0; y < GROESSE; y++) for (let x = 0; x < GROESSE; x++) {
      if (p[y][x] >= maxHoehe) continue;
      if (p[y][x] > 0 || RICHTUNGEN.some(([, dx, dy]) => hoehe(p, x + dx, y + dy) > 0)) kandidaten.push([x, y]);
    }
    const [x, y] = waehle(rnd, kandidaten);
    p = aendere(p, x, y, 1);
  }
  return p;
}

export const BAUPLAN_RUNDEN: Record<GegnerStufe, { runden: number; fehler: number }> = {
  1: { runden: 4, fehler: 3 },
  2: { runden: 3, fehler: 4 },
  3: { runden: 3, fehler: 3 },
};

function genauAuftrag(rnd: Zufall, vMin: number, vMax: number, schon: Set<string>): Auftrag {
  for (let i = 0; i < 500; i++) {
    const v = ganz(rnd, vMin, vMax);
    const o = oberflaeche(zufallsBau(rnd, v));
    // weder kleinste noch größte Oberfläche (sonst wäre es eine Optimierungsaufgabe), nicht gleich einem früheren
    if (o < MIN_OBERFLAECHE[v] + 2 || o > Math.min(MIN_OBERFLAECHE[v] + 14, maxOberflaeche(v) - 2)) continue;
    const key = `${v}/${o}`;
    if (schon.has(key)) continue;
    schon.add(key);
    return { art: "genau", v, o };
  }
  throw new Error("Würfelstadt: kein Auftrag gefunden");
}

/** Bauplan zum Nachbauen: mindestens drei Türme, nicht alle gleich hoch */
function planAuftrag(rnd: Zufall): Auftrag {
  for (let i = 0; i < 500; i++) {
    const v = ganz(rnd, 6, 9);
    const plan = zufallsBau(rnd, v, 3);
    const h = plan.flat().filter((x) => x > 0);
    if (h.length >= 3 && new Set(h).size >= 2) return { art: "plan", v, plan };
  }
  throw new Error("Würfelstadt: kein Bauplan gefunden");
}

const klein = (v: number): Auftrag => ({ art: "minimal", v, min: MIN_OBERFLAECHE[v] });
/**
 * Größte Oberfläche mit Grenzen: [Würfel, Felder], Türme höchstens 2 hoch. Die 4n + 2 bleiben erreichbar (im Test
 * geprüft), aber nur, wenn keine zwei Türme der Höhe 2 nebeneinander stehen.
 */
export const GROSS_AUFGABEN: Record<1 | 2, readonly (readonly [number, number])[]> = {
  1: [[6, 4], [7, 4], [7, 5]],
  2: [[9, 5], [10, 6], [11, 7]],
};
const DECKEL = 2;
const gross = ([v, felder]: readonly [number, number]): Auftrag => ({ art: "maximal", v, max: maxOberflaeche(v), deckel: DECKEL, felder });

export function erzeugeBauRunden(stufe: GegnerStufe, rnd: Zufall): BauRunde[] {
  const schon = new Set<string>();
  let auftraege: Auftrag[];
  if (stufe === 1) {
    auftraege = [planAuftrag(rnd), klein(waehle(rnd, [4, 8])), gross(waehle(rnd, GROSS_AUFGABEN[1])), genauAuftrag(rnd, 5, 8, schon)];
  } else if (stufe === 2) {
    auftraege = [genauAuftrag(rnd, 9, 12, schon), klein(waehle(rnd, [12, 16, 18, 20])), gross(waehle(rnd, GROSS_AUFGABEN[2]))];
  } else {
    auftraege = [genauAuftrag(rnd, 6, 9, schon), genauAuftrag(rnd, 10, 13, schon), klein(waehle(rnd, [12, 16, 18, 24]))];
  }
  return auftraege.map((auftrag) => ({ stufe, auftrag, zeigeOberflaeche: stufe !== 3, verdeckt: stufe !== 3 && auftrag.art === "genau" }));
}

export function auftragText(r: BauRunde): string {
  const a = r.auftrag;
  if (a.art === "plan") return "Baue das Haus genau nach dem Bauplan.";
  if (a.art === "minimal") return `Baue ein Haus aus ${a.v} Würfeln mit möglichst kleiner Oberfläche.`;
  if (a.art === "maximal") return `Baue ein Haus aus ${a.v} Würfeln mit möglichst großer Oberfläche.`;
  return `Baue ein Haus aus ${a.v} Würfeln mit der Oberfläche ${a.o}.`;
}

/** Zusatzregel des Auftrags als ein kurzer Satz */
export function auftragRegel(r: BauRunde): string {
  const a = r.auftrag;
  if (a.art === "plan") return "Baue direkt in der Baustelle. Unten im Plan ist vorne.";
  if (a.art === "maximal") return `Höchstens ${a.deckel} Würfel übereinander, höchstens ${a.felder} Felder belegt. Alle Würfel hängen zusammen.`;
  if (r.verdeckt) return "Alle Würfel hängen zusammen. Die Oberfläche siehst du erst beim Abnehmen.";
  return "Alle Würfel hängen zusammen.";
}

/** Darf man auf dem Feld noch einen Würfel setzen? Sonst der Grund. */
export function verbot(r: BauRunde, p: Plan, x: number, y: number): string | null {
  const a = r.auftrag;
  if (a.art !== "maximal") return null;
  if (p[y][x] >= a.deckel) return `Hier dürfen höchstens ${a.deckel} Würfel übereinander stehen.`;
  if (p[y][x] === 0 && belegt(p) >= a.felder) return `Höchstens ${a.felder} Felder dürfen belegt sein.`;
  return null;
}

export type Urteil =
  | { ok: true; text: string }
  /** kostet: dieser Versuch kostet ein Herz; zaehlfehler: die eingetippte Oberfläche stimmt nicht */
  | { ok: false; hinweis: string; kostet: boolean; zaehlfehler?: boolean };

const nein = (hinweis: string, kostet = true): Urteil => ({ ok: false, hinweis, kostet });

/**
 * Das Haus abgeben. In Stufe 3 gehört die selbst bestimmte Oberfläche (eingabe) dazu.
 * Hinweise nennen nie einen Bau, der passt. Ein unfertiger Bau kostet kein Herz.
 */
export function beurteile(r: BauRunde, p: Plan, eingabe?: number): Urteil {
  const a = r.auftrag;
  const v = volumen(p), o = oberflaeche(p);
  if (v !== a.v) return nein(v === 0 ? `Du hast noch nichts gebaut. Gesucht sind ${a.v} Würfel.` : `Du hast ${v} Würfel gebaut, gesucht sind ${a.v}.`, false);
  if (a.art === "plan") {
    if (gleich(p, a.plan)) return { ok: true, text: `Genau nach Plan. Alle Zahlen zusammen ergeben das Volumen, hier ${v} Würfel.` };
    let falsch = 0;
    p.forEach((z, y) => z.forEach((h, x) => { if (h !== a.plan[y][x]) falsch++; }));
    return nein(falsch === 1 ? "Ein Feld passt noch nicht zum Bauplan." : `${falsch} Felder passen noch nicht zum Bauplan. Die unterste Zeile im Plan ist vorne.`);
  }
  if (!zusammen(p)) return nein("Das sind noch zwei Häuser. Alle Würfel müssen Seite an Seite zusammenhängen.", false);
  if (a.art === "maximal" && (p.some((z) => z.some((h) => h > a.deckel)) || belegt(p) > a.felder)) {
    return nein(`Höchstens ${a.deckel} Würfel übereinander und höchstens ${a.felder} Felder.`, false);
  }
  if (!r.zeigeOberflaeche) {
    if (eingabe === undefined) return nein("Bestimme zuerst die Oberfläche und tippe sie ein.", false);
    if (eingabe !== o) {
      return { ok: false, kostet: true, zaehlfehler: true, hinweis: `Dein Haus hat nicht die Oberfläche ${eingabe}. Zähle noch einmal: oben, unten, vorne, hinten, links und rechts.` };
    }
  }
  const gezaehlt = r.zeigeOberflaeche ? "" : "Richtig gezählt. ";
  // Stufe 3: richtig gezählt, aber noch nicht das Ziel: kostet nichts
  const kostet = r.zeigeOberflaeche;
  if (a.art === "minimal") {
    if (o === a.min) return { ok: true, text: `Sparsam gebaut. Mit ${a.v} Würfeln ist ${o} die kleinste Oberfläche. Ein Haus wie ein Klotz braucht wenig Fassade.` };
    return nein(`${gezaehlt}Deine Oberfläche ist ${o}. Es geht noch kleiner. Schiebe die Würfel enger zusammen.`, kostet);
  }
  if (a.art === "maximal") {
    if (o === a.max) return { ok: true, text: `Stark. Mit ${a.v} Würfeln ist ${o} die größte Oberfläche. Keine zwei hohen Türme stehen nebeneinander.` };
    return nein(`${gezaehlt}Deine Oberfläche ist ${o}. Es geht noch größer. Jede Berührung zweier Würfel versteckt 2 Flächen.`, kostet);
  }
  if (o === a.o) return { ok: true, text: `Auftrag erfüllt. ${v} Würfel haben hier die Oberfläche ${o}.` };
  return nein(`${gezaehlt}Deine Oberfläche ist ${o}, gesucht ist ${a.o}. Lass die Würfel ${o < a.o ? "an weniger" : "an mehr"} Seiten aneinander stoßen.`, kostet);
}
