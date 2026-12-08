// Namensraum je Fach in EINER SQLite-Datei: Tabellen und Indexe eines Fachs heißen `<fach>__<name>` (docs: Ein-Container-Umbau).
// Der Fachcode schreibt weiter `SELECT … FROM users`; diese Datei schreibt solches SQL um. Ein Tokenizer (kein Regex über den Text)
// erkennt Zeichenketten, quotierte Namen, Kommentare und Parameter und ersetzt nur Wörter, die Tabellen- oder Indexnamen des Fachs sind.
//
// Regeln (Tests: tests/fach-praefix.test.ts):
// - Name nach `.` ist eine Spalte (`u.users` gibt es nicht, aber `x.sessions`), außer vor dem Punkt steht `main`/`temp` (Schema).
// - Name nach `AS` ist ein Alias und bleibt.
// - Mehrdeutige Namen (Tabellenname, der auch Spaltenname ist: nur `sessions`) werden nur in Tabellenstellung ersetzt
//   (nach FROM, JOIN, INTO, UPDATE, TABLE, EXISTS, REFERENCES, ON, TO, INDEX, oder als Qualifizierer vor `.`).
// - `sqlite_master`/`sqlite_schema` wird zur TEMP-Sicht `merici_master` (nur Objekte des Fachs, Namen und SQL ohne Präfix).
// - PRAGMA-Formen mit Tabellenargument (`table_info(x)`, `pragma_table_info('x')` …) bekommen das Präfix im Argument.
// - `PRAGMA foreign_key_check` ohne Argument prüft nur die Tabellen des Fachs.
// - `CREATE … TABLE/INDEX name` und `ALTER TABLE … RENAME TO name` lernen neue Namen, bevor umgeschrieben wird.

export type Token = { t: "ws" | "cmt" | "str" | "qid" | "word" | "num" | "param" | "p"; v: string; name?: string };

const WORD_START = /[A-Za-z_\u0080-￿]/;
const WORD_CHAR = /[A-Za-z0-9_$\u0080-￿]/;

/** Zerlegt SQL in Token. `name` ist bei Wörtern und quotierten Namen der Name ohne Anführungszeichen. */
export function tokenize(sql: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  const n = sql.length;
  while (i < n) {
    const c = sql[i];
    const start = i;
    if (/\s/.test(c)) {
      while (i < n && /\s/.test(sql[i])) i++;
      out.push({ t: "ws", v: sql.slice(start, i) });
    } else if (c === "-" && sql[i + 1] === "-") {
      while (i < n && sql[i] !== "\n") i++;
      out.push({ t: "cmt", v: sql.slice(start, i) });
    } else if (c === "/" && sql[i + 1] === "*") {
      const end = sql.indexOf("*/", i + 2);
      i = end < 0 ? n : end + 2;
      out.push({ t: "cmt", v: sql.slice(start, i) });
    } else if (c === "'") {
      i++;
      while (i < n) {
        if (sql[i] === "'") {
          if (sql[i + 1] === "'") i += 2;
          else { i++; break; }
        } else i++;
      }
      const v = sql.slice(start, i);
      out.push({ t: "str", v, name: v.slice(1, -1).replace(/''/g, "'") });
    } else if (c === '"' || c === "`") {
      i++;
      while (i < n) {
        if (sql[i] === c) {
          if (sql[i + 1] === c) i += 2;
          else { i++; break; }
        } else i++;
      }
      const v = sql.slice(start, i);
      out.push({ t: "qid", v, name: v.slice(1, -1).split(c + c).join(c) });
    } else if (c === "[") {
      const end = sql.indexOf("]", i + 1);
      i = end < 0 ? n : end + 1;
      const v = sql.slice(start, i);
      out.push({ t: "qid", v, name: v.slice(1, -1) });
    } else if (c === "?" ) {
      i++;
      while (i < n && /[0-9]/.test(sql[i])) i++;
      out.push({ t: "param", v: sql.slice(start, i) });
    } else if ((c === ":" || c === "@" || c === "$") && i + 1 < n && WORD_START.test(sql[i + 1])) {
      i++;
      while (i < n && (WORD_CHAR.test(sql[i]) || sql[i] === ":")) i++;
      out.push({ t: "param", v: sql.slice(start, i) });
    } else if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(sql[i + 1] ?? ""))) {
      while (i < n && /[0-9A-Za-z_.]/.test(sql[i])) {
        // Exponent mit Vorzeichen (1e-5)
        if ((sql[i] === "e" || sql[i] === "E") && (sql[i + 1] === "-" || sql[i + 1] === "+")) i += 2;
        else i++;
      }
      out.push({ t: "num", v: sql.slice(start, i) });
    } else if (WORD_START.test(c)) {
      while (i < n && WORD_CHAR.test(sql[i])) i++;
      const v = sql.slice(start, i);
      out.push({ t: "word", v, name: v });
    } else {
      out.push({ t: "p", v: c });
      i++;
    }
  }
  return out;
}

/** Tabellennamen, die zugleich als Spaltennamen vorkommen: nur in Tabellenstellung ersetzen (Wächter-Test hält die Menge fest). */
export const MEHRDEUTIG = new Set(["sessions"]);

const TABELLEN_STELLUNG = new Set(["from", "join", "into", "update", "table", "exists", "references", "on", "to", "index"]);
const PRAGMA_MIT_TABELLE = new Set(["table_info", "table_xinfo", "index_list", "index_info", "index_xinfo", "foreign_key_list", "foreign_key_check"]);
const MASTER = new Set(["sqlite_master", "sqlite_schema", "sqlite_temp_master", "sqlite_temp_schema"]);
/** Name der TEMP-Sicht, die `sqlite_master` je Verbindung ersetzt */
export const MASTER_SICHT = "merici_master";

const sig = (toks: Token[], i: number, dir: -1 | 1): number => {
  let j = i + dir;
  while (j >= 0 && j < toks.length && (toks[j].t === "ws" || toks[j].t === "cmt")) j += dir;
  return j;
};
const kw = (tok: Token | undefined) => (tok && tok.t === "word" ? tok.v.toLowerCase() : "");

function quoteLike(tok: Token, name: string): string {
  if (tok.t === "word") return name;
  const q = tok.v[0];
  if (q === "[") return `[${name}]`;
  if (q === "'") return `'${name.replace(/'/g, "''")}'`;
  return q + name.split(q).join(q + q) + q;
}

/** Namen, die eine Anweisung neu anlegt (CREATE TABLE/INDEX/VIEW/TRIGGER, ALTER … RENAME TO): werden vor dem Umschreiben gelernt. */
export function neueNamen(toks: Token[]): string[] {
  const names: string[] = [];
  for (let i = 0; i < toks.length; i++) {
    const k = kw(toks[i]);
    if (k === "create") {
      let j = sig(toks, i, 1);
      while (["temp", "temporary", "unique", "virtual"].includes(kw(toks[j]))) j = sig(toks, j, 1);
      if (!["table", "index", "view", "trigger"].includes(kw(toks[j]))) continue;
      j = sig(toks, j, 1);
      if (kw(toks[j]) === "if") j = sig(toks, sig(toks, sig(toks, j, 1), 1), 1);
      // Schema-Präfix main./temp.
      if (toks[sig(toks, j, 1)]?.v === "." && ["main", "temp"].includes(kw(toks[j]))) j = sig(toks, sig(toks, j, 1), 1);
      const tok = toks[j];
      if (tok && (tok.t === "word" || tok.t === "qid") && tok.name) names.push(tok.name.toLowerCase());
    } else if (k === "rename") {
      let j = sig(toks, i, 1);
      if (kw(toks[j]) !== "to") continue;
      j = sig(toks, j, 1);
      const tok = toks[j];
      // RENAME COLUMN a TO b: Spalte, kein Tabellenname (dort folgt nach RENAME das Wort COLUMN oder ein Spaltenname)
      if (tok && (tok.t === "word" || tok.t === "qid") && tok.name) names.push(tok.name.toLowerCase());
    }
  }
  return names;
}

export type Umschreiber = {
  readonly fach: string;
  readonly praefix: string;
  /** bekannte Tabellen- und Indexnamen des Fachs (ohne Präfix, klein) */
  readonly namen: Set<string>;
  rewrite(sql: string): string;
  /** entfernt das Präfix aus SQL-Text (für die Sicht merici_master) */
  unsql(sql: string | null): string | null;
  /** entfernt das Präfix aus einem Objektnamen */
  unname(name: string | null): string | null;
};

/** Ein Umschreiber je Verbindung. `fach`: kurzer Fachschlüssel (mathe, physik, informatik, musik). */
export function umschreiber(fach: string, startNamen: Iterable<string>): Umschreiber {
  if (!/^[a-z][a-z0-9]*$/.test(fach)) throw new Error(`Ungültiger Fachschlüssel für den Namensraum: ${fach}`);
  const praefix = `${fach}__`;
  const namen = new Set<string>();
  for (const name of startNamen) namen.add(name.toLowerCase());
  const cache = new Map<string, string>();

  const unname = (name: string | null): string | null => {
    if (name == null) return name;
    if (name.toLowerCase().startsWith(praefix)) return name.slice(praefix.length);
    const auto = "sqlite_autoindex_";
    if (name.toLowerCase().startsWith(auto + praefix)) return auto + name.slice(auto.length + praefix.length);
    return name;
  };

  function rewriteUncached(sql: string): string {
    const toks = tokenize(sql);
    let gelernt = false;
    for (const name of neueNamen(toks)) {
      if (!name.startsWith(praefix) && !namen.has(name)) { namen.add(name); gelernt = true; }
    }
    if (gelernt) cache.clear();
    const out: string[] = new Array(toks.length);
    for (let i = 0; i < toks.length; i++) {
      const tok = toks[i];
      out[i] = tok.v;
      if (tok.t !== "word" && tok.t !== "qid" && tok.t !== "str") continue;
      const lower = (tok.name ?? "").toLowerCase();
      const pi = sig(toks, i, -1);
      const prev = toks[pi];
      const ni = sig(toks, i, 1);
      const next = toks[ni];

      if (tok.t === "str") {
        // Zeichenkette als Tabellenargument einer PRAGMA-Form: PRAGMA table_info('x') oder pragma_table_info('x')
        if (!namen.has(lower) || prev?.v !== "(") continue;
        const fn = kw(toks[sig(toks, pi, -1)]);
        if (PRAGMA_MIT_TABELLE.has(fn) || PRAGMA_MIT_TABELLE.has(fn.replace(/^pragma_/, ""))) out[i] = quoteLike(tok, praefix + tok.name);
        continue;
      }

      if (MASTER.has(lower)) {
        out[i] = MASTER_SICHT;
        // main.sqlite_master → merici_master (die Sicht liegt im Schema temp)
        if (prev?.v === "." && ["main", "temp"].includes(kw(toks[sig(toks, pi, -1)]))) {
          const si = sig(toks, pi, -1);
          for (let k = si; k < i; k++) out[k] = "";
        }
        continue;
      }

      if (tok.t === "word" && lower === "foreign_key_check" && kw(prev) === "pragma" && next?.v !== "(" && next?.v !== "=") {
        // PRAGMA foreign_key_check ohne Tabelle: nur die eigenen Tabellen, Namen ohne Präfix
        out[pi] = "";
        out[i] =
          `SELECT merici_unname("table") AS "table", rowid, merici_unname(parent) AS parent, fkid FROM pragma_foreign_key_check() ` +
          `WHERE substr("table", 1, ${praefix.length}) = '${praefix}'`;
        for (let k = pi + 1; k < i; k++) out[k] = "";
        continue;
      }

      if (!namen.has(lower) || lower.startsWith(praefix)) continue;
      if (prev?.v === ".") {
        const schema = kw(toks[sig(toks, pi, -1)]);
        if (schema !== "main" && schema !== "temp") continue;
      }
      if (kw(prev) === "as") continue;
      if (MEHRDEUTIG.has(lower)) {
        const tabellenStellung = TABELLEN_STELLUNG.has(kw(prev)) || next?.v === "." || (prev?.v === "(" && kw(toks[sig(toks, pi, -1)]) && PRAGMA_MIT_TABELLE.has(kw(toks[sig(toks, pi, -1)]).replace(/^pragma_/, "")));
        if (!tabellenStellung) continue;
      }
      out[i] = quoteLike(tok, praefix + tok.name);
    }
    return out.join("");
  }

  return {
    fach,
    praefix,
    namen,
    rewrite(sql: string): string {
      const hit = cache.get(sql);
      if (hit !== undefined) return hit;
      const result = rewriteUncached(sql);
      if (cache.size >= 5000) cache.clear();
      cache.set(sql, result);
      return result;
    },
    unsql(sql: string | null): string | null {
      if (sql == null) return sql;
      return tokenize(sql)
        .map((tok) => {
          if ((tok.t === "word" || tok.t === "qid") && tok.name && tok.name.toLowerCase().startsWith(praefix)) return quoteLike(tok, tok.name.slice(praefix.length));
          return tok.v;
        })
        .join("");
    },
    unname,
  };
}
