// Klasse 6 · Kapitel 5 · Abschnitt „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zur Symmetrie.
// Siehe docs/plan-knobeln/KLASSE-5-6.md. Offene Antworten werden über Bedingungen geprüft (accept, distinct),
// Begründungen als Auswahl („Welche Regel stimmt?“) mit eigener Rückmeldung je falscher Option.

import type { BlockDef, Content, Inline, Level, Pt, Rng, Step } from "../types";
import {
  ALL, block, choiceM, fmt, mk as mk0, multiChoiceM, pick, randInt, retry, sample, selectM, shuffle, step, table, text,
} from "./util-f7-knobel";
import type { Draft } from "./util-f7-knobel";
import { num } from "./util-f7-k3b";

/** Fehlerhinweis mit eigenem „So kommst du weiter“ */
const mk = (value: number, message: string, next?: string) => ({ ...mk0(value, message), ...(next ? { next } : {}) });

/** Auswahl mit gleich langen Optionen: eine richtige Aussage (zufällig aus rights), drei falsche (zufällig aus wrongs) */
function fairChoice(rng: Rng, rights: string[], wrongs: { text: string; message: string; next: string }[]): Content {
  // Die richtige Option soll nur in etwa jedem vierten Fall die längste sein
  const wantLongest = rng() < 0.25;
  let right = pick(rng, rights);
  let ws = sample(rng, wrongs, 3);
  for (let i = 0; i < 40; i++) {
    const isLongest = ws.every((w) => w.text.length <= right.length);
    if (isLongest === wantLongest) break;
    right = pick(rng, rights);
    ws = sample(rng, wrongs, 3);
  }
  const c = choiceM(rng, right, ws.map((w) => w.text), (o) => ws.find((w) => w.text === o)!.message, 4) as Extract<Content, { t: "choice" }>;
  return { ...c, mistakes: c.mistakes?.map((m) => ({ ...m, next: ws.find((w) => w.text === c.options[m.option])?.next })) };
}

/** setzt für alle Fehler ohne eigenes „So kommst du weiter“ den Satz der Übung (Zahl, Auswahl) */
function fillNext<T>(node: T, num: string, sel: string): T {
  if (Array.isArray(node)) return node.map((x) => fillNext(x, num, sel)) as unknown as T;
  if (!node || typeof node !== "object") return node;
  const o = node as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) out[k] = fillNext(v, num, sel);
  if (Array.isArray(out.mistakes)) {
    const dflt = o.gap === "number" ? num : o.gap === "select" || o.t === "choice" ? sel : undefined;
    if (dflt) out.mistakes = (out.mistakes as Record<string, unknown>[]).map((m) => ({ ...m, next: m.next ?? dflt }));
  }
  return out as T;
}
const withNext = (d: Draft, num: string, sel: string): Draft => ({ ...d, steps: fillNext(d.steps, num, sel) });

const iGap = (answer: number, mistakes: { v: number; m: string }[] = [], width = 3, unit?: string) => num(answer, {
  width, ...(unit ? { unit } : {}),
  mistakes: mistakes.filter((x) => Number.isFinite(x.v) && x.v >= 0 && Number.isInteger(x.v)).map((x) => mk(x.v, x.m)),
});

// ===========================================================================
// knobel-symmetrie-woerter

/** Buchstaben, die an einer waagerechten bzw. senkrechten Achse durch ihre Mitte gespiegelt gleich bleiben */
const H_LETTERS = "BCDEHIKOX";
const V_LETTERS = "AHIMOTUVWXY";
const H_NOT = "AFGJLMNPQRSTUVWYZ";
const V_NOT = "BCDEFGJKLNPQRSZ";

const isH = (w: string) => [...w].every((c) => H_LETTERS.includes(c));
const isV = (w: string) => [...w].every((c) => V_LETTERS.includes(c)) && [...w].reverse().join("") === w;

const WORDS = [
  "ECHO", "HOCH", "KOCH", "BOX", "DICKE", "HECK", "KICK", "CODE", "BOCK", "DOCH", "HEIDE", "BIO",
  "TOT", "OTTO", "UHU", "AHA", "WOW", "TAT", "TUT", "OHO", "OHIO", "XOX",
  "MAMA", "OMA", "ANNA", "RADAR", "ROTOR", "TOTO", "AUTO", "MOTTO", "BAUM", "HAUS", "TISCH", "ROSE", "TOR", "BAD", "ECHT",
  "HACK", "BUCH", "DACH", "NASE", "HOLZ", "OHR", "BOOT", "KAKAO", "HAUT", "LOCH", "KOHL",
];
/** Buchstabenfolgen, die beide Achsen haben */
const BOTH = WORDS.filter((w) => isH(w) && isV(w));
const H_ONLY = WORDS.filter((w) => isH(w) && !isV(w));
const V_ONLY = WORDS.filter((w) => isV(w) && !isH(w));
const NONE = WORDS.filter((w) => !isH(w) && !isV(w));

function symmetrieWoerter(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const horizontal = level === 1;
    const axis = horizontal ? "waagerechten" : "senkrechten";
    const good = horizontal ? H_LETTERS : V_LETTERS;
    const bad = horizontal ? H_NOT : V_NOT;
    const kLetters = pick(rng, [1, 2, 3, 4, 5]);
    const letters = sample(rng, [...good], kLetters).concat(sample(rng, [...bad], 6 - kLetters));
    const letterStep = multiChoiceM(rng, letters.slice(0, kLetters), letters.slice(kLetters), (option, missing) => missing
      ? `Prüfe den Buchstaben ${option} noch einmal: Stelle ihn dir an einer ${axis} Achse in seiner Mitte gespiegelt vor.`
      : `Zeichne ${option} auf Papier und falte an der ${axis} Linie durch die Mitte. Passen die Hälften aufeinander?`);

    // Wörter: die Hälfte spiegelsymmetrisch, dazu Fastsymmetrische
    const okWords = horizontal ? H_ONLY.concat(BOTH) : V_ONLY.concat(BOTH);
    const near = horizontal ? NONE.concat(V_ONLY).filter((w) => !isH(w)) : NONE.concat(H_ONLY).filter((w) => !isV(w));
    const tricky = horizontal
      ? near.filter((w) => [...w].filter((c) => H_LETTERS.includes(c)).length >= w.length - 1)
      : near.filter((w) => [...w].every((c) => V_LETTERS.includes(c)) || [...w].reverse().join("") === w);
    const correctN = pick(rng, [1, 2, 3, 4, 5]);
    const right = sample(rng, okWords, correctN);
    const trickyPick = sample(rng, tricky, Math.min(tricky.length, 2, 6 - correctN));
    const rest = sample(rng, near.filter((w) => !trickyPick.includes(w)), 6 - correctN - trickyPick.length);
    const wrong = trickyPick.concat(rest);
    const wordStep = multiChoiceM(rng, right, wrong, (option, missing) => missing
      ? `Prüfe ${option} Buchstabe für Buchstabe noch einmal. ${horizontal ? "Bleibt jeder Buchstabe bei der Spiegelung gleich?" : "Bleibt jeder Buchstabe gleich, und liest sich das Wort auch rückwärts gleich?"}`
      : horizontal
        ? `Spiegle ${option} Buchstabe für Buchstabe an der waagerechten Achse. Einer davon sieht danach anders aus.`
        : `Prüfe zwei Dinge bei ${option}: Ist jeder Buchstabe selbst symmetrisch, und liest sich das Wort rückwärts genauso?`);
    return withNext({
      intro: [horizontal
        ? { ...text("Alle Wörter sind in Blockbuchstaben geschrieben. Die Spiegelachse liegt waagerecht in der Mitte der Zeile. Oben und unten werden dabei vertauscht."),
          keyAs: [text("Alle Wörter sind in Blockbuchstaben geschrieben. Die Spiegelachse liegt waagerecht in der Mitte der Zeile. Das Wort kippt dabei um.")] }
        : text("Alle Wörter sind in Blockbuchstaben geschrieben. Die Spiegelachse liegt senkrecht in der Mitte des Wortes. Das Wort wird dabei umgedreht.")],
      steps: [
        step(`Welche Buchstaben sehen nach der Spiegelung an einer ${axis} Achse in ihrer Mitte genauso aus?`, [letterStep],
          "Stelle dir jeden Buchstaben als Figur vor. Passt die obere (linke) Hälfte genau auf die untere (rechte)?",
          horizontal
            ? `Bei einer waagerechten Achse müssen die obere und die untere Hälfte gleich sein.; Das gilt für ${letters.slice(0, kLetters).join(", ")}.`
            : `Bei einer senkrechten Achse müssen die linke und die rechte Hälfte gleich sein.; Das gilt für ${letters.slice(0, kLetters).join(", ")}.`),
        step(`Welche Wörter sehen nach der Spiegelung an der ${axis} Achse genauso aus?`, [wordStep],
          horizontal ? "Prüfe jeden Buchstaben. Ein einziger veränderter Buchstabe verändert das Wort." : "Prüfe zwei Dinge: Jeder Buchstabe muss symmetrisch sein, und die Reihenfolge der Buchstaben kehrt sich um.",
          horizontal
            ? `Alle Buchstaben des Wortes müssen an der waagerechten Achse gleich bleiben.; Die Reihenfolge ändert sich dabei nicht.; Richtig sind ${right.join(", ")}.`
            : `Alle Buchstaben müssen symmetrisch sein, und das Wort muss rückwärts gelesen gleich bleiben.; Richtig sind ${right.join(", ")}.`),
      ],
    }, "Spiegle den Buchstaben im Kopf oder zeichne ihn: Bleibt er gleich?", "Prüfe jeden Buchstaben des Wortes einzeln und, bei der senkrechten Achse, auch die Reihenfolge.");
  }

  // Stufe 3: Achsen je Wort bestimmen
  const kinds: ("H" | "V" | "B" | "N")[] = retry(() => {
    const list = Array.from({ length: 4 }, () => pick(rng, ["H", "V", "B", "N", "N"] as const));
    return new Set(list).size >= 3 ? list : null;
  });
  const used = new Set<string>();
  const pickWord = (k: "H" | "V" | "B" | "N") => retry(() => { const w = pick(rng, k === "H" ? H_ONLY : k === "V" ? V_ONLY : k === "B" ? BOTH : NONE); return used.has(w) ? null : (used.add(w), w); });
  const words = kinds.map((k) => ({ k, w: pickWord(k) }));
  const OPT = ["waagerecht", "senkrecht", "beide", "keine"];
  const idx = { H: 0, V: 1, B: 2, N: 3 };
  const label = (k: "H" | "V" | "B" | "N") => (k === "H" ? "Nur eine waagerechte Achse." : k === "V" ? "Nur eine senkrechte Achse." : k === "B" ? "Eine waagerechte und eine senkrechte Achse." : "Keine dieser beiden Achsen.");
  const msgFor = (w: string, o: string) => o === "waagerecht"
    ? `Prüfe die Buchstaben von ${w} einzeln an der waagerechten Achse. Bleibt jeder Buchstabe gleich?`
    : o === "senkrecht"
      ? `Lies ${w} rückwärts und prüfe jeden Buchstaben an der senkrechten Achse.`
      : o === "beide"
        ? `Prüfe beide Achsen für ${w} getrennt. Passt wirklich jede?`
        : `Prüfe noch einmal, ob bei ${w} nicht doch eine der beiden Achsen passt.`;
  const rows = words.map(({ k, w }) => [[w], [selectM(OPT, idx[k], (o) => msgFor(w, o))]]) as Inline[][][];
  const table3: Content = table(["Wort", "Achsen, an denen es gleich bleibt"], rows.map((r) => r.map((c) => c as Inline[])) as unknown as (string | Inline | Inline[])[][]);
  const reason = fairChoice(rng, [
    "Jeder Buchstabe ist selbst symmetrisch, und das Wort liest sich rückwärts gleich.",
    "Alle Buchstaben sind symmetrisch, und das Wort bleibt rückwärts gleich.",
  ], [
    { text: "Jeder Buchstabe ist selbst symmetrisch, und das Wort hat eine gerade Länge.", message: "Vergleiche TOT und OTTO. Zählt die Länge des Wortes überhaupt?", next: "Prüfe TOT und OTTO: Beide bleiben gleich, obwohl ihre Längen verschieden sind." },
    { text: "Das Wort liest sich rückwärts gleich, und es hat höchstens vier Buchstaben.", message: "Denke an ANNA: Sie liest sich rückwärts gleich. Bleibt das N im Spiegel gleich?", next: "Spiegle die Buchstaben von ANNA einzeln an der senkrechten Achse." },
    { text: "Jeder Buchstabe ist selbst symmetrisch, das allein reicht schon aus.", message: "Denke an OMA: O, M und A sind symmetrisch. Wie sieht das Wort im Spiegel aus?", next: "Schreibe OMA und das gespiegelte Wort untereinander und vergleiche." },
    { text: "Das Wort liest sich rückwärts gleich, das allein reicht schon aus.", message: "Denke an ANNA: Sie liest sich rückwärts gleich. Bleibt das N im Spiegel gleich?", next: "Spiegle die Buchstaben von ANNA einzeln an der senkrechten Achse." },
  ]);
  return withNext({
    intro: [text("Alle Wörter sind in Blockbuchstaben geschrieben. Die Wörter stehen in einer Zeile. Es gibt eine waagerechte Achse in der Mitte der Zeile und eine senkrechte Achse in der Mitte des Wortes.")],
    steps: [
      step("Bei welchen Achsen sieht das Wort nach der Spiegelung genauso aus?", [table3],
        "Prüfe die waagerechte Achse mit jedem Buchstaben einzeln. Prüfe die senkrechte Achse mit der Reihenfolge und den Buchstaben.",
        words.map(({ k, w }) => `${w} hat ${label(k).charAt(0).toLowerCase()}${label(k).slice(1)}`).join(" ; ").replace(/\. ; /g, ".; ")),
      step("Wann bleibt ein Wort bei der senkrechten Achse gleich?", [reason],
        "Teste ein Wort wie OMA, ANNA und TOT.",
        "Es müssen zwei Bedingungen zugleich gelten.; Jeder Buchstabe ist symmetrisch, und das Wort liest sich rückwärts gleich."),
    ],
  }, "Spiegle die Buchstaben einzeln und lies das Wort rückwärts.", "Prüfe jedes Wort an beiden Achsen getrennt.");
}

// ===========================================================================
// knobel-uhr-spiegel

const clock2 = (h: number, m: number) => `${h}:${String(m).padStart(2, "0")}`;

function uhrSpiegel(level: Level, rng: Rng): Draft {
  const mins = level === 1 ? [0, 30] : level === 2 ? [10, 15, 45, 50] : [5, 20, 25, 35, 40, 55];
  const mirrorOf = (h: number, m: number) => {
    const total = (720 - (h * 60 + m)) % 720;
    const rh = Math.floor(total / 60) === 0 ? 12 : Math.floor(total / 60);
    return { rh, rm: total % 60 };
  };
  const draw = (taken?: { h: number; m: number }) => retry(() => {
    const hh = randInt(rng, 1, 11);
    const mm = pick(rng, mins);
    if ((hh === 6 && mm === 0) || (mm === 30 && hh === 5)) return null;
    // 11:xx im Spiegel wäre 12:xx in Wirklichkeit, beide zusammen dann 24 statt 12 Stunden
    if (hh === 11 && mm !== 0) return null;
    return taken && taken.h === hh && taken.m === mm ? null : { h: hh, m: mm };
  });
  const { h, m } = draw();
  const { rh, rm } = mirrorOf(h, m);
  const hourMist: { v: number; m: string; n: string }[] = [{ v: h, m: "Das ist die Zeit auf der Spiegeluhr. Gefragt ist die wirkliche Uhr.", n: "Die wirkliche Zeit und die Spiegelzeit ergeben zusammen 12 Stunden. Rechne damit." }];
  if (m !== 0) hourMist.push({ v: (12 - h) % 12 === 0 ? 12 : 12 - h, m: "Die Minuten fehlen noch bis zur vollen Stunde. Dadurch ändert sich auch die Stunde.", n: "Rechne die Spiegelzeit von 12:00 Uhr ab, nicht nur die Stunden." });
  const minuteMist: { v: number; m: string; n: string }[] = [{ v: m, m: "Im Spiegel sind links und rechts vertauscht. Der Minutenzeiger liegt anders als auf der wirklichen Uhr.", n: "Zähle auf der Spiegeluhr, wie viele Minuten bis zur nächsten vollen Stunde fehlen." }];
  const gap = (answer: number, list: { v: number; m: string; n: string }[]) => num(answer, { width: 2, mistakes: list.filter((x) => x.v !== answer && Number.isInteger(x.v) && x.v >= 0).map((x) => mk(x.v, x.m, x.n)) });
  const t = clock2(h, m);

  const stepOne = {
    ...step("Wie spät ist es wirklich?", [
      { t: "clock", h, m, label: "Spiegelbild der Uhr" } as Content,
      text("Es ist ", gap(rh, hourMist), " Uhr und ", gap(rm, minuteMist), " Minuten."),
    ],
    "Im Spiegel sind links und rechts vertauscht. Wie weit ist der Minutenzeiger auf der Spiegeluhr von der 12 entfernt?",
    `Die Spiegeluhr zeigt ${t} Uhr.; Beide Zeiten ergeben zusammen 12 Stunden.; Die wirkliche Zeit ist 12:00 Uhr − ${t} Uhr = ${clock2(rh, rm)} Uhr.`),
    hintRetry: m === 0
      ? `Wie viele Stunden fehlen von ${t} Uhr bis 12:00 Uhr?`
      : `Rechne zuerst von ${t} Uhr bis zur nächsten vollen Stunde. Rechne dann die Stunden bis 12:00 Uhr.`,
  };
  const steps: Step[] = [stepOne];

  if (level < 3) {
    steps.push(step("Vergleiche die beiden Zeiten. Welche Regel steckt dahinter?", [
      text(`Spiegeluhr ${t} Uhr und wirkliche Uhr ${clock2(rh, rm)} Uhr ergeben zusammen `, num(12, { width: 2, mistakes: [mk(24, "Rechne die Stunden und Minuten beider Zeiten zusammen. Ergibt das einen ganzen Tag?", "Addiere erst die Minuten, dann die Stunden, und wandle 60 Minuten in 1 Stunde um.")] }), " Stunden."),
    ],
    `Addiere ${t} und ${clock2(rh, rm)}. Erst die Minuten, dann die Stunden.`,
    `${t} + ${clock2(rh, rm)} ergibt 12:00.; Spiegeluhr und wirkliche Uhr zeigen zusammen immer 12 Stunden.`));
    const second = draw({ h, m });
    const s2 = mirrorOf(second.h, second.m);
    steps.push(step("Eine andere Uhr im Spiegel. Wende die Regel an.", [
      { t: "clock", h: second.h, m: second.m, label: "Spiegelbild einer zweiten Uhr" } as Content,
      text("Es ist ", gap(s2.rh, [{ v: second.h, m: "Das ist die Zeit auf der Spiegeluhr. Gefragt ist die wirkliche Uhr.", n: "Rechne 12:00 Uhr minus die Zeit der Spiegeluhr." }]), " Uhr und ", gap(s2.rm, [{ v: second.m, m: "Im Spiegel sind links und rechts vertauscht.", n: "Zähle die Minuten bis zur nächsten vollen Stunde." }]), " Minuten."),
    ],
    `Wie viel fehlt der Spiegeluhr ${clock2(second.h, second.m)} Uhr bis 12:00 Uhr?`,
    `Spiegeluhr und wirkliche Uhr ergeben zusammen 12 Stunden.; 12:00 Uhr − ${clock2(second.h, second.m)} Uhr = ${clock2(s2.rh, s2.rm)} Uhr.`));
  } else {
    const d = randInt(rng, 1, 10);
    const realMin = ((12 - d) * 60) / 2;
    const rH = Math.floor(realMin / 60);
    const rM = realMin % 60;
    steps.push(step(`Eine andere Uhr: Die Spiegeluhr zeigt genau ${d} ${d === 1 ? "Stunde" : "Stunden"} mehr als die wirkliche Uhr. Die wirkliche Uhr zeigt eine Zeit zwischen 1 Uhr und 6 Uhr. Wie spät ist es wirklich?`, [
      text("Es ist ", gap(rH, [{ v: d, m: `Das ist der Unterschied der beiden Zeiten, nicht die wirkliche Uhrzeit.`, n: "Beide Zeiten ergeben zusammen 12 Stunden, und eine ist um den Unterschied größer." }]), " Uhr und ", gap(rM, []), " Minuten."),
    ],
    "Die beiden Zeiten ergeben zusammen 12 Stunden. Wie groß ist die kleinere, wenn die größere um den Unterschied abweicht?",
    `Spiegelzeit und wirkliche Zeit ergeben zusammen 12 Stunden.; Wirklich + ${d} ${d === 1 ? "Stunde" : "Stunden"} = Spiegelzeit, also ist 2 · wirklich + ${d} ${d === 1 ? "Stunde" : "Stunden"} = 12 Stunden.; Die wirkliche Zeit ist ${clock2(rH, rM)} Uhr.`));
  }
  return withNext({ intro: [text("Mia schaut in einen Spiegel und sieht darin eine Uhr. Die Uhr unten zeigt, was Mia im Spiegel sieht.")], steps },
    "Rechne 12:00 Uhr minus die Zeit der Spiegeluhr, Stunden und Minuten zusammen.", "Prüfe die Regel mit 12 Stunden an deiner Aufgabe.");
}

// ===========================================================================
// knobel-falten-schneiden

function faltenSchneidenRaw(level: Level, rng: Rng): Draft {
  const rule = (f: number) => fairChoice(rng, [
    `Nach ${f} ${f === 1 ? "Faltung" : "Faltungen"} liegen ${2 ** f} Lagen übereinander, ein Schnitt macht ${2 ** f} Löcher.`,
    "Jedes Falten verdoppelt die Lagen, darum verdoppelt sich auch die Zahl der Löcher.",
  ], [
    { text: `Nach ${f} ${f === 1 ? "Faltung" : "Faltungen"} liegen ${f === 1 ? 3 : f + 1} Lagen übereinander, ein Schnitt macht ${f === 1 ? 3 : f + 1} Löcher.`, message: `Nach einer Faltung sind es 2 Lagen, nach zwei Faltungen aber 4 und nicht 3. Zähle weiter.`, next: "Zähle die Lagen nach jeder Faltung einzeln auf: 1, 2, 4 und so weiter." },
    { text: "Jedes Falten fügt zwei neue Löcher hinzu, denn es gibt zwei neue Kanten.", message: "Vergleiche eine, zwei und drei Faltungen. Kommen jedes Mal gleich viele Löcher dazu?", next: "Rechne die Löcher nach einer, zwei und drei Faltungen aus und vergleiche die Unterschiede." },
    { text: "Die Zahl der Löcher hängt nur von den Schnitten ab, das Falten ändert nichts.", message: "Probiere es mit einem Blatt: Ungefaltet ergibt ein Schnitt ein Loch. Wie ist es gefaltet?", next: "Überlege, durch wie viele Papierlagen ein Schnitt geht, wenn das Blatt gefaltet ist." },
    { text: "Jedes Falten verdreifacht die Lagen, darum verdreifacht sich die Zahl der Löcher.", message: "Nach einmal Falten liegen zwei Lagen übereinander. Wie viele sind es nach zweimal Falten?", next: "Zähle die Lagen nach einer und nach zwei Faltungen und vergleiche mit dem Dreifachen." },
  ]);
  const ruleStep = (lastFolds: number) => step("Warum ändert sich die Zahl der Löcher so? Welche Begründung stimmt?", [rule(lastFolds)],
    "Wie viele Lagen Papier liegen nach jedem Falten übereinander?",
    "Beim Falten liegen doppelt so viele Lagen übereinander.; Der Schnitt geht durch alle Lagen, also entstehen doppelt so viele Löcher.");

  if (level === 1) {
    const pairs = retry(() => {
      const all: [number, number][] = [];
      for (let n = 1; n <= 4; n++) for (let k = 1; k <= 3; k++) all.push([n, k]);
      const s = sample(rng, all, 3);
      return new Set(s.map((x) => x[0] * 10 + x[1])).size === 3 && new Set(s.map((x) => x[0] * x[1] * 1000 + x[0])).size === 3 ? s : null;
    });
    const gaps = pairs.map(([n, k]) => text(`${n === 1 ? "Einmal" : fmt(n) + "-mal"} gefaltet und ${k === 1 ? "ein Loch" : k + " Löcher"} geschnitten. Es entstehen `, iGap(k * 2 ** n, [{ v: n === 1 ? k + 2 : k * (n + 1), m: "Das Falten verdoppelt die Zahl der Löcher jedes Mal, es kommen nicht immer gleich viele dazu." }, { v: k * n, m: "Die Lagen wachsen nicht um 1 je Falten. Nach einmal Falten sind es 2 Lagen, nach zweimal 4." }], 3), " Löcher."));
    return {
      intro: [text("Ein Blatt wird immer in der Mitte gefaltet. Dann werden Löcher durch alle Lagen geschnitten, und das Blatt wird wieder aufgeklappt.")],
      steps: [
        { ...step("Wie viele Löcher hat das Blatt nach dem Aufklappen?", gaps,
          `Wie viele Lagen Papier liegen übereinander, wenn du ${pairs[0][0]}-mal gefaltet hast?`,
          pairs.map(([n, k]) => `Nach ${n} ${n === 1 ? "Faltung" : "Faltungen"} liegen ${2 ** n} Lagen übereinander, bei ${k} ${k === 1 ? "Loch" : "Löchern"} sind das ${k * 2 ** n} Löcher`).join(".; ") + "."),
          hintRetry: pairs[0][0] === 1 ? "Nach einmal Falten liegen 2 Lagen übereinander. Wie viele Löcher macht dann ein Schnitt?" : `Nach einmal Falten liegen 2 Lagen übereinander, nach zweimal 4. Wie geht es weiter bis zu ${pairs[0][0]} Faltungen?` },
        ruleStep(pairs[0][0]),
      ],
    };
  }

  if (level === 2) {
    const forward = retry(() => {
      const a: [number, number] = [randInt(rng, 4, 6), randInt(rng, 1, 2)];
      const b: [number, number] = [randInt(rng, 3, 5), randInt(rng, 2, 4)];
      return a[0] * a[1] * 1000 + a[0] !== b[0] * b[1] * 1000 + b[0] ? [a, b] : null;
    });
    const rev = retry(() => { const n = randInt(rng, 3, 6); const k = randInt(rng, 2, 5); return n === forward[0][0] || n === forward[1][0] ? null : { n, k }; });
    const gapsForward = forward.map(([n, k]) => text(`${n}-mal gefaltet und ${k === 1 ? "ein Loch" : k + " Löcher"} geschnitten. Es entstehen `, iGap(k * 2 ** n, [{ v: k * 2 * n, m: "Das Falten verdoppelt die Zahl der Löcher jedes Mal. Es werden nicht immer zwei addiert." }], 3), " Löcher."));
    return {
      intro: [text("Ein Blatt wird immer in der Mitte gefaltet. Dann werden Löcher durch alle Lagen geschnitten, und das Blatt wird wieder aufgeklappt.")],
      steps: [
        { ...step("Wie viele Löcher hat das Blatt nach dem Aufklappen?", gapsForward,
          `Wie viele Lagen liegen nach ${forward[0][0]} Faltungen übereinander? Verdoppele bei jedem Falten.`,
          forward.map(([n, k]) => `Nach ${n} Faltungen liegen ${2 ** n} Lagen übereinander, mit ${k} ${k === 1 ? "Loch" : "Löchern"} entstehen ${k * 2 ** n} Löcher`).join(".; ") + "."),
          hintRetry: `Nach einmal Falten liegen 2 Lagen übereinander, nach zweimal 4, nach dreimal 8. Rechne so weiter.` },
        { ...step("Wie oft wurde das Blatt gefaltet?", [text(`Es wurden ${rev.k === 1 ? "ein Loch" : rev.k + " Löcher"} geschnitten. Nach dem Aufklappen sind es ${fmt(rev.k * 2 ** rev.n)} Löcher. Das Blatt wurde `, iGap(rev.n, [{ v: 2 ** rev.n, m: "Das ist die Zahl der Lagen, nicht die Zahl der Faltungen. Wie oft musst du verdoppeln?" }], 2), "-mal gefaltet.")],
          `Teile durch die Zahl der Löcher, die du geschnitten hast. Wie viele Lagen waren es, und wie oft verdoppelt man bis dahin?`,
          `${fmt(rev.k * 2 ** rev.n)} : ${rev.k} = ${2 ** rev.n} Lagen.; ${2 ** rev.n} entsteht nach ${rev.n} Verdopplungen aus 1.`),
          hintRetry: `Verdopple 1 so oft, bis du bei der Zahl der Lagen ankommst. Zähle die Verdopplungen.` },
        ruleStep(forward[0][0]),
      ],
    };
  }

  // Stufe 3: zweimal gefaltet, Löcher im Gitter setzen
  const x = randInt(rng, 1, 3);
  const y = randInt(rng, 1, 3);
  const k3 = randInt(rng, 2, 3);
  const kinds = [
    { text: "alle genau auf die senkrechte Falte", count: 2, why: "Ein Loch auf der senkrechten Falte hat dort kein getrenntes Spiegelbild. Nur die waagerechte Falte verdoppelt es." },
    { text: "genau in die Mitte, wo sich beide Falten kreuzen", count: 1, why: "In der Mitte fallen alle Spiegelbilder auf das Loch selbst." },
    { text: "alle mitten in ein Viertel, nicht auf eine Falte", count: 4, why: "Weit weg von den Falten hat jedes Loch vier verschiedene Spiegelbilder." },
  ];
  const kind = pick(rng, kinds);
  const kn = kind.count === 1 ? 1 : k3;
  const holes: Pt[] = [[x, y], [8 - x, y], [x, 8 - y], [8 - x, 8 - y]];
  const givenIdx = randInt(rng, 0, 3);
  const given = holes[givenIdx];
  const others = holes.filter((_, i) => i !== givenIdx);
  const order = shuffle(rng, others);
  const place = order.map((pt, i) => ({
    gap: "gridpoint" as const, label: `L${i + 2}`, answer: pt, accept: others.filter((o) => o !== pt),
    distinctFrom: Array.from({ length: i }, (_, j) => j),
  }));
  const grid: Content = {
    t: "grid", cols: 8, rows: 8,
    lines: [{ from: [4, 0], to: [4, 8], extend: "line", dashed: true, label: "1. Falte" }, { from: [0, 4], to: [8, 4], extend: "line", dashed: true, label: "2. Falte" }],
    points: [{ at: given, label: "L1" }],
    place,
  };
  return {
    intro: [text("Ein quadratisches Blatt wurde zweimal gefaltet, genau an den gestrichelten Linien. Durch alle Lagen wurde ein Loch geschnitten. Dann wurde das Blatt wieder aufgeklappt. Das Loch L1 ist schon eingezeichnet.")],
    steps: [
      { ...step("Setze die drei anderen Löcher. Sie rasten auf den Gitterpunkten.", [grid],
        `Jede Falte ist wie eine Spiegelachse. Spiegle L1 zuerst an einer Falte, danach das Ergebnis an der anderen.`,
        `Das Loch L1 bei (${given[0]} | ${given[1]}) wird an der senkrechten Falte gespiegelt.; Danach werden beide Löcher an der waagerechten Falte gespiegelt.; So entstehen vier Löcher.`),
        hintRetry: `Das Loch L1 liegt ${given[0]} Kästchen von links und ${given[1]} Kästchen von oben. Wie weit sind seine Spiegelbilder vom Rand entfernt?` },
      { ...step(`Das Blatt wird wieder zweimal gefaltet. ${kn === 1 ? "Jetzt wird ein Loch geschnitten, " : `Jetzt werden ${kn} Löcher an verschiedenen Stellen geschnitten, `}${kind.text}. Wie viele Löcher hat das Blatt nach dem Aufklappen?`,
        [text("Es hat ", iGap(kn * kind.count, [{ v: kn * 4, m: "So viele Löcher gäbe es, wenn jedes Loch vier Spiegelbilder hätte. Prüfe, ob manche Spiegelbilder zusammenfallen." }], 3), kn * kind.count === 1 ? " Loch." : " Löcher.")],
        "Spiegle ein Loch an beiden Falten. Fällt ein Spiegelbild auf ein anderes oder auf das Loch selbst?",
        `${kind.why}; ${kn === 1 ? "Das eine Loch" : `Jedes der ${kn} Löcher`} ergibt ${kind.count} ${kind.count === 1 ? "Loch" : "Löcher"}.${kn === 1 ? "" : ` Das sind ${kn * kind.count} Löcher.`}`),
        hintRetry: "Ein Loch auf einer Falte hat dort kein getrenntes Spiegelbild. Wie viele verschiedene Stellen entstehen dann?" },
    ],
  };
}

// ===========================================================================
// knobel-achsen-zaehlen

function polygonFigure(n: number, turn = 0): Content {
  const c: Pt = [4.5, 4.5];
  const r = 3.6;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (-90 + turn + (360 / n) * i) * Math.PI / 180;
    return [Number((c[0] + r * Math.cos(a)).toFixed(2)), Number((c[1] + r * Math.sin(a)).toFixed(2))] as Pt;
  });
  return { t: "figure", width: 9, height: 9, grid: false, items: [{ k: "polygon", points: pts, fill: true }] };
}

interface Shape { name: string; axes: number; angle: number; wrongAxes: number; axesMsg: string; wrongAngle: number; angleMsg: string }
const SHAPES: Shape[] = [
  { name: "Rechteck (kein Quadrat)", axes: 2, angle: 180, wrongAxes: 4, axesMsg: "Die Diagonalen eines Rechtecks sind keine Achsen. Falte zur Probe.", wrongAngle: 90, angleMsg: "Nach einer Vierteldrehung liegt ein Rechteck quer. Es passt noch nicht auf sich." },
  { name: "Raute (kein Quadrat)", axes: 2, angle: 180, wrongAxes: 4, axesMsg: "Bei einer Raute sind nur die Diagonalen Achsen, die Mittellinien nicht.", wrongAngle: 90, angleMsg: "Nach einer Vierteldrehung hat die Raute ihre Spitzen an anderen Stellen. Passt sie auf sich?" },
  { name: "Parallelogramm (kein Rechteck)", axes: 0, angle: 180, wrongAxes: 2, axesMsg: "Falte zur Probe an einer Diagonale oder einer Mittellinie. Liegen die Hälften genau aufeinander?", wrongAngle: 360, angleMsg: "Die volle Drehung passt immer. Gesucht ist die kleinste, die nicht 360° ist." },
  { name: "Drachenviereck", axes: 1, angle: 360, wrongAxes: 2, axesMsg: "Nur eine Diagonale des Drachens ist Achse. Falte zur Probe die andere.", wrongAngle: 180, angleMsg: "Nach einer halben Drehung zeigen die Spitzen des Drachens in die andere Richtung. Passt er auf sich?" },
  { name: "gleichschenkliges Trapez", axes: 1, angle: 360, wrongAxes: 2, axesMsg: "Das Trapez hat nur die Achse durch die Mitten der parallelen Seiten.", wrongAngle: 180, angleMsg: "Nach einer halben Drehung steht die lange Seite oben. Passt das Trapez auf sich?" },
  { name: "gleichseitiges Dreieck", axes: 3, angle: 120, wrongAxes: 1, axesMsg: "Durch jede Ecke geht eine Achse. Zähle sie alle.", wrongAngle: 180, angleMsg: "Nach einer halben Drehung steht das Dreieck auf der Spitze. Passt es auf sich?" },
  { name: "gleichschenkliges Dreieck (nicht gleichseitig)", axes: 1, angle: 360, wrongAxes: 3, axesMsg: "Nur durch die Spitze geht eine Achse. Falte zur Probe an den anderen Ecken.", wrongAngle: 120, angleMsg: "Nur beim gleichseitigen Dreieck passt die Drehung um 120°. Hier sind die Seiten verschieden lang." },
  { name: "Quadrat", axes: 4, angle: 90, wrongAxes: 2, axesMsg: "Beim Quadrat sind Diagonalen und Mittellinien Achsen.", wrongAngle: 180, angleMsg: "Das Quadrat passt schon nach einer kleineren Drehung auf sich." },
];

const ECK: Record<number, string> = { 3: "Dreieck", 4: "Viereck", 5: "Fünfeck", 6: "Sechseck", 8: "Achteck", 9: "Neuneck", 10: "Zehneck", 12: "Zwölfeck", 15: "Fünfzehneck", 18: "Achtzehneck", 20: "Zwanzigeck" };

function achsenZaehlenRaw(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const reverse = level === 1 && rng() < 0.5;
    const n = level === 1 ? (reverse ? pick(rng, [5, 6, 8, 9, 10, 12, 15, 18, 20]) : pick(rng, [3, 4, 5, 6, 8, 9, 10, 12])) : pick(rng, [5, 6, 8, 9, 10, 12, 15, 18, 20]);
    const angle = 360 / n;
    const even = n % 2 === 0;
    const fig = polygonFigure(n, pick(rng, [0, 180 / n, 90 / n]));
    const dreh = text("Der kleinste Drehwinkel, bei dem das Vieleck auf sich passt, ist ", iGap(angle, [{ v: 180, m: "Das ist eine halbe Drehung. Für ein Vieleck mit mehr als vier Ecken ist der kleinste Winkel kleiner." }, { v: n, m: "Das ist die Zahl der Ecken, gefragt ist ein Winkel in Grad." }, { v: 360 / n / 2, m: "Das ist der halbe Drehwinkel. Wie oft muss sich das Vieleck drehen, bis es wieder die Ausgangslage hat?" }].filter((x) => n > 4 || x.v !== 180), 3, "°"), ".");
    const steps = [];
    if (reverse) {
      steps.push({
        ...step(`Ein regelmäßiges Vieleck passt nach einer Drehung um ${fmt(angle)}° auf sich, und das ist der kleinste solche Winkel. Wie viele Ecken und wie viele Achsen hat es?`, [
          text("Es hat ", iGap(n, [{ v: 360 / (angle * 2) * 1, m: "Eine volle Drehung hat 360°, nicht 180°. Wie oft passt der Winkel in 360°?" }, { v: angle, m: "Das ist der Drehwinkel, gefragt ist die Zahl der Ecken." }], 2), " Ecken."),
          text("Es hat ", iGap(n, [{ v: n / 2, m: "Jede Ecke bringt eine Achse mit. Eine Achse zählt dabei nur einmal." }], 2), " Achsen.")],
          `Nach so vielen Drehungen um ${fmt(angle)}° ist eine volle Drehung geschafft. Wie viele sind das?`,
          `Eine volle Drehung hat 360°.; 360° : ${fmt(angle)}° = ${n}, also hat das Vieleck ${n} Ecken.; Ein regelmäßiges Vieleck hat so viele Achsen wie Ecken.`),
        hintRetry: `Wie oft passt ${fmt(angle)}° in 360°? Dividiere 360 durch ${fmt(angle)}.` });
    } else if (level === 1) {
      steps.push({
        ...step(`Das regelmäßige ${ECK[n]} hat gleich lange Seiten und gleiche Winkel. Wie viele Achsen und welchen Drehwinkel hat es?`, [fig,
          text("Es hat ", iGap(n, [{ v: Math.floor(n / 2), m: n % 2 === 0 ? "Es gibt mehr Achsen. Zähle auch die Achsen durch Seitenmitten mit." : "Jede Achse geht durch eine Ecke und die gegenüberliegende Seitenmitte. Zähle alle Ecken." }, { v: 2 * n, m: "Jede Achse geht in beide Richtungen. Sie wird nur einmal gezählt." }], 2), " Achsen."), dreh],
          `Wie oft musst du um den kleinsten Winkel drehen, bis das Vieleck wieder in der Ausgangslage ist?`,
          `Ein regelmäßiges ${ECK[n]} hat ${n} Achsen.; Eine volle Drehung hat 360°. Sie wird in ${n} gleiche Drehungen geteilt: 360° : ${n} = ${fmt(angle)}°.`),
        hintRetry: `Jede Ecke bringt eine Achse mit. Wie viele Ecken hat das Vieleck, und was ist 360° : ${n}?` });
    } else {
      const a = even ? n / 2 : 0;
      const c = even ? 0 : n;
      steps.push({
        ...step(`Das regelmäßige ${ECK[n]} hat Achsen durch Ecken und durch Seitenmitten. Wie viele Achsen gibt es jeweils?`, [fig,
          text("Durch zwei Ecken gehen ", iGap(a, even ? [{ v: n, m: "Jede Achse geht durch zwei Ecken und zählt nur einmal." }] : [{ v: n, m: "Bei einer ungeraden Eckenzahl hat keine Ecke eine Gegenüber-Ecke." }], 2), " Achsen."),
          text("Durch zwei Seitenmitten gehen ", iGap(a, even ? [{ v: n, m: "Jede Achse geht durch zwei Seitenmitten und zählt nur einmal." }] : [], 2), " Achsen."),
          text("Durch eine Ecke und eine Seitenmitte gehen ", iGap(c, even ? [{ v: n, m: "Bei einer geraden Eckenzahl liegt einer Ecke wieder eine Ecke gegenüber." }] : [{ v: 2 * n, m: "Jede Achse zählt nur einmal." }], 2), " Achsen."),
          dreh],
          even ? "Bei einer geraden Eckenzahl liegt jeder Ecke eine Ecke gegenüber. Was liegt einer Seitenmitte gegenüber?" : "Bei einer ungeraden Eckenzahl liegt einer Ecke eine Seite gegenüber. Wie viele Ecken gibt es?",
          even
            ? `Das ${ECK[n]} hat ${n / 2} Achsen durch zwei gegenüberliegende Ecken und ${n / 2} durch zwei gegenüberliegende Seitenmitten.; Zusammen sind das ${n} Achsen.; Der Drehwinkel ist 360° : ${n} = ${fmt(angle)}°.`
            : `Jede der ${n} Ecken liegt einer Seitenmitte gegenüber, also gibt es ${n} Achsen durch eine Ecke und eine Seitenmitte.; Der Drehwinkel ist 360° : ${n} = ${fmt(angle)}°.`),
        hintRetry: "Zeichne die Achse durch eine Ecke und überlege, wo sie auf der anderen Seite des Vielecks herauskommt." });
    }
    const options = level === 1
      ? fairChoice(rng, [
        `Mit mehr Ecken wird der kleinste Drehwinkel kleiner als beim Dreieck (120°).`,
        "Je mehr Ecken ein regelmäßiges Vieleck hat, desto kleiner ist sein kleinster Drehwinkel.",
      ], [
        { text: "Je mehr Ecken ein regelmäßiges Vieleck hat, desto größer ist sein kleinster Drehwinkel.", message: `Vergleiche ein Dreieck (120°) mit deinem ${ECK[n] ?? "Vieleck"}. Welcher Winkel ist kleiner?`, next: "Berechne 360° : 3 und 360° : 4 und vergleiche die Ergebnisse." },
        { text: "Der kleinste Drehwinkel ist bei jedem regelmäßigen Vieleck gleich groß.", message: "Ein Quadrat passt nach 90° auf sich, ein Sechseck schon nach 60°.", next: "Berechne 360° : 4 und 360° : 6 und vergleiche." },
        { text: "Je mehr Ecken ein regelmäßiges Vieleck hat, desto weniger Achsen hat es.", message: "Zähle die Achsen von Dreieck, Quadrat und deinem Vieleck. Werden es mehr oder weniger?", next: "Schreibe Ecken und Achsen von Dreieck und Quadrat nebeneinander." },
        { text: "Mit jeder weiteren Ecke wird der kleinste Drehwinkel um gleich viel Grad kleiner.", message: "Vergleiche die Schritte von 3 zu 4 Ecken und von 4 zu 5 Ecken. Sind sie gleich groß?", next: "Berechne 360° : 3, 360° : 4 und 360° : 5 und vergleiche die Unterschiede." },
      ])
      : fairChoice(rng, [
        "Bei gerader Eckenzahl gibt es zwei Arten von Achsen, bei ungerader nur eine Art.",
        "Bei ungerader Eckenzahl geht jede Achse durch eine Ecke und die Gegenseite.",
      ], [
        { text: "Bei gerader Eckenzahl gibt es nur Achsen durch Ecken, bei ungerader nur durch Seitenmitten.", message: "Prüfe es am Quadrat: Gibt es dort auch Achsen durch Seitenmitten?", next: "Zeichne ein Quadrat und alle Achsen. Wohin laufen sie?" },
        { text: "Bei jedem regelmäßigen Vieleck geht jede Achse durch zwei gegenüberliegende Ecken.", message: "Zeichne die Achsen im Dreieck. Geht jede durch zwei Ecken?", next: "Zeichne ein Dreieck und eine Achse. Wo kommt sie auf der anderen Seite heraus?" },
        { text: "Bei gerader Eckenzahl gibt es doppelt so viele Achsen, wie das Vieleck Ecken hat.", message: "Zähle die Achsen eines Quadrats. Sind es doppelt so viele wie Ecken?", next: "Zähle die Achsen von Quadrat und Sechseck und vergleiche mit der Eckenzahl." },
        { text: "Bei ungerader Eckenzahl gibt es keine Achse, sondern nur Drehsymmetrie.", message: "Falte ein gleichseitiges Dreieck. Passen die Hälften aufeinander?", next: "Falte ein gleichseitiges Dreieck durch eine Ecke und die Mitte der Gegenseite." },
      ]);
    steps.push(step(level === 1 ? "Welche Aussage über Eckenzahl und Drehwinkel stimmt?" : "Welche Aussage über die Lage der Achsen stimmt?", [options],
      level === 1 ? "Teste die Aussage an einem Dreieck, einem Quadrat und einem Fünfeck." : "Teste die Aussage an einem Dreieck und einem Quadrat.", level === 1 ? "Der Drehwinkel ist 360° geteilt durch die Eckenzahl.; Mehr Ecken ergeben einen kleineren Winkel." : "Bei gerader Eckenzahl liegt jeder Ecke eine Ecke gegenüber.; Bei ungerader Eckenzahl liegt jeder Ecke eine Seite gegenüber."));
    return { steps };
  }

  // Stufe 3: Figuren, die keine regelmäßigen Vielecke sind
  const shapes = retry(() => {
    const s = sample(rng, SHAPES, 4);
    return new Set(s.map((x) => x.axes)).size >= 3 ? s : null;
  });
  const rows = shapes.map((sh) => [[sh.name], [iGap(sh.axes, [{ v: sh.wrongAxes, m: sh.axesMsg }], 2)], [iGap(sh.angle, [{ v: sh.wrongAngle, m: sh.angleMsg }], 3, "°")]]);
  const t3: Content = table(["Figur", "Achsen", "Kleinster Drehwinkel"], rows as unknown as (string | Inline | Inline[])[][]);
  const reason = fairChoice(rng, [
    "Beides ist unabhängig: Ein Drachen hat nur Achsen, ein Parallelogramm nur Drehung.",
    "Achsen und Drehung sind verschieden: Drachen und Parallelogramm zeigen es.",
  ], [
    { text: "Jede achsensymmetrische Figur ist auch drehsymmetrisch, weil man sie ja auch drehen kann.", message: "Drehe einen Drachen im Kopf um 180°. Passt er auf sich?", next: "Skizziere einen Drachen und drehe das Blatt um 180°." },
    { text: "Jede drehsymmetrische Figur hat mindestens eine Achse, sonst könnte man sie nicht drehen.", message: "Falte ein Parallelogramm. Liegen die Hälften aufeinander?", next: "Falte ein Parallelogramm an einer Diagonale und prüfe die Hälften." },
    { text: "Figuren mit zwei Achsen haben nie eine Drehsymmetrie, weil sie schon Achsen haben.", message: "Drehe ein Rechteck um 180°. Passt es auf sich?", next: "Drehe ein Rechteck um 180° und vergleiche mit der Ausgangslage." },
    { text: "Eine Figur ohne Achse kann nie auf sich passen, wenn man sie dreht.", message: "Drehe ein Parallelogramm um 180°. Passt es auf sich?", next: "Drehe ein Parallelogramm um 180° und vergleiche mit der Ausgangslage." },
  ]);
  return {
    intro: [text("Trage ein, wie viele Achsen die Figur hat und um welchen kleinsten Winkel du sie drehen kannst, damit sie auf sich passt. Hat sie keine Drehsymmetrie, schreibe 360°.")],
    steps: [
      { ...step("Fülle die Tabelle aus.", [t3],
        "Falte die Figur im Kopf. Wie viele Faltlinien passen? Drehe sie dann: Nach welchem Winkel sieht sie wieder genauso aus?",
        shapes.map((sh) => `${sh.name} hat ${sh.axes} ${sh.axes === 1 ? "Achse" : "Achsen"}, der kleinste Drehwinkel ist ${sh.angle}°`).join(".; ") + "."),
        hintRetry: `Nimm die erste Figur der Tabelle (${shapes[0].name}). Fahre mit dem Finger die Umrisse nach und teste, wie oft sie beim Drehen auf sich passt.` },
      step("Welche Aussage über Achsen und Drehsymmetrie stimmt?", [reason], "Teste die Aussagen an den Figuren der Tabelle.",
        "Achsensymmetrie und Drehsymmetrie sind verschiedene Eigenschaften.; Eine Figur kann beide, eine oder keine haben."),
    ],
  };
}

// ===========================================================================

const faltenSchneiden = (level: Level, rng: Rng) => withNext(faltenSchneidenRaw(level, rng),
  "Zähle, wie viele Lagen Papier nach dem Falten übereinanderliegen. Jeder Schnitt geht durch alle Lagen.", "Zähle die Lagen nach jeder Faltung und vergleiche mit den Aussagen.");
const achsenZaehlen = (level: Level, rng: Rng) => withNext(achsenZaehlenRaw(level, rng),
  "Falte die Figur im Kopf an jeder möglichen Linie und drehe sie. Zähle erst, wenn du jede Linie geprüft hast.", "Teste die Aussage an einem Dreieck, einem Quadrat und der Figur der Aufgabe.");

export const k6Knobel5Blocks: BlockDef[] = [
  block("knobel-symmetrie-woerter", ALL, symmetrieWoerter),
  block("knobel-uhr-spiegel", ALL, uhrSpiegel),
  block("knobel-falten-schneiden", ALL, faltenSchneiden),
  block("knobel-achsen-zaehlen", ALL, achsenZaehlen),
];
