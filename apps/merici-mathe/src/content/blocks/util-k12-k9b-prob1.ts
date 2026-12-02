// Jahrgang 12/13 · Kapitel 9.5 (Datei b, Teil 1): binprob-ansatz-aufstellen, binprob-n-gegenereignis, binprob-n-tabelle.
// Siehe scratchpad q/DESIGN-KAP9.md (9.5). Bausteine: util-k12-k9.ts, util-k12-k9a.ts, util-k12-k9b.ts, util-k12-k8.ts.

import type { BlockDef, Mistake, Rng, SelectGap } from "../types";
import { fml, text, wl, retry } from "./util-k12-k8";
import { binomCdf, roundDec } from "./util-k12-k9";
import { step } from "./util-k12-k9a";
import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
/** Einleitung mit verbesserter Frage (Glücksrad: „Wie oft darf … höchstens drehen?“); zählt wie die frühere Fassung */
const OLD_ASK = "Wie viele Drehungen darf ein Spieler höchstens bekommen?";
const introText = (s: string) => (s.includes(OLD_ASK) ? keyLike(text(s.replace(OLD_ASK, "Wie oft darf ein Spieler höchstens drehen?")), text(s)) : text(s));
import { blkSafe, type Draft, aligned, choiceFixed, choiceOpts, dt, dx, f4, nf, nx, pick, pm, randInt, selGap, shuffle, t4, tx, tableOf, edgeDist } from "./util-k12-k9b";

const NW = ["null", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn"];
const nw = (k: number): string => NW[k] ?? String(k);
const PCT = (v: number): string => `${dt(roundDec(v * 100, 1))} %`;

// ===========================================================================
// binprob-ansatz-aufstellen

type Unk = "n" | "p" | "k";
interface Scn {
  id: string;
  unk: Unk;
  rel: "ge" | "le";
  /** Einleitung mit allen bekannten Größen (p bzw. n); p als Zahl, wenn bekannt */
  setup: (a: { n: number; p: number }) => string;
  /** Frage nach der unbekannten Größe */
  ask: (a: { n: number; p: number; k: number }) => string;
  /** Teilsatz: dass ... (Verb am Ende); k = Trefferzahl im Ereignis */
  clause: (k: number) => string;
  /** bekannte Parameter */
  p?: number[];
  n?: number[];
  k?: number[];
  /** Text für die Wahrscheinlichkeit p in den Optionen (Treffer = …) */
  hitText: string;
}
const rate = (p: number): string => `${dt(roundDec(p * 100, 1))} %`;

const SCN_HIT: Scn[] = [
  { id: "dice", unk: "n", rel: "ge", setup: () => "Ein fairer Würfel wird mehrfach geworfen.", ask: () => "Wie oft muss man mindestens würfeln?", clause: (k) => (k === 1 ? "mindestens eine Sechs fällt" : `mindestens ${nw(k)} Sechsen fallen`), p: [1 / 6], k: [1, 1, 2, 3], hitText: "eine Sechs" },
  { id: "wheel", unk: "n", rel: "ge", setup: () => "Ein Glücksrad hat einen roten Sektor mit dem Mittelpunktswinkel 72°, der Rest ist weiß.", ask: () => "Wie oft muss man das Rad mindestens drehen?", clause: (k) => (k === 1 ? "der Zeiger mindestens einmal im roten Sektor stehen bleibt" : `der Zeiger mindestens ${nw(k)}mal im roten Sektor stehen bleibt`), p: [0.2], k: [1, 1, 2, 3], hitText: "der rote Sektor" },
  { id: "lieferung", unk: "n", rel: "ge", setup: ({ p }) => `Bei ${rate(p)} der Lieferungen eines Lieferdienstes fehlt ein Artikel.`, ask: () => "Wie viele Lieferungen muss man mindestens kontrollieren?", clause: (k) => (k === 1 ? "mindestens eine der kontrollierten Lieferungen einen fehlenden Artikel hat" : `mindestens ${nw(k)} der kontrollierten Lieferungen einen fehlenden Artikel haben`), p: [0.08, 0.12, 0.15], k: [1, 1, 2, 3], hitText: "eine Lieferung mit fehlendem Artikel" },
  { id: "spam", unk: "n", rel: "ge", setup: ({ p }) => `${rate(p)} der eingehenden Mails einer Schülerin sind Spam.`, ask: () => "Wie viele Mails muss man mindestens prüfen?", clause: (k) => (k === 1 ? "mindestens eine der geprüften Mails Spam ist" : `mindestens ${nw(k)} der geprüften Mails Spam sind`), p: [0.1, 0.15, 0.25], k: [1, 1, 2, 3], hitText: "eine Spam-Mail" },
  { id: "samen", unk: "n", rel: "ge", setup: ({ p }) => `Von den Samen einer Sorte keimen ${rate(p)}.`, ask: () => "Wie viele Samen muss man mindestens aussäen?", clause: (k) => (k === 1 ? "mindestens ein Samen keimt" : `mindestens ${nw(k)} Samen keimen`), p: [0.4, 0.6, 0.65], k: [1, 2, 3, 4], hitText: "ein gekeimter Samen" },
  { id: "korb", unk: "p", rel: "ge", setup: ({ n }) => `Eine Basketballspielerin wirft ${nw(n)}mal auf den Korb; die Würfe sind unabhängig.`, ask: () => "Wie groß muss ihre Trefferwahrscheinlichkeit pro Wurf mindestens sein?", clause: (k) => (k === 1 ? "sie mindestens einmal trifft" : `sie mindestens ${nw(k)}mal trifft`), n: [8, 10, 12, 15], k: [1, 2, 3], hitText: "ein Treffer" },
  { id: "quiz", unk: "p", rel: "ge", setup: ({ n }) => `Ein Schüler beantwortet ${n} Quizfragen, bei jeder mit derselben Wahrscheinlichkeit richtig, unabhängig von den anderen.`, ask: () => "Wie groß muss die Wahrscheinlichkeit für eine richtige Antwort mindestens sein?", clause: (k) => (k === 1 ? "er mindestens eine Frage richtig beantwortet" : `er mindestens ${nw(k)} Fragen richtig beantwortet`), n: [10, 12, 15, 20], k: [1, 2, 3], hitText: "eine richtige Antwort" },
  { id: "sensor", unk: "p", rel: "ge", setup: ({ n }) => `Ein Sensor wird ${n}-mal ausgelöst und meldet jedes Mal mit derselben Wahrscheinlichkeit, unabhängig von den anderen Malen.`, ask: () => "Wie groß muss die Meldewahrscheinlichkeit pro Auslösung mindestens sein?", clause: (k) => (k === 1 ? "der Sensor mindestens einmal meldet" : `der Sensor mindestens ${nw(k)}mal meldet`), n: [15, 20, 25], k: [1, 2, 3], hitText: "eine Meldung" },
];
const SCN_RISK: Scn[] = [
  { id: "test", unk: "k", rel: "le", setup: ({ n }) => `Ein Multiple-Choice-Test hat ${n} Aufgaben mit je vier Antwortmöglichkeiten, genau eine ist richtig. Wer nur rät, besteht ab k richtigen Antworten.`, ask: () => "Wie hoch muss die Bestehensgrenze k mindestens liegen?", clause: () => "jemand beim Raten besteht", n: [20, 25, 30], hitText: "eine richtig geratene Antwort" },
  { id: "spiel", unk: "k", rel: "le", setup: ({ n }) => `Bei einem Gewinnspiel dreht man ein Glücksrad mit einem Gewinnsektor ${n}-mal. Ab k Gewinnen erhält man einen Preis.`, ask: () => "Ab wie vielen Gewinnen k darf der Preis frühestens ausgegeben werden?", clause: () => "ein Spieler einen Preis erhält", n: [20, 25, 30, 40], hitText: "ein Gewinn" },
  { id: "pruefung", unk: "k", rel: "le", setup: ({ n, p }) => `Eine Lieferung enthält ${n} Teile, jedes ist mit ${rate(p)} defekt. Die Lieferung wird ab k defekten Teilen zurückgewiesen, auch wenn sie in Ordnung ist.`, ask: () => "Wie hoch muss die Grenze k mindestens liegen?", clause: () => "eine in Ordnung befindliche Lieferung zurückgewiesen wird", n: [30, 40, 50], p: [0.02, 0.04, 0.05], hitText: "ein defektes Teil" },
  { id: "ernte", unk: "k", rel: "ge", setup: ({ n, p }) => `Ein Schüler löst jede von ${n} Übungsaufgaben mit der Wahrscheinlichkeit ${dt(p)}, unabhängig von den anderen.`, ask: () => "Wie viele Aufgaben löst er mindestens?", clause: () => "er mindestens k Aufgaben löst", n: [20, 25, 30], p: [0.55, 0.6, 0.65], hitText: "eine gelöste Aufgabe" },
  { id: "saat", unk: "k", rel: "ge", setup: ({ n, p }) => `Ein Gärtner sät ${n} Samen aus; jeder keimt mit der Wahrscheinlichkeit ${dt(p)}, unabhängig von den anderen.`, ask: () => "Wie viele Samen keimen mindestens?", clause: () => "mindestens k Samen keimen", n: [30, 40, 50], p: [0.55, 0.6, 0.65], hitText: "ein gekeimter Samen" },
  { id: "rad", unk: "n", rel: "le", setup: ({ p }) => `Ein Glücksrad hat einen Gewinnsektor, in dem der Zeiger mit der Wahrscheinlichkeit ${dt(p)} stehen bleibt. Wer in n Drehungen mindestens ${nw(3)} Gewinne erzielt, erhält einen Preis.`, ask: () => "Wie viele Drehungen darf ein Spieler höchstens bekommen?", clause: () => "ein Preis vergeben wird", p: [0.1, 0.15, 0.2], k: [3], hitText: "ein Gewinn" },
  { id: "server", unk: "n", rel: "le", setup: ({ p }) => `Ein Server fällt pro Tag mit der Wahrscheinlichkeit ${dt(p)} aus, unabhängig von den anderen Tagen. Beobachtet werden n Tage.`, ask: () => "Wie lange darf der Beobachtungszeitraum höchstens sein?", clause: () => "es mindestens drei Ausfälle gibt", p: [0.02, 0.04, 0.05], k: [3], hitText: "ein Ausfalltag" },
];

const BETAS_GE = [0.8, 0.9, 0.95, 0.99];
const ALPHAS = [0.01, 0.02, 0.05, 0.1];

interface Ans { scn: Scn; n: number; p: number; k: number; beta: number; unk: Unk; text: string }
/** vollständiger Text einer Aufgabe (alle bekannten Größen) */
function buildAns(rng: Rng, pool: Scn[]): Ans {
  const scn = pick(rng, pool);
  const n = scn.n ? pick(rng, scn.n) : 0;
  const p = scn.p ? pick(rng, scn.p) : 0;
  const k = scn.k ? pick(rng, scn.k) : scn.unk === "k" ? 0 : 1;
  const beta = scn.rel === "ge" ? pick(rng, BETAS_GE) : pick(rng, ALPHAS);
  const rel = scn.rel === "ge" ? "mindestens" : "höchstens";
  const txt = `${scn.setup({ n, p })} ${scn.ask({ n, p, k })} Die Wahrscheinlichkeit dafür, dass ${scn.clause(k)}, soll ${rel} ${PCT(beta)} betragen.`;
  return { scn, n, p, k, beta, unk: scn.unk, text: txt };
}

const WHAT: Record<Unk | "w", string> = { n: "die Anzahl der Durchführungen n", p: "die Trefferwahrscheinlichkeit p", k: "die Trefferzahl k", w: "die Wahrscheinlichkeit des Ereignisses" };
function whatStep(rng: Rng, unk: Unk, beta: number): ReturnType<typeof step> {
  const keys: (Unk | "w")[] = ["n", "p", "k", "w"];
  const all = shuffle(rng, keys);
  const mist: Record<number, string> = {};
  all.forEach((kk, i) => { if (kk !== unk) mist[i] = kk === "w" ? "Die Wahrscheinlichkeit ist im Text vorgegeben." : "Diese Größe ist im Text bereits als Zahl vorgegeben oder nicht gefragt."; });
  return step("Was ist gesucht?", [choiceFixed(all.map((kk) => WHAT[kk]), [all.indexOf(unk)], mist)],
    `Streiche im Text die Zahlen. Außer der Schranke ${PCT(beta)}: Welche Größe n, p oder k hat dann keine Zahl?`, WHAT[unk], [wl("Gesucht", `Im Text fehlt ${unk === "n" ? "die Zahl der Durchführungen" : unk === "p" ? "die Trefferwahrscheinlichkeit" : "die Trefferzahl"}.`)]);
}
/** Relationszeichen ≥/≤ mit konkreter Ursache und nächstem Schritt */
function relGap(ge: boolean, beta: number): SelectGap {
  const word = ge ? "mindestens" : "höchstens";
  return {
    gap: "select", options: ["≥", "≤"], answer: ge ? 0 : 1,
    mistakes: [{
      option: ge ? 1 : 0,
      message: ge ? "„Mit mindestens“ heißt: diese Wahrscheinlichkeit oder mehr." : "„Höchstens“ heißt: diese Wahrscheinlichkeit oder weniger.",
      why: ge ? "Das Wort „mindestens“ verlangt, dass die Wahrscheinlichkeit diesen Wert erreicht oder übertrifft." : "Das Wort „höchstens“ verlangt, dass die Wahrscheinlichkeit diesen Wert nicht übersteigt.",
      next: `Schreibe den Satz: „Die Wahrscheinlichkeit soll ${word} ${dt(beta)} sein“ → P(…) ${ge ? "≥" : "≤"} ${dt(beta)}.`,
    }],
  };
}
function relStep(a: Ans, k: number, kExtra: Mistake[] = [], ge = a.scn.rel === "ge"): ReturnType<typeof step> {
  const sg = relGap(ge, a.beta);
  const kField = nf(k, { mistakes: kExtra });
  const bField = nf(a.beta, { mistakes: [pm(roundDec(1 - a.beta, 3), "Hier steht die Wahrscheinlichkeit selbst, nicht ihr Gegenteil.", "Die Schranke steht im Text.", "Lies die Schranke noch einmal im Text.")] });
  const st = step("Stelle die Ungleichung auf.", [fml(["P(X\\ge ", kField, ")\\;", sg, "\\;", bField])],
    ge ? `Im Text steht „mindestens ${PCT(a.beta)}“. Gehört dazu das Zeichen ≥ oder ≤?` : `Im Text steht „höchstens ${PCT(a.beta)}“. Gehört dazu das Zeichen ≥ oder ≤?`, `P(X ≥ ${k}) ${ge ? "≥" : "≤"} ${dt(a.beta)}`,
    [wl("Ungleichung", `X zählt die Treffer. Das Ereignis heißt „mindestens ${k}“.`, `P(X\\ge ${k})\\${ge ? "ge" : "le"} ${dx(a.beta)}`)]);
  st.hintRetry = ge
    ? `„Mindestens ${PCT(a.beta)}“ erlaubt auch genau ${PCT(a.beta)}. Welches Zeichen lässt Gleichheit zu?`
    : `„Höchstens ${PCT(a.beta)}“ erlaubt auch genau ${PCT(a.beta)}. Welches Zeichen lässt Gleichheit zu?`;
  return st;
}
function ansatzStufe1(rng: Rng): Draft {
  const r0 = rng();
  const a = buildAns(rng, r0 < 0.4 ? SCN_HIT.filter((s) => s.unk === "n") : r0 < 0.65 ? SCN_HIT.filter((s) => s.unk === "p") : SCN_RISK.filter((s) => s.id === "rad" || s.id === "server"));
  // Glücksrad: roter Sektor 72° (Winkel steht im Text, im Bild ohne Angabe)
  const wheel = a.scn.id === "wheel" ? [keyless({ t: "wheel" as const, pointer: true, sectors: [{ color: "coral" as const, weight: 72 }, { color: "white" as const, weight: 288 }] })] : [];
  return { intro: [introText(a.text), ...wheel], steps: [whatStep(rng, a.unk, a.beta), relStep(a, a.k)], context: `ans1 ${a.scn.id}` };
}

function paramStep(rng: Rng, a: Ans): ReturnType<typeof step> {
  // Mit welcher Wahrscheinlichkeit wird gerechnet? (Treffer = Bedeutung aus dem Szenario)
  const pv = a.p;
  const trueP = a.scn.id === "test" ? 0.25 : a.scn.id === "spiel" ? 0.2 : pv;
  const cands: { t: string; ok: boolean; m: string }[] = [
    { t: dt(trueP), ok: true, m: "" },
    { t: dt(roundDec(1 - trueP, 3)), ok: false, m: "Das ist die Wahrscheinlichkeit des Gegenteils des Treffers." },
    { t: dt(roundDec(trueP * 100, 1)), ok: false, m: "Das ist der Prozentwert ohne Prozentzeichen; p ist eine Zahl zwischen 0 und 1." },
    { t: dt(roundDec(trueP / 10, 4)), ok: false, m: "Prüfe die Stelle des Kommas: p liegt zwischen 0 und 1." },
  ];
  const uniq = cands.filter((c, i) => cands.findIndex((x) => x.t === c.t) === i);
  const all = shuffle(rng, uniq);
  return step(`Mit welcher Trefferwahrscheinlichkeit wird gerechnet? Ein Treffer ist ${a.scn.hitText}.`, [{ t: "choice", options: all.map((c) => c.t), answer: [all.findIndex((c) => c.ok)], mistakes: all.flatMap((c, i) => (c.ok ? [] : [{ option: i, message: c.m }])) }],
    `Welche Zahl zwischen 0 und 1 gehört zu „${a.scn.hitText}“?`, dt(trueP), [wl("Trefferwahrscheinlichkeit", `p ist die Wahrscheinlichkeit eines Treffers; ein Treffer ist ${a.scn.hitText}.`, `p=${dx(trueP)}`)]);
}

function ansatzStufe2(rng: Rng): Draft {
  const a = buildAns(rng, SCN_RISK);
  const geRel = a.scn.rel === "ge";
  const fixedP = a.scn.id === "test" ? 0.25 : a.scn.id === "spiel" ? 0.2 : a.p;
  const a2 = { ...a, p: fixedP };
  // Trefferzahl im Ereignis: Symbol k (gesucht) oder die Zahl aus dem Text (n gesucht)
  const known = a.scn.unk === "n";
  const kNum = known ? a.k : randInt(rng, 3, 8);
  const opts = shuffle(rng, ["n", "p", "k", String(kNum)]);
  const answerOpt = known ? String(kNum) : "k";
  const msgs: Record<number, string> = {};
  opts.forEach((o, i) => { if (o !== answerOpt) msgs[i] = o === "n" ? "n zählt die Versuche. Im Ereignis steht die Trefferzahl." : o === "p" ? "p ist die Wahrscheinlichkeit eines Treffers, keine Trefferzahl." : o === "k" ? "Die Trefferzahl im Ereignis steht im Text als Zahl." : "Die Trefferzahl im Ereignis ist gesucht; sie steht nicht als Zahl im Text."; });
  const sg0 = selGap(opts, opts.indexOf(answerOpt), msgs);
  const sg1 = relGap(geRel, a.beta);
  const bField = nf(a.beta, { mistakes: [pm(roundDec(1 - a.beta, 3), "Hier steht die Wahrscheinlichkeit selbst, nicht ihr Gegenteil.", "Die Schranke steht im Text.", "Lies die Schranke noch einmal im Text.")] });
  const sRel = step("Stelle die Ungleichung auf. Das Ereignis lautet „mindestens so viele Treffer wie die Grenze“.", [fml(["P(X\\ge ", sg0, ")\\;", sg1, "\\;", bField])],
    `Im Text steht die Schranke ${PCT(a.beta)}. Welche Trefferzahl gehört links vom Zeichen?`, `P(X ≥ ${answerOpt}) ${geRel ? "≥" : "≤"} ${dt(a.beta)}`,
    [wl("Ungleichung", "X zählt die Treffer.", `P(X\\ge ${answerOpt})${geRel ? "\\ge " : "\\le "}${dx(a.beta)}`)]);
  sRel.hintRetry = "X zählt die Treffer. Setze rechts vom Relationszeichen die Trefferzahl aus dem Ereignis ein.";
  const steps = [whatStep(rng, a.unk, a.beta), sRel, paramStep(rng, a2)];
  const text2 = a.scn.id === "spiel" ? a.text.replace("einem Gewinnsektor", "einem Gewinnsektor (Wahrscheinlichkeit 0,2)") : a.text;
  return { intro: [introText(text2)], steps, context: `ans2 ${a.scn.id}` };
}

function ansatzStufe3(rng: Rng): Draft {
  const n1 = randInt(rng, 12, 40), n2 = pick(rng, [20, 25, 30, 40]), n3 = pick(rng, [15, 20, 25, 30]), kk = randInt(rng, 5, 10);
  const b1 = pick(rng, [0.9, 0.95, 0.99]), b2 = pick(rng, [0.9, 0.95]), a3 = pick(rng, [0.01, 0.05, 0.1]);
  const p4 = pick(rng, [0.2, 0.3, 0.4]);
  const items = [
    { q: `Wie oft muss man ein Experiment mindestens durchführen, damit mit einer Wahrscheinlichkeit von mindestens ${PCT(b1)} mindestens ein Treffer eintritt?`, v: "n" },
    { q: `Wie groß muss die Trefferwahrscheinlichkeit mindestens sein, damit bei ${n1} Versuchen mit mindestens ${PCT(b2)} mindestens ein Treffer eintritt?`, v: "p" },
    { q: `Ab wie vielen Treffern liegt bei ${n2} Versuchen die Wahrscheinlichkeit dafür bei höchstens ${PCT(a3)}?`, v: "k" },
    { q: `Wie wahrscheinlich sind mindestens ${kk} Treffer bei ${n3} Versuchen mit der Trefferwahrscheinlichkeit ${dt(p4)}?`, v: "w" },
  ];
  const left = shuffle(rng, items);
  const rightKeys = shuffle(rng, ["n", "p", "k", "w"] as const);
  const rightText = rightKeys.map((v) => (v === "w" ? "Wahrscheinlichkeit gesucht" : v === "n" ? "n gesucht" : v === "p" ? "p gesucht" : "k gesucht"));
  const answer = left.map((it) => rightKeys.indexOf(it.v as "n" | "p" | "k" | "w"));
  const ms: { left: number; right: number; message: string }[] = [];
  left.forEach((it, i) => rightKeys.forEach((v, j) => { if (v !== it.v) ms.push({ left: i, right: j, message: "Prüfe, welche der Größen n, p, k und die Wahrscheinlichkeit im Text als Zahl vorgegeben sind." }); }));
  const s1 = step("Ordne jeder Frage zu, welche Größe gesucht ist.", [{ t: "match", left: left.map((l) => l.q), right: rightText, answer, mistakes: ms }],
    `In den Fragen stehen Zahlen wie ${PCT(b1)}. Welche Größe ist jeweils nicht als Zahl genannt?`, rightText.join("; "), left.map((l) => wl(l.v, "Diese Größe ist im Text nicht als Zahl genannt.")));
  s1.hintRetry = `Die erste Frage sucht ${left[0].v}. Ordne so auch die übrigen drei Fragen zu.`;
  // S2: Umschreiben mit anderem Relationszeichen
  const kind = pick(rng, ["gt", "lt", "ge", "le"] as const);
  const kv = randInt(rng, 6, 14);
  const alpha = pick(rng, [0.02, 0.04, 0.05, 0.08]);
  const spec = {
    gt: { show: `P(X>${kv})`, tail: "P(X\\ge ", ans: kv + 1, why: `Zu „mehr als ${kv}“ gehört die ${kv} nicht dazu.`, wrong: kv, close: ")" },
    lt: { show: `P(X<${kv})`, tail: "P(X\\le ", ans: kv - 1, why: `Zu „weniger als ${kv}“ gehört die ${kv} nicht dazu.`, wrong: kv, close: ")" },
    ge: { show: `P(X\\ge ${kv})`, tail: "P(X>", ans: kv - 1, why: `Zu „mindestens ${kv}“ gehört die ${kv} dazu.`, wrong: kv, close: ")" },
    le: { show: `P(X\\le ${kv})`, tail: "P(X<", ans: kv + 1, why: `Zu „höchstens ${kv}“ gehört die ${kv} dazu.`, wrong: kv, close: ")" },
  }[kind];
  const relTex = "\\le ";
  const s2 = step("Schreibe die Ungleichung mit dem anderen Relationszeichen im Ereignis.", [fml([`${spec.show}${relTex}${dx(alpha)}\\;\\Leftrightarrow\\;${spec.tail}`, nf(spec.ans, { mistakes: [pm(spec.wrong, "Prüfe, ob die Grenze zum Ereignis gehört.", spec.why, "Schreibe die Trefferzahlen des Ereignisses auf.")] }), `)${relTex}${dx(alpha)}`])],
    `Gehört die Grenze ${kv} selbst zum Ereignis? Schreibe danach die Trefferzahlen auf.`, `${spec.ans}`, [wl("Umschreiben", "Dieselben Trefferzahlen mit dem anderen Relationszeichen.", `${spec.show}\\le ${dx(alpha)}\\;\\Leftrightarrow\\;${spec.tail}${spec.ans})\\le ${dx(alpha)}`)]);
  return { intro: [text("Vier Fragen zu einer Binomialverteilung. X zählt die Treffer.")], steps: [s1, s2], context: `ans3 ${kind}` };
}
export const ansatzBlock: BlockDef = blkSafe("binprob-ansatz-aufstellen", (level, rng) => (level === 1 ? ansatzStufe1(rng) : level === 2 ? ansatzStufe2(rng) : ansatzStufe3(rng)));

// ===========================================================================
// binprob-n-gegenereignis

const pPowText = (q: number): string => `${dx(q)}`;
const half = (e: number): string => (e === 1 ? "\\frac{1}{2}" : `\\left(\\frac{1}{2}\\right)^{${e}}`);
function nGegStufe1(rng: Rng): Draft {
  const pairs: { beta: number; n: number }[] = [{ beta: 0.6, n: 2 }, { beta: 0.8, n: 3 }, { beta: 0.9, n: 4 }, { beta: 0.95, n: 5 }, { beta: 0.99, n: 7 }, { beta: 0.999, n: 10 }];
  const w = pick(rng, pairs);
  const ctxs = [
    { setup: "Eine Münze wird mehrfach geworfen.", ask: "Wie oft muss man mindestens werfen", clause: "mindestens einmal Zahl fällt" },
    { setup: "Ein Würfel wird mehrfach geworfen.", ask: "Wie oft muss man mindestens werfen", clause: "mindestens einmal eine gerade Zahl fällt" },
    { setup: "Ein Kreisel hat acht gleich große Felder mit den Zahlen 1 bis 8 und wird mehrfach gedreht.", ask: "Wie oft muss man ihn mindestens drehen", clause: "mindestens einmal eine Zahl über 4 erscheint" },
    { setup: "Bei einem Geschicklichkeitsspiel gelingt jeder Versuch mit der Wahrscheinlichkeit 0,5, unabhängig von den anderen.", ask: "Wie viele Versuche braucht man mindestens", clause: "mindestens ein Versuch gelingt" },
    { setup: "Ein Glücksrad hat zwei gleich große Sektoren, einen blauen und einen gelben, und wird mehrfach gedreht.", ask: "Wie oft muss man es mindestens drehen", clause: "mindestens einmal Blau erscheint" },
  ];
  const c = pick(rng, ctxs);
  const intro = [text(`${c.setup} ${c.ask}, damit mit einer Wahrscheinlichkeit von mindestens ${PCT(w.beta)} ${c.clause}?`)];
  const bound = roundDec(1 - w.beta, 4);
  const s1 = step("Forme um: Aus „mindestens einmal“ wird das Gegenereignis „keinmal“.", [fml([`1-\\left(\\frac{1}{2}\\right)^{n}\\ge ${dx(w.beta)}\\;\\Leftrightarrow\\;\\left(\\frac{1}{2}\\right)^{n}\\le `, nf(bound, { mistakes: [pm(w.beta, "Das ist die Schranke für das Ereignis selbst; hier steht die Schranke für das Gegenereignis.", "Aus 1 − (1/2)ⁿ ≥ β wird (1/2)ⁿ ≤ 1 − β.", "Stelle die Ungleichung nach der Potenz um.")] })])],
    `Ziehe die Schranke ${PCT(w.beta)} von 1 ab und drehe das Zeichen.`, dt(bound), [wl("Umformen", "Subtrahiere von 1 und drehe das Relationszeichen.", `1-\\left(\\frac{1}{2}\\right)^{n}\\ge ${dx(w.beta)}\\;\\Leftrightarrow\\;\\left(\\frac{1}{2}\\right)^{n}\\le ${dx(bound)}`)]);
  const m0 = pick(rng, [2, 3, 4, 5, 6].filter((v) => v !== w.n && v <= w.n + 1));
  const s2 = step(`Wie groß ist $\\left(\\frac{1}{2}\\right)^{${m0}}$? Gib den Wert als Dezimalzahl an.`, [text(`(1/2)${m0 === 1 ? "¹" : ["", "", "²", "³", "⁴", "⁵", "⁶", "⁷", "⁸", "⁹", "¹⁰", "¹¹"][m0]} = `, nf(0.5 ** m0))],
    `Multipliziere ½ ${m0}-mal mit sich selbst.`, dt(0.5 ** m0), [wl("Rechnen", `${m0} Faktoren ½.`, `\\left(\\frac{1}{2}\\right)^{${m0}}=\\frac{1}{${2 ** m0}}=${dx(0.5 ** m0)}`)]);
  const s3 = step("Bestimme das kleinste n, für das die Bedingung gilt.", [text("n = ", nf(w.n, { mistakes: [pm(w.n + 1, "Mit diesem n gilt die Bedingung auch, aber es geht kleiner: Prüfe den Wert davor.", "Es gibt ein kleineres n.", "Probiere die Werte unterhalb."), pm(w.n - 1, "Mit diesem n gilt die Bedingung noch nicht.", "Der Wert liegt noch über der Schranke.", "Probiere das nächste n.")] }))],
    `Vergleiche $\\left(\\frac{1}{2}\\right)^{n}$ mit der Schranke für das Gegenereignis zu ${PCT(w.beta)}: Wo kippt der Vergleich?`, `${w.n}`,
    [wl("Probieren", "Die Potenz sinkt mit wachsendem n.", aligned([`${half(w.n - 1)}&=${dx(0.5 ** (w.n - 1))}>${dx(bound)}`, `${half(w.n)}&=${dx(0.5 ** w.n)}\\le ${dx(bound)}`, `n&=${w.n}`]))]);
  s3.hintRetry = `Für n = ${w.n - 1} liegt die Wahrscheinlichkeit ${dt(0.5 ** (w.n - 1))} noch über der Schranke ${dt(bound)}. Probiere das nächste n.`;
  return { intro, steps: [s1, s2, s3], context: `ng1 ${w.n}` };
}

const P2 = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3];
function minN(q: number, bound: number): number { for (let n = 1; n < 400; n++) if (q ** n <= bound + 1e-12) return n; return -1; }
const nCtx = [
  { setup: (p: number) => `${rate(p)} der eingehenden Mails einer Schülerin sind Spam.`, ask: "Wie viele Mails muss man mindestens prüfen", clause: "mindestens eine Spam-Mail dabei ist" },
  { setup: (p: number) => `Bei ${rate(p)} der Fahrten eines Regionalzugs gibt es eine Verspätung.`, ask: "Wie viele Fahrten muss man mindestens beobachten", clause: "mindestens eine verspätete Fahrt dabei ist" },
  { setup: (p: number) => `Bei ${rate(p)} der Fahrräder, die zum Frühjahrs-Check kommen, wird ein Defekt gefunden.`, ask: "Wie viele Fahrräder muss man mindestens prüfen", clause: "mindestens ein defektes Fahrrad dabei ist" },
  { setup: (p: number) => `Ein Basketballspieler trifft den Korb bei ${rate(p)} seiner Würfe nicht.`, ask: "Wie viele Würfe muss man mindestens beobachten", clause: "mindestens ein Fehlwurf dabei ist" },
  { setup: (p: number) => `Bei ${rate(p)} der Lieferungen eines Onlineshops fehlt ein Artikel.`, ask: "Wie viele Lieferungen muss man mindestens prüfen", clause: "mindestens eine Lieferung mit fehlendem Artikel dabei ist" },
];
function nGegStufe2(rng: Rng): Draft {
  const w = retry(() => {
    const p = pick(rng, P2), beta = pick(rng, [0.9, 0.95, 0.99]);
    const bound = 1 - beta;
    const raw = Math.log(bound) / Math.log(1 - p);
    const n = minN(1 - p, bound + 1e-9);
    if (n < 5 || n > 60 || edgeDist(raw, 0) > 0.45) return null;
    return { p, beta, bound: roundDec(bound, 3), n, raw };
  });
  const c = pick(rng, nCtx);
  const q = roundDec(1 - w.p, 4);
  const intro = [text(`${c.setup(w.p)} ${c.ask}, damit mit einer Wahrscheinlichkeit von mindestens ${PCT(w.beta)} ${c.clause}?`)];
  const s1 = step("Forme um: Aus „mindestens ein“ wird das Gegenereignis „keines“.", [fml([`1-${dx(q)}^{n}\\ge ${dx(w.beta)}\\;\\Leftrightarrow\\;${dx(q)}^{n}\\le `, nf(w.bound, { mistakes: [pm(w.beta, "Das ist die Schranke für das Ereignis selbst; hier steht die Schranke für das Gegenereignis.", "Aus 1 − qⁿ ≥ β wird qⁿ ≤ 1 − β.", "Stelle die Ungleichung nach der Potenz um.")] })])],
    `Ziehe die Schranke ${PCT(w.beta)} von 1 ab und drehe das Zeichen.`, dt(w.bound), [wl("Umformen", "Subtrahiere von 1 und drehe das Relationszeichen.", `1-${dx(q)}^{n}\\ge ${dx(w.beta)}\\;\\Leftrightarrow\\;${dx(q)}^{n}\\le ${dx(w.bound)}`)]);
  const m0 = retry(() => { const v = w.n + pick(rng, [-3, -2, -1, 1, 2]); return v >= 2 ? v : null; });
  const val = q ** m0;
  const s2 = step(`Berechne $${dx(q)}^{${m0}}$. Runde auf Zehntausendstel.`, [text(`${dt(q)}^${m0} = `, nf(val, { round: 4, mistakes: [pm(roundDec(w.p ** m0, 4), "Die Basis ist die Wahrscheinlichkeit, dass der Fall nicht eintritt: 1 − p.", "Mit p wird die Wahrscheinlichkeit für „immer ein Treffer“ berechnet.", "Verwende die Basis 1 − p.")].filter((m) => m.value > 0.00005) }))],
    `Setze die Basis 1 − ${PCT(w.p)} in den Rechner ein und potenziere.`, f4(val), [wl("Rechner", "Potenzieren mit der Taste für Hochzahlen.", `${dx(q)}^{${m0}}\\approx ${t4(val)}`)]);
  const s3 = step("Bestimme das kleinste n, für das die Bedingung gilt.", [text("n = ", nf(w.n, { mistakes: [pm(w.n + 1, "Mit diesem n gilt die Bedingung auch, aber es geht kleiner: Prüfe den Wert davor.", "Es gibt ein kleineres n.", "Probiere die Werte unterhalb."), pm(w.n - 1, "Mit diesem n gilt die Bedingung noch nicht.", "Der Wert liegt noch über der Schranke.", "Probiere das nächste n.")] }))],
    `Die Schranke folgt aus ${PCT(w.beta)}. Die Potenz sinkt mit wachsendem n: Ab welchem n ist sie klein genug?`, `${w.n}`,
    [wl("Probieren", "Die Potenz sinkt mit wachsendem n.", aligned([`${dx(q)}^{${w.n - 1}}&\\approx ${t4(q ** (w.n - 1))}>${dx(w.bound)}`, `${dx(q)}^{${w.n}}&\\approx ${t4(q ** w.n)}\\le ${dx(w.bound)}`, `n&=${w.n}`]))]);
  s3.hintRetry = `Für n = ${w.n - 1} ist $${dx(q)}^{${w.n - 1}} \\approx ${t4(q ** (w.n - 1))}$, also noch über ${dt(w.bound)}. Probiere das nächste n.`;
  return { intro, steps: [s1, s2, s3], context: `ng2 ${nCtx.indexOf(c)}` };
}

const P3 = [0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1];
function nGegStufe3(rng: Rng): Draft {
  const w = retry(() => {
    const p = pick(rng, P3), beta = pick(rng, [0.95, 0.99, 0.999]);
    const bound = 1 - beta;
    const raw = Math.log(bound) / Math.log(1 - p);
    if (edgeDist(raw, 0) > 0.45 || edgeDist(raw, 1) < 0.05) return null;
    return { p, beta, bound: roundDec(bound, 3), n: Math.ceil(raw), raw };
  });
  const c = pick(rng, nCtx);
  const q = roundDec(1 - w.p, 4);
  const intro = [text(`${c.setup(w.p)} ${c.ask}, damit mit einer Wahrscheinlichkeit von mindestens ${PCT(w.beta)} ${c.clause}?`)];
  const s1 = step("Forme um: Aus „mindestens ein“ wird das Gegenereignis „keines“.", [fml([`1-${dx(q)}^{n}\\ge ${dx(w.beta)}\\;\\Leftrightarrow\\;${dx(q)}^{n}\\le `, nf(w.bound, { mistakes: [pm(w.beta, "Das ist die Schranke für das Ereignis selbst; hier steht die Schranke für das Gegenereignis.", "Aus 1 − qⁿ ≥ β wird qⁿ ≤ 1 − β.", "Stelle die Ungleichung nach der Potenz um.")] })])],
    `Ziehe die Schranke ${PCT(w.beta)} von 1 ab und drehe das Zeichen.`, dt(w.bound), [wl("Umformen", "Subtrahiere von 1 und drehe das Relationszeichen.", `1-${dx(q)}^{n}\\ge ${dx(w.beta)}\\;\\Leftrightarrow\\;${dx(q)}^{n}\\le ${dx(w.bound)}`)]);
  const opts = [
    { t: `$n\\ge\\frac{\\ln(${dx(w.bound)})}{\\ln(${dx(q)})}$`, ok: true, m: "" },
    { t: `$n\\le\\frac{\\ln(${dx(w.bound)})}{\\ln(${dx(q)})}$`, ok: false, m: "Beim Teilen durch eine negative Zahl dreht sich das Relationszeichen um: ln eines Wertes unter 1 ist negativ." },
    { t: `$n\\ge\\frac{\\ln(${dx(roundDec(w.beta, 3))})}{\\ln(${dx(w.p)})}$`, ok: false, m: "Die Basis der Potenz ist 1 − p, die Schranke ist 1 − β." },
    { t: `$n\\ge\\frac{${dx(w.bound)}}{${dx(q)}}$`, ok: false, m: "Der Exponent n wird mit dem Logarithmus herausgeholt; Teilen der Zahlen allein genügt nicht." },
  ];
  const all = shuffle(rng, opts);
  const s2 = step("Wie geht es weiter, wenn du den Logarithmus anwendest?", [{ t: "choice", options: all.map((o) => o.t), answer: [all.findIndex((o) => o.ok)], mistakes: all.flatMap((o, i) => (o.ok ? [] : [{ option: i, message: o.m }])) }],
    `Ist ln(1 − ${PCT(w.beta)}) positiv oder negativ? Was passiert beim Teilen durch diese negative Zahl?`, "n ≥ ln(Schranke) : ln(Basis)",
    [wl("Logarithmus", "Auf beiden Seiten den Logarithmus bilden; durch die negative Zahl teilen.", `${dx(q)}^{n}\\le ${dx(w.bound)}\\;\\Leftrightarrow\\;n\\cdot\\ln(${dx(q)})\\le\\ln(${dx(w.bound)})\\;\\Leftrightarrow\\;n\\ge\\frac{\\ln(${dx(w.bound)})}{\\ln(${dx(q)})}`)]);
  s2.hintRetry = `ln(${dt(w.bound)}) und ln(${dt(q)}) sind beide negativ. Der Quotient der beiden Werte ist positiv.`;
  const s3 = step("Berechne den Wert. Runde auf Zehntel.", [text("Wert = ", nf(w.raw, { round: 1, mistakes: [pm(roundDec(Math.log(w.beta) / Math.log(w.p), 1), "Die Basis der Potenz ist 1 − p, die Schranke ist 1 − β.", "Es wurden die falschen Zahlen eingesetzt.", "Setze Schranke und Basis aus der Ungleichung ein.")].filter((m) => roundDec(m.value, 1) > 0.05) }))],
    `Teile ln(1 − ${PCT(w.beta)}) durch ln(1 − ${PCT(w.p)}).`, fx1(w.raw), [wl("Rechner", "Quotient der beiden Logarithmen.", `n\\ge\\frac{\\ln(${dx(w.bound)})}{\\ln(${dx(q)})}\\approx ${tx(w.raw, 1)}`)]);
  s3.hintRetry = `ln(${dt(w.bound)}) ≈ ${dt(roundDec(Math.log(w.bound), 3))} und ln(${dt(q)}) ≈ ${dt(roundDec(Math.log(q), 3))}. Welcher Wert wird durch welchen geteilt?`;
  const s4 = step("Bestimme das kleinste n.", [text("n = ", nf(w.n, { mistakes: [pm(w.n + 1, "Mit diesem n gilt die Bedingung auch, aber es geht kleiner: Prüfe den Wert davor.", "Es gibt ein kleineres n.", "Probiere die Werte unterhalb."), pm(Math.floor(w.raw), "Mit diesem n gilt die Bedingung noch nicht.", "Es muss aufgerundet werden, damit die Bedingung gilt.", "Runde den Wert aus dem Rechner auf.")] }))],
    `Der Wert ist ${fx1(w.raw)}. Welche ganze Zahl ist mindestens so groß?`, `${w.n}`, [wl("Aufrunden", "Das kleinste n, das die Bedingung erfüllt, ist die nächste ganze Zahl nach oben.", `n\\ge ${tx(w.raw, 1)}\\;\\Rightarrow\\;n=${w.n}`)]);
  void pPowText;
  return { intro, steps: [s1, s2, s3, s4], context: `ng3 ${nCtx.indexOf(c)}` };
}
const fx1 = (v: number): string => roundDec(v, 1).toFixed(1).replace(".", ",");
export const nGegBlock: BlockDef = blkSafe("binprob-n-gegenereignis", (level, rng) => (level === 1 ? nGegStufe1(rng) : level === 2 ? nGegStufe2(rng) : nGegStufe3(rng)));

// ===========================================================================
// binprob-n-tabelle

const KP = [0.05, 0.07, 0.08, 0.1, 0.12, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4];
/** P(X ≥ k) bei n Versuchen */
const pGe = (n: number, p: number, k: number): number => 1 - binomCdf(n, p, k - 1);
function smallestN(p: number, k: number, beta: number, from = k): number { for (let n = from; n < 400; n++) if (pGe(n, p, k) >= beta - 1e-12) return n; return -1; }
const D4 = (v: number): number => Math.round(v * 1e4) / 1e4;

interface NWork { p: number; k: number; beta: number; n: number }
function nSearch(rng: Rng, kRange: [number, number], nRange: [number, number], gap: number, betas: number[]): NWork {
  return retry(() => {
    const p = pick(rng, KP), k = randInt(rng, kRange[0], kRange[1]), beta = pick(rng, betas);
    const n = smallestN(p, k, beta);
    if (n < nRange[0] || n > nRange[1]) return null;
    if (pGe(n, p, k) - beta < gap || beta - pGe(n - 1, p, k) < gap) return null;
    return { p, k, beta, n };
  });
}
const nIntroText = (w: NWork, unit = "Versuchen"): string => `X zählt die Treffer bei n ${unit}; die Trefferwahrscheinlichkeit ist ${dt(w.p)} in jedem Versuch. Gesucht ist das kleinste n, für das $P(X\\ge ${w.k})\\ge ${dx(w.beta)}$ gilt.`;

function nTabStufe1(rng: Rng): Draft {
  const w = nSearch(rng, [2, 3], [6, 14], 0.002, [0.7, 0.8, 0.9]);
  const start = w.n - randInt(rng, 1, 2);
  const rows = [start, start + 1, start + 2, start + 3].map((n) => ({ n, v: D4(binomCdf(n, w.p, w.k - 1)) }));
  const table = tableOf([["n"], [`P(X ≤ ${w.k - 1})`]], rows.map((r) => [[String(r.n)], [f4(r.v)]]));
  const nShow = rows[randInt(rng, 0, 3)].n;
  const rowShow = rows.find((r) => r.n === nShow)!;
  const intro = [text(`${nIntroText(w)} Die Tabelle zeigt Werte der kumulierten Wahrscheinlichkeit:`), table];
  const v1 = D4(1 - rowShow.v);
  const s1 = step(`Bestimme $P(X\\ge ${w.k})$ für n = ${nShow}.`, [text(`P(X ≥ ${w.k}) = `, nx(v1, { mistakes: [pm(rowShow.v, "Das ist die Wahrscheinlichkeit des Gegenereignisses.", "Die Tabelle gibt P(X ≤ k − 1) an.", "Ziehe den Tabellenwert von 1 ab.")] }))],
    `„Mindestens ${w.k}“ heißt: 1 minus „höchstens …“?`, f4(v1), [wl("Rechnen", "Gegenereignis von 1 abziehen.", `P(X\\ge ${w.k})=1-P(X\\le ${w.k - 1})=1-${t4(rowShow.v)}=${t4(v1)}`)]);
  s1.hintRetry = `In der Zeile n = ${nShow} steht für P(X ≤ ${w.k - 1}) der Wert ${f4(rowShow.v)}. Wie kommst du von P(X ≤ ${w.k - 1}) auf P(X ≥ ${w.k})?`;
  const s2 = step("Bestimme das kleinste n, für das die Bedingung gilt.", [text("n = ", nf(w.n, { mistakes: [pm(w.n + 1, "Mit diesem n gilt die Bedingung auch, aber es geht kleiner: Prüfe den Wert davor.", "Es gibt ein kleineres n.", "Probiere die Werte unterhalb."), pm(w.n - 1, "Mit diesem n gilt die Bedingung noch nicht.", "Die Wahrscheinlichkeit ist noch zu klein.", "Prüfe das nächste n.")] }))],
    `Vergleiche die Tabellenwerte für n = ${rows[0].n} bis ${rows[rows.length - 1].n}. Ab welchem n erreicht P(X ≥ ${w.k}) die Schranke?`, `${w.n}`,
    [wl("Tabelle", `Für jedes n gilt: P(X ≥ ${w.k}) = 1 − Tabellenwert.`, aligned(rows.map((r) => `n=${r.n}:\\quad 1-${t4(r.v)}=${t4(1 - r.v)}${r.n === w.n ? `\\ge ${dx(w.beta)}` : r.n < w.n ? `<${dx(w.beta)}` : ""}`)))]);
  s2.hintRetry = `Bei n = ${w.n - 1} ist P(X ≥ ${w.k}) ≈ ${f4(pGe(w.n - 1, w.p, w.k))}, also noch unter ${dt(w.beta)}. Prüfe das nächste n.`;
  return { intro, steps: [s1, s2], context: `nt1 ${w.k}` };
}

function nTabStufe2(rng: Rng): Draft {
  const w = nSearch(rng, [3, 6], [25, 100], 0.001, [0.8, 0.9, 0.95]);
  const lo = Math.max(w.k, w.n - randInt(rng, 2, 5)), hi = w.n + randInt(rng, 1, 4);
  const intro = [text(nIntroText(w))];
  const mk = (m: number) => {
    const st = step(`Berechne $P(X\\ge ${w.k})$ für n = ${m}. Runde auf Zehntausendstel.`, [text(`P(X ≥ ${w.k}) = `, nf(pGe(m, w.p, w.k), { round: 4, mistakes: [pm(roundDec(binomCdf(m, w.p, w.k - 1), 4), "Das ist die Wahrscheinlichkeit des Gegenereignisses.", "Der Rechner liefert P(X ≤ k).", "Ziehe den Wert von 1 ab."), pm(roundDec(1 - binomCdf(m, w.p, w.k), 4), "Prüfe die Grenze des Gegenereignisses: Welche Werte gehören zu „weniger als“ der Grenze?", "Das Gegenereignis endet an einer anderen Stelle.", "Schreibe die Trefferzahlen des Gegenereignisses auf.")] }))],
      `Das Gegenereignis von „mindestens ${w.k}“ heißt „höchstens …“. Ziehe seinen Wert von 1 ab.`, f4(pGe(m, w.p, w.k)),
      [wl("Rechner", `Kumulierte Verteilung mit n = ${m}, p = ${dt(w.p)} und k = ${w.k - 1}.`, aligned([`P(X\\le ${w.k - 1})&\\approx ${t4(binomCdf(m, w.p, w.k - 1))}`, `P(X\\ge ${w.k})&=1-P(X\\le ${w.k - 1})\\approx ${t4(pGe(m, w.p, w.k))}`]))]);
    st.hintRetry = `Der Tabellenwert für P(X ≤ ${w.k - 1}) bei n = ${m} ist ${f4(binomCdf(m, w.p, w.k - 1))}. Wie kommst du von P(X ≤ ${w.k - 1}) auf P(X ≥ ${w.k})?`;
    return st;
  };
  const s3 = step("Bestimme das kleinste n, für das die Bedingung gilt.", [text("n = ", nf(w.n, { mistakes: [pm(w.n + 1, "Mit diesem n gilt die Bedingung schon: Prüfe den Wert davor.", "Es gibt ein kleineres n.", "Probiere die Werte unterhalb."), pm(w.n - 1, "Mit diesem n gilt die Bedingung noch nicht.", "Die Wahrscheinlichkeit ist noch zu klein.", "Probiere das nächste n.")] }))],
    `Bei p = ${dt(w.p)} wächst P(X ≥ ${w.k}) mit n. Probiere die n zwischen den beiden berechneten Werten.`, `${w.n}`,
    [wl("Probieren", "Die Wahrscheinlichkeit wächst mit n.", aligned([`n=${w.n - 1}:&\\quad P(X\\ge ${w.k})\\approx ${t4(pGe(w.n - 1, w.p, w.k))}<${dx(w.beta)}`, `n=${w.n}:&\\quad P(X\\ge ${w.k})\\approx ${t4(pGe(w.n, w.p, w.k))}\\ge ${dx(w.beta)}`]))]);
  s3.hintRetry = `Bei n = ${w.n - 1} ist P(X ≥ ${w.k}) ≈ ${f4(pGe(w.n - 1, w.p, w.k))}, also noch unter ${dt(w.beta)}. Prüfe das nächste n.`;
  return { intro, steps: [mk(lo), mk(hi), s3], context: `nt2 ${w.k}` };
}

/** P(X = k) ≥ γ: Menge der n, die die Bedingung erfüllen (Intervall) */
function exactWindow(p: number, k: number, gamma: number): { n1: number; n2: number } | null {
  let n1 = -1, n2 = -1;
  for (let n = k; n < 150; n++) { const v = binomCdf(n, p, k) - binomCdf(n, p, k - 1); if (v >= gamma) { if (n1 < 0) n1 = n; n2 = n; } }
  return n1 < 0 ? null : { n1, n2 };
}
function nTabStufe3(rng: Rng): Draft {
  const mono = rng() < 0.6;
  if (mono) {
    const w = nSearch(rng, [3, 5], [18, 60], 0.001, [0.8, 0.9, 0.95]);
    const nStart = w.n - randInt(rng, 3, 6);
    const intro = [text(nIntroText(w))];
    const s1 = step(`Berechne $P(X\\ge ${w.k})$ für n = ${nStart}. Runde auf Zehntausendstel.`, [text(`P(X ≥ ${w.k}) = `, nf(pGe(nStart, w.p, w.k), { round: 4, mistakes: [pm(roundDec(binomCdf(nStart, w.p, w.k - 1), 4), "Das ist die Wahrscheinlichkeit des Gegenereignisses.", "Der Rechner liefert P(X ≤ k).", "Ziehe den Wert von 1 ab.")] }))],
      `Berechne P(X ≤ ${w.k - 1}) bei n = ${nStart} und ziehe den Wert von 1 ab.`, f4(pGe(nStart, w.p, w.k)), [wl("Rechner", "Kumulierte Verteilung, Gegenereignis von 1 abziehen.", `P(X\\ge ${w.k})\\approx ${t4(pGe(nStart, w.p, w.k))}`)]);
    s1.hintRetry = `Der Tabellenwert für P(X ≤ ${w.k - 1}) bei n = ${nStart} ist ${f4(binomCdf(nStart, w.p, w.k - 1))}. Ziehe ihn von 1 ab.`;
    const opts = ["Ja, denn mit mehr Versuchen kann die Trefferzahl nur größer werden.", "Nein, denn bei zu vielen Versuchen sinkt die Trefferwahrscheinlichkeit wieder.", "Nein, denn das hängt davon ab."];
    const s2 = step(`Gilt die Bedingung für alle n, die größer sind als das kleinste n, das sie erfüllt?`, [choiceOpts(rng, [{ text: opts[0], ok: true }, { text: opts[1], ok: false, msg: "Mit mehr Versuchen können es nur mehr Treffer werden: P(X ≥ k) wächst." }, { text: opts[2], ok: false, msg: "Die Wahrscheinlichkeit ist berechenbar; sie hängt nicht vom Zufall ab." }])],
      `Was passiert mit P(X ≥ ${w.k}), wenn man mehr Versuche macht?`, opts[0], [wl("Monotonie", "Jeder zusätzliche Versuch kann die Trefferzahl nur erhöhen.", `P_{n+1}(X\\ge ${w.k})\\ge P_{n}(X\\ge ${w.k})`)]);
    const s3 = step("Bestimme das kleinste n, für das die Bedingung gilt.", [text("n = ", nf(w.n, { mistakes: [pm(w.n + 1, "Mit diesem n gilt die Bedingung auch, aber es geht kleiner: Prüfe den Wert davor.", "Es gibt ein kleineres n.", "Probiere die Werte unterhalb."), pm(w.n - 1, "Mit diesem n gilt die Bedingung noch nicht.", "Die Wahrscheinlichkeit ist noch zu klein.", "Probiere das nächste n.")] }))],
      `Probiere das nächste n nach deinem Startwert und vergleiche P(X ≥ ${w.k}) mit der Schranke.`, `${w.n}`, [wl("Probieren", "Die Wahrscheinlichkeit wächst mit n.", aligned([`n=${w.n - 1}:&\\quad ${t4(pGe(w.n - 1, w.p, w.k))}<${dx(w.beta)}`, `n=${w.n}:&\\quad ${t4(pGe(w.n, w.p, w.k))}\\ge ${dx(w.beta)}`]))]);
    s3.hintRetry = `Bei n = ${w.n - 1} ist P(X ≥ ${w.k}) ≈ ${f4(pGe(w.n - 1, w.p, w.k))}, also noch unter ${dt(w.beta)}. Prüfe das nächste n.`;
    return { intro, steps: [s1, s2, s3], context: "nt3 mono" };
  }
  const w = retry(() => {
    const p = pick(rng, [0.05, 0.08, 0.1, 0.12, 0.15, 0.2]), k = randInt(rng, 1, 3);
    const mx = Math.max(...Array.from({ length: 120 }, (_, i) => binomCdf(i + k, p, k) - binomCdf(i + k, p, k - 1)));
    const gamma = roundDec(Math.floor(mx * 100 - 3) / 100, 2);
    if (gamma < 0.1) return null;
    const win = exactWindow(p, k, gamma);
    if (!win || win.n2 - win.n1 < 3 || win.n1 < k + 2) return null;
    const m = (n: number) => Math.abs(binomCdf(n, p, k) - binomCdf(n, p, k - 1) - gamma);
    if ([win.n1, win.n1 - 1, win.n2, win.n2 + 1].some((n) => m(n) < 0.0008)) return null;
    return { p, k, gamma, ...win };
  });
  const pe = (n: number) => binomCdf(n, w.p, w.k) - binomCdf(n, w.p, w.k - 1);
  const nStart = Math.max(w.k + 1, w.n1 - randInt(rng, 2, 4));
  const intro = [text(`X zählt die Treffer bei n Versuchen; die Trefferwahrscheinlichkeit ist ${dt(w.p)} in jedem Versuch. Gesucht ist das kleinste n, für das P(X = ${w.k}) ≥ ${dt(w.gamma)} gilt.`)];
  const s1 = step(`Berechne $P(X=${w.k})$ für n = ${nStart}. Runde auf Zehntausendstel.`, [text(`P(X = ${w.k}) = `, nf(pe(nStart), { round: 4, mistakes: [pm(roundDec(binomCdf(nStart, w.p, w.k), 4), `Das ist die Wahrscheinlichkeit für „höchstens ${w.k}“. Gefragt ist „genau ${w.k}“.`, "Der Rechner liefert zwei Arten von Werten.", "Wähle die Einzelwahrscheinlichkeit.")] }))],
    `Einzelwahrscheinlichkeit heißt genau ${w.k} Treffer, nicht höchstens. Welcher Wert passt bei n = ${nStart}?`, f4(pe(nStart)), [wl("Rechner", "Einzelwahrscheinlichkeit der Binomialverteilung.", `P(X=${w.k})\\approx ${t4(pe(nStart))}`)]);
  s1.hintRetry = `Bei n = ${nStart} ist P(X ≤ ${w.k}) ≈ ${f4(binomCdf(nStart, w.p, w.k))} und P(X ≤ ${w.k - 1}) ≈ ${f4(binomCdf(nStart, w.p, w.k - 1))}. Bilde die Differenz.`;
  const opts = ["Ja, denn mit mehr Versuchen wird jede Trefferzahl wahrscheinlicher.", "Nein, denn für sehr große n wird genau diese kleine Trefferzahl unwahrscheinlich.", "Ja, denn die Wahrscheinlichkeit hängt nur von p und nicht von n ab, wie bei jedem Zufallsexperiment."];
  const s2 = step(`Gilt die Bedingung für alle n, die größer sind als das kleinste n, das sie erfüllt?`, [choiceOpts(rng, [{ text: opts[0], ok: false, msg: "Bei „genau k“ wird die Wahrscheinlichkeit bei großem n wieder kleiner." }, { text: opts[1], ok: true }, { text: opts[2], ok: false, msg: "Die Wahrscheinlichkeit hängt von n ab: Bei genau k Treffern wird sie bei großem n wieder kleiner." }])],
    `Bei sehr vielen Versuchen: Wird P(X = ${w.k}) dann größer oder kleiner?`, opts[1], [wl("Verlauf", `P(X = ${w.k}) steigt zuerst und fällt später wieder.`, `P_{${w.n1}}(X=${w.k})\\ge ${dx(w.gamma)}\\quad\\text{und}\\quad P_{${w.n2 + 1}}(X=${w.k})<${dx(w.gamma)}`)]);
  const s3 = step("Bestimme das kleinste n, für das die Bedingung gilt.", [text("n = ", nf(w.n1, { mistakes: [pm(w.n1 + 1, "Mit diesem n gilt die Bedingung auch, aber es geht kleiner: Prüfe den Wert davor.", "Es gibt ein kleineres n.", "Probiere die Werte unterhalb."), pm(w.n1 - 1, "Mit diesem n gilt die Bedingung noch nicht.", "Die Wahrscheinlichkeit ist noch zu klein.", "Probiere das nächste n.")] }))],
    `Probiere vom Startwert aus weiter, bis P(X = ${w.k}) die Schranke ${dt(w.gamma)} erreicht.`, `${w.n1}`, [wl("Probieren", "Die Wahrscheinlichkeit steigt zunächst.", aligned([`n=${w.n1 - 1}:&\\quad ${t4(pe(w.n1 - 1))}<${dx(w.gamma)}`, `n=${w.n1}:&\\quad ${t4(pe(w.n1))}\\ge ${dx(w.gamma)}`]))]);
  s3.hintRetry = `Bei n = ${w.n1 - 1} ist P(X = ${w.k}) ≈ ${f4(pe(w.n1 - 1))}, also noch unter ${dt(w.gamma)}. Prüfe das nächste n.`;
  return { intro, steps: [s1, s2, s3], context: "nt3 exact" };
}
export const nTabelleBlock: BlockDef = blkSafe("binprob-n-tabelle", (level, rng) => (level === 1 ? nTabStufe1(rng) : level === 2 ? nTabStufe2(rng) : nTabStufe3(rng)));

