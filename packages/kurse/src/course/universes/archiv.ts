import { describePosition, runSql } from "../sql/index.ts";
import {
  SqlError,
  type SqlDatabase,
  type SqlResult,
  type SqlStage,
  type SqlValue,
} from "../sql/types.ts";
import { archivDatabase, archivEinstieg } from "./archivData.ts";
import { UniverseError, type Universe } from "./types.ts";
/** Query text without comments and string literals, for hints about its form. */
const sqlCode = (query: string) =>
  query.replace(/--.*$|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'/gm, "");

/**
 * Datenarchiv: SQL queries on the archive of a nature station. A task program
 * is one command `runQuery(sql)`; the SQL editor produces it. The goal compares
 * the result with the result of the task's reference query on the same data.
 */
/** Klauseln, die ein Kapitel erst später einführt und die eine Aufgabe sperren kann. */
export type GatedClause = "JOIN" | "GROUP BY" | "HAVING";
const GATED: GatedClause[] = ["JOIN", "GROUP BY", "HAVING"];
const GATE_PATTERN: Record<GatedClause, RegExp> = {
  // INNER/LEFT/CROSS JOIN und der Kreuzverbund mit Komma hinter FROM.
  JOIN: /\bJOIN\b|\bFROM\s+[\wäöüÄÖÜß]+(?:\s+(?:AS\s+)?[\wäöüÄÖÜß]+)?\s*,/i,
  "GROUP BY": /\bGROUP\s+BY\b/i,
  HAVING: /\bHAVING\b/i,
};
const GATE_MESSAGE: Record<GatedClause, string> = {
  JOIN: "JOIN lernst du erst in Kapitel 3 („Tabellen verknüpfen“). Hier genügt eine einzige Tabelle.",
  "GROUP BY":
    "GROUP BY lernst du erst in Kapitel 2 („Zählen und Gruppieren“). Löse die Aufgabe ohne Gruppen.",
  HAVING:
    "HAVING lernst du erst in Kapitel 2 („Zählen und Gruppieren“). Hier hilft dir WHERE.",
};

/** The first clause of `query` that a task does not allow, if any. */
export function blockedClause(
  query: string,
  setup: Pick<ArchivSetup, "allowed" | "forbidden">,
): GatedClause | undefined {
  if (!setup.allowed && !setup.forbidden) return undefined;
  const blocked = new Set<GatedClause>(setup.forbidden ?? []);
  if (setup.allowed)
    for (const clause of GATED)
      if (!setup.allowed.includes(clause)) blocked.add(clause);
  const code = sqlCode(query);
  return GATED.find(
    (clause) => blocked.has(clause) && GATE_PATTERN[clause].test(code),
  );
}

export interface ArchivSetup {
  /** Seed of the generated data set (Naturstation: tiere, gehege, pfleger, dienste, fuetterungen, patenschaften). */
  seed: number;
  /** Reference query; its result on the round's database is the goal. */
  reference: string;
  /** Compare row order too (default: only when the reference has ORDER BY). */
  ordered?: boolean;
  /** Random rounds: a new seed per round. */
  random?: boolean;
  /** Einstieg: nur eine kleine Tabelle `tiere` (4 Spalten, 8 Zeilen) statt der ganzen Datenbank. */
  intro?: boolean;
  /**
   * Engine-unabhängige Prüfung vor der Ausführung: Klauseln, die in dieser Aufgabe (noch) nicht
   * vorkommen sollen, werden mit freundlicher Meldung abgelehnt. `allowed` sperrt alles Übrige,
   * `forbidden` nennt Klauseln einzeln; beides darf kombiniert werden.
   */
  allowed?: GatedClause[];
  forbidden?: GatedClause[];
}
export interface ArchivState {
  database: SqlDatabase;
  /** Tabellen, die die Aufgabe braucht (aus der Musterabfrage); die Ansicht zeigt nur sie, die übrigen stehen unter „Weitere Tabellen“. */
  focus?: string[];
  /** Last executed query and its outcome. */
  query?: string;
  result?: Pick<SqlResult, "columns" | "rows" | "ordered">;
  stages?: SqlStage[];
  error?: string;
  /** Result of the reference query (the goal), for views that show the target table. */
  target?: Pick<SqlResult, "columns" | "rows" | "ordered">;
  /** Gesperrte Klauseln der Aufgabe (aus dem Setup). */
  gate?: Pick<ArchivSetup, "allowed" | "forbidden">;
}

type Rows = SqlValue[][];
const TOLERANCE = 1e-9;

function sameValue(a: SqlValue, b: SqlValue): boolean {
  if (a === null || b === null) return a === b;
  if (typeof a === "number" && typeof b === "number")
    return Math.abs(a - b) <= TOLERANCE * Math.max(1, Math.abs(a), Math.abs(b));
  return a === b;
}
const sameRow = (a: SqlValue[], b: SqlValue[]) =>
  a.length === b.length && a.every((v, i) => sameValue(v, b[i]));

const show = (v: SqlValue): string =>
  v === null
    ? "NULL"
    : typeof v === "string"
      ? `'${v}'`
      : String(Number(v.toPrecision(12)));
const showRow = (row: SqlValue[]) => `(${row.map(show).join(", ")})`;
const rowsText = (n: number) => (n === 1 ? "1 Zeile" : `${n} Zeilen`);

/** Splits `got` and `want` into rows that have no partner on the other side. */
function unmatched(got: Rows, want: Rows): { extra: Rows; missing: Rows } {
  const open = want.map((row) => row);
  const extra: Rows = [];
  for (const row of got) {
    const at = open.findIndex((candidate) => sameRow(candidate, row));
    if (at >= 0) open.splice(at, 1);
    else extra.push(row);
  }
  return { extra, missing: open };
}

/** Names the clause worth checking, judged by what the reference query contains. */
function clauseHint(
  reference?: string,
  submission?: string,
): { check: string; tooStrict: string } {
  const has = (re: RegExp) => !reference || re.test(reference);
  const joinAndWhere =
    !!reference && /\bJOIN\b/i.test(reference) && /\bWHERE\b/i.test(reference);
  if (joinAndWhere)
    return {
      check:
        "Prüfe die ON-Bedingungen der Verbunde und danach die Bedingung hinter WHERE.",
      tooStrict:
        /\bLEFT JOIN\b/i.test(reference) &&
        !(submission && /\bLEFT\s+(OUTER\s+)?JOIN\b/i.test(sqlCode(submission)))
          ? "Prüfe die ON-Bedingungen der Verbunde und danach die Bedingung hinter WHERE. Vielleicht fehlt ein LEFT JOIN."
          : "Prüfe die ON-Bedingungen der Verbunde und danach die Bedingung hinter WHERE.",
    };
  if (
    reference &&
    /\bWHERE\b/i.test(reference) &&
    /\bOR\b/i.test(reference) &&
    reference.includes("(")
  )
    return {
      check:
        "Prüfe die Bedingung hinter WHERE: Vergleichszeichen (> oder >=), AND/OR und Klammern.",
      tooStrict:
        "Prüfe die Bedingung hinter WHERE: Vergleichszeichen (> oder >=), AND/OR und Klammern.",
    };
  if (!reference || /\bWHERE\b/i.test(reference))
    return {
      check: "Prüfe die Bedingung hinter WHERE.",
      tooStrict: "Vielleicht ist die Bedingung zu streng.",
    };
  if (has(/\bHAVING\b/i))
    return {
      check: "Prüfe HAVING.",
      tooStrict: "Vielleicht ist die Bedingung hinter HAVING zu streng.",
    };
  if (has(/\bJOIN\b/i))
    return { check: "Prüfe JOIN und ON.", tooStrict: "Prüfe JOIN und ON." };
  if (has(/\bLIMIT\b/i))
    return { check: "Prüfe LIMIT.", tooStrict: "Prüfe LIMIT." };
  if (has(/\bGROUP BY\b/i))
    return { check: "Prüfe GROUP BY.", tooStrict: "Prüfe GROUP BY." };
  return {
    check: "Prüfe, was hinter SELECT steht.",
    tooStrict: "Prüfe, was hinter SELECT steht.",
  };
}

function permutations(n: number): number[][] {
  if (n > 6) return [];
  const out: number[][] = [];
  const rec = (rest: number[], acc: number[]) => {
    if (!rest.length) out.push(acc);
    for (let i = 0; i < rest.length; i++)
      rec(
        rest.filter((_, k) => k !== i),
        [...acc, rest[i]],
      );
  };
  rec([...Array(n).keys()], []);
  return out;
}

/** Feedback for a wrong result; an empty list means the result matches. `reference` only tunes the hints. */
export function compareResults(
  got: Pick<SqlResult, "columns" | "rows">,
  want: Pick<SqlResult, "columns" | "rows">,
  ordered: boolean,
  reference?: string,
  submission?: string,
): string[] {
  const hint = clauseHint(reference, submission);
  const count = (n: number) => (n === 1 ? "1 Spalte" : `${n} Spalten`);
  if (got.columns.length !== want.columns.length)
    return [
      `Deine Abfrage liefert ${count(got.columns.length)}, gesucht ${want.columns.length === 1 ? "ist" : "sind"} ${count(want.columns.length)}. Prüfe, was hinter SELECT steht.`,
    ];
  const { extra, missing } = unmatched(got.rows, want.rows);
  if (!extra.length && !missing.length) {
    if (!ordered) return [];
    const at = got.rows.findIndex((row, i) => !sameRow(row, want.rows[i]));
    if (at < 0) return [];
    return [
      `Die Zeilen stimmen, aber die Reihenfolge nicht: Zeile ${at + 1} sollte ${showRow(want.rows[at])} sein, ist aber ${showRow(got.rows[at])}. Prüfe ORDER BY (ASC oder DESC?).`,
    ];
  }
  if ((extra.length || missing.length) && got.columns.length > 1) {
    // Same values, but the columns stand in another order?
    for (const perm of permutations(got.columns.length)) {
      const rows = got.rows.map((r) => perm.map((i) => r[i]));
      const rest = unmatched(rows, want.rows);
      const inOrder =
        !ordered ||
        rows.every(
          (r, i) => want.rows[i] !== undefined && sameRow(r, want.rows[i]),
        );
      if (!rest.extra.length && !rest.missing.length && inOrder)
        return [
          `Die Werte stimmen, aber die Spalten stehen in anderer Reihenfolge: Gefragt ist zuerst ${want.columns.join(", dann ")}.`,
        ];
    }
  }
  if (!got.rows.length)
    return [
      `Die Abfrage liefert keine Zeilen, gesucht ${want.rows.length === 1 ? "ist" : "sind"} ${rowsText(want.rows.length)}, z. B. ${showRow(want.rows[0])}. ${hint.check}`,
    ];
  // Weicht nur eine Spalte ab? Dann stimmen die Zeilen ohne diese Spalte überein.
  if (extra.length && extra.length === missing.length) {
    for (let c = 0; c < got.columns.length; c++) {
      const drop = (rows: Rows) => rows.map((r) => r.filter((_, i) => i !== c));
      const rest = unmatched(drop(got.rows), drop(want.rows));
      if (!rest.extra.length && !rest.missing.length) {
        const a = extra[0];
        const b = missing.find((m) =>
          sameRow(
            m.filter((_, i) => i !== c),
            a.filter((_, i) => i !== c),
          ),
        );
        const integerDivision =
          b !== undefined &&
          typeof a[c] === "number" &&
          typeof b[c] === "number" &&
          Number.isInteger(a[c]) &&
          !Number.isInteger(b[c]) &&
          Math.trunc(b[c] as number) === a[c] &&
          // Only a query that divides itself can have cut the decimals.
          (submission === undefined || sqlCode(submission).includes("/"));
        return [
          `Spalte ${c + 1} („${got.columns[c]}“) enthält andere Werte als gesucht${b ? `: ${show(a[c])} statt ${show(b[c])}` : ""}. Die übrigen Spalten stimmen.${integerDivision ? " SQLite teilt ganze Zahlen ganzzahlig und schneidet die Nachkommastellen ab. Nutze AVG(…) oder rechne mit 1.0 * …" : ""}`,
        ];
      }
    }
  }
  // ORDER BY falsch herum: gleich viele Zeilen zu viel wie fehlen, LIMIT allein ist nicht schuld.
  if (
    reference &&
    /\bORDER BY\b/i.test(reference) &&
    /\bLIMIT\b/i.test(reference) &&
    extra.length > 0 &&
    extra.length === missing.length
  )
    return [
      `Von den ${want.rows.length} Zeilen stimmen nicht alle: ${showRow(extra[0])} gehört nicht dazu, ${showRow(missing[0])} fehlt. Prüfe ORDER BY: richtige Spalte, aufsteigend (ASC) oder absteigend (DESC)? LIMIT schneidet erst nach dem Sortieren ab.`,
    ];
  const messages: string[] = [];
  if (extra.length)
    messages.push(
      `${extra.length === 1 ? "1 Zeile ist" : `${extra.length} Zeilen sind`} zu viel, z. B. ${showRow(extra[0])}. ${hint.check}`,
    );
  if (missing.length)
    messages.push(
      `${missing.length === 1 ? "Eine Zeile fehlt" : `${missing.length} Zeilen fehlen`}, z. B. ${showRow(missing[0])}.${extra.length && hint.tooStrict.startsWith(hint.check) ? hint.tooStrict.slice(hint.check.length) : ` ${hint.tooStrict}`}`,
    );
  return messages;
}

const asTable = (r: SqlResult) => ({
  columns: r.columns,
  rows: r.rows,
  ordered: r.ordered,
});

export const archiv: Universe<ArchivState, ArchivSetup> = {
  id: "archiv",
  title: "Datenarchiv",
  tagline:
    "Frage das Archiv einer Naturstation mit SQL ab: filtern, sortieren, zählen, verknüpfen.",
  colour: "#7b5ea7",
  commands: [
    {
      name: "runQuery",
      block: "Abfrage %1",
      params: [
        {
          label: "SQL-Abfrage",
          type: "string",
          default: "SELECT * FROM tiere",
        },
      ],
      tooltip:
        "Führt eine SELECT-Abfrage auf dem Archiv aus und zeigt das Ergebnis.",
    },
  ],
  queries: [],
  create(setup) {
    const database = setup.intro
      ? archivEinstieg(setup.seed)
      : archivDatabase(setup.seed);
    const code = sqlCode(setup.reference);
    const focus = database.tables
      .filter((table) => new RegExp(`\\b${table.name}\\b`, "i").test(code))
      .map((table) => table.name);
    const state: ArchivState = { database, focus };
    if (setup.allowed || setup.forbidden)
      state.gate = { allowed: setup.allowed, forbidden: setup.forbidden };
    try {
      state.target = asTable(runSql(database, setup.reference));
    } catch {
      /* Eine kaputte Referenz zeigt sich im Test, nicht im Spiel. */
    }
    return state;
  },
  run(state, name, args) {
    if (name !== "runQuery")
      throw new UniverseError("Diesen Archivbefehl gibt es nicht.");
    const sql = args[0];
    if (typeof sql !== "string")
      throw new UniverseError(
        "Die Abfrage muss ein Text sein, z. B. SELECT * FROM tiere.",
        "type",
      );
    state.query = sql;
    delete state.result;
    delete state.stages;
    delete state.error;
    const blocked = state.gate ? blockedClause(sql, state.gate) : undefined;
    if (blocked) {
      state.error = GATE_MESSAGE[blocked];
      throw new UniverseError(state.error, "sql");
    }
    try {
      const result = runSql(state.database, sql);
      state.result = asTable(result);
      state.stages = result.stages;
      return `Die Abfrage liefert ${rowsText(result.rows.length)}.`;
    } catch (error) {
      if (!(error instanceof SqlError))
        throw new UniverseError(
          "Diese Abfrage kann ich nicht auswerten. Prüfe sie auf Sonderzeichen.",
          "sql",
        );
      const where = describePosition(sql, error.position);
      state.error = where ? `${error.message} (${where})` : error.message;
      throw new UniverseError(state.error, "sql");
    }
  },
  ask() {
    throw new UniverseError(
      "Das Archiv hat keine Sensoren. Frage es mit einer SQL-Abfrage ab.",
    );
  },
  goal(state, setup) {
    if (!state.result) return ["Es wurde noch keine Abfrage ausgeführt."];
    const want = runSql(state.database, setup.reference);
    return compareResults(
      state.result,
      want,
      setup.ordered ?? want.ordered,
      setup.reference,
      state.query,
    );
  },
  vary(setup, random) {
    return setup.random
      ? { ...setup, seed: Math.floor(random() * 2 ** 31) }
      : setup;
  },
  stats(state) {
    const last = state.stages?.[state.stages.length - 1];
    return [
      {
        label: "Zeilen",
        value: state.result ? String(state.result.rows.length) : "–",
      },
      { label: "Klausel", value: last ? last.clause : "–" },
    ];
  },
};
