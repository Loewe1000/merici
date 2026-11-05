// Histogramm und Boxplot (Klasse 11): Prüfung der gezogenen Säulen bzw. Marken, Startlagen, Musterlösungen.
// Reine Logik ohne React (auch vom Selbsttest genutzt).
import type { BoxplotGap, GapVerdict, HistGap } from "@app/src/content/types";

const EPS = 1e-9;

// ---------------------------------------------------------------------------
// Histogramm

export const histSnap = (gap: HistGap, yStep: number) => gap.snap ?? yStep;
export const histFixed = (gap: HistGap, index: number): number | null => gap.fixed?.[index] ?? null;

/** Klassen, deren Säule falsch ist (nicht gezogene zählen als Höhe 0); feste Säulen sind immer richtig */
export function histWrong(gap: HistGap, values: readonly (number | null)[]): number[] {
  const tolerance = (gap.tolerance ?? 0) + EPS;
  const wrong: number[] = [];
  gap.answer.forEach((want, index) => {
    if (histFixed(gap, index) !== null) return;
    if (Math.abs((values[index] ?? 0) - want) > tolerance) wrong.push(index);
  });
  return wrong;
}

export function checkHistGap(gap: HistGap, values: readonly (number | null)[]): GapVerdict {
  const free = gap.answer.map((_, index) => index).filter((index) => histFixed(gap, index) === null);
  if (free.every((index) => values[index] === null || values[index] === undefined)) return { status: "empty" };
  const wrong = histWrong(gap, values);
  if (wrong.length === 0) return { status: "ok" };
  if (wrong.some((index) => (values[index] ?? null) === null && gap.answer[index] > 0)) {
    return { status: "error", message: "Bei mindestens einer Klasse fehlt noch die Säule.", code: "hist.fehlt", tag: "Säule fehlt" };
  }
  const tolerance = (gap.tolerance ?? 0) + EPS;
  if (gap.naive && free.every((index) => Math.abs((values[index] ?? 0) - gap.naive![index]) <= tolerance)) {
    return { status: "error", message: "Die Höhe ist die Häufigkeitsdichte, nicht die Häufigkeit. Teile die Häufigkeit durch die Klassenbreite.", code: "hist.haeufigkeit", tag: "Häufigkeit statt Dichte" };
  }
  return { status: "error", message: wrong.length === 1 ? "Eine Säule ist noch nicht richtig." : `${wrong.length} Säulen sind noch nicht richtig.`, code: "hist.saeule" };
}

// ---------------------------------------------------------------------------
// Boxplot

export const BOX_KEYS = ["min", "q1", "median", "q3", "max"] as const;
export const BOX_NAMES = ["Min", "Q₁", "Median", "Q₃", "Max"] as const;
export const boxAnswer = (gap: BoxplotGap): number[] => BOX_KEYS.map((key) => gap.answer[key]);
export const boxSnap = (gap: BoxplotGap, axisStep: number) => gap.snap ?? axisStep;

/** Startlage der fünf Marken: gleichmäßig verteilt, auf das Raster gerundet (verrät nichts) */
export function boxStart(axis: { min: number; max: number }, snap: number): number[] {
  const span = axis.max - axis.min;
  return [1, 2, 3, 4, 5].map((k) => Number((axis.min + Math.round((span * k) / 6 / snap) * snap).toPrecision(12)));
}

export function checkBoxplotGap(gap: BoxplotGap, values: readonly number[] | null): GapVerdict {
  if (!values) return { status: "empty" };
  const want = boxAnswer(gap);
  const tolerance = (gap.tolerance ?? 0) + EPS;
  const close = (a: number, b: number) => Math.abs(a - b) <= tolerance;
  const ordered = values.every((v, i) => i === 0 || v >= values[i - 1] - EPS);
  if (!ordered) {
    const sorted = [...values].sort((a, b) => a - b);
    if (sorted.every((v, i) => close(v, want[i]))) {
      return { status: "error", message: "Die Werte stimmen, aber die Marken sind vertauscht: Von links nach rechts stehen Min, Q₁, Median, Q₃, Max.", code: "box.vertauscht", tag: "vertauscht" };
    }
    return { status: "error", message: "Die Marken müssen von links nach rechts in der Reihenfolge Min, Q₁, Median, Q₃, Max stehen.", code: "box.reihenfolge", tag: "Reihenfolge" };
  }
  const wrong = values.map((v, i) => (close(v, want[i]) ? -1 : i)).filter((i) => i >= 0);
  if (wrong.length === 0) return { status: "ok" };
  const [min, q1, median, q3, max] = values;
  const a = gap.answer;
  const outs = gap.outliers ?? [];
  if (outs.length && (outs.some((o) => o > a.max && close(max, Math.max(...outs))) || outs.some((o) => o < a.min && close(min, Math.min(...outs))))) {
    return { status: "error", message: "Ausreißer gehören nicht an die Antennen: Die Antenne endet beim größten bzw. kleinsten Wert, der kein Ausreißer ist.", code: "box.ausreisser", tag: "Ausreißer" };
  }
  if (wrong.includes(2) && close(median, (min + max) / 2) && !close(a.median, (a.min + a.max) / 2)) {
    return { status: "error", message: "Der Median liegt nicht in der Mitte zwischen Min und Max, sondern beim mittleren Wert der geordneten Daten.", code: "box.mitte", tag: "Median = Mitte" };
  }
  if ((wrong.includes(1) || wrong.includes(3)) && close(q1, min + (max - min) / 4) && close(q3, min + (3 * (max - min)) / 4) && !(close(a.q1, q1) && close(a.q3, q3))) {
    return { status: "error", message: "Die Quartile liegen nicht bei einem Viertel der Spannweite, sondern beim mittleren Wert der unteren bzw. oberen Hälfte der Daten.", code: "box.viertel", tag: "Quartile = Viertel" };
  }
  return { status: "error", message: wrong.length === 1 ? "Eine Marke stimmt noch nicht." : `${wrong.length} Marken stimmen noch nicht.`, code: "box.marke" };
}
