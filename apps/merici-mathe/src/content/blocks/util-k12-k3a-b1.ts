// Jahrgang 12/13 · Kapitel 3.1 (Agent A), Teil 1: bestand-flaeche-lesen, bestand-endbestand, bestand-extremzeitpunkt.
// Alle Graphen sind Streckenzüge aus util-k12-k3a (Teilstücke, Einheiten, Gitterpunkte); Lösungen aus den Teilflächen berechnet.

import type { BlockDef, Content, Level, Mistake, Rng, Step } from "../types";
import { coin, mcq, mk, num, pick, randInt, retry, rq, sel, step, t, text, tx, wl, type Draft, type Opt } from "./util-k12-k2";
import {
  al, areaName, pwAt, ruText, ruTex, fitWin, pickCtx, pieceRows, pwA4, pwAbs, pwIntegral, pwMirror, pwOnGrid, pwPieces, pwSteps, rateCoord, sumTex, unitsOf, utex,
  type Pw, type Piece, type RateCtx,
} from "./util-k12-k3a";

const ALL: Level[] = [1, 2, 3];
export interface K { x: number; y: number }

/** Streckenzug erzeugen, bis die Bedingung gilt (nach n Versuchen der letzte) */
export function until<T>(gen: () => T, ok: (v: T) => boolean, relaxed?: (v: T) => boolean, n = 500): T {
  for (let i = 0; i < n; i++) { const v = gen(); if (ok(v)) return v; }
  if (relaxed) for (let i = 0; i < n; i++) { const v = gen(); if (relaxed(v)) return v; }
  throw new Error("kein passender Zufallswert gefunden");
}
const sgn = (v: number) => (Math.abs(v) < 1e-9 ? 0 : v > 0 ? 1 : -1);
/** Schritt mit zweitem Tipp (nach dem ersten Fehler) */
export const hr = (s: Step, hintRetry: string): Step => ({ ...s, hintRetry });
const shapeOf = (p: Piece): string => (p.kind === "rect" ? "Rechteck" : p.kind === "tri" ? "Dreieck" : "Trapez");
export const halfInt = (v: number) => Math.abs(2 * v - Math.round(2 * v)) < 1e-9;
/** Anfangsbestand ≥ need (Vielfaches der Schrittweite des Kontexts) */
export function b0For(rng: Rng, c: RateCtx, need: number): number {
  const [lo, hi, st] = c.b0;
  const base = lo + randInt(rng, 0, Math.round((hi - lo) / st)) * st;
  const needed = Math.ceil(Math.max(0, need) / st) * st + st;
  return Math.max(base, needed);
}
export const fnOf = (c: RateCtx, signed: boolean) => (signed ? c.fnSig : c.fnPos);
export const introRate = (c: RateCtx, signed: boolean, fn: string, k?: K): string =>
  `${c.situation} ${signed ? c.rateSentenceSig(fn) : c.rateSentencePos(fn)}${k ? ` Ein Kästchen ist ${t(k.x)} ${c.tu} breit und ${t(k.y)} ${ruText(c)} hoch.` : ""}`;
/** Beschreibung eines Teilstücks für den Lösungsweg */
export const pieceText = (p: Piece): string =>
  (p.kind === "rect" ? "Rechteck: Breite mal Höhe." : p.kind === "tri" ? "Dreieck: Grundseite mal Höhe durch 2." : "Trapez: Mittelwert der beiden Höhen mal Breite.") + (p.pos ? "" : " Das Stück liegt unterhalb der Achse, die Fläche zählt negativ.");
export const cellsOf = (c: RateCtx, rng: Rng): K => { const [x, y] = pick(rng, c.cells); return { x, y }; };

// ===========================================================================
// bestand-flaeche-lesen

/** Fehlerhinweise für den Inhalt eines Teilstücks */
export function pieceMistakes(p: Piece, i: number, k: K): Mistake[] {
  const g = rq((p.x1 - p.x0) * k.x), hmax = rq(Math.max(Math.abs(p.y0), Math.abs(p.y1)) * k.y), hmin = rq(Math.min(Math.abs(p.y0), Math.abs(p.y1)) * k.y);
  const s = p.pos ? 1 : -1;
  const out: Mistake[] = [];
  if (!p.pos) out.push(mk(rq(Math.abs(p.area) * k.x * k.y), "Das Stück liegt unterhalb der Zeitachse: Es zählt negativ.", "Du hast den Betrag der Fläche eingetragen. Unterhalb der Achse ist der orientierte Flächeninhalt negativ.", "flaeche.vorzeichen", { tag: "Vorzeichen vergessen", rule: "Unterhalb der Zeitachse zählt die Fläche negativ.", next: "Berechne den Betrag der Fläche und setze ein Minus davor.", row: i, short: "Unterhalb der Achse zählt die Fläche negativ." }));
  if (p.kind === "tri") out.push(mk(rq(s * g * hmax), "Beim Dreieck wird das Produkt aus Grundseite und Höhe halbiert.", "Du hast Grundseite mal Höhe gerechnet, wie bei einem Rechteck.", "flaeche.dreieck-halbieren", { tag: "nicht halbiert", rule: "Dreiecksfläche = Grundseite · Höhe : 2.", next: "Teile dein Produkt durch 2.", row: i, short: "Dreieck: durch 2 teilen." }));
  if (p.kind === "trap") {
    const msg = "Die Höhe ist am Anfang nicht überall gleich: Trapez, nicht Rechteck.";
    out.push(mk(rq(s * g * hmax), msg, "Du hast die größere Höhe als Höhe eines Rechtecks genommen.", "flaeche.trapez-rechteck", { tag: "Rechteck statt Trapez", rule: "Trapezfläche = Mittelwert der beiden Höhen · Breite.", next: "Bilde den Mittelwert der beiden Höhen und multipliziere mit der Breite.", row: i, short: "Trapez: Mittelwert der Höhen." }));
    out.push(mk(rq(s * g * hmin), msg, "Du hast die kleinere Höhe als Höhe eines Rechtecks genommen.", "flaeche.trapez-rechteck", { tag: "Rechteck statt Trapez", rule: "Trapezfläche = Mittelwert der beiden Höhen · Breite.", next: "Bilde den Mittelwert der beiden Höhen und multipliziere mit der Breite.", row: i, short: "Trapez: Mittelwert der Höhen." }));
  }
  if (p.kind === "rect") {
    out.push(mk(rq(s * hmax), "Das ist die Höhe. Die Fläche ist Breite mal Höhe.", "Du hast nur die Höhe des Rechtecks eingetragen.", "flaeche.nur-hoehe", { tag: "nur die Höhe", rule: "Fläche = Breite · Höhe.", next: "Berechne erst die Breite, dann die Höhe.", row: i, short: "Breite mal Höhe." }));
    if (g !== 1) out.push(mk(rq(s * g), "Das ist die Breite. Die Fläche ist Breite mal Höhe.", "Du hast nur die Breite des Rechtecks eingetragen.", "flaeche.nur-breite", { tag: "nur die Breite", rule: "Fläche = Breite · Höhe.", next: "Berechne erst die Höhe, dann die Breite.", row: i, short: "Breite mal Höhe." }));
  }
  return out;
}

function flaecheTable(pieces: Piece[], c: Pick<RateCtx, "u" | "tu" | "ru">, k: K): Content {
  return {
    t: "table", head: [["Teil"], ["Zeitraum"], ["Inhalt"]],
    rows: pieces.map((p, i) => [[areaName(i + 1)], [`von ${t(rq(p.x0 * k.x))} bis ${t(rq(p.x1 * k.x))} ${c.tu}`], [num(rq(p.area * k.x * k.y), { unit: c.u, mistakes: pieceMistakes(p, i, k) })]]),
  };
}

export function flaecheWorked(pieces: Piece[], c: Pick<RateCtx, "u" | "tu" | "ru">, k: K): ReturnType<typeof wl>[] {
  return pieces.map((p, i) => wl(`Teilfläche ${areaName(i + 1)}`, pieceText(p), al(pieceRows(p, i + 1, unitsOf(c), k))));
}

export function totalMistakes(pieces: Piece[], k: K, i0 = 0): Mistake[] {
  const cell = k.x * k.y;
  const tot = rq(pieces.reduce((s, p) => s + p.area, 0) * cell);
  const abs = rq(pieces.reduce((s, p) => s + Math.abs(p.area), 0) * cell);
  const out: Mistake[] = [];
  if (pieces.some((p) => !p.pos) && Math.abs(abs - tot) > 1e-9) out.push(mk(abs, "Orientiert heißt: Stücke unterhalb der Achse werden abgezogen.", "Du hast alle Teilflächen als Beträge addiert. Das ist der gesamte Flächeninhalt, nicht die Gesamtänderung.", "flaeche.betraege", { tag: "Beträge addiert", rule: "Orientiert wird: Stücke unterhalb der Achse werden abgezogen.", next: "Addiere die Teilflächen mit ihren Vorzeichen.", row: i0, short: "Unterhalb der Achse abziehen." }));
  const first = rq(pieces[0].area * cell);
  out.push(mk(first, "Die Gesamtänderung umfasst alle Teile des Zeitraums.", "Du hast nur die erste Teilfläche eingetragen.", "flaeche.nur-erste", { tag: "nur Teil 1", rule: "Die Gesamtänderung umfasst alle Teilstücke des Zeitraums.", next: "Addiere auch die übrigen Teilflächen.", row: i0, short: "Alle Teile addieren." }));
  return out;
}

function flaecheLesen(level: Level, rng: Rng): Draft {
  const c = pickCtx(rng);
  const k = cellsOf(c, rng);
  const cell = rq(k.x * k.y);
  const signed = level > 1;
  const fn = fnOf(c, signed);
  let pw: Pw;
  let from: number | undefined;
  if (level === 1) {
    pw = pwSteps(rng, pick(rng, [2, 3]), 3, 5);
  } else {
    const target = pick(rng, [1, 1, 1, -1, -1, 0]);
    if (level === 2) {
      pw = until(() => pwA4(rng, pick(rng, ["dreieck-rechteck", "rechteck-dreieck", "trapez"] as const), coin(rng, 0.25)), (p) => sgn(pwIntegral(p)) === target && halfInt(pwIntegral(p)), (p) => halfInt(pwIntegral(p)));
    } else {
      const g = until(() => {
        const p = pwA4(rng, pick(rng, ["dreieck-rechteck", "trapez"] as const), coin(rng, 0.3));
        const a = Math.abs(p[1][0]);
        return { p, f: a >= 2 ? randInt(rng, 1, a - 1) : 0 };
      }, ({ p, f }) => f > 0 && sgn(pwIntegral(p, f, p[p.length - 1][0])) === target && pwPieces(p, f).length === 4 && pwPieces(p, f).every((q) => halfInt(q.area)),
      ({ p, f }) => f > 0 && pwPieces(p, f).length === 4 && pwPieces(p, f).every((q) => halfInt(q.area)));
      pw = g.p; from = g.f;
    }
  }
  const pieces = pwPieces(pw, from);
  const end = pw[pw.length - 1][0];
  const coordC = rateCoord(pw, c, fn, k, { from, label: true });
  const interval = from !== undefined ? ` Betrachtet wird der Zeitraum von t = ${t(rq(from * k.x))} ${c.tu} bis t = ${t(rq(end * k.x))} ${c.tu}.` : "";
  const intro: Content[] = [text(introRate(c, signed, fn, k) + interval), coordC];
  const tableStep = () => {
    const inst = level === 1
      ? "Berechne den Inhalt jeder gefärbten Fläche (mit Einheit)."
      : "Berechne den Inhalt jedes Teilstücks mit Vorzeichen.";
    const retry = level === 1
      ? `Das zweite Rechteck reicht von t = ${t(rq(pieces[1].x0 * k.x))} bis t = ${t(rq(pieces[1].x1 * k.x))} ${c.tu}. Seine Höhe liest du am Graphen ab.`
      : level === 2
        ? `Das erste Stück reicht von t = ${t(rq(pieces[0].x0 * k.x))} bis t = ${t(rq(pieces[0].x1 * k.x))} ${c.tu} und ist ein ${shapeOf(pieces[0])}. Rechne mit seinen beiden Höhen und der Breite.`
        : `Das erste Stück reicht von t = ${t(rq(pieces[0].x0 * k.x))} bis t = ${t(rq(pieces[0].x1 * k.x))} ${c.tu} und ist ein ${shapeOf(pieces[0])}. Seine Breite ist ${t(rq((pieces[0].x1 - pieces[0].x0) * k.x))} ${c.tu}; die Höhen liest du am Graphen ab.`;
    return hr(step(inst, [flaecheTable(pieces, c, k)],
      level === 1 ? `Das erste Rechteck ist ${t(rq((pieces[0].x1 - pieces[0].x0) * k.x))} ${c.tu} breit und ${t(rq(pieces[0].y0 * k.y))} ${ruText(c)} hoch. Welches Produkt trägst du ein?` : level === 2 ? `Der Zeitraum reicht bis t = ${t(rq(end * k.x))} ${c.tu} und zerfällt in ${pieces.length} Teilstücke. Woran erkennst du, ob ein Stück negativ zählt?` : `Das erste Stück beginnt bei t = ${t(rq(from! * k.x))} ${c.tu}. Welche Höhe liest du am Anfang und welche am Ende des Stücks ab?`,
      `Die Teilflächen: ${pieces.map((p) => t(rq(p.area * cell)) + " " + c.u).join("; ")}.`, flaecheWorked(pieces, c, k)), retry);
  };
  const vals = pieces.map((p) => rq(p.area * cell));
  const total = rq(vals.reduce((s, v) => s + v, 0));
  const tv = vals.filter((v) => Math.abs(v - total) > 1e-9);
  const tvText = tv.slice(0, 2).map((v) => `${t(v)} ${c.u}`).join(" und ");
  const totalRetry = tv.length >= 2
    ? level === 1
      ? vals.length === 2
        ? `Die Teilflächen sind ${tvText}. Welchen Gesamtinhalt erhältst du?`
        : `Die ersten beiden Teilflächen sind ${tvText}. Addiere sie und dann die übrigen.`
      : `Die ersten Teilflächen betragen ${tvText}. Zähle sie und die übrigen mit ihren Vorzeichen zusammen.`
    : "Addiere alle Teilflächen der Tabelle mit ihren Vorzeichen.";
  const totalStep = hr(step(level === 1 ? `Wie groß ist der Gesamtinhalt von t = 0 bis t = ${t(rq(end * k.x))} ${c.tu}?` : `Wie groß ist die Gesamtänderung des Bestands im Zeitraum (orientierter Flächeninhalt)?`, [{ t: "text", parts: ["Gesamt: ", num(total, { unit: c.u, mistakes: totalMistakes(pieces, k) })] }],
    level === 1 ? `Es sind ${pieces.length} gefärbte Flächen bis t = ${t(rq(end * k.x))} ${c.tu}. Welche Inhalte addierst du?` : `Die Tabelle reicht bis t = ${t(rq(end * k.x))} ${c.tu}. Mit welchem Vorzeichen geht ein Stück unterhalb der Achse ein?`,
    vals.map((v) => `${t(v)} ${c.u}`).join(" + ").replace(/\+ −/g, "−") + ` = ${t(total)} ${c.u}.`, [wl("Gesamtinhalt", level === 1 ? "Alle Teilflächen werden addiert." : "Die Teilflächen werden mit Vorzeichen addiert.", `A_{\\text{ges}}=${sumTex(vals, utex(c.u))}`)]), totalRetry);
  if (level === 1) {
    const cellText = `Eine ${c.qty} von ${t(cell)} ${c.u}`;
    const s1 = step("Was bedeutet die Fläche eines Kästchens?", [mcq(rng, {
      text: cellText,
    }, [
      { text: `Eine ${c.rateWord} von ${t(k.y)} ${ruText(c)}`, message: "Das ist die Höhe eines Kästchens. Die Fläche ist Höhe mal Breite.", why: "Du hast die Höhe eines Kästchens genommen, nicht seine Fläche.", tag: "nur die Höhe", short: "Fläche = Breite mal Höhe.", row: 0 } as Opt,
      { text: `Eine Dauer von ${t(k.x)} ${c.tu}`, message: "Das ist die Breite eines Kästchens. Die Fläche ist Höhe mal Breite.", why: "Du hast die Breite eines Kästchens genommen, nicht seine Fläche.", tag: "nur die Breite", short: "Fläche = Breite mal Höhe.", row: 0 } as Opt,
      { text: `Eine ${c.qty} von ${t(cell)} ${ruText(c)}`, message: `Rechne mit den Einheiten: ${c.tu} · ${ruText(c)} ergibt ${c.u}.`, why: "Der Zahlenwert stimmt, aber die Einheit nicht: Zeit mal Rate ergibt eine Menge.", tag: "falsche Einheit", short: "Zeit mal Rate = Menge.", row: 0 } as Opt,
    ], 4)], `Ein Kästchen ist ${t(k.x)} ${c.tu} breit und ${t(k.y)} ${ruText(c)} hoch. Was ergibt ${c.tu} · ${ruText(c)}?`, `Ein Kästchen steht für ${t(cell)} ${c.u}.`, [
      wl("Kästchen", `Ein Kästchen ist ${t(k.x)} ${c.tu} breit und ${t(k.y)} ${ruText(c)} hoch.`, `A=g\\cdot h=${tx(k.x)}\\,${utex(c.tu)}\\cdot ${tx(k.y)}\\,${ruTex(c)}=${tx(cell)}\\,${utex(c.u)}`),
    ]);
    return { context: `flaeche1 ${c.id}`, intro, steps: [s1, tableStep(), totalStep] };
  }
  const s3 = step("Vergleiche den Bestand am Ende des Zeitraums mit dem Bestand zu Beginn.", [{ t: "text", parts: [`Am Ende des Zeitraums ist ${c.stock} `, sel(["größer als", "kleiner als", "genauso groß wie"], total > 0 ? 0 : total < 0 ? 1 : 2), " zu Beginn."] }],
    `Rechne die ${pieces.length} Teilflächen bis t = ${t(rq(end * k.x))} ${c.tu} zusammen. Liegt das Ergebnis über oder unter 0?`, total > 0 ? "Die Gesamtänderung ist positiv: Der Bestand ist größer." : total < 0 ? "Die Gesamtänderung ist negativ: Der Bestand ist kleiner." : "Die Gesamtänderung ist 0: Der Bestand ist gleich.",
    [wl("Vorzeichen", total > 0 ? "Die Gesamtänderung ist positiv, der Bestand hat zugenommen." : total < 0 ? "Die Gesamtänderung ist negativ, der Bestand hat abgenommen." : "Die Gesamtänderung ist 0, der Bestand ist unverändert.", `A_{\\text{ges}}=${tx(total)}\\,${utex(c.u)}${total > 0 ? ">" : total < 0 ? "<" : "="}0`)]);
  return { context: `flaeche${level} ${c.id}`, intro, steps: [tableStep(), totalStep, s3] };
}

// ===========================================================================
// bestand-endbestand

function endbestand(level: Level, rng: Rng): Draft {
  if (level === 1) return endbestandL1(rng);
  if (level === 2) return endbestandL2(rng);
  return endbestandL3(rng);
}

function endbestandL1(rng: Rng): Draft {
  const c = pickCtx(rng);
  const neg = coin(rng);
  const mag = randInt(rng, c.mag[0], c.mag[1]);
  const r = neg ? -mag : mag;
  const dur = pick(rng, c.dur);
  const change = r * dur;
  const b0 = b0For(rng, c, neg ? -change : 0);
  const pw: Pw = [[0, r], [dur, r]];
  const piece = pwPieces(pw)[0];
  const fn = c.fnSig, V = c.stockFn;
  const intro: Content[] = [text(`${c.situation} Zu Beginn (t = 0) beträgt ${c.stock} ${t(b0)} ${c.u}. ${c.rateSentenceSig(fn)}`), rateCoord(pw, c, fn, { x: 1, y: 1 }, { auto: true, label: false })];
  const s1 = step(`Wie groß ist die Änderung des Bestands von t = 0 bis t = ${t(dur)} ${c.tu}?`, [{ t: "text", parts: ["Änderung: ", num(change, { unit: c.u, mistakes: neg ? [mk(-change, "Bei einer negativen Rate nimmt der Bestand ab.", "Du hast den Betrag eingetragen. Die Fläche liegt unterhalb der Zeitachse, die Änderung ist negativ.", "bestand.abnahme-vorzeichen", { tag: "Vorzeichen vergessen", rule: "Eine negative Rate ergibt eine negative Änderung.", next: "Setze ein Minus vor den Betrag der Änderung.", row: 0, short: "Negative Rate: Änderung negativ." })] : [] })] }],
    `Die Rate ist ${t(r)} ${ruText(c)} über ${t(dur)} ${c.tu}. Welche Fläche zwischen Graph und Zeitachse gehört dazu?`, `Änderung: ${t(change)} ${c.u}.`, [wl("Änderung", "Rate mal Zeitdauer, mit Vorzeichen der Rate.", al(pieceRows(piece, 1, unitsOf(c))))]);
  const s2 = hr(step(`Wie groß ist der Bestand bei t = ${t(dur)} ${c.tu}?`, [{ t: "text", parts: [`${V}(${t(dur)}) = `, num(b0 + change, { unit: c.u, mistakes: [mk(change, "Das ist nur die Änderung. Der Bestand schließt den Anfangsbestand ein.", "Du hast die Änderung als Bestand eingetragen.", "bestand.nur-aenderung", { tag: "Anfangsbestand fehlt", rule: "Bestand = Anfangsbestand + Änderung.", next: "Addiere zum Anfangsbestand die Änderung.", row: 0, short: "Bestand = Anfangsbestand + Änderung." }), ...(neg ? [mk(b0 - change, "Bei einer negativen Rate nimmt der Bestand ab.", "Du hast die Änderung zum Anfangsbestand addiert, obwohl sie negativ ist.", "bestand.abnahme-vorzeichen", { tag: "Vorzeichen vergessen", rule: "Eine negative Änderung wird abgezogen.", next: "Ziehe den Betrag der Änderung vom Anfangsbestand ab.", row: 0, short: "Negative Änderung: abziehen." })] : [])] })] }],
    `Der Anfangsbestand ist ${t(b0)} ${c.u}. Welchen Bestand erhältst du, wenn du die Änderung aus dem Schritt davor mit Vorzeichen dazurechnest?`, `${V}(${t(dur)}) = ${t(b0)} ${c.u} ${neg ? "−" : "+"} ${t(Math.abs(change))} ${c.u} = ${t(b0 + change)} ${c.u}.`,
    [wl("Bestand", "Bestand = Anfangsbestand + Änderung.", `${V}(${tx(dur)}\\,${utex(c.tu)})=${sumTex([b0, change], utex(c.u))}`)]), `Die Änderung beträgt ${t(change)} ${c.u}. Wird der Bestand dadurch größer oder kleiner?`);
  const s3 = step("Hat der Bestand zugenommen oder abgenommen?", [{ t: "text", parts: ["Der Bestand hat ", sel(["zugenommen", "abgenommen"], neg ? 1 : 0), "."] }],
    `Die Rate ist ${t(r)} ${ruText(c)}. Was bedeutet ihr Vorzeichen für den Bestand?`, neg ? "Die Rate ist negativ: Der Bestand nimmt ab." : "Die Rate ist positiv: Der Bestand nimmt zu.",
    [wl("Vorzeichen", neg ? "Die Rate ist negativ, der Bestand nimmt ab." : "Die Rate ist positiv, der Bestand nimmt zu.", `${fn}(t)=${tx(r)}\\,${ruTex(c)}${neg ? "<" : ">"}0`)]);
  return { context: `endbestand1 ${c.id} ${neg ? "ab" : "zu"}`, intro, steps: [s1, s2, s3] };
}

function endbestandL2(rng: Rng): Draft {
  const c = pickCtx(rng);
  const k = cellsOf(c, rng);
  const cell = rq(k.x * k.y);
  const fn = c.fnSig, V = c.stockFn;
  const g = retry(() => {
    const pw = pwA4(rng, pick(rng, ["dreieck-rechteck", "rechteck-dreieck", "trapez"] as const), coin(rng, 0.25));
    const T = pw[pw.length - 1][0];
    const valid: number[] = [];
    for (let ti = 1; ti <= T; ti++) if (halfInt(pwIntegral(pw, 0, ti))) valid.push(ti);
    if (valid.length < 4) return null;
    const times = [...valid].sort(() => rng() - 0.5).slice(0, 4).sort((a, b) => a - b);
    const cuts = [0, ...pwPieces(pw).map((p) => p.x1)];
    const minCum = Math.min(...[...cuts, ...times].map((x) => pwIntegral(pw, 0, x) * cell));
    return { pw, times, minCum };
  });
  const { pw, times, minCum } = g;
  const b0 = b0For(rng, c, -minCum);
  const rows = times.map((ti) => ({ ti, tt: rq(ti * k.x), change: rq(pwIntegral(pw, 0, ti) * cell), abs: rq(pwAbs(pw, 0, ti) * cell), parts: pwPieces(pw, 0, ti) }));
  const intro: Content[] = [text(`${c.situation} Zu Beginn (t = 0) beträgt ${c.stock} ${t(b0)} ${c.u}. ${c.rateSentenceSig(fn)} Ein Kästchen ist ${t(k.x)} ${c.tu} breit und ${t(k.y)} ${ruText(c)} hoch.`), rateCoord(pw, c, fn, k, { label: false })];
  const s1 = hr(step(`Berechne die Änderung des Bestands von t = 0 bis zum jeweiligen Zeitpunkt.`, [{
    t: "table", head: [[`t in ${c.tu}`], ["Änderung seit t = 0"]],
    rows: rows.map((r, i) => [[t(r.tt)], [num(r.change, { unit: c.u, mistakes: Math.abs(r.abs - r.change) > 1e-9 ? [mk(r.abs, "Liegt ein Stück unterhalb der Achse, wird es abgezogen, nicht addiert.", "Du hast alle Teilflächen als Beträge addiert. Orientiert zählen Stücke unterhalb der Achse negativ.", "bestand.betraege", { tag: "Beträge addiert", rule: "Orientiert wird: Stücke unterhalb der Achse werden abgezogen.", next: "Addiere die Teilflächen mit ihren Vorzeichen.", row: i, short: "Unterhalb der Achse abziehen." })] : [] })]]),
  }], `Bis t = ${t(rq(pw[pw.length - 1][0] * k.x))} ${c.tu} gehören zu jedem Zeitpunkt alle Flächen von 0 an. Welche Stücke liegen unterhalb der Achse?`, `Änderungen: ${rows.map((r) => t(r.change)).join("; ")} ${c.u}.`,
    rows.map((r) => wl(`t = ${t(r.tt)} ${c.tu}`, "Teilflächen von 0 bis t mit Vorzeichen addieren.", `${V}(${tx(r.tt)}\\,${utex(c.tu)})-${V}(0)=${sumTex(r.parts.map((p) => rq(p.area * cell)), utex(c.u))}`))), `Der erste Zeitpunkt ist t = ${t(rows[0].tt)} ${c.tu}. Addiere von t = 0 bis dorthin alle Teile mit Vorzeichen.`);
  const s2 = hr(step(`Der Anfangsbestand beträgt ${t(b0)} ${c.u}. Berechne den Bestand zu den Zeitpunkten.`, [{
    t: "table", head: [[`t in ${c.tu}`], ["Änderung"], ["Bestand"]],
    rows: rows.map((r, i) => [[t(r.tt)], [`${t(r.change)} ${c.u}`], [num(b0 + r.change, { unit: c.u, mistakes: [mk(r.change, "Das ist nur die Änderung. Der Bestand schließt den Anfangsbestand ein.", "Du hast die Änderung als Bestand eingetragen.", "bestand.nur-aenderung", { tag: "Anfangsbestand fehlt", rule: "Bestand = Anfangsbestand + Änderung.", next: "Addiere zum Anfangsbestand die Änderung.", row: i, short: "Bestand = Anfangsbestand + Änderung." })] })]]),
  }], `Der Anfangsbestand ist ${t(b0)} ${c.u}. Welche Änderung aus der Tabelle addierst du jeweils dazu?`, `Bestand: ${rows.map((r) => t(b0 + r.change)).join("; ")} ${c.u}.`,
    rows.map((r) => wl(`t = ${t(r.tt)} ${c.tu}`, "Bestand = Anfangsbestand + Änderung.", `${V}(${tx(r.tt)}\\,${utex(c.tu)})=${sumTex([b0, r.change], utex(c.u))}`))), `Der erste Bestand gehört zu t = ${t(rows[0].tt)} ${c.tu}. Rechne ${t(b0)} ${c.u} plus die Änderung dieser Zeile.`);
  return { context: `endbestand2 ${c.id}`, intro, steps: [s1, s2] };
}

function endbestandL3(rng: Rng): Draft {
  const c = pickCtx(rng);
  const g = retry(() => {
    const e = randInt(rng, c.mag[0], c.mag[1]);
    const z = randInt(rng, c.mag[0], c.mag[1]);
    const m = randInt(rng, 3, 8);
    const d1 = randInt(rng, 2, 4);
    const peak = e * m;
    const b0 = peak - z * d1;
    if (b0 < Math.max(4, c.b0[0] / 2) || b0 > c.b0[1] * 2 || e === z) return null;
    const extra = randInt(rng, 2, 5);
    return { e, z, m, d1, peak, b0, tz: d1 + m, tq: d1 + m + extra };
  });
  const { e, z, d1, peak, b0, tz, tq } = g;
  const V = c.stockFn, fn = c.fnSig;
  const pw: Pw = [[0, z], [d1, z], [d1, -e], [tq, -e]];
  const intro: Content[] = [text(`${c.situation} Zu Beginn (t = 0) beträgt ${c.stock} ${t(b0)} ${c.u}. ${c.rateSentenceSig(fn)}`), rateCoord(pw, c, fn, { x: 1, y: 1 }, { auto: true, label: true })];
  const ru = ruTex(c);
  const s1 = hr(step(`Wie groß ist der Bestand bei t = ${t(d1)} ${c.tu}?`, [{ t: "text", parts: [`${V}(${t(d1)}) = `, num(peak, { unit: c.u, mistakes: [mk(z * d1, "Das ist nur die Änderung. Der Bestand schließt den Anfangsbestand ein.", "Du hast die Änderung als Bestand eingetragen.", "bestand.nur-aenderung", { tag: "Anfangsbestand fehlt", rule: "Bestand = Anfangsbestand + Änderung.", next: "Addiere zum Anfangsbestand die Änderung.", row: 0, short: "Bestand = Anfangsbestand + Änderung." })] })] }],
    `Bis t = ${t(d1)} ${c.tu} gilt die Rate ${t(z)} ${ruText(c)}. Welche Fläche kommt zu ${t(b0)} ${c.u} hinzu?`, `${V}(${t(d1)}) = ${t(b0)} ${c.u} + ${t(z * d1)} ${c.u} = ${t(peak)} ${c.u}.`,
    [wl("Bestand", "Anfangsbestand plus Fläche des ersten Rechtecks.", `${V}(${tx(d1)}\\,${utex(c.tu)})=${sumTex([b0, z * d1], utex(c.u))}`)]), `Das erste Rechteck hat den Inhalt ${t(z * d1)} ${c.u}. Was musst du mit dem Anfangsbestand ${t(b0)} ${c.u} tun?`);
  const s2 = hr(step(`Zu welchem Zeitpunkt ist der Bestand aufgebraucht (gleich 0)?`, [{ t: "text", parts: ["t = ", num(tz, { unit: c.tu, mistakes: [mk(tz - d1, `Du hast ab t = ${t(d1)} ${c.tu} gerechnet: Der Zeitpunkt wird vom Beginn an gezählt.`, "Du hast die Dauer nach dem Wechsel der Rate eingetragen, nicht den Zeitpunkt.", "bestand.zeit-ab-wechsel", { tag: "Zeit ab Wechsel", rule: "Der Zeitpunkt wird immer vom Beginn (t = 0) an gezählt.", next: "Addiere zum Zeitpunkt des Ratenwechsels die Dauer.", row: 0, short: "Zeitpunkt vom Beginn an zählen." })] })] }],
    `Ab t = ${t(d1)} ${c.tu} fließt der Bestand mit ${t(e)} ${ruText(c)} ab. Wie lange dauert es bis 0?`, `Nach ${t(tz - d1)} ${c.tu} ab t = ${t(d1)} ${c.tu}, also bei t = ${t(tz)} ${c.tu}.`,
    [wl("Leer nach", "Bestand durch Abflussrate ergibt die Dauer ab t = " + t(d1) + ".", `${tx(peak)}\\,${utex(c.u)}-${tx(e)}\\,${ru}\\cdot x=0\\ \\Rightarrow\\ x=\\frac{${tx(peak)}\\,${utex(c.u)}}{${tx(e)}\\,${ru}}=${tx(tz - d1)}\\,${utex(c.tu)}`),
      wl("Zeitpunkt", "Zum Zeitpunkt des Wechsels addieren.", `t=${timeTex(d1, c)}+${timeTex(tz - d1, c)}=${timeTex(tz, c)}`)]), `Bis t = ${t(d1)} ${c.tu} ist der Bestand gewachsen. Teile den Bestand von dort durch die Abflussrate.`);
  const X = e * (tq - tz);
  const dEnd = tq - d1;
  const right = `0 ${c.u}, denn ab t = ${t(tz)} ${c.tu} ist nichts mehr vorhanden`;
  const s3 = step(`Wie groß ist der Bestand bei t = ${t(tq)} ${c.tu}?`, [mcq(rng, { text: right }, [
    { text: `−${t(X)} ${c.u}, denn ${t(peak)} ${c.u} − ${t(e)} ${ruText(c)} · ${t(dEnd)} ${c.tu} = −${t(X)} ${c.u}`, message: "Ein Bestand kann nicht negativ werden: Die Rechnung gilt nur, solange noch etwas da ist.", why: "Du hast einfach weitergerechnet, obwohl der Bestand schon aufgebraucht ist.", tag: "negativer Bestand", short: "Ein Bestand ist nie negativ.", row: 0 } as Opt,
    { text: `${t(X)} ${c.u}, denn der Betrag von ${t(peak)} ${c.u} − ${t(e)} ${ruText(c)} · ${t(dEnd)} ${c.tu} zählt`, message: "Beim Bestand gibt es keinen Betrag: Er ist hier einfach aufgebraucht.", why: "Du hast das negative Ergebnis in einen positiven Bestand umgedeutet.", tag: "Betrag gebildet", short: "Ein Bestand ist nie negativ.", row: 0 } as Opt,
  ], 3)], `Prüfe die Optionen am Graphen: Was ist bei t = ${t(tq)} ${c.tu} erreicht, und was gilt danach?`, `Der Bestand ist ab t = ${t(tz)} ${c.tu} aufgebraucht: ${V}(${t(tq)}) = 0 ${c.u}.`,
    [wl("Rechnung ohne Grenze", `Rein rechnerisch ergäbe sich ein negativer Wert.`, `${tx(peak)}\\,${utex(c.u)}-${tx(e)}\\,${ru}\\cdot ${tx(dEnd)}\\,${utex(c.tu)}=${tx(-X)}\\,${utex(c.u)}`),
      wl("Ergebnis", `Der Bestand war schon bei t = ${t(tz)} ${c.tu} aufgebraucht und kann nicht negativ werden.`, `${V}(${tx(tq)}\\,${utex(c.tu)})=0\\,${utex(c.u)}`)]);
  return { context: `endbestand3 ${c.id}`, intro, steps: [s1, s2, s3] };
}
const timeTex = (v: number, c: Pick<RateCtx, "tu">): string => `${tx(v)}\\,${utex(c.tu)}`;

// ===========================================================================
// bestand-extremzeitpunkt

/** Zeitoptionen (in Achsenwerten) mit Fehlerhinweisen */
export function timeOptions(rng: Rng, right: number, decoys: Opt2[], pool: number[], kx: number, tu: string, count = 4): Content & { t: "choice" } {
  const txt = (ti: number) => `t = ${t(rq(ti * kx))} ${tu}`;
  const used = new Set<number>([right]);
  const wrongs: Opt[] = [];
  for (const d of decoys) if (!used.has(d.at)) { used.add(d.at); wrongs.push({ text: txt(d.at), message: d.message, why: d.why, tag: d.tag, short: d.short, row: 0 }); }
  for (const p of [...pool].sort(() => rng() - 0.5)) if (!used.has(p) && wrongs.length < count - 1) { used.add(p); wrongs.push({ text: txt(p) }); }
  return mcq(rng, { text: txt(right) }, wrongs, count) as Content & { t: "choice" };
}
export interface Opt2 { at: number; message: string; why: string; tag: string; short: string }

function extremzeit(level: Level, rng: Rng): Draft {
  if (level === 1) return extremL1(rng);
  if (level === 2) return extremL2(rng);
  return extremL3(rng);
}

function extremL1(rng: Rng): Draft {
  const c = pickCtx(rng);
  const k = cellsOf(c, rng);
  const cell = rq(k.x * k.y);
  const mirror = coin(rng);
  const m = pick(rng, [1, 2]);
  const t0 = randInt(rng, 2, 4);
  const T = t0 + randInt(rng, 1, 3);
  const base: Pw = [[0, m * t0], [T, m * t0 - m * T]];
  const pw = mirror ? pwMirror(base) : base;
  const peakArea = rq((m * t0 * t0 / 2) * cell);
  const endArea = rq((m * (T - t0) * (T - t0) / 2) * cell);
  // Bestand ≥ 0 zu jeder Zeit
  const need = mirror ? peakArea : endArea - peakArea;
  const b0 = b0For(rng, c, need);
  const fn = c.fnSig, V = c.stockFn;
  const extremStock = rq(mirror ? b0 - peakArea : b0 + peakArea);
  const intro: Content[] = [text(`${c.situation} Zu Beginn (t = 0) beträgt ${c.stock} ${t(b0)} ${c.u}. ${c.rateSentenceSig(fn)} Ein Kästchen ist ${t(k.x)} ${c.tu} breit und ${t(k.y)} ${ruText(c)} hoch.`), rateCoord(pw, c, fn, k, { label: false })];
  const pool = [0, T, t0, ...[1, 2, 3, 4, 5, 6].filter((v) => v < T && v !== t0)];
  const s1 = step(mirror ? "Wann ist der Bestand am kleinsten?" : "Wann ist der Bestand am größten?", [timeOptions(rng, t0, [
    mirror
      ? { at: T, message: "Dort ist die Rate am größten, aber der Bestand hat vorher noch abgenommen: Er ist am kleinsten, wenn die Abnahme aufhört.", why: "Du hast die Stelle der größten Rate genommen, nicht die Stelle, an der die Rate das Vorzeichen wechselt.", tag: "größte Rate", short: "Extremal ist der Bestand beim Vorzeichenwechsel." }
      : { at: 0, message: "Dort nimmt der Bestand am stärksten zu, aber er wächst noch weiter: Er ist am größten, wenn die Zunahme aufhört.", why: "Du hast die Stelle der größten Rate genommen, nicht die Stelle, an der die Rate das Vorzeichen wechselt.", tag: "größte Rate", short: "Extremal ist der Bestand beim Vorzeichenwechsel." },
  ], pool, k.x, c.tu)], `Betrachte ${fn}(t) von t = 0 bis t = ${t(rq(T * k.x))} ${c.tu}. Wo wechselt die Rate das Vorzeichen?`, `Der Bestand ist ${mirror ? "am kleinsten" : "am größten"} bei t = ${t(rq(t0 * k.x))} ${c.tu}, wo die Rate das Vorzeichen wechselt.`,
    [wl("Vorzeichen der Rate", mirror ? "Bis zur Nullstelle der Rate nimmt der Bestand ab, danach nimmt er zu." : "Bis zur Nullstelle der Rate nimmt der Bestand zu, danach nimmt er ab.",
      `${fn}(t)${mirror ? "<" : ">"}0\\ \\text{für}\\ t<${tx(rq(t0 * k.x))}\\,${utex(c.tu)},\\quad ${fn}(t)${mirror ? ">" : "<"}0\\ \\text{für}\\ t>${tx(rq(t0 * k.x))}\\,${utex(c.tu)}`)]);
  const piece = pwPieces(pw, 0, t0)[0];
  const areaLine = Math.abs(peakArea - extremStock) > 1e-9
    ? `Die Fläche bis zum Extremzeitpunkt beträgt ${t(peakArea)} ${c.u}.`
    : `Die Fläche bis zum Extremzeitpunkt zählt mit dem Vorzeichen der Rate.`;
  const s2 = hr(step(mirror ? "Wie groß ist der kleinste Bestand?" : "Wie groß ist der größte Bestand?", [{ t: "text", parts: [`${V}(${t(rq(t0 * k.x))}) = `, num(extremStock, { unit: c.u, mistakes: [mk(peakArea, "Das ist nur die Änderung. Der Bestand schließt den Anfangsbestand ein.", "Du hast die Fläche als Bestand eingetragen.", "bestand.nur-aenderung", { tag: "Anfangsbestand fehlt", rule: "Bestand = Anfangsbestand + Änderung.", next: "Addiere zum Anfangsbestand die Änderung.", row: 1, short: "Bestand = Anfangsbestand + Änderung." }), mk(mirror ? b0 + peakArea : b0 - peakArea, mirror ? "Die Rate ist hier negativ: Die Fläche wird abgezogen." : "Bis zu dieser Stelle ist die Rate positiv: Die Fläche wird addiert.", "Das Vorzeichen der Fläche passt nicht zur Rate.", "bestand.vorzeichen", { tag: "Vorzeichen", rule: "Das Vorzeichen der Rate bestimmt das Vorzeichen der Fläche.", next: "Nimm die Fläche mit dem Vorzeichen der Rate.", row: 1, short: "Das Vorzeichen der Rate bestimmt das Vorzeichen." })] })] }],
    `Der Bestand startet bei ${t(b0)} ${c.u}. Zählt die Fläche bis zum Extremzeitpunkt positiv oder negativ?`, `${V}(${t(rq(t0 * k.x))}) = ${t(extremStock)} ${c.u}.`,
    [wl("Fläche bis zum Zeitpunkt", pieceText(piece), al(pieceRows(piece, 1, unitsOf(c), k))), wl("Bestand", "Bestand = Anfangsbestand + Änderung.", `${V}(${tx(rq(t0 * k.x))}\\,${utex(c.tu)})=${sumTex([b0, mirror ? -peakArea : peakArea], utex(c.u))}`)]), `${areaLine} Sie zählt ${mirror ? "negativ" : "positiv"}.`);
  // Schritt 3: stärkste Zu- oder Abnahme (Ort der größten bzw. kleinsten Rate: Anfang oder Ende)
  const ask = coin(rng) ? "zu" : "ab";
  // nicht gespiegelt: Rate am Anfang am größten, am Ende am kleinsten; gespiegelt umgekehrt
  const answerT = (ask === "zu") === !mirror ? 0 : T;
  const s3 = step(`Wann nimmt der Bestand am stärksten ${ask}?`, [timeOptions(rng, answerT, [{ at: t0, message: "Dort ist die Rate null: Der Bestand ändert sich nicht, er ist dort extremal.", why: "Du hast die Stelle des Vorzeichenwechsels genommen. Die stärkste Änderung ist dort, wo der Betrag der Rate am größten ist.", tag: "Vorzeichenwechsel", short: "Stärkste Änderung: größte bzw. kleinste Rate." }], pool, k.x, c.tu)],
    ask === "zu" ? `Der Zeitraum reicht bis t = ${t(rq(T * k.x))} ${c.tu}. Wo erreicht ${fn}(t) seinen größten Wert?` : `Der Zeitraum reicht bis t = ${t(rq(T * k.x))} ${c.tu}. Wo erreicht ${fn}(t) seinen kleinsten Wert?`,
    `Bei t = ${t(rq(answerT * k.x))} ${c.tu} ist die Rate ${ask === "zu" ? "am größten" : "am kleinsten"}.`,
    [wl("Rate ablesen", `Die Rate ist bei t = ${t(rq(answerT * k.x))} ${c.tu} ${ask === "zu" ? "am größten" : "am kleinsten"}.`, `${fn}(${tx(rq(answerT * k.x))}\\,${utex(c.tu)})=${tx(rq(pwAtCells(pw, answerT) * k.y))}\\,${ruTex(c)}`)]);
  return { context: `extrem1 ${c.id}${mirror ? " mirror" : ""} ${ask}`, intro, steps: [s1, s2, s3] };
}
const pwAtCells = (pw: Pw, x: number) => pwAt(pw, x);

/** Menge der ganzzahligen Zeitpunkte 0…T und Bestandsänderung (Kästchen) */
function cumAt(pw: Pw, ti: number): number { return pwIntegral(pw, 0, ti); }

function extremL2(rng: Rng): Draft {
  const c = pickCtx(rng);
  const k = cellsOf(c, rng);
  const cell = rq(k.x * k.y);
  const mirror = coin(rng);
  const fn = c.fnSig, V = c.stockFn;
  const q1 = pick(rng, ["größten", "kleinsten"] as const);
  const g = retry(() => {
    const h = randInt(rng, 2, 4), h2 = randInt(rng, 1, 4);
    const a = randInt(rng, 1, 3), p = randInt(rng, 1, 3), q = randInt(rng, 1, 3);
    const base: Pw = [[0, 0], [a, h], [a + p, 0], [a + p + q, -h2]];
    const pw = mirror ? pwMirror(base) : base;
    const T = a + p + q;
    const cum = Array.from({ length: T + 1 }, (_, i) => cumAt(pw, i));
    if (!pwOnGrid(pw)) return null;
    const best = (f: (x: number) => number, arr: number[]) => { const idx = arr.map((v, i) => [v, i] as const).sort((x, y) => f(y[0]) - f(x[0])); return idx[0][0] === idx[1][0] ? null : idx[0][1]; };
    const rate = Array.from({ length: T + 1 }, (_, i) => pwAtCells(pw, i));
    const maxStock = best((v) => v, cum), minStock = best((v) => -v, cum), maxRate = best((v) => v, rate), minRate = best((v) => -v, rate);
    if (maxStock === null || minStock === null || maxRate === null || minRate === null) return null;
    if (!cum.every(halfInt)) return null;
    if ((q1 === "größten" ? maxStock : minStock) === 0) return null;
    return { pw, T, cum, maxStock, minStock, maxRate, minRate, a, p };
  });
  const { pw, T, cum, maxStock, minStock, maxRate, minRate } = g;
  const q3 = pick(rng, ["zu", "ab"] as const);
  const stockAt = q1 === "größten" ? maxStock : minStock;
  const rateAt = q3 === "zu" ? maxRate : minRate;
  const minCum = Math.min(...cum) * cell;
  const b0 = b0For(rng, c, -minCum);
  const intro: Content[] = [text(`${c.situation} Zu Beginn (t = 0) beträgt ${c.stock} ${t(b0)} ${c.u}. ${c.rateSentenceSig(fn)} Ein Kästchen ist ${t(k.x)} ${c.tu} breit und ${t(k.y)} ${ruText(c)} hoch.`), rateCoord(pw, c, fn, k, { label: false })];
  const pool = Array.from({ length: T + 1 }, (_, i) => i);
  const decoyStock: Opt2[] = [
    { at: q1 === "größten" ? maxRate : minRate, message: `Dort ist die Rate am ${q1 === "größten" ? "größten" : "kleinsten"}. Der Bestand ist aber dort extremal, wo die Rate das Vorzeichen wechselt (oder am Rand des Zeitraums).`, why: "Du hast die Stelle der größten bzw. kleinsten Rate genommen, nicht die Stelle des Vorzeichenwechsels.", tag: "Rate statt Vorzeichenwechsel", short: "Extremal ist der Bestand beim Vorzeichenwechsel der Rate." },
  ];
  const s1 = step(`Wann ist der Bestand am ${q1}?`, [timeOptions(rng, stockAt, decoyStock, pool, k.x, c.tu)], `Der Zeitraum reicht bis t = ${t(rq(T * k.x))} ${c.tu}. Wo wechselt ${fn}(t) das Vorzeichen, und wie ist es am Rand?`, `Der Bestand ist am ${q1} bei t = ${t(rq(stockAt * k.x))} ${c.tu}.`,
    [wl("Verlauf des Bestands", "Der Bestand nimmt zu, solange die Rate positiv ist, und ab, solange sie negativ ist. Extremwerte liegen beim Vorzeichenwechsel oder an den Rändern.", al(pool.filter((i) => i > 0).map((i) => `${V}(${tx(rq(i * k.x))})-${V}(0)&=${tx(rq(cum[i] * cell))}\\,${utex(c.u)}`)))]);
  const ext = rq(b0 + cum[stockAt] * cell);
  const s2 = hr(step(`Wie groß ist der Bestand zu diesem Zeitpunkt, t = ${t(rq(stockAt * k.x))} ${c.tu}?`, [{ t: "text", parts: [`${V}(${t(rq(stockAt * k.x))}) = `, num(ext, { unit: c.u, mistakes: [mk(rq(cum[stockAt] * cell), "Das ist nur die Änderung. Der Bestand schließt den Anfangsbestand ein.", "Du hast die Änderung als Bestand eingetragen.", "bestand.nur-aenderung", { tag: "Anfangsbestand fehlt", rule: "Bestand = Anfangsbestand + Änderung.", next: "Addiere zum Anfangsbestand die Änderung.", row: 0, short: "Bestand = Anfangsbestand + Änderung." })] })] }],
    `Der Anfangsbestand ist ${t(b0)} ${c.u}. Welche Flächen von t = 0 bis zum Extremzeitpunkt addierst du mit Vorzeichen?`, `${V}(${t(rq(stockAt * k.x))}) = ${t(ext)} ${c.u}.`,
    [wl("Änderung", "Teilflächen bis zum Zeitpunkt mit Vorzeichen addieren.", `${V}(${tx(rq(stockAt * k.x))}\\,${utex(c.tu)})-${V}(0)=${sumTex(pwPieces(pw, 0, stockAt).map((p) => rq(p.area * cell)), utex(c.u))}`), wl("Bestand", "Bestand = Anfangsbestand + Änderung.", `${V}(${tx(rq(stockAt * k.x))}\\,${utex(c.tu)})=${sumTex([b0, rq(cum[stockAt] * cell)], utex(c.u))}`)]), `Die Änderung bis zu diesem Zeitpunkt beträgt ${t(rq(cum[stockAt] * cell))} ${c.u}. Was folgt daraus für den Bestand?`);
  const decoyRate: Opt2[] = [{ at: pwPieces(pw).map((p) => p.x1).find((x) => Math.abs(pwAtCells(pw, x)) < 1e-9 && x > 0 && x < T) ?? maxStock, message: "Dort wechselt die Rate das Vorzeichen: Der Bestand ist dort extremal, aber die Änderung ist am stärksten, wo die Rate am größten bzw. kleinsten ist.", why: "Du hast die Stelle des Vorzeichenwechsels genommen.", tag: "Vorzeichenwechsel", short: "Stärkste Änderung: größte bzw. kleinste Rate." }];
  const s3 = step(`Wann nimmt der Bestand am stärksten ${q3}?`, [timeOptions(rng, rateAt, decoyRate, pool, k.x, c.tu)], q3 === "zu" ? `Der Zeitraum reicht bis t = ${t(rq(T * k.x))} ${c.tu}. Wo erreicht ${fn}(t) seinen größten Wert?` : `Der Zeitraum reicht bis t = ${t(rq(T * k.x))} ${c.tu}. Wo erreicht ${fn}(t) seinen kleinsten Wert?`, `Bei t = ${t(rq(rateAt * k.x))} ${c.tu} ist die Rate ${q3 === "zu" ? "am größten" : "am kleinsten"}.`,
    [wl("Rate ablesen", `Die Rate ist bei t = ${t(rq(rateAt * k.x))} ${c.tu} ${q3 === "zu" ? "am größten" : "am kleinsten"}.`, `${fn}(${tx(rq(rateAt * k.x))}\\,${utex(c.tu)})=${tx(rq(pwAtCells(pw, rateAt) * k.y))}\\,${ruTex(c)}`)]);
  return { context: `extrem2 ${c.id}${mirror ? " mirror" : ""} ${q1} ${q3}`, intro, steps: [s1, s2, s3] };
}

function extremL3(rng: Rng): Draft {
  const c = pickCtx(rng, ["tank", "becken", "lager", "halle", "akku"]);
  const sc = c.mag[0] >= 10 ? 10 : c.mag[0] >= 5 ? 5 : 1;
  const bType = coin(rng); // true: Abfluss überwiegt anfangs (Bestand sinkt zuerst), false: Zufluss überwiegt anfangs
  const g = retry(() => {
    const ts = randInt(rng, 2, 5);
    const p = randInt(rng, 1, 2), q = randInt(rng, 0, 2);
    if (p + q === 0) return null;
    const z0 = randInt(rng, 1, 4);
    const diff = (p + q) * ts;
    const T = 2 * ts;
    // Fall A (bType): a fällt, z steigt; Fall B: z fällt, a steigt (jeweils mit Steigung p bzw. q)
    const a0 = z0 + diff;
    if (bType) {
      const aT = a0 - q * T;
      if (aT < 0) return null;
      return { ts, p, q, z0, a0, T, lines: { z: [z0, p], a: [a0, -q] } as Record<string, [number, number]> };
    }
    const zT = a0 - p * T;
    if (zT < 0) return null;
    return { ts, p, q, z0, a0, T, lines: { z: [a0, -p], a: [z0, q] } as Record<string, [number, number]> };
  });
  const { ts, T } = g;
  const [zc, zs] = g.lines.z, [ac, as_] = g.lines.a;
  const area = (ts * Math.abs(zc - ac) * sc) / 2;
  const b0 = b0For(rng, c, bType ? area : 0);
  const V = c.stockFn;
  const linStr = (c0: number, sl: number) => `${rq(c0 * sc)}${sl < 0 ? "-" : "+"}${Math.abs(rq(sl * sc))}*x`;
  const linTxt = (name: string, c0: number, sl: number) => sl === 0
    ? `${name}(t) = ${t(rq(c0 * sc))}`
    : `${name}(t) = ${t(rq(c0 * sc))} ${sl < 0 ? "−" : "+"} ${t(Math.abs(rq(sl * sc)))}·t`;
  const zStr = linStr(zc, zs), aStr = linStr(ac, as_);
  const ymax = Math.max(zc, ac, zc + zs * T, ac + as_ * T) * sc;
  const win = fitWin({ x0: 0, x1: T, y0: 0, y1: ymax });
  const coordC: Content = {
    t: "coord", ...win, xLabel: `t in ${c.tu}`, yLabel: `Rate in ${ruText(c)}`,
    graphs: [{ fn: zStr, label: "z", domain: [0, T] }, { fn: aStr, label: "a", domain: [0, T], color: "coral" }],
    areas: [{ fn: zStr, g: aStr, from: 0, to: ts, sign: "auto" }, { fn: zStr, g: aStr, from: ts, to: T, sign: "auto" }],
  };
  const sent = TWO[c.id];
  const intro: Content[] = [text(`${c.situation} Zu Beginn (t = 0) beträgt ${c.stock} ${t(b0)} ${c.u}. ${sent}`), coordC];
  const ru = ruTex(c);
  const rAt = rq((zc + zs * ts) * sc);
  const s1 = hr(step("Zu welchem Zeitpunkt sind die beiden Raten gleich groß?", [{ t: "text", parts: ["t = ", num(ts, { unit: c.tu })] }], `Die beiden Geraden laufen von t = 0 bis t = ${t(T)} ${c.tu}. Wo treffen sie sich?`, `Die Graphen schneiden sich bei t = ${t(ts)} ${c.tu}.`,
    [wl("Schnittstelle", "Beide Raten stimmen überein, wo sich die Graphen schneiden.", `z(${tx(ts)}\\,${utex(c.tu)})=a(${tx(ts)}\\,${utex(c.tu)})=${tx(rAt)}\\,${ru}`)]), `${linTxt("z", zc, zs)} und ${linTxt("a", ac, as_)}. Setze beide gleich.`);
  const kind = bType ? "kleinste" : "größte";
  const s2 = step("Wann ist der Bestand am größten bzw. am kleinsten? Entscheide für diesen Zeitpunkt.", [{ t: "text", parts: [`Zu diesem Zeitpunkt ist ${c.stock} am `, sel(["kleinsten", "größten"], bType ? 0 : 1), "."] }],
    `Vergleiche z(t) und a(t) von t = 0 bis t = ${t(T)} ${c.tu}. Welche Rate überwiegt vor der Schnittstelle?`, bType ? "Davor ist a(t) größer als z(t), danach kleiner: Der Bestand ist dort am kleinsten." : "Davor ist z(t) größer als a(t), danach kleiner: Der Bestand ist dort am größten.",
    [wl("Vorzeichen der Differenz", bType ? "Vor der Schnittstelle ist a(t) größer als z(t): Der Bestand nimmt ab, danach nimmt er zu." : "Vor der Schnittstelle ist z(t) größer als a(t): Der Bestand nimmt zu, danach nimmt er ab.", bType ? "a(t)>z(t)\\ \\text{für}\\ t<" + tx(ts) + ",\\quad a(t)<z(t)\\ \\text{für}\\ t>" + tx(ts) : "z(t)>a(t)\\ \\text{für}\\ t<" + tx(ts) + ",\\quad z(t)<a(t)\\ \\text{für}\\ t>" + tx(ts))]);
  const ext = rq(bType ? b0 - area : b0 + area);
  const dRate = rq(Math.abs(zc - ac) * sc);
  const areaLine = Math.abs(area - ext) > 1e-9
    ? `Das Dreieck zwischen den Graphen hat den Inhalt ${t(area)} ${c.u}.`
    : `Die Fläche zwischen den Graphen zählt mit ihrem Vorzeichen.`;
  const s3 = hr(step(`Wie groß ist der ${kind} Bestand?`, [{ t: "text", parts: [`${V}(${t(ts)}) = `, num(ext, { unit: c.u, mistakes: [mk(bType ? b0 + area : b0 - area, bType ? "Bis dahin überwiegt a(t): Die Fläche zwischen den Graphen wird abgezogen, nicht addiert." : "Bis dahin überwiegt z(t): Die Fläche zwischen den Graphen wird addiert, nicht abgezogen.", "Das Vorzeichen der Fläche passt nicht dazu, welche Rate überwiegt.", "bestand.fl-vorzeichen", { tag: "Vorzeichen der Fläche", rule: "Überwiegt z(t), wird addiert; überwiegt a(t), wird abgezogen.", next: "Ziehe die Fläche je nach Übergewicht ab oder addiere sie.", row: 0, short: "Überwiegt a(t), wird abgezogen; überwiegt z(t), wird addiert." }), mk(area, "Das ist nur die Fläche zwischen den Graphen. Der Bestand schließt den Anfangsbestand ein.", "Du hast die Änderung als Bestand eingetragen.", "bestand.nur-aenderung", { tag: "Anfangsbestand fehlt", rule: "Bestand = Anfangsbestand + Änderung.", next: "Addiere zum Anfangsbestand die Änderung.", row: 0, short: "Bestand = Anfangsbestand + Änderung." })] })] }],
    `Der Anfangsbestand ist ${t(b0)} ${c.u}. Welche Fläche zwischen den Graphen zählst du bis zur Schnittstelle?`, `${V}(${t(ts)}) = ${t(ext)} ${c.u}.`,
    [wl("Dreieck zwischen den Graphen", "Grundseite ist die Zeit bis zur Schnittstelle, Höhe der Unterschied der Raten bei t = 0.", `A=\\frac{g\\cdot h}{2}=\\frac{${tx(ts)}\\,${utex(c.tu)}\\cdot ${tx(dRate)}\\,${ru}}{2}=${tx(area)}\\,${utex(c.u)}`), wl("Bestand", `Bestand = Anfangsbestand ${bType ? "−" : "+"} Fläche.`, `${V}(${tx(ts)}\\,${utex(c.tu)})=${sumTex([b0, bType ? -area : area], utex(c.u))}`)]), `${areaLine} Wie kommst du von diesem Flächeninhalt zum ${bType ? "kleinsten" : "größten"} Bestand?`);
  return { context: `extrem3 ${c.id}${bType ? " A" : " B"}`, intro, steps: [s1, s2, s3] };
}
/** Sätze zu zwei Raten je Kontext */
const TWO: Record<string, string> = {
  tank: "Der Graph zeigt den Zufluss z(t) und den Abfluss a(t) in l/min.",
  becken: "Der Graph zeigt den Zufluss z(t) und den Abfluss a(t) in m³/h.",
  halle: "Der Graph zeigt die Zahl der Eintritte z(t) und der Austritte a(t) in Personen pro Stunde.",
  akku: "Der Graph zeigt die Ladeleistung z(t) und die Entladeleistung a(t) in kW.",
  lager: "Der Graph zeigt den Wareneingang z(t) und den Warenausgang a(t) in Stück pro Stunde.",
};

export const k12K3aPart1: BlockDef[] = [
  { id: "bestand-flaeche-lesen", levels: ALL, generate: flaecheLesen },
  { id: "bestand-endbestand", levels: ALL, generate: endbestand },
  { id: "bestand-extremzeitpunkt", levels: ALL, generate: extremzeit },
];
