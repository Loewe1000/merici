import { parseSql, type Expr, type SelectStmt } from "../../../course/sql/parser";
import type { SqlStage, SqlTable, SqlValue } from "../../../course/sql/types";

/** Welche Spalten eine Klausel wirklich benutzt: Die Ansicht hebt sie hervor und klappt bei breiten Tabellen die übrigen zusammen. */

/** Spaltennamen einer Stufe ohne Tabellenvorsatz („tiere.name“ -> „name“). */
export const bare = (label: string) => label.slice(label.lastIndexOf(".") + 1);

export function lies(query: string): SelectStmt | null {
  try {
    return parseSql(query);
  } catch {
    return null;
  }
}

/** Ausdruck ohne Textstellen, zum Vergleichen („COUNT(*)“ in HAVING und in SELECT). */
const form = (e: Expr) => JSON.stringify(e, (key, value) => (key === "pos" ? undefined : typeof value === "string" ? value.toLowerCase() : value));

/** Spalten der Tabelle `columns`, die in den Ausdrücken vorkommen, in der Reihenfolge der Abfrage. */
function find(stmt: SelectStmt, exprs: (Expr | undefined)[], columns: string[]): number[] {
  const low = columns.map((c) => c.toLowerCase());
  const found: number[] = [];
  const walk = (e: Expr, depth = 0): void => {
    // Nach SELECT heißt eine Spalte wie im Ergebnis (Alias oder Text des Ausdrucks).
    const item = stmt.items.find((i) => i.expr && form(i.expr) === form(e));
    const out = item && low.indexOf((item.alias ?? item.text).toLowerCase());
    if (out !== undefined && out >= 0) return void found.push(out);
    switch (e.k) {
      case "col": {
        const name = e.name.toLowerCase();
        const at = low.findIndex((c) => (e.table ? c === `${e.table.toLowerCase()}.${name}` : c === name || bare(c) === name));
        const alias = at < 0 && !e.table && depth < 3 ? stmt.items.find((i) => i.alias?.toLowerCase() === name)?.expr : undefined;
        if (at >= 0) found.push(at);
        else if (alias) walk(alias, depth + 1);
        return;
      }
      case "un":
      case "isnull":
        return walk(e.e, depth);
      case "bin":
        walk(e.l, depth);
        return walk(e.r, depth);
      case "like":
        walk(e.e, depth);
        return walk(e.p, depth);
      case "in":
        return [e.e, ...e.list].forEach((x) => walk(x, depth));
      case "between":
        return [e.e, e.lo, e.hi].forEach((x) => walk(x, depth));
      case "fn":
        return e.args.forEach((x) => walk(x, depth));
    }
  };
  for (const e of exprs) if (e) walk(e);
  return [...new Set(found)];
}

/** Spalten, um die es in der Stufe `index` geht: die verglichenen, gefilterten, gruppierten oder sortierten. */
export function pruefSpalten(stmt: SelectStmt | null, stages: SqlStage[], index: number, columns = stages[index].columns): number[] {
  if (!stmt) return [];
  switch (stages[index].clause) {
    case "JOIN":
      return find(stmt, [stmt.joins[stages.slice(0, index).filter((s) => s.clause === "JOIN").length]?.on], columns);
    case "WHERE":
      return find(stmt, [stmt.where], columns);
    case "GROUP BY":
      return find(stmt, stmt.groupBy.map((g) => g.expr), columns);
    case "HAVING":
      return find(stmt, [stmt.having], columns);
    case "ORDER BY":
      return find(stmt, stmt.orderBy.map((o) => o.expr), columns);
    default:
      return [];
  }
}

/** Alle Spalten, die irgendwo in der Abfrage stehen. */
function genutzt(stmt: SelectStmt, columns: string[]): Set<number> {
  const stars = stmt.items.flatMap((item) =>
    item.star ? columns.map((_, c) => c) : item.tableStar ? columns.flatMap((c, i) => (c.toLowerCase().startsWith(`${item.tableStar!.toLowerCase()}.`) ? [i] : [])) : [],
  );
  const exprs = [...stmt.items.map((i) => i.expr), ...stmt.joins.map((j) => j.on), stmt.where, ...stmt.groupBy.map((g) => g.expr), stmt.having, ...stmt.orderBy.map((o) => o.expr)];
  return new Set([...stars, ...find(stmt, exprs, columns)]);
}

/** Sichtbare Spalte (Nummer) oder zusammengeklappte Spalten (Liste). */
export type Sicht = number | number[];

/**
 * Zusammengeklappte Ansicht einer breiten Tabelle, je Herkunft höchstens ein Falz am Ende. Stufe 1 behält alle Spalten der Abfrage,
 * Stufe 2 nur die geprüften und je Tabelle eine sprechende (Name, Futter …), Stufe 3 lässt die sprechende neben einer geprüften weg.
 */
export function falten(stmt: SelectStmt | null, columns: string[], parts: { from: number; span: number }[], pruef: number[], stufe: number): Sicht[] {
  if (stufe === 0 || !stmt) return columns.map((_, c) => c);
  const used = genutzt(stmt, columns);
  return parts.flatMap(({ from, span }, p) => {
    const all = Array.from({ length: span }, (_, i) => from + i);
    const spricht = all.find((c) => used.has(c) && !pruef.includes(c) && !/(^|_)id$/i.test(bare(columns[c])));
    const knapp = stufe > 2 && p < parts.length - 1 && all.some((c) => pruef.includes(c));
    const keep = all.filter((c) => pruef.includes(c) || (stufe === 1 ? used.has(c) : c === spricht && !knapp));
    const rest = all.filter((c) => !keep.includes(c));
    return rest.length ? [...keep, rest] : keep;
  });
}

/**
 * Zusammengeklappte Ansicht eines Karteiblatts: Stufe 1 behält Schlüssel und alle Spalten der Abfrage, Stufe 2 (nur neben anderen
 * Tabellen) die Schlüssel mit Faden und eine sprechende Spalte. Der Falz steht am Ende.
 */
export function faltenKarte(stmt: SelectStmt | null, table: SqlTable, faeden: Set<string> | undefined, stufe: number): Sicht[] {
  const all = table.columns.map((_, c) => c);
  if (stufe === 0 || !stmt) return all;
  // Eine Tabelle kann mehrmals in der Abfrage stehen (Selbstverbund), jedes Mal unter eigenem Kurznamen.
  const namen = [stmt.from, ...stmt.joins.map((j) => j.table)].filter((t) => t?.name.toLowerCase() === table.name.toLowerCase()).map((t) => t!.alias ?? t!.name);
  if (!namen.length) return all;
  const used = new Set(namen.flatMap((name) => [...genutzt(stmt, table.columns.map((c) => `${name}.${c}`))]));
  const key = (c: number) => !!faeden?.has(`${table.name}.${table.columns[c]}`);
  const spricht = all.find((c) => used.has(c) && !key(c) && !/(^|_)id$/i.test(table.columns[c]));
  const keep = all.filter((c) => key(c) || (stufe === 1 ? used.has(c) || table.columns[c] === table.primaryKey : c === spricht));
  const rest = all.filter((c) => !keep.includes(c));
  return keep.length && rest.length > 1 ? [...keep, rest] : all;
}

/** Geschätzte Breite einer Tabelle in Schriftgrößen (em): längster Eintrag je Spalte plus Rand. */
export const breiteEm = (columns: string[], rows: SqlValue[][]): number =>
  columns.reduce((sum, name, c) => {
    const bild = bare(name) === "art" ? 1.9 : 0;
    return sum + 1.65 + Math.max(name.length * 0.54, ...rows.map((row) => String(row[c] ?? "NULL").length * 0.55 + bild));
  }, 1.1);

/** Zahlenspalten stehen rechtsbündig, auch ihre Überschrift und NULL. */
export const zahlSpalten = (columns: string[], rows: SqlValue[][]): boolean[] =>
  columns.map((_, c) => typeof rows.find((row) => row[c] !== null)?.[c] === "number");
