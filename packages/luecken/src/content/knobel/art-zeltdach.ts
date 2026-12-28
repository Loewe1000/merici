// Brettart „zeltdach“: Pfosten auf einem Gitter tragen ein Dach aus Dreiecken. Regentropfen laufen darauf in Falllinie, in Rinnen und über den Rand in ein
// Fass. Karten mit Höhen kommen auf die freien Pfosten, bis jeder Tropfen im richtigen Fass landet. Die Bahnen sind mit Brüchen genau gerechnet.
import { knobelArt } from "./arten";
import { knobelMessung, knobelRegel, type Versuch } from "./regeln";
import type { Zelle } from "./typen";

/** Dreieck im Quadrat (x | y): unten = 0 rechts unter der Diagonale, 1 links darüber; die Diagonale geht von links unten nach rechts oben */
export type Dachdreieck = [x: number, y: number, oben: number];
export interface ZeltdachBrett {
  art: "zeltdach"; spalten: number; zeilen: number;
  /** Pfosten mit fester Höhe, übrige Pfosten in der Reihenfolge der Plätze */
  fest: [x: number, y: number, hoehe: number][]; frei: Zelle[]; karten: number[];
  /** Tropfen fallen auf den Schwerpunkt eines Dreiecks; je Tropfen der Randpfosten, an dem sein Fass steht */
  tropfen: Dachdreieck[]; faesser: Zelle[];
}
export interface ZeltdachStand { art: "zeltdach"; plaetze: (number | null)[] }
declare module "./typen" {
  interface BrettArten { zeltdach: ZeltdachBrett }
  interface StandArten { zeltdach: ZeltdachStand }
}

/** Höhe je Pfosten, zeilenweise von unten; null = noch ohne Karte */
export function dachHoehen(b: ZeltdachBrett, plaetze: readonly (number | null)[]): (number | null)[] {
  const h = Array<number | null>(b.spalten * b.zeilen).fill(null);
  for (const [x, y, z] of b.fest) h[y * b.spalten + x] = z;
  b.frei.forEach(([x, y], i) => { const k = plaetze[i]; if (k !== null && k !== undefined) h[y * b.spalten + x] = b.karten[k]; });
  return h;
}
export const dreieckEcken = ([x, y, oben]: Dachdreieck): [Zelle, Zelle, Zelle] => (oben ? [[x, y], [x + 1, y + 1], [x, y + 1]] : [[x, y], [x + 1, y], [x + 1, y + 1]]);
export const tropfenOrt = ([x, y, oben]: Dachdreieck): Zelle => (oben ? [x + 1 / 3, y + 2 / 3] : [x + 2 / 3, y + 1 / 3]);

// Brüche mit beliebig großen Zahlen: lange Bahnen haben große Nenner
type Q = readonly [bigint, bigint];
const q = (a: bigint | number, b: bigint | number = 1): Q => { let z = BigInt(a), n = BigInt(b); if (n < 0n) { z = -z; n = -n; } let x = z < 0n ? -z : z, y = n; while (y) [x, y] = [y, x % y]; return x > 1n ? [z / x, n / x] : [z, n]; };
const add = (a: Q, b: Q): Q => q(a[0] * b[1] + b[0] * a[1], a[1] * b[1]), sub = (a: Q, b: Q): Q => q(a[0] * b[1] - b[0] * a[1], a[1] * b[1]), mal = (a: Q, b: Q): Q => q(a[0] * b[0], a[1] * b[1]);
const kleiner = (a: Q, b: Q): boolean => a[0] * b[1] < b[0] * a[1], gleich = (a: Q, b: Q): boolean => a[0] === b[0] && a[1] === b[1], alsZahl = (a: Q): number => Number((a[0] * 1000000n) / a[1]) / 1e6;

/** liegt = bleibt auf dem Dach, strittig = zwei gleich steile Wege, zwischen = genau in der Mitte zwischen zwei Fässern */
export type Bahnende = Zelle | "liegt" | "strittig" | "zwischen";
export interface Bahn { ende: Bahnende; weg: Zelle[]; /** so oft ändert sich auf dem Dach die Richtung */ knicke: number }
export function tropfenbahn(spalten: number, zeilen: number, hoehen: readonly number[], start: Dachdreieck): Bahn {
  const H = (x: number, y: number) => hoehen[y * spalten + x], weg: [Q, Q][] = [];
  // Richtung bergab: in x und y so viel, wie es zum nächsten Pfosten hinuntergeht
  const fall = ([x, y, oben]: Dachdreieck): Zelle => (oben ? [H(x, y + 1) - H(x + 1, y + 1), H(x, y) - H(x, y + 1)] : [H(x, y) - H(x + 1, y), H(x + 1, y) - H(x + 1, y + 1)]);
  const gibtEs = ([x, y]: readonly number[]) => x >= 0 && y >= 0 && x < spalten - 1 && y < zeilen - 1;
  const nachbar = (d: Dachdreieck, kante: number): Dachdreieck | null => { const n: Dachdreieck = d[2] ? [[d[0], d[1], 0], [d[0], d[1] + 1, 0], [d[0] - 1, d[1], 0]][kante] as Dachdreieck : [[d[0], d[1] - 1, 1], [d[0] + 1, d[1], 1], [d[0], d[1], 1]][kante] as Dachdreieck; return gibtEs(n) ? n : null; };
  const fertig = (ende: Bahnende): Bahn => {
    const punkte = weg.filter((p, i) => !i || !gleich(p[0], weg[i - 1][0]) || !gleich(p[1], weg[i - 1][1]));
    let knicke = 0;
    for (let i = 2; i < punkte.length; i++) { const [a, b, c] = [punkte[i - 2], punkte[i - 1], punkte[i]]; if (!gleich(mal(sub(b[0], a[0]), sub(c[1], b[1])), mal(sub(b[1], a[1]), sub(c[0], b[0])))) knicke++; }
    return { ende, knicke, weg: punkte.map((p) => [alsZahl(p[0]), alsZahl(p[1])]) };
  };
  let d = start, x: Q = q(3 * d[0] + (d[2] ? 1 : 2), 3), y: Q = q(3 * d[1] + (d[2] ? 2 : 1), 3);
  weg.push([x, y]);
  for (let schritt = 0; schritt < 60; schritt++) {
    const [dx, dy] = fall(d);
    if (!dx && !dy) return fertig("liegt");
    const e = dreieckEcken(d);
    let zeit: Q | null = null, kante = 0;
    e.forEach((a, k) => {
      const b = e[(k + 1) % 3], ex = b[0] - a[0], ey = b[1] - a[1], aus = dx * ey - dy * ex;
      if (aus <= 0) return;
      const t = mal(sub(mal(q(ex), sub(y, q(a[1]))), mal(q(ey), sub(x, q(a[0])))), q(1, aus));
      if (!zeit || kleiner(t, zeit)) { zeit = t; kante = k; }
    });
    x = add(x, mal(q(dx), zeit!)); y = add(y, mal(q(dy), zeit!)); weg.push([x, y]);
    const a = e[kante], b = e[(kante + 1) % 3];
    let v: Zelle;
    if (x[1] === 1n && y[1] === 1n) v = [Number(x[0]), Number(y[0])];
    else {
      const n = nachbar(d, kante);
      if (!n) {
        // über den Rand: das nähere Fass
        const rund = (w: Q): number | null => { const f = w[0] / w[1], r = sub(w, q(f)); return gleich(r, q(1, 2)) ? null : Number(f) + (kleiner(r, q(1, 2)) ? 0 : 1); }, rx = rund(x), ry = rund(y);
        return fertig(rx === null || ry === null ? "zwischen" : [rx, ry]);
      }
      const [ux, uy] = fall(n);
      if (ux * (b[1] - a[1]) - uy * (b[0] - a[0]) > 0) { d = n; continue; }
      // Rinne: von beiden Seiten läuft es zur Kante, darin zum tieferen Pfosten
      if (H(...a) === H(...b)) return fertig("liegt");
      v = H(...a) < H(...b) ? a : b;
      x = q(v[0]); y = q(v[1]); weg.push([x, y]);
    }
    for (;;) {
      const [vx, vy] = v;
      if (!vx || !vy || vx === spalten - 1 || vy === zeilen - 1) return fertig(v);
      // am Pfosten: der steilste Weg, über eine Fläche oder längs einer Kante
      const wege: { steil: Q; nach: Dachdreieck | Zelle }[] = [];
      for (const f of [[vx, vy, 0], [vx, vy, 1], [vx - 1, vy, 0], [vx - 1, vy - 1, 0], [vx - 1, vy - 1, 1], [vx, vy - 1, 1]] as Dachdreieck[]) {
        const [ux, uy] = fall(f), s = dreieckEcken(f), k = s.findIndex((p) => p[0] === vx && p[1] === vy), e1 = s[(k + 1) % 3], e2 = s[(k + 2) % 3];
        if ((e1[0] - vx) * uy - (e1[1] - vy) * ux > 0 && ux * (e2[1] - vy) - uy * (e2[0] - vx) > 0) wege.push({ steil: q(ux * ux + uy * uy), nach: f });
      }
      for (const [kx, ky] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]]) { const tief = H(vx, vy) - H(vx + kx, vy + ky); if (tief > 0) wege.push({ steil: q(tief * tief, kx * kx + ky * ky), nach: [vx + kx, vy + ky] }); }
      if (!wege.length) return fertig("liegt");
      const beste = wege.reduce((m, w) => (kleiner(m.steil, w.steil) ? w : m));
      if (wege.filter((w) => gleich(w.steil, beste.steil)).length > 1) return fertig("strittig");
      if (beste.nach.length === 3) { d = beste.nach; break; }
      v = beste.nach; x = q(v[0]); y = q(v[1]); weg.push([x, y]);
    }
  }
  return fertig("liegt");
}
/** Bahnen aller Tropfen; null = es fehlen noch Karten */
export function bahnen(b: ZeltdachBrett, plaetze: readonly (number | null)[]): Bahn[] | null {
  const h = dachHoehen(b, plaetze);
  return h.includes(null) ? null : b.tropfen.map((t) => tropfenbahn(b.spalten, b.zeilen, h as number[], t));
}
export const imFass = (bahn: Bahn, fass: Zelle): boolean => typeof bahn.ende !== "string" && bahn.ende[0] === fass[0] && bahn.ende[1] === fass[1];

const ort = (p: readonly number[]) => `(${p.join("\u00a0|\u2060\u00a0")})`;
knobelArt("zeltdach", {
  leer: (b) => ({ art: "zeltdach", plaetze: b.frei.map(() => null) }),
  istStand: (w) => Array.isArray(w.plaetze) && w.plaetze.length <= 25 && w.plaetze.every((k) => k === null || (Number.isInteger(k) && k >= 0 && k < 25)),
  passt: (b, s) => s.plaetze.length === b.frei.length && s.plaetze.every((k, i) => k === null || (k < b.karten.length && s.plaetze.indexOf(k) === i)),
  fehlt: (_, s) => { const n = s.plaetze.filter((k) => k === null).length; return n ? (n === 1 ? "Ein Pfosten hat noch keine Höhe." : `${n} Pfosten haben noch keine Höhe.`) : null; },
  brettText: (b) => `Dach auf ${b.spalten} mal ${b.zeilen} Pfosten. Feste Höhen: ${b.fest.map(([x, y, h]) => `${ort([x, y])} Höhe ${h}`).join(", ")}. Freie Pfosten: ${b.frei.map(ort).join(", ")}. Karten: ${b.karten.join(", ")}. ${b.tropfen.map((t, i) => `Tropfen ${i + 1} fällt auf die Mitte des Dreiecks ${dreieckEcken(t).map(ort).join(", ")} und soll in das Fass bei ${ort(b.faesser[i])}`).join(". ")}.`,
  standText: (b, s) => b.frei.map((p, i) => `${ort(p)}: ${s.plaetze[i] === null ? "leer" : b.karten[s.plaetze[i]!]}`).join(", "),
  nachbarn: (b, l) => {
    const n = l.plaetze.length, out: ZeltdachStand[] = [], frei = b.karten.map((_, k) => k).filter((k) => !l.plaetze.includes(k));
    for (let i = 0; i < n; i++) { for (let j = i + 1; j < n; j++) out.push({ ...l, plaetze: l.plaetze.map((k, m) => (m === i ? l.plaetze[j] : m === j ? l.plaetze[i] : k)) }); for (const f of frei) out.push({ ...l, plaetze: l.plaetze.map((k, m) => (m === i ? f : k)) }); }
    return out;
  },
  teile: (s) => s.plaetze.flatMap((k, i) => (k === null ? [] : [`${i}:${k}`])),
  maengel: (b) => (b.fest.length + b.frei.length === b.spalten * b.zeilen && b.karten.length >= b.frei.length && b.tropfen.length === b.faesser.length && new Set([...b.fest, ...b.frei].map(([x, y]) => `${x},${y}`)).size === b.spalten * b.zeilen ? [] : ["Zeltdach: jeder Pfosten ist fest oder frei, genug Karten, je Tropfen ein Fass"]),
});

const lauf = (v: Versuch) => { const b = v.brett as unknown as ZeltdachBrett; return { b, l: bahnen(b, (v.stand as unknown as ZeltdachStand).plaetze) ?? [] }; };
/** Jeder Tropfen landet in seinem Fass */
knobelRegel("zeltdach.faesser", (v) => {
  const { b, l } = lauf(v), i = l.findIndex((w, k) => !imFass(w, b.faesser[k]));
  if (i < 0) return null;
  const ende = l[i].ende, soll = `Er soll in das Fass bei ${ort(b.faesser[i])}.`;
  return `Tropfen ${i + 1} ${ende === "liegt" ? "bleibt auf dem Dach liegen" : ende === "strittig" ? "findet zwei gleich steile Wege" : ende === "zwischen" ? "läuft genau zwischen zwei Fässer" : `läuft in das Fass bei ${ort(ende)}`}. ${soll}`;
});
/** Nummer des Tropfens mit den meisten Knicken und wie oft er abknickt, für den Satz nach dem Lösen */
const krumm = (v: Versuch) => { const l = lauf(v).l.map((w) => w.knicke), m = Math.max(0, ...l); return { m, i: l.indexOf(m) }; };
knobelMessung("zeltdach.krummster", (v) => { const { m, i } = krumm(v); return m ? i + 1 : null; });
knobelMessung("zeltdach.knicke", (v) => { const { m } = krumm(v); return m ? ["", "einmal", "zweimal", "dreimal", "viermal", "fünfmal", "sechsmal", "siebenmal", "achtmal"][m] ?? `${m}-mal` : null; });
