// Die eine Regel für Antippen bei Wort/Karte und Lücke/Platz (Wortspeicher im Energieflussdiagramm: flow.tsx; Kartenvorrat der Kette: kettenbau.tsx).
// Reine Funktionen ohne DOM, abgesichert in tippRegel.selftest.ts.
//
// Zustand: `held` = Wort oder Karte, die das Kind angetippt hat (gewählt); `open` = Lücke oder Platz, den das Kind angetippt hat (markiert).
// 1. Tipp auf ein Wort oder eine Karte wählt nur aus. Es legt nie von selbst ab. Ein zweiter Tipp auf dasselbe hebt die Wahl auf.
// 2. Ist eine Lücke markiert (vorher angetippt, sichtbar), legt der Tipp auf ein passendes Wort genau dort ab.
// 3. Tipp auf eine leere Lücke: mit gewähltem Wort legt er ab, sonst markiert er die Lücke (noch einmal: Markierung weg).
// 4. Tipp auf eine volle Lücke: mit gewähltem Wort ersetzt er, sonst leert er sie. Die geleerte Lücke bleibt markiert: der nächste Wort-Tipp legt dort ab
//    (ein Tipp auf die markierte leere Lücke nimmt die Markierung weg).
// 5. Passt das gewählte Wort nicht in die getippte oder markierte Lücke (reject), wird nichts geändert und keine Lücke geleert; die Auswahl UND die
//    Markierung sind danach aufgehoben (im Zustand schon enthalten), die Oberfläche schüttelt die Lücke und sagt „Das passt hier nicht.“
//    (nie ein stiller Fehlschlag, nie eine Auswahl, die der Meldung widerspricht).
// Mehrfach-Lücken (Energie an die Umgebung: mehrere Wörter in einer Lücke) bleiben nach dem Ablegen markiert, wenn das Kind sie selbst markiert hatte;
// ein Tipp auf eine volle Mehrfach-Lücke ohne Wahl markiert sie nur (zum Ergänzen), ein zweiter Tipp nimmt die Markierung weg. Wörter darin
// entfernt die Oberfläche einzeln (Tipp auf das Wort), geleert wird sie nie auf einen Schlag.

export interface TippState<I> { held: I | null; open: number | null }

export type TippEffect<I> =
  | { kind: "none" }
  | { kind: "place"; target: number; item: I; replace: boolean }
  | { kind: "clear"; target: number }
  /** gewähltes Wort passt nicht in die getippte oder markierte Lücke (Rückmeldung geben, nichts ändern) */
  | { kind: "reject"; target: number; item: I };

export interface TippResult<I> { state: TippState<I>; effect: TippEffect<I> }

export interface TippOps<I> {
  /** darf `item` in die Lücke `target`? */
  fits: (target: number, item: I) => boolean;
  /** Mehrfach-Lücke (nimmt mehrere Wörter auf)? */
  multi?: (target: number) => boolean;
}

export const TIPP_LEER = { held: null, open: null } as const;

/** Wort oder Karte angetippt */
export function tippItem<I>(state: TippState<I>, item: I, ops: TippOps<I>): TippResult<I> {
  if (state.held !== null && state.held === item) return { state: { held: null, open: state.open }, effect: { kind: "none" } };
  if (state.open !== null) {
    const target = state.open;
    if (ops.fits(target, item)) {
      const keep = ops.multi?.(target) ? target : null;
      return { state: { held: null, open: keep }, effect: { kind: "place", target, item, replace: false } };
    }
    // passt nicht in die markierte Lücke: Rückmeldung, Auswahl und Markierung fallen weg
    return { state: { held: null, open: null }, effect: { kind: "reject", target, item } };
  }
  return { state: { held: item, open: null }, effect: { kind: "none" } };
}

/** Lücke oder Platz angetippt; `filled`: enthält schon etwas */
export function tippTarget<I>(state: TippState<I>, target: number, filled: boolean, ops: TippOps<I>): TippResult<I> {
  const multi = !!ops.multi?.(target);
  if (state.held !== null) {
    if (!ops.fits(target, state.held)) return { state: { held: null, open: null }, effect: { kind: "reject", target, item: state.held } };
    return { state: { held: null, open: null }, effect: { kind: "place", target, item: state.held, replace: filled && !multi } };
  }
  if (filled) {
    if (multi) return { state: { held: null, open: state.open === target ? null : target }, effect: { kind: "none" } };
    return { state: { held: null, open: target }, effect: { kind: "clear", target } };
  }
  return { state: { held: null, open: state.open === target ? null : target }, effect: { kind: "none" } };
}
