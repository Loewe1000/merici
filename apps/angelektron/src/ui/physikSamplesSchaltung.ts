// Beispiele für die Zeichenformate „schaltplan“ (bauen, lesen, stellen, Werte) und „strahlengang“ (Entwickler-Vorschau #/dev und Selbsttest
// „beispiele“). Noch keine Katalog-Blöcke; die Aufgaben stehen hier, bis die Kataloge sie nutzen.
import type { Content, SchaltAufbau, SchaltDraht, SchaltFest, SchaltGap, SchaltPlatz, SchaltTeil, Step, StrahlGap } from "../content";
import type { SampleSpec } from "@schule/luecken/src/ui/devSamples";
import { nameMath, werteAufgabe } from "../content/physik/schaltplan";
import { brechungAufgabe, grenzwinkel, linsenAufgabe, lochkameraAufgabe, schattenAufgabe, spiegelAufgabe, type StrahlAufgabe } from "../content/physik/strahlen";
import { einheitTex } from "../content/physik/formelLatex";
import { deZahl } from "../content/physik/skalaGeo";

const step = (instruction: string, content: Content[], hint: string, explanation: string): Step => ({ instruction, content, hint, explanation });
type Dreh = 0 | 90 | 180 | 270;
const T = (art: SchaltFest["art"], x: number, y: number, dreh: Dreh = 0, extra: Partial<SchaltTeil> = {}): SchaltFest => ({ art, x, y, dreh, ...extra });
const P = (x: number, y: number, dreh: Dreh = 0): SchaltPlatz => ({ x, y, dreh });
const n = nameMath;
/** Größe gesetzt: "6 V" */
const gr = (zahl: string, einheit: string) => `$${zahl}\\,${einheitTex(einheit)}$`;
const LEER = (breite: number, hoehe: number): SchaltAufbau => ({ breite, hoehe });
const bauen = (breite: number, hoehe: number, leiste: SchaltTeil[], rest: Partial<SchaltGap> & Pick<SchaltGap, "loesung">, fest?: { fest: SchaltFest[]; drahte: SchaltDraht[] }): SchaltGap =>
  ({ gap: "schaltplan", modus: "bauen", aufbau: { ...LEER(breite, hoehe), ...(fest ?? {}) }, leiste, ...rest });

// ---------------------------------------------------------------------------
// Bauen

const LAMPE_MIT_SCHALTER: SampleSpec = {
  name: "Schaltplan bauen: Lampe mit Schalter (Stromkreis)",
  steps: [
    step(`Baue einen Stromkreis: Die Batterie ${n("B")} versorgt die Lampe ${n("L")}. Mit dem Schalter ${n("S")} schaltest du die Lampe an und aus. Setze die Bauteile aus der Leiste ins Raster und verbinde sie.`, [
      {
        t: "schaltplan",
        draw: bauen(7, 3, [{ art: "quelle", name: "B" }, { art: "schalter", name: "S" }, { art: "lampe", name: "L" }], {
          szenarien: [{ schalter: { S: 1 }, leuchtet: ["L"] }, { schalter: { S: 0 }, leuchtet: [] }],
          loesung: { teile: [P(0, 0, 90), P(2, 0), P(6, 0, 90)], drahte: [[0, 0, 1, 0], [1, 1, 2, 0], [2, 1, 0, 1]] },
        }),
      },
    ], "Der Strom fließt in einem Kreis: von der Batterie über den Schalter und die Lampe zurück zur Batterie.", "Der Stromkreis ist geschlossen, wenn du den Schalter schließt. Dann fließt Strom durch die Lampe und sie leuchtet. Bei offenem Schalter ist der Kreis unterbrochen."),
  ],
};

const REIHE: SampleSpec = {
  name: "Schaltplan bauen: zwei Lampen in Reihe",
  steps: [
    step(`Baue eine Reihenschaltung: Die Lampen ${n("L_1")} und ${n("L_2")} liegen hintereinander im selben Stromkreis. Der Schalter ${n("S")} schaltet beide zusammen.`, [
      {
        t: "schaltplan",
        draw: bauen(8, 3, [{ art: "quelle", name: "B" }, { art: "schalter", name: "S" }, { art: "lampe", name: "L_1" }, { art: "lampe", name: "L_2" }], {
          struktur: [{ art: "reihe", a: "L_1", b: "L_2" }],
          szenarien: [{ schalter: { S: 1 }, leuchtet: ["L_1", "L_2"] }, { schalter: { S: 0 }, leuchtet: [] }, { schalter: { S: 1 }, weg: ["L_1"], leuchtet: [] }],
          loesung: { teile: [P(0, 0, 90), P(2, 0), P(5, 0), P(4, 2)], drahte: [[0, 0, 1, 0], [1, 1, 2, 0], [2, 1, 3, 1], [3, 0, 0, 1]] },
        }),
      },
    ], "In einer Reihenschaltung fließt der Strom nacheinander durch beide Lampen. Es gibt nur einen Weg.", "Beide Lampen liegen im selben Kreis. Dreht man eine heraus, ist der Kreis unterbrochen und auch die andere geht aus."),
  ],
};

const PARALLEL: SampleSpec = {
  name: "Schaltplan bauen: zwei Lampen parallel",
  steps: [
    step(`Baue eine Parallelschaltung: Jede der Lampen ${n("L_1")} und ${n("L_2")} hat einen eigenen Weg zur Batterie. Der Schalter ${n("S")} schaltet beide zusammen.`, [
      {
        t: "schaltplan",
        draw: bauen(8, 3, [{ art: "quelle", name: "B" }, { art: "schalter", name: "S" }, { art: "lampe", name: "L_1" }, { art: "lampe", name: "L_2" }], {
          struktur: [{ art: "parallel", a: "L_1", b: "L_2" }],
          szenarien: [{ schalter: { S: 1 }, leuchtet: ["L_1", "L_2"] }, { schalter: { S: 0 }, leuchtet: [] }, { schalter: { S: 1 }, weg: ["L_1"], leuchtet: ["L_2"] }, { schalter: { S: 1 }, weg: ["L_2"], leuchtet: ["L_1"] }],
          loesung: { teile: [P(0, 0, 90), P(1, 0), P(4, 0, 90), P(7, 0, 90)], drahte: [[0, 0, 1, 0], [1, 1, 2, 0], [2, 0, 3, 0], [0, 1, 2, 1], [2, 1, 3, 1]] },
        }),
      },
    ], "Bei einer Parallelschaltung teilt sich der Weg: Beide Lampen hängen mit beiden Seiten an der Batterie.", "Jede Lampe hat ihren eigenen Stromkreis. Dreht man eine heraus, leuchtet die andere weiter."),
  ],
};

const UND_ODER: SampleSpec = {
  name: "Schaltplan bauen: UND-Schaltung und ODER-Schaltung (zwei Schalter)",
  steps: [
    step(`UND-Schaltung: Die Lampe ${n("L")} soll nur leuchten, wenn ${n("S_1")} und ${n("S_2")} beide geschlossen sind. Baue die Schaltung.`, [
      {
        t: "schaltplan",
        draw: bauen(8, 3, [{ art: "quelle", name: "B" }, { art: "schalter", name: "S_1" }, { art: "schalter", name: "S_2" }, { art: "lampe", name: "L" }], {
          szenarien: [
            { schalter: { S_1: 1, S_2: 1 }, leuchtet: ["L"] }, { schalter: { S_1: 1, S_2: 0 }, leuchtet: [] },
            { schalter: { S_1: 0, S_2: 1 }, leuchtet: [] }, { schalter: { S_1: 0, S_2: 0 }, leuchtet: [] },
          ],
          loesung: { teile: [P(0, 0, 90), P(2, 0), P(5, 0), P(3, 2)], drahte: [[0, 0, 1, 0], [1, 1, 2, 0], [2, 1, 3, 1], [3, 0, 0, 1]] },
        }),
      },
    ], "Beide Schalter müssen zugleich geschlossen sein: Das gelingt, wenn sie hintereinander im Stromkreis liegen.", "Liegen die Schalter in Reihe, unterbricht jeder offene Schalter den ganzen Stromkreis."),
    step(`ODER-Schaltung: Die Lampe ${n("L")} soll leuchten, wenn ${n("S_1")} oder ${n("S_2")} (oder beide) geschlossen sind. Baue die Schaltung.`, [
      {
        t: "schaltplan",
        draw: bauen(7, 3, [{ art: "quelle", name: "B" }, { art: "schalter", name: "S_1" }, { art: "schalter", name: "S_2" }, { art: "lampe", name: "L" }], {
          struktur: [{ art: "parallel", a: "S_1", b: "S_2" }],
          szenarien: [
            { schalter: { S_1: 1, S_2: 1 }, leuchtet: ["L"] }, { schalter: { S_1: 1, S_2: 0 }, leuchtet: ["L"] },
            { schalter: { S_1: 0, S_2: 1 }, leuchtet: ["L"] }, { schalter: { S_1: 0, S_2: 0 }, leuchtet: [] },
          ],
          loesung: { teile: [P(0, 0, 90), P(2, 0), P(2, 1), P(6, 0, 90)], drahte: [[0, 0, 1, 0], [0, 0, 2, 0], [1, 1, 3, 0], [2, 1, 3, 0], [3, 1, 0, 1]] },
        }),
      },
    ], "Jeder Schalter braucht seinen eigenen Weg zur Lampe. Die zwei Wege laufen vor der Lampe zusammen.", "Liegen die Schalter parallel, genügt ein geschlossener Schalter für einen geschlossenen Stromkreis."),
  ],
};

const WECHSEL: SampleSpec = {
  name: "Schaltplan bauen: Wechselschaltung (Treppenhaus)",
  steps: [
    step(`Wechselschaltung: Die Lampe ${n("L")} im Treppenhaus soll sich von oben und von unten schalten lassen. Mit jedem der Wechselschalter ${n("W_1")} und ${n("W_2")} soll man sie an- und ausschalten können, egal wie der andere steht. Baue die Schaltung.`, [
      {
        t: "schaltplan",
        draw: bauen(9, 5, [{ art: "quelle", name: "B" }, { art: "wechsler", name: "W_1" }, { art: "wechsler", name: "W_2" }, { art: "lampe", name: "L" }], {
          struktur: [{ art: "wechsel", a: "W_1", b: "W_2", lampe: "L" }],
          loesung: { teile: [P(0, 1, 90), P(2, 1), P(8, 3, 180), P(4, 4)], drahte: [[0, 0, 1, 0], [1, 1, 2, 2], [1, 2, 2, 1], [2, 0, 3, 1], [3, 0, 0, 1]] },
        }),
      },
    ], "Ein Wechselschalter hat drei Klemmen: Die Mitte führt zur Batterie bzw. zur Lampe, die zwei anderen zum zweiten Schalter.", "Zwischen den beiden Wechselschaltern gibt es zwei Leitungen. Je nach Stellung der Schalter ist der Weg geschlossen oder nicht. Jedes Umlegen unterbricht oder schließt ihn."),
  ],
};

const MESSGERAETE: SampleSpec = {
  name: "Schaltplan bauen: Strommesser und Spannungsmesser richtig einbauen",
  steps: [
    step(`In der Schaltung fehlen noch zwei Messgeräte. Baue den Strommesser ${n("A")} so ein, dass er den Strom durch die Lampe ${n("L_1")} misst, und den Spannungsmesser ${n("V")} so, dass er die Spannung an der Lampe ${n("L_2")} misst.`, [
      {
        t: "schaltplan",
        draw: bauen(9, 4, [{ art: "strommesser", name: "A" }, { art: "spannungsmesser", name: "V" }], {
          struktur: [{ art: "reihe", a: "A", b: "L_1" }, { art: "parallel", a: "V", b: "L_2" }],
          szenarien: [{ leuchtet: ["L_1", "L_2"] }],
          loesung: { teile: [P(5, 1), P(5, 2)], drahte: [[1, 1, 3, 0], [3, 1, 2, 0], [4, 0, 2, 0], [4, 1, 2, 1]] },
        }, {
          fest: [T("quelle", 0, 1, 90, { name: "B" }), T("lampe", 2, 1, 0, { name: "L_1" }), T("lampe", 8, 1, 90, { name: "L_2" })],
          drahte: [[0, 0, 1, 0], [0, 1, 2, 1]],
        }),
      },
    ], "Ein Strommesser wird in die Leitung eingebaut, der Strom fließt durch ihn hindurch. Ein Spannungsmesser wird an beiden Seiten der Lampe angeschlossen.", "Der Strommesser liegt in Reihe mit der Lampe, der Spannungsmesser parallel zur Lampe."),
  ],
};

const LED: SampleSpec = {
  name: "Schaltplan bauen: LED mit Vorwiderstand (Durchlassrichtung)",
  steps: [
    step(`Baue die Schaltung: Die LED ${n("D_1")} leuchtet nur in Durchlassrichtung (der Strom fließt von der Anode zur Kathode). Der Widerstand ${n("R")} schützt sie vor zu viel Strom. Der Pluspol der Batterie liegt links oben.`, [
      {
        t: "schaltplan",
        draw: bauen(7, 3, [{ art: "quelle", name: "B" }, { art: "widerstand", name: "R", wert: 150 }, { art: "led", name: "D_1" }], {
          struktur: [{ art: "reihe", a: "R", b: "D_1" }],
          szenarien: [{ leuchtet: ["D_1"] }],
          loesung: { teile: [P(0, 0, 90), P(2, 0), P(6, 0, 90)], drahte: [[0, 0, 1, 0], [1, 1, 2, 0], [2, 1, 0, 1]] },
        }),
      },
    ], "Das Dreieck der Diode zeigt in die Richtung, in die der Strom fließen darf. Er fließt vom Pluspol der Batterie aus.", "Die LED leuchtet, wenn der Strom in Durchlassrichtung fließt. Der Widerstand begrenzt den Strom, sonst würde die LED kaputtgehen."),
  ],
};

// ---------------------------------------------------------------------------
// Lesen und Stellen

/** Zwei Zweige parallel, in jedem ein Schalter vor der Lampe */
const ZWEI_ZWEIGE = (s1: boolean, s2: boolean, weg2 = false): { fest: SchaltFest[]; drahte: SchaltDraht[] } => ({
  fest: [
    T("quelle", 0, 3, 90, { name: "B" }), T("knoten", 0, 0, 0, { name: "K" }),
    T("schalter", 3, 0, 90, { name: "S_1", zu: s1 }), T("lampe", 3, 3, 90, { name: "L_1" }),
    T("schalter", 6, 0, 90, { name: "S_2", zu: s2 }), T("lampe", 6, 3, 90, { name: "L_2", weg: weg2 }),
  ],
  drahte: [[0, 0, 1, 0], [1, 0, 2, 0], [2, 0, 4, 0], [2, 1, 3, 0], [4, 1, 5, 0], [0, 1, 3, 1], [3, 1, 5, 1]],
});

const lesenGap = (breite: number, hoehe: number, a: { fest: SchaltFest[]; drahte: SchaltDraht[] }): SchaltGap => ({ gap: "schaltplan", modus: "lesen", aufbau: { ...LEER(breite, hoehe), ...a } });

const LESEN: SampleSpec = {
  name: "Schaltplan lesen: Welche Lampen leuchten? (Schalter, herausgedrehte Lampe, Kurzschluss, Wechselschaltung)",
  steps: [
    step(`Der Schalter ${n("S_1")} ist geschlossen, der Schalter ${n("S_2")} ist offen. Welche Lampe leuchtet? Tippe sie an.`, [
      { t: "schaltplan", draw: lesenGap(7, 6, ZWEI_ZWEIGE(true, false)) },
    ], "Verfolge mit dem Finger den Weg des Stroms vom Pluspol der Batterie. Jeder Zweig hat seinen eigenen Schalter.", "Der Zweig mit dem geschlossenen Schalter ist ein geschlossener Stromkreis, dort leuchtet die Lampe. Im anderen Zweig ist der Kreis am offenen Schalter unterbrochen."),
    step(`Die Lampe ${n("L_2")} ist herausgedreht, der Schalter ${n("S")} ist geschlossen. Die Lampen liegen in Reihe. Welche Lampe leuchtet?`, [
      {
        t: "schaltplan",
        draw: lesenGap(8, 3, {
          fest: [T("quelle", 0, 0, 90, { name: "B" }), T("schalter", 2, 0, 0, { name: "S", zu: true }), T("lampe", 5, 0, 0, { name: "L_1" }), T("lampe", 4, 2, 0, { name: "L_2", weg: true })],
          drahte: [[0, 0, 1, 0], [1, 1, 2, 0], [2, 1, 3, 1], [3, 0, 0, 1]],
        }),
      },
    ], "In einer Reihenschaltung gibt es nur einen Weg. Was passiert, wenn an einer Stelle ein Bauteil fehlt?", "Die herausgedrehte Lampe unterbricht den einzigen Stromkreis. Deshalb leuchtet keine der Lampen."),
    step(`Hier ist der Schalter ${n("S")} geschlossen. Die Lampe ${n("L")} und der Schalter liegen beide direkt an der Batterie. Leuchtet die Lampe?`, [
      {
        t: "schaltplan",
        draw: lesenGap(7, 3, {
          fest: [T("quelle", 0, 0, 90, { name: "B" }), T("schalter", 3, 0, 90, { name: "S", zu: true }), T("lampe", 6, 0, 90, { name: "L" })],
          drahte: [[0, 0, 1, 0], [1, 0, 2, 0], [0, 1, 1, 1], [1, 1, 2, 1]],
        }),
      },
    ], "Der Strom sucht sich den Weg mit dem kleinsten Widerstand. Welchen Widerstand hat ein geschlossener Schalter?", "Der geschlossene Schalter ist ein Weg ganz ohne Widerstand direkt von Plus nach Minus. Das ist ein Kurzschluss: Die Lampe bekommt keinen Strom, die Leitungen würden heiß."),
    step(`Bei der Wechselschaltung steht ${n("W_1")} oben und ${n("W_2")} oben. Leuchtet die Lampe ${n("L")}?`, [
      {
        t: "schaltplan",
        draw: lesenGap(9, 5, {
          fest: [T("quelle", 0, 1, 90, { name: "B" }), T("wechsler", 2, 1, 0, { name: "W_1", stellung: 0 }), T("wechsler", 8, 3, 180, { name: "W_2", stellung: 0 }), T("lampe", 4, 4, 0, { name: "L" })],
          drahte: [[0, 0, 1, 0], [1, 1, 2, 2], [1, 2, 2, 1], [2, 0, 3, 1], [3, 0, 0, 1]],
        }),
      },
    ], "Verfolge den Weg vom Pluspol: Wohin führt die Mitte des ersten Wechselschalters, wenn er oben steht?", `Der Strom geht von ${n("W_1")} oben zur unteren Klemme von ${n("W_2")} (die Leitungen kreuzen sich). Dort ist ${n("W_2")} nicht angeschlossen, also ist der Stromkreis offen und die Lampe bleibt dunkel.`),
  ],
};

const STELLEN: SampleSpec = {
  name: "Schaltplan lesen: Schalter umlegen und Lampe herausdrehen",
  steps: [
    step(`Jetzt leuchtet die Lampe ${n("L_1")}. Lege die Schalter so um, dass nur die Lampe ${n("L_2")} leuchtet. Tippe dazu auf die Schalter.`, [
      { t: "schaltplan", draw: { ...lesenGap(7, 6, ZWEI_ZWEIGE(true, false)), modus: "stellen", soll: ["L_2"] } },
    ], "Jede Lampe hat einen eigenen Schalter. Welche Schalter müssen geschlossen sein?", `Für ${n("L_2")} muss ${n("S_2")} geschlossen sein, und ${n("S_1")} muss offen sein, damit ${n("L_1")} ausgeht.`),
    step(`Beide Schalter sind geschlossen, beide Lampen leuchten. Mache die Lampe ${n("L_1")} dunkel, ohne einen Schalter umzulegen. Wie geht das?`, [
      { t: "schaltplan", draw: { ...lesenGap(7, 6, ZWEI_ZWEIGE(true, true)), modus: "stellen", soll: ["L_2"], nur: "lampen" } },
    ], "Tippe auf die Lampe, die du herausdrehen möchtest.", "Die herausgedrehte Lampe unterbricht nur ihren eigenen Zweig. Die andere Lampe leuchtet weiter, weil die Zweige parallel liegen."),
  ],
};

// ---------------------------------------------------------------------------
// Werte (Knoten- und Maschenregel, ohmsches Gesetz)

const REIHE_WERTE_AUFBAU: SchaltAufbau = {
  breite: 7, hoehe: 3,
  fest: [T("quelle", 0, 0, 90, { name: "B", wert: 6 }), T("widerstand", 2, 0, 0, { name: "R_1", wert: 20 }), T("widerstand", 5, 0, 0, { name: "R_2", wert: 40 })],
  drahte: [[0, 0, 1, 0], [1, 1, 2, 0], [2, 1, 0, 1]],
  marken: [],
};
const PARALLEL_WERTE_AUFBAU: SchaltAufbau = {
  breite: 7, hoehe: 3,
  fest: [T("quelle", 0, 0, 90, { name: "B", wert: 6 }), T("widerstand", 3, 0, 90, { name: "R_1", wert: 30 }), T("widerstand", 6, 0, 90, { name: "R_2", wert: 60 })],
  drahte: [[0, 0, 1, 0], [1, 0, 2, 0], [0, 1, 1, 1], [1, 1, 2, 1]],
};
const mitR = (a: SchaltAufbau, r: [number, string][]): SchaltAufbau => ({ ...a, marken: [...(a.marken ?? []), ...r.map(([teil, wert]) => ({ teil, symbol: `R_${teil}`, wert }))] });

const werteStep = (instruction: string, w: ReturnType<typeof werteAufgabe>, hint: string, explanation: string): Step =>
  step(instruction, [{ t: "schaltplan", aufbau: w.aufbau }, ...w.gaps.map((draw) => ({ t: "groesse" as const, draw }))], hint, explanation);

const WERTE_REIHE = werteAufgabe(mitR(REIHE_WERTE_AUFBAU, [[1, "20 Ω"], [2, "40 Ω"]]), [["B", "U"], ["R_1", "U"]], [["R_2", "U"], ["R_1", "I"]]);
const WERTE_PARALLEL = werteAufgabe(mitR(PARALLEL_WERTE_AUFBAU, [[1, "30 Ω"], [2, "60 Ω"]]), [["B", "U"], ["R_1", "I"], ["R_2", "I"]], [["B", "I"], ["R_2", "U"]]);

const WERTE: SampleSpec = {
  name: "Schaltplan Werte: fehlende Stromstärken und Spannungen (Knoten- und Maschenregel, ohmsches Gesetz)",
  steps: [
    werteStep(`Zwei Widerstände liegen in Reihe an einer Batterie. Die Batteriespannung ist ${gr("6", "V")}, am Widerstand ${n("R_1")} liegt ${gr("2", "V")}. Wie groß ist die Spannung ${n("U_2")} am Widerstand ${n("R_2")}? Wie groß ist die Stromstärke ${n("I_1")} durch ${n("R_1")}?`, WERTE_REIHE,
      `In einer Reihenschaltung ergeben die Teilspannungen zusammen die Batteriespannung (Maschenregel). Für den Strom gilt $I = \\frac{U}{R}$.`,
      `Maschenregel: ${gr("6", "V")} − ${gr("2", "V")} = ${gr("4", "V")}. Ohmsches Gesetz: $I_{1} = \\frac{2\\,\\mathsf{V}}{20\\,\\Omega} = 0{,}1\\,\\mathsf{A}$.`),
    werteStep(`Zwei Widerstände liegen parallel an der Batterie (${gr("6", "V")}). Durch ${n("R_1")} fließt ${gr("0,2", "A")}, durch ${n("R_2")} fließt ${gr("0,1", "A")}. Wie groß ist die Stromstärke ${n("I_q")} durch die Batterie? Wie groß ist die Spannung ${n("U_2")} an ${n("R_2")}?`, WERTE_PARALLEL,
      "An einer Verzweigung teilt sich der Strom auf (Knotenregel). Bei parallelen Widerständen liegt an jedem dieselbe Spannung.",
      `Knotenregel: ${gr("0,2", "A")} + ${gr("0,1", "A")} = ${gr("0,3", "A")}. Parallele Widerstände haben dieselbe Spannung wie die Batterie: ${gr("6", "V")}.`),
  ],
};

export const SCHALTPLAN_SAMPLE_SPECS: SampleSpec[] = [LAMPE_MIT_SCHALTER, REIHE, PARALLEL, UND_ODER, WECHSEL, MESSGERAETE, LED, LESEN, STELLEN, WERTE];

// ---------------------------------------------------------------------------
// Strahlengang

const sg = (instruction: string, a: StrahlAufgabe, hint: string, explanation: string, extra: Content[] = []): Step =>
  step(instruction, [{ t: "strahlengang", szene: a.szene, draw: a.draw }, ...extra], hint, explanation);
const winkelFeld = (answer: number, label: string): Content => ({ t: "groesse", draw: { gap: "groesse", answer, unit: "°", unitMode: "any", absTolerance: 2, label, units: ["°", "m", "s"] } });

const SPIEGEL: SampleSpec = {
  name: "Strahlengang zeichnen: Reflexion am ebenen Spiegel (Einfallslot, Reflexionsgesetz, Spiegelbild)",
  steps: [
    sg(`Ein Lichtstrahl von der Lampe ${n("S")} trifft im Punkt ${n("M")} auf den Spiegel. Das Einfallslot ist schon eingezeichnet. Zeichne den reflektierten Strahl. Tippe zuerst ${n("M")} an und dann einen Punkt auf dem Weg des Strahls.`,
      spiegelAufgabe({ alpha: 30, lot: "zeigen" }),
      "Der Winkel zwischen dem Strahl und dem Lot ist vor und nach dem Spiegel gleich groß.", "Einfallswinkel und Ausfallswinkel sind beide 30° groß. Einfallender und reflektierter Strahl liegen auf verschiedenen Seiten des Lotes."),
    sg(`Zeichne zuerst das Einfallslot im Punkt ${n("M")} (eine Gerade senkrecht zum Spiegel). Zeichne dann den reflektierten Strahl.`,
      spiegelAufgabe({ alpha: 40, lot: "zeichnen" }),
      "Das Lot steht senkrecht auf dem Spiegel. Du misst beide Winkel vom Lot aus.", "Das Lot ist senkrecht zum Spiegel. Einfallswinkel und Ausfallswinkel sind gleich: je 40°."),
    sg(`Der Spiegel ist gekippt. Zeichne das Lot und den reflektierten Strahl.`,
      spiegelAufgabe({ alpha: 25, spiegelWinkel: 20, lot: "zeichnen" }),
      "Das Lot steht senkrecht auf dem gekippten Spiegel, nicht senkrecht auf dem Blatt.", "Das Lot steht senkrecht auf dem Spiegel und kippt mit. Der Ausfallswinkel ist gleich dem Einfallswinkel, gemessen zum gekippten Lot."),
    sg(`Wo sieht man das Spiegelbild ${n("S′")} der Lampe? Zeichne den reflektierten Strahl und tippe dann das Spiegelbild hinter dem Spiegel an.`,
      spiegelAufgabe({ alpha: 35, lot: "zeigen", bild: true }),
      "Das Spiegelbild liegt genauso weit hinter dem Spiegel, wie der Gegenstand davor liegt, auf der Geraden senkrecht zum Spiegel.", "Man sieht das Bild dort, wo sich die rückwärtige Verlängerung des reflektierten Strahls mit der Senkrechten durch die Lampe trifft: genauso weit hinter dem Spiegel wie die Lampe davor."),
  ],
};

const bw = (n1: number, n2: number, a: number, nm1: string, nm2: string) => brechungAufgabe({ n1, n2, alpha: a, name1: nm1, name2: nm2 });
const BRECHUNG: SampleSpec = {
  name: "Strahlengang zeichnen: Brechung an der Grenzfläche (zum Lot hin, vom Lot weg, Totalreflexion)",
  steps: [
    sg(`Licht geht von Luft in Glas über. Der Einfallswinkel ist 50°. Zeichne den gebrochenen Strahl im Glas. Beginne im Punkt ${n("P")}.`,
      bw(1, 1.5, 50, "Luft", "Glas"),
      "Glas hat den größeren Brechungsindex als Luft. Wird der Strahl dann zum Lot hin oder vom Lot weg gebrochen?", "Beim Übergang in das optisch dichtere Glas wird der Strahl zum Lot hin gebrochen. Der Brechungswinkel ist etwa 31° (kleiner als 50°).",
      [winkelFeld(Math.round(bw(1, 1.5, 50, "Luft", "Glas").beta!), `$\\beta$ =`)]),
    sg(`Licht geht von Wasser in Luft über. Der Einfallswinkel ist 30°. Zeichne den gebrochenen Strahl in der Luft.`,
      bw(1.33, 1, 30, "Wasser", "Luft"),
      "Luft hat den kleineren Brechungsindex. Der Strahl wird vom Lot weg gebrochen: Der Winkel zum Lot wird größer.", "Beim Übergang in das optisch dünnere Medium wird der Strahl vom Lot weg gebrochen. Der Brechungswinkel ist etwa 42° (größer als 30°)."),
    sg(`Licht geht von Glas in Luft über. Der Einfallswinkel ist 55° und größer als der Grenzwinkel. Zeichne den weiteren Weg des Strahls.`,
      bw(1.5, 1, 55, "Glas", "Luft"),
      "Bei so großem Einfallswinkel verlässt das Licht das Glas nicht. Es gilt das Reflexionsgesetz.", `Der Grenzwinkel von Glas zu Luft ist etwa ${deZahl(Math.round(grenzwinkel(1.5, 1)!))}°. Bei größerem Einfallswinkel wird das Licht an der Grenzfläche vollständig zurückgeworfen (Totalreflexion).`),
  ],
};

const SCHATTEN: SampleSpec = {
  name: "Strahlengang zeichnen: Schatten (Punktlichtquelle, Kernschatten und Halbschatten)",
  steps: [
    sg(`Eine kleine Lampe ${n("L")} beleuchtet einen Gegenstand. Zeichne die zwei Randstrahlen, die am oberen und unteren Rand des Gegenstands vorbeigehen, bis zum Schirm. Tippe die Lampe, den Rand des Gegenstands und eine Stelle auf dem Schirm an.`,
      schattenAufgabe({ quelle: "punkt" }),
      "Licht breitet sich geradlinig aus. Der Randstrahl geht von der Lampe über den Rand des Gegenstands und dann geradeaus weiter.", "Zwischen den beiden Randstrahlen bekommt der Schirm kein Licht: Das ist der Schatten."),
    sg(`Die Lampe ist jetzt groß (zwei Punkte ${n("L_1")} und ${n("L_2")}). Zeichne die vier Randstrahlen. Tippe jeweils den Lampenrand, den Rand des Gegenstands und eine Stelle auf dem Schirm an. Wo ist der Kernschatten, wo der Halbschatten?`,
      schattenAufgabe({ quelle: "ausgedehnt" }),
      "Die vier Strahlen verbinden jeweils einen Lampenrand mit einem Rand des Gegenstands. Die Namen der Strahlen sagen dir, wo sie am Schirm ankommen.", "Zwischen den inneren Strahlen (Kernschatten) kommt gar kein Licht an. Zwischen den inneren und den äußeren Strahlen sieht man nur einen Teil der Lampe: Das ist der Halbschatten."),
  ],
};

const LOCHKAMERA: SampleSpec = {
  name: "Strahlengang zeichnen: Lochkamera",
  steps: [
    sg(`Eine Kerze steht vor einer Lochkamera. Zeichne den Strahl von der Spitze der Kerze und den Strahl von ihrem Fuß, jeweils durch das Loch bis zum Schirm. Wie steht das Bild?`,
      lochkameraAufgabe({ h: 3, b: 6 }),
      "Durch das Loch geht von jedem Punkt nur ein Strahl geradeaus. Der Strahl von oben kommt unten am Schirm an.", "Die Strahlen kreuzen sich im Loch. Deshalb steht das Bild auf dem Kopf und ist seitenverkehrt."),
  ],
};

const LINSE: SampleSpec = {
  name: "Strahlengang zeichnen: Bildkonstruktion an Sammellinse und Zerstreuungslinse (Hauptstrahlen)",
  steps: [
    sg(`Ein Gegenstand steht vor einer Sammellinse. Zeichne den Parallelstrahl und den Mittelpunktstrahl von der Spitze des Gegenstands. Tippe dann die Spitze des Bildes an. Tippe bei jedem Strahl die Punkte der Reihe nach an (Spitze, Knick an der Linse, Ende).`,
      linsenAufgabe({ art: "sammel", g: 6, f: 3, h: 2, strahlen: ["parallel", "mitte"], bildpunkt: true }),
      "Der Parallelstrahl geht hinter der Linse durch den Brennpunkt $F'$. Der Mittelpunktstrahl geht ungebrochen durch die Linsenmitte.", "Wo sich die Strahlen hinter der Linse treffen, entsteht die Spitze des Bildes. Das Bild ist umgekehrt, reell und hier genauso groß wie der Gegenstand."),
    sg(`Zeichne alle drei Hauptstrahlen: Parallelstrahl, Mittelpunktstrahl und Brennpunktstrahl. Tippe dann die Spitze des Bildes an.`,
      linsenAufgabe({ art: "sammel", g: 8, f: 3, h: 2, strahlen: ["parallel", "mitte", "brenn"], bildpunkt: true }),
      "Der Brennpunktstrahl geht vor der Linse durch den Brennpunkt $F$ und läuft hinter der Linse parallel zur Achse weiter.", "Alle drei Strahlen schneiden sich in einem Punkt: der Spitze des Bildes. Weil der Gegenstand weit von der Linse entfernt ist, ist das Bild verkleinert."),
    sg(`Der Gegenstand steht jetzt näher an der Linse als der Brennpunkt (wie bei einer Lupe). Zeichne den Parallelstrahl und den Mittelpunktstrahl. Die Strahlen laufen hinter der Linse auseinander. Tippe die Spitze des Bildes an: den Punkt, aus dem das Licht zu kommen scheint.`,
      linsenAufgabe({ art: "sammel", g: 2, f: 3, h: 1, strahlen: ["parallel", "mitte"], bildpunkt: true }),
      "Verlängere die Strahlen in Gedanken nach hinten (gestrichelt). Dort, wo sie sich treffen, scheint das Licht herzukommen.", "Das Bild ist virtuell: aufrecht und vergrößert, auf der Seite des Gegenstands. Man kann es nur durch die Linse sehen."),
    sg(`Eine Zerstreuungslinse bricht das Licht auseinander. Zeichne den Parallelstrahl und den Mittelpunktstrahl und tippe die Spitze des Bildes an.`,
      linsenAufgabe({ art: "zerstreu", g: 6, f: 3, h: 2, strahlen: ["parallel", "mitte"], bildpunkt: true }),
      "Hinter der Zerstreuungslinse geht der Parallelstrahl so weiter, als käme er vom Brennpunkt $F$ auf der Seite des Gegenstands.", "Das Bild der Zerstreuungslinse ist immer virtuell, aufrecht und verkleinert."),
  ],
};

export const STRAHLENGANG_SAMPLE_SPECS: SampleSpec[] = [SPIEGEL, BRECHUNG, SCHATTEN, LOCHKAMERA, LINSE];
export type { StrahlGap };
