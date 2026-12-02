// „Dreiecks-Landnahme“ (Kl. 8, Kap. 2 Flächen und Volumen): Auf einem Gitter nehmen zwei Personen abwechselnd Land, jeweils
// ein Dreieck mit Ecken auf Gitterpunkten. Dreiecke dürfen sich nicht überlappen. Wer ein Dreieck setzt, muss dessen
// Flächeninhalt (in Kästchen) richtig eintippen, sonst verfällt der Zug. Wer mehr als die Hälfte des Gitters (33 Kästchen)
// hat, gewinnt; passt vorher kein Dreieck mehr, gewinnt, wer mehr Fläche hat. Dreiecke haben 2 bis 8 Kästchen, damit Platz wegnehmen zählt. Rein rechnerisch, Brett: ui/LandnahmeBrett.tsx. Test: landnahme.test.ts.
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
}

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
  /** Ausgleich für den zweiten Spieler: so viele Kästchen zählen von Anfang an für ihn (Wertung und Ziel) */
  bonus: [number, number];
  verlauf: LandSchritt[];
  beginnt: Sitz;
  amZug: Sitz;
  sieger: Sitz | null;
}

interface Regel { n: number; waagerecht: boolean; ziel: number; titel: string; kurz: string }

export const LAND_VARIANTEN: Record<string, Regel> = {
  waagerecht: { n: 8, waagerecht: true, ziel: 33, titel: "Mit waagerechter Seite", kurz: "Nimm Land mit Dreiecken, die eine waagerechte Seite haben." },
  beliebig: { n: 8, waagerecht: false, ziel: 33, titel: "Beliebige Dreiecke", kurz: "Nimm Land mit Dreiecken, die auch schief liegen dürfen." },
};
/** Startbonus des zweiten Spielers in Kästchen (gemessen: gierig gegen gierig, beide Sitze etwa gleich stark) */
export const LAND_BONUS = 4;
export const wertung = (s: Pick<LandStand, "flaechen" | "bonus">, sitz: Sitz) => s.flaechen[sitz] + s.bonus[sitz];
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

/** Warum das Dreieck nicht gesetzt werden kann (null = geht) */
export function regelverstoss(stand: Pick<LandStand, "n" | "waagerecht" | "minFlaeche" | "maxFlaeche" | "dreiecke">, t: Tri): string | null {
  const f = flaecheVon(t);
  if (f === 0) return "Die drei Punkte liegen auf einer Geraden. Das ergibt kein Dreieck.";
  if (stand.waagerecht && !hatWaagerechteSeite(t)) return "In dieser Variante braucht jedes Dreieck eine waagerechte Seite.";
  if (f < stand.minFlaeche || f > stand.maxFlaeche) return `Dieses Dreieck hat ${String(f).replace(".", ",")} Kästchen. Erlaubt sind ${stand.minFlaeche} bis ${stand.maxFlaeche}.`;
  if (stand.dreiecke.some((d) => ueberlappt(d.tri, t))) return "Das Dreieck überlappt ein Dreieck, das schon liegt. Dreiecke dürfen sich nur an Rändern berühren.";
  return null;
}

/** Alle erlaubten Dreiecke (jede Dreiergruppe einmal) */
export function erlaubteDreiecke(stand: Pick<LandStand, "n" | "waagerecht" | "minFlaeche" | "maxFlaeche" | "dreiecke">, nurErstes = false): Tri[] {
  const pts: Pt[] = [];
  for (let y = 0; y <= stand.n; y++) for (let x = 0; x <= stand.n; x++) pts.push([x, y]);
  const aus: Tri[] = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    for (let k = j + 1; k < pts.length; k++) {
      const t: Tri = [pts[i], pts[j], pts[k]];
      const f = Math.abs(kreuz(...t)) / 2;
      if (f < stand.minFlaeche || f > stand.maxFlaeche) continue;
      if (stand.waagerecht && !hatWaagerechteSeite(t)) continue;
      if (stand.dreiecke.some((d) => ueberlappt(d.tri, t))) continue;
      aus.push(t);
      if (nurErstes) return aus;
    }
  }
  return aus;
}

export const landspiel: SpielDef<LandStand, LandZug> = {
  id: "dreiecks-landnahme",
  titel: "Dreiecks-Landnahme",
  tippNachNiederlage: "Große Dreiecke bringen viel Land. Mit einem klugen Dreieck nimmst du dem Gegner Platz.",
  varianten: Object.entries(LAND_VARIANTEN).map(([id, v]) => ({ id, titel: v.titel, kurz: v.kurz, ziel: `Wer ${v.ziel} Kästchen Land hat, gewinnt. Passt kein Dreieck mehr, zählt das restliche Land.`, anleitung: "Tippe drei Gitterpunkte an und trage die Fläche des Dreiecks in Kästchen ein. Das Dreieck hat 2 bis 8 Kästchen. Stimmt die Fläche nicht, verfällt dein Zug. Wer als Zweites zieht, startet mit 4 Kästchen." })),
  start(variante, _rnd, beginnt) {
    const id = LAND_VARIANTEN[variante] ? variante : "waagerecht";
    const v = LAND_VARIANTEN[id];
    return { variante: id, n: v.n, waagerecht: v.waagerecht, ziel: v.ziel, minFlaeche: LAND_MIN, maxFlaeche: LAND_MAX, dreiecke: [], flaechen: [0, 0], bonus: beginnt === 0 ? [0, LAND_BONUS] : [LAND_BONUS, 0], verlauf: [], beginnt, amZug: beginnt, sieger: null };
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
    if (!richtig) return { ...stand, verlauf: [...stand.verlauf, schritt], amZug: anderer(sitz) };
    const flaechen: [number, number] = [stand.flaechen[0], stand.flaechen[1]];
    flaechen[sitz] += f;
    const dreiecke = [...stand.dreiecke, { sitz, tri: t, flaeche: f }];
    const neu: LandStand = { ...stand, dreiecke, flaechen, verlauf: [...stand.verlauf, schritt], amZug: anderer(sitz) };
    if (wertung(neu, sitz) >= stand.ziel) return { ...neu, sieger: sitz };
    if (erlaubteDreiecke(neu, true).length === 0) {
      const w0 = wertung(neu, 0), w1 = wertung(neu, 1);
      const sg: Sitz = w0 === w1 ? anderer(stand.beginnt) : w0 > w1 ? 0 : 1;
      return { ...neu, sieger: sg };
    }
    return neu;
  },
  amZug: (stand) => (stand.sieger === null ? stand.amZug : null),
  sieger: (stand) => stand.sieger,
  sicht: (stand) => stand,
  appZug(stand, _sitz, stufe, rnd) {
    const alle = erlaubteDreiecke(stand);
    if (alle.length === 0) return { punkte: [[0, 0], [1, 0], [0, 1]], flaeche: 0 };
    let wahl: Tri;
    if (stufe === 1 || (stufe === 2 && rnd() < 0.5)) {
      wahl = alle[Math.floor(rnd() * alle.length)];
    } else {
      let best = -1;
      let beste: Tri[] = [];
      for (const t of alle) { const f = flaecheVon(t); if (f > best) { best = f; beste = [t]; } else if (f === best) beste.push(t); }
      wahl = beste[Math.floor(rnd() * beste.length)];
    }
    return { punkte: wahl.map((p) => [p[0], p[1]]), flaeche: flaecheVon(wahl) };
  },
};
