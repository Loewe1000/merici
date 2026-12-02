// Jahrgang 12/13 · Kapitel 1.1 (Teil 1): gauss-stufenform-erkennen, gauss-stufenform-loesen, gauss-umformung-erlaubt,
// gauss-eliminationsschritt, gauss-geschickt. Siehe scratchpad q/DESIGN-KAP1.md.

import type { BlockDef, Content, Mistake, Rng, Step } from "../types";
import {
  vielfach, X, ANZ as _ANZ, ROWN, VX, backSteps, blk, byLevel, coin, elimMath, elimMistakes, scaledMath, opEqTex, fmt, isStufenform, lenChoice, mis, nTex, nn, nonzero, opText, pick,
  pickSol, randInt, retry, rowSlots, sample, sel, shuffle, step, sysShow, termTex, triBuild, tx, vlabel, vnames, wl, gcdN,
  classify, type Row, type Sys, type Elim,
} from "./util-k12-k1a";
import { sysRandom } from "./util-k12-k1a";

void _ANZ;
export const gaussB1: BlockDef[] = [];
/** Zahl für Tipps: negatives Vorzeichen als Bindestrich, damit es zur Anzeige im Aufgabentext passt */
const pnum = (v: number) => fmt(v).replace(/−/g, "-");
/** Zahl in einer Rechnung: negative Werte in Klammern */
const pf = (v: number) => (v < 0 ? `(${pnum(v)})` : pnum(v));
/** Koeffizient und Variable für Tipps: „3x“, „-x“, „2y“ (Koeffizient 1 wird weggelassen) */
const coefVar = (c: number, v: string) => (Math.abs(c) === 1 ? `${c < 0 ? "-" : ""}${v}` : `${pnum(c)}${v}`);
const LET = ["A", "B", "C", "D"];

/**
 * hintRetry für das Rückwärtseinsetzen: zeigt den ersten Rechenschritt mit den Zahlen der Aufgabe,
 * nennt aber nie die gesuchte Lösung. `backSteps` liegt in der gemeinsamen Datei und bleibt unverändert.
 */
export function withBackRetry(steps: Step[], tri: Sys, sol: readonly number[], names: readonly string[] = ROWN): Step[] {
  const nv = tri.length;
  const lab = vlabel(nv);
  /** Steht die gesuchte Zahl schon als eigenständige Zahl im Tipp? (Minus, Klammern und Leerzeichen zählen nicht als Ziffern.) */
  const hasNum = (text: string, v: number) => {
    const t = pnum(v).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^\\d,])${t}(?![\\d,]|,\\d)`).test(text);
  };
  return steps.map((s, k) => {
    const i = nv - 1 - k;
    const r = tri[i];
    if (!r) return s;
    const ai = r.a[i];
    const known = r.a.flatMap((v, j) => (j > i && v !== 0 ? [{ v, j }] : []));
    let retry: string | undefined;
    if (!known.length) {
      if (ai !== 1) {
        const full = `In Zeile ${names[i]} steht ${pnum(ai)}${lab[i]} = ${pnum(r.c)}. Teile beide Seiten durch ${pnum(ai)}.`;
        const bare = `In Zeile ${names[i]} steht vor ${lab[i]} die Zahl ${pnum(ai)}. Teile beide Seiten durch diese Zahl.`;
        retry = hasNum(full, sol[i]) ? (hasNum(bare, sol[i]) ? undefined : bare) : full;
      }
    } else {
      const cand = known.filter((o) => pnum(o.v * sol[o.j]) !== pnum(sol[i]));
      const texts = cand.map((o) => `In Zeile ${names[i]} wird ${pf(o.v)} · ${pf(sol[o.j])} = ${pnum(o.v * sol[o.j])} gerechnet. Was bleibt danach für ${lab[i]}?`);
      retry = texts.find((t) => !hasNum(t, sol[i]));
    }
    return retry ? { ...s, hintRetry: retry } : s;
  });
}

// ===========================================================================
// 1. gauss-stufenform-erkennen

const leadOf = (r: Row) => r.a.findIndex((v) => v !== 0);

/** Stufenform mit den gegebenen Anfangsvariablen je Zeile (Zeilen mit Nullen vor der führenden Variablen) */
function stufe(rng: Rng, nv: number, leads: number[], zero: number): Sys {
  return leads.map((lead, i) => {
    const a = new Array<number>(nv).fill(0);
    a[lead] = i === 0 ? nonzero(rng, 1, 4) : nonzero(rng, -4, 4);
    for (let j = lead + 1; j < nv; j++) a[j] = rng() < zero ? 0 : nonzero(rng, -4, 4);
    return { a, c: randInt(rng, -9, 12) };
  });
}

/** Fehler einbauen: eine Zeile bekommt vor ihrer führenden Variablen noch eine Variable (oder zwei Zeilen werden vertauscht) */
function breakStufe(rng: Rng, sys: Sys, swap: boolean): Sys {
  const out = sys.map((r) => ({ a: [...r.a], c: r.c }));
  if (swap && out.length >= 2) {
    const i = randInt(rng, 0, out.length - 2);
    [out[i], out[i + 1]] = [out[i + 1], out[i]];
    return out;
  }
  const r = randInt(rng, 1, out.length - 1);
  const col = randInt(rng, 0, leadOf(sys[r - 1]));
  out[r].a[col] = nonzero(rng, -4, 4);
  return out;
}

/** Warum ist das System keine Stufenform? (aus dem Aufbau gelesen, nicht aus der Erzeugung) */
function whyNot(sys: Sys, vars: readonly string[]): string {
  for (let i = 1; i < sys.length; i++) {
    const l = leadOf(sys[i]), p = leadOf(sys[i - 1]);
    if (l < p) return `Zeile ${ROWN[i]} beginnt mit ${vars[l]}, Zeile ${ROWN[i - 1]} aber nicht.`;
    if (l === p) return `In Zeile ${ROWN[i]} kommt ${vars[l]} noch vor.`;
  }
  return "";
}
const whyLong = (sys: Sys, vars: readonly string[]): string => {
  for (let i = 1; i < sys.length; i++) {
    const l = leadOf(sys[i]), p = leadOf(sys[i - 1]);
    if (l < p) return `Zeile ${ROWN[i]} beginnt schon mit ${vars[l]}, obwohl ${vars[l]} in Zeile ${ROWN[i - 1]} fehlt.`;
    if (l === p) return `Zeile ${ROWN[i]} beginnt wie Zeile ${ROWN[i - 1]} mit ${vars[l]}: ${vars[l]} wurde nicht eliminiert.`;
  }
  return "";
};
/** erstes Zeilenpaar, bei dem die Stufenform bricht */
function firstBreak(sys: Sys): { i: number; l: number; p: number } {
  for (let i = 1; i < sys.length; i++) {
    const l = leadOf(sys[i]), p = leadOf(sys[i - 1]);
    if (l <= p) return { i, l, p };
  }
  return { i: 1, l: leadOf(sys[1]), p: leadOf(sys[0]) };
}

const WRONG_RULES: { texts: string[]; message: string; why: string }[] = [
  { texts: ["Die Koeffizienten müssen alle 1 sein.", "Vor jeder Variablen muss die Zahl 1 stehen."], message: "Die Zahlen vor den Variablen dürfen beliebig sein.", why: "Für die Stufenform zählt nur, wo in jeder Zeile die erste Variable steht." },
  { texts: ["Jede Zeile muss alle Variablen enthalten.", "In jeder Gleichung müssen alle Variablen vorkommen."], message: "Fehlende Variablen sind erlaubt; es zählt, wo die erste Variable steht.", why: "Eine nicht hingeschriebene Variable hat den Koeffizienten 0." },
  { texts: ["Die rechten Seiten müssen nach unten kleiner werden.", "Die Zahlen auf der rechten Seite müssen von oben nach unten abnehmen."], message: "Die rechte Seite spielt für die Stufenform keine Rolle.", why: "Die Stufenform betrifft nur die linke Seite." },
  { texts: ["Es müssen genauso viele Gleichungen wie Variablen da sein.", "Die Anzahl der Gleichungen muss die Anzahl der Variablen sein."], message: "Auch mit weniger Gleichungen als Variablen kann Stufenform vorliegen.", why: "Die Stufenform hängt nicht von der Zeilenzahl ab." },
];

function stufenTask(rng: Rng, o: { nv: number; count: number; rowsFor: (valid: boolean, i: number) => number; nValid: number; zero: number; swapProb: number }) {
  const vars = vnames(o.nv);
  const validIdx = new Set(sample(rng, Array.from({ length: o.count }, (_, i) => i), o.nValid));
  const systems: { sys: Sys; ok: boolean }[] = [];
  for (let i = 0; i < o.count; i++) {
    const ok = validIdx.has(i);
    const rows = o.rowsFor(ok, i);
    const sys = retry(() => {
      // führende Variablen: streng aufsteigend, Zeile I beginnt bei der ersten Variablen, bei vier Variablen darf manchmal eine fehlen
      const all = Array.from({ length: o.nv }, (_, k) => k);
      let leads = all.slice(0, rows);
      if (rows < o.nv && coin(rng, 0.45)) leads = [0, ...sample(rng, all.slice(1), rows - 1).sort((p, q) => p - q)];
      const base = stufe(rng, o.nv, leads, o.zero);
      const out = ok ? base : breakStufe(rng, base, rng() < o.swapProb);
      return isStufenform(out) === ok ? out : null;
    });
    systems.push({ sys, ok });
  }
  return { vars, systems };
}

function stufenBlock(rng: Rng, level: 1 | 2 | 3) {
  const nv = level === 3 ? 4 : 3;
  const count = level === 1 ? 2 : 3;
  const t = retry(() => {
    const x = stufenTask(rng, {
      nv, count,
      nValid: level === 1 ? 1 : pick(rng, [1, 2]),
      rowsFor: () => (level === 1 ? 3 : level === 2 ? pick(rng, [2, 3]) : pick(rng, [3, 3, 4])),
      zero: level === 1 ? 0.2 : 0.35, swapProb: level === 3 ? 0.15 : 0.25,
    });
    // Stufe 2: mindestens ein System mit nur zwei Gleichungen
    if (level === 2 && !x.systems.some((s) => s.sys.length === 2)) return null;
    // keine zwei gleich aussehenden Systeme
    if (new Set(x.systems.map((s) => JSON.stringify(s.sys))).size < count) return null;
    return x;
  });
  const { vars, systems } = t;
  const labs = vlabel(nv);
  const answer = systems.flatMap((s, i) => (s.ok ? [i] : []));
  const bad = systems.findIndex((s) => !s.ok);
  const content: Content[] = [];
  systems.forEach((s, i) => { content.push(tx({ bold: LET[i] })); content.push(sysShow(s.sys, { vars })); });
  // Hinweise bei zu Unrecht gewählten Systemen
  const mistakes = systems.flatMap((s, i) => (s.ok ? [] : [{ option: i, message: `System ${LET[i]} ist keine Stufenform: ${whyNot(s.sys, labs)}`, why: "Die erste Variable einer Zeile muss weiter rechts stehen als die erste Variable der Zeile darüber.", next: "Markiere in jeder Zeile die erste Variable und vergleiche sie mit der Zeile darüber.", row: i, short: whyNot(s.sys, labs) }]));
  const forgot = systems.flatMap((s, i) => (s.ok ? [{ option: i, message: "Prüfe jedes System einzeln: Wo steht in jeder Zeile die erste Variable?", why: "Ein System in Stufenform wurde nicht angekreuzt.", next: "Vergleiche die erste Variable jeder Zeile mit der Zeile darüber.", row: i, short: "Hier steht in jeder Zeile die erste Variable weiter rechts." }] : []));
  const choiceA: Content = { t: "choice", options: systems.map((_, i) => LET[i]), answer, multiple: true, mistakes: [...mistakes, ...forgot] };
  const lines = systems.map((s, i) => wl(`System ${LET[i]}`, s.ok
    ? `In Zeile ${s.sys.map((r, k) => `${ROWN[k]} beginnt ${labs[leadOf(r)]}`).join(", ")}: jede Zeile beginnt eine Variable später. Stufenform.`
    : `Zeilenanfänge: ${s.sys.map((r, k) => `${ROWN[k]}: ${labs[leadOf(r)]}`).join(", ")}. ${whyNot(s.sys, labs)} Keine Stufenform.`, sysShow(s.sys, { vars, zeros: true }).tex));
  const sys0 = systems[0].sys;
  const l0 = leadOf(sys0[0]), l1 = leadOf(sys0[1]);
  const r1 = `In System A beginnt Zeile I mit ${coefVar(sys0[0].a[l0], labs[l0])}, Zeile II mit ${coefVar(sys0[1].a[l1], labs[l1])}. ${sys0.length >= 3 ? "Vergleiche dann Zeile II mit Zeile III." : "Damit hast du die Zeilen von System A verglichen."}`;
  const s1 = { ...step("Welche Systeme sind in Stufenform?", [...content, choiceA], `Sieh System A an: In Zeile I steht zuerst ${labs[leadOf(sys0[0])]} (Zahl ${fmt(sys0[0].a[leadOf(sys0[0])])}). Womit beginnt Zeile II?`,
    `In Stufenform: ${answer.map((i) => LET[i]).join(" und ")}.`, lines), hintRetry: r1 };
  // Stufe 2 und 3: zweiter Schritt (Begründung), bei Stufe 1 ebenfalls
  const rule = shuffle(rng, WRONG_RULES.filter((r) => level === 2 || r.texts[0] !== WRONG_RULES[3].texts[0])).slice(0, 3);
  const why = lenChoice(rng, [whyNot(systems[bad].sys, labs), whyLong(systems[bad].sys, labs)], rule.map((r) => ({ texts: r.texts, message: r.message, why: r.why, next: "Suche in der Zeile nach der Variablen, die schon weiter oben eliminiert sein sollte." })));
  const bp = firstBreak(systems[bad].sys);
  const r2 = bp.l === bp.p
    ? `In System ${LET[bad]} beginnt auch Zeile ${ROWN[bp.i]} mit ${labs[bp.l]} wie die Zeile darüber. Wie oft steht ${labs[bp.l]} dort als erste Variable?`
    : `In System ${LET[bad]} beginnt Zeile ${ROWN[bp.i - 1]} mit ${labs[bp.p]}, Zeile ${ROWN[bp.i]} mit ${labs[bp.l]}. Steht Zeile ${ROWN[bp.i]} damit weiter rechts?`;
  const s2 = { ...step(`Woran erkennst du, dass System ${LET[bad]} keine Stufenform hat?`, [sysShow(systems[bad].sys, { vars }), why],
    `Vergleiche die ${systems[bad].sys.length} Zeilenanfänge von System ${LET[bad]}: ${systems[bad].sys.map((r) => labs[leadOf(r)]).join(", ")}. Steht jede Zeile weiter rechts als die Zeile darüber?`, whyNot(systems[bad].sys, labs),
    [wl("Zeilenanfänge", `${systems[bad].sys.map((r, k) => `${ROWN[k]}: ${labs[leadOf(r)]}`).join(", ")}.`, sysShow(systems[bad].sys, { vars, zeros: true }).tex), wl("Begründung", whyNot(systems[bad].sys, labs))]), hintRetry: r2 };
  return { steps: [s1, s2], context: `stufe${level}` };
}
gaussB1.push(blk("gauss-stufenform-erkennen", byLevel((_l, r) => stufenBlock(r, 1), (_l, r) => stufenBlock(r, 2), (_l, r) => stufenBlock(r, 3))));

// ===========================================================================
// 2. gauss-stufenform-loesen

function loesenBlock(rng: Rng, level: 1 | 2 | 3) {
  const nv = level === 3 ? 4 : 3;
  const tri = retry(() => {
    let sol: number[];
    let fset: number[];
    if (level === 1) { sol = pickSol(rng, 3, 1, 4, { distinct: false }); fset = [1, 2, 3, 2]; }
    else if (level === 2) {
      const half = coin(rng, 0.45);
      sol = pickSol(rng, 3, -4, 4, { neg: true });
      if (half) { sol[2] = pick(rng, [0.5, -0.5, 1.5]); fset = [2, 4, 6]; } else fset = [1, 2, 3, 4];
    } else {
      sol = pickSol(rng, 4, -3, 4, { neg: coin(rng, 0.7) ? true : undefined });
      fset = [1, 2, 3];
    }
    const t = triBuild(rng, sol, { lead: 1, cmax: level === 1 ? 3 : 4, dmax: level === 1 ? 3 : 4, fset, zero: level === 1 ? 0.05 : 0.25, dneg: level >= 2 });
    if (t.some((r) => !Number.isInteger(r.c) || Math.abs(r.c) > 30)) return null;
    if (level === 1 && t.every((r) => r.a.every((v) => v >= 0))) { /* gut */ }
    if (level >= 2 && t.slice(0, -1).every((r, i) => r.a.every((v, j) => j <= i || v !== 0))) return null; // mindestens eine fehlende Variable
    return { t, sol };
  });
  const { t, sol } = tri;
  return { intro: [sysShow(t, { vars: vnames(nv) })], steps: withBackRetry(backSteps(t, sol), t, sol), context: `stufe${level}` };
}
gaussB1.push(blk("gauss-stufenform-loesen", byLevel((_l, r) => loesenBlock(r, 1), (_l, r) => loesenBlock(r, 2), (_l, r) => loesenBlock(r, 3))));

// ===========================================================================
// 3. gauss-umformung-erlaubt

interface Op { text: string; ok: boolean; kind: "zero" | "oneside" | "lose" | "ok"; }

const rn = (i: number) => ROWN[i];
function opPool(rng: Rng, level: 1 | 2 | 3): { allowed: Op[]; forbidden: Op[] } {
  const [a, b, c] = shuffle(rng, [0, 1, 2]);
  const k = pick(rng, [2, 3, 4, 5]), k2 = pick(rng, [2, 3, 4]);
  const allowedAll: Op[] = [
    { text: `${rn(a)} und ${rn(b)} tauschen`, ok: true, kind: "ok" },
    { text: `${rn(a)} mit ${k} multiplizieren`, ok: true, kind: "ok" },
    { text: `${rn(b)} durch ${rn(b)} + ${k2} · ${rn(c)} ersetzen`, ok: true, kind: "ok" },
    { text: `${rn(c)} durch ${rn(c)} − ${rn(a)} ersetzen`, ok: true, kind: "ok" },
    { text: `${rn(b)} mit −1 multiplizieren`, ok: true, kind: "ok" },
  ];
  if (level === 1) return { allowed: allowedAll, forbidden: [
    { text: `${rn(c)} mit 0 multiplizieren`, ok: false, kind: "zero" },
    { text: `${rn(b)} mit 0 multiplizieren`, ok: false, kind: "zero" },
  ] };
  if (level === 2) return { allowed: [...allowedAll, { text: `${rn(c)} durch ${rn(c)} + ${rn(b)} ersetzen`, ok: true, kind: "ok" }, { text: `${rn(a)} durch ${k} · ${rn(a)} ersetzen`, ok: true, kind: "ok" }], forbidden: [
    { text: `Nur die linke Seite von ${rn(b)} mit ${k} multiplizieren`, ok: false, kind: "oneside" },
    { text: `${rn(a)} durch ${rn(a)} − ${rn(a)} ersetzen`, ok: false, kind: "zero" },
    { text: `Auf der rechten Seite von ${rn(c)} nur ${k} addieren`, ok: false, kind: "oneside" },
    { text: `${rn(b)} nur auf der rechten Seite mit ${k2} multiplizieren`, ok: false, kind: "oneside" },
  ] };
  return { allowed: [
    { text: `${rn(b)} durch ${k} · ${rn(b)} + ${k2} · ${rn(a)} ersetzen`, ok: true, kind: "ok" },
    { text: `${rn(b)} durch ${rn(b)} − 0 · ${rn(a)} ersetzen`, ok: true, kind: "ok" },
    { text: `${rn(b)} durch ${rn(b)} + ${rn(c)} ersetzen`, ok: true, kind: "ok" },
    { text: `${rn(a)} durch −${k2} · ${rn(a)} + ${rn(c)} ersetzen`, ok: true, kind: "ok" },
    { text: `${rn(c)} durch ${k} · ${rn(c)} − ${k2} · ${rn(b)} ersetzen`, ok: true, kind: "ok" },
  ], forbidden: [
    { text: `${rn(b)} durch 0 · ${rn(b)} + ${k2} · ${rn(a)} ersetzen`, ok: false, kind: "lose" },
    { text: `${rn(b)} durch ${rn(a)} + ${rn(c)} ersetzen`, ok: false, kind: "lose" },
    { text: `${rn(c)} durch ${k} · ${rn(a)} − ${k2} · ${rn(b)} ersetzen`, ok: false, kind: "lose" },
    { text: `${rn(a)} durch ${rn(b)} − ${rn(c)} ersetzen`, ok: false, kind: "lose" },
  ] };
}

const OP_MSG: Record<Op["kind"], { message: (o: Op) => string; why: string }> = {
  zero: { message: () => "Mit 0 multipliziert entsteht 0 = 0. Die Gleichung ist verloren.", why: "Eine Umformung muss die Lösungsmenge erhalten. Nach der Multiplikation mit 0 sagt die Gleichung nichts mehr aus." },
  oneside: { message: () => "Beide Seiten müssen gleich behandelt werden.", why: "Wird nur eine Seite verändert, ist das eine andere Gleichung mit anderen Lösungen." },
  lose: { message: () => "Die Gleichung, die ersetzt wird, steckt im neuen System nicht mehr drin: Ihre Information geht verloren.", why: "Beim Ersetzen darf die alte Gleichung nur mit einem Faktor ungleich 0 weiterleben." },
  ok: { message: () => "Diese Umformung erhält die Lösungsmenge.", why: "Zeilen tauschen, mit einer Zahl ungleich 0 multiplizieren und Vielfache einer anderen Zeile addieren sind erlaubt." },
};
const REASON: Record<Exclude<Op["kind"], "ok">, { right: string[]; wrong: { texts: string[]; message: string }[] }> = {
  zero: {
    right: ["Es entsteht 0 = 0, die Gleichung geht verloren.", "Aus der Gleichung wird 0 = 0, ihre Information ist weg."],
    wrong: [
      { texts: ["Die Zahl 0 darf nicht multipliziert werden.", "Mit 0 darf man in der Mathematik nie rechnen."], message: "Mit 0 kann man multiplizieren, aber die Gleichung geht dabei verloren." },
      { texts: ["Man darf nur mit ganzen Zahlen größer 1 multiplizieren.", "Es dürfen nur Zahlen über 1 als Faktor stehen."], message: "Faktoren dürfen beliebig sein, solange sie nicht 0 sind." },
    ],
  },
  oneside: {
    right: ["Es entsteht eine andere Gleichung.", "Die Gleichung wird verändert, ihre Lösungen ändern sich.", "Die Seiten werden verschieden behandelt, so ist es eine andere Gleichung."],
    wrong: [
      { texts: ["Man darf nur die rechte Seite verändern.", "Man darf nur die rechte Seite einer Gleichung verändern, die linke nie."], message: "Beide Seiten werden gleich behandelt." },
      { texts: ["Die Gleichung wird zu 0 = 0.", "Es entsteht 0 = 0 und die Gleichung geht verloren."], message: "Hier entsteht keine Nullzeile; die Seiten sind nur verschieden behandelt." },
    ],
  },
  lose: {
    right: ["Die ersetzte Gleichung geht im neuen System verloren.", "Die alte Gleichung steckt im neuen System nicht mehr drin."],
    wrong: [
      { texts: ["Es darf nur addiert, nie subtrahiert werden.", "Man darf zwei Gleichungen nur addieren."], message: "Subtrahieren ist genauso erlaubt wie Addieren." },
      { texts: ["Zwei Gleichungen dürfen nie miteinander verrechnet werden.", "Man darf zwei Gleichungen nicht kombinieren."], message: "Gleichungen darf man verrechnen, solange die ersetzte Gleichung selbst erhalten bleibt." },
    ],
  },
};

function erlaubtBlock(rng: Rng, level: 1 | 2 | 3) {
  const sol = pickSol(rng, 3, -3, 4);
  const { sys } = sysRandom(rng, { sol, cmax: 3, mid: 99 });
  const pool = opPool(rng, level);
  const nForb = level === 1 ? pick(rng, [1, 1, 2]) : pick(rng, [1, 2, 2]);
  const nAllowed = (level === 1 ? 4 : 5) - nForb;
  const forbidden = sample(rng, pool.forbidden, nForb);
  // bei Stufe 1 zwei Mal „mit 0“ nur für verschiedene Zeilen (Texte sind verschieden)
  const all = shuffle(rng, [...sample(rng, pool.allowed, nAllowed), ...forbidden]);
  const answer = all.flatMap((o, i) => (o.ok ? [i] : []));
  const mistakes = [
    ...all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: OP_MSG[o.kind].message(o), why: OP_MSG[o.kind].why, next: "Frage dich: Bleibt die Information jeder Gleichung erhalten, und werden beide Seiten gleich behandelt?", row: 0, short: OP_MSG[o.kind].message(o) }])),
    ...all.flatMap((o, i) => (o.ok ? [{ option: i, message: "Prüfe jede Umformung: Bleiben alle Lösungen erhalten?", why: "Eine erlaubte Umformung wurde nicht angekreuzt.", next: "Lies die Umformung noch einmal und frage dich, ob Information verloren geht.", row: 0, short: "Diese Umformung ist erlaubt." }] : [])),
  ];
  const firstBad = all.find((o) => !o.ok)!;
  // Für diese Mehrfachwahl kein hintRetry: eine Begründung würde verraten, welche Option nicht angekreuzt werden darf.
  const s1 = step("Welche Umformungen sind erlaubt, ohne dass sich die Lösungsmenge ändert?", [sysShow(sys), { t: "choice", options: all.map((o) => o.text), answer, multiple: true, mistakes }],
    `Prüfe die erste Umformung „${all[0].text}“: Bleibt die Lösungsmenge gleich?`,
    `Erlaubt: ${answer.map((i) => all[i].text).join("; ")}.`,
    all.map((o) => wl(o.text, o.ok ? "Erlaubt: die Lösungsmenge bleibt erhalten." : OP_MSG[o.kind].message(o))));
  const bad = firstBad.kind as Exclude<Op["kind"], "ok">;
  const why = lenChoice(rng, REASON[bad].right, REASON[bad].wrong.map((w) => ({ texts: w.texts, message: w.message, why: "Das ist keine Regel für erlaubte Umformungen.", next: "Überlege, was mit der Lösungsmenge geschieht." })));
  const hintWhy = bad === "oneside"
    ? `Sieh dir „${firstBad.text}“ an: Wird die linke Seite genauso verändert wie die rechte?`
    : bad === "zero"
      ? `Sieh dir „${firstBad.text}“ an: Was steht nach der Umformung auf beiden Seiten?`
      : `Sieh dir „${firstBad.text}“ an: Steckt die alte Gleichung noch im neuen System?`;
  const s2 = step(`Warum ist „${firstBad.text}“ nicht erlaubt?`, [why], hintWhy, REASON[bad].right[0],
    [wl("Prüfen", `Die Umformung „${firstBad.text}“ verändert das System.`), wl("Begründung", REASON[bad].right[0])]);
  return { steps: [s1, s2], context: `l${level}` };
}
gaussB1.push(blk("gauss-umformung-erlaubt", byLevel((_l, r) => erlaubtBlock(r, 1), (_l, r) => erlaubtBlock(r, 2), (_l, r) => erlaubtBlock(r, 3))));

// ===========================================================================
// 4. gauss-eliminationsschritt

/** zwei Zeilen mit gewünschten Koeffizienten in der Spalte col; weitere Koeffizienten zufällig, rechte Seite aus der Lösung */
function twoRows(rng: Rng, col: number, ap: number, at: number, sol: number[]) {
  return retry(() => {
    const mk = (lead: number): Row => {
      const a = [0, 1, 2].map((j) => (j === col ? lead : rng() < 0.12 ? 0 : nonzero(rng, -3, 3)));
      return { a, c: a.reduce((s, v, j) => s + v * sol[j], 0) };
    };
    const P = mk(ap), T = mk(at);
    if (Math.abs(P.c) > 25 || Math.abs(T.c) > 25) return null;
    if (P.a.every((v, j) => j === col || v === 0)) return null;
    return { P, T };
  });
}

function elimBlock(rng: Rng, level: 1 | 2 | 3) {
  return retry(() => elimOnce(rng, level));
}
function elimOnce(rng: Rng, level: 1 | 2 | 3) {
  const col = level === 1 ? pick(rng, [0, 0, 1]) : pick(rng, [0, 1, 2]);
  const tIdx = pick(rng, [1, 2]);
  let ap: number, at: number;
  if (level === 1) { ap = 1; at = pick(rng, [2, 3, 4]); if (coin(rng, 0.3)) { ap = 2; at = pick(rng, [4, 6]); } if (coin(rng, 0.3)) at = -at; }
  else if (level === 2) { ap = pick(rng, [1, 1, -1]); at = pick(rng, [2, 3, 4]); if (at * ap > 0 === coin(rng, 0.7)) at = -at; }
  else { const pairs: [number, number][] = [[2, 3], [3, 2], [2, -3], [3, -2], [3, 4], [4, 3], [2, 5], [5, 2], [3, -4], [4, -3], [2, -5], [5, -2]]; [ap, at] = pick(rng, pairs); }
  const sol = pickSol(rng, 3, -3, 4);
  const { P, T } = twoRows(rng, col, ap, at, sol);
  const g = gcdN(Math.abs(ap), Math.abs(at));
  const ft = Math.abs(ap) / g, fq = Math.abs(at) / g;
  const op: "+" | "−" = ap * at > 0 ? "−" : "+";
  const s = op === "−" ? -1 : 1;
  const after: Row = { a: T.a.map((v, j) => ft * v + s * fq * P.a[j]), c: ft * T.c + s * fq * P.c };
  if (after.a[col] !== 0 || after.a.some((v) => Math.abs(v) > 20) || Math.abs(after.c) > 40) return null;
  const tn = ROWN[tIdx];
  const names = ["I", tn];
  const e: Elim = { t: 1, p: 0, ft, fq, op, before: T, pivotRow: P, after, col };
  const vlab = vlabel(3)[col];
  const same = ap * at > 0;
  const opSel = sel(["+", "−"], op === "+" ? 0 : 1, [{
    option: op === "+" ? 1 : 0, message: `Die ${vlab}-Glieder haben ${same ? "gleiche" : "verschiedene"} Vorzeichen.`,
    why: `Zwei Zahlen mit ${same ? "gleichem" : "verschiedenem"} Vorzeichen heben sich nur durch ${same ? "Subtrahieren" : "Addieren"} auf.`,
    next: "Was musst du tun, damit sich zwei Zahlen zu 0 aufheben?", row: 1, short: `Bei ${same ? "gleichen" : "verschiedenen"} Vorzeichen ${same ? "subtrahierst" : "addierst"} du.`,
  } as never]);
  const facMist = (own: number, other: number): Mistake[] => {
    const out: Mistake[] = [];
    const add = (v: number, message: string, why: string, short: string) => { if (v !== own && !out.some((x) => x.value === v)) out.push(mis(v, message, why, "Vergleiche die beiden Zahlen vor " + vlab + ": Mit welchem Faktor werden sie gleich groß?", 0, short)); };
    if (own !== 1) add(1, `Mit Faktor 1 bleibt ${vlab} noch stehen.`, `Nach dem Verrechnen sind die ${vlab}-Glieder nicht gleich groß.`, `Mit 1 fällt ${vlab} nicht weg.`);
    if (other !== own) add(other, "Die Faktoren stehen vor der jeweils anderen Zeile.", "Du hast die Faktoren vertauscht.", `Dieser Faktor gehört zur anderen Zeile.`);
    if (level === 3) { add(-own, "Die Faktoren sollen positiv sein; das Vorzeichen steckt in „+“ bzw. „−“.", "Ein negativer Faktor und die Rechenart würden sich doppeln.", "Wähle positive Faktoren und dann + oder −."); add(own * 2, "Das würde auch gehen, aber es geht mit kleineren Faktoren.", "Beide Faktoren lassen sich noch durch dieselbe Zahl teilen.", "Suche die kleinsten Faktoren."); }
    return out;
  };
  const opLine = level === 3
    ? tx(nn(ft, facMist(ft, fq)), ` · ${tn} `, opSel, " ", nn(fq, facMist(fq, ft)), " · I")
    : tx(`${tn} `, opSel, " ", nn(fq, facMist(fq, 1)), " · I");
  const exp1 = opText(tn, "I", ft, fq, op);
  const common = (Math.abs(ap) / g) * Math.abs(at);
  const step1 = { ...step(
    level === 3 ? `Bilde mit möglichst kleinen positiven Faktoren eine neue Zeile ${tn}, in der ${vlab} wegfällt.` : `Bilde eine neue Zeile ${tn}, in der ${vlab} wegfällt.`,
    [opLine],
    `Vor ${vlab} stehen in I die ${fmt(ap)} und in ${tn} die ${fmt(at)}. Welche Faktoren machen beide Zahlen gleich groß?`, exp1,
    [
      wl("Koeffizienten vergleichen", `Vor ${vlab} steht ${nTex(ap).replace("-", "−")} in I und ${nTex(at).replace("-", "−")} in ${tn}.`, `\\text{I}: ${nTex(ap)}${vlab} \\qquad \\text{${tn}}: ${nTex(at)}${vlab}`),
      wl("Operation wählen", ft === 1 ? `${vielfach(fq, "I", op)}.` : `${tn} wird mit ${ft}, I mit ${fq} vervielfacht, dann ${op === "−" ? "subtrahierst" : "addierst"} du.`, opEqTex(tn, "I", ft, fq, op)),
    ],
  ), hintRetry: level === 3
    ? `Vor ${vlab} stehen in I die ${pnum(ap)} und in ${tn} die ${pnum(at)}. Beide Vielfachen werden ${pnum(common)} groß.`
    : level === 2
      ? `Rechne mit den Beträgen: Mit I mal ${fq - 1} steht vor ${vlab} der Betrag ${Math.abs(ap) * (fq - 1)}, in ${tn} aber ${Math.abs(at)}. Wie musst du den Faktor ändern? Haben ${fmt(ap)} und ${fmt(at)} gleiche oder verschiedene Vorzeichen, also plus oder minus?`
      : `Probiere es: Mit I mal ${fq - 1} steht vor ${vlab} der Betrag ${Math.abs(ap) * (fq - 1)}, in ${tn} aber ${Math.abs(at)}. Wie musst du den Faktor ändern? Ob du plus oder minus brauchst, zeigt der Hinweis.` };
  const slots = rowSlots(after, VX, { mist: (c) => elimMistakes(e, c, names) });
  const tCoef = e.before.a[e.col], pCoef = e.pivotRow.a[e.col];
  const step2 = { ...step(
    `Berechne die neue Zeile ${tn}′ = ${exp1}.`,
    [sysShow([{ l: slots.l, r: slots.r }], { names: [`${tn}′`] })],
    `In ${tn} steht rechts ${pnum(e.before.c)}, in I rechts ${pnum(e.pivotRow.c)}. Wie verrechnest du diese beiden Zahlen in ${tn}′?`,
    X(`${tn}′: ${termTex(after.a, VX, true)} = ${fmt(after.c)}`),
    [wl("Vielfache bilden", ft === 1 ? `Jede Zahl von I wird mit ${fq} multipliziert.` : `Jede Zahl von ${tn} mit ${ft}, jede Zahl von I mit ${fq}.`, scaledMath(e, names, VX)), wl("Zeilen verrechnen", "Dann werden die Zahlen stellenweise verrechnet, auch rechts.", elimMath(e, names, VX))],
  ), hintRetry: `In der Spalte von ${vlab}: ${pf(ft * tCoef)} ${op} ${pf(fq * pCoef)} = 0. Rechne die rechte Seite mit derselben Rechnung.` };
  return { intro: [sysShow([P, T], { names })], steps: [step1, step2], context: `l${level}` };
}
gaussB1.push(blk("gauss-eliminationsschritt", byLevel((_l, r) => elimBlock(r, 1), (_l, r) => elimBlock(r, 2), (_l, r) => elimBlock(r, 3))));

// ===========================================================================
// 5. gauss-geschickt

const XV = ["x", "y", "z"];
const rowsWith = (sys: Sys, col: number) => sys.flatMap((r, i) => (r.a[col] !== 0 ? [i] : []));
const listRows = (idx: number[]) => idx.map((i) => ROWN[i]).join(" und ");

/** System mit vorgegebenen Nullstellen (Zeile, Spalte) und Lösung; übrige Koeffizienten ≠ 0 */
function zeroSys(rng: Rng, zeros: [number, number][], sol: number[], o: { cmax?: number; lead1?: number } = {}): Sys {
  return retry(() => {
    const sys: Sys = [0, 1, 2].map((i) => {
      const a = [0, 1, 2].map((j) => (zeros.some(([zr, zc]) => zr === i && zc === j) ? 0 : nonzero(rng, -(o.cmax ?? 3), o.cmax ?? 3)));
      return { a, c: a.reduce((s, v, j) => s + v * sol[j], 0) };
    });
    if (sys.some((r) => Math.abs(r.c) > 25)) return null;
    if (new Set(sys.map((r) => r.a.join())).size < 3) return null;
    return classify(sys).kind === "one" ? sys : null;
  });
}

function geschicktL1(rng: Rng) {
  const sol = pickSol(rng, 3, -3, 4);
  const two = coin(rng);
  const sys = zeroSys(rng, two ? [[0, 0]] : [[0, 0], [2, 0]], sol);
  const withX = rowsWith(sys, 0);
  const content: Content[] = [{ t: "choice", options: ["I", "II", "III"], answer: withX, multiple: true, mistakes: [
    ...(sys[0].a[0] === 0 ? [{ option: 0, message: "In Zeile I steht kein x.", why: "Oben muss die Zeile stehen, in der die Variable noch vorkommt, die du zuerst eliminierst.", next: "Suche die Zeilen, in denen x vorkommt.", row: 0, short: "Zeile I enthält kein x." }] : []),
    ...withX.map((i) => ({ option: i, message: "Prüfe in jeder Zeile, ob x vorkommt.", why: "Eine Zeile mit x wurde nicht angekreuzt.", next: "Gehe Zeile für Zeile durch und achte auf fehlende Variablen.", row: 0, short: `Zeile ${ROWN[i]} enthält x.` })),
  ] }];
  const s1 = step("Du willst x eliminieren. Welche Zeilen kannst du nach oben tauschen, damit x in der ersten Zeile steht?", content, `Vor x steht in Zeile I die ${fmt(sys[0].a[0])}. Welche weiteren Zeilen enthalten x noch?`,
    `${withX.length > 1 ? "Zeilen" : "Zeile"} ${listRows(withX)} ${withX.length > 1 ? "enthalten" : "enthält"} x.`, [wl("Zeilen mit x suchen", `Vor x steht in I die Zahl 0: x kommt in ${listRows(withX).replace(/^/, withX.length > 1 ? "den Zeilen " : "Zeile ")} vor.`, sysShow(sys, { zeros: true }).tex), wl("Tauschen", `Eine dieser Zeilen kommt nach oben, I rutscht nach unten.`)]);
  const steps = withX.length - 1;
  const s2 = step("Wie viele Eliminationsschritte brauchst du danach noch, bis x nur noch in der ersten Zeile steht?", [tx("Anzahl: ", nn(steps, [mis(withX.length, "Die oberste Zeile musst du nicht mehr verändern.", "Du hast auch die Zeile mitgezählt, die oben steht.", "Zähle nur Zeilen, aus denen x noch verschwinden muss.", 0, "Die Zeile oben bleibt, wie sie ist.")], { decimal: false }))],
    `Nach dem Tausch steht x oben. In wie vielen Zeilen kommt x jetzt noch vor?`, `${steps}`,
    [wl("Zeilen zählen", `x kommt in ${withX.length} ${withX.length === 1 ? "Zeile" : "Zeilen"} vor.`), wl("Schritte", steps === 0 ? "Nur die oberste Zeile enthält x: Nichts mehr zu eliminieren." : `Aus ${steps === 1 ? "der anderen Zeile" : "den anderen Zeilen"} muss x noch verschwinden: ${steps} Schritt.`)]);
  return { steps: [s1, s2], intro: [sysShow(sys)], context: "tauschen" };
}

function geschicktL2(rng: Rng) {
  const sol = pickSol(rng, 3, -3, 4);
  const sys = retry(() => {
    const unit = randInt(rng, 0, 2);
    const s = zeroSys(rng, [], sol, { cmax: 4 });
    s.forEach((r, i) => { r.a[0] = i === unit ? pick(rng, [1, -1]) : nonzero(rng, 2, 4) * pick(rng, [1, -1]); r.c = r.a.reduce((q, v, j) => q + v * sol[j], 0); });
    if (s.some((r) => Math.abs(r.c) > 25 || r.a.some((v) => v === 0))) return null;
    if (classify(s).kind !== "one") return null;
    if (s.slice().sort((p, q) => Math.abs(p.a[0]) - Math.abs(q.a[0]))[0].a[0] ** 2 !== 1) return null;
    if (s[0].a[0] < 0 && coin(rng, 0.7)) return null;
    return s;
  });
  const unit = sys.findIndex((r) => Math.abs(r.a[0]) === 1);
  const coefs = sys.map((r) => r.a[0]);
  const s1 = step("Welche Zeile nimmst du als oberste, damit du mit möglichst kleinen Faktoren auskommst?",
    [{ t: "choice", options: ["I", "II", "III"], answer: [unit], mistakes: [0, 1, 2].filter((i) => i !== unit).map((i) => ({ option: i, message: `In Zeile ${ROWN[i]} steht vor x die ${fmt(Math.abs(coefs[i]))}.`, why: "Mit diesem Koeffizienten müsstest du die anderen Zeilen mit großen Faktoren vervielfachen.", next: "Suche die Zeile, in der vor x die Zahl 1 oder −1 steht.", row: 0, short: `Vor x steht ${fmt(coefs[i])}.` }))
    }], `Vor x stehen in den Zeilen die Zahlen ${coefs.map((c, i) => `${ROWN[i]}: ${fmt(c)}`).join(", ")}. Mit welcher rechnest du am leichtesten?`, `Zeile ${ROWN[unit]}: vor x steht ${fmt(coefs[unit])}.`,
    [wl("Koeffizienten von x", `${coefs.map((c, i) => `${ROWN[i]}: ${fmt(c)}`).join(", ")}.`, sysShow(sys, { zeros: true }).tex), wl("Auswahl", `Mit ${fmt(coefs[unit])} als Pivot sind die Faktoren die Beträge der anderen Koeffizienten.`)]);
  const others = [0, 1, 2].filter((i) => i !== unit);
  const R = pick(rng, others);
  const op: "+" | "−" = sys[R].a[0] * sys[unit].a[0] > 0 ? "−" : "+";
  const ans = Math.abs(sys[R].a[0]);
  const s2 = step(`Zeile ${ROWN[unit]} steht oben. Mit welchem Faktor bildest du ${ROWN[R]} ${op} ☐ · ${ROWN[unit]}, damit x wegfällt?`, [tx(`${ROWN[R]} ${op} `, nn(ans, [mis(Math.abs(sys[others.find((i) => i !== R)!].a[0]), "Das ist der Koeffizient aus der anderen Zeile.", "Du hast die falsche Zeile abgelesen.", `Lies die Zahl vor x in Zeile ${ROWN[R]} ab.`, 0, `In ${ROWN[R]} steht vor x die ${fmt(sys[R].a[0])}.`)]), ` · ${ROWN[unit]}`)],
    `Vor x stehen in ${ROWN[R]} die ${fmt(sys[R].a[0])} und in ${ROWN[unit]} die ${fmt(sys[unit].a[0])}. Welcher Faktor macht beide gleich groß?`, `${ROWN[R]} ${op} ${ans} · ${ROWN[unit]}`,
    [wl("Koeffizienten", `Vor x steht ${fmt(sys[R].a[0])} in ${ROWN[R]} und ${fmt(sys[unit].a[0])} in ${ROWN[unit]}.`), wl("Faktor", `Das ${ans}-Fache von ${ROWN[unit]} ${op === "−" ? "subtrahierst" : "addierst"} du.`, `\\text{${ROWN[R]}}' = \\text{${ROWN[R]}} ${op === "−" ? "-" : "+"} ${ans === 1 ? "" : ans + "\\cdot "}\\text{${ROWN[unit]}}`)]);
  return { steps: [s1, s2], intro: [sysShow(sys)], context: "pivot" };
}

function geschicktL3(rng: Rng) {
  const sol = pickSol(rng, 3, -3, 4);
  const col = randInt(rng, 0, 2);
  const patB = coin(rng, 0.3);
  const rr = sample(rng, [0, 1, 2], 2);
  const sys = zeroSys(rng, patB ? [[rr[0], col], [rr[1], col]] : [[rr[0], col]], sol);
  const cnt = [0, 1, 2].map((c) => rowsWith(sys, c).length);
  const names = XV;
  const ex = cnt[col] - 1;
  const mistakes = [0, 1, 2].filter((c) => c !== col).map((c) => ({ option: c, message: `${names[c]} kommt in ${["keiner", "einer", "zwei", "allen drei"][cnt[c]]} ${cnt[c] === 1 ? "Zeile" : cnt[c] === 3 ? "Zeilen" : "Zeilen"} vor.`, why: `Für ${names[c]} musst du mehr Zeilen verändern als nötig.`, next: "Zähle, in wie vielen Zeilen jede Variable vorkommt.", row: 0, short: `${names[c]} steht in ${cnt[c]} Zeilen.` }));
  const s1 = step("Mit welcher Variablen beginnst du am besten, damit du möglichst wenige Zeilen verändern musst?", [{ t: "choice", options: ["x", "y", "z"], answer: [col], mistakes }],
    `Zähle für die 3 Variablen x, y und z, in wie vielen Zeilen sie jeweils vorkommen. Welche Zahl ist am kleinsten?`, `${names[col]} (kommt in ${cnt[col]} ${cnt[col] === 1 ? "Zeile" : "Zeilen"} vor).`,
    [wl("Zeilen zählen", `Anzahl der Zeilen je Variable: x: ${cnt[0]}, y: ${cnt[1]}, z: ${cnt[2]}.`, sysShow(sys, { zeros: true }).tex), wl("Wahl", `${names[col]} kommt in den wenigsten Zeilen vor.`)]);
  const s2 = step(`Du beginnst mit ${names[col]}. Wie viele Zeilen musst du dafür verändern?`, [tx("Anzahl: ", nn(ex, [mis(cnt[col], "Eine Zeile bleibt als Pivot unverändert.", "Du hast die Pivotzeile mitgezählt.", "Zähle nur Zeilen, aus denen die Variable noch verschwinden muss.", 0, "Die Pivotzeile bleibt, wie sie ist."), ...(ex === 1 ? [mis(2, "Eine Zeile enthält die Variable gar nicht.", "Du hast eine Zeile mitgezählt, die nichts mehr eliminieren muss.", "Prüfe, in welchen Zeilen die Variable wirklich steht.", 0, "Dort, wo die Variable fehlt, ist nichts zu tun.")] : [])], { decimal: false }))],
    `In Zeile ${ROWN[rowsWith(sys, col)[0]]} steht vor ${names[col]} die ${fmt(sys[rowsWith(sys, col)[0]].a[col])}. In wie vielen Zeilen steht ${names[col]} insgesamt?`, `${ex}`,
    [wl("Zeilen mit " + names[col], `${names[col]} kommt in ${cnt[col]} ${cnt[col] === 1 ? "Zeile" : "Zeilen"} vor.`), wl("Veränderte Zeilen", ex === 0 ? "Eine einzelne Zeile bleibt: nichts zu eliminieren." : `Eine Zeile bleibt als Pivot, ${ex === 1 ? "die andere" : "die anderen"} ${ex === 1 ? "wird" : "werden"} verändert: ${ex}.`)]);
  return { steps: [s1, s2], intro: [sysShow(sys)], context: patB ? "einmal" : "zweimal" };
}
gaussB1.push(blk("gauss-geschickt", byLevel((_l, r) => geschicktL1(r), (_l, r) => geschicktL2(r), (_l, r) => geschicktL3(r))));
