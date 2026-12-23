// Generatoren Jahrgang 12, Wellen, Paket B: stehende Wellen und Ultraschall, Reflexion, Brechung, Beugung, Huygens,
// elektromagnetisches Spektrum und Polarisation. Nur vorhandene Formate: Koordinatensystem (Punkte setzen, Zirkel), Skizze,
// Zeiger, Simulation, Zuordnung, Ordnen, Größen mit Einheit.
import type { BlockDef, Content, SketchItem } from "../types";
import { intro, ordnen, selectGap, step, tabelle, zuordnen } from "../physik/formatkit";
import { K, lambdaUS } from "../../sim/stehendewellen/physik";
import { zeigerVektor } from "../physik/zeigercheck";
import { block, frageSchritt, pick, pickN, rund, sg, shuffled, type Gen } from "./jg12-kit";

/** Zahl als Text mit Dezimalkomma */
const de = (n: number) => String(rund(n, 4)).replace(".", ",");
type Pt = [number, number];
const pt = (x: number, y: number): Pt => [Number(x.toFixed(3)), Number(y.toFixed(3))];

const groesse = (answer: number, unit: string, label: string, units: string[], fehler: { value: number; message: string }[] = [], relTolerance = 0.02, absTolerance?: number): Content => ({
  t: "groesse",
  draw: {
    gap: "groesse", answer: rund(answer, 4), unit, unitMode: "any", label, units,
    ...(absTolerance !== undefined ? { absTolerance } : { relTolerance }),
    ...(fehler.length ? { fehler: fehler.filter((f) => Math.abs(f.value - answer) > Math.abs(answer) * 0.06).map((f) => ({ ...f, value: rund(f.value, 4) })) } : {}),
  },
});

/** Punkt, den das Kind setzt */
const punkt = (label: string, answer: Pt, extra: { accept?: Pt[]; mistakes?: { at: Pt; message: string }[]; tolerance?: number; onLine?: [Pt, Pt]; rayFrom?: [Pt, Pt] } = {}) =>
  ({ gap: "gridpoint" as const, label, answer, ...extra });

// ===========================================================================
// 5.4 Stehende Wellen

// ---- welle-stehend, Stufe 1: Knoten und Bäuche setzen
/** Seil zwischen zwei festen Enden: zwei Momentbilder im Abstand einer halben Periode */
function seilBild(o: { d: number; n: number; amp: number; place: ReturnType<typeof punkt>[] }): Content {
  const L = o.d * o.n;
  const fn = `${o.amp}*sin(pi*x/${o.d})`;
  return {
    t: "coord", xMin: 0, xMax: L, yMin: -(o.amp + 1), yMax: o.amp + 1, xStep: 1, yStep: 1, xLabelEvery: 2, yLabelEvery: 1,
    xLabel: "x in dm", yLabel: "s in cm", place: o.place,
    graphs: [{ fn, domain: [0, L] }, { fn: `-(${fn})`, domain: [0, L], dashed: true }],
  };
}

/** Meldung für jede Stelle der Ruhelage, die nicht gesucht ist */
const uebrige = (L: number, richtig: number[], besonders: { x: number[]; message: string }[], sonst: string) =>
  Array.from({ length: L + 1 }, (_, x) => x).filter((x) => !richtig.includes(x))
    .map((x) => ({ at: [x, 0] as Pt, message: besonders.find((b) => b.x.includes(x))?.message ?? sonst }));

const stehend1: Gen = (rng) => {
  const fall = pick(rng, [{ d: 2, n: 4 }, { d: 2, n: 5 }, { d: 2, n: 6 }, { d: 4, n: 3 }]);
  const amp = 2;
  const vonRechts = rng() < 0.5;
  const L = fall.d * fall.n;
  const ort = (x: number) => (vonRechts ? L - x : x);
  const rand = vonRechts ? "rechten" : "linken";
  const k = [ort(fall.d), ort(2 * fall.d)];
  const b = [ort(fall.d / 2), ort(1.5 * fall.d)];
  /** zwei gleichrangige Punkte: Reihenfolge egal, aber nicht zweimal dieselbe Stelle */
  const paar = (name: string, xs: number[], mistakes: { at: Pt; message: string }[]) => xs.map((x, i) => ({
    ...punkt(`${name}${"₁₂"[i]}`, [x, 0], {
      accept: [[xs[1 - i]!, 0]],
      mistakes: [...mistakes, ...xs.flatMap((u) => [1, 2, -1, -2].map((y) => ({ at: [u, y] as Pt, message: "Die Stelle passt. Setze den Punkt aber auf die Ruhelage, also auf die x-Achse." })))],
    }),
    ...(i ? { distinctFrom: [0] } : {}),
  }));
  const knoten = step(`Setze die zwei Knoten, die dem ${rand} Ende am nächsten liegen, auf die Ruhelage. Das Ende selbst zählt nicht mit.`,
    [seilBild({ ...fall, amp, place: paar("K", k, uebrige(L, k, [
      { x: b, message: "Hier schwingt das Seil am stärksten. Wie bewegt sich ein Knoten?" },
      { x: [0, L], message: "Das Ende selbst zählt hier nicht mit." },
    ], "Prüfe zwei Dinge: Bleibt das Seil hier in Ruhe? Liegt kein anderer Knoten näher am genannten Ende?")) })],
    "Welche Stellen des Seils liegen in beiden Momentbildern auf der Ruhelage?",
    `Ein Knoten bleibt immer in Ruhe. Beide Momentbilder schneiden sich dort auf der Ruhelage, hier bei x = ${de(k[0]!)} dm und x = ${de(k[1]!)} dm.`);
  const baeuche = step(`Setze nun die zwei Schwingungsbäuche, die dem ${rand} Ende am nächsten liegen, auf die Ruhelage.`,
    [seilBild({ ...fall, amp, place: paar("B", b, uebrige(L, b, [
      { x: k, message: "Diese Stelle bleibt in Ruhe. Wie groß ist die Schwingung an einem Bauch?" },
    ], "Ein Bauch liegt genau in der Mitte zwischen zwei Knoten. Nimm die zwei, die dem genannten Ende am nächsten sind.")) })],
    "Wo liegen die beiden Momentbilder am weitesten auseinander? Gesucht ist die Stelle auf der x-Achse.",
    `An einem Bauch ist die Auslenkung am größten. Die Bäuche liegen in der Mitte zwischen zwei Knoten, hier bei x = ${de(b[0]!)} dm und x = ${de(b[1]!)} dm.`);
  return {
    context: "Knoten und Bäuche",
    intro: intro(pick(rng, [
      "Ein Seil ist an beiden Enden fest und schwingt als stehende Welle.",
      "Auf einer gespannten Gummischnur hat sich eine stehende Welle gebildet.",
      "Ein Motor regt ein fest eingespanntes Seil zu einer stehenden Welle an.",
    ]) + " Das Bild zeigt zwei Momentbilder im Abstand einer halben Periode."),
    steps: [knoten, baeuche],
  };
};

// ---- welle-stehend, Stufe 2: Knotenabstand = λ/2
function huelle(o: { dx: number; n: number; d: number }): Content {
  const L = o.d * o.n * o.dx;
  const D = o.d * o.dx;
  const fn = `2*sin(pi*x/${D})`;
  return {
    t: "coord", xMin: 0, xMax: rund(L, 6), yMin: 0, yMax: 6, xStep: o.dx, yStep: 1, xLabelEvery: rund(o.dx * 2, 6), xLabel: "x in cm", yLabel: "", yNumbers: false,
    hlines: [{ y: 3 }],
    graphs: [{ fn: `3+${fn}`, domain: [0, rund(L, 6)] }, { fn: `3-(${fn})`, domain: [0, rund(L, 6)], dashed: true }],
  };
}

const stehend2: Gen = (rng) => {
  const art = pick(rng, ["seil", "saite", "mikrowelle"] as const);
  const d = art === "saite" ? pick(rng, [3, 4, 6]) : pick(rng, [2, 3, 4]);
  const n = art === "saite" ? 12 / d : pick(rng, d === 4 ? [2, 3] : [3, 4]);
  const dx = art === "seil" ? pick(rng, [10, 20, 25]) : art === "saite" ? 5 : pick(rng, [0.5, 1]);
  const abstand = rund(d * dx, 6); // cm
  const lam = rund(2 * abstand, 6); // cm
  const lamM = lam / 100;
  const frequenzen = art === "seil" ? [4, 5, 8, 10, 12, 15, 16, 20].filter((f) => lamM * f >= 6 && lamM * f <= 30) : [220, 330, 440, 660].filter((f) => lamM * f >= 90 && lamM * f <= 500);
  const f = art === "mikrowelle" ? 0 : pick(rng, frequenzen.length ? frequenzen : [art === "seil" ? 10 : 440]);
  const c = rund(lamM * f, 4);
  const dSchritt = step("Wie groß ist der Abstand zweier benachbarter Knoten?",
    [groesse(abstand, "cm", "$d =$", ["cm", "mm", "m", "Hz"], [{ value: lam, message: "Du hast die Strecke über zwei Bäuche genommen. Wie viele Bäuche liegen zwischen zwei benachbarten Knoten?" }, { value: dx, message: "Das ist die Breite eines Kästchens. Lies ab, an welchen Orten die Welle die gestrichelte Ruhelage schneidet." }])],
    "Suche zwei Stellen nebeneinander, an denen sich beide Kurven auf der gestrichelten Ruhelage treffen. Lies die Orte unten an der Achse ab.",
    `Die Knoten liegen bei x = 0 cm, ${de(abstand)} cm, ${de(2 * abstand)} cm und so weiter. Ihr Abstand ist ${de(abstand)} cm.`);
  const lSchritt = step("Wie groß ist die Wellenlänge?",
    [groesse(lam, "cm", "$\\lambda =$", ["cm", "mm", "m", "Hz"], [{ value: abstand, message: "Das ist der Knotenabstand. Wie viele Knotenabstände passen in eine ganze Wellenlänge?" }, { value: abstand / 2, message: "Die Wellenlänge ist länger als der Knotenabstand. Wie viele Bäuche gehören zu einer ganzen Schwingung im Raum?" }, { value: 4 * abstand, message: "Eine Wellenlänge besteht aus einem Berg und einem Tal. Wie viele Bäuche sind das?" }])],
    "Eine ganze Wellenlänge enthält einen Berg und ein Tal. Wie viele Knotenabstände sind das?",
    `Zwei benachbarte Knoten liegen eine halbe Wellenlänge auseinander: $\\lambda = 2 \\cdot d$, also ${sg(lam, "cm", "λ")}.`);
  const dritter = art === "mikrowelle"
    ? step(`Die Mikrowellen laufen mit ${sg(3e8, "m/s", "c")}. Welche Frequenz hat der Sender?`,
      [groesse(3e8 / lamM / 1e9, "GHz", "$f =$", ["GHz", "MHz", "Hz", "m"], [{ value: 3e8 / (abstand / 100) / 1e9, message: "Hast du die Wellenlänge oder nur den Knotenabstand eingesetzt?" }])],
      "Wie hängen Ausbreitungsgeschwindigkeit, Frequenz und Wellenlänge zusammen? Rechne die Wellenlänge zuerst in Meter um.",
      `$f = \\frac{c}{\\lambda}$ ergibt ${sg(3e8 / lamM / 1e9, "GHz", "f")}.`)
    : step(`Der Erreger schwingt mit ${sg(f, "Hz", "f")}. Wie groß ist die Ausbreitungsgeschwindigkeit der Welle?`,
      [groesse(c, "m/s", "$c =$", ["m/s", "cm/s", "Hz", "m"], [{ value: (abstand / 100) * f, message: "Hast du die Wellenlänge oder nur den Knotenabstand eingesetzt?" }])],
      "Wie weit läuft die Welle während einer Periode? Rechne die Wellenlänge zuerst in Meter um.",
      `$c = \\lambda \\cdot f$ ergibt ${sg(c, "m/s", "c")}.`);
  const wo = art === "seil" ? "Ein gespanntes Seil" : art === "saite" ? "Eine gespannte Saite" : "Vor einer Metallplatte";
  return {
    context: art,
    intro: intro(art === "mikrowelle"
      ? "Vor einer Metallplatte bildet sich eine stehende Welle aus Mikrowellen. Das Bild zeigt die Einhüllende der Schwingung."
      : `${wo} schwingt als stehende Welle. Das Bild zeigt zwei Momentbilder im Abstand einer halben Periode.`),
    steps: [{ ...dSchritt, content: [huelle({ dx, n, d }), ...dSchritt.content] }, lSchritt, dritter],
  };
};

// ---- welle-stehend, Stufe 3: feste und lose Enden
const stehend3: Gen = (rng) => {
  const fest = rng() < 0.5;
  const h = pick(rng, [2, 3]);
  const p = pick(rng, [1, 2] as const); // Abstand der Spitze von der Vorderkante
  const V = pick(rng, [1, 2, 3, 4]); // Vorderkante des zurücklaufenden Pulses
  const W = 12, vorne = 10, len = 3, c = 2;
  const weg = W - vorne + (W - V);
  const t = weg / c;
  const s = fest ? -1 : 1;
  const hinweis = fest ? "Am festen Ende kann sich das Seil nicht bewegen." : "Am losen Ende kann sich das Seil frei bewegen.";
  const falschSeite = fest
    ? "Der Puls kommt auf derselben Seite zurück, obwohl das Ende fest ist. Was muss die Befestigung mit dem Seil tun, damit das Ende in Ruhe bleibt?"
    : "Der Puls ist umgeklappt. Muss sich ein loses Ende gegen die Auslenkung stemmen?";
  const falschForm = "Die Form ist nicht gespiegelt. Welcher Teil des Pulses hat das Ende zuerst erreicht und läuft jetzt voran?";
  const falschOrt = "Wie weit ist dieser Teil des Pulses seit t = 0 gelaufen? Zähle den Weg bis zum Ende und wieder zurück.";
  /** Meldung für jede andere Stelle auf derselben Höhe */
  const daneben = (y: number, richtig: number, sonst: { at: Pt; message: string }[] = []) => [
    ...sonst,
    ...Array.from({ length: W + 1 }, (_, x) => x).filter((x) => x !== richtig && !sonst.some((m) => m.at[0] === x && m.at[1] === y)).map((x) => ({ at: [x, y] as Pt, message: falschOrt })),
  ];
  const bild: Content = {
    t: "coord", xMin: 0, xMax: W, yMin: -4, yMax: 4, xStep: 1, yStep: 1, xLabelEvery: 2, xLabel: "x in m", yLabel: "s in dm", connect: "open",
    lines: [{ points: [[0, 0], [vorne - len, 0], [vorne - p, h], [vorne, 0], [W, 0]] }],
    vlines: [{ x: W, label: fest ? "festes Ende" : "loses Ende", solid: true }],
    place: [
      punkt("vorne", [V, 0], { mistakes: daneben(0, V) }),
      punkt("Spitze", [V + p, s * h], { mistakes: daneben(s * h, V + p, [{ at: [V + p, -s * h], message: falschSeite }, { at: [V + len - p, s * h], message: falschForm }, { at: [V + len - p, -s * h], message: falschSeite }]) }),
      punkt("hinten", [V + len, 0], { mistakes: daneben(0, V + len) }),
    ],
  };
  const zeichnen = step(`Blau ist der Puls bei $t = 0\\,\\mathsf{s}$, er läuft mit ${sg(c, "m/s", "c")}. Zeichne den Puls bei ${sg(t, "s", "t")}, wenn er wieder nach links läuft.`,
    [bild],
    "Berechne zuerst, wie weit der Puls in dieser Zeit läuft. Welcher Teil trifft zuerst auf das Ende, und bleibt der Puls oben?",
    `In dieser Zeit läuft der Puls ${de(weg)} m: erst ${W - vorne} m bis zum Ende, dann ${W - V} m zurück. ${hinweis} ${fest ? "Der Puls kommt umgeklappt zurück (Phasensprung um 180°)." : "Der Puls kommt ohne Umklappen zurück (kein Phasensprung)."} Die Vorderkante bleibt vorn, die Form ist an der Senkrechten gespiegelt.`);
  const lamS = pick(rng, [2, 4, 6, 8, 10, 12]);
  const gesucht = pick(rng, ["Knoten", "Bauch"] as const);
  const amEnde = fest ? "Knoten" : "Bauch";
  const gleich = gesucht === amEnde;
  const abst = gleich ? lamS / 2 : lamS / 4;
  const naechster = step(`Nun läuft statt des Pulses dauerhaft eine Sinuswelle mit ${sg(lamS, "m", "λ")} gegen dieses ${fest ? "feste" : "lose"} Ende. Wie weit ist der nächste ${gesucht} vom Ende entfernt? Das Ende selbst zählt nicht.`,
    [groesse(abst, "m", "$d =$", ["m", "cm", "Hz", "s"], [
      { value: gleich ? lamS / 4 : lamS / 2, message: "Überlege zuerst, was am Ende selbst liegt: ein Knoten oder ein Bauch?" },
      { value: lamS, message: "Nach einer ganzen Wellenlänge wiederholt sich das Muster. Liegt schon vorher ein passender Punkt?" },
    ])],
    "Was entsteht am Ende selbst? In welchem Abstand wechseln sich Knoten und Bäuche ab?",
    `Am ${fest ? "festen" : "losen"} Ende liegt ein ${amEnde}. Knoten und Bäuche folgen im Abstand $\\frac{\\lambda}{4}$ aufeinander, gleiche Punkte im Abstand $\\frac{\\lambda}{2}$. Der nächste ${gesucht} ist ${de(abst)} m entfernt.`);
  return {
    context: fest ? "festes Ende" : "loses Ende",
    intro: intro(`Ein Puls läuft auf einem Seil nach rechts auf ein ${fest ? "festes" : "loses"} Ende bei x = 12 m zu.`),
    steps: [zeichnen, naechster],
  };
};

// ===========================================================================
// 5.4 Ultraschall

/** Skizze des Versuchsaufbaus mit Nummern für Sender, Mikrofon, Reflektor und Oszilloskop */
function ultraschallAufbau(nr: number[]): Content {
  const [ns, nm, nr_, no] = nr as [number, number, number, number];
  const items: SketchItem[] = [
    { k: "ground", from: [0, 2], to: [12, 2], side: "below" },
    { k: "rect", at: [0.8, 2.4], w: 1.4, h: 1.4, fill: "muted" },
    { k: "text", at: [1.5, 4.4], text: String(ns) },
    { k: "rect", at: [5.6, 2.4], w: 0.8, h: 1.4, fill: "muted" },
    { k: "text", at: [6, 4.4], text: String(nm) },
    { k: "line", from: [10.2, 2], to: [10.2, 4.6], thick: true },
    { k: "text", at: [10.2, 5.1], text: String(nr_) },
    { k: "rect", at: [4.6, -0.2], w: 2.8, h: 1.4 },
    { k: "curve", through: [[4.9, 0.5], [5.4, 1], [5.9, 0.5], [6.4, 0], [6.9, 0.5]] },
    { k: "text", at: [8, 0.5], text: String(no) },
    { k: "line", from: [6, 2.4], to: [6, 1.2] },
    { k: "line", from: [2.4, 3.1], to: [5.2, 3.1], arrow: true, color: "g1" },
  ];
  return { t: "sketch", width: 12, height: 5.8, items, alt: "Versuchsaufbau auf einer Schiene: links ein Gerät, in der Mitte ein kleines Gerät, rechts eine Platte, darunter ein Bildschirm mit einer Kurve. Die Teile sind nummeriert." };
}

const ultra1: Gen = (rng) => {
  const nr = shuffled(rng, [1, 2, 3, 4]);
  const teile = [
    { n: nr[0]!, name: "Ultraschallsender" },
    { n: nr[1]!, name: "verschiebbares Mikrofon" },
    { n: nr[2]!, name: "Reflektorplatte" },
    { n: nr[3]!, name: "Oszilloskop" },
  ].sort((a, b) => a.n - b.n);
  const namen = shuffled(rng, teile.map((t) => t.name));
  const gruende: Record<string, string> = {
    Ultraschallsender: "Hier entsteht die Welle. Von welchem Teil geht der Pfeil aus?",
    "verschiebbares Mikrofon": "Das Mikrofon steht in der Welle und ist mit dem Bildschirm verbunden.",
    Reflektorplatte: "Die Platte wirft die Welle zurück. Welches Teil steht der Quelle am Ende der Schiene gegenüber?",
    Oszilloskop: "Dieses Gerät zeigt das Signal als Kurve an.",
  };
  const tab = tabelle(["Nummer", "Gerät"], teile.map((t) => [[`Teil ${t.n}`], [{
    gap: "select" as const, options: namen, answer: namen.indexOf(t.name),
    mistakes: namen.flatMap((n, option) => (n === t.name ? [] : [{ option, message: gruende[n]! }])),
  }]]), true);
  const zu = step("Welche Nummer gehört zu welchem Gerät?",
    [ultraschallAufbau(nr), tab],
    "Die Welle startet am Sender und läuft zur Platte. Wo wird sie gemessen und wo wird die Messung angezeigt?",
    teile.map((t) => `Teil ${t.n}: ${t.name}`).join(", ") + ".");
  const reihe = [
    "Sender und Reflektor auf der Schiene einander gegenüber aufstellen.",
    "Den Sender einschalten und das Mikrofon dazwischen bringen.",
    "Das Mikrofon langsam verschieben und die Orte der Minima ablesen.",
    "Die Strecke über mehrere Minima durch die Zahl der Abstände teilen und das Ergebnis verdoppeln.",
  ];
  const ablauf = step("Ordne die Schritte des Versuchs.",
    [ordnen(rng, reihe, "vom Aufbau bis zum Ergebnis")],
    "Zuerst muss die stehende Welle überhaupt entstehen. Erst danach kannst du etwas ablesen.",
    reihe.join("\n"));
  return { context: "Aufbau", intro: intro("Mit diesem Aufbau bestimmt man die Wellenlänge von Ultraschall."), steps: [zu, ablauf] };
};

const ultra2: Gen = (rng) => {
  const N = pick(rng, [4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  // nur Minima: Zählwerk und Messtabelle der Simulation sprechen von Minima
  const ort = pick(rng, [{ s: K.sMin + 0.002, wo: "nah am Sender" }, { s: 0.2, wo: "in der Mitte der Schiene" }, { s: K.sMax - 0.002, wo: "nah am Reflektor" }]);
  const lam = lambdaUS * 1000; // mm
  const dx = (N * lam) / 2;
  const tolDx = 1.2; // mm
  const sim: Content = { t: "sim", sim: "stehendewellen", start: { versuch: 1, s: ort.s, wand: true }, gesperrt: ["versuch", "wand"], tabelle: true, auswertung: false, spulendaten: false, caption: "Verschiebe das Mikrofon. Oszilloskop und Maßstab zeigen dir, wann die Amplitude am kleinsten ist." };
  const zaehlen = "Du hast ein Minimum zu wenig gezählt. Zähle die Abstände zwischen den Minima, nicht die Minima.";
  const messen = step(`Miss die Strecke $\\Delta x$ zwischen einem Minimum und dem ${N}. Minimum danach.`,
    [sim, groesse(dx, "mm", "$\\Delta x =$", ["mm", "cm", "m", "Hz"], [{ value: (N - 1) * lam / 2, message: zaehlen }, { value: (N + 1) * lam / 2, message: zaehlen.replace("zu wenig", "zu viel") }], 0.02, tolDx)],
    `Stelle das Mikrofon auf ein Minimum und lies den Ort am Maßstab ab. Zähle dann jeden weiteren Abstand zum nächsten Minimum mit.`,
    `Von einem Minimum bis zum ${N}. danach sind es ${N} Abstände benachbarter Minima, zusammen etwa ${de(dx)} mm.`);
  // Toleranzkette: dieselbe relative Toleranz wie bei Δx, damit die richtige Folgerechnung aus dem eigenen Δx gilt
  const rechnen = step("Berechne aus deiner Strecke die Wellenlänge des Ultraschalls.",
    [groesse(lam, "mm", "$\\lambda =$", ["mm", "cm", "m", "Hz"], [{ value: lam / 2, message: `Das ist der Abstand zweier benachbarter Minima. Wie viele davon ergeben eine Wellenlänge?` }, { value: lam * 2, message: "Teile die Strecke durch die Zahl der Abstände und verdopple erst dann." }], rund(tolDx / dx + 0.005, 3))],
    `Wie lang ist ein einzelner Abstand benachbarter Minima? Und wie viele davon bilden eine Wellenlänge?`,
    `$\\lambda = 2 \\cdot \\frac{\\Delta x}{${N}}$ ergibt etwa ${sg(lam, "mm", "λ")}.`);
  return { context: `N${N}`, intro: intro(`Zwischen Sender und Reflektor hat sich eine stehende Welle aus Ultraschall gebildet. Das Mikrofon steht zu Beginn ${ort.wo}.`), steps: [messen, rechnen] };
};

const ultra3: Gen = (rng) => {
  const T = pick(rng, [12, 15, 18, 20, 22, 24, 26, 28]);
  const f = pick(rng, [39.8, 40.0, 40.2, 40.4]); // kHz
  const cWahr = 331.5 + 0.6 * T;
  const halb = (cWahr / (f * 1000)) * 500; // mm
  const x0 = pick(rng, [161.2, 162.4, 163.1, 164.0, 165.3, 166.1]);
  const ks = [0, 2, 4, 6, 8];
  const xs = ks.map((k) => Number((x0 + k * halb + (k === 0 ? 0 : pick(rng, [-0.1, 0, 0.1]))).toFixed(1)));
  const lam = ((xs[4]! - xs[0]!) / 8) * 2; // mm
  const c = (lam / 1000) * f * 1000;
  const table = tabelle(["Nummer $k$ des Minimums", ...ks.map(String)], [[["Ort $x$ in mm"], ...xs.map((x) => [x.toFixed(1).replace(".", ",")])]], true);
  const s1 = step("Bestimme aus der ganzen Messreihe die Wellenlänge.",
    [table, groesse(lam, "mm", "$\\lambda =$", ["mm", "cm", "m", "Hz"], [{ value: lam / 2, message: "Das ist der Abstand zweier benachbarter Minima. Wie viele davon ergeben eine Wellenlänge?" }, { value: (xs[4]! - xs[0]!) / 4 * 2, message: "Beachte die Nummern in der Tabelle: Zwischen zwei Spalten liegen zwei Minima-Abstände." }], 0.015)],
    "Nimm den ersten und den letzten Ort. Wie viele Knotenabstände liegen dazwischen?",
    `Zwischen $k = 0$ und $k = 8$ liegen 8 Knotenabstände: ${de(xs[4]!)} mm − ${de(xs[0]!)} mm = ${de(xs[4]! - xs[0]!)} mm. Damit ist $\\lambda = 2 \\cdot \\frac{\\Delta x}{8}$, also ${sg(lam, "mm", "λ")}.`);
  const s2 = step(`Der Sender arbeitet mit ${sg(f, "kHz", "f", 3)}. Berechne die Schallgeschwindigkeit.`,
    [groesse(c, "m/s", "$c =$", ["m/s", "km/h", "Hz", "m"], [{ value: c / 2, message: "Hast du die Wellenlänge oder den Knotenabstand eingesetzt?" }], 0.02)],
    "Wie weit läuft die Welle in einer Sekunde, wenn sie in dieser Zeit so viele Schwingungen macht? Rechne in Meter und Hertz um.",
    `$c = \\lambda \\cdot f$ ergibt ${sg(c, "m/s", "c")}.`);
  const s3 = frageSchritt(rng, {
    f: "Warum misst man die Strecke über viele Minima statt nur zwischen zwei benachbarten?",
    r: "Der Ablesefehler verteilt sich auf viele Abstände.",
    w: [
      { text: "Ein falsch geteilter Maßstab spielt dann keine Rolle mehr.", grund: "Ist jeder Millimeter des Maßstabs etwas zu kurz, stimmt das auch für die lange Strecke. Welcher Fehler wird wirklich kleiner?" },
      { text: "Jede einzelne Ablesung am Maßstab wird dadurch genauer.", grund: "Du liest jeden Ort gleich gut oder schlecht ab. Was passiert mit dem Fehler, wenn du die Strecke teilst?" },
      { text: "Die Wellenlänge wird über die lange Strecke größer und so leichter messbar.", grund: "Die Wellenlänge hängt nur von Frequenz und Schallgeschwindigkeit ab." },
    ],
    h: "Was passiert mit einem Fehler von einem halben Millimeter, wenn die gemessene Strecke sehr lang ist?",
    e: "Jede Ablesung hat denselben kleinen Fehler. Auf acht Abstände verteilt, wirkt er sich nur noch zu einem Achtel aus.",
  });
  return { context: `T${T}`, intro: intro("Ein Ultraschallsender steht vor einer Platte. Die Tabelle gibt die Orte einiger Minima der stehenden Welle an."), steps: [s1, s2, s3] };
};

// ===========================================================================
// 5.5 Reflexion, Brechung, Beugung

const SITUATIONEN: Record<"Reflexion" | "Brechung" | "Beugung", string[]> = {
  Reflexion: [
    "Eine Wasserwelle trifft auf eine Kaimauer und läuft danach wieder von ihr weg.",
    "Ein Echolot empfängt sein eigenes Signal, nachdem es den Meeresboden erreicht hat.",
    "Eine Fledermaus hört ihren eigenen Ruf, nachdem er eine Motte getroffen hat.",
    "Ein Radargerät empfängt sein eigenes Signal, nachdem es ein Flugzeug erreicht hat.",
    "Vor einer Felswand hörst du deinen Ruf ein zweites Mal.",
    "Mikrowellen treffen auf eine Metallplatte und bleiben auf der Seite des Senders.",
    "Ein Laserstrahl trifft auf einen Spiegel und erzeugt an der Zimmerdecke einen Punkt.",
    "Ein Parkassistent misst, wie lange der Schall bis zum Hindernis und wieder zum Sensor braucht.",
  ],
  Brechung: [
    "Wasserwellen laufen schräg in flaches Wasser und ändern dort ihre Richtung.",
    "Ein Stab im Wasserglas sieht an der Wasseroberfläche geknickt aus.",
    "Licht läuft schräg von Luft in Glas und wird zum Lot hin abgelenkt.",
    "Wellenfronten am Strand drehen sich, weil das Wasser flacher wird.",
    "Eine Sammellinse bündelt Licht.",
    "Ein Schallstrahl ändert abends über einem kühlen See seine Richtung.",
    "Ein Prisma fächert weißes Licht in Farben auf.",
    "Erdbebenwellen knicken an der Grenze zwischen zwei Gesteinsschichten ab.",
  ],
  Beugung: [
    "Du hörst jemanden um eine Hausecke herum, ohne ihn zu sehen.",
    "Wasserwellen breiten sich hinter einer schmalen Öffnung halbkreisförmig aus.",
    "Radioempfang gibt es auch hinter einem Berg.",
    "Hinter einem sehr schmalen Spalt wird der Lichtfleck viel breiter als der Spalt.",
    "Hinter einem Pfahl im Wasser laufen die Wellen in den Schatten hinein.",
    "Schall aus einem Nebenraum dringt durch den Türspalt in alle Richtungen.",
    "Um eine Lärmschutzwand herum hörst du noch die tiefen Töne.",
    "Eine Welle breitet sich hinter der Kante einer Mole auch seitlich aus.",
  ],
};

const PHAEN_FRAGEN: { f: string; r: string; w: { text: string; grund: string }[]; h: string; e: string }[] = [
  {
    f: "Eine Welle läuft schräg in ein Medium, in dem sie langsamer ist. Welche Größe ändert sich dabei nicht?",
    r: "Die Frequenz",
    w: [
      { text: "Die Wellenlänge", grund: "Die Welle schafft im langsameren Medium je Periode weniger Strecke." },
      { text: "Die Ausbreitungsgeschwindigkeit", grund: "Genau sie wird im zweiten Medium kleiner." },
      { text: "Die Richtung", grund: "Beim schrägen Übergang knickt die Welle ab." },
    ],
    h: "An der Grenze kommen je Sekunde genauso viele Wellenberge an, wie weiterlaufen.",
    e: "An der Grenze kommt kein Wellenberg hinzu und es fällt keiner weg: Die Frequenz bleibt. Deshalb wird die Wellenlänge kleiner.",
  },
  {
    f: "Eine Welle läuft in ein Medium, in dem sie schneller ist. Was geschieht mit ihrer Wellenlänge?",
    r: "Sie wird größer.",
    w: [
      { text: "Sie wird kleiner.", grund: "Die Welle ist dort schneller. Wie weit kommt sie in einer Periode?" },
      { text: "Sie bleibt gleich.", grund: "Die Geschwindigkeit ändert sich, die Frequenz nicht. Was folgt aus $c = \\lambda \\cdot f$?" },
      { text: "Sie wird null.", grund: "Die Welle läuft im zweiten Medium weiter." },
    ],
    h: "Die Frequenz bleibt an der Grenze gleich. Wie weit läuft die Welle in einer Periode?",
    e: "Bei gleicher Frequenz und größerer Geschwindigkeit ist $\\lambda = \\frac{c}{f}$ größer.",
  },
  {
    f: "Eine Welle wird schräg an einer Wand zurückgeworfen. Was ändert sich dabei?",
    r: "Die Ausbreitungsrichtung",
    w: [
      { text: "Die Wellenlänge", grund: "Die Welle bleibt im selben Medium und behält ihre Frequenz." },
      { text: "Die Frequenz", grund: "Die Wand schickt je Sekunde so viele Wellenberge zurück, wie ankommen." },
      { text: "Die Geschwindigkeit", grund: "Die Welle läuft nach der Wand im selben Medium." },
    ],
    h: "Die Welle bleibt im selben Medium. Was kann sich dann noch ändern?",
    e: "Bei der Reflexion bleiben Geschwindigkeit, Frequenz und Wellenlänge gleich, nur die Richtung ändert sich.",
  },
  {
    f: "Eine Welle läuft durch einen schmalen Spalt. Was gilt für die Wellenlänge dahinter?",
    r: "Sie bleibt gleich.",
    w: [
      { text: "Sie wird kleiner.", grund: "Hinter dem Spalt liegt dasselbe Medium. Ändert sich dort die Geschwindigkeit?" },
      { text: "Sie wird größer.", grund: "Hinter dem Spalt liegt dasselbe Medium. Ändert sich dort die Geschwindigkeit?" },
      { text: "Sie ist so groß wie die Spaltbreite.", grund: "Die Spaltbreite bestimmt, wie stark die Welle gebeugt wird, nicht ihre Wellenlänge." },
    ],
    h: "Ändern sich am Spalt das Medium oder die Frequenz?",
    e: "Der Spalt ändert weder Frequenz noch Geschwindigkeit, also auch nicht die Wellenlänge.",
  },
  {
    f: "Eine Welle trifft senkrecht auf die Grenze zu einem Medium, in dem sie langsamer ist. Was geschieht mit ihrer Richtung?",
    r: "Sie bleibt gleich.",
    w: [
      { text: "Sie knickt zum Lot hin ab.", grund: "Die Welle läuft schon längs des Lots. Treffen die Teile der Wellenfront nacheinander oder gleichzeitig ein?" },
      { text: "Sie knickt vom Lot weg ab.", grund: "Die ganze Wellenfront erreicht die Grenze gleichzeitig. Kann sie sich dann drehen?" },
      { text: "Sie kehrt sich um.", grund: "Gefragt ist die Welle, die ins zweite Medium weiterläuft." },
    ],
    h: "Welche Teile der Wellenfront werden zuerst langsamer?",
    e: "Die ganze Front erreicht die Grenze gleichzeitig. Sie wird langsamer, dreht sich aber nicht.",
  },
];

const phaen1: Gen = (rng) => {
  const namen = ["Reflexion", "Brechung", "Beugung"] as const;
  const gewaehlt = shuffled(rng, namen).map((n) => ({ n, s: pick(rng, SITUATIONEN[n]) }));
  const zu = step("Welches Wellenphänomen zeigt sich hier? Ordne zu.",
    [zuordnen(rng, gewaehlt.map((g) => ({ links: g.s, rechts: g.n, grund: (w: string) => (w === "Interferenz" ? "Gefragt ist, was mit der Welle an einer Grenze oder an einem Hindernis geschieht, nicht wie zwei Wellen zusammenwirken." : w === "Reflexion" ? "Wird die Welle hier wirklich zurückgeworfen?" : w === "Brechung" ? "Ändert die Welle hier das Medium oder ihre Geschwindigkeit?" : "Läuft die Welle hier um ein Hindernis oder durch eine Öffnung herum?") })), ["Interferenz"])],
    "Frage bei jeder Situation: Wird die Welle zurückgeworfen, wechselt sie das Medium oder läuft sie um etwas herum?",
    gewaehlt.map((g) => `${g.n}: ${g.s}`).join("\n"));
  const b = frageSchritt(rng, pick(rng, PHAEN_FRAGEN));
  return { context: "zuordnen", intro: [], steps: [zu, b] };
};

const spiegelRichtungen: Pt[] = [[3, 4], [4, 3], [2, 4], [4, 2], [3, 2], [2, 3], [5, 3], [3, 5], [4, 5]];

/** alle Rasterpunkte auf dem reflektierten Strahl innerhalb des Fensters */
function strahlPunkte([x, y]: Pt): Pt[] {
  const ggt = (p: number, q: number): number => (q === 0 ? Math.abs(p) : ggt(q, p % q));
  const g = ggt(x, y), sx = x / g, sy = y / g;
  const out: Pt[] = [];
  for (let k = 1; Math.abs(k * sx) <= 6 && k * sy <= 6; k++) if (k * sx !== x) out.push([k * sx, k * sy]);
  return out;
}

const phaen2: Gen = (rng) => {
  const [a, b] = pick(rng, spiegelRichtungen) as Pt;
  const links = rng() < 0.5 ? -1 : 1; // Seite, von der die Welle kommt
  const S: Pt = [links * a, b];
  const r: Pt = [-links * a, b];
  const bild: Content = {
    t: "coord", xMin: -6, xMax: 6, yMin: -2, yMax: 6, xStep: 1, yStep: 1, xLabelEvery: 2, xLabel: "x", yLabel: "y",
    hlines: [{ y: 0, label: "Wand", solid: true }],
    lines: [{ points: [S, [0, 0]], arrow: true }],
    place: [punkt("Punkt P", r, { accept: strahlPunkte(r), mistakes: [{ at: [-r[0], -r[1]], message: "Dieser Punkt liegt hinter der Wand. Läuft die Welle durch die Wand hindurch?" }, { at: [r[0], -r[1]], message: "Die Welle läuft wieder von der Wand weg. Auf welcher Seite der Wand liegt sie dann?" }, { at: S, message: "So läuft die Welle denselben Weg zurück. Wann wäre das so?" }] })],
  };
  const reflex = step("Eine ebene Welle trifft bei (0|0) auf die Wand. Setze einen Punkt P auf den reflektierten Wellenstrahl.",
    [bild],
    "Zeichne in Gedanken das Lot auf die Wand. Wie liegen die beiden Winkel zum Lot?",
    `Einfallswinkel und Reflexionswinkel zum Lot sind gleich. Der reflektierte Strahl geht zum Beispiel durch den Punkt (${de(r[0])}|${de(r[1])}).`);
  const paar = pick(rng, [{ c1: 30, c2: 20 }, { c1: 24, c2: 18 }, { c1: 32, c2: 20 }, { c1: 25, c2: 15 }, { c1: 36, c2: 24 }, { c1: 28, c2: 21 }]);
  const insFlache = rng() < 0.5;
  const fall = insFlache ? paar : { c1: paar.c2, c2: paar.c1 };
  // ins tiefe Wasser nur flache Einfallswinkel, sonst gäbe es keinen gebrochenen Strahl
  const alpha = pick(rng, insFlache ? [30, 35, 40, 45, 50, 60] : [20, 25, 30, 35]);
  const sinB = (fall.c2 / fall.c1) * Math.sin((alpha * Math.PI) / 180);
  const beta = (Math.asin(sinB) * 180) / Math.PI;
  const vonNach = insFlache ? ["tiefem", "flaches"] : ["flachem", "tiefes"];
  const brech = step(`Wasserwellen laufen aus ${vonNach[0]} Wasser (${sg(fall.c1, "cm/s", "c_1")}) in ${vonNach[1]} Wasser (${sg(fall.c2, "cm/s", "c_2")}). Der Einfallswinkel zum Lot ist $\\alpha = ${alpha}^{\\circ}$. Berechne den Brechungswinkel $\\beta$.`,
    [{ t: "text", parts: ["$\\beta =$ ", { gap: "number", answer: rund(beta, 3), decimal: true, unit: "°", tolerance: 0.6, mistakes: [
      { value: rund((Math.asin(Math.min(1, (fall.c1 / fall.c2) * Math.sin((alpha * Math.PI) / 180))) * 180) / Math.PI, 3), message: "Die Geschwindigkeiten sind vertauscht. In welchem Medium ist die Welle langsamer, und wird dort der Winkel größer oder kleiner?" },
      { value: rund((alpha * fall.c2) / fall.c1, 3), message: "Nicht die Winkel verhalten sich wie die Geschwindigkeiten, sondern ihre Sinuswerte." },
    ].filter((m) => Math.abs(m.value - beta) > 1.5) }] }],
    "Beim Übergang verhalten sich die Sinuswerte der Winkel wie die Ausbreitungsgeschwindigkeiten.",
    `$\\frac{\\sin(\\alpha)}{\\sin(\\beta)} = \\frac{c_1}{c_2}$, also $\\sin(\\beta) = \\frac{${fall.c2}}{${fall.c1}} \\cdot \\sin(${alpha}^{\\circ})$ und $\\beta \\approx ${de(beta).replace(",", "{,}")}^{\\circ}$.`);
  const wo = insFlache ? "flachen" : "tiefen";
  const lamSatz = step(`Ergänze die Sätze über die Welle im ${wo} Wasser.`,
    [{ t: "text", parts: ["Die Frequenz ", selectGap(rng, "bleibt gleich", [{ text: "wird größer", grund: "Kann an der Grenze je Sekunde mehr herauskommen als ankommt?" }, { text: "wird kleiner", grund: "Kann an der Grenze je Sekunde weniger herauskommen als ankommt?" }]), " und die Wellenlänge ", selectGap(rng, insFlache ? "wird kleiner" : "wird größer", [{ text: insFlache ? "wird größer" : "wird kleiner", grund: "Vergleiche die beiden Geschwindigkeiten. Wie weit kommt die Welle in einer Periode?" }, { text: "bleibt gleich", grund: "Die Geschwindigkeit ändert sich. Wie weit kommt die Welle in einer Periode?" }]), "."] }],
    "Überlege, wie weit die Welle in einer Periode läuft.",
    `Die Frequenz bleibt gleich. Weil die Welle ${insFlache ? "langsamer" : "schneller"} ist, ist die Wellenlänge $\\lambda = \\frac{c}{f}$ ${insFlache ? "kleiner" : "größer"}.`);
  return { context: "Gesetze", intro: [], steps: [reflex, brech, lamSatz] };
};

const phaen3: Gen = (rng) => {
  // Verhältnisse λ/b unter 1 mit deutlichem Abstand, sonst ist „stärker“ nicht sinnvoll zu vergleichen
  const gruppen = [[{ l: 1, b: 20 }, { l: 2, b: 40 }], [{ l: 1, b: 10 }, { l: 2, b: 20 }, { l: 3, b: 30 }], [{ l: 2, b: 10 }, { l: 1, b: 5 }, { l: 4, b: 20 }], [{ l: 2, b: 5 }, { l: 4, b: 10 }], [{ l: 4, b: 5 }, { l: 8, b: 10 }]];
  const verschieden = pickN(rng, gruppen, 4).map((g) => pick(rng, g));
  const items = [...verschieden].sort((x, y) => x.l / x.b - y.l / y.b).map((v) => `$\\lambda = ${v.l}\\,\\mathsf{cm}$, $b = ${v.b}\\,\\mathsf{cm}$`);
  const sortieren = step("Vier Wellen treffen auf je einen Spalt der Breite $b$. Ordne nach der Stärke der Beugung.",
    [ordnen(rng, items, "von schwacher zu starker Beugung")],
    "Entscheidend ist nicht die Wellenlänge allein. Womit musst du sie vergleichen?",
    `Die Beugung ist umso stärker, je größer $\\frac{\\lambda}{b}$ ist. Reihenfolge von schwach nach stark:\n${items.join("\n")}`);
  const lam = pick(rng, [2, 3, 4]), b = lam * pick(rng, [2, 3, 4, 5]);
  const winkel = (Math.asin(lam / b) * 180) / Math.PI;
  const minimum = step(`Hinter einem Spalt der Breite ${sg(b, "cm", "b")} entsteht bei ${sg(lam, "cm", "λ")} ein erstes Minimum. Für seinen Winkel gilt $\\sin(\\alpha) = \\frac{\\lambda}{b}$. Berechne $\\alpha$.`,
    [{ t: "text", parts: ["$\\alpha =$ ", { gap: "number", answer: rund(winkel, 3), decimal: true, unit: "°", tolerance: 0.6, mistakes: [{ value: rund(lam / b, 3), message: "Das ist der Sinuswert, noch nicht der Winkel." }] }] }],
    "Wie bekommst du aus dem Sinus eines Winkels den Winkel zurück?",
    `$\\sin(\\alpha) = \\frac{${lam}}{${b}}$ ergibt $\\alpha \\approx ${de(winkel).replace(",", "{,}")}^{\\circ}$.`);
  const faktor = pick(rng, ["halbiert", "verdoppelt"] as const);
  const staerker = faktor === "halbiert";
  const bSchritt = frageSchritt(rng, {
    f: `Die Spaltbreite wird ${faktor}, die Wellenlänge bleibt gleich. Was geschieht?`,
    r: staerker ? "Das Beugungsmuster wird breiter." : "Das Beugungsmuster wird schmaler.",
    w: [
      { text: staerker ? "Das Beugungsmuster wird schmaler." : "Das Beugungsmuster wird breiter.", grund: "Schau auf $\\frac{\\lambda}{b}$: Wird dieser Bruch größer oder kleiner?" },
      { text: "Das Beugungsmuster ändert sich nicht.", grund: "Die Breite steht im Nenner von $\\frac{\\lambda}{b}$, sie wirkt also auf den Winkel." },
      { text: "Die Wellenlänge hinter dem Spalt ändert sich.", grund: "Der Spalt ändert weder Geschwindigkeit noch Frequenz." },
    ],
    h: "Wie ändert sich $\\sin(\\alpha) = \\frac{\\lambda}{b}$, wenn $b$ sich ändert?",
    e: staerker ? "Bei halber Breite ist $\\frac{\\lambda}{b}$ doppelt so groß: Der Winkel wächst, das Muster wird breiter." : "Bei doppelter Breite ist $\\frac{\\lambda}{b}$ halb so groß: Der Winkel schrumpft, das Muster wird schmaler.",
  });
  return { context: "Beugung", intro: [], steps: [sortieren, minimum, bSchritt] };
};

// ===========================================================================
// 5.5 Huygens

type Art = "halbkreise" | "streifen" | "gerade-breit" | "halbkreise-mitte" | "ebene" | "breites-stueck";
/** Bild hinter einem Spalt: links ebene Fronten, rechts je nach Art die Ausbreitung */
function spaltBild(art: Art, b: number, lam: number): Content {
  const items: SketchItem[] = [
    { k: "line", from: [4, 0], to: [4, 4 - b / 2], thick: true },
    { k: "line", from: [4, 4 + b / 2], to: [4, 8], thick: true },
    ...[1, 2, 3].filter((i) => 4 - i * lam >= 0.3).map((i): SketchItem => ({ k: "line", from: [4 - i * lam, 0.5], to: [4 - i * lam, 7.5], color: "g1" })),
  ];
  for (let i = 1; i <= 3 && 4 + i * lam <= 8.5; i++) {
    const x = 4 + i * lam, r = i * lam;
    if (art === "halbkreise") items.push({ k: "arc", center: [4, 4], r, from: -90, to: 90, color: "g2" });
    else if (art === "halbkreise-mitte") items.push({ k: "arc", center: [x - lam, 4], r: lam, from: -90, to: 90, color: "g2" });
    else {
      // halbe Höhe des geraden Stücks
      const h = art === "ebene" ? 3.5 : art === "breites-stueck" ? 2 : art === "streifen" ? b / 2 : b / 2 - 0.2;
      items.push({ k: "line", from: [x, 4 - h], to: [x, 4 + h], color: "g2" });
      if (art === "gerade-breit" || art === "breites-stueck") {
        const rand = art === "gerade-breit" ? h : 2;
        items.push({ k: "arc", center: [4, 4 + rand], r, from: 0, to: 45, color: "g2" });
        items.push({ k: "arc", center: [4, 4 - rand], r, from: -45, to: 0, color: "g2" });
      }
    }
  }
  return { t: "sketch", width: 9, height: 8, items, alt: "Eine Wand mit einer Öffnung. Links laufen ebene Wellenfronten auf die Wand zu, rechts ist eine Ausbreitung dahinter gezeichnet." };
}

const huygens1: Gen = (rng) => {
  const schmal = rng() < 0.5;
  const b = schmal ? pick(rng, [0.4, 0.5, 0.6]) : 4.4;
  const lam = schmal ? pick(rng, [1, 1.1, 1.2]) : pick(rng, [0.8, 0.9, 1]);
  const richtig: Art = schmal ? "halbkreise" : "gerade-breit";
  const arten: Art[] = shuffled(rng, schmal ? ["halbkreise", "ebene", "breites-stueck", "halbkreise-mitte"] as Art[] : ["halbkreise", "streifen", "gerade-breit", "halbkreise-mitte"] as Art[]);
  const gruende: Record<Art, string> = {
    halbkreise: "Aus einer breiten Öffnung kommen viele Elementarwellen. Geht die Front dann von einem einzigen Punkt aus?",
    streifen: "Elementarwellen breiten sich nach allen Seiten aus. Kann die Welle dann scharf begrenzt hinter der Öffnung bleiben?",
    "gerade-breit": "",
    ebene: "Die Wand hält die Welle bis auf die schmale Öffnung auf. Kann dahinter dieselbe breite Front weiterlaufen?",
    "breites-stueck": "Eine so schmale Öffnung wirkt wie ein einziger Punkt. Woher sollte ein breites gerades Stück kommen?",
    "halbkreise-mitte": "Die Fronten einer Elementarwelle haben alle denselben Mittelpunkt. Wo liegt er hier?",
  };
  const namen = ["A", "B", "C", "D"];
  const bild = step(`Die Öffnung ist ${schmal ? "schmaler als" : "viel breiter als"} die Wellenlänge. Welches Bild zeigt die Wellenfronten dahinter?`,
    [
      { t: "figrow", items: arten.map((a, i) => ({ content: spaltBild(a, b, lam), label: `Bild ${namen[i]}` })), cols: 4, phoneCols: 2 },
      { t: "choice", options: namen.map((n) => `Bild ${n}`), answer: [arten.indexOf(richtig)], mistakes: arten.flatMap((a, option) => (a === richtig ? [] : [{ option, message: gruende[a] }])) },
    ],
    "Jeder Punkt der Öffnung sendet eine Elementarwelle aus. Wie viele Punkte passen in die Öffnung?",
    schmal ? "Die Öffnung wirkt wie ein einzelner Erreger: Die Fronten sind Halbkreise um die Öffnung." : "Viele Elementarwellen bilden in der Mitte gerade Fronten, an den Rändern beugen sie sich in den Schatten.");
  const n = pick(rng, [2, 3, 4]), l = pick(rng, n === 4 ? [1] : [1, 2]);
  const kreis = step(`Eine sehr schmale Öffnung bei (0|0) wird zur Elementarwellen-Quelle. Die Wellenlänge ist $\\lambda = ${l}\\,\\mathsf{cm}$. Zeichne die Wellenfront, die ${n} Perioden nach Verlassen der Öffnung entstanden ist.`,
    [{
      t: "coord", xMin: -2, xMax: 7, yMin: -6, yMax: 6, xStep: 1, yStep: 1, xLabelEvery: 2, xLabel: "x in cm", yLabel: "y in cm",
      vlines: [{ x: 0, solid: true }], dots: [[0, 0]],
      compass: [{ gap: "circle", center: [0, 0], r: n * l, okRange: [n * l - 0.2, n * l + 0.2], radiusLow: "Der Radius ist zu klein. Wie weit läuft die Welle in einer Periode, und wie viele Perioden sind vergangen?", radiusHigh: "Der Radius ist zu groß. Wie weit läuft die Welle in einer Periode, und wie viele Perioden sind vergangen?", label: "Wellenfront" }],
    }],
    "In jeder Periode läuft die Front eine Wellenlänge weiter. Der Mittelpunkt ist die Öffnung.",
    `Nach ${n} Perioden ist die Front $${n} \\cdot ${l}\\,\\mathsf{cm} = ${n * l}\\,\\mathsf{cm}$ von der Öffnung entfernt: ein Halbkreis mit diesem Radius.`);
  return { context: schmal ? "schmal" : "breit", intro: intro("Eine ebene Welle trifft auf eine Wand mit einer Öffnung."), steps: [bild, kreis] };
};

const huygens2: Gen = (rng) => {
  const [c, t] = pick(rng, [[2, 1], [3, 1], [1, 2], [1.5, 2]] as Pt[]) as Pt;
  const r = c * t;
  const [y1, y2] = pick(rng, [[1, 3], [2, 4], [1, 4]] as Pt[]) as Pt;
  const yP = pick(rng, [1.5, 2.5, 3.5, 4.5, 5]);
  const fenster = { t: "coord" as const, xMin: -1, xMax: 7, yMin: -3, yMax: 7, yStep: 1, xStep: 1, xLabelEvery: 2, yLabelEvery: 1, xLabel: "x in cm", yLabel: "y in cm" };
  const hindernis = [{ points: [[0, 0], [0.5, 0], [0.5, -3], [0, -3]] as Pt[], fill: "g3" as const, hatch: "ink" as const, color: "g3" as const }];
  const vorne: Content = {
    ...fenster,
    lines: [{ points: [[0, 0], [0, 6]], label: "Wellenfront" }],
    polygons: hindernis,
    dots: [[0, y1], [0, y2]],
    compass: [y1, y2].map((y, i) => ({ gap: "circle" as const, center: [0, y] as Pt, r, okRange: [r - 0.2, r + 0.2] as [number, number], radiusLow: "Der Radius ist zu klein. Wie weit läuft die Welle in der angegebenen Zeit?", radiusHigh: "Der Radius ist zu groß. Wie weit läuft die Welle in der angegebenen Zeit?", label: `Kreis um P${i === 0 ? "₁" : "₂"}` })),
  };
  const kreise = step(`Die Welle läuft mit ${sg(c, "cm/s", "c")}. Zeichne die Elementarwellen um P₁ (0|${de(y1)}) und P₂ (0|${de(y2)}), die nach ${sg(t, "s", "t")} entstanden sind.`,
    [vorne],
    "Jeder Punkt der Front ist Quelle einer Elementarwelle. Wie weit läuft sie in dieser Zeit?",
    `Der Radius ist $r = c \\cdot t$, also $${de(c).replace(",", "{,}")} \\cdot ${t} = ${r}$ cm.`);
  const neu = step(`Die Welle läuft weiter. Setze einen Punkt Q der Front, die nach ${sg(2 * t, "s", "t")} entstanden ist, auf der Höhe y = ${de(yP)}.`,
    [{ ...fenster, yStep: 0.5,
      lines: [{ points: [[0, 0], [0, 6]], label: "alte Front" }], polygons: hindernis,
      place: [punkt("Q", [2 * r, yP], { tolerance: 0.3, mistakes: [{ at: [0, yP], message: "Das ist die alte Front. Wie weit ist sie inzwischen gelaufen?" }, { at: [r, yP], message: `Dort war die Front nach ${de(t)} s. Wie viel Zeit ist jetzt vergangen?` }] })] }],
    "Die neue Front berührt alle Elementarwellen von außen. Wie groß ist ihr Radius nach dieser Zeit?",
    `Die Einhüllende der Elementarwellen ist wieder eine Gerade, parallel zur alten Front. Nach ${de(2 * t)} s liegt sie bei x = $c \\cdot t$ = ${de(2 * r)} cm.`);
  const schatten = frageSchritt(rng, {
    f: "Was geschieht rechts vom Hindernis, also unterhalb der x-Achse?",
    r: "Die Welle läuft in Bögen um die Kante des Hindernisses in den Schatten.",
    w: [
      { text: "Dort kommt gar keine Welle an.", grund: "Auch der Punkt an der Kante sendet eine Elementarwelle in alle Richtungen." },
      { text: "Die gerade Front läuft unverändert auch hinter dem Hindernis weiter nach rechts.", grund: "Hinter dem Hindernis fehlen die Quellpunkte der alten Front, außer an der Kante." },
      { text: "Die Welle wird dort gebrochen und läuft schneller.", grund: "Am Hindernis ändert sich das Medium nicht, also auch nicht die Geschwindigkeit." },
    ],
    h: "Welcher Punkt der alten Front liegt genau an der Kante?",
    e: "Die Elementarwelle von der Kante ist ein Kreis, der auch in den Schattenbereich reicht: Das ist Beugung.",
  });
  return { context: `${c}-${t}`, intro: intro("Eine ebene Wellenfront erreicht x = 0. Ein Hindernis (schraffiert) sperrt den Teil unterhalb der x-Achse."), steps: [kreise, neu, schatten] };
};

const huygens3: Gen = (rng) => {
  const fall = pick(rng, [[8, 6], [8, 4], [6, 4], [8, 5], [6, 3], [4, 6], [3, 6], [5, 6], [6, 5], [8, 3]] as Pt[]) as Pt;
  const [r1, r2] = fall;
  const dt = pick(rng, [0.5, 1, 2]);
  const c1 = r1 / dt, c2 = r2 / dt;
  const d = 10;
  const sinA = r1 / d, sinB = r2 / d;
  const Bs = pt(d - r1 * sinA, r1 * Math.sqrt(1 - sinA * sinA)); // Punkt B' der einfallenden Front
  const T = pt(r2 * sinB, -r2 * Math.sqrt(1 - sinB * sinB));
  const ungebrochen = pt(r1 * sinA, -r1 * Math.sqrt(1 - sinA * sinA));
  const basis = {
    t: "coord" as const, xMin: -2, xMax: 12, yMin: -7, yMax: 6, xStep: 1, yStep: 1, xLabelEvery: 2, yLabelEvery: 2, xLabel: "x in cm", yLabel: "y in cm",
    hlines: [{ y: 0, label: "", solid: true }],
    lines: [{ points: [[0, 0], Bs] as Pt[] }, { points: [Bs, [d, 0]] as Pt[], dashed: true, arrow: true }],
    points: [{ at: [0, 0] as Pt, label: "A" }, { at: [d, 0] as Pt, label: "B", place: "ne" as const }, { at: Bs, label: "B′" }],
  };
  const kreis = step(`Oben läuft die Welle mit ${sg(c1, "cm/s", "c_1")}, unten mit ${sg(c2, "cm/s", "c_2")}. B′ erreicht B nach ${sg(dt, "s", "t")}. Zeichne die Elementarwelle um A nach dieser Zeit.`,
    [{ ...basis, compass: [{ gap: "circle" as const, center: [0, 0] as Pt, r: r2, okRange: [r2 - 0.25, r2 + 0.25] as [number, number], radiusLow: "Der Radius ist zu klein. Mit welcher Geschwindigkeit läuft die Welle im unteren Medium?", radiusHigh: "Der Radius ist zu groß. Mit welcher Geschwindigkeit läuft die Welle im unteren Medium?", label: "Kreis um A" }] }],
    "Welche Geschwindigkeit gilt unterhalb der Grenze? Wie weit läuft die Welle dort in dieser Zeit?",
    `$r = c_2 \\cdot t = ${de(c2).replace(",", "{,}")} \\cdot ${de(dt).replace(",", "{,}")} = ${r2}$ cm.`);
  const beruehr = step("Zeichne die neue Front ab B: Sie berührt die Elementarwelle. Setze den Berührpunkt T auf dem Kreis.",
    [{ ...basis, xStep: 0.5, yStep: 0.5, circles: [{ center: [0, 0], r: r2 }], place: [punkt("Punkt T", T, { tolerance: 0.45, mistakes: [{ at: ungebrochen, message: "So liefe die Front, als wäre die Welle unten genauso schnell wie oben. Auf welchem Kreis muss T liegen?" }] })] }],
    "Eine Tangente berührt den Kreis in genau einem Punkt. Der Radius dorthin steht senkrecht auf ihr.",
    `Die Front im unteren Medium ist die Tangente von B an den Kreis um A. Der Berührpunkt liegt bei etwa (${de(T[0])}|${de(T[1])}).`);
  const langsamer = c2 < c1;
  const richtung = step("Ergänze den Satz über die Wellenstrahlen.",
    [{ t: "text", parts: ["Im unteren Medium ist die Welle ", selectGap(rng, langsamer ? "langsamer" : "schneller", [{ text: langsamer ? "schneller" : "langsamer", grund: "Vergleiche die beiden Geschwindigkeiten aus der Aufgabe." }]), ". Ihr Strahl knickt ", selectGap(rng, langsamer ? "zum Lot hin" : "vom Lot weg", [{ text: langsamer ? "vom Lot weg" : "zum Lot hin", grund: "Schau dir den Winkel der neuen Front zur Grenze an. Ist er größer oder kleiner als der alte?" }]), " ab."] }],
    "Die Strahlen stehen senkrecht auf den Fronten.",
    langsamer ? "Wird die Welle langsamer, ist der Winkel der Front zur Grenze kleiner: Der Strahl knickt zum Lot hin." : "Wird die Welle schneller, ist der Winkel der Front zur Grenze größer: Der Strahl knickt vom Lot weg.");
  return { context: `${r1}-${r2}`, intro: intro("Die x-Achse ist die Grenze zweier Medien. Die Linie AB′ ist eine Wellenfront. Gestrichelt ist der Weg von B′ bis zur Grenze."), steps: [kreis, beruehr, richtung] };
};

// ===========================================================================
// 5.6 Elektromagnetisches Spektrum

const BEREICHE = ["Radiowellen", "Mikrowellen", "Infrarotstrahlung", "sichtbares Licht", "UV-Strahlung", "Röntgenstrahlung", "Gammastrahlung"] as const;
type Bereich = (typeof BEREICHE)[number];
const LAENGEN: Record<Bereich, string[]> = {
  Radiowellen: ["3 m", "300 m", "1,5 km"],
  Mikrowellen: ["3 cm", "12 cm", "5 mm"],
  Infrarotstrahlung: ["10 µm", "1,5 µm", "900 nm"],
  "sichtbares Licht": ["450 nm", "550 nm", "650 nm"],
  "UV-Strahlung": ["300 nm", "200 nm", "100 nm"],
  "Röntgenstrahlung": ["0,1 nm", "50 pm", "1 nm"],
  Gammastrahlung: ["0,5 pm", "0,1 pm", "0,05 pm"],
};
const ANWENDUNGEN: Record<Bereich, string[]> = {
  Radiowellen: ["Rundfunk im Autoradio", "Rundfunk auf Mittelwelle", "Funkuhr mit Zeitsignal"],
  Mikrowellen: ["Radar am Flughafen", "Erhitzen im Küchengerät mit Drehteller", "WLAN im Haus"],
  Infrarotstrahlung: ["Fernbedienung des Fernsehers", "Wärmebildkamera", "Ohrthermometer"],
  "sichtbares Licht": ["Ampelsignal", "Foto mit einer normalen Kamera", "Beleuchtung eines Zimmers"],
  "UV-Strahlung": ["Prüfen von Geldscheinen mit Leuchtfarben", "Entkeimen von Trinkwasser", "Bräunen im Solarium"],
  "Röntgenstrahlung": ["Aufnahme eines gebrochenen Arms", "Durchleuchten von Gepäck", "Untersuchen der Struktur eines Kristalls"],
  Gammastrahlung: ["Bestrahlen eines Tumors mit Strahlung aus Atomkernen", "Sterilisieren von Spritzen mit Cobalt-60", "Prüfen von Schweißnähten mit einer Cobalt-60-Quelle"],
};

const em1: Gen = (rng) => {
  const nach = pick(rng, ["Frequenz", "Wellenlänge"] as const);
  const gew: Bereich[] = ["sichtbares Licht", ...pickN(rng, BEREICHE.filter((b) => b !== "sichtbares Licht"), 4)];
  // BEREICHE steigt in der Frequenz; bei Wellenlänge dreht sich die Reihenfolge
  const items = BEREICHE.filter((b) => gew.includes(b));
  const richtig = nach === "Frequenz" ? [...items] : [...items].reverse();
  return {
    context: nach,
    intro: [],
    steps: [step(`Ordne die Strahlungsarten nach ihrer ${nach}.`,
      [ordnen(rng, richtig, nach === "Frequenz" ? "von der kleinsten zur größten Frequenz" : "von der kleinsten zur größten Wellenlänge")],
      "Fange mit dem sichtbaren Licht oder einer Strahlung an, die du kennst, und überlege, wie energiereich die anderen sind.",
      `Die Frequenz steigt von den Radiowellen über Mikrowellen, Infrarot, sichtbares Licht, UV und Röntgen bis zur Gammastrahlung. Die Wellenlänge sinkt dabei. Hier:\n${richtig.join("\n")}`),
    frageSchritt(rng, {
      f: "Was haben alle Strahlungsarten des elektromagnetischen Spektrums im Vakuum gemeinsam?",
      r: "Sie breiten sich gleich schnell aus.",
      w: [
        { text: "Sie haben die gleiche Wellenlänge.", grund: "Die Wellenlänge unterscheidet die Bereiche gerade." },
        { text: "Sie brauchen alle Luft, um sich überhaupt ausbreiten zu können.", grund: "Sonnenlicht kommt durch den leeren Weltraum zu uns." },
        { text: "Sie haben die gleiche Frequenz.", grund: "Die Frequenz ist je Bereich verschieden." },
      ],
      h: "Denke an das Licht der Sterne und an Funkwellen aus dem Weltraum.",
      e: "Im Vakuum laufen alle elektromagnetischen Wellen mit $c = 3{,}00\\cdot 10^{8}\\,\\mathsf{m/s}$. Deshalb ist $\\lambda = \\frac{c}{f}$.",
    })],
  };
};

const FARBEN = [
  { n: "violett", l: 420 }, { n: "violett", l: 440 }, { n: "blau", l: 470 }, { n: "grün", l: 520 }, { n: "grün", l: 540 }, { n: "gelb", l: 580 }, { n: "rot", l: 650 }, { n: "rot", l: 700 },
];

const em2: Gen = (rng) => {
  const vier = pickN(rng, BEREICHE, 4);
  const paare = vier.map((b) => ({ b, l: pick(rng, LAENGEN[b]) }));
  const extra = pick(rng, BEREICHE.filter((b) => !vier.includes(b)));
  const zu = step("Ordne jeder Wellenlänge den Bereich des Spektrums zu.",
    [zuordnen(rng, paare.map((p) => ({ links: `λ = ${p.l}`, rechts: p.b, grund: "Vergleiche mit dem sichtbaren Licht: Es liegt zwischen etwa 400 und 750 Nanometern." })), [extra])],
    "Das sichtbare Licht liegt zwischen etwa 400 und 750 Nanometern. Was ist kürzer, was ist länger?",
    paare.map((p) => `λ = ${p.l}: ${p.b}`).join("\n"));
  const farbe = pick(rng, FARBEN);
  const f = 3e8 / (farbe.l * 1e-9);
  const rechnen = step(`Licht hat die Wellenlänge ${sg(farbe.l, "nm", "λ")}. Berechne seine Frequenz. Es gilt ${sg(3e8, "m/s", "c")}.`,
    [groesse(f / 1e12, "THz", "$f =$", ["THz", "GHz", "Hz", "nm"], [{ value: (3e8 / (farbe.l * 1e-6)) / 1e12, message: "Ein Nanometer sind $10^{-9}$ Meter, nicht $10^{-6}$." }], 0.02)],
    "Wie hängen Frequenz, Wellenlänge und Ausbreitungsgeschwindigkeit zusammen? Ein Nanometer sind $10^{-9}$ Meter.",
    `$f = \\frac{c}{\\lambda}$ ergibt ${sg(f / 1e12, "THz", "f")}.`);
  const farbSchritt = frageSchritt(rng, {
    f: `Welche Farbe hat Licht der Wellenlänge ${farbe.l} nm?`,
    r: farbe.n,
    w: pickN(rng, ["violett", "blau", "grün", "gelb", "rot"].filter((x) => x !== farbe.n), 3).map((t) => ({ text: t, grund: "Merke dir die Reihenfolge im Regenbogen und welches Ende die kurzen Wellenlängen hat." })),
    h: "Kurze Wellenlängen liegen am violetten Ende, lange am roten.",
    e: `${farbe.l} nm gehört zu ${farbe.n}.`,
  });
  return { context: "Wellenlänge", intro: [], steps: [zu, rechnen, farbSchritt] };
};

/** Warum gerade diese Strahlung? Je Bereich eine Anwendung mit Begründung */
const WARUM: Partial<Record<Bereich, { f: string; r: string; w: { text: string; grund: string }[]; h: string; e: string }>> = {
  "Röntgenstrahlung": {
    f: "Warum nimmt man für die Aufnahme eines gebrochenen Arms Röntgenstrahlung statt sichtbarem Licht?",
    r: "Sie durchdringt Weichteile und wird im Knochen stärker abgeschwächt.",
    w: [
      { text: "Sie ist schneller als Licht und kommt deshalb durch den Arm.", grund: "Im Vakuum sind alle elektromagnetischen Wellen gleich schnell." },
      { text: "Sie hat eine größere Wellenlänge und läuft so um den Knochen herum.", grund: "Vergleiche die Wellenlängen: Liegt Röntgenstrahlung über oder unter dem sichtbaren Licht?" },
      { text: "Sie hat sehr wenig Energie und kann dem Gewebe deshalb nicht schaden.", grund: "Röntgenstrahlung ist ionisierend. Was folgt daraus für die Energie?" },
    ],
    h: "Wie muss sich die Strahlung in Muskeln und Knochen verhalten, damit ein Bild entsteht?",
    e: "Die Strahlung durchdringt den Körper, Knochen schwächen sie stärker ab als Weichteile. So entsteht das Bild.",
  },
  "UV-Strahlung": {
    f: "Warum kann UV-Strahlung Trinkwasser entkeimen, sichtbares Licht aber kaum?",
    r: "Sie hat eine höhere Frequenz und überträgt genug Energie, um Erbgut zu schädigen.",
    w: [
      { text: "Sie breitet sich im Wasser viel schneller aus als sichtbares Licht.", grund: "Die Geschwindigkeit tötet keine Keime. Was unterscheidet UV sonst vom Licht?" },
      { text: "Sie hat eine größere Wellenlänge und erreicht so jeden Keim.", grund: "UV liegt auf der kurzwelligen Seite des sichtbaren Lichts." },
      { text: "Sie bringt das Wasser zum Kochen, sichtbares Licht nicht.", grund: "Entkeimungslampen machen das Wasser nicht heiß." },
    ],
    h: "Welche Größe wächst, wenn die Wellenlänge kleiner wird?",
    e: "Kürzere Wellenlänge heißt höhere Frequenz und mehr Energie je Lichtquant. Das reicht, um das Erbgut von Keimen zu schädigen.",
  },
  Radiowellen: {
    f: "Warum empfängt man Langwellensender auch hinter einem Berg?",
    r: "Die große Wellenlänge wird an Hindernissen stark gebeugt.",
    w: [
      { text: "Die Wellen gehen ungeschwächt mitten durch das Gestein.", grund: "Ein ganzer Berg schwächt auch Radiowellen. Wie kommt die Welle sonst dorthin?" },
      { text: "Die Wellen laufen schneller als Licht um die Erde.", grund: "Alle elektromagnetischen Wellen sind im Vakuum gleich schnell." },
      { text: "Die besonders hohe Frequenz lenkt die Wellen zum Boden.", grund: "Langwellen haben unter den genannten Bereichen die niedrigste Frequenz." },
    ],
    h: "Vergleiche die Wellenlänge mit der Größe des Hindernisses.",
    e: "Ist die Wellenlänge groß, wird die Welle stark gebeugt und gelangt auch in den Schatten des Hindernisses.",
  },
  Infrarotstrahlung: {
    f: "Warum sieht eine Wärmebildkamera Menschen auch im Dunkeln?",
    r: "Körper dieser Temperatur senden selbst vor allem Infrarotstrahlung aus.",
    w: [
      { text: "Die Kamera beleuchtet die Menschen mit sichtbarem Licht.", grund: "Dann wäre es nicht mehr dunkel. Woher kommt die Strahlung?" },
      { text: "Menschen senden vor allem Röntgenstrahlung aus.", grund: "So energiereiche Strahlung entsteht nicht bei Körpertemperatur." },
      { text: "Die Kamera verstärkt das Sternenlicht, das Menschen verschlucken.", grund: "Auch in einem völlig dunklen Raum liefert die Wärmebildkamera ein Bild." },
    ],
    h: "Wer ist bei der Aufnahme die Strahlungsquelle?",
    e: "Jeder warme Körper strahlt. Bei etwa 37 °C liegt diese Strahlung im Infraroten.",
  },
  Mikrowellen: {
    f: "Warum erwärmt das Küchengerät mit Drehteller vor allem wasserhaltige Speisen?",
    r: "Das rasch wechselnde Feld bewegt die Wassermoleküle hin und her.",
    w: [
      { text: "Die Strahlung ist ionisierend und zerlegt die Wassermoleküle.", grund: "Mikrowellen haben dafür viel zu wenig Energie je Quant." },
      { text: "Wasser wirft die Strahlung vollständig zurück und wird dabei heiß.", grund: "Was zurückgeworfen wird, gibt seine Energie nicht ab." },
      { text: "Die Strahlung macht das Wasser radioaktiv, dadurch heizt es sich auf.", grund: "Mikrowellen verändern keine Atomkerne." },
    ],
    h: "Wassermoleküle haben eine positive und eine negative Seite. Was macht ein Wechselfeld damit?",
    e: "Die Wassermoleküle sind Dipole und folgen dem Wechselfeld. Dabei wird Energie als Wärme abgegeben.",
  },
  Gammastrahlung: {
    f: "Warum prüft man dicke Stahlnähte mit Gammastrahlung und nicht mit sichtbarem Licht?",
    r: "Die energiereiche Strahlung durchdringt auch dicken Stahl.",
    w: [
      { text: "Stahl verschluckt Gammastrahlung vollständig, so wird die Naht sichtbar.", grund: "Käme hinter dem Stahl nichts an, gäbe es kein Bild von der Naht." },
      { text: "Gammastrahlung hat eine besonders große Wellenlänge.", grund: "Am Gamma-Ende des Spektrums sind die Wellenlängen am kleinsten." },
      { text: "Gammastrahlung erwärmt Risse, sodass man sie glühen sieht.", grund: "Bei der Prüfung wird gemessen, was durch den Stahl hindurchkommt." },
    ],
    h: "Was muss die Strahlung können, damit man ins Innere schauen kann?",
    e: "Gammastrahlung durchdringt Stahl. An Fehlstellen wird sie weniger geschwächt, das sieht man auf dem Film.",
  },
};

const em3: Gen = (rng) => {
  const vier = pickN(rng, BEREICHE, 4);
  const paare = vier.map((b) => ({ b, a: pick(rng, ANWENDUNGEN[b]) }));
  const extra = pick(rng, BEREICHE.filter((b) => !vier.includes(b)));
  const zu = step("Welcher Bereich des Spektrums steckt hinter der Anwendung? Ordne zu.",
    [zuordnen(rng, paare.map((p) => ({ links: p.a, rechts: p.b, grund: "Überlege, ob die Anwendung Stoffe durchdringen, erwärmen oder Informationen über weite Strecken senden soll." })), [extra])],
    "Frage bei jeder Anwendung: Muss die Strahlung etwas durchdringen, erwärmen, übertragen oder sichtbar sein?",
    paare.map((p) => `${p.a}: ${p.b}`).join("\n"));
  const dienst = pick(rng, [
    { n: "Ein WLAN-Netz", f: 2.4, u: "GHz", b: "Mikrowellen" }, { n: "Ein WLAN-Netz", f: 5.2, u: "GHz", b: "Mikrowellen" },
    { n: "Ein UKW-Sender", f: 100, u: "MHz", b: "Radiowellen" }, { n: "Ein UKW-Sender", f: 88, u: "MHz", b: "Radiowellen" },
    { n: "Ein Mobilfunkmast", f: 900, u: "MHz", b: "Radiowellen" }, { n: "Ein Satellitensender", f: 12, u: "GHz", b: "Mikrowellen" },
    { n: "Ein Radargerät", f: 10, u: "GHz", b: "Mikrowellen" }, { n: "Ein Langwellensender", f: 200, u: "kHz", b: "Radiowellen" },
  ]);
  const faktor = dienst.u === "GHz" ? 1e9 : dienst.u === "MHz" ? 1e6 : 1e3;
  const lam = 3e8 / (dienst.f * faktor);
  const einheit = lam < 1 ? "cm" : "m";
  const wert = einheit === "cm" ? lam * 100 : lam;
  const rechnen = step(`${dienst.n} sendet mit ${sg(dienst.f, dienst.u, "f")}. Berechne die Wellenlänge. Es gilt ${sg(3e8, "m/s", "c")}.`,
    [groesse(wert, einheit, "$\\lambda =$", ["m", "cm", "mm", "Hz"], [{ value: 1 / lam, message: "Hast du Frequenz durch Geschwindigkeit geteilt? Die Geschwindigkeit steht oben." }], 0.02)],
    "Teile die Ausbreitungsgeschwindigkeit durch die Frequenz. Schreibe die Frequenz in Hertz.",
    `$\\lambda = \\frac{c}{f}$ ergibt ${sg(wert, einheit, "λ")}.`);
  const bereich = pick(rng, vier.filter((b) => WARUM[b]));
  const warum = frageSchritt(rng, WARUM[bereich]!);
  return { context: "Anwendung", intro: [], steps: [zu, rechnen, warum] };
};

// ===========================================================================
// 5.6 Polarisation

const pol1: Gen = (rng) => {
  const a1 = pick(rng, [30, 45, 60, 120, 135, 150]);
  const stellen = shuffled(rng, [
    { a2: a1, wie: 0 },
    { a2: (a1 + pick(rng, [30, 45, 135, 150])) % 180, wie: 1 },
    { a2: (a1 + 90) % 180, wie: 2 },
  ]);
  const antworten = ["volle Helligkeit", "abgeschwächt", "dunkel"]; // in jeder Zeile gleiche Reihenfolge
  const grund = "Vergleiche den Winkel zwischen den Durchlassrichtungen: parallel, schräg oder senkrecht?";
  const table = tabelle(["Stellung von Filter 2", "Hinter Filter 2"], stellen.map((g) => [[`${g.a2}°`], [{
    gap: "select" as const, options: antworten, answer: g.wie,
    mistakes: antworten.flatMap((_, option) => (option === g.wie ? [] : [{ option, message: grund }])),
  }]]));
  const hellDunkel = step("Wie hell ist es hinter dem zweiten Filter?",
    [table],
    "Rechne für jede Zeile den Winkel zwischen den beiden Durchlassrichtungen aus.",
    "Parallele Durchlassrichtungen lassen alles durch, senkrechte nichts. Bei schräger Stellung kommt ein Teil des Lichts durch.");
  const b1 = pick(rng, [20, 70, 110, 160]);
  const dunkel = (b1 + 90) % 180;
  const winkel = step(`Jetzt wird Filter 1 auf ${b1}° gedreht. Bei welcher Stellung von Filter 2 (0° bis 180°) ist es dunkel?`,
    [{ t: "text", parts: ["Filter 2 steht auf ", { gap: "number", answer: dunkel, unit: "°", tolerance: 1, mistakes: [
      { value: b1, message: "So stehen die Filter parallel. Wann kommt am meisten durch?" },
      { value: 90, message: "Das ist der Winkel zwischen den beiden Filtern. Gefragt ist die Stellung von Filter 2." },
    ] }] }],
    "Welcher Unterschied zur Richtung von Filter 1 führt zur Auslöschung?",
    `Senkrecht zu ${b1}° steht die Richtung ${dunkel}°.`);
  const art = frageSchritt(rng, {
    f: "Warum lässt sich Licht mit zwei Filtern auslöschen, Schall in Luft aber nicht?",
    r: "Licht ist eine Transversalwelle, Schall in Luft eine Longitudinalwelle.",
    w: [
      { text: "Licht ist eine Longitudinalwelle, Schall in Luft dagegen eine Transversalwelle.", grund: "Bei Longitudinalwellen gibt es keine Schwingungsrichtung quer zur Ausbreitung." },
      { text: "Schall ist viel langsamer als das Licht.", grund: "Die Geschwindigkeit hat nichts mit der Schwingungsrichtung zu tun." },
      { text: "Schall ist eine mechanische Welle ohne Wellenlänge.", grund: "Schall hat eine Wellenlänge. Es kommt auf die Richtung der Schwingung an." },
    ],
    h: "In welcher Richtung schwingt die Welle im Vergleich zur Ausbreitung?",
    e: "Nur eine Transversalwelle schwingt quer zur Ausbreitung. Dann kann ein Filter eine Schwingungsrichtung herausgreifen.",
  });
  return { context: `${a1}`, intro: intro(`Unpolarisiertes Licht trifft auf Filter 1, dessen Durchlassrichtung bei ${a1}° liegt. Dahinter steht Filter 2.`), steps: [hellDunkel, winkel, art] };
};

const pol2: Gen = (rng) => {
  const I0 = pick(rng, [40, 80, 120, 160, 200]);
  const phis = pick(rng, [[0, 45, 90, 135], [0, 30, 60, 90], [0, 60, 90, 120], [30, 45, 90, 150], [0, 45, 90, 180]]);
  const wert = (w: number) => Math.round(I0 * Math.cos((w * Math.PI) / 180) ** 2 * 1e6) / 1e6;
  const anteilP = (w: number) => Math.round(100 * Math.cos((w * Math.PI) / 180) ** 2);
  const diagramm: Content = {
    t: "coord", xMin: 0, xMax: 180, yMin: 0, yMax: 125, xStep: 15, yStep: 25, xLabelEvery: 30, yLabelEvery: 25, xLabel: "φ in Grad", yLabel: "Anteil von I₀ in %",
    place: phis.map((w) => punkt(`φ = ${w}°`, [w, anteilP(w)], { mistakes: [{ at: [w, rund(100 * Math.abs(Math.cos((w * Math.PI) / 180)), 3)] as Pt, message: "Hast du den Kosinus auch quadriert?" }].map((m) => ({ ...m, at: [m.at[0], Math.round(m.at[1] / 25) * 25] as Pt })).filter((m) => Math.abs(m.at[1] - anteilP(w)) > 1) })),
  };
  const zeichnen = step("Wie viel Prozent von $I_0$ kommen hinter dem Analysator an? Trage die Punkte ins Diagramm ein.",
    [diagramm],
    "Die Intensität folgt dem Quadrat des Kosinus. Setze nacheinander die Winkel ein.",
    phis.map((w) => `φ = ${w}°: ${anteilP(w)} %`).join(", ") + ".");
  const phi = pick(rng, [20, 25, 35, 40, 50, 65, 70, 75]);
  const Ix = wert(phi);
  const rechnen = step(`Berechne die Intensität $I$ für $\\varphi = ${phi}^{\\circ}$ in $\\mathsf{mW/m^{2}}$.`,
    [{ t: "text", parts: ["$I =$ ", { gap: "number", answer: rund(Ix, 3), decimal: true, tolerance: rund(Ix * 0.02, 2), mistakes: [{ value: rund(I0 * Math.cos((phi * Math.PI) / 180), 3), message: "Hast du den Kosinus auch quadriert?" }, { value: rund(I0 * Math.sin((phi * Math.PI) / 180) ** 2, 3), message: "Hast du den Sinus statt des Kosinus genommen?" }] }] }],
    "Setze den Winkel in das Malus-Gesetz ein. Achte darauf, dass dein Rechner in Grad arbeitet.",
    `$I = I_0 \\cdot \\cos(\\varphi)^{2}$ mit $I_0 = ${I0}\\,\\mathsf{mW/m^{2}}$ ergibt etwa $${de(rund(Ix, 3)).replace(",", "{,}")}\\,\\mathsf{mW/m^{2}}$.`);
  const teil = pick(rng, [{ t: "drei Viertel", w: 30, p: 0.75 }, { t: "die Hälfte", w: 45, p: 0.5 }, { t: "ein Viertel", w: 60, p: 0.25 }]
    .filter((x) => !phis.includes(x.w) && !phis.includes(180 - x.w)));
  const umkehr = step(`Bei welchem Winkel zwischen 0° und 90° kommt noch ${teil.t} von $I_0$ durch?`,
    [{ t: "text", parts: ["$\\varphi =$ ", { gap: "number", answer: teil.w, decimal: true, unit: "°", tolerance: 1, mistakes: [{ value: rund((Math.acos(teil.p) * 180) / Math.PI, 3), message: "Du hast den Arkuskosinus ohne Wurzel berechnet. Die Intensität ist das Quadrat des Kosinus." }].filter((m) => Math.abs(m.value - teil.w) > 1) }] }],
    "Zuerst Wurzel ziehen, dann den Winkel zum Kosinuswert suchen.",
    `$\\cos(\\varphi)^{2} = ${de(teil.p).replace(",", "{,}")}$ liefert $\\varphi = ${teil.w}^{\\circ}$.`);
  return { context: `${I0}`, intro: intro(`Polarisiertes Licht trifft auf einen Analysator. Ohne Analysator ist die Intensität $I_0 = ${I0}\\,\\mathsf{mW/m^{2}}$, $\\varphi$ ist der Winkel zwischen Schwingungsrichtung und Durchlassrichtung.`), steps: [zeichnen, rechnen, umkehr] };
};

const pol3: Gen = (rng) => {
  const a0 = pick(rng, [0, 15, 30, 45, 60, 75]);
  // Länge von E₁ und Winkel so gekoppelt, dass E₂ und E₃ sich um mehr als die Längentoleranz unterscheiden
  const [E0, th] = pick(rng, [[6, 45], [8, 30], [8, 45], [10, 30], [10, 45], [10, 60]] as Pt[]) as Pt;
  const rad = (g: number) => (g * Math.PI) / 180;
  const E2 = E0 * Math.cos(rad(th)), E3 = E2 * Math.sin(rad(th));
  const v1 = zeigerVektor(E0, a0), v2 = zeigerVektor(E2, a0 + th), v3 = zeigerVektor(E3, a0 + 90);
  type Zeiger = Extract<Content, { t: "zeiger" }>;
  const zeichnung = (pfeile: NonNullable<Zeiger["szene"]["pfeile"]>, ziel: NonNullable<Zeiger["draw"]>["ziele"][number], fehler: NonNullable<NonNullable<Zeiger["draw"]>["fehler"]>): Content => ({
    t: "zeiger",
    szene: { radius: E0 + 1, pfeile, skala: 30, snap: 0.25, snapWinkel: 15 },
    draw: { gap: "zeiger", ziele: [ziel], fehler },
  });
  const zeigen2 = step(`Zeichne den Zeiger $E_2$ der Feldstärke hinter Filter 2 (Richtung ${a0 + th}°).`,
    [zeichnung([{ name: "E₁", von: [0, 0], dx: v1[0], dy: v1[1], farbe: 1 }], { name: "E₂", von: [0, 0], dx: v2[0], dy: v2[1], fest: true }, [
      { pfeil: 0, dx: zeigerVektor(E0, a0 + th)[0], dy: zeigerVektor(E0, a0 + th)[1], message: "Ein Filter lässt nur den Anteil in seiner Richtung durch. Wie lang ist die Projektion von E₁?" },
    ])],
    "Ein Filter behält nur den Anteil des Zeigers, der in seine Richtung zeigt. Fälle von der Spitze das Lot auf diese Richtung.",
    `$E_2 = E_1 \\cdot \\cos(${th}^{\\circ})$, das sind ${de(rund(E2, 3))} Kästchen.`);
  const zeigen3 = step(`Zeichne den Zeiger $E_3$ hinter Filter 3 (Richtung ${a0 + 90}°).`,
    [zeichnung([{ name: "E₁", von: [0, 0], dx: v1[0], dy: v1[1], farbe: 1 }, { name: "E₂", von: [0, 0], dx: v2[0], dy: v2[1], farbe: 2 }], { name: "E₃", von: [0, 0], dx: v3[0], dy: v3[1], fest: true }, [
      { pfeil: 0, dx: zeigerVektor(E2, a0 + 90)[0], dy: zeigerVektor(E2, a0 + 90)[1], message: "Auch das dritte Filter lässt nur einen Teil durch. Projiziere E₂ auf seine Richtung." },
      { pfeil: 0, dx: zeigerVektor(E0, a0 + 90)[0], dy: zeigerVektor(E0, a0 + 90)[1], message: "Projiziere nicht E₁, sondern E₂: Das mittlere Filter steht dazwischen." },
    ])],
    "Bei Filter 3 kommt nur noch an, was hinter Filter 2 übrig ist. Projiziere diesen Zeiger.",
    `$E_3 = E_2 \\cdot \\cos(${90 - th}^{\\circ})$, das sind ${de(rund(E3, 3))} Kästchen.`);
  const anteil = (E3 / E0) ** 2 * 100;
  const rechnen = step("Welcher Anteil der Intensität $I_1$ hinter Filter 1 kommt hinter Filter 3 an? Rechne mit den Winkeln zwischen den Filtern.",
    [{ t: "text", parts: ["$\\frac{I_3}{I_1} =$ ", { gap: "number", answer: rund(anteil, 3), decimal: true, unit: "%", tolerance: 2, mistakes: [{ value: rund((E3 / E0) * 100, 3), message: "Die Intensität ist das Quadrat der Amplitude, nicht die Amplitude selbst." }].filter((m) => Math.abs(m.value - anteil) > 3) }] }],
    "Wie entsteht $E_3$ aus $E_1$ durch zwei Projektionen nacheinander? Die Intensität ist proportional zum Quadrat der Zeigerlänge.",
    `$\\frac{E_3}{E_1} = \\cos(${th}^{\\circ}) \\cdot \\cos(${90 - th}^{\\circ})$\n$\\frac{I_3}{I_1} = \\left(\\frac{E_3}{E_1}\\right)^{2} \\approx ${de(anteil).replace(",", "{,}")}\\,\\%$.`);
  const art = pick(rng, th === 45 ? ["hell", "anteil"] as const : ["hell", "zweite", "anteil"] as const);
  const stellung = (answer: number, mistakes: { value: number; message: string }[]): Content => ({ t: "text", parts: ["Filter 2 steht auf ", { gap: "number", answer, unit: "°", tolerance: 1, mistakes: mistakes.filter((m, i) => Math.abs(m.value - answer) > 1 && mistakes.findIndex((n) => n.value === m.value) === i) }] });
  let weiter;
  if (art === "hell") {
    weiter = step(`Nun wird nur das mittlere Filter gedreht. Bei welcher Stellung zwischen ${a0}° und ${a0 + 90}° kommt hinter Filter 3 am meisten Licht an?`,
      [stellung(a0 + 45, [
        { value: a0, message: "Dann stehen Filter 1 und Filter 2 parallel. Was lässt Filter 3 davon durch?" },
        { value: a0 + 90, message: "Dann steht Filter 2 senkrecht zu Filter 1. Was kommt schon dort an?" },
        ...(a0 ? [{ value: 45, message: "Das ist der Winkel zu Filter 1. Gefragt ist die Stellung." }] : []),
      ])],
      "Beide Projektionen zählen: von Filter 1 auf Filter 2 und von Filter 2 auf Filter 3. Wann ist das Produkt am größten?",
      `$E_3 = E_1 \\cdot \\cos(\\beta) \\cdot \\sin(\\beta)$ ist für den Winkel $\\beta = 45^{\\circ}$ zu Filter 1 am größten, also bei der Stellung ${a0 + 45}°.`);
  } else if (art === "zweite") {
    weiter = step(`Filter 2 steht auf ${a0 + th}°. Bei einer zweiten Stellung zwischen ${a0}° und ${a0 + 90}° kommt hinter Filter 3 genauso viel Licht an. Welche ist das?`,
      [stellung(a0 + 90 - th, [
        { value: a0 + th, message: "Das ist die Stellung von eben. Gesucht ist eine andere." },
        ...(a0 ? [{ value: 90 - th, message: "Das ist ein Winkel zu Filter 1. Gefragt ist die Stellung." }] : []),
      ])],
      "Die Länge von $E_3$ hängt von zwei Winkeln ab: zu Filter 1 und zu Filter 3. Was passiert, wenn du die beiden tauschst?",
      `$E_3 = E_1 \\cdot \\cos(\\beta) \\cdot \\sin(\\beta)$ bleibt gleich, wenn man $\\beta$ durch $90^{\\circ} - \\beta$ ersetzt. Die zweite Stellung ist ${a0 + 90 - th}°.`);
  } else {
    const beta = pick(rng, [15, 30, 45, 60, 75].filter((w) => w !== th && w !== 90 - th));
    const neu = (Math.cos(rad(beta)) * Math.sin(rad(beta))) ** 2 * 100;
    weiter = step(`Nun wird nur Filter 2 auf ${a0 + beta}° gedreht. Welcher Anteil der Intensität $I_1$ kommt jetzt hinter Filter 3 an?`,
      [{ t: "text", parts: ["$\\frac{I_3}{I_1} =$ ", { gap: "number", answer: rund(neu, 3), decimal: true, unit: "%", tolerance: 0.6, mistakes: [
        { value: rund(Math.sqrt(neu / 100) * 100, 3), message: "Die Intensität ist das Quadrat der Amplitude, nicht die Amplitude selbst." },
        { value: rund(Math.cos(rad(beta)) ** 2 * 100, 3), message: "So viel kommt hinter Filter 2 an. Was lässt Filter 3 davon durch?" },
      ].filter((m, i, alle) => Math.abs(m.value - neu) > 1 && alle.findIndex((n) => Math.abs(n.value - m.value) < 0.6) === i) }] }],
      "Welchen Winkel bildet Filter 2 jetzt mit Filter 1, und welchen mit Filter 3?",
      `Filter 2 bildet ${beta}° mit Filter 1 und ${90 - beta}° mit Filter 3: $\\frac{I_3}{I_1} = \\cos(${beta}^{\\circ})^{2} \\cdot \\cos(${90 - beta}^{\\circ})^{2} \\approx ${de(neu).replace(",", "{,}")}\\,\\%$.`);
  }
  return { context: `${a0}-${E0}-${th}-${art}`, intro: intro(`Licht läuft durch drei Polarisationsfilter. Hinter Filter 1 (Richtung ${a0}°) ist der Zeiger $E_1$ der Feldstärke gezeichnet. Er ist ${E0} Kästchen lang.`), steps: [zeigen2, zeigen3, rechnen, weiter] };
};

export const welleBBlocks: BlockDef[] = [
  block("welle-stehend", stehend1, stehend2, stehend3),
  block("welle-ultraschall-lambda", ultra1, ultra2, ultra3),
  block("welle-phaenomene", phaen1, phaen2, phaen3),
  block("welle-huygens", huygens1, huygens2, huygens3),
  block("welle-em-spektrum", em1, em2, em3),
  block("welle-polarisation", pol1, pol2, pol3),
];
