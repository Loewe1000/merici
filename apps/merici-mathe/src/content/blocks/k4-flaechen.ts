// Kapitel 4 – Flächeninhalt und Umfang (4.1–4.5, Streifzug Modellieren).
// Siehe docs/AUFGABEN-LEITFADEN.md. Referenz für das Format: k1-runden.ts
// Längen intern in mm, Flächen in mm² (ganzzahlig). Kästchenfiguren werden algorithmisch gezählt (util-k4.ts).

import type { BlockDef, Content, FigureItem, Inline, Level, Mistake, MistakeDetail, NumberGap, Pt, Rng, SelectGap, Step, WorkedLine } from "../types";
import {
  AREA_UNITS, F, L, NAMES, SQUARE, areaFactorMistakes, areaLine, bbox, block as baseBlock, cellPerimeter, chance, choice, clean, CMP, cmpIndex, coverage, figure,
  fixedChoice, fmt, inside, matchNode, mk, multiChoice, nextBigger, nextSmaller, normalize, num as numGap, outline, pick, randInt, randomPolyomino, rectCells,
  sample, scalePts, sel, shift, shoelace, shuffle, simpleShape, sortNode, step, table, text, type Cell, type Draft, type Unit,
} from "./util-k4";
import { quota } from "./util-common";
import { figureLint } from "@schule/luecken/src/ui/content/figureLayout";
import { keyless } from "@schule/luecken/src/content/helpers";
import { rectangle } from "@schule/luecken/src/content/sketchkit";

/**
 * Zahlenlücke wie num aus util-k4, aber Fehlerwerte, die ohne Komma-Taste gar nicht eingebbar wären, werden
 * verworfen: In ganzzahligen Feldern bleibt sonst der zugehörige Hinweis toter Text (Audit „nicht eingebbare
 * Fehlerwerte“). Felder mit decimal/money sowie Anmerkungen bleiben unangetastet.
 */
function num(answer: number, extra: Partial<NumberGap> = {}): NumberGap {
  const gap = numGap(answer, extra);
  if (gap.mistakes && !gap.decimal && !gap.money) {
    gap.mistakes = gap.mistakes.filter((item) => item.remark === true || Number.isInteger(item.value));
    if (!gap.mistakes.length) delete gap.mistakes;
  }
  return gap;
}

// ===========================================================================
// Rückmeldungen (Regel, „So kommst du weiter“, Zeile im Lösungsweg): werden aus der GESUCHTEN GRÖSSE des Blocks
// abgeleitet – nie aus Stichwörtern in Fehlermeldung oder Tipp. Wer beim Umfang den Flächeninhalt rechnet, bekommt
// also die Regel für den Umfang.

type GuideKind = "umfang" | "flaeche" | "einheit" | "sonst";
interface Guide { tag: string; rule: string; next: string; kind?: GuideKind; cause?: string }

const GUIDES = {
  umfang: { tag: "Umfang", rule: "Der Umfang ist die Länge des ganzen Randes. Jede Außenseite zählt genau einmal.", next: "Gehe den Rand einmal entlang und zähle bzw. addiere alle Randstücke." },
  umfangRechteck: { tag: "Umfang", rule: "Beim Rechteck kommen Länge und Breite je zweimal vor: u = 2 · a + 2 · b.", next: "Schreibe alle vier Seiten auf und addiere sie." },
  umfangQuadrat: { tag: "Umfang", rule: "Ein Quadrat hat vier gleich lange Seiten: u = 4 · a.", next: "Rechne 4 mal die Seitenlänge." },
  umfangSeite: { tag: "Seite aus dem Umfang", rule: "Im Umfang des Rechtecks kommt jede Seite zweimal vor: u = 2 · a + 2 · b.", next: "Ziehe zuerst die beiden bekannten Seiten vom Umfang ab und teile den Rest durch 2." },
  flaeche: { tag: "Flächeninhalt", rule: "Der Flächeninhalt eines Rechtecks ist Länge mal Breite: A = a · b.", next: "Lies Länge und Breite ab, achte auf gleiche Einheiten, und multipliziere." },
  flaecheQuadrat: { tag: "Flächeninhalt", rule: "Beim Quadrat sind beide Seiten gleich lang: A = a · a.", next: "Multipliziere die Seitenlänge mit sich selbst." },
  kaestchen: { tag: "Kästchen zählen", rule: "Der Flächeninhalt ist die Anzahl der Einheitsquadrate, die die Figur bedecken.", next: "Zähle Reihe für Reihe, schreibe jede Reihenzahl auf und addiere." },
  seiteQuadrat: { tag: "Seite aus dem Flächeninhalt", rule: "Aus A = a · a folgt: Die Seite ist die Zahl, die mit sich selbst multipliziert den Flächeninhalt ergibt.", next: "Probiere Quadratzahlen aus: Welche Zahl mal sich selbst ergibt A?" },
  seite: { tag: "Seite aus dem Flächeninhalt", rule: "Aus A = a · b folgt: b = A : a. Das ist die Umkehraufgabe zur Multiplikation.", next: "Rechne den Flächeninhalt zuerst in die Einheit der gesuchten Seite um, dann dividiere durch die bekannte Seite." },
  zusammen: { tag: "Zusammengesetzte Figur", rule: "Eine Figur aus Rechtecken zerlegst du in Teilrechtecke (addieren) oder ergänzt sie zu einem großen Rechteck (Fehlstück abziehen).", next: "Zeichne Hilfslinien ein, berechne jedes Rechteck und addiere bzw. ziehe ab." },
  masse: { tag: "Seitenlängen erschließen", rule: "Bei rechtwinkligen Figuren sind die waagerechten Teilstücke zusammen so lang wie die gegenüberliegende Seite, ebenso die senkrechten.", next: "Vergleiche die Teilstücke auf der einen Seite mit der ganzen Seite gegenüber." },
  einheitFlaeche: { tag: "Flächeneinheit", rule: "Bei Flächenmaßen ist jeder Schritt zur Nachbareinheit ein Faktor 100, weil sich Länge und Breite ändern.", next: "Markiere Ausgangs- und Zieleinheit, zähle die Nachbarschritte und prüfe, ob du mal 100 oder durch 100 rechnest." },
  einheitLaenge: { tag: "Längeneinheit", rule: "Bei Längenmaßen ist jeder Schritt zur Nachbareinheit ein Faktor 10.", next: "Markiere Ausgangs- und Zieleinheit und zähle die Schritte. Prüfe, ob die Maßzahl größer oder kleiner werden muss." },
  massstab: { tag: "Maßstab", rule: "Ein Maßstab verändert jede Länge mit demselben Faktor. Für einen Flächeninhalt müssen beide Seitenlängen umgerechnet werden.", next: "Lies den Maßstab ab und rechne zuerst jede benötigte Länge in die Wirklichkeit um." },
  schaetzung: { tag: "Schätzung", rule: "Ein Modellrechteck passt gut, wenn überstehende und fehlende Stücke sich ungefähr ausgleichen.", next: "Vergleiche das Rechteck mit der Figur: Was steht über, was fehlt?" },
  gemischt: { tag: "Rechenweg", rule: "Umfang: alle Seiten des Randes addieren. Flächeninhalt: Länge mal Breite.", next: "Überlege zuerst, ob der Rand oder die Fläche gesucht ist." },
} satisfies Record<string, Guide>;

type GuideKey = keyof typeof GUIDES;
const GUIDE_KIND: Record<GuideKey, GuideKind> = {
  umfang: "umfang", umfangRechteck: "umfang", umfangQuadrat: "umfang", umfangSeite: "umfang",
  flaeche: "flaeche", flaecheQuadrat: "flaeche", kaestchen: "flaeche", seite: "flaeche", seiteQuadrat: "flaeche", zusammen: "flaeche", masse: "flaeche",
  einheitFlaeche: "einheit", einheitLaenge: "einheit", massstab: "sonst", schaetzung: "sonst", gemischt: "sonst",
};
/** Ursache („Was ist passiert“), die zu jedem Fehler der gesuchten Größe passt, ohne Zahlen */
/** Schritt „Term auswerten“ in umfang-fehler-finden: hier gilt Punkt vor Strich, nicht die Umfangsregel */
const PUNKT_VOR_STRICH: Guide = { tag: "Punkt vor Strich", rule: "Punkt vor Strich: Zuerst werden Produkte berechnet, danach Summen.", next: "Rechne zuerst das Produkt aus und addiere dann.", kind: "sonst", cause: "Der Term wurde von links nach rechts ausgerechnet, obwohl das Produkt zuerst kommt." };

const GUIDE_CAUSE: Record<GuideKey, string> = {
  umfang: "Beim Umfang wurde eine Seite vergessen, doppelt gezählt oder eine andere Größe berechnet.",
  umfangRechteck: "Beim Umfang des Rechtecks wurden nicht alle vier Seiten addiert oder es wurde eine andere Größe berechnet.",
  umfangQuadrat: "Beim Umfang des Quadrats wurde nicht mit vier gleich langen Seiten gerechnet oder es wurde eine andere Größe berechnet.",
  umfangSeite: "Beim Suchen der fehlenden Seite wurde nicht berücksichtigt, dass jede Seite im Umfang zweimal vorkommt.",
  flaeche: "Länge und Breite wurden nicht richtig miteinander multipliziert oder es wurde eine andere Größe berechnet.",
  flaecheQuadrat: "Beim Quadrat wurde nicht die Seitenlänge mit sich selbst multipliziert oder es wurde eine andere Größe berechnet.",
  kaestchen: "Beim Zählen wurde ein Kästchen ausgelassen, doppelt gezählt oder falsch zusammengefasst.",
  seite: "Bei der gesuchten Seite wurde nicht die Umkehraufgabe (Teilen) gerechnet oder die Einheit nicht angepasst.",
  seiteQuadrat: "Beim Quadrat wurde nicht die Zahl gesucht, die mit sich selbst multipliziert den Flächeninhalt ergibt.",
  zusammen: "Die Teilflächen wurden falsch berechnet oder ein Stück der Figur wurde falsch verrechnet.",
  masse: "Die fehlende Seite wurde nicht aus den gegenüberliegenden Teilstücken bestimmt.",
  einheitFlaeche: "Hier wurden Umrechnungsstufe oder Rechenrichtung verwechselt.",
  einheitLaenge: "Hier wurde die Umrechnungszahl für Längen falsch benutzt oder die Richtung verwechselt.",
  massstab: "Der Maßstab wurde nicht auf beide Seiten angewendet oder in die falsche Richtung benutzt.",
  schaetzung: "Beim Schätzen wurden überstehende und fehlende Stücke nicht gegeneinander abgewogen.",
  gemischt: "Es wurde eine andere Größe berechnet als gefragt: der Rand statt der Fläche oder umgekehrt.",
};
for (const key of Object.keys(GUIDES) as GuideKey[]) { (GUIDES[key] as Guide).kind = GUIDE_KIND[key]; (GUIDES[key] as Guide).cause = GUIDE_CAUSE[key]; }

/** Gesuchte Größe je Block */
const BLOCK_GUIDE: Record<string, GuideKey> = {
  "flaeche-groessen-unterscheiden": "gemischt",
  "flaeche-kaestchen-zaehlen": "kaestchen", "flaeche-vergleichen": "kaestchen", "flaeche-cm2-bestimmen": "kaestchen", "flaeche-figur-legen": "kaestchen", "flaeche-zerlegen": "kaestchen",
  "flaecheneinheit-zuordnen": "einheitFlaeche", "flaecheneinheit-naechstkleiner": "einheitFlaeche", "flaecheneinheit-naechstgroesser": "einheitFlaeche", "flaecheneinheit-luecke": "einheitFlaeche",
  "flaecheneinheit-schrittweise": "einheitFlaeche", "flaecheneinheit-ordnen": "einheitFlaeche", "flaecheneinheit-rechnen": "einheitFlaeche", "flaecheneinheit-laenge-flaeche": "einheitFlaeche",
  "flaecheneinheit-sachaufgaben": "einheitFlaeche",
  "rechteck-flaeche-berechnen": "flaeche", "rechteck-flaeche-umrechnen": "flaeche", "rechteck-quadrat-flaeche": "flaecheQuadrat", "rechteck-seite-berechnen": "seite", "rechteck-quadrat-seite": "seiteQuadrat",
  "rechteck-gleicher-flaecheninhalt": "flaeche", "rechteck-veraenderung": "flaeche", "rechteck-flaeche-sachaufgaben": "flaeche",
  "flaeche-zusammen-zerlegen": "zusammen", "flaeche-zusammen-ergaenzen": "zusammen", "flaeche-zusammen-masse-erschliessen": "masse", "flaeche-zusammen-grundriss": "zusammen",
  "umfang-vieleck": "umfang", "umfang-rechteck": "umfangRechteck", "umfang-quadrat": "umfangQuadrat", "umfang-seite-berechnen": "umfangSeite", "umfang-gleicher-umfang": "umfangRechteck",
  "umfang-fehler-finden": "umfang", "umfang-flaeche-kombiniert": "gemischt", "umfang-sachaufgaben": "umfang",
  "modell-massstab": "massstab", "modell-naeherungsrechteck": "massstab", "modell-naeherung-beurteilen": "schaetzung",
};

/** Regel, Weiter und Stichwort für einen Schritt: gesucht ist, was der Block bzw. die Anweisung des Schritts verlangt. */
function areaGuidance(step: Step, blockId: string): Guide {
  const key = BLOCK_GUIDE[blockId] ?? "gemischt";
  const ask = step.instruction.toLowerCase();
  // Fehler-Schritte in masse-erschliessen (Zeile wählen, Flächeninhalt): gesucht ist nicht mehr die Seitenlänge
  if (key === "masse" && !/seite|seitenl/.test(ask)) return GUIDES.zusammen;
  // Auswahl des besten Modellrechtecks: nichts umzurechnen, es geht um Überstand und Lücken
  if (blockId === "modell-naeherungsrechteck" && /welches rechteck|modell/.test(ask) && !/berechne/.test(ask)) return GUIDES.schaetzung;
  // Umrechnungsschritte in Blöcken zu Rechteck/Quadrat/Umfang: gesucht ist die umgerechnete Größe
  if (/\brechne\b.*\bum\b|umrechn/.test(ask) && !/einheit/.test(key)) return /²|\bha\b|\ba\b/.test(ask) ? GUIDES.einheitFlaeche : GUIDES.einheitLaenge;
  if (key === "gemischt" || key === "umfangRechteck") {
    const perimeter = /umfang/.test(ask), area = /flächeninhalt|\bfläche\b/.test(ask);
    if (perimeter && !area) return GUIDES.umfangRechteck;
    if (area && !perimeter) return GUIDES.flaeche;
  }
  if (key === "einheitFlaeche" && !/²|fläche|\bha\b|\ba\b|nächst|schritt/.test(`${ask} ${step.hint.toLowerCase()}`) && /länge|km|\bm\b|dm\b|cm\b|mm\b/.test(ask)) return GUIDES.einheitLaenge;
  return GUIDES[key];
}

/** Fehlerhinweise mit der Regel der GEFRAGTEN Größe versehen (überschreibt nichts, was schon gesetzt ist). */
const withGuide = (mistakes: Mistake[], guide: Guide): Mistake[] => mistakes.map((m) => ({ ...m, tag: m.tag ?? guide.tag, rule: m.rule ?? guide.rule, next: m.next ?? guide.next, why: m.why ?? plainFeedback("why", guide) }));

/**
 * Ablenker für eine Auswahl mit n Optionen: Der Rang der richtigen Option (nach Größe) wird zuerst zufällig gewählt,
 * dann kommen so viele Ablenker darunter und darüber aus dem Vorrat. So fällt die richtige Option gleichmäßig auf alle Ränge.
 */
function rankedDistractors<T extends { v: number }>(rng: Rng, correct: number, pool: T[], n: number): T[] {
  const spread = (list: T[]) => { const out: T[] = []; for (const x of shuffle(rng, list)) if (x.v > 0 && out.every((o) => Math.abs(o.v - x.v) >= 2)) out.push(x); return out; };
  const below = spread(pool.filter((x) => x.v < correct)), above = spread(pool.filter((x) => x.v > correct));
  const ranks = Array.from({ length: n }, (_, r) => r).filter((r) => below.length >= r && above.length >= n - 1 - r);
  if (!ranks.length) return [...below, ...above].slice(0, n - 1);
  const r = pick(rng, ranks);
  return [...below.slice(0, r), ...above.slice(0, n - 1 - r)];
}

/** Fehlerhinweise auf eine bestimmte Zeile des Lösungswegs zeigen lassen */
const at = (row: number, mistakes: Mistake[]): Mistake[] => mistakes.map((m) => ({ ...m, row }));

/** Ein Lösungsweg-Eintrag: Titel, ein Satz, optional Rechnung(en) */
const wl = (title: string, text: string, ...calc: string[]): WorkedLine => (calc.length ? { title, text, calc } : { title, text });
/** Schritt mit ausdrücklichem Lösungsweg */
const withWorked = (source: Step, worked: WorkedLine[]): Step => ({ ...source, worked });

/**
 * Auswahl „Was ist falsch?“ für Fehler-Blöcke: gemischte Optionen; jede falsche Wahl bekommt einen Hinweis. showFix = Optionen,
 * nach denen der Korrekturschritt kommt (alle außer „Die Rechnung ist richtig.“).
 */
function diagnosisChoice(rng: Rng, options: string[], right: string, none: string, guide: Guide): { node: Extract<Content, { t: "choice" }>; showFix: number[] } {
  const node = choice(rng, [right], options.filter((option) => option !== right)) as Extract<Content, { t: "choice" }>;
  node.mistakes = node.options.flatMap((label, option) => node.answer.includes(option) ? [] : [{
    option,
    message: label === none
      ? "Rechne die Aufgabe selbst nach und vergleiche jeden Schritt mit der gezeigten Rechnung."
      : "Diese Diagnose trifft hier nicht zu. Rechne die Aufgabe selbst nach und vergleiche Schritt für Schritt.",
    why: label === none ? "Die Rechnung enthält einen Fehler, den man nur beim Nachrechnen findet." : "Die gewählte Diagnose beschreibt einen anderen Fehler, als in der Rechnung steckt.",
    tag: "Fehler suchen", rule: guide.rule, next: "Rechne selbst nach und lege dein Ergebnis neben die gezeigte Rechnung.", row: 0,
    short: "Rechne die Aufgabe selbst nach und vergleiche mit der gezeigten Rechnung.",
  }]);
  return { node, showFix: node.options.flatMap((label, i) => (label === none ? [] : [i])) };
}

/** Lösungswegzeile für eine Längenumrechnung (Faktor 10, 100 oder 1000) */
function lenWorked(n: number, from: Unit, to: Unit, title?: string): WorkedLine {
  const down = from.f > to.f;
  const f = down ? from.f / to.f : to.f / from.f;
  return wl(title ?? `${from.sym} → ${to.sym}`, `Bei Längen ist 1 ${down ? from.sym : to.sym} = ${fmt(f)} ${down ? to.sym : from.sym}. In die ${down ? "kleinere Einheit rechne ich mal" : "größere Einheit rechne ich durch"} ${fmt(f)}.`,
    `${fmt(n)} ${from.sym} ${down ? "·" : ":"} ${fmt(f)} = ${fmt(conv(n, from, to))} ${to.sym}`);
}

/** Ein Feedbackfeld darf bei einer Zahleneingabe kein konkretes Ergebnis vorwegnehmen. */
function mentionsAnswer(text: string, answer: number): boolean {
  const formatted = fmt(answer);
  const forms = [...new Set([
    formatted,
    formatted.replace(/[    ]/g, ""),
    String(answer),
    String(answer).replace(".", ","),
  ])].filter(Boolean);
  return forms.some((form) => {
    const escaped = form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s/g, "[\\s\\u202f\\u00a0\\u2009]?");
    return new RegExp(`(?<![\\d])${escaped}(?![\\d]|,\\d)`).test(text);
  });
}

/** Rückmeldungen ohne Zahlen (können nie eine Lösung verraten), je nach gesuchter Größe */
function plainFeedback(field: "message" | "why" | "rule" | "next", guide: Guide): string {
  const texts: Record<GuideKind, Record<typeof field, string>> = {
    einheit: {
      message: "Prüfe die Umrechnung noch einmal. Achte auf Einheit und Richtung.",
      why: "Hier wurden Umrechnungsstufe oder Rechenrichtung verwechselt.",
      rule: "Beim Einheitenwechsel müssen Größe, Einheit und Richtung zusammenpassen.",
      next: "Markiere Ausgangs- und Zieleinheit und prüfe die Umrechnungsrichtung Schritt für Schritt.",
    },
    umfang: {
      message: "Prüfe, ob du alle Außenseiten richtig berücksichtigt hast.",
      why: "Beim Rand wurde eine Seite ausgelassen, doppelt gezählt oder eine andere Größe berechnet.",
      rule: "Zum Umfang gehören alle äußeren Seiten genau einmal.",
      next: "Gehe den Rand einmal entlang und prüfe, ob jede Außenseite vorkommt.",
    },
    flaeche: {
      message: "Prüfe die gesuchte Fläche noch einmal mit den passenden Angaben.",
      why: "Die gesuchte Fläche wurde mit einer anderen Größe oder Rechenart verwechselt.",
      rule: "Die Flächenregel muss zu den Angaben und zur gesuchten Größe passen.",
      next: "Prüfe, welche Seiten oder Kästchen zur gesuchten Fläche gehören und welche Rechenart passt.",
    },
    sonst: {
      message: "Prüfe diesen Rechenschritt noch einmal mit den Angaben der Aufgabe.",
      why: "Ein Rechenschritt wurde mit den Angaben der Aufgabe verwechselt.",
      rule: "Die Rechenregel muss zur gesuchten Größe passen.",
      next: "Vergleiche die Angaben mit deiner Rechenart und prüfe den Schritt noch einmal.",
    },
  };
  return field === "why" && guide.cause ? guide.cause : texts[guide.kind ?? "sonst"][field];
}

/** Zeile im Lösungsweg, auf die ein Fehler zeigt: die erste Zeile mit einer Rechnung (sonst die erste Zeile). */
const defaultRow = (worked: WorkedLine[]): number => Math.max(0, worked.findIndex((line) => (line.calc?.length ?? 0) > 0));

/** Ergänzt fehlende Rückmeldungen. Der Lösungsweg kommt aus dem Generator (worked); ohne ihn gibt es nur eine Zeile. */
function completeStep(source: Step, blockId: string): Step {
  const g = areaGuidance(source, blockId);
  const base: WorkedLine[] = source.worked?.length ? source.worked : [{ title: "Lösung", text: source.explanation.replace(/\s+·\s+/g, "; ") }];
  // Ein Lösungsweg hat mindestens zwei Zeilen: bei nur einer Rechnungszeile steht davor die Regel der gesuchten Größe
  const shift = base.length < 2 ? 1 : 0;
  const worked: WorkedLine[] = shift ? [wl("Regel", g.rule), ...base] : base;
  const row0 = defaultRow(worked);
  const rowTitle = (row: number) => worked[row]?.title ?? "Lösungsweg";
  const decorate = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(decorate);
    if (!value || typeof value !== "object") return value;
    const obj = Object.fromEntries(Object.entries(value).map(([key, child]) => [key, decorate(child)])) as Record<string, unknown>;
    const isMistake = typeof obj.message === "string" && ["value", "option", "order", "left", "count", "at"].some((key) => key in obj);
    if (!isMistake && obj.gap === "select" && Array.isArray(obj.options) && typeof obj.answer === "number") {
      const options = obj.options as string[];
      const unitOption = (option: string) => /^(?:mm|cm|dm|m|km)(?:²)?$|^(?:a|ha)$/.test(option.trim());
      const comparisonSigns = options.length === 3 && options.every((option) => ["<", "=", ">"].includes(option));
      if (options.length > 1) {
        const existing = (obj.mistakes as Record<string, unknown>[] | undefined) ?? [];
        const seen = new Set(existing.map((item) => item.option));
        for (const [optionIndex, option] of options.entries()) {
          if (optionIndex === obj.answer || seen.has(optionIndex)) continue;
          const isUnit = unitOption(option);
          const areaUnit = /²|^(?:a|ha)$/.test(option.trim());
          if (comparisonSigns) {
            existing.push({ option: optionIndex, message: "Mit diesem Zeichen stimmt der Vergleich der beiden Flächenangaben noch nicht.",
              why: "Die Angaben wurden nicht in derselben Einheit verglichen oder ihre Größenordnung wurde falsch eingeschätzt.",
              tag: "Vergleichen", rule: "Vergleiche zwei Flächenangaben erst, nachdem beide in derselben Einheit stehen.",
              next: "Wandle eine Angabe in die Einheit der anderen um und vergleiche dann die Maßzahlen.", row: row0,
              short: "Vergleiche beide Angaben in derselben Einheit." });
          } else if (isUnit && g.kind === "einheit") {
            existing.push({ option: optionIndex, message: `„${option}“ ist hier nicht die passende Einheit.`,
              why: "Zwischen den beiden Einheiten liegen nicht so viele Schritte der Einheitentafel, wie die Maßzahlen verlangen.",
              tag: "Einheit wählen", rule: g.rule, next: "Vergleiche die beiden Maßzahlen: Wie oft steckt der Faktor 100 dazwischen? So viele Schritte geht es in der Einheitentafel.", row: row0,
              short: "Zähle die Schritte in der Einheitentafel." });
          } else if (isUnit) {
            existing.push({ option: optionIndex, message: `„${option}“ passt hier nicht zur Größe.`,
              why: areaUnit ? "Eine Flächeneinheit gehört zu einer Fläche, aber diese Größe ist anders." : "Eine Längeneinheit gehört zu einer Strecke, aber diese Größe ist anders.",
              tag: areaUnit ? "Flächeneinheit" : "Längeneinheit",
              rule: areaUnit ? "Flächen misst man in Quadrateinheiten (mm², cm², dm², m², km²) sowie a und ha." : "Längen misst man in mm, cm, dm, m und km – ohne ².",
              next: "Überlege, ob die Größe eine Länge (Strecke), ein Umfang (Rand) oder ein Flächeninhalt ist.", row: row0,
              short: `Prüfe, ob „${option}“ zu dieser Größe passt.` });
          } else {
            existing.push({ option: optionIndex, message: `„${option}“ stimmt noch nicht. ${g.next}`,
              why: plainFeedback("why", g), tag: g.tag, rule: g.rule, next: g.next, row: row0, short: g.next });
          }
        }
        if (existing.length) obj.mistakes = existing;
      }
      return obj as unknown as Content;
    }
    if (!isMistake && obj.t === "choice" && Array.isArray(obj.options) && Array.isArray(obj.answer)) {
      const answers = obj.answer as number[];
      const existing = (obj.mistakes as Record<string, unknown>[] | undefined) ?? [];
      const seen = new Set(existing.map((item) => item.option));
      const options = obj.options as string[];
      for (const option of options.keys()) {
        if (seen.has(option)) continue;
        const correct = answers.includes(option);
        if (correct && obj.multiple !== true) continue;
        existing.push({
          option,
          message: correct ? "Diese Auswahl stimmt. Prüfe jede Auswahl einzeln." : `„${options[option]}“ trifft hier nicht zu.`,
          why: correct ? "Bei mehreren möglichen Antworten wurde eine passende Auswahl übersehen." : "Diese Auswahl erfüllt die Bedingung der Aufgabe nicht.",
          tag: "Auswahl prüfen",
          rule: g.rule, next: g.next, row: worked.length === options.length ? option : row0,
          short: correct ? "Prüfe jede Auswahl einzeln." : "Prüfe, ob diese Auswahl wirklich zur Aufgabe passt.",
        });
      }
      if (existing.length) obj.mistakes = existing;
      return obj as unknown as Content;
    }
    if (!isMistake && obj.t === "match" && Array.isArray(obj.left) && Array.isArray(obj.right) && Array.isArray(obj.answer)) {
      const left = obj.left as string[];
      const right = obj.right as string[];
      const answers = obj.answer as number[];
      const existing = (obj.mistakes as Record<string, unknown>[] | undefined) ?? [];
      const seen = new Set(existing.map((item) => `${item.left}:${item.right}`));
      // Zeile des Lösungswegs, die zur linken Karte gehört (Titel oder erste Rechnung beginnt mit ihr)
      const rowOf = (label: string) => { const i = worked.findIndex((line) => line.title === label || (line.calc ?? []).some((c) => c.startsWith(label))); return i >= 0 ? i : row0; };
      const unitsRight = right.every((r) => /^(?:mm²|cm²|dm²|m²|km²|a|ha)$/.test(r.trim()));
      const method = blockId === "flaeche-groessen-unterscheiden";
      const conversion = blockId === "flaecheneinheit-ordnen";
      for (let leftIndex = 0; leftIndex < left.length; leftIndex++) {
        for (let rightIndex = 0; rightIndex < right.length; rightIndex++) {
          if (rightIndex === answers[leftIndex] || seen.has(`${leftIndex}:${rightIndex}`)) continue;
          const l = left[leftIndex], r = right[rightIndex];
          const card = method
            ? { why: "Diese Messmethode gehört zu einer anderen Größe: Strecke, Rand oder Fläche.", tag: "Messmethode", rule: "Eine Strecke misst du direkt, für den Rand legst du eine Schnur einmal herum, eine Fläche legst du mit Quadraten aus.", next: `Frage dich: Geht es bei „${l}“ um eine Strecke, den Rand oder die Fläche?` }
            : conversion
              ? { why: "Beim Umrechnen dieser Angabe kommt eine andere Zahl heraus.", tag: "Umrechnen", rule: GUIDES.einheitFlaeche.rule, next: `Rechne „${l}“ Schritt für Schritt in die Einheit der Karte um.` }
              : unitsRight
                ? { why: "Die Einheit passt nicht zur Größe des Gegenstands.", tag: "Größe einschätzen", rule: "Stell dir vor, wie viele Einheitsquadrate du zum Auslegen brauchst: mm² für Winziges, cm² für Kleines, m² für Räume, ha für Felder, km² für Länder.", next: `Überlege: Ist „${l}“ winzig, klein, so groß wie ein Raum, so groß wie ein Feld oder riesig?` }
                : { why: "Die Größe passt nicht zum Gegenstand.", tag: "Größe einschätzen", rule: "Ordne zuerst die Gegenstände nach ihrer Größe, dann die Angaben in derselben Reihenfolge.", next: `Überlege: Ist „${l}“ eher einer der kleinen oder der großen Gegenstände?` };
          existing.push({ left: leftIndex, right: rightIndex, message: `„${l}“ und „${r}“ passen nicht zusammen.`, ...card, row: rowOf(l), short: card.next });
        }
      }
      if (existing.length) obj.mistakes = existing;
      return obj as unknown as Content;
    }
    if (!isMistake && obj.t === "sort" && Array.isArray(obj.items) && Array.isArray(obj.answer)) {
      const areaMeasures = (obj.items as string[]).every((item) => /(?:mm²|cm²|dm²|m²|km²|\bha\b|\ba\b)$/.test(item.trim()));
      const answer = obj.answer as number[];
      const existing = (obj.mistakes as Record<string, unknown>[] | undefined) ?? [];
      const seen = new Set(existing.map((item) => Array.isArray(item.order) ? (item.order as number[]).join(",") : ""));
      const candidates: number[][] = [];
      const addCandidate = (order: number[]) => {
        const key = order.join(",");
        if (key !== answer.join(",") && !seen.has(key) && !candidates.some((item) => item.join(",") === key)) candidates.push(order);
      };
      addCandidate(answer.slice().reverse());
      for (let offset = 1; offset < answer.length; offset++) addCandidate([...answer.slice(offset), ...answer.slice(0, offset)]);
      for (let i = 0; i + 1 < answer.length; i++) {
        const swapped = answer.slice();
        [swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]];
        addCandidate(swapped);
      }
      for (const order of candidates.slice(0, Math.max(0, 4 - existing.length))) {
        existing.push({ order, message: "Die Reihenfolge passt noch nicht ganz.",
          why: "Mindestens zwei Karten stehen nicht in der verlangten Reihenfolge.",
          tag: "Reihenfolge", rule: areaMeasures ? "Flächenangaben lassen sich erst vergleichen, wenn sie in derselben Einheit stehen." : "Ordne nach der Anzahl der bedeckten Kästchen.",
          next: areaMeasures ? "Wandle die Angaben in dieselbe Einheit um und vergleiche die Maßzahlen." : "Zähle bei jeder Figur die Kästchen und vergleiche die Zahlen.",
          row: row0, short: areaMeasures ? "Vergleiche die Angaben in derselben Einheit." : "Vergleiche die Kästchenzahlen." });
      }
      if (existing.length) obj.mistakes = existing;
      return obj as unknown as Content;
    }
    if (!isMistake && obj.gap === "number" && typeof obj.answer === "number" && Math.abs(obj.answer) >= 10
      && Array.isArray(obj.mistakes)) {
      const answer = obj.answer;
      obj.mistakes = (obj.mistakes as Record<string, unknown>[]).map((item) => {
        const safe = { ...item };
        for (const field of ["message", "why", "rule", "next"] as const) {
          if (typeof safe[field] === "string" && mentionsAnswer(safe[field] as string, answer)) {
            safe[field] = plainFeedback(field, g);
          }
        }
        if (Array.isArray(safe.nextShow) && safe.nextShow.some((node) => mentionsAnswer(JSON.stringify(node), answer))) delete safe.nextShow;
        return safe;
      });
      return obj as unknown as Content;
    }
    if (!isMistake) return obj;
    const row = typeof obj.row === "number" ? obj.row + shift : row0;
    const detail: MistakeDetail = {
      tag: typeof obj.tag === "string" ? obj.tag : g.tag,
      rule: typeof obj.rule === "string" ? obj.rule : g.rule,
      next: typeof obj.next === "string" ? obj.next : g.next,
      row,
      short: typeof obj.short === "string" ? obj.short : `In „${rowTitle(row)}“: ${typeof obj.next === "string" ? obj.next : g.next}`,
    };
    detail.why = typeof obj.why === "string" ? obj.why : plainFeedback("why", g);
    return { ...obj, ...detail };
  };
  return { ...source, worked, content: source.content.map((item) => decorate(item) as Content) };
}

/** Zentrale Ergänzung betrifft jeden Level und jeden Generator; Zufallswerte bleiben unverändert. */
const block: typeof baseBlock = (id, levels, generate) => baseBlock(id, levels, (level, rng) => {
  const draft = generate(level, rng);
  return { ...draft, steps: draft.steps.map((step) => completeStep(step, id)) };
});

// ===========================================================================
// Gemeinsame Zeichen-Helfer

/** Kästchenpapier mit gefärbter Figur (Polyomino), 1 Kästchen Rand */
function gridOf(cells: Cell[], extra: { label?: string; caption?: string; margin?: number } = {}): Content {
  const m = extra.margin ?? 1;
  const b = bbox(cells);
  const moved = shift(cells, m - b.minX, m - b.minY);
  return {
    t: "grid",
    cols: b.w + 2 * m,
    rows: b.h + 2 * m,
    filled: moved,
    polygons: [{ points: outline(moved), label: extra.label }],
    caption: extra.caption,
  };
}

/** Mehrere Kästchenfiguren nebeneinander (bzw. in zwei Reihen) auf einem Kästchenpapier */
function gridMany(shapes: Cell[][], labels: string[], perRow = 4): Content {
  const filled: Cell[] = [];
  const polygons: { points: Pt[]; label?: string }[] = [];
  const rows: Cell[][][] = [];
  for (let i = 0; i < shapes.length; i += perRow) rows.push(shapes.slice(i, i + perRow));
  let y = 1;
  let cols = 0;
  let index = 0;
  for (const row of rows) {
    let x = 1;
    let rowH = 0;
    for (const shape of row) {
      const b = bbox(shape);
      const moved = shift(shape, x - b.minX, y - b.minY);
      filled.push(...moved);
      polygons.push({ points: outline(moved), label: labels[index++] });
      x += b.w + 2;
      rowH = Math.max(rowH, b.h);
    }
    cols = Math.max(cols, x - 1);
    y += rowH + 2;
  }
  return { t: "grid", cols, rows: y - 1, filled, polygons };
}

const LETTERS = ["A", "B", "C", "D", "E"];

// ===========================================================================
// 4.1 Flächen vergleichen
// ---------------------------------------------------------------------------
// flaeche-groessen-unterscheiden

type Kind = "L" | "U" | "A";
const KIND_NAME: Record<Kind, string> = { L: "Länge", U: "Umfang", A: "Flächeninhalt" };
const METHOD: Record<Kind, string> = { L: "mit Lineal oder Maßband messen", U: "eine Schnur um den Rand legen", A: "mit Einheitsquadraten auslegen" };

const SITUATIONS: { ctx: string; n: Record<Kind, string>; L: string; U: string; A: string }[] = [
  { ctx: "Garten", n: { L: "Weg vom Tor zur Haustür", U: "Zaun rund um den Garten", A: "Rasensamen für die Rasenfläche" }, U: "Wie viel Meter Zaun braucht man rund um den Garten?", A: "Für wie viel Rasen reicht der Rasensamen im Garten?", L: "Wie weit ist es vom Gartentor bis zur Haustür?" },
  { ctx: "Bild", n: { L: "Breite des Bildes", U: "Holzleiste für den Rahmen", A: "Glas über dem ganzen Bild" }, U: "Wie lang muss die Holzleiste für einen Rahmen um das Bild sein?", A: "Wie viel Glas braucht man, um das Bild ganz abzudecken?", L: "Wie breit ist das Bild?" },
  { ctx: "Kinderzimmer", n: { L: "Länge des Betts", U: "Fußleiste an den Wänden", A: "Teppich für den ganzen Boden" }, U: "Wie viel Fußleiste braucht man ringsum an den Wänden?", A: "Wie viel Teppich braucht man für den ganzen Boden?", L: "Wie lang ist das Bett?" },
  { ctx: "Schwimmbad", n: { L: "Länge einer Schwimmbahn", U: "Randsteine um das Becken", A: "Plane über dem ganzen Becken" }, U: "Wie viele Meter Randsteine braucht man rund um das Becken?", A: "Wie groß muss die Plane sein, die das ganze Becken abdeckt?", L: "Wie lang ist eine Schwimmbahn?" },
  { ctx: "Sportplatz", n: { L: "Abstand vom Tor zum Elfmeterpunkt", U: "Runde um das Spielfeld", A: "Kunstrasen für das Spielfeld" }, U: "Wie weit läuft man einmal ganz um das Spielfeld herum?", A: "Wie viel Kunstrasen braucht man für das Spielfeld?", L: "Wie weit ist es vom Tor bis zum Elfmeterpunkt?" },
  { ctx: "Beet", n: { L: "Breite des Wegs zwischen den Beeten", U: "Einfassung um das Beet", A: "Boden, der im Beet umgegraben wird" }, U: "Wie viele Meter Beeteinfassung braucht man für das Beet?", A: "Wie viel Boden muss im Beet umgegraben werden?", L: "Wie breit ist der Weg zwischen zwei Beeten?" },
  { ctx: "Tischdecke", n: { L: "Höhe des Tisches", U: "Borte am Rand der Tischdecke", A: "Stoff für die ganze Tischdecke" }, U: "Wie lang muss die Borte sein, die rund um die Tischdecke genäht wird?", A: "Wie viel Stoff braucht man für die Tischdecke?", L: "Wie hoch ist der Tisch?" },
  { ctx: "Pferdeweide", n: { L: "Weg vom Stall zum Weidetor", U: "Draht rund um die Weide", A: "Gras auf der ganzen Weide" }, U: "Wie viel Draht braucht man, um die Pferdeweide einzuzäunen?", A: "Wie viel Gras-Fläche haben die Pferde auf der Weide?", L: "Wie weit ist es vom Stall bis zum Weidetor?" },
  { ctx: "Poster", n: { L: "Höhe des Posters über dem Boden", U: "Klebeband rund um das Poster", A: "Platz, den das Poster an der Wand braucht" }, U: "Wie viel Klebeband braucht man, um das Poster ringsum festzukleben?", A: "Wie viel Platz nimmt das Poster an der Wand ein?", L: "Wie hoch hängt das Poster über dem Boden?" },
  { ctx: "Schulhof", n: { L: "Weg vom Schultor zum Eingang", U: "Absperrband um die Baustelle", A: "Pflastersteine für den ganzen Schulhof" }, U: "Wie viel Absperrband braucht man rund um die Baustelle auf dem Schulhof?", A: "Wie viele Pflastersteine braucht man für den ganzen Schulhof?", L: "Wie weit ist es vom Schultor bis zum Eingang?" },
  { ctx: "Wand", n: { L: "Höhe der Wand", U: "Lichterkette um das Fenster", A: "Farbe für die ganze Wand" }, U: "Wie viel Lichterkette braucht man, um sie einmal um das Fenster zu legen?", A: "Wie viel Farbe braucht man, um die Wand zu streichen?", L: "Wie hoch ist die Wand?" },
  { ctx: "Handy", n: { L: "Dicke des Handys", U: "Gummirand um das Display", A: "Schutzfolie für das ganze Display" }, U: "Wie lang ist der Gummirand, der einmal um das Display läuft?", A: "Wie groß muss die Schutzfolie für das Display sein?", L: "Wie dick ist das Handy?" },
  { ctx: "Zeltlager", n: { L: "Höhe des Zelts", U: "Schnur um den Zeltplatz", A: "Platz für das Zelt auf der Wiese" }, U: "Wie viel Schnur braucht man, um den Zeltplatz abzugrenzen?", A: "Wie viel Platz braucht das Zelt auf der Wiese?", L: "Wie hoch ist das Zelt?" },
  { ctx: "Kaninchen", n: { L: "Sprungweite eines Kaninchens", U: "Gitter um den Auslauf", A: "Platz zum Hoppeln im Auslauf" }, U: "Wie viel Gitter braucht man, um den Auslauf der Kaninchen einzuzäunen?", A: "Wie viel Platz zum Hoppeln haben die Kaninchen im Auslauf?", L: "Wie weit springt ein Kaninchen?" },
];

const KIND_WHY: Record<Kind, string> = {
  L: "Gefragt ist eine einzelne Strecke zwischen zwei Stellen – das ist eine Länge.",
  U: "Gefragt ist etwas, das einmal um den Rand herumgeht – das ist der Umfang.",
  A: "Gefragt ist die Fläche, die bedeckt oder ausgelegt wird – das ist der Flächeninhalt.",
};
const KIND_RULE: Record<Kind, string> = {
  L: "Eine Länge ist der Abstand zwischen zwei Stellen und wird mit dem Lineal gemessen.",
  U: "Der Umfang ist die Länge des ganzen Randes (Zaun, Leiste, Rahmen, Band).",
  A: "Der Flächeninhalt ist die Größe der bedeckten Fläche (streichen, auslegen, abdecken).",
};
const KIND_NEXT: Record<Kind, string> = {
  L: "Frage dich: Geht es nur um eine Strecke von einem Punkt zum anderen?",
  U: "Frage dich: Wird etwas rund um den Rand gelegt oder gespannt?",
  A: "Frage dich: Wird eine Fläche innen bedeckt, bemalt oder ausgelegt?",
};

/** Auswahlfeld „gesucht“ für eine Tabellenzeile: Fehlhinweise zeigen auf genau diese Zeile des Lösungswegs */
function kindSelect(opts: string[], kind: Kind, row: number): SelectGap {
  const gap = sel(opts, opts.indexOf(KIND_NAME[kind]));
  const because: Record<Kind, string> = {
    L: "Hier geht es nicht um den Rand oder die Fläche, sondern um eine einzelne Strecke.",
    U: "Hier geht es nicht nur um eine Strecke und nicht um die Fläche innen, sondern um den Rand.",
    A: "Hier geht es nicht um eine Strecke oder den Rand, sondern um die bedeckte Fläche.",
  };
  gap.mistakes = opts.flatMap((option, index) => index === gap.answer ? [] : [{
    option: index,
    message: `„${option}“ passt nicht zu dieser Frage.`,
    why: because[kind],
    tag: "Größe verwechselt", rule: KIND_RULE[kind], next: KIND_NEXT[kind], row,
    short: KIND_WHY[kind],
  }]);
  return gap;
}

/**
 * Skizze über der Tabelle: ein Rechteck, dessen Rand als kräftige Linie „Umfang“ und dessen Fläche als „Flächeninhalt“
 * beschriftet ist (Stufe 2 dazu eine Seite als „Länge“) – erklärt die Wörter, ohne eine Zeile der Tabelle zu beantworten
 * (darum in der Aufgabe, ohne Fingerabdruck).
 */
function withSketch(source: Step, withLength: boolean): Step {
  const sk = rectangle({ h: 2.6, fence: "all", fenceLabel: "Umfang (der ganze Rand)", area: "Flächeninhalt", ...(withLength ? { wLabel: "eine Länge" } : {}) });
  // ohne Maß unten (Stufe 1) kein leerer Streifen unter dem Rechteck: alles um 0,9 nach unten (unten bleiben 0,3 für die
  // kräftige Randlinie), oben 0,5 knapper (Platz für den Namen bleibt)
  const dy = withLength ? 0 : 0.9;
  const down = (p: Pt): Pt => [p[0], p[1] - dy];
  const pic = keyless(dy ? { ...sk, height: sk.height - dy - 0.5, items: sk.items.map((it) => (it.k === "rect" ? { ...it, at: down(it.at) } : it.k === "line" ? { ...it, from: down(it.from), to: down(it.to) } : it)) } : sk);
  return { ...source, content: [pic, ...source.content] };
}

function groessenUnterscheiden(level: Level, rng: Rng): Draft {
  const rowText: Record<Kind, (n: string) => string> = {
    L: (n) => `${n}: Das ist eine einzelne Strecke, gefragt ist also eine Länge.`,
    U: (n) => `${n}: Das liegt einmal am Rand entlang, gefragt ist also der Umfang.`,
    A: (n) => `${n}: Dabei wird eine Fläche bedeckt, gefragt ist also der Flächeninhalt.`,
  };
  const workedRows = (rows: { q: string; k: Kind; n: string }[]) => rows.map((r, i) => wl(`Frage ${i + 1}`, rowText[r.k](r.n), `${r.q} → ${KIND_NAME[r.k]}`));
  if (level === 1) {
    const [s, other] = sample(rng, SITUATIONS, 2);
    const extra: Kind = pick(rng, ["U", "A"] as Kind[]);
    const rows = shuffle(rng, [{ s, k: "U" as Kind }, { s, k: "A" as Kind }, { s: other, k: extra }]);
    const opts = ["Umfang", "Flächeninhalt"];
    return {
      context: [s.ctx, other.ctx].sort().join("+"),
      steps: [withSketch(withWorked({ ...step(
        "Was ist gesucht: der Umfang oder der Flächeninhalt? Wähle aus.",
        [table(rows.map((r, i) => [[r.s[r.k]], [kindSelect(opts, r.k, i)]]), [["Frage"], ["gesucht"]])],
        `Frage dich bei „${rows[0].s[rows[0].k]}“: Wird etwas umrandet oder eine Fläche bedeckt?`,
        rows.map((r) => `${r.s[r.k]} → ${KIND_NAME[r.k]}`).join(" · "),
      ), hintRetry: `„${rows[0].s[rows[0].k]}“ → ${KIND_NAME[rows[0].k]}. Prüfe die nächste Frage genauso.` }, workedRows(rows.map((r) => ({ q: r.s[r.k], k: r.k, n: r.s.n[r.k] })))), false)],
    };
  }
  if (level === 2) {
    const sits = sample(rng, SITUATIONS, 4);
    const kinds: Kind[] = shuffle(rng, ["L", "U", "A", pick(rng, ["L", "U", "A"] as Kind[])]);
    const opts = ["Länge", "Umfang", "Flächeninhalt"];
    return {
      context: sits.map((s) => s.ctx).sort().join("+"),
      steps: [withSketch(withWorked({ ...step(
        "Was ist gesucht: eine Länge, der Umfang oder der Flächeninhalt?",
        [table(sits.map((s, i) => [[s[kinds[i]]], [kindSelect(opts, kinds[i], i)]]), [["Frage"], ["gesucht"]])],
        `Frage dich bei „${sits[0][kinds[0]]}“: einzelne Strecke, Rand oder Fläche?`,
        sits.map((s, i) => `${KIND_NAME[kinds[i]]}: ${s[kinds[i]]}`).join(" · "),
      ), hintRetry: `„${sits[0][kinds[0]]}“ → ${KIND_NAME[kinds[0]]}. Prüfe die nächste Frage genauso.` }, workedRows(sits.map((s, i) => ({ q: s[kinds[i]], k: kinds[i], n: s.n[kinds[i]] })))), true)],
    };
  }
  const sits = sample(rng, SITUATIONS, 3);
  const kinds: Kind[] = shuffle(rng, ["L", "U", "A"]);
  const METHOD_WHY: Record<Kind, string> = {
    L: "Eine Strecke misst du direkt mit Lineal oder Maßband.",
    U: "Für den Rand legst du eine Schnur einmal ringsherum und misst ihre Länge.",
    A: "Eine Fläche bedeckst du mit gleich großen Quadraten und zählst sie.",
  };
  return {
    context: sits.map((s) => s.ctx).sort().join("+"),
    steps: [withWorked({ ...step(
      "Wie findest du es heraus? Ordne jeder Frage die passende Messmethode zu.",
      [matchNode(rng, sits.map((s, i) => ({ left: s[kinds[i]], right: METHOD[kinds[i]] })))],
      `Frage dich bei „${sits[0][kinds[0]]}“: Wird eine Strecke gemessen, ein Rand umfahren oder eine Fläche bedeckt?`,
      sits.map((s, i) => `${s[kinds[i]]} → ${METHOD[kinds[i]]}`).join(" · "),
    ), hintRetry: `„${sits[0][kinds[0]]}“ → ${METHOD[kinds[0]]}. Ordne die nächste Frage genauso zu.` }, sits.map((s, i) => wl(`Frage ${i + 1}`, `${s.n[kinds[i]]}: ${METHOD_WHY[kinds[i]]}`, `${s[kinds[i]]} → ${METHOD[kinds[i]]}`)))],
  };
}

// ---------------------------------------------------------------------------
// flaeche-kaestchen-zaehlen

/** Kästchen je Reihe (von oben nach unten) und die passende Rechenzeile „3 + 4 + 2 = 9“ */
const rowCounts = (cells: Cell[]): number[] => {
  const rows = new Map<number, number>();
  for (const [, y] of cells) rows.set(y, (rows.get(y) ?? 0) + 1);
  return [...rows.entries()].sort(([a], [b]) => a - b).map(([, count]) => count);
};
const sumLine = (rows: number[]) => `${rows.join(" + ")} = ${rows.reduce((a, b) => a + b, 0)}`;

const countMistakes = (n: number, perimeter?: number): Mistake[] => {
  const candidates: Mistake[] = [
    ...(perimeter !== undefined ? [mk(perimeter, "Du hast die Kästchenlängen am Rand gezählt – das ist der Umfang. Zähle die Kästchen innen.")] : []),
    mk(n - 1, "Knapp daneben – ein Kästchen fehlt. Zähle Reihe für Reihe."),
    mk(n + 1, "Knapp daneben – ein Kästchen ist zu viel. Zähle Reihe für Reihe."),
    mk(n - 2, "Zwei Kästchen fehlen. Prüfe jede Reihe noch einmal."),
    mk(n + 2, "Zwei Kästchen sind zu viel. Hake jedes gezählte Kästchen einmal ab."),
    mk(n - 3, "Mehrere Kästchen fehlen. Zähle die Reihen einzeln und addiere sie."),
    mk(n + 3, "Mehrere Kästchen sind zu viel. Zähle jede Reihe einzeln."),
  ];
  const seen = new Set([n]);
  return candidates.filter((item) => item.value > 0 && !seen.has(item.value) && !!seen.add(item.value));
};

/** Figur mit schrägen Seiten (45°) auf Gitterpunkten: ganze und halbe Kästchen. Flächeninhalt ganzzahlig. */
function diagonalShape(rng: Rng, needMultipleOf = 1): { points: Pt[]; name: string } {
  for (let attempt = 0; attempt < 200; attempt++) {
    const type = pick(rng, ["haus", "parallelogramm", "trapez", "raute", "pfeil", "ecken", "ecken"]);
    let points: Pt[] = [];
    let name = "";
    if (type === "haus") {
      const w = pick(rng, [2, 4, 6]);
      const h = randInt(rng, 2, 4);
      const r = w / 2;
      points = [[0, r], [r, 0], [w, r], [w, r + h], [0, r + h]];
      name = "Haus";
    } else if (type === "parallelogramm") {
      const b = randInt(rng, 3, 6);
      const h = randInt(rng, 2, 4);
      points = chance(rng, 0.5) ? [[h, 0], [h + b, 0], [b, h], [0, h]] : [[0, 0], [b, 0], [b + h, h], [h, h]];
      name = "Parallelogramm";
    } else if (type === "trapez") {
      const h = randInt(rng, 1, 3);
      const top = randInt(rng, 1, 4);
      const B = top + 2 * h;
      points = chance(rng, 0.5) ? [[h, 0], [h + top, 0], [B, h], [0, h]] : [[0, 0], [B, 0], [h + top, h], [h, h]];
      name = "Trapez";
    } else if (type === "raute") {
      const k = randInt(rng, 2, 3);
      const w = randInt(rng, 0, 2);
      points = [[k, 0], [k + w, 0], [2 * k + w, k], [k + w, 2 * k], [k, 2 * k], [0, k]];
      name = "Sechseck";
    } else if (type === "pfeil") {
      const w = randInt(rng, 3, 6);
      const h = pick(rng, [2, 4]);
      points = [[0, 0], [w, 0], [w + h / 2, h / 2], [w, h], [0, h]];
      name = "Pfeil";
    } else {
      const w = randInt(rng, 3, 7);
      const h = randInt(rng, 3, 5);
      const cut = shuffle(rng, [true, true, chance(rng, 0.5), false]);
      const corners: [Pt, Pt, Pt][] = [
        [[0, 0], [0, 1], [1, 0]],
        [[w, 0], [w - 1, 0], [w, 1]],
        [[w, h], [w, h - 1], [w - 1, h]],
        [[0, h], [1, h], [0, h - 1]],
      ];
      points = corners.flatMap(([p, a, b], i): Pt[] => (cut[i] ? [a, b] : [p]));
      name = "Rechteck mit Ecken";
    }
    const area = shoelace(points);
    if (!Number.isInteger(area) || area % needMultipleOf !== 0 || area < 6) continue;
    if (!simplePolygon(points)) continue;
    return { points, name };
  }
  return { points: [[0, 0], [4, 0], [4, 2], [0, 2]], name: "Rechteck" };
}

/** keine sich kreuzenden Seiten, gegen den Uhrzeigersinn egal */
function simplePolygon(points: Pt[]): boolean {
  const n = points.length;
  const cross = (a: Pt, b: Pt, c: Pt) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(i - j) <= 1 || (i === 0 && j === n - 1)) continue;
      const [a, b, c, d] = [points[i], points[(i + 1) % n], points[j], points[(j + 1) % n]];
      if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return false;
    }
  }
  return new Set(points.map((p) => p.join(","))).size === n;
}

/** ganze und halbe Kästchen einer Figur (Zählung wie im Heft) */
function cellCount(points: Pt[], halves = true) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  let full = 0;
  let half = 0;
  const partial: number[] = [];
  for (let y = Math.floor(Math.min(...ys)); y < Math.ceil(Math.max(...ys)); y++) {
    for (let x = Math.floor(Math.min(...xs)); x < Math.ceil(Math.max(...xs)); x++) {
      const c = coverage(points, x, y);
      if (c >= 0.999) full++;
      else if (halves && Math.abs(c - 0.5) < 0.1) half++;
      else if (c > 0) partial.push(c);
    }
  }
  return { full, half, partial };
}

function diagonalFigure(points: Pt[], k = 1): Content {
  const scaled = scalePts(points, k);
  const b = bbox(scaled);
  return figure(b.maxX + 2, b.maxY + 2, [{ k: "polygon", points: scalePts(scaled, 1, 1, 1), fill: true }], true);
}

/** krummlinig begrenzte Figur (Teich, Insel …): Polygon mit vielen Punkten */
function blob(rng: Rng, rx: number, ry: number): Pt[] {
  const a1 = 0.06 + rng() * 0.08;
  const a2 = 0.03 + rng() * 0.05;
  const p1 = rng() * 6.28;
  const p2 = rng() * 6.28;
  const k1 = pick(rng, [2, 3]);
  const pts: Pt[] = [];
  const N = 60;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * 2 * Math.PI;
    const r = 1 + a1 * Math.sin(k1 * t + p1) + a2 * Math.sin(5 * t + p2);
    pts.push([rx * r * Math.cos(t), ry * r * Math.sin(t)]);
  }
  const b = bbox(pts);
  // an Gitter verschieben, dass der Rand nicht genau auf Gitterlinien liegt
  const dx = Math.ceil(-b.minX) + 0.15 + rng() * 0.3;
  const dy = Math.ceil(-b.minY) + 0.15 + rng() * 0.3;
  return pts.map(([x, y]) => [clean(Math.round((x + dx) * 100) / 100), clean(Math.round((y + dy) * 100) / 100)]);
}

interface BlobInfo { points: Pt[]; area: number; full: number; touched: number; box: number }

function blobWithCounts(rng: Rng, minR: number, maxR: number, strict = true): BlobInfo {
  for (let attempt = 0; attempt < 300; attempt++) {
    const rx = minR + rng() * (maxR - minR);
    const ry = Math.max(1.8, rx * (0.55 + rng() * 0.35));
    const points = blob(rng, rx, ry);
    const { full, partial } = cellCount(points, false);
    // eindeutig ablesbar: keine fast vollen und keine winzig angeschnittenen Kästchen
    if (strict && partial.some((c) => c > 0.9 && c < 0.999)) continue;
    const area = shoelace(points);
    const b = bbox(points);
    const box = Math.ceil(b.maxX - Math.floor(b.minX)) * Math.ceil(b.maxY - Math.floor(b.minY));
    return { points, area, full, touched: full + partial.length, box };
  }
  const points = blob(rng, 4, 3);
  const { full, partial } = cellCount(points, false);
  const b = bbox(points);
  return { points, area: shoelace(points), full, touched: full + partial.length, box: Math.ceil(b.maxX) * Math.ceil(b.maxY) };
}

const BLOB_NAMES = ["Teich", "Insel", "See", "Pfütze", "Blumenwiese", "Waldstück", "Moor", "Fleck"];

function kaestchenZaehlen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const n = randInt(rng, 7, 18);
    const cells = randomPolyomino(rng, n, 6, 5);
    const rowCounts = new Map<number, number>();
    for (const [, y] of cells) rowCounts.set(y, (rowCounts.get(y) ?? 0) + 1);
    const rows = [...rowCounts.entries()].sort(([a], [b]) => a - b).map(([, count]) => count);
    const countingStep = step(
      "Bestimme den Flächeninhalt der Figur. Zähle die Kästchen.",
      [gridOf(cells), text("Flächeninhalt: ", num(n, { unit: "Kästchen", mistakes: countMistakes(n, cellPerimeter(cells)) }))],
      `Die Figur hat ${rows.length} Reihen. Zähle jede Reihe einzeln und addiere die Anzahlen.`,
      `Die Figur besteht aus ${n} Kästchen.`,
    );
    return {
      steps: [{
        ...countingStep,
        worked: [
          { title: "Kästchen reihenweise zählen", text: "Ich zähle jede waagerechte Reihe einzeln von oben nach unten.", calc: rows.map((count, index) => `Reihe ${index + 1}: ${count} Kästchen`) },
          { title: "Reihenzahlen addieren", text: "Jedes gefüllte Kästchen zählt einmal zum Flächeninhalt.", calc: [`${rows.join(" + ")} = ${n} Kästchen`] },
        ],
      }],
    };
  }
  if (level === 2) {
    const { points, name } = diagonalShape(rng);
    const { full, half } = cellCount(points);
    const area = full + half / 2;
    return {
      steps: [withWorked(step(
        "Bestimme den Flächeninhalt. Zwei halbe Kästchen ergeben zusammen ein ganzes.",
        [
          diagonalFigure(points),
          text("ganze Kästchen: ", num(full, { mistakes: [mk(full + half, "Die halben Kästchen zählst du extra.")] })),
          text("halbe Kästchen: ", num(half, { mistakes: at(1, [mk(half / 2, "Gefragt ist hier die Anzahl der halben Kästchen – zusammenfassen kommt danach.")]) })),
          text("Flächeninhalt: ", num(area, { unit: "Kästchen", mistakes: at(2, [mk(full + half, "Ein halbes Kästchen zählt nicht wie ein ganzes: Zwei halbe ergeben ein ganzes."), mk(full, "Die halben Kästchen fehlen noch.")]) })),
        ],
        `Zähle beim ${name} zuerst die ganz bedeckten Kästchen. Wie viele halbe liegen an den schrägen Kanten?`,
        `${full} ganze + ${half} halbe (= ${half / 2} ganze) = ${area} Kästchen`,
      ), [
        wl("Ganze Kästchen", "Ich zähle zuerst alle Kästchen, die ganz bedeckt sind.", `${full} ganze Kästchen`),
        wl("Halbe Kästchen", "An den schrägen Kanten wird ein Kästchen nur halb bedeckt. Diese Kästchen zähle ich extra.", `${half} halbe Kästchen`),
        wl("Zusammenfassen", "Je zwei halbe Kästchen ergeben ein ganzes.", `${half} : 2 = ${fmt(half / 2)}`, `${full} + ${fmt(half / 2)} = ${fmt(area)} Kästchen`),
      ])],
    };
  }
  const info = blobWithCounts(rng, 2.6, 4.6);
  const est = Math.round(info.area);
  const candidates = [
    { v: info.full, why: "nur die ganzen Kästchen" },
    { v: info.touched, why: "jedes angeschnittene Kästchen als ganzes" },
    { v: info.box, why: "das ganze Rechteck um die Figur" },
    ...[0.5, 0.6, 0.7, 0.8].map((f) => ({ v: Math.round(est * f), why: "die Randstücke zu klein geschätzt" })),
    ...[1.25, 1.4, 1.6, 1.9].map((f) => ({ v: Math.round(est * f), why: "die Randstücke zu groß geschätzt" })),
  ].filter((c) => Math.abs(c.v - info.area) >= Math.max(3, info.area * 0.15));
  // Rang der richtigen Schätzung zufällig: gleichmäßig auf alle vier Plätze der Größenreihe
  const distinct = rankedDistractors(rng, est, candidates, 4);
  const name = pick(rng, BLOB_NAMES);
  const b = bbox(info.points);
  const estimate = choice(rng, [`etwa ${est} Kästchen`], distinct.map((c) => `etwa ${c.v} Kästchen`));
  if (estimate.t === "choice") {
    estimate.mistakes = estimate.options.flatMap((option, optionIndex) => {
      const candidate = distinct.find((item) => option === `etwa ${item.v} Kästchen`);
      if (!candidate) return [];
      const row = 1;
      return [{
        option: optionIndex,
        message: `„${option}“ passt zu einer anderen Zählweise für die Randkästchen.`,
        why: `Bei dieser Schätzung gilt: ${candidate.why}.`,
        tag: "Randkästchen geschätzt",
        rule: "Vollständig innen liegende Kästchen zählen ganz; angeschnittene Randkästchen bedecken nur einen Teil.",
        next: "Vergleiche die Randstücke mit einem ganzen Kästchen. Überlege, welche Teile zusammen ungefähr ein Kästchen ergeben.",
        row,
        short: "Prüfe noch einmal, wie die Randstücke gezählt werden.",
      }];
    });
  }
  return {
    context: name,
    steps: [
      withWorked(step(
        "Wie viele Kästchen liegen ganz innerhalb der Fläche?",
        [figure(Math.ceil(b.maxX) + 1, Math.ceil(b.maxY) + 1, [{ k: "polygon", points: info.points, fill: true, label: name }], true), text("ganze Kästchen: ", num(info.full, { mistakes: [mk(info.touched, "Du hast auch angeschnittene Kästchen mitgezählt. Hier nur die ganzen."), mk(info.full - 1, "Ein vollständig bedecktes Kästchen fehlt noch. Zähle die inneren Kästchen erneut."), mk(info.full + 1, "Du hast eine Randzelle als vollständig gezählt. Prüfe, ob sie ganz innerhalb liegt."), mk(info.full + 2, "Mehrere Randzellen wurden als ganze Kästchen gezählt. Hier zählen nur vollständig bedeckte Kästchen.")] }))],
        `Zähle in der Figur „${name}“ nur die Kästchen, die ganz innerhalb des Randes liegen.`,
        `Ganz innen liegen ${info.full} Kästchen.`,
      ), [wl("Ganze Kästchen", "Ich zähle nur die Kästchen, die vollständig innerhalb des Randes liegen.", `${info.full} Kästchen`)]),
      withWorked(step(
        "Die angeschnittenen Kästchen kannst du ungefähr zu ganzen zusammensetzen. Welcher Wert passt am besten zum Flächeninhalt?",
        [estimate],
        `Zu den ${info.full} ganzen Kästchen kommen die Randstücke. Wie viel Kästchenfläche bedecken sie zusammen ungefähr?`,
        `${info.full} ganze Kästchen + Randstücke (etwa ${est - info.full} Kästchen) ≈ ${est} Kästchen.` + (distinct.length ? " Falsch wäre: " + distinct.map((c) => `${c.v} (${c.why})`).join(", ") + "." : ""),
      ), [
        wl("Ganze Kästchen", `Aus Schritt 1: ${info.full} Kästchen liegen ganz innen.`),
        wl("Randstücke", `Die angeschnittenen Kästchen sind meist nur zum Teil bedeckt. Mehrere Randstücke ergeben zusammen etwa ${est - info.full} ganze Kästchen.`, `${info.full} + ${est - info.full} = ${est} Kästchen`),
        ...(distinct.length ? [wl("Andere Werte", "Diese Werte entstehen bei einer anderen Zählweise und passen nicht zur Figur: " + distinct.map((c) => `etwa ${c.v} (${c.why})`).join("; ") + ".")] : []),
      ]),
    ],
  };
}

// ---------------------------------------------------------------------------
// flaeche-vergleichen

function twoShapes(rng: Rng, nBig: number, nSmall: number): [Cell[], Cell[]] {
  // die kleinere Figur ist oft langgestreckt, die größere kompakt (Stolperstelle: „sieht größer aus“)
  for (let attempt = 0; attempt < 50; attempt++) {
    const big = randomPolyomino(rng, nBig, 5, 5, 3);
    const small = randomPolyomino(rng, nSmall, 7, 5, chance(rng, 0.7) ? 0 : 2);
    const bb = bbox(big), bs = bbox(small);
    if (chance(rng, 0.3) || bs.w * bs.h >= bb.w * bb.h) return [big, small];
  }
  return [randomPolyomino(rng, nBig, 5, 5, 3), randomPolyomino(rng, nSmall, 7, 5, 0)];
}

function flaechenVergleichen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const nSmall = randInt(rng, 7, 13);
    const nBig = nSmall + randInt(rng, 1, 3);
    const [big, small] = twoShapes(rng, nBig, nSmall);
    const aIsBig = chance(rng, 0.5);
    const shapes = aIsBig ? [big, small] : [small, big];
    const counts = aIsBig ? [nBig, nSmall] : [nSmall, nBig];
    return {
      steps: [
        withWorked(step(
          "Zähle die Kästchen beider Figuren.",
          [gridMany(shapes, ["A", "B"]), text("Figur A: ", num(counts[0], { unit: "Kästchen", mistakes: countMistakes(counts[0], cellPerimeter(shapes[0])) }), "    Figur B: ", num(counts[1], { unit: "Kästchen", mistakes: countMistakes(counts[1], cellPerimeter(shapes[1])) }))],
          `Figur A hat ${rowCounts(shapes[0]).length} Reihen, Figur B hat ${rowCounts(shapes[1]).length}. Zähle bei jeder Figur die Reihen einzeln und addiere sie.`,
          `A: ${counts[0]} Kästchen, B: ${counts[1]} Kästchen`,
        ), [
          wl("Figur A", "Ich zähle Reihe für Reihe und addiere.", `${sumLine(rowCounts(shapes[0]))} Kästchen`),
          wl("Figur B", "Bei Figur B mache ich es genauso.", `${sumLine(rowCounts(shapes[1]))} Kästchen`),
        ]),
        withWorked({ ...step(
          "Welche Figur hat den größeren Flächeninhalt?",
          [text("Den größeren Flächeninhalt hat Figur ", sel(["A", "B"], aIsBig ? 0 : 1), ".")],
          `Figur A hat ${rowCounts(shapes[0]).length} Reihen, Figur B hat ${rowCounts(shapes[1]).length}. Vergleiche die Kästchenzahlen.`,
          `${Math.max(...counts)} Kästchen > ${Math.min(...counts)} Kästchen → Figur ${aIsBig ? "A" : "B"}`,
        ), hintRetry: `Figur A hat ${counts[0]} Kästchen, Figur B hat ${counts[1]}. Vergleiche die beiden Zahlen.` }, [wl("Vergleichen", "Die Figur mit mehr Kästchen hat den größeren Flächeninhalt, egal wie lang oder breit sie aussieht.", `${Math.max(...counts)} Kästchen > ${Math.min(...counts)} Kästchen`, `Figur ${aIsBig ? "A" : "B"} ist größer`)]),
      ],
    };
  }
  if (level === 2) {
    const count = randInt(rng, 3, 4);
    const sizes = sample(rng, [7, 8, 9, 10, 11, 12, 13, 14, 15], count);
    const shapes = sizes.map((n) => randomPolyomino(rng, n, 5, 4, pick(rng, [0, 1, 2, 3])));
    const labels = LETTERS.slice(0, count);
    return {
      steps: [withWorked({ ...step(
        "Ordne die Figuren nach ihrem Flächeninhalt.",
        [gridMany(shapes, labels, count === 4 ? 2 : 3), sortNode(rng, labels.map((l, i) => ({ text: l, key: sizes[i] })), true, "kleinster Flächeninhalt zuerst")],
        `Figur A ist ${bbox(shapes[0]).w} Kästchen breit. Zähle trotzdem bei allen ${count} Figuren die Kästchen.`,
        labels.map((l, i) => `${l}: ${sizes[i]}`).join(" · ") + " Kästchen",
      ), hintRetry: `Figur A hat ${sizes[0]} Kästchen. Suche dann die Figur mit der kleinsten Zahl.` }, [
        wl("Kästchen zählen", "Ich zähle bei jeder Figur die Kästchen.", ...labels.map((l, i) => `Figur ${l}: ${sizes[i]} Kästchen`)),
        wl("Ordnen", "Jetzt ordne ich die Figuren nach den Zahlen, die kleinste zuerst.", labels.map((l, i) => ({ l, n: sizes[i] })).sort((a, b) => a.n - b.n).map((x) => x.l).join(" < ")),
      ])],
    };
  }
  // Stufe 3: zwei Figuren sind gleich groß, sehen aber ganz verschieden aus
  const n = randInt(rng, 9, 14);
  const others = sample(rng, [-2, -1, 1, 2], 2).map((d) => n + d);
  const same1 = randomPolyomino(rng, n, 4, 4, 3);
  let same2 = randomPolyomino(rng, n, 7, 4, 0);
  for (let i = 0; i < 10 && bbox(same2).w * bbox(same2).h === bbox(same1).w * bbox(same1).h; i++) same2 = randomPolyomino(rng, n, 7, 4, 0);
  const all = shuffle(rng, [{ c: same1, n }, { c: same2, n }, ...others.map((m) => ({ c: randomPolyomino(rng, m, 5, 4, 1), n: m }))]);
  const labels = LETTERS.slice(0, 4);
  const correct = labels.filter((_, i) => all[i].n === n);
  return {
    steps: [withWorked({ ...step(
      "Zwei Figuren haben den gleichen Flächeninhalt. Welche?",
      [gridMany(all.map((a) => a.c), labels, 2), multiChoice(rng, correct.map((l) => "Figur " + l), labels.filter((l) => !correct.includes(l)).map((l) => "Figur " + l))],
      `Figur A ist ${bbox(all[0].c).w} Kästchen breit. Zähle bei allen ${labels.length} Figuren die Kästchen.`,
      labels.map((l, i) => `${l}: ${all[i].n}`).join(" · ") + ` Kästchen → ${correct.join(" und ")}`,
    ), hintRetry: `Figur A hat ${all[0].n} Kästchen. Zähle dann die anderen Figuren.` }, [
      wl("Kästchen zählen", "Ich zähle die Kästchen jeder Figur einzeln.", ...labels.map((l, i) => `Figur ${l}: ${all[i].n} Kästchen`)),
      wl("Gleiche Zahl finden", "Zwei Figuren haben dieselbe Kästchenzahl, auch wenn sie verschieden aussehen.", `Figur ${correct.join(" und Figur ")}: ${n} Kästchen`),
    ])],
  };
}

// ---------------------------------------------------------------------------
// flaeche-cm2-bestimmen (Heftkaro: 4 Kästchen = 1 cm²)

/** Polyomino aus k Zentimeter-Quadraten (je 2 × 2 Kästchen) */
function cmShape(rng: Rng, k: number): { cells: Cell[]; big: Cell[] } {
  const big = randomPolyomino(rng, k, 4, 3, 1);
  const cells: Cell[] = big.flatMap(([x, y]) => rectCells(2 * x, 2 * y, 2, 2));
  return { cells, big };
}

const CM2_HINT = "Ein Kästchen ist 5 mm breit und 5 mm lang. Wie viele passen in ein 1-cm-Quadrat?";

function cm2Bestimmen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const k = randInt(rng, 3, 9);
    const { cells, big } = cmShape(rng, k);
    const node = gridOf(cells) as Extract<Content, { t: "grid" }>;
    const b = bbox(cells);
    node.polygons = big.map(([x, y]) => ({ points: [[2 * x + 1 - b.minX, 2 * y + 1 - b.minY], [2 * x + 3 - b.minX, 2 * y + 1 - b.minY], [2 * x + 3 - b.minX, 2 * y + 3 - b.minY], [2 * x + 1 - b.minX, 2 * y + 3 - b.minY]] as Pt[] }));
    node.caption = "Jedes umrandete Quadrat ist 1 cm lang und 1 cm breit.";
    return {
      steps: [withWorked(step(
        "Bestimme den Flächeninhalt in cm².",
        [node, text("Flächeninhalt: ", num(k, { unit: "cm²", mistakes: [mk(4 * k, "Du hast die kleinen Kästchen gezählt. Zähle die umrandeten 1-cm²-Quadrate.")] }))],
        `Die Figur hat ${cells.length} kleine Kästchen. Zähle die umrandeten 1-cm²-Quadrate.`,
        `Die Figur besteht aus ${k} Quadraten mit je 1 cm², also ${k} cm².`,
      ), [wl("Quadrate zählen", "Jedes umrandete Quadrat ist 1 cm² groß. Ich zähle die umrandeten Quadrate, nicht die kleinen Kästchen.", `${k} Quadrate · 1 cm² = ${k} cm²`)])],
    };
  }
  if (level === 2) {
    const k = randInt(rng, 3, 8);
    const cells = chance(rng, 0.5) ? cmShape(rng, k).cells : randomPolyomino(rng, 4 * k, 8, 6, 2);
    const n = cells.length;
    return {
      steps: [withWorked(step(
        "Bestimme den Flächeninhalt in Kästchen und in cm².",
        [gridOf(cells, { caption: "Heftkaro: 1 Kästchen ist 5 mm lang und 5 mm breit." }), text("Flächeninhalt: ", num(n, { unit: "Kästchen", mistakes: countMistakes(n, cellPerimeter(cells)) }), " = ", num(k, { unit: "cm²", mistakes: at(1, [mk(n / 2, "Ein Kästchen ist nicht dasselbe wie ein Quadratzentimeter. Berücksichtige alle kleinen Kästchen eines 1-cm²-Quadrats."), mk(n, "Rechne die Kästchen noch in cm² um.")]) }))],
        CM2_HINT,
        `${n} Kästchen : 4 = ${k} cm²`,
      ), [
        wl("Kästchen zählen", "Ich zähle alle Kästchen der Figur.", `${sumLine(rowCounts(cells))} Kästchen`),
        wl("In cm² umrechnen", "Ein Kästchen ist 5 mm lang. Ein Quadrat mit 1 cm Seitenlänge besteht aus 2 · 2 = 4 Kästchen.", `${n} Kästchen · ¼ cm² = ${k} cm²`),
      ])],
    };
  }
  const base = chance(rng, 0.5) ? diagonalShape(rng, 4).points : scalePts(diagonalShape(rng).points, 2);
  const points = base;
  const area = shoelace(points);
  const { full, half } = cellCount(points);
  return {
    steps: [withWorked(step(
      "Bestimme den Flächeninhalt der Figur in cm².",
      [diagonalFigure(points), text("Heftkaro: 1 Kästchen ist 5 mm lang und 5 mm breit."), text("Flächeninhalt: ", num(area / 4, { unit: "cm²", mistakes: [{ ...mk(area, "Ein cm² besteht aus mehreren kleinen Kästchen; zähle die Kästchen im Raster und wandle die Anzahl um."), row: 1 }, mk((full + half) / 4, "Zwei halbe Kästchen ergeben zusammen nur ein ganzes."), mk(full / 4, "Die halben Kästchen an den schrägen Seiten fehlen noch.")] }))],
      "Fasse je zwei halbe Kästchen zu einem ganzen zusammen. Wie viele Kästchen ergeben dann 1 cm²?",
      `${full} ganze + ${half} halbe Kästchen = ${area} Kästchen; ${area} : 4 = ${area / 4} cm²`,
    ), [
      wl("Kästchen zählen", "Zwei halbe Kästchen ergeben ein ganzes. So bekomme ich die Kästchenzahl der Figur.", `${full} + ${half} : 2 = ${area} Kästchen`),
      wl("In cm² umrechnen", "4 Kästchen sind 1 cm².", `${area} Kästchen · ¼ cm² = ${area / 4} cm²`),
    ])],
  };
}

// ---------------------------------------------------------------------------
// flaeche-figur-legen (Kästchen färben)

function allCells(cols: number, rows: number, except: Set<string> = new Set()): Cell[] {
  return rectCells(0, 0, cols, rows).filter(([x, y]) => !except.has(`${x},${y}`));
}

function figurLegen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const w = randInt(rng, 2, 4);
    const len = randInt(rng, 3, 7);
    const n = w * len;
    const frame = randInt(rng, 9, 12);
    const cells = rectCells(1, 1, frame, w);
    return {
      steps: [
        withWorked({ ...step(
          `Färbe im Rahmen ein Rechteck aus ${n} Kästchen. Es soll so hoch sein wie der Rahmen. Beginne links.`,
          [{ t: "grid", cols: frame + 2, rows: w + 2, polygons: [{ points: [[1, 1], [frame + 1, 1], [frame + 1, w + 1], [1, w + 1]] }], shade: { gap: "shade", answer: n, cells, exact: rectCells(1, 1, len, w) } }],
          `Eine Spalte im Rahmen hat ${w} Kästchen. Wie viele Spalten brauchst du für ${n} Kästchen?`,
          `${len} Spalten mit je ${w} Kästchen: ${len} · ${w} = ${n}`,
        ), hintRetry: `Eine Spalte hat ${w} Kästchen, zwei Spalten haben ${w} + ${w} = ${2 * w}. Färbe dann weitere Spalten.` }, [
          wl("Kästchen je Spalte", `Der Rahmen ist ${w} Kästchen hoch. Jede Spalte hat also ${w} Kästchen.`),
          wl("Spalten färben", `Ich brauche so viele Spalten, dass ${n} Kästchen gefärbt sind.`, `${n} : ${w} = ${len} Spalten`),
        ]),
        withWorked(step(
          "Wie lang ist dein Rechteck?",
          [text("Das Rechteck ist ", num(len, { mistakes: [mk(n, "Das ist die Anzahl aller Kästchen. Gesucht ist die Länge: Wie viele Kästchen liegen in einer Reihe?")] }), ` Kästchen lang und ${w} Kästchen hoch.`)],
          `Jede gefärbte Spalte ist 1 Kästchen breit und ${w} Kästchen hoch. Zähle die gefärbten Spalten.`,
          `${len} · ${w} = ${n}, also ${len} Kästchen lang.`,
        ), [wl("Länge ablesen", `In jeder Reihe liegen so viele Kästchen nebeneinander, wie Spalten gefärbt sind.`, `${len} Spalten = ${len} Kästchen lang`)]),
      ],
    };
  }
  if (level === 2) {
    const sampleCm = pick(rng, [1, 1, 2]);
    const target = randInt(rng, 2, 9);
    const cols = randInt(rng, 12, 14);
    const rows = randInt(rng, 8, 9);
    const sw = sampleCm === 1 ? 2 : 4;
    const sx = randInt(rng, 0, 1);
    const sy = 1;
    const blocked = new Set(rectCells(sx, sy, sw, 2).map(([x, y]) => `${x},${y}`));
    return {
      steps: [withWorked({ ...step(
        `Färbe eine Figur mit einem Flächeninhalt von ${target} cm².`,
        [{
          t: "grid", cols, rows,
          polygons: [{ points: [[sx, sy], [sx + sw, sy], [sx + sw, sy + 2], [sx, sy + 2]], label: `${sampleCm} cm²` }],
          shade: { gap: "shade", answer: 4 * target, cells: allCells(cols, rows, blocked) },
        }],
        `Wie viele Kästchen gehören zu ${sampleCm} cm²? Schau dir das umrandete Muster an.`,
        `1 cm² = 4 Kästchen, also ${target} cm² = ${target} · 4 = ${4 * target} Kästchen.`,
      ), hintRetry: sampleCm === 1
        ? `Im umrandeten Muster liegen ${sw} · 2 = ${sw * 2} Kästchen. Rechne dann für ${target} cm² mit dieser Zahl.`
        : `${sw * 2} Kästchen sind ${sampleCm} cm², also ${sw * 2} : ${sampleCm} = 4 Kästchen für 1 cm². Rechne dann für ${target} cm².` }, [
        wl("Kästchen für 1 cm²", `Das umrandete Muster ist ${sampleCm} cm² groß und hat ${sw * 2} Kästchen. Also gehören zu 1 cm² genau 4 Kästchen.`),
        wl("Kästchen für die Figur", `Für ${target} cm² brauche ich ${target} mal so viele Kästchen. Die Form der Figur ist egal.`, `${target} · 4 = ${4 * target} Kästchen`),
      ])],
    };
  }
  if (chance(rng, 0.5)) {
    const template = pick(rng, [
      [[0, 0], [1, 0]], [[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [0, 1], [0, 2], [1, 2]],
    ] as Cell[][]);
    const t = template.length;
    const k = pick(rng, [2, 3, 4, 5, 6, 7, 8, 10].filter((f) => f * t <= 40));
    const cols = 14, rows = 8;
    const moved = shift(template, 1, 1);
    const blocked = new Set<string>();
    for (const [x, y] of moved) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) blocked.add(`${x + dx},${y + dy}`);
    const word = ({ 2: "doppelt", 3: "dreimal", 4: "viermal", 5: "fünfmal", 6: "sechsmal", 7: "siebenmal", 8: "achtmal", 10: "zehnmal" } as Record<number, string>)[k];
    return {
      steps: [withWorked(step(
        `Färbe eine Figur, die ${word} so groß ist wie die Vorlage.`,
        [{ t: "grid", cols, rows, filled: moved, polygons: [{ points: outline(moved), label: "Vorlage" }], shade: { gap: "shade", answer: k * t, cells: allCells(cols, rows, blocked) } }],
        `Die Vorlage besteht aus ${t} Kästchen. Wie oft musst du sie vervielfachen?`,
        `Vorlage: ${t} Kästchen, ${word} so groß: ${k} · ${t} = ${k * t} Kästchen.`,
      ), [
        wl("Vorlage zählen", `Die Vorlage besteht aus ${t} Kästchen.`),
        wl("Vervielfachen", `${word.charAt(0).toUpperCase() + word.slice(1)} so groß heißt: ${k} mal so viele Kästchen. Die Form darf anders sein.`, `${k} · ${t} = ${k * t} Kästchen`),
      ])],
    };
  }
  const n = pick(rng, [12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 48]);
  const divisors = [];
  for (let d = 1; d * d <= n; d++) if (n % d === 0) divisors.push(d);
  const widths = sample(rng, divisors, 3).sort((a, b) => a - b);
  return {
    steps: [withWorked(step(
      `Drei verschiedene Rechtecke sollen je ${n} Kästchen groß sein. Ergänze die Länge.`,
      [table(widths.map((w) => [[`${w} Kästchen`], [num(n / w, { unit: "Kästchen", mistakes: [mk(n - w, "Nicht subtrahieren: Breite mal Länge muss die Anzahl der Kästchen ergeben."), mk(n / w / 2, "Prüfe: Breite mal Länge ergibt die vorgegebene Anzahl an Kästchen.")] })]]), [["Breite"], ["Länge"]])],
      `Wie viele Reihen mit dieser Breite brauchst du für ${n} Kästchen?`,
      widths.map((w) => `${w} · ${n / w} = ${n}`).join(" · "),
    ), [wl("Länge suchen", `Breite mal Länge muss ${n} ergeben. Die Länge ist die Zahl, die mit der Breite multipliziert ${n} ergibt.`, ...widths.map((w) => `${n} : ${w} = ${n / w}`))])],
  };
}

// ---------------------------------------------------------------------------
// flaeche-zerlegen

function symmetricShape(rng: Rng): Cell[] {
  for (let attempt = 0; attempt < 100; attempt++) {
    const half = randomPolyomino(rng, randInt(rng, 4, 8), 3, 5, 1);
    const b = bbox(half);
    // rechte Kante der Hälfte an die Spiegelachse
    const touching = half.filter(([x]) => x === b.maxX);
    if (touching.length < 2) continue;
    const mirrored: Cell[] = half.map(([x, y]) => [2 * b.maxX + 1 - x, y]);
    const full = [...half, ...mirrored];
    if (simpleShape(full)) return chance(rng, 0.5) ? normalize(full) : normalize(full.map(([x, y]) => [y, x]));
  }
  return rectCells(0, 0, 4, 3);
}

function lShape(rng: Rng, even: boolean): Cell[] {
  for (let attempt = 0; attempt < 100; attempt++) {
    const W = randInt(rng, 3, 7), H = randInt(rng, 3, 6);
    const w = randInt(rng, 1, W - 1), h = randInt(rng, 1, H - 1);
    const corner = randInt(rng, 0, 3);
    const cx = corner % 2 === 0 ? 0 : W - w;
    const cy = corner < 2 ? 0 : H - h;
    const cells = rectCells(0, 0, W, H).filter(([x, y]) => !(x >= cx && x < cx + w && y >= cy && y < cy + h));
    if (even && cells.length % 2) continue;
    if (cells.length < 8 || cells.length > 30) continue;
    return cells;
  }
  return rectCells(0, 0, 4, 2);
}

function flaecheZerlegen(level: Level, rng: Rng): Draft {
  if (level === 1 || level === 2) {
    const cells = level === 1 ? symmetricShape(rng) : lShape(rng, true);
    const n = cells.length;
    const b = bbox(cells);
    const moved = shift(cells, 1 - b.minX, 1 - b.minY);
    const grid: Content = { t: "grid", cols: b.w + 2, rows: b.h + 2, polygons: [{ points: outline(moved) }], shade: { gap: "shade", answer: n / 2, cells: moved } };
    const halfGap = num(n / 2, { unit: "Kästchen", mistakes: [mk(n, "Das ist die ganze Figur. Jeder Teil ist halb so groß.")] });
    if (level === 1) {
      return {
        steps: [
          withWorked(step(
            "Die Figur soll in zwei gleich große Teile zerlegt werden. Wie groß ist ein Teil?",
            [gridOf(cells), text("ganze Figur: ", num(n, { unit: "Kästchen", mistakes: countMistakes(n, cellPerimeter(cells)) }), "    ein Teil: ", halfGap)],
            `Die Figur hat ${rowCounts(cells).length} Reihen. Zähle Reihe für Reihe und teile die Summe durch 2.`,
            `${n} Kästchen : 2 = ${n / 2} Kästchen`,
          ), [
            wl("Kästchen zählen", "Ich zähle alle Kästchen der Figur.", `${sumLine(rowCounts(cells))} Kästchen`),
            wl("Halbieren", "Zwei gleich große Teile: Jeder Teil hat die Hälfte der Kästchen.", `${n} : 2 = ${n / 2} Kästchen`),
          ]),
          withWorked(step(
            "Färbe einen der beiden Teile. Die Figur ist spiegelsymmetrisch – das hilft.",
            [grid],
            "Die Figur ist spiegelsymmetrisch. Welche Kästchen liegen links und rechts der Mitte?",
            `Ein Teil hat ${n / 2} Kästchen, z. B. die Hälfte links oder rechts von der Spiegelachse.`,
          ), [wl("Spiegelachse nutzen", `Links und rechts der Spiegelachse liegen gleich viele Kästchen. Ich färbe eine Seite, das sind ${n / 2} Kästchen.`, `${n} : 2 = ${n / 2}`)]),
        ],
      };
    }
    return {
      steps: [withWorked(step(
        "Zerlege die Figur in zwei gleich große Teile: Färbe einen Teil.",
        [grid, text("Jeder Teil ist ", halfGap, " groß.")],
        `Die Figur hat ${n} Kästchen. Wie viele Kästchen bekommt ein Teil?`,
        `${n} Kästchen : 2 = ${n / 2} Kästchen je Teil.`,
      ), [
        wl("Kästchen zählen", "Ich zähle alle Kästchen der Figur.", `${sumLine(rowCounts(cells))} Kästchen`),
        wl("Halbieren", "Jeder der zwei gleich großen Teile hat die Hälfte der Kästchen. Ich färbe einen Teil mit so vielen Kästchen.", `${n} : 2 = ${n / 2} Kästchen`),
      ])],
    };
  }
  // Stufe 3: umlegen – aus Parallelogramm oder Figur mit „Nase“ wird ein Rechteck
  let points: Pt[];
  let cut: [Pt, Pt];
  let len: number, hgt: number, wrongLen: number;
  let how: string;
  if (chance(rng, 0.5)) {
    const b = randInt(rng, 3, 6), h = randInt(rng, 2, Math.min(4, b)), s = randInt(rng, 1, 3);
    points = [[s, 0], [s + b, 0], [b, h], [0, h]];
    cut = [[s, 0], [s, h]];
    len = b; hgt = h; wrongLen = b + s;
    how = "Schneide das Dreieck links entlang der gestrichelten Linie ab und lege es rechts an.";
  } else {
    const W = randInt(rng, 4, 7), H = randInt(rng, 3, Math.min(5, W)), tw = randInt(rng, 1, 2), th = randInt(rng, 1, H - 1), ty = randInt(rng, 0, H - th);
    const cells = rectCells(0, 0, W, H).filter(([x, y]) => !(x < tw && y >= ty && y < ty + th)).concat(rectCells(W, ty, tw, th));
    points = outline(cells);
    cut = [[W, ty], [W, ty + th]];
    len = W; hgt = H; wrongLen = W + tw;
    how = "Schneide das Stück rechts entlang der gestrichelten Linie ab und setze es links in die Lücke.";
  }
  const area = len * hgt;
  const b = bbox(points);
  const items: FigureItem[] = [
    { k: "polygon", points: scalePts(points, 1, 1, 1), fill: true },
    { k: "segment", from: scalePts([cut[0]], 1, 1, 1)[0], to: scalePts([cut[1]], 1, 1, 1)[0], dashed: true },
  ];
  return {
    steps: [withWorked(step(
      how + " Welches Rechteck entsteht?",
      [
        figure(b.maxX + 2, b.maxY + 2, items, true),
        text("Länge: ", num(len, { unit: "Kästchen", mistakes: [mk(wrongLen, "Nach dem Umlegen steht nichts mehr über. Wie lang ist das Rechteck ohne das abgeschnittene Stück?")] }), "   Breite: ", num(hgt, { unit: "Kästchen" })),
        text("Flächeninhalt: ", num(area, { unit: "Kästchen", mistakes: [mk(wrongLen * hgt, "Das abgeschnittene Stück wird nur verschoben – dadurch wird die Figur nicht größer."), mk(2 * (len + hgt), "Das ist der Umfang des Rechtecks, nicht der Flächeninhalt.")] })),
      ],
      "Beim Umlegen geht nichts verloren und nichts kommt dazu. Stell dir vor, wo das abgeschnittene Stück hinpasst.",
      `Es entsteht ein Rechteck mit ${len} · ${hgt} = ${area} Kästchen – genauso viel wie die Figur vorher.`,
    ), [
      wl("Stück umlegen", "Das abgeschnittene Stück wird nur verschoben. Es geht nichts verloren und es kommt nichts dazu."),
      wl("Länge und Breite", "Das neue Rechteck ist waagerecht so lang wie die Figur ohne das umgelegte Stück und senkrecht so breit, wie die Figur hoch ist.", `Länge ${len} Kästchen, Breite ${hgt} Kästchen`),
      wl("Flächeninhalt", "Länge mal Breite gibt die Kästchenzahl.", `${len} · ${hgt} = ${area} Kästchen`),
    ])],
  };
}

// ===========================================================================
// 4.2 Flächeneinheiten (Umrechnungszahl 100)

/** Maßzahl n in `from` → Maßzahl in `to` (exakt, ohne Gleitkomma-Reste) */
const conv = (n: number, from: Unit, to: Unit) => (from.f >= to.f ? n * (from.f / to.f) : clean(n / (to.f / from.f)));
const fa = (n: number, u: Unit) => `${fmt(n)} ${u.sym}`;
const UNIT_SYMS = AREA_UNITS.map((u) => u.sym);
const steps100 = (a: Unit, b: Unit) => Math.abs(AREA_UNITS.indexOf(a) - AREA_UNITS.indexOf(b));
/** typische Umrechnungsfehler bei Flächen, mit der Regel der Flächeneinheiten */
const areaFactor = (value: number, from: Unit, to: Unit): Mistake[] => withGuide(areaFactorMistakes(value, from, to), GUIDES.einheitFlaeche);


/** Lösungswegzeile für eine Flächenumrechnung n from → to (jeder Schritt der Einheitentafel ist Faktor 100) */
function convWorked(n: number, from: Unit, to: Unit, title?: string): WorkedLine {
  const k = steps100(from, to);
  const down = from.f > to.f;
  const factor = 100 ** k;
  return wl(
    title ?? `${from.sym} → ${to.sym}`,
    `${k === 1 ? "Ein Schritt" : `${k} Schritte`} ${down ? "zur kleineren" : "zur größeren"} Einheit: ${down ? "Die Maßzahl wird größer, also mal" : "Die Maßzahl wird kleiner, also durch"} ${fmt(factor)}.`,
    `${fmt(n)} ${from.sym} ${down ? "·" : ":"} ${fmt(factor)} = ${fmt(conv(n, from, to))} ${to.sym}`,
  );
}

/** Warum 100? – Satz für Stufe 1 */
const why100 = (big: Unit, small: Unit) => big === F.a || big === F.ha || big === F.km2
  ? `${areaLine(big, small)}.`
  : `Ein Quadrat mit 1 ${big.sym.replace("²", "")} Seitenlänge hat 10 Reihen mit je 10 Quadraten zu 1 ${small.sym}: ${areaLine(big, small)}.`;

// ---------------------------------------------------------------------------
// flaecheneinheit-zuordnen

const UNIT_OBJECTS: { unit: Unit; items: string[] }[] = [
  { unit: F.mm2, items: ["ein Stecknadelkopf", "ein Filzstiftpunkt", "ein Marienkäfer", "ein Reiskorn"] },
  { unit: F.cm2, items: ["eine Briefmarke", "eine Spielkarte", "ein Radiergummi", "ein Handy-Display", "eine Euro-Münze"] },
  { unit: F.m2, items: ["ein Kinderzimmer", "ein Klassenzimmer", "eine Tischtennisplatte", "eine Terrasse", "ein Doppelbett"] },
  { unit: F.ha, items: ["ein Maisfeld", "der Zoo Hannover", "ein Golfplatz", "ein großer Bauernhof mit Feldern", "ein Stadtpark"] },
  { unit: F.km2, items: ["die Insel Norderney", "die Stadt Hannover", "Niedersachsen", "der Harz", "Deutschland", "das Steinhuder Meer"] },
];

interface SizedThing { name: string; lo: number; hi: number; step?: number }
const SIZE_FAMILIES: { unit: Unit; items: SizedThing[] }[] = [
  { unit: F.m2, items: [
    { name: "ein Doppelbett", lo: 3, hi: 4 }, { name: "ein Kinderzimmer", lo: 10, hi: 16 }, { name: "ein Klassenzimmer", lo: 55, hi: 72 },
    { name: "ein Volleyballfeld", lo: 162, hi: 162 }, { name: "eine Sporthalle", lo: 400, hi: 450, step: 5 }, { name: "ein Handballfeld", lo: 800, hi: 800 },
    { name: "ein Fußballfeld", lo: 6800, hi: 7200, step: 100 }, { name: "eine Tischtennisplatte", lo: 4, hi: 4 },
  ] },
  { unit: F.cm2, items: [
    { name: "eine Briefmarke", lo: 5, hi: 8 }, { name: "eine Spielkarte", lo: 50, hi: 58 }, { name: "eine Postkarte", lo: 148, hi: 155 },
    { name: "eine Heftseite (DIN A4)", lo: 624, hi: 624 }, { name: "ein Poster (DIN A1)", lo: 5000, hi: 5000 }, { name: "eine Euro-Münze", lo: 4, hi: 5 },
  ] },
  { unit: F.km2, items: [
    { name: "die Insel Norderney", lo: 26, hi: 26 }, { name: "die Stadt Hannover", lo: 204, hi: 204 }, { name: "der Bodensee", lo: 536, hi: 536 },
    { name: "der Harz", lo: 2200, hi: 2200 }, { name: "Niedersachsen", lo: 47_700, hi: 47_700 }, { name: "Deutschland", lo: 357_600, hi: 357_600 },
  ] },
  { unit: F.ha, items: [
    { name: "ein Schulgelände", lo: 2, hi: 4 }, { name: "der Zoo Hannover", lo: 22, hi: 22 }, { name: "der Maschsee in Hannover", lo: 78, hi: 78 },
    { name: "der Stadtwald Eilenriede in Hannover", lo: 640, hi: 640 }, { name: "ein Maisfeld", lo: 5, hi: 9 },
  ] },
];

/** Behauptungen: realistischer Bereich in `base`, angezeigt in einer kleineren Einheit */
const CLAIMS: { subj: string; base: Unit; lo: number; hi: number; shown: Unit[] }[] = [
  { subj: "Mein Butterbrot ist", base: F.cm2, lo: 90, hi: 150, shown: [F.mm2] },
  { subj: "Mein Zimmer ist", base: F.m2, lo: 10, hi: 18, shown: [F.cm2, F.dm2] },
  { subj: "Mein Bett ist", base: F.dm2, lo: 180, hi: 200, shown: [F.cm2] },
  { subj: "Unser Klassenzimmer ist", base: F.m2, lo: 55, hi: 72, shown: [F.dm2, F.cm2] },
  { subj: "Die Stadt Hannover ist", base: F.km2, lo: 204, hi: 204, shown: [F.a, F.m2] },
  { subj: "Eine Seite in meinem Heft ist", base: F.cm2, lo: 600, hi: 630, shown: [F.mm2] },
  { subj: "Eine Briefmarke ist", base: F.cm2, lo: 5, hi: 8, shown: [F.mm2] },
  { subj: "Unser Schulhof ist", base: F.a, lo: 20, hi: 60, shown: [F.m2, F.dm2] },
  { subj: "Die Tischtennisplatte ist", base: F.m2, lo: 4, hi: 4, shown: [F.dm2, F.cm2] },
  { subj: "Die Insel Norderney ist", base: F.km2, lo: 26, hi: 26, shown: [F.ha, F.a] },
  { subj: "Der Maschsee in Hannover ist", base: F.ha, lo: 78, hi: 78, shown: [F.a, F.m2] },
];

function einheitZuordnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const groups = sample(rng, UNIT_OBJECTS, 4);
    const unused = UNIT_OBJECTS.find((g) => !groups.includes(g))!;
    const chosen = groups.map((g) => ({ left: pick(rng, g.items), right: g.unit.sym }));
    const reason: Record<string, string> = {
      "mm²": "Das ist winzig: Man legt es mit Quadraten von 1 mm Seitenlänge aus.",
      "cm²": "Das kann man in der Hand halten: Quadrate von 1 cm Seitenlänge passen.",
      "m²": "Das ist so groß wie ein Raum oder ein Möbelstück: Quadrate von 1 m Seitenlänge passen.",
      ha: "Das sind Felder oder Parks: Man misst sie in Hektar, ein Hektar ist ein Quadrat mit 100 m Seitenlänge.",
      "km²": "Das ist riesig: Man misst es in Quadratkilometern.",
    };
    return {
      steps: [withWorked({ ...step(
        "Welche Flächeneinheit passt? Ordne zu.",
        [matchNode(rng, chosen, [unused.unit.sym])],
        `Frage dich bei „${chosen[0].left}“: Würdest du es mit mm², cm², m², ha oder km² auslegen?`,
        chosen.map((c) => `${c.left} → ${c.right}`).join(" · "),
      ), hintRetry: `„${chosen[0].left}“ gehört zu ${chosen[0].right}. Ordne die nächsten Gegenstände genauso zu.` }, chosen.map((c) => wl(c.left, reason[c.right] ?? "Die Einheit passt zur Größe.", `${c.left} → ${c.right}`)))],
    };
  }
  if (level === 2) {
    const family = pick(rng, SIZE_FAMILIES);
    for (let attempt = 0; attempt < 100; attempt++) {
      const items = sample(rng, family.items, 4).map((it) => ({ name: it.name, v: it.step ? it.lo + it.step * randInt(rng, 0, (it.hi - it.lo) / it.step) : randInt(rng, it.lo, it.hi) }));
      const sorted = [...items].sort((a, b) => a.v - b.v);
      if (sorted.some((it, i) => i > 0 && it.v < 2 * sorted[i - 1].v)) continue;
      // Ein Handballfeld liegt nicht „in“ einer Sporthalle: nie zusammen ziehen (Kinder würden das Feld als Teil der Halle deuten)
      if (items.some((it) => it.name.includes("Sporthalle")) && items.some((it) => it.name.includes("Handballfeld") || it.name.includes("Volleyballfeld"))) continue;
      return {
        steps: [withWorked({ ...step(
          "Ordne jedem Gegenstand die passende Größe zu.",
          [matchNode(rng, items.map((it) => ({ left: it.name, right: fa(it.v, family.unit) })))],
          `Welcher ist kleiner: ${items[0].name} oder ${items[1].name}?`,
          sorted.map((it) => `${it.name}: ${fa(it.v, family.unit)}`).join(" · "),
        ), hintRetry: `Der kleinste Gegenstand ist ${sorted[0].name} mit ${fa(sorted[0].v, family.unit)}. Ordne dann den nächsten zu.` }, [
          wl("Nach Größe ordnen", "Ich ordne die Gegenstände vom kleinsten zum größten.", sorted.map((it) => it.name).join(" < ")),
          wl("Größen zuordnen", `Die Angaben in ${family.unit.sym} ordne ich in derselben Reihenfolge zu.`, ...sorted.map((it) => `${it.name} → ${fa(it.v, family.unit)}`)),
        ])],
      };
    }
    return einheitZuordnen(1, rng);
  }
  const claims = sample(rng, CLAIMS, 4);
  const trueCount = randInt(rng, 1, 3);
  const flags = shuffle(rng, claims.map((_, i) => i < trueCount));
  const name = pick(rng, NAMES);
  const lines = claims.map((c, i) => {
    const v = randInt(rng, c.lo, c.hi);
    const shown = pick(rng, c.shown);
    const factor = flags[i] ? 1 : pick(rng, [100, 1 / 100, 10_000]);
    const realBase = clean(v * factor);
    const measure = clean(v * (c.base.f / shown.f) * factor);
    return { subj: c.subj.replace(/ ist$/, ""), text: `${c.subj} ${fa(measure, shown)} groß.`, ok: flags[i], note: `${fa(measure, shown)} = ${fa(realBase, c.base)}${flags[i] ? " – passt" : ` – ${factor > 1 ? "viel zu groß" : "viel zu klein"}`}` };
  });
  const node = multiChoice(rng, lines.filter((l) => l.ok).map((l) => l.text), lines.filter((l) => !l.ok).map((l) => l.text));
  // Lösungsweg in der Reihenfolge, in der die Aussagen im Bild stehen
  const shownLines = (node.t === "choice" ? node.options : []).map((o) => lines.find((l) => l.text === o)!);
  return {
    steps: [withWorked({ ...step(
      `${name} behauptet Folgendes. Welche Angaben können stimmen? Wähle alle aus.`,
      [node],
      `Prüfe zuerst „${lines[0].text}“: Rechne in eine Einheit um, die zum Gegenstand passt.`,
      shownLines.map((l) => l.note).join(" · "),
    ), hintRetry: `„${lines[0].text}“ ist ${lines[0].ok ? "stimmig" : "nicht stimmig"}. Prüfe dann die nächste Angabe.` }, shownLines.map((l) => wl(l.subj, l.ok ? "Umgerechnet in eine passende Einheit ist die Größe gut vorstellbar." : "Umgerechnet passt die Größe nicht zum Gegenstand.", l.note)))],
  };
}

// ---------------------------------------------------------------------------
// flaecheneinheit-naechstkleiner / -naechstgroesser

const PAIRS_BASIC: [Unit, Unit][] = [[F.m2, F.dm2], [F.dm2, F.cm2], [F.cm2, F.mm2]];
const PAIRS_LAND: [Unit, Unit][] = [[F.km2, F.ha], [F.ha, F.a], [F.a, F.m2]];
const PAIRS_ALL: [Unit, Unit][] = [...PAIRS_BASIC, ...PAIRS_LAND];

function convRow(n: number, from: Unit, to: Unit): Content {
  return text(`${fa(n, from)} = `, num(conv(n, from, to), { unit: to.sym, mistakes: areaFactor(n, from, to) }));
}

function convSteps(level: Level, rng: Rng, dir: "down" | "up"): Draft {
  const pairs = level === 1 ? PAIRS_BASIC : level === 2 ? PAIRS_LAND : PAIRS_ALL;
  const rows = level === 1 ? 1 : level === 2 ? 2 : 3;
  const chosen = level === 3 ? sample(rng, pairs, rows) : level === 2 ? sample(rng, pairs, rows) : [pick(rng, pairs)];
  const values = chosen.map(([big, small]) => {
    const k = level === 1 ? randInt(rng, 2, 99) : level === 2 ? randInt(rng, 2, 99) : pick(rng, [randInt(rng, 100, 999), randInt(rng, 10, 99) * 10, randInt(rng, 1001, 9999), randInt(rng, 1, 9) * 1000 + randInt(rng, 1, 9)]);
    return dir === "down" ? { from: big, to: small, n: k } : { from: small, to: big, n: k * 100 };
  });
  const main = withWorked(step(
    dir === "down" ? "Rechne in die nächstkleinere Einheit um." : "Rechne in die nächstgrößere Einheit um.",
    values.map((v) => convRow(v.n, v.from, v.to)),
    `Rechne ${fa(values[0].n, values[0].from)} in ${values[0].to.sym} um. Wird die Maßzahl größer oder kleiner?`,
    values.map((v) => `${fa(v.n, v.from)} = ${fa(conv(v.n, v.from, v.to), v.to)}`).join(" · "),
  ), values.map((v) => convWorked(v.n, v.from, v.to)));
  if (level > 1) return { steps: [main] };
  const [big, small] = chosen[0];
  const whyLine = wl("Warum Faktor 100?", "Bei Flächen zählen Länge und Breite: Ein Schritt zur Nachbareinheit ist 10 · 10 = 100.", areaLine(big, small));
  const first = dir === "down"
    ? withWorked(step("Wie viele kleine Einheiten passen in eine große?", [text(`1 ${big.sym} = `, num(100, { unit: small.sym, mistakes: [mk(10, "Das wäre richtig für Längen. Bei Flächen sind es 10 Reihen mit je 10 Quadraten."), mk(1000, "Zu viel: Es sind 10 Reihen mit je 10 Quadraten.")] }))], `1 ${big.sym} ist ein Quadrat mit 10 ${small.sym.replace("²", "")} Seitenlänge. Wie viele ${small.sym} liegen in einer Reihe, wie viele Reihen gibt es?`, why100(big, small)), [whyLine])
    : withWorked(step("Wie viele große Einheiten sind 100 kleine Einheiten?", [text(`100 ${small.sym} = `, num(1, { unit: big.sym, mistakes: [mk(10, "Bei Flächen ist die Umrechnungszahl 100, nicht 10.")] }))], `100 ${small.sym} bilden ein Quadrat. Wie viele große ${big.sym} sind das?`, why100(big, small)), [whyLine]);
  return { steps: [first, main] };
}

// ---------------------------------------------------------------------------
// flaecheneinheit-luecke

function lueckeRow(rng: Rng, n: number, from: Unit, to: Unit, mode: "number" | "unit"): { node: Content; expl: string; line: WorkedLine; from: Unit; to: Unit } {
  const m = conv(n, from, to);
  const expl = `${fa(n, from)} = ${fa(m, to)}`;
  const line = convWorked(n, from, to);
  const gapLeft = chance(rng, 0.3);
  if (mode === "number") {
    if (gapLeft) return { node: text(num(n, { unit: from.sym, mistakes: areaFactor(m, to, from) }), ` = ${fa(m, to)}`), expl, line, from, to };
    return { node: text(`${fa(n, from)} = `, num(m, { unit: to.sym, mistakes: areaFactor(n, from, to) })), expl, line, from, to };
  }
  if (gapLeft) return { node: text(`${fmt(n)} `, sel(UNIT_SYMS, UNIT_SYMS.indexOf(from.sym)), ` = ${fa(m, to)}`), expl, line, from, to };
  return { node: text(`${fa(n, from)} = ${fmt(m)} `, sel(UNIT_SYMS, UNIT_SYMS.indexOf(to.sym))), expl, line, from, to };
}

function randomPairValue(rng: Rng, big: Unit, small: Unit, downward: boolean, bigNumbers = false): { n: number; from: Unit; to: Unit } {
  const r = big.f / small.f;
  const k = bigNumbers ? pick(rng, [randInt(rng, 2, 99), randInt(rng, 11, 99) * 10, randInt(rng, 101, 999)]) : randInt(rng, 2, 99);
  return downward ? { n: k, from: big, to: small } : { n: k * r, from: small, to: big };
}

function einheitLuecke(level: Level, rng: Rng): Draft {
  const count = 3;
  const rows: { node: Content; expl: string; line: WorkedLine; from: Unit; to: Unit }[] = [];
  for (let i = 0; i < count; i++) {
    if (level === 3) {
      const [big, small] = pick(rng, [[F.ha, F.a], [F.a, F.m2], [F.km2, F.ha], [F.ha, F.m2], [F.km2, F.a]] as [Unit, Unit][]);
      const v = randomPairValue(rng, big, small, chance(rng, 0.5), true);
      rows.push(lueckeRow(rng, v.n, v.from, v.to, chance(rng, 0.5) ? "number" : "unit"));
    } else {
      const [big, small] = pick(rng, level === 1 ? PAIRS_BASIC : PAIRS_ALL);
      const v = randomPairValue(rng, big, small, chance(rng, 0.5));
      rows.push(lueckeRow(rng, v.n, v.from, v.to, level === 1 ? "number" : "unit"));
    }
  }
  return {
    steps: [withWorked(step(
      level === 2 ? "Ergänze die fehlende Einheit." : level === 1 ? "Ergänze die fehlende Maßzahl." : "Ergänze die fehlende Maßzahl oder Einheit.",
      rows.map((r) => r.node),
      level === 2 ? "Wie oft steckt der Faktor 100 zwischen den beiden Maßzahlen? Jeder Faktor 100 ist ein Schritt in der Einheitentafel." : `Zeile 1: ${rows[0].from.sym} nach ${rows[0].to.sym}. Wird die Maßzahl größer oder kleiner?`,
      rows.map((r) => r.expl).join(" · "),
    ), rows.map((r, i) => ({ ...r.line, title: `Zeile ${i + 1}: ${r.line.title}` })))],
  };
}

// ---------------------------------------------------------------------------
// flaecheneinheit-schrittweise

function einheitSchrittweise(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const jumps: [Unit, Unit][] = [[F.km2, F.m2], [F.m2, F.mm2], [F.ha, F.dm2], [F.ha, F.m2], [F.a, F.cm2], [F.km2, F.a]];
    const rows = sample(rng, jumps, 2).map(([big, small]) => {
      const down = chance(rng, 0.5);
      const k = randInt(rng, 2, 60);
      return down ? { n: k, from: big, to: small } : { n: k * (big.f / small.f), from: small, to: big };
    });
    return {
      steps: [withWorked(step(
        "Rechne direkt in die angegebene Einheit um.",
        rows.map((r) => convRow(r.n, r.from, r.to)),
        `Von ${rows[0].from.sym} bis ${rows[0].to.sym}: Wie viele Schritte liegen dazwischen?`,
        rows.map((r) => `${fa(r.n, r.from)} = ${fa(conv(r.n, r.from, r.to), r.to)} (${steps100(r.from, r.to)} Schritte, also ${fmt(10 ** (2 * steps100(r.from, r.to)))})`).join(" · "),
      ), rows.map((r) => convWorked(r.n, r.from, r.to)))],
    };
  }
  const len = level === 1 ? 2 : 3;
  const startIdx = randInt(rng, 0, AREA_UNITS.length - 1 - len);
  const chain = AREA_UNITS.slice(startIdx, startIdx + len + 1);
  const down = chance(rng, 0.5);
  const units = down ? chain : [...chain].reverse();
  const k = randInt(rng, 2, 90);
  const start = down ? k : k * 100 ** len;
  const parts: (string | ReturnType<typeof num>)[] = [fa(start, units[0])];
  let cur = start;
  for (let i = 1; i < units.length; i++) {
    const next = conv(cur, units[i - 1], units[i]);
    parts.push(" = ", num(next, { unit: units[i].sym, mistakes: areaFactor(cur, units[i - 1], units[i]) }));
    cur = next;
  }
  const chainLines = units.slice(1).map((u, i) => convWorked(conv(start, units[0], units[i]), units[i], u));
  return {
    steps: [withWorked(step(
      `Rechne schrittweise in ${units[units.length - 1].sym} um.`,
      [text(...parts)],
      `Von ${units[0].sym} bis ${units[units.length - 1].sym}: Bei jedem Schritt mal 100 oder durch 100?`,
      units.map((u) => fa(conv(start, units[0], u), u)).join(" = "),
    ), chainLines)],
  };
}

// ---------------------------------------------------------------------------
// flaecheneinheit-ordnen

function einheitOrdnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const rows: Inline[][][] = [];
    const expl: string[] = [];
    const lines: WorkedLine[] = [];
    const kinds = shuffle(rng, ["eq", "ten", pick(rng, ["thousand", "eq", "ten", "rand"])]);
    for (const kind of kinds) {
      const [big, small] = pick(rng, PAIRS_ALL);
      const a = randInt(rng, 2, 40);
      const b = kind === "eq" ? a * 100 : kind === "ten" ? a * 10 : kind === "thousand" ? a * 1000 : a * 100 + pick(rng, [-1, 1]) * randInt(rng, 1, 9) * 10;
      const left = { n: a, u: big };
      const right = { n: b, u: small };
      const [l, r] = chance(rng, 0.5) ? [left, right] : [right, left];
      const lv = l.n * l.u.f, rv = r.n * r.u.f;
      rows.push([[fa(l.n, l.u)], [sel(CMP, cmpIndex(lv, rv))], [fa(r.n, r.u)]]);
      expl.push(lv === rv ? `${fa(a, big)} = ${fa(b, small)}` : `${fa(a, big)} = ${fa(a * 100, small)}, also ${fa(l.n, l.u)} ${CMP[cmpIndex(lv, rv)]} ${fa(r.n, r.u)}`);
      // die Angabe in der größeren Einheit wird in die kleinere umgerechnet, dann vergleicht man die Maßzahlen
      const lSmall = l.u === big ? a * 100 : b, rSmall = r.u === big ? a * 100 : b;
      lines.push(wl(`${fa(l.n, l.u)} und ${fa(r.n, r.u)}`, "Ich rechne die Angabe in der größeren Einheit in die kleinere um und vergleiche die Maßzahlen.",
        `${fa(a, big)} = ${fa(a * 100, small)}`, `${fmt(lSmall)} ${small.sym} ${CMP[cmpIndex(lv, rv)]} ${fmt(rSmall)} ${small.sym}`));
    }
    return {
      steps: [withWorked(step(
        "Setze <, > oder = ein.",
        [table(rows)],
        `Rechne ${rows[0][0][0]} und ${rows[0][2][0]} in dieselbe Einheit um.`,
        expl.join(" · "),
      ), lines)],
    };
  }
  if (level === 2) {
    const pairs: { left: string; right: string }[] = [];
    const pairLines: WorkedLine[] = [];
    const extras: string[] = [];
    const used = new Set<string>();
    while (pairs.length < 3) {
      const [big, small] = pick(rng, PAIRS_ALL);
      const two = chance(rng, 0.4) && AREA_UNITS.indexOf(small) < AREA_UNITS.length - 1;
      const target = two ? nextSmaller(small) : small;
      const n = randInt(rng, 3, 90) * (chance(rng, 0.5) ? 1 : 10);
      const left = fa(n, big);
      const right = fa(conv(n, big, target), target);
      if (used.has(left) || used.has(right)) continue;
      used.add(left); used.add(right);
      pairs.push({ left, right });
      pairLines.push(convWorked(n, big, target, left));
      if (extras.length < 2) extras.push(fa(conv(n, big, target) / 10, target));
    }
    return {
      steps: [withWorked({ ...step(
        "Welche Angaben sind gleich groß? Ordne zu. Achtung: Es bleiben Kärtchen übrig.",
        [matchNode(rng, pairs, extras.filter((e) => !used.has(e)))],
        `Rechne ${pairs[0].left} Schritt für Schritt in die Einheit auf den Kärtchen um.`,
        pairs.map((p) => `${p.left} = ${p.right}`).join(" · "),
      ), hintRetry: `${pairs[0].left} gehört zu ${pairs[0].right}. Ordne dann die übrigen Kärtchen genauso zu.` }, [...pairLines, wl("Übrige Kärtchen", "Zu den übrig gebliebenen Kärtchen passt keine der Angaben.")])],
    };
  }
  // Stufe 3: fünf Angaben, gleiche Ziffer, verschiedene Einheiten
  const d = randInt(rng, 2, 9);
  const exps = sample(rng, [4, 5, 6, 7, 8, 9, 10, 11, 12], 5);
  const items = exps.map((e) => {
    const v = d * 10 ** e; // in mm²
    const units = AREA_UNITS.filter((u) => v % u.f === 0 && v / u.f <= 9_999_999 && v / u.f >= 1);
    const u = pick(rng, units);
    return { text: fa(v / u.f, u), key: e, unit: u };
  });
  const sorted = [...items].sort((a, b) => a.key - b.key);
  // gemeinsame Einheit: die Einheit der kleinsten Angabe (alle größeren Werte sind dann ganze Vielfache davon)
  const commonUnit = sorted[0].unit;
  const inCommon = (item: typeof sorted[number]) => d * 10 ** item.key / commonUnit.f;
  const convertLines = sorted.slice(1).filter((item) => item.unit !== commonUnit).map((item) => `${item.text} = ${fa(inCommon(item), commonUnit)}`);
  return {
    steps: [withWorked({ ...step(
      "Ordne die Flächenangaben der Größe nach.",
      [sortNode(rng, items, true, "kleinste zuerst")],
      `Rechne alle ${items.length} Angaben in dieselbe Einheit um. Vergleiche dann die Maßzahlen.`,
      `Alle Angaben in ${commonUnit.sym}: ` + sorted.map((it) => fa(inCommon(it), commonUnit)).join(" < ") + `; Endreihenfolge der ursprünglichen Angaben: ${sorted.map((it) => it.text).join(" < ")}`,
    ), hintRetry: convertLines[0]
      ? `Zuerst umrechnen: ${convertLines[0]}. Rechne dann die übrigen Angaben genauso in ${commonUnit.sym} um.`
      : `Die kleinste Angabe ist ${sorted[0].text}. Vergleiche dann die nächsten Angaben.` }, [
      wl("Gemeinsame Einheit", `Ich rechne alle Angaben in ${commonUnit.sym} um, die Einheit der kleinsten Angabe. ${sorted[0].text} bleibt, wie sie ist.`, ...convertLines),
      wl("Maßzahlen vergleichen", "Jetzt stehen alle Angaben in derselben Einheit. Ich ordne die Maßzahlen, die kleinste zuerst.", sorted.map((it) => fa(inCommon(it), commonUnit)).join(" < ")),
      wl("Originalkarten", "Diese Reihenfolge übertrage ich auf die ursprünglichen Karten.", sorted.map((it) => it.text).join(" < ")),
    ])],
  };
}

// ---------------------------------------------------------------------------
// flaecheneinheit-rechnen

function einheitRechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const [big, small] = pick(rng, PAIRS_ALL);
    const a = randInt(rng, 2, 9);
    const b = randInt(rng, 1, 9) * pick(rng, [10, 100, 1]) + randInt(rng, 0, 9) * 10;
    const bigFirst = chance(rng, 0.5);
    const aSmall = a * 100;
    const term = bigFirst ? `${fa(a, big)} + ${fa(b, small)}` : `${fa(b, small)} + ${fa(a, big)}`;
    return {
      steps: [
        withWorked(step(
          `Rechne ${fa(a, big)} in ${small.sym} um.`,
          [text(`${fa(a, big)} = `, num(aSmall, { unit: small.sym, mistakes: areaFactor(a, big, small) }))],
          `${areaLine(big, small)}.`,
          `${fa(a, big)} = ${fa(aSmall, small)}`,
        ), [convWorked(a, big, small)]),
        withWorked({ ...step(
          "Berechne die Summe.",
          [text(`${term} = `, num(aSmall + b, { unit: small.sym, mistakes: [mk(a + b, "Du hast die Maßzahlen addiert, ohne umzurechnen. Das geht nur bei gleichen Einheiten."), mk(a * 10 + b, "Bei Flächeneinheiten ist die Umrechnungszahl 100, nicht 10.")] }))],
          `${term}: Welche Zahl gehört zu ${fa(a, big)}, bevor du addierst?`,
          `${fa(aSmall, small)} + ${fa(b, small)} = ${fa(aSmall + b, small)}`,
        ), hintRetry: `${fa(a, big)} sind ${fa(aSmall, small)}. Addiere dann ${fa(b, small)}.` }, [
          wl("Gleiche Einheit", "Nur Angaben in derselben Einheit kann man addieren. Deshalb habe ich im ersten Schritt umgerechnet."),
          wl("Addieren", "Beide Angaben stehen jetzt in derselben Einheit. Ich addiere die Maßzahlen und behalte die Einheit.", `${fa(aSmall, small)} + ${fa(b, small)} = ${fa(aSmall + b, small)}`),
        ]),
      ],
    };
  }
  if (level === 2) {
    const startIdx = randInt(rng, 0, AREA_UNITS.length - 3);
    const [u1, u2, u3] = AREA_UNITS.slice(startIdx, startIdx + 3);
    const threeUnits = chance(rng, 0.5);
    const summands = threeUnits
      ? shuffle(rng, [{ n: randInt(rng, 1, 9), u: u1 }, { n: randInt(rng, 2, 60), u: u2 }, { n: randInt(rng, 5, 95), u: u3 }])
      : shuffle(rng, [{ n: randInt(rng, 2, 40), u: u2 }, { n: randInt(rng, 5, 95), u: u3 }, { n: randInt(rng, 1, 9), u: u2 }]);
    const total = summands.reduce((s, x) => s + conv(x.n, x.u, u3), 0);
    const naive = summands.reduce((s, x) => s + x.n, 0);
    const firstConv = summands.find((x) => x.u !== u3);
    return {
      steps: [withWorked({ ...step(
        `Rechne in ${u3.sym} um und berechne die Summe.`,
        [text(summands.map((x) => fa(x.n, x.u)).join(" + ") + " = ", num(total, { unit: u3.sym, mistakes: [mk(naive, "Rechne zuerst alle Summanden in dieselbe Einheit um."), mk(summands.reduce((s, x) => s + x.n * 10 ** steps100(x.u, u3), 0), "Bei Flächen ist die Umrechnungszahl 100, nicht 10.")] }))],
        `Rechne jeden Summanden in ${u3.sym} um. ${areaLine(u2, u3)}${threeUnits ? `, ${areaLine(u1, u3)}` : ""}.`,
        summands.map((x) => fa(conv(x.n, x.u, u3), u3)).join(" + ") + ` = ${fa(total, u3)}`,
      ), hintRetry: firstConv ? `${fa(firstConv.n, firstConv.u)} = ${fa(conv(firstConv.n, firstConv.u, u3), u3)}. Rechne dann die anderen Summanden um.` : `Rechne zuerst alle Summanden in ${u3.sym} um.` }, [
        ...summands.filter((x) => x.u !== u3).map((x) => convWorked(x.n, x.u, u3)),
        wl("Addieren", `Alle Summanden stehen jetzt in ${u3.sym}. Ich addiere die Maßzahlen.`, `${summands.map((x) => fa(conv(x.n, x.u, u3), u3)).join(" + ")} = ${fa(total, u3)}`),
      ])],
    };
  }
  // Stufe 3: Rechenpyramide – jeder Stein ist die Summe der beiden darunter
  const u = pick(rng, [F.ha, F.a, F.m2, F.dm2, F.cm2]);
  const U = nextBigger(u);
  const small = nextSmaller(u);
  for (let attempt = 0; attempt < 200; attempt++) {
    const t = randInt(rng, 1, 3);
    const T = 100 * t;
    const B1 = randInt(rng, 2, 16) * 5;
    const B2 = randInt(rng, 2, 16) * 5;
    const B3 = T - B1 - 2 * B2;
    if (B3 < 5 || B3 > 90) continue;
    const M1 = B1 + B2, M2 = B2 + B3;
    const b1InSmall = chance(rng, 0.5);
    const b1Text = b1InSmall ? fa(B1 * 100, small) : fa(B1, u);
    const cell = (v: number): Inline[] => [num(v, { unit: u.sym })];
    return {
      steps: [withWorked({ ...step(
        `Jeder Stein ist die Summe der beiden Steine darunter. Ergänze die fehlenden Steine in ${u.sym}.`,
        [{ t: "table", wall: true, rows: [
          [[], [], [fa(t, U)], [], []],
          [[], [fa(M1, u)], [], cell(M2), []],
          [[b1Text], [], cell(B2), [], cell(B3)],
        ] }],
        `Rechne zuerst alles in ${u.sym} um: ${areaLine(U, u)}. Fang bei dem Stein an, für den du schon zwei Nachbarn kennst.`,
        `${fa(t, U)} = ${fa(T, u)}; ${fa(T, u)} − ${fa(M1, u)} = ${fa(M2, u)}; ${fa(M1, u)} − ${fa(B1, u)} = ${fa(B2, u)}; ${fa(M2, u)} − ${fa(B2, u)} = ${fa(B3, u)}`,
      ), hintRetry: `${fa(t, U)} = ${fa(T, u)}. Ziehe dann ${fa(M1, u)} davon ab.` }, [
        convWorked(t, U, u, `Spitze in ${u.sym}`),
        ...(b1InSmall ? [convWorked(B1 * 100, small, u, `Linker Stein in ${u.sym}`)] : []),
        wl("Rechter Stein der mittleren Reihe", "Die Spitze ist die Summe der beiden mittleren Steine. Ich ziehe den bekannten Stein ab.", `${fa(T, u)} − ${fa(M1, u)} = ${fa(M2, u)}`),
        wl("Mittlerer Stein unten", "Der linke mittlere Stein ist die Summe aus dem linken und dem mittleren Stein unten. Ich ziehe den linken ab.", `${fa(M1, u)} − ${fa(B1, u)} = ${fa(B2, u)}`),
        wl("Rechter Stein unten", "Der rechte mittlere Stein ist die Summe aus dem mittleren und dem rechten Stein unten.", `${fa(M2, u)} − ${fa(B2, u)} = ${fa(B3, u)}`),
      ])],
    };
  }
  return einheitRechnen(2, rng);
}

// ---------------------------------------------------------------------------
// flaecheneinheit-laenge-flaeche

const LEN_PAIRS: [Unit, Unit][] = [[L.m, L.dm], [L.dm, L.cm], [L.cm, L.mm], [L.km, L.m], [L.m, L.cm]];

function lengthConvMistakes(n: number, from: Unit, to: Unit): Mistake[] {
  const f = from.f / to.f;
  const down = f > 1;
  const factor = down ? f : 1 / f;
  return [100, 10, 1000, 10_000].filter((x) => x !== factor).map((x) => mk(down ? n * x : n / x, x === factor * factor ? `Das ist eine Längeneinheit – hier ist die Umrechnungszahl ${fmt(factor)}, nicht ${fmt(x)}.` : `Prüfe die Umrechnungszahl: 1 ${down ? from.sym : to.sym} = ${fmt(factor)} ${down ? to.sym : from.sym}.`));
}

function laengeFlaeche(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const lengths = sample(rng, ["km", "m", "dm", "cm", "mm"], 3);
    const areas = sample(rng, ["km²", "m²", "dm²", "cm²", "mm²"], 2);
    const land = pick(rng, ["a", "ha"]);
    const all = shuffle(rng, [...lengths, ...areas, land]);
    const opts = ["Länge", "Fläche"];
    return {
      steps: [withWorked({ ...step(
        "Gehört die Einheit zu einer Länge oder zu einer Fläche?",
        [table(all.map((u) => {
          const isLength = lengths.includes(u);
          const gap = sel(opts, isLength ? 0 : 1);
          gap.mistakes = [{
            option: isLength ? 1 : 0,
            message: isLength ? `„${u}“ misst eine Strecke, keine Fläche.` : `„${u}“ misst eine Fläche, keine Strecke.`,
            why: isLength ? "Längeneinheiten haben keine Hochzahl ².": (u.includes("²") ? "Das ² zeigt, dass Quadrate gezählt werden: Das ist eine Flächeneinheit." : "Ar (a) und Hektar (ha) sind Flächeneinheiten, obwohl kein ² dabeisteht."),
            tag: isLength ? "Länge" : "Fläche", rule: isLength ? GUIDES.einheitLaenge.rule : "Flächen misst man in Quadrateinheiten (mm², cm², dm², m², km²) sowie in Ar (a) und Hektar (ha).",
            next: "Achte auf das ² und auf die besonderen Flächeneinheiten a und ha.", row: isLength ? 0 : 1, short: isLength ? "Längeneinheiten haben kein ²." : "Flächeneinheiten haben ein ² – außer a und ha.",
          }];
          return [[u], [gap]];
        }), [["Einheit"], ["Größe"]])],
        "Prüfe bei jeder Einheit, ob ein ² dahintersteht. Ar und Hektar sind die beiden Ausnahmen.",
        all.map((u) => `${u}: ${lengths.includes(u) ? "Länge" : "Fläche"}`).join(" · "),
      ), hintRetry: `„${all[0]}“ ist ${lengths.includes(all[0]) ? "eine Länge" : "eine Fläche"}. Prüfe die nächste Einheit genauso.` }, [
        wl("Längeneinheiten", "Längen misst man in mm, cm, dm, m und km. Diese Einheiten haben keine Hochzahl.", ...all.filter((u) => lengths.includes(u)).map((u) => `${u} → Länge`)),
        wl("Flächeneinheiten", "Flächen misst man in mm², cm², dm², m² und km². Dazu kommen die Einheiten a (Ar) und ha (Hektar).", ...all.filter((u) => !lengths.includes(u)).map((u) => `${u} → Fläche`)),
      ])],
    };
  }
  if (level === 2) {
    const rows: Content[] = [];
    const expl: string[] = [];
    const lines: WorkedLine[] = [];
    const kinds = shuffle(rng, ["L", "L", "A", "A"]);
    for (const kind of kinds) {
      const down = chance(rng, 0.5);
      if (kind === "L") {
        const [big, small] = pick(rng, LEN_PAIRS);
        const f = big.f / small.f;
        const k = randInt(rng, 2, 60);
        const [n, from, to] = down ? [k, big, small] : [k * f, small, big];
        const m = conv(n, from, to);
        rows.push(text(`${fa(n, from)} = `, num(m, { unit: to.sym, mistakes: withGuide(lengthConvMistakes(n, from, to), GUIDES.einheitLaenge) })));
        expl.push(`${fa(n, from)} = ${fa(m, to)}`);
        lines.push(wl(`Länge: ${from.sym} → ${to.sym}`, `Bei Längen gilt 1 ${big.sym} = ${fmt(f)} ${small.sym}. ${down ? "In die kleinere Einheit rechne ich mal" : "In die größere Einheit rechne ich durch"} ${fmt(f)}.`, `${fa(n, from)} ${down ? "·" : ":"} ${fmt(f)} = ${fa(m, to)}`));
      } else {
        const [big, small] = pick(rng, PAIRS_ALL);
        const k = randInt(rng, 2, 60);
        const [n, from, to] = down ? [k, big, small] : [k * 100, small, big];
        const m = conv(n, from, to);
        rows.push(text(`${fa(n, from)} = `, num(m, { unit: to.sym, mistakes: areaFactor(n, from, to) })));
        expl.push(`${fa(n, from)} = ${fa(m, to)}`);
        lines.push(convWorked(n, from, to, `Fläche: ${from.sym} → ${to.sym}`));
      }
    }
    return {
      steps: [withWorked(step(
        "Achtung, gemischt! Rechne in die angegebene Einheit um.",
        rows,
        "Steht bei der Zeile ein ² dahinter? Bei Flächen springt die Maßzahl je Einheit um 100, bei Längen um 10 je Stufe (m zu km: 1000).",
        expl.join(" · "),
      ), lines)],
    };
  }
  // Stufe 3: Fehler finden und korrigieren
  const name = pick(rng, NAMES);
  type St = { text: string; left: string; correct: number; unit: Unit; wrongWhy?: string; shown?: number };
  const correctAreaSt = (): St => {
    const [big, small] = pick(rng, PAIRS_ALL);
    const k = randInt(rng, 2, 50);
    return { text: `${fa(k, big)} = ${fa(k * 100, small)}`, left: fa(k, big), correct: k * 100, unit: small };
  };
  const correctLenSt = (): St => {
    const [big, small] = pick(rng, LEN_PAIRS);
    const k = randInt(rng, 2, 50);
    const m = k * (big.f / small.f);
    return { text: `${fa(k, big)} = ${fa(m, small)}`, left: fa(k, big), correct: m, unit: small };
  };
  const wrongKind = pick(rng, ["km", "ten", "dir", "unit", "len"]);
  let wrong: St;
  if (wrongKind === "km") {
    const k = randInt(rng, 1, 9);
    wrong = { text: `${fa(k, F.km2)} = ${fa(k * 1000, F.m2)}`, left: fa(k, F.km2), correct: k * 1_000_000, unit: F.m2, shown: k * 1000, wrongWhy: "Nur bei Längen gilt 1 km = 1000 m. Bei Flächen: 1 km² = 100 ha = 10 000 a = 1 000 000 m²." };
  } else if (wrongKind === "ten") {
    const [big, small] = pick(rng, PAIRS_ALL);
    const k = randInt(rng, 2, 60);
    wrong = { text: `${fa(k, big)} = ${fa(k * 10, small)}`, left: fa(k, big), correct: k * 100, unit: small, shown: k * 10, wrongWhy: `Bei Flächen ist die Umrechnungszahl 100: ${areaLine(big, small)}.` };
  } else if (wrongKind === "dir") {
    const [big, small] = pick(rng, PAIRS_ALL);
    const k = randInt(rng, 2, 60) * 100;
    wrong = { text: `${fa(k, big)} = ${fa(k / 100, small)}`, left: fa(k, big), correct: k * 100, unit: small, shown: k / 100, wrongWhy: "In die kleinere Einheit wird die Maßzahl größer: mal 100, nicht durch 100." };
  } else if (wrongKind === "unit") {
    const [big, small] = pick(rng, PAIRS_BASIC.slice(1));
    const bigger = nextBigger(big);
    const k = randInt(rng, 2, 60);
    wrong = { text: `${fa(k * 100, small)} = ${fa(k, bigger)}`, left: fa(k * 100, small), correct: k, unit: big, shown: k, wrongWhy: `Die nächstgrößere Einheit nach ${small.sym} ist ${big.sym}, nicht ${bigger.sym}.` };
  } else {
    const [big, small] = pick(rng, LEN_PAIRS.filter(([b, s]) => b.f / s.f === 10));
    const k = randInt(rng, 2, 60);
    wrong = { text: `${fa(k, big)} = ${fa(k * 100, small)}`, left: fa(k, big), correct: k * 10, unit: small, shown: k * 100, wrongWhy: `${big.sym} und ${small.sym} sind Längeneinheiten: 1 ${big.sym} = 10 ${small.sym}.` };
  }
  const others = [correctAreaSt(), correctLenSt(), chance(rng, 0.5) ? correctAreaSt() : correctLenSt()];
  const all = shuffle(rng, [wrong, ...others]);
  const texts = all.map((s) => s.text);
  if (new Set(texts).size < texts.length) return laengeFlaeche(3, rng);
  return {
    steps: [
      withWorked(step(
        `${name} hat umgerechnet. Welche Rechnung ist falsch?`,
        [{ t: "choice", options: texts, answer: [all.indexOf(wrong)] }],
        `Prüfe ${name}s Zeilen: Länge oder Fläche? Welche Umrechnungszahl gilt?`,
        `Falsch ist ${wrong.text}. ${wrong.wrongWhy}`,
      ), [
        wl("Zeilen prüfen", "Bei jeder Zeile frage ich: Ist es eine Länge oder eine Fläche? Welche Umrechnungszahl gilt und in welche Richtung?", ...all.map((s) => `${s.text}: ${s === wrong ? "falsch" : "richtig"}`)),
        wl("Der Fehler", wrong.wrongWhy!, wrong.text),
      ]),
      withWorked(step(
        "Verbessere die falsche Rechnung.",
        [text(`${wrong.left} = `, num(wrong.correct, { unit: wrong.unit.sym, mistakes: [mk(wrong.shown!, "Das ist das falsche Ergebnis von " + name + ".")] }))],
        `Rechne ${wrong.left} selbst nach. Mit welcher Umrechnungszahl?`,
        `${wrong.left} = ${fa(wrong.correct, wrong.unit)}`,
      ), [wl("Richtig umrechnen", wrong.wrongWhy!, `${wrong.left} = ${fa(wrong.correct, wrong.unit)}`)]),
    ],
  };
}

// ---------------------------------------------------------------------------
// flaecheneinheit-sachaufgaben

const TEILEN: { ctx: string; text: (total: string, n: number) => string; each: string; unit: Unit; totals: number[]; parts: number[] }[] = [
  { ctx: "Baugebiet", text: (t, n) => `Auf einem ${t} großen Grundstück sollen ${n} Reihenhäuser mit Garten gebaut werden. Alle sollen gleich viel Fläche bekommen.`, each: "für jedes Haus", unit: F.a, totals: [18, 20, 24, 30, 36], parts: [6, 8, 10, 12] },
  { ctx: "Kleingärten", text: (t, n) => `Eine ${t} große Wiese wird in ${n} gleich große Kleingärten aufgeteilt.`, each: "für jeden Garten", unit: F.ha, totals: [1, 2, 3], parts: [20, 25, 40, 50] },
  { ctx: "Schulgarten", text: (t, n) => `Der Schulgarten ist ${t} groß. Er wird in ${n} gleich große Beete für die Klassen aufgeteilt.`, each: "für jedes Beet", unit: F.a, totals: [2, 3, 4, 6], parts: [8, 10, 12, 15, 20, 24] },
  { ctx: "Campingplatz", text: (t, n) => `Ein Campingplatz an der Nordsee hat ${t} Fläche für ${n} gleich große Stellplätze.`, each: "für jeden Stellplatz", unit: F.ha, totals: [1, 2, 3], parts: [50, 100, 125, 200] },
  { ctx: "Zeltlager", text: (t, n) => `Im Zeltlager im Harz teilen sich ${n} Gruppen eine ${t} große Wiese gerecht auf.`, each: "für jede Gruppe", unit: F.a, totals: [12, 16, 18, 24, 30], parts: [4, 6, 8, 12] },
  { ctx: "Flohmarkt", text: (t, n) => `Auf dem ${t} großen Schulhof sollen ${n} gleich große Flohmarktstände Platz finden.`, each: "für jeden Stand", unit: F.a, totals: [5, 6, 8, 10], parts: [25, 40, 50, 100] },
  { ctx: "Obstwiese", text: (t, n) => `Auf einer ${t} großen Obstwiese stehen ${n} Apfelbäume. Jeder Baum hat gleich viel Platz.`, each: "für jeden Baum", unit: F.ha, totals: [1, 2], parts: [50, 80, 100, 125, 200] },
  { ctx: "Bauernhof", text: (t, n) => `Ein Bauer teilt ${t} Ackerland in ${n} gleich große Felder für verschiedene Gemüsesorten.`, each: "für jedes Feld", unit: F.ha, totals: [2, 3, 4, 6], parts: [8, 10, 12, 15, 20, 24] },
];

const SAMMELN: { ctx: string; text: (n: number, each: number) => string; each: number[]; counts: number[] }[] = [
  { ctx: "Solarpark", text: (n, e) => `Ein Solarpark besteht aus ${fmt(n)} Solarmodulen. Jedes Modul ist ${e} m² groß.`, each: [2], counts: [5000, 10_000, 15_000, 20_000, 25_000, 30_000, 40_000, 50_000] },
  { ctx: "Parkplatz", text: (n, e) => `Ein großer Parkplatz am Freizeitpark hat ${fmt(n)} Stellplätze mit Fahrwegen. Jeder braucht ${e} m².`, each: [20, 25], counts: [400, 500, 800, 1000, 1200, 1500, 2000] },
  { ctx: "Kleingartenanlage", text: (n, e) => `Eine Kleingartenanlage hat ${n} Gärten mit je ${e} m².`, each: [200, 250, 400, 500], counts: [20, 40, 50, 60, 80, 100, 120, 200] },
  { ctx: "Gewächshäuser", text: (n, e) => `Eine Gärtnerei hat ${n} Gewächshäuser mit je ${fmt(e)} m² Grundfläche.`, each: [500, 1000, 2000, 2500, 5000], counts: [2, 4, 5, 6, 8, 10, 12, 20] },
  { ctx: "Strand", text: (n, e) => `Am Nordseestrand stehen ${fmt(n)} Strandkörbe. Jeder hat ${e} m² Platz um sich herum.`, each: [10, 20, 25], counts: [400, 500, 800, 1000, 1500, 2000] },
  { ctx: "Gemüsehof", text: (n, e) => `Ein Gemüsehof hat ${fmt(n)} Beete mit je ${e} m².`, each: [20, 25, 50], counts: [200, 400, 500, 800, 1000, 1200, 2000] },
  { ctx: "Maislabyrinth", text: (n, e) => `Ein Maislabyrinth besteht aus ${fmt(n)} Feldstücken mit je ${e} m².`, each: [25, 50, 100], counts: [100, 200, 400, 600, 800, 1200] },
];

const GEHEGE: { ctx: string; animal: string; base: number; baseArea: number; extra: number; unitBase: Unit }[] = [
  { ctx: "Kängurus", animal: "Kängurus", base: 5, baseArea: 3, extra: 30, unitBase: F.a },
  { ctx: "Ziegen", animal: "Ziegen", base: 4, baseArea: 2, extra: 25, unitBase: F.a },
  { ctx: "Alpakas", animal: "Alpakas", base: 3, baseArea: 10, extra: 100, unitBase: F.a },
  { ctx: "Esel", animal: "Esel", base: 2, baseArea: 8, extra: 200, unitBase: F.a },
  { ctx: "Schafe", animal: "Schafe", base: 10, baseArea: 20, extra: 100, unitBase: F.a },
  { ctx: "Kaninchen", animal: "Kaninchen", base: 2, baseArea: 6, extra: 2, unitBase: F.m2 },
  { ctx: "Pferde", animal: "Pferde", base: 2, baseArea: 1, extra: 3000, unitBase: F.ha },
];

function einheitSachaufgaben(level: Level, rng: Rng): Draft {
  if (level === 1) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const c = pick(rng, TEILEN);
      const total = pick(rng, c.totals);
      const n = pick(rng, c.parts);
      const totalM2 = conv(total, c.unit, F.m2);
      if (totalM2 % n) continue;
      const each = totalM2 / n;
      return {
        context: c.ctx,
        intro: [text(c.text(fa(total, c.unit), n))],
        steps: [
          withWorked(step(
            `Rechne die Fläche in m² um.`,
            [text(`${fa(total, c.unit)} = `, num(totalM2, { unit: "m²", mistakes: areaFactor(total, c.unit, F.m2) }))],
            `Wie viele m² sind 1 ${c.unit.sym}? Rechne dann ${fa(total, c.unit)} um.`,
            `${fa(total, c.unit)} = ${fa(totalM2, F.m2)}`,
          ), [convWorked(total, c.unit, F.m2)]),
          withWorked({ ...step(
            `Wie groß ist die Fläche ${c.each}?`,
            [text(`${fa(totalM2, F.m2)} : ${n} = `, num(each, { unit: "m²", mistakes: [mk(total / n, "Rechne zuerst in m² um."), mk(totalM2 * n, "Aufteilen heißt dividieren.")] }))],
            `Die ganze Fläche wird in ${n} gleich große Teile geteilt.`,
            `${fa(totalM2, F.m2)} : ${n} = ${fa(each, F.m2)}`,
          ), hintRetry: `Die Fläche ist ${fa(totalM2, F.m2)}. Teile sie durch ${n}.` }, [
          wl("Gleich große Teile", "Alle Teile sollen gleich groß sein. Dann bekommt jeder Teil denselben Anteil der ganzen Fläche."),
          wl("Aufteilen", `Die ganze Fläche wird in ${n} gleich große Teile geteilt. Ich dividiere.`, `${fmt(totalM2)} m² : ${n} = ${fmt(each)} m²`),
        ]),
        ],
      };
    }
  }
  if (level === 2) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const c = pick(rng, SAMMELN);
      const e = pick(rng, c.each);
      const n = pick(rng, c.counts);
      const total = n * e;
      if (total % 10_000) continue;
      const ha = total / 10_000;
      return {
        context: c.ctx,
        intro: [text(c.text(n, e))],
        steps: [withWorked(step(
          "Wie groß ist die Fläche insgesamt? Gib sie in m² und in ha an.",
          [text("Gesamtfläche: ", num(total, { unit: "m²", mistakes: [mk(n + e, "Viele gleiche Flächen: multiplizieren, nicht addieren.")] }), " = ", num(ha, { unit: "ha", mistakes: [mk(total / 100, "Diese Maßzahl entspricht einer anderen Flächeneinheit. Prüfe, welche Einheit gefragt ist."), mk(total / 1000, "Der Umrechnungsfaktor passt nicht zum Schritt von m² zu ha.")] }))],
          `Es sind ${fmt(n)} gleiche Flächen von je ${fa(e, F.m2)}. Was rechnest du für die Gesamtfläche in m²?`,
          `${fmt(n)} · ${fa(e, F.m2)} = ${fa(total, F.m2)} = ${fa(ha, F.ha)}`,
        ), [
          wl("Gesamtfläche in m²", "Es sind viele gleich große Stücke: Ich multipliziere die Anzahl mit der Fläche eines Stücks.", `${fmt(n)} · ${fa(e, F.m2)} = ${fa(total, F.m2)}`),
          convWorked(total, F.m2, F.ha, "In ha umrechnen"),
        ])],
      };
    }
  }
  const c = pick(rng, GEHEGE);
  if (chance(rng, 0.5)) {
    // Mindestfläche für eine Anzahl Tiere
    const more = randInt(rng, 2, 8);
    const nAnimals = c.base + more;
    const baseSmall = conv(c.baseArea, c.unitBase, F.m2);
    const total = baseSmall + more * c.extra;
    const baseText = fa(c.baseArea, c.unitBase);
    return {
      context: c.ctx,
      intro: [text(`Im Tierpark gilt: ${c.base} ${c.animal} brauchen zusammen mindestens ${baseText} Fläche. Für jedes weitere Tier kommen ${fa(c.extra, F.m2)} dazu.`)],
      steps: [
        withWorked(step(
          `Wie viele Tiere kommen zu den ersten ${c.base} dazu, wenn ${nAnimals} ${c.animal} im Gehege leben sollen?`,
          [text("weitere Tiere: ", num(more, { mistakes: [mk(nAnimals, `Die ersten ${c.base} Tiere sind schon in den ${baseText} enthalten.`)] }))],
          `Die ${baseText} gilt für die ersten ${c.base} Tiere. Wie viele Tiere sind noch nicht mitgerechnet?`,
          `${nAnimals} − ${c.base} = ${more}`,
        ), [
          wl("Grundfläche", `Für die ersten ${c.base} ${c.animal} gilt schon die Grundfläche. Nur die weiteren Tiere brauchen zusätzlichen Platz.`),
          wl("Weitere Tiere", `Ich ziehe die ersten ${c.base} Tiere von allen Tieren ab.`, `${nAnimals} − ${c.base} = ${more}`),
        ]),
        withWorked({ ...step(
          `Wie groß muss das Gehege für ${nAnimals} ${c.animal} mindestens sein?`,
          [text("Mindestfläche: ", num(total, { unit: "m²", mistakes: [mk(c.baseArea + more * c.extra, `Rechne ${baseText} zuerst in m² um.`), mk(baseSmall + nAnimals * c.extra, `Für die ersten ${c.base} Tiere gilt schon die Grundfläche.`)] }))],
          c.unitBase === F.m2 ? `Zur Grundfläche kommen noch ${more} · ${fa(c.extra, F.m2)} dazu.` : `${baseText} in m² umrechnen, dann ${more} · ${fa(c.extra, F.m2)} dazuzählen.`,
          (c.unitBase === F.m2 ? "" : `${baseText} = ${fa(baseSmall, F.m2)}; `) + `${fa(baseSmall, F.m2)} + ${more} · ${fa(c.extra, F.m2)} = ${fa(total, F.m2)}`,
        ), hintRetry: c.unitBase === F.m2
          ? `${more} · ${fa(c.extra, F.m2)} = ${fa(more * c.extra, F.m2)}. Zähle das dann zur Grundfläche ${baseText} dazu.`
          : `${baseText} = ${fa(baseSmall, F.m2)}. Rechne dann ${more} · ${fa(c.extra, F.m2)} dazu.` }, [
          ...(c.unitBase === F.m2 ? [] : [convWorked(c.baseArea, c.unitBase, F.m2, "Grundfläche in m²")]),
          wl("Zusatzfläche", `Jedes weitere Tier braucht ${fa(c.extra, F.m2)} mehr.`, `${more} · ${fmt(c.extra)} m² = ${fmt(more * c.extra)} m²`),
          wl("Mindestfläche", "Grundfläche und Zusatzfläche werden addiert.", `${fmt(baseSmall)} m² + ${fmt(more * c.extra)} m² = ${fmt(total)} m²`),
        ]),
      ],
    };
  }
  // Fläche halbieren (Wege), dann Gehege gleicher Größe einteilen
  for (let attempt = 0; attempt < 200; attempt++) {
    const ha = randInt(rng, 1, 4);
    const restA = ha * 100 / 2;
    const each = pick(rng, [5, 10, 25, 50].filter((x) => x < restA));
    if (restA % each) continue;
    const count = restA / each;
    const place = pick(rng, ["Der Tierpark", "Der Wildpark im Harz", "Der Zoo", "Der Erlebnisbauernhof"]);
    return {
      context: place,
      intro: [text(`${place} wird um ${fa(ha, F.ha)} vergrößert. Die Hälfte ist für Wege und Wiesen. Auf der anderen Hälfte entstehen neue Gehege mit je ${fa(each, F.a)}.`)],
      steps: [
        withWorked(step(
          "Wie viel Fläche bleibt für die Gehege?",
          [text("Fläche für Gehege: ", num(restA, { unit: "a", mistakes: [mk(ha * 100, "Die Hälfte ist für Wege – teile noch durch 2."), mk(ha * 10 / 2, "1 ha = 100 a, nicht 10 a.")] }))],
          "1 ha = 100 a. Und dann die Hälfte.",
          `${fa(ha, F.ha)} = ${fa(ha * 100, F.a)}; die Hälfte: ${fa(restA, F.a)}`,
        ), [
          convWorked(ha, F.ha, F.a),
          wl("Hälfte", "Nur die Hälfte der Fläche ist für Gehege.", `${fa(ha * 100, F.a)} : 2 = ${fa(restA, F.a)}`),
        ]),
        withWorked(step(
          "Wie viele Gehege passen darauf?",
          [text("Anzahl der Gehege: ", num(count, { mistakes: [mk(restA * each, "Aufteilen heißt dividieren.")] }))],
          `Wie oft passen ${fa(each, F.a)} in ${fa(restA, F.a)}?`,
          `${fmt(restA)} : ${each} = ${count}`,
        ), [
          wl("Gleich große Gehege", "Jedes Gehege soll gleich groß sein. Ich prüfe, wie oft ein Gehege in die Fläche passt."),
          wl("Gehege einteilen", `Ich zähle, wie oft ${fa(each, F.a)} in ${fa(restA, F.a)} passen.`, `${fa(restA, F.a)} : ${fa(each, F.a)} = ${count}`),
        ]),
      ],
    };
  }
  return einheitSachaufgaben(2, rng);
}

// ===========================================================================
// 4.3 Flächeninhalt eines Rechtecks

const fl = (n: number, u: Unit) => `${fmt(n)} ${u.sym}`;
const r1 = (x: number) => Math.round(x * 10) / 10;

/** Skizze eines Rechtecks im richtigen Seitenverhältnis; Beschriftung oben (Länge) und rechts (Breite). */
function rectSketch(a: number, b: number, top: string | null, right: string | null, inner?: string): Content {
  const ratio = a / b;
  let W = 8;
  let H = 8 / ratio;
  if (H > 4.5) { H = 4.5; W = Math.min(8, 4.5 * ratio); }
  W = r1(Math.max(W, 1.6));
  H = r1(Math.max(H, 1.4));
  const ox = 2, oy = 1.2;
  const pts: Pt[] = [[ox, oy], [ox + W, oy], [ox + W, oy + H], [ox, oy + H]];
  return figure(r1(W + 4), r1(H + 2.4), [
    { k: "polygon", points: pts, fill: true, sideLabels: [top, right, null, null], label: inner },
    { k: "right-angle", at: [ox, oy + H], a: [ox, oy], b: [ox + W, oy + H] },
  ]);
}

/** typische Fehler bei A = a · b */
const areaMistakes = (a: number, b: number): Mistake[] => {
  const area = a * b;
  const candidates = [
    mk(2 * a + 2 * b, "Das ist der Umfang. Für den Flächeninhalt rechnest du Länge mal Breite."),
    mk(a + b, "Du hast addiert. Für den Flächeninhalt wird multipliziert: Länge mal Breite."),
    mk(area - a, "Das ist zu wenig: Eine Länge fehlt im Produkt. Prüfe die Multiplikation."),
    mk(area + a, "Das ist zu viel: Eine Länge ist einmal zu oft mitgerechnet. Prüfe die Multiplikation."),
    mk(area - 1, "Knapp daneben. Rechne die Multiplikation noch einmal nach."),
    mk(area + 1, "Knapp daneben. Rechne die Multiplikation noch einmal nach."),
    mk(area + 2, "Knapp daneben. Rechne die Multiplikation noch einmal nach."),
  ];
  const seen = new Set([area]);
  return withGuide(candidates.filter((item) => item.value > 0 && !seen.has(item.value) && !!seen.add(item.value)), GUIDES.flaeche);
};


// ---------------------------------------------------------------------------
// rechteck-flaeche-berechnen

const PLAN_CONTEXTS: { ctx: string; what: string; scale: number[] }[] = [
  { ctx: "Beet", what: "ein Gemüsebeet im Schulgarten", scale: [1] },
  { ctx: "Schulhof", what: "den neuen Spielbereich auf dem Schulhof", scale: [2, 5] },
  { ctx: "Zimmer", what: "den Boden eines Zimmers", scale: [1] },
  { ctx: "Schwimmbecken", what: "ein Schwimmbecken", scale: [2, 5] },
  { ctx: "Sportplatz", what: "ein Kleinspielfeld", scale: [5, 10] },
  { ctx: "Garten", what: "einen Garten", scale: [2, 3] },
  { ctx: "Parkplatz", what: "einen Parkplatz", scale: [5, 10] },
  { ctx: "Pferdekoppel", what: "eine Pferdekoppel", scale: [10, 20] },
];

function flaecheBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    let a = randInt(rng, 2, 10), b = randInt(rng, 2, 8);
    if (a === b) a = a === 10 ? 9 : a + 1;
    const unit = L.cm;
    const area = SQUARE[unit.sym];
    const cells = rectCells(1, 1, a, b);
    return {
      steps: [
        withWorked(step(
          `Das Rechteck ist ${fl(a, unit)} lang und ${fl(b, unit)} breit. Wie viele Quadrate mit 1 cm² passen hinein?`,
          [
            { t: "grid", cols: a + 2, rows: b + 2, filled: cells, polygons: [{ points: outline(cells) }], caption: "Im Bild ist jedes Kästchen ein Quadrat mit 1 cm Seitenlänge." },
            text(num(b, { mistakes: [mk(a, "Eine Reihe liegt waagerecht. Wie viele Reihen liegen übereinander?")] }), " Reihen mit je ", num(a, { mistakes: [mk(b, "Zähle die Quadrate in einer waagerechten Reihe.")] }), " Quadraten"),
          ],
          "Zähle die Quadrate in der oberen Reihe. Zähle dann die Reihen darunter.",
          `${b} Reihen mit je ${a} Quadraten`,
        ), [wl("Reihen und Quadrate", `Eine Reihe liegt waagerecht und ist ${fl(a, unit)} lang, also passen ${a} Quadrate hinein. Das Rechteck ist ${fl(b, unit)} breit, also gibt es ${b} Reihen.`, `${b} Reihen mit je ${a} Quadraten`)]),
        withWorked(step(
          "Berechne den Flächeninhalt.",
          [text(`A = ${fl(a, unit)} · ${fl(b, unit)} = `, num(a * b, { unit: area.sym, mistakes: areaMistakes(a, b) }))],
          `Jede Reihe hat ${a} Quadrate, es liegen ${b} Reihen übereinander. Was rechnest du damit?`,
          `A = ${a} · ${b} ${area.sym} = ${a * b} ${area.sym}`,
        ), [wl("Länge mal Breite", `Jedes Quadrat hat 1 ${area.sym}. Alle Reihen zusammen: Anzahl der Reihen mal Quadrate je Reihe, das ist Länge mal Breite.`, `A = ${fl(a, unit)} · ${fl(b, unit)} = ${fl(a * b, area)}`)]),
      ],
    };
  }
  if (level === 2) {
    const kind = pick(rng, ["zweistellig", "zehner", "km"]);
    let a: number, b: number, unit: Unit;
    if (kind === "zweistellig") { a = randInt(rng, 11, 25); b = randInt(rng, 3, 9); unit = pick(rng, [L.m, L.cm]); }
    else if (kind === "zehner") { a = randInt(rng, 2, 9) * 10; b = randInt(rng, 2, 9) * 10; unit = L.m; if (a === b) b = b === 90 ? 80 : b + 10; }
    else { a = randInt(rng, 3, 15); b = randInt(rng, 2, 9); unit = L.km; if (a === b) a++; }
    const area = SQUARE[unit.sym];
    const unitOptions = [unit.sym, area.sym, unit === L.km ? "m²" : unit === L.m ? "km²" : "mm²"];
    const opts = shuffle(rng, unitOptions);
    return {
      steps: [withWorked(step(
        "Berechne den Flächeninhalt des Rechtecks. Wähle auch die Einheit.",
        [rectSketch(a, b, fl(a, unit), fl(b, unit)), text("A = ", num(a * b, { mistakes: areaMistakes(a, b) }), " ", sel(opts, opts.indexOf(area.sym)))],
        `Welche Flächeneinheit gehört zu ${unit.sym}? Multipliziere dann die beiden Seiten.`,
        `A = ${fl(a, unit)} · ${fl(b, unit)} = ${fl(a * b, area)}`,
      ), [
        wl("Länge mal Breite", "Der Flächeninhalt eines Rechtecks ist Länge mal Breite.", `A = ${fl(a, unit)} · ${fl(b, unit)} = ${fl(a * b, area)}`),
        wl("Einheit", `Länge und Breite sind in ${unit.sym} angegeben. Ein Quadrat mit 1 ${unit.sym} Seitenlänge hat 1 ${area.sym}, also steht das Ergebnis in ${area.sym}.`, `A = ${fl(a * b, area)}`),
      ])],
    };
  }
  const c = pick(rng, PLAN_CONTEXTS);
  const s = pick(rng, c.scale);
  const w = randInt(rng, 3, 9), h = randInt(rng, 2, Math.min(6, w - 1)); // Länge (waagerecht) immer größer als die Breite
  const cells = rectCells(1, 1, w, h);
  const a = w * s, b = h * s;
  return {
    context: c.ctx,
    steps: [withWorked(step(
      `Der Plan zeigt ${c.what}. Bestimme die Seitenlängen und den Flächeninhalt.`,
      [
        { t: "grid", cols: w + 2, rows: h + 2, filled: cells, polygons: [{ points: outline(cells) }], caption: `Maßstab: 1 Kästchenlänge im Plan ≙ ${s} m in Wirklichkeit` },
        text("Länge: ", num(a, { unit: "m", mistakes: [mk(w, `Das ist die Länge im Plan (in Kästchen). 1 Kästchenlänge ≙ ${s} m.`)] }), "   Breite: ", num(b, { unit: "m", mistakes: [mk(h, `Das ist die Breite im Plan (in Kästchen). 1 Kästchenlänge ≙ ${s} m.`)] })),
        text("Flächeninhalt: ", num(a * b, { unit: "m²", mistakes: [mk(w * h, "Das ist die Anzahl der Kästchen. Rechne mit den wirklichen Längen."), mk(w * h * s, "Beide Seiten müssen mit dem Maßstab umgerechnet werden – nicht nur eine."), ...areaMistakes(a, b)] })),
      ],
      `Die Länge ist ${w} Kästchen lang, die Breite ${h}. Jede Kästchenlänge steht für ${s} m.`,
      `${w} Kästchen · ${s} m = ${a} m, ${h} Kästchen · ${s} m = ${b} m; A = ${a} m · ${b} m = ${fl(a * b, F.m2)}`,
    ), [
      wl("Seitenlängen in Wirklichkeit", `Eine Kästchenlänge im Plan steht für ${s} m. Die Länge ist ${w} Kästchen lang, die Breite ${h} Kästchen.`, `${w} Kästchen · ${s} m = ${a} m`, `${h} Kästchen · ${s} m = ${b} m`),
      wl("Flächeninhalt", "Jetzt Länge mal Breite mit den wirklichen Maßen.", `${a} m · ${b} m = ${fmt(a * b)} m²`),
    ])],
  };
}

// ---------------------------------------------------------------------------
// rechteck-flaeche-umrechnen

const ERR_TYPES = {
  unit: "Die Einheit ist falsch: Ein Flächeninhalt wird in cm², m² … angegeben.",
  convert: "Die Seitenlängen wurden nicht in dieselbe Einheit umgerechnet.",
  add: "Es wurde addiert statt multipliziert.",
  none: "Die Rechnung ist richtig.",
} as const;

function flaecheUmrechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const a = randInt(rng, 2, 9);
    const bmm = pick(rng, [randInt(rng, 3, 9), randInt(rng, 11, 25)]);
    const amm = a * 10;
    return {
      steps: [
        withWorked(step(
          `Ein Rechteck ist ${fl(a, L.cm)} lang und ${fl(bmm, L.mm)} breit. Rechne die Länge in mm um.`,
          [rectSketch(amm, bmm, fl(a, L.cm), fl(bmm, L.mm)), text(`${fl(a, L.cm)} = `, num(amm, { unit: "mm", mistakes: withGuide([mk(a * 100, "1 cm = 10 mm – bei Längen ist die Umrechnungszahl 10.")], GUIDES.einheitLaenge) }))],
          `Die Länge ist ${a} cm. Wie viele mm sind 1 cm?`,
          `${fl(a, L.cm)} = ${fl(amm, L.mm)}`,
        ), [lenWorked(a, L.cm, L.mm, "Länge in mm")]),
        withWorked({ ...step(
          "Berechne den Flächeninhalt in mm².",
          [text(`A = ${fl(amm, L.mm)} · ${fl(bmm, L.mm)} = `, num(amm * bmm, { unit: "mm²", mistakes: [mk(a * bmm, "Rechne mit der umgerechneten Länge in mm."), ...areaMistakes(amm, bmm)] }))],
          `Beide Seiten stehen jetzt in mm. Multipliziere ${bmm} mm mit der Länge in mm.`,
          `A = ${amm} mm · ${bmm} mm = ${fl(amm * bmm, F.mm2)}`,
        ), hintRetry: `Die Länge in mm ist ${fl(amm, L.mm)}. Multipliziere sie mit ${fl(bmm, L.mm)}.` }, [wl("Flächeninhalt", "Beide Seiten sind jetzt in mm. Länge mal Breite.", `${fl(amm, L.mm)} · ${fl(bmm, L.mm)} = ${fl(amm * bmm, F.mm2)}`)]),
      ],
    };
  }
  if (level === 2) {
    const kind = pick(rng, ["m-dm", "km-m", "dm-cm", "m-cm"]);
    let big: Unit, small: Unit, a: number, b: number;
    if (kind === "m-dm") { big = L.m; small = L.dm; a = randInt(rng, 2, 9); b = randInt(rng, 11, 29); }
    else if (kind === "km-m") { big = L.km; small = L.m; a = randInt(rng, 2, 9); b = randInt(rng, 1, 9) * 100; }
    else if (kind === "dm-cm") { big = L.dm; small = L.cm; a = randInt(rng, 3, 9); b = randInt(rng, 12, 25); }
    else { big = L.m; small = L.cm; a = randInt(rng, 2, 5); b = randInt(rng, 3, 9) * 10; }
    const f = big.f / small.f;
    const aSmall = a * f;
    const area = SQUARE[small.sym];
    const first = chance(rng, 0.5);
    return {
      steps: [withWorked(step(
        `Berechne den Flächeninhalt des Rechtecks in ${area.sym}.`,
        [
          rectSketch(aSmall, b, first ? fl(a, big) : fl(b, small), first ? fl(b, small) : fl(a, big)),
          text(`${fl(a, big)} = `, num(aSmall, { unit: small.sym, mistakes: withGuide([mk(a * f * 10, `Prüfe die Umrechnung: 1 ${big.sym} = ${fmt(f)} ${small.sym}.`), mk(a * f / 10, `Prüfe die Umrechnung: 1 ${big.sym} = ${fmt(f)} ${small.sym}.`)], GUIDES.einheitLaenge) })),
          text("A = ", num(aSmall * b, { unit: area.sym, mistakes: [mk(a * b, "Rechne zuerst beide Seiten in dieselbe Einheit um."), ...areaMistakes(aSmall, b)] })),
        ],
        `Rechne ${fl(a, big)} zuerst in ${small.sym} um. Dann Länge mal Breite.`,
        `${fl(a, big)} = ${fl(aSmall, small)}; A = ${fmt(aSmall)} ${small.sym} · ${fl(b, small)} = ${fl(aSmall * b, area)}`,
      ), [
        lenWorked(a, big, small, `Seite in ${small.sym}`),
        wl("Flächeninhalt", `Beide Seiten sind jetzt in ${small.sym}. Länge mal Breite.`, `${fl(aSmall, small)} · ${fl(b, small)} = ${fl(aSmall * b, area)}`),
      ])],
    };
  }
  // Stufe 3: Rechnung prüfen (in etwa 40 % der Aufgaben ist sie richtig) und gegebenenfalls verbessern
  const name = pick(rng, NAMES);
  const isRight = quota(rng, 1, 0.4)[0];
  const type = isRight ? "none" : pick(rng, ["unit", "convert", "add", "convert"] as const);
  let task: string, shown: string, correct: number, unit: Unit, wrongValue: number, check: string[];
  if (type === "unit") {
    const u = pick(rng, [L.cm, L.m, L.mm]);
    const a = randInt(rng, 3, 12), b = randInt(rng, 2, 9);
    task = `Rechteck mit a = ${fl(a, u)} und b = ${fl(b, u)}`;
    shown = `A = ${fl(a, u)} · ${fl(b, u)} = ${fl(a * b, u)}`;
    correct = a * b; unit = SQUARE[u.sym]; wrongValue = -1;
    check = [`A = ${fl(a, u)} · ${fl(b, u)} = ${fl(a * b, unit)}`];
  } else if (type === "convert") {
    const variant = pick(rng, [
      { big: L.m, small: L.cm, a: randInt(rng, 11, 19) * 10, b: randInt(rng, 2, 4) },
      { big: L.m, small: L.dm, a: randInt(rng, 12, 30), b: randInt(rng, 2, 6) },
      { big: L.dm, small: L.cm, a: randInt(rng, 12, 25), b: randInt(rng, 2, 5) },
    ]);
    const f = variant.big.f / variant.small.f;
    task = `Rechteck mit a = ${fl(variant.a, variant.small)} und b = ${fl(variant.b, variant.big)}`;
    shown = `A = ${fl(variant.a, variant.small)} · ${fl(variant.b, variant.big)} = ${fl(variant.a * variant.b, SQUARE[variant.big.sym])}`;
    correct = variant.a * variant.b * f; unit = SQUARE[variant.small.sym]; wrongValue = variant.a * variant.b;
    check = [`${fl(variant.b, variant.big)} = ${fl(variant.b * f, variant.small)}`, `A = ${fl(variant.a, variant.small)} · ${fl(variant.b * f, variant.small)} = ${fl(correct, unit)}`];
  } else if (type === "add") {
    const u = pick(rng, [L.cm, L.m]);
    const a = randInt(rng, 4, 12), b = randInt(rng, 2, 9);
    task = `Rechteck mit a = ${fl(a, u)} und b = ${fl(b, u)}`;
    shown = `A = ${fl(a, u)} + ${fl(b, u)} = ${fl(a + b, SQUARE[u.sym])}`;
    correct = a * b; unit = SQUARE[u.sym]; wrongValue = a + b;
    check = [`A = ${fl(a, u)} · ${fl(b, u)} = ${fl(a * b, unit)}`];
  } else {
    const u = pick(rng, [L.cm, L.m]);
    const a = randInt(rng, 4, 12), b = randInt(rng, 2, 9);
    task = `Rechteck mit a = ${fl(a, u)} und b = ${fl(b, u)}`;
    shown = `A = ${fl(a, u)} · ${fl(b, u)} = ${fl(a * b, SQUARE[u.sym])}`;
    correct = a * b; unit = SQUARE[u.sym]; wrongValue = -1;
    check = [`A = ${fl(a, u)} · ${fl(b, u)} = ${fl(a * b, unit)}`];
  }
  const options = [ERR_TYPES.unit, ERR_TYPES.convert, ERR_TYPES.add, ERR_TYPES.none];
  const { node, showFix } = diagnosisChoice(rng, options, ERR_TYPES[type], ERR_TYPES.none, GUIDES.flaeche);
  return {
    intro: [text(`Aufgabe: Berechne den Flächeninhalt – ${task}.`), text(`${name}s Lösung: `, { bold: shown })],
    steps: [
      withWorked(step(
        `Prüfe ${name}s Rechnung. Ist sie richtig? Wenn nicht: Was ist der Fehler?`,
        [node],
        `Prüfe zuerst ${name}s Einheiten, dann die Rechenart. Stimmt zum Schluss die Einheit?`,
        ERR_TYPES[type],
      ), [
        wl("Selbst nachrechnen", `Ich rechne die Aufgabe selbst und vergleiche jeden Schritt mit ${name}s Rechnung.`, ...check),
        wl("Prüfergebnis", ERR_TYPES[type]),
      ]),
      withWorked({
        ...step(
          `Gib den richtigen Flächeninhalt in ${unit.sym} an.`,
          [text("A = ", num(correct, { unit: unit.sym, mistakes: wrongValue >= 0 ? [mk(wrongValue, `Das ist ${name}s Ergebnis. Rechne neu.`)] : [] }))],
          type === "convert" ? "Rechne die Seite in der größeren Einheit zuerst in die kleinere Einheit um." : `Das Ergebnis steht in ${unit.sym}. Rechne Länge mal Breite.`,
          `A = ${fl(correct, unit)}`,
        ),
        hintRetry: type === "convert" ? `${check[0]}. Multipliziere dann mit der zweiten Seite.` : undefined,
        showIf: { step: 0, equals: showFix },
      }, [wl("Richtig rechnen", type === "convert" ? "Beide Seiten müssen in derselben Einheit stehen, bevor ich multipliziere." : "Der Flächeninhalt ist Länge mal Breite, das Ergebnis steht in einer Flächeneinheit.", ...check)]),
    ],
  };
}

// ---------------------------------------------------------------------------
// rechteck-quadrat-flaeche

const squareMistakes = (a: number): Mistake[] => withGuide([
  mk(4 * a, "Das ist der Umfang des Quadrats. Für den Flächeninhalt: a · a."),
  mk(2 * a, "a · a heißt nicht 2 · a. Multipliziere die Seitenlänge mit sich selbst."),
], GUIDES.flaecheQuadrat);

function quadratFlaeche(level: Level, rng: Rng): Draft {
  if (level < 3) {
    const a = level === 1 ? randInt(rng, 2, 12) : pick(rng, [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25, 30, 40, 50]);
    const u = pick(rng, [L.cm, L.m, L.mm, L.dm, L.km]);
    const area = SQUARE[u.sym];
    return {
      steps: [withWorked(step(
        "Berechne den Flächeninhalt des Quadrats.",
        [rectSketch(1, 1, fl(a, u), null), text("A = ", num(a * a, { unit: area.sym, mistakes: squareMistakes(a) }))],
        `Die Seite ist ${fl(a, u)} lang. Wie oft kommt sie beim Flächeninhalt vor?`,
        `A = ${fl(a, u)} · ${fl(a, u)} = ${fl(a * a, area)}`,
      ), [
        wl("Seite mal Seite", "Beim Quadrat sind Länge und Breite gleich lang. Der Flächeninhalt ist Seite mal Seite.", `A = ${fl(a, u)} · ${fl(a, u)} = ${fl(a * a, area)}`),
        wl("Einheit", `Die Seite ist in ${u.sym} angegeben, also steht der Flächeninhalt in ${area.sym}.`, `A = ${fl(a * a, area)}`),
      ])],
    };
  }
  const v = pick(rng, [
    { u: L.cm, k: randInt(rng, 2, 9) * 10, to: F.dm2 },
    { u: L.m, k: randInt(rng, 2, 9), to: F.dm2 },
    { u: L.cm, k: randInt(rng, 2, 9), to: F.mm2 },
    { u: L.m, k: randInt(rng, 1, 9) * 100, to: F.ha },
    { u: L.m, k: randInt(rng, 1, 9) * 10, to: F.a },
    { u: L.km, k: randInt(rng, 2, 9), to: F.ha },
    { u: L.dm, k: randInt(rng, 2, 9) * 10, to: F.m2 },
  ]);
  const side = LENGTH_OF[v.to.sym];
  const kSide = conv(v.k, v.u, side);
  const A = conv(kSide * kSide, SQUARE[side.sym], v.to);
  const direct = v.k * v.k;
  const conversionMistakes = areaFactor(direct, SQUARE[v.u.sym], v.to)
    .filter((mistake) => mistake.value !== A)
    .map((mistake) => [F.a, F.ha].includes(v.to)
      ? { ...mistake, message: `Prüfe den Umrechnungsfaktor zwischen m² und ${v.to.sym} sowie die Rechenrichtung.` }
      : mistake);
  return {
    steps: [withWorked({ ...step(
      `Ein Quadrat hat die Seitenlänge ${fl(v.k, v.u)}. Berechne den Flächeninhalt in ${v.to.sym}.`,
      [
        rectSketch(1, 1, fl(v.k, v.u), null),
        ...(side.sym !== v.u.sym && ![F.a, F.ha].includes(v.to) ? [text(`${fl(v.k, v.u)} = `, num(kSide, { unit: side.sym }))] : []),
        text("A = ", num(A, { unit: v.to.sym, mistakes: [mk(direct, `Das ist der Flächeninhalt in ${SQUARE[v.u.sym].sym}. Rechne noch in ${v.to.sym} um.`), mk(4 * kSide, "Das ist der Umfang."), ...conversionMistakes] })),
      ],
      v.to === F.ha ? "Berechne A zuerst in m². Wandle das Ergebnis anschließend in ha um und prüfe die Größenordnung."
        : v.to === F.a ? "Berechne A zuerst in m². Wandle das Ergebnis anschließend in a um."
          : `Rechne zuerst die Seitenlänge in ${side.sym} um. Dann a · a.`,
      [F.a, F.ha].includes(v.to)
        ? `A = ${fl(v.k, v.u)} · ${fl(v.k, v.u)} = ${fl(direct, SQUARE[v.u.sym])} = ${fl(A, v.to)}`
        : `${fl(v.k, v.u)} = ${fl(kSide, side)}; A = ${fl(kSide, side)} · ${fl(kSide, side)} = ${fl(A, v.to)}`,
    ), hintRetry: [F.a, F.ha].includes(v.to)
      ? `${fl(v.k, v.u)} · ${fl(v.k, v.u)} = ${fl(direct, SQUARE[v.u.sym])}. Wandle das dann in ${v.to.sym} um.`
      : undefined }, [...([F.a, F.ha].includes(v.to)
      ? [
        wl("Flächeninhalt", `Seite mal Seite. Das Ergebnis steht in ${SQUARE[v.u.sym].sym}.`, `A = ${fl(v.k, v.u)} · ${fl(v.k, v.u)} = ${fl(direct, SQUARE[v.u.sym])}`),
        convWorked(direct, SQUARE[v.u.sym], v.to, `In ${v.to.sym} umrechnen`),
      ]
      : [
        ...(side.sym !== v.u.sym ? [lenWorked(v.k, v.u, side, `Seite in ${side.sym}`)] : []),
        wl("Flächeninhalt", `Seite mal Seite. Mit der Seite in ${side.sym} steht das Ergebnis gleich in ${v.to.sym}.`, `A = ${fl(kSide, side)} · ${fl(kSide, side)} = ${fl(A, v.to)}`),
      ])])],
  };
}

/** Längeneinheit, deren Quadrat die Flächeneinheit ist (a, ha → m) */
const LENGTH_OF: Record<string, Unit> = { "km²": L.km, "m²": L.m, "dm²": L.dm, "cm²": L.cm, "mm²": L.mm, a: L.m, ha: L.m };

// ---------------------------------------------------------------------------
// rechteck-seite-berechnen

function seiteBerechnen(level: Level, rng: Rng): Draft {
  if (level === 1) {
    let a = randInt(rng, 2, 10), b = randInt(rng, 2, 10);
    if (a === b) b = b === 10 ? 9 : b + 1;
    const u = pick(rng, [L.cm, L.cm, L.m, L.mm]);
    const area = SQUARE[u.sym];
    const A = a * b;
    return {
      steps: [withWorked(step(
        "Berechne die fehlende Seitenlänge des Rechtecks.",
        [
          rectSketch(a, b, fl(a, u), "b = ?", `A = ${fl(A, area)}`),
          text(`${fl(a, u)} · b = ${fl(A, area)}, also b = `, num(b, { unit: u.sym, mistakes: [mk(A - a, "Nicht subtrahieren: Welche Zahl mal " + a + " ergibt " + A + "?"), mk(A * a, "Multiplizieren ist hier falsch – rechne umgekehrt: dividieren."), ...(A % 2 === 0 && A / 2 - a > 0 ? [mk(A / 2 - a, `So rechnet man mit dem Umfang. Hier ist der Flächeninhalt gegeben: ${A} : ${a}.`)] : [])] })),
        ],
        `Welche Zahl mal ${a} ergibt ${A}? Das ist die Umkehraufgabe zur Multiplikation.`,
        `b = ${fl(A, area)} : ${fl(a, u)} = ${fl(b, u)}, denn ${a} · ${b} = ${A}`,
      ), [wl("Umkehraufgabe", "Aus A = a · b folgt b = A : a. Ich suche die Zahl, die mit der bekannten Seite den Flächeninhalt ergibt.", `${fl(A, area)} : ${fl(a, u)} = ${fl(b, u)}`, `Probe: ${fl(a, u)} · ${fl(b, u)} = ${fl(A, area)}`)])],
    };
  }
  if (level === 2) {
    const v = pick(rng, [
      { A: randInt(rng, 12, 60) * 10, u: F.cm2 },
      { A: randInt(rng, 2, 9), u: F.dm2 },
      { A: randInt(rng, 11, 30), u: F.dm2 },
      { A: 1, u: F.m2 },
    ]);
    const Acm = conv(v.A, v.u, F.cm2);
    const a = Acm / 10;
    const needConv = v.u !== F.cm2;
    return {
      steps: [withWorked(step(
        `Ein Rechteck ist 10 cm breit und hat den Flächeninhalt ${fl(v.A, v.u)}. Berechne die Länge in cm.`,
        [
          rectSketch(Math.max(a, 12), 10, "a = ?", "10 cm", `A = ${fl(v.A, v.u)}`),
          ...(needConv ? [text(`${fl(v.A, v.u)} = `, num(Acm, { unit: "cm²", mistakes: areaFactor(v.A, v.u, F.cm2) }))] : []),
          text("a = ", num(a, { unit: "cm", mistakes: [mk(v.A / 10, `Rechne den Flächeninhalt zuerst in cm² um.`), mk(Acm - 10, "Nicht subtrahieren – dividieren."), mk(Acm * 10, "Umkehraufgabe: dividieren, nicht multiplizieren.")] })),
        ],
        needConv ? `Rechne ${fl(v.A, v.u)} zuerst in cm² um. Dann: a · 10 cm = A.` : "Welche Zahl mal 10 ergibt den Flächeninhalt?",
        (needConv ? `${fl(v.A, v.u)} = ${fl(Acm, F.cm2)}; ` : "") + `a = ${fl(Acm, F.cm2)} : 10 cm = ${fl(a, L.cm)}`,
      ), [
        ...(needConv ? [convWorked(v.A, v.u, F.cm2, "Fläche in cm²")] : []),
        wl("Länge berechnen", "Aus A = a · b folgt a = A : b. Die Breite ist 10 cm.", `${fl(Acm, F.cm2)} : 10 cm = ${fl(a, L.cm)}`),
      ])],
    };
  }
  const v = pick(rng, [
    { A: randInt(rng, 1, 6), u: F.a, b: pick(rng, [5, 10, 20, 25]), bu: L.m, target: L.m },
    { A: randInt(rng, 2, 9), u: F.m2, b: pick(rng, [2, 4, 5, 10, 20]), bu: L.dm, target: L.dm },
    { A: randInt(rng, 6, 24), u: F.dm2, b: pick(rng, [20, 30, 40]), bu: L.cm, target: L.cm },
    { A: randInt(rng, 1, 5), u: F.ha, b: pick(rng, [50, 100, 200]), bu: L.m, target: L.m },
    { A: randInt(rng, 2, 9), u: F.cm2, b: pick(rng, [5, 10, 20, 25]), bu: L.mm, target: L.mm },
  ]);
  const area = SQUARE[v.target.sym];
  const Aconv = conv(v.A, v.u, area);
  if (Aconv % v.b !== 0) return seiteBerechnen(3, rng);
  const a = Aconv / v.b;
  return {
    steps: [withWorked(step(
      `Ein Rechteck hat den Flächeninhalt ${fl(v.A, v.u)}. Eine Seite ist ${fl(v.b, v.bu)} lang. Berechne die andere Seite in ${v.target.sym}.`,
      [
        text(`${fl(v.A, v.u)} = `, num(Aconv, { unit: area.sym, mistakes: areaFactor(v.A, v.u, area) })),
        text("andere Seite: ", num(a, { unit: v.target.sym, mistakes: [mk(clean(v.A / v.b), `Rechne den Flächeninhalt zuerst in ${area.sym} um.`), mk(Aconv - v.b, "Umkehraufgabe: dividieren, nicht subtrahieren.")] })),
      ],
      `Die Seite ist in ${v.bu.sym} gegeben. Rechne den Flächeninhalt in ${area.sym} um.`,
      `${fl(v.A, v.u)} = ${fl(Aconv, area)}; ${fl(Aconv, area)} : ${fl(v.b, v.bu)} = ${fl(a, v.target)}`,
    ), [
      convWorked(v.A, v.u, area, `Fläche in ${area.sym}`),
      wl("Andere Seite", `Die Seite ist in ${v.bu.sym} gegeben. Aus A = a · b folgt: andere Seite = A : bekannte Seite.`, `${fl(Aconv, area)} : ${fl(v.b, v.bu)} = ${fl(a, v.target)}`),
    ])],
  };
}

// ---------------------------------------------------------------------------
// rechteck-quadrat-seite

const SQUARE_PAIRS: [number, number][] = [[9, 4], [8, 2], [16, 4], [12, 3], [18, 2], [25, 4], [27, 3], [20, 5], [32, 2], [24, 6], [18, 8], [16, 9], [36, 4], [45, 5], [28, 7], [50, 2], [48, 3], [40, 10], [64, 4], [49, 16], [27, 12]];

function quadratSeite(level: Level, rng: Rng): Draft {
  const u = pick(rng, [L.cm, L.m, L.mm, L.dm, L.km]);
  const area = SQUARE[u.sym];
  if (level < 3) {
    const a = level === 1 ? randInt(rng, 2, 10) : pick(rng, [6, 7, 8, 9, 11, 12, 13, 14, 15, 11, 12, 13, 14, 15]);
    const A = a * a;
    return {
      steps: [withWorked(step(
        "Ein Quadrat hat den angegebenen Flächeninhalt. Wie lang ist eine Seite?",
        [rectSketch(1, 1, "a = ?", null, `A = ${fl(A, area)}`), text("a = ", num(a, { unit: u.sym, mistakes: [mk(2 * a, "a · a heißt nicht a · 2: Multipliziere die Seitenlänge mit sich selbst."), mk(4 * a, `Das ist der Umfang des Quadrats (4 · a), nicht der Flächeninhalt.`)] }))],
        `Welche Zahl ergibt mit sich selbst multipliziert ${A}? Denk an die Quadratzahlen.`,
        `a = ${fl(a, u)}, denn ${a} · ${a} = ${A}`,
      ), [wl("Quadratzahl suchen", `Beim Quadrat ist A = a · a. Ich suche die Zahl, die mit sich selbst multipliziert ${A} ergibt.`, `${fl(a, u)} · ${fl(a, u)} = ${fl(A, area)}`, `a = ${fl(a, u)}`)])],
    };
  }
  const [p, qq] = pick(rng, SQUARE_PAIRS.filter(([x, y]) => Number.isInteger(Math.sqrt(x * y)) && x !== y));
  const s = Math.sqrt(p * qq);
  return {
    steps: [withWorked(step(
      `Ein Rechteck ist ${fl(p, u)} lang und ${fl(qq, u)} breit. Ein Quadrat hat denselben Flächeninhalt. Wie lang ist eine Seite des Quadrats?`,
      [
        rectSketch(p, qq, fl(p, u), fl(qq, u)),
        text("Flächeninhalt des Rechtecks: ", num(p * qq, { unit: area.sym, mistakes: areaMistakes(p, qq) })),
        text("Seite des Quadrats: ", num(s, { unit: u.sym, mistakes: [mk((p + qq) / 2, "Das wäre ein Quadrat mit gleichem Umfang. Gesucht: gleicher Flächeninhalt."), mk(2 * s, "a · a heißt nicht a · 2: Multipliziere die Seitenlänge mit sich selbst.")] })),
      ],
      `Berechne zuerst ${p} · ${qq}. Welche Zahl mal sich selbst ergibt das?`,
      `A = ${p} · ${qq} = ${p * qq}; ${s} · ${s} = ${p * qq}, also a = ${fl(s, u)}`,
    ), [
      wl("Fläche des Rechtecks", "Länge mal Breite.", `A = ${fl(p, u)} · ${fl(qq, u)} = ${fl(p * qq, area)}`),
      wl("Seite des Quadrats", "Das Quadrat hat denselben Flächeninhalt. Ich suche die Zahl, die mit sich selbst multipliziert diesen Wert ergibt.", `${fl(s, u)} · ${fl(s, u)} = ${fl(p * qq, area)}`, `a = ${fl(s, u)}`),
    ])],
  };
}

// ---------------------------------------------------------------------------
// rechteck-gleicher-flaecheninhalt

const divisorPairs = (n: number) => { const out: [number, number][] = []; for (let d = 1; d * d <= n; d++) if (n % d === 0) out.push([d, n / d]); return out; };

function gleicherInhalt(level: Level, rng: Rng): Draft {
  const u = pick(rng, [L.cm, L.cm, L.m, L.dm]);
  const area = SQUARE[u.sym];
  if (level === 1) {
    const A = pick(rng, [12, 16, 18, 20, 24, 30, 32, 36, 40, 42, 45, 48]);
    const pairs = sample(rng, divisorPairs(A).filter(([x, y]) => x !== y && x > 1), 2).map((p) => (chance(rng, 0.5) ? p : [p[1], p[0]] as [number, number]));
    if (pairs.length < 2) return gleicherInhalt(1, rng);
    return {
      steps: [withWorked(step(
        `Zwei verschiedene Rechtecke haben beide den Flächeninhalt ${fl(A, area)}. Ergänze die Breite.`,
        [table(pairs.map(([x, y]) => [[fl(x, u)], [num(y, { unit: u.sym, mistakes: [mk(A - x, "Nicht subtrahieren – Länge mal Breite muss den vorgegebenen Flächeninhalt ergeben.")] })], [fl(A, area)]]), [["Länge a"], ["Breite b"], ["Flächeninhalt A"]])],
        `Welche Zahl mal der Länge ergibt ${A}?`,
        pairs.map(([x, y]) => `${x} · ${y} = ${A}`).join(" · "),
      ), [wl("Breite suchen", `Länge mal Breite muss ${fl(A, area)} ergeben. Die Breite ist der Flächeninhalt geteilt durch die Länge.`, ...pairs.map(([x, y]) => `${fl(A, area)} : ${fl(x, u)} = ${fl(y, u)}`))])],
    };
  }
  if (level === 2) {
    const A = pick(rng, [24, 30, 36, 40, 48, 60, 64, 72]);
    const all = divisorPairs(A);
    const shown = sample(rng, all, 3).sort((x, y) => x[0] - y[0]);
    const swapPair = all.find(([x, y]) => x !== y) ?? all[0];
    const pairsGuide: Guide = { tag: "Alle Paare finden", rule: "Rechtecke mit gleichem Flächeninhalt gehören zu den Zahlenpaaren, deren Produkt der Flächeninhalt ist. Gedrehte Paare zählen nur einmal.", next: `Suche alle Zahlen, durch die ${A} teilbar ist, und zähle gedrehte Paare nur einmal.`, kind: "flaeche", cause: "Es fehlen Paare oder gedrehte Rechtecke wurden doppelt gezählt." };
    return {
      steps: [
        withWorked(step(
          `Rechtecke mit dem Flächeninhalt ${fl(A, area)}: Ergänze die Breite.`,
          [table(shown.map(([x, y]) => [[fl(x, u)], [num(y, { unit: u.sym, mistakes: [mk(A - x, "Länge mal Breite muss den vorgegebenen Flächeninhalt ergeben.")] })]]), [["Länge a"], ["Breite b"]])],
          `Welche Zahl mal der Länge ergibt ${A}?`,
          shown.map(([x, y]) => `${x} · ${y} = ${A}`).join(" · "),
        ), [wl("Breite suchen", "Die Breite ist der Flächeninhalt geteilt durch die Länge.", ...shown.map(([x, y]) => `${fl(A, area)} : ${fl(x, u)} = ${fl(y, u)}`))]),
        withWorked(step(
          `Wie viele verschiedene Rechtecke mit ${fl(A, area)} gibt es, wenn die Seitenlängen ganze ${u.name} sind?`,
          [text("Es gibt ", num(all.length, { mistakes: at(0, withGuide([mk(all.length * 2 - (Number.isInteger(Math.sqrt(A)) ? 1 : 0), `Ein Rechteck mit ${swapPair[0]} und ${swapPair[1]} ist dasselbe wie eines mit ${swapPair[1]} und ${swapPair[0]} – nur gedreht. Zähle es nur einmal.`), mk(3, "Es gibt noch mehr als die drei aus der Tabelle.")], pairsGuide))  }), " verschiedene Rechtecke. (Gedrehte Rechtecke zählen nicht extra, ein Quadrat zählt mit.)")],
          `Suche alle Zahlen, durch die ${A} teilbar ist. Beginne bei 1.`,
          all.map(([x, y]) => `${x} · ${y}`).join(", ") + ` → ${all.length} Rechtecke`,
        ), [
          wl("Alle Zahlenpaare", `Ich suche alle Paare aus ganzen Zahlen, deren Produkt ${A} ist, und beginne bei 1. Gedrehte Rechtecke zähle ich nur einmal.`, ...all.map(([x, y]) => `${fl(x, u)} · ${fl(y, u)} = ${fl(A, area)}`)),
          wl("Anzahl", `Die Paare sind ${all.length} verschiedene Rechtecke.`),
        ]),
      ],
    };
  }
  if (chance(rng, 0.5)) {
    // Rechteck mit gleichem Inhalt wie ein anderes
    for (let attempt = 0; attempt < 100; attempt++) {
      const a1 = randInt(rng, 4, 12), b1 = randInt(rng, 3, 12);
      const A = a1 * b1;
      const a2 = randInt(rng, 3, 16);
      if (a2 === a1 || a2 === b1 || A % a2) continue;
      const b2 = A / a2;
      return {
        steps: [withWorked(step(
          `Ein Rechteck mit der Länge ${fl(a1, u)} und der Breite ${fl(b1, u)} hat denselben Flächeninhalt wie ein Rechteck mit der Länge ${fl(a2, u)}. Berechne die Breite dieses Rechtecks.`,
          [text("gemeinsamer Flächeninhalt: ", num(A, { unit: area.sym, mistakes: areaMistakes(a1, b1) })), text("Breite des zweiten Rechtecks: ", num(b2, { unit: u.sym, mistakes: [mk(a1 + b1 - a2, "Das wäre richtig bei gleichem Umfang. Hier: gleicher Flächeninhalt.")] }))],
          "Berechne zuerst den Flächeninhalt des ersten Rechtecks. Dann die Umkehraufgabe.",
          `A = ${a1} · ${b1} = ${A}; ${A} : ${a2} = ${b2}`,
        ), [
          wl("Flächeninhalt", "Zuerst berechne ich den Flächeninhalt des ersten Rechtecks.", `${fl(a1, u)} · ${fl(b1, u)} = ${fl(A, area)}`),
          wl("Breite des zweiten Rechtecks", "Das zweite Rechteck hat denselben Flächeninhalt. Die Breite ist der Flächeninhalt geteilt durch die Länge.", `${fl(A, area)} : ${fl(a2, u)} = ${fl(b2, u)}`),
        ])],
      };
    }
  }
  // gemischte Tabelle mit Einheiten
  const rows: Inline[][][] = [];
  const expl: string[] = [];
  const lines: WorkedLine[] = [];
  let convHint = "";
  const kinds = shuffle(rng, ["A", "b", "conv"]);
  for (const kind of kinds) {
    if (kind === "A") {
      const uu = pick(rng, [L.m, L.km, L.cm]);
      const a = randInt(rng, 3, 12), b = randInt(rng, 2, 9);
      rows.push([[fl(a, uu)], [fl(b, uu)], [num(a * b, { unit: SQUARE[uu.sym].sym, mistakes: areaMistakes(a, b) })]]);
      expl.push(`${a} · ${b} = ${a * b} ${SQUARE[uu.sym].sym}`);
      lines.push(wl("Flächeninhalt", "Länge mal Breite.", `${fl(a, uu)} · ${fl(b, uu)} = ${fl(a * b, SQUARE[uu.sym])}`));
    } else if (kind === "b") {
      const uu = pick(rng, [L.m, L.km, L.cm]);
      const a = randInt(rng, 3, 12), b = randInt(rng, 2, 9);
      rows.push([[fl(a, uu)], [num(b, { unit: uu.sym, mistakes: [mk(a * b - a, "Nicht subtrahieren – dividieren.")] })], [fl(a * b, SQUARE[uu.sym])]]);
      expl.push(`${a * b} : ${a} = ${b} ${uu.sym}`);
      lines.push(wl("Breite", "Fehlt eine Seite, teile den Flächeninhalt durch die bekannte Seite.", `${fl(a * b, SQUARE[uu.sym])} : ${fl(a, uu)} = ${fl(b, uu)}`));
    } else {
      const v = pick(rng, [
        { a: randInt(rng, 2, 9) * 10, au: L.cm, b: randInt(rng, 1, 3), bu: L.m, res: F.dm2, aR: 0, bR: 0 },
        { a: randInt(rng, 2, 9), au: L.dm, b: randInt(rng, 3, 9), bu: L.cm, res: F.cm2, aR: 0, bR: 0 },
        { a: randInt(rng, 2, 9), au: L.m, b: randInt(rng, 2, 9) * 10, bu: L.cm, res: F.cm2, aR: 0, bR: 0 },
      ]);
      const side = LENGTH_OF[v.res.sym];
      convHint = `In der Zeile mit ${fl(v.a, v.au)} und ${fl(v.b, v.bu)}: In welche Einheit rechnest du beide um?`;
      const aS = conv(v.a, v.au, side), bS = conv(v.b, v.bu, side);
      rows.push([[fl(v.a, v.au)], [fl(v.b, v.bu)], [num(aS * bS, { unit: v.res.sym, mistakes: [mk(v.a * v.b, "Rechne zuerst beide Seiten in " + side.sym + " um.")] })]]);
      expl.push(`${fl(aS, side)} · ${fl(bS, side)} = ${fl(aS * bS, v.res)}`);
      lines.push(wl(`Verschiedene Einheiten`, `Beide Seiten müssen in derselben Einheit stehen. Ich rechne alles in ${side.sym} um, dann steht das Ergebnis in ${v.res.sym}.`,
        ...(v.au !== side ? [`${fl(v.a, v.au)} = ${fl(aS, side)}`] : []), ...(v.bu !== side ? [`${fl(v.b, v.bu)} = ${fl(bS, side)}`] : []), `${fl(aS, side)} · ${fl(bS, side)} = ${fl(aS * bS, v.res)}`));
    }
  }
  return {
    steps: [withWorked(step(
      "Ergänze die Tabelle. Achte auf die Einheiten.",
      [table(rows, [["Länge a"], ["Breite b"], ["Flächeninhalt A"]])],
      convHint,
      expl.join(" · "),
    ), lines)],
  };
}

// ---------------------------------------------------------------------------
// rechteck-veraenderung

const CHANGE_OPTS = ["verdoppelt sich", "vervierfacht sich", "halbiert sich", "wird ein Viertel so groß", "bleibt gleich"];

const STATEMENTS: { text: string; ok: boolean; why: string }[] = [
  { text: "Verdoppelt man die Länge, verdoppelt sich der Flächeninhalt.", ok: true, why: "(2 · a) · b = 2 · (a · b)" },
  { text: "Verdoppelt man Länge und Breite, verdoppelt sich der Flächeninhalt.", ok: false, why: "Er vervierfacht sich: 2 · 2 = 4." },
  { text: "Verdoppelt man Länge und Breite, vervierfacht sich der Flächeninhalt.", ok: true, why: "(2 · a) · (2 · b) = 4 · a · b" },
  { text: "Halbiert man Länge und Breite, halbiert sich der Flächeninhalt.", ok: false, why: "Er wird ein Viertel so groß." },
  { text: "Halbiert man Länge und Breite, ist der Flächeninhalt nur noch ein Viertel so groß.", ok: true, why: "Die Hälfte von der Hälfte ist ein Viertel." },
  { text: "Verdoppelt man die Länge und halbiert die Breite, bleibt der Flächeninhalt gleich.", ok: true, why: "Das Verdoppeln (· 2) und das Halbieren (: 2) heben sich auf." },
  { text: "Verlängert man die Länge um 2 cm und verkürzt die Breite um 2 cm, bleibt der Flächeninhalt gleich.", ok: false, why: "Gegenbeispiel: 6 cm · 4 cm = 24 cm², aber 8 cm · 2 cm = 16 cm²." },
  { text: "Verdreifacht man Länge und Breite, wird der Flächeninhalt neunmal so groß.", ok: true, why: "3 · 3 = 9" },
  { text: "Verdreifacht man Länge und Breite, verdreifacht sich der Flächeninhalt.", ok: false, why: "Er wird 3 · 3 = 9-mal so groß." },
  { text: "Verlängert man beide Seiten um 1 cm, wird der Flächeninhalt um 1 cm² größer.", ok: false, why: "Gegenbeispiel: 3 cm · 2 cm = 6 cm², aber 4 cm · 3 cm = 12 cm²." },
];

/** Auswahl „Wie ändert sich der Flächeninhalt?“: Hinweise zum Vergleichen der beiden Flächeninhalte (die sind schon berechnet) */
function changeSelect(res: number, before: number, after: number, sym: string): SelectGap {
  const gap = sel(CHANGE_OPTS, res);
  gap.mistakes = CHANGE_OPTS.flatMap((option, index) => index === res ? [] : [{
    option: index,
    message: `„${option}“ passt nicht zu ${fmt(before)} ${sym} und ${fmt(after)} ${sym}.`,
    why: "Der neue und der alte Flächeninhalt wurden nicht richtig miteinander verglichen.",
    tag: "Vergleichen", rule: "Vergleiche den neuen mit dem alten Flächeninhalt: doppelt, viermal, halb oder ein Viertel so groß?",
    next: "Wie viele alte Flächen passen in die neue? Oder umgekehrt: Wie viele neue passen in die alte?", row: 0,
    short: "Vergleiche beide Flächeninhalte.",
  }]);
  return gap;
}

function veraenderung(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const trues = STATEMENTS.filter((s) => s.ok);
    const falses = STATEMENTS.filter((s) => !s.ok);
    const nTrue = randInt(rng, 1, 3);
    const chosen = [...sample(rng, trues, nTrue), ...sample(rng, falses, 4 - nTrue)];
    const selection = multiChoice(rng, chosen.filter((s) => s.ok).map((s) => s.text), chosen.filter((s) => !s.ok).map((s) => s.text));
    if (selection.t === "choice") {
      selection.mistakes = selection.options.flatMap((label, option) => {
        const statement = chosen.find((item) => item.text === label)!;
        if (statement.ok) {
          return [{ option, message: "Diese Aussage gilt für alle Rechtecke. Prüfe sie noch einmal an einem Beispiel.",
            tag: "Aussage prüfen",
            rule: "Der Flächeninhalt eines Rechtecks ist das Produkt seiner beiden Seitenlängen: A = a · b.",
            next: "Schreibe für die Aussage die beiden veränderten Seitenlängen auf und vergleiche die Produkte.", row: option,
            short: "Vergleiche die Produkte vor und nach der Veränderung." }];
        }
        const absoluteChange = /um \d+ cm/.test(statement.text);
        const bothSides = /Länge und Breite|beide Seiten/.test(statement.text);
        const why = absoluteChange
          ? "Eine gleich große Änderung an zwei Seiten muss den Flächeninhalt nicht um denselben Betrag ändern."
          : bothSides
            ? "Du hast möglicherweise nur einen der beiden Faktoren betrachtet; beide Seitenlängen gehen in das Produkt ein."
            : "Prüfe, wie die Änderung der Seite das Produkt aus Länge und Breite verändert.";
        const next = absoluteChange
          ? "Setze ein Beispiel für beide Seitenlängen ein und berechne die Produkte vor und nach der Änderung."
          : "Schreibe A = a · b auf und markiere, welcher Faktor sich ändert. Bei zwei Änderungen prüfe beide Faktoren.";
        return [{ option, message: "Prüfe die Aussage noch einmal am Flächeninhalt.", why,
          tag: absoluteChange ? "Seitenänderung prüfen" : bothSides ? "Beide Faktoren prüfen" : "Faktor prüfen",
          rule: "A = a · b: Länge und Breite werden miteinander multipliziert.", next, row: option,
          short: absoluteChange ? "Vergleiche die Produkte an einem Beispiel." : "Prüfe, wie viele Faktoren sich ändern." }];
      });
    }
    const optionStatements = (selection.t === "choice" ? selection.options : []).map((label) => chosen.find((item) => item.text === label)!);
    return {
      steps: [withWorked({ ...step(
        "Welche Aussagen gelten für alle Rechtecke? Wähle alle richtigen aus.",
        [selection],
        "Prüfe jede Aussage an einem selbst gewählten Rechteck. Vergleiche die Flächeninhalte vorher und nachher.",
        chosen.map((s) => `${s.ok ? "richtig" : "falsch"}: ${s.why}`).join(" · "),
      ), hintRetry: `„${chosen[0].text}“ ist ${chosen[0].ok ? "richtig" : "falsch"}. Prüfe dann die nächste Aussage.` }, optionStatements.map((s, i) => wl(`Aussage ${i + 1}: ${s.ok ? "richtig" : "falsch"}`, s.text, s.why)))],
    };
  }
  const u = pick(rng, [L.cm, L.m]);
  const area = SQUARE[u.sym];
  let a = randInt(rng, 2, 8) * 2, b = randInt(rng, 1, 6) * 2;
  if (a === b) a += 2;
  if (a < b) [a, b] = [b, a];
  const A = a * b;
  const change = level === 1
    ? pick(rng, [{ t: "Die Länge wird verdoppelt.", na: 2 * a, nb: b, res: 0 }, { t: "Die Breite wird verdoppelt.", na: a, nb: 2 * b, res: 0 }, { t: "Die Länge wird verdreifacht.", na: 3 * a, nb: b, res: -1 }, { t: "Die Breite wird halbiert.", na: a, nb: b / 2, res: 2 }])
    : pick(rng, [
      { t: "Länge und Breite werden verdoppelt.", na: 2 * a, nb: 2 * b, res: 1 },
      { t: "Länge und Breite werden halbiert.", na: a / 2, nb: b / 2, res: 3 },
      { t: "Die Länge wird verdoppelt, die Breite halbiert.", na: 2 * a, nb: b / 2, res: 4 },
      { t: "Länge und Breite werden verdreifacht.", na: 3 * a, nb: 3 * b, res: -1 },
    ]);
  const nA = change.na * change.nb;
  const steps: Step[] = [
    withWorked(step(
      `Ein Rechteck ist ${fl(a, u)} lang und ${fl(b, u)} breit. ${change.t} Berechne beide Flächeninhalte.`,
      [
        text("vorher: A = ", num(A, { unit: area.sym, mistakes: areaMistakes(a, b) })),
        text(`nachher: ${fl(change.na, u)} · ${fl(change.nb, u)} = `, num(nA, { unit: area.sym, mistakes: areaMistakes(change.na, change.nb) })),
      ],
      `Vorher: ${fl(a, u)} · ${fl(b, u)}. Welche Zahl steht nachher an der veränderten Seite?`,
      `vorher ${a} · ${b} = ${A} ${area.sym}; nachher ${change.na} · ${change.nb} = ${nA} ${area.sym}`,
    ), [
      wl("Vorher", "Länge mal Breite des ursprünglichen Rechtecks.", `${fl(a, u)} · ${fl(b, u)} = ${fl(A, area)}`),
      wl("Nachher", `${change.t} Mit den neuen Seitenlängen rechne ich wieder Länge mal Breite.`, `${fl(change.na, u)} · ${fl(change.nb, u)} = ${fl(nA, area)}`),
    ]),
  ];
  if (change.res >= 0) {
    steps.push(withWorked(step(
      "Wie ändert sich der Flächeninhalt?",
      [text("Der Flächeninhalt ", changeSelect(change.res, A, nA, area.sym), ".")],
      `Vergleiche ${A} ${area.sym} und ${nA} ${area.sym}.`,
      `${A} ${area.sym} → ${nA} ${area.sym}: Der Flächeninhalt ${CHANGE_OPTS[change.res]}.`,
    ), [wl("Vergleichen", `Ich vergleiche den neuen mit dem alten Flächeninhalt: ${fmt(nA)} ${area.sym} zu ${A} ${area.sym}.`, `${fmt(A)} → ${fmt(nA)}: Der Flächeninhalt ${CHANGE_OPTS[change.res]}.`)]));
  } else {
    steps.push(withWorked(step(
      "Wie viel Mal so groß ist der Flächeninhalt jetzt?",
      [text("Der Flächeninhalt ist ", num(nA / A), "-mal so groß.")],
      `Vergleiche ${A} ${area.sym} und ${nA} ${area.sym}.`,
      `${nA} : ${A} = ${nA / A}`,
    ), [wl("Vergleichen", "Ich teile den neuen Flächeninhalt durch den alten. Das Ergebnis sagt, wievielmal so groß er geworden ist.", `${fl(nA, area)} : ${fl(A, area)} = ${fmt(nA / A)}`)]));
  }
  return { steps };
}

// ---------------------------------------------------------------------------
// rechteck-flaeche-sachaufgaben

const ROOM_CTX: { ctx: string; q: (a: string, b: string) => string; ask: string; u: Unit; a: [number, number]; b: [number, number]; k?: number }[] = [
  { ctx: "Kinderzimmer", q: (a, b) => `Leas Kinderzimmer ist ${a} lang und ${b} breit.`, ask: "Wie viel Teppichboden braucht sie für den ganzen Boden?", u: L.m, a: [3, 5], b: [2, 4] },
  { ctx: "Klassenzimmer", q: (a, b) => `Das Klassenzimmer der 5a ist ${a} lang und ${b} breit.`, ask: "Wie groß ist die Grundfläche?", u: L.m, a: [8, 10], b: [6, 8] },
  { ctx: "Terrasse", q: (a, b) => `Eine Terrasse ist ${a} lang und ${b} breit. Sie wird neu gepflastert.`, ask: "Wie viel Fläche wird gepflastert?", u: L.m, a: [4, 8], b: [2, 4] },
  { ctx: "Beet", q: (a, b) => `Ein Gemüsebeet ist ${a} lang und ${b} breit.`, ask: "Wie groß ist die Fläche des Beets?", u: L.m, a: [3, 9], b: [1, 2] },
  { ctx: "Poster", q: (a, b) => `Ein Poster ist ${a} hoch und ${b} breit.`, ask: "Wie viel Platz braucht es an der Wand?", u: L.cm, a: [4, 6], b: [3, 4], k: 10 },
  { ctx: "Sandkasten", q: (a, b) => `Ein Sandkasten ist ${a} lang und ${b} breit.`, ask: "Wie groß ist die Sandfläche?", u: L.m, a: [3, 5], b: [2, 3] },
  { ctx: "Garage", q: (a, b) => `Eine Garage ist ${a} lang und ${b} breit.`, ask: "Wie groß ist die Grundfläche der Garage?", u: L.m, a: [5, 7], b: [3, 4] },
  { ctx: "Schwimmbecken", q: (a, b) => `Das Nichtschwimmerbecken im Freibad ist ${a} lang und ${b} breit.`, ask: "Wie groß ist die Wasserfläche?", u: L.m, a: [12, 20], b: [6, 9] },
  { ctx: "Handtuch", q: (a, b) => `Ein Badehandtuch ist ${a} lang und ${b} breit.`, ask: "Wie viel Stoff ist das?", u: L.cm, a: [10, 15], b: [5, 7], k: 10 },
  { ctx: "Mauspad", q: (a, b) => `Ein Mauspad ist ${a} lang und ${b} breit.`, ask: "Wie groß ist die Fläche?", u: L.cm, a: [4, 5], b: [3, 4], k: 5 },
];

const RANGE_CTX: { ctx: string; what: string; u: Unit; a: [number, number]; b: [number, number]; fixed?: boolean }[] = [
  { ctx: "Fußballfeld", what: "Ein Fußballfeld für Profispiele darf", u: L.m, a: [90, 120], b: [45, 90], fixed: true },
  { ctx: "Jugendfußball", what: "Ein Spielfeld für die E-Jugend darf", u: L.m, a: [40, 60], b: [30, 40], fixed: true },
  { ctx: "Beet", what: "Ein neues Beet im Schulgarten darf", u: L.m, a: [3, 6], b: [1, 2] },
  { ctx: "Kaninchenauslauf", what: "Ein Kaninchenauslauf soll", u: L.m, a: [3, 5], b: [2, 3] },
  { ctx: "Zeltplatz", what: "Ein Stellplatz auf dem Campingplatz darf", u: L.m, a: [8, 12], b: [6, 10] },
  { ctx: "Pausenhof", what: "Ein Spielfeld auf dem Pausenhof darf", u: L.m, a: [12, 20], b: [6, 10] },
  { ctx: "Terrasse", what: "Eine Terrasse darf laut Bauplan", u: L.m, a: [4, 7], b: [3, 5] },
  { ctx: "Poster", what: "Ein Poster für den Wettbewerb darf", u: L.cm, a: [40, 60], b: [30, 50] },
];

const MANY_CTX: { ctx: string; intro: (n: number, a: number, b: number) => string; piece: Unit; target: Unit; a: number[]; b: number[]; n: number[]; ask: string }[] = [
  { ctx: "Fliesen", intro: (n, a, b) => `Für ein Badezimmer werden ${n} Fliesen verlegt. Jede Fliese ist ${a} cm lang und ${b} cm breit.`, piece: L.cm, target: F.m2, a: [20, 25, 30, 40], b: [20, 25], n: [100, 200, 300, 400], ask: "Wie viel m² werden gefliest?" },
  { ctx: "Buch", intro: (n, a, b) => `Ein Buch hat ${n} Blätter. Jedes Blatt ist ${a} cm lang und ${b} cm breit.`, piece: L.cm, target: F.m2, a: [20, 25, 30], b: [10, 20], n: [100, 200, 300, 500], ask: "Wie viel m² Papier stecken in allen Blättern zusammen?" },
  { ctx: "Parkplatz", intro: (n, a, b) => `Ein Supermarkt baut ${n} Parkplätze. Jeder ist ${a} m lang und ${b} m breit.`, piece: L.m, target: F.a, a: [5], b: [2, 3, 4], n: [20, 40, 50, 60, 100], ask: "Wie viel Ar Fläche brauchen die Parkplätze?" },
  { ctx: "Schulgarten", intro: (n, a, b) => `Im Schulgarten werden ${n} gleich große Beete angelegt, jedes ${a} m lang und ${b} m breit.`, piece: L.m, target: F.m2, a: [2, 3, 4, 5], b: [1, 2], n: [6, 8, 12, 15, 20], ask: "Wie groß sind alle Beete zusammen?" },
  { ctx: "Plakate", intro: (n, a, b) => `Für die Projektwoche hängt die Klasse ${n} Plakate auf. Jedes ist ${a} cm hoch und ${b} cm breit.`, piece: L.cm, target: F.m2, a: [50, 60, 80], b: [40, 50], n: [10, 20, 25, 50], ask: "Wie viel m² Wandfläche bedecken die Plakate?" },
  { ctx: "Kunstrasen", intro: (n, a, b) => `Für einen Bolzplatz werden ${n} Rollen Kunstrasen verlegt. Jede Rolle ist ${a} m lang und ${b} m breit.`, piece: L.m, target: F.a, a: [20, 25, 40, 50], b: [2, 4], n: [5, 10, 20], ask: "Wie viel Ar Kunstrasen sind das?" },
  { ctx: "Solarmodule", intro: (n, a, b) => `Auf dem Schuldach werden ${n} Solarmodule montiert. Jedes ist ${a} dm lang und ${b} dm breit.`, piece: L.dm, target: F.m2, a: [20], b: [10], n: [30, 40, 50, 80, 100], ask: "Wie viel m² Dachfläche bedecken sie?" },
  { ctx: "Tischdecken", intro: (n, a, b) => `Für das Schulfest werden ${n} Tischdecken genäht, jede ${a} cm lang und ${b} cm breit.`, piece: L.cm, target: F.m2, a: [200, 250], b: [100, 120], n: [10, 20, 25, 30], ask: "Wie viel m² Stoff braucht man?" },
];

/**
 * Sachskizze zu Stufe 2: größtmögliches Rechteck (hi1 × hi2) und darin von der Ecke aus das kleinstmögliche (lo1 × lo2),
 * maßstäblich zueinander; Maße des großen oben und rechts, des kleinen unten und links. Flächen stehen nicht im Bild.
 */
function rangeSketch(lo1: string, hi1: string, lo2: string, hi2: string, [l1, h1, l2, h2]: number[]): Content {
  const k = Math.min(7 / h1, 4 / h2);
  const W = h1 * k, H = h2 * k, w = l1 * k, h = l2 * k, x = 1.7, y = 1.2;
  return keyless({ t: "sketch", width: x + W + 1.7, height: y + H + 1.1, items: [
    { k: "rect", at: [x, y], w: W, h: H, fill: true, color: "muted", dashed: true },
    { k: "rect", at: [x, y], w, h, fill: "accent", label: "kleinstes" },
    { k: "text", at: [x + W - 0.15, y + H - 0.15], text: "größtes", place: "sw", color: "muted" },
    { k: "dim", from: [x, y + H], to: [x + W, y + H], offset: 0.7, label: hi1 },
    { k: "dim", from: [x + W, y], to: [x + W, y + H], offset: -0.7, label: hi2 },
    { k: "dim", from: [x, y], to: [x + w, y], offset: -0.7, label: lo1 },
    { k: "dim", from: [x, y], to: [x, y + h], offset: 0.7, label: lo2 },
  ] });
}

function flaecheSachaufgaben(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, ROOM_CTX);
    let a = randInt(rng, c.a[0], c.a[1]), b = randInt(rng, c.b[0], c.b[1]);
    if (a === b) a++;
    a *= c.k ?? 1; b *= c.k ?? 1;
    const area = SQUARE[c.u.sym];
    return {
      context: c.ctx,
      intro: [text(c.q(fl(a, c.u), fl(b, c.u)))],
      steps: [withWorked(step(
        c.ask,
        [text("A = ", num(a * b, { unit: area.sym, mistakes: areaMistakes(a, b) }))],
        `Die Maße ${fl(a, c.u)} und ${fl(b, c.u)} sind beide in ${c.u.sym}. Welche Rechnung ergibt die Fläche in ${area.sym}?`,
        `A = ${fl(a, c.u)} · ${fl(b, c.u)} = ${fl(a * b, area)}`,
      ), [wl("Länge mal Breite", `Gesucht ist die Fläche des Rechtecks: Länge mal Breite. Beide Maße sind in ${c.u.sym}, das Ergebnis steht in ${area.sym}.`, `A = ${fl(a, c.u)} · ${fl(b, c.u)} = ${fl(a * b, area)}`)])],
    };
  }
  if (level === 2) {
    const c = pick(rng, RANGE_CTX);
    const [amin, amax] = c.a, [bmin, bmax] = c.b;
    const stepA = amax >= 40 ? 10 : 1, stepB = bmax >= 30 ? 5 : 1;
    // Grenzen leicht variieren (bleiben realistisch)
    // Regelkontexte (Fußballfeld …) behalten die echten Grenzen, nur freie Kontexte „wackeln“
    const wiggle = (lo: number, hi: number, st: number) => (c.fixed ? 0 : st * randInt(rng, 0, Math.floor((hi - lo) / 3 / st)));
    const lo1 = amin + wiggle(amin, amax, stepA), hi1 = amax - wiggle(amin, amax, stepA);
    const lo2 = bmin + wiggle(bmin, bmax, stepB), hi2 = bmax - wiggle(bmin, bmax, stepB);
    if (lo1 >= hi1 || lo2 >= hi2) return flaecheSachaufgaben(2, rng);
    const area = SQUARE[c.u.sym];
    return {
      context: c.ctx,
      intro: [text(`${c.what} zwischen ${fl(lo1, c.u)} und ${fl(hi1, c.u)} lang und zwischen ${fl(lo2, c.u)} und ${fl(hi2, c.u)} breit sein.`)],
      steps: [withWorked(step(
        "Berechne den Flächeninhalt des größtmöglichen und des kleinstmöglichen Rechtecks.",
        [
          rangeSketch(fl(lo1, c.u), fl(hi1, c.u), fl(lo2, c.u), fl(hi2, c.u), [lo1, hi1, lo2, hi2]),
          text("größtmöglich: ", num(hi1 * hi2, { unit: area.sym, mistakes: [mk(hi1 * lo2, "Für das größte Feld nimmst du die größte Länge und die größte Breite."), mk(lo1 * hi2, "Für das größte Feld nimmst du die größte Länge und die größte Breite."), ...areaMistakes(hi1, hi2)] })),
          text("kleinstmöglich: ", num(lo1 * lo2, { unit: area.sym, mistakes: [mk(lo1 * hi2, "Für das kleinste Feld nimmst du die kleinste Länge und die kleinste Breite."), mk(hi1 * lo2, "Für das kleinste Feld nimmst du die kleinste Länge und die kleinste Breite."), ...areaMistakes(lo1, lo2)] })),
        ],
        "Für das größte Rechteck brauchst du die größte Länge und die größte Breite. Welche Angaben im Bild sind das?",
        `größtes: ${hi1} · ${hi2} = ${fl(hi1 * hi2, area)}; kleinstes: ${lo1} · ${lo2} = ${fl(lo1 * lo2, area)}`,
      ), [
        wl("Größtmögliches Rechteck", "Es hat die größte erlaubte Länge und die größte erlaubte Breite.", `${fl(hi1, c.u)} · ${fl(hi2, c.u)} = ${fl(hi1 * hi2, area)}`),
        wl("Kleinstmögliches Rechteck", "Es hat die kleinste erlaubte Länge und die kleinste erlaubte Breite.", `${fl(lo1, c.u)} · ${fl(lo2, c.u)} = ${fl(lo1 * lo2, area)}`),
      ])],
    };
  }
  for (let attempt = 0; attempt < 200; attempt++) {
    const c = pick(rng, MANY_CTX);
    const a = pick(rng, c.a), b = pick(rng, c.b), n = pick(rng, c.n);
    const pieceArea = SQUARE[c.piece.sym];
    const one = a * b;
    const total = one * n;
    const target = conv(total, pieceArea, c.target);
    if (!Number.isInteger(target) || target > 99_999) continue;
    const same = pieceArea === c.target;
    return {
      context: c.ctx,
      intro: [text(c.intro(n, a, b))],
      steps: [withWorked(step(
        c.ask,
        [
          text("eine Fläche: ", num(one, { unit: pieceArea.sym, mistakes: areaMistakes(a, b) })),
          text("alle zusammen: ", num(total, { unit: pieceArea.sym, mistakes: [mk(one + n, "Viele gleiche Flächen: multiplizieren.")] }), ...(same ? [] : [" = ", num(target, { unit: c.target.sym, mistakes: areaFactor(total, pieceArea, c.target) })])),
        ],
        same ? `Es sind ${n} gleiche Stücke. Berechne zuerst die Fläche eines Stücks.` : `Berechne erst eine Fläche, dann mal die Anzahl. Zum Schluss: ${areaLine(c.target, pieceArea)}.`,
        `${a} · ${b} = ${fl(one, pieceArea)}; ${n} · ${fl(one, pieceArea)} = ${fl(total, pieceArea)}` + (same ? "" : ` = ${fl(target, c.target)}`),
      ), [
        wl("Eine Fläche", "Zuerst berechne ich die Fläche eines Stücks: Länge mal Breite.", `${fl(a, c.piece)} · ${fl(b, c.piece)} = ${fl(one, pieceArea)}`),
        wl("Alle zusammen", "Es sind viele gleich große Stücke. Ich multipliziere die Anzahl mit der Fläche eines Stücks.", `${n} · ${fl(one, pieceArea)} = ${fl(total, pieceArea)}`),
        ...(same ? [] : [convWorked(total, pieceArea, c.target, `In ${c.target.sym} umrechnen`)]),
      ])],
    };
  }
  return flaecheSachaufgaben(1, rng);
}

// ===========================================================================
// 4.4 Flächeninhalt von zusammengesetzten Figuren
// Figuren = großes Rechteck W × H (in Einheiten) ohne ausgesparte Rechtecke (Ecken oder Einbuchtungen am Rand).

interface Box { x: number; y: number; w: number; h: number }
interface Comp { W: number; H: number; holes: Box[]; cells: Cell[]; pts: Pt[]; area: number }

type CompKind = "L" | "U" | "T" | "Z" | "multi";

function makeComp(W: number, H: number, holes: Box[]): Comp | null {
  const inHole = (x: number, y: number) => holes.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  // Aussparungen dürfen sich nicht berühren
  for (let i = 0; i < holes.length; i++) for (let j = i + 1; j < holes.length; j++) {
    const a = holes[i], b = holes[j];
    if (a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h) return null;
  }
  const cells = rectCells(0, 0, W, H).filter(([x, y]) => !inHole(x, y));
  if (!simpleShape(cells)) return null;
  return { W, H, holes, cells, pts: outline(cells), area: cells.length };
}

function cornerBox(rng: Rng, W: number, H: number, corner: number, maxW = W - 2, maxH = H - 2): Box {
  const w = randInt(rng, 2, Math.max(2, maxW)), h = randInt(rng, 2, Math.max(2, maxH));
  return { x: corner % 2 === 0 ? 0 : W - w, y: corner < 2 ? 0 : H - h, w, h };
}

function edgeBox(rng: Rng, W: number, H: number, side: number): Box {
  if (side < 2) { // oben/unten
    const w = randInt(rng, 2, Math.max(2, W - 4)), x = randInt(rng, 2, Math.max(2, W - w - 2)), d = randInt(rng, 2, Math.max(2, H - 2));
    return { x, y: side === 0 ? 0 : H - d, w, h: d };
  }
  const h = randInt(rng, 2, Math.max(2, H - 4)), y = randInt(rng, 2, Math.max(2, H - h - 2)), d = randInt(rng, 2, Math.max(2, W - 2));
  return { x: side === 2 ? 0 : W - d, y, w: d, h };
}

function compShape(rng: Rng, kind: CompKind, wRange: [number, number] = [5, 9], hRange: [number, number] = [4, 7]): Comp {
  for (let attempt = 0; attempt < 300; attempt++) {
    const W = randInt(rng, wRange[0], wRange[1]), H = randInt(rng, hRange[0], hRange[1]);
    let holes: Box[] = [];
    if (kind === "L") holes = [cornerBox(rng, W, H, randInt(rng, 0, 3))];
    else if (kind === "U") holes = [edgeBox(rng, W, H, randInt(rng, 0, 3))];
    else if (kind === "T") {
      const top = chance(rng, 0.5);
      const h = randInt(rng, 2, Math.max(2, H - 2));
      const w1 = randInt(rng, 2, Math.max(2, W - 4)), w2 = randInt(rng, 2, Math.max(2, W - w1 - 2));
      holes = [{ x: 0, y: top ? 0 : H - h, w: w1, h }, { x: W - w2, y: top ? 0 : H - h, w: w2, h }];
    } else if (kind === "Z") {
      const c = randInt(rng, 0, 1);
      holes = [cornerBox(rng, W, H, c === 0 ? 0 : 1, W - 4, H - 2), cornerBox(rng, W, H, c === 0 ? 3 : 2, W - 4, H - 2)];
    } else {
      const n = W >= 8 && H >= 7 ? randInt(rng, 2, 3) : 2;
      const slots = sample(rng, [0, 1, 2, 3, 4, 5, 6, 7], n);
      holes = slots.map((sl) => (sl < 4 ? cornerBox(rng, W, H, sl, 2, 2) : edgeBox(rng, W, H, sl - 4)));
    }
    if (holes.some((b) => b.w < 1 || b.h < 1)) continue;
    const comp = makeComp(W, H, holes);
    if (!comp) continue;
    if (kind !== "multi" && comp.pts.length !== (kind === "L" ? 6 : 8)) continue;
    if (sideLens(comp).some((len) => len < 2)) continue;
    if (comp.area < 6 || comp.area > W * H - 2) continue;
    return comp;
  }
  return makeComp(6, 4, [{ x: 4, y: 0, w: 2, h: 2 }])!;
}

/** Zerlegung in Rechtecke (waagerechte oder senkrechte Streifen), mit den Schnittlinien */
function decompose(comp: Comp, dir: "h" | "v"): { rects: Box[]; cuts: [Pt, Pt][] } {
  const set = new Set(comp.cells.map(([x, y]) => `${x},${y}`));
  const has = (x: number, y: number) => (dir === "h" ? set.has(`${x},${y}`) : set.has(`${y},${x}`));
  const n1 = dir === "h" ? comp.H : comp.W, n2 = dir === "h" ? comp.W : comp.H;
  const lineIntervals = (i: number) => {
    const out: [number, number][] = [];
    let start = -1;
    for (let j = 0; j <= n2; j++) {
      const f = j < n2 && has(j, i);
      if (f && start < 0) start = j;
      if (!f && start >= 0) { out.push([start, j]); start = -1; }
    }
    return out;
  };
  const rects: Box[] = [];
  const cuts: [Pt, Pt][] = [];
  let i = 0;
  let prev: [number, number][] | null = null;
  while (i < n1) {
    const iv = lineIntervals(i);
    let j = i + 1;
    while (j < n1 && JSON.stringify(lineIntervals(j)) === JSON.stringify(iv)) j++;
    for (const [a, b] of iv) rects.push(dir === "h" ? { x: a, y: i, w: b - a, h: j - i } : { x: i, y: a, w: j - i, h: b - a });
    if (prev) {
      for (const [a, b] of iv) for (const [c, d] of prev) {
        const lo = Math.max(a, c), hi = Math.min(b, d);
        if (hi > lo) cuts.push(dir === "h" ? [[lo, i], [hi, i]] : [[i, lo], [i, hi]]);
      }
    }
    prev = iv;
    i = j;
  }
  return { rects, cuts };
}

function bestDecomposition(rng: Rng, comp: Comp) {
  const h = decompose(comp, "h"), v = decompose(comp, "v");
  if (h.rects.length !== v.rects.length) return h.rects.length < v.rects.length ? h : v;
  return chance(rng, 0.5) ? h : v;
}

const CIRCLED = ["①", "②", "③", "④"];

interface Scale { u: Unit; m: number }
const SCALES: Scale[] = [{ u: L.m, m: 1 }, { u: L.m, m: 2 }, { u: L.m, m: 5 }, { u: L.cm, m: 1 }, { u: L.cm, m: 2 }, { u: L.m, m: 10 }, { u: L.cm, m: 5 }];

/** Skizze der Figur; labels: je Seite Text oder null; extra = gestrichelte Linien, Texte */
function compFigure(comp: Comp, labels: (string | null)[], extra: { dashed?: [Pt, Pt][]; texts?: { at: Pt; text: string }[] } = {}): Content {
  const k = r1(Math.min(11 / comp.W, 6.5 / comp.H, 1.6));
  const ox = 2, oy = 1.2;
  const P = (p: Pt): Pt => [r1(ox + p[0] * k), r1(oy + p[1] * k)];
  const items: FigureItem[] = [{ k: "polygon", points: comp.pts.map(P), fill: true, sideLabels: labels }];
  for (const [a, b] of extra.dashed ?? []) items.push({ k: "segment", from: P(a), to: P(b), dashed: true });
  for (const t of extra.texts ?? []) items.push({ k: "text", at: P(t.at), text: t.text });
  return figure(r1(comp.W * k + 4), r1(comp.H * k + 2.4), items);
}

/** Gegenüberliegende gleich lange Seiten einer Einbuchtung nur einmal beschriften (sonst stehen die Maße übereinander). */
function reduceLabels(comp: Comp, labels: (string | null)[]): (string | null)[] {
  const out = [...labels];
  for (const b of comp.holes) {
    const seen = { h: false, v: false };
    comp.pts.forEach((p, i) => {
      const q = comp.pts[(i + 1) % comp.pts.length];
      const horiz = p[1] === q[1];
      const onHole = horiz
        ? (p[1] === b.y || p[1] === b.y + b.h) && p[1] !== 0 && p[1] !== comp.H && Math.min(p[0], q[0]) >= b.x && Math.max(p[0], q[0]) <= b.x + b.w
        : (p[0] === b.x || p[0] === b.x + b.w) && p[0] !== 0 && p[0] !== comp.W && Math.min(p[1], q[1]) >= b.y && Math.max(p[1], q[1]) <= b.y + b.h;
      if (!onHole) return;
      const key = horiz ? "h" : "v";
      if (seen[key]) out[i] = null;
      seen[key] = true;
    });
  }
  return out;
}

const sideLens = (comp: Comp) => comp.pts.map((p, i) => { const q = comp.pts[(i + 1) % comp.pts.length]; return Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]); });
const allLabels = (comp: Comp, sc: Scale) => sideLens(comp).map((len) => fl(len * sc.m, sc.u));
const perimeterOf = (comp: Comp) => sideLens(comp).reduce((a, b) => a + b, 0);

/** Kanten der Aussparungen, die auf dem Rand des großen Rechtecks liegen (zum Ergänzen gestrichelt) */
function holeEdges(comp: Comp): [Pt, Pt][] {
  const out: [Pt, Pt][] = [];
  for (const b of comp.holes) {
    const edges: [Pt, Pt][] = [[[b.x, b.y], [b.x + b.w, b.y]], [[b.x + b.w, b.y], [b.x + b.w, b.y + b.h]], [[b.x, b.y + b.h], [b.x + b.w, b.y + b.h]], [[b.x, b.y], [b.x, b.y + b.h]]];
    for (const [p, q] of edges) {
      const onBorder = (p[1] === q[1] && (p[1] === 0 || p[1] === comp.H)) || (p[0] === q[0] && (p[0] === 0 || p[0] === comp.W));
      if (onBorder) out.push([p, q]);
    }
  }
  return out;
}

const compMistakes = (comp: Comp, sc: Scale, row?: number): Mistake[] => {
  const f = sc.m * sc.m;
  const list = withGuide([
    mk(comp.W * comp.H * f, "Das ist das ganze umgebende Rechteck. Die fehlenden Stücke gehören nicht zur Figur."),
    mk(perimeterOf(comp) * sc.m, "Das ist der Umfang. Gesucht ist der Flächeninhalt."),
  ], GUIDES.zusammen);
  return row === undefined ? list : at(row, list);
};

// ---------------------------------------------------------------------------
// flaeche-zusammen-zerlegen

function zusammenZerlegen(level: Level, rng: Rng): Draft {
  if (level === 3) {
    const comp = compShape(rng, pick(rng, ["L", "U", "T", "Z"] as CompKind[]), [4, 8], [4, 6]);
    const cells = comp.cells.flatMap(([x, y]) => rectCells(2 * x, 2 * y, 2, 2));
    const n = cells.length;
    const dec3 = bestDecomposition(rng, comp);
    return {
      steps: [withWorked(step(
        "Bestimme den Flächeninhalt der Figur in cm². Zerlege sie dazu in Rechtecke.",
        [gridOf(cells, { caption: "2 Kästchenlängen ≙ 1 cm" }), text("A = ", num(n / 4, { unit: "cm²", mistakes: [mk(n, "Das ist die Anzahl der Kästchen. 1 cm² sind 2 · 2 = 4 Kästchen."), mk(n / 2, "2 Kästchenlängen sind 1 cm – für 1 cm² brauchst du aber 2 · 2 = 4 Kästchen.")] }))],
        `Die Figur hat ${n} Kästchen. Lies die Seitenlängen in cm ab und zerlege in Rechtecke.`,
        `Die Figur hat ${n} Kästchen, also ${n} : 4 = ${n / 4} cm², z. B. durch Zerlegen in ${dec3.rects.map((r) => `${r.w} cm · ${r.h} cm`).join(" + ")}.`,
      ), [
        wl("Zerlegen", "Ich zerlege die Figur in Rechtecke. Zwei Kästchenlängen sind 1 cm, so lese ich die Seitenlängen in cm ab.", ...dec3.rects.map((r) => `${r.w} cm · ${r.h} cm = ${r.w * r.h} cm²`)),
        wl("Addieren", "Die Teilflächen zusammen sind der Flächeninhalt der Figur.", `${dec3.rects.map((r) => `${r.w * r.h} cm²`).join(" + ")} = ${n / 4} cm²`),
      ])],
    };
  }
  const comp = compShape(rng, level === 1 ? "L" : pick(rng, ["U", "T", "Z"] as CompKind[]));
  const sc = pick(rng, SCALES);
  const area = SQUARE[sc.u.sym];
  const dec = bestDecomposition(rng, comp);
  const partA = dec.rects.map((r) => r.w * r.h * sc.m * sc.m);
  const total = comp.area * sc.m * sc.m;
  const expl = dec.rects.map((r) => `${fmt(r.w * sc.m)} · ${fmt(r.h * sc.m)} = ${fmt(r.w * r.h * sc.m * sc.m)}`).join("; ") + ` → A = ${partA.map(fmt).join(" + ")} = ${fl(total, area)}`;
  const partLines = dec.rects.map((r, i) => wl(`Teilfläche ${CIRCLED[i]}`, "Länge mal Breite des Teilrechtecks.", `${fl(r.w * sc.m, sc.u)} · ${fl(r.h * sc.m, sc.u)} = ${fl(partA[i], area)}`));
  const sumLine2 = wl("Gesamt", "Der Flächeninhalt der Figur ist die Summe der Teilflächen.", `${partA.map((v) => fl(v, area)).join(" + ")} = ${fl(total, area)}`);
  if (level === 1) {
    return {
      steps: [withWorked(step(
        "Die Figur ist in zwei Rechtecke zerlegt. Berechne die Teilflächen und den gesamten Flächeninhalt.",
        [
          compFigure(comp, allLabels(comp, sc), { dashed: dec.cuts, texts: dec.rects.map((r, i) => ({ at: [r.x + r.w / 2, r.y + r.h / 2] as Pt, text: CIRCLED[i] })) }),
          ...dec.rects.map((r, i) => text(`${CIRCLED[i]}: A = `, num(partA[i], { unit: area.sym, mistakes: areaMistakes(r.w * sc.m, r.h * sc.m) }))),
          text("Gesamt: A = ", num(total, { unit: area.sym, mistakes: compMistakes(comp, sc) })),
        ],
        `Das erste Rechteck ist ${fl(dec.rects[0].w * sc.m, sc.u)} lang und ${fl(dec.rects[0].h * sc.m, sc.u)} breit. Was rechnest du?`,
        expl,
      ), [...partLines, sumLine2])],
    };
  }
  return {
    steps: [withWorked(step(
      "Berechne den Flächeninhalt der Figur. Zerlege sie dazu in Rechtecke.",
      [compFigure(comp, reduceLabels(comp, allLabels(comp, sc))), text("A = ", num(total, { unit: area.sym, mistakes: compMistakes(comp, sc) }))],
      `Die ganze Figur ist ${fl(comp.W * sc.m, sc.u)} breit. Zerlege sie an den Stufen in Rechtecke und lies die Seitenlängen am Rand ab.`,
      "z. B. " + expl,
    ), [wl("Zerlegen", "Ich zeichne Hilfslinien ein, so dass Rechtecke entstehen. Die Seitenlängen der Teilrechtecke lese ich aus den Maßen der Figur ab."), ...partLines.map((line, i) => ({ ...line, title: `Rechteck ${i + 1}` })), sumLine2])],
  };
}

// ---------------------------------------------------------------------------
// flaeche-zusammen-ergaenzen

function zusammenErgaenzen(level: Level, rng: Rng, guard = 0): Draft {
  let comp: Comp;
  if (level === 1) {
    for (;;) {
      const W = randInt(rng, 5, 9), H = randInt(rng, 4, 7), s = randInt(rng, 2, Math.min(W - 2, H - 2));
      const corner = randInt(rng, 0, 3);
      const c = makeComp(W, H, [{ x: corner % 2 === 0 ? 0 : W - s, y: corner < 2 ? 0 : H - s, w: s, h: s }]);
      if (c) { comp = c; break; }
    }
  } else comp = compShape(rng, level === 2 ? "U" : "multi", [7, 10], [5, 8]);
  const sc = pick(rng, SCALES);
  const area = SQUARE[sc.u.sym];
  const f = sc.m * sc.m;
  const big = comp.W * comp.H * f;
  const holesA = comp.holes.map((b) => b.w * b.h * f);
  const missing = holesA.reduce((a, b) => a + b, 0);
  const total = big - missing;
  const what = level === 1 ? "das fehlende Quadrat" : level === 2 ? "die Einbuchtung" : "alle Aussparungen zusammen";
  const fig = compFigure(comp, reduceLabels(comp, allLabels(comp, sc)), { dashed: holeEdges(comp) }) as Extract<Content, { t: "figure" }>;
  // Maße dürfen nicht an fremden Linien kleben (Figuren-Lint) – sonst lieber eine neue Figur ziehen
  if (guard < 30 && figureLint(fig, 560).some((issue) => issue.startsWith("Beschriftung"))) return zusammenErgaenzen(level, rng, guard + 1);
  return {
    steps: [withWorked(step(
      "Ergänze die Figur zu einem Rechteck (gestrichelt). Berechne dann den Flächeninhalt.",
      [
        fig,
        text("großes Rechteck: ", num(big, { unit: area.sym, mistakes: [mk(2 * (comp.W + comp.H) * sc.m, "Das ist der Umfang des Rechtecks.")] })),
        text(`${what.charAt(0).toUpperCase() + what.slice(1)}: `, num(missing, { unit: area.sym })),
        text("Figur: A = ", num(total, { unit: area.sym, mistakes: [mk(big + missing, "Die Aussparung gehört nicht zur Figur: subtrahieren, nicht addieren."), mk(big, "Du musst die Aussparung noch abziehen.")] })),
      ],
      `Das große Rechteck ist ${fl(comp.W * sc.m, sc.u)} lang und ${fl(comp.H * sc.m, sc.u)} breit. Welche Maße haben die fehlenden Stücke?`,
      `${fmt(comp.W * sc.m)} · ${fmt(comp.H * sc.m)} = ${fmt(big)}; ` + comp.holes.map((b) => `${fmt(b.w * sc.m)} · ${fmt(b.h * sc.m)} = ${fmt(b.w * b.h * f)}`).join(", ") + `; A = ${fmt(big)} − ${fmt(missing)} = ${fl(total, area)}`,
    ), [
      wl("Großes Rechteck", "Ich ergänze die Figur zu einem Rechteck und berechne dessen Fläche.", `${fl(comp.W * sc.m, sc.u)} · ${fl(comp.H * sc.m, sc.u)} = ${fl(big, area)}`),
      wl(what.charAt(0).toUpperCase() + what.slice(1), "Das ergänzte Stück gehört nicht zur Figur. Ich berechne seine Fläche.", ...comp.holes.map((b) => `${fl(b.w * sc.m, sc.u)} · ${fl(b.h * sc.m, sc.u)} = ${fl(b.w * b.h * f, area)}`), ...(comp.holes.length > 1 ? [`${holesA.map((v) => fl(v, area)).join(" + ")} = ${fl(missing, area)}`] : [])),
      wl("Abziehen", "Ich ziehe das ergänzte Stück vom großen Rechteck ab.", `${fl(big, area)} − ${fl(missing, area)} = ${fl(total, area)}`),
    ])],
  };
}

// ---------------------------------------------------------------------------
// flaeche-zusammen-masse-erschliessen

/** Ist Seite i durch die anderen (gleich gerichteten) Seiten bestimmt? Bei rechtwinkligen Figuren immer. */
const isHorizontal = (comp: Comp, i: number) => comp.pts[i][1] === comp.pts[(i + 1) % comp.pts.length][1];

/** Laufrichtung der Seite i beim Umrunden (+1 nach rechts/unten, −1 nach links/oben) */
const dirOf = (comp: Comp, i: number) => {
  const p = comp.pts[i], q = comp.pts[(i + 1) % comp.pts.length];
  return Math.sign(isHorizontal(comp, i) ? q[0] - p[0] : q[1] - p[1]);
};

/** Rechnung für eine fehlende Seite: Beim Umrunden geht man in jede Richtung gleich weit. Ergebnis z. B. „9 − 4 = 5“. */
function missingSideCalc(comp: Comp, i: number, m: number, sym?: string): string {
  const fv = (v: number) => (sym ? `${fmt(v)} ${sym}` : fmt(v));
  const idx = comp.pts.map((_, j) => j);
  const sameAxis = idx.filter((j) => j !== i && isHorizontal(comp, j) === isHorizontal(comp, i));
  const opposite = sameAxis.filter((j) => dirOf(comp, j) === -dirOf(comp, i)).map((j) => sideLens(comp)[j] * m);
  const same = sameAxis.filter((j) => dirOf(comp, j) === dirOf(comp, i)).map((j) => sideLens(comp)[j] * m);
  const result = sideLens(comp)[i] * m;
  return `${opposite.map(fv).join(" + ")}${same.map((v) => ` − ${fv(v)}`).join("")} = ${fv(result)}`;
}
/** Erklärsatz mit den Zahlen der Aufgabe: Beim Umrunden geht man in jede Richtung gleich weit. */
function missingSideText(comp: Comp, i: number, m: number, sym: string, name: string): string {
  const idx = comp.pts.map((_, j) => j);
  const lens = sideLens(comp);
  const sameAxis = idx.filter((j) => j !== i && isHorizontal(comp, j) === isHorizontal(comp, i));
  const opposite = sameAxis.filter((j) => dirOf(comp, j) === -dirOf(comp, i)).map((j) => lens[j] * m);
  const same = sameAxis.filter((j) => dirOf(comp, j) === dirOf(comp, i)).map((j) => lens[j] * m);
  const dirs = isHorizontal(comp, i) ? { plus: "rechts", minus: "links" } : { plus: "unten", minus: "oben" };
  const mine = dirOf(comp, i) > 0 ? dirs.plus : dirs.minus, other = dirOf(comp, i) > 0 ? dirs.minus : dirs.plus;
  const total = opposite.reduce((x, y) => x + y, 0);
  const first = opposite.length > 1 ? `zusammen ${opposite.map((v) => `${fmt(v)} ${sym}`).join(" + ")} = ${fmt(total)} ${sym}` : `${fmt(total)} ${sym} weit`;
  return `Beim Umrunden gehst du nach ${other} ${first}. Nach ${mine} musst du genauso weit gehen: ${[...same.map((v) => `${fmt(v)} ${sym}`), name].join(" + ")} = ${fmt(total)} ${sym}.`;
}

function masseErschliessen(level: Level, rng: Rng): Draft {
  const sc = pick(rng, SCALES);
  const area = SQUARE[sc.u.sym];
  if (level === 3) {
    // fehlerhafte Zerlegungsrechnung
    const comp = compShape(rng, "L");
    const dec = decompose(comp, pick(rng, ["h", "v"]));
    const f = sc.m * sc.m;
    const wrongIdx = randInt(rng, 0, 1);
    const r = dec.rects[wrongIdx];
    // Fehler: statt der Teillänge wird die ganze Länge des großen Rechtecks genommen
    const alongW = r.w !== comp.W;
    const wrongDims = alongW ? [comp.W, r.h] : [r.w, comp.H];
    if (wrongDims[0] * wrongDims[1] === r.w * r.h) return masseErschliessen(3, rng);
    const lines = dec.rects.map((b, i) => {
      const [dw, dh] = i === wrongIdx ? wrongDims : [b.w, b.h];
      return { t: `${i + 1}. Rechteck: A = ${fl(dw * sc.m, sc.u)} · ${fl(dh * sc.m, sc.u)} = ${fl(dw * dh * f, area)}`, v: dw * dh * f };
    });
    const childTotal = lines[0].v + lines[1].v;
    const name = pick(rng, NAMES);
    const options = [lines[0].t, lines[1].t, `Insgesamt: A = ${fl(lines[0].v, area)} + ${fl(lines[1].v, area)} = ${fl(childTotal, area)}`];
    const rightLines = dec.rects.map((b, i) => wl(`Rechteck ${i + 1}`, "Länge mal Breite mit den wirklichen Seitenlängen des Teilrechtecks.", `${fl(b.w * sc.m, sc.u)} · ${fl(b.h * sc.m, sc.u)} = ${fl(b.w * b.h * f, area)}`));
    return {
      intro: [text(`${name} hat die Figur in zwei Rechtecke zerlegt und so gerechnet:`), ...options.map((o) => text(o))],
      steps: [
        withWorked({ ...step(
          `In welcher Zeile steckt ${name}s Fehler?`,
          [compFigure(comp, allLabels(comp, sc), { dashed: dec.cuts, texts: dec.rects.map((b, i) => ({ at: [b.x + b.w / 2, b.y + b.h / 2] as Pt, text: String(i + 1) })) }), fixedChoice(options, [wrongIdx])],
          "Prüfe bei jedem Teilrechteck: Wie lang sind seine Seiten wirklich? Oft ist eine Seite nur ein Teil einer längeren Seite.",
          `Im ${wrongIdx + 1}. Rechteck wurde ${fl((alongW ? comp.W : comp.H) * sc.m, sc.u)} genommen. Richtig ist ${fl((alongW ? r.w : r.h) * sc.m, sc.u)}.`,
        ), hintRetry: `Rechteck 1: ${fl(dec.rects[0].w * sc.m, sc.u)} · ${fl(dec.rects[0].h * sc.m, sc.u)} = ${fl(dec.rects[0].w * dec.rects[0].h * f, area)}. Vergleiche das mit der ersten Zeile.` }, [
          ...rightLines,
          wl("Fehler", `Im ${wrongIdx + 1}. Rechteck hat ${name} ${fl((alongW ? comp.W : comp.H) * sc.m, sc.u)} genommen. Das ist die ganze Länge des großen Rechtecks. Das Teilrechteck ist aber nur ${fl((alongW ? r.w : r.h) * sc.m, sc.u)} lang.`),
        ]),
        withWorked({ ...step(
          "Berechne den Flächeninhalt richtig.",
          [text("A = ", num(comp.area * f, { unit: area.sym, mistakes: [mk(childTotal, `Das ist ${name}s falsches Ergebnis.`), ...compMistakes(comp, sc)] }))],
          `Berechne ${name}s falsches Teilrechteck neu und addiere.`,
          dec.rects.map((b) => `${fmt(b.w * sc.m)} · ${fmt(b.h * sc.m)} = ${fmt(b.w * b.h * f)}`).join(" + ") + ` → ${fl(comp.area * f, area)}`,
        ), hintRetry: `Rechteck 1 hat die Fläche ${fl(dec.rects[0].w * dec.rects[0].h * f, area)}. Addiere dann die Fläche von Rechteck 2.` }, [
          ...rightLines,
          wl("Addieren", "Die richtigen Teilflächen werden addiert.", `${dec.rects.map((b) => fl(b.w * b.h * f, area)).join(" + ")} = ${fl(comp.area * f, area)}`),
        ]),
      ],
    };
  }
  const comp = compShape(rng, level === 1 ? "L" : pick(rng, ["L", "T", "Z"] as CompKind[]));
  const lens = sideLens(comp);
  const idx = comp.pts.map((_, i) => i);
  const hIdx = pick(rng, idx.filter((i) => isHorizontal(comp, i)));
  const vIdx = pick(rng, idx.filter((i) => !isHorizontal(comp, i)));
  const hidden = level === 1 ? [pick(rng, [hIdx, vIdx])] : [hIdx, vIdx];
  const names = level === 1 ? ["?"] : ["x", "y"];
  const labels = lens.map((len, i) => (hidden.includes(i) ? names[hidden.indexOf(i)] : fl(len * sc.m, sc.u)));
  // typischer Fehler: addiert statt subtrahiert
  const sameDir = (i: number) => idx.filter((j) => j !== i && isHorizontal(comp, j) === isHorizontal(comp, i));
  const gapFor = (i: number, row?: number) => {
    const others = sameDir(i).map((j) => lens[j] * sc.m);
    const big = Math.max(...others);
    const ans = lens[i] * sc.m;
    const sumOthers = others.reduce((x, y) => x + y, 0);
    const mistakes = ans >= big
      ? [mk(Math.abs(others[0] - others[others.length - 1]), "Die lange Seite ist so lang wie die Teilstücke gegenüber zusammen – addiere.")]
      : [mk(big, "Das ist die ganze Seite. Gesucht ist nur ein Teil davon."), mk(sumOthers - big, "Prüfe: Die Teilstücke auf der einen Seite müssen zusammen so lang sein wie die ganze Seite gegenüber."), mk(big + (sumOthers - big), "Addieren passt hier nicht: Die gesuchte Seite ist ein Stück der langen Seite – ziehe ab.")];
    return num(ans, { unit: sc.u.sym, mistakes: row === undefined ? mistakes : at(row, mistakes) });
  };
  const hintDir = "Die ganze Seite ist so lang wie die Teilstücke gegenüber zusammen.";
  if (level === 1) {
    const i = hidden[0];
    return {
      steps: [withWorked(step(
        "Wie lang ist die mit ? markierte Seite?",
        [compFigure(comp, labels), text("? = ", gapFor(i))],
        hintDir,
        `? = ${fl(lens[i] * sc.m, sc.u)}. ${missingSideText(comp, i, sc.m, sc.u.sym, "?")}`,
      ), [wl("Fehlende Seite", missingSideText(comp, i, sc.m, sc.u.sym, "?"), missingSideCalc(comp, i, sc.m, sc.u.sym))])],
    };
  }
  const total = comp.area * sc.m * sc.m;
  const decM = (() => { const h = decompose(comp, "h"), v = decompose(comp, "v"); return h.rects.length <= v.rects.length ? h : v; })();
  return {
    steps: [withWorked(step(
      "Bestimme die fehlenden Seitenlängen x und y. Berechne dann den Flächeninhalt.",
      [compFigure(comp, labels), text("x = ", gapFor(hIdx, 0), "   y = ", gapFor(vIdx, 1)), text("A = ", num(total, { unit: area.sym, mistakes: compMistakes(comp, sc, 2) }))],
      hintDir + " Zerlege danach in Rechtecke.",
      `x = ${fl(lens[hIdx] * sc.m, sc.u)}, y = ${fl(lens[vIdx] * sc.m, sc.u)}; A = ${fl(total, area)}`,
    ), [
      wl("Seite x", missingSideText(comp, hIdx, sc.m, sc.u.sym, "x"), missingSideCalc(comp, hIdx, sc.m, sc.u.sym)),
      wl("Seite y", missingSideText(comp, vIdx, sc.m, sc.u.sym, "y"), missingSideCalc(comp, vIdx, sc.m, sc.u.sym)),
      wl("Flächeninhalt", "Jetzt sind alle Seiten bekannt. Ich zerlege die Figur in Rechtecke und addiere die Teilflächen.", ...decM.rects.map((b) => `${fl(b.w * sc.m, sc.u)} · ${fl(b.h * sc.m, sc.u)} = ${fl(b.w * b.h * sc.m * sc.m, area)}`), `${decM.rects.map((b) => fl(b.w * b.h * sc.m * sc.m, area)).join(" + ")} = ${fl(total, area)}`),
    ])],
  };
}

// ---------------------------------------------------------------------------
// flaeche-zusammen-grundriss (alle Maße in m)

/** Raumnamen wie auf echten Grundrissen, nach Größe geordnet (Wohnen ist immer der größte Raum) mit realistischen Flächenbereichen in m² */
const ROOMS = ["Wohnen", "Schlafen", "Kind", "Arbeiten", "Küche", "Flur", "Bad"];
const ROOM_AREA: Record<string, [number, number]> = { Wohnen: [20, 70], Schlafen: [12, 30], Kind: [9, 20], Arbeiten: [9, 20], Küche: [9, 20], Flur: [9, 18], Bad: [9, 15] };

function splitWidth(rng: Rng, W: number, parts: number): number[] | null {
  for (let t = 0; t < 50; t++) {
    const cuts = sample(rng, Array.from({ length: W - 1 }, (_, i) => i + 1), parts - 1).sort((a, b) => a - b);
    const ws = [...cuts, W].map((c, i) => c - (i ? cuts[i - 1] : 0));
    if (ws.every((w) => w >= 3)) return ws;
  }
  return null;
}

function grundriss(level: Level, rng: Rng): Draft {
  const k = 0.8;
  const ox = 2, oy = 1.2;
  const P = (x: number, y: number): Pt => [r1(ox + x * k), r1(oy + y * k)];
  if (level === 1) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const W = randInt(rng, 9, 13), h1 = randInt(rng, 3, 5), h2 = randInt(rng, 3, 5);
      const top = splitWidth(rng, W, randInt(rng, 2, 3));
      const bottom = splitWidth(rng, W, 2);
      if (!top || !bottom) continue;
      const rooms: { name: string; x: number; y: number; w: number; h: number }[] = [];
      let x = 0;
      top.forEach((w) => { rooms.push({ name: "", x, y: 0, w, h: h1 }); x += w; });
      x = 0;
      bottom.forEach((w) => { rooms.push({ name: "", x, y: h1, w, h: h2 }); x += w; });
      // größter Raum = Wohnen, dann nach Fläche absteigend; jeder Name muss zur Fläche passen (kein WC mit 12 m²)
      const names = sample(rng, ROOMS.slice(1), rooms.length - 1).sort((p, q) => ROOMS.indexOf(p) - ROOMS.indexOf(q));
      [...rooms].sort((p, q) => q.w * q.h - p.w * p.h).forEach((r, i) => { r.name = i === 0 ? "Wohnen" : names[i - 1]; });
      if (rooms.some((r) => r.w * r.h < ROOM_AREA[r.name][0] || r.w * r.h > ROOM_AREA[r.name][1])) continue;
      const items: FigureItem[] = rooms.map((r) => ({
        k: "polygon", points: [P(r.x, r.y), P(r.x + r.w, r.y), P(r.x + r.w, r.y + r.h), P(r.x, r.y + r.h)], fill: true,
        sideLabels: [r.y === 0 ? String(r.w) : null, null, r.y > 0 ? String(r.w) : null, r.x === 0 ? String(r.h) : null],
      }));
      rooms.forEach((r) => items.push({ k: "text", at: P(r.x + r.w / 2, r.y + r.h / 2), text: r.name }));
      const total = W * (h1 + h2);
      return {
        context: "Wohnung",
        intro: [text("Grundriss einer Wohnung (alle Maße in m):")],
        steps: [withWorked(step(
          "Berechne den Flächeninhalt jedes Raums und der ganzen Wohnung.",
          [figure(r1(W * k + 4), r1((h1 + h2) * k + 2.4), items), table([...rooms.map((r): Inline[][] => [[r.name], [num(r.w * r.h, { unit: "m²", mistakes: areaMistakes(r.w, r.h) })]]), [[{ bold: "Wohnung gesamt" }], [num(total, { unit: "m²" })]]], [["Raum"], ["Fläche"]])],
          `Die Wohnung ist ${W} m breit und ${h1 + h2} m tief. Lies für jeden Raum Länge und Breite ab.`,
          rooms.map((r) => `${r.name}: ${r.w} · ${r.h} = ${r.w * r.h} m²`).join(" · ") + ` · gesamt ${total} m²`,
        ), [
          wl("Räume", "Jeder Raum ist ein Rechteck. Ich lese Länge und Breite am Plan ab und multipliziere.", ...rooms.map((r) => `${r.name}: ${r.w} m · ${r.h} m = ${r.w * r.h} m²`)),
          wl("Ganze Wohnung", `Die Wohnung ist ${W} m breit und ${h1 + h2} m tief. Zur Kontrolle addiere ich die Räume.`, `${W} m · ${h1 + h2} m = ${total} m²`, `${rooms.map((r) => `${r.w * r.h} m²`).join(" + ")} = ${total} m²`),
        ])],
      };
    }
    return grundriss(2, rng);
  }
  if (level === 2) {
    // L-förmiges Wohnzimmer + rechteckige Küche in einer Ecke
    const W = randInt(rng, 7, 11), H = randInt(rng, 5, 8);
    const w = randInt(rng, 3, W - 3), h = randInt(rng, 2, H - 3);
    const kitchen = pick(rng, w * h < 9 ? ["Bad", "Abstellraum"] : w * h <= 15 ? ["Küche", "Arbeiten", "Bad", "Kind"] : ["Küche", "Arbeiten", "Kind"]);
    const living = "Wohnen";
    // Küche oben rechts; Wohnzimmer = Rest (L-Form)
    const lPts: Pt[] = [P(0, 0), P(W - w, 0), P(W - w, h), P(W, h), P(W, H), P(0, H)];
    const kPts: Pt[] = [P(W - w, 0), P(W, 0), P(W, h), P(W - w, h)];
    const items: FigureItem[] = [
      { k: "polygon", points: lPts, fill: true, sideLabels: [String(W - w), null, null, String(H - h), String(W), String(H)] },
      { k: "polygon", points: kPts, fill: true, sideLabels: [String(w), String(h), null, null] },
      { k: "text", at: P(W - w + w / 2, h / 2), text: kitchen },
      { k: "text", at: P((W - w) / 2, H / 2 + h / 4), text: living },
    ];
    const lA = W * H - w * h;
    return {
      context: "Wohnung",
      intro: [text("Grundriss (alle Maße in m). Der Raum „Wohnen“ ist L-förmig.")],
      steps: [withWorked(step(
        "Berechne die Flächeninhalte der beiden Räume und der ganzen Fläche.",
        [figure(r1(W * k + 4), r1(H * k + 2.4), items), table([
          [[kitchen], [num(w * h, { unit: "m²", mistakes: areaMistakes(w, h) })]],
          [[living], [num(lA, { unit: "m²", mistakes: [mk(W * H, `Der Raum „${kitchen}“ gehört nicht dazu.`), mk((W - w) * H, "Es fehlt noch das Stück neben der Ecke."), mk(W * (H - h), "Es fehlt noch das Stück neben der Ecke.")] })]],
          [[{ bold: "gesamt" }], [num(W * H, { unit: "m²" })]],
        ], [["Raum"], ["Fläche"]])],
        `Zerlege „${living}“ in zwei Rechtecke oder rechne die ganze Fläche minus „${kitchen}“.`,
        `${kitchen}: ${w} · ${h} = ${w * h} m²; ${living}: ${W} · ${H} − ${w} · ${h} = ${lA} m²; gesamt ${W * H} m²`,
      ), [
        wl(kitchen, "Der Raum ist ein Rechteck: Länge mal Breite.", `${w} m · ${h} m = ${w * h} m²`),
        wl(living, `Ich ergänze „${living}“ zu einem großen Rechteck und ziehe „${kitchen}“ ab.`, `${W} m · ${H} m = ${W * H} m²`, `${W * H} m² − ${w * h} m² = ${lA} m²`),
        wl("Ganze Fläche", `Die ganze Fläche ist ein Rechteck mit ${W} m Länge und ${H} m Breite.`, `${W} m · ${H} m = ${W * H} m²`, `Kontrolle: ${w * h} m² + ${lA} m² = ${W * H} m²`),
      ])],
    };
  }
  // Stufe 3: Wohnung als L-/U-Form, welche Rechnungen stimmen?
  const comp = compShape(rng, "L", [8, 12], [5, 9]);
  const hole = comp.holes[0];
  const W = comp.W, H = comp.H;
  const dh = decompose(comp, "h").rects, dv = decompose(comp, "v").rects;
  const term = (rs: Box[]) => rs.map((r) => `${r.w} · ${r.h}`).join(" + ");
  const correct = [`${W} · ${H} − ${hole.w} · ${hole.h}`, term(dh), term(dv)];
  const wrong = [
    `${W} · ${H} + ${hole.w} · ${hole.h}`,
    `${W} · ${H}`,
    dh.map((r) => `${r.w === W ? r.w : W} · ${r.h}`).join(" + "),
    `2 · ${W} + 2 · ${H}`,
  ].filter((t) => !correct.includes(t));
  const shownCorrect = sample(rng, [...new Set(correct)], 2);
  const shownWrong = sample(rng, wrong, 2);
  const total = comp.area;
  return {
    context: "Wohnung",
    intro: [text("Grundriss einer Wohnung (alle Maße in m).")],
    steps: [
      withWorked({ ...step(
        "Mit welchen Rechnungen erhältst du die Wohnfläche? Wähle alle richtigen aus.",
        [compFigure(comp, sideLens(comp).map(String)), multiChoice(rng, shownCorrect, shownWrong)],
        `Die Wohnung ist ${W} m mal ${H} m, das fehlende Stück ${hole.w} m mal ${hole.h} m.`,
        `Richtig: ${shownCorrect.join(" und ")}. Beide ergeben ${total} m².`,
      ), hintRetry: `Die Rechnung ${shownCorrect[0]} passt zur Wohnung. Prüfe dann die anderen Rechnungen.` }, [
        wl("Zwei Wege", "Man kann die Figur in Rechtecke zerlegen und die Teilflächen addieren, oder zu einem Rechteck ergänzen und das fehlende Stück abziehen."),
        wl("Richtige Rechnungen", "Diese Rechnungen passen zur Figur und ergeben dieselbe Fläche.", ...shownCorrect.map((t) => `${t.replace(/\d+/g, "$& m")} = ${total} m²`)),
        wl("Falsche Rechnungen", "Diese Rechnungen passen nicht zur Figur (das fehlende Stück wird addiert, nicht beachtet oder es wird ein falsches Maß benutzt).", ...shownWrong),
      ]),
      withWorked({ ...step(
        "Wie groß ist die Wohnfläche?",
        [text("A = ", num(total, { unit: "m²", mistakes: [mk(W * H, "Das fehlende Stück gehört nicht zur Wohnung."), mk(W * H + hole.w * hole.h, "Beim Ergänzen wird das Stück abgezogen.")] }))],
        `Das große Rechteck ist ${W} m mal ${H} m. Welches Stück fehlt?`,
        `A = ${W} · ${H} − ${hole.w} · ${hole.h} = ${W * H} − ${hole.w * hole.h} = ${total} m²`,
      ), hintRetry: `Das große Rechteck hat ${W} m · ${H} m = ${W * H} m². Ziehe dann das fehlende Stück ab.` }, [wl("Ergänzen und abziehen", "Ich ergänze die Wohnung zu einem großen Rechteck und ziehe das fehlende Stück ab.", `${W} m · ${H} m − ${hole.w} m · ${hole.h} m = ${W * H} m² − ${hole.w * hole.h} m² = ${total} m²`)]),
    ],
  };
}

// ===========================================================================
// 4.5 Umfang

const perimMistakes = (a: number, b: number): Mistake[] => withGuide([
  mk(a * b, "Das ist der Flächeninhalt. Für den Umfang addierst du alle vier Seiten."),
  mk(a + b, "Das ist erst der halbe Rand: Jede Seite kommt zweimal vor."),
  mk(2 * a + b, "Eine Seite fehlt noch – das Rechteck hat vier Seiten."),
  mk(a + 2 * b, "Eine Seite fehlt noch – das Rechteck hat vier Seiten."),
], GUIDES.umfangRechteck);

// ---------------------------------------------------------------------------
// umfang-vieleck

/** konvexes Vieleck mit ganzzahligen Seitenbeschriftungen (Skizze ungefähr maßstäblich) */
function labeledPolygon(rng: Rng, corners: number): { pts: Pt[]; lens: number[] } {
  for (let attempt = 0; attempt < 500; attempt++) {
    const cx = 5, cy = 3.2;
    const angles = Array.from({ length: corners }, () => rng() * 2 * Math.PI).sort((a, b) => a - b);
    const gaps = angles.map((a, i) => ((angles[(i + 1) % corners] - a + 2 * Math.PI) % (2 * Math.PI)) || 2 * Math.PI);
    if (gaps.some((g) => g < 0.8 || g > Math.PI - 0.25)) continue;
    const pts: Pt[] = angles.map((a) => [r1(cx + 4.4 * Math.cos(a) * (0.8 + rng() * 0.2)), r1(cy + 2.8 * Math.sin(a) * (0.8 + rng() * 0.2))]);
    const lens = pts.map((p, i) => Math.round(segLenPt(p, pts[(i + 1) % corners])));
    if (lens.some((l) => l < 2)) continue;
    // Umlaufsinn im Uhrzeigersinn (Bildschirm) – für die Beschriftung egal
    return { pts: pts.map(([x, y]) => [r1(x + 0.6), r1(y + 0.6)]), lens };
  }
  return { pts: [[1, 5], [9, 5], [5, 1]], lens: [8, 6, 6] };
}
const segLenPt = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Treppenfigur: Stufen von links oben nach rechts unten */
function staircase(rng: Rng): Comp {
  for (let attempt = 0; attempt < 100; attempt++) {
    const k = randInt(rng, 2, 4);
    const ws = Array.from({ length: k }, () => randInt(rng, 2, 3));
    const hs = Array.from({ length: k }, () => randInt(rng, 2, 3));
    const W = ws.reduce((a, b) => a + b, 0), H = hs.reduce((a, b) => a + b, 0);
    // Spalte i hat die Höhe hs[0] + … + hs[i]
    const cells: Cell[] = [];
    let x = 0, h = 0;
    ws.forEach((w, i) => { h += hs[i]; for (let dx = 0; dx < w; dx++) for (let y = H - h; y < H; y++) cells.push([x + dx, y]); x += w; });
    const flip = chance(rng, 0.5);
    const final = flip ? cells.map(([cx, cy]): Cell => [W - 1 - cx, cy]) : cells;
    if (!simpleShape(final)) continue;
    return { W, H, holes: [], cells: final, pts: outline(final), area: final.length };
  }
  return compShape(rng, "L");
}

function umfangVieleck(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const corners = pick(rng, [3, 3, 4, 4, 5]);
    const { pts, lens } = labeledPolygon(rng, corners);
    const u = pick(rng, [L.cm, L.cm, L.m, L.mm]);
    const f = u === L.mm ? 5 : 1;
    const vals = lens.map((l) => l * f);
    const total = vals.reduce((a, b) => a + b, 0);
    const b = bbox(pts);
    return {
      steps: [withWorked({ ...step(
        `Berechne den Umfang des ${corners === 3 ? "Dreiecks" : corners === 4 ? "Vierecks" : "Fünfecks"}.`,
        [figure(r1(b.maxX + 1.2), r1(b.maxY + 1.2), [{ k: "polygon", points: pts, fill: true, sideLabels: vals.map((v) => fl(v, u)) }]), text("u = ", num(total, { unit: u.sym, mistakes: vals.map((v) => mk(total - v, "Eine Seite fehlt noch. Fahre einmal ganz um die Figur herum.")) }))],
        `Beginne bei der Seite ${fl(vals[0], u)}. Welche Seiten folgen am Rand?`,
        `u = ${vals.map((v) => fl(v, u)).join(" + ")} = ${fl(total, u)}`,
      ), hintRetry: `${fl(vals[0], u)} + ${fl(vals[1], u)} = ${fl(vals[0] + vals[1], u)}. Zähle dann die nächsten Seiten dazu.` }, [wl("Alle Seiten addieren", "Der Umfang ist die Länge des ganzen Randes. Ich addiere alle Seitenlängen.", `u = ${vals.map((v) => fl(v, u)).join(" + ")} = ${fl(total, u)}`)])],
    };
  }
  if (level === 2) {
    const n = randInt(rng, 8, 12);
    let shapes: Cell[][] = [];
    for (let attempt = 0; attempt < 100; attempt++) {
      shapes = [randomPolyomino(rng, n, 5, 4, 3), randomPolyomino(rng, n, 6, 4, 1), randomPolyomino(rng, n, 7, 4, 0)];
      const ps = shapes.map(cellPerimeter);
      if (new Set(ps).size === 3) break;
    }
    shapes = shuffle(rng, shapes);
    const ps = shapes.map(cellPerimeter);
    const best = ps.indexOf(Math.max(...ps));
    const grid = gridMany(shapes, ["A", "B", "C"], 3) as Extract<Content, { t: "grid" }>;
    grid.caption = "Im Bild ist jede Kästchenlänge 1 cm lang.";
    return {
      steps: [
        withWorked(step(
          "Bestimme den Umfang jeder Figur.",
          [grid, text("A: ", num(ps[0], { unit: "cm", mistakes: [mk(n, "Das ist der Flächeninhalt (Kästchen). Zähle die Kästchenlängen am Rand.")] }), "   B: ", num(ps[1], { unit: "cm", mistakes: [mk(n, "Das ist der Flächeninhalt (Kästchen). Zähle die Kästchenlängen am Rand.")] }), "   C: ", num(ps[2], { unit: "cm", mistakes: [mk(n, "Das ist der Flächeninhalt (Kästchen). Zähle die Kästchenlängen am Rand.")] }))],
          `Jede Figur besteht aus ${n} Kästchen. Fahre am Rand entlang und zähle die Kästchenlängen.`,
          `A: ${ps[0]} cm, B: ${ps[1]} cm, C: ${ps[2]} cm`,
        ), [wl("Rand entlanggehen", "Ich fahre bei jeder Figur einmal am Rand entlang und zähle die Kästchenlängen. Jede Kästchenlänge am Rand zählt einmal.", `A: ${ps[0]} cm`, `B: ${ps[1]} cm`, `C: ${ps[2]} cm`)]),
        withWorked({ ...step(
          "Welche Figur hat den größten Umfang?",
          [text("Den größten Umfang hat Figur ", sel(["A", "B", "C"], best), ".")],
          `Alle drei Figuren haben ${n} Kästchen. Vergleiche ihre Ränder.`,
          `${["A", "B", "C"][best]} mit ${ps[best]} cm – obwohl alle drei Figuren ${n} Kästchen groß sind.`,
        ), hintRetry: `${ps[0]} cm ist ${ps[0] > ps[1] ? "länger als" : "kürzer als"} ${ps[1]} cm. Vergleiche dann mit ${ps[2]} cm.` }, [wl("Vergleichen", `Alle drei Figuren bedecken ${n} Kästchen, aber ihre Ränder sind verschieden lang. Den längsten Rand hat Figur ${["A", "B", "C"][best]}.`, `${ps.join(" | ")} → größte Zahl: ${ps[best]} cm`)]),
      ],
    };
  }
  const comp = staircase(rng);
  const sc = pick(rng, SCALES);
  const lens = sideLens(comp);
  const maxH = Math.max(...lens.filter((_, i) => isHorizontal(comp, i)));
  const maxV = Math.max(...lens.filter((_, i) => !isHorizontal(comp, i)));
  const iW = lens.findIndex((l, i) => isHorizontal(comp, i) && l === maxH);
  const iH = lens.findIndex((l, i) => !isHorizontal(comp, i) && l === maxV);
  const labels = lens.map((l, i) => (i === iW || i === iH ? fl(l * sc.m, sc.u) : null));
  const u = 2 * (comp.W + comp.H) * sc.m;
  return {
    steps: [withWorked({ ...step(
      "Berechne den Umfang der Treppenfigur. Nicht alle Seiten sind angegeben.",
      [compFigure(comp, labels), text("u = ", num(u, { unit: sc.u.sym, mistakes: [mk((comp.W + comp.H) * sc.m, "Das sind nur die beiden langen Seiten. Die Stufen gehören auch zum Rand."), mk(comp.area * sc.m * sc.m, "Das ist der Flächeninhalt.")] }))],
      `Die Treppe ist ${fl(comp.W * sc.m, sc.u)} breit und ${fl(comp.H * sc.m, sc.u)} hoch. Welche Figur entsteht beim Verschieben?`,
      `Die waagerechten Stufen sind zusammen so lang wie die untere Seite (${fl(comp.W * sc.m, sc.u)}), die senkrechten zusammen so lang wie die hohe Seite (${fl(comp.H * sc.m, sc.u)}). u = 2 · ${fmt(comp.W * sc.m)} + 2 · ${fmt(comp.H * sc.m)} = ${fl(u, sc.u)}`,
    ), hintRetry: `Rechne zuerst 2 · ${fl(comp.W * sc.m, sc.u)} = ${fl(2 * comp.W * sc.m, sc.u)}. Zähle dann die beiden senkrechten Seiten dazu.` }, [
      wl("Stufen nach außen schieben", "Ich schiebe die kurzen Stufenkanten in Gedanken nach außen. Es entsteht ein Rechteck mit gleich langem Rand.", `waagerecht: ${fl(comp.W * sc.m, sc.u)}`, `senkrecht: ${fl(comp.H * sc.m, sc.u)}`),
      wl("Umfang", "Der Rand des Rechtecks hat zweimal die waagerechte und zweimal die senkrechte Seite.", `u = 2 · ${fl(comp.W * sc.m, sc.u)} + 2 · ${fl(comp.H * sc.m, sc.u)} = ${fl(u, sc.u)}`),
    ])],
  };
}

// ---------------------------------------------------------------------------
// umfang-rechteck

/** Länge in mm als Text in Einheit u (mit Komma, wenn nötig) */
const lq = (mm: number, u: Unit) => `${fmt(clean(mm / u.f))} ${u.sym}`;

function umfangRechteck(level: Level, rng: Rng): Draft {
  if (level === 1) {
    let a = randInt(rng, 3, 12), b = randInt(rng, 2, 9);
    if (a === b) a++;
    const u = pick(rng, [L.cm, L.m, L.mm]);
    return {
      steps: [
        withWorked(step(
          `Ein Rechteck ist ${fl(a, u)} lang und ${fl(b, u)} breit. Addiere zuerst Länge und Breite.`,
          [rectSketch(a, b, fl(a, u), fl(b, u)), text(`${fl(a, u)} + ${fl(b, u)} = `, num(a + b, { unit: u.sym, mistakes: [mk(a * b, "Hier wird addiert, nicht multipliziert.")] }))],
          `Addiere ${fl(a, u)} und ${fl(b, u)}. Das ist der halbe Weg um das Rechteck.`,
          `${a} + ${b} = ${a + b}`,
        ), [wl("Halber Umfang", "Länge und Breite zusammen sind der halbe Weg um das Rechteck.", `${fl(a, u)} + ${fl(b, u)} = ${fl(a + b, u)}`)]),
        withWorked({ ...step(
          "Berechne den Umfang.",
          [text(`u = (${fl(a, u)} + ${fl(b, u)}) · 2 = `, num(2 * (a + b), { unit: u.sym, mistakes: perimMistakes(a, b) }))],
          `Jede der beiden Seiten ${fl(a, u)} und ${fl(b, u)} kommt zweimal vor.`,
          `u = ${a + b} ${u.sym} · 2 = ${fl(2 * (a + b), u)}`,
        ), hintRetry: `Die Summe aus Länge und Breite ist ${fl(a + b, u)}. Nimm sie dann zweimal.` }, [wl("Doppelt nehmen", "Länge und Breite kommen beim Rechteck je zweimal vor. Ich verdopple die Summe.", `${fl(a + b, u)} · 2 = ${fl(2 * (a + b), u)}`)]),
      ],
    };
  }
  if (level === 2) {
    const v = pick(rng, [
      { a: randInt(rng, 5, 36) * 5, b: randInt(rng, 2, 18) * 5, u: L.m },
      { a: randInt(rng, 12, 99), b: randInt(rng, 11, 60), u: L.m },
      { a: randInt(rng, 5, 30), b: randInt(rng, 2, 15), u: L.km },
      { a: randInt(rng, 11, 50) * 10, b: randInt(rng, 5, 30) * 10, u: L.m },
    ]);
    if (v.a === v.b) v.a += v.u === L.km ? 1 : 5;
    return {
      steps: [withWorked({ ...step(
        "Berechne den Umfang des Rechtecks.",
        [rectSketch(v.a, v.b, fl(v.a, v.u), fl(v.b, v.u)), text("u = ", num(2 * (v.a + v.b), { unit: v.u.sym, mistakes: perimMistakes(v.a, v.b) }))],
        `Addiere ${fl(v.a, v.u)} und ${fl(v.b, v.u)}. Warum danach verdoppeln?`,
        `u = (${fmt(v.a)} + ${fmt(v.b)}) · 2 = ${fl(2 * (v.a + v.b), v.u)}`,
      ), hintRetry: `Addiere zuerst ${fl(v.a, v.u)} + ${fl(v.b, v.u)} = ${fl(v.a + v.b, v.u)}. Verdopple dann die Summe.` }, [
        wl("Länge und Breite addieren", "Länge und Breite zusammen sind der halbe Rand.", `${fl(v.a, v.u)} + ${fl(v.b, v.u)} = ${fl(v.a + v.b, v.u)}`),
        wl("Verdoppeln", "Jede Seite kommt zweimal vor.", `${fl(v.a + v.b, v.u)} · 2 = ${fl(2 * (v.a + v.b), v.u)}`),
      ])],
    };
  }
  // Stufe 3: Kommazahlen oder verschiedene Einheiten (intern mm)
  if (chance(rng, 0.5)) {
    const u = pick(rng, [L.cm, L.m]);
    const a = randInt(rng, 11, 60) * u.f / 10 * pick(rng, [1, 1, 1]);
    const b = pick(rng, [randInt(rng, 1, 9) * u.f, randInt(rng, 11, 40) * u.f / 10, randInt(rng, 101, 400) * u.f / 100]);
    if (a === b || (Number.isInteger(a / u.f) && Number.isInteger(b / u.f))) return umfangRechteck(3, rng);
    const P = 2 * (a + b);
    return {
      steps: [withWorked({ ...step(
        "Berechne den Umfang des Rechtecks.",
        [rectSketch(a, b, lq(a, u), lq(b, u)), text("u = ", num(clean(P / u.f), { unit: u.sym, mistakes: withGuide([mk(clean((a + b) / u.f), "Das ist erst der halbe Umfang."), mk(clean(a * b / u.f / u.f), "Das ist der Flächeninhalt.")], GUIDES.umfangRechteck) }))],
        `Addiere ${lq(a, u)} und ${lq(b, u)}, Komma unter Komma. Nimm die Summe zweimal.`,
        `u = (${lq(a, u)} + ${lq(b, u)}) · 2 = ${lq(a + b, u)} · 2 = ${lq(P, u)}`,
      ), hintRetry: `Addiere zuerst ${lq(a, u)} + ${lq(b, u)} = ${lq(a + b, u)}. Verdopple dann die Summe.` }, [
        wl("Länge und Breite addieren", "Ich addiere schriftlich, Komma unter Komma.", `${lq(a, u)} + ${lq(b, u)} = ${lq(a + b, u)}`),
        wl("Verdoppeln", "Jede Seite kommt zweimal vor, also nehme ich die Summe zweimal.", `${lq(a + b, u)} + ${lq(a + b, u)} = ${lq(P, u)}`),
      ])],
    };
  }
  const v = pick(rng, [
    { big: L.m, small: L.cm, a: randInt(rng, 2, 9), b: randInt(rng, 2, 9) * 10 },
    { big: L.km, small: L.m, a: randInt(rng, 1, 5), b: randInt(rng, 2, 9) * 100 },
    { big: L.dm, small: L.cm, a: randInt(rng, 2, 9), b: randInt(rng, 3, 9) },
    { big: L.m, small: L.dm, a: randInt(rng, 2, 9), b: randInt(rng, 3, 9) },
  ]);
  const aS = v.a * (v.big.f / v.small.f);
  return {
    steps: [withWorked({ ...step(
      `Ein Rechteck ist ${fl(v.a, v.big)} lang und ${fl(v.b, v.small)} breit. Berechne den Umfang in ${v.small.sym}.`,
      [rectSketch(aS, v.b, fl(v.a, v.big), fl(v.b, v.small)), text("u = ", num(2 * (aS + v.b), { unit: v.small.sym, mistakes: [mk(2 * (v.a + v.b), "Rechne zuerst beide Seiten in dieselbe Einheit um."), ...perimMistakes(aS, v.b)] }))],
      `Rechne zuerst ${fl(v.a, v.big)} in ${v.small.sym} um.`,
      `${fl(v.a, v.big)} = ${fl(aS, v.small)}; u = (${fmt(aS)} + ${v.b}) · 2 = ${fl(2 * (aS + v.b), v.small)}`,
    ), hintRetry: `Rechne zuerst ${fl(v.a, v.big)} in ${v.small.sym} um: ${fl(aS, v.small)}. Addiere dann die zweite Seite.` }, [
      lenWorked(v.a, v.big, v.small, `Länge in ${v.small.sym}`),
      wl("Umfang", "Länge und Breite stehen jetzt in derselben Einheit. Ich addiere sie und verdopple.", `(${fl(aS, v.small)} + ${fl(v.b, v.small)}) · 2 = ${fl(2 * (aS + v.b), v.small)}`),
    ])],
  };
}

// ---------------------------------------------------------------------------
// umfang-quadrat

const squarePerimMistakes = (a: number): Mistake[] => withGuide([
  mk(a * a, "Das ist der Flächeninhalt. Für den Umfang: 4 · a."),
  mk(2 * a, "Das Quadrat hat vier gleich lange Seiten, nicht zwei."),
  mk(3 * a, "Eine Seite fehlt noch – das Quadrat hat vier Seiten."),
], GUIDES.umfangQuadrat);

function umfangQuadrat(level: Level, rng: Rng): Draft {
  const u = pick(rng, [L.cm, L.m, L.mm, L.km, L.dm]);
  let aMm: number;
  if (level === 1) aMm = randInt(rng, 2, 12) * u.f;
  else if (level === 2) aMm = pick(rng, [randInt(rng, 13, 99), randInt(rng, 11, 60) * 5, randInt(rng, 101, 250)]) * u.f;
  else {
    const uu = pick(rng, [L.cm, L.m, L.km]);
    aMm = pick(rng, [randInt(rng, 11, 99) * uu.f / 10, randInt(rng, 101, 999) * uu.f / 100]);
    if (Number.isInteger(aMm / uu.f)) aMm += uu.f / 10;
    const a = clean(aMm / uu.f);
    return {
      steps: [withWorked({ ...step(
        `Ein Quadrat hat die Seitenlänge ${lq(aMm, uu)}. Berechne den Umfang.`,
        [rectSketch(1, 1, lq(aMm, uu), null), text("u = ", num(clean(4 * aMm / uu.f), { unit: uu.sym, mistakes: squarePerimMistakes(a) }))],
        `Die Seite ist ${lq(aMm, uu)} lang und kommt viermal vor. Addiere sie viermal.`,
        `u = 4 · ${lq(aMm, uu)} = ${lq(4 * aMm, uu)}`,
      ), hintRetry: `${lq(aMm, uu)} + ${lq(aMm, uu)} = ${lq(2 * aMm, uu)}. Addiere dann die Seite noch zweimal.` }, [
        wl("Vier gleiche Seiten", "Beim Quadrat sind alle vier Seiten gleich lang. Ich addiere die Seitenlänge viermal, Komma unter Komma.", `${lq(aMm, uu)} + ${lq(aMm, uu)} + ${lq(aMm, uu)} + ${lq(aMm, uu)} = ${lq(4 * aMm, uu)}`),
      ])],
    };
  }
  const a = aMm / u.f;
  return {
    steps: [withWorked({ ...step(
      "Berechne den Umfang des Quadrats.",
      [rectSketch(1, 1, fl(a, u), null), text("u = ", num(4 * a, { unit: u.sym, mistakes: squarePerimMistakes(a) }))],
      `Jede der vier Seiten ist ${fl(a, u)} lang. Was ergibt das zusammen?`,
      `u = 4 · ${fl(a, u)} = ${fl(4 * a, u)}`,
    ), hintRetry: `${fl(a, u)} + ${fl(a, u)} = ${fl(2 * a, u)}. Addiere dann die Seite noch zweimal.` }, [wl("Vier gleiche Seiten", "Das Quadrat hat vier gleich lange Seiten. Der Umfang ist viermal die Seitenlänge.", `u = 4 · ${fl(a, u)} = ${fl(4 * a, u)}`)])],
  };
}

// ---------------------------------------------------------------------------
// umfang-seite-berechnen

const sideFromPerimMistakes = (u: number, a: number): Mistake[] => withGuide([
  mk(u - a, "Die Seite a kommt zweimal vor: Ziehe 2 · a ab."),
  mk(u - 2 * a, "Das sind die beiden Seiten b zusammen – teile noch durch 2."),
  mk((u - a) / 2, "Die Seite a kommt zweimal vor: Ziehe 2 · a ab und teile dann durch 2."),
  mk(u / 4, "So rechnet man beim Quadrat. Hier ist ein Rechteck gegeben."),
], GUIDES.umfangSeite);

function umfangSeite(level: Level, rng: Rng): Draft {
  const u0 = pick(rng, [L.cm, L.m, L.mm, L.km]);
  if (level === 1) {
    let a = randInt(rng, 2, 12), b = randInt(rng, 1, 9);
    if (a === b) a++;
    const P = 2 * (a + b);
    return {
      steps: [withWorked(step(
        `Ein Rechteck hat den Umfang ${fl(P, u0)}. Die Seite a ist ${fl(a, u0)} lang. Berechne b.`,
        [
          rectSketch(a, b, `a = ${fl(a, u0)}`, "b = ?", `u = ${fl(P, u0)}`),
          text(`2 · ${fl(a, u0)} = `, num(2 * a, { unit: u0.sym, mistakes: [mk(a * a, "2 · a, nicht a · a.")] })),
          text(`${fl(P, u0)} − ${fl(2 * a, u0)} = `, num(P - 2 * a, { unit: u0.sym })),
          text(`b = ${fl(P - 2 * a, u0)} : 2 = `, num(b, { unit: u0.sym, mistakes: sideFromPerimMistakes(P, a) })),
        ],
        `Die Seite a ist ${fl(a, u0)} lang und kommt zweimal vor. Was ziehst du vom Umfang ${fl(P, u0)} ab?`,
        `b = (${P} − 2 · ${a}) : 2 = ${b}`,
      ), [
        wl("Seite a zweimal", "Die Seite a kommt im Umfang zweimal vor.", `2 · ${fl(a, u0)} = ${fl(2 * a, u0)}`),
        wl("Rest für b", "Was vom Umfang übrig bleibt, gehört zu den beiden Seiten b.", `${fl(P, u0)} − ${fl(2 * a, u0)} = ${fl(P - 2 * a, u0)}`),
        wl("Eine Seite b", "Die beiden Seiten b sind gleich lang. Ich teile den Rest durch 2.", `${fl(P - 2 * a, u0)} : 2 = ${fl(b, u0)}`),
      ])],
    };
  }
  if (level === 2) {
    const rows: Inline[][][] = [];
    const expl: string[] = [];
    const lines: WorkedLine[] = [];
    for (const kind of shuffle(rng, ["a", "b", "u"])) {
      let a = randInt(rng, 3, 25), b = randInt(rng, 2, 20);
      if (a === b) a++;
      const P = 2 * (a + b);
      const U = fl(0, u0).split(" ")[1];
      if (kind === "u") { rows.push([[fl(a, u0)], [fl(b, u0)], [num(P, { unit: U, mistakes: perimMistakes(a, b) })]]); expl.push(`u = (${a} + ${b}) · 2 = ${P}`); lines.push(wl("Umfang", "Länge und Breite addieren und verdoppeln.", `(${fl(a, u0)} + ${fl(b, u0)}) · 2 = ${fl(P, u0)}`)); }
      else if (kind === "b") { rows.push([[fl(a, u0)], [num(b, { unit: U, mistakes: sideFromPerimMistakes(P, a) })], [fl(P, u0)]]); expl.push(`b = (${P} − 2 · ${a}) : 2 = ${b}`); lines.push(wl("Seite b", "Vom Umfang ziehe ich zweimal a ab und teile den Rest durch 2.", `${fl(P, u0)} − 2 · ${fl(a, u0)} = ${fl(P - 2 * a, u0)}`, `${fl(P - 2 * a, u0)} : 2 = ${fl(b, u0)}`)); }
      else { rows.push([[num(a, { unit: U, mistakes: sideFromPerimMistakes(P, b) })], [fl(b, u0)], [fl(P, u0)]]); expl.push(`a = (${P} − 2 · ${b}) : 2 = ${a}`); lines.push(wl("Seite a", "Vom Umfang ziehe ich zweimal b ab und teile den Rest durch 2.", `${fl(P, u0)} − 2 · ${fl(b, u0)} = ${fl(P - 2 * b, u0)}`, `${fl(P - 2 * b, u0)} : 2 = ${fl(a, u0)}`)); }
    }
    return {
      steps: [withWorked(step(
        "Ergänze die Tabelle. u ist der Umfang eines Rechtecks mit den Seiten a und b.",
        [table(rows, [["a"], ["b"], ["u"]])],
        "Fehlt eine Seite, ziehe die bekannte Seite zweimal vom Umfang ab. Halbiere den Rest.",
        expl.join(" · "),
      ), lines)],
    };
  }
  if (chance(rng, 0.5)) {
    // Welche Angaben für b sind richtig? (verschiedene Einheiten)
    let a = randInt(rng, 3, 12), b = randInt(rng, 2, 11);
    if (a === b) a++;
    const P = 2 * (a + b);
    const right = [fl(b, L.m), fl(b * 10, L.dm), fl(b * 100, L.cm)];
    const wrong = [fl(P - a, L.m), fl(P - 2 * a, L.m), fl(b, L.cm), fl(b * 10, L.cm), fl((P - a) / 2, L.m)].filter((w) => !right.includes(w));
    const shownRight = sample(rng, right, randInt(rng, 2, 3));
    const shownWrong = sample(rng, [...new Set(wrong)], 5 - shownRight.length);
    return {
      steps: [withWorked({ ...step(
        `Ein Rechteck ist ${fl(a, L.m)} lang und hat einen Umfang von ${fl(P, L.m)}. Die Klasse hat die Breite b berechnet. Welche Ergebnisse sind richtig? Wähle alle aus.`,
        [multiChoice(rng, shownRight.map((r) => `b = ${r}`), shownWrong.map((w) => `b = ${w}`))],
        `Ziehe zweimal ${fl(a, L.m)} von ${fl(P, L.m)} ab und halbiere den Rest. Rechne b dann in dm und cm um.`,
        `b = (${P} m − 2 · ${a} m) : 2 = ${b} m = ${b * 10} dm = ${b * 100} cm`,
      ), hintRetry: `Ziehe zuerst 2 · ${fl(a, L.m)} = ${fl(2 * a, L.m)} von ${fl(P, L.m)} ab. Halbiere dann den Rest.` }, [
        wl("Breite berechnen", "Ich rechne die Breite selbst aus: vom Umfang zweimal a abziehen, den Rest durch 2.", `${P} m − 2 · ${a} m = ${P - 2 * a} m`, `${P - 2 * a} m : 2 = ${b} m`),
        wl("Andere Einheiten", "Dieselbe Länge kann in verschiedenen Einheiten stehen: 1 m = 10 dm = 100 cm.", `${b} m = ${b * 10} dm = ${b * 100} cm`),
        wl("Richtige Angaben", "Diese Angaben sind gleich lang wie meine Breite.", ...shownRight.map((r) => `b = ${r}`)),
      ])],
    };
  }
  // Rechteck mit gleichem Umfang wie ein Quadrat
  for (let attempt = 0; attempt < 100; attempt++) {
    const s = randInt(rng, 3, 15);
    const P = 4 * s;
    const b = randInt(rng, 1, 2 * s - 1);
    const a = P / 2 - b;
    if (a === b || a <= 0) continue;
    return {
      steps: [withWorked(step(
        `Ein Quadrat hat die Seitenlänge ${fl(s, u0)}. Ein Rechteck ist ${fl(b, u0)} breit und hat den gleichen Umfang. Wie lang ist das Rechteck?`,
        [text("Umfang des Quadrats: ", num(P, { unit: u0.sym, mistakes: squarePerimMistakes(s) })), text("Länge des Rechtecks: ", num(a, { unit: u0.sym, mistakes: sideFromPerimMistakes(P, b) }))],
        "Berechne zuerst den Umfang des Quadrats. Dann: Was bleibt nach 2 · Breite für die beiden Längen?",
        `u = 4 · ${s} = ${P}; a = (${P} − 2 · ${b}) : 2 = ${a}`,
      ), [
        wl("Umfang des Quadrats", "Das Quadrat hat vier gleich lange Seiten.", `4 · ${fl(s, u0)} = ${fl(P, u0)}`),
        wl("Länge des Rechtecks", "Das Rechteck hat denselben Umfang. Ich ziehe zweimal die Breite ab und teile den Rest durch 2.", `${fl(P, u0)} − 2 · ${fl(b, u0)} = ${fl(P - 2 * b, u0)}`, `${fl(P - 2 * b, u0)} : 2 = ${fl(a, u0)}`),
      ])],
    };
  }
  return umfangSeite(1, rng);
}

// ---------------------------------------------------------------------------
// umfang-gleicher-umfang

function gleicherUmfang(level: Level, rng: Rng): Draft {
  const u0 = pick(rng, [L.cm, L.cm, L.m]);
  const U = u0.sym;
  const area = SQUARE[U];
  if (level < 3) {
    const P = level === 1 ? pick(rng, [12, 14, 16, 18, 20, 24]) : pick(rng, [16, 18, 20, 22, 24, 26, 28, 30, 32]);
    const half = P / 2;
    const as = sample(rng, Array.from({ length: half - 1 }, (_, i) => i + 1).filter((x) => x >= half - x), 3).sort((x, y) => y - x);
    if (as.length < 3) return gleicherUmfang(level, rng);
    const rows = as.map((a): Inline[][] => {
      const b = half - a;
      const cells: Inline[][] = [[fl(a, u0)], [num(b, { unit: U, mistakes: withGuide([mk(P - a, "Die Länge kommt zweimal vor – ziehe 2 · a ab und teile durch 2."), mk(P - 2 * a, "Das sind beide Breiten zusammen. Teile noch durch 2.")], GUIDES.umfangSeite) })]];
      if (level === 2) cells.push([num(a * b, { unit: area.sym, mistakes: withGuide([mk(P, "Das ist der Umfang. Gesucht: Länge mal Breite.")], GUIDES.flaeche) })]);
      return cells;
    });
    return {
      steps: [withWorked({ ...step(
        `Alle Rechtecke haben den Umfang ${fl(P, u0)}. Ergänze die Tabelle.`,
        [table(rows, level === 1 ? [["Länge a"], ["Breite b"]] : [["Länge a"], ["Breite b"], ["Flächeninhalt A"]])],
        `Der Umfang ist ${fl(P, u0)}. Welche Länge und Breite ergeben zusammen seinen halben Umfang?`,
        as.map((a) => `${a} + ${half - a} = ${half}` + (level === 2 ? ` → A = ${a * (half - a)} ${area.sym}` : "")).join(" · ") + (level === 2 ? " – gleicher Umfang, aber verschiedene Flächeninhalte!" : ""),
      ), hintRetry: `Der halbe Umfang ist ${fl(half, u0)}. Ziehe dann die erste Länge davon ab.` }, [
        wl("Halber Umfang", "Länge und Breite kommen je zweimal vor. Zusammen sind sie also der halbe Umfang.", `${fl(P, u0)} : 2 = ${fl(half, u0)}`),
        wl("Breite", "Die Breite ist der halbe Umfang minus die Länge.", ...as.map((a) => `${fl(half, u0)} − ${fl(a, u0)} = ${fl(half - a, u0)}`)),
        ...(level === 2 ? [wl("Flächeninhalt", "Länge mal Breite. Obwohl der Umfang gleich ist, sind die Flächeninhalte verschieden.", ...as.map((a) => `${fl(a, u0)} · ${fl(half - a, u0)} = ${fl(a * (half - a), area)}`))] : []),
      ])],
    };
  }
  // Stufe 3: größter Flächeninhalt bei festem Umfang (Gehege, in m)
  const big = chance(rng, 0.5);
  const s = big ? randInt(rng, 4, 12) * 5 : randInt(rng, 5, 15);
  const P = 4 * s;
  const half = 2 * s;
  const d = big ? 5 : pick(rng, [1, 2]);
  const as = shuffle(rng, [s, s + d, s + 2 * d, s + 3 * d].map((x) => x).filter((x) => x < half));
  const rows = as.map((a): Inline[][] => [[fl(a, L.m)], [fl(half - a, L.m)], [num(a * (half - a), { unit: "m²", mistakes: withGuide([mk(P, "Das ist der Umfang – der ist bei allen gleich.")], GUIDES.flaeche) })]]);
  const opts = as.map((a) => `${fl(a, L.m)} × ${fl(half - a, L.m)}`);
  return {
    steps: [
      withWorked(step(
        `Mit ${fl(P, L.m)} Zaun soll ein rechteckiges Gehege möglichst groß werden. Berechne die Flächeninhalte.`,
        [table(rows, [["Länge a"], ["Breite b"], ["Flächeninhalt A"]])],
        `Setze die Seiten der ersten Zeile, ${fl(as[0], L.m)} und ${fl(half - as[0], L.m)}, in Länge mal Breite ein.`,
        as.map((a) => `${a} · ${half - a} = ${a * (half - a)}`).join(" · "),
      ), [
        wl("Zaun und Fläche", "Der Zaun ist der Umfang und bleibt bei allen Rechtecken gleich lang. Der Flächeninhalt hängt aber von Länge und Breite ab."),
        wl("Flächeninhalte", "Bei jedem Rechteck rechne ich Länge mal Breite.", ...as.map((a) => `${a} m · ${half - a} m = ${a * (half - a)} m²`)),
      ]),
      withWorked(step(
        "Welches Rechteck hat den größten Flächeninhalt?",
        [fixedChoice(opts, [as.indexOf(s)])],
        `Alle Rechtecke haben den Umfang ${fl(P, L.m)}. Vergleiche ihre Flächeninhalte.`,
        `Das Quadrat mit ${fl(s, L.m)} Seitenlänge ist am größten: Je ähnlicher Länge und Breite, desto größer der Flächeninhalt.`,
      ), [
        wl("Vergleichen", "Ich suche in der Tabelle den größten Flächeninhalt."),
        wl("Größten Flächeninhalt finden", "Der größte gehört zum Rechteck, bei dem Länge und Breite gleich sind: dem Quadrat.", `${s} m · ${s} m = ${s * s} m²`),
      ]),
    ],
  };
}

// ---------------------------------------------------------------------------
// umfang-fehler-finden

function umfangFehler(level: Level, rng: Rng): Draft {
  const name = pick(rng, NAMES);
  const u = pick(rng, [L.cm, L.m]);
  const NONE = "Die Rechnung ist richtig.";
  const isRight = quota(rng, 1, 0.4)[0]; // in etwa 40 % der Aufgaben ist die gezeigte Rechnung richtig
  let task: string, shown: string, options: string[], rightOption: string, gapText: string, answer: number, wrongValue: number, why: string, check: string[], guide: Guide, tip: string, hint: string, hintRetry: string, checkHint: string;
  if (level === 1) {
    const a = randInt(rng, 3, 15);
    const variant = isRight ? "richtig" : pick(rng, ["drei", "zwei", "flaeche", "einheit"]);
    task = `Umfang eines Quadrats mit der Seitenlänge ${fl(a, u)}`;
    options = ["Es fehlen Seiten – ein Quadrat hat vier Seiten.", "Es wurde der Flächeninhalt berechnet.", "Die Einheit ist falsch.", NONE];
    rightOption = options[0]; wrongValue = -1; why = ""; shown = "";
    if (variant === "drei") { shown = `u = ${fl(a, u)} + ${fl(a, u)} + ${fl(a, u)} = ${fl(3 * a, u)}`; wrongValue = 3 * a; why = "Eine Seite fehlt: Das Quadrat hat vier Seiten."; }
    else if (variant === "zwei") { shown = `u = ${fl(a, u)} + ${fl(a, u)} = ${fl(2 * a, u)}`; wrongValue = 2 * a; why = "Zwei Seiten fehlen: Das Quadrat hat vier Seiten."; }
    else if (variant === "flaeche") { shown = `u = ${fl(a, u)} · ${fl(a, u)} = ${fl(a * a, SQUARE[u.sym])}`; wrongValue = a * a; rightOption = options[1]; why = "Hier wurde Seite mal Seite gerechnet. Das ist der Flächeninhalt, nicht der Umfang."; }
    else if (variant === "einheit") { shown = `u = 4 · ${fl(a, u)} = ${fmt(4 * a)} ${SQUARE[u.sym].sym}`; rightOption = options[2]; why = `Der Umfang ist eine Länge. Das Ergebnis muss in ${u.sym} stehen, nicht in ${SQUARE[u.sym].sym}.`; }
    else { shown = `u = 4 · ${fl(a, u)} = ${fl(4 * a, u)}`; rightOption = NONE; why = NONE; }
    gapText = "u = "; answer = 4 * a;
    check = [`u = 4 · ${fl(a, u)} = ${fl(4 * a, u)}`];
    guide = GUIDES.umfangQuadrat; tip = "Beim Quadrat sind alle vier Seiten gleich lang: u = 4 · a. Achte auch auf die Einheit.";
    hint = `Setze ${fl(a, u)} viermal aneinander: Wie lang ist der Rand?`;
    hintRetry = `Schreibe ${fl(a, u)} + ${fl(a, u)} + ${fl(a, u)} + ${fl(a, u)} auf.`;
    checkHint = variant === "flaeche" ? `Die gezeigte Zahl hat die Einheit ${SQUARE[u.sym].sym}. Welche Einheit hat ${fl(a, u)}?`
      : variant === "einheit" ? `Ist 4 · ${fl(a, u)} eine Länge oder eine Fläche?`
      : variant === "richtig" ? `Rechne 4 · ${fl(a, u)} und vergleiche mit der gezeigten Zahl.`
      : `Zähle, wie oft ${fl(a, u)} in der gezeigten Rechnung steht.`;
  } else if (level === 2) {
    let a = randInt(rng, 3, 12), b = randInt(rng, 2, 9);
    if (a === b) a++;
    task = `Umfang eines Rechtecks mit a = ${fl(a, u)} und b = ${fl(b, u)}`;
    const variant = isRight ? "richtig" : pick(rng, ["klammer", "zwei", "flaeche"]);
    check = [`u = (${fl(a, u)} + ${fl(b, u)}) · 2 = ${fl(2 * (a + b), u)}`];
    wrongValue = -1; why = ""; shown = ""; gapText = "richtig: u = "; answer = 2 * (a + b);
    const zwei = ["Die Klammer fehlt.", "Die Breite wurde nur einmal gezählt.", "Es wurde der Flächeninhalt berechnet.", NONE];
    if (variant === "klammer") {
      shown = `u = ${fl(a, u)} + ${fl(b, u)} · 2 = ${fl(2 * (a + b), u)}`;
      why = `Es fehlt die Klammer: Punkt vor Strich! ${fl(a, u)} + ${fl(b, u)} · 2 wäre ${fl(a + 2 * b, u)}. Richtig: (${fl(a, u)} + ${fl(b, u)}) · 2.`;
      options = ["Die Klammer fehlt: So ergibt der Term nach „Punkt vor Strich“ etwas anderes.", "Es fehlt eine Seite.", "Es wurde der Flächeninhalt berechnet.", NONE];
      rightOption = options[0];
      gapText = `Welchen Wert hat ${name}s Term wirklich? ${fl(a, u)} + ${fl(b, u)} · 2 = `;
      answer = a + 2 * b; wrongValue = 2 * (a + b);
      check = [`${fl(b, u)} · 2 = ${fl(2 * b, u)}`, `${fl(a, u)} + ${fl(2 * b, u)} = ${fl(a + 2 * b, u)}`];
    } else if (variant === "zwei") {
      shown = `u = 2 · ${fl(a, u)} + ${fl(b, u)} = ${fl(2 * a + b, u)}`;
      why = `Die Breite kommt auch zweimal vor: u = 2 · ${fl(a, u)} + 2 · ${fl(b, u)}.`;
      options = zwei; rightOption = zwei[1]; wrongValue = 2 * a + b;
    } else if (variant === "flaeche") {
      shown = `u = ${fl(a, u)} · ${fl(b, u)} = ${fl(a * b, SQUARE[u.sym])}`;
      why = "Hier wurde Länge mal Breite gerechnet. Das ist der Flächeninhalt, nicht der Umfang.";
      options = zwei; rightOption = zwei[2]; wrongValue = a * b;
    } else {
      shown = `u = (${fl(a, u)} + ${fl(b, u)}) · 2 = ${fl(2 * (a + b), u)}`;
      why = NONE; options = zwei; rightOption = NONE;
    }
    guide = variant === "klammer" ? PUNKT_VOR_STRICH : GUIDES.umfangRechteck;
    tip = variant === "klammer" ? "Punkt vor Strich: Zuerst wird multipliziert." : "u = (a + b) · 2, jede Seite kommt zweimal vor.";
    hint = variant === "klammer"
      ? `Nimm zuerst ${fl(b, u)} mal 2 und zähle dann ${fl(a, u)} dazu.`
      : `Addiere alle vier Seiten: ${fl(a, u)} zweimal, ${fl(b, u)} zweimal.`;
    hintRetry = variant === "klammer"
      ? `Zuerst ${fl(b, u)} · 2 = ${fl(2 * b, u)}.`
      : variant === "richtig"
      ? `Addiere zuerst ${fl(a, u)} + ${fl(b, u)} = ${fl(a + b, u)}.`
      : `${fl(a, u)} + ${fl(a, u)} = ${fl(2 * a, u)}.`;
    checkHint = variant === "klammer" ? `Was wird in ${fl(a, u)} + ${fl(b, u)} · 2 zuerst gerechnet?`
      : variant === "zwei" ? `Wie oft stehen ${fl(a, u)} und ${fl(b, u)} in der gezeigten Rechnung?`
      : variant === "flaeche" ? `Ist ${fl(a, u)} · ${fl(b, u)} der Rand oder die Fläche?`
      : `Vergleiche (${a} + ${b}) · 2 ${u.sym} mit der gezeigten Zahl.`;
  } else {
    let a = randInt(rng, 3, 12), b = randInt(rng, 2, 9);
    if (a === b) a++;
    const P = 2 * (a + b);
    task = `Seite b eines Rechtecks mit a = ${fl(a, u)} und u = ${fl(P, u)}`;
    const variant = isRight ? "richtig" : pick(rng, ["minus", "halb", "quadrat"]);
    options = ["Die Seite a kommt zweimal im Umfang vor – es muss 2 · a abgezogen werden.", "Das Rechteck wurde wie ein Quadrat behandelt.", "Es wurde der Flächeninhalt verwendet.", NONE];
    wrongValue = -1; shown = ""; why = ""; rightOption = options[0];
    if (variant === "minus") { shown = `b = ${fl(P, u)} − ${fl(a, u)} = ${fl(P - a, u)}`; wrongValue = P - a; why = "Richtig ist b = (u − 2 · a) : 2."; }
    else if (variant === "halb") { shown = `b = (${fl(P, u)} − ${fl(a, u)}) : 2 = ${lq(clean((P - a) / 2) * u.f, u)}`; wrongValue = (P - a) / 2; why = "Richtig ist b = (u − 2 · a) : 2."; }
    else if (variant === "quadrat") { shown = `b = ${fl(P, u)} : 4 = ${lq(clean(P / 4) * u.f, u)}`; wrongValue = P / 4; rightOption = options[1]; why = "u : 4 gilt nur beim Quadrat. Beim Rechteck: b = (u − 2 · a) : 2."; }
    else { shown = `b = (${fl(P, u)} − 2 · ${fl(a, u)}) : 2 = ${fl(b, u)}`; rightOption = NONE; why = NONE; }
    gapText = "richtig: b = "; answer = b;
    check = [`2 · ${fl(a, u)} = ${fl(2 * a, u)}`, `${fl(P, u)} − ${fl(2 * a, u)} = ${fl(P - 2 * a, u)}`, `${fl(P - 2 * a, u)} : 2 = ${fl(b, u)}`];
    guide = GUIDES.umfangSeite; tip = "b = (u − 2 · a) : 2: Ziehe zuerst zweimal a vom Umfang ab.";
    hint = `Nimm ${fl(P, u)}, ziehe ${fl(a, u)} zweimal ab und halbiere den Rest.`;
    hintRetry = `Schreibe ${fl(a, u)} + ${fl(a, u)} auf.`;
    checkHint = variant === "quadrat" ? `Teile ${fl(P, u)} in vier gleiche Teile und vergleiche mit ${fl(a, u)}.`
      : variant === "richtig" ? `Ziehe zweimal ${fl(a, u)} von ${fl(P, u)} ab, dann halbieren.`
      : `Prüfe, ob ${fl(a, u)} in der gezeigten Rechnung zweimal vorkommt.`;
  }
  const { node, showFix } = diagnosisChoice(rng, options, rightOption, NONE, guide);
  const q2 = level === 2 && gapText.startsWith("Welchen");
  return {
    intro: [text(`Aufgabe: ${task}.`), text(`${name}s Lösung: `, { bold: shown })],
    steps: [
      withWorked(step(`Prüfe ${name}s Rechnung. Ist sie richtig? Wenn nicht: Was ist der Fehler?`, [node], checkHint, why), [
        wl("Selbst nachrechnen", `Ich rechne die Aufgabe selbst und vergleiche jeden Schritt mit ${name}s Rechnung.`, ...check),
        wl("Prüfergebnis", why === NONE ? "Jeder Schritt stimmt, die Rechnung ist richtig." : why),
      ]),
      withWorked({
        ...step(
          q2 ? "Rechne den Term so aus, wie er dasteht." : "Gib das richtige Ergebnis an.",
          [text(gapText, num(answer, { unit: u.sym, mistakes: wrongValue >= 0 ? withGuide([mk(wrongValue, q2 ? "Das ist von links nach rechts gerechnet. Bei „Punkt vor Strich“ wird zuerst das Produkt berechnet, dann addiert." : `Das ist ${name}s Ergebnis.`)], guide) : [] }))],
          hint,
          why,
        ),
        hintRetry,
        showIf: { step: 0, equals: showFix },
      }, [
        wl("Rechenweg", q2 ? "Der Term steht ohne Klammer da. Ich rechne ihn genau so aus, wie er dasteht." : tip),
        wl(q2 ? "Term ausrechnen" : "Richtig rechnen", q2 ? "Punkt vor Strich: Erst das Produkt, dann die Summe." : why === NONE ? "Ich rechne nach: Das Ergebnis stimmt mit der gezeigten Rechnung überein." : "Mit dem richtigen Rechenweg rechne ich die Aufgabe noch einmal durch.", ...check),
      ]),
    ],
  };
}

// ---------------------------------------------------------------------------
// umfang-flaeche-kombiniert

function umfangFlaeche(level: Level, rng: Rng): Draft {
  const u = pick(rng, [L.cm, L.m, L.mm, L.km]);
  const area = SQUARE[u.sym];
  let a = randInt(rng, 3, 16), b = randInt(rng, 2, 12);
  if (a === b) a++;
  if (level === 1) {
    return {
      steps: [withWorked({ ...step(
        `Ein Rechteck ist ${fl(a, u)} lang und ${fl(b, u)} breit. Berechne Umfang und Flächeninhalt.`,
        [rectSketch(a, b, fl(a, u), fl(b, u)), text("u = ", num(2 * (a + b), { unit: u.sym, mistakes: perimMistakes(a, b) })), text("A = ", num(a * b, { unit: area.sym, mistakes: areaMistakes(a, b) }))],
        `Für den Umfang: Welche Seiten kommen je zweimal vor? Für die Fläche: Welche Rechnung gehört zu ${fl(a, u)} und ${fl(b, u)}?`,
        `u = (${a} + ${b}) · 2 = ${fl(2 * (a + b), u)}; A = ${a} · ${b} = ${fl(a * b, area)}`,
      ), hintRetry: `Addiere zuerst ${fl(a, u)} + ${fl(b, u)} = ${fl(a + b, u)}. Nimm die Summe zweimal für u, dann A = ${fl(a, u)} · ${fl(b, u)}.` }, [
        wl("Umfang", "Der Umfang ist die Länge des Randes. Länge und Breite kommen je zweimal vor.", `u = (${fl(a, u)} + ${fl(b, u)}) · 2 = ${fl(2 * (a + b), u)}`),
        wl("Flächeninhalt", "Der Flächeninhalt ist die bedeckte Fläche: Länge mal Breite.", `A = ${fl(a, u)} · ${fl(b, u)} = ${fl(a * b, area)}`),
      ])],
    };
  }
  if (level === 2) {
    const P = 2 * (a + b);
    return {
      steps: [withWorked({ ...step(
        `Ein Rechteck hat den Umfang ${fl(P, u)}. Eine Seite ist ${fl(a, u)} lang. Berechne die andere Seite und den Flächeninhalt.`,
        [text("andere Seite: ", num(b, { unit: u.sym, mistakes: sideFromPerimMistakes(P, a) })), text("A = ", num(a * b, { unit: area.sym, mistakes: withGuide([mk(P * a, "Für den Flächeninhalt brauchst du beide Seiten, nicht den Umfang.")], GUIDES.flaeche) }))],
        `Ziehe zweimal ${fl(a, u)} von ${fl(P, u)} ab und halbiere den Rest. Dann Länge mal Breite.`,
        `b = (${P} − 2 · ${a}) : 2 = ${b}; A = ${a} · ${b} = ${fl(a * b, area)}`,
      ), hintRetry: `Von ${fl(P, u)} bleiben nach zweimal ${fl(a, u)} noch ${fl(P - 2 * a, u)}. Halbiere den Rest, dann Länge mal Breite.` }, [
        wl("Andere Seite", "Im Umfang kommt die bekannte Seite zweimal vor. Ich ziehe sie zweimal ab und teile den Rest durch 2.", `${fl(P, u)} − 2 · ${fl(a, u)} = ${fl(P - 2 * a, u)}`, `${fl(P - 2 * a, u)} : 2 = ${fl(b, u)}`),
        wl("Flächeninhalt", "Jetzt kenne ich beide Seiten: Länge mal Breite.", `A = ${fl(a, u)} · ${fl(b, u)} = ${fl(a * b, area)}`),
      ])],
    };
  }
  if (chance(rng, 0.5)) {
    const A = a * b;
    return {
      steps: [withWorked(step(
        `Ein Rechteck hat den Flächeninhalt ${fl(A, area)}. Eine Seite ist ${fl(a, u)} lang. Berechne die andere Seite und den Umfang.`,
        [text("andere Seite: ", num(b, { unit: u.sym, mistakes: withGuide([mk(A - a, "Umkehraufgabe zu Länge mal Breite: dividieren.")], GUIDES.seite) })), text("u = ", num(2 * (a + b), { unit: u.sym, mistakes: perimMistakes(a, b) }))],
        `Teile ${fl(A, area)} durch ${fl(a, u)}. Mit der neuen Seite rechnest du den Umfang.`,
        `b = ${A} : ${a} = ${b}; u = (${a} + ${b}) · 2 = ${fl(2 * (a + b), u)}`,
      ), [
        wl("Andere Seite", "Aus A = a · b folgt: andere Seite = A : bekannte Seite.", `${fl(A, area)} : ${fl(a, u)} = ${fl(b, u)}`),
        wl("Umfang", "Jetzt kenne ich beide Seiten: Länge und Breite addieren und verdoppeln.", `u = (${fl(a, u)} + ${fl(b, u)}) · 2 = ${fl(2 * (a + b), u)}`),
      ])],
    };
  }
  const s = randInt(rng, 3, 15);
  return {
    steps: [withWorked(step(
      `Ein Quadrat hat den Umfang ${fl(4 * s, u)}. Berechne die Seitenlänge und den Flächeninhalt.`,
      [text("a = ", num(s, { unit: u.sym, mistakes: withGuide([mk(2 * s, "Das Quadrat hat vier gleich lange Seiten: teile durch 4."), mk(4 * s - 4, "Nicht subtrahieren – teile durch 4.")], { tag: "Seite aus dem Umfang", rule: "Beim Quadrat ist u = 4 · a, also ist a = u : 4.", next: "Teile den Umfang durch 4.", kind: "umfang" }) })), text("A = ", num(s * s, { unit: area.sym, mistakes: withGuide([mk(16 * s * s, "Nimm die Seitenlänge, nicht den Umfang."), mk(4 * s, "Das ist der Umfang.")], GUIDES.flaecheQuadrat) }))],
      `Teile ${fl(4 * s, u)} durch 4. Dann Seite mal Seite.`,
      `a = ${4 * s} : 4 = ${s}; A = ${s} · ${s} = ${fl(s * s, area)}`,
    ), [
      wl("Seitenlänge", "Ein Quadrat hat vier gleich lange Seiten. Ich teile den Umfang durch 4.", `${fl(4 * s, u)} : 4 = ${fl(s, u)}`),
      wl("Flächeninhalt", "Seite mal Seite.", `A = ${fl(s, u)} · ${fl(s, u)} = ${fl(s * s, area)}`),
    ])],
  };
}

// ---------------------------------------------------------------------------
// umfang-sachaufgaben

const FENCE_CTX: { ctx: string; text: (a: string, b: string) => string; ask: string; u: Unit; a: [number, number]; b: [number, number]; k?: number }[] = [
  { ctx: "Beet", text: (a, b) => `Ein rechteckiges Beet ist ${a} lang und ${b} breit. Es bekommt einen kleinen Zaun gegen Kaninchen.`, ask: "Wie viel Meter Zaun braucht man?", u: L.m, a: [3, 8], b: [1, 3] },
  { ctx: "Pferdeweide", text: (a, b) => `Eine Pferdeweide ist ${a} lang und ${b} breit. Sie wird mit Elektroband eingezäunt.`, ask: "Wie viel Meter Band braucht man für eine Runde?", u: L.m, a: [6, 15], b: [3, 10], k: 10 },
  { ctx: "Sandkasten", text: (a, b) => `Ein Sandkasten ist ${a} lang und ${b} breit. Ringsherum kommt ein Holzbalken als Rand.`, ask: "Wie lang muss der Balken insgesamt sein?", u: L.m, a: [2, 5], b: [2, 4] },
  { ctx: "Bilderrahmen", text: (a, b) => `Ein Bild ist ${a} hoch und ${b} breit. Es bekommt eine Rahmenleiste.`, ask: "Wie viel Leiste braucht man?", u: L.cm, a: [3, 8], b: [2, 6], k: 10 },
  { ctx: "Tischdecke", text: (a, b) => `Eine Tischdecke ist ${a} lang und ${b} breit. Ringsherum wird eine Borte angenäht.`, ask: "Wie lang muss die Borte sein?", u: L.cm, a: [12, 20], b: [8, 12], k: 10 },
  { ctx: "Fußballplatz", text: (a, b) => `Ein Kleinfeld ist ${a} lang und ${b} breit. Der Platzwart kreidet die Außenlinie.`, ask: "Wie lang ist die Außenlinie?", u: L.m, a: [8, 12], b: [4, 7], k: 5 },
  { ctx: "Schwimmbad", text: (a, b) => `Ein Planschbecken ist ${a} lang und ${b} breit. Um den Rand kommen Fliesen.`, ask: "Wie lang ist der Rand des Beckens?", u: L.m, a: [6, 12], b: [3, 6] },
  { ctx: "Poster", text: (a, b) => `Ein Poster ist ${a} hoch und ${b} breit. Es wird ringsum mit Klebeband befestigt.`, ask: "Wie viel Klebeband braucht man?", u: L.cm, a: [5, 8], b: [3, 6], k: 10 },
  { ctx: "Schulhof", text: (a, b) => `Auf dem Schulhof wird eine Baustelle von ${a} Länge und ${b} Breite mit Flatterband abgesperrt.`, ask: "Wie viel Meter Flatterband braucht man?", u: L.m, a: [5, 15], b: [3, 8] },
];

/** Name der Randlinie in der Skizze je Gegenstand */
const FENCE_EDGE: Record<string, string> = {
  Beet: "Zaun", Pferdeweide: "Band", Sandkasten: "Balken", Bilderrahmen: "Leiste", Tischdecke: "Borte",
  Fußballplatz: "Außenlinie", Schwimmbad: "Rand", Poster: "Klebeband", Schulhof: "Flatterband",
};
/** Kontexte, in denen die erste Angabe die Höhe ist („… hoch und … breit“) */
const FENCE_UPRIGHT = new Set(["Bilderrahmen", "Poster"]);

/**
 * Sachskizze zur Zaunrunde (Stufe 1): Rechteck maßstäblich mit beiden Seiten beschriftet, der Rand als kräftige Linie
 * (Zaun, Band, Leiste …) – zählt nicht zum Fingerabdruck. Der Umfang selbst steht nicht im Bild.
 */
function fenceSketch(ctx: string, lenA: string, lenB: string): Content {
  const upright = FENCE_UPRIGHT.has(ctx);
  return keyless(rectangle({ fence: "all", fenceLabel: FENCE_EDGE[ctx], wLabel: upright ? lenB : lenA, hLabel: upright ? lenA : lenB, ...(ctx === "Schwimmbad" ? { fill: "water" as const } : {}) }));
}

/** Tipp „einmal rundherum“ passend zum Gegenstand (Zaun, Leiste, Borte …) */
const FENCE_TIP: Record<string, string> = {
  Beet: "Der Zaun geht einmal ganz um das Rechteck herum.",
  Pferdeweide: "Das Band läuft einmal rund um die ganze Weide.",
  Sandkasten: "Der Balken liegt einmal rundherum am Rand.",
  Bilderrahmen: "Die Leiste läuft einmal um das ganze Bild.",
  Tischdecke: "Die Borte wird einmal rundherum an den Rand genäht.",
  Fußballplatz: "Die Linie läuft einmal um das ganze Feld.",
  Schwimmbad: "Die Fliesen liegen einmal rundherum am Beckenrand.",
  Poster: "Das Klebeband läuft einmal um das ganze Poster.",
  Schulhof: "Das Band läuft einmal rund um die Baustelle.",
};

const WALL_CTX: { ctx: string; text: (a: string, b: string, side: string) => string; ask: string; a: [number, number]; b: [number, number] }[] = [
  { ctx: "Kaninchen", text: (a, b, s) => `Ein Kaninchenauslauf soll ${a} lang und ${b} breit werden. Eine ${s} Seite grenzt an die Schuppenwand.`, ask: "Wie viel Meter Zaun braucht man?", a: [3, 6], b: [2, 4] },
  { ctx: "Terrasse", text: (a, b, s) => `Eine Terrasse ist ${a} lang und ${b} breit. Eine ${s} Seite liegt am Haus, die anderen bekommen eine Kante aus Randsteinen.`, ask: "Wie lang ist die Kante?", a: [4, 8], b: [3, 5] },
  { ctx: "Hühner", text: (a, b, s) => `Ein Hühnergehege ist ${a} lang und ${b} breit. Eine ${s} Seite ist die Stallwand.`, ask: "Wie viel Meter Zaun braucht man?", a: [5, 10], b: [3, 6] },
  { ctx: "Beet", text: (a, b, s) => `Ein Beet an der Garage ist ${a} lang und ${b} breit. Eine ${s} Seite grenzt an die Garagenwand.`, ask: "Wie lang wird die Beeteinfassung?", a: [3, 7], b: [1, 2] },
  { ctx: "Hund", text: (a, b, s) => `Ein Hundeauslauf ist ${a} lang und ${b} breit. Eine ${s} Seite grenzt an die Hauswand.`, ask: "Wie viel Meter Zaun braucht man?", a: [6, 12], b: [4, 8] },
  { ctx: "Sandkasten", text: (a, b, s) => `Ein Sandkasten ist ${a} lang und ${b} breit. Eine ${s} Seite grenzt an eine Mauer.`, ask: "Wie viel Meter Holzbalken braucht man für den Rand?", a: [3, 5], b: [2, 3] },
];

const PLAN_PERIM: { ctx: string; what: string; scales: number[] }[] = [
  { ctx: "Park", what: "Entlang des Rands eines Parks soll eine Hecke gepflanzt werden.", scales: [10, 20, 50] },
  { ctx: "Schulgelände", what: "Um das Schulgelände wird ein neuer Zaun gebaut.", scales: [10, 20] },
  { ctx: "Garten", what: "Um einen Garten soll ein Zaun gebaut werden.", scales: [2, 5] },
  { ctx: "Sportplatz", what: "Um einen Sportplatz wird eine Laufbahn am Rand angelegt.", scales: [10, 20] },
  { ctx: "Campingplatz", what: "Ein Campingplatz an der Nordsee bekommt einen Zaun.", scales: [10, 20, 50] },
  { ctx: "Pferdekoppel", what: "Eine Pferdekoppel wird eingezäunt.", scales: [5, 10] },
];

function umfangSachaufgaben(level: Level, rng: Rng): Draft {
  if (level === 1) {
    const c = pick(rng, FENCE_CTX);
    let a = randInt(rng, c.a[0], c.a[1]), b = randInt(rng, c.b[0], c.b[1]);
    if (a === b) a++;
    a *= c.k ?? 1; b *= c.k ?? 1;
    return {
      context: c.ctx,
      intro: [text(c.text(fl(a, c.u), fl(b, c.u)))],
      steps: [withWorked({ ...step(c.ask, [fenceSketch(c.ctx, fl(a, c.u), fl(b, c.u)), text("u = ", num(2 * (a + b), { unit: c.u.sym, mistakes: perimMistakes(a, b) }))], `${FENCE_TIP[c.ctx] ?? "Es geht einmal ganz um das Rechteck herum."} ${fl(a, c.u)} und ${fl(b, c.u)} kommen je zweimal vor.`, `u = (${a} + ${b}) · 2 = ${fl(2 * (a + b), c.u)}`),
        hintRetry: `Addiere zuerst ${fl(a, c.u)} + ${fl(b, c.u)} = ${fl(a + b, c.u)}. Nimm die Summe dann zweimal.` }, [wl("Rand rundherum", "Gesucht ist die Länge des ganzen Randes: Länge und Breite kommen je zweimal vor.", `u = (${fl(a, c.u)} + ${fl(b, c.u)}) · 2 = ${fl(2 * (a + b), c.u)}`)])],
    };
  }
  if (level === 2) {
    const c = pick(rng, WALL_CTX);
    let a = randInt(rng, c.a[0], c.a[1]), b = randInt(rng, c.b[0], c.b[1]);
    if (a === b) a++;
    const longWall = chance(rng, 0.5);
    const need = 2 * (a + b) - (longWall ? a : b);
    return {
      context: c.ctx,
      intro: [text(c.text(fl(a, L.m), fl(b, L.m), longWall ? "lange" : "kurze"))],
      steps: [withWorked({ ...step(
        c.ask,
        [rectSketch(a, b, longWall ? `${fl(a, L.m)} (Wand)` : fl(a, L.m), longWall ? fl(b, L.m) : `${fl(b, L.m)} (Wand)`), text("Länge: ", num(need, { unit: "m", mistakes: [mk(2 * (a + b), "An der Wand braucht man keinen Zaun."), mk(2 * (a + b) - (longWall ? b : a), `Die ${longWall ? "lange" : "kurze"} Seite liegt an der Wand, nicht die ${longWall ? "kurze" : "lange"}.`), mk(a * b, "Das ist der Flächeninhalt.")] }))],
        `Die ${longWall ? "lange" : "kurze"} Seite (${fl(longWall ? a : b, L.m)}) liegt an der Wand. Zähle die übrigen drei Seiten.`,
        `u = (${a} + ${b}) · 2 = ${2 * (a + b)} m, ohne die Wandseite: ${2 * (a + b)} m − ${longWall ? a : b} m = ${need} m`,
      ), hintRetry: `Rechne zuerst den ganzen Umfang: (${fl(a, L.m)} + ${fl(b, L.m)}) · 2 = ${fl(2 * (a + b), L.m)}. Ziehe dann die Wandseite ab.` }, [
        wl("Ganzer Umfang", "Zuerst berechne ich den Umfang des ganzen Rechtecks.", `(${a} m + ${b} m) · 2 = ${2 * (a + b)} m`),
        wl("Wandseite abziehen", `An der ${longWall ? "langen" : "kurzen"} Seite steht die Wand. Dort braucht man nichts.`, `${2 * (a + b)} m − ${longWall ? a : b} m = ${need} m`),
      ])],
    };
  }
  // Stufe 3: Umfang aus einem Plan mit Maßstab
  const c = pick(rng, PLAN_PERIM);
  const s = pick(rng, c.scales);
  const comp = chance(rng, 0.5) ? compShape(rng, "L", [4, 7], [3, 5]) : (() => { const W = randInt(rng, 4, 8), H = randInt(rng, 3, 5); return makeComp(W, H, [])!; })();
  const lens = sideLens(comp);
  const perimCm = perimeterOf(comp);
  const real = perimCm * s;
  return {
    context: c.ctx,
    intro: [text(`${c.what} Im Plan entspricht 1 cm in Wirklichkeit ${fl(s, L.m)}.`)],
    steps: [withWorked(step(
      "Wie lang ist der Rand in Wirklichkeit?",
      [
        compFigure(comp, lens.map((l) => fl(l, L.cm))),
        text("Umfang im Plan: ", num(perimCm, { unit: "cm", mistakes: [mk(comp.area, "Das ist der Flächeninhalt im Plan.")] })),
        text("in Wirklichkeit: ", num(real, { unit: "m", mistakes: [mk(perimCm, `Rechne noch mit dem Maßstab um: 1 cm ≙ ${s} m.`), mk(perimCm * s * s, "Beim Umfang wird nur einmal mit dem Maßstab multipliziert.")] })),
      ],
      `Der Umfang im Plan ist die Summe der ${lens.length} Randseiten. Jeder Zentimeter steht für ${fl(s, L.m)}.`,
      `u im Plan = ${lens.join(" + ")} = ${perimCm} cm; in Wirklichkeit ${perimCm} · ${s} m = ${fl(real, L.m)}`,
    ), [
      wl("Umfang im Plan", "Ich addiere alle Seiten im Plan.", `${lens.map((l) => `${l} cm`).join(" + ")} = ${perimCm} cm`),
      wl("In Wirklichkeit", `Jeder Zentimeter im Plan steht für ${fl(s, L.m)}. Beim Umfang rechne ich nur einmal mit dem Maßstab.`, `${perimCm} · ${fl(s, L.m)} = ${fl(real, L.m)}`),
    ])],
  };
}

// ===========================================================================
// Streifzug: Modellieren

const MAP_CTX: { ctx: string; what: string; scales: { mm: number; u: Unit }[] }[] = [
  { ctx: "Stadtpark Hannover", what: "eine Karte vom Stadtpark in Hannover", scales: [{ mm: 60_000, u: L.m }, { mm: 50_000, u: L.m }] },
  { ctx: "Steinhuder Meer", what: "eine Karte vom Steinhuder Meer", scales: [{ mm: 2_000_000, u: L.km }, { mm: 1_000_000, u: L.km }] },
  { ctx: "Maschsee", what: "einen Plan vom Maschsee", scales: [{ mm: 100_000, u: L.m }, { mm: 200_000, u: L.m }] },
  { ctx: "Norderney", what: "eine Karte der Insel Norderney", scales: [{ mm: 1_000_000, u: L.km }, { mm: 500_000, u: L.m }] },
  { ctx: "Harz", what: "eine Wanderkarte vom Harz", scales: [{ mm: 250_000, u: L.m }, { mm: 500_000, u: L.m }] },
  { ctx: "Lüneburger Heide", what: "eine Radkarte der Lüneburger Heide", scales: [{ mm: 1_000_000, u: L.km }, { mm: 2_000_000, u: L.km }] },
  { ctx: "Schulgelände", what: "einen Plan vom Schulgelände", scales: [{ mm: 10_000, u: L.m }, { mm: 20_000, u: L.m }] },
  { ctx: "Zoo", what: "einen Plan vom Zoo", scales: [{ mm: 20_000, u: L.m }, { mm: 40_000, u: L.m }] },
];

function modellMassstab(level: Level, rng: Rng): Draft {
  let c = pick(rng, MAP_CTX);
  let sc = pick(rng, c.scales);
  // Rückrechnung (Stufe 3) mit „1 cm ≙ 1 km“ wäre trivial (9,6 km → 9,6 cm): anderen Maßstab ziehen
  for (let i = 0; i < 50 && level === 3 && clean(sc.mm / sc.u.f) === 1; i++) { c = pick(rng, MAP_CTX); sc = pick(rng, c.scales); }
  const scaleText = `1 cm auf der Karte ≙ ${lq(sc.mm, sc.u)} in Wirklichkeit`;
  const rows: Inline[][][] = [];
  const expl: string[] = [];
  const lines: WorkedLine[] = [];
  const scaleNum = clean(sc.mm / sc.u.f);
  const used = new Set<number>();
  while (rows.length < 3) {
    const tenth = level === 1 ? randInt(rng, 1, 12) * 10 : randInt(rng, 11, 99);
    if (used.has(tenth) || (level > 1 && tenth % 10 === 0)) continue;
    used.add(tenth);
    const mapMm = tenth; // Kartenlänge in mm
    const realMm = (mapMm / 10) * sc.mm;
    const mapCm = lq(mapMm, L.cm);
    if (level < 3) {
      rows.push([[mapCm], [num(clean(realMm / sc.u.f), { unit: sc.u.sym, mistakes: [mk(clean(mapMm / 10), "Das ist die Länge auf der Karte. Multipliziere mit dem Maßstab."), mk(clean(realMm / sc.u.f / 10), "Prüfe die Kommastelle: Wie viele cm sind es auf der Karte?")] })]]);
    } else {
      rows.push([[lq(realMm, sc.u)], [num(clean(mapMm / 10), { unit: "cm", mistakes: [mk(clean(realMm / sc.u.f * (sc.mm / sc.u.f)), "Rückwärts: dividieren, nicht multiplizieren."), mk(clean(mapMm), "Das wären mm. Gesucht sind cm.")] })]]);
    }
    expl.push(`${mapCm} ≙ ${lq(realMm, sc.u)}`);
    lines.push(level < 3
      ? wl(`${mapCm} auf der Karte`, `1 cm auf der Karte steht für ${lq(sc.mm, sc.u)}. Ich multipliziere die Kartenlänge in cm mit ${fmt(scaleNum)}.`, `${fmt(clean(mapMm / 10))} · ${fmt(scaleNum)} ${sc.u.sym} = ${fmt(clean(realMm / sc.u.f))} ${sc.u.sym}`)
      : wl(`${lq(realMm, sc.u)} in Wirklichkeit`, `Ich frage: Wie oft passt ${lq(sc.mm, sc.u)} in die wirkliche Länge? So viele Zentimeter hat die Strecke auf der Karte.`, `${fmt(clean(realMm / sc.u.f))} ${sc.u.sym} : ${fmt(scaleNum)} ${sc.u.sym} = ${fmt(clean(mapMm / 10))} cm`));
  }
  return {
    context: c.ctx,
    intro: [text(`Du hast ${c.what}. Maßstab: ${scaleText}.`)],
    steps: [withWorked(step(
      level < 3 ? "Wie lang sind die Strecken in Wirklichkeit?" : "Wie lang sind die Strecken auf der Karte?",
      [table(rows, level < 3 ? [["auf der Karte"], ["in Wirklichkeit"]] : [["in Wirklichkeit"], ["auf der Karte"]])],
      level < 3 ? `Jeder Zentimeter auf der Karte steht für ${lq(sc.mm, sc.u)}. Multipliziere.` : `Wie oft passt ${lq(sc.mm, sc.u)} in die wirkliche Länge? So viele cm sind es auf der Karte.`,
      expl.join(" · "),
    ), lines)],
  };
}

/** Blob mit Mittelpunkt (0, 0) */
function blobCentered(rng: Rng, rx: number, ry: number): Pt[] {
  const pts = blob(rng, rx, ry);
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  return pts.map(([x, y]) => [clean(x - cx), clean(y - cy)]);
}

const moveAll = (pts: Pt[], dx: number, dy: number): Pt[] => pts.map(([x, y]) => [r1(x + dx), r1(y + dy)]);
const rectPts = (cx: number, cy: number, w: number, h: number): Pt[] => [[r1(cx - w / 2), r1(cy - h / 2)], [r1(cx + w / 2), r1(cy - h / 2)], [r1(cx + w / 2), r1(cy + h / 2)], [r1(cx - w / 2), r1(cy + h / 2)]];

const LAKES = ["Badesee", "Stadtpark", "Moor", "Waldstück", "Baggersee", "Vogelschutzgebiet", "Teich im Zoo", "Heidefläche"];

/** Namen, die zur Größe passen: bei 1 cm ≙ 10–20 m ist die Fläche klein (Teich), bei 100 m groß (Park, Moor) */
const LAKES_BY_SCALE: Record<number, string[]> = {
  10: ["Teich im Zoo", "Badesee"], 20: ["Teich im Zoo", "Badesee"],
  50: ["Badesee", "Baggersee", "Waldstück", "Heidefläche", "Teich im Zoo"],
  100: ["Stadtpark", "Moor", "Waldstück", "Baggersee", "Vogelschutzgebiet", "Heidefläche"],
};

/** Maßlinien außerhalb der Fläche (oben: Länge, links oder rechts: Breite): so steht kein Maß zwischen zwei Figuren */
function dimLines(cx: number, cy: number, w: number, h: number, box: { minX: number; maxX: number; minY: number }, lenLabel: string, heightLabel: string, side: "left" | "right"): FigureItem[] {
  const top = cy + Math.min(-h / 2, box.minY) - 0.7;
  const x = side === "left" ? cx + Math.min(-w / 2, box.minX) - 0.7 : cx + Math.max(w / 2, box.maxX) + 0.7;
  return [
    { k: "segment", from: [r1(cx - w / 2), r1(top)], to: [r1(cx + w / 2), r1(top)] },
    { k: "text", at: [r1(cx), r1(top - 0.45)], text: lenLabel },
    { k: "segment", from: [r1(x), r1(cy - h / 2)], to: [r1(x), r1(cy + h / 2)] },
    { k: "text", at: [r1(side === "left" ? x - 0.85 : x + 0.85), r1(cy)], text: heightLabel },
  ];
}

function naeherungsrechteck(level: Level, rng: Rng): Draft {
  let name = pick(rng, LAKES);
  if (level === 1) {
    const s = pick(rng, [10, 20, 50, 100]);
    if (!LAKES_BY_SCALE[s].includes(name)) name = pick(rng, LAKES_BY_SCALE[s]);
    const a = randInt(rng, 4, 8), b = randInt(rng, 2, Math.min(5, a)); // Länge (waagerecht) nie kürzer als die Breite
    const bl = blobCentered(rng, (a / 2) * 1.13, (b / 2) * 1.13);
    const bb = bbox(bl);
    const cx = -bb.minX + 1.8, cy = -bb.minY + 1.7;
    const A = a * s * b * s;
    return {
      context: name,
      intro: [text(`Das Rechteck ist ein Modell für die Fläche „${name}“. Maßstab: 1 cm auf der Karte ≙ ${s} m.`)],
      steps: [withWorked(step(
        "Berechne mit dem Modellrechteck einen Näherungswert für den Flächeninhalt.",
        [
          figure(r1(bb.maxX - bb.minX + 3.6), r1(bb.maxY - bb.minY + 3.4), [{ k: "polygon", points: moveAll(bl, cx, cy), fill: true, label: name }, { k: "polygon", points: rectPts(cx, cy, a, b), color: "accent" }, ...dimLines(cx, cy, a, b, bb, fl(a, L.cm), fl(b, L.cm), "left")]),
          text("Länge: ", num(a * s, { unit: "m", mistakes: [mk(a, "Das ist die Länge auf der Karte. Rechne mit dem Maßstab um.")] }), "   Breite: ", num(b * s, { unit: "m", mistakes: [mk(b, "Das ist die Breite auf der Karte.")] })),
          text("A ≈ ", num(A, { unit: "m²", mistakes: [mk(a * b, "Das ist der Flächeninhalt auf der Karte (in cm²)."), mk(a * b * s, "Beide Seiten müssen mit dem Maßstab umgerechnet werden."), mk(2 * (a + b) * s, "Das ist der Umfang.")] })),
        ],
        `Jeder Zentimeter auf der Karte steht für ${s} m. Das Modellrechteck ist ${a} cm lang und ${b} cm breit.`,
        `${a} · ${s} m = ${a * s} m, ${b} · ${s} m = ${b * s} m; A ≈ ${a * s} m · ${b * s} m = ${fl(A, F.m2)}`,
      ), [
        wl("Seitenlängen in Wirklichkeit", `1 cm auf der Karte steht für ${s} m. Das Modellrechteck ist ${a} cm lang und ${b} cm breit.`, `${a} · ${s} m = ${a * s} m`, `${b} · ${s} m = ${b * s} m`),
        wl("Näherungswert", "Für den Flächeninhalt rechne ich Länge mal Breite mit den wirklichen Maßen.", `${fl(a * s, L.m)} · ${fl(b * s, L.m)} = ${fl(A, F.m2)}`),
      ])],
    };
  }
  if (level === 2) {
    // Rechteck auswählen: umschreibend (zu groß), innen (zu klein), ausgeglichen
    for (let attempt = 0; attempt < 100; attempt++) {
      const rx = randInt(rng, 5, 8) / 2 * 1.13, ry = randInt(rng, 3, 5) / 2 * 1.13;
      const bl = blobCentered(rng, rx, ry);
      const area = shoelace(bl);
      const bb = bbox(bl);
      const outer = { w: Math.ceil(bb.maxX - bb.minX), h: Math.ceil(bb.maxY - bb.minY) };
      let best = { w: 0, h: 0, d: Infinity };
      for (let w = 2; w <= outer.w; w++) for (let h = 2; h <= outer.h; h++) {
        const d = Math.abs(w * h - area) + Math.abs(w / h - rx / ry) * 2;
        if (d < best.d) best = { w, h, d };
      }
      const inner = { w: Math.max(2, Math.round(rx * 1.1)), h: Math.max(1, Math.round(ry * 1.1)) };
      if (Math.abs(best.w * best.h - area) > area * 0.15) continue;
      // Ablenker: klar zu groß oder klar zu klein; welche zwei, ist zufällig (das beste Modell ist nicht immer das mittlere)
      const around: { w: number; h: number; v: number }[] = [{ ...outer, v: outer.w * outer.h }, { ...inner, v: inner.w * inner.h }];
      for (let dw = -3; dw <= 3; dw++) for (let dh = -2; dh <= 2; dh++) {
        const w = best.w + dw, h = best.h + dh;
        if (w >= 2 && h >= 1 && (dw || dh) && (w * h >= area * 1.3 || w * h <= area * 0.75)) around.push({ w, h, v: w * h });
      }
      const wrongTwo = rankedDistractors(rng, best.w * best.h, around.filter((o) => o.v >= area * 1.3 || o.v <= area * 0.75), 3);
      if (wrongTwo.length < 2) continue;
      const opts = [best, ...wrongTwo];
      const s = pick(rng, [10, 20, 50]);
      if (!LAKES_BY_SCALE[s].includes(name)) name = pick(rng, LAKES_BY_SCALE[s]);
      const labels = opts.map((o) => `${o.w} × ${o.h} Kästchen`);
      const tooBig = (i: number) => opts[i].w * opts[i].h > area;
      const shown = shuffle(rng, [0, 1, 2]);
      const off = 1;
      return {
        context: name,
        intro: [text(`Du sollst den Flächeninhalt der Fläche „${name}“ mit einem Modellrechteck schätzen. 1 Kästchenlänge ≙ ${s} m.`)],
        steps: [
          withWorked({ ...step(
            "Welches Rechteck ist das beste Modell? Überstehende und fehlende Stücke sollen sich ungefähr ausgleichen.",
            [figure(Math.ceil(bb.maxX - bb.minX) + 2, Math.ceil(bb.maxY - bb.minY) + 2, [{ k: "polygon", points: moveAll(bl, -bb.minX + off, -bb.minY + off), fill: true }], true), fixedChoice(shown.map((i) => labels[i]), [shown.indexOf(0)])],
            `Vergleiche bei den Rechtecken ${labels.join(", ")}, wie viel Fläche jeweils übersteht und wie viel fehlt.`,
            `${labels[0]} gleicht aus. ${[1, 2].map((i) => `${labels[i]} ist ${tooBig(i) ? "zu groß" : "zu klein"}`).join(", ")}.`,
          ), hintRetry: `Das Rechteck ${labels[1]} ist ${tooBig(1) ? "zu groß" : "zu klein"}. Prüfe dann die beiden anderen.` }, [
            ...[1, 2].map((i) => wl(tooBig(i) ? "Zu groß" : "Zu klein", tooBig(i) ? `Das Rechteck ${labels[i]} ragt weit über die Fläche hinaus. Es enthält viel Platz, der nicht zur Fläche gehört.` : `Das Rechteck ${labels[i]} liegt zum großen Teil innen und lässt Teile der Fläche weg.`)),
            wl("Bestes Modell", `Beim Rechteck ${labels[0]} stehen etwa so viele Stücke über, wie fehlen. Es gleicht sich aus.`),
          ]),
          withWorked({ ...step(
            `Berechne den Näherungswert mit dem Rechteck ${labels[0]}.`,
            [text("A ≈ ", num(best.w * s * best.h * s, { unit: "m²", mistakes: [mk(best.w * best.h, "Das ist die Anzahl der Kästchen. Rechne mit dem Maßstab in m um."), mk(best.w * best.h * s, "Beide Seiten müssen mit dem Maßstab umgerechnet werden.")] }))],
            `Jede Kästchenlänge ist ${s} m. Rechne ${best.w} Kästchen und ${best.h} Kästchen damit um.`,
            `${best.w} · ${s} m = ${best.w * s} m, ${best.h} · ${s} m = ${best.h * s} m; A ≈ ${fl(best.w * s * best.h * s, F.m2)}`,
          ), hintRetry: `Rechne zuerst ${best.w} · ${s} m = ${best.w * s} m. Multipliziere dann mit der zweiten Seite.` }, [
            wl("Seitenlängen in Wirklichkeit", `Jede Kästchenlänge steht für ${s} m.`, `${best.w} · ${s} m = ${best.w * s} m`, `${best.h} · ${s} m = ${best.h * s} m`),
            wl("Näherungswert", "Länge mal Breite mit den wirklichen Maßen.", `${fl(best.w * s, L.m)} · ${fl(best.h * s, L.m)} = ${fl(best.w * s * best.h * s, F.m2)}`),
          ]),
        ],
      };
    }
    return naeherungsrechteck(1, rng);
  }
  // Stufe 3: zwei Teilflächen, zwei Rechtecke, Ergebnis in ha oder km²
  const km = chance(rng, 0.4);
  const s = km ? 1 : pick(rng, [100, 100, 200]);
  const unit = km ? L.km : L.m;
  const [a1, b1, a2, b2] = [randInt(rng, 3, 6), randInt(rng, 2, 4), randInt(rng, 2, 4), randInt(rng, 2, 3)];
  const bl1 = blobCentered(rng, (a1 / 2) * 1.13, (b1 / 2) * 1.13);
  const bl2 = blobCentered(rng, (a2 / 2) * 1.13, (b2 / 2) * 1.13);
  const bb1 = bbox(bl1), bb2 = bbox(bl2);
  const c1: Pt = [-bb1.minX + 2.0, -bb1.minY + 1.9];
  // Abstand zwischen den beiden Teilflächen, damit die Maße außen stehen und keinem Rechteck doppelt zuzuordnen sind
  const c2: Pt = [r1(c1[0] + a1 / 2 + a2 / 2 + 2.2), r1(c1[1] + (b1 - b2) / 2 + 0.6)];
  const A1 = a1 * s * b1 * s, A2 = a2 * s * b2 * s;
  const total = A1 + A2;
  const target = km ? F.km2 : F.ha;
  const totalT = km ? total : total / 10_000;
  const areaU = SQUARE[unit.sym];
  // Namen passen zur Größe: Bei 1 cm ≙ 1 km sind es Landschaften, sonst Seen und Parks (keine echten Namen mit erfundenen Größen)
  const lakeName = pick(rng, km ? ["Moorgebiet", "Naturschutzgebiet", "Waldgebiet", "Marschland"] : ["See im Harz", "Baggersee", "Stadtpark", "Heidefläche"]);
  const W = r1(Math.max(c2[0] + bb2.maxX, c2[0] + a2 / 2) + 2.2), H = r1(Math.max(c1[1] + bb1.maxY, c2[1] + bb2.maxY) + 1.6);
  return {
    context: lakeName,
    intro: [text(`Die Fläche „${lakeName}“ wird durch zwei Rechtecke angenähert. Maßstab: 1 cm auf der Karte ≙ ${fl(s, unit)}.`)],
    steps: [withWorked(step(
      `Berechne die beiden Teilflächen und die Gesamtfläche in ${target.sym}.`,
      [
        figure(W, H, [
          { k: "polygon", points: moveAll(bl1, c1[0], c1[1]), fill: true },
          { k: "polygon", points: moveAll(bl2, c2[0], c2[1]), fill: true },
          { k: "polygon", points: rectPts(c1[0], c1[1], a1, b1), color: "accent" },
          { k: "polygon", points: rectPts(c2[0], c2[1], a2, b2), color: "accent" },
          ...dimLines(c1[0], c1[1], a1, b1, bb1, fl(a1, L.cm), fl(b1, L.cm), "left"),
          ...dimLines(c2[0], c2[1], a2, b2, bb2, fl(a2, L.cm), fl(b2, L.cm), "right"),
          { k: "text", at: [c1[0], c1[1]], text: "①" },
          { k: "text", at: [c2[0], c2[1]], text: "②" },
        ]),
        text("① A ≈ ", num(A1, { unit: areaU.sym, mistakes: [mk(a1 * b1, "Rechne zuerst die Seiten mit dem Maßstab um.")] }), "   ② A ≈ ", num(A2, { unit: areaU.sym, mistakes: [mk(a2 * b2, "Rechne zuerst die Seiten mit dem Maßstab um.")] })),
        text("Gesamtfläche ≈ ", num(totalT, { unit: target.sym, mistakes: km ? [] : [mk(total / 100, "Das ist die Fläche in a. 1 ha = 10 000 m²."), mk(total, "Rechne noch in ha um: 1 ha = 10 000 m²."), mk(total / 1000, "1 ha = 10 000 m², nicht 1000 m².")] })),
      ],
      km ? `Jeder Zentimeter steht für ${fl(s, unit)}. Addiere die beiden Teilflächen.` : `Jeder Zentimeter steht für ${fl(s, unit)}. Rechne beide Teilflächen aus, addiere und wandle in ha um.`,
      `① ${a1 * s} · ${b1 * s} = ${fl(A1, areaU)}; ② ${a2 * s} · ${b2 * s} = ${fl(A2, areaU)}; zusammen ${fl(total, areaU)}` + (km ? "" : ` = ${fl(totalT, F.ha)}`),
    ), [
      wl("Teilfläche ①", `1 cm auf der Karte steht für ${fl(s, unit)}. Ich rechne beide Seiten um und multipliziere.`, `${fl(a1 * s, unit)} · ${fl(b1 * s, unit)} = ${fl(A1, areaU)}`),
      wl("Teilfläche ②", "Bei der zweiten Teilfläche rechne ich genauso.", `${fl(a2 * s, unit)} · ${fl(b2 * s, unit)} = ${fl(A2, areaU)}`),
      wl("Gesamtfläche", "Die beiden Teilflächen werden addiert.", `${fl(A1, areaU)} + ${fl(A2, areaU)} = ${fl(total, areaU)}`),
      ...(km ? [] : [convWorked(total, F.m2, F.ha, "In ha umrechnen")]),
    ])],
  };
}

// ---------------------------------------------------------------------------
// modell-naeherung-beurteilen

function naeherungBeurteilen(level: Level, rng: Rng): Draft {
  const name = pick(rng, LAKES);
  if (level < 3) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const a = randInt(rng, 4, 8), b = randInt(rng, 2, 5);
      const bl = blobCentered(rng, (a / 2) * 1.13, (b / 2) * 1.13);
      const bb = bbox(bl);
      const cx = -bb.minX + 1.5, cy = -bb.minY + 1.2;
      const outer = { w: r1(bb.maxX - bb.minX), h: r1(bb.maxY - bb.minY) };
      const inner = { w: r1(a * 0.62), h: r1(b * 0.62) };
      const innerPts = rectPts(cx, cy, inner.w, inner.h);
      const moved = moveAll(bl, cx, cy);
      if (!innerPts.every((p) => inside(moved, p))) continue;
      const kinds = { outer: rectPts(cx, cy, outer.w, outer.h), inner: innerPts, fair: rectPts(cx, cy, a, b) };
      const F3 = ["zu groß", "zu klein", "ungefähr passend"];
      const figW = r1(bb.maxX - bb.minX + 3), figH = r1(bb.maxY - bb.minY + 2.4);
      if (level === 1) {
        const k = pick(rng, ["outer", "inner", "outer", "inner", "fair"] as const);
        const ans = k === "outer" ? 0 : k === "inner" ? 1 : 2;
        const estimate = sel(F3, ans);
        estimate.mistakes = F3.flatMap((_, option) => option === ans ? [] : [{
          option, message: "Prüfe die Lage des Rechtecks zur gefärbten Fläche noch einmal.",
          why: option === 0
            ? "Für die Schätzung ist entscheidend, ob außerhalb der Figur noch Fläche im Rechteck liegt."
            : option === 1
              ? "Vergleiche, ob die ganze Figur im Rechteck liegt oder noch Teile außerhalb liegen."
              : "Ein ungefähr passender Wert hängt davon ab, ob sich Überstände und fehlende Stücke ausgleichen.",
          tag: option === 0 ? "Überstand prüfen" : option === 1 ? "Figur vergleichen" : "Lücken vergleichen",
          rule: "Ein außen liegendes Rechteck zählt zusätzliche Fläche; ein innen liegendes lässt Fläche weg.",
          next: "Gehe den Rand des Rechtecks rundherum ab und vergleiche ihn mit der gefärbten Figur.", row: 0,
          short: "Vergleiche Überstände und fehlende Flächen.",
        }]);
        return {
          context: name,
          steps: [withWorked(step(
            "Das Rechteck ist ein Modell für die Fläche. Ist der Näherungswert zu groß, zu klein oder ungefähr passend?",
            [figure(figW, figH, [{ k: "polygon", points: moved, fill: true, label: name }, { k: "polygon", points: kinds[k], color: "accent" }]), text("Der Näherungswert ist ", estimate, ".")],
            "Prüfe alle vier Ränder: Steht das Rechteck über oder liegt es innen?",
            ans === 0 ? "Das Rechteck umschließt die ganze Fläche – der Wert ist zu groß." : ans === 1 ? "Das Rechteck liegt ganz innen – der Wert ist zu klein." : "Überstehende und fehlende Stücke gleichen sich ungefähr aus.",
          ), [wl("Lage des Rechtecks",
            ans === 0 ? "Das Rechteck umschließt die ganze Fläche und enthält zusätzlichen Platz. Das Modell ist größer als die Fläche, der Näherungswert ist zu groß."
              : ans === 1 ? "Das Rechteck liegt ganz innen und lässt Teile der Fläche weg. Der Näherungswert ist zu klein."
                : "Etwa so viel steht über, wie fehlt. Überstand und Lücken gleichen sich aus, der Näherungswert passt ungefähr.")])],
        };
      }
      const other = pick(rng, ["outer", "inner"] as const);
      const fairFirst = chance(rng, 0.5);
      const A = fairFirst ? kinds.fair : kinds[other];
      const B = fairFirst ? kinds[other] : kinds.fair;
      return {
        context: name,
        steps: [
          withWorked(step(
            "Zwei Modellrechtecke A (orange) und B (grau) für dieselbe Fläche. Welches liefert den besseren Näherungswert?",
            [figure(figW, figH, [
              { k: "polygon", points: moved, fill: true },
              { k: "polygon", points: A, color: "coral" },
              { k: "polygon", points: B, color: "muted" },
              { k: "text", at: [r1(A[0][0] + 0.45), r1(A[0][1] + 0.45)], text: "A" },
              { k: "text", at: [r1(B[0][0] + 0.45), r1(B[0][1] + 0.45)], text: "B" },
            ]), text("Besser ist Modell ", sel(["A", "B"], fairFirst ? 0 : 1), ".")],
            "Vergleiche bei A und B alle vier Ränder: Wo gleichen sich Überstand und Lücke aus?",
            `Modell ${fairFirst ? "A" : "B"} gleicht Überstand und Lücken aus.`,
          ), [wl("Besseres Modell", `Beim Modell ${fairFirst ? "A" : "B"} stehen etwa so viele Stücke über, wie fehlen. Beim anderen Modell ist das nicht so.`)]),
          withWorked(step(
            `Wie ist der Näherungswert des anderen Modells?`,
            [text(`Modell ${fairFirst ? "B" : "A"} liefert einen Wert, der `, sel(["zu groß", "zu klein"], other === "outer" ? 0 : 1), " ist.")],
            "Das andere Modell hat vier Ränder. Liegt es überall außerhalb der Fläche oder ganz innen?",
            other === "outer" ? "Es umschließt die ganze Fläche – zu groß." : "Es liegt ganz innen – zu klein.",
          ), [wl("Anderes Modell", other === "outer" ? "Das Rechteck liegt außen herum und enthält zusätzlichen Platz. Sein Wert ist zu groß." : "Das Rechteck liegt ganz innen und lässt Teile der Fläche weg. Sein Wert ist zu klein.")]),
        ],
      };
    }
  }
  // Stufe 3: Schätzwert auswählen (Kästchen = 1 ha)
  const info = blobWithCounts(rng, 3, 5, false);
  const est = Math.round(info.area);
  const b = bbox(info.points);
  // Ablenker zufällig aus einem größeren Vorrat (die richtige Schätzung ist nicht immer der zweitkleinste Wert)
  const wrongPool = [
    { v: info.full, why: "nur ganze Kästchen" },
    { v: info.box, why: "ganzes umgebendes Rechteck" },
    { v: est * 100, why: "ha und a verwechselt" },
    ...[0.5, 0.6, 0.7, 0.8].map((f) => ({ v: Math.round(est * f), why: "Randstücke zu klein geschätzt" })),
    ...[1.25, 1.4, 1.6, 1.9].map((f) => ({ v: Math.round(est * f), why: "Randstücke zu groß geschätzt" })),
  ].filter((w) => Math.abs(w.v - info.area) >= Math.max(3, info.area * 0.2));
  const wrong = rankedDistractors(rng, est, wrongPool, 4);
  const estimateChoice = choice(rng, [`etwa ${fmt(est)} ha`], wrong.map((w) => `etwa ${fmt(w.v)} ha`));
  if (estimateChoice.t === "choice") {
    estimateChoice.mistakes = estimateChoice.options.flatMap((label, option) => {
      if (estimateChoice.answer.includes(option)) return [];
      const distractor = wrong.find((item) => label === `etwa ${fmt(item.v)} ha`);
      if (!distractor) return [];
      const wholeCellsOnly = distractor.why === "nur ganze Kästchen";
      const boundingBox = distractor.why === "ganzes umgebendes Rechteck";
      const roughly = distractor.why.startsWith("Randstücke");
      return [{ option, message: "Prüfe die Schätzung und die Flächeneinheit noch einmal.",
        why: wholeCellsOnly
          ? "Bei angeschnittenen Kästchen kann ein Teil zur geschätzten Fläche beitragen."
          : boundingBox
            ? "Das umgebende Rechteck kann Bereiche enthalten, die nicht zur gefärbten Fläche gehören."
            : roughly
              ? "Die Randstücke ergeben zusammen weniger bzw. mehr ganze Kästchen, als hier angenommen wurde."
              : "Bei einer Flächenumrechnung müssen Maßzahl und Einheit zusammenpassen.",
        tag: wholeCellsOnly ? "Randkästchen schätzen" : boundingBox ? "Leerflächen beachten" : roughly ? "Randstücke schätzen" : "Flächeneinheit prüfen",
        rule: "Jedes Kästchen steht für 1 ha; berücksichtige ganze und angeschnittene Kästchen der Figur.",
        next: wholeCellsOnly
          ? "Schätze, wie viele angeschnittene Randstücke zusammen ein Kästchen ergeben."
          : boundingBox
            ? "Vergleiche das umgebende Rechteck mit der Figur und beachte die Bereiche außerhalb der Figur."
            : roughly
              ? "Schätze, wie viele Randstücke zusammen ein ganzes Kästchen ergeben, und addiere sie zu den ganzen Kästchen."
              : "Zähle zuerst die Kästchen und verwende danach 1 ha pro Kästchen.",
        row: 1,
        short: wholeCellsOnly ? "Beziehe die Randstücke in die Schätzung ein."
          : boundingBox ? "Berücksichtige nur die gefärbte Fläche." : "Prüfe Kästchenzahl und Einheit zusammen.",
      }];
    });
  }
  const lake = pick(rng, ["einen See in der Heide", "einen Wald am Stadtrand", "ein Moor", "einen Baggersee", "eine Insel im Wattenmeer", "einen Stadtpark"]);
  return {
    context: lake,
    intro: [text(`Die Karte zeigt ${lake}. Jedes Kästchen ist in Wirklichkeit 100 m lang und 100 m breit, also 1 ha groß.`)],
    steps: [withWorked({ ...step(
      "Welcher Schätzwert für den Flächeninhalt ist am besten?",
      [figure(Math.ceil(b.maxX) + 1, Math.ceil(b.maxY) + 1, [{ k: "polygon", points: info.points, fill: true }], true), estimateChoice],
      "Zähle zuerst die ganz bedeckten Kästchen. Wie viele ganze Kästchen ergeben die angeschnittenen zusammen?",
      `${info.full} ganze Kästchen + Randstücke ≈ ${est} Kästchen ≈ ${est} ha. Falsch: ` + wrong.map((w) => `${fmt(w.v)} (${w.why})`).join(", "),
    ), hintRetry: `Ganz innen liegen ${info.full} Kästchen. Schätze dann, wie viele Randstücke zusammen ein Kästchen ergeben.` }, [
      wl("Ganze Kästchen", `${info.full} Kästchen liegen ganz innerhalb der Fläche.`, `${info.full} Kästchen`),
      wl("Randstücke", `Die angeschnittenen Kästchen sind nur zum Teil bedeckt. Zusammen ergeben sie etwa ${est - info.full} ganze Kästchen.`, `${info.full} + ${est - info.full} = ${est} Kästchen`),
      wl("In ha", "Jedes Kästchen ist 1 ha groß.", `${est} Kästchen = ${est} ha`),
      ...(wrong.length ? [wl("Andere Werte", "Diese Werte passen nicht: " + wrong.map((w) => `${fmt(w.v)} ha (${w.why})`).join("; ") + ".")] : []),
    ])],
  };
}

// ===========================================================================

export const flaechenBlocks: BlockDef[] = [
  block("flaeche-groessen-unterscheiden", [1, 2, 3], groessenUnterscheiden),
  block("flaeche-kaestchen-zaehlen", [1, 2, 3], kaestchenZaehlen),
  block("flaeche-vergleichen", [1, 2, 3], flaechenVergleichen),
  block("flaeche-cm2-bestimmen", [1, 2, 3], cm2Bestimmen),
  block("flaeche-figur-legen", [1, 2, 3], figurLegen),
  block("flaeche-zerlegen", [1, 2, 3], flaecheZerlegen),
  block("flaecheneinheit-zuordnen", [1, 2, 3], einheitZuordnen),
  block("flaecheneinheit-naechstkleiner", [1, 2, 3], (level, rng) => convSteps(level, rng, "down")),
  block("flaecheneinheit-naechstgroesser", [1, 2, 3], (level, rng) => convSteps(level, rng, "up")),
  block("flaecheneinheit-luecke", [1, 2, 3], einheitLuecke),
  block("flaecheneinheit-schrittweise", [1, 2, 3], einheitSchrittweise),
  block("flaecheneinheit-ordnen", [1, 2, 3], einheitOrdnen),
  block("flaecheneinheit-rechnen", [1, 2, 3], einheitRechnen),
  block("flaecheneinheit-laenge-flaeche", [1, 2, 3], laengeFlaeche),
  block("flaecheneinheit-sachaufgaben", [1, 2, 3], einheitSachaufgaben),
  block("rechteck-flaeche-berechnen", [1, 2, 3], flaecheBerechnen),
  block("rechteck-flaeche-umrechnen", [1, 2, 3], flaecheUmrechnen),
  block("rechteck-quadrat-flaeche", [1, 2, 3], quadratFlaeche),
  block("rechteck-seite-berechnen", [1, 2, 3], seiteBerechnen),
  block("rechteck-quadrat-seite", [1, 2, 3], quadratSeite),
  block("rechteck-gleicher-flaecheninhalt", [1, 2, 3], gleicherInhalt),
  block("rechteck-veraenderung", [1, 2, 3], veraenderung),
  block("rechteck-flaeche-sachaufgaben", [1, 2, 3], flaecheSachaufgaben),
  block("flaeche-zusammen-zerlegen", [1, 2, 3], zusammenZerlegen),
  block("flaeche-zusammen-ergaenzen", [1, 2, 3], zusammenErgaenzen),
  block("flaeche-zusammen-masse-erschliessen", [1, 2, 3], masseErschliessen),
  block("flaeche-zusammen-grundriss", [1, 2, 3], grundriss),
  block("umfang-vieleck", [1, 2, 3], umfangVieleck),
  block("umfang-rechteck", [1, 2, 3], umfangRechteck),
  block("umfang-quadrat", [1, 2, 3], umfangQuadrat),
  block("umfang-seite-berechnen", [1, 2, 3], umfangSeite),
  block("umfang-gleicher-umfang", [1, 2, 3], gleicherUmfang),
  block("umfang-fehler-finden", [1, 2, 3], umfangFehler),
  block("umfang-flaeche-kombiniert", [1, 2, 3], umfangFlaeche),
  block("umfang-sachaufgaben", [1, 2, 3], umfangSachaufgaben),
  block("modell-massstab", [1, 2, 3], modellMassstab),
  block("modell-naeherungsrechteck", [1, 2, 3], naeherungsrechteck),
  block("modell-naeherung-beurteilen", [1, 2, 3], naeherungBeurteilen),
];
