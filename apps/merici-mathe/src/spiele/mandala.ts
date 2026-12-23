// Mandala-Maler (Klasse 6, Kapitel 5 Symmetrie): Das Kind färbt Kästchen, die App spiegelt oder dreht jedes Kästchen live mit.
// Aufgabe: ein Vorbild nachbauen, und zwar mit höchstens so vielen eigenen Tipps, wie das Vorbild „Grundbausteine“ hat.
// Das geht nur mit der richtigen Symmetrie. Ein Tipp zählt, wenn er neue Kästchen färbt. Den letzten Tipp kann man sofort
// zurücknehmen (Vertipper). Älteres Löschen gibt nichts zurück, ein neuer Anfang kostet ein Herz.
// Stufe 1: zwei Symmetrien zur Auswahl, das Vorbild entscheidet (Achse, zwei Achsen, Punkt). Stufe 2: das Kind wählt die Symmetrie, auch Vierteldrehung.
// Stufe 3: größeres Feld, auch Spiegelung an der Diagonalen.
import { ganz, misch, waehle, type Rnd, type Stufe } from "./hilfen-k6";

export type Modus = "V" | "H" | "VH" | "P" | "R4" | "D";
export const MODI: Record<Modus, { name: string; kurz: string }> = {
  V: { name: "Eine senkrechte Achse", kurz: "Achse senkrecht" },
  H: { name: "Eine waagerechte Achse", kurz: "Achse waagerecht" },
  VH: { name: "Zwei Achsen (senkrecht und waagerecht)", kurz: "Zwei Achsen" },
  P: { name: "Punktspiegelung (halbe Drehung)", kurz: "Punktspiegelung" },
  R4: { name: "Drehung um 90° (vierfach)", kurz: "Vierteldrehung" },
  D: { name: "Eine Diagonale als Achse", kurz: "Diagonale Achse" },
};
export const ALLE_MODI = Object.keys(MODI) as Modus[];

/** Bildkästchen eines Kästchens (r, c) in einem n×n-Feld, ohne das Kästchen selbst doppelt */
export function bilder(modus: Modus, n: number, r: number, c: number): [number, number][] {
  const m = n - 1;
  const alle: [number, number][] = (() => {
    switch (modus) {
      case "V": return [[r, c], [r, m - c]];
      case "H": return [[r, c], [m - r, c]];
      case "VH": return [[r, c], [r, m - c], [m - r, c], [m - r, m - c]];
      case "P": return [[r, c], [m - r, m - c]];
      case "R4": return [[r, c], [c, m - r], [m - r, m - c], [m - c, r]];
      case "D": return [[r, c], [c, r]];
    }
  })();
  const seen = new Set<number>();
  return alle.filter(([a, b]) => { const k = a * n + b; if (seen.has(k)) return false; seen.add(k); return true; });
}
export const bahn = (modus: Modus, n: number, i: number): number[] => bilder(modus, n, Math.floor(i / n), i % n).map(([r, c]) => r * n + c);

/** Anzahl der Grundbausteine (Bahnen), aus denen die Zellenmenge besteht, oder null, wenn sie nicht zur Symmetrie passt */
export function bahnenZahl(modus: Modus, n: number, zellen: ReadonlySet<number>): number | null {
  const gesehen = new Set<number>();
  let k = 0;
  for (const i of zellen) {
    if (gesehen.has(i)) continue;
    const b = bahn(modus, n, i);
    if (!b.every((j) => zellen.has(j))) return null;
    b.forEach((j) => gesehen.add(j));
    k++;
  }
  return k;
}

/** Symmetrie für den Erfolgssatz und die Probe: die gewählte nur, wenn das Vorbild sie wirklich hat, sonst die des Vorbilds.
 *  (Das Kind kann die Wahl zwischen den Tipps wechseln, die zuletzt gewählte muss nicht passen.) */
export const probeModus = (wahl: Modus, n: number, zellen: ReadonlySet<number>, vorbild: Modus): Modus => (bahnenZahl(wahl, n, zellen) === null ? vorbild : wahl);

/** Was aus der Symmetrie gleich mit folgt (nur Sätze, die immer gelten) */
export const FOLGT: Partial<Record<Modus, string>> = {
  VH: "Darum ist es auch punktsymmetrisch: Eine halbe Drehung ändert nichts.",
  R4: "Darum ist es auch punktsymmetrisch: Zwei Vierteldrehungen sind eine halbe.",
};

/** Beste Symmetrie des Vorbilds: die mit den wenigsten Grundbausteinen. Bei Gleichstand gewinnt `bevorzugt`. */
export function besteSymmetrie(n: number, zellen: ReadonlySet<number>, bevorzugt?: Modus): { modus: Modus; bausteine: number } {
  let best: { modus: Modus; bausteine: number } | null = null;
  for (const m of ALLE_MODI) {
    const k = bahnenZahl(m, n, zellen);
    if (k === null) continue;
    if (!best || k < best.bausteine || (k === best.bausteine && m === bevorzugt)) best = { modus: m, bausteine: k };
  }
  return best as { modus: Modus; bausteine: number };
}

export interface MandalaRunde {
  n: number;
  zellen: ReadonlySet<number>;
  /** die Symmetrie des Vorbilds (in Stufe 1 wird sie gezeigt) */
  modus: Modus;
  /** erlaubte Tipps = Zahl der Grundbausteine */
  tipps: number;
  waehlbar: Modus[];
}

const MODI_STUFE: Record<Stufe, Modus[]> = { 1: ["V", "H", "VH", "P"], 2: ["V", "H", "VH", "P", "R4"], 3: ["V", "H", "VH", "P", "R4", "D"] };
const FELD: Record<Stufe, number> = { 1: 6, 2: 8, 3: 8 };
const BAUSTEINE: Record<Stufe, [number, number]> = { 1: [2, 3], 2: [3, 4], 3: [4, 5] };

export function mandalaRunde(stufe: Stufe, rnd: Rnd): MandalaRunde {
  const n = FELD[stufe];
  const waehlbar = MODI_STUFE[stufe];
  for (let versuch = 0; versuch < 500; versuch++) {
    // in Stufe 3 öfter die schwierigen Symmetrien
    const gewuenscht = stufe === 3 && rnd() < 0.6 ? waehle(rnd, ["R4", "D", "P"] as Modus[]) : waehle(rnd, waehlbar);
    const k = ganz(rnd, ...BAUSTEINE[stufe]);
    const zellen = new Set<number>();
    // k verschiedene Grundbausteine färben, jeder mit seiner ganzen Bahn
    for (let i = 0; i < 80 && bahnenAnzahl(gewuenscht, n, zellen) < k; i++) bahn(gewuenscht, n, ganz(rnd, 0, n * n - 1)).forEach((j) => zellen.add(j));
    if (bahnenAnzahl(gewuenscht, n, zellen) !== k) continue;
    const best = besteSymmetrie(n, zellen, gewuenscht);
    // Vorbild darf nicht fast leer oder fast voll sein, und die gewünschte Symmetrie soll die beste sein
    if (best.modus !== gewuenscht || best.bausteine < 2) continue;
    if (zellen.size > n * n * 0.6 || zellen.size < 6) continue;
    // Stufe 1: nur zwei Symmetrien zur Auswahl (die richtige und eine andere), in zufälliger Reihenfolge
    const auswahl = stufe === 1 ? misch(rnd, [gewuenscht, waehle(rnd, waehlbar.filter((m) => m !== gewuenscht))]) : waehlbar;
    return { n, zellen, modus: gewuenscht, tipps: best.bausteine, waehlbar: auswahl };
  }
  throw new Error("Kein Mandala gefunden");
}
const bahnenAnzahl = (modus: Modus, n: number, zellen: ReadonlySet<number>) => bahnenZahl(modus, n, zellen) ?? 99;

/** Ein Tipp auf Kästchen i: ist es gefärbt, werden alle Bildkästchen gelöscht (zählt nicht), sonst alle gefärbt (zählt als Tipp) */
export function tippe(modus: Modus, n: number, zellen: ReadonlySet<number>, i: number): { zellen: Set<number>; zaehlt: boolean } {
  const neu = new Set(zellen);
  const b = bahn(modus, n, i);
  if (zellen.has(i)) { b.forEach((j) => neu.delete(j)); return { zellen: neu, zaehlt: false }; }
  b.forEach((j) => neu.add(j));
  return { zellen: neu, zaehlt: true };
}
/** Das Bild des Kindes: Farbe, gezählte Tipps und die Kästchen des letzten Tipps (solange er zurückgenommen werden darf) */
export interface Stand { zellen: ReadonlySet<number>; tipps: number; letzter: readonly number[] | null }
export const LEER: Stand = { zellen: new Set(), tipps: 0, letzter: null };
export type ZugArt = "gefaerbt" | "zurueck" | "geloescht" | "voll";

/** Antippen mit Zählung: Ein Tipp auf ein Kästchen des letzten Tipps nimmt ihn zurück und schenkt ihn wieder.
 *  Sind `max` Tipps verbraucht, geht nur noch das Zurücknehmen. */
export function zug(modus: Modus, n: number, max: number, s: Stand, i: number): Stand & { art: ZugArt } {
  if (s.letzter?.includes(i)) {
    const zellen = new Set(s.zellen);
    s.letzter.forEach((j) => zellen.delete(j));
    return { zellen, tipps: s.tipps - 1, letzter: null, art: "zurueck" };
  }
  if (s.tipps >= max) return { ...s, art: "voll" };
  const t = tippe(modus, n, s.zellen, i);
  if (!t.zaehlt) return { zellen: t.zellen, tipps: s.tipps, letzter: null, art: "geloescht" };
  return { zellen: t.zellen, tipps: s.tipps + 1, letzter: [...t.zellen].filter((j) => !s.zellen.has(j)), art: "gefaerbt" };
}

export const gleichZellen = (a: ReadonlySet<number>, b: ReadonlySet<number>) => a.size === b.size && [...a].every((i) => b.has(i));
export const unterschied = (a: ReadonlySet<number>, b: ReadonlySet<number>) => [...a].filter((i) => !b.has(i)).length + [...b].filter((i) => !a.has(i)).length;

/** Meldung beim neuen Anfang: je nachdem, ob die Symmetrie richtig gewählt war (verrät sie nicht) */
export const MANDALA_RICHTIG_GEWAEHLT = [
  "Die Symmetrie passt. Suche im Vorbild die Kästchen, die zusammengehören.",
  "Die Symmetrie passt, aber Kästchen fehlen oder stören.",
];
export const MANDALA_FALSCH_GEWAEHLT = [
  "Prüfe die Hilfslinien: Spiegeln oder drehen sich die Kästchen so?",
  "Diese Symmetrie trifft das Vorbild nicht.",
];
export const falschMeldung = (rnd: Rnd, richtigGewaehlt: boolean) => misch(rnd, richtigGewaehlt ? MANDALA_RICHTIG_GEWAEHLT : MANDALA_FALSCH_GEWAEHLT)[0];
