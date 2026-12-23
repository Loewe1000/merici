// Physik-Kern des Fotoeffekts (S6), ohne Grafik. Spannungen in V, Frequenzen in Hz, Wellenlängen in m, Energien in J (Anzeige in eV).
//
// Drei Versuche in einer Simulation:
//  0  Hallwachs-Versuch: Zinkplatte am Elektroskop. UV-Licht löst aus der negativ geladenen Platte Elektronen: Das Elektroskop entlädt sich. Die positive Platte
//     zieht die Elektronen zurück, Glas hält das UV-Licht (Wellenlänge unter etwa 320 nm, K.glasNm) ab, sichtbares Licht löst bei Zink keine Elektronen aus (W_A = 4,3 eV).
//  1  Fotozelle mit Gegenfeldmethode: Linien einer Quecksilberlampe über Filter. Photonen der Energie h·f lösen Elektronen mit E_max = h·f − W_A aus. Die
//     Gegenspannung U_G, bei der der Strom null wird, ist e·U_G = h·f − W_A. Die Intensität ändert nur die Zahl der Elektronen, nicht U_G.
//  2  LED: Die Einsatzspannung U_E einer Leuchtdiode liegt knapp unter h·f / e (Photonenenergie am Maximum der Emission).
import { C_LICHT, E_LADUNG, H_PLANCK } from "../kern/welle";

export const K = {
  h: H_PLANCK, e: E_LADUNG, c: C_LICHT,
  /** Linien der Quecksilberlampe mit Wellenlänge in m und relativer Stärke (die Filter lassen je eine Linie durch) */
  linien: [
    { nm: 365.0, name: "UV-A", rel: 1.0 },
    { nm: 404.7, name: "violett", rel: 0.7 },
    { nm: 435.8, name: "blau", rel: 0.9 },
    { nm: 546.1, name: "grün", rel: 1.0 },
    { nm: 578.0, name: "gelb", rel: 0.8 },
  ],
  /** Kathoden der Fotozelle: Austrittsarbeit in eV */
  kathoden: [
    { name: "Cäsium", W: 1.94 },
    { name: "Rubidium", W: 2.16 },
    { name: "Kalium", W: 2.3 },
    { name: "Material X", W: 2.1 },
  ],
  /** Leuchtdioden: Wellenlänge am Maximum der Emission in nm; Einsatzspannung = h·f/e − uLed */
  leds: [
    { nm: 630, name: "rot" },
    { nm: 590, name: "gelb" },
    { nm: 525, name: "grün" },
    { nm: 470, name: "blau" },
    { nm: 405, name: "violett" },
  ],
  uLed: 0.1,
  /** Zinkplatte: Austrittsarbeit in eV */
  wZink: 4.3,
  ucMin: -1, ucMax: 2,
  /** Sättigungsstrom der Fotozelle bei der stärksten Linie und voller Intensität in nA */
  iSaett: 3,
  /** Strom der LED bei der Einsatzspannung in mA und Steilheit der Kennlinie in V */
  iLed: 0.1, steilLed: 0.05,
  /** Strombegrenzung der Quelle in mA: darüber hält die Quelle den Strom fest und die Spannung an der LED steigt nicht weiter */
  iLedMax: 20,
  /** Glas lässt Licht erst oberhalb dieser Wellenlänge durch (m) */
  glasNm: 320,
  /** Entladegeschwindigkeit des Elektroskops bei voller Intensität (1/s) */
  entladeRate: 0.12,
  ablese: 0.02,
  /** So weit über der Grenzspannung (V) wird eine Ablesung noch angenommen: Dass der Strom null ist, sieht man, wie weit man darüber ist, nicht */
  ueberdreht: 0.08,
} as const;

export type FotoZustand = {
  /** 0 Hallwachs, 1 Fotozelle, 2 LED */
  versuch: number;
  /** Hallwachs: Platte negativ geladen (true) oder positiv */
  negativ: boolean;
  /** Hallwachs: Glasscheibe im Strahlengang */
  glas: boolean;
  /** Hallwachs: 0 Lampe aus, 1 Glühlampe, 2 Quecksilberlampe */
  lampe: number;
  /** Intensität in Prozent */
  I: number;
  /** Fotozelle: Filter (Index der Linie), Kathode, Gegenspannung in V */
  filter: number;
  kathode: number;
  Uc: number;
  /** LED: Index und Spannung in V */
  led: number;
  Ul: number;
  ablesefehler: boolean;
  /** 0: Messwerte werden eingetragen; 1: Spannung am Messgerät ablesen (keine Zahlen an Reglern, keine Kennlinien) */
  ablesen: number;
};

export const START: FotoZustand = { versuch: 1, negativ: true, glas: false, lampe: 2, I: 100, filter: 3, kathode: 0, Uc: 0, led: 0, Ul: 0, ablesefehler: false, ablesen: 0 };

const grenze = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const raster = (v: number, s: number) => Number((Math.round(v / s) * s).toFixed(6));
const zahl = (v: unknown, std: number) => (typeof v === "number" && Number.isFinite(v) ? v : std);
const schalter = (v: unknown, std: boolean) => (typeof v === "boolean" ? v : std);

export function normalisiere(z: Partial<Record<string, number | boolean>>): FotoZustand {
  return {
    versuch: Math.round(grenze(zahl(z.versuch, START.versuch), 0, 2)),
    negativ: schalter(z.negativ, START.negativ),
    glas: schalter(z.glas, START.glas),
    lampe: Math.round(grenze(zahl(z.lampe, START.lampe), 0, 2)),
    I: raster(grenze(zahl(z.I, START.I), 10, 100), 10),
    filter: Math.round(grenze(zahl(z.filter, START.filter), 0, K.linien.length - 1)),
    kathode: Math.round(grenze(zahl(z.kathode, START.kathode), 0, K.kathoden.length - 1)),
    Uc: raster(grenze(zahl(z.Uc, START.Uc), K.ucMin, K.ucMax), 0.01),
    led: Math.round(grenze(zahl(z.led, START.led), 0, K.leds.length - 1)),
    Ul: raster(grenze(zahl(z.Ul, START.Ul), 0, 3.5), 0.01),
    ablesefehler: schalter(z.ablesefehler, START.ablesefehler),
    ablesen: Math.round(grenze(zahl(z.ablesen, START.ablesen), 0, 1)),
  };
}

// ---------------------------------------------------------------------------
// Formeln

/** Frequenz zur Wellenlänge in nm */
export const frequenz = (nm: number): number => K.c / (nm * 1e-9);
/** Photonenenergie h·f in eV */
export const photonEv = (nm: number): number => (K.h * frequenz(nm)) / K.e;

export const linie = (z: FotoZustand) => K.linien[z.filter]!;
export const kathode = (z: FotoZustand) => K.kathoden[z.kathode]!;
export const ledVon = (z: FotoZustand) => K.leds[z.led]!;

/** Frequenz des Lichts im laufenden Versuch (Fotozelle: Linie, LED: Maximum) */
export const lichtFrequenz = (z: FotoZustand): number => frequenz(z.versuch === 2 ? ledVon(z).nm : linie(z).nm);

/** größte kinetische Energie der Elektronen in eV (0, wenn das Licht nicht reicht) */
export const eMaxEv = (z: FotoZustand): number => Math.max(0, photonEv(linie(z).nm) - kathode(z).W);
/** Grenzspannung (Gegenfeld, bei dem der Strom null wird) in V, 0 wenn kein Fotostrom fließt */
export const grenzspannung = (z: FotoZustand): number => eMaxEv(z);
/** Es werden Elektronen ausgelöst */
export const ausgeloest = (z: FotoZustand): boolean => photonEv(linie(z).nm) > kathode(z).W;

/** Sättigungsstrom der Fotozelle in nA (proportional zur Zahl der Photonen, also zur Intensität) */
export const saettigung = (z: FotoZustand): number => (ausgeloest(z) ? K.iSaett * (z.I / 100) * linie(z).rel : 0);
/** Strom der Fotozelle in nA bei der Gegenspannung Uc (positiv: bremsend). Vereinfachtes Modell: Verlauf (1 − U/U_G)² im Gegenfeld; wirklich gemessene
 *  Kennlinien haben einen ähnlichen, aber nicht genau parabelförmigen Verlauf. Gesichert sind nur die Grenzspannung U_G und der Sättigungsstrom. */
export function fotostrom(z: FotoZustand, Uc: number = z.Uc): number {
  const s = saettigung(z);
  const ug = grenzspannung(z);
  if (s === 0) return 0;
  if (Uc <= 0) return s;
  if (Uc >= ug) return 0;
  return s * (1 - Uc / ug) ** 2;
}
/** angezeigter Strom in nA (auf pA genau) */
export const stromAblesen = (nA: number): number => Number(nA.toFixed(3));

/** Einsatzspannung der gewählten LED in V */
export const einsatzspannung = (z: FotoZustand): number => photonEv(ledVon(z).nm) - K.uLed;
/** Strom der LED in mA bei der Spannung U an der LED, nie über der Strombegrenzung der Quelle */
export const ledStrom = (z: FotoZustand, U: number = ledSpannung(z)): number => Math.min(K.iLedMax, K.iLed * Math.exp((U - einsatzspannung(z)) / K.steilLed));
/** Spannung an der LED in V, bei der die Strombegrenzung greift */
export const ledBegrenzSpannung = (z: FotoZustand): number => einsatzspannung(z) + K.steilLed * Math.log(K.iLedMax / K.iLed);
/** Spannung, die wirklich an der LED liegt: höchstens die Spannung der Strombegrenzung */
export const ledSpannung = (z: FotoZustand): number => Math.min(z.Ul, ledBegrenzSpannung(z));
/** Die Strombegrenzung der Quelle greift (eingestellte Spannung höher als die LED bei 20 mA braucht) */
export const ledBegrenzt = (z: FotoZustand): boolean => z.versuch === 2 && z.Ul > ledBegrenzSpannung(z) + 1e-9;
/** Die LED leuchtet sichtbar (Strom ab 0,1 mA) */
export const ledLeuchtet = (z: FotoZustand): boolean => ledStrom(z) >= K.iLed * 0.9;
/** Die LED leuchtet gerade eben: Strom nahe 0,1 mA (nur dann zählt eine Messung der Einsatzspannung) */
export const ledGerade = (z: FotoZustand): boolean => ledStrom(z) >= K.iLed * 0.7 && ledStrom(z) <= K.iLed * 1.4;

// ---------------------------------------------------------------------------
// Hallwachs-Versuch

/** Das UV-Licht der Quecksilberlampe (254 nm) ist nach der Glasscheibe weg; sonst kommt es an der Platte an */
export const uvAmPlatte = (z: FotoZustand): boolean => z.lampe === 2 && !z.glas;
/** Die Platte verliert Ladung: negativ geladen und UV-Licht trifft sie */
export const entlaedt = (z: FotoZustand): boolean => z.versuch === 0 && z.negativ && uvAmPlatte(z);
/** Entladegeschwindigkeit in 1/s (proportional zur Intensität; 0, wenn nichts passiert) */
export const entladeRate = (z: FotoZustand): number => (entlaedt(z) ? (K.entladeRate * z.I) / 100 : 0);

/** Beim Abstimmen auf null: Fotostrom wird nicht mehr angezeigt */
export const stromNull = (z: FotoZustand): boolean => stromAblesen(fotostrom(z)) === 0;

const streu = (x: number): number => { const t = Math.sin(x * 12.9898 + 78.233) * 43758.5453; return (t - Math.floor(t)) * 2 - 1; };
/** abgelesene Spannung in V (auf 0,01 V). Der Ablesefehler (bis ±0,02 V) hängt nur vom Aufbau ab (LED bzw. Filter und Kathode), nicht von der
 *  eingestellten Spannung: So folgt die Anzeige dem Regler und läuft nie rückwärts, die Messpunkte streuen trotzdem. */
export function spannungAblesen(z: FotoZustand): number {
  const led = z.versuch === 2;
  const roh = led ? ledSpannung(z) : z.Uc;
  // bei ausgeschalteter Quelle zeigt die LED-Messung null
  if (!z.ablesefehler || (led && roh === 0)) return Number(raster(roh, 0.01).toFixed(2));
  const fehler = raster(streu(led ? 101 + z.led : 1 + z.filter + 10 * z.kathode) * K.ablese, 0.01);
  const u = raster(raster(roh, 0.01) + fehler, 0.01);
  return Number((led ? Math.max(0, u) : u).toFixed(2));
}

export function kennzahlen(z: FotoZustand): Record<string, number | string | boolean> {
  const f = lichtFrequenz(z);
  return {
    versuch: z.versuch,
    frequenz: f,
    photonEv: (K.h * f) / K.e,
    austritt: z.versuch === 1 ? kathode(z).W : z.versuch === 0 ? K.wZink : 0,
    grenzspannung: z.versuch === 1 ? grenzspannung(z) : 0,
    strom: stromAblesen(fotostrom(z)),
    saettigung: saettigung(z),
    fotostromNull: z.versuch === 1 && ausgeloest(z) && stromNull(z),
    ausgeloest: z.versuch === 1 ? ausgeloest(z) : false,
    entlaedt: entlaedt(z),
    einsatz: z.versuch === 2 ? einsatzspannung(z) : 0,
    ledLeuchtet: z.versuch === 2 && ledLeuchtet(z),
    led: z.led,
    ledGerade: z.versuch === 2 && ledGerade(z),
    /** deutlich über der Einsatzspannung: mindestens 5 mA */
    ledHell: z.versuch === 2 && ledStrom(z) >= 5,
    /** Fotozelle mit höchstens halber Helligkeit */
    gedimmt: z.versuch === 1 && z.I <= 50,
    filter: z.filter,
    /** Hallwachs-Versuch mit höchstens 30 % Helligkeit */
    schwach: z.versuch === 0 && z.I <= 30,
  };
}

// ---------------------------------------------------------------------------
// Teilchen-Ansicht: Photonen und Elektronen als Ereignisse

/** Zufallszahl aus einer Ganzzahl (deterministisch, 0 bis 1) */
export const hasch = (i: number, salz = 0): number => { const t = Math.sin((i + 1) * 12.9898 + salz * 78.233) * 43758.5453; return t - Math.floor(t); };

export interface Ereignis {
  /** Startzeit des Photons in s */
  start: number;
  /** Lage auf der Kathode 0 (oben) bis 1 (unten) */
  ort: number;
  /** löst das Photon ein Elektron aus? */
  elektron: boolean;
  /** kinetische Energie des Elektrons in Einheiten von E_max (0 bis 1) */
  u: number;
}

/** Wahrscheinlichkeit, dass ein Photon mit ausreichender Energie ein Elektron auslöst (Quantenausbeute; bei echten Fotokathoden meist weit unter 1) */
export const AUSBEUTE = 0.55;

/** i-tes Photon: etwa alle (0,6 / Intensität) s eines; bei ausreichender Energie löst es mit der Wahrscheinlichkeit AUSBEUTE ein Elektron aus */
export function ereignis(z: FotoZustand, i: number): Ereignis {
  const takt = 0.6 / Math.max(0.1, z.I / 100);
  const frei = ausgeloest(z) && hasch(i, 3) < AUSBEUTE;
  // Energieverteilung: kein Elektron hat mehr als E_max, die meisten deutlich weniger (Elektronen aus tieferen Schichten verlieren auf dem Weg zur
  // Oberfläche Energie). u = E / E_max = 1 − √Zufall: P(u > x) = (1 − x)², Mittelwert 1/3, drei Viertel der Elektronen haben weniger als E_max / 2.
  const u = 1 - Math.sqrt(hasch(i, 5));
  return { start: i * takt + hasch(i, 1) * takt * 0.6, ort: hasch(i, 2), elektron: frei, u };
}
