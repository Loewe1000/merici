// Klasse 10 · Kapitel 4 Kreisberechnungen (4.1 Umfang, 4.2 Flächeninhalt, 4.3 Kreisausschnitt/-bogen, Streifzug Wege zu π)
// Siehe docs/AUFGABEN-LEITFADEN.md und docs/KATALOG-KLASSE-10.md. Helfer in util-k10-k4.ts (Rundungsfelder, Kreis-,
// Ausschnitt- und Ringfiguren). Taschenrechner: eigenes Gerät der Kinder, Rundungsvorgabe am Feld (streng).
// Kreisausschnitt/Kreisring als Figur: aus vorhandenen Elementen zusammengesetzt (siehe util-k10-k4.ts).
import { m, chainTex } from "@schule/luecken/src/content/math";
import type { BlockDef, Content, FigureItem, Inline, Level, MathContent, NumberGap, Pt, Rng, SelectGap, SketchContent, SketchItem, Step, WorkedLine } from "../types";
import { keyless, keyLike } from "@schule/luecken/src/content/helpers";
import { createRng } from "../rng";
import { circleScene, ferrisWheel, rectangle, wheel } from "@schule/luecken/src/content/sketchkit";
import { choiceWith, st, W, type Draft } from "./util-k8-k2";
import { sortNode } from "./util-k4";
import { figChecked } from "./util-k10-k5";
import { figureLint } from "@schule/luecken/src/ui/content/figureLayoutLegacy";
import {
  arcPts, circleFig, clean, labelDir, decIn, egap, type Fig, fitFig, fmt, fx, KIDS, onCircle, pick, piText, placesFor, randInt, rgap, ringItems, roundTo, roundWord,
  sectorItems, shuffle, startDeg, txt, u, ux,
} from "./util-k10-k4";

const PI = Math.PI;
const def = (id: string, generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels: [1, 2, 3], generate });
const sel = (options: string[], answer: number, mistakes: { option: number; message: string }[] = []): SelectGap =>
  mistakes.length ? { gap: "select", options, answer, mistakes } : { gap: "select", options, answer };
const YESNO = ["Die Rechnung stimmt.", "Die Rechnung stimmt nicht."];
/** wie st, zusätzlich mit zweitem Tipp (hintRetry, nach dem ersten Fehlversuch) */
const st2 = (instruction: string, content: Content[], hint: string, hintRetry: string, explanation: string, worked?: WorkedLine[]): Step =>
  ({ ...st(instruction, content, hint, explanation, worked), hintRetry });
const texU = (unit: string) => { const sq = /(\^2|²)$/.test(unit); return `\\,\\text{${unit.replace(/(\^2|²)$/, "")}}${sq ? "^2" : ""}`; };
/** Quadrat einer Größe mit Einheit: „(4,5 cm)²“ */
const usq = (v: number, unit: string) => `(${u(v, unit)})²`;
/** Zahl in TeX (deutsch) */
const tn = (v: number) => fmt(v).replace(",", "{,}").replace(/ /g, "\\,");

/** Längeneinheiten in cm */
const LEN: Record<string, number> = { mm: 0.1, cm: 1, dm: 10, m: 100, km: 100000 };
const conv = (v: number, from: string, to: string) => clean((v * LEN[from]) / LEN[to]);

/** Radius-/Durchmesser-Werte */
const niceR = (rng: Rng, lo: number, hi: number, halves = true) => (halves && rng() < 0.35 ? randInt(rng, lo, hi - 1) + 0.5 : randInt(rng, lo, hi));

// ===========================================================================
// 4.1 Umfang eines Kreises

// kreisumfang-pi-naeherung ---------------------------------------------------

/** regelmäßiges n-Eck im Kreis (Ecken auf dem Kreis) bzw. um den Kreis (Seiten berühren den Kreis) */
function ngon(c: Pt, R: number, n: number, rot: number, outer = false): Pt[] {
  const rr = outer ? R / Math.cos(PI / n) : R;
  const off = outer ? 180 / n : 0;
  return Array.from({ length: n }, (_, i) => onCircle(c, rr, rot + off + (360 * i) / n));
}

function piNaeherung(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const unit = pick(rng, ["cm", "dm", "m"]);
    const r = niceR(rng, 2, 12);
    const rot = pick(rng, [0, 15, 30, 90]);
    const c: Pt = [0, 0];
    const R = 3.4;
    const hex = ngon(c, R, 6, rot);
    const fig = fitFig([
      { k: "circle", center: c, r: R },
      { k: "polygon", points: hex, fill: true },
      { k: "segment", from: c, to: hex[0], label: "r" },
      { k: "segment", from: c, to: hex[1], dashed: true, color: "muted" },
      { k: "point", at: c, label: "M" },
    ]);
    const ru = u(r, unit);
    const U = 2 * PI * r;
    return {
      intro: [txt(`Ein regelmäßiges Sechseck liegt in einem Kreis mit dem Radius r = ${ru}. Seine Ecken liegen auf dem Kreis.`), fig],
      steps: [
        st("Gib die Seitenlänge s des Sechsecks an.", [txt("s = ", egap(r, { unit, mistakes: [{ value: 2 * r, message: "Das ist der Durchmesser. Die Sechseckseite ist so lang wie eine Strecke vom Mittelpunkt zu einer Ecke." }, { value: r / 2, message: "Zu kurz: Die Dreiecke im Sechseck sind gleichseitig." }] }))],
          `Verbinde zwei benachbarte Ecken mit M. Welche Seiten des Dreiecks führen von M zu den Ecken, und wie lang sind sie?`,
          `Das Sechseck besteht aus 6 gleichseitigen Dreiecken, also s = r = ${ru}.`,
          [W("Zerlegen", "Das Sechseck zerfällt in 6 gleich große Dreiecke mit der Spitze in M; jeder Winkel an M ist 360° : 6 = 60°."), W("Gleichseitig", `Zwei Seiten sind Radien, der Winkel dazwischen ist 60° – also ist das Dreieck gleichseitig: s = r = ${ru}.`)]),
        st2("Berechne den Umfang u₆ des Sechsecks und vergleiche ihn mit dem Durchmesser d.", [
          txt("u₆ = ", egap(6 * r, { unit, mistakes: [{ value: 3 * r, message: "Das Sechseck hat 6 Seiten, jede so lang wie r." }, { value: 12 * r, message: "Jede Seite ist r lang, nicht d." }] })),
          txt("u₆ : d = ", egap(3, { mistakes: [{ value: 6, message: "Teile durch den Durchmesser d = 2r, nicht durch r." }] })),
        ], `Wie lang ist der Durchmesser bei r = ${ru}?`, `Sechs Seiten der Länge ${ru} ergeben zusammen u₆, der Durchmesser ist 2 · ${ru} = ${u(2 * r, unit)}. Wie oft passt er in u₆?`, `u₆ = 6 · ${ru} = ${u(6 * r, unit)}; d = ${u(2 * r, unit)}; u₆ : d = 3.`,
        [W("Umfang Sechseck", "Sechs gleich lange Seiten.", [`u₆ = 6 · ${ru} = ${u(6 * r, unit)}`]), W("Vergleich", "Durch den Durchmesser teilen.", [`${u(6 * r, unit)} : ${u(2 * r, unit)} = 3`])]),
        st2(`Berechne den Kreisumfang u = 2 · π · r. Runde ${roundWord(2)}.`, [
          txt("u ≈ ", rgap(U, 2, { unit, mistakes: [{ value: PI * r, message: "Das ist π · r – der Umfang ist 2 · π · r." }, { value: PI * r * r, message: "Das ist $\\pi \\cdot r^2$, die Flächenformel." }], pi314: 2 * 3.14 * r })),
        ], `Liegt der Kreisumfang bei r = ${ru} über oder unter dem Sechseckumfang?`, `Der Durchmesser ist 2 · ${ru} = ${u(2 * r, unit)}. Was ergibt dieser Wert mal π?`, `u = 2 · π · ${ru} ≈ ${ux(U, 2, unit)} – etwas mehr als u₆ = ${u(6 * r, unit)}, denn u : d = π ≈ 3,14 > 3.`,
        [W("Formel", "Umfang aus dem Radius.", [`u = 2 · π · r = 2 · π · ${ru}`]), W("Runden", "Mit der π-Taste rechnen, am Ende runden.", [`u ≈ ${ux(U, 2, unit)}`]), W("Vergleich", "Der Kreisbogen ist länger als jede Sechseckseite, deshalb ist u : d etwas größer als 3.")]),
      ],
    };
  }
  // Tabellen: Einheitskreis bzw. Kreis mit Radius r
  const R = pick(rng, [1, 1, 2, 3, 4, 5, 10, 2.5, 0.5]);
  const unit = R === 0.5 ? "m" : R === 1 ? pick(rng, ["dm", "m", "cm"]) : "cm";
  const d = 2 * R;
  const sets = level === 2
    ? [[6, 12, 24, 48], [8, 16, 32, 64], [5, 10, 20, 40], [4, 8, 16, 32], [10, 20, 40, 80], [12, 24, 48, 96], [9, 18, 36, 72], [7, 14, 28, 56]]
    : [[6, 12, 24], [12, 24, 48], [8, 16, 32], [24, 48, 96], [10, 20, 40], [48, 96, 192], [6, 24, 96], [16, 32, 64]];
  const ns = pick(rng, sets);
  const inner = (n: number) => 2 * n * R * Math.sin(PI / n);
  const outerU = (n: number) => 2 * n * R * Math.tan(PI / n);
  const rad = (n: number) => 2 * n * R * Math.sin(180 / n); // Taschenrechner auf RAD
  const rU = u(R, unit);
  const c: Pt = [0, 0];
  const n0 = Math.min(ns[0], 16);
  const rot = pick(rng, [0, 90, 30, 45]);
  const figItems: FigureItem[] = [
    { k: "circle", center: c, r: 3.2 },
    { k: "polygon", points: ngon(c, 3.2, n0, rot), fill: true },
  ];
  if (level === 3) figItems.push({ k: "polygon", points: ngon(c, 3.2, n0, rot, true), color: "coral" });
  figItems.push({ k: "segment", from: c, to: ngon(c, 3.2, n0, rot)[0], label: "r" }, { k: "point", at: c });
  const fig = fitFig(figItems);
  if (level === 2) {
    const given = pick(rng, [1, 2]);
    const rows: Inline[][][] = ns.map((n, i) => {
      if (i < given) return [[String(n)], [ux(inner(n), 3, unit)], [fx(inner(n) / d, 3)]];
      return [[String(n)], [rgap(inner(n), 3, { unit, mistakes: [{ value: rad(n), message: "Stell den Taschenrechner auf DEG (Grad) – 180° sind hier Grad." }, { value: inner(n) / 2, message: "In der Formel steht 2 · n · r · sin(180° : n) – die 2 fehlt." }] })],
        [rgap(inner(n) / d, 3, { alts: [roundTo(inner(n), 3) / d], mistakes: [{ value: inner(n) / R, message: "Teile durch den Durchmesser d, nicht durch r." }] })]];
    });
    const last = ns[ns.length - 1];
    return {
      intro: [txt(`Einem Kreis mit r = ${rU} werden regelmäßige n-Ecke einbeschrieben. Ihr Umfang ist $u_n = 2 \\cdot n \\cdot r \\cdot \\sin(180^\\circ : n)$.`), fig],
      steps: [
        st2(`Ergänze die Tabelle. Runde ${roundWord(3)}.`, [{ t: "table", head: [["n"], ["uₙ"], ["uₙ : d"]], rows }],
          `Rechne zuerst die Zeile n = ${last}. Steht der Taschenrechner dabei auf DEG?`, `Für n = ${last} ist 180° : ${last} = ${fmt(clean(180 / last))}°. Diesen Winkel setzt du in sin(180° : n) ein.`,
          `Zum Beispiel n = ${last}: u = 2 · ${last} · ${rU} · sin(180° : ${last}) ≈ ${ux(inner(last), 3, unit)}; geteilt durch d = ${u(d, unit)} ≈ ${fx(inner(last) / d, 3)}.`,
          [W("Einsetzen", "Für jede Zeile n einsetzen.", ns.slice(given).map((n) => `u${n} = 2 · ${n} · ${rU} · sin(180° : ${n}) ≈ ${ux(inner(n), 3, unit)}`)), W("Vergleichen", `Jeden Umfang durch d = ${u(d, unit)} teilen.`, ns.slice(given).map((n) => `${ux(inner(n), 3, unit)} : ${u(d, unit)} ≈ ${fx(inner(n) / d, 3)}`))]),
        st2("Welcher Zahl nähern sich die Werte uₙ : d? Gib sie auf Hundertstel an.", [txt("uₙ : d nähert sich ", egap(3.14, { mistakes: [{ value: 3, message: "Die Werte wachsen weiter und überschreiten 3." }, { value: 6.28, message: "Du hast durch r geteilt – teile durch den Durchmesser." }, { value: 3.15, message: "Die Werte wachsen, bleiben aber unter 3,15." }, { value: 3.142, message: "Auf Hundertstel: zwei Stellen nach dem Komma." }, { value: 3.1416, message: "Auf Hundertstel: zwei Stellen nach dem Komma." }] }), " (das ist die Kreiszahl π)")],
          `Der Kreis hat r = ${rU}. Vergleiche die letzten beiden Zeilen: Um wie viel ändert sich uₙ : d noch?`, `Vergleiche ${fx(inner(ns[ns.length - 2]) / d, 3)} und ${fx(inner(last) / d, 3)}: ${fx(inner(ns[ns.length - 2]) / d, 2) === fx(inner(last) / d, 2) ? "Auf Hundertstel gerundet sind sie gleich." : "Beide liegen knapp unter π."} Welchen Wert bekommst du auf Hundertstel?`, "Die Quotienten nähern sich π ≈ 3,14 – egal wie groß der Kreis ist.",
          [W("Ablesen", "Die ersten Ziffern bleiben ab einem n gleich.", [`${fx(inner(ns[ns.length - 2]) / d, 3)}; ${fx(inner(last) / d, 3)} …`]), W("Ergebnis", "Das Verhältnis Umfang : Durchmesser ist für jeden Kreis dasselbe: π ≈ 3,14.")]),
      ],
      context: "pi-vieleck",
    };
  }
  // Stufe 3: einbeschrieben und umbeschrieben
  const give = randInt(rng, 0, 1);
  const rows: Inline[][][] = ns.map((n, i) => {
    const lo = inner(n) / d, hi = outerU(n) / d;
    if (i === give) return [[String(n)], [fx(lo, 3)], [fx(hi, 3)]];
    return [[String(n)],
      [rgap(lo, 3, { mistakes: [{ value: hi, message: "Das ist der Wert für das äußere n-Eck (tan)." }, { value: inner(n), message: "Teile den Umfang noch durch d." }] })],
      [rgap(hi, 3, { mistakes: [{ value: lo, message: "Das ist der Wert für das innere n-Eck (sin)." }, { value: 2 * n * R * Math.tan(180 / n) / d, message: "Stell den Taschenrechner auf DEG (Grad)." }] })]];
  });
  const last = ns[ns.length - 1];
  const lo = inner(last) / d, hi = outerU(last) / d;
  return {
    intro: [txt(`Um einen Kreis mit r = ${rU} liegen n-Ecke innen (Umfang $u_n = 2 \\cdot n \\cdot r \\cdot \\sin(180^\\circ : n)$) und außen (Umfang $U_n = 2 \\cdot n \\cdot r \\cdot \\tan(180^\\circ : n)$).`), fig],
    steps: [
      st2(`Ergänze die Tabelle. Runde ${roundWord(3)}.`, [{ t: "table", head: [["n"], ["uₙ : d (innen)"], ["Uₙ : d (außen)"]], rows }],
        `Für n = ${last}: Welches n-Eck liefert den kleineren Quotienten uₙ : d?`, `Beim inneren n-Eck rechnest du mit sin(180° : ${last}), beim äußeren mit tan(180° : ${last}). Welcher der beiden Werte ist kleiner?`,
        `n = ${last}: ${fx(lo, 3)} (innen) und ${fx(hi, 3)} (außen).`,
        [W("Innen", "Umfang des inneren n-Ecks durch d teilen.", ns.map((n) => `n = ${n}: ${fx(inner(n) / d, 3)}`)), W("Außen", "Umfang des äußeren n-Ecks durch d teilen.", ns.map((n) => `n = ${n}: ${fx(outerU(n) / d, 3)}`))]),
      st2(`Schachtle π mit dem n-Eck für n = ${last} ein. Runde ${roundWord(3)}.`, [txt(rgap(lo, 3, { mistakes: [{ value: hi, message: "Links steht der kleinere Wert: das innere n-Eck." }] }), " < π < ", rgap(hi, 3, { mistakes: [{ value: lo, message: "Rechts steht der größere Wert: das äußere n-Eck." }] }))],
        `Welches n-Eck ist bei n = ${last} kürzer: das innere oder das äußere?`, `Für n = ${last} ist 180° : ${last} = ${fmt(clean(180 / last))}°. Setze diesen Winkel in sin(180° : n) und tan(180° : n) ein.`, `${fx(lo, 3)} < π < ${fx(hi, 3)}`,
        [W("Einschachteln", "Der Kreis liegt zwischen den beiden n-Ecken, also liegt auch u : d = π zwischen ihren Quotienten.", [`${fx(lo, 3)} < π < ${fx(hi, 3)}`]), W("Genauer", "Je größer n, desto enger liegen die Grenzen zusammen.")]),
    ],
    context: "pi-einschachteln",
  };
}

// kreisumfang-berechnen ----------------------------------------------------------

interface RoundThing { name: string; unit: string; lo: number; hi: number; dec?: boolean }
const ROUND_THINGS: RoundThing[] = [
  { name: "Ein Teller", unit: "cm", lo: 18, hi: 28 },
  { name: "Eine Wanduhr", unit: "cm", lo: 25, hi: 40 },
  { name: "Eine Münze", unit: "mm", lo: 16, hi: 26, dec: true },
  { name: "Ein Tortenboden", unit: "cm", lo: 20, hi: 30 },
  { name: "Ein Trampolin", unit: "m", lo: 2, hi: 4.5, dec: true },
  { name: "Ein Planschbecken", unit: "m", lo: 1.5, hi: 3.6, dec: true },
  { name: "Eine Frisbeescheibe", unit: "cm", lo: 20, hi: 28 },
  { name: "Ein Brunnen", unit: "m", lo: 2, hi: 8, dec: true },
  { name: "Ein Kreisverkehr", unit: "m", lo: 26, hi: 60 },
  { name: "Ein Riesenrad", unit: "m", lo: 30, hi: 60 },
  { name: "Eine Pizza", unit: "cm", lo: 24, hi: 36 },
  { name: "Ein Hula-Hoop-Reifen", unit: "cm", lo: 70, hi: 100 },
  { name: "Ein Bierdeckel", unit: "mm", lo: 95, hi: 107 },
  { name: "Ein Zirkuszelt", unit: "m", lo: 20, hi: 40 },
];
const thingValue = (rng: Rng, t: RoundThing) => (t.dec ? decIn(rng, t.lo, t.hi, 1) : randInt(rng, t.lo, t.hi));

/** Kästchenfigur: Kreis um einen Gitterpunkt, Radius k Kästchen, Radius als Strecke */
function gridCircle(k: number, dir: number): Fig {
  const c: Pt = [0, 0];
  const end: Pt = dir === 0 ? [k, 0] : dir === 1 ? [0, -k] : dir === 2 ? [-k, 0] : [0, k];
  return fitFig([{ k: "circle", center: c, r: k }, { k: "segment", from: c, to: end }, { k: "point", at: c, label: "M" }], { grid: true, margin: 1 });
}

function umfangBerechnen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const scale = pick(rng, [
      { per: 0.5, unit: "cm", out: "mm", k: [3, 7], ctx: "Kreis im Heft", intro: "Die Zeichnung ist auf Karopapier (1 Kästchen = 0,5 cm)." },
      { per: 0.5, unit: "cm", out: "mm", k: [3, 7], ctx: "Bastelvorlage", intro: "Eine Bastelvorlage auf Karopapier: 1 Kästchen = 0,5 cm." },
      { per: 2, unit: "m", out: "m", k: [2, 5], ctx: "Beetplan", intro: "Plan eines runden Beets: 1 Kästchen entspricht 2 m." },
      { per: 5, unit: "m", out: "m", k: [3, 7], ctx: "Kreisverkehr", intro: "Plan eines Kreisverkehrs: 1 Kästchen entspricht 5 m." },
      { per: 50, unit: "cm", out: "m", k: [2, 5], ctx: "Planschbecken", intro: "Plan eines Planschbeckens: 1 Kästchen entspricht 50 cm." },
      { per: 20, unit: "cm", out: "m", k: [3, 6], ctx: "Tisch", intro: "Grundriss eines runden Tisches: 1 Kästchen entspricht 20 cm." },
      { per: 1, unit: "m", out: "m", k: [5, 7], ctx: "Manege", intro: "Plan einer Zirkusmanege: 1 Kästchen entspricht 1 m." },
      { per: 50, unit: "m", out: "km", k: [4, 7], ctx: "Rundweg", intro: "Karte eines kreisförmigen Rundwegs: 1 Kästchen entspricht 50 m." },
    ]);
    const k = randInt(rng, scale.k[0], scale.k[1]);
    const useD = rng() < 0.4;
    const r = clean(k * scale.per);
    const U = 2 * PI * r;
    const Uout = conv(U, scale.unit, scale.out);
    const dOut = scale.out === "km" ? 2 : placesFor(Uout);
    const c: Pt = [0, 0];
    const dir = randInt(rng, 0, 3);
    const ends: Pt[] = [[k, 0], [0, -k], [-k, 0], [0, k]];
    const e = ends[dir];
    const fig = fitFig([{ k: "circle", center: c, r: k }, { k: "segment", from: useD ? [-e[0], -e[1]] : c, to: e }, { k: "point", at: c, label: "M" }], { grid: true, margin: 1 });
    const read = useD ? 2 * r : r;
    const sym = useD ? "d" : "r";
    return {
      intro: [txt(scale.intro), fig],
      steps: [
        st(`Lies den ${useD ? "Durchmesser" : "Radius"} ab.`, [txt(`${sym} = `, egap(read, { unit: scale.unit, mistakes: [{ value: useD ? 2 * k : k, message: "Das ist die Anzahl der Kästchen – rechne mit dem Maßstab um." }, { value: useD ? r : 2 * r, message: useD ? "Das ist der Radius. Die Strecke geht durch M ganz über den Kreis." : "Das ist der Durchmesser. Der Radius geht vom Mittelpunkt bis zum Kreis." }] }))],
          `Ein Kästchen entspricht ${u(scale.per, scale.unit)}. ${useD ? "Zähle die Kästchen der ganzen Strecke durch M." : "Zähle die Kästchen vom Mittelpunkt M bis zum Kreis."}`, `${useD ? 2 * k : k} Kästchen · ${u(scale.per, scale.unit)} = ${u(read, scale.unit)}`,
          [W("Zählen", `Die Strecke ist ${useD ? 2 * k : k} Kästchen lang.`), W("Umrechnen", "Mit dem Maßstab malnehmen.", [`${sym} = ${useD ? 2 * k : k} · ${u(scale.per, scale.unit)} = ${u(read, scale.unit)}`])]),
        st2(`Berechne den Umfang in ${scale.out}. Runde ${roundWord(dOut)}.`, [txt("u ≈ ", rgap(Uout, dOut, {
          unit: scale.out,
          mistakes: [...(scale.unit !== scale.out ? [{ value: U, message: `Das ist der Umfang in ${scale.unit}. Rechne noch in ${scale.out} um.` }] : []), { value: useD ? Uout * 2 : Uout / 2, message: useD ? "Mit dem Durchmesser gilt u = π · d, nicht 2 · π · d." : "Das ist π · r – der Umfang ist 2 · π · r." }, { value: conv(2 * PI * k, scale.unit, scale.out), message: "Du hast mit der Kästchenzahl gerechnet. Nimm die echte Länge." }],
          pi314: conv(2 * 3.14 * r, scale.unit, scale.out),
        }))], `${scale.unit !== scale.out ? `Die Längen sind in ${scale.unit} angegeben, der Umfang soll in ${scale.out} stehen. Wie rechnest du ${u(read, scale.unit)} in ${scale.out} um?` : `Rechne mit ${u(read, scale.unit)} weiter. Welche Formel setzt ${useD ? "den Durchmesser" : "den Radius"} ein?`}`,
        scale.unit !== scale.out
          ? `${useD ? "d" : "r"} = ${u(read, scale.unit)}, das sind ${u(conv(read, scale.unit, scale.out), scale.out)}. Welche Formel setzt du jetzt ein?`
          : `${useD ? "d" : "r"} = ${u(read, scale.unit)}. Was ergibt ${useD ? `π · ${u(read, scale.unit)}` : `2 · π · ${u(read, scale.unit)}`}?`,
        `u = ${useD ? `π · ${u(2 * r, scale.unit)}` : `2 · π · ${u(r, scale.unit)}`} ≈ ${scale.unit !== scale.out ? `${ux(U, 1, scale.unit)} ≈ ` : ""}${ux(Uout, dOut, scale.out)}`,
        [W("Umfang", "Mit der echten Länge rechnen.", [`u = ${useD ? `π · ${u(2 * r, scale.unit)}` : `2 · π · ${u(r, scale.unit)}`} ≈ ${ux(U, 2, scale.unit)}`]), W(scale.unit !== scale.out ? "Einheit" : "Runden", scale.unit !== scale.out ? `In ${scale.out} umrechnen und runden.` : "Am Ende runden.", [`u ≈ ${ux(Uout, dOut, scale.out)}`])]),
      ],
      context: scale.ctx,
    };
  }
  const thing = pick(rng, ROUND_THINGS);
  const v = thingValue(rng, thing);
  if (level === 1) {
    const U = PI * v;
    const d = placesFor(U);
    return {
      intro: [txt(`${thing.name} hat den Durchmesser d = ${u(v, thing.unit)}.`), circleFig(`d = ${u(v, thing.unit)}`, "d")],
      steps: [st(`Berechne den Umfang. Runde ${roundWord(d)}.`, [txt("u ≈ ", rgap(U, d, {
        unit: thing.unit,
        mistakes: [{ value: 2 * PI * v, message: "Du hast 2 · π · d gerechnet. Mit dem Durchmesser gilt u = π · d." }, { value: (PI * v) / 2, message: "Das ist π · r. Mit dem Durchmesser gilt u = π · d." }, { value: PI * v * v, message: "$\\pi \\cdot d^2$ ist keine Umfangsformel. Der Umfang ist u = π · d." }, { value: 3 * v, message: "Das ist nur ein Überschlag mit π ≈ 3. Rechne mit der π-Taste." }],
        pi314: 3.14 * v,
      }))], `Gegeben ist d = ${u(v, thing.unit)}. Welche Formel verbindet diesen Durchmesser mit dem Umfang?`, `u = π · d = π · ${u(v, thing.unit)} ≈ ${ux(U, d, thing.unit)}`,
      [W("Formel", "Der Umfang ist π-mal so lang wie der Durchmesser.", ["u = π · d"]), W("Einsetzen", "Mit der π-Taste rechnen, am Ende runden.", [`u = π · ${u(v, thing.unit)} ≈ ${ux(U, d, thing.unit)}`])])],
      context: thing.name,
    };
  }
  // Stufe 2: Radius, verschiedene Einheiten
  const unit = pick(rng, ["mm", "cm", "dm", "m", "km"]);
  const r = unit === "km" ? decIn(rng, 1.2, 9.8, 1) : unit === "mm" ? randInt(rng, 12, 95) : niceR(rng, 2, 40);
  const U = 2 * PI * r;
  const d = placesFor(U);
  return {
    intro: [circleFig(`r = ${u(r, unit)}`, "r")],
    steps: [st2(`Berechne den Umfang des Kreises. Runde ${roundWord(d)}.`, [txt("u ≈ ", rgap(U, d, {
      unit,
      mistakes: [{ value: PI * r, message: "Das ist π · r. Mit dem Radius gilt u = 2 · π · r." }, { value: PI * r * r, message: "Das ist $\\pi \\cdot r^2$, der Flächeninhalt." }, { value: 4 * PI * r, message: "Du hast den Radius wie einen Durchmesser verdoppelt und dann noch mal 2 genommen." }, { value: 2 * PI * r * r, message: "Das r gehört nicht ins Quadrat: u = 2 · π · r." }],
      pi314: 2 * 3.14 * r,
    }))], `Bei r = ${u(r, unit)}: Wie lang ist der Durchmesser?`, `Der Durchmesser ist 2 · ${u(r, unit)} = ${u(2 * r, unit)}. Was ergibt dieser Wert mal π?`, `u = 2 · π · r = 2 · π · ${u(r, unit)} ≈ ${ux(U, d, unit)}`,
    [W("Formel", "Mit dem Radius rechnet man u = 2 · π · r (weil d = 2r).", ["u = 2 · π · r"]), W("Einsetzen", "Am Ende runden.", [`u = 2 · π · ${u(r, unit)} ≈ ${ux(U, d, unit)}`])])],
  };
}

// kreisumfang-rueckwaerts --------------------------------------------------------

const OBJ_BY_UNIT: Record<string, { t: string; lo: number; hi: number }[]> = {
  m: [{ t: "Ein kreisförmiges Beet", lo: 4, hi: 25 }, { t: "Ein runder Teich", lo: 8, hi: 60 }, { t: "Ein runder Tisch", lo: 2.5, hi: 5 }, { t: "Ein Trampolin", lo: 6, hi: 14 }, { t: "Ein Planschbecken", lo: 4, hi: 11 }],
  cm: [{ t: "Ein rundes Glas", lo: 18, hi: 28 }, { t: "Eine Dose", lo: 20, hi: 33 }, { t: "Eine Münze", lo: 5, hi: 8.5 }, { t: "Ein Flaschendeckel", lo: 8, hi: 12 }, { t: "Ein Teller", lo: 60, hi: 90 }],
  km: [{ t: "Ein kreisförmiger Rundweg", lo: 1.5, hi: 6 }, { t: "Eine kreisförmige Teststrecke", lo: 3, hi: 12 }, { t: "Ein Ringwall um eine alte Burg", lo: 1.2, hi: 3 }],
  dm: [{ t: "Ein Teller", lo: 6, hi: 9 }, { t: "Eine Tortenplatte", lo: 8, hi: 11 }, { t: "Eine Wanduhr", lo: 8, hi: 12 }, { t: "Ein runder Spiegel", lo: 12, hi: 25 }],
  mm: [{ t: "Eine Münze", lo: 50, hi: 85 }, { t: "Ein Knopf", lo: 30, hi: 70 }, { t: "Ein Ring", lo: 50, hi: 65 }],
};
/** sinnvolle Rundung je Zieleinheit */

const PLACES_BY_UNIT: Record<string, number> = { mm: 0, cm: 1, dm: 1, m: 1, km: 2 };

const OPS = ["+", "−", "·", ":"];
const opGap = (answer: number, wrong: string): SelectGap => sel(OPS, answer, [{ option: 2, message: wrong }]);

function umfangRueckwaerts(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const ctx = pick(rng, [
      { name: "Der Stamm einer Eiche", lo: 180, hi: 520, ctx: "Eiche" },
      { name: "Der Stamm einer Buche", lo: 120, hi: 380, ctx: "Buche" },
      { name: "Ein Mammutbaum", lo: 900, hi: 2400, ctx: "Mammutbaum" },
      { name: "Eine Litfaßsäule", lo: 360, hi: 420, ctx: "Litfaßsäule" },
      { name: "Eine Säule im Dom", lo: 280, hi: 640, ctx: "Säule" },
      { name: "Ein Rundballen Heu", lo: 380, hi: 500, ctx: "Heuballen" },
      { name: "Ein Regenwassertank", lo: 450, hi: 700, ctx: "Tank" },
      { name: "Eine alte Linde", lo: 300, hi: 800, ctx: "Linde" },
    ]);
    const U = randInt(rng, ctx.lo, ctx.hi);
    const dm = U / PI / 100;
    return {
      intro: [txt(`${ctx.name} hat einen Umfang von ${U} cm (mit einem Maßband gemessen).`)],
      steps: [st2(`Berechne den Durchmesser in m. Runde ${roundWord(2)}.`, [txt("d ≈ ", rgap(dm, 2, {
        unit: "m",
        mistakes: [{ value: U / PI, message: "Das ist der Durchmesser in cm. Rechne noch in m um." }, { value: dm / 2, message: "Das ist der Radius. Gesucht ist der Durchmesser." }, { value: (U * PI) / 100, message: "Du hast mit π malgenommen. Aus u = π · d folgt d = u : π." }, { value: U / 3 / 100, message: "Das ist nur ein Überschlag mit π ≈ 3." }],
        pi314: U / 3.14 / 100,
      }))], `Der Umfang ist ${U} cm. Welche Rechnung löst d aus u = π · d heraus?`, `Teile ${U} cm durch π, das sind ${ux(U / PI, 1, "cm")}. Wie viele Meter sind das gerundet auf zwei Stellen?`, `d = u : π = ${U} cm : π ≈ ${ux(U / PI, 1, "cm")} ≈ ${ux(dm, 2, "m")}`,
      [W("Umstellen", "Beide Seiten durch π teilen.", ["u = π · d | : π", "d = u : π"]), W("Rechnen", "Einsetzen und in m umrechnen.", [`d = ${U} cm : π ≈ ${ux(U / PI, 1, "cm")} ≈ ${ux(dm, 2, "m")}`])])],
      context: ctx.ctx,
    };
  }
  if (level === 1) {
    const unit = pick(rng, ["cm", "m", "mm", "dm"]);
    const o = pick(rng, OBJ_BY_UNIT[unit]);
    const U = o.hi - o.lo < 5 ? decIn(rng, o.lo, o.hi, 1) : randInt(rng, o.lo, o.hi);
    const dv = U / PI;
    const dd = PLACES_BY_UNIT[unit];
    const gap = rgap(dv, dd, { mistakes: [{ value: U * PI, message: "Mit π malnehmen? In u = π · d wird d mit π malgenommen – umgekehrt musst du teilen." }, { value: U / (2 * PI), message: "Das ist der Radius (u : 2π). Gesucht ist d." }, { value: U / 3, message: "Das ist nur ein Überschlag mit π ≈ 3." }], pi314: U / 3.14 });
    const tex = chainTex([
      { l: m`${tn(U)}${texU(unit)}`, r: "\\pi \\cdot d", cmd: m`\cmd{${opGap(3, "Mit π malnehmen macht d nicht frei – π steht schon als Faktor bei d.")}}{\pi}` },
    ]);
    return {
      intro: [txt(`${o.t} hat den Umfang u = ${u(U, unit)}.`)],
      steps: [st(`Wähle den Rechenbefehl und berechne den Durchmesser d. Runde ${roundWord(dd)}.`, [tex, txt("d ≈ ", { ...gap, unit })],
        `In ${u(U, unit)} = π · d steht π als Faktor. Was tust du mit ${u(U, unit)}, um d allein zu bekommen?`,
        `d = ${u(U, unit)} : π ≈ ${ux(dv, dd, unit)}`,
        [W("Umkehren", "d wird mit π malgenommen. Die Umkehrung ist „: π“.", ["u = π · d | : π"]), W("Rechnen", "Einsetzen und runden.", [`d = ${u(U, unit)} : π ≈ ${ux(dv, dd, unit)}`])])],
      context: o.t,
    };
  }
  // Stufe 2: r aus u, Einheiten umrechnen
  const pair = pick(rng, [["m", "cm"], ["cm", "mm"], ["km", "m"], ["dm", "cm"], ["m", "dm"]]);
  const [uu, ru] = pair;
  const o = pick(rng, OBJ_BY_UNIT[uu]);
  const U = o.hi - o.lo < 5 ? decIn(rng, o.lo, o.hi, 1) : randInt(rng, o.lo, o.hi);
  const rv = conv(U, uu, ru) / (2 * PI);
  const dd = ru === "m" ? 0 : PLACES_BY_UNIT[ru];
  const gap = rgap(rv, dd, { unit: ru, mistakes: [{ value: U / (2 * PI), message: `Das ist r in ${uu}. Gesucht ist r in ${ru}.` }, { value: conv(U, uu, ru) / PI, message: "Das ist der Durchmesser (u : π). Für den Radius noch halbieren." }, { value: (conv(U, uu, ru) * 2) / PI, message: "Du hast mit 2 malgenommen statt durch 2 zu teilen." }], pi314: conv(U, uu, ru) / (2 * 3.14) });
  const tex = chainTex([
    { l: m`${tn(U)}${texU(uu)}`, r: "2 \\cdot \\pi \\cdot r", cmd: m`\cmd{${opGap(3, "Mit 2π malnehmen macht r nicht frei.")}}{(2\pi)}` },
  ]);
  return {
    intro: [txt(`${o.t} hat den Umfang u = ${u(U, uu)}.`)],
    steps: [
      st("Wähle den Rechenbefehl, der r freistellt.", [tex], `In ${u(U, uu)} = 2 · π · r steht 2π als Faktor. Womit löst du r heraus?`, "u = 2 · π · r | : (2π) → r = u : (2π)",
        [W("Formel", `Der Umfang ist u = 2 · π · r. Hier ist u = ${u(U, uu)} bekannt, r ist gesucht.`, [`${u(U, uu)} = 2 · π · r`]), W("Umkehren", "r wird mit 2π malgenommen. Die Umkehrung ist „: (2π)“ – auf beiden Seiten.", ["u = 2 · π · r | : (2π)", "r = u : (2π)"])]),
      st2(`Berechne r in ${ru}. Runde ${roundWord(dd)}.`, [txt("r ≈ ", gap)], `Wandle ${u(U, uu)} zuerst in ${ru} um. Wie viele ${ru} sind das?`, `${u(U, uu)} = ${u(conv(U, uu, ru), ru)}. Wie viel bleibt nach dem Teilen durch 2π?`,
        `u = ${u(U, uu)} = ${u(conv(U, uu, ru), ru)}; r = ${u(conv(U, uu, ru), ru)} : (2π) ≈ ${ux(rv, dd, ru)}`,
        [W("Einheit", `In ${ru} umrechnen.`, [`${u(U, uu)} = ${u(conv(U, uu, ru), ru)}`]), W("Rechnen", "Durch 2π teilen, am Ende runden.", [`r = ${u(conv(U, uu, ru), ru)} : (2π) ≈ ${ux(rv, dd, ru)}`]), W("Probe", "2π · r gibt wieder u.", [`2π · ${ux(rv, dd, ru)} ≈ ${fx(2 * PI * roundTo(rv, dd), 1)} ${ru}; u = ${u(U, uu)} = ${u(conv(U, uu, ru), ru)} ✓`])]),
    ],
    context: o.t,
  };
}

// kreisumfang-zuordnen -----------------------------------------------------------

function matchWith(rng: Rng, pairs: { left: string; right: string }[], extra: { text: string; left: number; message: string }[] = []): Content {
  const right = shuffle(rng, [...pairs.map((p) => p.right), ...extra.map((e) => e.text)]);
  const node: Extract<Content, { t: "match" }> = { t: "match", left: pairs.map((p) => p.left), right, answer: pairs.map((p) => right.indexOf(p.right)) };
  const mistakes = extra.map((e) => ({ left: e.left, right: right.indexOf(e.text), message: e.message }));
  if (mistakes.length) node.mistakes = mistakes;
  return node;
}

function umfangZuordnen(level: Level, rng: Rng): Draft {
  const n = level + 2;
  const unit = pick(rng, ["cm", "m", "mm"]);
  let rs: number[] = [];
  for (let t = 0; t < 100; t++) {
    if (level === 1) rs = shuffle(rng, Array.from({ length: 14 }, (_, i) => i + 1)).slice(0, n);
    else {
      // dicht beieinander: aufeinanderfolgende halbe Schritte ab einem Startwert (Sortieren nach Größe allein reicht nicht,
      // weil Ablenker dazwischen liegen)
      const start = randInt(rng, 2, 24) / 2;
      rs = shuffle(rng, Array.from({ length: n + 3 }, (_, i) => start + i / 2)).slice(0, n);
    }
    const all = [...rs, ...rs.map((r) => 2 * r)];
    if (new Set(all).size === all.length) break;
  }
  const uStr = (r: number) => `u ≈ ${ux(2 * PI * r, 1, unit)}`;
  if (level === 1) {
    const circles = rs.map((r) => ({ left: `r = ${u(r, unit)}`, d: `d = ${u(2 * r, unit)}`, u: uStr(r) }));
    return {
      steps: [st("Ordne jedem Radius den passenden Durchmesser und Umfang zu.", [
        txt({ bold: "Durchmesser" }), matchWith(rng, circles.map((c) => ({ left: c.left, right: c.d }))),
        txt({ bold: "Umfang" }), matchWith(rng, circles.map((c) => ({ left: c.left, right: c.u }))),
      ], `Starte mit r = ${u(rs[0], unit)}. Was ergibt 2 · r, was 2 · π · r?`, circles.map((c) => `${c.left}: ${c.d}, ${c.u}`).join("; "),
      [W("Durchmesser", "Radius verdoppeln.", rs.map((r) => `2 · ${u(r, unit)} = ${u(2 * r, unit)}`)), W("Umfang", "u = 2 · π · r, auf Zehntel gerundet.", rs.map((r) => `2 · π · ${u(r, unit)} ≈ ${ux(2 * PI * r, 1, unit)}`))])],
    };
  }
  if (level === 2) {
    const circles = rs.map((r) => ({ left: uStr(r), r: `r = ${u(r, unit)}`, d: `d = ${u(2 * r, unit)}` }));
    // Ablenker: Radius-Kärtchen mit u : π (das ist d) und Durchmesser-Kärtchen mit u : (2π) (das ist r)
    const rTexts = new Set(circles.map((c) => c.r)), dTexts = new Set(circles.map((c) => c.d));
    const extraR: { text: string; left: number; message: string }[] = [];
    const extraD: { text: string; left: number; message: string }[] = [];
    for (const i of shuffle(rng, rs.map((_, i) => i))) {
      const tr = `r = ${u(2 * rs[i], unit)}`;
      if (extraR.length < 2 && !rTexts.has(tr) && !extraR.some((e) => e.text === tr)) extraR.push({ text: tr, left: i, message: "u : π ist der Durchmesser. Der Radius ist die Hälfte davon." });
      const td = `d = ${u(rs[i], unit)}`;
      if (extraD.length < 1 && !dTexts.has(td)) extraD.push({ text: td, left: i, message: "u : (2π) ist der Radius. Der Durchmesser ist doppelt so lang." });
    }
    return {
      steps: [st("Ordne jedem Umfang den passenden Radius und Durchmesser zu. Einige Kärtchen bleiben übrig.", [
        txt({ bold: "Radius" }), matchWith(rng, circles.map((c) => ({ left: c.left, right: c.r })), extraR),
        txt({ bold: "Durchmesser" }), matchWith(rng, circles.map((c) => ({ left: c.left, right: c.d })), extraD),
      ], `Starte mit u ≈ ${ux(2 * PI * rs[0], 1, unit)}. Was ergibt dieser Umfang geteilt durch π?`, circles.map((c) => `${c.left}: ${c.d}, ${c.r}`).join("; "),
      [W("Durchmesser", "d = u : π (ungefähr u : 3,14).", rs.map((r) => `${ux(2 * PI * r, 1, unit)} : π ≈ ${u(2 * r, unit)}`)), W("Radius", "Durchmesser halbieren.", rs.map((r) => `${u(2 * r, unit)} : 2 = ${u(r, unit)}`))])],
    };
  }
  // Stufe 3: Durchmesser links; Ablenker u = π · r
  const circles = rs.map((r) => ({ left: `d = ${u(2 * r, unit)}`, r: `r = ${u(r, unit)}`, u: uStr(r) }));
  const correctU = new Set(rs.map((r) => ux(2 * PI * r, 1, unit)));
  const extra: { text: string; left: number; message: string }[] = [];
  for (const i of shuffle(rng, rs.map((_, i) => i))) {
    const t = `u ≈ ${ux(PI * rs[i], 1, unit)}`;
    if (correctU.has(ux(PI * rs[i], 1, unit)) || extra.some((e) => e.text === t)) continue;
    extra.push({ text: t, left: i, message: "Das ist π · r. Der Umfang ist π · d." });
    if (extra.length === 2) break;
  }
  return {
    steps: [st("Ordne jedem Durchmesser den passenden Radius und Umfang zu. Zwei Umfang-Kärtchen bleiben übrig.", [
      txt({ bold: "Radius" }), matchWith(rng, circles.map((c) => ({ left: c.left, right: c.r }))),
      txt({ bold: "Umfang" }), matchWith(rng, circles.map((c) => ({ left: c.left, right: c.u })), extra),
    ], `Starte mit d = ${u(2 * rs[0], unit)}. Welcher Umfang passt ungefähr zu dreimal diesem Durchmesser?`, circles.map((c) => `${c.left}: ${c.r}, ${c.u}`).join("; "),
    [W("Radius", "Durchmesser halbieren.", rs.map((r) => `${u(2 * r, unit)} : 2 = ${u(r, unit)}`)), W("Umfang", "u = π · d; die übrigen Kärtchen sind π · r.", rs.map((r) => `π · ${u(2 * r, unit)} ≈ ${ux(2 * PI * r, 1, unit)}`))])],
  };
}

// kreisumfang-ueberschlag --------------------------------------------------------

function umfangUeberschlag(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const thing = pick(rng, [
      { name: "Ein runder Tisch", unit: "cm", vals: [80, 90, 100, 110, 120, 140], valsR: [40, 45, 50, 60, 70] },
      { name: "Eine Pizza", unit: "cm", vals: [20, 26, 30, 32, 40], valsR: [10, 12, 13, 15, 16] },
      { name: "Ein Fahrradreifen", unit: "cm", vals: [50, 60, 70], valsR: [25, 30, 35] },
      { name: "Ein Teich", unit: "m", vals: [4, 6, 8, 12, 15, 20], valsR: [2, 3, 4, 6, 8, 10] },
      { name: "Eine Uhr", unit: "cm", vals: [20, 25, 30, 40], valsR: [10, 12, 15, 20] },
      { name: "Ein Karussell", unit: "m", vals: [5, 6, 8, 10, 12], valsR: [3, 4, 5, 6] },
      { name: "Ein Kreisverkehr", unit: "m", vals: [30, 40, 50, 60, 80], valsR: [15, 20, 25, 30, 40] },
      { name: "Eine Dose", unit: "cm", vals: [7, 8, 10, 12], valsR: [4, 5, 6] },
      { name: "Ein Zirkuszelt", unit: "m", vals: [20, 25, 30, 40], valsR: [10, 12, 15, 20] },
    ]);
    const isR = rng() < 0.35;
    const v = pick(rng, isR ? thing.valsR : thing.vals);
    const est = isR ? 6 * v : 3 * v;
    const wrong = isR
      ? [{ option: `etwa ${u(3 * v, thing.unit)}`, message: "Mit dem Radius gilt u = 2 · π · r ≈ 6 · r." }, { option: `etwa ${u(2 * v, thing.unit)}`, message: "Das ist nur der Durchmesser." }, { option: `etwa ${u(12 * v, thing.unit)}`, message: "Du hast den Radius wie einen Durchmesser verdoppelt – und dann noch einmal." }]
      : [{ option: `etwa ${u(2 * v, thing.unit)}`, message: "Der Umfang ist gut dreimal so lang wie der Durchmesser, nicht doppelt so lang." }, { option: `etwa ${u(6 * v, thing.unit)}`, message: "Das wäre 2 · π · d. Mit dem Durchmesser gilt u = π · d." }, { option: `etwa ${u(1.5 * v, thing.unit)}`, message: "Das ist π · r – mit dem Durchmesser gilt u = π · d." }];
    return {
      intro: [txt(`${thing.name} hat ${isR ? "den Radius r" : "den Durchmesser d"} = ${u(v, thing.unit)}.`)],
      steps: [st("Welcher Überschlag für den Umfang passt? Rechne mit π ≈ 3.", [choiceWith(rng, `etwa ${u(est, thing.unit)}`, wrong)],
        isR ? `Der Radius ist ${u(v, thing.unit)}. Wie oft passt der Durchmesser ungefähr in den Umfang?` : `Der Durchmesser ist ${u(v, thing.unit)}. Wie oft passt er ungefähr in den Umfang?`,
        isR ? `u = 2 · π · r ≈ 2 · 3 · ${u(v, thing.unit)} = ${u(est, thing.unit)}` : `u = π · d ≈ 3 · ${u(v, thing.unit)} = ${u(est, thing.unit)}`,
        [W("Formel", isR ? "Mit dem Radius: u = 2 · π · r." : "Mit dem Durchmesser: u = π · d."), W("Überschlag", "π ≈ 3 einsetzen.", [isR ? `2 · 3 · ${u(v, thing.unit)} = ${u(est, thing.unit)}` : `3 · ${u(v, thing.unit)} = ${u(est, thing.unit)}`])])],
      context: thing.name,
    };
  }
  if (level === 2) {
    type S = { text: string; ok: boolean; why: string; tip?: string };
    const pool: S[] = [];
    const a = randInt(rng, 2, 9) * pick(rng, [1, 10]);
    const unit = pick(rng, ["cm", "m"]);
    pool.push(rng() < 0.5
      ? { text: `Ein Kreis mit r = ${u(a, unit)} hat ungefähr ${u(6 * a, unit)} Umfang.`, ok: true, why: `u ≈ 6 · r = ${u(6 * a, unit)}.` }
      : { text: `Ein Kreis mit d = ${u(a, unit)} hat ungefähr ${u(6 * a, unit)} Umfang.`, ok: false, why: `Mit d gilt u ≈ 3 · d = ${u(3 * a, unit)} – hier wurde d wie r behandelt.` });
    const b = randInt(rng, 2, 9) * pick(rng, [1, 10]);
    pool.push(rng() < 0.5
      ? { text: `Ein Kreis mit d = ${u(b, unit)} hat ungefähr ${u(3 * b, unit)} Umfang.`, ok: true, why: `u ≈ 3 · d = ${u(3 * b, unit)}.` }
      : { text: `Ein Kreis mit r = ${u(b, unit)} hat ungefähr ${u(3 * b, unit)} Umfang.`, ok: false, why: `Mit r gilt u ≈ 6 · r = ${u(6 * b, unit)} – hier wurde r wie d behandelt.` });
    pool.push(pick(rng, [
      { text: "Der Umfang ist etwas mehr als dreimal so lang wie der Durchmesser.", ok: true, why: "u : d = π ≈ 3,14.", tip: "Wie groß ist u : d?" },
      { text: "Der Umfang ist etwa dreimal so lang wie der Radius.", ok: false, why: "u ≈ 6 · r, denn d = 2r.", tip: "Geht es um den Radius oder den Durchmesser?" },
      { text: "Der Umfang ist gut sechsmal so lang wie der Radius.", ok: true, why: "u = 2π · r ≈ 6,28 · r.", tip: "Wie groß ist u : r?" },
      { text: "Der Umfang ist etwa doppelt so lang wie der Durchmesser.", ok: false, why: "u : d = π ≈ 3,14, nicht 2.", tip: "Wie groß ist u : d?" },
    ]));
    const w = pick(rng, [50, 60, 70, 40]);
    pool.push(pick(rng, [
      { text: `Ein Rad mit d = ${w} cm rollt bei einer Umdrehung etwa ${fmt(clean((3 * w) / 100))} m weit.`, ok: true, why: `u ≈ 3 · ${w} cm = ${3 * w} cm.` },
      { text: `Ein Rad mit d = ${w} cm rollt bei einer Umdrehung etwa ${fmt(clean((6 * w) / 100))} m weit.`, ok: false, why: `u ≈ 3 · ${w} cm = ${3 * w} cm – hier wurde mit 2 · π · d gerechnet.` },
      { text: `Ein Rad mit r = ${w / 2} cm rollt bei einer Umdrehung etwa ${fmt(clean((3 * w) / 100))} m weit.`, ok: true, why: `u ≈ 6 · ${w / 2} cm = ${3 * w} cm.` },
      { text: `Ein Rad mit r = ${w / 2} cm rollt bei einer Umdrehung etwa ${fmt(clean((1.5 * w) / 100))} m weit.`, ok: false, why: `u ≈ 6 · r = ${3 * w} cm – hier wurde r wie d behandelt.` },
    ]));
    pool.push(pick(rng, [
      { text: "Verdoppelt man den Radius, so verdoppelt sich der Umfang.", ok: true, why: "u = 2π · r wächst im gleichen Verhältnis wie r.", tip: "Setze 2r in u = 2 · π · r ein." },
      { text: "Verdoppelt man den Radius, so vervierfacht sich der Umfang.", ok: false, why: "Das gilt für die Fläche. Der Umfang verdoppelt sich.", tip: "Setze 2r in u = 2 · π · r ein – wird da etwas quadriert?" },
    ]));
    let list = shuffle(rng, pool).slice(0, 4);
    for (let t = 0; t < 30 && (list.every((s) => s.ok) || list.every((s) => !s.ok)); t++) list = shuffle(rng, pool).slice(0, 4);
    const rows: Inline[][][] = list.map((s) => [[s.text], [sel(["stimmt", "stimmt nicht"], s.ok ? 0 : 1, [{ option: s.ok ? 1 : 0, message: s.tip ?? (s.ok ? "Überschlage selbst: Stimmt die Größenordnung?" : "Achte darauf, ob r oder d gegeben ist.") }])]]);
    const firstNumber = list.map((s) => s.text).join(" ").match(/\d+(?:,\d+)?/)?.[0] ?? "1";
    const n0 = Number(firstNumber.replace(",", "."));
    return {
      steps: [st2("Prüfe die Aussagen mit einem Überschlag (π ≈ 3).", [{ t: "table", head: [["Aussage"], ["stimmt?"]], rows }],
        `In jeder Zeile steht eine Aussage mit r oder d. Beginne mit der Aussage zur Zahl ${firstNumber}: Welche Größe ist gegeben?`, `Zur Zahl ${firstNumber}: 3 · ${firstNumber} = ${fmt(3 * n0)} gilt für d, 6 · ${firstNumber} = ${fmt(6 * n0)} für r. Passt der genannte Wert zur angegebenen Größe?`, list.map((s) => `${s.ok ? "stimmt" : "stimmt nicht"}: ${s.why}`).join(" "),
        list.map((s, i) => W(`Aussage ${i + 1}`, `${s.ok ? "Stimmt." : "Stimmt nicht."} ${s.why}`)))],
    };
  }
  // Stufe 3: Seil um den Äquator
  const obj = pick(rng, [
    { name: "die Erde entlang des Äquators", short: "Erde", other: "einen Fußball" },
    { name: "einen Fußball", short: "Fußball", other: "die Erde am Äquator" },
    { name: "den Mond entlang seines Äquators", short: "Mond", other: "eine Orange" },
    { name: "eine Litfaßsäule", short: "Litfaßsäule", other: "die Erde am Äquator" },
    { name: "einen dicken Baumstamm", short: "Baum", other: "einen Tennisball" },
    { name: "ein Riesenrad", short: "Riesenrad", other: "eine Münze" },
    { name: "einen Tennisball", short: "Tennisball", other: "den Mond" },
    { name: "den Mars entlang seines Äquators", short: "Mars", other: "einen Basketball" },
    { name: "einen Kreisverkehr", short: "Kreisverkehr", other: "einen Teller" },
  ]);
  const add = pick(rng, [{ v: 1, t: "1 m" }, { v: 0.5, t: "50 cm" }, { v: 2, t: "2 m" }, { v: 3, t: "3 m" }, { v: 0.6, t: "60 cm" }, { v: 1.5, t: "1,5 m" }, { v: 10, t: "10 m" }, { v: 5, t: "5 m" }, { v: 0.2, t: "20 cm" }, { v: 0.3, t: "30 cm" }, { v: 4, t: "4 m" }, { v: 0.8, t: "80 cm" }, { v: 2.5, t: "2,5 m" }, { v: 0.25, t: "25 cm" }]);
  const dr = (add.v * 100) / (2 * PI);
  const sc: Pt = [0, 0];
  const R0 = 2.3, gapX = 1;
  const seilFig = fitFig([
    { k: "circle", center: sc, r: R0 },
    { k: "circle", center: sc, r: R0 + gapX, dashed: true, color: "coral" },
    { k: "segment", from: sc, to: onCircle(sc, R0, 35), label: "r" },
    { k: "segment", from: onCircle(sc, R0, 35), to: onCircle(sc, R0 + gapX, 35), label: "x" },
    { k: "point", at: sc, label: "M" },
  ]);
  seilFig.keyAs = [];
  return {
    intro: [txt(`Ein Seil liegt straff um ${obj.name}. Es wird um ${add.t} verlängert und so angehoben, dass es überall gleich weit absteht.`), seilFig],
    steps: [
      st2(`Wie weit steht das Seil ab? Gib den Abstand in cm an und runde ${roundWord(0)}.`, [txt("Abstand ≈ ", rgap(dr, 0, { unit: "cm", mistakes: [{ value: (add.v * 100) / PI, message: "Das ist die Zunahme des Durchmessers. Der Abstand ist die Zunahme des Radius." }, { value: add.v * 100 * 2 * PI, message: "Umgekehrt: Aus dem Umfang bekommst du den Radius durch Teilen durch 2π." }, { value: add.v * 100, message: "Der Umfang wächst um diese Länge – der Radius nur um einen Bruchteil davon." }] }))],
        `Das Seil wird um ${add.t} länger. Wie viel davon geht auf den Radius?`, `Die Verlängerung ist ${add.t}, also 2π · x = ${add.t}. Wie groß ist x?`,
        `2π · x = ${add.t} → x = ${fmt(add.v * 100)} cm : (2π) ≈ ${fx(dr, 0)} cm`,
        [W("Ansatz", "Neuer Umfang: 2π · (r + x) = 2π · r + 2π · x. Die Verlängerung ist also 2π · x.", [`2π · x = ${add.t}`]), W("Rechnen", "Durch 2π teilen.", [`x = ${fmt(add.v * 100)} cm : (2π) ≈ ${fx(dr, 0)} cm`])]),
      st(`Wie ändert sich der Abstand, wenn das Seil stattdessen um ${obj.other} liegt und genauso verlängert wird?`, [choiceWith(rng, "Er bleibt gleich.", [
        { option: "Er wird viel größer.", message: "Rechne nach: In 2π · x = Verlängerung kommt der Radius gar nicht vor." },
        { option: "Er wird viel kleiner.", message: "Rechne nach: In 2π · x = Verlängerung kommt der Radius gar nicht vor." },
        { option: "Das hängt vom Material des Seils ab.", message: "Hier zählt nur die Geometrie: Umfang und Radius." },
      ])], `In 2π · x = ${add.t} kommt kein Radius vor. Was folgt daraus für ${obj.other}?`, "Der Abstand hängt nur von der Verlängerung ab, nicht von der Größe des Kreises.",
      [W("Beobachtung", "Die Rechnung 2π · x = Verlängerung enthält den Radius nicht."), W("Folgerung", `Bei jedem Kreis wächst der Radius um denselben Betrag, wenn der Umfang um ${add.t} wächst.`)]),
    ],
    context: obj.short,
  };
}

// kreisumfang-sachaufgaben -------------------------------------------------------

/** pron = Pronomen passend zum Genus des Namens */
const WHEELS: { name: string; pron: string; lo: number; hi: number; dec?: boolean }[] = [
  { name: "Das Vorderrad eines Fahrrads", pron: "Es", lo: 60, hi: 72 },
  { name: "Das Rad eines Kinderfahrrads", pron: "Es", lo: 30, hi: 50 },
  { name: "Das Rad einer Schubkarre", pron: "Es", lo: 34, hi: 40 },
  { name: "Eine Skateboardrolle", pron: "Sie", lo: 5, hi: 6, dec: true },
  { name: "Das Rad eines Rollstuhls", pron: "Es", lo: 55, hi: 62 },
  { name: "Das Hinterrad eines Traktors", pron: "Es", lo: 150, hi: 185 },
  { name: "Eine Inlinerrolle", pron: "Sie", lo: 7, hi: 9, dec: true },
  { name: "Das Rad eines Kinderwagens", pron: "Es", lo: 25, hi: 32 },
  { name: "Ein Messrad", pron: "Es", lo: 30, hi: 32 },
  { name: "Das Rad eines Tretrollers", pron: "Es", lo: 14, hi: 20 },
];
const WHEEL_Q = [
  "Welche Länge entspricht dem Weg bei einer Umdrehung?",
  "Welche Größe des Rades brauchst du für den Weg bei einer Umdrehung?",
  "Beim Abrollen hinterlässt das Rad eine Spur. Welcher Länge am Rad entspricht die Spur einer Umdrehung?",
];

// Sachskizzen (Phase 2, P7): nur Anzeige, zählen nicht zum Fingerabdruck; was gesucht ist, steht nicht im Bild
const sk = (width: number, height: number, items: (SketchItem | false | undefined)[]): SketchContent => ({ t: "sketch", width, height, items: items.filter(Boolean) as SketchItem[] });
const rad = (d: number) => (d * PI) / 180;

/** Windrad: Turm, drei Rotorblätter, Rotorkreis (gestrichelt) mit Durchmesser darüber */
function windmill(d: string): SketchContent {
  const c: Pt = [3.2, 3.9], R = 2.5, g = 0.5;
  const tip = (a: number): Pt => [c[0] + R * Math.cos(rad(a)), c[1] + R * Math.sin(rad(a))];
  return sk(6.4, c[1] + R + 1.4, [
    { k: "ground", from: [0.4, g], to: [6, g] },
    { k: "poly", points: [[c[0] - 0.28, g], [c[0] + 0.28, g], [c[0] + 0.1, c[1]], [c[0] - 0.1, c[1]]], fill: "muted", color: "muted" },
    { k: "circle", center: c, r: R, dashed: true, color: "muted" },
    ...[100, 220, 340].map((a): SketchItem => ({ k: "line", from: c, to: tip(a), thick: true })),
    { k: "mark", at: c },
    { k: "dim", from: [c[0] - R, c[1]], to: [c[0] + R, c[1]], offset: R + 0.6, label: d },
  ]);
}

/** Bild zur Stufe 3 von kreisumfang-sachaufgaben (Durchmesser beschriftet, Weg ohne Zahl) */
function umfangSachFig(ctx: string, d: string): Content {
  if (ctx === "Windrad") return keyless(windmill(d));
  if (ctx === "Riesenrad") return keyless(ferrisWheel({ diameter: d }));
  if (ctx === "Waschmaschine" || ctx === "Karussell") return keyless(circleScene({ d, edge: true, edgeLabel: "eine Umdrehung" }));
  return keyless(wheel({ d }));
}

function umfangSach(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const w = pick(rng, WHEELS);
    const dv = w.dec ? decIn(rng, w.lo, w.hi, 1) : randInt(rng, w.lo, w.hi);
    const U = PI * dv;
    return {
      intro: [txt(`${w.name} hat einen Durchmesser von ${u(dv, "cm")}. ${w.pron} rollt genau eine Umdrehung weit, ohne zu rutschen.`), keyless(wheel({ d: u(dv, "cm") }))],
      steps: [
        st(pick(rng, WHEEL_Q), [choiceWith(rng, "der Umfang des Rades", [
          { option: "der Durchmesser des Rades", message: "Der Durchmesser ist die Strecke quer durch das Rad. Beim Rollen wickelt sich der Rand ab." },
          { option: "der Radius des Rades", message: "Der Radius ist nur der Abstand zur Achse. Beim Rollen wickelt sich der Rand ab." },
          { option: "der Flächeninhalt des Rades", message: "Ein Weg ist eine Länge, keine Fläche." },
        ])], `Das Rad (d = ${u(dv, "cm")}) berührt den Boden einmal. Welche Linie ist dann abgerollt: Kante oder Strecke durch die Mitte?`, "Beim Abrollen wickelt sich der Rand ab: Der Weg ist der Umfang.",
        [W("Abrollen", "Jeder Punkt des Randes berührt einmal den Boden."), W("Folgerung", "Die abgerollte Spur ist so lang wie der Umfang.")]),
        st(`Berechne den Weg bei einer Umdrehung. Runde ${roundWord(1)}.`, [txt("Weg ≈ ", rgap(U, 1, { unit: "cm", mistakes: [{ value: 2 * PI * dv, message: "Das ist 2 · π · d. Mit dem Durchmesser gilt u = π · d." }, { value: (PI * dv) / 2, message: "Das ist π · r. Mit dem Durchmesser gilt u = π · d." }, { value: (PI * dv * dv) / 4, message: "Das ist die Fläche des Rades." }], pi314: 3.14 * dv }))],
          `Mit d = ${u(dv, "cm")} brauchst du nur u = π · d. Warum kommt der Radius hier nicht vor?`, `u = π · ${u(dv, "cm")} ≈ ${ux(U, 1, "cm")}`,
          [W("Formel", "Der Weg ist der Umfang.", ["u = π · d"]), W("Rechnen", "Am Ende runden.", [`u = π · ${u(dv, "cm")} ≈ ${ux(U, 1, "cm")}`])]),
      ],
      context: w.name,
    };
  }
  if (level === 2) {
    if (rng() < 0.5) {
      // Anzahl der Umdrehungen
      const w = pick(rng, WHEELS.filter((x) => !x.dec));
      const dv = randInt(rng, w.lo, w.hi);
      const s = pick(rng, [{ v: 100, t: "100 m" }, { v: 250, t: "250 m" }, { v: 500, t: "500 m" }, { v: 1000, t: "1 km" }, { v: 2500, t: "2,5 km" }, { v: 50, t: "50 m" }, { v: 400, t: "400 m" }]);
      const n = (s.v * 100) / (PI * dv);
      return {
        intro: [txt(`${w.name} hat einen Durchmesser von ${dv} cm. ${w.pron} rollt ${s.t} weit.`), keyless(wheel({ d: `${dv} cm` }))],
        steps: [st2(`Wie viele Umdrehungen macht ${w.pron === "Es" ? "es" : "sie"}? Runde ${roundWord(0)}.`, [txt("etwa ", rgap(n, 0, { unit: "Umdrehungen", alts: [(s.v * 100) / roundTo(PI * dv, 1), (s.v * 100) / roundTo(PI * dv, 2)], mistakes: [{ value: s.v / (PI * dv), message: "Rechne die Strecke erst in cm um – wie den Durchmesser." }, { value: (s.v * 100) / dv, message: "Du hast durch den Durchmesser geteilt. Pro Umdrehung rollt das Rad einen Umfang weit." }, { value: (s.v * 100) / (2 * PI * dv), message: "Pro Umdrehung rollt das Rad π · d weit, nicht 2 · π · d." }] }))],
          `Wie lang ist der Weg einer Umdrehung bei d = ${dv} cm?`, `${s.t} sind ${fmt(s.v * 100)} cm. Wie oft passt der Umfang π · ${dv} cm in diese Strecke?`, `u = π · ${dv} cm; ${s.t} = ${fmt(s.v * 100)} cm; ${fmt(s.v * 100)} cm : (π · ${dv} cm) ≈ ${fx(n, 0)}`,
          [W("Eine Umdrehung", "Der Weg pro Umdrehung ist der Umfang.", [`u = π · ${dv} cm`]), W("Einheit", "Strecke in cm.", [`${s.t} = ${fmt(s.v * 100)} cm`]), W("Anzahl", "Strecke durch Umfang teilen – in einem Zug in den Taschenrechner.", [`${fmt(s.v * 100)} cm : (π · ${dv} cm) ≈ ${fx(n, 0)}`])])],
        context: w.name,
      };
    }
    // Laufbahn aus Rechteck und zwei Halbkreisen
    const track = pick(rng, [
      { name: "Die Laufbahn eines Sportplatzes", a: [80, 90], d: [60, 76], ctx: "Laufbahn" },
      { name: "Eine Kartbahn", a: [40, 70], d: [20, 30], ctx: "Kartbahn" },
      { name: "Eine Eisbahn", a: [30, 45], d: [18, 26], ctx: "Eisbahn" },
      { name: "Ein Rundweg im Park", a: [60, 120], d: [30, 50], ctx: "Park" },
      { name: "Eine Pferderennbahn", a: [300, 450], d: [150, 220], ctx: "Pferderennbahn" },
      { name: "Eine Spielzeug-Autorennbahn", a: [1.2, 2.4], d: [0.6, 0.9], ctx: "Autorennbahn" },
    ]);
    const dec = track.a[0] < 5;
    const a = dec ? decIn(rng, track.a[0], track.a[1], 1) : randInt(rng, track.a[0], track.a[1]);
    const dd = dec ? decIn(rng, track.d[0], track.d[1], 2) : randInt(rng, track.d[0], track.d[1]);
    const L = 2 * a + PI * dd;
    const w = 7, h = clean((7 * dd) / (a + dd) > 3 ? 3 : (7 * dd) / (a + dd) * 1.3);
    const hh = Math.max(2.2, Math.min(3.2, h));
    const lx = 6.5;
    const figItems: FigureItem[] = [
      { k: "segment", from: [0, 0], to: [lx, 0], label: `${u(a, "m")}` },
      { k: "segment", from: [0, 2 * hh], to: [lx, 2 * hh] },
      { k: "arc", center: [lx, hh], r: hh, from: -90, to: 90 },
      { k: "arc", center: [0, hh], r: hh, from: 90, to: 270 },
      { k: "segment", from: [lx, 0], to: [lx, 2 * hh], dashed: true, color: "muted" },
      // Maß des Kurvendurchmessers neben die gestrichelte Linie ins Innere des Halbkreises (nicht auf eine Linie)
      { k: "text", at: [lx + hh * 0.5, hh], text: u(dd, "m") },
    ];
    void w;
    return {
      intro: [txt(`${track.name} besteht aus zwei geraden Stücken und zwei Halbkreisen (Maße siehe Skizze, nicht maßstäblich).`), fitFig(figItems)],
      steps: [st2(`Wie lang ist eine Runde? Runde ${roundWord(1)}.`, [txt("Runde ≈ ", rgap(L, 1, { unit: "m", mistakes: [{ value: 2 * a + 2 * PI * dd, message: "Zwei Halbkreise sind zusammen ein Kreis – mit u = π · d." }, { value: a + PI * dd, message: "Es gibt zwei gerade Stücke." }, { value: 2 * a + (PI * dd) / 2, message: "Zwei Halbkreise ergeben einen ganzen Kreisumfang." }, { value: 2 * a + 2 * dd, message: "Die Kurven sind Halbkreise, nicht gerade Strecken." }] }))],
        `Die beiden Halbkreise haben zusammen den Durchmesser ${u(dd, "m")}. Welchen Umfang ergeben sie?`, `Die zwei geraden Stücke sind zusammen 2 · ${u(a, "m")} = ${u(2 * a, "m")}. Was kommt für die beiden Halbkreise dazu?`, `2 · ${u(a, "m")} + π · ${u(dd, "m")} ≈ ${ux(L, 1, "m")}`,
        [W("Geraden", "Zwei gerade Stücke.", [`2 · ${u(a, "m")} = ${u(2 * a, "m")}`]), W("Kurven", "Zwei Halbkreise = ein Kreis mit d = " + u(dd, "m") + ".", [`π · ${u(dd, "m")} ≈ ${ux(PI * dd, 2, "m")}`]), W("Summe", "Addieren und runden.", [`≈ ${ux(L, 1, "m")}`])])],
      context: track.ctx,
    };
  }
  // Stufe 3: Geschwindigkeit aus Umdrehungen
  type C3 = { name: string; subj: string; q: string; dLabel: string; d: [number, number]; cm: boolean; rpm?: [number, number]; step?: number; T?: number[]; out: "km/h" | "m/s"; ctx: string };
  const c = pick(rng, [
    { name: "Ein Fahrrad", subj: "Das Vorderrad eines Fahrrads", q: "Wie schnell fährt das Fahrrad", dLabel: "einen Durchmesser", d: [0.62, 0.72], cm: true, rpm: [120, 220], step: 10, out: "km/h", ctx: "Fahrrad" },
    { name: "Ein Tretroller", subj: "Das Rad eines Tretrollers", q: "Wie schnell fährt der Roller", dLabel: "einen Durchmesser", d: [0.16, 0.2], cm: true, rpm: [300, 500], step: 10, out: "km/h", ctx: "Tretroller" },
    { name: "Eine Waschmaschine", subj: "Die Trommel einer Waschmaschine", q: "Wie schnell bewegt sich ein Punkt an der Trommelwand", dLabel: "einen Durchmesser", d: [0.45, 0.5], cm: true, rpm: [800, 1400], step: 100, out: "km/h", ctx: "Waschmaschine" },
    { name: "Ein Riesenrad", subj: "Ein Riesenrad", q: "Wie schnell bewegt sich eine Gondel am Rand", dLabel: "einen Durchmesser", d: [30, 60], cm: false, T: [5, 6, 8, 10, 12, 15, 20], out: "m/s", ctx: "Riesenrad" },
    { name: "Ein Windrad", subj: "Ein Windrad", q: "Wie schnell bewegt sich die Spitze eines Rotorblatts", dLabel: "einen Rotordurchmesser", d: [80, 130], cm: false, rpm: [8, 12], step: 1, out: "km/h", ctx: "Windrad" },
    { name: "Ein Kinderkarussell", subj: "Ein Kinderkarussell", q: "Wie schnell bewegt sich ein Sitz am Rand", dLabel: "einen Durchmesser", d: [6, 10], cm: false, rpm: [4, 8], step: 1, out: "km/h", ctx: "Karussell" },
    { name: "Ein Hamsterrad", subj: "Ein Hamsterrad", q: "Wie schnell läuft der Hamster", dLabel: "einen Durchmesser", d: [0.2, 0.3], cm: true, rpm: [40, 90], step: 5, out: "km/h", ctx: "Hamster" },
  ] as C3[]);
  const dm = c.cm ? randInt(rng, Math.round(c.d[0] * 100), Math.round(c.d[1] * 100)) / 100 : randInt(rng, c.d[0], c.d[1]);
  const dText = c.cm ? `${fmt(Math.round(dm * 100))} cm` : `${fmt(dm)} m`;
  const U = PI * dm; // m pro Umdrehung
  if (c.T) {
    const T = pick(rng, c.T);
    const v = U / (T * 60);
    return {
      intro: [txt(`${c.subj} hat ${c.dLabel} von ${dText}. Für eine Umdrehung braucht es ${T} Minuten.`), umfangSachFig(c.ctx, dText)],
      steps: [st2(`${c.q}? Gib v in m/s an und runde ${roundWord(2)}.`, [txt("v ≈ ", rgap(v, 2, {
        unit: "m/s",
        alts: [roundTo(U, 1) / (T * 60), roundTo(U, 2) / (T * 60)],
        mistakes: [{ value: v * 2, message: "Mit dem Durchmesser gilt u = π · d, nicht 2 · π · d." }, { value: U / T, message: "Das ist m pro Minute. Eine Minute hat 60 Sekunden." }, { value: v * 3.6, message: "Das ist km/h. Gefragt ist m/s." }, { value: U / T / 3600, message: "Eine Minute hat 60 Sekunden, nicht 3600." }],
        pi314: (3.14 * dm) / (T * 60),
      }))], `Bei ${dText} Durchmesser: Wie weit kommt eine Gondel in einer Umdrehung? Wie viele Sekunden sind ${T} Minuten?`, `Eine Umdrehung ist π · ${dText} ≈ ${ux(U, 2, "m")} lang, ${T} Minuten sind ${T * 60} Sekunden. Wie schnell ist das in m/s?`,
      `u = π · ${dText} ≈ ${ux(U, 2, "m")}; t = ${T} min = ${T} · 60 s = ${T * 60} s; v = u : t ≈ ${fx(v, 2)} m/s`,
      [W("Eine Umdrehung", "Weg = Umfang.", [`u = π · ${fmt(dm)} m ≈ ${ux(U, 2, "m")}`]), W("Zeit", "Minuten in Sekunden.", [`t = ${T} min = ${T} · 60 s = ${T * 60} s`]), W("Geschwindigkeit", "Weg durch Zeit, ungerundet rechnen.", [`π · ${fmt(dm)} m : ${T * 60} s ≈ ${fx(v, 2)} m/s`])])],
      context: c.ctx,
    };
  }
  const step = c.step ?? 1;
  const rpm = randInt(rng, Math.round(c.rpm![0] / step), Math.round(c.rpm![1] / step)) * step;
  const perMin = U * rpm; // m pro Minute
  const v = (perMin * 60) / 1000;
  const who = c.subj.startsWith("Die ") ? "Sie" : "Es";
  return {
    intro: [txt(`${c.subj} hat ${c.dLabel} von ${dText}. ${who} dreht sich ${fmt(rpm)}-mal pro Minute.`), umfangSachFig(c.ctx, dText)],
    steps: [st2(`${c.q} in km/h? Runde ${roundWord(1)}.`, [txt("v ≈ ", rgap(v, 1, {
      unit: "km/h",
      alts: [(roundTo(U, 2) * rpm * 60) / 1000, (roundTo(U, 3) * rpm * 60) / 1000],
      mistakes: [
        { value: v * 2, message: "Mit dem Durchmesser gilt u = π · d, nicht 2 · π · d." },
        { value: perMin / 1000, message: "Das ist km pro Minute. Eine Stunde hat 60 Minuten." },
        { value: perMin * 60, message: "Das ist m pro Stunde. Rechne noch in km um." },
        { value: perMin / 60, message: "Das ist m pro Sekunde. Gefragt ist km/h." },
      ],
      pi314: (3.14 * dm * rpm * 60) / 1000,
    }))], `Bei ${dText}: Wie weit kommt ein Randpunkt in einer Umdrehung, wie weit in ${fmt(rpm)} Umdrehungen?`, `Eine Umdrehung ist π · ${dText} ≈ ${ux(U, 2, "m")} lang. Rechne damit ${fmt(rpm)} Umdrehungen pro Minute in km/h um.`,
    `u = π · ${dText} ≈ ${ux(U, 2, "m")}; pro Minute: ${fmt(rpm)} · u ≈ ${ux(perMin, 2, "m")}; pro Stunde: · 60 ≈ ${ux(perMin * 60, 0, "m")}; in km: : 1000 → v ≈ ${fx(v, 1)} km/h`,
    [W("Eine Umdrehung", "Weg = Umfang.", [`u = π · ${fmt(dm)} m`]), W("Pro Minute", "Mal Anzahl der Umdrehungen pro Minute.", [`π · ${fmt(dm)} m · ${fmt(rpm)} ≈ ${ux(perMin, 2, "m")}`]),
      W("Pro Stunde", "Mal 60, dann in km – ohne Zwischenrunden.", [`v = π · ${fmt(dm)} m · ${fmt(rpm)} · 60 : 1000 ≈ ${fx(v, 1)} km/h`])])],
    context: c.ctx,
  };
}

// kreisumfang-boegen -------------------------------------------------------------

/** Halbkreisbögen auf einer Grundlinie: Durchmesser (Kästchen) nacheinander, abwechselnd oben/unten (wave) oder alle oben */
function semicircleRow(ds: number[], wave: boolean, labels: string[]): FigureItem[] {
  const items: FigureItem[] = [];
  let x = 0;
  ds.forEach((dk, i) => {
    const r = dk / 2;
    const up = !wave || i % 2 === 0;
    items.push({ k: "arc", center: [x + r, 0], r, from: up ? 0 : 180, to: up ? 180 : 360, color: "accent" });
    items.push({ k: "segment", from: [x, 0], to: [x + dk, 0], dashed: true, color: "muted", label: labels[i] });
    x += dk;
  });
  items.push({ k: "point", at: [0, 0] }, { k: "point", at: [x, 0] });
  return items;
}

function umfangBoegen(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "m", "cm", "mm"]);
  if (level === 3) {
    const n = randInt(rng, 3, 7);
    const s = pick(rng, [0.5, 1, 2, 1.5, 2.5, 3, 5, 10, 4]);
    const sx = pick(rng, [1, -1]), up = pick(rng, [true, false]);
    const sUnit = s >= 4 ? "mm" : "cm";
    const items: FigureItem[] = [];
    for (let k = 1; k <= n; k++) {
      const c: Pt = [k % 2 === 1 ? 0 : sx, 0];
      const top = (k % 2 === 1) === up;
      items.push({ k: "arc", center: c, r: k, from: top ? 0 : 180, to: top ? 180 : 360, color: "accent" });
    }
    items.push({ k: "point", at: [0, 0] }, { k: "point", at: [sx, 0] });
    const sum = (n * (n + 1)) / 2;
    const L = PI * s * sum;
    const d = sUnit === "mm" ? 0 : 1;
    return {
      intro: [txt(`Die Spirale besteht aus ${n} Halbkreisen. Ihre Mittelpunkte sind abwechselnd die beiden markierten Punkte. 1 Kästchen entspricht ${u(s, sUnit)}.`), fitFig(items, { grid: true, margin: 1 })],
      steps: [st2(`Berechne die Länge der Spirale. Runde ${roundWord(d)}.`, [txt("Länge ≈ ", rgap(L, d, { unit: sUnit, mistakes: [{ value: 2 * L, message: "Das sind ganze Kreise. Jeder Bogen ist nur ein Halbkreis: π · r." }, { value: PI * sum, message: "Du hast mit Kästchen gerechnet. Rechne mit dem Maßstab um." }, { value: PI * s * (sum - n), message: "Der größte Halbkreis fehlt." }, { value: PI * s * (sum - 1), message: "Der kleinste Halbkreis fehlt." }, { value: (PI * s * sum) / 2, message: "Ein Halbkreis mit Radius r ist π · r lang, nicht π · r : 2." }] }))],
        `Der größte Halbkreis hat r = ${n} Kästchen, 1 Kästchen entspricht ${u(s, sUnit)}. Welche Radien haben die anderen?`, `Die Radien sind 1 bis ${n} Kästchen, zusammen ${sum} Kästchen. Was ergibt π · ${u(s, sUnit)} · ${sum}?`,
        `Radien 1 bis ${n} Kästchen: π · ${u(s, sUnit)} · (1 + … + ${n}) = π · ${u(s, sUnit)} · ${sum} ≈ ${ux(L, d, sUnit)}`,
        [W("Radien", `Die Halbkreise haben die Radien 1, 2, …, ${n} Kästchen.`, [`1 + 2 + … + ${n} = ${sum}`]), W("Ein Halbkreis", "Halber Umfang: π · r."), W("Summe", "Alle Bögen zusammen.", [`π · ${sum} · ${u(s, sUnit)} ≈ ${ux(L, d, sUnit)}`])])],
    };
  }
  const count = level === 1 ? 2 : randInt(rng, 3, 4);
  let ds: number[];
  for (;;) {
    ds = Array.from({ length: count }, () => randInt(rng, 2, 5));
    if (level === 1 || new Set(ds).size >= 2) break;
  }
  const scale = pick(rng, unit === "m" ? [0.5, 1, 2] : unit === "mm" ? [5, 10] : [1, 0.5, 2]);
  const real = ds.map((k) => clean(k * scale));
  const wave = level === 2 || rng() < 0.5;
  const fig = fitFig(semicircleRow(ds, wave, real.map((v) => u(v, unit))));
  const sumD = real.reduce((a, b) => a + b, 0);
  const L = (PI * sumD) / 2;
  const d = unit === "mm" ? 0 : 1;
  return {
    intro: [txt(level === 1 ? "Die Linie besteht aus zwei Halbkreisbögen. Die Durchmesser stehen an den gestrichelten Strecken." : `Die Wellenlinie besteht aus ${count} Halbkreisbögen. Die Durchmesser stehen an den gestrichelten Strecken.`), fig],
    steps: [st2(`Berechne die Länge der ${level === 1 ? "Linie" : "Wellenlinie"}. Runde ${roundWord(d)}.`, [txt("Länge ≈ ", rgap(L, d, { unit, mistakes: [{ value: PI * sumD, message: "Das wären ganze Kreise. Jeder Bogen ist ein Halbkreis." }, { value: sumD, message: "Das ist die Länge der geraden Grundlinie. Die Bögen sind länger." }, { value: (PI * sumD) / 4, message: "Ein Halbkreis mit Durchmesser d ist π · d : 2 lang – du hast noch einmal halbiert." }] }))],
      `Nimm den ersten Durchmesser ${u(real[0], unit)}. Wie lang ist der Halbkreisbogen dazu?`, `Der erste Bogen ist π · ${u(real[0], unit)} : 2 ≈ ${ux((PI * real[0]) / 2, d, unit)} lang. Addiere die Bögen der übrigen Durchmesser.`,
      `${real.map((v) => `π · ${u(v, unit)} : 2`).join(" + ")} = π · ${u(sumD, unit)} : 2 ≈ ${ux(L, d, unit)}`,
      [W("Ein Bogen", "Halber Kreisumfang.", ["b = π · d : 2"]), W("Alle Bögen", "Die Durchmesser addieren, dann π · Summe : 2.", [`π · (${real.map((v) => u(v, unit)).join(" + ")}) : 2 ≈ ${ux(L, d, unit)}`])])],
  };
}

// kreisumfang-fehler -------------------------------------------------------------

function umfangFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, KIDS);
  const right = rng() < 0.42;
  if (level === 1) {
    const unit = pick(rng, ["cm", "m", "mm"]);
    const r = niceR(rng, 2, 30);
    const giveD = rng() < 0.4;
    const U = 2 * PI * r;
    const d = placesFor(U);
    type K = "ok" | "pir" | "pir2" | "2pid";
    const kind: K = right ? "ok" : giveD ? pick(rng, ["2pid", "pir"] as K[]) : pick(rng, ["pir", "pir2"] as K[]);
    const shown = kind === "ok" ? U : kind === "pir" ? PI * r : kind === "pir2" ? PI * r * r : 4 * PI * r;
    const formula = kind === "ok" ? (giveD ? `u = π · ${u(2 * r, unit)}` : `u = 2 · π · ${u(r, unit)}`)
      : kind === "pir" ? `u = π · ${u(r, unit)}` : kind === "pir2" ? `u = π · (${u(r, unit)})²` : `u = 2 · π · ${u(2 * r, unit)}`;
    const why = kind === "pir" ? "π · r ist nur der halbe Umfang." : kind === "pir2" ? "$\\pi \\cdot r^2$ ist die Flächenformel, keine Umfangsformel." : kind === "2pid" ? "Mit dem Durchmesser gilt u = π · d – 2 · π · d ist doppelt so lang." : "";
    return {
      intro: [txt(`Ein Kreis hat ${giveD ? `den Durchmesser d = ${u(2 * r, unit)}` : `den Radius r = ${u(r, unit)}`}. ${name} rechnet: ${formula} ≈ ${ux(shown, d, unit)}${kind === "pir2" ? "²" : ""}.`)],
      steps: checkPair(rng, right, right ? "Setze selbst ein: Passt die Formel zur gegebenen Größe?" : why,
        `Gegeben ist ${giveD ? `d = ${u(2 * r, unit)}` : `r = ${u(r, unit)}`}. Welche Formel passt zu dieser Größe?`, right ? "Die Rechnung stimmt." : `Falsch: ${why}`,
        [W("Formeln", "u = π · d = 2 · π · r."), W("Vergleich", right ? "Die passende Formel wurde benutzt." : why)],
        st(`Berechne den Umfang richtig. Runde ${roundWord(d)}.`, [txt("u ≈ ", rgap(U, d, { unit, mistakes: [{ value: PI * r, message: "Das ist nur der halbe Umfang (π · r)." }, { value: PI * r * r, message: "Das ist die Flächenformel." }, { value: 4 * PI * r, message: "Mit dem Durchmesser gilt u = π · d, nicht 2 · π · d." }], pi314: 2 * 3.14 * r }))],
          `Setze ${giveD ? `d = ${u(2 * r, unit)}` : `r = ${u(r, unit)}`} in die passende Formel ein.`, `u = ${giveD ? `π · ${u(2 * r, unit)}` : `2 · π · ${u(r, unit)}`} ≈ ${ux(U, d, unit)}`,
          [W("Formel", giveD ? "Mit dem Durchmesser." : "Mit dem Radius.", [giveD ? "u = π · d" : "u = 2 · π · r"]), W("Rechnen", "Einsetzen und runden.", [`u ≈ ${ux(U, d, unit)}`])])),
    };
  }
  if (level === 2) {
    const bodies = [
      { intro: "Die Erde hat am Äquator den Radius r ≈ 6378 km.", what: "einmal um die Erde entlang des Äquators", r: 6378, unit: "km" },
      { intro: "Der Mond hat den Radius r ≈ 1737 km.", what: "einmal um den Mond entlang seines Äquators", r: 1737, unit: "km" },
      { intro: "Der Mars hat den Radius r ≈ 3390 km.", what: "einmal um den Mars entlang seines Äquators", r: 3390, unit: "km" },
      { intro: "Die Venus hat den Radius r ≈ 6052 km.", what: "einmal um die Venus entlang ihres Äquators", r: 6052, unit: "km" },
      { intro: "Der Merkur hat den Radius r ≈ 2440 km.", what: "einmal um den Merkur entlang seines Äquators", r: 2440, unit: "km" },
    ];
    const local = [
      { t: "Ein runder See", what: "einmal am Ufer entlang um den See", unit: "km", lo: 0.8, hi: 3.5, dec: 1 },
      { t: "Eine kreisrunde Insel", what: "einmal am Strand entlang um die Insel", unit: "km", lo: 1.5, hi: 6, dec: 1 },
      { t: "Ein Kreisverkehr", what: "einmal auf der Fahrbahnmitte um den Kreisverkehr", unit: "m", lo: 15, hi: 40, dec: 0 },
      { t: "Eine Zirkusmanege", what: "einmal am Rand um die Manege", unit: "m", lo: 5, hi: 7, dec: 1 },
      { t: "Ein runder Platz", what: "einmal am Rand um den Platz", unit: "m", lo: 20, hi: 60, dec: 0 },
      { t: "Ein kreisrunder Wald", what: "einmal am Waldrand entlang", unit: "km", lo: 1, hi: 4, dec: 1 },
    ];
    let intro: string, what: string, r: number, unit: string, ctx: string;
    if (rng() < 0.35) {
      const b = pick(rng, bodies);
      intro = b.intro; what = b.what; r = b.r; unit = b.unit; ctx = b.what;
    } else {
      const l = pick(rng, local);
      r = l.dec ? decIn(rng, l.lo, l.hi, 1) : randInt(rng, l.lo, l.hi);
      intro = `${l.t} hat den Radius r = ${u(r, l.unit)}.`; what = l.what; unit = l.unit; ctx = l.t;
    }
    const U = 2 * PI * r;
    const dd = placesFor(U) === 2 ? 1 : placesFor(U);
    const kind = right ? "ok" : pick(rng, ["2r", "pir"]);
    const shown = kind === "ok" ? U : kind === "2r" ? 2 * r : PI * r;
    const shownText = kind === "ok" ? `2 · π · ${u(r, unit)} ≈ ${ux(shown, dd, unit)}` : kind === "2r" ? `2 · ${u(r, unit)} = ${u(shown, unit)}` : `π · ${u(r, unit)} ≈ ${ux(shown, dd, unit)}`;
    const why = kind === "2r" ? "2 · r ist der Durchmesser – eine Strecke quer hindurch, nicht der Weg außen herum." : "π · r ist nur der halbe Weg.";
    return {
      intro: [txt(`${intro} ${name} berechnet den Weg ${what}: ${shownText}.`), keyless(circleScene({ r: u(r, unit), edge: true, edgeLabel: "Weg" }))],
      steps: checkPair(rng, right, right ? "Setze selbst ein: u = 2 · π · r." : why,
        `Was beschreibt der Weg außen herum bei r = ${u(r, unit)}: eine Linie um den Kreis oder eine Strecke durch die Mitte?`, right ? "Die Rechnung stimmt." : `Falsch: ${why}`,
        [W("Weg außen herum", "Das ist der Umfang u = 2 · π · r."), W("Vergleich", right ? "Die Rechnung passt." : why)],
        st(`Berechne den Weg richtig. Runde ${roundWord(dd)}.`, [txt("u ≈ ", rgap(U, dd, { unit, mistakes: [{ value: 2 * r, message: "Das ist der Durchmesser." }, { value: PI * r, message: "Das ist der halbe Umfang." }], pi314: 2 * 3.14 * r }))],
          `Mit r = ${u(r, unit)}: Welche Formel gibt den Weg außen herum?`, `u = 2 · π · ${u(r, unit)} ≈ ${ux(U, dd, unit)}`,
          [W("Formel", "Weg außen herum = Umfang.", ["u = 2 · π · r"]), W("Rechnen", "Einsetzen und runden.", [`u ≈ ${ux(U, dd, unit)}`])])),
      context: ctx,
    };
  }
  // Stufe 3: Schnur/Leine = Radius, mit Durchmesser verwechselt
  const c = pick(rng, [
    { who: "Ein Pferd läuft an einer Longe im Kreis", subj: "Die Longe", gen: "der Longe", label: "Longe", lo: 6, hi: 12, unit: "m", ctx: "Longe" },
    { who: "Eine Ziege ist an einem Pflock angebunden und läuft an der straffen Leine im Kreis", subj: "Die Leine", gen: "der Leine", label: "Leine", lo: 3, hi: 8, unit: "m", ctx: "Ziege" },
    { who: "Ein Kind schleudert einen Ball an einer Schnur im Kreis", subj: "Die Schnur", gen: "der Schnur", label: "Schnur", lo: 0.8, hi: 1.6, unit: "m", dec: true, ctx: "Ball" },
    { who: "Ein Modellflugzeug fliegt an einer Fesselleine im Kreis", subj: "Die Leine", gen: "der Leine", label: "Leine", lo: 12, hi: 20, unit: "m", ctx: "Modellflug" },
    { who: "Die Spitze des Minutenzeigers einer Turmuhr läuft in einer Stunde einmal im Kreis", subj: "Der Minutenzeiger", gen: "des Minutenzeigers", label: "Zeigerlänge", lo: 1.2, hi: 2.4, unit: "m", dec: true, ctx: "Turmuhr" },
    { who: "Ein Hund läuft an einer gespannten Leine um einen Pfahl", subj: "Die Leine", gen: "der Leine", label: "Leine", lo: 2, hi: 6, unit: "m", ctx: "Hund" },
  ]);
  const len = c.dec ? decIn(rng, c.lo, c.hi, 1) : randInt(rng, c.lo, c.hi);
  const back = rng() < 0.5;
  if (!back) {
    const U = 2 * PI * len;
    const shown = right ? U : PI * len;
    const why = `${c.subj} reicht vom Mittelpunkt bis zum Kreis – das ist der Radius, nicht der Durchmesser.`;
    return {
      intro: [txt(`${c.who}. ${c.subj} ist ${u(len, c.unit)} lang. ${name} rechnet den Weg für eine Runde aus: ${right ? `2 · π · ${u(len, c.unit)}` : `π · ${u(len, c.unit)}`} ≈ ${ux(shown, 1, c.unit)}.`), keyless(circleScene({ r: c.label, edge: true, edgeLabel: "eine Runde" }))],
      steps: checkPair(rng, right, right ? "Ist die Länge der Radius oder der Durchmesser des Kreises?" : why,
        `Bei ${c.label} = ${u(len, c.unit)}: Wo liegt der Mittelpunkt, wo der Kreis?`, right ? "Die Rechnung stimmt." : `Falsch: ${why}`,
        [W("Skizze", `Die Länge ${c.gen} ist der Radius: r = ${u(len, c.unit)}.`), W("Formel", "u = 2 · π · r.")],
        st(`Berechne den Weg für eine Runde richtig. Runde ${roundWord(1)}.`, [txt("u ≈ ", rgap(U, 1, { unit: c.unit, mistakes: [{ value: PI * len, message: "Du hast die Länge als Durchmesser benutzt. Sie ist der Radius." }, { value: 4 * PI * len, message: "Die Länge ist schon der Radius – nicht noch einmal verdoppeln." }], pi314: 2 * 3.14 * len }))],
          `Die ${c.label} ist ${u(len, c.unit)} lang. Welche Formel nutzt sie als Radius?`, `u = 2 · π · ${u(len, c.unit)} ≈ ${ux(U, 1, c.unit)}`,
          [W("Radius", `r = ${u(len, c.unit)}`), W("Umfang", "Einsetzen und runden.", [`u = 2 · π · ${u(len, c.unit)} ≈ ${ux(U, 1, c.unit)}`])])),
      context: c.ctx,
    };
  }
  const U = clean(roundTo(2 * PI * len, 1));
  const r = U / (2 * PI);
  const shown = right ? r : U / PI;
  const why = `u : π ergibt den Durchmesser. Die Länge ${c.gen} ist aber der Radius.`;
  return {
    intro: [txt(`${c.who}. Für eine Runde ist der Weg ${u(U, c.unit)} lang. ${name} berechnet die Länge ${c.gen}: ${u(U, c.unit)} : ${right ? "(2 · π)" : "π"} ≈ ${ux(shown, 2, c.unit)}.`), keyless(circleScene({ r: c.label, edge: true, edgeLabel: "eine Runde" }))],
    steps: checkPair(rng, right, right ? "Ist die gesuchte Länge der Radius oder der Durchmesser?" : why,
      `Der Weg ist ${u(U, c.unit)}. Führt Teilen durch π zum Radius oder nur zum Durchmesser?`, right ? "Die Rechnung stimmt." : `Falsch: ${why} Also r = u : (2π).`,
      [W("Skizze", `Die Länge ${c.gen} ist der Radius.`), W("Umstellen", "u = 2 · π · r, also r = u : (2π).")],
      st(`Berechne die Länge ${c.gen} richtig. Runde ${roundWord(2)}.`, [txt(`${c.label} ≈ `, rgap(r, 2, { unit: c.unit, mistakes: [{ value: U / PI, message: "Das ist der Durchmesser. Die Länge ist der Radius." }, { value: U * 2 * PI, message: "Aus dem Umfang bekommst du r durch Teilen durch 2π." }], pi314: U / (2 * 3.14) }))],
        `Der Weg ist ${u(U, c.unit)}. Welche Rechnung macht daraus den Radius?`, `r = ${u(U, c.unit)} : (2π) ≈ ${ux(r, 2, c.unit)}`,
        [W("Formel", "Umfang nach r umstellen.", ["r = u : (2π)"]), W("Rechnen", "Einsetzen und runden.", [`r ≈ ${ux(r, 2, c.unit)}`])])),
    context: c.ctx,
  };
}

function checkPair(rng: Rng, right: boolean, wrongMsg: string, hint: string, expl: string, worked: WorkedLine[], correction: Step): Step[] {
  const node = choiceWith(rng, right ? YESNO[0] : YESNO[1], [{ option: right ? YESNO[1] : YESNO[0], message: wrongMsg }]) as Extract<Content, { t: "choice" }>;
  const no = node.options.indexOf(YESNO[1]);
  // Korrektur nur, wenn „stimmt nicht“ gewählt wurde (bei richtiger Rechnung sonst reines Abschreiben)
  return [st("Prüfe die Rechnung.", [node], hint, expl, worked), { ...correction, showIf: { step: 0, equals: [no] } }];
}

// ===========================================================================
// 4.2 Flächeninhalt eines Kreises

const AREA_MIST = (r: number) => [
  { value: 2 * PI * r, message: "Das ist der Umfang 2 · π · r. Für die Fläche wird r quadriert: π · r²." },
  { value: PI * r, message: "Das r muss noch quadriert werden: A = π · r²." },
  { value: (PI * r) ** 2, message: "Nur r wird quadriert, nicht π: A = π · r²." },
  { value: PI * 4 * r * r, message: "Du hast mit dem Durchmesser gerechnet. In A = π · r² steht der Radius." },
];

// kreisflaeche-schaetzen ---------------------------------------------------------

/**
 * Radien für das Kästchenzählen: je Radius ein eigenes Zählraster, und keine Gitterecke liegt knapp neben dem Bogen
 * (entweder genau darauf oder mindestens 0,08 Kästchen entfernt) – sonst sieht eine Eckberührung aus wie ein Schnitt.
 */
const COUNT_RADII = (() => {
  const seen = new Set<string>();
  const out: number[] = [];
  // Kandidaten: Zehntel- und Viertelschritte von 3 bis 9 Kästchen
  const cands = [...new Set([...Array.from({ length: 61 }, (_, i) => clean(3 + i / 10)), ...Array.from({ length: 25 }, (_, i) => 3 + i / 4)])].sort((x, y) => x - y);
  for (const k of cands) {
    let ok = true, full = 0, part = 0;
    for (let a = 0; a <= Math.ceil(k); a++) for (let b = 0; b <= Math.ceil(k); b++) {
      const dd = Math.abs(Math.hypot(a, b) - k);
      if (dd > 1e-9 && dd < 0.08) ok = false;
    }
    for (let a = 0; a < Math.ceil(k); a++) for (let b = 0; b < Math.ceil(k); b++) {
      if ((a + 1) ** 2 + (b + 1) ** 2 <= k * k) full++;
      else if (a * a + b * b < k * k) part++;
    }
    const key = `${full}|${part}`;
    if (ok && !seen.has(key)) { seen.add(key); out.push(k); }
  }
  return out;
})();

function flaecheSchaetzen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const unit = pick(rng, ["cm", "m", "dm"]);
    const r = niceR(rng, 2, 12);
    const c: Pt = [0, 0];
    const R = 3.2;
    const rot = pick(rng, [0, 45]);
    const outer = ngon(c, R, 4, rot, true);
    const inner = ngon(c, R, 4, rot);
    const fig = fitFig([
      { k: "polygon", points: outer, color: "muted" },
      { k: "circle", center: c, r: R, fill: true },
      { k: "polygon", points: inner, color: "coral" },
      { k: "segment", from: c, to: onCircle(c, R, rot + 20), label: "r" },
      { k: "point", at: c },
    ]);
    const A = PI * r * r;
    return {
      intro: [txt(`Ein Kreis mit r = ${u(r, unit)} liegt zwischen zwei Quadraten: Das äußere berührt den Kreis, die Ecken des inneren liegen auf dem Kreis.`), fig],
      steps: [
        st2("Berechne die Flächeninhalte der beiden Quadrate.", [
          txt("äußeres Quadrat: ", egap(4 * r * r, { unit: unit + "²", mistakes: [{ value: r * r, message: "Die Seite des äußeren Quadrats ist der Durchmesser 2r." }, { value: 2 * r * r, message: "Das ist das innere Quadrat. Das äußere hat die Seite 2r." }] })),
          txt("inneres Quadrat: ", egap(2 * r * r, { unit: unit + "²", mistakes: [{ value: 4 * r * r, message: "Das ist das äußere Quadrat. Beim inneren sind die Diagonalen 2r lang." }, { value: r * r, message: "Das innere Quadrat besteht aus 4 Dreiecken mit den Katheten r: 4 · r · r : 2." }] })),
        ], `Wie hängt die Seite des äußeren Quadrats mit r = ${u(r, unit)} zusammen? Wie zerlegst du das innere Quadrat entlang der Diagonalen?`, `Die Seite des äußeren Quadrats ist 2 · ${u(r, unit)} = ${u(2 * r, unit)}. Was ergibt diese Seite mal sich selbst?`,
        `außen: (2 · ${u(r, unit)})² = ${u(4 * r * r, unit + "²")}; innen: 4 · ${u(r, unit)} · ${u(r, unit)} : 2 = ${u(2 * r * r, unit + "²")}`,
        [W("Außen", "Seite = 2r.", [`(2 · ${u(r, unit)})² = ${u(4 * r * r, unit + "²")}`]), W("Innen", "4 rechtwinklige Dreiecke mit Katheten r.", [`4 · ${u(r, unit)} · ${u(r, unit)} : 2 = ${u(2 * r * r, unit + "²")}`])]),
        st2(`Berechne den Flächeninhalt des Kreises mit A = π · r². Runde ${roundWord(1)}.`, [txt("A ≈ ", rgap(A, 1, { unit: unit + "²", mistakes: AREA_MIST(r), pi314: 3.14 * r * r }))],
          `Nimm r = ${u(r, unit)} und schätze π mit 3. Liegt π · r² dann zwischen 2 · r² und 4 · r²?`, `Zuerst r²: ${usq(r, unit)} = ${u(r * r, unit + "²")}. Was ergibt dieser Wert mal π?`, `A = π · (${u(r, unit)})² ≈ ${ux(A, 1, unit + "²")} – zwischen ${u(2 * r * r, unit + "²")} und ${u(4 * r * r, unit + "²")}, etwa 3 · r².`,
          [W("Formel", "A = π · r² ≈ 3,14 · r²."), W("Einschachteln", "$2 \\cdot r^2 < A < 4 \\cdot r^2$ – π liegt zwischen 2 und 4.", [`${u(2 * r * r, unit + "²")} < ${ux(A, 1, unit + "²")} < ${u(4 * r * r, unit + "²")}`])]),
      ],
    };
  }
  if (level === 2) {
    const k = pick(rng, COUNT_RADII);
    const quad = randInt(rng, 0, 3);
    const c0 = pick(rng, [
      { t: "Ein rundes Beet", len: "m", s: [0.5] }, { t: "Ein runder Teich", len: "m", s: [1, 2] }, { t: "Ein runder Tisch", len: "cm", s: [10] },
      { t: "Eine Zirkusmanege", len: "m", s: [1] }, { t: "Ein Brunnen", len: "m", s: [0.5] }, { t: "Eine Wanduhr", len: "cm", s: [2, 3] },
    ]);
    const sc = pick(rng, c0.s);
    const cell = clean(sc * sc);
    const ctx = { t: c0.t, unit: c0.len + "²" };
    let full = 0, part = 0;
    for (let i = 0; i < Math.ceil(k); i++) for (let j = 0; j < Math.ceil(k); j++) {
      if ((i + 1) ** 2 + (j + 1) ** 2 <= k * k) full++;
      else if (i * i + j * j < k * k) part++;
    }
    const c: Pt = [0, 0];
    const from = quad * 90;
    const items: FigureItem[] = [
      { k: "polygon", points: [c, ...arcPts(c, k, from, 90)], fill: true },
      { k: "arc", center: c, r: k, from, to: from + 90, color: "accent" },
      { k: "point", at: c, label: "M" },
    ];
    const fig = fitFig(items, { grid: true, margin: 1 });
    const rr = clean(k * sc);
    const A = PI * rr * rr;
    return {
      intro: [txt(`${ctx.t} ist auf Karopapier gezeichnet – hier ein Viertel davon. Eine Kästchenseite entspricht ${u(sc, c0.len)}, ein Kästchen also ${u(cell, ctx.unit)}. Der Radius ist ${fmt(k)} Kästchen lang.`), fig],
      steps: [
        st("Zähle im Viertelkreis.", [
          txt("Kästchen ganz im Viertelkreis: ", egap(full, { mistakes: [{ value: full + part, message: "Hier zählen nur Kästchen, die vollständig innen liegen." }] })),
          txt("Kästchen, die der Bogen schneidet: ", egap(part, { mistakes: [{ value: full + part, message: "Zähle nur die Kästchen, durch die der Bogen läuft." }] })),
        ], `Der Radius ist ${fmt(k)} Kästchen lang. Zähle zeilenweise von M nach außen.`, `ganz innen: ${full}; vom Bogen geschnitten: ${part}`,
        [W("Ganz innen", "Kästchen, die vollständig im Viertelkreis liegen.", [`${full}`]), W("Am Rand", "Kästchen, durch die der Bogen läuft.", [`${part}`])]),
        st2("Schachtle den Flächeninhalt des ganzen Kreises ein.", [txt(egap(clean(4 * full * cell), { mistakes: [{ value: full * cell, message: "Das ist nur ein Viertel – der ganze Kreis hat vier davon." }, ...(cell !== 1 ? [{ value: 4 * full, message: `Das sind Kästchen. Ein Kästchen entspricht ${u(cell, ctx.unit)}.` }] : [])] }), ` ${ctx.unit} < A < `, egap(clean(4 * (full + part) * cell), { mistakes: [{ value: (full + part) * cell, message: "Das ist nur ein Viertel – der ganze Kreis hat vier davon." }, { value: 4 * part * cell, message: "Obere Schranke: alle Kästchen, die innen liegen oder geschnitten werden." }, ...(cell !== 1 ? [{ value: 4 * (full + part), message: `Das sind Kästchen. Ein Kästchen entspricht ${u(cell, ctx.unit)}.` }] : [])] }), ` ${ctx.unit}`)],
          `Der Radius ist ${fmt(k)} Kästchen, ein Kästchen hat die Fläche ${u(cell, ctx.unit)}. Wie kommst du vom Viertel auf den ganzen Kreis?`, cell === 1 ? `Im Viertel liegen ${full} ganze Kästchen, im ganzen Kreis also viermal so viele. Wie viele Kästchen sind das?` : `Im Viertel liegen ${full} ganze Kästchen, im ganzen Kreis sind es 4 · ${full} = ${4 * full}. Was ergibt diese Zahl mal ${u(cell, ctx.unit)}?`, `4 · ${full} = ${4 * full} und 4 · ${full + part} = ${4 * (full + part)} Kästchen; mal ${u(cell, ctx.unit)} gibt ${u(clean(4 * full * cell), ctx.unit)} und ${u(clean(4 * (full + part) * cell), ctx.unit)}`,
          [W("Unten", "Nur die ganzen Kästchen, mal 4, mal Kästchenfläche.", [`4 · ${full} · ${u(cell, ctx.unit)} = ${u(clean(4 * full * cell), ctx.unit)}`]), W("Oben", "Ganze und angeschnittene Kästchen, mal 4, mal Kästchenfläche.", [`4 · (${full} + ${part}) · ${u(cell, ctx.unit)} = ${u(clean(4 * (full + part) * cell), ctx.unit)}`])]),
        st2(`Vergleiche mit der Formel A = π · r². Runde ${roundWord(placesFor(A))}.`, [txt("A ≈ ", rgap(A, placesFor(A), { unit: ctx.unit, mistakes: [{ value: 2 * PI * rr, message: "Das ist der Umfang." }, { value: (PI * rr * rr) / 4, message: "Das ist nur der Viertelkreis." }, ...(sc !== 1 ? [{ value: PI * k * k, message: `Das ist die Fläche in Kästchen. Der Radius ist ${u(rr, c0.len)}.` }] : [])], pi314: 3.14 * rr * rr }))],
          `Eine Kästchenseite entspricht ${u(sc, c0.len)}. Welchen Radius in ${c0.len} setzt du in A = π · r² ein?`, `Der Radius ist ${fmt(k)} Kästchen, ein Kästchen ist ${u(sc, c0.len)}, also r = ${u(rr, c0.len)}. Was ergibt π · r²?`, `r = ${u(rr, c0.len)}; A = π · (${u(rr, c0.len)})² ≈ ${fx(A, placesFor(A))} ${ctx.unit} – liegt zwischen den Schranken.`,
          [W("Radius", "Kästchen mal Kästchenseite.", [`r = ${fmt(k)} · ${u(sc, c0.len)} = ${u(rr, c0.len)}`]), W("Formel", "r einsetzen.", [`A = π · (${u(rr, c0.len)})² ≈ ${fx(A, placesFor(A))} ${ctx.unit}`]), W("Vergleich", "Der Wert liegt zwischen den Schranken, etwa in der Mitte.")]),
      ],
      context: ctx.t,
    };
  }
  // Stufe 3: einbeschriebenes Sechseck als untere Schranke
  const unit = pick(rng, ["cm", "m", "dm"]);
  const r = niceR(rng, 2, 14);
  const h = (Math.sqrt(3) / 2) * r;
  const A6 = 6 * (r * h) / 2;
  const c: Pt = [0, 0];
  const hex = ngon(c, 3.2, 6, pick(rng, [0, 30]));
  const fig = fitFig([
    { k: "circle", center: c, r: 3.2 },
    { k: "polygon", points: hex, fill: true },
    { k: "polygon", points: [c, hex[0], hex[1]], fill: "coral" },
    { k: "segment", from: c, to: hex[0], label: "r" },
    { k: "point", at: c, label: "M" },
  ]);
  return {
    intro: [txt(`Einem Kreis mit r = ${u(r, unit)} ist ein regelmäßiges Sechseck einbeschrieben. Es besteht aus 6 gleichseitigen Dreiecken mit der Seite r.`), fig],
    steps: [
      st2(`Berechne die Höhe h eines Teildreiecks. Runde ${roundWord(2)}.`, [txt("h ≈ ", rgap(h, 2, { unit, mistakes: [{ value: r / 2, message: "Das ist die halbe Grundseite. Die Höhe ist eine Kathete: $h^2 = r^2 - (r : 2)^2$." }, { value: Math.sqrt(r * r + (r / 2) ** 2), message: "Die Seite r ist die Hypotenuse – also subtrahieren: $h^2 = r^2 - (r : 2)^2$." }] }))],
        `Das Teildreieck ist gleichseitig mit der Seite ${u(r, unit)}. Zeichne die Höhe ein: Wie lang ist die halbe Grundseite, und welche Seite ist im halbierten Dreieck die Hypotenuse?`, `Die halbe Grundseite ist ${u(r, unit)} : 2 = ${u(r / 2, unit)}. Setze das in h² = r² − (r : 2)² ein.`, `h = √((${u(r, unit)})² − (${u(r / 2, unit)})²) ≈ ${ux(h, 2, unit)}`,
        [W("Pythagoras", "Hypotenuse r, Katheten r : 2 und h.", [`h² = (${u(r, unit)})² − (${u(r / 2, unit)})²`]), W("Wurzel", "Wurzel ziehen, runden.", [`h ≈ ${ux(h, 2, unit)}`])]),
      st2(`Berechne den Flächeninhalt des Sechsecks und des Kreises. Runde ${roundWord(1)}.`, [
        txt("Sechseck: A₆ ≈ ", rgap(A6, 1, { unit: unit + "²", alts: [3 * r * roundTo(h, 2)], mistakes: [{ value: r * h, message: "Das ist ein Dreieck ohne das „: 2“ – und das Sechseck hat 6 Dreiecke." }, { value: 6 * r * h, message: "Die Dreiecksfläche ist g · h : 2." }] })),
        txt("Kreis: A ≈ ", rgap(PI * r * r, 1, { unit: unit + "²", mistakes: AREA_MIST(r), pi314: 3.14 * r * r })),
      ], `Sechs Dreiecke mit Grundseite r = ${u(r, unit)} und Höhe h. Welche Fläche ergibt das zusammen?`, `Ein Teildreieck hat die Fläche ${u(r, unit)} · h : 2 ≈ ${ux((r * h) / 2, 2, unit + "²")}. Was ergibt das mal 6?`, `A₆ = 6 · ${u(r, unit)} · h : 2 ≈ ${ux(A6, 1, unit + "²")} (mit ungerundetem h); A = π · (${u(r, unit)})² ≈ ${ux(PI * r * r, 1, unit + "²")} – der Kreis ist etwas größer, aber kleiner als $4 \\cdot r^2$ = ${u(4 * r * r, unit + "²")}.`,
      [W("Sechseck", "6 Dreiecke, mit dem ungerundeten h.", [`A₆ = 6 · ${u(r, unit)} · h : 2 ≈ ${ux(A6, 1, unit + "²")}`]), W("Kreis", "A = π · r².", [`A = π · (${u(r, unit)})² ≈ ${ux(PI * r * r, 1, unit + "²")}`]), W("Schranken", "Das Sechseck ist eine bessere untere Schranke als das innere Quadrat ($2r^2$).", [`${ux(A6, 1, unit + "²")} < A < ${u(4 * r * r, unit + "²")}`])]),
    ],
  };
}

// kreisflaeche-berechnen ---------------------------------------------------------

/** Dinge, deren Fläche sinnvoll ist (Durchmesser bzw. als Radius: halbe Werte) */
const AREA_THINGS: RoundThing[] = [
  { name: "Ein Teller", unit: "cm", lo: 18, hi: 28 },
  { name: "Eine Münze", unit: "mm", lo: 16, hi: 26, dec: true },
  { name: "Ein Tortenboden", unit: "cm", lo: 20, hi: 30 },
  { name: "Ein Trampolin", unit: "m", lo: 2, hi: 4.5, dec: true },
  { name: "Ein Planschbecken", unit: "m", lo: 1.5, hi: 3.6, dec: true },
  { name: "Ein runder Tisch", unit: "cm", lo: 70, hi: 120 },
  { name: "Ein Kreisverkehr", unit: "m", lo: 26, hi: 60 },
  { name: "Eine Pizza", unit: "cm", lo: 24, hi: 36 },
  { name: "Ein runder Teppich", unit: "m", lo: 1.2, hi: 2.4, dec: true },
  { name: "Ein Bierdeckel", unit: "mm", lo: 95, hi: 107 },
  { name: "Eine Zirkusmanege", unit: "m", lo: 12, hi: 14 },
  { name: "Ein rundes Beet", unit: "m", lo: 1.5, hi: 5, dec: true },
];

function flaecheBerechnen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const k = randInt(rng, 2, 6);
    const sc = pick(rng, [
      { per: 5, unit: "m", out: "m²", f: 1, d: 0, intro: "Plan eines runden Platzes: 1 Kästchen entspricht 5 m.", ctx: "Platz" },
      { per: 2, unit: "m", out: "m²", f: 1, d: 1, intro: "Plan eines runden Beets: 1 Kästchen entspricht 2 m.", ctx: "Beet" },
      { per: 1, unit: "m", out: "m²", f: 1, d: 1, intro: "Plan einer runden Terrasse: 1 Kästchen entspricht 1 m.", ctx: "Terrasse" },
      { per: 100, unit: "m", out: "km²", f: 1e-6, d: 3, intro: "Karte eines kreisrunden Sees: 1 Kästchen entspricht 100 m.", ctx: "See" },
      { per: 250, unit: "m", out: "km²", f: 1e-6, d: 2, intro: "Karte eines Naturschutzgebiets (kreisförmig): 1 Kästchen entspricht 250 m.", ctx: "Schutzgebiet" },
      { per: 50, unit: "cm", out: "m²", f: 1e-4, d: 2, intro: "Grundriss eines runden Teppichs: 1 Kästchen entspricht 50 cm.", ctx: "Teppich" },
      { per: 20, unit: "cm", out: "m²", f: 1e-4, d: 2, intro: "Grundriss eines runden Tisches: 1 Kästchen entspricht 20 cm.", ctx: "Tisch" },
      { per: 500, unit: "m", out: "km²", f: 1e-6, d: 2, intro: "Karte eines Kraters: 1 Kästchen entspricht 500 m.", ctx: "Krater" },
    ]);
    const r = clean(k * sc.per);
    const A = PI * r * r * sc.f;
    return {
      intro: [txt(sc.intro), gridCircle(k, randInt(rng, 0, 3))],
      steps: [
        st("Lies den Radius ab.", [txt("r = ", egap(r, { unit: sc.unit, mistakes: [{ value: k, message: "Das ist die Kästchenzahl – rechne mit dem Maßstab um." }, { value: 2 * r, message: "Das ist der Durchmesser." }] }))],
          `Ein Kästchen entspricht ${u(sc.per, sc.unit)}. Wie viele Kästchen liegen von M bis zum Kreis?`, `${k} · ${u(sc.per, sc.unit)} = ${u(r, sc.unit)}`,
          [W("Zählen", `${k} Kästchen.`), W("Maßstab", "Mit der Kästchenlänge malnehmen.", [`r = ${u(r, sc.unit)}`])]),
        st2(`Berechne den Flächeninhalt in ${sc.out}. Runde ${roundWord(sc.d)}.`, [txt("A ≈ ", rgap(A, sc.d, {
          unit: sc.out,
          mistakes: [
            ...(sc.f !== 1 ? [
              { value: PI * r * r, message: `Das ist die Fläche in ${sc.unit}². Rechne noch in ${sc.out} um.` },
              { value: sc.unit === "cm" ? A * 100 : A * 1000, message: sc.unit === "cm" ? "Bei Flächen ist der Umrechnungsfaktor quadriert: 1 m² = 100 · 100 cm² = 10 000 cm²." : "Bei Flächen ist der Umrechnungsfaktor quadriert: 1 km² = 1000 · 1000 m² = 1 000 000 m²." },
            ] : []),
            { value: 2 * PI * r * sc.f, message: "Das ist der Umfang (ohne Quadrat)." }, { value: PI * 4 * r * r * sc.f, message: "In A = π · r² steht der Radius, nicht der Durchmesser." },
          ],
          pi314: 3.14 * r * r * sc.f,
        }))], `Ein Kästchen entspricht ${u(sc.per, sc.unit)}. In welcher Einheit rechnest du zuerst, in welcher soll das Ergebnis stehen?`, `Der Radius ist ${u(r, sc.unit)}. Was ergibt π · ${usq(r, sc.unit)} in ${sc.out}?`,
        sc.f !== 1 ? `A = π · (${u(r, sc.unit)})² ≈ ${ux(PI * r * r, 0, sc.unit + "²")} ≈ ${ux(A, sc.d, sc.out)}` : `A = π · (${u(r, sc.unit)})² ≈ ${ux(A, sc.d, sc.out)}`,
        sc.f !== 1
          ? [W("Fläche", `In ${sc.unit}² rechnen.`, [`A = π · (${u(r, sc.unit)})² ≈ ${ux(PI * r * r, 0, sc.unit + "²")}`]), W("Umrechnen", sc.unit === "cm" ? "1 m² = 100 · 100 cm² = 10 000 cm²." : "1 km² = 1000 · 1000 m² = 1 000 000 m².", [`≈ ${ux(A, sc.d, sc.out)}`])]
          : [W("Formel", "A = π · r².", [`A = π · (${u(r, sc.unit)})² = π · ${u(clean(r * r), sc.unit + "²")}`]), W("Runden", "Am Ende runden.", [`≈ ${ux(A, sc.d, sc.out)}`])]),
      ],
      context: sc.ctx,
    };
  }
  const thing = pick(rng, AREA_THINGS);
  const v = thingValue(rng, thing);
  const unit2 = thing.unit + "²";
  if (level === 1) {
    const r = v;
    const A = PI * r * r;
    const d = placesFor(A);
    return {
      intro: [txt(`Ein Kreis hat den Radius r = ${u(r, thing.unit)}.`), circleFig(`r = ${u(r, thing.unit)}`, "r", { fill: true })],
      steps: [st(`Berechne den Flächeninhalt. Runde ${roundWord(d)}.`, [txt("A = π · ", egap(r * r, { unit: unit2, mistakes: [{ value: 2 * r, message: "$r^2$ heißt $r \\cdot r$, nicht $2 \\cdot r$." }] }), " ≈ ", rgap(A, d, { unit: unit2, mistakes: AREA_MIST(r), pi314: 3.14 * r * r }))],
        `Mit r = ${u(r, thing.unit)}: Wie groß ist r · r, und was ändert π daran?`, `A = π · (${u(r, thing.unit)})² = π · ${u(r * r, unit2)} ≈ ${ux(A, d, unit2)}`,
        [W("Quadrieren", "r · r.", [`(${u(r, thing.unit)})² = ${u(clean(r * r), unit2)}`]), W("Mal π", "Mit der π-Taste, am Ende runden.", [`A ≈ ${ux(A, d, unit2)}`])])],
    };
  }
  const r = v / 2;
  const A = PI * r * r;
  const d = placesFor(A);
  return {
    intro: [txt(`${thing.name} hat den Durchmesser d = ${u(v, thing.unit)}.`), circleFig(`d = ${u(v, thing.unit)}`, "d", { fill: true })],
    steps: [st(`Berechne den Flächeninhalt. Runde ${roundWord(d)}.`, [txt("r = ", egap(r, { unit: thing.unit, mistakes: [{ value: v, message: "Das ist der Durchmesser. Der Radius ist die Hälfte." }, { value: 2 * v, message: "Der Radius ist die Hälfte des Durchmessers." }] })), txt("A ≈ ", rgap(A, d, { unit: unit2, mistakes: [...AREA_MIST(r), { value: PI * v, message: "Das ist der Umfang π · d." }], pi314: 3.14 * r * r }))],
      `Der Durchmesser ist ${u(v, thing.unit)}. Wie kommst du auf r?`, `r = ${u(v, thing.unit)} : 2 = ${u(r, thing.unit)}; A = π · (${u(r, thing.unit)})² ≈ ${ux(A, d, unit2)}`,
      [W("Radius", "Durchmesser halbieren.", [`r = ${u(r, thing.unit)}`]), W("Fläche", "A = π · r², am Ende runden.", [`A = π · (${u(r, thing.unit)})² ≈ ${ux(A, d, unit2)}`])])],
    context: thing.name,
  };
}

// kreisflaeche-rueckwaerts -------------------------------------------------------

function flaecheRueckwaerts(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const unit = pick(rng, ["cm", "m", "dm", "mm"]);
    const k = randInt(rng, 2, 30);
    const A = Math.round(PI * k * k);
    const tex = chainTex([
      { l: m`${tn(A)}${texU(unit + "^2")}`, r: "\\pi \\cdot r^2", cmd: m`\cmd{:}{\pi}` },
      { l: "r^2", r: m`\frac{${tn(A)}${texU(unit + "^2")}}{\pi} \approx ${rgap(A / PI, 0, { mistakes: [{ value: A * PI, message: "Durch π teilen, nicht malnehmen." }, { value: A / (2 * PI), message: "In A = π · r² steht keine 2 – teile nur durch π." }] })}${texU(unit + "^2")}`, cmd: m`\cmd{\sqrt{\;}}{}` },
      { l: "r", r: m`${egap(k, { mistakes: [{ value: k * k, message: "Das ist noch $r^2$. Zieh die Wurzel." }, { value: (k * k) / 2, message: "Die Umkehrung von „hoch 2“ ist die Wurzel, nicht „: 2“." }] })}${texU(unit)}` },
    ]);
    return {
      intro: [txt(`Ein Kreis hat den Flächeninhalt A = ${u(A, unit + "²")}.`)],
      steps: [st("Berechne den Radius. Runde r² auf ganze Zahlen.", [tex], `In ${u(A, unit + "²")} = π · r² steht π als Faktor. Wie bekommst du r² allein?`, `r² = ${u(A, unit + "²")} : π ≈ ${u(k * k, unit + "²")}; r = √(${u(k * k, unit + "²")}) = ${u(k, unit)}`,
        [W("Durch π", "π steht als Faktor bei r².", [`r² = ${u(A, unit + "²")} : π ≈ ${u(k * k, unit + "²")}`]), W("Wurzel", "Nur die positive Lösung ist eine Länge.", [`r = √(${u(k * k, unit + "²")}) = ${u(k, unit)}`])])],
    };
  }
  if (level === 2) {
    const o = pick(rng, [
      { t: "Ein kreisrunder Teppich", unit: "m", lo: 1, hi: 12 }, { t: "Ein rundes Beet", unit: "m", lo: 2, hi: 40 }, { t: "Eine kreisrunde Wiese", unit: "m", lo: 80, hi: 900 },
      { t: "Eine runde Tischplatte", unit: "dm", lo: 50, hi: 250 }, { t: "Ein rundes Fenster", unit: "dm", lo: 20, hi: 120 }, { t: "Ein Bierdeckel", unit: "cm", lo: 70, hi: 120 },
      { t: "Ein Kreis", unit: "cm", lo: 10, hi: 900 }, { t: "Ein rundes Etikett", unit: "cm", lo: 20, hi: 150 },
    ]);
    const unit = o.unit;
    const A = o.hi <= 40 ? decIn(rng, o.lo, o.hi, 1) : randInt(rng, o.lo, o.hi);
    const r = Math.sqrt(A / PI);
    const u2 = unit + "²";
    return {
      intro: [txt(`${o.t} hat den Flächeninhalt A = ${u(A, u2)}.`)],
      steps: [
        st2(`Berechne den Radius. Runde ${roundWord(2)}.`, [txt("r ≈ ", rgap(r, 2, { unit, mistakes: [{ value: A / PI, message: "Das ist $r^2$. Zieh noch die Wurzel." }, { value: Math.sqrt(A) / PI, message: "Erst durch π teilen, dann die Wurzel ziehen." }, { value: Math.sqrt(A / (2 * PI)), message: "In A = π · r² steht keine 2." }] }))],
          `Der Flächeninhalt ist ${u(A, u2)}. Welche Rechnung löst π · r² nach r²?`, `In A = π · r² steht keine 2. Teile die ${u(A, u2)} nur durch π.`, `r = √(${u(A, u2)} : π) ≈ ${ux(r, 2, unit)}`,
          [W("Umstellen", "Erst : π, dann Wurzel.", ["r = √(A : π)"]), W("Rechnen", "In einem Zug in den Taschenrechner.", [`r = √(${u(A, u2)} : π) ≈ ${ux(r, 2, unit)}`])]),
        st2(`Gib den Durchmesser an. Runde ${roundWord(1)}.`, [txt("d ≈ ", rgap(2 * r, 1, { unit, mistakes: [{ value: r, message: "Das ist der Radius. Der Durchmesser ist doppelt so lang." }, { value: r / 2, message: "Der Durchmesser ist doppelt so lang wie r, nicht halb so lang." }] }))],
          `Für A = ${u(A, u2)} hast du r bestimmt. Wie viel ist d dann?`, `r ≈ ${ux(r, 2, unit)}. Was ergibt das mal 2?`, `d = 2 · ${ux(r, 2, unit)} ≈ ${ux(2 * r, 1, unit)}`,
          [W("Verdoppeln", "d = 2r.", [`d ≈ ${ux(2 * r, 1, unit)}`]), W("Probe", "π · r² ergibt wieder etwa A (r gerundet).", [`π · (${ux(r, 2, unit)})² ≈ ${fx(PI * roundTo(r, 2) ** 2, 1)} ${u2}; A = ${u(A, u2)} ✓`])]),
      ],
    };
  }
  const c = pick(rng, [
    { t: "Ein Radiosender soll eine Fläche von {A} versorgen. Die Fläche ist kreisförmig um den Sendemast.", q: "Welche Reichweite braucht der Sender?", tip: "Die Reichweite ist der Radius des Kreises.", unit: "km", lo: 800, hi: 9000, ctx: "Sender" },
    { t: "Ein Rasensprenger soll eine kreisförmige Fläche von {A} bewässern.", q: "Wie weit muss er spritzen?", tip: "Die Spritzweite ist der Radius des Kreises.", unit: "m", lo: 20, hi: 150, ctx: "Rasensprenger" },
    { t: "Eine Ziege an einem Pflock soll {A} Wiese abgrasen können.", q: "Wie lang muss die Leine sein?", tip: "Die Leine reicht vom Pflock bis zum Rand: Sie ist der Radius.", unit: "m", lo: 50, hi: 400, ctx: "Ziege" },
    { t: "Ein Funkmast für Mobilfunk deckt eine kreisförmige Fläche von {A} ab.", q: "Wie groß ist der Radius dieser Fläche?", tip: "Gesucht ist r in A = π · r².", unit: "km", lo: 20, hi: 300, ctx: "Funkmast" },
    { t: "Ein Leuchtturm soll ein kreisförmiges Seegebiet von {A} überblicken.", q: "Wie weit muss man vom Turm aus sehen können?", tip: "Die Sichtweite ist der Radius des Kreises.", unit: "km", lo: 200, hi: 1500, ctx: "Leuchtturm" },
    { t: "Eine Sirene ist in einem kreisförmigen Gebiet von {A} gut zu hören.", q: "Wie weit ist sie zu hören?", tip: "Die Hörweite ist der Radius des Kreises.", unit: "km", lo: 3, hi: 30, ctx: "Sirene" },
    { t: "Eine runde Pizza soll eine Fläche von {A} haben.", q: "Welchen Radius muss sie haben?", tip: "Gesucht ist r in A = π · r².", unit: "cm", lo: 450, hi: 1100, ctx: "Pizza" },
  ]);
  const A = randInt(rng, c.lo, c.hi);
  const r = Math.sqrt(A / PI);
  return {
    intro: [txt(c.t.replace("{A}", u(A, c.unit + "²"))), keyless(circleScene({ center: c.ctx === "Leuchtturm" ? "tower" : c.ctx === "Pizza" ? "none" : "dot", dashed: c.ctx !== "Pizza", fill: "accent" }))],
    steps: [st2(`${c.q} Runde ${roundWord(1)}.`, [txt("r ≈ ", rgap(r, 1, { unit: c.unit, mistakes: [{ value: A / PI, message: "Das ist $r^2$. Zieh noch die Wurzel." }, { value: Math.sqrt(A) / PI, message: "Erst durch π teilen, dann die Wurzel ziehen." }, { value: 2 * r, message: "Das ist der Durchmesser. Gesucht ist der Abstand vom Mittelpunkt: der Radius." }, { value: A / (2 * PI), message: "Das wäre der Radius zu einem Umfang – hier ist eine Fläche gegeben." }] }))],
      `${c.tip} Die Fläche ist ${u(A, c.unit + "²")}: Wie kommst du damit auf r?`, `In A = π · r² steht keine 2. Teile die ${u(A, c.unit + "²")} nur durch π.`, `r = √(${u(A, c.unit + "²")} : π) ≈ ${ux(r, 1, c.unit)}`,
      [W("Deuten", c.tip), W("Umstellen", "$r = \\sqrt{A : \\pi}$.", [`r = √(${u(A, c.unit + "²")} : π) ≈ ${ux(r, 1, c.unit)}`]), W("Nur positiv", "Die negative Lösung der Gleichung ist keine Länge.")])],
    context: c.ctx,
  };
}

// kreisflaeche-aus-umfang --------------------------------------------------------

type Qty = "d" | "r" | "u" | "A";
const QTY_ROUND: Record<Qty, number> = { d: 2, r: 2, u: 1, A: 1 };
function circleFrom(given: Qty, v: number) {
  const r = given === "d" ? v / 2 : given === "r" ? v : given === "u" ? v / (2 * PI) : Math.sqrt(v / PI);
  const rr = roundTo(r, 2);
  return { r, vals: { d: 2 * r, r, u: 2 * PI * r, A: PI * r * r } as Record<Qty, number>, alt: { d: 2 * rr, r: rr, u: 2 * PI * rr, A: PI * rr * rr } as Record<Qty, number> };
}

function flaecheAusUmfang(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "m", "dm"]);
  const unitOf = (q: Qty) => (q === "A" ? unit + "²" : unit);
  const mist = (q: Qty, c: ReturnType<typeof circleFrom>) => {
    const r = c.r;
    if (q === "r") return [{ value: 2 * r, message: "Das ist der Durchmesser." }, { value: r * PI, message: "Du hast u nur durch 2 geteilt – teile durch 2π." }];
    if (q === "d") return [{ value: r, message: "Das ist der Radius." }];
    if (q === "u") return [{ value: PI * r, message: "Das ist π · r – der Umfang ist 2 · π · r." }, { value: PI * r * r, message: "Das ist die Fläche." }];
    return [{ value: 2 * PI * r, message: "Das ist der Umfang." }, { value: PI * 4 * r * r, message: "In A = π · r² steht der Radius, nicht d." }];
  };
  if (level === 1) {
    const U = decIn(rng, 8, 120, 1);
    const c = circleFrom("u", U);
    return {
      intro: [txt(`Ein Kreis hat den Umfang u = ${u(U, unit)}.`)],
      steps: [st(`Berechne zuerst r (${roundWord(2)}) und dann A (${roundWord(1)}).`, [{ t: "table", head: [["u"], ["r"], ["A"]], rows: [[[u(U, unit)], [rgap(c.r, 2, { unit, mistakes: mist("r", c) })], [rgap(c.vals.A, 1, { unit: unit + "²", mistakes: mist("A", c), alts: [c.alt.A] })]]] }],
        `Der Umfang ist ${u(U, unit)}. Welche Rechnung löst 2 · π · r = ${u(U, unit)} nach r?`, `r = ${u(U, unit)} : (2π) ≈ ${ux(c.r, 2, unit)} (ungerundet weiterrechnen); A = π · (${u(U, unit)} : (2π))² ≈ ${ux(c.vals.A, 1, unit + "²")}`,
        [W("Radius", "Umfang durch 2π teilen.", [`r = ${u(U, unit)} : (2π) ≈ ${ux(c.r, 2, unit)}`]), W("Fläche", "Das ungerundete r einsetzen.", [`A = π · (${u(U, unit)} : (2π))² ≈ ${ux(c.vals.A, 1, unit + "²")}`])])],
    };
  }
  if (level === 2) {
    const givens = shuffle(rng, ["d", "u", "A"] as Qty[]);
    const cols = givens.map((g) => {
      const v = g === "d" ? decIn(rng, 2, 40, 1) : g === "u" ? decIn(rng, 10, 150, 1) : randInt(rng, 20, 1200);
      return { g, v, c: circleFrom(g, v) };
    });
    const order: Qty[] = ["d", "r", "u", "A"];
    const rows: Inline[][][] = order.map((q) => [[q === "A" ? "A" : q], ...cols.map((col): Inline[] => {
      if (q === col.g) return [u(col.v, unitOf(q))];
      const alts = col.g === "d" ? [] : [col.c.alt[q]];
      return [rgap(col.c.vals[q], QTY_ROUND[q], { unit: unitOf(q), mistakes: mist(q, col.c), alts })];
    })]);
    return {
      steps: [st(`Ergänze die Tabelle. Runde d und r ${roundWord(2)}, u und A ${roundWord(1)}.`, [{ t: "table", head: [[""], ["Kreis 1"], ["Kreis 2"], ["Kreis 3"]], rows, rowHeads: true }],
        `In Kreis 1 ist ${cols[0].g === "A" ? "A" : cols[0].g} = ${u(cols[0].v, unitOf(cols[0].g))} gegeben. Welche Rechnung führt zuerst zu r?`, cols.map((col, i) => `Kreis ${i + 1}: r ≈ ${ux(col.c.r, 2, unit)}`).join("; "),
        cols.map((col, i) => W(`Kreis ${i + 1}`, col.g === "d" ? "r = d : 2" : col.g === "u" ? "r = u : (2π)" : "r = √(A : π)", [`r ≈ ${ux(col.c.r, 2, unit)}`, `d ≈ ${ux(col.c.vals.d, 2, unit)}, u ≈ ${ux(col.c.vals.u, 1, unit)}, A ≈ ${ux(col.c.vals.A, 1, unit + "²")}`])))],
    };
  }
  // Stufe 3: Seil fester Länge
  const c = pick(rng, [
    { t: "Mit einem Seil von {L} Länge soll ein Stück Wiese für ein Zeltlager abgegrenzt werden.", w: "das Seil", W: "Die Seillänge", lo: 10, hi: 30, ctx: "Zeltlager" },
    { t: "Ein Gartenschlauch von {L} Länge wird als Rand für ein Beet ausgelegt.", w: "der Schlauch", W: "Die Schlauchlänge", lo: 3, hi: 6, ctx: "Beet" },
    { t: "Mit {L} Zaun soll ein Gehege für Kaninchen entstehen.", w: "der Zaun", W: "Die Zaunlänge", lo: 3, hi: 8, ctx: "Kaninchen" },
    { t: "Mit einer Lichterkette von {L} Länge soll eine Tanzfläche umrandet werden.", w: "die Lichterkette", W: "Die Länge der Lichterkette", lo: 5, hi: 12, ctx: "Tanzfläche" },
    { t: "Mit {L} Absperrband soll eine Fläche für ein Fest abgesperrt werden.", w: "das Absperrband", W: "Die Bandlänge", lo: 15, hi: 50, ctx: "Fest" },
    { t: "Mit {L} Schwimmleine soll ein Badebereich im See abgegrenzt werden.", w: "die Schwimmleine", W: "Die Leinenlänge", lo: 20, hi: 60, ctx: "Badesee" },
  ]);
  const L = randInt(rng, c.lo, c.hi) * 4;
  const r = L / (2 * PI);
  const Ak = PI * r * r;
  const Aq = (L / 4) ** 2;
  return {
    intro: [txt(c.t.replace("{L}", `${L} m`))],
    steps: [
      st2(`Wie groß wird die Fläche, wenn ${c.w} als Kreis ausgelegt wird? Runde ${roundWord(1)}.`, [txt("A ≈ ", rgap(Ak, 1, { unit: "m²", alts: [PI * roundTo(r, 2) ** 2], mistakes: [{ value: PI * L * L, message: `${c.W} ist der Umfang, nicht der Radius.` }, { value: (PI * L * L) / 4, message: `${c.W} ist der Umfang, nicht der Durchmesser.` }, { value: L / (2 * PI), message: "Das ist der Radius. Berechne noch die Fläche." }], pi314: 3.14 * (L / (2 * 3.14)) ** 2 }))],
        `Die Länge von ${L} m ist hier der Umfang. Wie kommst du daraus auf r?`, `Was ergibt ${L} m : (2π)? Setze das Ergebnis in π · r² ein.`, `r = ${L} m : (2π) ≈ ${ux(r, 2, "m")} (ungerundet weiterrechnen); A = π · (${L} m : (2π))² ≈ ${ux(Ak, 1, "m²")}`,
        [W("Radius", `Umfang = ${c.W.replace("Die ", "")}.`, [`r = ${L} m : (2π) ≈ ${ux(r, 2, "m")}`]), W("Fläche", "Das ungerundete r einsetzen.", [`A = π · (${L} m : (2π))² ≈ ${ux(Ak, 1, "m²")}`])]),
      st2(`Vergleiche mit einem Quadrat, für das ${c.w} ausgelegt wird. Runde ${roundWord(1)}.`, [txt("Fläche des Quadrats: ", egap(Aq, { unit: "m²", mistakes: [{ value: L * L, message: "Die Seitenlänge ist ein Viertel der Gesamtlänge." }] })), txt("Der Kreis ist um ≈ ", rgap(Ak - Aq, 1, { unit: "m²", alts: [PI * roundTo(r, 2) ** 2 - Aq, roundTo(Ak, 1) - Aq] }), " größer.")],
        `Ein Quadrat mit ${L} m Umfang hat vier gleich lange Seiten. Wie lang ist eine?`, `Eine Seite ist ${L} m : 4 = ${fmt(L / 4)} m. Was ergibt Seite mal Seite?`, `Quadrat: (${L} m : 4)² = ${u(Aq, "m²")}; Unterschied ≈ ${ux(Ak - Aq, 1, "m²")}`,
        [W("Quadrat", "Seite = Gesamtlänge : 4.", [`(${fmt(L / 4)} m)² = ${u(Aq, "m²")}`]), W("Vergleich", "Kreis minus Quadrat.", [`${ux(Ak, 1, "m²")} − ${u(Aq, "m²")} ≈ ${ux(Ak - Aq, 1, "m²")}`]), W("Merke", "Von allen Figuren mit gleichem Umfang hat der Kreis die größte Fläche.")]),
    ],
    context: c.ctx,
  };
}

// kreisflaeche-veraenderung ------------------------------------------------------

const FACTOR_WORD: Record<number, string> = { 2: "verdoppelt", 3: "verdreifacht", 4: "vervierfacht", 5: "verfünffacht", 10: "verzehnfacht" };

const SHRINK_WORD: Record<number, string> = { 2: "halbiert", 3: "gedrittelt", 4: "geviertelt", 5: "gefünftelt", 10: "gezehntelt" };

const fracGap = (n: number, d: number, dm: { value: number; message: string }[] = [], nm: { value: number; message: string }[] = []): Inline => ({ frac: { num: egap(n, { mistakes: nm }), den: egap(d, { mistakes: dm }), reduce: "remark" } });

const VER_OBJ = [
  { t: "einem Kreis", ctx: "Kreis" }, { t: "einem runden Teich", ctx: "Teich" }, { t: "einem runden Beet", ctx: "Beet" }, { t: "einem runden Tisch", ctx: "Tisch" },
  { t: "einer runden Pizza", ctx: "Pizza" }, { t: "einer runden Uhr", ctx: "Uhr" }, { t: "einem runden Teppich", ctx: "Teppich" }, { t: "einem Trampolin", ctx: "Trampolin" },
  { t: "einer kreisrunden Wiese", ctx: "Wiese" }, { t: "einem runden Spiegel", ctx: "Spiegel" },
];

function flaecheVeraenderung(level: Level, rng: Rng): Draft {
  const obj = pick(rng, VER_OBJ);
  if (level === 1) {
    const k = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1.5]);
    const which = pick(rng, ["Radius", "Durchmesser"]);
    const how = FACTOR_WORD[k] ?? `auf das ${fmt(k)}-Fache vergrößert`;
    const kk = clean(k * k);
    let ex = "";
    if (obj.ctx === "Kreis") { const r0 = randInt(rng, 2, 9); ex = ` Beispiel: aus ${which === "Radius" ? "r" : "d"} = ${r0} cm wird ${fmt(clean(k * r0))} cm.`; }
    return {
      intro: [txt(`Bei ${obj.t} wird der ${which} ${how}.${ex}`)],
      steps: [st("Gib an, mit welchem Faktor sich Umfang und Flächeninhalt ändern.", [
        txt("Umfang: mal ", egap(k, { mistakes: [{ value: kk, message: "Der Umfang wächst wie der Radius – ohne Quadrat." }] })),
        txt("Flächeninhalt: mal ", egap(kk, { mistakes: [{ value: k, message: `In A = π · r² wird r quadriert – also auch der Faktor ${fmt(k)}.` }, { value: 2 * k, message: `Quadrieren heißt ${fmt(k)} · ${fmt(k)}, nicht 2 · ${fmt(k)}.` }] })),
      ], `Der ${which} wird ${how}. Setze für r den ${fmt(k)}-fachen Wert in π · r² ein.`, `u: mal ${fmt(k)}; A: mal ${fmt(k)}² = ${fmt(kk)}`,
      [W("Umfang", `u = 2π · (${fmt(k)}r) = ${fmt(k)} · 2πr.`, [`Faktor ${fmt(k)}`]), W("Fläche", `A = π · (${fmt(k)}r)² = ${fmt(kk)} · πr².`, [`Faktor ${fmt(kk)}`])])],
      context: obj.ctx,
    };
  }
  if (level === 2) {
    const [p, q] = pick(rng, [[1, 2], [1, 3], [1, 4], [1, 5], [1, 10], [2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6], [1, 6], [1, 8]] as [number, number][]);
    const mode = pick(rng, ["r", "d", "u"]);
    const what = mode === "u" ? "Umfang" : mode === "r" ? "Radius" : "Durchmesser";
    const introParts: Inline[] = p === 1 && SHRINK_WORD[q]
      ? [`Bei ${obj.t} wird der ${what} ${SHRINK_WORD[q]}.`]
      : [`Bei ${obj.t} wird der ${what} auf `, { frac: { num: p, den: q } }, " verkleinert."];
    const first = mode === "u" ? "Radius" : "Umfang";
    const ff = `${p}/${q}`, aa = `${p * p}/${q * q}`;
    return {
      intro: [txt(...introParts)],
      steps: [st("Gib die Faktoren als Brüche an.", [
        txt(`${first}: mal `, fracGap(p, q)),
        txt("Flächeninhalt: mal ", fracGap(p * p, q * q, [{ value: q, message: "Auch der Nenner wird quadriert." }, { value: 2 * q, message: "Quadrieren heißt mit sich selbst malnehmen, nicht verdoppeln." }], p > 1 ? [{ value: p, message: "Auch der Zähler wird quadriert." }] : [])),
      ], `Der ${what} wird auf ${ff} verkleinert. Was bedeutet das für den Radius in A = π · r²?`,
      `${first}: mal ${ff}; Fläche: mal (${ff})² = ${aa}`,
      [W(first, "Umfang und Radius sind proportional.", [`Faktor ${ff}`]), W("Fläche", "Der Faktor wird quadriert – Zähler und Nenner.", [`(${ff})² = ${aa}`])])],
      context: obj.ctx,
    };
  }
  // Stufe 3: Fläche vervielfacht → Durchmesser
  const f = pick(rng, [2, 3, 5, 1.5, 0.5, 2.5, 4, 0.25, 6]);
  const food = pick(rng, [
    { t: "Eine Pizza", unit: "cm", lo: 22, hi: 32, ctx: "Pizza" },
    { t: "Ein runder Kuchen", unit: "cm", lo: 18, hi: 28, ctx: "Kuchen" },
    { t: "Ein rundes Beet", unit: "m", lo: 2, hi: 6, ctx: "Beet" },
    { t: "Ein runder Teppich", unit: "m", lo: 1, hi: 3, ctx: "Teppich" },
    { t: "Ein Planschbecken", unit: "m", lo: 2, hi: 4, ctx: "Planschbecken" },
    { t: "Ein Pfannkuchen", unit: "cm", lo: 16, hi: 26, ctx: "Pfannkuchen" },
  ]);
  const d0 = food.unit === "m" ? decIn(rng, food.lo, food.hi, 1) : randInt(rng, food.lo, food.hi);
  const fac = Math.sqrt(f);
  const fWord: Record<string, string> = { "2": "doppelt so groß", "3": "dreimal so groß", "5": "fünfmal so groß", "1.5": "anderthalbmal so groß", "0.5": "halb so groß", "2.5": "zweieinhalbmal so groß", "4": "viermal so groß", "0.25": "ein Viertel so groß", "6": "sechsmal so groß" };
  const d = f === 4 || f === 0.25 ? 1 : 2;
  return {
    intro: [txt(`${food.t} hat den Durchmesser ${u(d0, food.unit)}. Ein zweites Exemplar soll eine Fläche haben, die ${fWord[String(f)]} ist.`)],
    steps: [
      st(`Mit welchem Faktor ändert sich der Durchmesser? Runde ${roundWord(d)}.`, [txt("Durchmesser mal ", rgap(fac, d, { mistakes: [{ value: f, message: "Die Fläche ändert sich mit dem Quadrat des Faktors – der Durchmesser nur mit der Wurzel." }, { value: f / 2, message: "Die Umkehrung von „quadrieren“ ist die Wurzel, nicht „: 2“." }, { value: f * f, message: "Umgekehrt: Der Flächenfaktor ist das Quadrat des Längenfaktors." }] }))],
        `Der alte Durchmesser ist ${u(d0, food.unit)}. Die Fläche wächst mit dem Faktor ${fmt(f)}: Welche Zahl ergibt mit sich selbst malgenommen ${fmt(f)}?`, `k² = ${fmt(f)} → k = √${fmt(f)} ≈ ${fx(fac, d)}`,
        [W("Ansatz", "Fläche mal k² bei Längen mal k.", [`k² = ${fmt(f)}`]), W("Wurzel", "k ist positiv.", [`k = √${fmt(f)} ≈ ${fx(fac, d)}`])]),
      st2(`Berechne den neuen Durchmesser. Runde ${roundWord(1)}.`, [txt("d ≈ ", rgap(d0 * fac, 1, { unit: food.unit, alts: [d0 * roundTo(fac, 2)], mistakes: [{ value: d0 * f, message: `Mit dem Faktor ${fmt(f)} würde sich die Fläche mit ${fmt(clean(f * f))} multiplizieren.` }] }))],
        `Der alte Durchmesser ist ${u(d0, food.unit)}. Mit welchem Faktor aus Schritt 1 rechnest du weiter?`, `Der Faktor aus Schritt 1 ist √${fmt(f)} ≈ ${fx(fac, d)}. Was ergibt ${u(d0, food.unit)} mal diesen Faktor?`, `d = ${u(d0, food.unit)} · √${fmt(f)} ≈ ${ux(d0 * fac, 1, food.unit)}`,
        [W("Rechnen", "Mit dem ungerundeten Faktor.", [`${u(d0, food.unit)} · √${fmt(f)} ≈ ${ux(d0 * fac, 1, food.unit)}`]), W("Probe", "Das Verhältnis der Flächen ist (neuer Durchmesser : alter Durchmesser)².")]),
    ],
    context: food.ctx,
  };
}

// kreisring-flaeche --------------------------------------------------------------

function kreisring(level: Level, rng: Rng): Draft {
  const c: Pt = [0, 0];
  if (level === 1) {
    const unit = pick(rng, ["cm", "mm", "m"]);
    let ra = 0, ri = 0;
    do { ra = randInt(rng, 3, 15); ri = randInt(rng, 1, ra - 1); } while (ri * 3 < ra);
    // Innenkreis in der Skizze zwischen 1,2 und 2,4 Kästchen, damit die Beschriftung r₁ zwischen den Kreisen Platz hat
    const Ri = Math.min(2.4, Math.max(1.2, 3.4 * (ri / ra)));
    const t0 = pick(rng, [0, 180]);
    const fig = fitFig(ringItems(c, 3.4, Ri, { outerLabel: "r₁", innerLabel: "r₂", outerDeg: t0, innerDeg: t0 + pick(rng, [120, -120]) }));
    const diff = ra * ra - ri * ri;
    return {
      intro: [txt(`Ein Kreisring hat den Außenradius r₁ = ${u(ra, unit)} und den Innenradius r₂ = ${u(ri, unit)}.`), fig],
      steps: [st2(`Berechne den Flächeninhalt des Kreisrings. Runde ${roundWord(1)}.`, [txt("A = π · (", egap(ra * ra), " − ", egap(ri * ri), `) ${unit}² ≈ `, rgap(PI * diff, 1, { unit: unit + "²", mistakes: [{ value: PI * (ra - ri) ** 2, message: "$(r_1 - r_2)^2$ ist nicht $r_1^2 - r_2^2$. Rechne die Kreisflächen einzeln aus und subtrahiere." }, { value: PI * ra * ra, message: "Das ist die ganze Kreisfläche. Das Loch muss noch weg." }, { value: PI * (ra * ra + ri * ri), message: "Das Loch wird abgezogen, nicht addiert." }, { value: 2 * PI * (ra - ri), message: "Das ist ein Umfang – gesucht ist eine Fläche." }], pi314: 3.14 * diff }))],
        `Außen ist r₁ = ${u(ra, unit)}, innen r₂ = ${u(ri, unit)}. Welche Flächen werden voneinander abgezogen?`, `Der große Kreis hat die Fläche π · ${usq(ra, unit)} ≈ ${ux(PI * ra * ra, 1, unit + "²")}. Was ziehst du für den kleinen Kreis ab?`, `A = π · (${usq(ra, unit)} − ${usq(ri, unit)}) = π · ${u(diff, unit + "²")} ≈ ${ux(PI * diff, 1, unit + "²")}`,
        [W("Idee", "Ringfläche = großer Kreis − kleiner Kreis.", ["A = π · r₁² − π · r₂² = π · (r₁² − r₂²)"]), W("Rechnen", "Einsetzen und runden.", [`A = π · (${u(ra * ra, unit + "²")} − ${u(ri * ri, unit + "²")}) = π · ${u(diff, unit + "²")} ≈ ${ux(PI * diff, 1, unit + "²")}`])])],
    };
  }
  if (level === 2) {
    const obj = pick(rng, [
      { t: "Ein Rohr", w: "Wandstärke", unit: "mm", D: [20, 120], b: [2, 8], ctx: "Rohr", s: 1 },
      { t: "Eine Unterlegscheibe", w: "Ringbreite", unit: "mm", D: [12, 40], b: [3, 10], ctx: "Unterlegscheibe", s: 1 },
      { t: "Ein Brunnenrand", w: "Breite des Rands", unit: "m", D: [12, 30], b: [2, 4], ctx: "Brunnen", s: 0.1 },
      { t: "Ein Rettungsring", w: "Ringbreite", unit: "cm", D: [60, 76], b: [10, 16], ctx: "Rettungsring", s: 1 },
      { t: "Ein Donut", w: "Ringbreite", unit: "cm", D: [8, 11], b: [2, 4], ctx: "Donut", s: 1 },
      { t: "Eine Laufbahn um einen runden Platz", w: "Breite der Bahn", unit: "m", D: [40, 90], b: [3, 8], ctx: "Laufbahn", s: 1 },
      { t: "Ein Schwimmreifen", w: "Ringbreite", unit: "cm", D: [50, 90], b: [12, 20], ctx: "Schwimmreifen", s: 1 },
    ]);
    const D = clean(randInt(rng, obj.D[0] / 2, obj.D[1] / 2) * 2 * obj.s);
    const b = clean(Math.min(randInt(rng, obj.b[0], obj.b[1]), Math.floor(D / obj.s / 4)) * obj.s);
    const ra = clean(D / 2), ri = clean(ra - b);
    const A = PI * (ra * ra - ri * ri);
    const ad = placesFor(A);
    const fig = fitFig(ringItems(c, 3.4, Math.max(1.2, 3.4 * ri / ra), { outerDeg: 0, innerLabel: "" }).concat([{ k: "segment", from: [-3.4, 4.2], to: [3.4, 4.2], label: `D = ${u(D, obj.unit)}`, color: "muted" }]));
    return {
      intro: [txt(`${obj.t} hat den Außendurchmesser D = ${u(D, obj.unit)}. Die ${obj.w} ist ${u(b, obj.unit)}.`), fig],
      steps: [st(`Berechne Innenradius und Ringfläche. Runde die Fläche ${roundWord(ad)}.`, [
        txt("Außenradius r₁ = ", egap(ra, { unit: obj.unit, mistakes: [{ value: D, message: "Das ist der Durchmesser. Der Radius ist die Hälfte." }] })),
        txt("Innenradius r₂ = ", egap(ri, { unit: obj.unit, mistakes: [{ value: D - b, message: "Die Ringbreite wird vom Außenradius abgezogen, nicht vom Durchmesser." }, { value: ra - 2 * b, message: "Vom Radius geht die Ringbreite nur einmal ab." }] })),
        txt("A ≈ ", rgap(A, ad, { unit: obj.unit + "²", mistakes: [{ value: PI * (D * D - (D - 2 * b) ** 2), message: "Du hast mit den Durchmessern statt mit den Radien gerechnet." }, { value: PI * b * b, message: "$\\pi \\cdot (\\text{Breite})^2$ ist keine Ringfläche. Rechne großer Kreis minus kleiner Kreis." }, { value: PI * ra * ra, message: "Das Loch fehlt noch." }], pi314: 3.14 * (ra * ra - ri * ri) })),
      ], `Der Außendurchmesser ist ${u(D, obj.unit)}, die ${obj.w} ${u(b, obj.unit)}. Wie kommst du vom Durchmesser auf den Außenradius?`, `r₁ = ${u(ra, obj.unit)}; r₂ = ${u(ra, obj.unit)} − ${u(b, obj.unit)} = ${u(ri, obj.unit)}; A = π · (${usq(ra, obj.unit)} − ${usq(ri, obj.unit)}) ≈ ${ux(A, ad, obj.unit + "²")}`,
      [W("Radien", `Halbieren, dann ${obj.w} abziehen.`, [`r₁ = ${u(ra, obj.unit)}, r₂ = ${u(ri, obj.unit)}`]), W("Fläche", "Großer minus kleiner Kreis.", [`A = π · (${u(clean(ra * ra), obj.unit + "²")} − ${u(clean(ri * ri), obj.unit + "²")}) ≈ ${ux(A, ad, obj.unit + "²")}`])])],
      context: obj.ctx,
    };
  }
  // Stufe 3: Anteil des Rings in Prozent
  const obj = pick(rng, [
    { t: "Eine Zielscheibe hat den Radius {R}. Der äußerste Ring beginnt bei {ri}.", q: "Wie viel Prozent der Scheibe nimmt der äußerste Ring ein?", unit: "cm", R: [10, 40], ctx: "Zielscheibe", outer: true },
    { t: "Ein rundes Verbotsschild hat den Radius {R}. Der rote Rand beginnt bei {ri} vom Mittelpunkt.", q: "Wie viel Prozent der Schildfläche sind rot?", unit: "cm", R: [20, 45], ctx: "Schild", outer: true },
    { t: "Eine CD hat den Radius {R}. Das Loch in der Mitte hat den Durchmesser {di}.", q: "Wie viel Prozent der Kreisfläche fehlen durch das Loch?", unit: "mm", R: [60, 60], ctx: "CD", outer: false, hole: 15 },
    { t: "Eine Mini-CD hat den Radius {R}. Das Loch in der Mitte hat den Durchmesser {di}.", q: "Wie viel Prozent der Kreisfläche fehlen durch das Loch?", unit: "mm", R: [40, 40], ctx: "Mini-CD", outer: false, hole: 15 },
    { t: "Ein runder Garten hat den Radius {R}. Ein Weg führt am Rand entlang, innen bleibt ein Kreis mit dem Radius {ri} für den Rasen.", q: "Wie viel Prozent der Gartenfläche nimmt der Weg ein?", unit: "m", R: [8, 20], ctx: "Garten", outer: true },
    { t: "Bei einer Dartscheibe hat der äußere Rand des Doppelrings den Radius {R}. Der Doppelring beginnt bei {ri}.", q: "Wie viel Prozent der Fläche innerhalb des Doppelrings nimmt der Ring selbst ein?", unit: "mm", R: [170, 170], ctx: "Dart", outer: true, ring: 8 },
    { t: "Ein rundes Fenster hat den Radius {R}. Der Rahmen beginnt bei {ri} vom Mittelpunkt.", q: "Wie viel Prozent der Fensterfläche nimmt der Rahmen ein?", unit: "cm", R: [30, 60], ctx: "Fenster", outer: true },
    { t: "Ein Teller hat den Radius {R}. Der Rand beginnt bei {ri} vom Mittelpunkt.", q: "Wie viel Prozent der Tellerfläche sind Rand?", unit: "cm", R: [10, 14], ctx: "Teller", outer: true },
  ]);
  const o3 = obj as typeof obj & { hole?: number; ring?: number };
  const R = randInt(rng, obj.R[0], obj.R[1]);
  const ri = o3.hole ? o3.hole / 2 : o3.ring ? R - o3.ring : obj.outer ? R - randInt(rng, Math.max(1, Math.round(R * 0.08)), Math.max(2, Math.round(R * 0.25))) : randInt(rng, Math.round(R * 0.1), Math.round(R * 0.25));
  const share = obj.outer ? (R * R - ri * ri) / (R * R) : (ri * ri) / (R * R);
  const fig = fitFig(ringItems(c, 3.4, 3.4 * ri / R, { outerLabel: "", innerLabel: "", fill: obj.outer ? "coral" : false, holeFill: obj.outer ? undefined : "coral" }));
  return {
    intro: [txt(obj.t.replace("{R}", u(R, obj.unit)).replace("{ri}", u(ri, obj.unit)).replace("{di}", u(2 * ri, obj.unit))), fig],
    steps: [st2(`${obj.q} Runde ${roundWord(1)}.`, [txt("Anteil ≈ ", rgap(share * 100, 1, { unit: "%", mistakes: [{ value: (1 - share) * 100, message: obj.outer ? "Das ist der innere Kreis. Gefragt ist der Ring." : "Das ist der Ring. Gefragt ist das Loch." }, { value: obj.outer ? ((R - ri) / R) * 100 : (ri / R) * 100, message: "Du hast Radien verglichen. Vergleiche Flächen – die Radien werden quadriert." }, ...(o3.hole ? [{ value: ((2 * ri) ** 2 / (R * R)) * 100, message: "15 mm ist der Durchmesser des Lochs – der Radius ist die Hälfte." }] : [])] }))],
      `Der ganze Kreis hat R = ${u(R, obj.unit)}, der innere ${o3.hole ? `den Durchmesser ${u(2 * ri, obj.unit)}` : `den Radius ${u(ri, obj.unit)}`}. Welche Flächen vergleichst du?`,
      obj.outer ? `Der ganze Kreis hat R² = ${u(R * R, obj.unit + "²")}, der innere r² = ${u(ri * ri, obj.unit + "²")}. Bilde (R² − r²) : R².` : `Der ganze Kreis hat R² = ${u(R * R, obj.unit + "²")}, das Loch r² = ${u(ri * ri, obj.unit + "²")}. Bilde r² : R².`,
      obj.outer ? `(${usq(R, obj.unit)} − ${usq(ri, obj.unit)}) : ${usq(R, obj.unit)} = ${u(clean(R * R - ri * ri), obj.unit + "²")} : ${u(R * R, obj.unit + "²")} ≈ ${fx(share * 100, 1)} %` : `${o3.hole ? `r = ${u(2 * ri, obj.unit)} : 2 = ${u(ri, obj.unit)}; ` : ""}${usq(ri, obj.unit)} : ${usq(R, obj.unit)} = ${u(clean(ri * ri), obj.unit + "²")} : ${u(R * R, obj.unit + "²")} ≈ ${fx(share * 100, 1)} %`,
      [W("Flächen", "Beide Flächen enthalten π – im Bruch kürzt es sich.", [obj.outer ? `π · (${usq(R, obj.unit)} − ${usq(ri, obj.unit)}) : (π · ${usq(R, obj.unit)})` : `π · ${usq(ri, obj.unit)} : (π · ${usq(R, obj.unit)})`]), W("Prozent", "Mal 100.", [`≈ ${fx(share * 100, 1)} %`])])],
    context: obj.ctx,
  };
}

// kreisflaeche-zusammengesetzt ---------------------------------------------------

/** Faktor-Term „☐ · r² + ☐ · π · r²“ als Formel mit zwei Lücken */
function coefGap(v: number, other: number, msgs: { value: number; message: string }[] = []): NumberGap {
  const gap: NumberGap = { gap: "number", answer: v, decimal: true, signed: true };
  const ms = msgs.filter((x) => Math.abs(x.value - v) > 1e-9).map((x) => ({ value: x.value, message: x.message }));
  void other;
  if (ms.length) gap.mistakes = ms;
  return gap;
}

interface Shape3 { name: string; intro: string; items: (s: number) => FigureItem[]; a: [number, number]; u?: [number, number] }

const SHAPES3: Shape3[] = [
  {
    name: "Kleeblatt", intro: "Ein Kleeblatt besteht aus einem Quadrat mit der Seite 2r und vier Halbkreisen mit dem Radius r auf den Seiten.",
    a: [4, 2], u: [0, 4],
    items: (s) => [
      { k: "polygon", points: [...arcPts([0, -s], s, 0, 180), ...arcPts([-s, 0], s, 90, 180), ...arcPts([0, s], s, 180, 180), ...arcPts([s, 0], s, 270, 180)], fill: true },
      { k: "polygon", points: [[-s, -s], [s, -s], [s, s], [-s, s]], color: "muted" },
      { k: "segment", from: [0, -s], to: [s, -s], label: "r" },
    ],
  },
  {
    name: "Loch", intro: "Aus einem Quadrat mit der Seite 2r wird ein Kreis mit dem Radius r ausgeschnitten.",
    a: [4, -1],
    items: (s) => [
      // Vieleck mit Loch: Quadratrand ab dem Berührpunkt (s, 0) im Uhrzeigersinn (Bildschirm, y nach unten), dann der Kreis
      // gegen den Uhrzeigersinn (arcPts mit +360 läuft auf dem Bildschirm gegen den Uhrzeigersinn) – Naht hat die Länge 0
      { k: "polygon", points: [[s, 0], [s, s], [-s, s], [-s, -s], [s, -s], [s, 0], ...arcPts([0, 0], s, 0, 360)], fill: true },
      { k: "polygon", points: [[-s, -s], [s, -s], [s, s], [-s, s]] },
      { k: "circle", center: [0, 0], r: s },
      { k: "segment", from: [0, 0], to: [s, 0], label: "r" },
      { k: "point", at: [0, 0] },
    ],
  },
  {
    name: "Stern", intro: "Aus einem Quadrat mit der Seite 2r werden an den Ecken vier Viertelkreise mit dem Radius r ausgeschnitten.",
    a: [4, -1], u: [0, 2],
    items: (s) => [
      { k: "polygon", points: [...arcPts([s, -s], s, 180, 90), ...arcPts([s, s], s, 90, 90), ...arcPts([-s, s], s, 0, 90), ...arcPts([-s, -s], s, 270, 90)], fill: true },
      { k: "polygon", points: [[-s, -s], [s, -s], [s, s], [-s, s]], color: "muted" },
      { k: "segment", from: [s, -s], to: [0, -s], label: "r" },
    ],
  },
  {
    name: "Blatt", intro: "In einem Quadrat mit der Seite r schneiden sich zwei Viertelkreise mit dem Radius r (Mittelpunkte: gegenüberliegende Ecken). Das Blatt ist die gemeinsame Fläche.",
    a: [-1, 0.5], u: [0, 1],
    items: (s) => {
      const t = 2 * s;
      return [
        { k: "polygon", points: [...arcPts([0, t], t, 0, 90), ...arcPts([t, 0], t, 180, 90)], fill: true },
        { k: "polygon", points: [[0, 0], [t, 0], [t, t], [0, t]], color: "muted" },
        { k: "segment", from: [0, t], to: [t, t], label: "r" },
      ];
    },
  },
  {
    name: "Rundbogenfenster", intro: "Ein Fenster besteht aus einem Quadrat mit der Seite 2r und einem aufgesetzten Halbkreis.",
    a: [4, 0.5], u: [6, 1],
    items: (s) => [
      { k: "polygon", points: [[-s, 0], [s, 0], [s, 2 * s], [-s, 2 * s]], fill: true },
      { k: "polygon", points: [...arcPts([0, 0], s, 0, 180)], fill: "coral" },
      { k: "segment", from: [0, 0], to: [s, 0], label: "r" },
      { k: "point", at: [0, 0] },
    ],
  },
  {
    name: "Halbkreise", intro: "Aus einem Halbkreis mit dem Radius r werden zwei kleine Halbkreise mit dem Radius r : 2 ausgeschnitten.",
    a: [0, 0.25], u: [0, 2],
    items: (s) => [
      { k: "polygon", points: [...arcPts([0, 0], s, 0, 180), ...arcPts([-s / 2, 0], s / 2, 180, -180), ...arcPts([s / 2, 0], s / 2, 180, -180)], fill: true },
      { k: "segment", from: [0, 0], to: [s, 0], label: "r" },
      { k: "point", at: [0, 0] },
    ],
  },
  {
    name: "Tor", intro: "Aus einem Quadrat mit der Seite 2r wird unten ein Halbkreis mit dem Radius r ausgeschnitten (Tordurchfahrt).",
    a: [4, -0.5], u: [6, 1],
    items: (s) => [
      { k: "polygon", points: [[-s, 0], [s, 0], [s, 2 * s], ...arcPts([0, 2 * s], s, 0, 180), [-s, 2 * s]], fill: true },
      { k: "segment", from: [0, 2 * s], to: [s, 2 * s], label: "r" },
      { k: "point", at: [0, 2 * s] },
    ],
  },
  {
    name: "Stadion", intro: "Ein Stadion besteht aus einem Quadrat mit der Seite 2r und zwei Halbkreisen mit dem Radius r links und rechts.",
    a: [4, 1], u: [4, 2],
    items: (s) => [
      { k: "polygon", points: [...arcPts([s, 0], s, 90, -180), ...arcPts([-s, 0], s, 270, -180)], fill: true },
      { k: "segment", from: [s, -s], to: [s, s], dashed: true, color: "muted" },
      { k: "segment", from: [-s, -s], to: [-s, s], dashed: true, color: "muted" },
      { k: "segment", from: [s, 0], to: [2 * s, 0], label: "r" },
      { k: "point", at: [s, 0] },
    ],
  },
  {
    name: "Viertelkreis", intro: "Ein Viertelkreis hat den Radius r.",
    a: [0, 0.25], u: [2, 0.5],
    items: (s) => [
      { k: "polygon", points: [[0, 0], ...arcPts([0, 0], 2 * s, 0, 90)], fill: true },
      { k: "segment", from: [0, 0], to: [2 * s, 0], label: "r" },
    ],
  },
  {
    name: "Kreis ohne Quadrat", intro: "Aus einem Kreis mit dem Radius r wird das größte Quadrat ausgeschnitten, dessen Ecken auf dem Kreis liegen.",
    a: [-2, 1],
    items: (s) => {
      const t = 1.6 * s;
      const sq: Pt[] = [[0, -t], [-t, 0], [0, t], [t, 0]];
      return [
        { k: "polygon", points: [...arcPts([0, 0], t, 90, 360), ...sq.slice(1).reverse(), [0, -t]], fill: true },
        { k: "circle", center: [0, 0], r: t },
        { k: "polygon", points: sq },
        { k: "segment", from: [0, 0], to: [0, -t], label: "r", dashed: true },
        { k: "point", at: [0, 0] },
      ];
    },
  },
  {
    name: "Mond", intro: "Aus einem Halbkreis mit dem Radius 2r wird ein Halbkreis mit dem Radius r ausgeschnitten (siehe Skizze).",
    a: [0, 1.5], u: [2, 3],
    items: (s) => [
      { k: "polygon", points: [...arcPts([0, 0], 2 * s, 0, 180), ...arcPts([-s, 0], s, 180, -180)], fill: true },
      { k: "segment", from: [-s, 0], to: [0, 0], label: "r", dashed: true, color: "muted" },
      { k: "segment", from: [0, 0], to: [2 * s, 0], label: "2r" },
      { k: "point", at: [0, 0] },
    ],
  },
  {
    name: "Flachbogen", intro: "Ein Fenster besteht aus einem Rechteck (Breite 2r, Höhe r) und einem aufgesetzten Halbkreis.",
    a: [2, 0.5], u: [4, 1],
    items: (s) => [
      { k: "polygon", points: [[-s, 0], [s, 0], [s, s], [-s, s]], fill: true },
      { k: "polygon", points: [...arcPts([0, 0], s, 0, 180)], fill: "coral" },
      { k: "segment", from: [0, 0], to: [s, 0], label: "r" },
      { k: "point", at: [0, 0] },
    ],
  },
];

/** Term „4 · r² − π · r²“: 0-Glieder weg, „1 ·“ weg, „+ −“ → „−“ */

function termText(c0: number, c1: number, pow: "r²" | "r"): string {
  const parts: { c: number; t: string }[] = [];
  if (c0 !== 0) parts.push({ c: c0, t: pow });
  if (c1 !== 0) parts.push({ c: c1, t: `π · ${pow}` });
  return parts.map((p, i) => {
    const a = Math.abs(p.c);
    const body = a === 1 ? p.t : `${fmt(a)} · ${p.t}`;
    return i === 0 ? (p.c < 0 ? "−" : "") + body : (p.c < 0 ? " − " : " + ") + body;
  }).join("") || "0";
}

function zusammengesetzt(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "m", "dm"]);
  if (level === 1) {
    const a = randInt(rng, 3, 12);
    const b = randInt(rng, 2, 10);
    const top = rng() < 0.5; // Halbkreis auf der Seite a (oben) oder b (rechts)
    const dd = top ? a : b;
    const k = 6 / Math.max(a, b);
    const W_ = a * k, H = b * k;
    const items: FigureItem[] = [{ k: "polygon", points: [[0, 0], [W_, 0], [W_, H], [0, H]], fill: true, sideLabels: top ? [null, u(b, unit), null, null] : [u(a, unit), null, null, u(b, unit)] }];
    if (top) {
      items.push({ k: "polygon", points: arcPts([W_ / 2, 0], W_ / 2, 0, 180), fill: "coral" });
      items.push({ k: "segment", from: [0, H + 0.8], to: [W_, H + 0.8], label: u(a, unit), color: "muted" });
    } else {
      items.push({ k: "polygon", points: arcPts([W_, H / 2], H / 2, -90, 180), fill: "coral" });
    }
    const Ar = a * b, Ah = (PI * dd * dd) / 8;
    return {
      intro: [txt(`Die Figur besteht aus einem Rechteck (${u(a, unit)} × ${u(b, unit)}) und einem Halbkreis auf der ${top ? "oberen" : "rechten"} Seite.`), fitFig(items)],
      steps: [st2(`Berechne den Flächeninhalt in Teilschritten. Runde ${roundWord(2)}.`, [
        txt("Rechteck: ", egap(Ar, { unit: unit + "²", mistakes: [{ value: 2 * (a + b), message: "Das ist der Umfang des Rechtecks." }] })),
        txt("Halbkreis: ", rgap(Ah, 2, { unit: unit + "²", mistakes: [{ value: (PI * dd * dd) / 2, message: `Der Radius ist die Hälfte von ${u(dd, unit)}.` }, { value: (PI * dd * dd) / 4, message: "Das ist der ganze Kreis. Nur die Hälfte gehört zur Figur." }, { value: (PI * dd) / 2, message: "Das ist der halbe Umfang, keine Fläche." }], pi314: (3.14 * dd * dd) / 8 })),
        txt("ganze Figur: ", rgap(Ar + Ah, 2, { unit: unit + "²", mistakes: [{ value: Ar + (PI * dd * dd) / 4, message: "Beim Halbkreis nur die halbe Kreisfläche addieren." }, { value: Ar - Ah, message: "Der Halbkreis wird angesetzt, also addiert." }], pi314: Ar + (3.14 * dd * dd) / 8 })),
      ], `Der Halbkreis sitzt auf der ${top ? u(a, unit) : u(b, unit)} langen Seite. Wie groß ist sein Radius?`, `Der Radius des Halbkreises ist ${u(dd, unit)} : 2 = ${u(dd / 2, unit)}. Was ergibt π · r² : 2?`,
      `Rechteck ${u(Ar, unit + "²")}; Halbkreis: r = ${u(dd / 2, unit)}, π · ${usq(dd / 2, unit)} : 2 ≈ ${ux(Ah, 2, unit + "²")}; zusammen ≈ ${ux(Ar + Ah, 2, unit + "²")}`,
      [W("Rechteck", "a · b", [`${u(a, unit)} · ${u(b, unit)} = ${u(Ar, unit + "²")}`]), W("Halbkreis", `r = ${u(dd, unit)} : 2 = ${u(dd / 2, unit)}`, [`π · ${usq(dd / 2, unit)} : 2 ≈ ${ux(Ah, 2, unit + "²")}`]), W("Summe", "Addieren.", [`≈ ${ux(Ar + Ah, 2, unit + "²")}`])])],
    };
  }
  if (level === 2) {
    const a = randInt(rng, 4, 14);
    const sq = rng() < 0.5;
    const b = sq ? a : randInt(rng, 2, a - 1);
    const k = 6 / a;
    const Wd = a * k, Hd = b * k;
    // Viertelkreis (Radius b) an der Ecke unten links ausgeschnitten (y nach unten: Ecke [0, Hd])
    const pts: Pt[] = sq ? [[Wd, Hd], [Wd, 0], ...arcPts([0, Hd], Hd, 90, -90)] : [[Hd, Hd], [Wd, Hd], [Wd, 0], ...arcPts([0, Hd], Hd, 90, -90)];
    const items: FigureItem[] = [
      { k: "polygon", points: pts, fill: true },
      { k: "arc", center: [0, Hd], r: Hd, from: 0, to: 90, color: "coral" },
      { k: "polygon", points: [[0, 0], [Wd, 0], [Wd, Hd], [0, Hd]], color: "muted" },
      { k: "segment", from: [0, -1.4], to: [Wd, -1.4], label: u(a, unit), color: "muted" },
      { k: "segment", from: [-1.4, 0], to: [-1.4, Hd], color: "muted" },
      // senkrechtes Maß als freier Text links neben der Maßlinie (eine Segment-Beschriftung säße auf der Linie)
      { k: "text", at: [-1.4 - 0.4 - 0.13 * u(b, unit).length, Hd / 2], text: u(b, unit) },
    ];
    const A = a * b - (PI * b * b) / 4;
    const U = 2 * a + (PI * b) / 2;
    return {
      intro: [txt(sq ? `Aus einem Quadrat mit der Seite ${u(a, unit)} ist ein Viertelkreis mit dem Radius ${u(b, unit)} ausgeschnitten.` : `Aus einem Rechteck (${u(a, unit)} × ${u(b, unit)}) ist ein Viertelkreis mit dem Radius ${u(b, unit)} ausgeschnitten.`), fitFig(items)],
      steps: [st2(`Berechne Flächeninhalt und Umfang der gefärbten Figur. Runde ${roundWord(1)}.`, [
        txt("A ≈ ", rgap(A, 1, { unit: unit + "²", mistakes: [{ value: a * b - PI * b * b, message: "Ausgeschnitten ist nur ein Viertelkreis." }, { value: a * b + (PI * b * b) / 4, message: "Der Viertelkreis fehlt – also abziehen." }, { value: (PI * b * b) / 4, message: "Das ist der Viertelkreis selbst." }], pi314: a * b - (3.14 * b * b) / 4 })),
        txt("u ≈ ", rgap(U, 1, { unit, mistakes: [{ value: 2 * (a + b), message: "Die Ecke ist ausgeschnitten: Statt zweier Strecken läuft dort der Bogen." }, { value: 2 * a + PI * b, message: "Der Bogen ist nur ein Viertel des Kreisumfangs." }, { value: 2 * a + 2 * b + (PI * b) / 2, message: "Die beiden Strecken an der ausgeschnittenen Ecke gehören nicht mehr zum Rand." }], pi314: 2 * a + (3.14 * b) / 2 })),
      ], `Der Viertelkreis hat r = ${u(b, unit)} und wird ausgeschnitten. Welche Strecken am Rand bleiben übrig?`, `Der Bogen ist ein Viertel von 2 · π · ${u(b, unit)} und ersetzt die innere Ecke. ${a === b ? "Welche zwei geraden Kanten kommen dazu?" : "Welche geraden Kanten bleiben übrig?"}`,
      `A = ${u(a, unit)} · ${u(b, unit)} − π · ${usq(b, unit)} : 4 ≈ ${ux(A, 1, unit + "²")}; u = 2 · ${u(a, unit)} + π · ${u(b, unit)} : 2 ≈ ${ux(U, 1, unit)}`,
      [W("Fläche", "Rechteck minus Viertelkreis.", [`A = ${u(a, unit)} · ${u(b, unit)} − π · ${usq(b, unit)} : 4 ≈ ${ux(A, 1, unit + "²")}`]), W("Rand", a === b ? `Oben ${u(a, unit)}, rechts ${u(b, unit)} – dazu der Viertelbogen.` : `Oben ${u(a, unit)}, rechts ${u(b, unit)}, unten ${u(a - b, unit)} – dazu der Viertelbogen.`, [`u = ${u(a, unit)} + ${u(b, unit)}${a === b ? "" : ` + ${u(a - b, unit)}`} + π · ${u(b, unit)} : 2 = 2 · ${u(a, unit)} + π · ${u(b, unit)} : 2 ≈ ${ux(U, 1, unit)}`])])],
    };
  }
  // Stufe 3: Term in r und Zahlenwert
  const sh = pick(rng, SHAPES3);
  const r = niceR(rng, 2, 12);
  const [a0, a1] = sh.a;
  const A = a0 * r * r + a1 * PI * r * r;
  const mistakesA = a0 === 4 ? [{ value: 2, message: "Die Quadratseite ist 2r – ihr Quadrat ist $(2r)^2 = 4r^2$." }] : a0 < 0 ? [{ value: -a0, message: "Das Vieleck wird hier abgezogen: negativer Faktor." }] : [];
  const circMist = [{ value: -a1, message: a1 < 0 ? "Ausgeschnittene Kreisteile werden abgezogen: negativer Faktor." : "Angesetzte Kreisteile werden addiert: positiver Faktor." }, { value: a1 * 2, message: "Halbkreise sind $\\pi \\cdot r^2 : 2$, Viertelkreise $\\pi \\cdot r^2 : 4$ – zähle die Anteile genau." }];
  const termA = termText(a0, a1, "r²");
  const areaMath = a0 === 0
    ? m`A = ${coefGap(a1, 0, circMist)} \cdot \pi r^2`
    : m`A = ${coefGap(a0, a1, mistakesA)} \cdot r^2 + ${coefGap(a1, a0, circMist)} \cdot \pi r^2`;
  const steps = [
    st2(a0 === 0 ? "Gib den Flächeninhalt als Vielfaches von π r² an." : "Gib den Flächeninhalt als Term in r an (Abziehen = negativer Faktor).", [areaMath],
      `Zerlege die Figur „${sh.name}“ in ihre Teile (Vieleck und Kreisteile). Welche Teile gehören zur gefärbten Fläche dazu, und wird ein Teil ausgeschnitten?`,
      `${sh.intro} Schreibe für jedes Teil die Fläche mit r auf: Vieleck als Vielfaches von $r^2$, Kreisteile als Vielfaches von $\\pi \\cdot r^2$.`,
      `A = ${termA}`,
      [W("Zerlegen", sh.intro), W("Term", "Vieleck-Anteil und Kreis-Anteil getrennt aufschreiben.", [`A = ${termA}`])]),
  ];
  if (sh.u) {
    const [u0, u1] = sh.u;
    const uMist = [{ value: u1 * 2, message: "Halbkreisbögen sind $\\pi \\cdot r$ lang, Viertelbögen $\\pi \\cdot r : 2$." }];
    const uMath = u0 === 0 ? m`u = ${coefGap(u1, 0, uMist)} \cdot \pi r` : m`u = ${coefGap(u0, u1)} \cdot r + ${coefGap(u1, u0, uMist)} \cdot \pi r`;
    steps.push(st(u0 === 0 ? "Gib den Umfang als Vielfaches von π r an." : "Gib den Umfang als Term in r an.", [uMath],
      `In der Figur „${sh.name}“: Fahre den Rand in 1 Durchgang ab. Welche Strecken, welche Bögen?`, `u = ${termText(u0, u1, "r")}`,
      [W("Rand", "Nur die Linien, die außen herum laufen."), W("Term", "Strecken und Bögen addieren.", [`u = ${termText(u0, u1, "r")}`])]));
  }
  const rr = clean(r * r);
  const onlyPoly = a0 * rr, onlyCirc = a1 * PI * rr;
  steps.push(st2(`Berechne den Flächeninhalt für r = ${u(r, unit)}. Runde ${roundWord(1)}.`, [txt("A ≈ ", rgap(A, 1, {
    unit: unit + "²",
    mistakes: [
      ...(a0 !== 0 ? [{ value: onlyCirc, message: "Das ist nur der Kreis-Anteil – der Vieleck-Anteil fehlt." }, { value: Math.abs(onlyPoly), message: "Das ist nur der Vieleck-Anteil – der Kreis-Anteil fehlt." }] : []),
      { value: a0 * r + a1 * PI * r, message: "r muss quadriert werden." },
    ],
    pi314: a0 * rr + a1 * 3.14 * rr,
  }))],
  `Der Term enthält r². Was ergibt ${u(r, unit)} · ${u(r, unit)}?`, `r² = ${usq(r, unit)} = ${u(rr, unit + "²")}. Setze das in den Term ein.`, `A = ${termA.replace(/r²/g, usq(r, unit))} ≈ ${ux(A, 1, unit + "²")}`,
  [W("Einsetzen", `r = ${u(r, unit)}, r² = ${u(rr, unit + "²")}.`, [`A = ${termA.replace(/r²/g, u(rr, unit + "²"))} ≈ ${ux(A, 1, unit + "²")}`]), W("Runden", "Erst am Ende runden.")]));
  return { intro: [txt(sh.intro), fitFig(sh.items(2.2))], steps, context: sh.name };
}

// kreisflaeche-sachaufgaben ------------------------------------------------------

/** zwei runde Pizzen maßstäblich nebeneinander, Durchmesser darunter (die Preise bleiben im Text) */
function twoPizzas(d1: number, d2: number): SketchContent {
  // beide liegen auf derselben Grundlinie, die Durchmesser stehen auf einer Höhe darunter
  const R2 = 2.2, R1 = (R2 * d1) / d2, y0 = 1.3, x1 = 0.6 + R1, x2 = x1 + R1 + 0.9 + R2;
  const pie = (x: number, R: number, d: number): SketchItem[] => [
    { k: "circle", center: [x, y0 + R], r: R, fill: "accent" },
    { k: "dim", from: [x - R, y0 - 0.45], to: [x + R, y0 - 0.45], offset: 0, label: `${d} cm` },
  ];
  return sk(x2 + R2 + 0.6, y0 + 2 * R2 + 0.4, [...pie(x1, R1, d1), ...pie(x2, R2, d2)]);
}

/** Grundriss a × b (maßstäblich) mit rundem Teil (Radius r) in der Mitte; Maße am Rand, keine Flächen */
function planWithCircle(a: number, b: number, r: number): SketchContent {
  const base = rectangle({ size: [a, b], wLabel: `${fmt(a)} m`, hLabel: `${fmt(b)} m` });
  const k = Math.min(7 / a, 4 / b), x = 1.6, y = 1.2;
  return { ...base, items: [...base.items, { k: "circle", center: [x + (a * k) / 2, y + (b * k) / 2], r: r * k, fill: "coral", color: "coral", radius: { angle: 35, label: `${fmt(r)} m` }, dot: true }] };
}

function flaecheSach(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, [
      { t: "Für einen runden Tisch mit {d} Durchmesser soll eine Tischdecke genäht werden, die genau die Platte bedeckt.", q: "Wie viel Stoff wird gebraucht", unit: "m", lo: 0.8, hi: 1.6, ctx: "Tischdecke" },
      { t: "Ein rundes Trampolin mit {d} Durchmesser bekommt eine Abdeckplane.", q: "Wie groß ist die Plane mindestens", unit: "m", lo: 2.4, hi: 4.3, ctx: "Trampolin" },
      { t: "Der Boden eines runden Planschbeckens ({d} Durchmesser) wird mit Folie ausgelegt.", q: "Wie viel Folie braucht man mindestens", unit: "m", lo: 1.5, hi: 3.6, ctx: "Planschbecken" },
      { t: "Ein rundes Blumenbeet mit {d} Durchmesser soll mit Rindenmulch bedeckt werden.", q: "Wie groß ist die Fläche", unit: "m", lo: 1.2, hi: 4, ctx: "Beet" },
      { t: "Für eine Tortenform mit {d} Durchmesser wird Backpapier für den Boden zugeschnitten.", q: "Wie viel Backpapier ist das", unit: "cm", lo: 18, hi: 30, ctx: "Torte" },
      { t: "Ein runder Hubschrauberlandeplatz ({d} Durchmesser) wird neu gestrichen.", q: "Wie groß ist die Fläche", unit: "m", lo: 16, hi: 30, ctx: "Landeplatz" },
      { t: "Ein runder Teppich für ein Kinderzimmer hat {d} Durchmesser.", q: "Wie groß ist seine Fläche", unit: "m", lo: 1, hi: 2.4, ctx: "Teppich" },
    ]);
    const dv = c.unit === "m" ? decIn(rng, c.lo, c.hi, 1) : randInt(rng, c.lo, c.hi);
    const A = (PI * dv * dv) / 4;
    const d = placesFor(A);
    return {
      intro: [txt(c.t.replace("{d}", u(dv, c.unit)))],
      steps: [st2(`${c.q}? Runde ${roundWord(d)}.`, [txt("A ≈ ", rgap(A, d, { unit: c.unit + "²", mistakes: [{ value: PI * dv * dv, message: "Du hast mit dem Durchmesser gerechnet. In A = π · r² steht der Radius." }, { value: PI * dv, message: "Das ist der Umfang." }, { value: (PI * dv * dv) / 2, message: "$r^2$ heißt $(d : 2)^2 = d^2 : 4$." }], pi314: (3.14 * dv * dv) / 4 }))],
        `Der Durchmesser ist ${u(dv, c.unit)}. Welcher Radius gehört zu A = π · r²?`, `Der Radius ist ${u(dv, c.unit)} : 2 = ${u(dv / 2, c.unit)}. Was ergibt π · r²?`, `r = ${u(dv / 2, c.unit)}; A = π · ${usq(dv / 2, c.unit)} ≈ ${ux(A, d, c.unit + "²")}`,
        [W("Radius", "Durchmesser halbieren.", [`r = ${u(dv / 2, c.unit)}`]), W("Fläche", "A = π · r².", [`A = π · ${usq(dv / 2, c.unit)} ≈ ${ux(A, d, c.unit + "²")}`])])],
      context: c.ctx,
    };
  }
  if (level === 2) {
    const shop = pick(rng, ["In einer Pizzeria", "Am Imbiss", "Beim Lieferdienst", "Am Stand beim Schulfest", "Im Café am Markt", "In der Mensa"]);
    let d1 = 0, d2 = 0, p1 = 0, p2 = 0, q1 = 0, q2 = 0;
    for (let t = 0; t < 100; t++) {
      d1 = pick(rng, [24, 26, 28, 30]); d2 = pick(rng, [32, 36, 40, 45]);
      p1 = randInt(rng, 12, 20) * 0.5; p2 = clean(p1 + randInt(rng, 2, 12) * 0.5);
      q1 = (PI * d1 * d1) / 4 / p1; q2 = (PI * d2 * d2) / 4 / p2;
      if (Math.abs(q1 - q2) / Math.min(q1, q2) > 0.06 && Math.round(q1) !== Math.round(q2)) break;
    }
    const euro = (v: number) => `${v.toFixed(2).replace(".", ",")} €`;
    const better = q1 > q2 ? 0 : 1;
    const opts = [`die kleine (${d1} cm)`, `die große (${d2} cm)`];
    return {
      intro: [txt(`${shop} kostet eine Pizza mit ${d1} cm Durchmesser ${euro(p1)}, eine mit ${d2} cm kostet ${euro(p2)}.`), keyless(twoPizzas(d1, d2))],
      steps: [
        st2(`Wie viel Pizza bekommt man jeweils für 1 €? Runde ${roundWord(0)}.`, [
          txt("klein: ", rgap(q1, 0, { unit: "cm² pro €", mistakes: [{ value: (PI * d1 * d1) / p1, message: "Du hast mit dem Durchmesser statt mit dem Radius gerechnet." }, { value: (PI * d1) / p1, message: "Das ist der Umfang pro Euro, gefragt ist die Fläche." }, { value: p1 / ((PI * d1 * d1) / 4), message: "Umgekehrt: Fläche durch Preis." }] })),
          txt("groß: ", rgap(q2, 0, { unit: "cm² pro €", mistakes: [{ value: (PI * d2 * d2) / p2, message: "Du hast mit dem Durchmesser statt mit dem Radius gerechnet." }, { value: (PI * d2) / p2, message: "Das ist der Umfang pro Euro, gefragt ist die Fläche." }] })),
        ], `Die kleine Pizza hat ${d1} cm Durchmesser und kostet ${euro(p1)}. Wie groß ist ihre Fläche, bevor du durch den Preis teilst?`, `Die kleine Pizza hat die Fläche π · (${fmt(d1 / 2)} cm)² ≈ ${fx((PI * d1 * d1) / 4, 0)} cm². Teile sie durch ${euro(p1)}.`, `klein: π · (${fmt(d1 / 2)} cm)² : ${euro(p1)} ≈ ${fx(q1, 0)} cm² pro €; groß: π · (${fmt(d2 / 2)} cm)² : ${euro(p2)} ≈ ${fx(q2, 0)} cm² pro €`,
        [W("Flächen", "A = π · r².", [`klein: A = π · (${fmt(d1 / 2)} cm)² ≈ ${fx((PI * d1 * d1) / 4, 0)} cm²`, `groß: A = π · (${fmt(d2 / 2)} cm)² ≈ ${fx((PI * d2 * d2) / 4, 0)} cm²`]), W("Pro Euro", "Durch den Preis teilen.", [`${fx(q1, 0)} cm² bzw. ${fx(q2, 0)} cm²`])]),
        st("Welche Pizza ist pro Euro günstiger?", [choiceWith(rng, opts[better], [{ option: opts[1 - better], message: "Vergleiche die Werte „cm² pro €“: Mehr Fläche für 1 € ist günstiger." }, { option: "beide gleich", message: "Die Werte pro Euro sind verschieden." }])],
          `Bei ${d1} cm und ${d2} cm Durchmesser: Wo gibt es je Euro mehr Fläche?`, `${opts[better]}: ${fx(Math.max(q1, q2), 0)} cm² pro € statt ${fx(Math.min(q1, q2), 0)} cm².`,
          [W("Vergleich", "Größerer Wert pro Euro = günstiger."), W("Ergebnis", opts[better])]),
      ],
      context: shop,
    };
  }
  const c = pick(rng, [
    { t: "Ein Fußballfeld ist {a} × {b} groß. Der Anstoßkreis hat den Radius 9,15 m.", q: "Wie viel Prozent des Feldes nimmt der Anstoßkreis ein?", a: [100, 110], b: [64, 75], r: 9.15, ctx: "Fußball" },
    { t: "Ein Garten ist {a} × {b} groß. Darin steht ein rundes Trampolin mit dem Radius {r}.", q: "Wie viel Prozent der Gartenfläche bedeckt das Trampolin?", a: [12, 25], b: [8, 15], r: [1.5, 2.2], ctx: "Trampolin" },
    { t: "Eine Rasenfläche ist {a} × {b} groß. In der Mitte liegt ein rundes Blumenbeet mit dem Radius {r}.", q: "Wie viel Prozent der Rasenfläche nimmt das Beet ein?", a: [15, 30], b: [10, 20], r: [2, 4], ctx: "Beet" },
    { t: "Ein Marktplatz ist {a} × {b} groß. Ein runder Brunnen hat den Radius {r}.", q: "Wie viel Prozent des Platzes nimmt der Brunnen ein?", a: [40, 80], b: [30, 50], r: [3, 6], ctx: "Brunnen" },
    { t: "Ein Kinderzimmer ist {a} × {b} groß. Ein runder Teppich hat den Radius {r}.", q: "Wie viel Prozent des Bodens bedeckt der Teppich?", a: [3, 5], b: [3, 4], r: [0.6, 1.2], ctx: "Teppich" },
    { t: "Ein Schulhof ist {a} × {b} groß. Ein kreisrundes Spielfeld hat den Radius {r}.", q: "Wie viel Prozent des Schulhofs nimmt das Spielfeld ein?", a: [50, 90], b: [30, 60], r: [5, 9], ctx: "Schulhof" },
  ]);
  const a = typeof c.a[0] === "number" && c.a[1] - c.a[0] < 5 ? decIn(rng, c.a[0], c.a[1], 1) : randInt(rng, c.a[0], c.a[1]);
  const b = c.b[1] - c.b[0] < 5 ? decIn(rng, c.b[0], Math.min(c.b[1], a), 1) : randInt(rng, c.b[0], Math.min(c.b[1], a));
  const r = typeof c.r === "number" ? c.r : decIn(rng, c.r[0], c.r[1], 1);
  const share = (PI * r * r) / (a * b) * 100;
  return {
    intro: [txt(c.t.replace("{a}", `${fmt(a)} m`).replace("{b}", `${fmt(b)} m`).replace("{r}", `${fmt(r)} m`)), keyless(planWithCircle(a, b, r))],
    steps: [st2(`${c.q} Runde ${roundWord(1)}.`, [txt("Anteil ≈ ", rgap(share, 1, { unit: "%", alts: [roundTo(PI * r * r, 2) / (a * b) * 100, roundTo(PI * r * r, 1) / (a * b) * 100], mistakes: [{ value: (2 * PI * r) / (a * b) * 100, message: "Das ist der Umfang des Kreises – du brauchst seine Fläche." }, { value: (PI * r * r) / (a * b), message: "Das ist der Anteil als Dezimalzahl. Mal 100 ergibt Prozent." }, { value: (PI * 4 * r * r) / (a * b) * 100, message: "In A = π · r² steht der Radius, nicht der Durchmesser." }] }))],
      `Der Kreis hat r = ${fmt(r)} m, das Rechteck ${fmt(a)} m × ${fmt(b)} m. Welchen Anteil davon nimmt der Kreis ein?`, `Der Kreis hat die Fläche π · (${fmt(r)} m)² ≈ ${fx(PI * r * r, 2)} m². Teile sie durch ${fmt(clean(a * b))} m².`, `π · (${fmt(r)} m)² : (${fmt(a)} m · ${fmt(b)} m) ≈ ${fx(PI * r * r, 2)} m² : ${fmt(clean(a * b))} m² ≈ ${fx(share, 1)} %`,
      [W("Kreis", "A = π · r².", [`A = π · (${fmt(r)} m)² ≈ ${fx(PI * r * r, 2)} m²`]), W("Rechteck", "a · b.", [`A = ${fmt(a)} m · ${fmt(b)} m = ${fmt(clean(a * b))} m²`]), W("Anteil", "Teilen, mal 100.", [`≈ ${fx(share, 1)} %`])])],
    context: c.ctx,
  };
}

// ===========================================================================
// 4.3 Kreisausschnitt, Kreisbogen

/** derselbe Wert, mit π ≈ 3,14 gerechnet (für Werte, die proportional zu π sind) */
const pp = (v: number) => (v * 3.14) / PI;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const reduced = (n: number, d: number): [number, number] => { const g = gcd(n, d); return [n / g, d / g]; };

/** Ausschnitt-Skizze: Radius R = 3,2 Kästchen, Winkel α, Beschriftungen */
function sectorFig(rng: Rng, alpha: number, opts: { angleLabel?: string; rLabel?: string; arc?: boolean; fill?: boolean | "accent" | "coral" | "muted" } = {}): Fig {
  // Lage aus dem Winkel abgeleitet (nicht zufällig): gleiche Aufgabe = gleiche Figur, damit die Wiederholungssperre greift
  void rng;
  const start = [0, 20, 30, 45, 90, 200, 270, 300][Math.round(alpha * 7) % 8];
  return fitFig(sectorItems([0, 0], 3.2, start, alpha, { angleLabel: opts.angleLabel, rLabel: opts.rLabel, arcColor: opts.arc ? "coral" : undefined, fill: opts.fill }));
}

/** Bruch-Gruppe als Formel: \frac{☐}{☐}\pi (π-Vielfaches) oder ohne π */
function fracMath(prefix: string, n: number, d: number, withPi: boolean, suffix = ""): MathContent {
  const [p, q] = reduced(n, d);
  const node = m`${prefix}\frac{${{ gap: "number", answer: p } as NumberGap}}{${{ gap: "number", answer: q } as NumberGap}}${withPi ? "\\,\\pi" : ""}${suffix}`;
  node.groups = [{ kind: "frac", num: 0, den: 1, value: [p, q], reduce: "remark", unsigned: true }];
  return node;
}

// kreisausschnitt-anteil ---------------------------------------------------------

/**
 * Winkel im Bild wie im Text „α = …°“ beschriften; zählt wie die frühere Beschriftung (Fingerabdruck). Bei spitzen Winkeln
 * passt „α = …°“ nicht zwischen die Schenkel (stieße an die Begrenzung): dort nur „α“ am Bogen, der Wert steht im Text.
 */
function alphaNamed(f: Fig, alpha: number): Content {
  if (f.t !== "figure") return f;
  return keyLike({ ...f, items: f.items.map((it) => (it.k === "angle" && it.label ? { ...it, label: alpha < 90 ? "α" : `α = ${it.label}` } : it)) }, f);
}

function ausschnittAnteil(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const toPercent = rng() < 0.5;
    const cx = pick(rng, [
      { t: "Kreisdiagramm", p: [5, 10, 12.5, 15, 20, 22.5, 25, 30, 35, 37.5, 40, 45, 55, 60, 62.5, 65, 70, 75, 7.5, 17.5, 27.5, 32.5, 42.5] },
      { t: "Feld eines Glücksrads", p: [5, 7.5, 10, 12.5, 15, 17.5, 20, 22.5, 25] },
      { t: "Tortenstück", p: [5, 7.5, 10, 12.5, 15, 20, 25] },
      { t: "Pizzastück", p: [10, 12.5, 15, 20, 25] },
      { t: "Bereich eines Rasensprengers", p: [25, 30, 35, 37.5, 40, 45, 50, 55, 60, 62.5, 65, 70, 75] },
      { t: "Feld eines Scheibenwischers", p: [25, 27.5, 30, 32.5, 35, 37.5, 40, 42.5, 45] },
    ]);
    const pct = pick(rng, cx.p);
    const ang = clean((pct * 360) / 100);
    const ctx = cx.t;
    if (toPercent) {
      return {
        intro: [txt(`Ein Kreisausschnitt (${ctx}) hat den Mittelpunktswinkel α = ${fmt(ang)}°.`), alphaNamed(sectorFig(rng, ang, { angleLabel: `${fmt(ang)}°` }), ang)],
        steps: [st2("Welchen Anteil am Vollkreis hat der Ausschnitt? Gib ihn in Prozent an.", [txt("Anteil: ", egap(pct, { unit: "%", mistakes: [{ value: ang, message: "Der Winkel ist noch kein Prozentsatz: Teile durch 360°." }, { value: clean(ang / 3.6 / 100), message: "Das ist der Anteil als Dezimalzahl. In Prozent: mal 100." }, { value: clean(100 - pct), message: "Das ist der Rest des Kreises." }] }))],
          `Der Winkel ist ${fmt(ang)}°. Wie viel Prozent von 360° sind das?`, `Der Winkel ist ${fmt(ang)}°, also ${fmt(ang)}° : 360° = ${fmt(clean(ang / 360))}. Was ergibt dieser Anteil mal 100?`, `${fmt(ang)}° : 360° = ${fmt(clean(pct / 100))} = ${fmt(pct)} %`,
          [W("Anteil", "Winkel durch 360°.", [`${fmt(ang)}° : 360° = ${fmt(clean(pct / 100))}`]), W("Prozent", "Mal 100.", [`${fmt(pct)} %`])])],
        context: ctx,
      };
    }
    return {
      intro: [txt(`Ein Kreisausschnitt (${ctx}) soll ${fmt(pct)} % des Vollkreises einnehmen.`)],
      steps: [st("Wie groß ist sein Mittelpunktswinkel?", [txt("α = ", egap(ang, { unit: "°", mistakes: [{ value: pct, message: "Prozent und Grad sind verschieden: 100 % entsprechen 360°." }, { value: clean((pct * 180) / 100), message: "Der Vollkreis hat 360°, nicht 180°." }, { value: clean(360 - ang), message: "Das ist der Winkel des restlichen Kreises." }] }))],
        `Der Ausschnitt soll ${fmt(pct)} % einnehmen. Wie viel Grad sind das von 360°?`, `${fmt(pct)} % von 360° = ${fmt(clean(pct / 100))} · 360° = ${fmt(ang)}°`,
        [W("Grundwert", "100 % ≙ 360°, also 1 % ≙ 3,6°."), { ...W("Rechnen", "Prozentsatz mal 3,6°.", [`${fmt(pct)} · 3,6° = ${fmt(ang)}°`]), show: [alphaNamed(sectorFig(rng, ang, { angleLabel: `${fmt(ang)}°` }), ang)] }])],
      context: ctx,
    };
  }
  const angles = level === 1 ? [90, 180, 120, 60, 240, 270, 30, 45, 300, 150, 210, 135, 225, 315, 330, 36, 72, 40] : [20, 24, 75, 80, 100, 105, 108, 144, 160, 165, 200, 216, 252, 324, 280, 140, 50, 70, 110, 190];
  const ctxs = [
    { t: "Ein Kreisausschnitt", max: 360 }, { t: "Ein Tortenstück", max: 90 }, { t: "Ein Stück Pizza", max: 90 }, { t: "Ein Feld eines Glücksrads", max: 180 },
    { t: "Ein Teil eines Kreisdiagramms", max: 360 }, { t: "Der Bereich eines Rasensprengers", max: 330 }, { t: "Ein Käsestück", max: 72 },
  ];
  const cx = pick(rng, ctxs.filter((c) => angles.some((a) => a <= c.max)));
  const alpha = pick(rng, angles.filter((a) => a <= cx.max));
  const [p, q] = reduced(alpha, 360);
  const toFrac = rng() < 0.6;
  if (toFrac) {
    const node = fracMath("\\text{Anteil} = ", alpha, 360, false);
    return {
      intro: [txt(`${cx.t} hat den Mittelpunktswinkel ${alpha}°.`), sectorFig(rng, alpha, { angleLabel: `${alpha}°` })],
      steps: [st("Welchen Bruchteil des Vollkreises nimmt der Ausschnitt ein? Kürze vollständig.", [node],
        `Der Winkel ist ${alpha}°. Welche Zahl steht im Zähler, welche im Nenner, wenn du durch 360° teilst?`, `${alpha}°/360° = ${p}/${q}`,
        [W("Anteil", "Winkel durch 360°.", [`${alpha}°/360°`]), W("Kürzen", "Durch den größten gemeinsamen Teiler.", [`${alpha}°/360° = ${p}/${q}`])])],
      context: cx.t,
    };
  }
  return {
    intro: [txt(`${cx.t} nimmt `, { frac: { num: p, den: q } }, " des Vollkreises ein.")],
    steps: [st("Wie groß ist sein Mittelpunktswinkel?", [txt("α = ", egap(alpha, { unit: "°", mistakes: [{ value: clean((p * 100) / q), message: "Der Vollkreis hat 360°, nicht 100°." }, { value: clean((p * 180) / q), message: "Der Vollkreis hat 360°, nicht 180°." }, { value: clean(360 - alpha), message: "Das ist der Winkel des restlichen Kreises." }] }))],
      `Der Bruchteil ist ${p}/${q}. Wie viele Grad sind das von 360°?`, `${p}/${q} · 360° = ${alpha}°`,
      [W("Ansatz", "Bruchteil von 360°."), W("Rechnen", `360° : ${q} · ${p}.`, [`360° : ${q} = ${fmt(clean(360 / q))}°; · ${p} = ${alpha}°`])])],
    context: cx.t,
  };
}

// kreisausschnitt-flaeche --------------------------------------------------------

function ausschnittFlaeche(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "m", "dm"]);
  const u2 = unit + "²";
  if (level === 1) {
    let alpha = 90, r = 3;
    for (let t = 0; t < 50; t++) {
      alpha = pick(rng, [90, 60, 180, 120, 45, 30, 270, 72, 36, 150, 135, 240, 300, 40, 20]);
      r = randInt(rng, 2, 12);
      if (reduced(alpha * r * r, 360)[1] !== 1) break;
    }
    const A = (alpha / 360) * PI * r * r;
    const exact = fracMath("A = ", alpha * r * r, 360, true, texU(u2));
    return {
      intro: [txt(`Ein Kreisausschnitt hat den Radius r = ${u(r, unit)} und den Mittelpunktswinkel α = ${alpha}°.`), sectorFig(rng, alpha, { angleLabel: `${alpha}°`, rLabel: "r" })],
      steps: [
        st("Gib den Flächeninhalt exakt als Vielfaches von π an. Kürze vollständig.", [exact],
          `Der Ausschnitt ist ${alpha}°/360° des Kreises.`, `A = ${alpha}°/360° · π · ${usq(r, unit)} = ${reduced(alpha * r * r, 360).join("/")} π ${u2}`,
          [W("Anteil", "α : 360°.", [`${alpha}°/360° = ${reduced(alpha, 360).join("/")}`]), W("Mal Kreisfläche", "$\\pi \\cdot r^2$ mit dem Anteil malnehmen.", [`${reduced(alpha, 360).join("/")} · π · ${u(r * r, u2)} = ${reduced(alpha * r * r, 360).join("/")} π ${u2}`])]),
        st2(`Berechne den Flächeninhalt als Dezimalzahl. Runde ${roundWord(1)}.`, [txt("A ≈ ", rgap(A, 1, { unit: u2, pi314: pp(A), mistakes: [{ value: PI * r * r, message: "Das ist der ganze Kreis. Nimm nur den Anteil α : 360°." }, { value: (alpha / 180) * PI * r * r, message: "Der Anteil ist α : 360°, nicht α : 180°." }, { value: (alpha / 360) * 2 * PI * r, message: "Das ist die Bogenlänge. Gefragt ist die Fläche." }] }))],
          `Das exakte Vielfache von π steht in Schritt 1. Welchen Wert daraus nimmst du mit der π-Taste mal?`, `Das exakte Vielfache ist ${reduced(alpha * r * r, 360).join("/")} · π. Was ergibt dieser Wert als Dezimalzahl?`, `A ≈ ${ux(A, 1, u2)}`,
          [W("Einsetzen", "Bruch mal π.", [`${reduced(alpha * r * r, 360).join("/")} π ${u2} ≈ ${ux(A, 1, u2)}`]), W("Probe", `Etwa ${reduced(alpha, 360).join("/")} der Kreisfläche ${ux(PI * r * r, 1, u2)}.`)]),
      ],
    };
  }
  if (level === 2) {
    let alpha = randInt(rng, 20, 340);
    if (alpha % 30 === 0) alpha += 7;
    const dd = randInt(rng, 3, 40);
    const r = dd / 2;
    const A = (alpha / 360) * PI * r * r;
    return {
      intro: [txt(`Ein Kreisausschnitt stammt aus einem Kreis mit dem Durchmesser d = ${u(dd, unit)}. Sein Mittelpunktswinkel ist α = ${alpha}°.`), sectorFig(rng, alpha, { angleLabel: `${alpha}°` })],
      steps: [st2(`Berechne den Flächeninhalt. Runde ${roundWord(1)}.`, [txt("A ≈ ", rgap(A, 1, { unit: u2, pi314: pp(A), mistakes: [{ value: (alpha / 360) * PI * dd * dd, message: "In der Formel steht der Radius, nicht der Durchmesser." }, { value: PI * r * r, message: "Das ist der ganze Kreis." }, { value: (alpha / 180) * PI * r * r, message: "Der Anteil ist α : 360°." }, { value: (alpha / 360) * PI * dd, message: "Das ist die Bogenlänge." }] }))],
        `Der Durchmesser ist ${u(dd, unit)}. Welcher Radius gehört dazu, und welcher Anteil des ganzen Kreises ist α = ${alpha}°?`, `Der Radius ist ${u(dd, unit)} : 2 = ${u(r, unit)}. Was ergibt ${alpha}°/360° · π · r²?`, `r = ${u(r, unit)}; A = ${alpha}°/360° · π · ${usq(r, unit)} ≈ ${ux(A, 1, u2)}`,
        [W("Radius", "d halbieren.", [`r = ${u(r, unit)}`]), W("Formel", "A = α/360° · π · r².", [`A = ${alpha}°/360° · π · ${usq(r, unit)} ≈ ${ux(A, 1, u2)}`])])],
    };
  }
  // Stufe 3: Glücksrad
  const n = randInt(rng, 3, 5);
  let angs: number[] = [];
  for (let t = 0; t < 200; t++) {
    const cuts = Array.from({ length: n - 1 }, () => randInt(rng, 3, 69) * 5).sort((a, b) => a - b);
    angs = [...cuts, 360].map((v, i) => v - (i ? cuts[i - 1] : 0));
    if (new Set(cuts).size === n - 1 && angs.every((a) => a >= 30) && new Set(angs).size === n) break;
  }
  const names = ["A", "B", "C", "D", "E"];
  const fills: ("accent" | "coral" | "muted" | true)[] = ["accent", "coral", "muted", true, "coral"];
  const dd = randInt(rng, 30, 80);
  const R = 3.4;
  const c: Pt = [0, 0];
  const items: FigureItem[] = [];
  let at = startDeg(rng);
  angs.forEach((a, i) => {
    items.push({ k: "polygon", points: [c, ...arcPts(c, R, at, a)], fill: fills[i] });
    // bei genau 180° ist die Seite des Winkelbogens nicht eindeutig: Bogen ohne Text, Gradzahl als Text im Feld
    items.push({ k: "angle", at: c, a: onCircle(c, R, at), b: onCircle(c, R, at + a), label: a === 180 ? undefined : `${a}°`, reflex: a > 180, r: 1.1 });
    if (a === 180) items.push({ k: "text", at: onCircle(c, 1.7, at + 90), text: "180°" });
    items.push({ k: "text", at: onCircle(c, R * 0.78, at + a / 2), text: names[i] });
    at += a;
  });
  items.push({ k: "point", at: c });
  const ask = randInt(rng, 0, n - 1);
  const two = rng() < 0.4;
  const ask2 = (ask + 1) % n;
  const ang = two ? angs[ask] + angs[ask2] : angs[ask];
  const r = dd / 2;
  const A = (ang / 360) * PI * r * r;
  const label = two ? `die Felder ${names[ask]} und ${names[ask2]} zusammen` : `das Feld ${names[ask]}`;
  return {
    intro: [txt(`Ein Glücksrad hat ${dd} cm Durchmesser. Die Mittelpunktswinkel der Felder stehen in der Zeichnung.`), fitFig(items)],
    steps: [st2(`Wie groß ist die Fläche für ${label}? Runde ${roundWord(1)}.`, [txt("A ≈ ", rgap(A, 1, { unit: "cm²", pi314: pp(A), mistakes: [{ value: (ang / 360) * PI * dd * dd, message: "In der Formel steht der Radius, nicht der Durchmesser." }, { value: (ang / 180) * PI * r * r, message: "Der Anteil ist α : 360°." }, ...(two ? [{ value: (angs[ask] / 360) * PI * r * r, message: "Das ist nur ein Feld – addiere die Winkel beider Felder." }] : [])] }))],
      `Das Glücksrad hat ${dd} cm Durchmesser. Welche Winkel brauchst du für ${label}?`, `Der Radius ist ${fmt(r)} cm. Was ergibt ${ang}°/360° · π · r²?`, `α = ${ang}°; r = ${fmt(r)} cm; A = ${ang}°/360° · π · (${fmt(r)} cm)² ≈ ${ux(A, 1, "cm²")}`,
      [W("Winkel", two ? "Winkel addieren." : "Winkel ablesen.", [`α = ${two ? `${angs[ask]}° + ${angs[ask2]}° = ` : ""}${ang}°`]), W("Radius", "d halbieren.", [`r = ${fmt(r)} cm`]), W("Fläche", "A = α/360° · π · r².", [`A = ${ang}°/360° · π · (${fmt(r)} cm)² ≈ ${ux(A, 1, "cm²")}`])])],
    context: "Glücksrad",
  };
}

// kreisbogen-laenge --------------------------------------------------------------

function bogenLaenge(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "m", "dm", "mm"]);
  if (level === 1) {
    const alpha = pick(rng, [90, 180, 90, 180, 270]);
    const r = randInt(rng, 2, 16);
    const b = (alpha / 180) * PI * r;
    const k = clean((alpha * r) / 180);
    const word = alpha === 90 ? "Viertelkreisbogen" : alpha === 180 ? "Halbkreisbogen" : "Dreiviertelkreisbogen";
    return {
      intro: [txt(`Ein ${word} hat den Radius r = ${u(r, unit)}.`), sectorFig(rng, alpha, { rLabel: "r", arc: true, fill: false })],
      steps: [
        st("Gib die Bogenlänge exakt als Vielfaches von π an.", [m`b = ${egap(k, { mistakes: [{ value: 2 * k, message: "Zu groß: Hier wurde mit dem Durchmesser statt mit dem Radius gerechnet." }, { value: k / 2, message: "Der Umfang ist 2πr – die 2 fehlt." }, { value: 2 * r, message: "Das ist der ganze Umfang (als Vielfaches von π)." }] })}\,\pi${texU(unit)}`],
          `Der Bogen ist ${alpha === 90 ? "ein Viertel" : alpha === 180 ? "die Hälfte" : "drei Viertel"} des Umfangs 2πr.`, `b = ${alpha}°/360° · 2π · ${u(r, unit)} = ${piText(k)} ${unit}`,
          [W("Anteil", `${alpha}° von 360°.`, [`${reduced(alpha, 360).join("/")}`]), W("Mal Umfang", "Anteil mal 2πr.", [`${reduced(alpha, 360).join("/")} · 2π · ${u(r, unit)} = ${piText(k)} ${unit}`])]),
        st(`Berechne die Bogenlänge als Dezimalzahl. Runde ${roundWord(1)}.`, [txt("b ≈ ", rgap(b, 1, { unit, pi314: pp(b), mistakes: [{ value: 2 * PI * r, message: "Das ist der ganze Umfang." }, { value: (alpha / 360) * PI * r, message: "Der Anteil ist α : 360° vom Umfang 2πr – die 2 fehlt." }, { value: (alpha / 360) * PI * r * r, message: "Das ist die Fläche des Ausschnitts." }] }))],
          `Der Radius ist ${u(r, unit)}, das exakte Vielfache von π steht in Schritt 1. Wie viele ${unit} sind das?`, `b ≈ ${ux(b, 1, unit)}`,
          [W("Einsetzen", "Zahl mal π.", [`${piText(k)} ${unit} ≈ ${ux(b, 1, unit)}`]), W("Probe", alpha === 90 ? "Ein Viertelbogen ist etwa 1,57 · r lang." : alpha === 180 ? "Ein Halbkreisbogen ist etwa 3,14 · r lang." : "Ein Dreiviertelbogen ist etwa 4,71 · r lang.")]),
      ],
    };
  }
  let alpha = randInt(rng, 20, 340);
  if (alpha % 45 === 0) alpha += 4;
  const r = level === 2 ? niceR(rng, 2, 30) : niceR(rng, 2, 20);
  const b = (alpha / 180) * PI * r;
  if (level === 2) {
    return {
      intro: [txt(`Ein Kreisbogen hat den Radius r = ${u(r, unit)} und den Mittelpunktswinkel α = ${alpha}°.`), sectorFig(rng, alpha, { angleLabel: `${alpha}°`, arc: true, fill: false })],
      steps: [st2(`Berechne die Bogenlänge. Runde ${roundWord(1)}.`, [txt("b ≈ ", rgap(b, 1, { unit, pi314: pp(b), mistakes: [{ value: (alpha / 360) * PI * r, message: "Die 2 fehlt: b = α/360° · 2πr (= α/180° · πr)." }, { value: (alpha / 360) * PI * r * r, message: "Das ist die Fläche des Ausschnitts." }, { value: (alpha / 180) * PI * r * 2, message: "b = α/180° · π · r – nicht noch einmal mal 2." }, { value: 2 * PI * r, message: "Das ist der ganze Umfang." }] }))],
        `Bei r = ${u(r, unit)} und α = ${alpha}°: Welcher Anteil von 2πr gehört zum Bogen?`, `Der Anteil ist ${alpha}° : 360° = ${fx(alpha / 360, 3)}. Was ergibt das mal 2π · ${u(r, unit)}?`, `b = ${alpha}°/360° · 2π · ${u(r, unit)} ≈ ${ux(b, 1, unit)}`,
        [W("Formel", "b = α/360° · 2πr = α/180° · πr."), W("Rechnen", "Einsetzen und runden.", [`b = ${alpha}°/180° · π · ${u(r, unit)} ≈ ${ux(b, 1, unit)}`])])],
    };
  }
  const cx = pick(rng, [
    { t: "Tortenstück", unit: "cm", r: [10, 15], a: [20, 90] }, { t: "Pizzastück", unit: "cm", r: [12, 18], a: [30, 90] },
    { t: "Fächer", unit: "cm", r: [15, 25], a: [90, 180] }, { t: "Beet", unit: "m", r: [2, 6], a: [40, 270] },
    { t: "Scheibenwischerfeld", unit: "cm", r: [40, 60], a: [90, 150] }, { t: "Käseecke", unit: "cm", r: [8, 15], a: [20, 60] },
  ]);
  return bogenCtx(rng, cx);
}

function bogenCtx(rng: Rng, cx: { t: string; unit: string; r: number[]; a: number[] }): Draft {
  const unit = cx.unit, ctx = cx.t;
  const r = randInt(rng, cx.r[0], cx.r[1]);
  const alpha = randInt(rng, cx.a[0], cx.a[1]);
  const b = (alpha / 180) * PI * r;
  const U = b + 2 * r;
  return {
    intro: [txt(`Ein Kreisausschnitt (${ctx}) hat den Radius r = ${u(r, unit)} und den Mittelpunktswinkel α = ${alpha}°.`), sectorFig(rng, alpha, { angleLabel: `${alpha}°`, rLabel: "r" })],
    steps: [st2(`Berechne den Umfang des Kreisausschnitts. Runde ${roundWord(1)}.`, [txt("u ≈ ", rgap(U, 1, { unit, pi314: pp(b) + 2 * r, mistakes: [{ value: b, message: "Das ist nur der Bogen. Zum Rand gehören auch die beiden Radien." }, { value: b + r, message: "Der Ausschnitt hat zwei Radien als Seiten." }, { value: (alpha / 360) * PI * r + 2 * r, message: "Beim Bogen fehlt die 2: b = α/360° · 2πr." }, { value: (alpha / 360) * PI * r * r + 2 * r, message: "Du hast die Fläche statt der Bogenlänge genommen." }] }))],
      `Der Bogen hat r = ${u(r, unit)} und α = ${alpha}°. Welche Strecken kommen zum Rand dazu?`, `Der Bogen ist ${alpha}°/180° · π · ${u(r, unit)} ≈ ${ux(b, 2, unit)} lang. Was kommt für die beiden Radien dazu?`, `b = ${alpha}°/180° · π · ${u(r, unit)} ≈ ${ux(b, 2, unit)}; u = b + 2 · ${u(r, unit)} ≈ ${ux(U, 1, unit)}`,
      [W("Bogen", "b = α/180° · π · r.", [`b ≈ ${ux(b, 2, unit)}`]), W("Rand", "Zwei Radien dazu.", [`u = b + 2r ≈ ${ux(U, 1, unit)}`])])],
    context: ctx,
  };
}

// kreisausschnitt-rueckwaerts ----------------------------------------------------

function ausschnittRueckwaerts(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "m", "dm"]);
  if (level === 1) {
    let alpha = 0, r = 0, k = 0;
    for (let t = 0; t < 200; t++) {
      alpha = pick(rng, [30, 36, 40, 45, 60, 72, 90, 120, 135, 150, 180, 210, 240, 270, 300]);
      r = randInt(rng, 2, 12);
      k = (alpha * r) / 180;
      if (Number.isInteger(k * 2)) break;
    }
    const [p, q] = reduced(alpha, 180);
    const fr = fracMath("\\frac{\\alpha}{180^\\circ} = ", alpha, 180, false);
    const tex = chainTex([
      { l: m`${k === 1 ? "" : tn(k)}\pi${texU(unit)}`, r: m`\frac{\alpha}{180^\circ} \cdot \pi \cdot ${r}${texU(unit)}`, cmd: m`\cmd{:}{(${r}\pi${texU(unit)})}` },
    ]);
    return {
      intro: [txt(`Ein Kreisbogen hat die Länge $b = ${k === 1 ? "" : tn(k)}\\pi${texU(unit)}$ und den Radius $r = ${tn(r)}${texU(unit)}$. Gesucht ist α.`), tex],
      steps: [
        st2("Stelle nach dem Anteil um: Gib α/180° als vollständig gekürzten Bruch an.", [fr], `Teile ${piText(k)} ${unit} durch ${r} π ${unit}. Was fällt dabei weg, und welche Zahlen bleiben?`, `Es bleibt die Rechnung ${u(k, unit)} : ${u(r, unit)}. Schreibe sie als Bruch und kürze ihn.`, `α/180° = ${u(k, unit)} : ${u(r, unit)} = ${p}/${q}`,
          [W("Teilen", `Beide Seiten durch ${r}π ${unit}.`, [`α/180° = ${u(k, unit)} : ${u(r, unit)}`]), W("Kürzen", "Vollständig kürzen.", [`${p}/${q}`])]),
        st("Berechne α.", [txt("α = ", egap(alpha, { unit: "°", mistakes: [{ value: clean((p / q) * 360), message: "In dieser Formel steht 180° im Nenner, nicht 360°." }, { value: clean((p / q) * 100), message: "Multipliziere mit 180°." }] }))],
          `Der Bruch aus Schritt 1 gehört zu r = ${u(r, unit)}. Womit kommst du auf α?`, `α = ${p}/${q} · 180° = ${alpha}°`,
          [W("Malnehmen", "Mit 180° malnehmen.", [`α = ${p}/${q} · 180° = ${alpha}°`]), W("Probe", `${alpha}°/180° · π · ${u(r, unit)} = ${piText(k)} ${unit} – stimmt.`)]),
      ],
    };
  }
  if (level === 2) {
    const alpha = pick(rng, [randInt(rng, 20, 340), pick(rng, [45, 60, 72, 120, 135, 150, 210, 240])]);
    const A = randInt(rng, 10, 600);
    const r2 = (360 * A) / (alpha * PI);
    const r = Math.sqrt(r2);
    const tex = chainTex([
      { l: m`${tn(A)}${texU(unit + "^2")}`, r: m`\frac{${alpha}^\circ}{360^\circ} \cdot \pi \cdot r^2` },
    ]);
    return {
      intro: [txt(`Ein Kreisausschnitt hat den Flächeninhalt A = ${u(A, unit + "²")} und den Mittelpunktswinkel α = ${alpha}°.`), tex],
      steps: [st(`Berechne r² und r. Runde beide ${roundWord(2)}.`, [
        txt("r² ≈ ", rgap(r2, 2, { unit: unit + "²", pi314: (r2 * PI) / 3.14, mistakes: [{ value: (A * alpha) / (360 * PI), message: "Den Anteil kehrt man um: mal 360°/α." }, { value: (360 * A) / alpha, message: "Teile auch noch durch π." }, { value: (180 * A) / (alpha * PI), message: "In der Flächenformel steht 360°." }] })),
        txt("r ≈ ", rgap(r, 2, { unit, alts: [Math.sqrt(roundTo(r2, 2))], pi314: Math.sqrt((r2 * PI) / 3.14), mistakes: [{ value: r2 / 2, message: "Die Umkehrung von „hoch 2“ ist die Wurzel." }, { value: 2 * r, message: "Das ist der Durchmesser." }] })),
      ], `Der Flächeninhalt ist ${u(A, unit + "²")} bei α = ${alpha}°. Welche Rechnung löst den Anteil heraus?`, `r² = ${u(A, unit + "²")} · 360° : (${alpha}° · π) ≈ ${ux(r2, 2, unit + "²")}; r ≈ ${ux(r, 2, unit)}`,
      [W("Umstellen", "r² = A · 360° : (α · π).", [`r² = ${u(A, unit + "²")} · 360° : (${alpha}° · π) ≈ ${ux(r2, 2, unit + "²")}`]), W("Wurzel", "Nur die positive Lösung.", [`r ≈ ${ux(r, 2, unit)}`])])],
    };
  }
  // Stufe 3: α und r aus b und A
  const r = niceR(rng, 3, 15);
  const b = decIn(rng, 2, 3 * r, 1);
  const A = clean((b * r) / 2);
  const alpha = (180 * b) / (PI * r);
  if (alpha >= 360) return ausschnittRueckwaerts(level, rng);
  return {
    intro: [txt(`Von einem Kreisausschnitt kennt man die Bogenlänge b = ${u(b, unit)} und den Flächeninhalt A = ${u(A, unit + "²")}. Es gilt A = b · r : 2.`)],
    steps: [
      st2("Berechne den Radius.", [txt("r = ", egap(r, { unit, mistakes: [{ value: clean(A / b), message: "Aus A = b · r : 2 folgt r = 2A : b." }, { value: clean((A * b) / 2), message: "Umstellen: r = 2A : b." }] }))],
        `Es gilt A = ${u(A, unit + "²")} und b = ${u(b, unit)}. Wie bekommst du r aus A = b · r : 2?`, `Zuerst 2 · ${u(A, unit + "²")} = ${u(clean(2 * A), unit + "²")}. Teile das durch ${u(b, unit)}.`, `r = 2 · ${u(A, unit + "²")} : ${u(b, unit)} = ${u(r, unit)}`,
        [W("Umstellen", "Mal 2, dann durch b.", ["r = 2A : b"]), W("Rechnen", "Einsetzen.", [`r = ${u(clean(2 * A), unit + "²")} : ${u(b, unit)} = ${u(r, unit)}`])]),
      st2(`Berechne den Mittelpunktswinkel. Runde ${roundWord(1)}.`, [txt("α ≈ ", rgap(alpha, 1, { unit: "°", pi314: (180 * b) / (3.14 * r), mistakes: [{ value: (360 * b) / (PI * r), message: "Aus b = α/360° · 2πr folgt α = 180° · b : (π · r)." }, { value: (180 * b) / r, message: "π fehlt im Nenner." }] }))],
        `Aus r aus Schritt 1 und b = ${u(b, unit)}: Welche Formel liefert α?`, `Zuerst 180° · ${u(b, unit)} = ${fmt(clean(180 * b))}°. Teile das durch π · ${u(r, unit)}.`, `α = 180° · ${u(b, unit)} : (π · ${u(r, unit)}) ≈ ${fx(alpha, 1)}°`,
        [W("Umstellen", "α = 180° · b : (π · r).", [`α = 180° · ${u(b, unit)} : (π · ${u(r, unit)})`]), W("Rechnen", "Runden.", [`α ≈ ${fx(alpha, 1)}°`])]),
    ],
  };
}

// kreisausschnitt-tabelle --------------------------------------------------------

type SQ = "a" | "r" | "b" | "A";
const SQ_ROUND: Record<SQ, number> = { a: 1, r: 2, b: 1, A: 1 };
const SQ_UNIT = (q: SQ, unit: string) => (q === "a" ? "°" : q === "A" ? unit + "²" : unit);
function sectorVals(alpha: number, r: number) { return { a: alpha, r, b: (alpha / 180) * PI * r, A: (alpha / 360) * PI * r * r } as Record<SQ, number>; }

function ausschnittTabelle(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "m", "dm"]);
  const ncol = level === 2 ? 3 : 2;
  const cols: { given: SQ[]; v: Record<SQ, number>; alt: Record<SQ, number>; alts2: Partial<Record<SQ, number[]>> }[] = [];
  const pairs: SQ[][] = level === 1 ? [["a", "r"], ["a", "r"]] : level === 2 ? shuffle(rng, [["a", "b"], ["r", "A"], ["a", "A"]] as SQ[][]) : [["b", "A"], ["b", "A"]];
  const easyAngles = shuffle(rng, [30, 45, 60, 72, 90, 120, 135, 150, 210, 240, 270, 100, 80, 40]);
  for (let i = 0; i < ncol; i++) {
    const alpha = level === 1 ? easyAngles[i] : randInt(rng, 20, 330);
    const r = niceR(rng, 2, 20);
    let v = sectorVals(alpha, r);
    const given = pairs[i];
    // gegebene Werte runden (so wie sie in der Tabelle stehen) und daraus rückwärts rechnen
    const gv: Partial<Record<SQ, number>> = {};
    for (const g of given) gv[g] = g === "a" || g === "r" ? v[g] : roundTo(v[g], 1);
    let a2 = alpha, r2 = r;
    if (given.includes("b") && given.includes("A")) { r2 = (2 * gv.A!) / gv.b!; a2 = (180 * gv.b!) / (PI * r2); }
    else if (given.includes("a") && given.includes("b")) { r2 = (180 * gv.b!) / (PI * alpha); }
    else if (given.includes("r") && given.includes("A")) { a2 = (360 * gv.A!) / (PI * r * r); }
    else if (given.includes("a") && given.includes("A")) { r2 = Math.sqrt((360 * gv.A!) / (alpha * PI)); }
    v = sectorVals(a2, r2);
    for (const g of given) v[g] = gv[g]!;
    const ra = roundTo(r2, 2), aa = roundTo(a2, 1);
    const alt = sectorVals(given.includes("a") ? a2 : aa, given.includes("r") ? r2 : ra);
    // Folgerechnungen mit gerundeten Nachbarwerten derselben Spalte (weitere Werte in alts2)
    const alts2: Partial<Record<SQ, number[]>> = {};
    const add = (q: SQ, x: number) => { if (Number.isFinite(x)) (alts2[q] ??= []).push(x); };
    if (!given.includes("a")) {
      if (given.includes("b")) add("a", (180 * gv.b!) / (PI * ra));
      if (given.includes("A")) { add("a", (360 * gv.A!) / (PI * ra * ra)); add("a", (360 * gv.A!) / (PI * r2 * r2)); }
      if (given.includes("r")) { add("a", (180 * roundTo(v.b, 1)) / (PI * r2)); }
    }
    if (!given.includes("b")) {
      add("b", (aa / 180) * PI * (given.includes("r") ? r2 : ra));
      if (given.includes("A")) add("b", (2 * gv.A!) / ra);
    }
    if (!given.includes("A")) {
      add("A", (aa / 360) * PI * (given.includes("r") ? r2 * r2 : ra * ra));
      add("A", (roundTo(v.b, 1) * (given.includes("r") ? r2 : ra)) / 2);
    }
    if (!given.includes("r")) {
      if (given.includes("b")) add("r", (180 * gv.b!) / (PI * aa));
      if (given.includes("A")) add("r", Math.sqrt((360 * gv.A!) / (aa * PI)));
    }
    cols.push({ given, v, alt, alts2 });
  }
  const order: SQ[] = ["a", "r", "b", "A"];
  const label: Record<SQ, string> = { a: "α", r: "r", b: "b", A: "A" };
  const mist = (q: SQ, v: Record<SQ, number>) => {
    if (q === "b") return [{ value: (v.a / 360) * PI * v.r, message: "Die 2 fehlt: b = α/360° · 2πr." }, { value: v.A, message: "Das ist die Fläche." }];
    if (q === "A") return [{ value: (v.a / 180) * PI * v.r * v.r, message: "In der Flächenformel steht 360°." }, { value: v.b, message: "Das ist die Bogenlänge." }];
    if (q === "r") return [{ value: 2 * v.r, message: "Das ist der Durchmesser." }];
    return [{ value: 360 - v.a, message: "Das ist der Winkel des restlichen Kreises." }];
  };
  const rows: Inline[][][] = order.map((q) => [[label[q]], ...cols.map((col): Inline[] => {
    if (col.given.includes(q)) return [q === "a" ? `${fmt(col.v.a)}°` : u(col.v[q], SQ_UNIT(q, unit))];
    const alts = [col.alt[q], ...(col.alts2[q] ?? [])];
    const piV = (q === "b" || q === "A") && col.given.includes("a") && col.given.includes("r") ? pp(col.v[q]) : undefined;
    return [rgap(col.v[q], SQ_ROUND[q], { unit: SQ_UNIT(q, unit), mistakes: mist(q, col.v), alts, pi314: piV })];
  })]);
  const head: Inline[][] = [[""], ...cols.map((_, i) => [`Ausschnitt ${i + 1}`] as Inline[])];
  return {
    steps: [st(`Ergänze die Tabelle. Runde r ${roundWord(2)}, α, b und A ${roundWord(1)}.`, [txt("b = α/180° · π · r;  A = α/360° · π · r² = b · r : 2"), { t: "table", head, rows, rowHeads: true }],
      level === 3 ? `In Ausschnitt 1 sind b = ${u(cols[0].v.b, unit)} und A = ${u(cols[0].v.A, unit + "²")} gegeben. Welche Rechnung führt zuerst zu r?` : `In Ausschnitt 1 sind ${cols[0].given.map((g) => `${label[g]} = ${g === "a" ? `${fmt(cols[0].v.a)}°` : u(cols[0].v[g], SQ_UNIT(g, unit))}`).join(" und ")} gegeben. Welche Formel verbindet diese beiden Größen?`,
      cols.map((col, i) => `Ausschnitt ${i + 1}: α ≈ ${fx(col.v.a, 1)}°, r ≈ ${ux(col.v.r, 2, unit)}, b ≈ ${ux(col.v.b, 1, unit)}, A ≈ ${ux(col.v.A, 1, unit + "²")}`).join("; "),
      cols.map((col, i) => W(`Ausschnitt ${i + 1}`, `gegeben: ${col.given.map((g) => label[g]).join(" und ")}`, [`α ≈ ${fx(col.v.a, 1)}°, r ≈ ${ux(col.v.r, 2, unit)}`, `b ≈ ${ux(col.v.b, 1, unit)}, A ≈ ${ux(col.v.A, 1, unit + "²")}`])))],
  };
}

// kreisausschnitt-zusammengesetzt ------------------------------------------------

function ausschnittZusammen(level: Level, rng: Rng): Draft {
  const unit = pick(rng, ["cm", "m", "dm"]);
  const u2 = unit + "²";
  if (level === 1) {
    const a = randInt(rng, 3, 12), b = randInt(rng, 2, 10);
    const k = 5 / Math.max(a, b);
    const Wd = a * k, Hd = b * k;
    // Viertelkreis mit Radius b rechts an das Rechteck (Mittelpunkt: rechte untere Ecke)
    const items: FigureItem[] = [
      { k: "polygon", points: [[0, 0], [Wd, 0], [Wd, Hd], [0, Hd]], fill: true, sideLabels: [u(a, unit), null, null, u(b, unit)] },
      { k: "polygon", points: [[Wd, Hd], ...arcPts([Wd, Hd], Hd, 90, -90)], fill: "coral" },
    ];
    const Ar = a * b, Aq = (PI * b * b) / 4;
    const U = 2 * a + 2 * b + (PI * b) / 2;
    return {
      intro: [txt(`An ein Rechteck (${u(a, unit)} × ${u(b, unit)}) ist rechts ein Viertelkreis mit dem Radius ${u(b, unit)} angesetzt.`), fitFig(items)],
      steps: [st(`Berechne den Flächeninhalt in Teilschritten. Runde ${roundWord(2)}.`, [
        txt("Rechteck: ", egap(Ar, { unit: u2 })),
        txt("Viertelkreis: ", rgap(Aq, 2, { unit: u2, pi314: pp(Aq), mistakes: [{ value: PI * b * b, message: "Das ist der ganze Kreis – nur ein Viertel gehört dazu." }, { value: (PI * b * b) / 2, message: "Das ist ein Halbkreis." }, { value: (PI * b) / 2, message: "Das ist der Viertelbogen, keine Fläche." }] })),
        txt("ganze Figur: ", rgap(Ar + Aq, 2, { unit: u2, pi314: Ar + pp(Aq), mistakes: [{ value: Ar + PI * b * b, message: "Nur ein Viertel der Kreisfläche addieren." }] })),
      ], `Der Viertelkreis hat r = ${u(b, unit)}. Welcher Anteil des ganzen Kreises gehört dazu?`, `${u(a, unit)} · ${u(b, unit)} = ${u(Ar, u2)}; π · ${usq(b, unit)} : 4 ≈ ${ux(Aq, 2, u2)}; zusammen ≈ ${ux(Ar + Aq, 2, u2)}`,
      [W("Rechteck", "a · b", [`${u(a, unit)} · ${u(b, unit)} = ${u(Ar, u2)}`]), W("Viertelkreis", "90°/360° · π · r².", [`π · ${usq(b, unit)} : 4 ≈ ${ux(Aq, 2, u2)}`]), W("Summe", "Addieren.", [`≈ ${ux(Ar + Aq, 2, u2)}`])]),
      st2(`Berechne den Umfang der ganzen Figur. Runde ${roundWord(2)}.`, [txt("u ≈ ", rgap(U, 2, { unit, pi314: 2 * a + 2 * b + (3.14 * b) / 2, mistakes: [{ value: 2 * a + 2 * b, message: "Der Viertelbogen fehlt." }, { value: 2 * a + 3 * b + (PI * b) / 2, message: "Die Rechteckseite am Viertelkreis liegt innen – sie gehört nicht zum Rand." }, { value: 2 * a + 2 * b + 2 * PI * b, message: "Vom Kreisumfang gehört nur ein Viertel dazu." }] }))],
        `Das Rechteck ist ${u(a, unit)} × ${u(b, unit)} groß. Welche Strecken am Rand kommen zum Viertelbogen dazu?`, `Am Rechteck liegen drei Randstücke an, zusammen ${u(2 * a + 2 * b, unit)}. Was kommt für den Viertelbogen dazu?`, `u = ${u(a, unit)} + ${u(b, unit)} + (${u(a, unit)} + ${u(b, unit)}) + π · ${u(b, unit)} : 2 ≈ ${ux(U, 2, unit)}`,
        [W("Strecken", "Oben a, links b, unten a + b.", [`${u(a, unit)} + ${u(b, unit)} + ${u(a + b, unit)} = ${u(2 * a + 2 * b, unit)}`]), W("Bogen", "Ein Viertel des Kreisumfangs.", [`2 · π · ${u(b, unit)} : 4 = π · ${u(b, unit)} : 2 ≈ ${ux((PI * b) / 2, 2, unit)}`]), W("Summe", "Addieren.", [`u ≈ ${ux(U, 2, unit)}`])]),
      ],
    };
  }
  if (level === 2) {
    const cx = pick(rng, [
      { t: "Beetstreifen", unit: "m", ri: [2, 12], w: [1, 3] }, { t: "Kurve einer Laufbahn", unit: "m", ri: [30, 40], w: [5, 10] },
      { t: "Sitzreihe im Amphitheater", unit: "m", ri: [8, 20], w: [1, 2] }, { t: "Fächer mit Stoffbespannung", unit: "cm", ri: [5, 10], w: [10, 15] },
      { t: "Tortenrand", unit: "cm", ri: [8, 11], w: [2, 4] }, { t: "Weg um einen Teich", unit: "m", ri: [5, 15], w: [1, 3] },
    ]);
    const ctx = cx.t;
    const unit = cx.unit;
    const u2 = unit + "²";
    const alpha = pick(rng, [60, 72, 90, 100, 120, 135, 150, 160, 180, 200, 240]);
    const ri = randInt(rng, cx.ri[0], cx.ri[1]);
    const w = randInt(rng, cx.w[0], cx.w[1]);
    const ra = ri + w;
    const A = (alpha / 360) * PI * (ra * ra - ri * ri);
    const R = 3.4, Ri = Math.min(2.8, Math.max(2.1, (3.4 * ri) / ra));
    const st0 = startDeg(rng);
    // Winkelbogen: bei schmalem Innenkreis (Fächer) kleiner, damit die Angabe nicht am inneren Bogen klebt (Figuren-Prüfung)
    const ringItems = (rArc: number): FigureItem[] => [
      { k: "polygon", points: [...arcPts([0, 0], R, st0, alpha), ...arcPts([0, 0], Ri, st0 + alpha, -alpha)], fill: true },
      { k: "segment", from: [0, 0], to: onCircle([0, 0], Ri, st0), dashed: true, color: "muted" },
      { k: "segment", from: [0, 0], to: onCircle([0, 0], Ri, st0 + alpha), dashed: true, color: "muted" },
      { k: "angle", at: [0, 0], a: onCircle([0, 0], 1, st0), b: onCircle([0, 0], 1, st0 + alpha), label: `${alpha}°`, reflex: alpha > 180, r: rArc },
      { k: "point", at: [0, 0] },
    ];
    const items = [0.9, 0.7, 0.55, 0.45].map(ringItems).find((its) => figureLint(fitFig(its)).length === 0) ?? ringItems(0.9);
    return {
      intro: [txt(`Ein ${ctx === "Kurve einer Laufbahn" || ctx === "Weg um einen Teich" ? "gebogenes Stück" : "gebogener Streifen"} (${ctx}) ist ein Ausschnitt eines Kreisrings: innerer Radius ${u(ri, unit)}, Breite ${u(w, unit)}, Mittelpunktswinkel ${alpha}°.`), fitFig(items)],
      steps: [st2(`Berechne den Flächeninhalt. Runde ${roundWord(1)}.`, [txt("A ≈ ", rgap(A, 1, { unit: u2, pi314: pp(A), mistakes: [{ value: (alpha / 360) * PI * ra * ra, message: "Das ist der volle Ausschnitt des großen Kreises – der innere Teil gehört nicht dazu." }, { value: (alpha / 360) * PI * w * w, message: "Die Breite ist kein Radius. Rechne großer minus kleiner Ausschnitt." }, { value: (alpha / 360) * PI * (w + 2 * ri) ** 2 - (alpha / 360) * PI * ri * ri, message: "Der äußere Radius ist innerer Radius + Breite." }, { value: PI * (ra * ra - ri * ri), message: "Das ist der ganze Ring – nimm nur den Anteil α/360°." }] }))],
        `Innen ist r = ${u(ri, unit)}, die Breite ${u(w, unit)}. Welcher Radius gehört außen dazu?`, `Der äußere Radius ist ${u(ri, unit)} + ${u(w, unit)} = ${u(ra, unit)}. Was ergibt der große Ausschnitt minus dem kleinen?`, `r₁ = ${u(ri, unit)} + ${u(w, unit)} = ${u(ra, unit)}; A = ${alpha}°/360° · π · (${usq(ra, unit)} − ${usq(ri, unit)}) ≈ ${ux(A, 1, u2)}`,
        [W("Radien", "außen = innen + Breite.", [`r₁ = ${u(ra, unit)}, r₂ = ${u(ri, unit)}`]), W("Fläche", "Anteil vom Kreisring.", [`A = ${alpha}°/360° · π · (${u(ra * ra, u2)} − ${u(ri * ri, u2)}) ≈ ${ux(A, 1, u2)}`])])],
      context: ctx,
    };
  }
  // Stufe 3: Kreissegment (nur Winkel bis 90°: sin im rechtwinkligen Dreieck)
  const cx = pick(rng, [
    { t: "Fensterbogen", unit: "m", r: [0.6, 1.5], dec: true }, { t: "Brückenbogen", unit: "m", r: [8, 20] },
    { t: "Melonenscheibe", unit: "cm", r: [8, 15] }, { t: "abgeschnittene Tischplatte", unit: "cm", r: [40, 60] },
    { t: "Beetstück am Zaun", unit: "m", r: [2, 5] }, { t: "Skizze im Heft", unit: "cm", r: [3, 12] },
  ]);
  const unit3 = cx.unit, u3 = unit3 + "²";
  const alpha = pick(rng, [30, 40, 45, 50, 60, 70, 72, 75, 80, 90]);
  const r = cx.dec ? decIn(rng, cx.r[0], cx.r[1], 1) : randInt(rng, cx.r[0], cx.r[1]);
  const As = (alpha / 360) * PI * r * r;
  const h = r * Math.sin((alpha * PI) / 180);
  const Ad = (r * h) / 2;
  const seg = As - Ad;
  const st0 = startDeg(rng);
  const c: Pt = [0, 0];
  const R = 3.4;
  const P = onCircle(c, R, st0), Q = onCircle(c, R, st0 + alpha);
  const items: FigureItem[] = [
    { k: "arc", center: c, r: R, from: st0 + alpha, to: st0 + 360, dashed: true, color: "muted" },
    { k: "polygon", points: arcPts(c, R, st0, alpha), fill: "coral" },
    { k: "polygon", points: [c, P, Q], fill: "muted" },
    { k: "angle", at: c, a: P, b: Q, label: `${alpha}°`, r: 0.9 },
    // Radius-Beschriftung auf der Gegenseite, damit sie den Winkelbogen nicht verdeckt
    { k: "segment", from: c, to: onCircle(c, R, labelDir(st0, alpha)), label: `r = ${fmt(r)} ${unit3}`, dashed: true, color: "muted" },
    { k: "point", at: c },
  ];
  const hAlts = [2, 3].map((d) => (r * roundTo(h, d)) / 2);
  return {
    intro: [txt(`Ein Kreissegment (${cx.t}) wird von einer Sehne abgeschnitten: Radius ${u(r, unit3)}, Mittelpunktswinkel ${alpha}°. Das Dreieck aus Sehne und zwei Radien hat die Grundseite r und die Höhe $h = r \\cdot \\sin(\\alpha)$.`), fitFig(items)],
    steps: [st(`Berechne die Fläche in Teilschritten. Runde ${roundWord(2)}.`, [
      txt("Kreisausschnitt: ", rgap(As, 2, { unit: u3, pi314: pp(As), mistakes: [{ value: PI * r * r, message: "Das ist der ganze Kreis." }, { value: (alpha / 180) * PI * r * r, message: "Der Anteil ist α/360°." }] })),
      txt("Dreieck: ", rgap(Ad, 2, { unit: u3, alts: hAlts, mistakes: [{ value: r * h, message: "Die Dreiecksfläche ist g · h : 2." }, { value: (r * r) / 2, message: "$r^2 : 2$ gilt nur für einen rechten Winkel. Nimm h = r · sin(α)." }, { value: (r * r * Math.sin(alpha)) / 2, message: "Stell den Taschenrechner auf DEG (Grad)." }] })),
      txt("Segment: ", rgap(seg, 2, { unit: u3, alts: [roundTo(As, 2) - roundTo(Ad, 2), ...hAlts.map((x) => As - x), ...hAlts.map((x) => roundTo(As, 2) - x), ...hAlts.map((x) => roundTo(As, 2) - roundTo(x, 2))], pi314: pp(As) - Ad, mistakes: [{ value: As + Ad, message: "Das Dreieck wird abgezogen." }] })),
    ], `Das Segment hat r = ${u(r, unit3)} und α = ${alpha}°. Welche Fläche wird vom Ausschnitt abgezogen?`, `Ausschnitt ≈ ${ux(As, 2, u3)}; Dreieck = ${u(r, unit3)} · ${u(r, unit3)} · sin(${alpha}°) : 2 ≈ ${ux(Ad, 2, u3)}; Segment ≈ ${ux(seg, 2, u3)}`,
    [W("Ausschnitt", "α/360° · π · r².", [`A = ${alpha}°/360° · π · ${usq(r, unit3)} ≈ ${ux(As, 2, u3)}`]), W("Dreieck", "g = r, h = r · sin(α) – h ungerundet weiterverwenden.", [`A = ${u(r, unit3)} · (${u(r, unit3)} · sin(${alpha}°)) : 2 ≈ ${ux(Ad, 2, u3)}`]), W("Segment", "Differenz.", [`≈ ${ux(seg, 2, u3)}`])])],
    context: cx.t,
  };
}

// kreisausschnitt-fehler ---------------------------------------------------------

function ausschnittFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, KIDS);
  const right = rng() < 0.45;
  if (level === 1) {
    const unit = pick(rng, ["cm", "m", "dm"]);
    let alpha = randInt(rng, 20, 340); if (alpha % 30 === 0) alpha += 5;
    const r = niceR(rng, 2, 20);
    const b = (alpha / 180) * PI * r;
    const kind = right ? pick(rng, ["ok180", "ok360"]) : pick(rng, ["half", "double", "area"]);
    const shown = kind === "half" ? b / 2 : kind === "double" ? 2 * b : kind === "area" ? (alpha / 360) * PI * r * r : b;
    const formula = kind === "ok180" ? `${alpha}/180 · π · ${fmt(r)}` : kind === "ok360" ? `${alpha}/360 · 2 · π · ${fmt(r)}` : kind === "half" ? `${alpha}/360 · π · ${fmt(r)}` : kind === "double" ? `${alpha}/180 · 2 · π · ${fmt(r)}` : `${alpha}/360 · π · ${fmt(r)}²`;
    const why = kind === "half" ? "Mit 360° im Nenner fehlt die 2 aus dem Umfang 2πr." : kind === "double" ? "Mit 180° im Nenner ist die 2 schon weggekürzt – hier wurde doppelt gerechnet." : "Das ist die Formel für die Fläche des Ausschnitts, nicht für den Bogen.";
    return {
      intro: [txt(`Gesucht ist die Bogenlänge für r = ${u(r, unit)} und α = ${alpha}°. ${name} rechnet: b = ${formula} ≈ ${ux(shown, 1, kind === "area" ? unit + "²" : unit)}.`)],
      steps: checkPair(rng, right, right ? "Vergleiche mit b = α/360° · 2πr = α/180° · πr." : why,
        `Vergleiche mit r = ${u(r, unit)} und α = ${alpha}°: Enthält die Formel den Faktor 2 aus 2πr?`, right ? "Die Rechnung stimmt: α/360° · 2πr = α/180° · πr." : `Falsch: ${why}`,
        [W("Formel", "b = α/360° · 2πr = α/180° · πr."), W("Vergleich", right ? "Die Rechnung passt." : why)],
        st2(`Berechne die Bogenlänge richtig. Runde ${roundWord(1)}.`, [txt("b ≈ ", rgap(b, 1, { unit, pi314: pp(b), mistakes: [{ value: b / 2, message: "Das ist nur die Hälfte: b = α/180° · πr." }, { value: 2 * b, message: "Das ist doppelt so viel: b = α/180° · πr." }, { value: (alpha / 360) * PI * r * r, message: "Das ist die Fläche." }] }))],
          `Bei r = ${u(r, unit)} und α = ${alpha}°: Welcher Faktor gehört vor π?`, `Der Anteil ist ${alpha}° : 180° = ${fx(alpha / 180, 2)}. Was ergibt das mal π · ${u(r, unit)}?`, `b = ${alpha}°/180° · π · ${u(r, unit)} ≈ ${ux(b, 1, unit)}`,
          [W("Formel", "Mit 180° im Nenner.", ["b = α/180° · π · r"]), W("Rechnen", "Einsetzen.", [`≈ ${ux(b, 1, unit)}`])])),
    };
  }
  if (level === 2) {
    const unit = pick(rng, ["cm", "m", "dm"]);
    const alpha = pick(rng, [40, 45, 72, 80, 100, 120, 135, 150, 200, 225, 250, 30, 60, 110]);
    const dd = randInt(rng, 4, 30);
    const r = dd / 2;
    const A = (alpha / 360) * PI * r * r;
    const kind = right ? pick(rng, ["ok", "okd"]) : pick(rng, ["d", "180"]);
    const shown = kind === "d" ? (alpha / 360) * PI * dd * dd : kind === "180" ? 2 * A : A;
    const formula = kind === "ok" ? `${alpha}/360 · π · ${fmt(r)}²` : kind === "okd" ? `${alpha}/360 · π · (${fmt(dd)} : 2)²` : kind === "d" ? `${alpha}/360 · π · ${fmt(dd)}²` : `${alpha}/180 · π · ${fmt(r)}²`;
    const why = kind === "d" ? "Im Quadrat steht der Durchmesser statt des Radius – das Ergebnis wird viermal so groß." : "Bei der Fläche ist der Anteil α/360°, nicht α/180°.";
    return {
      intro: [txt(`Ein Kreisausschnitt stammt aus einem Kreis mit dem Durchmesser ${u(dd, unit)}; α = ${alpha}°. ${name} rechnet: A = ${formula} ≈ ${ux(shown, 1, unit + "²")}.`)],
      steps: checkPair(rng, right, right ? "Welcher Wert steht im Quadrat – und welcher Anteil wird genommen?" : why,
        `Der Durchmesser ist ${u(dd, unit)} und α = ${alpha}°. Prüfe nacheinander: Anteil von α, Wert im Quadrat, Formel A = α/360° · π · r².`, right ? "Die Rechnung stimmt." : `Falsch: ${why}`,
        [W("Formel", "A = α/360° · π · r² mit r = d : 2."), W("Vergleich", right ? "Anteil und Radius passen." : why)],
        st2(`Berechne den Flächeninhalt richtig. Runde ${roundWord(1)}.`, [txt("A ≈ ", rgap(A, 1, { unit: unit + "²", pi314: pp(A), mistakes: [{ value: (alpha / 360) * PI * dd * dd, message: "Das ist mit dem Durchmesser gerechnet." }, { value: 2 * A, message: "Der Anteil ist α/360°." }, { value: (alpha / 360) * PI * r, message: "r muss quadriert werden." }] }))],
          `Der Durchmesser ist ${u(dd, unit)}. Welcher Radius gehört in π · r²?`, `Der Radius ist ${u(dd, unit)} : 2 = ${u(r, unit)}. Was ergibt ${alpha}°/360° · π · r²?`, `A = ${alpha}°/360° · π · ${usq(r, unit)} ≈ ${ux(A, 1, unit + "²")}`,
          [W("Radius", "Durchmesser halbieren.", [`r = ${u(r, unit)}`]), W("Fläche", "Einsetzen.", [`≈ ${ux(A, 1, unit + "²")}`])])),
    };
  }
  const alpha = pick(rng, [60, 72, 90, 100, 120, 135, 150, 180]);
  const cx = pick(rng, [
    { t: "Beetstreifen", unit: "m", ri: [2, 12], w: [1, 3] }, { t: "Wegstück", unit: "m", ri: [5, 15], w: [1, 3] },
    { t: "Sitzreihe", unit: "m", ri: [8, 20], w: [1, 2] }, { t: "Stück eines runden Bilderrahmens", unit: "cm", ri: [10, 20], w: [2, 5] },
    { t: "Rasenkante am Rondell", unit: "m", ri: [3, 8], w: [1, 2] },
  ]);
  const unit = cx.unit;
  const ri = randInt(rng, cx.ri[0], cx.ri[1]), w = randInt(rng, cx.w[0], cx.w[1]);
  const ra = ri + w;
  const A = (alpha / 360) * PI * (ra * ra - ri * ri);
  const kind = right ? pick(rng, ["ok", "ok2"]) : pick(rng, ["big", "diff2"]);
  const shown = kind === "big" ? (alpha / 360) * PI * ra * ra : kind === "diff2" ? (alpha / 360) * PI * w * w : A;
  const formula = kind === "ok" ? `${alpha}/360 · π · (${ra}² − ${ri}²)` : kind === "ok2" ? `${alpha}/360 · π · ${ra}² − ${alpha}/360 · π · ${ri}²` : kind === "big" ? `${alpha}/360 · π · ${ra}²` : `${alpha}/360 · π · (${ra} − ${ri})²`;
  const why = kind === "big" ? "Das ist der volle Ausschnitt des großen Kreises – der innere Teil gehört nicht zum Ring." : "$(r_1 - r_2)^2$ ist nicht $r_1^2 - r_2^2$. Rechne großer minus kleiner Ausschnitt.";
  return {
    intro: [txt(`Ein Ringausschnitt (${cx.t}) hat den inneren Radius ${u(ri, unit)}, die Breite ${u(w, unit)} und α = ${alpha}°. ${name} rechnet: A = ${formula} ≈ ${ux(shown, 1, unit + "²")}.`)],
    steps: checkPair(rng, right, right ? "Rechne selbst: großer Ausschnitt minus kleiner Ausschnitt." : why,
      `Innen ist r = ${u(ri, unit)}, die Breite ${u(w, unit)}. Berücksichtigt der Term beide Kreisflächen?`, right ? "Die Rechnung stimmt." : `Falsch: ${why}`,
      [W("Idee", "Großer minus kleiner Ausschnitt."), W("Vergleich", right ? "Beide Radien kommen richtig vor." : why)],
      st2(`Berechne den Flächeninhalt richtig. Runde ${roundWord(1)}.`, [txt("A ≈ ", rgap(A, 1, { unit: unit + "²", pi314: pp(A), mistakes: [{ value: (alpha / 360) * PI * ra * ra, message: "Das ist der volle große Ausschnitt." }, { value: (alpha / 360) * PI * w * w, message: "$(r_1 - r_2)^2$ ist nicht $r_1^2 - r_2^2$." }] }))],
        `Innen ist r = ${u(ri, unit)}, außen ${u(ri, unit)} + ${u(w, unit)}. Welche zwei Kreisflächen werden verglichen?`, `Der äußere Radius ist ${u(ri, unit)} + ${u(w, unit)} = ${u(ra, unit)}. Was ergibt der große Ausschnitt minus dem kleinen?`, `r₁ = ${u(ra, unit)}; A = ${alpha}°/360° · π · (${usq(ra, unit)} − ${usq(ri, unit)}) ≈ ${ux(A, 1, unit + "²")}`,
        [W("Radien", "außen = innen + Breite.", [`r₁ = ${u(ra, unit)}`]), W("Fläche", "Differenz der Ausschnitte.", [`≈ ${ux(A, 1, unit + "²")}`])])),
    context: cx.t,
  };
}

// ===========================================================================
// Streifzug: Wege zu π

interface PiFormula { name: string; show: string; term: (k: number) => string; part: (n: number) => number; approx?: (s: number) => number; approxText?: string }
const sumTo = (n: number, f: (k: number) => number) => { let s = 0; for (let k = 1; k <= n; k++) s += f(k); return s; };
const prodTo = (n: number, f: (k: number) => number) => { let s = 1; for (let k = 1; k <= n; k++) s *= f(k); return s; };
const PI_FORMULAS: PiFormula[] = [
  { name: "Leibniz-Reihe", show: "$\\pi = 4 - \\frac{4}{3} + \\frac{4}{5} - \\frac{4}{7} + \\ldots$", term: (k) => (k === 1 ? "$4$" : `$${k % 2 ? "+" : "-"}\\frac{4}{${2 * k - 1}}$`), part: (n) => sumTo(n, (k) => ((k % 2 ? 1 : -1) * 4) / (2 * k - 1)) },
  { name: "Nilakantha-Reihe", show: "$\\pi = 3 + \\frac{4}{2 \\cdot 3 \\cdot 4} - \\frac{4}{4 \\cdot 5 \\cdot 6} + \\ldots$", term: (k) => (k === 1 ? "$3$" : `$${k % 2 ? "-" : "+"}\\frac{4}{${2 * k - 2} \\cdot ${2 * k - 1} \\cdot ${2 * k}}$`), part: (n) => 3 + sumTo(n - 1, (k) => ((k % 2 ? 1 : -1) * 4) / ((2 * k) * (2 * k + 1) * (2 * k + 2))) },
  { name: "Wallis-Produkt", show: "$\\pi = 2 \\cdot \\left(\\frac{2}{1} \\cdot \\frac{2}{3}\\right) \\cdot \\left(\\frac{4}{3} \\cdot \\frac{4}{5}\\right) \\cdots$", term: (k) => (k === 1 ? "$2 \\cdot \\frac{2}{1} \\cdot \\frac{2}{3}$" : `$\\cdot \\frac{${2 * k}}{${2 * k - 1}} \\cdot \\frac{${2 * k}}{${2 * k + 1}}$`), part: (n) => 2 * prodTo(n, (k) => ((2 * k) / (2 * k - 1)) * ((2 * k) / (2 * k + 1))) },
  { name: "Basel-Reihe", show: "$\\frac{\\pi^2}{6} = 1 + \\frac{1}{4} + \\frac{1}{9} + \\ldots$, also $\\pi \\approx \\sqrt{6 \\cdot S}$", term: (k) => (k === 1 ? "$1$" : `$+\\frac{1}{${k * k}}$`), part: (n) => sumTo(n, (k) => 1 / (k * k)), approx: (s) => Math.sqrt(6 * s), approxText: "$\\sqrt{6 \\cdot S}$" },
  { name: "Euler-Reihe", show: "$\\frac{\\pi^2}{12} = 1 - \\frac{1}{4} + \\frac{1}{9} - \\ldots$, also $\\pi \\approx \\sqrt{12 \\cdot S}$", term: (k) => (k === 1 ? "$1$" : `$${k % 2 ? "+" : "-"}\\frac{1}{${k * k}}$`), part: (n) => sumTo(n, (k) => (k % 2 ? 1 : -1) / (k * k)), approx: (s) => Math.sqrt(12 * s), approxText: "$\\sqrt{12 \\cdot S}$" },
  { name: "Reihe mit √12", show: "$\\pi = \\sqrt{12} \\cdot \\left(1 - \\frac{1}{3 \\cdot 3} + \\frac{1}{5 \\cdot 3^2} - \\frac{1}{7 \\cdot 3^3} + \\ldots\\right)$", term: (k) => (k === 1 ? "$\\sqrt{12} \\cdot 1$" : `$${k % 2 ? "+" : "-"}\\frac{\\sqrt{12}}{${2 * k - 1} \\cdot 3^{${k - 1}}}$`), part: (n) => Math.sqrt(12) * sumTo(n, (k) => (k % 2 ? 1 : -1) / ((2 * k - 1) * 3 ** (k - 1))) },
];

function piTable(rng: Rng, f: PiFormula, k0: number, n: number, givenRows: Set<number>): { node: Content; lastApprox: number } {
  const approx = (k: number) => (f.approx ? f.approx(f.part(k)) : f.part(k));
  const show = (v: number) => (Math.abs(v - Math.round(v)) < 1e-12 ? fmt(Math.round(v)) : fx(v, 4));
  const head: Inline[][] = f.approx ? [["n"], ["neues Glied"], ["Teilsumme S"], [`Näherung ${f.approxText}`]] : [["n"], ["neues Glied"], ["Näherung für π"]];
  const rows: Inline[][][] = [];
  const wallis = f.name === "Wallis-Produkt";
  for (let k = k0; k < k0 + n; k++) {
    const s = f.part(k);
    const prev = k > 1 ? roundTo(f.part(k - 1), 4) : 0;
    const alt = k > 1 ? (wallis ? prev * (s / f.part(k - 1)) : prev + (s - f.part(k - 1))) : s;
    const row: Inline[][] = [[String(k)], [f.term(k)]];
    if (givenRows.has(k)) {
      row.push([show(s)]);
      if (f.approx) row.push([show(approx(k))]);
    } else {
      const ms = wallis ? [{ value: s / 2, message: "Der Startfaktor 2 vor dem Produkt fehlt." }] : k === 1 ? [] : [{ value: s - 2 * (s - f.part(k - 1)), message: "Achte auf das Vorzeichen des neuen Glieds." }];
      row.push([rgap(s, 4, { alts: k > 1 ? [alt] : [], mistakes: ms })]);
      if (f.approx) row.push([rgap(approx(k), 4, { alts: [f.approx(roundTo(s, 4))], mistakes: [{ value: s, message: `Das ist noch die Teilsumme S. Die Näherung ist ${f.approxText}.` }] })]);
    }
    rows.push(row);
  }
  void rng;
  return { node: { t: "table", head, rows }, lastApprox: approx(k0 + n - 1) };
}

function piSumme(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const [f1, f2] = shuffle(rng, PI_FORMULAS).slice(0, 2);
    const n = randInt(rng, 3, 6);
    const a1 = f1.approx ? f1.approx(f1.part(n)) : f1.part(n);
    const a2 = f2.approx ? f2.approx(f2.part(n)) : f2.part(n);
    const d1 = Math.abs(a1 - PI), d2 = Math.abs(a2 - PI);
    const better = d1 < d2 ? f1.name : f2.name;
    const how = (f: PiFormula, a: number) => (f.approx ? `S = ${fx(f.part(n), 4)}; π ≈ ${f.approxText} ≈ ${fx(a, 4)}` : `≈ ${fx(a, 4)}`);
    return {
      intro: [txt(`${f1.name}: ${f1.show}`), txt(`${f2.name}: ${f2.show}`)],
      steps: [
        st2(`Berechne mit beiden Formeln die Näherung nach ${n} Gliedern bzw. Faktoren-Paaren. Runde ${roundWord(4)}.`, [
          txt(`${f1.name}: π ≈ `, rgap(a1, 4)), txt(`${f2.name}: π ≈ `, rgap(a2, 4)),
        ], `Schreibe die ersten ${n} Glieder bzw. Faktoren-Paare jeder Formel auf. Welche Rechnung musst du in den Taschenrechner eintippen, und wo gehört eine Klammer hin?`,
        [f1, f2].map((g) => `${g.name}: ${g.name === "Wallis-Produkt" ? "multipliziere die Faktoren der Paare" : g.name === "Reihe mit √12" ? "rechne die Klammer mit den Gliedern aus, danach mal $\\sqrt{12}$" : g.approx ? `addiere die ${n} Glieder zu S und setze S in ${g.approxText} ein` : "addiere bzw. subtrahiere die Glieder nacheinander"}.`).join(" "), `${f1.name}: ${fx(a1, 4)}; ${f2.name}: ${fx(a2, 4)}; π ≈ 3,1416`,
        [W(f1.name, `${n} Glieder.`, [how(f1, a1)]), W(f2.name, `${n} Glieder.`, [how(f2, a2)])]),
        st("Welche Formel nähert π schneller an?", [choiceWith(rng, better, [{ option: better === f1.name ? f2.name : f1.name, message: "Vergleiche die Abstände der beiden Näherungen zu π ≈ 3,1416." }, { option: "beide gleich schnell", message: "Die Abstände zu π sind verschieden." }])],
          `Die Werte aus Schritt 1 gelten für ${n} Glieder oder Paare. Welcher Abstand zur π-Taste ist kleiner?`, `Abstände: ${f1.name} ${fx(d1, 4)}, ${f2.name} ${fx(d2, 4)} – ${better} ist schneller.`,
          [W("Abstände", "Betrag der Differenz zu π.", [`${fx(d1, 4)} bzw. ${fx(d2, 4)}`]), W("Vergleich", `Kleinerer Abstand nach gleich vielen Schritten: ${better}.`)]),
      ],
      context: f1.name + "/" + f2.name,
    };
  }
  const f = pick(rng, PI_FORMULAS);
  const n = level === 1 ? 3 : 5;
  // √12-Reihe konvergiert so schnell, dass ab k = 4 alle Zeilen schon 3,1416 zeigen: dort nur k0 = 1 bis 3
  const k0 = randInt(rng, 1, f.name === "Reihe mit √12" ? 3 : 8);
  const rowsK = Array.from({ length: n }, (_, i) => k0 + i);
  // Einstieg mitten in der Reihe: die erste Zeile ist dann immer gegeben
  const given = new Set<number>(k0 > 1 ? [k0] : []);
  const extra = randInt(rng, k0 > 1 ? 0 : 1, level === 1 ? 1 : 2);
  for (const k of shuffle(rng, rowsK.slice(k0 > 1 ? 1 : 0)).slice(0, extra)) given.add(k);
  if (given.size >= n) given.delete(rowsK[n - 1]);
  const { node, lastApprox } = piTable(rng, f, k0, n, given);
  const okRows = rowsK.filter((k) => Math.abs((f.approx ? f.approx(f.part(k)) : f.part(k)) - PI) >= 0.0005);
  if (!okRows.length) return piSumme(level, rng);
  const kE = rowsK.find((k) => !given.has(k)) ?? rowsK[0];
  const prevText = kE > 1 && given.has(kE - 1) ? ` (${fx(f.part(kE - 1), 4)})` : "";
  const colName = f.approx ? "Teilsumme S" : "Näherung";
  const tabHint = f.name === "Wallis-Produkt"
    ? `Beginne bei der ersten leeren Zeile, n = ${kE}. Welche Faktoren stehen dort in der Spalte „neues Glied“?`
    : `Beginne bei der ersten leeren Zeile, n = ${kE}. Was steht dort in der Spalte „neues Glied“, und welches Vorzeichen hat es?`;
  const tabRetry = f.name === "Wallis-Produkt"
    ? (kE === 1 ? "In der Zeile n = 1 steht der Startfaktor 2 mit den beiden Brüchen. Tippe das Produkt in den Taschenrechner." : `Multipliziere den Wert der Zeile n = ${kE - 1}${prevText} mit den neuen Faktoren aus der Zeile n = ${kE}.`)
    : kE === 1
      ? `In der Zeile n = 1 steht nur das erste Glied. Tippe es in den Taschenrechner${f.approx ? ` und setze die ${colName} danach in ${f.approxText} ein` : ""}.`
      : `Nimm die ${colName} der Zeile n = ${kE - 1}${prevText} und addiere das neue Glied der Zeile n = ${kE} mit seinem Vorzeichen${f.approx ? `. Danach ${f.approxText} bilden` : ""}.`;
  const mRow = pick(rng, okRows);
  const mApprox = f.approx ? f.approx(f.part(mRow)) : f.part(mRow);
  const dev = Math.abs(mApprox - PI);
  const good = fx(mApprox, 2) === "3,14";
  return {
    intro: [txt(`${f.name}: ${f.show}`), ...(k0 > 1 ? [txt(`Die Tabelle beginnt beim ${k0}. Glied bzw. Faktoren-Paar.`)] : [])],
    steps: [
      st2(`Ergänze die Tabelle. Runde ${roundWord(4)}.`, [node], tabHint, tabRetry,
        `Nach ${k0 + n - 1} Schritten: π ≈ ${fx(lastApprox, 4)}`,
        [W("Rechnen", "Am besten mit dem ungerundeten Wert der vorigen Zeile weiterrechnen (Ans-Taste).", rowsK.map((k) => `n = ${k}: ${fx(f.approx ? f.approx(f.part(k)) : f.part(k), 4)}`)), W("Beobachten", "Die Näherungen pendeln um π bzw. wachsen auf π zu.")]),
      st2(`Wie weit liegt die Näherung für n = ${mRow} von π entfernt? Runde ${roundWord(4)}.`, [txt("Abweichung ≈ ", rgap(dev, 4, { alts: [Math.abs(roundTo(mApprox, 4) - PI)] }))],
        `Die Näherung für n = ${mRow} steht in der Tabelle. Wie groß ist ihr Abstand zur π-Taste?`, `Die Näherung für n = ${mRow} ist ${fx(mApprox, 4)}. Ziehe davon π = 3,14159… ab und nimm den Betrag.`, `|${fx(mApprox, 4)} − π| ≈ ${fx(dev, 4)}`,
        [W("Differenz", "Näherung minus π, ohne Vorzeichen.", [`≈ ${fx(dev, 4)}`]), W("Deuten", good ? "Auf zwei Nachkommastellen gerundet ergibt sich schon 3,14." : `Auf zwei Nachkommastellen gerundet ergibt sich ${fx(mApprox, 2)} – noch nicht 3,14.`)]),
    ],
    context: f.name,
  };
}

// pi-monte-carlo -----------------------------------------------------------------

/** normalverteilte Zufallszahl (Box-Muller) */
const gauss = (rng: Rng) => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * PI * rng());

function monteCarloCoord(dots: Pt[]): Content {
  return { t: "coord", xMax: 1, yMax: 1, xStep: 0.1, yStep: 0.1, xLabelEvery: 0.5, yLabelEvery: 0.5, graphs: [{ fn: "sqrt(1-x^2)", domain: [0, 1], color: "accent" }], dots };
}

/** Zufallspunkte im Einheitsquadrat mit genau `hits` Punkten im Viertelkreis (eigener Zufall aus n und hits, damit die Aufgabe gleich bleibt) */
function monteCarloDots(n: number, hits: number): Pt[] {
  const r = createRng(n * 7919 + hits * 104729 + 17);
  const dots: Pt[] = [];
  const place = (want: number, isIn: boolean) => {
    for (let got = 0, t = 0; got < want && t < 200000; t++) {
      const p: Pt = [Math.round((0.01 + r() * 0.98) * 1000) / 1000, Math.round((0.01 + r() * 0.98) * 1000) / 1000];
      const d = Math.hypot(p[0], p[1]);
      if (isIn ? d >= 0.985 : d <= 1.015) continue;
      dots.push(p);
      got++;
    }
  };
  place(n - hits, false);
  place(hits, true);
  return dots;
}

function monteCarlo(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const n1 = pick(rng, [100, 200, 50]);
    const n2 = pick(rng, [10000, 5000, 20000]);
    const k = (n: number) => Math.round((n * PI) / 4 + gauss(rng) * Math.sqrt(n * 0.1686));
    let k1 = k(n1), k2 = k(n2);
    for (let t = 0; t < 20 && Math.abs((4 * k2) / n2 - PI) > 0.03; t++) k2 = k(n2);
    if (rng() < 0.2) {
      // etwa jeder fünfte Fall: der kleine Versuch liegt zufällig näher an π als der große
      k1 = Math.round((n1 * PI) / 4);
      const d1 = Math.abs((4 * k1) / n1 - PI);
      for (let t = 0; t < 200 && Math.abs((4 * k2) / n2 - PI) <= d1; t++) k2 = k(n2);
      if (Math.abs((4 * k2) / n2 - PI) <= d1) k2 = Math.round((n2 * PI) / 4 + (n2 * d1) / 2 + 3);
    } else {
      for (let t = 0; t < 20 && Math.abs((4 * k1) / n1 - PI) < 0.02; t++) k1 = k(n1);
    }
    const p1 = (4 * k1) / n1, p2 = (4 * k2) / n2;
    return {
      intro: [txt(`Eine Simulation setzt zufällig Punkte in das Einheitsquadrat. Versuch 1: ${fmt(n1)} Punkte, davon ${fmt(k1)} im Viertelkreis. Versuch 2: ${fmt(n2)} Punkte, davon ${fmt(k2)} im Viertelkreis.`),
        keyless(txt(`Das Bild zeigt Versuch 1 mit ${fmt(n1)} Punkten.`)), keyless(monteCarloCoord(monteCarloDots(n1, k1)))],
      steps: [
        st(`Berechne beide Näherungen π ≈ 4 · Treffer : Punkte. Runde, falls nötig, ${roundWord(3)}.`, [txt("Versuch 1: π ≈ ", rgap(p1, 3, { mistakes: [{ value: k1 / n1, message: "Noch mal 4: Der Viertelkreis ist nur ein Viertel des Kreises." }] })), txt("Versuch 2: π ≈ ", rgap(p2, 3, { mistakes: [{ value: k2 / n2, message: "Noch mal 4: Der Viertelkreis ist nur ein Viertel des Kreises." }] }))],
          `Versuch 1 hat ${fmt(n1)} Punkte, davon ${fmt(k1)} Treffer. Welcher Bruchteil ist das?`, `4 · ${fmt(k1)} : ${fmt(n1)} ≈ ${fx(p1, 3)}; 4 · ${fmt(k2)} : ${fmt(n2)} ≈ ${fx(p2, 3)}`,
          [W("Idee", "Trefferanteil ≈ π/4.", ["π ≈ 4 · Treffer : Punkte"]), W("Rechnen", "Beide Versuche.", [`${fx(p1, 3)} und ${fx(p2, 3)}`])]),
        st("Welche Aussage stimmt?", [choiceWith(rng, "Mit mehr Punkten wird die Näherung meistens genauer, aber nicht in jedem Versuch sicher.", [
          { option: "Mit mehr Punkten ergibt sich immer genau π.", message: "Auch bei vielen Punkten bleibt eine zufällige Abweichung." },
          { option: "Die Anzahl der Punkte spielt keine Rolle.", message: "Vergleiche die Abstände deiner beiden Näherungen zu π." },
          { option: "Mit weniger Punkten wird die Näherung genauer.", message: "Wenige Punkte hängen stark vom Zufall ab." },
        ])], `Die Näherungen aus Schritt 1 gelten für ${fmt(n1)} und ${fmt(n2)} Punkte. Welche liegt näher an π?`, `Abstände: ${fx(Math.abs(p1 - PI), 3)} und ${fx(Math.abs(p2 - PI), 3)}. Mehr Punkte: meist genauer, aber nie sicher exakt.`,
        [W("Abstände", "Beide mit π vergleichen.", [`${fx(Math.abs(p1 - PI), 3)} bzw. ${fx(Math.abs(p2 - PI), 3)}`]), W("Zufall", "Das Gesetz der großen Zahlen: Mit mehr Versuchen schwankt der Anteil weniger.")]),
      ],
      context: "Simulation",
    };
  }
  const N = level === 1 ? 100 : randInt(rng, 24, 40);
  // erst die Trefferzahl würfeln (Binomialverteilung genähert), dann die Punkte innen bzw. außen setzen –
  // so ist die Schätzung im Mittel unverzerrt, auch mit Sperrzone am Bogen
  const hits = Math.max(0, Math.min(N, Math.round((N * PI) / 4 + gauss(rng) * Math.sqrt(N * 0.1686))));
  const [rin, rout, gapMin] = level === 1 ? [0.97, 1.03, 0] : [0.94, 1.06, 0.055];
  const dots: Pt[] = [];
  const place = (want: number, isIn: boolean) => {
    let got = 0;
    for (let t = 0; got < want && t < 40000; t++) {
      const p: Pt = [randInt(rng, 1, 99) / 100, randInt(rng, 1, 99) / 100];
      const d = Math.hypot(p[0], p[1]);
      if (isIn ? d >= rin : d <= rout) continue;
      if (gapMin && dots.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < gapMin)) continue;
      dots.push(p);
      got++;
    }
    return got;
  };
  const outside = place(N - hits, false);
  const inside = place(hits, true);
  const total = inside + outside;
  if (total !== N) return monteCarlo(level, rng);
  const coord = monteCarloCoord(dots);
  if (level === 1) {
    const f = m`\pi \approx 4 \cdot \frac{${{ gap: "number", answer: inside } as NumberGap}}{${{ gap: "number", answer: N } as NumberGap}}`;
    f.groups = [{ kind: "frac", num: 0, den: 1, value: [inside, N], unsigned: true }];
    return {
      intro: [txt(`Eine Simulation hat ${N} Zufallspunkte in das Quadrat gesetzt. ${inside} davon liegen im Viertelkreis (Radius 1).`), coord],
      steps: [
        st("Setze in die Formel ein.", [f], `Im Viertelkreis liegen ${inside} von ${N} Punkten. Welcher Bruchteil ist das?`, `π ≈ 4 · ${inside}/${N}`,
          [W("Idee", "Der Viertelkreis hat die Fläche π/4, das Quadrat die Fläche 1."), W("Anteil", "Treffer durch alle Punkte ≈ π/4.", [`${inside}/${N}`])]),
        st2("Berechne die Näherung.", [txt("π ≈ ", egap((4 * inside) / N, { mistakes: [{ value: inside / N, message: "Noch mal 4." }, { value: (4 * N) / inside, message: "Treffer oben, alle Punkte unten." }] }))],
          `Der Bruch aus Schritt 1 ist ${inside}/${N}. Was ergibt er mal 4?`, `${inside} · 4 = ${4 * inside}. Was ergibt ${4 * inside} : ${N}?`, `4 · ${inside} : ${N} = ${fmt(clean((4 * inside) / N))}`,
          [W("Rechnen", "Mal 4.", [`${fmt(clean((4 * inside) / N))}`]), W("Vergleich", `π ≈ 3,14 – Abweichung ${fmt(clean(Math.abs(roundTo((4 * inside) / N - PI, 2))))}.`)]),
      ],
      context: "Simulation",
    };
  }
  const p = (4 * inside) / N;
  return {
    intro: [txt(`Im Quadrat liegen ${N} zufällig gesetzte Punkte. Der Bogen ist ein Viertelkreis mit dem Radius 1.`), coord],
    steps: [
      st("Zähle die Punkte im Viertelkreis.", [txt("Treffer: ", egap(inside, { mistakes: [{ value: N - inside, message: "Das sind die Punkte außerhalb des Bogens." }] }))], `Im Quadrat liegen ${N} Punkte. Wie viele davon liegen unter dem Bogen?`, `${inside} von ${N} Punkten`,
        [W("Zählen", "Punkte unter dem Bogen.", [`${inside}`]), W("Kontrolle", "Außerhalb liegen die übrigen.", [`${N} − ${inside} = ${N - inside}`])]),
      st2(`Schätze π mit π ≈ 4 · Treffer : Punkte. Runde ${roundWord(2)}.`, [txt("π ≈ ", rgap(p, 2, { mistakes: [{ value: inside / N, message: "Noch mal 4." }, { value: (4 * (N - inside)) / N, message: "Nimm die Treffer im Viertelkreis." }] }))],
        `Aus Schritt 1 kennst du die Trefferzahl. Wie kommst du mit ${N} Punkten auf π?`, `4 · ${inside} = ${4 * inside}. Teile das durch ${N}.`, `4 · ${inside} : ${N} ≈ ${fx(p, 2)}`,
        [W("Formel", "π ≈ 4 · Treffer : Punkte."), W("Rechnen", "Einsetzen und runden.", [`≈ ${fx(p, 2)}`])]),
    ],
    context: "Zählen",
  };
}

// pi-historisch ------------------------------------------------------------------

interface HistPi { who: string; text: string; v: number; frac?: [number, number] }
const HIST: HistPi[] = [
  { who: "Bibel, Tempelbecken", text: "3", v: 3, frac: [3, 1] },
  { who: "Babylon, Keilschrift", text: "3 1/8", v: 3.125, frac: [25, 8] },
  { who: "Ägypten, Papyrus Rhind", text: "256/81", v: 256 / 81, frac: [256, 81] },
  { who: "Archimedes", text: "22/7", v: 22 / 7, frac: [22, 7] },
  { who: "Archimedes, untere Grenze", text: "223/71", v: 223 / 71, frac: [223, 71] },
  { who: "Zu Chongzhi, China", text: "355/113", v: 355 / 113, frac: [355, 113] },
  { who: "Ptolemäus", text: "377/120", v: 377 / 120, frac: [377, 120] },
  { who: "Indien", text: "√10", v: Math.sqrt(10) },
  { who: "Aryabhata", text: "3,1416", v: 3.1416 },
];

const histShow = (h: HistPi): Inline => {
  const mixed = /^(\d+) (\d+)\/(\d+)$/.exec(h.text);
  if (mixed) return { frac: { whole: Number(mixed[1]), num: Number(mixed[2]), den: Number(mixed[3]) } };
  const frac = /^(\d+)\/(\d+)$/.exec(h.text);
  if (frac) return { frac: { num: Number(frac[1]), den: Number(frac[2]) } };
  if (h.text === "√10") return "$\\sqrt{10}$";
  return h.text;
};

/** schwer: zwei sehr genaue Näherungen (Unterschied erst in der 5. Nachkommastelle) vergleichen */
function closeStep(rng: Rng) {
  const CLOSE = HIST.filter((h) => ["355/113", "377/120", "3,1416", "22/7", "223/71"].includes(h.text));
  const opts = shuffle(rng, CLOSE).slice(0, 3);
  const sorted = [...opts].sort((a, b) => Math.abs(a.v - PI) - Math.abs(b.v - PI));
  const [better, ...worse] = sorted;
  const label = (h: HistPi) => `${h.text} (${h.who})`;
  return st("Welche dieser Näherungen liegt am nächsten an π?", [choiceWith(rng, label(better), worse.map((w) => ({ option: label(w), message: "Rechne alle mit mindestens 6 Nachkommastellen aus und vergleiche die Abstände zu π = 3,1415926…" })))],
    `Rechne alle drei Näherungen mit mindestens 6 Nachkommastellen aus. Vergleiche dann ihren Abstand zu π = 3,1415926…`, sorted.map((h) => `${h.text} ≈ ${fx(h.v, 7)} (Abstand ${fx(Math.abs(h.v - PI), 7)})`).join("; "),
    [W("Ausrechnen", "Viele Nachkommastellen.", sorted.map((h) => `${h.text} ≈ ${fx(h.v, 7)}`)), W("Vergleich", "Kleinster Abstand zu π gewinnt.", [`${better.text}`])]);
}

/** Messung „ringsum“ (Bogen am Rand) und „quer hindurch“ (Strecke durch die Mitte), ohne Zahlen */
function ringAndAcross(): SketchContent {
  const c: Pt = [2.9, 2.6], R = 2.2;
  return sk(5.8, 5.6, [
    { k: "circle", center: c, r: R, fill: "water", color: "muted" },
    { k: "arc", center: c, r: R, from: 270, to: 269.9, thick: true, color: "coral", label: "ringsum" },
    { k: "line", from: [c[0] - R, c[1]], to: [c[0] + R, c[1]], thick: true, color: "accent", arrow: "both", label: "quer hindurch" },
  ]);
}

function piHistorisch(level: Level, rng: Rng): Draft {
  if (level === 1) {
    // leicht: deutlich unterscheidbare Werte (Abstände zu π mindestens doppelt so groß und ≥ 0,01 auseinander)
    const EASY = HIST.filter((h) => ["3", "3 1/8", "22/7", "√10"].includes(h.text));
    let pickd: HistPi[] = [];
    for (let t = 0; t < 300; t++) {
      const hist = shuffle(rng, EASY).slice(0, 2);
      const who = pick(rng, KIDS);
      const v = pick(rng, [3.0, 3.1, 3.2, 3.3]);
      pickd = shuffle(rng, [...hist, { who: `Messung von ${who}`, text: fx(v, 1), v }]);
      const ds = pickd.map((h) => Math.abs(h.v - PI)).sort((a, b) => a - b);
      if (ds[1] >= 2 * ds[0] && ds[2] >= 2 * ds[1] && ds[1] - ds[0] >= 0.01) break;
    }
    const best = rng() < 0.5;
    const items = pickd.map((h) => ({ text: `${h.text} (${h.who})`, key: (best ? 1 : -1) * Math.abs(h.v - PI), v: h.v }));
    const node = sortNode(rng, items, true, best ? "genaueste zuerst" : "ungenaueste zuerst") as Extract<Content, { t: "sort" }>;
    const valOf = (t: string) => items.find((x) => x.text === t)!.v;
    const byValue = node.items.map((_, i) => i).sort((x, y) => valOf(node.items[x]) - valOf(node.items[y]));
    if (byValue.join() !== node.answer.join()) node.mistakes = [{ order: byValue, message: "Das ist nach der Größe sortiert. Entscheidend ist der Abstand zu π ≈ 3,14." }];
    return {
      intro: [txt("Zwei überlieferte Näherungen für π und ein Messergebnis aus der Klasse (Umfang : Durchmesser einer Dose).")],
      steps: [st(`Ordne die Werte nach ihrer Genauigkeit (${best ? "genaueste" : "ungenaueste"} zuerst).`, [node], `Beginne mit ${pickd[0].text}. Wie groß ist der Abstand dieses Werts zur π-Taste?`,
        pickd.map((h) => `${h.text} ≈ ${fx(h.v, 3)} (Abstand ${fx(Math.abs(h.v - PI), 3)})`).join("; "),
        [W("Dezimalzahlen", "Mit dem Taschenrechner.", pickd.map((h) => `${h.text} ≈ ${fx(h.v, 3)}`)), W("Abstände", "Kleinster Abstand = genaueste.", pickd.map((h) => `${h.text}: ${fx(Math.abs(h.v - PI), 3)}`))])],
      context: pickd.map((h) => h.text).sort().join("/"),
    };
  }
  if (level === 2) {
    const h = pick(rng, HIST.filter((x) => Math.abs(x.v - PI) > 0.0005));
    const dv = Math.abs(h.v - PI);
    const pct = (dv / PI) * 100;
    const pd = pct < 0.1 ? 3 : 2;
    const dm = dv < 0.01 ? randInt(rng, 10, 60) : randInt(rng, 2, 40);
    const errCm = dv * dm * 100;
    const inMm = errCm < 10;
    const err = inMm ? errCm * 10 : errCm;
    const eu = inMm ? "mm" : "cm";
    const obj = pick(rng, ["eines runden Beckens", "eines Rades", "eines runden Turms", "eines Brunnens", "einer runden Arena", "eines Karussells"]);
    return {
      intro: [txt("Näherung für π aus der Geschichte: ", histShow(h), ` (${h.who}).`)],
      steps: [
        st2(`Um wie viel Prozent weicht die Näherung von π ab? Runde ${roundWord(pd)}.`, [txt("Abweichung ≈ ", rgap(pct, pd, { unit: "%", mistakes: [{ value: dv, message: "Das ist die absolute Abweichung. In Prozent: durch π teilen, mal 100." }, { value: (dv / h.v) * 100, message: "Bezugswert ist der echte Wert π, nicht die Näherung." }] }))],
          `Die Näherung ${h.text} weicht von π ab. Auf welchen Wert beziehst du die Abweichung?`, `|${h.text} − π| ≈ ${fx(dv, 5)}. Teile das durch π und nimm mal 100.`, `|${fx(h.v, 5)} − π| : π · 100 ≈ ${fx(pct, pd)} %`,
          [W("Differenz", "Näherung minus π.", [`≈ ${fx(dv, 5)}`]), W("Prozent", "Durch π, mal 100.", [`≈ ${fx(pct, pd)} %`])]),
        st2(`Jemand berechnet damit den Umfang ${obj} mit ${dm} m Durchmesser. Wie groß ist der Fehler in ${eu}? Runde ${roundWord(0)}.`, [txt("Fehler ≈ ", rgap(err, 0, { unit: eu, mistakes: [{ value: errCm / 100, message: `Das ist der Fehler in m. Rechne in ${eu} um.` }, { value: err * 2, message: "u = π · d – mit dem Durchmesser, nicht 2 · π · d." }] }))],
          `Der Durchmesser ist ${dm} m. Wie wirkt sich die Abweichung von π auf den Umfang aus?`, `Die Näherung weicht um ${fx(dv, 5)} von π ab. Was ergibt das mal ${dm} m?`, `${fx(dv, 5)} · ${dm} m ≈ ${fx(errCm / 100, 4)} m ≈ ${fx(err, 0)} ${eu}`,
          [W("Ansatz", "u = π · d, also ist der Fehler (Näherung − π) · d."), W("Rechnen", `In ${eu} umrechnen.`, [`≈ ${fx(err, 0)} ${eu}`])]),
      ],
      context: h.who,
    };
  }
  const h = pick(rng, HIST.filter((x) => x.frac && x.v !== 3 && x.v !== 355 / 113));
  const [p, q] = h.frac!;
  const k = p > 100 ? 1 : randInt(rng, 1, 6);
  const unit = pick(rng, ["Ellen", "Schritt", "Fuß", "Handbreit"]);
  const obj = pick(rng, ["ein rundes Becken", "ein Wagenrad", "ein runder Turm", "ein Brunnen", "ein Rundtempel", "ein Säulenkreis"]);
  const dev = Math.abs(p / q - PI);
  return {
    intro: [txt(`Eine alte Beschreibung: „${obj.charAt(0).toUpperCase() + obj.slice(1)} misst ringsum ${fmt(k * p)} ${unit} und quer hindurch ${fmt(k * q)} ${unit}.“`), keyless(ringAndAcross())],
    steps: [
      st("Welcher Wert für π steckt in dieser Beschreibung? Gib ihn als vollständig gekürzten Bruch an.", [txt("π ≈ ", { frac: { num: egap(p), den: egap(q), reduce: "error" } })],
        `Ringsum stehen ${fmt(k * p)} ${unit}, quer hindurch ${fmt(k * q)} ${unit}. Welches Verhältnis ergibt π?`, `${fmt(k * p)} : ${fmt(k * q)} = ${p}/${q}`,
        [W("Verhältnis", "Umfang durch Durchmesser.", [`${fmt(k * p)}/${fmt(k * q)}`]), k === 1 ? W("Kürzen", `${p} und ${q} haben keinen gemeinsamen Teiler außer 1: Der Bruch ist schon vollständig gekürzt.`) : W("Kürzen", `Durch ${k} kürzen.`, [`= ${p}/${q}`])]),
      st2(`Wie groß ist die Abweichung von π? Runde ${roundWord(4)}.`, [txt("Abweichung ≈ ", rgap(dev, 4))], `Ringsum sind es ${fmt(k * p)} ${unit}, quer ${fmt(k * q)} ${unit}. Wie groß ist der Abstand des Bruchs zu π?`, `Der Bruch ergibt ${p}/${q} ≈ ${fx(p / q, 5)}. Wie weit ist dieser Wert von π entfernt?`, `${p}/${q} ≈ ${fx(p / q, 5)}; |${fx(p / q, 5)} − π| ≈ ${fx(dev, 4)}`,
        [W("Dezimalzahl", "Bruch ausrechnen.", [`${p}/${q} ≈ ${fx(p / q, 5)}`]), W("Abstand", "Ohne Vorzeichen.", [`≈ ${fx(dev, 4)}`])]),
      closeStep(rng),
    ],
    context: obj,
  };
}

// ===========================================================================

export const k10KreisBlocks: BlockDef[] = [
  def("kreisumfang-pi-naeherung", piNaeherung),
  def("kreisumfang-berechnen", umfangBerechnen),
  def("kreisumfang-rueckwaerts", umfangRueckwaerts),
  def("kreisumfang-zuordnen", umfangZuordnen),
  figChecked(def("kreisumfang-ueberschlag", umfangUeberschlag)),
  def("kreisumfang-sachaufgaben", umfangSach),
  def("kreisumfang-boegen", umfangBoegen),
  def("kreisumfang-fehler", umfangFehler),
  def("kreisflaeche-schaetzen", flaecheSchaetzen),
  def("kreisflaeche-berechnen", flaecheBerechnen),
  def("kreisflaeche-rueckwaerts", flaecheRueckwaerts),
  def("kreisflaeche-aus-umfang", flaecheAusUmfang),
  def("kreisflaeche-veraenderung", flaecheVeraenderung),
  def("kreisring-flaeche", kreisring),
  def("kreisflaeche-zusammengesetzt", zusammengesetzt),
  def("kreisflaeche-sachaufgaben", flaecheSach),
  def("kreisausschnitt-anteil", ausschnittAnteil),
  def("kreisausschnitt-flaeche", ausschnittFlaeche),
  def("kreisbogen-laenge", bogenLaenge),
  def("kreisausschnitt-rueckwaerts", ausschnittRueckwaerts),
  def("kreisausschnitt-tabelle", ausschnittTabelle),
  figChecked(def("kreisausschnitt-zusammengesetzt", ausschnittZusammen)), // Figuren-Prüfung (neue Lint-Regel „näher an fremder Linie“)
  def("kreisausschnitt-fehler", ausschnittFehler),
  def("pi-summenformel", piSumme),
  def("pi-monte-carlo", monteCarlo),
  def("pi-historisch", piHistorisch),
];
