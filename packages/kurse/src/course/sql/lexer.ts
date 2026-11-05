import { SqlError } from "./types.ts";

export interface Token {
  kind: "num" | "str" | "id" | "qid" | "op" | "eof";
  /** Source text; for strings and quoted names the decoded content. */
  text: string;
  /** Upper-case text of an unquoted identifier or operator. */
  upper: string;
  pos: number;
  end: number;
}

const IDENT_START = /[\p{L}_]/u;
const IDENT_PART = /[\p{L}\p{N}_$]/u;
const OPERATORS = ["<>", "!=", "<=", ">=", "==", "||", "(", ")", ",", ".", "*", ";", "=", "<", ">", "+", "-", "/", "%"];

export function lex(sql: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const push = (kind: Token["kind"], text: string, pos: number, end: number) =>
    tokens.push({ kind, text, upper: kind === "id" || kind === "op" ? text.toUpperCase() : text, pos, end });
  while (i < sql.length) {
    const c = sql[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (c === "-" && sql[i + 1] === "-") {
      while (i < sql.length && sql[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && sql[i + 1] === "*") {
      const close = sql.indexOf("*/", i + 2);
      if (close < 0)
        throw new SqlError("Der Kommentar ab /* wird nie mit */ beendet.", i);
      i = close + 2;
      continue;
    }
    if (c === "'" || c === '"') {
      const start = i;
      let text = "";
      i++;
      for (;;) {
        if (i >= sql.length)
          throw new SqlError(
            c === "'"
              ? "Der Text ab dieser Stelle ist nicht geschlossen – es fehlt ein einfaches Anführungszeichen (')."
              : "Der Name in Anführungszeichen ist nicht geschlossen – es fehlt ein \".",
            start,
          );
        if (sql[i] === c) {
          if (sql[i + 1] === c) {
            text += c;
            i += 2;
            continue;
          }
          i++;
          break;
        }
        text += sql[i++];
      }
      push(c === "'" ? "str" : "qid", text, start, i);
      continue;
    }
    if (/\d/.test(c) || (c === "." && /\d/.test(sql[i + 1] ?? ""))) {
      const m = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(sql.slice(i))!;
      if (IDENT_START.test(sql[i + m[0].length] ?? ""))
        throw new SqlError(
          `„${m[0]}${sql[i + m[0].length]}…“ ist weder eine Zahl noch ein Name. Namen dürfen nicht mit einer Ziffer beginnen.`,
          i,
        );
      push("num", m[0], i, i + m[0].length);
      i += m[0].length;
      continue;
    }
    if (IDENT_START.test(c)) {
      const start = i;
      while (i < sql.length && IDENT_PART.test(sql[i])) i++;
      push("id", sql.slice(start, i), start, i);
      continue;
    }
    const op = OPERATORS.find((o) => sql.startsWith(o, i));
    if (!op) {
      const hint =
        c === "“" || c === "”" || c === "„"
          ? " Texte stehen in einfachen geraden Anführungszeichen: 'Text'."
          : c === "!" || c === "|" || c === "&"
            ? " Meintest du != bzw. ||?"
            : "";
      throw new SqlError(`Das Zeichen „${c}“ kennt SQL hier nicht.${hint}`, i);
    }
    push("op", op, i, i + op.length);
    i += op.length;
  }
  push("eof", "", sql.length, sql.length);
  return tokens;
}
