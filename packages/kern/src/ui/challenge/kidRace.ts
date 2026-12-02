// Hinweis „knappes Rennen“ für die Karten der Kinder (Regeln aus challengeLive.tsx: isCloseRace, CLOSE_FLOOR).
// Nur Team- bzw. Klassenwerte. Der Hinweis erscheint nur, wenn der Abstand zum nächsten Konkurrenten klein ist; große Rückstände
// werden nie betont (bei großem Abstand: gar kein Hinweis).
import { isCloseRace, oneDecimal } from "./challengeLive";

export interface RaceHint { kind: "behind" | "ahead" | "tie"; text: string }

const tenth = (n: number) => Math.round(n * 10) / 10;

/** „1,3 Punkte“, „1 Aufgabe“, „3 %“ */
export const amountText = (n: number, one: string, many: string) => {
  const r = tenth(n);
  return `${Number.isInteger(r) ? String(r) : oneDecimal(r)} ${r === 1 ? one : many}`;
};

/**
 * Hinweis für den eigenen Wert gegenüber dem nächsten Konkurrenten (kleinster Abstand, bei gleichem Abstand der Vordere).
 * null = kein knappes Rennen. `fmt` formt den Abstand („1,3 Punkte“).
 */
export function raceHint(mine: number, others: { name: string; value: number }[], floor: number, fmt: (gap: number) => string): RaceHint | null {
  const me = tenth(mine);
  const close = others
    .map((other) => ({ name: other.name, value: tenth(other.value) }))
    .filter((other) => isCloseRace(me, other.value, floor))
    .sort((a, b) => Math.abs(a.value - me) - Math.abs(b.value - me) || b.value - a.value);
  const rival = close[0];
  if (!rival) return null;
  if (rival.value === me) return { kind: "tie", text: `Gleichstand mit ${rival.name}` };
  if (rival.value > me) return { kind: "behind", text: `Knapp hinter ${rival.name}, nur ${fmt(rival.value - me)}` };
  return { kind: "ahead", text: "Knapp vorn" };
}
