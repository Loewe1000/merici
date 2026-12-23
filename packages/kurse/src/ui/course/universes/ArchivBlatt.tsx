import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { SelectStmt } from "../../../course/sql/parser";
import type { SqlStage, SqlTable, SqlValue } from "../../../course/sql/types";
import { groupStarts, joinStarts, reduced, rowNames, useRowFlight } from "./archivFlug";
import { bare, falten, faltenKarte, lies, pruefSpalten, zahlSpalten, type Sicht } from "./archivSpalten";
import { Tier } from "./ArchivTiere";

/**
 * Die Blätter des Datenarchivs: Karteiblatt (eine Tabelle der Datenbank), Arbeitsblatt (Zwischentabelle einer Klausel) und
 * Ergebnis. Jede Tabelle hat eine feste Farbe am Reiter; im Verbund zeigen die Farben, von welcher Karte eine Spalte stammt.
 */

const rowsText = (n: number) => `${n} ${n === 1 ? "Zeile" : "Zeilen"}`;
const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ") || undefined;

function Cell({ column, value }: { column: string; value: SqlValue }) {
  if (value === null) return <i className="archiv-null">NULL</i>;
  return (
    <>
      {bare(column) === "art" && <Tier art={value} />}
      {String(value)}
    </>
  );
}

function Row({
  columns,
  values,
  name,
  von,
  className,
  zahl,
  sicht,
  cell,
}: {
  columns: string[];
  values: SqlValue[];
  /** Zahlenspalten (rechtsbündig). */
  zahl: boolean[];
  /** Sichtbare und zusammengeklappte Spalten; ohne Angabe alle. */
  sicht?: Sicht[];
  name?: string;
  von?: string;
  className?: string;
  /** Zusätzliche Klasse je Spalte. */
  cell?: (c: number) => string | undefined;
}) {
  return (
    <tr data-key={name} data-von={von} className={className}>
      {(sicht ?? values.map((_, c) => c)).map((c) =>
        typeof c === "number" ? (
          <td key={c} className={cx(zahl[c] && "is-number", cell?.(c))}>
            <Cell column={columns[c] ?? ""} value={values[c]} />
          </td>
        ) : (
          <td key={c[0]} className={cx("is-falt", cell?.(c[0]))}>
            …
          </td>
        ),
      )}
    </tr>
  );
}

/** Trennzeile oder Gruppenkopf über die ganze Breite. */
const Wide = ({ span, name, className, children }: { span: number; name: string; className: string; children: ReactNode }) => (
  <tr data-key={name} className={className}>
    <td colSpan={span}>
      <span>{children}</span>
    </td>
  </tr>
);

/** Rollt den Kasten seitlich, bis die geprüften oder gewählten Spalten zu sehen sind. */
function zeigeSpalten(box: HTMLElement | null) {
  const heads = [...(box?.querySelectorAll<HTMLElement>("th.is-pruef, th.is-col") ?? [])];
  if (!box || !heads.length || box.scrollWidth <= box.clientWidth) return;
  const left = Math.min(...heads.map((h) => h.offsetLeft)) - 12,
    right = Math.max(...heads.map((h) => h.offsetLeft + h.offsetWidth)) + 12;
  const to = right - left > box.clientWidth || left < box.scrollLeft ? left : Math.max(box.scrollLeft, right - box.clientWidth);
  box.scrollTo({ left: to, behavior: reduced() ? "auto" : "smooth" });
}

const NONE: Set<string> = new Set();

// ------------------------------------------------------------------ Karteiblatt

/**
 * Eine Tabelle des Archivs. Beim Filtern (`sort`) rücken die passenden Zeilen nach oben, die übrigen rutschen unter einen Trennstrich;
 * liegen mehrere Tabellen auf dem Tisch, bleiben alle Zeilen an ihrem Platz und treten nur zurück.
 */
export function Karteiblatt({
  table,
  hot,
  hits,
  dim,
  sort,
  columns,
  pruef = NONE,
  keys,
  dataLabel,
  stmt = null,
  speed,
}: {
  table: SqlTable;
  /** Die Tabelle ist im aktuellen Schritt „dran“. */
  hot: boolean;
  /** Zeilen, die im aktuellen Schritt noch dabei sind (nur wenn `dim`). */
  hits: Set<number>;
  dim: boolean;
  sort: boolean;
  /** Spalten, die SELECT auswählt (leer: keine Hervorhebung). */
  columns: Set<string>;
  /** Spalten, die WHERE gerade prüft. */
  pruef?: Set<string>;
  /** Schlüsselspalten, die ein Faden verbindet („tabelle.spalte“). */
  keys?: Set<string>;
  /** Beschriftung „Daten: tiere“ (das, worauf die Abfrage zugreift). */
  dataLabel?: boolean;
  /** Gelaufene Abfrage: Ist das Blatt zu breit, klappen Spalten zusammen, die sie nicht nutzt. */
  stmt?: SelectStmt | null;
  speed: number;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLTableSectionElement>(null);
  const parted = dim && sort;
  const order = useMemo(() => {
    const all = table.rows.map((_, i) => i);
    return parted ? { in: all.filter((i) => hits.has(i)), out: all.filter((i) => !hits.has(i)) } : { in: all, out: [] };
  }, [table, parted, hits]);
  useRowFlight(body, `${parted}|${order.in.join()}`, speed);

  const first = dim && hits.size ? Math.min(...hits) : -1;
  // Die passenden Zeilen sollen im Sichtfeld stehen, auch in langen Tabellen.
  useEffect(() => {
    const box = scroller.current;
    if (!box || !dim) return;
    if (parted) {
      box.scrollTop = 0;
      return;
    }
    const row = box.querySelector<HTMLElement>(`tr[data-key="${first}"]`);
    if (!row) return;
    const head = box.querySelector("thead")?.offsetHeight ?? 0;
    const top = row.offsetTop - head;
    if (top < box.scrollTop || top > box.scrollTop + box.clientHeight - 2 * head) box.scrollTop = Math.max(0, top - head);
  }, [first, parted, dim]);

  const [stufe, setStufe] = useState(0);
  const [offen, setOffen] = useState(false);
  const blatt = useRef<HTMLElement>(null);
  const grenze = sort ? 1 : 2;
  // Bei neuer Abfrage und anderer Breite von vorn: Stufe für Stufe klappen, bis das Blatt passt.
  useLayoutEffect(() => {
    setStufe(0);
    setOffen(false);
    const host = blatt.current?.closest<HTMLElement>(".archiv-rolle");
    if (!host || !stmt) return;
    let breite = host.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (Math.abs(host.offsetWidth - breite) < 2) return;
      breite = host.offsetWidth;
      setStufe(0);
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, [stmt, table]);
  useLayoutEffect(() => {
    const box = scroller.current;
    if (box && stmt && !offen && stufe < grenze && box.scrollWidth > box.clientWidth + 1) setStufe(stufe + 1);
  });
  const sicht = useMemo(() => faltenKarte(stmt, table, keys, offen ? 0 : stufe), [stmt, table, keys, offen, stufe]);
  const gefaltet = sicht.length < table.columns.length;

  const spaltenKey = [...pruef, ...columns].join();
  useEffect(() => zeigeSpalten(scroller.current), [spaltenKey, sicht]);

  const zahl = useMemo(() => zahlSpalten(table.columns, table.rows), [table]);
  const fks = new Map(table.foreignKeys?.map((fk) => [fk.column, fk.references]));
  const marked = columns.size > 0;
  const cell = (c: number) => (marked ? (columns.has(table.columns[c]) ? "is-col" : "is-off") : pruef.has(table.columns[c]) ? "is-pruef" : undefined);
  const row = (r: number) => (
    <Row
      key={r}
      name={String(r)}
      columns={table.columns}
      values={table.rows[r]}
      zahl={zahl}
      sicht={sicht}
      cell={(c) => (sicht.includes(c) ? cell(c) : undefined)}
      className={dim ? (hits.has(r) ? "is-hit" : "is-dim") : undefined}
    />
  );
  return (
    <section className={cx("archiv-sheet", `t-${table.name}`, hot && "is-hot")} aria-label={`Tabelle ${table.name}`} ref={blatt}>
      <div className="archiv-kopfzeile">
        <h3 className="archiv-reiter">
          {/* Neben dem Knopf ist in schmalen Blättern kein Platz für den Zusatz. */}
          {dataLabel && (sort || !gefaltet) && <span className="archiv-daten">Daten: </span>}
          {table.name} <small>{rowsText(table.rows.length)}</small>
        </h3>
        {(gefaltet || offen) && (
          <button type="button" className="archiv-falzknopf" aria-pressed={offen} onClick={() => setOffen(!offen)}>
            {offen ? "Weniger" : `Alle ${table.columns.length} Spalten`}
          </button>
        )}
      </div>
      <div className="archiv-karte">
        <div className="archiv-scroll is-tall" ref={scroller} tabIndex={0}>
          <table className="archiv-table">
            <thead>
              <tr>
                {sicht.map((c) => {
                  if (typeof c !== "number") {
                    const namen = c.map((i) => table.columns[i]).join(", ");
                    return (
                      <th key="falz" scope="col" className="is-falt" title={`Weitere Spalten: ${namen}`} aria-label={`${c.length} weitere Spalten: ${namen}`}>
                        +{c.length}
                      </th>
                    );
                  }
                  const column = table.columns[c];
                  const ref = fks.get(column);
                  return (
                    <th
                      key={column}
                      scope="col"
                      data-col={`${table.name}.${column}`}
                      className={cx(zahl[c] && "is-number", cell(c), keys?.has(`${table.name}.${column}`) && "is-key")}
                      title={column === table.primaryKey ? "Primärschlüssel" : ref ? `Fremdschlüssel auf ${ref.table}.${ref.column}` : undefined}
                    >
                      {column === table.primaryKey ? <u>{column}</u> : column}
                      {ref && <span aria-hidden="true"> →</span>}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody ref={body}>
              {order.in.map(row)}
              {order.out.length > 0 && (
                <Wide span={sicht.length} name="trenner" className="archiv-trenner">
                  {rowsText(order.out.length)} nicht mehr dabei
                </Wide>
              )}
              {order.out.map(row)}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ Köpfe mit Tabellennamen

/** Zusammenhängende Spalten derselben Tabelle („t.name“, „t.art“ gehören zu t). */
interface Part {
  prefix: string;
  /** Name der Tabelle hinter dem Kurznamen. */
  table: string;
  from: number;
  span: number;
}
function partsOf(stage: SqlStage, stages: SqlStage[]): Part[] {
  const parts: Part[] = [];
  stage.columns.forEach((label, c) => {
    const prefix = label.includes(".") ? label.slice(0, label.lastIndexOf(".")) : "";
    const last = parts[parts.length - 1];
    if (last?.prefix === prefix) last.span++;
    else parts.push({ prefix, table: prefix, from: c, span: 1 });
  });
  // Nur eine Zeile mit Partner in jeder Tabelle nennt alle Namen (LEFT JOIN lässt Lücken): notfalls in früheren Stufen suchen.
  const full = [stage, ...stages]
    .filter((s) => s.columns.join() === stage.columns.join())
    .flatMap((s) => s.origins)
    .find((origin) => origin.length === parts.length);
  if (full) parts.forEach((part, i) => part.prefix && (part.table = full[i].table));
  return parts;
}

// ------------------------------------------------------------------ Arbeitsblatt

/**
 * Die Zwischentabelle einer Klausel. Sie beginnt mit dem Stand davor: Wegfallende Zeilen rutschen hinaus, dann rücken die übrigen
 * zusammen, sortieren sich um oder bilden Stapel. Beim Verbund fahren die Karten der Tabellen von beiden Seiten zusammen.
 */
export function Arbeitsblatt({
  stages,
  index,
  query,
  speed,
}: {
  stages: SqlStage[];
  index: number;
  query: string;
  speed: number;
}) {
  const stage = stages[index];
  const before = index > 0 ? stages[index - 1] : undefined;
  const same = !!before && before.columns.join() === stage.columns.join();
  const [arrived, setArrived] = useState<SqlStage | null>(null);
  const start = same && arrived !== stage && !reduced();
  useEffect(() => {
    if (!same || reduced()) return;
    const timer = window.setTimeout(() => setArrived(stage), 440 / speed);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);
  const shown = start ? before! : stage;

  const names = useMemo(() => rowNames(shown), [shown]);
  const staying = useMemo(() => (start ? new Set(rowNames(stage)) : null), [start, stage]);
  const starts = useMemo(() => {
    const davor = stages.slice(0, stages.indexOf(shown)).reverse();
    return shown.clause === "JOIN" ? joinStarts(shown, davor[0]) : groupStarts(shown, davor.find((s) => s.groups));
  }, [shown, stages]);
  const parts = useMemo(() => partsOf(shown, stages), [shown, stages]);
  const wide = parts.length > 1;
  const partOf = shown.columns.map((_, c) => parts.findIndex((p) => c >= p.from && c < p.from + p.span));
  const joining = shown.clause === "JOIN";
  const body = useRef<HTMLTableElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useRowFlight(body, `${stages.indexOf(shown)}`, speed);
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [shown]);

  // Geprüft wird, was die Klausel vergleicht; auch schon, während die alten Zeilen noch dastehen.
  const stmt = useMemo(() => lies(query), [query]);
  const pruef = useMemo(() => pruefSpalten(stmt, stages, index, shown.columns), [stmt, stages, index, shown]);
  // Zu breit für das Blatt? Dann klappen unbeteiligte Spalten zusammen: Stufe für Stufe, bis alles passt.
  const foldKey = `${shown.columns.join()}|${pruef.join()}`;
  const [fold, setFold] = useState({ key: foldKey, stufe: 0 });
  const [offen, setOffen] = useState(false);
  const stufe = fold.key === foldKey ? fold.stufe : 0;
  const breit = useRef<HTMLDivElement>(null);
  const breite = useRef(0);
  useLayoutEffect(() => {
    const box = scroller.current;
    const host = breit.current?.parentElement;
    // Der zweite Vergleich schließt Rollbalken aus: Eng ist es nur, wenn das Blatt die ganze Breite braucht.
    if (box && host && !offen && stufe < 3 && box.scrollWidth > box.clientWidth + 1 && box.scrollWidth + 36 > host.clientWidth)
      setFold({ key: foldKey, stufe: stufe + 1 });
  }, [foldKey, stufe, offen, fold]);
  useEffect(() => {
    const host = breit.current?.parentElement;
    if (!host) return;
    breite.current = host.clientWidth;
    const observer = new ResizeObserver(() => {
      if (Math.abs(host.clientWidth - breite.current) < 2) return;
      breite.current = host.clientWidth;
      setFold({ key: "", stufe: 0 });
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, []);
  const sicht = useMemo(() => falten(stmt, shown.columns, parts, pruef, offen ? 0 : stufe), [stmt, shown, parts, pruef, offen, stufe]);
  const erste = (s: Sicht) => (typeof s === "number" ? s : s[0]);
  const naht = new Set(sicht.filter((s, i) => i > 0 && partOf[erste(s)] !== partOf[erste(sicht[i - 1])]).map(erste));
  const zahl = useMemo(() => zahlSpalten(shown.columns, shown.rows), [shown]);
  useEffect(() => zeigeSpalten(scroller.current), [foldKey, stufe, offen]);

  const cell = (c: number) =>
    cx(
      naht.has(c) && "is-naht",
      pruef.includes(c) && "is-pruef",
      joining && (partOf[c] === parts.length - 1 ? "von-rechts" : parts.length === 2 && "von-links"),
    );
  const row = (r: number) => (
    <Row
      key={names[r]}
      name={names[r]}
      von={starts[r]}
      columns={shown.columns}
      values={shown.rows[r]}
      zahl={zahl}
      sicht={sicht}
      cell={cell}
      className={cx(!!staying && !staying.has(names[r]) && "is-weg", joining && "is-fund")}
    />
  );
  const keys = shown.groups ? pruefSpalten(stmt, stages, stages.indexOf(shown)) : [];
  const cut = (stage.total ?? stage.rows.length) - stage.rows.length;
  return (
    <div className="archiv-middle" ref={breit}>
      <div className="archiv-kopfzeile">
        <h3 className="archiv-reiter">
          Zwischentabelle nach {stage.clause} <small>{rowsText(stage.total ?? stage.rows.length)}</small>
        </h3>
        {(stufe > 0 || offen) && (
          <button type="button" className="archiv-falzknopf" aria-pressed={offen} onClick={() => setOffen(!offen)}>
            {offen ? "Nur wichtige Spalten" : `Alle ${shown.columns.length} Spalten`}
          </button>
        )}
      </div>
      <div className="archiv-karte">
        <div className="archiv-scroll is-tall" role="region" aria-label={`Zwischentabelle nach ${stage.clause}`} tabIndex={0} ref={scroller}>
          <table className="archiv-table" ref={body}>
            <thead>
              {wide && (
                <tr className="archiv-herkunft">
                  {parts.map((part) => (
                    <th key={part.from} colSpan={sicht.filter((s) => parts[partOf[erste(s)]] === part).length} scope="colgroup" className={cx(`t-${part.table}`, part.from > 0 && "is-naht")}>
                      <span>
                        <b>
                          {part.table}
                          {part.table !== part.prefix && <small> AS {part.prefix}</small>}
                        </b>
                      </span>
                    </th>
                  ))}
                </tr>
              )}
              <tr>
                {sicht.map((c) =>
                  typeof c === "number" ? (
                    <th key={c} scope="col" className={cx(zahl[c] && "is-number", naht.has(c) && "is-naht", pruef.includes(c) && "is-pruef")}>
                      {parts[partOf[c]].prefix ? bare(shown.columns[c]) : shown.columns[c]}
                    </th>
                  ) : (
                    <th
                      key={c[0]}
                      scope="col"
                      className={cx("is-falt", naht.has(c[0]) && "is-naht")}
                      title={`Weitere Spalten: ${c.map((i) => bare(shown.columns[i])).join(", ")}`}
                      aria-label={`${c.length} weitere ${c.length === 1 ? "Spalte" : "Spalten"}: ${c.map((i) => bare(shown.columns[i])).join(", ")}`}
                    >
                      +{c.length}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            {shown.groups?.length ? (
              shown.groups.map((group, g) => (
                <tbody key={names[group[0]] ?? g} className="archiv-stapel">
                  <Wide span={sicht.length} name={`gruppe-${names[group[0]]}`} className="archiv-gruppe">
                    {group.length && keys.length
                      ? keys.map((c, i) => (
                          <Fragment key={c}>
                            {i > 0 && ", "}
                            {bare(shown.columns[c])} = <Cell column={shown.columns[c]} value={shown.rows[group[0]][c]} />
                          </Fragment>
                        ))
                      : shown.groups!.length === 1
                        ? "Alle zusammen"
                        : `Gruppe ${g + 1}`}
                    <b>{rowsText(group.length)}</b>
                  </Wide>
                  {group.map(row)}
                </tbody>
              ))
            ) : (
              <tbody>
                {shown.rows.map((_, r) => row(r))}
                {shown.rows.length === 0 && <Empty span={sicht.length} />}
              </tbody>
            )}
          </table>
          {cut > 0 && <p className="archiv-rest">und {rowsText(cut)} mehr</p>}
        </div>
      </div>
    </div>
  );
}

const Empty = ({ span }: { span: number }) => (
  <tr>
    <td className="archiv-empty" colSpan={Math.max(1, span)}>
      Keine Zeilen
    </td>
  </tr>
);

/** Das Ergebnis: Zeile für Zeile auf ein frisches Blatt, am Ende der Stempel. */
export function Ergebnis({
  columns,
  rows,
  shown,
  stamp,
}: {
  columns: string[];
  rows: SqlValue[][];
  /** So viele Zeilen liegen schon auf dem Blatt. */
  shown: number;
  stamp: "ok" | "nein" | null;
}) {
  const total = rows.length;
  const done = shown >= total;
  const zahl = useMemo(() => zahlSpalten(columns, rows), [columns, rows]);
  const scroller = useRef<HTMLDivElement>(null);
  // Beim Aufbau läuft der Blick mit, am Ende steht wieder der Anfang da.
  useEffect(() => {
    const box = scroller.current;
    if (box) box.scrollTop = done ? 0 : box.scrollHeight;
  }, [shown, done]);
  return (
    <section className="archiv-result" aria-label="Ergebnis">
      <div className="archiv-kopfzeile">
        <h3 className="archiv-reiter">
          Ergebnis <small>{done ? rowsText(total) : `${shown} von ${total} Zeilen`}</small>
        </h3>
        {/* Der Platz des Stempels ist von Anfang an frei, damit das Blatt am Ende nicht rückt. */}
        <span className={`archiv-stempel ${stamp ? `is-${stamp}` : ""}`} aria-hidden="true">
          {stamp === "nein" ? "Noch nicht" : "Geprüft"}
        </span>
      </div>
      <div className="archiv-karte">
        <div className="archiv-scroll is-tall" role="region" aria-label="Ergebnistabelle" tabIndex={0} ref={scroller}>
          <table className="archiv-table">
            <thead>
              <tr>
                {columns.map((column, i) => (
                  <th key={i} scope="col" className={zahl[i] ? "is-number" : undefined}>
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, shown).map((values, r) => (
                <Row key={r} columns={columns} values={values} zahl={zahl} className="is-neu" />
              ))}
              {total === 0 && <Empty span={columns.length} />}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
