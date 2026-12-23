// Physik-Kern der Elektronenbeugungsröhre (S2), ohne Grafik, SI-Einheiten.
//
// Aufbau: Elektronenkanone, polykristalline Graphitfolie, Leuchtschirm im Abstand L hinter der Folie. Die Elektronen werden mit der Spannung U_A
// beschleunigt und haben die de-Broglie-Wellenlänge λ = h / √(2·m·e·U_A) (mit Korrektur λ = h / √(2·m·e·U_A·(1 + e·U_A/(2·m·c²)))).
// An den Netzebenen (Abstand d) der vielen zufällig gedrehten Kristallite gilt die Bragg-Bedingung 2·d·sin(θ) = λ; der Strahl wird um 2θ abgelenkt.
// Alle Kristallite mit passendem Winkel zusammen ergeben einen Kegel, auf dem Schirm einen Ring mit dem Durchmesser D = 2·L·tan(2θ)
// (Kleinwinkelnäherung D ≈ 2·L·λ/d). Graphit hat zwei sichtbare Netzebenenabstände: d₁ = 213 pm (innerer Ring) und d₂ = 123 pm (äußerer Ring).
// Ein Magnet an der Röhre lenkt die Elektronen hinter der Folie seitlich ab: Das ganze Ringmuster verschiebt sich (Lorentzkraft).
import { E_LADUNG, braggWinkel, deBroglieElektron, H_PLANCK } from "../kern/welle";

export const K = {
  /** Abstand Folie bis Schirm in m */
  L: 0.135,
  /** Netzebenenabstände von Graphit in m */
  d1: 213e-12,
  d2: 123e-12,
  /** Netzebenenabstand des inneren Rings der Folie X in m (dem Kind unbekannt; der äußere Ring hat VERHAELTNIS_X mal diesen Abstand) */
  dX: 232e-12,
  /** Radius des Leuchtschirms in m */
  schirmR: 0.05,
  /** Unschärfe der Ringe (Standardabweichung der Breite) in m */
  sigma: 1.3e-3,
  uMin: 2000,
  uMax: 10000,
  /** größte Stärke des Magnetfelds am Magneten in T */
  bMax: 0.002,
  /** Feldbereich des Magneten: Länge in m, Abstand von der Folie in m */
  magnet: { laenge: 0.05, ab: 0.04 },
  /** Messschieber: größte Öffnung in m, Toleranz „steht am Ring“ in m (Größenordnung des Ablesefehlers von 0,5 mm) */
  schieberMax: 0.08,
  schieberTol: 0.0005,
  /** Beim Ablesen am Nonius darf die Öffnung weiter vom Ringdurchmesser abweichen (der Ring ist unscharf, die Backen sind schwer genauer zu setzen) und der Ring ist schärfer */
  schieberTolAblese: 0.0007,
  sigmaAblese: 1.0e-3,
  ablese: 0.0001,
  /** Toleranz beim Ablesen am Nonius in m (der Nonius teilt 0,1 mm): mit Hilfslinie ±2 Teilstriche, ohne ±1 Teilstrich (Ablesestufe `ablesen` 1 und 2) */
  ableseTol: { hilfe: 0.00025, ohne: 0.00015 },
};

export type BeugungZustand = {
  /** Beschleunigungsspannung in V */
  U: number;
  /** Feld des Magneten an der Röhre in T (positiv: Ringe nach rechts) */
  Bm: number;
  /** Öffnung des Messschiebers am inneren und am äußeren Ring in m */
  D1: number;
  D2: number;
  /** relativistische Korrektur im Modell */
  rel: boolean;
  ablesefehler: boolean;
  /** 0 Graphitfolie, 1 Folie X (Netzebenenabstand dem Kind unbekannt) */
  folie: number;
  /** Zahlen zu λ, θ und D im Panel zeigen (false in den Messlevels: dort sind sie das Ergebnis der Aufgabe, das Kind rechnet und misst selbst) */
  zahlen: boolean;
  /** Wie die Öffnung des Messschiebers in die Tabelle kommt (Steuergröße des Levels, nur dort gesetzt und gesperrt): 0 „Messwert übernehmen“ trägt sie ein,
   *  1 das Kind liest sie am Nonius ab (mit Hilfslinie), 2 ohne Hilfslinie. Beim Ablesen zeigen weder Regler noch Panel die Zahl. */
  ablesen: number;
  /** Steuergrößen des Levels ohne Regler: Backenpaare des Messschiebers (2 beide, 1 nur innen, 0 keiner), Magnet steht bei B = 0 neben der Röhre
   *  (mit Maßstab auf dem Schirm), Röhrendaten ohne h (es ist gesucht) */
  backen: number;
  magnetDa: boolean;
  ohneH: boolean;
};

/** Messschieber beim Start nahe an den Ringen bei 5 kV (22,04 mm und 38,3 mm) */
export const START: BeugungZustand = { U: 5000, Bm: 0, D1: 0.022, D2: 0.0383, rel: false, ablesefehler: false, folie: 0, zahlen: true, ablesen: 0, backen: 2, magnetDa: false, ohneH: false };

/** Verhältnis der beiden Netzebenenabstände der Folie X */
export const VERHAELTNIS_X = 0.866;

const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const raster = (v: number, schritt: number) => Math.round(v / schritt) * schritt;

export function normalisiere(z: Partial<Record<string, number | boolean>>): BeugungZustand {
  const zahl = (k: keyof BeugungZustand): number => { const v = z[k]; return typeof v === "number" && Number.isFinite(v) ? v : (START[k] as number); };
  const schalter = (k: keyof BeugungZustand) => (typeof z[k] === "boolean" ? (z[k] as boolean) : (START[k] as boolean));
  return {
    U: Number(raster(grenze(zahl("U"), K.uMin, K.uMax), 100).toFixed(6)),
    Bm: Number(raster(grenze(zahl("Bm"), -K.bMax, K.bMax), 0.0001).toFixed(6)),
    D1: Number(raster(grenze(zahl("D1"), 0, K.schieberMax), K.ablese).toFixed(6)),
    D2: Number(raster(grenze(zahl("D2"), 0, K.schieberMax), K.ablese).toFixed(6)),
    rel: schalter("rel"),
    ablesefehler: schalter("ablesefehler"),
    folie: Math.round(grenze(zahl("folie"), 0, 1)),
    zahlen: schalter("zahlen"),
    ablesen: Math.round(grenze(zahl("ablesen"), 0, 2)),
    backen: Math.round(grenze(zahl("backen"), 0, 2)),
    magnetDa: schalter("magnetDa"),
    ohneH: schalter("ohneH"),
  };
}

/** Netzebenenabstände (innerer, äußerer Ring) der eingesetzten Folie in m */
export const ebenen = (z: Pick<BeugungZustand, "folie">): [number, number] => (z.folie === 1 ? [K.dX, K.dX * VERHAELTNIS_X] : [K.d1, K.d2]);

// ---------------------------------------------------------------------------
// Formeln

/** de-Broglie-Wellenlänge der Elektronen */
export const wellenlaenge = (z: Pick<BeugungZustand, "U" | "rel">): number => deBroglieElektron(z.U, z.rel);
/** Glanzwinkel θ der Reflexion mit dem Netzebenenabstand d (Bogenmaß) */
export const glanzwinkel = (z: Pick<BeugungZustand, "U" | "rel">, d: number): number => braggWinkel(d, wellenlaenge(z))!;
/** Durchmesser des Rings auf dem Schirm: D = 2·L·tan(2θ) */
export const ringDurchmesser = (z: Pick<BeugungZustand, "U" | "rel">, d: number): number => 2 * K.L * Math.tan(2 * glanzwinkel(z, d));
/** Kleinwinkelnäherung D ≈ 2·L·λ/d */
export const ringKlein = (z: Pick<BeugungZustand, "U" | "rel">, d: number): number => (2 * K.L * wellenlaenge(z)) / d;
/** Impuls der Elektronen p = h/λ */
export const impuls = (z: Pick<BeugungZustand, "U" | "rel">): number => H_PLANCK / wellenlaenge(z);

/**
 * Verschiebung des Ringmusters auf dem Schirm durch den Magneten (m, mit Vorzeichen: positiv = nach rechts).
 * Die Elektronen laufen nach der Folie durch ein Querfeld B der Länge l (Abstand x_B hinter der Folie) auf einem Kreisbogen mit r = p/(e·B)
 * und danach geradeaus bis zum Schirm: Verschiebung = r·(1 − cos φ) + tan φ · (L − x_B − l) mit sin φ = l/r.
 */
export function verschiebung(z: Pick<BeugungZustand, "U" | "rel" | "Bm">): number {
  if (z.Bm === 0) return 0;
  const r = impuls(z) / (E_LADUNG * Math.abs(z.Bm));
  const phi = Math.asin(Math.min(0.95, K.magnet.laenge / r));
  const rest = K.L - K.magnet.ab - K.magnet.laenge;
  return Math.sign(z.Bm) * (r * (1 - Math.cos(phi)) + Math.tan(phi) * rest);
}

/** Seitlicher Versatz der Elektronen (m, positiv = nach rechts) an der Stelle x auf der Achse, Bahn des ungebeugten Strahls durch das Feld (gleiche Formeln wie verschiebung) */
export function bahnVersatz(z: Pick<BeugungZustand, "U" | "rel" | "Bm">, x: number): number {
  if (z.Bm === 0 || x <= K.magnet.ab) return 0;
  const r = impuls(z) / (E_LADUNG * Math.abs(z.Bm));
  const phi = Math.asin(Math.min(0.95, K.magnet.laenge / r));
  const s = Math.sign(z.Bm);
  const u = x - K.magnet.ab;
  if (u <= r * Math.sin(phi)) return s * (r - Math.sqrt(r * r - u * u));
  return s * (r * (1 - Math.cos(phi)) + Math.tan(phi) * (u - r * Math.sin(phi)));
}

/** Von diesem Ring ist etwas auf dem Schirm zu sehen (Kreis mit Mitte v und Radius R: der nächste Punkt liegt |R − v| von der Schirmmitte entfernt) */
export const ringTrifftSchirm = (z: BeugungZustand, d: number): boolean => {
  const R = ringDurchmesser(z, d) / 2, v = Math.abs(verschiebung(z));
  return Math.abs(R - v) <= K.schirmR;
};

/** Der Ring liegt ganz oder teilweise auf dem Schirm (Rand weiter als σ vom Schirmrand entfernt) */
export const ringSichtbar = (z: BeugungZustand, d: number): boolean => ringDurchmesser(z, d) / 2 + Math.abs(verschiebung(z)) < K.schirmR + 0.002;

// ---------------------------------------------------------------------------
// Messen am Schirm

const streu = (x: number): number => { const t = Math.sin(x * 12.9898 + 78.233) * 43758.5453; return (t - Math.floor(t)) * 2 - 1; };

/** Die Öffnung des Messschiebers passt zum Ring (Abweichung höchstens schieberTol) */
export const schieberAmRing = (z: BeugungZustand, i: 1 | 2): boolean => Math.abs((i === 1 ? z.D1 : z.D2) - ringDurchmesser(z, ebenen(z)[i - 1]!)) <= (z.ablesen > 0 ? K.schieberTolAblese : K.schieberTol);

/** Öffnung des Messschiebers minus Ringdurchmesser in m (positiv: zu weit offen) */
export const schieberAbweichung = (z: BeugungZustand, i: 1 | 2): number => (i === 1 ? z.D1 : z.D2) - ringDurchmesser(z, ebenen(z)[i - 1]!);

/** abgelesene Öffnung in m (Messschieber auf 0,1 mm; mit Ablesefehler bis ±0,5 mm) */
export function schieberAblesen(z: BeugungZustand, i: 1 | 2): number {
  const roh = i === 1 ? z.D1 : z.D2;
  const fehler = z.ablesefehler ? streu(roh * 1e4 + z.U * 1e-3 + i) * 0.0005 : 0;
  return Number(raster(Math.max(0, roh + fehler), K.ablese).toFixed(6));
}

/** Öffnung des Messschiebers in m auf 0,1 mm, ohne Ablesefehler: der Sollwert beim Ablesen am Nonius (das Kind liest, was es selbst eingestellt hat) */
export const schieberSoll = (z: BeugungZustand, i: 1 | 2): number => Number(raster(i === 1 ? z.D1 : z.D2, K.ablese).toFixed(6));

/** Durchmesser des Rings `i` in m auf 0,1 mm: Beim Ablesen trägt die App ihn selbst ein (Ring statt Backen, das Kind liest nur den inneren Ring ab) */
export const ringSoll = (z: BeugungZustand, i: 1 | 2): number => Number(raster(ringDurchmesser(z, ebenen(z)[i - 1]!), K.ablese).toFixed(6));

/** Toleranz der Ablesung am Nonius in m (je Ablesestufe) */
export const ableseToleranz = (z: Pick<BeugungZustand, "ablesen">): number => (z.ablesen === 1 ? K.ableseTol.hilfe : K.ableseTol.ohne);

export function kennzahlen(z: BeugungZustand): Record<string, number | string | boolean> {
  return {
    lambda: wellenlaenge(z),
    theta1: (glanzwinkel(z, ebenen(z)[0]) * 180) / Math.PI,
    theta2: (glanzwinkel(z, ebenen(z)[1]) * 180) / Math.PI,
    // Durchmesser der beiden Ringe in m
    ringD1: ringDurchmesser(z, ebenen(z)[0]),
    ringD2: ringDurchmesser(z, ebenen(z)[1]),
    verschiebung: verschiebung(z),
    // mit umgekehrtem Vorzeichen: so lassen sich obere Grenzen als „mindestens“ prüfen und die Rückmeldung nennt die Richtung
    lambdaNeg: -wellenlaenge(z),
    ringD1Neg: -ringDurchmesser(z, ebenen(z)[0]),
    verschiebungNeg: -verschiebung(z),
    schieber1: schieberAmRing(z, 1),
    schieber2: schieberAmRing(z, 2),
    ring2Sichtbar: ringSichtbar(z, ebenen(z)[1]),
  };
}

// ---------------------------------------------------------------------------
// Leuchtschirm als Bild

/** Helligkeit (0 bis 1) am Schirmpunkt (x nach rechts, y nach oben, in m; Schirmmitte = Folie auf der Achse): zwei unscharfe Ringe, heller Mittelpunkt, Körnung */
export function schirmHelligkeit(z: BeugungZustand, x: number, y: number): number {
  const v = verschiebung(z);
  const dx = x - v, dy = y;
  const r = Math.hypot(dx, dy);
  const R1 = ringDurchmesser(z, ebenen(z)[0]) / 2, R2 = ringDurchmesser(z, ebenen(z)[1]) / 2;
  const s = z.ablesen > 0 ? K.sigmaAblese : K.sigma;
  const profil = (R: number, amp: number) => amp * Math.exp(-((r - R) ** 2) / (2 * s * s));
  // Körnung: die Kristallite liegen nicht überall gleich dicht (Winkelsektoren)
  const korn = 0.8 + 0.2 * streu(Math.floor((Math.atan2(dy, dx) + Math.PI) * 14) + 3.7);
  const mitte = 1.2 * Math.exp(-(r * r) / (2 * 1.8e-3 * 1.8e-3));
  return Math.min(1, profil(R1, 1) * korn + profil(R2, 0.62) * korn + mitte);
}
