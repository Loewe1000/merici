// Gemeinsamer Lauf aller Darstellungen, ohne Grafik: Leiterstücke des Steckbretts, weich nachgeführter Druck je Knoten und Fluss je Leiterstück.
// Nach jeder Änderung stellen sich alle Stellen gleichzeitig neu ein, nichts läuft von der Batterie aus los.
import { FLUSS, N_STUETZ, dichte, summen } from "./gas";
import { DRAHT, HOEHE, KNOTEN, LAMPE, LEER, loese, stufe, teilAuf, type Ergebnis, type Knoten, type PlatzNr, type StromZustand } from "./physik";

export interface Strecke {
  art: "leitung" | "platz" | "schalter" | "batterie";
  platz?: PlatzNr;
  /** erst das Ende, das im Kreis näher am Pluspol liegt */
  von: Knoten; bis: Knoten;
}
export const STRECKEN: readonly Strecke[] = [
  { art: "batterie", von: "Q", bis: "M" },
  { art: "schalter", von: "P", bis: "A" },
  { art: "platz", platz: 1, von: "A", bis: "B" },
  { art: "platz", platz: 2, von: "B", bis: "M" },
  { art: "platz", platz: 3, von: "B", bis: "C" },
  { art: "platz", platz: 4, von: "C", bis: "M" },
  // Rückleitung am Minuspol: erst von Platz 4 zum Abzweig, dann zur Batterie
  { art: "leitung", von: "M", bis: "M" },
  { art: "leitung", von: "M", bis: "M" },
];
/** Anfang des Bauteils auf seiner Strecke (0 bis 1); das Ende liegt spiegelbildlich */
export const bauteilAb = (leer: boolean) => (leer ? 0.29 : 0.24);

export interface Profil { /** Druck oder Höhe von 0 bis 1 */ p: number; /** Querschnitt im Verhältnis zur Leitung */ flaeche: number; /** false: Lücke */ da: boolean; /** Leiterstück ohne Verbindung zur Batterie */ lose: boolean }

/** loseUnten: Leiterstücke ohne Verbindung liegen in der Höhenansicht flach unten statt auf mittlerer Höhe; anteil: Teilchenzahl im Verhältnis zu gas.ts */
export function baueLauf(anfang: StromZustand, opt: { loseUnten: boolean; anteil?: number }) {
  const anteil = opt.anteil ?? 1;
  const knoten = Object.keys(KNOTEN) as Knoten[];
  const pSoll = {} as Record<Knoten, number>, pIst = {} as Record<Knoten, number>;
  const fluss = STRECKEN.map(() => ({ soll: 0, ist: 0, phase: 0, n: 0, su: new Float32Array(N_STUETZ + 1) }));
  const profil: Profil = { p: 0, flaeche: 1, da: true, lose: false };
  let z = anfang;
  let e: Ergebnis = loese(z);
  /** Potenzial statt Druck: Pluspol oben, Bewegung in technischer Stromrichtung */
  const technisch = () => z.modell === HOEHE && z.oben === 1;
  const teil = (s: Strecke) => (s.art === "schalter" ? (z.schalter ? DRAHT : LEER) : s.platz ? teilAuf(z, s.platz) : DRAHT);

  const setze = (neu: StromZustand) => {
    z = neu; e = loese(z);
    for (const k of knoten) pSoll[k] = e.v[k] === null && opt.loseUnten && z.modell === HOEHE ? 0 : stufe(e.v[k], technisch() ? 1 : 0);
    // Elektronen laufen außen vom Minus- zum Pluspol, in der Batterie umgekehrt; in der technischen Sicht alles andersherum
    STRECKEN.forEach((s, k) => {
      const i = s.platz ? e.platz[s.platz].i : k === 6 ? e.platz[4].i : e.iGesamt;
      fluss[k]!.soll = anteil * FLUSS * i * (s.art === "batterie" ? 1 : -1) * (technisch() ? -1 : 1);
    });
  };
  setze(anfang);
  for (const k of knoten) pIst[k] = pSoll[k];
  for (const f of fluss) f.ist = f.soll;

  /** Druck, Querschnitt und Lücke an der Stelle q (0 bis 1) einer Strecke; das Ergebnis wird beim nächsten Aufruf überschrieben */
  const lies = (s: Strecke, q: number): Profil => {
    const a = pIst[s.von], b = pIst[s.bis];
    profil.flaeche = 1; profil.da = true; profil.lose = e.v[q < 0.5 ? s.von : s.bis] === null;
    if (s.art === "leitung") { profil.p = a; return profil; }
    if (s.art === "batterie") {
      // Anschluss der Plusklemme hinter der Sicherung, dann die Batterie als Pumpe
      if (q < 0.12) { profil.p = pIst.P; if (e.kurzschluss && q > 0.05) profil.da = false; return profil; }
      profil.p = a + (b - a) * Math.min(1, (q - 0.12) / 0.76);
      return profil;
    }
    const t = teil(s), lo = bauteilAb(t === LEER), hi = 1 - lo;
    if (q < lo) { profil.p = a; return profil; }
    if (q > hi) { profil.p = b; return profil; }
    if (t === LEER) { profil.da = false; profil.p = 0.5; return profil; }
    profil.p = a + (b - a) * ((q - lo) / (hi - lo));
    if (t !== DRAHT) profil.flaeche = t === LAMPE ? 0.36 : 0.2;
    return profil;
  };

  return {
    pIst, fluss, lies, teil, technisch, setze,
    get e() { return e; },
    /** einen Schritt weiter; true, solange sich Drücke noch ändern */
    schritt(dt: number): boolean {
      const k = 1 - Math.exp(-dt * 9);
      let rest = false;
      for (const n of knoten) { const d = pSoll[n] - pIst[n]; if (Math.abs(d) > 1e-3) { pIst[n] += d * k; rest = true; } else pIst[n] = pSoll[n]; }
      for (const f of fluss) { f.ist += (f.soll - f.ist) * k; f.phase += f.ist * dt; }
      return rest;
    },
    /** Teilchenzahl einer Strecke; laenge in m, auf ungleich gezeichneten Strecken an jeder Stelle die Länge je Einheit von q */
    zaehle(k: number, laenge: number | ((q: number) => number)) {
      const s = STRECKEN[k]!, f = fluss[k]!, gleich = technisch();
      f.n = summen((q) => { const w = lies(s, q); return w.da ? (typeof laenge === "number" ? laenge : laenge(q)) * anteil * w.flaeche * dichte(gleich || w.lose ? 0.5 : w.p) : 1e-6; }, 1, f.su);
    },
  };
}
export type Lauf = ReturnType<typeof baueLauf>;
