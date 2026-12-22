import {
  SqlError,
  type SqlClause,
  type SqlDatabase,
  type SqlOrigin,
  type SqlResult,
  type SqlStage,
  type SqlTable,
} from "./types.ts";
import {
  AGGREGATES,
  type Expr,
  type JoinClause,
  type SelectStmt,
  type TableRef,
} from "./parser.ts";
import {
  arithmetic,
  closest,
  cmp,
  coerce,
  fromBool,
  keyOf,
  like,
  lowerAscii,
  mkNum,
  mkReal,
  numOf,
  rowKey,
  textOf,
  toSql,
  truth,
  upperAscii,
  type Affinity,
  type Val,
} from "./values.ts";

interface ScopeCol {
  /** Name shown to the learner: alias, otherwise table name. */
  qual: string;
  qualKey: string;
  name: string;
  key: string;
  aff: Affinity;
  table: SqlTable;
}
interface Row {
  v: Val[];
  o: SqlOrigin;
}

type B =
  | { k: "lit"; v: Val }
  | { k: "slot"; i: number; col: ScopeCol }
  | { k: "out"; i: number }
  | { k: "un"; op: string; e: B }
  | { k: "bin"; op: string; l: B; r: B }
  | { k: "like"; e: B; p: B; not: boolean }
  | { k: "in"; e: B; list: B[]; not: boolean }
  | { k: "between"; e: B; lo: B; hi: B; not: boolean }
  | { k: "isnull"; e: B; not: boolean }
  | { k: "fn"; name: string; args: B[] }
  | { k: "agg"; name: string; arg?: B; distinct: boolean };

interface Found {
  agg: boolean;
  minmax: Extract<B, { k: "agg" }>[];
}
interface Cx {
  scope: ScopeCol[];
  aliases: Map<string, Expr>;
  clause: string;
  allowAgg: boolean;
  inAgg: boolean;
  seen: Set<string>;
  found: Found;
  hasFrom: boolean;
  db: SqlDatabase;
}

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const rowsText = (n: number) => plural(n, "Zeile", "Zeilen");

function affinityOf(table: SqlTable, c: number): Affinity {
  let nums = 0;
  let texts = 0;
  for (const row of table.rows) {
    const v = row[c];
    if (typeof v === "number") nums++;
    else if (typeof v === "string") texts++;
  }
  return nums && !texts ? "num" : texts && !nums ? "text" : "none";
}

const findTable = (db: SqlDatabase, name: string): SqlTable | undefined =>
  db.tables.find((t) => t.name.toLowerCase() === name.toLowerCase());

function lookupTable(db: SqlDatabase, ref: TableRef): SqlTable {
  const t = findTable(db, ref.name);
  if (t) return t;
  const names = db.tables.map((x) => x.name);
  const near = closest(ref.name, names);
  throw new SqlError(
    `Die Tabelle „${ref.name}“ gibt es nicht.${near ? ` Meintest du „${near}“?` : ""} Vorhandene Tabellen: ${names.join(", ")}.`,
    ref.pos,
  );
}

// ---------------------------------------------------------------- Binden

function colList(scope: ScopeCol[]): string {
  const multi = new Set(scope.map((c) => c.qualKey)).size > 1;
  return scope.map((c) => (multi ? `${c.qual}.${c.name}` : c.name)).join(", ");
}

function bind(e: Expr, cx: Cx): B {
  switch (e.k) {
    case "num":
      return { k: "lit", v: e.real ? mkReal(e.v) : e.v };
    case "str":
      return { k: "lit", v: e.v };
    case "null":
      return { k: "lit", v: null };
    case "col":
      return bindColumn(e, cx);
    case "un":
      return { k: "un", op: e.op, e: bind(e.e, cx) };
    case "bin":
      return { k: "bin", op: e.op, l: bind(e.l, cx), r: bind(e.r, cx) };
    case "like":
      return { k: "like", e: bind(e.e, cx), p: bind(e.p, cx), not: e.not };
    case "in":
      return {
        k: "in",
        e: bind(e.e, cx),
        list: e.list.map((x) => bind(x, cx)),
        not: e.not,
      };
    case "between":
      return {
        k: "between",
        e: bind(e.e, cx),
        lo: bind(e.lo, cx),
        hi: bind(e.hi, cx),
        not: e.not,
      };
    case "isnull":
      return { k: "isnull", e: bind(e.e, cx), not: e.not };
    case "fn": {
      if (!AGGREGATES.includes(e.name))
        return { k: "fn", name: e.name, args: e.args.map((x) => bind(x, cx)) };
      if (!cx.allowAgg) {
        const where =
          cx.clause === "WHERE"
            ? `Ein Aggregat wie ${e.name} gehört nicht in WHERE. Nutze HAVING.`
            : cx.clause === "ON"
              ? `Ein Aggregat wie ${e.name} gehört nicht in ON. Verbinde zuerst die Tabellen; gerechnet wird danach in SELECT.`
              : `Ein Aggregat wie ${e.name} kann nicht in ${cx.clause} stehen. Gruppiert wird nach Spalten; gezählt oder gerechnet wird danach in SELECT.`;
        throw new SqlError(where, e.pos);
      }
      if (cx.inAgg)
        throw new SqlError(
          `Aggregate wie ${e.name} lassen sich nicht ineinander verschachteln.`,
          e.pos,
        );
      cx.found.agg = true;
      const node: Extract<B, { k: "agg" }> = {
        k: "agg",
        name: e.name,
        distinct: e.distinct,
        arg: e.star ? undefined : bind(e.args[0], { ...cx, inAgg: true }),
      };
      if (node.name === "MIN" || node.name === "MAX")
        cx.found.minmax.push(node);
      return node;
    }
  }
}

function bindColumn(e: Extract<Expr, { k: "col" }>, cx: Cx): B {
  const nameKey = e.name.toLowerCase();
  const slot = (c: ScopeCol): B => ({
    k: "slot",
    i: cx.scope.indexOf(c),
    col: c,
  });
  if (e.table !== undefined) {
    const tk = e.table.toLowerCase();
    const inTable = cx.scope.filter((c) => c.qualKey === tk);
    if (!inTable.length) {
      const known = [...new Set(cx.scope.map((c) => c.qual))];
      const exists = findTable(cx.db, e.table);
      const near = closest(e.table, known);
      throw new SqlError(
        exists && !known.some((k) => k.toLowerCase() === tk)
          ? `Die Tabelle „${e.table}“ kommt in dieser Abfrage nicht vor. Nimm sie mit FROM oder JOIN dazu.`
          : `Die Tabelle „${e.table}“ ist hier nicht bekannt.${near ? ` Meintest du „${near}“?` : ""}${known.length ? ` In dieser Abfrage gibt es: ${known.join(", ")}.` : ""}`,
        e.pos,
      );
    }
    const c = inTable.find((x) => x.key === nameKey);
    if (!c) {
      const near = closest(
        e.name,
        inTable.map((x) => x.name),
      );
      throw new SqlError(
        `Die Tabelle „${inTable[0].qual}“ hat keine Spalte „${e.name}“.${near ? ` Meintest du „${near}“?` : ""} Sie hat: ${inTable.map((x) => x.name).join(", ")}.`,
        e.pos,
      );
    }
    return slot(c);
  }
  const matches = cx.scope.filter((c) => c.key === nameKey);
  if (matches.length === 1) return slot(matches[0]);
  if (matches.length > 1)
    throw new SqlError(
      `Die Spalte „${e.name}“ ist mehrdeutig: ${matches.map((c) => `${c.qual}.${c.name}`).join(" oder ")}?`,
      e.pos,
    );
  const aliased = cx.aliases.get(nameKey);
  if (aliased && !cx.seen.has(nameKey))
    return bind(aliased, { ...cx, seen: new Set(cx.seen).add(nameKey) });
  if (!cx.hasFrom)
    throw new SqlError(
      `Ohne FROM gibt es keine Spalte „${e.name}“. Nenne mit FROM die Tabelle, zum Beispiel FROM tiere.`,
      e.pos,
    );
  const names = [...new Set(cx.scope.map((c) => c.name))];
  const near = closest(e.name, names);
  if (near) {
    const nearCols = cx.scope.filter((c) => c.key === near.toLowerCase());
    const label =
      nearCols.length > 1
        ? `${nearCols[0].qual}.${nearCols[0].name}`
        : nearCols[0].name;
    throw new SqlError(
      `Die Spalte „${e.name}“ gibt es nicht. Meintest du „${label}“?`,
      e.pos,
    );
  }
  const elsewhere = cx.db.tables.find(
    (t) =>
      !cx.scope.some((c) => c.table === t) &&
      t.columns.some((c) => c.toLowerCase() === nameKey),
  );
  if (elsewhere)
    throw new SqlError(
      `Die Spalte „${e.name}“ gibt es nur in der Tabelle „${elsewhere.name}“. Nimm diese Tabelle mit JOIN dazu.`,
      e.pos,
    );
  if (e.quoted)
    throw new SqlError(
      `„${e.name}“ in doppelten Anführungszeichen ist ein Spaltenname, und die gibt es nicht. Texte schreibst du in einfachen Anführungszeichen: '${e.name}'.`,
      e.pos,
    );
  throw new SqlError(
    `Die Spalte „${e.name}“ gibt es nicht. Vorhandene Spalten: ${colList(cx.scope)}. Ist „${e.name}“ ein Text, setze ihn in einfache Anführungszeichen: '${e.name}'.`,
    e.pos,
  );
}

// ---------------------------------------------------------------- Auswerten

interface Env {
  row: Val[];
  group?: Row[];
  out?: Val[];
}
const affOf = (b: B): Affinity => (b.k === "slot" ? b.col.aff : "none");

function compare(op: string, l: B, r: B, env: Env): Val {
  const [a, b] = coerce(ev(l, env), affOf(l), ev(r, env), affOf(r));
  if (a === null || b === null) return null;
  const c = cmp(a, b);
  return fromBool(
    op === "="
      ? c === 0
      : op === "<>"
        ? c !== 0
        : op === "<"
          ? c < 0
          : op === "<="
            ? c <= 0
            : op === ">"
              ? c > 0
              : c >= 0,
  );
}
const and3 = (a: boolean | null, b: boolean | null): boolean | null =>
  a === false || b === false ? false : a === null || b === null ? null : true;
const not3 = (a: boolean | null): boolean | null => (a === null ? null : !a);

function roundTo(x: number, digits: number): number {
  if (digits <= 0) return Math.trunc(x + (x < 0 ? -0.5 : 0.5));
  if (Math.abs(x) >= 1e15) return x;
  return Number(x.toFixed(Math.min(digits, 30)));
}

function ev(b: B, env: Env): Val {
  switch (b.k) {
    case "lit":
      return b.v;
    case "slot":
      return env.row[b.i];
    case "out":
      return env.out![b.i];
    case "un": {
      const v = ev(b.e, env);
      if (b.op === "NOT") return fromBool(not3(truth(v)));
      if (b.op === "+") return v;
      const n = numOf(v);
      return n ? mkNum(-n.n, n.real) : null;
    }
    case "bin": {
      if (b.op === "AND")
        return fromBool(and3(truth(ev(b.l, env)), truth(ev(b.r, env))));
      if (b.op === "OR") {
        const x = truth(ev(b.l, env));
        const y = truth(ev(b.r, env));
        return fromBool(
          x === true || y === true
            ? true
            : x === null || y === null
              ? null
              : false,
        );
      }
      if (["=", "<>", "<", "<=", ">", ">="].includes(b.op))
        return compare(b.op, b.l, b.r, env);
      if (b.op === "IS" || b.op === "ISNOT") {
        const [x, y] = coerce(
          ev(b.l, env),
          affOf(b.l),
          ev(b.r, env),
          affOf(b.r),
        );
        const same = x === null || y === null ? x === y : cmp(x, y) === 0;
        return fromBool(b.op === "IS" ? same : !same);
      }
      const x = ev(b.l, env);
      const y = ev(b.r, env);
      if (b.op === "||")
        return x === null || y === null ? null : textOf(x) + textOf(y);
      return arithmetic(b.op, x, y);
    }
    case "like": {
      const x = ev(b.e, env);
      const p = ev(b.p, env);
      if (x === null || p === null) return null;
      const hit = like(textOf(x), textOf(p));
      return fromBool(b.not ? !hit : hit);
    }
    case "in": {
      if (!b.list.length) return b.not ? 1 : 0;
      const x = ev(b.e, env);
      if (x === null) return null;
      let sawNull = false;
      for (const item of b.list) {
        const [p, q] = coerce(x, affOf(b.e), ev(item, env), affOf(item));
        if (q === null) sawNull = true;
        else if (cmp(p, q) === 0) return b.not ? 0 : 1;
      }
      return sawNull ? null : b.not ? 1 : 0;
    }
    case "between": {
      const ge = compare(">=", b.e, b.lo, env);
      const le = compare("<=", b.e, b.hi, env);
      const both = and3(truth(ge), truth(le));
      return fromBool(b.not ? not3(both) : both);
    }
    case "isnull":
      return (ev(b.e, env) === null) !== b.not ? 1 : 0;
    case "fn":
      return scalar(b, env);
    case "agg":
      return aggregate(b, env.group ?? []);
  }
}

function scalar(b: Extract<B, { k: "fn" }>, env: Env): Val {
  const args = b.args.map((a) => ev(a, env));
  const [x] = args;
  switch (b.name) {
    case "COALESCE":
    case "IFNULL":
      return args.find((a) => a !== null) ?? null;
    case "LOWER":
      return x === null ? null : lowerAscii(textOf(x));
    case "UPPER":
      return x === null ? null : upperAscii(textOf(x));
    case "LENGTH":
      return x === null ? null : [...textOf(x)].length;
    case "ABS": {
      const n = numOf(x);
      if (!n) return null;
      return typeof x === "number" && Number.isInteger(x)
        ? Math.abs(x)
        : mkReal(Math.abs(n.n));
    }
    case "ROUND": {
      const n = numOf(x);
      if (!n) return null;
      const d = args.length > 1 ? numOf(args[1]) : { n: 0, real: false };
      if (!d) return null;
      return mkReal(roundTo(n.n, Math.max(0, Math.trunc(d.n))));
    }
  }
  throw new Error(`Funktion ${b.name}`);
}

function aggregate(b: Extract<B, { k: "agg" }>, group: Row[]): Val {
  if (!b.arg) return group.length; // COUNT(*)
  let values = group
    .map((r) => ev(b.arg!, { row: r.v }))
    .filter((v) => v !== null);
  if (b.distinct) {
    const seen = new Set<string>();
    values = values.filter((v) => !seen.has(keyOf(v)) && seen.add(keyOf(v)));
  }
  if (b.name === "COUNT") return values.length;
  if (!values.length) return null;
  if (b.name === "MIN" || b.name === "MAX") {
    let best = values[0];
    for (const v of values)
      if (b.name === "MIN" ? cmp(v, best) < 0 : cmp(v, best) > 0) best = v;
    return best;
  }
  const nums = values.map((v) => numOf(v)!);
  const total = nums.reduce((s, n) => s + n.n, 0);
  if (b.name === "AVG") return mkReal(total / nums.length);
  return mkNum(
    total,
    nums.some((n) => n.real) || values.some((v) => typeof v === "string"),
  );
}

// ---------------------------------------------------------------- Zeitplan

const sig = (b: B): string => {
  switch (b.k) {
    case "lit":
      return `L${keyOf(b.v)}`;
    case "slot":
      return `S${b.i}`;
    case "out":
      return `O${b.i}`;
    case "un":
      return `(${b.op}${sig(b.e)})`;
    case "bin":
      return `(${sig(b.l)}${b.op}${sig(b.r)})`;
    case "like":
      return `(${sig(b.e)}~${b.not}${sig(b.p)})`;
    case "in":
      return `(${sig(b.e)}in${b.not}[${b.list.map(sig)}])`;
    case "between":
      return `(${sig(b.e)}bt${b.not}${sig(b.lo)},${sig(b.hi)})`;
    case "isnull":
      return `(${sig(b.e)}null${b.not})`;
    case "fn":
      return `${b.name}(${b.args.map(sig)})`;
    case "agg":
      return `${b.name}${b.distinct ? "D" : ""}(${b.arg ? sig(b.arg) : "*"})`;
  }
};
/** Slots read outside of aggregates. */
function bareSlots(
  b: B,
  out: Extract<B, { k: "slot" }>[] = [],
): Extract<B, { k: "slot" }>[] {
  switch (b.k) {
    case "slot":
      out.push(b);
      break;
    case "un":
    case "isnull":
      bareSlots(b.e, out);
      break;
    case "bin":
      bareSlots(b.l, out);
      bareSlots(b.r, out);
      break;
    case "like":
      bareSlots(b.e, out);
      bareSlots(b.p, out);
      break;
    case "in":
      bareSlots(b.e, out);
      b.list.forEach((x) => bareSlots(x, out));
      break;
    case "between":
      bareSlots(b.e, out);
      bareSlots(b.lo, out);
      bareSlots(b.hi, out);
      break;
    case "fn":
      b.args.forEach((x) => bareSlots(x, out));
      break;
  }
  return out;
}

const unwrapRows = (rows: Val[][]) => rows.map((r) => r.map(toSql));
function mergeOrigins(rows: Row[]): SqlOrigin {
  const seen = new Set<string>();
  const out: SqlOrigin = [];
  for (const r of rows)
    for (const o of r.o) {
      const k = `${o.table}\u0001${o.row}`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push(o);
      }
    }
  return out;
}

/** Zwischentabellen mit mehr Zeilen werden für die Ansicht auf so viele Zeilen gekürzt. */
export const STAGE_ROWS = 500;

export function execute(
  db: SqlDatabase,
  stmt: SelectStmt,
  maxRows: number,
): SqlResult {
  const stages: SqlStage[] = [];
  /** Zwischentabellen ab STAGE_ROWS Zeilen werden für die Ansicht gekürzt (`total` nennt die volle Länge). */
  const pushStage = (stage: SqlStage) => {
    if (stage.rows.length > STAGE_ROWS) {
      stage.total = stage.rows.length;
      stage.description += ` Die Ansicht zeigt nur die ersten ${STAGE_ROWS} Zeilen.`;
      stage.rows = stage.rows.slice(0, STAGE_ROWS);
      stage.origins = stage.origins.slice(0, STAGE_ROWS);
      if (stage.groups)
        stage.groups = stage.groups
          .map((g) => g.filter((i) => i < STAGE_ROWS))
          .filter((g) => g.length);
    }
    stages.push(stage);
  };
  const guard = (n: number, what: string) => {
    if (n > maxRows)
      throw new SqlError(
        `${what} wird zu groß (mehr als ${maxRows} Zeilen). Fehlt eine Verbindungsbedingung zwischen den Tabellen? Sonst schränke die Abfrage mit WHERE ein.`,
      );
  };
  const found: Found = { agg: false, minmax: [] };
  const cxFor = (
    scope: ScopeCol[],
    clause: string,
    allowAgg: boolean,
    aliases = new Map<string, Expr>(),
  ): Cx => ({
    scope,
    aliases,
    clause,
    allowAgg,
    inAgg: false,
    seen: new Set(),
    found,
    hasFrom: !!stmt.from,
    db,
  });
  const colsOf = (table: SqlTable, ref: TableRef): ScopeCol[] =>
    table.columns.map((name, c) => ({
      qual: ref.alias ?? table.name,
      qualKey: (ref.alias ?? table.name).toLowerCase(),
      name,
      key: name.toLowerCase(),
      aff: affinityOf(table, c),
      table,
    }));
  const label = (c: ScopeCol) => `${c.qual}.${c.name}`;

  // ---- FROM / JOIN
  let scope: ScopeCol[] = [];
  let rows: Row[] = [{ v: [], o: [] }];
  if (stmt.from) {
    const t = lookupTable(db, stmt.from);
    scope = colsOf(t, stmt.from);
    rows = t.rows.map((r, i) => ({
      v: r as Val[],
      o: [{ table: t.name, row: i }],
    }));
    guard(rows.length, "Die Tabelle");
    pushStage({
      clause: "FROM",
      description: `FROM ${t.name} holt alle ${rowsText(rows.length)} der Tabelle.`,
      columns: scope.map(label),
      rows: unwrapRows(rows.map((r) => r.v)),
      origins: rows.map((r) => r.o),
    });
  }
  let work = 0;
  for (const j of stmt.joins as JoinClause[]) {
    const t = lookupTable(db, j.table);
    const right = colsOf(t, j.table);
    if (scope.some((c) => c.qualKey === right[0]?.qualKey))
      throw new SqlError(
        `Die Tabelle „${right[0].qual}“ kommt zweimal vor. Gib einer davon mit AS einen anderen Namen, z. B. ${t.name} AS ${t.name[0]}2.`,
        j.table.pos,
      );
    const joined = [...scope, ...right];
    const on = j.on ? bind(j.on, cxFor(joined, "ON", false)) : undefined;
    const out: Row[] = [];
    let unmatched = 0;
    for (const l of rows) {
      let matched = false;
      work += t.rows.length;
      if (work > 3_000_000)
        throw new SqlError(
          "Der Verbund braucht zu viele Vergleiche. Prüfe die ON-Bedingung.",
          j.pos,
        );
      t.rows.forEach((r, ri) => {
        const v = l.v.concat(r as Val[]);
        if (on && truth(ev(on, { row: v })) !== true) return;
        out.push({ v, o: [...l.o, { table: t.name, row: ri }] });
        matched = true;
      });
      if (!matched) {
        unmatched++;
        if (j.kind === "left")
          out.push({ v: l.v.concat(right.map(() => null)), o: l.o });
      }
      guard(out.length, "Der Verbund");
    }
    const was = rows.length;
    rows = out;
    scope = joined;
    const how =
      j.kind === "left"
        ? `LEFT JOIN ${t.name} behält alle ${rowsText(was)} der linken Seite${unmatched ? `; ${plural(unmatched, "Zeile hat", "Zeilen haben")} keinen Partner und bekommt NULL` : ""}. Ergebnis: ${rowsText(rows.length)}.`
        : on
          ? `JOIN ${t.name} verbindet Zeilen mit passendem ON; ${unmatched ? `${plural(unmatched, "Zeile ohne Partner fällt", "Zeilen ohne Partner fallen")} weg. ` : ""}Ergebnis: ${rowsText(rows.length)}.`
          : `${j.comma ? "Das Komma" : "CROSS JOIN"} kombiniert jede Zeile mit jeder Zeile von ${t.name}. Ergebnis: ${rowsText(rows.length)}.`;
    pushStage({
      clause: "JOIN",
      description: how,
      columns: scope.map(label),
      rows: unwrapRows(rows.map((r) => r.v)),
      origins: rows.map((r) => r.o),
    });
  }

  // ---- SELECT-Liste binden (Namen zuerst, damit WHERE & Co. Aliasse nutzen können)
  interface OutCol {
    label: string;
    expr: B;
    alias?: string;
  }
  const outCols: OutCol[] = [];
  const aliases = new Map<string, Expr>();
  for (const item of stmt.items) {
    if (item.star) {
      if (!stmt.from)
        throw new SqlError(
          "SELECT * braucht FROM, zum Beispiel SELECT * FROM tiere.",
          item.pos,
        );
      scope.forEach((c, i) =>
        outCols.push({ label: c.name, expr: { k: "slot", i, col: c } }),
      );
    } else if (item.tableStar !== undefined) {
      const tk = item.tableStar.toLowerCase();
      const mine = scope
        .map((c, i) => ({ c, i }))
        .filter(({ c }) => c.qualKey === tk);
      if (!mine.length)
        throw new SqlError(
          `Die Tabelle „${item.tableStar}“ kommt in dieser Abfrage nicht vor. Hier gibt es: ${[...new Set(scope.map((c) => c.qual))].join(", ") || "keine Tabelle"}.`,
          item.pos,
        );
      mine.forEach(({ c, i }) =>
        outCols.push({ label: c.name, expr: { k: "slot", i, col: c } }),
      );
    } else {
      if (
        item.bareAliasPos !== undefined &&
        scope.some((c) => c.key === item.alias!.toLowerCase())
      )
        throw new SqlError(
          `„${item.alias}“ steht ohne Komma hinter „${item.text}“ und würde als neuer Name von „${item.text}“ gelesen. Fehlt ein Komma?`,
          item.bareAliasPos,
        );
      const b = bind(item.expr!, cxFor(scope, "SELECT", true));
      outCols.push({
        label: item.alias ?? (b.k === "slot" ? b.col.name : item.text),
        expr: b,
        alias: item.alias,
      });
    }
  }
  for (const item of stmt.items)
    if (item.expr && item.alias !== undefined)
      aliases.set(item.alias.toLowerCase(), item.expr);
  const labels = outCols.map((c) => c.label);

  // ---- WHERE
  if (stmt.where) {
    const cond = bind(stmt.where, cxFor(scope, "WHERE", false, aliases));
    const before = rows.length;
    rows = rows.filter((r) => truth(ev(cond, { row: r.v })) === true);
    pushStage({
      clause: "WHERE",
      description: `WHERE behält ${rows.length} von ${rowsText(before)}.`,
      columns: scope.map(label),
      rows: unwrapRows(rows.map((r) => r.v)),
      origins: rows.map((r) => r.o),
    });
  }

  // ---- GROUP BY / Aggregate
  const groupBound: B[] = stmt.groupBy.map((g) => {
    const e = g.expr;
    if (e.k === "num" && !e.real) {
      if (e.v < 1 || e.v > outCols.length)
        throw new SqlError(
          e.v < 1
            ? `GROUP BY ${e.v} gibt es nicht: Die Spalten zählen ab 1 (SELECT gibt ${plural(outCols.length, "Spalte", "Spalten")} aus).`
            : `GROUP BY ${e.v} passt nicht: SELECT gibt ${plural(outCols.length, "Spalte", "Spalten")} aus.`,
          e.pos,
        );
      const picked = outCols[e.v - 1].expr;
      if (/(COUNT|SUM|AVG|MIN|MAX)D?\(/.test(sig(picked)))
        throw new SqlError(
          "GROUP BY kann sich nicht auf ein Aggregat beziehen.",
          e.pos,
        );
      return picked;
    }
    return bind(e, cxFor(scope, "GROUP BY", false, aliases));
  });
  const havingBound = stmt.having
    ? bind(stmt.having, cxFor(scope, "HAVING", true, aliases))
    : undefined;

  // ORDER BY binden (kann ebenfalls Aggregate enthalten)
  type Term = { b: B; desc: boolean; text: string };
  const terms: Term[] = stmt.orderBy.map((o) => {
    const e = o.expr;
    if (e.k === "num" && !e.real) {
      if (e.v < 1 || e.v > outCols.length)
        throw new SqlError(
          e.v < 1
            ? `ORDER BY ${e.v} gibt es nicht: Die Spalten zählen ab 1 (SELECT gibt ${plural(outCols.length, "Spalte", "Spalten")} aus).`
            : `ORDER BY ${e.v} passt nicht: SELECT gibt ${plural(outCols.length, "Spalte", "Spalten")} aus.`,
          e.pos,
        );
      return { b: { k: "out", i: e.v - 1 }, desc: o.desc, text: o.text };
    }
    if (e.k === "col" && e.table === undefined) {
      const at = outCols.findIndex(
        (c) => c.alias?.toLowerCase() === e.name.toLowerCase(),
      );
      if (at >= 0)
        return { b: { k: "out", i: at }, desc: o.desc, text: o.text };
    }
    return {
      b: bind(e, cxFor(scope, "ORDER BY", true, aliases)),
      desc: o.desc,
      text: o.text,
    };
  });

  const grouped = found.agg || stmt.groupBy.length > 0;
  if (stmt.having && !grouped)
    throw new SqlError(
      "HAVING braucht GROUP BY oder ein Aggregat wie COUNT(*). Für normale Bedingungen an einzelnen Zeilen nimmst du WHERE.",
    );

  interface Unit {
    vals: Val[];
    env: Env;
    o: SqlOrigin;
  }
  let units: Unit[];
  let hint = "";
  if (grouped) {
    const buckets = new Map<string, { keys: Val[]; rows: Row[] }>();
    for (const r of rows) {
      const keys = groupBound.map((g) => ev(g, { row: r.v }));
      const k = rowKey(keys);
      const bucket = buckets.get(k);
      if (bucket) bucket.rows.push(r);
      else buckets.set(k, { keys, rows: [r] });
    }
    let groups = [...buckets.values()];
    if (!stmt.groupBy.length) groups = [{ keys: [], rows }];
    else
      groups.sort((a, b) => {
        for (let i = 0; i < a.keys.length; i++) {
          const c = cmp(a.keys[i], b.keys[i]);
          if (c) return c;
        }
        return 0;
      });
    const stageOf = (
      gs: typeof groups,
      clause: SqlClause,
      description: string,
    ) => {
      const flat: Row[] = [];
      const idx: number[][] = [];
      for (const g of gs) {
        idx.push(g.rows.map((_, i) => flat.length + i));
        flat.push(...g.rows);
      }
      pushStage({
        clause,
        description,
        columns: scope.map(label),
        rows: unwrapRows(flat.map((r) => r.v)),
        origins: flat.map((r) => r.o),
        groups: flat.length ? idx : [],
      });
    };
    stageOf(
      groups,
      "GROUP BY",
      stmt.groupBy.length
        ? `GROUP BY bildet ${plural(groups.length, "Gruppe", "Gruppen")} aus ${rowsText(rows.length)}.`
        : `Ohne GROUP BY bilden alle ${rowsText(rows.length)} eine einzige Gruppe.`,
    );
    const rep = (g: Row[]): Val[] => {
      if (!g.length) return scope.map(() => null);
      if (found.minmax.length === 1 && found.minmax[0].arg) {
        const node = found.minmax[0];
        let best: Row | undefined;
        let bestV: Val = null;
        for (const r of g) {
          const v = ev(node.arg!, { row: r.v });
          if (v === null) continue;
          if (
            !best ||
            (node.name === "MIN" ? cmp(v, bestV) < 0 : cmp(v, bestV) > 0)
          ) {
            best = r;
            bestV = v;
          }
        }
        if (best) return best.v;
      }
      return g[g.length - 1].v;
    };
    if (havingBound) {
      const before = groups.length;
      groups = groups.filter(
        (g) =>
          truth(ev(havingBound, { row: rep(g.rows), group: g.rows })) === true,
      );
      stageOf(
        groups,
        "HAVING",
        `HAVING behält ${plural(groups.length, "Gruppe", "Gruppen")} von ${before}.`,
      );
    }
    units = groups.map((g) => {
      const env: Env = { row: rep(g.rows), group: g.rows };
      return {
        vals: outCols.map((c) => ev(c.expr, env)),
        env,
        o: mergeOrigins(g.rows),
      };
    });
    // Hinweis auf Spalten, die weder gruppiert noch aggregiert sind.
    const covered = new Set(
      groupBound
        .filter((g) => g.k === "slot")
        .map((g) => (g as { i: number }).i),
    );
    const coveredTables = new Set(
      groupBound
        .filter((g): g is Extract<B, { k: "slot" }> => g.k === "slot")
        .filter((g) => g.col.table.primaryKey?.toLowerCase() === g.col.key)
        .map((g) => g.col.table),
    );
    const groupSigs = new Set(groupBound.map(sig));
    const loose = new Set<string>();
    for (const c of outCols) {
      if (groupSigs.has(sig(c.expr))) continue;
      for (const s of bareSlots(c.expr))
        if (!covered.has(s.i) && !coveredTables.has(s.col.table))
          loose.add(s.col.name);
    }
    if (loose.size)
      hint = ` Hinweis: ${[...loose].map((n) => `„${n}“`).join(", ")} steht weder in GROUP BY noch in einem Aggregat. SQLite nimmt irgendeinen Wert aus der Gruppe, das Ergebnis kann zufällig wirken.`;
  } else {
    units = rows.map((r) => {
      const env: Env = { row: r.v };
      return { vals: outCols.map((c) => ev(c.expr, env)), env, o: r.o };
    });
  }

  // ---- SELECT
  guard(units.length, "Das Ergebnis");
  const stageSel = (clause: SqlClause, description: string, list: Unit[]) =>
    pushStage({
      clause,
      description,
      columns: labels,
      rows: unwrapRows(list.map((u) => u.vals)),
      origins: list.map((u) => u.o),
    });
  stageSel(
    "SELECT",
    `SELECT berechnet ${plural(labels.length, "Spalte", "Spalten")} für ${grouped ? `${plural(units.length, "Gruppe", "Gruppen")} (eine Zeile je Gruppe)` : rowsText(units.length)}.${hint}`,
    units,
  );

  // ---- DISTINCT
  if (stmt.distinct) {
    const seen = new Set<string>();
    const before = units.length;
    units = units.filter((u) => {
      const k = rowKey(u.vals);
      return !seen.has(k) && seen.add(k);
    });
    stageSel(
      "DISTINCT",
      before === units.length
        ? "DISTINCT findet keine doppelten Zeilen."
        : `DISTINCT entfernt ${plural(before - units.length, "doppelte Zeile", "doppelte Zeilen")}, ${units.length} bleiben.`,
      units,
    );
  }

  // ---- ORDER BY
  if (terms.length) {
    const keyed = units.map((u, i) => ({
      u,
      i,
      keys: terms.map((t) => ev(t.b, { ...u.env, out: u.vals })),
    }));
    keyed.sort((a, b) => {
      for (let t = 0; t < terms.length; t++) {
        const c = cmp(a.keys[t], b.keys[t]);
        if (c) return terms[t].desc ? -c : c;
      }
      return a.i - b.i;
    });
    units = keyed.map((k) => k.u);
    stageSel(
      "ORDER BY",
      `ORDER BY sortiert ${rowsText(units.length)} nach ${terms.map((t) => `${t.text} ${t.desc ? "absteigend" : "aufsteigend"}`).join(", dann nach ")}.`,
      units,
    );
  }

  // ---- LIMIT
  if (stmt.limit) {
    const before = units.length;
    const offset = Math.max(0, stmt.limit.offset);
    const end = stmt.limit.count < 0 ? undefined : offset + stmt.limit.count;
    units = units.slice(offset, end);
    stageSel(
      "LIMIT",
      `LIMIT behält ${units.length} von ${rowsText(before)}${offset ? ` (nach dem Überspringen von ${offset})` : ""}.`,
      units,
    );
  }

  return {
    columns: labels,
    rows: unwrapRows(units.map((u) => u.vals)),
    stages,
    ordered: terms.length > 0,
  };
}
