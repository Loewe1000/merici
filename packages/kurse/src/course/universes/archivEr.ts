import type { SqlDatabase, SqlTable } from "../sql/types.ts";

/**
 * ER-Übersicht der Naturstation, abgeleitet aus Primär- und Fremdschlüsseln.
 * - Eine Tabelle mit genau einem Fremdschlüssel ist eine Entität; der Fremdschlüssel
 *   ist die Umsetzung einer 1:n-Beziehung (1-Seite = referenzierte Tabelle).
 * - Eine Tabelle mit mindestens zwei Fremdschlüsseln ist die Zwischentabelle
 *   einer n:m-Beziehung zwischen den beiden referenzierten Tabellen.
 * - Eine Tabelle ohne Fremdschlüssel ist eine Entität (tierbuch ohne Schlüssel ist keine Beziehung).
 */
export interface ErEntity {
  table: string;
  /** Attribute ohne Fremdschlüssel (im ER-Modell gibt es Fremdschlüssel noch nicht). */
  attributes: string[];
  primaryKey?: string;
}
export interface ErRelation {
  kind: "1:n" | "n:m";
  /** 1:n: one = 1-Seite, many = n-Seite. n:m: a und b. */
  one: string;
  many: string;
  /** Fremdschlüsselspalte (1:n) bzw. Zwischentabelle (n:m). */
  via: string;
  /** Eigene Attribute einer n:m-Beziehung (Spalten der Zwischentabelle ohne Schlüssel). */
  attributes: string[];
}

const foreignColumns = (table: SqlTable) =>
  new Set((table.foreignKeys ?? []).map((fk) => fk.column));

export const isJunction = (table: SqlTable) =>
  (table.foreignKeys?.length ?? 0) >= 2;

/** Alte Sammeltabellen: bewusst nicht normalisiert, gehören nicht zum ER-Modell. */
const LEGACY = new Set(["tierbuch", "dienstplan"]);

/** Tabellen, die im ER-Modell als Entität erscheinen (ohne Zwischentabellen und ohne die Kopien tierbuch und dienstplan). */
export function erEntities(database: SqlDatabase): ErEntity[] {
  return database.tables
    .filter((table) => !isJunction(table) && !LEGACY.has(table.name))
    .map((table) => {
      const fks = foreignColumns(table);
      return {
        table: table.name,
        primaryKey: table.primaryKey,
        attributes: table.columns.filter((column) => !fks.has(column)),
      };
    });
}

export function erRelations(database: SqlDatabase): ErRelation[] {
  const out: ErRelation[] = [];
  for (const table of database.tables) {
    const fks = table.foreignKeys ?? [];
    if (fks.length >= 2) {
      const keys = new Set(fks.map((fk) => fk.column));
      let [a, b] = [fks[0].references.table, fks[1].references.table];
      if (!VERBS[`${a}|${b}`] && VERBS[`${b}|${a}`]) [a, b] = [b, a];
      out.push({
        kind: "n:m",
        one: a,
        many: b,
        via: table.name,
        attributes: table.columns.filter(
          (c) => c !== table.primaryKey && !keys.has(c),
        ),
      });
    } else if (fks.length === 1) {
      out.push({
        kind: "1:n",
        one: fks[0].references.table,
        many: table.name,
        via: fks[0].column,
        attributes: [],
      });
    }
  }
  return out;
}

const VERBS: Record<string, string> = {
  "gehege|tiere": "beherbergt",
  "tiere|patenschaften": "hat Paten",
  "pfleger|gehege": "arbeitet in",
  "pfleger|tiere": "füttert",
};

/** Verb on the relationship diamond; falls back to a neutral word. */
export const relationVerb = (relation: ErRelation): string =>
  VERBS[`${relation.one}|${relation.many}`] ?? "verbunden mit";

/** One readable sentence per relationship, for the text list under the diagram. */
export function relationSentence(relation: ErRelation): string {
  const verb = relationVerb(relation);
  return relation.kind === "1:n"
    ? `${relation.one} 1 : n ${relation.many} (${verb}). Umsetzung: Fremdschlüssel ${relation.many}.${relation.via}`
    : `${relation.one} n : m ${relation.many} (${verb}). Umsetzung: Zwischentabelle ${relation.via}`;
}
