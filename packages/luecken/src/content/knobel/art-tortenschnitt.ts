// Brettart „tortenschnitt“: eine Torte von 12 cm, drei Leute mit eigenem Geschmack. Unter der Torte liegt je Person ein Streifen mit einer Kurve, die Fläche
// darunter sagt, wie viel ein Stück ihr wert ist. Schnitte setzen, Stücke verteilen. Gerechnet wird in halben Kästchen, also mit ganzen Zahlen.
import { knobelArt } from "./arten";
import { zahl } from "./profil";
import { knobelRegel, type Versuch } from "./regeln";
import type { Brett } from "./typen";

export const LAENGE = 12;
export interface TortenschnittBrett {
  art: "tortenschnitt"; personen: [string, string, string]; /** je Person 13 Höhen von 0 bis 4, eine je Zentimeter */ kurven: number[][];
  /** so liegen die Schnitte am Anfang */ start: number[]; /** höchstens so viele; fehlt = genau die vom Anfang */ hoechstens?: number;
  /** so viele Kästchen soll jeder mindestens bekommen; fehlt = niemand soll neidisch sein */ mindestens?: number;
}
/** personen: je Stück von links die Nummer der Person, null = noch niemand */
export interface TortenschnittStand { art: "tortenschnitt"; schnitte: number[]; personen: (number | null)[] }
declare module "./typen" {
  interface BrettArten { tortenschnitt: TortenschnittBrett }
  interface StandArten { tortenschnitt: TortenschnittStand }
}

/** Wert von x = a bis b in halben Kästchen */
export const halbe = (k: readonly number[], a: number, b: number): number => { let s = 0; for (let x = a; x < b; x++) s += k[x] + k[x + 1]; return s; };
export const kaestchenText = (h: number): string => zahl(h / 2);
/** Stücke von links: [von, bis, Person] */
export const stuecke = (s: Pick<TortenschnittStand, "schnitte" | "personen">): [number, number, number | null][] => { const r = [0, ...s.schnitte, LAENGE]; return s.personen.map((p, i) => [r[i], r[i + 1], p]); };
/** so viel (halbe Kästchen) ist der Person wer das wert, was wen gehört */
export const wertFuer = (b: Pick<TortenschnittBrett, "kurven">, s: Pick<TortenschnittStand, "schnitte" | "personen">, wer: number, wen: number): number => stuecke(s).reduce((n, [a, e, p]) => n + (p === wen ? halbe(b.kurven[wer], a, e) : 0), 0);
export const teiltAuf = (b: TortenschnittBrett): boolean => b.hoechstens !== undefined;
/** Person, die neidisch ist, und auf wen; null = niemand */
export function neid(b: Pick<TortenschnittBrett, "kurven">, s: Pick<TortenschnittStand, "schnitte" | "personen">): [wer: number, auf: number] | null {
  for (let wer = 0; wer < 3; wer++) { const eigen = wertFuer(b, s, wer, wer); for (let auf = 0; auf < 3; auf++) if (auf !== wer && wertFuer(b, s, wer, auf) > eigen) return [wer, auf]; }
  return null;
}
const ZAHLWORT = ["", "Ein Stück gehört", "Zwei Stücke gehören", "Drei Stücke gehören", "Vier Stücke gehören", "Fünf Stücke gehören"];
const kaestchen = (h: number) => `${kaestchenText(h)} Kästchen`;

knobelArt("tortenschnitt", {
  leer: (b) => ({ art: "tortenschnitt", schnitte: [...b.start], personen: Array.from({ length: b.start.length + 1 }, () => null) }),
  istStand: (w) => Array.isArray(w.schnitte) && Array.isArray(w.personen) && w.schnitte.length <= 4 && w.personen.length === w.schnitte.length + 1 && w.schnitte.every((x, i, a) => Number.isInteger(x) && x > (i ? (a[i - 1] as number) : 0) && x < LAENGE) && w.personen.every((p) => p === null || p === 0 || p === 1 || p === 2),
  passt: (b, s) => (teiltAuf(b) ? s.schnitte.length >= 1 && s.schnitte.length <= b.hoechstens! : s.schnitte.length === b.start.length),
  fehlt: (_, s) => { const n = s.personen.filter((p) => p === null).length; return n ? `${ZAHLWORT[n]} noch niemandem.` : null; },
  brettText: (b) => `Torte, ${LAENGE} cm lang. Geschmack an den Stellen 0 bis ${LAENGE} cm: ${b.personen.map((p, i) => `${p} ${b.kurven[i].join(", ")}`).join("; ")}. ${teiltAuf(b) ? `Höchstens ${b.hoechstens} Schnitte.` : `${b.start.length} Schnitte.`} ${b.mindestens ? `Jeder soll mindestens ${b.mindestens} Kästchen bekommen.` : "Niemand soll neidisch sein."}`,
  standText: (b, s) => stuecke(s).map(([a, e, p]) => `${a} bis ${e} cm: ${p === null ? "niemand" : b.personen[p]}`).join(", "),
  nachbarn: (_, l) => l.schnitte.flatMap((x, i) => [x - 1, x + 1].filter((y) => y > (l.schnitte[i - 1] ?? 0) && y < (l.schnitte[i + 1] ?? LAENGE)).map((y) => ({ ...l, schnitte: l.schnitte.map((z, j) => (j === i ? y : z)) }))).concat([{ ...l, personen: l.personen.map((p) => (p! + 1) % 3) }]),
  teile: (s) => stuecke(s).flatMap(([a, e, p]) => Array.from({ length: e - a }, (_, i) => `${a + i}: ${p}`)),
  maengel: (b) => (b.kurven.length === 3 && b.kurven.every((k) => k.length === LAENGE + 1 && halbe(k, 0, LAENGE) === 48) ? [] : ["Tortenschnitt: Eine Kurve hat keine 24 Kästchen."]),
});

knobelRegel("tortenschnitt.zufrieden", (v: Versuch) => {
  const b = v.brett as Brett as TortenschnittBrett, s = v.stand as TortenschnittStand, ohne = b.personen.findIndex((_, p) => !s.personen.includes(p));
  if (ohne >= 0) return `${b.personen[ohne]} hat noch kein Stück.`;
  if (b.mindestens) {
    const i = b.personen.findIndex((_, p) => wertFuer(b, s, p, p) < 2 * b.mindestens!);
    return i < 0 ? null : { text: `${b.personen[i]} hat nach eigenem Geschmack ${kaestchen(wertFuer(b, s, i, i))}, nötig sind\u00a0${b.mindestens}.`, stellen: [[i]] };
  }
  const n = neid(b, s);
  return n && { text: `Für ${b.personen[n[0]]} ist das Stück von ${b.personen[n[1]]} ${kaestchen(wertFuer(b, s, n[0], n[1]))} wert, das eigene nur ${kaestchenText(wertFuer(b, s, n[0], n[0]))}.`, stellen: [[n[0]]] };
});

/** alle Aufteilungen, die passen, ohne überflüssige Schnitte (Nachbarstücke gehören verschiedenen Leuten) */
export function tortenLoesungen(b: TortenschnittBrett): { schnitte: number[]; personen: number[] }[] {
  const max = b.hoechstens ?? b.start.length, vor = b.kurven.map((k) => { const s = [0]; for (let x = 0; x < LAENGE; x++) s.push(s[x] + k[x] + k[x + 1]); return s; }), out: { schnitte: number[]; personen: number[] }[] = [];
  const schnitte: number[] = [], personen: number[] = [], hat = [0, 0, 0];
  const passt = () => {
    if (!teiltAuf(b) && schnitte.length !== max) return;
    if (b.mindestens ? hat.some((h) => h < 2 * b.mindestens!) : new Set(personen).size < 3 || neid(b, { schnitte, personen })) return;
    out.push({ schnitte: [...schnitte], personen: [...personen] });
  };
  const rec = (ab: number) => {
    for (let p = 0; p < 3; p++) {
      if (personen.at(-1) === p) continue;
      personen.push(p);
      const rest = vor[p][LAENGE] - vor[p][ab];
      hat[p] += rest; passt(); hat[p] -= rest;
      if (schnitte.length < max) for (let x = ab + 1; x < LAENGE; x++) { const w = vor[p][x] - vor[p][ab]; schnitte.push(x); hat[p] += w; rec(x); hat[p] -= w; schnitte.pop(); }
      personen.pop();
    }
  };
  rec(0);
  return out;
}
