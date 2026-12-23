import type { SqlDatabase, SqlTable } from "../../../course/sql/types";
import {
  erEntities,
  erRelations,
  relationSentence,
  relationVerb,
  type ErRelation,
} from "../../../course/universes/archivEr";

/**
 * ER-Übersicht der Naturstation: Entitäten als Kästen, Beziehungen als Rauten mit Kardinalitäten.
 * Mit `resolved` zeigt es dasselbe Modell nach der Umsetzung: Fremdschlüssel stehen in den
 * Kästen, jede n:m-Beziehung ist zur Zwischentabelle geworden. Unter dem Bild steht jede Beziehung
 * einmal als Satz (für Screenreader und zum Nachlesen).
 */

const ROW = 17;
const HEAD = 26;
const boxHeight = (rows: number) => HEAD + rows * ROW + 6;

/** Position der Entitäten im Bild (Kopfzeile links oben). */
const AT: Record<string, { x: number; y: number }> = {
  pfleger: { x: 10, y: 10 },
  gehege: { x: 330, y: 10 },
  tiere: { x: 330, y: 205 },
  patenschaften: { x: 330, y: 440 },
};
/** Zwischentabellen im Bild (Ansicht "Als Tabellen"). */
const JUNCTION_AT: Record<string, { x: number; y: number; w: number }> = {
  dienste: { x: 173, y: 10, w: 114 },
  fuetterungen: { x: 170, y: 205, w: 120 },
};
const WIDTH = 120;

interface Drawn {
  name: string;
  x: number;
  y: number;
  w: number;
  columns: string[];
  primaryKey?: string;
  foreign: Set<string>;
}

function EntityBox({ box }: { box: Drawn }) {
  const h = boxHeight(box.columns.length);
  return (
    <g className={`t-${box.name}`}>
      <rect
        x={box.x + 2}
        y={box.y + 4}
        width={box.w}
        height={h}
        rx={7}
        className="archiv-er-schatten"
      />
      <rect
        x={box.x}
        y={box.y}
        width={box.w}
        height={h}
        rx={7}
        className="archiv-er-box"
      />
      <path
        d={`M${box.x} ${box.y + HEAD - 3}V${box.y + 7}q0-7 7-7h${box.w - 14}q7 0 7 7v${HEAD - 10}z`}
        className="archiv-er-kopf"
      />
      <text x={box.x + box.w / 2} y={box.y + 17} className="archiv-er-name">
        {box.name}
      </text>
      {box.columns.map((column, i) => (
        <text
          key={column}
          x={box.x + 8}
          y={box.y + HEAD + 12 + i * ROW}
          className="archiv-er-attr"
          textDecoration={column === box.primaryKey ? "underline" : undefined}
          fontStyle={box.foreign.has(column) ? "italic" : undefined}
        >
          {column}
          {box.foreign.has(column) ? " (FK)" : ""}
        </text>
      ))}
    </g>
  );
}

function Diamond({
  cx,
  cy,
  hw,
  label,
}: {
  cx: number;
  cy: number;
  hw: number;
  label: string;
}) {
  const hh = 20;
  return (
    <g>
      <polygon
        points={`${cx},${cy - hh} ${cx + hw},${cy} ${cx},${cy + hh} ${cx - hw},${cy}`}
        className="archiv-er-diamond"
      />
      <text x={cx} y={cy + 4} className="archiv-er-verb">
        {label}
      </text>
    </g>
  );
}

const Card = ({ x, y, text }: { x: number; y: number; text: string }) => (
  <text x={x} y={y} className="archiv-er-card">
    {text}
  </text>
);
const Line = ({ d }: { d: string }) => (
  <path d={d} className="archiv-er-line" fill="none" />
);

export function ErDiagram({
  database,
  resolved,
}: {
  database: SqlDatabase;
  /** Zeigt das Modell nach der Umsetzung in Tabellen. */
  resolved: boolean;
}) {
  const relations = erRelations(database);
  const entities = erEntities(database);
  const byName = new Map(database.tables.map((t) => [t.name, t]));
  const known = entities.filter((e) => AT[e.table]);
  const drawable = known.length === Object.keys(AT).length;

  const drawn: Drawn[] = known.map((entity) => {
    const table = byName.get(entity.table) as SqlTable;
    const fks = new Set((table.foreignKeys ?? []).map((fk) => fk.column));
    return {
      name: entity.table,
      ...AT[entity.table],
      w: WIDTH,
      columns: resolved ? table.columns : entity.attributes,
      primaryKey: table.primaryKey,
      foreign: resolved ? fks : new Set<string>(),
    };
  });
  const junctions: Drawn[] = resolved
    ? relations
        .filter((r) => r.kind === "n:m" && JUNCTION_AT[r.via])
        .map((r) => {
          const table = byName.get(r.via) as SqlTable;
          return {
            name: r.via,
            ...JUNCTION_AT[r.via],
            columns: table.columns,
            primaryKey: table.primaryKey,
            foreign: new Set((table.foreignKeys ?? []).map((fk) => fk.column)),
          };
        })
    : [];
  const has = (r: ErRelation, a: string, b: string) =>
    r.one === a && r.many === b;
  const rel = (a: string, b: string) => relations.find((r) => has(r, a, b));
  const verb = (a: string, b: string) => {
    const r = rel(a, b);
    return r ? relationVerb(r) : "";
  };
  const height =
    (AT.patenschaften?.y ?? 0) +
    boxHeight(
      drawn.find((d) => d.name === "patenschaften")?.columns.length ?? 4,
    ) +
    10;

  return (
    <div className="archiv-er">
      {drawable && (
        <div className="archiv-er-scroll">
          <svg
            className="archiv-er-svg"
            viewBox={`0 0 470 ${height}`}
            role="img"
            aria-label={
              resolved
                ? "Schema mit Fremdschlüsseln und Zwischentabellen"
                : "ER-Diagramm mit Entitäten, Beziehungen und Kardinalitäten"
            }
          >
            {/* Linien zuerst, darüber Kästen und Rauten */}
            {resolved ? (
              <>
                <Line d="M130 45 H173 M287 45 H330" />
                <Line d="M70 93 V268 H170 M290 268 H330" />
                <Card x={134} y={38} text="1" />
                <Card x={160} y={38} text="n" />
                <Card x={291} y={38} text="n" />
                <Card x={316} y={38} text="1" />
                <Card x={77} y={109} text="1" />
                <Card x={156} y={262} text="n" />
                <Card x={294} y={262} text="n" />
                <Card x={317} y={262} text="1" />
                <Line d="M390 110 V205" />
                <Card x={397} y={126} text="1" />
                <Card x={397} y={199} text="n" />
                <Line d="M390 356 V440" />
                <Card x={397} y={372} text="1" />
                <Card x={397} y={434} text="n" />
              </>
            ) : (
              <>
                <Line d="M130 45 H185 M275 45 H330" />
                <Line d="M70 93 V268 H190 M270 268 H330" />
                <Line d="M390 110 V133 M390 173 V205" />
                <Line d="M390 339 V369 M390 409 V440" />
                <Card x={136} y={38} text="n" />
                <Card x={312} y={38} text="m" />
                <Card x={77} y={109} text="n" />
                <Card x={311} y={262} text="m" />
                <Card x={397} y={126} text="1" />
                <Card x={397} y={199} text="n" />
                <Card x={397} y={355} text="1" />
                <Card x={397} y={434} text="n" />
                <Diamond
                  cx={230}
                  cy={45}
                  hw={45}
                  label={verb("pfleger", "gehege")}
                />
                <Diamond
                  cx={230}
                  cy={268}
                  hw={40}
                  label={verb("pfleger", "tiere")}
                />
                <Diamond
                  cx={390}
                  cy={153}
                  hw={50}
                  label={verb("gehege", "tiere")}
                />
                <Diamond
                  cx={390}
                  cy={389}
                  hw={45}
                  label={verb("tiere", "patenschaften")}
                />
              </>
            )}
            {drawn.map((box) => (
              <EntityBox key={box.name} box={box} />
            ))}
            {junctions.map((box) => (
              <EntityBox key={box.name} box={box} />
            ))}
          </svg>
        </div>
      )}
      <ul className="archiv-er-list" aria-label="Beziehungen">
        {relations
          .filter((r) => r.via !== "tierbuch")
          .map((r) => (
            <li key={`${r.one}-${r.many}-${r.via}`}>
              {relationSentence(r)}
              {r.attributes.length > 0 &&
                `; Attribute der Beziehung: ${r.attributes.join(", ")}`}
            </li>
          ))}
      </ul>
      <p className="archiv-er-note">
        Unterstrichen: Primärschlüssel. Im ER-Modell gibt es noch keine
        Fremdschlüssel, sie entstehen erst beim Umsetzen in Tabellen.
        {database.tables.some((t) => t.name === "tierbuch") &&
          " tierbuch ist die alte, nicht normalisierte Sammeltabelle und gehört nicht zum Modell."}
        {database.tables.some((t) => t.name === "dienstplan") &&
          " Das gilt auch für dienstplan (Schlüssel: pfleger_id, gehege_id, wochentag)."}
      </p>
    </div>
  );
}
