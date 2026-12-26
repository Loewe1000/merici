// Registry der Block-Generatoren. Jede Themen-Datei in blocks/ exportiert eine Liste von BlockDefs,
// blocks/index.ts sammelt sie ein.

import { clampLevel } from "../progress";
import { activeNameGuard, FICTIONAL_NAMES, guardTask } from "@schule/kern/src/content/names";
import { normalizeMathGroups } from "@schule/luecken/src/content/formats";
import { plainCopy, unmarkInPlace } from "@schule/luecken/src/content/markup";
import { vecMark } from "@schule/luecken/src/content/vecmark";
import { varMark } from "../varmark";
import { createRng, rngState } from "../rng";
import { applyTextFixes, textFixesOf } from "@schule/luecken/src/content/textfix";
import { activeMethodPrefs, comboKey, combosOver, KEY_METHODS, MAX_COMBOS, MethodDivergence, methodStats, resolveMethods, withMethods, type CalcOp } from "@schule/luecken/src/content/methods";
import type { BlockDef, Content, Level, Rng, Task } from "../types";

/** Unsichtbare Teile, die beim Vergleich „gleiche Aufgabe?“ keine Rolle spielen (Fehlerhinweise, Feldbreite). */
// Rückmeldungen und Lösungswege gehören nicht zur sichtbaren Aufgabe – sonst ändern sich Fingerabdrücke beim Ergänzen von Erklärungen
const INVISIBLE = new Set(["mistakes", "achsenAsymptote", "width", "worked", "why", "onCircles", "distinctFrom", "awayFrom", "bothSides", "rayFrom", "okRange", "radiusLow", "radiusHigh", "keyAs", "work", "cmd", "detour", "blankMistake", "ifEmpty",
  // Verfahrenswahl (methods.ts): Fassung, Eingabereihenfolge und Durchstreichen sind Darstellung – der Schlüssel bleibt
  "verfahren", "entry", "strike"]);

/**
 * Bild-Zusatzfelder je Knotenart: nur Darstellung, zählen nicht zum Fingerabdruck (Entscheidung Lehrkraft 23.10.2026 –
 * Bilder ändern die Statistik nicht). Ganze neue Bild-Knoten bekommen dafür keyAs: [] (keyless in helpers.ts).
 */
const IMAGE_FIELDS = new Map<string, ReadonlySet<string>>([
  ["coord", new Set(["angles", "rights"])],
  ["unitcircle", new Set(["lines", "points", "quadrants"])],
  ["table", new Set(["figs", "figHead", "even", "arrows", "chain"])],
]);

/** Knobelbrett: Musterlösung, Überraschungssatz und Messanzeige gehören nicht zum Rätsel selbst (Meldungssätze der Regeln auch nicht) */
const KNOBEL_HIDDEN = new Set(["loesung", "ueberraschung", "anzeige"]);

/** `snap` ist nur beim Zahlenstrahl-Punkt (gap: "point") unsichtbar; bei Säulen, Kurven usw. bleibt es Teil des Fingerabdrucks. */
// `zeros` an der Kurven-Lücke ist nur Prüflogik (Skizze einer Parabel), nichts Sichtbares.
const hides = (obj: object, key: string): boolean => INVISIBLE.has(key) || (key === "snap" && (obj as { gap?: unknown }).gap === "point")
  || (key === "zeros" && (obj as { gap?: unknown }).gap === "curve")
  || (obj as { gap?: unknown }).gap === "knobel" && KNOBEL_HIDDEN.has(key)
  || (key === "satz" || key === "sonst") && typeof (obj as { r?: unknown }).r === "string"
  || !!IMAGE_FIELDS.get(String((obj as { t?: unknown }).t))?.has(key);

function visible(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(visible);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).filter(([key]) => !hides(value, key)).map(([key, item]) => [key, visible(item)]));
  }
  return value;
}

/** Kurzer, stabiler Hash (cyrb53) – Fingerabdrücke werden zu Hunderten im Browser gespeichert. */
function hash(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(36).padStart(7, "0") + (h1 >>> 0).toString(36).padStart(7, "0");
}

/**
 * Fingerabdruck einer Aufgabe: nur das, was das Kind SIEHT (ohne Fehlerhinweise), als kurzer Hash.
 * Reihenfolge von Auswahl-Optionen/Kärtchen spielt keine Rolle.
 */
export function taskKey(task: Pick<Task, "intro" | "steps">): string {
  const normalize = (node: Content): unknown => {
    // Grafik-Kärtchen (cards/rightCards) nur, wenn vorhanden – bestehende Fingerabdrücke (Klasse 5–7) bleiben gleich
    if (node.t === "choice") return { t: "choice", options: [...node.options].sort(), answer: node.answer.map((i) => node.options[i]).sort(), ...(node.cards ? { cards: node.options.map((option, i) => [option, visible(node.cards![i])]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))) } : {}) };
    if (node.t === "sort") return { t: "sort", items: [...node.items].sort() };
    if (node.t === "match") return { t: "match", left: [...node.left].sort(), right: [...node.right].sort(), ...(node.rightCards ? { rightCards: node.right.map((name, i) => [name, visible(node.rightCards![i])]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))) } : {}) };
    return visible(node);
  };
  // keyAs (jede Knotenart, ContentKey in types.ts): der Knoten zählt wie seine frühere Darstellung – Umformungskette statt
  // Text, Bruch mit Lücken statt „Zähler: … Nenner: …“, ergänzte Zeichnung; keyAs: [] = zählt gar nicht (neu hinzugefügtes Bild).
  // So bleibt die Statistik einer Aufgabe erhalten, wenn nur die Darstellung wechselt oder ein Bild hinzukommt.
  const nodes = (content: readonly Content[]) => content.flatMap((node) => (node.keyAs ? node.keyAs.map(normalize) : [normalize(node)]));
  return hash(JSON.stringify([task.intro ? nodes(task.intro) : null, task.steps.map((step) => [step.keyInstruction ?? step.instruction, nodes(step.content)])]));
}

/**
 * Inhaltsschlüssel NUR für die Wiederholungssperre in einer Sitzung („nie dieselbe Aufgabe direkt nacheinander“):
 * wie taskKey, aber Funktionsnamen (f, g, h, p …), fiktive Namen und die Reihenfolge von Auswahl-Optionen
 * (auch Auswahl-Lücken) spielen keine Rolle. Der gespeicherte taskKey (entry_key, Statistik) bleibt unverändert.
 */
export function contentKey(task: Pick<Task, "intro" | "steps">): string {
  const names = [...FICTIONAL_NAMES.keys()].sort((a, b) => b.length - a.length).map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  // Namen auch im Genitiv („Lenas“); Funktionsnamen vor „(“ oder „:“ sowie f/g/h allein („Graph von g“)
  const nameRe = names.length ? new RegExp(`(?<![\\p{L}])(${names.join("|")})s?(?![\\p{L}])`, "gu") : null;
  const text = (value: string) => (nameRe ? value.replace(nameRe, "N") : value).replace(/(?<![\p{L}])[fghpqk](?=\s*\(|\s*:)/gu, "F").replace(/(?<![\p{L}\\])[fgh](?![\p{L}(])/gu, "F");
  const walk = (value: unknown): unknown => {
    if (typeof value === "string") return text(value);
    if (Array.isArray(value)) return value.map(walk);
    if (value && typeof value === "object") {
      const obj = value as Record<string, unknown>;
      if (obj.gap === "select" && Array.isArray(obj.options)) {
        const options = (obj.options as string[]).map(text);
        return { gap: "select", options: [...options].sort(), answer: options[obj.answer as number] };
      }
      if (obj.t === "choice" && Array.isArray(obj.options)) {
        const options = (obj.options as string[]).map(text);
        return { t: "choice", options: [...options].sort(), answer: (obj.answer as number[]).map((i) => options[i]).sort(), cards: obj.cards ? walk(obj.cards) : undefined };
      }
      return Object.fromEntries(Object.entries(obj).filter(([key]) => !hides(obj, key)).map(([key, item]) => [key, walk(item)]));
    }
    return value;
  };
  return hash(JSON.stringify([walk(task.intro ?? null), task.steps.map((step) => [text(step.instruction), walk(step.content)])]));
}

/**
 * Erzeugt eine Aufgabe eines Blocks auf einer Stufe (auf block.levels begrenzt).
 * Versucht bis zu 30-mal, eine Variante zu finden, deren key nicht in `avoid` liegt.
 */
/**
 * Ein Generator, der in seltenen Zufallslagen keine passende Aufgabe findet („kein passender Zufallswert“), wird mit
 * den weiterlaufenden Zufallszahlen erneut aufgerufen. Gelingt der erste Aufruf, ändert sich nichts (Schlüssel bleiben).
 *
 * Das Ergebnis ist eine tiefe Kopie: Generatoren reichen gern gemeinsam genutzte Konstanten (Optionslisten, Texte) direkt in die
 * Aufgabe. Die Nachbearbeitung (unmarkInPlace, Textkorrekturen, varMark …) schreibt in die Aufgabe um und würde sonst diese
 * Konstanten für alle späteren Aufrufe verändern – der Fingerabdruck hinge dann davon ab, wie oft der Block schon erzeugt wurde.
 */
function generateOnce(block: BlockDef, level: Level, rng: Rng) {
  for (let attempt = 0; ; attempt++) {
    // zu aufwendige Werkstatt-Vorlagen (costly) nicht wiederholen – neue Zufallswerte helfen dort nicht
    try { return structuredClone(block.generate(level, rng)); } catch (error) { if (attempt >= 10 || (error as { costly?: boolean }).costly || error instanceof MethodDivergence) throw error; }
  }
}

type Draft = ReturnType<BlockDef["generate"]>;

/** Zufallsquelle, die jeden gezogenen Wert aufzeichnet (für die Fassungen je Verfahren, methods.ts) */
function recording(rng: Rng): { rng: Rng; values: number[] } {
  const values: number[] = [];
  return { values, rng: () => { const value = rng(); values.push(value); return value; } };
}

/** spielt aufgezeichnete Werte ab; braucht eine Fassung mehr Zufallszahlen, laufen die Fassungen auseinander */
function replay(values: readonly number[], blockId: string): { rng: Rng; used: () => number } {
  let i = 0;
  return {
    rng: () => { if (i >= values.length) throw new MethodDivergence(`${blockId}: eine Verfahrens-Fassung zieht mehr Zufallszahlen als die Schlüssel-Fassung`); return values[i++]; },
    used: () => i,
  };
}

/**
 * Generatorlauf mit Verfahrens-Fassungen: zuerst die Schlüssel-Fassung (KEY_METHODS) mit der echten Zufallsquelle
 * (Zufallsverbrauch wie bisher); fragt sie keine Rechenart ab (fast immer), gibt es keine weiteren Fassungen.
 * Sonst je Kombination über die abgefragten Rechenarten ein Lauf mit denselben Zufallszahlen; fragt eine Fassung weitere
 * Rechenarten ab, wird die Menge erweitert, bis sie stabil ist. Mehr als MAX_COMBOS Fassungen: nur die Schlüssel-Fassung
 * (wie bisher, methodStats.overflow – der Selbsttest meldet das).
 */
function generateWithMethods(block: BlockDef, level: Level, rng: Rng): { draft: Draft; alt: Map<string, Draft> | null; ops: CalcOp[] } {
  const record = recording(rng);
  const first = withMethods(KEY_METHODS, () => generateOnce(block, level, record.rng));
  if (first.asked.size === 0) return { draft: first.value, alt: null, ops: [] };
  const ops = new Set(first.asked);
  for (;;) {
    const combos = combosOver(ops);
    if (combos.length > MAX_COMBOS) { methodStats.overflow++; return { draft: first.value, alt: null, ops: [] }; }
    const alt = new Map<string, Draft>([[comboKey(KEY_METHODS, ops), first.value]]);
    let grown = false;
    for (const combo of combos.slice(1)) {
      const source = replay(record.values, block.id);
      const run = withMethods(combo, () => generateOnce(block, level, source.rng));
      if (source.used() !== record.values.length) throw new MethodDivergence(`${block.id}: Fassung ${comboKey(combo, ops)} zieht weniger Zufallszahlen als die Schlüssel-Fassung`);
      for (const op of run.asked) if (!ops.has(op)) { ops.add(op); grown = true; }
      if (grown) break;
      alt.set(comboKey(combo, ops), run.value);
    }
    if (!grown) return { draft: first.value, alt, ops: [...ops] };
  }
}

/** Darstellung vereinheitlichen (wie für die Schlüssel-Fassung), ohne Fingerabdruck */
function finishVariant(block: BlockDef, used: Level, raw: Draft): Pick<Task, "intro" | "steps"> {
  const draft = vecMark(raw, block.id);
  for (const node of [...(draft.intro ?? []), ...draft.steps.flatMap((step) => step.content)]) if (node.t === "math") normalizeMathGroups(node);
  const candidate: Task = { ...draft, blockId: block.id, level: used, key: "" };
  unmarkInPlace(candidate);
  applyTextFixes(candidate, textFixesOf(block.id));
  varMark(candidate);
  return { ...(candidate.intro ? { intro: candidate.intro } : {}), steps: candidate.steps };
}

/** eine Aufgabe aus einem Generatorlauf: Darstellung vereinheitlichen, Fingerabdruck setzen */
export function buildTask(block: BlockDef, used: Level, rng: Rng, seed?: number): Task {
  const startState = seed === undefined ? rngState(rng) : undefined;
  // Verfahrenswahl (methods.ts): Schlüssel-Fassung + ggf. weitere Fassungen mit denselben Zufallszahlen
  const run = generateWithMethods(block, used, seed === undefined ? rng : createRng(seed));
  // Vektorpfeile überall (nur Darstellung, der Schlüssel bleibt gleich), siehe vecmark.ts
  const draft = vecMark(run.draft, block.id);
  // Formel-Gruppen (Bruch, Wurzel, Zehnerpotenz) gleich hier vereinheitlichen – nicht erst beim Prüfen –, damit das
  // Aufgabenobjekt stabil ist (Fingerabdruck, Namenssperre, gespeicherte Aufgaben)
  for (const node of [...(draft.intro ?? []), ...draft.steps.flatMap((step) => step.content)]) if (node.t === "math") normalizeMathGroups(node);
  const candidate: Task = { ...draft, blockId: block.id, level: used, key: "", ...(seed === undefined ? {} : { seed }) };
  // Schlüssel aus der Klartext-Schreibweise (¤…¤ → früherer Text), danach ¤ → $ für die Anzeige, siehe markup.ts
  candidate.key = taskKey(plainCopy(candidate));
  unmarkInPlace(candidate);
  // Textkorrekturen der Moderation (src/content/textfix.ts): nach dem Fingerabdruck – Schlüssel und Statistik bleiben
  applyTextFixes(candidate, textFixesOf(block.id));
  // Variablen, Funktions- und Punktnamen im Text in Matheschrift (nur Anzeige, nach Schlüssel und Korrekturen), siehe varmark.ts
  varMark(candidate);
  if (startState !== undefined) candidate.rngState = startState;
  if (run.alt) {
    // alle Fassungen gleich nachbearbeitet; die Schlüssel-Fassung als eigene Kopie (spätere Textkorrekturen laufen über alt mit)
    const keyCombo = comboKey(KEY_METHODS, run.ops);
    const alt: NonNullable<Task["alt"]> = {};
    for (const [combo, raw] of run.alt) alt[combo] = combo === keyCombo ? structuredClone({ ...(candidate.intro ? { intro: candidate.intro } : {}), steps: candidate.steps }) : finishVariant(block, used, raw);
    candidate.alt = alt;
    candidate.verfahren = keyCombo;
  }
  return candidate;
}

/**
 * Werkstatt-Übung (seeded): dieselbe Aufgabe wie die mit diesem Zufallsstart erzeugte (Task.seed) – z. B. für Meldungen.
 * Ohne Namenssperre (die gilt nur für die Anzeige beim Kind).
 */
export function taskFromSeed(block: BlockDef, level: Level, seed: number): Task {
  return buildTask(block, clampLevel(level, block.levels), createRng(seed), seed);
}

/** Auskunft über die geladene Vorlagen-Version einer Werkstatt-Übung (setzt der Lader der Oberfläche) */
let templateVersionOf: (blockId: string) => number | undefined = () => undefined;
export function setTemplateVersionResolver(resolver: (blockId: string) => number | undefined) { templateVersionOf = resolver; }

export function generateTask(block: BlockDef, level: Level, rng: Rng, avoid?: ReadonlySet<string>): Task {
  const used = clampLevel(level, block.levels);
  let task: Task | null = null;
  for (let attempt = 0; attempt < 30; attempt++) {
    // Werkstatt-Übungen: eigener Zufallsstart je Aufgabe (eingebaute Übungen unverändert – ihre Schlüssel bleiben gleich)
    let candidate: Task;
    try {
      candidate = buildTask(block, used, rng, block.seeded ? Math.floor(rng() * 4294967296) : undefined);
    } catch (error) {
      // Fassungen liefen auseinander (Regel in methods.ts verletzt): neuer Versuch mit den weiterlaufenden Zufallszahlen
      if (error instanceof MethodDivergence) methodStats.divergence++;
      if (error instanceof MethodDivergence && attempt < 29) continue;
      throw error;
    }
    task = candidate;
    if (!avoid?.has(candidate.key)) break;
  }
  return presentTask(block, task!);
}

/**
 * Anzeige-Schritt nach dem Fingerabdruck (Schluss von generateTask; auch vom Adapter zur Kern-Aufgabenart genutzt, exercise.ts):
 * Namenssperre (nur Anzeige): gesperrte fiktive Namen ersetzen, siehe names.ts; danach die Fassung nach der Verfahrenswahl des
 * Kindes (ohne alt unverändert), siehe methods.ts; bei Werkstatt-Übungen die Vorlagen-Version.
 */
export function presentTask(block: BlockDef, task: Task): Task {
  const guarded = resolveMethods(guardTask(task, activeNameGuard()), activeMethodPrefs());
  const version = block.seeded ? templateVersionOf(block.id) : undefined;
  return version === undefined ? guarded : { ...guarded, templateVersion: version };
}

/** Fehler des Generators, nach denen mit den weiterlaufenden Zufallszahlen neu versucht wird (Fassungen liefen auseinander) */
export function retryableGeneration(error: unknown): boolean {
  if (!(error instanceof MethodDivergence)) return false;
  methodStats.divergence++;
  return true;
}
