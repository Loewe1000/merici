// Ladung des Elektroskops beim Hallwachs-Versuch: gemeinsam für 3D-Szene und Anzeige. Die Ladung nimmt exponentiell mit der Entladerate ab, gerechnet
// über die Zeit der Uhr (Änderungen an Lampe oder Glasscheibe gelten ab dem Augenblick der Änderung). Neustart oder Umladen lädt neu auf. Ohne Grafik.
import type { Uhr } from "../kern/uhr";
import { entladeRate, type FotoZustand } from "./physik";

const STAND = new WeakMap<Uhr, { kennung: string; t: number; q: number; rate: number }>();

/** Ladung von 1 (voll) bis 0 */
export function elektroskopLadung(uhr: Uhr, z: FotoZustand): number {
  const kennung = `${uhr.epoche}|${z.negativ}|${z.versuch}`;
  let s = STAND.get(uhr);
  if (!s || s.kennung !== kennung || uhr.t < s.t) {
    s = { kennung, t: uhr.t, q: 1, rate: entladeRate(z) };
    STAND.set(uhr, s);
  }
  s.q *= Math.exp(-s.rate * (uhr.t - s.t));
  if (s.q < 0.002) s.q = 0;
  s.t = uhr.t;
  s.rate = entladeRate(z);
  return s.q;
}
