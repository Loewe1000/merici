// Generatoren Jahrgang 12, Quantenobjekte, Paket C: Plancksche Konstante mit Leuchtdioden, f-E-Diagramm, Fotoeffekt mit der Gegenfeldmethode,
// Deutung mit dem Photonenmodell und Röntgenbremsspektrum. Alle Aufgaben nutzen vorhandene Formate (choice, select, sort, number, groesse,
// table, coord, sketch, sim, messreihe). Die Werte der Fotozelle kommen aus dem Physik-Kern der Simulation.
import type { BlockDef, Content, CurveGap, Pt, SketchItem } from "../types";
import { intro, step, wahl, zahlGap, zg, zahlText, rund, ordnen, tabelle } from "../physik/formatkit";
import { messreihe } from "../physik/messreihe";
import * as FO from "../../sim/fotoeffekt/physik";
import { C_LICHT, E_LADUNG, H_PLANCK } from "../../sim/kern/welle";
import { block, mehrfach, pick, pickN, shuffled, type Falsch, type Gen } from "./jg12-kit";

/** h/e in V je PHz (zugleich Steigung in eV je PHz) */
const H_E = (H_PLANCK / E_LADUNG) * 1e15;
/** h·c/e in V·m, umgerechnet in kV·pm */
const HC_KVPM = ((H_PLANCK * C_LICHT) / E_LADUNG) * 1e9;

const komma = (n: number, stellen = 4) => zahlText(n, stellen).replace(",", "{,}");
const de = (n: number, nachkomma: number) => n.toFixed(nachkomma).replace(".", ",").replace("-", "−");
const satz = (...parts: Extract<Content, { t: "text" }>["parts"]): Content => ({ t: "text", parts });
const aufgabe = (intros: Content[], steps: ReturnType<typeof step>[], context?: string) => ({ intro: intros, steps, ...(context ? { context } : {}) });
const groesse = (answer: number, unit: string, label: string, units: string[], relTolerance = 0.02, unitMode: "any" | "exact" = "any"): Content =>
  ({ t: "groesse", draw: { gap: "groesse", answer, unit, unitMode, relTolerance, label, units } });
const EINHEIT_H = ["J·s", "J", "Hz"];
const EV_IN_J = "$1\\,\\mathsf{eV} = 1{,}602\\cdot 10^{-19}\\,\\mathsf{J}$";
/** Achsenbeschriftung: Index aufrecht (Achsen setzen nur kursive Zeichen, kein \\mathrm) */
const E_KIN_ACHSE = "$E$ₖᵢₙ,ₘₐₓ in eV";
const WTR: BlockDef["tools"] = { 1: "wtr", 2: "wtr", 3: "wtr" };

// ---------------------------------------------------------------------------
// Plancksche Konstante mit Leuchtdioden

const LEDS = [
  { name: "infrarote", nm: 940 }, { name: "infrarote", nm: 850 }, { name: "rote", nm: 660 }, { name: "rote", nm: 630 }, { name: "orange", nm: 610 },
  { name: "gelbe", nm: 590 }, { name: "gelbgrüne", nm: 570 }, { name: "grüne", nm: 525 }, { name: "türkisfarbene", nm: 505 }, { name: "blaue", nm: 470 },
  { name: "tiefblaue", nm: 450 }, { name: "violette", nm: 405 }, { name: "ultraviolette", nm: 385 }, { name: "ultraviolette", nm: 365 },
] as const;

const led1: Gen = (rng) => {
  const led = pick(rng, LEDS);
  const U = rund((H_PLANCK * C_LICHT) / (E_LADUNG * led.nm * 1e-9) - pick(rng, [0.04, 0.06, 0.08]), 3);
  const E = rund(E_LADUNG * U, 3);
  const h = rund((E * led.nm * 1e-9) / C_LICHT, 3);
  const unsichtbar = led.name === "infrarote" || led.name === "ultraviolette";
  return aufgabe(intro(`Eine ${led.name} Leuchtdiode strahlt vor allem bei ${zg(led.nm, "nm", "λ")}. Ab der Einsatzspannung ${zg(U, "V", "U_E", 3)} sendet sie ${unsichtbar ? "Strahlung" : "Licht"} aus.`), [
    step("Welche Energie gibt ein Elektron bei dieser Spannung in der LED ab?", [satz("$E =$ ", zahlGap(rund(E / 1e-19, 3), { decimal: true, relTolerance: 0.012 }), " $\\cdot 10^{-19}\\,\\mathsf{J}$")],
      "Die Spannung gibt an, wie viel Energie je Ladung umgesetzt wird. Welche Ladung trägt ein einzelnes Elektron?",
      `$E = e\\cdot U_{\\mathrm{E}} = 1{,}602\\cdot 10^{-19}\\,\\mathsf{C}\\cdot ${komma(U, 3)}\\,\\mathsf{V}$\nergibt $E \\approx ${komma(E / 1e-19, 3)}\\cdot 10^{-19}\\,\\mathsf{J}$.`),
    step("Nimm an, dass diese Energie ein Photon des Lichts erzeugt. Bestimme daraus das plancksche Wirkungsquantum.", [
      satz("$h =$ ", zahlGap(rund(h / 1e-34, 3), {
        decimal: true, relTolerance: 0.012,
        ...(Math.abs(6.63 - h / 1e-34) > 0.02 * (h / 1e-34) ? { fehler: [{ wert: 6.63, frage: "Das ist der Tabellenwert. Rechne mit deiner Energie und der Frequenz dieser LED." }] } : {}),
      }), " $\\cdot 10^{-34}\\,\\mathsf{J\\,s}$")],
      "Ein Photon hat die Energie $h\\cdot f$. Die Frequenz bekommst du aus der Wellenlänge mit $c = 3{,}00\\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$.",
      `$f = \\frac{c}{\\lambda} \\approx ${komma(C_LICHT / (led.nm * 1e-9) / 1e12, 3)}\\,\\mathsf{THz}$\n$h = \\frac{E}{f} \\approx ${komma(h / 1e-34, 3)}\\cdot 10^{-34}\\,\\mathsf{J\\,s}$\nDie Einsatzspannung liegt etwas unter $\\frac{h\\cdot f}{e}$. Deshalb kommt $h$ etwas zu klein heraus.`),
  ], "quant-led");
};

const F_LED = [0.35, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8];
/** kurze Fassungen der Möglichkeiten aus der gemeinsamen Messreihe (gleiche Reihenfolge und Rückmeldungen) */
const kurz = (text: string): string => {
  if (text.includes("antiproportional")) return "antiproportional zu $f$";
  if (text.includes("f^{2}")) return "proportional zu $f^{2}$";
  if (text.includes("demselben Faktor")) return "exponentiell in $f$";
  if (text.includes("nicht im Ursprung")) return "linear, nicht proportional";
  return "proportional zu $f$";
};
/** eigene Rückmeldungen zum Zusammenhang: mit den Zeilen der Tabelle ausführbar (ein Paar f und 2f gibt es dort nicht) */
const QUOTIENT = "Teile $U$ durch $f$ in der ersten und in der letzten Zeile der Tabelle. Kommt beide Male fast dasselbe heraus?";
const pruefen = (text: string): string => {
  if (text.includes("antiproportional")) return "Sieh in die erste und in die letzte Zeile der Tabelle: Wird $U$ größer oder kleiner, wenn $f$ wächst?";
  if (text.includes("f^{2}")) return "Vergleiche in der ersten und in der letzten Zeile: Wächst $U$ viel stärker als $f$, werden die Punkte also immer steiler?";
  if (text.includes("demselben Faktor")) return "Vergleiche den Anstieg von $U$ links und rechts im Diagramm: Wird die Kurve wirklich immer steiler oder flacher?";
  return QUOTIENT;
};
const led2: Gen = (rng) => {
  // eine Messstelle bei 0,95 PHz: die x-Achse reicht über 1, der Anfasser der Musterlösung liegt im Fenster
  // die erste Stelle liegt weit links: Dort zeigt sich ein Achsenabschnitt deutlich im Quotienten
  const erste = pick(rng, F_LED.slice(0, 2));
  const xs = [erste, ...pickN(rng, F_LED.filter((f) => f > erste), 4).sort((a, b) => a - b), 0.95];
  const versatz = rng() < 0.5 ? 0 : 0.4;
  const nachE = rng() < 0.5;
  const reihe = () => messreihe({
    // der Text nennt die Messvorschrift nicht: Ob proportional, entscheiden allein die Messwerte
    aufgabe: "An sechs Leuchtdioden wurde nach derselben Vorschrift je eine Spannung $U$ gemessen. Zu jeder ist die Frequenz $f$ ihrer Strahlung bekannt ($1\\,\\mathsf{PHz} = 10^{15}\\,\\mathsf{Hz}$).",
    stufe: 2,
    x: { symbol: "f", name: "Frequenz", einheit: "PHz" },
    y: { symbol: "U", name: "Spannung", einheit: "V" },
    xs, modell: versatz ? "linear" : "proportional", params: versatz ? [H_E * 0.98, versatz] : [H_E * 0.98], rauschen: 0.03, punkteSelbst: 3,
    steigung: { einheit: "V/PHz", units: ["V/PHz", "V", "PHz"] },
    deutung: nachE
      ? {
        frage: "Es gilt ungefähr $e\\cdot U = h\\cdot f$, ein fester Anteil der Spannung ändert die Steigung $m$ nicht. Wie erhältst du $h$ aus $m$?",
        richtig: "$h = e\\cdot m$",
        falsch: [
          { text: "$h = \\frac{m}{e}$", grund: "Stelle $e\\cdot U = h\\cdot f$ nach $U$ um. Wird $h$ dort mit $e$ geteilt oder malgenommen?" },
          { text: "$h = \\frac{e}{m}$", grund: "Die Steigung ist der Faktor vor $f$. Löse diesen Faktor nach $h$ auf." },
          { text: "$h = m$", grund: "Vergleiche die Einheiten: Ist die Einheit der Steigung dieselbe wie die von $h$?" },
        ],
      }
      : {
        frage: "Was gibt die Steigung dieser Geraden an? Es gilt ungefähr $e\\cdot U = h\\cdot f$, ein fester Anteil der Spannung ändert sie nicht.",
        richtig: "den Quotienten $\\frac{h}{e}$",
        falsch: [
          { text: "das Wirkungsquantum $h$", grund: "Stelle $e\\cdot U = h\\cdot f$ nach $U$ um. Was steht dann allein vor $f$?" },
          { text: "das Produkt $h\\cdot e$", grund: "Beim Umstellen nach $U$ wird durch $e$ geteilt, nicht mit $e$ malgenommen." },
          { text: "den Quotienten $\\frac{e}{h}$", grund: "Auf der senkrechten Achse steht $U$. Welche Konstante landet dann im Nenner?" },
        ],
      },
  }, rng);
  // der Tipp vergleicht U : f der ersten und letzten Zeile: proportional fast gleich, sonst klar verschieden
  const unterschied = (p: Pt[]) => { const [a, b] = [p[0]!, p[p.length - 1]!]; return Math.abs((a[1] / a[0]) / (b[1] / b[0]) - 1); };
  let r = reihe();
  // außerdem liegt der zweite Anfasser der Ausgleichsgeraden (bei f = 1 PHz) noch im Diagramm
  const ragtHinaus = (x: ReturnType<typeof reihe>) => x.steps.some((st) => st.content.some((c) => c.t === "coord" && !!c.draw?.length && x.gerade.m + x.gerade.b > c.yMax));
  for (let i = 0; i < 100 && ((versatz ? unterschied(r.punkte) < 0.07 : unterschied(r.punkte) > 0.035) || ragtHinaus(r)); i++) r = reihe();
  const steps = r.steps.map((st) => ({
    ...st,
    content: st.content.map((c) => (c.t === "choice" && c.options.some((o) => o.includes("antiproportional"))
      ? { ...c, options: c.options.map(kurz), mistakes: c.options.flatMap((o, option) => (c.answer.includes(option) ? [] : [{ option, message: pruefen(o) }])) }
      : c)),
  }));
  if (steps[0]) steps[0] = { ...steps[0], explanation: steps[0].explanation.replace(/ \$U\$ ist proportional[^\n]*$| Die Punkte liegen auf einer Geraden, die[^\n]*$/, versatz ? " Die Punkte liegen auf einer Geraden, die nicht durch den Ursprung geht." : " $U$ ist proportional zu $f$.") };
  return { intro: r.intro, steps, context: "quant-led" };
};

const led3: Gen = (rng) => {
  const xs = pickN(rng, [0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7], 4).sort((a, b) => a - b).concat(0.8);
  const passt = rng() < 0.5;
  const u = pick(rng, [0.2, 0.25]);
  let ys: number[] = [], mMax = 0, mMin = 0, hMittel = 0, dh = 0;
  for (let i = 0; i < 200; i++) {
    const m0 = passt ? H_E * (0.99 + 0.02 * rng()) : H_E * (rng() < 0.5 ? 0.88 + 0.02 * rng() : 1.1 + 0.02 * rng());
    ys = xs.map((x) => rund(m0 * x + (rng() - 0.5) * u * 0.8, 3));
    mMax = Math.min(...xs.map((x, k) => (ys[k]! + u) / x));
    mMin = Math.max(...xs.map((x, k) => (ys[k]! - u) / x));
    hMittel = ((mMax + mMin) / 2) * E_LADUNG * 1e19;
    dh = ((mMax - mMin) / 2) * E_LADUNG * 1e19;
    const abstand = Math.abs(hMittel - 6.63);
    if (mMax - mMin > 0.35 && (passt ? abstand < 0.5 * dh : abstand > 1.5 * dh)) break;
  }
  const koord: Content = {
    t: "coord", xMin: 0, xMax: 0.9, xStep: 0.1, xLabelEvery: 0.1, yMin: 0, yMax: 4.4, yStep: 0.2, yLabelEvery: 1, xLabel: "$f$ in PHz", yLabel: "$U$ in V",
    lines: [
      ...xs.map((x, i) => ({ points: [[x, ys[i]! - u], [x, ys[i]! + u]] as Pt[] })),
      { points: [[0, 0], [0.9, mMax * 0.9]] as Pt[], label: "A", dashed: true, color: "g2" as const },
      { points: [[0, 0], [0.9, mMin * 0.9]] as Pt[], label: "B", dashed: true, color: "g3" as const },
    ],
    dots: xs.map((x, i) => [x, ys[i]!] as Pt),
  };
  const h = rund(hMittel, 3), d = rund(dh, 2);
  return aufgabe(
    [...intro(`Fünf Leuchtdioden wurden vermessen, jede Einsatzspannung $U$ ist auf ${zg(u, "V")} genau. Die Ursprungsgeraden A und B sind die steilste und die flachste, die noch zu allen Fehlerbalken passen.`), koord],
    [
      step("Lies ab, welche Steigungen die beiden Geraden haben.", [
        groesse(rund(mMax, 3), "V/PHz", "$m_{\\mathrm{A}} =$", ["V/PHz", "V", "PHz"], 0.02),
        groesse(rund(mMin, 3), "V/PHz", "$m_{\\mathrm{B}} =$", ["V/PHz", "V", "PHz"], 0.02),
      ], "Beide Geraden beginnen im Ursprung. Suche auf jeder Geraden einen Punkt weit rechts und teile $U$ durch $f$.",
        `Gerade A: $m \\approx ${komma(mMax, 3)}\\,\\mathsf{\\frac{V}{PHz}}$. Gerade B: $m \\approx ${komma(mMin, 3)}\\,\\mathsf{\\frac{V}{PHz}}$.`),
      step("Bestimme aus den beiden Steigungen den Wert von $h$ und seine Messunsicherheit $\\Delta h$. Gib beide als Vielfaches von $10^{-34}\\,\\mathsf{J\\,s}$ an.", [
        satz("$h =$ (", zahlGap(h, { decimal: true, relTolerance: 0.035 }), " ± ", zahlGap(d, { decimal: true, tolerance: 0.18 }), ") · $10^{-34}\\,\\mathsf{J\\,s}$"),
      ], "Jede Steigung liefert mit $h = e\\cdot m$ einen Wert. Nimm die Mitte der beiden Werte und den halben Abstand. Denke an $1\\,\\mathsf{PHz} = 10^{15}\\,\\mathsf{Hz}$.",
        `Aus A folgt $h \\approx ${komma(mMax * E_LADUNG * 1e19, 3)}\\cdot 10^{-34}\\,\\mathsf{J\\,s}$, aus B folgt $h \\approx ${komma(mMin * E_LADUNG * 1e19, 3)}\\cdot 10^{-34}\\,\\mathsf{J\\,s}$. Mitte und halber Abstand: $h = (${komma(h, 3)} \\pm ${komma(d, 2)})\\cdot 10^{-34}\\,\\mathsf{J\\,s}$.`),
      step("Passt dein Ergebnis zum Tabellenwert $h = 6{,}63\\cdot 10^{-34}\\,\\mathsf{J\\,s}$?", [wahl(rng, passt ? "Ja, der Tabellenwert liegt im Messbereich." : "Nein, er liegt außerhalb des Bereichs.", passt
        ? [
          { text: "Nein, der Tabellenwert liegt außerhalb davon.", grund: "Bilde die Grenzen aus deinem Wert minus und plus der Unsicherheit. Wo liegt 6,63?" },
          { text: "Nein, denn mein Mittelwert ist nicht genau 6,63.", grund: "Jede Messung streut. Verglichen wird mit dem Bereich um deinen Wert, nicht mit einer einzelnen Zahl." },
          { text: "Das lässt sich allein mit der Geraden A prüfen.", grund: "Eine Gerade liefert nur eine Grenze. Welche Rolle spielt die andere?" },
        ]
        : [
          { text: "Ja, der Tabellenwert liegt im Messbereich.", grund: "Bilde die Grenzen aus deinem Wert minus und plus der Unsicherheit. Wo liegt 6,63?" },
          { text: "Ja, er weicht nur um wenige Prozent ab.", grund: "Wie viele Prozent noch passen, legt hier nicht das Gefühl fest. Was sagt deine Messunsicherheit?" },
          { text: "Ja, denn jede Messung streut ein wenig.", grund: "Wie stark deine Messung streut, steht in $\\Delta h$. Reicht das bis zum Tabellenwert?" },
        ])], "Berechne die untere und die obere Grenze deines Ergebnisses.",
        `Der Bereich reicht von ${de(h - d, 2)} bis ${de(h + d, 2)} (mal $10^{-34}\\,\\mathsf{J\\,s}$). Der Tabellenwert 6,63 liegt ${passt ? "darin" : "nicht darin"}.`),
    ], "quant-led");
};

// ---------------------------------------------------------------------------
// f-E-Diagramm

const fAchsen = (yMin: number, yMax: number, xMax: number) => ({ t: "coord" as const, xMin: 0, xMax, xStep: 0.1, xLabelEvery: 0.2, yMin, yMax, yStep: 0.5, yLabelEvery: 1, xLabel: "$f$ in PHz", yLabel: "$E$ in eV" });

const fe1: Gen = (rng) => {
  // Messgerade mit leicht abweichender Steigung: h muss aus dem Diagramm kommen
  const faktor = pick(rng, [0.91, 0.92, 0.93, 1.07, 1.08, 1.09]);
  const m = H_E * faktor;
  const f1 = pick(rng, [0.3, 0.4, 0.5]);
  const df = pick(rng, [0.4, 0.5, 0.6, 0.7].filter((d) => f1 + d <= 1.1));
  const hMess = rund(H_PLANCK * faktor, 3);
  const koord: Content = {
    ...fAchsen(0, 5.5, 1.2),
    lines: [{ points: [[0, 0], [1.15, rund(m * 1.15, 5)]] }],
    slopes: [{ at: [f1, rund(m * f1, 5)], dx: df, dy: rund(m * df, 5), dxLabel: { gap: "number", answer: df, decimal: true, tolerance: 0.01, unit: "PHz" }, dyLabel: { gap: "number", answer: rund(m * df, 3), decimal: true, tolerance: 0.07, unit: "eV" } }],
  };
  return aufgabe(intro("In einem Versuch wurde zu verschiedenen Frequenzen $f$ die Energie $E$ eines Photons gemessen. Das Diagramm zeigt die Ausgleichsgerade ($1\\,\\mathsf{PHz} = 10^{15}\\,\\mathsf{Hz}$)."), [
    step("Lies die beiden Seiten des Steigungsdreiecks ab.", [koord], "Gehe von den Ecken des Dreiecks senkrecht und waagerecht zu den Achsen.",
      `$\\Delta f = ${komma(df)}\\,\\mathsf{PHz}$ und $\\Delta E \\approx ${komma(m * df, 3)}\\,\\mathsf{eV}$`),
    step("Welchen Wert des planckschen Wirkungsquantums liefert diese Messung?", [{
      t: "groesse",
      draw: {
        gap: "groesse", answer: hMess, unit: "J·s", unitMode: "any", relTolerance: 0.055, label: "$h =$", units: EINHEIT_H,
        fehler: [{ value: rund(H_PLANCK, 3), message: "Das ist der Tabellenwert. Rechne mit der Steigung dieser Messgeraden." }],
      },
    }],
      `Die Steigung ist $\\frac{\\Delta E}{\\Delta f}$. Rechne die Energie in Joule und die Frequenz in Hertz um: ${EV_IN_J}.`,
      `$h = \\frac{\\Delta E}{\\Delta f} \\approx \\frac{${komma(m * df, 3)}\\cdot 1{,}602\\cdot 10^{-19}\\,\\mathsf{J}}{${komma(df)}\\cdot 10^{15}\\,\\mathsf{Hz}}$\nergibt $h \\approx ${komma(hMess / 1e-34, 3)}\\cdot 10^{-34}\\,\\mathsf{J\\,s}$.`),
  ], "quant-f-e");
};

const F_MESS = [0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15, 1.2];
const fe2: Gen = (rng) => {
  // zwei Versuche, jeder mit und ohne Achsenabschnitt: Der Szenentext verrät die Deutung nicht
  const zelle = rng() < 0.5;
  const durchUrsprung = rng() < 0.5;
  const W = durchUrsprung ? 0 : zelle ? pick(rng, [1.9, 2.1, 2.3, 2.5]) : -pick(rng, [0.4, 0.5]);
  // gemessen wird nur oberhalb der Grenzfrequenz (Energie mindestens 0,25 eV); nach oben bleibt Platz im Diagramm
  const moeglich = F_MESS.filter((f) => H_E * f - W >= 0.25 && H_E * f - W <= 5.4);
  const fs = pickN(rng, moeglich.slice(1), 4).concat(moeglich[0]!).sort((a, b) => a - b);
  const pts: Pt[] = fs.map((f) => [f, rund(H_E * f - W + (rng() - 0.5) * 0.08, 3)] as Pt);
  const gap: CurveGap = {
    gap: "curve", kind: "line", answer: { m: rund(H_E, 4), b: -W }, snap: 1, snapY: 0.1,
    band: { at: [fs[0]!, fs[fs.length - 1]!], tol: 1e-6 }, fitTo: { points: pts, maxWorse: 0.07 },
  };
  const sym = "$E$";
  const richtig = durchUrsprung ? 0 : 1;
  const optionen = [
    { text: `${sym} ist proportional zu $f$: Die Gerade geht durch den Ursprung.`, grund: "Verlängere deine Gerade bis zur senkrechten Achse. Bei welchem Wert kommt sie an?" },
    { text: `${sym} wächst linear mit $f$, die Gerade verfehlt den Ursprung.`, grund: "Verlängere deine Gerade bis zur senkrechten Achse. Liegt der Schnittpunkt wirklich weit von null entfernt?" },
    { text: `${sym} ist antiproportional zu $f$: Doppelte Frequenz halbiert die Energie.`, grund: "Bei einer Antiproportionalität würden die Werte mit wachsender Frequenz fallen." },
    { text: `${sym} hängt nicht von $f$ ab: Die Messpunkte liegen auf gleicher Höhe.`, grund: "Vergleiche den Punkt ganz links mit dem Punkt ganz rechts." },
  ];
  const reihenfolge = shuffled(rng, [0, 1, 2, 3]);
  const text = zelle ? "An einer Fotozelle wurde zu fünf Frequenzen $f$ des Lichts eine Energie $E$ bestimmt" : "An Leuchtdioden wurde zu fünf Frequenzen $f$ ihres Lichts eine Energie $E$ bestimmt";
  const deutung = zelle
    ? durchUrsprung ? "$E$ ist hier die Energie der Photonen." : "$E$ ist hier die größte kinetische Energie der ausgelösten Elektronen."
    : durchUrsprung ? "$E = e\\cdot U$ wurde hier mit der Spannung berechnet, bei der die Diode gerade zu leuchten beginnt." : "$E = e\\cdot U$ wurde hier mit der Spannung bei einer festen Stromstärke berechnet. Darin steckt ein fester zusätzlicher Anteil.";
  return aufgabe(intro(`${text} ($1\\,\\mathsf{PHz} = 10^{15}\\,\\mathsf{Hz}$).`), [
    step("Zeichne die Ausgleichsgerade. Setze dazu P und Q so, dass die Gerade gut zu allen Punkten passt.", [{ ...fAchsen(-3, 5.5, 1.3), yLabel: "$E$ in eV", dots: pts, draw: [gap] }],
      "Lege die Gerade nur nach den Messpunkten. Sie muss nicht durch den Ursprung gehen, setze P ruhig weit nach links.",
      `Eine gute Gerade geht etwa durch (0 | ${de(-W, 1)}) und (1 | ${de(H_E - W, 1)}).`),
    step(`Ist ${sym} proportional zu $f$?`, [{
      t: "choice", options: reihenfolge.map((i) => optionen[i]!.text), answer: [reihenfolge.indexOf(richtig)],
      mistakes: reihenfolge.flatMap((i, option) => (i === richtig ? [] : [{ option, message: optionen[i]!.grund }])),
    }], "Schau, wo deine Gerade die senkrechte Achse schneidet.",
      `${durchUrsprung ? "Die verlängerte Gerade geht durch den Ursprung. Also ist $E$ proportional zu $f$." : `Die verlängerte Gerade schneidet die Achse etwa bei $${W > 0 ? "-" : "+"}${komma(Math.abs(W))}\\,\\mathsf{eV}$. $E$ wächst linear mit $f$, ist aber nicht proportional dazu.`} ${deutung}`),
  ], "quant-f-e");
};

const fe3: Gen = (rng) => {
  const W = pick(rng, [1.9, 2, 2.1, 2.25, 2.3, 2.5, 2.75, 3]);
  const W2 = pick(rng, [2, 2.25, 2.5, 2.75, 3, 3.25, 3.5].filter((w) => Math.abs(w - W) >= 0.45));
  const f0 = W / H_E;
  const deutungen = [
    {
      f: "Was bedeutet der Achsenabschnitt für die Metallplatte 1?",
      r: "Sein Betrag ist die Austrittsarbeit des Metalls.",
      w: [
        { text: "Er ist die Energie, die Elektronen ohne Licht schon haben.", grund: "Ohne Licht treten keine Elektronen aus. Vergleiche mit der Gleichung $E = h\\cdot f - W_{\\mathrm{A}}$." },
        { text: "Sein Betrag ist die größte Energie eines Photons.", grund: "Die Energie eines Photons ist $h\\cdot f$ und wächst mit der Frequenz, sie ist nicht fest." },
        { text: "Sein Betrag ist die Grenzfrequenz des Metalls.", grund: "An der senkrechten Achse steht eine Energie, keine Frequenz." },
      ],
      h: "Vergleiche die Gerade mit der Gleichung $E = h\\cdot f - W_{\\mathrm{A}}$.",
      e: `Aus $E = h\\cdot f - W_{\\mathrm{A}}$ folgt $W_{\\mathrm{A}} = ${komma(W)}\\,\\mathsf{eV}$.`,
    },
    {
      f: "Was bedeutet die Stelle, an der die Gerade die $f$-Achse schneidet?",
      r: "Ein Photon reicht dort gerade, um ein Elektron auszulösen.",
      w: [
        { text: "Ab dort hat jedes Photon keine Energie mehr.", grund: "Die Energie eines Photons ist $h\\cdot f$. Sie ist bei dieser Frequenz nicht null." },
        { text: "Dort kommen die meisten Photonen auf der Platte an.", grund: "Das Diagramm zeigt Energien je Elektron. Über die Zahl der Photonen sagt es nichts." },
        { text: "Oberhalb davon treten keine Elektronen mehr aus.", grund: "Auf welcher Seite dieser Stelle liegt der durchgezogene Teil der Geraden?" },
      ],
      h: "Lies ab, welche Bewegungsenergie die Elektronen an dieser Stelle haben. Wofür wurde die Energie des Photons gebraucht?",
      e: "An der Grenzfrequenz ist $h\\cdot f_{\\mathrm{G}} = W_{\\mathrm{A}}$. Für Bewegungsenergie bleibt nichts übrig.",
    },
    {
      f: "Was gibt die Steigung der Geraden an?",
      r: "Das Wirkungsquantum $h$, für jedes Metall gleich.",
      w: [
        { text: "Die Austrittsarbeit, für jedes Metall anders.", grund: "Die Austrittsarbeit ist eine Energie. Die Steigung ist eine Energie je Frequenz." },
        { text: "Die Zahl der Elektronen je Sekunde.", grund: "Im Diagramm steht keine Stromstärke. Welche Größen stehen an den Achsen?" },
        { text: "Die Grenzfrequenz, für jedes Metall anders.", grund: "Die Grenzfrequenz liest man als Stelle auf der $f$-Achse ab, nicht als Steigung." },
      ],
      h: "Vergleiche die Gerade mit der Gleichung $E = h\\cdot f - W_{\\mathrm{A}}$. Was steht vor $f$?",
      e: "In $E = h\\cdot f - W_{\\mathrm{A}}$ steht $h$ vor $f$. Die Steigung ist also $h$.",
    },
    {
      f: `Platte 1 und eine Platte 2 mit ${zg(W2, "eV", "W_A")} werden mit demselben Licht bestrahlt, beide senden Elektronen aus. Welche Elektronen sind höchstens schneller?`,
      r: W2 > W ? "die Elektronen aus Platte 1" : "die Elektronen aus Platte 2",
      w: [
        { text: W2 > W ? "die Elektronen aus Platte 2" : "die Elektronen aus Platte 1", grund: "Bei welcher Platte geht mehr von der Energie des Photons für das Herauslösen weg?" },
        { text: "beide gleich, weil das Licht dasselbe ist", grund: "Die Photonen sind gleich. Ist auch die Energie gleich, die zum Herauslösen gebraucht wird?" },
      ],
      h: "Vergleiche die Austrittsarbeit von Platte 1 (aus dem Diagramm) mit der von Platte 2.",
      e: `Platte 1 hat $W_{\\mathrm{A}} = ${komma(W)}\\,\\mathsf{eV}$. Bei der kleineren Austrittsarbeit bleibt mehr Bewegungsenergie übrig.`,
    },
  ];
  const d = pick(rng, deutungen);
  const koord: Content = {
    ...fAchsen(-4, 3, 1.2),
    lines: [
      { points: [[0, -W], [f0, 0]], dashed: true },
      { points: [[f0, 0], [1.15, rund(H_E * 1.15 - W, 4)]], label: "1" },
    ],
  };
  const fsZiel = [0.7, 0.8, 0.9, 1, 1.1];
  const gap: CurveGap = {
    gap: "curve", kind: "line", answer: { m: rund(H_E, 4), b: -W2 }, snap: 1, snapY: 0.1,
    band: { at: [0.7, 1.1], tol: 1e-6 }, fitTo: { points: fsZiel.map((f) => [f, rund(H_E * f - W2, 4)] as Pt), maxWorse: 0.1 },
  };
  return aufgabe([...intro("Das Diagramm zeigt für die Metallplatte 1 die größte kinetische Energie der ausgelösten Elektronen über der Frequenz des Lichts. Der gestrichelte Teil verlängert die Gerade."), koord], [
    step("Lies den Achsenabschnitt und die Grenzfrequenz ab.", [
      satz("Die Gerade schneidet die $E$-Achse bei ", zahlGap(-W, { unit: "eV", decimal: true, signed: true, tolerance: 0.15 })),
      satz("Die Grenzfrequenz ist $f_{\\mathrm{G}} =$ ", zahlGap(rund(f0, 3), { unit: "PHz", decimal: true, tolerance: 0.04 })),
    ], "Die Grenzfrequenz ist die Frequenz, ab der überhaupt Elektronen austreten. Welche Energie haben sie dort?",
      `Achsenabschnitt $-${komma(W)}\\,\\mathsf{eV}$, Grenzfrequenz $f_{\\mathrm{G}} \\approx ${komma(f0, 2)}\\,\\mathsf{PHz}$`),
    step(d.f, [wahl(rng, d.r, d.w)], d.h, d.e),
    step(`Eine Metallplatte 2 hat die Austrittsarbeit ${zg(W2, "eV", "W_A")}. Zeichne ihre Gerade mit zwei Punkten.`, [{ ...fAchsen(-4, 3, 1.2), lines: [{ points: [[f0, 0], [1.15, rund(H_E * 1.15 - W, 4)]], label: "1", dashed: true }], draw: [gap] }],
      "Welche Größe der Gleichung hängt vom Metall ab, und welche ist für alle Metalle gleich?",
      `Die Gerade ist parallel zur ersten, weil $h$ gleich bleibt. Sie geht durch (0 | ${de(-W2, 2)}) und (1 | ${de(H_E - W2, 2)}).`),
  ], "quant-f-e");
};

// ---------------------------------------------------------------------------
// Fotoeffekt mit Vakuum-Fotozelle

const TEILE = [
  { name: "Kathode", funktion: "löst Elektronen aus", grund: "Auf dieser Elektrode landet das Licht. Was passiert dort mit dem Metall?" },
  { name: "Anode", funktion: "sammelt die Elektronen", grund: "Diese Elektrode hat ein Loch für das Licht und steht der beleuchteten Fläche gegenüber. Was tut sie mit den Elektronen?" },
  { name: "Spannungsquelle", funktion: "bremst die Elektronen", grund: "Sieh dir das Schaltzeichen an: Der Pfeil bedeutet, dass man etwas einstellen kann." },
  { name: "Strommesser", funktion: "zeigt den Strom", grund: "Sieh dir das Schaltzeichen an: Das A steht für die Einheit der gemessenen Größe." },
] as const;
function zellenSkizze(nummern: number[]): Content {
  const items: SketchItem[] = [
    { k: "circle", center: [4, 4], r: 2.2 },
    // Kathode: Metallschicht links
    { k: "line", from: [2.5, 3.0], to: [2.5, 5.0], thick: true },
    // Anode als Ring (im Schnitt zwei Stücke mit Öffnung für das Licht)
    { k: "line", from: [5.1, 4.7], to: [5.1, 5.3], thick: true },
    { k: "line", from: [5.1, 2.7], to: [5.1, 3.3], thick: true },
    { k: "line", from: [5.1, 3.3], to: [5.1, 4.7], dashed: true },
    // Licht durch die Öffnung auf die Innenfläche der Kathode
    { k: "line", from: [7.6, 4.9], to: [2.65, 3.9], color: "g2", arrow: true },
    { k: "text", at: [7.6, 5.4], text: "Licht" },
    // Stromkreis: Kathode, regelbare Quelle, Messgerät, Anode
    { k: "line", from: [2.5, 3.0], to: [2.5, 0.6] },
    { k: "line", from: [2.5, 0.6], to: [3.0, 0.6] },
    { k: "circle", center: [3.5, 0.6], r: 0.5 },
    { k: "line", from: [3.0, 0.6], to: [4.0, 0.6] },
    { k: "line", from: [2.9, 0.0], to: [4.2, 1.3], arrow: true },
    { k: "line", from: [4.0, 0.6], to: [4.8, 0.6] },
    { k: "circle", center: [5.3, 0.6], r: 0.5 },
    { k: "text", at: [5.3, 0.6], text: "A" },
    { k: "line", from: [5.8, 0.6], to: [6.6, 0.6] },
    { k: "line", from: [6.6, 0.6], to: [6.6, 2.7] },
    { k: "line", from: [6.6, 2.7], to: [5.1, 2.7] },
    { k: "text", at: [1.9, 4.9], text: String(nummern[0]), bold: true },
    { k: "text", at: [4.6, 5.4], text: String(nummern[1]), bold: true },
    { k: "text", at: [3.5, 1.7], text: String(nummern[2]), bold: true },
    { k: "text", at: [5.3, 1.6], text: String(nummern[3]), bold: true },
  ];
  return { t: "sketch", width: 8.2, height: 6.4, items, alt: "Fotozelle mit Glaskolben, einer Metallschicht, einem Ring und einem Stromkreis. Vier Teile sind nummeriert." };
}
/** Auswahlfeld zu Teil n: eigene Rückmeldung mit Teilnummer und Grund */
const teilFeld = (n: number, optionen: readonly string[], answer: number, grund: string) =>
  ({ gap: "select" as const, options: [...optionen], answer, mistakes: optionen.flatMap((_, option) => (option === answer ? [] : [{ option, message: `Teil ${n}: ${grund}` }])) });

/** Kathode und Linie, bei denen ein messbarer Fotostrom mit Grenzspannung ab 0,3 V fließt */
const zustandZelle = (kathode: number, filter: number) => FO.normalisiere({ ...FO.START, versuch: 1, kathode, filter });
const ALLE_ZELLEN = FO.K.kathoden.flatMap((_, k) => FO.K.linien.map((__, f) => ({ k, f, U: FO.grenzspannung(zustandZelle(k, f)) })));
const ZELLEN = ALLE_ZELLEN.filter((z) => z.U >= 0.3);
/** „an der Cäsium-Kathode“ bzw. bei der Kathode ohne bekannten Stoff „an der Kathode aus Material X“ */
const kathodenName = (k: number) => (FO.K.kathoden[k]!.name === "Material X" ? "Kathode aus Material X" : `${FO.K.kathoden[k]!.name}-Kathode`);

const foto1: Gen = (rng) => {
  const z = pick(rng, ZELLEN);
  const U = rund(Number(z.U.toFixed(2)), 3);
  const E = rund(E_LADUNG * U, 3);
  const nummern = shuffled(rng, [1, 2, 3, 4]);
  const funktionen = TEILE.map((t) => t.funktion);
  // zwei Teile je Zeile: So bleibt die Skizze auch im Querformat groß
  const zeilen = [[1, 2], [3, 4]].map((paar) => satz(...paar.flatMap((n) => [`${n % 2 ? "" : " "}Teil ${n}: `, teilFeld(n, funktionen, nummern.indexOf(n), TEILE[nummern.indexOf(n)]!.grund)])));
  const [kathode, anode] = [nummern[0]!, nummern[1]!];
  const nm = de(FO.K.linien[z.f]!.nm, 1);
  return aufgabe(intro("In einer Vakuum-Fotozelle fällt Licht durch einen Ring auf eine Metallschicht. Eine Gegenspannung bremst die ausgelösten Elektronen."), [
    step("Was tun die nummerierten Teile?", [zellenSkizze(nummern), ...zeilen],
      "Verfolge das Licht: Auf welcher Elektrode landet es? Dort treten die Elektronen aus.",
      "Die beleuchtete Schicht ist die Kathode, der Ring die Anode. Die regelbare Quelle liefert die Gegenspannung, der Strommesser zeigt den Fotostrom."),
    step("Welche Elektrode muss mit dem Minuspol der Quelle verbunden sein, damit die Spannung die Elektronen bremst?", [wahl(rng, `die Elektrode an Teil ${anode}`, [
      { text: `die Elektrode an Teil ${kathode}`, grund: "Die Elektronen sollen auf dem Weg gebremst werden. Welche Elektrode muss sie abstoßen?" },
    ])], "Elektronen sind negativ geladen. Ein Minuspol stößt sie ab.",
      "Der Minuspol liegt am Ring, also an der Anode. Er stößt die anfliegenden Elektronen ab und bremst sie."),
    step(`Miss in der Simulation die Grenzspannung bei ${nm} nm an der ${kathodenName(z.k)}. Berechne daraus die größte kinetische Energie der Elektronen.`, [
      { t: "sim", sim: "fotoeffekt", start: { versuch: 1, filter: z.f, kathode: z.k, I: 100, Uc: 0, ablesen: 1 }, gesperrt: ["versuch", "filter", "kathode", "I", "ablesefehler", "ablesen"], ansicht: "aufbau", tabelle: false, auswertung: false, caption: "Erhöhe die Gegenspannung, bis der Fotostrom gerade null wird. Die vergrößerte Skala des Spannungsmessers findest du unten in der Ansicht „Messgeräte“." },
      satz("$U_{\\mathrm{G}} =$ ", zahlGap(U, { unit: "V", decimal: true, tolerance: 0.035 })),
      groesse(E, "J", "$E_{\\mathrm{kin,max}} =$", ["J", "eV", "V"], rund(Math.max(0.05, 0.04 / U), 3)),
    ], "Kurz vor null fließt noch ein kleiner Strom. Bei der Grenzspannung schaffen es auch die schnellsten Elektronen nicht mehr. Wie viel Energie geben sie im Gegenfeld ab?",
      `$U_{\\mathrm{G}} \\approx ${komma(U)}\\,\\mathsf{V}$, also $E_{\\mathrm{kin,max}} = e\\cdot U_{\\mathrm{G}} \\approx ${komma(E / 1e-19, 3)}\\cdot 10^{-19}\\,\\mathsf{J}$.`),
  ], "quant-fotoeffekt");
};

const METALLE = [
  { name: "Cäsium", W: 1.94 }, { name: "Kalium", W: 2.3 }, { name: "Calcium", W: 2.87 }, { name: "Magnesium", W: 3.66 }, { name: "Zink", W: 4.3 },
] as const;
const METALL_FAELLE = METALLE.flatMap((m) => [248, 254, 280, 313, 334, 365, 405, 436].map((nm) => ({ m, nm, U: rund(Number(((H_PLANCK * C_LICHT) / (E_LADUNG * nm * 1e-9) - m.W).toFixed(2)), 3) }))).filter((x) => x.U >= 0.25);

const foto2: Gen = (rng) => {
  const { nm, U, m } = pick(rng, METALL_FAELLE);
  const W = rund((H_PLANCK * C_LICHT) / (E_LADUNG * nm * 1e-9) - U, 3);
  const fG = rund((W * E_LADUNG) / H_PLANCK / 1e12, 3);
  return aufgabe([
    ...intro(`Eine Fotozelle mit unbekannter Kathode wird mit Licht der Wellenlänge ${zg(nm, "nm", "λ")} beleuchtet. Die Grenzspannung beträgt ${zg(U, "V", "U_G")}.`),
    tabelle(["Metall", "Austrittsarbeit in eV"], shuffled(rng, METALLE).map((x) => [[x.name], [de(x.W, 2)]])),
  ], [
    step("Bestimme die Austrittsarbeit der Kathode.", [groesse(W, "eV", "$W_{\\mathrm{A}} =$", ["eV", "J", "V"], 0.02)],
      "Die Energie eines Photons reicht für zwei Dinge: das Elektron aus dem Metall lösen und ihm Bewegungsenergie geben.",
      `$W_{\\mathrm{A}} = \\frac{h\\cdot c}{\\lambda} - e\\cdot U_{\\mathrm{G}} \\approx ${komma((H_PLANCK * C_LICHT) / (E_LADUNG * nm * 1e-9), 3)}\\,\\mathsf{eV} - ${komma(U)}\\,\\mathsf{eV} = ${komma(W)}\\,\\mathsf{eV}$`),
    step("Berechne die Grenzfrequenz der Kathode.", [groesse(fG, "THz", "$f_{\\mathrm{G}} =$", ["THz", "Hz", "nm", "eV"], 0.025)],
      `Bei der Grenzfrequenz reicht die Energie eines Photons gerade für die Austrittsarbeit. Rechne sie in Joule um: ${EV_IN_J}.`,
      `$f_{\\mathrm{G}} = \\frac{W_{\\mathrm{A}}}{h} \\approx ${komma(fG)}\\,\\mathsf{THz}$`),
    step("Aus welchem Metall besteht die Kathode?", [satz("Die Kathode besteht aus ", { gap: "select", options: METALLE.map((x) => x.name), answer: METALLE.indexOf(m) }, ".")],
      "Vergleiche deinen Wert der Austrittsarbeit mit der Tabelle.",
      `Am besten passt ${m.name} mit $${komma(m.W)}\\,\\mathsf{eV}$.`),
  ], "quant-fotoeffekt");
};

const TRIPEL = FO.K.kathoden.flatMap((_, k) => {
  const lagen = ALLE_ZELLEN.filter((z) => z.k === k && z.U >= 0.1).map((z) => z.f);
  return lagen.flatMap((a, i) => lagen.slice(i + 1).flatMap((b, j) => lagen.slice(i + j + 2).map((c) => ({ k, linien: [a, b, c] }))));
}).filter(({ linien }) => (FO.frequenz(FO.K.linien[linien[0]!]!.nm) - FO.frequenz(FO.K.linien[linien[2]!]!.nm)) / 1e15 >= 0.18);

const foto3: Gen = (rng) => {
  const t = pick(rng, TRIPEL);
  const nachW = rng() < 0.5;
  const kathode = FO.K.kathoden[t.k]!;
  const W = kathode.W;
  const werte = t.linien.map((f) => ({ f, nm: FO.K.linien[f]!.nm, x: rund(FO.frequenz(FO.K.linien[f]!.nm) / 1e15, 3), U: rund(Number(FO.grenzspannung(zustandZelle(t.k, f)).toFixed(2)), 3) }));
  const pts: Pt[] = werte.map((w) => [w.x, w.U] as Pt);
  const gap: CurveGap = {
    gap: "curve", kind: "line", answer: { m: rund(H_E, 4), b: -W }, snap: 1, snapY: 0.1,
    band: { at: [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))], tol: 1e-6 }, fitTo: { points: pts, maxWorse: 0.05 },
  };
  const koord: Content = { ...fAchsen(-3, 2.5, 1.1), yLabel: E_KIN_ACHSE, dots: pts, draw: [gap] };
  const [fA, fB] = pick(rng, [[0.5, 0.8], [0.5, 0.9], [0.6, 0.9], [0.6, 1], [0.7, 1], [0.4, 0.9]] as const);
  const dE = rund(H_E * (fB - fA), 3);
  // Ab Schritt 3 liegt die Ausgleichsgerade fest im Diagramm: Jede angenommene eigene Gerade führt so zu denselben Ablesewerten
  const fG = W / H_E, fEnde = Math.min(1.1, (2.5 + W) / H_E);
  const fest: Content = {
    ...fAchsen(-3, 2.5, 1.1), yLabel: E_KIN_ACHSE, dots: pts,
    lines: [{ points: [[0, -W], [rund(fG, 4), 0]], dashed: true }, { points: [[rund(fG, 4), 0], [rund(fEnde, 4), rund(H_E * fEnde - W, 4)]] }],
  };
  return aufgabe(intro(`Eine Fotozelle mit einer ${kathodenName(t.k)} wird nacheinander mit drei Linien einer Quecksilberlampe beleuchtet. Du bestimmst daraus $h$ und ${nachW ? "die Austrittsarbeit" : "die Grenzfrequenz"}.`), [
    step("Miss die Grenzspannung $U_{\\mathrm{G}}$ für die drei Linien.", [
      { t: "sim", sim: "fotoeffekt", start: { versuch: 1, filter: t.linien[0]!, kathode: t.k, I: 100, Uc: 0, ablesen: 1 }, gesperrt: ["versuch", "kathode", "I", "ablesefehler", "ablesen"], ansicht: "aufbau", tabelle: false, auswertung: false, caption: "Wähle den Filter und erhöhe die Gegenspannung, bis der Fotostrom gerade null wird. Die vergrößerte Skala findest du unten in der Ansicht „Messgeräte“." },
      ...werte.map((w) => satz(`Bei ${de(w.nm, 1)} nm ist $U_{\\mathrm{G}} =$ `, zahlGap(w.U, { unit: "V", decimal: true, tolerance: 0.04 }))),
    ], "Stelle erst den Filter ein. Drehe dann die Gegenspannung langsam hoch, bis der Strommesser zum ersten Mal null zeigt.",
      werte.map((w) => `Bei ${de(w.nm, 1)} nm ist $U_{\\mathrm{G}}$ etwa ${de(w.U, 2)} V.`).join(" ")),
    step("Hier ist $E_{\\mathrm{kin,max}} = e\\cdot U_{\\mathrm{G}}$ über der Frequenz aufgetragen. Zeichne die Ausgleichsgerade mit P und Q.", [koord],
      "Richte die Gerade nach den drei Punkten aus. Setze einen der Anfasser ruhig auf die senkrechte Achse.",
      `Eine gute Gerade geht etwa durch (0 | ${de(-W, 1)}) und (1 | ${de(H_E - W, 1)}).`),
    step(`Im Diagramm ist jetzt die Ausgleichsgerade eingezeichnet. Lies an ihr ab, um wie viel $E_{\\mathrm{kin,max}}$ von $f = ${komma(fA)}\\,\\mathsf{PHz}$ bis $f = ${komma(fB)}\\,\\mathsf{PHz}$ zunimmt. Bestimme daraus $h$.`, [
      fest,
      satz("$\\Delta E_{\\mathrm{kin,max}} =$ ", zahlGap(dE, { unit: "eV", decimal: true, relTolerance: 0.08 })),
      groesse(rund(H_PLANCK, 3), "J·s", "$h =$", EINHEIT_H, 0.09),
    ],
      `Teile den Energiezuwachs durch den Frequenzzuwachs. Rechne beides um: ${EV_IN_J} und $1\\,\\mathsf{PHz} = 10^{15}\\,\\mathsf{Hz}$.`,
      `Von $${komma(fA)}$ bis $${komma(fB)}\\,\\mathsf{PHz}$ nimmt die Energie um etwa $${komma(dE, 3)}\\,\\mathsf{eV}$ zu. Daraus folgt $h \\approx 6{,}6\\cdot 10^{-34}\\,\\mathsf{J\\,s}$.`),
    nachW
      ? step("Lies an der eingezeichneten Ausgleichsgeraden die Austrittsarbeit ab.", [fest, groesse(W, "eV", "$W_{\\mathrm{A}} =$", ["eV", "J", "V"], 0.12)],
      "Vergleiche die Gerade mit $E = h\\cdot f - W_{\\mathrm{A}}$. Wo steht $W_{\\mathrm{A}}$ im Diagramm?",
      `Die Gerade schneidet die senkrechte Achse bei etwa $-${komma(W, 3)}\\,\\mathsf{eV}$. Also ist $W_{\\mathrm{A}} \\approx ${komma(W, 3)}\\,\\mathsf{eV}$.`)
      : step("Lies an der eingezeichneten Ausgleichsgeraden die Grenzfrequenz der Kathode ab.", [fest, satz("$f_{\\mathrm{G}} =$ ", zahlGap(rund(W / H_E, 3), { unit: "PHz", decimal: true, relTolerance: 0.12 }))],
        "Bei der Grenzfrequenz treten die Elektronen ohne Bewegungsenergie aus. Wo liegt diese Stelle im Diagramm?",
        `Die Gerade schneidet die waagerechte Achse etwa bei $f_{\\mathrm{G}} \\approx ${komma(W / H_E, 3)}\\,\\mathsf{PHz}$.`),
  ], "quant-fotoeffekt");
};

// ---------------------------------------------------------------------------
// Beobachtungen mit dem Photonenmodell deuten

/** Platte und Licht immer gekoppelt: Nur Paare, bei denen wirklich Elektronen austreten (Cäsium 1,94 eV, Kalium 2,3 eV, Magnesium 3,66 eV, Zink 4,3 eV) */
const SZENEN = [
  ...["Cäsiumschicht", "Kaliumschicht"].flatMap((platte) => ["blauem Licht", "violettem Licht", "ultraviolettem Licht"].map((licht) => ({ platte, licht }))),
  { platte: "Magnesiumplatte", licht: "ultraviolettem Licht der Wellenlänge 254 nm" },
  { platte: "Zinkplatte", licht: "ultraviolettem Licht der Wellenlänge 254 nm" },
] as const;

const AUS_F = {
  richtig: [
    "Unter der Grenzfrequenz hilft auch helles Licht nicht.",
    "Die größte Elektronenenergie wächst linear mit der Frequenz.",
    "Die Grenzfrequenz hängt vom bestrahlten Metall ab.",
    "Ein Photon höherer Frequenz trägt mehr Energie.",
  ],
  falsch: [
    { text: "Helles Licht löst bei jeder Frequenz Elektronen aus, man muss nur lange genug warten.", grund: "Unterhalb der Grenzfrequenz kommt auch nach langer Zeit kein Elektron. Ein Photon reicht dort nicht aus." },
    { text: "Die größte Bewegungsenergie der Elektronen ist proportional zur Frequenz.", grund: "Die Gerade beginnt erst bei der Grenzfrequenz, sie geht nicht durch den Ursprung." },
    { text: "Alle Metalle haben dieselbe Grenzfrequenz.", grund: "Die Austrittsarbeit und damit die Grenzfrequenz unterscheiden sich von Metall zu Metall." },
    { text: "Die Energie eines Photons hängt nur von der Helligkeit des Lichts ab.", grund: "Die Helligkeit legt fest, wie viele Photonen ankommen, nicht wie viel Energie jedes einzelne hat." },
  ],
};
const AUS_I = {
  richtig: [
    "Doppelte Helligkeit bedeutet doppelt so viele Photonen je Sekunde.",
    "Bei gleicher Frequenz wächst der Fotostrom mit der Helligkeit.",
    "Die größte Elektronenenergie hängt nicht von der Helligkeit ab.",
    "Auch bei schwachem Licht treten sofort Elektronen aus.",
  ],
  falsch: [
    { text: "Helleres Licht macht die einzelnen Elektronen schneller.", grund: "Jedes Elektron bekommt die Energie eines Photons. Mehr Photonen ändern diese Energie nicht." },
    { text: "Die Grenzspannung steigt mit der Helligkeit.", grund: "Die Grenzspannung misst die größte Energie eines Elektrons. Hängt diese von der Zahl der Photonen ab?" },
    { text: "Jedes Photon löst sicher ein Elektron aus.", grund: "Viele Photonen lösen kein Elektron aus, nur ein Teil hat Erfolg." },
    { text: "Bei schwachem Licht sammelt ein Elektron erst lange Energie, bevor es austritt.", grund: "Das erwartet man im Wellenmodell. Gemessen wird aber kein merkliches Warten." },
  ],
};

const deuten1: Gen = (rng) => {
  const { platte, licht } = pick(rng, SZENEN);
  const nF = pick(rng, [1, 2, 3]), nI = pick(rng, [1, 2, 3]);
  return aufgabe(intro(`Eine ${platte} wird mit ${licht} bestrahlt, dabei treten Elektronen aus.`), [
    mehrfach(rng, "Du änderst die Frequenz des Lichts. Welche Aussagen treffen zu?", pickN(rng, AUS_F.richtig, nF), pickN(rng, AUS_F.falsch, 4 - nF),
      "Was legt die Energie eines einzelnen Photons fest?", "Die Frequenz legt die Energie jedes Photons fest: $E = h\\cdot f$. Erst wenn diese Energie größer als die Austrittsarbeit ist, treten Elektronen aus."),
    mehrfach(rng, "Du änderst nur die Helligkeit des Lichts. Welche Aussagen treffen zu?", pickN(rng, AUS_I.richtig, nI), pickN(rng, AUS_I.falsch, 4 - nI),
      "Was ändert sich, wenn die Lampe heller wird: die Zahl der Photonen oder die Energie jedes Photons?", "Helleres Licht derselben Frequenz bedeutet mehr Photonen je Sekunde. Jedes einzelne Photon hat dieselbe Energie."),
  ], "quant-deuten");
};

const deuten2: Gen = (rng) => {
  const UG = pick(rng, [0.8, 1.2, 1.6]), Is = pick(rng, [2, 4]);
  const k = pick(rng, [{ f: 2, wort: "verdoppelt" }, { f: 0.5, wort: "halbiert" }, { f: 1.5, wort: "auf das Eineinhalbfache erhöht" }]);
  const xs = [-0.4, 0, rund(UG / 2), UG, rund(UG + 0.4)];
  const kurve = (faktor: number): Pt[] => [[xs[0]!, Is * faktor], [0, Is * faktor], [xs[2]!, (Is * faktor) / 2], [UG, 0], [xs[4]!, 0]];
  const ziel = kurve(k.f);
  const gap: CurveGap = {
    gap: "curve", kind: "poly", answer: { pts: ziel }, xs: ziel.map((p) => p[0]), points: ziel, linear: "verbunden",
    abschnitte: [
      { name: "Abschnitt 1", falsch: "Ohne Gegenspannung fließt der größte Strom. Wie ändert sich die Zahl der Elektronen je Sekunde?" },
      { name: "Abschnitt 2", falsch: "Überlege für jede Spannung: Wie viele Elektronen kommen jetzt je Sekunde an, verglichen mit vorher?" },
      { name: "Abschnitt 3", falsch: "Bei welcher Spannung wird der Strom null? Hängt das von der Zahl der Photonen ab?" },
      { name: "Abschnitt 4", falsch: "Oberhalb der Grenzspannung erreicht kein Elektron die Anode, gleich wie hell das Licht ist." },
    ],
    tolerance: 1e-6, snap: 1, snapY: 0.5,
  };
  const koord: Content = {
    t: "coord", xMin: -0.4, xMax: rund(UG + 0.4), xStep: 0.2, xLabelEvery: 0.4, yMin: 0, yMax: Math.ceil(Is * Math.max(1, k.f)) + 1, yStep: 0.5, yLabelEvery: 1,
    xLabel: "$U$ in V", yLabel: "$I$ in nA", lines: [{ points: kurve(1), dashed: true, label: "alt" }], draw: [gap],
  };
  const wahlFeld = (richtig: "größer" | "gleich" | "kleiner") => ({ gap: "select" as const, options: ["größer", "gleich", "kleiner"], answer: ["größer", "gleich", "kleiner"].indexOf(richtig) });
  const aenderung = pick(rng, AENDERUNG);
  const zeilen = shuffled(rng, ["Energie eines Photons", "größte Bewegungsenergie der Elektronen", "Grenzspannung", "Austrittsarbeit des Metalls"].map((name, i) => ({ name, wert: aenderung.werte[i]! })));
  return aufgabe(intro("Das Diagramm zeigt vereinfacht den Fotostrom $I$ über der Gegenspannung $U$ für Licht einer festen Frequenz."), [
    step(`Die Helligkeit wird bei gleicher Frequenz ${k.wort}. Zeichne die neue Kennlinie.`, [koord],
      "Die Helligkeit ändert die Zahl der Photonen je Sekunde. Ändert sie auch die Energie eines Photons?",
      `Jeder Stromwert wird mit dem Faktor ${de(k.f, 1)} malgenommen. Die Grenzspannung bleibt bei ${de(UG, 1)} V.`),
    step(`${aenderung.text} Elektronen treten weiterhin aus. Was geschieht?`, [
      tabelle(["Größe", "wird"], zeilen.map((z) => [[z.name], [wahlFeld(z.wert)]]), true),
    ], "Beginne beim Photon: $E = h\\cdot f$. Was vom Metall und was vom Licht abhängt, trennst du dann.", aenderung.weg),
  ], "quant-deuten");
};

/** Änderung nach dem Zeichnen: Werte für Photonenenergie, größte Bewegungsenergie, Grenzspannung, Austrittsarbeit */
const AENDERUNG: { text: string; werte: ("größer" | "gleich" | "kleiner")[]; weg: string }[] = [
  { text: "Nun wird Licht mit höherer Frequenz eingestrahlt.", werte: ["größer", "größer", "größer", "gleich"], weg: "Die Photonenenergie wächst, die Austrittsarbeit bleibt. Also bleibt den Elektronen mehr Bewegungsenergie und die Grenzspannung steigt." },
  { text: "Nun wird Licht mit etwas kleinerer Frequenz eingestrahlt.", werte: ["kleiner", "kleiner", "kleiner", "gleich"], weg: "Die Photonenenergie sinkt, die Austrittsarbeit bleibt. Also bleibt den Elektronen weniger Bewegungsenergie und die Grenzspannung sinkt." },
  { text: "Bei gleichem Licht wird ein Metall mit größerer Austrittsarbeit verwendet.", werte: ["gleich", "kleiner", "kleiner", "größer"], weg: "Das Licht bleibt, also auch die Photonenenergie. Mehr davon wird zum Herauslösen gebraucht, deshalb sinken Bewegungsenergie und Grenzspannung." },
  { text: "Bei gleichem Licht wird ein Metall mit kleinerer Austrittsarbeit verwendet.", werte: ["gleich", "größer", "größer", "kleiner"], weg: "Das Licht bleibt, also auch die Photonenenergie. Weniger davon wird zum Herauslösen gebraucht, deshalb steigen Bewegungsenergie und Grenzspannung." },
];

interface Beobachtung {
  /** Sätze mit Platte p und Wellenlänge nm: nur physikalisch mögliche Paare */
  platten: readonly string[];
  nm: readonly number[];
  text: (p: string, nm: number) => string;
  welle: string;
  welleFalsch: Falsch[];
  photon: string;
  photonFalsch: Falsch[];
}
const ALLE_PLATTEN = ["Cäsiumschicht", "Kaliumschicht", "Calciumschicht", "Magnesiumplatte", "Zinkplatte"] as const;
const BEOB: Beobachtung[] = [
  {
    platten: ALLE_PLATTEN, nm: [680, 700, 750],
    text: (p, nm) => `Eine ${p} wird mit sehr hellem rotem Licht ($λ = ${nm}\\,\\mathsf{nm}$) bestrahlt. Auch nach vielen Minuten tritt kein Elektron aus.`,
    welle: "Helles Licht führt viel Energie zu, also treten bald Elektronen aus.",
    welleFalsch: [
      { text: "Rotes Licht kann auch als Welle keine Elektronen auslösen.", grund: "Im Wellenmodell zählt die zugeführte Energie. Sie wächst mit Helligkeit und Zeit." },
      { text: "Nur die Frequenz entscheidet, ob überhaupt Elektronen austreten.", grund: "Das ist eine Folge des Photonenmodells. Was kommt bei einer Welle mit der Zeit an?" },
    ],
    photon: "Ein Elektron bekommt nur ein Photon, und das reicht nicht.",
    photonFalsch: [
      { text: "Bei rotem Licht kommen zu wenige Photonen an.", grund: "Die Lampe ist sehr hell, also kommen sehr viele an. Die Zahl ist nicht das Problem." },
      { text: "Mehrere rote Photonen geben einem Elektron nacheinander Energie.", grund: "Dann müssten nach einiger Zeit Elektronen austreten. Was wird beobachtet?" },
    ],
  },
  {
    platten: ALLE_PLATTEN, nm: [200, 254],
    text: (p, nm) => `Eine ${p} wird mit sehr schwachem ultraviolettem Licht ($λ = ${nm}\\,\\mathsf{nm}$) bestrahlt. Die ersten Elektronen treten sofort aus.`,
    welle: "Ein Elektron müsste erst lange Energie sammeln.",
    welleFalsch: [
      { text: "Bei schwachem Licht kommt keine Energie auf dem Metall an.", grund: "Auch eine schwache Welle führt Energie zu, nur eben wenig je Sekunde." },
      { text: "Die ersten Elektronen haben besonders viel Energie.", grund: "Wenig Energie je Sekunde kann nicht sofort viel Energie in ein Elektron bringen." },
    ],
    photon: "Ein Photon gibt seine Energie auf einmal an ein Elektron.",
    photonFalsch: [
      { text: "Schwaches Licht besteht aus Photonen mit mehr Energie.", grund: "Die Energie eines Photons hängt von der Frequenz ab, nicht von der Helligkeit." },
      { text: "Die Elektronen sammeln die Energie mehrerer Photonen sehr schnell.", grund: "Bei schwachem Licht kommen nur wenige Photonen an. Wie viele braucht ein Elektron?" },
    ],
  },
  {
    platten: ["Cäsiumschicht", "Kaliumschicht"], nm: [436, 450, 470],
    text: (p, nm) => `Eine ${p} wird mit blauem Licht ($λ = ${nm}\\,\\mathsf{nm}$) bestrahlt. Macht man die Lampe viel heller, bleibt die Grenzspannung gleich.`,
    welle: "Die Grenzspannung steigt mit der Stärke der Welle.",
    welleFalsch: [
      { text: "Eine stärkere Welle löst weniger Elektronen aus.", grund: "Mehr zugeführte Energie verringert nicht die Zahl der Elektronen." },
      { text: "Die Grenzspannung hängt nur von der Frequenz ab.", grund: "Bei einer Welle steckt die Energie in der Stärke. Warum sollte die egal sein?" },
    ],
    photon: "Es kommen mehr Photonen an, jedes mit gleicher Energie.",
    photonFalsch: [
      { text: "Jedes Photon trägt mehr Energie, das Metall nimmt aber nur einen Teil.", grund: "Die Energie eines Photons hängt nur von der Frequenz ab, nicht von der Helligkeit." },
      { text: "Die zusätzlichen Photonen werden vom Metall zurückgeworfen.", grund: "Der Fotostrom wird größer, also wirken die zusätzlichen Photonen." },
    ],
  },
  {
    platten: ["Cäsiumschicht", "Kaliumschicht", "Calciumschicht"], nm: [365, 385],
    text: (p, nm) => `Eine ${p} wird mit Licht ($λ = ${nm}\\,\\mathsf{nm}$) bestrahlt. Bei gleicher Lampenleistung und kürzerer Wellenlänge steigt die Grenzspannung.`,
    welle: "Bei gleicher Leistung bleibt die Energie der Elektronen gleich.",
    welleFalsch: [
      { text: "Bei kürzerer Wellenlänge entstehen mehr Elektronen, sonst nichts.", grund: "Überlege, was bei einer Welle die Energie bestimmt, wenn die Leistung gleich bleibt." },
      { text: "Die Grenzspannung sinkt, weil die Welle schneller schwingt.", grund: "Aus der Schwingungszahl folgt im Wellenmodell keine kleinere Energie." },
    ],
    photon: "Jedes Photon trägt dann mehr Energie.",
    photonFalsch: [
      { text: "Dann kommen je Sekunde mehr Photonen an.", grund: "Bei gleicher Leistung und energiereicheren Photonen sind es eher weniger. Was legt die Elektronenenergie fest?" },
      { text: "Kürzere Wellen dringen tiefer in das Metall ein.", grund: "Wie tief das Licht eindringt, erklärt die Grenzspannung nicht. Schau auf die Energie je Photon." },
    ],
  },
  {
    platten: ["Cäsiumschicht"], nm: [405, 436],
    text: (p, nm) => `Bei einer ${p} liefert schwaches Licht mit $λ = ${nm}\\,\\mathsf{nm}$ schnellere Elektronen als sehr helles Licht mit $λ = 546\\,\\mathsf{nm}$.`,
    welle: "Das helle Licht müsste schnellere Elektronen liefern.",
    welleFalsch: [
      { text: "Beide Lampen müssten gleich schnelle Elektronen liefern.", grund: "Die helle Lampe bringt viel mehr Energie je Sekunde. Was folgt daraus für eine Welle?" },
      { text: "Das helle Licht müsste mehr, aber langsamere Elektronen liefern.", grund: "Eine stärkere Welle führt jedem Elektron mehr Energie zu. Werden sie dann langsamer?" },
    ],
    photon: "Jedes Photon hat bei höherer Frequenz mehr Energie.",
    photonFalsch: [
      { text: "Helles Licht verteilt seine Energie auf zu viele Elektronen.", grund: "Jedes Elektron bekommt die Energie genau eines Photons, egal wie viele ankommen." },
      { text: "Grünes Licht wird vom Metall schlechter aufgenommen.", grund: "Es treten Elektronen aus, also wird es aufgenommen. Vergleiche die Energie je Photon." },
    ],
  },
  {
    platten: ["Cäsiumschicht"], nm: [546, 578],
    text: (p, nm) => `Mit Licht ($λ = ${nm}\\,\\mathsf{nm}$) treten aus einer ${p} Elektronen aus. Aus einer Kaliumschicht tritt bei demselben Licht keines aus, auch wenn es sehr hell ist.`,
    welle: "Mit genug Helligkeit geben beide Metalle Elektronen ab.",
    welleFalsch: [
      { text: "Nur das Metall entscheidet, die Helligkeit spielt nie eine Rolle.", grund: "Eine hellere Welle führt mehr Energie zu. Warum sollte das gleichgültig sein?" },
      { text: "Aus beiden Schichten treten bei diesem Licht nie Elektronen aus.", grund: "Eine Welle führt laufend Energie zu. Was geschieht mit der Zeit?" },
    ],
    photon: "Ein Photon liefert für Kalium weniger als die Austrittsarbeit.",
    photonFalsch: [
      { text: "An der Kaliumschicht kommen weniger Photonen an.", grund: "Das Licht ist dasselbe, also kommen gleich viele Photonen an." },
      { text: "Die Photonen haben vor Kalium eine kleinere Energie als vor Cäsium.", grund: "Die Energie eines Photons hängt nur von der Frequenz ab, nicht vom Metall." },
    ],
  },
  {
    platten: ["Cäsiumschicht", "Kaliumschicht", "Calciumschicht"], nm: [365, 334],
    text: (p, nm) => `Bei einer ${p} wird die Grenzspannung bei mehreren Wellenlängen bis hinab zu $${nm}\\,\\mathsf{nm}$ gemessen. Über der Frequenz aufgetragen liegen die Werte auf einer Geraden.`,
    welle: "Die Grenzspannung richtet sich nach der Helligkeit, nicht nach der Frequenz.",
    welleFalsch: [
      { text: "Die Grenzspannung ist proportional zur Frequenz.", grund: "Im Wellenmodell steckt die Energie in der Stärke der Welle. Warum sollte die Frequenz sie festlegen?" },
      { text: "Die Grenzspannung sinkt geradlinig mit der Frequenz.", grund: "Eine solche Gerade folgt nicht aus der Stärke einer Welle. Wovon hängt ihre Energie ab?" },
    ],
    photon: "Die Photonenenergie wächst mit $f$, die Austrittsarbeit bleibt.",
    photonFalsch: [
      { text: "Mit der Frequenz wächst die Zahl der Photonen gleichmäßig.", grund: "Die Grenzspannung misst die Energie eines Elektrons, nicht die Zahl der Elektronen." },
      { text: "Mit der Frequenz sinkt die Austrittsarbeit gleichmäßig.", grund: "Die Austrittsarbeit gehört zum Metall. Ändert das Licht sie?" },
    ],
  },
  {
    platten: ["Cäsiumschicht", "Kaliumschicht", "Calciumschicht"], nm: [200, 254],
    text: (p, nm) => `Für eine ${p} und eine Zinkplatte wird die Grenzspannung bis hinab zu $${nm}\\,\\mathsf{nm}$ gemessen. Über der Frequenz entstehen zwei parallele Geraden.`,
    welle: "Die Steigung müsste vom Metall abhängen oder ganz fehlen.",
    welleFalsch: [
      { text: "Beide Metalle müssten genau dieselbe Gerade liefern.", grund: "Verschiedene Metalle halten ihre Elektronen verschieden fest. Muss eine Welle dann zur selben Geraden führen?" },
      { text: "Die Geraden müssten immer durch den Ursprung gehen.", grund: "Im Wellenmodell legt die Frequenz die Elektronenenergie gar nicht fest." },
    ],
    photon: "Die Steigung legt $h$ fest, das Metall verschiebt nur die Gerade.",
    photonFalsch: [
      { text: "Beide Metalle erhalten verschieden viele Photonen.", grund: "Die Zahl der Photonen ändert die Grenzspannung nicht." },
      { text: "Das Metall legt fest, wie viel Energie ein Photon hat.", grund: "Die Energie eines Photons ist $h\\cdot f$. Kommt darin das Metall vor?" },
    ],
  },
];
/** alle Fälle: Beobachtung mit Platte und Wellenlänge */
const BEOB_FAELLE = BEOB.flatMap((b) => b.platten.flatMap((p) => b.nm.map((nm) => ({ b, p, nm }))));

const deuten3: Gen = (rng) => {
  const { b, p, nm } = pick(rng, BEOB_FAELLE);
  return aufgabe(intro(b.text(p, nm)), [
    step("Was würde das Wellenmodell des Lichts hier erwarten lassen?", [wahl(rng, b.welle, b.welleFalsch)],
      "Stelle dir das Licht als Welle vor: Wovon hängt ab, wie viel Energie beim Metall ankommt?",
      `Erwartet würde: ${b.welle} Das wird nicht beobachtet.`),
    step("Wie erklärt das Photonenmodell die Beobachtung?", [wahl(rng, b.photon, b.photonFalsch)],
      "Ein Photon gibt seine Energie an genau ein Elektron. Wovon hängt diese Energie ab?", b.photon),
  ], "quant-deuten");
};

// ---------------------------------------------------------------------------
// Röntgenbremsspektrum

type Roehrenteil = "Heizspannung" | "Glühkathode" | "Anode" | "Beschleunigungsspannung";
const ROEHRE: Roehrenteil[] = ["Heizspannung", "Glühkathode", "Anode", "Beschleunigungsspannung"];
function roehrenSkizze(nummern: number[]): Content {
  const items: SketchItem[] = [
    { k: "rect", at: [1.8, 2.8], w: 5.6, h: 2.6 },
    { k: "rect", at: [0.1, 3.6], w: 0.9, h: 1.0, fill: "muted" },
    { k: "line", from: [1.0, 4.4], to: [2.4, 4.4] },
    { k: "line", from: [2.4, 4.4], to: [2.8, 4.1] },
    { k: "line", from: [2.8, 4.1], to: [2.4, 3.8] },
    { k: "line", from: [2.4, 3.8], to: [1.0, 3.8] },
    { k: "line", from: [5.9, 5.1], to: [6.5, 3.1], thick: true },
    { k: "line", from: [3.1, 4.1], to: [5.9, 4.1], color: "g2", arrow: true, dashed: true },
    { k: "line", from: [6.1, 3.8], to: [6.1, 1.9], color: "g3", arrow: true },
    { k: "line", from: [2.4, 3.8], to: [2.4, 1.0] },
    { k: "line", from: [2.4, 1.0], to: [3.6, 1.0] },
    { k: "rect", at: [3.6, 0.5], w: 1.4, h: 1.0, fill: "muted" },
    { k: "line", from: [5.0, 1.0], to: [8.2, 1.0] },
    { k: "line", from: [8.2, 1.0], to: [8.2, 4.1] },
    { k: "line", from: [8.2, 4.1], to: [6.2, 4.1] },
    { k: "text", at: [0.55, 5.1], text: String(nummern[0]), bold: true },
    { k: "text", at: [2.7, 4.8], text: String(nummern[1]), bold: true },
    { k: "text", at: [6.8, 4.9], text: String(nummern[2]), bold: true },
    { k: "text", at: [4.3, 1.9], text: String(nummern[3]), bold: true },
  ];
  return { t: "sketch", width: 8.8, height: 6, items, alt: "Röntgenröhre mit Glaskolben, zwei Elektroden und zwei Spannungsquellen. Vier Teile sind nummeriert." };
}

const ROEHRE_GRUND: Record<Roehrenteil, string> = {
  "Heizspannung": "Diese Quelle versorgt nur eine Elektrode. Wozu wird dort geheizt?",
  "Glühkathode": "Diese Elektrode hat einen eigenen Heizkreis. Was tritt dort aus?",
  "Anode": "Zu dieser Elektrode führt der Elektronenstrahl. Was passiert dort?",
  "Beschleunigungsspannung": "Diese Quelle liegt zwischen den beiden Elektroden. Wozu dient sie?",
};
const br1: Gen = (rng) => {
  const nummern = shuffled(rng, [1, 2, 3, 4]);
  const kette = [
    "Die Heizung erhitzt die Kathode, Elektronen treten aus.",
    "Die Spannung beschleunigt die Elektronen zur Anode.",
    "Ein Elektron wird in der Anode abgebremst.",
    "Die Bewegungsenergie geht ganz oder teilweise an ein Photon.",
  ];
  return aufgabe(intro("In einer luftleeren Glasröhre entsteht Röntgenstrahlung."), [
    step("Ordne den nummerierten Teilen ihre Namen zu.", [roehrenSkizze(nummern), ...[1, 2, 3, 4].map((n) => satz(`Teil ${n}: `, teilFeld(n, ROEHRE, nummern.indexOf(n), ROEHRE_GRUND[ROEHRE[nummern.indexOf(n)]!])))],
      "Zwei der vier Teile sind Spannungsquellen. Welche versorgt nur eine Elektrode, welche liegt zwischen beiden Elektroden?",
      "Die Heizspannung bringt die Glühkathode zum Glühen. Die Beschleunigungsspannung liegt zwischen Kathode und Anode."),
    step("Wie entsteht ein Photon der Bremsstrahlung? Bringe die Schritte in die richtige Reihenfolge.", [ordnen(rng, kette, "vom Anfang bis zum Photon")],
      "Folge einem einzelnen Elektron auf seinem Weg durch die Röhre.", kette.join("\n")),
  ], "quant-roentgen");
};

const UROE = [18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38];
/** Kurven eines Bremsspektrums (Kramers), λ in pm; peak = Höhe des Maximums in willkürlichen Einheiten */
function spektrum(spannungen: number[], labels: boolean | string[]): Content {
  const max = Math.max(...spannungen);
  const farben = ["g1", "g2", "g3"] as const;
  return {
    t: "coord", xMin: 0, xMax: 160, xStep: 5, xLabelEvery: 20, yMin: 0, yMax: 11, yStep: 1, yLabelEvery: 2, yNumbers: false, xLabel: "$λ$ in pm", yLabel: "Intensität",
    graphs: spannungen.map((u, i) => {
      const lm = HC_KVPM / u;
      const peak = 10 * (u / max) ** 2;
      return { fn: `${(peak * 4 * lm * lm).toFixed(3)}*(x/${lm.toFixed(4)}-1)/x^2`, domain: [rund(lm, 6), 155] as [number, number], color: farben[i]!, ...(labels ? { label: Array.isArray(labels) ? labels[i]! : `${u} kV` } : {}) };
    }),
  };
}

const br2: Gen = (rng) => {
  const U1 = pick(rng, UROE);
  const U2 = pick(rng, [15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35]);
  const l1 = rund(HC_KVPM / U1, 3), l2 = rund(HC_KVPM / U2, 3);
  return aufgabe(intro(`Eine Röntgenröhre wird mit ${zg(U1, "kV", "U")} betrieben.`), [
    step("Berechne die kurzwellige Grenze $\\lambda_{\\mathrm{min}}$ ihres Bremsspektrums.", [groesse(l1, "pm", "$\\lambda_{\\mathrm{min}} =$", ["pm", "nm", "µm", "m"], 0.02)],
      "Die größte Photonenenergie entsteht, wenn ein Elektron seine ganze Bewegungsenergie an ein einziges Photon gibt. Wie groß ist diese Energie?",
      `Aus $e\\cdot U = \\frac{h\\cdot c}{\\lambda_{\\mathrm{min}}}$ folgt\n$\\lambda_{\\mathrm{min}} = \\frac{h\\cdot c}{e\\cdot U} \\approx ${komma(l1)}\\,\\mathsf{pm}$`),
    step("Das Diagramm zeigt das Spektrum einer zweiten Röhre. Lies $\\lambda_{\\mathrm{min}}$ ab und bestimme ihre Spannung.", [
      spektrum([U2], false),
      satz("$\\lambda_{\\mathrm{min}} =$ ", zahlGap(l2, { unit: "pm", decimal: true, tolerance: 2 })),
      groesse(U2, "kV", "$U =$", ["kV", "V", "MV"], rund(Math.max(0.07, 2 / (l2 - 2) + 0.005), 3)),
    ], "Die Grenze liegt dort, wo die Kurve bei kurzen Wellenlängen beginnt. Stelle dann die Beziehung aus dem ersten Schritt nach $U$ um.",
      `$\\lambda_{\\mathrm{min}} \\approx ${komma(l2)}\\,\\mathsf{pm}$, also $U = \\frac{h\\cdot c}{e\\cdot\\lambda_{\\mathrm{min}}} \\approx ${U2}\\,\\mathsf{kV}$.`),
  ], "quant-roentgen");
};

/** Höhe der Kurve zur Spannung u bei der Wellenlänge x (Einheiten des Diagramms, größte Spannung max) */
const hoehe = (u: number, max: number, x: number) => { const lm = HC_KVPM / u; return (10 * (u / max) ** 2 * 4 * lm * lm * (x / lm - 1)) / x ** 2; };
/** Spannungstripel, deren Grenzen mindestens 7 pm auseinanderliegen und deren Kurven dort, wo die Namen stehen (130 bis 150 pm), getrennt verlaufen */
const TRIPEL_U = [15, 16, 17, 18, 20, 22, 24, 25, 26, 28, 30, 32, 35, 36, 38, 40].flatMap((a, i, us) => us.slice(i + 1).flatMap((b, j) => us.slice(i + j + 2)
  .filter((c) => HC_KVPM / a - HC_KVPM / b >= 7 && HC_KVPM / b - HC_KVPM / c >= 7
    && [130, 150].every((x) => hoehe(b, c, x) - hoehe(a, c, x) >= 1.6 && hoehe(c, c, x) - hoehe(b, c, x) >= 1.6))
  .map((c) => [a, b, c])));

const br3: Gen = (rng) => {
  const spannungen = pick(rng, TRIPEL_U);
  const lm = spannungen.map((u) => rund(HC_KVPM / u, 3));
  const x = Math.floor(rng() * 3);
  const namen = spannungen.map((u, i) => (i === x ? "X" : `${u} kV`));
  const bei = (i: number) => (i === x ? "Bei Kurve X" : `Bei ${spannungen[i]} kV`);
  const h = rund(H_PLANCK, 3);
  // Toleranzen der Folgeschritte aus der Ablesetoleranz von 1,5 pm (ungünstigste bekannte Kurve: die mit der kleinsten Grenze)
  const kleinste = Math.min(...lm.filter((_, i) => i !== x));
  const U4 = pick(rng, [19, 21, 23, 27, 29, 31, 33, 34, 37, 39, 42, 45].filter((u) => spannungen.every((s) => Math.abs(s - u) >= 2)));
  const l4 = rund(HC_KVPM / U4, 3);
  const tol4 = rund((l4 * 1.5) / kleinste + 0.3, 2);
  const bekannt = x === 0 ? 1 : 0;
  const verkehrt = rund((lm[bekannt]! * U4) / spannungen[bekannt]!, 3);
  const tolX = rund(Math.max(0.1, (1 + 1.5 / kleinste) / (1 - 1.5 / lm[x]!) - 1 + 0.005), 3);
  return aufgabe([...intro("Die Bremsspektren einer Röntgenröhre wurden bei drei Spannungen aufgenommen. Bei Kurve X fehlt die Angabe der Spannung."), spektrum(spannungen, namen)], [
    step("Lies zu jeder Kurve die kurzwellige Grenze $\\lambda_{\\mathrm{min}}$ ab.", spannungen.map((_, i) => satz(`${bei(i)} ist $\\lambda_{\\mathrm{min}} =$ `, zahlGap(lm[i]!, { unit: "pm", decimal: true, tolerance: 1.5 }))),
      "Die Grenze ist die Stelle, an der die Kurve die waagerechte Achse verlässt.",
      spannungen.map((_, i) => `${bei(i)}: ${de(lm[i]!, 1)} pm.`).join(" ")),
    step(`Die Röhre wird nun mit ${zg(U4, "kV", "U")} betrieben. Welche kurzwellige Grenze erwartest du? Nutze eine Kurve mit bekannter Spannung.`, [
      satz("$\\lambda_{\\mathrm{min}} =$ ", zahlGap(l4, { unit: "pm", decimal: true, tolerance: tol4, ...(Math.abs(verkehrt - l4) > 2 * tol4 ? { fehler: [{ wert: verkehrt, frage: "Wird die Grenze bei höherer Spannung länger oder kürzer?" }] } : {}) })),
    ], "Vergleiche zwei Kurven im Diagramm: Wie ändert sich die Grenze, wenn die Spannung wächst?",
      `Das Produkt $U\\cdot\\lambda_{\\mathrm{min}}$ ist für alle Kurven gleich. Daraus folgt $\\lambda_{\\mathrm{min}} \\approx ${komma(l4)}\\,\\mathsf{pm}$.`),
    step("Bestimme aus den Kurven mit bekannter Spannung das plancksche Wirkungsquantum.", [groesse(h, "J·s", "$h =$", EINHEIT_H, 0.08)],
      "Für die Grenze gilt $e\\cdot U = \\frac{h\\cdot c}{\\lambda_{\\mathrm{min}}}$. Stelle nach $h$ um und rechne $\\mathsf{kV}$ in $\\mathsf{V}$ und $\\mathsf{pm}$ in $\\mathsf{m}$ um.",
      `$h = \\frac{e\\cdot U\\cdot\\lambda_{\\mathrm{min}}}{c} \\approx 6{,}6\\cdot 10^{-34}\\,\\mathsf{J\\,s}$`),
    step("Bei welcher Spannung wurde Kurve X aufgenommen?", [groesse(spannungen[x]!, "kV", "$U_{\\mathrm{X}} =$", ["kV", "V", "MV"], tolX)],
      "Vergleiche mit einer bekannten Kurve: Was haben Spannung und kurzwellige Grenze gemeinsam?",
      `Das Produkt $U\\cdot\\lambda_{\\mathrm{min}}$ ist für alle Kurven gleich. Mit $\\lambda_{\\mathrm{min}} \\approx ${komma(lm[x]!)}\\,\\mathsf{pm}$ folgt $U_{\\mathrm{X}} \\approx ${spannungen[x]}\\,\\mathsf{kV}$.`),
  ], "quant-roentgen");
};

export const quantCBlocks: BlockDef[] = [
  block("quobj-led-h", led1, led2, led3, WTR),
  block("quobj-f-e", fe1, fe2, fe3, WTR),
  block("quobj-fotoeffekt", foto1, foto2, foto3, WTR),
  block("quobj-fotoeffekt-deuten", deuten1, deuten2, deuten3),
  block("quobj-bremsspektrum", br1, br2, br3, WTR),
];
