import { execute } from "./evaluate.ts";
import { parseSql } from "./parser.ts";
import { SqlError, type SqlDatabase, type SqlLimits, type SqlResult } from "./types.ts";

export * from "./types.ts";

/**
 * Runs one SELECT statement of the teaching SQL subset on `db`.
 * Throws `SqlError` with a German message for everything that is not supported
 * or wrong; the optional position is a character offset in `sql`.
 */
export function runSql(db: SqlDatabase, sql: string, limits: SqlLimits = {}): SqlResult {
  const maxLength = limits.maxLength ?? 4000;
  if (typeof sql !== "string" || !sql.trim())
    throw new SqlError("Schreibe eine Abfrage, zum Beispiel SELECT * FROM tiere.");
  if (sql.length > maxLength)
    throw new SqlError(`Die Abfrage ist zu lang (höchstens ${maxLength} Zeichen).`);
  return execute(db, parseSql(sql), limits.maxRows ?? 50_000);
}

/** „Zeile 2, Zeichen 5“ for an error position. */
export function describePosition(sql: string, position: number | undefined): string {
  if (position === undefined) return "";
  const before = sql.slice(0, position).split("\n");
  return `Zeile ${before.length}, Zeichen ${before[before.length - 1].length + 1}`;
}
