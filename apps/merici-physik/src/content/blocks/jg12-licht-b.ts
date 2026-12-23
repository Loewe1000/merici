// Wellenmodell des Lichtes, Paket B: Michelson-Interferometer, Beugung am Einzelspalt, Polarisation, Bragg-Reflexion und Röntgenspektrum.
// Alle Aufgaben nutzen vorhandene Formate (choice, select, match, number, groesse, umstellen, table, coord, sketch, zeiger, sim, herleitung).
import type { BlockDef, Content, SketchItem, Step, ZeigerSzene } from "../types";
import { intro, step, wahl, zahlGap, zg, zahlText, rund, zuordnen, tabelle, type Falsch } from "../physik/formatkit";
import { kettenZiele, zeigerKette, zeigerVektor } from "../physik/zeigercheck";
import { sortMatches } from "@schule/luecken/src/content/check";
import { anzeigeLux, normalisiere as polNormal } from "../../sim/polarisation/physik";
import { block, herleitungStufen, pick, pickN, shuffled, type Gen } from "./jg12-kit";

const RAD = Math.PI / 180;
const komma = (n: number, stellen = 4) => zahlText(n, stellen).replace(",", "{,}");
type Denkfehler = [number, string];
/** erwartete Fehlwerte einer Größe: nur positive Werte, die klar außerhalb der Toleranz liegen und untereinander verschieden sind */
function gFehler(answer: number, relTolerance: number, liste: Denkfehler[]) {
  const out: { value: number; message: string }[] = [];
  for (const [v, message] of liste) {
    const value = rund(v, 4);
    if (!(value > 0) || !Number.isFinite(value)) continue;
    if (Math.abs(value - answer) <= 2.5 * relTolerance * Math.abs(answer)) continue;
    if (out.some((o) => Math.abs(o.value - value) <= 2.5 * relTolerance * value)) continue;
    out.push({ value, message });
  }
  return out;
}
/** dasselbe für Zahlenfelder, mit absoluter Toleranz (bei ganzzahliger Lösung nur ganze Zahlen: sonst nicht eintippbar) */
function nFehler(answer: number, tolerance: number, liste: Denkfehler[]) {
  const out: { wert: number; frage: string }[] = [];
  for (const [v, frage] of liste) {
    const wert = rund(v, 4);
    if (Number.isInteger(answer) && !Number.isInteger(wert)) continue;
    if (!(wert > 0) || !Number.isFinite(wert) || Math.abs(wert - answer) <= 2 * tolerance + 1e-9) continue;
    if (out.some((o) => Math.abs(o.wert - wert) <= 2 * tolerance + 1e-9)) continue;
    out.push({ wert, frage });
  }
  return out;
}
/** Größe als Ergebnisfeld mit Einheitenauswahl */
const groesse = (answer: number, unit: string, label: string, units: string[], relTolerance = 0.02, fehler: Denkfehler[] = []): Content =>
  ({ t: "groesse", draw: { gap: "groesse", answer, unit, unitMode: "any", relTolerance, label, units, ...(fehler.length ? { fehler: gFehler(answer, relTolerance, fehler) } : {}) } });
/** Winkel, mit dem der Rechner im Bogenmaß rechnen würde */
const sinBogen = (grad: number) => Math.sin(grad);
const satz = (...parts: Extract<Content, { t: "text" }>["parts"]): Content => ({ t: "text", parts });
const aufgabe = (intros: Content[], steps: Step[], context?: string) => ({ intro: intros, steps, ...(context ? { context } : {}) });

// ---------------------------------------------------------------------------
// Michelson-Interferometer

type Teil = "Laser" | "Strahlteiler" | "Spiegel" | "Schirm";
const TEILE: { teil: Teil; at: [number, number] }[] = [
  { teil: "Laser", at: [1.15, 4.55] },
  { teil: "Strahlteiler", at: [4.3, 4.6] },
  { teil: "Spiegel", at: [5.0, 7.35] },
  { teil: "Spiegel", at: [8.7, 4.6] },
  { teil: "Schirm", at: [5.0, 0.35] },
];
function michelsonSkizze(nummern: number[]): Content {
  const items: SketchItem[] = [
    { k: "rect", at: [0.3, 3.55], w: 1.7, h: 0.7, fill: "muted" },
    { k: "line", from: [2.0, 3.9], to: [8.0, 3.9], color: "g2", arrow: true },
    { k: "line", from: [5.0, 3.9], to: [5.0, 6.7], color: "g2", arrow: true },
    { k: "line", from: [5.0, 3.9], to: [5.0, 1.2], color: "g2", arrow: true },
    { k: "line", from: [4.45, 3.35], to: [5.55, 4.45], thick: true },
    { k: "rect", at: [4.2, 6.7], w: 1.6, h: 0.25, fill: "muted" },
    { k: "rect", at: [8.0, 3.1], w: 0.25, h: 1.6, fill: "muted" },
    { k: "line", from: [3.7, 1.0], to: [6.3, 1.0], thick: true },
    ...TEILE.map((t, i): SketchItem => ({ k: "text", at: t.at, text: String(nummern[i]), bold: true })),
  ];
  return { t: "sketch", width: 9.4, height: 7.8, items, alt: "Schema eines Interferometers mit fünf nummerierten Bauteilen." };
}

const TEILER_FRAGEN: { f: string; r: string; w: Falsch[]; h: string }[] = [
  { f: "Was macht der Strahlteiler mit dem Licht des Lasers?", r: "Er teilt es in zwei Teilbündel.", w: [{ text: "Er ändert seine Wellenlänge.", grund: "Spiegel und Glas lassen die Wellenlänge in Luft gleich. Was passiert mit der Richtung?" }, { text: "Er bündelt es zu einem schmalen Strahl.", grund: "Das Laserlicht ist schon gebündelt. Welche zwei Wege brauchst du für eine Überlagerung?" }, { text: "Er filtert eine Farbe heraus.", grund: "Der Laser hat nur eine Farbe. Was braucht man, damit zwei Wellen sich überlagern?" }], h: "Wie viele Wege gibt es hinter diesem Bauteil?" },
  { f: "Warum braucht das Interferometer zwei Wege für das Licht?", r: "Nur zwei Wellen können sich überlagern.", w: [{ text: "Damit das Licht doppelt so hell wird wie vorher.", grund: "Beim Teilen und Zusammenführen entsteht keine zusätzliche Helligkeit. Was passiert, wenn zwei Wellen zusammentreffen?" }, { text: "Damit das Licht zwei Farben bekommt.", grund: "Die Wege ändern die Farbe nicht. Was hängt von der Länge der Wege ab?" }, { text: "Damit ein Weg als Reserve dient.", grund: "Beide Wege werden gleichzeitig genutzt. Was geschieht auf dem Schirm mit den beiden Teilen?" }], h: "Was braucht man für Interferenz?" },
  { f: "Wovon hängt ab, ob die Mitte auf dem Schirm hell ist?", r: "Vom Gangunterschied.", w: [{ text: "Von der Helligkeit des Lasers.", grund: "Die Laserstärke macht alles heller, aber nicht Hell zu Dunkel. Was unterscheidet die zwei Wege?" }, { text: "Von der Größe des Schirms.", grund: "Der Schirm zeigt nur das Bild. Was unterscheidet die zwei Wege?" }, { text: "Von der Farbe des Strahlteilers.", grund: "Der Strahlteiler wirkt auf beide Teile gleich. Was unterscheidet die zwei Wege?" }], h: "Wodurch können Wellen sich verstärken oder auslöschen?" },
  { f: "Ein Spiegel wird ein winziges Stück verschoben. Was siehst du auf dem Schirm?", r: "Die Helligkeit in der Mitte wechselt.", w: [{ text: "Das Licht wechselt die Farbe.", grund: "Die Wellenlänge bleibt gleich. Was ändert sich am Weg?" }, { text: "Das ganze Muster bleibt völlig unverändert.", grund: "Der Weg zu diesem Spiegel wird länger oder kürzer. Was bedeutet das für die Überlagerung?" }, { text: "Der Laser leuchtet schwächer.", grund: "Die Quelle ändert sich nicht. Was ändert sich am Weg zum Spiegel?" }], h: "Was ändert sich an einem der zwei Wege?" },
];

const michelson1: Gen = (rng) => {
  const nummern = shuffled(rng, [1, 2, 3, 4, 5]);
  const optionen = ["Laser", "Strahlteiler", "Spiegel", "Schirm"];
  const zeilen = nummern.map((_, k) => k + 1).map((n) => {
    const teil = TEILE[nummern.indexOf(n)]!.teil;
    return satz(`Bauteil ${n}: `, { gap: "select", options: optionen, answer: optionen.indexOf(teil) });
  });
  const q = pick(rng, TEILER_FRAGEN);
  return aufgabe([...intro("Das Bild zeigt ein Michelson-Interferometer von oben."), michelsonSkizze(nummern)], [
    step("Benenne die fünf Bauteile.", zeilen, "Das Licht startet in der Quelle und trifft in der Mitte auf eine schräge Platte. Wo wird es zurückgeworfen und wo aufgefangen?", "In der Mitte steht schräg der Strahlteiler. Am Ende jedes Arms sitzt ein Spiegel, unten fängt der Schirm das Licht auf."),
    step(q.f, [wahl(rng, q.r, q.w)], q.h, q.r),
  ]);
};

const michelson2: Gen = (rng) => {
  const lambda = pick(rng, [480, 520, 560, 600, 640]);
  const viertel = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8]);
  const d = (viertel * lambda) / 4;
  const ds = 2 * d;
  const hell = viertel % 2 === 0;
  return aufgabe(intro(`Die Mitte des Schirms ist hell. Nun wird ein Spiegel um ${zg(d, "nm", "d")} nach hinten geschoben, das Licht hat ${zg(lambda, "nm", "λ")}.`), [
    step("Um wie viel wird der Gangunterschied der beiden Teilbündel größer?", [satz("$\\Delta s =$ ", zahlGap(ds, { unit: "nm", fehler: [{ wert: d, frage: "Überlege, wie oft das Licht die verschobene Strecke läuft." }] }))], "Das Licht läuft zum Spiegel und wieder zurück. Wie oft durchläuft es also das zusätzliche Stück?", `Hin und zurück: $\\Delta s = 2\\cdot d = ${komma(ds)}\\,\\mathsf{nm}$.`),
    step("Wie sieht die Mitte des Schirms jetzt aus?", [wahl(rng, hell ? "hell" : "dunkel", [{ text: hell ? "dunkel" : "hell", grund: "Teile den Gangunterschied durch die Wellenlänge. Ist das Ergebnis eine ganze Zahl oder liegt es genau dazwischen?" }])], "Wie viele Wellenlängen passen in den neuen Gangunterschied?", `$\\frac{\\Delta s}{\\lambda} = ${komma(ds / lambda)}$. Ganze Zahlen ergeben hell, halbe dunkel.`),
  ]);
};

const michelson3: Gen = (rng) => {
  const [l1, l2, f] = pick(rng, [[640, 480, 3], [600, 500, 5], [480, 640, 4], [500, 600, 6], [640, 512, 4], [540, 450, 5]] as const);
  const N1 = f * pick(rng, [4, 5, 8, 10, 12, 16]);
  const d = rund((N1 * l1) / 2 / 1000, 8);
  const N2 = rund((N1 * l1) / l2, 8);
  return aufgabe(intro(`Ein Metallstab drückt beim Erwärmen einen Spiegel weg. Dabei laufen ${N1} Hell-Dunkel-Wechsel durch die Mitte, das Licht hat ${zg(l1, "nm", "λ_1")}.`), [
    step("Wie weit ist der Spiegel gewandert? Ein Wechsel bedeutet eine ganze Wellenlänge mehr Gangunterschied.", [groesse(d, "µm", "$d =$", ["µm", "nm", "mm", "m"])], "Überlege zuerst, wie groß der gesamte Gangunterschied ist. Wie hängt er mit dem Weg des Spiegels zusammen?", `$2\\cdot d = N\\cdot\\lambda_1$, also $d = \\frac{${N1}\\cdot ${l1}\\,\\mathsf{nm}}{2} = ${komma(d)}\\,\\mathsf{\\mu m}$.`),
    step(`Du wiederholst den Versuch mit demselben Stab, aber mit Licht von ${zg(l2, "nm", "λ_2")}. Wie viele Wechsel erwartest du?`, [satz("$N_2 =$ ", zahlGap(N2, { fehler: [{ wert: N1, frage: "Der Spiegel wandert genauso weit. Passt eine andere Wellenlänge genauso oft hinein?" }] }))], "Der Spiegel wandert genauso weit. Wie oft passt die neue Wellenlänge in den Gangunterschied?", `$N_2 = \\frac{2\\cdot d}{\\lambda_2} = \\frac{${komma(2 * d * 1000)}\\,\\mathsf{nm}}{${l2}\\,\\mathsf{nm}} = ${komma(N2)}$.`),
  ]);
};

// ---------------------------------------------------------------------------
// Technische Verwendung

const ANWENDUNGEN: { links: string; rechts: string; grund: string }[] = [
  { links: "Detektor für Gravitationswellen", rechts: "Zwei sehr lange Strecken ändern sich gegenläufig um winzigste Beträge.", grund: "Hier soll eine Welle aus dem Weltall nachgewiesen werden. Was macht sie mit den beiden Armen?" },
  { links: "Ausdehnung eines Werkstoffs beim Erwärmen", rechts: "Die Verschiebung folgt dem Heizen und geht beim Abkühlen zurück.", grund: "Hier spielt die Temperatur die Hauptrolle. Welche Änderung hängt von ihr ab?" },
  { links: "Zusammensetzung eines Gases untersuchen", rechts: "Kein Spiegel bewegt sich, trotzdem wandern die Streifen beim Abpumpen.", grund: "Ein Gas schiebt keinen Spiegel. Was kann es am Weg des Lichts trotzdem verändern?" },
  { links: "Schwingung einer Lautsprechermembran", rechts: "Die Helligkeit flackert im Takt eines Tons.", grund: "Die Membran bewegt sich sehr schnell hin und her. Wie sieht dann die Helligkeit aus?" },
  { links: "Qualitätskontrolle einer Spiegelfläche", rechts: "Die Streifen sind verbogen statt gerade.", grund: "Hier soll die Form einer Fläche geprüft werden. Was verrät die Form der Streifen?" },
  { links: "Kriechen eines Werkstoffs unter Dauerlast", rechts: "Bei gleicher Temperatur läuft die Verschiebung über Stunden langsam weiter.", grund: "Die Belastung bleibt gleich, aber der Körper gibt allmählich nach. Wie sieht diese Bewegung aus?" },
  { links: "Feintrieb eines Messgeräts eichen", rechts: "Man zählt Wechsel, während man eine Schraube in Schritten dreht.", grund: "Hier bewegt jemand selbst den Spiegel. Was kann man dabei vergleichen?" },
];
const technik1: Gen = (rng) => {
  const paare = pickN(rng, ANWENDUNGEN, 4);
  return aufgabe(intro("Interferometer messen winzige Änderungen an ganz verschiedenen Geräten."), [
    step("Ordne jeder Anwendung zu, was man dabei am Interferometer beobachtet.", [zuordnen(rng, paare)], "Was verändert sich jeweils: ein Weg, eine Form oder das Licht in einem Arm?", paare.map((p) => `${p.links}: ${p.rechts}`).join("\n")),
  ]);
};

const SZENEN = ["Ein Stahlstab wird erwärmt und schiebt einen Spiegel weg.", "Ein Messtisch mit einem Spiegel wird langsam verschoben.", "Ein Piezoquarz drückt einen Spiegel nach hinten.", "Eine Mikrometerschraube bewegt einen Spiegel."];
const technik2: Gen = (rng) => {
  const lambda = pick(rng, [532, 600, 633, 650]);
  const N = pick(rng, [6, 7, 8, 9, 10, 12]);
  const T = 6;
  const d = rund((N * lambda) / 2 / 1000, 8);
  const graph: Content = { t: "coord", xMin: 0, xMax: T, yMin: 0, yMax: 1.2, xLabel: "$t$ in s", yLabel: "$I$", xStep: 1, yStep: 0.2, yNumbers: false, graphs: [{ fn: `cos(pi*${N}*x/${T})^2`, domain: [0, T] }] };
  return aufgabe([...intro(`${pick(rng, SZENEN)} Ein Sensor misst in der Mitte die Helligkeit $I$, zu Beginn ist sie maximal. Das Licht hat ${zg(lambda, "nm", "λ")}.`), graph], [
    step("Wie viele Hell-Dunkel-Wechsel zählst du bis zum Ende? Jedes neue Maximum ist ein Wechsel.", [satz("$N =$ ", zahlGap(N, { fehler: [{ wert: N + 1, frage: "Zähle das Maximum ganz am Anfang nicht als neuen Wechsel." }, { wert: 2 * N, frage: "Zählst du auch die dunklen Stellen mit? Ein Wechsel reicht von hell bis wieder hell." }] }))], "Zähle die Spitzen nach dem Start. Die Spitze ganz links zählt nicht.", `${N} neue Maxima folgen auf den Start.`),
    step("Wie weit wurde der Spiegel verschoben?", [groesse(d, "µm", "$d =$", ["µm", "nm", "mm", "m"], 0.02, [[2 * d, "Das Licht läuft zum Spiegel und zurück. Welcher Teil des Gangunterschieds gehört zum Spiegelweg?"], [d / 2, "Wie viele Male durchläuft das Licht die verschobene Strecke?"]])], "Jeder Wechsel ist eine Wellenlänge mehr Gangunterschied. Das Licht läuft den Weg hin und zurück.", `$d = \\frac{N\\cdot\\lambda}{2} = \\frac{${N}\\cdot ${lambda}\\,\\mathsf{nm}}{2} = ${komma(d)}\\,\\mathsf{\\mu m}$.`),
  ]);
};

/** Wirkung von Licht, Armlänge und Sensor: Frage und richtige Antwort wechseln */
const GENAU_FRAGEN: { f: string; r: string; w: Falsch[]; h: string; e: string }[] = [
  { f: "Warum ist das Interferometer so genau?", r: "Es misst mit der Lichtwellenlänge.", w: [
    { text: "Es vergrößert den Spiegelweg wie eine Lupe.", grund: "Es wird nichts vergrößert abgebildet. Was ändert sich auf dem Schirm, wenn der Weg sich ändert?" },
    { text: "Es misst die Laufzeit mit einer Uhr.", grund: "Keine Uhr ist so schnell. Womit wird die Weglänge verglichen?" },
    { text: "Beide Arme sind genau gleich lang.", grund: "Die Armlängen dürfen auch verschieden sein. Womit wird eine Änderung des Weges verglichen?" },
  ], h: "Womit wird die Änderung des Weges verglichen?", e: "Schon ein Bruchteil der Wellenlänge ändert die Helligkeit sichtbar." },
  { f: "Du nimmst Licht mit kürzerer Wellenlänge und verschiebst den Spiegel genauso weit. Was beobachtest du?", r: "Es laufen mehr Wechsel durch die Mitte.", w: [
    { text: "Es laufen weniger Wechsel durch die Mitte.", grund: "Wie oft passt eine kürzere Welle in denselben Gangunterschied?" },
    { text: "Es laufen genauso viele Wechsel durch die Mitte.", grund: "Der Gangunterschied bleibt gleich, die Welle aber nicht. Wie oft passt sie hinein?" },
    { text: "Die Helligkeit wechselt nicht mehr.", grund: "Der Gangunterschied ändert sich weiterhin. Was folgt daraus für die Überlagerung?" },
  ], h: "Wie oft passt die Wellenlänge in den Gangunterschied?", e: "Eine kürzere Welle passt öfter in denselben Gangunterschied. So wird die Messung feiner." },
  { f: "Ein Arm wird doppelt so lang aufgebaut. Dann verschiebst du den Spiegel genauso weit wie vorher. Wie viele Wechsel zählst du?", r: "Genauso viele wie vorher.", w: [
    { text: "Doppelt so viele wie vorher.", grund: "Gezählt wird nur, wie sich der Gangunterschied ändert. Hängt diese Änderung von der Armlänge ab?" },
    { text: "Halb so viele wie vorher.", grund: "Gezählt wird nur, wie sich der Gangunterschied ändert. Hängt diese Änderung von der Armlänge ab?" },
    { text: "Gar keine mehr.", grund: "Der Spiegel bewegt sich weiterhin. Was passiert dabei mit dem Weg in diesem Arm?" },
  ], h: "Um wie viel ändert sich der Weg des Lichts durch die Verschiebung?", e: "Die Zahl der Wechsel hängt nur von der Verschiebung und der Wellenlänge ab." },
  { f: "Beide Arme werden viel länger. Eine Störung dehnt einen Arm um denselben Anteil seiner Länge wie vorher. Was folgt?", r: "Der Gangunterschied ändert sich stärker.", w: [
    { text: "Der Gangunterschied ändert sich schwächer.", grund: "Derselbe Anteil einer längeren Strecke ist wie groß?" },
    { text: "Der Gangunterschied ändert sich genauso stark.", grund: "Der Anteil ist gleich, die Strecke aber länger. Was bedeutet das für die Änderung in Metern?" },
    { text: "Die Wellenlänge des Lichts wird größer.", grund: "Die Wellenlänge gehört zur Lichtquelle. Was ändert sich an der Strecke?" },
  ], h: "Wie groß ist derselbe Anteil von einer längeren Strecke?", e: "Derselbe Anteil einer längeren Strecke ist eine größere Längenänderung. Deshalb baut man sehr lange Arme." },
  { f: "Der Sensor wird so verbessert, dass er noch kleinere Bruchteile eines Wechsels unterscheidet. Was folgt?", r: "Kleinere Verschiebungen werden messbar.", w: [
    { text: "Jeder Wechsel braucht weniger Spiegelweg.", grund: "Den Spiegelweg je Wechsel legt das Licht fest. Was ändert der Sensor?" },
    { text: "Die Wellenlänge wird kürzer.", grund: "Der Sensor wirkt nicht auf die Lichtquelle. Was kann er jetzt besser?" },
    { text: "Die Arme dürfen nicht mehr schwingen.", grund: "Gefragt ist, was man nun messen kann. Was bedeutet ein kleinerer Bruchteil eines Wechsels?" },
  ], h: "Zu welchem Spiegelweg gehört ein Bruchteil eines Wechsels?", e: "Ein kleinerer Bruchteil eines Wechsels gehört zu einem kleineren Spiegelweg." },
];
const technik3: Gen = (rng) => {
  const lambda = pick(rng, [532, 600, 633, 650, 1064]);
  const teil = pick(rng, [10, 20, 50]);
  const dmin = rund(lambda / 2 / teil, 6);
  const genau = pick(rng, GENAU_FRAGEN);
  return aufgabe(intro(`Ein Sensor erkennt Helligkeitsunterschiede so fein, dass er ${pick(rng, ["schon", "bereits"])} $\\frac{1}{${teil}}$ eines vollen Wechsels unterscheidet. Das Licht hat ${zg(lambda, "nm", "λ")}.`), [
    step("Wie klein ist die kleinste Spiegelverschiebung, die man damit bemerkt?", [groesse(dmin, "nm", "$d_{\\mathrm{min}} =$", ["nm", "µm", "mm", "m"], 0.02, [[2 * dmin, "Das Licht läuft den Weg hin und zurück. Wie viel Spiegelweg gehört also zu einem vollen Wechsel?"], [lambda / 2, "Der Sensor unterscheidet schon einen Bruchteil eines Wechsels. Ist der berücksichtigt?"]])], "Ein voller Wechsel gehört zu einem Spiegelweg von einer halben Wellenlänge. Nimm davon den genannten Bruchteil.", `$d_{\\mathrm{min}} = \\frac{1}{${teil}}\\cdot\\frac{\\lambda}{2} = ${komma(dmin)}\\,\\mathsf{nm}$.`),
    step(genau.f, [wahl(rng, genau.r, genau.w)], genau.h, genau.e),
    step("Welche Störung muss man bei so feiner Messung besonders fernhalten?", [wahl(rng, pick(rng, ["Erschütterungen des Aufbaus", "Temperaturschwankungen am Gestell", "Luftdruckschwankungen in einem Arm"]), [
      { text: "Schwankungen der Raumbeleuchtung", grund: "Zusätzliches Licht ändert die Grundhelligkeit, aber keinen Weg. Was verschiebt die Streifen selbst?" },
      { text: "das Magnetfeld der Erde", grund: "Licht und Glasteile reagieren darauf kaum. Was kann eine Weglänge ändern?" },
      { text: "einen großen Abstand zum Schirm", grund: "Ein größerer Abstand verändert nur die Größe des Musters. Was ändert den Unterschied der beiden Wege?" },
    ])], "Was verändert Weglängen um Bruchteile einer Wellenlänge?", "Alles, was Spiegel oder Weg unbemerkt um Nanometer verändert, verfälscht die Zählung."),
  ]);
};

// ---------------------------------------------------------------------------
// Wellenlänge mit dem Michelson-Interferometer

const lambdaBestimmen1: Gen = (rng) => {
  const lambda = pick(rng, [488, 515, 532, 589, 633, 650]);
  const N = pick(rng, [20, 25, 30, 40, 50, 60]);
  const d = rund((N * lambda) / 2 / 1000, 4);
  const wert = rund((2 * d * 1000) / N, 4);
  return aufgabe(intro(`Beim Verschieben eines Spiegels um ${zg(d, "µm", "d")} zählst du ${N} Hell-Dunkel-Wechsel in der Mitte des Schirms.`), [
    step("Stelle $2\\cdot d = N\\cdot\\lambda$ nach der Wellenlänge um.", [{ t: "umstellen", draw: { gap: "umstellen", formel: "2 · d = N · λ", ziel: "λ", answer: "2*d/N", symbols: ["d", "N", "λ"] } }], "Die Wellenlänge soll allein stehen. Teile beide Seiten durch die Zahl der Wechsel.", "$\\lambda = \\frac{2\\cdot d}{N}$"),
    step("Berechne die Wellenlänge des Lichts.", [groesse(wert, "nm", "$\\lambda =$", ["nm", "µm", "mm", "m"], 0.01, [[wert / 2, "Der Gangunterschied ist doppelt so groß wie der Spiegelweg. Hast du das beachtet?"], [wert * 2, "Schau nach, wo die 2 in deiner umgestellten Gleichung steht."]])], "Rechne den Spiegelweg zuerst in Nanometer um. Setze dann die Zahl der Wechsel ein.", `$\\lambda = \\frac{2\\cdot ${komma(d * 1000)}\\,\\mathsf{nm}}{${N}} = ${komma(wert)}\\,\\mathsf{nm}$.`),
  ]);
};

const lambdaBestimmen2: Gen = (rng) => {
  const lambda = pick(rng, [488, 532, 589, 633, 650]);
  const gesucht = pick(rng, ["d", "N"] as const);
  const N = pick(rng, [24, 36, 48, 60, 72, 90]);
  const d = rund((N * lambda) / 2 / 1000, 4);
  const Nw = Math.round((2 * d * 1000) / lambda);
  const aufg = gesucht === "d"
    ? `Mit Licht von ${zg(lambda, "nm", "λ")} sollen genau ${N} Hell-Dunkel-Wechsel erscheinen.`
    : `Ein Spiegel wird um ${zg(d, "µm", "d")} verschoben, das Licht hat ${zg(lambda, "nm", "λ")}.`;
  const form = gesucht === "d" ? "N*λ/2" : "2*d/λ";
  return aufgabe(intro(`${aufg} Es gilt $2\\cdot d = N\\cdot\\lambda$.`), [
    step(`Stelle die Gleichung nach ${gesucht === "d" ? "$d$" : "$N$"} um.`, [{ t: "umstellen", draw: { gap: "umstellen", formel: "2 · d = N · λ", ziel: gesucht, answer: form, symbols: ["d", "N", "λ"] } }], "Die gesuchte Größe soll allein stehen. Welche Größe steht noch bei ihr? Teile durch sie.", gesucht === "d" ? "$d = \\frac{N\\cdot\\lambda}{2}$" : "$N = \\frac{2\\cdot d}{\\lambda}$"),
    gesucht === "d"
      ? step("Wie weit musst du den Spiegel verschieben?", [groesse(d, "µm", "$d =$", ["µm", "nm", "mm", "m"], 0.01, [[2 * d, "Zum Spiegel und zurück: Wie viel Spiegelweg gehört also zu einem Wechsel?"], [4 * d, "Schau nach, ob die 2 im Zähler oder im Nenner stehen muss."]])], "Wie weit muss der Spiegel für einen einzigen Wechsel wandern?", `$d = \\frac{${N}\\cdot ${lambda}\\,\\mathsf{nm}}{2} = ${komma(d)}\\,\\mathsf{\\mu m}$`)
      : step("Wie viele Wechsel zählst du?", [satz("$N =$ ", zahlGap(Nw, { tolerance: 0.5, fehler: nFehler(Nw, 0.5, [[Nw / 2, "Der Gangunterschied ist doppelt so groß wie der Spiegelweg. Hast du das beachtet?"], [Nw / 4, "Schau nach, wo die 2 in deiner umgestellten Gleichung steht."]]) }))], "Rechne beide Längen in dieselbe Einheit um. Dann teilst du.", `$N = \\frac{2\\cdot ${komma(d * 1000)}\\,\\mathsf{nm}}{${lambda}\\,\\mathsf{nm}} \\approx ${Nw}$`),
  ]);
};

/** Wellenlänge und Schrittweite: je Schritt wandert der Spiegel um 2,5 bis 3,25 µm */
const MESSREIHEN = [[500, 10], [625, 8], [600, 10], [500, 12], [650, 10], [400, 15]] as const;
/** größte Abweichung der Steigung, die beim Zeichnen angenommen wird; die Rechenschritte lassen etwas mehr zu */
const STEIGUNG_SPIEL = 0.11;
const STEIGUNG_TOL = 0.12;
const lambdaBestimmen3: Gen = (rng) => {
  const [lambda, schritt] = pick(rng, MESSREIHEN);
  const dStufe = (schritt * lambda) / 2000;
  const viertel = (v: number) => Math.round(v * 4) / 4;
  // deutlich über null: eine Gerade durch den Ursprung liegt dann klar daneben
  const null0 = viertel(dStufe * pick(rng, [1.5, 1.75, 2]));
  const stoer = [0, pick(rng, [-0.25, 0, 0.25]), pick(rng, [-0.25, 0, 0.25]), 0];
  const Ns = [1, 2, 3, 4].map((k) => k * schritt);
  const d = Ns.map((_, i) => rund(null0 + viertel((i + 1) * dStufe) + stoer[i]!, 6));
  const punkte = Ns.map((N, i) => [N, d[i]!] as [number, number]);
  // Ausgleichsgerade nach kleinsten Quadraten
  const xq = Ns.reduce((a, b) => a + b, 0) / 4, yq = d.reduce((a, b) => a + b, 0) / 4;
  const m = rund(Ns.reduce((a, N, i) => a + (N - xq) * (d[i]! - yq), 0) / Ns.reduce((a, N) => a + (N - xq) ** 2, 0), 6);
  const b = rund(yq - m * xq, 6);
  const nm = rund(m * 1000, 4);
  const lam = rund(2 * m * 1000, 4);
  const xMax = Ns[3]! + schritt;
  // Spielraum beim Zeichnen: jede angenommene Gerade hat eine Steigung, die höchstens um STEIGUNG_SPIEL abweicht
  const rest = Math.sqrt(Ns.reduce((a, N, i) => a + (m * N + b - d[i]!) ** 2, 0) / 4);
  const streuN = Math.sqrt(Ns.reduce((a, N) => a + (N - xq) ** 2, 0) / 4);
  const maxWorse = rund(Math.hypot(rest, STEIGUNG_SPIEL * m * streuN) - rest, 4);
  const diagramm: Content = {
    t: "coord", xMax, yMax: Math.ceil(d[3]! + 1), xStep: schritt / 2, yStep: 1, xLabelEvery: schritt, xLabel: "$N$", yLabel: "$d$ in µm",
    dots: punkte,
    draw: [{ gap: "curve", kind: "line", answer: { m, b }, snap: 1, snapY: 0.25, band: { at: [Ns[0]!, Ns[3]!], tol: 1e-6 }, fitTo: { points: punkte, maxWorse } }],
  };
  return aufgabe(intro("Du hast einen Spiegel verschoben und nach je gleich vielen Wechseln $N$ den Spiegelweg $d$ notiert."), [
    step("Zeichne die Ausgleichsgerade durch die Messpunkte.", [diagramm], "Etwa gleich viele Punkte sollen über und unter der Geraden liegen. Sie muss nicht durch den Ursprung gehen.", `Eine gute Gerade geht etwa durch $(${Ns[0]} | ${komma(rund(m * Ns[0]! + b, 2))})$ und $(${Ns[3]} | ${komma(rund(m * Ns[3]! + b, 2))})$.`),
    step("Wie viel Spiegelweg gehört zu einem Wechsel? Bestimme dazu die Steigung deiner Geraden.", [groesse(nm, "nm", "$\\frac{\\Delta d}{\\Delta N} =$", ["nm", "µm", "mm", "m"], STEIGUNG_TOL, [[(d[3]! / Ns[3]!) * 1000, "Die Gerade beginnt nicht unbedingt bei null. Lies zwei Punkte der Geraden ab und bilde die Unterschiede."], [(d[3]! - d[0]!) * 1000, "Die Änderung des Weges gehört zu mehreren Wechseln. Durch wie viele teilst du?"]])], "Lies zwei weit auseinander liegende Punkte deiner Geraden ab. Teile die Änderung des Spiegelwegs durch die Änderung der Wechselzahl.", `$\\frac{\\Delta d}{\\Delta N} \\approx ${komma(nm)}\\,\\mathsf{nm}$`),
    step("Wie groß ist die Wellenlänge?", [groesse(lam, "nm", "$\\lambda =$", ["nm", "µm", "mm", "m"], STEIGUNG_TOL, [[lam / 2, "Wie oft läuft das Licht die Strecke zum Spiegel?"], [lam / 4, "Der Gangunterschied ist größer als der Spiegelweg, nicht kleiner."]])], "Wie oft läuft das Licht die Strecke zum Spiegel? Daraus folgt der Zusammenhang zwischen Steigung und Wellenlänge.", `$\\lambda = 2\\cdot\\frac{\\Delta d}{\\Delta N} \\approx ${komma(lam)}\\,\\mathsf{nm}$`),
  ]);
};

// ---------------------------------------------------------------------------
// Einzelspalt

/** Gitterweite je Lage x_1 der ersten Nullstelle: jede Nullstelle liegt auf einer Linie */
const SPALT_RASTER: Record<number, number> = { 5: 1, 6: 2, 8: 2, 9: 3, 10: 2, 12: 3 };
const SPALTE = (() => {
  const out: { lambda: number; e: number; b: number; x1: number }[] = [];
  for (const lambda of [400, 450, 500, 600, 650]) for (const e of [1.5, 2, 3]) for (const b of [0.1, 0.15, 0.2, 0.25, 0.3]) {
    const x1 = (lambda * 1e-9 * e) / (b * 1e-3) * 1000;
    if (x1 >= 5 && x1 <= 12 && Math.abs(x1 - Math.round(x1)) < 1e-9 && SPALT_RASTER[Math.round(x1)]) out.push({ lambda, e, b, x1: Math.round(x1) });
  }
  return out;
})();
/** Intensität des Einzelspalts, erste Nullstelle bei x1 */
const sinc2 = (x1: number) => `(sin(pi*x/${x1}+0.00001)/(pi*x/${x1}+0.00001))^2`;
function spaltDiagramm(x1: number, weite: number): Content {
  const xm = Math.ceil(weite * x1);
  const schritt = SPALT_RASTER[x1]!;
  let max = Math.ceil(xm / schritt) * schritt;
  // keine Nullstelle genau am Rand, sonst ist das Zählen mehrdeutig
  while (max % x1 === 0) max += schritt;
  return { t: "coord", xMin: -max, xMax: max, yMin: 0, yMax: 0.1, xStep: schritt, yStep: 0.01, xLabelEvery: schritt * 2, yNumbers: false, xLabel: "$x$ in mm", yLabel: "$I$", graphs: [{ fn: sinc2(x1), domain: [-max, max] }] };
}

const einzel1: Gen = (rng) => {
  const s = pick(rng, SPALTE);
  const K = pick(rng, [2, 3]);
  const licht = pick(rng, ["Laserlicht", "Licht einer Natriumlampe mit Spaltblende", "Licht hinter einem Farbfilter"]);
  const diag = spaltDiagramm(s.x1, K + 0.5);
  const xm = (diag as { xMax: number }).xMax;
  const anzahl = 2 * Math.floor(xm / s.x1);
  return aufgabe([...intro(`${licht} fällt durch einen schmalen Spalt. Das Diagramm zeigt die Helligkeit auf dem Schirm, das mittlere Maximum ist oben abgeschnitten.`), diag], [
    step("Wie viele dunkle Stellen (Minima) sind im gezeigten Bereich insgesamt zu sehen?", [satz("Anzahl: ", zahlGap(anzahl, { fehler: nFehler(anzahl, 0, [[anzahl / 2, "Hast du beide Seiten der Mitte gezählt?"], [anzahl + 1, "Berührt die Kurve in der Mitte wirklich die Nulllinie?"]]) }))], "Zähle die Stellen, an denen die Kurve die Nulllinie berührt. Vergiss keine Seite.", `Auf jeder Seite ${anzahl / 2} Minima, zusammen ${anzahl}.`),
    step("Wie breit ist das helle Maximum in der Mitte, von Minimum zu Minimum?", [satz("Breite: ", zahlGap(2 * s.x1, { unit: "mm", tolerance: 0.2, fehler: nFehler(2 * s.x1, 0.2, [[s.x1, "Gemeint ist die Breite von der linken bis zur rechten dunklen Stelle."], [4 * s.x1, "Zähle nur bis zur ersten dunklen Stelle auf jeder Seite."]]) }))], "Lies links und rechts die erste dunkle Stelle ab. Bilde den Abstand.", `Die ersten Minima liegen bei $\\pm ${s.x1}\\,\\mathsf{mm}$, also $${2 * s.x1}\\,\\mathsf{mm}$.`),
  ]);
};

const einzel2: Gen = (rng) => {
  const s = pick(rng, SPALTE);
  const k = pick(rng, [1, 2]);
  const diag = spaltDiagramm(s.x1, 2.5);
  return aufgabe([...intro(`Licht von ${zg(s.lambda, "nm", "λ")} fällt auf einen Spalt, der Schirm steht ${zg(s.e, "m", "e")} entfernt. Die Winkel sind klein, das mittlere Maximum ist oben abgeschnitten.`), diag], [
    step(`Lies ab, wie weit das ${k}. Minimum von der Mitte entfernt ist.`, [satz(`$x_{${k}} =$ `, zahlGap(k * s.x1, { unit: "mm", tolerance: 0.2, fehler: nFehler(k * s.x1, 0.2, [[(3 - k) * s.x1, "Welche dunkle Stelle ist gefragt? Zähle von der Mitte aus."], [2 * k * s.x1, "Gefragt ist der Abstand von der Mitte, nicht von links nach rechts."]]) }))], "Zähle von der Mitte aus die dunklen Stellen nach rechts.", `$x_{${k}} = ${k * s.x1}\\,\\mathsf{mm}$`),
    step(`Berechne die Spaltbreite $b$. Es gilt $b \\cdot \\frac{x_k}{e} = k \\cdot \\lambda$.`, [groesse(s.b, "mm", "$b =$", ["mm", "µm", "nm", "m"], 0.04, [[s.b / k, "Die Ordnung $k$ steht in der Gleichung. Hast du sie beachtet?"], [s.b * 2, "Gehören dein Abstand und deine Ordnung zur selben dunklen Stelle?"], [s.b / 2, "Gefragt ist der Abstand von der Mitte. Hast du die ganze Breite eingesetzt?"]])], "Stelle nach $b$ um. Setze alle Längen in Metern ein.", `$b = \\frac{k\\cdot\\lambda\\cdot e}{x_{${k}}} = \\frac{${k}\\cdot ${s.lambda}\\,\\mathsf{nm}\\cdot ${komma(s.e)}\\,\\mathsf{m}}{${k * s.x1}\\,\\mathsf{mm}} = ${komma(s.b)}\\,\\mathsf{mm}$`),
  ]);
};

// Zeigerkette für n Teilbündel: die Randstrahlen unterscheiden sich um `rand` Wellenlängen (Phase rand·360°)
const RAND_TEXT: Record<number, string> = { 0.25: "ein Viertel einer Wellenlänge", 0.5: "eine halbe Wellenlänge", 1: "eine Wellenlänge", 1.5: "eineinhalb Wellenlängen", 2: "zwei Wellenlängen" };
/** Anzahl Streifen und Gangunterschied der Ränder; ohne die Fälle mit 180° je Schritt (Zeiger lägen übereinander) */
const KETTEN = [3, 4, 5, 6].flatMap((n) => [0.25, 0.5, 1, 1.5, 2].map((rand) => [n, rand] as const)).filter(([n, rand]) => (rand * 360) / n !== 180);
const einzel3: Gen = (rng) => {
  const [n, rand] = pick(rng, KETTEN);
  const start = pick(rng, [0, 90]);
  const delta = (rand * 360) / n;
  const laenge = n === 3 ? 2.5 : n === 4 ? 2 : 1.5;
  const zeiger = Array.from({ length: n }, (_, i) => ({ name: `E_${i + 1}`, laenge, phase: (start + i * delta) % 360 }));
  const kette = zeigerKette(zeiger);
  const punkte = [...kette.anfaenge, kette.ende];
  const radius = Math.ceil(Math.max(...punkte.flatMap((p) => [Math.abs(p[0]), Math.abs(p[1])]), laenge) + 1);
  const szene: ZeigerSzene = { radius, skala: 30, snap: 0.25, snapWinkel: 15, pfeile: [] };
  // nur der erste Zeiger hat einen festen Anfang; alle weiteren hängt das Kind selbst an
  const ziele = kettenZiele(zeiger).map((z, i) => (i === 0 ? z : { ...z, fest: false }));
  // richtiger Vektor oder typische falsche Phase (nicht gedreht, falsch herum, ganzer Randwinkel je Schritt): Anfang und Drehwinkel prüfen lassen
  const fehler = ziele.slice(1).flatMap((z, i) => {
    const k = i + 1;
    const message = `Prüfe $\\vec{E}_{${k + 1}}$: Beginnt er genau an der Spitze des vorigen Zeigers? Ist er gegen diesen um denselben Winkel weitergedreht wie alle anderen?`;
    const vektoren: [number, number][] = [[z.dx, z.dy]];
    const neu = (v: [number, number]) => vektoren.every((w) => Math.hypot(w[0] - v[0], w[1] - v[1]) > 0.6);
    for (const phase of [start, start + k * rand * 360]) {
      const v = zeigerVektor(laenge, phase);
      if (neu(v)) vektoren.push(v);
    }
    const liste = vektoren.map(([dx, dy]) => ({ pfeil: k, dx, dy, message, tag: "Kette" }));
    // spiegelbildliche Kette: gleich weit gedreht, aber in die falsche Richtung
    const spiegel = zeigerVektor(laenge, start - k * delta);
    if (neu(spiegel)) liste.unshift({ pfeil: k, dx: spiegel[0], dy: spiegel[1], message: `In welche Richtung hast du $\\vec{E}_{${k + 1}}$ weitergedreht? Lies im Auftrag den Drehsinn nach.`, tag: "Drehsinn" });
    return liste;
  });
  const rl = kette.laenge;
  const voll = n * laenge;
  const art = rl < 0.05 ? "dunkel" : rl > 0.8 * voll ? "fast volle Helligkeit" : "nur teilweise hell";
  return aufgabe(intro(`Der Spalt wird in ${n} gleich breite Streifen zerlegt. Zwischen den Rändern beträgt der Gangunterschied ${RAND_TEXT[rand]}, der erste Zeiger hat die Phase $${start}^{\\circ}$. Jeder weitere Zeiger ist gegenüber dem vorigen entgegen dem Uhrzeigersinn weitergedreht.`), [
    step("Um wie viel Grad ist jeder Zeiger gegen den vorigen gedreht?", [satz("$\\Delta\\varphi =$ ", zahlGap(delta, { unit: "°", fehler: nFehler(delta, 0, [[rand * 360, "Das ist der Unterschied von Rand zu Rand. Auf wie viele gleich breite Streifen verteilt er sich?"], [(rand * 360) / (n - 1), "Jeder Streifen bekommt den gleichen Anteil. Wie viele Streifen sind es?"]]) }))], "Eine Wellenlänge Gangunterschied bedeutet eine volle Drehung. Verteile die Drehung gleichmäßig auf die Streifen.", `$\\Delta\\varphi = \\frac{${komma(rand * 360)}^{\\circ}}{${n}} = ${komma(delta)}^{\\circ}$`),
    step(`Hänge ${n} Zeiger zu einer Kette aneinander. Jeder ist ${komma(laenge).replace("{,}", ",")} Kästchen lang.`, [{ t: "zeiger", szene, draw: { gap: "zeiger", ziele, fehler, tolWinkel: 12, tolLaenge: 0.2 } }], "Wo beginnt jeder neue Zeiger? Drehe jedes Mal um denselben Winkel weiter.", `Die Phasen sind ${zeiger.map((z) => `$${komma(z.phase)}^{\\circ}$`).join(", ")}. Jeder Zeiger beginnt an der Spitze des vorigen.`),
    step("Was bedeutet das Ende der Kette für diesen Punkt auf dem Schirm?", [wahl(rng, art, ["dunkel", "fast volle Helligkeit", "nur teilweise hell"].filter((t) => t !== art).map((text) => ({ text, grund: "Vergleiche den Abstand vom Anfang zur Spitze mit der gestreckten Kette. Wie lang ist der Gesamtzeiger?" })))], "Der Gesamtzeiger reicht vom Anfang der Kette zu ihrem Ende. Wie lang ist er?", `Der Gesamtzeiger hat die Länge ${komma(rund(rl, 2)).replace("{,}", ",")} Kästchen, gestreckt wären es ${komma(voll).replace("{,}", ",")}.`),
  ]);
};

// ---------------------------------------------------------------------------
// Doppelspalt mit Einzelspalt-Einhüllende

function doppelDiagramm(dx: number, m: number): Content {
  const xm = Math.ceil(m * dx * 1.4);
  const schritt = dx >= 3 ? dx : 2;
  const max = Math.ceil(xm / schritt) * schritt;
  return { t: "coord", xMin: -max, xMax: max, yMin: 0, yMax: 1.2, xStep: schritt / 2, yStep: 0.1, xLabelEvery: schritt, yNumbers: false, xLabel: "$x$ in mm", yLabel: "$I$", graphs: [
    { fn: `cos(pi*x/${dx})^2*${sinc2(m * dx)}`, domain: [-max, max] },
    { fn: sinc2(m * dx), domain: [-max, max], dashed: true, color: "g2" },
  ] };
}

const doppel1: Gen = (rng) => {
  const m = pick(rng, [3, 4, 5, 6]);
  const dx = pick(rng, [2, 3, 4, 5, 6]);
  return aufgabe([...intro("Das Diagramm zeigt die Helligkeit hinter einem Doppelspalt. Die gestrichelte Linie ist die Einhüllende durch die Spaltbreite."), doppelDiagramm(dx, m)], [
    step("Wie viele helle Maxima liegen im mittleren Band der Einhüllenden?", [satz("Anzahl: ", zahlGap(2 * m - 1, { fehler: nFehler(2 * m - 1, 0, [[m, "Hast du beide Seiten der Mitte mitgezählt?"], [2 * m + 1, "Liegt an den Rändern des Bandes noch ein sichtbares Maximum?"], [2 * m - 2, "Hast du das Maximum in der Mitte mitgezählt?"]]) }))], "Zähle alle Spitzen zwischen den ersten Nullstellen der gestrichelten Linie, links und rechts.", `Die mittlere Ordnung und je ${m - 1} auf jeder Seite ergeben $${2 * m - 1}$ Maxima.`),
    step("Welche Ordnung fällt am Rand des mittleren Bandes aus?", [satz("Ordnung $k =$ ", zahlGap(m, { fehler: [{ wert: m - 1, frage: "Diese Ordnung ist noch sichtbar. Welche kommt als nächste?" }] }))], "Nummeriere die Maxima von der Mitte aus. Wo sollte das nächste liegen und ist dunkel?", `Die ${m}. Ordnung liegt an der Nullstelle der Einhüllenden.`),
  ]);
};

const doppel2: Gen = (rng) => {
  const m = pick(rng, [3, 4, 5, 6]);
  const b = pick(rng, [20, 30, 40, 50, 60]);
  const f = pick(rng, [2, 3]);
  const g = m * b;
  const neu = b / f;
  const anzahl = 2 * f * m - 1;
  return aufgabe(intro(`Ein Doppelspalt hat den Spaltabstand ${zg(g, "µm", "g")} und die Spaltbreite ${zg(b, "µm", "b")}.`), [
    step("Welche Ordnung der Doppelspalt-Maxima fehlt zuerst?", [satz("$k =$ ", zahlGap(m, { fehler: nFehler(m, 0, [[1, "Das erste Maximum liegt noch weit innerhalb der Einhüllenden. Wann trifft ein Maximum auf die erste Nullstelle?"], [m - 1, "Diese Ordnung ist noch sichtbar. Welche kommt als nächste?"]]) }))], "Wann liegt ein Maximum des Doppelspalts genau auf der ersten Nullstelle des Einzelspalts? Vergleiche beide Winkelbedingungen.", `$k = \\frac{g}{b} = \\frac{${g}}{${b}} = ${m}$`),
    step(`Nun werden beide Spalte auf die Breite ${zg(rund(neu, 4), "µm", "b")} verschmälert, der Spaltabstand bleibt. Wie viele Maxima liegen jetzt im mittleren Band?`, [satz("Anzahl: ", zahlGap(anzahl, { fehler: nFehler(anzahl, 0, [[2 * m - 1, "Die Spaltbreite ist jetzt eine andere. Was passiert mit der Einhüllenden?"], [f * m, "Zähle beide Seiten der Mitte."]]) }))], "Wird das mittlere Band bei schmaleren Spalten breiter oder schmaler? Bestimme zuerst die neue fehlende Ordnung.", `Neu fehlt die Ordnung $k = \\frac{${g}}{${komma(neu)}} = ${f * m}$, also sind es $2\\cdot ${f * m} - 1 = ${anzahl}$ Maxima.`),
  ]);
};

/** Ablesewerte, bei denen Spaltabstand und Spaltbreite glatte Zahlen ergeben */
const BILD_SPALTE = [400, 450, 500, 600, 650].flatMap((lambda) => [1.5, 2, 2.5, 3].flatMap((e) => [2, 3, 4].flatMap((dx) => [3, 4, 5].map((m) => ({ lambda, e, dx, m })))))
  .filter(({ lambda, e, dx, m }) => {
    const gm = (lambda * e) / dx / 1000;
    const glatt = (v: number) => Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-6;
    return glatt(gm) && glatt(gm / m) && m * dx <= 16;
  });
const doppel3: Gen = (rng) => {
  const { lambda, e, dx, m } = pick(rng, BILD_SPALTE);
  const gm = rund((lambda * 1e-9 * e) / (dx * 1e-3) * 1000, 5);
  const bm = rund(gm / m, 5);
  return aufgabe([...intro(`Licht von ${zg(lambda, "nm", "λ")} fällt auf einen Doppelspalt, der Schirm ist ${zg(e, "m", "e")} entfernt. Lies aus dem Diagramm ab, was du brauchst.`), doppelDiagramm(dx, m)], [
    step("Wie weit sind zwei benachbarte Maxima auseinander?", [satz("$\\Delta x =$ ", zahlGap(dx, { unit: "mm", tolerance: 0.1, fehler: nFehler(dx, 0.1, [[dx / 2, "Von hell zu hell ist gemeint, nicht von hell zu dunkel."], [m * dx, "Das ist der Abstand bis zur Nullstelle der gestrichelten Linie."]]) }))], "Miss über mehrere Abstände und teile dann durch ihre Anzahl.", `$\\Delta x = ${dx}\\,\\mathsf{mm}$`),
    step("Wie weit liegt die erste Nullstelle der Einhüllenden von der Mitte?", [satz("$x_1 =$ ", zahlGap(m * dx, { unit: "mm", tolerance: 0.2, fehler: nFehler(m * dx, 0.2, [[2 * m * dx, "Gefragt ist der Abstand von der Mitte, nicht die Breite des Bandes."], [(m - 1) * dx, "Dort steht noch ein Maximum. Wo ist die gestrichelte Linie bei null?"]]) }))], "Folge der gestrichelten Linie von der Mitte nach rechts bis zur Null.", `$x_1 = ${m * dx}\\,\\mathsf{mm}$`),
    step("Berechne den Spaltabstand $g$. Es gilt $\\Delta x = \\frac{\\lambda\\cdot e}{g}$.", [groesse(gm, "mm", "$g =$", ["mm", "µm", "nm", "m"], 0.06, [[bm, "Welcher Abstand gehört zu den schmalen Streifen, welcher zur gestrichelten Linie?"], [2 * gm, "Prüfe dein $\\Delta x$: von hell zu hell."]])], "Stelle nach $g$ um. Rechne alle Längen in Meter um.", `$g = \\frac{\\lambda\\cdot e}{\\Delta x} = ${komma(gm)}\\,\\mathsf{mm}$`),
    step("Berechne die Spaltbreite $b$. Es gilt $x_1 = \\frac{\\lambda\\cdot e}{b}$.", [groesse(bm, "mm", "$b =$", ["mm", "µm", "nm", "m"], 0.05, [[gm, "Die Spaltbreite gehört zur gestrichelten Linie, nicht zu den schmalen Streifen."], [bm / 2, "Gefragt ist der Abstand der Nullstelle von der Mitte, nicht die ganze Breite."]])], "Gleiche Form wie bei $g$, aber mit der Nullstelle der Einhüllenden.", `$b = \\frac{\\lambda\\cdot e}{x_1} = ${komma(bm)}\\,\\mathsf{mm}$`),
  ]);
};

// ---------------------------------------------------------------------------
// Polarisation

const pol1: Gen = (rng) => {
  const alpha = pick(rng, [0, 30, 45, 60, 120, 150]);
  const diff = pick(rng, [0, 90, 45, 30, 60]);
  const beta = (alpha + diff) % 180;
  const richtig = diff === 0 ? "so hell wie direkt hinter Filter 1" : diff === 90 ? "dunkel" : "heller als dunkel, aber schwächer als hinter Filter 1";
  const andere = ["so hell wie direkt hinter Filter 1", "dunkel", "heller als dunkel, aber schwächer als hinter Filter 1"].filter((t) => t !== richtig);
  const hellste = diff === 90;
  const ziel = hellste ? alpha : (alpha + 90) % 180;
  return aufgabe(intro(`Unpolarisiertes Lampenlicht fällt auf Filter 1 mit der Durchlassrichtung ${alpha}°, dahinter steht Filter 2 bei ${beta}°. Winkel zählen ab der Senkrechten.`), [
    step("Welchen Winkel (höchstens 90°) bildet die Schwingungsrichtung des Lichts hinter Filter 1 mit der Durchlassrichtung von Filter 2?", [satz("Winkel: ", zahlGap(diff, { unit: "°", fehler: nFehler(diff, 0, [[beta, "Gefragt ist der Winkel zwischen Licht und Filter 2, nicht die Stellung von Filter 2 allein."], [180 - diff, "Zwei Richtungen bilden immer auch einen Winkel bis 90 Grad. Welcher ist das?"]]) }))], "In welcher Richtung schwingt das Licht, das Filter 1 verlässt?", `Hinter Filter 1 schwingt das Licht unter $${alpha}^{\\circ}$, zu Filter 2 sind das $${diff}^{\\circ}$.`),
    step("Wie hell ist es hinter Filter 2?", [wahl(rng, richtig, andere.map((text) => ({ text, grund: "Vergleiche die Durchlassrichtung von Filter 2 mit der Schwingungsrichtung. Wie groß ist der Winkel zwischen ihnen?" })))], "Wie groß ist der Winkel zwischen den beiden Durchlassrichtungen?", `Die Filter sind um $${diff}^{\\circ}$ gegeneinander gedreht.`),
    step(`Du drehst nun Filter 2. Bei welcher Stellung zwischen $0^{\\circ}$ und $179^{\\circ}$ ist es dahinter ${hellste ? "am hellsten" : "ganz dunkel"}?`, [satz("Filter 2 auf ", zahlGap(ziel, { unit: "°" }))], hellste ? "Am hellsten wird es, wenn das Filter die ankommende Schwingung ganz durchlässt." : "Dunkel wird es, wenn die Durchlassrichtung quer zur Schwingung steht.", hellste ? `Gleiche Richtung wie Filter 1: $${ziel}^{\\circ}$.` : `Gekreuzt: $${ziel}^{\\circ}$.`),
  ]);
};

const pol2: Gen = (rng) => {
  const a1 = pick(rng, [0, 10, 20, 30, 40, 50, 60]);
  const phi = pick(rng, [30, 45, 60]);
  const start = { versuch: 0, lampe: 0, f1: true, f2: false, f3: true, a1, a3: a1 };
  const lux = (a3: number) => anzeigeLux(polNormal({ ...start, a3 }));
  const I0 = lux(a1), Ip = lux(a1 + phi), I90 = lux(a1 + 90);
  const q = rund((Ip - I90) / (I0 - I90), 3);
  return aufgabe([
    ...intro(`Du misst mit dem Luxmeter hinter zwei Filtern. Filter 1 steht fest auf ${a1}°, gedreht wird nur Filter 2.`),
    { t: "sim", sim: "polarisation", start, gesperrt: ["versuch", "lampe", "f1", "f2", "f3", "a1", "theta", "x"], tabelle: false, auswertung: false, caption: "Stelle Filter 2 ein und lies das Luxmeter ab." },
  ], [
    step(`Miss die Helligkeit bei den Filter-2-Stellungen ${a1}°, ${a1 + phi}° und ${a1 + 90}°.`, [
      satz(`Bei $${a1}^{\\circ}$: `, zahlGap(I0, { unit: "lx", tolerance: 3 })),
      satz(`Bei $${a1 + phi}^{\\circ}$: `, zahlGap(Ip, { unit: "lx", tolerance: 3 })),
      satz(`Bei $${a1 + 90}^{\\circ}$: `, zahlGap(I90, { unit: "lx", tolerance: 2 })),
    ], "Drehe nur Filter 2 und warte, bis der Wert steht. Die dritte Stellung zeigt, was vom Raumlicht übrig bleibt.", `$${I0}\\,\\mathsf{lx}$, $${Ip}\\,\\mathsf{lx}$, $${I90}\\,\\mathsf{lx}$.`),
    step(`Ziehe die Helligkeit bei ${a1 + 90}° von den beiden anderen ab. Welcher Anteil von der vollen Helligkeit bleibt bei ${phi}° Drehung?`, [satz("Anteil: ", zahlGap(q, { tolerance: 0.04 }))], "Erst das Raumlicht abziehen, dann den gedrehten Wert durch den größten Wert teilen.", `$\\frac{${Ip} - ${I90}}{${I0} - ${I90}} \\approx ${komma(q)}$`),
    step("Welche Formel beschreibt deine Messung?", [wahl(rng, "$I(\\varphi) = I_0\\cdot\\cos^2(\\varphi)$", [
      { text: "$I(\\varphi) = I_0\\cdot\\cos(\\varphi)$", grund: "Prüfe die Formel bei deinem Winkel. Passt der Wert zu deinem Anteil?" },
      { text: "$I(\\varphi) = I_0\\cdot\\sin^2(\\varphi)$", grund: "Bei welchem Winkel ist es am hellsten? Prüfe die Formel bei null Grad." },
      { text: "$I(\\varphi) = I_0\\cdot\\frac{\\varphi}{90^{\\circ}}$", grund: "Bei welchem Winkel ist es am hellsten? Wird es mit mehr Drehung heller oder dunkler?" },
    ])], "Vergleiche den Anteil mit dem Kosinus des Winkels und mit seinem Quadrat.", `$\\cos^2(${phi}^{\\circ}) = ${komma(rund(Math.cos(phi * RAD) ** 2, 3))}$`),
  ]);
};

/** Rundungsreste (cos(90°)) als null */
const nullBei = (v: number) => (Math.abs(v) < 1e-9 ? 0 : v);
const pol3: Gen = (rng) => {
  const [a, b] = pick(rng, [[30, 60], [45, 90], [60, 90], [30, 90], [45, 45], [60, 30], [20, 70], [40, 80]] as const);
  const I0 = pick(rng, [240, 320, 400, 480, 640]);
  const I1 = rund(I0 * Math.cos(a * RAD) ** 2, 4);
  const I2 = nullBei(rund(I1 * Math.cos((b - a) * RAD) ** 2, 4));
  const ohne = nullBei(rund(I0 * Math.cos(b * RAD) ** 2, 4));
  // Fehlerwerte nur, wenn sie klar neben der Lösung und untereinander verschieden sind
  const lxFehler = (antwort: number, liste: Denkfehler[]) => {
    const fehler: { wert: number; frage: string }[] = [];
    for (const [v, frage] of liste) {
      const wert = nullBei(rund(v, 4));
      const abstand = Math.max(1, 0.05 * Math.max(antwort, wert));
      if (wert < 0 || Math.abs(wert - antwort) <= abstand || fehler.some((f) => Math.abs(f.wert - wert) <= abstand)) continue;
      fehler.push({ wert, frage });
    }
    return fehler.length ? { fehler } : {};
  };
  return aufgabe(intro(`Hinter dem ersten Filter (Durchlassrichtung $0^{\\circ}$) hat das Licht ${zg(I0, "lx", "I_0")}. Danach folgen ein Filter bei ${a}° und ein Filter bei ${b}°, beide ideal.`), [
    step(`Wie hell ist es hinter dem Filter bei ${a}°?`, [satz("$I_1 =$ ", zahlGap(I1, { unit: "lx", decimal: true, relTolerance: 0.02, fehler: [{ wert: rund(I0 * Math.cos(a * RAD), 4), frage: "Geht es um die Amplitude oder um die Helligkeit? Was wird quadriert?" }] }))], "Nur der Winkel zwischen den beiden benachbarten Filtern zählt. Wie hängt die Helligkeit von ihm ab?", `$I_1 = I_0\\cdot\\cos^2(${a}^{\\circ}) = ${komma(I1)}\\,\\mathsf{lx}$`),
    step(`Wie hell ist es hinter dem Filter bei ${b}°?`, [satz("$I_2 =$ ", zahlGap(I2, { unit: "lx", decimal: true, relTolerance: 0.02, ...(I2 === 0 ? { tolerance: 0.5 } : {}), ...lxFehler(I2, [
      [I1 * Math.cos(b * RAD) ** 2, "Welcher Winkel zählt: der zur Senkrechten oder der zum Filter davor?"],
      [I0 * Math.cos((b - a) * RAD) ** 2, "Wie hell ist das Licht, das bei diesem Filter ankommt? Hat das Filter davor nichts weggenommen?"],
    ]) }))], "Hinter dem mittleren Filter schwingt das Licht in dessen Richtung. Welcher Winkel zählt jetzt?", `$I_2 = I_1\\cdot\\cos^2(${Math.abs(b - a)}^{\\circ}) = ${komma(I2)}\\,\\mathsf{lx}$`),
    step(`Nun nimmst du das mittlere Filter heraus. Wie hell ist es hinter dem Filter bei ${b}°?`, [satz("$I =$ ", zahlGap(ohne, { unit: "lx", decimal: true, relTolerance: 0.02, ...(ohne === 0 ? { tolerance: 0.5 } : {}), ...lxFehler(ohne, [
      [I2, "Das mittlere Filter ist nicht mehr da. Welcher Winkel liegt jetzt zwischen den beiden Filtern?"],
      [I1 * Math.cos(b * RAD) ** 2, "Ohne das mittlere Filter kommt am letzten Filter wieder das Licht vom ersten an. Wie hell ist es?"],
      [I0 * Math.cos(b * RAD), "Geht es um die Amplitude oder um die Helligkeit? Was wird quadriert?"],
    ]) }))], "Jetzt liegen Filter 1 und das letzte Filter direkt hintereinander.", ohne === 0 ? "Die beiden Filter stehen gekreuzt: $I = 0\\,\\mathsf{lx}$." : `$I = I_0\\cdot\\cos^2(${b}^{\\circ}) = ${komma(ohne)}\\,\\mathsf{lx}$`),
  ]);
};

// ---------------------------------------------------------------------------
// Zeigerdarstellung bei Polarisation

/** kleinster Längenunterschied (Kästchen) zwischen richtigem und typisch falschem Zeiger: die Prüfung lässt ein halbes Kästchen zu */
const KLAR = 0.75;
const Z1_FAELLE = [30, 45, 60, 37, 53].flatMap((phi) => [3, 4, 5, 6, 7, 8].map((L) => ({ phi, L })))
  .filter(({ phi, L }) => L * (1 - Math.cos(phi * RAD)) >= KLAR);
const polZ1: Gen = (rng) => {
  const { phi, L } = pick(rng, Z1_FAELLE);
  const E = zeigerVektor(L, phi);
  const par = rund(L * Math.cos(phi * RAD), 4);
  const szene: ZeigerSzene = { radius: L + 1, skala: 30, snap: 0.25, snapWinkel: 1, pfeile: [{ name: "E", von: [0, 0], dx: E[0], dy: E[1], farbe: 1 }] };
  return aufgabe(intro(`Linear polarisiertes Licht mit der Amplitude ${L} Kästchen schwingt unter ${phi}° zur Durchlassrichtung des Filters. Die Durchlassrichtung liegt waagerecht.`), [
    step("Zeichne die Komponente, die das Filter durchlässt, als Zeiger.", [{ t: "zeiger", szene, draw: { gap: "zeiger", ziele: [{ name: "E_p", von: [0, 0], dx: par, dy: 0, fest: true }], tolWinkel: 6, tolLaenge: 0.05 } }], "Fälle vom Ende des Zeigers ein Lot auf die Durchlassrichtung.", `Die Komponente ist $E\\cdot\\cos(${phi}^{\\circ})$ lang und liegt waagerecht.`),
    step("Wie lang ist diese Komponente in Kästchen? Runde auf zwei Nachkommastellen.", [satz("Länge: ", zahlGap(rund(par, 3), { decimal: true, tolerance: 0.05, ...(phi === 45 ? {} : { fehler: [{ wert: rund(L * Math.sin(phi * RAD), 3), frage: "Welche Seite des Dreiecks liegt am Winkel an?" }] }) }))], "Die Komponente ist die Ankathete zum Winkel zwischen Schwingung und Durchlassrichtung.", `$E_{\\mathrm{p}} = ${L}\\cdot\\cos(${phi}^{\\circ}) \\approx ${komma(rund(par, 3))}$`),
  ]);
};

const WINKEL_ALLE = [0, 30, 45, 60, 90, 120, 135, 150, 180];
const polZ2: Gen = (rng) => {
  const phi = pick(rng, [30, 45, 60, 37, 53, 20, 70, 15]);
  const winkel = pickN(rng, WINKEL_ALLE, 4).sort((x, y) => x - y);
  const proz = (w: number) => Math.round(100 * Math.cos(w * RAD) ** 2);
  return aufgabe(intro("Linear polarisiertes Licht trifft auf ein Filter. Die Helligkeit vor dem Filter ist 100 %."), [
    step(`Die Schwingung steht unter ${phi}° zur Durchlassrichtung. Wie groß ist der Anteil der Helligkeit, der durchkommt? Gib Prozent an.`, [satz("Anteil: ", zahlGap(rund(100 * Math.cos(phi * RAD) ** 2, 3), { unit: "%", decimal: true, tolerance: 1, fehler: [{ wert: rund(100 * Math.cos(phi * RAD), 3), frage: "Das ist der Anteil der Zeigerlänge. Was wird aus der Länge für die Helligkeit?" }] }))], "Wie viel vom Zeiger lässt das Filter durch? Und wie hängt die Helligkeit von der Zeigerlänge ab?", `$\\cos^2(${phi}^{\\circ}) = ${komma(rund(Math.cos(phi * RAD) ** 2, 3))}$`),
    step("Trage für diese Winkel den Anteil der Helligkeit in Prozent in das Diagramm ein.", [{
      t: "coord", xMax: 180, yMax: 125, xStep: 15, yStep: 25, xLabelEvery: 45, yLabelEvery: 25, xLabel: "$φ$ in °", yLabel: "Helligkeit in %",
      place: winkel.map((w, i) => ({ gap: "gridpoint" as const, label: "ABCD"[i]!, answer: [w, proz(w)] as [number, number], tolerance: 6 })),
    }], `Berechne für die Winkel ${winkel.map((w) => `${w}°`).join(", ")} jeweils das Quadrat des Kosinus.`, winkel.map((w) => `$${w}^{\\circ}$: $${proz(w)}\\,\\%$`).join("\n")),
  ]);
};

/** erstes Filter, Drehung zum zweiten und Amplitude, bei denen jede vergessene oder falsche Projektion klar auffällt */
const ZEIGER_FAELLE = [30, 35, 40, 45, 50, 60].flatMap((a) => [-60, -45, -30, 30, 45, 60].flatMap((dreh) => [6, 7, 8].map((L) => ({ a, b: a + dreh, L }))))
  .filter(({ a, b, L }) => {
    if (b < 0) return false;
    const ca = Math.cos(a * RAD), cd = Math.cos((b - a) * RAD);
    const l1 = L * ca, l2 = l1 * cd;
    return l2 >= 1.4 && L - l1 >= KLAR && l1 - l2 >= KLAR && L * cd - l2 >= KLAR && (a === 45 || Math.abs(L * Math.sin(a * RAD) - l1) >= KLAR);
  });
const polZ3: Gen = (rng) => {
  const { a, b, L } = pick(rng, ZEIGER_FAELLE);
  const l1 = L * Math.cos(a * RAD);
  const l2 = l1 * Math.cos((b - a) * RAD);
  const E1 = zeigerVektor(l1, a);
  const E2 = zeigerVektor(l2, b);
  const nach = rund(100 * (l2 / L) ** 2, 3);
  const szene: ZeigerSzene = { radius: L + 1, skala: 15, snap: 0.25, snapWinkel: 5, pfeile: [{ name: "E", von: [0, 0], dx: L, dy: 0, farbe: 1 }] };
  const ziele = [{ name: "E_1", von: [0, 0] as [number, number], dx: E1[0], dy: E1[1], fest: true }, { name: "E_2", von: [0, 0] as [number, number], dx: E2[0], dy: E2[1], fest: true }];
  return aufgabe(intro(`Das Licht schwingt waagerecht mit der Amplitude ${L} Kästchen. Es geht nacheinander durch Filter bei ${a}° und bei ${b}° zur Waagerechten.`), [
    step("Zeichne die Zeiger nach dem ersten und nach dem zweiten Filter.", [{ t: "zeiger", szene, draw: { gap: "zeiger", ziele, tolWinkel: 8, tolLaenge: 0.05 } }], "Was lässt ein Filter vom ankommenden Zeiger übrig? Beginne immer vom Mittelpunkt aus.", `$E_1 = ${L}\\cdot\\cos(${a}^{\\circ}) \\approx ${komma(rund(l1, 3))}$, $E_2 = E_1\\cdot\\cos(${Math.abs(b - a)}^{\\circ}) \\approx ${komma(rund(l2, 3))}$`),
    step("Wie viel Prozent der Helligkeit vor dem ersten Filter kommen hinter dem zweiten an?", [satz("Anteil: ", zahlGap(nach, { unit: "%", decimal: true, tolerance: 1, fehler: nFehler(nach, 1, [[100 * (l2 / L), "Das ist der Anteil der Zeigerlänge. Was wird daraus für die Helligkeit?"], [100 * (l2 / l1) ** 2, "Verglichen wird mit dem Licht vor dem ersten Filter."]]) }))], "Vergleiche die Länge des letzten Zeigers mit der ersten Länge und quadriere das Verhältnis.", `$\\cos^2(${a}^{\\circ})\\cdot\\cos^2(${Math.abs(b - a)}^{\\circ}) = ${komma(rund(nach / 100, 3))}$`),
  ]);
};

// ---------------------------------------------------------------------------
// Bragg-Reflexion

const KRISTALLE = [{ name: "Kochsalz", d: 282 }, { name: "Lithiumfluorid", d: 201 }, { name: "Kaliumbromid", d: 330 }, { name: "Kaliumchlorid", d: 315 }] as const;
const grad = (sin: number) => Math.asin(sin) / RAD;
const braggGl = "2 · d · sin(ϑ) = k · λ";

function braggSkizze(): Content {
  const items: SketchItem[] = [
    { k: "line", from: [0.5, 2.4], to: [9.5, 2.4], thick: true },
    { k: "line", from: [0.5, 0.6], to: [9.5, 0.6], thick: true },
    ...[1.5, 3, 4.5, 6, 7.5].flatMap((x): SketchItem[] => [{ k: "circle", center: [x, 2.4], r: 0.14, fill: "muted" }, { k: "circle", center: [x, 0.6], r: 0.14, fill: "muted" }]),
    { k: "line", from: [1.8, 4.5], to: [4.5, 2.4], color: "g2", arrow: true },
    { k: "line", from: [4.5, 2.4], to: [7.2, 4.5], color: "g2", arrow: true },
    { k: "line", from: [0.55, 3.67], to: [4.5, 0.6], color: "g3", arrow: true },
    { k: "line", from: [4.5, 0.6], to: [8.45, 3.67], color: "g3", arrow: true },
    { k: "line", from: [4.5, 2.4], to: [4.5, 0.6], dashed: true },
    { k: "line", from: [4.5, 2.4], to: [3.63, 1.27], dashed: true },
    { k: "line", from: [4.5, 2.4], to: [5.37, 1.27], dashed: true },
    { k: "text", at: [3.85, 0.7], text: "a" },
    { k: "text", at: [5.15, 0.7], text: "a" },
    { k: "dim", from: [9.3, 0.6], to: [9.3, 2.4], label: "d", side: "right" },
    { k: "angle", at: [4.5, 2.4], a: [1.8, 4.5], b: [0.5, 2.4], label: "ϑ", r: 0.9 },
  ];
  return { t: "sketch", width: 10, height: 4.7, items, alt: "Zwei Netzebenen im Abstand d, zwei Strahlen treffen unter dem Winkel ϑ auf und werden reflektiert." };
}

const bragg1: Gen = (rng) => {
  const kr = pick(rng, KRISTALLE);
  const ziel = pick(rng, ["λ", "d"] as const);
  const k = pick(rng, [1, 2]);
  const lambda = pick(rng, [71, 100, 139, 154]);
  const theta = rund(grad((k * lambda) / (2 * kr.d)), 4);
  const wert = ziel === "λ" ? rund((2 * kr.d * Math.sin(theta * RAD)) / k, 4) : rund((k * lambda) / (2 * Math.sin(theta * RAD)), 4);
  const gegeben = ziel === "λ" ? `Ein Kristall hat den Netzebenenabstand ${zg(kr.d, "pm", "d")}.` : `Röntgenstrahlung mit ${zg(lambda, "pm", "λ")} trifft auf einen Kristall.`;
  const bogen = ziel === "λ" ? (2 * kr.d * sinBogen(theta)) / k : (k * lambda) / (2 * sinBogen(theta));
  const fehl: Denkfehler[] = ziel === "λ"
    ? [[wert * k, "In der Bragg-Gleichung steht die Ordnung. Hast du sie beachtet?"], [wert / 2, "Wie viele Male läuft der untere Strahl die Zusatzstrecke?"], [bogen, "Stelle den Rechner auf Grad."]]
    : [[wert / k, "In der Bragg-Gleichung steht die Ordnung. Hast du sie beachtet?"], [wert * 2, "Wie viele Male läuft der untere Strahl die Zusatzstrecke?"], [bogen, "Stelle den Rechner auf Grad."]];
  return aufgabe([...intro(`${gegeben} Das ${k}. Maximum liegt beim Glanzwinkel ${zg(rund(theta, 3), "°", "ϑ")}.`), braggSkizze()], [
    step(`Stelle die Bragg-Gleichung nach $${ziel === "λ" ? "\\lambda" : "d"}$ um.`, [{ t: "umstellen", draw: { gap: "umstellen", formel: braggGl, ziel, answer: ziel === "λ" ? "2*d*sin(ϑ)/k" : "k*λ/(2*sin(ϑ))", symbols: ["d", "ϑ", "k", "λ"] } }], "Die gesuchte Größe soll allein stehen. Welche Faktoren stehen noch bei ihr?", ziel === "λ" ? "$\\lambda = \\frac{2\\cdot d\\cdot\\sin(\\vartheta)}{k}$" : "$d = \\frac{k\\cdot\\lambda}{2\\cdot\\sin(\\vartheta)}$"),
    step(`Berechne $${ziel === "λ" ? "\\lambda" : "d"}$.`, [groesse(wert, "pm", `$${ziel === "λ" ? "\\lambda" : "d"} =$`, ["pm", "nm", "µm", "m"], 0.02, fehl)], "Stelle den Taschenrechner auf Grad. Setze dann alle Werte ein.", `$${ziel === "λ" ? "\\lambda" : "d"} \\approx ${komma(wert, 3)}\\,\\mathsf{pm}$`),
  ]);
};

/** Kombinationen, bei denen 2·d/λ nicht ganzzahlig ist: sonst läge die höchste Ordnung genau bei 90° */
const ORDNUNG_FAELLE = KRISTALLE.flatMap((kr) => [63, 71, 139, 154, 178].map((lambda) => ({ kr, lambda }))).filter(({ kr, lambda }) => Math.abs((2 * kr.d) / lambda - Math.round((2 * kr.d) / lambda)) > 0.02);
const bragg2: Gen = (rng) => {
  const { kr, lambda } = pick(rng, ORDNUNG_FAELLE);
  const k = pick(rng, [1, 2]);
  const theta = rund(grad((k * lambda) / (2 * kr.d)), 4);
  const kmax = Math.floor((2 * kr.d) / lambda);
  return aufgabe([...intro(`Röntgenstrahlung mit ${zg(lambda, "pm", "λ")} trifft auf ${kr.name} mit dem Netzebenenabstand ${zg(kr.d, "pm", "d")}.`), braggSkizze()], [
    step(`Unter welchem Glanzwinkel erscheint das ${k}. Maximum?`, [satz("$\\vartheta =$ ", zahlGap(rund(theta, 3), { unit: "°", decimal: true, tolerance: 0.2, fehler: nFehler(rund(theta, 3), 0.2, [[grad((k * lambda) / kr.d), "In der Bragg-Gleichung steht der Netzebenenabstand mit einem Faktor. Welchem?"], [rund(grad(lambda / (2 * kr.d)) * k, 3), "Die Ordnung gehört in den Sinus, nicht vor den Winkel. Löse erst nach dem Sinus auf."], [grad(lambda / (2 * kr.d)), "Welche Ordnung ist gefragt?"]]) }))], "Löse die Bragg-Gleichung nach $\\sin(\\vartheta)$ auf und bilde dann die Umkehrung. Stelle den Rechner auf Grad.", `$\\vartheta = \\arcsin\\left(\\frac{${k}\\cdot ${lambda}}{2\\cdot ${kr.d}}\\right) \\approx ${komma(theta, 3)}^{\\circ}$`),
    step("Wie viele Ordnungen können bei diesem Kristall überhaupt auftreten?", [satz("Höchste Ordnung $k_{\\mathrm{max}} =$ ", zahlGap(kmax, { fehler: nFehler(kmax, 0, [[kmax + 1, "Die Ordnung ist eine ganze Zahl, und der Sinus darf 1 nicht überschreiten. Wie rundest du?"], [Math.floor(kr.d / lambda), "Schau auf die Bragg-Gleichung: Welcher Faktor steht vor dem Netzebenenabstand?"]]) }))], "Der Sinus kann nicht größer als 1 werden. Was folgt daraus für $k$?", `$k_{\\mathrm{max}} \\le \\frac{2\\cdot d}{\\lambda} = ${komma(rund((2 * kr.d) / lambda, 3))}$, also ${kmax}.`),
  ]);
};

function spektrumDiagramm(winkel: { t: number; h: number; marke?: string }[], xMax: number): Content {
  const peaks = winkel.map((p) => `${p.h}*exp(-((x-${rund(p.t, 5)})/0.22)^2)`).join("+");
  const erst = Math.min(...winkel.map((p) => p.t));
  const unter = erst * 0.45;
  const xMin = Math.max(0, Math.floor(erst) - 4);
  return {
    t: "coord", xMin, xMax, yMin: 0, yMax: 1.4, xStep: 1, yStep: 0.1, xLabelEvery: 2, yNumbers: false, xLabel: "$ϑ$ in °", yLabel: "Zählrate",
    graphs: [{ fn: `${peaks}+0.18*(x-${rund(unter, 3)})*exp(-(x-${rund(unter, 3)})/6)`, domain: [Math.max(unter, xMin), xMax] }],
    ...(winkel.some((p) => p.marke) ? { points: winkel.filter((p) => p.marke).map((p) => ({ at: [p.t, rund(Math.min(1.34, p.h + 0.32), 3)] as [number, number], label: p.marke!, place: "n" as const })) } : {}),
  };
}

/** Kristall und Wellenlänge, bei denen beide Ordnungen gut ablesbar sind (2. Ordnung zwischen 15° und 35°) */
const SPEKTRUM_FAELLE = KRISTALLE.flatMap((kr) => [90, 100, 110, 120, 139, 154].map((lambda) => ({ kr, lambda })))
  .filter(({ kr, lambda }) => lambda / kr.d >= Math.sin(15 * RAD) && lambda / kr.d <= Math.sin(35 * RAD));
const bragg3: Gen = (rng) => {
  const { kr, lambda } = pick(rng, SPEKTRUM_FAELLE);
  const t1 = grad(lambda / (2 * kr.d)), t2 = grad(lambda / kr.d);
  const t1r = rund(t1, 3), t2r = rund(t2, 3);
  const d = rund((2 * lambda) / (2 * Math.sin(t2 * RAD)), 4);
  return aufgabe([...intro(`Ein unbekannter Kristall wird mit Strahlung von ${zg(lambda, "pm", "λ")} untersucht. Das Diagramm zeigt die ersten beiden Maxima dieser Linie.`), spektrumDiagramm([{ t: t1, h: 1 }, { t: t2, h: 0.55 }], Math.ceil(t2) + 3)], [
    step("Lies die Glanzwinkel der beiden Maxima ab.", [satz("1. Ordnung: ", zahlGap(t1r, { unit: "°", decimal: true, tolerance: 0.4, fehler: nFehler(t1r, 0.4, [[t1r + 1, "Jeder Strich der Achse ist ein Grad. Wo genau liegt die Spitze?"], [t1r - 1, "Jeder Strich der Achse ist ein Grad. Wo genau liegt die Spitze?"]]) })), satz("2. Ordnung: ", zahlGap(t2r, { unit: "°", decimal: true, tolerance: 0.4, fehler: nFehler(t2r, 0.4, [[t2r + 1, "Jeder Strich der Achse ist ein Grad. Wo genau liegt die Spitze?"], [t2r - 1, "Jeder Strich der Achse ist ein Grad. Wo genau liegt die Spitze?"]]) }))], "Lies die Stelle der Spitze auf der Winkelachse ab.", `$\\vartheta_1 \\approx ${komma(t1r)}^{\\circ}$, $\\vartheta_2 \\approx ${komma(t2r)}^{\\circ}$`),
    step("Berechne den Netzebenenabstand $d$ aus dem Maximum 2. Ordnung.", [groesse(d, "pm", "$d =$", ["pm", "nm", "µm", "m"], 0.04, [[d / 2, "Welche Ordnung hat dieses Maximum?"], [d * 2, "In der Bragg-Gleichung steht vor dem Netzebenenabstand ein Faktor."], [lambda / sinBogen(t2), "Stelle den Rechner auf Grad."]])], "In der Bragg-Gleichung ist hier $k = 2$. Stelle nach $d$ um.", `$d = \\frac{2\\cdot\\lambda}{2\\cdot\\sin(\\vartheta_2)} \\approx ${komma(d, 3)}\\,\\mathsf{pm}$`),
    step(`Welcher Kristall ist es wahrscheinlich? Netzebenenabstände: ${KRISTALLE.map((k) => `${k.name} ${k.d} pm`).join(", ").replace(/ pm/g, " $\\mathsf{pm}$")}.`, [wahl(rng, kr.name, KRISTALLE.filter((k) => k.name !== kr.name).map((k) => ({ text: k.name, grund: `Vergleiche dein $d$ mit dem Tabellenwert $${k.d}\\,\\mathsf{pm}$. Passt der?` })))], "Vergleiche deinen Wert mit den Abständen in der Aufgabe. Welcher passt am besten?", `$${kr.d}\\,\\mathsf{pm}$ gehört zu ${kr.name}.`),
  ]);
};

// ---------------------------------------------------------------------------
// Herleitung der Bragg-Gleichung

const BRAGG_H = {
  zeilen: [
    { tex: "$\\sin(\\vartheta) = \\frac{a}{d}$, also $a = d \\cdot \\sin(\\vartheta)$", grund: "Im rechtwinkligen Dreieck ist die Strecke a die Gegenkathete und der Abstand der Ebenen die Hypotenuse" },
    { tex: "$\\Delta s = 2 \\cdot a$", grund: "Der untere Strahl läuft vor und nach der Reflexion je die Strecke a mehr" },
    { tex: "$\\Delta s = 2 \\cdot d \\cdot \\sin(\\vartheta)$", grund: "Für a wird der Ausdruck aus dem Dreieck eingesetzt" },
    { tex: "$2 \\cdot d \\cdot \\sin(\\vartheta) = k \\cdot \\lambda$", grund: "Verstärkung tritt auf, wenn der Gangunterschied ein Vielfaches der Wellenlänge ist" },
    { tex: "$\\sin(\\vartheta) = \\frac{k \\cdot \\lambda}{2 \\cdot d}$", grund: "Die Gleichung wird nach dem Sinus aufgelöst, um Glanzwinkel zu berechnen" },
  ],
  gleichrangig: [[0, 1]],
  luecken: [
    { f: "Welcher Winkel ist mit $\\vartheta$ gemeint?", r: "Der Winkel zwischen Strahl und Netzebene", w: [{ text: "Der Winkel zwischen Strahl und Lot", grund: "Sieh dir die Skizze an: Zwischen welchen Linien ist der Bogen eingezeichnet?" }, { text: "Der Winkel zwischen den beiden Strahlen", grund: "Die Strahlen sind parallel. Zwischen welchen Linien ist der Bogen eingezeichnet?" }, { text: "Der Winkel zwischen Ebene und Lot", grund: "Dieser Winkel ist immer ein rechter. Zwischen welchen Linien liegt der Bogen?" }], h: "Schau die Skizze an: Wo ist der Winkel eingezeichnet?", e: "Der Glanzwinkel wird zur Netzebene gemessen." },
    { f: "Welchen zusätzlichen Weg hat der untere Strahl insgesamt?", r: "$2\\cdot d\\cdot\\sin(\\vartheta)$", w: [{ text: "$d\\cdot\\sin(\\vartheta)$", grund: "Nur ein Teil des Weges ist damit erfasst. Wo läuft der Strahl mehr, vor oder nach der Reflexion?" }, { text: "$2\\cdot d\\cdot\\cos(\\vartheta)$", grund: "Welche Kathete gehört zum Winkel an der Ebene? Prüfe das Dreieck." }, { text: "$\\frac{2\\cdot d}{\\sin(\\vartheta)}$", grund: "Wird der zusätzliche Weg bei flachem Einfall größer oder kleiner? Prüfe das Dreieck." }], h: "Wie viele gleiche Teilstrecken hat der untere Strahl zusätzlich?", e: "Zweimal die Strecke $a = d\\cdot\\sin(\\vartheta)$." },
    { f: "Wann verstärken sich die beiden reflektierten Wellen?", r: "Wenn $\\Delta s = k\\cdot\\lambda$ ist", w: [{ text: "Wenn $\\Delta s = \\left(k+\\frac{1}{2}\\right)\\cdot\\lambda$ ist", grund: "Dann trifft ein Wellenberg auf ein Wellental. Was passiert dabei?" }, { text: "Wenn $\\Delta s = 0$ und nur dann", grund: "Auch nach ganzen Wellen treffen Berg und Berg aufeinander." }, { text: "Wenn $\\Delta s = k\\cdot d$ ist", grund: "Ob Berg auf Berg trifft, hängt von der Wellenlänge ab, nicht vom Netzebenenabstand." }], h: "Wann trifft Wellenberg auf Wellenberg?", e: "Bei ganzzahligen Vielfachen der Wellenlänge." },
    { f: "Warum trägt jede Netzebene zum Maximum bei?", r: "Jedes Ebenenpaar hat dasselbe $\\Delta s$.", w: [{ text: "Nur die oberste Ebene wirft Licht zurück.", grund: "Dann gäbe es keine Überlagerung mehrerer Wellen. Was geschieht mit dem Licht, das tiefer eindringt?" }, { text: "Jede Ebene dreht den Strahl um einen anderen Winkel.", grund: "Alle Ebenen sind parallel. Wie unterscheidet sich dann ihre Reflexion?" }, { text: "Die Wellenlänge wird in tiefen Ebenen größer.", grund: "Die Wellenlänge bleibt beim Durchdringen praktisch gleich. Was ist bei jedem Ebenenpaar gleich?" }], h: "Die Ebenen haben alle den gleichen Abstand.", e: "Alle Nachbarpaare liefern denselben Gangunterschied $2\\cdot d\\cdot\\sin(\\vartheta)$." },
    { f: "Jemand misst den Winkel $\\alpha$ zwischen Strahl und Lot. Wie lautet dann der Gangunterschied?", r: "$2\\cdot d\\cdot\\cos(\\alpha)$", w: [{ text: "$2\\cdot d\\cdot\\sin(\\alpha)$", grund: "Die Formel mit dem Sinus gilt für den Winkel zur Ebene. Wie hängen die beiden Winkel zusammen?" }, { text: "$d\\cdot\\cos(\\alpha)$", grund: "Wie oft läuft der untere Strahl die Zusatzstrecke?" }, { text: "$\\frac{2\\cdot d}{\\cos(\\alpha)}$", grund: "Prüfe den Fall, dass der Strahl fast an der Ebene entlang läuft. Wird der Weg dann sehr groß?" }], h: "Welcher Winkel ergänzt den Winkel zum Lot zu 90°?", e: "Weil $\\vartheta = 90^{\\circ} - \\alpha$ gilt, wird aus dem Sinus der Kosinus." },
  ] as { f: string; r: string; w: Falsch[]; h: string; e: string }[],
};
/** Fehlerzeilen: an Platz `zeile` steht eine falsche Fassung */
const BRAGG_FEHLER: { zeile: number; tex: string }[] = [
  { zeile: 0, tex: "$\\sin(\\vartheta) = \\frac{d}{a}$, also $a = \\frac{d}{\\sin(\\vartheta)}$" },
  { zeile: 0, tex: "$\\cos(\\vartheta) = \\frac{a}{d}$, also $a = d \\cdot \\cos(\\vartheta)$" },
  { zeile: 1, tex: "$\\Delta s = a$" },
  { zeile: 1, tex: "$\\Delta s = 4 \\cdot a$" },
  { zeile: 2, tex: "$\\Delta s = d \\cdot \\sin(\\vartheta)$" },
  { zeile: 2, tex: "$\\Delta s = 2 \\cdot d \\cdot \\cos(\\vartheta)$" },
  { zeile: 3, tex: "$2 \\cdot d \\cdot \\sin(\\vartheta) = \\left(k + \\frac{1}{2}\\right) \\cdot \\lambda$" },
  { zeile: 3, tex: "$2 \\cdot d \\cdot \\sin(\\vartheta) = \\frac{\\lambda}{k}$" },
  { zeile: 4, tex: "$\\sin(\\vartheta) = \\frac{2 \\cdot d}{k \\cdot \\lambda}$" },
  { zeile: 4, tex: "$\\sin(\\vartheta) = \\frac{k \\cdot \\lambda}{d}$" },
];
const BRAGG_TEXTE = [
  "Röntgenstrahlung trifft auf die Netzebenen eines Kristalls.", "Ein Kristall reflektiert Röntgenstrahlung nur bei bestimmten Winkeln.",
  "Zwei Teilwellen werden an benachbarten Netzebenen reflektiert.", "Du untersuchst die Reflexion an parallelen Netzebenen im Abstand $d$.",
  "Am Kochsalzkristall erscheinen helle Reflexe nur unter bestimmten Winkeln.", "Ein Strahl trifft schräg auf die Ebenen eines Kristallgitters.",
  "Die Skizze zeigt zwei Strahlen an zwei Netzebenen.", "Mit einem Drehkristall lässt sich die Wellenlänge von Röntgenstrahlung bestimmen.",
];
const braggH = (stufe: 1 | 2 | 3): Gen => (rng) => {
  const h = { ...BRAGG_H, aufgabe: `${pick(rng, BRAGG_TEXTE)} In der Skizze heißt ein eingezeichnetes Stück $a$.`, luecken: stufe === 3 ? pickN(rng, BRAGG_H.luecken, 3) : BRAGG_H.luecken };
  if (stufe !== 3) {
    // nicht jedes Mal dieselben fünf Zeilen: ein zusammenhängendes Stück aus drei oder vier Zeilen
    const [von, bis] = pick(rng, [[0, 3], [1, 4], [2, 5], [0, 4], [1, 5]] as const);
    h.zeilen = BRAGG_H.zeilen.slice(von, bis);
    h.gleichrangig = von === 0 ? [[0, 1]] : [];
  }
  let roh = herleitungStufen(rng, h, stufe);
  // gleichrangige Zeilen dürfen tauschen: auch so dürfen die Karten nicht schon richtig liegen
  for (let i = 0; i < 20 && roh.steps.some((s) => s.content.some((c) => c.t === "sort" && sortMatches(c, c.items.map((_, k) => k)))); i++) roh = herleitungStufen(rng, h, stufe);
  const steps = [...roh.steps];
  if (stufe === 1) {
    const d = pick(rng, [201, 250, 282, 315, 330, 403]);
    const theta = pick(rng, [8, 10, 12, 15, 18, 20, 24, 30]);
    const ds = rund(2 * d * Math.sin(theta * RAD), 4);
    steps.push(step(`Nun mit Zahlen: Die Ebenen haben den Abstand ${zg(d, "pm", "d")}, der Winkel ist ${zg(theta, "°", "ϑ")}. Wie groß ist der Gangunterschied?`, [groesse(ds, "pm", "$\\Delta s =$", ["pm", "nm", "µm", "m"], 0.02, [[ds / 2, "Wie viele Male läuft der untere Strahl die Zusatzstrecke?"], [2 * d * Math.cos(theta * RAD), "Welche Kathete liegt dem Winkel gegenüber?"], [2 * d * sinBogen(theta), "Stelle den Rechner auf Grad."]])], "Der untere Strahl läuft zweimal die Strecke $a$ mehr. Drücke $a$ durch $d$ und den Winkel aus und setze die Werte ein.", `$\\Delta s = 2\\cdot ${d}\\,\\mathsf{pm}\\cdot\\sin(${theta}^{\\circ}) \\approx ${komma(ds)}\\,\\mathsf{pm}$`));
  }
  if (stufe === 2) {
    const f = pick(rng, BRAGG_FEHLER);
    const zeilen = BRAGG_H.zeilen.map((z, i) => (i === f.zeile ? f.tex : z.tex));
    steps.unshift(step("Eine Zeile dieser Herleitung ist falsch. Welche?", [{ t: "choice", options: zeilen, answer: [f.zeile], mistakes: zeilen.flatMap((_, option) => (option === f.zeile ? [] : [{ option, message: "Prüfe diese Zeile an der Skizze und an der Zeile davor. Gilt sie nicht doch?" }])) }], "Prüfe jede Zeile an der Skizze: Dreieck, Anzahl der Zusatzstrecken, Bedingung für Verstärkung.", `Richtig wäre: ${BRAGG_H.zeilen[f.zeile]!.tex}`));
  }
  return { ...roh, steps, intro: [...roh.intro, braggSkizze()] };
};

// ---------------------------------------------------------------------------
// Aufnahme eines Röntgenspektrums

const RT_TEILE = ["Röntgenröhre", "Blende", "Kristall", "Zählrohr"] as const;
const RT_ORT: [number, number][] = [[0.9, 3.5], [3.3, 2.9], [5.2, 1.0], [8.4, 4.6]];
function roentgenSkizze(nummern: number[]): Content {
  const items: SketchItem[] = [
    { k: "rect", at: [0.2, 1.7], w: 1.5, h: 1.0, fill: "muted" },
    { k: "line", from: [1.7, 2.2], to: [5.2, 2.2], color: "g2", arrow: true },
    { k: "line", from: [3.3, 2.45], to: [3.3, 3.2], thick: true },
    { k: "line", from: [3.3, 1.95], to: [3.3, 1.2], thick: true },
    { k: "line", from: [4.4, 1.93], to: [6.0, 2.47], thick: true },
    { k: "line", from: [5.2, 2.2], to: [7.5, 4.0], color: "g2", arrow: true },
    { k: "rect", at: [7.6, 3.8], w: 1.0, h: 0.5, fill: "muted" },
    { k: "arc", center: [5.2, 2.2], r: 2.7, from: 10, to: 60, dashed: true },
    ...RT_ORT.map((at, i): SketchItem => ({ k: "text", at, text: String(nummern[i]), bold: true })),
  ];
  return { t: "sketch", width: 9.4, height: 5.4, items, alt: "Aufbau zum Aufnehmen eines Röntgenspektrums mit vier nummerierten Teilen." };
}
const rtAufbau: Gen = (rng) => {
  const nummern = shuffled(rng, [1, 2, 3, 4]);
  const teile = [...RT_TEILE];
  const zeilen = [1, 2, 3, 4].map((n) => satz(`Teil ${n}: `, { gap: "select", options: teile, answer: nummern.indexOf(n) }));
  const th = pick(rng, [8, 10, 12, 15, 18, 20]);
  return aufgabe([...intro("Mit diesem Aufbau nimmt man ein Röntgenspektrum auf. Die Strahlung fällt auf einen Kristall, der gedreht werden kann."), roentgenSkizze(nummern)], [
    step("Benenne die vier Teile.", zeilen, "Verfolge den Strahl von der Quelle bis zum Nachweis.", "Die Röhre erzeugt die Strahlung, die Blende macht ein schmales Bündel, der Kristall reflektiert, das Zählrohr zählt."),
    step(`Der Kristall wird so gedreht, dass der Strahl unter ${th}° auf die Netzebenen trifft. Um wie viel Grad gegen die ursprüngliche Richtung muss das Zählrohr stehen?`, [satz("Winkel: ", zahlGap(2 * th, { unit: "°", fehler: [{ wert: th, frage: "Der Strahl wird beim Reflektieren um mehr als diesen Winkel abgelenkt. Vergleiche Einfall und Ausfall." }] }))], "Einfallswinkel und Ausfallswinkel zur Netzebene sind gleich. Wie groß ist die gesamte Ablenkung?", `$2\\cdot\\vartheta = ${2 * th}^{\\circ}$`),
  ]);
};

const ANODEN = [{ name: "Kupfer", ka: 154, kb: 139 }, { name: "Molybdän", ka: 71, kb: 63 }, { name: "Silber", ka: 56, kb: 50 }, { name: "Cobalt", ka: 179, kb: 162 }, { name: "Eisen", ka: 194, kb: 176 }, { name: "Chrom", ka: 229, kb: 208 }, { name: "Nickel", ka: 166, kb: 150 }] as const;
const RT_KOMBIS = ANODEN.flatMap((a) => KRISTALLE.map((kr) => ({ a, kr }))).filter(({ a, kr }) => grad(a.ka / kr.d) < 40 && grad(a.ka / (2 * kr.d)) - grad(a.kb / (2 * kr.d)) > 0.9);

const rtLambda: Gen = (rng) => {
  const { a, kr } = pick(rng, RT_KOMBIS);
  const k = pick(rng, [1, 2]);
  const tk = grad((k * a.kb) / (2 * kr.d)), ta = grad((k * a.ka) / (2 * kr.d));
  const wert = (t: number) => rund((2 * kr.d * Math.sin(t * RAD)) / k, 3);
  const feld = (t: number, label: string) => groesse(wert(t), "pm", label, ["pm", "nm", "µm", "m"], 0.05, [[wert(t) * k, "Welche Ordnung haben diese Linien?"], [wert(t) / 2, "Vor dem Netzebenenabstand steht in der Bragg-Gleichung ein Faktor."], [(2 * kr.d * sinBogen(t)) / k, "Stelle den Rechner auf Grad."]]);
  return aufgabe([...intro(`Ein Spektrum wurde mit ${kr.name} (${zg(kr.d, "pm", "d")}) aufgenommen. Die beiden scharfen Linien gehören zur ${k === 1 ? "ersten" : "zweiten"} Ordnung.`), spektrumDiagramm([{ t: tk, h: 0.65 }, { t: ta, h: 1 }], Math.ceil(ta) + 3)], [
    step("Lies die Glanzwinkel der beiden Linien ab.", [satz("linke Linie: ", zahlGap(rund(tk, 3), { unit: "°", decimal: true, tolerance: 0.35 })), satz("rechte Linie: ", zahlGap(rund(ta, 3), { unit: "°", decimal: true, tolerance: 0.35 }))], "Lies die Stellen der beiden Spitzen auf der Winkelachse ab.", `$${komma(rund(tk, 3))}^{\\circ}$ und $${komma(rund(ta, 3))}^{\\circ}$`),
    step("Berechne die Wellenlängen beider Linien.", [feld(tk, "linke Linie: $\\lambda =$"), feld(ta, "rechte Linie: $\\lambda =$")], `Welche Ordnung $k$ gehört zu diesen Linien? Löse die Bragg-Gleichung nach $\\lambda$ auf.`, `$\\lambda = \\frac{2\\cdot d\\cdot\\sin(\\vartheta)}{${k}}$ ergibt $${komma(wert(tk))}\\,\\mathsf{pm}$ und $${komma(wert(ta))}\\,\\mathsf{pm}$.`),
  ]);
};

const rtOrdnungen: Gen = (rng) => {
  const { a, kr } = pick(rng, RT_KOMBIS);
  const art = pick(rng, ["beide", "beide", "drei"] as const);
  const lange = pick(rng, [true, false]);
  const lam = lange ? a.ka : a.kb;
  // nur eine Linie in drei Ordnungen, wenn die dritte noch gut ins Diagramm passt
  const dreiOk = (3 * lam) / (2 * kr.d) < Math.sin(40 * RAD);
  const eine = art === "drei" && dreiOk;
  const roh = eine
    ? [1, 2, 3].map((k) => ({ t: grad((k * lam) / (2 * kr.d)), h: [1, 0.55, 0.3][k - 1]!, k, name: `${k}. Ordnung`, lambda: lam }))
    : [
      { t: grad(a.kb / (2 * kr.d)), h: 0.65, k: 1, name: "kurzwellige Linie, 1. Ordnung", lambda: a.kb },
      { t: grad(a.ka / (2 * kr.d)), h: 1, k: 1, name: "langwellige Linie, 1. Ordnung", lambda: a.ka },
      { t: grad(a.kb / kr.d), h: 0.3, k: 2, name: "kurzwellige Linie, 2. Ordnung", lambda: a.kb },
      { t: grad(a.ka / kr.d), h: 0.45, k: 2, name: "langwellige Linie, 2. Ordnung", lambda: a.ka },
    ];
  // die Buchstaben liegen nicht in der Reihenfolge der Winkel
  const marken = shuffled(rng, "ABCD".slice(0, roh.length).split(""));
  const peaks = roh.map((p, i) => ({ ...p, marke: marken[i]! })).sort((x, y) => x.marke.localeCompare(y.marke));
  const frage = pick(rng, peaks);
  const wert = rund((2 * kr.d * Math.sin(frage.t * RAD)) / frage.k, 3);
  const grund = eine ? "Höhere Ordnung bedeutet größeren Winkel." : "Höhere Ordnung bedeutet größeren Winkel. Innerhalb einer Ordnung liegt die kürzere Wellenlänge beim kleineren Winkel.";
  const einleitung = eine
    ? `Die Anode aus ${a.name} sendet unter anderem eine scharfe Linie aus. Mit ${kr.name} als Kristall erscheint sie in mehreren Ordnungen.`
    : `Die Anode aus ${a.name} sendet zwei scharfe Linien aus. Mit ${kr.name} als Kristall erscheinen sie in zwei Ordnungen.`;
  return aufgabe([...intro(einleitung), spektrumDiagramm(peaks, Math.ceil(Math.max(...peaks.map((p) => p.t))) + 3)], [
    step(eine ? "Ordne jedem Maximum seine Ordnung zu." : "Ordne jedem Maximum Linie und Ordnung zu.", [zuordnen(rng, peaks.map((p) => ({ links: `Maximum ${p.marke}`, rechts: p.name, grund })))], eine ? "Wo liegt das erste, wo das letzte Maximum derselben Linie?" : "Zweite Ordnung liegt bei deutlich größerem Winkel. Bei gleicher Ordnung entscheidet die Wellenlänge.", peaks.map((p) => `Maximum ${p.marke}: ${p.name}`).join("\n")),
    step(`Wie groß ist die Wellenlänge der Linie bei Maximum ${frage.marke}?`, [groesse(wert, "pm", "$\\lambda =$", ["pm", "nm", "µm", "m"], 0.05, [[wert * frage.k, "Welche Ordnung hat dieses Maximum?"], [wert / 2, "Vor dem Netzebenenabstand steht in der Bragg-Gleichung ein Faktor."]])], `Lies den Winkel ab. Der Netzebenenabstand ist $${kr.d}\\,\\mathsf{pm}$. Welche Ordnung hat dieses Maximum?`, `$\\lambda = \\frac{2\\cdot ${kr.d}\\,\\mathsf{pm}\\cdot\\sin(${komma(rund(frage.t, 3))}^{\\circ})}{${frage.k}} \\approx ${komma(wert)}\\,\\mathsf{pm}$`),
  ]);
};

// ---------------------------------------------------------------------------
// Wellenlänge mit Bragg-Reflexion

const rl1: Gen = (rng) => {
  const kr = pick(rng, KRISTALLE);
  const k = pick(rng, [1, 2]);
  const lambda = pick(rng, [63, 71, 139, 154, 162]);
  const theta = rund(grad((k * lambda) / (2 * kr.d)), 3);
  const wert = rund((2 * kr.d * Math.sin(theta * RAD)) / k, 3);
  return aufgabe(intro(`Am Kristall ${kr.name} mit ${zg(kr.d, "pm", "d")} erscheint ein Maximum ${k}. Ordnung beim Glanzwinkel ${zg(theta, "°", "ϑ")}.`), [
    step("Berechne die Wellenlänge der Röntgenstrahlung.", [groesse(wert, "pm", "$\\lambda =$", ["pm", "nm", "µm", "m"], 0.02, [[wert * k, "In der Bragg-Gleichung steht die Ordnung. Hast du sie beachtet?"], [wert / 2, "Vor dem Netzebenenabstand steht in der Bragg-Gleichung ein Faktor."], [(2 * kr.d * sinBogen(theta)) / k, "Stelle den Rechner auf Grad."]])], "Löse die Bragg-Gleichung nach $\\lambda$ auf. Achte auf die Ordnung und auf Grad im Rechner.", `$\\lambda = \\frac{2\\cdot ${kr.d}\\,\\mathsf{pm}\\cdot\\sin(${komma(theta)}^{\\circ})}{${k}} \\approx ${komma(wert)}\\,\\mathsf{pm}$`),
  ]);
};

/** Kristall und Wellenlänge, bei denen drei Ordnungen vorkommen */
const DREI_ORDNUNGEN = KRISTALLE.flatMap((kr) => [50, 56, 63, 71, 139, 154].map((lambda) => ({ kr, lambda }))).filter(({ kr, lambda }) => (3 * lambda) / (2 * kr.d) < 0.9);
const rl2: Gen = (rng) => {
  const { kr, lambda } = pick(rng, DREI_ORDNUNGEN);
  const ks = [1, 2, 3];
  const th = ks.map((k) => rund(grad((k * lambda) / (2 * kr.d)) + pick(rng, [-0.1, 0, 0.1]), 3));
  const lams = ks.map((k, i) => rund((2 * kr.d * Math.sin(th[i]! * RAD)) / k, 4));
  const mittel = rund(lams.reduce((s, v) => s + v, 0) / 3, 4);
  const tab: Content = tabelle(["Ordnung k", "Glanzwinkel ϑ in °", "Wellenlänge λ in pm"], ks.map((k, i) => [[String(k)], [zahlText(th[i]!)], [zahlGap(lams[i]!, { decimal: true, relTolerance: 0.015, fehler: nFehler(lams[i]!, 0.015 * lams[i]!, [[lams[i]! * k, "Welche Ordnung steht in dieser Zeile?"], [lams[i]! / 2, "Vor dem Netzebenenabstand steht in der Bragg-Gleichung ein Faktor."]]) })]]), true);
  return aufgabe(intro(`Du hast am Kristall ${kr.name} mit ${zg(kr.d, "pm", "d")} die Glanzwinkel dreier Ordnungen derselben Linie gemessen.`), [
    step("Berechne aus jeder Zeile die Wellenlänge.", [tab], "Jede Zeile hat ihre eigene Ordnung $k$. Setze sie in die umgestellte Bragg-Gleichung ein.", `$\\lambda = \\frac{2\\cdot d\\cdot\\sin(\\vartheta)}{k}$: ${lams.map((v) => zahlText(v)).join(", ")} pm`),
    step("Bilde den Mittelwert der drei Wellenlängen.", [groesse(mittel, "pm", "$\\bar{\\lambda} =$", ["pm", "nm", "µm", "m"], 0.01, [[3 * mittel, "Du hast die Werte addiert. Was fehlt zum Mittelwert?"]])], "Addiere die drei Werte und teile durch ihre Anzahl.", `$\\bar{\\lambda} \\approx ${komma(mittel)}\\,\\mathsf{pm}$`),
  ]);
};

/** Änderungen am Versuch und ihre Wirkung auf die relative Unsicherheit der Wellenlänge */
const AENDERUNGEN = [
  { f: "Du misst stattdessen die 2. Ordnung, die Winkelgenauigkeit bleibt.", w: "kleiner" },
  { f: "Du nimmst einen Kristall mit kleinerem Netzebenenabstand, die Winkelgenauigkeit bleibt.", w: "kleiner" },
  { f: "Du nimmst einen Kristall mit größerem Netzebenenabstand, die Winkelgenauigkeit bleibt.", w: "größer" },
  { f: "Du misst den Winkel doppelt so genau.", w: "kleiner" },
  { f: "Der Winkel lässt sich nur noch halb so genau ablesen.", w: "größer" },
  { f: "Das Zählrohr zählt doppelt so viele Ereignisse, der Winkel bleibt gleich genau.", w: "gleich" },
] as const;
const rl3: Gen = (rng) => {
  const kr = pick(rng, KRISTALLE);
  const lambda = pick(rng, [71, 139, 154, 178]);
  const u = pick(rng, [0.1, 0.2, 0.3]);
  const th = rund(grad(lambda / (2 * kr.d)), 3);
  const wert = rund(2 * kr.d * Math.sin(th * RAD), 4);
  const oben = rund(2 * kr.d * Math.sin((th + u) * RAD), 4);
  const du = rund(oben - wert, 3);
  const aend = pick(rng, AENDERUNGEN);
  const texte = { kleiner: "Sie wird kleiner.", gleich: "Sie bleibt gleich.", größer: "Sie wird größer." } as const;
  const grund = "Überlege, wie groß der Glanzwinkel danach ist und wie genau er gemessen wird. Wie verhält sich beides zueinander?";
  return aufgabe(intro(`Am Kristall ${kr.name} mit ${zg(kr.d, "pm", "d")} misst du in erster Ordnung ${zg(th, "°", "ϑ")}. Der Winkel ist auf ${zg(u, "°")} genau.`), [
    step("Berechne die Wellenlänge mit dem gemessenen Winkel.", [groesse(wert, "pm", "$\\lambda =$", ["pm", "nm", "µm", "m"], 0.01, [[wert / 2, "Vor dem Netzebenenabstand steht in der Bragg-Gleichung ein Faktor."], [2 * kr.d * sinBogen(th), "Stelle den Rechner auf Grad."]])], "Löse die Bragg-Gleichung nach $\\lambda$ auf und setze $k = 1$ ein.", `$\\lambda \\approx ${komma(wert)}\\,\\mathsf{pm}$`),
    step("Wie groß wird die Wellenlänge mit dem größten noch möglichen Winkel? Und um wie viel weicht sie ab?", [
      groesse(oben, "pm", "$\\lambda_{\\mathrm{max}} =$", ["pm", "nm", "µm", "m"], 0.003, [[2 * kr.d * Math.sin((th - u) * RAD), "Gefragt ist der größte mögliche Winkel. Wird die Unsicherheit addiert oder abgezogen?"]]),
      satz("$\\Delta\\lambda =$ ", zahlGap(du, { unit: "pm", decimal: true, relTolerance: 0.08 })),
    ], "Addiere die Unsicherheit zum Winkel und rechne neu. Bilde dann die Differenz.", `$\\lambda_{\\mathrm{max}} \\approx ${komma(oben)}\\,\\mathsf{pm}$, $\\Delta\\lambda \\approx ${komma(du)}\\,\\mathsf{pm}$`),
    step(`${aend.f} Was geschieht mit der relativen Unsicherheit der Wellenlänge?`, [wahl(rng, texte[aend.w], (Object.keys(texte) as (keyof typeof texte)[]).filter((k) => k !== aend.w).map((k) => ({ text: texte[k], grund })))], "Vergleiche den Winkelfehler mit der Größe des Winkels vorher und nachher.", aend.w === "gleich" ? "Die Zählrate ändert weder den Winkel noch seine Genauigkeit." : "Ein Winkelfehler fällt umso weniger ins Gewicht, je größer der Winkel und je kleiner der Fehler ist."),
  ]);
};

const WTR: BlockDef["tools"] = { 1: "wtr", 2: "wtr", 3: "wtr" };

export const lichtBBlocks: BlockDef[] = [
  block("lichtw-michelson", michelson1, michelson2, michelson3),
  block("lichtw-michelson-technik", technik1, technik2, technik3),
  block("lichtw-michelson-lambda", lambdaBestimmen1, lambdaBestimmen2, lambdaBestimmen3, WTR),
  block("lichtw-einzelspalt", einzel1, einzel2, einzel3, WTR),
  block("lichtw-doppel-einzel", doppel1, doppel2, doppel3, WTR),
  block("lichtw-polarisation", pol1, pol2, pol3, WTR),
  block("lichtw-polarisation-zeiger", polZ1, polZ2, polZ3, WTR),
  block("lichtw-bragg", bragg1, bragg2, bragg3, WTR),
  block("lichtw-bragg-herleitung", braggH(1), braggH(2), braggH(3)),
  block("lichtw-roentgen-spektrum", rtAufbau, rtLambda, rtOrdnungen, WTR),
  block("lichtw-roentgen-lambda", rl1, rl2, rl3, WTR),
];
