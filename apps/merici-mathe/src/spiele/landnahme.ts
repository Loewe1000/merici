// „Dreiecks-Landnahme“ (Kl. 8, Kap. 2 Flächen und Volumen): Auf einem Gitter nehmen zwei Personen abwechselnd Land, jeweils
// ein Dreieck mit Ecken auf Gitterpunkten. Dreiecke dürfen sich nicht überlappen. Wer ein Dreieck setzt, muss dessen
// Flächeninhalt (in Kästchen) richtig eintippen, sonst verfällt der Zug. Wer mehr als die Hälfte des Gitters (33 Kästchen)
// Kästchen sind Punkte; dazu kommen Schätze (in der Mitte eines Kästchens, wer ihn ganz einschließt, bekommt ihn) und ein
// Serienbonus für richtige Flächen hintereinander. Wer zuerst 40 Punkte hat, gewinnt; passt vorher kein Dreieck mehr, gewinnt, wer mehr Punkte hat. Dreiecke haben 2 bis 8 Kästchen, damit Platz wegnehmen zählt.
// Jede Person darf jede Größe nur einmal nehmen (sonst reicht es, immer dasselbe 8er-Dreieck zu setzen). Rein rechnerisch, Brett: ui/LandnahmeBrett.tsx. Test: landnahme.test.ts.
import { anderer, type SpielDef, type Sitz } from "@schule/kern/src/spiele/types";

export type Pt = [number, number];
export type Tri = [Pt, Pt, Pt];

export interface LandZug { punkte: Pt[]; flaeche: number }

export interface LandSchritt {
  sitz: Sitz;
  /** gesetztes Dreieck (auch beim verfallenen Zug, dann ohne Wirkung) */
  tri: Tri;
  flaeche: number;
  eingabe: number;
  richtig: boolean;
  /** Anzahl eingeschlossener Schätze und Serienbonus dieses Zugs */
  schatz?: number;
  serie?: number;
}

/** Schatz in der Mitte des Kästchens mit der linken unteren Ecke (x, y); sitz = wer ihn geholt hat */
export interface Schatz { x: number; y: number; sitz: Sitz | null }

export const SCHATZ_WERT = 3;
export const SERIE_MAX = 2;

export interface LandStand {
  variante: string;
  /** Gitterpunkte 0 bis n in x und y (n × n Kästchen) */
  n: number;
  waagerecht: boolean;
  ziel: number;
  minFlaeche: number;
  maxFlaeche: number;
  dreiecke: { sitz: Sitz; tri: Tri; flaeche: number }[];
  flaechen: [number, number];
  schaetze: Schatz[];
  /** Punkte aus Schätzen und Serien */
  beute: [number, number];
  /** richtige Flächen hintereinander */
  serie: [number, number];
  /** Ausgleich für den zweiten Spieler (gemessen: gierig gegen gierig, beide Sitze etwa gleich stark): so viele Kästchen zählen von Anfang an für ihn (Wertung und Ziel) */
  bonus: [number, number];
  verlauf: LandSchritt[];
  beginnt: Sitz;
  amZug: Sitz;
  sieger: Sitz | null;
}

interface Regel { n: number; waagerecht: boolean; ziel: number; bonus: number; titel: string; kurz: string }

export const LAND_VARIANTEN: Record<string, Regel> = {
  waagerecht: { n: 8, waagerecht: true, ziel: 40, bonus: 3, titel: "Mit waagerechter Seite", kurz: "Nimm Land mit Dreiecken, die eine waagerechte Seite haben." },
  beliebig: { n: 8, waagerecht: false, ziel: 40, bonus: 3.5, titel: "Beliebige Dreiecke", kurz: "Nimm Land mit Dreiecken, die auch schief liegen dürfen." },
};
export const wertung = (s: Pick<LandStand, "flaechen" | "bonus" | "beute">, sitz: Sitz) => s.flaechen[sitz] + s.bonus[sitz] + s.beute[sitz];
export const LAND_MIN = 2;
export const LAND_MAX = 8;

/** doppelte Fläche (ganzzahlig, mit Vorzeichen) */
export const kreuz = (a: Pt, b: Pt, c: Pt) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
export const flaecheVon = (t: Tri) => Math.abs(kreuz(t[0], t[1], t[2])) / 2;

/** Dreiecke überlappen sich im Inneren (Berühren an Rand oder Ecke zählt nicht). Satz der trennenden Achse, ganzzahlig. */
export function ueberlappt(s: Tri, t: Tri): boolean {
  for (const tri of [s, t]) {
    for (let i = 0; i < 3; i++) {
      const a = tri[i], b = tri[(i + 1) % 3];
      const nx = -(b[1] - a[1]), ny = b[0] - a[0];
      let min1 = Infinity, max1 = -Infinity, min2 = Infinity, max2 = -Infinity;
      for (const p of s) { const v = p[0] * nx + p[1] * ny; if (v < min1) min1 = v; if (v > max1) max1 = v; }
      for (const p of t) { const v = p[0] * nx + p[1] * ny; if (v < min2) min2 = v; if (v > max2) max2 = v; }
      if (max1 <= min2 || max2 <= min1) return false;
    }
  }
  return true;
}

export const hatWaagerechteSeite = (t: Tri) => t[0][1] === t[1][1] || t[1][1] === t[2][1] || t[0][1] === t[2][1];

/** Liegt die Mitte des Kästchens (x, y) echt im Dreieck? (mit doppelten Koordinaten ganzzahlig) */
export function schliesstEin(t: Tri, x: number, y: number): boolean {
  const d = t.map((p): Pt => [2 * p[0], 2 * p[1]]);
  const m: Pt = [2 * x + 1, 2 * y + 1];
  const v = [0, 1, 2].map((i) => Math.sign(kreuz(d[i], d[(i + 1) % 3], m)));
  return v[0] !== 0 && v.every((z) => z === v[0]);
}

/** vier Schätze, punktsymmetrisch zur Mitte, damit keine Seite bevorzugt ist */
function verstecke(rnd: () => number, n: number): Schatz[] {
  const aus: Schatz[] = [];
  const frei = (x: number, y: number) => aus.every((s) => Math.abs(s.x - x) > 1 || Math.abs(s.y - y) > 1);
  for (let versuch = 0; aus.length < 4 && versuch < 200; versuch++) {
    const x = Math.floor(rnd() * n), y = Math.floor(rnd() * (n / 2));
    if (frei(x, y) && frei(n - 1 - x, n - 1 - y)) aus.push({ x, y, sitz: null }, { x: n - 1 - x, y: n - 1 - y, sitz: null });
  }
  return aus;
}

/** Warum das Dreieck nicht gesetzt werden kann (null = geht) */
export function regelverstoss(stand: Pick<LandStand, "n" | "waagerecht" | "minFlaeche" | "maxFlaeche" | "dreiecke">, t: Tri): string | null {
  const f = flaecheVon(t);
  if (f === 0) return "Die drei Punkte liegen auf einer Geraden. Das ergibt kein Dreieck.";
  if (stand.waagerecht && !hatWaagerechteSeite(t)) return "In dieser Variante braucht jedes Dreieck eine waagerechte Seite.";
  if (f < stand.minFlaeche || f > stand.maxFlaeche) return `Dieses Dreieck hat ${String(f).replace(".", ",")} Kästchen. Erlaubt sind ${stand.minFlaeche} bis ${stand.maxFlaeche}.`;
  if (stand.dreiecke.some((d) => ueberlappt(d.tri, t))) return "Das Dreieck überlappt ein Dreieck, das schon liegt. Dreiecke dürfen sich nur an Rändern berühren.";
  return null;
}

/** Größen (Kästchen), die `sitz` schon genommen hat */
export const genommen = (stand: Pick<LandStand, "dreiecke">, sitz: Sitz): number[] => stand.dreiecke.filter((d) => d.sitz === sitz).map((d) => d.flaeche);

/** Alle erlaubten Dreiecke (jede Dreiergruppe einmal), ohne die Größen in `ohne` */
export function erlaubteDreiecke(stand: Pick<LandStand, "n" | "waagerecht" | "minFlaeche" | "maxFlaeche" | "dreiecke">, nurErstes = false, ohne: number[] = []): Tri[] {
  const pts: Pt[] = [];
  for (let y = 0; y <= stand.n; y++) for (let x = 0; x <= stand.n; x++) pts.push([x, y]);
  const aus: Tri[] = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    for (let k = j + 1; k < pts.length; k++) {
      const t: Tri = [pts[i], pts[j], pts[k]];
      const f = Math.abs(kreuz(...t)) / 2;
      if (f < stand.minFlaeche || f > stand.maxFlaeche || ohne.includes(f)) continue;
      if (stand.waagerecht && !hatWaagerechteSeite(t)) continue;
      if (stand.dreiecke.some((d) => ueberlappt(d.tri, t))) continue;
      aus.push(t);
      if (nurErstes) return aus;
    }
  }
  return aus;
}

const kannZiehen = (stand: LandStand, sitz: Sitz) => erlaubteDreiecke(stand, true, genommen(stand, sitz)).length > 0;
const laengsteSeite = (t: Tri) => Math.max(...t.map((p, i) => Math.hypot(p[0] - t[(i + 1) % 3][0], p[1] - t[(i + 1) % 3][1])));

export const landspiel: SpielDef<LandStand, LandZug> = {
  id: "dreiecks-landnahme",
  titel: "Dreiecks-Landnahme",
  tippNachNiederlage: "Jede Größe geht nur einmal. Hole dir die Schätze, bevor der Gegner sie bekommt, und rechne sorgfältig: Richtige Flächen in Folge bringen Extrapunkte.",
  varianten: Object.entries(LAND_VARIANTEN).map(([id, v]) => ({ id, titel: v.titel, kurz: v.kurz, ziel: `Wer zuerst ${v.ziel} Punkte hat, gewinnt. Jedes Kästchen Land ist ein Punkt. Passt vorher kein Dreieck mehr, gewinnt, wer mehr Punkte hat. Bei Gleichstand gewinnt, wer nicht angefangen hat.`, anleitung: `Tippe drei Gitterpunkte an und trage die Fläche des Dreiecks in Kästchen ein. Das Dreieck hat 2 bis 8 Kästchen. Jede Größe kannst du nur einmal nehmen. Stimmt die Fläche nicht, verfällt dein Zug. Schließt dein Dreieck die Mitte eines Schatzkästchens ein, gibt es ${SCHATZ_WERT} Punkte dazu. Richtige Flächen hintereinander bringen 1 oder ${SERIE_MAX} Punkte extra. Wer als Zweites zieht, startet mit ${String(v.bonus).replace(".", ",")} Punkten.` })),
  start(variante, rnd, beginnt) {
    const id = LAND_VARIANTEN[variante] ? variante : "waagerecht";
    const v = LAND_VARIANTEN[id];
    return { variante: id, n: v.n, waagerecht: v.waagerecht, ziel: v.ziel, minFlaeche: LAND_MIN, maxFlaeche: LAND_MAX, dreiecke: [], flaechen: [0, 0], schaetze: verstecke(rnd, v.n), beute: [0, 0], serie: [0, 0], bonus: beginnt === 0 ? [0, v.bonus] : [v.bonus, 0], verlauf: [], beginnt, amZug: beginnt, sieger: null };
  },
  zug(stand, sitz, zug) {
    if (stand.sieger !== null) return "Das Spiel ist schon vorbei.";
    if (stand.amZug !== sitz) return "Du bist gerade nicht dran.";
    const ps = zug?.punkte;
    if (!Array.isArray(ps) || ps.length !== 3) return "Tippe drei Gitterpunkte an.";
    const tri: Pt[] = [];
    for (const p of ps) {
      const x = Number(p?.[0]), y = Number(p?.[1]);
      if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x > stand.n || y > stand.n) return `Die Ecken müssen Gitterpunkte sein, mit x und y von 0 bis ${stand.n}.`;
      tri.push([x, y]);
    }
    if (new Set(tri.map((p) => p.join(","))).size !== 3) return "Wähle drei verschiedene Punkte.";
    const t = tri as Tri;
    const verstoss = regelverstoss(stand, t);
    if (verstoss) return verstoss;
    const f = flaecheVon(t);
    const eingabe = Number(zug.flaeche);
    if (!Number.isFinite(eingabe)) return "Tippe den Flächeninhalt als Zahl ein.";
    const richtig = Math.abs(eingabe - f) < 1e-9;
    const schritt: LandSchritt = { sitz, tri: t, flaeche: f, eingabe, richtig };
    const gegner = anderer(sitz);
    // erst nach der Rechnung prüfen, damit die Ablehnung nicht die Fläche verrät
    if (richtig && genommen(stand, sitz).includes(f)) return `Richtig gerechnet, es sind ${String(f).replace(".", ",")} Kästchen. Diese Größe hast du aber schon. Nimm ein Dreieck mit einer anderen Größe.`;
    const serie: [number, number] = [stand.serie[0], stand.serie[1]];
    serie[sitz] = richtig ? serie[sitz] + 1 : 0;
    if (!richtig) return { ...stand, serie, verlauf: [...stand.verlauf, schritt], amZug: kannZiehen(stand, gegner) ? gegner : sitz };
    const flaechen: [number, number] = [stand.flaechen[0], stand.flaechen[1]];
    flaechen[sitz] += f;
    const dreiecke = [...stand.dreiecke, { sitz, tri: t, flaeche: f }];
    const schaetze = stand.schaetze.map((s) => (s.sitz === null && schliesstEin(t, s.x, s.y) ? { ...s, sitz } : s));
    const schatz = schaetze.filter((s, i) => s.sitz !== stand.schaetze[i].sitz).length;
    const extra = Math.min(serie[sitz] - 1, SERIE_MAX);
    const beute: [number, number] = [stand.beute[0], stand.beute[1]];
    beute[sitz] += schatz * SCHATZ_WERT + extra;
    const neu: LandStand = { ...stand, dreiecke, flaechen, schaetze, beute, serie, verlauf: [...stand.verlauf, { ...schritt, schatz, serie: extra }], amZug: gegner };
    if (wertung(neu, sitz) >= stand.ziel) return { ...neu, sieger: sitz };
    if (!kannZiehen(neu, gegner)) {
      // der Gegner hat kein passendes Dreieck mehr und setzt aus; kann niemand mehr, ist Schluss
      if (kannZiehen(neu, sitz)) return { ...neu, amZug: sitz };
      const w0 = wertung(neu, 0), w1 = wertung(neu, 1);
      const sg: Sitz = w0 === w1 ? anderer(stand.beginnt) : w0 > w1 ? 0 : 1;
      return { ...neu, sieger: sg };
    }
    return neu;
  },
  amZug: (stand) => (stand.sieger === null ? stand.amZug : null),
  sieger: (stand) => stand.sieger,
  sicht: (stand) => stand,
  appZug(stand, sitz, stufe, rnd) {
    const alle = erlaubteDreiecke(stand, false, genommen(stand, sitz));
    if (alle.length === 0) return { punkte: [[0, 0], [1, 0], [0, 1]], flaeche: 0 };
    // keine nadeldünnen Splitter quer über das Brett: die App nimmt kompakte Stücke, gegen die man planen kann
    const kompakt = alle.filter((t) => { const l = laengsteSeite(t); return l <= 5 && (2 * flaecheVon(t)) / l >= 1.2; });
    const aus = kompakt.length ? kompakt : alle;
    const offen = stand.schaetze.filter((s) => s.sitz === null);
    const schaetzeIn = (t: Tri) => offen.filter((s) => schliesstEin(t, s.x, s.y)).length;
    const mitSchatz = aus.filter((t) => schaetzeIn(t) > 0);
    let wahl: Tri;
    // auch die schwächeren Stufen greifen oft nach einem Schatz, so wird um dieselben Stellen gekämpft
    if (stufe === 1 || (stufe === 2 && rnd() < 0.5)) {
      const topf = mitSchatz.length && rnd() < (stufe === 1 ? 0.4 : 0.7) ? mitSchatz : aus;
      wahl = topf[Math.floor(rnd() * topf.length)];
    } else {
      // möglichst groß, bei gleicher Größe möglichst nah am Land des anderen (ums Gebiet konkurrieren)
      const fremd = stand.dreiecke.filter((d) => d.sitz !== sitz).flatMap((d) => d.tri);
      const beruehrt = (t: Tri) => t.filter((p) => fremd.some((q) => Math.abs(p[0] - q[0]) <= 1 && Math.abs(p[1] - q[1]) <= 1)).length;
      let best = -1;
      let beste: Tri[] = [];
      for (const t of aus) { const w = (flaecheVon(t) + schaetzeIn(t) * SCHATZ_WERT) * 10 + beruehrt(t); if (w > best) { best = w; beste = [t]; } else if (w === best) beste.push(t); }
      wahl = beste[Math.floor(rnd() * beste.length)];
    }
    return { punkte: wahl.map((p) => [p[0], p[1]]), flaeche: flaecheVon(wahl) };
  },
};
