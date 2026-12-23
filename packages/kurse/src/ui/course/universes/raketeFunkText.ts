/** Texte des Funkraums: Zeilenumbruch, Zeilen des Papierstreifens und der Röhrenanzeige, Beschriftung der Bits. */
import type { Value } from "../../../course/engine";
import type { FunkKind } from "../../../course/universes/rakete";

/** Höchstens so viele Zeichen je Zeile */
export const PER_ROW = 14;
const HAMMING_ROLES = ["p1", "p2", "d1", "p4", "d2", "d3", "d4"];

interface TextRow {
  start: number;
  text: string;
}

/** Bricht einen Text in Zeilen (Wörter bleiben ganz); `start` ist der Index des ersten Zeichens. */
export function wrapText(text: string, perRow: number): TextRow[] {
  const balanced = (chunk: string, offset: number): TextRow[] => {
    const rows = Math.ceil(chunk.length / perRow);
    const per = Math.ceil(chunk.length / rows);
    return Array.from({ length: rows }, (_, i) => ({
      start: offset + i * per,
      text: chunk.slice(i * per, (i + 1) * per),
    }));
  };
  if (text.length <= perRow) return [{ start: 0, text }];
  if (!text.includes(" ")) return balanced(text, 0);
  const rows: TextRow[] = [];
  let line: TextRow | null = null;
  let cursor = 0;
  for (const word of text.split(" ")) {
    if (word.length > perRow) {
      if (line) rows.push(line);
      line = null;
      rows.push(...balanced(word, cursor));
    } else if (line && line.text.length + 1 + word.length <= perRow) {
      line.text += ` ${word}`;
    } else {
      if (line) rows.push(line);
      line = { start: cursor, text: word };
    }
    cursor += word.length + 1;
  }
  if (line) rows.push(line);
  return rows;
}

export const shortText = (value: Value): string =>
  typeof value === "string"
    ? value
    : typeof value === "boolean"
      ? value
        ? "WAHR"
        : "FALSCH"
      : Array.isArray(value)
        ? JSON.stringify(value)
        : String(value);

export interface OutputLine {
  text: string;
  /** Zahlen werden am Stück gezeichnet, Texte Zeichen für Zeichen im Raster. */
  numbers: boolean;
}

/** Zeilen der Röhrenanzeige: Zahlen stehen nebeneinander, Texte beginnen eine neue Zeile. */
export function outputLines(output: Value[], typed: number): OutputLine[] {
  const lines: OutputLine[] = [];
  output.forEach((value, i) => {
    let text = shortText(value);
    if (i === output.length - 1) text = text.slice(0, typed);
    if (typeof value === "number") {
      const last = lines.at(-1);
      if (last?.numbers) last.text += ` · ${text}`;
      else lines.push({ text, numbers: true });
    } else {
      for (const row of wrapText(text, PER_ROW))
        lines.push({ text: row.text, numbers: false });
    }
  });
  return lines;
}

/** Papierstreifen: Häufigkeiten mit ihren Buchstaben, Hamming-Nachrichten je Block eine Zeile. */
export function stripRows(
  kind: FunkKind,
  inputs: Value[],
): { message: string; rows: TextRow[] } {
  if (kind === "huffTree" || kind === "huffLengths") {
    const [e, n, a, t] = inputs.map(String);
    const rows = [`E ${e} · N ${n}`, `A ${a} · T ${t}`];
    return {
      message: rows.join(" · "),
      rows: [
        { start: 0, text: rows[0] },
        { start: rows[0].length + 3, text: rows[1] },
      ],
    };
  }
  const message = String(inputs.at(-1) ?? "");
  if (kind === "hammingMessage")
    return {
      message,
      rows: [0, 7, 14].map((start) => ({
        start,
        text: message.slice(start, start + 7),
      })),
    };
  return { message, rows: wrapText(message, PER_ROW) };
}

/** Beschriftung unter jedem Bit der Hamming-Aufgaben: Position und Rolle. */
export function bitLabel(kind: FunkKind, index: number): string {
  if (kind === "hammingEncode") return `d${index + 1}`;
  if (
    kind === "hammingSyndrome" ||
    kind === "hammingFix" ||
    kind === "hammingMessage"
  )
    return `${(index % 7) + 1} ${HAMMING_ROLES[index % 7]}`;
  return "";
}
