// Kapitel 2.7: Schriftliches Subtrahieren (aus k2b-schriftlich.ts aufgeteilt).
// Verfahrenswahl (sub): Schlüssel-Fassung „ee“ = Ergänzen mit Erweitern (Ausgabe unverändert), „ae“ = Abziehen mit
// Entbündeln. Verfahrensabhängig sind nur Texte, Notation und bei mehreren Subtrahenden der Aufbau (erst addieren, dann
// die Summe entbündeln; Niveau 1 gibt die Summe vor) – Zufallszahlen und Antworten außerhalb der Rechenschemata sind gleich.

import type { BlockDef, Inline, Level, Mistake, Rng } from "../types";
import { fmt, NAMES, pick, randInt, sample, text } from "./util-k1a";
import { stepEnd } from "./util-k2a";
import { byMethod, useMethod } from "@schule/luecken/src/content/methods";
import { keyless } from "@schule/luecken/src/content/helpers";
import { heightProfile } from "@schule/luecken/src/content/sketchkit";
import { AE_INTRO, aeColumnText, aeExplain, aeNotes, aeSchema, kidAeNotes, type SubInfo } from "./util-k2b";
import { addBuild, addInfo, addSchema, carryCount, subBuild, column, dAt, digitsOf, lenOf, MINUS, mod10, multiFixed, PLACE, place, randDigits, roundTo, shown, singleShuffled, stepOf as step, subInfo, subSchema, sumOf, yesNo, type Draft, addWorked, colName, digitGapsWithWrong, mw, packLines, subWorked, wl, subDigitMistakesW } from "./util-k2b";
import { addWhole, at2, atLeast4, block, cellsWithHoles, chance, countSolutions, estMistakes, fromDigits, hybridCells, kidSubtract, mixedChoice, num, numberWith, optMistakes, placeDat, placeName, plainNumber, plusJoin, ROUND_RULE, roundLine, roundMistakes, selW, subWhole, withDigits, zerosMistake } from "./k2b-schriftlich-shared";

// ===========================================================================
// 2.7 Schriftlich subtrahieren

const minusJoin = (m: number, subs: readonly number[]) => [m, ...subs].map(fmt).join(" − ");

/** Kurzer Lösungsweg einer Subtraktion im Ergänzungsverfahren. */
function subExplain(m: number, subs: readonly number[], max = 3): string {
  if (subs.length === 1 && useMethod("sub") === "ae") return aeExplain(m, subs[0], max);
  const info = subInfo(m, subs);
  const cols: string[] = [];
  for (let i = 0; i < Math.min(max, lenOf(m)); i++) {
    const r = mod10(dAt(m, i) - info.need[i]);
    const target = info.need[i] + r;
    const parts = subs.filter((x) => lenOf(x) > i).map((x) => dAt(x, i));
    if (info.carryIn[i]) parts.push(info.carryIn[i]);
    const lower = parts.length > 1 ? `${parts.join(" + ")} = ${info.need[i]}` : `${info.need[i]}`;
    cols.push(`${placeName(i)}: ${lower}, bis ${target} fehlen ${r}${target >= 10 ? ` (${Math.floor(target / 10)} weiter)` : ""}`);
  }
  const more = lenOf(m) > max ? " …" : "";
  return `${cols.join("; ")}${more} → ${fmt(info.diff)}`;
}

/** Kurztext einer Subtraktionsspalte im Ergänzungsverfahren: „4 + Übertrag 1 = 5, von 5 bis 12 fehlen 7“ */
function subColumnText(m: number, subs: readonly number[], info: ReturnType<typeof subInfo>, i: number): string {
  if (subs.length === 1 && useMethod("sub") === "ae") return aeColumnText(m, subs[0], i, info);
  const top = dAt(m, i);
  const lows = subs.filter((x) => lenOf(x) > i).map((x) => dAt(x, i));
  const c = info.carryIn[i];
  const need = info.need[i];
  const r = mod10(top - need);
  if (!lows.length && !c) return `unten steht nichts, also bleibt ${top}`;
  const terms = [...lows.map(String), ...(c ? [`Übertrag ${c}`] : [])];
  return `${terms.length > 1 ? `${terms.join(" + ")} = ${need}, ` : ""}von ${need} bis ${need + r} fehlen ${r}`;
}

/** Fehler bei einer fehlenden Ziffer der Subtraktion m − s: row 0 = Minuend, 1 = Subtrahend, 2 = Ergebnis */
function subHoleMistakes(m: number, s: number, info: ReturnType<typeof subInfo>, row: number, i: number, x: number): Mistake[] {
  if (row === 2) return subDigitMistakesW(m, [s], info, i, x);
  if (useMethod("sub") === "ae") return aeHoleMistakes(m, s, info, row, i, x);
  const t = dAt(m, i);
  const si = dAt(s, i);
  const c = info.carryIn[i];
  const r = dAt(m - s, i);
  const col = colName(i);
  const out: Mistake[] = [];
  const RULE = "In jeder Spalte gilt: untere Ziffer + Übertrag + Ergebnisziffer = obere Ziffer – oder, wenn es über 10 hinausgeht, die nächste Zahl über 10 mit dieser Einerziffer. Dann geht 1 als Übertrag nach links.";
  if (row === 1) {
    const known = c + r;
    if (c > 0) out.push(mw(mod10(x + c), at2(i, "Denk an den Übertrag in dieser Spalte."),
      `In der ${col} kommt ein Übertrag aus der ${colName(i - 1)} zur unteren Ziffer dazu. ${RULE}`, "ss.hole-uebertrag"));
    if (c === 0 && i > 0) out.push(mw(mod10(x - 1), at2(i, "In diese Spalte kommt kein Übertrag."),
      `In der ${colName(i - 1)} musste nicht über 10 hinaus ergänzt werden. Deshalb kommt in der ${col} kein Übertrag dazu.`, "ss.uebertrag-zu-viel"));
    if (known > t && known - t !== x) out.push(mw(known - t, at2(i, "Die Ergänzung geht hier über 10."),
      `${c ? "Übertrag und Ergebnisziffer ergeben" : "Die Ergebnisziffer ist"} schon mehr als die ${t} oben. Also wurde in dieser Spalte über 10 hinaus ergänzt. ${RULE}`, "sl.ergaenzung-zehn"));
  } else {
    const sum = (lenOf(s) > i ? si : 0) + c + r;
    if (c > 0) out.push(mw(mod10(x - c), at2(i, "Denk an den Übertrag in dieser Spalte."),
      `In der ${col} kommt ein Übertrag zur unteren Ziffer dazu. Die obere Ziffer findest du so: untere Ziffer + Übertrag + Ergebnisziffer.`, "ss.hole-uebertrag"));
    if (c === 0 && i > 0) out.push(mw(mod10(x + 1), at2(i, "In diese Spalte kommt kein Übertrag."),
      `In der ${colName(i - 1)} musste nicht über 10 hinaus ergänzt werden. Deshalb kommt in der ${col} kein Übertrag dazu.`, "ss.uebertrag-zu-viel"));
    if (sum >= 10) out.push(mw(sum, at2(i, "In jedes Kästchen kommt nur eine Ziffer."),
      "Untere Ziffer, Übertrag und Ergebnisziffer ergeben zusammen eine zweistellige Zahl. Oben steht nur ihre Einerziffer – die Zehnerziffer ist der Übertrag für die nächste Spalte.", "sw.zwei-ziffern"));
    if (lenOf(s) > i && Math.abs(r - si) !== x) out.push(mw(Math.abs(r - si), at2(i, "Oben fehlt die Ziffer: Rechne untere Ziffer + Übertrag + Ergebnisziffer."),
      "Bei der Subtraktion gilt: untere Zahl + Ergebnis = obere Zahl. Die obere Ziffer findest du also, indem du untere Ziffer, Übertrag und Ergebnisziffer addierst.", "sl.ergaenzung"));
  }
  const used = new Set(out.map((mm) => mm.value));
  const v = used.has(mod10(x + 1)) ? mod10(x - 1) : mod10(x + 1);
  out.push(mw(v, at2(i, "Prüfe diese Spalte noch einmal."), `Rechne die ${col} noch einmal nach. ${RULE}`, "sl.ergaenzung"));
  return out;
}

/** Lösungszeile für eine fehlende Ziffer der Subtraktion m − s */
function subHoleLine(m: number, s: number, info: ReturnType<typeof subInfo>, row: number, i: number): string {
  if (useMethod("sub") === "ae") return aeHoleLine(m, s, info, row, i);
  const t = dAt(m, i);
  const has = lenOf(s) > i;
  const si = dAt(s, i);
  const c = info.carryIn[i];
  const r = dAt(m - s, i);
  const need = si + c;
  const sum = need + r;
  const head = `**${PLACE[i]}:**`;
  const carryOut = sum >= 10 ? ", und 1 geht als Übertrag nach links" : "";
  if (row === 2) return `${head} ${has && c ? `${si} + Übertrag ${c} = ${need}. ` : ""}Von ${need} bis ${sum} fehlen **${r}**${carryOut}.`;
  if (row === 1) return `${head} Oben steht ${t}, das Ergebnis ist ${r}${c ? `, dazu kommt der Übertrag ${c}` : ""}. ${c ? `${r} + ${c} = ${c + r}. ` : ""}${c + r > t ? `Das ist mehr als ${t}, also wurde bis ${t + 10} ergänzt. ` : ""}Von ${c + r} bis ${sum} fehlen **${si}**.`;
  const terms = [...(has ? [String(si)] : []), ...(c ? [`Übertrag ${c}`] : []), String(r)];
  return `${head} ${terms.join(" + ")} = ${sum}. Oben steht also **${sum % 10}**${carryOut}.`;
}

/** Text je Subtraktionsverfahren: Ergänzen (Schlüssel-Fassung) oder Entbündeln */
const bySub = <T = string>(ee: T, ae: T): T => byMethod<"sub", T>("sub", { ee, ae });
/** Tipp „Wie rechnet man schriftlich minus?“ passend zum Verfahren, mit den Zahlen der Aufgabe */
const subHint = (m: number, s: number) => bySub(
  `Ergänze bei den Einern von ${fmt(m)} und ${fmt(s)}: Wie viel fehlt von ${dAt(s, 0)} bis ${dAt(m, 0)}?`,
  `Beginne bei den Einern: ${dAt(s, 0)} von ${dAt(m, 0)} abziehen. Geht das?`);
/** Tipp beim Fehlerfinden: prüfen, ohne den Fehler zu nennen */
const neutralHint = (m: number, s: number, name: string) =>
  `Prüfe bei ${name}: Stehen ${fmt(m)} und ${fmt(s)} stellengerecht? Rechne dann die Einer nach.`;

/** Zweiter Tipp: die Einerspalte einer Subtraktion mit den Zahlen der Aufgabe */
const subUnitsRetry = (m: number, s: number) => bySub(
  `Beginne bei den Einern: ${dAt(s, 0)} + ? = ${dAt(m, 0)}. ${dAt(m, 0) >= dAt(s, 0) ? `Es fehlen ${dAt(m, 0) - dAt(s, 0)}.` : `Es geht über 10, denn ${dAt(s, 0)} ist größer als ${dAt(m, 0)}.`}`,
  `Beginne bei den Einern: ${dAt(s, 0)} von ${dAt(m, 0)} abziehen. ${dAt(m, 0) >= dAt(s, 0) ? "Das passt, du trägst die Einerziffer der Lösung direkt ein." : "Das geht nicht, also entbündelst du bei der nächsten Ziffer links."}`);

/** Zweiter Tipp: die Einerspalte einer Subtraktion mit mehreren Subtrahenden */
const subManyUnitsRetry = (m: number, subs: readonly number[]) => {
  const u = subs.map((x) => dAt(x, 0));
  const s = sumOf(u);
  return `Einer zuerst: ${u.join(" + ")} = ${s}. ${s <= dAt(m, 0) ? `Das passt in ${dAt(m, 0)}, du ziehst direkt ab.` : `Das ist mehr als ${dAt(m, 0)}, also wird entbündelt.`}`;
};

/** Zweiter Tipp: die Einerspalte einer Addition mit den Zahlen der Aufgabe */
const addUnitsRetry = (nums: readonly number[]) => {
  const s = sumOf(nums.map((n) => dAt(n, 0)));
  return `Beginne bei den Einern: ${nums.map((n) => dAt(n, 0)).join(" + ")} = ${s}. ${s >= 10 ? `Die Einerziffer bleibt, ${Math.floor(s / 10)} nimmst du mit.` : "Diese Summe kommt in die Einerstelle."}`;
};

/**
 * Arbeitsauftrag der Rechenaufgaben im Aufbau-Gitter: Übertrag bzw. Entbündeln sind freiwillig und kommen dorthin, wo das Verfahren
 * es verlangt (Verfahrenswahl sub). Der Fingerabdruck bleibt der der früheren Anweisung (keyInstruction „Subtrahiere schriftlich.“).
 */
const SUB_NOTE_INSTRUCTION = (): string => bySub(
  "Subtrahiere schriftlich. Den Übertrag kannst du in das kleine Kästchen unter der nächsten Spalte schreiben.",
  "Subtrahiere schriftlich. Ist eine obere Ziffer zu klein, tippe sie an: Dann entbündelst du, und die kleine 10 erscheint.");
const NOTE_ADD_INSTRUCTION = (): string => byMethod<"add", string>("add", {
  unten: " Den Übertrag kannst du in das kleine Kästchen unter der nächsten Spalte schreiben.",
  oben: " Den Übertrag kannst du in das kleine Kästchen oben über der nächsten Spalte schreiben.",
});

// Ziffernlücken beim Entbündeln --------------------------------------------------------
// Je Spalte: obere Zahl nach dem Entbündeln − untere Ziffer = Ergebnisziffer. dec = Spalte hat 1 nach rechts abgegeben
// (= Übertrag beim Ergänzen), ten = Spalte hat selbst entbündelt. Fehlerwerte wie beim Ergänzen, Texte zum Entbündeln.

const AE_RULE = "In jeder Spalte gilt: obere Zahl − untere Ziffer = Ergebnisziffer. Ist die obere Ziffer zu klein, wurde entbündelt: Oben stehen dann 10 mehr, und links daneben ist die Ziffer um 1 kleiner.";

function aeHoleMistakes(m: number, s: number, info: SubInfo, row: number, i: number, x: number): Mistake[] {
  const t = dAt(m, i);
  const si = dAt(s, i);
  const c = info.carryIn[i];
  const r = dAt(m - s, i);
  const col = colName(i);
  const out: Mistake[] = [];
  if (row === 1) {
    if (c > 0) out.push(mw(mod10(x + c), at2(i, "Denk daran: Oben ist hier 1 weniger."),
      `Für die ${colName(i - 1)} wurde entbündelt: Die ${col} hat 1 abgegeben, ihre obere Ziffer ist also kleiner. ${AE_RULE}`, "ss.hole-uebertrag"));
    if (c === 0 && i > 0) out.push(mw(mod10(x - 1), at2(i, "Diese Spalte hat nichts abgegeben."),
      `In der ${colName(i - 1)} musste nicht entbündelt werden. Deshalb bleibt die obere Ziffer der ${col}, wie sie ist.`, "ss.uebertrag-zu-viel"));
    const known = c + r;
    if (known > t && known - t !== x) out.push(mw(known - t, at2(i, "Hier wurde entbündelt."),
      `Die Ergebnisziffer ist größer als das, was oben übrig ist. Also wurde in dieser Spalte entbündelt – oben stehen 10 mehr. ${AE_RULE}`, "sl.ergaenzung-zehn"));
  } else {
    const sum = (lenOf(s) > i ? si : 0) + c + r;
    if (c > 0) out.push(mw(mod10(x - c), at2(i, "Denk daran: Diese Stelle hat beim Entbündeln 1 abgegeben."),
      `Für die ${colName(i - 1)} wurde entbündelt. Vor dem Abgeben war die obere Ziffer also größer: Ergebnisziffer + untere Ziffer + die abgegebene 1.`, "ss.hole-uebertrag"));
    if (c === 0 && i > 0) out.push(mw(mod10(x + 1), at2(i, "Diese Spalte hat nichts abgegeben."),
      `In der ${colName(i - 1)} musste nicht entbündelt werden. Deshalb hat die ${col} nichts abgegeben.`, "ss.uebertrag-zu-viel"));
    if (sum >= 10) out.push(mw(sum, at2(i, "In jedes Kästchen kommt nur eine Ziffer."),
      "Ergebnisziffer und untere Ziffer ergeben zusammen eine zweistellige Zahl. Dann wurde in dieser Spalte entbündelt: Oben steht nur ihre Einerziffer – die 10 kam von links.", "sw.zwei-ziffern"));
    if (lenOf(s) > i && Math.abs(r - si) !== x) out.push(mw(Math.abs(r - si), at2(i, "Oben fehlt die Ziffer: Rechne Ergebnisziffer + untere Ziffer."),
      "Bei der Subtraktion gilt: Ergebnis + untere Zahl = obere Zahl. Die obere Ziffer findest du also, indem du Ergebnisziffer und untere Ziffer addierst.", "sw.ergaenzung"));
  }
  const used = new Set(out.map((mm) => mm.value));
  const v = used.has(mod10(x + 1)) ? mod10(x - 1) : mod10(x + 1);
  out.push(mw(v, at2(i, "Prüfe diese Spalte noch einmal."), `Rechne die ${col} noch einmal nach. ${AE_RULE}`, "sw.ergaenzung"));
  return out;
}

function aeHoleLine(m: number, s: number, info: SubInfo, row: number, i: number): string {
  const notes = aeNotes(m, s, info);
  const t = dAt(m, i);
  const has = lenOf(s) > i;
  const si = dAt(s, i);
  const dec = notes.dec[i];
  const ten = notes.ten[i];
  const nine = dec && ten && t === 0;
  const a = nine ? 9 : dec ? t - 1 : t;
  const eff = nine ? 9 : a + (ten && !nine ? 10 : 0);
  const r = dAt(m - s, i);
  const head = `**${PLACE[i]}:**`;
  const now = nine ? "Aus der 0 oben wurde beim Entbündeln 9. " : dec ? `Oben stand ${t}, nach dem Abgeben ${a}. ` : "";
  const own = ten && !nine ? `${a} − ${si} geht nicht, also wurde entbündelt: ${eff} − ${si}` : `${eff} − ${si}`;
  if (row === 2) return `${head} ${now}${own} = **${r}**.`;
  if (row === 1) return `${head} ${now}${ten && !nine ? `Das Ergebnis ${r} ist größer als ${a}, also wurde entbündelt: oben ${eff}. ` : ""}${eff} − ${r} = **${si}**.`;
  const terms = [String(r), ...(has ? [String(si)] : []), ...(dec ? ["die abgegebene 1"] : [])];
  const sum = r + (has ? si : 0) + (dec ? 1 : 0);
  return `${head} ${terms.join(" + ")} = ${sum}. Oben steht also **${sum % 10}**${sum >= 10 ? " – hier wurde entbündelt, die 10 kam von links" : ""}.`;
}

// ueberschlag-subtraktion --------------------------------------------------------

function ueberschlagSubtraktion(level: Level, rng: Rng): Draft {
  if (level === 1) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const a = randInt(rng, 420, 989);
      const b = randInt(rng, 110, a - 160);
      if ([a, b].some((n) => n % 100 === 0 || n % 100 === 50)) continue;
      const [ra, rb] = [roundTo(a, 100), roundTo(b, 100)];
      if (ra - rb <= 0) continue;
      return {
        intro: [text(`Überschlage ${fmt(a)} − ${fmt(b)}.`)],
        steps: [
          { ...step("Runde beide Zahlen auf Hunderter.",
            [text(`${fmt(a)} ≈ `, num(ra, { mistakes: roundMistakes(a, 100, "Hunderter") }), `      ${fmt(b)} ≈ `, num(rb, { mistakes: roundMistakes(b, 100, "Hunderter") }))],
            `Schau bei ${fmt(a)} und ${fmt(b)} auf die Zehnerziffer. Ab 5 rundest du auf.`,
            `${fmt(a)} ≈ ${fmt(ra)}, ${fmt(b)} ≈ ${fmt(rb)}`,
            [wl(ROUND_RULE("Hunderter")), wl(roundLine(a, 100)), wl(roundLine(b, 100))]),
            hintRetry: (() => {
              const [aufA, aufB] = [dAt(a, 1) >= 5, dAt(b, 1) >= 5];
              return `Die Zehnerziffer von ${fmt(a)} ist ${dAt(a, 1)}, die von ${fmt(b)} ist ${dAt(b, 1)}. Bei ${fmt(a)} rundest du ${aufA ? "auf" : "ab"}, bei ${fmt(b)} ${aufA === aufB ? "ebenfalls " : ""}${aufB ? "auf" : "ab"}.`;
            })() },
          step("Rechne mit den gerundeten Zahlen.",
            [text(`${fmt(a)} − ${fmt(b)} ≈ ${fmt(ra)} − ${fmt(rb)} = `, num(ra - rb, { mistakes: [...estMistakes([a, b], [ra, rb], "Hunderter", "−"), zerosMistake((ra - rb) / 100, "Hunderter")] }))],
            `Wie viele Hunderter bleiben von ${fmt(ra)} übrig, wenn du ${fmt(rb)} abziehst?`,
            `${fmt(ra)} − ${fmt(rb)} = ${fmt(ra - rb)}`,
            [wl(`Rechne nur mit den gerundeten Zahlen: ${fmt(ra)} − ${fmt(rb)}.`),
              wl(`Das sind ${ra / 100} Hunderter − ${rb / 100} Hunderter = ${(ra - rb) / 100} Hunderter, also **${fmt(ra - rb)}**.`),
              wl(`Zum Vergleich: Genau sind es ${fmt(a - b)}. Der Überschlag liegt nah dran.`)]),
        ],
      };
    }
  }
  for (let attempt = 0; attempt < 300; attempt++) {
    const unit = level === 2 ? 100 : 1000;
    const name = level === 2 ? "Hunderter" : "Tausender";
    const m = level === 2 ? randInt(rng, 2100, 9900) : randInt(rng, 21_000, 98_000);
    const subs = level === 2 ? [randInt(rng, 400, m - 900)] : Array.from({ length: randInt(rng, 2, 3) }, () => randInt(rng, 1100, Math.floor(m / 3.5)));
    const all = [m, ...subs];
    if (all.some((n) => n % unit === 0 || (n % unit) * 2 === unit)) continue;
    const rs = all.map((n) => roundTo(n, unit));
    const est = rs[0] - sumOf(rs.slice(1));
    if (est <= 0 || m - sumOf(subs) <= 0) continue;
    const parts: Inline[] = [`${minusJoin(m, subs)} ≈ `];
    all.forEach((n, k) => { if (k) parts.push(" − "); parts.push(num(rs[k], { mistakes: roundMistakes(n, unit, name) })); });
    parts.push(" = ", num(est, { mistakes: estMistakes(all, rs, name, "−", unit) }));
    return {
      steps: [{ ...step(`Mache eine Überschlagsrechnung. Runde dazu alle Zahlen auf ${name}.`, [text(...parts)],
        `Schau bei ${fmt(all[0])} auf die Ziffer rechts neben der ${name}stelle. Ab 5 rundest du auf.`,
        `${rs.map(fmt).join(" − ")} = ${fmt(est)}`,
        [wl(ROUND_RULE(name)), ...packLines(all.map((n) => roundLine(n, unit)), 3).map((t) => wl(t)),
          wl(`Rechne im Kopf mit den gerundeten Zahlen: ${rs.map(fmt).join(" − ")} = **${fmt(est)}**. (Genau: ${fmt(m - sumOf(subs))})`)]),
        hintRetry: `Beginne bei ${fmt(all[0])}: Die Ziffer rechts neben der ${name}stelle ist ${dAt(all[0], unit === 1000 ? 2 : 1)}. Damit ${dAt(all[0], unit === 1000 ? 2 : 1) >= 5 ? "rundest du auf" : "rundest du ab"}, bei den anderen Zahlen genauso.` }],
    };
  }
  return ueberschlagSubtraktion(1, rng);
}

// schriftl-sub-einfach --------------------------------------------------------

function schriftlSubEinfach(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const m = numberWith(3, (i) => randInt(rng, i === 2 ? 3 : 1, 9));
    const s = numberWith(3, (i) => randInt(rng, i === 2 ? 1 : 0, i === 2 ? dAt(m, i) - 1 : dAt(m, i)));
    return {
      steps: [{ ...step("Subtrahiere schriftlich.", [subBuild(m, [s], { carry: "none", result: "gap", why: true })],
        bySub(
          `Wie viel fehlt bei den Einern von ${dAt(s, 0)} bis ${dAt(m, 0)}?`,
          `Ziehe bei den Einern ${dAt(s, 0)} von ${dAt(m, 0)} ab.`),
        subExplain(m, [s]),
        subWorked(m, [s])) }],
    };
  }
  for (let attempt = 0; attempt < 400; attempt++) {
    let m: number;
    let s: number;
    if (level === 2) {
      m = plainNumber(rng, 4);
      s = plainNumber(rng, pick(rng, [3, 4, 4]));
    } else {
      // sechsstellig mit Nullen im Minuenden
      const ds = digitsOf(randDigits(rng, 6));
      for (const k of sample(rng, [1, 2, 3, 4, 5], randInt(rng, 2, 3))) ds[k] = 0;
      m = Number(ds.join(""));
      s = plainNumber(rng, pick(rng, [5, 6, 6]));
    }
    if (s >= m || m - s < m / 8) continue;
    const info = subInfo(m, [s]);
    if (carryCount(info) < (level === 2 ? 2 : 3)) continue;
    return {
      steps: [{ ...step(SUB_NOTE_INSTRUCTION(),
        [subBuild(m, [s], { carry: "none", result: "gap", why: true })],
        level === 2
          ? bySub(`Prüfe bei ${fmt(m)} − ${fmt(s)}, welche obere Ziffer zu klein ist. Schreibe den Übertrag ins Kästchen darunter.`, `Prüfe bei ${fmt(m)} − ${fmt(s)}, welche obere Ziffer zu klein ist. Tippe sie an, dann erscheint die 10.`)
          : bySub(`Bei ${fmt(m)} steht eine 0. Ergänze bis ${dAt(m, 0) + 10}?`, `Bei ${fmt(m)} steht eine 0. Bei welcher Ziffer links daneben entbündelst du?`),
        subExplain(m, [s]),
        subWorked(m, [s], level === 3 ? { intro: bySub("Schreibe die Zahlen stellengerecht untereinander. Steht oben eine 0, ergänzt du bis 10 (mit Übertrag bis 11, 12 …) – dann kommt 1 als Übertrag in die nächste Spalte.", "Schreibe die Zahlen stellengerecht untereinander. Steht oben eine 0, kann sie nichts abgeben: Du entbündelst bei der nächsten Ziffer links, die keine 0 ist – jede 0 dazwischen wird zur 9.") } : {})), keyInstruction: "Subtrahiere schriftlich.", hintRetry: subUnitsRetry(m, s) }],
    };
  }
  return schriftlSubEinfach(1, rng);
}

// schriftl-sub-mehrere --------------------------------------------------------

function schriftlSubMehrere(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 400; attempt++) {
    const count = level === 1 ? 2 : level === 2 ? 3 : randInt(rng, 4, 5);
    const m = level === 3 ? plainNumber(rng, pick(rng, [5, 6])) : plainNumber(rng, 4);
    const maxSub = Math.floor((m * 0.85) / count);
    const subs = Array.from({ length: count }, () => {
      const digits = Math.min(lenOf(maxSub), pick(rng, level === 3 ? [3, 4, 4, 5] : [2, 3, 3]));
      return plainNumber(rng, digits);
    });
    const total = sumOf(subs);
    if (total >= m * 0.9 || subs.some((x) => x > maxSub * 1.6)) continue;
    const info = subInfo(m, subs);
    if (!info.carryIn.some((c) => c >= 2) && level >= 2) continue;
    if (carryCount(info) < 2) continue;
    // Entbündeln: erst die Subtrahenden addieren, dann die Summe entbündeln (keine Zufallszahlen in diesem Zweig)
    if (useMethod("sub") === "ae") return subMehrereAe(level, rng, m, subs);
    // Ausgangsaufgabe über dem Gitter (zählt nicht zum Fingerabdruck)
    const start = keyless(text(`Berechne ${minusJoin(m, subs)}.`));
    if (level < 3) {
      return {
        steps: [{ ...step(level === 1 ? "Subtrahiere schriftlich." : SUB_NOTE_INSTRUCTION(), [start, subBuild(m, subs, { carry: level === 1 ? "show" : "none", result: "gap", why: true })],
          `Addiere zuerst die unteren Ziffern von ${minusJoin(m, subs)} in der Einerspalte.`,
          subExplain(m, subs, 2),
          subWorked(m, subs)),
          keyInstruction: level === 1 ? "Subtrahiere schriftlich. Die Überträge stehen schon als Hilfe da." : "Subtrahiere schriftlich.",
          hintRetry: subManyUnitsRetry(m, subs),
          // Stufe 1 geführt: Der Tipp zeigt, wo die Überträge stehen (früher fest im Gitter)
          ...(level === 1 ? { hintShow: [subSchema(m, subs, { carry: "show", result: "show", rowCells: [null, ...subs.map(() => null), []] })] } : {}) }],
      };
    }
    const name = pick(rng, NAMES);
    return {
      steps: [
        { ...step(SUB_NOTE_INSTRUCTION(), [start, subBuild(m, subs, { carry: "none", result: "gap", why: true })],
          `Addiere zuerst die unteren Ziffern von ${minusJoin(m, subs)}.${Math.max(0, ...info.carryIn) >= 3 ? " Gehen auch 2 oder 3 als Übertrag nach links?" : Math.max(0, ...info.carryIn) === 2 ? " Geht auch 2 als Übertrag nach links?" : " Welche Überträge gehen nach links?"}`,
          subExplain(m, subs, 2),
          subWorked(m, subs)), keyInstruction: "Subtrahiere schriftlich.", hintRetry: subManyUnitsRetry(m, subs) },
        { ...step(`${name} rechnet anders: erst alle Subtrahenden addieren, dann einmal subtrahieren. Rechne so zur Kontrolle.`,
          [text("Summe der Subtrahenden: ", num(total, { mistakes: [
            ...subs.slice(0, 2).map((x) => mw(total - x, `Du hast ${fmt(x)} vergessen.`, `Addiere alle ${subs.length} Zahlen, die abgezogen werden. Zähle nach, ob jede dabei ist.`, "sw.subtrahend-summe")),
            ...addWhole(subs)] })),
          text(`${fmt(m)} − ${fmt(total)} = `, num(m - total, { mistakes: [
            mw(m - sumOf(subs.slice(1)), "Nimm die Summe aller Subtrahenden.", `Hier ziehst du die Summe aller Zahlen ab, die du in der Zeile darüber ausgerechnet hast – nicht nur einen Teil davon.`, "sw.subtrahend-summe"),
            ...subWhole(m, total)] }))],
          `Addiere zuerst ${plusJoin(subs)}. Ergänzt das Ergebnis die Rechnung oben?`,
          `${plusJoin(subs)} = ${fmt(total)}; ${fmt(m)} − ${fmt(total)} = ${fmt(m - total)} – beide Wege liefern dasselbe.`,
          [wl(`Addiere zuerst alle Zahlen, die abgezogen werden: ${plusJoin(subs)} = **${fmt(total)}**.`, addSchema(subs, { carry: "show", result: "show" })),
            wl(`Ziehe diese Summe einmal ab: ${fmt(m)} − ${fmt(total)} = **${fmt(m - total)}**.`),
            wl("Beide Wege liefern dasselbe Ergebnis – die Rechnung oben stimmt.")]),
          hintRetry: addUnitsRetry(subs) },
      ],
    };
  }
  return schriftlSubMehrere(1, rng);
}

/**
 * Mehrere Subtrahenden beim Entbündeln (Entscheidung der Lehrkraft, PLAN-SCHRIFTLICH-DYNAMISCH Abschnitt 4): zwei echte
 * Aufgabenschritte unter der Ausgangsaufgabe (intro): 1. alle Subtrahenden schriftlich addieren (Additions-Gitter mit Übertrag-
 * Kästchen), 2. die Summe von der Zahl abziehen (Entbündeln, Notizen frei). Stufe 1 gibt im Tipp die Notation vor. Diese Fassung
 * hat zwei Schritte, die Ergänzen-Fassung (Schlüssel-Fassung) einen (Stufe 3: zwei) – sie hängt nur an Task.alt. Die Zufallszahlen
 * sind gleich; auf Stufe 3 zieht auch dieser Zweig den Namen (Zufallsverbrauch gleich).
 */
function subMehrereAe(level: Level, rng: Rng, m: number, subs: number[]): Draft {
  const total = sumOf(subs);
  const d = m - total;
  // Fehler beim Addieren: eine Zahl vergessen
  const wrongs = subs.slice(0, 2).map((x) => mw(total - x, `Du hast ${fmt(x)} vergessen.`, `Addiere alle ${subs.length} Zahlen, die abgezogen werden. Zähle nach, ob jede dabei ist.`, "sw.subtrahend-summe"));
  if (level === 3) pick(rng, NAMES); // wie die Ergänzen-Fassung (dort: Name für den Kontrollschritt)
  const first = {
    ...step(`Addiere zuerst alle Zahlen, die abgezogen werden.${NOTE_ADD_INSTRUCTION()}`,
      [addBuild(subs, { carry: "none", result: "gap", why: true, wrongs })],
      `Addiere zuerst die Einer von ${plusJoin(subs)}.${Math.max(0, ...addInfo(subs).carryIn) >= 3 ? " Gehen auch 2 oder 3 als Übertrag nach links?" : Math.max(0, ...addInfo(subs).carryIn) === 2 ? " Geht auch 2 als Übertrag nach links?" : " Welche Überträge gehen nach links?"}`,
      `${plusJoin(subs)} = ${fmt(total)}`,
      addWorked(subs, { intro: `Bei mehreren Subtrahenden addierst du zuerst alle Zahlen, die abgezogen werden: ${plusJoin(subs)}.`, result: `Die Summe ist **${fmt(total)}**.` })),
    keyInstruction: "Addiere zuerst alle Zahlen, die abgezogen werden.",
    ...(sumOf(subs.map((x) => dAt(x, 0))) >= 10 ? { hintRetry: addUnitsRetry(subs) } : {}),
    ...(level === 1 ? { hintShow: [addSchema(subs, { carry: "show", result: "show", rowCells: [...subs.map(() => null), []] })] } : {}),
  };
  const second = {
    ...step(`Ziehe die Summe ${fmt(total)} von ${fmt(m)} ab. ${SUB_NOTE_INSTRUCTION().replace("Subtrahiere schriftlich. ", "")}`,
      [subBuild(m, [total], { carry: "none", result: "gap", why: true })],
      `Ziehe ${fmt(total)} von ${fmt(m)} ab: Bei welcher Ziffer musst du entbündeln? Tippe sie an, dann erscheint die 10.`,
      subExplain(m, [total], 2),
      subWorked(m, [total], { intro: `Die Summe ${fmt(total)} ziehst du auf einmal ab – das ist dasselbe, wie jede Zahl einzeln abzuziehen. ${AE_INTRO}`, result: `Ergebnis: ${minusJoin(m, subs)} = ${fmt(m)} − ${fmt(total)} = **${fmt(d)}**` })),
    keyInstruction: "Ziehe die Summe ab.",
    hintRetry: subUnitsRetry(m, total),
    ...(level === 1 ? { hintShow: [aeSchema(m, total, { carry: "show", result: "show", rowCells: [null, null, []] })] } : {}),
  };
  return { intro: [text(`Berechne ${minusJoin(m, subs)}.`)], steps: [first, second] };
}

// Hilfen für Fehler: Rechnung eines Kindes mit „Fehlern“ simulieren --------------------------

// schriftl-sub-probe --------------------------------------------------------

function subWrongResult(rng: Rng, m: number, s: number): { value: number; why: "carry" | "flip" } | null {
  const info = subInfo(m, [s]);
  const carryCols = info.carryIn.map((c, i) => (c > 0 && i < lenOf(m) ? i : -1)).filter((i) => i > 0);
  if (!carryCols.length) return null;
  if (rng() < 0.5) {
    const kid = kidSubtract(m, s, [pick(rng, carryCols)], []);
    if (!kid) return null;
    return { value: fromDigits(kid.digits), why: "carry" };
  }
  const flipCols = Array.from({ length: lenOf(m) }, (_, i) => i).filter((i) => dAt(s, i) + info.carryIn[i] > dAt(m, i));
  if (!flipCols.length) return null;
  const kid = kidSubtract(m, s, [], [pick(rng, flipCols)]);
  if (!kid) return null;
  return { value: fromDigits(kid.digits), why: "flip" };
}

function schriftlSubProbe(level: Level, rng: Rng): Draft {
  const wantWrong = rng() < 0.5;
  for (let attempt = 0; attempt < 400; attempt++) {
    const m = level === 3 ? plainNumber(rng, pick(rng, [5, 6])) : plainNumber(rng, pick(rng, [3, 4]));
    const s = plainNumber(rng, level === 3 ? lenOf(m) - pick(rng, [0, 1]) : lenOf(m) - pick(rng, [0, 0, 1]));
    if (s >= m || m - s < m / 10) continue;
    const d = m - s;
    let shownD = d;
    let why: "carry" | "flip" | "" = "";
    if (wantWrong) {
      const wrong = subWrongResult(rng, m, s);
      if (!wrong || wrong.value === d) continue;
      shownD = wrong.value;
      why = wrong.why;
    }
    const correct = shownD === d;
    const probe = shownD + s;
    const name = pick(rng, NAMES);
    return {
      intro: [text(`${name} hat gerechnet: ${fmt(m)} − ${fmt(s)} = ${fmt(shownD)}`)],
      steps: [
        { ...step("Mache die Probe: Addiere das Ergebnis und die abgezogene Zahl.", [addBuild([shownD, s], { carry: "none", result: "gap", why: true })],
          `Addiere bei der Probe ${fmt(shownD)} und ${fmt(s)}. Beginne bei den Einern.`,
          `${fmt(shownD)} + ${fmt(s)} = ${fmt(probe)}`,
          addWorked([shownD, s], { intro: `Bei der Probe rechnest du rückwärts: Ergebnis + abgezogene Zahl, also ${fmt(shownD)} + ${fmt(s)}. Schreibe die Zahlen stellengerecht untereinander.`, result: `Die Probe ergibt **${fmt(probe)}**` })),
          ...(sumOf([dAt(shownD, 0), dAt(s, 0)]) >= 10 ? { hintRetry: addUnitsRetry([shownD, s]) } : {}) },
        step(`Stimmt die Rechnung von ${name}?`, [optMistakes(yesNo(correct, "Ja, sie stimmt.", "Nein, sie ist falsch."), () => ({
          kind: "gen.probe", message: `Vergleiche das Ergebnis der Probe genau mit ${fmt(m)}.`,
          why: `Die Probe muss genau den Minuenden ${fmt(m)} ergeben – dann stimmt die Rechnung. Kommt etwas anderes heraus, ist sie falsch. Vergleiche Ziffer für Ziffer.` }))],
          `Vergleiche das Ergebnis der Probe mit ${fmt(m)}.`,
          correct ? `Die Probe ergibt ${fmt(m)}, also stimmt die Rechnung.` : `Die Probe ergibt ${fmt(probe)} statt ${fmt(m)}. Richtig ist ${fmt(d)} (Fehler: ${why === "carry" ? bySub("Übertrag vergessen", "Ziffer nach dem Entbündeln nicht verringert") : bySub("kleinere von größerer Ziffer abgezogen", "nicht entbündelt, sondern umgekehrt abgezogen")}).`,
          correct
            ? [wl(`Die Probe ergibt ${fmt(probe)} – genau der Minuend ${fmt(m)}.`), wl("Also: **Ja, die Rechnung stimmt.**")]
            : [wl(`Die Probe ergibt ${fmt(probe)}, der Minuend ist aber ${fmt(m)}.`), wl("Also: **Nein, die Rechnung ist falsch.**"), wl(`Richtig ist ${fmt(m)} − ${fmt(s)} = ${fmt(d)}. ${name} hat ${why === "carry" ? bySub("einen Übertrag vergessen", "beim Entbündeln die Ziffer links daneben nicht verringert") : bySub("in einer Spalte die kleinere von der größeren Ziffer abgezogen", "in einer Spalte nicht entbündelt, sondern die kleinere von der größeren Ziffer abgezogen")}.`)]),
      ],
    };
  }
  return schriftlSubProbe(1, rng);
}

// schriftl-sub-fehler --------------------------------------------------------

function schriftlSubFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  // Texte je Verfahren: „Übertrag vergessen“ ↔ „Nachbarziffer nicht verringert“, „kleinere von größerer“ ↔ „nicht entbündelt, umgedreht“
  const CARRY_TXT = () => bySub("Ein Übertrag wurde vergessen.", "Beim Entbündeln wurde die Ziffer links daneben nicht verringert.");
  const FLIP_TXT = () => bySub("Die kleinere Ziffer wurde von der größeren abgezogen.", "Es wurde nicht entbündelt, sondern die kleinere von der größeren Ziffer abgezogen.");
  const carryOpt = () => ({ text: CARRY_TXT(), kind: "wo.fehlerart-bestimmen", message: bySub("Prüfe die Spalten mit Übertrag – fehlt dort wirklich einer?", "Prüfe die Spalten, in denen entbündelt wurde – fehlt dort wirklich etwas?"),
    why: bySub(`Rechne bei ${name} jede Spalte nach, in der über 10 hinaus ergänzt werden muss: Wurde der Übertrag in der nächsten Spalte unten dazugezählt? Wenn ja, steckt der Fehler woanders.`, `Rechne bei ${name} jede Spalte nach, in der entbündelt werden muss: Wurde die Ziffer links daneben durchgestrichen und verringert? Wenn ja, steckt der Fehler woanders.`) });
  const flipOpt = () => ({ text: FLIP_TXT(), kind: "wo.fehlerart-bestimmen", message: bySub("Prüfe die Spalten, in denen unten die größere Ziffer steht.", "Prüfe die Spalten, in denen oben die kleinere Ziffer steht."),
    why: bySub(`Rechne die Spalten so nach, wie die Ziffern bei ${name} untereinanderstehen. Wurde dort richtig ergänzt, liegt der Fehler woanders.`, `Rechne die Spalten so nach, wie die Ziffern bei ${name} untereinanderstehen. Wurde dort richtig entbündelt, liegt der Fehler woanders.`) });
  const flipAt = (i: number) => bySub(`Bei den ${placeDat(i)} wurde die kleinere von der größeren Ziffer abgezogen.`, `Bei den ${placeDat(i)} wurde nicht entbündelt, sondern die kleinere von der größeren Ziffer abgezogen.`);
  const carryAt = (i: number, c: number) => bySub(`Bei den ${placeDat(i)} wurde der Übertrag ${c} vergessen.`, `Bei den ${placeDat(i)} wurde die obere Ziffer nach dem Entbündeln nicht verringert.`);
  for (let attempt = 0; attempt < 500; attempt++) {
    const m = plainNumber(rng, level === 3 ? pick(rng, [4, 5]) : 4);
    const s = plainNumber(rng, level === 2 ? pick(rng, [2, 3]) : lenOf(m) - pick(rng, [0, 1]));
    if (s >= m || m - s < m / 8) continue;
    const d = m - s;
    const info = subInfo(m, [s]);
    // Stufe 2: drei Fehlerarten im Wechsel; Stufe 1: vergessener Übertrag oder falsch herum abgezogen
    const variant = level === 2 ? pick(rng, ["align", "carry", "flip"] as const) : level === 1 ? (chance(rng, 0.65) ? "carry" : "flip") : "both";
    if (level === 2 && variant === "align") {
      const shift = lenOf(m) - lenOf(s);
      const shifted = s * 10 ** shift;
      if (shift < 1 || shifted >= m) continue;
      const w = lenOf(m);
      const wrongD = m - shifted;
      const wrongSchema = column([
        { cells: place(w, w - 1, shown(m)) },
        { op: MINUS, cells: place(w, w - 1 - shift, shown(s)) },
        { cells: place(w, w - 1, shown(wrongD)) },
      ], [1]);
      const choiceNode = mixedChoice(rng, "Die Zahlen stehen nicht stellengerecht untereinander.", [carryOpt(), flipOpt()]);
      const alignedCols = Array.from({ length: lenOf(m) }, (_, i) => i).filter((i) => dAt(wrongD, i) !== dAt(d, i));
      const rawResult = digitGapsWithWrong(d, [mw(wrongD, "Das ist das falsche Ergebnis von oben.", `Oben steht ${fmt(s)} zu weit links. Rechne neu – mit Einern unter Einern.`, "sw.ergebnis-oben")], (i, dd) => subDigitMistakesW(m, [s], info, i, dd));
      const resultCells = alignedCols.every((i) => i < lenOf(d)) ? hybridCells(rawResult, d, alignedCols) : rawResult;
      return {
        intro: [text(`${name} hat ${fmt(m)} − ${fmt(s)} schriftlich gerechnet:`), wrongSchema],
        steps: [
          step(`Was hat ${name} falsch gemacht?`,
            [choiceNode],
            neutralHint(m, s, name),
            `${fmt(s)} steht zu weit links. Die Einer ${dAt(s, 0)} gehören unter die Einer ${dAt(m, 0)}.`,
            [wl("Schau zuerst, ob die Zahlen stellengerecht untereinanderstehen – Einer unter Einern, Zehner unter Zehnern."),
              wl(`Die Einerziffer ${dAt(s, 0)} von ${fmt(s)} steht bei ${name} unter der ${PLACE[shift]}ziffer ${dAt(m, shift)} von ${fmt(m)}. Die Zahl steht ${shift === 1 ? "eine Stelle" : `${shift} Stellen`} zu weit links.`),
              wl(`So wurde in Wahrheit ${fmt(shifted)} statt ${fmt(s)} abgezogen.`),
              wl("Der Fehler: **Die Zahlen stehen nicht stellengerecht untereinander.**")]),
          { ...step("Rechne richtig.", [subSchema(m, [s], { carry: "none", result: "show", rowCells: [null, null, resultCells] })], subHint(m, s), subExplain(m, [s]),
            subWorked(m, [s], { intro: `Jetzt stehen die Zahlen rechtsbündig: Die Einer ${dAt(s, 0)} stehen unter den Einern ${dAt(m, 0)}. ${bySub("Rechne Spalte für Spalte von rechts und ergänze von unten nach oben.", "Rechne Spalte für Spalte von rechts und entbündele, wo die obere Ziffer zu klein ist.")}` })),
            hintRetry: subUnitsRetry(m, s) },
        ],
      };
    }
    const carryCols = info.carryIn.map((c, i) => (c > 0 && i < lenOf(m) ? i : -1)).filter((i) => i > 0);
    const flipCols = Array.from({ length: lenOf(m) }, (_, i) => i).filter((i) => dAt(s, i) + info.carryIn[i] > dAt(m, i) && lenOf(s) > i);
    let forgot: number[] = [];
    let flip: number[] = [];
    if (variant === "carry") {
      if (!carryCols.length) continue;
      forgot = [pick(rng, carryCols)];
    } else if (variant === "flip") {
      if (!flipCols.length) continue;
      flip = [pick(rng, flipCols)];
    } else {
      if (!carryCols.length || !flipCols.length) continue;
      forgot = [pick(rng, carryCols)];
      const fl = flipCols.filter((i) => i !== forgot[0] && i !== forgot[0] - 1);
      if (!fl.length) continue;
      flip = [pick(rng, fl)];
    }
    const kid = kidSubtract(m, s, forgot, flip);
    if (!kid) continue;
    const wrong = fromDigits(kid.digits);
    if (wrong === d || lenOf(wrong) > lenOf(m)) continue;
    const correctDigits = digitsOf(d).reverse();
    const width = lenOf(m);
    const wrongCols = Array.from({ length: width }, (_, i) => i).filter((i) => (kid.digits[i] ?? 0) !== (correctDigits[i] ?? 0));
    if (!wrongCols.length) continue;
    if (level === 3 && wrongCols.length < 2) continue;
    // Die „falsch herum gerechnete“ Spalte muss auch wirklich eine falsche Ziffer haben (sonst widersprechen sich Lösung und Rückmeldung)
    if (flip.length && !wrongCols.includes(flip[0])) continue;
    const wrongSchema = useMethod("sub") === "ae"
      ? aeSchema(m, s, { carry: "show", result: { wrong }, notes: kidAeNotes(m, s, forgot, flip) })
      : subSchema(m, [s], { carry: "show", result: { wrong }, shownCarries: kid.carries });
    const first = wrongCols[0];
    const firstIsFlip = flip.includes(first);
    const colText = (i: number) => subColumnText(m, [s], info, i);
    const kidDigit = (i: number) => kid.digits[i] ?? 0;
    const okDigit = (i: number) => correctDigits[i] ?? 0;
    const checkLines = packLines(Array.from({ length: width }, (_, i) => `**${PLACE[i]}:** ${colText(i)}. Bei ${name} steht ${kidDigit(i)} – ${kidDigit(i) === okDigit(i) ? "passt" : "**falsch**"}.`), 4).map((t) => wl(t));
    const fine = (i: number) => kidDigit(i) === okDigit(i)
      ? { kind: "wo.spalte-richtig", message: `Bei den ${placeDat(i)} stimmt die Ziffer.`, why: `Rechne die ${colName(i)} selbst nach: ${colText(i)}. Genau diese Ziffer steht auch bei ${name}. Hier ist also kein Fehler – prüfe die Spalten der Reihe nach von rechts.` }
      : { kind: "wo.weitere-spalte", message: "Dort ist auch etwas falsch – aber ist das der erste Fehler von rechts?", why: `In der ${colName(i)} stimmt die Ziffer tatsächlich nicht. Gesucht ist aber die erste falsche Spalte, wenn du von rechts nach links nachrechnest. Beginne bei den Einern.` };
    const findStep = level === 1
      ? step("In welcher Spalte steckt der erste Fehler (von rechts)?", [text("Fehler bei den ", selW(Array.from({ length: width }, (_, i) => placeDat(i)), first, (_, i) => fine(i)))],
        `Rechne bei ${name} zuerst die Einer von ${fmt(m)} und ${fmt(s)} nach. Stimmt die Ziffer?`,
        firstIsFlip ? flipAt(first) : carryAt(first, info.carryIn[first]),
        [wl(`Rechne selbst Spalte für Spalte von rechts und vergleiche jede Ziffer mit dem Ergebnis von ${name}.`), ...checkLines,
          wl(`Der erste Fehler steckt **bei den ${placeDat(first)}**: ${firstIsFlip ? bySub("Dort wurde die kleinere von der größeren Ziffer abgezogen.", "Dort wurde nicht entbündelt, sondern die kleinere von der größeren Ziffer abgezogen.") : bySub(`Dort wurde der Übertrag ${info.carryIn[first]} aus der ${colName(first - 1)} vergessen.`, `Für die ${colName(first - 1)} wurde entbündelt, aber die obere ${PLACE[first]}ziffer wurde nicht durchgestrichen und verringert.`)}`)])
      : level === 2
        ? step(`Was hat ${name} falsch gemacht?`,
          [mixedChoice(rng, variant === "carry" ? CARRY_TXT() : FLIP_TXT(), [
            ...(variant === "carry" ? [] : [carryOpt()]),
            ...(variant === "flip" ? [] : [flipOpt()]),
            { text: "Die Zahlen stehen nicht stellengerecht untereinander.", kind: "wo.fehlerart-bestimmen", message: "Stehen die Zahlen stellengerecht untereinander?", why: `Hier stehen die Zahlen rechtsbündig – Einer unter Einern. Rechne deshalb die Spalten selbst nach und suche dort den Fehler.` },
          ])],
          neutralHint(m, s, name),
          firstIsFlip ? flipAt(first) : carryAt(first, info.carryIn[first]),
          [wl(`Rechne selbst Spalte für Spalte von rechts und vergleiche jede Ziffer mit dem Ergebnis von ${name}.`), ...checkLines,
            wl(`Der Fehler: **${variant === "carry" ? CARRY_TXT() : FLIP_TXT()}**`)])
        : step("In welchen Spalten ist die Ergebnisziffer falsch? Wähle alle aus.",
        [optMistakes(multiFixed(Array.from({ length: width }, (_, i) => placeName(width - 1 - i)), wrongCols.map((i) => width - 1 - i)), (_, k) => fine(width - 1 - k), () => ({ kind: "wo.weitere-spalte", message: "In einer weiteren Spalte stimmt die Ziffer nicht.", why: `Rechne jede Spalte selbst nach – ${bySub("mit Übertrag", "mit Entbündeln")} – und vergleiche mit dem Ergebnis von ${name}. Ein Fehler kann auch die Spalte links daneben verändern.` }))],
        `Prüfe bei ${name} die Einer von ${fmt(m)} und ${fmt(s)} und dann die Zehner. Welche Ziffern stimmen nicht?`,
        bySub(`Falsch: ${wrongCols.map(placeName).join(", ")}. Bei den ${placeDat(flip[0])} wurde die kleinere von der größeren Ziffer abgezogen${wrongCols.includes(flip[0] + 1) && flip[0] + 1 !== forgot[0] ? " – dadurch fehlt auch der Übertrag in der Spalte links daneben" : ""}. Bei den ${placeDat(forgot[0])} wurde ein Übertrag vergessen.`,
          `Falsch: ${wrongCols.map(placeName).join(", ")}. Bei den ${placeDat(flip[0])} wurde nicht entbündelt, sondern die kleinere von der größeren Ziffer abgezogen${wrongCols.includes(flip[0] + 1) && flip[0] + 1 !== forgot[0] ? " – dadurch hat auch die Spalte links daneben nichts abgegeben" : ""}. Bei den ${placeDat(forgot[0])} wurde die obere Ziffer nach dem Entbündeln nicht verringert.`),
        [wl(`Rechne selbst Spalte für Spalte von rechts und vergleiche jede Ziffer mit dem Ergebnis von ${name}.`), ...checkLines,
          wl(bySub(`Falsch sind die **${wrongCols.map(placeName).join(", ")}**. Bei den ${placeDat(flip[0])} wurde die kleinere von der größeren Ziffer abgezogen, bei den ${placeDat(forgot[0])} ein Übertrag vergessen.`,
            `Falsch sind die **${wrongCols.map(placeName).join(", ")}**. Bei den ${placeDat(flip[0])} wurde nicht entbündelt, sondern umgekehrt abgezogen, bei den ${placeDat(forgot[0])} die Ziffer nach dem Entbündeln nicht verringert.`))]);
    const rawResult = digitGapsWithWrong(d, [mw(wrong, "Das ist das falsche Ergebnis von oben.", `In der Rechnung von ${name} steckt ein Fehler. Rechne jede Spalte selbst und ${bySub("denke an alle Überträge", "denke ans Entbündeln")}.`, "sw.ergebnis-oben")], (i, dd) => subDigitMistakesW(m, [s], info, i, dd));
    const resultCells = wrongCols.every((i) => i < lenOf(d)) ? hybridCells(rawResult, d, wrongCols) : rawResult;
    return {
      intro: [text(`${name} hat ${fmt(m)} − ${fmt(s)} schriftlich gerechnet:`), wrongSchema],
      steps: [findStep, { ...step("Rechne richtig.", [subSchema(m, [s], { carry: "none", result: "show", rowCells: [null, null, resultCells] })], subHint(m, s), subExplain(m, [s]), subWorked(m, [s])), hintRetry: subUnitsRetry(m, s) }],
    };
  }
  return schriftlSubFehler(1, rng);
}

// schriftl-sub-ziffern-luecken --------------------------------------------------------

function schriftlSubZiffernLuecken(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 600; attempt++) {
    const m = plainNumber(rng, level === 3 ? 6 : pick(rng, [3, 4, 4]));
    const s = plainNumber(rng, level === 3 ? pick(rng, [5, 6]) : lenOf(m) - pick(rng, [0, 0, 1]));
    if (s >= m || m - s < m / 8) continue;
    const d = m - s;
    const info = subInfo(m, [s]);
    if (carryCount(info) < (level === 3 ? 2 : 1)) continue;
    const rows = [m, s, d];
    const holes: number[][] = [[], [], []];
    if (level === 1) {
      holes[2] = sample(rng, Array.from({ length: lenOf(d) }, (_, i) => i), Math.min(lenOf(d), randInt(rng, 2, 3)));
    } else if (level === 2) {
      holes[1] = sample(rng, Array.from({ length: lenOf(s) }, (_, i) => i), Math.min(lenOf(s), randInt(rng, 2, 3)));
    } else {
      const cols = sample(rng, Array.from({ length: lenOf(m) }, (_, i) => i), randInt(rng, 3, 4));
      for (const i of cols) {
        const candidates = rows.map((n, k) => (lenOf(n) > i ? k : -1)).filter((k) => k >= 0);
        holes[pick(rng, candidates)].push(i);
      }
      if (holes.filter((h) => h.length).length < 2) continue;
    }
    const flat = holes.flatMap((h, k) => h.map((i) => ({ k, i })));
    const count = countSolutions(flat.length, (vals) => {
      const trial = rows.map((n, k) => withDigits(n, holes[k], flat.map((f, idx) => (f.k === k ? vals[idx] : -1)).filter((v) => v >= 0)));
      if (trial.some((t, k) => lenOf(t) !== lenOf(rows[k]))) return false;
      return trial[0] - trial[1] === trial[2];
    });
    if (count !== 1) continue;
    const rowCells = rows.map((n, k) => cellsWithHoles(n, holes[k], (i, dd) => subHoleMistakes(m, s, info, k, i, dd)));
    const what = level === 1 ? " im Ergebnis" : level === 2 ? " in der abgezogenen Zahl" : "";
    const holeAt = new Map(flat.map((f) => [f.i, f.k]));
    const holeLines = Array.from({ length: lenOf(m) }, (_, i) => wl(holeAt.has(i) ? subHoleLine(m, s, info, holeAt.get(i)!, i) : `**${PLACE[i]}:** ${subColumnText(m, [s], info, i)}${info.carryIn[i + 1] && useMethod("sub") === "ee" ? `, Übertrag ${info.carryIn[i + 1]}` : ""}.`));
    return {
      steps: [step(`Welche Ziffern fehlen${what}? Ergänze so, dass die Rechnung stimmt.`,
        [subSchema(m, [s], { carry: "none", result: "show", rowCells })],
        level === 1
          ? bySub(`Beginne bei den Einern von ${fmt(m)} und ${fmt(s)}. Welchen Übertrag brauchst du?`, `Beginne bei den Einern von ${fmt(m)} und ${fmt(s)}. Musst du entbündeln?`)
          : (() => {
            const col = Math.min(...flat.map((f) => f.i));
            const labels = ["oben", "unten", "im Ergebnis"];
            const parts = rows.map((n, k) => (lenOf(n) > col ? `${labels[k]} ${holeAt.get(col) === k ? "?" : dAt(n, col)}` : null)).filter((x): x is string => x !== null);
            const last = parts.pop()!;
            return `Beginne rechts bei der ${PLACE[col]}spalte, dort steht ${parts.length ? `${parts.join(", ")} und ` : ""}${last}. Welche Ziffer fehlt?`;
          })(),
        subExplain(m, [s]),
        level === 1
          ? subWorked(m, [s], { intro: bySub("Rechne die Subtraktion ganz normal Spalte für Spalte – auch dort, wo die Ziffer schon dasteht. Nur so bekommst du alle Überträge.", "Rechne die Subtraktion ganz normal Spalte für Spalte – auch dort, wo die Ziffer schon dasteht. Nur so weißt du, wo entbündelt wird.") })
          : [wl(bySub("Beginne rechts und rechne jede Spalte mit ihrem Übertrag. In jeder Spalte gilt: untere Ziffer + Übertrag + Ergebnisziffer = obere Ziffer – oder obere Ziffer + 10, dann geht 1 als Übertrag nach links.",
            "Beginne rechts und achte in jeder Spalte aufs Entbündeln. In jeder Spalte gilt: obere Zahl − untere Ziffer = Ergebnisziffer. Ist die obere Ziffer zu klein, wurde entbündelt: oben 10 mehr, links daneben 1 weniger.")),
            ...packLines(holeLines.map((l) => l.text), 4).map((t) => wl(t)),
            wl(`Probe: ${fmt(m)} − ${fmt(s)} = ${fmt(d)} – stimmt.`, subSchema(m, [s], { carry: "show", result: "show" }))])],
    };
  }
  return schriftlSubZiffernLuecken(1, rng);
}

// schriftl-sub-umkehraufgabe --------------------------------------------------------

function schriftlSubUmkehr(level: Level, rng: Rng): Draft {
  for (let attempt = 0; attempt < 200; attempt++) {
    if (level === 1) {
      const a = plainNumber(rng, 3);
      const c = randInt(rng, 101, a - 60);
      const x = a - c;
      if (x < 20 || c % 10 === 0) continue;
      const sentence = rng() < 0.5;
      const plus = `${fmt(a)} + ${fmt(c)}`;
      const choiceNode = optMistakes(singleShuffled(rng, `${fmt(a)} − ${fmt(c)}`, [plus, `${fmt(c)} − ${fmt(a)}`]), (o) => (o === plus
        ? { kind: "umk.groesse", message: `${fmt(a)} + ${fmt(c)} ist größer als ${fmt(a)}.`, why: `Von ${fmt(a)} wird ein Teil weggenommen, übrig bleiben ${fmt(c)}. Der weggenommene Teil ist also kleiner als ${fmt(a)} – gesucht ist der Unterschied zwischen den beiden Zahlen.` }
        : { kind: "umk.groesse", message: "Die kleinere minus die größere Zahl geht nicht.", why: `${fmt(c)} ist kleiner als ${fmt(a)} – davon kannst du ${fmt(a)} nicht abziehen. Überlege: Von welcher Zahl wird etwas weggenommen?` }));
      return {
        intro: [sentence ? text(`Welche Zahl muss man von ${fmt(a)} subtrahieren, um ${fmt(c)} zu erhalten?`) : text(`Finde die fehlende Zahl: ${fmt(a)} − ☐ = ${fmt(c)}`)],
        steps: [
          step("Mit welcher Rechnung findest du die gesuchte Zahl?",
            [choiceNode],
            `Von ${fmt(a)} wird etwas weggenommen, übrig bleiben ${fmt(c)}. Wie viel wurde weggenommen?`,
            `Gesucht ist der Unterschied zwischen ${fmt(a)} und ${fmt(c)}: ${fmt(a)} − ${fmt(c)}.`,
            [wl(`Von ${fmt(a)} wird eine Zahl weggenommen, übrig bleiben ${fmt(c)}.`),
              wl(`Weggenommen wurde also genau der Unterschied zwischen ${fmt(a)} und ${fmt(c)}.`),
              wl(`Die Rechnung heißt: **${fmt(a)} − ${fmt(c)}**.`)]),
          { ...step("Berechne die gesuchte Zahl.", [text(`${fmt(a)} − `, num(x, { mistakes: atLeast4([
            mw(a + c, "Du hast addiert. Die gesuchte Zahl ist der Unterschied.", `Wird von ${fmt(a)} etwas weggenommen, muss die gesuchte Zahl kleiner als ${fmt(a)} sein. Rechne ${fmt(a)} minus ${fmt(c)}.`, "gen.rueckwaerts-rolle"),
            ...subWhole(a, c).filter((mm) => mm.value !== a + c)], x, `${fmt(a)} − deine Zahl muss ${fmt(c)} ergeben.`) }), ` = ${fmt(c)}`)],
            `Rechne ${fmt(a)} − ${fmt(c)} schriftlich. Beginne bei den Einern.`,
            `${fmt(a)} − ${fmt(c)} = ${fmt(x)}; Probe: ${fmt(a)} − ${fmt(x)} = ${fmt(c)}`,
            subWorked(a, [c], { intro: `Rechne ${fmt(a)} − ${fmt(c)} schriftlich.`, result: `Die gesuchte Zahl ist **${fmt(x)}**. Probe: ${fmt(a)} − ${fmt(x)} = ${fmt(c)} – stimmt.` })),
            hintRetry: subUnitsRetry(a, c) },
        ],
      };
    }
    if (level === 2) {
      const b = plainNumber(rng, 5);
      const x = plainNumber(rng, pick(rng, [4, 5]));
      const c = b + x;
      if (c >= 100_000) continue;
      const sentence = rng() < 0.5;
      const gapMistakes = atLeast4([mw(c + b, "Du hast addiert. Rechne die Umkehraufgabe: Ergebnis minus bekannte Zahl.", `Die gesuchte Zahl plus ${fmt(b)} ergibt ${fmt(c)}. Sie ist also kleiner als ${fmt(c)}. Das Addieren von ${fmt(b)} machst du mit einer Subtraktion rückgängig.`, "umk.plus-minus"),
        ...subWhole(c, b).filter((mm) => mm.value !== c + b)], x, `Deine Zahl + ${fmt(b)} muss ${fmt(c)} ergeben.`);
      const eq: Inline[] = rng() < 0.5 ? [num(x, { mistakes: gapMistakes }), ` + ${fmt(b)} = ${fmt(c)}`] : [`${fmt(b)} + `, num(x, { mistakes: gapMistakes }), ` = ${fmt(c)}`];
      return {
        intro: sentence ? [text(`Zu welcher Zahl muss man ${fmt(b)} addieren, um ${fmt(c)} zu erhalten?`)] : undefined,
        steps: [{ ...stepEnd(sentence ? "Berechne die gesuchte Zahl mit der Umkehraufgabe." : "Finde die fehlende Zahl mit der Umkehraufgabe.", [text(...eq)],
          `Was machst du, um das Addieren von ${fmt(b)} rückgängig zu machen?`,
          `${fmt(c)} − ${fmt(b)} = ${fmt(x)}; Probe: ${fmt(x)} + ${fmt(b)} = ${fmt(c)}`,
          [wl(`Zur gesuchten Zahl wird ${fmt(b)} addiert, heraus kommt ${fmt(c)}. Die Umkehraufgabe der Addition ist die Subtraktion: ${fmt(c)} − ${fmt(b)}.`),
            ...subWorked(c, [b], { intro: null, result: `${fmt(c)} − ${fmt(b)} = **${fmt(x)}**. Probe: ${fmt(x)} + ${fmt(b)} = ${fmt(c)}` })]),
          hintRetry: subUnitsRetry(c, b) }],
      };
    }
    const b = plainNumber(rng, 6);
    const c = plainNumber(rng, pick(rng, [5, 6]));
    const x = b + c;
    if (x >= 1_000_000) continue;
    const sentence = rng() < 0.5;
    const gap = num(x, { mistakes: atLeast4([mw(Math.abs(b - c), "Du hast subtrahiert. Wenn man von der gesuchten Zahl etwas wegnimmt, muss sie größer sein als das Ergebnis.", `Von der gesuchten Zahl wird ${fmt(b)} abgezogen, übrig bleibt ${fmt(c)}. Vorher war sie also größer. Das Abziehen machst du mit einer Addition rückgängig.`, "umk.plus-minus"),
      ...addWhole([c, b])], x, `Deine Zahl − ${fmt(b)} muss ${fmt(c)} ergeben.`) });
    return {
      intro: sentence ? [text(`Von welcher Zahl muss man ${fmt(b)} subtrahieren, um ${fmt(c)} zu erhalten?`)] : undefined,
      steps: [{ ...stepEnd(sentence ? "Berechne die gesuchte Zahl mit der Umkehraufgabe." : "Finde die fehlende Zahl mit der Umkehraufgabe.", [text(gap, ` − ${fmt(b)} = ${fmt(c)}`)],
        `Es wird ${fmt(b)} abgezogen, übrig bleiben ${fmt(c)}. Mit welcher Rechnung machst du das Abziehen rückgängig?`,
        `${fmt(c)} + ${fmt(b)} = ${fmt(x)}; Probe: ${fmt(x)} − ${fmt(b)} = ${fmt(c)}`,
        [wl(`Die gesuchte Zahl ist der Minuend: Von ihr wird ${fmt(b)} abgezogen, und es bleiben ${fmt(c)}. Das Abziehen machst du mit der Umkehraufgabe rückgängig: ${fmt(c)} + ${fmt(b)}.`),
          ...addWorked([c, b], { intro: null, result: `${fmt(c)} + ${fmt(b)} = **${fmt(x)}**. Probe: ${fmt(x)} − ${fmt(b)} = ${fmt(c)}` })]),
        hintRetry: addUnitsRetry([c, b]) }],
    };
  }
  return schriftlSubUmkehr(1, rng);
}

// schriftl-sub-sachaufgaben --------------------------------------------------------

interface SubCtx { key: string; make: (rng: Rng) => { intro: string; question: string; a: number; b: number; unit: string } | null }

const SUB_CONTEXTS: SubCtx[] = [
  { key: "arena", make: (rng) => { const a = pick(rng, [12_500, 14_800, 32_500, 18_200, 45_000]); const b = randInt(rng, Math.floor(a * 0.4), Math.floor(a * 0.9)); return { intro: `Eine Konzerthalle hat ${fmt(a)} Plätze. ${fmt(b)} Karten sind schon verkauft.`, question: "Wie viele Plätze sind noch frei?", a, b, unit: "Plätze" }; } },
  { key: "buch", make: (rng) => { const a = randInt(rng, 312, 896); const b = randInt(rng, 104, a - 60); return { intro: `Ein Fantasy-Roman hat ${a} Seiten. Lina hat schon ${b} Seiten gelesen.`, question: "Wie viele Seiten fehlen ihr noch?", a, b, unit: "Seiten" }; } },
  { key: "tour", make: (rng) => { const a = randInt(rng, 412, 980); const b = randInt(rng, 128, a - 90); return { intro: `Die Radtour von Hannover an die Nordsee ist ${a} km lang (mit Umwegen). Nach drei Tagen sind ${b} km geschafft.`, question: "Wie viele Kilometer sind es noch?", a, b, unit: "km" }; } },
  { key: "sparen", make: (rng) => { const a = randInt(rng, 3, 9) * 100 + pick(rng, [49, 99, 29]); const b = randInt(rng, 118, a - 80); return { intro: `Ole spart auf ein Tablet für ${a} €. Er hat schon ${b} € gespart.`, question: "Wie viel Euro fehlen noch?", a, b, unit: "€" }; } },
  { key: "burg", make: (rng) => { const b = randInt(rng, 1051, 1789); return { intro: `Eine Burg im Harz wurde im Jahr ${b} erbaut.`, question: "Wie viele Jahre ist das im Jahr 2026 her?", a: 2026, b, unit: "Jahre" }; } },
  { key: "spiel", make: (rng) => { const a = randInt(rng, 24_000, 98_000); const b = randInt(rng, 9_000, a - 2000); return { intro: `Der Highscore in einem Geschicklichkeitsspiel liegt bei ${fmt(a)} Punkten. Emma hat ${fmt(b)} Punkte.`, question: "Wie viele Punkte fehlen ihr noch zum Highscore?", a, b, unit: "Punkte" }; } },
  { key: "berg", make: (rng) => { const a = randInt(rng, 2010, 3790); const b = randInt(rng, 612, 1490); return { intro: `Eine Seilbahn startet im Tal auf ${fmt(b)} m Höhe. Die Bergstation liegt auf ${fmt(a)} m Höhe.`, question: "Wie viele Höhenmeter überwindet die Seilbahn?", a, b, unit: "m" }; } },
  { key: "einwohner", make: (rng) => { const a = randInt(rng, 11_000, 48_000); const b = randInt(rng, 400, 3900); return { intro: `Eine Kleinstadt in Niedersachsen hatte ${fmt(a)} Einwohner. In zehn Jahren sind ${fmt(b)} Menschen mehr weggezogen als zugezogen.`, question: "Wie viele Einwohner hat die Stadt jetzt?", a, b, unit: "Einwohner" }; } },
];

interface MoneyCtx { key: string; intro: (n: string, total: number) => string; items: [string, number, number][] }

const MONEY_CONTEXTS: MoneyCtx[] = [
  { key: "klassenkasse", intro: (n, t) => `In der Klassenkasse der 5b sind ${t} €. ${n} bezahlt davon:`, items: [["Busfahrt", 180, 320], ["Eintritt Zoo", 140, 260], ["Bastelmaterial", 38, 94], ["Klassenfoto", 45, 89], ["Abschlussfeier", 64, 128]] },
  { key: "computer", intro: (n, t) => `${n} und die Schwester haben zusammen ${t} € gespart und kaufen:`, items: [["Laptop", 399, 549], ["Monitor", 119, 189], ["Drucker", 69, 99], ["Maus", 14, 29]] },
  { key: "verein", intro: (n, t) => `Der Sportverein hat ${t} € für die Jugend. ${n} kauft:`, items: [["Trikotsatz", 290, 480], ["Bälle", 85, 160], ["Hütchen", 23, 45], ["Pokale", 48, 96], ["Erste-Hilfe-Tasche", 32, 58]] },
  { key: "urlaub", intro: (n, t) => `Familie Schulz hat ${t} € für den Urlaub an der Nordsee. ${n} rechnet die Ausgaben ab:`, items: [["Ferienwohnung", 480, 790], ["Wattwanderung", 36, 64], ["Fahrräder leihen", 72, 118], ["Schwimmbad", 29, 58], ["Essen gehen", 94, 186]] },
  { key: "ferienjob", intro: (n, t) => `${n} hat mit Zeitungaustragen ${t} € verdient und kauft:`, items: [["Fahrrad", 249, 399], ["Helm", 39, 69], ["Schloss", 19, 39], ["Kopfhörer", 29, 59]] },
  { key: "foerderverein", intro: (n, t) => `Der Förderverein der Schule hat ${t} €. ${n} vom Vorstand bezahlt:`, items: [["Pausenspiele", 180, 360], ["Bücher", 140, 290], ["Tischtennisplatte", 390, 690], ["Musikinstrumente", 210, 440]] },
];

interface Profile { key: string; intro: string; labels: string[]; start: [number, number]; step: [number, number]; min: number; max: number }

const PROFILES: Profile[] = [
  { key: "alpen", intro: "Paul wandert mit seiner Mutter in den Alpen. Das Streckenprofil:", labels: ["Start", "Gipfel 1", "Scharte", "Gipfel 2", "Hütte", "Ziel"], start: [820, 1450], step: [240, 980], min: 600, max: 3400 },
  { key: "harz", intro: "Die 5c wandert im Harz. Das Streckenprofil:", labels: ["Parkplatz", "Aussichtsturm", "Bachbrücke", "Gipfel", "Waldgasthaus", "Bahnhof"], start: [240, 480], step: [70, 360], min: 150, max: 1141 },
  { key: "weserbergland", intro: "Familie Özdemir macht eine Radtour durch das Weserbergland. Das Höhenprofil:", labels: ["Hameln", "Pass", "Dorf", "Kuppe", "Fähre", "Ziel"], start: [60, 120], step: [60, 240], min: 50, max: 520 },
  { key: "mtb", intro: "Der Mountainbike-Club fährt eine Runde im Deister. Das Höhenprofil:", labels: ["Start", "Anstieg 1", "Senke", "Kamm", "Quelle", "Ziel"], start: [90, 180], step: [60, 220], min: 70, max: 405 },
  { key: "pass", intro: "Eine Radfahrerin fährt über zwei Alpenpässe. Das Höhenprofil:", labels: ["Tal", "1. Pass", "Ort", "2. Pass", "See", "Ziel"], start: [480, 1100], step: [420, 1300], min: 400, max: 2800 },
  { key: "klettersteig", intro: "Emma geht mit ihrem Onkel einen Klettersteig in den Dolomiten. Das Streckenprofil:", labels: ["Hütte", "Einstieg", "Sattel", "Gipfel", "Joch", "Tal"], start: [1850, 2250], step: [180, 640], min: 1500, max: 3300 },
];

function schriftlSubSach(level: Level, rng: Rng): Draft {
  if (level === 1) {
    for (let attempt = 0; attempt < 50; attempt++) {
      const ctx = pick(rng, SUB_CONTEXTS);
      const made = ctx.make(rng);
      if (!made || made.b >= made.a) continue;
      const { intro, question, a, b, unit } = made;
      return {
        context: "differenz: " + ctx.key,
        intro: [text(intro)],
        steps: [{ ...step(question + " Rechne schriftlich.", [text(num(a - b, { unit, mistakes: atLeast4([mw(a + b, "Du hast addiert. Hier ist ein Unterschied gesucht.", `Gefragt ist, was von ${fmt(a)} noch übrig ist oder noch fehlt. Das ist ein Unterschied – also subtrahierst du, und das Ergebnis ist kleiner als ${fmt(a)}.`, "op.plus-minus"),
          ...subWhole(a, b).filter((mm) => mm.value !== a + b)], a - b, `Ergebnis + abgezogene Zahl muss ${fmt(a)} ergeben.`) }))],
          `Was bleibt von ${fmt(a)} übrig, wenn du ${fmt(b)} abziehst?`,
          `${fmt(a)} − ${fmt(b)} = ${fmt(a - b)}`,
          subWorked(a, [b], { intro: `Gesucht ist der Unterschied: ${fmt(a)} − ${fmt(b)}. Schreibe die Zahlen stellengerecht untereinander und ${bySub("ergänze Spalte für Spalte von rechts.", "ziehe Spalte für Spalte von rechts ab – wo nötig, entbündelst du.")}`, result: `Ergebnis: **${fmt(a - b)} ${unit}**` })),
          hintRetry: subUnitsRetry(a, b) }],
      };
    }
  }
  if (level === 2) {
    const ctx = pick(rng, MONEY_CONTEXTS);
    const name = pick(rng, NAMES);
    for (let attempt = 0; attempt < 200; attempt++) {
      const items = sample(rng, ctx.items, 3).map(([label, lo, hi]) => ({ label, eur: randInt(rng, lo, hi) }));
      const spent = sumOf(items.map((it) => it.eur));
      const total = roundTo(spent + randInt(rng, 20, Math.max(40, Math.floor(spent * 0.5))), 10) + pick(rng, [0, 0, 5]);
      if (total <= spent) continue;
      return {
        context: "restgeld: " + ctx.key,
        intro: [text(ctx.intro(name, total)), { t: "table", head: [["Ausgabe"], ["Betrag"]], rows: items.map((it): Inline[][] => [[it.label], [`${it.eur} €`]]) }],
        steps: [{ ...step("Wie viel Geld bleibt übrig? Rechne schriftlich.", [text("Es bleiben ", num(total - spent, { unit: "€", mistakes: atLeast4([
          mw(spent, "Das sind die Ausgaben zusammen. Gefragt ist, was übrig bleibt.", `Du hast alle Ausgaben richtig addiert. Jetzt fehlt noch ein Schritt: Ziehe die Ausgaben von den ${total} € ab.`, "sach.uebrig"),
          ...items.map((it) => mw(total - spent + it.eur, `Du hast „${it.label}“ nicht abgezogen.`, `Es gibt ${items.length} Ausgaben. Alle werden von den ${total} € abgezogen – prüfe, ob jede dabei ist.`, "sw.sach-teil-weg")),
          mw(total - items[0].eur, "Du hast nur eine Ausgabe abgezogen.", `Von den ${total} € werden alle ${items.length} Ausgaben abgezogen, nicht nur die erste.`, "sw.sach-teil-weg"),
          ...subWhole(total, spent).filter((mm) => mm.value !== total + spent)], total - spent, `Rest + Ausgaben muss ${total} € ergeben.`) }), " übrig.")],
          `Was ziehst du von den ${total} € ab: jede Ausgabe einzeln oder ihre Summe?`,
          `${fmt(total)} − ${items.map((it) => it.eur).join(" − ")} = ${fmt(total - spent)}`,
          [wl(`Addiere zuerst alle Ausgaben: ${items.map((it) => `${it.eur} €`).join(" + ")} = ${spent} €.`, addSchema(items.map((it) => it.eur), { carry: "show", result: "show" })),
            wl(`Ziehe die Ausgaben vom vorhandenen Geld ab: ${total} € − ${spent} €.`, subSchema(total, [spent], { carry: "show", result: "show" })),
            wl(`Es bleiben **${fmt(total - spent)} €** übrig.`)]), hintRetry: `Addiere zuerst die drei Ausgaben: ${items.map((it) => it.eur).join(" + ")} = ${spent}. Diese Summe ziehst du von ${total} € ab.` }],
      };
    }
  }
  // Stufe 3: Höhenmeter aus einem Streckenprofil
  const prof = pick(rng, PROFILES);
  const names = prof.labels;
  const count = randInt(rng, 5, 6);
  for (let attempt = 0; attempt < 300; attempt++) {
    const heights: number[] = [randInt(rng, prof.start[0], prof.start[1])];
    for (let k = 1; k < count; k++) {
      const upStep = k % 2 === 1;
      const delta = randInt(rng, prof.step[0], prof.step[1]);
      heights.push(heights[k - 1] + (upStep ? delta : -delta));
    }
    if (heights.some((h) => h < prof.min || h > prof.max)) continue;
    let upSum = 0;
    let downSum = 0;
    for (let k = 1; k < count; k++) {
      const diff = heights[k] - heights[k - 1];
      if (diff > 0) upSum += diff; else downSum -= diff;
    }
    const labels = [...names.slice(0, count - 1), names[names.length - 1]];
    const net = heights[count - 1] - heights[0];
    const segs = heights.slice(1).map((h, k) => ({ from: labels[k], to: labels[k + 1], d: h - heights[k] }));
    const ups = segs.filter((sg) => sg.d > 0).map((sg) => sg.d);
    const downs = segs.filter((sg) => sg.d < 0).map((sg) => -sg.d);
    const maxH = Math.max(...heights);
    const common = (what: string) => [
      mw(Math.abs(net), "Das ist nur der Unterschied zwischen Start und Ziel.", `Zwischen Start und Ziel geht es mehrmals auf und ab. Jeder ${what} zählt einzeln – berechne für jedes Wegstück den Höhenunterschied.`, "sw.sach-hoehen"),
      mw(upSum + downSum, "Du hast Anstiege und Abstiege zusammengezählt.", "Getrennt rechnen: Alle Wegstücke, die nach oben führen, gehören zu „bergauf“, alle nach unten zu „bergab“.", "sw.sach-hoehen"),
    ];
    return {
      context: "profil: " + prof.key,
      intro: [text(prof.intro),
        // Höhenprofil maßstäblich (Höhen auf 0,1–0,9 gestreckt), Namen an den Punkten; die Höhen stehen in der Tabelle
        keyless(heightProfile({ heights: heights.map((h) => 0.1 + (0.8 * (h - Math.min(...heights))) / (maxH - Math.min(...heights))), names: labels, axes: ["Weg", "Höhe"] })),
        { t: "table", head: [["Punkt"], ["Höhe"]], rows: labels.map((label, k): Inline[][] => [[label], [`${fmt(heights[k])} m`]]) }],
      steps: [{ ...step("Wie viele Höhenmeter geht es insgesamt bergauf, wie viele bergab?",
        [text("bergauf: ", num(upSum, { unit: "m", mistakes: [...common("Anstieg"),
          mw(maxH - heights[0], "Das ist nur der Weg vom Start bis zum höchsten Punkt.", "Nach dem höchsten Punkt geht es bergab und später wieder bergauf. Auch diese späteren Anstiege zählen mit.", "sw.sach-teilstrecke"),
          mw(ups[0], "Das ist nur der erste Anstieg.", `Es gibt ${ups.length} Wegstücke, die bergauf führen. Addiere alle Anstiege.`, "sw.sach-teilstrecke")] }),
        "      bergab: ", num(downSum, { unit: "m", mistakes: [...common("Abstieg"),
          mw(maxH - heights[count - 1], "Das ist nur der Weg vom höchsten Punkt bis zum Ziel.", "Auch vor dem höchsten Punkt kann es schon bergab gehen. Jeder Abstieg zählt mit.", "sw.sach-teilstrecke"),
          mw(downs[0], "Das ist nur der erste Abstieg.", `Es gibt ${downs.length} Wegstücke, die bergab führen. Addiere alle Abstiege.`, "sw.sach-teilstrecke")] }))],
        `Vergleiche die Höhen ${fmt(heights[0])} m und ${fmt(heights[1])} m. Geht es bergauf oder bergab?`,
        `bergauf ${fmt(upSum)} m, bergab ${fmt(downSum)} m`,
        [wl("Berechne für jedes Wegstück den Höhenunterschied: größere Höhe minus kleinere Höhe.",
          { t: "table", head: [["Wegstück"], ["Höhenunterschied"]], rows: segs.map((sg): Inline[][] => [[`${sg.from} → ${sg.to}`], [`${sg.d > 0 ? "bergauf" : "bergab"} ${fmt(Math.abs(sg.d))} m`]]) }),
          wl(`Bergauf: ${ups.map(fmt).join(" + ")} = **${fmt(upSum)} m**.`),
          wl(`Bergab: ${downs.map(fmt).join(" + ")} = **${fmt(downSum)} m**.`),
          wl(net >= 0
            ? `Kontrolle: ${fmt(upSum)} − ${fmt(downSum)} = ${fmt(net)} – genau so viele Meter liegt das Ziel höher als der Start.`
            : `Kontrolle: ${fmt(downSum)} − ${fmt(upSum)} = ${fmt(-net)} – genau so viele Meter liegt das Ziel tiefer als der Start.`)]),
        hintRetry: `Vergleiche die Höhen ${fmt(heights[0])} m und ${fmt(heights[1])} m: Der Unterschied ist ${fmt(Math.abs(heights[1] - heights[0]))} m. Dieses Wegstück zählt ${heights[1] > heights[0] ? "als Anstieg" : "als Abstieg"}.` }],
    };
  }
  return schriftlSubSach(1, rng);
}

export const subBlocks: BlockDef[] = [
  block("ueberschlag-subtraktion", ueberschlagSubtraktion),
  block("schriftl-sub-einfach", schriftlSubEinfach),
  block("schriftl-sub-mehrere", schriftlSubMehrere),
  block("schriftl-sub-probe", schriftlSubProbe),
  block("schriftl-sub-fehler", schriftlSubFehler),
  block("schriftl-sub-ziffern-luecken", schriftlSubZiffernLuecken),
  block("schriftl-sub-umkehraufgabe", schriftlSubUmkehr),
  block("schriftl-sub-sachaufgaben", schriftlSubSach),
];
