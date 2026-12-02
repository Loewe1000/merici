// Diagramme ineinander überführen (Format „diagramm-umwandeln“) für Generatoren der Physik:
//   t-s → t-v, t-v → t-s, t-v → t-a, t-a → t-v   und   Φ-t → U-t, Q-t → I-t
// Abschnittsweise: Das Quelldiagramm ist in Abschnitte A, B, C geteilt. Stufe 1 und 2 wählen je Abschnitt die Art des Zielgraphen
// (choice mit Grafik-Kärtchen, jeder Abschnitt eine eigene Lücke mit eigener Rückmeldung), Stufe 3 berechnet zuerst die Steigung
// je Abschnitt (ableitend) und zeichnet dann den Zielgraphen mit Anfassern (coord.draw, CurveGap poly mit linear: feste Stellen
// an den Abschnittsgrenzen, Prüfung abschnittsweise).
//
// Die Daten entstehen aus Abschnittsdauern und Steigungen in ganzen Kästchen, damit jeder Wert auf dem Raster liegt:
//   Stand  = stückweise gerade Größe (Weg, Geschwindigkeit, magnetischer Fluss, Ladung)      Rate = ihre Änderungsrate je Abschnitt konstant (Geschwindigkeit,
//   Beschleunigung, Induktionsspannung, Stromstärke); bei der Spannung mit umgekehrtem Vorzeichen (Induktionsgesetz).
//   ableitend:     Quelle = Stand (Streckenzug), Ziel = Rate (Stufen, Sprünge an den Grenzen)       s → v, v → a, Φ → U, Q → I
//   integrierend:  Quelle = Rate (Stufen), Ziel = Stand (Streckenzug)                               v → s, a → v
//   krumm (v → s mit Beschleunigung): Quelle = Geschwindigkeit (Streckenzug), Ziel = Weg mit gekrümmten Stücken, nur zum Wählen.
import type { Content, CurveGap, Level, Pt, Rng, Step, WorkedLine } from "../types";
import { shuffled } from "../blocks/util-common";
import { achsenName, sauber } from "./diagramm";
import { einheitTex, groesseMath, symbolLatex } from "./formelLatex";
import { zahlText } from "./ggfra";

export type UmwandelPaar = "s-v" | "v-s" | "v-a" | "a-v" | "phi-u" | "q-i";

export interface UmwandelnSpec {
  stufe: Level;
  paar: UmwandelPaar;
  /** v → s mit Beschleunigung: gekrümmte Wegstücke, nur zum Wählen (auch in Stufe 3) */
  krumm?: boolean;
}

export interface UmwandelnAufgabe {
  intro: Content[];
  steps: Step[];
  /** Abschnittsdauern in Kästchen */
  dauern: number[];
  /** richtige Art des Zielgraphen je Abschnitt (Name wie in der Auswahl) */
  arten: string[];
  /** Zielgraph beim Zeichnen: Anfasser in Achsenwerten (sonst leer) */
  loesung: Pt[];
  zeichnen: boolean;
}

type Art = "oberhalb" | "auf" | "unterhalb" | "waagerecht" | "steigend" | "fallend" | "steiler" | "flacher";
export const ART_NAME: Record<Art, string> = {
  oberhalb: "oberhalb der Achse", auf: "auf der Achse", unterhalb: "unterhalb der Achse",
  waagerecht: "waagerecht", steigend: "steigende Gerade", fallend: "fallende Gerade", steiler: "gekrümmt, immer steiler", flacher: "gekrümmt, immer flacher",
};

type Kind = "waagerecht" | "steigend" | "fallend";
interface Gr { symbol: string; name: string; einheit: string }
interface Konf {
  typ: "fahrt" | "beschleunigung";
  stand: Gr; rate: Gr;
  /** Wert je Kästchen: Zeit und Rate; der Stand hat rSchritt · tSchritt je Kästchen */
  tSchritt: number; rSchritt: number;
  /** Vorzeichen der Rate gegenüber der Steigung des Standes (Induktionsgesetz: −1) */
  vz: 1 | -1;
  diagrammStand: string; diagrammRate: string;
  situation: string;
  /** Rate als Zielgraph: Begründung je Art der Steigung des Standes */
  grundRate: Record<Kind, string>;
  /** Stand als Zielgraph: Begründung je Art der Steigung des Standes */
  grundStand: Record<Kind, string>;
  /** kurze Begründung für die Rückmeldung (ein Satz) */
  kurzRate: Record<Kind, string>;
  kurzStand: Record<Kind, string>;
}

const KONF: Record<"s-v" | "v-a" | "phi-u" | "q-i", Konf> = {
  "s-v": {
    typ: "fahrt", stand: { symbol: "s", name: "Weg", einheit: "m" }, rate: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s" },
    tSchritt: 2, rSchritt: 2, vz: 1, diagrammStand: "Zeit-Weg-Diagramm", diagrammRate: "Geschwindigkeits-Zeit-Diagramm",
    situation: "Ein Spielzeugauto fährt auf einer Geraden und bleibt auch mal stehen.",
    grundRate: {
      waagerecht: "Der Weg bleibt gleich, das Auto steht. Die Geschwindigkeit ist 0, der Graph liegt auf der Achse.",
      steigend: "Der Weg nimmt gleichmäßig zu, das Auto fährt mit gleichbleibender Geschwindigkeit vorwärts. Die Geschwindigkeit ist konstant und positiv, der Graph ist waagerecht oberhalb der Achse.",
      fallend: "Der Weg nimmt gleichmäßig ab, das Auto fährt zurück. Die Geschwindigkeit ist konstant und negativ, der Graph ist waagerecht unterhalb der Achse.",
    },
    grundStand: {
      waagerecht: "Die Geschwindigkeit ist 0, das Auto steht. Der Weg bleibt gleich, der Graph ist waagerecht.",
      steigend: "Die Geschwindigkeit ist konstant und positiv. Der Weg nimmt gleichmäßig zu, der Graph ist eine steigende Gerade.",
      fallend: "Die Geschwindigkeit ist konstant und negativ. Der Weg nimmt gleichmäßig ab, der Graph ist eine fallende Gerade.",
    },
    kurzRate: {
      waagerecht: "Hier bleibt der Weg gleich, die Geschwindigkeit ist 0.",
      steigend: "Hier nimmt der Weg gleichmäßig zu, die Geschwindigkeit ist konstant positiv.",
      fallend: "Hier nimmt der Weg gleichmäßig ab, die Geschwindigkeit ist konstant negativ.",
    },
    kurzStand: {
      waagerecht: "Hier ist die Geschwindigkeit 0, der Weg bleibt gleich.",
      steigend: "Hier ist die Geschwindigkeit konstant positiv, der Weg nimmt gleichmäßig zu.",
      fallend: "Hier ist die Geschwindigkeit konstant negativ, der Weg nimmt gleichmäßig ab.",
    },
  },
  "v-a": {
    typ: "beschleunigung", stand: { symbol: "v", name: "Geschwindigkeit", einheit: "m/s" }, rate: { symbol: "a", name: "Beschleunigung", einheit: "m/s²" },
    tSchritt: 2, rSchritt: 1, vz: 1, diagrammStand: "Geschwindigkeits-Zeit-Diagramm", diagrammRate: "Beschleunigungs-Zeit-Diagramm",
    situation: "Ein Wagen fährt auf einer Schiene. Er wird schneller, fährt gleichmäßig oder bremst.",
    grundRate: {
      waagerecht: "Die Geschwindigkeit bleibt gleich. Die Beschleunigung ist 0, der Graph liegt auf der Achse.",
      steigend: "Die Geschwindigkeit nimmt gleichmäßig zu. Die Beschleunigung ist konstant und positiv, der Graph ist waagerecht oberhalb der Achse.",
      fallend: "Die Geschwindigkeit nimmt gleichmäßig ab, der Wagen bremst. Die Beschleunigung ist konstant und negativ, der Graph ist waagerecht unterhalb der Achse.",
    },
    grundStand: {
      waagerecht: "Die Beschleunigung ist 0. Die Geschwindigkeit bleibt gleich, der Graph ist waagerecht.",
      steigend: "Die Beschleunigung ist konstant und positiv. Die Geschwindigkeit nimmt gleichmäßig zu, der Graph ist eine steigende Gerade.",
      fallend: "Die Beschleunigung ist konstant und negativ. Die Geschwindigkeit nimmt gleichmäßig ab, der Graph ist eine fallende Gerade.",
    },
    kurzRate: {
      waagerecht: "Hier bleibt die Geschwindigkeit gleich, die Beschleunigung ist 0.",
      steigend: "Hier nimmt die Geschwindigkeit gleichmäßig zu, die Beschleunigung ist konstant positiv.",
      fallend: "Hier nimmt die Geschwindigkeit gleichmäßig ab, die Beschleunigung ist konstant negativ.",
    },
    kurzStand: {
      waagerecht: "Hier ist die Beschleunigung 0, die Geschwindigkeit bleibt gleich.",
      steigend: "Hier ist die Beschleunigung konstant positiv, die Geschwindigkeit nimmt gleichmäßig zu.",
      fallend: "Hier ist die Beschleunigung konstant negativ, die Geschwindigkeit nimmt gleichmäßig ab.",
    },
  },
  "phi-u": {
    typ: "fahrt", stand: { symbol: "Φ", name: "magnetischer Fluss", einheit: "mWb" }, rate: { symbol: "U_ind", name: "Induktionsspannung", einheit: "mV" },
    tSchritt: 1, rSchritt: 2, vz: -1, diagrammStand: "Fluss-Zeit-Diagramm", diagrammRate: "Spannungs-Zeit-Diagramm",
    situation: "Ein Magnet wird an einer Spule mit einer Windung bewegt. Der magnetische Fluss durch die Spule ändert sich.",
    grundRate: {
      waagerecht: "Der magnetische Fluss ändert sich nicht. Es wird keine Spannung induziert, der Graph liegt auf der Achse.",
      steigend: "Der magnetische Fluss nimmt gleichmäßig zu. Es wird eine konstante Spannung induziert, wegen des Minuszeichens im Induktionsgesetz ist sie negativ. Der Graph ist waagerecht unterhalb der Achse.",
      fallend: "Der magnetische Fluss nimmt gleichmäßig ab. Es wird eine konstante Spannung induziert, wegen des Minuszeichens im Induktionsgesetz ist sie positiv. Der Graph ist waagerecht oberhalb der Achse.",
    },
    grundStand: {
      waagerecht: "Die Spannung ist 0. Der magnetische Fluss ändert sich nicht, der Graph ist waagerecht.",
      steigend: "Die Spannung ist konstant und negativ. Wegen des Minuszeichens im Induktionsgesetz nimmt der Fluss gleichmäßig zu, der Graph ist eine steigende Gerade.",
      fallend: "Die Spannung ist konstant und positiv. Wegen des Minuszeichens im Induktionsgesetz nimmt der Fluss gleichmäßig ab, der Graph ist eine fallende Gerade.",
    },
    kurzRate: {
      waagerecht: "Hier ändert sich der Fluss nicht, es wird keine Spannung induziert.",
      steigend: "Hier nimmt der Fluss gleichmäßig zu, wegen des Minuszeichens im Induktionsgesetz ist die Spannung negativ.",
      fallend: "Hier nimmt der Fluss gleichmäßig ab, wegen des Minuszeichens im Induktionsgesetz ist die Spannung positiv.",
    },
    kurzStand: {
      waagerecht: "Hier ist die Spannung 0, der Fluss ändert sich nicht.",
      steigend: "Hier ist die Spannung konstant negativ, der Fluss nimmt gleichmäßig zu.",
      fallend: "Hier ist die Spannung konstant positiv, der Fluss nimmt gleichmäßig ab.",
    },
  },
  "q-i": {
    typ: "fahrt", stand: { symbol: "Q", name: "Ladung", einheit: "mC" }, rate: { symbol: "I", name: "Stromstärke", einheit: "mA" },
    tSchritt: 1, rSchritt: 2, vz: 1, diagrammStand: "Ladungs-Zeit-Diagramm", diagrammRate: "Stromstärke-Zeit-Diagramm",
    situation: "Ein Kondensator wird geladen und entladen. Die Ladung auf einer Platte ändert sich.",
    grundRate: {
      waagerecht: "Die Ladung bleibt gleich. Es fließt kein Strom, der Graph liegt auf der Achse.",
      steigend: "Die Ladung nimmt gleichmäßig zu. Es fließt ein konstanter Strom, der Graph ist waagerecht oberhalb der Achse.",
      fallend: "Die Ladung nimmt gleichmäßig ab. Es fließt ein konstanter Strom in die Gegenrichtung, der Graph ist waagerecht unterhalb der Achse.",
    },
    grundStand: {
      waagerecht: "Die Stromstärke ist 0. Die Ladung bleibt gleich, der Graph ist waagerecht.",
      steigend: "Die Stromstärke ist konstant und positiv. Die Ladung nimmt gleichmäßig zu, der Graph ist eine steigende Gerade.",
      fallend: "Die Stromstärke ist konstant und negativ. Die Ladung nimmt gleichmäßig ab, der Graph ist eine fallende Gerade.",
    },
    kurzRate: {
      waagerecht: "Hier bleibt die Ladung gleich, es fließt kein Strom.",
      steigend: "Hier nimmt die Ladung gleichmäßig zu, es fließt ein konstanter Strom in Vorwärtsrichtung.",
      fallend: "Hier nimmt die Ladung gleichmäßig ab, es fließt ein konstanter Strom in die Gegenrichtung.",
    },
    kurzStand: {
      waagerecht: "Hier ist die Stromstärke 0, die Ladung bleibt gleich.",
      steigend: "Hier ist die Stromstärke konstant positiv, die Ladung nimmt gleichmäßig zu.",
      fallend: "Hier ist die Stromstärke konstant negativ, die Ladung nimmt gleichmäßig ab.",
    },
  },
};
/** Umkehrungen: v → s ist s → v rückwärts, a → v ist v → a rückwärts */
const UMKEHR: Record<"v-s" | "a-v", "s-v" | "v-a"> = { "v-s": "s-v", "a-v": "v-a" };

const KRUMM_GRUND: Record<"waagerecht" | "steigend" | "steiler" | "flacher", string> = {
  waagerecht: "Die Geschwindigkeit ist 0, das Auto steht. Der Weg bleibt gleich, der Graph ist waagerecht.",
  steigend: "Die Geschwindigkeit bleibt gleich und ist positiv. Der Weg nimmt gleichmäßig zu, der Graph ist eine steigende Gerade.",
  steiler: "Die Geschwindigkeit nimmt zu. Der Weg wächst immer schneller, die Steigung des Graphen nimmt zu: gekrümmt, immer steiler.",
  flacher: "Die Geschwindigkeit nimmt ab, ist aber noch positiv. Der Weg wächst immer langsamer, die Steigung des Graphen nimmt ab: gekrümmt, immer flacher.",
};
const KRUMM_KURZ: Record<"waagerecht" | "steigend" | "steiler" | "flacher", string> = {
  waagerecht: "Hier steht das Auto, der Weg bleibt gleich.",
  steigend: "Hier ist die Geschwindigkeit konstant positiv, der Weg wächst gleichmäßig.",
  steiler: "Hier nimmt die Geschwindigkeit zu, der Weg wächst immer schneller.",
  flacher: "Hier nimmt die Geschwindigkeit ab, der Weg wächst immer langsamer.",
};
const KRUMM_FALSCH: Partial<Record<Art, string>> = {
  waagerecht: "Waagerecht hieße, die Geschwindigkeit ist 0, dann bliebe der Weg gleich.",
  steigend: "Eine steigende Gerade hieße, die Geschwindigkeit ist konstant positiv.",
  fallend: "Eine fallende Gerade hieße, die Geschwindigkeit ist konstant negativ.",
  steiler: "Immer steiler hieße, die Geschwindigkeit nimmt zu.",
  flacher: "Immer flacher hieße, die Geschwindigkeit nimmt ab.",
};

// ---------------------------------------------------------------------------
// Daten würfeln (alles in ganzen Kästchen)

interface Szenario {
  /** Dauer je Abschnitt */
  d: number[];
  /** Steigung des Standes je Abschnitt (Kästchen Stand je Kästchen Zeit) */
  s: number[];
  /** Stand an den Abschnittsgrenzen (n + 1 Werte) */
  c: number[];
}

const between = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
const pick = <T,>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)]!;
const vorz = (v: number): Kind => (v === 0 ? "waagerecht" : v > 0 ? "steigend" : "fallend");

function wuerfeln(typ: "fahrt" | "beschleunigung", stufe: Level, n: number, krumm: boolean, rng: Rng): Szenario {
  for (let versuch = 0; versuch < 500; versuch++) {
    const d = Array.from({ length: n }, () => between(rng, 1, 3));
    const pool = typ === "fahrt" ? (stufe === 3 ? [-2, -1, 0, 1, 2, 3] : [0, 1, 2, 3]) : (stufe === 3 ? [-2, -1, 0, 1, 2] : [-1, 0, 1, 2]);
    const s = Array.from({ length: n }, () => pick(rng, pool));
    if (s.some((v, i) => i > 0 && v === s[i - 1])) continue;
    if (stufe >= 2 && !s.includes(0)) continue;
    // Stufe 1: mindestens zwei verschiedene Abschnittsarten im selben Diagramm (z. B. waagerecht und steigend)
    if (stufe === 1 && new Set(s.map((v) => Math.sign(v))).size < 2) continue;
    if (stufe === 3 && typ === "fahrt" && !s.some((v) => v < 0)) continue;
    const c = [typ === "beschleunigung" ? between(rng, 0, krumm ? 2 : 1) : 0];
    for (let i = 0; i < n; i++) c.push(c[i]! + s[i]! * d[i]!);
    if (typ === "beschleunigung" && c.some((v) => v < 0 || v > 8)) continue;
    if (typ === "fahrt" && c.some((v) => Math.abs(v) > 9)) continue;
    if (new Set(c).size < 2) continue;
    return { d, s, c };
  }
  throw new Error("diagramm-umwandeln: keine passenden Abschnitte gefunden");
}

// ---------------------------------------------------------------------------
// Grafik-Kärtchen für die Arten

const karte = (art: Art): Content => {
  const base = { t: "coord", xMin: 0, xMax: 4, yMin: -2, yMax: 2, xLabel: "", yLabel: "", grid: false, yNumbers: false, xLabelEvery: 99 } as const;
  switch (art) {
    case "oberhalb": return { ...base, lines: [{ points: [[0.2, 1], [3.8, 1]] }] } as Content;
    case "auf": return { ...base, lines: [{ points: [[0.2, 0], [3.8, 0]] }] } as Content;
    case "unterhalb": return { ...base, lines: [{ points: [[0.2, -1], [3.8, -1]] }] } as Content;
    case "waagerecht": return { ...base, lines: [{ points: [[0.2, 0.8], [3.8, 0.8]] }] } as Content;
    case "steigend": return { ...base, lines: [{ points: [[0.2, -1.4], [3.8, 1.4]] }] } as Content;
    case "fallend": return { ...base, lines: [{ points: [[0.2, 1.4], [3.8, -1.4]] }] } as Content;
    case "steiler": return { ...base, graphs: [{ fn: "-1.5+0.19*x^2", domain: [0.1, 3.9] }] } as Content;
    case "flacher": return { ...base, graphs: [{ fn: "1.5-0.19*(4-x)^2", domain: [0.1, 3.9] }] } as Content;
  }
};

const abschnittsName = (i: number) => String.fromCharCode(65 + i);
/** „A und B“ bei zwei Abschnitten, „A bis C“ bei drei (nie „A bis B“ bei zwei Elementen) */
const abschnittsListe = (n: number) => {
  const namen = Array.from({ length: n }, (_, i) => abschnittsName(i));
  return n === 1 ? namen[0]! : n === 2 ? `${namen[0]} und ${namen[1]}` : `${namen[0]} bis ${namen[n - 1]}`;
};
const zl = (v: number) => zahlText(v, 4).replace("-", "−");

// ---------------------------------------------------------------------------
// Aufgabe

export function diagrammUmwandeln(spec: UmwandelnSpec, rng: Rng): UmwandelnAufgabe {
  const umkehr = spec.paar === "v-s" || spec.paar === "a-v";
  const krumm = !!spec.krumm && spec.paar === "v-s";
  const kf = KONF[krumm ? "v-a" : umkehr ? UMKEHR[spec.paar as "v-s" | "a-v"] : (spec.paar as "s-v" | "v-a" | "phi-u" | "q-i")];
  const ableitend = !umkehr && !krumm;
  const zeichnen = spec.stufe === 3 && !krumm;
  const n = spec.stufe === 1 ? 2 : 3;
  const sz = wuerfeln(krumm ? "beschleunigung" : kf.typ, spec.stufe, n, krumm, rng);
  const T = kf.tSchritt, R = kf.rSchritt, L = sauber(R * T);
  const rCells = sz.s.map((v) => v * kf.vz);

  const tGrenzen = sz.d.reduce<number[]>((acc, dd) => [...acc, acc[acc.length - 1]! + dd], [0]);
  const X = tGrenzen[n]! + 1;
  const tAt = (i: number) => sauber(tGrenzen[i]! * T);

  // Quelle und Ziel
  interface Seite { gr: Gr; schritt: number; cells: number[]; name: string }
  const stand: Seite = { gr: kf.stand, schritt: L, cells: sz.c, name: kf.diagrammStand };
  const rate: Seite = { gr: kf.rate, schritt: R, cells: rCells, name: kf.diagrammRate };
  const quelle: Seite = krumm ? { ...stand, name: "Geschwindigkeits-Zeit-Diagramm" } : ableitend ? stand : rate;
  const ziel: Seite = krumm ? { gr: { symbol: "s", name: "Weg", einheit: "m" }, schritt: L, cells: sz.c, name: "Zeit-Weg-Diagramm" } : ableitend ? rate : stand;
  const quelleIstZug = !umkehr || krumm;      // Quelle als Streckenzug (sonst Stufen)
  const zielIstZug = !ableitend;                // Ziel als Streckenzug (sonst Stufen); bei krumm nur zum Wählen

  const fenster = (cells: number[]) => {
    const lo = Math.min(0, ...cells), hi = Math.max(0, ...cells);
    return { min: lo < 0 ? Math.floor(lo) - 1 : 0, max: Math.ceil(hi) + 1 };
  };
  const koord = (seite: Seite, extra: Record<string, unknown>): Content => {
    const w = fenster(seite.cells);
    return {
      t: "coord", xMin: 0, xMax: sauber(X * T), xStep: T, xLabelEvery: T, yMin: sauber(w.min * seite.schritt), yMax: sauber(w.max * seite.schritt), yStep: seite.schritt, yLabelEvery: seite.schritt,
      xLabel: achsenName("t", "s"), yLabel: achsenName(seite.gr.symbol, seite.gr.einheit), ...extra,
    } as Content;
  };

  // Quelldiagramm mit Abschnitten A, B, C als Bänder
  const quellWerte: Pt[][] = quelleIstZug
    ? [Array.from({ length: n + 1 }, (_, i) => [tAt(i), sauber(sz.c[i]! * quelle.schritt)] as Pt)]
    : Array.from({ length: n }, (_, i) => [[tAt(i), sauber(rCells[i]! * R)], [tAt(i + 1), sauber(rCells[i]! * R)]] as Pt[]);
  const baender = (seite: Seite, mitName: boolean) => Array.from({ length: n }, (_, i) => ({
    points: [[tAt(i), sauber(fenster(seite.cells).min * seite.schritt)], [tAt(i + 1), sauber(fenster(seite.cells).min * seite.schritt)], [tAt(i + 1), sauber(fenster(seite.cells).max * seite.schritt)], [tAt(i), sauber(fenster(seite.cells).max * seite.schritt)]] as Pt[],
    ...(mitName ? { label: abschnittsName(i) } : {}), fill: false as const, color: "muted" as const,
  }));
  const quellDiagramm = (): Content => koord(quelle, { lines: quellWerte.map((points) => ({ points, dots: quelleIstZug })), polygons: baender(quelle, true) });

  // Arten je Abschnitt
  const arten: Art[] = sz.s.map((s, i) => {
    if (krumm) { const [v0, v1] = [sz.c[i]!, sz.c[i + 1]!]; return v0 === v1 ? (v0 === 0 ? "waagerecht" : "steigend") : v1 > v0 ? "steiler" : "flacher"; }
    if (ableitend) return rCells[i]! > 0 ? "oberhalb" : rCells[i]! < 0 ? "unterhalb" : "auf";
    return vorz(s);
  });
  const grund = (i: number): string => {
    if (krumm) return KRUMM_GRUND[arten[i] as "waagerecht" | "steigend" | "steiler" | "flacher"];
    return (ableitend ? kf.grundRate : kf.grundStand)[vorz(sz.s[i]!)];
  };
  /** ein Satz, was im Abschnitt stimmt (für die Rückmeldung) */
  const kurz = (i: number): string => {
    if (krumm) return KRUMM_KURZ[arten[i] as "waagerecht" | "steigend" | "steiler" | "flacher"];
    return (ableitend ? kf.kurzRate : kf.kurzStand)[vorz(sz.s[i]!)];
  };
  /** ein Satz, warum die gewählte Art nicht passt; nennt die gewählte Option */
  const falsch = (a: Art): string => {
    if (krumm) return KRUMM_FALSCH[a] ?? "";
    if (ableitend) {
      switch (a) {
        case "oberhalb": return `Oberhalb der Achse wäre die ${kf.rate.name} positiv.`;
        case "auf": return `Auf der Achse wäre die ${kf.rate.name} 0.`;
        case "unterhalb": return `Unterhalb der Achse wäre die ${kf.rate.name} negativ.`;
        case "steigend": return `Eine steigende Gerade hieße, die ${kf.rate.name} ändert sich innerhalb des Abschnitts.`;
        case "fallend": return `Eine fallende Gerade hieße, die ${kf.rate.name} ändert sich innerhalb des Abschnitts.`;
        default: return "";
      }
    }
    if (kf.rate.name === "Induktionsspannung") {
      switch (a) {
        case "waagerecht": return "Waagerecht hieße, der Fluss bleibt gleich, dann wäre die Spannung 0.";
        case "steigend": return "Steigend hieße, der Fluss nimmt zu, dann wäre die Spannung negativ.";
        case "fallend": return "Fallend hieße, der Fluss nimmt ab, dann wäre die Spannung positiv.";
        default: return "";
      }
    }
    switch (a) {
      case "waagerecht": return `Waagerecht hieße, die ${kf.rate.name} ist 0.`;
      case "steigend": return `Steigend hieße, die ${kf.rate.name} ist positiv.`;
      case "fallend": return `Fallend hieße, die ${kf.rate.name} ist negativ.`;
      default: return "";
    }
  };
  /** Rückmeldung zu einer falschen Wahl: erst was im Abschnitt stimmt, dann der Grund gegen die gewählte Art */
  const wahlGrund = (i: number, gewaehlt: Art) => `Abschnitt ${abschnittsName(i)}: ${kurz(i)} ${falsch(gewaehlt)}`;
  const optionen = (): Art[] => {
    if (krumm) return ["waagerecht", "steigend", "fallend", "steiler", "flacher"];
    if (ableitend) return spec.stufe === 1 ? ["oberhalb", "auf", "unterhalb"] : ["oberhalb", "auf", "unterhalb", "steigend", "fallend"];
    return ["waagerecht", "steigend", "fallend"];
  };
  const alleGruende = () => arten.map((a, i) => `Abschnitt ${abschnittsName(i)}: ${ART_NAME[a]}. ${grund(i)}`).join(" ");
  /** Lösungsweg mit einer Zeile je Abschnitt */
  const abschnittsWeg = (): WorkedLine[] => arten.map((a, i) => ({ title: `Abschnitt ${abschnittsName(i)}`, text: `${ART_NAME[a]}. ${grund(i)}` }));

  const start = !ableitend && !krumm && sz.c[0] !== 0 ? `Zu Beginn ist ${groesseMath(zl(sz.c[0]! * L), kf.stand.einheit, kf.stand.symbol)}.` : "";
  // Im Auswahlmodus gehört der Startwert in den dritten Satz (sonst wären es vier); beim Zeichnen steht er im Auftrag.
  const startImIntro = !zeichnen && start ? `; ${start.charAt(0).toLowerCase()}${start.slice(1, -1)}` : "";
  const intro: Content[] = [{ t: "text", parts: [`${kf.situation} Das ${quelle.name} zeigt den Verlauf${startImIntro}.`] }];
  const steps: Step[] = [];

  if (!zeichnen) {
    const opts = shuffled(rng, optionen());
    const content: Content[] = [quellDiagramm()];
    for (let i = 0; i < n; i++) {
      const richtig = arten[i]!;
      content.push({ t: "text", parts: [`Abschnitt ${abschnittsName(i)}: Wie verläuft der Graph im ${ziel.name}?`] });
      content.push({
        t: "choice", options: opts.map((o) => ART_NAME[o]), answer: [opts.indexOf(richtig)], cards: opts.map(karte),
        mistakes: opts.flatMap((o, option) => (o === richtig ? [] : [{ option, message: wahlGrund(i, o) }])),
      } as Content);
    }
    steps.push({
      instruction: `Das ${quelle.name} ist in die Abschnitte ${abschnittsListe(n)} geteilt. Wähle für jeden Abschnitt, wie der Graph im ${ziel.name} verläuft.`,
      content,
      hint: krumm
        ? "Schau in jedem Abschnitt auf die Geschwindigkeit: Steht das Auto, fährt es gleichmäßig, wird es schneller oder wird es langsamer? Was bedeutet das für die Steigung des Zeit-Weg-Graphen?"
        : ableitend
          ? kf.rate.name === "Induktionsspannung"
            ? "Schau in jedem Abschnitt auf die Steigung des Flusses. Welches Vorzeichen hat sie, und welches Vorzeichen bekommt die Spannung durch das Minuszeichen im Induktionsgesetz?"
            : "Schau in jedem Abschnitt auf die Steigung des Graphen im oberen Diagramm. Ist der Graph waagerecht, steigt er oder fällt er?"
          : "Schau in jedem Abschnitt auf den Wert im oberen Diagramm: Ist er 0, positiv oder negativ, und was heißt das für die Steigung des gesuchten Graphen?",
      explanation: alleGruende(),
      worked: abschnittsWeg(),
    });
    return { intro, steps, dauern: sz.d, arten: arten.map((a) => ART_NAME[a]), loesung: [], zeichnen };
  }

  // ---- Zeichnen: Anfasser an den Abschnittsgrenzen, nur die Höhe wird gesetzt
  const steigungsWerte = sz.s.map((_, i) => sauber(rCells[i]! * R));
  const rateEinheiten = (): string[] => {
    switch (kf.rate.einheit) {
      case "m/s": return ["m/s", "km/h", "m"];
      case "m/s²": return ["m/s²", "m/s"];
      case "mV": return ["mV", "V", "mWb"];
      case "mA": return ["mA", "A", "mC"];
      default: return [kf.rate.einheit, kf.stand.einheit];
    }
  };
  const steigungsGap = (i: number): Content => ({
    t: "groesse",
    draw: { gap: "groesse", answer: steigungsWerte[i]!, unit: kf.rate.einheit, unitMode: "any", relTolerance: 0.02, label: `Abschnitt ${abschnittsName(i)}`, units: rateEinheiten() },
  } as Content);
  const steigungsWeg = (): WorkedLine[] => Array.from({ length: n }, (_, i) => {
    const dy = sauber(sz.s[i]! * sz.d[i]! * L);
    const dt = sauber(sz.d[i]! * T);
    const num = sauber(kf.vz * dy);
    return {
      title: `Abschnitt ${abschnittsName(i)}`,
      text: kf.rate.name === "Induktionsspannung"
        ? `Die Höhe im ${quelle.name} ändert sich um ${groesseMath(zl(dy), kf.stand.einheit)}, die Zeit um ${groesseMath(zl(dt), "s")}. Wegen des Minuszeichens im Induktionsgesetz zählt die Änderung mit umgekehrtem Vorzeichen.`
        : `Die Höhe im ${quelle.name} ändert sich um ${groesseMath(zl(dy), kf.stand.einheit)}, die Zeit um ${groesseMath(zl(dt), "s")}.`,
      math: `${symbolLatex(kf.rate.symbol)} = \\frac{${zl(num).replace(",", "{,}")}\\,${einheitTex(kf.stand.einheit)}}{${zl(dt).replace(",", "{,}")}\\,${einheitTex("s")}} = ${zl(steigungsWerte[i]!).replace(",", "{,}")}\\,${einheitTex(kf.rate.einheit)}`,
    };
  });
  const steigungsErklaerung = steigungsWerte.map((v, i) => `Abschnitt ${abschnittsName(i)}: ${groesseMath(zl(v), kf.rate.einheit, kf.rate.symbol)}`).join(" ");

  if (ableitend) {
    const steigungsInhalt: Content[] = [quellDiagramm()];
    for (let i = 0; i < n; i++) steigungsInhalt.push(steigungsGap(i));
    steps.push({
      instruction: `Lies in jedem Abschnitt die Steigung des Graphen im ${quelle.name} ab. Rechne sie in den Wert für das ${ziel.name} um.`,
      content: steigungsInhalt,
      hint: kf.rate.name === "Induktionsspannung"
        ? "Wie viel ändert sich der Fluss, wenn du ein Kästchen nach rechts gehst? Welches Vorzeichen bekommt die Spannung durch das Minuszeichen im Induktionsgesetz?"
        : "Wie viel ändert sich die Höhe im oberen Diagramm, wenn du ein Kästchen nach rechts gehst? Welche Einheit hat der Quotient aus Höhe und Zeit?",
      explanation: steigungsErklaerung,
      worked: steigungsWeg(),
    });
  }

  const zielPunkte: Pt[] = zielIstZug
    ? Array.from({ length: n + 1 }, (_, i) => [tAt(i), sauber(sz.c[i]! * ziel.schritt)] as Pt)
    : Array.from({ length: n }, (_, i) => [[tAt(i), sauber(rCells[i]! * R)], [tAt(i + 1), sauber(rCells[i]! * R)]] as Pt[]).flat();
  const gap: CurveGap = {
    gap: "curve", kind: "poly", answer: { pts: zielPunkte }, xs: zielPunkte.map((p) => p[0]), points: zielPunkte, linear: zielIstZug ? "verbunden" : "abschnitte",
    abschnitte: arten.map((_, i) => ({ name: `Abschnitt ${abschnittsName(i)}`, falsch: grund(i) })),
    tolerance: 1e-6, snap: 1, snapY: ziel.schritt,
  };
  steps.push({
    instruction: `Zeichne das ${ziel.name} zum ${quelle.name}. ${zielIstZug ? "Setze die Punkte an den Grenzen der Abschnitte, du bestimmst nur die Höhe; die Strecken zeichnen sich selbst." : "Setze in jedem Abschnitt zwei Punkte, Anfang und Ende; du bestimmst nur die Höhe, die Stelle auf der waagerechten Achse ist festgelegt."}${start ? " " + start : ""}`,
    content: [quellDiagramm(), koord(ziel, { draw: [gap], polygons: baender(ziel, false) })],
    hint: ableitend
      ? kf.rate.name === "Induktionsspannung"
        ? "Trage die berechneten Werte als Höhe ein. Welches Vorzeichen hat die Spannung in jedem Abschnitt, und wie hoch liegt der Graph dann?"
        : "Trage die berechneten Werte als Höhe ein. Wo beginnt der Graph, und wie hoch liegt er in jedem Abschnitt?"
      : "Schau in jedem Abschnitt auf die Höhe im oberen Diagramm: Sie sagt, wie schnell sich der gesuchte Graph ändert. Wo beginnt der Graph, und wie hoch liegt er nach jedem Abschnitt?",
    explanation: alleGruende(),
    worked: abschnittsWeg(),
  });
  return { intro, steps, dauern: sz.d, arten: arten.map((a) => ART_NAME[a]), loesung: zielPunkte, zeichnen };
}
