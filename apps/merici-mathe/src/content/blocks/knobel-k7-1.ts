// Klasse 7 · Kapitel 1 · Abschnitt „Knobeln und Spielen“: Knobelaufgaben zu Zuordnungen.
// Siehe docs/plan-knobeln/KLASSE-7-8.md. Vorbild: f7-k3-knobeln.ts. Offene Antworten werden über Bedingungen geprüft,
// Begründungen sind eine Auswahl mit eigener Rückmeldung je falscher Option.

import {
  ALL, block, choiceBal, choiceM, coin, type Draft, fmt, type Inline, mk, money, NAMES7, pick, randInt, retry, r2, rowsTable, sample, selectM, sgap, shuffle,
  table, text, type BlockDef, type Content, type Level, type Rng,
} from "./util-f7-knobel";
import { step } from "./util-f7-k3a";
import type { Step } from "../types";

const lcm = (a: number, b: number): number => { let x = a, y = b; while (y) [x, y] = [y, x % y]; return (a * b) / x; };
const decimals = (v: number): boolean => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9;

// ===========================================================================
// knobel-zuo-tabellen: Ein Startwert, drei Tabellen

function tabellen(level: Level, rng: Rng): Draft {
  const xsList: number[][] = level === 1
    ? [[1, 2, 3, 4], [1, 2, 4, 8], [1, 2, 3, 6], [1, 2, 5, 10], [1, 2, 4, 5], [1, 3, 4, 6], [1, 2, 6, 12], [1, 2, 3, 12]]
    : level === 2
      ? [[2, 3, 4, 6], [2, 4, 5, 10], [3, 4, 6, 12], [2, 3, 6, 9], [4, 5, 8, 10]]
      : [[1, 2, 3, 4, 5], [1, 2, 4, 5, 8], [2, 3, 4, 5, 6], [1, 2, 3, 5, 6]];
  const { xs, y0 } = retry(() => {
    const list = pick(rng, xsList);
    const y = level === 3 ? randInt(rng, 3, 40) : randInt(rng, 2, 60);
    const x0 = list[0];
    const prod = x0 * y;
    const ok = list.every((x) => {
      const prop = (y * x) / x0, anti = prod / x;
      return level === 3 ? decimals(prop) && decimals(anti) : Number.isInteger(prop) && Number.isInteger(anti);
    });
    // Stufe 3: mindestens ein Wert mit Komma, sonst wäre es nur Stufe 2 mit größeren Zahlen
    const hasDec = list.some((x) => !Number.isInteger(prod / x) || !Number.isInteger((y * x) / x0));
    if (!ok || (level === 3 && !hasDec)) return null;
    if (level === 1 && y % lcm(list[0], list[list.length - 1]) !== 0 && list.some((x) => (x0 * y) % x !== 0)) return null;
    return { xs: list, y0: y };
  });
  const x0 = xs[0];
  const prodC = x0 * y0;
  const k = r2(y0 / x0);
  const prop = xs.map((x) => r2((y0 * x) / x0));
  const anti = xs.map((x) => r2(prodC / x));
  const xRow = (): Inline[] => ["x"];
  const tableFor = (ys: (number | Inline)[]): Content => rowsTable([
    ["x", ...xs.map((x) => fmt(x))],
    ["y", ...ys.map((y) => (typeof y === "number" ? fmt(y) : y))],
  ]);
  void xRow;
  const first = xs[1];
  const gapsA = prop.map((v, i) => i === 0 ? v : sgap(v, {
    width: 4,
    mistakes: [
      mk(anti[i], "Das passt zu antiproportional: Dort wird y kleiner, wenn x größer wird. Hier soll y mit x im selben Verhältnis wachsen."),
      mk(r2(y0 + (xs[i] - x0)), "Nicht addieren. Wird x mit einer Zahl multipliziert, wird auch y mit dieser Zahl multipliziert."),
    ],
  }));
  const gapsB = anti.map((v, i) => i === 0 ? v : sgap(v, {
    width: 4,
    mistakes: [
      mk(prop[i], "Das passt zu proportional: Dort wird y größer, wenn x größer wird. Hier soll y kleiner werden."),
      mk(r2(y0 - (xs[i] - x0)), "Nicht subtrahieren. Wird x mit einer Zahl multipliziert, wird y durch diese Zahl geteilt."),
    ],
  }));
  const steps: Step[] = [
    { ...step("Ergänze die Tabelle so, dass die Zuordnung proportional ist.", [tableFor(gapsA)],
      `Von x = ${x0} zu x = ${first}: Mit welcher Zahl wird x multipliziert? Was passiert dann mit y?`,
      `Bei einer proportionalen Zuordnung bleibt y : x immer gleich. Hier ist ${fmt(y0)} : ${fmt(x0)} = ${fmt(k)}.; Jeder Wert ist x mal ${fmt(k)}, also ${prop.map(fmt).join(", ")}.`),
      hintRetry: `Der Quotient y : x ist in jeder Spalte gleich. Bestimme ihn aus der ersten Spalte: ${fmt(y0)} : ${fmt(x0)}.` },
    { ...step("Ergänze die Tabelle so, dass die Zuordnung antiproportional ist.", [tableFor(gapsB)],
      `Von x = ${x0} zu x = ${first}: Mit welcher Zahl wird x multipliziert? Was passiert dann mit y?`,
      `Bei einer antiproportionalen Zuordnung bleibt das Produkt x · y immer gleich. Hier ist ${fmt(x0)} · ${fmt(y0)} = ${fmt(prodC)}.; Jedes y ist ${fmt(prodC)} geteilt durch x, also ${anti.map(fmt).join(", ")}.`),
      hintRetry: `Das Produkt x · y ist in jeder Spalte gleich. Bestimme es aus der ersten Spalte: ${fmt(x0)} · ${fmt(y0)}.` },
  ];
  {
    const wrongProp = prop[1], wrongAnti = anti[1];
    const own = retry(() => { const v = randInt(rng, 2, Math.max(12, Math.round(y0 * 2))); return v === wrongProp || v === wrongAnti ? null : v; });
    const field = sgap(own, {
      width: 4, decimal: true, accept: `x > 0 and x != ${wrongProp} and x != ${wrongAnti}`,
      acceptMessage: "Diese Zahl passt nicht. Wähle eine positive Zahl, mit der die Zuordnung weder proportional noch antiproportional ist.",
      mistakes: [
        mk(wrongProp, `Mit ${fmt(wrongProp)} ist die Zuordnung proportional. Gesucht ist ein Wert, der zu keinem der beiden Typen passt.`),
        mk(wrongAnti, `Mit ${fmt(wrongAnti)} ist die Zuordnung antiproportional. Gesucht ist ein Wert, der zu keinem der beiden Typen passt.`),
      ],
    });
    steps.push({ ...step("Ergänze die Tabelle so, dass die Zuordnung weder proportional noch antiproportional ist.",
      [rowsTable([["x", fmt(x0), fmt(xs[1])], ["y", fmt(y0), [field]]])],
      `Welcher Wert für y wäre bei x = ${fmt(xs[1])} proportional, welcher antiproportional? Diese beiden Werte sind verboten.`,
      `Proportional wäre y = ${fmt(wrongProp)}, antiproportional y = ${fmt(wrongAnti)}.; Jeder andere Wert ist richtig, zum Beispiel ${fmt(own)}.`),
      hintRetry: "Du suchst nur einen einzigen Wert. Er darf von beiden verbotenen Werten verschieden sein." });
  }
  // Woran erkennt man antiproportional?
  const s0 = x0 + y0, s1 = xs[1] + anti[1];
  const how = choiceM(rng, "Das Produkt x · y ist in jeder Spalte gleich.", [
    "Der Quotient y : x ist in jeder Spalte gleich.",
    "Die Summe x + y ist in jeder Spalte gleich.",
    "Wenn x größer wird, wird y kleiner.",
  ], (option) => option.startsWith("Der Quotient")
    ? "Das ist das Merkmal der proportionalen Tabelle von oben. Was passiert in der antiproportionalen Tabelle mit y, wenn x größer wird?"
    : option.startsWith("Die Summe")
      ? `Rechne in deiner antiproportionalen Tabelle nach: In der ersten Spalte ist ${fmt(x0)} + ${fmt(y0)} = ${fmt(s0)}, in der zweiten Spalte ${fmt(xs[1])} + ${fmt(anti[1])} = ${fmt(r2(s1))}.`
      : "Das reicht nicht. Bei y = 20 − x wird y auch kleiner, wenn x größer wird, und die Zuordnung ist nicht antiproportional. Wie prüfst du es genau?", 4);
  steps.push(step("Woran erkennst du in einer Tabelle, dass die Zuordnung antiproportional ist?", [how],
    `Vergleiche deine antiproportionale Tabelle von oben: Was bleibt in den Spalten ${fmt(x0)} und ${fmt(xs[1])} gleich, wenn du x und y verrechnest?`,
    `Bei einer antiproportionalen Zuordnung ist das Produkt x · y immer gleich.; Hier ist es ${fmt(prodC)}.`));
  return {
    intro: [text(`In jeder Tabelle steht für x = ${fmt(x0)} schon der Wert y = ${fmt(y0)}.`)],
    steps,
  };
}

// ===========================================================================
// knobel-zuo-rechtecke: Alle Rechtecke mit gleicher Fläche (Stufe 3: gleicher Umfang)

const divisors = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0);

function rechtecke(level: Level, rng: Rng): Draft {
  if (level === 3) return umfang(rng);
  const area = pick(rng, level === 1 ? [12, 16, 18, 20, 24, 28, 30, 32, 36, 40] : [24, 30, 36, 40, 48, 60, 72, 80, 90, 96]);
  let divs = divisors(area);
  const cap = level === 1 ? 6 : 7;
  // Länge 2 muss vorkommen (Verdopplung), die Auswahl der übrigen Zeilen wechselt
  if (divs.length > cap) divs = [divs[0], divs[1], ...sample(rng, divs.slice(2, -1), cap - 3).sort((p, q) => p - q), divs[divs.length - 1]];
  // Länge wächst, Breite = Fläche : Länge. Stufe 2: mal fehlt die Länge, mal die Breite.
  const rows: Inline[][] = divs.map((l, i): Inline[] => {
    const b = area / l;
    if (i === 0) return [fmt(l), fmt(b)];
    if (level === 1 || i % 2 === 1) {
      return [fmt(l), sgap(b, { width: 3, mistakes: [mk(Math.max(1, l - 1), "Die Fläche muss immer " + fmt(area) + " Kästchen groß sein. Rechne Länge mal Breite.")] })];
    }
    return [sgap(l, { width: 3 }), fmt(b)];
  }) as Inline[][];
  const grid: Content = { t: "table", head: [["Länge"], ["Breite"]], rows: rows.map((r) => r.map((c) => (Array.isArray(c) ? c : [c]))) } as Content;
  // Verdopplung: Länge l und 2l kommen beide vor
  const l = retry(() => { const v = pick(rng, divs); return divs.includes(2 * v) ? v : null; });
  const doubling = choiceM(rng, "Die Breite wird halbiert.", [
    "Die Breite wird auch doppelt so groß.",
    "Die Breite bleibt gleich.",
    `Die Breite wird um ${fmt(area / l - area / (2 * l) + 1)} kleiner.`,
  ], () => `Schau in der Tabelle auf die Zeilen mit Länge ${fmt(l)} und Länge ${fmt(2 * l)}. Wie hat sich die Breite verändert?`, 4);
  const word = choiceBal(rng, `Länge · Breite ist immer ${fmt(area)}, deshalb ist die Zuordnung antiproportional.`, [
    "Die Breite wird kleiner, wenn die Länge größer wird. Deshalb ist es immer antiproportional.",
    `Die Fläche ist immer ${fmt(area)} Kästchen, deshalb ist die Zuordnung proportional.`,
    "Die Zahlen in der Tabelle sehen nicht regelmäßig aus, deshalb ist die Zuordnung weder noch.",
    "Die Zuordnung ist weder noch.",
    "Die Breite sinkt, wenn die Länge steigt, und so etwas heißt antiproportional, auch wenn das Produkt nicht gleich bleibt.",
  ], (option) => option.startsWith("Die Breite wird kleiner")
    ? "Das reicht nicht. Bei y = 20 − x wird y auch kleiner, und die Zuordnung ist nicht antiproportional. Was bleibt in deiner Tabelle in jeder Zeile gleich?"
    : option.startsWith("Die Fläche")
      ? `Prüfe den Quotienten Breite : Länge in den ersten beiden Zeilen. Ist er gleich? Was bleibt stattdessen gleich?`
      : "Die Zahlen folgen einer Regel. Was bleibt in jeder Zeile gleich, wenn du Länge und Breite verrechnest?", 4);
  return {
    intro: [text(`Auf Kästchenpapier legst du Rechtecke mit genau ${fmt(area)} Kästchen. Länge und Breite sind ganze Zahlen. Die erste Zeile ist schon ausgefüllt.`)],
    steps: [
      { ...step(level === 1 ? "Ergänze die Breite in jeder Zeile." : "Ergänze die fehlende Länge oder Breite in jeder Zeile.", [grid],
        `Wie viele Kästchen hat jedes Rechteck? Wie hängen Länge, Breite und diese Anzahl zusammen?`,
        `Jedes Rechteck hat ${fmt(area)} Kästchen, also gilt Länge · Breite = ${fmt(area)}.; Die fehlende Zahl ist ${fmt(area)} geteilt durch die bekannte Zahl der Zeile.`),
        hintRetry: `Welche Breite braucht ein Rechteck mit Länge ${fmt(divs[1])}, damit es genauso viele Kästchen hat wie das Rechteck der ersten Zeile?` },
      step("Was passiert mit der Breite, wenn die Länge verdoppelt wird?", [doubling],
        `Suche zwei Zeilen, in denen die zweite Länge doppelt so groß ist wie die erste, zum Beispiel ${fmt(l)} und ${fmt(2 * l)}.`,
        `Länge ${fmt(l)} gehört zur Breite ${fmt(area / l)}, Länge ${fmt(2 * l)} zur Breite ${fmt(area / (2 * l))}.; Die Breite ist halb so groß.`),
      step("Welche Begründung stimmt?", [word],
        "Rechne in zwei Zeilen Länge mal Breite aus. Was fällt auf?",
        `Länge · Breite ist in jeder Zeile ${fmt(area)}.; Ein gleichbleibendes Produkt gehört zu einer antiproportionalen Zuordnung.`),
    ],
  };
}

function umfang(rng: Rng): Draft {
  const half = pick(rng, [8, 9, 10, 11, 12, 13, 14]); // halber Umfang
  const u = 2 * half;
  const lens = sample(rng, Array.from({ length: half - 2 }, (_, i) => i + 2), 4).sort((p, q) => p - q);
  const all = [1, ...lens];
  const rows = all.map((l, i) => i === 0
    ? [fmt(l), fmt(half - l), fmt(l * (half - l))]
    : [fmt(l),
      sgap(half - l, { width: 3, mistakes: [mk(Math.max(1, l * 2 - half), "Der Umfang ist " + fmt(u) + " cm. Zähle Länge und Breite zusammen: Sie ergeben den halben Umfang.")] }),
      sgap(l * (half - l), { width: 4 })]) as Inline[][];
  const grid: Content = table(["Länge in cm", "Breite in cm", "Länge · Breite in cm²"], rows);
  const same = choiceBal(rng, `Länge + Breite ist immer ${fmt(half)} cm.`, [
    `Länge · Breite ist immer ${fmt(all[0] * (half - all[0]))} cm².`,
    "Länge : Breite ist immer gleich.",
    "Nichts bleibt gleich, jede Zeile ist anders.",
    "Die Breite bleibt gleich.",
    `Das Produkt Länge · Breite bleibt gleich, es ist immer ${fmt(all[0] * (half - all[0]))} cm².`,
  ], (option) => option.startsWith("Länge ·") || option.startsWith("Das Produkt")
    ? `Schau in die letzte Spalte deiner Tabelle: ${fmt(all[0] * (half - all[0]))}, dann ${fmt(all[1] * (half - all[1]))}. Bleibt das Produkt gleich?`
    : option.startsWith("Länge :")
      ? "Rechne den Quotienten Länge : Breite für die ersten zwei Zeilen aus. Ist er gleich?"
      : "Der Umfang ist bei allen Rechtecken derselbe. Was heißt das für Länge und Breite zusammen?", 4);
  const kind = choiceBal(rng, "Nein, denn die Produkte Länge · Breite in der letzten Spalte sind verschieden.", [
    "Ja, denn die Breite wird kleiner, wenn die Länge größer wird.",
    "Ja, denn Länge und Breite ergeben immer denselben Umfang.",
    "Nein, denn die Zuordnung ist proportional, die Summe bleibt gleich.",
    "Ja, denn Länge und Breite gehören zu demselben Rechteck mit festem Umfang und sind deshalb antiproportional.",
    "Ja, denn die Breite sinkt.",
  ], (option) => option.startsWith("Ja, denn die Breite")
    ? "Das reicht nicht. Auch bei y = 20 − x wird y kleiner. Entscheidend ist, ob das Produkt gleich bleibt. Prüfe es in der letzten Spalte."
    : option.startsWith("Ja, denn Länge")
      ? "Der Umfang wird mit 2 · Länge + 2 · Breite berechnet, das ist keine Rechnung mit dem Produkt. Prüfe das Produkt in der letzten Spalte."
      : option.includes("proportional")
        ? "Bei proportionalen Zuordnungen ist der Quotient gleich und die Werte wachsen gemeinsam. Hier wird die Breite kleiner, wenn die Länge größer wird."
        : "Schau in die Tabelle: Die Breite ändert sich von Zeile zu Zeile.", 4);
  return {
    intro: [text(`Alle Rechtecke haben den Umfang ${fmt(u)} cm. Länge und Breite sind ganze Zahlen. Die erste Zeile ist ausgefüllt.`)],
    steps: [
      { ...step("Ergänze die Breite und das Produkt Länge · Breite.", [grid],
        `Wie berechnest du den Umfang eines Rechtecks aus Länge und Breite?`,
        `Der halbe Umfang ist ${fmt(half)} cm, also Länge + Breite = ${fmt(half)}.; Die Breite ist ${fmt(half)} minus die Länge, das Produkt multiplizierst du aus.`),
        hintRetry: `Der Umfang ist ${fmt(u)} cm, also ist 2 · (Länge + Breite) = ${fmt(u)}. Was gilt dann für Länge + Breite?` },
      step("Was bleibt in jeder Zeile gleich?", [same],
        "Vergleiche die Zeilen. Rechne Länge und Breite auf verschiedene Weisen zusammen.",
        `Länge + Breite ist immer ${fmt(half)} cm, weil der Umfang gleich ist.; Das Produkt ändert sich von Zeile zu Zeile.`),
      step("Ist die Zuordnung Länge zu Breite antiproportional?", [kind],
        "Welche Größe müsste in einer antiproportionalen Zuordnung gleich bleiben? Prüfe sie in deiner Tabelle.",
        "Antiproportional wäre die Zuordnung, wenn das Produkt Länge · Breite immer gleich wäre.; Hier ist die Summe gleich, das Produkt aber nicht."),
    ],
  };
}

// ===========================================================================
// knobel-zuo-taxi: Doppelt so viel, doppelt so teuer? (Stufe 1 Grundpreis, 2 zwei Angebote, 3 Mengenrabatt)

interface Tariff { intro: (g: string, p: string) => string; what: string; n: number; g: number[]; p: number[]; unit: (n: number) => string; ask: (n: number) => string }

const TARIFFS: Tariff[] = [
  { intro: (g, p) => `Eine Taxifahrt kostet eine feste Gebühr von ${g}. Dazu kommen ${p} für jeden Kilometer.`, what: "Fahrt", n: 2, g: [2, 3, 4, 5], p: [1.5, 2, 2.5, 3], unit: (n) => `${n} km`, ask: (n) => `eine Fahrt von ${n} km` },
  { intro: (g, p) => `Ein E-Roller kostet eine feste Gebühr von ${g} zum Entsperren. Dazu kommen ${p} für jede Minute.`, what: "Fahrt", n: 5, g: [1, 2], p: [0.2, 0.3, 0.4, 0.5], unit: (n) => `${n} Minuten`, ask: (n) => `${n} Minuten Fahrt` },
  { intro: (g, p) => `Ein Klempner berechnet eine feste Gebühr von ${g} für die Anfahrt. Dazu kommen ${p} für jede Arbeitsstunde.`, what: "Einsatz", n: 2, g: [30, 40, 50], p: [40, 50, 60], unit: (n) => `${n} Stunden`, ask: (n) => `ein Einsatz von ${n} Stunden` },
  { intro: (g, p) => `Ein Fotobuch kostet eine feste Gebühr von ${g}. Dazu kommen ${p} für jede Seite.`, what: "Fotobuch", n: 10, g: [5, 8, 10], p: [0.5, 0.75, 1], unit: (n) => `${n} Seiten`, ask: (n) => `ein Fotobuch mit ${n} Seiten` },
];

function taxi(level: Level, rng: Rng): Draft {
  if (level === 2) return zweiAngebote(rng);
  if (level === 3) return rabatt(rng);
  const { t, g, p, n } = retry(() => {
    const tt = pick(rng, TARIFFS), gg = pick(rng, tt.g), pp = pick(rng, tt.p);
    const naiveV = r2(2 * (gg + pp * tt.n));
    return [2 * tt.n, tt.n, gg, pp, 2 * pp, r2(gg + pp * tt.n)].includes(naiveV) ? null : { t: tt, g: gg, p: pp, n: tt.n };
  });
  const name = pick(rng, NAMES7);
  const price = (m: number) => r2(g + p * m);
  const p1 = price(n), p2 = price(2 * n);
  const naive = 2 * p1;
  const field = (v: number, m: number, doubled: boolean) => sgap(v, {
    width: 5, decimal: true, unit: "€",
    mistakes: [mk(r2(p * m), "Die feste Gebühr fehlt noch."), ...(doubled ? [mk(r2(naive), "Das wäre das Doppelte des ersten Preises. Rechne den Preis für die größere Menge neu aus.")] : [])],
  });
  const reason = choiceM(rng, "Die feste Gebühr wird nur einmal bezahlt, nicht doppelt.", [
    `${name} hat recht, denn doppelt so viel kostet immer doppelt so viel.`,
    `Für ${t.unit(2 * n)} zahlt man mehr als das Doppelte, weil große Mengen teurer sind.`,
    "Der Preis hängt gar nicht von der Menge ab.",
  ], (option) => option.startsWith(name)
    ? `Rechne nach: Das Doppelte von ${money(p1)} sind ${money(r2(naive))}. Stimmt das mit dem Preis für ${t.unit(2 * n)} überein?`
    : option.endsWith("teurer sind.")
      ? `Vergleiche ${money(p2)} mit dem Doppelten von ${money(p1)}. Welcher Betrag ist größer?`
      : `Vergleiche den Preis für ${t.unit(n)} mit dem Preis für ${t.unit(2 * n)}. Sie sind verschieden.`, 4);
  return {
    intro: [text(t.intro(money(g), money(p)))],
    steps: [
      { ...step(`Wie viel kostet ${t.ask(n)}, wie viel ${t.ask(2 * n)}?`, [text(`${t.unit(n)}: `, field(p1, n, false)), text(`${t.unit(2 * n)}: `, field(p2, 2 * n, true))],
        `Was kostet der Teil, der von der Menge abhängt, für ${t.unit(n)}? Was kommt noch dazu?`,
        `Zur festen Gebühr kommt der Preis je Einheit mal die Menge.; ${t.unit(n)} kosten ${money(g)} + ${fmt(n)} · ${money(p)} = ${money(p1)}.; ${t.unit(2 * n)} kosten ${money(g)} + ${fmt(2 * n)} · ${money(p)} = ${money(p2)}.`),
        hintRetry: `Für ${t.unit(n)}: Rechne ${fmt(n)} · ${money(p)} aus. Danach fehlt noch ein Betrag.` },
      { ...step(`${name} sagt: „Doppelt so viel, doppelt so teuer.“ Wie viel müsste ${t.ask(2 * n)} nach ${name}s Rechnung kosten?`,
        [text("nach der Rechnung: ", sgap(r2(naive), { width: 5, decimal: true, unit: "€", mistakes: [mk(p2, "Das ist der richtige Preis. Gesucht ist, was nach der Rechnung von " + name + " herauskäme.")] }))],
        `${name} verdoppelt den Preis für ${t.unit(n)}. Wie viel ist das?`,
        `${name} rechnet 2 · ${money(p1)} = ${money(r2(naive))}.; Der richtige Preis ist ${money(p2)}. Der Unterschied ist ${money(r2(naive - p2))}, das ist genau die feste Gebühr.`),
        hintRetry: `Den Preis für ${t.unit(n)} kennst du schon aus dem ersten Schritt. Was rechnet ${name} damit?` },
      step("Welche Begründung widerlegt die Behauptung?", [reason],
        `Vergleiche ${money(p2)} mit dem Doppelten von ${money(p1)}. Woher kommt der Unterschied?`,
        `Die feste Gebühr ${money(g)} fällt nur einmal an, in ${name}s Rechnung aber zweimal.; Deshalb ist die Zuordnung nicht proportional.`),
    ],
  };
}

function zweiAngebote(rng: Rng): Draft {
  const shops: { lead: string; label: string; pure: (a: string) => string; mix: (g: string, p: string) => string; unit: (n: number) => string; n: number; p: number[]; g: number[] }[] = [
    { lead: "Im Schwimmbad gibt es zwei Angebote.", label: "Angebot", pure: (a) => `${a} je Besuch`, mix: (g, p) => `${g} Jahresgebühr und ${p} je Besuch`, unit: (n) => `${n} Besuche`, n: 3, p: [1, 2], g: [6, 8, 10] },
    { lead: "Zwei Läden vermieten Fahrräder.", label: "Laden", pure: (a) => `${a} je Tag`, mix: (g, p) => `${g} Gebühr und ${p} je Tag`, unit: (n) => `${n} Tage`, n: 2, p: [4, 5, 6], g: [8, 10, 12] },
    { lead: "Eine Druckerei bietet zwei Tarife.", label: "Tarif", pure: (a) => `${a} je Plakat`, mix: (g, p) => `${g} Einrichtung und ${p} je Plakat`, unit: (n) => `${n} Plakate`, n: 5, p: [2, 3], g: [10, 20] },
  ];
  const s = pick(rng, shops);
  const n = s.n;
  const kind = pick(rng, ["eins", "eins", "beide", "keins"] as const);
  // zwei Angebote: reine Angebote (ohne Gebühr) sind proportional
  const mkOffer = (isPure: boolean) => ({ pure: isPure, g: isPure ? 0 : pick(rng, s.g), p: isPure ? pick(rng, [3, 4, 5, 6, 7, 8]) : pick(rng, s.p) });
  const offers = retry(() => {
    const pureFirst = coin(rng);
    const list = kind === "eins" ? [mkOffer(pureFirst), mkOffer(!pureFirst)] : kind === "beide" ? [mkOffer(true), mkOffer(true)] : [mkOffer(false), mkOffer(false)];
    // verschiedene Angebote, und kein Preis soll beide Angebote gleich machen
    const same = (m: number) => list[0].g + list[0].p * m === list[1].g + list[1].p * m;
    return list[0].g === list[1].g && list[0].p === list[1].p || same(n) || same(2 * n) ? null : list;
  });
  const price = (o: { g: number; p: number }, m: number) => o.g + o.p * m;
  const nm = (i: number) => `${s.label} ${i === 0 ? "A" : "B"}`;
  const f = (v: number, wrong: number[] = []) => sgap(v, { width: 4, unit: "€", mistakes: wrong.map((w) => mk(w, "Prüfe, ob du die feste Gebühr einmal dazugerechnet hast.")) });
  const cell = (i: number, m: number): Inline[] => [f(price(offers[i], m), offers[i].pure ? [] : [offers[i].p * m])];
  const prop = offers.map((o) => o.pure);
  const pl = s.label === "Laden" ? "Läden" : s.label === "Tarif" ? "Tarife" : "Angebote";
  const correct = kind === "eins" ? `Nur ${nm(prop[0] ? 0 : 1)}` : kind === "beide" ? `Beide ${pl}` : `Keiner der beiden ${pl}`;
  const choose = choiceM(rng, correct, [`Nur ${nm(0)}`, `Nur ${nm(1)}`, `Beide ${pl}`, `Keiner der beiden ${pl}`].filter((o) => o !== correct), (option) => {
    const i = option.endsWith("A") ? 0 : option.endsWith("B") ? 1 : -1;
    if (i >= 0) return `Verdopple den Preis für ${s.unit(n)} bei ${nm(i)} und vergleiche mit dem Preis für ${s.unit(2 * n)}. Ist das gleich?`;
    return `Prüfe bei jedem der beiden ${pl}: Ist der Preis für ${s.unit(2 * n)} genau das Doppelte vom Preis für ${s.unit(n)}?`;
  }, 4);
  const desc = (o: { pure: boolean; g: number; p: number }) => (o.pure ? s.pure(money(o.p)) : s.mix(money(o.g), money(o.p)));
  const why = offers.map((o, i) => `Bei ${nm(i)} ergibt das Doppelte von ${money(price(o, n))} den Betrag ${money(2 * price(o, n))}, und der Preis für ${s.unit(2 * n)} ist ${2 * price(o, n) === price(o, 2 * n) ? "ebenfalls" : "nur"} ${money(price(o, 2 * n))}`);
  return {
    intro: [text(`${s.lead} ${s.label} A: ${desc(offers[0])}. ${s.label} B: ${desc(offers[1])}.`)],
    steps: [
      { ...step(`Berechne die Preise für ${s.unit(n)} und für ${s.unit(2 * n)}.`,
        [table(["", `${s.unit(n)}`, `${s.unit(2 * n)}`], [[`${s.label} A`, cell(0, n), cell(0, 2 * n)], [`${s.label} B`, cell(1, n), cell(1, 2 * n)]])],
        "Bei einem Angebot mit fester Gebühr kommt zu den Kosten je Einheit noch etwas dazu. Was?",
        offers.map((o, i) => `Bei ${nm(i)} kosten ${s.unit(n)} ${o.pure ? "" : `${money(o.g)} + `}${fmt(n)} · ${money(o.p)}, das sind ${money(price(o, n))}, und ${s.unit(2 * n)} kosten ${money(price(o, 2 * n))}`).join("; ") + "."),
        hintRetry: "Rechne bei jedem Angebot zuerst den Teil, der von der Menge abhängt. Danach fehlt eventuell noch ein fester Betrag." },
      step("Bei welchem Angebot kostet die doppelte Menge genau das Doppelte?", [choose],
        `Verdopple jeweils den Preis für ${s.unit(n)} und vergleiche mit dem Preis für ${s.unit(2 * n)}.`,
        why.join("; ") + "; Nur Angebote ohne feste Gebühr sind proportional."),
    ],
  };
}

function rabatt(rng: Rng): Draft {
  const items = [
    { name: "Brötchen", unit: "Stück", p: [0.4, 0.5, 0.6], d: 0.1, t: 10 },
    { name: "Kopien", unit: "Seiten", p: [0.2, 0.3], d: 0.05, t: 20 },
    { name: "Schrauben", unit: "Stück", p: [0.3, 0.4], d: 0.05, t: 20 },
    { name: "Blumen", unit: "Stück", p: [1.5, 2, 2.5], d: 0.5, t: 10 },
  ];
  const it = pick(rng, items);
  const p = pick(rng, it.p);
  const t = it.t, half = t / 2;
  const price = (m: number) => r2(m * (m >= t ? p - it.d : p));
  const name = pick(rng, NAMES7);
  const f = (v: number) => sgap(v, { width: 5, decimal: true, unit: "€" });
  const naive = r2(2 * price(half));
  const E = it.unit === "Seiten" ? "Blatt" : "Stück";
  const choose = choiceBal(rng, `Ab ${t} ${it.unit} sinkt der Preis je ${E}, deshalb kosten ${t} ${it.unit} weniger als das Doppelte.`, [
    `Für ${t} ${it.unit} zahlt man mehr als das Doppelte, weil man viel mehr kauft.`,
    `Die Zuordnung ist proportional, denn mehr ${it.name} kosten immer mehr Geld.`,
    `Die Zuordnung ist antiproportional, denn der Preis je ${E} wird kleiner.`,
    `Der Preis ist gleich, weil der Preis je ${E} fest ist.`,
    `Für ${t} ${it.unit} zahlt man genau das Doppelte, weil doppelt so viele ${it.name} auch doppelt so viel kosten, egal wie viele es sind.`,
  ], (option) => option.includes("mehr als das Doppelte")
    ? `Das Doppelte von ${money(price(half))} sind ${money(naive)}. Ist der Preis für ${t} ${it.unit} größer?`
    : option.includes("genau das Doppelte") || option.startsWith("Der Preis ist gleich") || option.includes("proportional, denn mehr")
      ? "Bei proportionalen Zuordnungen kostet die doppelte Menge genau das Doppelte. Prüfe es mit deinen Preisen."
      : `Beim Kaufen von mehr ${it.name} wird der Gesamtpreis größer, nicht kleiner. Gefragt ist die Zuordnung Anzahl zu Gesamtpreis.`, 4);
  return {
    intro: [text(`${it.name === "Kopien" ? "Im Copyshop" : it.name === "Brötchen" ? "Beim Bäcker" : it.name === "Schrauben" ? "Im Baumarkt" : "Auf dem Markt"} kostet ein${it.name === "Kopien" ? "e Seite" : it.name === "Blumen" ? "e Blume" : it.name === "Brötchen" ? " Brötchen" : "e Schraube"} ${money(p)}. Ab ${t} ${it.unit} gilt für alle ${it.unit === "Seiten" ? "Seiten" : "Stücke"} ein Mengenrabatt: Jedes ${it.unit === "Seiten" ? "Blatt" : "Stück"} ist dann ${money(it.d)} billiger.`)],
    steps: [
      { ...step(`Berechne den Preis für ${half}, ${t} und ${2 * t} ${it.unit}.`,
        [table(["Anzahl", `${half}`, `${t}`, `${2 * t}`], [["Preis", [f(price(half))], [f(price(t))], [f(price(2 * t))]]])],
        `Ab ${t} ${it.unit} ändert sich der Preis je ${it.unit === "Seiten" ? "Blatt" : "Stück"}. Wie viel kostet ein ${it.unit === "Seiten" ? "Blatt" : "Stück"} dann?`,
        `Für ${half} ${it.unit} gilt der volle Preis: ${half} · ${money(p)} = ${money(price(half))}.; Ab ${t} ${it.unit} kostet jedes ${money(r2(p - it.d))}: ${t} · ${money(r2(p - it.d))} = ${money(price(t))} und ${2 * t} · ${money(r2(p - it.d))} = ${money(price(2 * t))}.`),
        hintRetry: `Was kostet ${it.unit === "Seiten" ? "ein Blatt" : "ein Stück"} ab ${t} ${it.unit}, und wie viele sind es dann?` },
      step(`${name} sagt: „Doppelt so viele ${it.name}, doppelt so teuer.“ Welche Begründung zeigt, dass das nicht immer stimmt?`, [choose],
        `Vergleiche ${money(price(t))} mit dem Doppelten von ${money(price(half))}.`,
        `Doppelt so viele ${it.name} wie ${half} sind ${t}. Doppelt so teuer wären ${money(naive)}, der Preis ist aber ${money(price(t))}.; Die Zuordnung ist nicht proportional, weil sich der Preis je ${it.unit === "Seiten" ? "Blatt" : "Stück"} ab ${t} ändert.`),
    ],
  };
}

// ===========================================================================
// knobel-zuo-karten: Proportional, antiproportional oder keines von beiden?

type Kind = "p" | "a" | "n";
interface Card { text: string; kind: Kind; test: string; hard?: boolean }

const CARDS: Card[] = [
  { text: "Anzahl der Brötchen und Gesamtpreis (jedes Brötchen kostet gleich viel)", kind: "p", test: "Vergleiche den Preis für 2 Brötchen mit dem Preis für 4 Brötchen." },
  { text: "Fahrzeit und Strecke bei gleichbleibender Geschwindigkeit", kind: "p", test: "Ein Auto fährt 1 Stunde und dann 2 Stunden gleich schnell. Vergleiche die Strecken." },
  { text: "Anzahl der Äpfel und Gesamtgewicht (alle Äpfel wiegen gleich viel)", kind: "p", test: "Vergleiche das Gewicht von 3 Äpfeln mit dem von 6 Äpfeln." },
  { text: "Seitenlänge eines Quadrats und Umfang", kind: "p", test: "Berechne den Umfang für die Seitenlänge 2 cm und für 4 cm." },
  { text: "Menge Benzin und Preis an der Tankstelle", kind: "p", test: "Vergleiche den Preis für 10 Liter mit dem Preis für 20 Liter." },
  { text: "Anzahl der Arbeiter und Bauzeit (alle arbeiten gleich schnell)", kind: "a", test: "Was passiert mit der Bauzeit, wenn doppelt so viele Arbeiter helfen?" },
  { text: "Geschwindigkeit und Fahrzeit für eine feste Strecke", kind: "a", test: "Du fährst doppelt so schnell. Wie verändert sich die Fahrzeit für dieselbe Strecke?" },
  { text: "Anzahl der Kinder und Anteil jedes Kindes an 24 Gummibärchen", kind: "a", test: "Vergleiche den Anteil bei 4 Kindern mit dem bei 8 Kindern." },
  { text: "Anzahl der Wasserhähne und Füllzeit einer Badewanne (alle Hähne gleich)", kind: "a", test: "Was passiert mit der Füllzeit, wenn zwei Hähne statt einem laufen?" },
  { text: "Länge und Breite aller Rechtecke mit 36 Kästchen", kind: "a", test: "Vergleiche die Breite bei Länge 3 mit der Breite bei Länge 6." },
  { text: "Alter eines Kindes und Körpergröße", kind: "n", test: "Ein Kind ist mit 6 Jahren 1,15 m groß. Ist es mit 12 Jahren genau 2,30 m groß?" },
  { text: "Seitenlänge eines Quadrats und Flächeninhalt", kind: "n", test: "Berechne den Flächeninhalt für 2 cm und für 4 cm Seitenlänge. Vergleiche.", hard: true },
  { text: "Strecke und Taxipreis (Grundpreis 3 €, dazu 2 € je Kilometer)", kind: "n", test: "Berechne den Preis für 1 km und für 2 km. Vergleiche.", hard: true },
  { text: "Anzahl der Brötchen und Preis (ab 10 Stück gibt es Mengenrabatt)", kind: "n", test: "Was kosten 5 Brötchen, was kosten 10? Vergleiche mit dem Doppelten.", hard: true },
  { text: "Zeit und Wasserstand in der Badewanne (am Anfang stehen schon 10 cm Wasser)", kind: "n", test: "Der Wasserstand ist nach 0 Minuten 10 cm. Nach 5 Minuten sind es 20 cm. Ist er nach 10 Minuten 40 cm?", hard: true },
  { text: "Seitenlänge eines Würfels und sein Volumen", kind: "n", test: "Berechne das Volumen für 1 cm und für 2 cm Kantenlänge. Vergleiche.", hard: true },
  { text: "Länge einer Rechteckseite (andere Seite 3 cm) und Umfang des Rechtecks", kind: "n", test: "Berechne den Umfang für die Länge 2 cm und für 4 cm. Vergleiche.", hard: true },
  { text: "Schuhgröße und Körpergröße", kind: "n", test: "Prüfe, ob doppelt so große Schuhe zu einer doppelt so großen Person gehören." },
];

function karten(level: Level, rng: Rng): Draft {
  const count = level === 1 ? 4 : level === 2 ? 5 : 6;
  const pool = level === 3 ? CARDS : CARDS.filter((c) => !c.hard);
  const picked = retry(() => {
    const list = sample(rng, pool, count);
    // Jede Art kommt vor; keine Art kommt öfter als die Hälfte vor; Stufe 3 enthält mindestens zwei Fallen
    const kinds = (["p", "a", "n"] as Kind[]).map((k) => list.filter((c) => c.kind === k).length);
    if (level === 3 && list.filter((c) => c.hard).length < 2) return null;
    return kinds.every((n) => n >= 1 && n <= Math.ceil(count / 2)) ? list : null;
  });
  const OPTIONS = ["proportional", "antiproportional", "weder noch"];
  const idx = (k: Kind) => (k === "p" ? 0 : k === "a" ? 1 : 2);
  const rows: Inline[][][] = picked.map((c) => [
    [c.text],
    [selectM(OPTIONS, idx(c.kind), (_o, i) => i === 0 ? `${c.test} Wird die zweite Größe dabei im gleichen Verhältnis größer?` : i === 1 ? `${c.test} Wird die zweite Größe dabei im umgekehrten Verhältnis kleiner?` : `${c.test} Gilt eine der beiden Regeln wirklich für alle Zahlen?`)],
  ]);
  const grid: Content = { t: "table", head: [["Zuordnung"], ["Die Zuordnung ist …"]], rows };
  const nums = picked.map((c) => c.kind);
  return {
    intro: [text("Es gibt Zuordnungen, die proportional sind, und solche, die antiproportional sind. Viele sind keins von beiden.")],
    steps: [{ ...step("Wähle für jede Zuordnung die richtige Antwort.", [grid],
      "Nimm eine Zahl für die erste Größe und die doppelte Zahl. Was passiert mit der zweiten Größe?",
      `Bei proportionalen Zuordnungen verdoppelt sich die zweite Größe, wenn sich die erste verdoppelt.; Bei antiproportionalen halbiert sie sich. Alles andere ist weder noch.`),
      hintRetry: "Verdopple die erste Größe mit einer Zahl deiner Wahl und rechne die zweite Größe aus. Verdoppelt oder halbiert sie sich oder keins von beidem?" }],
    context: nums.join(""),
  };
}

// ===========================================================================

export const k7Knobel1Blocks: BlockDef[] = [
  block("knobel-zuo-tabellen", ALL, tabellen),
  block("knobel-zuo-rechtecke", ALL, rechtecke),
  block("knobel-zuo-taxi", ALL, taxi),
  block("knobel-zuo-karten", ALL, karten),
];
void shuffle;
