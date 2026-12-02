// Physik-Kern des Fadenstrahlrohrs (S1), ohne Grafik. Alles in SI (m, V, A, T), Winkel in Grad.
//
// Aufbau (Koordinaten): Mittelpunkt des Glaskolbens im Ursprung, Magnetfeld der Helmholtzspulen in Richtung +z (Spulenachse).
// Die Elektronenkanone sitzt unten, ihr Ausgang A = (0, −5 cm, 0). Die Elektronen verlassen die Kanone mit v = √(2·e·U_B/m) in Richtung
// (sin α, 0, cos α); α ist der Winkel zwischen v und B. Bei α = 90° und B in +z läuft der Strahl nach oben auf einem Kreis.
//   Kraft:   F = −e · v × B  (Lorentzkraft, Elektronen)      Energie:  e · U_B = ½ · m · v²
//   Radius:  r = m · v · sin α / (e · B) = √(2 · U_B · m / e) · sin α / B       Steigung der Schraube: 2π · r / tan α
//   Feld:    B = (4/5)^(3/2) · μ0 · n · I / R  in der Mitte zwischen den Spulen (Helmholtz-Anordnung: Abstand der Spulen gleich ihrem Radius)
// Der Strahl endet am Glas (Kolben), an der Kanone (kommt der Kreis zurück) oder nach zu langem Weg (Restgas bremst ihn).
import { E_LADUNG, M_ELEKTRON, MU0, integriere, schleifenFeld, type Bahn, type FeldFn, type V3 } from "../kern/teilchen";

export const K = {
  e: E_LADUNG,
  m: M_ELEKTRON,
  mu0: MU0,
  /** Helmholtzspulen: Windungen je Spule und Radius (gleich dem Abstand der Spulen) in m */
  spule: { n: 130, R: 0.15 },
  /** Innenradius des Glaskolbens */
  kolbenR: 0.078,
  /** Ausgang der Elektronenkanone */
  austritt: [0, -0.05, 0] as V3,
  /** Gehäuse der Kanone: Radius und Länge hinter dem Ausgang (Hüllzylinder) */
  kanone: { rho: 0.01, laenge: 0.035 },
  /** Umriss der Kanone wie in der 3D-Szene (ui/kanone.ts): bis zur Tiefe `bis` hinter dem Ausgang der Radius `r`. Anode, Wehnelt-Becher, Kathodenhülse */
  kanonenUmriss: [{ bis: 0.0055, r: 0.0095 }, { bis: 0.0155, r: 0.0065 }, { bis: 0.0185, r: 0.003 }] as { bis: number; r: number }[],
  /** Leuchtmarken: Durchmesser des Kreises, den der Strahl dort berührt */
  marken: [0.04, 0.06, 0.08, 0.1],
  uMax: 300,
  iMax: 3,
  /** ab dieser Anodenspannung leuchtet das Restgas sichtbar */
  uSichtbar: 30,
  /** Erdmagnetfeld (Anteil längs der Spulenachse) */
  erdfeld: 19e-6,
  /** Geschwindigkeitsverlust je Meter Weg bei zugeschaltetem Restgas (bewusst überhöht, damit die Spirale zu sehen ist) */
  verlust: 2.5,
  /** Trifft der Strahl die Marke innerhalb dieser Toleranz des Durchmessers, zählt es als „auf der Marke“ */
  markeTol: 0.0015,
  /** Skala (Lineal) hinter dem Strahl: Null an der Kanone, Länge in m nach oben; Teilung 1 mm. Die Ableselupe zeigt bis `lupeBis` cm. */
  skala: { laenge: 0.128, lupeBis: 13 },
  /** Toleranz, mit der ein abgelesener Radius gilt (in m): mit Hilfslinie 1,0 mm, ohne 0,75 mm. Der Durchmesser wird an der mm-Teilung auf etwa 1 mm genau abgelesen, r = d : 2. */
  ableseTol: { hilfe: 0.001, ohne: 0.00075 },
};

export type FadenZustand = {
  /** Heizung der Glühkathode an */
  heizung: boolean;
  /** Anodenspannung in V */
  U: number;
  /** Spulenstrom in A */
  I: number;
  /** Polwender: Stromrichtung in den Spulen umgekehrt */
  umgepolt: boolean;
  /** Winkel zwischen v und B in Grad (90 = Kreis, 0 = Gerade) */
  winkel: number;
  /** Fehlerquellen */
  erdfeld: boolean;
  restgas: boolean;
  ablesefehler: boolean;
  /** Messen: 0 = „Messwert übernehmen“ trägt r selbst ein, 1 = r an der Skala ablesen (mit Hilfslinie in der Lupe), 2 = ablesen ohne Hilfslinie (das Level legt es fest, Standard 0) */
  ablesen: number;
};

export const START: FadenZustand = { heizung: true, U: 150, I: 1, umgepolt: false, winkel: 90, erdfeld: false, restgas: false, ablesefehler: false, ablesen: 0 };

const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const raster = (v: number, schritt: number) => Math.round(v / schritt) * schritt;

/** Eingabe auf gültige Werte bringen: fehlende Größen aus START, Bereiche, Rastung (U auf 1 V, I auf 0,01 A, Winkel auf 1°) */
export function normalisiere(z: Partial<Record<string, number | boolean>>): FadenZustand {
  const zahl = (k: keyof FadenZustand, lo: number, hi: number, schritt: number) => {
    const v = z[k];
    return Number(raster(grenze(typeof v === "number" && Number.isFinite(v) ? v : (START[k] as number), lo, hi), schritt).toFixed(6));
  };
  const schalter = (k: keyof FadenZustand) => (typeof z[k] === "boolean" ? (z[k] as boolean) : (START[k] as boolean));
  return {
    heizung: schalter("heizung"), U: zahl("U", 0, K.uMax, 1), I: zahl("I", 0, K.iMax, 0.01), umgepolt: schalter("umgepolt"),
    winkel: zahl("winkel", 0, 90, 1), erdfeld: schalter("erdfeld"), restgas: schalter("restgas"), ablesefehler: schalter("ablesefehler"),
    ablesen: zahl("ablesen", 0, 2, 1),
  };
}

// ---------------------------------------------------------------------------
// Formeln

/** Feld in der Mitte der Helmholtzspulen bei Strom I (Betrag, T): B = (4/5)^(3/2) · μ0 · n · I / R */
export const helmholtzB = (I: number, spule = K.spule) => Math.pow(0.8, 1.5) * K.mu0 * spule.n * I / spule.R;
/** Geschwindigkeit nach Durchlaufen der Spannung U: ½·m·v² = e·U */
export const geschwindigkeit = (U: number) => Math.sqrt((2 * K.e * U) / K.m);
/** Radius der Kreisbahn (Projektion der Bahn auf die Ebene senkrecht zu B) */
export const radiusTheorie = (U: number, B: number, winkel = 90) => (B === 0 ? Infinity : (Math.sqrt((2 * U * K.m) / K.e) * Math.sin((winkel * Math.PI) / 180)) / Math.abs(B));
/** Spannung, bei der der Strahl bei Strom I den Radius r hat (Umkehrung): U = e · B² · r² / (2·m) */
export const spannungFuerRadius = (r: number, I: number) => (K.e * helmholtzB(I) ** 2 * r * r) / (2 * K.m);
/** Strom, bei dem der Strahl bei Spannung U den Radius r hat */
export const stromFuerRadius = (r: number, U: number) => (Math.sqrt((2 * U * K.m) / K.e) / r) * K.spule.R / (Math.pow(0.8, 1.5) * K.mu0 * K.spule.n);

/** Feld längs der Spulenachse in der Bahnebene (mit Vorzeichen, +z): Spulenfeld in Richtung des Stroms, plus Erdfeld */
export function feldB(z: FadenZustand): number {
  return (z.umgepolt ? -1 : 1) * helmholtzB(z.I) + (z.erdfeld ? K.erdfeld : 0);
}

// ---------------------------------------------------------------------------
// Bahn

export type BahnTyp = "keinStrahl" | "gerade" | "kreis" | "schraube" | "spirale";
export type BahnEnde = "keins" | "glas" | "kanone" | "ausgelaufen";

export interface BahnErgebnis {
  /** Elektronen treten aus (Heizung an, U > 0) */
  elektronen: boolean;
  /** Strahl leuchtet sichtbar */
  sichtbar: boolean;
  typ: BahnTyp;
  ende: BahnEnde;
  /** Feld längs z in T (mit Vorzeichen) */
  B: number;
  /** Geschwindigkeit am Ausgang in m/s */
  v: number;
  /** Radius der Kreisprojektion in m (null: Gerade) */
  r: number | null;
  /** x, y, z der Bahnpunkte in m */
  punkte: number[];
  /** Geschwindigkeit an den Punkten */
  richtungen: number[];
  weg: number;
  /** durchlaufener Winkel um die Feldachse in Grad */
  bogen: number;
  /** Kreis schließt sich (kommt zur Kanone zurück, ohne vorher Glas zu treffen) */
  geschlossen: boolean;
  /** Auftreffpunkt am Glas bzw. an der Kanone */
  trifft: V3 | null;
  /** Index der Marke, die der Strahl berührt (0 bis 3), sonst null */
  marke: number | null;
  /** Mittelpunkt der Kreisprojektion (Schema) */
  mitte: V3 | null;
}

const rad = (g: number) => (g * Math.PI) / 180;

function leer(typ: BahnTyp, B: number, v: number): BahnErgebnis {
  return { elektronen: false, sichtbar: false, typ, ende: "keins", B, v, r: null, punkte: [], richtungen: [], weg: 0, bogen: 0, geschlossen: false, trifft: null, marke: null, mitte: null };
}

/** Bahn des Strahls für einen Zustand */
export function bahn(z: FadenZustand): BahnErgebnis {
  const B = feldB(z);
  const U = z.U;
  const elektronen = z.heizung && U > 0;
  if (!elektronen) return { ...leer("keinStrahl", B, 0) };
  const v0 = geschwindigkeit(U);
  const sichtbar = U >= K.uSichtbar;
  const sa = Math.sin(rad(z.winkel)), ca = Math.cos(rad(z.winkel));
  const [gx, gy, gz] = K.austritt;
  const { rho, laenge } = K.kanone;
  const R2 = K.kolbenR * K.kolbenR;

  const feld: FeldFn = (_x, _y, _z, out) => { out.B[0] = 0; out.B[1] = 0; out.B[2] = B; };
  // Schrittweite: höchstens 0,5 mm Weg und höchstens 1/150 der Umlaufzeit
  const omega = (K.e * Math.abs(B)) / K.m;
  const dt = Math.min(0.0005 / v0, omega > 0 ? (2 * Math.PI) / omega / 150 : Infinity);
  const jeder = Math.max(1, Math.round(0.0015 / (v0 * dt)));

  const b: Bahn = integriere({
    ladung: -K.e, masse: K.m, ort: K.austritt, v: [v0 * sa, 0, v0 * ca], feld, dt, maxSchritte: z.restgas ? 3150 : 7000, jeder,
    verlust: z.restgas ? K.verlust : 0,
    stopp: (x, y, zz, xa, ya, za) => {
      // Glas: Schnitt der Strecke alt→neu mit der Kugel um den Ursprung
      if (x * x + y * y + zz * zz > R2) {
        const dx = x - xa, dy = y - ya, dz = zz - za;
        const a = dx * dx + dy * dy + dz * dz, bq = xa * dx + ya * dy + za * dz, c = xa * xa + ya * ya + za * za - R2;
        const disc = bq * bq - a * c;
        const t = a > 0 && disc >= 0 ? (-bq + Math.sqrt(disc)) / a : 1;
        return { grund: "glas", t };
      }
      // Kanone: Zylinder um die Achse −v hinter dem Ausgang (nicht im ersten Millimeter)
      const px = x - gx, py = y - gy, pz = zz - gz;
      const hinter = -(px * sa + pz * ca);
      // Der zurückkehrende Strahl trifft die Kanone dort, wo sie wirklich ist (Umriss wie in der Szene), sonst endete er sichtbar in der Luft über ihr
      if (hinter > 0.0005 && hinter < laenge) {
        const rx = px + hinter * sa, ry = py, rz = pz + hinter * ca;
        const d2 = rx * rx + ry * ry + rz * rz;
        if (d2 < rho * rho) {
          const teil = K.kanonenUmriss.find((u) => hinter < u.bis);
          if (teil && d2 < teil.r * teil.r) return { grund: "kanone", t: 1 };
        }
      }
      return null;
    },
  });

  const n = b.punkte.length / 3;
  const ende: BahnEnde = b.ende === "glas" ? "glas" : b.ende === "kanone" ? "kanone" : "ausgelaufen";
  const gerade = Math.abs(B) < 1e-9 || sa < 1e-3;
  const r = gerade ? null : (K.m * v0 * sa) / (K.e * Math.abs(B));
  const typ: BahnTyp = gerade ? "gerade" : z.restgas ? "spirale" : Math.abs(z.winkel - 90) <= 0.5 ? "kreis" : "schraube";

  // durchlaufener Winkel um die Achse aus Weg und Radius (mit Restgas schrumpft der Kreis: dann nicht angegeben)
  const bogen = r !== null && r > 0 && !z.restgas ? ((b.weg * sa) / r) * (180 / Math.PI) : 0;
  // Geschlossen erst ab 300°: Kleinere Kreise (Durchmesser unter etwa 2,4 cm, kaum größer als die Kanone) laufen vorher hinten in Wehnelt oder Anode
  const geschlossen = typ === "kreis" && ende === "kanone" && bogen >= 300;

  const endpunkt: V3 = [b.punkte[(n - 1) * 3]!, b.punkte[(n - 1) * 3 + 1]!, b.punkte[(n - 1) * 3 + 2]!];
  // Mittelpunkt der Kreisprojektion: vom Ausgang um r in Richtung der Kraft F = −e·v×B  (v = (sa, 0, ca), B = (0, 0, B))
  // v × B = (0·B − ca·0, ca·0 − sa·B, 0) = (0, −sa·B, 0) → F ∝ +sa·B in y: bei B > 0 nach oben
  const mitte: V3 | null = r === null ? null : [gx, gy + (B > 0 ? 1 : -1) * r, gz];

  // Marke: Strahl berührt sie, wenn der Durchmesser 2r auf einen Markenwert fällt (Kreis über der Kanone, nach oben)
  let marke: number | null = null;
  if (typ === "kreis" && r !== null && B > 0 && (geschlossen || ende === "kanone")) {
    K.marken.forEach((d, i) => { if (Math.abs(2 * r - d) <= K.markeTol && marke === null) marke = i; });
  }
  return {
    elektronen, sichtbar, typ, ende, B, v: v0, r, punkte: b.punkte, richtungen: b.v, weg: b.weg, bogen, geschlossen,
    trifft: ende === "glas" || ende === "kanone" ? endpunkt : null, marke, mitte,
  };
}

// ---------------------------------------------------------------------------
// Ablesen

/** Zufall zwischen −1 und 1, bestimmt durch den Zustand (gleiche Einstellung = gleicher Fehler) */
function streuung(z: FadenZustand): number {
  let h = Math.imul(Math.round(z.U * 10) + 1, 2654435761) ^ Math.imul(Math.round(z.I * 1000) + 7, 40503);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  h ^= h >>> 16;
  return ((h >>> 0) / 4294967295) * 2 - 1;
}

/**
 * Radius, den ein Kind an den Marken und mit dem Lineal abliest, in m: auf den Millimeter gerundet; mit Ablesefehler ±1 mm daneben.
 * null, wenn kein geschlossener Kreis zu sehen ist (nach oben gekrümmt, Strahl sichtbar, Kreis schließt sich).
 */
export function radiusAblesen(z: FadenZustand, b: BahnErgebnis = bahn(z)): number | null {
  if (!b.sichtbar || b.typ !== "kreis" || !b.geschlossen || b.r === null || b.B <= 0) return null;
  const roh = b.r + (z.ablesefehler ? 0.001 * streuung(z) : 0);
  return Math.round(roh * 1000) / 1000;
}

/**
 * Radius, wie er wirklich ist (ohne Rundung und ohne Ablesefehler): Sollwert für die Ablesung an der Skala. Gleiche Bedingungen wie `radiusAblesen`:
 * null, wenn kein geschlossener Kreis nach oben zu sehen ist.
 */
export function radiusExakt(z: FadenZustand, b: BahnErgebnis = bahn(z)): number | null {
  return radiusAblesen({ ...z, ablesefehler: false }, b) === null ? null : b.r;
}

/** Toleranz einer Ablesung von r in m (Ablesen mit Hilfslinie ist großzügiger) */
export const ableseToleranz = (z: FadenZustand): number => (z.ablesen === 1 ? K.ableseTol.hilfe : K.ableseTol.ohne);

// ---------------------------------------------------------------------------
// Feldlinien (nur zum Zeichnen im Schema)

/** Feld beider Spulen (jeweils n Windungen, Strom I) am Punkt, Biot-Savart; Richtung +z bei I > 0 */
export function spulenFeld(x: number, y: number, z: number, I: number, out: [number, number, number]) {
  out[0] = 0; out[1] = 0; out[2] = 0;
  const { n, R } = K.spule;
  schleifenFeld(x, y, z, -R / 2, R, n * I, out, 90);
  schleifenFeld(x, y, z, R / 2, R, n * I, out, 90);
}

/** Feldlinie durch (x0, 0, 0) in der x-z-Ebene als Punktliste (x, y, z), von −zMax bis +zMax */
export function feldlinie(x0: number, zMax = 0.3, ds = 0.004): number[] {
  const b: [number, number, number] = [0, 0, 0];
  const lauf = (richtung: 1 | -1): number[] => {
    const out: number[] = [];
    let px = x0, pz = 0;
    for (let k = 0; k < 400; k++) {
      spulenFeld(px, 0, pz, 1, b);
      const l = Math.hypot(b[0], b[2]) || 1;
      const dx = (richtung * b[0]) / l, dz = (richtung * b[2]) / l;
      // Mittelpunktsverfahren
      spulenFeld(px + (dx * ds) / 2, 0, pz + (dz * ds) / 2, 1, b);
      const l2 = Math.hypot(b[0], b[2]) || 1;
      px += (richtung * b[0] / l2) * ds; pz += (richtung * b[2] / l2) * ds;
      if (Math.abs(pz) > zMax || Math.abs(px) > 0.22) break;
      out.push(px, 0, pz);
    }
    return out;
  };
  const vor = lauf(1), zurueck = lauf(-1);
  const pts: number[] = [];
  for (let k = zurueck.length - 3; k >= 0; k -= 3) pts.push(zurueck[k]!, zurueck[k + 1]!, zurueck[k + 2]!);
  pts.push(x0, 0, 0, ...vor);
  return pts;
}
