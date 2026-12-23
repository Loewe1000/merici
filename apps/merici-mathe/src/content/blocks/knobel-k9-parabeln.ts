// Klasse 9 · Kapitel 3 · Streifzug „Knobeln und Spielen“ (fakultativ, Förderung): Knobelaufgaben zu quadratischen Funktionen.
// Siehe docs/plan-knobeln/KLASSE-9-10.md. Muster: erst vermuten (ohne Wertung), dann prüfen; Bilder tragen das Aha
// (Weide an der Mauer, Torbogen, Schüsse an die Parabel, Wasserstrahl durch Ringe).

import type { BlockDef, Content, Inline, Level, Pt, Rng, SliderGap, Step, WorkedLine } from "../types";
import { blk, cl, fd, num, pick, rd, sel, stepW, text } from "./util-k9-k1";
import { choiceM, sample } from "./util-f7-k7";
import { table } from "./util-f7-k3a";
import { skizze, vermute, withRows } from "./knobel-k9-util";

const wl = (title: string, body: string, ...calc: string[]): WorkedLine => ({ title, text: body, ...(calc.length ? { calc } : {}) });
const sq = (n: number) => n * n;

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
  const weideBild = (mauer: string): Content => skizze(14, 8, [
    { k: "rect", at: [1, 6], w: 12, h: 0.7, fill: "muted", hatch: "muted", color: "muted" },
    { k: "text", at: [7, 7.2], text: mauer },
    { k: "rect", at: [3, 1.5], w: 8, h: 4.5, fill: true },
    { k: "text", at: [2.1, 3.7], text: "x" },
    { k: "text", at: [11.9, 3.7], text: "x" },
    { k: "text", at: [7, 0.8], text: "Länge" },
  ], "Rechteckige Weide an einer Mauer, die zwei kurzen Seiten haben die Breite x");
  const fit = (x: number) => (level === 3 ? [sel(["ja", "nein"], length(x) <= M ? 0 : 1, { [length(x) <= M ? 1 : 0]: `Vergleiche die Länge mit den ${fd(M)} m der Mauer.` })] : []);
  const rows: (string | Inline | Inline[])[][] = xs.map((x) => [
    `${fd(x)} m`,
    num(length(x), { width: 3, unit: "m", mistakes: [{ value: L - x, message: "An der Mauer braucht man keinen Zaun. Die zwei kurzen Seiten brauchen zusammen 2 · x Zaun." }] }),
    num(area(x), { width: 4, unit: "m²", mistakes: [{ value: x * L, message: "Die Länge ist nicht der ganze Zaun. Zwei Stücke der Breite x gehen ab." }, { value: x * (L - x), message: "Zwei Seiten der Breite x brauchen Zaun, nicht nur eine." }] }),
    ...fit(x),
  ]);
  const intro = level === 3
    ? `Ein Hirte hat ${L} m Zaun. Er umzäunt eine rechteckige Weide, die an einer Mauer liegt. An der Mauer braucht er keinen Zaun. Die Mauer ist aber nur ${M} m lang, die Weide darf an der Mauer also nicht länger sein.`
    : `Ein Hirte hat ${L} m Zaun. Er umzäunt eine rechteckige Weide, die an einer Mauer liegt. An der Mauer braucht er keinen Zaun, der Zaun reicht also nur für drei Seiten.`;
  const step1 = stepW(
    `${intro} Die Breite der Weide (senkrecht zur Mauer) heißt x. Berechne für jede Breite die Länge an der Mauer und die Fläche.`,
    [...(level === 3 ? [weideBild(`Mauer, nur ${fd(M)} m`)] : []), table(["Breite x", "Länge an der Mauer", "Fläche", ...(level === 3 ? ["passt an die Mauer?"] : [])], rows)],
    `Zwei Seiten haben die Breite x, die dritte Seite ist die Länge. Wie viel Zaun bleibt für die Länge übrig?`,
    xs.map((x) => `Bei x = ${fd(x)} m ist die Länge ${fd(length(x))} m und die Fläche ${fd(area(x))} m²`).join("; "),
    xs.map((x) => wl(`x = ${fd(x)} m`, `Die zwei kurzen Seiten brauchen ${fd(2 * x)} m Zaun. Der Rest ist die Länge.`, `Länge = ${L} m − 2 · ${fd(x)} m = ${fd(length(x))} m`, `Fläche = ${fd(x)} m · ${fd(length(x))} m = ${fd(area(x))} m²`)),
  );
  step1.hintRetry = `Für x = ${fd(xs[0])} m brauchen die zwei kurzen Seiten zweimal x an Zaun. Wie lang ist dann die dritte Seite?`;
  if (level === 3) {
    step1.keyInstruction = step1.instruction;
    step1.instruction += " Rechne alle Zeilen aus und entscheide jedes Mal, ob die Weide an die Mauer passt.";
  }
  const steps: Step[] = [vermute(
    `Ein Hirte hat ${L} m Zaun und baut eine rechteckige Weide an eine lange Mauer. Welche Form gibt wohl die größte Weide?`,
    ["ein Quadrat", "doppelt so lang wie breit", "möglichst lang und schmal"], 1,
    [weideBild("Mauer")],
  ), step1];

  steps.push(stepW(
    level === 3 ? `Welche Breite ist jetzt die beste? Beachte, dass die Länge höchstens ${M} m sein darf. Wie groß ist dann die Fläche?` : "Welche Breite ergibt die größte Fläche? Wie groß ist diese Fläche? Probiere weitere Breiten aus und suche das Maximum.",
    [punkteBild(L, xs, area), text("Beste Breite x = ", num(xb, { width: 3, unit: "m" })), text("Größte Fläche = ", num(area(xb), { width: 4, unit: "m²" }))],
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
  steps[2].hintRetry = level === 3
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
    const right = `Der höchste Punkt gehört zu einer Länge, die nicht an die Mauer passt.`;
    const wr: [string, string][] = [
      [`Die beste Weide ist immer doppelt so lang wie breit, auch an kurzer Mauer.`, `Dann wäre die Länge ${fd(length(q))} m. Passt das an ${fd(M)} m Mauer?`],
      [`Bei kurzer Mauer ist das Quadrat am besten, weil es am meisten Fläche hat.`, `Deine beste Weide ist ${fd(xb)} m breit und ${fd(M)} m lang. Ist das ein Quadrat?`],
      [`Mit kurzer Mauer wandert der Scheitel der Parabel mit zur neuen Grenze.`, `Die Formel für die Fläche ändert sich nicht. Nur ein Teil der Breiten ist erlaubt.`],
    ];
    steps.push(stepW(
      "Ohne die Mauergrenze wäre die Weide bei einer anderen Breite am größten. Warum gilt das jetzt nicht mehr? Welche Begründung stimmt?",
      [choiceM(rng, right, wr.map(([o]) => o), (option) => wr.find(([o]) => o === option)?.[1] ?? "", 4)],
      `Wo läge der höchste Punkt ohne die Mauergrenze? Wie lang wäre dort die Länge?`,
      right,
      [wl("Ohne Grenze", `Der höchste Punkt wäre bei x = ${fd(q)} m, dort wäre die Länge ${fd(length(q))} m.`, `${fd(q)} m · ${fd(length(q))} m = ${fd(area(q))} m²`),
        wl("Mit Grenze", `Die Mauer hat nur ${fd(M)} m. Deshalb darf x nicht kleiner als ${fd(xb)} m sein.`)],
    ));
  }
  return { steps };
}


/** die Tabellenwerte als Punkte im x-A-Diagramm; die Achse ist auf den Zaun abgestimmt */
function punkteBild(L: number, xs: number[], area: (x: number) => number): Content {
  const xStep = L / 20;
  const top = sq(L) / 8;
  const yStep = top <= 200 ? 20 : top <= 500 ? 50 : top <= 1000 ? 100 : 200;
  return { t: "coord", xMax: L / 2, yMax: Math.ceil(top / yStep + 1) * yStep, xStep, yStep, xLabelEvery: xStep * 4, yLabelEvery: yStep * 2, xLabel: "Breite x in m", yLabel: "Fläche in m²", dots: xs.map((x) => [x, area(x)] as Pt), keyAs: [] };
}

// ===========================================================================
// knobel-parabel-torbogen: Der Torbogen und der Lkw

/** Bogen mit Lkw, maßstäblich (Meter); shift = Versatz aus der Mitte */
function torBild(a: number, h: number, w: number, bw: number, ht: number, shift = 0, leer = false): Content {
  return {
    t: "coord", xMin: -Math.ceil(w), xMax: Math.ceil(w), yMax: Math.ceil(h) + 1, xLabel: "m", yLabel: "m",
    polygons: leer ? [] : [{ points: [[shift - bw / 2, 0], [shift + bw / 2, 0], [shift + bw / 2, ht], [shift - bw / 2, ht]], color: "coral", fill: "coral" }],
    graphs: [{ fn: `${h} - ${a}*x^2` }],
    keyAs: [],
  };
}

function torbogen(level: Level, rng: Rng) {
  const gates: { a: number; w: number }[] = level === 2
    ? [{ a: 0.5, w: 3.5 }, { a: 0.25, w: 5 }, { a: 0.3, w: 4 }]
    : [{ a: 0.5, w: 3 }, { a: 0.8, w: 2.5 }, { a: 1, w: 2.5 }, { a: 0.5, w: 3.5 }, { a: 0.4, w: 3.5 }];
  const { a, w } = pick(rng, gates);
  const h = cl(a * w * w, 6);
  const f = (x: number) => h - a * x * x;
  const term = `f(x) = −${fd(a)}x² + ${fd(h)}`;
  const bridge = level === 3;
  const bw = pick(rng, [2, 2.2, 2.4, 2.5]);
  const edge = f(bw / 2);
  const rr = (v: number) => fd(rd(cl(v), 2));
  // Höhe des Lkw/Schiffs: zwischen 2 m und 4 m, mit Luft nach oben
  const margin = pick(rng, [0.3, 0.4, 0.5, 0.6]);
  const ht = Math.min(4, cl(Math.floor((edge - margin) * 10) / 10));
  const xH = Math.sqrt((h - ht) / a);
  const er = bridge ? "es" : "er";
  // Die Falle: niedriger als der Bogen in der Mitte und schmaler als unten, aber die oberen Ecken stoßen an
  const hoch = cl(Math.round((edge + 0.6 * (h - edge)) * 10) / 10);
  const gross = bridge ? "Ein Ausflugsschiff" : "Ein Sondertransport";
  const ort = bridge
    ? `Ein Brückenbogen über einem Kanal hat die Form ${term} (in Metern). In der Mitte ist er ${fd(h)} m hoch, am Wasser ${fd(2 * w)} m breit.`
    : `Ein Torbogen hat die Form ${term} (in Metern). In der Mitte ist er ${fd(h)} m hoch, unten ${fd(2 * w)} m breit.`;
  const bogen = torBild(a, h, w, bw, ht, 0, true);
  const bild = torBild(a, h, w, bw, ht);
  const steps: Step[] = [];
  steps.push(vermute(`${ort} ${gross} ist ${fd(bw)} m breit und ${bridge ? `ragt ${fd(hoch)} m über das Wasser` : `${fd(hoch)} m hoch`}. Passt ${er} durch, wenn ${er} genau in der Mitte fährt?`, [`Ja, ${er} ist niedriger und schmaler als der Bogen`, "Ja, aber nur ganz knapp", `Nein, ${er} stößt an`], 2, [bogen]));
  const room = edge - ht;
  steps.push(stepW(
    `Rechne nach. Wie hoch ist der Bogen genau über den oberen Ecken ${bridge ? "des Schiffs" : "des Transports"}, und um wie viel ist ${er} dort zu hoch? Runde auf Hundertstel.`,
    [bogen, text("Bogen über der Ecke ≈ ", num(edge, { round: 2, roundSlack: 1, width: 5, unit: "m", mistakes: [{ value: h, message: "Das ist die Höhe in der Mitte. Wie weit ist die obere Ecke von der Mitte entfernt?" }, { value: f(bw), message: `${bridge ? "Das Schiff" : "Der Transport"} steht mittig. Links und rechts der Mitte liegt je die halbe Breite.` }] })), text("zu hoch um ≈ ", num(hoch - edge, { round: 2, roundSlack: 2, width: 5, unit: "m" }))],
    "Welcher Punkt ragt am weitesten nach außen und oben? Setze seine x-Stelle in f ein.",
    `f(${fd(bw / 2)}) ≈ ${rr(edge)} m, also ist ${er} dort etwa ${rr(hoch - edge)} m zu hoch.`,
    [wl("Ecke", "Die Dachkante ist von der Mitte aus halb so weit entfernt wie die Breite.", `x = ${fd(bw)} m : 2 = ${fd(bw / 2)} m`), wl("Bogenhöhe dort", "Stelle in den Term einsetzen.", `f(${fd(bw / 2)}) ≈ ${rr(edge)} m`), wl("Zu hoch", "Höhe des Fahrzeugs minus Höhe des Bogens. Die Höhe in der Mitte nützt an den Ecken nichts.", `${fd(hoch)} m − ${rr(edge)} m ≈ ${rr(hoch - edge)} m`)],
  ));

  const offStep = (height: number, extra: string, x: number): Step => {
    const d = x - bw / 2;
    return stepW(
      `${extra}Wie weit darf ${er} höchstens aus der Mitte abweichen, ohne anzustoßen? Runde auf Hundertstel.`,
      [bild, text("Abweichung ≈ ", num(d, { round: 2, roundSlack: 1, width: 5, unit: "m", mistakes: [{ value: x, message: "Das ist die Stelle, an der die Ecke anstößt. Die Mitte des Fahrzeugs ist noch ein halbes Fahrzeug davon entfernt." }] }))],
      "Die äußere Ecke darf höchstens dorthin, wo der Bogen so hoch ist wie das Fahrzeug.",
      `Die Ecke darf bis x ≈ ${rr(x)} m, also darf die Mitte um ${rr(d)} m abweichen.`,
      [wl("Grenze für die Ecke", `Wo ist der Bogen ${fd(cl(height))} m hoch?`, `${fd(h)} − ${fd(a)}x² = ${fd(cl(height))}`, `x = √((${fd(h)} − ${fd(cl(height))}) : ${fd(a)}) ≈ ${rr(x)} m`), wl("Mitte", "Die Ecke ist ein halbes Fahrzeug von der Mitte entfernt.", `${rr(x)} m − ${fd(bw / 2)} m ≈ ${rr(d)} m`)],
    );
  };
  steps.push(offStep(ht, bridge ? `Ein flacheres Schiff ist auch ${fd(bw)} m breit, ragt aber nur ${fd(ht)} m über das Wasser. Es passt durch und fährt nicht genau in der Mitte. ` : `Ein normaler Lkw ist auch ${fd(bw)} m breit, aber nur ${fd(ht)} m hoch. Er passt durch. Sein Fahrer fährt nicht genau in der Mitte. `, xH));

  if (level === 2) {
    const lane = f(bw);
    steps.push(stepW(
      `Gegenverkehr: Der Lkw muss ganz auf der rechten Spur bleiben, seine linke Seite steht auf der Mittellinie. Wie hoch darf er dann höchstens sein? Runde auf Hundertstel.`,
      [torBild(a, h, w, bw, rd(lane / 2, 1), bw / 2), text("höchstens ≈ ", num(lane, { round: 2, roundSlack: 1, width: 5, unit: "m", decimal: true, mistakes: [{ value: edge, message: "Das gilt für die Fahrt in der Mitte. Wo ist jetzt die äußere Kante?" }] }))],
      "Welche x-Stelle hat die äußere Kante, wenn die linke auf der Mittellinie steht?",
      `f(${fd(bw)}) ≈ ${rr(lane)} m.`,
      [wl("Kante", "Die äußere Kante ist eine ganze Breite von der Mitte entfernt.", `x = ${fd(bw)} m`), wl("Höhe", "In den Term einsetzen.", `f(${fd(bw)}) ≈ ${rr(lane)} m`)],
    ));
  }
  if (level === 3) {
    const rise = cl(Math.floor(room * 5) / 10, 2) || 0.1;
    const x2 = Math.sqrt((h - ht - rise) / a);
    const s2 = offStep(ht + rise, `Hochwasser: Das Wasser steigt um ${fd(rise)} m. `, x2);
    steps.push(s2);
    // höher als die Luft über der Ecke: dieses Schiff passt nicht mehr, ein schmaleres schon
    const rise2 = cl(Math.ceil((room + 0.1) * 10) / 10, 1);
    const half = Math.sqrt((h - ht - rise2) / a);
    steps.push(stepW(
      `Jetzt steigt das Wasser sogar um ${fd(rise2)} m (vom normalen Stand aus). Wie breit darf ein Schiff, das ${fd(ht)} m über das Wasser ragt, dann höchstens sein? Runde auf Hundertstel.`,
      [bild, text("höchstens ≈ ", num(2 * half, { round: 2, roundSlack: 1, width: 5, unit: "m", mistakes: [{ value: half, message: "Das ist der Platz von der Mitte nach einer Seite. Das Schiff ist doppelt so breit." }, { value: 2 * xH, message: "So breit dürfte es beim normalen Wasserstand sein. Das Wasser ist aber gestiegen." }] }))],
      "Wie hoch liegt jetzt die obere Ecke über dem alten Wasserstand? Wo ist der Bogen genau so hoch?",
      `Höchstens ${rr(2 * half)} m.`,
      [wl("Neue Höhe", "Die obere Ecke liegt um den Anstieg höher.", `${fd(ht)} m + ${fd(rise2)} m = ${fd(cl(ht + rise2))} m`), wl("Ecke", "Wo ist der Bogen so hoch?", `${fd(h)} − ${fd(a)}x² = ${fd(cl(ht + rise2))}`, `x ≈ ${rr(half)}`), wl("Breite", "Links und rechts von der Mitte.", `2 · ${rr(half)} m ≈ ${rr(2 * half)} m`)],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-parabel-schnitt: Parabel-Billard (Schüsse aus einem Punkt, die die Parabel nur streifen)

function schnitt(level: Level, rng: Rng) {
  const specs: { a: number; c: number }[] = level === 1
    ? [{ a: 1, c: 1 }, { a: 1, c: 4 }, { a: 1, c: 9 }, { a: 1, c: 16 }]
    : level === 2
      ? [{ a: 1, c: 2.25 }, { a: 1, c: 6.25 }, { a: 1, c: 9 }, { a: 1, c: 12.25 }, { a: 1, c: 16 }]
      : [{ a: 0.5, c: 8 }, { a: 0.5, c: 2 }, { a: 0.25, c: 4 }, { a: 0.25, c: 9 }, { a: 2, c: 2 }, { a: 2, c: 8 }, { a: 0.5, c: 18 }, { a: 2, c: 4.5 }];
  const { a, c } = pick(rng, specs);
  const m = cl(2 * Math.sqrt(a * c));
  const xT = cl(m / (2 * a));
  const eq = a === 1 ? "y = x²" : `y = ${fd(a)}x²`;
  const lhs = a === 1 ? "x²" : `${fd(a)}x²`;
  const xMax = Math.ceil(xT + 3);
  const yMax = Math.ceil((c + Math.max(3, c / 2)) / 2) * 2;
  let yMin = -Math.ceil(c) - 1;
  if (yMax - yMin > 24 && (yMax - yMin) % 2) yMin -= 1;
  const mMax = Math.ceil(m + 4);
  const bild = (extra: { sliders?: SliderGap[] }): Content => ({
    t: "coord", xMin: -xMax, xMax, yMin, yMax,
    ...(yMax - yMin > 24 ? { yStep: 2 } : {}),
    graphs: [{ fn: `${a}*x^2`, label: "p" }],
    points: [{ at: [0, -c], label: "P", place: "se" }],
    ...(extra.sliders ? { sliders: extra.sliders } : {}),
  });
  const shot = (rising: boolean): SliderGap => ({
    gap: "slider", fn: rising ? `p*x - ${c}` : `p*x - ${c}`, min: rising ? 0 : -mMax, max: rising ? mMax : 0, step: 0.5,
    start: 0, answer: rising ? m : -m, tolerance: 0.2, label: rising ? "Schuss 1" : "Schuss 2",
    hintHigh: rising ? "Schuss 1 schneidet die Parabel zweimal. Flacher." : "Schuss 2 geht an der Parabel vorbei. Steiler.",
    hintLow: rising ? "Schuss 1 geht an der Parabel vorbei. Steiler." : "Schuss 2 schneidet die Parabel zweimal. Flacher.",
  });
  const steps: Step[] = [];
  const start = `Vom Punkt P(0 | ${fd(-c)}) schießt du geradlinig auf die Parabel ${eq}. Ein Schuss soll die Parabel nur streifen.`;
  steps.push(vermute(`${start} Wie viele solche Schüsse gibt es wohl?`, ["genau einen", "genau zwei", "unendlich viele"], 1, [bild({})]));
  steps.push(stepW(
    "Stelle beide Schüsse so ein, dass sie die Parabel nur streifen. Schuss 1 steigt nach rechts, Schuss 2 steigt nach links.",
    [bild({ sliders: [shot(true), shot(false)] })],
    "Ein streifender Schuss berührt die Parabel, ohne sie zu durchqueren.",
    `Schuss 1 hat die Steigung ${fd(m)}, Schuss 2 die Steigung ${fd(-m)}.`,
    [wl("Probieren", "Zu flach geht der Schuss an der Parabel vorbei, zu steil schneidet er sie zweimal."), wl("Zwei Schüsse", "Wegen der Spiegelung an der y-Achse gibt es immer zwei.", `Steigungen ${fd(m)} und ${fd(-m)}`)],
  ));
  steps.push(stepW(
    "Wo trifft Schuss 1 die Parabel? Rechne den Berührpunkt aus.",
    [bild({}), text("x = ", num(xT, { width: 4, decimal: true, signed: true, mistakes: [{ value: -xT, message: "Schuss 1 steigt nach rechts und berührt rechts von der y-Achse." }] })), text("y = ", num(c, { width: 5, decimal: true, signed: true, mistakes: [{ value: -c, message: "Die Parabel liegt nie unter der x-Achse." }] }))],
    "Setze die Parabel und die Gerade gleich. Beim Streifen gibt es nur eine einzige Lösung.",
    `Berührpunkt (${fd(xT)} | ${fd(c)}).`,
    [wl("Gleichsetzen", "Beide Terme sind am Treffpunkt gleich.", `${lhs} = ${fd(m)}x − ${fd(c)}`), wl("Umstellen", "Rechts soll 0 stehen.", `x² − ${fd(cl(m / a))}x + ${fd(cl(c / a))} = 0`), wl("Eine Lösung", "Die p-q-Formel liefert nur eine Lösung, die Wurzel ist 0.", `x = ${fd(xT)}`), wl("y-Wert", "In die Parabel einsetzen.", `y = ${a === 1 ? "" : `${fd(a)} · `}${fd(xT)}² = ${fd(c)}`)],
  ));
  steps[2].hintMore = ["Schreibe die Gleichung so um, dass rechts 0 steht.", "Bei genau einer Lösung liegt sie bei x = −p : 2 in der p-q-Formel."];
  if (level < 3) {
    const M = pick(rng, [10, 12, 14, 16, 18, 20, 22].filter((v) => v !== m));
    const tief = sq(M / 2);
    steps.push(stepW(
      `Jetzt rückwärts. Schuss 1 soll die Steigung ${M} haben. Wo auf der y-Achse muss P liegen?`,
      [text("P(0 | ", num(-tief, { width: 5, signed: true, mistakes: [{ value: tief, message: "P liegt unter der x-Achse." }, { value: -M, message: "Setze ein: Geht eine Gerade mit dieser Steigung von dort wirklich nur an einer Stelle an die Parabel?" }] }), ")")],
      "Wo berührt ein Schuss mit dieser Steigung die Parabel? Denke an die einzige Lösung deiner Gleichung.",
      `P(0 | ${fd(-tief)}).`,
      [wl("Gleichung", "Gesucht ist c, sodass es nur eine Lösung gibt.", `x² − ${M}x + c = 0`), wl("Eine Lösung", "Die Wurzel in der p-q-Formel ist 0.", `(${M} : 2)² − c = 0`), wl("Punkt", "c liegt unter der x-Achse.", `c = ${fd(tief)}`, `P(0 | ${fd(-tief)})`)],
    ));
  } else {
    const a2 = pick(rng, [0.25, 0.5, 1, 2].filter((v) => v !== a));
    const tief = cl(1 / (4 * a2));
    const eq2 = a2 === 1 ? "y = x²" : `y = ${fd(a2)}x²`;
    steps.push(stepW(
      `Rückwärts und knifflig. Neue Parabel ${eq2}: Wo muss P liegen, damit die beiden streifenden Schüsse senkrecht aufeinander stehen?`,
      [text("P(0 | ", num(-tief, { width: 5, decimal: true, signed: true, mistakes: [{ value: tief, message: "P liegt unter der x-Achse." }, ...(tief !== 1 ? [{ value: -1, message: "1 ist die passende Steigung. Gesucht ist die Höhe von P." }] : [])] }), ")")],
      "Die Schüsse sind spiegelbildlich. Welche Steigung muss jeder haben, damit zwischen ihnen 90° liegen?",
      `Die Steigungen sind 1 und −1, also P(0 | ${fd(-tief)}).`,
      [wl("Steigung", "Zwischen den Schüssen sind 90°, jeder bildet 45° mit der y-Achse.", "m = 1 und m = −1"), wl("Eine Lösung", "Schuss 1 gleichsetzen, es darf nur eine Lösung geben.", `${a2 === 1 ? "" : fd(a2)}x² − x + c = 0`), wl("Punkt", "Nach c auflösen.", `c = 1 : (4 · ${fd(a2)}) = ${fd(tief)}`, `P(0 | ${fd(-tief)})`)],
    ));
  }
  return { steps };
}

// ===========================================================================
// knobel-parabel-nebenbed: Wasserstrahl durch Ringe (Parameter a in y = a · x · (W − x))

function nebenbed(level: Level, rng: Rng) {
  const W = level === 1 ? 6 : 8;
  const k = (x: number) => x * (W - x);
  const [x1, x2] = pick(rng, (level === 1 ? [[1, 4], [2, 5], [1, 3], [3, 5]] : [[1, 5], [2, 6], [2, 7], [3, 7], [1, 6]]) as [number, number][]);
  const aMin = pick(rng, [0.2, 0.25, 0.3, 0.35, 0.4]);
  const aMax = cl(aMin + pick(rng, [0.1, 0.15]));
  // Ring 1 legt das kleinste, Ring 2 das größte a fest
  const lo1 = cl(aMin * k(x1)), hi1 = cl(Math.ceil((aMax * k(x1) + 0.6) * 2) / 2);
  const hi2 = cl(aMax * k(x2)), lo2 = cl(Math.floor((aMin * k(x2) - 0.6) * 2) / 2);
  const decke = level === 3 ? cl(Math.round(((aMin + aMax) / 2) * sq(W / 2) * 10) / 10) : 0;
  const top = level === 3 ? cl(decke / sq(W / 2), 4) : aMax;
  const yMax = Math.ceil(Math.max(hi1, hi2, level === 3 ? decke : 0, aMax * sq(W / 2)) + 1);
  const ring = (x: number, lo: number, hi: number, label: string) => ({ points: [[x, lo], [x, hi]] as Pt[], label, dots: true, color: "coral" as const });
  const rings = [ring(x1, lo1, hi1, "Ring 1"), ring(x2, lo2, hi2, "Ring 2")];
  const base = {
    t: "coord" as const, xMax: W + 1, yMax, ...(yMax > 20 ? { yStep: 2 } : {}),
    lines: rings,
    points: [{ at: [0, 0] as Pt, label: "Start", place: "ne" as const }, { at: [W, 0] as Pt, label: "Ziel", place: "ne" as const }],
  };
  const mitDecke = level === 3 ? { ...base, hlines: [{ y: decke, label: "Decke" }] } : base;
  // das Reglerraster geht durch die Mitte des erlaubten Bereichs
  const aMid = cl((aMin + top) / 2, 5);
  const sMin = cl(aMid - Math.floor((aMid - 0.05) * 100) / 100, 5);
  const slider: SliderGap = {
    gap: "slider", fn: `p*x*(${W}-x)`, min: sMin, max: 0.8, step: 0.01, start: sMin,
    answer: aMid, tolerance: cl((top - aMin) / 2 + 0.0001, 4), label: "a",
    hintLow: "Der Strahl ist zu flach. Er geht unter einem Ring durch.",
    hintHigh: level === 3 ? "Der Strahl ist zu hoch. Er trifft die Decke oder fliegt über einen Ring." : "Der Strahl ist zu hoch. Er fliegt über einen Ring.",
  };
  const ringText = (x: number, lo: number, hi: number, n: number) => `Ring ${n} hängt bei x = ${x} und reicht von ${fd(lo)} m bis ${fd(hi)} m Höhe.`;
  const intro = `Ein Wasserstrahl startet bei (0 | 0) und landet bei (${W} | 0). Er hat die Form y = a · x · (${W} − x), alles in Metern. ${ringText(x1, lo1, hi1, 1)} ${ringText(x2, lo2, hi2, 2)}${level === 3 ? ` Eine Decke hängt in ${fd(decke)} m Höhe.` : ""}`;
  const steps: Step[] = [];
  steps.push(vermute(`${intro} Wird man durch beide Ringe kommen, wenn man nur a verändert?`, ["Ja, mit genau einem Wert", "Ja, mit mehreren Werten", "Nein, das geht nicht"], 1, [{ ...mitDecke }]));
  steps.push(stepW(
    `Stelle a so ein, dass der Strahl durch beide Ringe geht${level === 3 ? " und die Decke nicht trifft" : ""}.`,
    [{ ...mitDecke, sliders: [slider] }],
    "Was passiert mit der höchsten Stelle, wenn du a veränderst? Schau auf beide Ringe.",
    "Ein passender Wert liegt zwischen dem kleinsten und dem größten erlaubten a.",
    [wl("Probieren", "Je größer a, desto höher der Strahl. Ein Ring begrenzt a nach unten, der andere nach oben.")],
  ));
  const boundWl = [
    wl("Ring 1", `Bei x = ${x1} ist die Höhe a · ${x1} · ${W - x1}.`, `${fd(lo1)} ≤ ${k(x1)} · a ≤ ${fd(hi1)}`),
    wl("Ring 2", `Bei x = ${x2} ist die Höhe a · ${x2} · ${W - x2}.`, `${fd(lo2)} ≤ ${k(x2)} · a ≤ ${fd(hi2)}`),
  ];
  steps.push(stepW(
    `${level === 3 ? "Lass die Decke zuerst weg. " : "Jetzt genau. "}Welches ist das kleinste und welches das größte a, das durch beide Ringe geht? Runde auf Hundertstel.`,
    [{ ...base }, text("kleinstes a ≈ ", num(aMin, { round: 2, width: 5, decimal: true, mistakes: [{ value: cl(lo2 / k(x2), 2), message: "Dieser Wert passt für Ring 2, aber nicht für Ring 1." }] })), text("größtes a ≈ ", num(aMax, { round: 2, width: 5, decimal: true, mistakes: [{ value: cl(hi1 / k(x1), 2), message: "Dieser Wert passt für Ring 1, aber nicht für Ring 2." }] }))],
    "Setze für jeden Ring seine x-Stelle ein. Welche a sind dann erlaubt? Beide Ringe müssen gelten.",
    `a liegt zwischen ${fd(aMin)} und ${fd(aMax)}.`,
    [...boundWl, wl("Beides zugleich", "Nimm das größere der unteren und das kleinere der oberen Grenzen.", `${fd(aMin)} ≤ a ≤ ${fd(aMax)}`)],
  ));
  steps[2].hintMore = ["Die Höhe an der Stelle x ist a mal eine feste Zahl. Welche Zahl ist das bei Ring 1?", "Jeder Ring liefert einen Bereich für a. Suche die Schnittmenge beider Bereiche."];
  if (level === 1) {
    const x3 = W / 2;
    steps.push(stepW(
      "Wie hoch ist der höchste erlaubte Strahl an seiner höchsten Stelle? Runde auf Hundertstel.",
      [text("Höhe ≈ ", num(aMax * sq(x3), { round: 2, width: 5, unit: "m", mistakes: [{ value: aMin * sq(x3), message: "Gesucht ist der höchste erlaubte Strahl, also das größte a." }] }))],
      "Wo liegt die höchste Stelle zwischen den Nullstellen?",
      `Höhe ≈ ${fd(rd(aMax * sq(x3), 2))} m.`,
      [wl("Höchste Stelle", `Sie liegt in der Mitte, bei x = ${x3}.`, `${fd(aMax)} · ${x3} · ${x3} ≈ ${fd(rd(aMax * sq(x3), 2))} m`)],
    ));
  } else if (level === 2) {
    const x3 = pick(rng, [4, 3, 5].filter((v) => v !== x1 && v !== x2));
    const h3 = cl(aMin * k(x3) + pick(rng, [0.4, 0.6, 0.8]) * (aMax - aMin) * k(x3), 2);
    const a3 = h3 / k(x3);
    steps.push(stepW(
      `Bei x = ${x3} hängt ein kleiner Glockenring in ${fd(h3)} m Höhe. Welches a trifft ihn genau? Runde auf Tausendstel.`,
      [text("a ≈ ", num(a3, { round: 3, roundSlack: 1, width: 6, decimal: true }))],
      "Setze die Stelle ein und löse die Gleichung nach a auf.",
      `a ≈ ${fd(rd(a3, 3))}, und das liegt zwischen den Grenzen.`,
      [wl("Gleichung", "Die Höhe an der Stelle muss stimmen.", `a · ${x3} · ${W - x3} = ${fd(h3)}`), wl("Auflösen", "Teilen.", `a = ${fd(h3)} : ${k(x3)} ≈ ${fd(rd(a3, 3))}`)],
    ));
  } else {
    steps.push(stepW(
      "Was ändert die Decke? Wie groß darf a jetzt höchstens sein? Runde auf Hundertstel.",
      [{ ...mitDecke }, text("größtes a ≈ ", num(top, { round: 2, width: 5, decimal: true, mistakes: [{ value: aMax, message: "Mit diesem a fliegt der Strahl gegen die Decke. Wo ist er am höchsten?" }] }))],
      "Wo ist der Strahl am höchsten? Diese Höhe darf die Decke nicht überschreiten.",
      `Größtes a ≈ ${fd(rd(top, 2))}.`,
      [wl("Höchste Stelle", `Sie liegt in der Mitte, bei x = ${W / 2}.`, `a · ${W / 2} · ${W / 2} ≤ ${fd(decke)}`), wl("Auflösen", "Teilen.", `a ≤ ${fd(decke)} : ${sq(W / 2)} ≈ ${fd(rd(top, 2))}`)],
    ));
  }
  return { steps };
}

export const knobelK9ParabelnBlocks: BlockDef[] = [
  blk("knobel-parabel-hirte", hirte),
  blk("knobel-parabel-torbogen", torbogen),
  blk("knobel-parabel-schnitt", schnitt),
  blk("knobel-parabel-nebenbed", nebenbed),
].map(withRows);
