// Klasse 7 · Kapitel 2, Abschnitt 2.4 Prozentsatz (siehe f7-k2-prozent.ts).

import type { Content, Inline, Level, Mistake, Rng, SelectGap, Step, WorkedLine } from "../types";
import { keyless } from "@schule/luecken/src/content/helpers";
import { texNum as tx } from "@schule/luecken/src/content/math";
import { pick, randInt, text } from "./util-k1b";
import { fgap, fr, gcd, m } from "./util-k7b";
import { NAMES, alsoPct, dreisatz, fmt, mkStep as step, nf, ngap, pc, pc1, pgap, type DsRow } from "./util-f7-k2";
import { Draft, draw, selM, choiceM, roundRemarks, isInt, maxDec, r6, roundTo, PCTX, pickPGW, qn, qd, mr, qu, MEHR_CTX } from "./f7-k2-basis";

// ===========================================================================
// 2.4 Prozentsatz
// ===========================================================================

// ---- Hilfen für Lösungswege und Meldungen (nur diese Datei) -----------------------

/** Prozentzeichen in TeX */
const PCS = "\\,\\%";
/** Schritt mit ausführlichem Lösungsweg */
const wk = (s: Step, worked: WorkedLine[]): Step => ({ ...s, worked });
/** Fehlerhinweise einer Zeile des Lösungswegs zuordnen */
const rw = (list: Mistake[], row: number): Mistake[] => list.map((x) => ({ ...x, row }));
/** „ist“ bei 1, sonst „sind“ */
const verb = (n: number) => (n === 1 ? "ist" : "sind");
/** Bruch als Text im Tipp (wird als Formel gesetzt) */
const ft = (a: number, b: number) => `$\\frac{${tx(a)}}{${tx(b)}}$`;
/** Kettenrechnung untereinander: erste Zeile „lhs = r1“, dann „= r2“ usw. (je Zeile höchstens zwei Gleichheitszeichen) */
const chain = (lhs: string, rhs: string[]) => `\\begin{aligned} ${lhs} &= ${rhs[0]}${rhs.slice(1).map((r) => ` \\\\ &= ${r}`).join("")} \\end{aligned}`;
/** Ergebnis p, bei nicht abbrechendem Wert auf drei Stellen abgeschnitten (mit „…“), als TeX und als Text */
function cut3(p: number): { tex: string; txt: string } {
  if (maxDec(p, 3)) return { tex: tx(p), txt: nf(p) };
  const c = Math.floor(p * 1000 + 1e-7) / 1000;
  return { tex: `${tx(c)}\\ldots`, txt: `${nf(c)}…` };
}
/** Prozentwert der Zeile „1 ≙ …“ im Dreisatz: ausgerechnet, sonst als 100 % : G */
const oneRight = (G: number) => (maxDec(100 / G, 3) ? pc(100 / G) : `100 % : ${fmt(G)}`);
/** „Gegeben … Gesucht …“ für p % */
const gegebenP = (G: string, W: string) => `Gegeben: G = ${G}, W = ${W}. Gesucht: p %.`;
/** Lücke für p in einer Formel („p = … · 100 = …“): nur die Zahl, das Prozentzeichen steht erst in der Antwort */
const pnum = (p: number, mistakes?: Mistake[]) => ngap(p, undefined, mistakes);
const TWO_WAYS = "Dafür gibt es zwei Wege. Du brauchst nur einen davon.";
/** Dreisatz-Schema für p % (Wert | Prozent), ausgefüllt und ohne Lücken */
const dsP = (G: number, lg: string, l1: string, lw: string, W: number, pRight: string, one = oneRight(G)): Content =>
  dreisatz(["Wert", "Prozent"], [
    { left: [lg], right: ["100 %"] },
    { left: [l1], right: [one], op: [`: ${fmt(G)}`] },
    { left: [lw], right: [pRight], op: [`· ${nf(W)}`] },
  ]);
/** Rechnung unter dem Dreisatz-Schema bis zum Ergebnis */
const dsCalc = (G: number, W: number, result: string) => `100 % : ${fmt(G)} · ${nf(W)} = ${result}`;
/** Zahl mit Einheit als TeX */
const tU = (x: number, u?: string) => tx(x) + (u ? `\\,\\text{${u}}` : "");
/** Formel p = W/G · 100 eingesetzt als TeX (zwei Gleichheitszeichen), mit Einheit u */
const formelP = (W: number, G: number, p: number, u?: string) => chain("p", [`\\frac{${tU(W, u)}}{${tU(G, u)}} \\cdot 100`, alsoPct(tx(p))]);
const FORMEL_P: Content = { t: "math", tex: "p = \\frac{W}{G} \\cdot 100", label: "p gleich W durch G mal 100" };
/** Einzahl für Einheiten im Dreisatz-Schema („1 Kind“) */
const ONE: Record<string, string> = { Kinder: "1 Kind", Punkte: "1 Punkt", Seiten: "1 Seite", Mitglieder: "1 Mitglied", Jugendliche: "1 Jugendlicher", Äpfel: "1 Apfel", Taschenlampen: "1 Taschenlampe", Lose: "1 Los", Stimmen: "1 Stimme", Aufgaben: "1 Aufgabe", Fragen: "1 Frage", Einwohner: "1 Einwohner", Plätze: "1 Platz", Abonnenten: "1 Abonnent", Personen: "1 Person", Menschen: "1 Mensch", Schüler: "1 Schüler", "Läuferinnen und Läufer": "1 Läuferin oder Läufer", "Schülerinnen und Schüler": "1 Schülerin oder Schüler" };
const oneOf = (u: string) => ONE[u] ?? `1 ${u}`;

/** Fehlerhinweise bei gesuchtem p, mit den Zahlen der Aufgabe (ds = Dreisatz-Übung: Hinweis ohne Formel) */
function pFehler(G: number, W: number, p: number, row: number, ds = false, gl = nf(G), wl = nf(W)): Mistake[] {
  return rw([
    ...mr((G / W) * 100, ds ? `Du hast mit dem Teil (${wl}) statt mit dem Ganzen (${gl}) gerechnet. Das Ganze entspricht 100 %.` : `Du hast durch den Teil geteilt. Das Ganze (${gl}) kommt nach unten. Teile den Teil (${wl}) durch das Ganze (${gl}).`),
    m(r6(100 - p), "Das ist der Rest bis 100 %. Gesucht sind die Prozent des Teils, nicht der Rest."),
    m(r6(W), `Der Teil ist ${wl}. Gesucht ist, wie viel Prozent der Teil vom Ganzen ist.`),
  ], row);
}

/** Einheit mit Einzahl und Dativ („1 Kind“, „von 20 Kindern“) */
interface SU { u: string; one: string; dat: string }
const SATZ_UNITS: SU[] = [
  { u: "Kinder", one: "1 Kind", dat: "Kindern" },
  { u: "Punkte", one: "1 Punkt", dat: "Punkten" },
  { u: "Aufgaben", one: "1 Aufgabe", dat: "Aufgaben" },
  { u: "kg", one: "1 kg", dat: "kg" },
  { u: "€", one: "1 €", dat: "€" },
  { u: "km", one: "1 km", dat: "km" },
  { u: "Stimmen", one: "1 Stimme", dat: "Stimmen" },
  { u: "m²", one: "1 m²", dat: "m²" },
  { u: "Seiten", one: "1 Seite", dat: "Seiten" },
];

// prozentsatz-dreisatz --------------------------------------------------------

export function prozentsatzDreisatz(level: Level, rng: Rng): Draft {
  const su = pick(rng, SATZ_UNITS);
  const q = (x: number) => `${fmt(x)} ${su.u}`;
  let G: number;
  let W: number;
  if (level === 1) {
    G = pick(rng, [20, 25, 50]);
    // nicht W = G/2 (der Rest wäre dieselbe Zahl wie p) und nicht W = 1 (dann wären zwei Zeilen gleich)
    W = draw(() => randInt(rng, 1, G - 1), (w) => w * 2 !== G && w !== 1);
  } else if (level === 2) {
    ({ G, W } = draw(() => {
      const g = pick(rng, [120, 280, 750, 150, 240, 400, 360, 600, 80, 160, 125, 300, 450, 640]);
      return { G: g, W: randInt(rng, 2, g - 1) };
    }, (x) => x.W * 2 !== x.G && (isInt((x.W * 100) / x.G) && ((x.W * 100) / x.G) % 5 !== 0 || (isInt((x.W * 100) / x.G) && rng() < 0.2))));
  } else {
    ({ G, W } = draw(() => {
      const g = randInt(rng, 30, 900);
      return { G: g, W: randInt(rng, Math.ceil(g * 0.05), Math.floor(g * 0.95)) };
    }, (x) => !maxDec((x.W * 100) / x.G, 1)));
  }
  const p = r6((W * 100) / G);
  const qW = (x: number) => (x === 1 ? su.one : q(x));
  const gDat = `${fmt(G)} ${su.dat}`;
  const r0: DsRow = { left: [q(G)], right: ["100 %"] };
  const gegeben = gegebenP(q(G), qW(W));
  if (level === 1) {
    const one = 100 / G;
    return {
      steps: [
        wk(step(
          `Wie viel Prozent sind ${qW(W)} von ${gDat}? Berechne mit dem Dreisatz zuerst, wie viel Prozent ${su.one} ist.`,
          [dreisatz(["Wert", "Prozent"], [r0, { left: [su.one], right: [pgap(one, [{ ...m(G, `${su.one} ist nur ein kleiner Teil von ${gDat}. Du teilst 100 % durch ${G}.`), row: 1 }])], op: [": ", ngap(G, undefined, [{ ...m(100, `Links stehen ${q(G)}. Um auf ${su.one} zu kommen, teilst du durch ${G}.`), row: 1 }], 3)] }])],
          `Wie kommst du von ${gDat} auf ${su.one}, und was machst du dann bei 100 %? Beides steht in einer Zeile.`,
          `Du teilst 100 % durch ${G}. Dann weißt du, wie viel Prozent ${su.one} ist.`,
          `Durch welche Zahl musst du ${q(G)} teilen, damit ${su.one} bleibt? Dasselbe machst du bei 100 %.`,
        ), [
          { title: "Gegeben und gesucht", text: `${gegeben} ${q(G)} entsprechen 100 %.` },
          { title: `Auf ${su.one} kommen`, text: `Du teilst ${q(G)} durch ${G}. Dasselbe machst du bei 100 %.`, calc: [`100 % : ${G} = ${pc(one)}`], show: [dreisatz(["Wert", "Prozent"], [r0, { left: [su.one], right: [pc(one)], op: [`: ${G}`] }])] },
        ]),
        wk(step(
          `Rechne jetzt auf ${qW(W)} hoch.`,
          [dreisatz(["Wert", "Prozent"], [r0, { left: [su.one], right: [pc(one)], op: [`: ${G}`] }, { left: [qW(W)], right: [pgap(p, pFehler(G, W, p, 0, true, q(G), q(W)))], op: ["· ", ngap(W, undefined, [], 3)] }])],
          `Wie kommst du in der letzten Zeile von ${su.one} auf ${qW(W)}? Dasselbe machst du bei ${pc(one)}.`,
          `Du multiplizierst ${pc(one)} mit ${W}. Das ergibt ${pc(p)}.`,
          `Mit welcher Zahl musst du ${su.one} malnehmen, um ${qW(W)} zu erhalten?`,
        ), [
          { title: `Auf ${qW(W)} hochrechnen`, text: `Von ${su.one} kommst du mit mal ${W} auf ${qW(W)}. Dasselbe machst du bei ${pc(one)}.`, calc: [`${pc(one)} · ${W} = ${pc(p)}`], show: [dsP(G, q(G), su.one, qW(W), W, pc(p), pc(one))] },
          { title: "Antwort", text: `${qW(W)} ${verb(W)} ${pc(p)} von ${gDat}.` },
        ]),
      ],
    };
  }
  const rounded = roundTo(p, 1);
  const cut = cut3(p);
  const warumRow = 2;
  const lastRow: DsRow = { left: [q(W)], right: level === 3 ? ["≈ ", { ...pgap(rounded, [{ ...m(r6(Math.floor(p * 10) / 10), "Schau beim Runden auf die Hundertstel. Ab 5 wird aufgerundet."), row: 1 }, ...pFehler(G, W, p, 1, true, q(G), q(W)).map((x) => ({ ...x, value: roundTo(x.value, 1) })), ...rw(roundRemarks(p, rounded, "Richtig gerechnet. Runde noch auf Zehntel."), 1)]), round: 1, roundLabel: "auf Zehntel" }] : [pgap(p, pFehler(G, W, p, 1, true, q(G), q(W)))], op: ["· ", ngap(W, undefined, rw([m(G, `Du gehst von ${su.one} auf ${q(W)}. Also mal ${W}, nicht mal ${G}.`)], 1), 3)] };
  const worked: WorkedLine[] = [
    { title: "Gegeben und gesucht", text: `${gegeben} ${q(G)} entsprechen 100 %.` },
    { title: "Dreisatz", text: `Du gehst von ${gDat} auf ${su.one} und dann auf ${q(W)}. Links und rechts rechnest du gleich.${level === 3 ? " Du rechnest mit dem Taschenrechner und rundest auf Zehntel." : " Hier rechnest du zuerst mal W und dann durch G, das ist leichter."}`, calc: level === 3 ? [`100 % : ${G} · ${W} = ${cut.txt} % ≈ ${pc1(rounded)}`] : [`100 % · ${W} = ${fmt(100 * W)} %`, `${fmt(100 * W)} % : ${G} = ${pc(p)}`], show: [dsP(G, q(G), su.one, q(W), W, level === 3 ? `≈ ${pc1(rounded)}` : pc(p), `100 % : ${fmt(G)}`)] },
    ...(level === 3 ? [{ title: `Warum zuerst auf ${su.one}?`, text: `Von ${su.one} kommst du mit mal ${W} leicht auf ${q(W)}. Darum rechnest du zuerst auf ${su.one}.` }] : []),
    { title: "Antwort", text: `${q(W)} ${verb(W)} ${level === 3 ? `etwa ${pc1(rounded)}` : pc(p)} von ${gDat}.` },
  ];
  return {
    steps: [wk(step(
      level === 3 ? `Wie viel Prozent sind ${q(W)} von ${gDat}? Rechne mit dem Taschenrechner. Runde auf Zehntel.` : `Wie viel Prozent sind ${q(W)} von ${gDat}? Ergänze das Dreisatz-Schema.`,
      [dreisatz(["Wert", "Prozent"], [r0, { left: [su.one], right: [`100 % : ${G}`], op: [`: ${G}`] }, lastRow]), ...(level === 3 ? [text(`Warum rechnest du zuerst auf ${su.one}? `), whyDs(rng, su.one, q(W), W, oneRight(G), warumRow)] : [])],
      level === 3
        ? `Wie kommst du von ${gDat} auf ${su.one} und dann auf ${q(W)}? Du rechnest mit dem Taschenrechner.`
        : `Die Zeile für ${su.one} ist vorgegeben. Wie kommst du von ${su.one} auf ${q(W)}, links und rechts?`,
      `${q(G)} entsprechen 100 %. Du teilst durch ${G} und multiplizierst mit ${W}. Das ergibt ${level === 3 ? `etwa ${pc1(rounded)}` : pc(p)}.`,
      level === 3
        ? `Die Zeile für ${su.one} liefert einen Wert, mit dem du leicht weiterrechnest. Wie kommst du dann auf ${q(W)}?`
        : `Du musst 100 % durch ${G} teilen und mal ${W} nehmen. Was rechnest du leichter, zuerst mal ${W} oder zuerst durch ${G}?`,
    ), worked)],
  };
}

/** Warum-Frage der Stufe 3 (Dreisatz): Optionen etwa gleich lang, Ablenker sind echte Fehlvorstellungen; Fehler zeigen auf die Begründungszeile */
function whyDs(rng: Rng, one: string, qw: string, W: number, oneVal: string, row: number): Content {
  const c = choiceM(rng, `Weil du von ${one} mit mal ${W} auf ${qw} kommst.`, [
    [`Weil ${one} immer genau 1 % vom Ganzen ist.`, `${one} ist nicht 1 %. In der Zeile steht ${oneVal}.`],
    [`Weil du von ${one} mit : ${W} auf ${qw} kommst.`, `Von ${one} auf ${qw} wird es mehr. Du multiplizierst mit ${W}, du teilst nicht.`],
  ]);
  return c.t === "choice" && c.mistakes ? { ...c, mistakes: c.mistakes.map((x) => ({ ...x, row })) } : c;
}

// prozentsatz-bruch -----------------------------------------------------------

const BRUCH_UNITS = [
  { u: "kg", one: "1 kg", dat: "kg" }, { u: "€", one: "1 €", dat: "€" }, { u: "m", one: "1 m", dat: "m" }, { u: "Kinder", one: "1 Kind", dat: "Kindern" },
  { u: "Punkte", one: "1 Punkt", dat: "Punkten" }, { u: "l", one: "1 l", dat: "l" }, { u: "Fragen", one: "1 Frage", dat: "Fragen" }, { u: "Lose", one: "1 Los", dat: "Losen" },
];

/** Ausgangsbruch W/G als Lücken (Stolperstelle: vertauscht), Zeile 0 = Gegeben */
const startFrac = (W: number, G: number) => fr(fgap(W, [{ ...m(G, "Oben steht der Teil (Prozentwert), unten das Ganze (Grundwert)."), row: 0 }]), fgap(G, [{ ...m(W, "Unten steht das Ganze (Grundwert), oben der Teil."), row: 0 }]));

/** Lösungsweg im Bruch-Weg: Bruch W/G, (kürzen), auf den Nenner 100 (bzw. 1000, 10000) erweitern, Prozent */
function bruchWorked(W: number, G: number, p: number, unitW: string, unitG: string, ans: string, den100 = 100): WorkedLine[] {
  const gg = gcd(W, G), a = W / gg, b = G / gg;
  const lines: WorkedLine[] = [{ title: "Gegeben und gesucht", text: `Gegeben: G = ${unitG}, W = ${unitW}. Gesucht: p %. Den Anteil schreibst du als Bruch W durch G.` }];
  let cur = `\\frac{${tx(W)}}{${tx(G)}}`;
  let nn = W, dd = G;
  const x100 = den100 === 100 && G > 100 && G % 100 === 0 && W % (G / 100) === 0 ? G / 100 : 0;
  if (x100) {
    lines.push({ title: "Auf den Nenner 100 kürzen", text: `Du teilst Zähler und Nenner durch ${x100}. Dann steht unten 100.`, calc: [`${fmt(W)} : ${x100} = ${W / x100}`, `${fmt(G)} : ${x100} = 100`], math: `${cur} = \\frac{${tx(W / x100)}}{100} = ${tx(p)}${PCS}` });
    nn = W / x100; dd = 100;
  } else if (gg > 1 && (den100 !== 100 || 100 % G !== 0)) {
    lines.push({ title: "Kürzen", text: `Du teilst Zähler und Nenner durch ${gg}.`, calc: [`${fmt(W)} : ${gg} = ${a}`, `${fmt(G)} : ${gg} = ${b}`], math: `${cur} = \\frac{${tx(a)}}{${tx(b)}}` });
    nn = a; dd = b; cur = `\\frac{${tx(a)}}{${tx(b)}}`;
  }
  if (x100) {
    // Nenner steht schon da
  } else if (den100 === 100) {
    if (dd === 100) lines.push({ title: "Nenner 100", text: "Im Nenner steht schon 100. Prozent heißt Hundertstel.", math: `${cur} = ${tx(p)}${PCS}` });
    else {
      const f = 100 / dd;
      lines.push({ title: "Auf den Nenner 100 erweitern", text: `Du erweiterst mit ${f}, damit unten 100 steht. Prozent heißt Hundertstel.`, calc: [`100 : ${dd} = ${f}`], math: chain(cur, [`\\frac{${tx(nn)} \\cdot ${tx(f)}}{${tx(dd)} \\cdot ${tx(f)}}`, `\\frac{${tx(p)}}{100} = ${tx(p)}${PCS}`]) });
    }
  } else {
    const f = den100 / dd, num = nn * f, t = den100 / 100;
    lines.push({ title: `Auf den Nenner ${fmt(den100)} erweitern`, text: `${dd} ist kein Teiler von 100, aber von ${fmt(den100)}. Du erweiterst mit ${f}.`, calc: [`${fmt(den100)} : ${dd} = ${f}`], math: `${cur} = \\frac{${tx(nn)} \\cdot ${tx(f)}}{${tx(dd)} \\cdot ${tx(f)}} = \\frac{${tx(num)}}{${tx(den100)}}` });
    lines.push({ title: "Auf den Nenner 100 bringen", text: `Du teilst Zähler und Nenner durch ${t}. Unten steht dann 100. Prozent heißt Hundertstel, also sind es ${nf(p)} %.`, calc: [`${fmt(den100)} : ${t} = 100`, `${fmt(num)} : ${t} = ${nf(p)}, also ${nf(p)} %`] });
  }
  lines.push({ title: "Antwort", text: ans });
  return lines;
}

export function prozentsatzBruch(level: Level, rng: Rng): Draft {
  const bu = pick(rng, BRUCH_UNITS);
  const uW = (x: number) => (x === 1 ? bu.one : `${fmt(x)} ${bu.u}`);
  const ans = (W: number, G: number, p: number) => `${uW(W)} ${verb(W)} ${pc(p)} von ${fmt(G)} ${bu.dat}.`;
  if (level === 1) {
    const G = pick(rng, [2, 4, 5, 10, 20, 25, 50]);
    const k = pick(rng, [1, 1, 1, 10, 100].filter((x) => G * x <= 1000));
    const g = G * k;
    const W = draw(() => randInt(rng, 1, G - 1), () => true) * k;
    const p = (W * 100) / g;
    const worked = bruchWorked(W, g, p, uW(W), `${fmt(g)} ${bu.u}`, ans(W, g, p));
    const rowErw = worked.length - 2;
    const direct = 100 % g === 0;
    return {
      steps: [wk(step(
        `Wie viel Prozent sind ${uW(W)} von ${fmt(g)} ${bu.dat}? Schreibe als Bruch mit dem Nenner 100.`,
        [text(fr(W, g), " = ", fr(fgap(p, [
          { ...m(W, "Du hast nur den Nenner auf 100 gebracht. Multipliziere auch den Zähler mit derselben Zahl."), row: rowErw },
          { ...m(r6(W / g), "Das ist die Dezimalzahl. In Prozent: mal 100."), row: rowErw },
        ]), 100), " = ", pgap(p, [
          { ...m(W, "Du hast nur den Nenner auf 100 gebracht. Multipliziere auch den Zähler mit derselben Zahl."), row: rowErw },
          { ...m(r6(W / g), "Das ist die Dezimalzahl. In Prozent: mal 100."), row: rowErw },
        ]))],
        direct && g !== 100 ? `Wie bringst du den Nenner ${g} auf 100? Was musst du dann mit dem Zähler tun?` : g === 100 ? `Im Nenner steht schon 100. Was bedeuten ${fmt(W)} von 100 in Prozent?` : `Durch welche Zahl kannst du ${fmt(W)} und ${fmt(g)} beide teilen? Dann steht unten eine Zahl, mit der du leicht auf 100 kommst.`,
        `Bringe den Bruch auf den Nenner 100. Der Zähler ist dann der Prozentsatz. Das sind ${pc(p)}.`,
        direct && g !== 100
          ? `Welche Zahl macht aus ${g} die 100? Was passiert dann mit dem Zähler ${fmt(W)}?`
          : g === 100
            ? "Prozent heißt Hundertstel. Wie viele Hundertstel sind das?"
            : `Prüfe die Teiler von ${fmt(W)}. Welcher davon teilt auch ${fmt(g)}?`,
      ), worked)],
    };
  }
  if (level === 2) {
    const b = pick(rng, [2, 4, 5, 10, 20, 25, 50]);
    const a = randInt(rng, 1, b - 1);
    if (gcd(a, b) !== 1) return prozentsatzBruch(level, rng);
    const k = draw(() => pick(rng, [3, 6, 7, 9, 12, 14, 15, 18, 24, 30, 35, 40]), (x) => 100 % (b * x) !== 0 && b * x <= 1500);
    const W = a * k;
    const G = b * k;
    const p = (a * 100) / b;
    const worked = bruchWorked(W, G, p, uW(W), `${fmt(G)} ${bu.u}`, ans(W, G, p));
    return {
      steps: [wk(step(
        `Wie viel Prozent sind ${uW(W)} von ${fmt(G)} ${bu.dat}? Schreibe als Bruch, kürze vollständig und erweitere auf den Nenner 100.`,
        [text(startFrac(W, G), " = ", { frac: { num: fgap(a, [{ ...m(W, "Du hast nur den Nenner gekürzt. Teile auch den Zähler durch dieselbe Zahl."), row: 1 }]), den: fgap(b, [{ ...m(G, "Du hast nur den Zähler gekürzt. Teile auch den Nenner durch dieselbe Zahl."), row: 1 }]), reduce: "error" } }, " = ", fr(fgap(p), 100), " = ", pgap(p, [{ ...m(a, `Erweitere ${ft(a, b)} auf Hundertstel.`), row: 2 }, ...mr((G * 100) / W, `Du hast Teil und Ganzes vertauscht. Oben steht ${fmt(W)}, unten ${fmt(G)}.`).map((x) => ({ ...x, row: 2 }))]))],
        `Durch welche Zahl kannst du ${fmt(W)} und ${fmt(G)} beide teilen? Das ist der erste Schritt in dieser Zeile.`,
        `Kürze den Bruch vollständig und erweitere ihn dann auf den Nenner 100. Der Zähler ist der Prozentsatz. Das sind ${pc(p)}.`,
        `Prüfe die Teiler von ${fmt(W)}. Welcher davon teilt auch ${fmt(G)}?`,
      ), worked)],
    };
  }
  const b = pick(rng, [8, 16, 40]);
  const a = draw(() => randInt(rng, 1, b - 1), (x) => gcd(x, b) === 1);
  const k = pick(rng, [1, 1, 2, 3, 5]);
  const W = a * k;
  const G = b * k;
  const den = 1000 % b === 0 ? 1000 : 10000;
  const num = (a * den) / b;
  const p = r6((a * 100) / b);
  const worked = bruchWorked(W, G, p, uW(W), `${fmt(G)} ${bu.u}`, ans(W, G, p), den);
  const rowErw = worked.length - 3;
  const parts: Inline[] = [startFrac(W, G), " = "];
  if (k > 1) parts.push({ frac: { num: fgap(a, [{ ...m(W, "Kürze zuerst vollständig."), row: 1 }]), den: fgap(b, [{ ...m(G, "Kürze zuerst vollständig."), row: 1 }]), reduce: "error" } }, " = ");
  parts.push(fr(fgap(num, [], 5), den), " = ", pgap(p, [{ ...m(num, `Der Nenner ist ${fmt(den)}, nicht 100. Teile den Zähler durch ${fmt(den / 100)}.`), row: rowErw + 1 }, { ...m(r6(p * 10), `Du hast den Zähler nur durch ${fmt(den / 1000)} geteilt. Unten muss 100 stehen, also teilst du durch ${fmt(den / 100)}.`), row: rowErw + 1 }, { ...m(r6(p / 10), `Du hast den Zähler durch ${fmt(den / 10)} geteilt. Der Nenner ${fmt(den)} wird durch ${fmt(den / 100)} zu 100. Dann teilst du auch den Zähler durch ${fmt(den / 100)}.`), row: rowErw + 1 }]));
  return {
    steps: [wk(step(
      `Wie viel Prozent sind ${uW(W)} von ${fmt(G)} ${bu.dat}? Schreibe als Bruch.${k > 1 ? " Kürze, dann erweitere" : " Erweitere"} auf den Nenner ${fmt(den)}.`,
      [text(...parts)],
      k > 1
        ? `Durch welche Zahl kannst du ${fmt(W)} und ${fmt(G)} beide teilen? Danach erweiterst du auf den Nenner ${fmt(den)}.`
        : `${b} ist kein Teiler von 100, aber von ${fmt(den)}. Mit welcher Zahl erweiterst du ${b} auf ${fmt(den)}?`,
      `Erweitere auf den Nenner ${fmt(den)}. Teile dann Zähler und Nenner durch ${fmt(den / 100)}, bis unten 100 steht. Das sind ${pc(p)}.`,
      k > 1
        ? `Prüfe die Teiler von ${fmt(W)}. Welcher davon teilt auch ${fmt(G)}?`
        : `Das machst du auch beim Zähler. Wie lautet dann der Zähler?`,
    ), worked)],
  };
}

// prozentsatz-einheiten -------------------------------------------------------

interface UPair { big: string; small: string; f: number; bigName: string; key: string; ctx: (W: string, G: string) => string; pMax?: number; one?: boolean; gbs?: number[]; minW?: number }

const UPAIRS: Record<1 | 2 | 3, UPair[]> = {
  1: [
    { big: "h", small: "min", f: 60, bigName: "h", key: "zeit", ctx: (W, G) => `Von ${G} Training sind ${W} Aufwärmen.`, gbs: [1, 2, 3], pMax: 30 },
    { big: "h", small: "min", f: 60, bigName: "h", key: "film", ctx: (W, G) => `Ein Kinobesuch dauert ${G}. Davon sind ${W} Werbung.`, gbs: [2, 3], pMax: 15 },
    { big: "h", small: "min", f: 60, bigName: "h", key: "hausaufgaben", ctx: (W, G) => `Emil lernt ${G} für eine Klassenarbeit. ${W} davon übt er Vokabeln.`, gbs: [1, 2, 3], pMax: 60 },
    { big: "€", small: "ct", f: 100, bigName: "€", key: "geld", ctx: (W, G) => `Von ${G} Taschengeld gibt Ben ${W} für ein Brötchen aus.`, gbs: [2, 3, 4, 5, 10], pMax: 30 },
    { big: "€", small: "ct", f: 100, bigName: "€", key: "porto", ctx: (W, G) => `Eine Bestellung kostet ${G}. Davon sind ${W} Porto.`, gbs: [10, 12, 15, 20, 25, 30, 40, 50], pMax: 20, minW: 100 },
  ],
  2: [
    { big: "m", small: "cm", f: 100, bigName: "m", key: "band", ctx: (W, G) => `Von ${G} Geschenkband schneidet Mia ${W} ab.`, gbs: [1.5, 2, 2.5, 3, 4, 5] },
    { big: "l", small: "ml", f: 1000, bigName: "l", key: "wasser", ctx: (W, G) => `Eine Trinkflasche fasst ${G}. Ole hat schon ${W} getrunken.`, gbs: [0.5, 0.75, 1, 1.5] },
    { big: "kg", small: "g", f: 1000, bigName: "kg", key: "mehl", ctx: (W, G) => `Von ${G} Mehl braucht Emma ${W} für einen Kuchen.`, gbs: [1, 2, 2.5, 5], pMax: 50 },
    { big: "km", small: "m", f: 1000, bigName: "km", key: "lauf", ctx: (W, G) => `Die Laufstrecke beim Schulfest ist ${G} lang. Nach ${W} steht ein Getränkestand.`, gbs: [1, 1.5, 2, 2.5, 3, 4, 5] },
  ],
  3: [
    { big: "dm²", small: "cm²", f: 100, bigName: "dm²", key: "flaeche", ctx: (W, G) => `Auf ein Stück Karton von ${G} klebt Mia ein Foto mit ${W}.`, pMax: 60 },
    { big: "m²", small: "dm²", f: 100, bigName: "m²", key: "beet", ctx: (W, G) => `Von einem Beet mit ${G} sind ${W} mit Kräutern bepflanzt.` },
    { big: "m³", small: "dm³", f: 1000, bigName: "m³", key: "volumen", ctx: (W, G) => `Ein Wassertank fasst ${G}. Darin sind ${W} Regenwasser.` },
    { big: "dm³", small: "cm³", f: 1000, bigName: "dm³", key: "wuerfel", ctx: (W, G) => `Ein Karton hat ${G} Volumen. Ein Päckchen darin hat ${W}.` },
    { big: "Wochen", small: "h", f: 168, bigName: "Woche", key: "woche", ctx: (W) => `Die Stadtbücherei ist ${W} pro Woche geöffnet.`, one: true, pMax: 30 },
    { big: "Wochen", small: "h", f: 168, bigName: "Woche", key: "woche2", ctx: (W) => `Das Jugendzentrum ist ${W} pro Woche geöffnet.`, one: true, pMax: 30 },
    { big: "Tage", small: "min", f: 1440, bigName: "Tag", key: "tag", ctx: (W) => `Tim ist an einem Tag ${W} mit dem Rad unterwegs.`, one: true, pMax: 10 },
    { big: "Tage", small: "min", f: 1440, bigName: "Tag", key: "handy", ctx: (W) => `Frieda nutzt ihr Handy an einem Tag ${W}.`, one: true, pMax: 12.5 },
    { big: "dm²", small: "cm²", f: 100, bigName: "dm²", key: "heft", ctx: (W, G) => `Eine Heftseite hat ${G}. Ein Aufkleber darauf bedeckt ${W}.`, pMax: 30 },
    { big: "m²", small: "dm²", f: 100, bigName: "m²", key: "wand", ctx: (W, G) => `Eine Pinnwand ist ${G} groß. Ein Plakat darauf bedeckt ${W}.`, pMax: 60 },
    { big: "m³", small: "dm³", f: 1000, bigName: "m³", key: "container", ctx: (W, G) => `Ein Container fasst ${G}. Darin liegen schon ${W} Laub.` },
    { big: "dm³", small: "cm³", f: 1000, bigName: "dm³", key: "aquarium", ctx: (W, G) => `Ein kleines Aquarium fasst ${G}. Eine Deko-Figur darin nimmt ${W} ein.`, pMax: 10 },
  ],
};

export function prozentsatzEinheiten(level: Level, rng: Rng): Draft {
  const pair = pick(rng, UPAIRS[level]);
  const { Gb, W } = draw(() => {
    const gb = pair.one ? 1 : pair.gbs ? pick(rng, pair.gbs) : randInt(rng, 1, 5);
    const gs = r6(gb * pair.f);
    const ps = level === 3 ? [0.5, 1, 1.5, 2, 2.5, 3.5, 4, 5, 7.5, 10, 12.5, 25, 30] : [2, 4, 5, 10, 15, 20, 25, 30, 40, 50, 60, 75];
    const pp = pick(rng, ps.filter((v) => v <= (pair.pMax ?? 100)));
    return { Gb: gb, W: r6((gs * pp) / 100) };
  }, (x) => isInt(x.W) && x.W >= (pair.minW ?? 1) && !(level === 3 && !pair.one && x.Gb === 1));
  const Gs = r6(Gb * pair.f);
  const p = r6((W * 100) / Gs);
  const bigTxt = pair.big === "Wochen" ? "1 Woche" : pair.big === "Tage" ? "1 Tag" : `${nf(Gb)} ${pair.big}`;
  const smallTxt = `${fmt(W)} ${pair.small}`;
  const noConv = r6((W * 100) / Gb);
  const gsTxt = `${fmt(Gs)} ${pair.small}`;
  // Zeile „Umrechnen“ im Lösungsweg: eigene Zeile vor der Prozentrechnung
  const convCalc = pair.f === 168
    ? ["1 Woche = 7 · 24 h", "1 Woche = 168 h"]
    : pair.f === 1440
      ? ["1 Tag = 24 · 60 min", `1 Tag = ${fmt(1440)} min`]
      : [`1 ${pair.bigName} = ${fmt(pair.f)} ${pair.small}`, ...(Gb !== 1 ? [`${bigTxt} = ${nf(Gb)} · ${fmt(pair.f)} ${pair.small} = ${gsTxt}`] : [])];
  const convLine: WorkedLine = { title: "Umrechnen", text: `Beide Größen brauchen dieselbe Einheit. Du rechnest ${bigTxt} in ${pair.small} um.`, calc: convCalc };
  const gegeben = `Gegeben: G = ${bigTxt}, W = ${smallTxt}. Gesucht: p %.`;
  const wegDreisatz: WorkedLine = { title: "Weg 1: Dreisatz", text: `Du rechnest mit ${gsTxt} ≙ 100 %.`, calc: [dsCalc(Gs, W, pc(p))], show: [dsP(Gs, gsTxt, `1 ${pair.small}`, smallTxt, W, pc(p))] };
  const wegFormel: WorkedLine = { title: "Weg 2: Formel", text: "Du setzt W und G in die Formel ein.", math: formelP(W, Gs, p, pair.small) };
  const antwort = (g: string): WorkedLine => ({ title: "Antwort", text: `${smallTxt} ${verb(W)} ${pc(p)} von ${g}.` });
  const faktor = `1 ${pair.bigName} entspricht ${fmt(pair.f)} ${pair.small}. Du hast mit einem anderen Faktor gerechnet.`;
  const convMist: Mistake[] = pair.f === 60
    ? [m(Gb * 100, "Eine Stunde hat sechzig Minuten, nicht einhundert. Du zählst in Sechzigern.")]
    : pair.f === 168
      ? [m(24, "Eine Woche hat sieben Tage zu je vierundzwanzig Stunden.")]
      : pair.f === 1440
        ? [m(60, "Ein Tag hat vierundzwanzig Stunden zu je sechzig Minuten."), m(24 * 100, "Du rechnest zuerst in Stunden um und dann mal sechzig Minuten.")]
        : pair.small === "cm²" || pair.small === "dm²" || pair.small === "cm³" || pair.small === "dm³"
          ? [m(Gb * 10, faktor), m(Gb * 100, faktor), m(Gb * 1000, faktor)]
          : [m(Gb * (pair.f === 1000 ? 100 : 1000), faktor)];
  const pMist = (row: number) => rw([m(noConv, `Rechne zuerst beide Angaben in ${pair.small}. Das Ganze ist ${gsTxt}.`), m(r6((Gs / W) * 100), `Du hast durch den Teil geteilt. Das Ganze (${gsTxt}) kommt nach unten. Teile ${fmt(W)} durch ${fmt(Gs)}.`)], row);
  const conv = (row: number) => text(`${bigTxt} = `, ngap(Gs, pair.small, rw(convMist.filter((x) => x.value !== Gs), row), 6));
  const intro = [text(pair.ctx(smallTxt, bigTxt))];
  const expl = `Rechne zuerst in ${pair.small} um. Dann sind ${smallTxt} von ${gsTxt} genau ${pc(p)}.`;
  const wordUnit = (pair.small === "min" ? "Minuten" : pair.small === "ct" ? "Cent" : pair.small);
  if (level === 1) {
    return {
      context: "einheiten: " + pair.key,
      intro,
      steps: [
        wk(step(
          `Rechne ${bigTxt} in ${pair.small} um.`,
          [conv(1)],
          Gb === 1 ? `Das Ganze ist ${bigTxt}, der Teil ${smallTxt}. Was musst du angleichen, bevor du rechnest?` : `Wie viele ${wordUnit} sind 1 ${pair.bigName === "h" ? "Stunde" : pair.bigName}? Damit rechnest du ${bigTxt} um.`,
          `${bigTxt} sind ${gsTxt}.`,
          Gb === 1 ? `Wie viele ${wordUnit} hat 1 ${pair.bigName === "h" ? "Stunde" : pair.bigName}? Damit rechnest du ${bigTxt} in ${pair.small} um.` : `1 ${pair.bigName === "h" ? "Stunde" : pair.bigName} hat ${fmt(pair.f)} ${wordUnit}. Wie rechnest du damit ${bigTxt} um?`,
        ), [{ title: "Gegeben und gesucht", text: gegeben }, convLine]),
        wk(step(
          "Wie viel Prozent sind das?",
          [text(`${smallTxt} von ${gsTxt} = `, pgap(p, pMist(1)))],
          `Beide Größen sind jetzt in ${pair.small}. Welche Zahl ist das Ganze, ${fmt(Gs)} oder ${fmt(W)}?`,
          `Beide Angaben sind jetzt in ${pair.small}. Dann sind ${smallTxt} von ${gsTxt} genau ${pc(p)}.`,
          `Du kannst mit dem Dreisatz rechnen (${gsTxt} entsprechen 100 %) oder mit der Formel für p.`,
        ), [
          { title: "Gegeben und gesucht", text: `Gegeben: G = ${gsTxt}, W = ${smallTxt}. Gesucht: p %. ${TWO_WAYS}` },
          wegDreisatz, wegFormel, antwort(gsTxt),
        ]),
      ],
    };
  }
  return {
    context: "einheiten: " + pair.key,
    intro,
    steps: [wk(step(
      pair.one ? `Rechne in dieselbe Einheit um. Wie viel Prozent ${pair.big === "Wochen" ? "einer Woche" : "eines Tages"} sind das?` : "Rechne in dieselbe Einheit um. Wie viel Prozent sind das?",
      [conv(1), text(`${smallTxt} von ${bigTxt} = `, pgap(p, pMist(2)))],
      pair.f === 168
        ? "Wie viele Stunden hat 1 Tag, und wie viele Tage hat 1 Woche?"
        : pair.f === 1440
          ? "Wie viele Stunden hat 1 Tag, und wie viele Minuten hat 1 Stunde?"
          : `Wie viele ${pair.small} sind 1 ${pair.bigName}? Welche Zahl ist dann das Ganze G?`,
      expl,
      pair.f === 168
        ? "Eine Woche hat 7 Tage. Wie rechnest du damit die Stunden aus?"
        : pair.f === 1440
          ? "Ein Tag hat 24 Stunden. Wie rechnest du damit die Minuten aus?"
          : Gb !== 1
            ? `Rechne zuerst 1 ${pair.bigName} in ${pair.small} um. Wie geht es dann mit ${bigTxt} weiter?`
            : `Rechne zuerst 1 ${pair.bigName} in ${pair.small} um. Welche der beiden Größen ist dann das Ganze G?`,
    ), [
      { title: "Gegeben und gesucht", text: `${gegeben} ${TWO_WAYS}` },
      convLine,
      wegDreisatz,
      wegFormel,
      antwort(bigTxt),
    ])],
  };
}

// prozentsatz-sachaufgabe -----------------------------------------------------

interface BigCtx { key: string; t: (G: string, W: string) => string; q: string; G: [number, number]; f: [number, number]; u: string; a: (p: string) => string }

const BIG_CTX: BigCtx[] = [
  { key: "landkreis", t: (G, W) => `Ein Landkreis hat ${G} Einwohner. ${W} davon sind älter als 65 Jahre.`, q: "Wie viel Prozent der Einwohner sind älter als 65?", G: [120000, 380000], f: [0.18, 0.3], u: "Einwohner", a: (p) => `${p} der Einwohner sind älter als 65 Jahre.` },
  { key: "stadion", t: (G, W) => `Ein Stadion hat ${G} Plätze. Beim Heimspiel kommen ${W} Zuschauer.`, q: "Wie viel Prozent der Plätze sind besetzt?", G: [18000, 52000], f: [0.45, 0.99], u: "Plätze", a: (p) => `${p} der Plätze sind besetzt.` },
  { key: "zeitung", t: (G, W) => `Eine Zeitung hat ${G} Abonnenten. ${W} davon lesen sie nur noch online.`, q: "Wie viel Prozent lesen nur online?", G: [40000, 150000], f: [0.1, 0.6], u: "Abonnenten", a: (p) => `${p} der Abonnenten lesen nur noch online.` },
  { key: "marathon", t: (G, W) => `Beim Stadtlauf melden sich ${G} Läuferinnen und Läufer an. ${W} kommen ins Ziel.`, q: "Wie viel Prozent kommen ins Ziel?", G: [2000, 9000], f: [0.82, 0.98], u: "Läuferinnen und Läufer", a: (p) => `${p} der Läuferinnen und Läufer kommen ins Ziel.` },
  { key: "wahl", t: (G, W) => `In einer Stadt dürfen ${G} Menschen wählen. ${W} gehen zur Wahl.`, q: "Wie hoch ist die Wahlbeteiligung in Prozent?", G: [60000, 240000], f: [0.42, 0.8], u: "Menschen", a: (p) => `Die Wahlbeteiligung beträgt ${p}.` },
  { key: "schulen", t: (G, W) => `In einem Landkreis gibt es ${G} Schülerinnen und Schüler. ${W} davon fahren mit dem Bus.`, q: "Wie viel Prozent fahren mit dem Bus?", G: [15000, 48000], f: [0.2, 0.6], u: "Schülerinnen und Schüler", a: (p) => `${p} der Schülerinnen und Schüler fahren mit dem Bus.` },
];

/** Lösungsweg „p gesucht“: Gegeben/Gesucht, Dreisatz und Formel (bei onlyFormula nur die Formel), Antwortsatz */
function sachWorked(G: number, W: number, p: number, u: string, answer: string, rounded?: number): WorkedLine[] {
  const gu = qu(G, u), wu = qu(W, u);
  const cut = cut3(p);
  const shown = rounded === undefined ? pc(p) : `≈ ${pc1(rounded)}`;
  if (rounded !== undefined) {
    return [
      { title: "Gegeben und gesucht", text: `${gegebenP(gu, wu)} ${TWO_WAYS} Du rechnest mit dem Taschenrechner und rundest auf Zehntel.` },
      { title: "Weg 1: Dreisatz", text: `Du rechnest mit ${gu} ≙ 100 %.`, calc: [dsCalc(G, W, `${cut.txt} % ≈ ${pc1(rounded)}`)], show: [dsP(G, gu, oneOf(u), wu, W, `≈ ${pc1(rounded)}`)] },
      { title: "Weg 2: Formel", text: "Du setzt W und G in die Formel ein.", math: `\\begin{aligned} p &= \\frac{${tU(W, u)}}{${tU(G, u)}} \\cdot 100 \\\\ &= ${cut.tex} \\\\ &\\approx ${alsoPct(tx(rounded))} \\end{aligned}` },
      { title: "Antwort", text: answer },
    ];
  }
  return [
    { title: "Gegeben und gesucht", text: `${gegebenP(gu, wu)} ${TWO_WAYS}` },
    { title: "Weg 1: Dreisatz", text: `Du rechnest mit ${gu} ≙ 100 %.`, calc: [dsCalc(G, W, shown)], show: [dsP(G, gu, oneOf(u), wu, W, shown)] },
    { title: "Weg 2: Formel", text: "Du setzt W und G in die Formel ein.", math: formelP(W, G, p, u) },
    { title: "Antwort", text: answer },
  ];
}

export function prozentsatzSach(level: Level, rng: Rng): Draft {
  if (level === 3) {
    if (rng() < 0.3) {
      // nicht „jede zweite“: 50 % wäre dieselbe Zahl wie der Rest
      const k = draw(() => pick(rng, [2, 4, 5, 10, 20]), (x) => x !== 2);
      const word = { 2: "zweite", 4: "vierte", 5: "fünfte", 10: "zehnte", 20: "zwanzigste" }[k as 2 | 4 | 5 | 10 | 20];
      const G = draw(() => pick(rng, [20, 24, 28, 30, 32, 40, 60, 80, 100, 120, 200, 400]), (g) => g % k === 0 && g / k >= 2 && g !== 100);
      const c = pick(rng, [
        { key: "haustier", t: `Jedes ${word} der ${G} Kinder im Jahrgang hat eine Katze.`, u: "Kinder" },
        { key: "los", t: `Bei der Tombola ist jedes ${word} der ${G} Lose ein Gewinn.`, u: "Lose" },
        { key: "apfel", t: `In einer Kiste mit ${G} Äpfeln ist jeder ${word} Apfel angedrückt.`, u: "Äpfel" },
        { key: "schrauben", t: `Bei einem Test mit ${G} Taschenlampen ist jede ${word} defekt.`, u: "Taschenlampen" },
      ]);
      const W = G / k;
      const pk = 100 / k;
      const worked: WorkedLine[] = [
        { title: "Gegeben und gesucht", text: `Gegeben: G = ${G} ${c.u}, davon 1 von je ${k}. Gesucht: Anzahl W und p %.` },
        { title: "Anzahl", text: `Bei 1 von je ${k} bildest du Gruppen zu je ${k}. Du teilst G durch ${k}.`, calc: [`${G} ${c.u} : ${k} = ${W} ${c.u}`] },
        { title: "Anteil", text: `1 von je ${k} ist der Bruch 1 durch ${k}. Du erweiterst ihn auf den Nenner 100.`, calc: [`100 : ${k} = ${100 / k}`], math: chain(`\\frac{1}{${k}}`, [`\\frac{1 \\cdot ${100 / k}}{${k} \\cdot ${100 / k}}`, `\\frac{${100 / k}}{100} = ${100 / k}${PCS}`]) },
        { title: "Antwort", text: `Es sind ${W} ${c.u}. Das sind ${pc(pk)} der ${G} ${c.u}.` },
      ];
      return {
        context: "jeder-x-te: " + c.key,
        intro: [text(c.t)],
        steps: [wk(step(
          "Wie viele sind das, und wie viel Prozent?",
          [text("Anzahl: ", ngap(G / k, c.u, [{ ...m(k, `„1 von je ${k}“ heißt: ${G} geteilt durch ${k}.`), row: 1 }])), text("Anteil: ", pgap(100 / k, [{ ...m(k, `1 von je ${k} ist der Bruch 1 durch ${k}. Wie viel Prozent sind das?`), row: 2 }, { ...m(G / k, "Das ist die Anzahl. Gesucht ist der Anteil in Prozent."), row: 2 }]))],
          `Was bedeutet 1 von je ${k}? Wie viele ${c.u} gehören zu einer Gruppe, und wie viele Gruppen entstehen?`,
          `Du teilst ${G} durch ${k}. Der Anteil ist 1 von ${k}, also ${pc(pk)}.`,
          `Welcher Bruch ist 1 von je ${k}? Wie rechnest du ihn in Prozent um?`,
        ), worked)],
      };
    }
    const c = pick(rng, BIG_CTX);
    const G = randInt(rng, c.G[0] / 10, c.G[1] / 10) * 10;
    const W = draw(() => randInt(rng, Math.round(G * c.f[0]), Math.round(G * c.f[1])), (w) => !maxDec((w * 100) / G, 1));
    const p = (W * 100) / G;
    const rounded = roundTo(p, 1);
    return {
      context: "gross: " + c.key,
      intro: [text(c.t(fmt(G), fmt(W)))],
      steps: [wk(step(
        `${c.q} Rechne mit dem Taschenrechner. Runde auf Zehntel.`,
        [text("Anteil: ", pgap(rounded, rw([m(r6(Math.floor(p * 10) / 10), "Schau auf die Hundertstel. Ab 5 wird aufgerundet."), ...pFehler(G, W, p, 1).map((x) => ({ ...x, value: roundTo(x.value, 1) })), ...roundRemarks(p, rounded, "Richtig gerechnet. Runde noch auf Zehntel.")], 2)))],
        `Von welcher der beiden Zahlen ${fmt(G)} und ${fmt(W)} wird der Anteil gebildet? Diese Zahl ist G.`,
        `Du teilst ${fmt(W)} durch ${fmt(G)}. Das Ergebnis rechnest du in Prozent um und rundest auf Zehntel. Das sind ${pc1(rounded)}.`,
        `Du kannst mit dem Dreisatz rechnen (${fmt(G)} ≙ 100 %) oder mit der Formel für p. Was ist hier W, was ist G?`,
      ), sachWorked(G, W, p, c.u, ((a) => a[0].toUpperCase() + a.slice(1))(c.a(`etwa ${pc1(rounded)}`)), rounded))],
    };
  }
  if (level === 2) {
    const c = pick(rng, MEHR_CTX.filter((x) => x.u !== "€" && x.u !== "min"));
    const n = pick(rng, [3, 4]);
    const groups = c.groups.slice(0, n);
    const { G, ps } = draw(() => {
      const g = pick(rng, c.G);
      const xs: number[] = [];
      let left = 100;
      for (let i = 0; i < n - 1; i++) {
        const x = pick(rng, [5, 10, 15, 20, 25, 30, 35, 40, 45, 50].filter((v) => v <= left - 5 * (n - 1 - i)));
        xs.push(x);
        left -= x;
      }
      xs.push(left);
      return { G: g, ps: xs };
    }, (x) => x.ps.every((pp) => pp >= 5 && isInt((x.G * pp) / 100)) && new Set(x.ps).size === n);
    const counts = ps.map((pp) => (G * pp) / 100);
    const gu = `${fmt(G)} ${c.u}`;
    const first = `${fmt(counts[0])} ${c.u}`;
    const done: Content = { t: "table", head: [[""], [c.head], ["Anteil"]], rows: [...groups.map((g, i) => [[g], [fmt(counts[i])], [pc(ps[i])]]), [["zusammen"], [fmt(G)], ["100 %"]]] };
    return {
      context: "umfrage: " + c.key,
      intro: [text(c.t(fmt(G)))],
      steps: [wk(step(
        "Berechne die Anteile in Prozent.",
        [{ t: "table", head: [[""], [c.head], ["Anteil"]], rows: [...groups.map((g, i) => [[g], [fmt(counts[i])], [pgap(ps[i], pFehler(G, counts[i], ps[i], 1))]]), [["zusammen"], [fmt(G)], ["100 %"]]] }],
        `Das Ganze G ist die Gesamtzahl ${fmt(G)}. Wie gehst du vor, um zum Beispiel ${fmt(counts[0])} von ${fmt(G)} in Prozent anzugeben?`,
        `Du rechnest jede Anzahl in Prozent von ${fmt(G)} um. Zusammen ergibt das 100 %.`,
        `Du kannst mit dem Dreisatz (${fmt(G)} ≙ 100 %) oder mit der Formel für p rechnen. Ist ${fmt(counts[0])} hier W oder G?`,
      ), [
        { title: "Gegeben und gesucht", text: `Gegeben: G = ${gu} (alle zusammen) und die Anzahl jeder Gruppe. Gesucht: p % für jede Gruppe. Hier siehst du die erste Gruppe, ${groups[0]}. ${TWO_WAYS}` },
        { title: "Weg 1: Dreisatz", text: `Du rechnest mit ${gu} ≙ 100 %. Das Schema gilt für ${groups[0]}.`, calc: [dsCalc(G, counts[0], pc(ps[0]))], show: [dsP(G, gu, oneOf(c.u), first, counts[0], pc(ps[0]))] },
        { title: "Weg 2: Formel", text: `Du setzt W und G für ${groups[0]} in die Formel ein.`, math: formelP(counts[0], G, ps[0], c.u) },
        { title: "Alle Gruppen", text: "Die anderen Gruppen rechnest du genauso. Alle Anteile zusammen ergeben 100 %.", show: [done] },
        { title: "Antwort", text: `Die Anteile an ${qd(G, c.u)} sind ${groups.map((g, i) => `${g} ${pc(ps[i])}`).join(", ")}.` },
      ])],
    };
  }
  const { ctx, p, G, W, N } = pickPGW(rng, [5, 10, 20, 25, 30, 40, 60, 75, 15, 80], 0, PCTX.filter((c) => c.key !== "daten"));
  const aP = ctx.aP(N);
  const u = ctx.u;
  return {
    context: "prozentsatz: " + ctx.key,
    intro: [text(ctx.p(qn(G, ctx.u), qn(W, ctx.u), N))],
    steps: [wk(step(
      ctx.qP(N),
      [text(aP[0], pgap(p, pFehler(G, W, p, 1)), aP[1])],
      `Welche der Zahlen ${nf(G)} und ${nf(W)} ist das Ganze G, welche der Teil W?`,
      `Das Ganze G sind ${qu(G, u)}, der Teil W sind ${qu(W, u)}. Du rechnest W in Prozent von G.`,
      `Du kannst mit dem Dreisatz rechnen (${nf(G)} ≙ 100 %) oder mit der Formel für p.`,
    ), sachWorked(G, W, p, u, `${qu(W, u)} sind ${pc(p)} von ${qd(G, u)}.`))],
  };
}

// prozentsatz-vergleichen -----------------------------------------------------

const CLASS_TOPICS = [
  { key: "instrument", t: "spielen ein Instrument" },
  { key: "haustier", t: "haben ein Haustier" },
  { key: "verein", t: "sind in einem Sportverein" },
  { key: "brille", t: "tragen eine Brille" },
  { key: "fahrrad", t: "kommen mit dem Fahrrad" },
  { key: "fruehstueck", t: "frühstücken vor der Schule nicht" },
];

/**
 * Sachskizze (F054): das erste Viereck maßstäblich mit seinen Maßen, das zweite daneben ohne Maße, im Verhältnis p % gezeichnet
 * (bei p < 20 % mit 20 % und dem Hinweis „nicht maßstäblich“). solved = Lösungsweg: das zweite mit seinen Seitenlängen.
 */
function twoRects(a: number, b: number, shape: string, p: number, solved?: { a2: number; b2: number }): Content {
  const k = Math.min(4.6 / a, 3.4 / b), w = a * k, h = b * k, x = 1.4, y = 1.1, x2 = x + w + 1.4;
  const f = Math.max(p, 20) / 100, w2 = w * f, h2 = h * f;
  const P = (u: number, v: number): [number, number] => [u, v];
  return keyless({ t: "sketch", width: x2 + Math.max(w2, 2.2) + 0.6, height: y + h + 0.6, items: [
    { k: "rect", at: [x, y], w, h, fill: "accent" },
    { k: "dim", from: [x, y], to: [x + w, y], offset: -0.6, label: `${a} cm` },
    ...(shape === "Rechteck" ? [{ k: "dim" as const, from: P(x, y), to: P(x, y + h), offset: 0.6, label: `${b} cm` }] : []),
    { k: "text", at: [x + w / 2, y + h + 0.15], text: `erstes ${shape}`, place: "n", bold: true },
    { k: "rect", at: [x2, y], w: w2, h: h2, dashed: !solved, color: solved ? "coral" : "muted", ...(solved ? { fill: "coral" as const } : {}) },
    { k: "text", at: [x2 + w2 / 2, y + h2 + 0.15], text: "zweites", place: "n", bold: true },
    ...(solved ? [
      { k: "dim" as const, from: P(x2, y), to: P(x2 + w2, y), offset: -0.6, label: `${nf(solved.a2)} cm`, color: "coral" as const },
      ...(shape === "Rechteck" ? [{ k: "dim" as const, from: P(x2 + w2, y), to: P(x2 + w2, y + h2), offset: -0.6, label: `${nf(solved.b2)} cm`, color: "coral" as const }] : []),
    ] : []),
    ...(p < 20 ? [{ k: "text" as const, at: P(x2 + w2 / 2, y - (solved ? 1.3 : 0.15)), text: "nicht maßstäblich", place: "s" as const, color: "muted" as const }] : []),
  ] });
}

/** w von n als Kette: Bruch aufstellen, (wenn n kein Teiler von 100 ist) kürzen, auf den Nenner 100 erweitern, Prozent */
function anteilKette(w: number, n: number, row: number): Inline[] {
  const g = gcd(w, n), a = w / g, b = n / g, p = (w * 100) / n;
  const halb = rw([m(w, "Du hast nur den Nenner auf 100 gebracht. Multipliziere auch den Zähler mit derselben Zahl.")], row);
  return [
    fr(fgap(w, rw([m(n, "Oben steht der Teil, unten das Ganze (die ganze Klasse).")], row)), fgap(n, rw([m(w, "Unten steht das Ganze (die ganze Klasse), oben der Teil.")], row))),
    " = ",
    ...(100 % n === 0 ? [] : [{ frac: { num: fgap(a), den: fgap(b), reduce: "remark" as const } }, " = "]),
    fr(fgap(p, halb), 100),
    " = ",
    pgap(p, pFehler(n, w, p, row, false, String(n), String(w))),
  ];
}

/** dieselbe Kette als Formel (Lösungsweg), Zeile für Zeile */
function anteilTex(w: number, n: number): string {
  const g = gcd(w, n), a = w / g, b = n / g, p = (w * 100) / n;
  const [nn, dd] = 100 % n === 0 ? [w, n] : [a, b];
  const f = 100 / dd;
  const rhs = [...(100 % n === 0 ? [] : [`\\frac{${tx(a)}}{${tx(b)}}`]), `\\frac{${tx(nn)} \\cdot ${tx(f)}}{${tx(dd)} \\cdot ${tx(f)}}`, `\\frac{${tx(p)}}{100} = ${tx(p)}${PCS}`];
  return chain(`\\frac{${tx(w)}}{${tx(n)}}`, rhs);
}
/** Zweiter Tipp „kürzen oder erweitern“ ohne Lückenzahl (als Frage) */
function kuerzeTipp(w: number, n: number): string {
  if (100 % n === 0) return `Mit welcher Zahl wird ${n} zu 100? Damit erweiterst du Zähler und Nenner.`;
  return `Durch welche Zahl kannst du ${w} und ${n} beide teilen? Danach erweiterst du auf den Nenner 100.`;
}

export function prozentsatzVergleichen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const shape = pick(rng, ["Quadrat", "Quadrat", "Rechteck"]);
    const p = pick(rng, [10, 20, 30, 40, 50, 60, 70, 80, 90]);
    const a = draw(() => pick(rng, [10, 20, 30, 40, 50, 60, 80, 100]), (x) => x !== 100 && isInt((x * p) / 100));
    const b = shape === "Rechteck" ? draw(() => pick(rng, [10, 20, 30, 40, 50]), (x) => x !== a && isInt((x * p) / 100)) : a;
    const a2 = (a * p) / 100;
    const b2 = (b * p) / 100;
    const A = a * b;
    const A2 = a2 * b2;
    const q = r6((A2 * 100) / A);
    const sides = shape === "Quadrat" ? `die Seitenlänge ${a} cm` : `die Seiten ${a} cm und ${b} cm`;
    return {
      context: "flaeche: " + shape,
      intro: [text(`Ein ${shape} hat ${sides}. Ein zweites ${shape} hat ${shape === "Quadrat" ? "Seiten" : "Seiten"}, die nur ${p} % so lang sind.`), twoRects(a, b, shape, p)],
      steps: [
        {
          ...step(
          "Berechne die Seitenlängen und Flächeninhalte.",
          [
            text(`Seiten des zweiten ${shape}s: `, ngap(a2, "cm", [{ ...m(a, "Das ist noch die Seite des ersten " + shape + "s."), row: 1 }]), ...(shape === "Rechteck" ? [" und ", ngap(b2, "cm", [{ ...m(b, "Das ist noch die Seite des ersten " + shape + "s."), row: 1 }])] : [])),
            text("Fläche des ersten: ", ngap(A, "cm²")),
            text("Fläche des zweiten: ", ngap(A2, "cm²", [{ ...m(r6((A * p) / 100), `Du hast ${p} % der Fläche genommen. Rechne die Fläche aus den neuen Seitenlängen aus.`), row: 2 }])),
          ],
          `Was ist hier das Ganze, und wie rechnest du ${p} % davon aus? Mach es zuerst mit der Seite ${a} cm.`,
          `Du rechnest ${p} % von jeder Seite aus. Dann ist Fläche gleich Länge mal Breite.`,
          `Mit den neuen Seiten rechnest du die Fläche des zweiten ${shape}s. Wie geht das?`,
          ),
          worked: [
            { title: "Gegeben und gesucht", text: `Gegeben: erstes ${shape} mit ${shape === "Quadrat" ? `der Seitenlänge ${a} cm` : `den Seiten ${a} cm und ${b} cm`}. Das zweite hat Seiten mit ${p} % der Länge. Gesucht: die neuen Seiten und beide Flächen.` },
            { title: "Neue Seiten", text: `Die alte Seite ist das Ganze (100 %). Du rechnest ${p} % davon aus.`, calc: shape === "Rechteck" ? [`${a} cm : 100 · ${p} = ${nf(a2)} cm`, `${b} cm : 100 · ${p} = ${nf(b2)} cm`] : [`${a} cm : 100 · ${p} = ${nf(a2)} cm`], show: [twoRects(a, b, shape, p, { a2, b2 })] },
            { title: "Flächen", text: `Fläche gleich Länge mal Breite. Erst das erste, dann das zweite ${shape}.`, calc: [`${a} cm · ${b} cm = ${fmt(A)} cm²`, `${nf(a2)} cm · ${nf(b2)} cm = ${nf(A2)} cm²`] },
          ],
        },
        wk(step(
          "Wie viel Prozent der ersten Fläche hat das zweite?",
          [text(`${nf(A2)} cm² von ${fmt(A)} cm² = `, pgap(q, rw([m(p, `Die Seiten sind ${p} % so lang. Die Fläche schrumpft aber stärker, weil beide Seiten kleiner werden.`), ...mr((A / A2) * 100, `Du hast Teil und Ganzes vertauscht. Das Ganze ist ${fmt(A)} cm². Teile ${nf(A2)} cm² durch ${fmt(A)} cm².`)], 3)))],
          `Welche Fläche ist das Ganze G, ${fmt(A)} cm² oder ${nf(A2)} cm²?`,
          `${nf(A2)} cm² von ${fmt(A)} cm² sind ${pc(q)}. Die Fläche ist ${p} % von ${p} % der alten Fläche.`,
          `Du kannst mit dem Dreisatz rechnen (${fmt(A)} cm² ≙ 100 %) oder mit der Formel für p.`,
        ), [
          { title: "Gegeben und gesucht", text: `Gegeben: G = ${fmt(A)} cm² (erste Fläche), W = ${nf(A2)} cm² (zweite Fläche). Gesucht: p %. ${TWO_WAYS}` },
          { title: "Weg 1: Dreisatz", text: `Du rechnest mit ${fmt(A)} cm² ≙ 100 %.`, calc: [dsCalc(A, A2, pc(q))], show: [dsP(A, `${fmt(A)} cm²`, "1 cm²", `${nf(A2)} cm²`, A2, pc(q))] },
          { title: "Weg 2: Formel", text: "Du setzt W und G in die Formel ein.", math: formelP(A2, A, q, "cm²") },
          { title: "Warum nicht " + pc(p) + "?", text: `Beide Seiten sind ${p} % so lang. Die Fläche ist also ${p} % von ${p} % der alten Fläche.`, calc: [`${tx(p / 100).replace("{,}", ",")} · ${tx(p / 100).replace("{,}", ",")} = ${nf(q / 100)}`] },
          { title: "Antwort", text: `Die zweite Fläche hat ${pc(q)} der ersten Fläche.` },
        ]),
      ],
    };
  }
  const topic = pick(rng, CLASS_TOPICS);
  if (level === 1) {
    // nur ganze Prozentsätze: der Bruch lässt sich (nach dem Kürzen) auf den Nenner 100 erweitern
    const valid = (n: number) => Array.from({ length: n - 2 }, (_, i) => i + 2).filter((w) => isInt((w * 100) / n) && w * 2 !== n);
    const conflict = rng() < 0.6;
    const [n1, n2, w1, w2] = draw(() => {
      const a = pick(rng, [20, 25, 30, 32, 24, 28]);
      const b = pick(rng, [20, 25, 30, 32, 24, 28]);
      return [a, b, pick(rng, valid(a)), pick(rng, valid(b))];
    }, ([a, b, x, y]) => a !== b && Math.abs((x * 100) / a - (y * 100) / b) >= 2 && x !== y && ((x > y) !== ((x * 100) / a > (y * 100) / b)) === conflict);
    const p1 = r6((w1 * 100) / n1);
    const p2 = r6((w2 * 100) / n2);
    const bigger = p1 > p2 ? "7a" : "7b";
    const sel: SelectGap = selM(["7a", "7b"], p1 > p2 ? 0 : 1, () => `7a: ${nf(p1)} %, 7b: ${nf(p2)} %. Vergleiche die beiden Anteile.`);
    return {
      context: "vergleich: " + topic.key,
      intro: [text(`In der 7a (${n1} Kinder) ${topic.t.split(" ")[0]} ${w1} Kinder ${topic.t.split(" ").slice(1).join(" ")}, in der 7b (${n2} Kinder) sind es ${w2}.`)],
      steps: [wk(step(
        "Schreibe beide Anteile als Bruch. Bringe sie auf den Nenner 100 und gib sie in Prozent an. In welcher Klasse ist der Anteil größer?",
        [
          text("Klasse 7a: ", ...anteilKette(w1, n1, 1)),
          text("Klasse 7b: ", ...anteilKette(w2, n2, 2)),
          text("Der Anteil ist größer in der ", { ...sel, ...(sel.mistakes ? { mistakes: sel.mistakes.map((x) => ({ ...x, row: 3 })) } : {}) }, "."),
        ],
        "Das Ganze ist die ganze Klasse. Welche Zahl gehört in den Nenner, welche in den Zähler?",
        `Du rechnest für jede Klasse den Anteil in Prozent aus. In der ${bigger} ist der Anteil größer.`,
        kuerzeTipp(w1, n1),
      ), [
        { title: "Gegeben und gesucht", text: `Gegeben: 7a mit G = ${n1} Kindern und W = ${w1} Kindern, 7b mit G = ${n2} Kindern und W = ${w2} Kindern. Gesucht: p % für beide Klassen, dann vergleichen.` },
        { title: "Anteil der 7a", text: "Du schreibst den Bruch auf und bringst ihn auf den Nenner 100.", math: anteilTex(w1, n1) },
        { title: "Anteil der 7b", text: "Bei der 7b machst du dasselbe.", math: anteilTex(w2, n2) },
        { title: "Antwort", text: `${pc(p1)} sind ${p1 > p2 ? "mehr" : "weniger"} als ${pc(p2)}. In der ${bigger} ist der Anteil größer.${(w1 > w2) !== (p1 > p2) ? " Die größere Anzahl allein entscheidet nicht, denn die Klassen sind verschieden groß." : ""}` },
      ])],
    };
  }
  const { n1, n2, p1, p2 } = draw(() => ({
    n1: pick(rng, [20, 25, 24, 30, 28, 32, 16, 26, 22]),
    n2: pick(rng, [20, 25, 24, 30, 28, 32, 16, 26, 22]),
    p1: pick(rng, [10, 20, 25, 30, 40, 50, 60, 75, 12.5]),
    p2: pick(rng, [10, 20, 25, 30, 40, 50, 60, 75, 12.5]),
  }), (x) => x.n1 !== x.n2 && x.p1 !== x.p2 && isInt((x.n1 * x.p1) / 100) && isInt((x.n2 * x.p2) / 100) && maxDec((((x.n1 * x.p1) / 100 + (x.n2 * x.p2) / 100) * 100) / (x.n1 + x.n2), 1));
  const w1 = (n1 * p1) / 100;
  const w2 = (n2 * p2) / 100;
  const pAll = r6(((w1 + w2) * 100) / (n1 + n2));
  const otherValues = new Set([w1, w2, w1 + w2, n1, n2, n1 + n2, p1, p2]);
  const anz = (pp: number, nn: number) => rw([m(pp, `Das ist der Prozentsatz. Gesucht ist die Anzahl der Kinder, also ${pc(pp)} von ${nn} Kindern.`), m(nn, "Das ist G, die Zahl aller Kinder der Klasse. Gesucht ist der Teil W.")], 0);
  const pAllMist = [
    m(r6(p1 + p2), "Prozentsätze verschieden großer Gruppen darfst du nicht addieren. Rechne mit den Anzahlen."),
    m(r6((p1 + p2) / 2), "Der Mittelwert der Prozentsätze passt nur bei gleich großen Klassen. Rechne mit den Anzahlen."),
  ].filter((x) => !otherValues.has(x.value)).map((x) => ({ ...x, row: 2 }));
  return {
    context: "gemeinsam: " + topic.key,
    intro: [text(`In der 7a (${n1} Kinder) ${topic.t.split(" ")[0]} ${pc(p1)} der Kinder ${topic.t.split(" ").slice(1).join(" ")}, in der 7b (${n2} Kinder) ${pc(p2)}.`)],
    steps: [wk(step(
      "Wie viel Prozent aller Kinder beider Klassen sind das?",
      [
        text("Anzahl 7a: ", ngap(w1, "Kinder", anz(p1, n1)), "   Anzahl 7b: ", ngap(w2, "Kinder", anz(p2, n2))),
        text("zusammen: ", ngap(w1 + w2, "Kinder", rw([m(w1, "Das ist nur die 7a. Zähle beide Klassen zusammen."), m(w2, "Das ist nur die 7b. Zähle beide Klassen zusammen.")], 1)), " von ", ngap(n1 + n2, "Kindern", rw([m(n1, "Das ist nur die 7a. Zähle alle Kinder beider Klassen."), m(n2, "Das ist nur die 7b. Zähle alle Kinder beider Klassen.")], 1))),
        text("Anteil: ", pgap(pAll, pAllMist)),
      ],
      `Was ist gegeben, was ist gesucht? Rechne zuerst, wie viele von ${n1} Kindern der 7a ${pc(p1)} sind.`,
      `Du rechnest zuerst die Anzahlen aus. Dann teilst du die Summe durch alle Kinder beider Klassen und nimmst mal 100. Das sind ${pc(pAll)}.`,
      `Wie viele Kinder sind 1 % von ${n1}? Wie oft brauchst du das?`,
    ), [
      { title: "Gegeben und gesucht", text: `Gegeben: 7a mit G = ${n1} Kinder, davon ${pc(p1)}. 7b mit G = ${n2} Kinder, davon ${pc(p2)}. Gesucht: p % für beide Klassen zusammen.` },
      { title: "Anzahlen", text: "Zuerst rechnest du W für jede Klasse aus.", math: `\\begin{aligned} W_{7a} &= \\frac{${tx(n1)}\\,\\text{Kinder} \\cdot ${tx(p1)}}{100} = ${tx(w1)}\\,\\text{Kinder} \\\\ W_{7b} &= \\frac{${tx(n2)}\\,\\text{Kinder} \\cdot ${tx(p2)}}{100} = ${tx(w2)}\\,\\text{Kinder} \\end{aligned}` },
      { title: "Zusammen", text: "Jetzt zählst du beide Klassen zusammen.", calc: [`${nf(w1)} Kinder + ${nf(w2)} Kinder = ${nf(w1 + w2)} Kinder`, `${n1} Kinder + ${n2} Kinder = ${n1 + n2} Kinder`] },
      { title: "Anteil", text: `Nun ist G = ${n1 + n2} Kinder und W = ${nf(w1 + w2)} Kinder. Die Prozentsätze ${pc(p1)} und ${pc(p2)} darfst du nicht addieren, denn die Klassen sind verschieden groß.`, math: formelP(w1 + w2, n1 + n2, pAll, "Kinder") },
      { title: "Antwort", text: `Von ${n1 + n2} Kindern sind es ${nf(w1 + w2)}. Das sind ${pc(pAll)} aller Kinder beider Klassen.` },
    ])],
  };
}

// prozentsatz-formel (neu) ---------------------------------------------------

/** typische Fehler bei p mit der Formel: W und G vertauscht, mal 100 vergessen, Rest statt Anteil (mit den Zahlen der Aufgabe) */
function formelMist(G: number, W: number, p: number, row: number, rounded = false): Mistake[] {
  const r = (x: number) => (rounded ? roundTo(x, 1) : r6(x));
  const swapped = `Du hast W und G vertauscht. Oben im Bruch steht W (${nf(W)}), unten G (${nf(G)}).`;
  return rw([
    ...(rounded ? [m(r((G / W) * 100), swapped)] : mr((G / W) * 100, swapped)),
    ...mr(W / G, "Das ist W : G. Du musst noch mal 100 nehmen."),
    m(r(100 - p), "Das ist der Rest bis 100 %. Gesucht sind die Prozent des Teils, nicht der Rest."),
    m(r6(W), `${nf(W)} ist W. Gesucht ist p.`),
  ], row);
}

const FORMEL_ERKL = "G ist das Ganze (der Grundwert), W ist der Teil (der Prozentwert). p ist die Zahl vor dem Prozentzeichen, ohne %.";
/** Überschrift, Formel und Erklärung wie bei prozentwert-formel und grundwert-formel */
const zeigeFormel: Content[] = [text("Formel für den Prozentsatz"), FORMEL_P, text(FORMEL_ERKL)];
/** Beispielzeile mit anderen Zahlen für den zweiten Tipp (ohne Lösung) */
const FORMEL_BEISPIEL: Content[] = [text("Beispiel mit 9 von 12"), { t: "math", tex: "p = \\frac{9}{12} \\cdot 100" }];

export function prozentsatzFormel(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const situation = rng() < 0.5;
    let G: number, W: number, intro: Content[], u: string, ans: (p1: string) => string;
    if (situation) {
      const ctx = pick(rng, PCTX.filter((c) => c.key !== "daten"));
      const N = pick(rng, NAMES);
      const [gmin, gmax, gstep] = ctx.G;
      ({ G, W } = draw(() => {
        const g = gmin + randInt(rng, 0, Math.floor((gmax - gmin) / gstep)) * gstep;
        return { G: g, W: randInt(rng, Math.max(2, Math.ceil(g * 0.05)), Math.floor((g * ctx.pMax) / 100)) };
      }, (x) => x.W < x.G && !maxDec((x.W * 100) / x.G, 1)));
      const aP = ctx.aP(N);
      intro = [text(`${ctx.p(qn(G, ctx.u), qn(W, ctx.u), N)} ${ctx.qP(N)} Berechne mit der Formel.`), ...zeigeFormel];
      u = ctx.u;
      ans = (p1) => `${aP[0]}etwa ${p1}${aP[1]}`;
    } else {
      const su = pick(rng, SATZ_UNITS);
      ({ G, W } = draw(() => {
        const g = randInt(rng, 30, 900);
        return { G: g, W: randInt(rng, Math.ceil(g * 0.05), Math.floor(g * 0.95)) };
      }, (x) => !maxDec((x.W * 100) / x.G, 1)));
      u = su.u;
      intro = [text(`Wie viel Prozent sind ${W === 1 ? su.one : `${fmt(W)} ${su.u}`} von ${fmt(G)} ${su.dat}? Berechne mit der Formel.`), ...zeigeFormel];
      ans = (p1) => `${fmt(W)} ${su.u} ${verb(W)} etwa ${p1} von ${fmt(G)} ${su.dat}.`;
    }
    const gu = qu(G, u), wu = qu(W, u);
    const p = (W * 100) / G;
    const rounded = roundTo(p, 1);
    const fm = formelMist(G, W, p, 2, true);
    const cut = cut3(p);
    const slotW = ngap(W, u, [{ ...m(G, "Oben steht W, der Teil. Das Ganze G gehört nach unten."), row: 1 }], 3);
    const slotG = ngap(G, u, [{ ...m(W, "Unten steht G, das Ganze. W gehört nach oben."), row: 1 }], 3);
    const slotP = { ...pnum(rounded, [{ ...m(r6(Math.floor(p * 10) / 10), "Schau beim Runden auf die Hundertstel. Ab 5 wird aufgerundet."), row: 2 }, ...fm, ...rw(roundRemarks(p, rounded, "Richtig gerechnet. Runde noch auf Zehntel."), 2)]), round: 1, roundLabel: "auf Zehntel" };
    return {
      context: "formel: " + (situation ? "sach" : "plain"),
      intro,
      steps: [wk({
        ...step(
          "Setze in die Formel ein und rechne aus. Rechne mit dem Taschenrechner. Runde auf Zehntel.",
          [{ t: "math", tex: "p = \\frac{\\slot{0}}{\\slot{1}} \\cdot 100 \\approx \\slot{2}", slots: [slotW, slotG, slotP] }],
          `Von welcher der beiden Zahlen ${fmt(G)} und ${fmt(W)} wird der Anteil gebildet? Diese Zahl ist G.`,
          `Du setzt W oben und G unten ein. Du rechnest W : G, nimmst mal 100 und rundest auf Zehntel. Das sind ${pc1(rounded)}.`,
          "Rechne zuerst W geteilt durch G mit dem Taschenrechner. Was machst du dann mit dem Ergebnis?",
        ),
        hintShow: FORMEL_BEISPIEL,
      }, [
        { title: "Gegeben und gesucht", text: gegebenP(gu, wu) },
        { title: "Formel einsetzen", text: "Du setzt W oben und G unten in den Bruch ein.", math: `p = \\frac{${tU(W, u)}}{${tU(G, u)}} \\cdot 100` },
        { title: "Mit dem Taschenrechner", text: "Du teilst W durch G, nimmst mal 100 und rundest auf Zehntel.", math: `\\begin{aligned} \\frac{${tU(W, u)}}{${tU(G, u)}} \\cdot 100 &= ${cut.tex} \\\\ &\\approx ${alsoPct(tx(rounded))} \\end{aligned}` },
        { title: "Antwort", text: ans(pc1(rounded)) },
      ])],
    };
  }
  const su = pick(rng, SATZ_UNITS);
  const q = (x: number) => `${fmt(x)} ${su.u}`;
  const qW = (x: number) => (x === 1 ? su.one : q(x));
  let G: number;
  let W: number;
  if (level === 1) {
    G = pick(rng, [20, 25, 50]);
    W = draw(() => randInt(rng, 1, G - 1), (w) => w * 2 !== G && w !== 1);
  } else {
    ({ G, W } = draw(() => {
      const g = pick(rng, [120, 280, 750, 150, 240, 400, 360, 600, 80, 160, 125, 300, 450, 640]);
      return { G: g, W: randInt(rng, 2, g - 1) };
    }, (x) => isInt((x.W * 100) / x.G) && x.W * 2 !== x.G));
  }
  const p = r6((W * 100) / G);
  const gDat = `${fmt(G)} ${su.dat}`;
  const intro = [text(`Wie viel Prozent sind ${qW(W)} von ${gDat}? Berechne mit der Formel.`), ...zeigeFormel];
  const gegeben = gegebenP(q(G), qW(W));
  const quot = r6(W / G);
  const antwort: WorkedLine = { title: "Antwort", text: `${qW(W)} ${verb(W)} ${pc(p)} von ${gDat}.` };
  const slotW = (row: number) => ngap(W, su.u, [{ ...m(G, "Oben steht W, der Teil. Das Ganze G gehört nach unten."), row }], 3);
  const slotG = (row: number) => ngap(G, su.u, [{ ...m(W, "Unten steht G, das Ganze. W gehört nach oben."), row }], 3);
  const quotGap = (row: number) => ngap(quot, undefined, rw([m(r6(G / W), "Du hast G durch W geteilt. Der Teil W kommt nach oben, das Ganze G nach unten."), m(p, "Das ist schon das Ergebnis nach mal 100. Hier steht erst W durch G.")], row), 3);
  const eingesetzt = `p = \\frac{${tU(W, su.u)}}{${tU(G, su.u)}} \\cdot 100`;
  const ausrechnen = chain(`\\frac{${tU(W, su.u)}}{${tU(G, su.u)}} \\cdot 100`, [`${tx(quot)} \\cdot 100`, alsoPct(tx(p))]);
  if (level === 1) {
    return {
      context: "formel: leicht",
      intro,
      steps: [
        wk(step(
          "Trage ein, was gegeben ist.",
          [text("W = ", ngap(W, su.u, [{ ...m(G, `${fmt(G)} ist das Ganze, also G. W ist der Teil.`), row: 1 }]), "   G = ", ngap(G, su.u, [{ ...m(W, `${fmt(W)} ist der Teil, also W. G ist das Ganze.`), row: 1 }]))],
          `In „${qW(W)} von ${gDat}“ steht ein Teil von einem Ganzen. Welche Zahl ist G, welche W?`,
          `Das Ganze G sind ${q(G)}. Der Teil W sind ${q(W)}.`,
          "Wovon wird der Anteil gebildet? Das ist das Ganze G.",
        ), [
          { title: "Gegeben und gesucht", text: gegeben },
          { title: "W und G erkennen", text: "Hinter „von“ steht das Ganze. Das ist G. Die andere Zahl ist der Teil W.", calc: [`G = ${q(G)}`, `W = ${qW(W)}`] },
        ]),
        wk({
          ...step(
          "Setze W und G in die Formel ein.",
          [{ t: "math", tex: "p = \\frac{\\slot{0}}{\\slot{1}} \\cdot 100", slots: [slotW(1), slotG(1)] }],
          `Im Bruch steht W über G. Welche der Zahlen ${fmt(W)} und ${fmt(G)} gehört nach oben?`,
          `Oben steht W (${nf(W)}), unten G (${nf(G)}). Dahinter steht mal 100.`,
          "Im Zähler steht der Teil W, im Nenner das Ganze G. Welche deiner beiden Zahlen gehört wohin?",
          ),
          hintShow: FORMEL_BEISPIEL,
        }, [
          { title: "Formel", text: "Das ist die Formel für den Prozentsatz.", math: "p = \\frac{W}{G} \\cdot 100" },
          { title: "Eingesetzt", text: "Du setzt W oben und G unten in den Bruch ein.", math: eingesetzt },
        ]),
        wk({
          ...step(
          "Rechne aus.",
          [{ t: "math", tex: `${eingesetzt} = \\slot{0} \\cdot 100 = \\slot{1}`, slots: [quotGap(0), pnum(p, formelMist(G, W, p, 0))] }],
          `Wie rechnest du ${ft(W, G)} · 100 aus? Was kommt zuerst, was danach?`,
          `Du teilst ${nf(W)} durch ${nf(G)} und nimmst das Ergebnis mal 100. Das sind ${pc(p)}.`,
          "Rechne zuerst den Bruch aus. Was machst du dann mit dem Ergebnis?",
          ),
          hintShow: FORMEL_BEISPIEL,
        }, [
          { title: "Ausrechnen", text: "Erst teilst du W durch G, dann nimmst du mal 100.", math: ausrechnen },
          antwort,
        ]),
      ],
    };
  }
  return {
    context: "formel: mittel",
    intro,
    steps: [wk({
      ...step(
        "Setze in die Formel ein und rechne aus.",
        [{ t: "math", tex: "p = \\frac{\\slot{0}}{\\slot{1}} \\cdot 100 = \\slot{2} \\cdot 100 = \\slot{3}", slots: [slotW(1), slotG(1), quotGap(2), pnum(p, formelMist(G, W, p, 2))] }],
        `Welche der Zahlen ${fmt(W)} und ${fmt(G)} ist W, welche G? Setze sie in den Bruch ein und rechne aus.`,
        `Du setzt W oben und G unten ein. Du teilst W durch G und nimmst mal 100. Das sind ${pc(p)}.`,
        "Rechne zuerst den Bruch aus, also W geteilt durch G. Was machst du dann noch mit dem Ergebnis?",
      ),
      hintShow: FORMEL_BEISPIEL,
    }, [
      { title: "Gegeben und gesucht", text: gegeben },
      { title: "Formel einsetzen", text: "Du setzt W oben und G unten in den Bruch ein.", math: eingesetzt },
      { title: "Ausrechnen", text: "Erst teilst du W durch G, dann nimmst du mal 100.", math: ausrechnen },
      antwort,
    ])],
  };
}
