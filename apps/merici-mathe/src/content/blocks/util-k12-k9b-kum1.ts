// Jahrgang 12/13 · Kapitel 9.4 (Datei b, Teil 1): binkum-ereignis-schreibweise, binkum-umformen, binkum-tabelle-ablesen.
// Siehe scratchpad q/DESIGN-KAP9.md (9.4). Bausteine: util-k12-k9.ts, util-k12-k9a.ts, util-k12-k9b.ts, util-k12-k8.ts.

import type { BlockDef, Content, Mistake, Rng } from "../types";
import { text, wl, retry } from "./util-k12-k8";
import { binomCdf } from "./util-k12-k9";
import { step } from "./util-k12-k9a";
import { keyless } from "@schule/luecken/src/content/helpers";
import {
  blkSafe, type Draft, F, FB, type Form, type FormBtw, choiceFixed, dollar, f4, fml, formOptions, formSet, formText, formTex, formWords, nf, nx, pick, pm, randInt, repOf, repText, repTex, r4, sample, sameSet, shuffle, t4, cumTable,
} from "./util-k12-k9b";

export const numberLine = (n: number, marks: number[]): Content => ({
  t: "numberline", line: { start: 0, end: n, step: 1, labelEvery: n > 12 ? 2 : 1 }, marks: marks.map((v) => ({ value: v, label: "●" })),
});

// ===========================================================================
// binkum-ereignis-schreibweise

/**
 * Zahlenstrahl mit allen Trefferzahlen 0 … n als Punkte; set = Trefferzahlen des Ereignisses als Bereich darüber (nur im
 * Lösungsweg – vorab eingezeichnet wäre die Anzahl abzählbar). Zählt nicht zum Fingerabdruck.
 */
const hitLine = (n: number, set?: number[], label?: string): Content => keyless({
  t: "numberline", line: { start: 0, end: n, step: 1, labelEvery: n > 12 ? 2 : 1 },
  dots: Array.from({ length: n + 1 }, (_, k) => ({ value: k, color: "muted" as const })),
  ...(set?.length ? { ranges: [{ from: set[0], to: set[set.length - 1], ...(label ? { label } : {}) }] } : {}),
});

type Kind = "le" | "lt" | "ge" | "gt" | "eq";
const KIND_WORD_MSG = (kind: Kind, other: Kind): string => {
  const incl = (kd: Kind) => kd === "le" || kd === "ge";
  if (kind !== other && ((kind === "le" && other === "lt") || (kind === "lt" && other === "le") || (kind === "ge" && other === "gt") || (kind === "gt" && other === "ge")))
    return incl(kind) ? "Gehört die genannte Zahl selbst zum Ereignis? Bei diesem Wort gehört sie dazu." : "Gehört die genannte Zahl selbst zum Ereignis? Bei diesem Wort gehört sie nicht dazu.";
  if (kind === "eq" || other === "eq") return "Genau eine Trefferzahl: Welche Schreibweise hat ein Gleichheitszeichen?";
  return "Prüfe die Richtung: Geht es um kleinere oder um größere Trefferzahlen?";
};
const KIND_WHY = (kind: Kind): string => kind === "eq" ? "Das Wort nennt eine genaue Trefferzahl: Dafür steht das Gleichheitszeichen." : kind === "le" ? "Das Wort schließt die genannte Trefferzahl ein: Sie gehört nach oben dazu." : kind === "lt" ? "Das Wort lässt die genannte Trefferzahl weg: Sie gehört nicht dazu." : kind === "ge" ? "Das Wort schließt die genannte Trefferzahl ein: Sie gehört nach unten dazu." : "Das Wort lässt die genannte Trefferzahl weg: Sie gehört nicht dazu.";
const KIND_NEXT = (kind: Kind): string => `Suche die Schreibweise mit ${kind === "eq" ? "=" : kind === "le" ? "≤" : kind === "lt" ? "<" : kind === "ge" ? "≥" : ">"}.`;
/** erster Teilschritt für den zweiten Tipp: Grenzentscheidung eines Wortes mit der Zahl der Aufgabe */
const KIND_FIRST = (kind: Kind, k: number): string => kind === "eq" ? `Bei „genau ${k}“ ist nur die Trefferzahl ${k} gemeint, dafür steht das Gleichheitszeichen.`
  : kind === "le" ? `Bei „höchstens ${k}“ gehört die ${k} noch dazu, dafür steht ≤.`
    : kind === "lt" ? `Bei „weniger als ${k}“ gehört die ${k} nicht mehr dazu, dafür steht <.`
      : kind === "ge" ? `Bei „mindestens ${k}“ gehört die ${k} dazu, dafür steht ≥.`
        : `Bei „mehr als ${k}“ gehört die ${k} nicht dazu, dafür steht >.`;

function ereignisStufe1(rng: Rng): Draft {
  const n = randInt(rng, 8, 20);
  const k = randInt(rng, 3, Math.min(12, n - 3));
  const kinds = sample(rng, ["le", "lt", "ge", "gt", "eq"] as Kind[], 4);
  const left = kinds.map((kd) => formWords(F(kd, k), rng));
  const rightKinds = shuffle(rng, kinds);
  const answer = kinds.map((kd) => rightKinds.indexOf(kd));
  const ms: { left: number; right: number; message: string; why?: string; next?: string; tag?: string }[] = [];
  kinds.forEach((a, i) => rightKinds.forEach((b, j) => { if (a !== b) ms.push({ left: i, right: j, message: KIND_WORD_MSG(a, b), why: KIND_WHY(a), next: KIND_NEXT(a) }); }));
  const intro = [text(`Ein Zufallsexperiment wird ${n}-mal durchgeführt. X zählt die Treffer, also die Werte 0 bis ${n}.`), hitLine(n)];
  const s1 = step("Ordne jedem Ereignis die passende Schreibweise zu.", [{ t: "match", left, right: rightKinds.map((kd) => dollar(formTex(F(kd, k)))), answer, mistakes: ms }],
    `Prüfe für jedes der vier Wörter, ob die Zahl ${k} selbst dazugehört.`, kinds.map((kd, i) => `${left[i]}: ${formText(F(kd, k))}`).join("; "),
    kinds.map((kd, i) => wl(left[i], kd === "lt" || kd === "gt" ? "Die genannte Zahl gehört nicht dazu." : "Die genannte Zahl gehört dazu.", formTex(F(kd, k)))));
  s1.hintRetry = `${KIND_FIRST(kinds[0], k)} Beginne mit „${left[0]}“ und vergleiche danach die übrigen drei Wörter.`;
  const cands = kinds.filter((kd) => kd !== "eq");
  const kd = pick(rng, cands);
  const f = F(kd, k);
  const set = formSet(f, n);
  const cnt = set.length;
  const wrongs: Record<Kind, [number, string]> = {
    le: [k, "Die Null ist auch eine mögliche Trefferzahl."],
    lt: [k + 1, "Die genannte Zahl gehört bei diesem Wort nicht dazu."],
    ge: [n - k, "Die genannte Zahl gehört bei diesem Wort dazu."],
    gt: [n - k + 1, "Die genannte Zahl gehört bei diesem Wort nicht dazu."],
    eq: [0, ""],
  };
  const [wv, wm] = wrongs[kd];
  const s2 = step(`Wie viele der Trefferzahlen 0 bis ${n} gehören zum Ereignis „${formWords(f, rng)}“?`, [text("Anzahl: ", nf(cnt, { mistakes: [pm(wv, wm, "Es werden genau die Trefferzahlen des Ereignisses gezählt.", "Schreibe die Trefferzahlen der Reihe nach auf.")] }))],
    `Schreibe die Trefferzahlen für „${formWords(f)}“ der Reihe nach auf.`, `${cnt}`,
    [{ ...wl("Zählen", `Von den Trefferzahlen 0 bis ${n} gehören ${cnt} zum Ereignis.`, kd === "le" ? `\\{0;\\ 1;\\ \\dots;\\ ${k}\\}` : kd === "lt" ? `\\{0;\\ 1;\\ \\dots;\\ ${k - 1}\\}` : kd === "ge" ? `\\{${k};\\ \\dots;\\ ${n}\\}` : `\\{${k + 1};\\ \\dots;\\ ${n}\\}`), show: [hitLine(n, formSet(f, n), formText(f))] }]);
  s2.hintRetry = `Das Ereignis reicht von ${set[0]} bis ${set[set.length - 1]}. Zähle die Trefferzahlen in diesem Bereich.`;
  return { intro, steps: [s1, s2], context: `ev1 ${kinds.join("")}` };
}

export const nativeCands = (k: number): Form[] => (["le", "lt", "ge", "gt"] as const).flatMap((kd) => [k - 1, k, k + 1].filter((v) => v >= 1).map((v) => F(kd, v)));

function ereignisStufe2(rng: Rng): Draft {
  const fam = rng() < 0.7 ? "a" : "b";
  const n = fam === "a" ? randInt(rng, 6, 9) : randInt(rng, 8, 14);
  const kd = pick(rng, ["le", "lt", "ge", "gt"] as const);
  const k = randInt(rng, 3, n - 3);
  const f = F(kd, k);
  const set = formSet(f, n);
  const intro: Content[] = [text(`Ein Zufallsexperiment wird ${n}-mal durchgeführt. X zählt die Treffer, also die Werte 0 bis ${n}.`)];
  const opts = retry(() => formOptions(rng, f, n, nativeCands(k)));
  const notation = (title: string, hintText: string): ReturnType<typeof step> => {
    const all = shuffle(rng, [{ f: opts.right, ok: true }, ...opts.wrong.map((w) => ({ f: w, ok: false }))]);
    const mistakes = all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: "Vergleiche die Trefferzahlen dieser Schreibweise mit denen des Ereignisses.", why: `Die Schreibweise $${formTex(o.f)}$ nennt andere Trefferzahlen als das Ereignis „${formWords(f, rng)}“.`, next: "Schreibe die Trefferzahlen des Ereignisses der Reihe nach auf." }]));
    const st = step(title, [{ t: "choice", options: all.map((o) => dollar(formTex(o.f))), answer: [all.findIndex((o) => o.ok)], mistakes }], hintText, formText(opts.right),
      [wl("Schreibweise", `Das Ereignis enthält die Trefferzahlen ${set.length <= 7 ? set.join(", ") : `${set[0]} bis ${set[set.length - 1]}`}.`, formTex(opts.right))]);
    st.hintRetry = `Zähle von ${set[0]} bis ${set[set.length - 1]}. Welche Schreibweise schließt genau diese Trefferzahlen ein?`;
    return st;
  };
  if (fam === "a") {
    const options = Array.from({ length: n + 1 }, (_, i) => String(i));
    const wrongMsg: Record<number, string> = {};
    for (const b of [k - 1, k, k + 1]) if (b >= 0 && b <= n && !set.includes(b)) wrongMsg[b] = "Gehört diese Zahl wirklich zum Ereignis? Prüfe das Wort noch einmal.";
    const s1 = step(`Wähle alle Trefferzahlen, die zum Ereignis „${formWords(f, rng)}“ gehören.`, [choiceFixed(options, set, wrongMsg, true)],
      `Bei „${formWords(f)}“: Gehört die Grenze ${k} selbst noch zum Ereignis?`, set.join(", "),
      [{ ...wl("Trefferzahlen", "Zähle vom Rand des Ereignisses aus.", `\\{${set.length <= 8 ? set.join(";\\ ") : `${set[0]};\\ ${set[1]};\\ \\dots;\\ ${set[set.length - 1]}`}\\}`), show: [hitLine(n, set, formText(f))] }]);
    const richtung = kd === "le" ? "Welche Trefferzahlen gehören bis zur Grenze?" : kd === "lt" ? "Welche Trefferzahlen liegen unterhalb der Grenze?" : kd === "ge" ? "Welche Trefferzahlen gehören ab der Grenze?" : "Welche Trefferzahlen liegen oberhalb der Grenze?";
    s1.hintRetry = `Die Grenze ${k} gehört ${set.includes(k) ? "dazu" : "nicht dazu"}. ${richtung}`;
    const s2 = notation("Welche Schreibweise gehört zu den gewählten Trefferzahlen?", `Prüfe für jede Schreibweise, welche Trefferzahlen sie einschließt: 0 bis ${n} oder nur einen Teil davon?`);
    return { intro: [...intro, hitLine(n)], steps: [s1, s2], context: `ev2a ${kd}` };
  }
  const wordsOpt = retry(() => {
    const cands = nativeCands(k);
    const same = cands.filter((c) => sameSet(c, f, n));
    const diffs = shuffle(rng, cands.filter((c) => !sameSet(c, f, n)));
    const uniq: Form[] = [];
    for (const d of diffs) if (!uniq.some((u) => sameSet(u, d, n)) && formSet(d, n).length > 0) uniq.push(d);
    return same.length && uniq.length >= 3 ? { right: pick(rng, same), wrong: uniq.slice(0, 3) } : null;
  });
  const all = shuffle(rng, [{ f: wordsOpt.right, ok: true }, ...wordsOpt.wrong.map((w) => ({ f: w, ok: false }))]);
  const s1 = step(`Auf dem Zahlenstrahl sind die Trefferzahlen eines Ereignisses markiert. Welches Ereignis ist das?`,
    [numberLine(n, set), { t: "choice", options: all.map((o) => formWords(o.f, undefined)), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: "Vergleiche die markierten Trefferzahlen mit diesem Ereignis." }])) }],
    "Welche Trefferzahl ist die erste, welche die letzte markierte?", formWords(wordsOpt.right),
    [wl("Ablesen", `Markiert sind die Trefferzahlen ${set[0]} bis ${set[set.length - 1]}.`)]);
  s1.hintRetry = `Der erste markierte Punkt ist ${set[0]}, der letzte ist ${set[set.length - 1]}. Welches Wort beschreibt genau diesen Bereich?`;
  const s2 = notation("Welche Schreibweise gehört zu den markierten Trefferzahlen?", `Welche Schreibweise nennt für die markierten Werte 0 bis ${n} dieselben Trefferzahlen?`);
  return { intro, steps: [s1, s2], context: `ev2b ${kd}` };
}

export const COMBOS: { lo: "ge" | "gt"; hi: "le" | "lt" }[] = [{ lo: "ge", hi: "le" }, { lo: "gt", hi: "lt" }, { lo: "gt", hi: "le" }, { lo: "ge", hi: "lt" }];
function btwCands(a: number, b: number): Form[] {
  const out: Form[] = [];
  for (const c of COMBOS) for (let da = -2; da <= 1; da++) for (let db = -1; db <= 2; db++) out.push(FB(a + da, b + db, c.lo, c.hi));
  return out;
}
function ereignisStufe3(rng: Rng): Draft {
  const n = randInt(rng, 10, 16);
  const a = randInt(rng, 3, 7), b = randInt(rng, a + 3, n - 2);
  const c = pick(rng, COMBOS);
  const f = FB(a, b, c.lo, c.hi);
  const set = formSet(f, n);
  const intro = [text(`Ein Zufallsexperiment wird ${n}-mal durchgeführt. X zählt die Treffer, also die Werte 0 bis ${n}.`), hitLine(n)];
  const forms1 = shuffle(rng, COMBOS.map((cc) => FB(a, b, cc.lo, cc.hi)));
  const s1 = step(`Welche Schreibweise gehört zum Ereignis „${formWords(f, rng)}“?`, [{ t: "choice", options: forms1.map((x) => dollar(formTex(x))), answer: [forms1.findIndex((x) => sameSet(x, f, n))],
    mistakes: forms1.flatMap((x, i) => (sameSet(x, f, n) ? [] : [{ option: i, message: "Prüfe an jeder Grenze, ob die Zahl dazugehört." }])) }],
    `Gehört ${a} selbst noch dazu, und gehört ${b} selbst noch dazu?`, formText(f), [wl("Schreibweise", `Das Ereignis beginnt bei ${set[0]} und endet bei ${set[set.length - 1]}.`, formTex(f))]);
  s1.hintRetry = `Die Grenze ${a} gehört ${c.lo === "ge" ? "dazu" : "nicht dazu"}, die Grenze ${b} gehört ${c.hi === "le" ? "dazu" : "nicht dazu"}. Welche Schreibweise sagt das aus?`;
  const shown = retry(() => {
    const cc = pick(rng, COMBOS);
    const sh = FB(set[0] - (cc.lo === "ge" ? 0 : 1), set[set.length - 1] + (cc.hi === "le" ? 0 : 1), cc.lo, cc.hi);
    return sameSet(sh, f, n) && formTex(sh) !== formTex(f) ? sh : null;
  });
  const o2 = retry(() => formOptions(rng, shown, n, btwCands(a, b).filter((x) => formTex(x) !== formTex(shown))));
  const all2 = shuffle(rng, [{ f: o2.right, ok: true }, ...o2.wrong.map((w) => ({ f: w, ok: false }))]);
  const s2 = step(`Welche Schreibweise ist gleichwertig zu $${formTex(shown)}$?`, [{ t: "choice", options: all2.map((o) => dollar(formTex(o.f))), answer: [all2.findIndex((o) => o.ok)], mistakes: all2.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: "Die beiden Schreibweisen nennen nicht dieselben Trefferzahlen." }])) }],
    "Schreibe die Trefferzahlen von $" + formTex(shown) + "$ auf.", formText(o2.right), [wl("Vergleich", `Beide Schreibweisen nennen die Trefferzahlen ${set[0]} bis ${set[set.length - 1]}.`, `${formTex(shown)}=${formTex(o2.right)}`)]);
  s2.hintRetry = `Bei $${formTex(shown)}$ gehört die ${shown.a} ${shown.lo === "ge" ? "dazu" : "nicht dazu"}, die ${shown.b} gehört ${shown.hi === "le" ? "dazu" : "nicht dazu"}. Welche Schreibweise trifft dieselbe Entscheidung?`;
  const cnt = set.length;
  const wrongDiff = set[set.length - 1] - set[0];
  const s3 = step("Wie viele Trefferzahlen gehören zum Ereignis?", [text("Anzahl: ", nf(cnt, { mistakes: [pm(wrongDiff, "Beim Zählen zwischen zwei Grenzen gehören beide Enden dazu: Gehe die Zahlen der Reihe nach durch.", "Die Differenz der Grenzen ist um eins kleiner als die Anzahl.", "Schreibe die Trefferzahlen der Reihe nach auf.")] }))],
    `Zähle die Trefferzahlen zwischen den Grenzen ${a} und ${b} und prüfe beide Enden.`, `${cnt}`, [{ ...wl("Zählen", "Beide Enden zählen mit.", `${set[set.length - 1]}-${set[0]}+1=${cnt}`), show: [hitLine(n, set, formText(f))] }]);
  s3.hintRetry = `Die Differenz der Grenzen ist ${set[set.length - 1] - set[0]}. Prüfe, ob beide Enden mitzählen.`;
  return { intro, steps: [s1, s2, s3], context: `ev3 ${c.lo}${c.hi}` };
}
export const ereignisBlock: BlockDef = blkSafe("binkum-ereignis-schreibweise", (level, rng) => (level === 1 ? ereignisStufe1(rng) : level === 2 ? ereignisStufe2(rng) : ereignisStufe3(rng)));

// ===========================================================================
// binkum-umformen

type T1 = { id: "lt" | "gt" | "ge"; tex: (k: number) => string; ans: (k: number) => number; wrong: (k: number) => [number, string] };
const TYPES1: T1[] = [
  { id: "lt", tex: (k) => `P(X<${k})=P(X\\le\\slot{0})`, ans: (k) => k - 1, wrong: (k) => [k, "Bei „weniger als“ gehört die Grenze nicht zum Ereignis: Es endet bei der Zahl davor."] },
  { id: "gt", tex: (k) => `P(X>${k})=1-P(X\\le\\slot{0})`, ans: (k) => k, wrong: (k) => [k - 1, "Die Grenze gehört bei „mehr als“ nicht zum Ereignis, also zum Gegenereignis."] },
  { id: "ge", tex: (k) => `P(X\\ge ${k})=1-P(X\\le\\slot{0})`, ans: (k) => k - 1, wrong: (k) => [k, "Das Gegenereignis von „mindestens“ endet bei der Zahl vor der Grenze."] },
];
function umfStufe1(rng: Rng): Draft {
  const [t1, t2] = sample(rng, TYPES1, 2);
  const mk = (t: T1, k: number): ReturnType<typeof step> => {
    const [wv, wm] = t.wrong(k);
    const tex = t.tex(k);
    const hint = t.id === "lt" ? `Welche Trefferzahl ist die größte, die noch zu „weniger als ${k}“ gehört?` : t.id === "gt" ? `Schreibe die Trefferzahlen auf, die zu „mehr als ${k}“ gehören. Welche Zahl fehlt dann noch im Gegenereignis?` : `Das Gegenereignis von „mindestens ${k}“ heißt „weniger als“. Welche Zahl ist die größte, die noch dazu gehört?`;
    return step(`Ergänze die Umformung.`, [fml([...tex.split("\\slot{0}").flatMap((s, i, arr) => (i < arr.length - 1 ? [s, nf(t.ans(k), { mistakes: [pm(wv, wm, "Es kommt darauf an, ob die Grenze zum Ereignis gehört.", "Schreibe die Trefferzahlen des Gegenereignisses auf.")] })] : [s]))])],
      hint, `${t.ans(k)}`, [wl("Umformung", t.id === "lt" ? `Weniger als ${k} heißt: höchstens ${k - 1}.` : t.id === "gt" ? `Das Gegenereignis von „mehr als ${k}“ ist „höchstens ${k}“.` : `Das Gegenereignis von „mindestens ${k}“ ist „höchstens ${k - 1}“.`, t.tex(k).replace("\\slot{0}", String(t.ans(k))))]);
  };
  const k1 = randInt(rng, 3, 14);
  const k2 = retry(() => { const v = randInt(rng, 3, 14); return v !== k1 ? v : null; });
  return { intro: [text("X ist binomialverteilt. Führe die Wahrscheinlichkeiten auf Werte der Form P(X ≤ …) zurück.")], steps: [mk(t1, k1), mk(t2, k2)], context: `umf1 ${t1.id}${t2.id}` };
}

export function btwStep(f: FormBtw): ReturnType<typeof step> {
  const r = repOf(f);
  if (r.kind !== "diff") throw new Error("btw");
  const upWrong: [number, string] = f.hi === "le" ? [r.u - 1, "Die obere Grenze gehört zum Ereignis: Die Summe muss bis dorthin gehen."] : [f.b, "Die obere Grenze gehört bei „weniger als“ nicht zum Ereignis."];
  const loWrong: [number, string] = f.lo === "ge" ? [f.a, "Die untere Grenze gehört zum Ereignis und darf nicht abgezogen werden."] : [f.a - 1, "Bei „mehr als“ gehört die untere Grenze zu den abgezogenen Werten."];
  const mUp: Mistake[] = [pm(upWrong[0], upWrong[1], "Es kommt darauf an, ob die Grenze zum Ereignis gehört.", "Schreibe die Trefferzahlen des Ereignisses auf.")];
  const mLo: Mistake[] = [pm(loWrong[0], loWrong[1], "Abgezogen werden alle Werte unterhalb des Ereignisses.", "Welche Trefferzahl ist die letzte, die nicht mehr zum Ereignis gehört?")];
  const st = step("Ergänze die Umformung.", [fml([`${formTex(f)}=P(X\\le `, nf(r.u, { mistakes: mUp }), `)-P(X\\le `, nf(r.l, { mistakes: mLo }), ")"])],
    `Bis ${f.b} reicht die obere Grenze. Gehört die untere Grenze ${f.a} noch zum Ereignis oder nicht?`, `${r.u}; ${r.l}`,
    [wl("Umformung", `Das Ereignis enthält die Trefferzahlen ${r.l + 1} bis ${r.u}.`, `${formTex(f)}=P(X\\le ${r.u})-P(X\\le ${r.l})`)]);
  st.hintRetry = `Die obere Grenze ${f.b} gehört ${f.hi === "le" ? "dazu" : "nicht dazu"}, also steht rechts P(X ≤ ${f.hi === "le" ? f.b : `${f.b} − 1`}). Welche Trefferzahl wird bei der unteren Grenze ${f.a} abgezogen?`;
  return st;
}
function umfStufe2(rng: Rng): Draft {
  const [c1, c2] = sample(rng, COMBOS, 2);
  const a1 = randInt(rng, 2, 8), a2 = retry(() => { const v = randInt(rng, 2, 8); return v !== a1 ? v : null; });
  const f1 = FB(a1, a1 + randInt(rng, 3, 7), c1.lo, c1.hi), f2 = FB(a2, a2 + randInt(rng, 3, 7), c2.lo, c2.hi);
  return { intro: [text("X ist binomialverteilt. Führe die Wahrscheinlichkeiten auf Werte der Form P(X ≤ …) zurück.")], steps: [btwStep(f1), btwStep(f2)], context: `umf2 ${c1.lo}${c1.hi}${c2.lo}${c2.hi}` };
}

function umfStufe3(rng: Rng): Draft {
  const k = randInt(rng, 4, 11);
  const pool: Form[] = [F("gt", k), F("gt", k - 1), F("ge", k), F("ge", k + 1), F("lt", k), F("lt", k + 1), F("le", k), F("le", k - 1)];
  const chosen = retry(() => {
    const s = sample(rng, pool, 4);
    const texts = s.map((x) => repTex(repOf(x)));
    return new Set(texts).size === 4 && new Set(s.map((x) => x.kind)).size >= 3 ? s : null;
  });
  const order = shuffle(rng, chosen.map((_, i) => i));
  const rights = order.map((i) => repTex(repOf(chosen[i])));
  const answer = chosen.map((_, i) => order.indexOf(i));
  const mist: { left: number; right: number; message: string }[] = [];
  chosen.forEach((_, i) => order.forEach((j, pos) => {
    if (j !== i) mist.push({ left: i, right: pos, message: "Prüfe, ob die Grenze zum Ereignis gehört: „mehr als“ ohne, „mindestens“ mit der Grenze." });
  }));
  const s1 = step("Ordne jedem Ereignis die passende Umformung zu.", [{ t: "match", left: chosen.map((x) => dollar(formTex(x))), right: rights.map(dollar), answer, mistakes: mist }],
    `Prüfe bei jedem der vier Ereignisse die Grenze um k = ${k}: Gehört sie selbst noch zu den Trefferzahlen?`, chosen.map((x) => repText(repOf(x))).join("; "),
    chosen.map((x) => wl(formText(x), "Auf Werte der Form P(X ≤ …) zurückgeführt.", `${formTex(x)}=${repTex(repOf(x))}`)));
  const first = chosen[0] as Exclude<Form, FormBtw>;
  const firstMap = first.kind === "le" ? `P(X ≤ ${first.k}) bleibt so` : first.kind === "lt" ? `Aus P(X < ${first.k}) wird P(X ≤ ${first.k - 1})` : first.kind === "ge" ? `Aus P(X ≥ ${first.k}) wird 1 − P(X ≤ ${first.k - 1})` : `Aus P(X > ${first.k}) wird 1 − P(X ≤ ${first.k})`;
  s1.hintRetry = `${firstMap}. Ordne so auch die übrigen drei Ereignisse zu.`;
  // Schritt 2: zwei Grenzen
  const c = pick(rng, COMBOS);
  const a = randInt(rng, 2, 6), b = a + randInt(rng, 3, 6);
  const f = FB(a, b, c.lo, c.hi);
  const r = repOf(f);
  if (r.kind !== "diff") throw new Error("btw");
  const cu = (u: number, l: number) => `P(X\\le ${u})-P(X\\le ${l})`;
  const items = [
    { t: cu(r.u, r.l), ok: true, m: "" },
    { t: cu(r.u, r.l + 1), ok: false, m: "Prüfe die untere Grenze: Es werden zu wenige Werte abgezogen." },
    { t: cu(r.u + 1, r.l), ok: false, m: "Prüfe die obere Grenze: Bis zu welcher Trefferzahl reicht das Ereignis?" },
    { t: cu(r.u, r.l - 1), ok: false, m: "Prüfe die untere Grenze: Es wird zu viel abgezogen." },
  ];
  const all = shuffle(rng, items);
  const s2 = step(`Welche Umformung gehört zu $${formTex(f)}$?`, [{ t: "choice", options: all.map((o) => dollar(o.t)), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }],
    `Vergleiche die vier Umformungen an den Grenzen ${f.a} und ${f.b}.`, repText(r), [wl("Umformung", `Das Ereignis enthält die Trefferzahlen ${r.l + 1} bis ${r.u}.`, `${formTex(f)}=${cu(r.u, r.l)}`)]);
  s2.hintRetry = `Bis zur oberen Grenze reicht P(X ≤ ${r.u}). Welche Trefferzahlen davor müssen abgezogen werden?`;
  return { intro: [text("X ist binomialverteilt. Der Rechner und die Tabelle liefern nur Werte der Form P(X ≤ …).")], steps: [s1, s2], context: `umf3 ${chosen.map((x) => x.kind).join("")} ${c.lo}${c.hi}` };
}
export const umformenBlock: BlockDef = blkSafe("binkum-umformen", (level, rng) => (level === 1 ? umfStufe1(rng) : level === 2 ? umfStufe2(rng) : umfStufe3(rng)));

// ===========================================================================
// binkum-tabelle-ablesen

const NP: [number, number][] = [];
for (const n of [15, 18, 20, 24, 25, 30, 36, 40]) for (const p of [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6, 0.7]) NP.push([n, p]);
function tabParams(rng: Rng): { n: number; p: number; k0: number } {
  return retry(() => {
    const [n, p] = pick(rng, NP);
    const mu = n * p;
    const k0 = Math.round(mu) - 2 - randInt(rng, 0, 1);
    if (k0 < 1) return null;
    for (let i = 0; i < 6; i++) { const v = binomCdf(n, p, k0 + i); if (v < 0.005 || v > 0.995) return null; }
    return { n, p, k0 };
  });
}
const T = (n: number, p: number, k: number): number => r4(binomCdf(n, p, k));
const pTxt = (p: number): string => String(p).replace(".", ",");
const tabIntro = (n: number, p: number, k0: number): Content[] => [
  text(`X ist binomialverteilt mit n = ${n} und p = ${pTxt(p)}. Aus der Tabelle der kumulierten Wahrscheinlichkeiten steht dieser Auszug zur Verfügung:`),
  cumTable(n, p, k0, 6),
];
const dec4 = (v: number): number => Math.round(v * 1e4) / 1e4;

function tabStufe1(rng: Rng): Draft {
  const { n, p, k0 } = tabParams(rng);
  const k1 = randInt(rng, k0 + 1, k0 + 5);
  const k2 = retry(() => { const v = randInt(rng, k0 + 1, k0 + 5); return v !== k1 && v - 1 !== k1 ? v : null; });
  const s1 = step(`Bestimme $P(X\\le ${k1})$ mit der Tabelle.`, [text(`P(X ≤ ${k1}) = `, nx(T(n, p, k1)))], `Suche in der Tabelle die Zeile mit k = ${k1}.`, f4(T(n, p, k1)),
    [wl("Ablesen", `In der Zeile k = ${k1} steht der Wert.`, `P(X\\le ${k1})=${t4(T(n, p, k1))}`)]);
  const s2 = step(`Bestimme $P(X<${k2})$ mit der Tabelle.`, [text(`P(X < ${k2}) = `, nx(T(n, p, k2 - 1), { mistakes: [pm(T(n, p, k2), "Bei „weniger als“ gehört die Grenze nicht dazu.", "Die Tabelle gibt P(X ≤ k) an.", "Welche Trefferzahl ist die größte, die noch zu „weniger als“ gehört?")] }))],
    `Welche Trefferzahl ist die größte, die noch zu „weniger als ${k2}“ gehört?`, f4(T(n, p, k2 - 1)),
    [wl("Umformen", "Weniger als die Grenze heißt: höchstens eine Trefferzahl darunter.", `P(X<${k2})=P(X\\le ${k2 - 1})=${t4(T(n, p, k2 - 1))}`)]);
  s2.hintRetry = `Bei „weniger als ${k2}“ gehört die ${k2} nicht dazu. Suche in der Tabelle die Zeile k = ${k2 - 1}.`;
  return { intro: tabIntro(n, p, k0), steps: [s1, s2], context: `tab1 ${n},${p}` };
}

function tabStufe2(rng: Rng): Draft {
  const { n, p, k0 } = tabParams(rng);
  const kd = pick(rng, ["ge", "gt"] as const);
  const c = randInt(rng, k0, k0 + 4);
  const k = kd === "ge" ? c + 1 : c;
  const f = F(kd, k);
  const words = formWords(f, rng);
  const right = `1-P(X\\le ${c})`;
  const wr: [string, string][] = [[`1-P(X\\le ${c + 1})`, kd === "ge" ? "„Mindestens“ beginnt bei der Grenze: Das Gegenereignis endet davor." : "„Mehr als“ lässt die Grenze weg: Sie gehört zum Gegenereignis."], [`1-P(X\\le ${c - 1})`, "Das Gegenereignis reicht weiter: Prüfe, ob die Grenze dazugehört."], [`P(X\\le ${c})`, "Das ist das Gegenereignis, nicht das gefragte Ereignis."]];
  const opts = shuffle(rng, [{ t: right, ok: true, m: "" }, ...wr.map(([t, m]) => ({ t, ok: false, m }))]);
  const s1 = step(`Welche Umformung führt $${formTex(f)}$ auf einen Tabellenwert zurück?`, [{ t: "choice", options: opts.map((o) => dollar(o.t)), answer: [opts.findIndex((o) => o.ok)], mistakes: opts.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }],
    "Das Gegenereignis von „" + words + "“ heißt: höchstens …?", repText(repOf(f)), [wl("Gegenereignis", `Alle Trefferzahlen bis ${c} gehören nicht zum Ereignis.`, `${formTex(f)}=${right}`)]);
  s1.hintRetry = `Das Gegenereignis reicht bis ${c}, sein Tabellenwert wird von 1 abgezogen. Welche Schreibweise drückt das aus?`;
  const v = dec4(1 - T(n, p, c));
  const s2 = step(`Bestimme $${formTex(f)}$ mit der Tabelle.`, [text(`${formText(f)} = `, nx(v, { mistakes: [pm(dec4(1 - T(n, p, c + 1)), "Prüfe, welche Werte von 1 abgezogen werden müssen: Beginnt das Ereignis wirklich dort?", "Das Gegenereignis endet an einer anderen Stelle.", "Welche Trefferzahlen gehören nicht zum Ereignis?"), pm(T(n, p, c), "Das ist die Wahrscheinlichkeit des Gegenereignisses.", "Der Tabellenwert gehört zum Gegenereignis.", "Ziehe den Wert von 1 ab.")] }))],
    `Welchen Tabellenwert suchst du für das Gegenereignis von „${words}“ bei n = ${n} und p = ${pTxt(p)}?`, f4(v), [wl("Rechnen", "Tabellenwert des Gegenereignisses von 1 abziehen.", `${formTex(f)}=1-${t4(T(n, p, c))}=${t4(v)}`)]);
  s2.hintRetry = `Der Tabellenwert für P(X ≤ ${c}) ist ${f4(T(n, p, c))}. Wie kommst du daraus auf die Wahrscheinlichkeit für „${words}“?`;
  return { intro: tabIntro(n, p, k0), steps: [s1, s2], context: `tab2 ${kd}` };
}

function tabStufe3(rng: Rng): Draft {
  const { n, p, k0 } = tabParams(rng);
  const c = pick(rng, COMBOS);
  const f = retry(() => {
    const l = randInt(rng, k0, k0 + 3), u = randInt(rng, l + 2, k0 + 5);
    const a = c.lo === "ge" ? l + 1 : l, b = c.hi === "le" ? u : u + 1;
    return FB(a, b, c.lo, c.hi);
  });
  const r = repOf(f);
  if (r.kind !== "diff") throw new Error("btw");
  const pair = (u: number, l: number): string => `$P(X\\le ${u})$ und $P(X\\le ${l})$`;
  const pairs = [{ t: pair(r.u, r.l), ok: true, m: "" }, { t: pair(r.u, r.l + 1), ok: false, m: "Prüfe die untere Grenze: Welche Werte gehören nicht mehr zum Ereignis?" }, { t: pair(r.u + 1, r.l), ok: false, m: "Prüfe die obere Grenze: Bis zu welcher Trefferzahl reicht das Ereignis?" }, { t: pair(r.u, r.l - 1), ok: false, m: "Prüfe die untere Grenze: Es wird zu viel abgezogen." }];
  const opts = shuffle(rng, pairs);
  const s1 = step(`Welche Tabellenwerte brauchst du für $${formTex(f)}$?`, [{ t: "choice", options: opts.map((o) => o.t), answer: [opts.findIndex((o) => o.ok)], mistakes: opts.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }],
    `Welche Tabellenwerte brauchst du für die Grenzen ${f.a} und ${f.b}?`, `P(X ≤ ${r.u}) und P(X ≤ ${r.l})`, [wl("Umformen", `Das Ereignis enthält die Trefferzahlen ${r.l + 1} bis ${r.u}.`, `${formTex(f)}=${repTex(r)}`)]);
  s1.hintRetry = `Die obere Grenze ${f.b} gehört ${f.hi === "le" ? "dazu" : "nicht dazu"}, also brauchst du P(X ≤ ${r.u}). Welcher zweite Tabellenwert wird davon abgezogen?`;
  const v = dec4(T(n, p, r.u) - T(n, p, r.l));
  const lowWrong = dec4(T(n, p, r.u) - T(n, p, r.l + 1)), lowWrong2 = dec4(T(n, p, r.u) - T(n, p, r.l - 1));
  const s2 = step(`Bestimme $${formTex(f)}$ mit der Tabelle.`, [text(`${formText(f)} = `, nx(v, { tolerance: 0.00011,  mistakes: [pm(lowWrong, "Prüfe die untere Grenze: Es werden zu wenige Werte abgezogen.", "Die untere Grenze ist falsch verschoben.", "Welche Trefferzahlen gehören nicht mehr zum Ereignis?"), pm(lowWrong2, "Prüfe die untere Grenze: Es wird zu viel abgezogen.", "Die untere Grenze ist falsch verschoben.", "Welche Trefferzahlen gehören nicht mehr zum Ereignis?")] }))],
    `Das Ereignis enthält die Trefferzahlen ${r.l + 1} bis ${r.u}. Welche zwei Tabellenwerte schließen diesen Bereich ein?`, f4(v), [wl("Rechnen", "Differenz der beiden Tabellenwerte.", `${formTex(f)}=${t4(T(n, p, r.u))}-${t4(T(n, p, r.l))}=${t4(v)}`)]);
  s2.hintRetry = `Die beiden Tabellenwerte sind ${f4(T(n, p, r.u))} und ${f4(T(n, p, r.l))}. Ziehe den kleineren vom größeren ab.`;
  // S3: Welche Wahrscheinlichkeit lässt sich mit der Tabelle bestimmen?
  const kLast = k0 + 5;
  const inT = (x: number) => x >= k0 && x <= kLast;
  const answerable = (): Form => {
    const kd = pick(rng, ["le", "lt", "ge", "gt", "btw"] as const);
    if (kd === "btw") { const l = randInt(rng, k0, kLast - 2), u = randInt(rng, l + 2, kLast); return FB(l + 1, u, "ge", "le"); }
    if (kd === "le") return F("le", randInt(rng, k0, kLast));
    if (kd === "lt") return F("lt", randInt(rng, k0 + 1, kLast + 1));
    if (kd === "ge") return F("ge", randInt(rng, k0 + 1, kLast + 1));
    return F("gt", randInt(rng, k0, kLast));
  };
  const needs = (x: Form): number[] => { const rr = repOf(x); return rr.kind === "diff" ? [rr.u, rr.l] : [rr.c]; };
  const unanswerable = (): Form => {
    const out = (): number => (rng() < 0.5 ? k0 - randInt(rng, 1, Math.min(2, k0 - 1 > 0 ? k0 - 1 : 1)) : kLast + randInt(rng, 1, 3));
    const kd = pick(rng, ["le", "ge", "gt", "lt", "btw"] as const);
    const o = out();
    if (kd === "btw") return rng() < 0.5 ? FB(o + 1, randInt(rng, k0 + 1, kLast), "ge", "le") : FB(randInt(rng, k0, kLast - 1) + 1, kLast + randInt(rng, 1, 2), "ge", "le");
    if (kd === "le") return F("le", o);
    if (kd === "lt") return F("lt", o + 1);
    if (kd === "ge") return F("ge", o + 1);
    return F("gt", o);
  };
  const right = answerable();
  const wrongs = retry(() => {
    const ws: Form[] = [];
    for (let i = 0; i < 40 && ws.length < 3; i++) { const w = unanswerable(); if (needs(w).every((x) => inT(x)) || needs(w).some((x) => x < 0)) continue; if (!ws.some((u) => formTex(u) === formTex(w)) && formTex(w) !== formTex(right)) ws.push(w); }
    return ws.length === 3 ? ws : null;
  });
  const o3 = shuffle(rng, [{ f: right, ok: true }, ...wrongs.map((w) => ({ f: w, ok: false }))]);
  const s3 = step("Welche dieser Wahrscheinlichkeiten lässt sich allein mit dem Tabellenauszug bestimmen?", [{ t: "choice", options: o3.map((o) => dollar(formTex(o.f))), answer: [o3.findIndex((o) => o.ok)], mistakes: o3.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: "Für diese Wahrscheinlichkeit braucht man einen Wert, der in der Tabelle nicht steht." }])) }],
    `Die Tabelle reicht von k = ${k0} bis ${kLast}. Welches Ereignis braucht einen Wert außerhalb?`, formText(right), [wl("Prüfen", `Die Tabelle enthält die Werte für k = ${k0} bis ${kLast}.`, `${formTex(right)}=${repTex(repOf(right))}`)]);
  s3.hintRetry = `Für P(X ≤ k) genügt eine Zeile, für einen Bereich brauchst du zwei. Prüfe, ob alle benötigten Zeilen im Auszug stehen.`;
  return { intro: tabIntro(n, p, k0), steps: [s1, s2, s3], context: `tab3 ${c.lo}${c.hi}` };
}
export const tabelleBlock: BlockDef = blkSafe("binkum-tabelle-ablesen", (level, rng) => (level === 1 ? tabStufe1(rng) : level === 2 ? tabStufe2(rng) : tabStufe3(rng)));

