// Stromkreis-Labor, Rechenkern: Steckbrett mit Batterie, Schalter und vier festen Plätzen. Gerechnet wird mit dem allgemeinen Gleichstrom-Löser
// (content/physik/netz.ts). Alle Ansichten (Wirklichkeit, Elektronengas, Höhe, Schaltplan) zeigen denselben Zustand dieses Netzes, keine rechnet selbst.
//
//   Q ─Sicherung─ P ──Schalter── A ──Platz 1── B ──Platz 3── C
//   │ Batterie                                 │             │
//   │                                       Platz 2       Platz 4
//   M ─────────────────────────────────────────┴─────────────┘
//
// Platz 1 oder 3 mit Draht: Platz 2 und 4 liegen parallel. Platz 2 leer: Platz 1, 3 und 4 liegen in Reihe.
import { loeseNetz, type NetzElement } from "../../content/physik/netz";
import type { SimZustand } from "../kern/typen";

export const LEER = 0, DRAHT = 1, LAMPE = 2, WIDERSTAND = 3;
export type Teil = 0 | 1 | 2 | 3;
export const REAL = 0, GAS = 1, HOEHE = 2;
export type PlatzNr = 1 | 2 | 3 | 4;
export const PLAETZE: readonly PlatzNr[] = [1, 2, 3, 4];
export const TEILNAME = ["leer", "Draht", "Lampe", "Widerstand"] as const;

export const K = {
  /** Spannung der Batterie in V (vier Zellen zu 1,5 V); ideal, also unabhängig vom Strom */
  U: 6,
  /** Lampe 6 V / 0,3 A, im Modell mit festem Widerstand */
  rLampe: 20,
  rWiderstand: 40,
  /** Drähte, Schienen und geschlossener Schalter: praktisch kein Widerstand */
  rDraht: 1e-4,
  /** Die Sicherung im Batteriekasten trennt über diesem Strom (A) */
  iSicherung: 2,
} as const;

export type StromZustand = SimZustand & {
  schalter: boolean; platz1: number; platz2: number; platz3: number; platz4: number;
  /** Ansicht: 0 Wirklichkeit, 1 Elektronengas, 2 Höhe */
  modell: number;
  /** Höhe steht für: 0 elektrischer Druck der Elektronen (Minuspol oben), 1 Potenzial (Pluspol oben) */
  oben: number;
  /** Zahlenwerte an den Bauteilen */
  werte: boolean;
  /** erlaubte Ansichten als Summe aus 1 (Wirklichkeit), 2 (Elektronengas), 4 (Höhe); legt das Level fest */
  modelle: number;
  /** Entwurf der Darstellung: 0 bisheriges Schrägbild, 1 Draufsicht, 2 Röhrenbild, 3 lebender Schaltplan, 4 Stufenbild */
  design: number;
};

export const START: StromZustand = { schalter: false, platz1: DRAHT, platz2: LAMPE, platz3: LEER, platz4: LEER, modell: REAL, oben: 0, werte: true, modelle: 7, design: 2 };

export const teilAuf = (z: StromZustand, p: PlatzNr): Teil => z[`platz${p}`] as Teil;
export const modellErlaubt = (z: Pick<StromZustand, "modelle">, m: number): boolean => ((z.modelle >> m) & 1) === 1;

export function normalisiere(roh: Partial<SimZustand>): StromZustand {
  const ganz = (id: keyof StromZustand & string, max: number): number => {
    const v = roh[id];
    return typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.round(v))) : (START[id] as number);
  };
  const schalter = (id: "schalter" | "werte") => (typeof roh[id] === "boolean" ? (roh[id] as boolean) : START[id]);
  const modelle = ganz("modelle", 7) || 1;
  let modell = ganz("modell", 2);
  if (!modellErlaubt({ modelle }, modell)) modell = [REAL, GAS, HOEHE].find((m) => modellErlaubt({ modelle }, m))!;
  return {
    schalter: schalter("schalter"), platz1: ganz("platz1", 3), platz2: ganz("platz2", 3), platz3: ganz("platz3", 3), platz4: ganz("platz4", 3),
    modell, oben: ganz("oben", 1), werte: schalter("werte"), modelle, design: ganz("design", 4),
  };
}

/** Knoten des Netzes: M (Minuspol, Masse), P (Plusklemme hinter der Sicherung), A, B, C und Q (Pluspol der Batterie) */
export const KNOTEN = { M: 0, P: 1, A: 2, B: 3, C: 4, Q: 5 } as const;
export type Knoten = keyof typeof KNOTEN;
/** Enden jedes Platzes: erst das Ende, das im Kreis näher am Pluspol liegt */
export const ENDEN: Record<PlatzNr, readonly [Knoten, Knoten]> = { 1: ["A", "B"], 2: ["B", "M"], 3: ["B", "C"], 4: ["C", "M"] };

export interface PlatzWerte { teil: Teil; /** Spannung zwischen den Enden in V */ u: number; /** Strom in A, positiv vom ersten zum zweiten Ende (technische Richtung) */ i: number; /** Leistung in W */ p: number }
export interface Ergebnis {
  /** Potenzial je Knoten in V gegen den Minuspol; null: Das Leiterstück ist mit keinem Pol verbunden */
  v: Record<Knoten, number | null>;
  platz: Record<PlatzNr, PlatzWerte>;
  /** Strom durch Batterie und Schalter in A */
  iGesamt: number;
  /** Die Sicherung hat ausgelöst */
  kurzschluss: boolean;
}

const rVon = (t: Teil): number | null => (t === LEER ? null : t === DRAHT ? K.rDraht : t === LAMPE ? K.rLampe : K.rWiderstand);

function rechne(z: StromZustand, sicherung: boolean): Ergebnis {
  const el: NetzElement[] = [{ art: "U", a: KNOTEN.Q, b: KNOTEN.M, u: K.U }];
  if (sicherung) el.push({ art: "R", a: KNOTEN.Q, b: KNOTEN.P, r: K.rDraht });
  if (z.schalter) el.push({ art: "R", a: KNOTEN.P, b: KNOTEN.A, r: K.rDraht });
  const index: Partial<Record<PlatzNr, number>> = {};
  for (const p of PLAETZE) {
    const r = rVon(teilAuf(z, p));
    if (r === null) continue;
    index[p] = el.length;
    el.push({ art: "R", a: KNOTEN[ENDEN[p][0]], b: KNOTEN[ENDEN[p][1]], r });
  }
  const l = loeseNetz(6, el);
  // Welche Leiterstücke hängen an der Batterie? Die übrigen haben kein bestimmtes Potenzial
  const an = new Set<number>([KNOTEN.M]);
  for (let neu = true; neu;) {
    neu = false;
    for (const e of el) if (an.has(e.a) !== an.has(e.b)) { an.add(e.a); an.add(e.b); neu = true; }
  }
  const v = Object.fromEntries((Object.keys(KNOTEN) as Knoten[]).map((k) => [k, an.has(KNOTEN[k]) ? l.v[KNOTEN[k]]! : null])) as Ergebnis["v"];
  const platz = Object.fromEntries(PLAETZE.map((p) => {
    const [a, b] = ENDEN[p];
    const k = index[p];
    const i = k === undefined ? 0 : l.i[k]!;
    const u = v[a] === null || v[b] === null ? 0 : v[a]! - v[b]!;
    return [p, { teil: teilAuf(z, p), u, i: Math.abs(i) < 1e-9 ? 0 : i, p: k === undefined ? 0 : u * i }];
  })) as Ergebnis["platz"];
  const iq = -l.i[0]!;
  return { v, platz, iGesamt: Math.abs(iq) < 1e-9 ? 0 : iq, kurzschluss: !sicherung };
}

let letzte: { k: string; e: Ergebnis } | null = null;
/** Ströme und Potenziale des ganzen Kreises. Alles gilt gleichzeitig: Es gibt keinen Ablauf vom ersten zum letzten Bauteil */
export function loese(z: StromZustand): Ergebnis {
  const k = [z.schalter, z.platz1, z.platz2, z.platz3, z.platz4].join();
  if (letzte?.k === k) return letzte.e;
  let e = rechne(z, true);
  if (Math.abs(e.iGesamt) > K.iSicherung) e = rechne(z, false);
  letzte = { k, e };
  return e;
}

/** Helligkeit einer Lampe von 0 bis 1 (Nennleistung = 1). Unter etwa 2 % glüht der Draht nicht sichtbar */
export function helligkeit(p: number): number {
  const x = p / (K.U * K.U / K.rLampe);
  return x < 0.02 ? 0 : Math.min(1, Math.pow(x, 0.8));
}

export const lampen = (z: StromZustand): PlatzNr[] => PLAETZE.filter((p) => teilAuf(z, p) === LAMPE);

/** Größe, die eine Modellansicht als Druck oder Höhe zeigt, von 0 bis 1. Nicht angeschlossene Leiterstücke haben Normaldruck (0,5) */
export function stufe(v: number | null, oben: number): number {
  if (v === null) return 0.5;
  const x = Math.min(1, Math.max(0, v / K.U));
  return oben === 1 ? x : 1 - x;
}

export function kennzahlen(z: StromZustand): Record<string, number | string | boolean> {
  const e = loese(z);
  const l = lampen(z);
  const an = l.filter((p) => helligkeit(e.platz[p].p) > 0);
  const nahe = (a: number, b: number) => Math.abs(a - b) < 0.01;
  return {
    schalterZu: z.schalter,
    kurzschluss: e.kurzschluss,
    iGesamt: e.iGesamt,
    lampen: l.length,
    leuchtend: an.length,
    /** zwei Lampen, jede mit der vollen Spannung der Batterie */
    zweiVolleLampen: an.filter((p) => nahe(Math.abs(e.platz[p].u), K.U)).length === 2 && l.length === 2,
    /** mindestens eine Lampe mit genau einem Drittel der Batteriespannung */
    lampeMit2V: l.some((p) => nahe(Math.abs(e.platz[p].u), 2)),
  };
}
