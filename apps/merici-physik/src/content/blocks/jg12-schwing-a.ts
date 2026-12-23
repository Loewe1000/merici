// Jahrgang 12, Kapitel „Schwingungen“, Abschnitte 4.1 und 4.2 (Block-IDs schwing-*): Größen, Zeiger, Oszilloskop, Feder-Masse-Pendel,
// lineares Kraftgesetz, t-s-, t-v- und t-a-Diagramme und Energie. Eingaben sitzen in Diagrammen, Zeigerbildern und Säulenkonten.
import type { BlockDef, Content, CurveGap, Step } from "../types";
import { achsenName } from "../physik/diagramm";
import { groesseMath } from "../physik/formelLatex";
import { intro, step, tabelle, wahl, zahlGap, zahlText, zuordnen } from "../physik/formatkit";
import { skalaAblesen } from "../physik/skala";
import { between, block, pick, pickN, rund, shuffled, type Gen } from "./jg12-kit";

const zl = (v: number, stellen = 3) => zahlText(v, stellen).replace("-", "−");
const g = (v: number, einheit: string, symbol?: string, stellen = 3) => groesseMath(zl(v, stellen), einheit, symbol);
/** sauber ohne Gleitkommareste */
const c = (v: number) => Number(v.toPrecision(10));
/** Zahlenfeld mit Komma- und bei Bedarf Minus-Taste, damit auch typische Fehlerwerte eingebbar sind */
const feld: typeof zahlGap = (answer, extra = {}) => zahlGap(answer, { decimal: true, ...extra });
const WTR = { 1: "wtr", 2: "wtr", 3: "wtr" } as const;

const groesse = (
  answer: number, unit: string, label: string, units: string[], extra: { relTolerance?: number; unitMode?: "any" | "exact"; fehler?: { value: number; message: string }[] } = {},
): Content => ({
  t: "groesse",
  draw: { gap: "groesse", answer: rund(answer, 4), unit, unitMode: extra.unitMode ?? "any", relTolerance: extra.relTolerance ?? 0.02, label, units, ...(extra.fehler ? { fehler: extra.fehler } : {}) },
});

// ---------------------------------------------------------------------------
// Diagramme

/** Sinus als Vorschrift für coord.graphs: A·sin(2π·(x − d) : T) */
const sinusFn = (A: number, T: number, d = 0) => `${A}*sin(2*pi*(x-(${c(d)}))/${c(T)})`;
const sinusWert = (A: number, T: number, d: number, t: number) => Math.round(A * Math.sin((2 * Math.PI * (t - d)) / T) * 1e6) / 1e6;

interface Bild {
  T: number;
  /** Perioden im Fenster */
  n?: number;
  /** Raster je Viertelperiode (4) oder je Zwölftelperiode (12) */
  teile?: number;
  yMax: number;
  yStep: number;
  yLabelEvery?: number;
  y: string;
  xName?: string;
  extra?: Record<string, unknown>;
  /** Kästchen rechts neben dem Kurvenende für die Achsenbeschriftung (nur Anzeige; Standard 1, bei 12 Teilen 2) */
  rand?: number;
}

const diagramm = (b: Bild): Content => {
  const n = b.n ?? 2, teile = b.teile ?? 4;
  const xStep = c(b.T / teile);
  const extra = { ...(b.extra ?? {}) } as { graphs?: { fn: string; domain?: [number, number] }[]; draw?: unknown };
  const rand = extra.graphs && !extra.draw ? b.rand ?? (teile === 12 ? 2 : 1) : 0;
  if (rand) extra.graphs = extra.graphs!.map((graph) => ({ ...graph, domain: [0, c(n * b.T)] }));
  return {
    t: "coord", xMin: 0, xMax: c(n * b.T + rand * xStep), xStep, xLabelEvery: c(xStep * (teile === 4 ? 2 : 3)),
    yMin: c(-b.yMax), yMax: b.yMax, yStep: b.yStep, yLabelEvery: b.yLabelEvery ?? b.yStep,
    xLabel: b.xName ?? achsenName("t", "s"), yLabel: b.y, ...extra,
  } as Content;
};

/** Sinuskurve zum Zeichnen: y = a·sin(2π·(x − d) : T); d in [0, T), damit H und N der Lösung im Fenster liegen */
const sinusLuecke = (a: number, T: number, d: number): CurveGap => ({ gap: "curve", kind: "sin", answer: { a, b: (2 * Math.PI) / T, d: c(((d % T) + T) % T), e: 0 } });
const ZEICHNEN = "Setze H auf einen Hochpunkt und N auf den nächsten Schnittpunkt mit der waagerechten Achse.";

// ===========================================================================
// schwing-groessen: A, T, f, Phasenverschiebung

const groessenL1: Gen = (rng) => {
  const s = pick(rng, [
    { text: "Ein Wagen schwingt zwischen zwei Federn hin und her.", Ts: [1.2, 1.6, 2, 2.4] },
    { text: "Ein Gewicht an einer Schraubenfeder schwingt auf und ab.", Ts: [0.4, 0.8, 1.2, 1.6] },
    { text: "Das Ende einer eingespannten Blattfeder schwingt.", Ts: [0.4, 0.8] },
  ]);
  const T = pick(rng, s.Ts), A = between(rng, 2, 5), d = c(pick(rng, [0, 0.25, 0.5]) * T);
  const steps: Step[] = [
    step("Wie groß ist die Amplitude $\\hat{s}$?",
      [{ t: "text", parts: ["$\\hat{s} =$ ", feld(A, { unit: "cm", fehler: [{ wert: 2 * A, frage: "Von wo aus wird die Amplitude gemessen: vom tiefsten Punkt oder von der Mittellinie?" }] })] }],
      "Die Amplitude ist die größte Auslenkung aus der Ruhelage.", `Der höchste Punkt liegt ${zl(A)} cm über der Ruhelage, also ${g(A, "cm", "\\hat{s}")}.`),
    step("Wie groß ist die Periodendauer $T$?",
      [{ t: "text", parts: ["$T =$ ", feld(T, { unit: "s", tolerance: 0.03, fehler: [{ wert: c(T / 2), frage: "Ist die Kurve nach dieser Zeit schon wieder im selben Zustand, also gleiche Höhe und gleiche Richtung?" }, { wert: c(2 * T), frage: "Wie viele Schwingungen liegen in diesem Zeitraum?" }] })] }],
      "Suche zwei aufeinanderfolgende Hochpunkte und lies den zeitlichen Abstand ab.", `Von einem Hochpunkt zum nächsten vergehen ${g(T, "s", "T")}.`),
  ];
  return { intro: [...intro(`${s.text} Das Diagramm zeigt die Auslenkung.`), diagramm({ T, yMax: A + 1, yStep: 1, y: achsenName("s", "cm"), extra: { graphs: [{ fn: sinusFn(A, T, d) }] } })], steps, context: "A und T" };
};

const groessenL2: Gen = (rng) => {
  // Periodendauer (ms) und Amplitude (mm) passend zum Gegenstand
  const sz = pick(rng, [
    { text: "Die Membran eines Lautsprechers", Ts: [4, 5, 8, 10], As: [1, 2, 3], yStep: 1 },
    { text: "Das freie Ende eines eingespannten Stahllineals", Ts: [20, 25, 40, 50], As: [2, 3, 4], yStep: 1 },
    { text: "Die Nadel einer Nähmaschine", Ts: [40, 50, 80, 100], As: [10, 15], yStep: 5 },
    { text: "Ein Schwingtisch im Labor", Ts: [20, 40, 50], As: [1, 2, 3, 4], yStep: 1 },
  ]);
  const T = pick(rng, sz.Ts), A = pick(rng, sz.As), d = c(pick(rng, [0, 0.25, 0.5]) * T);
  const f = c(1000 / T);
  const steps: Step[] = [
    step("Lies die Periodendauer ab und gib sie in Sekunden an.",
      [groesse(T / 1000, "s", "$T =$", ["s", "ms", "Hz"], { unitMode: "exact", relTolerance: 0.03, fehler: [{ value: T, message: "Die Zeitachse ist in Millisekunden beschriftet. Wie viele Sekunden sind eine Millisekunde?" }] })],
      "Lies den Abstand zweier Hochpunkte in ms ab und rechne in s um.", `Ablesen: ${g(T, "ms", "T")}. In Sekunden: ${g(T / 1000, "s", "T")}.`,
      { hintRetry: "1000 ms sind eine Sekunde." }),
    step("Berechne die Frequenz $f$.",
      [groesse(f, "Hz", "$f =$", ["Hz", "kHz", "s", "ms"], { relTolerance: 0.03, fehler: [{ value: T, message: "Frequenz und Periodendauer sind verschiedene Größen. Wie viele Schwingungen passen in eine Sekunde?" }, { value: c(1 / T), message: "Der Kehrwert passt, aber in welcher Einheit hast du $T$ eingesetzt?" }] })],
      "Die Frequenz ist der Kehrwert der Periodendauer.", `$f = \\frac{1}{T}$\n$f = \\frac{1}{${zl(T / 1000).replace(",", "{,}")}\\,\\mathsf{s}}$, also ${g(f, "Hz", "f")}.`,
      { hintRetry: "Setze die Periodendauer in Sekunden in $f = \\frac{1}{T}$ ein." }),
  ];
  return {
    intro: [...intro(`${sz.text} schwingt. Das Diagramm zeigt die Auslenkung.`), diagramm({ T, yMax: A + sz.yStep, yStep: sz.yStep, y: achsenName("s", "mm"), xName: achsenName("t", "ms"), extra: { graphs: [{ fn: sinusFn(A, T, d) }] } })],
    steps, context: "f aus T",
  };
};

const groessenL3: Gen = (rng) => {
  const T = pick(rng, [0.8, 1.6, 2.4, 3.2]), A = between(rng, 2, 4);
  const achtel = between(rng, 1, 3), spaeter = rng() < 0.5;
  const dt = c((achtel * T) / 8), phi = achtel * 45;
  // Schwingung 2 ist um dt nach rechts (später) oder links (früher) verschoben
  const d2 = spaeter ? dt : -dt;
  const bild = diagramm({ T, teile: 8 as 4, yMax: A + 1, yStep: 1, y: achsenName("s", "cm"), extra: { graphs: [{ fn: sinusFn(A, T), label: "1" }, { fn: sinusFn(A, T, d2), label: "2", dashed: true, color: "coral" }] } });
  const steps: Step[] = [
    step("Um welche Zeit $\\Delta t$ sind die beiden Kurven gegeneinander verschoben? Gib den kleinsten Abstand an.",
      [{ t: "text", parts: ["$\\Delta t =$ ", feld(dt, { unit: "s", tolerance: c(T / 150), fehler: [{ wert: c(T - dt), frage: "Gibt es zwischen den Kurven noch einen kleineren Abstand gleicher Punkte?" }] })] }],
      "Nimm einen Hochpunkt von Kurve 1 und suche den nächstgelegenen Hochpunkt von Kurve 2.", `Gleiche Punkte liegen ${g(dt, "s", "\\Delta t")} auseinander.`),
    step("Wie groß ist die Phasenverschiebung $\\Delta\\varphi$ in Grad?",
      [{ t: "text", parts: ["$\\Delta\\varphi =$ ", feld(phi, { unit: "°", tolerance: 3, fehler: [{ wert: 360 - phi, frage: "Hast du den kleineren Abstand genommen?" }, { wert: c((dt / T) * 180), frage: "Eine volle Periode entspricht welchem Winkel?" }] })] }],
      "Eine ganze Periode entspricht 360°.", `$\\Delta\\varphi = \\frac{\\Delta t}{T} \\cdot 360°$, also ${zl(phi)}°.`,
      { hintRetry: `Bestimme zuerst die Periodendauer: Welcher Bruchteil von $T$ ist ${g(dt, "s")}?` }),
    step("Welche Aussage über die Schwingungen stimmt?",
      [wahl(rng, spaeter ? "Schwingung 2 läuft der Schwingung 1 nach." : "Schwingung 2 eilt der Schwingung 1 voraus.", [
        { text: spaeter ? "Schwingung 2 eilt der Schwingung 1 voraus." : "Schwingung 2 läuft der Schwingung 1 nach.", grund: "Nimm einen Hochpunkt von Kurve 1 und den nächstgelegenen von Kurve 2. Welcher der beiden kommt früher?" },
        { text: "Beide Schwingungen sind in Phase.", grund: "In Phase hätten beide ihre Hochpunkte zur selben Zeit." },
        { text: "Schwingung 2 hat eine andere Periodendauer.", grund: "Vergleiche die Abstände der Hochpunkte jeder Kurve für sich." },
      ])],
      "Nimm einen Hochpunkt von Kurve 1 und suche den nächstgelegenen Hochpunkt von Kurve 2 (weniger als eine halbe Periode entfernt). Liegt er früher oder später?", spaeter ? "Der nächstgelegene Hochpunkt von Kurve 2 kommt später als der von Kurve 1, also läuft Schwingung 2 nach." : "Der nächstgelegene Hochpunkt von Kurve 2 kommt früher als der von Kurve 1, also eilt Schwingung 2 voraus."),
  ];
  return { intro: [...intro("Zwei Pendel schwingen mit derselben Periodendauer. Die durchgezogene Kurve gehört zu Schwingung 1, die gestrichelte zu Schwingung 2."), bild], steps, context: "Phasenverschiebung" };
};

// ===========================================================================
// schwing-zeiger

const zeigerEin = (A: number, grad: number): Content => {
  const vek = (w: number) => {
    const a = (w * Math.PI) / 180;
    return { dx: c(Number((A * Math.cos(a)).toFixed(4))), dy: c(Number((A * Math.sin(a)).toFixed(4))) };
  };
  const soll = vek(grad);
  // jede falsche Raststellung bekommt eine Denkfrage, damit nie die Lage zur richtigen Richtung (senkrecht, entgegengesetzt) verraten wird
  const fehler = Array.from({ length: 24 }, (_, i) => i * 15).filter((w) => w !== ((grad % 360) + 360) % 360).map((w) => {
    const ist = vek(w);
    const andereHoehe = Math.sign(c(ist.dy)) !== Math.sign(soll.dy) && Math.abs(soll.dy) > 0.01;
    const andereSeite = Math.sign(c(ist.dx)) !== Math.sign(soll.dx) && Math.abs(soll.dx) > 0.01;
    const message = andereHoehe
      ? "Liegt die Auslenkung zu diesem Zeitpunkt über oder unter der Ruhelage? Wo muss dann die Zeigerspitze stehen?"
      : andereSeite
        ? "Steigt die Auslenkung zu diesem Zeitpunkt oder fällt sie? Das entscheidet über die Seite des Zeigers."
        : "Welcher Bruchteil der Periode ist bis zu diesem Zeitpunkt vergangen? Derselbe Bruchteil von 360° gehört zum Zeiger.";
    return { pfeil: 0, dx: ist.dx, dy: ist.dy, message, tag: andereHoehe ? "Höhe" : andereSeite ? "Seite" : "Winkel" };
  });
  return {
    t: "zeiger", szene: { radius: A, skala: 30, snapWinkel: 15 }, caption: "Der Ring Z ist die Zeigerspitze. Ein Kästchen ist 1 cm.",
    draw: { gap: "zeiger", ziele: [{ name: "Z", von: [0, 0], ...soll, fest: true, kreis: true }], fehler },
  } as Content;
};

const zeigerL1: Gen = (rng) => {
  const T = pick(rng, [1.2, 2.4, 3.6, 4.8]), A = between(rng, 3, 5);
  const [k1, k2] = pickN(rng, [1, 2, 3, 4, 5, 7, 8, 9, 10, 11], 2) as [number, number];
  const t1 = c((k1 * T) / 12), t2 = c((k2 * T) / 12);
  // Name neben die Kurve: beim Steigen oben links, beim Fallen oben rechts, an den Umkehrpunkten darüber bzw. darunter
  const lage = (k: number) => (k === 3 ? "n" : k === 9 ? "s" : k > 3 && k < 9 ? "ne" : "nw");
  const punkte = [{ at: [t1, sinusWert(A, T, 0, t1)], label: "P", place: lage(k1) }, { at: [t2, sinusWert(A, T, 0, t2)], label: "Q", place: lage(k2) }];
  // festes, hohes Fenster: So steht das Diagramm im Querformat neben dem Zeiger
  const bild = diagramm({ T, n: 1, teile: 12, rand: 0, yMax: 7, yStep: 1, yLabelEvery: 2, y: achsenName("s", "cm"), extra: { graphs: [{ fn: sinusFn(A, T) }], points: punkte } });
  const schritt = (buchstabe: string, k: number): Step => step(`Drehe den Zeiger so, dass er zum Punkt ${buchstabe} passt.`,
    [zeigerEin(A, k * 30)],
    "Der Zeiger dreht sich gegen den Uhrzeigersinn und steht bei $t = 0$ nach rechts. Welchen Teil der Periode hat er bis zum Punkt zurückgelegt?",
    `Bei ${buchstabe} ${k === 1 ? "ist" : "sind"} ${k} Zwölftel der Periode vergangen, der Zeiger hat ${k * 30}° überstrichen.`,
    { hintRetry: `Lies die Zeit bei ${buchstabe} ab. Eine Periode entspricht 360°.` });
  return {
    intro: [...intro("Ein Pendel schwingt harmonisch. Der Zeiger steht bei $t = 0$ nach rechts und dreht sich gegen den Uhrzeigersinn."), bild],
    steps: [schritt("P", k1), schritt("Q", k2)], context: "Zeiger zur Kurve",
  };
};

const zeigerL2: Gen = (rng) => {
  const T = pick(rng, [1.2, 2.4, 3.6, 4.8, 6]), A = between(rng, 2, 5);
  const k = pick(rng, [1, 2, 4, 5, 7, 8, 10, 11]), n = between(rng, 0, 2);
  const t = c(((12 * n + k) * T) / 12);
  const phi = k * 30, s = rund(A * Math.sin((phi * Math.PI) / 180), 3);
  return {
    context: "Auslenkung aus dem Zeiger",
    intro: intro(`Ein Körper schwingt harmonisch mit ${g(A, "cm", "\\hat{s}")} und ${g(T, "s", "T")}. Bei $t = 0$ geht er nach oben durch die Ruhelage, der Zeiger steht dann nach rechts.`),
    steps: [
      step(`Stelle den Zeiger für die Zeit ${g(t, "s", "t")} ein.`, [zeigerEin(A, phi)],
        "Wie viele ganze Perioden sind in dieser Zeit vergangen, und welcher Rest bleibt?", `Nach ganzen Perioden steht der Zeiger wieder am Anfang. Es bleiben ${k} Zwölftel, also ${phi}°.`,
        { hintRetry: "Teile $t$ durch $T$. Nur der Teil hinter dem Komma zählt für den Winkel." }),
      step("Berechne die Auslenkung $s$ zu dieser Zeit.",
        [{ t: "text", parts: ["$s =$ ", feld(s, {
          unit: "cm", signed: true, tolerance: 0.05,
          fehler: [{ wert: rund(A * Math.cos((phi * Math.PI) / 180), 3), frage: "Welche Projektion des Zeigers gibt die Auslenkung, die waagerechte oder die senkrechte?" }, { wert: -s, frage: "Steht die Zeigerspitze oberhalb oder unterhalb der Mitte?" }],
        })] }],
        "Die Auslenkung ist die senkrechte Projektion des Zeigers.", `$s = \\hat{s} \\cdot \\sin(\\varphi)$\n$s = ${zl(A)}\\,\\mathsf{cm} \\cdot \\sin(${phi}°)$, also ${g(s, "cm", "s")}.`,
        { hintRetry: `Rechne ${zl(A)} cm mal den Sinus des Zeigerwinkels.` }),
    ],
  };
};

const zeigerL3: Gen = (rng) => {
  const T = pick(rng, [0.8, 1.2, 1.6, 2.4]), A = between(rng, 2, 4);
  const phi0 = pick(rng, [0, 90, 180, 270]);
  // s(t) = A·sin(2π·t : T + φ₀) als Verschiebung d
  const d = c(phi0 === 0 ? 0 : phi0 === 90 ? -T / 4 : phi0 === 180 ? T / 2 : T / 4);
  const k = pick(rng, [1, 2, 3]);
  const phiK = (phi0 + k * 90) % 360;
  const anzeige: Content = {
    t: "zeiger", szene: { radius: A, skala: 30, pfeile: [{ name: "Z", von: [0, 0], dx: c(Math.round(A * Math.cos((phi0 * Math.PI) / 180) * 100) / 100), dy: c(Math.round(A * Math.sin((phi0 * Math.PI) / 180) * 100) / 100) }] },
    caption: "Stellung am Anfang, ein Kästchen ist 1 cm.",
  } as Content;
  return {
    context: "Kurve aus Zeigerumlauf",
    intro: [...intro(`Der Zeiger gehört zu einer Schwingung mit ${g(T, "s", "T")} und dreht sich gegen den Uhrzeigersinn.`), anzeige],
    steps: [
      step(`Zeichne das $t$-$s$-Diagramm der Schwingung. ${ZEICHNEN}`,
        [diagramm({ T, yMax: A + 1, yStep: 1, y: achsenName("s", "cm"), extra: { draw: [sinusLuecke(A, T, d)] } })],
        "Wo steht die Zeigerspitze bei $t = 0$, und wohin bewegt sie sich? Nach einer Viertelperiode ist der Zeiger um 90° gedreht.",
        `Bei $t = 0$ steht der Zeiger bei ${phi0}°. Alle ${g(T / 4, "s")} dreht er sich um 90° weiter.`,
        { hintRetry: "Bestimme $s$ nacheinander für $t = 0$, eine Viertelperiode und eine halbe Periode." }),
      step(`Stelle den Zeiger für ${g((k * T) / 4, "s", "t")} ein.`, [zeigerEin(A, phiK)],
        "Welcher Teil der Periode ist vergangen?", `${k === 1 ? "Es ist 1 Viertelperiode" : `Es sind ${k} Viertelperioden`} vergangen, der Zeiger hat sich um ${k * 90}° weitergedreht.`),
    ],
  };
};

// ===========================================================================
// schwing-registrieren: Oszilloskop

type Fehlwert = { value: number; message: string };
/** typische Fehlerwerte, ohne solche, die noch als richtig gelten oder doppelt sind */
const ohneTreffer = (answer: number, tol: number, fehler: Fehlwert[]): Fehlwert[] => {
  const belegt = [answer];
  return fehler.filter((f) => {
    const wert = rund(f.value, 4);
    if (belegt.some((v) => Math.abs(v - wert) <= Math.max(1.5 * tol, Math.abs(v) * 0.03))) return false;
    belegt.push(wert);
    return true;
  }).map((f) => ({ ...f, value: rund(f.value, 4) }));
};
/** hängt an die erste Lücke eines Schritts typische Fehler (Zahlenfeld: mistakes, Größe: fehler) */
const mitFehlern = (schritt: Step, liste: (answer: number) => Fehlwert[]): Step => ({
  ...schritt,
  content: schritt.content.map((node): Content => {
    if (node.t === "groesse") {
      const d = node.draw;
      const tol = d.absTolerance ?? Math.abs(d.answer) * (d.relTolerance ?? 0);
      return { ...node, draw: { ...d, fehler: ohneTreffer(d.answer, tol, liste(d.answer)) } };
    }
    if (node.t === "text") {
      return { ...node, parts: node.parts.map((part) => (typeof part === "object" && "gap" in part && part.gap === "number" ? { ...part, mistakes: ohneTreffer(part.answer, part.tolerance ?? 0, liste(part.answer)) } : part)) };
    }
    return node;
  }),
});

const oszi = (stufe: 1 | 2): Gen => (rng) => {
  const a = skalaAblesen({ art: "oszilloskop", stufe }, rng);
  const geraet = a.geraet as Extract<typeof a.geraet, { art: "oszilloskop" }>;
  const { periode, amplitude } = geraet.kurve;
  const kaestchen = (w: number): Fehlwert[] => [
    { value: w / 2, message: "Ist die Kurve nach dieser Strecke schon wieder im selben Zustand, also gleiche Höhe und gleiche Richtung?" },
    { value: 2 * w, message: "Wie viele Schwingungen liegen auf dieser Strecke?" },
  ];
  const zeit = (w: number): Fehlwert[] => [
    { value: periode, message: "Du hast die Anzahl der Kästchen eingetragen. Wie viel Zeit gehört zu einem Kästchen?" },
    { value: w / 2, message: "Ist die Kurve nach dieser Zeit schon wieder im selben Zustand, also gleiche Höhe und gleiche Richtung?" },
    { value: 2 * w, message: "Wie viele Schwingungen liegen in diesem Zeitraum?" },
  ];
  const frequenz = (w: number): Fehlwert[] => [
    { value: w / 1000, message: "Der Kehrwert passt, aber in welcher Einheit hast du $T$ eingesetzt?" },
    { value: (periode * geraet.zeit) * 1000, message: "Frequenz und Periodendauer sind verschiedene Größen. Wie viele Schwingungen passen in eine Sekunde?" },
  ];
  const spannung = (w: number): Fehlwert[] => [
    { value: 2 * w, message: "Von wo aus wird der Scheitelwert gemessen: vom tiefsten Punkt oder von der Mittellinie?" },
    { value: amplitude, message: "Du hast die Anzahl der Kästchen eingetragen. Wie viel Spannung gehört zu einem Kästchen?" },
  ];
  const spannungsSatz = "Wie groß ist der Scheitelwert der Spannung, von der Mittellinie aus gemessen?";
  const plan = stufe === 1
    ? [{ satz: "Wie groß ist die Periodendauer $T$? Die Zeit je Kästchen steht unter dem Schirm.", fehler: zeit }, { satz: spannungsSatz, fehler: spannung }]
    : [{ satz: "Wie viele Kästchen ist eine Periode lang?", fehler: kaestchen }, { satz: "Wie groß ist die Periodendauer $T$?", fehler: zeit }, { satz: "Berechne die Frequenz $f$.", fehler: frequenz }, { satz: spannungsSatz, fehler: spannung }];
  const steps = a.steps.map((schritt, i) => mitFehlern({ ...schritt, instruction: plan[i]!.satz }, plan[i]!.fehler));
  return { intro: a.intro, steps, context: "Oszillogramm ablesen" };
};

const oszilloskopBild = (zeit: number, spannung: number, periode: number, amplitude: number): Content => ({
  t: "skala",
  geraet: {
    art: "oszilloskop", zeit: zeit / 1000, spannung, zeitText: "?", spannungText: `${zl(spannung)} V`,
    kurve: { form: "sinus", amplitude, periode, phase: 0 },
  },
}) as Content;

/** Frequenz (Hz) und Scheitelwert (V) passend zur Quelle */
const QUELLEN = [
  { text: "einen Tongenerator", fs: [20, 40, 100, 200, 400, 1000, 2000], us: [1.2, 1.5, 2.4, 3, 6, 8] },
  { text: "einen Funktionsgenerator", fs: [20, 40, 100, 200, 400, 1000, 2000], us: [1.2, 1.5, 2.4, 3, 6, 8] },
  { text: "ein Mikrofon mit Verstärker vor einer Stimmgabel", fs: [200, 400, 1000, 2000], us: [0.3, 0.6, 1.2, 1.5] },
] as const;

/** Stufen der Zeitbasis am Oszilloskop: 1, 2 oder 5 mal eine Zehnerpotenz */
const istStufe = (v: number) => [1, 2, 5].includes(c(v / 10 ** Math.floor(Math.log10(v) + 1e-9)));

const osziL3: Gen = (rng) => {
  const sz = pick(rng, QUELLEN);
  const f = pick<number>(rng, sz.fs);
  const T = c(1000 / f); // ms
  const U = pick<number>(rng, sz.us);
  const tDiv = c(T / 5);
  const spannungen = [0.1, 0.2, 0.5, 1, 2, 5];
  const uDiv = spannungen.find((v) => U / v <= 4)!;
  const stelle = spannungen.indexOf(uDiv);
  const von = Math.min(Math.max(0, stelle - 1), spannungen.length - 4);
  const auswahl = spannungen.slice(von, von + 4);
  // zweite Einstellung: n Perioden auf 10 Kästchen, wieder eine am Gerät übliche Stufe
  const n = pick(rng, [2.5, 4, 5].filter((k) => istStufe((k * T) / 10)));
  const neu = c((n * T) / 10);
  return {
    context: "Zeitbasis wählen",
    intro: intro(`Du schließt ${sz.text} an ein Oszilloskop an. Die Spannung hat ${g(f, "Hz", "f")} und den Scheitelwert ${g(U, "V", "U_0")}. Der Schirm hat 10 Kästchen nach rechts und je 4 Kästchen nach oben und unten.`),
    steps: [
      step("Wie groß ist die Periodendauer $T$?", [groesse(T, "ms", "$T =$", ["ms", "s", "Hz"], { relTolerance: 0.02, fehler: [{ value: f, message: "Du hast die Frequenz eingetragen. Wie lange dauert eine einzige Schwingung?" }] })],
        "Die Periodendauer ist der Kehrwert der Frequenz.", `$T = \\frac{1}{f}$, also ${g(T, "ms", "T")}.`),
      step("Auf dem Schirm sollen genau zwei Perioden zu sehen sein. Welche Zeit je Kästchen stellst du ein?",
        [{ t: "text", parts: ["Zeit je Kästchen: ", feld(tDiv, { unit: "ms", relTolerance: 0.02, fehler: [{ wert: c(T / 10), frage: "Wie viele Perioden siehst du bei dieser Einstellung?" }, { wert: c(T / 2), frage: "Die Zeit je Kästchen mal 10 Kästchen ergibt die ganze Breite. Passt das zu zwei Perioden?" }] })] }],
        "Zwei Perioden müssen genau die ganze Breite füllen.", `Zwei Perioden dauern ${g(2 * T, "ms")}. Verteilt auf 10 Kästchen ergibt das ${g(tDiv, "ms")} je Kästchen.`,
        { hintRetry: "Berechne zuerst, wie lange zwei Perioden dauern." }),
      step("Welche Spannung je Kästchen stellst du ein, damit die Kurve möglichst groß, aber nicht abgeschnitten ist?",
        [wahl(rng, `${zl(uDiv)} V`, auswahl.filter((v) => v !== uDiv).map((v) => ({
          text: `${zl(v)} V`,
          grund: U / v > 4 ? "Wie viele Kästchen hoch wäre der Scheitelwert dann? Passt das auf den Schirm?" : "Die Kurve passt, wäre aber kleiner als nötig. Gibt es eine empfindlichere Stufe, bei der sie noch passt?",
        })))],
        "Der Scheitelwert braucht Platz in den 4 Kästchen über der Mitte.", `Bei ${zl(uDiv)} V je Kästchen ist der Scheitelwert ${zl(U / uDiv)} Kästchen hoch.`),
      step("Jetzt wurde nur die Zeitbasis verstellt, die Spannung ist dieselbe. Welche Zeit je Kästchen ist eingestellt?",
        [
          oszilloskopBild(neu, uDiv, c(T / neu), U / uDiv),
          { t: "text", parts: ["Zeit je Kästchen: ", feld(neu, { unit: "ms", relTolerance: 0.02, mistakes: ohneTreffer(neu, neu * 0.02, [
            { value: tDiv, message: "Zähle die Perioden auf diesem Schirm neu. Sind es noch genauso viele wie vorher?" },
            { value: T / 10, message: "Wie viele Perioden passen hier auf die ganze Breite?" },
            { value: n * T, message: "Das ist die Zeit für die ganze Breite. Wie viel davon gehört zu einem Kästchen?" },
          ]) })] },
        ],
        "Zähle, wie viele Perioden auf die 10 Kästchen passen. Wie lange dauern sie zusammen?", `Auf den Schirm passen ${zl(n)} Perioden, zusammen ${g(n * T, "ms")}. Geteilt durch 10 Kästchen sind das ${g(neu, "ms")} je Kästchen.`),
    ],
  };
};

// ===========================================================================
// schwing-federpendel-t

const PENDEL_SZENEN = ["Ein Gewicht hängt an einer Schraubenfeder und schwingt.", "Ein Wagen schwingt auf einer Luftkissenbahn an einer Feder.", "Ein Sensorkopf sitzt auf einer Feder und wird angestoßen."];
const periodendauer = (m: number, D: number) => 2 * Math.PI * Math.sqrt(m / D);

const federL1: Gen = (rng) => {
  const m = pick(rng, [100, 150, 200, 250, 400, 500]), D = pick(rng, [10, 20, 25, 40, 50]);
  const T = periodendauer(m / 1000, D);
  return {
    context: "T berechnen",
    intro: intro(`${pick(rng, PENDEL_SZENEN)} Masse ${g(m, "g", "m")}, Federkonstante ${g(D, "N/m", "D")}.`),
    steps: [
      step("Gib die Masse in Kilogramm an.", [{ t: "text", parts: ["$m =$ ", feld(c(m / 1000), { unit: "kg", tolerance: 0.001, fehler: [{ wert: c(m / 100), frage: "Wie viele Gramm sind ein Kilogramm?" }] })] }],
        "1 kg sind 1000 g.", `${g(m, "g")} sind ${g(m / 1000, "kg", "m")}.`),
      step("Berechne die Periodendauer $T$. Es gilt $T = 2\\pi \\cdot \\sqrt{\\frac{m}{D}}$.",
        [groesse(T, "s", "$T =$", ["s", "ms", "Hz"], { fehler: [
          { value: rund(2 * Math.PI * (m / 1000 / D), 4), message: "Schau noch einmal auf die Formel: Was steht über $\\frac{m}{D}$?" },
          { value: rund(periodendauer(m, D), 4), message: "In welcher Einheit hast du die Masse eingesetzt?" },
          { value: rund(Math.sqrt(m / 1000 / D), 4), message: "Fehlt ein Faktor vor der Wurzel?" },
        ] })],
        "Setze die Masse in kg und die Federkonstante ein. Ziehe erst die Wurzel.", `$T = 2\\pi \\cdot \\sqrt{\\frac{${zl(m / 1000).replace(",", "{,}")}\\,\\mathsf{kg}}{${D}\\,\\mathsf{\\frac{N}{m}}}}$, also ${g(T, "s", "T")}.`,
        { hintRetry: "Rechne zuerst den Bruch unter der Wurzel aus." }),
    ],
  };
};

const SCHNELLER = "Schwingt der Körper nach dieser Änderung schneller oder langsamer?";
const WIE_STARK = "Wächst oder sinkt $T$ so stark wie die geänderte Größe? Schau, wie sie in der Formel steht.";
const KOMMT_VOR = "Steht die geänderte Größe in der Formel für $T$?";
/** falsch: [Faktor, Grund] der Ablenker (Wurzel vergessen, Richtung vertauscht, unverändert) */
const FAKTOREN: { satz: string; faktor: number; erkl: string; falsch: [number, string][] }[] = [
  { satz: "Die Masse wird vervierfacht.", faktor: 2, erkl: "$T$ wächst mit $\\sqrt{m}$: $\\sqrt{4} = 2$.", falsch: [[4, WIE_STARK], [0.5, SCHNELLER], [1, KOMMT_VOR]] },
  { satz: "Die Federkonstante wird vervierfacht.", faktor: 0.5, erkl: "$T$ sinkt mit $\\sqrt{D}$: $\\frac{1}{\\sqrt{4}} = \\frac{1}{2}$.", falsch: [[2, SCHNELLER], [0.25, WIE_STARK], [1, KOMMT_VOR]] },
  { satz: "Die Masse wird verneunfacht.", faktor: 3, erkl: "$\\sqrt{9} = 3$.", falsch: [[9, WIE_STARK], [1 / 3, SCHNELLER], [1, KOMMT_VOR]] },
  { satz: "Die Masse und die Federkonstante werden beide verdoppelt.", faktor: 1, erkl: "In $\\frac{m}{D}$ kürzt sich der Faktor 2.", falsch: [[2, "Werden sich die beiden Änderungen verstärken? Schau, wo $m$ und wo $D$ im Bruch steht."], [Math.SQRT2, "Hier ist nur die Masse berücksichtigt. Was macht gleichzeitig die Federkonstante?"], [Math.SQRT1_2, "Hier ist nur die Feder berücksichtigt. Was macht gleichzeitig die Masse?"]] },
  { satz: "Die Masse wird verdoppelt.", faktor: Math.SQRT2, erkl: "$T$ wächst mit $\\sqrt{m}$: Faktor $\\sqrt{2}$.", falsch: [[2, WIE_STARK], [Math.SQRT1_2, SCHNELLER], [1, KOMMT_VOR]] },
  { satz: "Die Federkonstante wird verdoppelt.", faktor: Math.SQRT1_2, erkl: "Faktor $\\frac{1}{\\sqrt{2}}$.", falsch: [[Math.SQRT2, SCHNELLER], [0.5, WIE_STARK], [1, KOMMT_VOR]] },
];
const faktorText = (f: number): string => {
  const namen: [number, string][] = [[2, "Sie verdoppelt sich."], [0.5, "Sie halbiert sich."], [3, "Sie verdreifacht sich."], [1, "Sie bleibt gleich."], [Math.SQRT2, "Sie wird $\\sqrt{2}$-mal so groß."], [Math.SQRT1_2, "Sie wird $\\frac{1}{\\sqrt{2}}$-mal so groß."], [4, "Sie vervierfacht sich."], [9, "Sie wird neunmal so groß."], [0.25, "Sie wird ein Viertel so groß."], [1 / 3, "Sie wird ein Drittel so groß."]];
  return namen.find(([v]) => Math.abs(v - f) < 1e-6)![1];
};

const federL2: Gen = (rng) => {
  const fall = pick(rng, FAKTOREN);
  // Federn X und Y der Simulation: Federkonstante nicht aufgedruckt
  const feder = pick(rng, [{ wert: 4, name: "X", D: 16 }, { wert: 5, name: "Y", D: 25 }]);
  const m = pick(rng, [150, 200, 250, 300, 350, 400, 450, 500]);
  const T = periodendauer(m / 1000, feder.D);
  // gestoppte Zeit für mehrere Schwingungen, auf drei gültige Ziffern gerundet
  const anzahl = pick(rng, [5, 8, 12, 20]);
  const gesamt = Number((anzahl * T).toPrecision(3));
  const Tm = gesamt / anzahl;
  return {
    context: "Faktoren und D aus Messung",
    intro: intro(`Du untersuchst ein Federpendel. Für die Messung hängst du ${g(m, "g", "m")} an die Feder ${feder.name}, deren Federkonstante nicht aufgedruckt ist.`),
    steps: [
      step(`${fall.satz} Wie ändert sich die Periodendauer $T$?`,
        [wahl(rng, faktorText(fall.faktor), fall.falsch.map(([v, grund]) => ({ text: faktorText(v), grund })))],
        "$T$ hängt von der Wurzel aus $\\frac{m}{D}$ ab.", fall.erkl),
      mitFehlern(step(`Für ${anzahl} Schwingungen stoppst du ${g(gesamt, "s")}. Wie groß ist die Periodendauer $T$?`,
        [{ t: "text", parts: ["$T =$ ", feld(rund(Tm, 3), { unit: "s", relTolerance: 0.02 })] }],
        "Teile die gestoppte Zeit durch die Anzahl der Schwingungen.", `$T = \\frac{${zl(gesamt).replace(",", "{,}")}\\,\\mathsf{s}}{${anzahl}}$, also ${g(Tm, "s", "T")}.`),
      () => [
        { value: gesamt, message: "Das ist die Zeit für alle Schwingungen. Wie lange dauert eine?" },
        { value: anzahl / gesamt, message: "Du hast berechnet, wie viele Schwingungen in eine Sekunde passen. Gefragt ist die Dauer einer Schwingung." },
      ]),
      step(`Berechne die Federkonstante $D$ der Feder ${feder.name}.`,
        [groesse(feder.D, "N/m", "$D =$", ["N/m", "N", "kg/m", "s"], { relTolerance: 0.06, fehler: [{ value: rund((2 * Math.PI * m) / 1000 / T, 4), message: "Schau, ob du beide Seiten quadriert hast, bevor du nach $D$ umstellst." }] })],
        "Löse $T = 2\\pi \\cdot \\sqrt{\\frac{m}{D}}$ nach $D$ auf.", `$D = \\frac{4\\pi^{2} \\cdot m}{T^{2}}$, also etwa ${g(feder.D, "N/m", "D")}.`,
        { hintRetry: "Quadriere die Gleichung zuerst, dann löst du nach $D$ auf." }),
    ],
  };
};

const federL3: Gen = (rng) => {
  const D = pick(rng, [10, 12, 16, 20, 25, 32, 40, 50]);
  const ms = [0.1, 0.2, 0.3, 0.4, 0.5];
  const werte = ms.map((m) => ({ m, w: Math.sqrt(m), T: Math.round(periodendauer(m, D) * (1 + (rng() - 0.5) * 0.03) * 100) / 100 }));
  const steigung = werte.reduce((s, p) => s + p.w * p.T, 0) / werte.reduce((s, p) => s + p.w * p.w, 0);
  const Tmax = Math.max(...werte.map((p) => p.T));
  const yStep = Tmax > 1 ? 0.2 : 0.1;
  // Der Anfasser der Ursprungsgeraden liegt bei x = 1, dort muss die Gerade noch im Fenster sein
  const yMax = c(Math.ceil(Math.max(Tmax * 1.15, steigung * 1.05) / yStep) * yStep);
  const punkte = werte.map((p) => [rund(p.w, 3), p.T] as [number, number]);
  const coord = (extra: Record<string, unknown>): Content => ({
    t: "coord", xMin: 0, xMax: 1.2, xStep: 0.1, xLabelEvery: 0.2, yMin: 0, yMax, yStep, yLabelEvery: c(2 * yStep),
    xLabel: "√m in √kg", yLabel: achsenName("T", "s"), ...extra,
  }) as Content;
  const rechnen = new Set(pickN(rng, [0, 1, 2, 3, 4], 3));
  const gerade: CurveGap = {
    gap: "curve", kind: "line", answer: { m: rund(steigung, 6), b: 0 }, throughOrigin: true, snap: 1, snapY: yStep / 4,
    band: { at: [punkte[0]![0], punkte[4]![0]], tol: 1e-6 }, fitTo: { points: punkte, maxWorse: rund(0.04 * Tmax, 3) },
  };
  const x2 = 0.6, y2 = rund(steigung * x2, 3);
  const einheit = "$\\frac{\\mathsf{s}}{\\sqrt{\\mathsf{kg}}}$";
  return {
    context: "Messreihe und Ausgleichsgerade",
    intro: intro("Du hängst verschiedene Massen an dieselbe Feder und misst jeweils die Periodendauer. Aus den Werten bestimmst du die Federkonstante $D$."),
    steps: [
      step("Ergänze die fehlenden Werte von $\\sqrt{m}$. Runde auf drei gültige Ziffern.",
        [tabelle(["$m$ in $\\mathsf{kg}$", "$T$ in $\\mathsf{s}$", "$\\sqrt{m}$ in $\\sqrt{\\mathsf{kg}}$"], werte.map((p, i) => [[zl(p.m)], [zl(p.T)], [rechnen.has(i) ? feld(rund(p.w, 3), { relTolerance: 0.01 }) : zl(p.w)]]))],
        "Ziehe die Wurzel aus dem Zahlenwert der Masse.", `Die Werte sind ${werte.map((p) => zl(p.w)).join("; ")}.`),
      step("Zeichne die Ausgleichsgerade durch den Ursprung. Setze dazu den Punkt P.",
        [coord({ dots: punkte, draw: [gerade] })],
        "Die Gerade soll möglichst gut zu allen Punkten passen, nicht durch jeden einzeln.", `Die Gerade geht durch den Ursprung und etwa durch (${zl(x2)} | ${zl(y2)}).`),
      step(`Lies im Dreieck zuerst $\\Delta T$ in $\\mathsf{s}$ ab. Berechne dann die Steigung $m_{G}$ in ${einheit}.`,
        [coord({ dots: punkte, graphs: [{ fn: `${rund(steigung, 6)}*x` }], slopes: [{ at: [0.2, rund(steigung * 0.2, 4)], dx: 0.4, dy: rund(steigung * 0.4, 4), dxLabel: "0,4 √kg", dyLabel: feld(rund(steigung * 0.4, 3), { tolerance: rund(yStep * 0.2, 2) }) }] }),
          { t: "text", parts: ["$m_{G} =$ ", feld(rund(steigung, 3), { relTolerance: 0.07, // Kehrwert nur, wenn er sich klar von der Steigung und vom Wert am Dreieck unterscheidet
            fehler: [{ wert: rund(1 / steigung, 3), frage: "Was steht im Zähler der Steigung: der Unterschied nach oben oder nach rechts?" }]
              .filter((f) => Math.abs(f.wert - steigung) > 0.1 * steigung && Math.abs(f.wert - steigung * 0.4) > yStep) })] }],
        "Die Steigung ist der Unterschied nach oben geteilt durch den Unterschied nach rechts.", `$m_{G} = \\frac{\\Delta T}{\\Delta \\sqrt{m}}$, also etwa ${zl(steigung)}.`),
      step("Aus $T = \\frac{2\\pi}{\\sqrt{D}} \\cdot \\sqrt{m}$ folgt, was die Steigung bedeutet. Berechne $D$.",
        [groesse((2 * Math.PI / steigung) ** 2, "N/m", "$D =$", ["N/m", "N", "kg/m", "s"], { relTolerance: 0.16, fehler: [{ value: rund((2 * Math.PI) / steigung, 4), message: "Die Steigung ist $\\frac{2\\pi}{\\sqrt{D}}$. Welchen Schritt brauchst du noch, um die Wurzel loszuwerden?" }] })],
        "Die Steigung ist der Faktor vor $\\sqrt{m}$. Löse nach $D$ auf.", `$D = \\left(\\frac{2\\pi}{m_{G}}\\right)^{2}$, also etwa ${g((2 * Math.PI / steigung) ** 2, "N/m", "D")}.`,
        { hintRetry: "Setze $m_{G} = \\frac{2\\pi}{\\sqrt{D}}$ und quadriere beide Seiten." }),
    ],
  };
};

// ===========================================================================
// schwing-kraftgesetz (eA)

type Art = "linear" | "kubisch" | "konstant" | "abstossend" | "knick";
/** Anordnungen ohne Hinweis auf das Kraftgesetz; je Art mehrere Steigungen */
const KENNLINIEN: { art: Art; namen: string[]; fns: string[]; grund: string }[] = [
  { art: "linear", namen: ["Ein Wagen an einer Schraubenfeder", "Ein Wagen zwischen zwei gespannten Schraubenfedern", "Wasser, das in einem U-Rohr hin und her schwingt", "Ein schwimmender Holzzylinder, der etwas eingetaucht wird"], fns: ["-0.5*x", "-0.7*x", "-0.9*x"], grund: "Wie ändert sich hier die Kraft, wenn die Auslenkung doppelt so groß wird?" },
  { art: "kubisch", namen: ["Ein Wagen zwischen zwei lockeren Gummibändern, die bei Dehnung viel steifer werden"], fns: ["-0.06*x^3", "-0.045*x^3"], grund: "Die Bänder sind erst locker und werden dann viel steifer. Wie sieht die Kraft nahe der Mitte aus, wie weit außen?" },
  { art: "konstant", namen: ["Eine Kugel in einer V-förmigen Rinne ohne Reibung"], fns: ["-1.5*x/abs(x)", "-2.5*x/abs(x)"], grund: "Die Rinne ist auf jeder Seite überall gleich steil. Ändert sich die Kraft dann mit der Auslenkung?" },
  { art: "abstossend", namen: ["Eine Kugel oben auf einer Kuppe, die wegrollt"], fns: ["0.6*x", "0.9*x"], grund: "Zieht die Kraft die Kugel zur Ruhelage zurück oder treibt sie sie weg?" },
  { art: "knick", namen: ["Ein Wagen an einer Feder, bei dem weiter außen eine zweite Feder dazukommt"], fns: ["-0.5*x-0.25*((x-2)+abs(x-2))+0.25*((-x-2)+abs(-x-2))", "-0.4*x-0.3*((x-2)+abs(x-2))+0.3*((-x-2)+abs(-x-2))"], grund: "Was ändert sich ab der Stelle, an der die zweite Feder mitwirkt?" },
];

const kennlinie = (fn: string): Content => ({ t: "coord", xMin: -4, xMax: 4, xStep: 2, xLabelEvery: 2, yMin: -4, yMax: 4, yStep: 2, yLabelEvery: 2, yNumbers: false, xLabel: "s", yLabel: "F", graphs: [{ fn }] }) as Content;

const kraftL1: Gen = (rng) => {
  const drei = shuffled(rng, [KENNLINIEN[0]!, ...pickN(rng, KENNLINIEN.slice(1), 2)]).map((k) => ({ art: k.art, grund: k.grund, name: pick(rng, k.namen), fn: pick(rng, k.fns) }));
  const buchstaben = ["A", "B", "C"];
  const lin = drei.findIndex((k) => k.art === "linear");
  const bilder: Content = { t: "figrow", cols: 3, phoneCols: 1, items: drei.map((k, i) => ({ content: kennlinie(k.fn), label: `Kennlinie ${buchstaben[i]}` })) };
  return {
    context: "Kennlinien zuordnen",
    intro: intro("Die Kennlinien zeigen die Kraft $F$ auf einen Körper über seiner Auslenkung $s$."),
    steps: [
      step("Welche Anordnung gehört zu welcher Kennlinie?",
        [bilder, zuordnen(rng, drei.map((k, i) => ({ links: k.name, rechts: `Kennlinie ${buchstaben[i]}`, grund: k.grund })))],
        "Zieht die Kraft zur Ruhelage zurück? Wie wächst sie mit der Auslenkung?", drei.map((k, i) => `${buchstaben[i]}: ${k.name}.`).join("\n")),
      step("Bei welcher Kennlinie schwingt der Körper harmonisch?",
        [bilder, wahl(rng, `Kennlinie ${buchstaben[lin]}`, buchstaben.filter((_, i) => i !== lin).map((b) => ({ text: `Kennlinie ${b}`, grund: "Eine harmonische Schwingung braucht $F = -D \\cdot s$. Ist diese Kennlinie eine Gerade durch den Ursprung mit fallender Steigung?" })))],
        "Harmonisch heißt: Die Rückstellkraft ist proportional zur Auslenkung und ihr entgegengerichtet.", `Nur bei Kennlinie ${buchstaben[lin]} gilt $F = -D \\cdot s$.`),
    ],
  };
};

const kraftL2: Gen = (rng) => {
  const D = pick(rng, [10, 20, 25, 30, 40, 50]), s = pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5]);
  const F = c((-D * s) / 100);
  const einheit = D / 100;
  const bild = (extra: Record<string, unknown>): Content => ({ t: "coord", xMin: -6, xMax: 6, xStep: 1, xLabelEvery: 2, yMin: -3, yMax: 3, yStep: 0.5, yLabelEvery: 1, xLabel: achsenName("s", "cm"), yLabel: achsenName("F", "N"), ...extra }) as Content;
  return {
    context: "Rückstellkraft",
    intro: intro(`${pick(rng, ["Ein Gewicht an einer Schraubenfeder", "Ein Wagen an einer Feder", "Ein Sitz an einer Feder"])} wird aus der Ruhelage ausgelenkt. Die Federkonstante ist ${g(D, "N/m", "D")}, nach oben bzw. rechts zählt $s$ positiv.`),
    steps: [
      step(`Berechne die Rückstellkraft $F$ bei ${g(s, "cm", "s")}. Achte auf das Vorzeichen.`,
        [{ t: "text", parts: ["$F =$ ", feld(F, { unit: "N", signed: true, tolerance: c(0.001 + Math.abs(F) * 0.01), fehler: [
          { wert: -F, frage: "In welche Richtung zieht die Feder, wenn der Körper in diese Richtung ausgelenkt ist?" },
          { wert: c(-D * s), frage: "In welcher Einheit hast du die Auslenkung eingesetzt?" },
        ] })] }],
        "Es gilt $F = -D \\cdot s$. Rechne die Auslenkung in Meter um.", `$F = -${D}\\,\\mathsf{\\frac{N}{m}} \\cdot (${zl(s / 100).replace(",", "{,}")}\\,\\mathsf{m})$, also ${g(F, "N", "F")}.`,
        { hintRetry: "Setze die Auslenkung in Metern ein und multipliziere mit $-D$." }),
      step("Zeichne die Kennlinie $F(s)$ als Gerade durch den Ursprung. Setze dazu den Punkt P.",
        [bild({ draw: [{ gap: "curve", kind: "line", answer: { m: c(-einheit), b: 0 }, throughOrigin: true, snapY: 0.1 } satisfies CurveGap] })],
        "Berechne einen zweiten Wert von $F$ für eine bequeme Auslenkung und setze den Punkt dorthin.", `Die Gerade fällt: Bei $s = 5\\,\\mathsf{cm}$ ist $F = ${zl(-5 * einheit).replace(",", "{,}")}\\,\\mathsf{N}$.`),
    ],
  };
};

const ANORDNUNGEN = [
  { name: "Ein Körper an einer Schraubenfeder", art: "linear", D: 20 },
  { name: "Wasser in einem U-Rohr, das aus dem Gleichgewicht gebracht wurde", art: "linear", D: 15 },
  { name: "Ein schwimmender Zylinder, der etwas eingetaucht wurde", art: "linear", D: 30 },
  { name: "Ein Wagen zwischen zwei gespannten Federn", art: "linear", D: 40 },
  { name: "Eine Kugel zwischen zwei Gummibändern, die bei Dehnung steifer werden", art: "quadrat", D: 10 },
  { name: "Eine Kugel in einer V-förmigen Rinne", art: "konstant", D: 25 },
  { name: "Ein Federwagen, bei dem ab 4 cm eine zweite Feder dazukommt", art: "knick", D: 20 },
  { name: "Ein Wagen zwischen zwei weichen Schaumstoffpolstern, die immer härter werden", art: "quadrat", D: 30 },
] as const;

const JA_QUOTIENT = "Ja, denn $-\\frac{F}{s}$ ist bei jeder Auslenkung gleich.";
const NEIN_QUOTIENT = "Nein, denn $-\\frac{F}{s}$ ändert sich mit der Auslenkung.";
const DAUER = { kleiner: "Sie wird kleiner.", gleich: "Sie bleibt gleich.", groesser: "Sie wird größer." };

const kraftL3: Gen = (rng) => {
  const a = pick(rng, ANORDNUNGEN);
  const D = a.D + pick(rng, [-5, 0, 5, 10]);
  const s = [2, 4, 6, 8];
  // Rückstellkraft in N (negativ für positive Auslenkung)
  const kraft = (cm: number) => {
    const x = cm / 100;
    if (a.art === "linear") return -D * x;
    if (a.art === "quadrat") return -D * x * x * 20;
    if (a.art === "konstant") return -D * 0.04;
    return -(D * x + (cm > 4 ? D * (x - 0.04) : 0));
  };
  const F = s.map((v) => c(Math.round(kraft(v) * 1000) / 1000));
  const harmonisch = a.art === "linear";
  // Wie ändert sich T bei größerer Amplitude: stärker werdende Rückstellung → kleiner, schwächer werdende → größer
  const wirkung = harmonisch ? "gleich" : a.art === "konstant" ? "groesser" : "kleiner";
  // welche Zeile vorgegeben ist, hängt nicht vom Fall ab
  const vorgegeben = between(rng, 0, 3);
  const idx = [0, 1, 2, 3].filter((i) => i !== vorgegeben);
  const quot = F.map((f, i) => c(Math.round((-f / (s[i]! / 100)) * 100) / 100));
  const rows = s.map((v, i) => [[zl(v)], [zl(F[i]!)], [idx.includes(i) ? feld(quot[i]!, { relTolerance: 0.02, fehler: [{ wert: c(quot[i]! / 100), frage: "In welcher Einheit hast du die Auslenkung eingesetzt?" }] }) : zl(quot[i]!)]]);
  return {
    context: "Harmonisch oder nicht",
    intro: intro(`${a.name}. Du misst die Kraft $F$ auf den Körper bei verschiedenen Auslenkungen $s$.`),
    steps: [
      step("Berechne für die markierten Zeilen den Quotienten $-\\frac{F}{s}$ in $\\mathsf{\\frac{N}{m}}$.",
        [tabelle(["$s$ in $\\mathsf{cm}$", "$F$ in $\\mathsf{N}$", "$-\\frac{F}{s}$ in $\\mathsf{\\frac{N}{m}}$"], rows)],
        "Rechne $s$ in Meter um, bevor du teilst.", `Die Quotienten sind ${quot.map((q) => zl(q)).join("; ")}.`),
      step("Schwingt die Anordnung harmonisch? Wähle die Antwort mit der passenden Begründung.",
        [wahl(rng, harmonisch ? JA_QUOTIENT : NEIN_QUOTIENT, [
          { text: harmonisch ? NEIN_QUOTIENT : JA_QUOTIENT, grund: "Vergleiche alle Werte in der letzten Spalte deiner Tabelle miteinander." },
          { text: "Ja, denn die Kraft zeigt immer zur Ruhelage zurück.", grund: "Die Richtung allein reicht nicht. Was muss außerdem für den Betrag der Kraft gelten?" },
          { text: "Nein, denn die Kraft ist nicht überall gleich groß.", grund: "Muss die Rückstellkraft bei einer harmonischen Schwingung überall gleich groß sein? Schau dir $F = -D \\cdot s$ an." },
        ])],
        "Harmonisch ist die Schwingung, wenn $F = -D \\cdot s$ mit festem $D$ gilt.", harmonisch ? "Der Quotient ist konstant, also gilt $F = -D \\cdot s$." : "Der Quotient ist nicht konstant, also gilt kein lineares Kraftgesetz."),
      step("Du vergrößerst die Amplitude von 4 cm auf 8 cm. Was passiert mit der Periodendauer $T$?",
        [wahl(rng, DAUER[wirkung], (["kleiner", "gleich", "groesser"] as const).filter((w) => w !== wirkung).map((w) => ({
          text: DAUER[w],
          grund: "Vergleiche $-\\frac{F}{s}$ nahe der Mitte und weit außen. Wird der Körper dort im Verhältnis stärker, schwächer oder gleich stark zurückgezogen?",
        })))],
        "Der Quotient $-\\frac{F}{s}$ sagt, wie stark die Rückstellung im Verhältnis zur Auslenkung ist. Eine stärkere Rückstellung macht die Schwingung schneller.",
        {
          gleich: "Der Quotient bleibt gleich. Beim linearen Kraftgesetz hängt $T$ nicht von der Amplitude ab.",
          kleiner: "Weiter außen ist der Quotient größer: Die Rückstellung ist im Verhältnis stärker, also wird $T$ kleiner.",
          groesser: "Weiter außen ist der Quotient kleiner: Die Rückstellung ist im Verhältnis schwächer, also wird $T$ größer.",
        }[wirkung]),
    ],
  };
};

// ===========================================================================
// schwing-ts-tv

const tsL1: Gen = (rng) => {
  const T = pick(rng, [1.2, 1.6, 2, 2.4]), A = between(rng, 2, 4), d = c(pick(rng, [0, 0.25, 0.5, 0.75]) * T);
  // erster Nulldurchgang nach oben ab t = 0
  const up = c(((d % T) + T) % T);
  const zeiten = { auf: up, oben: c(up + T / 4), ab: c(up + T / 2), unten: c(up + (3 * T) / 4) };
  const art = shuffled(rng, ["auf", "oben", "ab", "unten"] as const);
  const namen = ["A", "B", "C", "D"];
  const punkte = art.map((k, i) => ({ at: [zeiten[k], sinusWert(A, T, d, zeiten[k])], label: namen[i]! }));
  const aussage = { auf: "$v$ ist positiv und betragsmäßig am größten", oben: "$v = 0$ und $a$ ist negativ", ab: "$v$ ist negativ und betragsmäßig am größten", unten: "$v = 0$ und $a$ ist positiv" };
  // Zustand eine oder drei Viertelperioden nach einem markierten Punkt
  const folge = ["auf", "oben", "ab", "unten"] as const;
  const start = between(rng, 0, 3), viertel = pick(rng, [1, 3]);
  const ziel = namen[art.indexOf(folge[(folge.indexOf(art[start]!) + viertel) % 4]!)]!;
  const spaeter = viertel === 1 ? "eine Viertelperiode" : "eine Dreiviertelperiode";
  return {
    context: "Nulldurchgänge zuordnen",
    intro: [...intro("Ein Körper schwingt harmonisch. Das Diagramm zeigt die Auslenkung, vier Zeitpunkte sind markiert."), diagramm({ T, yMax: A + 1, yStep: 1, y: achsenName("s", "cm"), extra: { graphs: [{ fn: sinusFn(A, T, d) }], points: punkte } })],
    steps: [
      step("Ordne jedem Punkt die passende Aussage zu.",
        [zuordnen(rng, namen.map((n, i) => ({ links: `Punkt ${n}`, rechts: aussage[art[i]!], grund: art[i] === "oben" || art[i] === "unten" ? "In welche Richtung liegt die Ruhelage von diesem Punkt aus? Dorthin zeigt die Beschleunigung." : "Die Geschwindigkeit ist die Steigung der Kurve. Wie steil ist sie dort, und in welche Richtung?" })))],
        "Die Geschwindigkeit ist die Steigung im $t$-$s$-Diagramm. Die Beschleunigung zeigt immer zur Ruhelage.", namen.map((n, i) => `${n}: ${aussage[art[i]!]}.`).join(" ")),
      step(`In welchem markierten Punkt hat die Schwingung denselben Zustand wie ${spaeter} nach Punkt ${namen[start]}?`,
        [wahl(rng, `Punkt ${ziel}`, namen.filter((n) => n !== ziel).map((n) => ({ text: `Punkt ${n}`, grund: `Gehe von Punkt ${namen[start]} auf der Zeitachse um ${spaeter} weiter. Welche Auslenkung und welche Richtung hat die Kurve dort?` })))],
        "Derselbe Zustand heißt: gleiche Auslenkung und gleiche Bewegungsrichtung. Eine Periode ist der Abstand zweier Hochpunkte.", `${spaeter[0]!.toUpperCase()}${spaeter.slice(1)} nach Punkt ${namen[start]} ist die Schwingung so wie in Punkt ${ziel}.`),
    ],
  };
};

const tsL2: Gen = (rng) => {
  const T = pick(rng, [0.8, 1.2, 1.6, 2.4]), A = pick(rng, [2, 3, 4, 5, 6]), phi0 = pick(rng, [0, 90, 180, 270]);
  const d0 = c(phi0 === 0 ? 0 : phi0 === 90 ? -T / 4 : phi0 === 180 ? T / 2 : T / 4);
  const vmax = (2 * Math.PI * A) / 100 / T;
  return {
    context: "t-s in t-v",
    intro: [...intro("Ein Körper schwingt harmonisch. Das erste Diagramm zeigt die Auslenkung."), diagramm({ T, yMax: A + 1, yStep: 1, y: achsenName("s", "cm"), extra: { graphs: [{ fn: sinusFn(A, T, d0) }] } })],
    steps: [
      step("Berechne die größte Geschwindigkeit $v_{max}$.",
        [groesse(vmax, "m/s", "$v_{max} =$", ["m/s", "cm/s", "m", "s"], { relTolerance: 0.03, fehler: [
          { value: rund(A / 100 / T, 4), message: "Die Spitze des Zeigers läuft in einer Periode einmal um den Kreis. Wie lang ist dieser Weg?" },
          { value: rund((2 * Math.PI * A) / T, 4), message: "In welcher Einheit hast du die Amplitude eingesetzt?" },
        ] })],
        "Es gilt $v_{max} = \\omega \\cdot \\hat{s}$ mit $\\omega = \\frac{2\\pi}{T}$.", `$v_{max} = \\frac{2\\pi \\cdot \\hat{s}}{T}$, also ${g(vmax, "m/s", "v_{max}")}.`,
        { hintRetry: "Lies Amplitude und Periodendauer ab und rechne die Amplitude in Meter um." }),
      step(`Zeichne das $t$-$v$-Diagramm in Vielfachen von $v_{max}$. Grau gestrichelt siehst du die Auslenkung. ${ZEICHNEN}`,
        [diagramm({ T, yMax: 1.5, yStep: 0.5, yLabelEvery: 0.5, y: "v : vₘₐₓ", extra: { graphs: [{ fn: sinusFn(1, T, d0), dashed: true, color: "muted" }], draw: [sinusLuecke(1, T, d0 - T / 4)] } })],
        "Die Geschwindigkeit ist die Steigung der Auslenkungskurve. Wo verläuft die Kurve waagerecht, wo am steilsten?",
        "An den Umkehrpunkten ist $v = 0$, beim Durchgang durch die Ruhelage ist $\\left|v\\right|$ am größten.",
        { hintRetry: "Schaue zuerst auf $t = 0$: Steigt, fällt oder ist die Auslenkung dort gerade am Umkehrpunkt?" }),
    ],
  };
};

const tsL3: Gen = (rng) => {
  const T = pick(rng, [0.8, 1.2, 1.6, 2.4]), v0 = pick(rng, [0.2, 0.4, 0.5, 0.6, 0.8]), k = pick(rng, [0, 1, 2]);
  const d = c((k * T) / 4);
  // Steigungsdreieck von −v₀ bis v₀ entlang der Tangente, so liegen die Beschriftungen abseits der Achse
  const dt = rund(T / Math.PI, 2);
  const amax = (2 * v0) / dt;
  const t0 = c(d + T), von = c(t0 - dt / 2), bis = c(t0 + dt / 2);
  // Zeitpunkt P in einer Viertelstellung der v-Kurve: wo ist der Körper dann?
  const viertel = between(rng, 0, 3);
  const tP = c((d + (viertel * T) / 4) % (2 * T) || T);
  const ORTE = [
    "Am Umkehrpunkt auf der negativen Seite.",
    "In der Ruhelage, unterwegs in positive Richtung.",
    "Am Umkehrpunkt auf der positiven Seite.",
    "In der Ruhelage, unterwegs in negative Richtung.",
  ];
  // Grund zum gewählten falschen Ort i, abhängig davon, was bei P richtig abzulesen ist (gerade = Umkehrpunkt, ungerade = Ruhelage)
  const ortGrund = (i: number) => {
    if (viertel % 2 === 0) return i % 2 === 0
      ? "$v = 0$ passt. Steigt oder fällt $v$ bei P, und wohin zeigt dann die Beschleunigung?"
      : "Lies bei P ab: Wie groß ist $v$? Bewegt sich der Körper dort?";
    return i % 2 === 0
      ? "Ist die Geschwindigkeit bei P wirklich null?"
      : "Die Ruhelage passt. Welches Vorzeichen hat $v$ bei P?";
  };
  const bildP = diagramm({ T, yMax: c(v0 * 1.5), yStep: c(v0 / 2), yLabelEvery: c(v0 / 2), y: achsenName("v", "m/s"), extra: { graphs: [{ fn: sinusFn(v0, T, d) }], points: [{ at: [tP, sinusWert(v0, T, d, tP)], label: "P" }] } });
  const tv = diagramm({ T, yMax: c(v0 * 1.5), yStep: c(v0 / 2), yLabelEvery: c(v0 / 2), y: achsenName("v", "m/s"), extra: {
    graphs: [{ fn: sinusFn(v0, T, d) }],
    lines: [{ points: [[von, -v0], [bis, v0]], dashed: true, color: "coral" }],
    slopes: [{ at: [von, -v0], dx: dt, dy: c(2 * v0), dxLabel: `${zl(dt)} s` }],
  } });
  return {
    context: "Steigung im t-v-Diagramm",
    intro: [...intro("Das Diagramm zeigt die Geschwindigkeit eines harmonisch schwingenden Körpers. Die gestrichelte Tangente berührt die Kurve an einem Nulldurchgang."), tv],
    steps: [
      step("Bestimme mit dem Steigungsdreieck die größte Beschleunigung $a_{max}$. Den Unterschied nach oben liest du an der Achse ab.",
        [groesse(amax, "m/s²", "$a_{max} =$", ["m/s²", "m/s", "s"], { relTolerance: 0.05, fehler: [{ value: rund(dt / (2 * v0), 4), message: "Was steht im Zähler der Steigung: die Änderung der Geschwindigkeit oder die Zeit?" }] })],
        "Die Steigung im $t$-$v$-Diagramm ist die Beschleunigung.", `$a_{max} = \\frac{\\Delta v}{\\Delta t}$, also ${g(amax, "m/s²", "a_{max}")}.`),
      step("Wo befindet sich der Körper zum Zeitpunkt $P$?",
        [bildP, wahl(rng, ORTE[viertel]!, ORTE.flatMap((text, i) => (i === viertel ? [] : [{ text, grund: ortGrund(i) }])))],
        "Lies zuerst $v$ bei $P$ ab. Ist $v = 0$, dann sagt die Steigung, wohin der Körper gleich losläuft.",
        [
          "Bei P ist $v = 0$ und $v$ steigt: Die Beschleunigung ist positiv, der Körper kehrt auf der negativen Seite um.",
          "Bei P ist $v$ am größten und positiv: Der Körper läuft in positive Richtung durch die Ruhelage.",
          "Bei P ist $v = 0$ und $v$ fällt: Die Beschleunigung ist negativ, der Körper kehrt auf der positiven Seite um.",
          "Bei P ist $v$ am kleinsten: Der Körper läuft in negative Richtung durch die Ruhelage.",
        ][viertel]!),
      step(`Zeichne das $t$-$a$-Diagramm in Vielfachen von $a_{max}$. Grau gestrichelt siehst du die Geschwindigkeit. ${ZEICHNEN}`,
        [diagramm({ T, yMax: 1.5, yStep: 0.5, yLabelEvery: 0.5, y: "a : aₘₐₓ", extra: { graphs: [{ fn: sinusFn(1, T, d), dashed: true, color: "muted" }], draw: [sinusLuecke(1, T, d - T / 4)] } })],
        "Lies an jeder Stelle ab, wie die $t$-$v$-Kurve steigt. Wo ist sie waagerecht?",
        "An den Extrempunkten von $v(t)$ ist $a = 0$, an den steigenden Nulldurchgängen ist $a$ am größten.",
        { hintRetry: "Beginne bei $t = 0$: Steigt die $t$-$v$-Kurve dort, fällt sie oder ist sie waagerecht?" }),
    ],
  };
};

// ===========================================================================
// schwing-energie (eA)

const STELLEN = [
  { x: 0, text: "in der Ruhelage" },
  { x: 1, text: "ganz außen rechts" },
  { x: -1, text: "ganz außen links" },
  { x: 0.5, text: "halb nach rechts ausgelenkt" },
  { x: -0.5, text: "halb nach links ausgelenkt" },
] as const;

const energieL1: Gen = (rng) => {
  const E = pick(rng, [4, 8, 12]);
  const skala = E > 8 ? 15 : 8; // Säulenkonten gibt es nur mit 8, 10 oder 15 Kästchen
  const drei = shuffled(rng, [STELLEN[0], pick(rng, [STELLEN[1], STELLEN[2]]), pick(rng, [STELLEN[3], STELLEN[4]])]);
  const hoehen = (x: number) => [c(E * x * x), c(E - E * x * x)];
  const stellen = drei.map((s, i) => {
    const [spann, kin] = hoehen(s.x) as [number, number];
    const halb = Math.abs(s.x) === 0.5;
    return {
      label: String(i + 1), caption: s.text,
      draw: { gap: "konten" as const, accounts: ["S" as const, "B" as const], answer: [spann, kin], ...(halb ? { mistakes: [{ values: [E / 2, E / 2], message: "Die Spannenergie wächst nicht gleichmäßig mit der Auslenkung. Wie hängt $E_{S}$ von $s$ ab?" }] } : {}) },
    };
  });
  const art = pick(rng, ["gleich", "amplitude", "viertel"] as const);
  const doppelt = rng() < 0.5;
  const teil = pick(rng, [1, 3]);
  const neu = doppelt ? 4 * E : E / 4;
  const zweite: Step = art === "gleich"
    ? step("An welcher Stelle sind Spannenergie und Bewegungsenergie gleich groß?",
      [wahl(rng, "Bei etwa 71 % der Amplitude.", [
        { text: "Bei genau 50 % der Amplitude.", grund: "Schau auf die Säulen bei halber Auslenkung: Sind beide dort gleich hoch?" },
        { text: "Bei genau 25 % der Amplitude.", grund: "Die Spannenergie wächst mit $s^{2}$. Wie groß ist sie bei einem Viertel der Amplitude?" },
        { text: "Bei genau 100 % der Amplitude.", grund: "Ganz außen ruht der Wagen kurz. Wie groß ist dort die Bewegungsenergie?" },
      ])],
      "Die Spannenergie soll die Hälfte der Gesamtenergie sein. Wie hängt sie von $s$ ab?", "$E_{S}$ ist die Hälfte der Gesamtenergie, wenn $\\left(\\frac{s}{\\hat{s}}\\right)^{2} = \\frac{1}{2}$ ist. Das gilt bei $s \\approx 0{,}71 \\cdot \\hat{s}$.")
    : art === "amplitude"
      ? step(`Die Amplitude wird ${doppelt ? "verdoppelt" : "halbiert"}. Wie viele Kästchen hat die Gesamtenergie dann?`,
        [{ t: "text", parts: ["Gesamtenergie in Kästchen: ", feld(neu, { fehler: [{ wert: doppelt ? 2 * E : E / 2, frage: "Ganz außen ist alles Spannenergie. Wächst sie gleichmäßig mit der Auslenkung?" }] })] }],
        "Ganz außen ist die Gesamtenergie gleich der Spannenergie $\\frac{1}{2} \\cdot D \\cdot \\hat{s}^{2}$.", `Die Energie wächst mit $\\hat{s}^{2}$, also sind es ${zl(neu)} Kästchen.`)
      : step(`Bei einer anderen Schwingung hat die Gesamtenergie 16 Kästchen. Wie viele Kästchen Spannenergie hat der Wagen bei ${teil === 1 ? "einem Viertel" : "drei Vierteln"} der Amplitude?`,
        [{ t: "text", parts: ["Spannenergie in Kästchen: ", feld(teil * teil, { fehler: [{ wert: 4 * teil, frage: "Die Spannenergie wächst nicht gleichmäßig mit der Auslenkung. Was passiert beim Quadrieren mit dem Bruch?" }] })] }],
        "Die Spannenergie wächst mit $s^{2}$.", `Bei ${teil === 1 ? "einem Viertel" : "drei Vierteln"} der Amplitude ist die Spannenergie ${teil * teil} Sechzehntel der Gesamtenergie, also ${teil * teil} Kästchen.`);
  return {
    context: "Energiekonten",
    intro: intro(`Ein Wagen schwingt reibungsfrei an einer Feder auf einer Luftkissenbahn. Die Schwingung hat eine Gesamtenergie von ${E} Kästchen.`),
    steps: [
      step("Fülle für die drei Stellen die Säulen der Spannenergie $E_{S}$ und der Bewegungsenergie $E_{B}$.",
        [{ t: "konten", scale: skala, stellen, accounts: ["S", "B"] } as Content],
        "Die Summe beider Energien ist immer gleich. Wie groß ist $E_{S} = \\frac{1}{2} \\cdot D \\cdot s^{2}$ bei halber Auslenkung?",
        "$E_{S}$ wächst mit $s^{2}$: bei halber Auslenkung ist sie nur ein Viertel so groß. Der Rest ist Bewegungsenergie."),
      zweite,
    ],
  };
};

const energieL2: Gen = (rng) => {
  const D = pick(rng, [20, 25, 40, 50, 80, 100]), A = pick(rng, [4, 5, 6, 8, 10]), anteil = pick(rng, [0.5, 0.6, 0.8]), m = pick(rng, [100, 200, 250, 400, 500]);
  const s = c(A * anteil);
  const Eges = 0.5 * D * (A / 100) ** 2, Es = 0.5 * D * (s / 100) ** 2, v = Math.sqrt((2 * (Eges - Es)) / (m / 1000));
  return {
    context: "Energiebilanz",
    intro: intro(`Ein Körper mit ${g(m, "g", "m")} schwingt reibungsfrei an einer Feder mit ${g(D, "N/m", "D")}. Die Amplitude ist ${g(A, "cm", "\\hat{s}")}.`),
    steps: [
      step("Berechne die Gesamtenergie $E$ der Schwingung.",
        [groesse(Eges * 1000, "mJ", "$E =$", ["mJ", "J", "N", "W"], { relTolerance: 0.02, fehler: [{ value: rund(D * (A / 100) ** 2 * 1000, 4), message: "Die Federkraft wächst von null an. Welcher Faktor gehört vor $D \\cdot \\hat{s}^{2}$?" }, { value: rund(0.5 * D * A * A * 1000, 4), message: "In welcher Einheit hast du die Amplitude eingesetzt?" }] })],
        "Am Umkehrpunkt steckt die ganze Energie in der Feder: $E = \\frac{1}{2} \\cdot D \\cdot \\hat{s}^{2}$.", `$E = \\frac{1}{2} \\cdot D \\cdot \\hat{s}^{2}$, also ${g(Eges * 1000, "mJ", "E")}.`),
      step(`Wie groß ist die Spannenergie $E_{S}$ bei ${g(s, "cm", "s")}?`,
        [groesse(Es * 1000, "mJ", "$E_{S} =$", ["mJ", "J", "N", "W"], { relTolerance: 0.02, fehler: [{ value: rund(Eges * anteil * 1000, 4), message: "Die Spannenergie wächst mit dem Quadrat der Auslenkung. Hast du $s$ quadriert?" }] })],
        "Dieselbe Formel wie eben, jetzt mit $s$ statt $\\hat{s}$.", `$E_{S} = \\frac{1}{2} \\cdot D \\cdot s^{2}$, also ${g(Es * 1000, "mJ", "E_S")}.`),
      step("Berechne die Geschwindigkeit $v$ an dieser Stelle.",
        [groesse(v, "m/s", "$v =$", ["m/s", "cm/s", "mJ", "s"], { relTolerance: 0.03, fehler: [{ value: rund(Math.sqrt((2 * Eges) / (m / 1000)), 4), message: "An dieser Stelle steckt noch Energie in der Feder. Wie viel bleibt für die Bewegung?" }] })],
        "Was nicht in der Feder steckt, ist Bewegungsenergie: $E_{B} = E - E_{S} = \\frac{1}{2} \\cdot m \\cdot v^{2}$.", `$E_{B} = E - E_{S}$\n$v = \\sqrt{\\frac{2 \\cdot E_{B}}{m}}$, also ${g(v, "m/s", "v")}.`,
        { hintRetry: "Zieh die Spannenergie von der Gesamtenergie ab, dann stelle nach $v$ um." }),
    ],
  };
};

const energieL3: Gen = (rng) => {
  const D = pick(rng, [20, 25, 40, 50, 80, 100]), A = pick(rng, [4, 5, 6, 8, 10]), m = pick(rng, [100, 200, 250, 400, 500]);
  const v = (A / 100) * Math.sqrt(D / (m / 1000));
  const sHalb = (A * Math.sqrt(3)) / 2;
  const frage = pick(rng, [
    { satz: "Die Amplitude wird verdoppelt.", richtig: "Sie verdoppelt sich.", falsch: ["Sie vervierfacht sich.", "Sie bleibt gleich.", "Sie wird $\\sqrt{2}$-mal so groß."] },
    { satz: "Die Masse wird vervierfacht.", richtig: "Sie halbiert sich.", falsch: ["Sie wird ein Viertel so groß.", "Sie bleibt gleich.", "Sie verdoppelt sich."] },
    { satz: "Die Federkonstante wird vervierfacht.", richtig: "Sie verdoppelt sich.", falsch: ["Sie vervierfacht sich.", "Sie bleibt gleich.", "Sie halbiert sich."] },
  ]);
  return {
    context: "Größte Geschwindigkeit",
    intro: intro(`Ein Körper mit ${g(m, "g", "m")} schwingt reibungsfrei an einer Feder mit ${g(D, "N/m", "D")}. Die Amplitude ist ${g(A, "cm", "\\hat{s}")}.`),
    steps: [
      step("Stelle $\\frac{1}{2} \\cdot D \\cdot \\hat{s}^{2} = \\frac{1}{2} \\cdot m \\cdot v^{2}$ nach $v$ um.",
        [{ t: "umstellen", draw: { gap: "umstellen", formel: "½ · D · ŝ² = ½ · m · v²", ziel: "v", answer: "ŝ*sqrt(D/m)", symbols: ["D", "ŝ", "m", "v"] } }],
        "Kürze auf beiden Seiten und teile dann durch $m$.", "$v = \\hat{s} \\cdot \\sqrt{\\frac{D}{m}}$"),
      step("Berechne die größte Geschwindigkeit $v_{max}$.",
        [groesse(v, "m/s", "$v_{max} =$", ["m/s", "cm/s", "mJ", "s"], { relTolerance: 0.02, fehler: [{ value: rund(A * Math.sqrt(D / (m / 1000)), 4), message: "In welcher Einheit hast du die Amplitude eingesetzt?" }, { value: rund((A / 100) * Math.sqrt(D / m), 4), message: "In welcher Einheit hast du die Masse eingesetzt?" }] })],
        "Rechne Amplitude in Meter und Masse in Kilogramm um.", `$v_{max} = \\hat{s} \\cdot \\sqrt{\\frac{D}{m}}$, also ${g(v, "m/s", "v_{max}")}.`),
      step("In welchem Abstand von der Ruhelage ist der Körper halb so schnell, $v = \\frac{v_{max}}{2}$?",
        [{ t: "text", parts: ["$\\left|s\\right| =$ ", feld(rund(sHalb, 3), { unit: "cm", relTolerance: 0.02, fehler: [{ wert: c(A / 2), frage: "Die Energie hängt vom Quadrat ab. Wie viel Bewegungsenergie hat der Körper bei halber Geschwindigkeit?" }, { wert: rund(A / Math.SQRT2, 3), frage: "Bei halber Geschwindigkeit ist die Bewegungsenergie nicht die Hälfte. Rechne sie aus." }] })] }],
        "Bei halber Geschwindigkeit ist die Bewegungsenergie nur ein Viertel. Wie viel steckt dann in der Feder?", `$\\frac{1}{2} \\cdot D \\cdot s^{2} = \\frac{3}{4} \\cdot \\frac{1}{2} \\cdot D \\cdot \\hat{s}^{2}$, also $\\left|s\\right| = \\frac{\\sqrt{3}}{2} \\cdot \\hat{s} = ${zl(sHalb).replace(",", "{,}")}\\,\\mathsf{cm}$.`),
      step(`${frage.satz} Wie ändert sich $v_{max}$?`,
        [wahl(rng, frage.richtig, frage.falsch.map((t) => ({ text: t, grund: "Setze den Faktor in $v_{max} = \\hat{s} \\cdot \\sqrt{\\frac{D}{m}}$ ein." })))],
        "Schau, in welcher Potenz die veränderte Größe in der Formel steht.", "Aus $v_{max} = \\hat{s} \\cdot \\sqrt{\\frac{D}{m}}$: $v_{max}$ ist proportional zu $\\hat{s}$ und zur Wurzel aus $\\frac{D}{m}$."),
    ],
  };
};

export const schwingABlocks: BlockDef[] = [
  block("schwing-groessen", groessenL1, groessenL2, groessenL3, WTR),
  block("schwing-zeiger", zeigerL1, zeigerL2, zeigerL3, WTR),
  block("schwing-registrieren", oszi(1), oszi(2), osziL3, WTR),
  block("schwing-federpendel-t", federL1, federL2, federL3, WTR),
  block("schwing-kraftgesetz", kraftL1, kraftL2, kraftL3, WTR),
  block("schwing-ts-tv", tsL1, tsL2, tsL3, WTR),
  block("schwing-energie", energieL1, energieL2, energieL3, WTR),
];
