// Klasse 9 · Kapitel 3 · Streifzug „Knobeln und Spielen“ (fakultativ, Förderung): Knobelaufgaben zu quadratischen Funktionen.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Offene Antworten (mehrere richtige Lösungen) prüft eine Bedingung (accept, distinct);
// Begründungen sind eine Auswahl mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Inline, Level, Rng, Step, WorkedLine } from "../types";
import { blk, cl, fd, num, pick, rd, sel, shuffle, stepW, text } from "./util-k9-k1";
import { choiceM, sample } from "./util-f7-k7";
import { table } from "./util-f7-k3a";
import { withRows } from "./knobel-k9-util";

const wl = (title: string, body: string, ...calc: string[]): WorkedLine => ({ title, text: body, ...(calc.length ? { calc } : {}) });
const sq = (n: number) => n * n;

// ===========================================================================
// knobel-parabel-hirte: Der Hirte und die Mauer

function hirte(level: Level, rng: Rng) {
  const L = level === 1 ? pick(rng, [40, 48, 60, 64, 72, 80, 100]) : level === 2 ? pick(rng, [48, 60, 72, 120]) : pick(rng, [48, 56, 60, 64, 72, 80]);
  const q = L / 4;                                    // beste Breite ohne Einschränkung
  const k = level === 3 ? pick(rng, [3, 4, 5, 6]) : 0;
  const M = level === 3 ? L / 2 - 2 * k : L;         // Länge der Mauer (Stufe 3 begrenzt)
  const xb = level === 3 ? (L - M) / 2 : q;          // beste erlaubte Breite
  const length = (x: number) => L - 2 * x;
  const area = (x: number) => x * length(x);
  const dd = level === 1 ? pick(rng, [2, 3, 4, 5].filter((v) => 3 * v < q)) : 0;
  const xs: number[] = level === 1
    ? pick(rng, [[-2, -1, 1, 3], [-3, -1, 1, 2], [-3, -2, 1, 2], [-1, 1, 2, 3]]).map((o) => q + o * dd)
    : level === 2
      ? sample(rng, [q - 6, q - 4, q - 2, q + 2, q + 4, q + 6, q + 8, q - 8].filter((v) => v > 0 && v < L / 2 && Math.abs(v - L / 3) > 0.01), 4).sort((a, b) => a - b)
      : [xb - 5, xb - 2, xb + 2, xb + 5];
  const rows: (string | Inline | Inline[])[][] = xs.map((x) => [
    `${fd(x)} m`,
    num(length(x), { width: 3, unit: "m", mistakes: [{ value: L - x, message: "An der Mauer braucht man keinen Zaun. Die zwei kurzen Seiten brauchen zusammen 2 · x Zaun." }] }),
    num(area(x), { width: 4, unit: "m²", mistakes: [{ value: x * L, message: "Die Länge ist nicht der ganze Zaun. Zwei Stücke der Breite x gehen ab." }, { value: x * (L - x), message: "Zwei Seiten der Breite x brauchen Zaun, nicht nur eine." }] }),
  ]);
  const intro = level === 3
    ? `Ein Hirte hat ${L} m Zaun. Er umzäunt eine rechteckige Weide, die an einer Mauer liegt. An der Mauer braucht er keinen Zaun. Die Mauer ist aber nur ${M} m lang, die Weide darf an der Mauer also nicht länger sein.`
    : `Ein Hirte hat ${L} m Zaun. Er umzäunt eine rechteckige Weide, die an einer Mauer liegt. An der Mauer braucht er keinen Zaun, der Zaun reicht also nur für drei Seiten.`;
  const step1 = stepW(
    `${intro} Die Breite der Weide (senkrecht zur Mauer) heißt x. Berechne für jede Breite die Länge an der Mauer und die Fläche.`,
    [table(["Breite x", "Länge an der Mauer", "Fläche"], rows)],
    `Zwei Seiten haben die Breite x, die dritte Seite ist die Länge. Wie viel Zaun bleibt für die Länge übrig?`,
    xs.map((x) => `Bei x = ${fd(x)} m ist die Länge ${fd(length(x))} m und die Fläche ${fd(area(x))} m²`).join("; "),
    xs.map((x) => wl(`x = ${fd(x)} m`, `Die zwei kurzen Seiten brauchen ${fd(2 * x)} m Zaun. Der Rest ist die Länge.`, `Länge = ${L} m − 2 · ${fd(x)} m = ${fd(length(x))} m`, `Fläche = ${fd(x)} m · ${fd(length(x))} m = ${fd(area(x))} m²`)),
  );
  step1.hintRetry = `Für x = ${fd(xs[0])} m brauchen die zwei kurzen Seiten zweimal x an Zaun. Wie lang ist dann die dritte Seite?`;
  if (level === 3) {
    step1.keyInstruction = step1.instruction;
    step1.instruction += " Nicht jede Breite passt an die Mauer. Rechne trotzdem alle Zeilen aus und prüfe danach, welche erlaubt sind.";
  }
  const steps: Step[] = [step1];

  steps.push(stepW(
    level === 3 ? `Welche Breite ist jetzt die beste? Beachte, dass die Länge höchstens ${M} m sein darf. Wie groß ist dann die Fläche?` : "Welche Breite ergibt die größte Fläche? Wie groß ist diese Fläche? Probiere weitere Breiten aus und suche das Maximum.",
    [text("Beste Breite x = ", num(xb, { width: 3, unit: "m" })), text("Größte Fläche = ", num(area(xb), { width: 4, unit: "m²" }))],
    level === 3
      ? `Welche Zeilen deiner Tabelle sind erlaubt? Die Länge darf höchstens ${M} m sein. Wo ist die Fläche unter diesen Zeilen am größten?`
      : "Die Fläche steigt erst und fällt dann wieder. Wo liegt der höchste Punkt? Probiere Breiten zwischen den größten Flächen deiner Tabelle.",
    `x = ${fd(xb)} m, Fläche ${fd(area(xb))} m².`,
    level === 3
      ? [
        wl("Grenze der Mauer", `Die Länge ist ${L} − 2x und soll höchstens ${M} sein. Das gilt für x ≥ ${fd(xb)}.`, `${L} − 2 · ${fd(xb)} = ${M}`),
        wl("Beste Breite", `Ab x = ${fd(xb)} wird die Fläche mit wachsendem x kleiner. Die beste erlaubte Breite liegt deshalb am Rand.`, `Fläche = ${fd(xb)} m · ${M} m = ${fd(area(xb))} m²`),
      ]
      : [
        wl("Symmetrie nutzen", `Die Flächen sind symmetrisch zum höchsten Punkt. Der Scheitel liegt bei x = ${fd(q)} m.`, `Länge = ${L} m − 2 · ${fd(q)} m = ${fd(length(q))} m`),
        wl("Fläche", "Breite mal Länge.", `${fd(q)} m · ${fd(length(q))} m = ${fd(area(q))} m²`),
      ],
  ));
  steps[1].hintRetry = level === 3
    ? `Die Länge ${M} m ist erlaubt. Zu welcher Breite gehört sie, wenn die Länge ${L} − 2x beträgt?`
    : level === 1
      ? "Wie ändert sich die Fläche von Zeile zu Zeile? Wo kippt der Anstieg in ein Absinken?"
      : "Wie ändert sich die Fläche von Zeile zu Zeile? Wo wechselt sie von Steigen zu Sinken?";

  // Abschluss
  if (level === 1) {
    const L2 = L + pick(rng, [20, 40, 60]);
    steps.push(stepW(
      `Der Hirte bekommt ${fd(L2)} m Zaun, die Mauer bleibt. Wie lang ist an der Mauer die beste Weide jetzt? Rechne ohne neue Tabelle.`,
      [text("Die Länge der besten Weide ist ", num(L2 / 2, { width: 3, unit: "m", mistakes: [{ value: L2 / 3, message: "Das wäre die Seite eines Quadrats. Die beste Weide ist kein Quadrat: Die Länge ist größer als die Breite." }, { value: L2 / 4, message: "Das ist die beste Breite. Gesucht ist die Länge an der Mauer." }] }), ".")],
      `Was hast du bei ${fd(L)} m Zaun über die Länge und die Breite der besten Weide gesehen? Gilt das Muster auch für ${fd(L2)} m?`,
      `Die beste Breite ist ${fd(L2)} m : 4 = ${fd(L2 / 4)} m, die Länge ist doppelt so lang: ${fd(L2 / 2)} m.`,
      [wl("Muster übertragen", `Bei ${fd(L)} m Zaun war die beste Breite ein Viertel des Zauns und die Länge die Hälfte.`, `${fd(L2)} m : 2 = ${fd(L2 / 2)} m`)],
    ));
  } else if (level === 2) {
    const sqa = sq(L / 3);
    const whole = L % 3 === 0;
    steps.push(stepW(
      `Ein Quadrat mit Zaun an den drei Seiten hätte die Seite ${fd(rd(L / 3, 2))} m. Wie groß wäre seine Fläche?${whole ? "" : " Runde auf Zehntel."} Vergleiche mit deiner besten Fläche.`,
      [text(whole ? "Fläche des Quadrats = " : "Fläche des Quadrats ≈ ", num(sqa, whole ? { width: 5, unit: "m²" } : { round: 1, width: 5, unit: "m²" }))],
      `Die Seite ist ${L} m geteilt durch 3. Quadriere sie.`,
      `(${fd(L)} : 3)² ≈ ${fd(rd(sqa, 1))} m². Das ist weniger als ${fd(area(xb))} m².`,
      [wl("Seite des Quadrats", `Drei gleich lange Seiten teilen den Zaun.`, `${fd(L)} m : 3 ≈ ${fd(rd(L / 3, 2))} m`), wl("Fläche", "Seite mal Seite.", `${fd(rd(L / 3, 2))} m · ${fd(rd(L / 3, 2))} m ≈ ${fd(rd(sqa, 1))} m²`), wl("Vergleich", `Das Quadrat hat weniger Fläche als die beste Weide mit ${fd(area(xb))} m².`)],
    ));
  } else {
    const right = `Ohne Grenze läge der Höhepunkt bei ${fd(q)} m Breite, dort wäre die Länge ${fd(length(q))} m und damit zu lang.`;
    steps.push(stepW(
      "Ohne die Mauergrenze wäre die Weide bei einer anderen Breite am größten. Warum gilt das jetzt nicht mehr? Welche Begründung stimmt?",
      [choiceM(rng, right, [
        `Die Fläche wächst mit der Breite immer weiter, daher wählt man die größte Breite von ${fd(L / 2 - 1)} m und baut dort.`,
        `Der Zaun reicht nicht für die Breite ${fd(xb)} m, daher muss man eine breitere Weide wählen.`,
        `Bei ${fd(q)} m Breite wäre die Fläche am kleinsten.`,
      ], (option) => option.startsWith("Die Fläche wächst")
        ? `Prüfe mit deiner Tabelle: Die Fläche wird mit größerer Breite wieder kleiner.`
        : option.startsWith("Der Zaun reicht")
          ? `Prüfe: Für die Breite ${fd(xb)} m braucht man ${fd(2 * xb)} m Zaun für die kurzen Seiten und ${fd(M)} m für die Länge. Das sind ${fd(L)} m.`
          : `Prüfe: Bei ${fd(q)} m Breite wäre die Fläche ${fd(area(q))} m². Ist das kleiner als ${fd(area(xb))} m²?`, 4)],
      `Wo läge der höchste Punkt ohne die Mauergrenze? Wie lang wäre dort die Länge?`,
      right,
      [wl("Ohne Grenze", `Der höchste Punkt wäre bei x = ${fd(q)} m, dort wäre die Länge ${fd(length(q))} m.`, `${fd(q)} m · ${fd(length(q))} m = ${fd(area(q))} m²`),
        wl("Mit Grenze", `Die Mauer hat nur ${fd(M)} m. Deshalb darf x nicht kleiner als ${fd(xb)} m sein.`)],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-parabel-torbogen: Der Torbogen und der Lkw

function torbogen(level: Level, rng: Rng) {
  const combos: [number, number][] = [[0.5, 3], [0.5, 2.5], [0.25, 4], [1, 2], [0.2, 5], [0.25, 5], [0.2, 4]];
  const [a, wRaw] = pick(rng, combos);
  const w = level < 3 && wRaw === 5 ? 4 : wRaw;        // Lkw: keine Tore mit 5 m Höhe und mehr
  const h = a * w * w;
  const f = (x: number) => h - a * x * x;
  const term = `f(x) = −${fd(a)}x² + ${fd(h)}`;
  const bridge = level === 3;
  const intro = bridge
    ? `Ein Brückenbogen über einem Kanal hat die Form einer Parabel mit der Gleichung ${term}. Er ist am Wasser ${fd(2 * w)} m breit und in der Mitte ${fd(h)} m hoch. Alle Maße sind in Metern.`
    : `Ein Torbogen hat die Form einer Parabel mit der Gleichung ${term}. Er ist am Boden ${fd(2 * w)} m breit und in der Mitte ${fd(h)} m hoch. Alle Maße sind in Metern.`;
  const steps: Step[] = [];
  const bw = pick(rng, [1.8, 2, 2.2, 2.5].filter((v) => v < 2 * w - 0.9));
  const edge = f(bw / 2);
  const rr = (v: number) => fd(rd(cl(v), 2));

  if (level < 3) {
    const oldQuestion = `${intro} Ein Lkw ist ${fd(bw)} m breit und fährt mittig durch. Wo (bei welchem x) wird es für ihn am knappsten, und wie hoch ist der Bogen dort? Runde die Höhe auf Hundertstel.`;
    steps.push(stepW(
      `${intro} Ein Lkw ist ${fd(bw)} m breit und fährt mittig durch. An welcher Stelle x rechts von der Mitte (x > 0) wird es für ihn am knappsten, und wie hoch ist der Bogen dort? Runde die Höhe auf Hundertstel.`,
      [text("Am knappsten wird es bei x = ", num(bw / 2, { width: 4, decimal: true, mistakes: [{ value: bw, message: "Der Lkw steht mittig. Von der Mitte aus gesehen liegt die Kante nur halb so weit entfernt." }] }), "."), text("Der Bogen ist dort ", num(edge, { round: 2, roundSlack: 1, width: 5, unit: "m", mistakes: [{ value: h, message: "Das ist die Höhe in der Mitte. Der Engpass liegt weiter außen, an der Dachkante." }] }), " hoch.")],
      "Der Bogen ist in der Mitte am höchsten und fällt nach außen. Welcher Punkt des Lkw ragt am weitesten nach außen?",
      `x = ${fd(bw / 2)}, f(${fd(bw / 2)}) = ${rr(edge)} m.`,
      [wl("Engpass finden", `Die Dachkante ist von der Mitte aus gesehen halb so weit entfernt wie der Lkw breit ist. Links von der Mitte ist es genauso knapp.`, `${fd(bw)} m : 2 = ${fd(bw / 2)} m`), wl("Einsetzen", "Setze die Stelle in den Term ein.", `f(${fd(bw / 2)}) = −${fd(a)} · ${fd(sq(bw / 2))} + ${fd(h)}`, `f(${fd(bw / 2)}) = ${rr(edge)} m`)],
    ));
    steps[0].keyInstruction = oldQuestion;
    const sign = rng() < 0.5 ? -1 : 1;
    const delta = pick(rng, level === 1 ? [0.3, 0.5, 0.7] : [0.1, 0.2, 0.3]);
    // Lkw-Höhe zwischen 2 m und 4,2 m halten
    const raw = edge + sign * delta;
    const ht = rd(raw > 4.2 ? edge - delta : raw < 2 && edge + delta <= 4.2 ? edge + delta : raw, 2);
    steps.push(stepW(
      `Der Lkw ist ${fd(ht)} m hoch. Wie viel Platz bleibt zwischen Dach und Bogen? Ist das Ergebnis negativ, passt der Lkw nicht durch. Runde auf Hundertstel.`,
      [text("Der Platz beträgt ", num(edge - ht, { round: 2, roundSlack: 1, width: 5, signed: true, unit: "m", mistakes: [{ value: ht - edge, message: "Prüfe das Vorzeichen: Bleibt Platz, ist der Bogen höher als der Lkw." }] }), ".")],
      "Ziehe die Höhe des Lkw von der Höhe des Bogens an der Dachkante ab.",
      `${rr(edge)} m − ${fd(ht)} m = ${rr(edge - ht)} m.`,
      [wl("Abstand bilden", "Bogenhöhe an der Dachkante minus Höhe des Lkw.", `${rr(edge)} m − ${fd(ht)} m = ${rr(edge - ht)} m`), wl("Deutung", edge - ht >= 0 ? "Das Ergebnis ist positiv, der Lkw passt durch." : "Das Ergebnis ist negativ, der Lkw passt nicht durch.")],
    ));
    if (level === 2) {
      const okW = [1.8, 2, 2.2, 2.5, 3].filter((v) => v < 2 * w - 0.4 && v !== bw);
      const clean = okW.filter((v) => Math.abs(f(v / 2) * 100 - Math.round(f(v / 2) * 100)) < 1e-9);
      const bw2 = pick(rng, clean.length ? clean : okW);
      const lim = f(bw2 / 2);
      steps.push(stepW(
        `Ein anderer Lkw ist ${fd(bw2)} m breit. Wie hoch darf er höchstens sein, damit er noch durchpasst? Runde auf Hundertstel.`,
        [text("Höhe höchstens ", num(lim, { round: 2, width: 5, unit: "m", decimal: true }))],
        `Welche Stelle des Bogens ist für einen Lkw der Breite ${fd(bw2)} m der Engpass? Setze sie ein.`,
        `f(${fd(bw2 / 2)}) = ${rr(lim)} m.`,
        [wl("Engpass", `Die Dachkante liegt bei x = ${fd(bw2 / 2)}.`, `f(${fd(bw2 / 2)}) = −${fd(a)} · ${fd(sq(bw2 / 2))} + ${fd(h)} = ${rr(lim)} m`)],
      ));
    }
  } else {
    const ht = rd(h * pick(rng, [0.5, 0.6, 0.7]), 1);
    const x = Math.sqrt((h - ht) / a);
    steps.push(stepW(
      `${intro} Ein Schiff ragt ${fd(ht)} m über das Wasser. An welcher Stelle x > 0 ist der Bogen genau ${fd(ht)} m hoch? Runde auf Hundertstel.`,
      [text("x ≈ ", num(x, { round: 2, width: 5, unit: "m", mistakes: [{ value: (h - ht) / a, message: "Aus x² = ... musst du noch die Wurzel ziehen." }] }))],
      `Löse ${fd(ht)} = −${fd(a)}x² + ${fd(h)} nach x² auf und ziehe dann die Wurzel.`,
      `x = √((${fd(h)} − ${fd(ht)}) : ${fd(a)}) ≈ ${rr(x)} m`,
      [
        wl("Gleichung aufstellen", `Gesucht ist x mit f(x) = ${fd(ht)}.`, `−${fd(a)}x² + ${fd(h)} = ${fd(ht)}`),
        wl("Nach x² auflösen", "Subtrahiere das Absolutglied und teile durch den Faktor vor x².", `x² = (${fd(h)} − ${fd(ht)}) : ${fd(a)} = ${fd(cl((h - ht) / a))}`),
        wl("Wurzel ziehen", "Weil x > 0 gesucht ist, bleibt nur die positive Wurzel.", `x = √${fd(cl((h - ht) / a))} ≈ ${rr(x)} m`),
      ],
    ));
    steps[0].hintRetry = `Rechne ${fd(h)} − ${fd(ht)} und teile durch ${fd(a)}. Aus welcher Zahl ziehst du die Wurzel?`;
    steps.push(stepW(
      "Wie breit darf das Schiff höchstens sein? Runde auf Hundertstel.",
      [text("Breite höchstens ", num(2 * x, { round: 2, roundSlack: 1, width: 5, unit: "m", mistakes: [{ value: rd(x, 2), message: "Das Schiff fährt in der Mitte. Von der Mitte aus gehst du nach rechts und links." }] }))],
      "Die Stelle x liegt rechts von der Mitte. Wo liegt der Rand links?",
      `Breite = 2 · ${fd(rd(x, 4))} m ≈ ${rr(2 * x)} m.`,
      [wl("Symmetrie", `Der Bogen ist symmetrisch zur y-Achse. Links liegt die Stelle −${fd(rd(x, 4))}, rechts ${fd(rd(x, 4))}.`, `Breite = 2 · ${fd(rd(x, 4))} m ≈ ${rr(2 * x)} m`)],
    ));
    const bwTruck = rd(2 * x + pick(rng, [-0.4, -0.3, 0.3, 0.4]), 1);
    steps.push(stepW(
      `Ein Schiff ragt ${fd(ht)} m über das Wasser und ist ${fd(bwTruck)} m breit. Wie viel Spielraum bleibt in der Breite? Ist das Ergebnis negativ, passt es nicht durch. Runde auf Hundertstel.`,
      [text("Der Spielraum beträgt ", num(2 * x - bwTruck, { round: 2, roundSlack: 1, width: 5, signed: true, unit: "m" }), ".")],
      "Ziehe die Breite des Schiffs von der größtmöglichen Breite bei dieser Höhe ab.",
      `${rr(2 * x)} m − ${fd(bwTruck)} m = ${rr(2 * x - bwTruck)} m.`,
      [wl("Spielraum", `Bei dieser Höhe ist der Bogen ${rr(2 * x)} m breit.`, `${rr(2 * x)} m − ${fd(bwTruck)} m = ${rr(2 * x - bwTruck)} m`)],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-parabel-schnitt: Gerade trifft Parabel

function schnitt(level: Level, rng: Rng) {
  const m = level === 1 ? pick(rng, [2, 4, -2, -4]) : level === 2 ? pick(rng, [6, 8, 10, -6, -8, -10]) : pick(rng, [1, 3, 5, 7, -1, -3, -5, -7]);
  const ct = -sq(m) / 4;                        // Berührung
  const fmtM = (v: number) => (v === 1 ? "" : v === -1 ? "−" : fd(v));
  const lin = (c: number) => `y = ${fmtM(m)}x ${c < 0 ? "−" : "+"} ${fd(Math.abs(c))}`;
  const lineTerm = (c: number) => (c === 0 ? `y = ${fmtM(m)}x` : lin(c));
  /** x² + px + q = 0 aus x² = m·x + c */
  const quad = (c: number) => {
    const p = -m, q = -c;
    const pt = p === 0 ? "" : ` ${p > 0 ? "+" : "−"} ${Math.abs(p) === 1 ? "" : fd(Math.abs(p))}x`;
    const qt = q === 0 ? "" : ` ${q > 0 ? "+" : "−"} ${fd(Math.abs(q))}`;
    return `x²${pt}${qt} = 0`;
  };
  const count = (c: number) => (sq(m) + 4 * c > 1e-9 ? 2 : Math.abs(sq(m) + 4 * c) < 1e-9 ? 1 : 0);
  // vier Werte für c aus fünf Möglichkeiten (zwei darunter, genau, zwei darüber), in aufsteigender Reihenfolge
  const gap2 = level === 1 ? pick(rng, [1, 2, 3]) : pick(rng, [1, 2]);
  // die Berührzeile fehlt, das Kind bestimmt das berührende c in Schritt 2 selbst
  let cs = shuffle(rng, [-3, -2, -1, 1, 2, 3].map((o) => cl(ct + o * gap2))).slice(0, 4);
  if (!cs.some((v) => v < ct) || !cs.some((v) => v > ct)) cs = [ct - 2 * gap2, ct - gap2, ct + gap2, ct + 2 * gap2].map((v) => cl(v));
  // früher stand c = ct manchmal in der Tabelle und verriet Schritt 2; die Zufallszahl bleibt, damit andere Aufgaben gleich bleiben
  if (rng() < 1 / 3) rng();
  const cOrder = shuffle(rng, cs);
  const opts = ["0", "1", "2"];
  const rows: (string | Inline | Inline[])[][] = cOrder.map((c) => {
    const o = shuffle(rng, opts);
    const ans = o.indexOf(String(count(c)));
    const msgs = [
      `Keine Lösung hieße: Die Zahl unter der Wurzel der p-q-Formel für ${quad(c)} ist negativ. Ist sie das?`,
      `Eine Lösung hieße: Die Zahl unter der Wurzel der p-q-Formel für ${quad(c)} ist 0. Ist sie das?`,
      `Zwei Lösungen hieße: Die Zahl unter der Wurzel der p-q-Formel für ${quad(c)} ist positiv. Ist sie das?`,
    ];
    return [fd(c), lineTerm(c), sel(o, ans, Object.fromEntries(o.map((v, i) => [i, msgs[Number(v)]]).filter((_, i) => i !== ans)))];
  });
  const steps: Step[] = [];
  steps.push(stepW(
    `Die Gerade y = ${fmtM(m)}x + c wird nach oben oder unten verschoben. Wie viele Schnittpunkte hat sie mit der Parabel y = x²? Fülle die Tabelle aus.`,
    [table(["c", "Gerade", "Zahl der Schnittpunkte"], rows)],
    "Setze beide Terme gleich: x² = " + `${fmtM(m)}x + c. Forme die Gleichung so um, dass rechts 0 steht, und prüfe, wie viele Lösungen sie hat.`,
    cOrder.map((c) => `c = ${fd(c)}: ${count(c)} Schnittpunkt${count(c) === 1 ? "" : "e"}`).join("; "),
    cOrder.map((c) => wl(`c = ${fd(c)}`, "Gleichsetzen ergibt eine quadratische Gleichung. Ihre Lösungen sind die x-Werte der Schnittpunkte.", quad(c), `(p : 2)² − q = (${fd(-m / 2)})² − (${fd(-c)}) = ${fd(sq(m) / 4 + c)}`)),
  ));
  steps[0].hintRetry = `Für c = ${fd(cOrder[0])} lautet die Gleichung ${quad(cOrder[0])}. Was verrät die Zahl unter der Wurzel in der p-q-Formel über die Lösungen?`;

  steps.push(stepW(
    `Bei welchem c berührt die Gerade y = ${fmtM(m)}x + c die Parabel genau in einem Punkt?`,
    [text("c = ", num(ct, { width: 5, signed: true, decimal: !Number.isInteger(ct), mistakes: [{ value: -ct, message: "Prüfe das Vorzeichen: Berührt die Gerade die Parabel von oben oder von unten?" }, { value: -sq(m) / 2, message: "Prüfe die Zahl unter der Wurzel noch einmal. Sie soll genau 0 sein." }] }))],
    "Die Gleichung hat genau eine Lösung (doppelte Lösung), wenn die Zahl unter der Wurzel in der p-q-Formel 0 ist.",
    `Der Term unter der Wurzel ist (${fd(-m / 2)})² + c. Er ist 0 für c = ${fd(ct)}.`,
    [
      wl("Gleichung aufstellen", "Gleichsetzen und alles auf eine Seite bringen.", `x² ${m > 0 ? "−" : "+"} ${Math.abs(m) === 1 ? "" : fd(Math.abs(m))}x − c = 0`),
      wl("Doppelte Lösung", "Genau ein Schnittpunkt heißt genau eine Lösung. Das passiert, wenn die Zahl unter der Wurzel 0 ist.", `(${fd(-m / 2)})² + c = 0`, `c = ${fd(ct)}`),
    ],
  ));
  steps[1].hintRetry = `Die Zahl unter der Wurzel ist (p : 2)² − q mit p = ${fd(-m)} und q = −c. Wann ist sie 0?`;

  if (level >= 2) {
    steps.push(stepW(
      `An welcher Stelle x berührt die Gerade bei diesem c die Parabel?`,
      [text("x = ", num(m / 2, { width: 4, signed: true, decimal: !Number.isInteger(m / 2), mistakes: [{ value: -m / 2, message: "Setze deinen Wert in die Gleichung ein. Bei der doppelten Lösung gilt x = −p : 2." }, { value: ct, message: "Das ist der Wert von c. Gefragt ist die Stelle, an der sich beide Graphen berühren." }] }))],
      "Bei einer doppelten Lösung gilt in der p-q-Formel x = −p : 2.",
      `x = ${fd(m / 2)}.`,
      [wl("Doppelte Lösung", `Die Gleichung ${quad(ct)} hat die Lösung x = −p : 2 mit p = ${fd(-m)}.`, `x = ${fd(m)} : 2 = ${fd(m / 2)}`)],
    ));
  }

  const right = `c < ${fd(ct)}`;
  const sample1 = cl(ct - 1);
  const wrongs = sample(rng, [`c > ${fd(ct)}`, `c < 0`, `c = ${fd(ct)}`, `c ≤ ${fd(ct)}`], 3);
  steps.push(stepW(
    "Für welche Werte von c hat die Gerade keinen Schnittpunkt mit der Parabel?",
    [choiceM(rng, right, wrongs, (option) => option.startsWith("c >")
      ? `Prüfe zum Beispiel c = ${fd(cl(ct + 1))}: Wie groß ist die Zahl unter der Wurzel? Ist sie negativ?`
      : option === `c < 0`
        ? `Prüfe c = ${fd(cl(ct / 2))}: Das ist kleiner als 0, aber die Gerade hat trotzdem Schnittpunkte. Für welche c ist die Zahl unter der Wurzel negativ?`
        : `Bei c = ${fd(ct)} berührt die Gerade die Parabel genau einmal. Das ist ein Schnittpunkt, nicht keiner.`, 4)],
    `Setze zum Beispiel c = ${fd(sample1)} in die Gleichung ein. Wie viele Lösungen hat sie?`,
    right,
    [wl("Keine Lösung", "Keine Schnittpunkte heißt keine Lösung der Gleichung. Das passiert, wenn die Zahl unter der Wurzel negativ ist.", `${fd(sq(m))} + 4c < 0`, `c < ${fd(ct)}`)],
  ));
  return { steps };
}

// ===========================================================================
// knobel-parabel-nebenbed: Parabel durch zwei Punkte mit Nebenbedingung

function nebenbed(level: Level, rng: Rng) {
  const d = level === 1 ? pick(rng, [2, 3]) : pick(rng, [2, 3, 4]);
  const x1 = level === 1 ? 0 : pick(rng, [-3, -2, -1, 1, 2]);
  const x2 = x1 + 2 * d;
  const mid = x1 + d;
  const dd = sq(d);
  // Scheitelhöhe e = −a · d²; Stufe 3: Parabel nach unten geöffnet (a < 0), Scheitel über der x-Achse
  const down = level === 3;
  const lo = level === 1 ? pick(rng, [1, 2, 3, 4]) : pick(rng, [2, 3]);
  const hi = lo + (level === 1 ? pick(rng, [2, 3, 4]) : pick(rng, [3, 4]));
  const accept = down ? `0 - x*${dd} > ${lo} and 0 - x*${dd} < ${hi}` : `x*${dd} > ${lo} and x*${dd} < ${hi}`;
  const lowA = cl(lo / dd), highA = cl(hi / dd);
  // Beispielwerte: Vielfache von 0,05 im offenen Bereich, zwei mit Abstand
  const cand: number[] = [];
  for (let v = Math.ceil(lowA / 0.05 + 1e-9) * 0.05; v < highA - 1e-9; v += 0.05) if (v > lowA + 1e-9) cand.push(cl(v, 2));
  const ex = [cand[Math.floor(cand.length / 3)], cand[Math.floor((2 * cand.length) / 3)]].map((v) => (down ? -v : v));
  if (ex[0] === ex[1]) ex[1] = down ? -cand[cand.length - 1] : cand[cand.length - 1];
  const fac = (r: number) => (r === 0 ? "x" : `(x ${r > 0 ? "−" : "+"} ${Math.abs(r)})`);
  const term = `f(x) = a · ${fac(x1)} · ${fac(x2)}`;
  const mn = (v: number) => (v < 0 ? "−" : "") + Math.abs(v);
  const range = down ? `zwischen y = ${lo} und y = ${hi}` : `zwischen y = −${hi} und y = −${lo}`;
  const field = (v: number) => num(v, { width: 5, decimal: true, signed: true, accept, distinct: "a", acceptMessage: `Mit diesem a liegt der Scheitel nicht ${range}. Berechne seine Höhe: Der Scheitel liegt bei x = ${fd(mid)}.` });
  const steps: Step[] = [];
  steps.push(stepW(
    `Eine Parabel soll durch die Punkte (${mn(x1)} | 0) und (${mn(x2)} | 0) gehen. Alle diese Parabeln haben die Form ${term}. Wähle zwei verschiedene Werte für a, bei denen der Scheitel ${range} liegt.`,
    [text(...ex.flatMap((v, i) => [i ? "   a = " : "a = ", field(v)]))],
    `Der Scheitel liegt in der Mitte zwischen den Nullstellen, bei x = ${fd(mid)}. Setze das in den Term ein: Wie hängt die Scheitelhöhe von a ab?`,
    `Zum Beispiel a = ${fd(ex[0])}: Der Scheitel liegt bei (${fd(mid)} | ${fd(cl(-ex[0] * dd * -1 * -1))}).`,
    [
      wl("Scheitel finden", `Eine Parabel ist symmetrisch. Der Scheitel liegt in der Mitte der Nullstellen ${mn(x1)} und ${mn(x2)}.`, `x = (${x1 < 0 ? `(${mn(x1)})` : x1} + ${x2}) : 2 = ${fd(mid)}`),
      wl("Scheitelhöhe", "Setze x in den Term ein.", `f(${fd(mid)}) = a · ${fd(mid - x1)} · (${fd(mid - x2)}) = ${fd(-dd)} · a`),
      wl("Bereich", `Die Scheitelhöhe ${fd(-dd)} · a soll ${range} liegen. Das gilt für a ${down ? `zwischen ${fd(-highA)} und ${fd(-lowA)}` : `zwischen ${fd(lowA)} und ${fd(highA)}`}.`),
    ],
  ));
  steps[0].keyInstruction = steps[0].instruction.replace("Alle diese Parabeln haben die Form ", "Es gibt unendlich viele solche Parabeln: ");
  steps[0].hintRetry = `Die Scheitelhöhe ist f(${fd(mid)}) = ${fd(-dd)} · a. Welche Zahlen für a ergeben einen Wert ${range}?`;

  const nice: number[] = [];
  for (let v = 0.25; v < 12; v += 0.25) if (v > lowA + 1e-9 && v < highA - 1e-9) nice.push(v);
  const mag = nice.length ? pick(rng, nice) : cl((lowA + highA) / 2);
  const e = down ? mag * dd : -mag * dd;
  const aExact = -e / dd;
  steps.push(stepW(
    `Jetzt genau: Der Scheitel soll bei (${fd(mid)} | ${fd(e)}) liegen. Welches a gehört dazu?`,
    [text("a = ", num(aExact, { width: 6, signed: true, decimal: true, mistakes: [{ value: -aExact, message: `Prüfe das Vorzeichen: Der Scheitel liegt ${e < 0 ? "unter" : "über"} der x-Achse. Wie muss die Parabel dann geöffnet sein?` }, { value: cl(e / (down ? 1 : 1) * 1), message: "Das ist die Höhe des Scheitels. Setze x = Mitte in den Term ein und löse nach a auf." }] }))],
    `Wie hängt die Scheitelhöhe von a ab? Setze die Mitte der Nullstellen in den Term ein und vergleiche mit der gegebenen Höhe.`,
    `a = ${fd(e)} : ${fd(-dd)} = ${fd(aExact)}.`,
    [wl("Gleichung aufstellen", "Die Scheitelhöhe ist bekannt.", `${fd(-dd)} · a = ${fd(e)}`), wl("Auflösen", "Teile durch den Faktor vor a.", `a = ${fd(e)} : ${fd(-dd)} = ${fd(aExact)}`)],
  ));

  const right = `Der Faktor a darf jede Zahl außer 0 sein, die Nullstellen ${mn(x1)} und ${mn(x2)} bleiben.`;
  steps.push(stepW(
    `Warum gibt es unendlich viele Parabeln durch die Punkte (${mn(x1)} | 0) und (${mn(x2)} | 0)? Welche Begründung stimmt?`,
    [choiceM(rng, right, [
      "Man kann die Parabel beliebig nach oben und unten verschieben, ohne die Nullstellen zu ändern.",
      "Der Scheitel liegt fest, nur die Verschiebung nach links und rechts ändert sich.",
      "Die Nullstellen ändern sich mit a, also gibt es viele.",
    ], (option) => option.startsWith("Man kann die Parabel")
      ? "Verschiebt man die Parabel nach oben, sind die Nullstellen nicht mehr bei x = " + mn(x1) + " und x = " + mn(x2) + ". Das ist nicht der Grund."
      : option.startsWith("Der Scheitel liegt fest")
        ? "Der Scheitel liegt immer in der Mitte der Nullstellen, seine Höhe hängt aber von a ab."
        : `Setze x = ${mn(x1)} und x = ${mn(x2)} in den Term ein: Was kommt für jedes a heraus?`, 4)],
    "Setze die beiden Nullstellen in den Term ein. Hängt das Ergebnis von a ab?",
    right,
    [wl("Nullstellen prüfen", `In ${term} wird ein Faktor 0, wenn x = ${mn(x1)} oder x = ${mn(x2)} ist. Das gilt für jedes a.`), wl("Folgerung", "Deshalb gibt es unendlich viele Parabeln durch beide Punkte. Der Faktor a bestimmt, wie steil und in welche Richtung sie geöffnet ist.")],
  ));
  return { steps };
}

export const knobelK9ParabelnBlocks: BlockDef[] = [
  blk("knobel-parabel-hirte", hirte),
  blk("knobel-parabel-torbogen", torbogen),
  blk("knobel-parabel-schnitt", schnitt),
  blk("knobel-parabel-nebenbed", nebenbed),
].map(withRows);
