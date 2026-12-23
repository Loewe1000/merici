// Generatoren Jahrgang 12, Atomkern, Paket B: Entstehung ionisierender Strahlung und radioaktiver Zerfall.
// Block-ids wie im Katalog. Nur vorhandene Formate: Tabellen mit Zahlen und Auswahl, Diagramme (Punkte setzen, Kurve zeichnen,
// ablesen), Messreihe mit ln-Darstellung, Sachskizze (Niveauschema), Größen mit Einheit.
import type { BlockDef, Content, CurveGap, Inline, Pt, Rng, SketchItem } from "../types";
import { achsenName } from "../physik/diagramm";
import { einheitTex } from "../physik/formelLatex";
import { intro, selectGap, step, tabelle, wahl, zahlGap, zahlText, zg, zuordnen } from "../physik/formatkit";
import { messreihe } from "../physik/messreihe";
import { between, block, frageSchritt, mehrfach, pick, pickN, rund, sci, shuffled, type Gen } from "./jg12-kit";

// ===========================================================================
// Gemeinsame Hilfen

const LN2 = Math.log(2);
const de = (n: number, stellen = 4) => zahlText(n, stellen);
const tex = (n: number, stellen = 4) => de(n, stellen).replace(",", "{,}").replace(/[  ]/g, "\\,");
const u = (einheit: string) => einheitTex(einheit);

type Fehlwert = { value: number; message: string };
const groesse = (answer: number, unit: string, label: string, units: string[], relTolerance = 0.02, fehler: Fehlwert[] = [], unitMode: "any" | "exact" = "any"): Content => ({
  t: "groesse",
  draw: {
    gap: "groesse", answer: rund(answer, 4), unit, unitMode, relTolerance, label, units,
    ...(fehler.length ? { fehler: fehler.filter((f) => Math.abs(f.value - answer) > 2 * relTolerance * Math.abs(answer)) } : {}),
  },
});
/** Zahlenfeld mit gezielten Rückmeldungen; Fehlwerte, die mit der Lösung zusammenfallen, entfallen */
const zahl = (answer: number, extra: Parameters<typeof zahlGap>[1] = {}) => {
  const { fehler, ...rest } = extra;
  const fenster = Math.max((rest.tolerance ?? 0) * 2, Math.abs(answer) * (rest.relTolerance ?? 0) * 2);
  const passend = fehler?.filter((f) => Math.abs(f.wert - answer) > 1e-6 + fenster);
  // Kommazahlen als typische Fehlwerte müssen eintippbar sein
  return zahlGap(answer, { ...(passend?.some((f) => !Number.isInteger(f.wert)) ? { decimal: true } : {}), ...rest, ...(passend ? { fehler: passend } : {}) });
};

// ---------------------------------------------------------------------------
// Nuklide

const SYMBOL: Record<number, [string, string]> = {
  1: ["H", "Wasserstoff"], 2: ["He", "Helium"], 6: ["C", "Kohlenstoff"], 7: ["N", "Stickstoff"], 8: ["O", "Sauerstoff"], 9: ["F", "Fluor"],
  10: ["Ne", "Neon"], 11: ["Na", "Natrium"], 12: ["Mg", "Magnesium"], 13: ["Al", "Aluminium"], 14: ["Si", "Silicium"], 15: ["P", "Phosphor"],
  16: ["S", "Schwefel"], 17: ["Cl", "Chlor"], 18: ["Ar", "Argon"], 19: ["K", "Kalium"], 20: ["Ca", "Calcium"], 21: ["Sc", "Scandium"], 22: ["Ti", "Titan"],
  27: ["Co", "Cobalt"], 28: ["Ni", "Nickel"], 30: ["Zn", "Zink"], 31: ["Ga", "Gallium"], 37: ["Rb", "Rubidium"], 38: ["Sr", "Strontium"],
  39: ["Y", "Yttrium"], 53: ["I", "Iod"], 54: ["Xe", "Xenon"], 55: ["Cs", "Caesium"], 56: ["Ba", "Barium"], 79: ["Au", "Gold"],
  80: ["Hg", "Quecksilber"], 81: ["Tl", "Thallium"], 82: ["Pb", "Blei"], 83: ["Bi", "Bismut"], 84: ["Po", "Polonium"], 85: ["At", "Astat"], 86: ["Rn", "Radon"],
  87: ["Fr", "Francium"], 88: ["Ra", "Radium"], 89: ["Ac", "Actinium"], 90: ["Th", "Thorium"], 91: ["Pa", "Protactinium"], 92: ["U", "Uran"], 93: ["Np", "Neptunium"], 94: ["Pu", "Plutonium"],
  95: ["Am", "Americium"], 96: ["Cm", "Curium"], 97: ["Bk", "Berkelium"], 98: ["Cf", "Californium"],
};
const nuklid = (A: number, Z: number) => {
  const e = SYMBOL[Z];
  if (!e) throw new Error(`kern-b: Element mit Z=${Z} fehlt`);
  return `{}^{${A}}_{${Z}}\\mathsf{${e[0]}}`;
};
const elementWahl = (rng: Rng, Z: number) => {
  const nah = Object.keys(SYMBOL).map(Number).filter((z) => z !== Z).sort((a, b) => Math.abs(a - Z) - Math.abs(b - Z)).slice(0, 3);
  return selectGap(rng, SYMBOL[Z]![1], nah.map((z) => SYMBOL[z]![1]));
};

/** Ausschnitt aus dem Periodensystem: drei Elemente vor und nach Z */
const periodenAusschnitt = (Z: number): Content => {
  const zs = [-3, -2, -1, 0, 1, 2, 3].map((d) => Z + d).filter((z) => SYMBOL[z]);
  return tabelle(["Ordnungszahl", ...zs.map(String)], [[["Zeichen"], ...zs.map((z): Inline[] => [`$\\mathsf{${SYMBOL[z]![0]}}$`])]], true);
};

// ===========================================================================
// 9.4 Entstehung der Strahlung

const ALPHA: [number, number][] = [[238, 92], [235, 92], [234, 92], [232, 90], [230, 90], [228, 90], [226, 88], [224, 88], [222, 86], [220, 86], [218, 84], [210, 84], [241, 95], [239, 94], [238, 94],
  [237, 93], [233, 92], [229, 90], [227, 90], [223, 88], [219, 86], [215, 84], [214, 84], [212, 83], [209, 84], [240, 94], [242, 94]];

const entstehung1: Gen = (rng) => {
  const [A, Z] = pick(rng, ALPHA);
  const gl = `$${nuklid(A, Z)}\\;\\rightarrow\\;?\\;+\\;{}^{4}_{2}\\mathsf{He}$`;
  return {
    intro: intro(`Der Kern $${nuklid(A, Z)}$ sendet ein α-Teilchen aus.`),
    steps: [
      step("Ergänze den Tochterkern.",
        [{ t: "text", parts: [gl] }, { t: "text", parts: [
          "Massenzahl ", zahl(A - 4, { fehler: [
            { wert: A, frage: "Der Kern gibt ein α-Teilchen ab. Kann die Massenzahl dann gleich bleiben?" },
            { wert: A - 2, frage: "Zwei ist die Ladung des α-Teilchens. Wie viele Nukleonen hat es?" },
            { wert: A + 4, frage: "Das α-Teilchen verlässt den Kern. Wird er dadurch schwerer oder leichter?" },
          ] }),
          ", Ordnungszahl ", zahl(Z - 2, { fehler: [
            { wert: Z, frage: "Ein α-Teilchen trägt Protonen mit sich. Was passiert mit der Ordnungszahl?" },
            { wert: Z - 4, frage: "Vier ist die Massenzahl des α-Teilchens. Wie viele Protonen hat es?" },
            { wert: Z + 2, frage: "Die Protonen verlassen den Kern. Steigt oder sinkt die Ordnungszahl?" },
          ] }),
        ] }],
        "Die Massenzahlen und die Ladungszahlen müssen links und rechts in der Summe gleich sein.",
        `Massenzahl: $${A} - 4 = ${A - 4}$. Ordnungszahl: $${Z} - 2 = ${Z - 2}$.`),
      step("Welches Element entsteht? Der Ausschnitt stammt aus dem Periodensystem.",
        [periodenAusschnitt(Z), { t: "text", parts: ["Es entsteht ein Kern von ", elementWahl(rng, Z - 2), "."] }],
        "Die Ordnungszahl des Tochterkerns hast du schon bestimmt. Suche sie im Ausschnitt.",
        `Zur Ordnungszahl ${Z - 2} gehört ${SYMBOL[Z - 2]![1]}: $${nuklid(A - 4, Z - 2)}$.`),
    ],
  };
};

/** β-Strahler: Massenzahl, Ordnungszahl, Richtung (+1: β⁻, −1: β⁺) */
const BETA: [number, number, 1 | -1][] = [
  [3, 1, 1], [14, 6, 1], [32, 15, 1], [60, 27, 1], [90, 38, 1], [131, 53, 1], [137, 55, 1], [24, 11, 1], [42, 19, 1], [234, 90, 1], [210, 83, 1],
  [89, 38, 1], [61, 27, 1], [33, 15, 1], [35, 16, 1],
  [22, 11, -1], [18, 9, -1], [11, 6, -1], [13, 7, -1], [15, 8, -1], [68, 31, -1], [30, 15, -1], [21, 11, -1], [19, 10, -1],
];
const KERNVORGANG = {
  minus: "Im Kern wird ein Neutron zu einem Proton. Dabei entstehen ein Elektron und ein Antineutrino.",
  plus: "Im Kern wird ein Proton zu einem Neutron. Dabei entstehen ein Positron und ein Neutrino.",
};

const HELIUMKERN = "Ein Kern aus zwei Protonen und zwei Neutronen löst sich ab.";

const entstehung2: Gen = (rng) => {
  const alpha = rng() < 0.3;
  const [A, Z, dz] = alpha ? [...pick(rng, ALPHA), -2] as const : pick(rng, BETA);
  const Zt = Z + dz;
  const At = alpha ? A - 4 : A;
  const minus = dz === 1;
  const art = alpha ? "α-Zerfall" : minus ? "β⁻-Zerfall" : "β⁺-Zerfall";
  const artGrund: Record<string, string> = {
    "α-Zerfall": "Beim α-Zerfall sinkt die Massenzahl um 4. Vergleiche die Massenzahlen.",
    "β⁻-Zerfall": "Beim β⁻-Zerfall steigt die Ordnungszahl um 1 und die Massenzahl bleibt. Passt das hier?",
    "β⁺-Zerfall": "Beim β⁺-Zerfall sinkt die Ordnungszahl um 1 und die Massenzahl bleibt. Passt das hier?",
    "γ-Zerfall": "Beim γ-Übergang bleibt das Element gleich. Vergleiche die Ordnungszahlen.",
  };
  const masse = A - At, ladung = Z - Zt;
  const vorgang = alpha ? HELIUMKERN : minus ? KERNVORGANG.minus : KERNVORGANG.plus;
  const huelle = { text: "Ein Elektron aus der Atomhülle wird vom Kern abgestoßen und fliegt sehr schnell aus dem Atom heraus.", grund: "Die Hülle ändert die Ordnungszahl nicht. Die Umwandlung findet im Kern statt." };
  const falscheVorgaenge = alpha
    ? [
        { text: KERNVORGANG.minus, grund: "Dann würde die Massenzahl gleich bleiben. Vergleiche Mutter und Tochter." },
        { text: KERNVORGANG.plus, grund: "Dann würde die Massenzahl gleich bleiben. Vergleiche Mutter und Tochter." },
        huelle,
      ]
    : [
        { text: minus ? KERNVORGANG.plus : KERNVORGANG.minus, grund: minus ? "Dann würde die Ordnungszahl sinken. Vergleiche Mutter und Tochter." : "Dann würde die Ordnungszahl steigen. Vergleiche Mutter und Tochter." },
        huelle,
        { text: HELIUMKERN, grund: "Dann würde die Massenzahl um 4 sinken." },
      ];
  return {
    intro: [
      ...intro(`Ein Kern $${nuklid(A, Z)}$ zerfällt. Der Tochterkern ist $${nuklid(At, Zt)}$.`),
      { t: "text", parts: [`$${nuklid(A, Z)}\\;\\rightarrow\\;${nuklid(At, Zt)}\\;+\\;?$`] },
    ],
    steps: [
      step("Welche Zerfallsart liegt vor?",
        [wahl(rng, art, Object.keys(artGrund).filter((k) => k !== art).map((k) => ({ text: k, grund: artGrund[k]! })))],
        "Vergleiche Massenzahl und Ordnungszahl von Mutterkern und Tochterkern.",
        `Die Massenzahl ${alpha ? `sinkt um 4` : `bleibt ${A}`}, die Ordnungszahl ${alpha ? "sinkt um 2" : minus ? "steigt um 1" : "sinkt um 1"}: ${art}.`),
      step("Ergänze das ausgesandte Teilchen: Seine Massenzahl und seine Ladungszahl.",
        [{ t: "text", parts: [
          // Fehlwerte, die der Antwort der anderen Lücke gleichen, entfallen
          "Massenzahl ", zahl(masse, { fehler: (alpha
            ? [{ wert: 2, frage: "Zähle beim Teilchen alle Nukleonen. Vergleiche die Massenzahlen von Mutter und Tochter." }, { wert: 0, frage: "Die Massenzahl von Mutter und Tochter ist verschieden. Wer nimmt die Differenz mit?" }]
            : [{ wert: 1, frage: "Vergleiche die Massenzahl von Mutter und Tochter. Wie viel bleibt für das Teilchen übrig?" }]).filter((f) => f.wert !== ladung) }),
          ", Ladungszahl ", zahl(ladung, { signed: true, fehler: [
            { wert: -ladung, frage: "Ladungszahlen: Mutter = Tochter + Teilchen. Prüfe das Vorzeichen." },
            { wert: 0, frage: "Die Ladungszahl von Mutter und Tochter ist verschieden. Wer gleicht das aus?" },
          ].filter((f) => f.wert !== masse) }),
        ] }],
        "Auf beiden Seiten der Gleichung muss die Summe der Massenzahlen und der Ladungszahlen gleich sein.",
        `Massenzahl: $${A} = ${At} + ${masse}$. Ladungszahl: $${Z} = ${Zt} + (${ladung})$.`),
      step("Was passiert dabei im Kern?",
        [wahl(rng, vorgang, falscheVorgaenge)],
        "Wie ändern sich die Zahl der Protonen und die Zahl der Neutronen?",
        alpha ? `${vorgang} Das ist ein Heliumkern (α-Teilchen).` : vorgang),
    ],
  };
};

/** β⁻-Zerfälle mit angeregtem Tochterkern: Q = Gesamtenergie, Niveau nach dem β-Zerfall und γ-Kaskade (MeV über dem Grundzustand) */
interface Anregung { mutter: [number, number]; tochter: number; Q: number; niveaus: number[] }
const ANREGUNG: Anregung[] = [
  { mutter: [137, 55], tochter: 56, Q: 1.176, niveaus: [0.662] },
  { mutter: [60, 27], tochter: 28, Q: 2.823, niveaus: [2.506, 1.333] },
  { mutter: [24, 11], tochter: 12, Q: 5.516, niveaus: [4.123, 1.369] },
  { mutter: [198, 79], tochter: 80, Q: 1.373, niveaus: [0.412] },
  { mutter: [203, 80], tochter: 81, Q: 0.492, niveaus: [0.279] },
  { mutter: [27, 12], tochter: 13, Q: 2.61, niveaus: [0.844] },
  { mutter: [42, 19], tochter: 20, Q: 3.525, niveaus: [1.525] },
  { mutter: [28, 13], tochter: 14, Q: 4.642, niveaus: [1.779] },
  { mutter: [20, 9], tochter: 10, Q: 7.025, niveaus: [1.634] },
  { mutter: [86, 37], tochter: 38, Q: 1.776, niveaus: [1.077] },
  { mutter: [46, 21], tochter: 22, Q: 2.367, niveaus: [2.01, 0.889] },
  { mutter: [41, 18], tochter: 19, Q: 2.492, niveaus: [1.294] },
];

/** Niveauschema: Mutterkern links oben, Niveaus des Tochterkerns rechts, β-Pfeil schräg, γ-Pfeile senkrecht (nicht maßstäblich) */
function kernSchema(a: Anregung): Content {
  const stufen = [0, ...[...a.niveaus].reverse()];
  const y = (i: number) => 0.7 + i * 1.3;
  const top = y(stufen.length);
  const items: SketchItem[] = [
    { k: "line", from: [0.4, top], to: [3.4, top], thick: true },
    { k: "text", at: [1.9, top + 0.45], text: `Mutterkern: ${de(a.Q)} MeV` },
    ...stufen.flatMap((e, i): SketchItem[] => [
      { k: "line", from: [4.6, y(i)], to: [8.4, y(i)], thick: true },
      { k: "text", at: [9.7, y(i)], text: `${de(e)} MeV` },
    ]),
    { k: "line", from: [3.4, top], to: [5.0, y(stufen.length - 1)], color: "g2", arrow: true },
    { k: "text", at: [4.7, (top + y(stufen.length - 1)) / 2 + 0.25], text: "β⁻", bold: true },
  ];
  for (let i = stufen.length - 1; i >= 1; i--) {
    const x = 5.6 + (stufen.length - 1 - i) * 1.4;
    items.push({ k: "line", from: [x, y(i)], to: [x, y(i - 1)], color: "g2", arrow: true });
    items.push({ k: "text", at: [x + 0.35, (y(i) + y(i - 1)) / 2], text: "γ", bold: true });
  }
  return {
    t: "sketch", width: 11, height: top + 0.9, items,
    alt: `Niveauschema: Mutterkern bei ${de(a.Q)} MeV, β-Zerfall in ein angeregtes Niveau des Tochterkerns, dann γ-Übergänge zum Grundzustand bei 0 MeV. Niveaus: ${stufen.map((e) => de(e)).join(", ")} MeV.`,
  };
}

const HC_MEV_PM = 1.23984;
const entstehung3: Gen = (rng) => {
  const a = pick(rng, ANREGUNG);
  const [A, Z] = a.mutter;
  const stufen = [0, ...[...a.niveaus].reverse()];
  const Estar = a.niveaus[0]!;
  const Emax = rund(a.Q - Estar, 4);
  const gammas = stufen.slice(1).map((e, i) => rund(e - stufen[i]!, 4));
  const Eg = Math.max(...gammas);
  const lambda = rund(HC_MEV_PM / Eg, 4);
  const frage = pick(rng, [
    {
      f: "Warum ändern sich beim Aussenden des γ-Quants Massenzahl und Ordnungszahl nicht?",
      r: "Der Kern gibt nur Energie ab, seine Protonen und Neutronen bleiben.",
      w: [
        { text: "Das γ-Quant nimmt ein Proton und ein Neutron mit sich.", grund: "Ein γ-Quant hat weder Ladung noch Nukleonen." },
        { text: "Das γ-Quant kommt aus der Atomhülle und nicht aus dem Kern.", grund: "Hier geht der Kern vom angeregten in den Grundzustand über." },
        { text: "Die Änderungen beim β- und γ-Zerfall heben sich genau auf.", grund: "Der β-Zerfall ändert die Ordnungszahl allein. Beim γ-Übergang passiert dazu nichts." },
      ],
      e: "Das γ-Quant ist reine Energie: Der Kern wechselt nur seinen Energiezustand.",
      h: "Überlege, was ein γ-Quant mitnimmt und was nicht: Ladung, Nukleonen, Energie.",
    },
    {
      f: "Warum zeigt das γ-Spektrum scharfe Linien, die β-Energien aber ein breites Spektrum?",
      r: "Der Kern hat feste Niveaus, beim β-Zerfall teilen sich zwei Teilchen die Energie.",
      w: [
        { text: "Die γ-Quanten sind schneller als die Elektronen und streuen deshalb weniger.", grund: "Die Schärfe einer Linie hängt nicht an der Geschwindigkeit." },
        { text: "Beim β-Zerfall gibt es keine festen Niveaus, beim γ-Übergang schon.", grund: "Auch der β-Zerfall führt zwischen festen Kernniveaus. Wer nimmt noch Energie mit?" },
        { text: "Die Elektronen geben auf dem Weg unterschiedlich viel Energie ab.", grund: "Das Spektrum ist auch dann breit, wenn unterwegs keine Energie abgegeben wird. Wer teilt sich die Energie beim Zerfall?" },
      ],
      e: "Zwischen festen Niveaus entstehen Photonen mit festen Energien. Beim β-Zerfall teilt sich die Energie auf Elektron und Antineutrino.",
      h: "Wie viele Teilchen teilen sich beim β-Zerfall die Energie, wie viele beim γ-Übergang?",
    },
  ]);
  return {
    intro: [
      ...intro(`Ein $${nuklid(A, Z)}$-Kern zerfällt und hinterlässt einen angeregten $${nuklid(A, a.tochter)}$-Kern. Das Schema zeigt die Energien.`),
      kernSchema(a),
    ],
    steps: [
      step("Wie viel Bewegungsenergie bekommt das β-Teilchen höchstens? Vernachlässige den Rückstoß des Kerns.",
        [groesse(Emax, "MeV", "$E_{\\mathrm{max}} =$", ["MeV", "keV", "J"], 0.01, [
          { value: a.Q, message: "Ein Teil der Energie bleibt zunächst im Tochterkern stecken. Wie viel?" },
          { value: Estar, message: "Das ist die Anregungsenergie des Tochterkerns. Gefragt ist der Rest für das β-Teilchen." },
          { value: rund(a.Q + Estar, 4), message: "Die Anregungsenergie fehlt dem β-Teilchen. Addieren oder abziehen?" },
        ])],
        "Welches Niveau erreicht der β-Zerfall? Wie weit liegt es unter dem Mutterkern?",
        `$E_{\\mathrm{max}} = ${tex(a.Q)}\\,${u("MeV")} - ${tex(Estar)}\\,${u("MeV")} = ${tex(Emax)}\\,${u("MeV")}$`),
      step(`Welche Wellenlänge hat ${gammas.length > 1 ? "das energiereichste" : "das"} γ-Quant? Es gilt $h \\cdot c = 1{,}24\\,\\mathsf{MeV \\cdot pm}$.`,
        [groesse(lambda, "pm", "$\\lambda =$", ["pm", "nm", "m", "MeV"], 0.02, [
          { value: rund(HC_MEV_PM / a.Q, 4), message: "Die Gesamtenergie des Zerfalls geht nicht in ein einziges γ-Quant. Welcher Niveauabstand gehört dazu?" },
          { value: rund(HC_MEV_PM * Eg, 4), message: "Große Energie heißt kurze Wellenlänge. Musst du teilen oder malnehmen?" },
        ])],
        gammas.length > 1
          ? "Welcher γ-Übergang überbrückt den größten Energieabstand? Rechne die Differenzen der Niveaus aus."
          : "Welche zwei Niveaus verbindet der γ-Pfeil? Ihr Abstand ist die Energie des Quants.",
        `$\\lambda = \\frac{h \\cdot c}{E_{\\gamma}} = \\frac{1{,}24\\,\\mathsf{MeV \\cdot pm}}{${tex(Eg)}\\,${u("MeV")}} = ${tex(lambda)}\\,${u("pm")}$`),
      frageSchritt(rng, frage),
    ],
  };
};

// ===========================================================================
// 9.5 Zerfallsgesetz

interface Isotop { name: string; T: number; unit: string; xStep: number; every: number }
const ISOTOPE: Isotop[] = [
  { name: "Radon-220", T: 56, unit: "s", xStep: 10, every: 50 },
  { name: "Protactinium-234m", T: 70, unit: "s", xStep: 10, every: 50 },
  { name: "Polonium-218", T: 3.1, unit: "min", xStep: 0.5, every: 2 },
  { name: "Barium-137m", T: 2.6, unit: "min", xStep: 0.5, every: 2 },
  { name: "Fluor-18", T: 110, unit: "min", xStep: 20, every: 100 },
  { name: "Iod-131", T: 8, unit: "d", xStep: 1, every: 5 },
  { name: "Radon-222", T: 3.8, unit: "d", xStep: 1, every: 2 },
  { name: "Natrium-24", T: 15, unit: "h", xStep: 2, every: 10 },
  { name: "Technetium-99m", T: 6, unit: "h", xStep: 1, every: 5 },
  { name: "Kupfer-64", T: 12.7, unit: "h", xStep: 2, every: 10 },
];

const gesetz1: Gen = (rng) => {
  const s = pick(rng, ISOTOPE);
  const A0 = pick(rng, [400, 600, 800, 1000, 1200]);
  const xMax = rund(Math.ceil((3.2 * s.T) / s.xStep) * s.xStep, 6);
  const n = between(rng, 4, 5);
  const rest = rund(A0 / 2 ** n, 4);
  const bild: Content = {
    t: "coord", xMax, yMax: A0 + A0 / 10, xStep: s.xStep, yStep: A0 / 20, xLabelEvery: s.every, yLabelEvery: A0 / 4,
    xLabel: achsenName("t", s.unit), yLabel: achsenName("A", "Bq"), graphs: [{ fn: `${A0}*0.5^(x/${s.T})`, domain: [0, xMax] }],
  };
  return {
    intro: [...intro(`Das Diagramm zeigt die Aktivität einer Probe mit ${s.name}.`), bild],
    steps: [
      step("Lies die Halbwertszeit ab.",
        [groesse(s.T, s.unit, "$T_{\\frac{1}{2}} =$", [s.unit, "Bq"], 0.08, [
          { value: 2 * s.T, message: "Nach dieser Zeit ist nur noch ein Viertel übrig. Wann ist es genau die Hälfte?" },
          { value: s.T / 2, message: "Prüfe am Diagramm: Ist die Aktivität zu diesem Zeitpunkt wirklich halb so groß wie am Anfang?" },
        ])],
        "Suche den Anfangswert auf der senkrechten Achse, halbiere ihn und lies die Zeit dazu ab.",
        `Am Anfang sind es ${zg(A0, "Bq")}, die Hälfte ${zg(A0 / 2, "Bq")} wird nach etwa ${zg(s.T, s.unit)} erreicht.`),
      step(`Welche Aktivität ist nach ${n} Halbwertszeiten zu erwarten?`,
        [groesse(rest, "Bq", "$A =$", ["Bq", "kBq", s.unit], 0.03, [
          { value: rund(A0 / (2 * n), 4), message: "Du hast durch ein Vielfaches geteilt. Was passiert in jeder Halbwertszeit erneut?" },
          { value: rund(A0 - n * (A0 / 2), 4), message: "Die Abnahme ist nicht in jeder Halbwertszeit gleich groß. Halbiere jeweils den Rest." },
        ])],
        "In jeder Halbwertszeit halbiert sich, was am Anfang dieses Abschnitts noch da ist.",
        `$A = \\frac{${tex(A0)}\\,${u("Bq")}}{2^{${n}}} = ${tex(rest)}\\,${u("Bq")}$`),
    ],
  };
};

const gesetz2: Gen = (rng) => {
  const s = pick(rng, ISOTOPE);
  const N0 = pick(rng, [16, 32, 48, 64, 80, 96]);
  const f = pick(rng, [0.4, 0.6, 1.4, 1.6, 2.5, 3.5]);
  const t = rund(f * s.T, 4);
  const rest = rund(N0 * 0.5 ** f, 4);
  const curve: CurveGap = { gap: "curve", kind: "exp", achsenAsymptote: true, answer: { a: N0, b: rund(0.5 ** (1 / s.T), 10), c: 0 }, bAt: s.T, snapY: N0 / 16 };
  const bild: Content = {
    t: "coord", xMax: rund(4 * s.T, 4), yMax: N0 + N0 / 8, xStep: rund(s.T / 2, 4), yStep: N0 / 16, xLabelEvery: s.T, yLabelEvery: N0 / 4,
    xLabel: achsenName("t", s.unit), yLabel: "N in Millionen", draw: [curve],
  };
  // zweite Probe: Halbwertszeit aus zwei Zählungen
  const T2 = pick(rng, ISOTOPE.filter((x) => x.name !== s.name && x.unit === s.unit).map((x) => x.T).concat([rund(1.5 * s.T, 3), rund(0.8 * s.T, 3)]));
  const g = pick(rng, [0.7, 1.3, 1.7, 2.3]);
  const dt = rund(g * T2, 2);
  const X = pick(rng, [50, 60, 90, 120]);
  const Y = Math.round(X * 0.5 ** (dt / T2) * 10) / 10;
  const T = rund((dt * LN2) / Math.log(X / Y), 3);
  return {
    intro: intro(`In einer Probe mit ${s.name} (Halbwertszeit ${zg(s.T, s.unit)}) sind anfangs ${N0} Millionen Kerne noch nicht zerfallen.`),
    steps: [
      step("Zeichne die Zerfallskurve. Setze A auf die senkrechte Achse, B auf einen weiteren Punkt der Kurve und die Asymptote bei 0.",
        [bild],
        "Welchen Wert kennst du zu Beginn? Wie viele Kerne sind es eine Halbwertszeit später?",
        `Die Kurve beginnt bei ${N0} Millionen, geht durch (${de(s.T)} | ${de(N0 / 2)}) und nähert sich 0.`),
      step(`Wie viele Millionen Kerne sind nach $t = ${tex(t)}\\,${u(s.unit)}$ noch nicht zerfallen? Berechne den Wert.`,
        [{ t: "text", parts: ["Noch vorhanden: ", zahl(rest, { unit: "Mio.", decimal: true, relTolerance: 0.01, fehler: [
          { wert: rund(N0 - rest, 4), frage: "Das sind die bereits zerfallenen Kerne. Gefragt sind die, die noch da sind." },
          { wert: rund(N0 * (1 - f / 2), 4), frage: "Die Abnahme verläuft nicht gleichmäßig. Welche Funktion beschreibt sie?" },
          { wert: rund(N0 / (2 * f), 4), frage: "Du hast durch ein Vielfaches geteilt. Die Anzahl der Halbwertszeiten gehört in den Exponenten." },
        ] })] }],
        "Wie viele Halbwertszeiten stecken in der Zeit $t$? Diese Zahl darf auch eine Kommazahl sein und gehört in den Exponenten.",
        `$N = ${N0} \\cdot 0{,}5^{\\frac{${tex(t)}}{${tex(s.T)}}} = ${N0} \\cdot 0{,}5^{${tex(f)}} \\approx ${tex(rest)}$ (in Millionen).`),
      step(`Bei einer zweiten, unbekannten Probe sind von ${X} Millionen Kernen nach ${zg(dt, s.unit)} noch ${de(Y)} Millionen übrig. Bestimme ihre Halbwertszeit.`,
        [groesse(T, s.unit, "$T_{\\frac{1}{2}} =$", [s.unit, "1/s"], 0.02, [
          { value: rund(dt / Math.log(X / Y), 3), message: "Es fehlt der Faktor, der zur Halbierung gehört." },
          { value: rund((dt * Math.log(X / Y)) / LN2, 3), message: "Zähler und Nenner sind vertauscht. Muss die Halbwertszeit länger oder kürzer als die Messzeit sein, wenn mehr als die Hälfte übrig ist?" },
          { value: rund((dt * (X - Y)) / X, 3), message: "Die Abnahme ist nicht gleichmäßig. Setze die beiden Zahlen in das Zerfallsgesetz ein." },
        ])],
        "Setze beide Anzahlen in $N(t) = N_0 \\cdot e^{-\\lambda \\cdot t}$ ein und löse nach $\\lambda$ auf.",
        `$T_{\\frac{1}{2}} = \\frac{\\ln(2) \\cdot ${tex(dt)}\\,${u(s.unit)}}{\\ln\\left(\\frac{${X}}{${tex(Y)}}\\right)} \\approx ${tex(T)}\\,${u(s.unit)}$`),
    ],
  };
};

interface Praeparat { name: string; T: number; unit: "min" | "h" | "d" }
const PRAEPARATE: Praeparat[] = [
  { name: "Iod-131", T: 8.02, unit: "d" }, { name: "Radon-222", T: 3.82, unit: "d" }, { name: "Phosphor-32", T: 14.3, unit: "d" },
  { name: "Technetium-99m", T: 6.01, unit: "h" }, { name: "Natrium-24", T: 15, unit: "h" }, { name: "Fluor-18", T: 110, unit: "min" },
  { name: "Chrom-51", T: 27.7, unit: "d" }, { name: "Strontium-89", T: 50.5, unit: "d" }, { name: "Polonium-210", T: 138, unit: "d" },
  { name: "Gold-198", T: 2.69, unit: "d" }, { name: "Yttrium-90", T: 64.1, unit: "h" }, { name: "Kupfer-64", T: 12.7, unit: "h" },
];
const SEKUNDEN = { d: 86400, h: 3600, min: 60 };

const gesetz3: Gen = (rng) => {
  const s = pick(rng, PRAEPARATE);
  const lambda = LN2 / s.T;
  const lambdaS = lambda / SEKUNDEN[s.unit];
  const Ziel = pick(rng, [2e6, 5e6, 2e7, 5e7, 2e8, 5e8]);
  const N = Number((Ziel / lambdaS).toPrecision(2));
  const A = rund((lambdaS * N) / 1e6, 4);
  const prozent = pick(rng, [20, 10, 5, 2]);
  const ziel = rund((Math.log(100 / prozent) / LN2) * s.T, 4);
  const lam = rund(lambda, 4);
  const inv = `1/${s.unit}`;
  return {
    intro: intro(`Eine Probe enthält $N = ${sci(N, 2)}$ Kerne ${s.name} mit der Halbwertszeit ${zg(s.T, s.unit)}.`),
    steps: [
      step(`Berechne die Zerfallskonstante $\\lambda$ in $${u(inv)}$.`,
        [groesse(lam, inv, "$\\lambda =$", [...new Set([inv, "1/s", s.unit])], 0.02, [
          { value: rund(s.T / LN2, 4), message: "Zähler und Nenner sind vertauscht. Welche Einheit hat $\\lambda$?" },
          { value: rund(1 / s.T, 4), message: "Es fehlt ein Faktor, der die Halbierung beschreibt: Was ergibt $e^{-\\lambda \\cdot T_{\\frac{1}{2}}}$?" },
        ])],
        "Nach einer Halbwertszeit gilt $e^{-\\lambda \\cdot T_{\\frac{1}{2}}} = \\frac{1}{2}$. Löse nach $\\lambda$ auf.",
        `$\\lambda = \\frac{\\ln(2)}{T_{\\frac{1}{2}}} = ${tex(lam)}\\,${u(inv)}$`),
      step(`Berechne die Aktivität der Probe zu Beginn. ($1\\,${u("Bq")}$ ist ein Zerfall je Sekunde.)`,
        [groesse(A, "MBq", "$A =$", ["Bq", "kBq", "MBq", "GBq"], 0.03, [
          { value: rund((lambda * N) / 1e6, 4), message: `Du hast $\\lambda$ in $${u(inv)}$ eingesetzt. Ein Becquerel zählt die Zerfälle je Sekunde.` },
          { value: rund(N / lambdaS / 1e6, 4), message: "Die Aktivität ist die Zahl der Zerfälle je Sekunde. Welche Einheit erhältst du durch Teilen?" },
        ])],
        "Wie viele Sekunden hat die Zeiteinheit von $\\lambda$? Rechne $\\lambda$ auf eine Sekunde um und multipliziere mit $N$.",
        `Eine Zeiteinheit von $\\lambda$ hat ${SEKUNDEN[s.unit]} Sekunden, also $\\lambda \\approx ${sci(lambdaS)}\\,${u("1/s")}$. Damit ist $A = \\lambda \\cdot N \\approx ${tex(A)}\\,${u("MBq")}$.`),
      step(`Nach welcher Zeit ist die Aktivität auf ${prozent} % des Anfangswerts gesunken?`,
        [groesse(ziel, s.unit, "$t =$", [s.unit, "s", "Bq"], 0.02, [
          { value: rund((100 / prozent) * s.T, 4), message: "Die Aktivität fällt nicht gleichmäßig. Nutze die Exponentialfunktion zur Basis $e$." },
          { value: rund(Math.log(100 / prozent) * s.T, 4), message: "Du hast mit $\\lambda = \\frac{1}{T_{\\frac{1}{2}}}$ gerechnet. Welcher Faktor gehört bei $\\lambda$ noch in den Zähler?" },
        ])],
        "Setze $A(t) = A_0 \\cdot e^{-\\lambda \\cdot t}$ gleich dem gewünschten Anteil und nimm den Logarithmus.",
        `$t = \\frac{\\ln(${tex(100 / prozent)})}{\\ln(2)} \\cdot T_{\\frac{1}{2}} \\approx ${tex(ziel)}\\,${u(s.unit)}$`),
    ],
  };
};

// ---------------------------------------------------------------------------
// Zerfall auswerten

const auswerten1: Gen = (rng) => {
  const q = pick(rng, [0.6, 0.65, 0.7, 0.75, 0.8, 0.85]);
  const A0 = pick(rng, [3000, 4000, 5000, 6000]);
  const dt = pick(rng, [{ d: 10, unit: "s" }, { d: 30, unit: "s" }, { d: 2, unit: "min" }, { d: 5, unit: "h" }]);
  const werte = [0, 1, 2, 3].map((i) => Math.round(A0 * q ** i));
  const quot = werte.slice(1).map((w, i) => rund(w / werte[i]!, 3));
  const zeilen: Inline[][][] = werte.map((w, i) => [[zg(i * dt.d, dt.unit)], [zg(w, "Bq", undefined, 4)],
    [i === 0 ? "" : zahl(Number(quot[i - 1]!.toFixed(2)), { tolerance: 0.015, fehler: [
      { wert: Number((1 / quot[i - 1]!).toFixed(2)), frage: "Teile den späteren Wert durch den früheren, nicht umgekehrt." },
      { wert: werte[i - 1]! - w, frage: "Das ist der Unterschied der Werte. Gefragt ist der Quotient." },
    ] })]]);
  const k = tex(q, 2);
  const linear = `$A(t) = ${A0}\\,${u("Bq")} - ${werte[0]! - werte[1]!}\\,${u("Bq")} \\cdot \\frac{t}{${dt.d}\\,${u(dt.unit)}}$`;
  const falsch = [
    { text: linear, grund: "Dann wäre der Unterschied zweier Werte immer gleich. Vergleiche die Unterschiede in der Tabelle." },
    { text: `$A(t) = ${A0}\\,${u("Bq")} \\cdot ${k} \\cdot \\frac{t}{${dt.d}\\,${u(dt.unit)}}$`, grund: "Zur Zeit 0 käme dann 0 heraus. Gemessen wurde am Anfang etwas anderes." },
    { text: `$A(t) = ${A0}\\,${u("Bq")} \\cdot ${tex(rund(1 - q, 2), 2)}^{\\frac{t}{${dt.d}\\,${u(dt.unit)}}}$`, grund: "Setze $t$ gleich einem Zeitschritt ein. Kommt der zweite Messwert heraus?" },
  ];
  return {
    intro: intro("Die Tabelle zeigt die Aktivität einer Probe in gleichen Zeitabständen."),
    steps: [
      step("Teile jeden Messwert durch den Wert in der Zeile davor. Runde auf zwei Nachkommastellen.",
        [tabelle(["Zeit", "Aktivität", "Quotient"], zeilen)],
        "Quotient heißt: späterer Wert geteilt durch früheren Wert.",
        `Die Quotienten sind ${quot.map((x) => de(x, 2)).join("; ")}, also etwa ${de(q, 2)}.`),
      step("Welcher Term beschreibt die Messreihe?",
        [wahl(rng, `$A(t) = ${A0}\\,${u("Bq")} \\cdot ${k}^{\\frac{t}{${dt.d}\\,${u(dt.unit)}}}$`, falsch)],
        "Was ändert sich von Zeile zu Zeile immer auf die gleiche Weise: der Unterschied oder der Faktor?",
        `Der Faktor bleibt in jedem Zeitschritt gleich (${de(q, 2)}), das ist exponentielle Abnahme.`),
    ],
  };
};

const auswerten2: Gen = (rng) => {
  const T = pick(rng, [40, 60, 80, 100, 120]);
  const N0 = pick(rng, [240, 320, 400, 480]);
  const null100 = pick(rng, [30, 40, 50, 60, 70]);
  const bg = null100 / 10;
  // Messabstand teilt die Halbwertszeit nicht: keine Tabellenzeile zeigt die Hälfte, sie steht nur in der Kurve
  const dt = rund(0.4 * T, 4);
  const zeit = [0, 1, 2, 3, 4, 5].map((i) => i * dt);
  const netto = zeit.map((t) => Math.round(N0 * 0.5 ** (t / T)));
  const gemessen = netto.map((n) => n + bg);
  const rechne = new Set([1, 2, 4]);
  const zeilen: Inline[][][] = zeit.map((t, i) => [[zg(t, "s")], [String(gemessen[i])],
    [rechne.has(i) ? zahl(netto[i]!, { tolerance: 0.5, fehler: [
      { wert: gemessen[i]! + bg, frage: "Der Nulleffekt kommt zur Probe dazu. Muss er beim Korrigieren addiert oder abgezogen werden?" },
      { wert: gemessen[i]! - null100, frage: "Der Nulleffekt wurde über eine andere Messzeit gezählt als die Probe." },
    ] }) : String(netto[i])]]);
  const curve: CurveGap = {
    // bAt = zwei Halbwertszeiten: dort liegt die Musterkurve auf dem Raster
    gap: "curve", kind: "exp", achsenAsymptote: true, answer: { a: N0, b: rund(0.5 ** (1 / T), 12), c: 0 }, bAt: 2 * T, snapY: 10,
    fitTo: { points: zeit.map((t, i) => [t, netto[i]!] as Pt), maxWorse: rund(0.015 * N0, 4) },
  };
  const bild: Content = {
    t: "coord", xMax: rund(zeit[5]! + dt, 4), yMax: Math.ceil((N0 * 1.1) / 80) * 80, xStep: rund(dt / 2, 4), yStep: 20, xLabelEvery: dt, yLabelEvery: 80,
    xLabel: achsenName("t", "s"), yLabel: "Netto-Impulse in 10 s", dots: zeit.map((t, i) => [t, netto[i]!] as Pt), draw: [curve],
  };
  return {
    intro: intro(`Ein Zählrohr misst jeweils 10 s lang an einer Probe. Ohne Probe zählte es in 100 s ${null100} Impulse.`),
    steps: [
      step("Wie viele Impulse kommen allein vom Nulleffekt in 10 s?",
        [{ t: "text", parts: ["Nulleffekt in 10 s: ", zahl(bg, { unit: "Impulse", tolerance: 0.01, fehler: [
          { wert: null100, frage: "Diese Zahl gilt für 100 s. Die Probe wird nur 10 s lang gemessen." },
          { wert: null100 / 100, frage: "Das ist die Zahl der Impulse in 1 s. Gemessen wird 10 s lang." },
        ] })] }],
        "Rechne die gezählten Impulse auf die Messzeit der Probe um.",
        `$\\frac{${null100}}{10} = ${tex(bg)}$ Impulse in 10 s.`),
      step("Ergänze die korrigierten Werte (Netto-Impulse ohne Nulleffekt).",
        [tabelle(["Zeit", "gemessen", "netto"], zeilen)],
        "Von jeder Messung muss der Anteil abgezogen werden, der ohne Probe auch da wäre.",
        `Netto: gemessen minus ${de(bg)}, also ${netto.join("; ")}.`),
      step("Zeichne die Abklingkurve durch die Netto-Werte. Setze A auf die senkrechte Achse, B weiter rechts auf die Kurve und die Asymptote bei 0.",
        [bild],
        "Eine Abklingkurve beginnt beim ersten Wert und geht möglichst nah an allen Punkten vorbei.",
        `Die Kurve beginnt bei etwa ${netto[0]} und nähert sich 0.`),
      step("Lies aus deiner Kurve die Halbwertszeit ab.",
        [groesse(T, "s", "$T_{\\frac{1}{2}} =$", ["s", "min", "1/s"], 0.1, [
          { value: 2 * T, message: "Nach dieser Zeit ist nur noch ein Viertel übrig. Wann ist es genau die Hälfte?" },
          { value: T / 2, message: "Ist die Zählrate zu diesem Zeitpunkt wirklich schon halb so groß wie am Anfang?" },
        ])],
        "Halbiere den Anfangswert und suche auf deiner Kurve die Zeit dazu.",
        `Von ${netto[0]} auf ${netto[0]! / 2} dauert es etwa ${zg(T, "s")}.`),
    ],
  };
};

/** Kurze Fassungen der Zusammenhänge statt der langen Sätze des Messreihen-Schemas */
const kurzModell = (text: string) =>
  text.includes("antiproportional") ? "antiproportional zur Zeit"
    : text.includes("vervierfacht") ? "proportional zum Quadrat der Zeit"
      : text.includes("demselben Faktor") ? "gleicher Faktor je Zeitschritt"
        : text.includes("Ursprungsgeraden") ? "proportional zur Zeit"
          : "linear, aber nicht proportional";

const auswerten3: Gen = (rng) => {
  const s = pick(rng, [
    { name: "Barium-137m", unit: "min", dt: 1.5 }, { name: "Radon-220", unit: "min", dt: 0.5 },
    { name: "Technetium-99m", unit: "h", dt: 3 }, { name: "Natrium-24", unit: "h", dt: 8 },
    { name: "Iod-131", unit: "d", dt: 4 }, { name: "Radon-222", unit: "d", dt: 2 },
    { name: "Gold-198", unit: "d", dt: 1.5 }, { name: "Fluor-18", unit: "min", dt: 60 },
  ]);
  const T: Record<string, number> = { "Barium-137m": 2.6, "Radon-220": 0.93, "Technetium-99m": 6, "Natrium-24": 15, "Iod-131": 8, "Radon-222": 3.8, "Gold-198": 2.7, "Fluor-18": 110 };
  // kleine Zahlenwerte in kBq: die ln-Achse beginnt bei 0 und wird trotzdem gut ausgenutzt
  const A0 = pick(rng, [16, 20, 25, 30]);
  const lambda = LN2 / T[s.name]!;
  const reihe = messreihe({
    aufgabe: `Die Aktivität einer Probe mit ${s.name} wurde über die Zeit gemessen. Bestimme daraus die Halbwertszeit.`,
    stufe: 3,
    x: { symbol: "t", name: "Zeit", einheit: s.unit },
    y: { symbol: "A", name: "Aktivität", einheit: "kBq" },
    xs: [1, 2, 3, 4, 5, 6].map((i) => rund(i * s.dt, 6)),
    modell: "exponentiell",
    params: [A0, -lambda],
    rauschen: 0.02,
    stellen: 1,
    steigung: { einheit: `1/${s.unit}`, units: [`1/${s.unit}`, s.unit, "kBq"] },
    ergebnis: {
      symbol: "T", name: "Halbwertszeit", einheit: s.unit,
      aus: (m) => -LN2 / m,
      formel: "$T = -\\frac{\\ln(2)}{m}$",
    },
    deutung: {
      richtig: "$m = -\\lambda$",
      falsch: [
        { text: "$m = \\lambda$", grund: "Vergleiche das Vorzeichen: Steigt oder fällt die Gerade?" },
        { text: "$m = -T_{\\frac{1}{2}}$", grund: "Die Halbwertszeit ist eine Zeit. Vergleiche die Einheit der Steigung." },
        { text: "$m = -\\frac{1}{\\lambda}$", grund: "Logarithmiere $A(t) = A_0 \\cdot e^{-\\lambda \\cdot t}$ und lies den Faktor vor $t$ ab." },
      ],
    },
  }, rng);
  // Spalte rechnen und Gerade zeichnen als zwei Schritte: auf dem Tablet passt beides nicht zusammen
  const steps = reihe.steps.flatMap((st, i) => {
    if (i === 0) return [{
      ...st, content: st.content.map((c) => (c.t === "choice" ? { ...c, options: c.options.map(kurzModell) } : c)),
      explanation: "In gleichen Zeitschritten wird $A$ immer mit demselben Faktor malgenommen.",
    }];
    const tab = st.content.find((c) => c.t === "table");
    const bild = st.content.find((c) => c.t === "coord");
    if (i === 1 && !tab && !bild) return [{ ...st, hint: "Welche Rechnung macht aus gleichen Faktoren gleiche Unterschiede?" }];
    if (!tab || !bild) return [st];
    return [
      step("Ergänze in der Tabelle drei Werte der neuen Spalte. Rechne mit $A$ in $\\mathsf{kBq}$ und runde auf Hundertstel.",
        [tab], "Tippe ln und dann den Zahlenwert von $A$ in den Taschenrechner.", st.explanation.split(" Eine gute")[0]!),
      step("Zeichne die Ausgleichsgerade durch die neuen Werte.",
        [bild], "Etwa gleich viele Punkte sollen über und unter der Geraden liegen.", st.explanation.slice(st.explanation.indexOf("Eine gute"))),
    ];
  });
  return { intro: reihe.intro, steps };
};

// ---------------------------------------------------------------------------
// Abklingvorgänge übertragen (eA)

const PROZESS_JA = [
  "Entladung eines Kondensators über einen Widerstand",
  "Intensität von γ-Strahlung hinter immer dickeren Bleiplatten",
  "Stromstärke beim Abschalten einer Spule über einen Widerstand",
  "Temperaturunterschied zwischen heißem Tee und Zimmer beim Abkühlen",
  "Höhe von zerfallendem Bierschaum (in guter Näherung)",
  "Amplitude einer gedämpften Schwingung mit geschwindigkeitsproportionaler Reibung",
];
const PROZESS_NEIN = [
  { text: "Wasserstand eines Tanks, aus dem eine Pumpe gleichmäßig abpumpt", grund: "Hier sinkt der Stand in gleichen Zeiten um gleich viel, nicht um den gleichen Anteil." },
  { text: "Höhe eines frei fallenden Balls über dem Boden", grund: "Die Höhe nimmt quadratisch mit der Zeit ab." },
  { text: "Elektrische Feldstärke mit wachsendem Abstand von einer Punktladung", grund: "Sie fällt wie $\\frac{1}{r^2}$, nicht mit festem Faktor je gleichem Abstand." },
  { text: "Auslenkung eines ungedämpften Federpendels über die Zeit", grund: "Sie schwankt wie eine Sinuskurve und klingt nicht ab." },
  { text: "Spannung an einem Akku, der mit gleichem Strom entladen wird", grund: "Dafür gibt es kein Gesetz mit festem Faktor je Zeit." },
];

const abklingen1: Gen = (rng) => {
  const h = pick(rng, [1.5, 2, 2.5, 3]);
  const A0 = 100;
  const kurven = shuffled(rng, [
    { art: "exp", fn: `${A0}*0.5^(x/${h})` },
    { art: "kehr", fn: `${A0}/(1+x/${h})` },
    { art: "linear", fn: `${A0}-${A0 / (2 * h)}*x` },
  ]);
  const namen = ["A", "B", "C"];
  const richtig = kurven.findIndex((k) => k.art === "exp");
  const ylist = (art: string) => kurven.findIndex((k) => k.art === art);
  const bild: Content = {
    t: "coord", xMax: 3 * h, yMax: 110, xStep: h / 2, yStep: 10, xLabelEvery: h, yLabelEvery: 50,
    xLabel: "Zeit", yLabel: "Größe in %",
    graphs: kurven.map((k, i) => ({ fn: k.fn, domain: [0, k.art === "linear" ? 2 * h : 3 * h] as [number, number], label: namen[i] })),
  };
  return {
    intro: [...intro("Drei Vorgänge klingen ab."), bild],
    steps: [
      step("Welche Kurve verläuft wie ein radioaktiver Zerfall?",
        [wahl(rng, `Kurve ${namen[richtig]}`, [
          { text: `Kurve ${namen[ylist("kehr")]}`, grund: "Vergleiche die Zeit von 100 % auf 50 % mit der Zeit von 50 % auf 25 %. Sind sie gleich lang?" },
          { text: `Kurve ${namen[ylist("linear")]}`, grund: "Diese Kurve erreicht den Wert 0. Passt das zu einem Zerfall, bei dem stets ein Anteil bleibt?" },
        ])],
        "Beim Zerfall dauert jede Halbierung gleich lang. Prüfe das an jeder Kurve zweimal.",
        `Nur Kurve ${namen[richtig]} halbiert sich in gleichen Abständen: 100 %, 50 %, 25 %.`),
      (() => {
        const ja = pickN(rng, PROZESS_JA, 2);
        const nein = pickN(rng, PROZESS_NEIN, 3);
        return mehrfach(rng, "Welche Vorgänge lassen sich ebenso mit einer Exponentialfunktion beschreiben?", ja, nein,
          "Frage bei jedem Vorgang: Ist die Abnahme in jeder Zeitspanne ein fester Anteil des noch Vorhandenen?",
          `Exponentiell: ${ja.join("; ")}. Bei ihnen ist die Änderung proportional zu dem, was noch da ist.`);
      })(),
    ],
  };
};

const abklingen2: Gen = (rng) => {
  const spule = between(rng, 0, 2);
  if (spule === 0) {
    const R = pick(rng, [10, 20, 47, 100]), C = pick(rng, [100, 220, 470, 1000]);
    const lam = rund(1000 / (R * C), 4);
    const paare = pickN(rng, [
      { links: "Anzahl $N$ der Kerne", rechts: "Ladung $Q$", grund: "Was wird beim Entladen weniger, so wie die Zahl der Kerne?" },
      { links: "Anfangszahl $N_0$", rechts: "Anfangsladung $Q_0$", grund: "Was ist zu Beginn auf dem Kondensator vorhanden?" },
      { links: "Aktivität $A$", rechts: "Entladestrom $I$", grund: "Die Aktivität ist die Zahl der Zerfälle je Zeit. Welche Größe ist beim Kondensator die Ladung je Zeit?" },
    ], 3);
    return {
      intro: intro(`Ein Kondensator mit $C = ${tex(C)}\\,${u("µF")}$ entlädt sich über $R = ${tex(R)}\\,${u("kΩ")}$.`),
      steps: [
        step("Ordne jeder Größe beim Zerfall die passende Größe bei der Entladung zu.",
          [zuordnen(rng, paare, ["Widerstand $R$", "Kapazität $C$"])],
          "Stelle $N(t) = N_0 \\cdot e^{-\\lambda \\cdot t}$ neben $Q(t) = Q_0 \\cdot e^{-\\frac{t}{R \\cdot C}}$.",
          paare.map((p) => `${p.links} entspricht ${p.rechts}.`).join(" ")),
        step("Welchen Wert hat beim Kondensator die Größe, die der Zerfallskonstante entspricht?",
          [groesse(lam, "1/s", "$\\lambda =$", ["1/s", "s", "µF"], 0.02, [
            { value: rund((R * C) / 1000, 4), message: "Das ist die Zeitkonstante $R \\cdot C$. Welche Einheit hat $\\lambda$?" },
            { value: rund(1 / (R * C), 4), message: "Rechne die Einheiten um: $k\\Omega$ und $\\mu F$ ergeben Millisekunden." },
          ])],
          "Rechne $R$ und $C$ in Grundeinheiten um, dann bilde den Kehrwert des Produkts.",
          `$\\lambda = \\frac{1}{R \\cdot C} = ${tex(lam)}\\,${u("1/s")}$`),
      ],
    };
  }
  if (spule === 1) {
    const s = pick(rng, [
      { stoff: "Blei", quelle: "Cobalt-60", d: 1.2 }, { stoff: "Blei", quelle: "Caesium-137", d: 0.65 }, { stoff: "Eisen", quelle: "Cobalt-60", d: 2.1 },
      { stoff: "Aluminium", quelle: "Cobalt-60", d: 4.6 }, { stoff: "Beton", quelle: "Cobalt-60", d: 6.2 }, { stoff: "Wasser", quelle: "Cobalt-60", d: 11 },
    ]);
    const mu = rund(LN2 / s.d, 4);
    const paare = pickN(rng, [
      { links: "Anzahl $N$ der Kerne", rechts: "Intensität $I$ der Strahlung", grund: "Welche Größe wird beim Durchgang durch den Stoff kleiner?" },
      { links: "Zeit $t$", rechts: "Schichtdicke $x$", grund: "Wovon hängt die Abnahme beim Abschirmen ab?" },
      { links: "Halbwertszeit $T_{\\frac{1}{2}}$", rechts: "Halbwertsdicke $d_{\\frac{1}{2}}$", grund: "Welche Länge halbiert die Intensität?" },
      { links: "Anfangszahl $N_0$", rechts: "Intensität $I_0$ ohne Abschirmung", grund: "Was ist vor der ersten Schicht vorhanden?" },
    ], 4);
    return {
      intro: intro(`Für γ-Strahlung aus ${s.quelle} hat ${s.stoff} die Halbwertsdicke ${zg(s.d, "cm")}.`),
      steps: [
        step("Ordne jeder Größe beim Zerfall die passende Größe bei der Abschirmung zu.",
          [zuordnen(rng, paare, ["Dichte des Stoffs", "Energie eines γ-Quants"])],
          "Stelle $N(t) = N_0 \\cdot e^{-\\lambda \\cdot t}$ neben $I(x) = I_0 \\cdot e^{-\\mu \\cdot x}$.",
          paare.map((p) => `${p.links} entspricht ${p.rechts}.`).join(" ")),
        step("Berechne den Absorptionskoeffizienten $\\mu$.",
          [groesse(mu, "1/cm", "$\\mu =$", ["1/cm", "1/m", "cm"], 0.02, [
            { value: rund(1 / s.d, 4), message: "Es fehlt der Faktor, der die Halbierung beschreibt." },
            { value: rund(s.d / LN2, 4), message: "Zähler und Nenner sind vertauscht. Welche Einheit hat $\\mu$?" },
          ])],
          "$\\mu$ hängt mit der Halbwertsdicke so zusammen wie $\\lambda$ mit der Halbwertszeit.",
          `$\\mu = \\frac{\\ln(2)}{d_{\\frac{1}{2}}} = ${tex(mu)}\\,${u("1/cm")}$`),
      ],
    };
  }
  const L = pick(rng, [0.5, 1, 2, 4]), R = pick(rng, [10, 20, 50, 100]);
  const lam = rund(R / L, 4);
  const paare = pickN(rng, [
    { links: "Anzahl $N$ der Kerne", rechts: "Stromstärke $I$", grund: "Welche Größe wird beim Abschalten kleiner?" },
    { links: "Anfangszahl $N_0$", rechts: "Anfangsstrom $I_0$", grund: "Was fließt im Moment des Abschaltens?" },
    { links: "Zerfallskonstante $\\lambda$", rechts: "$\\frac{R}{L}$", grund: "Vergleiche die Exponenten: $e^{-\\lambda \\cdot t}$ und $e^{-\\frac{R}{L} \\cdot t}$." },
  ], 3);
  return {
    intro: intro(`Eine Spule mit $L = ${tex(L)}\\,${u("H")}$ wird abgeschaltet, ihr Strom fließt über $R = ${tex(R)}\\,${u("Ω")}$ weiter. Es gilt $I(t) = I_0 \\cdot e^{-\\frac{R}{L} \\cdot t}$.`),
    steps: [
      step("Ordne jeder Größe beim Zerfall die passende Größe beim Abschalten zu.",
        [zuordnen(rng, paare, ["$\\frac{L}{R}$", "$R \\cdot L$", "Induktivität $L$"])],
        "Vergleiche die beiden Exponentialfunktionen Stelle für Stelle.",
        paare.map((p) => `${p.links} entspricht ${p.rechts}.`).join(" ")),
      step("Nach welcher Zeit ist der Strom auf die Hälfte gesunken?",
        [groesse(LN2 / lam, "s", "$T_{\\frac{1}{2}} =$", ["s", "ms", "H"], 0.02, [
          { value: rund(1 / lam, 4), message: "Das ist die Zeitkonstante $\\frac{L}{R}$. Gesucht ist die Zeit bis zur Hälfte." },
          { value: rund(LN2 * lam, 4), message: "Prüfe die Einheit: Du brauchst eine Zeit, also $L$ durch $R$." },
        ])],
        "Die Halbwertszeit folgt aus dem Exponenten so wie beim radioaktiven Zerfall.",
        `$T_{\\frac{1}{2}} = \\frac{\\ln(2) \\cdot L}{R} = ${tex(rund(LN2 / lam, 4))}\\,${u("s")}$`),
    ],
  };
};

const ABKLING = [
  { was: "Bierschaum", die: "die Höhe", groesse: "h", unit: "cm", name: "Höhe", t: "s", dx: 20, A0: 16, aufgabe: "Die Höhe des Schaums in einem Glas wird gemessen." },
  { was: "Tee", die: "der Temperaturunterschied", groesse: "Δθ", unit: "K", name: "Temperaturunterschied zum Zimmer", t: "min", dx: 5, A0: 64, aufgabe: "Heißer Tee kühlt ab. Gemessen wird der Temperaturunterschied zum Zimmer." },
  { was: "Blei", die: "die Zählrate", groesse: "Z", unit: "1/s", name: "Zählrate", t: "cm", dx: 0.5, A0: 80, aufgabe: "Hinter Bleiplatten wird die Zählrate einer γ-Quelle gemessen." },
  { was: "Kondensator", die: "die Spannung", groesse: "U", unit: "V", name: "Spannung", t: "s", dx: 10, A0: 12, aufgabe: "Ein Kondensator entlädt sich. Gemessen wird seine Spannung." },
  { was: "Spule", die: "die Stromstärke", groesse: "I", unit: "mA", name: "Stromstärke", t: "ms", dx: 2, A0: 48, aufgabe: "Eine Spule wird abgeschaltet. Gemessen wird die Stromstärke." },
  { was: "Pendel", die: "die Amplitude", groesse: "s", unit: "cm", name: "Amplitude", t: "s", dx: 15, A0: 24, aufgabe: "Ein gedämpftes Pendel schwingt aus. Gemessen wird seine Amplitude." },
];

const abklingen3: Gen = (rng) => {
  const s = pick(rng, ABKLING);
  const yStep = s.A0 / 16;
  const snapY = s.A0 / 32;
  // Die Musterkurve geht durch einen Rasterpunkt bei vier Messabständen (m Rasterschritte hoch). Die Halbwertszeit ist
  // dann etwa 1,66, 2,38 oder 2,83 Messabstände: kein Messpunkt liegt auf dem halben Anfangswert, man braucht die Kurve.
  const m = pick(rng, [6, 10, 12]);
  const bAt = rund(4 * s.dx, 6);
  const b = rund((m / 32) ** (1 / bAt), 12);
  const h = rund(Math.LN2 / -Math.log(b), 6);
  const punkte: Pt[] = [0, 1, 2, 3, 4, 5, 6].map((k) => {
    const wahr = s.A0 * b ** (k * s.dx);
    const mit = k === 0 ? wahr : wahr * (1 + (rng() - 0.5) * 0.06);
    return [rund(k * s.dx, 6), rund(Math.round(mit / snapY) * snapY, 6)] as Pt;
  });
  const curve: CurveGap = {
    gap: "curve", kind: "exp", achsenAsymptote: true, answer: { a: s.A0, b, c: 0 }, bAt, snapY,
    fitTo: { points: punkte, maxWorse: rund(0.012 * s.A0, 4) },
  };
  const teil = pick(rng, [5, 6, 10, 12]);
  const grenze = rund(s.A0 / teil, 2);
  const weit = rund(h * Math.log2(s.A0 / grenze), 4);
  const bild: Content = {
    t: "coord", xMax: rund(6 * s.dx, 6), yMax: rund(s.A0 + 2 * yStep, 6), xStep: s.dx, yStep, xLabelEvery: s.dx, yLabelEvery: s.A0 / 4,
    xLabel: achsenName(s.t === "cm" ? "x" : "t", s.t), yLabel: achsenName(s.groesse, s.unit), dots: punkte, draw: [curve],
  };
  const sym = s.t === "cm" ? "d" : "T";
  // die waagerechte Achse ist je nach Szene eine Zeit oder eine Bleidicke
  const dicke = s.t === "cm";
  return {
    intro: intro(s.aufgabe),
    steps: [
      step("Zeichne die Abklingkurve durch die Messpunkte. Setze A auf die senkrechte Achse, B weiter rechts auf die Kurve und die Asymptote bei 0.",
        [bild],
        "Eine Abklingkurve beginnt beim ersten Messwert und nähert sich für große Werte der waagerechten Achse.",
        `Die Kurve beginnt bei ${zg(s.A0, s.unit)} und halbiert sich in gleichen Abständen.`),
      step(`Lies aus deiner Kurve ab: ${dicke ? "Ab welcher Bleidicke" : "Nach welcher Zeit"} ist ${s.die} nur noch halb so groß wie am Anfang?`,
        [groesse(h, s.t, `$${sym}_{\\frac{1}{2}} =$`, [s.t, s.unit], 0.15, [
          { value: 2 * h, message: "Dort ist nur noch ein Viertel übrig. Gesucht ist die Hälfte." },
          { value: h / 2, message: "Prüfe am Diagramm: Ist der Wert dort wirklich schon halb so groß?" },
        ])],
        "Halbiere den Anfangswert und lies an der Kurve ab, wo sie diesen Wert erreicht.",
        `Von ${zg(s.A0, s.unit)} auf ${zg(s.A0 / 2, s.unit)} sind es etwa ${zg(rund(h, 2), s.t)}.`),
      step(`${dicke ? "Ab welcher Bleidicke" : "Nach welcher Zeit"} ist ${s.die} auf ${de(grenze)} ${s.unit === "1/s" ? `$${u("1/s")}$` : `$${u(s.unit)}$`} gesunken? Rechne mit deinem abgelesenen Wert.`,
        [groesse(weit, s.t, `$${s.t === "cm" ? "x" : "t"} =$`, [s.t, s.unit], 0.16, [
          { value: rund(h * (teil / 2), 4), message: "Die Größe sinkt nicht gleichmäßig. Wie oft muss halbiert werden?" },
          { value: rund(h * Math.log(teil), 4), message: dicke ? "Prüfe die Basis: Mit jeder Halbwertsdicke wird halbiert." : "Prüfe die Basis: In jeder Halbwertszeit wird halbiert." },
        ])],
        "Wie oft muss man den Anfangswert halbieren, bis dieser Wert erreicht ist? Das darf eine Kommazahl sein.",
        `$\\left(\\frac{1}{2}\\right)^{n} = \\frac{${tex(grenze)}}{${s.A0}}$ ergibt $n \\approx ${tex(rund(Math.log2(s.A0 / grenze), 3))}$. Damit ${dicke ? "ist die Dicke" : "ist die Zeit"} $n \\cdot ${sym}_{\\frac{1}{2}} \\approx ${tex(weit)}\\,${u(s.t)}$.`),
    ],
  };
};

// ---------------------------------------------------------------------------
// Statistik (eA)

/** Abweichungen vom Mittelwert, Summe null */
const KURZ: number[][] = [[-3, 2, -1, 3, -1], [2, -3, 3, -2, 0], [-2, 3, 1, -3, 1], [3, -1, -3, 2, -1], [-1, -3, 4, -2, 2], [4, -2, 1, -3, 0], [-3, 1, -2, 3, 1], [1, -2, -3, 2, 2]];
const LANG: number[][] = [[-12, 8, -4, 14, -6], [9, -11, 13, -8, -3], [-7, 10, 3, -14, 8], [15, -5, -12, 6, -4], [-4, -13, 11, -2, 8], [6, -9, -2, 12, -7], [-10, 7, -3, 9, -3], [5, -8, -10, 11, 2]];

const STREU_FRAGEN = [
  {
    f: "Was zeigt der Vergleich der Prozentwerte?",
    r: "Bei großen Impulszahlen streuen die Werte relativ weniger.",
    w: [
      { text: "Bei kleinen Impulszahlen streuen die Werte relativ weniger.", grund: "Vergleiche die beiden Prozentwerte, die du eben berechnet hast." },
      { text: "Die Streuung in Prozent ist in beiden Reihen gleich groß.", grund: "Deine Prozentwerte sind sehr verschieden." },
      { text: "Das Zählrohr zählt bei kurzer Messzeit falsch.", grund: "Radioaktive Zerfälle geschehen zufällig. Auch ein gutes Zählrohr zeigt Streuung." },
    ],
    h: "Vergleiche die Prozentwerte, nicht die Abstände in Impulsen.",
    e: "Der Zerfall ist zufällig. Je mehr Impulse gezählt werden, desto kleiner ist die Streuung im Vergleich zum Mittelwert.",
  },
  {
    f: "Was geschieht mit der Streuung, wenn viel mehr Impulse gezählt werden?",
    r: "In Impulsen wird sie größer, im Verhältnis zum Mittelwert kleiner.",
    w: [
      { text: "In Impulsen und im Verhältnis zum Mittelwert wird sie kleiner.", grund: "Vergleiche auch die Abstände in Impulsen: Welche Reihe hat den größeren?" },
      { text: "In Impulsen und im Verhältnis zum Mittelwert wird sie größer.", grund: "Vergleiche die beiden Prozentwerte." },
      { text: "In Impulsen wird sie kleiner, im Verhältnis zum Mittelwert größer.", grund: "Vergleiche die Abstände und die Prozentwerte noch einmal Zeile für Zeile." },
    ],
    h: "Betrachte nacheinander den Abstand in Impulsen und den Anteil am Mittelwert.",
    e: "Der Abstand in Impulsen wächst etwa wie die Wurzel aus der Impulszahl. Der Anteil am Mittelwert wird deshalb kleiner.",
  },
  {
    f: "Mit welcher Reihe lässt sich die Zählrate der Quelle genauer angeben?",
    r: "Mit Reihe B, weil ihre Werte im Verhältnis zum Mittelwert weniger streuen.",
    w: [
      { text: "Mit Reihe A, weil ihre Werte in Impulsen näher beieinander liegen.", grund: "Kleine Zahlen haben kleine Abstände. Vergleiche die Anteile am Mittelwert." },
      { text: "Mit beiden gleich genau, weil die Quelle dieselbe ist.", grund: "Die Quelle ist gleich, aber die Zahl der gezählten Impulse nicht. Vergleiche die Prozentwerte." },
      { text: "Mit Reihe A, weil in kurzer Zeit weniger Zerfälle stören können.", grund: "Die Zerfälle sind das, was gemessen wird. Vergleiche die Prozentwerte." },
    ],
    h: "Genauer heißt: Die Schwankung ist klein im Verhältnis zum Wert.",
    e: "Reihe B zählt viel mehr Impulse, ihre relative Streuung ist kleiner.",
  },
];

const statistik1: Gen = (rng) => {
  const mu = between(rng, 6, 12);
  const kurz = pick(rng, KURZ).map((d) => mu + d);
  const faktor = pick(rng, [50, 80, 100]);
  // Streuung der langen Messung wie bei echten Zählungen etwa √N, Summe der Abweichungen null
  const ab = pick(rng, LANG).map((d) => Math.round((d * Math.sqrt(mu * faktor)) / 10));
  ab[4] = ab[4]! - ab.reduce((a, b) => a + b, 0);
  const lang = ab.map((d) => mu * faktor + d);
  const spanne = (w: number[]) => Math.max(...w) - Math.min(...w);
  const rel = (w: number[], m: number) => Number(((100 * spanne(w)) / m).toFixed(1));
  const rKurz = rel(kurz, mu), rLang = rel(lang, mu * faktor);
  const zeilen: Inline[][][] = [
    [["A: 1 s je Messung"], [kurz.join("; ")], [zahl(mu, { tolerance: 0.05 })], [zahl(rKurz, { unit: "%", tolerance: 0.6, fehler: [{ wert: spanne(kurz), frage: "Das ist der Abstand in Impulsen. Gefragt ist er als Anteil am Mittelwert." }].filter((f) => f.wert !== mu && Math.abs(f.wert - rLang) > 1.2) })]],
    [[`B: ${faktor} s je Messung`], [lang.join("; ")], [zahl(mu * faktor, { tolerance: 0.5 })], [zahl(rLang, { unit: "%", tolerance: 0.6, fehler: [{ wert: spanne(lang), frage: "Das ist der Abstand in Impulsen. Gefragt ist er als Anteil am Mittelwert." }].filter((f) => Math.abs(f.wert - rKurz) > 1.2) })]],
  ];
  return {
    intro: intro("Dieselbe Quelle wird zweimal je fünfmal gemessen. Die Zahlen sind die gezählten Impulse."),
    steps: [
      step("Berechne je Reihe den Mittelwert und den Abstand zwischen größtem und kleinstem Wert in Prozent des Mittelwerts (eine Nachkommastelle).",
        [tabelle(["Reihe", "Impulse", "Mittelwert", "Streubreite in %"], zeilen)],
        "Teile die Differenz aus größtem und kleinstem Wert durch den Mittelwert und multipliziere mit 100.",
        `A: Mittelwert ${mu}, Streubreite ${de(rKurz)} %. B: Mittelwert ${mu * faktor}, Streubreite ${de(rLang)} %.`),
      frageSchritt(rng, pick(rng, STREU_FRAGEN)),
    ],
  };
};

const QUADRATE = [100, 144, 196, 225, 256, 324, 400, 484, 576, 625, 900, 1024, 1600, 2500];
const statistik2: Gen = (rng) => {
  const N1 = pick(rng, QUADRATE);
  const w1 = Math.sqrt(N1);
  const gleich = rng() < 0.5;
  // Abstand in Einheiten der Unsicherheiten: deutlich überlappend (0,8) oder klar getrennt (3,5)
  const N2 = Math.round(N1 + (gleich ? 0.8 : 3.6) * (w1 + Math.sqrt(N1)));
  const w2 = rund(Math.sqrt(N2), 3);
  const u1 = N1 - w1, o1 = N1 + w1, u2 = Number((N2 - w2).toFixed(1)), o2 = Number((N2 + w2).toFixed(1));
  const zeilen: Inline[][][] = [
    [["1"], [String(N1)], [zahl(w1, { tolerance: 0.1, fehler: [{ wert: N1 / 2, frage: "Die Unsicherheit ist viel kleiner. Welche Rechenart gehört zu $\\sqrt{N}$?" }] })], [zahl(u1, { tolerance: 0.2 })], [zahl(o1, { tolerance: 0.2 })]],
    [["2"], [String(N2)], [zahl(Number(w2.toFixed(1)), { tolerance: 0.6, fehler: [{ wert: N2 / 2, frage: "Die Unsicherheit ist viel kleiner. Welche Rechenart gehört zu $\\sqrt{N}$?" }] })], [zahl(u2, { tolerance: 0.6 })], [zahl(o2, { tolerance: 0.6 })]],
  ];
  const zweit = u2 <= o1 && o2 >= u1;
  const rel = rund((100 * w1) / N1, 3);
  return {
    intro: intro("Zwei Messungen derselben Dauer liefern verschiedene Impulszahlen. Die Unsicherheit einer Zählung ist $\\Delta N = \\sqrt{N}$."),
    steps: [
      step("Berechne für beide Messungen $\\Delta N$ und die Grenzen $N - \\Delta N$ und $N + \\Delta N$. Runde auf eine Nachkommastelle.",
        [tabelle(["Messung", "$N$", "$\\Delta N$", "untere Grenze", "obere Grenze"], zeilen)],
        "Ziehe die Wurzel aus der Impulszahl. Ziehe sie einmal ab und zähle sie einmal dazu.",
        `Messung 1: ${de(u1)} bis ${de(o1)}. Messung 2: ${de(u2, 5)} bis ${de(o2, 5)}.`),
      step("Wie groß ist die relative Unsicherheit der ersten Messung?",
        [{ t: "text", parts: ["$\\frac{\\Delta N}{N} =$ ", zahl(rel, { unit: "%", relTolerance: 0.02, fehler: [
          { wert: rund(w1, 3), frage: "Das ist die absolute Unsicherheit. Gefragt ist ihr Anteil an $N$." },
          { wert: rund(w1 / N1, 3), frage: "Das ist der Anteil als Zahl. Gefragt ist er in Prozent." },
        ] })] }],
        "Teile die Unsicherheit durch die Impulszahl und gib den Anteil in Prozent an.",
        `$\\frac{${tex(w1)}}{${N1}} = ${tex(rel)}\\,\\%$`),
      step("Sind die beiden Ergebnisse miteinander verträglich?",
        [wahl(rng, zweit ? "Ja, die Bereiche überschneiden sich." : "Nein, die Bereiche überschneiden sich nicht.", [
          zweit
            ? { text: "Nein, die Bereiche überschneiden sich nicht.", grund: "Vergleiche die obere Grenze des kleineren Werts mit der unteren Grenze des größeren." }
            : { text: "Ja, die Bereiche überschneiden sich.", grund: "Vergleiche die obere Grenze des kleineren Werts mit der unteren Grenze des größeren." },
          { text: "Das lässt sich erst sagen, wenn die Werte genau gleich sind.", grund: "Zählungen sind zufällig. Genau gleiche Werte braucht man nicht." },
          { text: "Nein, verschiedene Zahlen bedeuten immer verschiedene Quellen.", grund: "Auch dieselbe Quelle liefert zufällig schwankende Zahlen." },
        ])],
        "Überlappen die Bereiche, kann der Unterschied durch Zufall entstanden sein.",
        zweit ? "Die Bereiche überlappen, der Unterschied kann zufällig sein." : "Die Bereiche überlappen nicht, der Unterschied ist zu groß für bloßen Zufall."),
    ],
  };
};

const ZEIT_FRAGEN = [
  ...([["die Hälfte", 4, [2, 8, 16]], ["ein Drittel", 9, [3, 6, 27]], ["ein Viertel", 16, [4, 8, 64]]] as const).map(([anteil, k, andere]) => ({
    f: `Wievielmal so lange muss gemessen werden, um die relative Unsicherheit auf ${anteil} zu drücken?`,
    r: `${k}-mal so lange`,
    w: andere.map((x) => ({ text: `${x}-mal so lange`, grund: "Die relative Unsicherheit ist $\\frac{1}{\\sqrt{N}}$. Um welchen Faktor muss $N$ wachsen?" })),
    h: "Wie muss sich $N$ ändern, damit $\\frac{1}{\\sqrt{N}}$ so klein wird? $N$ wächst wie die Messzeit.",
    e: `Die Unsicherheit sinkt wie $\\frac{1}{\\sqrt{N}}$. Dafür braucht man die ${k}-fache Impulszahl, also die ${k}-fache Zeit.`,
  })),
  {
    f: "Du misst doppelt so lange. Auf welchen Anteil sinkt die relative Unsicherheit ungefähr?",
    r: "Auf etwa 71 %",
    w: [
      { text: "Auf 50 %", grund: "Die Impulszahl verdoppelt sich. Wie hängt $\\frac{1}{\\sqrt{N}}$ davon ab?" },
      { text: "Auf 25 %", grund: "Dafür müsste $N$ 16-mal so groß sein." },
      { text: "Auf etwa 141 %", grund: "Mehr Impulse machen die Messung genauer. Welcher Faktor gehört in den Nenner?" },
    ],
    h: "Ersetze $N$ durch $2 \\cdot N$ in $\\frac{1}{\\sqrt{N}}$.",
    e: "Aus $\\frac{1}{\\sqrt{2 \\cdot N}}$ folgt der Faktor $\\frac{1}{\\sqrt{2}} \\approx 0{,}71$.",
  },
];

const statistik3: Gen = (rng) => {
  const t0 = pick(rng, [10, 20]);
  const R = pick(rng, [2, 4, 5, 8, 16, 20, 25, 40]);
  const N0 = R * t0;
  // die alte Messung ist immer deutlich ungenauer als das Ziel
  const p = pick(rng, [1, 2, 4, 5].filter((x) => (100 / x) ** 2 >= 4 * N0));
  const N = (100 / p) ** 2;
  const t = rund(N / R, 4);
  return {
    intro: intro(`In ${t0} s wurden ${N0} Impulse gezählt. Die relative Unsicherheit soll künftig nur ${p} % betragen.`),
    steps: [
      step("Wie viele Impulse müssen dafür gezählt werden?",
        [{ t: "text", parts: ["$N =$ ", zahl(N, { fehler: [
          { wert: 100 / p, frage: "Die Unsicherheit ist $\\sqrt{N}$, nicht $N$. Was folgt für $N$?" },
          { wert: 10000 / p, frage: "Prüfe das Quadrat: Was wird beim Auflösen nach $N$ alles quadriert?" },
        ] })] }],
        "Die relative Unsicherheit ist $\\frac{\\sqrt{N}}{N} = \\frac{1}{\\sqrt{N}}$. Löse nach $N$ auf.",
        `$\\frac{1}{\\sqrt{N}} = \\frac{${p}}{100}$, also $N = \\left(\\frac{100}{${p}}\\right)^2 = ${tex(N)}$.`),
      step("Wie lange muss gemessen werden?",
        [groesse(t, "s", "$t =$", ["s", "min", "h", "1/s"], 0.02, [
          { value: rund(N / N0, 4), message: "Teile durch die Zählrate, nicht durch die Impulszahl der ersten Messung." },
          { value: rund((N * N0) / t0, 4), message: "Die Zählrate ist Impulse je Sekunde. Musst du teilen oder malnehmen?" },
        ])],
        "Bestimme zuerst die Zählrate aus der ersten Messung.",
        `Rate $\\frac{${N0}}{${t0}\\,${u("s")}} = ${tex(R)}\\,${u("1/s")}$, also $t = \\frac{${tex(N)}}{${tex(R)}\\,${u("1/s")}} = ${tex(t)}\\,${u("s")}$.`),
      frageSchritt(rng, pick(rng, ZEIT_FRAGEN)),
    ],
  };
};

// ---------------------------------------------------------------------------
// Differenzenverfahren (eA)

const diff1: Gen = (rng) => {
  const s = pick(rng, [
    { N0: 20000, l: 0.05, dt: 2, u: "s" }, { N0: 30000, l: 0.02, dt: 5, u: "s" }, { N0: 50000, l: 0.04, dt: 5, u: "min" }, { N0: 40000, l: 0.1, dt: 1, u: "h" },
    { N0: 60000, l: 0.01, dt: 10, u: "d" }, { N0: 80000, l: 0.03, dt: 5, u: "min" }, { N0: 25000, l: 0.08, dt: 2, u: "h" }, { N0: 90000, l: 0.05, dt: 4, u: "d" },
  ]);
  const N0 = s.N0 * pick(rng, [1, 2, 3]);
  const x = rund(s.l * s.dt, 6);
  const dN = -Math.round(N0 * x);
  const N1 = N0 + dN;
  return {
    intro: intro(`In einer Probe sind $N_0 = ${tex(N0)}$ Kerne. Es ist $\\lambda = ${tex(s.l)}\\,${u(`1/${s.u}`)}$, der Zeitschritt ist $\\Delta t = ${tex(s.dt)}\\,${u(s.u)}$.`),
    steps: [
      step("Berechne die Änderung der Kernzahl im ersten Schritt mit $\\Delta N = -\\lambda \\cdot N \\cdot \\Delta t$.",
        [{ t: "text", parts: ["$\\Delta N =$ ", zahl(dN, { signed: true, fehler: [
          { wert: -dN, frage: "Die Kerne zerfallen. Welches Vorzeichen hat die Änderung?" },
          { wert: -Math.round(N0 * s.l), frage: "Die Zeitspanne fehlt. Was zerfällt in $\\Delta t$?" },
          { wert: -Math.round(N0 / x), frage: "Alle drei Größen werden miteinander multipliziert." },
        ] })] }],
        "Setze $\\lambda$, $N_0$ und $\\Delta t$ nacheinander ein. Die Einheiten müssen sich kürzen.",
        `$\\Delta N = -${tex(s.l)}\\,${u(`1/${s.u}`)} \\cdot ${tex(N0)} \\cdot ${tex(s.dt)}\\,${u(s.u)} = ${tex(dN, 6)}$`),
      step("Wie viele Kerne sind nach dem ersten Schritt noch da?",
        [{ t: "text", parts: ["$N_1 =$ ", zahl(N1, { fehler: [
          { wert: N0 - dN, frage: "Die Änderung ist negativ. Wird die Zahl größer oder kleiner?" },
          { wert: -dN, frage: "Das sind die zerfallenen Kerne. Gefragt ist der Rest." },
          { wert: N0, frage: "Nach einem Schritt sind Kerne zerfallen. Kann die Zahl gleich bleiben?" },
        ] })] }],
        "Der neue Wert ist der alte Wert plus die Änderung.",
        `$N_1 = N_0 + \\Delta N = ${tex(N1, 6)}$`),
    ],
  };
};

const VERFAHREN_FRAGEN = [
  {
    f: "Warum liegt die Tabelle unter dem exakten Wert?",
    r: "Jeder Schritt rechnet mit der Rate vom Schrittanfang, die am größten ist.",
    w: [
      { text: "Jeder Schritt rechnet mit der Rate vom Ende des Schritts, die am kleinsten ist.", grund: "Welche Kernzahl setzt du in $\\Delta N$ ein: die alte oder die neue?" },
      { text: "Die Zerfallskonstante wird in jedem Schritt etwas größer.", grund: "$\\lambda$ bleibt fest." },
      { text: "Beim Runden auf ganze Kerne geht in jedem Schritt viel verloren.", grund: "Runden ändert höchstens einen Kern je Schritt. Vergleiche die Größe des Unterschieds." },
    ],
    h: "Die Rate hängt von $N$ ab. Ändert sich $N$ innerhalb eines Schritts?",
    e: "Innerhalb eines Schritts sinkt $N$ eigentlich weiter. Das Verfahren rechnet mit dem großen Anfangswert, deshalb zerfallen zu viele Kerne.",
  },
  {
    f: "Du halbierst $\\Delta t$ und rechnest doppelt so viele Schritte. Was passiert mit dem Ergebnis?",
    r: "Es rückt näher an den exakten Wert heran, von unten.",
    w: [
      { text: "Es bleibt gleich, weil die gesamte Zeit dieselbe ist.", grund: "Rechne zwei halbe Schritte: Womit wird im zweiten gerechnet?" },
      { text: "Es entfernt sich weiter vom exakten Wert, weil man öfter rundet.", grund: "Überlege, wie alt die Rate höchstens ist, mit der ein kurzer Schritt rechnet." },
      { text: "Es liegt dann über dem exakten Wert.", grund: "Auch ein kurzer Schritt rechnet mit der Rate vom Schrittanfang." },
    ],
    h: "Je kürzer der Schritt, desto weniger veraltet die Rate.",
    e: "Mit kürzeren Schritten passt sich die Rate öfter an. Die Werte nähern sich der Exponentialfunktion von unten.",
  },
  {
    f: "Was passiert mit der Abweichung vom exakten Wert, wenn $\\lambda \\cdot \\Delta t$ kleiner gewählt wird?",
    r: "Sie wird kleiner, weil sich $N$ innerhalb eines Schritts weniger ändert.",
    w: [
      { text: "Sie bleibt gleich, weil immer dieselbe Formel benutzt wird.", grund: "Vergleiche einen Schritt, in dem 1 % zerfällt, mit einem, in dem die Hälfte zerfällt." },
      { text: "Sie wird größer, weil kleine Änderungen schwerer zu berechnen sind.", grund: "Wie stark veraltet die Rate, wenn sich $N$ im Schritt kaum ändert?" },
      { text: "Sie verschwindet schon, sobald $\\lambda \\cdot \\Delta t$ kleiner als 1 ist.", grund: "Deine Tabelle hat $\\lambda \\cdot \\Delta t < 1$ und weicht trotzdem ab." },
    ],
    h: "Wie stark ändert sich die Rate innerhalb eines Schritts?",
    e: "Je kleiner $\\lambda \\cdot \\Delta t$, desto besser passt die Rate vom Schrittanfang zum ganzen Schritt.",
  },
];

const diff2: Gen = (rng) => {
  const x = pick(rng, [0.1, 0.2]);
  const N0 = pick(rng, [10000, 20000, 30000, 40000, 50000, 60000, 80000, 90000]);
  const q = rund(1 - x, 6);
  const werte = [N0, ...[1, 2, 3, 4].map((i) => Math.round(N0 * q ** i))];
  const dt = pick(rng, [1, 2, 5, 10]);
  const unit = pick(rng, ["s", "min", "h", "d"]);
  const lambda = rund(x / dt, 6);
  const rows: Inline[][][] = werte.map((n, i) => [[String(i)], [zg(i * dt, unit)], [i === 0 ? de(n) : zahl(n, { tolerance: 0.5, ...(i === 1 ? { fehler: [
    { wert: N0 + Math.round(N0 * x), frage: "Die Zahl der Kerne wird beim Zerfall kleiner." },
    { wert: Math.round(N0 * x), frage: "Das sind die zerfallenen Kerne. Gefragt ist der Rest." },
  ] } : {}) })]]);
  const chain = { x: werte, y: werte, ops: [1, 2, 3, 4].map(() => ({ op: "·" as const, n: q })) };
  const table: Extract<Content, { t: "table" }> = { ...(tabelle(["Schritt", "Zeit", "$N$"], rows) as Extract<Content, { t: "table" }>), chain };
  const exakt = rund(N0 * Math.exp(-4 * x), 4);
  return {
    intro: intro(`Eine Probe hat $N_0 = ${tex(N0)}$ Kerne mit $\\lambda = ${tex(lambda)}\\,${u(`1/${unit}`)}$. Du rechnest in Schritten von $\\Delta t = ${tex(dt)}\\,${u(unit)}$.`),
    steps: [
      step("Fülle die Tabelle aus. In jedem Schritt gilt $\\Delta N = -\\lambda \\cdot N \\cdot \\Delta t$.",
        [table],
        "Der neue Wert ist der alte Wert plus $\\Delta N$. Rechne in jeder Zeile mit dem Wert darüber weiter.",
        `In jedem Schritt wird mit $${tex(q)}$ multipliziert: ${werte.slice(1).map((n) => de(n, 6)).join("; ")}.`),
      step("Berechne den exakten Wert nach vier Schritten mit $N(t) = N_0 \\cdot e^{-\\lambda \\cdot t}$.",
        [{ t: "text", parts: ["$N =$ ", zahl(exakt, { relTolerance: 0.005, fehler: [
          { wert: werte[4]!, frage: "Das ist der Wert deiner Tabelle. Gefragt ist die Exponentialfunktion." },
          { wert: rund(N0 * Math.exp(-4 * lambda), 4), frage: "Die Zeit nach vier Schritten ist nicht 4. Wie lange dauern sie?" },
        ] })] }],
        "Die Zeit nach vier Schritten ist $t = 4 \\cdot \\Delta t$.",
        `$t = 4 \\cdot ${tex(dt)}\\,${u(unit)} = ${tex(4 * dt)}\\,${u(unit)}$, also $N = ${tex(N0)} \\cdot e^{-${tex(4 * x)}} \\approx ${tex(exakt)}$.`),
      frageSchritt(rng, pick(rng, VERFAHREN_FRAGEN)),
    ],
  };
};

const TOCHTER_FRAGEN = [
  {
    f: "Was gilt im Maximum der Tochterkurve ungefähr?",
    r: "Aus der Mutter entstehen so viele Tochterkerne, wie zerfallen.",
    w: [
      { text: "Mutterkerne und Tochterkerne sind dort genau gleich viele.", grund: "Vergleiche die beiden Kurven an dieser Stelle. Die Zahl der Kerne muss nicht gleich sein." },
      { text: "Aus der Mutter entstehen keine neuen Tochterkerne mehr.", grund: "Lies die Mutterkurve an dieser Stelle ab: Sind noch Kerne da?" },
      { text: "Die Zerfallskonstanten von Mutter und Tochter sind dort gleich.", grund: "Zerfallskonstanten sind feste Eigenschaften der Nuklide." },
    ],
    h: "Am höchsten Punkt ändert sich die Zahl der Tochterkerne fast nicht. Was muss dann für Zufluss und Abfluss gelten?",
    e: "Im Maximum ist $\\Delta N_{\\mathrm{T}} \\approx 0$, also $\\lambda_{\\mathrm{M}} \\cdot N_{\\mathrm{M}} \\approx \\lambda_{\\mathrm{T}} \\cdot N_{\\mathrm{T}}$.",
  },
  {
    f: "Was gilt vor dem Maximum der Tochterkurve?",
    r: "In jedem Schritt entstehen mehr Tochterkerne, als zerfallen.",
    w: [
      { text: "In jedem Schritt zerfallen mehr Tochterkerne, als entstehen.", grund: "Die Kurve steigt. Was bedeutet das für Zufluss und Abfluss?" },
      { text: "Die Tochter zerfällt noch nicht.", grund: "Sobald es Tochterkerne gibt, zerfällt ein Teil von ihnen." },
      { text: "Es entstehen mehr Tochterkerne, als Mutterkerne zerfallen.", grund: "Jeder zerfallene Mutterkern wird zu genau einem Tochterkern." },
    ],
    h: "Die Kurve steigt. Vergleiche, wie viele Tochterkerne dazukommen und wie viele verschwinden.",
    e: "Solange die Kurve steigt, ist der Zufluss aus der Mutter größer als der Zerfall der Tochter.",
  },
  {
    f: "Was gilt nach dem Maximum der Tochterkurve?",
    r: "In jedem Schritt zerfallen mehr Tochterkerne, als neu entstehen.",
    w: [
      { text: "In jedem Schritt entstehen mehr Tochterkerne, als zerfallen.", grund: "Die Kurve fällt. Was bedeutet das für Zufluss und Abfluss?" },
      { text: "Es entstehen gar keine Tochterkerne mehr.", grund: "Sieh dir die Mutterkurve an: Sind noch Mutterkerne da?" },
      { text: "Die Zerfallskonstante der Tochter ist größer geworden.", grund: "Die Zerfallskonstante ändert sich nicht. Was ändert sich mit der Zeit?" },
    ],
    h: "Die Kurve fällt. Was überwiegt dann?",
    e: "Die Mutter liefert immer weniger Nachschub, der Zerfall der Tochter überwiegt.",
  },
  {
    f: "Warum kommen mit der Zeit je Schritt immer weniger Tochterkerne neu dazu?",
    r: "Es gibt immer weniger Mutterkerne, also zerfallen je Schritt weniger.",
    w: [
      { text: "Die Zerfallskonstante der Mutter wird mit der Zeit kleiner.", grund: "Die Zerfallskonstante ist fest. Was ändert sich stattdessen?" },
      { text: "Die vielen Tochterkerne bremsen den Zerfall der Mutter.", grund: "Ein Kern zerfällt unabhängig von den anderen." },
      { text: "Immer mehr Mutterkerne zerfallen direkt in einen anderen Stoff.", grund: "Hier wird jeder Mutterkern zu einem Tochterkern." },
    ],
    h: "Wovon hängt die Zahl der Zerfälle der Mutter in einem Schritt ab?",
    e: "Der Zufluss ist $\\lambda_{\\mathrm{M}} \\cdot N_{\\mathrm{M}} \\cdot \\Delta t$ und sinkt mit $N_{\\mathrm{M}}$.",
  },
];

const diff3: Gen = (rng) => {
  const s = pick(rng, [
    // nur Paare mit ablesbarem Maximum: jeder Nachbarschritt liegt mindestens 5 % tiefer
    { a: 0.2, b: 0.4 }, { a: 0.4, b: 0.2 }, { a: 0.2, b: 0.6 }, { a: 0.6, b: 0.2 },
    { a: 0.3, b: 0.6 }, { a: 0.6, b: 0.3 }, { a: 0.3, b: 0.5 }, { a: 0.5, b: 0.3 },
  ]);
  const M0 = pick(rng, [10000, 20000, 30000, 40000, 50000]);
  const unit = pick(rng, ["h", "d", "min"]);
  const M = [M0], D = [0];
  for (let i = 1; i <= 40; i++) {
    M.push(M[i - 1]! - s.a * M[i - 1]!);
    D.push(D[i - 1]! + s.a * M[i - 1]! - s.b * D[i - 1]!);
  }
  const rM = M.map((v) => Math.round(v)), rD = D.map((v) => Math.round(v));
  let iMax = 1;
  for (let i = 2; i <= 40; i++) if (D[i]! > D[iMax]! + 1e-6) iMax = i;
  const rows: Inline[][][] = [0, 1, 2, 3].map((i) => [[String(i)], [de(rM[i]!)], [i === 0 ? "0" : zahl(rD[i]!, { tolerance: 3, ...(i === 2 ? { fehler: [
    { wert: rD[1]! + Math.round(s.a * M[1]!), frage: "Von den Tochterkernen zerfallen auch welche. Was fehlt in der Rechnung?" },
    { wert: Math.round(s.a * M[1]!), frage: "Die schon vorhandenen Tochterkerne kommen dazu. Zähle sie mit." },
  ] } : {}) })]]);
  const n = Math.max(8, iMax + 4);
  const bild: Content = {
    t: "coord", xMax: n, yMax: Math.ceil((M0 * 1.1) / (M0 / 10)) * (M0 / 10), xStep: 1, yStep: M0 / 10, xLabelEvery: 2, yLabelEvery: M0 / 2,
    xLabel: "Schritt", yLabel: "Anzahl der Kerne",
    lines: [
      { points: Array.from({ length: n + 1 }, (_, i) => [i, rM[i]!] as Pt), label: "Mutter", dashed: true, dots: true },
      { points: Array.from({ length: n + 1 }, (_, i) => [i, rD[i]!] as Pt), label: "Tochter", dots: true },
    ],
  };
  return {
    intro: intro(`Ein Mutternuklid zerfällt in ein radioaktives Tochternuklid: $N_{\\mathrm{M}}(0) = ${tex(M0)}$, $\\lambda_{\\mathrm{M}} = ${tex(s.a)}\\,${u(`1/${unit}`)}$, $\\lambda_{\\mathrm{T}} = ${tex(s.b)}\\,${u(`1/${unit}`)}$, $\\Delta t = 1\\,${u(unit)}$.`),
    steps: [
      step("Fülle die Spalte der Tochterkerne aus. Die Mutterkerne sind schon berechnet.",
        [tabelle(["Schritt", "Mutter", "Tochter"], rows)],
        "Pro Schritt kommen die zerfallenen Mutterkerne dazu und die zerfallenen Tochterkerne ab: $\\Delta N_{\\mathrm{T}} = (\\lambda_{\\mathrm{M}} \\cdot N_{\\mathrm{M}} - \\lambda_{\\mathrm{T}} \\cdot N_{\\mathrm{T}}) \\cdot \\Delta t$.",
        `Tochter: ${[1, 2, 3].map((i) => de(rD[i]!, 6)).join("; ")}.`),
      step("Das Diagramm setzt die Rechnung fort. Nach welchem Schritt ist die Zahl der Tochterkerne am größten?",
        [bild, { t: "text", parts: ["Schritt ", zahl(iMax, { tolerance: 0.1, fehler: [
          { wert: iMax - 2, frage: "Schau weiter nach rechts: Wächst die Kurve danach noch?" },
          { wert: iMax + 2, frage: "Dort fällt die Kurve schon. Wo ist sie am höchsten?" },
        ] })] }],
        "Suche den höchsten Punkt der Tochterkurve und lies den Schritt darunter ab.",
        `Die Tochterkurve ist bei Schritt ${iMax} am höchsten.`),
      frageSchritt(rng, pick(rng, TOCHTER_FRAGEN)),
    ],
  };
};

export const kernBBlocks: BlockDef[] = [
  block("kernp-entstehung", entstehung1, entstehung2, entstehung3, { 3: "wtr" }),
  block("kernp-zerfallsgesetz", gesetz1, gesetz2, gesetz3, { 2: "wtr", 3: "wtr" }),
  block("kernp-zerfall-auswerten", auswerten1, auswerten2, auswerten3, { 1: "wtr", 3: "wtr" }),
  block("kernp-abklingen", abklingen1, abklingen2, abklingen3, { 2: "wtr", 3: "wtr" }),
  block("kernp-statistik", statistik1, statistik2, statistik3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("kernp-differenzenverfahren", diff1, diff2, diff3, { 2: "wtr", 3: "wtr" }),
];
