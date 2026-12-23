// Jahrgang 12, Kapitel 4 „Schwingungen“, Abschnitte 4.3 bis 4.6: gedämpfte Schwingung und Schrittverfahren, Fadenpendel,
// Resonanz und elektromagnetischer Schwingkreis (Block-IDs schwing-*, Katalog catalog-physik12-k4.ts).
import type { BlockDef, Content, Rng, SketchItem, Step } from "../types";
import { sortMatches } from "../check";
import { achsenName } from "../physik/diagramm";
import { messreihe } from "../physik/messreihe";
import { intro, selectGap, step, tabelle, texZahl, wahl, zahlGap, zahlText, zuordnen, type Falsch } from "../physik/formatkit";
import { between, block, pick, pickN, rund, sg, shuffled, type Gen } from "./jg12-kit";

// ---------------------------------------------------------------------------
// Helfer

/** Zahl deutsch, höchstens vier gültige Ziffern */
const de = (n: number, stellen = 4) => zahlText(n, stellen);
/** Zahl für eine Vorschrift in coord.graphs */
const f6 = (n: number) => Number(n.toFixed(6)).toString();
const glatt = (n: number) => Number(n.toFixed(4));
/** Zahl für den Formelsatz mit TeX-Minus */
const tz = (n: number, stellen = 4) => texZahl(n, stellen).replace("−", "-");

interface Fehler { value: number; message: string }
/** Größenfeld; Fehlwerte, die mit der Lösung zusammenfallen, entfallen */
function groesse(answer: number, unit: string, label: string, units: string[], fehler: Fehler[] = [], relTolerance = 0.02): Content {
  const a = rund(answer, 4);
  const f = fehler.map((x) => ({ value: rund(x.value, 4), message: x.message }))
    .filter((x, i, alle) => Number.isFinite(x.value) && x.value !== 0 && Math.abs(x.value - a) > Math.abs(a) * 0.05 && alle.findIndex((y) => Math.abs(y.value - x.value) <= Math.abs(x.value) * 0.01) === i);
  return { t: "groesse", draw: { gap: "groesse", answer: a, unit, unitMode: "any", relTolerance, label, units, ...(f.length ? { fehler: f } : {}) } };
}

type Graph = { fn: string; label?: string; dashed?: boolean; color?: "coral" | "blue" | "ink" | "green" | "muted" };
interface Achsen { x: [string, string]; y: [string, string]; xMax: number; xStep: number; yMax: number; yStep: number; yMin?: number; xEvery?: number; yEvery?: number }
/** Koordinatensystem mit Größenzeichen und Einheit an den Achsen */
function diagramm(a: Achsen, extra: Record<string, unknown>): Content {
  return {
    t: "coord", xMin: 0, xMax: a.xMax, xStep: a.xStep, xLabelEvery: a.xEvery ?? a.xStep,
    yMin: a.yMin ?? 0, yMax: a.yMax, yStep: a.yStep, yLabelEvery: a.yEvery ?? a.yStep,
    xLabel: achsenName(a.x[0], a.x[1]), yLabel: achsenName(a.y[0], a.y[1]), ...extra,
  } as Content;
}
const kurven = (a: Achsen, graphs: Graph[]) => diagramm(a, { graphs });

/** Zuordnung aus Paaren */
function paare(rng: Rng, items: { links: string; rechts: string; grund?: string }[], extra: string[] = []): Extract<Content, { t: "match" }> {
  return zuordnen(rng, items, extra);
}

/** Auswahl mit Bildkarten */
function bildwahl(rng: Rng, richtig: Content, falsche: { karte: Content; grund: string }[]): Content {
  const alle = shuffled(rng, [{ karte: richtig, grund: "", ok: true }, ...falsche.map((f) => ({ ...f, ok: false }))]);
  return {
    t: "choice", options: alle.map((_, i) => `Diagramm ${i + 1}`), cards: alle.map((a) => a.karte), answer: [alle.findIndex((a) => a.ok)],
    mistakes: alle.flatMap((a, option) => (a.ok ? [] : [{ option, message: a.grund }])),
  };
}

const frage = (rng: Rng, instruction: string, richtig: string, falsche: Falsch[], hint: string, erkl: string, vor: Content[] = []): Step =>
  step(instruction, [...vor, wahl(rng, richtig, falsche)], hint, erkl);

/** Auswahlfrage aus einem Vorrat: je Würfel eine andere Blickrichtung */
interface Vorrat { q: string; r: string; w: [string, string][]; hint: string; erkl: string }
const ausVorrat = (rng: Rng, vorrat: Vorrat[]): Step => {
  const v = pick(rng, vorrat);
  return frage(rng, v.q, v.r, v.w.map(([text, grund]) => ({ text, grund })), v.hint, v.erkl);
};

// ===========================================================================
// 4.3 Gedämpfte Schwingungen

/** s(t) der vier Dämpfungsfälle (Start in Ruhe bei s = A) */
function faelle(A: number, T: number) {
  const w = (2 * Math.PI) / T;
  const d = w / 9;
  const wd = Math.sqrt(w * w - d * d);
  const D = 3 * w;
  const r1 = D - Math.sqrt(D * D - w * w), r2 = D + Math.sqrt(D * D - w * w);
  return {
    ungedaempft: `${A}*cos(${f6(w)}*x)`,
    schwach: `${A}*exp(-${f6(d)}*x)*(cos(${f6(wd)}*x)+${f6(d / wd)}*sin(${f6(wd)}*x))`,
    grenz: `${A}*(1+${f6(w)}*x)*exp(-${f6(w)}*x)`,
    kriech: `${f6(A / (r2 - r1))}*(${f6(r2)}*exp(-${f6(r1)}*x)-${f6(r1)}*exp(-${f6(r2)}*x))`,
  };
}

const FALL_NAME = {
  ungedaempft: "ungedämpfte Schwingung",
  schwach: "schwach gedämpft",
  grenz: "aperiodischer Grenzfall",
  kriech: "stark gedämpfter Kriechfall",
} as const;
type Fall = keyof typeof FALL_NAME;

const EINSATZ: { text: string; fall: Fall; warum: string }[] = [
  { text: "Der Stoßdämpfer eines Autos soll nach einer Bodenwelle so schnell wie möglich zur Ruhe kommen, ohne zu überschwingen.", fall: "grenz", warum: "Im aperiodischen Grenzfall ist die Ruhelage am schnellsten erreicht, ohne Überschwingen." },
  { text: "Der Zeiger eines Messgeräts soll den Messwert schnell anzeigen und dabei nicht um ihn pendeln.", fall: "grenz", warum: "Im aperiodischen Grenzfall ist der Zeiger am schnellsten am Ziel, ohne zu pendeln." },
  { text: "Ein Türschließer soll die Tür möglichst schnell schließen, ohne dass sie über den Rahmen hinaus schwingt.", fall: "grenz", warum: "Der aperiodische Grenzfall bringt die Tür am schnellsten in die Ruhelage, ohne Überschwingen." },
  { text: "Die Waage im Labor soll das Ergebnis sofort anzeigen und nicht hin und her schwingen.", fall: "grenz", warum: "Schnell und ohne Überschwingen: Das leistet der aperiodische Grenzfall." },
  { text: "Eine Stimmgabel soll nach dem Anschlagen noch lange hörbar klingen.", fall: "schwach", warum: "Nur bei schwacher Dämpfung schwingt sie sehr oft, bevor die Amplitude klein ist." },
  { text: "Eine Kirchenglocke soll nach dem Anschlag lange nachklingen.", fall: "schwach", warum: "Lange Nachklingzeit heißt viele Schwingungen mit langsam abnehmender Amplitude." },
  { text: "Das Pendel einer Standuhr soll möglichst viele Schwingungen ausführen und nur wenig Antrieb brauchen.", fall: "schwach", warum: "Bei schwacher Dämpfung gibt das Pendel je Schwingung nur wenig Energie an die Umgebung ab." },
  { text: "Eine Gitarrensaite soll nach dem Zupfen mehrere Sekunden lang klingen.", fall: "schwach", warum: "Nur eine schwach gedämpfte Saite schwingt lange genug." },
];

const FALL_AKKUSATIV: Record<Fall, string> = {
  ungedaempft: "die ungedämpfte Schwingung",
  schwach: "die schwach gedämpfte Schwingung",
  grenz: "den aperiodischen Grenzfall",
  kriech: "den Kriechfall bei starker Dämpfung",
};

/** Rückmeldung zum gewählten Diagramm (gezeigt), wenn ein anderer Fall gesucht war */
function kurvenGrund(gesucht: Fall, gezeigt: Fall): string {
  if (gezeigt === "ungedaempft") return "Hier bleiben alle Ausschläge gleich groß. Passt das zum gesuchten Fall?";
  if (gezeigt === "schwach") return gesucht === "ungedaempft"
    ? "Hier werden die Ausschläge kleiner. Was gilt ohne Dämpfung?"
    : "Diese Kurve geht noch mehrmals durch die Ruhelage. Tut das auch der gesuchte Fall?";
  if (gesucht === "ungedaempft" || gesucht === "schwach") return "Diese Kurve geht nie durch die Ruhelage hindurch. Schwingt der gesuchte Fall?";
  return gezeigt === "grenz"
    ? "Diese Kurve ist sehr früh in der Ruhelage. Wie lange braucht der Körper bei starker Dämpfung?"
    : "Diese Kurve kriecht nur langsam zur Ruhelage. Gibt es eine ohne Durchgang, die früher dort ist?";
}

const daempfungL1: Gen = (rng) => {
  const A = pick(rng, [4, 5, 8, 10]);
  const T = pick(rng, [1, 2]);
  const fn = faelle(A, T);
  /** flaches Raster (12 × 4 Kästchen), damit alle vier Karten zugleich sichtbar sind */
  const achsen: Achsen = { x: ["t", "s"], y: ["s", "cm"], xMax: 3 * T, xStep: T / 4, xEvery: T, yMax: A, yMin: -A, yStep: A / 2, yEvery: A };
  const karte = (f: Fall) => kurven(achsen, [{ fn: fn[f] }]);
  const e = pick(rng, EINSATZ);
  const alle = Object.keys(FALL_NAME) as Fall[];
  const gesucht = pick(rng, alle.filter((f) => f !== e.fall));
  const grundEinsatz = (f: Fall) => {
    if (f === "ungedaempft") return "Ohne Dämpfung käme die Schwingung nie zur Ruhe. Passt das zu einem echten Gerät?";
    if (e.fall === "schwach") return "Schwingt der Körper in diesem Fall überhaupt hin und her?";
    return f === "schwach" ? "Bei schwacher Dämpfung schwingt der Körper noch oft über die Ruhelage. Ist das hier gewollt?"
      : "Im Kriechfall dauert es sehr lange, bis die Ruhelage erreicht ist. Geht es schneller ohne Überschwingen?";
  };
  return {
    intro: intro("Ein Körper an einer Feder wird ausgelenkt und losgelassen. Die Versuche unterscheiden sich nur in der Dämpfung."),
    context: e.text,
    steps: [
      step(`Welches $t$-$s$-Diagramm zeigt ${FALL_AKKUSATIV[gesucht]}?`,
        [bildwahl(rng, karte(gesucht), alle.filter((f) => f !== gesucht).map((f) => ({ karte: karte(f), grund: kurvenGrund(gesucht, f) })))],
        "Welche Kurven gehen durch die Ruhelage hindurch? Wie schnell ist jede Kurve dort angekommen?",
        "Ohne Dämpfung bleibt die Amplitude gleich. Schwach gedämpft nimmt sie ab. Grenzfall und Kriechfall schwingen nicht; der Grenzfall ist schneller in der Ruhelage."),
      frage(rng, `${e.text} Welcher Fall ist hier gewünscht?`, FALL_NAME[e.fall],
        alle.filter((f) => f !== e.fall).map((f) => ({ text: FALL_NAME[f], grund: grundEinsatz(f) })),
        "Soll der Körper lange weiterschwingen oder möglichst schnell ohne Schwingen zur Ruhe kommen?", e.warum),
    ],
  };
};

const daempfungL2: Gen = (rng) => {
  const A0 = pick(rng, [8, 10, 16, 20, 24, 30]);
  const q = pick(rng, [0.9, 0.8, 0.75, 0.6, 0.7, 0.85]);
  /** Amplitude auf zwei Nachkommastellen, wie in der Aufgabe verlangt */
  const A = (n: number) => Math.round(A0 * q ** n * 100 + 1e-7) / 100;
  let halb = 1;
  while (A0 * q ** halb > A0 / 2 + 1e-9) halb++;
  const wo = pick(rng, ["Ein Federpendel", "Ein Pendel mit Pappscheibe", "Eine Blattfeder", "Ein Körper in einer Schraubenfeder", "Ein Drehpendel"]);
  return {
    intro: intro(`${wo} schwingt gedämpft. Die Amplitude nimmt je Periode um denselben Faktor $q$ ab: Am Anfang ist sie ${sg(A0, "cm", "A_0")}, nach einer Periode ${sg(A(1), "cm", "A_1", 4)}.`),
    steps: [
      step("Bestimme den Faktor $q$.", [{ t: "text", parts: ["$q =$ ", zahlGap(q, { tolerance: 0.005, fehler: [{ wert: glatt(1 - q), frage: "Das ist der Anteil, um den die Amplitude abnimmt. Welcher Anteil bleibt übrig?" }, { wert: glatt(1 / q), frage: "Ein Faktor, der die Amplitude verkleinert, ist kleiner als 1. Welche Zahl steht oben?" }].filter((f) => Math.abs(f.wert - q) > 0.01) })] }],
        "Welcher Anteil der Amplitude ist nach einer Periode noch da? Teile die neue Amplitude durch die alte.",
        `$q = \\frac{A_1}{A_0} = ${de(q).replace(",", "{,}")}$`),
      step("Ergänze die Amplituden. Runde auf zwei Nachkommastellen.", [tabelle(["Periode $n$", "Amplitude in $\\mathsf{cm}$"], [
        [["0"], [de(A0)]], [["1"], [de(A(1))]],
        ...[2, 3, 4].map((n) => [[String(n)], [zahlGap(rund(A(n), 4), { tolerance: 0.02, decimal: true, fehler: [{ wert: rund(A0 - n * (A0 - A(1)), 4), frage: "Du ziehst jedes Mal gleich viel ab. Nimmt die Amplitude um denselben Betrag oder um denselben Faktor ab?" }].filter((f) => f.wert > 0) })]]),
      ])],
        "Nach jeder Periode wird die Amplitude davor wieder mit $q$ multipliziert.",
        `$A_n = A_0 \\cdot q^n$, also $A_2 = ${de(A(2)).replace(",", "{,}")}\\,\\mathsf{cm}$, $A_3 = ${de(A(3)).replace(",", "{,}")}\\,\\mathsf{cm}$ und $A_4 = ${de(A(4)).replace(",", "{,}")}\\,\\mathsf{cm}$.`),
      step("Nach wie vielen Perioden ist die Amplitude zum ersten Mal höchstens halb so groß wie am Anfang?", [{ t: "text", parts: ["$n =$ ", zahlGap(halb, { fehler: [{ wert: halb - 1, frage: "Vergleiche diesen Wert mit der Hälfte der Anfangsamplitude. Ist sie schon erreicht?" }, { wert: halb + 1, frage: "Gesucht ist die erste Periode, in der die Hälfte erreicht wird. War das schon früher?" }] })] }],
        "Berechne die Hälfte von $A_0$ und gehe die Werte der Reihe nach durch.",
        `Die Hälfte von $A_0$ ist ${de(A0 / 2)} cm. Nach ${halb} ${halb === 1 ? "Periode" : "Perioden"} ist $A_n = ${de(rund(A(halb), 3))}$ cm erreicht.`),
    ],
  };
};

/** (A0 in cm, A1 in cm nach der Zeit t1 in s): alle Werte liegen auf dem Raster */
const HUELL: readonly (readonly [number, number, number])[] = [[10, 5, 2], [12, 6, 2], [8, 4, 3], [12, 3, 4], [10, 4, 3], [16, 8, 4], [12, 4, 3], [16, 4, 4], [10, 2, 4], [8, 2, 3]];

const daempfungL3: Gen = (rng) => {
  const [A0, A1, t1] = pick(rng, HUELL);
  const T = 1;
  const d = Math.log(A0 / A1) / t1;
  const w = (2 * Math.PI) / T;
  const env = `${A0}*exp(-${f6(d)}*x)`;
  const achsen: Achsen = { x: ["t", "s"], y: ["s", "cm"], xMax: 5, xStep: 0.5, xEvery: 1, yMax: A0 + 2, yMin: -A0 - 2, yStep: 1, yEvery: A0 > 10 ? 4 : 2 };
  const bild = kurven(achsen, [{ fn: `${env}*(cos(${f6(w)}*x)+${f6(d / w)}*sin(${f6(w)}*x))` }, { fn: env, dashed: true, color: "muted" }, { fn: `-${env}`, dashed: true, color: "muted" }]);
  /** größte Geschwindigkeit der gezeichneten Schwingung (Ableitung mit Start in Ruhe) */
  const v0 = rund(A0 * (w + (d * d) / w), 4);
  const vMax = Math.ceil((v0 * 1.15) / 20) * 20;
  const va: Achsen = { x: ["t", "s"], y: ["v", "cm/s"], xMax: 3, xStep: 0.5, xEvery: 1, yMax: vMax, yMin: -vMax, yStep: vMax / 4, yEvery: vMax / 2 };
  const v = (fn: string) => kurven(va, [{ fn }]);
  return {
    intro: [...intro("Ein gedämpftes Federpendel wird am Sensor aufgezeichnet. Die gestrichelte Hüllkurve folgt $A(t) = A_0 \\cdot e^{-\\delta \\cdot t}$."), bild],
    steps: [
      step(`Lies die Amplitude am Anfang und nach ${de(t1)} s ab.`, [
        { t: "text", parts: ["$A(0) =$ ", zahlGap(A0, { tolerance: 0.1, decimal: true, unit: "cm" })] },
        { t: "text", parts: [`$A(${t1}\\,\\mathsf{s}) =$ `, zahlGap(A1, { tolerance: 0.1, decimal: true, unit: "cm" })] },
      ], "Die Hüllkurve gibt die Amplitude an. Lies die Höhe an den beiden Zeiten ab.",
        `$A(0) = ${A0}\\,\\mathsf{cm}$ und $A(${t1}\\,\\mathsf{s}) = ${A1}\\,\\mathsf{cm}$.`),
      step("Berechne die Abklingkonstante $\\delta$.", [groesse(d, "1/s", "$\\delta =$", ["1/s", "s", "cm/s"], [
        { value: Math.log(A0 / A1), message: "Das ist $\\delta \\cdot t$. Teile noch durch die Zeit." },
        { value: (A0 - A1) / t1, message: "Die Amplitude nimmt exponentiell ab, nicht gleichmäßig. Welche Rechnung löst $e^{-\\delta \\cdot t}$ auf?" },
        { value: t1 / Math.log(A0 / A1), message: "Das ist der Kehrwert. Die Einheit von $\\delta$ ist eins durch Sekunde." },
      ], 0.06)],
        "Setze beide Werte in $A(t) = A_0 \\cdot e^{-\\delta \\cdot t}$ ein und löse mit dem natürlichen Logarithmus nach $\\delta$ auf.",
        `$\\delta = \\frac{\\ln(A_0 : A(t))}{t} = \\frac{\\ln(${A0} : ${A1})}{${t1}\\,\\mathsf{s}}$, also ${sg(rund(d, 3), "1/s", "δ")}.`),
      step("Welches $t$-$v$-Diagramm gehört zu dieser Schwingung?", [bildwahl(rng, v(`-${f6(v0)}*exp(-${f6(d)}*x)*sin(${f6(w)}*x)`), [
        { karte: v(`-${f6(v0)}*sin(${f6(w)}*x)`), grund: "Hier bleibt die Geschwindigkeit gleich groß. Was passiert bei der gedämpften Schwingung mit den größten Geschwindigkeiten?" },
        { karte: v(`${f6(v0)}*exp(-${f6(d)}*x)*cos(${f6(w)}*x)`), grund: "Zur Zeit null ruht der Körper am Umkehrpunkt. Welchen Wert hat die Geschwindigkeit dort?" },
        { karte: v(`-${f6(v0 / 2)}*(1+exp(-${f6(d)}*x))*sin(${f6(w)}*x)+0*x`), grund: "Die Geschwindigkeit nimmt mit demselben Faktor ab wie die Auslenkung. Geht sie hier gegen 0?" },
      ])],
        "Wo ist die Geschwindigkeit 0, und was passiert mit ihren Höchstwerten?",
        "Am Umkehrpunkt ist $v = 0$, und die Höchstwerte von $v$ nehmen mit derselben Abklingkonstanten ab wie die Amplitude."),
    ],
  };
};

// ---- Schrittverfahren (Euler, alter Wert von v für den neuen Ort)

interface Modell { w2: number; k: number; dt: number; s: number; v: number }
const a0 = (m: Modell, s: number, v: number) => glatt(-m.w2 * s - m.k * v);
const modellText = (m: Modell) =>
  `Für ein gedämpftes Federpendel gilt $a = -\\frac{D}{m} \\cdot s - \\frac{b}{m} \\cdot v$ mit ${sg(m.w2, "1/s²", "\\frac{D}{m}")} und ${sg(m.k, "1/s", "\\frac{b}{m}")}.`;
const REGEL = "Gerechnet wird mit $v_{\\mathrm{neu}} = v + a \\cdot \\Delta t$ und $s_{\\mathrm{neu}} = s + v \\cdot \\Delta t$ (alter Wert von $v$).";

/** (D/m, b/m, Δt), bei denen die Rechnung wirklich abklingt (D/m · Δt < b/m) und das Pendel noch schwingt ((b/m)² < 4 · D/m) */
const ABKLINGEND: [number, number, number][] = [4, 5, 8, 10, 20, 25].flatMap((w2) => [1, 2, 3, 4, 5].flatMap((k) => [0.05, 0.1, 0.2]
  .filter((dt) => w2 * dt < k - 1e-9 && k * k < 4 * w2)
  .map((dt): [number, number, number] => [w2, k, dt])));
const wuerfleModell = (rng: Rng): Modell => {
  const [w2, k, dt] = pick(rng, ABKLINGEND);
  return { w2, k, dt, s: pick(rng, [5, 8, 10, 20]), v: pick(rng, [-40, -20, 20, 40]) };
};
/** Tabellenzelle mit typografischem Minus */
const zelle = (n: number) => de(n).replace("-", "−");

const modellL1: Gen = (rng) => {
  const m = wuerfleModell(rng);
  const a = a0(m, m.s, m.v);
  const vn = glatt(m.v + a * m.dt);
  const sn = glatt(m.s + m.v * m.dt);
  return {
    intro: intro(`${modellText(m)} ${REGEL} Zur Zeit $t$ ist ${sg(m.s, "cm", "s")} und ${sg(m.v, "cm/s", "v")}, der Schritt ist ${sg(m.dt, "s", "Δt")}.`),
    steps: [
      step("Berechne die Beschleunigung zur Zeit $t$.", [groesse(a, "cm/s²", "$a =$", ["cm/s²", "cm/s", "m/s", "cm"], [
        { value: -m.w2 * m.s, message: "Der Dämpfungsterm mit $v$ fehlt noch." },
        { value: -m.w2 * m.s + m.k * m.v, message: "Beachte das Vorzeichen des Dämpfungsterms: Er wird abgezogen." },
        { value: m.w2 * m.s + m.k * m.v, message: "Die Federkraft zeigt zur Ruhelage zurück. Welches Vorzeichen hat der erste Term?" },
      ], 0.01)],
        "Setze $s$ und $v$ in die Formel ein. Achte auf beide Minuszeichen.",
        `$a = -${m.w2} \\cdot ${de(m.s)} - ${de(m.k).replace(",", "{,}")} \\cdot (${de(m.v).replace("−", "-")})$, also ${sg(a, "cm/s²", "a", 4)}.`),
      step("Berechne die Geschwindigkeit und den Ort nach einem Schritt.", [
        groesse(vn, "cm/s", "$v_{\\mathrm{neu}} =$", ["cm/s", "cm/s²", "cm", "m/s"], [
          { value: m.v - a * m.dt, message: "Die Änderung ist $a \\cdot \\Delta t$. Wird sie addiert oder abgezogen?" },
          { value: a * m.dt, message: "Das ist nur die Änderung der Geschwindigkeit. Womit startest du?" },
        ], 0.01),
        groesse(sn, "cm", "$s_{\\mathrm{neu}} =$", ["cm", "cm/s", "m", "s"], [
          { value: m.s + vn * m.dt, message: "Hier rechnest du mit dem neuen $v$. Die Regel nimmt den alten Wert." },
          { value: m.v * m.dt, message: "Das ist nur die Änderung des Ortes. Womit startest du?" },
        ], 0.01),
      ], "Nutze die beiden Schrittgleichungen. Für den Ort brauchst du die Geschwindigkeit vor dem Schritt.",
        `$v_{\\mathrm{neu}} = ${de(m.v).replace("−", "-")} + (${de(a).replace("−", "-").replace(",", "{,}")}) \\cdot ${de(m.dt).replace(",", "{,}")} = ${de(vn).replace("−", "-").replace(",", "{,}")}$ in $\\mathsf{\\frac{cm}{s}}$ und $s_{\\mathrm{neu}} = ${de(sn).replace("−", "-").replace(",", "{,}")}\\,\\mathsf{cm}$.`),
    ],
  };
};

const modellL2: Gen = (rng) => {
  let m = wuerfleModell(rng);
  while (Math.abs(Math.abs(a0(m, m.s, m.v)) - m.w2 * m.s) < 0.5) m = wuerfleModell(rng);
  const a = a0(m, m.s, m.v);
  const s1 = glatt(m.s + m.v * m.dt), v1 = glatt(m.v + a * m.dt);
  const a1 = a0(m, s1, v1);
  const s2 = glatt(s1 + v1 * m.dt), v2 = glatt(v1 + a1 * m.dt);
  const tol = (x: number) => rund(Math.max(0.05, Math.abs(x) * 0.005), 2);
  const loesungen = [a, s1, v1, a1, s2, v2];
  /** Lücke mit typischen Fehlern; Fehlwerte, die zu nah an einer Lösung der Tabelle liegen, entfallen */
  const z = (x: number, fehler: [number, string][]) => zahlGap(rund(x, 5), {
    tolerance: tol(x), decimal: true, signed: true,
    fehler: fehler.map(([wert, frageText]) => ({ wert: rund(wert, 5), frage: frageText }))
      .filter((f, i, alle) => loesungen.every((l) => Math.abs(f.wert - l) > 3 * tol(l)) && alle.findIndex((g) => Math.abs(g.wert - f.wert) <= 3 * tol(x)) === i),
  });
  const fa = (s: number, v: number): [number, string][] => [
    [-m.w2 * s, "Fehlt in dieser Zeile der Dämpfungsterm mit $v$?"],
    [-m.w2 * s + m.k * v, "Welches Vorzeichen hat der Dämpfungsterm in der Formel?"],
    [m.w2 * s + m.k * v, "Die Federkraft zeigt zur Ruhelage zurück. Welches Vorzeichen hat der erste Term?"],
  ];
  const fs_ = (s: number, v: number, vNeu: number): [number, string][] => [
    [s + vNeu * m.dt, "Für den neuen Ort zählt das $v$ der Zeile darüber, nicht das neue."],
    [v * m.dt, "Das ist nur die Änderung des Ortes. Womit startest du?"],
    [s - v * m.dt, "Wird $v \\cdot \\Delta t$ addiert oder abgezogen?"],
  ];
  const fv = (v: number, acc: number): [number, string][] => [
    [v - acc * m.dt, "Wird $a \\cdot \\Delta t$ addiert oder abgezogen?"],
    [acc * m.dt, "Das ist nur die Änderung der Geschwindigkeit. Womit startest du?"],
    [v + acc, "Ist $a$ schon mit $\\Delta t$ malgenommen?"],
  ];
  const aOhne = glatt(-m.w2 * m.s);
  const groesser = Math.abs(aOhne) > Math.abs(a);
  return {
    intro: intro(`${modellText(m)} ${REGEL} Die Schrittweite ist ${sg(m.dt, "s", "Δt")}.`),
    steps: [
      step("Fülle die Tabelle des Schrittverfahrens aus. Runde auf zwei Nachkommastellen.", [tabelle(
        ["$t$ in $\\mathsf{s}$", "$s$ in $\\mathsf{cm}$", "$v$ in $\\mathsf{cm/s}$", "$a$ in $\\mathsf{cm/s^{2}}$"], [
          [["0"], [zelle(m.s)], [zelle(m.v)], [z(a, fa(m.s, m.v))]],
          [[de(m.dt)], [z(s1, fs_(m.s, m.v, v1))], [z(v1, fv(m.v, a))], [z(a1, fa(s1, v1))]],
          [[de(glatt(2 * m.dt))], [z(s2, fs_(s1, v1, v2))], [z(v2, fv(v1, a1))], ["…"]],
        ])],
        "Rechne Zeile für Zeile: erst $a$, dann $s$ und $v$ für die nächste Zeile. Für $s$ zählt das $v$ derselben Zeile.",
        `$a_0 = ${tz(a)}$, $s_1 = ${tz(s1)}$, $v_1 = ${tz(v1)}$, $a_1 = ${tz(a1)}$, $s_2 = ${tz(s2)}$, $v_2 = ${tz(v2)}$.`),
      step("Stell dir die erste Zeile ohne Dämpfung vor, also mit $b = 0$. Berechne $a$ und vergleiche den Betrag mit dem Wert aus der Tabelle.", [
        groesse(aOhne, "cm/s²", "$a =$", ["cm/s²", "cm/s", "m/s", "cm"], [
          { value: a, message: "Hier rechnest du noch mit Dämpfung. Welcher Term fällt mit $b = 0$ weg?" },
          { value: -aOhne, message: "Die Federkraft zeigt zur Ruhelage zurück. Welches Vorzeichen hat $a$?" },
        ], 0.005),
        { t: "text", parts: ["Der Betrag von $a$ ist ohne Dämpfung ", selectGap(rng, groesser ? "größer" : "kleiner", [{ text: groesser ? "kleiner" : "größer", grund: "Vergleiche die beiden Zahlen ohne ihre Vorzeichen." }]), " als mit Dämpfung."] },
      ], "Setze $b = 0$ in die Formel ein. Für den Betrag zählt die Zahl ohne Vorzeichen.",
        `Ohne Dämpfung ist $a = -\\frac{D}{m} \\cdot s = ${tz(aOhne)}\\,\\mathsf{cm/s^{2}}$. Mit Dämpfung waren es $${tz(a)}\\,\\mathsf{cm/s^{2}}$.`),
    ],
  };
};

const modellL3: Gen = (rng) => {
  const w2 = pick(rng, [4, 9, 16, 25]);
  const s0 = pick(rng, [5, 8, 10, 20]);
  const w = Math.sqrt(w2);
  /** Schrittweite der Rechnung von Hand (grob, damit die Werte sich deutlich unterscheiden) */
  const dt = ({ 4: 0.4, 9: 0.3, 16: 0.2, 25: 0.2 } as Record<number, number>)[w2]!;
  const h = glatt(dt / 2);
  /** nach einem halben Schritt bleibt s0, nach dem zweiten: s0·(1 − w²·h²) */
  const zwei = glatt(s0 * (1 - w2 * h * h));
  const exakt = rund(s0 * Math.cos(w * dt), 3);
  /** Schrittweite der gezeichneten groben Rechnung: die Amplitude wächst sichtbar, aber nicht ins Absurde */
  const dtBild = w2 <= 9 ? 0.1 : 0.05;
  const punkte = (step_: number, n: number) => {
    let s = s0, v = 0;
    const p: [number, number][] = [[0, s0]];
    for (let i = 1; i <= n; i++) {
      const a = -w2 * s;
      [s, v] = [s + v * step_, v + a * step_];
      p.push([glatt(i * step_), glatt(s)]);
    }
    return p;
  };
  const periode = (2 * Math.PI) / w;
  const tEnde = Math.ceil(1.5 * periode);
  const fein = dtBild / 10;
  const P = punkte(dtBild, Math.floor(tEnde / dtBild + 1e-9));
  const Q = punkte(fein, Math.floor(tEnde / fein + 1e-9));
  const grob = rng() < 0.5 ? 1 : 2;
  const yMax = Math.ceil(Math.max(...P.map((p) => Math.abs(p[1])), ...Q.map((p) => Math.abs(p[1]))) / s0) * s0;
  const achsen: Achsen = { x: ["t", "s"], y: ["s", "cm"], xMax: tEnde + 1, xStep: 0.5, xEvery: 1, yMax, yMin: -yMax, yStep: s0 / 2, yEvery: yMax > 4 * s0 ? 2 * s0 : s0 };
  const linien = [
    { points: grob === 1 ? P : Q, label: "A", color: "coral" },
    { points: grob === 1 ? Q : P, label: "B", color: "blue" },
  ];
  const bild = diagramm(achsen, { lines: linien });
  const gName = grob === 1 ? "A" : "B";
  const fName = grob === 1 ? "B" : "A";
  return {
    intro: intro(`Ein Federpendel ohne Dämpfung mit ${sg(w2, "1/s²", "\\frac{D}{m}")} startet in Ruhe bei ${sg(s0, "cm", "s")}. ${REGEL} Es gilt $a = -\\frac{D}{m} \\cdot s$.`),
    steps: [
      step("Zwei Rechnungen unterscheiden sich nur in der Schrittweite. Welche Kurve wurde mit dem größeren $\\Delta t$ gerechnet?", [bild, wahl(rng, `Kurve ${gName}`, [{ text: `Kurve ${fName}`, grund: "Ohne Dämpfung bleibt die Amplitude gleich. Welche Rechnung weicht davon stärker ab?" }, { text: "Beide Kurven haben dasselbe $\\Delta t$.", grund: "Dann wären die beiden Rechnungen identisch. Siehst du Unterschiede?" }])],
        "Ohne Dämpfung sollte die Amplitude gleich bleiben. Welche Kurve hält das besser ein?",
        `Kurve ${gName} wächst deutlich an, obwohl niemand Energie zuführt. Das ist ein Fehler durch den großen Schritt.`),
      step(`Berechne den Ort zur Zeit ${sg(dt, "s", "t")} mit zwei Schritten von ${sg(h, "s", "Δt")}.`, [groesse(zwei, "cm", `$s(${de(dt).replace(",", "{,}")}\\,\\mathsf{s}) =$`, ["cm", "m", "cm/s", "s"], [
        { value: s0, message: "Nach dem ersten halben Schritt bleibt $s$ gleich, weil $v = 0$ war. Und nach dem zweiten?" },
        { value: s0 * (1 - w2 * h), message: "Der Ort ändert sich um $v \\cdot \\Delta t$. Wie kommt $\\Delta t$ zweimal in die Rechnung?" },
      ], 0.01)],
        "Erster Schritt: Wie groß werden $v$ und $s$ nach $\\Delta t$? Zweiter Schritt: Rechne mit diesen Werten weiter.",
        `Nach dem ersten Schritt ist $v = ${de(glatt(-w2 * s0 * h)).replace("−", "-").replace(",", "{,}")}\\,\\mathsf{cm/s}$ und $s = ${s0}\\,\\mathsf{cm}$. Nach dem zweiten ist ${sg(zwei, "cm", "s", 4)}.`),
      step("Die exakte Lösung ist $s(t) = s_0 \\cdot \\cos\\left(\\sqrt{\\frac{D}{m}} \\cdot t\\right)$. Berechne den exakten Wert zur selben Zeit.", [groesse(exakt, "cm", `$s(${de(dt).replace(",", "{,}")}\\,\\mathsf{s}) =$`, ["cm", "m", "cm/s", "s"], [
        { value: s0 * Math.cos((w * dt * Math.PI) / 180), message: "Stell den Taschenrechner auf Bogenmaß (RAD)." },
        { value: s0 * Math.cos(w2 * dt), message: "Unter dem Kosinus steht die Wurzel aus $\\frac{D}{m}$." },
      ], 0.01)],
        "Rechne im Bogenmaß und vergiss die Wurzel nicht.",
        `$s = ${s0} \\cdot \\cos(${de(w)} \\cdot ${de(dt).replace(",", "{,}")})$, also ${sg(exakt, "cm", "s", 3)}.`),
      ausVorrat(rng, [
        {
          q: "Wie kannst du die Abweichung des Schrittverfahrens von der exakten Lösung verkleinern?", r: "Die Schrittweite verkleinern und dafür mehr Schritte rechnen.",
          w: [
            ["Die Schrittweite vergrößern, damit weniger Rundungen anfallen.", "Große Schritte schneiden die Kurve ab. Schau dir an, welche Kurve schlechter passt."],
            ["Die Anfangsauslenkung kleiner wählen, damit alle Werte klein bleiben.", "Das ändert alle Werte im selben Maß, der Fehler bleibt anteilig gleich."],
            ["Am Ende die Amplitude wieder auf den Anfangswert zurücksetzen.", "So würde nur ein Symptom versteckt. Was verursacht die Abweichung?"],
          ],
          hint: "Was haben die beiden Rechnungen im ersten Schritt unterschieden?",
          erkl: "Je kleiner $\\Delta t$, desto besser folgt das Verfahren der exakten Kurve, weil sich $a$ und $v$ innerhalb eines Schritts weniger ändern.",
        },
        {
          q: "Du halbierst $\\Delta t$. Was musst du tun, um wieder bis zur selben Zeit zu rechnen?", r: "Doppelt so viele Schritte rechnen.",
          w: [
            ["Halb so viele Schritte rechnen.", "Jeder Schritt ist jetzt kürzer. Kommst du damit weiter oder weniger weit?"],
            ["Gleich viele Schritte rechnen.", "Die Zeit ist Zahl der Schritte mal Schrittweite. Bleibt das Produkt gleich?"],
            ["Viermal so viele Schritte rechnen.", "Die Zeit hängt von $\\Delta t$ nur einfach ab, nicht im Quadrat."],
          ],
          hint: "Die erreichte Zeit ist Zahl der Schritte mal $\\Delta t$.",
          erkl: "Zahl der Schritte mal $\\Delta t$ soll gleich bleiben, also braucht es doppelt so viele Schritte.",
        },
        {
          q: "Warum weicht die Rechnung bei großer Schrittweite stark von der exakten Lösung ab?", r: "Innerhalb eines Schritts bleiben $a$ und $v$ fest, obwohl sie sich ändern.",
          w: [
            ["Große Zahlen werden vom Rechner schlechter gerundet.", "Die Rundung ist hier sehr klein. Was nimmt das Verfahren während eines Schritts an?"],
            ["Die Federkonstante wird bei großen Schritten größer.", "Die Federkonstante ist vorgegeben. Was ändert sich während eines Schritts wirklich?"],
            ["Ohne Dämpfung wächst die Amplitude auch in Wirklichkeit.", "Ohne Dämpfung bleibt die Energie gleich. Woher käme dann ein Wachsen?"],
          ],
          hint: "Welche Werte benutzt das Verfahren während eines ganzen Schritts?",
          erkl: "Das Verfahren rechnet im ganzen Schritt mit den Werten vom Anfang. Je länger der Schritt ist, desto falscher werden sie.",
        },
      ]),
    ],
  };
};

// ===========================================================================
// 4.4 Fadenpendel

const PENDEL: { nom: string; m: number[]; l: number[] }[] = [
  { nom: "Eine Schaukel", m: [20, 30, 45], l: [1.8, 2.2, 2.5, 3] },
  { nom: "Ein Kronleuchter an seiner Kette", m: [5, 8, 12], l: [1.2, 1.5, 2, 2.4] },
  { nom: "Das Pendel einer Standuhr", m: [0.5, 1, 2], l: [0.8, 0.9, 1, 1.1] },
  { nom: "Eine Last am Kranseil", m: [200, 500, 800], l: [8, 12, 15, 20] },
  { nom: "Eine Abrissbirne", m: [500, 800, 1000], l: [6, 9, 10, 14] },
  { nom: "Ein Fadenpendel im Labor", m: [0.05, 0.1, 0.2], l: [0.25, 0.4, 0.6, 0.75] },
  { nom: "Eine Lampe an einem langen Kabel", m: [1, 2, 3], l: [1.6, 2.6, 3.5, 4] },
  { nom: "Ein Pendel im Treppenhaus", m: [2, 5, 10], l: [7, 11, 13, 18] },
];
const G = 9.81;
const tPendel = (l: number, g = G) => 2 * Math.PI * Math.sqrt(l / g);

/** volle Schwingungen eindeutig: t/T liegt weit genug von einer ganzen Zahl, auch mit gerundetem T */
function eindeutig(T: number, t: number): boolean {
  const q = t / T, n = Math.floor(q);
  return q - n >= 0.15 && q - n <= 0.85 && Math.floor(t / rund(T, 3)) === n && Math.floor(t / (Math.round(T * 100) / 100)) === n;
}

const fadenL1: Gen = (rng) => {
  let s = pick(rng, PENDEL), l = pick(rng, s.l), t = pick(rng, [30, 60, 120]);
  while (!eindeutig(tPendel(l), t)) { s = pick(rng, PENDEL); l = pick(rng, s.l); t = pick(rng, [30, 60, 120]); }
  const T = rund(tPendel(l), 3);
  const n = Math.floor(t / tPendel(l));
  return {
    intro: intro(`${s.nom} mit der Länge ${sg(l, "m", "l")} schwingt mit kleiner Auslenkung. Es gilt $T = 2\\pi \\cdot \\sqrt{\\frac{l}{g}}$ mit ${sg(G, "m/s²", "g")}.`),
    context: s.nom,
    steps: [
      step("Berechne die Periodendauer.", [groesse(T, "s", "$T =$", ["s", "ms", "min", "m"], [
        { value: 2 * Math.PI * (l / G), message: "Die Wurzel fehlt noch." },
        { value: 2 * Math.PI * Math.sqrt(G / l), message: "Im Bruch unter der Wurzel steht die Länge oben." },
        { value: Math.sqrt(l / G), message: "Der Faktor $2\\pi$ fehlt." },
      ])],
        "Berechne zuerst $\\frac{l}{g}$, dann die Wurzel und zum Schluss mal $2\\pi$.",
        `$T = 2\\pi \\cdot \\sqrt{\\frac{${tz(l)}\\,\\mathsf{m}}{9{,}81\\,\\mathsf{m/s^{2}}}}$, also ${sg(T, "s", "T", 3)}.`),
      step(`Wie viele volle Schwingungen führt das Pendel in ${sg(t, "s", "t")} aus?`, [{ t: "text", parts: ["$n =$ ", zahlGap(n, { fehler: [
        { wert: n + 1, frage: "Die letzte Schwingung ist noch nicht vollendet. Zähle nur ganze Schwingungen." },
        { wert: n - 1, frage: "Teile $t$ durch $T$ noch einmal. Welche ganze Zahl steht vor dem Komma?" },
        { wert: Math.round(t * T), frage: "Die Periodendauer ist die Zeit für eine Schwingung. Teilst oder multiplizierst du?" },
      ].filter((f, i, alle) => f.wert > 0 && f.wert !== n && alle.findIndex((g) => g.wert === f.wert) === i) })] }],
        "Wie oft passt die Periodendauer in die Zeit?",
        `$n = \\frac{t}{T} = \\frac{${t}}{${tz(T)}} \\approx ${(t / tPendel(l)).toFixed(2).replace(".", "{,}")}$, also ${n} volle Schwingungen.`),
    ],
  };
};

const ORTE: { name: string; g: number }[] = [
  { name: "auf der Erde", g: 9.81 }, { name: "auf dem Mond", g: 1.62 }, { name: "auf dem Mars", g: 3.71 }, { name: "auf der Venus", g: 8.87 }, { name: "auf dem Titan", g: 1.35 },
];

const fadenL2: Gen = (rng) => {
  const ort = pick(rng, ORTE);
  const l = pick(rng, [0.5, 0.8, 1, 1.2, 1.5, 2]);
  const N = pick(rng, [10, 20]);
  const T = rund(tPendel(l, ort.g), 3);
  const tN = rund(T * N, 3);
  const g = rund((4 * Math.PI ** 2 * l) / T ** 2, 3);
  return {
    intro: intro(`Eine Sonde misst an einem unbekannten Ort: Ein Fadenpendel der Länge ${sg(l, "m", "l")} braucht für ${N} volle Schwingungen ${sg(tN, "s", "t")}. Bestimme daraus die Fallbeschleunigung.`),
    steps: [
      step("Berechne die Periodendauer.", [groesse(T, "s", "$T =$", ["s", "ms", "min", "m"], [
        { value: tN, message: "Das ist die Zeit für alle Schwingungen. Gesucht ist die Zeit für eine." },
        { value: N / tN, message: "Das wäre die Frequenz. Welche Zeit gehört zu einer Schwingung?" },
      ], 0.01)], "Teile die Gesamtzeit durch die Zahl der Schwingungen.", `$T = \\frac{t}{${N}} = ${de(T).replace(",", "{,}")}\\,\\mathsf{s}$`),
      step("Berechne die Fallbeschleunigung $g$ am Messort.", [groesse(g, "m/s²", "$g =$", ["m/s²", "m/s", "m", "s"], [
        { value: (4 * Math.PI ** 2 * l) / T, message: "In der Formel steht $T$ im Quadrat." },
        { value: l / T ** 2, message: "Der Faktor $4\\pi^{2}$ fehlt." },
        { value: (T ** 2) / (4 * Math.PI ** 2 * l), message: "Das ist der Kehrwert. Löse $T = 2\\pi \\cdot \\sqrt{\\frac{l}{g}}$ noch einmal nach $g$ auf." },
      ])],
        "Quadriere $T = 2\\pi \\cdot \\sqrt{\\frac{l}{g}}$ und löse nach $g$ auf.",
        `$g = \\frac{4\\pi^{2} \\cdot l}{T^{2}}$, also ${sg(g, "m/s²", "g", 3)}.`),
      frage(rng, "Wo steht die Sonde?", `Sie steht ${ort.name}.`,
        pickN(rng, ORTE.filter((o) => o !== ort), 3).map((o) => ({ text: `Sie steht ${o.name}.`, grund: `Suche den Ort in der Tabelle: Passt sein Wert zu deinem Ergebnis?` })),
        "Suche in der Tabelle den Wert, der deinem Ergebnis am nächsten liegt.",
        `${ort.name.charAt(0).toUpperCase()}${ort.name.slice(1)} gilt $g \\approx ${de(ort.g, 3).replace(",", "{,}")}\\,\\mathsf{m/s^{2}}$.`,
        [tabelle(["Ort", "$g$ in $\\mathsf{m/s^{2}}$"], ORTE.map((o) => [[o.name.replace(/^auf (der|dem) /, "")], [de(o.g, 3)]]), true)]),
    ],
  };
};

/** Messreihen: die Längen werden eingestellt (runde Werte), je Reihe kommt ein Paar l und 4·l vor (T und 2·T) */
const PENDEL_LAENGEN = [[0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4], [0.3, 0.4, 0.6, 0.8, 1, 1.2, 1.4], [0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6]];

/** ersetzt die fünf langen Modellsätze der Messreihe durch drei kurze Proportionalitäten; mal als y ∼ x², mal nach x aufgelöst als x ∼ √y */
function kurzesModell(rng: Rng, s: Step, x: string, y: string): Step {
  const wurzel = rng() < 0.5;
  const wahlKurz = wurzel
    ? wahl(rng, `$${x} \\sim \\sqrt{${y}}$`, [
      { text: `$${x} \\sim ${y}$`, grund: `Suche zwei Zeilen, in denen $${y}$ auf das Vierfache steigt: Vervierfacht sich auch $${x}$?` },
      { text: `$${x} \\sim ${y}^{2}$`, grund: `Dann würde $${x}$ schneller wachsen als $${y}$. Prüfe das an zwei Zeilen.` },
    ])
    : wahl(rng, `$${y} \\sim ${x}^{2}$`, [
      { text: `$${y} \\sim ${x}$`, grund: `Verdopple einen Wert von $${x}$ in der Tabelle: Wird $${y}$ dann nur doppelt so groß?` },
      { text: `$${y} \\sim \\frac{1}{${x}}$`, grund: `Wird $${y}$ kleiner, wenn $${x}$ größer wird?` },
    ]);
  return {
    ...s,
    content: s.content.map((c) => (c.t === "choice" ? wahlKurz : c)),
    explanation: wurzel
      ? `$${x} \\sim \\sqrt{${y}}$: Zum Vierfachen von $${y}$ gehört etwa die doppelte Periodendauer. Gleichbedeutend ist $${y} \\sim ${x}^{2}$.`
      : `$${y} \\sim ${x}^{2}$: Zur doppelten Periodendauer gehört etwa das Vierfache von $${y}$.`,
  };
}

const fadenL3: Gen = (rng) => {
  const ort = pick(rng, [ORTE[0]!, ORTE[0]!, ORTE[0]!, ORTE[1]!, ORTE[2]!, ORTE[3]!]);
  const a = ort.g / (4 * Math.PI ** 2);
  const xs = pick(rng, PENDEL_LAENGEN).map((l) => Math.round((Math.sqrt(l / a) + pick(rng, [-0.01, 0, 0, 0.01])) * 100) / 100);
  const winkel = pick(rng, [40, 50, 60, 70]);
  const art = between(rng, 0, 2);
  const deutung = [
    {
      frage: "Du trägst $l$ gegen $T^{2}$ auf. Was bedeutet die Steigung der Geraden?",
      richtig: "Die Steigung ist $\\frac{g}{4\\pi^{2}}$ und hängt vom Ort ab.",
      falsch: [
        { text: "Die Steigung ist die Fallbeschleunigung $g$ am Messort.", grund: "Löse $T = 2\\pi \\cdot \\sqrt{\\frac{l}{g}}$ nach $l$ auf: Vor $T^{2}$ steht noch ein Faktor." },
        { text: "Die Steigung ist die Masse des Pendelkörpers.", grund: "Die Masse kommt in der Formel für $T$ nicht vor." },
        { text: "Die Steigung ist die Geschwindigkeit am tiefsten Punkt.", grund: "Die Einheit ist Meter je Sekunde im Quadrat, das ist keine Geschwindigkeit." },
      ],
    },
    {
      frage: "Dieselbe Messreihe läuft an einem Ort mit kleinerem $g$. Wie ändert sich die Gerade im Diagramm mit $l$ über $T^{2}$?",
      richtig: "Sie wird flacher, weil die Steigung $\\frac{g}{4\\pi^{2}}$ kleiner ist.",
      falsch: [
        { text: "Sie wird steiler, weil die Pendel dort langsamer schwingen.", grund: "Bei gleicher Länge ist $T^{2}$ dort größer. Wohin wandert dann der Punkt?" },
        { text: "Sie bleibt gleich, weil dieselben Längen benutzt werden.", grund: "In der Steigung steht $g$. Was passiert mit $T$ bei kleinerem $g$?" },
        { text: "Sie geht nicht mehr durch den Ursprung.", grund: "Welche Periodendauer hätte ein Pendel mit der Länge null?" },
      ],
    },
    {
      frage: "Die Messreihe wird mit einem viel schwereren Pendelkörper wiederholt. Wie ändert sich die Steigung?",
      richtig: "Sie bleibt gleich, weil die Masse in $T$ nicht vorkommt.",
      falsch: [
        { text: "Sie wird größer, weil die Gewichtskraft größer ist.", grund: "Auch die Trägheit wächst. Steht $m$ in der Formel für $T$?" },
        { text: "Sie wird kleiner, weil der Körper träger ist.", grund: "Auch die Rückstellkraft wächst. Steht $m$ in der Formel für $T$?" },
        { text: "Sie fällt auf 0, weil der Körper kaum noch schwingt.", grund: "Ein schweres Pendel schwingt genauso. Welche Größen bestimmen $T$?" },
      ],
    },
  ][art]!;
  const m = messreihe({
    aufgabe: `Ein Fadenpendel schwingt ${ort.name} mit kleiner Auslenkung. Für eingestellte Längen $l$ wurde die Periodendauer $T$ gemessen. Trage die Länge gegen die Periodendauer auf und bestimme die Fallbeschleunigung $g$.`,
    stufe: 2, x: { symbol: "T", name: "Periodendauer", einheit: "s" }, y: { symbol: "l", name: "Länge", einheit: "m" },
    xs, modell: "quadratisch", params: [Number(a.toPrecision(5))], rauschen: 0.008,
    steigung: { einheit: "m/s²", units: ["m/s²", "m/s", "m", "s²"] },
    ergebnis: {
      symbol: "g", name: "Fallbeschleunigung", einheit: "m/s²", aus: (steigung) => 4 * Math.PI ** 2 * steigung,
      formel: "$g = 4\\pi^{2} \\cdot m$", relTolerance: 0.12,
    },
    deutung,
  }, rng);
  const schluss = pick(rng, art === 2 ? [0, 1, 3] : [0, 1, 2, 3]);
  const letzte: Vorrat[] = [
    {
      q: `Ein Pendel wird nun um ${winkel}° ausgelenkt. Wie ist die Periodendauer im Vergleich zur Formel $T = 2\\pi \\cdot \\sqrt{\\frac{l}{g}}$?`,
      r: "Sie ist länger, weil die Formel nur für kleine Winkel gilt.",
      w: [
        ["Sie ist gleich, weil die Auslenkung in der Formel nicht vorkommt.", "Die Formel wurde nur für kleine Winkel hergeleitet. Gilt sie auch bei großen?"],
        ["Sie ist kürzer, weil der Körper schneller durch die Mitte geht.", "Er ist schneller, hat aber auch einen längeren Weg. Bei großem Winkel ist die Rückstellkraft kleiner als linear."],
        ["Sie ist doppelt so lang, weil der Weg etwa doppelt so lang ist.", "Die Periodendauer wächst nur wenig mit dem Winkel, nicht proportional zum Weg."],
      ],
      hint: "Die Formel entstand mit $\\sin(\\varphi) \\approx \\varphi$. Gilt diese Näherung bei großen Winkeln noch?",
      erkl: "Bei großen Winkeln ist $\\sin(\\varphi)$ kleiner als $\\varphi$. Die Rückstellkraft ist kleiner, und die Schwingung dauert länger.",
    },
    {
      q: `Die Auslenkung wird von ${winkel / 10}° auf ${winkel / 5}° verdoppelt. Was passiert mit der Periodendauer?`, r: "Sie ändert sich praktisch nicht.",
      w: [
        ["Sie verdoppelt sich.", "Der Weg wird länger, aber auch die Rückstellkraft. Welche Größe bleibt bei kleinen Winkeln gleich?"],
        ["Sie halbiert sich.", "Die Rückstellkraft wächst, aber auch der Weg. Steht der Winkel in der Formel?"],
        ["Sie wird etwa 1,4-mal so groß.", "Unter der Wurzel stehen nur $l$ und $g$. Was folgt daraus für kleine Winkel?"],
      ],
      hint: "Beide Winkel sind klein. Welche Größen stehen dann in der Formel für $T$?",
      erkl: "Für kleine Winkel gilt $T = 2\\pi \\cdot \\sqrt{\\frac{l}{g}}$. Die Auslenkung kommt darin nicht vor.",
    },
    {
      q: "Der Pendelkörper wird durch einen dreimal so schweren ersetzt. Was passiert mit der Periodendauer?", r: "Sie bleibt gleich.",
      w: [
        ["Sie wird $\\sqrt{3}$-mal so groß.", "Beim Federpendel wäre das so. Womit wächst beim Fadenpendel die Rückstellkraft?"],
        ["Sie wird durch $\\sqrt{3}$ geteilt.", "Die Gewichtskraft wächst, aber auch die Trägheit. Was bleibt übrig?"],
        ["Sie wird dreimal so groß.", "Steht die Masse in der Formel für $T$?"],
      ],
      hint: "Welche Größen stehen in der Formel für $T$?",
      erkl: "Rückstellkraft und Trägheit wachsen beide mit der Masse. Die Periodendauer bleibt gleich.",
    },
    {
      q: "Die Länge wird vervierfacht. Was passiert mit der Periodendauer?", r: "Sie verdoppelt sich.",
      w: [
        ["Sie vervierfacht sich.", "Die Länge steht unter der Wurzel."],
        ["Sie halbiert sich.", "Wird ein längeres Pendel schneller oder langsamer?"],
        ["Sie bleibt gleich.", "Die Länge steht in der Formel für $T$."],
      ],
      hint: "Setze $4 \\cdot l$ in die Formel für $T$ ein.",
      erkl: "$T$ wächst mit $\\sqrt{l}$, und $\\sqrt{4} = 2$.",
    },
  ];
  return {
    intro: m.intro,
    steps: [kurzesModell(rng, m.steps[0]!, "T", "l"), ...m.steps.slice(1), ausVorrat(rng, [letzte[schluss]!])],
  };
};

// ---- Verfahren vom Federpendel übertragen

/** Entsprechungen Federpendel → Fadenpendel, ohne die Federkonstante (die ist immer dabei) */
const FEDER_FADEN: { links: string; rechts: string; grund: string }[] = [
  { links: "Träge Größe des Federpendels", rechts: "Masse $m$ des Pendelkörpers", grund: "Welche Größe des Fadenpendels widersetzt sich einer Änderung der Geschwindigkeit?" },
  { links: "Dehnung der Feder aus der Ruhelage", rechts: "Länge des Kreisbogens ab dem tiefsten Punkt", grund: "Beim Fadenpendel zählt die Strecke entlang der Kreisbahn." },
  { links: "Federkraft $-D \\cdot s$", rechts: "tangentialer Anteil der Gewichtskraft", grund: "Welche Kraft zieht den Pendelkörper zurück zur Mitte?" },
  { links: "Ruhelage des Federpendels", rechts: "tiefster Punkt der Kreisbahn", grund: "Wo wirkt beim Fadenpendel keine rücktreibende Kraft?" },
  { links: "Umkehrpunkt mit größter Dehnung", rechts: "Stelle mit dem größten Winkel", grund: "Wo kehrt der Pendelkörper um?" },
  { links: "Beschleunigung $-\\frac{D}{m} \\cdot s$", rechts: "$-\\frac{g}{l} \\cdot s$", grund: "Teile die rücktreibende Kraft durch die Masse." },
  { links: "Periodendauer $2\\pi \\cdot \\sqrt{\\frac{m}{D}}$", rechts: "$2\\pi \\cdot \\sqrt{\\frac{l}{g}}$", grund: "Ersetze $D$ durch die Größe, die beim Fadenpendel an seiner Stelle steht, und kürze." },
  { links: "Spannenergie der Feder", rechts: "Höhenenergie über dem tiefsten Punkt", grund: "Welche Energie hat der Pendelkörper, wenn er ausgelenkt ist und ruht?" },
  { links: "Eigenfrequenz $\\frac{1}{2\\pi} \\cdot \\sqrt{\\frac{D}{m}}$", rechts: "$\\frac{1}{2\\pi} \\cdot \\sqrt{\\frac{g}{l}}$", grund: "Was bleibt von $\\frac{D}{m}$ übrig, wenn du den Faktor des Fadenpendels einsetzt?" },
];

const fadenFederL1: Gen = (rng) => {
  const s = pick(rng, PENDEL.filter((p) => p.l[0]! < 5));
  const l = pick(rng, s.l);
  const m = pick(rng, s.m);
  const D = rund((m * G) / l, 3);
  const gezogen = shuffled(rng, [
    { links: "Federkonstante $D$", rechts: "$\\frac{m \\cdot g}{l}$", grund: "Die Federkonstante sagt, wie stark die Rückstellkraft mit der Auslenkung wächst. Welcher Ausdruck steht in $F = -\\ldots \\cdot s$?" },
    ...pickN(rng, FEDER_FADEN, 3),
  ]);
  const analog = paare(rng, gezogen);
  return {
    intro: intro(`Ein Fadenpendel lässt sich wie ein Federpendel behandeln. ${s.nom} hat die Länge ${sg(l, "m", "l")}, der Körper hat die Masse ${sg(m, "kg", "m")}.`),
    context: s.nom,
    steps: [
      step("Ordne jeder Größe des Federpendels die passende Größe beim Fadenpendel zu.", [analog],
        "Schreib die Rückstellkraft des Fadenpendels für kleine Winkel als „Faktor mal Weg“ auf. Was steht dann an der Stelle von $D$?",
        `Für kleine Winkel ist $F = -\\frac{m \\cdot g}{l} \\cdot s$. Der Faktor vor $s$ spielt die Rolle der Federkonstanten. ${gezogen.map((p) => `${p.links} entspricht: ${p.rechts}.`).join(" ")}`),
      step("Welche Federkonstante hätte eine Feder, die genauso zurückstellt wie dieses Fadenpendel?", [groesse(D, "N/m", "$D_{\\mathrm{ers}} =$", ["N/m", "N", "m/s²", "kg/s"], [
        { value: m * G * l, message: "Die Länge steht im Nenner." },
        { value: m / l, message: "Die Fallbeschleunigung fehlt." },
        { value: G / l, message: "Die Masse fehlt: $D$ ist eine Kraft je Strecke." },
      ])], "Setze in deine Zuordnung die Zahlen ein.", `$D_{\\mathrm{ers}} = \\frac{m \\cdot g}{l} = \\frac{${de(m).replace(",", "{,}")} \\cdot 9{,}81}{${de(l).replace(",", "{,}")}}\\,\\mathsf{N/m}$, also ${sg(D, "N/m", "D", 3)}.`),
    ],
  };
};

const fadenFederL2: Gen = (rng) => {
  const s = pick(rng, PENDEL.filter((p) => p.l[0]! < 5));
  const l = pick(rng, s.l);
  const m1 = pick(rng, s.m);
  const m2 = rund(m1 * pick(rng, [2, 3, 4]), 3);
  const lf = pick(rng, [0.5, 1.5, 2]);
  const l2 = rund(l * lf, 3);
  const zeilen = [
    "$F = -\\frac{m \\cdot g}{l} \\cdot s$",
    "$F = m \\cdot a$",
    "$m \\cdot a = -\\frac{m \\cdot g}{l} \\cdot s$",
    "$a = -\\frac{g}{l} \\cdot s$",
    "$T = 2\\pi \\cdot \\sqrt{\\frac{l}{g}}$",
  ];
  const sortierung = (() => {
    let c = ordne(rng, zeilen, [[0, 1]]);
    // auch vertauschte gleichrangige Zeilen dürfen nicht schon als Lösung daliegen
    for (let i = 0; i < 20 && sortMatches(c, c.items.map((_, k) => k)); i++) c = ordne(rng, zeilen, [[0, 1]]);
    return c;
  })();
  const T = rund(tPendel(l), 3);
  const T2 = rund(tPendel(l2), 3);
  return {
    intro: intro(`${s.nom} mit der Länge ${sg(l, "m", "l_1")} ist mit ${sg(m1, "kg", "m_1")} belastet. Leite die Periodendauer her und nutze sie.`),
    context: s.nom,
    steps: [
      step("Bringe die Herleitung der Periodendauer in die richtige Reihenfolge.", [sortierung],
        "Beginne mit dem Kraftgesetz und dem Grundgesetz der Mechanik. Setze sie dann gleich.",
        zeilen.join("\n")),
      step(`Bisher ist ${sg(T, "s", "T_1", 3)}. Nun wird das Pendel mit ${sg(m2, "kg", "m_2")} belastet und seine Länge auf ${sg(l2, "m", "l_2")} geändert. Wie groß ist die Periodendauer jetzt?`, [groesse(T2, "s", "$T_2 =$", ["s", "ms", "kg", "m"], [
        { value: T * Math.sqrt((m2 / m1) * lf), message: "Kommt beim Fadenpendel die Masse in $T$ vor?" },
        { value: T * Math.sqrt(m2 / m1), message: "Schau auf die letzte Zeile deiner Herleitung: Welche Größen stehen dort?" },
        { value: T * lf, message: "Die Länge steht unter der Wurzel." },
        { value: T, message: "Die Länge hat sich geändert. Was bedeutet das für $T$?" },
      ])], "Welche der beiden Änderungen kommt in deiner letzten Zeile vor?",
        `$T_2 = T_1 \\cdot \\sqrt{\\frac{l_2}{l_1}} = ${tz(T)}\\,\\mathsf{s} \\cdot \\sqrt{${tz(lf)}}$, also ${sg(T2, "s", "T_2", 3)}. Die Masse spielt keine Rolle.`),
      ausVorrat(rng, [
        {
          q: "Warum wird das schwerere Pendel nicht langsamer, obwohl es träger ist?", r: "Die Rückstellkraft wächst mit der Masse gleich mit.",
          w: [
            ["Die Trägheit spielt bei einem schwingenden Pendel keine Rolle.", "Die Trägheit steht in $F = m \\cdot a$. Was ändert sich auf der anderen Seite?"],
            ["Die Rückstellkraft bleibt gleich und die Trägheit ist klein.", "Die Rückstellkraft ist ein Teil der Gewichtskraft. Wie hängt diese von $m$ ab?"],
            ["Der schwerere Körper wird durch die Luft weniger gebremst.", "Hier wird die Luft gar nicht betrachtet. Vergleiche die beiden Seiten von $m \\cdot a = -\\frac{m \\cdot g}{l} \\cdot s$."],
          ],
          hint: "Vergleiche, wie beide Seiten der Gleichung von $m$ abhängen.",
          erkl: "Trägheit und Rückstellkraft sind beide proportional zu $m$. Die Masse kürzt sich heraus.",
        },
        {
          q: "Beim Federpendel wird ein schwererer Körper langsamer, beim Fadenpendel nicht. Woran liegt das?", r: "Die Federkraft hängt nicht von der Masse ab.",
          w: [
            ["Die Feder ist selbst viel schwerer als der Faden.", "Feder und Faden werden hier als masselos betrachtet. Welche Kraft stellt jeweils zurück?"],
            ["Beim Federpendel gibt es mehr Reibung.", "Die Reibung wird in beiden Fällen vernachlässigt. Vergleiche die Rückstellkräfte."],
            ["Das Fadenpendel hat keine Trägheit.", "Jeder Körper mit Masse ist träge. Was ändert sich beim Faden zusätzlich?"],
          ],
          hint: "Vergleiche $F = -D \\cdot s$ mit $F = -\\frac{m \\cdot g}{l} \\cdot s$.",
          erkl: "Bei der Feder ist $D$ fest, die Trägheit wächst mit $m$. Beim Fadenpendel wächst auch die Rückstellkraft mit $m$.",
        },
        {
          q: "Unter welcher Bedingung darfst du $F = -\\frac{m \\cdot g}{l} \\cdot s$ benutzen?", r: "Die Auslenkung ist klein.",
          w: [
            ["Die Masse ist klein.", "Die Masse kürzt sich ohnehin heraus. Wo steckt die Näherung in der Kraft?"],
            ["Der Faden ist kurz.", "Die Länge kommt in der Formel vor, für jede Länge. Was wurde mit dem Winkel gemacht?"],
            ["Die Fallbeschleunigung ist die der Erde.", "Die Formel gilt mit jedem $g$. Was wurde mit dem Winkel gemacht?"],
          ],
          hint: "Die rücktreibende Kraft ist genau $m \\cdot g \\cdot \\sin(\\varphi)$. Wann darfst du $\\sin(\\varphi)$ ersetzen?",
          erkl: "Für kleine Winkel ist $\\sin(\\varphi) \\approx \\varphi = \\frac{s}{l}$.",
        },
        {
          q: "Das Pendel wird auf den Mond gebracht. Warum schwingt es dort langsamer?", r: "Die Rückstellkraft ist kleiner, die Trägheit bleibt gleich.",
          w: [
            ["Die Masse wird auf dem Mond größer.", "Die Masse ist überall gleich. Was ändert sich auf dem Mond?"],
            ["Die Trägheit wird auf dem Mond kleiner.", "Die Trägheit hängt an der Masse. Ändert sich diese?"],
            ["Ohne Luft wird das Pendel stärker gebremst.", "Ohne Luft wird weniger gebremst. Welche Größe in der Rückstellkraft ändert sich?"],
          ],
          hint: "Welche Größe in $F = -\\frac{m \\cdot g}{l} \\cdot s$ ändert sich auf dem Mond?",
          erkl: "Auf dem Mond ist $g$ kleiner. Die Rückstellkraft sinkt, die träge Masse bleibt.",
        },
      ]),
    ],
  };
};

/** Sortierkarten mit gleichrangigen Zeilen (Indizes in der Zielreihenfolge) */
function ordne(rng: Rng, zeilen: string[], groups: number[][]) {
  const idx = shuffled(rng, zeilen.map((_, i) => i));
  return {
    t: "sort" as const, items: idx.map((i) => zeilen[i]!), answer: zeilen.map((_, k) => idx.indexOf(k)),
    direction: "von der ersten Zeile bis zum Ergebnis", groups: groups.map((g) => g.map((z) => idx.indexOf(z))),
  };
}

const fadenFederL3: Gen = (rng) => {
  const l = pick(rng, [0.5, 0.8, 1, 1.5, 2, 2.5]);
  const ziel = pick(rng, [ORTE[1]!, ORTE[2]!]);
  const T = rund(tPendel(l), 3);
  const Tz = rund(tPendel(l, ziel.g), 3);
  const lz = rund((l * ziel.g) / G, 3);
  const mf = pick(rng, [0.2, 0.5, 1]);
  const D = pick(rng, [5, 8, 20, 40]);
  const Tf = rund(2 * Math.PI * Math.sqrt(mf / D), 3);
  return {
    intro: intro(`Ein Fadenpendel der Länge ${sg(l, "m", "l")} und ein Federpendel mit ${sg(mf, "kg", "m")} und ${sg(D, "N/m", "D")} werden ${ziel.name} aufgebaut. Dort ist ${sg(ziel.g, "m/s²", "g", 3)}, auf der Erde ${sg(G, "m/s²", "g_E")}.`),
    steps: [
      step(`Welche Periodendauer hat das Fadenpendel ${ziel.name}? Auf der Erde sind es ${sg(T, "s", "T_E", 3)}.`, [groesse(Tz, "s", "$T =$", ["s", "ms", "min", "m"], [
        { value: T * (G / ziel.g), message: "Die Fallbeschleunigung steht unter der Wurzel." },
        { value: T * Math.sqrt(ziel.g / G), message: "Wird die Fallbeschleunigung kleiner, wird das Pendel dann schneller oder langsamer?" },
        { value: T, message: "Die Periodendauer des Fadenpendels hängt von $g$ ab." },
      ])], "Wie ändert sich $T$, wenn $g$ kleiner wird? Schreib den Faktor als Wurzel auf.",
        `$T = T_{\\mathrm{E}} \\cdot \\sqrt{\\frac{g_{\\mathrm{E}}}{g}}$, also ${sg(Tz, "s", "T", 3)}.`),
      step(`Welche Periodendauer hat das Federpendel ${ziel.name}?`, [groesse(Tf, "s", "$T =$", ["s", "ms", "min", "m"], [
        { value: Tf * Math.sqrt(G / ziel.g), message: "Welche Größen stehen in $T = 2\\pi \\cdot \\sqrt{\\frac{m}{D}}$? Kommt $g$ vor?" },
        { value: 2 * Math.PI * (mf / D), message: "Die Wurzel fehlt noch." },
        { value: Math.sqrt(mf / D), message: "Der Faktor $2\\pi$ fehlt." },
      ])], "Welche Größen stehen in der Formel für das Federpendel?",
        `$T = 2\\pi \\cdot \\sqrt{\\frac{m}{D}} = 2\\pi \\cdot \\sqrt{\\frac{${tz(mf)}\\,\\mathsf{kg}}{${D}\\,\\mathsf{N/m}}}$, also ${sg(Tf, "s", "T", 3)}. Das ist derselbe Wert wie auf der Erde.`),
      step(`Wie lang muss das Fadenpendel ${ziel.name} sein, damit es wieder die Periodendauer ${sg(T, "s", "T_E", 3)} hat?`, [groesse(lz, "m", "$l =$", ["m", "cm", "s", "m/s²"], [
        { value: (l * G) / ziel.g, message: "Die Länge muss im selben Verhältnis kleiner werden wie $g$." },
        { value: l * Math.sqrt(ziel.g / G), message: "Damit $\\frac{l}{g}$ gleich bleibt, ändert sich $l$ proportional zu $g$, ohne Wurzel." },
      ])], "Die Periodendauer bleibt gleich, wenn $\\frac{l}{g}$ gleich bleibt.", `$l = l_{\\mathrm{E}} \\cdot \\frac{g}{g_{\\mathrm{E}}}$, also ${sg(lz, "m", "l", 3)}.`),
    ],
  };
};

// ===========================================================================
// 4.5 Resonanz

/** Amplitude der erzwungenen Schwingung: A(f) = a / sqrt((1 − (f/f0)²)² + (2ζ·f/f0)²) */
const resoFn = (a: number, f0: number, z: number) => `${f6(a)}/sqrt((1-(x/${f6(f0)})^2)^2+(${f6(2 * z)}*x/${f6(f0)})^2)`;
const resoWert = (a: number, f0: number, z: number, f: number) => a / Math.hypot(1 - (f / f0) ** 2, 2 * z * (f / f0));

const SYSTEME = ["ein Federpendel", "eine Blattfeder", "ein Fadenpendel", "ein Drehpendel", "eine Brücke im Modell", "ein Hochhaus im Modell"];

const resoL1: Gen = (rng) => {
  const f0 = pick(rng, [1, 1.5, 2, 2.5, 3]);
  const a = pick(rng, [1, 1.5, 2]);
  const z = 0.1;
  const peakF = f0 * Math.sqrt(1 - 2 * z * z);
  const peak = resoWert(a, f0, z, peakF);
  const yMax = Math.ceil(peak + 1);
  const wo = pick(rng, SYSTEME);
  const bild = kurven({ x: ["f", "Hz"], y: ["A", "cm"], xMax: 2 * f0, xStep: f0 / 2, xEvery: f0 / 2, yMax, yStep: 1, yEvery: yMax > 8 ? 2 : 1 }, [{ fn: resoFn(a, f0, z) }]);
  const fern = pick(rng, [2 * f0, f0 / 2, f0]);
  return {
    intro: [...intro(`Ein Motor regt ${wo} an und ändert langsam seine Frequenz $f$. Die Kurve zeigt, wie groß die Amplitude $A$ dabei wird.`), bild],
    context: wo,
    steps: [
      step("Bei welcher Erregerfrequenz ist die Amplitude am größten?", [{ t: "text", parts: ["$f_{\\mathrm{res}} =$ ", zahlGap(rund(f0, 3), { tolerance: glatt(f0 * 0.15), unit: "Hz", decimal: true })] }],
        "Suche den höchsten Punkt der Kurve und lies darunter auf der Achse ab.",
        `Die Kurve ist bei etwa ${de(f0)} Hz am höchsten. Dort liegt die Eigenfrequenz.`),
      step("Lies die größte Amplitude ab.", [{ t: "text", parts: ["$A_{\\max} =$ ", zahlGap(rund(peak, 2), { tolerance: 0.6, unit: "cm", decimal: true })] }],
        "Gehe vom höchsten Punkt waagerecht zur senkrechten Achse.", `Der höchste Wert ist etwa ${de(rund(peak, 2))} cm.`),
      ausVorrat(rng, [fern === f0 ? {
        q: `Der Motor läuft nun mit ${sg(fern, "Hz", "f")}. Was passiert?`, r: "Die Amplitude ist sehr groß, der Takt passt zur Eigenfrequenz.",
        w: [
          ["Die Amplitude ist klein, der Takt passt nicht.", "Lies in der Kurve den Wert bei dieser Frequenz ab. Liegt er hoch oder tief?"],
          ["Die Amplitude ist 0, weil Motor und System sich aufheben.", "Die Kurve liegt nirgends bei 0. Lies den Wert bei dieser Frequenz ab."],
          ["Die Amplitude ist so groß wie bei jeder anderen Frequenz.", "Die Kurve ist nicht waagerecht. Lies den Wert bei dieser Frequenz ab."],
        ],
        hint: "Lies in der Kurve den Wert bei dieser Frequenz ab und vergleiche mit der Spitze.",
        erkl: "Resonanz entsteht, wenn die Erregerfrequenz etwa gleich der Eigenfrequenz ist. Dann ist die Amplitude groß.",
      } : {
        q: `Der Motor läuft nun mit ${sg(fern, "Hz", "f")}. Was passiert?`, r: "Die Amplitude ist klein, der Takt passt nicht.",
        w: [
          [`Die Amplitude ist am größten, weil sich der Motor ${fern > f0 ? "schneller" : "langsamer"} dreht.`, "Schau auf die Kurve: Wo ist sie am höchsten?"],
          ["Die Amplitude ist 0, weil das System gar nicht mitschwingt.", "Die Kurve liegt auch abseits der Spitze über 0."],
          ["Die Amplitude bleibt gleich groß, weil derselbe Motor anregt.", "Die Kurve ist nicht waagerecht. Lies den Wert bei dieser Frequenz ab."],
        ],
        hint: "Lies in der Kurve den Wert bei dieser Frequenz ab und vergleiche mit der Spitze.",
        erkl: "Weit weg von der Eigenfrequenz ist die Amplitude klein.",
      }]),
    ],
  };
};

const DAEMPFUNG_NAMEN = [
  { name: "schwach: nur Luft", z: 0.07 },
  { name: "mittel: Pappscheibe", z: 0.18 },
  { name: "stark: Wasserbad", z: 0.45 },
];

const resoL2: Gen = (rng) => {
  const f0 = pick(rng, [1, 1.5, 2, 2.5]);
  const a = pick(rng, [1, 1.5]);
  const reihe = shuffled(rng, DAEMPFUNG_NAMEN);
  const peaks = reihe.map((d) => resoWert(a, f0, d.z, f0 * Math.sqrt(Math.max(0, 1 - 2 * d.z * d.z))));
  const yMax = Math.ceil(Math.max(...peaks) + 1);
  const farben = ["coral", "blue", "green"] as const;
  const bild = kurven({ x: ["f", "Hz"], y: ["A", "cm"], xMax: 2 * f0, xStep: f0 / 2, yMax, yStep: 1, yEvery: yMax > 8 ? 2 : 1 },
     []);
  Object.assign(bild, {
    graphs: reihe.map((d, i) => ({ fn: resoFn(a, f0, d.z), color: farben[i]! })),
    points: reihe.map((d, i) => ({ at: [rund(f0 * Math.sqrt(Math.max(0, 1 - 2 * d.z * d.z)), 4), rund(peaks[i]!, 4)] as [number, number], label: String(i + 1), place: "ne" as const })),
  });
  const zu = paare(rng, reihe.map((d, i) => ({ links: `Kurve ${i + 1}`, rechts: d.name, grund: "Welche Dämpfung nimmt dem System am meisten Energie ab?" })));
  const k = between(rng, 0, 2);
  return {
    intro: [...intro("Drei Versuche mit demselben Federpendel und Motor unterscheiden sich nur in der Dämpfung. Die Kurven zeigen die Amplitude in Abhängigkeit von der Erregerfrequenz."), bild],
    steps: [
      step("Ordne jeder Kurve die passende Dämpfung zu.", [zu], "Wie hoch und wie schmal ist die Spitze bei wenig Dämpfung?",
        "Je stärker die Dämpfung, desto niedriger und breiter ist die Resonanzkurve."),
      step(`Lies die größte Amplitude von Kurve ${k + 1} ab.`, [{ t: "text", parts: ["$A_{\\max} =$ ", zahlGap(rund(peaks[k]!, 2), { tolerance: 0.6, unit: "cm", decimal: true })] }],
        "Folge der Kurve mit dieser Nummer bis zu ihrem höchsten Punkt.", `Kurve ${k + 1} erreicht etwa ${de(rund(peaks[k]!, 2))} cm.`),
      ausVorrat(rng, [
        {
          q: "Das Pendel soll bei der Eigenfrequenz möglichst wenig ausschlagen. Was hilft am meisten?", r: "Die Dämpfung vergrößern, die Spitze wird niedriger.",
          w: [
            ["Die Dämpfung verkleinern, die Spitze wird schmaler.", "Schmal heißt aber nicht niedrig. Wie hoch ist die Spitze bei wenig Dämpfung?"],
            ["Den Motor länger laufen lassen, die Spitze verschwindet.", "Die Kurve zeigt den eingeschwungenen Zustand. Länger warten ändert sie nicht."],
            ["Die Anregung genau auf die Eigenfrequenz stellen.", "Dort ist die Amplitude gerade am größten."],
          ],
          hint: "Vergleiche die Spitzen der drei Kurven.", erkl: "Mit stärkerer Dämpfung sinkt das Maximum der Resonanzkurve.",
        },
        {
          q: "Ein Messpendel soll bei seiner Eigenfrequenz möglichst stark ausschlagen. Was hilft am meisten?", r: "Die Dämpfung verkleinern, die Spitze wird höher.",
          w: [
            ["Die Dämpfung vergrößern, die Spitze wird breiter.", "Breit heißt aber nicht hoch. Welche Kurve hat die höchste Spitze?"],
            ["Die Anregung weit über die Eigenfrequenz stellen.", "Wie groß sind die Kurven ganz rechts?"],
            ["Den Motor länger laufen lassen, die Spitze wächst weiter.", "Die Kurve zeigt den eingeschwungenen Zustand."],
          ],
          hint: "Vergleiche die Spitzen der drei Kurven.", erkl: "Mit schwächerer Dämpfung steigt das Maximum der Resonanzkurve.",
        },
        {
          q: "Der Motor läuft mit der doppelten Eigenfrequenz. Wie stark wirkt sich die Dämpfung dort aus?", r: "Kaum, die drei Kurven liegen dort fast aufeinander.",
          w: [
            ["Sehr stark, die Kurven liegen dort weit auseinander.", "Vergleiche die drei Kurven am rechten Rand."],
            ["Nur die stark gedämpfte Kurve geht dort auf 0.", "Liegt eine Kurve am rechten Rand wirklich auf der Achse?"],
            ["Die schwach gedämpfte Kurve steigt dort noch einmal so hoch wie in der Spitze.", "Lies am rechten Rand die Höhe dieser Kurve ab und vergleiche mit ihrer Spitze."],
          ],
          hint: "Sieh dir den rechten Rand des Diagramms an.", erkl: "Weit über der Eigenfrequenz hat die Dämpfung kaum noch Einfluss.",
        },
      ]),
    ],
  };
};

const PHASE = [
  { grad: 0, lage: "viel kleiner als die Eigenfrequenz", kurz: "f ≪ f_0" },
  { grad: 90, lage: "etwa gleich der Eigenfrequenz", kurz: "f ≈ f_0" },
  { grad: 180, lage: "viel größer als die Eigenfrequenz", kurz: "f ≫ f_0" },
];

const resoL3: Gen = (rng) => {
  const T = pick(rng, [2, 4]);
  const i = between(rng, 0, 2);
  const p = PHASE[i]!;
  /** Amplituden passen zur Lage: langsam angeregt folgt das Pendel dem Erreger, in Resonanz wird sie groß, schnell angeregt winzig */
  const AE = 2, AR = p.grad === 90 ? pick(rng, [5, 6]) : p.grad === 0 ? 2.5 : pick(rng, [0.5, 1]);
  const w = (2 * Math.PI) / T;
  const phi = (p.grad * Math.PI) / 180;
  const achsen: Achsen = { x: ["t", "s"], y: ["s", "cm"], xMax: 2 * T, xStep: T / 4, xEvery: T / 2, yMax: 7, yMin: -7, yStep: 1, yEvery: 2 };
  const bild = kurven(achsen, [{ fn: `${AE}*cos(${f6(w)}*x)`, dashed: true, color: "muted" }, { fn: `${AR}*cos(${f6(w)}*x-${f6(phi)})`, color: "blue" }]);
  /** Zweite Aufgabe: eine andere Phasenlage zeichnen */
  const j = pick(rng, [0, 1, 2].filter((x) => x !== i));
  const q = PHASE[j]!;
  /** bei 0° etwas größer als der Erreger, sonst läge die Lösung auf der gestrichelten Kurve */
  const B = q.grad === 90 ? pick(rng, [5, 6]) : q.grad === 0 ? 2.5 : 1;
  const phi2 = (q.grad * Math.PI) / 180;
  const ans = { a: B, b: w, d: glatt((((phi2 - Math.PI / 2) / w) % T + T) % T), e: 0 };
  const zeichnen = diagramm(achsen, {
    graphs: [{ fn: `${AE}*cos(${f6(w)}*x)`, dashed: true, color: "muted" }],
    draw: [{ gap: "curve", kind: "sin", label: "Pendel", answer: ans, snap: 1, snapY: 0.5, tolerance: 0.3 }],
  });
  return {
    intro: [...intro("Ein Motor bewegt den Aufhängepunkt eines Federpendels. Nach dem Einschwingen schwingt das Pendel (durchgezogen) mit derselben Frequenz wie der Erreger (gestrichelt)."), bild],
    steps: [
      step("Um welchen Winkel hinkt das Pendel dem Erreger hinterher?", [wahl(rng, `${p.grad}°`, PHASE.filter((x) => x !== p).map((x) => ({ text: `${x.grad}°`, grund: "Vergleiche, wann beide Kurven ihren höchsten Punkt erreichen. Welchen Teil der Periode liegen sie auseinander?" })))],
        "Eine Periode entspricht 360°. Suche die Höchstwerte beider Kurven.",
        p.grad === 0 ? "Beide Kurven erreichen ihr Maximum gleichzeitig: 0°." : p.grad === 90 ? "Das Pendel erreicht sein Maximum ein Viertel der Periode später: 90°." : "Das Pendel ist genau gegenläufig: 180°."),
      frage(rng, "Wie ist die Erregerfrequenz $f$ hier im Vergleich zur Eigenfrequenz $f_0$?", `$f$ ist ${p.lage}.`,
        PHASE.filter((x) => x !== p).map((x) => ({ text: `$f$ ist ${x.lage}.`, grund: `Dann wäre die Phasenverschiebung etwa ${x.grad}°. Wie groß ist sie hier?` })),
        "Langsam angeregt folgt das Pendel direkt. Sehr schnell angeregt kommt es nicht mehr mit.",
        `Bei ${p.grad}° Phasenverschiebung ist $f$ ${p.lage}.`),
      step(`Nun hängt ein anderes Pendel an demselben Erreger. Für dieses ist $f$ ${q.lage}, seine Amplitude ist ${de(B)} cm. Zeichne seine Schwingung.`, [zeichnen],
        "Überlege zuerst die Phasenverschiebung. Setze dann den Hochpunkt und einen Nulldurchgang.",
        `Das Pendel hinkt um ${q.grad}° hinterher. Sein erstes Maximum liegt bei ${de(glatt((q.grad / 360) * T))} s.`),
    ],
  };
};

const BEISPIELE: { system: string; erreger: string; ja: boolean; warum: string }[] = [
  { system: "Eine Fußgängerbrücke schwingt stark.", erreger: "viele Füße, die im selben Takt auftreten", ja: false, warum: "Große Ausschläge belasten die Brücke." },
  { system: "Ein Weinglas zerspringt.", erreger: "ein lauter Ton mit passender Höhe", ja: false, warum: "Das Glas geht kaputt." },
  { system: "Der Korpus einer Gitarre verstärkt den Klang.", erreger: "sechs gespannte Drähte, die angezupft werden", ja: true, warum: "Der Korpus soll mitschwingen und den Ton lauter machen." },
  { system: "Eine Schaukel kommt immer höher.", erreger: "ein Helfer, der immer im passenden Moment drückt", ja: true, warum: "Genau das will man beim Schaukeln." },
  { system: "Die Waschmaschine wandert beim Schleudern.", erreger: "ein einseitig liegendes Bündel nasser Tücher, das sich dreht", ja: false, warum: "Die Maschine wird stark beansprucht und wandert." },
  { system: "Ein Radio empfängt genau einen Sender.", erreger: "die elektromagnetischen Wellen des Senders", ja: true, warum: "Der Schwingkreis soll auf diesen Sender abgestimmt sein." },
  { system: "Ein Rückspiegel zittert bei bestimmter Drehzahl.", erreger: "die Erschütterungen aus dem Antrieb", ja: false, warum: "Das stört beim Sehen und beschädigt Halterungen." },
  { system: "Ein Hochhaus schwankt stark.", erreger: "die Stöße eines Erdbebens", ja: false, warum: "Das Gebäude kann beschädigt werden." },
  { system: "Ein Sprungbrett schwingt immer weiter aus.", erreger: "eine Springerin, die im passenden Takt wippt", ja: true, warum: "Mit großem Ausschlag springt sie höher ab." },
  { system: "Eine Fensterscheibe klirrt laut.", erreger: "ein schwerer Dieselmotor, der auf der Straße vorbeirollt", ja: false, warum: "Das Klirren stört und kann die Scheibe beschädigen." },
  { system: "Eine Stimmgabel auf ihrem Holzkasten klingt laut.", erreger: "zwei Zinken aus Metall, die nach dem Anschlag hin und her gehen", ja: true, warum: "Die Luft im Kasten soll mitschwingen und den Ton lauter machen." },
  { system: "Ein Kernspintomograf erhält Signale aus dem Körper.", erreger: "Radiowellen mit genau abgestimmter Frequenz", ja: true, warum: "Nur abgestimmte Wellen regen die Atomkerne an." },
  { system: "Ein Abdeckblech an einer Werkbank dröhnt laut.", erreger: "ein Elektromotor mit Unwucht, der darauf montiert ist", ja: false, warum: "Das Dröhnen stört, und das Blech kann reißen." },
];

const anwL1: Gen = (rng) => {
  const b = pickN(rng, BEISPIELE, 4);
  return {
    intro: intro("In diesen Situationen schwingt etwas besonders kräftig."),
    steps: [
      step("Ordne jeder Beobachtung den passenden Erreger zu.", [paare(rng, b.map((x) => ({ links: x.system, rechts: x.erreger, grund: "Was wirkt in dieser Situation regelmäßig auf das schwingende Ding?" })))],
        "Frage bei jeder Beobachtung: Was bewegt sich regelmäßig und überträgt dabei Energie?",
        b.map((x) => `${x.system} Erreger: ${x.erreger}.`).join(" ")),
      ausVorrat(rng, [{
        q: "Was gilt in allen vier Fällen, damit der Ausschlag so groß wird?", r: "Die Erregerfrequenz liegt nahe bei der Eigenfrequenz.",
        w: [
          ["Die Erregerfrequenz ist viel größer als die Eigenfrequenz.", "Kommt das schwingende System einem so schnellen Takt noch hinterher?"],
          ["Die Erregerfrequenz ist viel kleiner als die Eigenfrequenz.", "Bei sehr langsamem Takt folgt das System nur einfach der Anregung. Wird der Ausschlag dabei besonders groß?"],
          ["Der Erreger ist schwerer als das schwingende System.", "Schau auf den Takt: Was hat ein kleiner, regelmäßiger Anstoß zur richtigen Zeit für eine Wirkung?"],
        ],
        hint: "Denk an das Anschubsen einer Schaukel: In welchem Takt musst du drücken?",
        erkl: "Resonanz: Die Erregerfrequenz liegt nahe bei der Eigenfrequenz. Dann nimmt das System in jeder Periode Energie auf.",
      }]),
    ],
  };
};

/** Eigenfrequenz je Beispiel (Reihenfolge wie BEISPIELE), Größenordnung passend zum Gegenstand */
const EIGENFREQUENZ: [number[], string][] = [
  [[2], "Hz"], [[600, 800], "Hz"], [[100, 200], "Hz"], [[0.4, 0.5], "Hz"], [[4, 5], "Hz"], [[90, 100], "MHz"], [[30, 40], "Hz"],
  [[0.4, 0.5], "Hz"], [[2, 3], "Hz"], [[20, 30], "Hz"], [[440], "Hz"], [[64], "MHz"], [[30, 50], "Hz"],
];

/** Die Situation ohne Aussage darüber, wie stark etwas schwingt (Reihenfolge wie BEISPIELE) */
const LAGE = [
  "Eine Fußgängerbrücke unter vielen Schritten",
  "Ein Weinglas neben einem lauten Ton",
  "Ein Gitarrenkorpus unter den gezupften Saiten",
  "Eine Schaukel mit einem Helfer, der regelmäßig drückt",
  "Eine Waschmaschine beim Schleudern",
  "Ein Schwingkreis im Radio bei der Welle des gewünschten Senders",
  "Ein Rückspiegel am laufenden Motor",
  "Ein Hochhaus bei einem Erdbeben",
  "Ein Sprungbrett, auf dem eine Springerin wippt",
  "Eine Fensterscheibe neben einem Dieselmotor",
  "Ein Holzkasten unter einer Stimmgabel",
  "Atomkerne im Tomografen unter Radiowellen",
  "Ein Abdeckblech neben einem Elektromotor",
];

const TUN = {
  lassen: "So lassen.",
  angleichen: "Die Frequenzen angleichen.",
  trennen: "Die Frequenzen auseinanderbringen.",
} as const;
type Tun = keyof typeof TUN;

const anwL2: Gen = (rng) => {
  const jaListe = pickN(rng, BEISPIELE.filter((x) => x.ja), 2);
  const neinListe = pickN(rng, BEISPIELE.filter((x) => !x.ja), 2);
  // je Wunsch ein Beispiel mit passenden und eines mit weit auseinanderliegenden Frequenzen
  const lagen = [...shuffled(rng, [true, false]), ...shuffled(rng, [true, false])];
  const zeilen = shuffled(rng, [...jaListe, ...neinListe].map((x, i) => {
    const [werte, einheit] = EIGENFREQUENZ[BEISPIELE.indexOf(x)]!;
    const f0 = pick(rng, werte), nah = lagen[i]!;
    const f = rund(nah ? f0 : f0 * pick(rng, [0.4, 2.5]), 3);
    const tun: Tun = x.ja === nah ? "lassen" : x.ja ? "angleichen" : "trennen";
    return { x, f, f0, einheit, nah, tun };
  }));
  const grundTun = (z: (typeof zeilen)[number]) => (w: Tun) => ({
    text: TUN[w],
    grund: w === "lassen" ? "Vergleiche die beiden Frequenzen. Ist der Ausschlag damit so, wie du ihn hier haben willst?"
      : z.tun === "lassen" ? "Prüfe zuerst, ob hier überhaupt etwas stört oder fehlt. Vergleiche Wunsch und Frequenzen."
        : "Willst du hier große oder kleine Ausschläge? Bei welcher Lage der Frequenzen bekommst du das?",
  });
  return {
    intro: intro("Resonanz ist manchmal erwünscht und manchmal eine Gefahr. Die Anregung hat die Frequenz $f$, das angeregte System die Eigenfrequenz $f_0$."),
    steps: [
      step("Entscheide bei jedem Beispiel, ob die Resonanz erwünscht ist und was zu tun ist.", [tabelle(["Situation", "Frequenzen", "Die Resonanz ist …", "Was ist zu tun?"], zeilen.map((z) => [
        [LAGE[BEISPIELE.indexOf(z.x)]!],
        [`${sg(z.f, z.einheit, "f")}, ${sg(z.f0, z.einheit, "f_0")}`],
        [selectGap(rng, z.x.ja ? "erwünscht" : "unerwünscht", [{ text: z.x.ja ? "unerwünscht" : "erwünscht", grund: "Überlege, was die großen Ausschläge in diesem Fall bewirken: Nutzen oder Schaden?" }])],
        [selectGap(rng, TUN[z.tun], (Object.keys(TUN) as Tun[]).filter((w) => w !== z.tun).map(grundTun(z)))],
      ]), true)],
        "Frage zuerst: Nutzen oder Schaden? Prüfe dann, ob $f$ nahe bei $f_0$ liegt. Nur dann wird der Ausschlag groß.",
        zeilen.map((z) => `${LAGE[BEISPIELE.indexOf(z.x)]}: ${z.x.ja ? "erwünscht" : "unerwünscht"}, $f$ liegt ${z.nah ? "bei $f_0$" : "weit weg von $f_0$"}. ${TUN[z.tun]}`).join("\n")),
    ],
  };
};

interface Massnahme {
  s: string; f: number[]; mittel: string; falsch: [string, string][]; grund: string;
  /** Versteifen hilft bei fester Anregung: dann wird die neue Eigenfrequenz berechnet */
  versteif?: true;
  /** sonst: Frage zur Anregung in Resonanz (Umdrehungen je Minute oder Zeit zwischen zwei Anstößen) und eine passende Folgefrage */
  takt?: "drehzahl" | "zeit";
  folge?: Vorrat;
}

const HOEHER_HILFT: Vorrat[] = [
  {
    q: "Warum kann es helfen, die Eigenfrequenz zu vergrößern, wenn die Anregung gleich bleibt?", r: "Die Resonanz rückt von der Anregung weg.",
    w: [
      ["Die Anregung wird durch die neue Frequenz schwächer.", "Der Erreger bleibt, wie er ist. Was ändert sich am System?"],
      ["Ein System mit höherer Eigenfrequenz hat keine Resonanz mehr.", "Auch ein System mit höherer Eigenfrequenz hat eine Resonanzstelle."],
      ["Bei höherer Frequenz wird die Energie vernichtet.", "Energie wird nicht vernichtet. Wo liegt jetzt die Spitze der Resonanzkurve?"],
    ],
    hint: "Denk an die Resonanzkurve: Wo liegt die Spitze, und wo die Frequenz der Anregung?",
    erkl: "Liegt die Eigenfrequenz weit weg von der Frequenz der Anregung, bleibt die Amplitude klein.",
  },
  {
    q: "Die Anregung bleibt bei der alten Eigenfrequenz. Wie ist die Amplitude nach der Versteifung?", r: "Kleiner, weil die Anregung nun unter der neuen Eigenfrequenz liegt.",
    w: [
      ["Gleich groß, weil sich die Anregung nicht geändert hat.", "Am System hat sich etwas geändert. Wo liegt die Spitze jetzt?"],
      ["Größer, weil ein steiferes System besser mitschwingt.", "Wo liegt nach der Versteifung die Spitze der Resonanzkurve?"],
      ["Genau 0, weil die Resonanz verschwunden ist.", "Auch abseits der Spitze liegt die Resonanzkurve über 0."],
    ],
    hint: "Zeichne dir die Resonanzkurve vor und nach der Versteifung.",
    erkl: "Die Spitze wandert zu höheren Frequenzen. Bei der alten Anregungsfrequenz ist die Amplitude deutlich kleiner.",
  },
];

const MASSNAHMEN: Massnahme[] = [
  { s: "Eine Fußgängerbrücke schwingt, wenn viele Menschen darauf gehen.", f: [2, 2.4], versteif: true, mittel: "Versteifen und Dämpfer einbauen.", falsch: [["Die Brücke leichter und dünner bauen.", "Eine weichere, leichte Brücke lässt sich leichter anregen. Was soll sich an der Eigenfrequenz ändern?"], ["Die Fußgänger bitten, im Gleichschritt zu gehen.", "Gleichschritt regt die Brücke besonders stark an."]], grund: "Die Eigenfrequenz rückt weg vom Schritttakt, und die Dämpfung senkt die Spitze." },
  { s: "Eine Waschmaschine wackelt heftig beim Anlaufen der Trommel.", f: [3, 4, 5], takt: "drehzahl", mittel: "Trommel federnd lagern und dämpfen.", falsch: [["Die Trommel starr mit dem Boden verschrauben.", "Starre Verbindung überträgt die Stöße voll. Was nimmt Schwingungsenergie auf?"], ["Die Wäsche nasser einfüllen.", "Mehr Unwucht verstärkt die Anregung."]], grund: "Die Dämpfer verringern das Maximum beim Durchfahren der Resonanz.",
    folge: { q: "Warum wackelt die Maschine nur kurz beim Anlaufen und läuft dann ruhiger?", r: "Die Drehfrequenz durchläuft die Eigenfrequenz und liegt dann weit darüber.",
      w: [["Die Wäsche verteilt sich und die Trommel hat keine Unwucht mehr.", "Auch mit Unwucht läuft sie später ruhiger. Was passiert mit der Drehfrequenz beim Anlaufen?"], ["Die Eigenfrequenz steigt beim Schleudern mit der Drehzahl an.", "Die Eigenfrequenz hängt von Federn und Masse ab. Was ändert sich beim Anlaufen wirklich?"], ["Die Dämpfer schalten erst bei hoher Drehzahl ein.", "Dämpfer wirken immer. Vergleiche die Drehfrequenz mit der Eigenfrequenz."]],
      hint: "Die Drehfrequenz wächst beim Anlaufen. Wann passt sie zur Eigenfrequenz?", erkl: "Nur beim Durchfahren passt die Anregung zur Eigenfrequenz. Danach liegt sie weit darüber und die Amplitude ist klein." } },
  { s: "Ein Hochhaus soll bei Erdbeben nicht stark schwanken.", f: [0.2, 0.25, 0.5], takt: "zeit", mittel: "Ein gedämpftes Pendel einbauen.", falsch: [["Das Gebäude so schwer wie möglich bauen.", "Mehr Masse allein dämpft keine Schwingung."], ["Das Pendel ohne Dämpfung aufhängen.", "Ein ungedämpftes Pendel speichert die Energie nur und gibt sie zurück."]], grund: "Das Pendel schwingt gegenläufig und gibt die Energie an die Dämpfer ab.",
    folge: { q: "Wie muss das eingebaute Pendel abgestimmt sein?", r: "Seine Eigenfrequenz ist etwa so groß wie die des Hochhauses.",
      w: [["Seine Eigenfrequenz ist viel größer als die des Hochhauses.", "Das Pendel soll kräftig mitschwingen. Wann tut es das?"], ["Seine Eigenfrequenz ist viel kleiner als die des Hochhauses.", "Das Pendel soll kräftig mitschwingen. Wann tut es das?"], ["Die Eigenfrequenz ist gleichgültig, es zählt nur die Masse.", "Ein Pendel nimmt nur dann viel Energie auf, wenn sein Takt passt."]],
      hint: "Das Pendel soll dem Gebäude möglichst viel Energie abnehmen.", erkl: "In Resonanz mit dem Gebäude nimmt das Pendel viel Energie auf, die der Dämpfer umwandelt." } },
  { s: "Ein Rückspiegel zittert bei einer bestimmten Drehzahl.", f: [30, 40], versteif: true, mittel: "Halterung versteifen.", falsch: [["Den Motor genau bei dieser Drehzahl halten.", "So wird die Resonanz gerade angeregt."], ["Den Spiegel schwerer machen und sonst nichts ändern.", "Mehr Masse senkt die Eigenfrequenz. Liegt sie dann sicher außerhalb?"]], grund: "Die Eigenfrequenz liegt danach außerhalb der Motorfrequenz." },
  { s: "Ein Abdeckblech dröhnt, wenn der Motor daneben mit seiner Betriebsdrehzahl läuft.", f: [25, 50], versteif: true, mittel: "Blech durch Streben versteifen.", falsch: [["Das Blech fest mit dem Motorgehäuse verschrauben.", "So werden die Stöße direkt übertragen. Was soll sich am Blech ändern?"], ["Den Motor dauerhaft bei dieser Drehzahl halten.", "So wird die Resonanz ständig angeregt."]], grund: "Die Eigenfrequenz des Blechs liegt danach über der Frequenz des Motors." },
  { s: "Eine Maschine bringt den Fußboden einer Werkstatt zum Schwingen.", f: [10, 12, 15], takt: "drehzahl", mittel: "Maschine auf Dämpfer stellen.", falsch: [["Die Maschine fest mit dem Boden verschweißen.", "So wird die Anregung direkt auf den Boden übertragen."], ["Die Maschine auf Eigenfrequenz des Bodens laufen lassen.", "Genau das erzeugt Resonanz."]], grund: "Die Dämpfer übertragen weniger Energie auf den Boden.",
    folge: { q: "Wie sollte die Eigenfrequenz der Maschine auf ihren weichen Dämpfern liegen?", r: "Weit unter der Frequenz, mit der die Maschine läuft.",
      w: [["Genau bei der Frequenz, mit der die Maschine läuft.", "Dann wäre die Lagerung in Resonanz. Was folgt für die Amplitude?"], ["Knapp unter der Frequenz, mit der die Maschine läuft.", "In der Nähe der Eigenfrequenz ist die Amplitude noch groß."], ["Sie spielt keine Rolle, solange die Dämpfer weich sind.", "Die Resonanzkurve zeigt, dass es auf die Lage der Eigenfrequenz ankommt."]],
      hint: "Wann wird eine Anregung nur schwach weitergegeben?", erkl: "Liegt die Eigenfrequenz der Lagerung weit unter der Anregung, gelangt nur wenig auf den Boden." } },
  { s: "Ein Stromkabel schwingt stark im Wind.", f: [2, 4, 5], takt: "zeit", mittel: "Dämpfer anbringen.", falsch: [["Das Kabel lockerer spannen und nichts weiter tun.", "Das verschiebt die Frequenz nur. Was nimmt die Energie auf?"], ["Das Kabel dünner machen.", "Ein dünnes Kabel wird leichter in Schwingung versetzt."]], grund: "Die Dämpfer nehmen Schwingungsenergie auf und senken die Spitze.",
    folge: { q: "Was geschieht im Dämpfer mit der Schwingungsenergie?", r: "Sie wird in innere Energie umgewandelt.",
      w: [["Sie wird vernichtet.", "Energie wird nicht vernichtet. In welche Form wird sie umgewandelt?"], ["Sie wird gespeichert und später an das Kabel zurückgegeben.", "Dann würde das Kabel weiter schwingen. In welche Form geht die Energie über?"], ["Sie wird in Strom im Kabel umgewandelt.", "Der Dämpfer ist ein mechanisches Bauteil. Was wird dabei warm?"]],
      hint: "Denk an Reibung.", erkl: "Durch Reibung im Dämpfer wird die Schwingungsenergie zu innerer Energie." } },
  { s: "Ein Schornstein schwingt bei Wind.", f: [0.5, 0.8, 1], takt: "zeit", mittel: "Gedämpftes Gewicht anbringen.", falsch: [["Den Schornstein so hoch wie möglich bauen.", "Ein höherer Schornstein hat eine niedrigere Eigenfrequenz und wird leichter angeregt."], ["Ein starres Gewicht ohne Dämpfer anbringen.", "Ohne Dämpfung wird die Energie nicht entzogen."]], grund: "Das gedämpfte Gewicht entzieht der Schwingung Energie.",
    folge: { q: "Wie ändert sich die Resonanzkurve durch den Dämpfer?", r: "Die Spitze wird niedriger und breiter.",
      w: [["Die Spitze wird höher und schmaler.", "So sieht die Kurve bei schwächerer Dämpfung aus."], ["Die Kurve verschwindet ganz.", "Auch ein gedämpftes System schwingt noch mit."], ["Die Spitze wandert weit zu höheren Frequenzen, ohne niedriger zu werden.", "Was macht Dämpfung vor allem mit der Höhe der Spitze?"]],
      hint: "Vergleiche die Resonanzkurven bei schwacher und starker Dämpfung.", erkl: "Stärkere Dämpfung macht die Spitze niedriger und breiter." } },
];

const anwL3: Gen = (rng) => {
  const m = pick(rng, MASSNAHMEN);
  const f0 = pick(rng, m.f);
  const erst = frage(rng, "Welche Maßnahme ist sinnvoll?", m.mittel, m.falsch.map(([text, grund]) => ({ text, grund })),
    "Die Anregung soll nicht zur Eigenfrequenz passen, oder die Energie muss abgeführt werden.", `${m.mittel} ${m.grund}`);
  let weiter: Step[];
  if (m.versteif) {
    const k = pick(rng, [2, 4, 1.5, 2.25, 3]);
    const neu = rund(f0 * Math.sqrt(k), 3);
    weiter = [
      step(`Zum Vergleich: Eine Versteifung vergrößert die wirksame Federkonstante auf das ${de(k)}-Fache, die Masse bleibt gleich. Wie groß wäre dann die Eigenfrequenz?`, [groesse(neu, "Hz", "$f_{\\mathrm{neu}} =$", ["Hz", "kHz", "s", "N/m"], [
        { value: f0 * k, message: "Die Federkonstante steht unter der Wurzel." },
        { value: f0 / Math.sqrt(k), message: "Eine steifere Feder schwingt schneller. Welcher Bruch steht in $f = \\frac{1}{2\\pi} \\cdot \\sqrt{\\frac{D}{m}}$?" },
      ])], "Schreib $f = \\frac{1}{2\\pi} \\cdot \\sqrt{\\frac{D}{m}}$ auf und überlege, wie $f$ mit $D$ wächst.",
        `$f_{\\mathrm{neu}} = f_0 \\cdot \\sqrt{${tz(k)}}$, also ${sg(neu, "Hz", "f", 3)}.`),
      ausVorrat(rng, HOEHER_HILFT),
    ];
  } else {
    const takt = m.takt === "drehzahl"
      ? step("Bei welcher Drehzahl ist die Anregung genau in Resonanz? Ein Anstoß kommt je Umdrehung.", [{ t: "text", parts: ["Umdrehungen je Minute: ", zahlGap(rund(f0 * 60, 4), { fehler: [
        { wert: f0, frage: "Das sind die Umdrehungen in einer Sekunde. Wie viele sind es in einer Minute?" },
        { wert: rund(60 / f0, 3), frage: "Hertz bedeutet Anzahl je Sekunde. Teilst oder multiplizierst du mit 60?" },
      ] })] }], "Hertz bedeutet Anzahl je Sekunde.", `${de(f0)} Umdrehungen je Sekunde sind ${de(f0 * 60)} Umdrehungen je Minute.`)
      : step("Welche Zeit liegt zwischen zwei Anstößen, wenn die Anregung genau in Resonanz ist?", [groesse(1 / f0, "s", "$T =$", ["s", "ms", "Hz", "min"], [
        { value: f0, message: "Die Periodendauer ist der Kehrwert der Frequenz." },
      ])], "Wie hängen Frequenz und Periodendauer zusammen?", `$T = \\frac{1}{f_0} = \\frac{1}{${tz(f0)}\\,\\mathsf{Hz}}$, also ${sg(rund(1 / f0, 3), "s", "T", 3)}.`);
    weiter = [takt, ausVorrat(rng, [m.folge!])];
  }
  return {
    intro: intro(`${m.s} Die Eigenfrequenz beträgt ${sg(f0, "Hz", "f_0")}.`),
    context: m.s,
    steps: [erst, ...weiter],
  };
};

// ===========================================================================
// 4.6 Elektromagnetischer Schwingkreis

const linie = (from: [number, number], to: [number, number]): SketchItem => ({ k: "line", from, to });
/** Schaltung: Netzgerät links, Kondensator in der Mitte, Spule rechts, Umschalter oben; nummern = Zahl je Bauteil (Netzgerät, Schalter, C, L) */
function schaltbild(nummern: readonly number[]): Content {
  const items: SketchItem[] = [
    linie([1, 5], [3.6, 5]), linie([6.4, 5], [9, 5]), linie([1, 1], [9, 1]),
    linie([1, 5], [1, 3.2]), linie([0.4, 3.2], [1.6, 3.2]), { k: "line", from: [0.7, 2.7], to: [1.3, 2.7], thick: true }, linie([1, 2.7], [1, 1]),
    { k: "mark", at: [3.6, 5] }, { k: "mark", at: [6.4, 5] }, { k: "mark", at: [5, 4.2] },
    linie([5, 4.2], [3.6, 5]),
    linie([5, 4.2], [5, 3.2]), { k: "line", from: [4.2, 3.2], to: [5.8, 3.2], thick: true }, { k: "line", from: [4.2, 2.6], to: [5.8, 2.6], thick: true }, linie([5, 2.6], [5, 1]),
    linie([9, 5], [9, 4]),
    ...[0, 1, 2, 3].map((i) => ({ k: "arc", center: [9, 3.75 - i * 0.5], r: 0.25, from: -90, to: 90, thick: true }) as SketchItem),
    linie([9, 2], [9, 1]),
    { k: "text", at: [2, 3], text: String(nummern[0]), bold: true },
    { k: "text", at: [4, 5.6], text: String(nummern[1]), bold: true },
    { k: "text", at: [6.4, 2.9], text: String(nummern[2]), bold: true },
    { k: "text", at: [8, 3], text: String(nummern[3]), bold: true },
  ];
  return { t: "sketch", width: 10, height: 6.2, items, alt: "Schaltbild eines Schwingkreises mit nummerierten Bauteilen" };
}

const aufbauL1: Gen = (rng) => {
  const nummern = shuffled(rng, [1, 2, 3, 4]);
  const namen = ["Netzgerät", "Umschalter", "Kondensator", "Spule"];
  const geordnet = nummern.map((n, i) => ({ n, name: namen[i]! })).sort((a, b) => a.n - b.n);
  const rolle = pickN(rng, [
    { q: "Welches Bauteil speichert Energie im elektrischen Feld?", r: "Kondensator", h: "Zwischen welchen Teilen entsteht ein elektrisches Feld?" },
    { q: "Welches Bauteil speichert Energie im Magnetfeld?", r: "Spule", h: "Welches Bauteil erzeugt bei Stromfluss ein Magnetfeld?" },
    { q: "Welches Bauteil lädt am Anfang den Kondensator auf?", r: "Netzgerät", h: "Woher kommt die Energie am Anfang?" },
    { q: "Welches Bauteil trennt die Quelle ab und verbindet den Kondensator mit der Spule?", r: "Umschalter", h: "Was legst du um, damit die Schwingung beginnt?" },
  ], 2);
  return {
    intro: [...intro("Die Schaltung zeigt einen Schwingkreis mit Quelle zum Laden."), schaltbild(nummern)],
    steps: [
      step("Ordne jeder Nummer das Bauteil zu.", [paare(rng, geordnet.map((g) => ({ links: `Bauteil ${g.n}`, rechts: g.name, grund: "Vergleiche die Zeichen: Zwei Platten, eine gewundene Leitung, ein Hebel, eine Quelle." })))],
        "Zwei gleich lange Platten sind ein Kondensator, die Windungen sind eine Spule.",
        geordnet.map((g) => `Bauteil ${g.n}: ${g.name}.`).join(" ")),
      ...rolle.map((r) => frage(rng, r.q, r.r, namen.filter((n) => n !== r.r).map((n) => ({ text: n, grund: `${n === "Netzgerät" ? "Das Netzgerät liefert Energie, es speichert sie nicht im Kreis." : n === "Spule" ? "Die Spule hat ein Magnetfeld, wenn Strom fließt." : n === "Kondensator" ? "Der Kondensator speichert Ladung auf zwei Platten." : "Der Umschalter speichert nichts, er verbindet Leitungen."}` })), r.h, BAUTEIL_WEG[r.r]!)),
    ],
  };
};

const BAUTEIL_WEG: Record<string, string> = {
  Kondensator: "Kondensator: Zwischen seinen geladenen Platten besteht ein elektrisches Feld.",
  Spule: "Spule: Fließt Strom durch ihre Windungen, entsteht ein Magnetfeld.",
  "Netzgerät": "Netzgerät: Es liefert die Energie, mit der der Kondensator geladen wird.",
  Umschalter: "Umschalter: Er trennt das Netzgerät ab und verbindet den Kondensator mit der Spule.",
};

const ZUSTAENDE = [
  "Der Kondensator ist voll geladen, die obere Platte ist positiv. Es fließt kein Strom.",
  "Der Kondensator ist leer. Der Strom im Uhrzeigersinn ist am größten.",
  "Der Kondensator ist voll geladen, die untere Platte ist positiv. Es fließt kein Strom.",
  "Der Kondensator ist leer. Der Strom gegen den Uhrzeigersinn ist am größten.",
];
const START_TEXT = [
  "ist der Kondensator voll geladen und oben positiv",
  "ist der Kondensator leer und der Strom im Uhrzeigersinn am größten",
  "ist der Kondensator voll geladen und unten positiv",
  "ist der Kondensator leer und der Strom gegen den Uhrzeigersinn am größten",
];

const aufbauL2: Gen = (rng) => {
  const T = pick(rng, [2, 4, 8]);
  const start = between(rng, 0, 3);
  const folge = [0, 1, 2, 3].map((i) => ZUSTAENDE[(start + i) % 4]!);
  let sort = ordne(rng, folge, []);
  for (let i = 0; i < 20 && sort.answer.every((a, k) => a === k); i++) sort = ordne(rng, folge, []);
  const geladenBeiNull = start % 2 === 0;
  const w = (2 * Math.PI) / T;
  const cosq = `10*cos(${f6(w)}*x)^2`, sinq = `10*sin(${f6(w)}*x)^2`;
  const elektrisch = geladenBeiNull ? cosq : sinq;
  const magnetisch = geladenBeiNull ? sinq : cosq;
  const elZuerst = rng() < 0.5;
  const namen = elZuerst ? [elektrisch, magnetisch] : [magnetisch, elektrisch];
  const nrEl = elZuerst ? "1" : "2";
  const bild = kurven({ x: ["t", "ms"], y: ["E", "µJ"], xMax: T, xStep: T / 8, xEvery: T / 4, yMax: 12, yStep: 2 }, [{ fn: namen[0]!, label: "1", color: "coral" }, { fn: namen[1]!, label: "2", color: "blue" }]);
  const erst = geladenBeiNull ? T / 4 : T / 2;
  return {
    intro: intro(`Ein Schwingkreis ohne Widerstand schwingt. Ist die obere Platte positiv, fließt beim Entladen der Strom im Uhrzeigersinn. Zur Zeit $t = 0$ ${START_TEXT[start]}, eine Periode der Ladung dauert ${sg(T, "ms", "T")}.`),
    steps: [
      step("Ordne die Zustände in der Reihenfolge einer Schwingung. Beginne mit dem Zustand zur Zeit $t = 0$.", [{ ...sort, direction: "in zeitlicher Reihenfolge" }],
        "Der volle Kondensator entlädt sich. Die Spule hält den Strom in Gang und lädt ihn umgekehrt.",
        folge.join("\n")),
      step("Die Kurven zeigen die Energie im Kondensator und in der Spule. Welche Kurve ist die elektrische Energie?", [bild, wahl(rng, `Kurve ${nrEl}`, [{ text: `Kurve ${nrEl === "1" ? "2" : "1"}`, grund: "Wie viel Energie hat der Kondensator zur Zeit 0, wenn du den Anfangszustand liest?" }, { text: "Das lässt sich nicht entscheiden.", grund: "Vergleiche die Werte beider Kurven zur Zeit 0 mit dem Anfangszustand." }])],
        "Lies den Anfangszustand im Text und schau, welche Kurve zur Zeit 0 dazu passt.",
        `Kurve ${nrEl} passt: Zur Zeit 0 ist der Kondensator ${geladenBeiNull ? "voll, also ist seine Energie am größten" : "leer, also ist seine Energie 0"}.`),
      step("Wann nach $t = 0$ ist die gesamte Energie zum ersten Mal im Magnetfeld der Spule?", [{ t: "text", parts: ["$t =$ ", zahlGap(glatt(erst), { tolerance: T / 32, unit: "ms", decimal: true })] }],
        "Gesucht ist der erste Zeitpunkt nach 0, an dem die elektrische Energie 0 ist.",
        `Die Energie im Magnetfeld ist zuerst bei ${de(erst)} ms am größten. Dort ist die elektrische Energie null.`),
    ],
  };
};

const ANALOG: [string, string, string][] = [
  ["Auslenkung $s$", "Ladung $Q$ des Kondensators", "Was wird beim Kondensator ausgelenkt, wenn er lädt?"],
  ["Geschwindigkeit $v$", "Stromstärke $I$", "Die Geschwindigkeit ist die Änderungsrate des Ortes. Welche Änderungsrate hat die Ladung?"],
  ["Masse $m$", "Induktivität $L$", "Welches Bauteil widersetzt sich einer Änderung des Stroms, so wie die Masse einer Änderung der Geschwindigkeit?"],
  ["Federkonstante $D$", "Kehrwert $\\frac{1}{C}$ der Kapazität", "Eine steife Feder lässt sich schwer auslenken. Wann lässt sich ein Kondensator schwer laden?"],
  ["Spannenergie der Feder", "Energie im elektrischen Feld des Kondensators", "Welche Energie hat die Auslenkung beim Schwingkreis?"],
  ["Bewegungsenergie des Körpers", "Energie im Magnetfeld der Spule", "Welche Energie hängt an der Bewegung der Ladung?"],
];

const aufbauL3: Gen = (rng) => {
  const paarung = pickN(rng, ANALOG, 4);
  const U = pick(rng, [5, 6, 10, 12, 20]);
  const C = pick(rng, [1, 2, 4, 5, 10]);
  const L = pick(rng, [10, 20, 40, 50, 100]);
  const W = rund(0.5 * C * 1e-6 * U * U * 1e6, 4);
  const Imax = rund(U * Math.sqrt((C * 1e-6) / (L * 1e-3)) * 1000, 3);
  return {
    intro: intro(`Ein Schwingkreis aus ${sg(C, "µF", "C")} und ${sg(L, "mH", "L")} verhält sich wie ein Federpendel. Am Anfang liegt am Kondensator ${sg(U, "V", "U")}.`),
    steps: [
      step("Ordne jeder Größe des Federpendels die entsprechende Größe im Schwingkreis zu.", [paare(rng, paarung.map(([l, r, g]) => ({ links: l, rechts: r, grund: g })))],
        "Frage jeweils: Was schwingt, was ist träge, und was stellt zurück?",
        paarung.map(([l, r]) => `${l} entspricht ${r}.`).join(" ")
          + " Als Formeln: $\\frac{1}{2} \\cdot D \\cdot s^{2}$ entspricht $\\frac{1}{2} \\cdot \\frac{Q^{2}}{C}$, und $\\frac{1}{2} \\cdot m \\cdot v^{2}$ entspricht $\\frac{1}{2} \\cdot L \\cdot I^{2}$."),
      step("Wie viel Energie steckt am Anfang im Kondensator?", [groesse(W, "µJ", "$E =$", ["µJ", "mJ", "J", "µC"], [
        { value: C * U * U, message: "Der Faktor ein halb fehlt." },
        { value: 0.5 * C * U, message: "Die Spannung steht im Quadrat." },
      ], 0.01)], "Die elektrische Energie hängt von Kapazität und Spannung ab.", `$E = \\frac{1}{2} \\cdot C \\cdot U^{2}$, also ${sg(W, "µJ", "E", 4)}.`),
      step("Wie groß ist der größte Strom im Schwingkreis? Widerstände werden vernachlässigt.", [groesse(Imax, "mA", "$I_{\\max} =$", ["mA", "A", "µA", "V"], [
        { value: U * Math.sqrt((L * 1e-3) / (C * 1e-6)) * 1000, message: "Unter der Wurzel steht $C$ oben und $L$ unten." },
        { value: (U * C) / L, message: "Setze die Energien gleich. Dann erscheint eine Wurzel." },
      ])], "Die ganze Energie wechselt vom Kondensator in die Spule.", `$\\frac{1}{2} C U^{2} = \\frac{1}{2} L I_{\\max}^{2}$, also $I_{\\max} = U \\cdot \\sqrt{\\frac{C}{L}}$ und ${sg(Imax, "mA", "I_{\\max}", 3)}.`),
    ],
  };
};

const thomsonT = (LmH: number, CuF: number) => 2 * Math.PI * Math.sqrt(LmH * 1e-3 * CuF * 1e-6);
/** Geräte mit Schwingkreisen im Tonfrequenzbereich, je Gerät eigene Werte (L in mH, C in µF) */
const ANWENDUNG_LC = [
  { wo: "in einem Lernversuch", L: [100, 200, 500, 1000], C: [1, 2.2, 4.7, 10] },
  { wo: "in der Frequenzweiche eines Lautsprechers", L: [0.5, 1, 2, 5], C: [2.2, 4.7, 10, 22] },
  { wo: "in einem Tongenerator", L: [10, 20, 40, 100], C: [0.1, 0.22, 0.47, 1] },
];

const thomsonL1: Gen = (rng) => {
  const wo = pick(rng, ANWENDUNG_LC);
  const L = pick(rng, wo.L);
  const C = pick(rng, wo.C);
  const T = thomsonT(L, C);
  const Tms = rund(T * 1000, 3);
  const f = rund(1 / T, 3);
  return {
    intro: intro(`Ein Schwingkreis ${wo.wo} hat eine Spule mit ${sg(L, "mH", "L")} und einen Kondensator mit ${sg(C, "µF", "C")}. Es gilt $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$.`),
    context: wo.wo,
    steps: [
      step("Berechne die Periodendauer der freien Schwingung.", [groesse(Tms, "ms", "$T =$", ["ms", "s", "µs", "Hz"], [
        { value: Tms / (2 * Math.PI), message: "Der Faktor $2\\pi$ fehlt." },
        { value: 2 * Math.PI * L * C * 1e-9 * 1000, message: "Die Wurzel fehlt noch." },
        { value: Tms * 1000, message: "Rechne $L$ in Henry und $C$ in Farad um." },
      ])], "Rechne zuerst $L$ in Henry und $C$ in Farad um. Ziehe dann die Wurzel.",
        `$T = 2\\pi \\cdot \\sqrt{${tz(L)} \\cdot 10^{-3}\\,\\mathsf{H} \\cdot ${tz(C)} \\cdot 10^{-6}\\,\\mathsf{F}}$, also ${sg(Tms, "ms", "T", 3)}.`),
      step("Wie groß ist die Eigenfrequenz?", [groesse(f, "Hz", "$f =$", ["Hz", "kHz", "ms", "s"], [{ value: Tms, message: "Die Frequenz ist der Kehrwert der Periodendauer." }, { value: f / (2 * Math.PI), message: "Du brauchst nur den Kehrwert von $T$." }])],
        "Wie hängen Frequenz und Periodendauer zusammen? Achte auf die Einheit.", `$f = \\frac{1}{T}$, also ${sg(f, "Hz", "f", 3)}.`),
    ],
  };
};

const thomsonL2: Gen = (rng) => {
  const gesuchtC = rng() < 0.5;
  const fkHz = pick(rng, [1, 2, 5, 10, 20, 50]);
  const L = pick(rng, [1, 2, 5, 10, 20]);
  const C = pick(rng, [10, 22, 47, 100, 220]);
  const f = fkHz * 1000;
  const Cg = 1 / (4 * Math.PI ** 2 * f * f * L * 1e-3) * 1e9;
  const Lg = 1 / (4 * Math.PI ** 2 * f * f * C * 1e-9) * 1e3;
  const rel = gesuchtC
    ? { r: "$C = \\frac{1}{4\\pi^{2} \\cdot f^{2} \\cdot L}$", w: ["$C = \\frac{4\\pi^{2} \\cdot f^{2}}{L}$", "$C = \\frac{1}{2\\pi \\cdot f \\cdot L}$", "$C = \\frac{1}{4\\pi^{2} \\cdot f^{2} \\cdot L^{2}}$"] }
    : { r: "$L = \\frac{1}{4\\pi^{2} \\cdot f^{2} \\cdot C}$", w: ["$L = \\frac{4\\pi^{2} \\cdot f^{2}}{C}$", "$L = \\frac{1}{2\\pi \\cdot f \\cdot C}$", "$L = \\frac{1}{4\\pi^{2} \\cdot f^{2} \\cdot C^{2}}$"] };
  const gruende = ["Löse $f = \\frac{1}{2\\pi \\cdot \\sqrt{L \\cdot C}}$ noch einmal auf: Was gehört in den Nenner?", "Beim Quadrieren wird auch $2\\pi$ und $f$ quadriert.", "Schau auf die Hochzahlen: Welche Größe steht in der Wurzel nur einfach?"];
  const wert = gesuchtC ? Cg : Lg;
  const einheit = gesuchtC ? "nF" : "mH";
  const eingabe = gesuchtC ? `eine Spule mit ${sg(L, "mH", "L")}` : `einen Kondensator mit ${sg(C, "nF", "C")}`;
  return {
    intro: intro(`Ein Schwingkreis soll mit ${sg(fkHz, "kHz", "f")} schwingen. Du hast ${eingabe} und suchst ${gesuchtC ? "die Kapazität" : "die Induktivität"}.`),
    steps: [
      frage(rng, `Welche Gleichung liefert ${gesuchtC ? "$C$" : "$L$"}?`, rel.r, rel.w.map((text, i) => ({ text, grund: gruende[i]! })),
        "Geh von $f = \\frac{1}{T}$ und $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ aus. Quadriere dann.", `Aus $\\frac{1}{f} = 2\\pi \\sqrt{L C}$ folgt ${rel.r}.`),
      step(`Berechne ${gesuchtC ? "$C$" : "$L$"}.`, [groesse(wert, einheit, `$${gesuchtC ? "C" : "L"} =$`, gesuchtC ? ["nF", "µF", "pF", "mH"] : ["mH", "H", "µH", "nF"], [
        { value: wert * 4 * Math.PI ** 2, message: "Der Faktor $4\\pi^{2}$ steht im Nenner." },
        { value: wert * 1e6, message: "Setze die Frequenz in Hertz ein, nicht in Kilohertz." },
      ])], "Setze die Frequenz in Hertz und die anderen Größen in Grundeinheiten ein.", `$${gesuchtC ? "C" : "L"} = \\frac{1}{4\\pi^{2} \\cdot (${tz(f)}\\,\\mathsf{Hz})^{2} \\cdot ${gesuchtC ? `${tz(L)} \\cdot 10^{-3}\\,\\mathsf{H}` : `${tz(C)} \\cdot 10^{-9}\\,\\mathsf{F}`}}$\n${sg(rund(wert, 4), einheit, gesuchtC ? "C" : "L", 4)}`),
    ],
  };
};

const faktorText = (k: number): string => {
  if (Math.abs(k - 1) < 1e-9) return "Sie bleibt gleich.";
  if (Math.abs(k - Math.SQRT2) < 1e-9) return "Sie wird $\\sqrt{2}$-mal so groß.";
  if (Math.abs(k - 1 / Math.SQRT2) < 1e-9) return "Sie wird durch $\\sqrt{2}$ geteilt.";
  if (k >= 1) return `Sie wird ${de(k, 3)}-mal so groß.`;
  return `Sie sinkt auf das ${de(k, 3)}-Fache.`;
};
const AENDERUNG: { t: string; cf: number; lf: number }[] = [
  { t: "Die Kapazität wird verdoppelt.", cf: 2, lf: 1 }, { t: "Die Kapazität wird vervierfacht.", cf: 4, lf: 1 },
  { t: "Die Induktivität wird verdoppelt.", cf: 1, lf: 2 }, { t: "Die Induktivität wird vervierfacht.", cf: 1, lf: 4 },
  { t: "Die Kapazität wird halbiert.", cf: 0.5, lf: 1 }, { t: "Die Induktivität wird halbiert.", cf: 1, lf: 0.5 },
  { t: "Kapazität und Induktivität werden beide verdoppelt.", cf: 2, lf: 2 }, { t: "Die Kapazität wird vervierfacht und die Induktivität halbiert.", cf: 4, lf: 0.5 },
  { t: "Die Kapazität wird neunfach so groß.", cf: 9, lf: 1 }, { t: "Die Kapazität wird verdoppelt und die Induktivität halbiert.", cf: 2, lf: 0.5 },
];

const thomsonL3: Gen = (rng) => {
  const a = pick(rng, AENDERUNG);
  const k = Math.sqrt(a.cf * a.lf);
  const f0 = pick(rng, [1, 2, 4, 5, 10, 12]);
  const neu = rund(f0 / k, 3);
  const produkt = a.cf * a.lf;
  const kandidaten = [produkt, 1 / k, 1 / produkt, 1].filter((x) => Math.abs(x - k) > 1e-9);
  const falsch: Falsch[] = [];
  const texte = new Set<string>([faktorText(k)]);
  for (const x of [...kandidaten, 2 * k, k / 2]) {
    const t = faktorText(x);
    if (texte.has(t) || falsch.length >= 3) continue;
    texte.add(t);
    falsch.push({ text: t, grund: Math.abs(x - produkt) < 1e-9 ? "Die Wurzel aus dem Produkt fehlt." : Math.abs(x - 1 / k) < 1e-9 ? "Das wäre der Faktor für die Frequenz. Gefragt ist die Periodendauer." : "Schreib $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ mit den neuen Werten auf." });
  }
  return {
    intro: intro(`Ein Schwingkreis hat die Eigenfrequenz ${sg(f0, "kHz", "f_0")}. ${a.t}`),
    context: a.t,
    steps: [
      step("Wie ändert sich die Periodendauer $T$?", [wahl(rng, faktorText(k), falsch)],
        "Setze die neuen Werte in $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ ein und vergleiche mit vorher.",
        `$T_{\\mathrm{neu}} = 2\\pi \\cdot \\sqrt{${[[a.lf, "L"], [a.cf, "C"]].map(([f, g]) => (f === 1 ? g : `${de(f as number).replace(",", "{,}")} \\cdot ${g}`)).join(" \\cdot ")}} = T \\cdot \\sqrt{${de(a.cf * a.lf).replace(",", "{,}")}}$`),
      step("Wie groß ist die neue Eigenfrequenz?", [groesse(neu, "kHz", "$f_{\\mathrm{neu}} =$", ["kHz", "Hz", "ms", "s"], [
        { value: f0 * k, message: "Die Frequenz ändert sich umgekehrt wie die Periodendauer." },
        { value: f0 / produkt, message: "Die Frequenz hängt von der Wurzel aus dem Produkt ab." },
        { value: f0, message: "Kapazität und Induktivität wirken auf die Frequenz. Was ändert sich?" },
      ], 0.02)], "Die Frequenz ist der Kehrwert der Periodendauer.", `$f_{\\mathrm{neu}} = \\frac{f_0}{\\sqrt{${de(produkt).replace(",", "{,}")}}}$, also ${sg(neu, "kHz", "f", 3)}.`),
    ],
  };
};

const messungL1: Gen = (rng) => {
  const zeit = pick(rng, [0.2e-3, 0.5e-3, 1e-3, 2e-3]);
  const spannung = pick(rng, [1, 2, 5]);
  const periode = pick(rng, [4, 5, 8]);
  const amplitude = pick(rng, [2, 2.5, 3]);
  const Tms = rund(periode * zeit * 1000, 3);
  const U = rund(amplitude * spannung, 3);
  const f = rund(1000 / Tms, 3);
  return {
    intro: intro("Am Oszilloskop siehst du die Spannung am Kondensator eines Schwingkreises."),
    steps: [
      step("Lies die Periodendauer und die Amplitude ab.", [
        { t: "skala", geraet: { art: "oszilloskop", zeit, spannung, zeitText: `${de(zeit * 1000)} ms`, spannungText: `${spannung} V`, kurve: { form: "sinus", amplitude, periode } } },
        groesse(Tms, "ms", "$T =$", ["ms", "s", "µs", "Hz"], [{ value: periode, message: "Zähle die Kästchen und multipliziere mit der Zeit je Kästchen." }, { value: Tms / 2, message: "Eine Periode reicht bis zum nächsten gleichen Zustand, nicht nur bis zur halben Welle." }], 0.06),
        groesse(U, "V", "$\\hat{U} =$", ["V", "mV", "kV", "A"], [{ value: 2 * U, message: "Die Amplitude ist der Ausschlag von der Mitte bis zum Gipfel, nicht von Tief bis Hoch." }, { value: amplitude, message: "Zähle die Kästchen und multipliziere mit der Spannung je Kästchen." }], 0.08),
      ], "Zähle die Kästchen zwischen zwei gleichen Stellen der Kurve und vom Mittelstrich bis zum Gipfel.", `Eine Periode sind ${de(periode)} Kästchen, also ${sg(Tms, "ms", "T", 3)}. Die Amplitude sind ${de(amplitude)} Kästchen, also ${sg(U, "V", "\\hat{U}", 3)}.`),
      step("Berechne die Frequenz der Schwingung.", [groesse(f, "Hz", "$f =$", ["Hz", "kHz", "ms", "V"], [{ value: Tms, message: "Die Frequenz ist der Kehrwert der Periodendauer." }, { value: 1 / Tms, message: "Rechne die Periodendauer zuerst in Sekunden um." }], 0.06)],
        "Wie viele Perioden passen in eine Sekunde?", `$f = \\frac{1}{T}$, also ${sg(f, "Hz", "f", 3)}.`),
    ],
  };
};

const messungL2: Gen = (rng) => {
  const L = pick(rng, [10, 20, 50, 100, 200]);
  const C0 = pick(rng, [100, 200, 250, 400]);
  const Cs = [C0, 4 * C0, 9 * C0, 16 * C0];
  /** gemessen wurde die Frequenz oder die Periodendauer */
  const art = pick(rng, ["f", "T"] as const);
  const istF = art === "f";
  const einheit = istF ? "Hz" : "ms";
  const wert = (C: number) => {
    const T = 2 * Math.PI * Math.sqrt(L * 1e-3 * C * 1e-9);
    return Number((istF ? 1 / T : 1000 * T).toPrecision(3));
  };
  const ys = Cs.map(wert);
  const Cneu = 25 * C0;
  const neu = wert(Cneu);
  const xMax = Math.ceil((Cs[3]! * 1.1) / 1000) * 1000;
  const yTop = Math.max(...ys) * 1.15;
  const yStep = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((s) => yTop / s <= 10)!;
  const bild = diagramm({ x: ["C", "nF"], y: [art, einheit], xMax, xStep: xMax / 10, xEvery: xMax / 5, yMax: Math.ceil(yTop / yStep) * yStep, yStep, yEvery: yStep }, { dots: Cs.map((C, i) => [C, ys[i]!] as [number, number]) });
  const modellWahl = istF
    ? wahl(rng, "$f$ ist proportional zu $\\frac{1}{\\sqrt{C}}$.", [
      { text: "$f$ ist proportional zu $\\frac{1}{C}$.", grund: "Dann würde $f$ bei vierfacher Kapazität auf ein Viertel sinken. Prüfe das in der Tabelle." },
      { text: "$f$ ist proportional zu $\\sqrt{C}$.", grund: "Dann müsste $f$ mit $C$ größer werden. Was passiert in der Tabelle?" },
      { text: "$f$ wird mit wachsendem $C$ gleichmäßig, also linear, kleiner.", grund: "Dann lägen die Punkte auf einer Geraden. Liegen sie das?" },
    ])
    : wahl(rng, "$T$ ist proportional zu $\\sqrt{C}$.", [
      { text: "$T$ ist proportional zu $C$.", grund: "Dann würde sich $T$ bei vierfacher Kapazität vervierfachen. Prüfe das in der Tabelle." },
      { text: "$T$ ist proportional zu $\\frac{1}{\\sqrt{C}}$.", grund: "Dann müsste $T$ mit $C$ kleiner werden. Was passiert in der Tabelle?" },
      { text: "$T$ wird mit wachsendem $C$ gleichmäßig, also linear, größer.", grund: "Dann lägen die Punkte auf einer Geraden. Liegen sie das?" },
    ]);
  const gleich: Vorrat = {
    q: "Welche Rechnung liefert für alle Messungen denselben Wert?", r: istF ? "$f \\cdot \\sqrt{C}$" : "$\\frac{T}{\\sqrt{C}}$",
    w: [
      [istF ? "$\\frac{f^{2}}{C}$" : "$\\frac{T}{C}$", "Rechne den Bruch für zwei Zeilen aus. Ist er gleich?"],
      [istF ? "$\\frac{f}{\\sqrt{C}}$" : "$T \\cdot \\sqrt{C}$", "Rechne das für zwei Zeilen aus. Ist der Wert gleich?"],
      [`$${art} + C$`, "Größen mit verschiedenen Einheiten darfst du nicht addieren."],
    ],
    hint: "Welche Verknüpfung passt zu deinem Modell?",
    erkl: istF ? "Aus $f \\sim \\frac{1}{\\sqrt{C}}$ folgt, dass $f \\cdot \\sqrt{C}$ konstant ist." : "Aus $T \\sim \\sqrt{C}$ folgt, dass $\\frac{T}{\\sqrt{C}}$ konstant ist.",
  };
  const aendern: Vorrat = {
    q: `Du willst ${istF ? "die Frequenz" : "die Periodendauer"} verdoppeln. Wie änderst du die Kapazität?`, r: istF ? "Auf ein Viertel verkleinern." : "Auf das Vierfache vergrößern.",
    w: [
      [istF ? "Auf die Hälfte verkleinern." : "Auf das Doppelte vergrößern.", "Unter der Wurzel steht $C$. Wie wirkt dieser Faktor durch die Wurzel?"],
      [istF ? "Auf das Vierfache vergrößern." : "Auf ein Viertel verkleinern.", `Wie ändert sich $${art}$ in der Tabelle, wenn $C$ größer wird?`],
      [istF ? "Auf das Doppelte vergrößern." : "Auf die Hälfte verkleinern.", "Prüfe Richtung und Faktor an zwei Zeilen der Tabelle."],
    ],
    hint: "Suche in der Tabelle zwei Zeilen, bei denen sich der Messwert um den Faktor 2 unterscheidet.",
    erkl: istF ? "Wegen $f \\sim \\frac{1}{\\sqrt{C}}$ gehört zum doppelten $f$ ein Viertel von $C$." : "Wegen $T \\sim \\sqrt{C}$ gehört zum doppelten $T$ das Vierfache von $C$.",
  };
  return {
    intro: intro(`Mit derselben Spule wurde die ${istF ? "Eigenfrequenz" : "Periodendauer"} eines Schwingkreises für verschiedene Kapazitäten gemessen.`),
    steps: [
      step("Welches Modell passt zu den Messwerten?", [tabelle(["$C$ in $\\mathsf{nF}$", `$${art}$ in $\\mathsf{${einheit}}$`], Cs.map((C, i) => [[de(C, 4)], [de(ys[i]!)]])), bild, modellWahl],
        "Vergleiche die Zeilen: Was passiert mit dem Messwert, wenn $C$ vervierfacht oder verneunfacht wird?",
        istF ? "Bei vierfacher Kapazität halbiert sich $f$, bei neunfacher drittelt es sich: $f \\sim \\frac{1}{\\sqrt{C}}$." : "Bei vierfacher Kapazität verdoppelt sich $T$, bei neunfacher verdreifacht es sich: $T \\sim \\sqrt{C}$."),
      step(`Sage ${istF ? "die Frequenz" : "die Periodendauer"} bei ${sg(Cneu, "nF", "C")} voraus.`, [groesse(neu, einheit, `$${art} =$`, istF ? ["Hz", "kHz", "ms", "nF"] : ["ms", "s", "Hz", "nF"], [
        { value: istF ? ys[0]! / 25 : ys[0]! * 25, message: "Der Messwert ändert sich nicht im selben Faktor wie $C$. Wie ist es bei vierfacher Kapazität?" },
        { value: istF ? ys[0]! * 5 : ys[0]! / 5, message: istF ? "Größere Kapazität bedeutet kleinere Frequenz." : "Größere Kapazität bedeutet größere Periodendauer." },
      ], 0.03)],
        "Vergleiche $C$ mit dem ersten Wert. Welcher Faktor steht dann vor der Wurzel?",
        `$C$ ist 25-mal so groß wie ${C0} nF, also ist $${art}$ etwa ${istF ? "ein Fünftel" : "das Fünffache"} von ${de(ys[0]!)} ${einheit}: ${sg(neu, einheit, art, 3)}.`),
      ausVorrat(rng, [pick(rng, [gleich, aendern])]),
    ],
  };
};

const messungL3: Gen = (rng) => {
  const f0 = pick(rng, [800, 1000, 1200, 1500, 2000, 2500]);
  const schritt = f0 >= 2000 ? 200 : 100;
  const peakU = pick(rng, [8, 10, 12]);
  const Q = 6;
  const kurve = (f: number) => peakU / Math.sqrt(1 + (Q * (f / f0 - f0 / f)) ** 2);
  /** Lage des Gipfels in der Messreihe */
  const p = between(rng, 2, 6);
  const fs = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => f0 + (i - p) * schritt);
  const Us = fs.map((f) => Math.round(kurve(f) * 2) / 2);
  /** der Gipfel gehört immer zu den selbst gesetzten Punkten */
  const setz = [p, ...pickN(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => i !== p), 2)].sort((a, b) => a - b);
  const C = pick(rng, [100, 220, 470, 1000]);
  const L = rund(1000 / (4 * Math.PI ** 2 * f0 ** 2 * C * 1e-9), 3);
  const gegeben = fs.map((f, i) => [f, Us[i]!] as [number, number]).filter((_, i) => !setz.includes(i));
  const xStep = schritt;
  const achsen: Achsen = { x: ["f", "Hz"], y: ["I", "mA"], xMax: fs[8]! + schritt, xStep, xEvery: 2 * xStep, yMax: peakU + 1, yStep: 0.5, yEvery: 2 };
  return {
    intro: intro(`Ein Schwingkreis mit ${sg(C, "nF", "C")} wird mit einem Generator angeregt. Gemessen wurde die Stromamplitude $I$ bei verschiedenen Frequenzen $f$.`),
    steps: [
      step("Trage die drei fehlenden Messpunkte P, Q und R ins Diagramm ein.", [
        tabelle(["Punkt", "$f$ in $\\mathsf{Hz}$", "$I$ in $\\mathsf{mA}$"], setz.map((i, k) => [["PQR"[k]!], [de(fs[i]!)], [de(Us[i]!)]]), true),
        diagramm(achsen, { xMin: fs[0]! - schritt, dots: gegeben, place: setz.map((i, k) => ({ gap: "gridpoint" as const, label: "PQR"[k]!, answer: [fs[i]!, Us[i]!] as [number, number], tolerance: 0.3 })) }),
      ], "Suche die Frequenz auf der waagerechten Achse und die Stromstärke auf der senkrechten.", setz.map((i, k) => `${"PQR"[k]} (${de(fs[i]!)} | ${de(Us[i]!)})`).join(", ")),
      step("Durch alle Messpunkte ist nun die Resonanzkurve gelegt. Bestimme die Resonanzfrequenz $f_0$.", [
        diagramm(achsen, { xMin: fs[0]! - schritt, graphs: [{ fn: `${peakU}/sqrt(1+(${Q}*(x/${f0}-${f0}/x))^2)` }], dots: fs.map((f, i) => [f, Us[i]!] as [number, number]) }),
        { t: "text", parts: ["$f_0 =$ ", zahlGap(f0, { tolerance: f0 * 0.02, unit: "Hz" })] }],
        "Die Resonanzfrequenz liegt dort, wo die Kurve am höchsten ist.", `Das Maximum liegt bei ${de(f0)} Hz.`),
      step("Berechne die Induktivität $L$ der Spule.", [groesse(L, "mH", "$L =$", ["mH", "H", "µH", "nF"], [
        { value: L * 4 * Math.PI ** 2, message: "Der Faktor $4\\pi^{2}$ steht im Nenner." },
        { value: L * 1000, message: "Setze $C$ in Farad ein." },
      ], 0.05)],
        "Löse $f_0 = \\frac{1}{2\\pi \\cdot \\sqrt{L \\cdot C}}$ nach $L$ auf.", `$L = \\frac{1}{4\\pi^{2} \\cdot f_0^{2} \\cdot C}$, also ${sg(L, "mH", "L", 3)}.`),
    ],
  };
};

/** Reihenschaltung aus Generator, Spule und Kondensator, Spannungsmesser am Kondensator; nummern = Zahl je Gerät in dieser Reihenfolge */
function versuchsbild(nummern: readonly number[]): Content {
  const items: SketchItem[] = [
    linie([1, 5], [1, 3.6]), { k: "circle", center: [1, 3], r: 0.6, label: "~" }, linie([1, 2.4], [1, 1]),
    linie([1, 5], [3, 5]),
    ...[0, 1, 2, 3].map((i) => ({ k: "arc", center: [3.25 + i * 0.5, 5], r: 0.25, from: 0, to: 180, thick: true }) as SketchItem),
    linie([5, 5], [6.6, 5]), linie([1, 1], [6.6, 1]),
    linie([6.6, 5], [6.6, 3.3]), { k: "line", from: [5.8, 3.3], to: [7.4, 3.3], thick: true }, { k: "line", from: [5.8, 2.7], to: [7.4, 2.7], thick: true }, linie([6.6, 2.7], [6.6, 1]),
    { k: "mark", at: [6.6, 5] }, { k: "mark", at: [6.6, 1] },
    linie([6.6, 5], [8.8, 5]), linie([8.8, 5], [8.8, 3.6]), { k: "circle", center: [8.8, 3], r: 0.6, label: "V" }, linie([8.8, 2.4], [8.8, 1]), linie([8.8, 1], [6.6, 1]),
    { k: "text", at: [2.2, 3], text: String(nummern[0]), bold: true },
    { k: "text", at: [4, 5.8], text: String(nummern[1]), bold: true },
    { k: "text", at: [5.3, 3], text: String(nummern[2]), bold: true },
    { k: "text", at: [9.9, 3], text: String(nummern[3]), bold: true },
  ];
  return { t: "sketch", width: 10.6, height: 6.2, items, alt: "Schaltbild des Resonanzversuchs mit vier nummerierten Geräten" };
}

const resoKreisL1: Gen = (rng) => {
  const nummern = shuffled(rng, [1, 2, 3, 4]);
  const aufgaben = [
    "regt den Kreis mit einstellbarer Frequenz an",
    "speichert Energie in ihrem Magnetfeld",
    "hat die Kapazität, die je Messreihe gewählt wird",
    "zeigt, wie stark der Kreis mitschwingt",
  ];
  const namen = ["Frequenzgenerator", "Spule", "Kondensator", "Spannungsmesser"];
  const geordnet = nummern.map((n, i) => ({ n, aufgabe: aufgaben[i]!, name: namen[i]! })).sort((a, b) => a.n - b.n);
  const ablauf = [
    "Kapazität am Kondensator einstellen.",
    "Frequenz des Generators langsam erhöhen.",
    "Spannung am Kondensator beobachten und das Maximum suchen.",
    "Die Frequenz beim Maximum als $f_0$ notieren.",
    "Die Kapazität ändern und neu messen.",
  ];
  let sort = ordne(rng, ablauf, []);
  for (let i = 0; i < 20 && sort.answer.every((a, k) => a === k); i++) sort = ordne(rng, ablauf, []);
  return {
    intro: [...intro("Mit dieser Schaltung wird die Resonanz eines Schwingkreises untersucht."), versuchsbild(nummern)],
    steps: [
      step("Welche Aufgabe hat das Gerät mit der jeweiligen Nummer im Versuch?", [paare(rng, geordnet.map((g) => ({ links: `Gerät ${g.n}`, rechts: g.aufgabe, grund: "Welches Zeichen steht bei dieser Nummer, und was tut dieses Gerät?" })))],
        "Bestimme zuerst jedes Zeichen: Kreis mit Welle, Windungen, zwei Platten, Kreis mit V.", geordnet.map((g) => `Gerät ${g.n} (${g.name}): ${g.aufgabe}.`).join(" ")),
      step("Bringe die Schritte des Resonanzversuchs in die richtige Reihenfolge.", [{ ...sort, direction: "in der Reihenfolge der Durchführung" }],
        "Erst einstellen, dann anregen und beobachten.", ablauf.join("\n")),
      ausVorrat(rng, [
        {
          q: "Vermute: Du erhöhst die Frequenz von weit unter $f_0$ bis weit darüber. Was zeigt der Spannungsmesser?", r: "Die Spannung steigt bis zu einem Höchstwert und sinkt dann wieder.",
          w: [
            ["Die Spannung steigt immer weiter, je höher die Frequenz ist.", "Wann nimmt ein schwingendes System besonders viel Energie auf?"],
            ["Die Spannung bleibt gleich, weil der Generator gleich bleibt.", "Der Kreis hat eine Eigenfrequenz. Spielt der Takt der Anregung eine Rolle?"],
            ["Die Spannung sinkt von Anfang an.", "Was geschieht, wenn die Anregung zur Eigenfrequenz passt?"],
          ],
          hint: "Denk an die Resonanzkurve eines Federpendels.", erkl: "Nahe $f_0$ ist die Spannung am größten, darüber und darunter ist sie kleiner.",
        },
        {
          q: "Vermute: Der Generator läuft weit über $f_0$. Was zeigt der Spannungsmesser?", r: "Nur eine kleine Spannung.",
          w: [
            ["Die größte Spannung der ganzen Messreihe.", "Wo liegt die Spitze der Resonanzkurve?"],
            ["Doppelt so viel wie bei $f_0$.", "Passt der Takt hier besser oder schlechter als bei $f_0$?"],
            ["Genau so viel wie bei $f_0$.", "Die Resonanzkurve ist nicht waagerecht."],
          ],
          hint: "Denk an die Resonanzkurve eines Federpendels.", erkl: "Weit über der Eigenfrequenz folgt der Kreis der Anregung nicht mehr.",
        },
        {
          q: "Vermute: Du vergrößerst die Kapazität und suchst neu. Wo liegt das Maximum?", r: "Bei einer kleineren Frequenz.",
          w: [
            ["Bei einer größeren Frequenz.", "In $T = 2\\pi \\cdot \\sqrt{L \\cdot C}$ wächst $T$ mit $C$. Was folgt für $f$?"],
            ["Bei derselben Frequenz.", "Steht $C$ in der Formel für die Eigenfrequenz?"],
            ["Es gibt dann kein Maximum mehr.", "Auch mit anderem $C$ hat der Kreis eine Eigenfrequenz."],
          ],
          hint: "Was bedeutet eine größere Kapazität für die Periodendauer?", erkl: "Größeres $C$ bedeutet längere Periodendauer und damit kleinere Eigenfrequenz.",
        },
        {
          q: "Warum wird die Spannung bei $f_0$ so groß?", r: "Die Anregung passt zum Takt des Kreises, er nimmt in jeder Periode Energie auf.",
          w: [
            ["Der Generator liefert bei $f_0$ eine größere Spannung.", "Die Einstellung des Generators bleibt gleich. Was passiert im Kreis?"],
            ["Der Kondensator hat bei $f_0$ eine größere Kapazität.", "Die Kapazität bleibt während der Messung fest."],
            ["Die Spule speichert bei $f_0$ keine Energie mehr.", "Die Energie pendelt weiter zwischen Spule und Kondensator. Woher kommt neue?"],
          ],
          hint: "Vergleiche mit dem Anschubsen einer Schaukel.", erkl: "Passt der Takt, wird bei jeder Periode Energie zugeführt, und die Amplitude wächst.",
        },
      ]),
    ],
  };
};

const resoKreisL2: Gen = (rng) => {
  const [f1, f2] = pick(rng, [[1000, 2000], [1500, 3000], [1000, 3000], [1000, 1500], [2000, 3000]] as const);
  const art = pick(rng, ["C", "R"] as const);
  const peak = pick(rng, [8, 10, 12]);
  const g1 = art === "R" ? f1 : f2;
  const g2 = f1;
  /** Güte der Reihenschaltung: Q = 2π·f0·L/R. Bei gleichem L und R ist sie proportional zu f0, bei anderem R umgekehrt zu R. */
  const Q1 = art === "R" ? 8 : 6, Q2 = art === "R" ? 3 : rund((6 * g2) / g1, 3);
  /** Stromamplitude: beginnt bei f = 0 bei null, Höhe bei f0 hängt nur von Spannung und Widerstand ab */
  const fn = (f: number, Q: number, h: number) => `${f6(h)}/sqrt(1+(${Q}*(x/${f}-${f}/(x+0.001)))^2)`;
  const h1 = peak, h2 = art === "R" ? rund((peak * Q2) / Q1, 2) : peak;
  /** Kurve 1/2 zufällig vertauschen */
  const tausch = rng() < 0.5;
  const kurveA = { f0: g1, Q: Q1, h: h1 }, kurveB = { f0: g2, Q: Q2, h: h2 };
  const [k1, k2] = tausch ? [kurveB, kurveA] : [kurveA, kurveB];
  const xMax = Math.ceil((Math.max(g1, g2) * 1.6) / 500) * 500;
  const bild = kurven({ x: ["f", "Hz"], y: ["I", "mA"], xMax, xStep: 500, xEvery: xMax > 3000 ? 1000 : 500, yMax: peak + 2, yStep: 1, yEvery: 2 },
     [{ fn: fn(k1.f0, k1.Q, k1.h), color: "coral" }, { fn: fn(k2.f0, k2.Q, k2.h), color: "blue" }]);
  Object.assign(bild, { points: [k1, k2].map((k, i) => ({ at: [k.f0, k.h] as [number, number], label: String(i + 1), place: (k.f0 <= Math.min(k1.f0, k2.f0) && i === 0) || k.f0 < Math.max(k1.f0, k2.f0) ? "nw" as const : "ne" as const })) });
  const nr = between(rng, 1, 2);
  const gefragt = nr === 1 ? k1 : k2;
  const frageNr = art === "R" ? (k1.Q < k2.Q ? "1" : "2") : (k1.f0 < k2.f0 ? "1" : "2");
  const andere = frageNr === "1" ? "2" : "1";
  return {
    intro: [...intro(`Zwei Resonanzkurven der Stromamplitude $I$ wurden mit derselben Spule aufgenommen. Die Messreihen unterscheiden sich nur ${art === "R" ? "im Widerstand $R$ des Kreises" : "in der Kapazität $C$"}.`), bild],
    steps: [
      step(`Lies die Resonanzfrequenz von Kurve ${nr} ab.`, [{ t: "text", parts: ["$f_0 =$ ", zahlGap(gefragt.f0, { tolerance: 50, unit: "Hz" })] }],
        "Die Resonanzfrequenz liegt unter dem höchsten Punkt der Kurve.", `Kurve ${nr} hat ihr Maximum bei ${de(gefragt.f0)} Hz.`),
      frage(rng, art === "R" ? "Welche Kurve gehört zum größeren Widerstand?" : "Welche Kurve gehört zur größeren Kapazität?", `Kurve ${frageNr}`,
        [
          { text: `Kurve ${andere}`, grund: art === "R" ? "Ein Widerstand dämpft. Wie sieht die Resonanzkurve bei starker Dämpfung aus?" : "Größere Kapazität verändert die Eigenfrequenz. In welche Richtung?" },
          { text: "Beide gehören zum selben Wert.", grund: "Die Kurven unterscheiden sich deutlich. Was wurde verändert?" },
        ],
        art === "R" ? "Stärkere Dämpfung macht die Spitze niedriger und breiter." : "Für die Eigenfrequenz gilt $f_0 = \\frac{1}{2\\pi \\sqrt{L \\cdot C}}$.",
        art === "R" ? `Kurve ${frageNr} ist niedriger und breiter, also stärker gedämpft.` : `Kurve ${frageNr} hat die kleinere Eigenfrequenz, also die größere Kapazität.`),
      art === "R"
        ? frage(rng, "Welche Aussage zu den Resonanzfrequenzen der beiden Kurven stimmt?", "Sie sind praktisch gleich, weil $L$ und $C$ gleich bleiben.",
          [
            { text: "Sie sind verschieden, weil $R$ die Schwingung stark beschleunigt.", grund: "Vergleiche die Lage der beiden Gipfel im Diagramm." },
            { text: "Sie sind verschieden, weil $R$ die Schwingung stark verlangsamt.", grund: "Vergleiche die Lage der beiden Gipfel im Diagramm." },
            { text: "Sie sind nicht vergleichbar, weil die Gipfel verschieden hoch sind.", grund: "Schau, bei welcher Frequenz jede Kurve am höchsten ist. Zählt dafür die Höhe?" },
          ], "Vergleiche die Lage der beiden Gipfel.", "Der Widerstand ändert die Höhe und Breite, die Lage der Spitze bleibt fast gleich.")
        : step(`Die Kapazität bei Kurve ${frageNr} ist wievielmal so groß wie bei Kurve ${andere}?`, [{ t: "text", parts: ["Faktor: ", zahlGap(glatt((g1 / g2) ** 2), { tolerance: rund((g1 / g2) ** 2 * 0.1, 2), decimal: true, fehler: [{ wert: glatt(g1 / g2), frage: "$C$ hängt von der Frequenz im Quadrat ab. Warum?" }, { wert: glatt((g2 / g1) ** 2), frage: "Welche Kurve hat die größere Kapazität? Teile deren Wert durch den anderen." }, { wert: glatt(g2 / g1), frage: "Teile die größere Kapazität durch die kleinere und denke an das Quadrat." }].filter((f) => Math.abs(f.wert - (g1 / g2) ** 2) > (g1 / g2) ** 2 * 0.15) })] }],
          "Aus $f_0 = \\frac{1}{2\\pi \\sqrt{L C}}$ folgt $C \\sim \\frac{1}{f_0^{2}}$.",
          `$\\frac{C_{\\mathrm{groß}}}{C_{\\mathrm{klein}}} = \\left(\\frac{${g1}}{${g2}}\\right)^{2} = ${de(glatt((g1 / g2) ** 2), 3).replace(",", "{,}")}$`),
    ],
  };
};

const resoKreisL3: Gen = (rng) => {
  const L = pick(rng, [10, 20, 40, 50, 100]);
  // größte Periodendauer mindestens 1 ms: Der Anfasser der Ursprungsgeraden (C gegen T²) liegt bei x = 1
  const xs = pick(rng, [[0.5, 0.6, 0.8, 0.9, 1, 1.2], [0.3, 0.45, 0.6, 0.75, 0.9, 1.05], [0.4, 0.5, 0.6, 0.7, 0.8, 1]]);
  /** C in nF = T² / (4π² · L), T in ms */
  const a = 1e3 / (4 * Math.PI ** 2 * (L * 1e-3));
  const deutung = pick(rng, [
    {
      frage: "Du trägst $C$ gegen $T^{2}$ auf. Was bedeutet die Steigung?",
      richtig: "Sie ist $\\frac{1}{4\\pi^{2} \\cdot L}$ und bleibt für die Spule gleich.",
      falsch: [
        { text: "Sie ist die Induktivität $L$ der Spule.", grund: "Löse $T = 2\\pi \\sqrt{L C}$ nach $C$ auf: $L$ steht im Nenner." },
        { text: "Sie ist die Resonanzfrequenz bei 1 nF.", grund: "Die Einheit ist eine Kapazität durch eine Zeit im Quadrat." },
        { text: "Sie ist der Widerstand des Kreises.", grund: "Der Widerstand kommt in der Thomson’schen Gleichung nicht vor." },
      ],
    },
    {
      frage: "Die Messreihe wird mit einer Spule größerer Induktivität wiederholt. Wie ändert sich die Gerade mit $C$ über $T^{2}$?",
      richtig: "Sie wird flacher, weil $L$ im Nenner der Steigung steht.",
      falsch: [
        { text: "Sie wird steiler, weil $L$ im Zähler der Steigung steht.", grund: "Löse $T = 2\\pi \\sqrt{L C}$ nach $C$ auf. Wo steht $L$?" },
        { text: "Sie bleibt gleich, weil nur die Kapazität verändert wird.", grund: "In der Steigung steht eine Eigenschaft der Spule." },
        { text: "Sie geht nicht mehr durch den Ursprung.", grund: "Welche Kapazität gehört zur Periodendauer null?" },
      ],
    },
    {
      frage: "Du willst an diesem Kreis die doppelte Periodendauer. Wie musst du $C$ nach dieser Messreihe ändern?",
      richtig: "Die Kapazität vervierfachen, weil $C$ proportional zu $T^{2}$ ist.",
      falsch: [
        { text: "Die Kapazität verdoppeln, weil $C$ proportional zu $T$ ist.", grund: "Vergleiche in der Tabelle zwei Zeilen mit $T$ und $2 \\cdot T$." },
        { text: "Die Kapazität halbieren, weil größere $C$ schneller schwingen.", grund: "Wird $T$ in der Tabelle mit $C$ größer oder kleiner?" },
        { text: "Die Kapazität vierteln, weil $C$ umgekehrt zu $T^{2}$ ist.", grund: "Wird $T$ in der Tabelle mit $C$ größer oder kleiner?" },
      ],
    },
  ]);
  const m = messreihe({
    aufgabe: `Beim Resonanzversuch wurde zu verschiedenen Kapazitäten $C$ die Periodendauer $T = \\frac{1}{f_0}$ der Resonanz bestimmt. Die Spule bleibt gleich. Trage $C$ gegen $T$ auf und bestimme die Induktivität $L$.`,
    stufe: 2, x: { symbol: "T", name: "Periodendauer", einheit: "ms" }, y: { symbol: "C", name: "Kapazität", einheit: "nF" },
    xs, modell: "quadratisch", params: [Number(a.toPrecision(5))], rauschen: 0.02,
    steigung: { einheit: "nF/ms²", units: ["nF/ms²", "nF/ms", "ms²/nF", "nF"] },
    ergebnis: {
      symbol: "L", name: "Induktivität der Spule", einheit: "mH", aus: (s) => 1000 / (4 * Math.PI ** 2 * s * 1e-3),
      formel: "$L = \\frac{1}{4\\pi^{2} \\cdot m}$ (mit $m$ in $\\mathsf{F/s^{2}}$, wobei $1\\,\\mathsf{nF/ms^{2}} = 10^{-3}\\,\\mathsf{F/s^{2}}$)",
      relTolerance: 0.12,
    },
    deutung,
  }, rng);
  const mF = rund(m.steigung * 1e-3, 4);
  const ergebnis = m.steps[m.steps.length - 1]!;
  return {
    intro: m.intro,
    steps: [kurzesModell(rng, m.steps[0]!, "T", "C"), ...m.steps.slice(1, -1), {
      ...ergebnis,
      explanation: `$m = ${tz(m.steigung, 4)}\\,\\mathsf{nF/ms^{2}} = ${tz(mF, 4)}\\,\\mathsf{F/s^{2}}$\n$L = \\frac{1}{4\\pi^{2} \\cdot ${tz(mF, 4)}\\,\\mathsf{F/s^{2}}}$\n${sg(m.ergebnis!, "mH", "L", 3)}`,
    }],
  };
};

export const schwingBBlocks: BlockDef[] = [
  block("schwing-daempfung", daempfungL1, daempfungL2, daempfungL3, { 2: "wtr", 3: "wtr" }),
  block("schwing-modellieren", modellL1, modellL2, modellL3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("schwing-faden", fadenL1, fadenL2, fadenL3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("schwing-faden-feder", fadenFederL1, fadenFederL2, fadenFederL3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("schwing-resonanz", resoL1, resoL2, resoL3),
  block("schwing-resonanz-anwendung", anwL1, anwL2, anwL3, { 3: "wtr" }),
  block("schwing-kreis-aufbau", aufbauL1, aufbauL2, aufbauL3, { 3: "wtr" }),
  block("schwing-kreis-thomson", thomsonL1, thomsonL2, thomsonL3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("schwing-kreis-messung", messungL1, messungL2, messungL3, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("schwing-kreis-resonanz", resoKreisL1, resoKreisL2, resoKreisL3, { 2: "wtr", 3: "wtr" }),
];
