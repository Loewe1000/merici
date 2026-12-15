// Klasse 7 · Kapitel 2, Streifzug Prozentuale Veränderungen: Schwester-Übungen „mit dem Dreisatz“ und „mit der Formel“
// zu pveraend-neuer-wert, pveraend-prozentsatz und pveraend-ursprungswert (siehe f7-k2-prozent.ts, f7-k2-veraenderung.ts).
// Gleiche Aufgabenwelt wie die freien Schwestern (Kontexte, Zahlenbereiche); Dreisatz-Übung zeigt nur den Dreisatz,
// Formel-Übung nur die Formel. Kein Dezimalfaktor (der ist im Unterricht erst beim Zinseszins dran).
// Intern: Geld in Cent, Anzahlen als ganze Zahlen; Fehlerwerte stehen in denselben Einheiten wie die Lösung.

import type { Content, Inline, Level, Mistake, Rng, Step, WorkedLine } from "../types";
import { pick, randInt, text } from "./util-k1b";
import { m } from "./util-k7b";
import { alsoPct, dreisatz, eur, fmt, mkStep as step, nf, ngap, pc, type DsRow } from "./util-f7-k2";
import { Draft, draw, isInt, maxDec, r6, roundTo, SALE_ITEMS } from "./f7-k2-basis";
import { CH_CTX, UP_ITEMS, aligned, em, tE, tm } from "./f7-k2-veraenderung";

// ===========================================================================
// Hilfen (nur in dieser Datei)
// ===========================================================================

const DS: [string, string] = ["Prozent", "Wert"];
const DSW: [string, string] = ["Wert", "Prozent"];

/** Zeile des Lösungswegs: Titel, ein Erklärsatz, optional Rechnungen, Formel, Darstellung */
const wl = (title: string, text0: string, more: { calc?: string[]; math?: string; show?: Content[] } = {}): WorkedLine => ({ title, text: text0, ...more });
/** Schritt mit Lösungsweg (und optional zweitem Tipp als Bild) */
const wk = (s: Step, worked: WorkedLine[], hintShow?: Content[]): Step => ({ ...s, worked, ...(hintShow ? { hintShow } : {}) });
/** Fehlerhinweise einer Zeile des Lösungswegs zuordnen */
const at = (row: number, xs: Mistake[]): Mistake[] => xs.map((x) => ({ ...x, row }));
/** Fehlerwerte ohne die richtige Lösung und ohne Doppelte */
function clean(correct: number, xs: Mistake[]): Mistake[] {
  const seen = new Set<number>([r6(correct)]);
  return xs.filter((x) => {
    const v = r6(x.value);
    if (!Number.isFinite(v) || seen.has(v)) return false;
    seen.add(v);
    return true;
  });
}
/** Geldlücke aus Cent (Fehlerwerte ebenfalls in Cent) */
const eg = (c: number, mist: Mistake[] = [], width = 5) => ngap(r6(c / 100), "€", clean(c, mist).map((x) => ({ ...x, value: r6(x.value / 100) })), width);
/** Zahlenlücke mit bereinigten Fehlerwerten */
const ng = (v: number, mist: Mistake[] = [], unit?: string, width = 5) => ngap(r6(v), unit, clean(v, mist), width);
/** Zahl als TeX (Komma als {,}, Tausendertrenner als dünner Abstand) */
const tn = (x: number) => tm(nf(x));
/** Formel als Math-Inhalt mit Lücken */
const fm = (tex: string, slots: Inline[]): Content => ({ t: "math", tex, slots } as Content);

const F_W = "W = \\frac{G \\cdot p}{100}";
const F_P = "p = \\frac{W}{G} \\cdot 100";
const F_G = "G = \\frac{W \\cdot 100}{p}";
const formelKopf = (head: string, tex: string, expl: string): Content[] => [text(head), { t: "math", tex }, text(expl)];

// ===========================================================================
// pveraend-neuer-wert-dreisatz / -formel
// ===========================================================================

interface NwSc {
  key: string;
  kind: "aend" | "skonto" | "mwst";
  down: boolean;
  /** Änderung als Wort („Rabatt“) */
  word: string;
  G: number;
  p: number;
  W: number;
  nw: number;
  pNew: number;
  intro: string;
  q: string;
  gName: string;
  nName: string;
  /** neuer Wert mit Artikel („der Zahlbetrag“) */
  nNom: string;
  ans: (v: string) => string;
}

const NW_VAT19 = [{ n: "eine Kamera", a: 80, b: 400 }, { n: "einen Fahrradhelm", a: 30, b: 120 }, { n: "ein Paar Inliner", a: 50, b: 150 }, { n: "einen Kopfhörer", a: 20, b: 200 }, { n: "eine Spielekonsole", a: 250, b: 450 }, { n: "einen Rucksack", a: 25, b: 90 }];
const NW_VAT7 = [{ n: "ein Kochbuch", a: 12, b: 30 }, { n: "einen Jugendroman", a: 8, b: 18 }, { n: "einen Atlas", a: 15, b: 40 }, { n: "ein Lexikon", a: 20, b: 50 }, { n: "einen Korb Obst", a: 8, b: 25 }];
const NW_SKONTO = [
  { key: "werkstatt", t: "Die Rechnung der Fahrradwerkstatt beträgt" },
  { key: "waschmaschine", t: "Familie Yilmaz kauft eine Waschmaschine für" },
  { key: "klassenfahrt", t: "Die Rechnung der Jugendherberge für die Klassenfahrt beträgt" },
  { key: "heizung", t: "Die Rechnung für die Heizungswartung beträgt" },
];

function nwScenario(level: Level, rng: Rng): NwSc {
  if (level === 3) {
    const vat = pick(rng, [19, 19, 7]);
    const it = vat === 19 ? pick(rng, NW_VAT19) : pick(rng, NW_VAT7);
    const st = vat === 19 ? 5 : 1;
    // Nettopreis nicht 100 € und nicht gleich dem Prozentsatz
    const net = draw(() => randInt(rng, Math.ceil(it.a / st), Math.floor((it.b - 1) / st)) * st * 100, (n) => n !== 10000 && n !== vat * 100);
    const tax = (net * vat) / 100;
    return {
      key: "mwst: " + it.n, kind: "mwst", down: false, word: "Mehrwertsteuer", G: net, p: vat, W: tax, nw: net + tax, pNew: 100 + vat,
      intro: `Mia kauft ${it.n}. Der Nettopreis (Preis ohne Steuer) ist ${eur(net)}. Dazu kommen ${vat} % Mehrwertsteuer vom Nettopreis. Der Preis mit Steuer heißt Bruttopreis.`,
      q: "Wie hoch ist der Bruttopreis?", gName: "Nettopreis", nName: "Bruttopreis", nNom: "der Bruttopreis", ans: (v) => `Der Bruttopreis ist ${v}.`,
    };
  }
  if (level === 2 && rng() < 0.4) {
    const c = pick(rng, NW_SKONTO);
    const s = pick(rng, [2, 3]);
    const G = draw(() => randInt(rng, 1, 12) * 10000, (g) => g !== 10000);
    const W = (G * s) / 100;
    return {
      key: "skonto: " + c.key, kind: "skonto", down: true, word: "Skonto", G, p: s, W, nw: G - W, pNew: 100 - s,
      intro: `${c.t} ${eur(G)}. Wer innerhalb von 10 Tagen bezahlt, darf ${s} % Skonto abziehen.`,
      q: "Wie viel muss man bei Zahlung mit Skonto überweisen?", gName: "Rechnungsbetrag", nName: "Zahlbetrag", nNom: "der Zahlbetrag", ans: (v) => `Man muss ${v} überweisen.`,
    };
  }
  const down = rng() < 0.6;
  const ps = level === 1 ? (down ? [10, 20, 25, 30] : [10, 20, 50, 25]) : [15, 30, 35, 12, 8, 40, 5, 45];
  const p = pick(rng, ps);
  const it = pick(rng, SALE_ITEMS);
  const up = pick(rng, UP_ITEMS);
  const [lo, hi] = down ? [it.min, it.max] : [up.min, up.max];
  // volle 10 Euro: 1 % hat höchstens zwei Nachkommastellen; nicht 100 € und nicht gleich dem Prozentsatz
  const G = draw(() => randInt(rng, Math.ceil(lo / 10), Math.floor(hi / 10)) * 1000, (g) => g !== 10000 && g !== p * 100 && isInt((g * p) / 100));
  const W = (G * p) / 100;
  return {
    key: (down ? "rabatt: " + it.key : "erhoehung: " + up.key), kind: "aend", down, word: down ? "Rabatt" : "Erhöhung", G, p, W, nw: down ? G - W : G + W, pNew: down ? 100 - p : 100 + p,
    intro: down ? `${it.name} kostet ${eur(G)}. Im Schlussverkauf gibt es ${p} % Rabatt.` : up.t(eur(G), `${p} %`),
    q: down ? `Wie viel kostet ${it.nom} jetzt?` : up.q, gName: "alte Preis", nName: "neue Preis", nNom: "der neue Preis", ans: (v) => `Der neue Preis ist ${v}.`,
  };
}


/** Fehlerhinweise für den neuen Prozentsatz (in Prozent) */
function nwPctMist(s: NwSc): Mistake[] {
  const way = s.down ? `100 % − ${s.p} %` : `100 % + ${s.p} %`;
  return [
    m(s.p, `Das ist die Änderung. ${s.nNom.charAt(0).toUpperCase() + s.nNom.slice(1)} entspricht ${way}.`),
    m(s.down ? 100 + s.p : 100 - s.p, s.down ? "Der Preis wird kleiner. Es sind weniger als 100 %." : "Der Preis wird größer. Es sind mehr als 100 %."),
  ];
}

/** Fehlerhinweise für den neuen Preis (in Cent) */
function nwNewMist(s: NwSc): Mistake[] {
  const { G, W, p, down } = s;
  const onlyW = s.kind === "mwst" ? "Das ist nur die Mehrwertsteuer. Gesucht ist der Bruttopreis." : s.kind === "skonto" ? "Das ist nur das Skonto. Gesucht ist der Zahlbetrag." : `Das ist nur ${down ? "der Rabatt" : "die Erhöhung"}. Gesucht ist der neue Preis.`;
  return [
    m(W, onlyW),
    m(down ? G + W : G - W, down ? "Beim Abziehen wird der Preis kleiner, nicht größer." : "Bei einer Erhöhung wird der Preis größer."),
    m(down ? G - p * 100 : G + p * 100, `Du hast ${p} € ${down ? "abgezogen" : "addiert"}. Es sind aber ${p} % vom Preis.`),
  ];
}

/** Fehlerhinweise für 1 % (in Cent) */
const nwOneMist = (G: number): Mistake[] => [m(G, "Das ist der Preis für 100 %. Für 1 % teilst du durch 100."), m(G / 10, "Das ist der zehnte Teil. Für 1 % teilst du durch 100.")];

/** Schritt „neuer Preis aus alter Preis und Änderung“ (Stufe 1, beide Verfahren) */
function nwNewPriceStep(s: NwSc): Step {
  const { G, W, nw, down } = s;
  const gT = em(G);
  return wk(step(
    `${down ? "Der Rabatt" : "Die Erhöhung"} beträgt ${em(W)}. ${s.q}`,
    [text("Der neue Preis ist ", eg(nw, at(0, nwNewMist(s))), ".")],
    `Wird der Preis größer oder kleiner? Was machst du dann mit ${em(W)}?`,
    `${gT} ${down ? "−" : "+"} ${em(W)} = ${em(nw)}.`,
    `Der neue Preis ist ${down ? "kleiner" : "größer"} als ${gT}. Rechnest du plus oder minus?`,
  ), [
    wl("Neuer Preis", down ? "Beim Rabatt wird die Änderung vom alten Preis abgezogen." : "Bei einer Erhöhung wird die Änderung zum alten Preis addiert.", { calc: [`${gT} ${down ? "−" : "+"} ${em(W)} = ${em(nw)}`] }),
    wl("Antwort", s.ans(em(nw))),
  ]);
}

export function neuerWertDreisatz(level: Level, rng: Rng): Draft {
  const s = nwScenario(level, rng);
  const { G, p, W, nw, pNew, down } = s;
  const one = G / 100;
  const gT = em(G);
  const r0: DsRow = { left: ["100 %"], right: [gT] };
  const r1: DsRow = { left: ["1 %"], right: [em(one)], op: [": 100"] };
  if (level === 1) {
    const full = (rows: 2 | 3) => dreisatz(DS, [r0, r1, ...(rows === 3 ? [{ left: [pc(p)], right: [em(W)], op: [`· ${nf(p)}`] }] : [])]);
    const wMist = [m(one, `Das ist der Wert für 1 %. Rechne noch mal ${nf(p)}.`), m(nw, "Das ist der neue Preis. Gesucht ist erst die Änderung."), m(Math.round(G / p), `Du hast durch ${nf(p)} geteilt. Rechne den Wert für 1 % mal ${nf(p)}.`)];
    return {
      context: "neuer-wert-ds: " + s.key,
      intro: [text(s.intro)],
      steps: [
        wk(step(
          `${down ? "Um wie viel Euro wird der Preis gesenkt?" : "Um wie viel Euro steigt der Preis?"} Ergänze das Dreisatz-Schema.`,
          [dreisatz(DS, [r0, { left: ["1 %"], right: [eg(one, at(1, nwOneMist(G)))], op: [": 100"] }, { left: [pc(p)], right: [eg(W, at(2, wMist))], op: [`· ${nf(p)}`] }])],
          `Der alte Preis ${gT} entspricht 100 %. Wie kommst du von 100 % auf 1 % und dann auf ${pc(p)}?`,
          `1 % von ${gT} sind ${em(one)}. Dann sind ${pc(p)} gleich ${em(one)} · ${nf(p)} = ${em(W)}.`,
          `Wie viel ist 1 % von ${gT}? Welche Zahl gehört dann in die letzte Zeile?`,
        ), [
          wl("Gegeben und gesucht", `Der alte Preis ist der Grundwert G und entspricht 100 %. Gesucht ist ${down ? "der Rabatt" : "die Erhöhung"}, also die Änderung W.`, { calc: [`G = ${gT}`, `p % = ${pc(p)}`] }),
          wl("Auf 1 % rechnen", "Von 100 % auf 1 % teilst du durch 100. Was du links rechnest, rechnest du auch rechts.", { calc: [`${gT} : 100 = ${em(one)}`], show: [full(2)] }),
          wl(`Auf ${pc(p)} rechnen`, `Von 1 % auf ${pc(p)} nimmst du mal ${nf(p)}. Auch das rechnest du links und rechts.`, { calc: [`${em(one)} · ${nf(p)} = ${em(W)}`], show: [full(3)] }),
        ]),
        nwNewPriceStep(s),
      ],
    };
  }
  const pm = nwPctMist(s);
  const tbl = dreisatz(DS, [r0, r1, { left: [pc(pNew)], right: [em(nw)], op: [`· ${pNew}`] }]);
  return {
    context: "neuer-wert-ds: " + s.key,
    intro: [text(s.intro)],
    steps: [wk(step(
      `${s.q} Rechne mit dem Dreisatz.`,
      [text(`100 % ${down ? "−" : "+"} ${s.p} % = `, ng(pNew, at(1, pm), "%", 3)), dreisatz(DS, [r0, { left: ["1 %"], right: [eg(one, at(2, nwOneMist(G)))], op: [": 100"] }, { left: [pc(pNew)], right: [eg(nw, at(2, nwNewMist(s)))], op: [`· ${pNew}`] }])],
      `Wird ${s.nNom} kleiner oder größer als der ${s.gName} ${gT}? Was heißt das für die 100 %?`,
      `${s.nNom.charAt(0).toUpperCase() + s.nNom.slice(1)} entspricht ${pNew} %. 1 % sind ${em(one)}, also sind ${pNew} % gleich ${em(nw)}.`,
      `Wie kommst du von 100 % und ${s.p} % zum neuen Prozentsatz? Mit ihm rechnest du dann im Dreisatz weiter.`,
    ), [
      wl("Gegeben und gesucht", `Der ${s.gName} ist der Grundwert G und entspricht 100 %. Gesucht ist der ${s.nName}.`, { calc: [`G = ${gT}`, `p % = ${pc(s.p)}`] }),
      wl("Neuer Prozentsatz", down ? "Der Preis wird kleiner. Die Änderung wird von den 100 % abgezogen." : "Der Preis wird größer. Die Änderung kommt zu den 100 % dazu.", { calc: [`100 % ${down ? "−" : "+"} ${s.p} % = ${pNew} %`] }),
      wl("Dreisatz", `Rechne von 100 % auf 1 % und dann auf ${pNew} %. Links und rechts rechnest du gleich.`, { calc: [`${gT} : 100 = ${em(one)}`, `${em(one)} · ${pNew} = ${em(nw)}`], show: [tbl] }),
      wl("Antwort", s.ans(em(nw))),
    ])],
  };
}

export function neuerWertFormel(level: Level, rng: Rng): Draft {
  const s = nwScenario(level, rng);
  const { G, p, W, nw, pNew, down } = s;
  const gE = G / 100;
  const gT = em(G);
  const BSP: Content[] = [text("Beispiel mit anderen Zahlen"), { t: "math", tex: "W = \\frac{50\\,\\text{kg} \\cdot 10}{100}" }];
  if (level === 1) {
    const Z = gE * p;
    const kopf = formelKopf("Formel für den Prozentwert", F_W, "W ist die Änderung. G ist der alte Preis, er entspricht 100 %. p ist die Zahl vor dem Prozentzeichen, ohne %.");
    const slotG = ng(gE, at(1, [m(p, "Das ist der Prozentsatz p. Im Zähler steht zuerst G, der alte Preis.")]), "€", 3);
    const slotP = ng(p, at(1, [m(gE, "Das ist G, der alte Preis. Hier steht der Prozentsatz p."), m(100, "Die 100 steht schon im Nenner. Hier steht die Zahl vor dem Prozentzeichen.")]), undefined, 3);
    const slotZ = ng(Z, at(0, [m(gE + p, "Im Zähler wird multipliziert, nicht addiert."), m(W / 100, "Das ist schon durch 100 geteilt. Im Zähler steht G · p.")]), "€", 3);
    const slotW = eg(W, at(1, [m(Z * 100, "Du hast vergessen, den Zähler durch 100 zu teilen."), m(G, "Das ist G. Teile den Zähler durch 100."), m(W * 10, "Du hast durch 10 geteilt. Im Nenner steht 100."), m(nw, "Das ist der neue Preis. Gesucht ist erst die Änderung W.")]));
    return {
      context: "neuer-wert-formel: " + s.key,
      intro: [text(s.intro), ...kopf],
      steps: [
        wk(step(
          "Setze G und p in die Formel ein.",
          [fm("W = \\frac{\\slot{0} \\cdot \\slot{1}}{100}", [slotG, slotP])],
          `Der alte Preis ${gT} ist G. Welche Zahl ist p, und wo stehen beide im Bruch?`,
          `Im Zähler stehen G = ${gT} und p = ${nf(p)}, im Nenner 100.`,
          "In welchem Teil des Bruchs steht G, und wo steht p?",
        ), [
          wl("Gegeben und gesucht", `Der alte Preis ist G und entspricht 100 %. Gesucht ist ${down ? "der Rabatt" : "die Erhöhung"}, also die Änderung W.`, { calc: [`G = ${gT}`, `p % = ${pc(p)}`] }),
          wl("Formel einsetzen", `Du setzt G = ${gT} und p = ${nf(p)} ein. Der Nenner bleibt 100.`, { math: `W = \\frac{${tE(G)} \\cdot ${tn(p)}}{100}` }),
        ], BSP),
        wk(step(
          "Rechne die Änderung W aus.",
          [fm(`W = \\frac{${tE(G)} \\cdot ${tn(p)}}{100} = \\frac{\\slot{0}}{100} = \\slot{1}`, [slotZ, slotW])],
          `Welche Zahl steht im Zähler, wenn du ${nf(gE)} und ${nf(p)} verbindest? Was machst du danach?`,
          `${nf(gE)} · ${nf(p)} = ${nf(Z)}, dann ${nf(Z)} : 100 = ${em(W).replace(/\s€$/, "")}. Die Änderung ist ${em(W)}.`,
          "Rechne zuerst den Zähler. Welche Rechenart steht zwischen G und p?",
        ), [
          wl("Zähler ausrechnen", "Du rechnest zuerst G mal p.", { calc: [`${gT} · ${nf(p)} = ${em(G * p)}`] }),
          wl("Durch 100 teilen", `Du teilst den Zähler durch 100. Das ist die Änderung W.`, { math: `W = \\frac{${tE(G * p)}}{100} = ${tE(W)}` }),
        ], BSP),
        nwNewPriceStep(s),
      ],
    };
  }
  const kopf = formelKopf("Formel für den Prozentwert", F_W, "W ist der Prozentwert, G ist der Grundwert (100 %). p ist die Zahl vor dem Prozentzeichen, ohne %.");
  const Z = gE * pNew;
  const pm = nwPctMist(s);
  const slotG = ng(gE, at(2, [m(nw / 100, `Das ist ${s.nNom}. G ist der ${s.gName}, er entspricht 100 %.`)]), "€", 3);
  const pLine = text(`100 % ${down ? "−" : "+"} ${s.p} % = `, ng(pNew, at(1, pm), "%", 3));
  const slotW = eg(nw, at(3, nwNewMist(s)));
  const slotZ = ng(Z, at(3, [m(gE + pNew, "Im Zähler wird multipliziert, nicht addiert."), m(nw / 100, "Das ist schon das Ergebnis. Im Zähler steht G · p.")]), "€", 3);
  const chain = fm(`W = \\frac{\\slot{0} \\cdot ${pNew}}{100} = \\frac{\\slot{1}}{100} = \\slot{2}`, [slotG, slotZ, slotW]);
  const worked: WorkedLine[] = [
    wl("Gegeben und gesucht", `Der ${s.gName} ist der Grundwert G und entspricht 100 %. Gesucht ist der ${s.nName}, also der Prozentwert W zum neuen Prozentsatz.`, { calc: [`G = ${gT}`, `p % = ${pc(s.p)}`] }),
    wl("Neuer Prozentsatz", down ? "Der Preis wird kleiner. Die Änderung wird von den 100 % abgezogen." : "Der Preis wird größer. Die Änderung kommt zu den 100 % dazu.", { calc: [`100 % ${down ? "−" : "+"} ${s.p} % = ${pNew} %`] }),
    wl("Formel einsetzen", `Du setzt G = ${gT} und p = ${pNew} ein. Der Nenner bleibt 100.`, { math: `W = \\frac{${tE(G)} \\cdot ${pNew}}{100}` }),
    wl("Ausrechnen", "Du rechnest zuerst G mal p und teilst dann durch 100.", { math: aligned(["W &= \\frac{G \\cdot p}{100}", `&= \\frac{${tE(G)} \\cdot ${pNew}}{100} = ${tE(nw)}`]) }),
    wl("Antwort", s.ans(em(nw))),
  ];
  return {
    context: "neuer-wert-formel: " + s.key,
    intro: [text(s.intro), ...kopf],
    steps: [wk(step(
      `${s.q} Setze in die Formel ein und rechne aus.`,
      [pLine, chain],
      `Wird ${s.nNom} kleiner oder größer als der ${s.gName} ${gT}? Was heißt das für die 100 %?`,
      `${s.nNom.charAt(0).toUpperCase() + s.nNom.slice(1)} entspricht ${pNew} %. W = ${nf(gE)} · ${pNew} : 100 = ${em(nw).replace(/\s€$/, "")}, also ${em(nw)}.`,
      `Wie kommst du von 100 % und ${s.p} % zum neuen Prozentsatz? Er ist dein p.`,
    ), worked, BSP)],
  };
}

// ===========================================================================
// pveraend-prozentsatz-dreisatz / -formel
// ===========================================================================

interface PsSc {
  key: string;
  isE: boolean;
  un: string;
  one: string;
  G: number;
  nw: number;
  p: number;
  d: number;
  intro: string;
  what: string;
  vStr: string;
  shown: number;
  /** Anzahl bzw. Geld als Text (Geld aus Cent), im Nominativ und im Dativ */
  qs: (v: number) => string;
  qd: (v: number) => string;
  /** Wert für Lücken und TeX: Euro statt Cent, sonst unverändert */
  U: (v: number) => number;
}

function psScenario(level: Level, rng: Rng): PsSc {
  const c = pick(rng, CH_CTX);
  const up = c.upOnly || rng() < 0.55;
  const pMaxHere = up ? c.pMax : Math.min(c.pMax, c.key === "freibad" ? 20 : c.pMax);
  let G: number;
  let nw: number;
  let p: number;
  if (level === 3) {
    ({ G, nw } = draw(() => {
      const g = c.G[0] + c.G[2] * randInt(rng, 0, Math.floor((c.G[1] - c.G[0]) / c.G[2]));
      const d0 = randInt(rng, Math.max(1, Math.round(g * 0.03)), Math.round((g * pMaxHere) / 100));
      const d = c.u === "€" ? Math.max(10, Math.round(d0 / 10) * 10) : d0;
      return { G: g, nw: up ? g + d : g - d };
    }, (x) => x.G !== 100 && !maxDec((Math.abs(x.nw - x.G) * 100) / x.G, 1) && (Math.abs(x.nw - x.G) * 100) / x.G <= pMaxHere + 1e-9));
    p = (Math.abs(nw - G) * 100) / G;
  } else {
    const ps = (level === 1 ? [5, 10, 20, 25, 50] : [4, 6, 8, 12, 15, 30, 40, 60, 75, 35, 2]).filter((x) => x <= pMaxHere);
    ({ G, p } = draw(() => ({ G: c.G[0] + c.G[2] * randInt(rng, 0, Math.floor((c.G[1] - c.G[0]) / c.G[2])), p: pick(rng, ps) }), (x) => isInt((x.G * x.p) / 100) && (level === 2 || x.G % 10 === 0) && (c.u !== "€" || ((x.G * x.p) / 100) % 5 === 0) && (c.u !== "€" || x.G % 100 === 0) && x.G !== 100 && (level !== 1 || isInt(r6(10000 / (c.u === "€" ? x.G / 100 : x.G))))));
    nw = up ? G + (G * p) / 100 : G - (G * p) / 100;
  }
  const isE = c.u === "€";
  const first = level === 1 ? "alt" : pick(rng, ["alt", "neu"] as const);
  const q = (v: number) => (isE ? eur(v) : fmt(v));
  return {
    key: "aenderung: " + c.key, isE, un: c.un, one: isE ? "1 €" : `1 ${c.one}`, G, nw, p, d: Math.abs(nw - G),
    intro: c.t(q(G), q(nw), first), what: c.what, vStr: up ? "gestiegen" : "gesunken",
    shown: level === 3 ? roundTo(p, 1) : r6(p),
    qs: (v) => (isE ? eur(v) : `${fmt(v)} ${c.un}`), qd: (v) => (isE ? eur(v) : `${fmt(v)} ${c.dat}`), U: (v) => (isE ? v / 100 : v),
  };
}

/** Fehlerhinweise für p % (Prozent), Stufe 3 auch mit Rundungshinweisen */
function psPctMist(s: PsSc, level: Level, row: number, roundRow = row): Mistake[] {
  const { G, nw, p, d } = s;
  const wrongBase = r6((d * 100) / nw);
  const newPct = r6((nw * 100) / G);
  const NEWMSG = level === 3 ? "Das ist der neue Prozentsatz, nicht die Änderung." : `Das ist der neue Prozentsatz ${pc(newPct)}. Gefragt ist die Änderung.`;
  const baseMsg = `Du hast den neuen Wert als Grundwert genommen. Der alte Wert vor der Änderung entspricht 100 %.`;
  const r3 = (v: number) => (level === 3 ? roundTo(v, 1) : v);
  const rnd = (xs: Mistake[]) => xs.map((x) => ({ ...x, row: roundRow }));
  return [
    ...rnd(level === 3 ? [m(Math.round(p), "Du hast auf ganze Zahlen gerundet. Runde auf Zehntel, also eine Stelle hinter dem Komma."), m(r6(Math.floor(p * 10) / 10), "Beim Runden auf Zehntel schaust du auf die Hundertstel. Ab 5 wird aufgerundet."), { ...m(r6(p), "Richtig gerechnet. Runde noch auf Zehntel."), remark: true }, { ...m(roundTo(p, 2), "Richtig gerechnet. Runde noch auf Zehntel."), remark: true }] : []),
    ...[
      m(r3(wrongBase), baseMsg),
      ...(level === 3 && !maxDec(wrongBase, 1) ? [m(r6(wrongBase), baseMsg)] : []),
      m(r3(newPct), NEWMSG),
      m(s.U(d), s.isE ? "Das ist die Änderung in Euro. Wie viel Prozent vom alten Preis ist das?" : "Das ist die Änderung als Anzahl. Wie viel Prozent vom alten Wert ist das?"),
    ].map((x) => ({ ...x, row })),
  ];
}

/** Fehlerhinweise für die Änderung W (in Einheiten des Szenarios) */
function psChangeMist(s: PsSc): Mistake[] {
  const { G, nw } = s;
  return [
    m(nw, `Das ist der neue Wert. Gesucht ist die Änderung, also der Unterschied zu ${s.qd(G)}.`),
    m(G, "Das ist der alte Wert. Gesucht ist die Änderung, also der Unterschied zwischen altem und neuem Wert."),
    m(G + nw, "Du hast addiert. Die Änderung ist der Unterschied, du rechnest minus."),
  ];
}

const psQuestion = (s: PsSc, level: Level) => `Um wie viel Prozent ist ${s.what} ${s.vStr}?${level === 3 ? " Runde auf Zehntel." : ""}`;
const psChangeQuestion = (s: PsSc) => (s.isE ? `Um wie viel Euro hat sich ${s.what} geändert?` : `Um wie viele ${s.un} hat sich ${s.what} geändert?`);
const psAnswer = (s: PsSc, level: Level) => `${s.what.charAt(0).toUpperCase() + s.what.slice(1)} ist um ${level === 3 ? "etwa " : ""}${pc(s.shown)} ${s.vStr}.`;

/** Zeile „Gegeben und gesucht“ und „Änderung“ im Lösungsweg */
function psGivenLines(s: PsSc): WorkedLine[] {
  const hi = Math.max(s.G, s.nw);
  const lo = Math.min(s.G, s.nw);
  return [
    wl("Gegeben und gesucht", "Der alte Wert ist der Grundwert G und entspricht 100 %. Die Änderung W ist der Unterschied zum neuen Wert. Gesucht ist p %.", { calc: [`G = ${s.qs(s.G)}`] }),
    wl("Änderung", "Die Änderung ist der Unterschied zwischen altem und neuem Wert. Du rechnest groß minus klein.", { calc: [`W = ${s.qs(hi)} − ${s.qs(lo)} = ${s.qs(s.d)}`] }),
  ];
}

/** Änderungs-Schritt (Stufe 1, beide Verfahren) */
function psChangeStep(s: PsSc): Step {
  const { G, nw, d } = s;
  const hi = Math.max(G, nw);
  const lo = Math.min(G, nw);
  const gap = s.isE ? eg(d, at(1, psChangeMist(s))) : ng(d, at(1, psChangeMist(s)));
  return wk(step(
    psChangeQuestion(s),
    [text("Die Änderung beträgt ", gap, ".")],
    `Der alte Wert ist ${s.qs(G)}, der neue ${s.qs(nw)}. Wie groß ist der Unterschied?`,
    `${s.qs(hi)} − ${s.qs(lo)} = ${s.qs(d)}.`,
    "Der Unterschied ist die Änderung. Rechnest du plus oder minus?",
  ), psGivenLines(s).slice(0, 2));
}

export function veraendProzentsatzDreisatz(level: Level, rng: Rng): Draft {
  const s = psScenario(level, rng);
  const { G, p, d, shown } = s;
  const gv = s.U(G);
  const dv = s.U(d);
  const r0: DsRow = { left: [s.qs(G)], right: ["100 %"] };
  const oneP = r6(100 / gv);
  const oneRight = maxDec(oneP, 3) ? `${nf(oneP)} %` : `100 % : ${nf(gv)}`;
  const approx = level === 3;
  const p3 = nf(roundTo(p, 3));
  const lastP = approx ? `≈ ${p3} %` : pc(p);
  if (level === 1) {
    const oneGapMist = at(1, [m(gv, `${s.one} ist nur ein kleiner Teil von ${s.qd(G)}. Du teilst 100 % durch ${nf(gv)}.`)]);
    const lastMist = at(0, [m(r6(100 - p), "Das ist der Rest bis 100 %. Gesucht sind die Prozent der Änderung."), ...psPctMist(s, level, 0)]);
    return {
      context: "prozentsatz-ds: " + s.key,
      intro: [text(`${s.intro} ${psQuestion(s, level)}`)],
      steps: [
        psChangeStep(s),
        wk(step(
          `Wie viel Prozent ist ${s.one} vom alten Wert? Ergänze die Zeile.`,
          [dreisatz(DSW, [r0, { left: [s.one], right: [ng(oneP, oneGapMist, "%")], op: [": ", ng(gv, at(1, [m(100, `Links stehen ${s.qs(G)}. Um auf ${s.one} zu kommen, teilst du durch ${nf(gv)}.`)]), undefined, 3)] }])],
          `Wie kommst du von ${s.qd(G)} auf ${s.one}, und was machst du dann bei 100 %?`,
          `Du teilst 100 % durch ${nf(gv)}. Dann weißt du, wie viel Prozent ${s.one} ist.`,
          `Durch welche Zahl musst du ${s.qs(G)} teilen, damit ${s.one} bleibt? Dasselbe machst du bei 100 %.`,
        ), [
          wl("Gegeben und gesucht", `Der alte Wert ${s.qs(G)} entspricht 100 %. Gesucht ist, wie viel Prozent die Änderung ${s.qs(d)} sind.`),
          wl(`Auf ${s.one} kommen`, `Du teilst ${s.qs(G)} durch ${nf(gv)}. Dasselbe machst du bei 100 %.`, { calc: [`100 % : ${nf(gv)} = ${pc(oneP)}`], show: [dreisatz(DSW, [r0, { left: [s.one], right: [pc(oneP)], op: [`: ${nf(gv)}`] }])] }),
        ]),
        wk(step(
          `Rechne jetzt auf die Änderung ${s.qs(d)} hoch.`,
          [dreisatz(DSW, [r0, { left: [s.one], right: [pc(oneP)], op: [`: ${nf(gv)}`] }, { left: [s.qs(d)], right: [ng(p, lastMist, "%")], op: [`· ${nf(dv)}`] }])],
          `Wie kommst du von ${s.one} auf ${s.qs(d)}? Dasselbe machst du bei ${pc(oneP)}.`,
          `Du multiplizierst ${pc(oneP)} mit ${nf(dv)}. Das ergibt ${pc(p)}.`,
          `Mit welcher Zahl musst du ${s.one} malnehmen, um ${s.qs(d)} zu erhalten?`,
        ), [
          wl(`Auf ${s.qs(d)} hochrechnen`, `Von ${s.one} kommst du mit mal ${nf(dv)} auf ${s.qs(d)}. Dasselbe machst du bei ${pc(oneP)}.`, { calc: [`${pc(oneP)} · ${nf(dv)} = ${pc(p)}`], show: [dreisatz(DSW, [r0, { left: [s.one], right: [pc(oneP)], op: [`: ${nf(gv)}`] }, { left: [s.qs(d)], right: [pc(p)], op: [`· ${nf(dv)}`] }])] }),
          wl("Antwort", psAnswer(s, level)),
        ]),
      ],
    };
  }
  const d2 = Math.floor(r6(p * 100)) % 10;
  const tbl = dreisatz(DSW, [r0, { left: [s.one], right: [oneRight], op: [`: ${nf(gv)}`] }, { left: [s.qs(d)], right: [lastP], op: [`· ${nf(dv)}`] }]);
  const worked: WorkedLine[] = [
    ...psGivenLines(s),
    wl("Dreisatz", `Du gehst von ${s.qd(G)} auf ${s.one} und dann auf ${s.qs(d)}. Links und rechts rechnest du gleich.${approx ? " Du rechnest mit dem Taschenrechner und rundest auf Zehntel." : " Hier rechnest du zuerst mal die Änderung und dann durch den alten Wert, das ist leichter."}`, {
      calc: approx ? [`100 % : ${nf(gv)} · ${nf(dv)} = ${p3} %`] : [`100 % · ${nf(dv)} = ${nf(r6(100 * dv))} %`, `${nf(r6(100 * dv))} % : ${nf(gv)} = ${pc(p)}`],
      show: [tbl],
    }),
    ...(approx ? [wl("Auf Zehntel runden", `Die zweite Stelle hinter dem Komma ist eine ${d2}. ${d2 >= 5 ? "Ab 5 wird aufgerundet." : "Bei 0 bis 4 wird abgerundet."}`, { calc: [`${p3} % ≈ ${pc(shown)}`] })] : []),
    wl("Antwort", psAnswer(s, level)),
  ];
  const lastGap = approx ? ngap(shown, "%", clean(shown, psPctMist(s, level, 2, 3))) : ng(p, psPctMist(s, level, 2), "%");
  return {
    context: "prozentsatz-ds: " + s.key,
    intro: [text(s.intro)],
    steps: [wk(step(
      approx ? `${psQuestion(s, level)} Rechne mit dem Dreisatz und dem Taschenrechner.` : `${psQuestion(s, level)} Ergänze das Dreisatz-Schema.`,
      [dreisatz(DSW, [r0, { left: [s.one], right: [oneRight], op: [`: ${nf(gv)}`] }, { left: ["Änderung"], right: approx ? ["≈ ", lastGap] : [lastGap], op: ["· ", ng(dv, at(1, psChangeMist(s).map((x) => ({ ...x, value: s.U(x.value) }))), undefined, 3)] }])],
      `Der alte Wert ${s.qs(G)} entspricht 100 %. Wie groß ist die Änderung, und wie viel Prozent sind das?`,
      `Die Änderung ist ${s.qs(d)}. Das sind ${approx ? "etwa " : ""}${pc(shown)} von ${s.qd(G)}.`,
      "Berechne zuerst den Unterschied zwischen altem und neuem Wert. Er steht in der letzten Zeile.",
    ), worked)],
  };
}

export function veraendProzentsatzFormel(level: Level, rng: Rng): Draft {
  const s = psScenario(level, rng);
  const { G, nw, p, d, shown } = s;
  const gv = s.U(G);
  const dv = s.U(d);
  const approx = level === 3;
  const BSP: Content[] = [text("Beispiel mit anderen Zahlen"), { t: "math", tex: "p = \\frac{9}{12} \\cdot 100" }];
  const kopf = formelKopf("Formel für den Prozentsatz", F_P, "W ist die Änderung, G ist der alte Wert. p ist der Prozentsatz der Änderung.");
  const tq = (v: number) => (s.isE ? tE(v) : `${tn(v)}\\,\\text{${s.un}}`);
  const num = (c: number) => (s.isE ? em(c).replace(/\s€$/, "") : fmt(c));
  const dN = num(d);
  const gN = num(G);
  const tqW = tq(d);
  const tqG = tq(G);
  const wSlot = (row: number, withChange: boolean) => (s.isE ? eg(d, at(row, withChange ? psChangeMist(s) : [m(G, "Oben steht W, der Teil. Das Ganze G gehört nach unten."), m(nw, "Das ist der neue Wert. Oben steht die Änderung W.")]), 4) : ng(d, at(row, withChange ? psChangeMist(s) : [m(G, "Oben steht W, der Teil. Das Ganze G gehört nach unten."), m(nw, "Das ist der neue Wert. Oben steht die Änderung W.")]), undefined, 4));
  const gSlot = (row: number) => (s.isE ? eg(G, at(row, [m(d, "Unten steht G, das Ganze. W gehört nach oben."), m(nw, "Das ist der neue Wert. Grundwert ist der alte Wert vor der Änderung.")]), 4) : ng(G, at(row, [m(d, "Unten steht G, das Ganze. W gehört nach oben."), m(nw, "Das ist der neue Wert. Grundwert ist der alte Wert vor der Änderung.")]), undefined, 4));
  const quot = r6(dv / gv);
  const quotSlot = (row: number) => ng(quot, at(row, [m(r6(gv / dv), "Du hast G durch W geteilt. Der Teil W kommt nach oben, das Ganze G nach unten."), m(p, "Das ist schon das Ergebnis nach mal 100. Hier steht erst W durch G.")]), undefined, 4);
  const hi = Math.max(G, nw);
  const lo = Math.min(G, nw);
  const eingesetzt = `p = \\frac{${tqW}}{${tqG}} \\cdot 100`;
  const ausrechnen = approx
    ? aligned([`p &= \\frac{${tqW}}{${tqG}} \\cdot 100`, `&\\approx ${alsoPct(tn(roundTo(p, 3)))}`])
    : aligned([`p &= \\frac{${tqW}}{${tqG}} \\cdot 100`, `&= ${tn(quot)} \\cdot 100 = ${alsoPct(tn(p))}`]);
  if (level === 1) {
    return {
      context: "prozentsatz-formel: " + s.key,
      intro: [text(`${s.intro} ${psQuestion(s, level)}`), ...kopf],
      steps: [
        psChangeStep(s),
        wk(step(
          "Setze W und G in die Formel ein.",
          [fm("p = \\frac{\\slot{0}}{\\slot{1}} \\cdot 100", [wSlot(1, false), gSlot(1)])],
          `Im Bruch steht W über G. Welche der Zahlen ${dN} und ${gN} gehört nach oben?`,
          `Oben steht W (${dN}), unten G (${gN}). Dahinter steht mal 100.`,
          "Im Zähler steht die Änderung W, im Nenner der alte Wert G. Welche deiner Zahlen gehört wohin?",
        ), [
          wl("Formel", "Das ist die Formel für den Prozentsatz.", { math: F_P }),
          wl("Eingesetzt", "Du setzt W oben und G unten in den Bruch ein.", { math: eingesetzt }),
        ], BSP),
        wk(step(
          "Rechne aus.",
          [fm(`${eingesetzt} = \\slot{0} \\cdot 100 = \\slot{1}`, [quotSlot(0), ng(p, psPctMist(s, level, 0), "%", 4)])],
          `Wie rechnest du ${dN} : ${gN} · 100 aus? Was kommt zuerst, was danach?`,
          `Du teilst ${dN} durch ${gN} und nimmst das Ergebnis mal 100. Das sind ${pc(p)}.`,
          "Rechne zuerst den Bruch aus. Was machst du dann mit dem Ergebnis?",
        ), [
          wl("Ausrechnen", "Erst teilst du W durch G, dann nimmst du mal 100.", { math: ausrechnen }),
          wl("Antwort", psAnswer(s, level)),
        ], BSP),
      ],
    };
  }
  const chain = approx
    ? fm("p = \\frac{\\slot{0}}{\\slot{1}} \\cdot 100 \\approx \\slot{2}", [wSlot(1, true), gSlot(2), ngap(shown, "%", clean(shown, psPctMist(s, level, 3, 4)), 4)])
    : fm("p = \\frac{\\slot{0}}{\\slot{1}} \\cdot 100 = \\slot{2} \\cdot 100 = \\slot{3}", [wSlot(1, true), gSlot(2), quotSlot(3), ng(p, psPctMist(s, level, 3), "%", 4)]);
  const d2 = Math.floor(r6(p * 100)) % 10;
  const worked: WorkedLine[] = [
    wl("Gegeben und gesucht", "Der alte Wert ist der Grundwert G und entspricht 100 %. Die Änderung W ist der Unterschied zum neuen Wert. Gesucht ist p %.", { calc: [`G = ${s.qs(G)}`] }),
    wl("Änderung", "Die Änderung ist der Unterschied zwischen altem und neuem Wert. Du rechnest groß minus klein.", { calc: [`W = ${s.qs(hi)} − ${s.qs(lo)} = ${s.qs(d)}`] }),
    wl("Formel einsetzen", "Du setzt W oben und G unten in den Bruch ein.", { math: eingesetzt }),
    wl("Ausrechnen", approx ? "Du teilst W durch G, nimmst mal 100 und rundest auf Zehntel." : "Erst teilst du W durch G, dann nimmst du mal 100.", { math: ausrechnen }),
    ...(approx ? [wl("Auf Zehntel runden", `Die zweite Stelle hinter dem Komma ist eine ${d2}. ${d2 >= 5 ? "Ab 5 wird aufgerundet." : "Bei 0 bis 4 wird abgerundet."}`, { calc: [`${nf(roundTo(p, 3))} % ≈ ${pc(shown)}`] })] : []),
    wl("Antwort", psAnswer(s, level)),
  ];
  return {
    context: "prozentsatz-formel: " + s.key,
    intro: [text(s.intro), ...kopf],
    steps: [wk(step(
      approx ? `${psQuestion(s, level)} Berechne zuerst die Änderung W. Setze dann in die Formel ein und rechne mit dem Taschenrechner.` : `${psQuestion(s, level)} Berechne zuerst die Änderung W. Setze dann in die Formel ein und rechne aus.`,
      [chain],
      `Der alte Wert ${s.qs(G)} ist G. Wie groß ist die Änderung W, und wie setzt du beide in den Bruch ein?`,
      `Die Änderung ist ${s.qs(d)}. Das sind ${approx ? "etwa " : ""}${pc(shown)} von ${s.qd(G)}.`,
      "Berechne zuerst den Unterschied zwischen altem und neuem Wert. Er gehört in den Zähler.",
    ), worked, BSP)],
  };
}

// ===========================================================================
// pveraend-ursprungswert-dreisatz / -formel
// ===========================================================================

interface UrSc {
  key: string;
  isE: boolean;
  un: string;
  /** neuer Prozentsatz (z. B. 70 bei „um 30 % gesenkt“, 102,4 bei „um 2,4 % gestiegen“) */
  f: number;
  /** Änderung in Prozent (bei Stufe 1: 100 − f) */
  p: number;
  down: boolean;
  /** Stufe 1: „auf f % gesenkt“ ohne Rechnung 100 % − p % */
  direct: boolean;
  G: number;
  nw: number;
  intro: string;
  q: string;
  ans: (g: string) => string;
  /** Grundwert und neuer Wert als Wörter für Erklärungen */
  gName: string;
  nName: string;
  qs: (v: number) => string;
  U: (v: number) => number;
}

function urScenario(level: Level, rng: Rng): UrSc {
  const money = (G: number, nw: number) => ({ isE: true, un: "€", G, nw, qs: (v: number) => eur(v), U: (v: number) => v / 100 });
  if (level === 1) {
    const keep = pick(rng, [50, 60, 75, 80, 90]);
    const it = pick(rng, SALE_ITEMS);
    const G = draw(() => randInt(rng, Math.ceil(it.min / 10), Math.floor(it.max / 10)) * 1000, (g) => g !== 10000 && g !== keep * 100 && (g * keep) / 100 !== 10000);
    const nw = (G * keep) / 100;
    return {
      key: "auf: " + it.key, f: keep, p: 100 - keep, down: true, direct: true, ...money(G, nw), gName: "alte Preis", nName: "neue Preis",
      intro: `${it.name} wurde im Schlussverkauf auf ${keep} % des alten Preises gesenkt. Jetzt kostet ${it.pr} ${eur(nw)}.`,
      q: `Wie viel hat ${it.nom} vorher gekostet?`, ans: (g) => `Der alte Preis war ${g}.`,
    };
  }
  if (level === 2) {
    const it = pick(rng, SALE_ITEMS);
    const down = rng() < 0.75;
    const p = pick(rng, down ? [10, 20, 25, 30, 35, 40, 15] : [10, 20, 25, 5, 15]);
    const f = down ? 100 - p : 100 + p;
    const G = draw(() => randInt(rng, Math.ceil(it.min / 10), Math.floor(it.max / 10)) * 1000, (g) => g !== 10000 && g !== p * 100 && g !== f * 100 && (g * f) / 100 !== 10000 && isInt((g * f) / 100));
    const nw = (G * f) / 100;
    return {
      key: (down ? "um-gesenkt: " : "um-erhoeht: ") + it.key, f, p, down, direct: false, ...money(G, nw), gName: "alte Preis", nName: "neue Preis",
      intro: down ? `${it.name} wurde um ${p} % reduziert und kostet jetzt ${eur(nw)}.` : `Der Hersteller hat den Preis um ${p} % erhöht. ${it.name} kostet jetzt ${eur(nw)}.`,
      q: "Berechne den ursprünglichen Preis.", ans: (g) => `Der alte Preis war ${g}.`,
    };
  }
  if (rng() < 0.6) {
    const vat = pick(rng, [19, 19, 7]);
    const item = vat === 19 ? pick(rng, ["ein Tablet", "eine Gitarre", "ein Fahrradhelm", "ein Smartwatch-Armband", "ein Schreibtischstuhl"]) : pick(rng, ["ein Buch", "ein Sack Kartoffeln", "eine Zeitschrift im Jahresabo", "ein Kinderbuch"]);
    const net = draw(() => randInt(rng, vat === 19 ? 20 : 5, vat === 19 ? 400 : 60) * 100, (n) => n !== 10000 && n !== vat * 100);
    const f = 100 + vat;
    const gross = (net * f) / 100;
    return {
      key: "netto: " + vat, f, p: vat, down: false, direct: false, ...money(net, gross), gName: "Nettopreis", nName: "Bruttopreis",
      intro: `Im Laden kostet ${item} ${eur(gross)}. Das ist der Bruttopreis, er enthält ${vat} % Mehrwertsteuer.`,
      q: "Wie hoch ist der Preis ohne Mehrwertsteuer (Nettopreis)?", ans: (g) => `Der Nettopreis ist ${g}.`,
    };
  }
  const c = pick(rng, [
    { key: "einwohner", un: "Einwohner", t: (p: string, n: string) => `Die Einwohnerzahl einer Stadt ist um ${p} auf ${n} gestiegen.`, q: "Wie viele Einwohner hatte die Stadt vorher?", ans: (g: string) => `Die Stadt hatte vorher ${g} Einwohner.` },
    { key: "besucher", un: "Besucher", t: (p: string, n: string) => `Die Zahl der Besucher im Zoo ist um ${p} auf ${n} gestiegen.`, q: "Wie viele Besucher waren es vorher?", ans: (g: string) => `Es waren vorher ${g} Besucher.` },
    { key: "mitglieder", un: "Mitglieder", t: (p: string, n: string) => `Die Mitgliederzahl eines Sportvereins ist um ${p} auf ${n} gestiegen.`, q: "Wie viele Mitglieder waren es vorher?", ans: (g: string) => `Der Verein hatte vorher ${g} Mitglieder.` },
  ]);
  const pt = pick(rng, [24, 16, 32, 48, 8, 12, 25, 36, 64]); // Zehntel-Prozent
  const { G } = draw(() => ({ G: randInt(rng, 4, 400) * 125 }), (x) => isInt((x.G * (1000 + pt)) / 1000) && x.G >= 1000 && x.G % 100 === 0);
  const nw = (G * (1000 + pt)) / 1000;
  const p = pt / 10;
  return {
    key: "steigerung: " + c.key, isE: false, un: c.un, f: r6(100 + p), p, down: false, direct: false, G, nw, gName: "alte Wert", nName: "neue Wert",
    intro: c.t(pc(p), fmt(nw)), q: c.q, ans: c.ans, qs: (v) => `${fmt(v)} ${c.un}`, U: (v) => v,
  };
}

/** Fehlerhinweise für den neuen Prozentsatz f (in Prozent), Stufen 2 und 3 */
function urPctMist(s: UrSc): Mistake[] {
  const way = s.down ? `100 % − ${nf(s.p)} %` : `100 % + ${nf(s.p)} %`;
  return [
    m(s.p, `Das ist die Änderung. Der neue Wert entspricht ${way}.`),
    m(r6(s.down ? 100 + s.p : 100 - s.p), s.down ? "Der Wert wurde kleiner. Es sind weniger als 100 %." : "Der Wert wurde größer. Es sind mehr als 100 %."),
  ];
}

/** Fehlerhinweise für den alten Wert G (in Einheiten des Szenarios) */
function urGMist(s: UrSc): Mistake[] {
  const { nw, p, f } = s;
  const how = s.down ? "addiert" : "abgezogen";
  return [
    m(Math.round(s.down ? (nw * (100 + p)) / 100 : (nw * (100 - p)) / 100), `Du hast ${nf(p)} % vom neuen Wert ${how}. Die ${nf(p)} % beziehen sich aber auf den alten Wert. Der neue Wert entspricht ${nf(f)} %.`),
    m(Math.round((nw * 100) / p), `Du hast durch ${nf(p)} geteilt. Teile durch den Prozentsatz, der zum neuen Wert gehört, also durch ${nf(f)}.`),
    m(nw, "Das ist der neue Wert. Gesucht ist der alte Wert, der 100 % entspricht."),
  ];
}

export function ursprungswertDreisatz(level: Level, rng: Rng): Draft {
  const s = urScenario(level, rng);
  const { G, nw, f, p, down, isE } = s;
  const one = G / 100;
  const sg = (v: number, mist: Mistake[] = [], w = 5) => (isE ? eg(v, mist, w) : ng(v, mist, undefined, w));
  const fT = nf(f);
  const nwT = s.qs(nw);
  const oneT = s.qs(one);
  const GT = s.qs(G);
  const GA = isE ? GT : fmt(G);
  const rf: DsRow = { left: [pc(f)], right: [nwT] };
  const rOne: DsRow = { left: ["1 %"], right: [oneT], op: [`: ${fT}`] };
  const rG: DsRow = { left: ["100 %"], right: [GT], op: ["· 100"] };
  if (level === 1) {
    const oneMist = at(1, [m(Math.round(nw / 100), `Links stehen ${fT} %, nicht 100 %. Teile durch ${fT}.`), m(nw * f, `Du hast mal ${fT} gerechnet. Von ${fT} % auf 1 % teilst du durch ${fT}.`)]);
    const gMist = at(0, [m(r6(one * 10), "Von 1 % auf 100 % nimmst du mal 100, nicht mal 10."), m(nw, "Das ist der neue Preis. Gesucht ist der alte Preis, der 100 % entspricht.")]);
    return {
      context: "ursprungswert-ds: " + s.key,
      intro: [text(s.intro)],
      steps: [
        wk(step(
          `Der neue Preis entspricht ${fT} % des alten Preises. Berechne mit dem Dreisatz zuerst 1 %.`,
          [dreisatz(DS, [rf, { left: ["1 %"], right: [sg(one, oneMist)], op: [": ", ng(f, at(1, [m(100, `Mit 100 kommst du von 1 % auf 100 %. Hier geht es von ${fT} % auf 1 %.`)]), undefined, 3)] }])],
          `Was musst du bei ${fT} % links machen, um auf 1 % zu kommen? Dasselbe tust du rechts.`,
          `${fT} % ≙ ${nwT}, also 1 % ≙ ${nwT} : ${fT} = ${oneT}.`,
          `${fT} % sind ${fT} gleiche Teile, ein Teil ist 1 %. Wie groß ist dann ein Teil von ${nwT}?`,
        ), [
          wl("Gegeben und gesucht", `Der alte Preis ist der Grundwert G und entspricht 100 %. Der neue Preis entspricht ${fT} %. Gesucht ist G.`, { calc: [`${fT} % ≙ ${nwT}`] }),
          wl(`Von ${fT} % auf 1 %`, `Du teilst links und rechts durch ${fT}. So kommst du von ${fT} % auf 1 %.`, { calc: [`${nwT} : ${fT} = ${oneT}`], show: [dreisatz(DS, [rf, rOne])] }),
        ]),
        wk(step(
          "Rechne jetzt von 1 % auf 100 %.",
          [dreisatz(DS, [rf, rOne, { left: ["100 %"], right: [sg(G, gMist)], op: ["· ", ng(100, at(0, [m(f, `Mit ${fT} kommst du von 1 % auf ${fT} %. Gesucht sind aber 100 %.`)]), undefined, 3)] }])],
          `Mit welcher Zahl kommst du von 1 % zu 100 %? Rechne rechts genauso mit ${oneT}.`,
          `${fT} % ≙ ${nwT}, 1 % ≙ ${oneT}, also 100 % ≙ ${GT}.`,
          `Du multiplizierst links und rechts mit derselben Zahl. Was ergibt ${oneT} mit dieser Zahl?`,
        ), [
          wl("Von 1 % auf 100 %", "Das Ganze sind 100 %, also 100-mal so viel wie 1 %. Du multiplizierst links und rechts mit 100.", { calc: [`${oneT} · 100 = ${GT}`], show: [dreisatz(DS, [rf, rOne, rG])] }),
          wl("Antwort", s.ans(GA)),
        ]),
      ],
    };
  }
  const pm = urPctMist(s);
  const oneMist = [m(Math.round(nw / p), `Du hast durch ${nf(p)} geteilt, die Änderung. Teile durch ${fT}, den Prozentsatz zum neuen Wert.`), m(Math.round(nw / 100), `Links stehen ${fT} %, nicht 100 %. Teile durch ${fT}.`), m(nw, `Das ist der Wert für ${fT} %. Für 1 % teilst du durch ${fT}.`)];
  const worked: WorkedLine[] = [
    wl("Gegeben und gesucht", `Der ${s.gName} ist der Grundwert G und entspricht 100 %. Der ${s.nName} ist der Prozentwert W. Gesucht ist G. ${down ? "Der Wert sank" : "Der Wert stieg"} um ${nf(p)} %.`, { calc: [`W = ${nwT}`] }),
    wl("Neuer Prozentsatz", down ? "Der Wert wurde kleiner. Die Änderung wurde von den 100 % abgezogen." : "Der Wert wurde größer. Die Änderung kam zu den 100 % dazu.", { calc: [`100 % ${down ? "−" : "+"} ${nf(p)} % = ${fT} %`, `${fT} % ≙ ${nwT}`] }),
    wl("Dreisatz", `Rechne von ${fT} % auf 1 % und dann auf 100 %. Links und rechts rechnest du gleich.${!isInt(f) ? ` Beim Teilen durch ${fT} hilft es, beide Zahlen mal 10 zu nehmen.` : ""}`, { calc: [`${nwT} : ${fT} = ${oneT}`, `${oneT} · 100 = ${GT}`], show: [dreisatz(DS, [rf, rOne, rG])] }),
    wl("Antwort", s.ans(GA)),
  ];
  return {
    context: "ursprungswert-ds: " + s.key,
    intro: [text(s.intro)],
    steps: [wk(step(
      level === 3 ? `${s.q} Rechne mit dem Dreisatz und dem Taschenrechner.` : `${s.q} Rechne mit dem Dreisatz.`,
      [text(`100 % ${down ? "−" : "+"} ${nf(p)} % = `, ng(f, at(1, pm), "%", 3)), dreisatz(DS, [{ left: [pc(f)], right: [nwT] }, { left: ["1 %"], right: [sg(one, at(2, oneMist))], op: [`: ${fT}`] }, { left: ["100 %"], right: [sg(G, at(2, urGMist(s)))], op: ["· 100"] }])],
      `Wurde der Wert größer oder kleiner? Wie gehören 100 % und ${nf(p)} % dann zusammen?`,
      `${fT} % entsprechen ${nwT}. 1 % entspricht ${oneT}, 100 % entsprechen ${GT}.`,
      `Wie kommst du von 100 % und ${nf(p)} % zum Prozentsatz des neuen Werts?`,
    ), worked)],
  };
}

export function ursprungswertFormel(level: Level, rng: Rng): Draft {
  const s = urScenario(level, rng);
  const { G, nw, f, p, down, isE } = s;
  const sg = (v: number, mist: Mistake[] = [], w = 3) => (isE ? eg(v, mist, w) : ng(v, mist, undefined, w));
  const fT = nf(f);
  const nwT = s.qs(nw);
  const GT = s.qs(G);
  const GA = isE ? GT : fmt(G);
  const nwN = isE ? em(nw).replace(/\s€$/, "") : fmt(nw);
  const GN = isE ? em(G).replace(/\s€$/, "") : fmt(G);
  const tq = (v: number) => (isE ? tE(v) : `${tn(v)}\\,\\text{${s.un}}`);
  const BSP: Content[] = [text("Beispiel mit anderen Zahlen: 10 % sind 6 kg. Du setzt so ein:"), { t: "math", tex: "G = \\frac{6\\,\\text{kg} \\cdot 100}{10}" }];
  const kopf = formelKopf("Formel für den Grundwert", F_G, "W ist der Prozentwert, G ist der Grundwert. p ist die Zahl vor dem Prozentzeichen, ohne %.");
  const Zv = s.U(nw) * 100;
  const wSlot = (row: number) => sg(nw, at(row, [m(isE ? f * 100 : f, `${fT} ist der Prozentsatz p. In den Zähler gehört W, der neue Wert.`), m(G, "Das ist der gesuchte alte Wert G. In den Zähler gehört W.")]));
  const einsetzen = `G = \\frac{${tq(nw)} \\cdot 100}{${tn(f)}}`;
  const ausrechnen = aligned([`G &= \\frac{${tq(nw)} \\cdot 100}{${tn(f)}}`, `&= \\frac{${isE ? tE(nw * 100) : `${tn(nw * 100)}\\,\\text{${s.un}}`}}{${tn(f)}} = ${tq(G)}`]);
  if (level === 1) {
    const zMist = at(0, [m(s.U(nw), "Du hast mal 100 vergessen. Im Zähler steht W · 100."), m(r6(s.U(nw) * f), "Im Zähler steht W · 100, nicht W · p."), m(s.U(G), "Das ist schon das Ergebnis G. Hier steht der Zähler W · 100.")]);
    const gMist = at(1, [m(Zv, "Das ist erst der Zähler. Teile ihn noch durch p."), m(r6(Zv * f), "Du hast mit p multipliziert. Teile den Zähler durch p."), m(r6(s.U(nw) / f), "Du hast W durch p geteilt. Der Zähler W · 100 muss durch p geteilt werden.")].map((x) => (isE ? { ...x, value: x.value * 100 } : x)));
    return {
      context: "ursprungswert-formel: " + s.key,
      intro: [text(s.intro), ...kopf],
      steps: [
        wk(step(
          "Setze W und p in die Formel ein.",
          [fm("G = \\frac{\\slot{0} \\cdot 100}{\\slot{1}}", [wSlot(1), ng(f, at(1, [m(s.U(nw), "Im Nenner steht p, nicht W. p ist die Zahl vor dem Prozentzeichen."), m(100, "Die 100 steht schon im Zähler. Im Nenner steht p, die Zahl vor dem Prozentzeichen.")]), undefined, 3)])],
          `Schau in die Formel. Welche der Zahlen ${nf(s.U(nw))} und ${fT} steht im Zähler, welche im Nenner?`,
          `Im Zähler steht ${nf(s.U(nw))} · 100, im Nenner ${fT}.`,
          `Oben steht der neue Wert mal 100, unten der Prozentsatz ohne %. Welche der Zahlen ${nf(s.U(nw))} und ${fT} ist der neue Wert?`,
        ), [
          wl("Gegeben und gesucht", `Der neue Preis ist ${nwT}. Er entspricht ${fT} % des alten Preises. Der alte Preis ist G und entspricht 100 %. Gesucht ist G.`, { calc: [`W = ${nwT}`, `p % = ${fT} %`] }),
          wl("Einsetzen", `Du setzt W = ${nwT} oben und p = ${fT} unten ein.`, { math: einsetzen }),
        ], BSP),
        wk(step(
          "Rechne G aus.",
          [fm(`G = \\frac{${tq(nw)} \\cdot 100}{${tn(f)}} = \\frac{\\slot{0}}{${tn(f)}} = \\slot{1}`, [ng(Zv, zMist, isE ? "€" : undefined, 3), sg(G, gMist)])],
          `Was steht im Zähler, wenn du ${nf(s.U(nw))} einsetzt? Wie geht es dann weiter?`,
          `${nf(s.U(nw))} · 100 = ${nf(Zv)}, dann ${nf(Zv)} : ${fT} = ${nf(s.U(G))}.`,
          "Rechne zuerst den Zähler aus. Das Ergebnis teilst du dann durch p.",
        ), [
          wl("Rechnen", "Du rechnest zuerst W mal 100. Dann teilst du den Zähler durch p.", { math: ausrechnen }),
          wl("Antwort", s.ans(GA)),
        ], BSP),
      ],
    };
  }
  const pm = urPctMist(s);
  const pLine = text(`100 % ${down ? "−" : "+"} ${nf(p)} % = `, ng(f, at(1, pm), "%", 3));
  const chain = fm(`G = \\frac{\\slot{0} \\cdot 100}{${tn(f)}} = \\slot{1}`, [wSlot(2), sg(G, at(3, urGMist(s)))]);
  const worked: WorkedLine[] = [
    wl("Gegeben und gesucht", `Der ${s.gName} ist der Grundwert G und entspricht 100 %. Der ${s.nName} ist der Prozentwert W. Gesucht ist G. ${down ? "Der Wert sank" : "Der Wert stieg"} um ${nf(p)} %.`, { calc: [`W = ${nwT}`] }),
    wl("Neuer Prozentsatz", down ? "Der Wert wurde kleiner. Die Änderung wurde von den 100 % abgezogen. Der neue Wert gehört zu p." : "Der Wert wurde größer. Die Änderung kam zu den 100 % dazu. Der neue Wert gehört zu p.", { calc: [`100 % ${down ? "−" : "+"} ${nf(p)} % = ${fT} %`] }),
    wl("Formel einsetzen", `Du setzt W = ${nwT} oben und p = ${fT} unten ein. p ist die Zahl vor dem Prozentzeichen.`, { math: einsetzen }),
    wl("Ausrechnen", "Du rechnest zuerst W mal 100. Dann teilst du den Zähler durch p.", { math: ausrechnen }),
    wl("Antwort", s.ans(GA)),
  ];
  return {
    context: "ursprungswert-formel: " + s.key,
    intro: [text(s.intro), ...kopf],
    steps: [wk(step(
      level === 3 ? `${s.q} Setze in die Formel ein und rechne mit dem Taschenrechner.` : `${s.q} Setze in die Formel ein und rechne aus.`,
      [pLine, chain],
      `Wurde der Wert größer oder kleiner? Wie gehören 100 % und ${nf(p)} % dann zusammen?`,
      `Der neue Wert entspricht ${fT} %. G = ${nwN} · 100 : ${fT} = ${GN}.`,
      `Wie kommst du von 100 % und ${nf(p)} % zum Prozentsatz p? Er steht im Nenner.`,
    ), worked, BSP)],
  };
}
