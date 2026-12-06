// Klasse 6 · Kapitel 4 (4.1–4.4) Brüche multiplizieren und dividieren
// Siehe docs/AUFGABEN-LEITFADEN.md. Brüche intern als Zähler/Nenner-Paare; Ergebnisse vollständig gekürzt,
// größer als 1 als gemischte Zahl (die Lückenform zeigt, ob eine gemischte Zahl erwartet wird).

import type { BlockDef, Content, Inline, Level, Mistake, Pt, Rng, ShareSeg, ShareWhole, Step, WorkedLine } from "../types";
import { keyless } from "@schule/luecken/src/content/helpers";
import {
  coprime, divisorsAbove1, type Draft, F, fs, gcd, lcm, mistake, multiChoice, num, pick, pickCoprime, randInt, range, sample, sel,
  shuffle, sortContent, step, text,
} from "./util-k7a";
import {
  add, areaModel, cancelWay, cmp, crossCancel, fracVal, type Fr, fracIn, ft, inv, isInt, kehrGap, KIDS, mixedFr, MSG, mul, OPS, red, refinedShareFigure, resGap, resUnit,
  partsFigure, rowOfWholes, rulerFigure, same, show, stripFigure, sub, toImproperGap, UNITS, val, vt, wholesFigure, type Wrong,
} from "./util-f6-k4a";
import { completeF6Blocks } from "./util-f6-explain";

const block = (id: string, levels: Level[], generate: (level: Level, rng: Rng) => Draft): BlockDef => ({ id, levels, generate });

/** zufälliger Bruch m/n, gekürzt, echt */
const properFr = (rng: Rng, dens: number[]): Fr => {
  const n = pick(rng, dens);
  return [pickCoprime(rng, n, 1, n - 1), n];
};

const kid = (rng: Rng) => pick(rng, KIDS);

// ---------------------------------------------------------------------------
// Anteilmodell (t: "share") zu Sachaufgaben (P3). Bilder in der Aufgabe zählen nicht zum Fingerabdruck (keyless) und
// zeigen nur, was der Text nennt; Teilung und Ergebnis erst im Tipp (hintShow) bzw. Lösungsweg. Der Lösungsweg wird erst in
// completeF6Blocks ausgebaut – die Bilder dafür legt der Generator hier ab, withWorkedPics hängt sie danach an.

type ShareNode = Extract<Content, { t: "share" }>;
/** Bild für die Zeile des Lösungswegs: Schritt, Zeile mit diesem Text (sonst die letzte) */
interface WorkedPic { step: number; match?: string; show: Content }
let workedPics: WorkedPic[] = [];
const showLater = (...pics: WorkedPic[]) => { workedPics.push(...pics); };
function withWorkedPics(blocks: BlockDef[]): BlockDef[] {
  return blocks.map((def) => ({
    ...def,
    generate(level, rng) {
      workedPics = [];
      const task = def.generate(level, rng);
      const pics = workedPics;
      workedPics = [];
      if (!pics.length) return task;
      const steps = task.steps.map((st, i): Step => {
        const mine = pics.filter((pic) => pic.step === i);
        if (!mine.length || !st.worked?.length) return st;
        const worked = st.worked.map((line) => ({ ...line }));
        for (const pic of mine) {
          const has = (line: WorkedLine) => !!pic.match && (line.text.includes(pic.match) || (line.calc ?? []).some((c) => c.includes(pic.match!)));
          const at = worked.findIndex(has);
          const k = at >= 0 ? at : worked.length - 1;
          worked[k] = { ...worked[k], show: [...(worked[k].show ?? []), pic.show] };
        }
        return { ...st, worked };
      });
      return { ...task, steps };
    },
  }));
}
/** Balken bzw. Strecke (m, km) für Größen */
const lineOrBar = (unit: string): "line" | "bar" => (unit === "m" || unit === "km" ? "line" : "bar");
/** Ganzes mit Bild je Kontext (Rest einer Pizza, Blech, Tafel, Garten) */
const REST_LOOK: Record<string, { shape: "circle" | "rect"; look?: "pizza" | "beet" }> = {
  pizza: { shape: "circle", look: "pizza" }, blechkuchen: { shape: "rect" }, schokolade: { shape: "rect" }, beet: { shape: "rect", look: "beet" },
};
const kidNames = (k: number) => range(1, k).map((i) => `Kind ${i}`);
const KID_COLORS = ["blue", "yellow", "purple", "cat1", "cat5", "cat2"] as const;
/** Wort für den schon verbrauchten Teil des Ganzen */
const usedWord = (c: string) => (c === "beet" ? "bepflanzt" : "gegessen");
/**
 * Rest a/d eines Ganzen ohne Trennlinien, optional mit Empfängern. Pizza: nur der Rest als Bild. Sonst mit used (Stufe 2,
 * Rest gesucht): der verbrauchte Teil grau mit Namen, der Rest offen – ohne used (Rest gegeben): der Rest gelb mit „Rest“.
 */
function restWhole(c: string, a: number, d: number, used = false): ShareWhole {
  const lk = REST_LOOK[c];
  if (lk.look === "pizza") return { look: "pizza", lookRest: true, total: d, segs: [{ n: a, color: "yellow" }] };
  const look = lk.look ? { look: lk.look } : {};
  return used
    ? { ...look, total: d, segs: [{ n: d - a, color: "cat6", label: usedWord(c) }, { n: a, open: true, label: "Rest" }] }
    : { ...look, total: d, segs: [{ n: a, color: "yellow", label: "Rest" }] };
}
/** Rest a/d auf k Empfänger verteilt: das Ganze in d·k Teile, je Empfänger a Teile (used: davor der verbrauchte Teil grau) */
function restSplit(c: string, a: number, d: number, k: number, names: string[], used = false): ShareNode {
  const lk = REST_LOOK[c];
  const kids: ShareSeg[] = names.map((nm, i) => ({ n: a, color: KID_COLORS[i % KID_COLORS.length], label: nm }));
  const segs: ShareSeg[] = used && lk.look !== "pizza" ? [{ n: (d - a) * k, color: "cat6", label: usedWord(c) }, ...kids] : kids;
  return { t: "share", shape: lk.shape, wholes: [{ ...(lk.look === "beet" ? { look: "beet" } : {}), parts: d * k, segs }] };
}


// ===========================================================================
// 4.1 Brüche vervielfachen
// ===========================================================================

// bruch-mult-nat-bild -------------------------------------------------------

function multNatBild(level: Level, rng: Rng): Draft {
  for (let guard = 0; guard < 500; guard++) {
    const n = pick(rng, level === 3 ? [3, 4, 5, 6, 8] : [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15]);
    const m = pickCoprime(rng, n, 1, n - 1);
    const k = randInt(rng, 2, level === 1 ? 4 : 5);
    const P = k * m;
    if (level < 3 && !(P < n && coprime(P, n))) continue;
    if (level === 3 && (P <= n || P % n === 0 || !coprime(P % n, n) || P > 3 * n)) continue;
    const denM = [mistake(k * n, MSG.vervDen(k)), mistake(k + n, "Der Nenner bleibt beim Vervielfachen gleich.")];
    const numM = [mistake(m, level === 2 ? "Das ist nur ein Summand. Nimm den Zähler so oft, wie der Bruch vorkommt." : "Das ist nur ein Bild. Zähle die gefärbten Teile in allen Bildern."), mistake(k + m, "Multipliziere, statt zu addieren.")];
    if (level === 1) {
      return {
        steps: [{ ...step(
          "Schreibe zum Bild die Rechnung und das Ergebnis.",
          [wholesFigure(rng, k, n, m), text(num(k, { mistakes: [mistake(m, "Wie viele Bilder siehst du?")] }), " · ", fracIn(m, n), " = ", fracIn(P, n, numM, denM))],
          `Es sind ${k} Bilder. Wie viele Teile hat 1 Bild, und wie viele davon sind gefärbt?`,
          `${k} · ${fs(m, n)} = ${fs(P, n)} – der Nenner bleibt, ${k} · ${m} = ${P} Teile sind gefärbt.`,
        ), hintRetry: `Zähle die gefärbten Teile aller ${k} Bilder zusammen, das ist der Zähler. Der Nenner ist die Zahl der Teile, in die ein Bild geteilt ist.`, worked: [
          { title: "Ablesen", text: `${k} Bilder, in jedem Bild sind ${m} von ${n} Teilen gefärbt.` },
          { title: "Rechnen", text: `Zähler mal Zahl, der Nenner bleibt.`, calc: [`${k} · ${fs(m, n)} = ${fs(P, n)}`] },
        ] as WorkedLine[] }],
      };
    }
    if (level === 2) {
      const summands: Inline[] = [];
      for (let i = 0; i < k; i++) summands.push(...(i ? [" + "] : []), F(m, n));
      if (k <= 4 && rng() < 0.5) {
        const sum: Inline[] = [];
        for (let i = 0; i < k; i++) sum.push(...(i ? [" + "] : []), fracIn(m, n, [mistake(P, "Schreibe hier jeden Summanden einzeln.")], [mistake(n * k, "Jeder Summand ist derselbe Bruch.")]));
        return {
          steps: [{ ...step(
            "Schreibe das Produkt als Summe und rechne aus.",
            [text(String(k), " · ", F(m, n), " = ", ...sum, " = ", fracIn(P, n, numM, denM))],
            `Wie oft musst du ${fs(m, n)} hinschreiben, wenn du ${k} · ${fs(m, n)} als Summe schreibst?`,
            `${k} · ${fs(m, n)} = ${Array.from({ length: k }, () => fs(m, n)).join(" + ")} = ${fs(P, n)}`,
          ), hintRetry: `Schreibe ${k} gleiche Summanden nebeneinander. Addiere dann die Zähler.`, worked: [
            { title: "Als Summe schreiben", text: `${k}-mal denselben Bruch addieren.`, calc: [`${Array.from({ length: k }, () => fs(m, n)).join(" + ")}`] },
            { title: "Addieren", text: `Der Nenner bleibt ${n}; nur die Zähler werden addiert.`, calc: [`${fs(P, n)}`] },
          ] as WorkedLine[] }],
        };
      }
      return {
        steps: [{ ...step(
          "Schreibe die Summe als Produkt und rechne aus.",
          [text(...summands, " = ", num(k, { mistakes: [mistake(m, "Wie oft kommt der Bruch vor?")] }), " · ", fracIn(m, n), " = ", fracIn(P, n, numM, denM))],
          `Wie oft steht ${fs(m, n)} in der Summe?`,
          `${Array.from({ length: k }, () => fs(m, n)).join(" + ")} = ${k} · ${fs(m, n)} = ${fs(P, n)}`,
        ), hintRetry: `Zähle die Summanden von links nach rechts. Diese Anzahl schreibst du als Zahl vor den Bruch ${fs(m, n)}.`, worked: [
          { title: "Zählen", text: `Der Bruch ${fs(m, n)} kommt ${k}-mal vor.`, calc: [`${Array.from({ length: k }, () => fs(m, n)).join(" + ")} = ${k} · ${fs(m, n)}`] },
          { title: "Rechnen", text: `Zähler mal Zahl, der Nenner bleibt.`, calc: [`${k} · ${fs(m, n)} = ${fs(P, n)}`] },
        ] as WorkedLine[] }],
      };
    }
    const w = Math.floor(P / n);
    const r = P % n;
    return {
      steps: [
        { ...step(
          "Schreibe zum Bild die Rechnung als unechten Bruch.",
          [wholesFigure(rng, k, n, m), text(num(k, { mistakes: [mistake(m, "Wie viele Bilder siehst du?")] }), " · ", fracIn(m, n), " = ", fracIn(P, n, numM, denM))],
          `Es sind ${k} Bilder. Wie viele Teile hat 1 Bild, und wie viele davon sind gefärbt?`,
          `${k} · ${fs(m, n)} = ${fs(P, n)}`,
        ), hintRetry: `Zähle die gefärbten Teile aller ${k} Bilder zusammen, das ist der Zähler. Er darf größer als der Nenner sein, der Bruch ist dann unecht.`, worked: [
          { title: "Ablesen", text: `${k} Bilder, in jedem Bild sind ${m} von ${n} Teilen gefärbt.` },
          { title: "Rechnen", text: `Zähler mal Zahl, der Nenner bleibt.`, calc: [`${k} · ${fs(m, n)} = ${fs(P, n)}`] },
        ] as WorkedLine[] },
        { ...step(
          "Schreibe das Ergebnis als gemischte Zahl.",
          [text(F(P, n), " = ", F(num(r, { mistakes: [mistake(P, "Nimm die Ganzen heraus.")] }), num(n), num(w, { mistakes: [mistake(P, "Wie viele Ganze stecken darin?")] })))],
          `Was bedeutet es, ${fs(P, n)} als gemischte Zahl zu schreiben?`,
          `${fs(P, n)} = ${w} ${fs(r, n)}, denn ${P} = ${w} · ${n} + ${r}`,
        ), worked: [
          { title: "Ganze herausnehmen", text: `Wie oft passt der Nenner in den Zähler?`, calc: [`${P} : ${n} = ${w} Rest ${r}`] },
          { title: "Gemischte Zahl", text: `${w} Ganze und ${r} von ${n} Teilen; zur Kontrolle: ${w} · ${n} + ${r} = ${P}.`, calc: [`${fs(P, n)} = ${w} ${fs(r, n)}`] },
        ] as WorkedLine[] },
      ],
    };
  }
  return multNatBild(level, rng);
}

// bruch-mult-nat ------------------------------------------------------------

function vervWrong(k: number, m: number, n: number): Wrong[] {
  return [
    { fr: [k * m, k * n], msg: MSG.vervDen(k), rawOnly: true },
    { fr: [m, n], msg: "Du hast den Bruch unverändert gelassen. Vervielfache noch den Zähler." },
    { fr: [m, n * k], msg: "Beim Vervielfachen wird der Zähler multipliziert, nicht der Nenner." },
    { fr: [k + m, n], msg: "Multipliziere den Zähler, statt zu addieren." },
  ];
}

/** Ganzzahliges Ergebnis (Sachaufgabe): Bruch-Fehler fallen dort weg, deshalb eigene Zahl-Fehler (Rückmeldung 03.12.2026: Eingabe „500“ bei 6 · 1/2 kg) */
const SMALL_UNIT: Record<string, [number, string]> = { kg: [1000, "g"], l: [1000, "ml"], h: [60, "min"], m: [100, "cm"] };
function vervIntWrong(k: number, m: number, n: number, unit: string): Wrong[] {
  const per = `${fs(m, n)}${unit === "Pizzen" ? " Pizza" : ` ${unit}`}`;
  const out: Wrong[] = [
    { fr: [k * m, 1], msg: `Du hast nur ${k} · ${m} gerechnet. Jede Portion ist aber ${per}, teile also noch durch ${n}.` },
    { fr: [k, 1], msg: `${k} ist die Anzahl der Portionen. Jede Portion ist ${per}.` },
  ];
  const small = SMALL_UNIT[unit];
  if (small && (small[0] * m) % n === 0) {
    const one = (small[0] * m) / n;
    out.push({ fr: [one, 1], msg: `${one} ${small[1]} sind eine Portion. Gesucht ist alles zusammen, und zwar in ${unit}.` });
    if (((small[0] * m * k) / n) % 1 === 0) out.push({ fr: [(small[0] * m * k) / n, 1], msg: `Das ist das Ergebnis in ${small[1]}. Gib es in ${unit} an.` });
  }
  return out;
}

function multNat(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const rows: [number, number, number][] = [];
    for (let guard = 0; guard < 500 && rows.length < 3; guard++) {
      const [m, n] = properFr(rng, [5, 7, 8, 9, 10, 11, 12, 13, 15]);
      const k = randInt(rng, 2, 6);
      if (k * m >= n || !coprime(k * m, n) || rows.some(([a, b, c]) => a === m && b === n && c === k)) continue;
      rows.push([m, n, k]);
    }
    const [m, n, k] = rows[0];
    const next = rows[1] ?? rows[0];
    return {
      steps: [
        { ...step(
          "Vervielfache: Multipliziere den Zähler, der Nenner bleibt.",
          [text(String(k), " · ", F(m, n), " = ", F(num(k * m, { mistakes: [mistake(k + m, "Multipliziere, statt zu addieren.")] }), num(n, { mistakes: [mistake(k * n, MSG.vervDen(k))] })))],
          `Welcher Teil von ${fs(m, n)} wird mit ${k} malgenommen, welcher bleibt?`,
          `${k} · ${fs(m, n)} = ${fs(k * m, n)}`,
        ), hintRetry: `Der Nenner bleibt ${n}. Rechne nur den Zähler: ${k} · ${m}.` },
        { ...step(
          "Rechne aus.",
          rows.slice(1).map(([a, b, c]) => text(String(c), " · ", F(a, b), " = ", resGap([c * a, b], vervWrong(c, a, b)))),
          `Bei ${next[2]} · ${fs(next[0], next[1])}: Welche Zahl wird ${next[2]}-mal genommen, welche bleibt?`,
          rows.slice(1).map(([a, b, c]) => `${c} · ${fs(a, b)} = ${fs(c * a, b)}`).join("; "),
        ), hintRetry: `In der ersten Zeile bleibt der Nenner ${next[1]}. Rechne nur den Zähler: ${next[2]} · ${next[0]}.` },
      ],
    };
  }
  if (level === 2) {
    const rows: [number, number, number][] = [];
    for (let guard = 0; guard < 500 && rows.length < 3; guard++) {
      const [m, n] = properFr(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12]);
      const k = randInt(rng, 2, 9);
      const P = k * m;
      if (coprime(P, n) && P < n) continue;
      if (P > 4 * n || P % n === 0 || rows.some(([a, b, c]) => a === m && b === n && c === k)) continue;
      rows.push([m, n, k]);
    }
    const first = rows[0] ?? [0, 0, 0];
    return {
      steps: [{ ...step(
        "Rechne aus. Kürze vollständig und schreibe Ergebnisse größer als 1 als gemischte Zahl.",
        rows.map(([a, b, c]) => text(String(c), " · ", F(a, b), " = ", resGap([c * a, b], vervWrong(c, a, b)))),
        `Was wird in ${first[2]} · ${fs(first[0], first[1])} mit ${first[2]} malgenommen?`,
        rows.map(([a, b, c]) => `${c} · ${fs(a, b)} = ${fs(c * a, b)} = ${vt([c * a, b])}`).join("; "),
      ), hintRetry: `In der ersten Zeile bleibt der Nenner ${first[1]}. Rechne nur den Zähler: ${first[2]} · ${first[0]}.` }],
    };
  }
  for (let guard = 0; guard < 500; guard++) {
    const n = pick(rng, [12, 15, 16, 18, 20, 21, 24, 27, 28, 30, 36, 40, 42, 45, 48]);
    const m = pickCoprime(rng, n, 1, n - 1);
    const t = pick(rng, divisorsAbove1(n).filter((x) => x >= 3));
    const k = t * randInt(rng, 1, 5);
    const g = gcd(k, n);
    if (g < 3 || k > 60 || k < 6) continue;
    const kk = k / g;
    const nn = n / g;
    if (kk < 2 || nn < 2 || kk * m > 100) continue;
    const partial = divisorsAbove1(g).filter((x) => x < g);
    const kM = [...partial.map((x) => mistake(k / x, "Du kannst noch weiter kürzen.")), mistake(k, `${k} und ${n} haben einen gemeinsamen Teiler – kürze.`)];
    const nM = [...partial.map((x) => mistake(n / x, "Du kannst noch weiter kürzen.")), mistake(n, `${k} und ${n} haben einen gemeinsamen Teiler – kürze.`)];
    const res: Fr = [kk * m, nn];
    return {
      steps: [
        { ...step(
          "Kürze vor dem Multiplizieren so weit wie möglich.",
          [text(String(k), " · ", F(m, n), " = ", num(kk, { mistakes: kM }), " · ", F(m, num(nn, { mistakes: nM })))],
          `In ${fs(m, n)} · ${k}: Welche größte Zahl teilt ${k} und ${n}?`,
          `${k} und ${n} kürzen mit ${g}: ${k} · ${fs(m, n)} = ${kk} · ${fs(m, nn)}`,
        ), hintRetry: `Teile ${k} und ${n} beide durch ihren größten gemeinsamen Teiler. Erst danach multiplizierst du.` },
        { ...step(
          "Rechne jetzt aus. Schreibe ein Ergebnis größer als 1 als gemischte Zahl.",
          [text(String(kk), " · ", F(m, nn), " = ", resGap(res, [{ fr: [kk * m, kk * nn], msg: MSG.vervDen(kk), rawOnly: true }, { fr: [m, nn], msg: "Du hast den Bruch unverändert gelassen. Vervielfache noch den Zähler." }]))],
          `Was ergibt ${kk} · ${m}?`,
          `${kk} · ${fs(m, nn)} = ${ft(res)}${res[1] > 1 && res[0] > res[1] ? " = " + vt(res) : ""}`,
        ), hintRetry: `Der Nenner bleibt, wie du ihn gerade gekürzt hast. Rechne nur den Zähler: ${kk} · ${m}.` },
      ],
    };
  }
  return multNat(2, rng);
}

// bruch-mult-nat-luecken ----------------------------------------------------

function multNatLuecken(level: Level, rng: Rng): Draft {
  const rows: Inline[][][] = [];
  const expl: string[] = [];
  const seen = new Set<string>();
  let firstHint = "";
  let firstRetry = "";
  const push = (key: string, row: Inline[][], e: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    rows.push(row);
    expl.push(e);
  };
  for (let guard = 0; guard < 800 && rows.length < 3; guard++) {
    const [m, n] = properFr(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12]);
    const k = randInt(rng, 2, 9);
    const P = k * m;
    if (m === 1 && rng() < (level === 1 ? 0.6 : 0.8)) continue;
    if (level === 1) {
      if (P > 3 * n) continue;
      push(`${k}${m}${n}`, [[String(k), " · ", F(m, n), " = ", F(num(P, { mistakes: [mistake(k + m, "Multipliziere, statt zu addieren."), mistake(m, `Nimm den Zähler mal ${k}.`)] }), n)]], `${k} · ${m} = ${P}`);
      firstHint ||= `Multipliziere die Zähler ${m} und ${k} miteinander.`;
      firstRetry ||= `Der Nenner ${n} bleibt, er wird nicht mit ${k} malgenommen. Oben trägst du ${k} · ${m} ein.`;
    } else if (level === 2) {
      const [p, q] = red([P, n]);
      const reduced = rng() < 0.5 && q !== n;
      const shown: Fr = reduced ? [p, q] : [P, n];
      if (P > 3 * n) continue;
      push(`${k}${m}${n}`, [[num(k, { mistakes: [mistake(P, "Das ist der Zähler des Ergebnisses. Welche Zahl mal " + m + " ergibt ihn?"), mistake(P - m, "Welche Zahl MAL " + m + "?")] }), " · ", F(m, n), " = ", shown[1] === 1 ? String(shown[0]) : F(...shown)]],
        reduced ? `${fs(p, q)} = ${fs(P, n)}; ${P} : ${m} = ${k}` : `${P} : ${m} = ${k}`);
      firstHint ||= reduced
        ? `Erweitere ${fs(p, q)} zuerst auf den Nenner ${n}. Welche Zahl mal ${m} ergibt dann den Zähler?`
        : `Das Ergebnis ${P} entstand durch Malnehmen mit ${m}. Welche Umkehrung hilft?`;
      firstRetry ||= reduced
        ? `Erweitere ${fs(p, q)} so, dass unten ${n} steht. Danach teile den Zähler durch ${m}.`
        : `Rechne rückwärts: ${P} : ${m}. Das ist die gesuchte Zahl in der ersten Zeile.`;
    } else {
      if (rng() < 0.35) {
        // Faktor, damit eine natürliche Zahl herauskommt
        const W = randInt(rng, 2, 6) * m;
        const x = (W * n) / m;
        if (x > 60 || !Number.isInteger(x)) continue;
        push(`w${W}${m}${n}`, [[num(x, { mistakes: [mistake(W, `${W} · ${fs(m, n)} ist nicht ${W}.`), mistake(W * m, "Probiere: Zahl mal Zähler geteilt durch den Nenner muss " + W + " ergeben.")] }), " · ", F(m, n), " = ", String(W)]],
          `${x} · ${fs(m, n)} = ${fs(x * m, n)} = ${W}`);
        firstHint ||= `Welche Umkehraufgabe gehört zu ☐ · ${fs(m, n)} = ${W}?`;
        firstRetry ||= `Rechne rückwärts: ${W} : ${m} = ${vt([W, m])}. Nimm das Ergebnis dann mit ${n} mal.`;
      } else {
        const [p, q] = red([P, n]);
        if (q === n || q === 1 || P > 3 * n) continue;
        push(`d${k}${m}${n}`, [[String(k), " · ", F(m, num(n, { mistakes: [mistake(q, "Das Ergebnis ist gekürzt – der Nenner des Bruchs ist größer."), mistake(k * q, "Beim Vervielfachen bleibt der Nenner gleich.")] })), " = ", show([p, q], false)]],
          `${k} · ${fs(m, n)} = ${fs(P, n)} = ${fs(p, q)}`);
        firstHint ||= `Multipliziere ${k} · ${m}. Welcher Nenner gehört zu diesem Zähler?`;
        firstRetry ||= `Multipliziere die Zahl vor dem Bruch mit dem Zähler. Teile durch den Zähler des Ergebnisses und nimm es mit seinem Nenner mal.`;
      }
    }
  }
  const instr = level === 1 ? "Ergänze den fehlenden Zähler." : level === 2 ? "Ergänze die fehlende Zahl." : "Ergänze die fehlende Zahl so, dass die Rechnung stimmt.";
  const hint = firstHint || (level === 1 ? "Welche Zahl ergibt Zähler mal Zahl?" : "Rechne rückwärts von der Rechnung zur Lücke.");
  return {
    steps: [{ ...step(instr, [{ t: "table", rows }], hint, expl.join("; ")), hintRetry: firstRetry || undefined }],
  };
}

// bruch-mult-vs-erweitern ----------------------------------------------------

function multVsErweitern(level: Level, rng: Rng): Draft {
  if (level === 1) {
    for (let guard = 0; guard < 300; guard++) {
      const [m, n] = properFr(rng, [3, 4, 5, 7, 8, 9, 10, 11]);
      const k = randInt(rng, 2, 5);
      if (!coprime(k, n)) continue;
      const options = ["beim Vervielfachen", "beim Erweitern", "bei beiden", "bei keinem"];
      const askSame = rng() < 0.5;
      return {
        steps: [
          { ...step(
            "Rechne beide Aufgaben. Kürze nicht.",
            [
              text("Vervielfache mit ", String(k), ":  ", String(k), " · ", F(m, n), " = ", fracIn(k * m, n, [mistake(m, `Nimm den Zähler mal ${k}.`)], [mistake(k * n, MSG.vervDen(k))])),
              text("Erweitere mit ", String(k), ":  ", F(m, n), " = ", fracIn(k * m, k * n, [mistake(m, `Auch den Zähler mit ${k} multiplizieren.`)], [mistake(n, `Beim Erweitern wird auch der Nenner mit ${k} multipliziert.`)])),
            ],
            `Beim Erweitern mit ${k}: Was kommt in den Nenner?`,
            `vervielfacht: ${k} · ${fs(m, n)} = ${fs(k * m, n)}; erweitert: ${fs(m, n)} = ${fs(k * m, k * n)}`,
          ), hintRetry: `Beim Vervielfachen bleibt der Nenner ${n}. Beim Erweitern nimmst du Zähler und Nenner mit ${k} mal.` },
          step(
            askSame ? "Bei welcher Rechnung bleibt der Wert des Bruchs gleich?" : "Bei welcher Rechnung ändert sich der Wert des Bruchs?",
            [{ t: "choice", options, answer: [askSame ? 1 : 0] }],
            `Vergleiche ${k} · ${fs(m, n)} mit ${fs(m, n)}: Welcher Wert ist größer?`,
            `Vervielfachen: ${fs(k * m, n)} ist ${k}-mal so groß wie ${fs(m, n)}. Erweitern: ${fs(k * m, k * n)} = ${fs(m, n)}, der Wert bleibt gleich.`,
          ),
        ],
      };
    }
  }
  if (level === 2) {
    type Opt = { text: string; changes: boolean; why: string };
    const opts: Opt[] = [];
    const used = new Set<string>();
    const add1 = (o: Opt) => { if (!used.has(o.text)) { used.add(o.text); opts.push(o); } };
    for (let guard = 0; guard < 300 && opts.length < 5; guard++) {
      const [m, n] = properFr(rng, [3, 4, 5, 6, 7, 8, 9]);
      const k = randInt(rng, 2, 4);
      const kind = opts.length < 2 ? opts.length : randInt(rng, 0, 3);
      if (kind === 0) add1({ text: `${fs(m, n)} → ${fs(k * m, n)}`, changes: true, why: `${fs(k * m, n)} ist ${k}-mal so groß (vervielfacht)` });
      else if (kind === 1) add1({ text: `${fs(m, n)} → ${fs(k * m, k * n)}`, changes: false, why: `${fs(k * m, k * n)} = ${fs(m, n)} (erweitert)` });
      else if (kind === 2) add1({ text: `${fs(k * m, k * n)} → ${fs(m, n)}`, changes: false, why: `${fs(m, n)} = ${fs(k * m, k * n)} (gekürzt)` });
      else add1({ text: `${fs(m, n)} → ${fs(m + k, n + k)}`, changes: true, why: `${fs(m + k, n + k)} ist nicht gleich ${fs(m, n)} (addiert)` });
    }
    const correct = opts.filter((o) => o.changes).map((o) => o.text);
    const wrong = opts.filter((o) => !o.changes).map((o) => o.text);
    return {
      steps: [step(
        "Aus dem linken Bruch wird jeweils der rechte. Bei welchen ändert sich der Wert? Wähle alle aus.",
        [multiChoice(rng, correct, wrong)],
        "Prüfe jedes Paar: Wurde nur der Zähler oder auch der Nenner malgenommen?",
        opts.map((o) => o.why).join("; "),
      )],
    };
  }
  // Stufe 3: Behauptungen prüfen
  for (let guard = 0; guard < 300; guard++) {
    const pool: { t: string; ok: boolean }[] = [];
    const fr = () => properFr(rng, [3, 4, 5, 6, 7, 8, 9]);
    const [m, n] = fr();
    const k = randInt(rng, 2, 5);
    if (k % n === 0) continue;
    const claimFalse = { t: `${k} · ${fs(m, n)} = ${fs(k * m, k * n)}`, ok: false };
    const [m2, n2] = fr();
    const k2 = randInt(rng, 2, 5);
    const [m3, n3] = fr();
    const k3 = randInt(rng, 2, 4);
    pool.push(
      { t: `${k2} · ${fs(m2, n2)} = ${fs(k2 * m2, n2)}`, ok: true },
      { t: `${fs(m3, n3)} = ${fs(k3 * m3, k3 * n3)}`, ok: true },
      { t: `Erweitert man ${fs(m2, n2)} mit ${k3}, wird der Bruch ${k3}-mal so groß.`, ok: false },
      { t: `Vervielfacht man ${fs(m3, n3)} mit ${k2}, wird der Bruch ${k2}-mal so groß.`, ok: true },
      { t: `${k3} · ${fs(m3, n3)} = ${fs(m3, k3 * n3)}`, ok: false },
    );
    const chosen = [claimFalse, ...sample(rng, pool, 3)];
    const texts = chosen.map((c) => c.t);
    if (new Set(texts).size !== texts.length || !chosen.some((c) => c.ok)) continue;
    if (same([k * m, k * n], [k * m, n])) continue;
    return {
      steps: [
        step(
          "Welche Aussagen sind richtig? Wähle alle aus.",
          [multiChoice(rng, chosen.filter((c) => c.ok).map((c) => c.t), chosen.filter((c) => !c.ok).map((c) => c.t))],
          "Prüfe jede Aussage einzeln: Wird nur der Zähler oder auch der Nenner malgenommen?",
          chosen.map((c) => `${c.ok ? "richtig" : "falsch"}: ${c.t}`).join("; "),
        ),
        { ...step(
          "Rechne diese Aufgabe richtig.",
          [text(String(k), " · ", F(m, n), " = ", resGap([k * m, n], vervWrong(k, m, n)))],
          `Was bleibt in ${k} · ${fs(m, n)} gleich, was wird mit ${k} malgenommen?`,
          `${k} · ${fs(m, n)} = ${fs(k * m, n)}${vt([k * m, n]) !== fs(k * m, n) ? " = " + vt([k * m, n]) : ""}`,
        ), hintRetry: gcd(k * m, n) === 1
          ? `Der Nenner ${n} bleibt. Rechne nur den Zähler: ${k} · ${m}.`
          : `Der Nenner ${n} bleibt. Rechne zuerst ${k} · ${m} = ${k * m}, dann kürze.` },
      ],
    };
  }
  return multVsErweitern(2, rng);
}

// bruch-mult-nat-sachaufgaben -------------------------------------------------

interface VervCtx {
  ctx: string;
  unit: string;
  fracs: Fr[];
  ks: number[];
  text: (k: number, f: Inline, nm: string) => Inline[];
  q: string;
}

const VERV_CTX: VervCtx[] = [
  { ctx: "saftkasten", unit: "l", fracs: [[1, 2], [3, 4], [1, 4]], ks: [4, 6, 8, 10, 12, 20], text: (k, f) => [`In einem Kasten stehen ${k} Flaschen mit je `, f, " l Saft."], q: "Wie viel Saft ist das zusammen?" },
  { ctx: "vokabeln", unit: "h", fracs: [[1, 4], [1, 3], [1, 2], [2, 3], [3, 4]], ks: [3, 4, 5, 6, 8, 9, 10, 12], text: (k, f, nm) => [`${nm} lernt ${k} Tage lang jeden Tag `, f, " h Vokabeln."], q: "Wie viele Stunden sind das insgesamt?" },
  { ctx: "laufen", unit: "km", fracs: [[1, 2], [3, 4], [2, 5]], ks: [3, 4, 5, 6, 8, 10], text: (k, f, nm) => ["Eine Runde im Stadtpark ist ", f, ` km lang. ${nm} läuft ${k} Runden.`], q: "Wie weit läuft sie insgesamt?" },
  { ctx: "pizza", unit: "Pizzen", fracs: [[1, 4], [1, 3], [3, 8], [1, 2]], ks: [6, 8, 9, 12, 16, 24], text: (k, f) => [`Beim Klassenfest isst jedes der ${k} Kinder `, f, " einer Pizza."], q: "Wie viele Pizzen werden gegessen?" },
  { ctx: "pfannkuchen", unit: "l", fracs: [[1, 8], [1, 4], [3, 8]], ks: [3, 4, 5, 6, 7, 9, 10, 12], text: (k, f) => ["Für Pfannkuchen braucht man pro Person ", f, ` l Milch. Es essen ${k} Personen mit.`], q: "Wie viel Milch braucht man?" },
  { ctx: "schleifen", unit: "m", fracs: [[1, 2], [3, 4], [2, 5], [3, 10]], ks: [4, 5, 6, 8, 10, 12], text: (k, f, nm) => [`${nm} bindet ${k} Geschenkschleifen. Für jede braucht man `, f, " m Band."], q: "Wie viel Band braucht man insgesamt?" },
  { ctx: "trinkpäckchen", unit: "l", fracs: [[1, 5]], ks: [5, 10, 15, 20, 25, 30], text: (k, f) => [`Für den Wandertag kauft die Klasse ${k} Trinkpäckchen mit je `, f, " l."], q: "Wie viel Liter sind das?" },
  { ctx: "butter", unit: "kg", fracs: [[1, 4], [1, 8], [1, 2]], ks: [3, 4, 6, 8, 10], text: (k, f) => [`Der Bäcker nimmt ${k} Stücke Butter zu je `, f, " kg."], q: "Wie viel Butter ist das zusammen?" },
  { ctx: "busfahrt", unit: "h", fracs: [[1, 4], [1, 3], [1, 6]], ks: [6, 8, 10, 12], text: (k, f, nm) => [`${nm} fährt ${k}-mal pro Woche mit dem Bus. Jede Fahrt dauert `, f, " h."], q: "Wie lange sitzt er in einer Woche im Bus?" },
];

const pronounFix = (s: string, er: string) => s.replace(/\b(sie|er)\b/, er);

interface Recipe { ctx: string; title: string; persons: number; items: { name: string; fr: Fr; unit: string }[] }
const RECIPES: Recipe[] = [
  { ctx: "rezept: pfannkuchen", title: "Pfannkuchen", persons: 4, items: [{ name: "Milch", fr: [3, 8], unit: "l" }, { name: "Mehl", fr: [1, 4], unit: "kg" }, { name: "Zucker", fr: [1, 20], unit: "kg" }] },
  { ctx: "rezept: waffeln", title: "Waffeln", persons: 4, items: [{ name: "Mehl", fr: [1, 4], unit: "kg" }, { name: "Butter", fr: [1, 8], unit: "kg" }, { name: "Milch", fr: [1, 4], unit: "l" }] },
  { ctx: "rezept: obstsalat", title: "Obstsalat", persons: 4, items: [{ name: "Äpfel", fr: [1, 2], unit: "kg" }, { name: "Trauben", fr: [1, 4], unit: "kg" }, { name: "Orangensaft", fr: [1, 8], unit: "l" }] },
  { ctx: "rezept: punsch", title: "Früchtepunsch", persons: 6, items: [{ name: "Apfelsaft", fr: [3, 4], unit: "l" }, { name: "Kirschsaft", fr: [1, 2], unit: "l" }, { name: "Früchtetee", fr: [2, 5], unit: "l" }] },
  { ctx: "rezept: kartoffelsalat", title: "Kartoffelsalat", persons: 4, items: [{ name: "Kartoffeln", fr: [3, 4], unit: "kg" }, { name: "Brühe", fr: [1, 8], unit: "l" }, { name: "Gurken", fr: [1, 4], unit: "kg" }] },
  { ctx: "rezept: kakao", title: "Kakao", persons: 4, items: [{ name: "Milch", fr: [3, 4], unit: "l" }, { name: "Sahne", fr: [1, 10], unit: "l" }] },
  { ctx: "rezept: quarkspeise", title: "Quarkspeise", persons: 4, items: [{ name: "Quark", fr: [1, 2], unit: "kg" }, { name: "Erdbeeren", fr: [3, 8], unit: "kg" }, { name: "Milch", fr: [1, 10], unit: "l" }] },
  { ctx: "rezept: tomatensuppe", title: "Tomatensuppe", persons: 4, items: [{ name: "Tomaten", fr: [3, 4], unit: "kg" }, { name: "Gemüsebrühe", fr: [1, 2], unit: "l" }, { name: "Zwiebeln", fr: [1, 8], unit: "kg" }] },
  { ctx: "rezept: milchreis", title: "Milchreis", persons: 2, items: [{ name: "Milch", fr: [1, 2], unit: "l" }, { name: "Reis", fr: [1, 8], unit: "kg" }, { name: "Zucker", fr: [1, 40], unit: "kg" }] },
  { ctx: "rezept: limonade", title: "Zitronenlimonade", persons: 6, items: [{ name: "Wasser", fr: [3, 4], unit: "l" }, { name: "Zitronensaft", fr: [1, 5], unit: "l" }, { name: "Zucker", fr: [1, 10], unit: "kg" }] },
  { ctx: "rezept: muesli", title: "Müsli", persons: 3, items: [{ name: "Haferflocken", fr: [1, 4], unit: "kg" }, { name: "Joghurt", fr: [3, 10], unit: "kg" }, { name: "Apfelsaft", fr: [1, 5], unit: "l" }] },
];

function vervCtxTask(rng: Rng, integer: boolean): Draft {
  for (let guard = 0; guard < 500; guard++) {
    const c = pick(rng, VERV_CTX);
    const f = pick(rng, c.fracs);
    const k = pick(rng, c.ks);
    const P: Fr = [k * f[0], f[1]];
    if (integer !== isInt(P)) continue;
    if (!integer && val(P) < 1) continue;
    if (val(P) < 2 && c.unit === "Pizzen") continue;
    const who = kid(rng);
    const parts = c.text(k, F(...f), who.name);
    const unitSp = c.unit;
    const q = pronounFix(c.q, who.er);
    return {
      context: "vervielfachen: " + c.ctx,
      intro: [text(...parts)],
      steps: [{ ...step(
        q,
        [text(...resUnit(P, unitSp, [...vervWrong(k, f[0], f[1]), ...(isInt(P) ? vervIntWrong(k, f[0], f[1], c.unit) : [])]))],
        `Wie viel sind ${k} Portionen zu je ${fs(...f)} ${c.unit === "Pizzen" ? "Pizza" : c.unit}?`,
        `${k} · ${fs(...f)} ${c.unit} = ${fs(...P)} ${c.unit} = ${vt(P)} ${c.unit}`,
      ), hintRetry: isInt(P)
        ? `Der Nenner ${f[1]} bleibt. Rechne nur den Zähler: ${k} · ${f[0]}.`
        : gcd(k * f[0], f[1]) === 1
          ? `Rechne nur den Zähler: ${k} · ${f[0]}. Der Nenner ${f[1]} bleibt.`
          : `Rechne zuerst ${k} · ${f[0]} = ${k * f[0]}. Der Nenner ${f[1]} bleibt dann stehen.` }],
    };
  }
  return vervCtxTask(rng, true);
}

function multNatSach(level: Level, rng: Rng): Draft {
  if (level === 1) return vervCtxTask(rng, true);
  if (level === 2) {
    if (rng() < 0.4) return vervCtxTask(rng, false);
    for (let guard = 0; guard < 200; guard++) {
      const r = pick(rng, RECIPES);
      const factor = pick(rng, [2, 3, 5, 6].filter((x) => r.persons * x <= 30));
      const results = r.items.map((it) => [factor * it.fr[0], it.fr[1]] as Fr);
      if (!results.some((x) => val(x) > 1) || results.some(isInt)) continue;
      const list = r.items.map((it, i): Inline[] => [...(i ? [", "] : []), F(...it.fr), ` ${it.unit} ${it.name}`]).flat();
      const it0 = r.items[0];
      return {
        context: r.ctx,
        intro: [text(`Ein Rezept für ${r.title} für ${r.persons} Personen: `, ...list, "."), text(`Die Klasse bereitet das Rezept für ${r.persons * factor} Personen zu.`)],
        steps: [{ ...step(
          "Wie viel braucht man von jeder Zutat?",
          r.items.map((it, i) => text(`${it.name}: `, ...resUnit(results[i], it.unit, vervWrong(factor, it.fr[0], it.fr[1])))),
          `Für ${r.persons * factor} statt ${r.persons} Personen: Womit nimmst du jede Zutat mal?`,
          r.items.map((it, i) => `${it.name}: ${factor} · ${fs(...it.fr)} ${it.unit} = ${vt(results[i])} ${it.unit}`).join("; "),
        ), hintRetry: `Bei ${it0.name} nimmst du die Menge mit der Zahl der Portionen mal. Der Nenner bleibt dabei gleich.` }],
      };
    }
  }
  // Stufe 3: vergleichen oder Rest bestimmen
  const who = kid(rng);
  if (rng() < 0.5) {
    const CMP: { ctx: string; unit: string; fracs: Fr[]; ks: number[]; line: (nm: string, k: number, f: Inline) => Inline[]; q: string }[] = [
      { ctx: "üben", unit: "h", fracs: [[1, 2], [3, 4], [1, 4], [2, 3], [1, 3]], ks: [5, 6, 7, 8, 9, 10, 12, 14], line: (nm, k, f) => [`${nm} übt ${k} Tage lang je `, f, " h Klavier."], q: "Wer übt insgesamt länger?" },
      { ctx: "laufrunden", unit: "km", fracs: [[1, 2], [3, 4], [2, 5], [3, 5]], ks: [4, 5, 6, 7, 8, 10], line: (nm, k, f) => [`${nm} läuft ${k} Runden zu je `, f, " km."], q: "Wer läuft weiter?" },
      { ctx: "saftflaschen", unit: "l", fracs: [[1, 2], [3, 4], [1, 4], [1, 5]], ks: [6, 8, 10, 12, 15, 20], line: (nm, k, f) => [`${nm} kauft ${k} Flaschen zu je `, f, " l."], q: "Wer hat mehr Saft gekauft?" },
      { ctx: "lesen", unit: "h", fracs: [[1, 3], [1, 2], [3, 4], [1, 4]], ks: [4, 5, 6, 7, 8, 9, 10], line: (nm, k, f) => [`${nm} liest an ${k} Abenden je `, f, " h."], q: "Wer liest insgesamt länger?" },
    ];
    for (let guard = 0; guard < 400; guard++) {
      const c = pick(rng, CMP);
      const [a, b] = sample(rng, KIDS, 2);
      const [fa, fb] = sample(rng, c.fracs, 2);
      const ka = pick(rng, c.ks);
      const kb = pick(rng, c.ks);
      const A: Fr = [ka * fa[0], fa[1]];
      const B: Fr = [kb * fb[0], fb[1]];
      if (cmp(A, B) === 0 || ka === kb || isInt(A) || isInt(B)) continue;
      const diff = cmp(A, B) > 0 ? sub(A, B) : sub(B, A);
      if (val(diff) > 6) continue;
      const winner = cmp(A, B) > 0 ? 0 : 1;
      const pa = ka * fa[0];
      return {
        context: "vergleich: " + c.ctx,
        intro: [text(...c.line(a.name, ka, F(...fa))), text(...c.line(b.name, kb, F(...fb)))],
        steps: [{ ...step(
          `Berechne beide Ergebnisse. ${c.q}`,
          [
            text(`${a.name}: `, ...resUnit(A, c.unit, vervWrong(ka, fa[0], fa[1]))),
            text(`${b.name}: `, ...resUnit(B, c.unit, vervWrong(kb, fb[0], fb[1]))),
            text({ ...sel([a.name, b.name], winner), mistakes: [{ option: 1 - winner, message: "Vergleiche deine beiden Ergebnisse: Welches ist größer? Bringe sie dazu auf einen gemeinsamen Nenner." }] }, ` – und zwar `, ...resUnit(diff, c.unit), " mehr."),
          ],
          `Vergleiche ${ka} · ${fs(...fa)} mit ${kb} · ${fs(...fb)}: Welches Ergebnis ist größer?`,
          `${a.name}: ${ka} · ${fs(...fa)} = ${vt(A)} ${c.unit}; ${b.name}: ${kb} · ${fs(...fb)} = ${vt(B)} ${c.unit}; Unterschied ${vt(diff)} ${c.unit}`,
        ), hintRetry: gcd(pa, fa[1]) === 1
          ? `Bei ${a.name} rechnest du ${ka} · ${fa[0]}. Der Nenner ${fa[1]} bleibt.`
          : `Bei ${a.name}: ${ka} · ${fa[0]} = ${pa}, der Nenner ${fa[1]} bleibt.` }],
      };
    }
  }
  const REST: { ctx: string; q1: string; unit: string; totals: number[]; fracs: Fr[]; ks: number[]; line: (nm: string, T: number, k: number, f: Inline) => Inline[]; q: string }[] = [
    { q1: "Wie viel Band brauchen die Schleifen zusammen?", ctx: "geschenkband", unit: "m", totals: [5, 6, 8, 10], fracs: [[3, 4], [1, 2], [2, 5], [3, 10]], ks: [3, 5, 6, 7, 9], line: (nm, T, k, f) => [`Eine Rolle Geschenkband ist ${T} m lang. ${nm} bindet ${k} Schleifen mit je `, f, " m Band."], q: "Wie viel Band bleibt übrig?" },
    { q1: "Wie viel Apfelschorle kommt in die Becher?", ctx: "saftkanister", unit: "l", totals: [5, 6, 10], fracs: [[1, 4], [1, 5], [3, 10]], ks: [7, 9, 11, 13, 15], line: (nm, T, k, f) => [`Ein Kanister enthält ${T} l Apfelschorle. ${nm} füllt ${k} Becher mit je `, f, " l."], q: "Wie viel bleibt im Kanister?" },
    { q1: "Wie viel Mehl brauchen die Kuchen zusammen?", ctx: "mehl", unit: "kg", totals: [2, 3, 5], fracs: [[3, 8], [1, 4], [2, 5]], ks: [3, 5, 6, 7], line: (_nm, T, k, f) => [`Eine Tüte enthält ${T} kg Mehl. Für ${k} Kuchen braucht man je `, f, " kg."], q: "Wie viel Mehl bleibt übrig?" },
    { q1: "Wie viel Stoff brauchen die Kostüme zusammen?", ctx: "stoff", unit: "m", totals: [4, 5, 6, 8], fracs: [[3, 4], [2, 3], [3, 5]], ks: [3, 5, 6, 7], line: (_nm, T, k, f) => [`Für die Theater-AG liegen ${T} m Stoff bereit. Für jedes der ${k} Kostüme braucht man `, f, " m."], q: "Wie viel Stoff bleibt übrig?" },
    { q1: "Wie lange dauern die Folgen zusammen?", ctx: "freizeit", unit: "h", totals: [3, 4, 5], fracs: [[1, 4], [1, 3], [3, 4]], ks: [3, 5, 7], line: (nm, T, k, f) => [`${nm} hat am Samstag ${T} h Zeit und schaut ${k} Folgen einer Serie. Jede Folge dauert `, f, " h."], q: "Wie viel Zeit bleibt noch?" },
  ];
  for (let guard = 0; guard < 400; guard++) {
    const c = pick(rng, REST);
    const T = pick(rng, c.totals);
    const f = pick(rng, c.fracs);
    const k = pick(rng, c.ks);
    const used: Fr = [k * f[0], f[1]];
    const rest = sub([T, 1], used);
    if (rest[0] <= 0 || isInt(used) || isInt(rest) || val(rest) < 0.2) continue;
    const pu = k * f[0];
    // Bild (F038): das Ganze als Strecke bzw. Balken, die k Stücke nebeneinander, der Rest offen – beschriftet nur das
    // Ganze und ein Stück (sonst wäre der Rest ablesbar); Skala erst im Lösungsweg
    const shape = lineOrBar(c.unit);
    const pieces = range(1, k).map(() => ({ n: val(f), color: "green" as const }));
    const unitT = `${T} ${c.unit}`;
    showLater({ step: 1, show: { t: "share", shape, wholes: [{ total: T, segs: [...pieces, { n: val(rest), open: true }], braces: [{ from: val(used), to: T, label: `${vt(rest)} ${c.unit}` }], marks: [{ at: 0, label: "0" }, { at: val(used), label: vt(used) }, { at: T, label: unitT }] }] } });
    return {
      context: "rest: " + c.ctx,
      intro: [text(...c.line(who.name, T, k, F(...f))), keyless({ t: "share", shape, wholes: [{ total: T, segs: [...pieces, { n: val(rest), open: true, text: "?" }], braces: [{ label: unitT }, { from: 0, to: val(f), label: `${fs(...f)} ${c.unit}`, side: "bottom" }] }] } as Content)],
      steps: [
        { ...step(
          c.q1,
          [text(...resUnit(used, c.unit, vervWrong(k, f[0], f[1])))],
          `Wie viel sind ${k} Portionen zu je ${fs(...f)} ${c.unit}?`,
          `${k} · ${fs(...f)} ${c.unit} = ${fs(...used)} ${c.unit} = ${vt(used)} ${c.unit}`,
        ), hintRetry: gcd(pu, f[1]) === 1
          ? `Rechne nur den Zähler: ${k} · ${f[0]}. Der Nenner ${f[1]} bleibt.`
          : `Rechne zuerst ${k} · ${f[0]} = ${pu}, dann kürze. Der Nenner ${f[1]} bleibt.` },
        { ...step(
          c.q,
          [text(...resUnit(rest, c.unit, [{ fr: used, msg: "Das ist der Verbrauch – gesucht ist der Rest." }]))],
          `In Schritt 1 steht der Verbrauch. Wie viel von ${T} ${c.unit} bleibt?`,
          `${T} ${c.unit} − ${vt(used)} ${c.unit} = ${vt(rest)} ${c.unit}`,
        ), hintRetry: `Ziehe den Verbrauch von eben von ${T} ${c.unit} ab.` },
      ],
    };
  }
  return vervCtxTask(rng, false);
}

// ===========================================================================
// 4.2 Brüche teilen
// ===========================================================================

// bruch-div-nat-bild --------------------------------------------------------

function divNatBild(level: Level, rng: Rng): Draft {
  const who = kid(rng);
  if (level === 1) {
    for (let guard = 0; guard < 300; guard++) {
      const n = randInt(rng, 5, 17);
      const k = randInt(rng, 2, 4);
      const m = k * randInt(rng, 2, 4);
      if (m >= n || !coprime(m, n)) continue;
      const q = m / k;
      return {
        intro: [partsFigure(rng, n, m), text("Der gefärbte Anteil ", F(m, n), ` wird gerecht auf ${k} Kinder verteilt.`)],
        steps: [
          { ...step(
            "Wie viele gefärbte Teile bekommt jedes Kind?",
            [text("Teile pro Kind: ", num(q, { mistakes: [
              { ...mistake(m, `Die ${m} Teile werden auf ${k} Kinder verteilt.`), why: "Das ist die Anzahl aller gefärbten Teile – verteilt werden sie aber auf die Kinder.", tag: "nicht geteilt", next: "Teile die Anzahl der Teile durch die Anzahl der Kinder." },
              { ...mistake(m * k, "Beim Verteilen bekommt jedes Kind weniger, nicht mehr."), why: "Du hast die Anzahl der Teile mit der Anzahl der Kinder multipliziert statt geteilt.", tag: "multipliziert", next: "Verteile: Wie viele Teile bekommt ein einzelnes Kind?" },
            ] }))],
            `Was bedeutet es, ${m} Teile auf ${k} Kinder zu verteilen?`,
            `${m} : ${k} = ${q}`,
          ) },
          { ...step(
            "Welchen Anteil des Ganzen bekommt jedes Kind?",
            [text(F(m, n), ` : ${k} = `, resGap([m, n * k], [{ fr: [m * k, n], msg: MSG.divDen(k), detail: { why: "Du hast den Zähler mit der Zahl multipliziert. Beim Verteilen wird der Anteil kleiner.", tag: "Zähler malgenommen", next: `Teile den Zähler oder multipliziere den Nenner mit ${k}.` } }]))],
            `Wie viele gleich große Teile hat das Ganze, wenn jedes der ${n} Teile in ${k} zerlegt wird?`,
            `${fs(m, n)} : ${k} = ${fs(q, n)}`,
          ), hintRetry: gcd(m, n * k) === 1
            ? `Zerlege jedes der ${n} Teile in ${k} kleine Teile. Die neuen Teile zählst du mit ${n} · ${k}.`
            : `Zerlege jedes der ${n} Teile in ${k} kleine Teile. Das Ganze hat dann ${n} · ${k} Teile; kürze am Ende noch.` },
        ],
      };
    }
  }
  if (level === 2) {
    for (let guard = 0; guard < 300; guard++) {
      const n = randInt(rng, 3, 7);
      const k = randInt(rng, 2, 3);
      const m = pickCoprime(rng, n, 1, n - 1);
      if (!coprime(m, k) || n * k > 18 || m < 2) continue;
      return {
        intro: [text(`${who.name} hat `, F(m, n), ` von einem Blech Kuchen und teilt es gerecht mit ${k === 2 ? "einem anderen Kind, also zu zweit" : "zwei anderen Kindern, also zu dritt"}.`)],
        steps: [
          { ...step(
            "Jedes Stück wird weiter zerlegt. In wie viele gleich große Teile ist das Blech jetzt eingeteilt?",
            [stripFigure(n, m), refinedShareFigure(n, k, m), keyless(text("Voll gefärbt ist der Anteil von einem Kind, schraffiert der Anteil der anderen. Zusammen sind es ", F(m, n), ".")), text(num(n * k, { mistakes: [mistake(n, "Zähle die kleinen Teile im zweiten Bild."), mistake(n + k, "Jedes Stück wird in " + k + " Teile zerlegt. Multipliziere.")] }), " Teile")],
            `Aus ${n} Stücken werden je ${k} kleine Teile. Wie viele kleine Teile sind das?`,
            `${n} · ${k} = ${n * k}`,
          ) },
          { ...step(
            "Welchen Anteil des Blechs bekommt jedes Kind?",
            [text(F(m, n), ` : ${k} = `, resGap([m, n * k], [{ fr: [m * k, n], msg: MSG.divDen(k) }, { fr: [m, n], msg: "Das ist der ganze Rest – er wird noch geteilt." }]))],
            `Zerlege ${fs(m, n)} in ${k} gleiche Teile. Was passiert mit dem Nenner ${n}?`,
            `${fs(m, n)} : ${k} = ${fs(m, n * k)}`,
          ), hintRetry: gcd(m, n * k) === 1
            ? `Teile jedes der ${n} Stücke in ${k} kleine Teile. Die neuen Teile zählst du mit ${n} · ${k}.`
            : `Teile jedes der ${n} Stücke in ${k} kleine Teile. Das Blech hat dann ${n} · ${k} Teile; kürze am Ende noch.` },
        ],
      };
    }
  }
  // Stufe 3: entscheiden, wo nur das Verfeinern geht
  for (let guard = 0; guard < 300; guard++) {
    const tasks: { m: number; n: number; k: number }[] = [];
    for (let g2 = 0; g2 < 100 && tasks.length < 5; g2++) {
      const n = randInt(rng, 3, 11);
      const m = pickCoprime(rng, n, 2, n - 1);
      const k = randInt(rng, 2, 4);
      if (m === undefined || tasks.some((t) => t.m === m && t.n === n && t.k === k)) continue;
      tasks.push({ m, n, k });
    }
    const only = tasks.filter((t) => t.m % t.k !== 0);
    const both = tasks.filter((t) => t.m % t.k === 0);
    if (tasks.length < 5 || only.length < 2 || both.length < 2) continue;
    const label = (t: { m: number; n: number; k: number }) => `${fs(t.m, t.n)} : ${t.k}`;
    const t = pick(rng, only.filter((x) => coprime(x.m, x.k)).length ? only.filter((x) => coprime(x.m, x.k)) : only);
    return {
      steps: [
        step(
          "Bei welchen Aufgaben kannst du den Zähler nicht teilen und musst jedes Teil weiter zerlegen? Wähle alle aus.",
          [multiChoice(rng, only.map(label), both.map(label))],
          `Prüfe zuerst ${fs(tasks[0].m, tasks[0].n)} : ${tasks[0].k}: Ist ${tasks[0].m} durch ${tasks[0].k} teilbar?`,
          tasks.map((x) => `${label(x)}: ${x.m % x.k === 0 ? `Zähler teilen → ${fs(x.m / x.k, x.n)}` : `verfeinern → ${fs(x.m, x.n * x.k)}${vt([x.m, x.n * x.k]) !== fs(x.m, x.n * x.k) ? " = " + vt([x.m, x.n * x.k]) : ""}`}`).join("; "),
        ),
        { ...step(
          "Rechne diese Aufgabe aus. Kürze vollständig.",
          [text(F(t.m, t.n), ` : ${t.k} = `, resGap([t.m, t.n * t.k], [{ fr: [t.m * t.k, t.n], msg: MSG.divDen(t.k) }]))],
          `Zerlege jedes der ${t.n} Teile in ${t.k} kleine Teile. Wie viele Teile hat das Ganze danach?`,
          `${fs(t.m, t.n)} : ${t.k} = ${fs(t.m, t.n * t.k)}${vt([t.m, t.n * t.k]) !== fs(t.m, t.n * t.k) ? " = " + vt([t.m, t.n * t.k]) : ""}`,
        ), hintRetry: gcd(t.m, t.n * t.k) === 1
          ? `Teile jedes der ${t.n} Teile in ${t.k} kleine Teile. Die neuen Teile zählst du mit ${t.n} · ${t.k}.`
          : `Teile jedes der ${t.n} Teile in ${t.k} kleine Teile. Das Ganze hat dann ${t.n} · ${t.k} Teile; kürze am Ende noch.` },
      ],
    };
  }
  return divNatBild(2, rng);
}

// bruch-div-nat ---------------------------------------------------------------

const divWrong = (m: number, n: number, k: number): Wrong[] => [
  { fr: [m * k, n], msg: MSG.divDen(k) },
  ...(n % k === 0 ? [{ fr: [m, n / k] as Fr, msg: MSG.divDen(k) }] : []),
  ...(m % k === 0 && n % k === 0 ? [{ fr: [m / k, n / k] as Fr, msg: MSG.divBoth }] : []),
  ...(m % k === 0 ? [{ fr: [m / k, n * k] as Fr, msg: `Du hast den Zähler durch ${k} geteilt und zusätzlich den Nenner mit ${k} multipliziert – damit teilst du zweimal. Eins von beiden reicht.` }] : []),
];

function divNat(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const rows: [number, number, number][] = [];
    for (let guard = 0; guard < 800 && rows.length < 3; guard++) {
      const n = randInt(rng, 3, 12);
      const k = randInt(rng, 2, level === 1 ? 5 : 6);
      const m = level === 1 ? k * randInt(rng, 1, 4) : pickCoprime(rng, n, 1, n - 1);
      if (!coprime(m, n) || m >= n + (level === 1 ? 0 : 0)) continue;
      if (level === 1 && m % k !== 0) continue;
      if (level === 2 && (m % k === 0 || (rows.filter((r) => gcd(r[0], r[2]) > 1).length < 2 && gcd(m, k) === 1))) continue;
      if (rows.some(([a, b, c]) => a === m && b === n && c === k)) continue;
      rows.push([m, n, k]);
    }
    return {
      steps: [{ ...step(
        level === 1 ? "Teile den Bruch durch die Zahl. Teile dazu den Zähler." : "Teile. Kürze vollständig.",
        rows.map(([m, n, k]) => text(F(m, n), ` : ${k} = `, resGap([m, n * k], divWrong(m, n, k)))),
        level === 1
          ? `Prüfe bei ${fs(rows[0][0], rows[0][1])} : ${rows[0][2]}: Ist ${rows[0][0]} durch ${rows[0][2]} teilbar?`
          : `Bei ${fs(rows[0][0], rows[0][1])} : ${rows[0][2]}: Was machst du mit dem Nenner ${rows[0][1]}?`,
        rows.map(([m, n, k]) => (level === 1 ? `${fs(m, n)} : ${k} = ${fs(m / k, n)} (${m} : ${k} = ${m / k})` : `${fs(m, n)} : ${k} = ${fs(m, n * k)}${vt([m, n * k]) !== fs(m, n * k) ? " = " + vt([m, n * k]) : ""}`)).join("; "),
      ), hintRetry: level === 1
        ? `Teile nur den Zähler: ${rows[0][0]} : ${rows[0][2]}. Der Nenner ${rows[0][1]} bleibt.`
        : `Nimm den Nenner ${rows[0][1]} mit ${rows[0][2]} mal. Der Zähler ${rows[0][0]} bleibt, am Ende kürzt du noch.` }],
    };
  }
  if (rng() < 0.5) {
    for (let guard = 0; guard < 500; guard++) {
      const n = randInt(rng, 2, 11);
      const m = randInt(rng, n + 1, 60);
      if (!coprime(m, n)) continue;
      const g = pick(rng, divisorsAbove1(m).filter((x) => x >= 3));
      if (!g) continue;
      const k = g * randInt(rng, 1, 3);
      if (k > 40 || m % k === 0 || gcd(m, k) < 3) continue;
      const res: Fr = [m, n * k];
      return {
        steps: [{ ...step(
          "Teile. Kürze vor dem Ausrechnen.",
          [text(F(m, n), ` : ${k} = `, resGap(res, divWrong(m, n, k)))],
          `Schreibe ${fs(m, n)} : ${k} als 1 Bruch mit dem Nenner ${n} · ${k}. Welche Zahl kürzt ${m} und ${k}?`,
          `$\\displaystyle \\frac{${m}}{${n}} : ${k} = \\frac{${m}}{${n} \\cdot ${k}}$; ${m} und ${k} mit ${gcd(m, k)} kürzen: = ${vt(res)}`,
        ), hintRetry: `Der Nenner ist ${n} · ${k}. Teile ${m} und ${k} durch ihren gemeinsamen Teiler, bevor du ausrechnest.` }],
      };
    }
  }
  for (let guard = 0; guard < 500; guard++) {
    const n = randInt(rng, 2, 6);
    const r = pickCoprime(rng, n, 1, n - 1);
    const w = randInt(rng, 1, 4);
    const k = randInt(rng, 2, 6);
    const W = w * n + r;
    const res: Fr = [W, n * k];
    if (w % k === 0) continue;
    return {
      steps: [
        { ...step("Wandle in einen unechten Bruch um.", [text(F(r, n, w), " = ", toImproperGap(w, r, n))], `Was ergibt ${w} · ${n}?`, `${w} ${fs(r, n)} = ${fs(W, n)}`), hintRetry: `Rechne ${w} · ${n} und zähle den Zähler ${r} dazu. Der Nenner ${n} bleibt.` },
        { ...step(
          "Teile jetzt. Kürze vollständig.",
          [text(F(W, n), ` : ${k} = `, resGap(res, [...divWrong(W, n, k), { fr: add([w, k], [r, n * k]), msg: "Die Ganzen müssen auch geteilt werden. Rechne mit dem unechten Bruch." }]))],
          `Bei ${fs(W, n)} : ${k}: Wird der Nenner ${n} mit ${k} malgenommen oder der Zähler geteilt?`,
          `${fs(W, n)} : ${k} = ${fs(W, n * k)}${vt(res) !== fs(W, n * k) ? " = " + vt(res) : ""}`,
        ), hintRetry: `Nimm den Nenner ${n} mit ${k} mal. Der Zähler ${W} bleibt, am Ende kürzt du noch.` },
      ],
    };
  }
  return divNat(2, rng);
}

// bruch-div-vs-kuerzen --------------------------------------------------------

function divVsKuerzen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    for (let guard = 0; guard < 300; guard++) {
      const k = pick(rng, [2, 2, 3, 4, 5]);
      const b = randInt(rng, 2, 12);
      const a = pickCoprime(rng, b, 1, b - 1);
      const m = a * k;
      const n = b * k;
      if (gcd(m, n) !== k || !coprime(a, n) || n > 40) continue;
      const askSame = rng() < 0.5;
      return {
        steps: [
          { ...step(
            "Rechne beide Aufgaben.",
            shuffle(rng, [
              text(`Kürze mit ${k}:  `, F(m, n), " = ", fracIn(a, b, [mistake(m, `Teile auch den Zähler durch ${k}.`)], [mistake(n, `Teile auch den Nenner durch ${k}.`), mistake(n * k, "Beim Kürzen wird geteilt, nicht multipliziert.")])),
              text(`Teile durch ${k}:  `, F(m, n), ` : ${k} = `, resGap([m, n * k], divWrong(m, n, k))),
            ]),
            `Bei ${fs(m, n)}: Was änderst du beim Kürzen mit ${k}, was beim Teilen durch ${k}?`,
            `gekürzt: ${fs(m, n)} = ${fs(a, b)}; geteilt: ${fs(m, n)} : ${k} = ${fs(a, n)}`,
          ), hintRetry: `Beim Kürzen teilst du ${m} und ${n} beide durch ${k}. Beim Teilen nimmst du nur den Nenner ${n} mit ${k} mal.` },
          step(
            askSame ? "Bei welcher Rechnung bleibt der Wert des Bruchs gleich?" : "Bei welcher Rechnung ändert sich der Wert des Bruchs?",
            [askSame
              ? optChoice(["beim Kürzen", "beim Teilen", "bei beiden", "bei keinem"], 0, ["",
                `Vergleiche: ${fs(a, n)} hat weniger Teile als ${fs(m, n)} bei gleichem Nenner – der Wert hat sich geändert.`,
                `Vergleiche: ${fs(a, n)} hat weniger Teile als ${fs(m, n)} bei gleichem Nenner – der Wert hat sich geändert.`,
                `Erweitere ${fs(a, b)} mit ${k} und vergleiche mit ${fs(m, n)}.`])
              : optChoice(["beim Kürzen", "beim Teilen", "bei beiden", "bei keinem"], 1, [
                `Erweitere ${fs(a, b)} mit ${k}: Du erhältst wieder ${fs(m, n)} – der Wert ist geblieben.`, "",
                `Erweitere ${fs(a, b)} mit ${k}: Du erhältst wieder ${fs(m, n)} – der Wert ist geblieben.`,
                `${fs(a, n)} hat denselben Nenner wie ${fs(m, n)}, aber weniger Teile – der Wert hat sich geändert.`])],
            `Vergleiche ${fs(a, b)} mit ${fs(a, n)}: Welcher Wert ist größer?`,
            `${fs(a, b)} = ${fs(m, n)} (Kürzen ändert nichts), aber ${fs(a, n)} ist ${k === 2 ? "nur halb" : `nur ein ${k === 3 ? "Drittel" : k === 4 ? "Viertel" : "Fünftel"}`} so groß wie ${fs(m, n)}.`,
          ),
        ],
      };
    }
  }
  const names = sample(rng, KIDS, 4).map((x) => x.name);
  if (level === 2) {
    type Calc = { m: number; n: number; k: number; shown: Fr; ok: boolean; why: string };
    for (let guard = 0; guard < 300; guard++) {
      const calcs: Calc[] = [];
      const wrongCount = randInt(rng, 1, 2);
      {
        // der typische Fehler des Blocks kommt in jeder Aufgabe vor: Zähler und Nenner geteilt (= gekürzt)
        const k = randInt(rng, 2, 3);
        const n0 = randInt(rng, 2, 6);
        const m0 = pickCoprime(rng, n0, 1, n0 - 1);
        calcs.push({ m: m0 * k, n: n0 * k, k, shown: [m0, n0], ok: false, why: "Zähler und Nenner geteilt – das ist Kürzen, der Wert bleibt gleich" });
      }
      for (let g2 = 0; g2 < 200 && calcs.length < 4; g2++) {
        const k = randInt(rng, 2, 4);
        let n = randInt(rng, 3, 12);
        let m = randInt(rng, 1, n - 1);
        if (!coprime(m, n)) continue;
        // auch richtige Rechnungen starten manchmal mit ungekürztem Bruch – sonst verrät das die Kürzen-Fehler
        if (calcs.length >= wrongCount && rng() < 0.5 && n <= 8) { const t = randInt(rng, 2, 3); m *= t; n *= t; }
        if (calcs.some((c) => c.m === m && c.n === n)) continue;
        if (calcs.length < wrongCount) {
          if (n % k === 0 && rng() < 0.6) calcs.push({ m, n, k, shown: [m, n / k], ok: false, why: "Nenner geteilt – der Bruch wird größer" });
          else if (m * k < 3 * n) calcs.push({ m, n, k, shown: [m * k, n], ok: false, why: "Zähler multipliziert – das ist Vervielfachen" });
        } else {
          calcs.push({ m, n, k, shown: red([m, n * k]), ok: true, why: "richtig" });
        }
      }
      if (calcs.length < 4) continue;
      const shuffled = shuffle(rng, calcs);
      const labels = shuffled.map((c, i) => `${names[i]}: ${fs(c.m, c.n)} : ${c.k} = ${ft(c.shown)}`);
      const wrong = shuffled.filter((c) => !c.ok);
      const fix = pick(rng, wrong);
      return {
        steps: [
          step(
            "Wer hat falsch geteilt? Wähle alle aus.",
            [multiChoice(rng, labels.filter((_, i) => !shuffled[i].ok), labels.filter((_, i) => shuffled[i].ok))],
            `Prüfe zuerst: Ist ${fs(shuffled[0].m, shuffled[0].n)} : ${shuffled[0].k} kleiner als ${fs(shuffled[0].m, shuffled[0].n)}?`,
            shuffled.map((c, i) => `${names[i]}: ${c.ok ? "richtig" : c.why}`).join("; "),
          ),
          { ...step(
            `Rechne die Aufgabe von ${names[shuffled.indexOf(fix)]} richtig.`,
            [text(F(fix.m, fix.n), ` : ${fix.k} = `, resGap([fix.m, fix.n * fix.k], [{ fr: fix.shown, msg: `Das ist das Ergebnis von ${names[shuffled.indexOf(fix)]} – genau das stimmt nicht.` }, ...divWrong(fix.m, fix.n, fix.k)]))],
            `Bei ${fs(fix.m, fix.n)} : ${fix.k}: Multipliziere den Nenner ${fix.n} mit ${fix.k}. Was kürzt du danach?`,
            `${fs(fix.m, fix.n)} : ${fix.k} = ${fs(fix.m, fix.n * fix.k)}${vt([fix.m, fix.n * fix.k]) !== fs(fix.m, fix.n * fix.k) ? " = " + vt([fix.m, fix.n * fix.k]) : ""}`,
          ), hintRetry: `Nimm den Nenner ${fix.n} mit ${fix.k} mal. Der Zähler ${fix.m} bleibt, am Ende kürzt du noch.` },
        ],
      };
    }
  }
  // Stufe 3: Aussagen prüfen und berichtigen
  for (let guard = 0; guard < 300; guard++) {
    const k = randInt(rng, 2, 4);
    const b = randInt(rng, 2, 7);
    const a = pickCoprime(rng, b, 1, b - 1);
    const m = a * k;
    const n = b * k;
    if (n > 36) continue;
    const falseCalc = `${fs(m, n)} : ${k} = ${fs(a, b)}`;
    const n2 = randInt(rng, 3, 11);
    const k2 = randInt(rng, 2, 4);
    const m2 = k2 * randInt(rng, 1, 3);
    if (!coprime(m2, n2) || m2 >= n2) continue;
    const pool = [
      { t: "Kürzen verändert den Wert eines Bruchs nicht.", ok: true },
      { t: `Teilt man Zähler und Nenner durch ${k}, ist der Bruch danach nur noch ${k === 2 ? "halb" : k === 3 ? "ein Drittel" : "ein Viertel"} so groß.`, ok: false },
      { t: `Teilt man einen Bruch durch ${k2}, kann man den Nenner mit ${k2} multiplizieren.`, ok: true },
      { t: `Teilt man einen Bruch durch ${k}, teilt man den Nenner durch ${k}.`, ok: false },
      { t: `${fs(m2, n2)} : ${k2} = ${fs(m2 / k2, n2)}`, ok: true },
      { t: `Ein Bruch wird beim Teilen durch ${k2} kleiner.`, ok: true },
    ];
    const chosen = [{ t: falseCalc, ok: false }, ...sample(rng, pool, 3)];
    if (!chosen.some((c) => c.ok)) continue;
    return {
      steps: [
        step(
          "Welche Aussagen sind richtig? Wähle alle aus.",
          [multiChoice(rng, chosen.filter((c) => c.ok).map((c) => c.t), chosen.filter((c) => !c.ok).map((c) => c.t))],
          "Prüfe die Aussagen zum Kürzen und die zum Teilen getrennt.",
          chosen.map((c) => `${c.ok ? "richtig" : "falsch"}: ${c.t}`).join("; "),
        ),
        { ...step(
          "Rechne diese Aufgabe richtig. Kürze vollständig.",
          [text(F(m, n), ` : ${k} = `, resGap([m, n * k], divWrong(m, n, k)))],
          `Bei ${fs(m, n)} : ${k}: Multipliziere den Nenner ${n} mit ${k}. Was kürzt du danach?`,
          `${fs(m, n)} : ${k} = ${fs(a, n)}${vt([a, n]) !== fs(a, n) ? " = " + vt([a, n]) : ""}`,
        ), hintRetry: `Nimm den Nenner ${n} mit ${k} mal. Kürze ${m} und ${k} vor dem Ausrechnen.` },
      ],
    };
  }
  return divVsKuerzen(2, rng);
}

// bruch-div-nat-sachaufgaben ----------------------------------------------------

interface ShareCtx { ctx: string; unit: string; fracs: Fr[]; ks: number[]; line: (f: Inline, k: number, nm: string) => Inline[]; q: string; ofWhole?: string }
const SHARE_CTX: ShareCtx[] = [
  { ctx: "saft", unit: "l", fracs: [[1, 2], [3, 4], [1, 4], [2, 3]], ks: [2, 3, 4, 5], line: (f, k, nm) => [`${nm} verteilt `, f, ` l Saft gleichmäßig auf ${k} Gläser.`], q: "Wie viel Saft kommt in jedes Glas?" },
  { ctx: "pizza", unit: "der Pizza", fracs: [[1, 2], [3, 4], [2, 3], [3, 8]], ks: [2, 3, 4], line: (f, k) => ["Von einer Pizza ist noch ", f, ` übrig. ${k} Kinder teilen den Rest gerecht.`], q: "Welchen Anteil der ganzen Pizza bekommt jedes Kind?" },
  { ctx: "blechkuchen", unit: "des Blechs", fracs: [[1, 2], [2, 3], [3, 4], [2, 5], [3, 5]], ks: [2, 3, 4, 5], line: (f, k) => ["Vom Blechkuchen ist noch ", f, ` übrig. Er wird auf ${k} Teller verteilt.`], q: "Welcher Anteil des Blechs liegt auf jedem Teller?" },
  { ctx: "schokolade", unit: "der Tafel", fracs: [[1, 2], [2, 3], [3, 4]], ks: [2, 3, 4], line: (f, k, nm) => [`${nm} hat noch `, f, ` einer Tafel Schokolade und teilt sie gerecht mit ${k - 1 === 1 ? "einem anderen Kind" : `${k - 1} anderen Kindern`}.`], q: "Welchen Anteil der Tafel bekommt jedes Kind?" },
  { ctx: "band", unit: "m", fracs: [[1, 2], [3, 4], [2, 3], [3, 5]], ks: [2, 3, 4, 6], line: (f, k) => ["Ein Stück Geschenkband ist ", f, ` m lang. Es wird in ${k} gleich lange Stücke geschnitten.`], q: "Wie lang ist jedes Stück?" },
  { ctx: "beet", unit: "des Gartens", fracs: [[1, 2], [1, 3], [2, 3], [3, 4]], ks: [2, 3, 4, 5], line: (f, k) => ["Die Klasse darf ", f, ` des Schulgartens bepflanzen. Die Fläche wird gerecht auf ${k} Gruppen verteilt.`], q: "Welchen Anteil des ganzen Gartens bekommt jede Gruppe?" },
  { ctx: "farbe", unit: "l", fracs: [[1, 2], [3, 4], [2, 5]], ks: [2, 3, 4], line: (f, k) => ["Im Eimer sind noch ", f, ` l Farbe. Damit werden ${k} gleich große Bretter gestrichen.`], q: "Wie viel Farbe braucht man für ein Brett?" },
];

function divNatSach(level: Level, rng: Rng): Draft {
  const who = kid(rng);
  if (level < 3) {
    for (let guard = 0; guard < 300; guard++) {
      const c = pick(rng, SHARE_CTX);
      const k = pick(rng, c.ks);
      if (level === 1) {
        const f = pick(rng, c.fracs);
        const res: Fr = [f[0], f[1] * k];
        // Bild (F037): der Rest ohne Trennlinien mit den Kindern; aufgeteilt erst im Lösungsweg
        const pic = REST_LOOK[c.ctx];
        if (pic) showLater({ step: 0, show: restSplit(c.ctx, f[0], f[1], k, kidNames(k)) });
        return {
          context: "teilen: " + c.ctx,
          intro: [text(...c.line(F(...f), k, who.name)), ...(pic ? [keyless({ t: "share", shape: pic.shape, wholes: [restWhole(c.ctx, f[0], f[1])], recipients: kidNames(k) } as Content)] : [])],
          steps: [{ ...step(
            c.q,
            [text(...resUnit(res, c.unit, divWrong(f[0], f[1], k)))],
            `Wie viele gleich große Teile entstehen, wenn ${k} sich den Anteil teilen?`,
            `${fs(...f)} : ${k} = ${fs(...res)}${vt(res) !== fs(...res) ? " = " + vt(res) : ""} ${c.unit}`,
          ), hintRetry: `Nimm den Nenner ${f[1]} mit ${k} mal. Der Zähler ${f[0]} bleibt.` }],
        };
      }
      // Stufe 2: erst den Rest bestimmen
      if (c.unit === "l" || c.unit === "m") {
        const T = pick(rng, [1, 1, 2]);
        const f = pick(rng, [[1, 4], [1, 2], [3, 4], [1, 3], [2, 3], [1, 5]] as Fr[]);
        const rest = sub([T, 1], f);
        if (rest[0] <= 0) continue;
        const res: Fr = [rest[0], rest[1] * k];
        const intro = c.unit === "l"
          ? [`Eine Kanne enthält ${T} l Saft. ${who.name} trinkt zuerst `, F(...f), ` l. Den Rest verteilt ${who.er} gleichmäßig auf ${k} Gläser.`]
          : [`Eine Rolle Band ist ${T} m lang. ${who.name} schneidet zuerst `, F(...f), ` m ab. Der Rest wird in ${k} gleich lange Stücke geschnitten.`];
        return {
          context: "rest-teilen: " + c.ctx,
          intro: [text(...intro)],
          steps: [
            { ...step(c.unit === "l" ? "Wie viel Saft ist noch in der Kanne?" : "Wie lang ist der Rest?", [text(...resUnit(rest, c.unit, [{ fr: f, msg: "Das ist der abgenommene Teil – gesucht ist der Rest." }]))], `Wie viel bleibt von ${T} ${c.unit}, wenn ${fs(...f)} ${c.unit} weg ist?`, `${T} − ${fs(...f)} = ${vt(rest)} ${c.unit}`), hintRetry: `Ziehe ${vt(f)} ${c.unit} von ${T} ${c.unit} ab.` },
            { ...step(c.unit === "l" ? "Wie viel Saft kommt in jedes Glas?" : "Wie lang ist jedes Stück?", [text(...resUnit(res, c.unit, divWrong(rest[0], rest[1], k)))], `Der Rest von ${T} ${c.unit} wird auf ${k} Teile verteilt. Wie groß ist 1 Teil?`, `${vt(rest)} : ${k} = ${vt(res)} ${c.unit}`), hintRetry: `Multipliziere den Nenner von eben mit ${k}. Der Zähler bleibt gleich.` },
          ],
        };
      }
      const f = properFr(rng, [3, 4, 5, 6, 8]);
      const rest: Fr = red(sub([1, 1], f));
      const res: Fr = [rest[0], rest[1] * k];
      const whole = c.ctx === "pizza" ? "der Pizza" : c.ctx === "blechkuchen" ? "des Blechkuchens" : c.ctx === "schokolade" ? "der Tafel Schokolade" : "des Schulgartens";
      const introText = c.ctx === "beet"
        ? ["Im Schulgarten sind ", F(...f), ` schon bepflanzt. Der Rest wird gerecht auf ${k} Gruppen verteilt.`]
        : [`${who.name} hat `, F(...f), ` ${whole} gegessen. Der Rest wird gerecht auf ${k} Kinder verteilt.`];
      // Bild (F037): das Ganze, gefärbt nur der Rest (ohne Trennlinien); verteilt erst im Lösungsweg
      const pic = REST_LOOK[c.ctx];
      const names = c.ctx === "beet" ? range(1, k).map((i) => `Gruppe ${i}`) : kidNames(k);
      if (pic) showLater({ step: 1, show: restSplit(c.ctx, f[1] - f[0], f[1], k, names, true) });
      return {
        context: "rest-teilen: " + c.ctx,
        intro: [text(...introText), ...(pic ? [keyless({ t: "share", shape: pic.shape, wholes: [restWhole(c.ctx, f[1] - f[0], f[1], true)], recipients: names } as Content)] : [])],
        steps: [
          { ...step("Welcher Anteil ist noch übrig?", [text(resGap(sub([1, 1], f), [{ fr: f, msg: "Das ist der Teil, der weg ist – gesucht ist der Rest." }]))], `Das Ganze ist 1. Wie viel fehlt zu 1, wenn ${fs(...f)} weg ist?`, `1 − ${fs(...f)} = ${fs(...rest)}`), hintRetry: `Das Ganze ist 1. Ziehe ${fs(...f)} davon ab.` },
          { ...step(c.ctx === "beet" ? "Welchen Anteil des ganzen Gartens bekommt jede Gruppe?" : "Welchen Anteil des Ganzen bekommt jedes Kind?", [text(resGap(res, divWrong(rest[0], rest[1], k)))], `Der Rest wird auf ${k} gleiche Teile verteilt. Wie groß ist der Anteil für 1 Teil?`, `${fs(...rest)} : ${k} = ${vt(res)}`), hintRetry: `Multipliziere den Nenner von eben mit ${k}. Der Zähler bleibt gleich.` },
        ],
      };
    }
  }
  // Stufe 3: Ergebnis in kleinerer Einheit
  const L3: { ctx: string; u: (typeof UNITS)[number]; line: (x: Inline, k: number, nm: string) => Inline[]; q: string; q1: string; ks: number[]; amounts: Fr[] }[] = [
    { ctx: "referate", q1: "Wie lange dauert ein Referat? Gib es als Bruch in h an.", u: UNITS[0], ks: [3, 4, 5, 6], amounts: [[3, 4], [1, 2], [3, 2], [2, 3]], line: (x, k) => ["Für die Referate sind ", x, ` h eingeplant. ${k} Gruppen tragen gleich lange vor.`], q: "Wie lange dauert ein Referat?" },
    { ctx: "gläser", q1: "Wie viel Saft kommt in ein Glas? Gib es als Bruch in l an.", u: UNITS[3], ks: [2, 3, 4, 5, 6, 8], amounts: [[3, 2], [3, 4], [1, 2], [5, 4]], line: (x, k) => ["Eine Flasche mit ", x, ` l Saft wird gleichmäßig auf ${k} Gläser verteilt.`], q: "Wie viel Milliliter kommen in jedes Glas?" },
    { ctx: "mehl", q1: "Wie viel Mehl kommt in eine Schüssel? Gib es als Bruch in kg an.", u: UNITS[1], ks: [2, 3, 4, 5], amounts: [[3, 4], [1, 2], [3, 2], [5, 4]], line: (x, k) => ["", x, ` kg Mehl werden gleichmäßig auf ${k} Schüsseln verteilt.`], q: "Wie viel Gramm sind in jeder Schüssel?" },
    { ctx: "staffel", q1: "Wie lang ist ein Abschnitt? Gib es als Bruch in km an.", u: UNITS[2], ks: [2, 3, 4, 5], amounts: [[3, 4], [1, 2], [3, 2], [6, 5]], line: (x, k) => ["Eine Staffel ist ", x, ` km lang. ${k} Kinder laufen gleich lange Abschnitte.`], q: "Wie viele Meter läuft jedes Kind?" },
    { ctx: "stoffbahn", q1: "Wie lang ist ein Stück? Gib es als Bruch in m an.", u: UNITS[4], ks: [2, 3, 4, 5, 6], amounts: [[3, 2], [3, 4], [1, 2], [5, 4], [9, 4]], line: (x, k) => ["Eine Stoffbahn ist ", x, ` m lang. Sie wird in ${k} gleich lange Stücke geschnitten.`], q: "Wie viele Zentimeter ist jedes Stück lang?" },
    { ctx: "pause", q1: "Wie lange dauert eine Pause? Gib es als Bruch in h an.", u: UNITS[0], ks: [2, 3, 4], amounts: [[1, 2], [3, 4], [1, 3]], line: (x, k, nm) => [`${nm} plant für ${k} gleich lange Pausen zusammen `, x, " h ein."], q: "Wie viele Minuten dauert eine Pause?" },
  ];
  for (let guard = 0; guard < 400; guard++) {
    const c = pick(rng, L3);
    const k = pick(rng, c.ks);
    const x = pick(rng, c.amounts);
    const res: Fr = [x[0], x[1] * k];
    const small = (res[0] * c.u.f) / res[1];
    if (!Number.isInteger(small) || isInt(x)) continue;
    // Bild (F037): die Menge als Strecke bzw. Balken (nur die Klammer mit der Menge); in k Teile erst im Lösungsweg
    const shape = lineOrBar(c.u.big);
    showLater({ step: 0, show: { t: "share", shape, wholes: [{ parts: k, segs: [{ n: 1, color: "blue", text: `${vt(res)} ${c.u.big}` }], braces: [{ label: `${vt(x)} ${c.u.big}` }] }] } });
    return {
      context: "einheit: " + c.ctx,
      intro: [text(...c.line(show(x), k, who.name)), keyless({ t: "share", shape, wholes: [{ braces: [{ label: `${vt(x)} ${c.u.big}` }] }] } as Content)],
      steps: [
        { ...step(c.q1, [text(...resUnit(res, c.u.big, divWrong(x[0], x[1], k)))], `Was bedeutet 1 von ${k} gleichen Teilen für den Nenner?${x[0] > x[1] && !isInt(x) ? " Wandle die gemischte Zahl vorher in einen unechten Bruch um." : ""}`, `${vt(x)} ${c.u.big} : ${k} = ${x[0] > x[1] && !isInt(x) ? ft(x) + " : " + k + " = " : ""}${vt(res)} ${c.u.big}`), hintRetry: x[0] > x[1] && !isInt(x)
          ? `Wandle ${vt(x)} ${c.u.big} zuerst in einen unechten Bruch um. Nimm dann den Nenner mit ${k} mal.`
          : `Nimm den Nenner ${x[1]} mit ${k} mal. Der Zähler ${x[0]} bleibt.` },
        { ...step(c.q, [text(num(small, { unit: c.u.small, mistakes: [mistake((x[0] * c.u.f) / x[1], `Das ist die ganze Menge – teile noch durch ${k}.`), mistake(res[0] * c.u.f, `Teile auch durch den Nenner ${res[1]}.`)] }))], `1 ${c.u.big} sind ${c.u.f} ${c.u.small}. Wie rechnest du den Anteil in ${c.u.small} um?`, `${vt(res)} ${c.u.big} = ${small} ${c.u.small}`), hintRetry: `Der Anteil von eben ist ${vt(res)} ${c.u.big}. Nimm ihn mit ${c.u.f} mal, dann hast du ${c.u.small}.` },
      ],
    };
  }
  return divNatSach(2, rng);
}

// ===========================================================================
// 4.3 Brüche multiplizieren
// ===========================================================================

/** typische Fehlergebnisse beim Multiplizieren a/b · c/d */
function multWrong(x: Fr, y: Fr): Wrong[] {
  const [a, b] = x;
  const [c, d] = y;
  const L = lcm(b, d);
  const list: Wrong[] = [
    { fr: [a + c, b + d], msg: MSG.addRule, detail: { why: "Zähler und Nenner wurden addiert, so wie beim Plusrechnen mit gleichen Nennern.", tag: "addiert", next: "Multipliziere Zähler mit Zähler und Nenner mit Nenner – addiert wird nichts." } },
    { fr: [a * d, b * c], msg: MSG.cross, detail: { why: "Die Zahlen wurden über Kreuz gerechnet. Über Kreuz wird beim Multiplizieren nur gekürzt.", tag: "über Kreuz", next: "Nimm Zähler mal Zähler und Nenner mal Nenner." } },
    { fr: [a * c, b], msg: MSG.onlyNum, detail: { why: "Im Nenner steht nur der erste Nenner – der zweite Nenner wurde nicht multipliziert.", tag: "Nenner vergessen", next: "Multipliziere auch die beiden Nenner miteinander." } },
    { fr: [a * c, d], msg: MSG.onlyNum, detail: { why: "Im Nenner steht nur der zweite Nenner – der erste Nenner wurde nicht multipliziert.", tag: "Nenner vergessen", next: "Multipliziere auch die beiden Nenner miteinander." } },
  ];
  if (L !== b * d || b === d) list.push({ fr: [((a * L) / b) * ((c * L) / d), L], msg: MSG.sameDen, detail: { why: "Die Brüche wurden erst gleichnamig gemacht. Beim Multiplizieren ist das nicht nötig.", tag: "gleichnamig", next: "Multipliziere direkt Zähler mal Zähler und Nenner mal Nenner." } });
  return list;
}

// bruch-mult-flaechenmodell ---------------------------------------------------

function flaechenmodell(level: Level, rng: Rng): Draft {
  if (level < 3) {
    for (let guard = 0; guard < 300; guard++) {
      const d = randInt(rng, 2, 6); // Spalten: erster Anteil c/d
      const b = randInt(rng, 2, 5); // Zeilen: Anteil a/b davon
      const c = level === 1 ? 1 : pickCoprime(rng, d, 1, d - 1);
      const a = level === 1 ? 1 : pickCoprime(rng, b, 1, b - 1);
      if (level === 2 && a === 1 && c === 1) continue;
      const c0 = randInt(rng, 0, d - c);
      const r0 = randInt(rng, 0, b - a);
      const picture = areaModel(d, b, c, a, c0, r0);
      const intro = [picture, text("Zuerst wurde ein Anteil des Rechtecks hell gefärbt. Von diesem Anteil wurde dann ein Teil dunkel gefärbt.")];
      if (level === 1) {
        // Variante: die beiden Stammbrüche selbst ablesen (nicht nur das Ergebnis)
        const readFactors = rng() < 0.5;
        const resultGap = fracIn(1, b * d, [], [mistake(b + d, MSG.addRule), mistake(b, "Gesucht ist der Anteil vom ganzen Rechteck."), mistake(d, "Gesucht ist der Anteil vom ganzen Rechteck.")].filter((m) => m.value !== b * d));
        return {
          intro,
          steps: [
            { ...step(
              "In wie viele gleich große Teile ist das Rechteck eingeteilt?",
              [text(num(b * d, { mistakes: [mistake(b + d, "Zähle die Teile: Zeilen mal Spalten."), mistake(d, "Das sind nur die Spalten. Jede Spalte ist noch in Zeilen geteilt.")].filter((m) => m.value !== b * d) }), " Teile")],
              "Wie viele Kästchen liegen in 1 Zeile, und wie viele Zeilen gibt es?",
              `${d} Spalten · ${b} Zeilen = ${b * d} Teile`,
            ), hintRetry: `Zähle ${d} Spalten und ${b} Zeilen. Multipliziere die beiden Zahlen.` },
            readFactors ? step(
              "Lies ab: Welcher Anteil vom hellen Teil ist dunkel, welcher Anteil vom Rechteck ist hell – und welcher Anteil vom ganzen Rechteck ist dunkel?",
              [text(
                fracIn(1, b, [], b === d ? [] : [mistake(d, "Der dunkle Anteil bezieht sich auf den hellen Teil. In wie viele Zeilen ist er geteilt?")]),
                " von ",
                fracIn(1, d, [], b === d ? [] : [mistake(b, "Der helle Anteil: In wie viele Spalten ist das ganze Rechteck geteilt?")]),
                " = ", resultGap,
              )],
              "Von 1 hellen Spalte ist 1 Zeile dunkel. Wie viele Kästchen sind das von allen?",
              `${fs(1, b)} von ${fs(1, d)} = ${fs(1, b)} · ${fs(1, d)} = ${fs(1, b * d)}`,
            ) : { ...step(
              "Lies ab: Welcher Anteil ist dunkel gefärbt?",
              [text(F(1, b), " von ", F(1, d), " = ", resultGap)],
              "Zähle zuerst die dunklen Kästchen, dann alle Kästchen in 1 Rechteck.",
              `${fs(1, b)} von ${fs(1, d)} = ${fs(1, b)} · ${fs(1, d)} = ${fs(1, b * d)}`,
            ), hintRetry: `Zähle die dunklen Kästchen. Alle Kästchen sind ${b} Zeilen mit je ${d} Spalten.` },
          ],
        };
      }
      return {
        intro,
        steps: [step(
          "Lies ab: Welcher Anteil vom hellen Teil ist dunkel, und welcher Anteil vom Rechteck ist hell? Gib auch das Ergebnis an. Kürze nicht.",
          [text(
            fracIn(a, b, [], b === d ? [] : [mistake(d, "Der dunkle Anteil bezieht sich auf den hellen Teil. In wie viele Zeilen ist er geteilt?")]),
            " von ",
            fracIn(c, d, [], b === d ? [] : [mistake(b, "Der helle Anteil: In wie viele Spalten ist das ganze Rechteck geteilt?")]),
            " = ",
            fracIn(a * c, b * d, [mistake(a + c, MSG.addRule)].filter((m) => m.value !== a * c), [mistake(b + d, MSG.addRule), mistake(b * c, "Gesucht ist der Anteil vom ganzen Rechteck, nicht nur vom hellen Teil.")].filter((m) => m.value !== b * d)),
          )],
          "Zähle die hellen Spalten und dann die dunklen Zeilen in 1 hellen Spalte.",
          `${fs(a, b)} von ${fs(c, d)} = ${fs(a, b)} · ${fs(c, d)} = ${fs(a * c, b * d)}`,
        )],
      };
    }
  }
  // Stufe 3: selbst färben (Raster: d Streifen für den ersten Anteil, b Streifen quer dazu)
  for (let guard = 0; guard < 300; guard++) {
    const d = randInt(rng, 2, 6);
    const b = randInt(rng, 2, 5);
    const c = pickCoprime(rng, d, 1, d - 1);
    const a = pickCoprime(rng, b, 1, b - 1);
    if (a === 1 && c === 1 || b * d > 24) continue;
    const swap = rng() < 0.5; // erster Anteil in Spalten (sonst in Zeilen)
    const P = (u: number, v: number): Pt => (swap ? [v, u] : [u, v]);
    const cols = swap ? b : d;
    const rows = swap ? d : b;
    const all: Pt[] = [];
    for (let u = 0; u < d; u++) for (let v = 0; v < b; v++) all.push(P(u, v));
    const light = all.filter((p) => (swap ? p[1] : p[0]) < c);
    const dark: Pt[] = [];
    for (let v = 0; v < b; v++) for (let u = 0; u < c; u++) dark.push(P(u, v));
    const frame = { points: [[0, 0], [cols, 0], [cols, rows], [0, rows]] as Pt[] };
    const res: Fr = [a * c, b * d];
    const unitWord = swap ? "Zeilen" : "Spalten";
    const crossWord = swap ? "Spalten" : "Zeilen";
    return {
      steps: [
        { ...step(
          "Färbe den angegebenen Anteil des Rechtecks.",
          [text("Färbe ", F(c, d), " des Rechtecks."), { t: "grid", cols, rows, polygons: [frame], shade: { gap: "shade", answer: c * b, cells: all } }],
          `Bevor du färbst: Wie viele Kästchen hat 1 der ${d} Streifen?`,
          `${fs(c, d)} von ${b * d} Kästchen = ${c * b} Kästchen, z. B. ${c} der ${d} ${unitWord}.`,
        ), hintRetry: `Zähle zuerst alle Kästchen: ${d} · ${b} = ${b * d}. Wie viele davon liegen in einem Streifen?` },
        { ...step(
          "Färbe den angegebenen Anteil vom gefärbten Teil.",
          [text("Der gefärbte Teil ist vorgegeben. Färbe davon ", F(a, b), "."), { t: "grid", cols, rows, filled: light, polygons: [frame], shade: { gap: "shade", answer: a * c, cells: dark } }],
          `Von den gefärbten Kästchen färbst du ${a} von ${b} Zeilen. Wie viele sind das?`,
          `${fs(a, b)} von ${c * b} Kästchen = ${a * c} Kästchen, z. B. ${a} der ${b} ${crossWord} im gefärbten Teil.`,
        ), hintRetry: `Der gefärbte Teil hat ${c * b} Kästchen. Wie viele sind ${a} von ${b} gleichen Teilen davon?` },
        { ...step(
          "Welcher Anteil des ganzen Rechtecks ist doppelt gefärbt? Kürze vollständig.",
          [text(F(a, b), " von ", F(c, d), " = ", resGap(res, [{ fr: [a * c, b * c], msg: "Gesucht ist der Anteil vom ganzen Rechteck, nicht nur vom gefärbten Teil." }, { fr: [a + c, b + d], msg: MSG.addRule }]))],
          "Zähle die doppelt gefärbten Kästchen und ebenso alle Kästchen in 1 Rechteck.",
          `${fs(a, b)} · ${fs(c, d)} = ${fs(a * c, b * d)}${vt(res) !== fs(...res) ? " = " + vt(res) : ""}`,
        ), hintRetry: gcd(a * c, b * d) === 1
          ? `Multipliziere ${a} · ${c} für den Zähler und ${b} · ${d} für den Nenner.`
          : `Zähler: ${a} · ${c} = ${a * c}. Nenner: ${b} · ${d} = ${b * d}, danach kürzt du noch.` },
      ],
    };
  }
  return flaechenmodell(2, rng);
}

// bruch-mult-anteil-von ---------------------------------------------------------

const WORD: Record<number, string> = { 2: "die Hälfte", 3: "ein Drittel", 4: "ein Viertel", 5: "ein Fünftel", 6: "ein Sechstel", 8: "ein Achtel", 10: "ein Zehntel" };
const WORD_N: Record<string, string> = { "2/3": "zwei Drittel", "3/4": "drei Viertel", "2/5": "zwei Fünftel", "3/5": "drei Fünftel", "4/5": "vier Fünftel", "5/6": "fünf Sechstel", "3/8": "drei Achtel" };
const fracWord = ([n, d]: Fr) => (n === 1 ? WORD[d] : WORD_N[`${n}/${d}`]);

/**
 * Flächenmodell „x von y“ (F036): Spalten für y (gefärbt y[0] von y[1]), Zeilen für x. Im Tipp nur die Spalten (das
 * Ergebnis bleibt ungefärbt), im Lösungsweg beide Färbungen – das doppelt gefärbte Feld ist das Ergebnis.
 */
const raster = (x: Fr, y: Fr, both: boolean): ShareNode => ({ t: "share", shape: "rect", wholes: [{ cols: y[1], rows: x[1], ...(both ? {} : { hide: "rows" as const }),
  bands: [{ dir: "col", n: y[0], color: "blue", label: fs(...y) }, ...(both ? [{ dir: "row" as const, n: x[0], color: "coral" as const, label: fs(...x) }] : [])] }] });
const rasterHint = (pairs: [Fr, Fr][]): Content => ({ t: "figrow", cols: 3, items: pairs.map(([x, y]) => ({ content: raster(x, y, false), label: `${fs(...x)} von ${fs(...y)}` })) });
const rasterLater = (pairs: [Fr, Fr][], key: (x: Fr, y: Fr) => string) => showLater(...pairs.map(([x, y]) => ({ step: 0, match: key(x, y), show: raster(x, y, true) })));

function anteilVon(level: Level, rng: Rng): Draft {
  const opSel = () => ({ ...sel(OPS, 2), mistakes: [0, 1, 3].map((option) => ({ option, message: "Ein Anteil „von“ einer Größe wird berechnet, indem man den Anteil mit der Größe multipliziert.", next: "Überlege: Wie rechnest du „die Hälfte von 8“ aus?" })) });
  if (level === 1) {
    const rows: [number, number][] = [];
    for (let guard = 0; guard < 200 && rows.length < 2; guard++) {
      const a = randInt(rng, 2, 8);
      const b = randInt(rng, 2, 8);
      if (a * b > 40 || rows.some(([x, y]) => x === a && y === b)) continue;
      rows.push([a, b]);
    }
    const pairs = rows.map(([a, b]): [Fr, Fr] => [[1, a], [1, b]]);
    rasterLater(pairs, (x, y) => `${fs(...x)} von ${fs(...y)} =`);
    return {
      steps: [{ ...step(
        "Schreibe als Rechnung und rechne aus.",
        rows.map(([a, b]) => text(F(1, a), " von ", F(1, b), " = ", F(1, a), " ", opSel(), " ", F(1, b), " = ", resGap([1, a * b], multWrong([1, a], [1, b])))),
        `Was rechnest du bei ${fs(1, rows[0][0])} von ${fs(1, rows[0][1])}: malnehmen oder teilen?`,
        rows.map(([a, b]) => `${fs(1, a)} von ${fs(1, b)} = ${fs(1, a)} · ${fs(1, b)} = ${fs(1, a * b)}`).join("; "),
      ), hintShow: [rasterHint(pairs)], hintRetry: `Rechne ${fs(1, rows[0][0])} · ${fs(1, rows[0][1])}: Zähler mal Zähler, Nenner mal Nenner.` }],
    };
  }
  if (level === 2) {
    const rows: [Fr, Fr][] = [];
    for (let guard = 0; guard < 300 && rows.length < 3; guard++) {
      const x = properFr(rng, [2, 3, 4, 5, 6, 7, 8]);
      const y = properFr(rng, [2, 3, 4, 5, 6, 7, 8, 9]);
      if (x[0] === 1 && y[0] === 1) continue;
      if (!coprime(x[0], y[1]) || !coprime(y[0], x[1]) || x[1] * y[1] > 72) continue;
      if (rows.some(([p, q]) => same(p, x) && same(q, y))) continue;
      rows.push([x, y]);
    }
    rasterLater(rows, (x, y) => `${fs(...x)} · ${fs(...y)} =`);
    return {
      steps: [{ ...step(
        "Berechne den Anteil.",
        rows.map(([x, y]) => text(F(...x), " von ", F(...y), " = ", resGap(mul(x, y), multWrong(x, y)))),
        `Was rechnest du bei ${fs(...rows[0][0])} von ${fs(...rows[0][1])}: malnehmen oder teilen?`,
        rows.map(([x, y]) => `${fs(...x)} · ${fs(...y)} = ${ft(mul(x, y))}`).join("; "),
      ), hintShow: [rasterHint(rows)], hintRetry: `Multipliziere die beiden Brüche: ${fs(...rows[0][0])} · ${fs(...rows[0][1])}.` }],
    };
  }
  for (let guard = 0; guard < 500; guard++) {
    const first: Fr = pick(rng, [[1, 2], [1, 3], [1, 4], [2, 3], [3, 4], [1, 5], [2, 5], [3, 5]] as Fr[]);
    const y = properFr(rng, [3, 4, 5, 6, 8, 9, 10]);
    const z = properFr(rng, [3, 4, 5, 6, 8, 10, 12]);
    const raw = mul(first, y, z);
    const g = gcd(raw[0], raw[1]);
    if (g < 4 || raw[1] / g > 40 || y[0] === 1 && z[0] === 1) continue;
    const word = fracWord(first);
    if (!word) continue;
    const cap = word.charAt(0).toUpperCase() + word.slice(1);
    return {
      steps: [
        step(
          "Schreibe als Produkt von drei Brüchen.",
          [text(`${cap} von `, F(...y), " von ", F(...z), " = ", fracVal(first[0], first[1]), " · ", F(...y), " · ", F(...z))],
          `Was sagt der Nenner ${first[1]} über die Teile des Ganzen?`,
          `${word} = ${fs(...first)}`,
        ),
        { ...step(
          "Rechne aus. Kürze vor dem Multiplizieren.",
          [text(F(...first), " · ", F(...y), " · ", F(...z), " = ", resGap(raw, [{ fr: [first[0] + y[0] + z[0], first[1] + y[1] + z[1]], msg: MSG.addRule }]))],
          "Schreibe die drei Brüche auf 1 Bruchstrich. Welche Zahlen kannst du gegeneinander kürzen?",
          cancelWay([first, y, z]),
        ), hintRetry: `Kürze zuerst über Kreuz: ${crossCancel([first, y, z]).notes.slice(0, 2).join(", ")}. Multipliziere dann die gekürzten Zahlen.` },
      ],
    };
  }
  return anteilVon(2, rng);
}

// bruch-mult ------------------------------------------------------------------

function bruchMult(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const rows: [Fr, Fr][] = [];
    for (let guard = 0; guard < 300 && rows.length < 3; guard++) {
      const x = properFr(rng, [2, 3, 4, 5, 6, 7, 8, 9]);
      const y = properFr(rng, [3, 4, 5, 6, 7, 8, 9, 10, 11]);
      if (!coprime(x[0], y[1]) || !coprime(y[0], x[1]) || x[1] * y[1] > 99 || x[0] * y[0] === 1) continue;
      if (rows.some(([p, q]) => same(p, x) && same(q, y))) continue;
      rows.push([x, y]);
    }
    return {
      steps: [{ ...step(
        "Multipliziere.",
        rows.map(([x, y]) => text(F(...x), " · ", F(...y), " = ", resGap(mul(x, y), multWrong(x, y)))),
        `Bei ${fs(...rows[0][0])} · ${fs(...rows[0][1])}: Was machst du mit den Zählern ${rows[0][0][0]} und ${rows[0][1][0]}?`,
        rows.map(([x, y]) => `${fs(...x)} · ${fs(...y)} = ${ft(mul(x, y))}${vt(mul(x, y)) !== ft(mul(x, y)) ? " = " + vt(mul(x, y)) : ""}`).join("; ") + "; Wird das Produkt größer oder kleiner als der erste Faktor? Begründe ohne Rechnen.",
      ), hintRetry: `Zähler: ${rows[0][0][0]} · ${rows[0][1][0]}. Nenner: ${rows[0][0][1]} · ${rows[0][1][1]}.` }],
    };
  }
  if (level === 2) {
    for (let guard = 0; guard < 500; guard++) {
      const x = properFr(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12]);
      const y = properFr(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15]);
      const g1 = gcd(x[0], y[1]);
      const g2 = gcd(y[0], x[1]);
      if ((g1 > 1) === (g2 > 1)) continue; // genau einmal über Kreuz
      const xa = x[0] / g1, yd = y[1] / g1, ya = y[0] / g2, xb = x[1] / g2;
      const part = (v: number, g: number) => divisorsAbove1(g).filter((t) => t < g).map((t) => mistake(v / t, "Du kannst noch weiter kürzen."));
      const notCut = (v: number) => mistake(v, "Hier kannst du über Kreuz kürzen: Zähler des einen, Nenner des anderen Bruchs.");
      const res: Fr = [xa * ya, xb * yd];
      const cutM = (orig: number, g: number): Mistake[] => (g > 1 ? [...part(orig, g), notCut(orig)] : []);
      const zz = gcd(x[0], y[0]) > 1 ? [mistake(x[0] / gcd(x[0], y[0]), "Zähler gegen Zähler darfst du nicht kürzen – nur Zähler gegen Nenner.")] : [];
      return {
        steps: [
          { ...step(
            "Kürze über Kreuz so weit wie möglich.",
            [text(F(...x), " · ", F(...y), " = ", F(num(xa, { mistakes: [...cutM(x[0], g1), ...zz] }), num(xb, { mistakes: cutM(x[1], g2) })), " · ", F(num(ya, { mistakes: cutM(y[0], g2) }), num(yd, { mistakes: cutM(y[1], g1) })))],
            `Suche bei ${fs(...x)} · ${fs(...y)} einen gemeinsamen Teiler von ${x[0]} und ${y[1]} oder ${y[0]} und ${x[1]}.`,
            g1 > 1 ? `${x[0]} und ${y[1]} mit ${g1} kürzen` : `${y[0]} und ${x[1]} mit ${g2} kürzen`,
          ), hintRetry: (() => {
            const g = g1 > 1 ? g1 : g2;
            const pair = g1 > 1 ? `${x[0]} und ${y[1]}` : `${y[0]} und ${x[1]}`;
            return [xa, xb, ya, yd].includes(g)
              ? `Teile ${pair} durch ihren gemeinsamen Teiler. Schreib die gekürzten Zahlen in die Lücken.`
              : `Teile ${pair} beide durch ${g}. Schreib die gekürzten Zahlen in die Lücken.`;
          })() },
          { ...step(
            "Multipliziere jetzt.",
            [text(F(xa, xb), " · ", F(ya, yd), " = ", resGap(res, multWrong([xa, xb], [ya, yd])))],
            `Bei ${fs(xa, xb)} · ${fs(ya, yd)}: Was gehört oben auf den Bruchstrich, was unten?`,
            `${fs(xa, xb)} · ${fs(ya, yd)} = ${ft(res)}`,
          ), hintRetry: `Nimm die Zähler ${xa} · ${ya} und die Nenner ${xb} · ${yd}.` },
        ],
      };
    }
  }
  for (let guard = 0; guard < 2000; guard++) {
    const three = rng() < 0.6;
    const pool = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24, 25, 27, 28];
    const mk = (): Fr => {
      const d = pick(rng, pool);
      const n = pick(rng, pool.filter((v) => v < d && coprime(v, d)).concat([1]));
      return [n, d];
    };
    const fs3 = three ? [mk(), mk(), mk()] : [mk(), mk()];
    const raw = mul(...fs3);
    const g = gcd(raw[0], raw[1]);
    const res = red(raw);
    if (g < (three ? 12 : 10) || res[1] > 30 || res[0] === 0 || raw[0] > 3000) continue;
    // mindestens zwei Kürzungen über Kreuz
    let crosses = 0;
    for (let i = 0; i < fs3.length; i++) for (let j = 0; j < fs3.length; j++) if (i !== j && gcd(fs3[i][0], fs3[j][1]) > 1) crosses++;
    if (crosses < 2) continue;
    const parts: Inline[] = [];
    fs3.forEach((f, i) => parts.push(...(i ? [" · "] : []), F(...f)));
    return {
      steps: [{ ...step(
        "Multipliziere. Kürze vorher so weit wie möglich.",
        [text(...parts, " = ", resGap(raw, fs3.length === 2 ? multWrong(fs3[0], fs3[1]) : []))],
        `Schreibe die ${fs3.length} Brüche auf 1 Bruchstrich und kürze jeden Zähler mit jedem Nenner.`,
        `${cancelWay(fs3)}; Wird das Produkt größer oder kleiner als der erste Faktor? Begründe ohne Rechnen.`,
      ), hintRetry: (() => { for (let i = 0; i < fs3.length; i++) for (let j = 0; j < fs3.length; j++) if (i !== j && gcd(fs3[i][0], fs3[j][1]) > 1) { const d = gcd(fs3[i][0], fs3[j][1]); return `Kürze zuerst ${fs3[i][0]} und ${fs3[j][1]} durch ${d}. Danach suchst du den nächsten Zähler und Nenner mit gemeinsamem Teiler.`; } return "Kürze zuerst Zähler und Nenner über Kreuz."; })() }],
    };
  }
  return bruchMult(2, rng);
}

// bruch-mult-gemischt -------------------------------------------------------------

function multGemischt(level: Level, rng: Rng): Draft {
  for (let guard = 0; guard < 1000; guard++) {
    const n1 = randInt(rng, 2, level === 3 ? 8 : 5);
    const r1 = pickCoprime(rng, n1, 1, n1 - 1);
    const w1 = randInt(rng, 1, 3);
    const A: Fr = mixedFr(w1, r1, n1);
    let B: Fr;
    let second: { w: number; r: number; n: number } | null = null;
    if (level === 1) {
      B = [1, randInt(rng, 2, 6)];
    } else if (level === 2 || rng() < 0.7) {
      const n2 = randInt(rng, 2, level === 3 ? 9 : 5);
      const r2 = pickCoprime(rng, n2, 1, n2 - 1);
      const w2 = randInt(rng, 1, level === 3 ? 3 : 2);
      second = { w: w2, r: r2, n: n2 };
      B = mixedFr(w2, r2, n2);
    } else {
      B = properFr(rng, [3, 4, 5, 6, 7, 8, 9]);
    }
    const raw = mul(A, B);
    const res = red(raw);
    const g = gcd(raw[0], raw[1]);
    if (level < 3 && isInt(res)) continue;
    if (level === 1 && res[0] > 5 * res[1]) continue;
    if (level === 2 && (g > 1 && rng() < 0.5 || val(raw) > 12)) continue;
    if (level === 3 && (g < 2 || isInt(res) || val(res) < 1 || val(res) > 15)) continue;
    const wrong: Wrong[] = [
      second ? { fr: add([w1 * second.w, 1], [r1 * second.r, n1 * second.n]), msg: MSG.separate } : { fr: add([w1, 1], mul([r1, n1], B)), msg: "Die Ganzen musst du auch multiplizieren. Wandle zuerst in einen unechten Bruch um." },
      { fr: mul([r1, n1], second ? [second.r, second.n] : B), msg: MSG.separate },
    ];
    const convSteps = [text(F(r1, n1, w1), " = ", toImproperGap(w1, r1, n1))];
    if (second) convSteps.push(text(F(second.r, second.n, second.w), " = ", toImproperGap(second.w, second.r, second.n)));
    const bShow: Inline = second ? F(second.r, second.n, second.w) : F(...B);
    return {
      steps: [
        { ...step(second ? "Wandle die gemischten Zahlen in unechte Brüche um." : "Wandle die gemischte Zahl in einen unechten Bruch um.", convSteps, `Wandle ${ms3(w1, r1, n1)} um: ${w1} · ${n1} plus ${r1} ergibt den neuen Zähler.`, `${ms3(w1, r1, n1)} = ${fs(...A)}${second ? `; ${ms3(second.w, second.r, second.n)} = ${fs(...B)}` : ""}`), hintRetry: (() => {
          const prod1 = w1 * n1;
          const W2 = second ? second.w * second.n + second.r : null;
          return W2 !== null && prod1 === W2 ? `Nimm ${w1} · ${n1} und zähle ${r1} dazu.` : `Rechne ${w1} · ${n1} = ${prod1}. Zähle dann ${r1} dazu.`;
        })() },
        { ...step(
          level === 3 ? "Multipliziere. Kürze vorher und gib das Ergebnis als gemischte Zahl an." : "Multipliziere und kürze vollständig. Ist das Ergebnis größer als 1, schreibe es als gemischte Zahl.",
          [text(F(r1, n1, w1), " · ", bShow, " = ", F(...A), " · ", F(...B), " = ", resGap(raw, wrong))],
          level === 3 ? `Kürze ${fs(...A)} · ${fs(...B)} vor dem Multiplizieren über Kreuz.`
            : level === 2 ? `Prüfe bei ${fs(...A)} · ${fs(...B)}, ob ${A[0]} und ${B[1]} oder ${B[0]} und ${A[1]} einen gemeinsamen Teiler haben.`
              : `Multipliziere ${fs(...A)} mit ${fs(...B)} und nimm dann die Ganzen heraus.`,
          `${cancelWay([A, B])}; Wird das Produkt größer oder kleiner als die erste Zahl? Begründe.`,
        ), hintRetry: g > 1
          ? `Zähler: ${A[0]} · ${B[0]} = ${A[0] * B[0]}. Nenner: ${A[1]} · ${B[1]} = ${A[1] * B[1]}, danach kürzt du und nimmst die Ganzen heraus.`
          : `Nimm die Zähler ${A[0]} · ${B[0]} und die Nenner ${A[1]} · ${B[1]}. Nimm dann die Ganzen heraus.` },
      ],
    };
  }
  return multGemischt(level, rng);
}

const ms3 = (w: number, r: number, n: number) => `${w} ${fs(r, n)}`;

// bruch-mult-anteil-groesse -----------------------------------------------------

function anteilGroesse(level: Level, rng: Rng): Draft {
  if (level === 1) {
    for (let guard = 0; guard < 500; guard++) {
      const u = pick(rng, UNITS);
      const y: Fr = pick(rng, [[1, 2], [1, 4], [3, 4], [1, 3], [2, 3], [1, 5], [2, 5], [3, 5], [1, 10]] as Fr[]);
      const a = randInt(rng, 2, 5);
      const conv = (u.f * y[0]) / y[1];
      const res = conv / a;
      if (!Number.isInteger(conv) || !Number.isInteger(res)) continue;
      return {
        steps: [
          { ...step(
            `Rechne in ${u.small} um.`,
            [text(F(...y), ` ${u.big} = `, num(conv, { unit: u.small, mistakes: [mistake(u.f / y[1], `Das ist erst ${fs(1, y[1])} ${u.big}. Nimm noch mal ${y[0]}.`)] }))],
            `1 ${u.big} = ${u.f} ${u.small}. Teile durch den Nenner${y[0] > 1 ? ", nimm dann mal den Zähler" : ""}.`,
            `1 ${u.big} = ${u.f} ${u.small}; ${u.f} ${u.small} : ${y[1]}${y[0] > 1 ? ` · ${y[0]}` : ""} = ${conv} ${u.small}, also ${fs(...y)} ${u.big} = ${conv} ${u.small}`,
          ), hintRetry: y[0] > 1
            ? `Nimm zuerst ${u.f} · ${y[0]} = ${u.f * y[0]}. Teile das dann durch ${y[1]}.`
            : undefined },
          { ...step(
            "Berechne den Anteil.",
            [text(F(1, a), " von ", F(...y), ` ${u.big} = `, num(res, { unit: u.small, mistakes: [mistake(conv * a, `Ein Anteil ist kleiner. Teile durch ${a}.`), mistake(conv, `Das ist das Ganze – nimm noch ${fs(1, a)} davon.`)] }))],
            `In Schritt 1 stehen ${conv} ${u.small}. Wie viel ist 1 von ${a} gleichen Teilen davon?`,
            `${conv} ${u.small} : ${a} = ${res} ${u.small}`,
          ) },
        ],
      };
    }
  }
  if (level === 2) {
    const rows: { u: (typeof UNITS)[number]; x: Fr; y: Fr }[] = [];
    for (let guard = 0; guard < 500 && rows.length < 2; guard++) {
      const u = pick(rng, UNITS);
      const x = properFr(rng, [2, 3, 4, 5]);
      const y = properFr(rng, [2, 3, 4, 5, 8, 10]);
      if (rows.some((r) => r.u === u) || gcd(x[0] * y[0], x[1] * y[1]) === 1 && rng() < 0.6) continue;
      rows.push({ u, x, y });
    }
    return {
      steps: [{ ...step(
        "Berechne den Anteil als Bruch der Einheit. Kürze vollständig.",
        rows.map(({ u, x, y }) => text(F(...x), " von ", F(...y), ` ${u.big} = `, ...resUnit(mul(x, y), u.big, multWrong(x, y)))),
        `Bei ${fs(...rows[0].x)} von ${fs(...rows[0].y)} ${rows[0].u.big}: Was nimmst du mit was mal?`,
        rows.map(({ u, x, y }) => `${fs(...x)} · ${fs(...y)} ${u.big} = ${vt(mul(x, y))} ${u.big}`).join("; "),
      ), hintRetry: `Multipliziere Zähler mit Zähler und Nenner mit Nenner: ${rows[0].x[0]} · ${rows[0].y[0]} und ${rows[0].x[1]} · ${rows[0].y[1]}.` }],
    };
  }
  for (let guard = 0; guard < 1000; guard++) {
    const u = pick(rng, UNITS);
    const x = properFr(rng, [2, 3, 4, 5]);
    const n = pick(rng, [2, 3, 4, 5, 8, 10]);
    const r = pickCoprime(rng, n, 1, n - 1);
    const w = randInt(rng, 1, 3);
    const Y = mixedFr(w, r, n);
    const raw = mul(x, Y);
    const res = red(raw);
    const small = (res[0] * u.f) / res[1];
    if (!Number.isInteger(small) || isInt(res) || val(res) < 1) continue;
    const W = Math.floor(small / u.f);
    const rest = small % u.f;
    return {
      steps: [
        { ...step(
          "Berechne den Anteil. Wandle vorher die gemischte Zahl um.",
          [text(F(...x), " von ", F(r, n, w), ` ${u.big} = `, ...resUnit(raw, u.big, [{ fr: add([w, 1], mul(x, [r, n])), msg: "Die Ganzen musst du auch mit dem Bruch multiplizieren." }]))],
          `Wandle ${ms3(w, r, n)} in einen unechten Bruch um. Womit multiplizierst du dann ${fs(...x)}?`,
          `${fs(...x)} · ${fs(...Y)} = ${ft(raw)} = ${vt(raw)} ${u.big}`,
        ), hintRetry: `Der Nenner ${n} bleibt. Zähle die ${w} Ganzen in ${n}-tel um.` },
        step(
          `Gib das Ergebnis in ${u.big} und ${u.small} an.`,
          [text(num(W, { unit: u.big }), " ", num(rest, { unit: u.small, mistakes: [mistake(res[0] % res[1], `Der Bruchteil ${fs(res[0] % res[1], res[1])} ${u.big} ist in ${u.small} umzurechnen: 1 ${u.big} = ${u.f} ${u.small}.`)] }))],
          `1 ${u.big} sind ${u.f} ${u.small}. Wie rechnest du den Bruchteil in ${u.small} um?`,
          `${vt(res)} ${u.big} = ${W} ${u.big} ${rest} ${u.small}`,
        ),
      ],
    };
  }
  return anteilGroesse(2, rng);
}

// bruch-mult-luecken ------------------------------------------------------------

function multLuecken(level: Level, rng: Rng): Draft {
  const rows: Inline[][][] = [];
  const expl: string[] = [];
  const keys = new Set<string>();
  let firstHint = "";
  let firstRetry = "";
  for (let guard = 0; guard < 1000 && rows.length < 3; guard++) {
    const x = properFr(rng, [2, 3, 4, 5, 6, 7, 8, 9]);
    const y = properFr(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const raw = mul(x, y);
    const res = red(raw);
    const key = `${x}|${y}`;
    if (keys.has(key)) continue;
    if (level === 1) {
      if (raw[1] > 72) continue;
      rows.push([[F(...x), " · ", F(...y), " = ", F(num(raw[0], { mistakes: [mistake(x[0] + y[0], MSG.addRule)] }), raw[1])]]);
      expl.push(`${x[0]} · ${y[0]} = ${raw[0]}`);
      firstHint ||= `Multipliziere die Zähler ${x[0]} und ${y[0]}. Der Nenner steht schon im Ergebnis.`;
    } else if (level === 2) {
      if (y[0] < 2 || raw[1] > 100) continue;
      const first = rng() < 0.5;
      if ((first ? x[0] : y[0]) < 2) continue;
      const gapF = F(num(first ? x[0] : y[0], { mistakes: [mistake(res[0], "Das ist der Zähler des Ergebnisses. Welcher Zähler passt in den Faktor?")] }), first ? x[1] : y[1]);
      const row: Inline[] = first ? [gapF, " · ", F(...y)] : [F(...x), " · ", gapF];
      rows.push([[...row, " = ", show(res, false)]]);
      expl.push(`${fs(...x)} · ${fs(...y)} = ${ft(raw)}${!same(raw, res) || raw[0] !== res[0] ? " = " + ft(res) : ""}`);
      {
        const missing = first ? x[0] : y[0];
        const known = first ? y[0] : x[0];
        firstRetry ||= raw[0] === missing
          ? `Der ungekürzte Zähler ist das Produkt der beiden Zähler. Einer davon ist ${known}.`
          : `Der ungekürzte Zähler ist ${raw[0]}. Teile ihn durch ${known}.`;
      }
      firstHint ||= `Das Ergebnis ist gekürzt: Erweitere es auf ${x[1]} · ${y[1]} Teile. Was steht dann im Zähler des Produkts?`;
    } else {
      if (gcd(raw[0], raw[1]) < 2 || raw[1] > 100 || y[1] < 3) continue;
      const cands = [res[1] / 1, (res[1] * x[0]) / x[1]].filter((v) => Number.isInteger(v) && v !== y[1]);
      rows.push([[F(...x), " · ", F(y[0], num(y[1], { mistakes: cands.map((v) => mistake(v, "Das Ergebnis ist gekürzt. Rechne ohne Kürzen zurück: Welcher Nenner passt?")) })), " = ", show(res, false)]]);
      expl.push(`${fs(...x)} · ${fs(...y)} = ${ft(raw)} = ${ft(res)}`);
      firstRetry ||= `Der Zähler des ungekürzten Produkts ist ${x[0]} · ${y[0]} = ${raw[0]}. Auf welchen Nenner musst du ${fs(...res)} erweitern, damit der Zähler ${raw[0]} wird?`;
      firstHint ||= `Das Ergebnis ${ft(res)} ist gekürzt. Welcher Nenner gehört zum ungekürzten Produkt?`;
    }
    keys.add(key);
  }
  const instr = level === 1 ? "Ergänze den Zähler des Ergebnisses." : level === 2 ? "Ergänze den fehlenden Zähler." : "Ergänze den fehlenden Nenner.";
  const hint = firstHint || (level === 1 ? "Multipliziere die beiden Zähler." : level === 2 ? "Rechne rückwärts vom gekürzten Ergebnis." : "Rechne vom gekürzten Ergebnis zurück zum ungekürzten Nenner.");
  return { steps: [{ ...step(instr, [{ t: "table", rows }], hint, expl.join("; ")), hintRetry: firstRetry || undefined }] };
}

// bruch-mult-mauer --------------------------------------------------------------

/** Mauer als Tabelle: oben 1 Stein, Mitte 2, unten 3 (versetzt) */
function wall(top: Inline, mid: [Inline, Inline], bottom: [Inline, Inline, Inline]): Content {
  return {
    t: "table",
    wall: true,
    rows: [
      [[""], [""], [top], [""], [""]],
      [[""], [mid[0]], [""], [mid[1]], [""]],
      [[bottom[0]], [""], [bottom[1]], [""], [bottom[2]]],
    ],
  };
}

function mauer(level: Level, rng: Rng): Draft {
  const rule = text("In einer Multiplikationsmauer ist jeder Stein das Produkt der beiden Steine darunter.");
  const max = level === 3 ? 16 : 9;
  const small = (): Fr => {
    const d = randInt(rng, 2, max);
    const n = pick(rng, range(1, level === 1 ? d - 1 : max).filter((v) => coprime(v, d) && v !== d));
    return [n, d];
  };
  const MIX = "Kürze vollständig. Steine größer als 1 schreibst du als gemischte Zahl.";
  for (let guard = 0; guard < 20000; guard++) {
    const b1 = small();
    const b2 = small();
    const b3 = small();
    const m1 = red(mul(b1, b2));
    const m2 = red(mul(b2, b3));
    const top = red(mul(m1, m2));
    const ok = (f: Fr) => f[1] <= 60 && f[0] <= 60;
    if (!ok(m1) || !ok(m2) || !ok(top)) continue;
    // ganzzahlige Steine würden als einzelnes Zahlenfeld auffallen
    if (level < 3 && (isInt(m1) || isInt(m2) || isInt(top))) continue;
    if (level === 1) {
      if (gcd(...mul(b1, b2)) === 1 && gcd(...mul(b2, b3)) === 1) continue;
      return {
        intro: [rule],
        steps: [step(
          "Ergänze die Mauer. Kürze vollständig.",
          [wall(resGap(mul(m1, m2), multWrong(m1, m2)), [resGap(mul(b1, b2), multWrong(b1, b2)), resGap(mul(b2, b3), multWrong(b2, b3))], [show(b1), show(b2), show(b3)])],
          `Unten stehen die Faktoren. Welches Produkt ergibt ${vt(b1)} · ${vt(b2)}?`,
          `${vt(b1)} · ${vt(b2)} = ${vt(m1)}; ${vt(b2)} · ${vt(b3)} = ${vt(m2)}; ${vt(m1)} · ${vt(m2)} = ${vt(top)}`,
        )],
      };
    }
    if (level === 2) {
      // b2 gesucht: Zähler und Nenner von m1 durch die von b1 teilbar
      if (m1[0] % b1[0] !== 0 || m1[1] % b1[1] !== 0 || !same([m1[0] / b1[0], m1[1] / b1[1]], b2)) continue;
      if (b2[0] === 1 && b2[1] === 1) continue;
      return {
        intro: [rule],
        steps: [{ ...step(
          `Ergänze die fehlenden Steine. ${MIX}`,
          [wall(resGap(mul(m1, m2), multWrong(m1, m2)), [show(m1), resGap(mul(b2, b3), multWrong(b2, b3))], [show(b1), resGap(b2, [{ fr: mul(m1, b1), msg: `Gesucht ist der Faktor: Rechne ${fs(...m1)} : ${fs(...b1)} – mit dem Kehrwert von ${fs(...b1)}.`, detail: { why: "Du hast die beiden bekannten Steine multipliziert. Gesucht ist der Faktor, also die Umkehrung.", tag: "multipliziert statt geteilt", next: `Lass ${fs(...m1)} stehen und multipliziere mit dem Kehrwert von ${fs(...b1)}.` } }]), show(b3)])],
          `Links unten steht ${vt(b1)}, darüber ${vt(m1)}. Welcher Faktor fehlt?`,
          `${ft(b1)} · ${ft(b2)} = ${ft(m1)}; ${vt(b2)} · ${vt(b3)} = ${vt(m2)}; Spitze ${vt(m1)} · ${vt(m2)} = ${vt(top)}`,
        ) }],
      };
    }
    // Stufe 3: Spitze 1
    if (rng() < 0.4) {
      // Variante: mittlerer unterer Stein gesucht, rechter unterer gegeben
      const c3 = red(inv(mul(b1, b2, b2)));
      const prod = mul(b1, b2);
      if (c3[0] > 16 || c3[1] > 16 || same(c3, [1, 1]) || gcd(...prod) > 1 || same(b2, [1, 1])) continue;
      const m2b = red(mul(b2, c3));
      if (isInt(m2b) || isInt(b2)) continue;
      return {
        intro: [rule],
        steps: [{ ...step(
          `Oben soll 1 stehen. Ergänze die fehlenden Steine. ${MIX}`,
          [(() => {
            const mR = resGap(mul(b2, c3), [{ fr: m1, msg: "Welcher Bruch mal " + vt(m1) + " ergibt 1?" }]);
            const mid = resGap(b2, [{ fr: mul(m1, b1), msg: `Gesucht ist der Faktor: Rechne ${fs(...m1)} : ${fs(...b1)} – mit dem Kehrwert von ${fs(...b1)}.`, detail: { why: "Du hast die beiden bekannten Steine multipliziert. Gesucht ist der Faktor, also die Umkehrung.", tag: "multipliziert statt geteilt", next: `Lass ${fs(...m1)} stehen und multipliziere mit dem Kehrwert von ${fs(...b1)}.` } }]);
            return rng() < 0.5 ? wall("1", [show(m1), mR], [show(b1), mid, show(c3)]) : wall("1", [mR, show(m1)], [show(c3), mid, show(b1)]);
          })()],
          `Welcher Bruch mal ${fs(...b1)} ergibt ${fs(...m1)}? Und welcher Bruch mal ${vt(m1)} ergibt 1?`,
          `${fs(...b1)} · ${fs(...b2)} = ${fs(...m1)}; ${fs(...b2)} · ${vt(c3)} = ${vt(m2b)}; ${vt(m1)} · ${vt(m2b)} = 1`,
        ) }],
      };
    }
    const target = red(inv(m1)); // m2 muss der Kehrwert von m1 sein
    if (target[0] % b2[0] !== 0 || target[1] % b2[1] !== 0) continue;
    const x: Fr = [target[0] / b2[0], target[1] / b2[1]];
    if (!same(red(x), x) || x[0] > 30 || x[1] > 30 || same(x, [1, 1]) || isInt(x) || isInt(target) || isInt(m1)) continue;
    const mirror = rng() < 0.5;
    const midL = resGap(mul(b1, b2), multWrong(b1, b2));
    const midR = resGap(target, [{ fr: m1, msg: "Welcher Bruch mal den anderen Stein der Mitte ergibt 1?" }]);
    return {
      intro: [rule],
      steps: [{ ...step(
        `Oben soll 1 stehen. Ergänze die fehlenden Steine. ${MIX}`,
        [mirror ? wall("1", [midR, midL], [resGap(x), show(b2), show(b1)]) : wall("1", [midL, midR], [show(b1), show(b2), resGap(x)])],
        "Rechne 1 Stein der Mitte aus. Welcher Bruch ergibt mit ihm malgenommen 1?",
        `${vt(b1)} · ${vt(b2)} = ${vt(m1)}; ${vt(m1)} · ${vt(target)} = 1; ${vt(b2)} · ${vt(x)} = ${vt(target)}`,
      ), hintRetry: mirror
        ? `Der rechte Mittelstein ist ${vt(b1)} · ${vt(b2)}. Den linken bekommst du durch Umdrehen.`
        : `Der linke Mittelstein ist ${vt(b1)} · ${vt(b2)}. Den rechten bekommst du durch Umdrehen.` }],
    };
  }
  return mauer(level, rng);
}

// bruch-mult-veraenderung --------------------------------------------------------

const CHANGE = ["doppelt so groß", "dreimal so groß", "viermal so groß", "halb so groß", "ein Drittel so groß", "ein Viertel so groß", "gleich groß"];

/** Faktor, um den sich das Ergebnis ändert, je Eintrag in CHANGE */
const CHANGE_FACTOR = [2, 3, 4, 1 / 2, 1 / 3, 1 / 4, 1];

/** gezielte Rückmeldungen zur Veränderung eines Produkts (nennen die richtige Wahl nicht) */
function changeMistakes(answer: number): { option: number; message: string; next: string }[] {
  const f = CHANGE_FACTOR[answer];
  const next = "Gehe jede Änderung einzeln durch: Zähler mal k → Ergebnis k-mal so groß. Nenner mal k → Ergebnis nur ein k-tel so groß.";
  return CHANGE.map((_, option) => option).filter((option) => option !== answer).map((option) => {
    const g = CHANGE_FACTOR[option];
    let message: string;
    if (f === 1) message = "Die Änderungen heben sich auf: Was ein Zähler größer macht, macht ein Nenner wieder kleiner.";
    else if (g === 1) message = "Hier heben sich die Änderungen nicht auf. Wurde im Zähler und im Nenner wirklich mit derselben Zahl multipliziert?";
    else if (f > 1 && g < 1) message = "Ein größerer Zähler bedeutet mehr Teile – das Ergebnis wird größer, nicht kleiner.";
    else if (f < 1 && g > 1) message = "Ein größerer Nenner bedeutet kleinere Teile – das Ergebnis wird kleiner, nicht größer.";
    else message = "Die Richtung stimmt, aber nicht der Faktor. Mit welcher Zahl wurde multipliziert – und wurde vielleicht zweimal verändert?";
    return { option, message, next };
  });
}

function veraenderung(level: Level, rng: Rng): Draft {
  type Row = { x: Fr; y: Fr; x2: Fr; y2: Fr; answer: number; why: string };
  const rows: Row[] = [];
  const keys = new Set<string>();
  for (let guard = 0; guard < 500 && rows.length < 3; guard++) {
    const x = properFr(rng, [3, 4, 5, 6, 7, 8, 9]);
    const y = properFr(rng, [3, 4, 5, 6, 7, 8, 9]);
    const first = rng() < 0.5;
    let row: Row;
    if (level === 1) {
      const k = pick(rng, [2, 3, 4]);
      const ans = k === 2 ? 0 : k === 3 ? 1 : 2;
      row = first
        ? { x, y, x2: [x[0] * k, x[1]], y2: y, answer: ans, why: `Zähler des ersten Faktors mal ${k} → Ergebnis ${k}-mal so groß` }
        : { x, y, x2: x, y2: [y[0] * k, y[1]], answer: ans, why: `Zähler des zweiten Faktors mal ${k} → Ergebnis ${k}-mal so groß` };
    } else if (level === 2) {
      const kind = randInt(rng, 0, 3);
      const k = pick(rng, [2, 2, 3]);
      if (kind === 0) row = { x, y, x2: [x[0], x[1] * k], y2: y, answer: k === 2 ? 3 : 4, why: `Nenner mal ${k} → Ergebnis ${k === 2 ? "halb" : "ein Drittel"} so groß` };
      else if (kind === 1) row = { x, y, x2: x, y2: [y[0], y[1] * k], answer: k === 2 ? 3 : 4, why: `Nenner mal ${k} → Ergebnis ${k === 2 ? "halb" : "ein Drittel"} so groß` };
      else if (kind === 2) row = { x, y, x2: [x[0] * 2, x[1]], y2: y, answer: 0, why: "Zähler mal 2 → doppelt so groß" };
      else row = { x, y, x2: [x[0] * 2, x[1] * 2], y2: y, answer: 6, why: "Zähler und Nenner mal 2 → erweitert, gleich groß" };
    } else {
      const kind = randInt(rng, 0, 4);
      if (kind === 0) row = { x, y, x2: [x[0] * 2, x[1]], y2: [y[0], y[1] * 2], answer: 6, why: "Zähler mal 2 und Nenner mal 2 → gleich groß" };
      else if (kind === 1) row = { x, y, x2: [x[0] * 2, x[1]], y2: [y[0] * 2, y[1]], answer: 2, why: "beide Zähler mal 2 → viermal so groß" };
      else if (kind === 2) row = { x, y, x2: [x[0], x[1] * 2], y2: [y[0], y[1] * 2], answer: 5, why: "beide Nenner mal 2 → ein Viertel so groß" };
      else if (kind === 3) row = { x, y, x2: [x[0] * 4, x[1]], y2: [y[0], y[1] * 2], answer: 0, why: "Zähler mal 4, Nenner mal 2 → doppelt so groß" };
      else row = { x, y, x2: [x[0], x[1] * 2], y2: [y[0] * 2, y[1] * 2], answer: 3, why: "Nenner mal 2, der andere Faktor nur erweitert → halb so groß" };
    }
    const key = `${row.x}|${row.y}|${row.answer}`;
    if (keys.has(key) || rows.some((r) => r.answer === row.answer) && rows.length < 2 && level > 1) continue;
    keys.add(key);
    rows.push(row);
  }
  return {
    steps: [step(
      "Wie verändert sich das Ergebnis? Rechne nicht aus.",
      [{
        t: "table",
        head: [["Aufgabe"], ["veränderte Aufgabe"], ["Das Ergebnis ist …"]],
        rows: rows.map((r): Inline[][] => [[F(...r.x), " · ", F(...r.y)], [F(...r.x2), " · ", F(...r.y2)], [{ ...sel(CHANGE, r.answer), mistakes: changeMistakes(r.answer) }]]),
      }],
      level === 1
        ? (rows[0].x2[0] !== rows[0].x[0]
          ? `Vergleiche ${fs(...rows[0].x)} mit ${fs(...rows[0].x2)}: Um welchen Faktor wurde der Zähler größer?`
          : `Vergleiche ${fs(...rows[0].y)} mit ${fs(...rows[0].y2)}: Um welchen Faktor wurde der Zähler größer?`)
        : `Vergleiche die Zahlen: ${[
          rows[0].x[0] !== rows[0].x2[0] || rows[0].x[1] !== rows[0].x2[1] ? `${fs(...rows[0].x)} wird zu ${fs(...rows[0].x2)}` : "",
          rows[0].y[0] !== rows[0].y2[0] || rows[0].y[1] !== rows[0].y2[1] ? `${fs(...rows[0].y)} wird zu ${fs(...rows[0].y2)}` : "",
        ].filter(Boolean).join(", ")}. Was ändert sich?`,
      rows.map((r) => r.why).join("; "),
    )],
  };
}

// bruch-mult-fehler ---------------------------------------------------------------

/** Einfachauswahl mit je einer gezielten Rückmeldung pro falscher Option (msgs[i] gehört zu options[i]) */
function optChoice(options: string[], answer: number, msgs: string[]): Content {
  return { t: "choice", options, answer: [answer], mistakes: msgs.map((message, option) => ({ option, message })).filter((item) => item.option !== answer && item.message) };
}

/** Korrektur-Schritt: immer vorhanden, aber nur nach einer „falsch“-Diagnose in Schritt 1 gezeigt (Option 0 = „richtig“) */
const whenWrong = (s: ReturnType<typeof step>) => ({ ...s, showIf: { step: 0, equals: [1, 2, 3] } });

function multFehler(level: Level, rng: Rng): Draft {
  const who = kid(rng);
  const correctCase = rng() < 0.4; // Richtig-Quote 35–50 %
  if (level === 1) {
    const OPT = ["Die Rechnung ist richtig.", "Das Ergebnis ist nicht vollständig gekürzt.", "Die Nenner wurden addiert statt multipliziert.", "Es wurde über Kreuz multipliziert."];
    for (let guard = 0; guard < 500; guard++) {
      const x = properFr(rng, [3, 4, 5, 6, 7, 8, 9, 10]);
      const y = properFr(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12]);
      const raw = mul(x, y);
      const g = gcd(...raw);
      const res = red(raw);
      const parts = divisorsAbove1(g).filter((t) => t < g);
      if (!parts.length) continue;
      const t = pick(rng, parts);
      const r = rng();
      const kind = correctCase ? 0 : r < 0.4 ? 1 : r < 0.7 ? 2 : 3;
      let line: Content;
      let why: string;
      let shown: Fr;
      if (kind === 0) {
        shown = res;
        line = text(`${who.name} rechnet: `, F(...x), " · ", F(...y), " = ", F(...raw), " = ", F(...res));
        why = `Richtig: ${fs(...raw)} = ${fs(...res)}, vollständig gekürzt.`;
      } else if (kind === 1) {
        shown = [raw[0] / t, raw[1] / t];
        line = text(`${who.name} rechnet: `, F(...x), " · ", F(...y), " = ", F(...raw), " = ", F(...shown));
        why = `${fs(...shown)} kann man noch mit ${g / t} kürzen.`;
      } else if (kind === 2) {
        shown = [raw[0], x[1] + y[1]];
        if (shown[0] >= shown[1] || gcd(...shown) > 1) continue;
        line = text(`${who.name} rechnet: `, F(...x), " · ", F(...y), " = ", F(...shown));
        why = `Im Nenner steht ${x[1]} + ${y[1]}. Richtig ist ${x[1]} · ${y[1]}.`;
      } else {
        shown = [x[0] * y[1], x[1] * y[0]];
        if (gcd(...shown) > 1) continue; // sonst träfe auch „nicht vollständig gekürzt“ zu
        line = text(`${who.name} rechnet: `, F(...x), " · ", F(...y), " = ", F(...shown));
        why = `Gerechnet wurde ${x[0]} · ${y[1]} und ${x[1]} · ${y[0]}. Richtig ist Zähler mal Zähler, Nenner mal Nenner.`;
      }
      const steps = [step("Prüfe die Rechnung. Was stimmt?", [line, optChoice(OPT, kind, [
        `Rechne selbst nach: Zähler mal Zähler, Nenner mal Nenner, dann kürzen. Ist das Ergebnis von ${who.name} wirklich fertig und richtig?`,
        `${fs(...shown)} lässt sich nicht weiter kürzen: ${shown[0]} und ${shown[1]} haben keinen gemeinsamen Teiler.`,
        `Die Summe der Nenner wäre ${x[1]} + ${y[1]} = ${x[1] + y[1]}. Prüfe, was im Nenner wirklich steht.`,
        `Über Kreuz hieße ${x[0]} · ${y[1]} und ${x[1]} · ${y[0]}. Prüfe, was im Zähler und Nenner wirklich steht.`,
      ])], `Rechne ${fs(...x)} · ${fs(...y)} selbst und vergleiche mit ${who.name}s Ergebnis.`, why)];
      steps.push(whenWrong({ ...step("Wie lautet das richtige Ergebnis? Kürze vollständig.", [text(F(...x), " · ", F(...y), " = ", resGap(raw, [{ fr: shown, msg: `Das ist das Ergebnis von ${who.name} – genau das stimmt nicht.` }]))], `Multipliziere ${x[0]} · ${y[0]} und ${x[1]} · ${y[1]}. Was kürzt du danach?`, `${fs(...x)} · ${fs(...y)} = ${fs(...raw)} = ${fs(...res)} (gekürzt mit ${g})`), hintRetry: `Zähler: ${x[0]} · ${y[0]} = ${raw[0]}. Nenner: ${x[1]} · ${y[1]} = ${raw[1]}, dann kürzt du noch.` }));
      return { steps };
    }
  }
  if (level === 2) {
    const OPT = ["Die Rechnung ist richtig.", "Es wurde Zähler gegen Zähler gekürzt.", "Es wurde nur im Zähler gekürzt, der Nenner wurde vergessen.", "Die Nenner wurden addiert statt multipliziert."];
    const kind = correctCase ? 0 : randInt(rng, 1, 2); // einmal festlegen, damit beide Fehlerbilder gleich oft vorkommen
    for (let guard = 0; guard < 2000; guard++) {
      const x = properFr(rng, [3, 4, 5, 6, 7, 8, 9, 10, 11]);
      const y = properFr(rng, [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
      const raw = mul(x, y);
      const res = red(raw);
      let x2: Fr, y2: Fr, why: string;
      if (kind === 1) {
        const g = gcd(x[0], y[0]);
        if (g < 2) continue;
        x2 = [x[0] / g, x[1]]; y2 = [y[0] / g, y[1]];
        why = `Die Zähler ${x[0]} und ${y[0]} wurden gegeneinander gekürzt. Kürzen darf man nur einen Zähler mit einem Nenner.`;
      } else if (kind === 2) {
        const g = gcd(x[0], y[1]);
        if (g < 2) continue;
        x2 = [x[0] / g, x[1]]; y2 = y;
        why = `Der Zähler ${x[0]} wurde durch ${g} geteilt, der Nenner ${y[1]} des anderen Bruchs aber nicht.`;
      } else {
        const g1 = gcd(x[0], y[1]);
        const g2 = gcd(y[0], x[1]);
        if (g1 * g2 < 2) continue;
        x2 = [x[0] / g1, x[1] / g2]; y2 = [y[0] / g2, y[1] / g1];
        why = "Über Kreuz gekürzt und richtig multipliziert.";
      }
      const shown = mul(x2, y2);
      if (kind > 0 && same(shown, res)) continue;
      const line = text(`${who.name} rechnet: `, F(...x), " · ", F(...y), " = ", F(...x2), " · ", F(...y2), " = ", F(...shown));
      const steps = [step("Prüfe die Rechnung. Was stimmt?", [line, optChoice(OPT, kind, [
        `Rechne ohne Kürzen nach: ${fs(...x)} · ${fs(...y)} = ${fs(...raw)}. Hat das Ergebnis von ${who.name} denselben Wert?`,
        "Zähler gegen Zähler hieße: beide Zähler durch dieselbe Zahl geteilt. Schau, welche Zahlen wirklich geteilt wurden.",
        "Schau, ob zu jedem geteilten Zähler auch ein Nenner durch dieselbe Zahl geteilt wurde.",
        "Die Nenner wurden hier nicht addiert. Schau dir an, was beim Kürzen passiert ist.",
      ])], `Prüfe an ${fs(...x)} · ${fs(...y)}, welche Zahlen geteilt wurden. Wurde auch ein Nenner geteilt?`, why)];
      steps.push(whenWrong({ ...step("Wie lautet das richtige Ergebnis?", [text(F(...x), " · ", F(...y), " = ", resGap(raw, [{ fr: shown, msg: `Das ist das Ergebnis von ${who.name} – genau das stimmt nicht.` }]))], `Kürze in ${fs(...x)} · ${fs(...y)} nur Zähler gegen Nenner. Welche Zahl passt?`, cancelWay([x, y])), hintRetry: same(raw, res)
        ? `Nimm die Zähler ${x[0]} · ${y[0]} und die Nenner ${x[1]} · ${y[1]}.`
        : `Zähler: ${x[0]} · ${y[0]} = ${raw[0]}. Nenner: ${x[1]} · ${y[1]} = ${raw[1]}, dann kürzt du noch.` }));
      return { steps };
    }
  }
  const OPT = ["Die Rechnung ist richtig.", "Ganze und Bruchteile wurden getrennt multipliziert.", "Nur die Ganzen wurden multipliziert.", "Das Ergebnis ist nicht vollständig gekürzt."];
  for (let guard = 0; guard < 800; guard++) {
    const n1 = randInt(rng, 2, 5);
    const r1 = pickCoprime(rng, n1, 1, n1 - 1);
    const w1 = randInt(rng, 1, 3);
    const A = mixedFr(w1, r1, n1);
    const kind = correctCase ? 0 : randInt(rng, 1, 2);
    if (kind === 2 || (kind === 0 && rng() < 0.5)) {
      const k = randInt(rng, 2, 4);
      const raw = mul(A, [k, 1]);
      const shown: Fr = kind === 2 ? mixedFr(w1 * k, r1, n1) : red(raw);
      if (isInt(raw)) continue;
      if (kind === 0 && isInt(raw)) continue;
      const line = text(`${who.name} rechnet: `, F(r1, n1, w1), ` · ${k} = `, show(shown));
      const steps = [step("Prüfe die Rechnung. Was stimmt?", [line, optChoice(OPT, kind, [
        `Wandle ${w1} ${fs(r1, n1)} in einen unechten Bruch um und rechne nach – kommt dasselbe heraus?`,
        `Mit der ganzen Zahl ${k} darfst du Ganze und Bruchteil getrennt multiplizieren. Schau, ob wirklich beide Teile mal ${k} genommen wurden.`,
        `Schau, ob nur die Ganzen mit ${k} multipliziert wurden oder auch der Bruchteil ${fs(r1, n1)}.`,
        "Der Bruchteil im Ergebnis lässt sich nicht weiter kürzen.",
      ])], `Wandle ${ms3(w1, r1, n1)} in einen unechten Bruch um und vergleiche mit ${who.name}s Ergebnis.`, kind === 2 ? `Der Bruchteil ${fs(r1, n1)} muss auch mal ${k} genommen werden.` : `${fs(...A)} · ${k} = ${ft(raw)} = ${vt(raw)} – richtig.`)];
      steps.push(whenWrong({ ...step("Wie lautet das richtige Ergebnis?", [text(F(r1, n1, w1), ` · ${k} = `, resGap(raw, [{ fr: shown, msg: `Das ist das Ergebnis von ${who.name} – genau das stimmt nicht.` }]))], `Wandle ${ms3(w1, r1, n1)} zuerst um. Welche Ganzen stecken im Ergebnis?`, `${fs(...A)} · ${k} = ${ft(raw)} = ${vt(raw)}`), hintRetry: `Rechne ${w1} · ${n1} und zähle ${r1} dazu. Das ist der Zähler des unechten Bruchs.` }));
      return { steps };
    }
    const n2 = randInt(rng, 2, 5);
    const r2 = pickCoprime(rng, n2, 1, n2 - 1);
    const w2 = randInt(rng, 1, 3);
    const B = mixedFr(w2, r2, n2);
    const raw = mul(A, B);
    const wrongFr = add([w1 * w2, 1], [r1 * r2, n1 * n2]);
    const shown: Fr = kind === 1 ? wrongFr : red(raw);
    if (isInt(raw)) continue;
    if (kind === 0 && isInt(raw)) continue;
    const line = text(`${who.name} rechnet: `, F(r1, n1, w1), " · ", F(r2, n2, w2), " = ", show(red(shown)));
    const steps = [step("Prüfe die Rechnung. Was stimmt?", [line, optChoice(OPT, kind, [
        "Wandle beide gemischten Zahlen in unechte Brüche um und rechne nach – kommt dasselbe heraus?",
        `Getrennt gerechnet hieße: ${w1} · ${w2} und ${fs(r1, n1)} · ${fs(r2, n2)} einzeln. Vergleiche mit dem Ergebnis.`,
        `Nur die Ganzen hieße: ${w1} · ${w2} und der Bruchteil bleibt unverändert. Vergleiche mit dem Ergebnis.`,
        "Der Bruchteil im Ergebnis lässt sich nicht weiter kürzen.",
      ])], `Wandle ${ms3(w1, r1, n1)} und ${ms3(w2, r2, n2)} um und vergleiche mit ${who.name}s Rechnung.`, kind === 1 ? `${w1} · ${w2} und ${fs(r1, n1)} · ${fs(r2, n2)} getrennt gerechnet – das ist falsch.` : `${fs(...A)} · ${fs(...B)} = ${ft(raw)} = ${vt(raw)} – richtig.`)];
    steps.push(whenWrong({ ...step("Wie lautet das richtige Ergebnis?", [text(F(r1, n1, w1), " · ", F(r2, n2, w2), " = ", resGap(raw, [{ fr: shown, msg: MSG.separate }]))], `Wandle ${ms3(w1, r1, n1)} und ${ms3(w2, r2, n2)} zuerst um. Welche Ganzen stecken im Ergebnis?`, `${fs(...A)} · ${fs(...B)} = ${ft(raw)} = ${vt(raw)}`), hintRetry: `Wandle beide in unechte Brüche um: ${ms3(w1, r1, n1)} = ${fs(...A)} und ${ms3(w2, r2, n2)} = ${fs(...B)}.` }));
    return { steps };
  }
  return multFehler(2, rng);
}

// bruch-mult-sachaufgaben ------------------------------------------------------------

interface AvACtx { ctx: string; line: (x: Inline, y: Inline, nm: string) => Inline[]; q: string; totals?: number[]; count?: (t: number) => Inline[]; countQ?: string; unit?: string }
const AVA_CTX: AvACtx[] = [
  { ctx: "haustier", line: (x, y) => ["", x, " der Kinder in der 6b haben ein Haustier. ", y, " davon haben einen Hund."], q: "Welcher Anteil der Klasse hat einen Hund?", totals: [24, 25, 27, 28, 30, 32], count: (t) => [`Die 6b hat ${t} Kinder.`], countQ: "Wie viele Kinder haben einen Hund?", unit: "Kinder" },
  { ctx: "schulgarten", line: (x, y) => ["", x, " des Schulgartens sind Gemüsebeete. Auf ", y, " davon wachsen Möhren."], q: "Welcher Anteil des Gartens ist Möhrenbeet?", totals: [60, 72, 80, 90, 120, 144], count: (t) => [`Der Garten ist ${t} m² groß.`], countQ: "Wie viele Quadratmeter sind das?", unit: "m²" },
  { ctx: "bibliothek", line: (x, y) => ["", x, " der Bücher in der Schulbibliothek sind Romane. ", y, " der Romane sind Krimis."], q: "Wie groß ist der Anteil der Krimis an allen Büchern?", totals: [600, 720, 800, 900, 960, 1200], count: (t) => [`Die Bibliothek hat ${t} Bücher.`], countQ: "Wie viele Krimis sind das?", unit: "Bücher" },
  { ctx: "sportverein", line: (x, y) => ["", x, " der Mitglieder im Sportverein spielen Fußball. ", y, " davon sind Mädchen."], q: "Wie groß ist der Anteil der Fußball spielenden Mädchen an allen Mitgliedern?", totals: [120, 180, 240, 300, 360], count: (t) => [`Der Verein hat ${t} Mitglieder.`], countQ: "Wie viele Mädchen spielen Fußball?", unit: "Mädchen" },
  { ctx: "stadtwald", line: (x, y) => ["", x, " der Bäume im Stadtwald sind Laubbäume. ", y, " der Laubbäume sind Buchen."], q: "Wie groß ist der Anteil der Buchen an allen Bäumen?", totals: [1200, 1800, 2400, 3600], count: (t) => [`Im Stadtwald stehen ${t} Bäume.`], countQ: "Wie viele Buchen sind das?", unit: "Buchen" },
  { ctx: "taschengeld", line: (x, y, nm) => [`${nm} spart `, x, " des Taschengeldes. ", y, " davon sind für ein neues Buch."], q: "Welcher Anteil des Taschengeldes ist für das Buch?", totals: [20, 24, 30, 36, 40, 60], count: (t) => [`Es gibt ${t} € Taschengeld im Monat.`], countQ: "Wie viel Euro sind für das Buch?", unit: "€" },
  { ctx: "instrument", line: (x, y) => ["Bei einer Umfrage in Jahrgang 6 sagen ", x, " der Kinder, dass sie ein Instrument spielen. ", y, " davon spielen Klavier."], q: "Welcher Anteil aller Befragten spielt Klavier?", totals: [60, 72, 90, 96, 120], count: (t) => [`Befragt wurden ${t} Kinder.`], countQ: "Wie viele Kinder spielen Klavier?", unit: "Kinder" },
  { ctx: "blechkuchen", line: (x, y) => ["", x, " des Blechkuchens ist mit Kirschen belegt. ", y, " davon sind schon verkauft."], q: "Welcher Anteil des ganzen Blechs ist verkaufter Kirschkuchen?", totals: [24, 30, 36, 40, 48], count: (t) => [`Der Kuchen wird in ${t} Stücke geschnitten.`], countQ: "Wie viele Kirschstücke sind verkauft?", unit: "Stücke" },
];

function multSach(level: Level, rng: Rng): Draft {
  const who = kid(rng);
  if (level < 3) {
    for (let guard = 0; guard < 800; guard++) {
      const c = pick(rng, AVA_CTX);
      const x = properFr(rng, [2, 3, 4, 5, 6]);
      const y = properFr(rng, [2, 3, 4, 5]);
      const raw = mul(x, y);
      if (level === 1) {
        return {
          context: "anteil-vom-anteil: " + c.ctx,
          intro: [text(...c.line(F(...x), F(...y), who.name))],
          steps: [{ ...step(c.q, [text(resGap(raw, multWrong(x, y)))], `„davon“ heißt: ${fs(...y)} von ${fs(...x)}. Was rechnest du mit den beiden Brüchen?`, `${fs(...y)} von ${fs(...x)} = ${fs(...y)} · ${fs(...x)} = ${vt(raw)}`), hintRetry: `Zähler mal Zähler: ${x[0]} · ${y[0]}. Nenner mal Nenner: ${x[1]} · ${y[1]}.` }],
        };
      }
      const t = pick(rng, c.totals!);
      const res = red(raw);
      const cnt = (t * res[0]) / res[1];
      if (!Number.isInteger(cnt) || !Number.isInteger((t * x[0]) / x[1])) continue;
      return {
        context: "anteil-anzahl: " + c.ctx,
        intro: [text(...c.line(F(...x), F(...y), who.name), " ", ...c.count!(t))],
        steps: [
          { ...step(c.q, [text(resGap(raw, multWrong(x, y)))], `Bei ${fs(...x)} und ${fs(...y)}: Wie groß ist der Anteil vom Anteil?`, `${fs(...y)} · ${fs(...x)} = ${vt(raw)}`), hintRetry: `Multipliziere Zähler mit Zähler: ${x[0]} · ${y[0]}. Die Nenner kommen ins Ergebnis auch mit: ${x[1]} · ${y[1]}.` },
          { ...step(c.countQ!, [text(num(cnt, { unit: c.unit, mistakes: [mistake((t * x[0]) / x[1], `Das ist erst ${fs(...x)} von ${t}. Gesucht ist ${fs(...y)} davon.`), mistake(t * res[0], "Du hast nur mit dem Zähler multipliziert. Teile noch durch den Nenner.")] }))], `Multipliziere ${t} ${c.unit} mit ${vt(res)}. Wie viel ist das?`, `${t} : ${res[1]} · ${res[0]} = ${cnt}`), hintRetry: res[0] === 1
            ? undefined
            : `Nimm ${vt(res)} von ${t}: ${t} : ${res[1]} = ${t / res[1]}. Nimm das dann mit ${res[0]} mal.` },
        ],
      };
    }
  }
  const SPLITS: Fr[][] = [[[1, 2], [1, 3], [1, 6]], [[1, 2], [1, 4], [1, 4]], [[2, 3], [1, 6], [1, 6]], [[1, 3], [1, 3], [1, 3]], [[1, 2], [3, 10], [1, 5]]];
  const L3: { ctx: string; unit: string; totals: number[]; first: string; names: string[]; line: (T: number, x: Inline) => Inline[] }[] = [
    { ctx: "schulgarten", unit: "m²", totals: [60, 72, 90, 120, 144, 180], first: "Rasen", names: ["Gemüse", "Blumen", "Kräuter"], line: (T, x) => [`Der Schulgarten ist ${T} m² groß. `, x, " davon ist Rasen. Der Rest wird aufgeteilt:"] },
    { ctx: "spielplatz", unit: "m²", totals: [120, 180, 240, 360], first: "Sandkasten", names: ["Rasen", "Klettergerüst", "Wege"], line: (T, x) => [`Ein neuer Spielplatz ist ${T} m² groß. `, x, " der Fläche wird Sandkasten. Der Rest wird aufgeteilt:"] },
    { ctx: "taschengeld", unit: "€", totals: [24, 36, 48, 60, 72], first: "Sparen", names: ["Kino", "Süßigkeiten", "Zeitschriften"], line: (T, x) => [`Lina bekommt ${T} € Taschengeld. Sie spart `, x, ". Den Rest teilt sie auf:"] },
    { ctx: "gemeinschaftsgarten", unit: "m²", totals: [240, 360, 480, 720], first: "Spielwiese", names: ["Gemüsebeete", "Obststräucher", "Blumenwiese"], line: (T, x) => [`Ein Gemeinschaftsgarten ist ${T} m² groß. `, x, " davon ist Spielwiese. Der Rest wird aufgeteilt:"] },
    { ctx: "ferienzeit", unit: "Tage", totals: [24, 36, 42, 48], first: "Urlaub", names: ["Ferienlager", "Oma", "zu Hause"], line: (T, x) => [`Die Sommerferien dauern ${T} Tage. `, x, " davon ist die Familie im Urlaub. Den Rest verbringt Karim so:"] },
    { ctx: "klassenkasse", unit: "€", totals: [120, 180, 240, 360], first: "Klassenfahrt", names: ["Ausflug", "Bastelmaterial", "Abschlussfest"], line: (T, x) => [`In der Klassenkasse sind ${T} €. `, x, " ist für die Klassenfahrt. Den Rest teilt die Klasse auf:"] },
  ];
  for (let guard = 0; guard < 800; guard++) {
    const c = pick(rng, L3);
    const T = pick(rng, c.totals);
    const x: Fr = pick(rng, [[1, 4], [1, 3], [1, 5], [1, 6], [2, 5], [1, 2]] as Fr[]);
    const split = pick(rng, SPLITS);
    const rest = red(sub([1, 1], x));
    const shares = split.map((s) => red(mul(s, rest)));
    const amounts = shares.map((s) => (T * s[0]) / s[1]);
    if (!amounts.every(Number.isInteger) || !Number.isInteger((T * rest[0]) / rest[1])) continue;
    const splitText: Inline[] = [];
    split.forEach((s, i) => splitText.push(...(i ? [i === split.length - 1 ? " und " : ", "] : []), F(...s), ` ${c.names[i]}`));
    return {
      context: "rest-aufteilen: " + c.ctx,
      intro: [text(...c.line(T, F(...x))), text(...splitText, ".")],
      steps: [
        step("Welcher Anteil ist der Rest?", [text(resGap(sub([1, 1], x), [{ fr: x, msg: `Das ist der Anteil für ${c.first} – gesucht ist der Rest.` }]))], `Das Ganze ist 1. Wie viel bleibt, wenn ${fs(...x)} wegfällt?`, `1 − ${fs(...x)} = ${fs(...rest)}`),
        step(
          "Welcher Anteil vom Ganzen ist das jeweils – und wie viel?",
          [{
            t: "table",
            head: [[""], ["Anteil vom Ganzen"], [c.unit === "Tage" ? "Tage" : `in ${c.unit}`]],
            rows: split.map((s, i): Inline[][] => [[c.names[i]], [resGap(mul(s, rest), [{ fr: s, msg: `Das ist der Anteil vom Rest. Gesucht ist der Anteil vom Ganzen: ${fs(...s)} von ${fs(...rest)}.` }])], [num(amounts[i], { unit: c.unit, mistakes: [mistake((T * s[0]) / s[1], `Das ist ${fs(...s)} vom Ganzen. Es geht aber um ${fs(...s)} vom Rest.`)] })]]),
          }],
          `Multipliziere jeden Anteil mit dem Rest aus Schritt 1. Wie viel von ${T} ${c.unit} sind das?`,
          split.map((s, i) => `${c.names[i]}: ${fs(...s)} · ${fs(...rest)} = ${vt(shares[i])}, ${amounts[i]} ${c.unit}`).join("; "),
        ),
      ],
    };
  }
  return multSach(2, rng);
}

// ===========================================================================
// 4.4 Brüche dividieren
// ===========================================================================

/** typische Fehlergebnisse beim Dividieren x : y */
function divWrongFr(x: Fr, y: Fr): Wrong[] {
  return [
    { fr: mul(inv(x), y), msg: MSG.kehrFirst },
    { fr: mul(x, y), msg: MSG.kehrForgot },
  ];
}

// bruch-kehrwert ------------------------------------------------------------------

function kehrwert(level: Level, rng: Rng): Draft {
  type Row = { shown: Inline; value: Fr; expl: string; key: string };
  const rows: Row[] = [];
  const keys = new Set<string>();
  const want = level === 3 ? 2 : 4;
  for (let guard = 0; guard < 500 && rows.length < want; guard++) {
    let row: Row;
    if (level === 1) {
      const x = properFr(rng, [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 20]);
      if (x[0] === 1) continue;
      row = { shown: F(...x), value: x, expl: `${fs(...x)} → ${ft([x[1], x[0]])}`, key: fs(...x) };
    } else if (level === 2) {
      if (rows.length % 2 === 0) {
        const k = randInt(rng, 2, 25);
        row = { shown: String(k), value: [k, 1], expl: `${k} = ${k}/1 → ${fs(1, k)}`, key: String(k) };
      } else {
        const d = randInt(rng, 2, 9);
        const n = pick(rng, range(d + 1, 3 * d).filter((v) => coprime(v, d)));
        row = { shown: F(n, d), value: [n, d], expl: `${fs(n, d)} → ${fs(d, n)}`, key: fs(n, d) };
      }
    } else {
      const d = randInt(rng, 2, 8);
      const r = pickCoprime(rng, d, 1, d - 1);
      const w = randInt(rng, 1, 4);
      const x = mixedFr(w, r, d);
      row = { shown: F(r, d, w), value: x, expl: `${w} ${fs(r, d)} = ${fs(...x)} → ${ft([x[1], x[0]])}`, key: fs(...x) };
    }
    if (keys.has(row.key)) continue;
    keys.add(row.key);
    rows.push(row);
  }
  const unchanged = (value: number, row: number): Mistake => ({
    ...mistake(value, "Du hast den Bruch unverändert gelassen – vertausche Zähler und Nenner."),
    why: "Der Kehrwert ist nicht der Bruch selbst: Zähler und Nenner müssen ihre Plätze tauschen.",
    tag: "unverändert",
    next: "Vertausche Zähler und Nenner – ganze Zahlen schreibst du über den Nenner 1.",
    row,
  });
  const mixedStuck = (value: number, row: number): Mistake => ({
    ...mistake(value, "Wandle die gemischte Zahl zuerst in einen unechten Bruch um."),
    why: "Bei einer gemischten Zahl kann man Zähler und Nenner nicht direkt vertauschen – schreibe sie zuerst als unechten Bruch.",
    tag: "gemischt geblieben",
    next: "Ganze mal Nenner plus Zähler, dann Zähler und Nenner vertauschen.",
    row,
  });
  const gapFor = (x: Fr, mixedShown: boolean, row: number): Inline => {
    const [n, d] = x;
    const numM = [unchanged(n, row)];
    const denM: Mistake[] = d === 1
      ? [{ ...mistake(1, `${n} = ${n}/1. Vertausche Zähler und Nenner.`), why: "Eine ganze Zahl hat den Nenner 1 – der Kehrwert ist 1 geteilt durch die Zahl.", tag: "Nenner 1 vergessen", next: "Schreibe die Zahl als Bruch mit dem Nenner 1 und vertausche dann.", row }]
      : [unchanged(d, row)];
    if (mixedShown) {
      const r = n % d;
      numM.push(mixedStuck(r, row));
      denM.push(mixedStuck(r, row));
    }
    return F(num(d, { mistakes: numM }), num(n, { mistakes: denM }));
  };
  if (level < 3) {
    return {
      steps: [{ ...step(
        "Gib den Kehrwert an.",
        [{ t: "table", head: [["Zahl"], ["Kehrwert"]], rows: rows.map((r, i): Inline[][] => [[r.shown], [gapFor(r.value, false, i)]]) }],
        level === 1
          ? `Bei ${fs(...rows[0].value)}: Welche Zahl kommt nach oben, welche nach unten?`
          : `Bei ${ft(rows[0].value)}: Wie schreibst du diese Zahl als Bruch?`,
        rows.map((r) => r.expl).join("; ") + "; Warum hat 0 keinen Kehrwert?",
      ), worked: rows.map((r): WorkedLine => ({ title: "Kehrwert", text: r.expl })) }],
    };
  }
  // Stufe 3: gemischte Zahlen + Zahl · ☐ = 1
  const extra: { shown: Inline; value: Fr; expl: string }[] = [];
  for (let guard = 0; guard < 200 && extra.length < 2; guard++) {
    const kind = extra.length;
    if (kind === 0) {
      const x = properFr(rng, [3, 4, 5, 6, 7, 8, 9]);
      if (x[0] === 1) continue;
      extra.push({ shown: F(...x), value: x, expl: `${fs(...x)} · ${ft([x[1], x[0]])} = 1` });
    } else {
      const d = randInt(rng, 2, 6);
      const r = pickCoprime(rng, d, 1, d - 1);
      const w = randInt(rng, 1, 3);
      const x = mixedFr(w, r, d);
      if (rows.some((row) => same(row.value, x))) continue;
      extra.push({ shown: F(r, d, w), value: x, expl: `${w} ${fs(r, d)} · ${ft([x[1], x[0]])} = 1` });
    }
  }
  return {
    steps: [
      { ...step(
        "Gib den Kehrwert an. Wandle vorher in einen unechten Bruch um.",
        [{ t: "table", head: [["Zahl"], ["Kehrwert"]], rows: rows.map((r, i): Inline[][] => [[r.shown], [gapFor(r.value, true, i)]]) }],
        `Wandle ${Math.floor(rows[0].value[0] / rows[0].value[1])} ${fs(rows[0].value[0] % rows[0].value[1], rows[0].value[1])} in einen unechten Bruch um. Womit vertauschst du dann?`,
        rows.map((r) => r.expl).join("; ") + "; Warum hat 0 keinen Kehrwert?",
      ), hintRetry: `Nimm die Ganzen mit dem Nenner mal: ${Math.floor(rows[0].value[0] / rows[0].value[1])} · ${rows[0].value[1]} = ${Math.floor(rows[0].value[0] / rows[0].value[1]) * rows[0].value[1]}. Zähle dann ${rows[0].value[0] % rows[0].value[1]} dazu.`, worked: rows.map((r): WorkedLine => ({ title: "Kehrwert", text: r.expl })) },
      { ...step(
        "Ergänze so, dass das Produkt 1 ist.",
        extra.map((e) => text(e.shown, " · ", gapFor(e.value, e.value[0] > e.value[1], extra.indexOf(e)), " = 1")),
        "Eine Zahl mal ihrem Kehrwert ergibt 1. Welchen Bruch setzt du ein?",
        extra.map((e) => e.expl).join("; "),
      ), worked: extra.map((e): WorkedLine => ({ title: "Ergänzen", text: e.expl })) },
    ],
  };
}

// bruch-div-wie-oft ----------------------------------------------------------------

function wieOft(level: Level, rng: Rng): Draft {
  const u = pick(rng, ["", " l", " kg", " m", " h"]);
  if (level === 1) {
    const k = randInt(rng, 1, 5);
    const n = randInt(rng, 2, 8);
    return {
      steps: [{ ...step(
        "Sieh dir das Bild an und beantworte die Frage.",
        [rowOfWholes(k, n, 1), text("Wie oft passt ", F(1, n), `${u} in ${k}${u}?`), text(num(k * n, { mistakes: [mistake(n, `So oft passt ${fs(1, n)} in ein Ganzes. Es sind aber ${k} Ganze.`), mistake(k + n, "Multipliziere.")] }), "-mal")],
        `Wie oft passt ${fs(1, n)} in ein Ganzes? Und in ${k} Ganze?`,
        `${k} : ${fs(1, n)} = ${k} · ${n} = ${k * n}`,
      ) }],
    };
  }
  if (level === 2) {
    for (let guard = 0; guard < 200; guard++) {
      const n = randInt(rng, 3, 8);
      const m = pickCoprime(rng, n, 2, n - 1);
      const k = randInt(rng, 1, 8);
      if ((k * n) % m !== 0 || k * n > 40 || k > 5 && n > 5) continue;
      return {
        steps: [{ ...step(
          "Sieh dir das Bild an und beantworte die Frage.",
          [rowOfWholes(k, n, m), text("Wie oft passt ", F(m, n), `${u} in ${k}${u}?`), text(num((k * n) / m, { mistakes: [mistake(k * n, `So oft passt ${fs(1, n)} hinein. ${fs(m, n)} ist ${m}-mal so groß.`), mistake(k * m, "Wie viele Teile hat die ganze Strecke?")] }), "-mal")],
          `Wie oft passt ${fs(1, n)} in 1 Ganzes? ${m} solcher Teile ergeben ${fs(m, n)}.`,
          `${k} : ${fs(m, n)} = ${k} · ${fs(n, m)} = ${(k * n) / m}`,
        ), hintRetry: `Zähle zuerst alle Teile: ${n} · ${k} = ${n * k}. Teile sie dann in Stücke zu ${m} Teilen.` }],
      };
    }
  }
  for (let guard = 0; guard < 300; guard++) {
    const kind = rng();
    const cm = kind < 0.35;
    const fracInFrac = kind >= 0.7; // Bruch in Bruch (z. B. 1/6 in 2/3)
    const y: Fr = cm ? pick(rng, [[1, 2], [1, 4], [3, 4], [3, 2]] as Fr[]) : properFr(rng, [2, 3, 4, 5, 6, 8, 10, 12]);
    const q = fracInFrac ? randInt(rng, 2, 8) : randInt(rng, 2, 19);
    const X = red(mul(y, [q, 1]));
    if (isInt(X) || cm && val(X) > 12) continue;
    if (fracInFrac !== val(X) < 1) continue;
    const XShown: Inline = show(X);
    const content: Content[] = [];
    if (cm) content.push(rulerFigure(Math.ceil(val(X)), { den: y[1], total: val(X), piece: val(y) }));
    content.push(cm
      ? text("Wie oft passt ", F(...y), " cm in ", XShown, " cm?")
      : text("Wie oft passt ", F(...y), " in ", XShown, "?"));
    content.push(text(num(q, { mistakes: [mistake(Math.floor(val(X)), "Das sind nur die Ganzen. Wie oft passt das Stück in 1 Ganzes?")] }), "-mal"));
    return {
      steps: [{ ...step(
        cm ? "Wie oft kannst du das Stück abtragen?" : "Beantworte die Frage.",
        content,
        X[1] === y[1]
          ? (X[0] > X[1] ? `Schreibe ${vt(X)} als unechten Bruch. Wie oft passt dann der Zähler von ${fs(...y)} in diesen Zähler?` : `Beide Brüche haben den Nenner ${X[1]}. Wie oft passt der Zähler von ${fs(...y)} in den Zähler von ${fs(...X)}?`)
          : `Mache ${vt(X)} und ${fs(...y)} gleichnamig. Wie oft passt dann der eine Zähler in den anderen?`,
        `${vt(X)} : ${fs(...y)} = ${ft(X)} · ${ft([y[1], y[0]])} = ${q}`,
      ), hintRetry: X[1] === y[1]
        ? `${X[0] > X[1] ? `${vt(X)} = ${fs(...X)}. ` : ""}Rechne ${X[0]} : ${y[0]}.`
        : `${[X[1] === lcm(X[1], y[1]) ? "" : `${vt(X)} = ${fs(X[0] * (lcm(X[1], y[1]) / X[1]), lcm(X[1], y[1]))}`, y[1] === lcm(X[1], y[1]) ? "" : `${fs(...y)} = ${fs(y[0] * (lcm(X[1], y[1]) / y[1]), lcm(X[1], y[1]))}`].filter(Boolean).join(" und ")}. Rechne dann Zähler : Zähler.` }],
    };
  }
  return wieOft(2, rng);
}

// bruch-div ---------------------------------------------------------------------------

function bruchDiv(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const rows: Inline[][] = [];
    const ex: string[] = [];
    const seen = new Set<string>();
    let firstHint = "";
    let firstRetry = "";
    for (let guard = 0; guard < 300 && rows.length < 3; guard++) {
      const k = randInt(rng, 2, 8);
      if (rows.length === 0 || rng() < 0.3) {
        const a = randInt(rng, 2, 9);
        if (seen.has(`${a}:${k}`)) continue;
        seen.add(`${a}:${k}`);
        rows.push([String(a), " : ", F(1, k), " = ", String(a), " · ", num(k, { mistakes: [mistake(1, "Beim Kehrwert werden Zähler und Nenner vertauscht.")] }), " = ", num(a * k, { mistakes: [mistake(a, "Multipliziere mit dem Kehrwert.")] })]);
        ex.push(`${a} : ${fs(1, k)} = ${a} · ${k} = ${a * k}`);
        firstHint ||= `Bei ${a} : ${fs(1, k)}: Welchen Kehrwert hat ${fs(1, k)}?`;
        firstRetry ||= `Der Kehrwert von ${fs(1, k)} ist ${k}. Rechne dann ${a} · ${k}.`;
      } else {
        const x = properFr(rng, [2, 3, 4, 5, 6, 7, 8, 9]);
        if (seen.has(`${x}:${k}`)) continue;
        seen.add(`${x}:${k}`);
        const raw = mul(x, [k, 1]);
        if (isInt(raw)) continue;
        rows.push([F(...x), " : ", F(1, k), " = ", F(...x), " · ", num(k, { mistakes: [mistake(1, "Beim Kehrwert werden Zähler und Nenner vertauscht.")] }), " = ", resGap(raw, divWrongFr(x, [1, k]))]);
        ex.push(`${fs(...x)} : ${fs(1, k)} = ${fs(...x)} · ${k} = ${ft(raw)}${vt(raw) !== ft(raw) ? " = " + vt(raw) : ""}`);
        firstRetry ||= `Der Kehrwert von ${fs(1, k)} ist ${k}. Rechne ${fs(...x)} · ${k}.`;
      }
    }
    return {
      steps: [{ ...step(
        "Dividiere: Multipliziere mit dem Kehrwert. Kürze vollständig.",
        rows.map((r) => text(...r)),
        firstHint || "Multipliziere mit dem Kehrwert von 1/n.",
        ex.join("; "),
      ), hintRetry: firstRetry || undefined }],
    };
  }
  for (let guard = 0; guard < 1000; guard++) {
    const x = level === 2 ? properFr(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 12]) : properFr(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 25]);
    const y = level === 2 ? properFr(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 12]) : properFr(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 25]);
    if (y[0] === 1) continue;
    const raw = mul(x, inv(y));
    const res = red(raw);
    if (level === 2 && (gcd(...raw) < 2 || val(res) >= 1)) continue;
    if (level === 3 && (gcd(x[0], y[0]) < 2 || gcd(x[1], y[1]) < 2 || isInt(res) || val(res) < 1 || res[1] > 20)) continue;
    return {
      steps: [{ ...step(
        level === 2 ? "Dividiere. Kürze vor dem Multiplizieren." : "Dividiere. Kürze vorher so weit wie möglich und gib das Ergebnis als gemischte Zahl an.",
        [text(F(...x), " : ", F(...y), " = ", F(...x), " · ", kehrGap(y), " = ", resGap(raw, divWrongFr(x, y)))],
        `Multipliziere ${fs(...x)} mit dem Kehrwert von ${fs(...y)}. Was kürzt du über Kreuz?`,
        `${fs(...x)} : ${fs(...y)} = ${cancelWay([x, inv(y)])}; Wird das Ergebnis größer oder kleiner als der erste Bruch? Begründe.`,
      ), hintRetry: `Der Kehrwert von ${fs(...y)} hat oben ${y[1]} und unten ${y[0]}. Multipliziere dann ${fs(...x)} damit.` }],
    };
  }
  return bruchDiv(1, rng);
}

// bruch-div-gemischt -------------------------------------------------------------------

function divGemischt(level: Level, rng: Rng): Draft {
  for (let guard = 0; guard < 1000; guard++) {
    const n1 = randInt(rng, 2, 6);
    const r1 = pickCoprime(rng, n1, 1, n1 - 1);
    const w1 = randInt(rng, 1, 4);
    const A = mixedFr(w1, r1, n1);
    let B: Fr;
    let bShow: Inline;
    const conv: Content[] = [text(F(r1, n1, w1), " = ", toImproperGap(w1, r1, n1))];
    let convExpl = `${w1} ${fs(r1, n1)} = ${fs(...A)}`;
    let sepWrong: Wrong | null = null;
    if (level === 1) {
      const k = randInt(rng, 2, 6);
      B = [k, 1];
      bShow = String(k);
    } else if (level === 2) {
      B = properFr(rng, [2, 3, 4, 5, 6, 8]);
      bShow = F(...B);
    } else {
      const n2 = randInt(rng, 2, 6);
      const r2 = pickCoprime(rng, n2, 1, n2 - 1);
      const w2 = randInt(rng, 1, 3);
      B = mixedFr(w2, r2, n2);
      bShow = F(r2, n2, w2);
      conv.push(text(F(r2, n2, w2), " = ", toImproperGap(w2, r2, n2)));
      sepWrong = { fr: add([w1, w2], [r1 * n2, n1 * r2]), msg: "Ganze und Bruchteile getrennt zu dividieren geht nicht. Rechne mit den unechten Brüchen." };
      convExpl += `; ${w2} ${fs(r2, n2)} = ${fs(...B)}`;
    }
    const raw = mul(A, inv(B));
    const res = red(raw);
    if (isInt(res) || res[1] > 30 || level === 2 && gcd(...raw) < 2 && rng() < 0.7 || level === 3 && (same(A, B) || gcd(...raw) < 2 && rng() < 0.6)) continue;
    const BText = B[1] === 1 ? String(B[0]) : fs(...B);
    return {
      steps: [
        { ...step(level === 3 ? "Wandle beide gemischten Zahlen in unechte Brüche um." : "Wandle die gemischte Zahl in einen unechten Bruch um.", conv, `Wandle ${ms3(w1, r1, n1)} um: ${w1} · ${n1} plus ${r1} ergibt den neuen Zähler.`, convExpl), hintRetry: `Rechne ${w1} · ${n1} = ${w1 * n1}. Zähle dann ${r1} dazu.` },
        { ...step(
          "Dividiere mit dem Kehrwert. Kürze vollständig und schreibe ein Ergebnis größer als 1 als gemischte Zahl.",
          [text(F(r1, n1, w1), " : ", bShow, " = ", F(...A), " · ", kehrGap(B), " = ", resGap(raw, [...divWrongFr(A, B), ...(sepWrong ? [sepWrong] : [])]))],
          `Multipliziere ${fs(...A)} mit dem Kehrwert von ${BText}. Was kürzt du über Kreuz?`,
          `${fs(...A)} : ${BText} = ${cancelWay([A, inv(B)])}; Wird das Ergebnis größer oder kleiner als der erste Bruch? Begründe.`,
        ), hintRetry: level === 1
          ? `Schreibe ${B[0]} als ${B[0]}/1. Drehe Zähler und Nenner dann um.`
          : level === 2
            ? `Drehe den zweiten Bruch um: Zähler und Nenner tauschen die Plätze.`
            : `Wandle die gemischte Zahl in einen unechten Bruch um. Drehe dann Zähler und Nenner um.` },
      ],
    };
  }
  return divGemischt(1, rng);
}

// bruch-div-luecken ----------------------------------------------------------------------

function divLuecken(level: Level, rng: Rng): Draft {
  for (let guard = 0; guard < 1000; guard++) {
    const x = properFr(rng, [2, 3, 4, 5, 6, 8, 9, 10]);
    const y = properFr(rng, [2, 3, 4, 5, 6, 8, 9, 10]);
    const q = red(mul(x, inv(y)));
    if (q[1] > 20 || q[0] > 40 || same(x, y)) continue;
    if (level === 1) {
      if (isInt(q)) continue;
      return {
        steps: [
          { ...step("Dividiere. Kürze vollständig und schreibe ein Ergebnis größer als 1 als gemischte Zahl.", [text(F(...x), " : ", F(...y), " = ", resGap(mul(x, inv(y)), divWrongFr(x, y)))], `Multipliziere ${fs(...x)} mit dem Kehrwert von ${fs(...y)}. Was kürzt du vorher?`, `${fs(...x)} · ${ft([y[1], y[0]])} = ${vt(q)}`), hintRetry: `Der Kehrwert von ${fs(...y)} hat oben ${y[1]} und unten ${y[0]}. Multipliziere dann ${fs(...x)} damit.` },
          { ...step("Mache die Probe mit der Multiplikation.", [text(show(q), " · ", F(...y), " = ", resGap(mul(q, y)))], `Nimm ${vt(q)} mal ${fs(...y)}. Kommt ${fs(...x)} heraus?`, `${vt(q)} · ${fs(...y)} = ${fs(...x)} ✓`), hintRetry: `Rechne die Probe als Multiplikation: ${fs(...y)} mal das Ergebnis von eben. Zähler mal Zähler, Nenner mal Nenner.` },
        ],
      };
    }
    if (level === 2) {
      return {
        steps: [step(
          "Ergänze die Zahl, die geteilt wird. Kürze vollständig.",
          [text(resGap(x, [{ fr: mul(q, inv(y)), msg: "Rechne umgekehrt: Ergebnis mal die Zahl, durch die geteilt wird." }]), " : ", F(...y), " = ", show(q))],
          `Rechne rückwärts: ${vt(q)} · ${fs(...y)}. Welche Zahl fehlt vor dem „:“?`,
          `${q[0] > q[1] && q[1] !== 1 ? `${vt(q)} = ${fs(...q)}; ` : ""}${ft(q)} · ${fs(...y)} = ${fs(...x)}`,
        )],
      };
    }
    if (isInt(q) || y[0] === 1 && rng() < 0.5) continue;
    return {
      steps: [step(
        "Ergänze die Zahl, durch die geteilt wird. Kürze vollständig.",
        [text(F(...x), " : ", resGap(y, [{ fr: mul(x, q), msg: "Du hast multipliziert. Gesucht ist: erste Zahl geteilt durch das Ergebnis." }, { fr: mul(inv(x), q), msg: "Das ist der Kehrwert der gesuchten Zahl." }]), " = ", show(q))],
        `Teile ${fs(...x)} durch ${vt(q)}. Welche Zahl stand nach dem „:“?`,
        `${fs(...x)} : ${vt(q)} = ${fs(...y)}`,
      )],
    };
  }
  return divLuecken(1, rng);
}

// bruch-div-groesser-kleiner ------------------------------------------------------------

const GK = ["größer als", "kleiner als", "genauso groß wie"];

/** gezielte Rückmeldungen zu „größer als / kleiner als / genauso groß wie“ beim Teilen durch div (nennen die richtige Wahl nicht) */
function gkMistakes(div: Fr): { option: number; message: string; next: string }[] {
  const d = div[0] === div[1] ? fs(...div) : vt(div);
  const next = "Vergleiche die Zahl hinter „:“ mit 1: Passt sie mehr als einmal in ein Ganzes oder weniger?";
  if (div[0] < div[1]) {
    const msg = `${d} ist kleiner als 1: In ein Ganzes passt ${d} mehr als einmal. Teilen durch eine Zahl zwischen 0 und 1 macht das Ergebnis größer.`;
    return [{ option: 1, message: msg, next }, { option: 2, message: `Nur beim Teilen durch 1 ändert sich nichts. ${msg}`, next }];
  }
  if (div[0] > div[1]) {
    const msg = `${d} ist größer als 1: In ein Ganzes passt sie weniger als einmal. Teilen durch eine Zahl über 1 macht das Ergebnis kleiner als die Ausgangszahl.`;
    return [{ option: 0, message: msg, next }, { option: 2, message: `Nur beim Teilen durch 1 ändert sich nichts. ${msg}`, next }];
  }
  const msg = `${d} ist genau 1 – und beim Teilen durch 1 ändert sich der Wert nicht.`;
  return [{ option: 0, message: msg, next }, { option: 1, message: msg, next }];
}

function groesserKleiner(level: Level, rng: Rng): Draft {
  if (level < 3) {
    type Row = { x: Fr; div: Fr; label: Inline };
    const rows: Row[] = [];
    const seen = new Set<string>();
    for (let guard = 0; guard < 400 && rows.length < 4; guard++) {
      const x = properFr(rng, [3, 4, 5, 6, 7, 8, 9]);
      let div: Fr;
      if (level === 1) {
        // Stammbrüche und natürliche Zahlen, dazu einfache unechte Brüche oder 1 – damit „Bruch hinten → größer“ nicht reicht
        const kind = rows.length < 3 ? rows.length : randInt(rng, 0, 3);
        if (kind === 0) div = [1, randInt(rng, 2, 8)];
        else if (kind === 1) div = [randInt(rng, 2, 6), 1];
        else if (kind === 2) div = pick(rng, [[3, 2], [5, 4], [4, 3], [5, 2]] as Fr[]);
        else div = rng() < 0.5 ? [1, 1] : [1, randInt(rng, 2, 8)];
      }
      else {
        const kind = rows.length < 3 ? rows.length : randInt(rng, 0, 3);
        if (kind === 0) div = properFr(rng, [3, 4, 5, 7, 8]);
        else if (kind === 1) { const d = randInt(rng, 2, 7); div = [d + randInt(rng, 1, d - 1), d]; if (!coprime(...div)) continue; }
        else if (kind === 2) div = mixedFr(randInt(rng, 1, 2), 1, randInt(rng, 2, 5));
        else { const d = randInt(rng, 2, 9); div = [d, d]; }
      }
      const key = `${x}|${div}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ x, div, label: div[1] === 1 ? String(div[0]) : div[0] === div[1] ? F(...div) : show(div) });
    }
    const order = shuffle(rng, rows);
    const answerOf = (r: Row) => (r.div[0] < r.div[1] ? 0 : r.div[0] > r.div[1] ? 1 : 2);
    return {
      steps: [step(
        "Rechne nicht aus. Ist das Ergebnis größer oder kleiner als die erste Zahl?",
        order.map((r) => text(F(...r.x), " : ", r.label, " ist ", { ...sel(GK, answerOf(r)), mistakes: gkMistakes(r.div) }, " ", F(...r.x), ".")),
        `Vergleiche bei ${fs(...order[0].x)} : ${order[0].div[1] === 1 ? order[0].div[0] : vt(order[0].div)} die Zahl hinter „:“ mit 1. Ist sie kleiner, größer oder gleich 1?`,
        order.map((r) => `${fs(...r.x)} : ${ft(r.div)}: geteilt durch eine Zahl ${r.div[0] < r.div[1] ? "zwischen 0 und 1 → größer" : r.div[0] > r.div[1] ? "größer als 1 → kleiner" : "gleich 1 → gleich"}`).join("; "),
      )],
    };
  }
  for (let guard = 0; guard < 300; guard++) {
    const x = properFr(rng, [3, 4, 5, 6, 7, 8, 9]);
    const divs: Fr[] = [];
    const cands: Fr[] = [[1, 2], [1, 3], [1, 4], [2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 4], [3, 2], [2, 1], [3, 1], [4, 3], [5, 2], [7, 4], [1, 1]];
    for (const c of shuffle(rng, cands)) {
      if (divs.length >= 5) break;
      if (!divs.some((d) => same(d, c))) divs.push(c);
    }
    if (!divs.some((d) => d[0] < d[1]) || !divs.some((d) => d[0] > d[1])) continue;
    const label = (d: Fr) => `${fs(...x)} : ${d[1] === 1 ? d[0] : vt(d)}`;
    return {
      steps: [{ ...step(
        "Ordne die Quotienten ohne zu rechnen.",
        [sortContent(rng, divs.map((d) => ({ text: label(d), key: val(x) / val(d) })), false)],
        `Ordne die Zahlen hinter „:“: Die kleinste ergibt mit ${fs(...x)} den größten Quotienten.`,
        `Zahlen hinter „:“ von klein nach groß: ${[...divs].sort((p, q) => val(p) - val(q)).map((d) => vt(d)).join(" < ")} – also Ergebnisse von groß nach klein.`,
      ) }],
    };
  }
  return groesserKleiner(2, rng);
}

// bruch-rechenregel-waehlen ------------------------------------------------------------

type Op = "+" | "−" | "·" | ":";

function opTask(op: Op, x: Fr, y: Fr): { raw: Fr; wrong: Wrong[]; how: string } {
  const [a, b] = x;
  const [c, d] = y;
  const L = lcm(b, d);
  if (op === "+") {
    return { raw: [a * (L / b) + c * (L / d), L], wrong: [{ fr: [a + c, b + d], msg: "Beim Addieren werden die Nenner nicht addiert. Mache die Brüche gleichnamig." }, { fr: [a * c, b * d], msg: "Hier wird addiert, nicht multipliziert." }], how: "gleichnamig machen, Zähler addieren" };
  }
  if (op === "−") {
    return { raw: [a * (L / b) - c * (L / d), L], wrong: [{ fr: [Math.abs(a - c), Math.abs(b - d) || 1], msg: "Beim Subtrahieren werden die Nenner nicht subtrahiert. Mache die Brüche gleichnamig." }, { fr: [a * c, b * d], msg: "Hier wird subtrahiert, nicht multipliziert." }], how: "gleichnamig machen, Zähler subtrahieren" };
  }
  if (op === "·") {
    return { raw: [a * c, b * d], wrong: [{ fr: [a * (L / b) * c * (L / d), L], msg: MSG.sameDen }, { fr: [a * d, b * c], msg: "Beim Multiplizieren nimmt man keinen Kehrwert. Zähler mal Zähler, Nenner mal Nenner." }, { fr: [a + c, b + d], msg: MSG.addRule }], how: "Zähler mal Zähler, Nenner mal Nenner" };
  }
  return { raw: [a * d, b * c], wrong: divWrongFr(x, y), how: "mit dem Kehrwert multiplizieren" };
}

/** Regel und nächster Handgriff passend zum Rechenzeichen der Zeile */
const OP_DETAIL: Record<Op, { rule: string; next: string }> = {
  "+": { rule: "Ungleichnamige Brüche machst du zuerst gleichnamig; dann addierst du die Zähler, der Nenner bleibt.", next: "Suche einen gemeinsamen Nenner, erweitere beide Brüche und addiere dann die Zähler." },
  "−": { rule: "Ungleichnamige Brüche machst du zuerst gleichnamig; dann subtrahierst du die Zähler, der Nenner bleibt.", next: "Suche einen gemeinsamen Nenner, erweitere beide Brüche und subtrahiere dann die Zähler." },
  "·": { rule: "Beim Multiplizieren rechnest du Zähler mal Zähler und Nenner mal Nenner – gleichnamig machen ist nicht nötig.", next: "Multipliziere die beiden Zähler und die beiden Nenner und kürze dann." },
  ":": { rule: "Durch einen Bruch teilst du, indem du mit seinem Kehrwert multiplizierst.", next: "Lass den ersten Bruch stehen, drehe den zweiten um und multipliziere." },
};

function rechenregel(level: Level, rng: Rng): Draft {
  for (let guard = 0; guard < 500; guard++) {
    const ops: Op[] = level === 1 ? shuffle(rng, ["·", pick(rng, ["+", "−"] as Op[])]) : shuffle(rng, ["+", "−", "·", ":"] as Op[]).slice(0, level === 3 ? 3 : 4);
    const rows: { op: Op; x: Fr; y: Fr; xs: Inline; ys: Inline; raw: Fr; wrong: Wrong[]; how: string }[] = [];
    let x0: Fr | null = null;
    let y0: Fr | null = null;
    for (let g2 = 0; g2 < 200 && rows.length < ops.length; g2++) {
      const op = ops[rows.length];
      let x: Fr, y: Fr, xs: Inline, ys: Inline;
      if (level === 1 && x0 && y0) { x = x0; y = y0; }
      else if (level < 3) {
        x = properFr(rng, [2, 3, 4, 5, 6, 8]);
        y = properFr(rng, [2, 3, 4, 5, 6, 8, 9]);
      } else {
        const kind = randInt(rng, 0, 2);
        x = kind === 0 ? [randInt(rng, 2, 5), 1] : mixedFr(randInt(rng, 1, 3), 1, randInt(rng, 2, 4));
        if (kind === 0 && rng() < 0.5) x = mixedFr(randInt(rng, 1, 2), randInt(rng, 1, 2), 3);
        y = properFr(rng, [2, 3, 4, 5, 6]);
        if (rng() < 0.4) y = mixedFr(1, 1, pick(rng, [2, 3, 4]));
        x = red(x);
      }
      if (lcm(x[1], y[1]) > 24 || same(x, y)) continue;
      if (op === "−" && cmp(x, y) <= 0) {
        if (level === 1) { [x, y] = [y, x]; if (cmp(x, y) <= 0) continue; } else continue;
      }
      xs = show(x);
      ys = show(y);
      if (level === 1) { x0 = x; y0 = y; }
      const t = opTask(op, x, y);
      if (red(t.raw)[1] > 40 || isInt(t.raw)) continue;
      rows.push({ op, x, y, xs, ys, ...t });
    }
    if (rows.length < ops.length) continue;
    const disp = (n: number, d: number) => (d === 1 ? String(n) : fs(n, d));
    const chain = (r: { op: Op; x: Fr; y: Fr; raw: Fr }): string => {
      const [a, b] = r.x;
      const [c, d] = r.y;
      const mixedPrefix = (f: Fr) => (f[1] !== 1 && f[0] > f[1] ? `${vt(f)} = ${fs(...f)}; ` : "");
      if (r.op === "+" || r.op === "−") {
        const L = lcm(b, d);
        return `${disp(a, b)} ${r.op} ${disp(c, d)} = ${fs(a * (L / b), L)} ${r.op} ${fs(c * (L / d), L)} = ${ft(r.raw)}${vt(r.raw) !== ft(r.raw) ? " = " + vt(r.raw) : ""}`;
      }
      if (r.op === "·") return `${mixedPrefix(r.x)}${mixedPrefix(r.y)}${fs(a, b)} · ${fs(c, d)} = ${ft(r.raw)}${vt(r.raw) !== ft(r.raw) ? " = " + vt(r.raw) : ""}`;
      return `${mixedPrefix(r.x)}${mixedPrefix(r.y)}${fs(a, b)} : ${fs(c, d)} = ${fs(a, b)} · ${fs(d, c)} = ${ft(r.raw)}${vt(r.raw) !== ft(r.raw) ? " = " + vt(r.raw) : ""}`;
    };
    const firstRetry = `Jede Zeile hat ihr Zeichen: Plus und Minus zuerst gleichnamig, Mal Zähler mal Zähler und Nenner mal Nenner, Geteilt mit dem Kehrwert.`;
    return {
      steps: [{ ...step(
        "Rechne aus. Achte auf das Rechenzeichen. Kürze vollständig, Ergebnisse größer als 1 als gemischte Zahl.",
        rows.map((r) => text(r.xs, ` ${r.op} `, r.ys, " = ", resGap(r.raw, r.wrong.map((w) => ({ ...w, detail: OP_DETAIL[r.op] }))))),
        (() => {
          const mixedF = (f: Fr) => f[1] !== 1 && f[0] > f[1];
          const [fx, fy] = [rows[0].x, rows[0].y];
          const conv = [fx, fy].filter(mixedF).map((f) => vt(f));
          return conv.length
            ? `Wandle ${conv.join(" und ")} zuerst in ${conv.length > 1 ? "unechte Brüche" : "einen unechten Bruch"} um. Welches Zeichen steht dann zwischen den beiden Zahlen und welche Regel gilt dafür?`
            : `Welches Zeichen steht zwischen ${vt(fx)} und ${vt(fy)}? Welche Regel gilt dafür?`;
        })(),
        rows.map((r) => chain(r)).join("; "),
      ), hintRetry: firstRetry }],
    };
  }
  return rechenregel(1, rng);
}

// bruch-div-sachaufgaben ------------------------------------------------------------------

interface DivCtx { ctx: string; unit: string; sizes: Fr[]; totals: number[]; line: (T: Inline, s: Inline, nm: string) => Inline[]; q: string; unitWord: string }
const DIV_CTX: DivCtx[] = [
  { ctx: "flaschen", unit: "l", sizes: [[1, 2], [3, 4], [1, 4], [1, 5]], totals: [3, 6, 9, 12, 15, 18], line: (T, s) => ["", T, " l Apfelsaft werden in Flaschen zu je ", s, " l abgefüllt."], q: "Wie viele Flaschen werden voll?", unitWord: "Flaschen" },
  { ctx: "beutel", unit: "kg", sizes: [[1, 2], [3, 4], [2, 5], [3, 2], [5, 4]], totals: [6, 9, 12, 15, 30], line: (T, s) => ["Auf dem Hof werden ", T, " kg Äpfel in Beutel zu je ", s, " kg verpackt."], q: "Wie viele Beutel werden gefüllt?", unitWord: "Beutel" },
  { ctx: "band", unit: "m", sizes: [[1, 2], [3, 4], [1, 4], [2, 5]], totals: [3, 6, 8, 9, 12], line: (T, s) => ["Von einer Rolle mit ", T, " m Band werden Stücke zu je ", s, " m abgeschnitten."], q: "Wie viele Stücke erhält man?", unitWord: "Stücke" },
  { ctx: "runden", unit: "km", sizes: [[1, 2], [3, 4], [2, 5], [3, 5]], totals: [3, 6, 9, 12], line: (T, s, nm) => [`${nm} läuft beim Spendenlauf `, T, " km. Eine Runde ist ", s, " km lang."], q: "Wie viele Runden sind das?", unitWord: "Runden" },
  { ctx: "stationen", unit: "h", sizes: [[1, 4], [1, 3], [1, 2], [3, 4]], totals: [2, 3, 4, 6], line: (T, s) => ["Der Projekttag dauert ", T, " h. Jede Station dauert ", s, " h."], q: "Wie viele Stationen schafft eine Gruppe nacheinander?", unitWord: "Stationen" },
  { ctx: "pizza", unit: "Pizzen", sizes: [[1, 4], [1, 3], [3, 8], [1, 2]], totals: [3, 4, 6, 9], line: (T, s) => ["Für das Klassenfest gibt es ", T, " Pizzen. Jedes Kind bekommt ", s, " Pizza."], q: "Für wie viele Kinder reicht das?", unitWord: "Kinder" },
  { ctx: "stoff", unit: "m", sizes: [[3, 4], [1, 2], [3, 5], [5, 4]], totals: [6, 9, 12, 15], line: (T, s) => ["Für Turnbeutel liegen ", T, " m Stoff bereit. Für einen Beutel braucht man ", s, " m."], q: "Wie viele Beutel kann man nähen?", unitWord: "Beutel" },
  { ctx: "gläser", unit: "l", sizes: [[1, 5], [1, 4], [3, 10]], totals: [2, 3, 6, 9], line: (T, s) => ["Ein Getränkespender mit ", T, " l Tee wird auf Gläser zu je ", s, " l verteilt."], q: "Wie viele Gläser werden voll?", unitWord: "Gläser" },
];

/** ein Stück je Kontext (Klammer am ersten Stück) */
const ONE_PIECE: Record<string, string> = { flaschen: "1 Flasche", beutel: "1 Beutel", band: "1 Stück", runden: "1 Runde", stationen: "1 Station", stoff: "1 Beutel", "gläser": "1 Glas" };

function divSach(level: Level, rng: Rng): Draft {
  const who = kid(rng);
  if (level < 3) {
    for (let guard = 0; guard < 800; guard++) {
      const c = pick(rng, DIV_CTX);
      let T: Fr = [pick(rng, c.totals), 1];
      let s: Fr = pick(rng, c.sizes);
      if (level === 2) {
        if (rng() < 0.5) {
          s = mixedFr(1, pick(rng, [1, 1, 3]), pick(rng, [2, 4]));
          s = red(s);
          if (c.unit === "Pizzen" || c.unit === "h") continue;
        } else {
          if (c.ctx === "pizza") continue;
          T = red(mixedFr(randInt(rng, 2, 12), 1, pick(rng, [2, 4])));
        }
      }
      const q = mul(T, inv(s));
      if (!isInt(q) || q[0] / q[1] < 2 || q[0] / q[1] > 60) continue;
      if (level === 1 && val(s) >= 1) continue;
      if (level === 2 && isInt(T) && val(s) < 1) continue;
      const n = q[0] / q[1];
      // Bild (F039): die Gesamtmenge als leere Strecke bzw. Balken, nur das erste Stück abgetragen; alle Stücke erst im Lösungsweg
      const one = ONE_PIECE[c.ctx];
      const total = val(T), size = val(s);
      const ends = [{ at: 0, label: "0" }, { at: total, label: `${vt(T)} ${c.unit}` }];
      let picture: Content[] = [];
      if (c.ctx === "pizza") {
        if (isInt(T) && total <= 4) {
          picture = [keyless({ t: "share", shape: "circle", wholes: range(1, total).map((i): ShareWhole => (i === 1 ? { look: "pizza", total: s[1], segs: [{ n: s[0], color: "green", label: "1 Kind" }] } : { look: "pizza" })) } as Content)];
          showLater({ step: 0, show: { t: "share", shape: "circle", wholes: range(1, total).map((): ShareWhole => ({ look: "pizza", parts: s[1] })) } });
        }
      } else if (one) {
        const shape = lineOrBar(c.unit);
        // Stufe 2: nur die leere Strecke – ein abgetragenes Stück ließe die Anzahl schon abschätzen
        picture = [keyless({ t: "share", shape, wholes: [level === 1 ? { total, segs: [{ n: size, color: "green" }], braces: [{ from: 0, to: size, label: one }], marks: ends } : { total, marks: ends }] } as Content)];
        if (n <= 24) showLater({ step: 0, show: { t: "share", shape, wholes: [{ total, segs: range(1, n).map((i) => ({ n: size, color: i % 2 ? "green" as const : "blue" as const })), marks: ends, braces: [{ label: `${n} ${c.unitWord}`, side: "bottom" }] }] } });
      }
      return {
        context: "division: " + c.ctx,
        intro: [text(...c.line(show(T), show(s), who.name)), ...picture],
        steps: [{ ...step(
          pronounFix(c.q, who.er),
          [text(num(n, { unit: c.unitWord, mistakes: [mistake(Math.round(val(mul(T, s)) * 100) / 100, "Du hast multipliziert. Gefragt ist, wie oft das Stück hineinpasst.")] }))],
          `Wie oft passt ${vt(s)} ${c.unit === "Pizzen" ? "Pizza" : c.unit} in ${vt(T)} ${c.unit}? Was rechnest du?`,
          `${vt(T)} : ${vt(s)} = ${ft(T)} · ${ft([s[1], s[0]])} = ${n}`,
        ), hintRetry: `Rechne ${vt(T)} mal den Kehrwert von ${vt(s)}. Zähler mal Zähler, Nenner mal Nenner.` }],
      };
    }
  }
  if (rng() < 0.5) {
    const RECT: { ctx: string; line: (A: Inline, a: Inline) => Inline[]; q: string }[] = [
      { ctx: "beet", line: (A, a) => ["Ein rechteckiges Beet ist ", A, " m² groß und ", a, " m lang."], q: "Wie breit ist das Beet?" },
      { ctx: "terrasse", line: (A, a) => ["Eine rechteckige Terrasse hat einen Flächeninhalt von ", A, " m². Eine Seite ist ", a, " m lang."], q: "Wie lang ist die andere Seite?" },
      { ctx: "tischdecke", line: (A, a) => ["Eine rechteckige Tischdecke ist ", A, " m² groß und ", a, " m lang."], q: "Wie breit ist die Tischdecke?" },
      { ctx: "plakat", line: (A, a) => ["Ein rechteckiges Banner für das Schulfest ist ", A, " m² groß und ", a, " m breit."], q: "Wie lang ist das Banner?" },
      { ctx: "sandkasten", line: (A, a) => ["Ein rechteckiger Sandkasten hat ", A, " m² Fläche. Eine Seite ist ", a, " m lang."], q: "Wie lang ist die andere Seite?" },
    ];
    for (let guard = 0; guard < 500; guard++) {
      const c = pick(rng, RECT);
      const a = red(mixedFr(randInt(rng, 1, 4), pick(rng, [1, 1, 3]), pick(rng, [2, 4])));
      const b = red(mixedFr(randInt(rng, 1, 3), randInt(rng, 1, 4), pick(rng, [2, 3, 4, 5])));
      if (isInt(a) || isInt(b) || same(a, b)) continue;
      const A = red(mul(a, b));
      if (A[1] > 20 || isInt(A)) continue;
      return {
        context: "rechteck: " + c.ctx,
        intro: [text(...c.line(show(A), show(a)))],
        steps: [{ ...step(
          c.q,
          [text(...resUnit(mul(A, inv(a)), "m", [...divWrongFr(A, a), { fr: sub(A, a), msg: "Flächeninhalt = Länge mal Breite. Also: Flächeninhalt geteilt durch die Seite." }]))],
          `Flächeninhalt ${vt(A)} m² geteilt durch ${vt(a)} m. Was rechnest du?`,
          `${vt(A)} : ${vt(a)} = ${ft(A)} · ${ft([a[1], a[0]])} = ${vt(b)} m`,
        ), hintRetry: `Rechne ${vt(A)} mal den Kehrwert von ${vt(a)}. Zähler mal Zähler, Nenner mal Nenner.` }],
      };
    }
  }
  for (let guard = 0; guard < 800; guard++) {
    const c = pick(rng, DIV_CTX.filter((x) => x.ctx !== "stationen" && x.ctx !== "runden"));
    const maxT: Record<string, number> = { flaschen: 20, beutel: 30, band: 15, pizza: 10, stoff: 15, "gläser": 10 };
    const T: Fr = [randInt(rng, 2, maxT[c.ctx] ?? 12), 1];
    const s = pick(rng, c.sizes);
    const q = red(mul(T, inv(s)));
    if (isInt(q) || val(q) < 2) continue;
    if (isInt(red(sub(T, mul([Math.floor(val(q)), 1], s))))) continue;
    const full = Math.floor(val(q));
    const leftover = red(sub(T, mul([full, 1], s)));
    const fracPart = red(sub(q, [full, 1]));
    const leftWrong: Wrong[] = [{ fr: fracPart, msg: `${vt(fracPart)} ist der Bruchteil eines Stücks, nicht die Menge in ${c.unit}. Rechne ${vt(fracPart)} · ${fs(...s)} ${c.unit}.` }];
    return {
      context: "abrunden: " + c.ctx,
      intro: [text(...c.line(show(T), show(s), who.name))],
      steps: [
        { ...step("Beantworte die Frage. Gib das Ergebnis als gemischte Zahl an.", [text("Wie oft passen ", show(s), ` ${c.unit === "Pizzen" ? "Pizza" : c.unit} in `, show(T), ` ${c.unit}?`), text(resGap(mul(T, inv(s)), divWrongFr(T, s)), "-mal")], `Wie oft passt ${vt(s)} ${c.unit === "Pizzen" ? "Pizza" : c.unit} in ${vt(T)} ${c.unit}? Was rechnest du?`, `${vt(T)} : ${fs(...s)} = ${vt(T)} · ${ft([s[1], s[0]])} = ${vt(q)}`), hintRetry: `Rechne ${vt(T)} : ${vt(s)}. Das ist ${vt(T)} mal den Kehrwert von ${vt(s)}.` },
        { ...step(
          pronounFix(c.q, who.er),
          [text(num(full, { unit: c.unitWord, mistakes: [mistake(full + 1, "Das letzte Stück wäre nicht vollständig. Runde ab.")] })), text("Es bleiben ", ...resUnit(leftover, c.unit === "Pizzen" ? "Pizza" : c.unit, leftWrong), " übrig.")],
          `Ziehe die ganzen Stücke von ${vt(T)} ${c.unit} ab. Wie viel bleibt übrig?`,
          `${full} ganze ${c.unitWord}; Rest: ${vt(T)} − ${full} · ${fs(...s)} = ${vt(leftover)} ${c.unit}`,
        ), hintRetry: `Nimm die ganze Zahl von eben mal ${vt(s)}. Ziehe das Ergebnis von ${vt(T)} ${c.unit} ab.` },
      ],
    };
  }
  return divSach(2, rng);
}

export const f6BruchMultBlocks: BlockDef[] = withWorkedPics(completeF6Blocks([
  block("bruch-mult-nat-bild", [1, 2, 3], multNatBild),
  block("bruch-mult-nat", [1, 2, 3], multNat),
  block("bruch-mult-nat-luecken", [1, 2, 3], multNatLuecken),
  block("bruch-mult-vs-erweitern", [1, 2, 3], multVsErweitern),
  block("bruch-mult-nat-sachaufgaben", [1, 2, 3], multNatSach),
  block("bruch-div-nat-bild", [1, 2, 3], divNatBild),
  block("bruch-div-nat", [1, 2, 3], divNat),
  block("bruch-div-vs-kuerzen", [1, 2, 3], divVsKuerzen),
  block("bruch-div-nat-sachaufgaben", [1, 2, 3], divNatSach),
  block("bruch-mult-flaechenmodell", [1, 2, 3], flaechenmodell),
  block("bruch-mult-anteil-von", [1, 2, 3], anteilVon),
  block("bruch-mult", [1, 2, 3], bruchMult),
  block("bruch-mult-gemischt", [1, 2, 3], multGemischt),
  block("bruch-mult-anteil-groesse", [1, 2, 3], anteilGroesse),
  block("bruch-mult-luecken", [1, 2, 3], multLuecken),
  block("bruch-mult-mauer", [1, 2, 3], mauer),
  block("bruch-mult-veraenderung", [1, 2, 3], veraenderung),
  block("bruch-mult-fehler", [1, 2, 3], multFehler),
  block("bruch-mult-sachaufgaben", [1, 2, 3], multSach),
  block("bruch-kehrwert", [1, 2, 3], kehrwert),
  block("bruch-div-wie-oft", [1, 2, 3], wieOft),
  block("bruch-div", [1, 2, 3], bruchDiv),
  block("bruch-div-gemischt", [1, 2, 3], divGemischt),
  block("bruch-div-luecken", [1, 2, 3], divLuecken),
  block("bruch-div-groesser-kleiner", [1, 2, 3], groesserKleiner),
  block("bruch-rechenregel-waehlen", [1, 2, 3], rechenregel),
  block("bruch-div-sachaufgaben", [1, 2, 3], divSach),
]));
