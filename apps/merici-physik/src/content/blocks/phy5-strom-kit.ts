// Gemeinsame Zeichenhilfen für Physik 5, Kapitel 2 (phy5-strom.ts, phy5-strom-bild.ts, phy5-strom-alltag.ts): Schaltungen als Zeichnung (Reihe, Parallel),
// Bauaufgaben und Schaltplan-Kärtchen. Rein qualitativ.
import type { Content, SchaltAufbau, SchaltDraht, SchaltFest, SchaltGap, SchaltPlatz, SchaltStruktur, SchaltSzenario, SchaltTeil } from "../types";
import { anfangsZustand, aufbauModell, berechne, leuchtende } from "../physik/schaltplan";

export type Dreh = 0 | 90 | 180 | 270;
export interface Bt { art: "schalter" | "lampe" | "motor"; name?: string; zu?: boolean; weg?: boolean }
export const sch = (name: string, zu = false): Bt => ({ art: "schalter", name, zu });
export const lam = (name?: string, weg = false): Bt => ({ art: "lampe", ...(name ? { name } : {}), ...(weg ? { weg } : {}) });
export const mot = (name: string): Bt => ({ art: "motor", name });

export const teil = (t: Bt, x: number, y: number, dreh: Dreh): SchaltFest => ({
  art: t.art, x, y, dreh, ...(t.name ? { name: t.name } : {}), ...(t.art === "schalter" ? { zu: !!t.zu } : {}), ...(t.weg ? { weg: true } : {}),
});
export const P = (x: number, y: number, dreh: Dreh = 0): SchaltPlatz => ({ x, y, dreh });

/** Reihenschaltung: Batterie links, alle Teile nacheinander, das letzte steht senkrecht */
export function reihe(teile: Bt[], luecke = -1): SchaltAufbau {
  const k = teile.length;
  const fest: SchaltFest[] = [{ art: "quelle", x: 0, y: 0, dreh: 90, name: "B" }];
  const drahte: SchaltDraht[] = [[0, 0, 1, 0]];
  teile.forEach((t, i) => {
    const letzt = i === k - 1;
    fest.push(teil(t, letzt ? 3 * k : 2 + 3 * i, 0, letzt ? 90 : 0));
    drahte.push(letzt ? [i + 1, 1, 0, 1] : [i + 1, 1, i + 2, 0]);
  });
  return { breite: 3 * k + 1, hoehe: 3, fest, drahte: drahte.filter((_, i) => i !== luecke) };
}

/** Parallelschaltung: Zweige nebeneinander (je ein oder zwei Teile untereinander), vorn = Teil im Hauptstromkreis */
export function parallel(zweige: Bt[][], vorn?: Bt): SchaltAufbau {
  const fest: SchaltFest[] = [{ art: "quelle", x: 0, y: 3, dreh: 90, name: "B" }];
  const drahte: SchaltDraht[] = [];
  if (vorn) { fest.push(teil(vorn, 0, 0, 90)); drahte.push([0, 0, 1, 1]); } else { fest.push({ art: "knoten", x: 0, y: 0, dreh: 0 }); drahte.push([0, 0, 1, 0]); }
  let oben: [number, number] = [1, 0], unten: [number, number] = [0, 1];
  zweige.forEach((z, i) => {
    const x = 3 * (i + 1);
    const o = fest.length;
    if (z.length === 2) { fest.push(teil(z[0]!, x, 0, 90)); fest.push(teil(z[1]!, x, 3, 90)); drahte.push([o, 1, o + 1, 0]); }
    else { fest.push({ art: "knoten", x, y: 0, dreh: 0 }); fest.push(teil(z[0]!, x, 3, 90)); drahte.push([o, 0, o + 1, 0]); }
    drahte.push([oben[0], oben[1], o, 0]);
    drahte.push([unten[0], unten[1], o + 1, 1]);
    oben = [o, 0]; unten = [o + 1, 1];
  });
  return { breite: 3 * zweige.length + 1, hoehe: 6, fest, drahte };
}

export const zeige = (aufbau: SchaltAufbau, caption?: string): Content => ({ t: "schaltplan", aufbau, ...(caption ? { caption } : {}) });
export const lesenC = (aufbau: SchaltAufbau): Content => ({ t: "schaltplan", draw: { gap: "schaltplan", modus: "lesen", aufbau } });
export const stellenC = (aufbau: SchaltAufbau, soll: string[], nur?: "lampen" | "schalter"): Content => ({ t: "schaltplan", draw: { gap: "schaltplan", modus: "stellen", aufbau, soll, ...(nur ? { nur } : {}) } });
export const bauenC = (gap: SchaltGap): Content => ({ t: "schaltplan", draw: gap });

/** Namen der Lampen, die im Aufbau leuchten */
export const leuchten = (a: SchaltAufbau): string[] => { const m = aufbauModell(a); return leuchtende(m, berechne(m, anfangsZustand(m))); };
export const paare = <T,>(xs: T[]): [T, T][] => xs.flatMap((x, i) => xs.slice(i + 1).map((y) => [x, y] as [T, T]));
export const liste = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} und ${xs[xs.length - 1]}`);

/** Szenarien einer Reihenschaltung: alles geschlossen, jeder Schalter einzeln offen, alle offen, jede Lampe herausgedreht */
export function reiheSzenarien(teile: Bt[]): SchaltSzenario[] {
  const sw = teile.filter((t) => t.art === "schalter").map((t) => t.name!);
  const ger = teile.filter((t) => t.art !== "schalter").map((t) => t.name!);
  const zu: Record<string, 0 | 1> = Object.fromEntries(sw.map((s) => [s, 1 as const]));
  const out: SchaltSzenario[] = [{ schalter: zu, leuchtet: ger }];
  sw.forEach((s) => out.push({ schalter: { ...zu, [s]: 0 }, leuchtet: [] }));
  if (sw.length > 1) out.push({ schalter: Object.fromEntries(sw.map((s) => [s, 0 as const])), leuchtet: [] });
  if (ger.length > 1) ger.forEach((g) => out.push({ schalter: zu, weg: [g], leuchtet: [] }));
  return out;
}

/** Schaltplan bauen: Reihenschaltung */
export function reiheBauen(teile: Bt[], mitStruktur = true): SchaltGap {
  const a = reihe(teile);
  const leiste: SchaltTeil[] = [{ art: "quelle", name: "B" }, ...teile.map((t) => ({ art: t.art, name: t.name }))];
  const ger = teile.filter((t) => t.art !== "schalter").map((t) => t.name!);
  const struktur: SchaltStruktur[] = mitStruktur ? paare(ger).map(([x, y]) => ({ art: "reihe" as const, a: x, b: y })) : [];
  return {
    gap: "schaltplan", modus: "bauen", aufbau: { breite: Math.max(7, a.breite), hoehe: 3 }, leiste, ...(struktur.length ? { struktur } : {}),
    szenarien: reiheSzenarien(teile), loesung: { teile: a.fest!.map((f) => P(f.x, f.y, (f.dreh ?? 0) as Dreh)), drahte: a.drahte! },
  };
}

/** Schaltplan bauen: Geräte (Lampen als Name oder Bauteil, auch Motoren) parallel, optional ein gemeinsamer Schalter S im Hauptstromkreis */
export function parallelBauen(geraete: (string | Bt)[], mitSchalter: boolean): SchaltGap {
  const ger: Bt[] = geraete.map((g) => (typeof g === "string" ? lam(g) : g));
  const lampen = ger.map((g) => g.name!);
  const leiste: SchaltTeil[] = [{ art: "quelle", name: "B" }, ...(mitSchalter ? [{ art: "schalter" as const, name: "S" }] : []), ...ger.map((g) => ({ art: g.art, name: g.name }))];
  const x0 = mitSchalter ? 4 : 3;
  const teile: SchaltPlatz[] = [P(0, 0, 90), ...(mitSchalter ? [P(1, 0)] : []), ...lampen.map((_, i) => P(x0 + 3 * i, 0, 90))];
  const li = (i: number) => (mitSchalter ? 2 : 1) + i;
  const drahte: SchaltDraht[] = [];
  if (mitSchalter) drahte.push([0, 0, 1, 0]);
  drahte.push(mitSchalter ? [1, 1, li(0), 0] : [0, 0, li(0), 0], [0, 1, li(0), 1]);
  for (let i = 1; i < lampen.length; i++) drahte.push([li(i - 1), 0, li(i), 0], [li(i - 1), 1, li(i), 1]);
  const zu: Record<string, 0 | 1> = mitSchalter ? { S: 1 } : {};
  const szenarien: SchaltSzenario[] = [{ schalter: zu, leuchtet: lampen }, ...(mitSchalter ? [{ schalter: { S: 0 as const }, leuchtet: [] }] : []), ...lampen.map((l) => ({ schalter: zu, weg: [l], leuchtet: lampen.filter((x) => x !== l) }))];
  return {
    gap: "schaltplan", modus: "bauen", aufbau: { breite: x0 + 3 * (lampen.length - 1) + 1, hoehe: 3 }, leiste,
    struktur: paare(lampen).map(([a, b]) => ({ art: "parallel" as const, a, b })), szenarien, loesung: { teile, drahte },
  };
}

/**
 * Schaltplan bauen: Parallelschaltung mit Schaltern in einzelnen Zweigen. Jeder Zweig ist [Verbraucher] oder [Verbraucher, Schalter] (der Schalter liegt
 * unter dem Verbraucher). Verhalten über Szenarien: alle Stellungen der Schalter, dazu je herausgedrehte Lampe bei geschlossenen Schaltern.
 */
export function zweigeBauen(zweige: Bt[][]): SchaltGap {
  const leiste: SchaltTeil[] = [{ art: "quelle", name: "B" }, ...zweige.flat().map((t) => ({ art: t.art, name: t.name }))];
  const teile: SchaltPlatz[] = [P(0, 3, 90)];
  const drahte: SchaltDraht[] = [];
  let oben: [number, number] = [0, 0], unten: [number, number] = [0, 1];
  let i = 1;
  zweige.forEach((z, k) => {
    const x = 3 * (k + 1);
    let o: [number, number], u: [number, number];
    if (z.length === 2) { teile.push(P(x, 0, 90), P(x, 3, 90)); drahte.push([i, 1, i + 1, 0]); o = [i, 0]; u = [i + 1, 1]; i += 2; }
    else { teile.push(P(x, 3, 90)); o = [i, 0]; u = [i, 1]; i += 1; }
    drahte.push([oben[0], oben[1], o[0], o[1]], [unten[0], unten[1], u[0], u[1]]);
    oben = o; unten = u;
  });
  const schalter = zweige.flatMap((z) => z.filter((t) => t.art === "schalter").map((t) => t.name!));
  const lampen = zweige.filter((z) => z[0]!.art === "lampe").map((z) => z[0]!.name!);
  const schalterVon = (z: Bt[]) => (z.length === 2 ? z[1]!.name! : null);
  const an = (stell: Record<string, 0 | 1>, weg?: string) => zweige.filter((z) => z[0]!.name !== weg && (schalterVon(z) === null || stell[schalterVon(z)!] === 1)).map((z) => z[0]!.name!);
  const kombis: Record<string, 0 | 1>[] = schalter.reduce<Record<string, 0 | 1>[]>((acc, name) => acc.flatMap((a) => [{ ...a, [name]: 1 as const }, { ...a, [name]: 0 as const }]), [{}]);
  const zu: Record<string, 0 | 1> = Object.fromEntries(schalter.map((name) => [name, 1 as const]));
  const szenarien: SchaltSzenario[] = [...kombis.map((stell) => ({ schalter: stell, leuchtet: an(stell) })), ...lampen.map((l) => ({ schalter: zu, weg: [l], leuchtet: an(zu, l) }))];
  return { gap: "schaltplan", modus: "bauen", aufbau: { breite: 3 * zweige.length + 1, hoehe: 6 }, leiste, szenarien, loesung: { teile, drahte } };
}

/**
 * Schaltung ergänzen: Aus einer fertigen Bauaufgabe (reiheBauen/parallelBauen) bleibt nur das letzte Teil der Leiste zum Einbauen übrig.
 * Alle anderen Teile stehen fest an ihrem Platz, ebenso die Leitungen zwischen ihnen. Die Leitungen des letzten Teils baut das Kind.
 * Die Nummern der Teile bleiben gleich (fest zuerst, dann die Leiste), Struktur und Szenarien gelten unverändert.
 */
export function ergaenzenGap(voll: SchaltGap): SchaltGap {
  const leiste = voll.leiste!, lsg = voll.loesung!;
  const k = leiste.length - 1;
  const fest: SchaltFest[] = leiste.slice(0, k).map((t, i) => {
    const p = lsg.teile[i]!;
    return { art: t.art, x: p.x, y: p.y, dreh: p.dreh, ...(t.name ? { name: t.name } : {}), ...(t.art === "schalter" ? { zu: false } : {}) } as SchaltFest;
  });
  const beruehrt = (d: SchaltDraht) => d[0] === k || d[2] === k;
  return {
    ...voll, aufbau: { ...voll.aufbau, fest, drahte: lsg.drahte.filter((d) => !beruehrt(d)) }, leiste: [leiste[k]!],
    loesung: { teile: [lsg.teile[k]!], drahte: lsg.drahte.filter(beruehrt) },
  };
}

/** UND-Schaltung (Schalter in Reihe) oder ODER-Schaltung (Schalter parallel) mit zwei Schaltern und einer Lampe zum Bauen */
export function undOderBauen(art: "und" | "oder", s1: string, s2: string, l: string): SchaltGap {
  if (art === "und") return reiheBauen([sch(s1), sch(s2), lam(l)]);
  const kombis: [0 | 1, 0 | 1][] = [[1, 1], [1, 0], [0, 1], [0, 0]];
  return {
    gap: "schaltplan", modus: "bauen", aufbau: { breite: 7, hoehe: 3 }, leiste: [{ art: "quelle", name: "B" }, { art: "schalter", name: s1 }, { art: "schalter", name: s2 }, { art: "lampe", name: l }],
    struktur: [{ art: "parallel", a: s1, b: s2 }],
    szenarien: kombis.map(([a, b]) => ({ schalter: { [s1]: a, [s2]: b }, leuchtet: a || b ? [l] : [] })),
    loesung: { teile: [P(0, 0, 90), P(2, 0), P(2, 1), P(6, 0, 90)], drahte: [[0, 0, 1, 0], [0, 0, 2, 0], [1, 1, 3, 0], [2, 1, 3, 0], [3, 1, 0, 1]] },
  };
}

/** Anzeige einer UND-Schaltung (Schalter in Reihe) oder ODER-Schaltung (Schalter parallel) mit Lampe im Hauptstromkreis */
export const undOderBild = (art: "und" | "oder", s1: string, s2: string, l: string): SchaltAufbau =>
  art === "und" ? reihe([sch(s1), sch(s2), lam(l)]) : parallel([[sch(s2)], [sch(s1)]], lam(l));

/** Zeichen eines einzelnen Bauteils als Kärtchen */
export const zeichenKarte = (art: SchaltFest["art"], zu = false): Content => ({ t: "schaltplan", aufbau: { breite: 3, hoehe: 2, fest: [{ art, x: 0, y: 0, dreh: 0, ...(art === "schalter" ? { zu } : {}) }] } });

export const BUCHSTABEN = ["A", "B", "C", "D", "E"];
