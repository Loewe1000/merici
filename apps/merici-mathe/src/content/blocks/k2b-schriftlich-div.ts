// Kapitel 2.9: Schriftliches Dividieren (aus k2b-schriftlich.ts aufgeteilt, Verhalten unverändert).

import type { BlockDef, Content, Level, Mistake, Rng, Step, WorkedLine } from "../types";
import { fmt, NAMES, pick, randInt, sample, shuffle, text } from "./util-k1a";
import { byMethod, useMethod } from "@schule/luecken/src/content/methods";
import { dAt, digitsOf, divBuild, divScratch, divInfo, divSchema, lenOf, mulSchema, multiFixed, roundLead, roundTo, singleShuffled, stepOf as step, sumOf, yesNo, type Draft, divWorked, mulOneWorked, mulPartsWorked, mw, subWorked, wl } from "./util-k2b";
import { KURZ_KIND } from "./kinds-div-kurz";
import { addWhole, atLeast4, block, chance, divWhole, mixedChoice, mulPartsExplain, niceMultiples, num, numberWith, optMistakes, plainNumber, selW, subWhole, trailingZeros } from "./k2b-schriftlich-shared";

// ===========================================================================
// 2.9 Schriftlich dividieren

/** Überschlag einer Division, der im Kopf aufgeht: „2400 : 6 = 400“ */
function niceDivEst(d: number, v: number): { n: number; value: number; text: string } {
  const n = niceMultiples(d, v)[0];
  return { n, value: n / v, text: `${fmt(n)} : ${v} = ${fmt(n / v)}` };
}

/** Lösungsweg „15 : 6 = 2 Rest 3 · 38 : 6 = 6 Rest 2 · …“ */
function divExplain(dividend: number, divisor: number, max = 4): string {
  const info = divInfo(dividend, divisor);
  const parts = info.steps.slice(0, max).map((s) => `${fmt(s.cur)} : ${divisor} = ${s.q}${s.rest ? ` Rest ${s.rest}` : ""}`);
  return `${parts.join("; ")}${info.steps.length > max ? " …" : ""} → ${fmt(info.quotient)}${info.rest ? ` Rest ${info.rest}` : ""}`;
}

/**
 * Arbeitsauftrag der Division im Aufbau-Gitter (PLAN-SCHRIFTLICH-DYNAMISCH P3): Die Zeilen wachsen mit den Ergebnisziffern.
 * Niveau 1 geführt (Produkt und Rest der Teilrechnungen werden geprüft, Kurzform: die Restzeilen), ab Niveau 2 zählt nur das
 * Ergebnis (bei „mit Rest“ auch der Rest), die Zeilen sind Notizen. Der Fingerabdruck bleibt der der früheren Anweisung (keyInstruction).
 */
const divBuildInstruction = (level: Level, opts: { lead?: string; extra?: string; rest?: boolean } = {}): string => {
  const { lead = "Dividiere schriftlich.", extra = "", rest = false } = opts;
  const checked = rest ? "Geprüft werden das Ergebnis und der Rest." : "Geprüft wird nur das Ergebnis.";
  return byMethod<"div", string>("div", {
    lang: level === 1
      ? `${lead}${extra} Zu jeder Ergebnisziffer erscheinen darunter die Zeilen für Produkt und Rest – fülle sie aus.`
      : `${lead}${extra} ${checked} Deine Rechnung kannst du darunter notieren: Zu jeder Ergebnisziffer, die du schreibst, erscheinen Zeilen für deine Notizen.`,
    kurz: level === 1
      ? `${lead}${extra} Zu jeder Ergebnisziffer erscheint darunter eine Zeile für den Rest und die heruntergeholte Ziffer – fülle sie aus.`
      : `${lead}${extra} ${checked} Zu jeder Ergebnisziffer, die du schreibst, erscheint darunter eine Zeile für deine Notizen.`,
  });
};
/** Schritt mit Division im Aufbau-Gitter; keyText = Anweisung der früheren Darstellung (Fingerabdruck) */
const divGridStep = (instruction: string, keyText: string, grid: Content, hint: string, explanation: string, worked: WorkedLine[]): Step => ({ ...step(instruction, [grid], hint, explanation, worked), keyInstruction: keyText });
/** Restzeilen der Kurzform je Niveau */
const kurzLines = (level: Level) => (level === 1 ? "gap" as const : "free" as const);

/** Vielfache v·k·10^e (k = 1…9) – „aufgehende“ Ersatzdividenden, nach Abstand zu d sortiert */
/** Kopfrechnen n : vv (n = vv · k · 10^e): Nullen streichen, Einmaleins, Nullen anhängen – mit Ergebnis */
function divMentalWhy(n: number, vv: number): string {
  const z = Math.min(trailingZeros(n), trailingZeros(vv));
  const [n1, v1] = [n / 10 ** z, vv / 10 ** z];
  const q = n1 / v1;
  const e = trailingZeros(q);
  const k = q / 10 ** e;
  if (v1 === 1) return `Durch ${fmt(vv)} teilen heißt: bei ${fmt(n)} ${z === 1 ? "eine Null" : `${z} Nullen`} am Ende streichen. Also ist ${fmt(n)} : ${fmt(vv)} = ${fmt(q)}.`;
  const strike = z ? `Streiche bei beiden Zahlen ${z === 1 ? "eine Null" : `${z} Nullen`}: ${fmt(n1)} : ${fmt(v1)}. ` : "";
  return `${strike}Es gilt ${k} · ${fmt(v1)} = ${fmt(k * v1)}${e ? `, also ist ${fmt(n1)} : ${fmt(v1)} = ${fmt(q)} (${e === 1 ? "eine Null" : `${e} Nullen`} anhängen).` : `, also ist ${fmt(n1)} : ${fmt(v1)} = ${fmt(q)}.`}`;
}

/** wie divMentalWhy, aber ohne das Ergebnis zu nennen */
function divMentalHow(n: number, vv: number): string {
  const z = Math.min(trailingZeros(n), trailingZeros(vv));
  const [n1, v1] = [n / 10 ** z, vv / 10 ** z];
  const e = trailingZeros(n1 / v1);
  const core = n1 / 10 ** e;
  if (v1 === 1) return "Teilen durch eine Stufenzahl wie zehn, hundert oder tausend heißt: beim Dividenden am Ende so viele Nullen streichen, wie der Divisor hat.";
  return `${z ? `Streiche zuerst bei beiden Zahlen gleich viele Nullen (${z}). ` : ""}Frage dann mit dem Einmaleins: Wie oft passt ${fmt(v1)} in ${fmt(core)}?${e ? ` Danach hängst du ${e === 1 ? "die übrige Null" : `die übrigen ${e} Nullen`} an.` : ""}`;
}

/** Erster Teilrechenschritt eines Überschlags für hintRetry (Nullen streichen, dann im Kopf teilen). */
function divEstimateRetry(n: number, vv: number): string | undefined {
  const z = Math.min(trailingZeros(n), trailingZeros(vv));
  if (z === 0) {
    // Zerlegung n = core · 10^e suchen, bei der core durch vv teilbar ist: erst core : vv, dann die Nullen.
    for (let e = trailingZeros(n); e >= 1; e--) {
      const core = n / 10 ** e;
      if (core % vv !== 0) continue;
      const nullWort = e === 1 ? "eine Null" : e === 2 ? "zwei Nullen" : e === 3 ? "drei Nullen" : `${e} Nullen`;
      const restWort = e === 1 ? "Die Null kommt danach dazu." : "Die Nullen kommen danach dazu.";
      return `Zerlege ${fmt(n)} in ${fmt(core)} und ${nullWort} und rechne zuerst ${fmt(core)} : ${fmt(vv)} = ${fmt(core / vv)}. ${restWort}`;
    }
    return undefined;
  }
  const n1 = n / 10 ** z;
  const v1 = vv / 10 ** z;
  if (v1 === 1) {
    return z >= 2
      ? `Streiche zuerst bei ${fmt(n)} und ${fmt(vv)} je eine Null: ${fmt(n / 10)} : ${fmt(vv / 10)}. Rechne dann weiter im Kopf.`
      : `Streiche bei ${fmt(n)} und ${fmt(vv)} je eine Null. Danach teilst du nur noch durch 1.`;
  }
  return `Streiche bei ${fmt(n)} und ${fmt(vv)} je ${z === 1 ? "eine Null" : `${z} Nullen`}: ${fmt(n1)} : ${fmt(v1)}. Rechne dann im Kopf, wie oft ${fmt(v1)} in ${fmt(n1)} passt.`;
}

/** Erster Teilrechenschritt einer schriftlichen Division für hintRetry (Anfang, größtes Vielfaches, Abziehen). */
function divStartRetry(dividend: number, divisor: number, opts: { product?: boolean } = {}): string {
  const { product = true } = opts;
  const info = divInfo(dividend, divisor);
  const first = info.steps[0];
  const safe = product && first.cur !== info.quotient && first.cur !== info.rest && first.prod !== info.quotient && first.prod !== info.rest;
  return safe
    ? `Beginne mit dem Anfang ${fmt(first.cur)}. Das größte Vielfache von ${fmt(divisor)} darin ist ${fmt(first.prod)}; das trägst du darunter ein und ziehst es ab.`
    : `Beginne mit dem Anfang ${fmt(first.cur)}. Suche das größte Vielfache von ${fmt(divisor)}, das hineinpasst, und trage es darunter ein.`;
}

/** Erster Teilrechenschritt einer Umrechnung für hintRetry (nehmen, dann Nullen bzw. die 6). */
function convRetry(value: number, factor: number, from: string, to: string): string {
  if (factor === 60) return `1 ${from} hat 60 ${to}. Rechne zuerst ${value} · 6 = ${value * 6}, dann hängt eine Null dahinter.`;
  const zeros = String(factor).length - 2;
  return `1 ${from} = ${fmt(factor)} ${to}, also ${value} · 10 = ${value * 10}. Danach ${zeros === 1 ? "fehlt noch eine Null" : `fehlen noch ${zeros} Nullen`}.`;
}

/** Erster Teilrechenschritt einer Subtraktion für hintRetry (Einerstelle, ggf. Entbündeln). */
function subStartRetry(a: number, b: number): string {
  const ua = dAt(a, 0);
  const ub = dAt(b, 0);
  return ua >= ub
    ? `Beginne bei den Einern: ${ua} − ${ub} = ${ua - ub}. Danach kommen die Zehnerstellen dran.`
    : `Beginne bei den Einern: ${ub} ist größer als ${ua}, also leihst du dir einen Zehner. ${ua + 10} − ${ub} = ${ua + 10 - ub}.`;
}

function ueberschlagDivision(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 400; attempt++) {
    const v = level === 1 ? randInt(rng, 3, 9) : level === 2 ? plainNumber(rng, 2) : plainNumber(rng, 3);
    const d = level === 1 ? plainNumber(rng, pick(rng, [3, 4])) : level === 2 ? plainNumber(rng, 4) : plainNumber(rng, pick(rng, [5, 5, 6]));
    if (d % v === 0 || d < v * 10) continue;
    const exact = d / v;
    const unit = 10 ** (lenOf(v) - 1);
    const divisors = level === 1 ? [v] : level === 2 ? [...new Set([roundTo(v, 10), v <= 25 ? v : roundTo(v, 10)])]
      : [...new Set([roundLead(v) - unit, roundLead(v), roundLead(v) + unit, roundTo(v, 50)])].filter((x) => x > 0 && Math.abs(x - v) <= v * 0.35);
    type Cand = { label: string; value: number; err: number; n: number; vv: number };
    const cands: Cand[] = [];
    for (const vv of divisors) {
      for (const n of niceMultiples(d, vv).slice(0, level === 3 ? 4 : 3)) {
        if (level === 3 && Math.abs(n - d) > d * 0.4) continue;
        cands.push({ label: `${fmt(n)} : ${fmt(vv)}`, value: n / vv, err: Math.abs(n / vv - exact) / exact, n, vv });
      }
    }
    const uniq = [...new Map(cands.map((c) => [c.label, c])).values()].sort((x, y) => x.err - y.err);
    const best = uniq[0];
    if (!best || best.err > 0.25) continue;
    const byLabel = new Map(uniq.map((c) => [c.label, c]));
    const resultMistakes = (c: Cand): Mistake[] => [
      mw(Math.floor(d / v), "Das ist das genaue Ergebnis (ohne Rest). Gefragt ist der Überschlag.", "Beim Überschlag rechnest du nur mit den gerundeten Zahlen im Kopf – das geht schneller als die genaue Division.", "ue.exakt"),
      mw(c.value * 10, "Da ist eine Null zu viel.", `Rechne den Überschlag noch einmal: ${divMentalHow(c.n, c.vv)}`, "div.nullen"),
      ...(c.value % 10 === 0 ? [mw(c.value / 10, "Da fehlt eine Null.", `Rechne den Überschlag noch einmal: ${divMentalHow(c.n, c.vv)}`, "div.nullen")] : []),
      mw(c.n * c.vv, "Hier wird dividiert, nicht multipliziert.", "Auch beim Überschlag bleibt die Rechenart gleich: Die gerundeten Zahlen werden dividiert.", "op.geteilt-mal"),
      mw(c.n - c.vv, "Hier wird dividiert, nicht subtrahiert.", "Auch beim Überschlag bleibt die Rechenart gleich: Die gerundeten Zahlen werden dividiert.", "op.geteilt-mal"),
    ];
    if (level < 3) {
      const far = uniq.find((c) => c.err >= best.err * 2 + 0.12);
      const lead = roundLead(d);
      const tens = roundTo(d, 10);
      const notDiv = [lead, tens, roundTo(d, 100)].filter((x) => x % v !== 0).map((x) => `${fmt(x)} : ${fmt(v)}`);
      if (!far || notDiv.length < 1 || uniq[1] && uniq[1].err - best.err < 0.05) continue;
      const options = [best.label, far.label, ...[...new Set(notDiv)].slice(0, 2)];
      if (new Set(options).size !== options.length) continue;
      const choiceNode = optMistakes(singleShuffled(rng, best.label, options.slice(1)), (o) => {
        const c = byLabel.get(o);
        if (c) return { kind: "ue.gewohnt", message: "Der geht zwar auf, liegt aber weiter weg.", why: `${o} = ${fmt(c.value)}. Dafür wurde die Aufgabe stärker verändert als nötig. Ein anderer Überschlag geht auch glatt auf und liegt näher an ${fmt(d)} : ${fmt(v)}.` };
        const x = Number(o.split(" : ")[0].replace(/\D/g, ""));
        return { kind: "ue.geht-nicht-auf", message: "Dieser Überschlag geht nicht glatt auf.", why: `${fmt(x)} ist kein Vielfaches von ${fmt(v)} – im Kopf bleibt ein Rest. Ein guter Überschlag geht ohne Rest auf. Suche eine Zahl in der Nähe von ${fmt(d)}, die in der ${fmt(v)}er-Reihe (mit Nullen) vorkommt.` };
      });
      const estimateRetry = divEstimateRetry(best.n, best.vv);
      return {
        intro: [text(`Aufgabe: ${fmt(d)} : ${fmt(v)}`)],
        steps: [
          step("Welcher Überschlag ist am besten? Er soll aufgehen und nah an der Aufgabe liegen.", [choiceNode],
            `Der Überschlag soll ohne Rest aufgehen. Welcher Dividend ist ein Vielfaches seines Divisors und liegt trotzdem nah an ${fmt(d)} : ${fmt(v)}?`,
            `${best.label} = ${fmt(best.value)} geht auf und liegt nah dran. ${notDiv[0]} geht nicht auf, ${far.label} = ${fmt(far.value)} liegt weiter weg (genau: etwa ${fmt(Math.round(exact))}).`,
            [wl("Ein guter Überschlag geht im Kopf ohne Rest auf und verändert die Zahlen möglichst wenig."),
              wl(`${notDiv[0]} geht nicht glatt auf – ${notDiv[0].split(" : ")[0]} ist kein Vielfaches von ${fmt(v)}.`),
              wl(`${far.label} geht auf, liegt aber weiter weg: ${fmt(far.value)} statt ungefähr ${fmt(Math.round(exact))}.`),
              wl(`**${best.label}** geht auf und liegt nah an der Aufgabe.`)]),
          { ...step("Rechne den Überschlag aus.", [text(`${best.label} = `, num(best.value, { mistakes: resultMistakes(best) }))],
            `Rechne ${best.n} : ${best.vv} im Kopf. Wie viele Nullen kannst du streichen?`,
            `${best.label} = ${fmt(best.value)}`,
            [wl(divMentalWhy(best.n, best.vv)), wl(`Also ${best.label} = **${fmt(best.value)}**. Genau wären es etwa ${fmt(Math.round(exact))}.`)]),
            ...(estimateRetry ? { hintRetry: estimateRetry } : {}) },
        ],
      };
    }
    // Stufe 3: aus vier aufgehenden Überschlägen den besten wählen
    const others = uniq.filter((c) => c !== best && c.err >= best.err + 0.05);
    if (others.length < 3 || (uniq[1] && uniq[1].err - best.err < 0.05)) continue;
    // verschiedene Divisoren unter den Ablenkern, damit man nicht nur die Dividenden vergleicht
    const chosen = shuffle(rng, others).sort((x, y) => Number(x.label.split(" : ")[1].replace(/\D/g, "") === best.label.split(" : ")[1].replace(/\D/g, "")) - Number(y.label.split(" : ")[1].replace(/\D/g, "") === best.label.split(" : ")[1].replace(/\D/g, ""))).slice(0, 3);
    const choiceNode = optMistakes(singleShuffled(rng, best.label, chosen.map((c) => c.label)), (o) => {
      const c = byLabel.get(o);
      return c ? { kind: "ue.gewohnt", message: "Rechne diesen Überschlag aus und vergleiche.", why: `${o} = ${fmt(c.value)}. Das genaue Ergebnis ist etwa ${fmt(Math.round(exact))} – ein anderer Überschlag liegt näher dran. Achte darauf, wie stark Dividend und Divisor verändert wurden.` } : null;
    });
    const estimateRetry = divEstimateRetry(best.n, best.vv);
    return {
      intro: [text(`Aufgabe: ${fmt(d)} : ${fmt(v)}. Die Kinder haben so überschlagen:`)],
      steps: [
        step("Welcher Überschlag liegt am nächsten am genauen Ergebnis?", [choiceNode],
          `Rechne die Überschläge zu ${fmt(d)} : ${v} im Kopf. Wie stark wurden Dividend und Divisor verändert?`,
          `${[best, ...chosen].map((c) => `${c.label} = ${fmt(c.value)}`).join(", ")}; genau etwa ${fmt(Math.round(exact))}.`,
          [wl("Rechne jeden Überschlag im Kopf aus."),
            wl([best, ...chosen].map((c) => `${c.label} = ${fmt(c.value)}`).join(", ") + "."),
            wl(`Genau ist ${fmt(d)} : ${fmt(v)} etwa ${fmt(Math.round(exact))}.`),
            wl(`Am nächsten dran ist **${best.label}**.`)]),
        { ...step("Rechne diesen Überschlag aus.", [text(`${best.label} = `, num(best.value, { mistakes: resultMistakes(best) }))],
          `Streiche bei ${best.n} und ${best.vv} gleich viele Nullen. Rechne dann im Kopf.`,
          `${best.label} = ${fmt(best.value)}`,
          [wl(divMentalWhy(best.n, best.vv)), wl(`Also ${best.label} = **${fmt(best.value)}**.`)]),
          ...(estimateRetry ? { hintRetry: estimateRetry } : {}) },
      ],
    };
  }
  return ueberschlagDivision(1, rng);
}

// schriftl-div-einstellig --------------------------------------------------------

function schriftlDivEinstellig(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 400; attempt++) {
    let v: number;
    let q: number;
    if (level === 1) {
      v = randInt(rng, 2, 4);
      q = numberWith(3, () => randInt(rng, 1, Math.floor(9 / v)));
    } else {
      v = randInt(rng, 3, 9);
      q = level === 2 ? numberWith(3, () => randInt(rng, 1, 9)) : randInt(rng, 1100, 9999);
    }
    const d = q * v;
    if (level === 2 && (lenOf(d) !== 4 || dAt(d, 3) >= v)) continue;
    if (level === 3 && lenOf(d) !== 5) continue;
    if (level < 3 && digitsOf(q).includes(0)) continue;
    return {
      steps: [{ ...divGridStep(divBuildInstruction(level), level < 3 ? "Dividiere schriftlich. Fülle auch die Zeilen unter der Aufgabe aus." : "Dividiere schriftlich.",
        divBuild(d, v, { guided: level === 1 }, { quotient: "gap", lines: level < 3 ? "gap" : "none", downGaps: level === 2, why: true, kurz: kurzLines(level) }),
        (level === 2 ? `${dAt(d, 3)} : ${v} geht nicht. Nimm die ersten beiden Ziffern zusammen.` : `Wie oft passt ${v} in den Anfang von ${fmt(d)}? Prüfe dann mit ${v} · Ziffer.`),
        divExplain(d, v),
        divWorked(d, v)),
        hintRetry: divStartRetry(d, v, { product: level !== 1 }) }],
    };
  }
  return schriftlDivEinstellig(1, rng);
}

// schriftl-div-mehrstellig --------------------------------------------------------

function schriftlDivMehrstellig(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 400; attempt++) {
    const v = level === 1 ? randInt(rng, 11, 19) : level === 2 ? randInt(rng, 21, 69) : plainNumber(rng, 3);
    const q = randInt(rng, level === 3 ? 12 : 12, level === 1 ? 99 : 480);
    if (digitsOf(q).includes(0) || v % 10 === 0) continue;
    const d = q * v;
    if (lenOf(d) > 5) continue;
    return {
      steps: [{ ...divGridStep(divBuildInstruction(level), level < 3 ? "Dividiere schriftlich. Fülle auch die Zeilen unter der Aufgabe aus." : "Dividiere schriftlich.",
        divBuild(d, v, { guided: level === 1 }, { quotient: "gap", lines: level < 3 ? "gap" : "none", downGaps: level === 2, why: true, kurz: kurzLines(level) }),
        `Wie oft passt ${v} ungefähr in den Anfang von ${fmt(d)}? Prüfe mit ${v} · Ziffer.`,
        divExplain(d, v),
        divWorked(d, v, { intro: `Bei einem mehrstelligen Divisor hilft in jedem Schritt ein Überschlag: Wie oft passt ${roundLead(v)} ungefähr hinein? Prüfe dann mit ${v} · Ziffer. ${divInfo(d, v).steps[0].pos === 0 ? "" : `Du beginnst mit ${fmt(divInfo(d, v).steps[0].cur)}, weil die Zahl davor kleiner als ${v} ist.`}`.trim() })),
        hintRetry: divStartRetry(d, v, { product: level !== 1 }) }],
    };
  }
  return schriftlDivMehrstellig(1, rng);
}

// schriftl-div-rest --------------------------------------------------------

function schriftlDivRest(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 300; attempt++) {
    const v = level === 1 ? randInt(rng, 3, 9) : randInt(rng, 11, 49);
    const d = level === 1 ? plainNumber(rng, 3) : level === 2 ? plainNumber(rng, pick(rng, [3, 4, 4])) : randInt(rng, 60, 2400);
    const q = Math.floor(d / v);
    const r = d % v;
    if (r === 0 || q < 2 || v % 10 === 0) continue;
    if (level < 3) {
      return {
        steps: [{ ...divGridStep(divBuildInstruction(level, { extra: level === 1 ? " Gib auch den Rest an." : " Gib das Ergebnis mit Rest an.", rest: true }), level === 1 ? "Dividiere schriftlich und gib den Rest an." : "Dividiere schriftlich. Gib das Ergebnis mit Rest an.",
          divBuild(d, v, { guided: level === 1, rest: true }, { quotient: "gap", lines: level === 1 ? "gap" : "none", rest: "gap", why: true, kurz: kurzLines(level) }),
          (level === 1 ? `Wie oft passt ${v} in den Anfang von ${fmt(d)}? Was am Ende übrig bleibt, ist der Rest.` : `Der Rest muss kleiner als ${v} sein.`),
          divExplain(d, v),
          divWorked(d, v, { rest: true })),
          hintRetry: divStartRetry(d, v, { product: level !== 1 }) }],
      };
    }
    const vFirst = rng() < 0.5;
    const qGap = num(q, { mistakes: [
      mw(q - 1, `Das geht, ist aber nicht die größtmögliche Zahl: Der Rest wäre ${r + v} und damit nicht kleiner als ${v}.`, `Gesucht ist die größte Zahl, für die das Produkt mit dem Divisor noch höchstens ${fmt(d)} ist. Mit deiner Zahl bleibt so viel übrig, dass der Divisor noch einmal hineinpasst.`, "sw.div-zu-klein"),
      mw(q + 1, `${q + 1} · ${v} = ${fmt((q + 1) * v)} ist schon größer als ${fmt(d)}.`, `Das Produkt darf nicht größer als ${fmt(d)} sein – sonst kannst du es nicht mehr von ${fmt(d)} abziehen. Nimm die größte Zahl, deren Produkt mit dem Divisor noch passt.`, "sw.div-zu-gross"),
      ...divWhole(d - r, v).filter((m) => m.value !== (d - r) * v)] });
    const rGap = num(r, { mistakes: [
      mw(r + v, `Der Rest muss kleiner als ${v} sein.`, `Ist der Rest ${v} oder größer, passt ${v} noch einmal hinein – dann stimmt auch die Zahl im ersten Kästchen nicht.`, "sw.div-rest-zu-gross"),
      mw(v - r, "Der Rest ist das, was übrig bleibt – nicht das, was noch fehlt.", `Du hast ausgerechnet, wie viel bis zum nächsten Vielfachen von ${v} fehlt. Der Rest ist aber der Unterschied zwischen ${fmt(d)} und dem Produkt im ersten Teil.`, "sw.div-rest-uebrig"),
      mw(0, "Hier bleibt ein Rest.", `${fmt(d)} ist kein Vielfaches von ${v}. Rechne aus, was nach dem Abziehen des Produkts übrig bleibt.`, "sw.div-rest-fehlt")] });
    return {
      // Platz für die Nebenrechnung („Wie notiere ich hier meinen Rechenweg?“): wachsende Division aus Notizen, nicht im Fingerabdruck
      steps: [{ ...step("Setze für das erste Kästchen die größtmögliche Zahl ein. Ergänze dann den Rest. Unter der Gleichung ist Platz für deine Nebenrechnung (freiwillig).",
        [text(`${fmt(d)} = `, ...(vFirst ? [`${v} · `, qGap] : [qGap, ` · ${v}`]), " + ", rGap), divScratch(d, v)],
        `Wie oft passt ${v} ganz in ${fmt(d)}? Was bleibt übrig?`,
        `${fmt(d)} : ${v} = ${q} Rest ${r}, also ${fmt(d)} = ${q} · ${v} + ${r}`,
        [wl(`Gesucht ist, wie oft ${v} ganz in ${fmt(d)} passt: ${fmt(d)} : ${v}.`),
          wl(`Probiere: ${q} · ${v} = ${fmt(q * v)} passt noch, ${q + 1} · ${v} = ${fmt((q + 1) * v)} ist schon zu groß.`),
          wl(`Rest: ${fmt(d)} − ${fmt(q * v)} = ${r}. Er ist kleiner als ${v} – so muss es sein.`),
          wl(`Also: **${fmt(d)} = ${q} · ${v} + ${r}**.`)]),
        keyInstruction: "Setze für das erste Kästchen die größtmögliche Zahl ein. Ergänze dann den Rest.",
        hintRetry: divStartRetry(d, v) }],
    };
  }
  return schriftlDivRest(1, rng);
}

// schriftl-div-probe --------------------------------------------------------

function schriftlDivProbe(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  const compareWhy = (d: number) => ({ kind: "sw.div-probe-falsch", message: `Vergleiche das Ergebnis der Probe genau mit ${fmt(d)}.`,
    why: `Die Probe muss genau den Dividenden ${fmt(d)} ergeben – dann stimmt die Rechnung. Kommt etwas anderes heraus, ist sie falsch. Vergleiche Ziffer für Ziffer.` });
  for (let attempt = 0; attempt < 300; attempt++) {
    if (level === 1) {
      const v = randInt(rng, 3, 9);
      const q = plainNumber(rng, 3);
      const d = q * v;
      const correct = rng() < 0.5;
      const shownQ = correct ? q : q + pick(rng, [10, -10, 100, 1, -1]);
      if (shownQ <= 0) continue;
      return {
        intro: [text(`${name} hat gerechnet: ${fmt(d)} : ${v} = ${fmt(shownQ)}`)],
        steps: [
          { ...step("Mache die Probe: Multipliziere das Ergebnis mit dem Divisor.", [mulSchema(shownQ, v, { parts: "none", result: "gap", why: true })],
            `Rechne ${fmt(shownQ)} · ${v}. Vergleiche das Ergebnis dann mit ${fmt(d)}.`,
            `${fmt(shownQ)} · ${v} = ${fmt(shownQ * v)}`,
            mulOneWorked(shownQ, v, { intro: `Bei der Probe rechnest du rückwärts: Ergebnis mal Divisor, also ${fmt(shownQ)} · ${v}. Nimm jede Ziffer mit ${v} mal, von rechts nach links.`, result: `Die Probe ergibt **${fmt(shownQ * v)}**` })),
            hintRetry: `Beginne bei den Einern von ${fmt(shownQ)}: ${v} · ${dAt(shownQ, 0)} = ${v * dAt(shownQ, 0)}. Davon schreibst du die Einerziffer hin und nimmst den Übertrag mit.` },
          step(`Stimmt die Rechnung von ${name}?`, [optMistakes(yesNo(correct, "Ja, sie stimmt.", "Nein, sie ist falsch."), () => compareWhy(d))],
            `Vergleiche dein Ergebnis mit ${fmt(d)}. Stimmen beide überein?`,
            correct ? `Die Probe ergibt ${fmt(d)}.` : `Die Probe ergibt ${fmt(shownQ * v)} statt ${fmt(d)}. Richtig ist ${fmt(q)}.`,
            correct ? [wl(`Die Probe ergibt ${fmt(d)} – genau der Dividend.`), wl("Also: **Ja, die Rechnung stimmt.**")]
              : [wl(`Die Probe ergibt ${fmt(shownQ * v)}, der Dividend ist aber ${fmt(d)}.`), wl("Also: **Nein, die Rechnung ist falsch.**"), wl(`Richtig ist ${fmt(d)} : ${v} = ${fmt(q)}.`)]),
        ],
      };
    }
    if (level === 2) {
      const v = randInt(rng, 11, 29);
      const q = plainNumber(rng, pick(rng, [2, 3]));
      const r = randInt(rng, 1, v - 1);
      const d = q * v + r;
      const correct = rng() < 0.5;
      let [sq, sr] = [q, r];
      if (!correct) {
        if (rng() < 0.5) sq = q + pick(rng, [1, -1, 10]);
        else sr = r + pick(rng, [1, 2, -1]);
        if (sq <= 0 || sr <= 0 || sr >= v || (sq === q && sr === r)) continue;
      }
      const prod = sq * v;
      return {
        intro: [text(`${name} hat gerechnet: ${fmt(d)} : ${v} = ${fmt(sq)} Rest ${sr}`)],
        steps: [
          { ...step("Mache die Probe. Multipliziere zuerst das Ergebnis mit dem Divisor.", [mulSchema(sq, v, { parts: "gap", result: "gap", why: true })],
            `Rechne ${fmt(sq)} · ${v}. Den Rest ${sr} addierst du danach.`,
            mulPartsExplain(sq, v),
            mulPartsWorked(sq, v, { intro: `Bei der Probe rechnest du zuerst Ergebnis mal Divisor: ${fmt(sq)} · ${v}. Nimm ${fmt(sq)} mit jeder Ziffer von ${v} mal.` })),
            hintRetry: dAt(v, 0) === 0
              ? `Beginne mit der Zehnerziffer von ${fmt(v)}: ${fmt(sq)} · ${dAt(v, 1)} = ${fmt(sq * dAt(v, 1))}. Diese Zeile endet unter der Zehnerziffer; die Null am Ende hängst du an.`
              : `Beginne mit der Einerziffer von ${fmt(v)}: ${fmt(sq)} · ${dAt(v, 0)} = ${fmt(sq * dAt(v, 0))}. Diese Zeile endet unter der Einerziffer von ${fmt(v)}.` },
          { ...step("Addiere den Rest.", [text(`${fmt(prod)} + ${sr} = `, num(prod + sr, { mistakes: atLeast4([
            mw(prod, "Der Rest muss noch dazu.", "Bei einer Division mit Rest gilt: Ergebnis · Divisor + Rest = Dividend. Der Rest gehört bei der Probe also dazu.", "sw.div-rest-plus"),
            mw(prod - sr, "Den Rest addierst du, du ziehst ihn nicht ab.", "Der Rest ist übrig geblieben – bei der Probe kommt er wieder dazu: Ergebnis · Divisor + Rest.", "sw.div-rest-plus"),
            ...addWhole([prod, sr])], prod + sr, `Zähle den Rest schrittweise zu ${fmt(prod)} dazu.`) }))],
            `Addiere ${sr} zu ${fmt(prod)}. Warum gehört der Rest dazu?`,
            `${fmt(prod)} + ${sr} = ${fmt(prod + sr)}`,
            [wl("Bei einer Division mit Rest gilt: Ergebnis · Divisor + Rest = Dividend."), wl(`${fmt(prod)} + ${sr} = **${fmt(prod + sr)}**.`)]),
            hintRetry: dAt(prod, 0) + dAt(sr, 0) >= 10
              ? `Beginne bei den Einern: ${dAt(prod, 0)} + ${dAt(sr, 0)} = ${dAt(prod, 0) + dAt(sr, 0)}. Die Einerziffer schreibst du hin, die Zehnerziffer nimmst du als Übertrag mit.`
              : `Beginne bei den Einern: ${dAt(prod, 0)} + ${dAt(sr, 0)} = ${dAt(prod, 0) + dAt(sr, 0)}. Hier gibt es keinen Übertrag.` },
          step(`Stimmt die Rechnung von ${name}?`, [optMistakes(yesNo(correct, "Ja, sie stimmt.", "Nein, sie ist falsch."), () => compareWhy(d))],
            `Vergleiche dein Ergebnis mit ${fmt(d)}. Stimmen beide überein?`,
            correct ? `Die Probe ergibt ${fmt(d)}.` : `Die Probe ergibt ${fmt(prod + sr)} statt ${fmt(d)}. Richtig ist ${fmt(q)} Rest ${r}.`,
            correct ? [wl(`Die Probe ergibt ${fmt(d)} – genau der Dividend. Der Rest ${sr} ist auch kleiner als ${v}.`), wl("Also: **Ja, die Rechnung stimmt.**")]
              : [wl(`Die Probe ergibt ${fmt(prod + sr)}, der Dividend ist aber ${fmt(d)}.`), wl("Also: **Nein, die Rechnung ist falsch.**"), wl(`Richtig ist ${fmt(d)} : ${v} = ${fmt(q)} Rest ${r}.`)]),
        ],
      };
    }
    // Stufe 3: drei Rechnungen, falsche finden und berichtigen
    const wrongIdx = sample(rng, [0, 1, 2], pick(rng, [1, 1, 2]));
    const items: { d: number; v: number; q: number; r: number; sq: number; sr: number; why: string }[] = [];
    for (let k = 0; k < 3; k++) {
      const v = randInt(rng, 12, 48);
      const q = plainNumber(rng, pick(rng, [2, 3]));
      const r = randInt(rng, 1, v - 1);
      let [sq, sr, why] = [q, r, ""];
      if (wrongIdx.includes(k)) {
        const kind = pick(rng, ["rest", "quot", "restwert"]);
        if (kind === "rest" && q > 1) { sq = q - 1; sr = r + v; why = `der Rest ${sr} ist nicht kleiner als ${v}`; }
        else if (kind === "quot") { sq = q + pick(rng, [1, -1, 10]); why = "die Probe passt nicht"; }
        else { sr = r === v - 1 ? r - 1 : r + 1; why = "die Probe passt nicht"; }
        if (sq <= 0 || sr <= 0 || (sq === q && sr === r)) { sq = q + 1; why = "die Probe passt nicht"; }
      }
      items.push({ d: q * v + r, v, q, r, sq, sr, why });
    }
    const L = (k: number) => String.fromCharCode(97 + k);
    const labels = items.map((it, k) => `${L(k)})  ${fmt(it.d)} : ${it.v} = ${fmt(it.sq)} Rest ${it.sr}`);
    const sorted = [...wrongIdx].sort((x, y) => x - y);
    return {
      steps: [
        step("Welche Rechnungen sind falsch? Mache bei jeder die Probe.", [optMistakes(multiFixed(labels, wrongIdx), (_, k) => ({
          kind: "sw.div-probe-falsch", message: `Mache bei ${L(k)}) die Probe noch einmal.`,
          why: `Rechne bei ${L(k)}) Ergebnis · Divisor + Rest und vergleiche mit dem Dividenden. Prüfe außerdem, ob der Rest kleiner als der Divisor ist. Passt beides, ist die Rechnung richtig.` }), () => ({ kind: "ue.falsche-rechnung", message: "Es ist noch eine falsche Rechnung dabei.", why: "Mache bei jeder Rechnung die Probe: Ergebnis · Divisor + Rest muss den Dividenden ergeben, und der Rest muss kleiner als der Divisor sein." }))],
          `Nimm dir a) vor: ${fmt(items[0].sq)} · ${items[0].v} + ${items[0].sr}. Vergleiche mit ${fmt(items[0].d)}.`,
          items.map((it, k) => `${L(k)}) ${fmt(it.sq)} · ${it.v} + ${it.sr} = ${fmt(it.sq * it.v + it.sr)}${wrongIdx.includes(k) ? ` – falsch, ${it.why}` : " – stimmt"}`).join("; "),
          [wl("Probe: Ergebnis · Divisor + Rest muss den Dividenden ergeben. Außerdem muss der Rest kleiner als der Divisor sein."),
            ...items.map((it, k) => wl(`${L(k)}) ${fmt(it.sq)} · ${it.v} + ${it.sr} = ${fmt(it.sq * it.v + it.sr)}${it.sr >= it.v ? `, aber der Rest ${it.sr} ist nicht kleiner als ${it.v}` : it.sq * it.v + it.sr === it.d ? `, Rest ${it.sr} < ${it.v}` : ` statt ${fmt(it.d)}`} – ${wrongIdx.includes(k) ? "**falsch**" : "stimmt"}.`)),
            wl(`Falsch: **${sorted.map((k) => `${L(k)})`).join(" und ")}**.`)]),
        { ...step("Berichtige die falschen Rechnungen.",
          wrongIdx.sort((x, y) => x - y).map((k) => text(`${L(k)})  ${fmt(items[k].d)} : ${items[k].v} = `,
            num(items[k].q, { mistakes: atLeast4([mw(items[k].sq, "Das ist das falsche Ergebnis von oben.", "Rechne die Division neu. Prüfe dein Ergebnis mit der Probe: Ergebnis · Divisor + Rest = Dividend.", "sw.ergebnis-oben"),
              mw(items[k].q + 1, `${fmt(items[k].q + 1)} · ${items[k].v} ist schon größer als ${fmt(items[k].d)}.`, "Gesucht ist die größte Zahl, deren Produkt mit dem Divisor noch in den Dividenden passt.", "sw.div-zu-gross"),
              mw(items[k].q - 1, "Da passt der Divisor noch einmal hinein.", "Mit dieser Zahl bliebe ein Rest, der nicht kleiner als der Divisor ist.", "sw.div-zu-klein"),
              ...divWhole(items[k].d - items[k].r, items[k].v).filter((m) => m.value !== (items[k].d - items[k].r) * items[k].v)], items[k].q, "Ergebnis · Divisor + Rest muss den Dividenden ergeben.") }),
            " Rest ", num(items[k].r, { mistakes: [
              mw(items[k].r + items[k].v, `Der Rest muss kleiner als ${items[k].v} sein.`, `Ist der Rest ${items[k].v} oder größer, passt der Divisor noch einmal hinein.`, "sw.div-rest-zu-gross"),
              ...(items[k].sr !== items[k].r ? [mw(items[k].sr, "Das ist der falsche Rest von oben.", "Rechne den Rest neu: Dividend minus Ergebnis · Divisor.", "sw.ergebnis-oben")] : []),
              mw(items[k].v - items[k].r, "Der Rest ist das, was übrig bleibt – nicht das, was noch fehlt.", "Der Rest ist der Unterschied zwischen dem Dividenden und dem Produkt aus Ergebnis und Divisor.", "sw.div-rest-uebrig")] }))),
          `Dividiere ${fmt(items[wrongIdx[0]].d)} : ${items[wrongIdx[0]].v} neu. Der Rest muss kleiner als ${items[wrongIdx[0]].v} sein.`,
          wrongIdx.map((k) => `${fmt(items[k].d)} : ${items[k].v} = ${fmt(items[k].q)} Rest ${items[k].r}`).join("; "),
          [wl("Dividiere jede falsche Aufgabe neu und prüfe mit der Probe."),
            ...sorted.map((k) => wl(`${L(k)}) ${fmt(items[k].d)} : ${items[k].v} = **${fmt(items[k].q)} Rest ${items[k].r}**, denn ${fmt(items[k].q)} · ${items[k].v} = ${fmt(items[k].q * items[k].v)} und ${fmt(items[k].q * items[k].v)} + ${items[k].r} = ${fmt(items[k].d)}.`))]),
          hintRetry: divStartRetry(items[sorted[0]].d, items[sorted[0]].v) },
      ],
    };
  }
  return schriftlDivProbe(1, rng);
}

// schriftl-div-nullen --------------------------------------------------------

function schriftlDivNullen(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 400; attempt++) {
    if (level === 2) {
      const v = randInt(rng, 3, 9);
      const ds = [randInt(rng, 1, 9), 0, randInt(rng, 1, 9)];
      if (rng() < 0.5) ds.push(randInt(rng, 1, 9));
      if (rng() < 0.3 && ds.length === 4) ds[2] = 0;
      const q = Number(ds.join(""));
      const d = q * v;
      return {
        steps: [{ ...divGridStep(divBuildInstruction(level, { extra: " Achte auf die Null im Ergebnis." }), "Dividiere schriftlich. Achte auf die Null im Ergebnis.",
          divBuild(d, v, { guided: false }, { quotient: "gap", lines: "gap", why: true, kurz: kurzLines(level) }),
          `Bei ${fmt(d)} : ${v}: Was schreibst du ins Ergebnis, wenn ${v} einmal nicht hineinpasst?`,
          divExplain(d, v),
          divWorked(d, v, { intro: `Dividiere wie gewohnt von links. Achtung: Passt ${v} nach dem Herunterholen einmal nicht hinein, schreibst du eine 0 ins Ergebnis und holst die nächste Ziffer herunter.` })),
          hintRetry: divStartRetry(d, v) }],
      };
    }
    // Stufe 1 und 3: gleich viele Nullen am Ende streichen
    const z = level === 1 ? randInt(rng, 1, 2) : randInt(rng, 1, 3);
    const v0 = level === 1 ? randInt(rng, 2, 9) : randInt(rng, 2, 9);
    let q: number;
    if (level === 1) q = randInt(rng, 12, 380);
    else { const ds = [randInt(rng, 1, 9), 0, randInt(rng, 1, 9)]; if (rng() < 0.4) ds.push(randInt(rng, 1, 9)); q = Number(ds.join("")); }
    if (q % 10 === 0) continue;
    const extra = level === 1 && rng() < 0.4 ? 1 : 0; // Dividend hat mehr Nullen als der Divisor
    const d0 = q * v0 * 10 ** extra;
    const d = d0 * 10 ** z;
    const v = v0 * 10 ** z;
    if (d >= 10_000_000) continue;
    const zd = trailingZeros(d);
    const strike = Math.min(zd, trailingZeros(v));
    const dS = d / 10 ** strike;
    const vS = v / 10 ** strike;
    const result = dS / vS;
    const nullen = (n: number) => (n === 1 ? "eine Null" : `${n} Nullen`);
    const STRIKE = `Beim Dividieren darfst du am Ende von Dividend und Divisor gleich viele Nullen streichen – so viele, wie der Divisor hat. Das Ergebnis bleibt dabei gleich.`;
    const qMistakes = [
      ...(String(result).replace(/0/g, "") !== String(result) ? [mw(Number(String(result).replace(/0/g, "")), "Da fehlt eine 0 im Ergebnis. Mache einen Überschlag.",
        `Passt ${fmt(vS)} nach dem Herunterholen einer Ziffer nicht hinein, kommt eine 0 ins Ergebnis. Für jede heruntergeholte Ziffer steht genau eine Ziffer im Ergebnis – ein Überschlag zeigt, wie viele Stellen das Ergebnis haben muss.`, "sw.div-null-ergebnis")] : []),
      ...divWhole(dS, vS).filter((m) => m.value !== Number(String(result).replace(/0/g, "")) && m.value !== dS * vS),
      mw(result * 10, "Da ist eine Null zu viel.", `Mache einen Überschlag: ${niceDivEst(dS, vS).text}. Wie viele Stellen muss das Ergebnis haben?`, "sw.div-null-zu-viel"),
      mw(dS * vS, "Hier wird dividiert, nicht multipliziert.", "Die Nullen sind gestrichen – jetzt teilst du die übrigen Zahlen.", "op.geteilt-mal"),
    ];
    return {
      intro: [text(`Berechne ${fmt(d)} : ${fmt(v)}.`)],
      steps: [
        { ...step("Streiche so viele Nullen am Ende wie möglich – bei beiden Zahlen gleich viele.",
          [text(`${fmt(d)} : ${fmt(v)} = `, num(dS, { mistakes: [
            mw(d / 10 ** zd, "Du darfst beim Dividenden nur so viele Nullen streichen wie beim Divisor.", `${fmt(d)} hat ${nullen(zd)} am Ende, ${fmt(v)} nur ${nullen(trailingZeros(v))}. ${STRIKE}`, "sw.div-nullen-streichen"),
            ...(strike > 1 ? [mw(d / 10, "Da kannst du noch mehr Nullen streichen.", STRIKE, "sw.div-nullen-streichen")] : []),
            mw(d, "Streiche die Nullen am Ende.", STRIKE, "sw.div-nullen-streichen")] }), " : ", num(vS, { mistakes: [
            ...(strike > 1 ? [mw(v / 10, "Da kannst du noch mehr Nullen streichen.", STRIKE, "sw.div-nullen-streichen")] : []),
            mw(v, "Streiche auch beim Divisor die Nullen.", STRIKE, "sw.div-nullen-streichen")] }))],
          `Wie viele Nullen haben ${fmt(d)} und ${fmt(v)} am Ende?`,
          `${strike} Null${strike > 1 ? "en" : ""} streichen: ${fmt(dS)} : ${fmt(vS)}`,
          [wl(`${fmt(d)} hat ${nullen(zd)} am Ende, ${fmt(v)} hat ${nullen(trailingZeros(v))}.`),
            wl(`Du darfst bei beiden gleich viele streichen, also ${nullen(strike)}. Es bleibt **${fmt(dS)} : ${fmt(vS)}**.`),
            wl("Das Ergebnis ändert sich dabei nicht: Beide Zahlen werden durch dieselbe Zahl geteilt.")]),
          hintRetry: `Zähle die Nullen am Ende: ${fmt(d)} hat ${nullen(zd)}, ${fmt(v)} hat ${nullen(trailingZeros(v))}. Streiche bei beiden so viele wie beim Divisor.` },
        // Aufbau-Gitter statt Ergebnisfeld: die Division der gekürzten Zahlen wird schriftlich gerechnet (Fingerabdruck: das frühere Ergebnisfeld)
        { ...divGridStep(divBuildInstruction(level, { lead: "Berechne jetzt. Dividiere schriftlich." }), "Berechne jetzt.",
          divBuild(dS, vS, { guided: level === 1 }, text(`${fmt(dS)} : ${fmt(vS)} = `, num(result, { mistakes: level === 3 ? qMistakes : atLeast4(qMistakes, result, `Ergebnis · ${fmt(vS)} muss ${fmt(dS)} ergeben.`) }))),
          (level === 3 ? `Dividiere ${fmt(dS)} : ${fmt(vS)} schriftlich. Was schreibst du ins Ergebnis, wenn ${fmt(vS)} nicht hineinpasst?` : `Dividiere ${fmt(dS)} : ${fmt(vS)}. Rechne im Kopf oder schriftlich.`),
          level === 3 ? divExplain(dS, vS) : `${fmt(dS)} : ${fmt(vS)} = ${fmt(result)}`,
          divWorked(dS, vS, { result: `Ergebnis: **${fmt(result)}** – und das ist auch das Ergebnis von ${fmt(d)} : ${fmt(v)}.` })),
          hintRetry: divStartRetry(dS, vS, { product: level !== 1 }) },
      ],
    };
  }
  return schriftlDivNullen(2, rng);
}

// schriftl-div-fehler --------------------------------------------------------

/**
 * Fehlerart „falsch subtrahiert“ auf das Verfahren abgebildet: In der Kurzform gibt es keine geschriebene Subtraktion,
 * dort ist es ein falsch (im Kopf) ergänzter Rest.
 */
const subWrong = () => byMethod<"div", { text: string; kind: string; message: string; short: string }>("div", {
  lang: { text: "Es wurde falsch subtrahiert.", kind: "sw.div-subtraktion", message: "Rechne die Subtraktionen nach – stimmen sie?", short: "Beim Subtrahieren stimmt etwas nicht." },
  kurz: { text: "Ein Rest wurde falsch ausgerechnet.", kind: KURZ_KIND.restFalsch as string, message: "Rechne die Reste nach – stimmen sie?", short: "Ein Rest stimmt nicht." },
});

function schriftlDivFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  for (let attempt = 0; attempt < 300; attempt++) {
    if (level === 1) {
      const items = [0, 1, 2].map(() => { const v = randInt(rng, 3, 9); const q = plainNumber(rng, pick(rng, [2, 3])); return { d: q * v, v, q }; });
      const w = randInt(rng, 0, 2);
      const q = items[w].q;
      const wrongQ = pick(rng, [q * 10 + randInt(rng, 1, 9), Number(String(q).split("").reverse().join("")) * 10 + randInt(rng, 1, 9), Math.floor(q / 10)]);
      if (wrongQ <= 0 || Math.abs(wrongQ - q) < q * 0.5) continue;
      const lines = items.map((it, k) => `${String.fromCharCode(97 + k)})  ${fmt(it.d)} : ${it.v} = ${fmt(k === w ? wrongQ : it.q)}`);
      const est = (it: { d: number; v: number }) => niceDivEst(it.d, it.v).text;
      return {
        steps: [
          step("Eine Rechnung kann nicht stimmen. Welche? Entscheide mit einem Überschlag.", [optMistakes({ t: "choice", options: lines, answer: [w] }, (_, k) => ({
            kind: "ue.gewohnt", message: `Mache für ${String.fromCharCode(97 + k)}) einen Überschlag.`,
            why: `Suche bei ${String.fromCharCode(97 + k)}) eine Zahl in der Nähe des Dividenden, die sich im Kopf glatt durch ${items[k].v} teilen lässt, und rechne den Überschlag aus. Liegt das angegebene Ergebnis in der Nähe, kannst du es ohne genaues Rechnen nicht als falsch erkennen.` }))],
            `Überschlage a) ${fmt(items[0].d)} : ${items[0].v}. Wie groß muss das Ergebnis ungefähr sein?`,
            `${lines[w].slice(4)}: Überschlag ${est(items[w])} – das passt nicht zu ${fmt(wrongQ)}.`,
            [wl("Suche bei jeder Aufgabe eine Zahl in der Nähe des Dividenden, die sich im Kopf glatt teilen lässt, und rechne den Überschlag aus."),
              ...items.map((it, k) => wl(`${String.fromCharCode(97 + k)}) ${est(it)} – angegeben ist ${fmt(k === w ? wrongQ : it.q)}: ${k === w ? "**passt nicht**" : "passt"}.`)),
              wl(`Nicht stimmen kann **${String.fromCharCode(97 + w)})**.`)]),
          { ...step("Wie lautet das richtige Ergebnis?", [text(`${fmt(items[w].d)} : ${items[w].v} = `, num(q, { mistakes: atLeast4([mw(wrongQ, "Das ist das falsche Ergebnis von oben.", "Rechne die Division neu, Schritt für Schritt von links. Prüfe dein Ergebnis mit einem Überschlag.", "sw.ergebnis-oben"),
            ...divWhole(items[w].d, items[w].v)], q, `Ergebnis · ${items[w].v} muss ${fmt(items[w].d)} ergeben.`) }))],
            `Wie oft passt ${items[w].v} in den Anfang von ${fmt(items[w].d)}? Prüfe dann mit ${items[w].v} · Ziffer.`, divExplain(items[w].d, items[w].v),
            divWorked(items[w].d, items[w].v)),
            hintRetry: divStartRetry(items[w].d, items[w].v) },
        ],
      };
    }
    if (level === 2 && pick(rng, ["null", "rest", "sub"] as const) !== "null") {
      // zwei weitere Fehlerarten neben der fehlenden 0: Rest zu groß, falsch subtrahiert (Rest passt nicht zur Probe)
      const tooBig = chance(rng, 0.5);
      const v = randInt(rng, 3, 9);
      const q = plainNumber(rng, pick(rng, [2, 3]));
      const r = randInt(rng, 1, v - 1);
      const d = q * v + r;
      const [sq, sr] = tooBig ? [q - 1, r + v] : [q, r + 1 < v ? r + 1 : r - 1];
      if (sq <= 0 || sr === r || sr < 0) continue;
      const probe = `${fmt(sq)} · ${v} + ${sr} = ${fmt(sq * v + sr)}`;
      const METHOD = `Prüfe die Rechnung von ${name} mit der Probe: Ergebnis · Divisor + Rest muss den Dividenden ${fmt(d)} ergeben, und der Rest muss kleiner als ${v} sein.`;
      const sub = subWrong();
      const right = tooBig ? "Der Rest ist zu groß." : sub.text;
      // Kurzform: die Rechnung im Schema zeigen (nur die Restzeilen; der letzte Rest ist der falsche). Endet der Quotient auf 0,
      // steht der letzte Rest nicht in einer eigenen Zeile – dann bleibt es beim Text.
      const kurzShow = useMethod("div") === "kurz" && q % 10 !== 0;
      return {
        intro: [text(`${name} hat ${fmt(d)} : ${v} gerechnet und ${fmt(sq)} Rest ${sr} herausbekommen.`),
          ...(kurzShow ? [divSchema(d, v, { quotient: { wrong: sq }, lines: "show", rest: "show", kurzLastRest: sr })] : [])],
        steps: [
          step(`Was hat ${name} falsch gemacht?`, [mixedChoice(rng, right, [
            ...(tooBig ? [] : [{ text: "Der Rest ist zu groß.", kind: "sw.div-rest-zu-gross", message: "Vergleiche den Rest mit dem Divisor.", why: METHOD }]),
            ...(tooBig ? [{ text: sub.text, kind: sub.kind, message: sub.message, why: METHOD }] : []),
            { text: "Im Ergebnis fehlt eine 0.", kind: "sw.div-null-ergebnis", message: "Vergleiche die Stellenzahl des Ergebnisses mit einem Überschlag.", why: METHOD },
          ])],
            `Rechne die Probe ${fmt(sq)} · ${v} + ${sr} und vergleiche mit ${fmt(d)}. Vergleiche auch den Rest ${sr} mit ${v}.`,
            tooBig ? `Der Rest ${sr} ist nicht kleiner als ${v}: Der Divisor passt noch einmal hinein.` : `${probe} passt nicht zu ${fmt(d)}: ${sub.short}`,
            [wl(`Probe: ${probe}${tooBig ? "" : ` – aber der Dividend ist ${fmt(d)}`}.`),
              wl(tooBig ? `Der Rest ${sr} ist nicht kleiner als ${v}. Dann passt ${v} noch einmal in den Rest, das Ergebnis wäre eine Einheit größer.` : `Der Rest ${sr} ist kleiner als ${v}, aber die Probe geht nicht auf. ${sub.text}`),
              wl(`Der Fehler: **${right}**`)]),
          { ...step("Wie lautet das richtige Ergebnis?", [text(`${fmt(d)} : ${v} = `, num(q, { mistakes: atLeast4([mw(sq, "Das ist das falsche Ergebnis von oben.", "Rechne die Division neu, Schritt für Schritt von links, und prüfe mit der Probe.", "sw.ergebnis-oben"),
            mw(q - 1, "Da passt der Divisor noch einmal hinein.", "Mit dieser Zahl bliebe ein Rest, der nicht kleiner als der Divisor ist.", "sw.div-zu-klein"),
            ...divWhole(d - r, v).filter((m) => m.value !== sq && m.value !== (d - r) * v)], q, `Ergebnis · ${v} + Rest muss ${fmt(d)} ergeben.`) }), " Rest ", num(r, { mistakes: [
            mw(sr, "Das ist der falsche Rest von oben.", "Rechne den Rest neu: Dividend minus Ergebnis · Divisor.", "sw.ergebnis-oben"),
            ...(r + v !== sr ? [mw(r + v, `Der Rest muss kleiner als ${v} sein.`, `Ist der Rest ${v} oder größer, passt der Divisor noch einmal hinein.`, "sw.div-rest-zu-gross")] : [])] }))],
            `Wie oft passt ${v} in den Anfang von ${fmt(d)}? Prüfe dann mit ${v} · Ziffer.`, divExplain(d, v), divWorked(d, v)),
            hintRetry: divStartRetry(d, v) },
        ],
      };
    }
    if (level === 2) {
      const v = randInt(rng, 3, 9);
      const ds = [randInt(rng, 1, 9), 0, randInt(rng, 1, 9)];
      if (rng() < 0.4) ds.splice(randInt(rng, 1, 2), 0, randInt(rng, 1, 9));
      const q = Number(ds.join(""));
      const d = q * v;
      const wrongQ = Number(String(q).replace("0", ""));
      const est2 = niceDivEst(d, v);
      const METHOD = `Mache zuerst einen Überschlag, der im Kopf aufgeht: ${fmt(est2.n)} : ${v}. Wie viele Stellen muss das Ergebnis haben? Vergleiche dann mit dem Ergebnis von ${name}.`;
      return {
        intro: [text(`${name} hat ${fmt(d)} : ${v} schriftlich gerechnet:`), divSchema(d, v, { quotient: { wrong: wrongQ }, lines: "show" })],
        steps: [
          step(`Was hat ${name} falsch gemacht?`, [mixedChoice(rng, "Im Ergebnis fehlt eine 0.", [
            { text: "Der Rest ist zu groß.", kind: "sw.div-rest-zu-gross", message: "Schau nach, was am Ende übrig bleibt.", why: METHOD },
            { text: subWrong().text, kind: subWrong().kind, message: subWrong().message, why: METHOD },
          ])],
            byMethod<"div", string>("div", { lang: `Überschlage ${fmt(d)} : ${v}. Prüfe dann die Subtraktionen und den Rest.`, kurz: `Überschlage ${fmt(d)} : ${v}. Prüfe dann die Reste.` }),
            `Nach dem Herunterholen passt ${v} einmal nicht hinein. Dann muss eine 0 ins Ergebnis.`,
            [wl(`Überschlag: ${est2.text}. Das Ergebnis muss also ${lenOf(q)} Stellen haben – ${name} hat nur ${lenOf(wrongQ)}.`),
              wl(`Nach einem Herunterholen passt ${v} einmal nicht hinein. Dann gehört eine 0 ins Ergebnis – die hat ${name} vergessen.`),
              wl("Der Fehler: **Im Ergebnis fehlt eine 0.**")]),
          { ...step("Wie lautet das richtige Ergebnis?", [text(`${fmt(d)} : ${v} = `, num(q, { mistakes: atLeast4([mw(wrongQ, "Da fehlt noch die 0.", "Für jede heruntergeholte Ziffer kommt genau eine Ziffer ins Ergebnis – auch wenn der Divisor nicht hineinpasst. Dann ist es eine 0.", "sw.div-null-ergebnis"),
            mw(q * 10, "Da ist eine 0 zu viel.", "Für jede heruntergeholte Ziffer kommt genau eine Ziffer ins Ergebnis – nicht mehr. Ein Überschlag zeigt, wie viele Stellen es sein müssen.", "sw.div-null-zu-viel"),
            ...divWhole(d, v).filter((m) => m.value !== wrongQ)], q, `Ergebnis · ${v} muss ${fmt(d)} ergeben.`) }))],
            "Für jede heruntergeholte Ziffer steht eine Ziffer im Ergebnis.",
            divExplain(d, v),
            divWorked(d, v)),
            hintRetry: divStartRetry(d, v) },
        ],
      };
    }
    // Stufe 3: vier Rechnungen mit verschiedenen Fehlern
    const kinds = shuffle(rng, [...sample(rng, ["null", "rest", "ziffer"], 2), "ok", "ok"]);
    const items = kinds.map((kind) => {
      const v = randInt(rng, 3, 9);
      let q: number;
      if (kind === "null") { const ds = [randInt(rng, 1, 9), 0, randInt(rng, 1, 9)]; q = Number(ds.join("")); }
      else q = plainNumber(rng, 3);
      const r = kind === "null" ? 0 : randInt(rng, 0, v - 1);
      const d = q * v + r;
      let [sq, sr] = [q, r];
      if (kind === "null") sq = Number(String(q).replace("0", ""));
      if (kind === "rest") { sq = q - 1; sr = r + v; }
      if (kind === "ziffer") sq = q + pick(rng, [10, -10, 1]);
      return { kind, d, v, q, r, sq, sr };
    });
    const wrongIdx = items.map((it, k) => (it.kind !== "ok" ? k : -1)).filter((k) => k >= 0);
    const show = (q: number, r: number) => (r ? `${fmt(q)} Rest ${r}` : fmt(q));
    const labels = items.map((it, k) => `${String.fromCharCode(97 + k)})  ${fmt(it.d)} : ${it.v} = ${show(it.sq, it.sr)}`);
    const why = { null: "0 im Ergebnis fehlt", rest: "Rest zu groß", ziffer: "Probe passt nicht", ok: "" } as Record<string, string>;
    const L = (k: number) => String.fromCharCode(97 + k);
    const check = (it: (typeof items)[number]) => `${fmt(it.sq)} · ${it.v}${it.sr ? ` + ${it.sr}` : ""} = ${fmt(it.sq * it.v + it.sr)}`;
    return {
      steps: [
        step("Welche Rechnungen sind falsch? Wähle alle aus.", [optMistakes(multiFixed(labels, wrongIdx), (_, k) => ({
          kind: "sw.div-probe-falsch", message: `Prüfe ${L(k)}) noch einmal mit der Probe.`,
          why: `Prüfe bei ${L(k)}) drei Dinge: Passt ein Überschlag? Ist der Rest kleiner als der Divisor? Ergibt Ergebnis · Divisor + Rest den Dividenden? Stimmt alles, ist die Rechnung richtig.` }), () => ({ kind: "ue.falsche-rechnung", message: "Es ist noch eine falsche Rechnung dabei.", why: "Prüfe jede Rechnung: Passt ein Überschlag? Ist der Rest kleiner als der Divisor? Ergibt die Probe den Dividenden?" }))],
          `Nimm a) ${fmt(items[0].d)} : ${items[0].v}. Prüfe Überschlag, Rest und Probe.`,
          items.map((it, k) => `${L(k)}) ${it.kind === "ok" ? "stimmt" : `falsch (${why[it.kind]})`}`).join("; "),
          [wl("Prüfe jede Rechnung: Ist der Rest kleiner als der Divisor? Ergibt die Probe Ergebnis · Divisor + Rest den Dividenden?"),
            ...items.map((it, k) => wl(`${L(k)}) Probe: ${check(it)}${it.kind === "rest" ? `, aber der Rest ${it.sr} ist nicht kleiner als ${it.v}` : it.sq * it.v + it.sr !== it.d ? ` statt ${fmt(it.d)}` : ""} – ${it.kind === "ok" ? "stimmt" : `**falsch** (${why[it.kind]})`}.`))]),
        { ...step("Berichtige die falschen Rechnungen.",
          wrongIdx.map((k) => text(`${L(k)})  ${fmt(items[k].d)} : ${items[k].v} = `, num(items[k].q, { mistakes: [
            mw(items[k].sq, "Das ist das falsche Ergebnis von oben.", "Rechne die Division neu, Schritt für Schritt von links, und prüfe mit der Probe.", "sw.ergebnis-oben"),
            ...divWhole(items[k].d - items[k].r, items[k].v).filter((m) => m.value !== items[k].sq && m.value !== (items[k].d - items[k].r) * items[k].v),
            mw(items[k].q - 1, "Da passt der Divisor noch einmal hinein.", "Mit dieser Zahl bliebe ein Rest, der nicht kleiner als der Divisor ist.", "sw.div-zu-klein")] }),
            " Rest ", num(items[k].r, { mistakes: [
              ...(items[k].r + items[k].v !== items[k].r ? [mw(items[k].r + items[k].v, `Der Rest muss kleiner als ${items[k].v} sein.`, `Ist der Rest ${items[k].v} oder größer, passt der Divisor noch einmal hinein.`, "sw.div-rest-zu-gross")] : []),
              ...(items[k].sr !== items[k].r ? [mw(items[k].sr, "Das ist der falsche Rest von oben.", "Rechne den Rest neu: Dividend minus Ergebnis · Divisor.", "sw.ergebnis-oben")] : [])] }))),
          `Rechne ${fmt(items[wrongIdx[0]].d)} : ${items[wrongIdx[0]].v} neu. Was trägst du beim Rest ein, wenn nichts übrig bleibt?`,
          wrongIdx.map((k) => `${fmt(items[k].d)} : ${items[k].v} = ${fmt(items[k].q)} Rest ${items[k].r}`).join("; "),
          [wl("Dividiere jede falsche Aufgabe neu und prüfe mit der Probe. Gibt es keinen Rest, schreibst du Rest 0."),
            ...wrongIdx.map((k) => wl(`${L(k)}) ${fmt(items[k].d)} : ${items[k].v} = **${fmt(items[k].q)} Rest ${items[k].r}**, denn ${fmt(items[k].q)} · ${items[k].v}${items[k].r ? ` + ${items[k].r}` : ""} = ${fmt(items[k].d)}.`))]),
          hintRetry: divStartRetry(items[wrongIdx[0]].d, items[wrongIdx[0]].v) },
      ],
    };
  }
  return schriftlDivFehler(1, rng);
}

// schriftl-div-zahlenraetsel --------------------------------------------------------

function schriftlDivZahlenraetsel(level: Level, rng: Rng): Draft {
  const f = level === 1 ? randInt(rng, 3, 9) : randInt(rng, 12, 48);
  const x = level === 1 ? randInt(rng, 12, 99) : randInt(rng, 13, level === 2 ? 99 : 250);
  const m = f * x;
  const UMKEHR = "Die gesuchte Zahl wurde malgenommen. Das machst du mit der Umkehraufgabe rückgängig: Teile das Ergebnis durch die Zahl, mit der malgenommen wurde.";
  const wrongMul = mw(m * f, "Du hast multipliziert. Gesucht ist die Zahl, die mal " + f + " das Ergebnis gibt.", UMKEHR, "sw.div-zahlenraetsel");
  const xMistakes = (extra: Mistake[] = []) => atLeast4([wrongMul, ...extra,
    mw(m - f, "Hier wird geteilt, nicht subtrahiert.", UMKEHR, "op.geteilt-minus"),
    ...divWhole(m, f).filter((mm) => mm.value !== m * f)], x, `Deine Zahl · ${f} muss ${fmt(m)} ergeben.`);
  const divLines = (intro: string) => [wl(intro), ...divWorked(m, f, { intro: null, result: `${fmt(m)} : ${f} = **${fmt(x)}**. Probe: ${fmt(x)} · ${f} = ${fmt(m)}` })];
  if (level < 3) {
    const forms = [
      `Das ${f}-Fache einer Zahl ist ${fmt(m)}.`,
      `${fmt(m)} ist das ${f}-Fache der gesuchten Zahl.`,
      `Ich denke mir eine Zahl und multipliziere sie mit ${f}. Ich erhalte ${fmt(m)}.`,
      `Wenn du die gesuchte Zahl mit ${f} multiplizierst, kommt ${fmt(m)} heraus.`,
    ];
    return {
      intro: [text(pick(rng, forms))],
      steps: [{ ...step("Wie heißt die gesuchte Zahl?", [text("Die Zahl heißt ", num(x, { mistakes: xMistakes() }), ".")],
        `Welche Rechnung macht „mal ${f}“ rückgängig?`,
        `${fmt(m)} : ${f} = ${x}; Probe: ${x} · ${f} = ${fmt(m)}`,
        divLines(`Gesucht ist die Zahl, die mal ${f} das Ergebnis ${fmt(m)} gibt. Die Umkehraufgabe heißt: ${fmt(m)} : ${f}.`)),
        hintRetry: divStartRetry(m, f) }],
    };
  }
  const addCase = rng() < 0.5;
  const k = randInt(rng, 12, 480);
  const total = addCase ? m + k : m + k;
  const [start, sentence] = addCase
    ? [total, `Wenn ich zum ${f}-Fachen meiner Zahl ${fmt(k)} addiere, erhalte ich ${fmt(total)}.`]
    : [total, `Wenn du von ${fmt(total)} die Zahl ${fmt(k)} subtrahierst, erhältst du das ${f}-Fache der gesuchten Zahl.`];
  return {
    intro: [text(sentence)],
    steps: [
      { ...step(`Wie groß ist das ${f}-Fache der Zahl?`, [text(`${fmt(start)} − ${fmt(k)} = `, num(m, { mistakes: atLeast4([
        mw(start + k, "Hier musst du subtrahieren.", addCase ? `Zum ${f}-Fachen wurde ${fmt(k)} addiert. Das machst du rückgängig, indem du ${fmt(k)} wieder abziehst.` : `Laut Aufgabe wird ${fmt(k)} von ${fmt(total)} subtrahiert.`, "sw.div-zahlenraetsel"),
        ...subWhole(start, k).filter((mm) => mm.value !== start + k)], m, `Dein Ergebnis + ${fmt(k)} muss ${fmt(start)} ergeben.`) }))],
        `Ziehe ${fmt(k)} von ${fmt(total)} ab. Was bleibt für das ${f}-Fache?`,
        `${fmt(start)} − ${fmt(k)} = ${fmt(m)}`,
        [wl(addCase ? `Zum ${f}-Fachen wurde ${fmt(k)} addiert. Rückgängig machst du das mit einer Subtraktion: ${fmt(start)} − ${fmt(k)}.` : `Die Aufgabe sagt es direkt: ${fmt(total)} − ${fmt(k)} ist das ${f}-Fache.`),
          ...subWorked(start, [k], { intro: null, result: `Das ${f}-Fache der Zahl ist **${fmt(m)}**` })]),
        hintRetry: subStartRetry(start, k) },
      { ...step("Wie heißt die gesuchte Zahl?", [text("Die Zahl heißt ", num(x, { mistakes: xMistakes([mw(Math.floor(start / f), "Teile das Ergebnis von eben, nicht die Startzahl.", "Du teilst das Vielfache der gesuchten Zahl – also das Ergebnis aus dem ersten Schritt, nicht die Startzahl aus der Aufgabe.", "sw.zahlenraetsel-zwischen")]) }), ".")],
        `Teile durch ${f}.`,
        `${fmt(m)} : ${f} = ${x}`,
        divLines(`${fmt(m)} ist das ${f}-Fache der gesuchten Zahl. Also teilst du durch ${f}: ${fmt(m)} : ${f}.`)),
        hintRetry: divStartRetry(m, f) },
    ],
  };
}

// schriftl-div-rest-deuten --------------------------------------------------------

const ROUND_UP_WHY = "Auch für den Rest braucht man noch einen Platz – also aufrunden.";
const ROUND_DOWN_WHY = "Der Rest reicht nicht für ein weiteres Ganzes – also abrunden.";

interface RestCtx { key: string; up: boolean; make: (rng: Rng) => { intro: string; total: number; per: number; question: string; unit: string } }

const WEEK_CONTEXTS: RestCtx[] = [
  { key: "jahr", up: false, make: (rng) => { const t = pick(rng, [365, 366]); return { intro: t === 365 ? "Ein Jahr hat 365 Tage." : "Ein Schaltjahr hat 366 Tage.", total: t, per: 7, question: "Wie viele ganze Wochen sind das?", unit: "Wochen" }; } },
  { key: "ferien", up: false, make: (rng) => { const t = randInt(rng, 40, 46); return { intro: `Die Sommerferien dauern mit Wochenenden ${t} Tage.`, total: t, per: 7, question: "Wie viele ganze Wochen sind das?", unit: "Wochen" }; } },
  { key: "geburtstag", up: false, make: (rng) => { const t = randInt(rng, 60, 330); return { intro: `Bis zu Idas Geburtstag sind es noch ${t} Tage.`, total: t, per: 7, question: "Wie viele ganze Wochen muss sie noch warten?", unit: "Wochen" }; } },
  { key: "hamster", up: false, make: (rng) => { const t = randInt(rng, 700, 1000); return { intro: `Ein Goldhamster wird etwa ${t} Tage alt.`, total: t, per: 7, question: "Wie viele ganze Wochen sind das?", unit: "Wochen" }; } },
  { key: "tomate", up: false, make: (rng) => { const t = randInt(rng, 55, 95); return { intro: `Eine Tomatenpflanze braucht vom Säen bis zur ersten reifen Tomate etwa ${t} Tage.`, total: t, per: 7, question: "Wie viele ganze Wochen sind das?", unit: "Wochen" }; } },
  { key: "film", up: false, make: (rng) => { const t = randInt(rng, 130, 590); return { intro: `Paul hat im Monat ${t} Minuten Hörbücher gehört.`, total: t, per: 60, question: "Wie viele ganze Stunden sind das?", unit: "Stunden" }; } },
  { key: "schule", up: false, make: (rng) => { const t = randInt(rng, 38, 190); return { intro: `Bis zu den Ferien sind es noch ${t} Tage.`, total: t, per: 7, question: "Wie viele ganze Wochen sind das?", unit: "Wochen" }; } },
];

const VEHICLE_CONTEXTS: RestCtx[] = [
  { key: "bus", up: true, make: (rng) => { const per = pick(rng, [45, 50, 52]); return { intro: `${randInt(rng, 130, 380)} Kinder fahren zum Sportfest. Ein Bus hat ${per} Plätze.`, total: 0, per, question: "Wie viele Busse werden gebraucht?", unit: "Busse" }; } },
  { key: "kanu", up: true, make: (rng) => { const per = pick(rng, [3, 4]); return { intro: `${randInt(rng, 25, 62)} Kinder machen eine Kanutour auf der Aller. In ein Kanu passen ${per} Kinder.`, total: 0, per, question: "Wie viele Kanus werden gebraucht?", unit: "Kanus" }; } },
  { key: "gondel", up: true, make: (rng) => { const per = pick(rng, [6, 8]); return { intro: `${randInt(rng, 40, 99)} Kinder wollen mit der Seilbahn im Harz fahren. In eine Gondel passen ${per} Personen.`, total: 0, per, question: "Wie viele Gondeln werden mindestens gebraucht?", unit: "Gondeln" }; } },
  { key: "tische", up: true, make: (rng) => { const per = pick(rng, [6, 8]); return { intro: `Zum Schulfest kommen ${randInt(rng, 70, 190)} Gäste. An einen Tisch passen ${per} Personen.`, total: 0, per, question: "Wie viele Tische werden gebraucht?", unit: "Tische" }; } },
  { key: "kisten", up: false, make: (rng) => { const per = pick(rng, [12, 15, 18]); return { intro: `Beim Apfelsammeln wurden ${randInt(rng, 100, 400)} Äpfel geerntet. In eine Kiste passen ${per} Äpfel.`, total: 0, per, question: "Wie viele Kisten werden voll?", unit: "Kisten" }; } },
  { key: "eier", up: false, make: (rng) => { const per = pick(rng, [6, 10]); return { intro: `Die Hühner auf dem Hof haben ${randInt(rng, 80, 250)} Eier gelegt. Sie werden in Kartons zu je ${per} Stück verpackt.`, total: 0, per, question: "Wie viele volle Kartons gibt es?", unit: "Kartons" }; } },
  { key: "karten", up: false, make: (rng) => { const per = pick(rng, [7, 8, 9, 12]); return { intro: `Die Klasse hat ${randInt(rng, 100, 300)} € in der Kasse. Eine Eintrittskarte fürs Kletterzentrum kostet ${per} €.`, total: 0, per, question: "Wie viele Karten kann die Klasse höchstens kaufen?", unit: "Karten" }; } },
  { key: "kekse", up: false, make: (rng) => { const per = pick(rng, [6, 8]); return { intro: `Für den Basar wurden ${randInt(rng, 90, 260)} Kekse gebacken. In jede Tüte kommen ${per} Kekse.`, total: 0, per, question: "Wie viele Tüten können gefüllt werden?", unit: "Tüten" }; } },
];

const introTotal = (intro: string) => Number(intro.match(/(\d+)/)?.[1] ?? 0);

function schriftlDivRestDeuten(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 200; attempt++) {
    if (level < 3) {
      const ctx = pick(rng, level === 1 ? WEEK_CONTEXTS : VEHICLE_CONTEXTS);
      const made = ctx.make(rng);
      const total = made.total || introTotal(made.intro);
      const q = Math.floor(total / made.per);
      const r = total % made.per;
      if (r === 0) continue;
      const answer = ctx.up ? q + 1 : q;
      const other = ctx.up ? q : q + 1;
      const PASS = `Frage: Wie oft passt der Divisor ganz in ${fmt(total)}? Das Produkt darf nicht größer als ${fmt(total)} sein, und der Rest muss kleiner als der Divisor bleiben.`;
      return {
        context: "rest: " + ctx.key,
        intro: [text(made.intro)],
        steps: [
          { ...step("Dividiere mit Rest.", [text(`${fmt(total)} : ${made.per} = `, num(q, { mistakes: [
            mw(q + 1, `${q + 1} · ${made.per} ist schon mehr als ${fmt(total)}.`, PASS, "sw.div-zu-gross"),
            ...(q > 1 ? [mw(q - 1, `Da passt ${made.per} noch einmal hinein.`, PASS, "sw.div-zu-klein")] : []),
            ...divWhole(total - r, made.per).filter((m) => m.value !== (total - r) * made.per)] }), " Rest ", num(r, { mistakes: [
            mw(r + made.per, `Der Rest muss kleiner als ${made.per} sein.`, PASS, "sw.div-rest-zu-gross"),
            mw(made.per - r, "Der Rest ist das, was übrig bleibt – nicht das, was noch fehlt.", `Der Rest ist der Unterschied zwischen ${fmt(total)} und dem größten Vielfachen von ${made.per}, das noch hineinpasst.`, "sw.div-rest-uebrig")] }))],
            `Wie oft passt ${made.per} ganz in ${fmt(total)}?`,
            `${fmt(total)} : ${made.per} = ${q} Rest ${r}`,
            [wl(`Wie oft passt ${made.per} ganz in ${fmt(total)}? ${q} · ${made.per} = ${fmt(q * made.per)} passt, ${q + 1} · ${made.per} = ${fmt((q + 1) * made.per)} ist schon zu viel.`),
              wl(`Rest: ${fmt(total)} − ${fmt(q * made.per)} = ${r}.`),
              wl(`Also **${fmt(total)} : ${made.per} = ${q} Rest ${r}**.`)]),
            hintRetry: divStartRetry(total, made.per) },
          { ...step(made.question, [
            ...(level === 2 ? [text("Du musst ", selW(["aufrunden", "abrunden"], ctx.up ? 0 : 1, () => ({ kind: "sw.div-rest-antwort", message: `Überlege, was mit dem Rest von ${r} passiert.`,
              why: ctx.up ? `Es bleiben ${r} übrig, die auch noch Platz brauchen. Dafür reicht die Anzahl aus der Division nicht – überlege, ob noch eines dazukommen muss.` : `Der Rest ${r} reicht nicht für ein weiteres volles Ganzes. Überlege, ob etwas nur halb Volles mitzählt.` })), ".")] : []),
            text(num(answer, { unit: made.unit, mistakes: [
              mw(other, ctx.up ? `Was passiert mit dem Rest von ${r}?` : `Reicht der Rest von ${r} für ein weiteres volles Ganzes?`, ctx.up
                ? `Bei der Division bleibt ein Rest. Auch der Rest braucht einen Platz. ${ROUND_UP_WHY}`
                : `Bei der Division bleibt ein Rest, der kleiner als der Divisor ist. ${ROUND_DOWN_WHY}`, "sw.div-rest-antwort"),
              mw(r, "Das ist der Rest, nicht die Antwort.", `Der Rest sagt, wie viel übrig bleibt. Gefragt ist aber nach der Anzahl der ${made.unit}. Die steckt im Ergebnis der Division.`, "sw.div-rest-antwort"),
              mw(q + r, "Den Rest zählst du nicht einfach dazu.", ctx.up ? "Für den ganzen Rest reicht zusammen noch eins mehr – nicht für jeden einzelnen eins." : "Der Rest reicht nicht für ein weiteres Ganzes. Er wird nicht dazugezählt.", "sw.div-rest-antwort")] })),
          ],
            level === 2 ? `Was passiert mit dem Rest von ${r}?` : `Rechne ${fmt(total)} : ${made.per}. Was machst du mit dem Rest?`,
            ctx.up ? `Rest ${r}: ${ROUND_UP_WHY} → ${answer} ${made.unit}` : `Rest ${r}: ${ROUND_DOWN_WHY} → ${answer} ${made.unit}`,
            ctx.up
              ? [wl(`${q} ${made.unit} reichen für ${fmt(q * made.per)}. ${r === 1 ? "Es bleibt 1" : `Es bleiben ${r}`} übrig.`), wl(`Auch ${r === 1 ? "der Rest braucht" : `diese ${r} brauchen`} einen Platz – also **aufrunden**.`), wl(`Antwort: **${answer} ${made.unit}**.`)]
              : [wl(`Es gibt ${q} volle ${made.unit}. ${r === 1 ? "Es bleibt 1" : `Es bleiben ${r}`} übrig.`), wl(`Der Rest ${r} ist kleiner als ${made.per} – das reicht nicht für ein weiteres volles Ganzes, also **abrunden**.`), wl(`Antwort: **${answer} ${made.unit}**.`)]),
            hintRetry: `Rechne zuerst ${q} · ${made.per} = ${q * made.per}. Wie viel bleibt bis ${fmt(total)}?` },
        ],
      };
    }
    // Stufe 3: mehrschrittig mit Zusatzpersonen
    const setups = [
      { key: "klassenfahrt", vehicle: "Busse", per: pick(rng, [45, 50]), text: (cl: number[], extra: number) => `Der 5. Jahrgang fährt ins Theater nach Hannover: ${cl.length} Klassen mit ${cl.join(", ")} Kindern und ${extra} Lehrkräfte. Ein Bus hat ${"{per}"} Sitzplätze.` },
      { key: "kanutour", vehicle: "Kanus", per: 3, text: (cl: number[], extra: number) => `${cl.length} Klassen mit ${cl.join(", ")} Kindern machen eine Kanutour, dazu kommen ${extra} Betreuer. In ein Kanu passen ${"{per}"} Personen.` },
      { key: "riesenrad", vehicle: "Gondeln", per: 8, text: (cl: number[], extra: number) => `${cl.length} Gruppen mit ${cl.join(", ")} Kindern und ${extra} Erwachsene wollen gleichzeitig Riesenrad fahren. In eine Gondel passen ${"{per}"} Personen.` },
      { key: "zelte", vehicle: "Zelte", per: 6, text: (cl: number[], extra: number) => `Im Zeltlager an der Nordsee schlafen ${cl.length} Gruppen mit ${cl.join(", ")} Kindern und ${extra} Betreuer. In ein Zelt passen ${"{per}"} Personen.` },
      { key: "grillfest", vehicle: "Tische", per: 8, text: (cl: number[], extra: number) => `Zum Grillfest kommen ${cl.length} Klassen mit ${cl.join(", ")} Kindern und ${extra} Eltern. An einen Tisch passen ${"{per}"} Personen.` },
      { key: "minibus", vehicle: "Kleinbusse", per: 8, text: (cl: number[], extra: number) => `Zum Schwimmwettkampf fahren ${cl.length} Mannschaften mit ${cl.join(", ")} Kindern und ${extra} Trainer. Ein Kleinbus hat ${"{per}"} freie Plätze.` },
    ];
    const s = pick(rng, setups);
    const classes = Array.from({ length: randInt(rng, 3, 4) }, () => (s.key === "minibus" ? randInt(rng, 6, 12) : randInt(rng, 24, 31)));
    const extra = randInt(rng, 2, 8);
    const people = sumOf(classes) + extra;
    const q = Math.floor(people / s.per);
    const r = people % s.per;
    if (r === 0) continue;
    return {
      context: "rest3: " + s.key,
      intro: [text(s.text(classes, extra).replace("{per}", String(s.per)))],
      steps: [
        { ...step("Wie viele Personen sind es insgesamt?", [text(num(people, { unit: "Personen", mistakes: atLeast4([
          mw(sumOf(classes), "Die Erwachsenen brauchen auch einen Platz.", `Mitgezählt werden alle Personen: alle Kinder und die ${extra} Erwachsenen.`, "sw.sach-personen"),
          ...classes.slice(0, 2).map((c) => mw(people - c, `Hast du eine Gruppe mit ${c} Kindern vergessen?`, `Es sind ${classes.length} Gruppen und dazu die Erwachsenen. Zähle nach, ob du alle Zahlen addiert hast.`, "sw.sach-gruppe-vergessen")),
          ...addWhole([...classes, extra])], people, "Addiere alle Zahlen noch einmal der Reihe nach.") }))],
          `Zählen die ${extra} Erwachsenen zu den Kindern ${classes.join(", ")} dazu?`,
          `${classes.join(" + ")} + ${extra} = ${people}`,
          [wl("Alle brauchen einen Platz – die Kinder und die Erwachsenen."), wl(`${classes.join(" + ")} + ${extra} = **${people} Personen**.`)]),
          hintRetry: `Addiere zuerst zwei Gruppen: ${classes[0]} + ${classes[1]} = ${classes[0] + classes[1]}. Danach kommen die weiteren Gruppen und die ${extra} Erwachsenen dazu.` },
        { ...step(`Wie viele ${s.vehicle} werden gebraucht?`, [text(num(q + 1, { unit: s.vehicle, mistakes: [
          mw(q, `Dann hätten ${r} Personen keinen Platz.`, `Bei der Division bleiben ${r} Personen übrig. Auch sie brauchen einen Platz. ${ROUND_UP_WHY}`, "sw.sach-rest-keinplatz"),
          mw(r, "Das ist der Rest, nicht die Anzahl.", `Der Rest sagt, wie viele Personen übrig bleiben. Gefragt ist die Anzahl der ${s.vehicle}.`, "sw.div-rest-antwort"),
          mw(q + r, "Den Rest zählst du nicht einfach dazu.", "Für die übrigen Personen reicht zusammen noch eins mehr – nicht jede Person braucht ein eigenes.", "sw.div-rest-antwort"),
          mw(Math.floor(sumOf(classes) / s.per) + (sumOf(classes) % s.per ? 1 : 0), "Rechne mit allen Personen.", "Teile die Gesamtzahl aus dem ersten Schritt – mit den Erwachsenen.", "sw.sach-personen")] }))],
          `Teile durch ${s.per}. Was passiert mit dem Rest?`,
          `${people} : ${s.per} = ${q} Rest ${r} → ${q + 1} ${s.vehicle}`,
          [wl(`${people} : ${s.per} = ${q} Rest ${r}, denn ${q} · ${s.per} = ${q * s.per}.`),
            wl(`${q} ${s.vehicle} reichen für ${q * s.per} Personen – ${r} bleiben übrig und brauchen auch einen Platz.`),
            wl(`Also aufrunden: **${q + 1} ${s.vehicle}**.`)]),
          hintRetry: r === q + 1
            ? `${people} : ${s.per} = ${q}, denn ${q} · ${s.per} = ${q * s.per}. Vergleiche ${q * s.per} mit ${people}.`
            : `${people} : ${s.per} = ${q} Rest ${r}, denn ${q} · ${s.per} = ${q * s.per}. Vergleiche ${q * s.per} mit ${people}.` },
      ],
    };
  }
  return schriftlDivRestDeuten(1, rng);
}

// schriftl-div-sachaufgaben --------------------------------------------------------

interface DivCtx { key: string; make: (rng: Rng) => { intro: string; question: string; total: number; per: number; answer: number; unit: string } }

const DIV_CONTEXTS: DivCtx[] = [
  { key: "gewinn", make: (rng) => { const n = pick(rng, [4, 5, 8, 16, 25]); const each = randInt(rng, 120, 2500) * 10; return { intro: `Eine Tippgemeinschaft aus ${n} Personen gewinnt ${fmt(n * each)} €. Der Gewinn wird gerecht verteilt.`, question: "Wie viel Euro bekommt jede Person?", total: n * each, per: n, answer: each, unit: "€" }; } },
  { key: "klassenfahrt", make: (rng) => { const n = randInt(rng, 24, 31); const each = randInt(rng, 68, 245); return { intro: `Die Klassenfahrt in den Harz kostet für ${n} Kinder zusammen ${fmt(n * each)} €.`, question: "Wie viel muss jedes Kind bezahlen?", total: n * each, per: n, answer: each, unit: "€" }; } },
  { key: "puzzle", make: (rng) => { const per = pick(rng, [24, 36, 40, 45, 48]); const rows = randInt(rng, 15, 42); return { intro: `Ein Puzzle hat ${fmt(per * rows)} Teile. In jeder Reihe liegen ${per} Teile.`, question: "Wie viele Reihen hat das Puzzle?", total: per * rows, per, answer: rows, unit: "Reihen" }; } },
  { key: "wanderung", make: (rng) => { const days = randInt(rng, 6, 14); const each = randInt(rng, 14, 28); return { intro: `Der Harzer Hexenstieg und weitere Wege sind zusammen ${days * each} km lang. Familie Kaya läuft sie in ${days} Tagen, jeden Tag gleich weit.`, question: "Wie viele Kilometer laufen sie pro Tag?", total: days * each, per: days, answer: each, unit: "km" }; } },
  { key: "sticker", make: (rng) => { const n = randInt(rng, 12, 29); const each = randInt(rng, 14, 48); return { intro: `Frau Lorenz verteilt ${fmt(n * each)} Sticker gerecht an ${n} Kinder.`, question: "Wie viele Sticker bekommt jedes Kind?", total: n * each, per: n, answer: each, unit: "Sticker" }; } },
  { key: "saft", make: (rng) => { const per = pick(rng, [6, 12, 15]); const n = randInt(rng, 24, 160); return { intro: `Eine Mosterei füllt ${fmt(per * n)} Flaschen Apfelsaft in Kisten zu je ${per} Flaschen.`, question: "Wie viele Kisten werden voll?", total: per * n, per, answer: n, unit: "Kisten" }; } },
  { key: "zeitung", make: (rng) => { const days = pick(rng, [6, 7]); const each = randInt(rng, 32, 96); return { intro: `Tim trägt Zeitungen aus. In einer Woche mit ${days} Liefertagen sind es ${days * each} Zeitungen.`, question: "Wie viele Zeitungen sind es an jedem Tag, wenn es immer gleich viele sind?", total: days * each, per: days, answer: each, unit: "Zeitungen" }; } },
];

function schriftlDivSach(level: Level, rng: Rng): Draft {
  const DIVIDE = "Hier wird aufgeteilt oder gefragt, wie oft etwas hineinpasst – das ist Dividieren.";
  const divMistakes = (d: number, v: number, extra: Mistake[] = []) => atLeast4([...extra,
    mw(d * v, "Du hast multipliziert. Hier wird aufgeteilt.", `${DIVIDE} Beim Multiplizieren wird das Ergebnis viel größer als ${fmt(d)}.`, "sw.div-mal-statt-geteilt"),
    mw(d - v, "Hier wird geteilt, nicht subtrahiert.", DIVIDE, "op.geteilt-minus"),
    ...divWhole(d, v).filter((m) => m.value !== d * v)], d / v, `Dein Ergebnis · ${fmt(v)} muss ${fmt(d)} ergeben.`);
  const divLines = (d: number, v: number, result: string) => divWorked(d, v, { intro: null, result });
  if (level === 1) {
    const ctx = pick(rng, DIV_CONTEXTS);
    const made = ctx.make(rng);
    return {
      context: "quotient: " + ctx.key,
      intro: [text(made.intro)],
      steps: [{ ...step(made.question + " Rechne schriftlich.", [text(num(made.answer, { unit: made.unit, mistakes: divMistakes(made.total, made.per) }))],
        `Was wird aufgeteilt: ${fmt(made.total)} oder ${made.per}? In wie viele Teile?`,
        `${fmt(made.total)} : ${made.per} = ${fmt(made.answer)}; Probe: ${fmt(made.answer)} · ${made.per} = ${fmt(made.total)}`,
        [wl(ctx.key === "puzzle" || ctx.key === "saft"
          ? `Gefragt ist, wie oft ${made.per} in ${fmt(made.total)} hineinpasst. Das ist eine Division: ${fmt(made.total)} : ${made.per}.`
          : `${fmt(made.total)} wird gleichmäßig auf ${made.per} verteilt. Das ist eine Division: ${fmt(made.total)} : ${made.per}.`),
          ...divLines(made.total, made.per, `${fmt(made.total)} : ${made.per} = **${fmt(made.answer)} ${made.unit}**. Probe: ${fmt(made.answer)} · ${made.per} = ${fmt(made.total)}`)]),
        hintRetry: divStartRetry(made.total, made.per) }],
    };
  }
  if (level === 2) {
    type V = { key: string; intro: string; r1: string; q1: string; a1: number; u1: string; q2: string; a2: number; u2: string; w1: string; w2: string;
      m1: Mistake[]; m2: Mistake[]; k1: WorkedLine[]; d2: [number, number]; why2: string };
    const subStep = (a: number, b: number, what: string): { m: Mistake[]; k: WorkedLine[] } => ({
      m: atLeast4([mw(a + b, "Hier wird abgezogen, nicht addiert.", `${what} Deshalb wird dieser Betrag abgezogen.`, "op.plus-minus"), ...subWhole(a, b).filter((m) => m.value !== a + b)], a - b, `Dein Ergebnis + ${fmt(b)} muss ${fmt(a)} ergeben.`),
      k: [wl(what), ...subWorked(a, [b], { intro: null, result: `${fmt(a)} − ${fmt(b)} = **${fmt(a - b)}**` })],
    });
    const variants: (() => V | null)[] = [
      () => { const price = pick(rng, [8, 9, 12, 14, 15]); const shows = pick(rng, [2, 3, 4]); const each = randInt(rng, 110, 480); const visitors = shows * each; const rev = visitors * price;
        return { key: "zirkus", intro: `Ein Zirkus hat an einem Tag bei ${shows} Vorstellungen ${fmt(rev)} € eingenommen. Jede Karte kostete ${price} €. Jede Vorstellung war gleich gut besucht.`, r1: divStartRetry(rev, price), q1: "Wie viele Besucher waren es insgesamt?", a1: visitors, u1: "Besucher", q2: "Wie viele Besucher waren in jeder Vorstellung?", a2: each, u2: "Besucher", w1: `${fmt(rev)} : ${price} = ${fmt(visitors)}`, w2: `${fmt(visitors)} : ${shows} = ${each}`,
          m1: divMistakes(rev, price), m2: divMistakes(visitors, shows, rev % shows === 0 ? [mw(rev / shows, "Teile die Anzahl der Besucher, nicht die Einnahmen.", `Gefragt sind Besucher, nicht Euro. Nimm dein Ergebnis aus dem ersten Schritt und verteile es auf die ${shows} Vorstellungen.`, "sw.sach-anteil")] : []),
          k1: [wl(`Jede Karte kostete ${price} €. Die Anzahl der Besucher ist also: Einnahmen geteilt durch den Preis einer Karte.`), ...divLines(rev, price, `${fmt(rev)} : ${price} = **${fmt(visitors)} Besucher**`)],
          d2: [visitors, shows], why2: `Die ${fmt(visitors)} Besucher verteilen sich gleichmäßig auf ${shows} Vorstellungen.` }; },
      () => { const kids = randInt(rng, 24, 30); const each = randInt(rng, 62, 180); const help = randInt(rng, 3, 12) * 50; const total = kids * each + help; const s1 = subStep(total, help, `Der Förderverein bezahlt ${help} € – die Kinder bezahlen nur den Rest.`);
        return { key: "zuschuss", intro: `Die Klassenfahrt der 5c kostet ${fmt(total)} €. Der Förderverein gibt ${help} € dazu. Den Rest teilen sich die ${kids} Kinder.`, r1: subStartRetry(total, help), q1: "Wie viel Euro müssen die Kinder zusammen bezahlen?", a1: kids * each, u1: "€", q2: "Wie viel bezahlt jedes Kind?", a2: each, u2: "€", w1: `${fmt(total)} − ${help} = ${fmt(kids * each)}`, w2: `${fmt(kids * each)} : ${kids} = ${each}`,
          m1: s1.m, m2: divMistakes(kids * each, kids, total % kids === 0 ? [mw(total / kids, "Teile den Betrag nach Abzug des Zuschusses.", "Die Kinder teilen sich nur das, was nach dem Zuschuss übrig bleibt – dein Ergebnis aus dem ersten Schritt.", "sw.sach-zuschuss")] : []),
          k1: s1.k, d2: [kids * each, kids], why2: `Die ${fmt(kids * each)} € werden gerecht auf ${kids} Kinder verteilt.` }; },
      () => { const per = pick(rng, [12, 15, 18]); const boxes = randInt(rng, 24, 90); const bad = randInt(rng, 20, 140); const total = per * boxes + bad; const s1 = subStep(total, bad, `${bad} Äpfel sind angefault und kommen nicht in die Kisten.`);
        return { key: "ernte", intro: `Auf einer Obstwiese im Alten Land werden ${fmt(total)} Äpfel geerntet. ${bad} davon sind angefault. Die guten Äpfel kommen in Kisten zu je ${per} Stück.`, r1: subStartRetry(total, bad), q1: "Wie viele gute Äpfel sind es?", a1: per * boxes, u1: "Äpfel", q2: "Wie viele Kisten werden gefüllt?", a2: boxes, u2: "Kisten", w1: `${fmt(total)} − ${bad} = ${fmt(per * boxes)}`, w2: `${fmt(per * boxes)} : ${per} = ${boxes}`,
          m1: s1.m, m2: divMistakes(per * boxes, per), k1: s1.k, d2: [per * boxes, per], why2: `Die ${fmt(per * boxes)} guten Äpfel kommen in Kisten zu je ${per} Stück. Gefragt ist, wie oft ${per} hineinpasst.` }; },
      () => { const weeks = pick(rng, [4, 5]); const perDay = randInt(rng, 12, 45); const days = weeks * 7; const grams = days * perDay * 10;
        return { key: "futter", intro: `Ein Sack Hundefutter reicht genau ${weeks} Wochen und enthält ${fmt(grams)} g.`, r1: `Erste Woche: 7 Tage. Dann kommen ${weeks - 1} weitere Wochen mit je 7 Tagen dazu.`, q1: "Wie viele Tage reicht der Sack?", a1: days, u1: "Tage", q2: "Wie viel Gramm frisst der Hund pro Tag?", a2: perDay * 10, u2: "g", w1: `${weeks} · 7 = ${days}`, w2: `${fmt(grams)} : ${days} = ${perDay * 10}`,
          m1: atLeast4([mw(weeks * 5, "Eine Woche hat 7 Tage.", "Der Hund frisst jeden Tag, auch am Wochenende. Eine Woche hat 7 Tage.", "sw.sach-zeit"), mw(weeks + 7, "Hier wird multipliziert.", `Jede der ${weeks} Wochen hat 7 Tage – also ${weeks}-mal 7.`, "op.mal-plus"), mw(weeks * 10, "Eine Woche hat 7 Tage, nicht 10.", "Eine Woche hat 7 Tage.", "sw.sach-zeit")], days, "Zähle die Tage Woche für Woche."),
          m2: divMistakes(grams, days, [mw(grams / weeks, "Teile durch die Anzahl der Tage, nicht der Wochen.", "Gefragt ist die Menge pro Tag. Teile deshalb durch die Anzahl der Tage aus dem ersten Schritt.", "sw.sach-anteil")]),
          k1: [wl("Eine Woche hat 7 Tage."), wl(`${weeks} Wochen sind ${weeks} · 7 = **${days} Tage**.`)], d2: [grams, days], why2: `Die ${fmt(grams)} g reichen für ${days} Tage, jeden Tag gleich viel.` }; },
      () => { const price = pick(rng, [12, 14, 16, 18, 24]); const n = randInt(rng, 12, 28); const ship = pick(rng, [5, 7, 9, 12]); const total = n * price + ship; const s1 = subStep(total, ship, `Für den Versand gehen ${ship} € ab – sie stehen nicht für Bücher zur Verfügung.`);
        return { key: "buecher", intro: `Die Klassenbücherei hat ${fmt(total)} € zur Verfügung. Davon gehen ${ship} € für den Versand ab. Jedes Buch kostet ${price} €.`, r1: subStartRetry(total, ship), q1: "Wie viel Euro bleiben für die Bücher?", a1: n * price, u1: "€", q2: "Wie viele Bücher können gekauft werden?", a2: n, u2: "Bücher", w1: `${fmt(total)} − ${ship} = ${fmt(n * price)}`, w2: `${fmt(n * price)} : ${price} = ${n}`,
          m1: s1.m, m2: divMistakes(n * price, price), k1: s1.k, d2: [n * price, price], why2: `Für ${fmt(n * price)} € kauft man Bücher zu je ${price} €. Gefragt ist, wie oft ${price} € hineinpassen.` }; },
      () => { const kids = pick(rng, [24, 25, 26, 28]); const each = randInt(rng, 3, 7); const pizzas = randInt(rng, 5, 9); const drinks = kids * each - pizzas * 11; if (drinks < 15 || drinks > 60) return null;
        return { key: "klassenfest", intro: `Für das Klassenfest werden ${pizzas} Bleche Pizza zu je 11 € und Getränke für ${drinks} € gekauft. Die ${kids} Kinder teilen sich die Kosten.`, r1: `Zwei Bleche kosten 11 + 11 = 22. Zähle so weiter, bis du alle ${pizzas} Bleche hast.`, q1: "Wie viel kostet alles zusammen?", a1: kids * each, u1: "€", q2: "Wie viel muss jedes Kind bezahlen?", a2: each, u2: "€", w1: `${pizzas} · 11 + ${drinks} = ${kids * each}`, w2: `${kids * each} : ${kids} = ${each}`,
          m1: atLeast4([mw(pizzas * 11, "Die Getränke fehlen noch.", "Alles zusammen heißt: Pizza und Getränke.", "sw.sach-teile-fehlen"), mw(11 + drinks, "Es sind mehrere Bleche Pizza.", `Jedes der ${pizzas} Bleche kostet 11 € – rechne zuerst ${pizzas} · 11.`, "sw.sach-teile-fehlen"), mw(pizzas + 11 + drinks, "Die Pizza-Kosten sind ein Produkt.", `${pizzas} Bleche zu je 11 € kosten ${pizzas}-mal 11 €.`, "sw.sach-kosten-mal")], kids * each, "Rechne Pizza und Getränke noch einmal einzeln aus und addiere."),
          m2: divMistakes(kids * each, kids), k1: [wl(`Pizza: ${pizzas} · 11 € = ${pizzas * 11} €.`), wl(`Zusammen mit den Getränken: ${pizzas * 11} € + ${drinks} € = **${kids * each} €**.`)], d2: [kids * each, kids], why2: `Die ${kids * each} € werden gerecht auf ${kids} Kinder verteilt.` }; },
      () => { const teams = pick(rng, [4, 6, 8]); const players = randInt(rng, 9, 14); const each = pick(rng, [2, 3, 4]); const bill = teams * players * each * 9;
        return { key: "trikots", intro: `Ein Verein bestellt für ${teams} Mannschaften mit je ${players} Kindern Trikots. Die Rechnung beträgt ${fmt(bill)} €.`, r1: `Eine Mannschaft hat ${players} Kinder. Zwei Mannschaften haben 2 · ${players} = ${2 * players} Kinder.`, q1: "Wie viele Kinder sind es insgesamt?", a1: teams * players, u1: "Kinder", q2: "Wie viel Euro kosten die Trikots pro Kind?", a2: each * 9, u2: "€", w1: `${teams} · ${players} = ${teams * players}`, w2: `${fmt(bill)} : ${teams * players} = ${each * 9}`,
          m1: atLeast4([mw(teams + players, "Hier wird multipliziert.", `Es gibt ${teams} Mannschaften mit je ${players} Kindern – gleich große Gruppen, also Malnehmen.`, "op.mal-plus")], teams * players, "Rechne Mannschaften mal Kinder pro Mannschaft."),
          m2: divMistakes(bill, teams * players, [mw(bill / teams, "Teile durch die Anzahl der Kinder, nicht der Mannschaften.", "Gefragt ist der Preis pro Kind. Teile die Rechnung deshalb durch die Anzahl aller Kinder aus dem ersten Schritt.", "sw.sach-anteil")]),
          k1: [wl("Alle Mannschaften sind gleich groß – das ist eine Multiplikation."), wl(`${teams} Mannschaften mit je ${players} Kindern: ${teams} · ${players} = **${teams * players} Kinder**.`)], d2: [bill, teams * players], why2: `Die Rechnung von ${fmt(bill)} € wird auf ${teams * players} Kinder verteilt.` }; },
    ];
    let v = pick(rng, variants)();
    while (!v) v = pick(rng, variants)();
    const anchor = v.d2[1] === v.a1 ? v.d2[0] : v.d2[1];
    const h2 = v.d2[0] === v.a1
      ? (v.d2[1] === v.a2 ? "Teile dein Ergebnis aus Schritt 1 durch die zweite Angabe." : `Teile dein Ergebnis aus Schritt 1 durch ${fmt(v.d2[1])}.`)
      : `Teile ${fmt(v.d2[0])} durch dein Ergebnis aus Schritt 1.`;
    return {
      context: "zweischritt: " + v.key,
      intro: [text(v.intro)],
      steps: [
        { ...step(v.q1, [text(num(v.a1, { unit: v.u1, mistakes: v.m1 }))], `Diese Aufgabe hat 2 Schritte. Wohin gehört ${fmt(anchor)}: in den ersten oder den zweiten?`, v.w1, v.k1),
          hintRetry: v.r1 },
        { ...step(v.q2 + " Rechne schriftlich.", [text(num(v.a2, { unit: v.u2, mistakes: v.m2 }))], h2, v.w2,
          [wl(`${v.why2} Das ist eine Division: ${fmt(v.d2[0])} : ${fmt(v.d2[1])}.`), ...divLines(v.d2[0], v.d2[1], `${fmt(v.d2[0])} : ${fmt(v.d2[1])} = **${fmt(v.a2)} ${v.u2}**`)]),
          hintRetry: divStartRetry(v.d2[0], v.d2[1]) },
      ],
    };
  }
  // Stufe 3: Größen umrechnen oder Divisor in einem Bereich suchen
  const conv = (value: number, f: number, from: string, to: string): Mistake[] => [10, 100, 1000, 60].filter((x) => x !== f && (f === 60 ? x === 100 || x === 10 : x !== 60)).map((x) =>
    mw(value * x, `1 ${from} = ${fmt(f)} ${to}, nicht ${fmt(x)} ${to}.`, `Die Umrechnungszahl von ${from} in ${to} ist ${fmt(f)}. Du musst die Zahl also mit ${fmt(f)} malnehmen.`, "sw.sach-einheit")).concat([
    mw(value + f, "Beim Umrechnen wird multipliziert.", `1 ${from} = ${fmt(f)} ${to}. Bei ${value} ${from} sind es ${value}-mal so viele ${to}.`, "sw.sach-einheit-richtung")]);
  const kind = pick(rng, ["dogge", "garn", "tank", "puzzle", "puzzle", "laufen", "film"]);
  if (kind === "laufen") {
    const round = pick(rng, [200, 250, 400, 500]);
    const km = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12]);
    if ((km * 1000) % round !== 0) return schriftlDivSach(3, rng);
    const m = km * 1000;
    return {
      context: "sach3: laufen",
      intro: [text(`Beim Spendenlauf läuft Finn ${km} km. Eine Runde auf dem Sportplatz ist ${round} m lang.`)],
      steps: [
        { ...step("Rechne die Strecke in Meter um.", [text(`${km} km = `, num(m, { unit: "m", mistakes: conv(km, 1000, "km", "m") }))], "1 km = 1000 m", `${km} · 1000 = ${fmt(m)}`,
          [wl("1 km = 1000 m."), wl(`${km} km = ${km} · 1000 m = **${fmt(m)} m**.`)]),
          hintRetry: convRetry(km, 1000, "km", "m") },
        { ...step("Wie viele Runden läuft Finn?", [text(num(m / round, { unit: "Runden", mistakes: divMistakes(m, round, [mw(km * 100 / round, "Rechne mit der Strecke in Metern.", "Rundenlänge und Strecke müssen dieselbe Einheit haben – nimm die Meter aus dem ersten Schritt.", "sw.sach-meter")]) }))], "Teile die Strecke in m durch die Länge einer Runde.", `${fmt(m)} : ${round} = ${m / round}`,
          [wl(`Gefragt ist, wie oft ${round} m in ${fmt(m)} m hineinpassen: ${fmt(m)} : ${round}.`), wl(divMentalWhy(m, round)), wl(`Finn läuft **${m / round} Runden**.`)]),
          hintRetry: divStartRetry(m, round) },
      ],
    };
  }
  if (kind === "film") {
    const ep = pick(rng, [20, 24, 25, 30, 40, 45]);
    const h = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
    if ((h * 60) % ep !== 0) return schriftlDivSach(3, rng);
    const min = h * 60;
    return {
      context: "sach3: hoerspiel",
      intro: [text(`Auf einer langen Autofahrt an die Nordsee hört die Familie ${h} Stunden lang Hörspiele. Jede Folge dauert ${ep} Minuten.`)],
      steps: [
        { ...step("Wie viele Minuten sind das?", [text(`${h} h = `, num(min, { unit: "min", mistakes: [mw(h * 100, "1 Stunde hat 60 Minuten, nicht 100.", "Bei der Zeit ist die Umrechnungszahl 60: 1 h = 60 min. Rechne also mal 60.", "sw.sach-zeit"), mw(h + 60, "Beim Umrechnen wird multipliziert.", `Jede der ${h} Stunden hat 60 Minuten – also ${h}-mal 60.`, "sw.sach-einheit-richtung"), mw(h * 6, "Da fehlt die Null.", `60 sind 6 Zehner. Rechne ${h} · 6 und hänge die Null an.`, "mul.nullen"), mw(h * 10, "1 Stunde hat 60 Minuten.", "Die Umrechnungszahl zwischen Stunden und Minuten ist 60.", "sw.sach-zeit")] }))], "1 h = 60 min", `${h} · 60 = ${min}`,
          [wl("1 h = 60 min."), wl(`${h} h = ${h} · 60 min = **${min} min**.`)]),
          hintRetry: convRetry(h, 60, "h", "min") },
        { ...step("Wie viele Folgen hören sie?", [text(num(min / ep, { unit: "Folgen", mistakes: divMistakes(min, ep, [mw(h * 100 / ep, "Eine Stunde hat 60 Minuten.", "Rechne mit den Minuten aus dem ersten Schritt – eine Stunde hat 60 Minuten, nicht 100.", "sw.sach-zeit")]) }))], "Teile die Minuten durch die Länge einer Folge.", `${min} : ${ep} = ${min / ep}`,
          [wl(`Gefragt ist, wie oft ${ep} min in ${min} min hineinpassen: ${min} : ${ep}.`), wl(divMentalWhy(min, ep)), wl(`Sie hören **${min / ep} Folgen**.`)]),
          hintRetry: divStartRetry(min, ep) },
      ],
    };
  }
  if (kind === "puzzle") {
    for (let attempt = 0; attempt < 300; attempt++) {
      const lo = pick(rng, [20, 30, 40, 50]);
      const per = randInt(rng, lo + 1, lo + 9);
      const rows = randInt(rng, 60, 190);
      const n = per * rows;
      const ok = Array.from({ length: 9 }, (_, k) => lo + 1 + k).filter((x) => n % x === 0);
      if (ok.length !== 1) continue;
      const others = Array.from({ length: 9 }, (_, k) => lo + 1 + k).filter((x) => x !== per).sort((x, y) => Math.abs(x - per) - Math.abs(y - per)).slice(0, 4);
      const probe = Array.from({ length: 9 }, (_, k) => lo + 1 + k).find((x) => n % x !== 0 && n % x !== per && n % x !== rows && Math.floor(n / x) !== rows && Math.floor(n / x) !== per) ?? lo + 1;
      return {
        context: "sach3: puzzle",
        intro: [text(`Ein Riesenpuzzle hat ${fmt(n)} Teile. Alle Reihen sind gleich lang. In jeder Reihe liegen mehr als ${lo} und weniger als ${lo + 10} Teile.`)],
        steps: [
          { ...step("Wie viele Teile liegen in einer Reihe?", [text(num(per, { unit: "Teile", mistakes: [
            ...others.map((x) => mw(x, `${fmt(n)} : ${x} geht nicht ohne Rest auf.`, `Alle Reihen sind gleich lang – die Anzahl pro Reihe muss also ohne Rest in ${fmt(n)} passen. Bei ${x} bleibt ein Rest. Probiere die anderen Zahlen zwischen ${lo} und ${lo + 10}.`, "sw.sach-ohne-rest")),
            mw(rows, "Das ist die Anzahl der Reihen.", `Gefragt ist, wie viele Teile in einer Reihe liegen – eine Zahl zwischen ${lo} und ${lo + 10}.`, "sw.sach-reihen")] }))],
            `Probiere Zahlen zwischen ${lo} und ${lo + 10}: Durch welche lässt sich ${fmt(n)} ohne Rest teilen?`,
            `${fmt(n)} : ${per} = ${rows} geht auf, die anderen Zahlen lassen einen Rest.`,
            [wl(`Alle Reihen sind gleich lang. Die Anzahl pro Reihe muss also ohne Rest in ${fmt(n)} passen.`),
              wl(`Probiere die Zahlen von ${lo + 1} bis ${lo + 9}: ${others.slice(0, 3).map((x) => `${fmt(n)} : ${x} = ${Math.floor(n / x)} Rest ${n % x}`).join(", ")} …`),
              wl(`Nur ${fmt(n)} : ${per} = ${rows} geht ohne Rest auf. In einer Reihe liegen **${per} Teile**.`)]),
            hintRetry: `Probiere ${probe}: ${fmt(n)} : ${probe} = ${Math.floor(n / probe)} Rest ${n % probe}. Bei welcher Zahl bleibt kein Rest?` },
          { ...step("Wie viele Reihen hat das Puzzle?", [text(num(rows, { unit: "Reihen", mistakes: divMistakes(n, per, [mw(per, "Das ist die Anzahl der Teile pro Reihe.", "Gefragt ist jetzt die Anzahl der Reihen: Wie oft passt eine Reihe in das ganze Puzzle?", "sw.sach-reihen")]) }))],
            `Teile die Gesamtzahl ${fmt(n)} durch die Reihenlänge aus Schritt 1.`,
            `${fmt(n)} : ${per} = ${rows}`,
            [wl(`Die Anzahl der Reihen ist ${fmt(n)} : ${per}.`), ...divLines(n, per, `${fmt(n)} : ${per} = **${rows} Reihen**`)]),
            hintRetry: divStartRetry(n, per) },
        ],
      };
    }
  }
  if (kind === "dogge") {
    const kg = pick(rng, [360, 420, 480, 540, 600]);
    const g = pick(rng, [60, 75, 80, 90, 120]);
    if ((kg * 1000) % g !== 0) return schriftlDivSach(3, rng);
    const grams = kg * 1000;
    return {
      context: "sach3: dogge",
      intro: [text(`Eine Deutsche Dogge frisst etwa ${kg} kg Futter im Jahr. Ein Chihuahua frisst etwa ${g} g am Tag.`)],
      steps: [
        { ...step("Rechne das Futter der Dogge in Gramm um.", [text(`${kg} kg = `, num(grams, { unit: "g", mistakes: conv(kg, 1000, "kg", "g") }))], "1 kg = 1000 g", `${kg} · 1000 = ${fmt(grams)}`,
          [wl("1 kg = 1000 g."), wl(`${kg} kg = ${kg} · 1000 g = **${fmt(grams)} g**.`)]),
          hintRetry: convRetry(kg, 1000, "kg", "g") },
        { ...step("Wie viele Tage könnte der Chihuahua von dieser Futtermenge leben? Rechne schriftlich.", [text(num(grams / g, { unit: "Tage", mistakes: divMistakes(grams, g, [mw(Math.round(kg / g), "Rechne mit Gramm, nicht mit Kilogramm.", "Die Tagesmenge ist in Gramm angegeben. Nimm deshalb die Futtermenge in Gramm aus dem ersten Schritt.", "sw.sach-gramm")]) }))],
          "Teile die Futtermenge in Gramm durch die Tagesmenge.",
          `${fmt(grams)} : ${g} = ${fmt(grams / g)}`,
          [wl(`Gefragt ist, wie oft ${g} g in ${fmt(grams)} g hineinpassen: ${fmt(grams)} : ${g}.`), ...divLines(grams, g, `${fmt(grams)} : ${g} = ${fmt(grams / g)}. Das Futter reicht für **${fmt(grams / g)} Tage**.`)]),
          hintRetry: divStartRetry(grams, g) },
      ],
    };
  }
  if (kind === "garn") {
    const m = pick(rng, [12, 15, 18, 24, 30, 36]);
    const cm = pick(rng, [24, 25, 30, 40, 45, 60, 75, 80]);
    if ((m * 100) % cm !== 0) return schriftlDivSach(3, rng);
    const len = m * 100;
    return {
      context: "sach3: garn",
      intro: [text(`Eine Rolle Bastelband ist ${m} m lang. Für ein Freundschaftsband braucht Mia ${cm} cm.`)],
      steps: [
        { ...step("Rechne die Länge der Rolle in Zentimeter um.", [text(`${m} m = `, num(len, { unit: "cm", mistakes: conv(m, 100, "m", "cm") }))], "1 m = 100 cm", `${m} · 100 = ${fmt(len)}`,
          [wl("1 m = 100 cm."), wl(`${m} m = ${m} · 100 cm = **${fmt(len)} cm**.`)]),
          hintRetry: convRetry(m, 100, "m", "cm") },
        { ...step("Wie viele Freundschaftsbänder kann sie aus der Rolle machen?", [text(num(len / cm, { unit: "Bänder", mistakes: divMistakes(len, cm) }))],
          "Teile die Länge in cm durch die Länge eines Bandes.",
          `${fmt(len)} : ${cm} = ${len / cm}`,
          [wl(`Gefragt ist, wie oft ${cm} cm in ${fmt(len)} cm hineinpassen: ${fmt(len)} : ${cm}.`), wl(divMentalWhy(len, cm)), wl(`Mia kann **${len / cm} Bänder** machen.`)]),
          hintRetry: divStartRetry(len, cm) },
      ],
    };
  }
  const liters = pick(rng, [6, 9, 12, 15, 18, 24]);
  const ml = pick(rng, [150, 200, 250, 300]);
  if ((liters * 1000) % ml !== 0) return schriftlDivSach(3, rng);
  const total = liters * 1000;
  return {
    context: "sach3: saft",
    intro: [text(`Für das Sportfest gibt es ${liters} Liter Apfelschorle. Ein Becher fasst ${ml} ml.`)],
    steps: [
      { ...step("Rechne in Milliliter um.", [text(`${liters} l = `, num(total, { unit: "ml", mistakes: conv(liters, 1000, "l", "ml") }))], "1 l = 1000 ml", `${liters} · 1000 = ${fmt(total)}`,
        [wl("1 l = 1000 ml."), wl(`${liters} l = ${liters} · 1000 ml = **${fmt(total)} ml**.`)]),
        hintRetry: convRetry(liters, 1000, "l", "ml") },
      { ...step("Wie viele Becher können gefüllt werden?", [text(num(total / ml, { unit: "Becher", mistakes: divMistakes(total, ml) }))],
        "Teile die Menge in ml durch den Inhalt eines Bechers.",
        `${fmt(total)} : ${ml} = ${total / ml}`,
        [wl(`Gefragt ist, wie oft ${ml} ml in ${fmt(total)} ml hineinpassen: ${fmt(total)} : ${ml}.`), wl(divMentalWhy(total, ml)), wl(`Es können **${total / ml} Becher** gefüllt werden.`)]),
        hintRetry: divStartRetry(total, ml) },
    ],
  };
}

export const divBlocks: BlockDef[] = [
  block("ueberschlag-division", ueberschlagDivision),
  block("schriftl-div-einstellig", schriftlDivEinstellig),
  block("schriftl-div-mehrstellig", schriftlDivMehrstellig),
  block("schriftl-div-rest", schriftlDivRest),
  block("schriftl-div-probe", schriftlDivProbe),
  block("schriftl-div-nullen", schriftlDivNullen),
  block("schriftl-div-fehler", schriftlDivFehler),
  block("schriftl-div-zahlenraetsel", schriftlDivZahlenraetsel),
  block("schriftl-div-rest-deuten", schriftlDivRestDeuten),
  block("schriftl-div-sachaufgaben", schriftlDivSach),
];
