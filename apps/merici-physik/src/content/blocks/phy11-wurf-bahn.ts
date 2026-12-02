// Physik Jahrgang 11, Kapitel 1 „Bewegungen“, Abschnitt 1.6 „Würfe“: Block kin-wurf-bahn (Katalog: catalog-physik11.ts).
// Das Format wurfBahn.ts rechnet die Bahn; dieser Generator wählt nur Szene und Werte. Stufe 1 waagerechter Wurf mit
// Tabelle und drei Punkten, Stufe 2 schräger Wurf mit Bahn aus der Tabelle, Wurfweite und Scheitel, Stufe 3
// Geschwindigkeitsvektoren an drei Punkten. Die Werte bleiben in den Bereichen der Szene (Tisch, Klippe, Rohr, Rampe).
import type { BlockDef, Level, Rng } from "../types";
import { wurfBahn, type WurfSzene } from "../physik/wurfBahn";
import { aus, block, pick, type Gen } from "./phy11-util";

interface Szene extends WurfSzene {
  /** Abwurfhöhen in m */
  h0: readonly number[];
  /** Anfangsgeschwindigkeiten in m/s für Stufe 1 */
  v0: readonly number[];
  /** Anfangsgeschwindigkeiten in m/s für Stufe 2 (schräg) */
  v0schraeg: readonly number[];
  /** Winkel in Grad für Stufe 2 */
  winkel: readonly number[];
  /** Anfangsgeschwindigkeit in m/s für Stufe 3 */
  v0stufe3: readonly number[];
  /** Zeitschritt in s für Stufe 1 und 3 */
  dt: (h0: number) => number;
}

/** exakte Winkel des 3-4-5-Dreiecks: sin = 0,6 und cos = 0,8 (die Anzeige rundet auf 36,87° und 53,13°) */
const WINKEL_36 = (Math.atan2(3, 4) * 180) / Math.PI;
const WINKEL_53 = (Math.atan2(4, 3) * 180) / Math.PI;

const SZENEN: Szene[] = [
  {
    kontext: "Ball vom Tisch",
    h0: [1.0, 1.1, 1.2, 1.3, 1.4, 1.5],
    v0: [2, 3, 4, 5, 6],
    v0schraeg: [5],
    winkel: [WINKEL_36, WINKEL_53],
    v0stufe3: [3, 4, 5],
    dt: () => 0.1,
    waagerecht: (v0, h0) => `Ein Ball rollt mit ${v0} über die Kante eines ${h0} hohen Tisches und fällt hinunter.`,
    schraeg: (v0, h0, w) => `Ein Ball wird mit ${v0} unter ${w} nach oben von einem ${h0} hohen Tisch geworfen.`,
  },
  {
    kontext: "Stein von der Klippe",
    h0: Array.from({ length: 21 }, (_, i) => 20 + 2 * i),
    v0: [5, 6, 8, 10, 12, 15],
    v0schraeg: [15],
    winkel: [WINKEL_36],
    v0stufe3: [6, 8, 10],
    dt: () => 0.2,
    waagerecht: (v0, h0) => `Ein Stein wird mit ${v0} waagerecht von einer ${h0} hohen Klippe geworfen.`,
    schraeg: (v0, h0, w) => `Ein Stein wird mit ${v0} unter ${w} nach oben von einer ${h0} hohen Klippe geworfen.`,
  },
  {
    kontext: "Wasser aus dem Rohr",
    h0: [1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 2.0],
    v0: [3, 4, 5, 6, 7, 8],
    v0schraeg: [5],
    winkel: [WINKEL_36, WINKEL_53],
    v0stufe3: [3, 4, 5],
    dt: (h0) => (h0 > 1.6 ? 0.2 : 0.1),
    waagerecht: (v0, h0) => `Wasser tritt mit ${v0} waagerecht aus einem ${h0} hohen Rohr aus.`,
    schraeg: (v0, h0, w) => `Wasser tritt mit ${v0} unter ${w} nach oben aus einem ${h0} hohen Rohr aus.`,
  },
  {
    kontext: "Ball von der Rampe",
    h0: [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.9, 1.0],
    v0: [4, 5, 6, 8, 10],
    v0schraeg: [5],
    winkel: [WINKEL_36, WINKEL_53],
    v0stufe3: [4, 5, 6],
    dt: () => 0.1,
    waagerecht: (v0, h0) => `Ein Ball verlässt eine ${h0} hohe Rampe mit ${v0} waagerecht.`,
    schraeg: (v0, h0, w) => `Ein Ball verlässt eine ${h0} hohe Rampe mit ${v0} unter ${w} nach oben.`,
  },
];

/** Würfelt Szene und Werte; ungültige Kombinationen (Punkt unter dem Boden, kein Raster) werden neu gewürfelt. */
function erzeuge(level: Level, rng: Rng): Gen {
  for (let versuch = 0; versuch < 60; versuch++) {
    const szene = pick(rng, SZENEN);
    const h0 = pick(rng, szene.h0);
    try {
      if (level === 2) {
        const v0 = pick(rng, szene.v0schraeg);
        const winkel = pick(rng, szene.winkel);
        return aus(wurfBahn({ stufe: 2, v0, h0, g: 10, winkel, szene }, rng), szene.kontext);
      }
      const v0 = level === 3 ? pick(rng, szene.v0stufe3) : pick(rng, szene.v0);
      const dt = szene.dt(h0);
      return aus(wurfBahn({ stufe: level, v0, h0, g: 10, dt, szene }, rng), szene.kontext);
    } catch {
      // nächste Kombination
    }
  }
  throw new Error("kin-wurf-bahn: keine gültige Kombination aus Szene und Werten gefunden");
}

export const kinWurfBahn: BlockDef = block("kin-wurf-bahn", erzeuge, { 2: "wtr", 3: "wtr" });
