// Teilchenbahn-Integrator (Boris-Verfahren) für geladene Teilchen in elektrischen und magnetischen Feldern, SI-Einheiten.
// Gemeinsam für das Fadenstrahlrohr (S1), den Wien-Filter (S8), die Hall-Sonde (S9) und die Ablenkröhre (S24).
// Das Verfahren dreht die Geschwindigkeit im Magnetfeld exakt im Betrag (Energieerhalt ohne E-Feld und ohne Verlust).
export type V3 = readonly [number, number, number];

export const E_LADUNG = 1.602176634e-19;
export const M_ELEKTRON = 9.1093837015e-31;
export const MU0 = 4e-7 * Math.PI;

export interface FeldWert { E: [number, number, number]; B: [number, number, number] }
export type FeldFn = (x: number, y: number, z: number, out: FeldWert) => void;

export interface BahnSpec {
  /** Ladung in C (Elektron: −E_LADUNG) */
  ladung: number;
  masse: number;
  ort: V3;
  v: V3;
  feld: FeldFn;
  /** Schrittweite in s */
  dt: number;
  maxSchritte: number;
  /** nur jeder k-te Punkt wird gespeichert (Standard 1) */
  jeder?: number;
  /** Geschwindigkeitsverlust je Meter Weg (Stöße mit dem Restgas): v wird mit exp(−verlust·ds) malgenommen */
  verlust?: number;
  /**
   * Hindernis: null = weiter; sonst Grund und Bruchteil t (0 bis 1) der Strecke alt→neu, an dem das Hindernis berührt wird.
   * Wird nach jedem Schritt aufgerufen.
   */
  stopp: (x: number, y: number, z: number, xAlt: number, yAlt: number, zAlt: number) => { grund: string; t: number } | null;
}

export interface Bahn {
  /** x, y, z der gespeicherten Punkte, hintereinander */
  punkte: number[];
  /** Geschwindigkeit an jedem gespeicherten Punkt */
  v: number[];
  /** Weglänge bis zum Ende in m */
  weg: number;
  /** Grund des Endes ("schritte", wenn maxSchritte erreicht ist) */
  ende: string;
  /** Betrag der Geschwindigkeit am Ende */
  vEnde: number;
}

export function integriere(spec: BahnSpec): Bahn {
  const { ladung, masse, dt, feld, stopp } = spec;
  const jeder = spec.jeder ?? 1;
  const qm = ladung / masse;
  let [x, y, z] = spec.ort;
  let [vx, vy, vz] = spec.v;
  const punkte: number[] = [x, y, z];
  const v: number[] = [vx, vy, vz];
  const f: FeldWert = { E: [0, 0, 0], B: [0, 0, 0] };
  let weg = 0;
  let ende = "schritte";
  // Leapfrog: v gilt zur halben Schrittzeit. Anfangsgeschwindigkeit deshalb einen halben Schritt zurücksetzen (Boris rückwärts: halber Anteil E,
  // Drehung um B, halber Anteil E), sonst ist die Bahn um eine halbe Schrittlänge verschoben.
  feld(x, y, z, f);
  {
    const hx = qm * f.E[0] * dt * 0.25, hy = qm * f.E[1] * dt * 0.25, hz = qm * f.E[2] * dt * 0.25;
    vx -= hx; vy -= hy; vz -= hz;
    const tx = -qm * f.B[0] * dt * 0.25, ty = -qm * f.B[1] * dt * 0.25, tz = -qm * f.B[2] * dt * 0.25;
    const s = 2 / (1 + tx * tx + ty * ty + tz * tz);
    const wx = vx + (vy * tz - vz * ty), wy = vy + (vz * tx - vx * tz), wz = vz + (vx * ty - vy * tx);
    vx += s * (wy * tz - wz * ty) - hx; vy += s * (wz * tx - wx * tz) - hy; vz += s * (wx * ty - wy * tx) - hz;
  }
  for (let k = 1; k <= spec.maxSchritte; k++) {
    feld(x, y, z, f);
    // halber Beschleunigungsschritt durch E
    const hx = qm * f.E[0] * dt * 0.5, hy = qm * f.E[1] * dt * 0.5, hz = qm * f.E[2] * dt * 0.5;
    let ux = vx + hx, uy = vy + hy, uz = vz + hz;
    // Drehung um B
    const tx = qm * f.B[0] * dt * 0.5, ty = qm * f.B[1] * dt * 0.5, tz = qm * f.B[2] * dt * 0.5;
    const s = 2 / (1 + tx * tx + ty * ty + tz * tz);
    const wx = ux + (uy * tz - uz * ty), wy = uy + (uz * tx - ux * tz), wz = uz + (ux * ty - uy * tx);
    ux += s * (wy * tz - wz * ty); uy += s * (wz * tx - wx * tz); uz += s * (wx * ty - wy * tx);
    vx = ux + hx; vy = uy + hy; vz = uz + hz;
    if (spec.verlust) {
      const ds = Math.hypot(vx, vy, vz) * dt;
      const q = Math.exp(-spec.verlust * ds);
      vx *= q; vy *= q; vz *= q;
    }
    const xa = x, ya = y, za = z;
    x += vx * dt; y += vy * dt; z += vz * dt;
    const schritt = Math.hypot(x - xa, y - ya, z - za);
    const treffer = stopp(x, y, z, xa, ya, za);
    if (treffer) {
      const t = Math.min(1, Math.max(0, treffer.t));
      x = xa + (x - xa) * t; y = ya + (y - ya) * t; z = za + (z - za) * t;
      weg += schritt * t;
      punkte.push(x, y, z); v.push(vx, vy, vz);
      ende = treffer.grund;
      break;
    }
    weg += schritt;
    if (k % jeder === 0) { punkte.push(x, y, z); v.push(vx, vy, vz); }
  }
  return { punkte, v, weg, ende, vEnde: Math.hypot(vx, vy, vz) };
}

/** Feld einer Kreisschleife (Radius R, Mittelpunkt auf der z-Achse bei z0, Strom i in +φ-Richtung um +z) durch Aufsummieren (Biot-Savart) */
export function schleifenFeld(x: number, y: number, z: number, z0: number, R: number, i: number, out: [number, number, number], teile = 240) {
  let bx = 0, by = 0, bz = 0;
  const dphi = (2 * Math.PI) / teile;
  for (let k = 0; k < teile; k++) {
    const phi = (k + 0.5) * dphi;
    const c = Math.cos(phi), s = Math.sin(phi);
    // Leiterstück dl = R·dphi·(−sin, cos, 0) am Ort (R·cos, R·sin, z0)
    const dlx = -s * R * dphi, dly = c * R * dphi;
    const rx = x - R * c, ry = y - R * s, rz = z - z0;
    const r2 = rx * rx + ry * ry + rz * rz;
    const r3 = r2 * Math.sqrt(r2);
    // dl × r
    bx += (dly * rz) / r3;
    by += (-dlx * rz) / r3;
    bz += (dlx * ry - dly * rx) / r3;
  }
  const k = (MU0 * i) / (4 * Math.PI);
  out[0] += k * bx; out[1] += k * by; out[2] += k * bz;
}
