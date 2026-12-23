// Klasse 7 · Kapitel 2 · Abschnitt „Knobeln und Spielen“: Knobelaufgaben zur Prozent- und Zinsrechnung.
// Siehe docs/plan-knobeln/KLASSE-7-8.md. Begründungen sind eine Auswahl mit eigener Rückmeldung je falscher Option.

import {
  ALL, block, choiceBal, choiceM, coin, fmt, type Inline, mk, money, NAMES7, pick, r2, randInt, retry, rowsTable, sample, selectM, sgap, step, table, text,
  type BlockDef, type Content, type Draft, type Level, type Rng,
} from "./util-f7-knobel";
import type { Step } from "../types";

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
const pc = (v: number) => `${fmt(r2(v))} %`;
const gapP = (v: number, extra: Parameters<typeof sgap>[1] = {}) => sgap(r2(v), { width: 5, decimal: true, unit: "%", ...extra });
const gapE = (v: number, extra: Parameters<typeof sgap>[1] = {}) => sgap(r2(v), { width: 6, decimal: true, unit: "€", ...extra });
/** höchstens zwei Nachkommastellen */
const twoDec = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6;

// ===========================================================================
// knobel-proz-falle: Die Rabatt-Falle

function falle(level: Level, rng: Rng): Draft {
  if (level === 3) return zurueck(rng);
  const down = level === 2; // Stufe 2: erst sinken, dann steigen
  const ps = sample(rng, [5, 10, 20, 25, 30, 40, 50], 4).sort((a, b) => a - b);
  const start = level === 1 ? 100 : pick(rng, [80, 120, 160, 200, 240, 400]);
  const f1 = (p: number) => start * (1 + (down ? -p : p) / 100);
  const f2 = (p: number) => f1(p) * (1 + (down ? p : -p) / 100);
  const first = down ? "sinkt" : "steigt", second = down ? "steigt" : "sinkt";
  const body: Inline[][][] = ps.map((p) => [
    [`${p} %`],
    [gapE(f1(p), { mistakes: [mk(r2(start * (1 + (down ? p : -p) / 100)), `Die erste Änderung ${down ? "senkt" : "erhöht"} den Preis. Rechne in die richtige Richtung.`)] })],
    [gapE(f2(p), { mistakes: [
      mk(r2(start), "Dieser Preis wäre wieder der alte. Rechne die zweite Änderung noch einmal. Von welchem Preis aus wird sie berechnet?"),
    ] })],
  ]);
  const grid: Content = { t: "table", head: [["Prozentsatz"], [`Preis, nachdem er ${first === "sinkt" ? "gesunken" : "gestiegen"} ist`], [`Preis, nachdem er ${second === "sinkt" ? "gesunken" : "gestiegen"} ist`]], rows: body };
  const p0 = ps[0];
  const why = choiceM(rng, down
    ? "Die Erhöhung gilt für den kleineren Preis, die Senkung für den größeren."
    : "Die Senkung gilt für den größeren Preis, die Erhöhung für den kleineren.", [
    "Die Prozentzahlen sind gleich, deshalb muss wieder der alte Preis herauskommen.",
    "Bei jeder Änderung rundet die Kasse ein wenig ab.",
    "Eine Erhöhung wirkt immer stärker als eine Senkung mit derselben Prozentzahl.",
  ], (option) => option.startsWith("Die Prozentzahlen")
    ? `Prüfe es an deiner Tabelle: Bei ${p0} % ist der Endpreis ${money(f2(p0))}, nicht ${money(start)}. Was ist bei den beiden Rechnungen jeweils der Grundwert?`
    : option.startsWith("Bei jeder")
      ? "Es wurde nichts gerundet, die Beträge in deiner Tabelle sind genau. Woran liegt der Unterschied also?"
      : `Prüfe es mit der Senkung bei ${p0} %: Von welchem Preis wird jeweils ${p0} % berechnet?`, 4);
  return {
    intro: [text(`Ein Preis von ${money(start)} ${first} um einen Prozentsatz. Danach ${second} der neue Preis um denselben Prozentsatz.`)],
    steps: [
      { ...step("Berechne für jeden Prozentsatz beide Preise.", [grid],
        `Wie viel Euro sind ${p0} % von ${money(start)}? Zu welchem Preis gehört danach die zweite Änderung?`,
        `Die erste Änderung rechnest du vom Preis ${money(start)} aus: ${p0} % davon sind ${money(start * p0 / 100)}, der neue Preis ist ${money(f1(p0))}.; Die zweite Änderung rechnest du vom neuen Preis aus: ${p0} % von ${money(f1(p0))} sind ${money(f1(p0) * p0 / 100)}, der Endpreis ist ${money(f2(p0))}.`),
        hintRetry: `Bei ${p0} %: Rechne zuerst ${p0} % von ${money(start)}. Zähle diesen Betrag ${down ? "ab" : "dazu"}.` },
      step("Welche Begründung erklärt das Ergebnis?", [why],
        `Vergleiche in der ersten Zeile: Von welchem Preis wird bei der ersten Änderung ${p0} % berechnet, von welchem bei der zweiten?`,
        `Bei der ersten Änderung ist der Grundwert ${money(start)}, bei der zweiten ${money(f1(p0))}.; Weil die Grundwerte verschieden sind, ergibt sich nie wieder der alte Preis.`),
    ],
  };
}

function zurueck(rng: Rng): Draft {
  const p = pick(rng, [20, 50, 60, 75, 80, 36]);
  const start = retry(() => { const v = pick(rng, [50, 80, 120, 150, 200, 250, 400]); return Number.isInteger((v * (100 - p)) / 100) ? v : null; });
  const after = (start * (100 - p)) / 100;
  const amount = start - after;
  const need = (amount / after) * 100;
  const name = pick(rng, NAMES7);
  const wrongFirst = start * (1 + p / 100);
  const why = choiceBal(rng, `Die Erhöhung bezieht sich auf ${money(after)}, den kleineren Preis.`, [
    `Die Erhöhung muss genauso groß sein wie die Senkung, also ${p} %.`,
    `Die Erhöhung bezieht sich auf ${money(start)}, deshalb braucht sie weniger als ${p} %.`,
    "Die Erhöhung muss die Prozente der Senkung noch verdoppeln.",
    "Der Aktionspreis spielt dafür keine Rolle.",
    `Die Erhöhung ist ${p} %, weil sich Senkung und Erhöhung nur dann aufheben, wenn man mit demselben Prozentsatz zurückrechnet.`,
  ], (option) => option.startsWith("Die Erhöhung muss genauso")
    ? `Prüfe es: ${p} % von ${money(after)} sind ${money(r2(after * p / 100))}. Fehlen dann noch ${money(amount)}?`
    : option.startsWith("Die Erhöhung bezieht")
      ? `Der Preis ist jetzt ${money(after)}. Von diesem Preis aus wird er erhöht.`
      : "Nimm den fehlenden Betrag und teile ihn durch den Preis, von dem aus erhöht wird. Wie viel Prozent sind das?", 4);
  return {
    intro: [text(`${name} sieht ein Angebot: Ein Preis von ${money(start)} sinkt um ${p} %. Nach dem Ende der Aktion soll er wieder ${money(start)} kosten.`)],
    steps: [
      { ...step("Wie viel Euro kostet der Artikel in der Aktion?", [text("Aktionspreis: ", gapE(after, { mistakes: [mk(r2(wrongFirst), "Der Preis sinkt, er steigt nicht.")] }))],
        `Wie viel Euro sind ${p} % von ${money(start)}?`,
        `${p} % von ${money(start)} sind ${money(amount)}.; Der Aktionspreis ist ${money(start)} − ${money(amount)} = ${money(after)}.`),
        hintRetry: "Der Preis sinkt. Wird der Betrag dazugezählt oder abgezogen?" },
      step("Um wie viel Euro muss der Aktionspreis wieder steigen?", [text("Betrag: ", gapE(amount))],
        `Vergleiche den Aktionspreis ${money(after)} mit dem alten Preis ${money(start)}.`,
        `Der Unterschied ist ${money(start)} − ${money(after)} = ${money(amount)}.`),
      { ...step("Um wie viel Prozent muss der Aktionspreis steigen, damit er wieder der alte Preis ist?",
        [text("Erhöhung: ", gapP(need, { mistakes: [mk(p, `Das wäre die Senkung. Die Erhöhung bezieht sich auf ${money(after)}.`)] }))],
        `Der Grundwert ist jetzt ${money(after)}. Wie viel Prozent von ${money(after)} sind ${money(amount)}?`,
        `Gesucht ist der Prozentsatz zu Prozentwert ${money(amount)} und Grundwert ${money(after)}.; ${money(amount)} : ${money(after)} = ${fmt(r4(amount / after))}, das sind ${pc(need)}.`),
        hintRetry: `Teile ${money(amount)} durch ${money(after)} und schreibe das Ergebnis als Prozentsatz.` },
      step("Welche Begründung stimmt?", [why],
        `Von welchem Preis aus wird erhöht, und von welchem Preis aus wurde gesenkt?`,
        `Die Senkung bezog sich auf ${money(start)}, die Erhöhung bezieht sich auf ${money(after)}.; Der Grundwert ist kleiner, deshalb braucht es mehr Prozent.`),
    ],
  };
}

// ===========================================================================
// knobel-proz-prozentwert: Immer derselbe Prozentwert

function prozentwert(level: Level, rng: Rng): Draft {
  if (level === 3) return grundwertGesucht(rng);
  const w = pick(rng, level === 1 ? [6, 12, 15, 18, 24, 30] : [9, 21, 27, 36, 45, 54]);
  const cands = retry(() => {
    const POOL = [10, 15, 20, 24, 25, 30, 40, 45, 50, 60, 75, 80, 90, 100, 120, 150, 180, 200, 240, 300, 360, 400, 450, 500, 600, 1000];
    const dbl = pick(rng, POOL.filter((v) => POOL.includes(2 * v)));
    const gs = [dbl, 2 * dbl, ...sample(rng, POOL.filter((v) => v !== dbl && v !== 2 * dbl), 3)].sort((a, b) => a - b);
    const ps = gs.map((g) => (w / g) * 100);
    if (!ps.every((p) => twoDec(p) && p <= 100 && Math.abs(p * 10 - Math.round(p * 10)) < 1e-6)) return null;
    if (level === 1 && !ps.every((p) => Number.isInteger(p))) return null;
    if (level === 2 && ps.every((p) => Number.isInteger(p))) return null;
    return gs;
  });
  const rows = cands.map((g, i) => i === 0
    ? [fmt(g), pc((w / g) * 100)]
    : [fmt(g), [gapP((w / g) * 100, { mistakes: [mk(r2((g / w) * 100), "Der Prozentsatz ist Prozentwert durch Grundwert, nicht umgekehrt.")] })]]) as Inline[][];
  const grid: Content = table(["Grundwert", `Prozentsatz bei Prozentwert ${fmt(w)}`], rows);
  const g1 = cands[0], g2 = cands[1];
  const pattern = choiceM(rng, "Der Prozentsatz wird halbiert, wenn der Grundwert verdoppelt wird.", [
    "Der Prozentsatz wird auch verdoppelt, wenn der Grundwert verdoppelt wird.",
    "Der Prozentsatz bleibt gleich, weil der Prozentwert gleich bleibt.",
    "Der Prozentsatz wird nur ein wenig kleiner.",
  ], (option) => option.startsWith("Der Prozentsatz wird auch")
    ? `Prüfe es in deiner Tabelle mit ${fmt(g1)} und ${fmt(g2)} als Grundwert: Wie verhalten sich die Prozentsätze?`
    : option.startsWith("Der Prozentsatz bleibt")
      ? `Dieser Prozentwert ${fmt(w)} bleibt gleich, der Grundwert aber nicht. Vergleiche ${pc((w / g1) * 100)} mit dem Wert in der nächsten Zeile.`
      : "Suche zwei Zeilen mit doppeltem Grundwert. Vergleiche die Prozentsätze genau.", 4);
  return {
    intro: [text(`Der Prozentwert soll immer ${fmt(w)} sein. Du suchst den passenden Prozentsatz zu verschiedenen Grundwerten. Die erste Zeile ist ausgefüllt.`)],
    steps: [
      { ...step("Ergänze den Prozentsatz in jeder Zeile.", [grid],
        `Der Prozentsatz ist der Anteil: Wie viel vom Grundwert ist der Prozentwert ${fmt(w)}?`,
        `Prozentsatz = Prozentwert : Grundwert. In der ersten Zeile ist ${fmt(w)} : ${fmt(g1)} = ${fmt(r4(w / g1))}, das sind ${pc((w / g1) * 100)}.; Für jede weitere Zeile teilst du ${fmt(w)} durch den Grundwert und schreibst das Ergebnis als Prozentsatz.`),
        hintRetry: `Für den Grundwert ${fmt(g2)}: Teile den Prozentwert ${fmt(w)} durch ${fmt(g2)}.` },
      step("Was fällt auf, wenn der Grundwert verdoppelt wird?", [pattern],
        `Suche in deiner Tabelle zwei Grundwerte, von denen einer das Doppelte des anderen ist.`,
        `Bei doppeltem Grundwert ist ein halb so großer Anteil nötig.; Grundwert und Prozentsatz sind antiproportional.`),
    ],
  };
}

function grundwertGesucht(rng: Rng): Draft {
  const w = pick(rng, [12, 18, 24, 30, 36]);
  const ps = retry(() => {
    const list = sample(rng, [5, 10, 12.5, 15, 20, 25, 30, 40, 50, 60, 75], 4).sort((a, b) => a - b);
    return list.every((p) => twoDec((w * 100) / p) && Number.isInteger(Math.round((w * 100 * 100) / p) / 100)) ? list : null;
  });
  const rows = ps.map((p) => [pc(p), [sgap(r2((w * 100) / p), { width: 5, decimal: true, mistakes: [mk(r2((w * p) / 100), "Du hast den Prozentsatz mit dem Prozentwert multipliziert. Der Prozentwert ist hier schon gegeben und ein Teil des gesuchten Grundwerts.")] })]]) as Inline[][];
  const grid: Content = table(["Prozentsatz", `Grundwert bei Prozentwert ${fmt(w)}`], rows);
  const kind = choiceM(rng, "antiproportional", ["proportional", "weder proportional noch antiproportional"], (option) => option === "proportional"
    ? `Bei ${pc(ps[0])} ist der Grundwert ${fmt((w * 100) / ps[0])}, bei ${pc(ps[1])} ist er ${fmt((w * 100) / ps[1])}. Wird er größer, wenn der Prozentsatz größer wird?`
    : "Berechne in zwei Zeilen Prozentsatz mal Grundwert. Was fällt auf?", 3);
  return {
    intro: [text(`Der Prozentwert soll immer ${fmt(w)} sein. Du suchst den passenden Grundwert zu verschiedenen Prozentsätzen.`)],
    steps: [
      { ...step("Ergänze den Grundwert in jeder Zeile.", [grid],
        `Welcher Anteil des Grundwerts sind ${fmt(w)}? Wie viel ist dann das Ganze?`,
        `Grundwert = Prozentwert : Prozentsatz. Bei ${pc(ps[0])} ist der Grundwert ${fmt(w)} : ${fmt(ps[0] / 100)} = ${fmt((w * 100) / ps[0])}.; So rechnest du in jeder Zeile.`),
        hintRetry: `Für ${pc(ps[1])}: Schreibe den Prozentsatz als Dezimalzahl, ${fmt(ps[1] / 100)}. Durch welche Zahl teilst du dann ${fmt(w)}?` },
      step("Wie ist die Zuordnung Prozentsatz zu Grundwert, wenn der Prozentwert gleich bleibt?", [kind],
        "Rechne in zwei Zeilen Prozentsatz mal Grundwert. Was fällt auf?",
        `Das Produkt aus Prozentsatz und Grundwert ist immer ${fmt(w * 100)}.; Das ist das Kennzeichen einer antiproportionalen Zuordnung.`),
    ],
  };
}

// ===========================================================================
// knobel-proz-spar: Spar-Rätsel (Zinssatz, Anfangskapital, Zinsen rückwärts)

function spar(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const { k0, p } = retry(() => {
      const k = pick(rng, [200, 400, 500, 600, 800, 1000, 1200, 1500, 2000, 2500]);
      const pp = pick(rng, [1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]);
      return Number.isInteger((k * pp) / 100) ? { k0: k, p: pp } : null;
    });
    const z = (k0 * p) / 100, end = k0 + z;
    const name = pick(rng, NAMES7);
    return {
      intro: [text(`${name} hat ${money(k0)} auf einem Sparkonto. Nach einem Jahr stehen ${money(end)} auf dem Konto.`)],
      steps: [
        { ...step("Wie viel Zinsen hat das Konto in diesem Jahr gebracht?", [text("Zinsen: ", gapE(z, { mistakes: [mk(end, "Das ist der Kontostand, nicht der Zinsbetrag. Die Zinsen sind das, was dazukommt.")] }))],
          `Der Kontostand ist von ${money(k0)} auf ${money(end)} gewachsen. Was ist dazugekommen?`,
          `Die Zinsen sind der Zuwachs: ${money(end)} − ${money(k0)} = ${money(z)}.`),
          hintRetry: `Ziehe das Startkapital ${money(k0)} vom Endbetrag ${money(end)} ab.` },
        { ...step("Wie hoch ist der Zinssatz?", [text("Zinssatz: ", gapP(p, { mistakes: [mk(r2((z / end) * 100), "Der Zinssatz bezieht sich auf das Kapital am Anfang des Jahres, nicht auf den Endbetrag.")] }))],
          `Der Zinssatz ist ein Anteil. Wie viel Prozent von ${money(k0)} sind die Zinsen?`,
          `Zinssatz = Zinsen : Kapital = ${money(z)} : ${money(k0)} = ${fmt(r4(z / k0))}.; Das sind ${pc(p)}.`),
          hintRetry: `Teile die Zinsen durch das Startkapital ${money(k0)} und schreibe das Ergebnis als Prozentsatz.` },
      ],
    };
  }
  if (level === 2) {
    const { p, k0, k1, z1 } = retry(() => {
      const pp = pick(rng, [2, 2.5, 3, 4, 4.5, 5]);
      const k = pick(rng, [1000, 1500, 2000, 2400, 3000]);
      const kk = pick(rng, [1800, 2000, 2200, 2500, 2800, 3200, 3600, 4000, 4500, 5000]);
      const zz = (kk * pp) / 100;
      return kk !== k && Number.isInteger(zz) ? { p: pp, k0: k, k1: kk, z1: zz } : null;
    });
    const z0 = (k0 * p) / 100;
    const name = pick(rng, NAMES7);
    return {
      intro: [text(`Die Bank zahlt ${pc(p)} Zinsen im Jahr. ${name} möchte in einem Jahr ${money(z1)} Zinsen bekommen.`)],
      steps: [
        { ...step(`Wie viel Zinsen bringen ${money(k0)} in einem Jahr?`, [text("Zinsen: ", gapE(z0))],
          `Wie viel Euro sind ${pc(p)} von ${money(k0)}?`,
          `${pc(p)} von ${money(k0)} sind ${money(z0)}.`),
          hintRetry: `Schreibe ${pc(p)} als Dezimalzahl, ${fmt(p / 100)}, und multipliziere mit ${money(k0)}.` },
        { ...step(`Wie viel Euro muss ${name} anlegen, um ${money(z1)} Zinsen zu bekommen?`, [text("Kapital: ", gapE(k1, { mistakes: [mk(r2((z1 * p) / 100), `Du hast ${pc(p)} von ${money(z1)} gerechnet. Die ${money(z1)} sind aber die Zinsen, also ${pc(p)} des gesuchten Kapitals.`)] }))],
          `Die Zinsen sind der Prozentwert, das Kapital ist der Grundwert. Wie berechnest du den Grundwert?`,
          `Kapital = Zinsen : Zinssatz = ${money(z1)} : ${fmt(p / 100)} = ${money(k1)}.; Zur Probe rechnest du ${pc(p)} von ${money(k1)}, das sind ${money(z1)}.`),
          hintRetry: `${pc(p)} des Kapitals sind ${money(z1)}. Wie viel Euro sind dann 1 % des Kapitals?` },
      ],
    };
  }
  // Stufe 3: Endbetrag bekannt, Anfangskapital gesucht
  const { p, k } = retry(() => {
    const pp = pick(rng, [2, 2.5, 3, 4, 5, 6]);
    const kk = pick(rng, [800, 1000, 1200, 1600, 2000, 2400, 2500, 3000, 4000]);
    const zz = (kk * pp) / 100;
    return Number.isInteger(zz) ? { p: pp, k: kk } : null;
  });
  const z = (k * p) / 100, end = k + z;
  const name = pick(rng, NAMES7);
  const why = choiceBal(rng, `Weil die ${pc(p)} zum Kapital am Anfang gehören, nicht zum Endbetrag.`, [
    "Weil die Zinsen nicht im Endbetrag stecken.",
    `Weil die ${pc(p)} vom Endbetrag weniger sind als die Zinsen.`,
    "Weil man statt eines Anteils immer einen festen Eurobetrag abziehen muss.",
    "Weil der Zinssatz zum Betrag am Ende des Jahres gehört und man die Zinsen deshalb dazuzählen muss.",
    "Weil man den Endbetrag durch den Zinssatz teilen muss, denn der Zinssatz ist die Zahl, die zählt.",
  ], (option) => option.startsWith("Weil die Zinsen nicht")
    ? "Woraus setzt sich das Geld zusammen, das nach einem Jahr auf dem Konto ist?"
    : option.includes("weniger sind")
      ? `${pc(p)} von ${money(end)} sind ${money(r2((end * p) / 100))}. Vergleiche das mit den Zinsen, die du berechnet hast.`
    : option.startsWith("Weil man statt")
      ? "Wer mehr anlegt, bekommt mehr Zinsen. Von welchem Betrag hängen die Zinsen also ab?"
    : option.startsWith("Weil der Zinssatz")
      ? "Die Bank berechnet die Zinsen, bevor der Endbetrag feststeht. Von welchem Betrag kann sie dabei ausgehen?"
      : `Das passt nicht zu Prozenten. Der Endbetrag besteht aus dem Kapital und ${pc(p)} davon.`, 4);
  return {
    intro: [text(`${name} legt Geld an. Die Bank zahlt ${pc(p)} Zinsen im Jahr. Nach einem Jahr hat ${name} ${money(end)} auf dem Konto. Das Startkapital ist nicht bekannt.`)],
    steps: [
      { ...step(`Wie viel Euro hat ${name} am Anfang angelegt?`, [text("Startkapital: ", gapE(k, { mistakes: [mk(r2(end * (1 - p / 100)), `Die ${pc(p)} beziehen sich auf das Startkapital, nicht auf den Endbetrag ${money(end)}.`), mk(r2(end - p), "Die Zinsen sind kein fester Betrag, sondern ein Prozentsatz vom Startkapital.")] }))],
        `Der Endbetrag ist das Startkapital plus ${pc(p)} davon. Wie viel Prozent des Startkapitals sind das zusammen?`,
        `Der Endbetrag ${money(end)} entspricht 100 % + ${pc(p)} = ${pc(100 + p)} des Startkapitals.; Startkapital = ${money(end)} : ${fmt(1 + p / 100)} = ${money(k)}.`),
        hintRetry: `${pc(100 + p)} des Startkapitals sind ${money(end)}. Wie viel Euro sind dann 1 %?` },
      step("Wie viel Euro Zinsen waren es?", [text("Zinsen: ", gapE(z))],
        `Vergleiche das Startkapital mit dem Endbetrag ${money(end)}.`,
        `Zinsen = Endbetrag − Startkapital = ${money(end)} − ${money(k)} = ${money(z)}.`),
      step("Warum darf man nicht einfach den Zinssatz vom Endbetrag abziehen?", [why],
        `Von welchem Betrag werden die ${pc(p)} berechnet?`,
        `Die ${pc(p)} werden vom Startkapital berechnet.; Deshalb ist ${money(end)} das Startkapital mal ${fmt(1 + p / 100)}.`),
    ],
  };
}

// ===========================================================================
// knobel-proz-mehr100: Mehr als 100 Prozent?

interface Claim { text: string; ok: boolean; test: string }

const CLAIMS: Claim[] = [
  { text: "Ein Preis steigt um 150 %.", ok: true, test: "Ein Preis von 100 € steigt um 150 %. Wie hoch ist der Zuwachs? Gibt es das?" },
  { text: "Ein Preis sinkt um 120 %.", ok: false, test: "Ein Preis von 100 € sinkt um 120 %. Wie viel Euro wären das? Was bleibt vom Preis übrig?" },
  { text: "Der Preis beträgt nach der Erhöhung 130 % des alten Preises.", ok: true, test: "Ein alter Preis von 100 € wird um 30 % erhöht. Wie viel Prozent des alten Preises sind das?" },
  { text: "In der Klasse sind heute 110 % der Kinder anwesend.", ok: false, test: "Mehr als 100 % wären mehr Kinder als zur Klasse gehören. Gibt es das?" },
  { text: "Ein Preis steigt um 100 %, er ist dann doppelt so hoch.", ok: true, test: "Ein Preis von 80 € steigt um 100 %. Wie hoch ist der Zuwachs? Wie hoch ist der neue Preis?" },
  { text: "Ein Händler gibt 150 % Rabatt.", ok: false, test: "Eine Jacke kostet 80 €. Wie viel Euro wären 150 % Rabatt? Was würde das bedeuten?" },
  { text: "Von den Kindern tragen 30 % eine Brille und 80 % tragen keine Brille.", ok: false, test: "Zähle die Prozentzahlen zusammen. Wie viel Prozent der Kinder wären das insgesamt?" },
  { text: "Eine Firma steigert ihren Umsatz um 300 %.", ok: true, test: "Ein Umsatz von 10 000 € steigt um 300 %. Wie hoch ist der Zuwachs?" },
  { text: "Von 20 Äpfeln sind 25 Äpfel verfault, das sind 125 %.", ok: false, test: "Können von 20 Äpfeln mehr als 20 verfault sein?" },
  { text: "Der Wasserstand eines Flusses ist auf 250 % des Normalwerts gestiegen.", ok: true, test: "Der Normalwert ist 2 m. Wie viel Meter sind 250 % davon? Ist das möglich?" },
  { text: "Eine Pflanze ist um 200 % gewachsen.", ok: true, test: "Eine Pflanze ist 10 cm groß und wächst um 200 %. Wie viel Zentimeter sind das mehr?" },
  { text: "Die Hälfte der Kinder hat Geschwister und 60 % haben keine Geschwister.", ok: false, test: "Rechne die Hälfte in Prozent um und zähle beide Anteile zusammen." },
];

function mehr100(level: Level, rng: Rng): Draft {
  const count = level === 1 ? 4 : 6;
  const picked = retry(() => {
    const list = sample(rng, CLAIMS, count);
    const ok = list.filter((c) => c.ok).length;
    return ok >= 1 && ok <= count - 1 && Math.abs(ok - count / 2) <= 1 ? list : null;
  });
  const OPTIONS = ["möglich", "nicht möglich"];
  const rows: Inline[][][] = picked.map((c) => [[c.text], [selectM(OPTIONS, c.ok ? 0 : 1, () => `Prüfe es mit Zahlen. ${c.test}`)]]);
  const grid: Content = { t: "table", head: [["Aussage"], ["Das ist …"]], rows };
  // in Stufe 1 steigt der Preis um 100 %: bei 50 € wäre der neue Preis 100 € und damit gleich der Prozentzahl
  const base = retry(() => { const v = pick(rng, [20, 40, 50, 60, 80, 120, 200]); return level === 1 && v === 50 ? null : v; });
  const p = retry(() => { const v = level === 1 ? 100 : pick(rng, [120, 150, 200, 250, 300]); return base * (1 + v / 100) === v || base === v ? null : v; });
  const steps: Step[] = [
    { ...step("Welche Aussagen sind möglich, welche nicht?", [grid],
      "Setze eine Zahl ein, zum Beispiel 100 €. Was ergibt die Aussage für diesen Wert?",
      "Ein Anteil kann nicht größer als das Ganze sein, eine Senkung nicht größer als 100 %.; Eine Zunahme dagegen kann beliebig groß sein, auch über 100 %."),
      hintRetry: "Prüfe bei jeder Aussage: Sind es Anteile eines Ganzen, die mehr als 100 % ergeben? Oder ist es eine Veränderung, die nach oben keine Grenze hat?" },
  ];
  {
    const price = base * (1 + p / 100);
    steps.push({ ...step(`Ein Preis von ${money(base)} steigt um ${p} %. Wie hoch ist der neue Preis?`, [text("Neuer Preis: ", gapE(price, { mistakes: [mk(r2(base * p / 100), `Das ist nur der Zuwachs. Der alte Preis ${money(base)} gehört noch dazu.`), mk(r2(base * (1 - p / 100)), "Der Preis steigt, er sinkt nicht.")] }))],
      `Wie viel Euro sind ${p} % von ${money(base)}? Was gehört außerdem zum neuen Preis?`,
      `${p} % von ${money(base)} sind ${money(base * p / 100)}.; Der neue Preis ist ${money(base)} + ${money(base * p / 100)} = ${money(price)}.`),
      hintRetry: `Berechne ${p} % von ${money(base)}. Zähle den alten Preis dazu.` });
    if (level === 3) {
      const q = retry(() => { const v = pick(rng, [120, 150, 200, 250]); return base * (v / 100) === v || base * (v / 100) === base * (1 + p / 100) ? null : v; });
      const target = base * (q / 100);
      steps.push({ ...step(`Der Preis steigt auf ${q} % des alten Preises ${money(base)}. Wie hoch ist der neue Preis?`, [text("Neuer Preis: ", gapE(target, { mistakes: [mk(r2(base * (1 + q / 100)), `„Auf ${q} %“ heißt: Der neue Preis ist ${q} % vom alten. Es kommt nichts mehr dazu.`)] }))],
        `„Auf ${q} %“ und „um ${q} %“ bedeuten nicht dasselbe. Wie viel Prozent des alten Preises sind der neue Preis?`,
        `Der neue Preis ist ${q} % von ${money(base)}, also ${money(target)}.; „Auf ${q} %“ meint den ganzen neuen Preis, „um ${q} %“ meint nur den Zuwachs.`),
        hintRetry: `Der neue Preis ist ${q} % von ${money(base)}. Rechne diesen Prozentwert aus.` });
    }
  }
  return { intro: [text("Prozentzahlen über 100 sind nicht immer falsch. Prüfe, wann sie möglich sind.")], steps };
}

// ===========================================================================
// knobel-proz-zeitung: Die Zeitungsmeldung (zwei Änderungen hintereinander)

function zeitung(level: Level, rng: Rng): Draft {
  const mixed = level === 3;
  const { a, b } = retry(() => {
    let x = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25]);
    let y = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25]);
    if (mixed) { if (coin(rng)) x = -x; else y = -y; if (coin(rng)) { y = -Math.abs(y); } }
    if (level === 2) { x = -x; y = -y; }
    if (!mixed && x === y) return null;
    const total = ((1 + x / 100) * (1 + y / 100) - 1) * 100;
    if (!twoDec(total)) return null;
    if (mixed && Math.abs(total - (x + y)) < 0.05) return null;
    return { a: x, b: y };
  });
  const start = level === 1 ? pick(rng, [100, 200, 400]) : pick(rng, [50, 80, 120, 200, 250, 400, 500]);
  const claimed = a + b;
  const w = (p: number) => (p >= 0 ? `um ${Math.abs(p)} %` : `um ${Math.abs(p)} %`);
  const verb = (p: number) => (p >= 0 ? "steigen" : "sinken");
  const verb2 = (p: number) => (p >= 0 ? "steigen" : "sinken");
  const after1 = start * (1 + a / 100), after2 = after1 * (1 + b / 100);
  const totalPc = ((after2 - start) / start) * 100;
  const claimWord = (p: number) => (p >= 0 ? `um ${fmt(Math.abs(p))} %` : `um ${fmt(Math.abs(p))} %`);
  const claimVerb = claimed >= 0 ? "gestiegen" : "gesunken";
  const headline = `Erst ${verb(a)} die Preise ${w(a)}, im nächsten Jahr ${verb2(b)} sie ${w(b)}, also sind sie insgesamt ${claimed === 0 ? "gleich geblieben" : `${claimWord(claimed)} ${claimVerb}`}.`;
  const why = choiceM(rng, "Die zweite Änderung gilt für den neuen Preis, nicht für den alten.", [
    "Die Zeitung hat sich verrechnet, Prozentzahlen darf man nie addieren.",
    "Der Preis wird zwischendurch gerundet, deshalb passt es nicht ganz.",
    a * b < 0
      ? `Die Meldung stimmt, denn ${fmt(Math.max(Math.abs(a), Math.abs(b)))} % minus ${fmt(Math.min(Math.abs(a), Math.abs(b)))} % sind ${fmt(Math.abs(claimed))} %.`
      : `Die Meldung stimmt, denn ${fmt(Math.abs(a))} % und ${fmt(Math.abs(b))} % sind zusammen ${fmt(Math.abs(claimed))} %.`,
  ], (option) => option.startsWith("Die Zeitung")
    ? "Es geht um einen bestimmten Grund. Von welchem Preis aus wird die zweite Änderung berechnet?"
    : option.startsWith("Der Preis wird")
      ? "Hier wird nicht gerundet, deine Zwischenwerte sind genau. Woher kommt der Unterschied dann?"
      : `Vergleiche mit deiner Rechnung: Du hast ${pc(totalPc)} gerechnet, die Zeitung ${pc(claimed)}. Sind das dieselben Werte?`, 4);
  const first = `Preis nach dem ersten Jahr`;
  return {
    intro: [text(`In der Zeitung steht: „${headline}“ Du prüfst diese Meldung mit einem Beispielpreis von ${money(start)}.`)],
    steps: [
      { ...step(`Wie hoch ist der Beispielpreis nach dem ersten Jahr, wie hoch nach dem zweiten Jahr?`,
        [text("Nach dem ersten Jahr: ", gapE(after1, { mistakes: [mk(r2(start * (1 - a / 100)), `Der Preis ${a >= 0 ? "steigt" : "sinkt"} im ersten Jahr. Rechne in die richtige Richtung.`)] })),
          text("Nach dem zweiten Jahr: ", gapE(after2, { mistakes: [mk(r2(start * (1 + claimed / 100)), `Das ist die Rechnung der Zeitung. Die zweite Änderung bezieht sich auf den Preis nach dem ersten Jahr, also auf ${money(after1)}.`)] }))],
        `Wie viel Euro sind ${fmt(Math.abs(a))} % von ${money(start)}? Wie ändert sich der Preis dann im ersten Jahr?`,
        `Im ersten Jahr sind ${fmt(Math.abs(a))} % von ${money(start)} gleich ${money(Math.abs(start * a / 100))}, der Preis ${a >= 0 ? "steigt" : "sinkt"} auf ${money(after1)}.; Im zweiten Jahr sind ${fmt(Math.abs(b))} % von ${money(after1)} gleich ${money(Math.abs(after1 * b / 100))}, der Preis ${b >= 0 ? "steigt" : "sinkt"} auf ${money(after2)}.`),
        hintRetry: `Rechne ${fmt(Math.abs(a))} % von ${money(start)} aus. ${a >= 0 ? "Zähle den Betrag zum Preis dazu" : "Ziehe den Betrag vom Preis ab"}.` },
      { ...step("Um wie viel Prozent hat sich der Preis in den beiden Jahren zusammen verändert?",
        [text(Math.abs(totalPc) < 1e-9 ? "Veränderung: " : totalPc > 0 ? "Zunahme: " : "Abnahme: ", gapP(Math.abs(totalPc), { mistakes: [mk(Math.abs(claimed), "Das ist die Rechnung der Zeitung. Vergleiche den Preis nach dem zweiten Jahr mit dem Beispielpreis am Anfang.")] }))],
        `Vergleiche ${money(after2)} mit dem Anfangspreis ${money(start)}. Um wie viel Euro unterscheiden sie sich, und wie viel Prozent von ${money(start)} sind das?`,
        `Der Unterschied ist ${money(Math.abs(after2 - start))}.; Das sind ${money(Math.abs(after2 - start))} : ${money(start)} = ${fmt(r4(Math.abs(after2 - start) / start))}, also ${pc(Math.abs(totalPc))}.`),
        hintRetry: "Teile den Unterschied der beiden Preise durch den Anfangspreis und schreibe das Ergebnis als Prozentsatz." },
      step("Warum stimmt die Meldung nicht ganz?", [why],
        `Von welchem Preis aus wird die zweite Änderung berechnet?`,
        `Im ersten Jahr ist der Grundwert ${money(start)}, im zweiten Jahr ${money(after1)}.; Weil sich die Grundwerte unterscheiden, darf man die Prozentzahlen nicht einfach addieren.`),
    ],
  };
  void first; void rowsTable;
}

// ===========================================================================

export const k7Knobel2Blocks: BlockDef[] = [
  block("knobel-proz-falle", ALL, falle),
  block("knobel-proz-prozentwert", ALL, prozentwert),
  block("knobel-proz-spar", ALL, spar),
  block("knobel-proz-mehr100", ALL, mehr100),
  block("knobel-proz-zeitung", ALL, zeitung),
];
void randInt;
