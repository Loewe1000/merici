// Quantenobjekte, Paket B: Photonenmodell, einzelne Photonen am Doppelspalt, Mach-Zehnder-Interferometer (auch mit späterer Wahl),
// Zustand und Messung bei polarisiertem Licht, Unbestimmtheit. Vorhandene Formate: choice (auch mit Diagramm-Kärtchen), select,
// match, sort, number, groesse, table, coord, sketch, zeiger.
import type { BlockDef, Content, SketchItem, Step, ZeigerSzene } from "../types";
import { intro, ordnen, selectGap, step, tabelle, uMath, wahl, zahlGap, zahlText, rund, zuordnen, type Falsch } from "../physik/formatkit";
import { zeigerKette, zeigerVektor } from "../physik/zeigercheck";
import { block, between, pick, pickN, sci, sg, shuffled, type Gen } from "./jg12-kit";

const RAD = Math.PI / 180;
const H = 6.63e-34;
const C = 3.0e8;
const komma = (n: number, stellen = 4) => zahlText(n, stellen).replace(",", "{,}");
const satz = (...parts: Extract<Content, { t: "text" }>["parts"]): Content => ({ t: "text", parts });
const aufgabe = (intros: Content[], steps: Step[], context?: string) => ({ intro: intros, steps, ...(context ? { context } : {}) });
const groesse = (answer: number, unit: string, label: string, units: string[], relTolerance = 0.02, unitMode: "any" | "exact" = "any"): Content =>
  ({ t: "groesse", draw: { gap: "groesse", answer, unit, unitMode, relTolerance, label, units } });
const gr = (text: string, grund: string): Falsch => ({ text, grund });
/** Sehr große oder kleine Größe als Zahl mit einer Stelle vor dem Komma und Hochzahl (zwei Felder, App-Tastatur) */
function zehner(label: string, wert: number, unit: string, tol = 0.02): Content {
  const hoch = Math.floor(Math.log10(wert));
  const zahl = rund(wert / 10 ** hoch, 3);
  const stelle = "Schreibe die Zahl mit genau einer Stelle vor dem Komma. Passt dazu deine Hochzahl?";
  const zaehlen = "Prüfe die Hochzahl: Um wie viele Stellen verschiebst du das Komma?";
  return satz(`${label} `,
    zahlGap(zahl, { decimal: true, tolerance: rund(zahl * tol, 2), fehler: [{ wert: rund(zahl * 10, 3), frage: stelle }, { wert: rund(zahl / 10, 3), frage: stelle }] }),
    " · 10 hoch ",
    zahlGap(hoch, { signed: true, fehler: [{ wert: hoch - 1, frage: zaehlen }, { wert: hoch + 1, frage: zaehlen }] }),
    unit ? ` ${uMath(unit)}` : "");
}
const KOMMA_AUFTRAG = "Schreibe die Zahl mit einer Stelle vor dem Komma.";

// ---------------------------------------------------------------------------
// 7.4 Photonenmodell

/** Frequenzen mit Name der Strahlung; f in 10^14 Hz oder MHz */
const STRAHLER = [
  { name: "eines UKW-Senders", f: 100e6, anzeige: "MHz", wert: 100 },
  { name: "eines WLAN-Routers", f: 2.4e9, anzeige: "GHz", wert: 2.4 },
  { name: "eines Mikrowellenherds", f: 2.45e9, anzeige: "GHz", wert: 2.45 },
  { name: "einer Infrarot-Fernbedienung", f: 3.19e14, anzeige: "Hz", wert: 3.19e14 },
  { name: "eines roten Laserpointers", f: 4.62e14, anzeige: "Hz", wert: 4.62e14 },
  { name: "einer gelben Natriumdampflampe", f: 5.09e14, anzeige: "Hz", wert: 5.09e14 },
  { name: "eines grünen Lasers", f: 5.64e14, anzeige: "Hz", wert: 5.64e14 },
  { name: "einer blauen LED", f: 6.45e14, anzeige: "Hz", wert: 6.45e14 },
  { name: "einer UV-Lampe", f: 1.2e15, anzeige: "Hz", wert: 1.2e15 },
  { name: "einer Röntgenröhre", f: 3.0e18, anzeige: "Hz", wert: 3.0e18 },
  { name: "eines Mittelwellensenders", f: 1.0e6, anzeige: "MHz", wert: 1.0 },
  { name: "eines Funkgeräts", f: 446e6, anzeige: "MHz", wert: 446 },
  { name: "eines Mobilfunkmasts", f: 1.8e9, anzeige: "GHz", wert: 1.8 },
  { name: "eines Wetterradars", f: 5.6e9, anzeige: "GHz", wert: 5.6 },
  { name: "eines Satellitensenders", f: 1.2e10, anzeige: "GHz", wert: 12 },
  { name: "eines Wärmestrahlers", f: 3.0e13, anzeige: "Hz", wert: 3.0e13 },
  { name: "eines violetten Lasers", f: 7.41e14, anzeige: "Hz", wert: 7.41e14 },
  { name: "eines radioaktiven Präparats", f: 1.6e20, anzeige: "Hz", wert: 1.6e20 },
] as const;

const photon1: Gen = (rng) => {
  const s = pick(rng, STRAHLER);
  const Ew = rund(H * s.f, 3);
  const k = pick(rng, [2, 3, 4, 10]);
  const hz = s.anzeige === "Hz" ? "" : "Rechne die Frequenz zuerst in Hertz um. ";
  const vergleich = step(`Eine zweite Strahlung hat die ${k}-fache Frequenz. Wie groß ist die Energie eines ihrer Photonen im Vergleich?`, [wahl(rng, `${k}-mal so groß`, [
    gr(`$\\frac{1}{${k}}$ so groß`, "Gehört zur höheren Frequenz mehr oder weniger Energie je Photon?"),
    gr(`${k * k}-mal so groß`, "Kommt die Frequenz in der Formel im Quadrat vor?"),
    gr("genauso groß", "Welche Größe in der Formel ändert sich, und welche bleibt fest?"),
  ])], "Wie hängt die Energie eines Photons von der Frequenz ab?", `$E = h\\cdot f$: Zur ${k}-fachen Frequenz gehört die ${k}-fache Energie.`);
  if (rng() < 0.5) {
    return aufgabe(intro(`Die Strahlung ${s.name} hat die Frequenz ${sg(s.wert, s.anzeige, "f")}. Es gilt ${sg(H, "J*s", "h")}.`), [
      step(`Berechne die Energie eines Photons. ${KOMMA_AUFTRAG}`, [zehner("$E =$", Ew, "J")], `${hz}Wie hängt die Energie eines Photons mit der Frequenz zusammen?`, `$E = h\\cdot f \\approx ${sg(Ew, "J").slice(1, -1)}$`),
      vergleich,
    ]);
  }
  const f = Ew / H;
  return aufgabe(intro(`Ein Photon der Strahlung ${s.name} hat die Energie ${sg(Ew, "J", "E")}. Es gilt ${sg(H, "J*s", "h")}.`), [
    step(`Welche Frequenz hat die Strahlung? ${KOMMA_AUFTRAG}`, [zehner("$f =$", f, "Hz")], "Stelle die Gleichung für die Energie eines Photons nach der Frequenz um.", `$f = \\frac{E}{h} \\approx ${sg(f, "Hz").slice(1, -1)}$`),
    vergleich,
  ]);
};

const QUELLEN = [
  { was: "Ein Laserpointer", P: [0.5, 1, 2], pe: "mW", lambda: 650 },
  { was: "Ein grüner Laser", P: [2, 5, 10], pe: "mW", lambda: 532 },
  { was: "Eine rote LED", P: [10, 20, 30], pe: "mW", lambda: 625 },
  { was: "Eine blaue LED", P: [15, 25, 40], pe: "mW", lambda: 465 },
  { was: "Eine Natriumdampflampe", P: [2, 5, 10], pe: "W", lambda: 589 },
  { was: "Eine UV-LED", P: [20, 50, 80], pe: "mW", lambda: 365 },
  { was: "Eine Infrarot-Leuchtdiode", P: [5, 10, 20], pe: "mW", lambda: 940 },
  { was: "Ein violetter Laser", P: [50, 100, 200], pe: "mW", lambda: 405 },
  { was: "Eine Handy-Taschenlampe (nur das sichtbare Licht, mittlere Wellenlänge)", P: [0.2, 0.3, 0.5], pe: "W", lambda: 550 },
] as const;

const photon2: Gen = (rng) => {
  const q = pick(rng, QUELLEN);
  const Pa = pick<number>(rng, q.P);
  const P = q.pe === "mW" ? Pa / 1000 : Pa;
  const Ew = rund((H * C) / (q.lambda * 1e-9), 4);
  const N = P / Ew;
  const rot = q.lambda > 560;
  const andere = rot ? "blaues" : "rotes";
  const mehr = rot ? "weniger" : "mehr";
  return aufgabe(intro(`${q.was} gibt ${sg(Pa, q.pe, "P")} als Licht mit ${sg(q.lambda, "nm", "λ")} ab. Es gilt ${sg(H, "J*s", "h")} und ${sg(C, "m/s", "c")}.`), [
    step(`Welche Energie hat ein Photon dieses Lichtes? ${KOMMA_AUFTRAG}`, [zehner("$E =$", Ew, "J")], "Aus der Wellenlänge und der Lichtgeschwindigkeit bekommst du zuerst die Frequenz.", `$E = h\\cdot\\frac{c}{\\lambda} \\approx ${sg(Ew, "J").slice(1, -1)}$`),
    step(`Wie viele Photonen verlassen die Quelle in jeder Sekunde? ${KOMMA_AUFTRAG}`, [zehner("$N =$", N, "", 0.02)], "Die Leistung sagt, wie viel Energie je Sekunde abgegeben wird. Wie viele Photonenenergien passen hinein?", `$N = \\frac{P\\cdot 1\\,\\mathsf{s}}{E} \\approx ${sci(N)}$`),
    step(`Eine zweite Quelle gibt bei gleicher Leistung ${andere} Licht ab. Wie viele Photonen verlassen sie je Sekunde im Vergleich?`, [wahl(rng, `${mehr} Photonen`, [
      gr(`${rot ? "mehr" : "weniger"} Photonen`, `Ist ein Photon des ${rot ? "blauen" : "roten"} Lichts energiereicher oder ärmer als hier?`),
      gr("gleich viele Photonen", "Die Leistung ist gleich, aber ändert sich die Energie je Photon mit der Farbe?"),
    ])], "Gleiche Energie je Sekunde wird auf Photonen verteilt. Wie ändert sich die Energie eines Photons mit der Wellenlänge?", rot ? "Blaues Licht hat die kürzere Wellenlänge, jedes Photon mehr Energie. Also braucht es weniger Photonen." : "Rotes Licht hat die längere Wellenlänge, jedes Photon weniger Energie. Also braucht es mehr Photonen."),
  ]);
};

const WELLEN = [
  { was: "tiefrotem Licht", lambda: 700 }, { was: "rotem Laserlicht", lambda: 650 }, { was: "gelbem Natriumlicht", lambda: 589 },
  { was: "grünem Laserlicht", lambda: 532 }, { was: "blauem Licht", lambda: 470 }, { was: "violettem Licht", lambda: 405 },
  { was: "UV-Licht", lambda: 365 }, { was: "UV-Licht einer Entkeimungslampe", lambda: 254 }, { was: "infrarotem Licht", lambda: 940 },
  { was: "ultraviolettem Licht eines Wasserstoffatoms", lambda: 122 }, { was: "rotem LED-Licht", lambda: 625 }, { was: "orangem Licht", lambda: 600 },
  { was: "türkisem Licht", lambda: 495 }, { was: "der grünen Quecksilberlinie", lambda: 546 }, { was: "der blauen Quecksilberlinie", lambda: 436 },
  { was: "Infrarotlicht in einem Glasfaserkabel", lambda: 1550 }, { was: "dem Licht eines Kohlendioxidlasers", lambda: 10600 },
  { was: "Infrarotlicht einer Fernbedienung", lambda: 950 }, { was: "der roten Wasserstofflinie", lambda: 656 }, { was: "der blaugrünen Wasserstofflinie", lambda: 486 },
] as const;

const photon3: Gen = (rng) => {
  const w = pick(rng, WELLEN);
  const EJ = (H * C) / (w.lambda * 1e-9);
  const EeV = rund(EJ / 1.6e-19, 3);
  const p = H / (w.lambda * 1e-9);
  const [faktor, wort, mal, kehr] = pick(rng, [[2, "halbiert", "verdoppeln", "halbieren"], [3, "gedrittelt", "verdreifachen", "dritteln"], [4, "geviertelt", "vervierfachen", "vierteln"]] as const);
  return aufgabe(intro(`Ein Photon gehört zu ${w.was} mit ${sg(w.lambda, "nm", "λ")}. Es gilt ${sg(H, "J*s", "h")}, ${sg(C, "m/s", "c")} und $1\\,\\mathsf{eV} = 1{,}60\\cdot 10^{-19}\\,\\mathsf{J}$.`), [
    step("Wie groß ist die Energie des Photons in Elektronenvolt?", [groesse(EeV, "eV", "$E =$", ["eV", "J", "nm"], 0.02, "exact")], "Berechne die Energie zuerst in Joule und teile dann durch die Energie eines Elektronenvolts.", `$E = h\\cdot\\frac{c}{\\lambda} \\approx ${sg(rund(EJ, 3), "J").slice(1, -1)} \\approx ${komma(EeV, 3)}\\,\\mathsf{eV}$`),
    step(`Ein Photon hat auch einen Impuls. Berechne ihn. ${KOMMA_AUFTRAG}`, [zehner("$p =$", p, "kg*m/s")], "Beim Licht hängt der Impuls mit der Wellenlänge zusammen. Denk an die de-Broglie-Beziehung.", `$p = \\frac{h}{\\lambda} \\approx ${sg(rund(p, 3), "kg*m/s").slice(1, -1)}$`),
    step(`Die Wellenlänge wird ${wort}. Was passiert mit Energie und Impuls des Photons?`, [wahl(rng, `Beide ${mal} sich.`, [
      gr(`Beide ${kehr} sich.`, "Wird die Frequenz bei kürzerer Welle größer oder kleiner?"),
      gr(`Nur die Energie steigt auf das ${faktor}-Fache.`, "Steht die Wellenlänge auch in der Formel für den Impuls?"),
      gr(`Beide steigen auf das ${faktor * faktor}-Fache.`, "Kommt die Wellenlänge in einer der Formeln im Quadrat vor?"),
    ])], "Schau dir beide Formeln an: Wo steht die Wellenlänge?", "$E = \\frac{h\\cdot c}{\\lambda}$ und $p = \\frac{h}{\\lambda}$: Beide sind umgekehrt proportional zu $\\lambda$."),
  ]);
};

// ---------------------------------------------------------------------------
// 7.4 Einzelne Photonen: Koinzidenz, Muster, Weginformation

/** Zeitstrahl mit drei Detektoren; events[i] = in welchen Zeilen im Zeitfenster i ein Klick liegt */
function klickBild(events: ("K" | "A" | "B")[][]): Content {
  const zeilen = [["K", 4.4], ["A", 2.6], ["B", 0.8]] as const;
  const items: SketchItem[] = [];
  for (const [name, y] of zeilen) {
    items.push({ k: "line", from: [1, y], to: [1 + events.length + 0.4, y] });
    items.push({ k: "text", at: [0.3, y + 0.4], text: name, bold: true });
  }
  events.forEach((ev, i) => {
    const x = 1.6 + i;
    for (const [name, y] of zeilen) if (ev.includes(name)) items.push({ k: "line", from: [x, y], to: [x, y + 1.1], thick: true, color: "g2" });
  });
  items.push({ k: "text", at: [(events.length + 2) / 2, -0.1], text: "Zeit" });
  return { t: "sketch", width: events.length + 2.2, height: 5.8, items, alt: "Zeitstrahlen der Detektoren K, A und B. Die Striche markieren Klicks." };
}

const K_FRAGEN: { f: string; r: string; w: Falsch[]; h: string; e: string }[] = [
  { f: "Wozu dient Detektor K?", r: "Er zeigt an, wann ein Photon unterwegs ist.", h: "Was sagt ein Klick in K über das Partnerphoton?", e: "Ein Klick in K kündigt das Partnerphoton an.", w: [
    gr("Er verstärkt das Licht hinter dem Strahlteiler.", "K liegt in einem anderen Strahl. Was sagt ein Klick dort über das Partnerphoton?"),
    gr("Er misst die Wellenlänge des Lichtes.", "Ein Klick liefert nur einen Zeitpunkt. Was kann man mit diesem Zeitpunkt anfangen?"),
    gr("Er sorgt dafür, dass das Photon nach A geht.", "K beeinflusst den Strahlteiler nicht. Was kann man mit seinem Klick auswählen?"),
  ] },
  { f: "Warum zählt man Klicks an A oder B ohne Klick in K nicht mit?", r: "Sie gehören zu keinem angekündigten Photon.", h: "Woran erkennt man, dass ein Photon des Paares unterwegs war?", e: "Nur Klicks mit K gehören zu einem erzeugten Paar. Die anderen sind Störungen.", w: [
    gr("Sie stammen von halben Photonen.", "Hat ein Detektor je nur einen halben Klick geliefert?"),
    gr("Sie kommen zu schnell nacheinander an.", "Worauf kommt es beim gemeinsamen Klicken an: auf die Folge oder auf das Zeitfenster?"),
    gr("Sie würden die Wellenlänge verfälschen.", "Die Detektoren melden nur Zeitpunkte. Was fehlt bei diesen Klicks?"),
  ] },
  { f: "Was bedeutet ein Zeitfenster, in dem nur K klickt?", r: "Das Partnerphoton wurde nicht nachgewiesen.", h: "Weist ein Detektor jedes Photon nach, das ihn erreichen könnte?", e: "Detektoren weisen nicht jedes Photon nach. Das Partnerphoton ging verloren oder blieb unentdeckt.", w: [
    gr("Die Quelle hat nur ein halbes Photon erzeugt.", "Gibt es halbe Photonen? Denk an die Nachweise in A und B."),
    gr("Das Partnerphoton wurde am Strahlteiler zerstört und neu erzeugt.", "Muss dafür etwas Neues entstehen? Wie zuverlässig ist ein Detektor?"),
    gr("Beide Photonen sind zusammen in Detektor K gelaufen.", "Die beiden Strahlen laufen getrennt. Was kann auf dem zweiten Weg passieren?"),
  ] },
];

const koinz1: Gen = (rng) => {
  const art = pick(rng, ["paar", "paar", "zufall", "ohne"] as const);
  const zufall = art === "zufall" ? 1 : 0;
  const nur_A = between(rng, 3, 5);
  const nur_B = art === "ohne" ? 0 : between(rng, 2, 4);
  const nK0 = between(rng, 0, 1);
  const stoer = art === "zufall" ? 0 : between(rng, 1, 2);
  const nKA = nur_A + zufall, nKB = nur_B + zufall;
  const events = shuffled<("K" | "A" | "B")[]>(rng, [
    ...Array.from({ length: nur_A }, (): ("K" | "A" | "B")[] => ["K", "A"]),
    ...Array.from({ length: nur_B }, (): ("K" | "A" | "B")[] => ["K", "B"]),
    ...Array.from({ length: zufall }, (): ("K" | "A" | "B")[] => ["K", "A", "B"]),
    ...Array.from({ length: nK0 }, (): ("K" | "A" | "B")[] => ["K"]),
    ...Array.from({ length: stoer }, (): ("K" | "A" | "B")[] => [art === "ohne" ? "A" : pick(rng, ["A", "B"] as const)]),
  ]);
  const deutung = art === "paar"
    ? step("Was zeigt die Zahl der gemeinsamen Klicks von A und B?", [wahl(rng, "Ein Photon wird nur an einem Ort nachgewiesen.", [
      gr("Jedes Photon teilt sich und löst beide Detektoren aus.", "Dann müssten A und B zur gleichen Zeit klicken. Was hast du gezählt?"),
      gr("Die Detektoren A und B können nie zugleich arbeiten.", "A und B klicken einzeln häufig. Was fehlt nur beim gemeinsamen Klicken?"),
      gr("Alle Photonen gehen immer zum selben Detektor.", "Vergleiche die Zahlen für K mit A und K mit B."),
    ])], "Was müsste passieren, wenn ein Photon sich am Strahlteiler halbieren würde?", "Hinter dem Strahlteiler klickt für jedes Paar höchstens A oder B. Das Photon wird als Ganzes nachgewiesen.")
    : art === "zufall"
      ? step("In einem einzigen Fenster klicken A und B zugleich. Wie ist das am besten zu erklären?", [wahl(rng, "Ein Störklick fiel zufällig in dasselbe Fenster.", [
        gr("Dieses Photon hat sich am Strahlteiler halbiert.", "Dann wäre das bei den anderen Fenstern auch zu erwarten. Wie oft kommt es vor?"),
        gr("Dieses Photon hatte die doppelte Energie.", "Die Energie legt die Farbe fest, nicht die Zahl der Klicks. Was kann sonst klicken?"),
        gr("Der Strahlteiler war in diesem Moment ausgebaut.", "Ohne Strahlteiler käme das Licht nur zu einem Detektor. Was kann zusätzlich klicken?"),
      ])], "Gibt es auch Klicks, die nicht von der Quelle stammen?", "Detektoren klicken auch ohne Photon der Quelle. Selten fällt so ein Klick in ein Fenster mit einem echten Nachweis.")
      : step("Was ist an diesem Aufbau offenbar anders als mit Strahlteiler in der Mitte?", [wahl(rng, "Alle Partnerphotonen laufen nur zu Detektor A.", [
        gr("Die Quelle sendet jetzt nur noch halbe Photonen.", "Vergleiche die Zahl der Fenster mit K und A. Was ist mit B?"),
        gr("Detektor K kündigt jetzt gar keine Photonen mehr an.", "Klickt K noch gemeinsam mit A?"),
        gr("Jedes Partnerphoton wird an beiden Orten nachgewiesen.", "Wie oft klicken A und B zugleich?"),
      ])], "Welcher der beiden Detektoren hinter der Mitte bekommt angekündigte Photonen?", "Es gibt keine gemeinsamen Klicks von K und B: Der Weg zu B bekommt kein Licht, etwa weil der Strahlteiler fehlt.");
  const q = pick(rng, K_FRAGEN);
  return aufgabe([
    ...intro("Eine Quelle erzeugt Photonen in Paaren: Eines trifft Detektor K, das andere läuft zu den Detektoren A und B. Nur Klicks im selben Zeitfenster gehören zusammen (Koinzidenz)."),
    klickBild(events),
  ], [
    step("Zähle die Zeitfenster, in denen die genannten Detektoren gemeinsam klicken.", [
      satz("K und A: ", zahlGap(nKA)),
      satz("K und B: ", zahlGap(nKB)),
      satz("A und B: ", zahlGap(zufall)),
    ], "Gehe Fenster für Fenster durch. Zwei Klicks zählen nur, wenn sie genau untereinander stehen.", `K und A: ${nKA}, K und B: ${nKB}, A und B: ${zufall}.`),
    deutung,
    step(q.f, [wahl(rng, q.r, q.w)], q.h, q.e),
  ]);
};

/** Schirmbild: Muster als Kurven (x in mm) */
const MUSTER = {
  streifen: "cos(pi*x/2)^2*(sin(pi*x/8+0.00001)/(pi*x/8+0.00001))^2",
  buckel: "(sin(pi*x/8+0.00001)/(pi*x/8+0.00001))^2",
  zwei: "exp(-((x-3)^2)*3)+exp(-((x+3)^2)*3)",
  gleich: "0.5",
} as const;
type MusterArt = keyof typeof MUSTER;
const musterKarte = (art: MusterArt): Content => ({ t: "coord", xMin: -8, xMax: 8, yMin: 0, yMax: 1.2, xStep: 2, xLabelEvery: 2, yStep: 0.2, yNumbers: false, xLabel: "$x$", yLabel: "Anzahl", graphs: [{ fn: MUSTER[art], domain: [-8, 8] }] });

function musterWahl(rng: Parameters<Gen>[0], richtig: MusterArt, gruende: Partial<Record<MusterArt, string>>): Content {
  const arten = shuffled(rng, Object.keys(MUSTER) as MusterArt[]);
  const namen = ["A", "B", "C", "D"];
  return {
    t: "choice", options: namen, cards: arten.map(musterKarte), cardNames: false,
    answer: [arten.indexOf(richtig)],
    mistakes: arten.flatMap((a, option) => (a !== richtig && gruende[a] ? [{ option, message: gruende[a]! }] : [])),
  };
}

const koinz2: Gen = (rng) => {
  const rate = pick(rng, [2000, 5000, 10000, 20000, 25000, 40000, 50000, 100000]);
  const L = pick(rng, [1, 1.5, 2]);
  const abstand = rund(C / rate / 1000, 3);
  const min = pick(rng, [10, 20, 30]);
  const art = pick(rng, ["viele", "zu", "wenige"] as const);
  const wenige = pick(rng, [15, 20, 30]);
  const schirm = art === "wenige"
    ? step(`Am Anfang sind erst ${wenige} Photonen nachgewiesen. Was sieht man auf dem Schirm?`, [wahl(rng, "Einzelne Punkte, scheinbar regellos verstreut.", [
      gr("Ein blasses, aber schon vollständiges Streifenmuster.", "Wo hinterlässt ein einzelnes Photon eine Spur: auf dem ganzen Schirm oder an einer Stelle?"),
      gr("Zwei kleine Häufchen genau hinter den Spalten.", "Die Verteilung ist dieselbe wie nach langer Zeit. Liegt sie nur hinter den Spalten?"),
      gr("Einen gleichmäßigen Schleier über den Schirm.", "Ein Nachweis ist punktförmig. Kann daraus gleich eine Fläche werden?"),
    ])], "Wie sieht der Nachweis eines einzigen Photons aus?", "Jedes Photon erzeugt einen Punkt. Erst sehr viele Punkte lassen die Streifen erkennen.")
    : step(art === "viele" ? `Nach ${min} Minuten ist eine sehr große Zahl von Photonen nachgewiesen. Welches Bild zeigt der Schirm?` : `Nun wird ein Spalt zugeklebt und ${min} Minuten lang gemessen. Welches Bild zeigt der Schirm?`, [musterWahl(rng, art === "viele" ? "streifen" : "buckel", art === "viele" ? {
      buckel: "So sähe es ohne Überlagerung zweier Möglichkeiten aus. Kann jedes einzelne Photon beide Spalte nutzen?",
      zwei: "Scharfe Flecken hinter den Spalten passen zu Kugeln, nicht zu Licht an diesem Doppelspalt.",
      gleich: "Der Doppelspalt verteilt die Nachweise nicht gleichmäßig. Was bewirkt die Überlagerung?",
    } : {
      streifen: "Für die feinen Streifen braucht es zwei Möglichkeiten. Wie viele Spalte sind noch offen?",
      zwei: "Ein offener Spalt: Kann es dann zwei getrennte Flecken geben?",
      gleich: "Auch hinter einem einzelnen Spalt ist die Mitte bevorzugt. Passt ein gleichmäßiges Bild?",
    })], art === "viele" ? "Braucht es viele Photonen gleichzeitig, damit ein Muster entsteht?" : "Wie viele Wege zum Schirm sind jetzt noch offen?", art === "viele" ? "Auch einzeln eintreffende Photonen bauen mit der Zeit das Streifenmuster auf." : "Mit nur einem offenen Spalt überlagert sich nichts: breiter Buckel ohne feine Streifen.");
  return aufgabe(intro(`Ein Doppelspalt-Aufbau ist ${sg(L, "m")} lang. Die Quelle ist so schwach, dass pro Sekunde nur ${zahlText(rate, 6)} Photonen ankommen. Es gilt ${sg(C, "m/s", "c")}.`), [
    step("Wie groß ist im Mittel der Abstand zwischen zwei Photonen, die nacheinander kommen?", [groesse(abstand, "km", "$s =$", ["km", "m", "s"])], "Wie weit läuft Licht in der Zeit zwischen zwei Photonen?", `Zwischen zwei Photonen vergehen $\\frac{1}{${komma(rate, 6)}}\\,\\mathsf{s}$. In dieser Zeit läuft das Licht $s = \\frac{c}{${komma(rate, 6)}\\,\\mathsf{1/s}} \\approx ${komma(abstand)}\\,\\mathsf{km}$.`),
    step("Was folgt daraus für den Aufbau?", [wahl(rng, "Im Aufbau ist fast immer höchstens ein Photon.", [
      gr("Die Photonen stoßen sich im Aufbau gegenseitig an.", "Vergleiche den Abstand zweier Photonen mit der Länge des Aufbaus."),
      gr("Im Aufbau sind gleichzeitig sehr viele Photonen.", "Ist der Abstand zweier Photonen größer oder kleiner als der Aufbau?"),
      gr("Die Photonen kommen alle gleichzeitig an.", "Du hast berechnet, dass sie in großem Abstand folgen."),
    ])], "Vergleiche deinen Abstand mit der Länge des Aufbaus.", `Der Abstand ist viel größer als ${sg(L, "m")}. Jedes Photon ist allein unterwegs.`),
    schirm,
  ]);
};

/** Aufbau hinter dem Doppelspalt: Laserlicht unter 45° polarisiert, Filter an den Spalten, eventuell ein Analysator */
interface Aufbau { text: string; muster: MusterArt; r: string; w: Falsch[]; e: string }
const HALB = gr("Jedes Photon geht zur Hälfte durch jeden Spalt.", "Ein Photon wird immer als Ganzes nachgewiesen. Was kann man über seinen Weg wissen?");
const STOSS = gr("Die Photonen aus beiden Spalten stoßen aneinander.", "Die Photonen kommen einzeln an. Womit sollte eines zusammenstoßen?");
const gleicheFilter = (a: number): Aufbau => ({
  text: `Hinter beiden Spalten stehen Polarisationsfilter in gleicher Richtung: ${a}° und ${a}°.`, muster: "streifen",
  r: "Die Filter verraten nicht, welcher Spalt es war.",
  w: [gr("Die Filter kennzeichnen jedes Photon nach seinem Spalt.", "Welche Polarisation haben Photonen aus Spalt 1 und aus Spalt 2 hier?"), HALB, STOSS],
  e: "Beide Spalte geben dieselbe Polarisation. Die Möglichkeiten sind nicht zu unterscheiden und überlagern sich.",
});
const gekreuzt = (a: number, b: number): Aufbau => ({
  text: `Hinter Spalt 1 steht ein Filter bei ${a}°, hinter Spalt 2 eines bei ${b}°.`, muster: "buckel",
  r: "Die Polarisation verrät, welcher Spalt es war.",
  w: [gr("Die Möglichkeiten überlagern sich trotz der Filter.", "Kann man an der Polarisation erkennen, aus welchem Spalt ein Photon kam?"), gr("Die Filter lassen nur an einem Spalt Licht durch.", "Kommt unter 45° polarisiertes Licht durch beide Filter?"), STOSS],
  e: "Die Filter stehen senkrecht zueinander. Die Polarisation kennzeichnet den Weg, darum gibt es keine Streifen.",
});
const zurueck = (a: number, b: number, c: number): Aufbau => ({
  text: `Hinter Spalt 1 steht ein Filter bei ${a}°, hinter Spalt 2 eines bei ${b}°. Vor dem Schirm steht noch ein Filter bei ${c}°.`, muster: "streifen",
  r: "Das letzte Filter löscht die Kennzeichnung wieder.",
  w: [gr("Die beiden vorderen Filter verraten weiterhin den Weg.", "Welche Polarisation hat jedes Photon hinter dem letzten Filter?"), gr("Das letzte Filter erzeugt die Streifen ganz allein.", "Würde dieses Filter ohne Doppelspalt Streifen erzeugen?"), HALB],
  e: "Hinter dem letzten Filter hat jedes Photon dieselbe Polarisation. Der Weg ist nicht mehr feststellbar.",
});
const nurEin = (a: number, b: number, c: number): Aufbau => ({
  text: `Hinter Spalt 1 steht ein Filter bei ${a}°, hinter Spalt 2 eines bei ${b}°. Vor dem Schirm steht noch ein Filter bei ${c}°.`, muster: "buckel",
  r: "Zum Schirm kommt nur Licht aus einem Spalt.",
  w: [gr("Das letzte Filter löscht die Kennzeichnung wieder.", "Was lässt dieses Filter von den beiden Polarisationen jeweils durch?"), gr("Die Möglichkeiten beider Spalte überlagern sich.", "Kommen Photonen aus beiden Spalten durch das letzte Filter?"), STOSS],
  e: "Das letzte Filter steht parallel zu einem Filter und senkrecht zum anderen. Nur ein Spalt trägt bei.",
});
const offen = (text: string, r: string, e: string): Aufbau => ({
  text, muster: "buckel", r,
  w: [gr("Die Möglichkeiten beider Spalte überlagern sich weiterhin.", "Gibt es noch zwei Möglichkeiten, die man nicht unterscheiden kann?"), gr("Die Photonen geben dort einen Teil ihrer Energie ab.", "Die Farbe des Lichts bleibt gleich. Was weiß man über den Weg?"), STOSS],
  e,
});
const WEG_AUFBAUTEN: Aufbau[] = [
  ...[0, 15, 30, 45, 60, 75, 90].map(gleicheFilter),
  ...([[0, 90], [90, 0], [30, 120], [120, 30], [60, 150], [150, 60]] as const).map(([a, b]) => gekreuzt(a, b)),
  zurueck(0, 90, 45), zurueck(90, 0, 45),
  nurEin(0, 90, 0), nurEin(0, 90, 90), nurEin(90, 0, 0), nurEin(90, 0, 90),
  ...[1, 2].map((n) => offen(`Spalt ${n} ist zugeklebt.`, "Es gibt nur noch einen Weg zum Schirm.", "Es gibt nur noch einen Weg, also nichts zu überlagern.")),
  ...[1, 2].map((n) => offen(`An Spalt ${n} meldet ein Detektor die Photonen, ohne sie zu verschlucken.`, "Die Meldung verrät, welcher Spalt es war.", "Der Detektor liefert die Information über den Weg. Damit verschwindet die Überlagerung.")),
];

const koinz3: Gen = (rng) => {
  const a = pick(rng, WEG_AUFBAUTEN);
  return aufgabe(intro(`Einzelne Photonen treffen nacheinander auf einen Doppelspalt, das Laserlicht ist unter 45° polarisiert. ${a.text}`), [
    step("Wie sieht nach sehr vielen Nachweisen die Verteilung auf dem Schirm aus?", [musterWahl(rng, a.muster, {
      streifen: "Streifen entstehen nur, wenn nichts den Weg verraten kann. Ist das hier so?",
      buckel: "Ein breiter Buckel heißt: Der Weg ist feststellbar oder nur einer offen. Ist das hier so?",
      zwei: "Scharfe Flecken passen zu Kugeln. Wie verhält sich Licht hinter einem Spalt?",
      gleich: "Hinter Spalten verteilt sich Licht nicht völlig gleichmäßig.",
    })], "Kann man hinterher noch feststellen, durch welchen Spalt ein Photon ging?", a.e),
    step("Welche Begründung passt?", [wahl(rng, a.r, a.w)], "Was entscheidet über Streifen: die Zahl der Photonen oder die Kenntnis des Weges?", a.e),
  ]);
};

// ---------------------------------------------------------------------------
// 7.5 Mach-Zehnder-Interferometer

type MzTeil = "Laser" | "Strahlteiler" | "Spiegel" | "Phasenschieber" | "Detektor";

/** Skizze: Laser links unten, oberer Weg über Spiegel oben links, unterer über Spiegel unten rechts. Marken je Bauteil. */
function mzSkizze(marken: { laser: string; t1: string; so: string; ps: string; su: string; t2: string; d1: string; d2: string }, psOben = true, bs2 = true): Content {
  const u = 1.4, o = 4.4;
  const items: SketchItem[] = [
    { k: "rect", at: [0.2, u - 0.4], w: 1.3, h: 0.8, fill: "muted" },
    { k: "line", from: [1.5, u], to: [7, u], color: "g2", arrow: true },
    { k: "line", from: [2.5, u], to: [2.5, o], color: "g2", arrow: true },
    { k: "line", from: [2.5, o], to: [7, o], color: "g2", arrow: true },
    { k: "line", from: [7, u], to: [7, o], color: "g2", arrow: true },
    { k: "line", from: [7, o], to: [9, o], color: "g2", arrow: true },
    { k: "line", from: [7, o], to: [7, 5.9], color: "g2", arrow: true },
    { k: "line", from: [2.0, u - 0.5], to: [3.0, u + 0.5], thick: true },
    { k: "line", from: [2.0, o - 0.5], to: [3.0, o + 0.5], thick: true },
    { k: "line", from: [6.5, u - 0.5], to: [7.5, u + 0.5], thick: true },
    ...(bs2 ? [{ k: "line" as const, from: [6.5, o - 0.5] as [number, number], to: [7.5, o + 0.5] as [number, number], thick: true }] : []),
    { k: "rect", at: [9.0, o - 0.45], w: 0.9, h: 0.9, fill: "muted" },
    { k: "rect", at: [6.55, 5.9], w: 0.9, h: 0.9, fill: "muted" },
    { k: "rect", at: [4.4, (psOben ? o : u) - 0.3], w: 0.9, h: 0.6 },
    { k: "text", at: [0.85, 0.45], text: marken.laser, bold: true },
    { k: "text", at: [3.1, 0.6], text: marken.t1, bold: true },
    { k: "text", at: [1.7, o + 0.7], text: marken.so, bold: true },
    { k: "text", at: [4.85, psOben ? o + 0.8 : 0.6], text: marken.ps, bold: true },
    { k: "text", at: [8.0, 0.9], text: marken.su, bold: true },
    ...(bs2 ? [{ k: "text" as const, at: [7.75, o - 0.65] as [number, number], text: marken.t2, bold: true }] : []),
    { k: "text", at: [9.45, o - 1.0], text: marken.d1, bold: true },
    { k: "text", at: [8.1, 6.35], text: marken.d2, bold: true },
  ];
  return { t: "sketch", width: 10, height: 6.9, items, alt: "Schema eines Mach-Zehnder-Interferometers mit markierten Bauteilen." };
}

const MZ_ROLLEN: { f: string; r: string; w: Falsch[]; h: string }[] = [
  { f: "Was macht der erste Strahlteiler?", r: "Er spaltet das Licht in zwei Wege auf.", h: "Wie viele Wege gibt es hinter ihm?", w: [gr("Er macht das Licht einfarbig.", "Der Laser liefert schon eine Farbe. Wie viele Wege gibt es dahinter?"), gr("Er verstärkt das Licht.", "Licht gewinnt an einem Spiegel nichts dazu. Wie viele Wege gibt es dahinter?"), gr("Er zählt die Photonen auf beiden Wegen.", "Zählen tun die Detektoren. Was passiert mit dem Weg?")] },
  { f: "Was macht der zweite Strahlteiler?", r: "Er führt die beiden Wege wieder zusammen.", h: "Was passiert mit den zwei Wegen an diesem Ort?", w: [gr("Er halbiert die Wellenlänge des Lichtes.", "Die Farbe bleibt gleich. Was passiert mit den Wegen?"), gr("Er lenkt alle Photonen in den oberen Detektor.", "Beide Detektoren können Licht bekommen. Was passiert mit den Wegen?"), gr("Er misst den Unterschied der Weglängen.", "Er misst nichts selbst. Was passiert mit den Wegen?")] },
  { f: "Wozu dient der Phasenschieber?", r: "Er verdreht den Zeiger eines Weges gegen den anderen.", h: "Womit beschreibst du das Licht auf jedem der beiden Wege?", w: [gr("Er ändert auf einem der Wege die Farbe des Lichtes.", "Die Frequenz bleibt gleich. Was ändert sich dann?"), gr("Er lässt auf einem Weg nur ein Photon zugleich durch.", "Die Zahl der Photonen stellt die Quelle ein. Was passiert mit dem Zeiger?"), gr("Er versperrt einen der beiden Wege für das Licht ganz.", "Licht geht hindurch. Was passiert mit dem Zeiger?")] },
  { f: "Was leisten die Detektoren?", r: "Sie zählen die nachgewiesenen Photonen.", h: "Was geschieht mit einem Photon, das hier ankommt?", w: [gr("Sie spiegeln das Licht zurück in den Aufbau.", "Am Detektor ist der Weg zu Ende. Was wird dort festgehalten?"), gr("Sie erzeugen neue Photonen.", "Photonen kommen aus dem Laser. Was wird hier festgehalten?"), gr("Sie bestimmen die Wellenlänge.", "Sie melden nur Klicks. Was wird gezählt?")] },
];

const mzAufbau1: Gen = (rng) => {
  const nr = shuffled(rng, [1, 2, 3, 4, 5, 6, 7, 8]);
  const psOben = rng() < 0.5;
  const marken = { laser: String(nr[0]), t1: String(nr[1]), so: String(nr[2]), ps: String(nr[3]), su: String(nr[4]), t2: String(nr[5]), d1: String(nr[6]), d2: String(nr[7]) };
  const teile: [number, MzTeil][] = [[nr[0]!, "Laser"], [nr[1]!, "Strahlteiler"], [nr[2]!, "Spiegel"], [nr[3]!, "Phasenschieber"], [nr[4]!, "Spiegel"], [nr[5]!, "Strahlteiler"], [nr[6]!, "Detektor"], [nr[7]!, "Detektor"]];
  const optionen: MzTeil[] = ["Laser", "Strahlteiler", "Spiegel", "Phasenschieber", "Detektor"];
  const zeilen = [...teile].sort((a, b) => a[0] - b[0]).map(([n, t]) => satz(`Bauteil ${n}: `, { gap: "select", options: optionen, answer: optionen.indexOf(t) }));
  const q = pick(rng, MZ_ROLLEN);
  return aufgabe([...intro("Das Bild zeigt ein Mach-Zehnder-Interferometer."), mzSkizze(marken, psOben)], [
    step("Benenne die nummerierten Bauteile.", zeilen, "Das Licht startet in der Quelle. Wo teilt es sich, wo wird es umgelenkt, wo trifft es sich wieder?", "Am Anfang steht der Laser. Danach folgen Strahlteiler, Spiegel, Phasenschieber, zweiter Strahlteiler und Detektoren."),
    step(q.f, [wahl(rng, q.r, q.w)], q.h, q.r),
  ]);
};

const mzAufbau2: Gen = (rng) => {
  const oben = rng() < 0.5;
  const rechts = rng() < 0.5;
  const psOben = rng() < 0.5;
  const z = pickN(rng, ["A", "B", "C", "E", "F", "G", "H", "K"], 8);
  const marken = { laser: z[0]!, t1: z[1]!, so: z[2]!, ps: z[3]!, su: z[4]!, t2: z[5]!, d1: z[6]!, d2: z[7]! };
  const spiegel = oben ? marken.so : marken.su;
  const hatP = psOben === oben;
  const namen = [marken.laser, marken.t1, ...(oben ? [spiegel, ...(hatP ? [marken.ps] : [])] : [...(hatP ? [marken.ps] : []), spiegel]), marken.t2, rechts ? marken.d1 : marken.d2];
  const stationen = namen.map((n) => `Bauteil ${n}`);
  // oben: an T1 und am Spiegel reflektiert, unten: an T1 durchgelassen; an T2: oben -> D1 durchgelassen, D2 reflektiert, unten umgekehrt
  const refl = (oben ? 2 : 1) + (oben !== rechts ? 1 : 0);
  return aufgabe([...intro(`Verfolge den ${oben ? "oberen" : "unteren"} Weg vom Laser zum ${rechts ? "rechten" : "oberen"} Detektor.`), mzSkizze(marken, psOben)], [
    step("Bringe die Bauteile dieses Weges in die richtige Reihenfolge.", [ordnen(rng, stationen, "vom Start bis zum Nachweis")], "Beginne beim Laser und folge den Pfeilen im Bild.", stationen.join(", ")),
    step("Wie oft wird das Licht auf diesem Weg an einem Spiegel oder Strahlteiler abgelenkt?", [satz("Ablenkungen: ", zahlGap(refl, { fehler: [{ wert: refl + 1, frage: refl === 3 ? "Ändert jede Station des Weges die Richtung, auch der Phasenschieber?" : "Am Strahlteiler wird der Strahl nur abgelenkt, wenn er die Richtung wechselt. Wo geht er gerade durch?" }] }))], "Zähle nur die Stellen, an denen sich die Richtung des Strahls ändert.", `Der Strahl wechselt ${refl}-mal die Richtung.`),
  ]);
};

const mzAufbau3: Gen = (rng) => {
  const phi = pick(rng, [45, 60, 90, 120, 135, 225, 240, 270, 300, 315]);
  const N = pick(rng, [400, 800, 1200, 2000]);
  const L = 3;
  const z2 = zeigerVektor(L, phi);
  const kette = zeigerKette([{ laenge: L, phase: 0 }, { laenge: L, phase: phi }]);
  const p1 = rund((1 + Math.cos(phi * RAD)) / 2, 4);
  const n1 = Math.round(N * p1);
  const szene: ZeigerSzene = { radius: 7, skala: 30, snap: 0.25, snapWinkel: 15, pfeile: [{ name: "Z_1", von: [0, 0], dx: L, dy: 0, farbe: 1 }, { name: "Z_2", von: [L, 0], dx: z2[0], dy: z2[1], farbe: 2 }] };
  return aufgabe(intro(`Ohne Phasenschieber kommen bei gleich langen Wegen alle Photonen in Detektor D₁ an. Der Phasenschieber dreht den Zeiger eines Weges um ${phi}°.`), [
    step("Zeichne für D₁ den resultierenden Zeiger. Die beiden Zeiger sind je 3 Kästchen lang und schon aneinandergehängt.", [{ t: "zeiger", szene, draw: { gap: "zeiger", ziele: [{ name: "R", von: [0, 0], dx: rund(kette.resultierend[0], 4), dy: rund(kette.resultierend[1], 4), fest: true }], tolWinkel: 8, tolLaenge: 0.1 } }], "Wo beginnt der erste Zeiger und wo endet die Spitze des zweiten?", "Der resultierende Zeiger führt vom Anfang des ersten zur Spitze des zweiten Zeigers."),
    step(`Die Länge zum Quadrat, verglichen mit 6 Kästchen zum Quadrat, ist die Wahrscheinlichkeit für D₁. Von ${N} Photonen: Wie viele erwartest du je Detektor?`, [satz("$N_1 =$ ", zahlGap(n1, { tolerance: 0.02 * N, ...(Math.abs(N * Math.sqrt(p1) - n1) > 0.05 * N ? { fehler: [{ wert: Math.round(N * Math.sqrt(p1)), frage: "Du hast die Länge verglichen. Was muss mit der Länge noch passieren?" }] } : {}) })), satz("$N_2 =$ ", zahlGap(N - n1, { tolerance: 0.02 * N }))], "Zuerst die Länge des resultierenden Zeigers durch 6 teilen, dann quadrieren. Jedes Photon kommt in einem der beiden Detektoren an.", `$P_1 = \\cos^2\\left(\\frac{${phi}^{\\circ}}{2}\\right) = ${komma(p1)}$, also $N_1 = ${n1}$ und $N_2 = ${N - n1}$.`),
  ]);
};

/** Aufbauten am Mach-Zehnder-Interferometer und was die Zählraten tun */
const ABHAENGIG = "Die Zählraten von D₁ und D₂ hängen von der Phase ab.";
const HAELFTE = "Jeder Detektor zählt die Hälfte aller Photonen, für jede Phase.";
const VIERTEL = "Jeder Detektor zählt ein Viertel aller ausgesendeten Photonen, für jede Phase.";
const EINER = "Alle Photonen kommen in demselben Detektor an.";
const MZ_FAELLE: { text: string; folge: string; grund: string }[] = [
  { text: "Beide Strahlteiler stehen, der Phasenschieber ist ausgebaut, die Wege sind gleich lang.", folge: EINER, grund: "Die Zeiger addieren sich in einem Ausgang und löschen sich im anderen aus." },
  { text: "Beide Strahlteiler stehen im Aufbau, die Phase wird langsam verstellt.", folge: ABHAENGIG, grund: "Beide Wege führen ununterscheidbar zu jedem Detektor, ihre Zeiger addieren sich." },
  { text: "Der zweite Strahlteiler ist entfernt.", folge: HAELFTE, grund: "Jeder Detektor gehört dann zu genau einem Weg." },
  { text: "Ein Weg ist hinter dem ersten Strahlteiler blockiert, der zweite Strahlteiler steht.", folge: VIERTEL, grund: "Die Hälfte wird am Hindernis verschluckt, der Rest teilt sich am zweiten Strahlteiler." },
  { text: "Ein Polarisationsdreher auf einem Weg kennzeichnet, welchen Weg ein Photon genommen hat.", folge: HAELFTE, grund: "Die Kennzeichnung macht die Wege unterscheidbar, damit entfällt die Überlagerung." },
  { text: "Ein Polarisationsdreher kennzeichnet einen Weg, aber vor beiden Detektoren löscht ein Filter diese Kennzeichnung wieder.", folge: ABHAENGIG, grund: "Nach dem Filter ist der Weg nicht mehr feststellbar." },
  { text: "Statt einzelner Photonen kommt ein helles Laserbündel, beide Strahlteiler stehen, die Phase wird verstellt.", folge: ABHAENGIG, grund: "Beide Wege bleiben ununterscheidbar, die Zeiger addieren sich wie bei einzelnen Photonen." },
  { text: "Photonen werden einzeln nacheinander geschickt, beide Strahlteiler stehen, die Phase wird verstellt.", folge: ABHAENGIG, grund: "Auch ein einzelnes Photon hat zwei ununterscheidbare Möglichkeiten." },
  { text: "Der erste Strahlteiler ist durch einen Spiegel ersetzt, sodass alles über einen Weg läuft.", folge: HAELFTE, grund: "Es gibt nur einen Weg, er teilt sich am zweiten Strahlteiler zur Hälfte auf." },
];

/** Rückmeldung zur gewählten falschen Folge (je nach richtiger Folge) */
function folgeGrund(gewaehlt: string, richtig: string): string {
  if (gewaehlt === ABHAENGIG) return "Abhängig von der Phase wird es nur, wenn zwei nicht unterscheidbare Wege zu jedem Detektor führen. Ist das hier so?";
  if (gewaehlt === HAELFTE) return richtig === VIERTEL ? "Die Hälfte je Detektor heißt, dass kein Photon fehlt. Kommt hier jedes an?" : "Die Hälfte je Detektor heißt, dass sich nichts verstärkt oder auslöscht. Ist das hier so?";
  if (gewaehlt === VIERTEL) return "Ein Viertel je Detektor hieße, dass die Hälfte der Photonen fehlt. Wo sollte sie bleiben?";
  return "Dafür müssen sich die Zeiger in einem Ausgang vollständig auslöschen, und das bei fester Phase. Passt das hier?";
}

const mzDeutung1: Gen = (rng) => {
  let faelle = pickN(rng, MZ_FAELLE, 3);
  while (new Set(faelle.map((f) => f.folge)).size < 2) faelle = pickN(rng, MZ_FAELLE, 3);
  const optionen = [ABHAENGIG, HAELFTE, VIERTEL, EINER];
  return aufgabe(intro("Du veränderst den Aufbau eines Mach-Zehnder-Interferometers auf verschiedene Weise. Wähle jeweils, was die Detektoren zählen."), faelle.map((f) =>
    step(f.text, [satz("", selectGap(rng, f.folge, optionen.filter((o) => o !== f.folge).map((o) => gr(o, folgeGrund(o, f.folge)))))], "Überlege, ob der Weg eines Photons feststellbar ist und ob alle Photonen an den Detektoren ankommen.", f.grund)));
};

const mzDeutung2: Gen = (rng) => {
  const phi = pick(rng, [45, 60, 120, 135, 180]);
  const N = pick(rng, [400, 800, 1000, 1200, 2000]);
  const n1 = Math.round((N * (1 + Math.cos(phi * RAD))) / 2);
  const t = Math.max(2, 0.02 * N);
  return aufgabe(intro(`Ohne Phasenschieber kommen bei beiden Strahlteilern alle Photonen in D₁ an. Nun schickst du ${N} Photonen bei einer Phase von ${phi}°.`), [
    step("Trage die erwarteten Zählraten ein.", [tabelle(["", "D₁", "D₂"], [
      [["mit zweitem Strahlteiler"], [zahlGap(n1, { tolerance: t })], [zahlGap(N - n1, { tolerance: t })]],
      [["ohne zweiten Strahlteiler"], [zahlGap(N / 2, { tolerance: t })], [zahlGap(N / 2, { tolerance: t })]],
    ], true)], "Wie viele Zeiger erreichen jeden Detektor mit und ohne zweiten Strahlteiler?", `Mit: $N_1 = ${n1}$, $N_2 = ${N - n1}$. Ohne: je $${N / 2}$, unabhängig von der Phase.`),
    step("Warum ändert sich ohne den zweiten Strahlteiler nichts, wenn du die Phase verstellst?", [wahl(rng, "Zu jedem Detektor führt dann nur ein Weg.", [
      gr("Die Photonen haben unterwegs keine Phase mehr.", "Die Phase bleibt, aber womit wird sie verglichen?"),
      gr("Der Phasenschieber wirkt dann nicht mehr.", "Er dreht den Zeiger wie vorher. Womit wird dieser Zeiger dann noch addiert?"),
      gr("Ohne Strahlteiler gibt es keine Photonen mehr.", "Die Photonen kommen weiter an. Wie viele Wege führen zu einem Detektor?"),
    ])], "Womit wird der gedrehte Zeiger am Detektor noch verglichen?", "Zu jedem Detektor gehört nur ein Zeiger. Seine Länge ändert sich beim Drehen nicht."),
  ]);
};

const OHNE_PHASE = "Die Zählraten hängen nicht mehr von der Phase ab.";
const WEGWISSEN: { aufbau: string; kette: string[] }[] = [
  ...["oberen", "unteren"].map((w) => ({ aufbau: `Ein Polarisationsdreher im ${w} Weg kennzeichnet die Photonen.`, kette: [
    `Der Dreher gibt den Photonen im ${w} Weg eine andere Polarisation.`, "An der Polarisation lässt sich der Weg eines Photons ablesen.", "Die beiden Möglichkeiten sind damit unterscheidbar.", "Darum werden Wahrscheinlichkeiten addiert statt Zeiger.", OHNE_PHASE] })),
  { aufbau: "Der zweite Strahlteiler ist entfernt.", kette: [
    "Zu jedem Detektor führt jetzt nur noch ein Weg.", "An jedem Detektor gibt es darum nur einen Zeiger.", "Die Länge eines einzelnen Zeigers ändert sich beim Drehen nicht.", OHNE_PHASE] },
  { aufbau: "In jedem Weg sitzt ein Detektor, der Photonen meldet, ohne sie aufzuhalten.", kette: [
    "Ein Gerät im Weg meldet jedes vorbeikommende Photon.", "Von jedem Photon ist damit der Weg bekannt.", "Die beiden Möglichkeiten sind unterscheidbar.", "Die Wahrscheinlichkeiten beider Wege werden einzeln addiert.", OHNE_PHASE] },
  ...(["unterer", "oberer"] as const).map((w) => ({ aufbau: `Nur der ${w === "unterer" ? "untere" : "obere"} Weg bleibt offen, der andere ist blockiert.`, kette: [
    `Ein Hindernis verschluckt alle Photonen im ${w === "unterer" ? "oberen" : "unteren"} Weg.`, "An jedem Detektor gibt es darum nur noch einen Zeiger.", "Die Länge eines einzelnen Zeigers ändert sich beim Drehen nicht.", OHNE_PHASE] })),
];
const VOLL = "Nun steht wieder der vollständige Aufbau mit beiden Strahlteilern und zwei offenen Wegen.";
const NICHTLOKAL = [
  { frage: "Der Phasenschieber sitzt nur in einem Weg, trotzdem ändern sich bei jedem einzelnen Photon die Wahrscheinlichkeiten. Was folgt daraus?", r: "Für das Ergebnis zählen beide Wege zugleich.", w: [gr("Jedes Photon läuft sicher über den Weg mit Schieber.", "Dann wären die Photonen auf dem anderen Weg unberührt. Ist das so?"), gr("Die Photonen tauschen unterwegs Nachrichten aus.", "Sie kommen einzeln an. Was passiert bei einem einzigen Photon?"), gr("Der Phasenschieber wirkt nur auf den Detektor.", "Er sitzt im Weg. Was wird dort verändert?")] },
  { frage: "Alle Photonen kommen in D₁ an. Wird ein Weg um eine halbe Wellenlänge länger, kommen alle in D₂ an. Was folgt daraus?", r: "Kein Photon lässt sich einem Weg zuordnen.", w: [gr("Jedes Photon misst unterwegs beide Weglängen.", "Niemand misst unterwegs. Was bedeutet es, dass beide Wege mitwirken?"), gr("Nur Photonen im längeren Weg wechseln den Ausgang.", "Dann gäbe es zwei Gruppen. Wechseln wirklich alle?"), gr("Die halbe Wellenlänge halbiert die Photonen.", "Photonen werden als Ganzes nachgewiesen. Was ändert die Weglänge?")] },
  { frage: "Die Zählraten hängen von der Länge beider Wege ab, auch wenn die Wege weit voneinander entfernt sind. Was zeigt das?", r: "Das Verhalten ist nicht an einen Ort gebunden.", w: [gr("Die Wege liegen in Wirklichkeit dicht beieinander.", "Sie können beliebig weit getrennt sein. Was folgt dann?"), gr("Der erste Strahlteiler halbiert jedes Photon.", "Nachgewiesen wird immer ein ganzes Photon."), gr("Die Photonen springen zwischen den Wegen hin und her.", "Ein Springen beobachtet niemand. Was ist an einem einzelnen Ort nicht festzumachen?")] },
  { frage: "Schickt man die Photonen einzeln, entsteht mit der Zeit dieselbe Phasenabhängigkeit wie mit hellem Licht. Was folgt daraus?", r: "Schon bei einem Photon wirken beide Wege mit.", w: [gr("Die Photonen warten im Aufbau aufeinander.", "Sie sind weit voneinander getrennt. Ist je mehr als eines unterwegs?"), gr("Helles Licht besteht nicht aus Photonen.", "Auch helles Licht wird in einzelnen Klicks nachgewiesen. Was ist gleich?"), gr("Jedes zweite Photon nimmt den oberen Weg.", "Dann hätte jedes nur einen Weg. Könnte die Phase dann etwas ändern?")] },
  { frage: "Blockiert man einen Weg, verschwindet die Phasenabhängigkeit auch für die Photonen aus dem anderen Weg. Was zeigt das?", r: "Das Ergebnis hängt vom ganzen Aufbau ab.", w: [gr("Das Hindernis bremst die übrigen Photonen ab.", "Berührt das Hindernis den offenen Weg überhaupt?"), gr("Die Photonen laufen zuerst zum Hindernis zurück.", "Niemand beobachtet ein Zurücklaufen. Was wird am Ende überlagert?"), gr("Vorher sind alle Photonen beide Wege nacheinander gelaufen.", "Jedes Photon wird nur einmal nachgewiesen. Was braucht es für die Überlagerung?")] },
];

const mzDeutung3: Gen = (rng) => {
  const w = pick(rng, WEGWISSEN);
  const q = pick(rng, NICHTLOKAL);
  return aufgabe(intro(`${w.aufbau} Die Zählraten ändern sich beim Verstellen der Phase nicht mehr.`), [
    step("Ordne die Begründung der Komplementarität.", [ordnen(rng, w.kette, "von der Ursache zur Folge")], "Beginne mit dem, was im Aufbau verändert wurde.", w.kette.join("\n")),
    step(`${VOLL} ${q.frage}`, [wahl(rng, q.r, q.w)], "Was passiert an einem einzigen Photon, wenn du nur einen Weg veränderst?", q.r),
  ]);
};

// ---------------------------------------------------------------------------
// 7.5 Spätere Wahl (delayed choice)

const ENTSCHEIDER = ["Ein Zufallsgenerator", "Ein schneller elektrischer Schalter", "Ein Computer mit einer Zufallszahl"];
/** [Weg in m, Wahlzeit in ns]: die Wahl fällt, während das Licht unterwegs ist */
const LAUFWEGE = [[30, 60], [48, 100], [24, 45], [60, 130], [36, 70], [15, 30], [90, 180], [45, 90]] as const;

const mzSpaet1: Gen = (rng) => {
  const wer = pick(rng, ENTSCHEIDER);
  const rein = rng() < 0.5;
  const [L, t0] = pick(rng, LAUFWEGE);
  const flug = Math.round((L / C) * 1e9);
  const zeilen = [
    "Ein einzelnes Photon trifft auf den ersten Strahlteiler.",
    "Das Photon hat den ersten Strahlteiler hinter sich gelassen.",
    `${wer} legt fest: Der zweite Strahlteiler wird ${rein ? "eingesetzt" : "entfernt"}.`,
    "Das Photon erreicht einen der beiden Detektoren.",
    "Nach vielen Photonen werden die Klicks nach der jeweiligen Wahl sortiert.",
  ];
  return aufgabe(intro(`In einem Versuch zur späten Wahl braucht das Licht ${sg(flug, "ns")} vom ersten zum zweiten Strahlteiler.`), [
    step("Bringe den Ablauf in die richtige Reihenfolge.", [ordnen(rng, zeilen, "vom ersten bis zum letzten Ereignis")], "Bei der späten Wahl ist das Photon schon unterwegs, wenn entschieden wird.", zeilen.join("\n")),
    step("Wann muss die Wahl fallen, damit sie spät ist? Die Zeiten zählen ab dem ersten Strahlteiler.", [wahl(rng, `nach ${t0} ns`, [
      gr("kurz bevor das Photon den ersten Strahlteiler erreicht", "Ist das Photon dann schon zwischen den beiden Strahlteilern unterwegs?"),
      gr(`nach ${Math.round(1.1 * flug)} ns`, "Vergleiche diese Zeit mit der Laufzeit des Lichts. Wo ist das Photon dann?"),
      gr("kurz nach der Ankunft am Detektor", "Kann ein Aufbau noch etwas bewirken, wenn der Nachweis schon passiert ist?"),
    ])], "Zwischen welchen beiden Zeitpunkten ist das Photon unterwegs?", `Das Photon ist von 0 ns bis ${flug} ns unterwegs. Nur ${t0} ns liegen dazwischen.`),
  ]);
};

const mzSpaet2: Gen = (rng) => {
  const [L, t0] = pick(rng, LAUFWEGE);
  const flug = rund((L / C) * 1e9, 3);
  const rein = rng() < 0.7;
  const phi = pick(rng, [45, 60, 120, 135, 180, 240, 300]);
  const N = pick(rng, [400, 800, 1000, 1200]);
  const mit = Math.round((N * (1 + Math.cos(phi * RAD))) / 2);
  const n1 = rein ? mit : N / 2;
  const tol = Math.max(2, 0.02 * N);
  return aufgabe(intro(`Vom ersten zum zweiten Strahlteiler läuft das Licht ${sg(L, "m")}, die Phase ist ${phi}°. Ein Zufallsgenerator entscheidet ${sg(t0, "ns")} nach dem ersten Strahlteiler: Der zweite wird ${rein ? "eingesetzt" : "entfernt"}. Mit zweitem Strahlteiler und 0° kämen alle Photonen nach D₁.`), [
    step("Wie lange braucht das Licht vom ersten bis zum zweiten Strahlteiler?", [groesse(flug, "ns", "$t =$", ["ns", "s", "m"])], "Weg durch Lichtgeschwindigkeit. Rechne das Ergebnis dann in Nanosekunden um.", `$t = \\frac{s}{c} = \\frac{${L}\\,\\mathsf{m}}{3{,}00\\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}} = ${komma(flug)}\\,\\mathsf{ns}$. Die Wahl nach $${t0}\\,\\mathsf{ns}$ kommt also, während das Photon noch unterwegs ist.`),
    step(`Du führst den Versuch mit ${N} Photonen durch, immer mit dieser späten Wahl. Wie viele erwartest du in jedem Detektor?`, [satz("$N_1 =$ ", zahlGap(n1, { tolerance: tol })), satz("$N_2 =$ ", zahlGap(N - n1, { tolerance: tol }))], "Welcher Aufbau steht da, wenn das Photon ankommt?", rein
      ? `Mit dem Teiler überlagern sich die Wege: $N_1 = N\\cdot\\cos^2\\left(\\frac{${phi}^{\\circ}}{2}\\right) = ${n1}$.`
      : `Ohne den Teiler gehört jeder Detektor zu einem Weg: je $${N / 2}$, für jede Phase.`),
  ]);
};

/** Wer hat recht? (Kausalität, Nichtlokalität) */
const SPAET_STREIT: { lage: string; r: string; w: Falsch[]; e: string }[] = [
  { lage: "Die Wahl fällt, nachdem das Photon den ersten Strahlteiler passiert hat, und das Ergebnis passt trotzdem zum Aufbau beim Nachweis. Was folgt daraus?", r: "Vorher stand nicht fest, über welchen Weg das Photon geht.", w: [gr("Die spätere Wahl wirkt rückwärts und ändert den früher gewählten Weg.", "Niemand kann damit eine Nachricht in die Vergangenheit schicken. Was war vor der Wahl festgelegt?"), gr("Das Photon lief von Anfang an sicher als Welle über beide Wege.", "Der Aufbau stand beim Start noch nicht fest. Lässt sich dann über den Weg schon etwas sagen?")], e: "Aussagen über den Weg sind erst mit dem ganzen Aufbau sinnvoll, nichts wirkt rückwärts." },
  { lage: "Zwei Leute diskutieren: Verletzt der Versuch die Reihenfolge von Ursache und Wirkung?", r: "Nein, ein Signal in die Vergangenheit ist damit nicht möglich.", w: [gr("Ja, die spätere Wahl ändert rückwirkend den früher genommenen Weg.", "Kann man den früheren Weg überhaupt beobachten, ohne den Aufbau zu ändern?"), gr("Nein, weil die Wahl in Wahrheit schon vor dem Start feststand.", "Der Zufallsgenerator entscheidet erst, während das Photon unterwegs ist. Braucht man so eine Annahme?")], e: "Die Wahl lässt sich erst nach dem Nachweis an den Zählraten erkennen." },
  { lage: "Jemand sagt: Das Photon entscheidet am ersten Strahlteiler, ob es als Teilchen oder als Welle läuft. Was sagst du dazu?", r: "Das passt nicht zur späten Wahl.", w: [gr("Das stimmt, sonst könnte am Ende gar kein Muster entstehen.", "Wann wird hier entschieden, welcher Aufbau gilt?"), gr("Das stimmt, weil Licht immer eine Welle ist.", "Ohne den Teiler gibt es keine Phasenabhängigkeit. Passt das dann noch?")], e: "Eine Entscheidung am ersten Teiler könnte die spätere Wahl nicht kennen." },
  { lage: "Der zweite Strahlteiler wird eingesetzt, und die beiden Wege sind viele Meter voneinander entfernt. Wovon hängt das Ergebnis ab?", r: "Das Ergebnis hängt trotzdem von beiden Wegen ab.", w: [gr("Das Ergebnis hängt dann nur noch vom näheren Weg ab.", "Ändert man die Phase im fernen Weg, ändern sich die Zählraten. Was folgt?"), gr("Die Wege müssten dafür dicht beieinander liegen.", "Sie dürfen weit getrennt sein. Was heißt das für die Beschreibung?")], e: "Die Überlagerung betrifft den ganzen Aufbau, auch über große Entfernung." },
  { lage: "Kein Lichtsignal kann von der Wahl rechtzeitig zum ersten Strahlteiler gelangen. Was folgt daraus?", r: "Die Wahl kann das Geschehen dort nicht beeinflusst haben.", w: [gr("Die Wahl kann das Photon dort trotzdem noch umlenken.", "Womit sollte die Wahl den Ort erreichen, wenn nicht einmal Licht schnell genug ist?"), gr("Am ersten Strahlteiler steht der Ausgang der Wahl schon vorher fest.", "Der Zufallsgenerator entscheidet erst später. Kann das vorher dort bekannt sein?")], e: "Kein Signal kann die Wahl an den ersten Strahlteiler übermitteln, bevor das Photon dort ist." },
  { lage: "Bei entferntem Teiler klickt D₁ oder D₂ zufällig, bei eingesetztem Teiler hängt alles von der Phase ab. Wie lässt sich das erklären?", r: "Beides ergibt sich aus dem Aufbau beim Nachweis.", w: [gr("Schon beim ersten Strahlteiler steht fest, ob ein Muster entsteht.", "Stand die Wahl beim ersten Strahlteiler schon fest?"), gr("Die Detektoren beeinflussen die Wege von vorher.", "Die Detektoren zählen nur. Was bestimmt, wie man die Wege addiert?")], e: "Ob Zeiger addiert werden, bestimmt der Aufbau, in dem das Photon nachgewiesen wird." },
  { lage: "Die Wahl wird auf einem Zettel notiert, der erst nach dem Versuch geöffnet wird. Was zeigt sich beim Sortieren?", r: "Nach dem Sortieren passt jede Gruppe zu ihrem Aufbau.", w: [gr("Ohne den Zettel gibt es in keiner Gruppe ein Muster.", "Ändert das Notieren der Wahl den Aufbau?"), gr("Schon der Zettel legt das Ergebnis jedes einzelnen Photons fest.", "Der Zettel steht außerhalb des Aufbaus. Was entscheidet über das Ergebnis?")], e: "Eingesetzt hängen die Zählraten von der Phase ab, entfernt zählt jeder Detektor die Hälfte." },
  { lage: "Zwei Forschende vergleichen Versuche mit früher und später Wahl und finden gleiche Zählraten. Was folgt daraus?", r: "Der Zeitpunkt der Wahl spielt für die Zählraten keine Rolle.", w: [gr("Die späte Wahl kommt nur zu spät, um zu wirken.", "Dann müsste sich die Statistik unterscheiden. Tut sie das?"), gr("Die Messgeräte waren zu ungenau, um den Unterschied zu zeigen.", "Die Vorhersage ist für beide Fälle dieselbe. Passt das zum Versuch?")], e: "Die Vorhersage hängt nur vom Aufbau beim Nachweis ab." },
];

const mzSpaet3: Gen = (rng) => {
  const s = pick(rng, SPAET_STREIT);
  const phi = pick(rng, [45, 60, 120, 135, 180, 240, 300]);
  const M = pick(rng, [400, 800, 1000, 1200]);
  const mit = Math.round((M * (1 + Math.cos(phi * RAD))) / 2);
  const halb = M / 2;
  const tolerance = Math.max(2, 0.02 * M);
  const feld = (n: number) => zahlGap(n, { tolerance });
  const antworten = [mit, M - mit, halb, mit + halb, M - mit + halb];
  const summe = (n: number, nurMit: number) => zahlGap(n, { tolerance, ...(antworten.every((a) => Math.abs(a - nurMit) > tolerance) ? { fehler: [{ wert: nurMit, frage: "Stand bei allen Photonen der zweite Strahlteiler im Weg? Schau auf die beiden Zeilen darüber." }] } : {}) });
  return aufgabe(intro(`Ein Zufallsgenerator setzt den zweiten Strahlteiler ein oder nicht, während das Photon schon unterwegs ist. Bei ${M} Photonen wird er eingesetzt, bei ${M} nicht. Die Phase ist ${phi}°, mit Strahlteiler und 0° kämen alle nach D₁.`), [
    step("Welche Zählraten erwartest du, wenn du die Klicks nach der Wahl sortierst, und welche für alle zusammen?", [tabelle(["", "D₁", "D₂"], [
      [["eingesetzt"], [feld(mit)], [feld(M - mit)]],
      [["entfernt"], [feld(halb)], [feld(halb)]],
      [["alle zusammen"], [summe(mit + halb, 2 * mit)], [summe(M - mit + halb, 2 * (M - mit))]],
    ], true)], "Behandle jede Gruppe wie einen eigenen Versuch mit dem Aufbau, der beim Nachweis steht. Zähle dann zusammen.", `Eingesetzt: $N_1 = ${M}\\cdot\\cos^2\\left(\\frac{${phi}^{\\circ}}{2}\\right) = ${mit}$ und $N_2 = ${M - mit}$. Entfernt: je $${halb}$. Zusammen: $${mit + halb}$ und $${M - mit + halb}$.`),
    step(s.lage, [wahl(rng, s.r, s.w)], "Frage dich, was wirklich beobachtet werden kann und was nur gedacht wird.", s.e),
  ]);
};

// ---------------------------------------------------------------------------
// 7.5 Zustand, Präparation, Superposition

const BEGRIFF_BEISPIELE: Record<string, string[]> = {
  "Präparation": ["Man schickt Licht vor dem Versuch durch ein Filter.", "Man beschleunigt Elektronen mit fester Spannung, bevor man sie nutzt.", "Man bringt Atome vor dem Versuch in den Grundzustand.", "Man stellt eine Blende auf, durch die alle Photonen zuerst laufen."],
  "Zustand": ["Die Angabe „linear polarisiert unter 30°“ beschreibt ein Photon.", "Die Angabe, aus der alle Messwahrscheinlichkeiten folgen.", "Die Beschreibung „waagerecht polarisiert“, die für alle Photonen gleich gilt.", "Der Zeiger, der für ein Photon Richtung und Länge festhält."],
  "Superposition": ["Licht unter 45° ist eine Summe aus waagerechtem und senkrechtem Anteil.", "Zwei Wege im Interferometer gehen zugleich in die Rechnung ein.", "Zwei Zeiger werden addiert, bevor man die Länge quadriert.", "Ein Zustand wird aus zwei anderen Zuständen zusammengesetzt."],
  "Messung": ["Ein Analysator und ein Detektor liefern einen Klick oder keinen.", "Ein Schirm mit Detektorreihe meldet den Ort jedes Elektrons.", "Ein Zähler meldet, ob ein Photon hinter dem Filter ankommt.", "Ein Spannungssignal zeigt, an welchem Ausgang das Teilchen ist."],
};
const BEGRIFF_FRAGE: Record<string, string> = {
  "Präparation": "Wird hier am Aufbau etwas hergestellt, bevor gemessen wird?",
  "Zustand": "Ist das eine Beschreibung oder eine Handlung am Aufbau?",
  "Superposition": "Wird hier etwas aus zwei Anteilen zusammengesetzt?",
  "Messung": "Entsteht hier ein Ergebnis, zum Beispiel ein Klick oder ein Ort?",
};

const praep1: Gen = (rng) => {
  const paare = Object.entries(BEGRIFF_BEISPIELE).map(([begriff, b]) => ({ links: pick(rng, b), rechts: begriff }));
  return aufgabe(intro("Bei einem Versuch mit Licht gehören verschiedene Fachbegriffe zu verschiedenen Schritten."), [
    step("Ordne jedem Beispiel den passenden Begriff zu.", [zuordnen(rng, shuffled(rng, paare).map((p) => ({ ...p, grund: (gewaehlt: string) => BEGRIFF_FRAGE[gewaehlt]! })))], "Frage bei jedem Beispiel: Wird etwas getan, beschrieben, zusammengesetzt oder abgelesen?", paare.map((p) => `${p.rechts}: ${p.links}`).join("\n")),
  ]);
};

const praep2: Gen = (rng) => {
  const winkel = [0, 30, 45, 60, 90, 120, 150];
  const a = pick(rng, winkel);
  // nie senkrecht zueinander: sonst käme hinter Filter 2 kein Licht an
  const b = pick(rng, winkel.filter((x) => x !== a && Math.abs(x - a) !== 90));
  const d = pick(rng, [0, 30, 45, 60, 90, 30, 45, 60]);
  const c = (b + d) % 180;
  const prozent = rund(100 * Math.cos(d * RAD) ** 2, 3);
  const L = 4;
  const v = zeigerVektor(L, a);
  const szene: ZeigerSzene = { radius: L + 1, skala: 30, snap: 0.25, snapWinkel: 15 };
  const falsch = [
    { wert: rund(100 * Math.cos(d * RAD), 3), frage: "Das ist der Anteil der Zeigerlänge. Was macht man mit der Länge, um eine Wahrscheinlichkeit zu erhalten?" },
    { wert: rund(100 * Math.cos((c - a) * RAD) ** 2, 3), frage: "Welches Filter hat das Photon zuletzt passiert, bevor es Filter 3 trifft?" },
  ].filter((f, i, alle) => Math.abs(f.wert - prozent) > 2 && alle.findIndex((g) => Math.abs(g.wert - f.wert) < 2) === i);
  return aufgabe(intro(`Unpolarisiertes Licht läuft durch Filter 1 mit der Durchlassrichtung ${a}°, danach durch Filter 2 mit ${b}°. Winkel zählen ab der Waagerechten.`), [
    step("Zeichne den Zustand hinter Filter 1 als Zeiger mit 4 Kästchen Länge. Nimm einen Winkel von 0° bis unter 180°.", [{ t: "zeiger", szene, draw: { gap: "zeiger", ziele: [{ name: "Z", von: [0, 0], dx: v[0], dy: v[1], fest: true }], fehler: [{ pfeil: 0, dx: -v[0] || 0, dy: -v[1] || 0, remark: true, message: "Diese Richtung beschreibt dieselbe Schwingung. Zeichne den Zeiger aber mit einem Winkel von 0° bis unter 180°." }], tolWinkel: 6, tolLaenge: 0.08 } }], "In welche Richtung schwingt Licht, das ein Filter durchgelassen hat?", `Der Zeiger steht unter ${a}°: Das Filter hat den Zustand präpariert.`),
    step(`Hinter Filter 2 folgt Filter 3 mit ${c}°. Mit welcher Wahrscheinlichkeit kommt ein Photon von Filter 2 durch Filter 3?`, [satz("$P =$ ", zahlGap(prozent, { unit: "%", decimal: true, tolerance: 1, fehler: falsch }))], "Welche Schwingungsrichtung hat das Photon hinter Filter 2, und welchen Winkel bildet sie mit Filter 3?", `Hinter Filter 2 schwingt das Licht unter $${b}^{\\circ}$. Der Winkel zu Filter 3 ist $${d}^{\\circ}$, also $P = \\cos^2(${d}^{\\circ}) = ${komma(prozent / 100)}$.`),
    rng() < 0.5 ? step("Filter 1 bekommt eine andere Richtung, und es kommt weiter Licht durch Filter 2. Was gilt nun an Filter 3 für ein Photon hinter Filter 2?", [wahl(rng, "Die Wahrscheinlichkeit bleibt gleich.", [
      gr("Die Wahrscheinlichkeit ändert sich mit Filter 1.", "Welches Filter legt den Zustand fest, mit dem das Photon auf Filter 3 trifft?"),
      gr("Jetzt zählt der Winkel zwischen Filter 1 und Filter 3.", "Trifft das Photon direkt von Filter 1 auf Filter 3?"),
      gr("Jetzt zählt der Mittelwert von Filter 1 und Filter 2.", "Gemittelt wird nicht. Welche Richtung hat das Licht hinter Filter 2?"),
    ])], "Welches Filter vor Filter 3 bestimmt den Zustand?", "Filter 2 präpariert den Zustand neu. An Filter 3 zählt nur der Winkel zwischen Filter 2 und Filter 3.")
    : step("Was weiß man an einem Photon hinter Filter 2 noch über die Richtung von Filter 1?", [wahl(rng, "Nichts davon ist darin noch gespeichert.", [
      gr("Beide Richtungen stecken gleichzeitig darin.", "Ein Filter setzt eine neue Richtung. Bleibt die alte erhalten?"),
      gr("Der Mittelwert beider Richtungen ist darin.", "Gemittelt wird nicht. Welche Richtung bekommt das Licht am letzten Filter?"),
      gr("Die Richtung von Filter 1 bleibt darin erhalten.", "Hinter Filter 2 schwingt das Licht in dessen Richtung. Was wird dabei aus der alten?"),
    ])], "Bestimmt das letzte Filter den Zustand allein?", "Filter 2 präpariert einen neuen Zustand. Die frühere Richtung lässt sich nicht mehr erkennen."),
  ]);
};

const praep3: Gen = (rng) => {
  const a = pick(rng, [0, 30, 45, 90]);
  const d = pick(rng, [45, 30, 60, 45, 15, 75]);
  const N = pick(rng, [200, 400, 800, 1000, 1200]);
  const b = a + d;
  const L = 6;
  const Z = zeigerVektor(L, a);
  const par = rund(L * Math.cos(d * RAD), 4);
  const E2 = zeigerVektor(par, b);
  const p = rund(Math.cos(d * RAD) ** 2, 4);
  const n = Math.round(N * p);
  const szene: ZeigerSzene = { radius: L + 1, skala: 30, snap: 0.25, snapWinkel: 1, pfeile: [{ name: "Z", von: [0, 0], dx: Z[0], dy: Z[1], farbe: 1 }, { name: "A", von: [0, 0], dx: zeigerVektor(L, b)[0], dy: zeigerVektor(L, b)[1], farbe: "grau", gestrichelt: true }] };
  return aufgabe(intro(`Einzelne Photonen sind unter ${a}° polarisiert. Sie treffen auf einen Analysator unter ${b}° (gestrichelt).`), [
    step("Zeichne den Anteil des Zustands entlang des Analysators als Zeiger.", [{ t: "zeiger", szene, draw: { gap: "zeiger", ziele: [{ name: "Z_A", von: [0, 0], dx: E2[0], dy: E2[1], fest: true }], tolWinkel: 6, tolLaenge: 0.1 } }], "Fälle von der Spitze des Zeigers ein Lot auf die gestrichelte Richtung.", `Die Länge ist $6\\cdot\\cos(${d}^{\\circ}) \\approx ${komma(par, 3)}$ Kästchen, die Richtung ${b}°.`),
    step("Wie groß ist die Wahrscheinlichkeit, dass ein Photon durchkommt?", [satz("$P =$ ", zahlGap(rund(100 * p, 3), { unit: "%", decimal: true, tolerance: 1, fehler: [{ wert: rund(100 * Math.cos(d * RAD), 3), frage: "Das ist der Anteil der Zeigerlänge. Was macht man mit der Länge, um eine Wahrscheinlichkeit zu erhalten?" }] }))], "Vergleiche den Zeiger mit dem ganzen Zustand und bilde das Quadrat des Längenverhältnisses.", `$P = \\cos^2(${d}^{\\circ}) = ${komma(p)}$`),
    step(`Wie viele von ${N} Photonen erwartest du hinter dem Analysator?`, [satz("Anzahl: ", zahlGap(n, { tolerance: Math.max(2, 0.02 * N) }))], "Multipliziere die Zahl der Photonen mit der Wahrscheinlichkeit.", `$${N}\\cdot ${komma(p)} \\approx ${n}$`),
  ]);
};

// ---------------------------------------------------------------------------
// 7.6 Unbestimmtheit

const UNB_PAARE: { links: string; rechts: string }[][] = [
  [
    { links: "Der Spalt ist sehr schmal.", rechts: "Die Streuung des Ortes ist klein, die des Impulses quer groß." },
    { links: "Der Spalt ist sehr breit.", rechts: "Die Streuung des Ortes ist groß, die des Impulses quer klein." },
  ],
  [
    { links: "Die Messungen am Ort streuen kaum.", rechts: "Die Messungen am Impuls streuen stark." },
    { links: "Die Messungen am Impuls streuen kaum.", rechts: "Die Messungen am Ort streuen stark." },
  ],
  [
    { links: "Elektronen werden auf einen kleinen Bereich eingeschränkt.", rechts: "Ihr Impuls ist dann schlecht festgelegt." },
    { links: "Elektronen haben alle fast denselben Impuls.", rechts: "Ihr Ort ist dann schlecht festgelegt." },
  ],
  [
    { links: "Die Streuung des Ortes wird halbiert.", rechts: "Die kleinste mögliche Impulsstreuung verdoppelt sich." },
    { links: "Die Streuung des Ortes wird verdreifacht.", rechts: "Die kleinste mögliche Impulsstreuung sinkt auf ein Drittel." },
  ],
  [
    { links: "Eine Blende wird immer enger gestellt.", rechts: "Das Licht dahinter läuft stärker auseinander." },
    { links: "Eine Blende wird immer weiter geöffnet.", rechts: "Das Licht dahinter läuft fast geradeaus." },
  ],
];
const UNB_FRAGEN: { f: string; r: string; w: Falsch[] }[] = [
  { f: "Was sagt die Unbestimmtheitsrelation über Ort und Impuls?", r: "Ihre Streuungen sind nicht beide beliebig klein.", w: [gr("Messgeräte für Ort und Impuls sind zu ungenau.", "Bessere Geräte ändern das nicht. Was begrenzt die Streuung?"), gr("Den Ort eines Teilchens kann man niemals genau messen.", "Ein einzelner Ort lässt sich scharf messen. Was passiert dann mit dem Impuls?")] },
  { f: "Wie zeigt sich die Streuung in einem Experiment?", r: "Die Messwerte vieler gleicher Teilchen liegen verteilt.", w: [gr("Jede einzelne Messung liefert keinen Wert.", "Jede Messung liefert einen Wert. Wie ist es bei vielen Teilchen?"), gr("Nur ein fehlerhaftes oder schlecht eingestelltes Gerät erzeugt eine Streuung.", "Auch ideale Geräte zeigen sie. Woher kommt sie dann?")] },
  { f: "Warum merkt man die Unbestimmtheit bei einem Fußball nicht?", r: "$h$ ist so winzig, dass die Streuungen eines Balls unmessbar klein sind.", w: [gr("Sie gilt nur für sehr kleine Dinge wie Elektronen.", "Sie gilt für alle Dinge. Wie groß ist die Grenze im Vergleich zu den Werten eines Balls?"), gr("Ein Ball bewegt sich viel zu langsam dafür.", "Die Geschwindigkeit selbst steht nicht in der Grenze. Was steht darin?")] },
  { f: "Was bedeutet „gleich vorbereitet“ bei der Unbestimmtheit?", r: "Alle Teilchen kommen mit demselben Zustand an.", w: [gr("Alle Teilchen starten an genau demselben Ort.", "Dann wäre die Ortsstreuung null. Was ist gleich?"), gr("Alle Teilchen werden gleichzeitig gemessen.", "Sie dürfen nacheinander kommen. Was muss bei ihnen gleich sein?")] },
];

const unb1: Gen = (rng) => {
  const haupt = Math.floor(rng() * UNB_PAARE.length);
  // dritte Zuordnung aus einer anderen Familie, damit keine zweite Lösung entsteht (0 bis 2: Ort und Impuls, 3: Faktor, 4: Licht)
  const zusatz = haupt <= 2 ? 3 : haupt === 3 ? 4 : 3;
  const paare = [...UNB_PAARE[haupt]!, pick(rng, UNB_PAARE[zusatz]!)];
  const q = pick(rng, UNB_FRAGEN);
  return aufgabe(intro("Es geht um Ort und Impuls von Teilchen."), [
    step("Ordne jeder Situation die passende Folge zu.", [zuordnen(rng, shuffled(rng, paare).map((p) => ({ ...p, grund: "Ort und Impuls hängen zusammen: Wird die eine Streuung kleiner, was tut dann die andere?" })), ["Beide Streuungen sind gleichzeitig beliebig klein."])], "Kann beides zugleich sehr klein sein?", paare.map((p) => `${p.links} ${p.rechts}`).join("\n")),
    step(q.f, [wahl(rng, q.r, q.w)], "Geht es um die Geräte oder um die Teilchen selbst?", q.r),
  ]);
};

/** [λ in nm, D in m, b in mm, x1 in mm] so, dass das erste Minimum glatt ablesbar ist */
const SPALTE = [
  [600, 2, 0.1, 12], [600, 2, 0.15, 8], [600, 2, 0.2, 6], [600, 2, 0.08, 15], [600, 2, 0.12, 10],
  [500, 3, 0.25, 6], [640, 2, 0.16, 8], [450, 2, 0.09, 10], [600, 3, 0.18, 10], [650, 2, 0.13, 10],
  [500, 2, 0.125, 8], [600, 2, 0.24, 5], [600, 1.5, 0.06, 15],
] as const;

const unb2: Gen = (rng) => {
  const [lambda, D, b, x1] = pick(rng, SPALTE);
  const p = H / (lambda * 1e-9);
  const dp = rund((p * x1 * 1e-3) / D, 3);
  const xMax = Math.min(20, Math.ceil((1.5 * x1) / 5) * 5);
  const bild: Content = { t: "coord", xMin: -xMax, xMax, yMin: 0, yMax: 1.2, xStep: 1, xLabelEvery: 2, yStep: 0.1, yNumbers: false, xLabel: "Ort in mm", yLabel: "Anzahl", graphs: [{ fn: `(sin(pi*x/${x1}+0.00001)/(pi*x/${x1}+0.00001))^2`, domain: [-xMax, xMax] }] };
  // nur Faktoren, bei denen die neue Spaltbreite in ganzen Mikrometern aufgeht
  const faktor = pick(rng, [2, 3, 4, 5].filter((f) => Number.isInteger(Math.round(b * 1000) / f)));
  const neu = Math.round(b * 1000) / faktor / 1000;
  const ablesen = x1 <= 8 ? 0.5 : 1;
  return aufgabe([...intro(`Photonen mit ${sg(lambda, "nm", "λ")} fliegen durch einen ${sg(b, "mm")} breiten Spalt auf einen Schirm in ${sg(D, "m")} Abstand. Es gilt ${sg(H, "J*s", "h")}.`), bild], [
    step("Bis wohin reicht der helle Mittelbereich? Lies den Ort des ersten Minimums rechts der Mitte ab.", [satz("$x_1 =$ ", zahlGap(x1, { unit: "mm", tolerance: ablesen }))], "Suche die erste Stelle rechts von der Mitte, an der fast keine Photonen ankommen.", `Das erste Minimum liegt bei $x_1 = ${x1}\\,\\mathsf{mm}$.`),
    step(`Die meisten Photonen landen höchstens $x_1$ neben der Mitte. Schätze damit die Streuung des Querimpulses. ${KOMMA_AUFTRAG}`, [zehner("$\\Delta p \\approx$", dp, "kg*m/s", (1.05 * ablesen) / x1)], "Zuerst der Impuls eines Photons aus der Wellenlänge. Dann gilt näherungsweise: Verhältnis Querimpuls zu Impuls wie Ablenkung zu Abstand.", `$p = \\frac{h}{\\lambda} \\approx ${sg(rund(p, 3), "kg*m/s").slice(1, -1)}$ und $\\Delta p \\approx p\\cdot\\frac{x_1}{D} \\approx ${sg(dp, "kg*m/s").slice(1, -1)}$.`),
    step(`Der Spalt wird auf ${sg(neu, "mm")} verengt. Wo liegt dann das erste Minimum, und mit welchem Faktor ändert sich die Impulsstreuung?`, [
      satz("$x_1 =$ ", zahlGap(x1 * faktor, { unit: "mm", decimal: true, tolerance: ablesen * faktor, fehler: [{ wert: rund(x1 / faktor, 3), frage: "Wird das Muster bei engerem Spalt breiter oder schmaler?" }] })),
      satz("Faktor für $\\Delta p$: ", zahlGap(faktor, { decimal: true, fehler: [{ wert: rund(1 / faktor, 3), frage: "Wird die Streuung bei engerem Ort größer oder kleiner?" }, ...(faktor * faktor === x1 * faktor ? [] : [{ wert: faktor * faktor, frage: "Die Breite des Musters wächst wie $\\frac{1}{b}$, nicht wie $\\frac{1}{b^{2}}$." }])] })),
    ], "Vergleiche, wie sich die Lage des Minimums mit der Spaltbreite ändert.", `Der Spalt ist jetzt ${faktor}-mal so schmal, darum wird das Muster ${faktor}-mal so breit: $x_1 = ${x1 * faktor}\\,\\mathsf{mm}$, und auch $\\Delta p$ wird ${faktor}-mal so groß.`),
  ]);
};

const OBJEKTE = [
  { was: "Ein Elektron in einem Atom", dx: 1e-10, dxT: "0{,}1\\,\\mathsf{nm}", m: 9.11e-31, mT: "9{,}11\\cdot 10^{-31}\\,\\mathsf{kg}" },
  { was: "Ein Elektron in einem Quantenpunkt", dx: 5e-9, dxT: "5\\,\\mathsf{nm}", m: 9.11e-31, mT: "9{,}11\\cdot 10^{-31}\\,\\mathsf{kg}" },
  { was: "Ein Proton in einem Atomkern", dx: 1e-14, dxT: "10^{-14}\\,\\mathsf{m}", m: 1.67e-27, mT: "1{,}67\\cdot 10^{-27}\\,\\mathsf{kg}" },
  { was: "Ein Neutron in einem Neutronenstrahl mit enger Blende", dx: 2e-5, dxT: "20\\,\\mathsf{\\mu m}", m: 1.67e-27, mT: "1{,}67\\cdot 10^{-27}\\,\\mathsf{kg}" },
  { was: "Ein Fulleren-Molekül in einem Gitter-Versuch", dx: 5e-8, dxT: "50\\,\\mathsf{nm}", m: 1.2e-24, mT: "1{,}2\\cdot 10^{-24}\\,\\mathsf{kg}" },
  { was: "Ein Staubkorn", dx: 1e-6, dxT: "1\\,\\mathsf{\\mu m}", m: 1e-15, mT: "1{,}0\\cdot 10^{-15}\\,\\mathsf{kg}" },
  { was: "Ein Tennisball", dx: 1e-3, dxT: "1\\,\\mathsf{mm}", m: 0.058, mT: "58\\,\\mathsf{g}" },
  { was: "Ein Elektron in einem Draht-Abschnitt", dx: 1e-6, dxT: "1\\,\\mathsf{\\mu m}", m: 9.11e-31, mT: "9{,}11\\cdot 10^{-31}\\,\\mathsf{kg}" },
  { was: "Ein Atom in einer Falle", dx: 1e-7, dxT: "100\\,\\mathsf{nm}", m: 1.4e-25, mT: "1{,}4\\cdot 10^{-25}\\,\\mathsf{kg}" },
] as const;

/** Behauptete Messwerte für Δx·Δp als Vielfaches von h; erlaubt ist alles ab h/(4π) */
const BEHAUPTUNGEN = [
  { tex: "h", ok: true }, { tex: "3h", ok: true }, { tex: "\\frac{h}{2}", ok: true }, { tex: "\\frac{h}{\\pi}", ok: true }, { tex: "\\frac{h}{2\\pi}", ok: true },
  { tex: "\\frac{h}{8\\pi}", ok: false }, { tex: "\\frac{h}{10\\pi}", ok: false }, { tex: "\\frac{h}{20\\pi}", ok: false }, { tex: "\\frac{h}{40\\pi}", ok: false }, { tex: "\\frac{h}{100}", ok: false },
] as const;

const unb3: Gen = (rng) => {
  const o = pick(rng, OBJEKTE);
  const dp = rund(H / (4 * Math.PI * o.dx), 3);
  const dv = rund(H / (4 * Math.PI * o.dx * o.m), 3);
  const b = pick(rng, BEHAUPTUNGEN);
  const GEHT = "Das ist möglich, der Wert liegt über der Grenze.";
  const NICHT = "Das ist unmöglich, der Wert liegt unter der Grenze.";
  const letzte = step(`Jemand behauptet, für viele gleich vorbereitete Teilchen $\\Delta x\\cdot\\Delta p = ${b.tex}$ gemessen zu haben. Was sagst du dazu?`, [wahl(rng, b.ok ? GEHT : NICHT, [
    gr(b.ok ? NICHT : GEHT, "Rechne beide Werte als Vielfache von $h$ aus. Welcher ist größer?"),
    gr("Das hängt allein davon ab, wie genau die Messgeräte messen.", "Ist die Grenze eine Frage der Geräte oder der Teilchen?"),
    gr("Das ist unmöglich, es muss genau die Grenze sein.", "In der Grenze steht $\\geq$. Was erlaubt das Zeichen?"),
  ])], "Vergleiche den behaupteten Wert mit $\\frac{h}{4\\pi} \\approx 0{,}08\\,h$.", b.ok ? `$${b.tex}$ ist mindestens so groß wie $\\frac{h}{4\\pi}$ und damit erlaubt.` : `$${b.tex}$ ist kleiner als $\\frac{h}{4\\pi}$ und widerspricht der Grenze.`);
  return aufgabe(intro(`${o.was} hat die Ortsstreuung $\\Delta x = ${o.dxT}$ und die Masse $m = ${o.mT}$. Die Grenze lautet $\\Delta x\\cdot\\Delta p \\geq \\frac{h}{4\\pi}$ mit ${sg(H, "J*s", "h")}.`), [
    step(`Wie groß ist die Impulsstreuung mindestens? ${KOMMA_AUFTRAG}`, [zehner("$\\Delta p =$", dp, "kg*m/s", 0.03)], "Löse die Grenze nach der Impulsstreuung auf und rechne die Ortsstreuung in Meter um.", `$\\Delta p \\geq \\frac{h}{4\\pi\\cdot\\Delta x} \\approx ${sg(dp, "kg*m/s").slice(1, -1)}$`),
    step(`Wie groß ist damit die Streuung der Geschwindigkeit mindestens? ${KOMMA_AUFTRAG}`, [zehner("$\\Delta v =$", dv, "m/s", 0.03)], "Der Impuls ist Masse mal Geschwindigkeit. Achte auf die Einheit der Masse.", `$\\Delta v = \\frac{\\Delta p}{m} \\approx ${sg(dv, "m/s").slice(1, -1)}$`),
    letzte,
  ]);
};

// ---------------------------------------------------------------------------

const WTR: BlockDef["tools"] = { 1: "wtr", 2: "wtr", 3: "wtr" };

export const quantBBlocks: BlockDef[] = [
  block("quobj-photon-modell", photon1, photon2, photon3, WTR),
  block("quobj-photon-einzel", koinz1, koinz2, koinz3, { 2: "wtr" }),
  block("quobj-mz-aufbau", mzAufbau1, mzAufbau2, mzAufbau3, { 3: "wtr" }),
  block("quobj-mz-deutung", mzDeutung1, mzDeutung2, mzDeutung3, { 2: "wtr" }),
  block("quobj-mz-delayed", mzSpaet1, mzSpaet2, mzSpaet3, { 2: "wtr" }),
  block("quobj-praeparation", praep1, praep2, praep3, { 3: "wtr" }),
  block("quobj-unbestimmtheit", unb1, unb2, unb3, { 2: "wtr", 3: "wtr" }),
];
