import { lex, type Token } from "./lexer.ts";
import { SqlError } from "./types.ts";
import { closest } from "./values.ts";

export type Expr =
  | { k: "num"; v: number; real: boolean; pos: number }
  | { k: "str"; v: string; pos: number }
  | { k: "null"; pos: number }
  | { k: "col"; table?: string; name: string; quoted: boolean; pos: number }
  | { k: "un"; op: "-" | "+" | "NOT"; e: Expr; pos: number }
  | { k: "bin"; op: string; l: Expr; r: Expr; pos: number }
  | { k: "like"; e: Expr; p: Expr; not: boolean; pos: number }
  | { k: "in"; e: Expr; list: Expr[]; not: boolean; pos: number }
  | { k: "between"; e: Expr; lo: Expr; hi: Expr; not: boolean; pos: number }
  | { k: "isnull"; e: Expr; not: boolean; pos: number }
  | {
      k: "fn";
      name: string;
      args: Expr[];
      star: boolean;
      distinct: boolean;
      pos: number;
    };

export interface SelectItem {
  star?: boolean;
  tableStar?: string;
  expr?: Expr;
  alias?: string;
  /** Position of an alias written without AS (a forgotten comma looks like this). */
  bareAliasPos?: number;
  /** Source text of the item (label of unnamed columns). */
  text: string;
  pos: number;
}
export interface TableRef {
  name: string;
  alias?: string;
  pos: number;
}
export interface JoinClause {
  kind: "inner" | "left" | "cross";
  /** True for „FROM a, b“. */
  comma: boolean;
  table: TableRef;
  on?: Expr;
  pos: number;
}
export interface OrderTerm {
  expr: Expr;
  desc: boolean;
  text: string;
  pos: number;
}
export interface SelectStmt {
  distinct: boolean;
  items: SelectItem[];
  from?: TableRef;
  joins: JoinClause[];
  where?: Expr;
  groupBy: { expr: Expr; text: string }[];
  having?: Expr;
  orderBy: OrderTerm[];
  limit?: { count: number; offset: number };
}

export const AGGREGATES = ["COUNT", "SUM", "AVG", "MIN", "MAX"];
export const SCALARS = [
  "LOWER",
  "UPPER",
  "LENGTH",
  "ROUND",
  "ABS",
  "COALESCE",
  "IFNULL",
];

const RESERVED = new Set(
  `SELECT FROM WHERE GROUP BY HAVING ORDER LIMIT OFFSET JOIN INNER LEFT RIGHT FULL OUTER CROSS NATURAL ON USING AS AND OR NOT IN IS LIKE BETWEEN NULL DISTINCT ALL ASC DESC UNION INTERSECT EXCEPT CASE WHEN THEN ELSE END ESCAPE GLOB`.split(
    " ",
  ),
);
const WRITE_WORDS = new Set(
  "INSERT UPDATE DELETE REPLACE CREATE DROP ALTER PRAGMA ATTACH DETACH VACUUM REINDEX BEGIN COMMIT ROLLBACK ANALYZE EXPLAIN".split(
    " ",
  ),
);
const CLAUSE_ORDER = [
  "SELECT",
  "FROM",
  "JOIN",
  "WHERE",
  "GROUP BY",
  "HAVING",
  "ORDER BY",
  "LIMIT",
];

export function parseSql(sql: string): SelectStmt {
  return new Parser(sql, lex(sql)).statement();
}

class Parser {
  private i = 0;
  private prevEnd = 0;
  constructor(
    private readonly sql: string,
    private readonly t: Token[],
  ) {}

  private get tok(): Token {
    return this.t[this.i];
  }
  private next(): Token {
    const tok = this.t[this.i];
    if (tok.kind !== "eof") this.i++;
    this.prevEnd = tok.end;
    return tok;
  }
  private isKw(word: string, offset = 0): boolean {
    const tok = this.t[Math.min(this.i + offset, this.t.length - 1)];
    return tok.kind === "id" && tok.upper === word;
  }
  private isOp(op: string, offset = 0): boolean {
    const tok = this.t[Math.min(this.i + offset, this.t.length - 1)];
    return tok.kind === "op" && tok.text === op;
  }
  private acceptKw(word: string): boolean {
    if (!this.isKw(word)) return false;
    this.next();
    return true;
  }
  private acceptOp(op: string): boolean {
    if (!this.isOp(op)) return false;
    this.next();
    return true;
  }
  private describe(tok: Token): string {
    return tok.kind === "eof"
      ? "das Ende der Abfrage"
      : `„${this.sql.slice(tok.pos, tok.end)}“`;
  }
  private fail(message: string, tok: Token = this.tok): never {
    throw new SqlError(message, tok.pos);
  }

  // ---- Anweisung ----
  statement(): SelectStmt {
    const first = this.tok;
    if (first.kind === "eof")
      this.fail("Schreibe eine Abfrage, zum Beispiel SELECT * FROM tiere.");
    if (first.kind === "op" && first.text === ";")
      this.fail("Vor dem Semikolon fehlt die Abfrage.");
    if (!this.isKw("SELECT")) {
      if (first.kind === "id" && WRITE_WORDS.has(first.upper))
        this.fail(
          `${first.upper} ist hier nicht erlaubt: Das Archiv lässt sich nur lesen. Nutze SELECT.`,
        );
      if (this.isKw("WITH") || this.isKw("VALUES"))
        this.fail(
          `${first.upper} wird hier nicht unterstützt. Schreibe eine einfache SELECT-Abfrage.`,
        );
      this.fail(
        `Eine Abfrage beginnt mit SELECT, nicht mit ${this.describe(first)}.`,
      );
    }
    const stmt = this.select();
    if (this.isOp(";")) {
      this.next();
      if (this.tok.kind !== "eof")
        this.fail(
          "Es ist nur eine Anweisung erlaubt. Alles hinter dem Semikolon wird nicht ausgeführt.",
        );
    }
    if (this.tok.kind !== "eof") this.unexpected();
    return stmt;
  }

  private unexpected(): never {
    const tok = this.tok;
    if (tok.kind === "id") {
      if (["UNION", "INTERSECT", "EXCEPT"].includes(tok.upper))
        this.fail(
          `${tok.upper} wird hier nicht unterstützt. Eine Abfrage besteht aus genau einem SELECT.`,
        );
      if (tok.upper === "SELECT")
        this.fail(
          "Es ist nur eine Anweisung erlaubt, dieses zweite SELECT ist zu viel.",
        );
      const place = CLAUSE_ORDER.find(
        (c) =>
          c === tok.upper ||
          (c === "GROUP BY" && tok.upper === "GROUP") ||
          (c === "ORDER BY" && tok.upper === "ORDER"),
      );
      if (place)
        this.fail(
          `${place} steht an der falschen Stelle. Die Reihenfolge ist: ${CLAUSE_ORDER.join(", ")}.`,
        );
    }
    if (this.isOp(")")) this.fail("Hier ist eine schließende Klammer zu viel.");
    this.fail(
      `Hier erwarte ich nichts mehr, aber es folgt ${this.describe(tok)}. Fehlt davor ein Komma, AND oder OR?`,
    );
  }

  private select(): SelectStmt {
    this.next(); // SELECT
    const distinct = this.acceptKw("DISTINCT");
    if (!distinct) this.acceptKw("ALL");
    const items: SelectItem[] = [];
    for (;;) {
      if (!items.length && (this.tok.kind === "eof" || this.isKw("FROM")))
        this.fail(
          "Hinter SELECT fehlt, was ausgegeben werden soll, z. B. * oder ein Spaltenname.",
        );
      if (items.length && (this.isKw("FROM") || this.tok.kind === "eof"))
        this.fail(
          this.isKw("FROM")
            ? "Vor FROM steht ein Komma zu viel."
            : "Hinter dem Komma fehlt eine weitere Spalte.",
          this.t[this.i - 1],
        );
      items.push(this.selectItem(!items.length));
      if (!this.acceptOp(",")) break;
    }
    const stmt: SelectStmt = {
      distinct,
      items,
      joins: [],
      groupBy: [],
      orderBy: [],
    };
    if (this.isKw("FROM")) {
      this.next();
      stmt.from = this.tableRef();
      for (;;) {
        if (this.isOp(",")) {
          const pos = this.next().pos;
          stmt.joins.push({
            kind: "cross",
            comma: true,
            table: this.tableRef(),
            pos,
          });
          continue;
        }
        const join = this.joinClause();
        if (!join) break;
        stmt.joins.push(join);
      }
    } else if (this.tok.kind !== "eof" && !this.isOp(";")) {
      const tok = this.tok;
      if (tok.kind === "id" && !RESERVED.has(tok.upper))
        this.fail(
          `Hinter den Spalten fehlt FROM (oder ein Komma). Gemeint war vielleicht: FROM ${tok.text}.`,
        );
    } else if (
      items.some(
        (it) => it.star || it.tableStar || (it.expr && hasCol(it.expr)),
      )
    ) {
      const alias = items[items.length - 1].alias;
      this.fail(
        alias
          ? `Hinter den Spalten fehlt FROM. „${alias}“ wird als neuer Name der letzten Spalte gelesen, gemeint war vielleicht FROM ${alias}.`
          : "Hinter den Spalten fehlt FROM und der Name der Tabelle, zum Beispiel FROM tiere.",
        this.tok,
      );
    }
    if (this.isKw("WHERE")) {
      this.next();
      stmt.where = this.expr("Hinter WHERE fehlt eine Bedingung.");
    }
    if (this.isKw("GROUP")) {
      this.next();
      if (!this.acceptKw("BY"))
        this.fail("Hinter GROUP fehlt BY (GROUP BY spalte).");
      for (;;) {
        const start = this.tok.pos;
        const expr = this.expr("Hinter GROUP BY fehlt eine Spalte.");
        stmt.groupBy.push({ expr, text: this.sql.slice(start, this.prevEnd) });
        if (!this.acceptOp(",")) break;
      }
    }
    if (this.isKw("HAVING")) {
      this.next();
      stmt.having = this.expr("Hinter HAVING fehlt eine Bedingung.");
    }
    if (this.isKw("ORDER")) {
      this.next();
      if (!this.acceptKw("BY"))
        this.fail("Hinter ORDER fehlt BY (ORDER BY spalte).");
      for (;;) {
        const start = this.tok.pos;
        const expr = this.expr(
          "Hinter ORDER BY fehlt eine Spalte, nach der sortiert wird.",
        );
        const text = this.sql.slice(start, this.prevEnd);
        let desc = false;
        if (this.acceptKw("DESC")) desc = true;
        else this.acceptKw("ASC");
        stmt.orderBy.push({ expr, desc, text, pos: start });
        if (!this.acceptOp(",")) break;
      }
    }
    if (this.isKw("LIMIT")) {
      this.next();
      const count = this.integer("LIMIT");
      let offset = 0;
      if (this.acceptKw("OFFSET")) offset = this.integer("OFFSET");
      else if (this.acceptOp(",")) {
        // LIMIT a, b bedeutet: überspringe a, dann b Zeilen.
        offset = count;
        stmt.limit = { count: this.integer("LIMIT"), offset };
        return stmt;
      }
      stmt.limit = { count, offset };
    } else if (this.isKw("OFFSET")) {
      this.fail("OFFSET steht nur hinter LIMIT, zum Beispiel LIMIT 3 OFFSET 2.");
    }
    return stmt;
  }

  private integer(clause: string): number {
    const neg = this.acceptOp("-");
    const tok = this.tok;
    if (tok.kind !== "num" || !/^\d+$/.test(tok.text))
      this.fail(
        `Hinter ${clause} muss eine ganze Zahl stehen, zum Beispiel ${clause} 5.`,
      );
    this.next();
    return neg ? -Number(tok.text) : Number(tok.text);
  }

  private selectItem(first = false): SelectItem {
    const start = this.tok;
    if (this.isOp("*")) {
      this.next();
      return { star: true, text: "*", pos: start.pos };
    }
    if (
      (start.kind === "id" || start.kind === "qid") &&
      this.isOp(".", 1) &&
      this.isOp("*", 2)
    ) {
      this.next();
      this.next();
      this.next();
      return {
        tableStar: start.text,
        text: this.sql.slice(start.pos, this.prevEnd),
        pos: start.pos,
      };
    }
    const expr = this.expr(
      first
        ? "Hinter SELECT fehlt, was ausgegeben werden soll, z. B. * oder ein Spaltenname."
        : "Hinter dem Komma fehlt eine Spalte.",
    );
    const text = this.sql.slice(start.pos, this.prevEnd);
    let alias: string | undefined;
    let bareAliasPos: number | undefined;
    if (this.acceptKw("AS")) {
      const tok = this.tok;
      if (tok.kind !== "id" && tok.kind !== "qid" && tok.kind !== "str")
        this.fail("Hinter AS fehlt der neue Name der Spalte.");
      alias = this.next().text;
    } else if (
      this.tok.kind === "qid" ||
      this.tok.kind === "str" ||
      (this.tok.kind === "id" && !RESERVED.has(this.tok.upper))
    ) {
      bareAliasPos = this.tok.pos;
      alias = this.next().text;
    }
    return { expr, alias, bareAliasPos, text, pos: start.pos };
  }

  private tableRef(): TableRef {
    const tok = this.tok;
    if (this.isOp("("))
      this.fail(
        "Unterabfragen in FROM gibt es hier nicht. Nutze eine Tabelle oder JOIN.",
      );
    if (tok.kind !== "id" && tok.kind !== "qid")
      this.fail("Hinter FROM (bzw. JOIN) fehlt der Name einer Tabelle.");
    if (tok.kind === "id" && RESERVED.has(tok.upper))
      this.fail("Hinter FROM (bzw. JOIN) fehlt der Name einer Tabelle.");
    this.next();
    let name = tok.text;
    if (this.isOp("."))
      this.fail("Tabellen mit Punkt im Namen gibt es hier nicht.");
    let alias: string | undefined;
    if (this.acceptKw("AS")) {
      const a = this.tok;
      if (a.kind !== "id" && a.kind !== "qid")
        this.fail("Hinter AS fehlt der Kurzname der Tabelle.");
      alias = this.next().text;
    } else if (
      this.tok.kind === "qid" ||
      (this.tok.kind === "id" && !RESERVED.has(this.tok.upper))
    ) {
      alias = this.next().text;
    }
    name = name.trim();
    return { name, alias, pos: tok.pos };
  }

  private joinClause(): JoinClause | undefined {
    const start = this.tok;
    let kind: JoinClause["kind"] = "inner";
    if (this.isKw("NATURAL"))
      this.fail(
        "NATURAL JOIN gibt es hier nicht. Schreibe JOIN … ON tabelle.spalte = tabelle.spalte.",
      );
    if (this.isKw("RIGHT") || this.isKw("FULL"))
      this.fail(
        `${start.upper} JOIN gibt es hier nicht. Vertausche die Tabellen und nutze LEFT JOIN.`,
      );
    if (this.isKw("LEFT")) {
      this.next();
      this.acceptKw("OUTER");
      kind = "left";
    } else if (this.isKw("INNER")) {
      this.next();
    } else if (this.isKw("CROSS")) {
      this.next();
      kind = "cross";
    }
    if (!this.isKw("JOIN")) {
      if (
        kind !== "inner" ||
        (start.kind === "id" &&
          ["INNER", "LEFT", "CROSS"].includes(start.upper))
      )
        this.fail(`Hinter ${start.upper} fehlt das Wort JOIN.`);
      return undefined;
    }
    this.next();
    const table = this.tableRef();
    if (this.isKw("USING"))
      this.fail(
        "USING gibt es hier nicht. Schreibe ON tabelle.spalte = tabelle.spalte.",
      );
    if (kind === "cross") return { kind, comma: false, table, pos: start.pos };
    if (!this.isKw("ON"))
      this.fail(
        `Zu JOIN ${table.name} gehört eine Bedingung: ON …, zum Beispiel ON tiere.gehege_id = gehege.id. (Ein Kreuzprodukt schreibst du mit CROSS JOIN.)`,
        this.tok,
      );
    this.next();
    const on = this.expr(
      "Hinter ON fehlt die Verbindungsbedingung, z. B. tiere.gehege_id = gehege.id.",
    );
    return { kind, comma: false, table, on, pos: start.pos };
  }

  // ---- Ausdrücke ----
  expr(missing: string): Expr {
    return this.or(missing);
  }
  private or(missing: string): Expr {
    let left = this.and(missing);
    while (this.isKw("OR")) {
      const pos = this.next().pos;
      left = {
        k: "bin",
        op: "OR",
        l: left,
        r: this.and("Hinter OR fehlt eine weitere Bedingung."),
        pos,
      };
    }
    return left;
  }
  private and(missing: string): Expr {
    let left = this.not(missing);
    while (this.isKw("AND")) {
      const pos = this.next().pos;
      left = {
        k: "bin",
        op: "AND",
        l: left,
        r: this.not("Hinter AND fehlt eine weitere Bedingung."),
        pos,
      };
    }
    return left;
  }
  private not(missing: string): Expr {
    if (this.isKw("NOT")) {
      const pos = this.next().pos;
      return {
        k: "un",
        op: "NOT",
        e: this.not("Hinter NOT fehlt eine Bedingung."),
        pos,
      };
    }
    return this.equality(missing);
  }
  private equality(missing: string): Expr {
    let left = this.relational(missing);
    for (;;) {
      const tok = this.tok;
      if (tok.kind === "op" && ["=", "==", "<>", "!="].includes(tok.text)) {
        this.next();
        const op =
          tok.text === "==" ? "=" : tok.text === "!=" ? "<>" : tok.text;
        left = {
          k: "bin",
          op,
          l: left,
          r: this.relational(`Hinter „${tok.text}“ fehlt ein Wert.`),
          pos: tok.pos,
        };
        continue;
      }
      if (this.isKw("IS")) {
        this.next();
        const not = this.acceptKw("NOT");
        if (this.acceptKw("NULL")) {
          left = { k: "isnull", e: left, not, pos: tok.pos };
        } else {
          const r = this.relational(
            "Hinter IS fehlt NULL (zum Beispiel IS NULL oder IS NOT NULL).",
          );
          left = {
            k: "bin",
            op: not ? "ISNOT" : "IS",
            l: left,
            r,
            pos: tok.pos,
          };
        }
        continue;
      }
      let not = false;
      let offset = 0;
      if (
        this.isKw("NOT") &&
        (this.isKw("LIKE", 1) || this.isKw("IN", 1) || this.isKw("BETWEEN", 1))
      ) {
        not = true;
        offset = 1;
      }
      if (this.isKw("LIKE", offset)) {
        if (offset) this.next();
        this.next();
        const p = this.relational("Hinter LIKE fehlt ein Muster, z. B. 'P%'.");
        if (this.isKw("ESCAPE")) this.fail("ESCAPE gibt es hier nicht.");
        left = { k: "like", e: left, p, not, pos: tok.pos };
        continue;
      }
      if (this.isKw("IN", offset)) {
        if (offset) this.next();
        this.next();
        if (!this.isOp("("))
          this.fail(
            "Hinter IN folgt eine Liste in Klammern, zum Beispiel IN ('Otter', 'Uhu').",
          );
        const open = this.next();
        if (this.isKw("SELECT"))
          this.fail(
            "Unterabfragen gibt es hier noch nicht. Nutze JOIN oder schreibe die Werte in die Liste.",
          );
        const list: Expr[] = [];
        if (!this.isOp(")")) {
          for (;;) {
            list.push(this.expr("Hinter dem Komma fehlt ein Wert."));
            if (!this.acceptOp(",")) break;
          }
        }
        if (!this.acceptOp(")"))
          this.fail("Die Klammer der IN-Liste wird nicht geschlossen.", open);
        left = { k: "in", e: left, list, not, pos: tok.pos };
        continue;
      }
      if (this.isKw("BETWEEN", offset)) {
        if (offset) this.next();
        this.next();
        const lo = this.relational("Hinter BETWEEN fehlt die untere Grenze.");
        if (!this.acceptKw("AND"))
          this.fail(
            "BETWEEN braucht zwei Grenzen mit AND dazwischen: BETWEEN 1 AND 5.",
          );
        const hi = this.relational("Hinter AND fehlt die obere Grenze.");
        left = { k: "between", e: left, lo, hi, not, pos: tok.pos };
        continue;
      }
      if (offset)
        this.fail(
          "Hinter NOT erwarte ich LIKE, IN oder BETWEEN.",
          this.t[this.i + 1],
        );
      return left;
    }
  }
  private relational(missing: string): Expr {
    let left = this.additive(missing);
    for (;;) {
      const tok = this.tok;
      if (tok.kind === "op" && ["<", "<=", ">", ">="].includes(tok.text)) {
        this.next();
        left = {
          k: "bin",
          op: tok.text,
          l: left,
          r: this.additive(`Hinter „${tok.text}“ fehlt ein Wert.`),
          pos: tok.pos,
        };
        continue;
      }
      return left;
    }
  }
  private additive(missing: string): Expr {
    let left = this.multiplicative(missing);
    while (this.isOp("+") || this.isOp("-")) {
      const tok = this.next();
      left = {
        k: "bin",
        op: tok.text,
        l: left,
        r: this.multiplicative(`Hinter „${tok.text}“ fehlt ein Wert.`),
        pos: tok.pos,
      };
    }
    return left;
  }
  private multiplicative(missing: string): Expr {
    let left = this.concat(missing);
    while (this.isOp("*") || this.isOp("/") || this.isOp("%")) {
      const tok = this.next();
      left = {
        k: "bin",
        op: tok.text,
        l: left,
        r: this.concat(`Hinter „${tok.text}“ fehlt ein Wert.`),
        pos: tok.pos,
      };
    }
    return left;
  }
  private concat(missing: string): Expr {
    let left = this.unary(missing);
    while (this.isOp("||")) {
      const tok = this.next();
      left = {
        k: "bin",
        op: "||",
        l: left,
        r: this.unary("Hinter || fehlt ein Wert."),
        pos: tok.pos,
      };
    }
    return left;
  }
  private unary(missing: string): Expr {
    if (this.isOp("-") || this.isOp("+")) {
      const tok = this.next();
      const e = this.unary(`Hinter „${tok.text}“ fehlt ein Wert.`);
      if (tok.text === "-" && e.k === "num")
        return { ...e, v: -e.v, pos: tok.pos };
      return { k: "un", op: tok.text as "-" | "+", e, pos: tok.pos };
    }
    return this.primary(missing);
  }

  private primary(missing: string): Expr {
    const tok = this.tok;
    if (tok.kind === "num") {
      this.next();
      return {
        k: "num",
        v: Number(tok.text),
        real: /[.eE]/.test(tok.text),
        pos: tok.pos,
      };
    }
    if (tok.kind === "str") {
      this.next();
      return { k: "str", v: tok.text, pos: tok.pos };
    }
    if (tok.kind === "op" && tok.text === "(") {
      this.next();
      if (this.isKw("SELECT"))
        this.fail(
          "Unterabfragen (ein SELECT in Klammern) gibt es hier noch nicht. Nutze JOIN oder GROUP BY.",
        );
      if (this.isOp(")")) this.fail("In den Klammern steht nichts.", tok);
      const inner = this.expr("In der Klammer fehlt ein Ausdruck.");
      if (!this.acceptOp(")"))
        this.fail(
          "Diese Klammer wird nicht geschlossen, es fehlt ein „)“.",
          tok,
        );
      return inner;
    }
    if (tok.kind === "id" || tok.kind === "qid") {
      if (tok.kind === "id") {
        if (tok.upper === "NULL") {
          this.next();
          return { k: "null", pos: tok.pos };
        }
        if (tok.upper === "TRUE" || tok.upper === "FALSE") {
          this.next();
          return {
            k: "num",
            v: tok.upper === "TRUE" ? 1 : 0,
            real: false,
            pos: tok.pos,
          };
        }
        if (tok.upper === "CASE")
          this.fail("CASE wird hier nicht unterstützt.");
        if (RESERVED.has(tok.upper)) this.fail(missing);
        if (this.isOp("(", 1)) return this.call();
      }
      this.next();
      if (this.isOp(".")) {
        this.next();
        const col = this.tok;
        if (this.isOp("*"))
          this.fail("t.* ist nur direkt hinter SELECT möglich.");
        if (col.kind !== "id" && col.kind !== "qid")
          this.fail(`Hinter „${tok.text}.“ fehlt ein Spaltenname.`);
        this.next();
        return {
          k: "col",
          table: tok.text,
          name: col.text,
          quoted: col.kind === "qid",
          pos: tok.pos,
        };
      }
      return {
        k: "col",
        name: tok.text,
        quoted: tok.kind === "qid",
        pos: tok.pos,
      };
    }
    if (tok.kind === "op" && tok.text === ")")
      this.fail("Hier ist eine schließende Klammer zu viel.");
    if (tok.kind === "op" && tok.text === "*")
      this.fail("Der Stern * steht nur direkt hinter SELECT oder in COUNT(*).");
    if (tok.kind === "op" && tok.text === ",")
      this.fail("Vor diesem Komma fehlt ein Wert.");
    this.fail(
      tok.kind === "eof" || tok.kind === "op"
        ? missing
        : `${missing} (Gefunden: ${this.describe(tok)}.)`,
    );
  }

  private call(): Expr {
    const nameTok = this.next();
    const name = nameTok.upper;
    const open = this.next();
    const known = [...AGGREGATES, ...SCALARS];
    if (name === "EXISTS")
      this.fail(
        "Unterabfragen gibt es hier noch nicht. Nutze LEFT JOIN … IS NULL.",
        nameTok,
      );
    if (!known.includes(name)) {
      const near = closest(name, known);
      this.fail(
        `Die Funktion „${nameTok.text}“ kenne ich nicht.${near ? ` Meintest du ${near}?` : ""} Es gibt: ${known.join(", ")}.`,
        nameTok,
      );
    }
    let star = false;
    let distinct = false;
    const args: Expr[] = [];
    if (this.isOp("*")) {
      if (name !== "COUNT")
        this.fail(
          `${name}(*) gibt es nicht, nur COUNT(*). Nenne bei ${name} eine Spalte.`,
        );
      this.next();
      star = true;
    } else if (!this.isOp(")")) {
      if (this.acceptKw("DISTINCT")) {
        distinct = true;
        if (!AGGREGATES.includes(name))
          this.fail(
            "DISTINCT gibt es nur in Aggregaten wie COUNT(DISTINCT spalte).",
            nameTok,
          );
      }
      for (;;) {
        args.push(this.expr(`In ${name}( ) fehlt ein Wert.`));
        if (!this.acceptOp(",")) break;
      }
    }
    if (!this.acceptOp(")"))
      this.fail(`Die Klammer von ${name}( wird nicht geschlossen.`, open);
    const need: Record<string, [number, number]> = {
      COUNT: [1, 1],
      SUM: [1, 1],
      AVG: [1, 1],
      MIN: [1, 1],
      MAX: [1, 1],
      LOWER: [1, 1],
      UPPER: [1, 1],
      LENGTH: [1, 1],
      ABS: [1, 1],
      ROUND: [1, 2],
      COALESCE: [2, 99],
      IFNULL: [2, 2],
    };
    const [lo, hi] = need[name];
    if (!star && (args.length < lo || args.length > hi)) {
      const plural = (n: number) => `${n} Wert${n === 1 ? "" : "e"}`;
      const hint =
        (name === "MIN" || name === "MAX") && args.length > 1
          ? ` (${name} mit mehreren Werten gibt es hier nicht.)`
          : "";
      this.fail(
        args.length < lo
          ? `${name} braucht ${lo === hi ? plural(lo) : `mindestens ${plural(lo)}`} in der Klammer.`
          : `${name} nimmt höchstens ${plural(hi)} in der Klammer.${hint}`,
        nameTok,
      );
    }
    return { k: "fn", name, args, star, distinct, pos: nameTok.pos };
  }
}

function hasCol(e: Expr): boolean {
  switch (e.k) {
    case "col":
      return true;
    case "un":
    case "isnull":
      return hasCol(e.e);
    case "bin":
      return hasCol(e.l) || hasCol(e.r);
    case "like":
      return hasCol(e.e) || hasCol(e.p);
    case "in":
      return hasCol(e.e) || e.list.some(hasCol);
    case "between":
      return hasCol(e.e) || hasCol(e.lo) || hasCol(e.hi);
    case "fn":
      return e.args.some(hasCol);
    default:
      return false;
  }
}
