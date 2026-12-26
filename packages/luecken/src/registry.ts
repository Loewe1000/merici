// Fachbezogenes für den Lücken-Player: jede App meldet es einmal an (apps/<app>/src/ui/luecken.app.tsx, vom Player geladen).
// Alles Optionale fehlt = der Player verhält sich wie ohne diese Fachsache.
import type { ComponentType } from "react";
import type { ExerciseViewProps } from "@schule/kern/src/ui/player/types";
import type { AnyGap } from "./content/check";
import type { CalcMethodPrefs, CalcOp } from "./content/methods";
import type { EqChain, GapInput, Step, Task } from "./content/types";
import type { FloatingPad } from "./ui/FloatingPad";
import type { NumberCardPad, NumberPad } from "./ui/NumberPad";
import type { IntervalPad, TermPad } from "./ui/TermPad";

/** Verhalten besonderer Inhaltsknoten (Eingabearten, die nur ein Fach kennt; Termwert-Kette der Mathe) */
export interface LueckenNodes {
  /** „leer?“ für Eingabearten, die der Player nicht kennt (undefined = auch hier unbekannt) */
  inputEmpty?(input: GapInput): boolean | null | undefined;
  /** Teilweise ausgefüllte Eingabe (z. B. Kette mit freiem Platz oder unbeschrifteten Pfeilen): Satz, was fehlt; null = vollständig. „Prüfen“ fragt dann nach und zählt keinen Versuch */
  incomplete?(gap: AnyGap, input: GapInput | undefined): string | null;
  /** Eingabe ist ein Punkt/eine Zeichnung (Hinweis „Setz erst einen Punkt.“) */
  pointish?(input: GapInput | undefined): boolean;
  /** eigener Satz für „alles leer“ (null = der allgemeine); bekommt die Eingaben der leeren Felder */
  emptyHint?(inputs: readonly (GapInput | undefined)[], gaps?: readonly AnyGap[]): string | null;
  /** „Deine …“ für Lückenarten, die der Player nicht kennt (z. B. Physik: „Deine Säulen“); undefined = keine Angabe */
  hitPrefix?(gap: AnyGap, input: GapInput | undefined): string | undefined;
  /** Umformungs-/Termwert-Kette: Buchstaben des Tastenfelds; ist es eine Termwert-Kette; deren Sondertasten */
  chain?: {
    letters(node: EqChain): string[];
    isEval(node: EqChain): boolean;
    keys(node: EqChain): { powers: boolean; roots: boolean; /** Bruch-Taste (Standard: ja) */ fraction?: boolean; /** Quadrat-Taste ² (Standard: ja) */ square?: boolean };
  };
}

/** Rechenweg-Wahl (schriftliche Verfahren): Frage vor der ersten Aufgabe und Umschalter unter der Aufgabe */
export interface LueckenVariants {
  /**
   * Stand der Wahl für diese Aufgabe (ein Hook, wird in useRoundState an derselben Stelle aufgerufen wie früher
   * useMethodPrefs/useMethodAsk/useMemo): gewählte Verfahren, „noch nie gefragt“, Rechenarten der Aufgabe.
   */
  useMethods(task: Task): { prefs: CalcMethodPrefs; ask: boolean; ops: readonly CalcOp[] };
  Question: ComponentType<{ op: CalcOp }>;
  Switch: ComponentType<{ task: Task; locked?: boolean }>;
}

/** Die Tastenfelder des Players (Zahlen, Terme, Intervalle), schwebende Hülle und Knopf für die Anordnung */
export interface LueckenPads {
  NumberPad: typeof NumberPad;
  NumberCardPad: typeof NumberCardPad;
  TermPad: typeof TermPad;
  IntervalPad: typeof IntervalPad;
  FloatingPad: typeof FloatingPad;
  /** Knopf „Tastenfeld ändern“ (Fächer ohne diese Einstellung: nichts) */
  PadLayoutButton: ComponentType<{ className?: string }>;
}

/** Ergebnis der Auflösung vor dem Prüfen: Eingaben (z. B. mit Urteil), oder nur ein Hinweis (hint: kein Versuch, nichts wird geprüft) */
export interface ResolveOutcome { inputs: GapInput[]; hint?: string }

/** asynchrone Auflösung (z. B. Anfrage an den Server); busy = Satz, solange sie läuft („Ich schaue nach …“). run darf nicht werfen. */
export interface ResolveJob { busy: string; run(): Promise<ResolveOutcome> }

/**
 * Haken vor dem Prüfen eines Schritts (optional, Merici Mathe und Merici Informatik setzen ihn nicht). Gibt es nichts aufzulösen: null.
 * Sonst entweder ein sofortiges Ergebnis oder ein asynchroner Auftrag; der Player sperrt währenddessen den Knopf,
 * verwirft die Antwort, wenn das Kind die Eingabe oder den Schritt inzwischen geändert hat, und prüft danach wie sonst (synchron).
 */
export type LueckenResolve = (step: Step, gaps: readonly AnyGap[], inputs: readonly GapInput[], force: boolean) => ResolveOutcome | ResolveJob | null;

export interface LueckenRegistration {
  nodes?: LueckenNodes;
  pads?: LueckenPads;
  /** zusätzliche Marken im Kopfband neben der Stufe (z. B. Hilfsmittel) */
  headerBadges?: ComponentType<{ task: Task }>[];
  variants?: LueckenVariants;
  /** Zeichnungen, die der Platz-Anpasser (autoFit) nicht verkleinert, als CSS-Auswahl (z. B. ".konten": Säulen werden abgelesen und gezogen) */
  fitSkip?: readonly string[];
  /** Auflösung vor dem Prüfen (Physik: Freitext „Nenne ein Gerät“); fehlt = es wird sofort geprüft */
  resolve?: LueckenResolve;
  /** eigene Spielansicht statt der Schritt-Ansicht für besondere Aufgaben (Mathe: Knobelbrett); null = gewöhnliche Aufgabe */
  spiel?(task: Task): SpielAnsicht | null;
}

export type SpielAnsicht = ComponentType<ExerciseViewProps & { host: NonNullable<ExerciseViewProps["host"]> }>;

let registered: LueckenRegistration = {};

/** Fach meldet seine Besonderheiten an (mehrfach: spätere Angaben ersetzen je Schlüssel) */
export function registerLuecken(registration: LueckenRegistration) {
  registered = { ...registered, ...registration };
}

export const lueckenNodes = (): LueckenNodes => registered.nodes ?? {};
export const lueckenBadges = (): ComponentType<{ task: Task }>[] => registered.headerBadges ?? [];
export const lueckenFitSkip = (): readonly string[] => registered.fitSkip ?? [];
export const lueckenResolve = (): LueckenResolve | undefined => registered.resolve;
export const lueckenSpiel = (task: Task): SpielAnsicht | null => registered.spiel?.(task) ?? null;
export const lueckenVariants = (): LueckenVariants | undefined => registered.variants;
export function lueckenPads(): LueckenPads {
  if (!registered.pads) throw new Error("registerLuecken: keine Tastenfelder angemeldet (pads)");
  return registered.pads;
}
