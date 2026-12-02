// Jahrgang 12, Kapitel 3 „Induktion“ (Block-IDs ind-*; Katalog docs/physik/plan/KATALOG-JG12-13.md). Alle Blöcke haben drei Stufen.
// Die Stufen sind gestaffelt: Stufe 1 rechnet oder ordnet, Stufe 2 prüft einen Zusammenhang, Stufe 3 begründet oder wertet aus.
import type { BlockDef, Content, Rng } from "../types";
import { diagrammUmwandeln } from "../physik/diagrammUmwandeln";
import { messreihe } from "../physik/messreihe";
import { steigungFlaeche, type SteigungFlaecheSpec } from "../physik/steigungFlaeche";
import { skalaAblesen } from "../physik/skala";
import { intro, selectGap, step, tabelle, wahl, zahlGap, zuordnen } from "../physik/formatkit";
import {
  R, block, frageSchritt, fragen, gg, herleitungStufen, pick, pickN, rechnen, rund, sg, shuffled, umrechnenSchritt,
  type Frage, type Gen, type Rel,
} from "./jg12-kit";
import { MU0, KT_MU0 } from "./jg12-magfeld";

/**
 * Hält den Fingerabdruck (taskKey) fest, wenn sich nur der Wortlaut einer Option, Anweisung oder Zuordnung ändert:
 * je neuer Fassung steht die frühere (neu → alt). Unsichtbar für das Kind, zählt nur im Fingerabdruck.
 */
const ALT_TEXTE: Record<string, string> = {
  "Wirkt die Größe direkt auf den Fluss oder über den Kosinus des Winkels?": "Schau in der Formel $\\Phi = B \\cdot A \\cdot \\cos(\\varphi)$, wie die Größe eingeht. Der Kosinus wird für wachsende Winkel kleiner.",
  "$U(t) = -N \\cdot \\Phi_{0} \\cdot \\omega^{2} \\cdot \\sin(\\omega \\cdot t)$": "$U(t) = N \\cdot \\Phi_{0} \\cdot \\omega \\cdot \\sin(\\omega \\cdot t)$",
  "„$U(t) = -N \\cdot \\Phi_{0} \\cdot \\omega^{2} \\cdot \\sin(\\omega \\cdot t)$“ leitet falsch ab und quadriert $\\omega$: Die Ableitung von $\\sin(\\omega \\cdot t)$ ist $\\omega \\cdot \\cos(\\omega \\cdot t)$.": "„$U(t) = N \\cdot \\Phi_{0} \\cdot \\omega \\cdot \\sin(\\omega \\cdot t)$“ nimmt die falsche Ableitung: Die Ableitung von $\\sin(\\omega \\cdot t)$ ist $\\cos(\\omega \\cdot t)$, außerdem fehlt das Minuszeichen.",
  "Die Fläche ist die Windungszahl der Spule in diesem Versuch.": "Die Fläche ist die Windungszahl der Spule.",
  "„Die Fläche ist die Windungszahl der Spule in diesem Versuch“: Die Windungszahl ist eine Zahl ohne Einheit, die Fläche hat eine Fluss-Einheit.": "„Die Fläche ist die Windungszahl der Spule“: Die Windungszahl ist eine Zahl ohne Einheit, die Fläche hat eine Fluss-Einheit.",
  "Das Induktionsgesetz gilt bei dieser Messung nur ungefähr.": "Das Induktionsgesetz gilt nur ungefähr.",
  "„Das Induktionsgesetz gilt bei dieser Messung nur ungefähr“: Es gilt genau; die Annahme eines homogenen Feldes passt hier nicht.": "„Das Induktionsgesetz gilt nur ungefähr“: Es gilt genau; die Annahme eines homogenen Feldes passt hier nicht.",
  "Das Induktionsgesetz gilt dann bei dieser Messung nicht.": "Das Induktionsgesetz gilt dann nicht.",
  "„Das Induktionsgesetz gilt dann bei dieser Messung nicht“: Eine Abweichung von 5 % liegt im üblichen Messbereich.": "„Das Induktionsgesetz gilt dann nicht“: Eine Abweichung von 5 % liegt im üblichen Messbereich.",
  "Das Induktionsgesetz verlangt ein immer weiteres Ansteigen des Flusses.": "Das Induktionsgesetz verlangt weiteres Ansteigen.",
  "„Das Induktionsgesetz verlangt ein immer weiteres Ansteigen des Flusses“: Ohne Spannung bleibt der Fluss konstant.": "„Das Induktionsgesetz verlangt weiteres Ansteigen“: Ohne Spannung bleibt der Fluss konstant.",
  "Das Gesetz gilt nur für eine einzige Windung der Spule.": "Das Gesetz gilt nur für eine Windung.",
  "„Das Gesetz gilt nur für eine einzige Windung der Spule“: Es gilt für jede Windung, die Windungszahl muss aber mitgezählt werden.": "„Das Gesetz gilt nur für eine Windung“: Es gilt für jede Windung, die Windungszahl muss aber mitgezählt werden.",
  "Das Induktionsgesetz gilt bei dieser Messung nicht.": "Das Induktionsgesetz gilt nicht.",
  "„Das Induktionsgesetz gilt bei dieser Messung nicht“: Eine Phasenverschiebung ist eine Mess- oder Triggerfrage, kein Widerspruch.": "„Das Induktionsgesetz gilt nicht“: Eine Phasenverschiebung ist eine Mess- oder Triggerfrage, kein Widerspruch.",
  "Der Induktionsstrom fließt immer im Uhrzeigersinn, unabhängig von der Änderung.": "Der Induktionsstrom fließt immer im Uhrzeigersinn.",
  "Ein Draht wird in einem Magnetfeld bewegt. Wie wirkt der Induktionsstrom im Draht?": "Ein Draht wird in einem Magnetfeld bewegt. Der Induktionsstrom im Draht ...",
  "Er erfährt eine bremsende Kraft.": "erfährt eine bremsende Kraft.",
  "Er beschleunigt die Bewegung des Drahtes.": "beschleunigt die Bewegung.",
  "„Er beschleunigt die Bewegung“: Dann würde Energie ohne Aufwand entstehen.": "„beschleunigt die Bewegung“: Dann würde Energie ohne Aufwand entstehen.",
  "Er erfährt keine Kraft.": "erfährt keine Kraft.",
  "„Er erfährt keine Kraft“: Ein stromdurchflossener Leiter im Feld erfährt eine Kraft.": "„erfährt keine Kraft“: Ein stromdurchflossener Leiter im Feld erfährt eine Kraft.",
  "Er ändert die Bewegung nicht.": "ändert die Bewegung nicht.",
  "„Er ändert die Bewegung nicht“: Die Kraft bremst die Bewegung, sie bleibt nicht wirkungslos.": "„ändert die Bewegung nicht“: Die Kraft bremst die Bewegung, sie bleibt nicht wirkungslos.",
  "Der Strom flösse nur halb so stark wie ohne Induktion.": "Der Strom flösse nur halb so stark.",
  "Der Magnet wird durch die Spule beschleunigt.": "Der Magnet wird beschleunigt.",
  "Einen Südpol, der den Nordpol anzieht.": "Einen Südpol, der anzieht.",
  "Einen Nordpol, der den Magneten abstößt.": "Einen Nordpol, der abstößt.",
  "Einen Nordpol, der den Südpol abstößt.": "Einen Nordpol, der abstößt.",
  "Das Magnetfeld der Spule wird stärker.": "Das Magnetfeld wird stärker.",
  "Sie wird dauerhaft als Magnetfeldenergie gespeichert.": "Sie wird dauerhaft Magnetfeldenergie.",
  "Welche Aussage über den Induktionsstrom ist richtig?": "Welche Aussage ist richtig? Der Induktionsstrom ...",
  "Er arbeitet gegen die Ursache, deshalb bleibt Energie erhalten.": "arbeitet gegen die Ursache, deshalb bleibt Energie erhalten.",
  "Er arbeitet für die Ursache, deshalb entsteht dabei Energie aus dem Nichts.": "arbeitet für die Ursache, deshalb entsteht Energie.",
  "Er arbeitet unabhängig von der Ursache.": "arbeitet unabhängig von der Ursache.",
  "Er gibt es nur in Metallen.": "gibt es nur in Metallen.",
  "Anziehende Kräfte zwischen dem Magneten und der Schiene.": "Anziehende Kräfte zwischen Magnet und Schiene.",
  "Die Spule nimmt dauerhaft Strom auf und wirkt wie ein Widerstand.": "Die Spule nimmt dauerhaft Strom auf.",
  "So groß wie die Quellenspannung der angeschlossenen Quelle.": "So groß wie die Quellenspannung.",
  "Sie bleibt gleich der Quellenspannung der angeschlossenen Quelle.": "Sie bleibt gleich der Quellenspannung.",
  "Durch die Bewegung der Spule im Magnetfeld der Erde.": "Durch die Bewegung der Spule im Erdfeld.",
  "Die Quelle liefert beim Öffnen des Schalters mehr Spannung.": "Die Quelle liefert beim Öffnen mehr Spannung.",
  "Sie lädt die Spule wie einen Kondensator auf und speichert Ladung.": "Sie lädt die Spule wie einen Kondensator auf.",
  "Die Quelle liefert beim Abschalten des Stromkreises mehr Spannung.": "Die Quelle liefert beim Abschalten mehr Spannung.",
  "Beim Zünden einer Leuchtstofflampe entsteht beim Öffnen des Starters ein kurzer Hochspannungsimpuls. Wie nennt man das Prinzip?": "Zünden einer Leuchtstofflampe: Beim Öffnen des Starters entsteht ein kurzer Hochspannungsimpuls. Wie nennt man das Prinzip?",
  "Influenz zwischen den beiden Elektroden der Lampe.": "Influenz zwischen den Elektroden der Lampe.",
  "Sie verbessert den Kontakt des Relais beim Schalten.": "Sie verbessert den Kontakt des Relais.",
  "Weil die Spule die Energie aus dem Magnetfeld verstärkt.": "Weil die Spule Energie aus dem Feld verstärkt.",
  "Die Glasplatte ist kälter, weil sie die Wärme schlecht leitet.": "Die Glasplatte ist kälter, weil sie isoliert.",
  "Der Akku erzeugt selbst ein Magnetfeld im Gerät.": "Der Akku erzeugt selbst ein Magnetfeld.",
  "Der Magnet zieht die Schiene an und drückt sie anschließend weg.": "Der Magnet zieht die Schiene an und drückt sie weg.",
  "Gleichstrom ist zu schwach für einen Transformator.": "Gleichstrom ist zu schwach für Transformatoren.",
  "Das Gerät empfängt den Strom über die Luft wie Licht.": "Das Gerät empfängt Strom über die Luft wie Licht.",
  "Der Tontopf schirmt das Magnetfeld des Herds ab.": "Der Tontopf schirmt das Magnetfeld ab.",
  "Dynamo: Feldinduktion, Transformator: Bewegungsinduktion im Kern.": "Dynamo: Feldinduktion, Transformator: Bewegungsinduktion.",
};

const altInhalt = (content: Content[], alt: Record<string, string>): Content[] => content.map((c) => {
  const neu = (s: string) => alt[s] ?? s;
  if (c.t === "choice") {
    const options = c.options.map(neu);
    if (options.some((o, i) => o !== c.options[i])) return { ...c, keyAs: [{ ...c, options, keyAs: undefined } as Content] } as Content;
  } else if (c.t === "text") {
    let geaendert = false;
    const parts = c.parts.map((p) => {
      if (p && typeof p === "object" && "options" in p && Array.isArray((p as { options?: unknown }).options)) {
        const alt2 = (p as { options: string[] }).options.map(neu);
        if (alt2.some((o, i) => o !== (p as { options: string[] }).options[i])) { geaendert = true; return { ...p, options: alt2 }; }
      }
      return p;
    });
    if (geaendert) return { ...c, keyAs: [{ ...c, parts, keyAs: undefined } as Content] } as Content;
  } else if (c.t === "match") {
    const left = c.left.map(neu), right = c.right.map(neu);
    if (left.some((o, i) => o !== c.left[i]) || right.some((o, i) => o !== c.right[i])) return { ...c, keyAs: [{ ...c, left, right, keyAs: undefined } as Content] } as Content;
  } else if (c.t === "sort") {
    const items = c.items.map(neu);
    if (items.some((o, i) => o !== c.items[i])) return { ...c, keyAs: [{ ...c, items, keyAs: undefined } as Content] } as Content;
  }
  return c;
});

const altStufen = <T extends { instruction: string; content: Content[] }>(steps: T[], alt: Record<string, string>): T[] =>
  steps.map((s) => {
    const content = altInhalt(s.content, alt);
    const anweisung = alt[s.instruction];
    return { ...s, content, ...(anweisung !== undefined ? { keyInstruction: anweisung } : {}) } as T;
  });

/** Wickelt einen Erzeuger so, dass reine Wortlautänderungen den Fingerabdruck nicht verschieben. */
const mitAlt = (g: Gen, alt: Record<string, string> = ALT_TEXTE): Gen => (rng) => {
  const t = g(rng);
  return { ...t, steps: altStufen(t.steps, alt) };
};

const de = (n: number) => String(n).replace(".", ",");
const grad = (w: number) => `$${w}^{\\circ}$`;

/** Diagrammkarte für einen sinusförmigen Verlauf; Achsen mit Größe, ohne Einheit (schematisch). */
const sinKarte = (fn: string, yLabel: string): Content =>
  ({ t: "coord", xMin: 0, xMax: 7, yMin: -1.5, yMax: 1.5, xLabel: "$t$", yLabel, grid: false, yNumbers: false, xLabelEvery: 99, graphs: [{ fn, domain: [0, 6.283] as [number, number] }] }) as Content;
/** Diagrammkarte für den Stromverlauf; Achsen mit Größe, ohne Einheit (schematisch). */
const stromKarte = (fn: string, y: [number, number] = [-0.2, 1.3]): Content =>
  ({ t: "coord", xMin: 0, xMax: 4, yMin: y[0], yMax: y[1], xLabel: "$t$", yLabel: "$I$", grid: false, yNumbers: false, xLabelEvery: 99, graphs: [{ fn, domain: [0, 4] as [number, number] }] }) as Content;
/** Kleines U-t-Bild für Prüffragen. */
const uBild = (o: Record<string, unknown>): Content =>
  ({ t: "coord", xMin: 0, xMax: 9, yMin: -1, yMax: 4, xLabel: "$t$", yLabel: "$U$", grid: false, yNumbers: true, xLabelEvery: 99, ...o }) as Content;

// ===========================================================================
// 3.1 Elektrische Spannung durch Magnetfelder

// ---- ind-fluss
const flussSatz = (rng: Rng) => {
  const v = pick(rng, [
    { n: "die Flussdichte $B$", g: "größer", r: "größer", f: "kleiner" }, { n: "die Flussdichte $B$", g: "kleiner", r: "kleiner", f: "größer" },
    { n: "die Fläche $A$ der Schleife", g: "größer", r: "größer", f: "kleiner" }, { n: "die Fläche $A$ der Schleife", g: "kleiner", r: "kleiner", f: "größer" },
    { n: "der Winkel $\\varphi$ zwischen Flächennormale und Feldrichtung (zwischen 0° und 90°)", g: "größer", r: "kleiner", f: "größer" },
    { n: "der Winkel $\\varphi$ zwischen Flächennormale und Feldrichtung (zwischen 0° und 90°)", g: "kleiner", r: "größer", f: "kleiner" },
  ]);
  return { parts: [`Je ${v.g} ${v.n}, desto `, selectGap(rng, v.r, [v.f]), " ist der magnetische Fluss durch die Schleife."], erkl: `Aus $\\Phi = B \\cdot A \\cdot \\cos(\\varphi)$ folgt: Ist ${v.n} ${v.g}, ist $\\Phi$ ${v.r}.` };
};
const flussL1: Gen = (rng) => {
  const s = [flussSatz(rng), flussSatz(rng), flussSatz(rng)];
  return { context: "je-desto", intro: intro(pick(rng, ["Eine ebene Leiterschleife befindet sich in einem homogenen Magnetfeld.", "Eine Spule liegt im homogenen Feld eines Magneten.", "Eine Drahtschleife wird in ein homogenes Magnetfeld gehalten."]) + " Der magnetische Fluss ist $\\Phi = B \\cdot A \\cdot \\cos(\\varphi)$."),
    steps: s.map((x) => step("Ergänze den Satz.", [{ t: "text", parts: x.parts as never }], "Wirkt die Größe direkt auf den Fluss oder über den Kosinus des Winkels?", x.erkl)) };
};
const flussL2: Gen = (rng) => {
  const B = pick(rng, [20, 40, 50, 80, 100, 200, 500]), A = pick(rng, [20, 50, 100, 200, 400]), w = pick(rng, [0, 0, 60, 90]);
  const cos = w === 0 ? 1 : w === 60 ? 0.5 : 0;
  const cosSatz = w === 0 ? "$\\cos(0^{\\circ}) = 1$" : w === 60 ? "$\\cos(60^{\\circ}) = 0{,}5$" : "$\\cos(90^{\\circ}) = 0$";
  const Phi = rund(B * 1e-3 * A * 1e-4 * cos * 1e6, 4); // µWb
  return { context: "Φ berechnen", intro: intro(`Eine Leiterschleife mit der Fläche ${sg(A, "cm²", "A")} liegt in einem homogenen Magnetfeld mit ${sg(B, "mT", "B")}. Die Flächennormale bildet mit den Feldlinien den Winkel ${grad(w)}. Es gilt $\\Phi = B \\cdot A \\cdot \\cos(\\varphi)$ und hier ${cosSatz}.`),
    steps: [
      umrechnenSchritt([{ symbol: "B", wert: B, von: "mT", nach: "T" }, { symbol: "A", wert: A, von: "cm²", nach: "m²" }]),
      step("Berechne den magnetischen Fluss durch die Schleife.", [{ t: "groesse", draw: { gap: "groesse", answer: Phi, unit: "µWb", unitMode: "any", relTolerance: 0.02, label: "$\\Phi =$", units: ["µWb", "mWb", "Wb", "mT"] } }],
        w === 90 ? "Was bedeutet es für den Fluss, wenn die Feldlinien parallel zur Fläche verlaufen?" : "Multipliziere Flussdichte, Fläche und den Kosinus des Winkels.", `$B \\cdot A \\cdot \\cos(\\varphi)$ ergibt ${sg(Phi, "µWb", "Φ")}.${w === 90 ? " Die Feldlinien verlaufen parallel zur Fläche, kein Feld tritt hindurch." : ""}`),
    ] };
};
const flussL3: Gen = (rng) => {
  const B = pick(rng, [50, 80, 100, 200, 500]), A = pick(rng, [50, 100, 200, 400]), w2 = pick(rng, [60, 90]);
  const P1 = rund(B * 1e-3 * A * 1e-4 * 1e6, 4), P2 = rund(B * 1e-3 * A * 1e-4 * (w2 === 60 ? 0.5 : 0) * 1e6, 4);
  const d = rund(P2 - P1, 4);
  return { context: "Drehung der Schleife", intro: intro(`Eine Leiterschleife (${sg(A, "cm²", "A")}) liegt im homogenen Feld mit ${sg(B, "mT", "B")}. Anfangs steht ihre Fläche senkrecht zu den Feldlinien ($\\varphi = 0^{\\circ}$). Dann wird sie auf $\\varphi = ${w2}^{\\circ}$ gedreht.`),
    steps: [
      step("Berechne den Fluss am Anfang und am Ende der Drehung.", [
        { t: "groesse", draw: { gap: "groesse", answer: P1, unit: "µWb", unitMode: "any", relTolerance: 0.02, label: "$\\Phi_{1} =$", units: ["µWb", "mWb", "Wb", "mT"] } },
        { t: "groesse", draw: { gap: "groesse", answer: P2, unit: "µWb", unitMode: "any", relTolerance: 0.02, label: "$\\Phi_{2} =$", units: ["µWb", "mWb", "Wb", "mT"] } },
      ], "Setze jeweils den Winkel in $\\Phi = B \\cdot A \\cdot \\cos(\\varphi)$ ein. Überlege, welchen Wert der Kosinus bei 0°, 60° und 90° hat.", `${sg(P1, "µWb", "Φ_1")} und ${sg(P2, "µWb", "Φ_2")}.`),
      step("Wie groß ist die Flussänderung $\\Delta\\Phi = \\Phi_{2} - \\Phi_{1}$? Gib den Betrag an.", [{ t: "groesse", draw: { gap: "groesse", answer: Math.abs(d), unit: "µWb", unitMode: "any", relTolerance: 0.02, label: "$\\left|\\Delta\\Phi\\right| =$", units: ["µWb", "mWb", "Wb", "mT"] } }],
        "Ziehe den Anfangsfluss vom Endfluss ab und lass das Vorzeichen weg.", `$\\Delta\\Phi = ${de(P2)}\\,\\mathsf{\\mu Wb} - ${de(P1)}\\,\\mathsf{\\mu Wb}$, der Betrag ist ${sg(Math.abs(d), "µWb")}.`),
      step("Wie verändert sich der Fluss bei der Drehung?", [wahl(rng, "Er nimmt ab.", [{ text: "Er nimmt zu.", grund: "„Er nimmt zu“: Der Kosinus des Winkels wird kleiner, der Fluss also auch." }, { text: "Er bleibt gleich, weil sich $B$ und $A$ nicht ändern.", grund: "„Er bleibt gleich, weil sich $B$ und $A$ nicht ändern“ übersieht den Winkel: Der Kosinus wird kleiner, also auch der Fluss." }])],
        "Vergleiche $\\Phi_{2}$ mit $\\Phi_{1}$.", "Bei Drehung der Fläche aus der senkrechten Stellung nimmt der Fluss ab."),
    ] };
};

// ---- ind-qualitativ
const QUAL_1: Frage[] = [
  { f: "Ein Stabmagnet ruht in einer Spule. Tritt eine Induktionsspannung auf?", r: "Nein, der Fluss bleibt gleich.", w: [
    { text: "Ja, der Magnet liegt in der Spule.", grund: "„Ja, der Magnet liegt in der Spule“ verwechselt Zustand und Änderung: Ohne Flussänderung entsteht keine Spannung." },
    { text: "Ja, die Spule ist ein Leiter.", grund: "„Ja, die Spule ist ein Leiter“ reicht nicht: Auch im Leiter braucht es eine Flussänderung." },
    { text: "Ja, aber nur eine kleine Spannung.", grund: "„Ja, aber nur eine kleine Spannung“ stimmt nicht: Bei ruhendem Magnet ändert sich nichts, auch nicht wenig." },
  ], h: "Induziert wird nur, wenn sich der Fluss ändert.", e: "Ohne Änderung des Flusses keine Spannung." },
  { f: "Ein Stabmagnet wird schnell in eine Spule geschoben. Tritt eine Induktionsspannung auf?", r: "Ja, der Fluss durch die Spule ändert sich.", w: [
    { text: "Nein, der Magnet berührt die Spule nicht.", grund: "„Nein, der Magnet berührt die Spule nicht“: Berührung ist nicht nötig, nur eine Flussänderung." },
    { text: "Nein, die Spule hat keine Spannungsquelle.", grund: "„Nein, die Spule hat keine Spannungsquelle“: Induktion erzeugt selbst Spannung, eine Quelle ist nicht nötig." },
    { text: "Nur, wenn der Magnet danach stillsteht.", grund: "„Nur, wenn der Magnet danach stillsteht“: Gerade dann ändert sich der Fluss nicht mehr." },
  ], h: "Was geschieht mit dem Magnetfeld in der Spule?", e: "Beim Einschieben nimmt das Feld in der Spule zu, der Fluss ändert sich." },
  { f: "Eine Leiterschleife wird aus einem homogenen Magnetfeld herausgezogen. Tritt während des Herausziehens eine Spannung auf?", r: "Ja, die Fläche im Feld nimmt ab.", w: [
    { text: "Nein, das Feld ist homogen.", grund: "„Nein, das Feld ist homogen“: Homogen heißt nur, dass $B$ überall gleich ist; die Fläche im Feld ändert sich trotzdem." },
    { text: "Nein, die Schleife bleibt ganz.", grund: "„Nein, die Schleife bleibt ganz“: Die Schleife bleibt heil, aber ein Teil verlässt das Feld." },
    { text: "Nur, wenn die Schleife stillliegt.", grund: "„Nur, wenn die Schleife stillliegt“: Beim Stillliegen ändert sich der Fluss nicht." },
  ], h: "Wie ändert sich die Fläche im Feld?", e: "Beim Herausziehen sinkt $A$ im Feld, also sinkt $\\Phi$." },
  { f: "Eine Leiterschleife ruht in einem homogenen Magnetfeld. Tritt eine Spannung auf?", r: "Nein, der Fluss ist konstant.", w: [
    { text: "Ja, die Schleife liegt im Feld.", grund: "„Ja, die Schleife liegt im Feld“: Das Feld allein genügt nicht, es muss sich ändern." },
    { text: "Ja, aber nur beim Einschalten.", grund: "„Ja, aber nur beim Einschalten“: Beim Einschalten des Messgeräts ändert sich der Fluss nicht." },
    { text: "Ja, das starke Feld erzeugt Spannung.", grund: "„Ja, das starke Feld erzeugt Spannung“: Die Stärke allein zählt nicht, sondern die Änderung." },
  ], h: "Was ändert sich über die Zeit?", e: "Konstanter Fluss, keine Spannung." },
  { f: "Eine Leiterschleife dreht sich in einem homogenen Feld. Tritt eine Spannung auf?", r: "Ja, der Winkel ändert sich.", w: [
    { text: "Nein, die Fläche bleibt gleich.", grund: "„Nein, die Fläche bleibt gleich“: Die Fläche bleibt gleich, aber der Winkel zur Feldrichtung ändert sich." },
    { text: "Nein, das Feld ist homogen.", grund: "„Nein, das Feld ist homogen“: Homogen heißt nicht konstant im Winkel; die Drehung ändert den Fluss." },
    { text: "Nur bei einer halben Umdrehung.", grund: "„Nur bei einer halben Umdrehung“: Der Fluss ändert sich bei jeder Drehung, nicht nur bei 180°." },
  ], h: "Der Fluss hängt von $\\cos(\\varphi)$ ab.", e: "Mit dem Winkel ändert sich der Fluss." },
  { f: "Der Strom in einer Feldspule wird verändert. Eine zweite Spule steht in der ersten. Tritt in der zweiten Spule eine Spannung auf?", r: "Ja, das Feld der ersten Spule ändert sich.", w: [
    { text: "Nein, die Spulen berühren sich nicht.", grund: "„Nein, die Spulen berühren sich nicht“: Für Induktion ist keine Berührung nötig, das Feld wirkt hindurch." },
    { text: "Nein, die zweite Spule führt keinen Strom.", grund: "„Nein, die zweite Spule führt keinen Strom“: Gerade deshalb entsteht in ihr eine Spannung." },
    { text: "Nur mit Eisenkern in der ersten Spule.", grund: "„Nur mit Eisenkern in der ersten Spule“: Ein Kern verstärkt das Feld, ist aber nicht nötig." },
  ], h: "Ein veränderlicher Strom erzeugt ein veränderliches Feld.", e: "Veränderliches Feld, veränderlicher Fluss, Induktionsspannung." },
  { f: "Ein Magnet wird gleichmäßig durch eine Spule geführt und befindet sich genau in der Mitte der Spule. Ist in diesem Moment die Spannung größer als beim Einschieben?", r: "Nein, dort ändert sich der Fluss kaum.", w: [
    { text: "Ja, dort ist das Feld am stärksten.", grund: "„Ja, dort ist das Feld am stärksten“: Die Stärke zählt nicht, sondern die Änderung." },
    { text: "Ja, dort ist der Magnet am schnellsten.", grund: "„Ja, dort ist der Magnet am schnellsten“: Die Geschwindigkeit allein entscheidet nicht; in der Mitte ändert sich der Fluss kaum." },
    { text: "Sie ist dort genauso groß.", grund: "„Sie ist dort genauso groß“: Beim Einschieben ändert sich der Fluss stärker als in der Mitte." },
  ], h: "Wichtig ist die Änderung des Flusses, nicht sein Wert.", e: "Im Maximum ändert sich der Fluss nicht mehr, die Spannung ist klein." },
  { f: "Eine Spule liegt ruhig in einem Magnetfeld, das langsam schwächer wird. Tritt eine Induktionsspannung auf?", r: "Ja, der Fluss nimmt ab.", w: [
    { text: "Nein, die Spule ruht.", grund: "„Nein, die Spule ruht“: Auch ohne Bewegung entsteht Spannung, wenn sich das Feld ändert." },
    { text: "Nein, die Fläche bleibt gleich.", grund: "„Nein, die Fläche bleibt gleich“: Die Fläche ist gleich, aber $B$ und damit der Fluss werden kleiner." },
    { text: "Nur, wenn das Feld ganz verschwindet.", grund: "„Nur, wenn das Feld ganz verschwindet“: Schon jede Änderung des Feldes induziert Spannung." },
  ], h: "Was ändert sich, obwohl die Spule ruht?", e: "Ein schwächer werdendes Feld verkleinert den Fluss." },
];
const QUAL_2: Frage[] = [
  { f: "Wie ändert sich die Induktionsspannung, wenn du den Magneten schneller in die Spule schiebst?", r: "Sie wird größer, der Fluss ändert sich schneller.", w: [
    { text: "Sie wird kleiner, weil die Zeit kürzer ist.", grund: "„Sie wird kleiner, weil die Zeit kürzer ist“: Kürzere Zeit bedeutet größere Änderungsrate und größere Spannung." },
    { text: "Sie bleibt gleich, weil der Fluss gleich bleibt.", grund: "„Sie bleibt gleich, weil der Fluss gleich bleibt“: Der Fluss ändert sich gleich stark, aber in kürzerer Zeit." },
    { text: "Sie wechselt das Vorzeichen.", grund: "„Sie wechselt das Vorzeichen“: Schnelleres Schieben ändert nur den Betrag, nicht die Richtung." },
  ], h: "Die Spannung hängt von der Änderungsrate des Flusses ab.", e: "Größere Flussänderung in kürzerer Zeit, größere Spannung." },
  { f: "Wie ändert sich die Induktionsspannung, wenn die Spule doppelt so viele Windungen hat?", r: "Sie wird doppelt so groß.", w: [
    { text: "Sie halbiert sich, weil jede Windung weniger zählt.", grund: "„Sie halbiert sich, weil jede Windung weniger zählt“: Mehr Windungen sind hintereinander geschaltet und addieren ihre Spannungen." },
    { text: "Sie bleibt gleich, weil der Fluss gleich bleibt.", grund: "„Sie bleibt gleich, weil der Fluss gleich bleibt“: Der Fluss je Windung ist gleich, die Windungen addieren sich aber." },
    { text: "Sie vervierfacht sich, weil $N$ im Quadrat steht.", grund: "„Sie vervierfacht sich, weil $N$ im Quadrat steht“: Bei der Induktionsspannung zählt $N$ einfach, nicht quadratisch." },
  ], h: "Die Windungen sind hintereinander geschaltet.", e: "$U_{\\mathrm{ind}} \\sim N$." },
  { f: "Wie ändert sich die Induktionsspannung, wenn du einen stärkeren Magneten verwendest?", r: "Sie wird größer, der Fluss ist stärker.", w: [
    { text: "Sie wird kleiner, weil das Feld dichter ist.", grund: "„Sie wird kleiner, weil das Feld dichter ist“: Ein dichteres Feld bedeutet mehr Fluss und mehr Flussänderung." },
    { text: "Sie bleibt gleich, weil die Fläche gleich bleibt.", grund: "„Sie bleibt gleich, weil die Fläche gleich bleibt“: Die Fläche ist gleich, aber $B$ und damit der Fluss wachsen." },
    { text: "Sie wird negativ.", grund: "„Sie wird negativ“: Ein stärkerer Magnet ändert den Betrag, nicht die Richtung." },
  ], h: "Ein stärkerer Magnet hat ein größeres $B$.", e: "Mit größerem $B$ ist die Flussänderung größer." },
  { f: "Wie ändert sich die Induktionsspannung, wenn die Spule eine größere Querschnittsfläche hat?", r: "Sie wird größer, mehr Feld tritt hindurch.", w: [
    { text: "Sie wird kleiner, weil die Spule größer ist.", grund: "„Sie wird kleiner, weil die Spule größer ist“: Eine größere Fläche fängt mehr Feldlinien, der Fluss wächst." },
    { text: "Sie bleibt gleich, weil $B$ gleich bleibt.", grund: "„Sie bleibt gleich, weil $B$ gleich bleibt“: Der Fluss ist $B \\cdot A$, also wächst er mit $A$." },
    { text: "Sie ist immer null.", grund: "„Sie ist immer null“: Eine Flussänderung entsteht auch bei größerer Fläche." },
  ], h: "Der Fluss ist $B \\cdot A$.", e: "Größere Fläche, größerer Fluss, größere Flussänderung." },
  { f: "Welche Größe geht nicht in die Induktionsspannung ein?", r: "Die Masse der Spule.", w: [
    { text: "Die Windungszahl der Spule.", grund: "„Die Windungszahl der Spule“ geht ein: Jede Windung trägt zur Spannung bei." },
    { text: "Die Geschwindigkeit der Bewegung.", grund: "„Die Geschwindigkeit der Bewegung“ geht ein: Sie bestimmt, wie schnell sich der Fluss ändert." },
    { text: "Die Stärke des Magneten.", grund: "„Die Stärke des Magneten“ geht ein: Sie bestimmt die Flussdichte und den Fluss." },
  ], h: "Betrachte die Größen, die in den Fluss und seine Änderung eingehen.", e: "Die Masse der Spule spielt keine Rolle." },
  { f: "Du bewegst den Magneten nur halb so schnell. Was geschieht mit der Dauer und der Höhe der Spannung?", r: "Die Spannung halbiert sich, die Dauer verdoppelt sich.", w: [
    { text: "Die Spannung verdoppelt sich, die Dauer halbiert sich.", grund: "„Die Spannung verdoppelt sich, die Dauer halbiert sich“: Langsamer heißt längere Dauer und kleinere Spannung." },
    { text: "Beides bleibt gleich.", grund: "„Beides bleibt gleich“: Die Flussänderung verteilt sich auf eine längere Zeit, die Spannung sinkt." },
    { text: "Die Spannung halbiert sich, die Dauer bleibt gleich.", grund: "„Die Spannung halbiert sich, die Dauer bleibt gleich“: Bei halber Geschwindigkeit dauert die Bewegung doppelt so lange." },
  ], h: "Die gesamte Flussänderung bleibt gleich, sie verteilt sich auf eine längere Zeit.", e: "Gleiche Flussänderung, doppelte Zeit, halbe Spannung." },
  { f: "Ein Eisenkern wird in die Spule geschoben. Wie ändert sich die Induktionsspannung beim Bewegen des Magneten?", r: "Sie wird größer, der Kern verstärkt den Fluss.", w: [
    { text: "Sie wird kleiner, weil der Kern den Fluss abschirmt.", grund: "„Sie wird kleiner, weil der Kern den Fluss abschirmt“: Eisen verstärkt das Feld, es schirmt es nicht ab." },
    { text: "Sie bleibt gleich, weil der Magnet gleich bleibt.", grund: "„Sie bleibt gleich, weil der Magnet gleich bleibt“: Der Kern erhöht $B$ und damit die Flussänderung." },
    { text: "Sie wechselt nur die Richtung.", grund: "„Sie wechselt nur die Richtung“: Der Kern ändert den Betrag der Spannung, nicht ihre Richtung." },
  ], h: "Eisen verstärkt das Magnetfeld.", e: "Mit Kern ist der Fluss größer, die Spannung wächst." },
  { f: "Die Fläche steht unter 60° zu den Feldlinien statt senkrecht. Wie ändert sich der Fluss?", r: "Er wird kleiner, weil $\\cos(60^{\\circ}) = 0{,}5$ ist.", w: [
    { text: "Er wird größer, weil der Winkel größer ist.", grund: "„Er wird größer, weil der Winkel größer ist“: Der Kosinus wird mit größerem Winkel kleiner, also auch der Fluss." },
    { text: "Er bleibt gleich, weil $B$ und $A$ gleich bleiben.", grund: "„Er bleibt gleich, weil $B$ und $A$ gleich bleiben“: Der Winkel ändert den Kosinus und damit den Fluss." },
    { text: "Er wird zu 0, weil die Fläche schräg steht.", grund: "„Er wird zu 0, weil die Fläche schräg steht“: 0 wird er erst bei 90°, bei 60° bleibt die Hälfte." },
  ], h: "Der Fluss ist $B \\cdot A \\cdot \\cos(\\varphi)$.", e: "Bei 60° tritt nur die Hälfte des Feldes senkrecht durch die Fläche." },
];
const QUAL_3: Frage[] = [
  { f: "Welche Begründung für die Spannung beim Einschieben eines Magneten in eine Spule ist richtig?", r: "Der Fluss durch die Windungen wächst.", w: [
    { text: "Der Magnet gibt Ladungen an die Spule ab.", grund: "„Der Magnet gibt Ladungen an die Spule ab“: Magnete geben keine Ladungen ab; das Feld ändert sich." },
    { text: "Die Spule ist ein Leiter und deshalb unter Spannung.", grund: "„Die Spule ist ein Leiter und deshalb unter Spannung“: Ein Leiter allein führt keine Spannung; die Flussänderung erzeugt sie." },
    { text: "Der Magnet erwärmt die Spule.", grund: "„Der Magnet erwärmt die Spule“: Wärme erzeugt keine Induktionsspannung." },
  ], h: "Nenne die Größe, die sich ändert.", e: "Allgemeiner Grund jeder Induktion ist die Änderung des magnetischen Flusses." },
  { f: "Ein Leiterstück bewegt sich senkrecht zu einem Magnetfeld. Warum entsteht zwischen seinen Enden eine Spannung?", r: "Die Lorentzkraft trennt Ladungen.", w: [
    { text: "Das Feld erzeugt Ladungsträger im Leiter.", grund: "„Das Feld erzeugt Ladungsträger im Leiter“: Ladungen werden nicht erzeugt, sondern verschoben." },
    { text: "Das Leiterstück wird vom Feld aufgeladen.", grund: "„Das Leiterstück wird vom Feld aufgeladen“: Das Feld verschiebt vorhandene Ladungen, es lädt den Leiter nicht von außen auf." },
    { text: "Die Ladungen bleiben stehen.", grund: "„Die Ladungen bleiben stehen“: Dann gäbe es keine Ladungstrennung und keine Spannung." },
  ], h: "Die Ladungsträger im Leiter bewegen sich im Magnetfeld mit.", e: "Die Lorentzkraft trennt Ladungen. Das erklärt die Spannung durch Bewegungsinduktion." },
  { f: "Warum verursacht auch ein ruhender Leiter in einem zeitlich veränderlichen Magnetfeld eine Spannung?", r: "Der Fluss durch die Fläche ändert sich.", w: [
    { text: "Weil der Leiter im Feld ruht.", grund: "„Weil der Leiter im Feld ruht“: Ruhen allein erzeugt keine Spannung, die Änderung zählt." },
    { text: "Weil das Feld die Leitfähigkeit erhöht.", grund: "„Weil das Feld die Leitfähigkeit erhöht“: Die Leitfähigkeit ändert nichts an der Flussänderung." },
    { text: "Weil das Feld Ladung erzeugt.", grund: "„Weil das Feld Ladung erzeugt“: Das Feld erzeugt keine Ladung, es verschiebt sie." },
  ], h: "Entscheidend ist, was sich mit der Zeit ändert.", e: "Der Fluss $\\Phi = B \\cdot A$ ändert sich, weil sich $B$ ändert." },
  { f: "Wie lässt sich die Induktion durch Drehen einer Schleife im Feld begründen?", r: "Der Winkel zum Feld ändert sich.", w: [
    { text: "Beim Drehen ändert sich $B$.", grund: "„Beim Drehen ändert sich $B$“: Das Feld bleibt gleich, nur der Winkel ändert sich." },
    { text: "Beim Drehen ändert sich $A$.", grund: "„Beim Drehen ändert sich $A$“: Die Fläche bleibt gleich, ihre Stellung zum Feld ändert sich." },
    { text: "Beim Drehen wird Ladung erzeugt.", grund: "„Beim Drehen wird Ladung erzeugt“: Ladungen werden getrennt, nicht erzeugt." },
  ], h: "Der Fluss ist $B \\cdot A \\cdot \\cos(\\varphi)$.", e: "Nur $\\varphi$ ändert sich, und damit der Fluss." },
  { f: "Warum induziert ein Magnet, der ruhig neben der Spule liegt, keine Spannung?", r: "Der Fluss durch die Spule ist konstant.", w: [
    { text: "Weil der Magnet zu schwach ist.", grund: "„Weil der Magnet zu schwach ist“: Auch ein starker Magnet induziert nichts, wenn er ruht." },
    { text: "Weil die Spule nicht mit dem Magneten verbunden ist.", grund: "„Weil die Spule nicht mit dem Magneten verbunden ist“: Eine Verbindung ist nicht nötig, eine Flussänderung schon." },
    { text: "Weil das Feld zu langsam wirkt.", grund: "„Weil das Feld zu langsam wirkt“: Ein ruhendes Feld wirkt gar nicht ändernd, es ist konstant." },
  ], h: "Induktion braucht eine Änderung.", e: "Konstanter Fluss, keine Induktionsspannung." },
  { f: "Welche Aussage zum Zusammenhang zwischen Fluss und Spannung stimmt?", r: "Die Spannung folgt der Änderung des Flusses.", w: [
    { text: "Je größer der Fluss, desto größer die Spannung.", grund: "„Je größer der Fluss, desto größer die Spannung“: Ein großer, konstanter Fluss erzeugt keine Spannung." },
    { text: "Ohne Fluss ist die Spannung immer null.", grund: "„Ohne Fluss ist die Spannung immer null“: Auch beim Nulldurchgang kann sich der Fluss schnell ändern." },
    { text: "Die Spannung ist gleich dem Fluss.", grund: "„Die Spannung ist gleich dem Fluss“: Fluss und Spannung haben verschiedene Einheiten und Bedeutungen." },
  ], h: "Auch bei großem Fluss kann die Spannung null sein.", e: "Die Spannung folgt aus $\\frac{\\Delta\\Phi}{\\Delta t}$." },
  { f: "Eine Spule ist nicht geschlossen, ein Magnet wird durch sie bewegt. Warum fließt kein Strom?", r: "Ohne geschlossenen Kreis fließt kein Strom.", w: [
    { text: "Es wird gar keine Spannung induziert.", grund: "„Es wird gar keine Spannung induziert“: Die Spannung entsteht, aber sie treibt keinen Strom." },
    { text: "Der Magnet ist dafür zu schwach.", grund: "„Der Magnet ist dafür zu schwach“: Auch ein starker Magnet treibt ohne Kreis keinen Strom." },
    { text: "Die Spule ist dafür zu kurz.", grund: "„Die Spule ist dafür zu kurz“: Die Länge entscheidet nicht über den geschlossenen Kreis." },
  ], h: "Für einen Strom braucht es einen geschlossenen Kreis.", e: "Die Spannung wird induziert, der Stromkreis fehlt." },
  { f: "Warum bremst der Induktionsstrom einen bewegten Leiter?", r: "Sein Feld wirkt entgegen.", w: [
    { text: "Er verstärkt die Bewegung.", grund: "„Er verstärkt die Bewegung“: Dann würde Energie aus dem Nichts entstehen." },
    { text: "Er hebt das äußere Feld auf.", grund: "„Er hebt das äußere Feld auf“: Das Induktionsfeld schwächt die Änderung, es hebt das Feld nicht auf." },
    { text: "Er erwärmt den Magneten.", grund: "„Er erwärmt den Magneten“: Die Wärme entsteht im Leiter, die Bremswirkung kommt vom Feld." },
  ], h: "Die Lenz’sche Regel nennt die Richtung.", e: "Das Induktionsfeld wirkt der Ursache entgegen." },
];

// ---- ind-gesetz-linear
const UIND1: Rel = { gl: "U_ind = ΔΦ : Δt", links: "U_ind", rechts: "ΔΦ/Δt", sym: ["U_ind", "ΔΦ", "Δt"], loes: { ΔΦ: "U_ind*Δt", Δt: "ΔΦ/U_ind" },
  falsch: [{ gleichung: "U_ind = ΔΦ · Δt", grund: "Die Spannung hängt von der Änderungsrate des Flusses ab: Fluss durch Zeit, nicht Fluss mal Zeit." }, { gleichung: "U_ind = Δt : ΔΦ", grund: "Zähler und Nenner sind vertauscht: Die Flussänderung steht oben." }, "ΔΦ = U_ind : Δt"] };
const linL1: Gen = (rng) => {
  const dPhi = pick(rng, [2, 4, 5, 6, 8, 10, 12, 20]), dt = pick(rng, [1, 2, 4, 5, 10, 20]);
  return gg(rng, { rel: UIND1, ziel: "U_ind", vals: { ΔΦ: [dPhi, "mWb"], Δt: [dt, "ms"] }, stufe: 1, einheit: "V", units: ["V", "mV", "kV", "mWb"], context: "U aus ΔΦ und Δt", namen: { U_ind: "Betrag der Induktionsspannung", ΔΦ: "Flussänderung", Δt: "Zeitspanne" },
    zusammen: true, antwortsatz: false, aufgabe: `Der magnetische Fluss durch eine Leiterschleife nimmt gleichmäßig um ${sg(dPhi, "mWb", "ΔΦ")} in ${sg(dt, "ms", "Δt")} zu. Wie groß ist der Betrag der induzierten Spannung?`, antwort: "Die Induktionsspannung hat den Betrag {wert}." });
};
const linL2: Gen = (rng) => {
  const N = pick(rng, [10, 50, 100, 200, 300, 500, 1000]), A = pick(rng, [20, 50, 100, 200, 400]), dt = pick(rng, [0.1, 0.2, 0.5, 1, 2, 5]);
  const dB = pick(rng, [20, 40, 50, 100, 200, 500]);
  const dPhi = rund(dB * 1e-3 * A * 1e-4 * 1e6, 4); // µWb
  return rechnen(rng, { stufe: 2, rel: R.UIND, ziel: "U_ind", context: "ΔB, Windungszahl", vals: { N: [N, "1"], ΔΦ: [dPhi, "µWb"], Δt: [dt, "s"] }, einheit: "mV", units: ["mV", "V", "µV", "µWb"],
    aufgabe: `Eine Spule mit ${N} Windungen und der Querschnittsfläche ${sg(A, "cm²", "A")} liegt senkrecht in einem Magnetfeld, dessen Flussdichte in ${sg(dt, "s", "Δt")} gleichmäßig um ${sg(dB, "mT", "ΔB")} zunimmt. Wie groß ist der Betrag der Induktionsspannung?`,
    vor: [step("Berechne die Flussänderung durch eine Windung: $\\Delta\\Phi = \\Delta B \\cdot A$.", [{ t: "groesse", draw: { gap: "groesse", answer: dPhi, unit: "µWb", unitMode: "any", relTolerance: 0.02, label: "$\\Delta\\Phi =$", units: ["µWb", "mWb", "Wb", "mT"] } }],
      "Rechne $\\Delta B$ in Tesla und $A$ in Quadratmetern.", `$${de(dB)}\\,\\mathsf{mT} \\cdot ${de(A)}\\,\\mathsf{cm^{2}}$ ergibt ${sg(dPhi, "µWb", "ΔΦ")}.`)],
    hint: "Setze $N$, $\\Delta\\Phi$ und $\\Delta t$ in $U = N \\cdot \\frac{\\Delta\\Phi}{\\Delta t}$ ein. Rechne in Grundeinheiten.", relTol: 0.03 });
};
const linL3: Gen = (rng) => {
  const N = pick(rng, [100, 200, 300, 400, 500, 600, 1000]), A = pick(rng, [5, 8, 10, 12, 15, 20]); // cm²
  const faktoren = pick(rng, [[1, 2, 3], [2, 4, 6], [1, 2, 4], [2, 3, 5]]);
  const basis = pick(rng, [0.02, 0.05, 0.1]);
  const dBdt = faktoren.map((f) => rund(f * basis, 3));
  const rows = dBdt.map((x) => [x, rund(N * A * 1e-4 * x * 1000, 4)] as [number, number]); // dB/dt in T/s, U in mV
  return { context: "Messreihe prüfen", intro: intro(`Eine Spule mit ${N} Windungen steht senkrecht in einem Magnetfeld, dessen Flussdichte sich gleichmäßig ändert. Du misst die Induktionsspannung bei verschiedenen Änderungsraten $\\frac{\\Delta B}{\\Delta t}$.`),
    steps: [
      step("Berechne den Quotienten $\\frac{U_{\\mathrm{ind}}}{\\Delta B / \\Delta t}$ für jede Messung. Gib ihn in $\\mathsf{mV \\cdot \\frac{s}{T}}$ an.", [tabelle(["$\\frac{\\Delta B}{\\Delta t}$ in T pro s", "$U_{\\mathrm{ind}}$ in mV", "Quotient"], rows.map(([x, u]) => [[de(x)], [de(u)], [zahlGap(rund(u / x, 4), { decimal: true, relTolerance: 0.03 })]]))],
        "Teile die Spannung durch die Änderungsrate.", rows.map(([x, u]) => `${de(u)} : ${de(x)} = ${de(rund(u / x, 4))}`).join("; ") + "."),
      step("Was folgt aus den Quotienten?", [wahl(rng, "Sie sind (fast) gleich: $U_{\\mathrm{ind}}$ ist proportional zu $\\frac{\\Delta B}{\\Delta t}$.", [{ text: "Sie wachsen mit $\\frac{\\Delta B}{\\Delta t}$: Die Spannung wächst schneller als die Änderungsrate.", grund: "„Sie wachsen mit der Änderungsrate“: Die Quotienten sind innerhalb der Messgenauigkeit gleich, die Spannung wächst also gleichmäßig." }, { text: "Sie sinken mit $\\frac{\\Delta B}{\\Delta t}$: Die Spannung wächst langsamer.", grund: "„Sie sinken mit der Änderungsrate“: Die Quotienten bleiben gleich, die Spannung wächst nicht langsamer." }, { text: "Es besteht kein Zusammenhang.", grund: "„Es besteht kein Zusammenhang“: Die Quotienten sind fast gleich, also wächst die Spannung gleichmäßig mit der Änderungsrate." }])],
        "Sind die Quotienten ungefähr gleich?", "Konstanter Quotient bedeutet Proportionalität, wie nach dem Induktionsgesetz $U = N \\cdot A \\cdot \\frac{\\Delta B}{\\Delta t}$ erwartet."),
      step(`Der Quotient ist gleich $N \\cdot A$. Wie groß ist die Querschnittsfläche der Spule?`, [{ t: "groesse", draw: { gap: "groesse", answer: A, unit: "cm²", unitMode: "any", relTolerance: 0.03, label: "$A =$", units: ["cm²", "m²", "mm²", "T"] } }],
        `Teile den Quotienten durch die Windungszahl ${N}. Beachte die Einheit: $1\\,\\mathsf{mV \\cdot \\frac{s}{T}}$ ist $10^{-3}\\,\\mathsf{m^2}$, also $10\\,\\mathsf{cm^2}$.`, `$\\frac{\\text{Quotient}}{N}$ ergibt ${sg(A, "cm²", "A")}.`),
    ] };
};

// ---- ind-gesetz-differenziell (eA)
const diffL1: Gen = (rng) => { const a = diagrammUmwandeln({ stufe: 1, paar: "phi-u" }, rng); return { intro: a.intro, steps: a.steps, context: "Φ(t) zu U(t)" }; };
const diffL2: Gen = (rng) => {
  const N = pick(rng, [50, 100, 200, 500]), P = pick(rng, [2, 4, 5, 10]), f = pick(rng, [10, 25, 50, 100]);
  const w = 2 * Math.PI * f;
  const U0 = rund(N * P * 1e-3 * w, 4);
  return { context: "sinusförmiger Fluss", intro: intro(`Der magnetische Fluss durch jede Windung einer Spule mit ${N} Windungen ist $\\Phi(t) = \\Phi_{0} \\cdot \\sin(\\omega \\cdot t)$ mit ${sg(P, "mWb", "Φ_0")} und der Frequenz ${sg(f, "Hz", "f")}.`),
    steps: [
      step("Welche Gleichung beschreibt die Induktionsspannung $U(t) = -N \\cdot \\frac{\\mathrm{d}\\Phi}{\\mathrm{d}t}$?", [wahl(rng, "$U(t) = -N \\cdot \\Phi_{0} \\cdot \\omega \\cdot \\cos(\\omega \\cdot t)$", [
        { text: "$U(t) = N \\cdot \\Phi_{0} \\cdot \\omega \\cdot \\cos(\\omega \\cdot t)$", grund: "„$U(t) = N \\cdot \\Phi_{0} \\cdot \\omega \\cdot \\cos(\\omega \\cdot t)$“ lässt das Minuszeichen weg: Die Spannung ist die negative Änderungsrate des Flusses." },
        { text: "$U(t) = -N \\cdot \\Phi_{0} \\cdot \\cos(\\omega \\cdot t)$", grund: "„$U(t) = -N \\cdot \\Phi_{0} \\cdot \\cos(\\omega \\cdot t)$“ lässt den Faktor $\\omega$ weg: Beim Ableiten von $\\sin(\\omega \\cdot t)$ kommt $\\omega$ aus der Kettenregel dazu." },
        { text: "$U(t) = -N \\cdot \\Phi_{0} \\cdot \\omega^{2} \\cdot \\sin(\\omega \\cdot t)$", grund: "„$U(t) = -N \\cdot \\Phi_{0} \\cdot \\omega^{2} \\cdot \\sin(\\omega \\cdot t)$“ leitet falsch ab und quadriert $\\omega$: Die Ableitung von $\\sin(\\omega \\cdot t)$ ist $\\omega \\cdot \\cos(\\omega \\cdot t)$." },
      ])],
        "Welche Funktion ist die Ableitung des Sinus? Beachte die Kettenregel und das Minuszeichen.", "Die Spannung ist die negative Änderungsrate des Flusses, multipliziert mit der Windungszahl."),
      step("Berechne den Scheitelwert $U_{0} = N \\cdot \\Phi_{0} \\cdot \\omega$ der Spannung. Es gilt $\\omega = 2 \\cdot \\pi \\cdot f$.", [{ t: "groesse", draw: { gap: "groesse", answer: U0, unit: "V", unitMode: "any", relTolerance: 0.03, label: "$U_{0} =$", units: ["V", "mV", "kV", "mWb"] } }],
        "Berechne zuerst $\\omega$ in $\\mathsf{\\frac{1}{s}}$ und rechne $\\Phi_{0}$ in Weber.", `$${N} \\cdot ${de(P)}\\,\\mathsf{mWb} \\cdot ${de(rund(w, 4))}\\,\\mathsf{\\frac{1}{s}}$ ergibt ${sg(U0, "V", "U_0")}.`),
    ] };
};
const diffL3: Gen = (rng) => { const a = diagrammUmwandeln({ stufe: 3, paar: "phi-u" }, rng); return { intro: a.intro, steps: a.steps, context: "U(t) zeichnen" }; };

// ---- ind-diagramm-pruefen
const pruefL1: Gen = (rng) => {
  const stufe = pick(rng, [1, 2] as const);
  const a = pick(rng, [{ xe: "ms", ye: "mV", qe: "µWb", xs: [1, 2, 5], ys: [1, 2, 5] }, { xe: "s", ye: "mV", qe: "mWb", xs: [1, 2], ys: [1, 2, 5] }, { xe: "ms", ye: "V", qe: "mWb", xs: [1, 2, 5], ys: [0.5, 1] }]);
  const situation = "Der Magnet wird durch eine Spule geführt, ein Messgerät zeichnet die Induktionsspannung auf.";
  const spec: SteigungFlaecheSpec = {
    aufgabe: situation,
    stufe, art: "flaeche", x: { symbol: "t", name: "Zeit", einheit: a.xe, schritt: pick(rng, a.xs) }, y: { symbol: "U", name: "Induktionsspannung", einheit: a.ye, schritt: pick(rng, a.ys) },
    ergebnis: { symbol: "ΔΦ", name: "Flussänderung", einheit: a.qe, units: [a.qe, "Wb", a.ye, a.xe].filter((u, i, l) => l.indexOf(u) === i) },
    deutung: { richtig: "Die Fläche ist die Flussänderung je Windung.", falsch: [
      { text: "Die Fläche ist die Stromstärke im Kreis.", grund: "„Die Fläche ist die Stromstärke im Kreis“: Die Stromstärke steht auf keiner der beiden Achsen; die Fläche hat die Einheit der Flussänderung." },
      { text: "Die Fläche ist die Windungszahl der Spule in diesem Versuch.", grund: "„Die Fläche ist die Windungszahl der Spule in diesem Versuch“: Die Windungszahl ist eine Zahl ohne Einheit, die Fläche hat eine Fluss-Einheit." },
      { text: "Die Fläche ist die Flussdichte des Feldes.", grund: "„Die Fläche ist die Flussdichte des Feldes“: Die Flussdichte steht nicht auf der senkrechten Achse; dort steht die Spannung." },
    ] },
  };
  const r = steigungFlaeche(spec, rng);
  // Der Text folgt der Form, die der Helfer gewürfelt hat: „konstant“ nur beim Rechteck.
  const verlauf = r.gesamtForm === "rechteck"
    ? "Die Spannung ist während der Messung konstant."
    : r.formen.length > 1
      ? "Die Spannung steigt zunächst an und bleibt dann konstant."
      : "Die Spannung steigt während der Messung gleichmäßig an.";
  return { intro: intro(`${situation} ${verlauf}`), steps: r.steps, context: "U(t) Fläche" };
};
const pruefL2: Gen = (rng) => {
  // 1 µWb/ms = 10⁻⁶ Wb / 10⁻³ s = 10⁻³ Wb/s = 1 mV: Spannung mal Dauer ergibt direkt die Flussänderung.
  const U1 = pick(rng, [2, 3, 4, 5, 6]); // mV
  const faktor = pick(rng, [2, 3, 4].filter((f) => U1 * f <= 12)); // die zweite Spannung bleibt höchstens 12 mV
  const t1 = pick(rng, [20, 40, 60, 80].filter((t) => t % faktor === 0)); // ms
  const t2 = t1 / faktor;
  const U2 = U1 * faktor; // mV
  const dPhi = U1 * t1; // µWb
  return { context: "Proportionalität U ~ 1 : Δt", intro: intro("Ein Magnet wird zweimal durch dieselbe Spule bewegt, einmal langsamer und einmal schneller. Das Messgerät zeigt während der Bewegung jeweils eine konstante Spannung."),
    steps: [
      step("Berechne für beide Messungen die Fläche unter der Kurve, also die Flussänderung $\\Delta\\Phi = U \\cdot \\Delta t$.", [
        { t: "groesse", draw: { gap: "groesse", answer: dPhi, unit: "µWb", unitMode: "any", relTolerance: 0.02, label: `$\\Delta\\Phi_{1}$ bei ${sg(U1, "mV")} und ${sg(t1, "ms")} $=$`, units: ["µWb", "mWb", "Wb", "mV"] } },
        { t: "groesse", draw: { gap: "groesse", answer: dPhi, unit: "µWb", unitMode: "any", relTolerance: 0.02, label: `$\\Delta\\Phi_{2}$ bei ${sg(U2, "mV")} und ${sg(t2, "ms")} $=$`, units: ["µWb", "mWb", "Wb", "mV"] } },
      ], "Multipliziere jeweils Spannung und Dauer. Rechne Millivolt mal Millisekunden zu Mikroweber.", `Beide Male ${sg(dPhi, "µWb", "ΔΦ")}.`),
      step("Was zeigt der Vergleich?", [wahl(rng, "Beide Male ist die Flussänderung gleich.", [{ text: "Bei der schnelleren Bewegung ist die Flussänderung größer.", grund: "„Bei der schnelleren Bewegung ist die Flussänderung größer“: Beide Male ändert sich der Fluss um denselben Betrag, nur in unterschiedlicher Zeit." }, { text: "Die Spannung ist von der Dauer unabhängig.", grund: "„Die Spannung ist von der Dauer unabhängig“: Bei kürzerer Dauer ist dieselbe Flussänderung auf weniger Zeit verteilt, die Spannung wächst." }, { text: "Bei der schnelleren Bewegung ist die Spannung kleiner.", grund: "„Bei der schnelleren Bewegung ist die Spannung kleiner“: Schneller heißt, derselbe Flussunterschied in kürzerer Zeit, also größere Spannung." }])],
        "Vergleiche die beiden Flächen unter den Kurven.", "Gleicher Fluss, kürzere Zeit, höhere Spannung."),
    ] };
};
const PRUEF_3: Frage[] = [
  { f: "Die Fläche unter der Spannungskurve ist etwas kleiner als $B \\cdot A$. Welche Erklärung ist am plausibelsten?", bild: [uBild({ yMax: 4, lines: [{ points: [[0, 0], [1, 0], [1, 3], [3, 3], [3, 2.2], [5, 2.2], [5, 3], [7, 3], [7, 0], [9, 0]] }] })],
    r: "Das Feld ist in der Spule nicht homogen.", w: [
    { text: "Das Induktionsgesetz gilt bei dieser Messung nur ungefähr.", grund: "„Das Induktionsgesetz gilt bei dieser Messung nur ungefähr“: Es gilt genau; die Annahme eines homogenen Feldes passt hier nicht." },
    { text: "Die Spannung wurde zu groß gemessen.", grund: "„Die Spannung wurde zu groß gemessen“: Eine zu große Spannung würde die Fläche vergrößern, nicht verkleinern." },
    { text: "Der Magnet hat Ladung abgegeben.", grund: "„Der Magnet hat Ladung abgegeben“: Magnete geben keine Ladung ab, das Feld ist nur nicht homogen." },
  ], h: "Überlege, ob die Annahmen der Formel erfüllt sind.", e: "Die Formel $\\Delta\\Phi = B \\cdot A$ setzt ein homogenes Feld über die ganze Fläche voraus." },
  { f: "Die Spannungskurve beginnt bei einem kleinen konstanten Wert, auch wenn nichts bewegt wird. Was ist die Ursache?", bild: [uBild({ yMax: 4, lines: [{ points: [[0, 0.5], [2, 0.5], [2, 2.5], [4, 2.5], [4, 0.5], [6, 0.5], [6, 2], [8, 2], [8, 0.5], [9, 0.5]] }] })],
    r: "Das Messgerät hat einen Nullpunktfehler.", w: [
    { text: "Das Induktionsgesetz verlangt eine Grundspannung.", grund: "„Das Induktionsgesetz verlangt eine Grundspannung“: Ohne Flussänderung ist die Spannung 0, eine Grundspannung gibt es nicht." },
    { text: "Das Magnetfeld der Erde erzeugt dauerhaft Spannung.", grund: "„Das Magnetfeld der Erde erzeugt dauerhaft Spannung“: Ein konstantes Feld ändert den Fluss nicht." },
    { text: "Der Magnet strahlt Energie ab.", grund: "„Der Magnet strahlt Energie ab“: Ein ruhender Magnet strahlt keine messbare Spannung ab." },
  ], h: "Ohne Bewegung gibt es keinen Fluss, der sich ändert.", e: "Ein systematischer Nullpunktfehler verschiebt alle Werte um den gleichen Betrag." },
  { f: "Die Messpunkte streuen um eine Kurve. Was folgt daraus?", bild: [uBild({ yMax: 7, dots: [[1, 1.1], [2, 1.9], [3, 3.1], [4, 3.8], [5, 5.2], [6, 5.9], [7, 7]], graphs: [{ fn: "x", dashed: true }] })],
    r: "Zufällige Abweichungen sind normal.", w: [
    { text: "Das Induktionsgesetz ist widerlegt.", grund: "„Das Induktionsgesetz ist widerlegt“: Streuung ist eine Messunsicherheit, kein Widerspruch zum Gesetz." },
    { text: "Die Spule ist kaputt.", grund: "„Die Spule ist kaputt“: Streuende Punkte entstehen auch bei einer heilen Spule durch Messfehler." },
    { text: "Der Versuch muss abgebrochen werden.", grund: "„Der Versuch muss abgebrochen werden“: Man kann die Streuung ausgleichen und den Versuch auswerten." },
  ], h: "Jede Messung hat Unsicherheiten.", e: "Zufällige Abweichungen werden durch Ausgleichen berücksichtigt." },
  { f: "Bei einer schnelleren Messung ist die Spitzenspannung größer, die Fläche aber nur um 5 % verschieden. Wie ist das einzuordnen?", bild: [uBild({ yMax: 5, lines: [{ points: [[0, 0], [1, 0], [1, 4], [2, 4], [2, 0], [3, 0]] }, { points: [[5, 0], [5, 0], [5.5, 0], [5.5, 2], [7, 2], [7, 0], [9, 0]], dashed: true }] })],
    r: "Im Rahmen der Messunsicherheit gleich.", w: [
    { text: "Das Induktionsgesetz gilt dann bei dieser Messung nicht.", grund: "„Das Induktionsgesetz gilt dann bei dieser Messung nicht“: Eine Abweichung von 5 % liegt im üblichen Messbereich." },
    { text: "Der Fluss hat sich verdoppelt.", grund: "„Der Fluss hat sich verdoppelt“: Die Flächen unterscheiden sich nur um 5 %, nicht um das Doppelte." },
    { text: "Die schnelle Messung ist falsch.", grund: "„Die schnelle Messung ist falsch“: Beide Messungen sind brauchbar, sie streuen nur." },
  ], h: "Wie groß ist der Unterschied im Vergleich zur üblichen Genauigkeit?", e: "Abweichungen von wenigen Prozent liegen im typischen Unsicherheitsbereich." },
  { f: "Das t-Φ-Diagramm ist aus der U-t-Kurve berechnet. Warum steigt der Fluss auch nach dem Ende der Messung leicht weiter?", bild: [uBild({ yMax: 4, lines: [{ points: [[0, 0], [3, 0], [3, 2], [6, 2], [6, 2.2], [9, 2.5]] }] })],
    r: "Ein kleiner Offset in $U$ summiert sich beim Integrieren.", w: [
    { text: "Der Magnet erzeugt weiter Feld.", grund: "„Der Magnet erzeugt weiter Feld“: Nach dem Ende der Bewegung ändert sich der Fluss nicht mehr." },
    { text: "Das Induktionsgesetz verlangt ein immer weiteres Ansteigen des Flusses.", grund: "„Das Induktionsgesetz verlangt ein immer weiteres Ansteigen des Flusses“: Ohne Spannung bleibt der Fluss konstant." },
    { text: "Die Spule speichert den Fluss.", grund: "„Die Spule speichert den Fluss“: Fluss ist kein gespeicherter Stoff; der Offset der Messung erklärt den Anstieg." },
  ], h: "Kleine Fehler addieren sich beim Aufsummieren.", e: "Ein Offset in $U$ gibt beim Integrieren eine lineare Drift." },
  { f: "Die berechnete Fläche ist doppelt so groß wie erwartet. Welche Erklärung passt?", bild: [uBild({ yMax: 6, lines: [{ points: [[0, 0], [2, 0], [2, 4], [4, 4], [4, 0], [6, 0]] }] })],
    r: "Die Windungszahl wurde nicht mitgezählt.", w: [
    { text: "Das Gesetz gilt nur für eine einzige Windung der Spule.", grund: "„Das Gesetz gilt nur für eine einzige Windung der Spule“: Es gilt für jede Windung, die Windungszahl muss aber mitgezählt werden." },
    { text: "Die Zeit wurde doppelt gezählt.", grund: "„Die Zeit wurde doppelt gezählt“: Eine doppelte Zeit würde die Fläche halbieren, nicht verdoppeln." },
    { text: "Der Magnet war doppelt so stark.", grund: "„Der Magnet war doppelt so stark“: Dann wäre die erwartete Fläche bereits doppelt so groß." },
  ], h: "Zähle die Windungen und die Fläche getrennt.", e: "Die Flussänderung je Windung muss mit der Windungszahl multipliziert werden." },
  { f: "Der Nulldurchgang der Spannung liegt nicht an der erwarteten Stelle. Was ist die plausibelste Ursache?", bild: [uBild({ yMax: 3, yMin: -3, graphs: [{ fn: "sin(x-1)", domain: [0, 9] }] })],
    r: "Trigger oder Phase sind verschoben.", w: [
    { text: "Die Frequenz ist null.", grund: "„Die Frequenz ist null“: Dann gäbe es keine Schwingung und keinen Nulldurchgang." },
    { text: "Die Amplitude ist zu klein.", grund: "„Die Amplitude ist zu klein“: Eine kleine Amplitude verschiebt den Nulldurchgang nicht." },
    { text: "Das Induktionsgesetz gilt bei dieser Messung nicht.", grund: "„Das Induktionsgesetz gilt bei dieser Messung nicht“: Eine Phasenverschiebung ist eine Mess- oder Triggerfrage, kein Widerspruch." },
  ], h: "Vergleiche den gezeichneten Nulldurchgang mit dem erwarteten Zeitpunkt.", e: "Triggerung und Phase legen fest, wo die Kurve beginnt." },
  { f: "Die Spitze der Spannungskurve ist abgeschnitten. Was ist die plausibelste Ursache?", bild: [uBild({ yMax: 4, lines: [{ points: [[0, 0], [1, 0], [1, 3], [2, 3], [3, 3], [3, 0], [5, 0]] }] })],
    r: "Der Messbereich ist zu klein eingestellt.", w: [
    { text: "Die Spule liefert zu viel Spannung für das Gesetz.", grund: "„Die Spule liefert zu viel Spannung für das Gesetz“: Das Gesetz begrenzt die Spannung nicht, das Messgerät schon." },
    { text: "Der Magnet ist zu schwach.", grund: "„Der Magnet ist zu schwach“: Ein schwacher Magnet würde eine kleine, keine abgeschnittene Kurve ergeben." },
    { text: "Die Zeitbasis ist zu groß.", grund: "„Die Zeitbasis ist zu groß“: Die Zeitbasis staucht die Kurve waagerecht, sie schneidet die Spitze nicht ab." },
  ], h: "Wo liegt der höchste Punkt der Kurve im Verhältnis zum Bildrand?", e: "Ein zu kleiner Messbereich schneidet die Spitze ab." },
];

// ===========================================================================
// 3.2 Die Lenz’sche Regel

const LENZ_1: Frage[] = [
  { f: "Welche Aussage beschreibt die Lenz’sche Regel?", r: "Der Induktionsstrom wirkt seiner Ursache entgegen.", w: [
    { text: "Der Induktionsstrom verstärkt immer die Ursache.", grund: "„Der Induktionsstrom verstärkt immer die Ursache“: Dann würde sich der Vorgang selbst verstärken und Energie aus dem Nichts entstehen." },
    { text: "Der Induktionsstrom fließt immer im Uhrzeigersinn, unabhängig von der Änderung.", grund: "„Der Induktionsstrom fließt immer im Uhrzeigersinn“: Die Richtung hängt von der Flussänderung ab, nicht von der Uhr." },
    { text: "Der Induktionsstrom hat nie eine Richtung.", grund: "„Der Induktionsstrom hat nie eine Richtung“: Er hat eine Richtung, die Lenz festlegt." },
  ], h: "Die Natur wehrt sich gegen die Änderung.", e: "Lenz: Die Wirkung der Induktion schwächt ihre Ursache ab." },
  { f: "Der magnetische Fluss durch eine Schleife nimmt zu. Wie ist das Magnetfeld des Induktionsstroms gerichtet?", r: "Entgegengesetzt zum äußeren Feld.", w: [
    { text: "In derselben Richtung wie das äußere Feld.", grund: "„In derselben Richtung wie das äußere Feld“ würde den Zuwachs verstärken, nicht bremsen." },
    { text: "Senkrecht zum äußeren Feld.", grund: "„Senkrecht zum äußeren Feld“: Das Induktionsfeld liegt parallel zur Feldachse, nicht senkrecht." },
    { text: "Es hat kein Feld.", grund: "„Es hat kein Feld“: Ein Strom erzeugt immer ein Magnetfeld." },
  ], h: "Der Zuwachs soll abgeschwächt werden.", e: "Bei zunehmendem Fluss wirkt das Induktionsfeld dem äußeren Feld entgegen." },
  { f: "Der magnetische Fluss durch eine Schleife nimmt ab. Wie ist das Magnetfeld des Induktionsstroms gerichtet?", r: "In Richtung des äußeren Feldes.", w: [
    { text: "Entgegengesetzt zum äußeren Feld.", grund: "„Entgegengesetzt zum äußeren Feld“ würde die Abnahme verstärken, nicht ausgleichen." },
    { text: "Senkrecht zum äußeren Feld.", grund: "„Senkrecht zum äußeren Feld“: Das Induktionsfeld liegt parallel zur Feldachse." },
    { text: "Es hat kein Feld.", grund: "„Es hat kein Feld“: Der Induktionsstrom erzeugt ein Feld." },
  ], h: "Die Abnahme soll ausgeglichen werden.", e: "Bei abnehmendem Fluss stützt das Induktionsfeld das äußere Feld." },
  { f: "Ein Draht wird in einem Magnetfeld bewegt. Wie wirkt der Induktionsstrom im Draht?", r: "Er erfährt eine bremsende Kraft.", w: [
    { text: "Er beschleunigt die Bewegung des Drahtes.", grund: "„Er beschleunigt die Bewegung“: Dann würde Energie ohne Aufwand entstehen." },
    { text: "Er erfährt keine Kraft.", grund: "„Er erfährt keine Kraft“: Ein stromdurchflossener Leiter im Feld erfährt eine Kraft." },
    { text: "Er ändert die Bewegung nicht.", grund: "„Er ändert die Bewegung nicht“: Die Kraft bremst die Bewegung, sie bleibt nicht wirkungslos." },
  ], h: "Stromdurchflossene Leiter im Feld erfahren Kräfte.", e: "Die Kraft auf den Induktionsstrom wirkt der Bewegung entgegen (Lenz)." },
  { f: "Wenn die Lenz’sche Regel nicht gelten würde und die Wirkung die Ursache verstärkte, was würde passieren?", r: "Der Vorgang verstärkte sich selbst.", w: [
    { text: "Nichts Besonderes.", grund: "„Nichts Besonderes“: Die Rückkopplung hätte eine starke Wirkung." },
    { text: "Die Spannung wäre kleiner.", grund: "„Die Spannung wäre kleiner“: Eine verstärkende Wirkung würde die Spannung vergrößern." },
    { text: "Der Strom flösse nur halb so stark wie ohne Induktion.", grund: "„Der Strom flösse nur halb so stark“: Die Verstärkung würde den Strom wachsen lassen." },
  ], h: "Denke an den Energieerhaltungssatz.", e: "Das widerspräche der Energieerhaltung. Lenz sichert, dass Energie aufgewendet werden muss." },
  { f: "Wie lautet die Richtung des Induktionsstroms, wenn der Fluss durch die Schleife gleich bleibt?", r: "Es gibt keinen Strom.", w: [
    { text: "Im Uhrzeigersinn.", grund: "„Im Uhrzeigersinn“: Ohne Flussänderung gibt es keine Spannung und keinen Strom." },
    { text: "Gegen den Uhrzeigersinn.", grund: "„Gegen den Uhrzeigersinn“: Ohne Flussänderung gibt es keinen Strom." },
    { text: "Er pendelt hin und her.", grund: "„Er pendelt hin und her“: Ein konstanter Fluss treibt keinen Wechselstrom." },
  ], h: "Induktion braucht eine Flussänderung.", e: "Ohne Flussänderung gibt es keine Spannung und keinen Strom." },
  { f: "Ein Induktionsstrom arbeitet gegen die Ursache der Induktion. Warum ist das für die Energieerhaltung wichtig?", r: "Sonst entstünde Energie aus dem Nichts.", w: [
    { text: "Sonst wäre die Spannung viel zu klein.", grund: "„Sonst wäre die Spannung viel zu klein“: Die Gegenwirkung begrenzt nicht die Spannung, sondern die Energie." },
    { text: "Sonst gäbe es überhaupt keinen Strom.", grund: "„Sonst gäbe es überhaupt keinen Strom“: Ein Strom entstünde auch bei verstärkender Wirkung." },
    { text: "Sonst würde das Magnetfeld verschwinden.", grund: "„Sonst würde das Magnetfeld verschwinden“: Die Energiebilanz, nicht das Feld, ist der Grund." },
  ], h: "Was würde bei verstärkender Wirkung mit der Energie geschehen?", e: "Die Gegenwirkung sorgt dafür, dass für elektrische Energie mechanische Arbeit nötig ist." },
  { f: "Eine offene Spule wird mit einem Magneten bewegt. Wie wirkt sich das auf den Magneten aus?", r: "Ohne Strom keine Bremswirkung.", w: [
    { text: "Der Magnet wird gebremst.", grund: "„Der Magnet wird gebremst“: Ohne geschlossenen Kreis fließt kein Strom und es gibt keine Bremswirkung." },
    { text: "Der Magnet wird durch die Spule beschleunigt.", grund: "„Der Magnet wird beschleunigt“: Die Induktion beschleunigt den Magneten nicht." },
    { text: "Die Spule wird magnetisch.", grund: "„Die Spule wird magnetisch“: Ohne Strom entsteht kein eigenes Feld." },
  ], h: "Ohne Stromkreis kein Strom.", e: "Die Spannung wird zwar induziert, aber ohne geschlossenen Kreis fließt kein Strom." },
];
const LENZ_2: Frage[] = [
  { f: "Ein Nordpol wird einer Spule genähert. Welchen Pol bildet die Spule an der Stirnseite zum Magneten?", r: "Einen Nordpol, der abstößt.", w: [
    { text: "Einen Südpol, der den Nordpol anzieht.", grund: "„Einen Südpol, der anzieht“ würde den Magneten hineinziehen und die Änderung verstärken." },
    { text: "Einen Südpol, der abstößt.", grund: "„Einen Südpol, der abstößt“: Ein Südpol zieht einen Nordpol an, er stößt ihn nicht ab." },
    { text: "Gar keinen Pol.", grund: "„Gar keinen Pol“: Der Induktionsstrom erzeugt ein Feld mit Polen." },
  ], h: "Der Fluss nimmt zu, die Spule wehrt sich dagegen.", e: "Die Spule erzeugt ein Feld gegen das zunehmende Feld und stößt den Nordpol ab." },
  { f: "Ein Nordpol wird von einer Spule entfernt. Welchen Pol bildet die Spule an der Stirnseite zum Magneten?", r: "Einen Südpol, der festhält.", w: [
    { text: "Einen Nordpol, der den Magneten abstößt.", grund: "„Einen Nordpol, der abstößt“ würde den Magneten wegdrücken und die Abnahme verstärken." },
    { text: "Einen Nordpol, der anzieht.", grund: "„Einen Nordpol, der anzieht“: Ein Nordpol zieht keinen Nordpol an." },
    { text: "Gar keinen Pol.", grund: "„Gar keinen Pol“: Der Induktionsstrom erzeugt ein Feld mit Polen." },
  ], h: "Der Fluss nimmt ab, die Spule wirkt der Abnahme entgegen.", e: "Die Spule zieht den entfernten Magneten zurück." },
  { f: "Ein Südpol wird einer Spule genähert. Was bewirkt der Induktionsstrom?", r: "Einen Südpol, der abstößt.", w: [
    { text: "Einen Nordpol, der anzieht.", grund: "„Einen Nordpol, der anzieht“ würde den Südpol hineinziehen und die Änderung verstärken." },
    { text: "Einen Nordpol, der den Südpol abstößt.", grund: "„Einen Nordpol, der abstößt“: Ein Nordpol zieht einen Südpol an." },
    { text: "Keine Wirkung.", grund: "„Keine Wirkung“: Der Induktionsstrom erzeugt ein Gegenfeld." },
  ], h: "Gleichnamige Pole stoßen sich ab.", e: "Die Spule bildet denselben Pol wie der nahende Magnet und stößt ihn ab." },
  { f: "Ein Stabmagnet fällt durch eine Spule, die in sich geschlossen ist. Wie fällt er im Vergleich zum freien Fall?", r: "Langsamer, die Ströme bremsen ihn.", w: [
    { text: "Genau gleich schnell.", grund: "„Genau gleich schnell“: Die Induktionsströme bremsen den Magneten." },
    { text: "Schneller, weil die Spule ihn anzieht.", grund: "„Schneller, weil die Spule ihn anzieht“: Die Wirkung bremst, sie beschleunigt nicht." },
    { text: "Er bleibt in der Spule hängen.", grund: "„Er bleibt in der Spule hängen“: Er wird langsamer, bleibt aber nicht stehen." },
  ], h: "Der Induktionsstrom soll der Bewegung entgegenwirken.", e: "Lenz: Die Spule bremst den fallenden Magneten." },
  { f: "Eine geöffnete Spule (Leiter nicht geschlossen) wird mit einem Magneten bewegt. Wie wirkt sich das auf den Magneten aus?", r: "Kein Strom, keine bremsende Kraft.", w: [
    { text: "Der Magnet wird gebremst.", grund: "„Der Magnet wird gebremst“: Ohne geschlossenen Kreis fließt kein Strom." },
    { text: "Der Magnet wird durch die Spule beschleunigt.", grund: "„Der Magnet wird beschleunigt“: Die Induktion beschleunigt den Magneten nicht." },
    { text: "Die Spule wird magnetisch.", grund: "„Die Spule wird magnetisch“: Ohne Strom entsteht kein eigenes Feld." },
  ], h: "Ohne Stromkreis kein Strom.", e: "Die Spannung wird zwar induziert, aber ohne geschlossenen Kreis fließt kein Strom." },
  { f: "Ein Magnet wird aus einer Spule gezogen. Du merkst:", r: "Du brauchst Kraft, der Strom hält fest.", w: [
    { text: "Der Magnet gleitet von selbst heraus.", grund: "„Der Magnet gleitet von selbst heraus“: Der Induktionsstrom wirkt der Bewegung entgegen." },
    { text: "Der Magnet wird von der Spule abgestoßen.", grund: "„Der Magnet wird von der Spule abgestoßen“: Die Spule hält ihn fest, sie stößt ihn nicht ab." },
    { text: "Du merkst nichts.", grund: "„Du merkst nichts“: Die Gegenkraft ist deutlich spürbar." },
  ], h: "Die Spule widersetzt sich der Flussabnahme.", e: "Lenz: Das Induktionsfeld versucht, die Abnahme auszugleichen." },
  { f: "Zwei gleiche Magnete fallen durch ein Kupferrohr, einer ist stärker. Welcher fällt langsamer?", r: "Der stärkere, weil er mehr Strom induziert.", w: [
    { text: "Beide gleich schnell.", grund: "„Beide gleich schnell“: Der stärkere Magnet ändert den Fluss stärker und wird stärker gebremst." },
    { text: "Der schwächere, weil er weniger Strom induziert.", grund: "„Der schwächere, weil er weniger Strom induziert“: Weniger Strom bedeutet weniger Bremsung, er fällt schneller." },
    { text: "Der schwächere bleibt hängen.", grund: "„Der schwächere bleibt hängen“: Auch der schwächere Magnet fällt, nur schneller." },
  ], h: "Mehr Flussänderung bedeutet mehr Induktionsstrom.", e: "Der stärkere Magnet induziert mehr Strom und wird stärker gebremst." },
  { f: "Ein Aluminiumring liegt auf einem Eisenkern, dessen Magnetfeld schnell wächst. Was geschieht mit dem Ring?", r: "Er wird abgestoßen.", w: [
    { text: "Er wird angezogen.", grund: "„Er wird angezogen“ würde das wachsende Feld verstärken und die Änderung vergrößern." },
    { text: "Er bleibt ruhig.", grund: "„Er bleibt ruhig“: Der wachsende Fluss induziert einen Strom im Ring." },
    { text: "Er wird warm und schmilzt.", grund: "„Er wird warm und schmilzt“: Dafür reicht der Induktionsstrom nicht. Was bewirkt das Magnetfeld des Ringstroms?" },
  ], h: "Der Ring wehrt sich gegen das wachsende Feld.", e: "Der Induktionsstrom erzeugt ein Gegenfeld, das den Ring abhebt." },
];
const LENZ_3: Frage[] = [
  { f: "Ein Aluminiumring fällt durch das Feld eines Magneten und fällt langsamer als ein Kunststoffring. Warum?", r: "Im Alu fließt ein Strom, der bremst.", w: [
    { text: "Aluminium ist schwerer als Kunststoff.", grund: "„Aluminium ist schwerer als Kunststoff“: Das Gewicht allein erklärt nicht den Unterschied im Fall." },
    { text: "Aluminium ist magnetisch.", grund: "„Aluminium ist magnetisch“: Aluminium ist nicht ferromagnetisch, der Induktionsstrom bremst." },
    { text: "Der Kunststoffring wird angezogen.", grund: "„Der Kunststoffring wird angezogen“: Kunststoff ist kein Leiter, dort fließt kein Induktionsstrom." },
  ], h: "Nur im Leiter kann ein Induktionsstrom fließen.", e: "Die Bremswirkung folgt aus der Lenz’schen Regel." },
  { f: "Beim Bremsen eines Magneten durch Induktionsströme wird die Bewegungsenergie ...", r: "Wärme im Leiter.", w: [
    { text: "vernichtet.", grund: "„vernichtet“: Energie wird nicht vernichtet, sie wird umgewandelt." },
    { text: "Strahlung, nicht Wärme.", grund: "„Strahlung, nicht Wärme“: Der Strom erwärmt den Leiter, Wärme ist die Hauptform." },
    { text: "unverändert gespeichert.", grund: "„unverändert gespeichert“: Die Bewegungsenergie nimmt ab, sie bleibt nicht gespeichert." },
  ], h: "Der Induktionsstrom erwärmt den Leiter.", e: "Bewegungsenergie wird in elektrische und dann in thermische Energie umgewandelt." },
  { f: "Warum muss man beim Anschließen eines Stromverbrauchers an einen Generator mehr Kraft aufwenden?", r: "Der Strom bremst die Drehung.", w: [
    { text: "Die Reibung nimmt zu.", grund: "„Die Reibung nimmt zu“: Die zusätzliche Kraft kommt von der Induktion, nicht von der Reibung." },
    { text: "Das Magnetfeld der Spule wird stärker.", grund: "„Das Magnetfeld wird stärker“: Der Verbraucher ändert den Strom, nicht das Feld des Magneten." },
    { text: "Die Spule wird schwerer.", grund: "„Die Spule wird schwerer“: Die Masse bleibt gleich, die Gegenkraft wächst." },
  ], h: "Wo kommt die elektrische Energie her?", e: "Lenz sichert, dass für elektrische Energie mechanische aufgewendet werden muss." },
  { f: "Ein Magnet fällt durch eine Kupferröhre und braucht sehr lange. Was geschieht mit der Energie?", r: "Höhenenergie wird Wärme, er fällt langsamer.", w: [
    { text: "Seine Höhenenergie bleibt erhalten.", grund: "„Seine Höhenenergie bleibt erhalten“: Ein Teil wird in Wärme umgewandelt, die Höhenenergie nimmt ab." },
    { text: "Seine Höhenenergie wird vernichtet.", grund: "„Seine Höhenenergie wird vernichtet“: Energie wird umgewandelt, nicht vernichtet." },
    { text: "Sie wird dauerhaft als Magnetfeldenergie gespeichert.", grund: "„Sie wird dauerhaft Magnetfeldenergie“: Das Feld verschwindet nach dem Fall, die Energie bleibt als Wärme." },
  ], h: "Überlege, welche Energieformen beteiligt sind.", e: "Die Bewegung des Magneten induziert Ströme, die ihn bremsen und die Röhre erwärmen." },
  { f: "Welche Aussage über den Induktionsstrom ist richtig?", r: "Er arbeitet gegen die Ursache, deshalb bleibt Energie erhalten.", w: [
    { text: "Er arbeitet für die Ursache, deshalb entsteht dabei Energie aus dem Nichts.", grund: "„arbeitet für die Ursache, deshalb entsteht Energie“: Das widerspricht der Energieerhaltung." },
    { text: "Er arbeitet unabhängig von der Ursache.", grund: "„arbeitet unabhängig von der Ursache“: Die Richtung hängt gerade von der Ursache ab." },
    { text: "Er gibt es nur in Metallen.", grund: "„gibt es nur in Metallen“: Induktion gibt es in jedem Leiter, nicht nur in Metallen." },
  ], h: "Was würde bei verstärkender Wirkung passieren?", e: "Die Regel von Lenz ist die Folge des Energieerhaltungssatzes." },
  { f: "Die Wirbelstrombremse eines Zuges nutzt ...", r: "Ströme in der Schiene, die berührungslos bremsen.", w: [
    { text: "Reibung zwischen Magnet und Schiene.", grund: "„Reibung zwischen Magnet und Schiene“: Die Bremse arbeitet ohne Berührung." },
    { text: "Anziehende Kräfte zwischen dem Magneten und der Schiene.", grund: "„Anziehende Kräfte zwischen Magnet und Schiene“: Die Bremsung kommt von den Induktionsströmen." },
    { text: "den Luftwiderstand.", grund: "„den Luftwiderstand“: Der Luftwiderstand hat mit der Wirbelstrombremse nichts zu tun." },
  ], h: "Ein Magnet bewegt sich über einen Leiter.", e: "Die Induktionsströme in der Schiene bremsen berührungslos." },
  { f: "Ein Magnet fällt durch eine Spule. Wird die Spule kurzgeschlossen, fällt er langsamer. Warum?", r: "Mehr Strom bedeutet stärkere Bremsung.", w: [
    { text: "Der Widerstand ändert nichts.", grund: "„Der Widerstand ändert nichts“: Der Widerstand bestimmt, wie viel Strom fließt und wie stark gebremst wird." },
    { text: "Mit größerem Widerstand bremst es stärker.", grund: "„Mit größerem Widerstand bremst es stärker“: Ein größerer Widerstand verkleinert den Strom und die Bremsung." },
    { text: "Ohne Widerstand fällt er frei.", grund: "„Ohne Widerstand fällt er frei“: Gerade der Kurzschluss lässt den größten Strom fließen." },
  ], h: "Wie hängt der Induktionsstrom vom Widerstand ab?", e: "Kleiner Widerstand, großer Strom, starke Bremsung." },
  { f: "Der Fluss durch eine Leiterschleife nimmt zu. Wie wirkt das Induktionsfeld?", r: "Es zeigt gegen das äußere Feld.", w: [
    { text: "Es zeigt mit dem äußeren Feld.", grund: "„Es zeigt mit dem äußeren Feld“ würde den Zuwachs verstärken." },
    { text: "Es steht senkrecht zum äußeren Feld.", grund: "„Es steht senkrecht zum äußeren Feld“: Das Induktionsfeld liegt parallel zur Feldachse." },
    { text: "Es ist null.", grund: "„Es ist null“: Der Induktionsstrom erzeugt ein Gegenfeld." },
  ], h: "Der Zuwachs soll gebremst werden.", e: "Bei zunehmendem Fluss wirkt das Induktionsfeld entgegen." },
];

// ===========================================================================
// 3.3 Wechselspannung und Wechselstrom

const genL1: Gen = (rng) => {
  const cosFluss = rng() < 0.5;
  const fluss = cosFluss ? "cos(x)" : "sin(x)";
  const richtig = cosFluss ? "sin(x)" : "-cos(x)"; // U ~ -dΦ/dt
  const alle = ["sin(x)", "-sin(x)", "cos(x)", "-cos(x)"];
  const namen: Record<string, string> = { "sin(x)": "Sinuskurve", "-sin(x)": "negative Sinuskurve", "cos(x)": "Kosinuskurve", "-cos(x)": "negative Kosinuskurve" };
  const o = shuffled(rng, alle);
  const fehler = o.flatMap((k, option) => k === richtig ? [] : [{ option, message: `„${namen[k]}“ passt nicht: Die Spannung ist die negative Steigung des Flusses, nicht diese Kurve.` }]);
  return { context: cosFluss ? "Φ Kosinus" : "Φ Sinus", intro: [...intro(`${pick(rng, ["Eine Leiterschleife", "Die Spule eines Generators", "Eine Drahtschleife", "Der Anker eines Modellgenerators", "Eine Rechteckspule", "Die Leiterschleife im Praktikumsversuch"])} rotiert in einem homogenen Magnetfeld. ${cosFluss ? "Der Fluss ist zur Zeit 0 am größten:" : "Der Fluss ist zur Zeit 0 gleich 0 und wächst dann an:"} Das Bild zeigt den Verlauf $\\Phi(t)$.`), sinKarte(fluss, "$\\Phi$")],
    steps: [step(pick(rng, ["Welches Diagramm zeigt die Induktionsspannung $U(t)$, die sich aus $U(t) = -N \\cdot \\frac{\\mathrm{d}\\Phi}{\\mathrm{d}t}$ ergibt?", "Wähle das Diagramm, das die Induktionsspannung $U(t) = -N \\cdot \\frac{\\mathrm{d}\\Phi}{\\mathrm{d}t}$ darstellt.", "Welche Kurve gehört zur Induktionsspannung $U(t)$ nach $U(t) = -N \\cdot \\frac{\\mathrm{d}\\Phi}{\\mathrm{d}t}$?"]), [{ t: "choice", options: o.map((k) => namen[k]!), answer: [o.indexOf(richtig)], cards: o.map((k) => sinKarte(k, "$U$")), mistakes: fehler } as Content],
      "Die Spannung ist 0, wo der Fluss seine Extremwerte hat, und am größten, wo der Fluss am stärksten steigt oder fällt. Beachte das Minuszeichen.", cosFluss ? "Aus $\\Phi = \\Phi_{0} \\cdot \\cos(\\omega t)$ folgt $U = N \\cdot \\Phi_{0} \\cdot \\omega \\cdot \\sin(\\omega t)$." : "Aus $\\Phi = \\Phi_{0} \\cdot \\sin(\\omega t)$ folgt $U = -N \\cdot \\Phi_{0} \\cdot \\omega \\cdot \\cos(\\omega t)$.")] };
};
const UGEN: Rel = { gl: "U_0 = N · B · A · ω", links: "U_0", rechts: "N*B*A*ω", sym: ["U_0", "N", "B", "A", "ω"], loes: { N: "U_0/(B*A*ω)", B: "U_0/(N*A*ω)", ω: "U_0/(N*B*A)" },
  falsch: [{ gleichung: "U_0 = (N · B · A) / ω", grund: "Je schneller die Schleife rotiert, desto größer die Spannung: $\\omega$ steht im Zähler." }, { gleichung: "U_0 = N · B · A", grund: "Die Kreisfrequenz $\\omega$ fehlt: Eine ruhende Schleife liefert keine Spannung." }, { gleichung: "U_0 = (B · A · ω) / N", grund: "Mehr Windungen bedeuten mehr Spannung: $N$ steht im Zähler." }] };
const genL2: Gen = (rng) => {
  const N = pick(rng, [50, 100, 200, 500, 1000]), B = pick(rng, [50, 100, 200, 500]), A = pick(rng, [50, 100, 200, 400]), f = pick(rng, [10, 25, 50]);
  const w = 2 * Math.PI * f;
  return rechnen(rng, { stufe: 2, rel: UGEN, ziel: "U_0", context: "Scheitelwert Generator", vals: { N: [N, "1"], B: [B, "mT"], A: [A, "cm²"], ω: [rund(w, 5), "rad/s"] }, einheit: "V", units: ["V", "mV", "kV", "mT"],
    aufgabe: `Eine Leiterschleife mit ${N} Windungen und der Fläche ${sg(A, "cm²", "A")} rotiert mit der Frequenz ${sg(f, "Hz", "f")} in einem homogenen Magnetfeld mit ${sg(B, "mT", "B")}.`,
    vor: [step("Berechne die Kreisfrequenz $\\omega = 2 \\cdot \\pi \\cdot f$.", [{ t: "groesse", draw: { gap: "groesse", answer: rund(w, 4), unit: "rad/s", unitMode: "any", relTolerance: 0.01, label: "$\\omega =$", units: ["rad/s", "Hz", "1/s", "s"] } }],
      "Setze die Frequenz ein und multipliziere mit $2 \\cdot \\pi$.", `$2 \\cdot \\pi \\cdot ${f}\\,\\mathsf{Hz}$ ergibt ${sg(rund(w, 4), "rad/s", "ω")}.`)],
    hint: "Rechne $B$ in Tesla und $A$ in Quadratmetern, dann setze alles in $U_{0} = N \\cdot B \\cdot A \\cdot \\omega$ ein.", relTol: 0.03 });
};
const GEN_3: Frage[] = [
  { f: "Wo hat die Induktionsspannung eines Generators ihre Nulldurchgänge?", r: "Wo der Fluss maximal ist.", w: [
    { text: "Wo die Fläche parallel zum Feld liegt.", grund: "„Wo die Fläche parallel zum Feld liegt“: Dort ist der Fluss 0, nicht maximal." },
    { text: "Immer nach einer Viertelumdrehung.", grund: "„Immer nach einer Viertelumdrehung“: Die Lage hängt vom Startpunkt ab, nicht von einer festen Vierteldrehung." },
    { text: "Es gibt keine Nulldurchgänge.", grund: "„Es gibt keine Nulldurchgänge“: Die Sinuskurve hat zwei Nulldurchgänge pro Umlauf." },
  ], h: "Spannung entsteht durch die Änderung des Flusses.", e: "Im Maximum des Flusses ist die Steigung von $\\Phi(t)$ gleich 0 und damit auch $U$." },
  { f: "Wo ist die Induktionsspannung eines Generators am größten?", r: "Wo sich der Fluss am schnellsten ändert.", w: [
    { text: "Wo die Fläche senkrecht zum Feld steht.", grund: "„Wo die Fläche senkrecht zum Feld steht“: Dort ist der Fluss maximal, seine Änderung aber null." },
    { text: "Wenn die Schleife in Ruhe ist.", grund: "„Wenn die Schleife in Ruhe ist“: Ohne Bewegung ändert sich der Fluss nicht." },
    { text: "Wenn der Fluss maximal ist.", grund: "„Wenn der Fluss maximal ist“: Im Maximum ist die Änderung 0, die Spannung also auch 0." },
  ], h: "Die Spannung ist die Steigung von $\\Phi(t)$.", e: "Beim Nulldurchgang des Flusses ist seine Änderungsrate am größten." },
  { f: "Der Fluss durch die Schleife hat zur Zeit $t$ ein Maximum. Was gilt für die Spannung?", r: "Sie ist null.", w: [
    { text: "Sie ist maximal.", grund: "„Sie ist maximal“: Im Flussmaximum ist die Steigung 0, die Spannung also auch 0." },
    { text: "Sie ist minimal.", grund: "„Sie ist minimal“: Auch am Minimum ist die Steigung null." },
    { text: "Sie ist immer positiv.", grund: "„Sie ist immer positiv“: Die Spannung wechselt beim Nulldurchgang das Vorzeichen." },
  ], h: "Betrachte die Tangente an $\\Phi(t)$.", e: "Am Maximum ist die Steigung 0." },
  { f: "Der Fluss durch die Schleife ist gleich 0. Was gilt für die Spannung?", r: "Sie ist im Betrag maximal.", w: [
    { text: "Sie ist ebenfalls 0.", grund: "„Sie ist ebenfalls 0“: Beim Nulldurchgang des Flusses ist seine Steigung am größten." },
    { text: "Sie ist halb so groß wie das Maximum.", grund: "„Sie ist halb so groß wie das Maximum“: Beim Nulldurchgang ist die Steigung voll, nicht halb." },
    { text: "Sie ist immer positiv.", grund: "„Sie ist immer positiv“: Die Spannung wechselt das Vorzeichen." },
  ], h: "Der Nulldurchgang einer Sinuskurve hat die größte Steigung.", e: "Beim Nulldurchgang von $\\Phi$ ist $\\left|\\frac{\\mathrm{d}\\Phi}{\\mathrm{d}t}\\right|$ maximal." },
  { f: "Du verdoppelst die Drehzahl des Generators. Was passiert mit dem Scheitelwert und der Frequenz der Spannung?", r: "Beide verdoppeln sich.", w: [
    { text: "Nur der Scheitelwert verdoppelt sich.", grund: "„Nur der Scheitelwert verdoppelt sich“: Mit doppelter Drehzahl verdoppelt sich auch die Frequenz." },
    { text: "Nur die Frequenz verdoppelt sich.", grund: "„Nur die Frequenz verdoppelt sich“: $U_0$ hängt über $\\omega$ auch von der Drehzahl ab." },
    { text: "Beides bleibt gleich.", grund: "„Beides bleibt gleich“: Drehzahl, Kreisfrequenz und Scheitelwert hängen zusammen." },
  ], h: "Betrachte $U_{0} = N \\cdot B \\cdot A \\cdot \\omega$.", e: "Mit doppeltem $\\omega$ ist $U_{0}$ doppelt so groß, und die Frequenz verdoppelt sich ebenfalls." },
  { f: "Welche Form hat die Induktionsspannung eines Generators mit gleichmäßig rotierender Schleife?", r: "Sinusförmig.", w: [
    { text: "Dreieckförmig.", grund: "„Dreieckförmig“: Der Fluss verläuft sinusförmig, seine Ableitung ebenfalls." },
    { text: "Rechteckförmig.", grund: "„Rechteckförmig“: Eine gleichmäßige Drehung erzeugt keine Sprünge." },
    { text: "Konstant.", grund: "„Konstant“: Der Fluss ändert sich ständig, die Spannung also auch." },
  ], h: "Der Fluss ist $\\Phi_{0} \\cdot \\cos(\\omega t)$.", e: "Die Ableitung einer Sinus- oder Kosinuskurve ist wieder eine Sinuskurve." },
  { f: "Ein Generator liefert bei kleiner Drehzahl keine Spannung. Warum?", r: "Der Fluss ändert sich zu langsam.", w: [
    { text: "Der Magnet ist zu stark.", grund: "„Der Magnet ist zu stark“: Ein starker Magnet würde die Spannung vergrößern." },
    { text: "Die Spule ist zu groß.", grund: "„Die Spule ist zu groß“: Eine große Fläche würde die Spannung vergrößern." },
    { text: "Die Windungszahl ist zu hoch.", grund: "„Die Windungszahl ist zu hoch“: Mehr Windungen würden die Spannung vergrößern." },
  ], h: "Die Spannung hängt von der Änderungsrate des Flusses ab.", e: "Bei kleiner Drehzahl ändert sich der Fluss langsam, die Spannung wird klein." },
  { f: "Ein Generator wird mit einem Verbraucher belastet. Warum dreht er schwerer?", r: "Der Strom bremst nach Lenz.", w: [
    { text: "Die Reibung steigt.", grund: "„Die Reibung steigt“: Die zusätzliche Last kommt von der Induktion." },
    { text: "Das Feld wird stärker.", grund: "„Das Feld wird stärker“: Der Verbraucher ändert den Strom, nicht das Feld." },
    { text: "Die Spule wird schwerer.", grund: "„Die Spule wird schwerer“: Die Masse bleibt gleich, die Gegenkraft wächst." },
  ], h: "Die elektrische Energie muss irgendwoher kommen.", e: "Der Induktionsstrom wirkt der Bewegung entgegen." },
];
const stammform = (u: string) => u === "sin(x)" ? "cos(x)" : u === "-sin(x)" ? "-cos(x)" : u === "cos(x)" ? "-sin(x)" : "sin(x)";
const genL3: Gen = (rng) => {
  const u = pick(rng, ["sin(x)", "-sin(x)", "cos(x)", "-cos(x)"]);
  const phi = stammform(u);
  const namen: Record<string, string> = { "sin(x)": "Sinuskurve", "-sin(x)": "negative Sinuskurve", "cos(x)": "Kosinuskurve", "-cos(x)": "negative Kosinuskurve" };
  const o = shuffled(rng, ["sin(x)", "-sin(x)", "cos(x)", "-cos(x)"]);
  const fehler = o.flatMap((k, option) => k === phi ? [] : [{ option, message: `„${namen[k]}“ ist nicht die Stammfunktion: Leite diese Kurve ab, dann entsteht nicht die gezeigte Spannung.` }]);
  return { intro: [...intro("Die Induktionsspannung eines Generators verläuft wie im Bild. Das Bild zeigt $U(t)$."), sinKarte(u, "$U$")],
    steps: [
      step("Welches Diagramm zeigt den Fluss $\\Phi(t)$?", [{ t: "choice", options: o.map((k) => namen[k]!), answer: [o.indexOf(phi)], cards: o.map((k) => sinKarte(k, "$\\Phi$")), mistakes: fehler } as Content],
        "Der Fluss ist die Stammfunktion der Spannung: Aus $U = -\\frac{\\mathrm{d}\\Phi}{\\mathrm{d}t}$ folgt $\\Phi$ durch Aufleiten.", "Zu $U(t)$ gehört $\\Phi(t)$ als Stammfunktion."),
      frageSchritt(rng, pick(rng, GEN_3)),
    ], context: "U(t) zu Φ(t)" };
};

// ---- ind-effektivwert
const effSzenen = [
  { ort: "Eine Steckdose", ueff: 230, u0: 325 },
  { ort: "Ein Netzgerät", ueff: 12, u0: 17 },
  { ort: "Ein Trafo", ueff: 24, u0: 34 },
  { ort: "Ein Funktionsgenerator", ueff: 6, u0: 8.5 },
  { ort: "Ein Wechselspannungsnetzteil", ueff: 110, u0: 156 },
  { ort: "Ein Labornetzteil", ueff: 50, u0: 71 },
  { ort: "Ein Signalgenerator", ueff: 100, u0: 141 },
  { ort: "Eine Steckdose im Ausland", ueff: 120, u0: 170 },
  { ort: "Ein Wechselrichter", ueff: 48, u0: 68 },
  { ort: "Ein Klingeltrafo", ueff: 8, u0: 11.3 },
  { ort: "Eine Modellbahn", ueff: 16, u0: 22.6 },
  { ort: "Ein Ladegerät", ueff: 5, u0: 7.1 },
];
const effL1: Gen = (rng) => {
  const nachU0 = rng() < 0.4;
  const f = pick(rng, effSzenen);
  return { context: nachU0 ? "Scheitelwert gesucht" : "Effektivwert gesucht", intro: intro(`${f.ort} liefert Wechselspannung. Es gilt $U_{\\mathrm{eff}} = \\frac{U_{0}}{\\sqrt{2}}$ mit $\\sqrt{2} \\approx 1{,}41$.`),
    steps: [nachU0
      ? step(`Der Effektivwert beträgt ${sg(f.ueff, "V", "U_eff")}. Wie groß ist der Scheitelwert?`, [{ t: "groesse", draw: { gap: "groesse", answer: f.u0, unit: "V", unitMode: "any", relTolerance: 0.02, label: "$U_{0} =$", units: ["V", "mV", "kV", "A"] } }], "Löse nach $U_{0}$ auf: Multipliziere mit $\\sqrt{2}$.", `$\\sqrt{2} \\cdot ${de(f.ueff)}\\,\\mathsf{V}$ ergibt ${sg(f.u0, "V", "U_0")}.`)
      : step(`Der Scheitelwert beträgt ${sg(f.u0, "V", "U_0")}. Wie groß ist der Effektivwert?`, [{ t: "groesse", draw: { gap: "groesse", answer: f.ueff, unit: "V", unitMode: "any", relTolerance: 0.02, label: "$U_{\\mathrm{eff}} =$", units: ["V", "mV", "kV", "A"] } }], "Teile den Scheitelwert durch $\\sqrt{2}$.", `$\\frac{${de(f.u0)}\\,\\mathsf{V}}{\\sqrt{2}}$ ergibt ${sg(f.ueff, "V", "U_eff")}.`)] };
};
const effL2: Gen = (rng) => {
  const a = skalaAblesen({ art: "oszilloskop", stufe: 1 }, rng);
  const g = a.geraet as unknown as { spannung: number; kurve: { amplitude: number } };
  const U0 = rund(g.kurve.amplitude * g.spannung, 4);
  const ueff = rund(U0 / Math.SQRT2, 2);
  return { intro: a.intro, steps: [
    step("Lies den Scheitelwert $U_0$ der Wechselspannung ab. Zähle die Kästchen von der Mittellinie bis zum Hochpunkt.", [{ t: "groesse", draw: { gap: "groesse", answer: U0, unit: "V", unitMode: "any", absTolerance: rund(0.1 * g.spannung * 1.001, 4), label: "$U_0 =$", units: ["V", "mV", "kV", "A"] } }],
      "Die Spannung je Kästchen steht unter dem Schirm.", `Der Scheitelwert ist ${sg(U0, "V", "U_0")}.`),
    step("Berechne den Effektivwert. Runde auf zwei Nachkommastellen.", [{ t: "groesse", draw: { gap: "groesse", answer: ueff, unit: "V", unitMode: "any", relTolerance: 0.02, label: "$U_{\\mathrm{eff}} =$", units: ["V", "mV", "kV", "A"] } }],
      "Teile den Scheitelwert durch $\\sqrt{2} \\approx 1{,}41$.", `$\\frac{${de(U0)}\\,\\mathsf{V}}{\\sqrt{2}}$ ergibt ${sg(ueff, "V", "U_eff")}.`),
  ], context: "Oszillogramm" };
};
const effL3: Gen = (rng) => {
  const u0 = pick(rng, [17, 34, 71, 141, 325]), Rr = pick(rng, [10, 20, 50, 100, 230]);
  const ueff = rund(u0 / Math.SQRT2, 3), P = rund(ueff * ueff / Rr, 3);
  return { context: "Leistung an Widerstand", intro: intro(`Eine Wechselspannung mit dem Scheitelwert ${sg(u0, "V", "U_0")} liegt an einem Widerstand von ${sg(Rr, "Ω", "R")}. Es gilt $U_{\\mathrm{eff}} = \\frac{U_{0}}{\\sqrt{2}}$ und $P = \\frac{U_{\\mathrm{eff}}^{2}}{R}$.`),
    steps: [
      step("Berechne den Effektivwert der Spannung.", [{ t: "groesse", draw: { gap: "groesse", answer: ueff, unit: "V", unitMode: "any", relTolerance: 0.02, label: "$U_{\\mathrm{eff}} =$", units: ["V", "mV", "kV", "W"] } }], "Teile den Scheitelwert durch $\\sqrt{2}$.", `Der Effektivwert ist ${sg(ueff, "V", "U_eff")}.`),
      step("Berechne die mittlere Leistung am Widerstand.", [{ t: "groesse", draw: { gap: "groesse", answer: P, unit: "W", unitMode: "any", relTolerance: 0.03, label: "$P =$", units: ["W", "kW", "mW", "V"] } }], "Quadriere den Effektivwert und teile durch den Widerstand.", `$\\frac{U_{\\mathrm{eff}}^{2}}{R}$ ergibt etwa ${sg(P, "W", "P")}. Mit dem Scheitelwert allein wäre die Leistung doppelt so groß.`),
    ] };
};

// ===========================================================================
// 3.4 Selbstinduktion

const selbstL1: Gen = (rng) => {
  const einschalten = rng() < 0.5;
  const opts = einschalten
    ? [
      { k: "exp", t: "Die Stromstärke steigt allmählich an.", fn: "1-exp(-1.5*x)", grund: "" },
      { k: "sprung", t: "Die Stromstärke springt sofort auf den Endwert.", fn: "0.8", grund: "„Sofort auf den Endwert“ ignoriert die Selbstinduktion: Die Spule bremst jede Änderung der Stromstärke." },
      { k: "linear", t: "Die Stromstärke steigt linear immer weiter.", fn: "0.3*x", grund: "„Linear immer weiter“ passt nicht: Der Strom nähert sich einem Endwert, weil die Spannung begrenzt ist." },
      { k: "ab", t: "Die Stromstärke fällt exponentiell.", fn: "exp(-1.5*x)", grund: "„Fällt exponentiell“ beschreibt das Ausschalten, nicht das Einschalten." },
    ]
    : [
      { k: "exp", t: "Die Stromstärke fällt allmählich auf null ab.", fn: "exp(-1.5*x)", grund: "" },
      { k: "sprung", t: "Die Stromstärke fällt sofort auf null.", fn: "0", grund: "„Sofort auf null“ ignoriert die Selbstinduktion: Die Spule hält den Strom aufrecht." },
      { k: "linear", t: "Die Stromstärke fällt linear und wird negativ.", fn: "1-0.5*x", grund: "„Linear und negativ“ passt nicht: Der Strom klingt ab, ohne das Vorzeichen zu wechseln." },
      { k: "an", t: "Die Stromstärke steigt allmählich an.", fn: "1-exp(-1.5*x)", grund: "„Steigt an“ beschreibt das Einschalten, nicht das Ausschalten." },
    ];
  const o = shuffled(rng, opts);
  const mistakes = o.flatMap((x, option) => x.grund ? [{ option, message: x.grund }] : []);
  return { context: einschalten ? "Einschalten" : "Ausschalten", intro: intro(`${pick(rng, ["Eine Spule mit großer Induktivität", "Eine Spule mit Eisenkern", "Eine Drossel mit vielen Windungen", "Eine Spule mit 1000 Windungen und Eisenkern", "Die Feldspule eines Versuchs", "Eine lange Spule mit großer Windungszahl"])} liegt in Reihe mit einem Widerstand an einer Gleichspannungsquelle. Der Schalter wird ${einschalten ? "geschlossen" : "geöffnet, ohne dass ein Funke entsteht (der Strom fließt noch über eine Diode)"}.`),
    steps: [step(pick(rng, [`Welches Diagramm zeigt die Stromstärke $I(t)$ nach dem ${einschalten ? "Einschalten" : "Ausschalten"}?`, `Wie verläuft die Stromstärke $I(t)$ nach dem ${einschalten ? "Einschalten" : "Ausschalten"}?`, `Wähle den Verlauf der Stromstärke $I(t)$ nach dem ${einschalten ? "Schließen" : "Öffnen"} des Schalters.`]), [{ t: "choice", options: o.map((x) => x.t), answer: [o.findIndex((x) => x.k === "exp")], cards: o.map((x) => stromKarte(x.fn, x.k === "linear" && !einschalten ? [-0.3, 1.3] : [-0.2, 1.3])), mistakes } as Content],
      "Die Spule wehrt sich gegen jede Änderung der Stromstärke.", einschalten ? "Die Selbstinduktionsspannung wirkt dem Anstieg des Stroms entgegen: Der Strom steigt allmählich." : "Die Selbstinduktionsspannung hält den Strom aufrecht: Er klingt allmählich ab.")] };
};
const SELBST_2: Frage[] = [
  { f: "Eine Lampe liegt in Reihe mit einer Spule. Beim Einschalten leuchtet sie verzögert auf. Warum?", r: "Die Gegenspannung bremst den Anstieg.", w: [
    { text: "Die Spule speichert zuerst Ladung.", grund: "„Die Spule speichert zuerst Ladung“: Eine Spule speichert Energie im Magnetfeld, keine Ladung wie ein Kondensator." },
    { text: "Die Lampe muss sich erst erwärmen.", grund: "„Die Lampe muss sich erst erwärmen“: Die Verzögerung kommt von der Spule, nicht von der Lampe." },
    { text: "Die Spule wird zuerst entmagnetisiert.", grund: "„Die Spule wird zuerst entmagnetisiert“: Beim Einschalten baut sich das Feld erst auf." },
  ], h: "Ein wachsender Strom erzeugt ein wachsendes Feld in der Spule.", e: "Das wachsende Feld induziert eine Spannung gegen die Quelle (Lenz)." },
  { f: "Zwei gleiche Lampen: Eine in Reihe mit einer Spule, die andere mit einem Widerstand. Beim Einschalten leuchtet die Lampe mit Spule später auf. Welche Aussage ist richtig?", r: "Die Gegenspannung verlangsamt den Anstieg.", w: [
    { text: "Die Spule nimmt dauerhaft Strom auf und wirkt wie ein Widerstand.", grund: "„Die Spule nimmt dauerhaft Strom auf“: Im Endzustand ist der Strom konstant, die Spule wirkt nur über ihren Widerstand." },
    { text: "Die Spule sperrt den Strom ganz.", grund: "„Die Spule sperrt den Strom ganz“: Der Strom fließt, nur langsamer ansteigend." },
    { text: "Die Lampe mit Spule bleibt heller.", grund: "„Die Lampe mit Spule bleibt heller“: Nach dem Anstieg leuchten beide gleich." },
  ], h: "Im Endzustand ist der Strom konstant.", e: "Nach dem Anstieg ist keine Selbstinduktionsspannung mehr vorhanden." },
  { f: "Wovon hängt die Zeit ab, die der Strom zum Anstieg beim Einschalten einer Spule braucht?", r: "Von $L$ und $R$.", w: [
    { text: "Nur von der Spannung der Quelle.", grund: "„Nur von der Spannung der Quelle“: Die Spannung bestimmt den Endwert, nicht die Zeitkonstante." },
    { text: "Nur vom Drahtdurchmesser.", grund: "„Nur vom Drahtdurchmesser“: Der Durchmesser geht über den Widerstand ein, aber $L$ fehlt." },
    { text: "Nur von der Windungszahl.", grund: "„Nur von der Windungszahl“: Die Windungszahl bestimmt $L$, aber auch $R$ zählt." },
  ], h: "Eine größere Induktivität verlangsamt den Vorgang.", e: "Die Zeitkonstante ist $\\tau = \\frac{L}{R}$." },
  { f: "Ein Eisenkern wird in die Spule geschoben. Was geschieht beim Einschalten des Stroms?", r: "Der Strom steigt langsamer an.", w: [
    { text: "Der Strom steigt schneller an.", grund: "„Der Strom steigt schneller an“: Der Kern erhöht $L$, die Zeitkonstante wird größer." },
    { text: "Der Strom ändert sich gar nicht.", grund: "„Der Strom ändert sich gar nicht“: Der Kern verändert das Feld und damit $L$." },
    { text: "Der Strom kehrt sich um.", grund: "„Der Strom kehrt sich um“: Der Kern ändert nur die Zeit, nicht die Richtung." },
  ], h: "Ein Eisenkern verstärkt das Feld und die Induktion.", e: "Mit Kern ist $L$ größer, die Zeitkonstante wächst." },
  { f: "Wie groß ist die Selbstinduktionsspannung im Moment des Einschaltens im Vergleich zur Quellenspannung?", r: "Sie hebt die Quellenspannung fast auf.", w: [
    { text: "Sie ist sehr viel kleiner als die Quellenspannung.", grund: "„Sie ist sehr viel kleiner als die Quellenspannung“: Im ersten Moment ändert sich der Strom am schnellsten, die Gegenspannung ist groß." },
    { text: "Sie ist doppelt so groß wie die Quellenspannung.", grund: "„Sie ist doppelt so groß wie die Quellenspannung“: Sie kann die Quellenspannung höchstens ausgleichen, nicht verdoppeln." },
    { text: "Sie ist im ersten Moment null.", grund: "„Sie ist im ersten Moment null“: Gerade im ersten Moment ist die Stromänderung am größten." },
  ], h: "Im ersten Moment ändert sich der Strom am schnellsten.", e: "Die Gegenspannung hebt die Quellenspannung zunächst auf." },
  { f: "Der Strom in der Spule hat seinen Endwert erreicht und ändert sich nicht mehr. Wie groß ist die Selbstinduktionsspannung?", r: "0, der Strom ändert sich nicht mehr.", w: [
    { text: "So groß wie die Quellenspannung der angeschlossenen Quelle.", grund: "„So groß wie die Quellenspannung“: Bei konstantem Strom gibt es keine Induktion." },
    { text: "Größer als im ersten Moment.", grund: "„Größer als im ersten Moment“: Im ersten Moment ist die Änderung am größten, danach sinkt sie." },
    { text: "Sie bleibt negativ.", grund: "„Sie bleibt negativ“: Ohne Änderung ist die Spannung null." },
  ], h: "Die Selbstinduktionsspannung ist $L \\cdot \\frac{\\Delta I}{\\Delta t}$.", e: "Bei konstantem Strom ist $\\frac{\\Delta I}{\\Delta t} = 0$." },
  { f: "Beim Öffnen des Schalters sinkt der Strom schnell. Was gilt für die Selbstinduktionsspannung?", r: "Sie wird groß und wirkt dem Abfall entgegen.", w: [
    { text: "Sie wird klein, weil der Strom sinkt.", grund: "„Sie wird klein, weil der Strom sinkt“: Gerade die schnelle Abnahme erzeugt eine große Spannung." },
    { text: "Sie bleibt gleich der Quellenspannung der angeschlossenen Quelle.", grund: "„Sie bleibt gleich der Quellenspannung“: Die Selbstinduktion kann die Quellenspannung weit übertreffen." },
    { text: "Sie ist 0, weil der Kreis offen ist.", grund: "„Sie ist 0, weil der Kreis offen ist“: Die Spannung entsteht auch ohne geschlossenen Kreis, der Funke zeigt sie." },
  ], h: "$U = L \\cdot \\frac{\\Delta I}{\\Delta t}$: Was geschieht mit $\\Delta t$?", e: "Kleine Zeit, große Stromänderung, hohe Spannung." },
  { f: "Wodurch entsteht die Selbstinduktion in einer Spule?", r: "Durch das eigene sich ändernde Magnetfeld.", w: [
    { text: "Durch die Bewegung der Spule im Magnetfeld der Erde.", grund: "„Durch die Bewegung der Spule im Erdfeld“: Die Selbstinduktion braucht keine Bewegung nach außen." },
    { text: "Durch die Ladung auf den Windungen.", grund: "„Durch die Ladung auf den Windungen“: Eine Spule speichert keine Ladung wie ein Kondensator." },
    { text: "Durch den Widerstand des Drahtes.", grund: "„Durch den Widerstand des Drahtes“: Der Widerstand begrenzt den Strom, er erzeugt keine Induktion." },
  ], h: "Der Strom erzeugt selbst ein Feld in der Spule.", e: "Jede Änderung des eigenen Feldes induziert eine Spannung in der Spule." },
];
const SELBST_3: Frage[] = [
  { f: "Du unterbrichst den Stromkreis einer Spule mit einem Schalter. Am Schalter entsteht ein Funke. Warum?", r: "Die schnelle Stromänderung erzeugt hohe Spannung.", w: [
    { text: "Die Quelle liefert beim Öffnen des Schalters mehr Spannung.", grund: "„Die Quelle liefert beim Öffnen mehr Spannung“: Die Quelle bleibt gleich, die Spule erzeugt die Spitze." },
    { text: "Der Schalter lädt sich beim Öffnen auf.", grund: "„Der Schalter lädt sich beim Öffnen auf“: Die Spannung kommt aus der Spule, nicht aus dem Schalter." },
    { text: "Die Spule erzeugt dabei Ladung.", grund: "„Die Spule erzeugt dabei Ladung“: Ladungen werden nicht erzeugt, nur verschoben." },
  ], h: "$U = L \\cdot \\frac{\\Delta I}{\\Delta t}$: Was geschieht mit $\\Delta t$?", e: "Kleine Zeit, große Stromänderung, hohe Spannung." },
  { f: "Wozu dient eine Freilaufdiode parallel zu einer Spule?", r: "Sie führt den Strom weiter und dämpft die Spitze.", w: [
    { text: "Sie erhöht den Strom in der Spule dauerhaft.", grund: "„Sie erhöht den Strom in der Spule dauerhaft“: Die Diode leitet nur beim Abschalten." },
    { text: "Sie sperrt den Strom in beiden Richtungen.", grund: "„Sie sperrt den Strom in beiden Richtungen“: Dann könnte der Strom nicht auslaufen." },
    { text: "Sie lädt die Spule wie einen Kondensator auf und speichert Ladung.", grund: "„Sie lädt die Spule wie einen Kondensator auf“: Eine Spule speichert Energie im Feld, keine Ladung." },
  ], h: "Beim Abschalten soll der Strom ohne Funken auslaufen.", e: "Der Strom fließt über die Diode, die Energie wird allmählich abgebaut." },
  { f: "Eine Glimmlampe leuchtet, wenn man eine Spule vom Netz trennt, obwohl sie 70 V braucht und die Quelle nur 6 V hat. Wie ist das möglich?", r: "Der schnell fallende Strom induziert hohe Spannung.", w: [
    { text: "Die Spule speichert die Spannung der Quelle.", grund: "„Die Spule speichert die Spannung der Quelle“: Sie speichert Energie im Feld, keine Spannung." },
    { text: "Die Quelle liefert beim Abschalten des Stromkreises mehr Spannung.", grund: "„Die Quelle liefert beim Abschalten mehr Spannung“: Die Quelle bleibt bei 6 V, die Spule liefert die Spitze." },
    { text: "Die Lampe braucht weniger als 70 V.", grund: "„Die Lampe braucht weniger als 70 V“: Die Zündspannung der Glimmlampe bleibt 70 V." },
  ], h: "Die Selbstinduktionsspannung kann größer sein als die Quellenspannung.", e: "$U_{\\mathrm{ind}} = L \\cdot \\frac{\\Delta I}{\\Delta t}$ ist bei kleinem $\\Delta t$ groß." },
  { f: "Beim Zünden einer Leuchtstofflampe entsteht beim Öffnen des Starters ein kurzer Hochspannungsimpuls. Wie nennt man das Prinzip?", r: "Selbstinduktion der Drossel beim Abschalten.", w: [
    { text: "Influenz zwischen den beiden Elektroden der Lampe.", grund: "„Influenz zwischen den Elektroden der Lampe“: Influenz verschiebt Ladungen, hier entsteht die Spitze in der Drossel." },
    { text: "Reibungselektrizität im Starterkontakt.", grund: "„Reibungselektrizität im Starterkontakt“: Reibung erzeugt keine so hohe Spannung." },
    { text: "Thermoelektrizität der Heizwendel.", grund: "„Thermoelektrizität der Heizwendel“: Wärme erzeugt hier keine Zündspannung." },
  ], h: "Eine Spule (Drossel) liegt im Kreis.", e: "Der plötzliche Abbruch des Spulenstroms erzeugt eine hohe Induktionsspannung." },
  { f: "Warum werden Schaltrelais oft mit einer Diode parallel zur Spule betrieben?", r: "Sie schützt den Transistor vor der Spitze.", w: [
    { text: "Sie erhöht die Schaltgeschwindigkeit.", grund: "„Sie erhöht die Schaltgeschwindigkeit“: Die Diode schützt, sie beschleunigt nicht." },
    { text: "Sie erzeugt das Magnetfeld der Spule.", grund: "„Sie erzeugt das Magnetfeld der Spule“: Das Feld kommt vom Spulenstrom." },
    { text: "Sie verbessert den Kontakt des Relais beim Schalten.", grund: "„Sie verbessert den Kontakt des Relais“: Der Kontakt hat mit der Diode nichts zu tun." },
  ], h: "Was geschieht beim Abschalten der Spule?", e: "Die Diode leitet den Induktionsstrom ab." },
  { f: "Wie hängt die Höhe der Spannungsspitze beim Abschalten mit der Abschaltzeit zusammen?", r: "Je kürzer die Abschaltzeit, desto höher die Spitze.", w: [
    { text: "Je kürzer die Abschaltzeit, desto niedriger die Spitze.", grund: "„Je kürzer die Abschaltzeit, desto niedriger die Spitze“: Kleine Zeit bedeutet große Änderungsrate." },
    { text: "Die Abschaltzeit hat keinen Einfluss.", grund: "„Die Abschaltzeit hat keinen Einfluss“: $\\Delta t$ steht im Nenner der Formel." },
    { text: "Die Spitze ist immer gleich der Quellenspannung.", grund: "„Die Spitze ist immer gleich der Quellenspannung“: Sie kann die Quellenspannung weit übertreffen." },
  ], h: "Betrachte $U = L \\cdot \\frac{\\Delta I}{\\Delta t}$.", e: "Kleines $\\Delta t$ bedeutet großes $\\frac{\\Delta I}{\\Delta t}$ und damit große Spannung." },
  { f: "Warum kann die Selbstinduktionsspannung größer sein als die Quellenspannung?", r: "Weil $L$ und die schnelle Änderung die Spannung bestimmen.", w: [
    { text: "Weil die Spule die Energie aus dem Magnetfeld verstärkt.", grund: "„Weil die Spule Energie aus dem Feld verstärkt“: Sie gibt gespeicherte Energie ab, sie verstärkt nichts." },
    { text: "Weil der Widerstand beim Öffnen steigt.", grund: "„Weil der Widerstand beim Öffnen steigt“: Der Widerstand begrenzt den Strom, er erzeugt keine Spannung." },
    { text: "Weil die Quelle kurzzeitig mehr liefert.", grund: "„Weil die Quelle kurzzeitig mehr liefert“: Die Quelle bleibt gleich, die Spule liefert die Spitze." },
  ], h: "Die Spule gibt die gespeicherte Feldenergie plötzlich ab.", e: "$U = L \\cdot \\frac{\\Delta I}{\\Delta t}$: Die Spule ist die Quelle der Spitze." },
  { f: "Ein Relais schaltet ab, der Funke soll vermieden werden. Welche Maßnahme hilft?", r: "Eine Diode parallel zur Spule.", w: [
    { text: "Ein größerer Widerstand in Reihe.", grund: "„Ein größerer Widerstand in Reihe“: Er verkleinert den Strom, verhindert die Spitze aber nicht." },
    { text: "Eine zweite Spule in Reihe.", grund: "„Eine zweite Spule in Reihe“: Sie vergrößert $L$ und damit die Spitze." },
    { text: "Ein Kondensator in Reihe zur Spule.", grund: "„Ein Kondensator in Reihe zur Spule“: In Reihe sperrt er den Gleichstrom, die Diode ist die richtige Wahl." },
  ], h: "Der Strom soll beim Abschalten weiterfließen können.", e: "Die Freilaufdiode übernimmt den Strom und baut die Energie ab." },
];

// ---- ind-induktivitaet
const indL1: Gen = (rng) => {
  const U = pick(rng, [2, 4, 5, 10, 12, 20]), dI = pick(rng, [0.5, 1, 2, 4]), dt = pick(rng, [0.01, 0.02, 0.05, 0.1, 0.2]);
  return gg(rng, { rel: R.LIND, ziel: "L", vals: { U_ind: [U, "V"], ΔI: [dI, "A"], Δt: [dt, "s"] }, stufe: 1, einheit: "mH", units: ["mH", "H", "µH", "V"], context: "L aus ΔI : Δt", namen: { U_ind: "Betrag der Induktionsspannung", ΔI: "Änderung der Stromstärke", Δt: "Zeitspanne" },
    zusammen: true, antwortsatz: false, umrechnen: false,
    aufgabe: `Ändert sich die Stromstärke in einer Spule gleichmäßig um ${sg(dI, "A", "ΔI")} in ${sg(dt, "s", "Δt")}, so tritt an der Spule die Selbstinduktionsspannung ${sg(U, "V", "U_ind")} auf. Wie groß ist die Induktivität der Spule?`, antwort: "Die Induktivität beträgt {wert}." });
};
const LSPU: Rel = { gl: "L = (μ_0 · μ_r · N^2 · A) / l", links: "L", rechts: "μ_0*μ_r*N^2*A/l", sym: ["L", "μ_0", "μ_r", "N", "A", "l"], loes: { N: "sqrt(L*l/(μ_0*μ_r*A))" },
  falsch: [{ gleichung: "L = (μ_0 · μ_r · N · A) / l", grund: "Die Windungszahl geht quadratisch ein: Sie bestimmt das Feld und die Zahl der Windungen, die die Spannung induzieren." }, { gleichung: "L = (μ_0 · μ_r · N^2 · l) / A", grund: "Eine größere Querschnittsfläche vergrößert $L$, eine größere Länge verkleinert sie: $A$ steht oben, $l$ unten." }, { gleichung: "L = (μ_0 · N^2 · A) · l", grund: "Eine längere Spule bei gleicher Windungszahl hat eine kleinere Induktivität: $l$ steht im Nenner." }] };
const IND_SPULEN = [
  { N: 100, A: 12, l: 10, mur: 100 },
  { N: 100, A: 8, l: 10, mur: 200 },
  { N: 100, A: 5, l: 10, mur: 400 },
  { N: 100, A: 12, l: 10, mur: 200 },
  { N: 100, A: 8, l: 10, mur: 400 },
  { N: 100, A: 8, l: 20, mur: 1000 },
  { N: 100, A: 12, l: 10, mur: 400 },
  { N: 100, A: 12, l: 20, mur: 1000 },
  { N: 300, A: 5, l: 25, mur: 400 },
  { N: 300, A: 12, l: 25, mur: 200 },
  { N: 400, A: 8, l: 25, mur: 200 },
  { N: 100, A: 12, l: 10, mur: 1000 },
  { N: 300, A: 8, l: 10, mur: 200 },
  { N: 100, A: 25, l: 15, mur: 1000 },
  { N: 100, A: 20, l: 10, mur: 1000 },
  { N: 200, A: 12, l: 20, mur: 1000 },
  { N: 300, A: 12, l: 40, mur: 1000 },
  { N: 200, A: 25, l: 30, mur: 1000 },
  { N: 200, A: 10, l: 10, mur: 1000 },
  { N: 200, A: 12, l: 10, mur: 1000 },
  { N: 300, A: 25, l: 40, mur: 1000 },
  { N: 300, A: 15, l: 20, mur: 1000 },
  { N: 200, A: 20, l: 10, mur: 1000 },
  { N: 400, A: 12, l: 20, mur: 1000 },
];
const indL2: Gen = (rng) => {
  const s = pick(rng, IND_SPULEN);
  return rechnen(rng, { stufe: 2, rel: LSPU, ziel: "L", context: s.mur === 1 ? "Luftspule" : "Spule mit Kern", vals: { μ_0: [MU0, "T·m/A"], μ_r: [s.mur, "1"], N: [s.N, "1"], A: [s.A, "cm²"], l: [s.l, "cm"] }, einheit: "mH", units: ["mH", "H", "µH", "cm²"],
    aufgabe: `Eine lange Spule hat ${s.N} Windungen, die Querschnittsfläche ${sg(s.A, "cm²", "A")} und die Länge ${sg(s.l, "cm", "l")}${s.mur === 1 ? " (ohne Kern)" : `, in ihr steckt ein Eisenkern mit $\\mu_{\\mathrm{r}} = ${s.mur}$`}. Verwende ${KT_MU0}. Wie groß ist die Induktivität?`,
    vor: [umrechnenSchritt([{ symbol: "A", wert: s.A, von: "cm²", nach: "m²" }, { symbol: "l", wert: s.l, von: "cm", nach: "m" }])], relTol: 0.03 });
};
const indL3: Gen = (rng) => {
  const L = pick(rng, [20, 30, 40, 50, 60, 80, 100, 150, 200]); // mH
  const a = messreihe2(L, rng);
  return { intro: a.intro, steps: a.steps, context: "Messreihe L" };
};
function messreihe2(L: number, rng: Rng) {
  // U = L · I : bei einer Anstiegszeit von 1 s ist die Steigung von U gegen I zahlenmäßig L (mV/A = mH)
  return messreihe({
    aufgabe: "Du erhöhst die Stromstärke in einer Spule innerhalb von 1,0 s gleichmäßig von 0 auf den jeweiligen Wert $I$ und misst die Selbstinduktionsspannung $U$. Bestimme aus den Messwerten die Induktivität der Spule.",
    stufe: 3, x: { symbol: "I", name: "Stromstärke", einheit: "A" }, y: { symbol: "U", name: "Induktionsspannung", einheit: "mV" }, xs: [1, 2, 3, 4, 5, 6], modell: "proportional", params: [L], rauschen: 0.03, punkteSelbst: 3,
    steigung: { einheit: "mH", units: ["mH", "H", "V/A", "A/V"] },
    deutung: { frage: "Was bedeutet die Steigung im Diagramm der Spannung gegen die Stromstärke?", richtig: "Die Steigung ist die Induktivität in mH.", falsch: [
      { text: "Die Steigung ist der Widerstand der Spule.", grund: "„Die Steigung ist der Widerstand der Spule“: Die Einheit mH gehört zur Induktivität, der Widerstand hat die Einheit Ω." },
      { text: "Die Steigung ist die Anstiegszeit von einer Sekunde.", grund: "„Die Steigung ist die Anstiegszeit von einer Sekunde“: Die Zeit steht im Versuch fest; die Steigung hat die Einheit mH." },
      { text: "Die Steigung ist die Stromstärke am Ende.", grund: "„Die Steigung ist die Stromstärke am Ende“: Die Stromstärke steht auf der waagerechten Achse; die Steigung beschreibt, wie stark $U$ mit $I$ wächst." },
    ] },
  }, rng);
}

// ===========================================================================
// 3.5 Die Spule als Energiespeicher (nur eA)

const spuleEL1: Gen = (rng) => {
  const L = pick(rng, [10, 20, 40, 50, 100, 200, 500]), I = pick(rng, [0.5, 1, 1.5, 2, 3, 4]);
  return gg(rng, { rel: R.WLI, ziel: "W", vals: { L: [L, "mH"], I: [I, "A"] }, stufe: 1, einheit: "mJ", units: ["mJ", "J", "µJ", "mH"], context: "W berechnen", namen: { W: "Energie des Magnetfeldes", L: "Induktivität", I: "Stromstärke" },
    zusammen: true, antwortsatz: false,
    aufgabe: `Durch eine Spule mit der Induktivität ${sg(L, "mH", "L")} fließt der Strom ${sg(I, "A", "I")}. Wie groß ist die Energie des Magnetfeldes der Spule?`, antwort: "Im Magnetfeld sind {wert} gespeichert." });
};
const ANALOG = [
  { l: "Kapazität $C$", r: "Induktivität $L$" }, { l: "Spannung $U$ am Kondensator", r: "Stromstärke $I$ durch die Spule" }, { l: "elektrisches Feld im Kondensator", r: "magnetisches Feld in der Spule" },
  { l: "$W = \\frac{1}{2} \\cdot C \\cdot U^{2}$", r: "$W = \\frac{1}{2} \\cdot L \\cdot I^{2}$" }, { l: "Ladung $Q$ auf den Platten", r: "magnetischer Fluss $\\Phi$ durch die Spule" }, { l: "Kondensator entlädt sich über einen Widerstand", r: "Strom in einer Spule klingt über einen Widerstand ab" },
];
const spuleEL2: Gen = (rng) => {
  const p = pickN(rng, ANALOG, 4);
  return { context: "Analogie Kondensator Spule", intro: intro("Kondensator und Spule speichern beide Energie in einem Feld. Die Gleichungen sehen ähnlich aus."),
    steps: [step("Ordne jeder Größe oder Aussage beim Kondensator die entsprechende bei der Spule zu.", [zuordnen(rng, p.map((x) => ({ links: x.l, rechts: x.r })), pickN(rng, ANALOG.filter((x) => !p.includes(x)), 1).map((x) => x.r))],
      "Suche in jeder Zeile die Größe, die dieselbe Rolle spielt: Energie, Feld oder Formel.", p.map((x) => `${x.l} entspricht ${x.r}.`).join(" "))] };
};
const SPULE_H = {
  zeilen: [
    { tex: "$U_{\\mathrm{ind}} = L \\cdot \\frac{\\Delta I}{\\Delta t}$", grund: "Selbstinduktionsspannung: Der Betrag ist proportional zur Änderungsrate der Stromstärke" },
    { tex: "$\\Delta W = U_{\\mathrm{ind}} \\cdot I \\cdot \\Delta t$", grund: "Energie, die in der kurzen Zeit $\\Delta t$ gegen die Selbstinduktionsspannung aufgebracht wird" },
    { tex: "$\\Delta W = L \\cdot I \\cdot \\Delta I$", grund: "$U_{\\mathrm{ind}} \\cdot \\Delta t$ wird durch $L \\cdot \\Delta I$ ersetzt" },
    { tex: "$W = \\frac{1}{2} \\cdot L \\cdot I^{2}$", grund: "Alle Beiträge werden addiert: Die Fläche unter der Geraden $L \\cdot I$ gegen $I$ ist ein Dreieck" },
  ],
  luecken: [
    { f: "Wie viel Energie wird in der kurzen Zeit $\\Delta t$ gegen die Selbstinduktionsspannung aufgebracht, wenn der Strom $I$ fließt?", r: "$\\Delta W = U_{\\mathrm{ind}} \\cdot I \\cdot \\Delta t$", w: [{ text: "$\\Delta W = \\frac{U_{\\mathrm{ind}} \\cdot I}{\\Delta t}$", grund: "„$\\Delta W = \\frac{U_{\\mathrm{ind}} \\cdot I}{\\Delta t}$“ teilt durch die Zeit: Die Leistung ist $U \\cdot I$, die Energie also $U \\cdot I \\cdot \\Delta t$." }, { text: "$\\Delta W = U_{\\mathrm{ind}} \\cdot \\Delta t$", grund: "Die Energie ist Leistung mal Zeit. Welche Größe fehlt dir noch in der elektrischen Leistung?" }, { text: "$\\Delta W = I \\cdot \\Delta t$", grund: "„$\\Delta W = I \\cdot \\Delta t$“ lässt die Spannung weg: Ohne $U$ ergibt $I \\cdot \\Delta t$ keine Energie." }], h: "Leistung mal Zeit ergibt Energie.", e: "$P = U \\cdot I$ und $\\Delta W = P \\cdot \\Delta t$." },
    { f: "Welche Fläche ergibt die gesamte Energie, wenn man $L \\cdot I$ gegen $I$ aufträgt?", r: "Die Fläche des Dreiecks unter der Geraden.", w: [{ text: "Die Fläche des Rechtecks mit den Seiten $L \\cdot I$ und $I$.", grund: "„Das Rechteck“ gilt nur bei konstantem Strom; hier wächst der Strom von 0 an, also ist die Fläche ein Dreieck." }, { text: "Die Steigung der Geraden.", grund: "„Die Steigung der Geraden“ ist $L$, nicht die Fläche unter ihr." }, { text: "Der Schnittpunkt mit der $I$-Achse.", grund: "„Der Schnittpunkt mit der $I$-Achse“ liegt bei 0 und trägt keine Energie." }], h: "$L \\cdot I$ wächst proportional zu $I$.", e: "Dreieck mit Grundseite $I$ und Höhe $L \\cdot I$: $W = \\frac{1}{2} \\cdot I \\cdot L \\cdot I$." },
    { f: "Warum steht in der Energie der Spule der Faktor $\\frac{1}{2}$?", r: "Der Strom wächst von 0 bis $I$, im Mittel $I/2$.", w: [{ text: "Weil die Spule nur die halbe Spannung liefert.", grund: "„Nur die halbe Spannung“: Die Spule liefert die volle Selbstinduktionsspannung; der Faktor kommt vom dreieckigen Flächeninhalt." }, { text: "Weil die Windungszahl halbiert wird.", grund: "„Die Windungszahl wird halbiert“: Sie wird nicht halbiert, sie steckt vollständig in $L$." }, { text: "Weil die Energie zur Hälfte im Kern steckt.", grund: "„Zur Hälfte im Kern“: Die ganze Energie steckt im Magnetfeld, nicht nur zur Hälfte." }], h: "Beim Aufbau wächst der Strom erst von null an.", e: "Die Fläche unter der Geraden $L \\cdot I$ gegen $I$ ist ein Dreieck, daher der Faktor $\\frac{1}{2}$." },
    { f: "Wie ändert sich die Energie des Magnetfeldes, wenn der Strom verdoppelt wird?", r: "Sie vervierfacht sich.", w: [{ text: "Sie verdoppelt sich.", grund: "„Sie verdoppelt sich“: Die Energie wächst mit dem Quadrat der Stromstärke, also vervierfacht sie sich." }, { text: "Sie bleibt gleich.", grund: "„Sie bleibt gleich“: Bei doppeltem Strom ist das Feld stärker, die Energie wächst." }, { text: "Sie halbiert sich.", grund: "„Sie halbiert sich“: Die Energie sinkt nicht, sie wächst mit $I^{2}$." }], h: "Die Stromstärke steht im Quadrat.", e: "$W = \\frac{1}{2} \\cdot L \\cdot I^{2}$: Doppelter Strom, vierfache Energie." },
    { f: "Wie groß ist die Energie des Magnetfeldes, wenn kein Strom fließt?", r: "0, weil kein Feld aufgebaut ist.", w: [{ text: "So groß wie bei vollem Strom.", grund: "„So groß wie bei vollem Strom“: Ohne Strom ist $I = 0$, also auch $W = 0$." }, { text: "Halb so groß wie bei vollem Strom.", grund: "„Halb so groß“: Bei $I = 0$ ist die Energie 0, nicht halb so groß." }, { text: "Sie hängt nur von $L$ ab.", grund: "„Nur von $L$ abhängig“: Ohne Strom gibt es kein Feld, $L$ allein speichert keine Energie." }], h: "Ohne Strom gibt es kein Magnetfeld.", e: "$W = \\frac{1}{2} \\cdot L \\cdot I^{2}$ mit $I = 0$ ergibt 0." },
    { f: "Wie ändert sich die Energie des Magnetfeldes, wenn du die Induktivität verdoppelst und die Stromstärke gleich lässt?", r: "Sie verdoppelt sich.", w: [{ text: "Sie bleibt gleich.", grund: "„Sie bleibt gleich“: Die Energie wächst mit $L$, also verdoppelt sie sich bei doppeltem $L$." }, { text: "Sie vervierfacht sich.", grund: "„Sie vervierfacht sich“: Das gilt bei doppelter Stromstärke, nicht bei doppelter Induktivität." }, { text: "Sie halbiert sich.", grund: "„Sie halbiert sich“: Mehr Induktivität speichert mehr Energie, nicht weniger." }], h: "Die Energie ist proportional zu $L$.", e: "$W = \\frac{1}{2} \\cdot L \\cdot I^{2}$: Doppeltes $L$ bei gleichem $I$ ergibt doppelte Energie." },
    { f: "Zwei Spulen haben dieselbe Windungszahl und Länge, aber verschiedene Querschnittsflächen. Welche speichert bei gleichem Strom mehr Energie?", r: "Die Spule mit der größeren Fläche.", w: [{ text: "Die Spule mit der kleineren Fläche.", grund: "„Die kleinere Fläche“: Eine größere Fläche erhöht $L$ und damit die gespeicherte Energie." }, { text: "Beide gleich, weil der Strom gleich ist.", grund: "„Beide gleich“: Bei gleichem Strom entscheidet $L$; die größere Fläche liefert das größere $L$." }, { text: "Das hängt nur von der Windungszahl ab.", grund: "„Nur von der Windungszahl abhängig“: Die Fläche geht ebenfalls in $L$ ein." }], h: "Eine größere Fläche erhöht $L$.", e: "$L$ wächst mit der Querschnittsfläche, also auch $W$." },
    { f: "Ein Magnetfeld speichert die Energie $W$. Wird der Strom danach langsam auf null gesenkt, wohin geht die Energie?", r: "Sie wird im Widerstand des Kreises zu Wärme.", w: [{ text: "Sie verschwindet vollständig.", grund: "„Sie verschwindet vollständig“: Energie wird umgewandelt, nicht vernichtet." }, { text: "Sie bleibt im Magnetfeld gespeichert.", grund: "„Bleibt gespeichert“: Ohne Strom gibt es kein Feld mehr, das die Energie halten könnte." }, { text: "Sie wird als Ladung in der Spule gespeichert.", grund: "„Als Ladung gespeichert“: Eine Spule speichert Energie im Magnetfeld, keine Ladung wie ein Kondensator." }], h: "Beim Abbau des Feldes fließt ein Strom.", e: "Der abklingende Strom gibt die Energie im Widerstand als Wärme ab." },
  ] as { f: string; r: string; w: (string | { text: string; grund: string })[]; h: string; e: string }[],
};
const spuleEL3: Gen = (rng) => herleitungStufen(rng, { aufgabe: `${pick(rng, ["Eine Spule wird an eine Gleichspannungsquelle angeschlossen.", "Der Strom durch eine Spule wird von 0 auf $I$ erhöht.", "Du lädst das Magnetfeld einer Spule auf.", "Der Strom in einer Spule wächst allmählich an.", "Eine Spule mit der Induktivität $L$ wird eingeschaltet.", "Du betrachtest das Magnetfeld einer stromdurchflossenen Spule."])} ${pick(rng, ["Leite die Energie des Magnetfeldes her.", "Leite her, wie viel Energie im Magnetfeld der Spule steckt.", "Zeige, dass die Energie $\\frac{1}{2} \\cdot L \\cdot I^{2}$ beträgt.", "Begründe die Formel für die Energie des Magnetfeldes."])}`, ...SPULE_H, luecken: pickN(rng, SPULE_H.luecken, 3) }, 3);

// ===========================================================================
// 3.6 Technische Anwendungen der Induktion

const IND_TECH = [
  { a: "Fahrraddynamo", p: "Ein Magnet dreht sich in der Spule, der Fluss ändert sich ständig." }, { a: "Induktionsherd", p: "Ein schnell wechselndes Magnetfeld induziert Wirbelströme im Topfboden, die ihn erhitzen." },
  { a: "Mikrofon (Tauchspule)", p: "Schall bewegt eine Spule im Magnetfeld und induziert eine Spannung." }, { a: "Wirbelstrombremse", p: "Induktionsströme bremsen ein bewegtes Metallteil im Magnetfeld." },
  { a: "Transformator", p: "Ein wechselnder Strom in der Primärspule induziert eine Spannung in der Sekundärspule." }, { a: "Windkraftanlage", p: "Der Rotor dreht einen Generator, in dessen Spulen Spannung induziert wird." },
  { a: "kabelloses Laden", p: "Eine Ladespule erzeugt ein Wechselfeld, das in der Spule im Gerät Spannung induziert." },
];
const techL1: Gen = (rng) => {
  const p = pickN(rng, IND_TECH, 4);
  return { context: "Anwendung zuordnen", intro: intro("Viele Geräte nutzen die elektromagnetische Induktion."),
    steps: [step("Ordne jeder Anwendung das Prinzip zu.", [zuordnen(rng, p.map((x) => ({ links: x.a, rechts: x.p })), pickN(rng, IND_TECH.filter((x) => !p.includes(x)), 1).map((x) => x.p))],
      "Überlege, was sich im Gerät bewegt oder ändert: ein Magnet, eine Spule oder ein Strom.", p.map((x) => `${x.a}: ${x.p}`).join(" "))] };
};
const TECH_2: Frage[] = [
  { f: "Wie arbeitet ein Fahrraddynamo?", r: "Ein drehender Magnet induziert Spannung.", w: [
    { text: "Er speichert Energie in einer Batterie.", grund: "„Er speichert Energie in einer Batterie“: Ein Dynamo erzeugt die Spannung direkt, er speichert nicht." },
    { text: "Er erzeugt Spannung durch Reibung am Reifen.", grund: "„Er erzeugt Spannung durch Reibung am Reifen“: Die Reibung treibt nur den Magneten an, die Spannung kommt aus der Induktion." },
    { text: "Er verwandelt Licht in Strom.", grund: "„Er verwandelt Licht in Strom“: Das wäre eine Solarzelle, kein Dynamo." },
  ], h: "Wo ändert sich der magnetische Fluss?", e: "Dynamo: Ein Magnet dreht sich in einer Spule, die Flussänderung induziert die Spannung." },
  { f: "Warum wird beim Induktionsherd nur der Topfboden heiß, nicht die Glasplatte?", r: "Im Metall entstehen Wirbelströme, im Glas nicht.", w: [
    { text: "Die Glasplatte ist kälter, weil sie die Wärme schlecht leitet.", grund: "„Die Glasplatte ist kälter, weil sie isoliert“: Sie bleibt kalt, weil in ihr keine Wirbelströme fließen." },
    { text: "Der Topf strahlt mehr Wärme ab.", grund: "„Der Topf strahlt mehr Wärme ab“: Die Wärme entsteht im Topfboden selbst." },
    { text: "Die Platte leitet die Wärme schlecht.", grund: "„Die Platte leitet die Wärme schlecht“: Entscheidend ist, dass in ihr kein Strom fließt." },
  ], h: "Wo kann ein Induktionsstrom fließen?", e: "Nur im Leiter (Topf) fließen die Wirbelströme, die ihn erhitzen." },
  { f: "Wie funktioniert ein Tauchspulenmikrofon?", r: "Die bewegte Spule im Feld induziert Spannung.", w: [
    { text: "Schall erzeugt Strom durch Erwärmung der Luft.", grund: "„Schall erzeugt Strom durch Erwärmung der Luft“: Wärme erzeugt hier keinen Strom." },
    { text: "Schall lädt einen Kondensator auf.", grund: "„Schall lädt einen Kondensator auf“: Das Mikrofon nutzt eine bewegte Spule, keinen Kondensator." },
    { text: "Schall verändert den Widerstand einer Spule.", grund: "„Schall verändert den Widerstand einer Spule“: Die Bewegung im Feld erzeugt eine Spannung, keine Widerstandsänderung." },
  ], h: "Welcher Teil bewegt sich im Magnetfeld?", e: "Bewegung der Spule im Feld, Induktion im Takt der Schwingung." },
  { f: "Was geschieht in einem Transformator, wenn die Primärspule mit Gleichspannung betrieben wird?", r: "Es wird keine Spannung induziert.", w: [
    { text: "Die Sekundärspule liefert die gleiche Gleichspannung.", grund: "„Die Sekundärspule liefert die gleiche Gleichspannung“: Ohne Flussänderung entsteht keine Spannung." },
    { text: "Die Spannung wird verdoppelt.", grund: "„Die Spannung wird verdoppelt“: Ein Transformator braucht eine Flussänderung." },
    { text: "Der Transformator brennt sofort durch.", grund: "„Der Transformator brennt sofort durch“: Er wird warm, aber die Sekundärspule bleibt ohne Spannung." },
  ], h: "Induktion braucht einen veränderlichen Fluss.", e: "Nur bei Wechselstrom ändert sich der Fluss, nur dann entsteht Spannung." },
  { f: "Wie arbeitet das kabellose Laden eines Smartphones?", r: "Ein Wechselfeld induziert Spannung im Gerät.", w: [
    { text: "Das Handy empfängt Strom über Funkwellen.", grund: "„Das Handy empfängt Strom über Funkwellen“: Das wäre eine Antenne, hier wirken zwei Spulen." },
    { text: "Das Gerät lädt über Reibung.", grund: "„Das Gerät lädt über Reibung“: Reibung erzeugt keine induzierte Spannung." },
    { text: "Der Akku erzeugt selbst ein Magnetfeld im Gerät.", grund: "„Der Akku erzeugt selbst ein Magnetfeld“: Das Feld kommt von der Ladespule." },
  ], h: "Zwei Spulen ohne direkte Verbindung.", e: "Prinzip des Transformators ohne gemeinsamen Eisenkern." },
  { f: "Wie bremst eine Wirbelstrombremse bei einem Zug?", r: "Induzierte Ströme in der Schiene bremsen nach Lenz.", w: [
    { text: "Der Magnet reibt auf der Schiene.", grund: "„Der Magnet reibt auf der Schiene“: Die Bremse arbeitet berührungslos." },
    { text: "Der Magnet zieht die Schiene an und drückt sie anschließend weg.", grund: "„Der Magnet zieht die Schiene an und drückt sie weg“: Die Bremskraft kommt von den Induktionsströmen." },
    { text: "Die Schiene wird warm und dehnt sich aus.", grund: "„Die Schiene wird warm und dehnt sich aus“: Die Erwärmung ist Folge, nicht Ursache der Bremsung." },
  ], h: "Bewegung in einem Magnetfeld erzeugt Induktion.", e: "Lenz: Die Induktionsströme wirken der Bewegung entgegen." },
  { f: "Ein Generator wird mit einem Verbraucher belastet. Warum dreht er schwerer?", r: "Der Strom bremst nach Lenz.", w: [
    { text: "Die Reibung im Lager steigt.", grund: "„Die Reibung im Lager steigt“: Die zusätzliche Last kommt von der Induktion." },
    { text: "Das Magnetfeld wird stärker.", grund: "„Das Magnetfeld wird stärker“: Der Verbraucher ändert den Strom, nicht das Feld." },
    { text: "Die Spule wird schwerer.", grund: "„Die Spule wird schwerer“: Die Masse bleibt gleich, die Gegenkraft wächst." },
  ], h: "Die elektrische Energie muss irgendwoher kommen.", e: "Der Induktionsstrom wirkt der Bewegung entgegen." },
];
const TECH_3: Frage[] = [
  { f: "Wähle den Satz, der die Funktion eines Generators am besten beschreibt.", r: "Die Flussänderung im Feld induziert Spannung.", w: [
    { text: "Ein Generator erzeugt Strom aus dem Nichts.", grund: "„Ein Generator erzeugt Strom aus dem Nichts“: Er wandelt Bewegungsenergie um." },
    { text: "Ein Generator speichert Strom und gibt ihn dann ab.", grund: "„Ein Generator speichert Strom und gibt ihn dann ab“: Er erzeugt laufend Spannung, er speichert nicht." },
    { text: "Ein Generator wandelt Wärme in Magnetismus um.", grund: "„Ein Generator wandelt Wärme in Magnetismus um“: Er wandelt Bewegung in elektrische Energie um." },
  ], h: "Nenne die Ursache, den Vorgang und die Energieumwandlung.", e: "Bewegung, Flussänderung, Spannung, Energieumwandlung." },
  { f: "Welcher Satz erklärt den Induktionsherd richtig?", r: "Wirbelströme im Topfboden erhitzen den Topf, die Platte bleibt kalt.", w: [
    { text: "Die Spule unter der Platte glüht und gibt Wärme an den Topf ab.", grund: "„Die Spule unter der Platte glüht und gibt Wärme an den Topf ab“: Die Wärme entsteht im Topfboden, nicht in der Spule." },
    { text: "Der Topfboden wird vom Magnetfeld direkt magnetisiert und warm.", grund: "„Der Topfboden wird vom Magnetfeld direkt magnetisiert und warm“: Die Wärme kommt von den Wirbelströmen." },
    { text: "Strom fließt von der Platte in den Topf.", grund: "„Strom fließt von der Platte in den Topf“: Es fließt kein Strom durch die Platte, das Feld wirkt hindurch." },
  ], h: "Beschreibe, wo die Wärme entsteht.", e: "Die Wärme entsteht im Topf selbst durch Induktionsströme." },
  { f: "Welcher Satz begründet, warum ein Transformator nur mit Wechselstrom arbeitet?", r: "Nur ein sich ändernder Fluss induziert Spannung.", w: [
    { text: "Gleichstrom ist zu schwach für einen Transformator.", grund: "„Gleichstrom ist zu schwach für Transformatoren“: Es liegt nicht an der Stärke, sondern an der fehlenden Änderung." },
    { text: "Gleichstrom erzeugt kein Magnetfeld.", grund: "„Gleichstrom erzeugt kein Magnetfeld“: Er erzeugt ein konstantes Feld." },
    { text: "Wechselstrom enthält mehr Energie.", grund: "„Wechselstrom enthält mehr Energie“: Entscheidend ist die Flussänderung." },
  ], h: "Welche Größe muss sich ändern, damit induziert wird?", e: "Ohne Änderung des Flusses keine Induktion." },
  { f: "Welcher Satz beschreibt die Wirbelstrombremse richtig?", r: "Wirbelströme bremsen nach Lenz berührungslos.", w: [
    { text: "Die Bremse presst Beläge an die Scheibe.", grund: "„Die Bremse presst Beläge an die Scheibe“: Das wäre eine Reibungsbremse." },
    { text: "Die Bremse erzeugt Reibung zwischen Magnet und Leiter.", grund: "„Die Bremse erzeugt Reibung zwischen Magnet und Leiter“: Sie bremst ohne Berührung." },
    { text: "Die Bremse stoppt den Strom im Leiter.", grund: "„Die Bremse stoppt den Strom im Leiter“: Sie nutzt den Induktionsstrom gerade aus." },
  ], h: "Verwende die Lenz’sche Regel.", e: "Induktion, Lenz, Bremswirkung ohne Berührung." },
  { f: "Welcher Satz erklärt kabelloses Laden am besten?", r: "Ein Wechselfeld induziert in der Empfangsspule Spannung.", w: [
    { text: "Das Gerät empfängt den Strom über die Luft wie Licht.", grund: "„Das Gerät empfängt Strom über die Luft wie Licht“: Es wirken zwei Spulen über das Magnetfeld." },
    { text: "Magnete ziehen die Ladung in den Akku.", grund: "„Magnete ziehen die Ladung in den Akku“: Das Wechselfeld induziert Spannung, Magnete ziehen keine Ladung." },
    { text: "Die Ladespule berührt die Empfangsspule.", grund: "„Die Ladespule berührt die Empfangsspule“: Beim kabellosen Laden gibt es keine Berührung." },
  ], h: "Zwei Spulen, ein sich änderndes Feld.", e: "Beschreibe Ursache, Induktion und Ergebnis." },
  { f: "Warum funktioniert ein Induktionsherd nicht mit einem Tontopf?", r: "Im Tontopf fließen keine Wirbelströme.", w: [
    { text: "Der Tontopf ist zu schwer.", grund: "„Der Tontopf ist zu schwer“: Das Gewicht verhindert keine Induktion." },
    { text: "Der Tontopf schirmt das Magnetfeld des Herds ab.", grund: "„Der Tontopf schirmt das Magnetfeld ab“: Ton ist kein Leiter, deshalb entstehen keine Ströme." },
    { text: "Der Tontopf wird zu heiß.", grund: "„Der Tontopf wird zu heiß“: Er wird gar nicht heiß, weil keine Ströme fließen." },
  ], h: "In welchem Material können Wirbelströme fließen?", e: "Ohne Leiter keine Wirbelströme und keine Erwärmung." },
  { f: "Warum ist eine Wirbelstrombremse verschleißarm?", r: "Sie bremst ohne Berührung der Teile.", w: [
    { text: "Sie nutzt keine elektrische Energie.", grund: "„Sie nutzt keine elektrische Energie“: Sie erzeugt Induktionsströme, die Energie wird zu Wärme." },
    { text: "Sie hat keine beweglichen Teile im Magnetfeld.", grund: "„Sie hat keine beweglichen Teile im Magnetfeld“: Die Schiene bewegt sich, berührt aber nichts." },
    { text: "Sie wird durch die Kälte geschont.", grund: "„Sie wird durch die Kälte geschont“: Die Kälte hat mit dem Verschleiß nichts zu tun." },
  ], h: "Was reibt bei einer Wirbelstrombremse?", e: "Ohne Berührung gibt es keinen mechanischen Verschleiß." },
  { f: "Welche Zuordnung von Anwendung und Induktionsart stimmt?", r: "Dynamo: Bewegungsinduktion, Transformator: Feldinduktion.", w: [
    { text: "Dynamo: Feldinduktion, Transformator: Bewegungsinduktion im Kern.", grund: "„Dynamo: Feldinduktion, Transformator: Bewegungsinduktion“: Beim Dynamo bewegt sich die Spule, beim Transformator ändert sich das Feld." },
    { text: "Beide nutzen nur Bewegungsinduktion.", grund: "„Beide nutzen nur Bewegungsinduktion“: Im Transformator bewegt sich nichts." },
    { text: "Beide nutzen nur Feldinduktion.", grund: "„Beide nutzen nur Feldinduktion“: Im Dynamo bewegt sich die Spule im Feld." },
  ], h: "Bewegt sich im Gerät etwas oder ändert sich nur das Feld?", e: "Dynamo: bewegte Spule. Transformator: veränderliches Feld." },
];
const techL3: Gen = (rng) => {
  const basis = fragen(rng, TECH_3, 2);
  const n1 = pick(rng, [100, 200, 400, 500]), n2 = pick(rng, [50, 100, 1000, 2000]);
  const u1 = pick(rng, [6, 12, 24, 230]);
  const u2 = rund(u1 * n2 / n1, 4);
  const trafo = step(`Ein Transformator hat ${n1} Windungen in der Primärspule und ${n2} in der Sekundärspule. An der Primärspule liegt die Spannung ${sg(u1, "V", "U_1")}. Wie groß ist die Sekundärspannung?`,
    [{ t: "groesse", draw: { gap: "groesse", answer: u2, unit: "V", unitMode: "any", relTolerance: 0.02, label: "$U_2 =$", units: ["V", "mV", "kV", "W"] } }],
    "Für einen idealen Transformator gilt $\\frac{U_2}{U_1} = \\frac{N_2}{N_1}$.",
    `$U_1 \\cdot \\frac{N_2}{N_1}$ ergibt ${sg(u2, "V", "U_2")}.`);
  return { context: "Anwendungen", intro: intro("Technische Geräte nutzen die Induktion auf verschiedene Weise."), steps: [...basis.steps, trafo] };
};

export const induktionBlocks: BlockDef[] = [
  block("ind-fluss", mitAlt(flussL1), mitAlt(flussL2), mitAlt(flussL3)),
  block("ind-qualitativ", mitAlt((rng) => fragen(rng, QUAL_1)), mitAlt((rng) => fragen(rng, QUAL_2)), mitAlt((rng) => fragen(rng, QUAL_3))),
  block("ind-gesetz-linear", mitAlt(linL1), mitAlt(linL2), mitAlt(linL3)),
  block("ind-gesetz-differenziell", mitAlt(diffL1), mitAlt(diffL2), mitAlt(diffL3)),
  block("ind-diagramm-pruefen", mitAlt(pruefL1), mitAlt(pruefL2), mitAlt((rng) => fragen(rng, PRUEF_3))),
  block("ind-lenz", mitAlt((rng) => fragen(rng, LENZ_1)), mitAlt((rng) => fragen(rng, LENZ_2)), mitAlt((rng) => fragen(rng, LENZ_3))),
  block("ind-generator", mitAlt(genL1), mitAlt(genL2), mitAlt(genL3)),
  block("ind-effektivwert", mitAlt(effL1), mitAlt(effL2), mitAlt(effL3)),
  block("ind-selbst-vorgang", mitAlt(selbstL1), mitAlt((rng) => fragen(rng, SELBST_2)), mitAlt((rng) => fragen(rng, SELBST_3))),
  block("ind-induktivitaet", mitAlt(indL1), mitAlt(indL2), mitAlt(indL3)),
  block("ind-spule-energie", mitAlt(spuleEL1), mitAlt(spuleEL2), mitAlt(spuleEL3)),
  block("ind-technik", mitAlt(techL1), mitAlt((rng) => fragen(rng, TECH_2)), mitAlt(techL3)),
];