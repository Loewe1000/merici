// Qualifikationsphase · Kapitel 10 (Normalverteilung, Konfidenzintervalle, eA) · Knobeln und Spielen (fakultativ).
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Offene Antworten (mehrere richtige Lösungen) prüft die App über Bedingungen
// (accept an Zahlenlücken). Begründungen sind Auswahlfragen mit eigener Rückmeldung je falscher Option.
// Rechnungen mit dem Taschenrechner (Einstufung in src/content/tools-table.ts).

import type { BlockDef, Content, Inline, Rng, SelectGap } from "../types";
import type { Draft } from "./util-k12-k2c";
import { W, blk, text, tn, fmt, pick, retry, shuffle, N, selGap } from "./util-k12-k6";
import { S, wl, mr, poolChoice } from "./util-knobel-k12b";
import { roundDec, safeRound } from "./util-k12-k9";
import { confWilson } from "./util-k12-k10";

const tab = (head: Inline[][], rows: Inline[][][]): Content => ({ t: "table", head, rows });
const dec = (v: number, d = 1): string => String(roundDec(v, d)).replace(".", ",");
const rg = (v: number, round: number, mistakes: ReturnType<typeof mr>[] = [], extra = {}) => N(v, mistakes, { width: round + 2, signed: false, decimal: true, round, ...extra });

// ===========================================================================
// knobel-sigma-rueckwaerts: Sigma-Regeln vorwärts und rückwärts

const BETA: Record<number, number> = { 1: 68.3, 2: 95.4, 3: 99.7 };
const CTX_S = [
  { what: "Eine Maschine füllt Beutel mit Mehl. Die Füllmenge in g", unit: "g", mus: [500, 1000, 250], sigmas: [2, 4, 5, 10] },
  { what: "Eine Abfüllanlage füllt Wasserflaschen. Die Füllmenge in ml", unit: "ml", mus: [500, 1000, 750], sigmas: [3, 5, 6, 10] },
  { what: "Eine Schraubenmaschine fertigt Bolzen. Die Länge in mm", unit: "mm", mus: [40, 60, 80], sigmas: [0.5, 1, 2] },
] as const;

function sigmaGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const c = pick(rng, CTX_S);
    const mu = pick(rng, c.mus);
    const sigma = pick(rng, c.sigmas);
    const rng2 = (x: number) => roundDec(x, 2);
    const k = level === 1 ? pick(rng, [1, 2, 3]) : level === 2 ? pick(rng, [2, 3]) : pick(rng, [1, 2]);
    const beta = BETA[k];
    const u = c.unit;
    const intro = (m: number, s: number | null) => text(`${c.what} ist normalverteilt${s !== null ? ` mit μ = ${fmt(m)} ${u} und σ = ${fmt(s)} ${u}` : ""}.`);
    const steps = [];
    if (level === 1) {
      const lo = rng2(mu - k * sigma), hi = rng2(mu + k * sigma);
      steps.push(S(`In welchem Bereich um μ liegen etwa ${dec(beta)} % der Werte? Gib die Grenzen an.`, [intro(mu, sigma), text("von ", N(lo, [mr(mu - sigma, k === 1 ? "" : `Das wäre μ − σ. Für ${dec(beta)} % ist der Bereich breiter.`, 0)].filter((m) => m.message), { width: 5 }), ` ${u} bis `, N(hi, [mr(mu + sigma, k === 1 ? "" : `Das wäre μ + σ. Für ${dec(beta)} % ist der Bereich breiter.`, 0)].filter((m) => m.message), { width: 5 }), ` ${u}`)],
        `Die Sigma-Regeln ordnen jeder Breite eine Wahrscheinlichkeit zu. Wie viele σ zu jeder Seite von μ gehören zu ${dec(beta)} %?`,
        `Für ${dec(beta)} % reicht der Bereich ${k} σ nach unten und ${k} σ nach oben von μ aus. Wie groß ist das in ${u}?`, [
          W("Sigma-Regel", `Etwa ${dec(beta)} % der Werte liegen im Bereich μ ± ${k}σ.`, `\\left[\\mu-${k}\\sigma;\\ \\mu+${k}\\sigma\\right]`),
          W("Grenzen", "Setze μ und σ ein.", `\\left[${tn(mu)}-${k}\\cdot ${tn(sigma)};\\ ${tn(mu)}+${k}\\cdot ${tn(sigma)}\\right]=\\left[${tn(lo)};\\ ${tn(hi)}\\right]`),
        ]));
      const tail = (100 - beta) / 2;
      steps.push(S(`Wie viel Prozent der Werte liegen unter ${fmt(lo)} ${u}?`, [intro(mu, sigma), text("Anteil ", N(tail, [mr(100 - beta, "Das ist der Anteil außerhalb des Bereichs, auf beiden Seiten zusammen. Unter der unteren Grenze liegt nur eine Seite.", 1)], { width: 5, signed: false, decimal: true, tolerance: 0.1 }), " %")],
        "Die Werte außerhalb des Bereichs verteilen sich auf zwei Seiten. Wie groß ist ihr Anteil insgesamt?", "Die Normalverteilung ist symmetrisch. Welcher Teil des Restes liegt links, welcher rechts?", [
          W("Rest", `Außerhalb des Bereichs liegen ${dec(100 - beta, 1)} %.`, `100\\,\\%-${tn(beta)}\\,\\%=${tn(roundDec(100 - beta, 1))}\\,\\%`),
          W("Eine Seite", "Wegen der Symmetrie liegt die Hälfte davon links.", `${tn(roundDec(100 - beta, 1))}\\,\\%:2=${tn(tail)}\\,\\%`),
        ]));
    } else if (level === 2) {
      const lo = mu - k * sigma, hi = mu + k * sigma;
      steps.push(S("Die Grenzen sind gegeben. Wie viele σ liegen die Grenzen von μ entfernt?", [intro(mu, sigma), text(`Gegeben ist der Bereich von ${fmt(lo)} ${u} bis ${fmt(hi)} ${u}.`), text("Abstand in σ ", N(k, [mr(hi - mu, "Das ist der Abstand in " + u + ". Gefragt ist, wie viele σ das sind.", 0)].filter((m) => m.value !== k), { width: 3, signed: false, decimal: true }))],
        "Wie weit liegt die obere Grenze von μ entfernt? Wie oft passt σ in diesen Abstand?", "Teile den Abstand der Grenze von μ durch σ.", [
          W("Abstand", "Die obere Grenze liegt so weit über μ.", `${tn(hi)}-${tn(mu)}=${tn(hi - mu)}`),
          W("In σ", "Teile durch σ.", `${tn(hi - mu)}:${tn(sigma)}=${tn(k)}`),
        ]));
      steps.push(S(`Wie viel Prozent der Werte liegen in diesem Bereich? Nutze die Sigma-Regeln.`, [intro(mu, sigma), text(`Der Bereich ist ${fmt(lo)} ${u} bis ${fmt(hi)} ${u}.`), text("Anteil ", N(beta, [mr(BETA[k === 2 ? 1 : 2], `Das gehört zu ${k === 2 ? 1 : 2} σ. Hier sind es ${k} σ zu jeder Seite.`, 0)], { width: 5, signed: false, decimal: true, ...(k === 2 ? { tolerance: 0.5 } : {}) }), " %")],
        "Welche der drei Sigma-Regeln passt zu dieser Zahl von σ?", "Die drei Regeln gehören zu einem, zwei und drei σ. Welche passt hier?", [
          wl("Sigma-Regel", `Zu ${k} σ gehören etwa ${dec(beta)} %.`),
        ]));
      const sigNew = rng2(sigma * pick(rng, [0.5, 0.75]));
      const t = rng2(3 * sigNew);
      steps.push(S(`Die Maschine wird neu eingestellt. Jetzt sollen mindestens 99,7 % der Werte zwischen ${fmt(mu - t)} ${u} und ${fmt(mu + t)} ${u} liegen. Wie groß darf σ höchstens sein? Gib den größten erlaubten Wert an.`, [text(`μ bleibt ${fmt(mu)} ${u}.`), text("σ = ", N(sigNew, [mr(t, "Das wäre der Abstand der Grenze von μ. Für 99,7 % müssen drei σ in diesen Abstand passen.", 1)], { width: 5, signed: false, decimal: true, unit: u }))],
        "Für 99,7 % brauchst du den Bereich μ ± 3σ. Er darf nicht über die Grenzen hinausragen. Wie weit liegt die obere Grenze von μ entfernt?", "Der Bereich μ ± 3σ muss innerhalb der Grenzen liegen. Wie groß darf σ also höchstens sein, wenn der Abstand von μ zur Grenze " + fmt(t) + " " + u + " beträgt?", [
          W("Bedingung", "Der 3σ-Bereich darf nicht über die Grenzen hinausragen.", `3\\sigma\\le ${tn(t)}`),
          W("Höchstens", "Teile durch 3.", `\\sigma\\le \\frac{${tn(t)}}{3}=${tn(sigNew)}`),
        ]));
    } else {
      const lo = mu - k * sigma, hi = mu + k * sigma;
      steps.push(S(`Das Gerät wird so eingestellt, dass etwa ${dec(beta)} % der Werte zwischen ${fmt(lo)} ${u} und ${fmt(hi)} ${u} liegen. Bestimme μ und σ.`, [text(`${c.what} ist normalverteilt.`), text("μ = ", N(mu, [], { width: 5 })), text("σ = ", N(sigma, [mr(hi - mu, `Das ist die halbe Breite des Bereichs. Sie entspricht ${k} σ, nicht einem σ.`, 1)].filter((m) => m.value !== sigma), { width: 5, signed: false, decimal: true }))],
        "Die Normalverteilung ist symmetrisch. Wo liegt μ in Bezug auf die beiden Grenzen? Wie viele σ reichen zu jeder Seite?",
        `Die Mitte der Grenzen ist μ. Von μ bis zu einer Grenze sind es ${k} σ.`, [
          W("μ", "Der Bereich liegt symmetrisch um μ. Also ist μ die Mitte der beiden Grenzen.", `\\mu=\\frac{${tn(lo)}+${tn(hi)}}{2}=${tn(mu)}`),
          W("σ", `Für ${dec(beta)} % reichen ${k} σ zu jeder Seite. Der Abstand von μ zur Grenze ist ${fmt(hi - mu)} ${u}.`, `\\sigma=\\frac{${tn(hi - mu)}}{${k}}=${tn(sigma)}`),
        ]));
      const lo3 = mu - 3 * sigma, hi3 = mu + 3 * sigma;
      steps.push(S("Zwischen welchen Grenzen liegen bei derselben Einstellung etwa 99,7 % der Werte?", [text(`μ = ${fmt(mu)} ${u} und σ = ${fmt(sigma)} ${u}.`), text("von ", N(lo3, [mr(lo, `Das ist die Untergrenze für ${dec(beta)} %. Für 99,7 % ist der Bereich breiter.`, 0)], { width: 5 }), ` ${u} bis `, N(hi3, [mr(hi, `Das ist die Obergrenze für ${dec(beta)} %. Für 99,7 % ist der Bereich breiter.`, 0)], { width: 5 }), ` ${u}`)],
        "Zu 99,7 % gehört μ ± 3σ.", "Rechne μ − 3σ und μ + 3σ aus.", [
          W("Grenzen", "Für 99,7 % reichen drei σ zu jeder Seite von μ.", `\\left[${tn(mu)}-3\\cdot ${tn(sigma)};\\ ${tn(mu)}+3\\cdot ${tn(sigma)}\\right]=\\left[${tn(lo3)};\\ ${tn(hi3)}\\right]`),
        ]));
    }
    return { steps };
  };
}

// ===========================================================================
// knobel-stichprobe-reicht: wie groß muss die Stichprobe sein?

const Z95 = 1.96;
const ceilN = (z: number, p: number, m: number): number => Math.ceil((z * z * p * (1 - p)) / (m * m) - 1e-9);
const exactN = (z: number, p: number, m: number): number => (z * z * p * (1 - p)) / (m * m);

function stichGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const context = pick(rng, [
      "Für eine Umfrage soll der Anteil der Wählerinnen und Wähler einer Partei geschätzt werden.",
      "Ein Hersteller will den Anteil der Kunden schätzen, die mit seinem Produkt zufrieden sind.",
      "Eine Schule will den Anteil der Schülerinnen und Schüler schätzen, die mit dem Fahrrad zur Schule kommen.",
      "Ein Radiosender will den Anteil der Hörerinnen und Hörer schätzen, die eine bestimmte Sendung einschalten.",
      "Ein Verkehrsbetrieb will den Anteil der Fahrgäste schätzen, die ihr Ticket mit einer App kaufen.",
    ]);
    const intro = text(`${context} Das 95-%-Konfidenzintervall wird mit der Näherungsformel h ± r mit r = 1,96 · √(h(1 − h) : n) bestimmt. Der Radius r ist die halbe Länge des Intervalls.`);
    const steps = [];
    const nStep = (m: number, p0: number | null, withText: string) => {
      const nn = ceilN(Z95, p0 ?? 0.5, m);
      const mTxt = fmt(roundDec(m * 100, 1));
      const one = mTxt === "1";
      const hRule = p0 === null ? "Mit h = 0,5 ist h(1 − h) = 0,25." : `Mit dem vermuteten Anteil ${fmt(p0)} ist h(1 − h) = ${fmt(roundDec(p0 * (1 - p0), 4))}.`;
      return { keyInstruction: withText, ...S(one ? withText.replace("1 Prozentpunkten", "1 Prozentpunkt").replace("1 Prozentpunkte ", "1 Prozentpunkt ") : withText, [intro, text("n = ", N(nn, [mr(nn - 1, "Hier musst du aufrunden. Mit dieser Zahl wäre der Radius noch knapp zu groß.", 1), mr(Math.ceil(exactN(Z95, p0 ?? 0.5, m) * 4), "Du hast die Vorgabe als ganze Länge des Intervalls gelesen. Sie gilt aber für den Radius, also für jede Seite von h.", 1), ...(p0 === null ? [] : [mr(ceilN(Z95, 0.5, m), "Das ist die Zahl für den ungünstigsten Fall h = 0,5. Hier ist ein Anteil bekannt.", 1)])].filter((x) => x.value !== nn), { width: 5, signed: false }))],
        "Der Radius soll höchstens die vorgegebene Zahl sein. Wie lautet die Ungleichung, und was passiert mit n, wenn du nach n auflöst?",
        "Löse die Ungleichung für r nach n auf. Quadriere vorher beide Seiten. Runde das Ergebnis auf, nicht ab.", [
          W("Ungleichung", `Der Radius soll höchstens ${mTxt} ${one ? "Prozentpunkt" : "Prozentpunkte"} betragen. ${hRule}`, `1{,}96\\cdot\\sqrt{\\frac{${tn(p0 ?? 0.5)}\\cdot ${tn(roundDec(1 - (p0 ?? 0.5), 2))}}{n}}\\le ${tn(m)}`),
          W("Auflösen", "Quadriere und stelle nach n um.", `n\\ge \\frac{1{,}96^{2}\\cdot ${tn(p0 ?? 0.5)}\\cdot ${tn(roundDec(1 - (p0 ?? 0.5), 2))}}{${tn(m)}^{2}}\\approx ${tn(roundDec(exactN(Z95, p0 ?? 0.5, m), 2))}`),
          wl("Aufrunden", `Weil n eine ganze Zahl ist und die Bedingung „höchstens“ lautet, wird auf ${nn} aufgerundet.`),
        ]) };
    };
    if (level === 1) {
      const { n, h } = retry(() => {
        const n = pick(rng, [100, 200, 400, 500, 900, 1600]);
        const h = pick(rng, [0.3, 0.4, 0.5, 0.6, 0.2]);
        const r = Z95 * Math.sqrt((h * (1 - h)) / n) * 100;
        return safeRound(r, 1) ? { n, h } : null;
      });
      const r = Z95 * Math.sqrt((h * (1 - h)) / n) * 100;
      steps.push(S(`In einer Stichprobe von ${fmt(n)} Personen beträgt der Anteil h = ${dec(h * 100, 0)} %. Wie groß ist der Radius r des Konfidenzintervalls? Gib ihn in Prozentpunkten an und runde auf eine Dezimale.`, [intro, text("r = ", rg(r, 1, [mr(Math.sqrt((h * (1 - h)) / n) * 100, "Das ist die Standardabweichung √(h(1 − h) : n) ohne den Faktor 1,96.", 1)]), " Prozentpunkte")],
        "Der Radius ist der Abstand von h zum Rand des Intervalls. Wie lautet der Ausdruck mit 1,96?", "Berechne zuerst h · (1 − h), teile durch n, ziehe die Wurzel und multipliziere mit 1,96. Rechne das Ergebnis in Prozentpunkte um.", [
          W("Radius", "Der Faktor 1,96 gehört zu 95 %.", `r=1{,}96\\cdot\\sqrt{\\frac{${tn(h)}\\cdot (1-${tn(h)})}{${n}}}\\approx ${tn(roundDec(r / 100, 4))}`),
          wl("Prozentpunkte", `${dec(r, 1)} Prozentpunkte.`),
        ]));
      const n4 = 4 * n;
      steps.push(S(`Die Stichprobe wird auf ${fmt(n4)} Personen vervierfacht, der Anteil bleibt gleich. Wie ändert sich der Radius?`, [poolChoice(rng, ["Er halbiert sich."], [
        { text: "Er wird auf ein Viertel verkleinert.", message: "Der Radius hängt von der Wurzel aus n ab. Vervierfachen von n halbiert die Wurzel nur." },
        { text: "Er bleibt gleich.", message: "Der Radius hängt von n ab. Mit größerem n wird er kleiner." },
        { text: "Er wird nur um ein Viertel kleiner.", message: "Der Radius wächst mit 1 : √n. Dort steckt eine Wurzel, und die macht aus einem Faktor 4 den Faktor 2." },
        { text: "Er wird auf ein Sechzehntel verkleinert.", message: "Rechne mit der Wurzel: Welchen Faktor ergibt √4?" },
        { text: "Er verdoppelt sich.", message: "Mehr Personen machen das Intervall schmaler, nicht breiter." },
      ])], "Wie geht n in die Formel für den Radius ein? Steht dort n selbst oder etwas anderes?", "Der Radius enthält die Wurzel aus n im Nenner. Wie ändert sich die Wurzel, wenn n vervierfacht wird?", [
        wl("Wurzel", "Der Radius ist proportional zu 1 : √n. Vervierfachst du n, halbierst du die Wurzel im Nenner und damit den Radius."),
      ]));
      const m1 = pick(rng, [0.04, 0.05]);
      steps.push(nStep(m1, null, `Das Intervall soll nun höchstens einen Radius von ${fmt(m1 * 100)} Prozentpunkten haben. Wie groß muss die Stichprobe mindestens sein, wenn man den Anteil nicht kennt und mit h = 0,5 rechnet?`));
    } else {
      const m = pick(rng, level === 2 ? [0.01, 0.015, 0.02, 0.025, 0.03, 0.04, 0.05] : [0.02, 0.025, 0.03, 0.04, 0.05]);
      const mTxt = fmt(roundDec(m * 100, 1));
      const stepN = nStep(m, null, `Das Konfidenzintervall soll einen Radius von höchstens ${mTxt} Prozentpunkten haben. Wie groß muss die Stichprobe mindestens sein, wenn man über den Anteil nichts weiß und deshalb mit h = 0,5 rechnet?`);
      steps.push(stepN);
      if (level === 2) {
        steps.push(S("Warum rechnet man ohne Vorwissen mit h = 0,5?", [poolChoice(rng, ["Dort ist h(1 − h) am größten. Dann reicht die Stichprobe in jedem Fall."], [
          { text: "Weil der wahre Anteil in der Praxis fast immer bei 50 % liegt und die Rechnung dann am genauesten ist.", message: "Der wahre Anteil kann beliebig sein. Man rechnet mit 0,5, weil das der ungünstigste Fall ist." },
          { text: "Weil bei h = 0,5 die Wurzel im Ausdruck für den Radius verschwindet und alles einfacher wird.", message: "Die Wurzel verschwindet nicht. Bei h = 0,5 ist h(1 − h) am größten." },
          { text: "Weil der wahre Anteil in der Praxis fast immer bei 50 % liegt.", message: "Der wahre Anteil kann beliebig sein. Man rechnet mit 0,5, weil das der ungünstigste Fall ist." },
          { text: "Weil sich dann die Rechnung am leichtesten im Kopf lösen lässt.", message: "Einfachheit ist nicht der Grund. Der Wert 0,5 macht den Radius des Intervalls am größten." },
          { text: "Weil dort die Streuung der Stichprobe am kleinsten ist.", message: "Bei h = 0,5 ist die Streuung am größten, nicht am kleinsten. Eben deshalb ist es der sichere Fall." },
          { text: "Weil bei h = 0,5 das Intervall die gesamte Zahlengerade abdeckt.", message: "Das Intervall bleibt klein. Es geht darum, dass der Radius nie größer als in diesem Fall wird." },
          { text: "Weil Umfragen sonst keinen Radius hätten.", message: "Auch für andere Anteile gibt es einen Radius. Er ist nur kleiner als bei 0,5." },
        ])], "Wie verändert sich h · (1 − h), wenn h von 0 über 0,5 bis 1 wächst?", "Vergleiche h · (1 − h) für drei verschiedene Werte von h.", [
          wl("Größtes Produkt", "Das Produkt h · (1 − h) ist bei h = 0,5 am größten. Dann ist die Streuung und damit das nötige n am größten."),
        ]));
      } else {
        const p0 = pick(rng, [0.1, 0.2, 0.3]);
        steps.push(nStep(m, p0, `Aus einer früheren Umfrage weiß man, dass der Anteil bei etwa ${dec(p0 * 100, 0)} % liegt. Wie groß muss die Stichprobe jetzt mindestens sein, damit der Radius höchstens ${mTxt} Prozentpunkte beträgt?`));
        steps.push(S("Warum reicht mit Vorwissen eine kleinere Stichprobe?", [poolChoice(rng, ["Weil h(1 − h) bei Anteilen nahe 0 oder 1 kleiner als 0,25 ist.", "Weil h(1 − h) bei Anteilen nahe 0 oder 1 deutlich unter 0,25 liegt.", "Weil bei Anteilen nahe 0 oder 1 das Produkt h(1 − h) klein ist."], [
          { text: "Weil der Anteil unter 50 % liegt, braucht man weniger Personen.", message: "Entscheidend ist nicht, ob der Anteil unter 50 % liegt, sondern wie weit er von 0,5 entfernt ist. 0,7 und 0,3 verlangen gleich große Stichproben." },
          { text: "Weil das Konfidenzniveau mit Vorwissen von 95 % auf 90 % gesenkt werden darf.", message: "Das Konfidenzniveau bleibt 95 %. Es ändert sich nur das Produkt h(1 − h) in der Formel." },
          { text: "Weil der vermutete Anteil das Intervall automatisch zu einer Seite verschiebt.", message: "Die Lage des Intervalls hängt von h ab, nicht von n. Für n zählt die Länge, also h(1 − h)." },
          { text: "Weil bei einem kleinen Anteil weniger Personen überhaupt antworten.", message: "Die Zahl der Antwortenden wird vorgegeben und nicht kleiner. Es geht um die Rechnung für n." },
        ])], "Berechne h(1 − h) für den vermuteten Anteil und vergleiche mit 0,25.", "Je weiter der Anteil von 0,5 entfernt ist, desto kleiner wird h(1 − h).", [
          wl("Streuung", "Ein Anteil nahe 0 oder 1 streut weniger als ein Anteil nahe 0,5. Das spart Stichprobe."),
        ]));
      }
    }
    return { steps };
  };
}

// ===========================================================================
// knobel-konfidenz-aussage: Was sagt ein Konfidenzintervall?

function konfGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    // Stufe 1: Näherungsformel h ± r. Stufe 2 und 3: exaktes Intervall, die Grenzen sind die Lösungen p von
    // p ± 1,96 · √(p(1 − p) : n) = h (Gleichungslöser des GTR). Die Näherung ist dort ein typischer Fehler mit eigener Meldung.
    const exakt = level >= 2;
    const { n, h, lo, hi, r, alo, ahi } = retry(() => {
      const n = pick(rng, [150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200]);
      const h = pick(rng, [0.25, 0.3, 0.35, 0.4, 0.45, 0.55, 0.6, 0.65, 0.7]);
      const r = Z95 * Math.sqrt((h * (1 - h)) / n);
      const alo = (h - r) * 100, ahi = (h + r) * 100;
      const w = confWilson(h, n, Z95);
      const lo = exakt ? w.lo * 100 : alo, hi = exakt ? w.hi * 100 : ahi;
      return Number.isInteger(Math.round(n * h * 1e6) / 1e6) && safeRound(lo, 1) && safeRound(hi, 1) ? { n, h, lo, hi, r, alo, ahi } : null;
    });
    const naeh = "Das ist die Näherung mit h unter der Wurzel. Exakt steht dort das gesuchte p: Löse die Gleichung mit dem Gleichungslöser.";
    const sit = exakt
      ? text(`In einer Umfrage unter ${fmt(n)} zufällig ausgewählten Personen sagen ${dec(h * 100, 0)} %, dass sie ein bestimmtes Produkt nutzen. Das 95-%-Konfidenzintervall für den Anteil p in der Gesamtbevölkerung enthält alle p, mit denen h verträglich ist. Seine Grenzen sind die Lösungen der Gleichungen p − 1,96 · √(p(1 − p) : n) = h und p + 1,96 · √(p(1 − p) : n) = h.`)
      : text(`In einer Umfrage unter ${fmt(n)} zufällig ausgewählten Personen sagen ${dec(h * 100, 0)} %, dass sie ein bestimmtes Produkt nutzen. Das 95-%-Konfidenzintervall für den Anteil p in der Gesamtbevölkerung wird näherungsweise mit h ± r berechnet, wobei r = 1,96 · √(h(1 − h) : n) der Radius ist.`);
    const steps = [];
    if (exakt) {
      steps.push(S("Bestimme das 95-%-Konfidenzintervall exakt mit dem Gleichungslöser deines Geräts. Gib die Grenzen in Prozent an und runde auf eine Dezimale.", [sit, text("von ", rg(lo, 1, roundDec(alo, 1) !== roundDec(lo, 1) ? [mr(alo, naeh, 0)] : []), " % bis ", rg(hi, 1, roundDec(ahi, 1) !== roundDec(hi, 1) ? [mr(ahi, naeh, 1)] : []), " %")],
        "Welche Gleichung gehört zur oberen Grenze, welche zur unteren? Setze n und h ein.", `Gib p + 1,96 · √(p(1 − p) : ${n}) = ${dec(h, 2)} in den Gleichungslöser ein. Wo musst du für die andere Grenze das Vorzeichen ändern?`, [
          W("Untere Grenze", "Für die untere Grenze p liegt h am oberen Rand des Prognoseintervalls von p.", `p+1{,}96\\cdot\\sqrt{\\frac{p\\,(1-p)}{${n}}}=${tn(h)}\\ \\Rightarrow\\ p\\approx ${tn(roundDec(lo / 100, 3))}`),
          W("Obere Grenze", "Für die obere Grenze p liegt h am unteren Rand des Prognoseintervalls von p.", `p-1{,}96\\cdot\\sqrt{\\frac{p\\,(1-p)}{${n}}}=${tn(h)}\\ \\Rightarrow\\ p\\approx ${tn(roundDec(hi / 100, 3))}`),
          wl("Vergleich mit der Näherung", `Die Näherung h ± 1,96 · √(h(1 − h) : n) ergibt etwa ${dec(alo)} % bis ${dec(ahi)} %. Bei großem n liegen beide nah beieinander.`),
        ]));
    } else {
    steps.push(S("Berechne das 95-%-Konfidenzintervall für den Anteil p in Prozent. Runde auf eine Dezimale.", [sit, text("von ", rg(lo, 1), " % bis ", rg(hi, 1), " %")],
      "Das Intervall hat die Form h ± r. Wie berechnest du den Radius r mit dem Faktor 1,96?", "Berechne r = 1,96 · √(h(1 − h) : n). Ziehe r von h ab und addiere r zu h. Rechne dann in Prozent um.", [
        W("Radius", "Faktor 1,96 für 95 %.", `r=1{,}96\\cdot\\sqrt{\\frac{${tn(h)}\\cdot (1-${tn(h)})}{${n}}}\\approx ${tn(roundDec(r, 4))}`),
        W("Intervall", "Ziehe r von h ab und addiere r.", `\\left[${tn(h)}-${tn(roundDec(r, 4))};\\ ${tn(h)}+${tn(roundDec(r, 4))}\\right]\\approx\\left[${tn(roundDec(lo / 100, 3))};\\ ${tn(roundDec(hi / 100, 3))}\\right]`),
      ]));
    }
    const rights = ["Etwa 95 % aller so berechneten Intervalle überdecken den wahren Anteil p.", "Bei vielen Umfragen überdecken etwa 95 % der Intervalle den festen Wert p."];
    const wrongs: { text: string; message: string }[] = [
      { text: `95 % aller Personen haben einen Wert zwischen ${dec(lo)} % und ${dec(hi)} %.`, message: "Hier geht es nicht um die einzelnen Personen. Jede Person hat Ja oder Nein gesagt. Das Intervall schätzt den Anteil in der Gesamtbevölkerung." },
      { text: `In der nächsten Umfrage liegt der Anteil mit 95 % Wahrscheinlichkeit zwischen ${dec(lo)} % und ${dec(hi)} %.`, message: "Das Intervall sagt nichts direkt über eine neue Umfrage. Gesucht wird der feste Anteil p in der Gesamtbevölkerung." },
      { text: "Mit 95 % Wahrscheinlichkeit stimmt die Umfrage in jedem Punkt.", message: "Das Intervall sagt nichts über Fehler der Umfrage, etwa durch ungeeignete Auswahl. Es beschreibt nur die zufällige Schwankung." },
      { text: `Der wahre Anteil p liegt mit 95 % Wahrscheinlichkeit zwischen ${dec(lo)} % und ${dec(hi)} %.`, message: "p ist eine feste Zahl, zufällig sind die Grenzen des Intervalls. Die 95 % gehören zum Verfahren, nicht zu diesem einen Intervall." },
      { text: `Der wahre Anteil p liegt zu 95 % im Intervall [${dec(lo)}; ${dec(hi)}], zu 5 % darüber oder darunter.`, message: "p liegt entweder im Intervall oder nicht. Die 5 % beschreiben, wie oft das Verfahren p verfehlt." },
    ];
    const readingChoice = () => poolChoice(rng, rights, wrongs);
    if (level === 1) {
      steps.push(S("Wie liest man ein 95-%-Konfidenzintervall richtig?", [readingChoice()],
        "Denke an viele Umfragen mit jeweils eigener Stichprobe. Was verändert sich von Umfrage zu Umfrage, was bleibt gleich?", "Der wahre Anteil p ist eine feste Zahl. Das Intervall wird aus der Stichprobe berechnet und ändert sich von Umfrage zu Umfrage.", [
          wl("Lesart", "Das Intervall hängt von der Stichprobe ab und schwankt von Umfrage zu Umfrage. Der wahre Anteil bleibt fest. Das Verfahren ist so gebaut, dass etwa 95 % der Intervalle den wahren Anteil enthalten."),
        ]));
    } else if (level === 2) {
      const bigN = pick(rng, [100, 200, 400, 500]), beta = pick(rng, [0.9, 0.95, 0.99]);
      steps.push(S(`Ein Verfahren für Konfidenzintervalle hat das Niveau ${fmt(beta * 100)} %. Es wird sehr oft wiederholt, jedes Mal mit einer neuen Stichprobe gleicher Größe. Von ${fmt(bigN)} so berechneten Intervallen überdecken im Mittel wie viele den wahren Anteil p?`, [text("im Mittel ", N(Math.round(bigN * beta), [mr(bigN, "Das wären alle Intervalle. Bei einem Verfahren mit diesem Niveau verfehlen im Mittel einige Intervalle den wahren Anteil.", 0), mr(Math.round(bigN * (1 - beta)), "Das ist die Zahl der Intervalle, die p verfehlen. Gefragt ist, wie viele p überdecken.", 0)], { width: 4, signed: false }), ` von ${fmt(bigN)} Intervallen`)],
        "Welcher Anteil der Intervalle überdeckt p, wenn das Niveau gegeben ist?", "Berechne diesen Anteil von der Zahl der Intervalle.", [
          W("Erwartung", "Der Anteil des Niveaus der Intervalle überdeckt den wahren Anteil.", `${tn(beta)}\\cdot ${bigN}=${tn(Math.round(bigN * beta))}`),
        ]));
      steps.push(S("Wie liest man das berechnete Intervall richtig?", [readingChoice()],
        "Nimm den Gedanken aus dem letzten Schritt mit: viele Intervalle, ein fester wahrer Anteil.", "Welche der Aussagen beschreibt, wie oft das Verfahren das wahre p trifft?", [
          wl("Lesart", "Das Niveau 95 % gehört zum Verfahren: Auf lange Sicht überdecken etwa 95 % der Intervalle den wahren Anteil."),
        ]));
    } else {
      const n4 = 4 * n;
      steps.push(S(`Die Umfrage wird mit ${fmt(n4)} statt ${fmt(n)} Personen wiederholt, der Anteil bleibt etwa gleich. Für diese Abschätzung genügt die Näherung h ± r mit r = 1,96 · √(h(1 − h) : n). Um welchen Faktor ändert sich der Radius r?`, [text("Faktor ", N(0.5, [mr(0.25, "Der Radius ist proportional zu 1 : √n. Aus dem Faktor 4 bei n wird nur der Faktor 2 beim Radius.", 0), mr(4, "Mit mehr Personen wird das Intervall schmaler, nicht breiter.", 0)], { width: 4, signed: false, decimal: true }))],
        "Wie geht n in den Radius ein? Steht dort n oder etwas anderes?", "Der Radius hängt von der Wurzel aus n im Nenner ab. Wie ändert sich 1 : √n, wenn n vervierfacht wird?", [
          W("Wurzel", "Der Radius ist proportional zu 1 : √n.", `\\frac{1}{\\sqrt{4n}}=\\frac{1}{2}\\cdot\\frac{1}{\\sqrt{n}}`),
        ]));
      steps.push(S("Statt 95 % soll das Niveau 99 % sein, bei gleicher Stichprobe. Was geschieht mit dem Intervall?", [poolChoice(rng, ["Es wird länger, weil vor der Wurzel ein größerer Faktor steht.", "Es wird breiter, weil das höhere Niveau einen größeren Faktor verlangt."], [
        { text: "Es wird kürzer, weil die Aussage damit sicherer wird und der Faktor vor der Wurzel deshalb abnimmt.", message: "Mehr Sicherheit kostet Genauigkeit. Das Intervall muss länger werden, damit es p häufiger überdeckt." },
        { text: "Es bleibt gleich, nur die Aussage über die Sicherheit ändert sich, nicht die Länge des Intervalls.", message: "Das Niveau steckt im Faktor vor der Wurzel. Wächst er, wächst die Länge." },
        { text: "Es wird kürzer, weil die Aussage damit sicherer wird.", message: "Mehr Sicherheit kostet Genauigkeit. Das Intervall muss länger werden, damit es p häufiger überdeckt." },
        { text: "Es bleibt gleich, denn nur das Niveau ändert sich.", message: "Das Niveau steckt im Faktor vor der Wurzel. Wächst er, wächst die Länge." },
        { text: "Es wird länger, weil die Stichprobe dadurch kleiner wird.", message: "Die Stichprobe bleibt gleich groß. Nur der Faktor ändert sich." },
        { text: "Es wird kürzer, weil der Faktor mit dem Niveau abnimmt.", message: "Je höher das Niveau, desto größer der Faktor. Vergleiche die Faktoren für 95 % und 99 %." },
        { text: "Es verschiebt sich nach oben, die Länge bleibt gleich.", message: "Die Mitte h bleibt gleich. Verändert wird der Radius um h." },
      ])], "Welchen Faktor verwendest du bei 95 %, welchen bei 99 %?", "Je höher das Niveau, desto größer der Faktor vor der Wurzel.", [
        wl("Niveau und Länge", "Ein höheres Niveau verlangt einen größeren Faktor und damit ein längeres Intervall."),
      ]));
      steps.push(S("Welche Aussage über ein 95-%-Konfidenzintervall stimmt?", [readingChoice()],
        "Wiederhole, was sich bei vielen Stichproben ändert und was gleich bleibt.", "Das Niveau beschreibt das Verfahren auf lange Sicht.", [
          wl("Lesart", "Das Niveau 95 % gehört zum Verfahren auf lange Sicht."),
        ]));
    }
    return { steps };
  };
}

// ===========================================================================
// knobel-normal-oder-expo: Welche Verteilung passt?

interface DSit { text: string; kind: "normal" | "expo" | "keine"; why: string }
const DSITS: DSit[] = [
  { text: "Körpergröße erwachsener Männer in einem Land", kind: "normal", why: "Viele kleine Einflüsse überlagern sich. Die Werte häufen sich symmetrisch um einen Mittelwert." },
  { text: "Füllmenge von Mehlpackungen aus einer Maschine", kind: "normal", why: "Zufällige Abweichungen nach oben und unten gleichen sich aus, das Histogramm ist glockenförmig." },
  { text: "Messfehler einer Waage bei wiederholten Wägungen", kind: "normal", why: "Kleine Fehler in beide Richtungen treten symmetrisch auf, große sind selten." },
  { text: "Wartezeit bis zum nächsten Anruf in einer Hotline", kind: "expo", why: "Kurze Wartezeiten sind am häufigsten, lange werden immer seltener. Das Histogramm fällt ab." },
  { text: "Dauer von Telefongesprächen", kind: "expo", why: "Viele Gespräche sind kurz, nur wenige sind sehr lang. Das Histogramm fällt von links nach rechts ab." },
  { text: "Lebensdauer eines elektronischen Bauteils bei Zufallsausfällen", kind: "expo", why: "Der Ausfall kann jederzeit eintreten, ohne dass das Bauteil „altert“. Das passt zur Exponentialverteilung." },
  { text: "Augenzahl bei einem Würfelwurf", kind: "keine", why: "Die Werte sind diskret und alle gleich wahrscheinlich. Es ist weder eine Glocke noch ein Abfall." },
  { text: "Anzahl der Mädchen unter 10 Neugeborenen", kind: "keine", why: "Es wird gezählt (diskret). Mit σ ≈ 1,6 ist σ kleiner als 3, die Normalverteilung passt hier nicht gut." },
  { text: "Gewicht von Äpfeln einer Sorte beim Wiegen", kind: "normal", why: "Viele kleine Einflüsse überlagern sich. Die Gewichte häufen sich symmetrisch um einen Mittelwert." },
  { text: "Länge von Schrauben aus einer Maschine", kind: "normal", why: "Zufällige Abweichungen nach oben und unten sind gleich wahrscheinlich, große Abweichungen sind selten." },
  { text: "Zeit zwischen zwei Erdbeben in einer Region", kind: "expo", why: "Kurze Abstände sind am häufigsten, lange werden seltener. Das Histogramm fällt ab." },
  { text: "Zeit bis zum nächsten Kunden an einer Kasse", kind: "expo", why: "Kurze Zeiten treten am häufigsten auf, lange Zeiten sind selten. Das Histogramm fällt ab." },
  { text: "Anzahl der Anrufe in einer Stunde", kind: "keine", why: "Es wird gezählt (diskret). Die beiden stetigen Verteilungen passen nicht." },
  { text: "Augensumme zweier Würfel", kind: "keine", why: "Die Werte sind diskret und haben eine Dreiecksform. Das ist weder eine Glocke noch ein stetiger Abfall." },
  { text: "Körpergröße aller Kinder einer Schule von Klasse 1 bis 13", kind: "keine", why: "Die Altersgruppen mischen sich. Das Histogramm hat mehrere Gipfel und ist nicht glockenförmig." },
];
const DOPT = ["Normalverteilung", "Exponentialverteilung", "Keine von beiden"];
const dlabel = (k: DSit["kind"]) => (k === "normal" ? DOPT[0] : k === "expo" ? DOPT[1] : DOPT[2]);

function distGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const counts = level === 1 ? { normal: 2, expo: 2, keine: 1 } : level === 2 ? { normal: 2, expo: 2, keine: 1 } : { normal: 1, expo: 2, keine: 2 };
    const rows = shuffle(rng, (["normal", "expo", "keine"] as const).flatMap((k) => shuffle(rng, DSITS.filter((s) => s.kind === k)).slice(0, counts[k])));
    const msgFor = (s: DSit, chosen: string): string => {
      if (chosen === DOPT[0]) return s.kind === "expo" ? "Wo liegen bei dieser Messreihe die meisten Werte: in der Mitte oder bei den kleinen Werten? Wie sieht das Histogramm aus?" : "Wird hier gemessen oder gezählt? Und mischen sich vielleicht mehrere Gruppen? Passt die Glockenform dann wirklich?";
      if (chosen === DOPT[1]) return s.kind === "normal" ? "Fällt das Histogramm hier wirklich von links nach rechts ab? Wo liegt die Mitte der Werte?" : "Wird hier gemessen oder gezählt? Passt ein stetiger Abfall von links nach rechts zu dieser Messreihe?";
      return s.kind === "normal" ? "Wird hier gemessen? Überlagern sich viele kleine Einflüsse? Welche Form hat dann das Histogramm?" : "Wird hier gemessen, und wie verläuft das Histogramm: Wo liegen die meisten Werte?";
    };
    const cells = rows.map((s, si) => {
      const msgs: Record<number, string> = {};
      DOPT.forEach((o, j) => { if (o !== dlabel(s.kind)) msgs[j] = msgFor(s, o); });
      const g: SelectGap = selGap(DOPT, DOPT.indexOf(dlabel(s.kind)), msgs);
      g.mistakes = g.mistakes?.map((m) => ({ ...m, row: 2 + si }));
      return [[s.text], [g]] as Inline[][];
    });
    const steps: Draft["steps"] = [{ keyInstruction: "Welche Verteilung passt zu welcher Messreihe? Denke an die Form des Histogramms.", ...S("Welche Verteilung passt zu welcher Messreihe? Stell dir dazu das Histogramm vor.", [tab([["Messreihe"], ["passende Verteilung"]], cells)],
      "Wie sieht das Histogramm aus: glockenförmig und symmetrisch, von links nach rechts abfallend, oder etwas ganz anderes? Wird gezählt oder gemessen?",
      "Die Normalverteilung hat eine Glockenform mit einem Gipfel in der Mitte. Die Exponentialverteilung fällt ab. Gezählte Größen sind diskret.", [
        wl("Normalverteilung", "Glockenform, symmetrisch um den Mittelwert, entsteht durch viele kleine zufällige Einflüsse."),
        wl("Exponentialverteilung", "Das Histogramm fällt ab. Typisch sind Wartezeiten und Lebensdauern ohne Alterung."),
        ...rows.map((s, i) => wl(`Messreihe ${i + 1}`, s.why)),
      ]) }];
    if (level >= 2) {
      const mu = pick(rng, [4, 5, 8]);
      const s0 = pick(rng, [1, 2, 3]);
      const t0 = pick(rng, [2, 3, 4]);
      const lam = 1 / mu;
      const ans = Math.exp(-lam * t0);
      const answer = retry(() => (safeRound(ans, 4) ? ans : null));
      const wrong = Math.exp(-lam * (s0 + t0));
      steps.push(S(`Die Wartezeit auf den nächsten Anruf ist exponentialverteilt mit μ = ${mu} Minuten. Seit ${s0} ${s0 === 1 ? "Minute" : "Minuten"} ist kein Anruf gekommen. Wie wahrscheinlich ist es, dass auch in den nächsten ${t0} Minuten keiner kommt? Runde auf vier Stellen.`,
        [text("Wahrscheinlichkeit ", rg(answer, 4, [mr(wrong, `Das ist die Wahrscheinlichkeit, von Anfang an länger als ${s0 + t0} Minuten zu warten. Du weißt aber schon, dass ${s0} ${s0 === 1 ? "Minute" : "Minuten"} ohne Anruf vergangen ${s0 === 1 ? "ist" : "sind"}.`, 1)]))],
        "Die Exponentialverteilung ist gedächtnislos. Was bedeutet das für die bereits vergangene Zeit? Wie groß ist λ bei μ = " + mu + "?", `Welche der beiden Zeiten ${s0} und ${t0} Minuten ist für die Frage noch offen? Wie berechnest du λ aus μ?`, [
          W("Gedächtnislos", "Die schon vergangene Zeit spielt keine Rolle. Es zählt nur die neue Wartezeit.", `P(X>${s0 + t0}\\mid X>${s0})=P(X>${t0})`),
          W("Rechnung", `Mit λ = 1 : ${mu} gilt P(X > t) = e^(−λt).`, `e^{-\\frac{${t0}}{${mu}}}\\approx ${tn(roundDec(answer, 4))}`),
        ]));
      if (level === 3) {
        const mu3 = pick(rng, [4, 5, 8]);
        const half = mu3 * Math.LN2;
        steps.push(S(`Die Wartezeit ist exponentialverteilt mit μ = ${mu3} Minuten. Nach wie vielen Minuten ist der nächste Anruf mit einer Wahrscheinlichkeit von 50 % gekommen? Runde auf zwei Stellen.`, [text("Zeit ", rg(half, 2, [mr(mu3, "Das ist der Erwartungswert. Er ist nicht dieselbe Zahl wie die Zeit, nach der der Anruf mit 50 % gekommen ist.", 1), mr(mu3 / 2, "Die Hälfte des Erwartungswerts ist es nicht. Die Verteilung ist nicht symmetrisch.", 1)]), " Minuten")],
          "Gesucht ist die Zeit t mit P(X ≤ t) = 0,5. Wie lautet die Verteilungsfunktion der Exponentialverteilung, und wie groß ist λ?", "Löse 1 − e^(−λt) = 0,5 nach t auf. Mit dem natürlichen Logarithmus holst du t aus dem Exponenten.", [
            W("Ansatz", "Die Wahrscheinlichkeit, dass der Anruf bis zur Zeit t gekommen ist.", `1-e^{-\\lambda t}=0{,}5\\ \\Rightarrow\\ e^{-\\lambda t}=0{,}5`),
            W("Auflösen", `Mit λ = 1 : ${mu3}.`, `t=\\frac{\\ln 2}{\\lambda}=${mu3}\\cdot \\ln 2\\approx ${tn(roundDec(half, 2))}`),
          ]));
      }
      steps.push(S("Was heißt es, dass die Exponentialverteilung gedächtnislos ist?", [poolChoice(rng, ["Die Restwartezeit hängt nicht davon ab, wie lange man schon wartet."], [
        { text: "Man kann nach einer bestimmten Wartezeit sicher sein, dass der Anruf in der nächsten Minute kommt.", message: "Auch nach langem Warten bleibt die Chance für die nächsten Minuten gleich groß." },
        { text: "Die Verteilung vergisst nach jedem Anruf alle Angaben und beginnt mit anderen Parametern neu.", message: "Die Parameter bleiben gleich. Gedächtnislos heißt nur, dass die bisherige Wartezeit nichts über die weitere aussagt." },
        { text: "Die Wartezeit ist bei jedem Anruf genau gleich lang und planbar.", message: "Die Wartezeiten schwanken. Gedächtnislos heißt nur, dass die bisherige Wartezeit die weitere nicht beeinflusst." },
        { text: "Je länger man wartet, desto wahrscheinlicher kommt der Anruf bald.", message: "Das Gegenteil ist gemeint: Auch nach langem Warten ist die Chance für die nächsten Minuten nicht größer." },
        { text: "Die Verteilung kennt keine kurzen Wartezeiten, nur lange.", message: "Kurze Wartezeiten sind bei der Exponentialverteilung am häufigsten." },
        { text: "Die Wartezeit wird mit der Zeit immer kürzer, das System lernt.", message: "Das Gegenteil von Lernen ist gemeint: Die Vergangenheit hat keinen Einfluss auf die Zukunft." },
        { text: "Nach einer langen Wartezeit kommt der Anruf bestimmt bald.", message: "Auch nach langem Warten bleibt die Chance für die nächsten Minuten gleich groß." },
      ])], "Vergleiche deine Rechnung: Hat die schon vergangene Zeit das Ergebnis verändert?", "Welche Zahl aus der Aufgabe kam in deiner Rechnung gar nicht vor?", [
        wl("Gedächtnislosigkeit", "Weil e^(−λ(s+t)) = e^(−λs) · e^(−λt) gilt, kürzt sich der Teil der schon vergangenen Zeit weg."),
      ]));
    }
    return { steps };
  };
}

export const knobelK12NormalBlocks: BlockDef[] = [
  blk("knobel-sigma-rueckwaerts", (l, r) => sigmaGen(l as 1 | 2 | 3)(r)),
  blk("knobel-stichprobe-reicht", (l, r) => stichGen(l as 1 | 2 | 3)(r)),
  blk("knobel-konfidenz-aussage", (l, r) => konfGen(l as 1 | 2 | 3)(r)),
  blk("knobel-normal-oder-expo", (l, r) => distGen(l as 1 | 2 | 3)(r)),
];
