// Brettart „setzen“: Punkte auf ein Gitter mit Achsenzahlen setzen und wieder verschieben. Was sie bedeuten, sagt zeigt: Ecken eines Dreiecks, das mit
// einem anderen verglichen wird („zwilling“), Brunnen zu gegebenen Grenzen („brunnen“), Pflöcke für Seile („seile“), Mitten von Seifenblasen („blasen“).
// Alles wird genau gerechnet, mit ganzen Zahlen (Quadrate von Längen, Skalarprodukte), nie mit gerundeten Längen oder Winkeln.
import { formatNumber } from "../check";
import { knobelArt } from "./arten";
import { gleicherPunkt, type Punkt } from "./ebene";
import { knobelRegel } from "./regeln";

type P = [x: number, y: number];
export interface SetzLinie { von: P; bis: P; /** Mauer in dieser Farbe, mit dem Namen des Punkts daran */ ton?: "rot" | "blau" }
/** Ecke eines Dreiecks: feste Stelle oder Name eines Punkts */
export type SetzEcke = P | string;
export interface SetzenBrett {
  art: "setzen";
  zeigt: "zwilling" | "brunnen" | "seile" | "blasen";
  xMax: number; yMax: number;
  /** brunnen: Grenzen; seile: Mauern; blasen: Wände (gezeichnet bis zum Rand) */
  linien?: SetzLinie[];
  /** gegebene Punkte: Ecken, Knicke der Seile, Nadeln, stehende Brunnen */
  fest?: { bei: P; name?: string }[];
  /** Benannte Punkte. nur = Nummer der Linie, auf der er stehen muss; start = dort steht er am Anfang */
  setze?: { name: string; nur?: number; start?: P }[];
  /** … oder unbenannte Punkte: so viele sind gesucht; fehlt = das Rätsel nennt die Zahl nicht */
  gesucht?: number;
  /** nur diese Stellen gibt es, mit Buchstaben A, B, C … (Antippen wählt und nimmt zurück) */
  stellen?: P[];
  /** zwilling: die zwei Dreiecke, das erste blau, das zweite orange */
  dreiecke?: [SetzEcke[], SetzEcke[]];
  /** brunnen: Grenzgerade zu jeder Linie, genau: a · x + b · y = c */
  geraden?: [a: number, b: number, c: number][];
  /** Regelwort für unbenannte Punkte */
  wort?: [eins: string, viele: string];
}
export interface SetzenStand { art: "setzen"; punkte: (P | null)[] }
declare module "./typen" {
  interface BrettArten { setzen: SetzenBrett }
  interface StandArten { setzen: SetzenStand }
}

const VIELE = 8;
export const quadrat = (a: Punkt, b: Punkt): number => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
/** doppelte Fläche mit Vorzeichen */
export const kreuz = (a: Punkt, b: Punkt, c: Punkt): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const skalar = (s: Punkt, a: Punkt, b: Punkt): number => (a[0] - s[0]) * (b[0] - s[0]) + (a[1] - s[1]) * (b[1] - s[1]);
export const stellenName = (i: number): string => String.fromCharCode(65 + i);

/** Darf Punkt Nr. i (ohne Nummer: irgendeiner) dort stehen? Ob schon ein anderer dort steht, zählt hier nicht. */
export function darfHin(brett: SetzenBrett, p: Punkt, i?: number): boolean {
  if (brett.stellen) return brett.stellen.some((s) => gleicherPunkt(s, p));
  if (!p.every(Number.isInteger) || p[0] < 0 || p[1] < 0 || p[0] > brett.xMax || p[1] > brett.yMax || brett.fest?.some((f) => gleicherPunkt(f.bei, p))) return false;
  if (!brett.setze) return true;
  return brett.setze.some((s, k) => { if (i !== undefined && i !== k) return false; const l = s.nur === undefined ? null : brett.linien![s.nur]; return !l || kreuz(l.von, l.bis, p) === 0; });
}
/** gesetzte Punkte ohne Lücken; brunnen: mit den Brunnen, die schon stehen */
export const gesetzt = (brett: SetzenBrett, stand: SetzenStand): P[] => [...(brett.zeigt === "brunnen" ? (brett.fest ?? []).map((f) => f.bei) : []), ...stand.punkte.filter((p): p is P => !!p)];
/** Punkt mit diesem Namen; null = noch nicht gesetzt */
export const punktNamens = (brett: SetzenBrett, stand: SetzenStand, name: string): P | null => brett.fest?.find((f) => f.name === name)?.bei ?? stand.punkte[brett.setze?.findIndex((s) => s.name === name) ?? -1] ?? null;
export const dreieckeVon = (brett: SetzenBrett, stand: SetzenStand): (P | null)[][] => (brett.dreiecke ?? []).map((d) => d.map((e) => (typeof e === "string" ? punktNamens(brett, stand, e) : e)));

// ---------- Zwilling ----------
export interface Paar { a: number; b: number; /** 1, 2, 3 … = Farbe des Paars im Bild */ n: number }
export interface Vergleich { seiten: Paar[]; winkel: Paar[] }
const nenner = (l: number, r: number) => 4 * l * r;
/** gleiche Winkel ohne Rundung: Vorzeichen und Quadrat des Kosinus, über Kreuz verglichen. s = Quadrate der Seiten, Seite i liegt der Ecke i gegenüber */
const gleicherWinkel = (s: number[], i: number, u: number[], k: number): boolean => {
  const z = s[(i + 1) % 3] + s[(i + 2) % 3] - s[i], w = u[(k + 1) % 3] + u[(k + 2) % 3] - u[k];
  return Math.sign(z) === Math.sign(w) && z * z * nenner(u[(k + 1) % 3], u[(k + 2) % 3]) === w * w * nenner(s[(i + 1) % 3], s[(i + 2) % 3]);
};
const paare = (gleich: (a: number, b: number) => boolean): Paar[] => {
  const frei = [0, 1, 2], out: Paar[] = [];
  for (let a = 0; a < 3; a++) { const b = frei.find((k) => gleich(a, k)); if (b === undefined) continue; frei.splice(frei.indexOf(b), 1); out.push({ a, b, n: out.length + 1 }); }
  return out;
};
const seitenQuadrate = (d: readonly Punkt[]) => [quadrat(d[1], d[2]), quadrat(d[2], d[0]), quadrat(d[0], d[1])];
/** Welche Seiten (Nummer der Ecke gegenüber) und Winkel haben zwei Dreiecke gemeinsam? */
export function vergleiche(d: readonly Punkt[], e: readonly Punkt[]): Vergleich {
  const s = seitenQuadrate(d), u = seitenQuadrate(e);
  return { seiten: paare((a, b) => s[a] === u[b]), winkel: paare((a, b) => gleicherWinkel(s, a, u, b)) };
}
const ZAHL = ["kein", "ein", "zwei", "drei"];
const gemeinsamSatz = ({ seiten, winkel }: Vergleich) => `Gleich sind ${seiten.length === 0 ? "keine Seitenlänge" : seiten.length === 1 ? "eine Seitenlänge" : `${ZAHL[seiten.length]} Seitenlängen`} und ${ZAHL[winkel.length]} Winkel, gesucht zwei und einer.`;

// ---------- Brunnen ----------
/** Zu jeder Grenze: Stimmt sie? Zwei Brunnen sind auf ihrer ganzen Länge gleich weit weg, und keiner ist näher. */
export function grenzenStimmen(brett: SetzenBrett, brunnen: readonly Punkt[]): boolean[] {
  return (brett.linien ?? []).map((l, k) => {
    const [a, b, c] = brett.geraden![k];
    return brunnen.some((p, i) => brunnen.slice(i + 1).some((q) => {
      const u = 2 * (q[0] - p[0]), v = 2 * (q[1] - p[1]), w = q[0] ** 2 + q[1] ** 2 - p[0] ** 2 - p[1] ** 2;
      return u * b === v * a && u * c === w * a && v * c === w * b && [l.von, l.bis].every((m) => brunnen.every((x) => quadrat(m, x) > quadrat(m, p) - 1e-3));
    }));
  });
}
/** Gebiet um Brunnen i im Rechteck: alles, was zu ihm am nächsten liegt */
export function gebiet(brunnen: readonly Punkt[], i: number, [x0, y0, x1, y1]: readonly number[]): Punkt[] {
  let feld: Punkt[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const p = brunnen[i];
  for (const q of brunnen) {
    if (q === p) continue;
    const naeher = (m: Punkt) => quadrat(m, q) - quadrat(m, p), neu: Punkt[] = [];
    feld.forEach((m, k) => {
      const n = feld[(k + 1) % feld.length], a = naeher(m), b = naeher(n);
      if (a >= 0) neu.push(m);
      if (a * b < 0) { const t = a / (a - b); neu.push([m[0] + (n[0] - m[0]) * t, m[1] + (n[1] - m[1]) * t]); }
    });
    feld = neu;
  }
  return feld;
}

// ---------- Seile ----------
export const gradBei = (s: Punkt, a: Punkt, b: Punkt): number => (Math.atan2(Math.abs(kreuz(s, a, b)), skalar(s, a, b)) * 180) / Math.PI;
export const istRecht = (s: Punkt, a: Punkt, b: Punkt): boolean => skalar(s, a, b) === 0;
/** „78°“; nahe an 90° mit einer Stelle mehr, damit nie 90° dasteht, wenn es nicht stimmt */
export const gradText = (s: Punkt, a: Punkt, b: Punkt): string => { const g = gradBei(s, a, b); return `${formatNumber(istRecht(s, a, b) ? 90 : Math.round(g) === 90 ? Math.round(g * 10) / 10 : Math.round(g))}°`; };

// ---------- Blasen ----------
export interface Beruehrung { /** Radius beim ersten Anstoßen */ r: number; /** Nummern: erst die Nadeln, dann die Wände */ zuerst: number[]; punkte: Punkt[]; alles: boolean }
/** Woran stößt eine Blase mit dieser Mitte zuerst an? Abstände als genaue Brüche von Quadraten */
export function beruehrt(brett: SetzenBrett, m: Punkt): Beruehrung {
  const nadeln = (brett.fest ?? []).map((f) => ({ z: quadrat(m, f.bei), n: 1, wo: f.bei as Punkt }));
  const waende = (brett.linien ?? []).map((l) => { const n = quadrat(l.von, l.bis), t = skalar(l.von, l.bis, m) / n; return { z: kreuz(l.von, l.bis, m) ** 2, n, wo: [l.von[0] + t * (l.bis[0] - l.von[0]), l.von[1] + t * (l.bis[1] - l.von[1])] as Punkt }; });
  const alle = [...nadeln, ...waende], klein = alle.reduce((a, b) => (b.z * a.n < a.z * b.n ? b : a)), zuerst = alle.flatMap((a, i) => (a.z * klein.n === klein.z * a.n ? [i] : []));
  return { r: Math.sqrt(klein.z / klein.n), zuerst, punkte: zuerst.map((i) => alle[i].wo), alles: zuerst.length === alle.length };
}

// ---------- Anmeldung ----------
const zahl = (x: number) => formatNumber(Math.round(x * 100) / 100);
const ort = ([x, y]: Punkt) => `(${zahl(x)}|${zahl(y)})`;
const LINIE = { zwilling: "Linie", brunnen: "Grenze", seile: "Mauer", blasen: "Wand" };
const wortVon = (b: SetzenBrett, n: number) => b.wort?.[n === 1 ? 0 : 1] ?? "Punkte";
const kurzePunkte = (w: unknown): boolean => Array.isArray(w) && w.length <= VIELE && w.every((p) => p === null || (Array.isArray(p) && p.length === 2 && p.every((x) => Number.isInteger(x) && Math.abs(x as number) <= 40)));
const start = (b: SetzenBrett): SetzenStand => ({ art: "setzen", punkte: b.setze ? b.setze.map((s) => s.start ?? null) : [] });
knobelArt("setzen", {
  leer: start,
  istStand: (w) => kurzePunkte(w.punkte),
  passt: (b, s) => (b.setze ? s.punkte.length === b.setze.length : s.punkte.length <= (b.gesucht ?? VIELE) && !s.punkte.includes(null))
    && s.punkte.every((p, i) => !p || (darfHin(b, p, i) && !s.punkte.some((q, k) => k < i && gleicherPunkt(p, q)))),
  fehlt: (b, s) => {
    if (b.setze) {
      const offen = b.setze.filter((_, i) => !s.punkte[i]).map((x) => x.name);
      if (offen.length) return `Setze zuerst ${offen.join(" und ")}.`;
      return b.setze.every((x, i) => x.start && gleicherPunkt(x.start, s.punkte[i])) ? `Versetze zuerst die Ecke ${b.setze[0].name}.` : null;
    }
    const n = gesetzt(b, s).length, soll = b.gesucht === undefined ? undefined : b.gesucht + (b.zeigt === "brunnen" ? b.fest?.length ?? 0 : 0);
    if (!s.punkte.length) return `Setze zuerst ${b.gesucht === 1 || b.gesucht === undefined ? `eine${b.zeigt === "brunnen" ? "n" : ""} ${wortVon(b, 1)}` : `die ${wortVon(b, 2)}`}.`;
    return soll !== undefined && n < soll ? `${n === 1 ? (b.zeigt === "brunnen" ? "Es steht ein" : "Es ist eine") : `Es ${b.zeigt === "brunnen" ? "stehen" : "sind"} ${n}`} ${wortVon(b, n)}. Gesucht sind ${soll}.` : null;
  },
  brettText: (b) => [
    `Gitter von (0|0) bis (${b.xMax}|${b.yMax}).`,
    ...(b.dreiecke ?? []).filter((d) => d.every((e) => typeof e !== "string")).map((d) => `Blaues Dreieck ${(d as P[]).map(ort).join(", ")}.`),
    ...(b.fest?.length ? [`${{ zwilling: "Fest", brunnen: "Brunnen", seile: "Knicke", blasen: "Nadeln" }[b.zeigt]}: ${b.fest.map((f) => `${f.name ?? ""}${ort(f.bei)}`).join(", ")}.`] : []),
    ...(b.linien ?? []).map((l) => `${LINIE[b.zeigt]}${l.ton ? ` ${l.ton}` : ""} von ${ort(l.von)} bis ${ort(l.bis)}.`),
    ...(b.stellen ? [`Stellen: ${b.stellen.map((p, i) => stellenName(i) + ort(p)).join(", ")}.`] : []),
    b.setze ? `Zu setzen: ${b.setze.map((s) => s.name).join(", ")}.` : b.gesucht ? `Zu setzen: ${b.gesucht} ${wortVon(b, b.gesucht)}.` : `Zu setzen: ${wortVon(b, 2)}.`,
  ].join(" "),
  standText: (b, s) => (b.setze ? b.setze.map((x, i) => `${x.name}${s.punkte[i] ? ort(s.punkte[i]!) : " fehlt"}`).join(", ") : b.stellen ? s.punkte.map((p) => stellenName(b.stellen!.findIndex((q) => gleicherPunkt(p, q)))).sort().join(", ") : s.punkte.map((p) => ort(p!)).join(", ")) || "leer",
  nachbarn: (b, l) => {
    const orte = b.stellen ?? Array.from({ length: (b.xMax + 1) * (b.yMax + 1) }, (_, i): P => [i % (b.xMax + 1), Math.floor(i / (b.xMax + 1))]);
    return l.punkte.flatMap((p, i) => orte.filter((q) => darfHin(b, q, i) && !l.punkte.some((r) => gleicherPunkt(r, q))).sort((x, y) => quadrat(x, p!) - quadrat(y, p!)).slice(0, 4).map((q) => ({ ...l, punkte: l.punkte.map((r, k) => (k === i ? q : r)) })));
  },
  teile: (s) => s.punkte.map(String),
  verraet: (b, l, tipp) => { const eng = tipp.replace(/\s/g, ""); return b.stellen ? l.punkte.every((p) => new RegExp(`\\b${stellenName(b.stellen!.findIndex((q) => gleicherPunkt(p, q)))}\\b`).test(tipp)) : l.punkte.every((p) => eng.includes(ort(p!))); },
  maengel: (b) => [
    ...(b.setze && b.gesucht !== undefined ? ["setzen: entweder setze oder gesucht"] : []),
    ...(b.zeigt === "zwilling" && b.dreiecke?.length !== 2 ? ["setzen: zwilling braucht zwei Dreiecke"] : []),
    ...(b.zeigt === "brunnen" && b.geraden?.length !== b.linien?.length ? ["setzen: zu jeder Grenze eine Gerade"] : []),
    ...(b.geraden ?? []).flatMap(([x, y, c], i) => ([b.linien![i].von, b.linien![i].bis].every((p) => Math.abs(x * p[0] + y * p[1] - c) < 1e-3) ? [] : [`setzen: Gerade ${i + 1} passt nicht zur Grenze`])),
  ],
});

const lies = (v: { brett: unknown; stand: unknown }) => ({ brett: v.brett as SetzenBrett, stand: v.stand as SetzenStand });
/** Genau zwei Seitenlängen und mindestens ein Winkel gemeinsam; doppelt = das zweite Dreieck hat außerdem die doppelte Fläche */
knobelRegel("setzen.zwilling", (v, d) => {
  const { brett, stand } = lies(v), [a, b] = dreieckeVon(brett, stand) as P[][], namen = (brett.dreiecke ?? []).map((x) => (x.every((e) => typeof e === "string") ? x.join("") : ""));
  const platt = [a, b].findIndex((x) => kreuz(x[0], x[1], x[2]) === 0);
  if (platt >= 0) return `Die drei Punkte ${d.doppelt ? `von ${namen[platt]} ` : ""}liegen auf einer Linie.`;
  const g = vergleiche(a, b);
  if (g.seiten.length === 3) return d.doppelt ? "Die beiden Dreiecke sind deckungsgleich." : "Dein Dreieck ist deckungsgleich mit dem blauen.";
  if (g.seiten.length < 2 || !g.winkel.length) return gemeinsamSatz(g);
  if (!d.doppelt) return null;
  const [klein, gross] = [a, b].map((x) => Math.abs(kreuz(x[0], x[1], x[2])));
  return gross === 2 * klein ? null : `Längen und Winkel stimmen. ${gross % klein === 0 && gross > klein ? `${namen[1]} ist ${gross / klein}-mal so groß wie ${namen[0]}, gesucht ist 2-mal.` : `${namen[1]} ist nicht doppelt so groß wie ${namen[0]}.`}`;
});
knobelRegel("setzen.brunnen", (v) => {
  const { brett, stand } = lies(v), da = grenzenStimmen(brett, gesetzt(brett, stand)), n = da.filter(Boolean).length;
  return n === da.length ? null : n === 0 ? "Keine Grenze stimmt." : `${n} von ${da.length} Grenzen ${n === 1 ? "stimmt" : "stimmen"}.`;
});
knobelRegel("setzen.seile", (v) => {
  const { brett, stand } = lies(v), [a, b] = stand.punkte as P[], knicke = brett.fest!;
  if (knicke.every((k) => istRecht(k.bei, a, b))) return null;
  const teile = knicke.map((k, i) => `bei ${k.name} ${i ? "" : "sind es "}${gradText(k.bei, a, b)}`);
  return `${teile[0].replace("bei", "Bei")}${teile.slice(1, -1).map((x) => `, ${x}`).join("")} und ${teile.at(-1)}. Gesucht sind überall 90°.`;
});
/** alle = so viele Mitten gibt es; das Rätsel nennt die Zahl nicht */
knobelRegel("setzen.blasen", (v, d) => {
  const { brett, stand } = lies(v), nadeln = brett.fest!.length, waende = brett.linien!.length, viele = stand.punkte.length > 1;
  for (const [i, p] of (stand.punkte as P[]).entries()) {
    const b = beruehrt(brett, p), wer = viele ? `Blase ${i + 1}` : "Die Blase";
    if (b.alles) continue;
    if (b.r === 0) return `${wer} sitzt auf der Wand und kann nicht wachsen.`;
    const n = b.zuerst.filter((k) => k < nadeln).length, w = b.zuerst.length - n;
    const eins = (k: number, von: number, eine: string, ein: string) => (k === 0 ? "" : von === 1 ? eine : k === 1 ? ein : "");
    const nadel = n === 2 ? "beide Nadeln" : eins(n, nadeln, "die Nadel", "eine Nadel"), wand = w === 2 ? "beide Wände" : eins(w, waende, "die Wand", "eine Wand");
    if (b.zuerst.length === 1) return `${wer} berührt zuerst ${nadel || wand}.`;
    const fehlt = nadeln - n ? (nadeln === 1 ? "die Nadel" : "die andere Nadel") : waende === 1 ? "die Wand" : "die andere Wand";
    return `${wer} berührt ${[nadel, wand].filter(Boolean).join(" und ")} zugleich, ${fehlt} noch nicht.`;
  }
  return typeof d.alle === "number" && stand.punkte.length < d.alle ? (viele ? "Diese Blasen stimmen. Es gibt noch eine andere Stelle." : "Diese Blase stimmt. Es gibt noch eine andere Stelle.") : null;
});
