// Klasse 7 · Kapitel 2, Abschnitt 2.5 Zinsrechnung: Schwester-Übungen „mit dem Dreisatz“ und „mit der Formel“
// zu zins-jahreszinsen, zins-zinssatz und zins-kapital (siehe f7-k2-prozent.ts, Vorbilder: f7-k2-prozentwert.ts,
// f7-k2-grundwert.ts, f7-k2-prozentsatz.ts). Gleiche Aufgabenwelt und Zahlenbereiche wie die freien Übungen; die Dreisatz-Übung zeigt
// nur den Dreisatz, die Formel-Übung nur die Formel. Zinsen werden kaufmännisch auf Cent gerundet.

import type { Content, Level, Mistake, Rng, WorkedLine } from "../types";
import { pick, randInt, text } from "./util-k1b";
import { m } from "./util-k7b";
import { NAMES, alsoPct, dreisatz, egap, eur, fmt, mc, mkStep as step, nf, ngap, pc, pgap, roundDiv, type DsRow } from "./util-f7-k2";
import { Draft, draw, isInt, mr, r6 } from "./f7-k2-basis";
import { E, ROUND_RULE, TE, ZCTX, type ZCtx, dsK, dsZ, ec, eu, kIn, roundMist, tn, zAns, zinsCent } from "./f7-k2-zins";

// ---- gemeinsame Bausteine -------------------------------------------------------------------------------------------

/** Zeile des Lösungswegs: Titel, ein Erklärsatz, optional Rechnungen (je Eintrag eine Zeile), Formel, Darstellung */
const wl = (title: string, text0: string, more: { calc?: string[]; math?: string; show?: Content[] } = {}): WorkedLine => ({ title, text: text0, ...more });
/** Fehlermeldungen auf eine Zeile des Lösungswegs verweisen lassen */
const at = (row: number, xs: Mistake[]): Mistake[] => xs.map((x) => ({ ...x, row }));
/** Fehlerhinweise ohne den richtigen Wert und ohne doppelte Werte (Reihenfolge bleibt) */
function clean(answer: number, xs: Mistake[]): Mistake[] {
  const seen = new Set<number>();
  return xs.filter((x) => {
    const key = Math.round(x.value * 1e6) / 1e6;
    if (Math.abs(x.value - answer) < 1e-9 || seen.has(key) || !Number.isFinite(x.value)) return false;
    seen.add(key);
    return true;
  });
}
const DS_W: [string, string] = ["Prozent", "Wert"];
const DS_P: [string, string] = ["Wert", "Prozent"];
/** Euro-Zahl (aus Cent) für Rechenzeilen und Tipps: Komma, ohne Einheit */
const en = (cents: number) => nf(r6(cents / 100));
const FORMEL_Z = "Z = \\frac{K \\cdot p}{100}";
const FORMEL_P = "p = \\frac{Z}{K} \\cdot 100";
const FORMEL_K = "K = \\frac{Z \\cdot 100}{p}";
const ZEILE_RUNDEN = (Z: number) => wl("Auf Cent runden", `Zinsen werden kaufmännisch auf Cent gerundet. ${ROUND_RULE}`, { calc: [`Z ≈ ${ec(Z)}`] });
const ROUND_HINT = "Wie rundest du am Ende auf Cent?";

// ===========================================================================
// zins-jahreszinsen-dreisatz / -formel
// ===========================================================================

interface JzP { c: ZCtx; N: string; K: number; pt: number; p: number; exact: number; Z: number }

/** Zahlen und Kontext wie zins-jahreszinsen; Stufe 3 mit ganzen Euro und Rundung (nach oben und unten gemischt) */
function jzParams(level: Level, rng: Rng): JzP {
  const c = pick(rng, ZCTX);
  const N = pick(rng, NAMES);
  let K: number;
  let pt: number;
  if (level === 1) {
    K = kIn(rng, c, 100);
    pt = pick(rng, [20, 20, 30, 40]); // kein 1 %: sonst entfiele Schritt 2
  } else if (level === 2) {
    K = draw(() => kIn(rng, c, 100), (k) => k <= 500000); // ohne Taschenrechner: kleine Kapitale in Hundertern
    pt = pick(rng, [5, 15, 23, 12, 8, 25, 17, 9, 35]);
  } else {
    pt = pick(rng, [5, 9, 12, 15, 21, 18, 23, 7, 13]);
    const up = rng() < 0.6; // dritte Stelle nach dem Komma 5 oder größer (aufrunden) oder kleiner (abrunden)
    K = draw(() => kIn(rng, c, 1), (k) => { const f = (k * pt) % 1000; return f !== 0 && (f >= 500) === up; });
  }
  return { c, N, K, pt, p: pt / 10, exact: (K * pt) / 1000, Z: zinsCent(K, pt) };
}

/** typische Fehler bei den Jahreszinsen (row = Zeile der Zahl, rowRound = Zeile „Auf Cent runden“) */
function jzMist(P: JzP, row: number, rowRound: number): Mistake[] {
  const { c, K, pt, p, exact, Z } = P;
  return clean(Z, [
    ...roundMist(exact, Z, rowRound),
    ...at(row, [
      mc(K + Z, c.kredit ? "Das ist schon der Rückzahlungsbetrag. Gefragt sind nur die Zinsen." : "Das ist schon der Kontostand. Gefragt sind nur die Zinsen."),
      mc(K / 100, `Das ist erst der Wert für 1 %. Nimm ihn noch mal ${nf(p)}.`),
      mc(roundDiv(K * 10, pt), `Du hast durch ${nf(p)} geteilt. Rechne den Wert für 1 % mal ${nf(p)}.`),
    ]),
  ]);
}

export function jahreszinsenDreisatz(level: Level, rng: Rng): Draft {
  const P = jzParams(level, rng);
  const { c, N, K, p, exact, Z } = P;
  const one = K / 100;
  const Ktxt = eur(K);
  const intro = [text(c.t(Ktxt, pc(p), N))];
  const r0: DsRow = { left: ["100 %"], right: [ec(K)] };
  const gegeben = (extra = "") => wl("Gegeben und gesucht", `Gegeben: K = ${ec(K)} (entspricht 100 %), p % = ${pc(p)}. Gesucht: Z${extra}.`);
  const oneMist = (row: number) => at(row, clean(one, [mc(K / 10, "Das ist der zehnte Teil. 1 % ist der hundertste Teil."), mc(K, "Das ist das ganze Kapital. Für 1 % teilst du durch 100.")]));
  const wlOne = (withTable: boolean) => wl("Auf 1 % rechnen", "Von 100 % auf 1 % teilst du durch 100. Was du links rechnest, rechnest du auch rechts.", { calc: [`${ec(K)} : 100 = ${ec(one)}`], ...(withTable ? { show: [dreisatz(DS_W, [r0, { left: ["1 %"], right: [ec(one)], op: [": 100"] }])] } : {}) });
  const wlP = wl(`Auf ${pc(p)} rechnen`, `Von 1 % auf ${pc(p)} nimmst du mal ${nf(p)}. Was du links rechnest, rechnest du auch rechts.`, { calc: [`${ec(one)} · ${nf(p)} = ${ec(exact)}`], show: [dsZ(K, p, exact)] });
  const wlAnswer = wl("Antwort", zAns(c, Z));
  if (level === 1) {
    return {
      context: "zinsen-dreisatz: " + c.key,
      intro,
      steps: [
        {
          ...step(
            "Berechne die Jahreszinsen mit dem Dreisatz. Beginne mit 1 % des Kapitals.",
            [dreisatz(DS_W, [r0, { left: ["1 %"], right: [egap(one, oneMist(1))], op: [": ", ngap(100, undefined, at(1, [m(p, "Um von 100 % auf 1 % zu kommen, teilst du durch 100.")]), 3)] }])],
            `Wie kommst du im Dreisatz von 100 % ≙ ${Ktxt} auf 1 %?`,
            `100 % entsprechen ${Ktxt}. Für 1 % teilst du durch 100 und erhältst ${ec(one)}.`,
            `Von 100 % auf 1 % kommst du links mit einer Rechnung. Dieselbe Rechnung machst du rechts mit ${Ktxt}.`,
          ),
          worked: [gegeben(" (zuerst der Wert für 1 %)"), wlOne(true)],
        },
        {
          ...step(
            `Rechne jetzt von 1 % auf ${pc(p)}. Das sind die Jahreszinsen.`,
            [dreisatz(DS_W, [r0, { left: ["1 %"], right: [ec(one)], op: [": 100"] }, { left: [pc(p)], right: [egap(Z, jzMist(P, 0, 0))], op: ["· ", ngap(p, undefined, at(0, [m(100, `Mit 100 kommst du von 1 % auf 100 %. Hier geht es auf ${pc(p)}.`)]), 3)] }])],
            `Wie kommst du im Dreisatz von 1 % auf ${pc(p)}? Was links gilt, gilt auch rechts.`,
            `1 % von ${Ktxt} sind ${ec(one)}. Dann sind ${pc(p)} gleich ${ec(one)} · ${nf(p)} = ${ec(Z)}.`,
            "Welche Zahl steht vor dem Prozentzeichen? Was machst du mit ihr in der Zeile für 1 %?",
          ),
          worked: [wlP, wlAnswer],
        },
      ],
    };
  }
  const rounded = Z !== exact;
  const rowRound = 3;
  return {
    context: "zinsen-dreisatz: " + c.key,
    intro,
    steps: [{
      ...step(
        `Berechne die Jahreszinsen mit dem Dreisatz.${level === 3 ? " Du darfst den Taschenrechner benutzen. Runde auf Cent." : ""}`,
        [dreisatz(DS_W, [r0, { left: ["1 %"], right: [egap(one, oneMist(1))], op: [": 100"] }, { left: [pc(p)], right: [egap(Z, jzMist(P, 2, rowRound))], op: [`· ${nf(p)}`] }])],
        `Wie kommst du von 100 % ≙ ${Ktxt} auf 1 % und dann auf ${pc(p)}?`,
        `1 % von ${Ktxt} sind ${ec(one)}. Dann sind ${pc(p)} gleich ${ec(one)} · ${nf(p)} = ${rounded ? `${ec(exact)}, auf Cent gerundet ${ec(Z)}` : ec(Z)}.`,
        level === 3 ? `Dieselbe Rechnung wie links machst du rechts mit ${Ktxt}. ${ROUND_HINT}` : `Von 100 % auf 1 % kommst du links mit einer Rechnung. Dieselbe Rechnung machst du rechts mit ${Ktxt}.`,
      ),
      worked: [gegeben(), wlOne(false), wlP, ...(rounded ? [ZEILE_RUNDEN(Z)] : []), wlAnswer],
    }],
  };
}

export function jahreszinsenFormel(level: Level, rng: Rng): Draft {
  const P = jzParams(level, rng);
  const { c, N, K, p, exact, Z } = P;
  const Ktxt = eur(K);
  const num = r6(K * p); // Zähler K · p in Cent-Einheiten (K in Cent, p als Zahl)
  const task = `${c.t(Ktxt, pc(p), N)} Berechne die Jahreszinsen mit der Formel.`;
  const formelIntro: Content[] = [text("Formel für die Zinsen"), { t: "math", tex: FORMEL_Z }, text("K ist das Kapital, Z sind die Zinsen. p ist die Zahl vor dem Prozentzeichen, ohne %.")];
  const hintShow: Content[] = [text("Beispiel mit anderen Zahlen: 5 % von 20 €"), { t: "math", tex: "Z = \\frac{20\\,\\text{€} \\cdot 5}{100}" }];
  const slotK = (row: number) => egap(K, at(row, clean(K, [mc(Math.round(p * 100), "Das ist der Prozentsatz p. In den Zähler gehört zuerst das Kapital K."), mc(Z, "Das sind die gesuchten Zinsen Z. In den Zähler gehört das Kapital K.")])));
  const slotP = (row: number) => ngap(p, undefined, at(row, [m(r6(K / 100), "Das ist das Kapital K. Hier steht der Prozentsatz p."), m(100, "Die 100 steht schon im Nenner. Hier steht die Zahl vor dem Prozentzeichen.")]), 3);
  const slotNum = (row: number) => egap(num, at(row, clean(num, [mc(K + Math.round(p * 100), "Im Zähler wird multipliziert, nicht addiert."), mc(Z, "Das ist schon das Ergebnis. Im Zähler steht K · p, geteilt wird erst im Bruch.")])));
  const slotZ = (row: number, rowRound = row) => egap(Z, clean(Z, [
    ...roundMist(exact, Z, rowRound),
    ...at(row, [mc(num, "Du hast vergessen, den Zähler durch 100 zu teilen."), mc(K, "Das ist K. Teile den Zähler durch 100, nicht durch p."), mc(Math.round(num / 10), "Du hast durch 10 geteilt. Im Nenner steht 100."), mc(K + Z, c.kredit ? "Das ist schon der Rückzahlungsbetrag. Gefragt sind nur die Zinsen." : "Das ist schon der Kontostand. Gefragt sind nur die Zinsen.")]),
  ]));
  const einsetzen = `Z = \\frac{K \\cdot p}{100} = \\frac{${TE(K / 100)} \\cdot ${tn(p)}}{100}`;
  const ausrechnen = `Z = \\frac{${TE(num / 100)}}{100} = ${TE(exact / 100)}`;
  const gegeben = wl("Gegeben und gesucht", `Gegeben: K = ${ec(K)} (entspricht 100 %), p % = ${pc(p)}. Gesucht: Z.`);
  const wlAnswer = wl("Antwort", zAns(c, Z));
  if (level === 1) {
    return {
      context: "zinsen-formel: " + c.key,
      intro: [text(task), ...formelIntro],
      steps: [
        {
          ...step(
            "Gib K und p % an.",
            [text("Kapital K = ", egap(K, [{ ...mc(Math.round(p * 100), "Das ist der Prozentsatz p %. K ist das Kapital, hier mit der Einheit €."), row: 1 }])), text("Prozentsatz p % = ", pgap(p, [{ ...m(r6(K / 100), "Das ist das Kapital K. Der Prozentsatz hat das Prozentzeichen."), row: 1 }]))],
            `Im Text stehen ${Ktxt} und ${pc(p)}. Welche Angabe ist das Kapital, welche hat das Prozentzeichen?`,
            `K ist ${Ktxt} und p % ist ${pc(p)}.`,
            "Das Kapital ist das Geld, das angelegt oder geliehen wird. Der Zinssatz hat das Prozentzeichen.",
          ),
          worked: [gegeben, wl("Eintragen", "Du trägst K und p % ein. Das Kapital ist das Ganze, der Zinssatz hat das Prozentzeichen.", { calc: [`K = ${ec(K)}`, `p % = ${pc(p)}`] })],
        },
        {
          ...step(
            "Setze K und p in die Formel ein.",
            [{ t: "math", tex: "Z = \\frac{\\slot{0} \\cdot \\slot{1}}{100}", slots: [slotK(1), slotP(1)] }],
            `Setze ${Ktxt} und ${pc(p)} in den Bruch ein. Wo kommt K hin, wo p?`,
            "Im Zähler stehen K und p, im Nenner steht 100.",
            "Der Zähler ist K mal p. Die Zahlen hast du im ersten Schritt eingetragen.",
          ),
          hintShow,
          worked: [wl("Formel", "Die Zinsen Z sind K mal p, geteilt durch 100.", { math: FORMEL_Z }), wl("Formel einsetzen", `Du setzt K = ${ec(K)} und p = ${nf(p)} ein. Der Nenner bleibt 100.`, { math: `Z = \\frac{${TE(K / 100)} \\cdot ${tn(p)}}{100}` })],
        },
        {
          ...step(
            "Rechne Z aus.",
            [{ t: "math", tex: `Z = \\frac{${TE(K / 100)} \\cdot ${tn(p)}}{100} = \\frac{\\slot{0}}{100} = \\slot{1}`, slots: [slotNum(0), slotZ(1)] }],
            `Welche Zahl steht im Zähler, wenn du ${nf(K / 100)} und ${nf(p)} verbindest? Was machst du danach?`,
            `Der Zähler ist K mal p. Geteilt durch 100 sind das ${ec(Z)}.`,
            "Rechne zuerst den Zähler. Welche Rechenart steht zwischen K und p?",
          ),
          hintShow,
          worked: [wl("Zähler ausrechnen", "Du rechnest zuerst K mal p.", { calc: [`${ec(K)} · ${nf(p)} = ${ec(num)}`] }), wl("Durch 100 teilen", "Du teilst den Zähler durch 100. Das sind die Zinsen Z.", { math: ausrechnen }), wlAnswer],
        },
      ],
    };
  }
  const rounded = Z !== exact;
  const chain = level === 2
    ? { tex: "Z = \\frac{\\slot{0} \\cdot \\slot{1}}{100} = \\frac{\\slot{2}}{100} = \\slot{3}", slots: [slotK(1), slotP(1), slotNum(2), slotZ(2)] }
    : { tex: "Z = \\frac{\\slot{0} \\cdot \\slot{1}}{100} = \\slot{2}", slots: [slotK(1), slotP(1), slotZ(2, 3)] };
  return {
    context: "zinsen-formel: " + c.key,
    intro: [text(task), ...formelIntro],
    steps: [{
      ...step(
        `Setze ein und rechne aus.${level === 3 ? " Du darfst den Taschenrechner benutzen. Runde auf Cent." : ""}`,
        [{ t: "math", tex: chain.tex, slots: chain.slots }],
        `Welche Zahl ist K, welche p? Setze ${Ktxt} und ${pc(p)} in die Formel ein.`,
        `Der Zähler ist K mal p. Geteilt durch 100 sind das ${rounded ? `${ec(exact)}, auf Cent gerundet ${ec(Z)}` : ec(Z)}.`,
        level === 3 ? `Was steht im Zähler, was im Nenner? ${ROUND_HINT}` : "Welche beiden Zahlen aus der Aufgabe stehen im Zähler? Was passiert mit dem Bruchstrich?",
      ),
      hintShow,
      worked: [gegeben, wl("Formel einsetzen", "Du setzt K und p in die Formel für Z ein.", { math: einsetzen }), wl("Ausrechnen", "Du rechnest den Zähler aus und teilst durch 100.", { math: ausrechnen }), ...(rounded ? [ZEILE_RUNDEN(Z)] : []), wlAnswer],
    }],
  };
}

// ===========================================================================
// zins-zinssatz-dreisatz / -formel
// ===========================================================================

/** Kontexte der Stufe 3 (Rückzahlung = Kapital + Zinsen), wie zins-zinssatz */
const RUECK: { key: string; t: (N: string, K: string, R: string) => string }[] = [
  { key: "auto", t: (_N, K, R) => `Für den Kauf eines Autos leiht sich Frau Müller ${K} für ein Jahr. Nach einem Jahr zahlt sie ${R} zurück.` },
  { key: "kueche", t: (_N, K, R) => `Familie Öztürk finanziert eine neue Küche mit einem Kredit über ${K}. Nach einem Jahr zahlt sie ${R} zurück.` },
  { key: "roller", t: (_N, K, R) => `Herr Lange leiht sich ${K} für einen Motorroller. Nach einem Jahr sind ${R} zurückzuzahlen.` },
  { key: "geschwister", t: (N, K, R) => `${N} leiht der großen Schwester ${K} für ein Jahr. Nach einem Jahr bekommt ${N} ${R} zurück.` },
];

interface ZsP { key: string; intro: string; K: number; Z: number; R?: number; p: number }

/** Zahlen und Kontext wie zins-zinssatz; für das Dreisatz-Schema ist 100 % : K in Stufe 1 ein endlicher Dezimalbruch, Z in ganzen Euro */
function zsParams(level: Level, rng: Rng): ZsP {
  const N = pick(rng, NAMES);
  if (level === 3) {
    const r = pick(rng, RUECK);
    const pt = r.key === "geschwister" ? pick(rng, [10, 15, 20, 25, 30, 40, 50]) : pick(rng, [35, 42, 55, 69, 89, 75, 48, 62, 39, 25, 30, 20]);
    const K = r.key === "geschwister" ? randInt(rng, 2, 30) * 1000 : r.key === "roller" ? randInt(rng, 3, 8) * 50000 : randInt(rng, 4, 40) * 50000;
    const Z = (K * pt) / 1000;
    return { key: r.key, intro: r.t(N, eur(K), ec(K + Z)), K, Z, R: K + Z, p: pt / 10 };
  }
  const c = pick(rng, ZCTX);
  let K: number;
  let pt: number;
  if (level === 1) {
    // 100 % : K soll ein endlicher Dezimalbruch sein (K teilt 100 000), Zinsen in ganzen Euro
    const list = c.kredit ? [2000, 5000] : [200, 250, 400, 500, 1000, 2000]; // 1 € sind dann 0,5 / 0,4 / 0,25 / 0,2 / 0,1 / 0,05 / 0,02 %
    ({ K, pt } = draw(() => ({ K: pick(rng, list) * 100, pt: pick(rng, [10, 20, 30, 40, 50]) }), (x) => (x.K * x.pt) % 100000 === 0));
  } else {
    ({ K, pt } = draw(() => ({ K: randInt(rng, 2, 160) * 5000, pt: pick(rng, [5, 8, 12, 15, 25, 18, 7, 9, 13, 22]) }), (x) => x.K >= (c.kredit ? 200000 : 10000) && (x.K * x.pt) % 100000 === 0));
  }
  const Z = (K * pt) / 1000;
  const intro = c.kredit
    ? `${c.key === "kredit-verein" ? "Ein Sportverein" : "Familie Schulz"} leiht sich ${eur(K)} für ein Jahr und zahlt dafür ${ec(Z)} Zinsen.`
    : pick(rng, [`${N} hat ${eur(K)} ein Jahr lang angelegt und ${ec(Z)} Zinsen bekommen.`, `Für ein Guthaben von ${eur(K)} schreibt die Bank nach einem Jahr ${ec(Z)} Zinsen gut.`]);
  return { key: c.key, intro, K, Z, p: pt / 10 };
}

/** typische Fehler beim Zinssatz (in %) */
function zsMist(P: ZsP, row: number): Mistake[] {
  const { K, Z, R, p } = P;
  return at(row, clean(p, [
    ...mr((K / Z) * 100, "Du hast Kapital und Zinsen vertauscht. Das Kapital entspricht 100 %."),
    m(r6(p * 10), "Prüfe das Komma. Der Zinssatz ist kleiner."),
    m(r6(p / 10), "Prüfe das Komma. Der Zinssatz ist größer."),
    m(r6(Z / 100), "Das sind die Zinsen in Euro. Wie viel Prozent vom Kapital sind das?"),
    ...(R !== undefined ? [m(r6(100 + p), "Das sind 100 % plus der Zinssatz. Die Rückzahlung enthält auch das Kapital."), ...mr((Z * 100) / R, "Das Kapital ist der geliehene Betrag, nicht der Rückzahlungsbetrag.")] : []),
  ]));
}

/** Schritt „Berechne die Zinsen“ der Stufe 3 (Rückzahlung minus Kapital), gemeinsam für Dreisatz und Formel */
function zsZinsenStep(P: ZsP) {
  const { K, Z, R = 0 } = P;
  return {
    ...step(
      "Berechne die Zinsen.",
      [text("Zinsen: ", egap(Z, [{ ...mc(R, "Das ist der ganze Rückzahlungsbetrag. Die Zinsen sind nur der Teil, der dazukommt."), row: 1 }, { ...mc(K, "Das ist das Kapital, das geliehene Geld. Die Zinsen sind der Teil, der dazukommt."), row: 1 }]))],
      `Die Rückzahlung ${ec(R)} besteht aus zwei Teilen. Welche zwei sind das, und welcher Teil sind die Zinsen?`,
      `Die Rückzahlung ohne das Kapital ergibt die Zinsen. Das sind ${ec(Z)}.`,
      "Was bekommt die Bank zurück, wenn sie das geliehene Geld zurückbekommt? Was kommt darüber hinaus?",
    ),
    worked: [
      wl("Gegeben und gesucht", `Gegeben: K = ${ec(K)}, Rückzahlung ${ec(R)}. Gesucht: Z, dann p %.`),
      wl("Zinsen", "Die Rückzahlung enthält das Kapital und die Zinsen. Du ziehst das Kapital ab.", { calc: [`Z = ${ec(R)} − ${ec(K)} = ${ec(Z)}`] }),
    ],
  };
}

export function zinssatzDreisatz(level: Level, rng: Rng): Draft {
  const P = zsParams(level, rng);
  const { K, Z, p } = P;
  const Ke = r6(K / 100);
  const Ze = r6(Z / 100);
  const Ktxt = eur(K);
  const one = r6(100 / Ke); // 1 € entspricht one %
  const oneExpr = `100 % : ${fmt(Ke)}`;
  const r0: DsRow = { left: [ec(K)], right: ["100 %"] };
  /** ausgefülltes Schema (Wert | Prozent): K ≙ 100 %, 1 € ≙ …, Z ≙ p % */
  const dsFull = (oneRight: string, withLast: boolean): Content => dreisatz(DS_P, [r0, { left: ["1 €"], right: [oneRight], op: [`: ${fmt(Ke)}`] }, ...(withLast ? [{ left: [ec(Z)], right: [pc(p)], op: [`· ${nf(Ze)}`] }] : [])]);
  const lastOp = (row: number) => ["· ", ngap(Ze, undefined, at(row, [m(Ke, "Das ist das Kapital. Von 1 € auf die Zinsen nimmst du mal die Zinsen.")]), 3)];
  const gegeben = wl("Gegeben und gesucht", `Gegeben: K = ${ec(K)} (entspricht 100 %), Z = ${ec(Z)}. Gesucht: p %.`);
  const ctx = "zinssatz-dreisatz: " + P.key;
  if (level === 1) {
    return {
      context: ctx,
      intro: [text(P.intro)],
      steps: [
        {
          ...step(
            "Berechne den Zinssatz mit dem Dreisatz. Rechne zuerst, wie viel Prozent 1 € ist.",
            [dreisatz(DS_P, [r0, { left: ["1 €"], right: [pgap(one, [{ ...m(Ke, `1 € ist nur ein kleiner Teil von ${Ktxt}. Das sind weniger als 1 %.`), row: 1 }])], op: [": ", ngap(Ke, undefined, [{ ...m(100, `Links stehen ${Ktxt}. Wie oft passt 1 € in ${Ktxt}?`), row: 1 }], 3)] }])],
            `Wie kommst du von ${Ktxt} auf 1 €, und was machst du dann bei 100 %? Beides steht in einer Zeile.`,
            `Du teilst 100 % durch ${fmt(Ke)}. Dann weißt du, wie viel Prozent 1 € ist.`,
            `Durch welche Zahl musst du ${Ktxt} teilen, damit 1 € bleibt? Dasselbe machst du bei 100 %.`,
          ),
          worked: [
            { ...gegeben, text: `${gegeben.text} Das Kapital entspricht 100 %.` },
            wl("Auf 1 € kommen", `Du teilst ${ec(K)} durch ${fmt(Ke)}. Dasselbe machst du bei 100 %.`, { calc: [`100 % : ${fmt(Ke)} = ${pc(one)}`], show: [dreisatz(DS_P, [r0, { left: ["1 €"], right: [pc(one)], op: [`: ${fmt(Ke)}`] }])] }),
          ],
        },
        {
          ...step(
            `Rechne jetzt auf ${ec(Z)} hoch.`,
            [dreisatz(DS_P, [r0, { left: ["1 €"], right: [pc(one)], op: [`: ${fmt(Ke)}`] }, { left: [ec(Z)], right: [pgap(p, zsMist(P, 0))], op: lastOp(0) }])],
            `Wie kommst du in der letzten Zeile von 1 € auf ${ec(Z)}? Dasselbe machst du bei ${pc(one)}.`,
            `Du multiplizierst ${pc(one)} mit ${nf(Ze)}. Das ergibt ${pc(p)}.`,
            `Mit welcher Zahl musst du 1 € malnehmen, um ${ec(Z)} zu erhalten?`,
          ),
          worked: [
            wl("Auf die Zinsen hochrechnen", `Von 1 € kommst du mit mal ${nf(Ze)} auf ${ec(Z)}. Dasselbe machst du bei ${pc(one)}.`, { calc: [`${pc(one)} · ${nf(Ze)} = ${pc(p)}`], show: [dsFull(pc(one), true)] }),
            wl("Antwort", `Der Zinssatz beträgt ${pc(p)}.`),
          ],
        },
      ],
    };
  }
  const dsStep = step(
    level === 3 ? "Berechne den Zinssatz mit dem Dreisatz. Du darfst den Taschenrechner benutzen." : "Berechne den Zinssatz mit dem Dreisatz. Ergänze das Schema.",
    [dreisatz(DS_P, [r0, { left: ["1 €"], right: [oneExpr], op: [`: ${fmt(Ke)}`] }, { left: [ec(Z)], right: [pgap(p, zsMist(P, 1))], op: lastOp(1) }])],
    level === 3
      ? `Das Kapital ${Ktxt} entspricht 100 %. Wie kommst du von ${Ktxt} auf 1 € und dann auf ${ec(Z)}?`
      : `Die Zeile für 1 € ist vorgegeben. Wie kommst du von 1 € auf ${ec(Z)}, links und rechts?`,
    `${Ktxt} entsprechen 100 %. Du teilst durch ${fmt(Ke)} und multiplizierst mit ${nf(Ze)}. Das ergibt ${pc(p)}.`,
    "Welche zwei Rechnungen brauchst du von 100 % aus? Was rechnest du leichter, zuerst mal Z oder zuerst durch K?",
  );
  const dsWorked: WorkedLine[] = [
    { ...gegeben, text: `${gegeben.text} Das Kapital entspricht 100 %.` },
    wl("Dreisatz", `Du gehst von ${ec(K)} auf 1 € und dann auf ${ec(Z)}. Links und rechts rechnest du gleich.${level === 3 ? " Du darfst den Taschenrechner benutzen." : " Hier rechnest du zuerst mal Z und dann durch K, das ist leichter."}`, {
      calc: level === 3 ? [`100 % : ${fmt(Ke)} · ${nf(Ze)} = ${pc(p)}`] : [`100 % · ${nf(Ze)} = ${nf(r6(100 * Ze))} %`, `${nf(r6(100 * Ze))} % : ${fmt(Ke)} = ${pc(p)}`],
      show: [dsFull(oneExpr, true)],
    }),
    wl("Antwort", `Der Zinssatz beträgt ${pc(p)}.`),
  ];
  if (level === 2) return { context: ctx, intro: [text(P.intro)], steps: [{ ...dsStep, worked: dsWorked }] };
  return { context: ctx, intro: [text(P.intro)], steps: [zsZinsenStep(P), { ...dsStep, worked: dsWorked }] };
}

export function zinssatzFormel(level: Level, rng: Rng): Draft {
  const P = zsParams(level, rng);
  const { K, Z, p } = P;
  const Ktxt = eur(K);
  const q = r6(p / 100);
  const formelIntro: Content[] = [text("Formel für den Zinssatz"), { t: "math", tex: FORMEL_P }, text("K ist das Kapital, Z sind die Zinsen. p ist die Zahl vor dem Prozentzeichen, ohne %.")];
  const hintShow: Content[] = [text("Beispiel mit anderen Zahlen: 3 € Zinsen von 60 €"), { t: "math", tex: "p = \\frac{3\\,\\text{€}}{60\\,\\text{€}} \\cdot 100" }];
  const slotZ = (row: number) => egap(Z, at(row, clean(Z, [mc(K, "Oben im Bruch steht Z, der Teil. Das Kapital K gehört nach unten.")])));
  const slotK = (row: number) => egap(K, at(row, clean(K, [mc(Z, "Unten steht K, das Kapital. Z gehört nach oben.")])));
  const slotQ = (row: number) => ngap(q, undefined, at(row, clean(q, [m(r6(K / Z), "Du hast K durch Z geteilt. Oben steht Z, unten K."), m(p, "Das ist schon das Ergebnis nach mal 100. Hier steht erst Z durch K.")])), 3);
  const slotP = (row: number) => ngap(p, undefined, zsMist(P, row), 3);
  const einsetzen = `p = \\frac{Z}{K} \\cdot 100 = \\frac{${TE(Z / 100)}}{${TE(K / 100)}} \\cdot 100`;
  const ausrechnen = `p = ${tn(q)} \\cdot 100 = ${alsoPct(tn(p))}`;
  const gegeben = wl("Gegeben und gesucht", `Gegeben: K = ${ec(K)} (entspricht 100 %), Z = ${ec(Z)}. Gesucht: p %.`);
  const wlAnswer = wl("Antwort", `Der Zinssatz beträgt ${pc(p)}.`);
  const ctx = "zinssatz-formel: " + P.key;
  const intro = [text(`${P.intro} Berechne den Zinssatz mit der Formel.`), ...formelIntro];
  if (level === 1) {
    return {
      context: ctx,
      intro,
      steps: [
        {
          ...step(
            "Gib Z und K an.",
            [text("Zinsen Z = ", egap(Z, [{ ...mc(K, "Das ist das Kapital K. Die Zinsen Z sind der kleinere Betrag, der dazukommt."), row: 1 }])), text("Kapital K = ", egap(K, [{ ...mc(Z, "Das sind die Zinsen Z. Das Kapital K ist das Ganze."), row: 1 }]))],
            `In der Aufgabe stehen ${Ktxt} und ${ec(Z)}. Welcher Betrag ist das Ganze (das Kapital K), welcher der Teil (die Zinsen Z)?`,
            `Z ist ${ec(Z)} und K ist ${Ktxt}.`,
            "Das Kapital ist das Geld, das angelegt oder geliehen wird. Die Zinsen kommen nach einem Jahr dazu.",
          ),
          worked: [gegeben, wl("Eintragen", "Das Kapital K ist das Ganze und entspricht 100 %. Die Zinsen Z sind der Teil.", { calc: [`Z = ${ec(Z)}`, `K = ${ec(K)}`] })],
        },
        {
          ...step(
            "Setze Z und K in die Formel ein.",
            [{ t: "math", tex: "p = \\frac{\\slot{0}}{\\slot{1}} \\cdot 100", slots: [slotZ(1), slotK(1)] }],
            `Im Bruch steht Z über K. Welcher der Beträge ${ec(Z)} und ${Ktxt} gehört nach oben?`,
            `Oben steht Z (${ec(Z)}), unten K (${Ktxt}). Dahinter steht mal 100.`,
            "Im Zähler steht der Teil Z, im Nenner das Ganze K. Welcher deiner beiden Beträge gehört wohin?",
          ),
          hintShow,
          worked: [wl("Formel", "Der Zinssatz p ist Z durch K, mal 100.", { math: FORMEL_P }), wl("Formel einsetzen", "Du setzt Z oben und K unten in den Bruch ein. Dahinter steht mal 100.", { math: `p = \\frac{${TE(Z / 100)}}{${TE(K / 100)}} \\cdot 100` })],
        },
        {
          ...step(
            "Rechne p aus.",
            [{ t: "math", tex: `p = \\frac{${TE(Z / 100)}}{${TE(K / 100)}} \\cdot 100 = \\slot{0} \\cdot 100 = \\slot{1}`, slots: [slotQ(0), slotP(0)] }],
            "Z steht über K im Bruch. Welche Rechnung ist das, und was machst du mit dem Ergebnis?",
            `Du teilst Z durch K und nimmst das Ergebnis mal 100. Das sind ${pc(p)}.`,
            "Rechne zuerst den Bruch aus. Was machst du dann mit dem Ergebnis?",
          ),
          hintShow,
          worked: [wl("Ausrechnen", "Erst teilst du Z durch K, dann nimmst du mal 100.", { math: ausrechnen }), wlAnswer],
        },
      ],
    };
  }
  const chain = level === 2
    ? { tex: "p = \\frac{\\slot{0}}{\\slot{1}} \\cdot 100 = \\slot{2} \\cdot 100 = \\slot{3}", slots: [slotZ(1), slotK(1), slotQ(2), slotP(2)] }
    : { tex: "p = \\frac{\\slot{0}}{\\slot{1}} \\cdot 100 = \\slot{2}", slots: [slotZ(1), slotK(1), slotP(2)] };
  const fStep = {
    ...step(
      level === 3 ? "Setze ein und rechne aus. Du darfst den Taschenrechner benutzen." : "Setze ein und rechne aus.",
      [{ t: "math" as const, tex: chain.tex, slots: chain.slots }],
      `Welche der Zahlen ${en(Z)} und ${en(K)} ist Z, welche K? Setze sie in den Bruch ein und rechne aus.`,
      `Du setzt Z oben und K unten ein. Du teilst Z durch K und nimmst mal 100. Das sind ${pc(p)}.`,
      "Rechne zuerst den Bruch aus, also Z geteilt durch K. Was machst du dann noch mit dem Ergebnis?",
    ),
    hintShow,
    worked: [gegeben, wl("Formel einsetzen", "Du setzt Z oben und K unten in den Bruch ein.", { math: einsetzen }), wl("Ausrechnen", "Erst teilst du Z durch K, dann nimmst du mal 100.", { math: ausrechnen }), wlAnswer],
  };
  if (level === 2) return { context: ctx, intro, steps: [fStep] };
  return { context: ctx, intro, steps: [zsZinsenStep(P), fStep] };
}

// ===========================================================================
// zins-kapital-dreisatz / -formel
// ===========================================================================

interface KpP { key: string; intro: string; K: number; Z: number; pt: number; p: number; End?: number; ask?: string }

/** Zahlen und Kontext wie zins-kapital; Stufe 3 aus dem Kontostand nach einem Jahr (Kapital und Zinsen) */
function kpParams(level: Level, rng: Rng): KpP {
  const N = pick(rng, NAMES);
  if (level === 3) {
    const pt = pick(rng, [10, 20, 30, 40, 50, 20, 30]); // ganze Prozent: Teiler 101 bis 105 statt 101,5
    const K = randInt(rng, 2, 60) * 10000; // ganze Hunderter: 1 % ≙ glatter Eurobetrag
    const End = (K * (1000 + pt)) / 1000;
    const p = pt / 10;
    const s = pick(rng, [
      { key: "konto", t: `${N} hat Geld ein Jahr lang zu ${pc(p)} angelegt. Jetzt sind mit Zinsen ${ec(End)} auf dem Konto.` },
      { key: "festgeld", t: `Nach einem Jahr Festgeld zu ${pc(p)} zahlt die Bank dem Schulverein ${ec(End)} aus (Kapital und Zinsen).` },
      { key: "kredit", t: `Ein Kredit zu ${pc(p)} wird nach einem Jahr mit ${ec(End)} zurückgezahlt (Kredit und Zinsen).` },
    ]);
    return { key: "endbetrag-" + s.key, intro: s.t, K, Z: End - K, pt, p, End, ask: s.key === "kredit" ? "Wie groß war der Kredit (das Kapital) am Anfang?" : "Wie groß war das Kapital am Anfang?" };
  }
  const c = pick(rng, ZCTX.filter((x) => !x.kredit));
  let K: number;
  let pt: number;
  if (level === 1) {
    // ohne Taschenrechner: 1 % ist ein ganzer Eurobetrag (K in ganzen Hundertern), Zinsen unter 200 €
    pt = pick(rng, [20, 20, 30, 40, 50]); // kein 1 %: sonst entfiele Schritt 1
    K = draw(() => kIn(rng, c, 100), (k) => k % 10000 === 0 && (k * pt) / 1000 <= 20000);
  } else {
    pt = pick(rng, [8, 15, 12, 25, 5]);
    K = draw(() => kIn(rng, c, 100), (k) => isInt((k * pt) / 1000));
  }
  const Z = (K * pt) / 1000;
  const p = pt / 10;
  const intro = ({
    sparbuch: `${N} bekommt für das Sparguthaben bei ${pc(p)} Zinssatz nach einem Jahr ${ec(Z)} Zinsen.`,
    konfirmation: `${N} hat Geldgeschenke zu ${pc(p)} angelegt und bekommt nach einem Jahr ${ec(Z)} Zinsen.`,
    opa: `Opa hat für ${N} Geld zu ${pc(p)} angelegt. Nach einem Jahr gibt es ${ec(Z)} Zinsen.`,
    klassenkasse: `Die Klassenkasse der 7b bringt bei ${pc(p)} Zinssatz nach einem Jahr ${ec(Z)} Zinsen.`,
    foerderverein: `Der Förderverein erhält für sein Festgeld zu ${pc(p)} nach einem Jahr ${ec(Z)} Zinsen.`,
  } as Record<string, string>)[c.key];
  return { key: c.key, intro, K, Z, pt, p };
}

/** typische Fehler beim Kapital (Stufe 1 und 2: aus den Zinsen; Stufe 3: aus dem Endbetrag), in Cent; rowEnd = Zeile mit „Endbetrag = 105 %“ */
function kpMist(P: KpP, row: number, rowEnd = row, withOne = true): Mistake[] {
  const { K, Z, pt, p, End } = P;
  if (End !== undefined) {
    return clean(K, [
      ...at(rowEnd, [
        mc(Math.round(End - (End * pt) / 1000), `Du hast ${pc(p)} vom Endbetrag abgezogen. Die ${pc(p)} beziehen sich aber auf das Kapital am Anfang. Der Endbetrag entspricht ${nf(100 + p)} %.`),
        mc(Math.round((End * pt) / 1000), `Das sind ${pc(p)} vom Endbetrag. Die ${pc(p)} gelten aber für das Kapital am Anfang, nicht für den Endbetrag.`),
      ]),
      ...(withOne ? at(row, [mc(Math.round(End / (100 + p)), "Das ist erst 1 %. Rechne noch mal 100.")]) : []),
    ]).filter((x) => x.value >= 10);
  }
  return clean(K, [
    ...at(row, [
      mc(Math.round((Z * pt) / 1000), `Du hast ${pc(p)} von den Zinsen berechnet. Die Zinsen sind schon die ${pc(p)}, gesucht sind 100 %.`),
      mc(Math.round(Z * 100), `Teile erst durch ${nf(p)} (1 %), dann mal 100.`),
      mc(Math.round(Z / p), "Das ist erst 1 %. Rechne noch mal 100."),
    ]),
  ]).filter((x) => x.value >= 10);
}

/** Zeile „100 % + p % = …“ (Stufe 3): Prozentsatz, zu dem der Endbetrag gehört; row = Zeile „Neuer Prozentsatz“ im Lösungsweg */
function kpProzentLine(P: KpP, row: number): Content {
  const { p } = P;
  return text(`100 % + ${nf(p)} % = `, pgap(100 + p, [{ ...m(p, "Das sind nur die Zinsen. Der Endbetrag besteht aus dem Kapital (100 %) und den Zinsen."), row }, { ...m(100, "Das ist nur das Kapital. Die Zinsen kommen noch dazu."), row }]));
}

/** Lösungsweg-Zeilen „Gegeben und gesucht“ und „Neuer Prozentsatz“ (Stufe 3) */
function kpProzentWorked(P: KpP): WorkedLine[] {
  const { p, End = 0 } = P;
  return [
    wl("Gegeben und gesucht", `Gegeben: Endbetrag ${ec(End)} (Kapital und Zinsen zusammen), Zinssatz ${pc(p)}. Gesucht: K, das Kapital am Anfang. Es entspricht 100 %.`),
    wl("Neuer Prozentsatz", "Das Kapital sind 100 %, dazu kommen die Zinsen. Der Endbetrag gehört also zu mehr als 100 %.", { calc: [`100 % + ${pc(p)} = ${pc(100 + p)}`, `${pc(100 + p)} ≙ ${ec(End)}`] }),
  ];
}

export function kapitalDreisatz(level: Level, rng: Rng): Draft {
  const P = kpParams(level, rng);
  const { K, Z, p, End } = P;
  const s = End !== undefined ? 100 + p : p; // Prozentsatz der gegebenen Zeile
  const W = End ?? Z; // gegebener Betrag
  const one = W / s; // 1 % in Cent
  const Wtxt = ec(W);
  const sTxt = pc(s);
  const r0: DsRow = { left: [sTxt], right: [Wtxt] };
  const rOne = (right: DsRow["right"]): DsRow => ({ left: ["1 %"], right, op: [`: ${nf(s)}`] });
  const rG = (right: DsRow["right"], op: DsRow["op"] = ["· 100"]): DsRow => ({ left: ["100 %"], right, op });
  const ctx = "kapital-dreisatz: " + P.key;
  const fScale = isInt(s) ? 1 : 10; // Teilen durch eine Kommazahl: beide Zahlen mal 10
  const komma = fScale === 1 ? "" : ` Bei einer Kommazahl nimmst du beide Zahlen mal ${fScale}.`;
  const kommaCalc = fScale === 1 ? `${Wtxt} : ${nf(s)} = ${ec(one)}` : `${Wtxt} : ${nf(s)} = ${eu(r6(W / 10))} € : ${nf(r6(s * 10))} = ${ec(one)}`;
  const gegeben = wl("Gegeben und gesucht", `Gegeben: p % = ${pc(p)} ≙ Z = ${Wtxt}. Gesucht: K, das entspricht 100 %.${level === 1 ? " Zuerst rechnest du auf 1 %." : ""}`);
  const wlOne = (title: string, text0: string, withTable: boolean) => wl(title, text0, { calc: [kommaCalc], ...(withTable ? { show: [dreisatz(DS_W, [r0, rOne([ec(one)])])] } : {}) });
  const wlG = wl("Von 1 % auf 100 %", "Das Kapital sind 100 %, also 100-mal so viel wie 1 %. Du multiplizierst links und rechts mit 100.", { calc: [`${ec(one)} · 100 = ${ec(K)}`], show: [dsK(s, W, K)] });
  const wlAnswer = wl("Antwort", End !== undefined ? `Das Kapital am Anfang war ${ec(K)}.` : `Das Kapital beträgt ${ec(K)}.`);
  const oneMist = (row: number) => at(row, clean(one, [mc(Math.round((W * s) / 100), `Du hast ${sTxt} von ${Wtxt} berechnet. ${Wtxt} sind aber schon die ${sTxt}. Teile durch ${nf(s)}.`), mc(Math.round(W / 100), `Links stehen ${sTxt}, nicht 100 %. Teile durch ${nf(s)}.`)]));
  if (level === 1) {
    return {
      context: ctx,
      intro: [text(P.intro)],
      steps: [
        {
          ...step(
            `${Wtxt} Zinsen sind ${sTxt} des Kapitals. Berechne mit dem Dreisatz zuerst 1 %.`,
            [dreisatz(DS_W, [r0, { left: ["1 %"], right: [egap(one, oneMist(1))], op: [": ", ngap(s, undefined, [{ ...m(100, `Mit 100 kommst du von 1 % auf 100 %. Hier geht es von ${sTxt} auf 1 %.`), row: 1 }], 3)] }])],
            `Was musst du bei ${sTxt} links machen, um auf 1 % zu kommen? Dasselbe tust du rechts.`,
            `${sTxt} ≙ ${Wtxt}, also 1 % ≙ ${Wtxt} : ${nf(s)} = ${ec(one)}.`,
            `${sTxt} sind ${nf(s)} gleiche Teile, ein Teil ist 1 %. Wie groß ist dann ein Teil von ${Wtxt}?`,
          ),
          worked: [gegeben, wlOne(`Von ${sTxt} auf 1 %`, `${Wtxt} entsprechen ${sTxt}. Du teilst links und rechts durch ${nf(s)}, so kommst du auf 1 %.`, true)],
        },
        {
          ...step(
            "Rechne jetzt von 1 % auf 100 %.",
            [dreisatz(DS_W, [r0, rOne([ec(one)]), rG([egap(K, kpMist(P, 0))], ["· ", ngap(100, undefined, [{ ...m(s, `Mit ${nf(s)} kommst du von 1 % auf ${sTxt}. Gesucht sind aber 100 %. Nimm mal 100.`), row: 0 }], 3)])])],
            `Mit welcher Zahl kommst du von 1 % zu 100 %? Rechne rechts genauso mit ${ec(one)}.`,
            `${sTxt} ≙ ${Wtxt}, 1 % ≙ ${ec(one)}, also 100 % ≙ ${ec(K)}.`,
            `Du multiplizierst links und rechts mit derselben Zahl. Was ergibt ${ec(one)} mit dieser Zahl?`,
          ),
          worked: [wlG, wlAnswer],
        },
      ],
    };
  }
  if (level === 2) {
    return {
      context: ctx,
      intro: [text(P.intro)],
      steps: [{
        ...step(
          "Berechne das Kapital mit dem Dreisatz.",
          [dreisatz(DS_W, [r0, rOne([egap(one, oneMist(1))]), rG([egap(K, kpMist(P, 2))])])],
          `Du rechnest erst von ${sTxt} auf 1 %, dann auf 100 %. Wie rechnest du dabei links und rechts?`,
          `${sTxt} ≙ ${Wtxt}, 1 % ≙ ${ec(one)}, also 100 % ≙ ${ec(K)}.`,
          `Welche Zahl macht aus ${sTxt} genau 1 %?${fScale === 1 ? "" : ` Bei einer Kommazahl nimmst du beide Zahlen mal ${fScale}.`}`,
        ),
        worked: [gegeben, wlOne("Auf 1 % rechnen", `Die Zinsen ${Wtxt} entsprechen ${sTxt}. Du rechnest auf 1 % und dann auf 100 %.${komma}`, false), wlG, wlAnswer],
      }],
    };
  }
  // Stufe 3 wie pveraend-ursprungswert-dreisatz: erst 100 % + p %, dann Dreisatz von 105 % über 1 % auf 100 %
  const dsWorked = wl("Dreisatz", `Rechne von ${sTxt} auf 1 % und dann auf 100 %. Links und rechts rechnest du gleich.`, { calc: [kommaCalc, `${ec(one)} · 100 = ${ec(K)}`], show: [dsK(s, W, K)] });
  return {
    context: ctx,
    intro: [text(P.intro)],
    steps: [{
      ...step(
        `${P.ask ?? "Wie groß ist das Kapital?"} Rechne mit dem Dreisatz und dem Taschenrechner.`,
        [kpProzentLine(P, 1), dreisatz(DS_W, [r0, rOne([egap(one, oneMist(2))]), rG([egap(K, kpMist(P, 2, 1))])])],
        `Der Endbetrag ${Wtxt} besteht aus dem Kapital und den Zinsen. Zu welchem Prozentsatz gehört er?`,
        `Der Endbetrag ${Wtxt} entspricht ${sTxt}. 1 % sind ${ec(one)}, das Kapital ist ${ec(K)}.`,
        `Wie kommst du von 100 % und ${nf(p)} % zum Prozentsatz des Endbetrags? Rechne dann von ${sTxt} auf 1 % und auf 100 %.`,
      ),
      worked: [...kpProzentWorked(P), dsWorked, wlAnswer],
    }],
  };
}

export function kapitalFormel(level: Level, rng: Rng): Draft {
  const P = kpParams(level, rng);
  const { K, Z, p, End } = P;
  const s = End !== undefined ? 100 + p : p;
  const W = End ?? Z;
  const Wtxt = ec(W);
  const sTxt = pc(s);
  const Zc = W * 100; // Zähler W · 100 (Cent mal 100, als Euro-Zahl gelesen: W in Euro · 100)
  const fScale = isInt(s) ? 1 : 10;
  const formelTex = End !== undefined ? "K = \\frac{W \\cdot 100}{p}" : FORMEL_K;
  const formelIntro: Content[] = End !== undefined
    ? [text("Formel für das Kapital"), { t: "math", tex: formelTex }, text("K ist das Kapital. W ist der Wert, der zu p gehört (hier der Endbetrag). p ist die Zahl vor dem Prozentzeichen, ohne %.")]
    : [text("Formel für das Kapital"), { t: "math", tex: formelTex }, text("K ist das Kapital, Z sind die Zinsen. p ist die Zahl vor dem Prozentzeichen, ohne %.")];
  const hintShow: Content[] = [text("Beispiel mit anderen Zahlen: 5 % sind 3 €"), { t: "math", tex: "K = \\frac{3\\,\\text{€} \\cdot 100}{5}" }];
  const wName = End !== undefined ? "W" : "Z";
  // Zeilen des Lösungswegs: Stufe 3 hat vorweg „Gegeben“ (0) und „Neuer Prozentsatz“ (1), danach Einsetzen (2), Ausrechnen (3)
  const rEin = level === 3 ? 2 : 1;
  const rAus = rEin + 1 + (fScale === 1 ? 0 : 1);
  const slotW = (row: number) => egap(W, at(row, clean(W, [mc(Math.round(s * 100), `${nf(s)} ist die Prozentzahl p. In den Zähler gehört der Betrag ${wName}.`), mc(K, `Das ist das gesuchte Kapital K. In den Zähler gehört ${wName}.`)])));
  const slotS = (row: number) => ngap(s, undefined, at(row, [m(r6(W / 100), "Im Nenner steht p, nicht der Betrag. p ist die Zahl vor dem Prozentzeichen."), m(100, "Die 100 steht schon im Zähler. Im Nenner steht p, die Zahl vor dem Prozentzeichen.")]), 3);
  const slotK = (row: number) => egap(K, clean(K, [
    ...(End !== undefined ? kpMist(P, row, 1, false) : at(row, [mc(Math.round(W / s), "Du hast mal 100 vergessen. Im Zähler steht Z · 100."), mc(Math.round((W * s) / 100), `Du hast ${pc(s)} von ${Wtxt} berechnet. Das ist die Formel für Z, nicht für K.`)])),
    ...at(row, [mc(Zc, "Du hast nur den Zähler berechnet. Teile noch durch p."), mc(Math.round(Zc * s), "Du hast mit p multipliziert. Teile den Zähler durch p.")]),
  ]).filter((x) => x.value >= 10));
  const einsetzen = `${End !== undefined ? "K = \\frac{W \\cdot 100}{p}" : "K = \\frac{Z \\cdot 100}{p}"} = \\frac{${TE(W / 100)} \\cdot 100}{${tn(s)}}`;
  const ausrechnen = `K = \\frac{${TE(W)}}{${tn(s)}} = ${TE(K / 100)}`;
  const gegeben = End !== undefined
    ? wl("Gegeben und gesucht", `Gegeben: Endbetrag ${Wtxt} (Kapital und Zinsen zusammen), Zinssatz ${pc(p)}. Gesucht: K, das Kapital am Anfang. Es entspricht 100 %.`)
    : wl("Gegeben und gesucht", `Gegeben: Z = ${Wtxt}, p % = ${pc(p)}. Gesucht: K, das entspricht 100 %.`);
  const wlAnswer = wl("Antwort", End !== undefined ? `Das Kapital am Anfang war ${ec(K)}.` : `Das Kapital beträgt ${ec(K)}.`);
  const komma = fScale === 1 ? [] : [wl("Kommazahl vermeiden", `Erweitere mit ${fScale}, dann steht im Nenner keine Kommazahl.`, { math: `\\frac{${TE(W)}}{${tn(s)}} = \\frac{${TE(W * fScale)}}{${tn(r6(s * fScale))}}` })];
  const ausLine = wl("Ausrechnen", `Rechne den Zähler aus und teile durch p.`, { math: fScale === 1 ? ausrechnen : `K = \\frac{${TE(W * fScale)}}{${tn(r6(s * fScale))}} = ${TE(K / 100)}` });
  const ctx = "kapital-formel: " + P.key;
  const intro = [text(`${P.intro} Berechne das Kapital mit der Formel.`), ...formelIntro];
  if (level === 1) {
    return {
      context: ctx,
      intro,
      steps: [
        {
          ...step(
            "Gib Z und p % an.",
            [text("Zinsen Z = ", egap(Z, [{ ...mc(Math.round(p * 100), "Das ist der Prozentsatz p %. Z sind die Zinsen, hier mit der Einheit €."), row: 1 }])), text("Prozentsatz p % = ", pgap(p, [{ ...m(r6(Z / 100), "Das sind die Zinsen Z. Der Prozentsatz hat das Prozentzeichen."), row: 1 }]))],
            `Im Text stehen ${pc(p)} und ${Wtxt}. Welche Angabe hat das Prozentzeichen, welche sind die Zinsen?`,
            `Z ist ${Wtxt} und p % ist ${pc(p)}.`,
            "Schau auf die Formel über der Aufgabe. Welche Angabe gehört zu Z, welche zu p?",
          ),
          worked: [gegeben, wl("Eintragen", "Du trägst Z und p % ein. Gesucht ist das Kapital K, das Ganze (100 %).", { calc: [`Z = ${Wtxt}`, `p % = ${pc(p)}`] })],
        },
        {
          ...step(
            "Setze Z und p in die Formel ein.",
            [{ t: "math", tex: "K = \\frac{\\slot{0} \\cdot 100}{\\slot{1}}", slots: [slotW(1), slotS(1)] }],
            `Schau in die Formel. Welche der Zahlen ${en(W)} und ${nf(s)} steht im Zähler, welche im Nenner?`,
            `Im Zähler steht ${en(W)} · 100, im Nenner ${nf(s)}.`,
            `Oben steht der Betrag mal 100, unten die Prozentzahl ohne %. Welche der Zahlen ${en(W)} und ${nf(s)} ist der Betrag?`,
          ),
          hintShow,
          worked: [wl("Formel", "1 % ist Z : p. Das Kapital sind 100 %, also 100-mal 1 %. Darum steht Z · 100 im Zähler und p im Nenner.", { math: formelTex }), wl("Formel einsetzen", `Du setzt Z = ${Wtxt} oben und p = ${nf(s)} unten ein.`, { math: `K = \\frac{${TE(W / 100)} \\cdot 100}{${tn(s)}}` })],
        },
        {
          ...step(
            "Rechne K aus.",
            [{ t: "math", tex: `K = \\frac{${TE(W / 100)} \\cdot 100}{${tn(s)}} = \\frac{\\slot{0}}{${tn(s)}} = \\slot{1}`, slots: [egap(Zc, at(0, clean(Zc, [mc(W, "Du hast mal 100 vergessen. Im Zähler steht Z · 100."), mc(K, "Das ist schon das Ergebnis K. Hier steht der Zähler Z · 100.")]))), slotK(1)] }],
            `Was steht im Zähler, wenn du ${en(W)} einsetzt? Wie geht es dann weiter?`,
            `${en(W)} · 100 = ${nf(W)}, dann ${nf(W)} : ${nf(s)} = ${en(K)}.`,
            "Rechne zuerst den Zähler aus. Das Ergebnis teilst du dann durch p.",
          ),
          hintShow,
          worked: [wl("Zähler ausrechnen", "Du rechnest zuerst Z mal 100.", { calc: [`${Wtxt} · 100 = ${E(W)}`] }), wl("Durch p teilen", `Jetzt teilst du den Zähler durch ${nf(s)}.`, { math: ausrechnen }), wlAnswer],
        },
      ],
    };
  }
  if (level === 2) {
    return {
      context: ctx,
      intro,
      steps: [{
        ...step(
          "Setze ein und rechne aus.",
          [{ t: "math" as const, tex: "K = \\frac{\\slot{0} \\cdot 100}{\\slot{1}} = \\slot{2}", slots: [slotW(rEin), slotS(rEin), slotK(rAus)] }],
          `Welche Zahl ist Z, welche ist p? Wie setzt du ${Wtxt} und ${nf(s)} in die Formel ein?`,
          `Im Zähler steht ${en(W)} · 100, im Nenner ${nf(s)}. Das Ergebnis ist ${ec(K)}.`,
          "Das Z steht im Zähler, das p im Nenner. Welche Zahl der Aufgabe gehört wohin?",
        ),
        hintShow,
        worked: [gegeben, wl("Einsetzen", "Du setzt Z oben und p unten ein. 1 % ist Z : p, das Kapital sind 100 %, also 100-mal 1 %.", { math: einsetzen }), ...komma, ausLine, wlAnswer],
      }],
    };
  }
  // Stufe 3 wie pveraend-ursprungswert-formel: erst 100 % + p %, dann K = (W · 100)/p mit p = 105
  return {
    context: ctx,
    intro,
    steps: [{
      ...step(
        `${P.ask ?? "Wie groß ist das Kapital?"} Setze in die Formel ein und rechne mit dem Taschenrechner.`,
        [kpProzentLine(P, 1), { t: "math" as const, tex: `K = \\frac{\\slot{0} \\cdot 100}{${tn(s)}} = \\slot{1}`, slots: [slotW(rEin), slotK(rAus)] }],
        `Der Endbetrag ${Wtxt} ist W. Zu welchem Prozentsatz p gehört er?`,
        `Der Endbetrag entspricht ${sTxt}. K = ${en(W)} · 100 : ${nf(s)} = ${en(K)}.`,
        `Wie kommst du von 100 % und ${nf(p)} % zum Prozentsatz p? Er steht im Nenner.`,
      ),
      hintShow,
      worked: [...kpProzentWorked(P), wl("Formel einsetzen", `Du setzt W = ${Wtxt} oben und p = ${nf(s)} unten ein. p ist die Zahl vor dem Prozentzeichen.`, { math: einsetzen }), ausLine, wlAnswer],
    }],
  };
}
