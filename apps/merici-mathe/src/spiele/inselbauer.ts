// Inselbauer (Klasse 5, Kapitel 4 „Flächeninhalt und Umfang“): Das Kind setzt Kacheln ins Wasser, bis die Insel die
// bestellte Fläche und Küstenlänge (Umfang) hat. Ersetzt das frühere Flächen-Domino (Block spiel-flaechen-domino, Spiel-Id
// domino-flaeche bleibt). Jede Kachel ist 1 m breit, die Fläche in m², die Küste in m.
//   Stufe 1: rechteckige Insel mit Fläche und Küste.
//   Stufe 2: beliebige zusammenhängende Form um Felsen (feste Kacheln) herum.
//   Stufe 3: kürzeste Küste zur Fläche, größte Fläche zur Küste, große Formen.
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import { ganz, mische, waehle } from "./domino";

export const BREITE = 8;
export const HOEHE = 6;
export const RUNDEN = 4;
export const FEHLER = 3;

export type Art = "rechteck" | "form" | "kurz" | "gross";
export interface Auftrag {
  art: Art;
  /** bestellte Fläche in m² (bei „gross“ die größtmögliche, sie wird nicht genannt) */
  flaeche: number;
  /** bestellte Küste in m (bei „kurz“ die kleinstmögliche, sie wird nicht genannt) */
  kueste: number;
  felsen: number[];
}

export const nachbarn = (i: number): number[] => {
  const x = i % BREITE, y = Math.floor(i / BREITE);
  return [y > 0 ? i - BREITE : -1, x < BREITE - 1 ? i + 1 : -1, y < HOEHE - 1 ? i + BREITE : -1, x > 0 ? i - 1 : -1];
};

export const flaecheVon = (land: ReadonlySet<number>) => land.size;
export const kuesteVon = (land: ReadonlySet<number>) => [...land].reduce((s, i) => s + nachbarn(i).filter((n) => n < 0 || !land.has(n)).length, 0);

export function zusammen(land: ReadonlySet<number>): boolean {
  if (!land.size) return true;
  const [erste] = land, gesehen = new Set([erste]), offen = [erste];
  while (offen.length) for (const n of nachbarn(offen.pop()!)) if (n >= 0 && land.has(n) && !gesehen.has(n)) { gesehen.add(n); offen.push(n); }
  return gesehen.size === land.size;
}

export function istRechteck(land: ReadonlySet<number>): boolean {
  if (!land.size) return false;
  const xs = [...land].map((i) => i % BREITE), ys = [...land].map((i) => Math.floor(i / BREITE));
  return (Math.max(...xs) - Math.min(...xs) + 1) * (Math.max(...ys) - Math.min(...ys) + 1) === land.size;
}

/** kleinste Küste aus `a` Kacheln */
export const kleinsteKueste = (a: number) => 2 * Math.ceil(2 * Math.sqrt(a));
/** größte Fläche mit Küste `u` (gerade): das möglichst quadratische Rechteck */
export const groessteFlaeche = (u: number) => Math.floor(u / 4) * Math.ceil(u / 4);

export interface Urteil { ok: boolean; /** false: nur Hinweis, kostet nichts */ wertet: boolean; text: string }

export function pruefe(a: Auftrag, land: ReadonlySet<number>): Urteil {
  const info = (text: string): Urteil => ({ ok: false, wertet: false, text });
  const falsch = (text: string): Urteil => ({ ok: false, wertet: true, text });
  if (!land.size) return info("Deine Insel ist noch leer. Tippe ins Wasser.");
  if (!zusammen(land)) return info("Das sind mehrere Inseln. Verbinde die Kacheln Seite an Seite.");
  const f = flaecheVon(land), u = kuesteVon(land);
  const kuerzer = "Rücke Kacheln in die Ecken, dann wird die Küste kürzer.";
  const laenger = "Eine Kachel, die nur mit einer Seite anliegt, macht die Küste länger.";
  if (a.art === "gross") {
    if (u > a.kueste) return falsch(`Die Küste ist ${u} m lang, erlaubt sind ${a.kueste} m. ${kuerzer}`);
    if (u < a.kueste || f < a.flaeche) return falsch(`Mit ${a.kueste} m Küste passt noch mehr Land hinein. Du hast ${f} m².`);
    return { ok: true, wertet: true, text: `Mehr geht nicht. ${f} m² bei ${u} m Küste.` };
  }
  if (f !== a.flaeche) return falsch(`Deine Insel hat ${f} m². Bestellt sind ${a.flaeche} m².`);
  if (a.art === "rechteck" && !istRechteck(land)) return falsch("Die Fläche stimmt. Bestellt ist aber ein Rechteck.");
  if (a.art === "kurz") {
    if (u > a.kueste) return falsch(`Es geht noch kürzer als ${u} m. ${kuerzer}`);
    return { ok: true, wertet: true, text: `Kürzer geht es nicht. ${f} m² mit nur ${u} m Küste.` };
  }
  if (u !== a.kueste) return falsch(`Die Küste ist ${u} m lang, bestellt sind ${a.kueste} m. ${u > a.kueste ? kuerzer : laenger}`);
  return { ok: true, wertet: true, text: `Genau bestellt. ${f} m² Land und ${u} m Küste.` };
}

/** zufällige zusammenhängende Form aus `n` Kacheln */
function form(rnd: () => number, n: number): number[] {
  const land = new Set([ganz(rnd, 1, HOEHE - 2) * BREITE + ganz(rnd, 1, BREITE - 2)]);
  while (land.size < n) {
    const rand = [...land].flatMap(nachbarn).filter((i) => i >= 0 && !land.has(i));
    land.add(waehle(rnd, rand));
  }
  return [...land];
}

const abstand = (i: number, j: number) => Math.abs((i % BREITE) - (j % BREITE)) + Math.abs(Math.floor(i / BREITE) - Math.floor(j / BREITE));

function formAuftrag(rnd: () => number, n: number, felsZahl: number): Auftrag {
  for (;;) {
    const f = form(rnd, n), set = new Set(f), u = kuesteVon(set);
    if (u < kleinsteKueste(n) + 2) continue;
    const felsen: number[] = [];
    for (const i of mische(rnd, f)) if (felsen.length < felsZahl && felsen.every((j) => abstand(i, j) >= 3)) felsen.push(i);
    if (felsen.length === felsZahl) return { art: "form", flaeche: n, kueste: u, felsen };
  }
}

const rechteck = (a: number, b: number): Auftrag => ({ art: "rechteck", flaeche: a * b, kueste: 2 * (a + b), felsen: [] });
const kurz = (a: number): Auftrag => ({ art: "kurz", flaeche: a, kueste: kleinsteKueste(a), felsen: [] });
const gross = (u: number): Auftrag => ({ art: "gross", flaeche: groessteFlaeche(u), kueste: u, felsen: [] });

export function erzeugeAuftraege(rnd: () => number, stufe: GegnerStufe): Auftrag[] {
  if (stufe === 1) {
    // die letzten beiden: gleiche Fläche, verschiedene Küste (Fläche und Umfang hängen nicht fest zusammen)
    const [kleinA, kleinB] = mische(rnd, [[2, 3], [2, 4], [3, 3], [2, 5]]);
    // nur Paare, die beide ganz ins Meer (8 × 6) passen: 12 m², 16 m², 24 m²
    const [x, y] = mische(rnd, waehle(rnd, [[[3, 4], [6, 2]], [[4, 4], [8, 2]], [[6, 4], [8, 3]]]));
    return [rechteck(kleinA[0], kleinA[1]), rechteck(kleinB[0], kleinB[1]), rechteck(x[0], x[1]), rechteck(y[0], y[1])];
  }
  if (stufe === 2) return [formAuftrag(rnd, ganz(rnd, 6, 7), 1), formAuftrag(rnd, ganz(rnd, 8, 9), 2), formAuftrag(rnd, ganz(rnd, 9, 10), 2), formAuftrag(rnd, ganz(rnd, 11, 12), 3)];
  return [kurz(waehle(rnd, [7, 10, 11])), gross(waehle(rnd, [14, 16])), kurz(waehle(rnd, [13, 14, 17])), gross(waehle(rnd, [18, 20]))];
}

/** Küstenstücke in Laufreihenfolge (für das Boot), in Kachel-Einheiten [x1, y1, x2, y2] */
export function kuestenweg(land: ReadonlySet<number>): [number, number, number, number][] {
  const stuecke: [number, number, number, number][] = [];
  for (const i of land) {
    const x = i % BREITE, y = Math.floor(i / BREITE), [o, r, u, l] = nachbarn(i).map((n) => n >= 0 && land.has(n));
    // im Uhrzeigersinn um das Land
    if (!o) stuecke.push([x, y, x + 1, y]);
    if (!r) stuecke.push([x + 1, y, x + 1, y + 1]);
    if (!u) stuecke.push([x + 1, y + 1, x, y + 1]);
    if (!l) stuecke.push([x, y + 1, x, y]);
  }
  const weg: typeof stuecke = [];
  const rest = [...stuecke].sort((a, b) => a[1] + a[3] - (b[1] + b[3]) || a[0] + a[2] - (b[0] + b[2]));
  while (rest.length) {
    const letzter = weg[weg.length - 1];
    const k = letzter ? rest.findIndex((s) => s[0] === letzter[2] && s[1] === letzter[3]) : -1;
    weg.push(rest.splice(Math.max(0, k), 1)[0]);
  }
  return weg;
}
