// Qualifikationsphase · Kapitel 10 (Normalverteilung, Konfidenzintervalle, eA) · Knobeln und Spielen (fakultativ).
// Siehe docs/plan-knobeln/KLASSE-11-13.md. Offene Antworten (mehrere richtige Lösungen) prüft die App über Bedingungen
// (accept an Zahlenlücken). Begründungen sind Auswahlfragen mit eigener Rückmeldung je falscher Option.
// Rechnungen mit dem Taschenrechner (Einstufung in src/content/tools-table.ts).

import type { BlockDef, Content, Inline, Rng, SelectGap } from "../types";
import type { Draft } from "./util-k12-k2c";
import { W, blk, text, tn, fmt, pick, retry, shuffle, N, selGap } from "./util-k12-k6";
import { S, wl, mr, poolChoice, vermute } from "./util-knobel-k12b";
import { bellCoord } from "@schule/luecken/src/content/bell";
import { roundDec, safeRound } from "./util-k12-k9";

const tab = (head: Inline[][], rows: Inline[][][]): Content => ({ t: "table", head, rows });
const dec = (v: number, d = 1): string => String(roundDec(v, d)).replace(".", ",");
const rg = (v: number, round: number, mistakes: ReturnType<typeof mr>[] = [], extra = {}) => N(v, mistakes, { width: round + 2, signed: false, decimal: true, round, ...extra });

// ===========================================================================
// knobel-sigma-rueckwaerts: Sigma-Regeln vorwärts und rückwärts

const CTX_S = [
  { what: "Eine Maschine füllt Beutel mit Mehl. Die Füllmenge in g", unit: "g", mus: [500, 1000, 250], sigmas: [2, 4, 5, 10] },
  { what: "Eine Abfüllanlage füllt Wasserflaschen. Die Füllmenge in ml", unit: "ml", mus: [500, 1000, 750], sigmas: [3, 5, 6, 10] },
  { what: "Eine Schraubenmaschine fertigt Bolzen. Die Länge in mm", unit: "mm", mus: [40, 60, 80], sigmas: [0.5, 1, 2] },
] as const;

const CTX_2 = [
  { ware: "Mehlbeutel", u: "g", L: 500 },
  { ware: "Wasserflaschen", u: "ml", L: 750 },
  { ware: "Zuckerpakete", u: "g", L: 1000 },
] as const;

/** Zwei Glocken mit verschiedener Streuung (gleiche Fläche unter beiden), Flächen unter der Mindestmenge L getönt */
function zweiGlocken(L: number, muA: number, sA: number, muB: number, sB: number, u: string): Content {
  const fn = (mu: number, s: number) => `${Math.round((sA / s) * 1000) / 1000}*exp(-0.5*((x-${mu})/${s})^2)`;
  const xMin = L - 3 * sB, xMax = muB + 3 * sB;
  const xStep = [1, 2, 5, 10].find((st) => (xMax - xMin) / st <= 38) ?? 20;
  return {
    t: "coord", xMin: Math.floor(xMin / xStep) * xStep, xMax: Math.ceil(xMax / xStep) * xStep, xStep, yMax: 1.2, yStep: 0.2, grid: false, yAxis: false, xLabel: u,
    xTicks: [{ at: L, label: String(L) }, { at: muA, label: "μA" }, { at: muB, label: "μB" }].filter((t, i, arr) => arr.findIndex((o) => Math.abs(o.at - t.at) < (xMax - xMin) / 20) === i),
    areas: [{ fn: fn(muA, sA), from: xMin, to: L, color: "accent" }, { fn: fn(muB, sB), from: xMin, to: L, color: "coral" }],
    graphs: [{ fn: fn(muA, sA), color: "accent", label: "A" }, { fn: fn(muB, sB), color: "coral", label: "B" }],
    vlines: [{ x: L }],
  };
}

function maschinen(rng: Rng): Draft {
  const { c, sA, sB, muA, muB } = retry(() => {
    const c = pick(rng, CTX_2), sA = pick(rng, [2, 3, 4]), sB = pick(rng, [8, 10, 12]);
    const muA = c.L + 2 * sA, muB = c.L + sB;
    return muB - muA >= 2 ? { c, sA, sB, muA, muB } : null;
  });
  const fix = c.L + 2 * sB;
  const intro = text(`Auf den ${c.ware === "Zuckerpakete" ? "Zuckerpaketen" : c.ware.endsWith("n") ? c.ware : c.ware + "n"} steht ${fmt(c.L)} ${c.u}. Maschine A füllt mit μ = ${fmt(muA)} ${c.u} und σ = ${sA} ${c.u}. Maschine B füllt mit μ = ${fmt(muB)} ${c.u} und σ = ${sB} ${c.u}. Die Füllmenge ist normalverteilt.`);
  const bild = zweiGlocken(c.L, muA, sA, muB, sB, c.u);
  const s0 = vermute(`Maschine B füllt im Mittel mehr ein. Welche Maschine liefert häufiger zu wenig, also unter ${fmt(c.L)} ${c.u}?`, ["Maschine A", "Maschine B", "Beide gleich oft"], "Wie weit liegen die Mindestmenge und μ auseinander, gemessen in σ?", [intro]);
  const s1 = S(`Wie viel Prozent der ${c.ware} liegen bei jeder Maschine unter ${fmt(c.L)} ${c.u}? Nutze die Sigma-Regeln.`,
    [intro, text("Maschine A ", N(2.3, [mr(4.6, "Das ist der Anteil außerhalb beider Seiten. Zu wenig liegt nur auf einer Seite.", 0)], { width: 5, signed: false, decimal: true, tolerance: 0.1 }), " %"), text("Maschine B ", N(15.9, [mr(31.7, "Das ist der Anteil außerhalb beider Seiten. Zu wenig liegt nur auf einer Seite.", 1)], { width: 5, signed: false, decimal: true, tolerance: 0.2 }), " %")],
    "Wie viele σ liegt die Mindestmenge unter μ?", "Bestimme zuerst für jede Maschine den Abstand von μ zur Mindestmenge in σ. Danach hilft die Sigma-Regel und die Symmetrie.", [
      W("Maschine A", `Die Mindestmenge liegt 2σ unter μ. 95,4 % liegen in μ ± 2σ.`, `(100\\,\\%-95{,}4\\,\\%):2=2{,}3\\,\\%`),
      W("Maschine B", `Die Mindestmenge liegt 1σ unter μ. 68,3 % liegen in μ ± σ.`, `(100\\,\\%-68{,}3\\,\\%):2\\approx 15{,}9\\,\\%`),
      { ...wl("Überraschung", "Maschine B füllt im Mittel mehr, liefert aber viel öfter zu wenig. Sie streut zu stark."), show: [bild] },
    ]);
  const s2 = S(`Maschine B soll neu eingestellt werden, damit sie genauso selten zu wenig liefert wie Maschine A. σ bleibt ${sB} ${c.u}. Welches μ braucht sie mindestens?`,
    [bild, text("μ = ", N(fix, [mr(c.L + sB * 3, "Das wäre noch sicherer als A. Gesucht ist das kleinste μ.", 0), mr(c.L + 2 * sA, "Das ist μ von A. B streut aber viel stärker.", 0)].filter((m) => m.value !== fix), { width: 5, signed: false, unit: c.u }))],
    "Bei A sind es 2σ bis zur Mindestmenge. Was heißt das für B?", "Die Mindestmenge muss bei B genauso viele σ unter μ liegen wie bei A. Rechne mit σ von B.", [
      W("Gleicher Abstand in σ", "Auch bei B muss die Mindestmenge 2σ unter μ liegen.", `\\mu=${tn(c.L)}+2\\cdot ${sB}=${tn(fix)}`),
      wl("Preis", `Dafür füllt B im Mittel ${fmt(fix - muA)} ${c.u} mehr ein als A. Eine kleine Streuung spart Material.`),
    ]);
  return { steps: [s0, s1, s2] };
}

const CTX_R = [
  { what: "Eine Maschine füllt Beutel mit Mehl. Die Füllmenge", unit: "g", mus: [500, 1000, 250], ds: [6, 12, 30] },
  { what: "Eine Abfüllanlage füllt Wasserflaschen. Die Füllmenge", unit: "ml", mus: [500, 1000, 750], ds: [6, 12, 30] },
  { what: "Eine Schraubenmaschine fertigt Bolzen. Die Länge", unit: "mm", mus: [40, 60, 80], ds: [3, 6] },
] as const;
const EINE: Record<number, string> = { 1: "15,9", 2: "2,3", 3: "0,15" };
const BEIDE: Record<number, string> = { 1: "31,7", 2: "4,6", 3: "0,3" };

/** Stufe 1 rückwärts: Wie groß darf σ höchstens sein? Erst einseitig, dann beidseitig */
function grenzSigma(rng: Rng): Draft {
  const c = pick(rng, CTX_R);
  const mu = pick(rng, c.mus), d = pick(rng, c.ds), u = c.unit;
  const k = pick(rng, [1, 2, 3]), j = pick(rng, [1, 2, 3].filter((x) => x !== k));
  const a = mu - d, b = mu + d;
  const info = text(`${c.what} ist normalverteilt mit μ = ${fmt(mu)} ${u}. Die Streuung σ kann man an der Maschine einstellen.`);
  const de = (x: number) => String(roundDec(x, 2)).replace(".", ",");
  const bild = (s: number, beide: boolean) => bellCoord({ mu, sigma: s, ticks: [{ at: a, label: de(a) }, { at: mu, label: "μ" }, ...(beide ? [{ at: b, label: de(b) }] : [])], areas: [{ to: a, color: "coral" }, ...(beide ? [{ from: b, color: "coral" as const }] : [])], marks: beide ? [a, b] : [a], xLabel: u });
  const s0 = vermute(`Höchstens ${EINE[k]} % sollen unter ${fmt(a)} ${u} liegen. Wie groß darf σ höchstens sein?`, [`${de(d)} ${u}`, `${de(d / 2)} ${u}`, `${de(d / 3)} ${u}`], "Je kleiner σ ist, desto schmaler ist die Glocke.", [info]);
  const feld = (v: number, wrong: number[], row: number) => N(v, wrong.filter((w) => w !== v).map((w) => mr(w, "Mit diesem σ passt der Anteil nicht. Wie viele σ muss die Grenze von μ entfernt sein?", row)), { width: 5, signed: false, decimal: true });
  const s1 = S(`Höchstens ${EINE[k]} % sollen unter ${fmt(a)} ${u} liegen. Bestimme das größte σ, das diese Forderung erfüllt.`,
    [info, text("σ höchstens ", feld(d / k, [d, d / 2, d / 3], 1), ` ${u}`)],
    "Zu welcher Sigma-Regel gehört dieser Anteil auf einer Seite?", "Verdopple den Anteil und ziehe ihn von 100 % ab. Die passende Regel sagt, wie viele σ zwischen der Grenze und μ liegen.", [
      W("Sigma-Regel", `Unter μ − ${k}σ liegen etwa ${EINE[k]} %.`, `\\mu-${k}\\sigma=${tn(a)}`),
      { ...W("σ", "Der Abstand von der Grenze zu μ verteilt sich auf so viele σ.", `\\sigma=\\frac{${tn(mu)}-${tn(a)}}{${k}}=${tn(d / k)}`), show: [bild(d / k, false)] },
    ]);
  const s2 = S(`Ein anderer Kunde verlangt, dass insgesamt höchstens ${BEIDE[j]} % außerhalb von ${fmt(a)} ${u} bis ${fmt(b)} ${u} liegen. Wie groß darf σ jetzt höchstens sein?`,
    [info, text("σ höchstens ", feld(d / j, [d, d / 2, d / 3], 1), ` ${u}`)],
    "Der Anteil gehört jetzt zu beiden Seiten zusammen. Welche Regel passt?", "Ziehe den Anteil von 100 % ab. Zu diesem Anteil in der Mitte gehört eine Sigma-Regel.", [
      W("Sigma-Regel", `Außerhalb von μ ± ${j}σ liegen zusammen etwa ${BEIDE[j]} %.`, `${j}\\sigma=${tn(d)}`),
      { ...W("σ", "Nach σ auflösen.", `\\sigma=\\frac{${tn(d)}}{${j}}=${tn(d / j)}`), show: [bild(d / j, true)] },
    ]);
  return { steps: [s0, s1, s2] };
}

function sigmaGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    if (level === 1) return grenzSigma(rng);
    if (level === 2) return maschinen(rng);
    const c = pick(rng, CTX_S);
    const mu = pick(rng, c.mus);
    const sigma = pick(rng, c.sigmas);
    const rng2 = (x: number) => roundDec(x, 2);
    const u = c.unit;
    const steps: Draft["steps"] = [];
    // Zwei Angaben auf verschiedenen Seiten: μ liegt nicht in der Mitte
    const [ku, ko] = pick(rng, [[2, 1], [1, 2], [3, 1], [1, 3], [3, 2], [2, 3]]);
    const a = rng2(mu - ku * sigma), b = rng2(mu + ko * sigma);
    const rand: Record<number, number> = { 1: 15.9, 2: 2.3, 3: 0.15 };
    const de = (x: number) => String(x).replace(".", ",");
    const info = text(`${c.what} ist normalverteilt. Etwa ${de(rand[ku])} % der Werte liegen unter ${fmt(a)} ${u} und etwa ${de(rand[ko])} % liegen über ${fmt(b)} ${u}.`);
    steps.push(vermute("Wo liegt μ zwischen den beiden Grenzen?", [`näher bei ${fmt(a)} ${u}`, "genau in der Mitte", `näher bei ${fmt(b)} ${u}`], "Je weniger Werte jenseits einer Grenze liegen, desto weiter ist sie von μ entfernt.", [info]));
    const mitte = rng2((a + b) / 2);
    steps.push(S("Bestimme μ und σ.", [info, text("μ = ", N(mu, [mr(mitte, "Die Mitte wäre nur richtig, wenn auf beiden Seiten gleich viele Werte außerhalb lägen.", 0)], { width: 6, decimal: true })), text("σ = ", N(sigma, [mr(rng2((b - a) / 2), "So rechnest du, wenn beide Grenzen gleich weit von μ entfernt sind. Wie viele σ sind es auf jeder Seite?", 1)].filter((m) => m.value !== sigma), { width: 5, signed: false, decimal: true }))],
      "Wie viele σ ist jede Grenze von μ entfernt? Die Sigma-Regeln helfen für jede Seite einzeln.",
      "Verdopple den Anteil auf einer Seite und ziehe ihn von 100 % ab. So findest du die passende Sigma-Regel. Zähle dann die σ zwischen den beiden Grenzen.", [
        W("Abstände in σ", `Zu ${de(rand[ku])} % auf einer Seite gehören ${ku}σ, zu ${de(rand[ko])} % gehören ${ko}σ.`, `${tn(a)}=\\mu-${ku}\\sigma,\\quad ${tn(b)}=\\mu+${ko}\\sigma`),
        W("σ", `Zwischen den Grenzen liegen ${ku + ko} Standardabweichungen.`, `\\sigma=\\frac{${tn(b)}-${tn(a)}}{${ku + ko}}=${tn(sigma)}`),
        { ...W("μ", "Von der unteren Grenze aus nach oben rechnen.", `\\mu=${tn(a)}+${ku}\\cdot ${tn(sigma)}=${tn(mu)}`), show: [bellCoord({ mu, sigma, ticks: [{ at: a, label: de(a) }, { at: mu, label: "μ" }, { at: b, label: de(b) }], areas: [{ to: a, color: "coral" }, { from: b, color: "coral" }], marks: [a, b], xLabel: u })] },
      ]));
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
    const intro = text(`${context} Das 95-%-Konfidenzintervall ist näherungsweise h ± r mit dem Radius r = 1,96 · √(h(1 − h) : n).`);
    const steps: Draft["steps"] = [];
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
      steps.push(S("Der Radius soll nur noch ein Drittel so groß sein, der Anteil bleibt gleich. Wie viele Personen braucht man dann? Du kommst ohne die lange Rechnung aus.",
        [intro, text(`bisher ${fmt(n)} Personen, neu `, N(9 * n, [mr(3 * n, "Prüfe das: Mit dreimal so vielen Personen schrumpft der Radius nur durch die Wurzel aus 3.", 0), mr(6 * n, "Prüfe das: Die Wurzel aus 6 ist noch nicht 3.", 0)], { width: 6, signed: false }), " Personen")],
        "Wie geht n in die Formel für den Radius ein? Steht dort n selbst oder etwas anderes?", "Der Radius enthält die Wurzel aus n im Nenner. Welche Zahl hat die Wurzel 3?", [
          W("Wurzel", "Der Radius ist proportional zu 1 durch die Wurzel aus n. Für ein Drittel muss die Wurzel dreimal so groß werden.", `\\sqrt{9\\cdot ${n}}=3\\cdot\\sqrt{${n}}`),
          wl("Ergebnis", `Man braucht neunmal so viele, also ${fmt(9 * n)} Personen. Genauigkeit ist teuer.`),
        ]));
      const m1 = pick(rng, [0.04, 0.05]);
      steps.push(nStep(m1, null, `Das Intervall soll nun höchstens einen Radius von ${fmt(m1 * 100)} Prozentpunkten haben. Wie groß muss die Stichprobe mindestens sein, wenn man den Anteil nicht kennt und mit h = 0,5 rechnet?`));
    } else {
      const m = pick(rng, level === 2 ? [0.01, 0.015, 0.02, 0.025, 0.03, 0.04, 0.05] : [0.02, 0.025, 0.03, 0.04, 0.05]);
      const mTxt = fmt(roundDec(m * 100, 1));
      const stepN = nStep(m, null, `Das Konfidenzintervall soll einen Radius von höchstens ${mTxt} Prozentpunkten haben. Wie groß muss die Stichprobe mindestens sein, wenn man über den Anteil nichts weiß und deshalb mit h = 0,5 rechnet?`);
      if (level === 2) {
        const ort = pick(rng, [["Kassel", "rund 200 000"], ["Goslar", "rund 50 000"], ["Münster", "rund 320 000"], ["Oldenburg", "rund 170 000"]]);
        steps.push(vermute(`Eine Umfrage soll in ${ort[0]} (${ort[1]} Einwohner) und in ganz Deutschland (84 Millionen) gleich genau sein. Wie viel mehr Leute muss man in Deutschland fragen?`,
          ["viele hundert Mal so viele", "etwas mehr", "genauso viele"], "Kommt die Einwohnerzahl in der Formel vor?"));
        steps.push(stepN);
        const nn = ceilN(Z95, 0.5, m);
        steps.push(S(`Wie viele Personen braucht die Umfrage in ganz Deutschland für denselben Radius von ${mTxt} ${mTxt === "1" ? "Prozentpunkt" : "Prozentpunkten"}?`, [intro, text("n = ", N(nn, [mr(nn * 500, "Du hast mit der Einwohnerzahl hochgerechnet. Steht sie in der Formel für den Radius?", 0)], { width: 9, signed: false }))],
          "Welche Größen stehen in der Formel für den Radius?", "In der Formel stehen der Radius, h und n. Von der Größe der Gesamtbevölkerung steht dort nichts.", [
            W("Formel", "Der Radius hängt nur von h und n ab, nicht von der Größe der Bevölkerung.", `r=1{,}96\\cdot\\sqrt{\\frac{h\\,(1-h)}{n}}`),
            wl("Überraschung", `Man fragt in Deutschland genauso viele, nämlich ${fmt(nn)}. Wichtig ist nur, dass die Auswahl zufällig ist.`),
          ]));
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
        steps.push(stepN);
        const p0 = pick(rng, [0.1, 0.2, 0.3]);
        steps.push(nStep(m, p0, `Aus einer früheren Umfrage weiß man, dass der Anteil bei etwa ${dec(p0 * 100, 0)} % liegt. Wie groß muss die Stichprobe jetzt mindestens sein, damit der Radius höchstens ${mTxt} Prozentpunkte beträgt?`));
        const np = ceilN(Z95, p0, m);
        const t = retry(() => {
          const hr = Math.round(pick(rng, [p0 / 2, p0 + 0.15, 0.5]) * 100) / 100;
          const r = Z95 * Math.sqrt((hr * (1 - hr)) / np) * 100;
          return safeRound(r, 2) && Math.abs(r - m * 100) > 0.05 ? { hr, r } : null;
        });
        const haelt = t.r <= m * 100;
        const hrTxt = `${fmt(Math.round(t.hr * 100))} %`;
        const lage = `Du befragst ${fmt(np)} Personen, so viele wie mit dem Vorwissen berechnet. Heraus kommt aber h = ${hrTxt}.`;
        steps.push(vermute("Hält dein Intervall dann trotzdem die Vorgabe für den Radius ein?", ["Ja, die Vorgabe wird eingehalten.", "Nein, der Radius ist jetzt zu groß."], "War die Planung für jeden Anteil sicher?", [text(`${lage} Die Vorgabe war höchstens ${mTxt} Prozentpunkte.`)]));
        const opts = ["hält die Vorgabe ein", "ist zu groß"];
        steps.push(S("Prüfe es. Berechne den Radius in Prozentpunkten und runde auf zwei Stellen.",
          [intro, text(lage), text("r = ", rg(t.r, 2), " Prozentpunkte"), text("Der Radius ", selGap(opts, haelt ? 0 : 1, haelt ? { 1: `Vergleiche deinen Wert mit ${mTxt} Prozentpunkten.` } : { 0: `Vergleiche deinen Wert mit ${mTxt} Prozentpunkten.` }), ".")],
          "Welches h und welches n gehören jetzt in die Formel?", "Setze den neuen Anteil und die geplante Personenzahl in die Formel für r ein.", [
            W("Radius", "Mit dem neuen Anteil und dem geplanten n.", `r=1{,}96\\cdot\\sqrt{\\frac{${tn(t.hr)}\\cdot ${tn(roundDec(1 - t.hr, 2))}}{${np}}}\\approx ${tn(roundDec(t.r / 100, 4))}`),
            wl("Folge", haelt ? `Der Anteil liegt noch weiter von 50 % weg als gedacht. Er streut weniger, die Vorgabe wird eingehalten.` : `Der Anteil liegt näher an 50 % als gedacht. Er streut stärker, die Vorgabe wird verfehlt. Wer mit Vorwissen spart, trägt dieses Risiko.`),
          ]));
      }
    }
    return { steps };
  };
}

// ===========================================================================
// knobel-konfidenz-aussage: Was sagt ein Konfidenzintervall?

/** 40 Konfidenzintervalle untereinander mit einer Linie beim wahren Anteil; genau `fehl` verfehlen ihn */
function intervallBild(rng: Rng, p: number, n: number, z: number, fehl: number): Content {
  const se = Math.sqrt((p * (1 - p)) / n) * 100, r = z * se, pp = p * 100;
  const verfehlt = shuffle(rng, Array.from({ length: 40 }, (_, i) => i < fehl));
  const hs = verfehlt.map((f) => {
    const u = f ? z * 1.12 + rng() * 0.7 : (rng() - rng()) * z * 0.85;
    const sgn = f ? (rng() < 0.5 ? -1 : 1) : 1;
    return pp + sgn * u * se;
  });
  const half = Math.ceil((z * 1.12 + 0.7 + z) * se) + 1;
  const xStep = [1, 2, 5].find((st) => (2 * half) / st <= 36) ?? 10;
  const xMin = Math.floor((pp - half) / xStep) * xStep, xMax = Math.ceil((pp + half) / xStep) * xStep;
  const rd = (v: number) => Math.round(v * 100) / 100;
  return {
    t: "coord", xMin, xMax, xStep, yMax: 42, yStep: 2, grid: false, yAxis: false, xLabel: "%",
    xTicks: [{ at: rd(pp), label: "p" }],
    lines: hs.map((h, i) => ({ points: [[rd(h - r), i + 1], [rd(h + r), i + 1]] as [number, number][], color: "accent" as const })),
    dots: hs.map((h, i) => [rd(h), i + 1] as [number, number]),
    vlines: [{ x: rd(pp), solid: true, color: "coral" }],
  };
}

/** Stufe 3: Zwei Umfragen, deren Intervalle sich überlappen, und die Stichprobe, ab der sie es nicht mehr tun */
function vergleich(rng: Rng): Draft {
  const d = retry(() => {
    const n = pick(rng, [200, 400, 500, 600, 800, 1000]), hB = pick(rng, [0.25, 0.3, 0.35, 0.4, 0.45, 0.5]), diff = pick(rng, [2, 3, 4, 5]);
    const hA = Math.round(hB * 100 + diff) / 100;
    const sA = Math.sqrt(hA * (1 - hA)), sB = Math.sqrt(hB * (1 - hB));
    const rA = (Z95 * sA) / Math.sqrt(n), rB = (Z95 * sB) / Math.sqrt(n);
    const exakt = ((Z95 * (sA + sB)) / (hA - hB)) ** 2;
    const grenzen = [hA - rA, hA + rA, hB - rB, hB + rB].map((x) => x * 100);
    const ganz = (x: number) => Math.abs(x - Math.round(x)) < 1e-6;
    return ganz(n * hA) && ganz(n * hB) && hB + rB - (hA - rA) > 0.005 && exakt > 1.2 * n && grenzen.every((x) => safeRound(x, 1)) ? { n, hA, hB, sA, sB, rA, rB, exakt, grenzen } : null;
  });
  const { n, hA, hB, sA, sB, rA, rB, exakt, grenzen: [loA, hiA, loB, hiB] } = d;
  const nMin = Math.ceil(exakt);
  const sit = text(`Zwei getrennte Umfragen befragen je ${fmt(n)} Personen. In Nordstadt nutzen ${dec(hA * 100, 0)} % eine Bus-App, in Südstadt ${dec(hB * 100, 0)} %. Für jede Stadt ist das 95-%-Konfidenzintervall näherungsweise h ± r mit r = 1,96 · √(h(1 − h) : n).`);
  const s0 = vermute("Kann der wahre Anteil in Südstadt trotzdem größer sein als in Nordstadt?", ["Nein, Nordstadt liegt vorne.", "Ja, das kann gut sein.", "Dazu kann man gar nichts sagen."], "Wie genau ist jede der beiden Zahlen?", [sit]);
  const s1 = S("Berechne beide 95-%-Konfidenzintervalle in Prozent. Runde auf eine Dezimale.", [sit, text("Nordstadt: von ", rg(loA, 1), " % bis ", rg(hiA, 1), " %"), text("Südstadt: von ", rg(loB, 1), " % bis ", rg(hiB, 1), " %")],
    "Berechne für jede Stadt zuerst den Radius r.", "Setze h als Dezimalzahl ein. Ziehe r von h ab und addiere r zu h.", [
      W("Nordstadt", "Radius, dann die Grenzen.", `r\\approx ${tn(roundDec(rA, 4))}:\\quad \\left[${tn(roundDec(loA, 1))}\\,\\%;\\ ${tn(roundDec(hiA, 1))}\\,\\%\\right]`),
      W("Südstadt", "Radius, dann die Grenzen.", `r\\approx ${tn(roundDec(rB, 4))}:\\quad \\left[${tn(roundDec(loB, 1))}\\,\\%;\\ ${tn(roundDec(hiB, 1))}\\,\\%\\right]`),
    ]);
  const s2 = S("Was folgt aus den beiden Intervallen?", [poolChoice(rng, ["Die Intervalle überlappen. Auch ein Vorsprung von Südstadt passt noch zu den Daten.", "Sie überlappen, deshalb ist ein Vorsprung von Südstadt nicht ausgeschlossen."], [
    { text: "Nordstadt liegt sicher vorne, denn dort wurde in der Umfrage der größere Anteil gemessen.", message: "Die gemessenen Anteile schwanken von Stichprobe zu Stichprobe. Schau auf die Intervalle." },
    { text: "Jedes Intervall enthält sicher seinen wahren Anteil, also liegt Nordstadt vorne.", message: "Sicher ist das nicht. Und selbst dann gäbe es Werte, die in beiden Intervallen liegen." },
    { text: "Südstadt liegt in Wahrheit mit genau 50 % Wahrscheinlichkeit vorne.", message: "So eine Wahrscheinlichkeit liefern die Intervalle nicht." },
    { text: "Beide Städte haben damit nachweislich genau denselben Anteil.", message: "Überlappen heißt nur, dass man den Unterschied nicht sicher erkennt. Gleich müssen die Anteile nicht sein." },
  ])], "Gibt es Werte, die in beiden Intervallen liegen?", "Überlege, ob der Anteil in Südstadt größer sein kann als der in Nordstadt, wenn beide in ihrem Intervall liegen.", [
    wl("Überlappung", `Die Intervalle haben gemeinsame Werte. Die Daten reichen nicht, um Nordstadt sicher vorne zu sehen.`),
  ]);
  const s3 = S("Wie viele Personen müsste man in jeder Stadt mindestens befragen, damit sich die Intervalle nicht mehr überlappen? Nimm an, dass die gemessenen Anteile gleich bleiben.",
    [sit, text("n mindestens ", N(nMin, [mr(Math.ceil(((Z95 * sA) / (hA - hB)) ** 2), "Du hast nur einen Radius berücksichtigt. Zwischen den Anteilen müssen beide Platz finden.", 0)], { width: 6, signed: false, relTolerance: 0.01 }))],
    "Wie groß dürfen die beiden Radien zusammen höchstens sein?", "Die Summe der beiden Radien muss kleiner als der Abstand der Anteile sein. Löse nach der Wurzel aus n auf und quadriere.", [
      W("Bedingung", "Beide Radien zusammen passen in den Abstand der Anteile.", `\\frac{1{,}96\\cdot (${tn(roundDec(sA, 4))}+${tn(roundDec(sB, 4))})}{\\sqrt{n}}<${tn(roundDec(hA - hB, 2))}`),
      W("Auflösen", "Nach n umstellen und aufrunden.", `n>\\left(\\frac{1{,}96\\cdot ${tn(roundDec(sA + sB, 4))}}{${tn(roundDec(hA - hB, 2))}}\\right)^{2}\\approx ${tn(roundDec(exakt, 1))}`),
      wl("Ergebnis", `Man braucht in jeder Stadt etwa ${fmt(nMin)} Personen.`),
    ]);
  return { steps: [s0, s1, s2, s3] };
}

function konfGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    const { n, h, lo, hi, r } = retry(() => {
      const n = pick(rng, [150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200]);
      const h = pick(rng, [0.25, 0.3, 0.35, 0.4, 0.45, 0.55, 0.6, 0.65, 0.7]);
      const r = Z95 * Math.sqrt((h * (1 - h)) / n);
      const lo = (h - r) * 100, hi = (h + r) * 100;
      return Number.isInteger(Math.round(n * h * 1e6) / 1e6) && safeRound(lo, 1) && safeRound(hi, 1) ? { n, h, lo, hi, r } : null;
    });
    const sit = text(`In einer Umfrage unter ${fmt(n)} zufällig ausgewählten Personen sagen ${dec(h * 100, 0)} %, dass sie ein bestimmtes Produkt nutzen. Das 95-%-Konfidenzintervall für den Anteil p ist näherungsweise h ± r mit r = 1,96 · √(h(1 − h) : n).`);
    const rights = ["Das Verfahren liefert auf lange Sicht in etwa 95 % der Fälle ein Intervall, das p enthält.", "Von sehr vielen so berechneten Intervallen enthalten etwa 95 % den festen Wert p."];
    const wrongs: { text: string; message: string }[] = [
      { text: `Der wahre Anteil p liegt mit 95 % Wahrscheinlichkeit zwischen ${dec(lo)} % und ${dec(hi)} %.`, message: "p ist eine feste Zahl. Zufällig sind die Grenzen. Die 95 % gehören zum Verfahren, nicht zu diesem einen Intervall." },
      { text: `95 % aller Personen haben einen Wert zwischen ${dec(lo)} % und ${dec(hi)} %.`, message: "Jede Person hat Ja oder Nein gesagt. Das Intervall schätzt den Anteil in der Bevölkerung." },
      { text: `Die nächste Umfrage liefert mit 95 % Wahrscheinlichkeit einen Anteil zwischen ${dec(lo)} % und ${dec(hi)} %.`, message: "Das Intervall sagt nichts direkt über eine neue Umfrage. Gesucht wird der feste Anteil p." },
      { text: `Das berechnete Intervall trifft p, denn mit 95 % Sicherheit ist die Umfrage in allem richtig.`, message: "Ein einzelnes Intervall trifft p oder nicht. Die 95 % beschreiben, wie oft das Verfahren trifft." },
    ];
    const lese = (frage: string, bild: Content[] = []) => S(frage, [...bild, poolChoice(rng, rights, wrongs)],
      "Denke an viele Umfragen mit jeweils eigener Stichprobe. Was verändert sich, was bleibt gleich?", "Der wahre Anteil p ist eine feste Zahl. Das Intervall wird aus der Stichprobe berechnet und wechselt von Umfrage zu Umfrage.", [
        wl("Lesart", "Das Intervall schwankt von Umfrage zu Umfrage, p bleibt fest. Das Verfahren ist so gebaut, dass etwa 95 % der Intervalle p enthalten."),
      ]);
    const rechne = S("Berechne das 95-%-Konfidenzintervall für den Anteil p in Prozent. Runde auf eine Dezimale.", [sit, text("von ", rg(lo, 1), " % bis ", rg(hi, 1), " %")],
      "Das Intervall hat die Form h ± r. Wie berechnest du den Radius r mit dem Faktor 1,96?", "Berechne r = 1,96 · √(h(1 − h) : n). Ziehe r von h ab und addiere r zu h. Rechne dann in Prozent um.", [
        W("Radius", "Faktor 1,96 für 95 %.", `r=1{,}96\\cdot\\sqrt{\\frac{${tn(h)}\\cdot (1-${tn(h)})}{${n}}}\\approx ${tn(roundDec(r, 4))}`),
        W("Intervall", "Ziehe r von h ab und addiere r.", `\\left[${tn(h)}-${tn(roundDec(r, 4))};\\ ${tn(h)}+${tn(roundDec(r, 4))}\\right]\\approx\\left[${tn(roundDec(lo / 100, 3))};\\ ${tn(roundDec(hi / 100, 3))}\\right]`),
      ]);
    if (level === 1) return { steps: [vermute(`Wie weit kann der wahre Anteil vom gemessenen Anteil ${dec(h * 100, 0)} % entfernt sein, wenn man nur ${fmt(n)} Personen fragt?`, ["etwa 1 Prozentpunkt", "etwa 5 Prozentpunkte", "etwa 15 Prozentpunkte"], "Schätze, bevor du rechnest.", [sit]), rechne, lese("Wie liest man ein 95-%-Konfidenzintervall richtig?")] };
    if (level === 2) {
      const p = pick(rng, [0.3, 0.4, 0.5, 0.6]), m = pick(rng, [100, 200, 400]);
      const S0 = pick(rng, [{ niveau: "80 %", z: 1.282, fehl: 8 }, { niveau: "90 %", z: 1.645, fehl: 4 }, { niveau: "95 %", z: 1.96, fehl: 2 }]);
      const bild = intervallBild(rng, p, m, S0.z, S0.fehl);
      const s1 = S("Jede Linie ist das Konfidenzintervall aus einer anderen Umfrage, alle mit demselben Verfahren. Die senkrechte Linie ist der wahre Anteil p. Wie viele Intervalle verfehlen p?",
        [bild, text("Anzahl ", N(S0.fehl, [mr(40 - S0.fehl, "Das ist die Zahl der Intervalle, die p enthalten. Gefragt sind die, die p verfehlen.", 0)], { width: 3, signed: false }), " von 40")],
        "Ein Intervall verfehlt p, wenn es die senkrechte Linie nicht berührt.", "Gehe die Linien von unten nach oben durch und zähle die, die ganz links oder ganz rechts von p liegen.", [
          W("Zählen", `${S0.fehl} Intervalle liegen ganz neben p.`, `\\frac{${S0.fehl}}{40}=${tn(S0.fehl / 40)}`),
        ]);
      const opts = ["80 %", "90 %", "95 %", "99 %"];
      const s2 = S("Welches Niveau hatte das Verfahren vermutlich?", [bild, text("Niveau ", selGap(opts, opts.indexOf(S0.niveau), Object.fromEntries(opts.map((o, i) => [i, `Bei ${o} würden von 40 Intervallen im Mittel ${fmt(Math.round(40 * (1 - Number.parseInt(o, 10) / 100) * 10) / 10)} den Wert p verfehlen. Vergleiche mit deiner Zählung.`]))))],
        "Welcher Anteil der Intervalle enthält p?", "Rechne den Anteil der Intervalle aus, die p enthalten, und vergleiche mit den Niveaus.", [
          W("Anteil der Treffer", "Die Intervalle mit p darin, geteilt durch alle.", `\\frac{${40 - S0.fehl}}{40}=${tn((40 - S0.fehl) / 40)}`),
          wl("Niveau", `Das passt zu ${S0.niveau}. Weil 40 Intervalle nur eine Stichprobe von Verfahren sind, ist das eine Schätzung.`),
        ]);
      return { steps: [s1, s2, lese(`Jetzt machst du selbst eine Umfrage. Ihr 95-%-Konfidenzintervall geht von ${dec(lo)} % bis ${dec(hi)} %. Den Anteil p kennst du nicht. Was weißt du über dieses Intervall?`)] };
    }
    return vergleich(rng);
  };
}

// ===========================================================================
// knobel-normal-oder-expo: Histogramme und das Busrätsel

type Form = "glocke" | "abfall" | "zwei" | "schief" | "gleich";
const FORM_HOEHE: Record<Form, number[]> = {
  glocke: [1, 3, 7, 10, 10, 7, 3, 1],
  abfall: [10, 7, 5, 4, 3, 2, 1, 1],
  zwei: [3, 9, 6, 2, 2, 6, 9, 3],
  schief: [2, 7, 10, 8, 5, 3, 2, 1],
  gleich: [6, 5, 6, 6, 5, 6, 6, 5],
};
const histBild = (h: number[]): Content => ({ t: "hist", edges: h.map((_, i) => i).concat(h.length), heights: h, yMax: 12, yStep: 4, yLabel: "Anzahl", xLabel: "Messwert" });

interface DSit { text: string; form: Form; why: string }
const DSITS: DSit[] = [
  { text: "Füllmenge von Mehlpackungen aus einer Maschine", form: "glocke", why: "Viele kleine zufällige Abweichungen nach oben und unten, die meisten Werte nahe der Mitte." },
  { text: "Messfehler einer Waage bei wiederholten Wägungen", form: "glocke", why: "Kleine Fehler in beide Richtungen sind häufig, große selten." },
  { text: "Körpergröße erwachsener Frauen in einem Land", form: "glocke", why: "Viele kleine Einflüsse überlagern sich, die Werte häufen sich symmetrisch." },
  { text: "Länge von Schrauben aus einer Maschine", form: "glocke", why: "Zufällige Abweichungen nach beiden Seiten, große sind selten." },
  { text: "Zeit zwischen zwei Anrufen in einer Hotline, die rein zufällig eingehen", form: "abfall", why: "Kurze Wartezeiten sind am häufigsten, lange werden immer seltener." },
  { text: "Zeit zwischen zwei Erdbeben in einer Region", form: "abfall", why: "Kurze Abstände sind am häufigsten, lange werden seltener." },
  { text: "Lebensdauer eines Bauteils, das nicht altert und zufällig ausfällt", form: "abfall", why: "Der Ausfall kann jederzeit eintreten, ohne dass das Bauteil altert." },
  { text: "Zeit bis zum nächsten Zerfall eines radioaktiven Stoffs", form: "abfall", why: "Der Zerfall kennt kein Alter, kurze Zeiten sind am häufigsten." },
  { text: "Körpergröße von Kindern einer Schule, gemessen nur in Klasse 5 und Klasse 12", form: "zwei", why: "Zwei Gruppen mischen sich, deshalb entstehen zwei Gipfel." },
  { text: "Ankunftszeit in der Mensa, wenn zwei Klassenstufen nacheinander Pause haben", form: "zwei", why: "Zwei Pausen ergeben zwei Häufungen." },
  { text: "Monatliche Einkommen in einem Land", form: "schief", why: "Die meisten liegen im unteren Bereich, einige sehr weit darüber. Das Bild ist schief und fällt nicht von Anfang an ab." },
  { text: "Dauer eines Schulwegs in Minuten, viele wohnen nah und wenige sehr weit weg", form: "schief", why: "Fast niemand braucht 0 Minuten, die Werte sind schief verteilt." },
  { text: "Wartezeit auf eine Bahn, die genau alle 10 Minuten fährt, bei zufälliger Ankunft", form: "gleich", why: "Jede Wartezeit von 0 bis 10 Minuten ist gleich wahrscheinlich." },
  { text: "Sekundenzeiger einer Uhr zu einem zufälligen Zeitpunkt", form: "gleich", why: "Jede Stellung ist gleich wahrscheinlich." },
];
const VERT = ["Normalverteilung", "Exponentialverteilung", "keine von beiden"];
const vertOf = (f: Form) => (f === "glocke" ? 0 : f === "abfall" ? 1 : 2);

function zuordnen(rng: Rng): Draft["steps"] {
  const zusatz = shuffle(rng, ["zwei", "schief", "gleich"] as Form[]).slice(0, 2);
  const formen = shuffle(rng, ["glocke", "abfall", ...zusatz] as Form[]);
  const rows = shuffle(rng, formen.map((f) => pick(rng, DSITS.filter((s) => s.form === f))));
  const namen = ["A", "B", "C", "D"];
  const bilder: Content = { t: "figrow", cols: 2, phoneCols: 1, items: formen.map((f, i) => ({ content: histBild(FORM_HOEHE[f]), label: `Histogramm ${namen[i]}` })) };
  const waehle = rows.map((s, si) => {
    const vm: Record<number, string> = {};
    VERT.forEach((_, j) => { if (j !== vertOf(s.form)) vm[j] = "Stell dir viele Messwerte vor. Welche sind häufig: die in der Mitte, die ganz kleinen oder etwas anderes?"; });
    const v: SelectGap = selGap(VERT, vertOf(s.form), vm);
    v.mistakes = v.mistakes?.map((m) => ({ ...m, row: 2 + si }));
    return [[s.text], [v]] as Inline[][];
  });
  const s1 = S("Entscheide zuerst ohne Bild. Welche Verteilung passt zu welcher Messreihe?", [tab([["Messreihe"], ["Verteilung"]], waehle)],
    "Überlege, welche Werte bei der Messreihe häufig sind und welche selten.",
    "Eine Glocke hat einen Gipfel in der Mitte. Die Exponentialverteilung ist bei ganz kleinen Werten am höchsten und fällt dann ab. Nicht jede Messreihe ist eines von beiden.", [
      wl("Normalverteilung", "Glockenform, symmetrisch um den Mittelwert, entsteht durch viele kleine zufällige Einflüsse."),
      wl("Exponentialverteilung", "Ganz links am höchsten, dann fallend. Typisch sind Wartezeiten ohne Gedächtnis."),
      ...rows.map((s, i) => wl(`Messreihe ${i + 1}`, `${s.why} Passend ist: ${VERT[vertOf(s.form)]}.`)),
    ]);
  const ordne = rows.map((s, si) => {
    const right = formen.indexOf(s.form);
    const hm: Record<number, string> = {};
    namen.forEach((_, j) => { if (j !== right) hm[j] = "Stell dir vor, wie diese Werte verteilt sind: Gibt es eine oder zwei Häufungen, liegt sie vorn, in der Mitte, oder sind alle Werte gleich häufig?"; });
    const g: SelectGap = selGap(namen, right, hm);
    g.mistakes = g.mistakes?.map((m) => ({ ...m, row: si }));
    return [[s.text], [g]] as Inline[][];
  });
  const s2 = S("Prüfe jetzt an den Histogrammen. Ordne jeder Messreihe eines zu.", [bilder, tab([["Messreihe"], ["Histogramm"]], ordne)],
    "Welche Form erwartest du für jede Messreihe? Suche das passende Bild.",
    "Achte auf die Zahl der Gipfel, auf die Lage des höchsten Balkens und darauf, ob das Bild symmetrisch ist.",
    rows.map((s, i) => wl(`Messreihe ${i + 1}`, `${s.why} Das ist Histogramm ${namen[formen.indexOf(s.form)]}.`)));
  return [s1, s2];
}

/** Dichte der Wartezeit mit der Hälfte aller Fälle (getönt) und dem Mittelwert */
function wartebild(mu: number): Content {
  const fn = `exp(-x/${mu})`, half = Math.round(mu * Math.LN2 * 1000) / 1000, xMax = 4 * mu;
  return {
    t: "coord", xMin: 0, xMax, xStep: xMax / 20, yMin: 0, yMax: 1.15, yStep: 0.23, grid: false, yAxis: false, xLabel: "min",
    xTicks: [0, mu, 2 * mu, 3 * mu].map((v) => ({ at: v, label: String(v).replace(".", ",") })),
    areas: [{ fn, from: 0, to: half, color: "accent" }],
    graphs: [{ fn }],
    vlines: [{ x: half, top: 0.5, solid: true, color: "accent" }, { x: mu, top: Math.exp(-1), label: "μ", solid: true, color: "coral" }],
  };
}

function distGen(level: 1 | 2 | 3) {
  return (rng: Rng): Draft => {
    if (level === 1) return { steps: zuordnen(rng) };
    const rate = pick(rng, [4, 5, 6, 12, 15]), mu = 60 / rate;
    const s0 = pick(rng, [2, 3, 4]);
    const intro = `Die Busse an deiner Haltestelle kommen rein zufällig, etwa ${rate} pro Stunde.`;
    // erst nach der Überraschung nennen: μ ist die Antwort auf die ersten beiden Schritte
    const modell = `${intro} Die Wartezeit ist dann exponentialverteilt mit μ = ${mu} Minuten.`;
    const s1 = vermute(`Du kommst irgendwann an die Haltestelle. Wie lange wartest du im Mittel auf den Bus?`, [`${mu / 2} Minuten`, `${mu} Minuten`, `${mu * 2} Minuten`].map((x) => x.replace(".", ",")), "Die Busse fahren nicht nach Fahrplan.", [text(intro)]);
    const s2 = S(`Du wartest schon ${s0} Minuten und kein Bus ist gekommen. Wie lange wartest du jetzt im Mittel noch?`, [text(intro), text("noch ", N(mu, [mr(mu - s0, "Die schon vergangene Zeit zieht man nicht ab. Die Verteilung hat kein Gedächtnis.", 0), mr(mu / 2, "Die Hälfte wäre so bei einem festen Takt. Hier kommen die Busse zufällig.", 0)].filter((m) => m.value !== mu), { width: 3, signed: false, decimal: true }), " Minuten")],
      "Ändert die schon gewartete Zeit die Chance, dass der Bus bald kommt?", "Vergleiche die Wahrscheinlichkeit, noch länger als t Minuten zu warten, vor und nach dem Warten. Ist sie verschieden?", [
        W("Mittlerer Abstand", `Bei ${rate} Bussen pro Stunde liegen im Mittel so viele Minuten zwischen zwei Bussen.`, `60:${rate}=${mu}`),
        W("Gedächtnislos", "Bei rein zufälligen Bussen ist die Wartezeit exponentialverteilt. Die schon vergangene Zeit spielt keine Rolle.", `P(X>${s0}+t\\mid X>${s0})=P(X>t)`),
        wl("Ergebnis", `Also wartest du im Mittel wieder ${mu} Minuten, so wie bei der Ankunft.`),
      ]);
    if (level === 2) {
      const t0 = pick(rng, [2, 3, 4, 5]);
      const ans = Math.exp(-t0 / mu);
      const answer = retry(() => (safeRound(ans, 4) ? ans : null));
      const s3 = S(`Du wartest schon ${s0} Minuten. Wie wahrscheinlich ist es, dass auch in den nächsten ${t0} Minuten kein Bus kommt? Runde auf vier Stellen.`,
        [text(modell), text("Wahrscheinlichkeit ", rg(answer, 4, [mr(Math.exp(-(s0 + t0) / mu), `Das ist die Wahrscheinlichkeit, von Anfang an länger als ${s0 + t0} Minuten zu warten. Du weißt aber schon, dass ${s0} Minuten vergangen sind.`, 1)]))],
        "Welche Zeit ist für die Frage noch offen?", "λ ist 1 durch μ. Die Wahrscheinlichkeit, länger als t Minuten zu warten, ist e hoch minus λ t.", [
          W("Gedächtnislos", "Es zählt nur die neue Wartezeit.", `P(X>${s0 + t0}\\mid X>${s0})=P(X>${t0})`),
          W("Rechnung", `Mit λ = 1 : ${mu}.`, `e^{-\\frac{${t0}}{${mu}}}\\approx ${tn(roundDec(answer, 4))}`),
        ]);
      return { steps: [s1, s2, s3] };
    }
    const half = mu * Math.LN2;
    const s3 = S("Nach wie vielen Minuten ist der nächste Bus mit einer Wahrscheinlichkeit von 50 % gekommen? Runde auf zwei Stellen.", [text(modell), text("Zeit ", rg(half, 2, [mr(mu, "Das ist die mittlere Wartezeit, nicht der Zeitpunkt, an dem die Hälfte der Fälle abgeschlossen ist.", 1), mr(mu / 2, "Die Verteilung ist nicht symmetrisch. Rechne mit der Formel.", 1)]), " Minuten")],
      "Gesucht ist t mit P(X ≤ t) = 0,5. Wie lautet die Verteilungsfunktion?", "Löse 1 − e^(−λt) = 0,5 nach t auf. Der natürliche Logarithmus holt t aus dem Exponenten.", [
        W("Ansatz", "Bis zur Zeit t ist der Bus mit 50 % gekommen.", `1-e^{-\\lambda t}=0{,}5\\ \\Rightarrow\\ e^{-\\lambda t}=0{,}5`),
        W("Auflösen", `Mit λ = 1 : ${mu}.`, `t=\\frac{\\ln 2}{\\lambda}=${mu}\\cdot \\ln 2\\approx ${tn(roundDec(half, 2))}`),
      ]);
    const s4 = S("Die mittlere Wartezeit ist größer als diese Zeit. Wie passt das zusammen?", [wartebild(mu), text("Die Kurve zeigt, wie häufig die Wartezeiten sind. Die grüne Fläche ist die Hälfte aller Fälle, μ ist die mittlere Wartezeit."), poolChoice(rng, ["Wenige sehr lange Wartezeiten ziehen den Mittelwert nach oben, die meisten sind kürzer."], [
      { text: "Der Mittelwert ist falsch, denn die Hälfte der Wartezeiten muss immer darüber liegen.", message: "Mittelwert und Mitte der Häufigkeit sind verschieden. Schau auf das Bild: Wie weit reicht die Kurve nach rechts?" },
      { text: "Die ersten Minuten zählen beim Mittelwert nicht mit, deshalb ist er größer als die andere Zeit.", message: "Alle Wartezeiten zählen mit. Es geht um die Form der Verteilung." },
      { text: "Nach der Hälfte der Zeit ändert sich die Verteilung und die Busse kommen seltener.", message: "Die Verteilung hat kein Gedächtnis, sie ändert sich nie." },
      { text: "Die Busse fahren häufiger, als der Mittelwert behauptet, und das gleicht sich später aus.", message: "Der Mittelwert stimmt. Unterscheide Mittelwert und die Zeit, nach der die Hälfte fertig ist." },
    ])], "Vergleiche im Bild die Stelle μ mit dem Ende der grünen Fläche.", "Wie weit nach rechts reicht die Kurve noch? Was machen solche Werte mit einem Mittelwert?", [
      wl("Schiefe Verteilung", "Wenige lange Wartezeiten heben den Mittelwert an. Die Zeit, nach der die Hälfte fertig ist, ist deshalb kleiner."),
    ]);
    return { steps: [s1, s2, s3, s4] };
  };
}

export const knobelK12NormalBlocks: BlockDef[] = [
  blk("knobel-sigma-rueckwaerts", (l, r) => sigmaGen(l as 1 | 2 | 3)(r)),
  blk("knobel-stichprobe-reicht", (l, r) => stichGen(l as 1 | 2 | 3)(r)),
  blk("knobel-konfidenz-aussage", (l, r) => konfGen(l as 1 | 2 | 3)(r)),
  blk("knobel-normal-oder-expo", (l, r) => distGen(l as 1 | 2 | 3)(r)),
];
