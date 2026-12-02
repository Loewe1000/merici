// Jahrgang 12/13 · Kapitel 4.2 (eA): modfkt-typ-waehlen, modfkt-sinus-modell. Siehe scratchpad q/DESIGN-KAP4.md.

import { keyLike, keyless } from "@schule/luecken/src/content/helpers";
import { ferrisWheel } from "@schule/luecken/src/content/sketchkit";
import type { BlockDef, Content, Rng, SketchItem } from "../types";
import { pr, blk, byLevel, choiceOf, cl, coin, fm, N, pick, pm, randInt, retry, sample, shuffle, slotMath, step, tm, tx, W, aligned, mcqMulti, type Opt } from "./util-k12-k4a";
import { TG, Qn, qDiv, qEq, qVal, type Q } from "./util-k12-k3c";
import { assertSin, clockText, durText, piInp, piTex, piText, sinInp, sinInpC, sinModel, sinModelLow, sinTex, type SinModel } from "./util-k12-k4a-sin";

export const modfkt1Blocks: BlockDef[] = [];
const tN = (v: number) => fm(v).replace(/-/g, "−");

// ===========================================================================
// 8. modfkt-typ-waehlen

interface TypeDef {
  id: string;
  /** Formel mit Beispielparametern (je Aufgabe neu erzeugt) */
  make: (rng: Rng) => string;
  /** Allgemeine Form für die Zuordnung */
  gen: string;
  periodic: boolean; undef0: boolean; limit: boolean;
  /** Begründungssatz zu einem Sachkontext */
  prop: string;
  contexts: string[];
  why: { periodic?: string; undef0?: string; limit?: string };
}
const sg = (rng: Rng, vals: number[]) => pick(rng, vals);
const kk = (v: number) => tx(v);
const bt = (v: number) => (v === 1 ? "t" : `${v}t`);
const TYPES: TypeDef[] = [
  { id: "sin", gen: "a\\sin(bt+c)+d", make: (r) => `${sg(r, [2, 3, 4, 5])}\\sin(${bt(sg(r, [1, 2, 3]))})+${sg(r, [1, 2, 3])}`, periodic: true, undef0: false, limit: false,
    prop: "Der Vorgang wiederholt sich in gleichen Abständen.", contexts: ["Tageslänge im Jahresverlauf", "Wasserstand an der Nordsee im Tagesverlauf", "Temperatur im Tagesverlauf", "Höhe einer Gondel am Riesenrad"], why: {} },
  { id: "cos", gen: "a\\cos(bt)+d", make: (r) => `${sg(r, [2, 3, 5])}\\cos(${bt(sg(r, [1, 2, 3]))})+${sg(r, [1, 2, 4])}`, periodic: true, undef0: false, limit: false,
    prop: "Der Vorgang wiederholt sich in gleichen Abständen.", contexts: [], why: {} },
  { id: "kon", gen: "a\\,t\\,\\mathrm{e}^{bt}+c\\;(b<0)", make: (r) => `${sg(r, [3, 4, 6, 8])}t\\,\\mathrm{e}^{-${kk(sg(r, [0.5, 0.25, 1])).replace(/^1$/, "")}t}+${sg(r, [1, 2, 3])}`, periodic: false, undef0: false, limit: true,
    prop: "Der Wert steigt zuerst an, erreicht ein Maximum und fällt dann gegen einen festen Wert.", contexts: ["Wirkstoffkonzentration im Blut nach einer Einnahme", "Schadstoffkonzentration in einem See nach einem Unfall", "Pegel eines Flusses nach Starkregen"],
    why: { periodic: "Durch $\\mathrm{e}^{bt}$ werden die Werte mit wachsendem t immer kleiner: Sie wiederholen sich nicht." } },
  { id: "dam", gen: "a\\mathrm{e}^{bt}\\cos(ct)\\;(b<0)", make: (r) => `${sg(r, [3, 4, 5, 6])}\\mathrm{e}^{-${kk(sg(r, [0.2, 0.5]))}t}\\cos(${sg(r, [2, 3])}t)`, periodic: false, undef0: false, limit: true,
    prop: "Der Wert schwingt mit abnehmender Ausschlagweite um 0.", contexts: ["Auslenkung eines Federpendels mit Reibung", "Schwingung eines Hochhauses nach einem Windstoß"],
    why: { periodic: "Der Kosinus schwingt, aber $\\mathrm{e}^{bt}$ wird immer kleiner: Die Werte wiederholen sich nicht." } },
  { id: "abk", gen: "a\\mathrm{e}^{-kt}+c", make: (r) => `${sg(r, [2, 3, 5, 8])}\\mathrm{e}^{-${kk(sg(r, [0.2, 0.5, 1]))}t}+${sg(r, [1, 2, 3])}`, periodic: false, undef0: false, limit: true,
    prop: "Der Wert nähert sich einem festen Grenzwert, ohne ihn zu überschreiten.", contexts: ["Abkühlung eines Tees in einem Raum", "Wasserstand eines Beckens beim Ablassen bis zum Restwasser", "Spannung eines sich entladenden Kondensators"],
    why: { periodic: "$\\mathrm{e}^{−kt}$ wird mit wachsendem t immer kleiner: Die Werte wiederholen sich nicht." } },
  { id: "par", gen: "at^{2}+c", make: (r) => `${sg(r, [2, 3, 5])}t^{2}+${sg(r, [1, 2, 4])}`, periodic: false, undef0: false, limit: false,
    prop: "Der Wert wächst immer schneller über alle Grenzen.", contexts: ["Fallstrecke eines Steins ohne Luftwiderstand"],
    why: { periodic: "t² wächst immer weiter: Die Werte wiederholen sich nicht.", limit: "t² wächst über alle Grenzen: Es gibt keinen festen Wert." } },
  { id: "sl", gen: "a\\sin(bt)+ct", make: (r) => `${sg(r, [2, 3])}\\sin(${bt(sg(r, [1, 2]))})+${bt(sg(r, [1, 2]))}`, periodic: false, undef0: false, limit: false,
    prop: "Der Wert schwingt und steigt dabei insgesamt immer weiter an.", contexts: [],
    why: { periodic: "Der Summand c·t wächst immer weiter: Die Werte wiederholen sich nicht.", limit: "c·t wächst über alle Grenzen: Es gibt keinen festen Wert." } },
  { id: "hyp", gen: "\\frac{a\\cos(bt)}{t}", make: (r) => `\\frac{${sg(r, [4, 6, 8])}\\cos(${bt(sg(r, [1, 2]))})}{t}`, periodic: false, undef0: true, limit: true,
    prop: "Der Wert schwingt und wird dabei immer kleiner; bei t = 0 gibt es keinen Wert.", contexts: [],
    why: { periodic: "Der Nenner t macht die Werte mit wachsendem t kleiner: Sie wiederholen sich nicht." } },
  { id: "hy2", gen: "\\frac{a}{t}+c", make: (r) => `\\frac{${sg(r, [4, 6, 8])}}{t}+${sg(r, [1, 2, 3])}`, periodic: false, undef0: true, limit: true,
    prop: "Der Wert fällt und nähert sich einem festen Wert; bei t = 0 gibt es keinen Wert.", contexts: [],
    why: { periodic: "Der Wert nähert sich immer weiter c: Er wiederholt sich nicht." } },
];
const T_ = (id: string) => TYPES.find((t) => t.id === id)!;

function typL1(rng: Rng): ReturnType<BlockDef["generate"]> {
  const pool = ["sin", "kon", "abk", "par"];
  const ids = shuffle(rng, pool);
  const picked = ids.slice(0, 3);
  const dist = ids[3];
  const ctxs = picked.map((id) => pick(rng, T_(id).contexts));
  const order = shuffle(rng, [0, 1, 2, 3]);
  const rightAll = [...picked, dist];
  const right = order.map((i) => `$${T_(rightAll[i]).gen}$`);
  const answer = picked.map((_, i) => order.indexOf(i));
  const mistakes: { left: number; right: number; message: string; why: string; next: string; short: string }[] = [];
  picked.forEach((id, i) => {
    rightAll.forEach((o, j) => {
      if (o === id || mistakes.filter((m) => m.left === i).length >= 2) return;
      const msg: Record<string, string> = {
        "kon>abk": "Bei $\\mathrm{e}^{−kt}$ beginnt der Wert am höchsten. Hier steigt der Wert zuerst an.",
        "sin>abk": "Bei $\\mathrm{e}^{−kt}$ wiederholt sich nichts: Der Wert nähert sich einem Grenzwert.",
        "abk>sin": "Der Wert nähert sich einem Grenzwert und wiederholt sich nicht.",
        "abk>par": "Der Wert nähert sich einem Grenzwert: Eine Parabel wächst über alle Grenzen.",
      };
      mistakes.push({ left: i, right: order.indexOf(j), message: msg[`${id}>${o}`] ?? `Dieser Typ steht für etwas anderes: ${T_(o).prop}`, why: msg[`${id}>${o}`] ?? `Der Typ $${T_(o).gen}$ verhält sich anders als „${ctxs[i]}“: ${T_(o).prop}`, next: "Welche Eigenschaft hat der Vorgang: Wiederholung, Grenzwert, Anstieg und Abfall?", short: "Eigenschaft des Vorgangs prüfen." });
    });
  });
  const s1 = { ...step("Ordne jedem Vorgang den passenden Funktionstyp zu. Ein Typ bleibt übrig.", [{ t: "match", left: ctxs, right, answer, mistakes }], `3 Vorgänge, 4 Typen: Welche Eigenschaft von „${ctxs[0]}“ entscheidet die Zuordnung?`,
    ctxs.map((c, i) => `${c} → ${T_(picked[i]).prop}`).join(" "), [W("Eigenschaften", "Jeder Typ hat eine typische Eigenschaft.", aligned(picked.map((id) => `\\text{${T_(id).prop.replace(/[()]/g, "")}}&:\\ ${T_(id).gen}`)))]), hintRetry: `Prüfe den Verlauf mit drei Fragen: Wiederholt sich der Wert, nähert er sich einem Wert, wächst er ohne Grenze?` };
  const which = pick(rng, [0, 1, 2]);
  const pid = picked[which];
  const props = (id: string) => T_(id).prop;
  const right2 = props(pid);
  const wrongs: Opt[] = ids.filter((id) => id !== pid).map((id) => ({ text: props(id), message: "Dieser Satz beschreibt einen anderen Typ.", why: `Der Satz beschreibt den Typ $${T_(id).gen}$; der Vorgang „${ctxs[which]}“ verhält sich anders.`, next: "Was geschieht in diesem Vorgang mit dem Wert auf lange Sicht?", short: "Passender Satz zum Vorgang." }));
  const s2 = { ...step(`Welche Eigenschaft begründet die Wahl für „${ctxs[which]}“?`, [choiceOf(rng, right2, wrongs.slice(0, 3))], `Vergleiche „${ctxs[which]}“ mit den 4 Typen: Wie verhält sich der Wert mit wachsender Zeit?`, right2,
    [W("Begründung", "Die Eigenschaft des Vorgangs bestimmt den Typ.", `${T_(pid).gen}`)]), hintRetry: `Prüfe zuerst, ob sich der Wert nach einer festen Zeit wiederholt. Bei „${ctxs[which]}“ ist das ${T_(pid).periodic ? "der Fall" : "nicht der Fall"}.` };
  return { steps: [s1, s2], context: `tw1 ${picked.join("/")}` };
}

function typL2(rng: Rng): ReturnType<BlockDef["generate"]> {
  const props = [
    { q: "periodisch", key: "periodic" as const, sentence: "Welche Funktionen sind periodisch?" },
    { q: "undef", key: "undef0" as const, sentence: "Welche Funktionen sind bei t = 0 nicht definiert?" },
    { q: "limit", key: "limit" as const, sentence: "Welche Funktionen nähern sich für t → ∞ einem festen Wert?" },
  ];
  return retry(() => {
    const ids = sample(rng, TYPES.map((t) => t.id), 4);
    const cnt = (key: "periodic" | "undef0" | "limit") => ids.filter((id) => T_(id)[key]).length;
    if (props.some((p) => cnt(p.key) < 1 || cnt(p.key) > 3)) return null;
    const terms = ids.map((id) => ({ id, tex: T_(id).make(rng) }));
    const opt = (_id: string, tex: string) => `$${tex}$`;
    const optsAll = terms.map((x) => opt(x.id, x.tex));
    if (new Set(optsAll).size < 4) return null;
    const lead: Content = { t: "text", parts: ["Gegeben sind vier Funktionen. Für t gilt jede reelle Zahl, für die der Term definiert ist."] };
    const mkStep = (p: (typeof props)[number]) => {
      const rights: Opt[] = terms.filter((x) => T_(x.id)[p.key]).map((x) => ({ text: opt(x.id, x.tex) }));
      const mMsg = (id: string): string => T_(id).why[p.key === "periodic" ? "periodic" : p.key === "limit" ? "limit" : "undef0"] ?? (p.key === "undef0" ? "Diese Funktion ist bei t = 0 definiert: Dort steht kein t im Nenner." : p.key === "limit" ? "Diese Funktion wächst für große t bzw. schwingt weiter: Es gibt keinen festen Grenzwert." : "Diese Funktion wiederholt ihre Werte nicht: Sie wächst, fällt oder strebt einem Wert zu.");
      const wrongs: Opt[] = terms.filter((x) => !T_(x.id)[p.key]).map((x) => ({ text: opt(x.id, x.tex), message: mMsg(x.id), why: mMsg(x.id), next: "Prüfe, was mit dem Term für große t bzw. bei t = 0 geschieht.", short: "Eigenschaft nicht erfüllt." }));
      const rightsM = rights.map((r) => ({ ...r }));
      void rightsM;
      const ch = mcqMulti(rng, rights, wrongs, 4, rights.length, rights.length);
      if (!ch) throw new Error("mcqMulti");
      return { ...step(p.sentence, [lead, ch], p.key === "limit" ? "Von den 4 Termen: Bei welchem strebt der Wert für wachsende t gegen eine feste Zahl?" : p.key === "undef0" ? "Von den 4 Termen: Bei welchem steht t unter dem Bruchstrich, sodass t = 0 nicht geht?" : "Von den 4 Termen: Bei welchen wiederholt sich der Wert nach jeweils derselben Zeitspanne?", `${rights.length} richtig`,
        [W("Prüfung", rights.length === 1 ? "Richtig ist diese Funktion:" : "Richtig sind diese Funktionen:", rights.map((r) => r.text.replace(/\$/g, "")).join("\\qquad"))]), hintRetry: p.key === "limit" ? `Terme wie e^(−t) oder ein Bruch mit t im Nenner streben einem festen Wert zu. t² und c·t wachsen über alle Grenzen.` : p.key === "undef0" ? `Nur t im Nenner macht t = 0 unmöglich. Im Zähler oder in sin(t) und cos(t) stört t dort nicht.` : `Nur Terme mit sin(…) oder cos(…) kommen infrage, das sind hier ${terms.filter((x) => /\\(sin|cos)/.test(x.tex)).length} von 4. Kommt dazu noch t, e^(…) oder ein Bruch mit t, wiederholt sich der Wert nicht; eine feste Zahl stört nicht.` };
    };
    return { steps: props.map(mkStep), context: `tw2 ${ids.join("/")}` };
  });
}

function typL3(rng: Rng): ReturnType<BlockDef["generate"]> {
  const sc = pick(rng, ["kon", "abk", "sin"] as const);
  const d0 = sc === "kon" ? pick(rng, [0.1, 0.2, 0.4, 0.5, 0.8, 1.2, 1.5]) : pick(rng, [14, 15, 18, 19, 20, 21, 22, 25]);
  const unitDesc = sc === "kon" ? "mg/l" : "°C";
  const tmax = pick(rng, [1, 2, 3, 4]);
  const liquid = pick(rng, ["Ein Tee", "Ein Kaffee", "Eine Suppe"]);
  const per = pick(rng, [6, 8, 12, 24]);
  const perB = per === 6 ? "π/3" : per === 8 ? "π/4" : per === 12 ? "π/6" : "π/12";
  const perW1 = per === 6 ? "π/6" : per === 8 ? "π/8" : per === 12 ? "π/12" : "π/24";
  const perW3 = `${2 * per}π`;
  const dTex = tx(d0);
  const defs: Record<typeof sc, { expl: string; text: string; term: string; rejected: string; cands: string[]; cond: { right: string; wrongs: [string, string][]; lead: string }; why: { right: string; wrongs: [string, string][] }; whyCands: string[] }> = {
    kon: {
      expl: "Für b < 0 fällt $\\mathrm{e}^{bt}$ für t → ∞ gegen 0; dann bleibt langfristig nur der Summand c übrig.",
      text: `Nach der Einnahme steigt die Konzentration c(t) zunächst, erreicht nach ${tmax} ${tmax === 1 ? "Stunde" : "Stunden"} ihr Maximum und fällt dann; langfristig kehrt sie zum Ausgangswert ${tN(d0)} ${unitDesc} zurück.`,
      term: `c(t)=a\\,t\\,\\mathrm{e}^{bt}+${dTex}`, rejected: "a\\sin(bt+c)+d",
      cands: [`c(t)=a\\sin(bt+c)+${dTex}`, `c(t)=a\\,\\mathrm{e}^{-kt}+${dTex}`, `c(t)=a\\,t^{2}+${dTex}`],
      cond: { lead: `Damit der Wert langfristig gegen ${tN(d0)} geht, muss gelten:`, right: "b < 0", wrongs: [["b > 0", "$\\mathrm{e}^{bt}$ wächst für b > 0 über alle Grenzen; der Wert kehrt nicht zurück."], ["b = 0", "Für b = 0 bleibt nur a·t + c übrig: Der Wert wächst linear."], ["a < 0", "Das Vorzeichen von a bestimmt, ob der Verlauf zuerst steigt oder fällt, nicht den Grenzwert."]] },
      why: { right: "Der Sinus schwingt weiter und nähert sich keinem festen Wert.", wrongs: [["Der Sinus ist für t > 0 nicht definiert.", "Der Sinus ist für alle t definiert; definiert heißt aber nicht passend."], ["Der Sinus erreicht nie den Wert 0.", "Der Sinus wird periodisch 0; die Konzentration kehrt nur einmal zum Ausgangswert zurück."], ["Der Sinus wächst für t → ∞ über alle Grenzen und fällt nie.", "Der Sinus bleibt zwischen −1 und 1: Er wächst nicht über alle Grenzen."]] },
      whyCands: ["Ein Sinusterm schwingt periodisch weiter; hier kehrt der Wert nur einmal zum Ausgangswert zurück.", "Der Term a·e^(−kt)+d fällt von Anfang an monoton; hier steigt der Wert zuerst an.", "Der Term at²+d wächst über alle Grenzen; hier gibt es einen Grenzwert."],
    },
    abk: {
      expl: "Für k > 0 fällt $\\mathrm{e}^{-kt}$ gegen 0; der Wert nähert sich dem Summanden c.",
      text: `${liquid} kühlt in einem Raum ab. Die Temperatur T(t) fällt zunächst schnell, dann immer langsamer und nähert sich langfristig der Raumtemperatur ${tN(d0)} °C.`,
      term: `T(t)=a\\,\\mathrm{e}^{-kt}+${dTex}`, rejected: "at^{2}+c",
      cands: [`T(t)=a\\sin(bt+c)+${dTex}`, `T(t)=a\\,t\\,\\mathrm{e}^{bt}+${dTex}`, `T(t)=a\\,t^{2}+${dTex}`],
      cond: { lead: "Damit sich der Wert der Raumtemperatur nähert, muss gelten:", right: "k > 0", wrongs: [["k < 0", "$\\mathrm{e}^{−kt}$ wächst für k < 0 über alle Grenzen."], ["k = 0", "Für k = 0 ist $\\mathrm{e}^{−kt}$ konstant 1: Die Temperatur ändert sich nicht."], ["a < 0", "Das Vorzeichen von a legt fest, ob die Temperatur fällt oder steigt, nicht ob sie einen Grenzwert hat."]] },
      why: { right: "t² wächst über alle Grenzen und nähert sich keinem Wert.", wrongs: [["t² ist für t > 0 nicht definiert.", "t² ist für alle t definiert; definiert heißt aber nicht passend."], ["t² wird für wachsendes t immer kleiner.", "t² wächst für t > 0 immer weiter: Es gibt keinen Grenzwert."], ["t² strebt für große t einem festen Wert zu.", "t² wächst über alle Grenzen und strebt keinem festen Wert zu."]] },
      whyCands: ["Ein Sinusterm schwingt periodisch; hier fällt der Wert einmal und nähert sich einem Grenzwert.", "Der Term a·t·e^(bt)+d steigt zuerst an; hier fällt die Temperatur von Beginn an.", "Der Term at²+d wächst über alle Grenzen; hier gibt es einen Grenzwert."],
    },
    sin: {
      expl: `Die Periode ist $2\\pi/b$. Sie soll ${per} Stunden betragen, also ist $b=\\frac{2\\pi}{${per}}$.`,
      text: `Die Temperatur T(t) in einem Gewächshaus schwankt regelmäßig um den Mittelwert ${tN(d0)} °C und hat dieselben Werte nach jeweils ${per} Stunden.`,
      term: `T(t)=a\\sin(bt+c)+${dTex}`, rejected: "a\\mathrm{e}^{-kt}+c",
      cands: [`T(t)=a\\,\\mathrm{e}^{-kt}+${dTex}`, `T(t)=a\\,t\\,\\mathrm{e}^{bt}+${dTex}`, `T(t)=a\\,t^{2}+${dTex}`],
      cond: { lead: `Damit sich der Verlauf nach ${per} Stunden wiederholt, muss gelten:`, right: `b = ${perB}`, wrongs: [[`b = ${per}`, "b steht vor t und ist 2π geteilt durch die Periode, nicht die Periode selbst."], [`b = ${perW1}`, "Die Periode ist 2π/b; mit diesem b wäre sie doppelt so lang."], [`b = ${perW3}`, "Das ergäbe eine sehr kurze Periode; b = 2π geteilt durch die Periode."]] },
      why: { right: "$\\mathrm{e}^{−kt}$ nähert sich einem Wert und schwingt nicht.", wrongs: [["$\\mathrm{e}^{−kt}$ wiederholt seine Werte periodisch.", "Der Exponentialterm ist monoton fallend und wiederholt sich nicht."], ["$\\mathrm{e}^{−kt}$ wächst für große t über alle Grenzen.", "Der Exponentialterm fällt monoton; er wächst nicht über alle Grenzen."]] },
      whyCands: ["Der Term a·e^(−kt)+d fällt monoton; hier wiederholt sich der Verlauf.", "Der Term a·t·e^(bt)+d steigt einmal an und fällt dann; hier wiederholt sich der Verlauf.", "Der Term at²+d wächst über alle Grenzen; hier wiederholt sich der Verlauf."],
    },
  };
  const D = defs[sc];
  const s1Retry: Record<typeof sc, string> = {
    kon: "Der Wert steigt zuerst an und fällt dann gegen den Ausgangswert. Ein reiner Sinusterm und ein monotones Abklingen scheiden damit aus.",
    abk: "Der Wert fällt von Beginn an und nähert sich der Raumtemperatur. Ein Sinusterm und t² passen zu diesem Verlauf nicht.",
    sin: "Der Wert wiederholt sich nach jeweils derselben Zeit. Das leistet nur ein Sinusterm; die anderen Typen wiederholen sich nicht.",
  };
  const s2Retry: Record<typeof sc, string> = {
    kon: "Setze t = 100 ein: e^(100b) wird für negatives b fast 0, für positives b sehr groß. Welches Vorzeichen brauchst du?",
    abk: "Setze t = 100 ein: e^(−100k) wird für k > 0 fast 0, für k < 0 sehr groß. Welches Vorzeichen brauchst du?",
    sin: `Die Periode ist 2π/b. Setze 2π/b gleich ${per} Stunden und löse nach b auf.`,
  };
  const s3Retry: Record<typeof sc, string> = {
    kon: "Der Sinusterm schwingt für alle t weiter und kehrt höchstens periodisch zum Ausgangswert zurück. Die Beschreibung nennt nur eine einmalige Rückkehr.",
    abk: "Setze für t eine große Zahl ein und vergleiche das Ergebnis mit dem festen Wert aus dem Text.",
    sin: `e^(−kt) fällt monoton und wiederholt sich nie. Die Temperatur soll sich aber nach ${per} Stunden wiederholen.`,
  };
  const noteTerm = (tex: string) => `$${tex}$`;
  const wrongOpts: Opt[] = D.cands.map((c, i) => ({ text: noteTerm(c), message: "Dieser Typ hat nicht die beschriebenen Eigenschaften.", why: D.whyCands[i], next: "Welche Eigenschaft hat der Vorgang auf lange Sicht und wie beginnt er?", short: "Eigenschaften prüfen." }));
  const s1 = { ...step("Welcher Funktionstyp passt zur Beschreibung?", [{ t: "text", parts: [D.text] }, choiceOf(rng, noteTerm(D.term), wrongOpts)], "Welcher der 4 Typen passt: Wie beginnt der Verlauf, und was macht er auf lange Sicht?", `Passend ist $${D.term}$.`, [W("Typ wählen", "Die Eigenschaften der Beschreibung legen den Typ fest.", D.term)]), hintRetry: s1Retry[sc] };
  const wrongCond: Opt[] = D.cond.wrongs.map(([t, m]) => ({ text: t, message: m, why: m, next: "Überlege, was der Parameter im Term bewirkt.", short: "Wirkung des Parameters prüfen." }));
  const param = sc === "abk" ? "k" : "b";
  const focus = sc === "sin" ? "die Periode" : "den langfristigen Verlauf";
  const s2 = { ...step(D.cond.lead, [{ t: "text", parts: [D.text] }, { t: "math", tex: D.term }, choiceOf(rng, D.cond.right, wrongCond)], `Was bewirkt $${param}$ in ${noteTerm(D.term)} für ${focus}?`, D.cond.right, [W("Begründung", D.expl, D.cond.right === "b < 0" || D.cond.right === "k > 0" ? D.term : D.term)]), hintRetry: s2Retry[sc] };
  const wrongW: Opt[] = shuffle(rng, D.why.wrongs).slice(0, 2).map(([t, w]) => ({ text: t, message: "Diese Begründung ist falsch.", why: w, next: "Was geschieht mit diesem Term für große t?", short: "Begründung prüfen." }));
  const s3 = { ...step("Warum passt der folgende Funktionstyp nicht?", [{ t: "text", parts: [D.text] }, { t: "math", tex: D.rejected }, choiceOf(rng, D.why.right, wrongW)], `Vergleiche ${noteTerm(D.rejected)} bei t = 0 und für große t mit dem Verlauf im Text.`, D.why.right, [W("Begründung", "Das Verhalten dieses Typs widerspricht der Beschreibung.", D.rejected)]), hintRetry: s3Retry[sc] };
  return { steps: [s1, s2, s3], context: `tw3 ${sc}` };
}
modfkt1Blocks.push(blk("modfkt-typ-waehlen", byLevel((_l, r) => typL1(r), (_l, r) => typL2(r), (_l, r) => typL3(r))));

// ===========================================================================
// 9. modfkt-sinus-modell

type SKind = "wasser" | "temp" | "rad" | "jahr" | "schaukel";
interface SCtx { kind: SKind; yU: string; tU: string; fn: string }
const SC: Record<SKind, SCtx> = {
  wasser: { kind: "wasser", yU: "m", tU: "h", fn: "h" },
  temp: { kind: "temp", yU: "°C", tU: "h", fn: "T" },
  rad: { kind: "rad", yU: "m", tU: "min", fn: "h" },
  jahr: { kind: "jahr", yU: "°C", tU: "Monaten", fn: "T" },
  schaukel: { kind: "schaukel", yU: "m", tU: "s", fn: "h" },
};
const KEYS = { pi: true, trig: true, fraction: true };

interface SPlan { ctx: SCtx; m: SinModel; high: boolean; tRef: Q; hiV: number; loV: number }
function sinPlan(rng: Rng, level: 1 | 2 | 3): SPlan {
  return retry(() => {
    const kind: SKind = pick(rng, (level === 1 ? ["wasser", "rad", "schaukel"] : level === 2 ? ["wasser", "temp", "rad", "jahr", "schaukel"] : ["wasser", "temp", "rad", "jahr"]) as SKind[]);
    const ctx = SC[kind];
    let a: number, d: number, p: Q;
    if (kind === "schaukel") { a = pick(rng, [0.3, 0.4, 0.5, 0.6]); d = pick(rng, [0.8, 0.9, 1, 1.1]); p = Qn(pick(rng, [3, 4, 5])); }
    else if (kind === "wasser") { a = pick(rng, [1, 1.5, 2, 2.5, 3]); d = pick(rng, [2.5, 3, 3.2, 3.5, 4, 4.5]); p = level === 3 ? Qn(62, 5) : Qn(12); }
    else if (kind === "temp") { a = pick(rng, [4, 5, 6, 7]); d = pick(rng, [8, 10, 12, 14]); p = Qn(24); }
    else if (kind === "rad") { a = pick(rng, [15, 18, 20, 22, 24]); d = a + 2; p = level === 3 ? pick(rng, [Qn(15, 2), Qn(25, 2), Qn(15)]) : Qn(pick(rng, [8, 10, 12, 16, 20])); }
    else { a = pick(rng, [7, 8, 9]); d = pick(rng, [9, 10, 11]); p = Qn(12); }
    const pv = qVal(p);
    let high = coin(rng), tRef: Q;
    if (level === 1) { high = true; tRef = Qn(0); }
    else if (level === 2) {
      if (high) tRef = Qn(kind === "wasser" ? randInt(rng, 1, 5) : kind === "temp" ? randInt(rng, 13, 16) : kind === "rad" ? randInt(rng, 1, Math.floor(pv * 0.7)) : kind === "schaukel" ? randInt(rng, 1, 2) : randInt(rng, 6, 8));
      else tRef = Qn(kind === "wasser" ? randInt(rng, 4, 9) : kind === "temp" ? randInt(rng, 6, 8) : kind === "rad" ? Math.ceil(pv / 4) + randInt(rng, 0, 2) : kind === "schaukel" ? Math.ceil(pv / 4) + randInt(rng, 0, 1) : randInt(rng, 3, 5));
    } else {
      if (kind === "wasser") { high = coin(rng, 0.7); tRef = high ? Qn(7, 2) : Qn(4); }
      else if (kind === "temp") { high = false; tRef = Qn(pick(rng, [3, 4, 5])); }
      else if (kind === "rad") { high = coin(rng); tRef = high ? Qn(pick(rng, [1, 3, 5]), 2) : Qn(pick(rng, [4, 5, 6])); }
      else { high = false; tRef = Qn(pick(rng, [1, 2])); }
    }
    const m = high ? sinModel(a, d, p, tRef) : sinModelLow(a, d, p, tRef);
    const needRed = level === 3 && !high && !qEq(m.ck, m.ckRaw);
    if (level === 2 && !qEq(m.ck, m.ckRaw)) return null;
    if (level === 2 && kind === "schaukel" && qVal(tRef) >= pv * 0.75 && high) return null;
    if (level === 3 && !high && kind !== "wasser" && !needRed) return null;
    if (level === 3 && !needRed && !(kind === "wasser" || kind === "rad")) return null;
    if (qVal(tRef) < 0 || qVal(tRef) >= pv * 1.25) return null;
    if (level === 2 && high && qVal(tRef) >= pv * 0.75) return null;
    if (kind === "wasser" && level === 3 && high && !qEq(tRef, Qn(7, 2))) return null;
    return { ctx, m, high, tRef, hiV: d + a, loV: d - a };
  });
}
const unitTx = (u: string) => `\\,\\text{${u}}`;

/** Größen im Einleitungstext kursiv: „(t in min …)“ → „($t$ in min …)“, „bei t = 3“ → „bei $t = 3$“; Fingerabdruck wie vorher */
const itVars = (s: string) => s.replace(/\(t in /g, "($t$ in ").replace(/bei t = ([0-9,]+)/g, "bei $t = $1$");
const itText = (s: string): Content => (itVars(s) === s ? { t: "text", parts: [s] } : keyLike({ t: "text", parts: [itVars(s)] }, { t: "text", parts: [s] }));

function sinIntro(pl: SPlan, level: 1 | 2 | 3): string {
  const { ctx: c, m, high, tRef } = pl;
  const hv = tN(pl.hiV), lv = tN(pl.loV);
  const pv = qVal(m.p), tv = qVal(tRef);
  if (c.kind === "wasser") {
    const when = high ? `Hochwasser um ${clockText(tv)}` : `Niedrigwasser um ${clockText(tv)}`;
    const per = level === 3 ? (high ? `Das Niedrigwasser folgt nach ${durText(pv / 2)}.` : `Das nächste Hochwasser folgt nach ${durText(pv / 2)}.`) : `Zwischen zwei Hochwassern vergehen ${tN(pv)} h.`;
    return `Der Wasserstand h(t) in m an einer Küste folgt den Gezeiten (t in h seit 0 Uhr). Der höchste Wasserstand beträgt ${hv} m, der niedrigste ${lv} m. ${when}. ${per}`;
  }
  if (c.kind === "temp") return `Die Temperatur T(t) in °C an einem Sommertag (t in h seit 0 Uhr): Höchstwert ${hv} °C, Tiefstwert ${lv} °C. ${high ? `Der Höchstwert tritt um ${clockText(tv)} auf.` : `Der Tiefstwert tritt um ${clockText(tv)} auf.`} Der Verlauf wiederholt sich täglich.`;
  if (c.kind === "rad") return `Die Höhe h(t) in m einer Gondel am Riesenrad (t in min seit Start): höchster Punkt ${hv} m, tiefster Punkt ${lv} m. Eine Umdrehung dauert ${tN(pv)} min. ${level === 1 ? "Die Gondel startet am höchsten Punkt." : high ? `Den höchsten Punkt erreicht die Gondel nach ${tN(tv)} min.` : `Den tiefsten Punkt erreicht die Gondel nach ${tN(tv)} min.`}`;
  if (c.kind === "schaukel") return `Die Höhe h(t) in m des Sitzes einer Schaukel (t in s seit Start): höchste Lage ${hv} m, tiefste Lage ${lv} m. Eine Schwingung dauert ${tN(pv)} s. ${level === 1 ? "Die Schaukel startet in der höchsten Lage." : high ? `Die höchste Lage erreicht der Sitz nach ${tN(tv)} s.` : `Die tiefste Lage erreicht der Sitz nach ${tN(tv)} s.`}`;
  return `Die mittlere Monatstemperatur T(t) in °C (t in Monaten seit Jahresbeginn): Höchstwert ${hv} °C, Tiefstwert ${lv} °C. ${high ? `Der Höchstwert tritt bei t = ${tN(tv)} auf.` : `Der Tiefstwert tritt bei t = ${tN(tv)} auf.`} Eine Periode dauert 12 Monate.`;
}

function sinSteps(rng: Rng, pl: SPlan, level: 1 | 2 | 3): ReturnType<typeof step>[] {
  const { ctx: c, m, high, tRef } = pl;
  
  const fn = c.fn;
  const pv = qVal(m.p), tv = qVal(tRef);
  const steps: ReturnType<typeof step>[] = [];
  const timeGap = level === 3 && c.kind === "wasser";
  if (timeGap) {
    steps.push({ ...step("Bestimme den Zeitpunkt des Extremums und die Periode in Stunden (als Dezimalzahl).", [slotMath(`t_{${high ? "H" : "T"}}=\\slot{0}\\ \\text{h},\\qquad p=\\slot{1}\\ \\text{h}`, [N(tv, [pm(Math.floor(tv) + (tv % 1) * 0.6, `Die Minuten sind keine Dezimalstellen: 30 min sind 0,5 h.`, "Du hast die Minuten direkt hinter das Komma geschrieben.", "Teile die Minuten durch 60.", 0, "Minuten umrechnen.")].filter((x) => Math.abs(x.value - tv) > 1e-9)), N(pv)])],
      "Rechne in Stunden um: 30 min = 0,5 h. Die Periode ist die Dauer bis zum nächsten gleichen Zustand.", `t = ${tN(tv)} h; p = ${tN(pv)} h`,
      [W("Umrechnen", "Minuten durch 60 teilen (Zeiten in h).", `${tx(tv)}\\,\\text{h},\\quad p=${tx(pv)}\\,\\text{h}`)]), hintRetry: `Rechne zuerst die Minuten in Stunden um: 30 min sind 0,5 h. Zwischen Hoch- und Niedrigwasser liegt die halbe Periode.` });
  }
  // a, d
  steps.push(step(`Bestimme die Amplitude a und die mittlere Lage d (in ${c.yU}).`, [slotMath("a=\\slot{0},\\qquad d=\\slot{1}", [N(m.a, [pm(pl.hiV - pl.loV, "a ist der halbe Abstand zwischen Hoch- und Tiefwert.", "Du hast die ganze Differenz genommen.", "Halbiere den Abstand.", 0, "Halbieren.")]), N(m.d, [pm(pl.hiV, "Die Mitte liegt zwischen Hoch- und Tiefwert.", "Du hast den Hochwert genommen.", "Bilde den Mittelwert von Hoch- und Tiefwert.", 0, "Mittelwert bilden.")])])],
    `Hochwert ${tN(pl.hiV)} ${c.yU} und Tiefwert ${tN(pl.loV)} ${c.yU}: Bilde die Mitte für $d$ und den halben Abstand für $a$.`, `a = ${tN(m.a)}; d = ${tN(m.d)}`,
    [W("Amplitude und Mitte", `Hochwert und Tiefwert in ${c.yU}.`, aligned([`a&=\\frac{${tx(pl.hiV)}${unitTx(c.yU)}-${tp0(pl.loV)}${unitTx(c.yU)}}{2}=${tx(m.a)}${unitTx(c.yU)}`, `d&=\\frac{${tx(pl.hiV)}${unitTx(c.yU)}+${tp0(pl.loV)}${unitTx(c.yU)}}{2}=${tx(m.d)}${unitTx(c.yU)}`]))]));
  // b
  const bWrong = [tm(piInp(qDiv(Qn(1), m.p)), "b ist 2π geteilt durch die Periode, nicht π geteilt durch die Periode.", "Du hast mit π statt mit 2π gerechnet.", "Eine Periode dauert 2π/b.", 0, "2π nehmen."), tm(String(cl(pv)), "b steht vor t und ist 2π/p, nicht die Periode p.", "Du hast die Periode als b eingetragen.", "Eine Periode dauert 2π/b.", 0, "Periode ist nicht b.")];
  // „; b =“ statt „. b =“: der Punkt nach der Einheit wirkte wie ein Satzende (zählt wie die frühere Fassung)
  const bGap = TG(piInp(m.bk), ["t"], bWrong, KEYS, { exact: true });
  const perText = (sep: string): Content => ({ t: "text", parts: [`Periode ${sep === ". " ? "p" : "$p$"} = ${tN(pv)} ${c.tU === "Monaten" ? "Monate" : c.tU}${sep}b = `, bGap] });
  steps.push({ ...step(`Bestimme b (als exakter Wert; Zeit in ${c.tU}).`, [keyLike(perText(";  "), perText(". "))], `Die Periode beträgt ${tN(pv)} ${c.tU === "Monaten" ? "Monate" : c.tU}: Welches b macht 2π/b genau so lang?`, `b = ${piText(m.bk)}`,
    [W("Periode", "Aus p = 2π/b folgt b.", `b=\\frac{2\\pi}{p}=\\frac{2\\pi}{${tx(pv)}\\,\\text{${c.tU === "Monaten" ? "Monate" : c.tU}}}=${piTex(m.bk)}\\,\\frac{1}{\\text{${c.tU === "Monaten" ? "Monat" : c.tU}}}`)]), hintRetry: `Setze p = ${tN(pv)} in 2π/b ein: b = 2π/${tN(pv)}. Kürze den Bruch.` });
  // c und f(t) in einem Schritt: c ist nur bis auf Vielfache der Periode bestimmt, jeder gleichwertige Funktionsterm zählt
  const refTxt = high ? "\\frac{\\pi}{2}" : "\\frac{3\\pi}{2}";
  const fAns = sinInp(m);
  assertSin(m, fAns);
  const noC = tm(`${m.a === 1 ? "" : cl(m.a)}sin(${piInp(m.bk)}*t)${m.d < 0 ? "" : "+"}${cl(m.d)}`, "Es fehlt die Verschiebung c im Argument des Sinus.", "Du hast c nicht eingesetzt.", "Der Ansatz ist a·sin(b·t + c) + d.", 0, "c fehlt.");
  const tSym = high ? "\\text{H}" : "\\text{T}";
  const noB = tm(`${m.a === 1 ? "" : cl(m.a)}sin(${piInp(m.bk)}*t+${piInp(Qn(high ? 1 : 3, 2))}-${String(cl(tv))})${m.d < 0 ? "" : "+"}${cl(m.d)}`, `$b\\cdot t_${tSym}$ steht hier für $b$ mal die ${high ? "Hochpunkt" : "Tiefpunkt"}zeit, nicht für die Zeit allein.`, `Du hast $t_${tSym}=${tN(tv)}$ statt $b\\cdot t_${tSym}=${pr(piTex(m.bk), tv)}$ abgezogen.`, `Setze $b\\cdot t_${tSym}+c=${high ? "\\frac{\\pi}{2}" : "\\frac{3\\pi}{2}"}$ ein.`, 0, "b·t bilden.");
  const neg = tm(sinInpC(m, { n: -m.ck.n, d: m.ck.d }), `Prüfe das Vorzeichen von c: $c=${high ? "\\frac{\\pi}{2}-b\\cdot t_\\text{H}" : "\\frac{3\\pi}{2}-b\\cdot t_\\text{T}"}$.`, "Das Vorzeichen von c ist vertauscht.", `Löse $b\\cdot t_${tSym}+c=${high ? "\\frac{\\pi}{2}" : "\\frac{3\\pi}{2}"}$ nach c auf.`, 0, "Vorzeichen.");
  const modelLine = `${fn}(t)=${sinTex(m, fn).split("=")[1]}\\;(t\\text{ in ${c.tU}},\\,${fn}\\text{ in ${c.yU}})`;
  steps.push({ ...step(`Gib die Funktionsgleichung ${fn}(t) an. Lege c so fest, dass der ${high ? "Hochpunkt" : "Tiefpunkt"} bei t = ${tN(tv)} liegt.`, [{ t: "text", parts: [`${fn}(t) = `, TG(fAns, ["t"], [noC, noB, neg], KEYS)] }],
    high ? "Der Hochpunkt des Sinus liegt beim Argument $\\frac{\\pi}{2}$: $b\\cdot t_\\text{H}+c=\\frac{\\pi}{2}$. Jede Verschiebung um eine Periode (2π) ergibt denselben Graphen." : "Der Tiefpunkt des Sinus liegt beim Argument $\\frac{3\\pi}{2}$: $b\\cdot t_\\text{T}+c=\\frac{3\\pi}{2}$. Jede Verschiebung um eine Periode (2π) ergibt denselben Graphen.", `${fn}(t) = ${fAns}`,
    [W("Verschiebung c", `${high ? "Hochpunkt" : "Tiefpunkt"} des Sinus beim Argument ${high ? "π/2" : "3π/2"} ($t$ in ${c.tU}).`, aligned([`b\\cdot t+c&=${refTxt}`, `c&=${refTxt}-${pr(piTex(m.bk), tv)}${!qEq(m.ck, m.ckRaw) ? `=${piTex(m.ckRaw)}` : `=${piTex(m.ck)}`}`, ...(!qEq(m.ck, m.ckRaw) ? [`c&=${piTex(m.ckRaw)}-2\\pi=${piTex(m.ck)}\\quad\\text{(gleicher Graph)}`] : [])])),
      W("Ansatz einsetzen", "$a$, $b$, $c$ und $d$ in $a\\cdot\\sin(b\\cdot t+c)+d$ einsetzen.", modelLine),
      W("Probe", `Beim ${high ? "Hochpunkt" : "Tiefpunkt"} muss der ${high ? "Höchstwert" : "Tiefstwert"} herauskommen.`, `${fn}\\left(${tx(tv)}\\right)=${high ? tx(pl.hiV) : tx(pl.loV)}${unitTx(c.yU)}`)]), hintRetry: `Rechne zuerst $b\\cdot t_${tSym}=${pr(piTex(m.bk), tv)}$. Was bleibt dann für c übrig?` });
  void rng;
  return steps;
}
const tp0 = (v: number) => (v < 0 ? `\\left(${tx(v)}\\right)` : tx(v));

/**
 * Riesenrad (keyless): Gondel in der Startlage (Drehwinkel c im Modell h = a·sin(b·t + c) + d, gegen den Uhrzeigersinn),
 * höchster Punkt und Achse nur als Höhenpfeile ohne Zahlen – mit Zahlen wären a und d schon abzulesen.
 */
function radBild(pl: SPlan): Content {
  const deg = ((qVal(pl.m.ck) * 180) % 360 + 360) % 360, rad = (deg * Math.PI) / 180;
  const place = `${Math.sin(rad) >= 0 ? "n" : "s"}${Math.cos(rad) >= 0 ? "e" : "w"}` as "ne" | "nw" | "se" | "sw";
  const sk = ferrisWheel({ gondola: deg, top: "höchster Punkt", axle: "Achse" });
  const items = sk.items.map((it): SketchItem => (it.k === "mark" && it.color === "coral" ? { ...it, label: "Start", place } : it));
  // Drehrichtung (gegen den Uhrzeigersinn, wie b·t + c wächst): Bogenpfeil links außen am Rad
  const wheel = sk.items.find((it) => it.k === "circle");
  if (wheel?.k === "circle") items.push({ k: "arc", center: wheel.center, r: wheel.r + 0.35, from: 145, to: 195, arrow: true, color: "muted" });
  return keyless({ ...sk, items });
}
function sinModelGen(level: 1 | 2 | 3) {
  return (_l: unknown, rng: Rng): ReturnType<BlockDef["generate"]> => {
    const pl = sinPlan(rng, level);
    return { intro: [itText(sinIntro(pl, level)), ...(pl.ctx.kind === "rad" ? [radBild(pl)] : [])], steps: sinSteps(rng, pl, level), context: `sm${level} ${pl.ctx.kind}` };
  };
}
modfkt1Blocks.push(blk("modfkt-sinus-modell", byLevel(sinModelGen(1), sinModelGen(2), sinModelGen(3))));
void randInt;
