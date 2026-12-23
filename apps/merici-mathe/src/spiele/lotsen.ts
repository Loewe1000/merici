// Lotsen-Spiel (Q Kapitel 7): Eine Drohne fliegt vom Startpunkt S zu einer Landefläche (Ebene) oder einem Landestreifen
// (Gerade) und soll den kürzesten Weg nehmen. Das Kind gibt den Lotfußpunkt ein; die App zeigt die Zusatzlänge gegenüber
// dem kürzesten Weg. Stufe 3: zwei Landeflächen, erst die nähere wählen (Abstand Punkt-Ebene), dann den Fußpunkt.
import type { Rnd } from "./zufallslabor";
import { betrag, ganz, gitterVektoren, kreuz, mal, minus, parallel, plus, skalar, waehle, z, benannt, type V3 } from "./raum";

export type LStufe = 1 | 2 | 3;

export type Ziel =
  /** `mitte`: Mitte des gezeichneten Flächenstücks, bewusst neben dem Fußpunkt (sonst stünde die Lösung im Bild) */
  | { art: "ebene"; name: string; n: V3; d: number; fuss: V3; mitte: V3 }
  | { art: "gerade"; name: string; p: V3; u: V3; fuss: V3 };

export interface LRunde {
  stufe: LStufe;
  start: V3;
  ziele: Ziel[];
  /** Index des Ziels, das am nächsten liegt (Stufe 3: das Kind wählt) */
  naechstes: number;
  wahl: boolean;
  geschichte: string;
}

export const LOTSEN_RUNDEN = 5;
export const LOTSEN_FEHLER = 2;
/** erlaubte Abweichung des eingegebenen Fußpunkts (Meter) */
export const LOT_TOL = 0.05;

/** Akku in Prozent: Ein kürzester Flug kostet 14, Umwege kosten im Verhältnis mehr. Fünf Lieferungen ohne Umweg lassen 30 übrig. */
export const FLUG_GRUND = 14;
export const flugKosten = (weg: number, kuerzester: number) => Math.min(35, Math.round((FLUG_GRUND * weg) / Math.max(kuerzester, 0.1)));
export const LADEN = { akku: 25, preis: 20 };
export const GOLD_PREIS = 40;

export const abstandZiel = (z: Ziel, s: V3): number => (z.art === "ebene" ? Math.abs(skalar(z.n, s) - z.d) / betrag(z.n) : betrag(minus(s, z.fuss)));

const N3: V3[] = [[1, 2, 2], [2, 1, 2], [2, 2, 1], [2, -1, 2], [1, -2, 2], [-2, 1, 2], [2, 2, -1]];
const N7: V3[] = [[2, 3, 6], [3, 2, 6], [6, 2, 3], [2, -3, 6]];

const aus = (v: number) => (v < 0 ? "−" : "") + Math.abs(v);
export const ebeneGleichung = (n: V3, d: number) => {
  const teile = n.map((c, i) => (c === 0 ? "" : `${Math.abs(c) === 1 ? "" : Math.abs(c)}x${["₁", "₂", "₃"][i]}`)).map((t, i) => ({ t, neg: n[i] < 0 }));
  let s = "";
  for (const { t, neg } of teile) {
    if (!t) continue;
    s += s === "" ? (neg ? "−" : "") + t : (neg ? " − " : " + ") + t;
  }
  return `${s} = ${aus(d)}`;
};

function punktIn(rnd: Rnd, m: number): V3 {
  return [ganz(rnd, -m, m), ganz(rnd, -m, m), ganz(rnd, -m, m)];
}

function ebeneZiel(rnd: Rnd, name: string, n: V3, fuss: V3): Ziel {
  // zwei Richtungen in der Ebene (Länge 1); Versatz je 0,8 bis 1,6, so bleibt F im Quadrat mit Halbseite 2,5
  const e1 = kreuz(n, Math.abs(n[0]) < Math.abs(n[1]) ? [1, 0, 0] : [0, 1, 0]);
  const u = mal(1 / betrag(e1), e1);
  const e2 = kreuz(n, u);
  const v = mal(1 / betrag(e2), e2);
  const weg = () => (0.8 + 0.8 * rnd()) * (rnd() < 0.5 ? -1 : 1);
  return { art: "ebene", name, n, d: skalar(n, fuss), fuss, mitte: plus(fuss, plus(mal(weg(), u), mal(weg(), v))) as V3 };
}

function stufe1(rnd: Rnd): LRunde {
  const n = waehle(rnd, N3);
  const fuss = punktIn(rnd, 2);
  const k = waehle(rnd, [1, 2, -1, -2]);
  const start = plus(fuss, mal(k, n)) as V3;
  return {
    stufe: 1,
    start,
    ziele: [ebeneZiel(rnd, "Landefläche", n, fuss)],
    naechstes: 0,
    wahl: false,
    geschichte: `Die Drohne steht bei ${benannt("S", start)}.`,
  };
}

function stufe2(rnd: Rnd): LRunde {
  const us = gitterVektoren(2).filter((u) => ggt3(u) === 1);
  for (let v = 0; v < 500; v++) {
    const u = waehle(rnd, us);
    const fuss = punktIn(rnd, 2);
    const t0 = waehle(rnd, [-2, -1, 1, 2]);
    const p = minus(fuss, mal(t0, u)) as V3;
    // w senkrecht zu u, nicht null, klein
    const ws = gitterVektoren(2).filter((w) => skalar(w, u) === 0 && !parallel(w, u));
    if (ws.length === 0) continue;
    const w = waehle(rnd, ws);
    const start = plus(fuss, w) as V3;
    return {
      stufe: 2,
      start,
      ziele: [{ art: "gerade", name: "Landestreifen", p, u, fuss }],
      naechstes: 0,
      wahl: false,
      geschichte: `Die Drohne steht bei ${benannt("S", start)}.`,
    };
  }
  throw new Error("lotsen stufe 2");
}

const ggt3 = (a: V3): number => {
  const g = (x: number, y: number): number => (y === 0 ? Math.abs(x) : g(y, x % y));
  return g(g(a[0], a[1]), a[2]);
};

function stufe3(rnd: Rnd): LRunde {
  for (let v = 0; v < 1000; v++) {
    const s = punktIn(rnd, 2);
    const nA = waehle(rnd, [...N3, ...N7]);
    const nB = waehle(rnd, [...N3, ...N7]);
    if (parallel(nA, nB)) continue;
    const kA = waehle(rnd, betrag(nA) > 5 ? [1, -1] : [1, 2, -1, -2]);
    const kB = waehle(rnd, betrag(nB) > 5 ? [1, -1] : [1, 2, -1, -2]);
    const dA = Math.abs(kA) * betrag(nA), dB = Math.abs(kB) * betrag(nB);
    if (Math.abs(dA - dB) < 1.5) continue;
    const fA = minus(s, mal(kA, nA)) as V3, fB = minus(s, mal(kB, nB)) as V3;
    const ziele = [ebeneZiel(rnd, "Landefläche A", nA, fA), ebeneZiel(rnd, "Landefläche B", nB, fB)];
    return {
      stufe: 3,
      start: s,
      ziele,
      naechstes: dA < dB ? 0 : 1,
      wahl: true,
      geschichte: `Die Drohne steht bei ${benannt("S", s)}.`,
    };
  }
  throw new Error("lotsen stufe 3");
}

export function lotsenRunde(stufe: LStufe, rnd: Rnd): LRunde {
  return stufe === 1 ? stufe1(rnd) : stufe === 2 ? stufe2(rnd) : stufe3(rnd);
}

/** liegt F auf dem Ziel? (Abstand von F zur Ebene bzw. Geraden höchstens `tol`) */
export function aufZiel(zl: Ziel, f: V3, tol = 1e-6): boolean {
  if (zl.art === "ebene") return Math.abs(skalar(zl.n, f) - zl.d) / betrag(zl.n) <= tol;
  const q = kreuz(minus(f, zl.p) as V3, zl.u);
  return betrag(q) / betrag(zl.u) <= tol;
}

export type LPruefung =
  | { art: "ok"; weg: number; kuerzester: number }
  | { art: "wahl"; text: string }
  | { art: "daneben"; text: string }
  | { art: "laenger"; text: string; zusatz: number };

const meter = (x: number) => z(Math.round(x * 100) / 100);

export function pruefeLot(r: LRunde, f: V3, wahl: number | null): LPruefung {
  if (r.wahl) {
    if (wahl == null) return { art: "wahl", text: "Wähle zuerst die Landefläche, die näher an S liegt." };
    if (wahl !== r.naechstes) {
      return { art: "wahl", text: "Das ist nicht die nähere Fläche." };
    }
  }
  const zl = r.ziele[r.wahl ? (wahl as number) : 0];
  if (!aufZiel(zl, f, LOT_TOL)) {
    if (zl.art === "ebene") {
      const links = skalar(zl.n, f);
      return { art: "daneben", text: `F liegt nicht auf der ${r.wahl ? "näheren " : ""}Landefläche. Setze F in die Gleichung ein: Links kommt ${z(Math.round(links * 100) / 100)} heraus, rechts steht ${z(zl.d)}.` };
    }
    return { art: "daneben", text: "F liegt nicht auf dem Landestreifen g." };
  }
  const weg = betrag(minus(r.start, f));
  const kuerzester = abstandZiel(zl, r.start);
  if (betrag(minus(f, zl.fuss)) <= LOT_TOL) return { art: "ok", weg, kuerzester };
  const zusatz = weg - kuerzester;
  return { art: "laenger", zusatz, text: `Dein Weg ist ${zusatz < 0.005 ? "etwas" : meter(zusatz) + " m"} länger als der kürzeste. Er muss senkrecht auf ${zl.art === "ebene" ? "der Ebene" : "g"} stehen.` };
}

export const meterText = meter;

/** Stufe 3: beide Abstände (auf 0,1 genau) prüfen; Meldung nennt nicht, welche Fläche näher ist */
export function pruefeAbstaende(r: LRunde, a: number, b: number): { ok: true } | { ok: false; text: string } {
  const da = abstandZiel(r.ziele[0], r.start), db = abstandZiel(r.ziele[1], r.start);
  const falsch = [Math.abs(a - da) > 0.1 ? "A" : "", Math.abs(b - db) > 0.1 ? "B" : ""].filter(Boolean);
  if (falsch.length === 0) return { ok: true };
  return { ok: false, text: `Der Abstand zu Fläche ${falsch.join(" und ")} stimmt noch nicht (auf 0,1 genau). Abstand Punkt-Ebene: Betrag von (n · S − d), geteilt durch den Betrag von n.` };
}
