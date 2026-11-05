/**
 * Contract of Nutrotto's teaching SQL interpreter (a SQLite-compatible subset).
 * The interpreter is pure TypeScript, deterministic, and runs identically in
 * the browser and on the server. Every clause yields an intermediate table so
 * views can show how a query is evaluated step by step.
 */
export type SqlValue = number | string | null;

export interface SqlTable {
  name: string;
  columns: string[];
  rows: SqlValue[][];
  /** Optional schema hints shown to learners. */
  primaryKey?: string;
  foreignKeys?: { column: string; references: { table: string; column: string } }[];
}

export interface SqlDatabase {
  tables: SqlTable[];
}

export type SqlClause =
  | "FROM"
  | "JOIN"
  | "WHERE"
  | "GROUP BY"
  | "HAVING"
  | "SELECT"
  | "DISTINCT"
  | "ORDER BY"
  | "LIMIT";

/** Where an intermediate row came from: one source row per involved table. */
export type SqlOrigin = { table: string; row: number }[];

export interface SqlStage {
  clause: SqlClause;
  /** One German sentence, e.g. „WHERE behält 4 von 12 Zeilen.“ */
  description: string;
  /** Column labels of the intermediate table (qualified as tabelle.spalte before SELECT). */
  columns: string[];
  rows: SqlValue[][];
  /** Parallel to rows: provenance of every intermediate row. */
  origins: SqlOrigin[];
  /** GROUP BY only: row indexes of `rows` that form each group. */
  groups?: number[][];
  /** Set when `rows` was cut to the first rows for display: the full length of the intermediate table. */
  total?: number;
}

export interface SqlResult {
  columns: string[];
  rows: SqlValue[][];
  stages: SqlStage[];
  /** True when the query has ORDER BY (row order is then part of the result). */
  ordered: boolean;
}

export class SqlError extends Error {
  /** Character offset in the query, if known. */
  readonly position?: number;
  constructor(message: string, position?: number) {
    super(message);
    this.name = "SqlError";
    this.position = position;
  }
}

export interface SqlLimits {
  /** Maximum rows of any intermediate table (default 50000). */
  maxRows?: number;
  /** Maximum query length in characters (default 4000). */
  maxLength?: number;
}
