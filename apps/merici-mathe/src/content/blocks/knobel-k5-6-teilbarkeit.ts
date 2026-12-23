// Klasse 5 · Kapitel 6 · „Knobeln und Spielen“ (fakultativ): Knobelaufgaben zur Teilbarkeit.
// Plan: docs/plan-knobeln/KLASSE-5-6.md. Fehlende Ziffer, Wer bin ich?, die Lampen, zwei Regeln mit demselben Anfang.
// Offene Antworten prüft die App über eine Bedingung (accept mit allen passenden Zahlen, distinct); sonst feste Zahlen.

import type { BlockDef, Content, Level, Rng } from "../types";
import { ALL, block, choiceK, coin, type Draft, fmt, mk, ng, pick, randInt, retry, sample, selK, shuffle, stp, text, wl } from "./util-knobel5";

const digitSum = (n: number) => String(n).split("").reduce((s, d) => s + Number(d), 0);
const NAMES = ["Anna", "Ben", "Cara", "Dilan", "Emil", "Fiona", "Jonas", "Lea", "Mia", "Noah", "Paula", "Tim"];
const RULE: Record<number, string> = {
  2: "Endziffer gerade (0, 2, 4, 6, 8)",
  3: "Quersumme durch 3 teilbar",
  4: "letzte zwei Ziffern durch 4 teilbar",
  5: "Endziffer 0 oder 5",
  9: "Quersumme durch 9 teilbar",
  6: "durch 2 und durch 3 teilbar",
  8: "letzte drei Ziffern durch 8 teilbar",
  7: "durch 7 teilbar",
  11: "durch 11 teilbar",
  12: "durch 12 teilbar",
  15: "durch 15 teilbar",
  25: "durch 25 teilbar",
};
const hasDistinct = (n: number) => { const s = String(n); return new Set(s.split("")).size === s.length; };
const lcm = (a: number, b: number) => { let m = a; while (m % b) m += a; return m; };

// ===========================================================================
// knobel-teil-fehlende-ziffer: Fehlende Ziffer

function fehlendeZiffer(level: Level, rng: Rng): Draft {
  const rule = "Teilbarkeitsregeln: 2 und 5 prüft man an der Endziffer, 3 und 9 an der Quersumme, 4 an den letzten zwei Ziffern.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  if (level === 1) {
    const m = pick(rng, [3, 9]);
    const pos = m === 2 || m === 5 ? 2 : randInt(rng, 1, 2);
    const parts = retry(() => {
      const d = [randInt(rng, 1, 9), randInt(rng, 0, 9), randInt(rng, 0, 9)];
      const ok = Array.from({ length: 10 }, (_, x) => x).filter((x) => { const dd = [...d]; dd[pos] = x; return Number(dd.join("")) % m === 0; });
      return ok.length >= 1 && ok.length <= 5 ? { d, ok } : null;
    });
    const { d, ok } = parts;
    const shown = d.map((x, i) => (i === pos ? "■" : String(x))).join("");
    const known = d.filter((_, i) => i !== pos).reduce((s, x) => s + x, 0);
    const notOk = shuffle(rng, Array.from({ length: 10 }, (_, x) => x).filter((x) => !ok.includes(x)));
    const numWith = (x: number) => Number(d.map((y, i) => (i === pos ? String(x) : String(y))).join(""));
    const ordered = m === 9 ? [...notOk].sort((p, q) => Number(numWith(q) % 3 === 0) - Number(numWith(p) % 3 === 0)) : notOk;
    const wrongs = ordered.slice(0, 2).map((x) => {
      const n = numWith(x);
      if (m === 9 && n % 3 === 0) return { v: x, msg: "Die Zahl ist durch 3, aber nicht durch 9 teilbar.", why: "Bei dieser Ziffer ist die Quersumme durch 3 teilbar. Für 9 muss sie aber durch 9 teilbar sein." };
      if (m === 2 || m === 5) return { v: x, msg: "Mit dieser Endziffer passt es nicht.", why: `Mit dieser Ziffer endet die Zahl auf ${x}. Das passt nicht zur Regel für ${m}.` };
      return { v: x, msg: "Die Quersumme passt nicht.", why: `Mit dieser Ziffer ist die Quersumme ${digitSum(n)}. Das ist nicht durch ${m} teilbar.` };
    });
    const gap = ng(ok[0], {
      width: 2, accept: ok.map((x) => `x = ${x}`).join(" or "),
      acceptMessage: `Mit dieser Ziffer ist die Zahl nicht durch ${m} teilbar. Prüfe die Regel für ${m}.`,
      mistakes: wrongs.map((w) => mi(w.v, w.msg, w.why, `Prüfe die Regel für ${m}: ${RULE[m]}.`, w.msg, "Regel nicht erfüllt", 0)),
    });
    const countGap = ng(ok.length, { mistakes: [
      mi(ok.length - 1, "Es passt noch eine Ziffer mehr.", "Du hast eine passende Ziffer übersehen.", "Probiere alle Ziffern von 0 bis 9 aus.", "Alle Ziffern prüfen.", "eine vergessen", 1),
      mi(ok.length + 1, "Das sind zu viele Ziffern.", "Du hast eine Ziffer gezählt, die nicht passt.", "Prüfe jede Ziffer, die du gezählt hast, noch einmal mit der Regel.", "Jede Ziffer prüfen.", "zu viele", 1),
      mi(10, "Es passen nicht alle Ziffern.", "Es gibt Ziffern, die die Regel verletzen.", "Probiere zwei oder drei Ziffern aus.", "Nicht alle passen.", "alle", 1),
    ].filter((x) => x.value !== ok.length) });
    return {
      intro: [text(`Die Zahl ${shown} hat eine Ziffer, die fehlt. Du sollst die Ziffer für ■ einsetzen.`)],
      steps: [
        stp(`Welche Ziffer passt für ■, damit die Zahl ${shown} durch ${m} teilbar ist?`,
          [text(`Für ■ passt die Ziffer `, gap, ".")],
          m === 2 || m === 5 ? `Für ${m} schaut man auf die Endziffer. Welche Endziffern sind erlaubt?` : `Für ${m} schaut man auf die Quersumme. Die bekannten Ziffern ergeben zusammen ${fmt(known)}. Wie viel muss dazukommen?`,
          m === 2 || m === 5 ? `${RULE[m]}. Welche Ziffer musst du dann einsetzen?` : `Wie weit ist es von ${fmt(known)} bis zum nächsten Vielfachen von ${m}?`,
          `Zum Beispiel ${ok[0]}: ${shown.replace("■", String(ok[0]))} ist durch ${m} teilbar.`,
          [wl("Regel", `Für ${m} gilt: ${RULE[m]}.`), wl("Ziffer einsetzen", m === 2 || m === 5 ? "Setze eine passende Endziffer ein." : `Die bekannten Ziffern haben die Quersumme ${fmt(known)}. Ergänze so, dass die Summe durch ${m} teilbar wird.`, ...ok.slice(0, 3).map((x) => (m === 2 || m === 5 ? `Bei ${shown.replace("■", String(x))} ist die Endziffer ${x}.` : `Bei ${shown.replace("■", String(x))} ist die Quersumme ${digitSum(Number(shown.replace("■", String(x))))}.`)))]),
        ...([stp("Wie viele Ziffern passen für ■?", [text("Es passen ", countGap, " Ziffern.")],
          "Probiere alle Ziffern von 0 bis 9 der Reihe nach aus und zähle die passenden.",
          `Die Regel für ${m}: ${RULE[m]}. Wie viele der zehn Ziffern erfüllen sie?`,
          `Es passen ${ok.length} Ziffern: ${ok.join(", ")}.`,
          [wl("Alle Ziffern prüfen", `Prüfe 0 bis 9 mit der Regel: ${RULE[m]}.`), wl("Zählen", "Die passenden Ziffern sind:", ok.join(", "))])]),
      ],
    };
  }
  if (level === 2) {
    const [m1, m2] = pick(rng, [[2, 3], [2, 9], [3, 5], [4, 5], [5, 9], [4, 9], [2, 5], [3, 4]] as [number, number][]);
    const L = lcm(m1, m2);
    const nums = Array.from({ length: 900 }, (_, i) => 100 + i).filter((n) => n % L === 0 && hasDistinct(n));
    const accept = nums.map((n) => `x = ${n}`).join(" or ");
    const ex = sample(rng, nums, 3).sort((p, q) => p - q);
    const field = (v: number) => ng(v, { width: 4, accept, distinct: "z",
      acceptMessage: `Diese Zahl hat nicht drei verschiedene Ziffern oder ist nicht durch ${m1} und ${m2} teilbar. Prüfe beides.`,
      mistakes: [
        mi((Math.floor(v / L) * L) + 1 > 999 ? v + 1 : (Math.floor(v / L) * L) + 1, `Prüfe die Teilbarkeit durch ${m1} und ${m2}.`, `Diese Zahl ist nicht gleichzeitig durch ${m1} und durch ${m2} teilbar.`, `Prüfe die Regel für ${m1} und für ${m2} getrennt.`, "Eine Regel passt nicht.", "Regel verletzt", 0),
      ].filter((x) => !nums.includes(x.value)),
    });
    const step1 = stp(`Nenne drei verschiedene dreistellige Zahlen, die durch ${m1} und durch ${m2} teilbar sind. In jeder Zahl müssen alle drei Ziffern verschieden sein.`,
      [text("Die erste Zahl ist ", field(ex[0]), "."), text("Die zweite Zahl ist ", field(ex[1]), "."), text("Die dritte Zahl ist ", field(ex[2]), ".")],
      `Welche Regel gilt für ${m1}, welche für ${m2}? Suche eine Zahl, bei der beide stimmen.`,
      `Die Zahl muss durch ${L} teilbar sein. Prüfe ein Vielfaches von ${L} und achte auf verschiedene Ziffern.`,
      `Zum Beispiel ${ex.map(fmt).join(", ")}.`,
      [wl("Regeln", `Für ${m1}: ${RULE[m1]}. Für ${m2}: ${RULE[m2]}.`), wl("Zahlen suchen", `Eine Zahl, die durch ${m1} und durch ${m2} teilbar ist, ist durch ${L} teilbar. Suche Vielfache von ${L} mit drei verschiedenen Ziffern.`, ...ex.map((n) => `${n} : ${L} = ${n / L}`))]);
    const right = "Beide Regeln müssen gleichzeitig erfüllt sein, es reicht also nicht, nur eine von beiden zu prüfen.";
    const w3 = (text: string, message: string, why: string, next: string, short: string, tag: string) => ({ text, fb: { message, why, next, short, row: 0, tag } });
    const step2 = stp(`Woran erkennst du, dass eine Zahl durch ${m1} und durch ${m2} teilbar ist?`, [choiceK(rng, right, [
      w3(`Es genügt, dass die Regel für ${m1} oder die für ${m2} erfüllt ist, die andere ist egal.`, "Es müssen beide Regeln stimmen.", "Mit nur einer Regel ist die Zahl höchstens durch eine der beiden Zahlen teilbar.", `Prüfe eine Zahl, bei der nur eine der beiden Regeln stimmt. Ist sie durch ${L} teilbar?`, "Beide Regeln müssen stimmen.", "oder statt und"),
      w3(`Die Quersumme der Zahl muss durch ${L} teilbar sein, dann gelten beide Regeln zugleich.`, "Das ist keine der Regeln.", `Eine Quersummenregel gibt es nur für 3 und 9. Für ${L} hilft sie nicht.`, "Welche Regeln kennst du für Endziffer, Quersumme und letzte Ziffern?", "Quersumme gibt es nur für 3 und 9.", "Quersumme verwechselt"),
      // bei 2 und 5 reicht die Endziffer wirklich, darum dort eine andere falsche Aussage
      m1 === 2 && m2 === 5 ? w3("Nur die erste Ziffer der Zahl entscheidet, die übrigen Ziffern der Zahl sind für die Teilbarkeit gar nicht wichtig.", "Die erste Ziffer sagt nichts über die Teilbarkeit.", "Die Regeln für 2 und für 5 schauen auf die Endziffer, nicht auf die erste Ziffer.", "Prüfe an deinen Zahlen aus Schritt 1, welche Ziffer bei allen ähnlich ist.", "Die erste Ziffer entscheidet nicht.", "erste Ziffer")
        : w3(`Nur die Endziffer der Zahl entscheidet, die übrigen Ziffern der Zahl sind für die Teilbarkeit gar nicht wichtig.`, "Das stimmt nur für manche Regeln.", "Bei Regeln für 3, 4 oder 9 zählen auch die anderen Ziffern. Nur bei 2, 5 und 10 reicht die Endziffer.", "Prüfe an deinen Zahlen aus Schritt 1, ob die Endziffer allein reicht.", "Nicht nur die Endziffer zählt.", "nur Endziffer"),
    ])],
      "Prüfe die Aussagen an einer deiner Zahlen aus Schritt 1.", "Probiere bei jeder Aussage, ob eine Zahl aus Schritt 1 sie erfüllt. Welche Aussage stimmt wirklich für alle?",
      right, [wl("Prüfen", "Probiere jede Aussage an den Zahlen aus Schritt 1."), wl("Ergebnis", right)]);
    return { intro: [text("Teilbarkeitsregeln helfen beim Suchen von Zahlen.")], steps: [step1, step2] };
  }
  // Stufe 3: kleinste und größte Zahl
  const { m, len, distinct, lo, hi, all } = retry(() => {
    const m = pick(rng, [3, 4, 5, 6, 7, 8, 9, 11, 12, 15, 25]);
    const len = pick(rng, [3, 4]);
    const distinct = coin(rng);
    const lo = 10 ** (len - 1), hi = 10 ** len - 1;
    const all: number[] = [];
    for (let n = lo; n <= hi; n++) if (n % m === 0 && (!distinct || hasDistinct(n))) all.push(n);
    // keine triviale Antwort wie 100 oder 999
    return all.length > 2 && all[0] !== lo && all[all.length - 1] !== hi ? { m, len, distinct, lo, hi, all } : null;
  });
  const smallest = all[0], largest = all[all.length - 1];
  const adj = len === 3 ? "dreistellige" : "vierstellige";
  const words = `${adj} Zahl${distinct ? " mit lauter verschiedenen Ziffern" : ""}`;
  const wordsDat = `${adj}n Zahl${distinct ? " mit lauter verschiedenen Ziffern" : ""}`;
  const firstOf = (list: number[], pred: (n: number) => boolean, fromEnd: boolean) => (fromEnd ? [...list].reverse() : list).find(pred) as number;
  const range = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const howTo = [2, 3, 4, 5, 9].includes(m) ? `Nutze die Regel für ${m}.` : `Teile durch ${m} und prüfe den Rest.`;
  const gap = (answer: number, kind: "kleinste" | "größte") => {
    const fromEnd = kind === "größte";
    const ignoreM = firstOf(range, (n) => !distinct || hasDistinct(n), fromEnd);
    const ignoreDistinct = distinct ? firstOf(range, (n) => n % m === 0, fromEnd) : -1;
    const second = (fromEnd ? [...all].reverse() : all)[1];
    return ng(answer, { width: 6, mistakes: [
      mi(ignoreM, `Diese Zahl ist nicht durch ${m} teilbar.`, `Das ist die ${kind} ${words}, aber sie ist nicht durch ${m} teilbar. Beide Bedingungen müssen stimmen.`, `Prüfe die Teilbarkeit durch ${m} an dieser Zahl. Welche Zahl in der Nähe ist teilbar?`, `Die Zahl muss durch ${m} teilbar sein.`, "Teilbarkeit vergessen", 0),
      ...(distinct && ignoreDistinct > 0 ? [mi(ignoreDistinct, "Die Ziffern sind nicht alle verschieden.", "Diese Zahl ist durch " + m + " teilbar, aber in ihr kommt eine Ziffer doppelt vor.", "Prüfe bei deiner Zahl, ob alle Ziffern verschieden sind.", "Alle Ziffern müssen verschieden sein.", "Ziffern doppelt", 0)] : []),
      mi(second, `Es gibt eine ${kind === "kleinste" ? "kleinere" : "größere"} Zahl, die auch passt.`, `Deine Zahl passt zwar, aber es gibt eine ${kind === "kleinste" ? "kleinere" : "größere"}.`, `Suche weiter ${kind === "kleinste" ? "unten" : "oben"} und prüfe jede Zahl mit den Bedingungen.`, `Es geht noch ${kind === "kleinste" ? "kleiner" : "größer"}.`, "nicht die " + kind, 0),
    ] });
  };
  const w = (kind: string, answer: number) => [wl("Bedingungen", `Gesucht ist die ${kind} ${words}, die durch ${m} teilbar ist.`), wl("Suchen", `Beginne ${kind === "kleinste" ? "bei der kleinsten" : "bei der größten"} Zahl und gehe so lange ${kind === "kleinste" ? "nach oben" : "nach unten"}, bis beide Bedingungen stimmen.`, `${fmt(answer)}: ${RULE[m]}${distinct ? ", alle Ziffern verschieden" : ""}`)];
  return {
    intro: [text(`Gesucht ist eine ${words}, die durch ${m} teilbar ist.`)],
    steps: [
      stp(`Wie heißt die kleinste ${words}, die durch ${m} teilbar ist?`, [text("Die kleinste Zahl ist ", gap(smallest, "kleinste"), ".")],
        `Welche ${words} ist die kleinste überhaupt? Ist sie durch ${m} teilbar? Wenn nicht, suche die nächste, die passt.`,
        `Starte bei der kleinsten ${wordsDat} und prüfe jede Zahl nacheinander. ${howTo}`,
        `Die kleinste passende Zahl ist ${fmt(smallest)}.`, w("kleinste", smallest)),
      stp(`Wie heißt die größte ${words}, die durch ${m} teilbar ist?`, [text("Die größte Zahl ist ", gap(largest, "größte"), ".")],
        `Welche ${words} ist die größte überhaupt? Ist sie durch ${m} teilbar? Wenn nicht, suche die nächste kleinere, die passt.`,
        `Starte bei der größten ${wordsDat} und gehe nach unten. ${howTo}`,
        `Die größte passende Zahl ist ${fmt(largest)}.`, w("größte", largest)),
    ],
  };
}

// ===========================================================================
// knobel-teil-wer-bin-ich: Wer bin ich? (Zahlenrätsel)

interface Clue { text: string; holds: (n: number) => boolean; why: string }

function zahlenRaetsel(level: Level, rng: Rng): Draft {
  const bound = level === 1 ? pick(rng, [50, 60, 80, 100]) : level === 2 ? pick(rng, [100, 150, 200]) : pick(rng, [300, 400, 500]);
  const clueCount = level === 1 ? 3 : 4;
  const mkClues = (n: number): Clue[] => {
    const out: Clue[] = [{ text: `Ich bin kleiner als ${fmt(bound)}.`, holds: (x) => x < bound, why: `${fmt(bound)} ist die obere Grenze.` }];
    for (const d of [2, 3, 4, 5, 6, 8, 9, 7, 11]) {
      if (n % d === 0) out.push({ text: `Ich bin durch ${d} teilbar.`, holds: (x) => x % d === 0, why: `Sie ist nicht durch ${d} teilbar.` });
      else if (level === 3 && d <= 6) out.push({ text: `Ich bin nicht durch ${d} teilbar.`, holds: (x) => x % d !== 0, why: `Sie ist durch ${d} teilbar.` });
    }
    out.push({ text: `Meine Quersumme ist ${digitSum(n)}.`, holds: (x) => digitSum(x) === digitSum(n), why: `Die Quersumme ist nicht ${digitSum(n)}.` });
    out.push({ text: `Meine Einerziffer ist ${n % 10}.`, holds: (x) => x % 10 === n % 10, why: `Die Einerziffer ist nicht ${n % 10}.` });
    if (n >= 20) out.push({ text: `Ich bin größer als ${fmt(Math.floor(n / 10) * 10 - (level === 1 ? 10 : 20) < 1 ? 1 : Math.floor(n / 10) * 10 - (level === 1 ? 10 : 20))}.`, holds: (x) => x > (Math.floor(n / 10) * 10 - (level === 1 ? 10 : 20) < 1 ? 1 : Math.floor(n / 10) * 10 - (level === 1 ? 10 : 20)), why: "Sie ist zu klein." });
    out.push({ text: n % 2 === 0 ? "Ich bin gerade." : "Ich bin ungerade.", holds: (x) => (x % 2 === 0) === (n % 2 === 0), why: n % 2 === 0 ? "Sie ist ungerade." : "Sie ist gerade." });
    return out;
  };
  const makeStep = (used: Set<number>) => {
    const attempt = () => {
      const n = randInt(rng, 12, bound - 1);
      if (used.has(n)) return null;
      const pool = mkClues(n);
      const chosen = [pool[0], ...sample(rng, pool.slice(1), clueCount - 1)];
      const universe = Array.from({ length: 3 * bound }, (_, i) => i + 1);
      const cands = universe.filter((x) => chosen.every((c) => c.holds(x)));
      if (cands.length !== 1 || cands[0] !== n) return null;
      // jede Aussage ist nötig
      for (let i = 0; i < chosen.length; i++) {
        const rest = chosen.filter((_, j) => j !== i);
        if (universe.filter((x) => rest.every((c) => c.holds(x))).length === 1) return null;
      }
      return { n, chosen };
    };
    // bei großen Grenzen reichen 500 Versuche nicht immer: je Runde mehrere Versuche
    const found = retry(() => {
      for (let i = 0; i < 40; i++) { const out = attempt(); if (out) return out; }
      return null;
    });
    used.add(found.n);
    const { n, chosen } = found;
    const near = chosen.flatMap((c, i) => {
      const others = chosen.filter((_, j) => j !== i);
      const cand = Array.from({ length: bound - 1 }, (_, k) => k + 1).filter((x) => x !== n && others.every((o) => o.holds(x)) && !c.holds(x));
      return cand.length ? [{ x: cand[0], clue: c }] : [];
    });
    const seen = new Set<number>();
    const mist = near.filter((m) => !seen.has(m.x) && (seen.add(m.x), true)).slice(0, 3).map((m) => mk(m.x, {
      message: `Eine Aussage des Rätsels passt nicht.`,
      why: `Zu dieser Zahl passt die Aussage „${m.clue.text}“ nicht. ${m.clue.why}`,
      next: "Prüfe die Zahl mit jeder Aussage nacheinander.", short: `Die Aussage „${m.clue.text}“ stimmt nicht.`,
      row: 1, tag: "Aussage verletzt", rule: "Alle Aussagen müssen gleichzeitig stimmen.",
    }));
    return stp(`Wer bin ich? ${chosen.map((c) => c.text).join(" ")}`,
      [text("Ich bin die Zahl ", ng(n, { width: 4, mistakes: mist }), ".")],
      `Fange mit einer Aussage an und sammle alle Zahlen, die dazu passen. Die nächste Aussage streicht dann Zahlen.`,
      `Zähle zuerst auf, welche Zahlen zu „${(chosen.slice(1).find((c) => /teilbar|kleiner|größer/.test(c.text)) ?? chosen[1]).text}“ passen. Prüfe dann die übrigen Aussagen daran.`,
      `Die gesuchte Zahl ist ${n}.`,
      [wl("Aussage für Aussage", "Jede Aussage streicht Zahlen. Es bleibt genau eine übrig.", ...(() => { let cand = Array.from({ length: bound - 1 }, (_, i) => i + 1); return chosen.map((c) => { cand = cand.filter((x) => c.holds(x)); return `Nach „${c.text}“ bleiben ${cand.length > 8 ? cand.slice(0, 8).join(", ") + " …" : cand.join(", ")}.`; }); })()), wl("Die Zahl", `Nur ${fmt(n)} erfüllt alle Aussagen.`)]);
  };
  const used = new Set<number>();
  const steps = level === 1 ? [makeStep(used)] : [makeStep(used), makeStep(used)];
  return { intro: [text("Zahlenrätsel: Jede Aussage muss stimmen. Es gibt nur eine Zahl, die alle erfüllt.")], steps };
}

// ===========================================================================
// knobel-teil-lampen: Die Lampen

const divisors = (n: number) => { const d: number[] = []; for (let i = 1; i <= n; i++) if (n % i === 0) d.push(i); return d; };

function lampen(level: Level, rng: Rng): Draft {
  const rule = "Lampe n wird von jedem Kind geschaltet, dessen Nummer ein Teiler von n ist. Ungerade oft geschaltet heißt: Die Lampe leuchtet am Ende.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const N = level === 1 ? randInt(rng, 12, 36) : level === 2 ? randInt(rng, 40, 90) : randInt(rng, 90, 200);
  const lampPool = Array.from({ length: N }, (_, i) => i + 1).filter((n) => n > 3);
  const squaresIn = lampPool.filter((n) => Number.isInteger(Math.sqrt(n)));
  const others = lampPool.filter((n) => !Number.isInteger(Math.sqrt(n)));
  // genau eine Lampe, die leuchtet, und zwei, die aus sind (sonst ist Raten zu leicht)
  const lamps = retry(() => {
    const cSq = randInt(rng, 1, 2);
    const l = [...sample(rng, squaresIn, cSq), ...sample(rng, others.filter((n) => level > 1 || n <= 36), 3 - cSq)].sort((a, b) => a - b);
    return new Set(l).size === 3 ? l : null;
  });
  const dc = (n: number) => divisors(n).length;
  const lit = (n: number) => dc(n) % 2 === 1;
  const lampGap = (n: number) => ng(dc(n), { mistakes: [
    mi(dc(n) - 2, "Die Kinder 1 und " + n + " schalten auch.", "Auch das Kind mit der Nummer 1 und das Kind mit der Nummer der Lampe selbst zählen als Teiler.", "Zähle auch die 1 und die Zahl selbst als Teiler.", "1 und die Zahl selbst zählen.", "1 und n vergessen", 0),
    mi(Math.round(dc(n) / 2), "Du hast nur die Hälfte der Teiler.", "Teiler kommen paarweise vor. Du hast nur eins aus jedem Paar gezählt.", "Suche zu jedem Teiler auch den Partner, mit dem er multipliziert n ergibt.", "Teiler kommen paarweise.", "nur die Hälfte", 0),
    mi(Math.max(0, dc(n) - 1), "Es fehlt ein Teiler.", "Du hast einen Teiler übersehen, wahrscheinlich in der Mitte der Liste.", "Prüfe jede Zahl von 1 bis zur Wurzel und deren Partner noch einmal.", "Ein Teiler fehlt.", "einen vergessen", 0),
  ] });
  const step1 = stp(`Es gibt ${fmt(N)} Lampen, alle sind aus. Kind 1 schaltet jede Lampe um. Kind 2 schaltet jede zweite um, Kind 3 jede dritte, und so weiter bis Kind ${fmt(N)}. Wie oft wird jede dieser Lampen geschaltet?`,
    lamps.map((n) => text(`Lampe ${fmt(n)} wird `, lampGap(n), " Mal geschaltet.")),
    "Lampe n wird von einem Kind geschaltet, wenn dessen Nummer in n aufgeht. Zähle die Teiler.",
    `Schreibe für jede Lampe alle Teiler auf. Zum Beispiel für Lampe ${fmt(lamps[0])}.`,
    `${lamps.map((n) => `Lampe ${n} wird ${dc(n)} Mal geschaltet`).join(". ")}.`,
    [wl("Teiler suchen", "Lampe n wird von allen Kindern geschaltet, deren Nummer ein Teiler von n ist.", ...lamps.map((n) => `Die Teiler von ${n} sind ${divisors(n).join(", ")}.`)), wl("Anzahl", "Zähle die Teiler jeder Lampe.", ...lamps.map((n) => `Lampe ${n} wird ${dc(n)} Mal geschaltet.`))]);
  const gaps = lamps.map((n) => text(`Lampe ${fmt(n)} ist am Ende `, selK(["an", "aus"], lit(n) ? 0 : 1, () => ({ message: lit(n) ? "Zähle noch einmal, wie oft sie geschaltet wird." : "Zähle noch einmal, wie oft sie geschaltet wird.", why: `Die Lampe ist anfangs aus. Nach einem Schalten ist sie an, nach zwei Mal wieder aus. Sie wird ${dc(n)} Mal geschaltet.`, next: "Ist die Anzahl der Schaltungen gerade oder ungerade? Was heißt das für die Lampe?", short: `${dc(n)} Mal schalten ergibt ${lit(n) ? "an" : "aus"}.`, row: 1, tag: "gerade/ungerade", rule })), "."));
  const step2 = stp("Welche dieser Lampen leuchten am Ende, welche sind aus?", gaps,
    "Die Lampen sind am Anfang aus. Was passiert nach einem Schalten, was nach zwei?",
    "Bei einer ungeraden Anzahl von Schaltungen ist die Lampe am Ende an, bei einer geraden aus.",
    lamps.map((n) => `Lampe ${n}: ${lit(n) ? "an" : "aus"}`).join("; ") + ".",
    [wl("Gerade oder ungerade", "Jede Schaltung wechselt zwischen aus und an. Gerade viele Schaltungen: wieder aus. Ungerade: an."), wl("Ergebnis", "So sieht es für die Lampen aus.", ...lamps.map((n) => `Lampe ${n}: ${dc(n)} Mal, am Ende ${lit(n) ? "an" : "aus"}`))]);
  const k = Math.floor(Math.sqrt(N));
  const squares = Array.from({ length: k }, (_, i) => (i + 1) ** 2);
  const countGap = ng(k, { mistakes: [
    mi(k - 1, "Eine Lampe fehlt.", "Du hast eine leuchtende Lampe übersehen. Prüfe alle Quadratzahlen bis zum Ende.", "Zähle noch einmal alle Lampen, deren Nummer eine Quadratzahl ist.", "Eine fehlt.", "eine vergessen", 1),
    mi(k + 1, "Das sind zu viele.", "Du hast eine Lampe gezählt, die nicht leuchtet. Prüfe, ob die Nummer wirklich eine Quadratzahl ist.", "Prüfe jede Lampe, die du gezählt hast.", "Nur Quadratzahlen.", "zu viele", 1),
    mi(Math.round(N / 2), "Es leuchten nicht die Hälfte.", "Es leuchten nur die Lampen mit ungerader Anzahl von Teilern. Das sind viel weniger als die Hälfte.", "Prüfe, welche Zahlen bis " + fmt(N) + " eine ungerade Anzahl von Teilern haben.", "Nur wenige leuchten.", "geschätzt", 1),
  ].filter((m) => m.value !== k) });
  const right = "Teiler kommen paarweise vor. Nur bei Quadratzahlen ist ein Teiler sein eigener Partner.";
  const step3 = stp(`Wie viele der ${fmt(N)} Lampen leuchten am Ende?`, [text("Es leuchten ", countGap, " Lampen.")],
    "Welche Zahlen haben eine ungerade Anzahl von Teilern? Prüfe die Lampen aus Schritt 1 und 2: Was haben die leuchtenden gemeinsam?",
    "Welche Nummern haben die leuchtenden Lampen gemeinsam? Schreibe sie untereinander.",
    `Es leuchten die Lampen ${squares.slice(0, 6).join(", ")}${k > 6 ? " …" : ""}: ${k} Lampen.`,
    [wl("Muster erkennen", "Die Lampen, die an sind, haben Quadratzahlen als Nummer: 1, 4, 9, 16 und so weiter."), wl("Zählen", `Zähle die Quadratzahlen bis ${fmt(N)}.`, squares.slice(0, 8).join(", ") + (k > 8 ? " …" : ""), `${k} Lampen`)]);
  const steps = [step1, step2, step3];
  if (level >= 2) steps.push(stp("Warum leuchten nur Lampen mit Quadratzahlen als Nummer?", [choiceK(rng, right, [
    { text: "Quadratzahlen haben viele Teiler. Darum wird ihre Lampe am häufigsten geschaltet und bleibt an.", fb: { message: "Auch bei Quadratzahlen schalten viele Kinder.", why: "Auch Quadratzahlen haben mehrere Teiler. Alle diese Kinder schalten die Lampe.", next: "Wie viele Teiler hat zum Beispiel die Zahl 16? Zähle sie.", short: "Mehr als ein Kind schaltet.", row: 1, tag: "nur Kind 1" } },
    { text: "Quadratzahlen haben immer eine gerade Anzahl von Teilern. Darum bleibt ihre Lampe am Ende an.", fb: { message: "Es ist umgekehrt.", why: "Bei Quadratzahlen ist die Anzahl der Teiler ungerade, bei allen anderen Zahlen gerade.", next: "Zähle die Teiler von 9 und von 10. Welche Zahl hat eine ungerade Anzahl?", short: "Quadratzahlen haben ungerade viele Teiler.", row: 1, tag: "gerade/ungerade vertauscht" } },
    { text: "Kind 1 schaltet an, und bei Quadratzahlen schaltet kein Kind sie wieder aus.", fb: { message: "Das ist kein Zufall.", why: "Es folgt aus der Art, wie Teiler paarweise auftreten. Bei Quadratzahlen bleibt ein Teiler ohne Partner.", next: "Schreibe die Teiler von 16 als Paare auf. Welcher Teiler hat keinen anderen Partner?", short: "Das folgt aus den Teilerpaaren.", row: 1, tag: "Zufall" } },
  ])],
    "Schreibe die Teiler einer Zahl als Paare auf, zum Beispiel für 10 und für 16.",
    "Bei welchen Zahlen hat ein Teiler keinen anderen Partner?",
    right,
    [wl("Teilerpaare", "Zu jedem Teiler d gehört der Partner n : d. Meist sind die beiden verschieden und bilden ein Paar."), wl("Quadratzahlen", "Bei Quadratzahlen ist ein Teiler sein eigener Partner. Darum bleibt eine ungerade Anzahl, und die Lampe leuchtet.")]));
  return { intro: [text("Die Klasse spielt ein Lampenspiel. Am Anfang sind alle Lampen aus.")], steps };
}

// ===========================================================================
// knobel-teil-zwei-regeln: Zwei Regeln, derselbe Anfang

function zweiRegeln(level: Level, rng: Rng): Draft {
  const r = level === 1 ? 2 : pick(rng, [2, 3, 4]);
  const a = randInt(rng, 1, 5);
  const [nameA, nameB] = sample(rng, NAMES, 2);
  const g = (k: number) => a * r ** k;
  const d1 = a * (r - 1), d2 = a * r * (r - 1);
  const e = d2 - d1;
  const q = [a, g(1), g(2)];
  const seqB = [a, g(1), g(2)];
  let diff = d2;
  for (let i = 0; i < 4; i++) { diff += e; seqB.push(seqB[seqB.length - 1] + diff); }
  const seqA = Array.from({ length: 7 }, (_, i) => g(i));
  const rule = "Mit den ersten drei Zahlen ist nicht festgelegt, wie es weitergeht. Zwei verschiedene Regeln können denselben Anfang haben.";
  const mi = (v: number, message: string, why: string, next: string, short: string, tag: string, row = 0) => mk(v, { message, why, next, short, tag, row, rule });
  const ruleA = `${nameA} sagt: Jede Zahl ist das ${r === 2 ? "Doppelte" : r === 3 ? "Dreifache" : "Vierfache"} der Zahl davor.`;
  const ruleB = `${nameB} sagt: Der Unterschied zwischen zwei Nachbarzahlen wird jedes Mal um ${fmt(e)} größer.`;
  const ruleBKey = `${nameB} sagt: Von Zahl zu Zahl wird der Unterschied zur Zahl davor immer um ${fmt(e)} größer.`;
  const start = `Die Folge beginnt mit ${q.map(fmt).join(", ")}.`;
  const askCount = level === 1 ? 1 : level === 2 ? 2 : 3;
  const gapsA = Array.from({ length: askCount }, (_, i) => text(`Bei ${nameA} ist die ${4 + i}. Zahl `, ng(seqA[3 + i], { width: 5, mistakes: [
    mi(seqB[3 + i], `Das passt zu ${nameB}.`, `Du hast die Regel von ${nameB} benutzt. ${nameA} multipliziert.`, `Lies die Regel von ${nameA} noch einmal. Was macht sie mit der Zahl davor?`, `Das ist ${nameB}s Folge.`, "Regeln vertauscht", 0),
    mi(seqA[2 + i] + d1 * (i + 1), "So wächst die Folge nicht.", "Du hast immer um denselben Betrag addiert. Die Regel sagt etwas anderes.", "Rechne die nächste Zahl mit der Regel aus, nicht mit dem Unterschied der ersten beiden Zahlen.", "Nicht um denselben Betrag.", "gleichmäßig addiert", 0),
  ] }), "."));
  const gapsB = Array.from({ length: askCount }, (_, i) => text(`Bei ${nameB} ist die ${4 + i}. Zahl `, ng(seqB[3 + i], { width: 5, mistakes: [
    mi(seqA[3 + i], `Das passt zu ${nameA}.`, `Du hast die Regel von ${nameA} benutzt. ${nameB} rechnet mit Unterschieden.`, `Lies die Regel von ${nameB} noch einmal. Wie ändert sich der Unterschied?`, `Das ist ${nameA}s Folge.`, "Regeln vertauscht", 1),
    mi(seqB[2 + i] + (seqB[2 + i] - seqB[1 + i]), "Der Unterschied wird größer.", "Du hast den Unterschied nicht größer gemacht. Er wächst bei jedem Schritt.", `Der Unterschied zur Zahl davor wird bei jedem Schritt um ${fmt(e)} größer.`, "Der Unterschied wächst.", "Unterschied gleich", 1),
  ] }), "."));
  const right = "Drei Zahlen legen eine Folge nicht fest, denn zwei Regeln können denselben Anfang haben.";
  const step1 = stp(`${start} ${ruleA} Wie geht es bei ${nameA} weiter?`, gapsA,
    `Berechne die nächste Zahl nach der Regel von ${nameA}. Was machst du mit der Zahl davor?`,
    `Die letzte Zahl am Anfang ist ${fmt(g(2))}. Wende die Regel auf sie an.`,
    `Bei ${nameA}: ${seqA.slice(3, 3 + askCount).map(fmt).join(", ")}.`,
    [wl("Regel anwenden", `${nameA} nimmt jedes Mal die Zahl davor mal ${fmt(r)}.`, ...seqA.slice(3, 3 + askCount).map((v, i) => `${fmt(seqA[2 + i])} · ${fmt(r)} = ${fmt(v)}`)), wl("Ergebnis", `Die Folge von ${nameA} lautet ${seqA.slice(0, 3 + askCount).map(fmt).join(", ")}.`)]);
  const step2 = { ...stp(`${ruleB} Wie geht es bei ${nameB} weiter?`, gapsB,
    `Wie groß ist der Unterschied zwischen den letzten beiden Zahlen? Wie groß ist er in der nächsten Zeile?`,
    `Die Unterschiede der ersten Zahlen sind ${fmt(d1)} und ${fmt(d2)}. Wie ändert sich der Unterschied?`,
    `Bei ${nameB}: ${seqB.slice(3, 3 + askCount).map(fmt).join(", ")}.`,
    [wl("Unterschiede", `Die Unterschiede sind ${fmt(d1)} und ${fmt(d2)}. Jeder neue Unterschied ist um ${fmt(e)} größer.`, `${fmt(d2)} + ${fmt(e)} = ${fmt(d2 + e)}`), wl("Zahlen berechnen", "Addiere den neuen Unterschied zur letzten Zahl.", ...seqB.slice(3, 3 + askCount).map((v, i) => `${fmt(seqB[2 + i])} + ${fmt(seqB[2 + i] === g(2) ? d2 + e : v - seqB[2 + i])} = ${fmt(v)}`))]), keyInstruction: `${ruleBKey} Wie geht es bei ${nameB} weiter?` };
  const gapDiff = Math.abs(seqA[3] - seqB[3]);
  const stepDiff = stp("Vergleiche die 4. Zahlen der beiden Folgen.", [text("Die 4. Zahlen unterscheiden sich um ", ng(gapDiff, { width: 5, mistakes: [
    mi(seqA[3] + seqB[3], "Du sollst den Unterschied finden.", "Du hast die beiden Zahlen addiert. Der Unterschied ist das Ergebnis einer Subtraktion.", "Ziehe die kleinere Zahl von der größeren ab.", "Nicht addieren.", "addiert", 1),
    mi(seqA[3], `Das ist die 4. Zahl von ${nameA}.`, `Du hast nur die Zahl von ${nameA} genannt. Gesucht ist der Unterschied der beiden Zahlen.`, "Ziehe die kleinere Zahl von der größeren ab.", "Das ist eine der beiden Zahlen.", "eine Zahl genannt", 1),
  ].filter((x) => x.value !== gapDiff) }), "."),],
    "Schreibe die 4. Zahl von beiden Folgen auf. Welche ist größer?",
    "Der Unterschied ist die größere Zahl minus die kleinere Zahl.",
    `${nameA}: ${fmt(seqA[3])}, ${nameB}: ${fmt(seqB[3])}.`,
    [wl("Beide Zahlen", `${nameA} hat ${fmt(seqA[3])}. ${nameB} hat ${fmt(seqB[3])}.`), wl("Unterschied", "Ziehe die kleinere Zahl von der größeren ab.", `${fmt(Math.max(seqA[3], seqB[3]))} − ${fmt(Math.min(seqA[3], seqB[3]))} = ${fmt(gapDiff)}`)]);
  const step3 = stp("Was zeigt dieses Beispiel?", [choiceK(rng, right, [
    { text: `Eine der beiden Regeln ist falsch, denn zu drei Zahlen gibt es genau eine richtige Regel.`, fb: { message: "Beide Regeln erzeugen den Anfang richtig.", why: `Beide Regeln ergeben den Anfang ${q.map(fmt).join(", ")}. Sie unterscheiden sich erst danach.`, next: "Prüfe, ob beide Regeln die ersten drei Zahlen ergeben.", short: "Beide Regeln stimmen mit dem Anfang überein.", row: 1, tag: "eine Regel angenommen" } },
    { text: "Es kommt nur auf die ersten beiden Zahlen an, die dritte Zahl ändert nichts.", fb: { message: "Auch die dritte Zahl legt nicht alles fest.", why: "Mit nur wenigen Zahlen bleiben immer mehrere Regeln übrig, die dazu passen.", next: "Prüfe: Gibt es eine zweite Regel, die mit den ersten drei Zahlen übereinstimmt?", short: "Wenige Zahlen legen die Folge nicht fest.", row: 1, tag: "zu wenig Zahlen" } },
    { text: `Beide Regeln sind falsch, denn nach dem gemeinsamen Anfang liefern sie verschiedene Zahlen.`, fb: { message: "Eine Regel ist nicht falsch, nur weil sie später etwas anderes liefert.", why: `Beide Regeln erzeugen den Anfang ${q.map(fmt).join(", ")} richtig. Danach gehen sie verschiedene Wege, aber falsch ist keine.`, next: "Prüfe die erste Regel und die zweite an den ersten drei Zahlen.", short: "Beide Regeln sind erlaubt.", row: 1, tag: "Regel abgelehnt" } },
  ])],
    "Vergleiche die beiden Folgen. Wo unterscheiden sie sich zum ersten Mal?",
    "Haben beide Regeln denselben Anfang? Und wie geht es danach weiter?",
    right,
    [wl("Beide Folgen vergleichen", `Anfang bei beiden: ${q.map(fmt).join(", ")}.`, `${nameA}: ${seqA.slice(0, 5).map(fmt).join(", ")}`, `${nameB}: ${seqB.slice(0, 5).map(fmt).join(", ")}`), wl("Folgerung", "Wenige Zahlen reichen nicht, um eine Folge festzulegen. Man braucht die Regel.")]);
  const steps = level === 3 ? [step1, step2, step3] : [step1, step2, stepDiff];
  void shuffle; void selK;
  return { intro: [text(`${nameA} und ${nameB} setzen dieselbe Zahlenfolge fort, aber mit verschiedenen Regeln.`)], steps };
}

export const knobelK5Kap6Blocks: BlockDef[] = [
  block("knobel-teil-fehlende-ziffer", ALL, fehlendeZiffer),
  block("knobel-teil-wer-bin-ich", ALL, zahlenRaetsel),
  block("knobel-teil-lampen", ALL, lampen),
  block("knobel-teil-zwei-regeln", ALL, zweiRegeln),
];

void ({} as Content);
