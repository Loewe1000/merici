// Schnäppchenjagd (Klasse 7, Kapitel 2 Prozentrechnung; Block und Spiel-ID heißen noch „prozent-bingo“).
// Rein rechnerisch, Oberfläche: ui/Schnaeppchen.tsx. Drei Arten von Einkäufen:
//   vergleich: dieselbe Ware in drei Läden, das billigste Angebot wählen und dann den Preis an der Kasse eintippen
//   check:     Ein Schild behauptet „p % Rabatt“. Stimmt das? Wenn nicht: wie viel Prozent sind es wirklich?
//   vorher:    Der alte Preis ist abgerissen. Aus neuem Preis und Prozentsatz den alten bestimmen (Grundwert).
// Gespielt wird mit Taschengeld: Es reicht für alle Einkäufe, den Wunsch und etwas Spielraum (siehe `kasse`). Wer ein
// teureres Angebot nimmt, zahlt dessen Preis; wer sich verrechnet, zahlt Trinkgeld. Bei einem Einkauf je Spiel gibt
// Händler Kalle selbst einen Tipp, der meistens nicht stimmt.
// Alle Preise sind ganze Euro. Jeder typische Fehler bekommt einen eigenen Denkanstoß ohne die Lösung.
import { ganzZufall, mischen, zahl } from "./ui/runden";

export type Stufe = 1 | 2 | 3;

export type WareId = "fahrrad" | "kopfhoerer" | "skateboard" | "rucksack" | "ball" | "tablet" | "lampe";
export const WAREN: Record<WareId, { name: string; artikel: string; von: number; bis: number }> = {
  fahrrad: { name: "Fahrrad", artikel: "ein", von: 200, bis: 600 },
  kopfhoerer: { name: "Kopfhörer", artikel: "ein", von: 60, bis: 200 },
  skateboard: { name: "Skateboard", artikel: "ein", von: 100, bis: 200 },
  rucksack: { name: "Rucksack", artikel: "ein", von: 100, bis: 160 },
  ball: { name: "Fußball", artikel: "ein", von: 100, bis: 160 },
  tablet: { name: "Tablet", artikel: "ein", von: 200, bis: 500 },
  lampe: { name: "Lampe", artikel: "eine", von: 100, bis: 160 },
};
export const LAEDEN = ["Laden Mia", "Kiosk Ole", "Markthalle", "Eckladen", "Bunt & Co", "Nordkauf", "Basar Ben"];

export interface Angebot {
  laden: string;
  alt: number;
  art: "prozent" | "euro" | "doppelt";
  p: number;
  /** zweiter Rabatt (nur „doppelt“), gilt auf den schon gesenkten Preis */
  p2: number;
  euro: number;
  preis: number;
}

export type Runde =
  | { art: "vergleich"; ware: WareId; angebote: Angebot[]; bester: number; tipp?: number }
  | { art: "check"; ware: WareId; alt: number; neu: number; behauptet: number; wahr: number; doppel?: [number, number] }
  | { art: "vorher"; ware: WareId; p: number; neu: number; alt: number; hoch: boolean };

export const euro = (x: number) => `${zahl(x)} €`;

/** Aufschrift auf dem Rabattschild */
export function schildText(a: Angebot): string {
  return a.art === "euro" ? `${euro(a.euro)} Rabatt` : a.art === "doppelt" ? `${a.p} % und noch ${a.p2} %` : `${a.p} % Rabatt`;
}

/** die Zahl, mit der das Schild wirbt (zum Vergleichen) */
export const werbezahl = (a: Angebot) => (a.art === "euro" ? a.euro : a.p + a.p2);

const wahl = <T,>(rnd: () => number, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
const preisAus = (rnd: () => number, w: WareId, schritt = 20) => {
  const { von, bis } = WAREN[w];
  return ganzZufall(rnd, Math.ceil(von / schritt), Math.floor(bis / schritt)) * schritt;
};
const ganz = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;

function angebot(rnd: () => number, laden: string, basis: number, art: Angebot["art"]): Angebot | null {
  // eng um den Grundpreis: dieselbe Ware kostet in keinem Laden viel mehr als in einem anderen
  const alt = basis + wahl(rnd, [-20, -10, 0, 10, 20]);
  if (alt < 20) return null;
  if (art === "euro") {
    const e = wahl(rnd, [5, 10, 15, 20, 30, 40, 50]);
    if (e >= alt * 0.6) return null;
    return { laden, alt, art, p: 0, p2: 0, euro: e, preis: alt - e };
  }
  if (art === "doppelt") {
    const p = wahl(rnd, [10, 20, 25, 30]), p2 = wahl(rnd, [10, 20]);
    const preis = (alt * (100 - p) * (100 - p2)) / 10000;
    return ganz(preis) ? { laden, alt, art, p, p2, euro: 0, preis: Math.round(preis) } : null;
  }
  const p = wahl(rnd, [5, 10, 15, 20, 25, 30, 40, 50]);
  const preis = (alt * (100 - p)) / 100;
  return ganz(preis) ? { laden, alt, art, p, p2: 0, euro: 0, preis: Math.round(preis) } : null;
}

interface Fallen {
  /** der Laden mit dem niedrigsten alten Preis gewinnt NICHT */
  preis: boolean;
  /** das Schild mit der größten Zahl gewinnt NICHT */
  schild: boolean;
}

function vergleich(stufe: Stufe, ware: WareId, rnd: () => number, falle: Fallen): Runde | null {
  const arten: Angebot["art"][] = stufe === 1 ? ["prozent", "prozent", "prozent"] : stufe === 2 ? ["prozent", "prozent", "euro"] : ["doppelt", "prozent", wahl(rnd, ["euro", "doppelt"] as const)];
  const basis = Math.max(100, preisAus(rnd, ware));
  const namen = mischen(rnd, LAEDEN);
  const angebote: Angebot[] = [];
  for (const [i, art] of mischen(rnd, arten).entries()) {
    const a = angebot(rnd, namen[i], basis, art);
    if (!a) return null;
    angebote.push(a);
  }
  const alte = angebote.map((a) => a.alt);
  if (Math.max(...alte) > Math.min(...alte) * 1.35) return null;
  const preise = angebote.map((a) => a.preis);
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (Math.abs(preise[i] - preise[j]) < 2) return null;
  const bester = preise.indexOf(Math.min(...preise));
  // Fallen in den meisten Runden, aber nicht immer: sonst wäre „nie das kleinste Preisschild“ selbst ein Trick
  if ((angebote[bester].alt > Math.min(...alte)) !== falle.preis) return null;
  if ((werbezahl(angebote[bester]) < Math.max(...angebote.map(werbezahl))) !== falle.schild) return null;
  return { art: "vergleich", ware, angebote, bester };
}

function check(stufe: Stufe, ware: WareId, rnd: () => number, stimmt: boolean): Runde | null {
  if (stufe === 3) {
    // Doppelrabatt, mal richtig zusammengerechnet, mal nicht (meist einfach addiert)
    const alt = wahl(rnd, [100, 200, 300, 400]), p = wahl(rnd, [10, 20, 30, 40, 50]), p2 = wahl(rnd, [10, 20]);
    const neu = (alt * (100 - p) * (100 - p2)) / 10000;
    const wahr = Math.round(100 - (neu / alt) * 100);
    if (!ganz(neu) || !ganz(100 - (neu / alt) * 100)) return null;
    const behauptet = stimmt ? wahr : rnd() < 0.7 ? p + p2 : wahr + wahl(rnd, [2, 4]);
    return { art: "check", ware, alt, neu, behauptet, wahr, doppel: [p, p2] };
  }
  const alt = preisAus(rnd, ware);
  const wahr = wahl(rnd, [5, 10, 15, 20, 25, 30, 40, 50]);
  const d = (alt * wahr) / 100;
  if (!ganz(d)) return null;
  const neu = alt - d;
  if (stimmt) return { art: "check", ware, alt, neu, behauptet: wahr, wahr };
  // Lockschilder: Euro als Prozent, am neuen Preis gemessen oder einfach aufgerundet
  const luegen = [d, (d / neu) * 100, wahr + 5, wahr + 10].filter((x) => ganz(x) && x > wahr && x <= 65);
  if (!luegen.length) return null;
  return { art: "check", ware, alt, neu, behauptet: Math.round(wahl(rnd, luegen)), wahr };
}

function vorher(ware: WareId, rnd: () => number, hoch: boolean): Runde | null {
  const alt = preisAus(rnd, ware);
  const p = wahl(rnd, [10, 20, 25, 30, 40, 50]);
  const neu = (alt * (100 + (hoch ? p : -p))) / 100;
  return ganz(neu) ? { art: "vorher", ware, p, neu, alt, hoch } : null;
}

export const PLAN: Record<Stufe, ("vergleich" | "check" | "vorher" | "teurer")[]> = {
  1: ["vergleich", "check", "vergleich", "vergleich"],
  2: ["vergleich", "check", "vorher", "vergleich", "check"],
  3: ["vergleich", "vorher", "check", "vergleich", "teurer"],
};

/** bei diesem Einkauf empfiehlt Kalle selbst ein Angebot */
export const TIPP_RUNDE: Record<Stufe, number> = { 1: 2, 2: 3, 3: 3 };

export function einkaeufe(stufe: Stufe, rnd: () => number): Runde[] {
  const waren = mischen(rnd, Object.keys(WAREN) as WareId[]);
  return PLAN[stufe].map((art, i) => {
    const ware = waren[i % waren.length];
    // jedes Schild für sich gewürfelt: aus der Reihenfolge lässt sich nichts schließen
    const stimmt = rnd() < 0.45;
    const falle = { preis: rnd() < 0.75, schild: rnd() < 0.8 };
    // beide Fallen zugleich sind selten, deshalb viele Versuche
    for (let k = 0; k < 60000; k++) {
      if (k === 40000) falle.schild = !falle.schild;
      const r = art === "vergleich" ? vergleich(stufe, ware, rnd, falle) : art === "check" ? check(stufe, ware, rnd, stimmt) : vorher(ware, rnd, art === "teurer");
      if (!r) continue;
      if (r.art === "vergleich" && i === TIPP_RUNDE[stufe]) {
        // meist liegt Kalle daneben, aber nicht immer
        r.tipp = rnd() < 0.25 ? r.bester : wahl(rnd, [0, 1, 2].filter((j) => j !== r.bester));
      }
      return r;
    }
    throw new Error(`Schnäppchenjagd: keine Runde für ${art} ${ware}`);
  });
}

/** die gesuchte Eingabe an der Kasse; beim Vergleichen der Preis des genommenen Angebots */
export function loesung(r: Runde, genommen = r.art === "vergleich" ? r.bester : 0): number {
  return r.art === "vergleich" ? r.angebote[genommen].preis : r.art === "check" ? r.wahr : r.alt;
}

/** so viel Geld kostet der Einkauf, wenn man das Angebot `genommen` hat */
export const kosten = (r: Runde, genommen = r.art === "vergleich" ? r.bester : 0): number =>
  r.art === "vergleich" ? r.angebote[genommen].preis : r.neu;

export const WUENSCHE = [{ name: "Drachen", preis: 40 }, { name: "Zelt", preis: 90 }, { name: "Gitarre", preis: 150 }];
/** Belohnung, wenn man Kalle beim Schwindeln oder mit einem schlechten Tipp erwischt */
export const LOHN = 10;

export interface Kasse {
  /** Taschengeld zu Beginn: alle Einkäufe zum besten Preis, der Wunsch und der Spielraum */
  start: number;
  /** Geld, das man sich an Fehlern leisten kann */
  spielraum: number;
  /** Trinkgeld, das Kalle bei einem Rechenfehler nimmt: fünf gehen gut, wenn man sonst nichts verschenkt */
  trinkgeld: number;
}

export function kasse(liste: readonly Runde[], wunsch: number): Kasse {
  // ein einzelner Fehlkauf soll nie allein das Spiel beenden
  const teuerster = Math.max(0, ...liste.map((r) => (r.art === "vergleich" ? Math.max(...r.angebote.map((a) => a.preis)) - kosten(r) : 0)));
  const spielraum = Math.max(80, Math.ceil((teuerster + 40) / 10) * 10);
  return { start: wunsch + liste.reduce((s, r) => s + kosten(r), 0) + spielraum, spielraum, trinkgeld: Math.floor(spielraum / 25) * 5 };
}

/** Denkanstoß zu einer falschen Eingabe (nennt nie die Lösung) */
export function denkanstoss(r: Runde, x: number, genommen = r.art === "vergleich" ? r.bester : 0): string {
  const gleich = (y: number) => Math.abs(x - y) < 1e-9;
  if (r.art === "vergleich") {
    const a = r.angebote[genommen];
    if (a.art === "euro") return gleich(a.alt + a.euro) ? "Mit Rabatt wird es billiger, nicht teurer." : `Zieh den Rabatt von ${euro(a.alt)} ab.`;
    const d = (a.alt * a.p) / 100;
    if (a.art === "doppelt") {
      if (gleich((a.alt * (100 - a.p - a.p2)) / 100)) return "Die zwei Rabatte darf man nicht zusammenzählen. Der zweite gilt für den schon gesenkten Preis.";
      if (gleich(a.alt - d)) return `Das ist der Preis nach dem ersten Rabatt. Jetzt kommen noch ${a.p2} % davon weg.`;
      return `Rechne in zwei Schritten: erst ${a.p} % von ${euro(a.alt)} weg, dann ${a.p2} % vom neuen Preis.`;
    }
    if (gleich(d)) return "Das ist nur der Rabatt. Gefragt ist, was du bezahlst.";
    if (gleich(a.alt - a.p)) return "Du hast die Prozentzahl als Euro abgezogen. Prozente sind Teile von 100.";
    if (gleich(a.alt + d)) return "Mit Rabatt wird es billiger, nicht teurer.";
    return `Nimm eine Stütze: 10 % von ${euro(a.alt)} sind ${euro(a.alt / 10)}.`;
  }
  if (r.art === "check") {
    const d = r.alt - r.neu;
    if (gleich(d)) return "Das ist die Ersparnis in Euro. Gesucht ist ihr Anteil am alten Preis.";
    if (gleich(100 - r.wahr)) return "Das ist der Teil, den man noch bezahlt. Gefragt ist der Rabatt.";
    if (gleich(Math.round((d / r.neu) * 100))) return "Du hast durch den neuen Preis geteilt. Der Rabatt bezieht sich auf den alten.";
    return `Wie viel Euro sparst du? Vergleiche das mit 1 % von ${euro(r.alt)}, also ${zahl(r.alt / 100)} €.`;
  }
  const falsch = (r.neu * (100 + (r.hoch ? -r.p : r.p))) / 100;
  if (gleich(falsch)) return `Die ${r.p} % gehören zum alten Preis, nicht zu ${euro(r.neu)}.`;
  if (gleich(r.neu + (r.hoch ? -r.p : r.p))) return "Du hast die Prozentzahl als Euro gerechnet. Prozente sind Teile von 100.";
  if (r.hoch ? x >= r.neu : x <= r.neu) return r.hoch ? `Vorher war es billiger als ${euro(r.neu)}.` : `Vorher war es teurer als ${euro(r.neu)}.`;
  const anteil = r.hoch ? 100 + r.p : 100 - r.p;
  return `${euro(r.neu)} sind ${anteil} % vom alten Preis. Rechne über 1 % auf 100 %.`;
}

/** Begründung nach der richtigen Antwort */
export function erklaerung(r: Runde, genommen = r.art === "vergleich" ? r.bester : 0): string {
  if (r.art === "vergleich") {
    const a = r.angebote[genommen];
    if (a.art === "euro") return `${euro(a.alt)} minus ${euro(a.euro)} sind ${euro(a.preis)}.`;
    if (a.art === "doppelt") {
      const z = (a.alt * (100 - a.p)) / 100;
      return `Erst ${a.p} % weg: ${euro(z)}. Dann ${a.p2} % davon weg: ${euro(a.preis)}.`;
    }
    return `${a.p} % von ${euro(a.alt)} sind ${euro(a.alt - a.preis)}. Du zahlst ${euro(a.preis)}.`;
  }
  if (r.art === "check") return `Du sparst ${euro(r.alt - r.neu)}. Das sind ${r.wahr} % von ${euro(r.alt)}.`;
  const anteil = r.hoch ? 100 + r.p : 100 - r.p;
  return `${euro(r.neu)} sind ${anteil} %. 1 % sind ${zahl(r.alt / 100)} €, 100 % also ${euro(r.alt)}.`;
}
