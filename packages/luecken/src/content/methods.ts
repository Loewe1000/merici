// Verfahrenswahl beim schriftlichen Rechnen: Das Kind wählt selbst, wie es schriftlich addiert, subtrahiert,
// multipliziert und dividiert (PLAN „Verfahrenswahl durch das Kind“). Das Verfahren ist ein Parameter der Erzeugung,
// kein eigener Block: Hilfsfunktionen (Schemata, Lösungswege, Fehlerhilfen, Texte) fragen es mit useMethod/byMethod ab.
//
// Ablauf (registry.ts buildTask): Der Generator läuft zuerst mit der SCHLÜSSEL-Fassung (= heutige Ausgabe, daraus taskKey,
// Statistik und Wiederholungssperre bleiben gleich) und merkt sich, welche Rechenarten abgefragt wurden (Menge S).
// Ist S leer (fast alle Aufgaben), bleibt alles wie bisher. Sonst läuft er je Kombination der Verfahren über S noch einmal
// mit DENSELBEN Zufallszahlen; die Fassungen landen in Task.alt, resolveMethods wählt für die Anzeige die passende.
//
// Regel für Generatoren: verfahrensabhängiger Code zieht keine Zufallszahlen und hat keine verfahrensabhängigen
// Wiederholungen (continue) – sonst laufen die Fassungen auseinander (MethodDivergence).

import type { Content, Step, Task } from "@app/src/content/types";

/** Rechenart mit wählbarem schriftlichem Verfahren */
export type CalcOp = "add" | "sub" | "mul" | "div";
export const CALC_OPS: readonly CalcOp[] = ["add", "sub", "mul", "div"];

/**
 * Wählbare Verfahren je Rechenart:
 * add: unten = Übertrag unten über dem Strich (heute), oben = Übertrag oben über den Summanden ·
 * sub: ae = Abziehen mit Entbündeln, ee = Ergänzen mit Erweitern (heute) ·
 * mul: standard = Teilprodukte untereinander (heute), gitter = Gittermethode ·
 * div: lang = Langform mit Produkt- und Restzeilen (heute), kurz = Kurzform nur mit Restzeilen
 */
export const CALC_METHODS = {
  add: ["unten", "oben"],
  sub: ["ae", "ee"],
  mul: ["standard", "gitter"],
  div: ["lang", "kurz"],
} as const satisfies Record<CalcOp, readonly string[]>;

export type CalcMethod<O extends CalcOp = CalcOp> = (typeof CALC_METHODS)[O][number];
/** gewählte Verfahren (gespeichert je Kind); fehlende Rechenart = noch nicht gefragt → Standard */
export type CalcMethodPrefs = { [O in CalcOp]?: CalcMethod<O> };
/** vollständige Kombination (eine Fassung je Rechenart) */
export type CalcMethodCombo = { [O in CalcOp]: CalcMethod<O> };

/** Standard für Kinder ohne Wahl (Anzeige) */
export const DEFAULT_METHODS: CalcMethodCombo = { add: "unten", sub: "ae", mul: "standard", div: "lang" };
/** Schlüssel-Fassung = heutige Ausgabe: daraus taskKey (Statistik, Wiederholungssperre, Prüf-Fingerabdrücke bleiben) */
const KEY = { add: "unten", sub: "ee", mul: "standard", div: "lang" } as const satisfies CalcMethodCombo;
export const KEY_METHODS: CalcMethodCombo = KEY;
/** Verfahren der Schlüssel-Fassung je Rechenart (als Typ, für byMethod) */
export type KeyMethod<O extends CalcOp> = (typeof KEY)[O];

/** gültiges Verfahren dieser Rechenart? (z. B. für die API-Prüfung) */
export const isCalcMethod = <O extends CalcOp>(op: O, value: unknown): value is CalcMethod<O> =>
  typeof value === "string" && (CALC_METHODS[op] as readonly string[]).includes(value);

/** Nur gültige Einträge übernehmen (gespeicherte Werte, JSON aus der Datenbank) */
export function cleanMethodPrefs(raw: unknown): CalcMethodPrefs {
  const out: Record<string, string> = {};
  if (raw && typeof raw === "object") for (const op of CALC_OPS) { const v = (raw as Record<string, unknown>)[op]; if (isCalcMethod(op, v)) out[op] = v; }
  return out as CalcMethodPrefs;
}

// ---------------------------------------------------------------------------
// Erzeugungs-Kontext (modulglobal, synchron; setzt nur registry.ts über withMethods)

let current: CalcMethodCombo | null = null;
let asked: Set<CalcOp> | null = null;

/**
 * Verfahren dieser Rechenart für die gerade laufende Erzeugung – und merkt sich, dass die Aufgabe davon abhängt.
 * Außerhalb einer Erzeugung (Beispielbilder, Hilfsfunktionen direkt aufgerufen): Schlüssel-Fassung, also wie bisher.
 */
export function useMethod<O extends CalcOp>(op: O): CalcMethod<O> {
  asked?.add(op);
  return (current ?? KEY_METHODS)[op] as CalcMethod<O>;
}

/**
 * Wert je Verfahren, z. B. byMethod("sub", { ee: SUB_HINT, ae: SUB_HINT_AE }). Fehlt das laufende Verfahren,
 * gilt der Eintrag der Schlüssel-Fassung (der deshalb Pflicht ist).
 */
export function byMethod<O extends CalcOp, T>(op: O, variants: Partial<Record<CalcMethod<O>, T>> & Record<KeyMethod<O>, T>): T {
  const method = useMethod(op);
  const all = variants as Partial<Record<string, T>>;
  return (method in all ? all[method] : all[KEY_METHODS[op]]) as T;
}

/** Läuft fn mit diesen Verfahren; liefert das Ergebnis und die abgefragten Rechenarten (für registry.ts). */
export function withMethods<T>(combo: CalcMethodCombo, fn: () => T): { value: T; asked: Set<CalcOp> } {
  const before = [current, asked] as const;
  const mine = new Set<CalcOp>();
  current = combo;
  asked = mine;
  try {
    return { value: fn(), asked: mine };
  } finally {
    [current, asked] = before;
  }
}

/** Kennung einer Kombination, sortiert nach Rechenart: "sub=ae", "add=oben,sub=ae"; leer = "" */
export function comboKey(combo: CalcMethodPrefs, ops: Iterable<CalcOp> = CALC_OPS): string {
  const wanted = new Set(ops);
  return CALC_OPS.filter((op) => wanted.has(op) && combo[op] !== undefined).map((op) => `${op}=${combo[op]}`).join(",");
}

/** Umkehrung von comboKey (unbekannte Teile werden übergangen) */
export function parseComboKey(key: string): CalcMethodPrefs {
  const out: Record<string, string> = {};
  for (const part of key.split(",")) {
    const [op, method] = part.split("=");
    if ((CALC_OPS as readonly string[]).includes(op) && isCalcMethod(op as CalcOp, method)) out[op] = method;
  }
  return out as CalcMethodPrefs;
}

/** alle Kombinationen der Verfahren über die Rechenarten ops (Schlüssel-Fassung zuerst) */
export function combosOver(ops: Iterable<CalcOp>): CalcMethodCombo[] {
  let combos: CalcMethodCombo[] = [{ ...KEY_METHODS }];
  for (const op of CALC_OPS.filter((o) => new Set(ops).has(o))) {
    const others = (CALC_METHODS[op] as readonly string[]).filter((m) => m !== KEY_METHODS[op]);
    combos = combos.flatMap((combo) => [combo, ...others.map((m) => ({ ...combo, [op]: m }) as CalcMethodCombo)]);
  }
  return combos;
}

// ---------------------------------------------------------------------------
// Aktive Wahl auf diesem Gerät (Kind: aus /api/me; Technik wie setNameGuard in names.ts). generateTask wendet sie an.

let active: CalcMethodPrefs = {};

export function setMethodPrefs(prefs: CalcMethodPrefs | null | undefined): void {
  active = cleanMethodPrefs(prefs ?? {});
}

export function activeMethodPrefs(): CalcMethodPrefs {
  return active;
}

/** Fassung einer Aufgabe (Task.alt): Einleitung und Schritte */
export interface TaskVariant { intro?: Content[]; steps: Step[] }

/**
 * Anzeige-Fassung wählen: intro/steps aus Task.alt nach der Wahl des Kindes (fehlende Rechenart → DEFAULT_METHODS).
 * Passendste Fassung = die mit den meisten übereinstimmenden Rechenarten. Idempotent; alt bleibt erhalten, key bleibt.
 * Ohne alt (fast alle Aufgaben) kommt die Aufgabe unverändert zurück.
 */
export function resolveMethods<T extends Pick<Task, "intro" | "steps" | "alt" | "verfahren">>(task: T, prefs: CalcMethodPrefs | null | undefined): T {
  if (!task.alt) return task;
  const want: CalcMethodCombo = { ...DEFAULT_METHODS, ...cleanMethodPrefs(prefs ?? {}) };
  let best: string | null = null;
  let bestScore = -1;
  for (const key of Object.keys(task.alt)) {
    const combo = parseComboKey(key);
    const score = CALC_OPS.filter((op) => combo[op] !== undefined && combo[op] === want[op]).length;
    if (score > bestScore) { best = key; bestScore = score; }
  }
  if (best === null || best === task.verfahren) return task;
  const variant = task.alt[best];
  const { intro: _drop, ...rest } = task;
  return { ...rest, ...(variant.intro ? { intro: variant.intro } : {}), steps: variant.steps, verfahren: best } as T;
}

/** Fassungen laufen auseinander (anderer Zufallsverbrauch je Verfahren) – Regel oben verletzt */
export class MethodDivergence extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MethodDivergence";
  }
}

/** höchstens so viele Fassungen je Aufgabe (sonst Rückfall auf die Schlüssel-Fassung ohne alt) */
export const MAX_COMBOS = 8;

/** Zähler für den Selbsttest (methods.selftest.ts): beide müssen bei eingebauten Übungen 0 bleiben */
export const methodStats = {
  /** Fassungen liefen auseinander → neuer Versuch (generateTask) */
  divergence: 0,
  /** mehr als MAX_COMBOS Fassungen → nur die Schlüssel-Fassung */
  overflow: 0,
};
