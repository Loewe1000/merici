// Magnete (Format „pole-magnet“, Klasse 5): Prüfung der Lücke (gap: "magnete"), Leer- und Lösungseingabe, Text für Lehrkraft und Protokoll.
// Regeln: Jeder Magnet hat einen Nord- und einen Südpol (auch jedes Bruchstück). Gleichnamige Pole stoßen sich ab, ungleichnamige ziehen sich an.
// Beim Magnetisieren richten sich die Elementarmagnete gleich aus.
import type { GapInput, GapVerdict, MagnetGap, MagnetStab } from "../types";

type MagnetInput = Extract<GapInput, { kind: "magnete" }>;
export type Pol = "N" | "S";

const POL_NAME: Record<Pol, string> = { N: "Nordpol", S: "Südpol" };

/** wirksame Lage (mit Umdrehen) */
export const nordLinksNach = (m: MagnetStab, gedreht: boolean | undefined) => (gedreht ? !m.nordLinks : m.nordLinks);
/** Pol am Polfeld k (2·i links, 2·i + 1 rechts) */
export function polAn(magnete: readonly MagnetStab[], k: number, dreh: readonly boolean[] = []): Pol {
  const i = Math.floor(k / 2);
  const nl = nordLinksNach(magnete[i]!, dreh[i]);
  return (k % 2 === 0) === nl ? "N" : "S";
}
/** ziehen sich Magnet i und i + 1 an? (rechter Pol von i gegen linken Pol von i + 1) */
export const ziehenAn = (magnete: readonly MagnetStab[], i: number, dreh: readonly boolean[] = []) => polAn(magnete, 2 * i + 1, dreh) !== polAn(magnete, 2 * i + 2, dreh);

export function zielErfuellt(gap: MagnetGap, dreh: readonly boolean[]): boolean {
  const m = gap.magnete;
  if (gap.ziel === "gleich") return m.every((x, i) => nordLinksNach(x, dreh[i]) === nordLinksNach(m[0]!, dreh[0]));
  const an = gap.ziel !== "abstossen";
  return m.slice(1).every((_, i) => ziehenAn(m, i, dreh) === an);
}

export const magnetLeer = (gap: MagnetGap): MagnetInput => ({
  kind: "magnete",
  dreh: gap.magnete.map(() => false),
  pole: (gap.gesucht ?? []).map(() => 0),
  wirkung: gap.modus === "wirkung" ? gap.magnete.slice(1).map(() => 0) : [],
});

/** eine Lösung: drehen = kleinste Zahl von Drehungen (feste Magnete bleiben), sonst die richtigen Beschriftungen bzw. Wirkungen */
export function magnetSolution(gap: MagnetGap): MagnetInput {
  const leer = magnetLeer(gap);
  if (gap.modus === "drehen") return { ...leer, dreh: drehLoesung(gap) };
  if (gap.modus === "pole") return { ...leer, pole: (gap.gesucht ?? []).map((k) => (polAn(gap.magnete, k) === "N" ? 1 : 2)) };
  return { ...leer, wirkung: gap.magnete.slice(1).map((_, i) => (ziehenAn(gap.magnete, i) ? 1 : 2)) };
}

/** alle Dreh-Kombinationen der beweglichen Magnete durchprobieren (höchstens 12 Magnete), die mit den wenigsten Drehungen gewinnt */
export function drehLoesung(gap: MagnetGap): boolean[] {
  const frei = gap.magnete.flatMap((m, i) => (m.fest ? [] : [i]));
  let best: boolean[] | null = null, bestN = Infinity;
  for (let mask = 0; mask < 1 << frei.length; mask++) {
    const dreh = gap.magnete.map(() => false);
    let n = 0;
    frei.forEach((i, b) => { if (mask & (1 << b)) { dreh[i] = true; n++; } });
    if (n < bestN && zielErfuellt(gap, dreh)) { best = dreh; bestN = n; }
  }
  if (!best) throw new Error("Magnete: Ziel mit den beweglichen Magneten nicht erreichbar");
  return best;
}

/** Name eines Magneten im Text: „Magnet 2“, bei Bruchstücken „Stück 2“ (so steht es auch am Bild) */
const nr = (gap: MagnetGap, i: number) => `${gap.form === "bruch" ? "Stück" : "Magnet"} ${i + 1}`;
/** Satzanfang „Bei Magnet 2“, bei nur einem Magneten „Beim Nagel“ (gap.name) oder „Bei diesem Magneten“ */
const bei = (gap: MagnetGap, i: number) => (gap.name ? `Beim ${gap.name}` : gap.magnete.length === 1 ? "Bei diesem Magneten" : `Bei ${nr(gap, i)}`);

// Rückmeldungen: ein Denkanstoß als Frage, nie die Polfolge, die Zahl der falschen Teile oder die Regel; die Lösung steht erst im Lösungsweg (short).
export function checkMagnetGap(gap: MagnetGap, input: MagnetInput): GapVerdict {
  const m = gap.magnete;
  if (gap.modus === "drehen") {
    const dreh = m.map((_, i) => !!input.dreh[i]);
    if (zielErfuellt(gap, dreh)) return dreh.some(Boolean) || !zielErfuellt(gap, m.map(() => false)) ? { status: "ok" } : { status: "empty" };
    if (!dreh.some(Boolean)) return { status: "empty" };
    if (gap.ziel === "gleich") {
      return { status: "error", message: "Wie liegen die Elementarmagnete in einem magnetisierten Nagel? Vergleiche mit deinem Bild.", next: "Vergleiche die Elementarmagnete nebeneinander: Wo siehst du einen Unterschied?",
        short: "Noch liegen nicht alle Elementarmagnete gleich.", code: "magnete.nicht-gleich", tag: "nicht ausgerichtet" };
    }
    const an = gap.ziel !== "abstossen";
    const i = m.slice(1).findIndex((_, k) => ziehenAn(m, k, dreh) !== an);
    const a = polAn(m, 2 * i + 1, dreh), b = polAn(m, 2 * i + 2, dreh);
    const paar = `${nr(gap, i)} und ${nr(gap, i + 1)}`;
    return an
      ? { status: "error", message: `Schau auf ${paar}. Welche Pole liegen sich dort gegenüber?`, next: "Probiere es aus: Dreh einen der beiden Magnete um. Was ändert sich zwischen ihnen?",
        short: `${paar}: Dort liegen zwei ${a === "N" ? "Nordpole" : "Südpole"} nebeneinander, sie stoßen sich ab.`, code: "magnete.stossen-ab", tag: "gleichnamig" }
      : { status: "error", message: `Schau auf ${paar}. Welche Pole liegen sich dort gegenüber?`, next: "Probiere es aus: Dreh einen der beiden Magnete um. Was ändert sich zwischen ihnen?",
        short: `${paar}: Dort liegen ein ${POL_NAME[a]} und ein ${POL_NAME[b]} nebeneinander, sie ziehen sich an.`, code: "magnete.ziehen-an", tag: "ungleichnamig" };
  }
  if (gap.modus === "pole") {
    const gesucht = gap.gesucht ?? [];
    const pole = gesucht.map((_, k) => input.pole[k] ?? 0);
    if (pole.every((p) => p === 0)) return { status: "empty" };
    if (pole.some((p) => p === 0)) return { status: "remark", message: "Beschrifte noch alle leeren Pole mit N oder S.", code: "magnete.unfertig", tag: "Pol fehlt" };
    const beschriftet = (k: number): Pol | null => {
      const g = gesucht.indexOf(k);
      return g >= 0 ? (pole[g] === 1 ? "N" : "S") : polAn(m, k);
    };
    // ein Magnet mit zwei gleichen Polen
    for (let i = 0; i < m.length; i++) {
      const l = beschriftet(2 * i), r = beschriftet(2 * i + 1);
      if (l && l === r) {
        const wo = gap.form === "bruch" ? `Bei Stück ${i + 1}` : bei(gap, i);
        return { status: "error", message: gap.form === "bruch"
          ? `${wo} stimmen die Pole nicht zusammen. Was entsteht, wenn man einen Magneten durchbricht?`
          : gap.name ? `${wo} sind beide Enden gleich beschriftet. Hat ein Magnet an beiden Enden denselben Pol?`
          : `${wo} stimmen die beiden Pole nicht zusammen. Welche Pole hat jeder Magnet?`,
        ...(gap.name && gap.form !== "bruch" ? { next: "Wo wird der Magnet beim Streichen abgehoben? Welcher Pol liegt dort, und was heißt das für das andere Ende?" } : {}),
        short: `${wo}: zwei ${l === "N" ? "Nordpole" : "Südpole"}.`, code: "magnete.zwei-gleiche", tag: "zwei gleiche Pole" };
      }
    }
    const falsch = gesucht.findIndex((k, g) => (pole[g] === 1 ? "N" : "S") !== polAn(m, k));
    if (falsch < 0) return { status: "ok" };
    if (gap.form === "bruch") return { status: "error", message: "Denk an die Bruchkante: Was würde passieren, wenn du die beiden Stücke wieder aneinanderlegst?", next: "Welche Pole sitzen an der Stelle, an der der Magnet vorher ganz war?", short: "Die Pole an der Bruchkante passen nicht zusammen.", code: "magnete.bruch", tag: "Bruchkante" };
    const andereSichtbar = gesucht.length < 2 * m.length;
    return { status: "error", message: gap.wirkungZeigen
      ? "Ziehen sich die Magnete an oder stoßen sie sich ab? Was heißt das für die Pole, die sich gegenüberliegen?"
      : andereSichtbar ? "Welche Pole sind im Bild schon eingefärbt? Passt dazu, was du eingetragen hast?" : "Welcher Pol gehört nach links, welcher nach rechts? Lies noch einmal in der Aufgabe nach.",
    short: "Mindestens ein Pol ist vertauscht.", code: "magnete.pol-falsch", tag: "Pol falsch" };
  }
  const paare = m.length - 1;
  const w = Array.from({ length: paare }, (_, i) => input.wirkung[i] ?? 0);
  if (w.every((x) => x === 0)) return { status: "empty" };
  if (w.some((x) => x === 0)) return { status: "remark", message: "Wähle noch für jedes Paar, ob sich die Magnete anziehen oder abstoßen.", code: "magnete.unfertig", tag: "Wahl fehlt" };
  const i = w.findIndex((x, k) => (x === 1) !== ziehenAn(m, k));
  if (i < 0) return { status: "ok" };
  const a = polAn(m, 2 * i + 1), b = polAn(m, 2 * i + 2);
  const paar = `${nr(gap, i)} und ${nr(gap, i + 1)}`;
  const wo = paare > 1 ? `Bei ${paar} stimmt deine Wahl nicht. ` : "";
  const gewaehlt = w[i] === 1 ? "ziehen sich an" : "stoßen sich ab";
  return a === b
    ? { status: "error", message: `${wo}Welche Pole liegen sich ${paare > 1 ? "dort" : "zwischen den beiden Magneten"} gegenüber?`, next: "Was weißt du über Pole, die sich gegenüberliegen: Wann ziehen sie sich an, wann stoßen sie sich ab?",
      short: `${paar}: Du hast „${gewaehlt}“ gewählt, aber dort liegen zwei ${a === "N" ? "Nordpole" : "Südpole"} gegenüber.`, code: "magnete.gleichnamig-abstossen", tag: "gleichnamig" }
    : { status: "error", message: `${wo}Welche Pole liegen sich ${paare > 1 ? "dort" : "zwischen den beiden Magneten"} gegenüber?`, next: "Was weißt du über Pole, die sich gegenüberliegen: Wann ziehen sie sich an, wann stoßen sie sich ab?",
      short: `${paar}: Du hast „${gewaehlt}“ gewählt, aber dort liegen ein ${POL_NAME[a]} und ein ${POL_NAME[b]} gegenüber.`, code: "magnete.ungleichnamig-anziehen", tag: "ungleichnamig" };
}

const reihe = (magnete: readonly MagnetStab[], dreh: readonly boolean[] = []) => magnete.map((x, i) => (nordLinksNach(x, dreh[i]) ? "[N S]" : "[S N]")).join(" ");

/** Text der Aufgabe (Lehrkraft, KI, Protokoll); mark umschließt eine Antwort */
export function magnetText(gap: MagnetGap | undefined, magnete: readonly MagnetStab[] | undefined, mark: (answer: string) => string): string {
  if (!gap) return `Magnete: ${reihe(magnete ?? [])}`;
  if (gap.modus === "drehen") {
    const loes = drehLoesung(gap);
    return `Magnete: ${reihe(gap.magnete)}; Ziel: ${gap.ziel === "gleich" ? "alle gleich ausgerichtet" : gap.ziel === "abstossen" ? "alle stoßen sich ab" : "alle ziehen sich an"}; umdrehen: ${mark(loes.flatMap((d, i) => (d ? [String(i + 1)] : [])).join(", ") || "keinen")}`;
  }
  if (gap.modus === "pole") {
    return `Magnete: ${gap.magnete.map((_, i) => [2 * i, 2 * i + 1].map((k) => ((gap.gesucht ?? []).includes(k) ? mark(polAn(gap.magnete, k)) : polAn(gap.magnete, k))).join(" ")).map((x) => `[${x}]`).join(" ")}`;
  }
  return `Magnete: ${reihe(gap.magnete)}; Wirkung je Paar: ${gap.magnete.slice(1).map((_, i) => mark(ziehenAn(gap.magnete, i) ? "ziehen sich an" : "stoßen sich ab")).join(", ")}`;
}
