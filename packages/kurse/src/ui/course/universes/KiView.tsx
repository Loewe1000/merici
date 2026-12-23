import { useEffect, useMemo } from "react";
import { createState } from "../../../course/engine";
import {
  featureIndex,
  fmt,
  nearest,
  THEMES,
  vote3,
  type KiSetup,
  type KiState,
  type KiTheme,
} from "../../../course/universes/ki";
import type { UniverseViewProps } from "./UniverseView";
import "./ki.css";

/**
 * KI-Labor: Streudiagramm (SVG) mit Achsen, daneben die Datentabelle. Punkte tragen Klassenfarbe und Klassenform
 * (Kreis, Quadrat, Dreieck), markierte Zeilen einen Ring, Testobjekte sind Rauten mit Fragezeichen, bis sie zugeordnet
 * sind. Das Perzeptron zeigt seine Trenngerade samt der Seite, auf der es feuert. Bei Rechenaufgaben ohne Daten
 * erscheint das Perzeptron-Schema mit den Eingaben, bei Häufigkeiten statt der Punkte ein Säulendiagramm.
 * Nach einem gelösten Lauf kommen Grenzlinien bzw. die gemessenen Vorhersagen dazu.
 */

// Kleine viewBox, damit die Schrift im Bild groß genug erscheint; oben Platz für die Legende.
const W = 400,
  H = 290;
const M = { left: 50, right: 12, top: 30, bottom: 44 };
const PW = W - M.left - M.right,
  PH = H - M.top - M.bottom;

/** Schöne Achsenmarken (1, 2, 5 mal Zehnerpotenz). */
function ticks(lo: number, hi: number, wanted = 5): number[] {
  const span = hi - lo || 1;
  const raw = span / wanted;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? power * 10;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step)
    out.push(Math.round(v * 1e6) / 1e6);
  return out;
}

const classOrder = ["c0", "c1", "c2"] as const;

/** Klassen, die nur „0“ und „1“ heißen, werden nicht doppelt genannt. */
const className = (theme: KiTheme, k: number) =>
  theme.classNames[k] === String(k) ? "" : (theme.classNames[k] ?? "");

/** Form der Klasse: Kreis, Quadrat, Dreieck. Test: Raute. */
function Mark({
  x,
  y,
  cls,
  r = 7,
  test = false,
  className = "",
}: {
  x: number;
  y: number;
  cls: number;
  r?: number;
  test?: boolean;
  className?: string;
}) {
  const color = classOrder[cls] ?? "c0";
  const common = `ki-mark ${color} ${className}`;
  if (test)
    return (
      <polygon
        className={`${common} is-test`}
        points={`${x},${y - r * 1.3} ${x + r * 1.3},${y} ${x},${y + r * 1.3} ${x - r * 1.3},${y}`}
      />
    );
  if (cls === 1)
    return <rect className={common} x={x - r} y={y - r} width={2 * r} height={2 * r} rx={1.5} />;
  if (cls === 2)
    return (
      <polygon
        className={common}
        points={`${x},${y - r * 1.25} ${x + r * 1.15},${y + r * 0.85} ${x - r * 1.15},${y + r * 0.85}`}
      />
    );
  return <circle className={common} cx={x} cy={y} r={r} />;
}

/** Schneidet ein Vieleck an der Halbebene w1 x + w2 y + b >= 0 (Sutherland-Hodgman). */
function clipHalf(poly: [number, number][], w: [number, number, number]): [number, number][] {
  const side = ([x, y]: [number, number]) => w[0] * x + w[1] * y + w[2];
  const out: [number, number][] = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const sp = side(p),
      sq = side(q);
    if (sp >= 0) out.push(p);
    if (sp >= 0 !== sq >= 0) {
      const t = sp / (sp - sq);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  });
  return out;
}

/** Die Gerade im Datenrechteck: zwei Endpunkte oder nichts. */
function lineEnds(
  w: [number, number, number],
  [x0, x1]: [number, number],
  [y0, y1]: [number, number],
): [[number, number], [number, number]] | null {
  const hits: [number, number][] = [];
  const add = (x: number, y: number) => {
    if (x >= x0 - 1e-9 && x <= x1 + 1e-9 && y >= y0 - 1e-9 && y <= y1 + 1e-9) hits.push([x, y]);
  };
  if (Math.abs(w[1]) > 1e-9) {
    add(x0, -(w[0] * x0 + w[2]) / w[1]);
    add(x1, -(w[0] * x1 + w[2]) / w[1]);
  }
  if (Math.abs(w[0]) > 1e-9) {
    add(-(w[1] * y0 + w[2]) / w[0], y0);
    add(-(w[1] * y1 + w[2]) / w[0], y1);
  }
  // An einer Ecke trifft die Gerade zwei Ränder zugleich: die am weitesten entfernten Treffer zählen.
  let ends: [[number, number], [number, number]] | null = null;
  let longest = 1e-6;
  for (const p of hits)
    for (const q of hits) {
      const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (length > longest) {
        longest = length;
        ends = [p, q];
      }
    }
  return ends;
}

/** Grenzen der Regel, die ein gelöstes Schwellen- oder Baum-Level verwendet (in Datenkoordinaten). */
function borders(
  setup: KiSetup,
  [x0, x1]: [number, number],
  [y0, y1]: [number, number],
): [number, number, number, number][] {
  const vertical = (t: number): [number, number, number, number] => [t, y0, t, y1];
  if (setup.rule) return [vertical(setup.rule.t)];
  if (!setup.classify) return [];
  switch (setup.random?.kind) {
    case "threshold":
      return [vertical(setup.random.readT ? Number(setup.inputs?.[0]) : (setup.random.t ?? 150))];
    case "means": {
      const f = featureIndex(setup, setup.feature ?? "gewicht");
      const [a, b] = [0, 1].map((k) => {
        const values = setup.rows.filter((_, i) => setup.classes?.[i] === k).map((row) => row[f]);
        return values.reduce((sum, v) => sum + v, 0) / values.length;
      });
      return [vertical((a + b) / 2)];
    }
    case "two":
      return [
        [65, y0, 65, 1005],
        [65, 1005, x1, 1005],
      ];
    case "tree":
      return [
        [x0, 200, x1, 200],
        [45, 200, 45, y1],
      ];
    default:
      return [];
  }
}

/** Was die gemessene Regel oder das Modell für die Testobjekte sagt (nur Mess-Level). */
function measured(setup: KiSetup): number[] | null {
  const test = setup.test ?? [],
    classes = setup.classes ?? [];
  if (setup.answer === "accRule") {
    const f = featureIndex(setup, setup.rule!.feature);
    return test.map((row) => (row[f] > setup.rule!.t ? 1 : 0));
  }
  if (setup.answer === "accNN" || setup.answer === "recall")
    return test.map((row) => classes[nearest(setup.rows, row).index]);
  if (setup.answer === "overfit") return test.map((row) => vote3(setup.rows, classes, row));
  return null;
}

function Plot({
  setup,
  theme,
  ui,
  done,
  solved,
}: {
  setup: KiSetup;
  theme: KiTheme;
  ui: KiState;
  done: boolean;
  solved: boolean;
}) {
  const one = theme.features.length === 1;
  const all = [...setup.rows, ...(setup.test ?? [])];
  const span = (k: number): [number, number] => {
    const values = all.map((row) => row[k]);
    const lo = Math.min(theme.range[k][0], ...values),
      hi = Math.max(theme.range[k][1], ...values);
    const pad = (hi - lo) * 0.06 || 1;
    return [lo - pad, hi + pad];
  };
  const xr = span(0),
    yr = one ? ([0, 1] as [number, number]) : span(1);
  const sx = (v: number) => M.left + ((v - xr[0]) / (xr[1] - xr[0])) * PW;
  const sy = (v: number) => M.top + PH - ((v - yr[0]) / (yr[1] - yr[0])) * PH;
  /** Höhe eines Punktes: bei einem Merkmal liegen Trainings- und Testdaten in zwei Bändern. */
  const py = (row: number[], i: number, test: boolean) =>
    one ? sy((test ? 0.28 : 0.64) + ((i * 7) % 5) * 0.03) : sy(row[1]);
  const rect: [number, number][] = [
    [xr[0], yr[0]],
    [xr[1], yr[0]],
    [xr[1], yr[1]],
    [xr[0], yr[1]],
  ];
  const marked = new Set(ui.marked);
  const classCount = Math.max(theme.classNames.length, ...(setup.classes ?? [0]).map((c) => c + 1));
  const last = ui.line;
  const shade = last && !one ? clipHalf(rect, last) : [];
  const ends = (w: [number, number, number]) => (one ? null : lineEnds(w, xr, yr));
  const label = (unit: string, name: string) => (unit ? `${name} (${unit})` : name);
  const lastEnds = last ? ends(last) : null;
  const numbered = all.length <= 16;
  const legend = [
    ...(setup.classes
      ? Array.from({ length: classCount }, (_, k) => ({
          cls: k as number | null,
          text: className(theme, k) ? `${k} ${className(theme, k)}` : `Klasse ${k}`,
        }))
      : []),
    ...(setup.test?.length ? [{ cls: null, text: "Testobjekt" }] : []),
  ];
  let legendX = 6;

  return (
    <svg
      className="ki-plot"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Streudiagramm: ${theme.title}, ${setup.rows.length} Datensätze`}
    >
      <rect className="ki-frame" x={M.left} y={M.top} width={PW} height={PH} />
      {shade.length > 2 && (
        <polygon className="ki-shade" points={shade.map(([x, y]) => `${sx(x)},${sy(y)}`).join(" ")} />
      )}
      {ticks(xr[0], xr[1]).map((v) => (
        <g key={`x${v}`}>
          <line className="ki-grid" x1={sx(v)} x2={sx(v)} y1={M.top} y2={M.top + PH} />
          <text className="ki-tick" x={sx(v)} y={M.top + PH + 16} textAnchor="middle">
            {fmt(v)}
          </text>
        </g>
      ))}
      {!one &&
        ticks(yr[0], yr[1]).map((v) => (
          <g key={`y${v}`}>
            <line className="ki-grid" x1={M.left} x2={M.left + PW} y1={sy(v)} y2={sy(v)} />
            <text className="ki-tick" x={M.left - 8} y={sy(v) + 4} textAnchor="end">
              {fmt(v)}
            </text>
          </g>
        ))}
      <text className="ki-axis" x={M.left + PW / 2} y={H - 8} textAnchor="middle">
        {label(theme.units[0], theme.features[0])}
      </text>
      {!one && (
        <text
          className="ki-axis"
          transform={`translate(13 ${M.top + PH / 2}) rotate(-90)`}
          textAnchor="middle"
        >
          {label(theme.units[1], theme.features[1])}
        </text>
      )}
      {one && (
        <>
          <text className="ki-band" x={M.left + 8} y={sy(0.64) - 28}>
            Trainingsdaten
          </text>
          <text className="ki-band" x={M.left + 8} y={sy(0.28) - 28}>
            Testobjekte
          </text>
        </>
      )}
      {solved &&
        borders(setup, xr, yr).map(([x1, y1, x2, y2], i) => (
          <line key={`b${i}`} className="ki-border" x1={sx(x1)} y1={sy(y1)} x2={sx(x2)} y2={sy(y2)} />
        ))}
      {ui.lines.slice(0, -1).map((w, i) => {
        const e = ends(w);
        return e ? (
          <line
            key={i}
            className="ki-line is-old"
            x1={sx(e[0][0])}
            y1={sy(e[0][1])}
            x2={sx(e[1][0])}
            y2={sy(e[1][1])}
          />
        ) : null;
      })}
      {lastEnds && (
        <line
          className="ki-line"
          x1={sx(lastEnds[0][0])}
          y1={sy(lastEnds[0][1])}
          x2={sx(lastEnds[1][0])}
          y2={sy(lastEnds[1][1])}
        />
      )}
      {setup.rows.map((row, i) => {
        const x = sx(row[0]),
          y = py(row, i, false);
        return (
          <g key={`t${i}`}>
            {marked.has(i) && <circle className="ki-ring" cx={x} cy={y} r={11} />}
            <Mark x={x} y={y} r={5.5} cls={setup.classes?.[i] ?? 0} className={setup.classes ? "" : "plain"} />
            {numbered && (
              <text className="ki-num" x={x + 6} y={y - 6}>
                {i}
              </text>
            )}
          </g>
        );
      })}
      {(setup.test ?? []).map((row, i) => {
        const x = sx(row[0]),
          y = py(row, i, true);
        const given = ui.assigned[i];
        const open = given === null || given === undefined;
        const wrong = done && !open && given !== setup.testClasses?.[i];
        return (
          <g key={`u${i}`}>
            {open ? (
              <>
                <polygon
                  className="ki-mark is-test is-open"
                  points={`${x},${y - 8} ${x + 8},${y} ${x},${y + 8} ${x - 8},${y}`}
                />
                <text className="ki-q" x={x} y={y + 3.5} textAnchor="middle">
                  ?
                </text>
              </>
            ) : (
              <Mark x={x} y={y} cls={given} r={5} test />
            )}
            {wrong && (
              <text className="ki-wrong" x={x} y={y - 9} textAnchor="middle">
                ✗
              </text>
            )}
            {numbered && (
              <text className="ki-num is-test" x={x + 8} y={y - 6}>
                {i}
              </text>
            )}
          </g>
        );
      })}
      {legend.map(({ cls, text }) => {
        const x = legendX;
        legendX += 26 + text.length * 6.6;
        return (
          <g key={text} className="ki-legend" transform={`translate(${x} 6)`}>
            {cls === null ? (
              <polygon className="ki-mark is-test is-open" points="7,2 13,8 7,14 1,8" />
            ) : (
              <Mark x={7} y={8} cls={cls} r={5} />
            )}
            <text x={18} y={12.5}>
              {text}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Säulendiagramm der Häufigkeiten (nur Aufgaben mit `bins`): leer beim Start, gefüllt durch die Ausgabe. */
function Bars({ values, setup }: { values: number[]; setup: KiSetup }) {
  const { start, width, count } = setup.bins!;
  const counts = Array.from({ length: count }, (_, i) => values[i] ?? 0);
  const top = Math.max(1, ...counts);
  const bw = 380 / count;
  return (
    <svg className="ki-bars" viewBox="0 0 400 240" role="img" aria-label="Säulendiagramm deiner Häufigkeiten">
      <line className="ki-base" x1={10} x2={390} y1={190} y2={190} />
      {counts.map((v, i) => {
        const h = Math.max(0, (v / top) * 160);
        const x = 10 + i * bw;
        return (
          <g key={i}>
            <rect className="ki-slot" x={x + 8} y={30} width={bw - 16} height={160} rx={3} />
            <rect className="ki-bar" x={x + 8} y={190 - h} width={bw - 16} height={h} rx={3} />
            {i < values.length && (
              <text className="ki-bar-num" x={x + bw / 2} y={184 - h} textAnchor="middle">
                {fmt(v)}
              </text>
            )}
            <text className="ki-bar-label" x={x + bw / 2} y={208} textAnchor="middle">
              {start + i * width} bis {start + (i + 1) * width - 1}
            </text>
          </g>
        );
      })}
      <text className="ki-axis" x={200} y={230} textAnchor="middle">
        gewicht (g)
      </text>
    </svg>
  );
}

/** Perzeptron-Schema: Eingaben, Gewichte, Summe, Stufe. */
function Neuron({ setup }: { setup: KiSetup }) {
  const v = (setup.inputs ?? []) as number[];
  const update = setup.answer === "updateStep";
  const [x1, x2, w1, w2, b] = update ? [v[3], v[4], v[0], v[1], v[2]] : [v[0], v[1], v[2], v[3], v[4]];
  const num = (n: number | undefined) => (n === undefined ? "?" : fmt(n));
  return (
    <svg className="ki-neuron" viewBox="0 0 560 220" role="img" aria-label="Schema eines Perzeptrons">
      <line className="ki-wire" x1={95} y1={55} x2={300} y2={105} />
      <line className="ki-wire" x1={95} y1={165} x2={300} y2={105} />
      <line className="ki-wire" x1={346} y1={105} x2={458} y2={105} />
      <line className="ki-wire is-bias" x1={300} y1={32} x2={300} y2={59} />
      <circle className="ki-node" cx={70} cy={55} r={30} />
      <text className="ki-node-t" x={70} y={51} textAnchor="middle">
        x1
      </text>
      <text className="ki-node-v" x={70} y={71} textAnchor="middle">
        {num(x1)}
      </text>
      <circle className="ki-node" cx={70} cy={165} r={30} />
      <text className="ki-node-t" x={70} y={161} textAnchor="middle">
        x2
      </text>
      <text className="ki-node-v" x={70} y={181} textAnchor="middle">
        {num(x2)}
      </text>
      <text className="ki-weight" x={180} y={60} textAnchor="middle">
        w1 = {num(w1)}
      </text>
      <text className="ki-weight" x={180} y={166} textAnchor="middle">
        w2 = {num(w2)}
      </text>
      <circle className="ki-node is-sum" cx={300} cy={105} r={46} />
      <text className="ki-node-t" x={300} y={110} textAnchor="middle">
        Summe s
      </text>
      <text className="ki-node-v" x={300} y={178} textAnchor="middle">
        s = w1·x1 + w2·x2 + b
      </text>
      <text className="ki-weight" x={300} y={24} textAnchor="middle">
        Bias b = {num(b)}
      </text>
      <rect className="ki-step" x={458} y={73} width={84} height={64} rx={8} />
      <text className="ki-node-t" x={500} y={101} textAnchor="middle">
        Stufe
      </text>
      <text className="ki-node-v" x={500} y={121} textAnchor="middle">
        s ≥ 0 → 1
      </text>
      {update && (
        <>
          <text className="ki-weight" x={465} y={24} textAnchor="middle">
            Ziel = {num(v[5])}
          </text>
          <text className="ki-weight" x={465} y={48} textAnchor="middle">
            Lernrate = {num(v[6])}
          </text>
        </>
      )}
    </svg>
  );
}

function Table({
  setup,
  theme,
  ui,
  test,
}: {
  setup: KiSetup;
  theme: KiTheme;
  ui: KiState;
  test?: boolean;
}) {
  const split = !!setup.test?.length;
  const rows = test ? (setup.test ?? []) : setup.rows;
  if (!rows.length) return null;
  const marked = new Set(ui.marked);
  const showClass = test ? true : !!setup.classes;
  return (
    <div className="ki-sheet">
      <p className="ki-caption">
        {test ? "Testdaten (Testobjekte)" : split ? "Trainingsdaten" : "Datensätze"}
      </p>
      <div className={`ki-scroll${rows.length > 12 ? " is-tall" : ""}`}>
        <table className="ki-table">
          <thead>
            <tr>
              <th>Nr.</th>
              {theme.features.map((name, k) => (
                <th key={name}>
                  {name}
                  {theme.units[k] ? <small>{theme.units[k]}</small> : null}
                </th>
              ))}
              {showClass && <th>{test ? (measured(setup) ? "Vorhersage" : "Zuordnung") : "Klasse"}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const cls = test ? ui.assigned[i] : (setup.classes?.[i] ?? null);
              const empty = cls === null || cls === undefined;
              return (
                <tr key={i} className={!test && marked.has(i) ? "is-hit" : ""}>
                  <td className="is-number">{i}</td>
                  {row.map((value, k) => (
                    <td key={k} className="is-number">
                      {fmt(value)}
                    </td>
                  ))}
                  {showClass && (
                    <td className={empty ? "is-off" : `ki-cls ${classOrder[cls] ?? "c0"}`}>
                      {empty ? "?" : `${cls} ${className(theme, cls)}`}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function KiView({ task, state, onAnimationBusyChange, onReady }: UniverseViewProps) {
  const setup = task.universeSetup as KiSetup;
  const theme = THEMES[setup.theme];
  const initial = useMemo(() => createState(task).universe as KiState, [task]);
  const ui = (state.universe as KiState | undefined) ?? initial;
  useEffect(() => {
    onAnimationBusyChange(false);
    onReady?.(true);
    return () => onReady?.(false);
  }, [task, onAnimationBusyChange, onReady]);

  const solved = state.status === "success";
  // Mess-Level haben keine Weltbefehle (Schritte 0), sie gelten trotzdem als gelaufen.
  const done = solved || (state.steps > 0 && state.status === "error");
  // Mess-Level ordnen nichts selbst zu: Nach dem Lösen zeigt die Welt, was gemessen wurde.
  const guesses = solved ? measured(setup) : null;
  const shown = guesses ? { ...ui, assigned: guesses } : ui;

  return (
    <div className="ki-view">
      <div className="ki-inner">
        <div className="ki-main">
          <h3>
            {theme.title}
            <small>
              {setup.neuron
                ? " · ein Perzeptron"
                : setup.bins
                  ? " · Häufigkeiten"
                  : ` · ${theme.features.join(" und ")}`}
            </small>
          </h3>
          {setup.neuron ? (
            <Neuron setup={setup} />
          ) : setup.bins ? (
            <Bars
              setup={setup}
              values={state.output.filter((value): value is number => typeof value === "number")}
            />
          ) : (
            <Plot setup={setup} theme={theme} ui={shown} done={done} solved={solved} />
          )}
        </div>
        {!setup.neuron && (
          <div className="ki-side">
            {/* Testobjekte zuerst: um sie geht es, und sie bleiben so im sichtbaren Ausschnitt. */}
            <Table setup={setup} theme={theme} ui={shown} test />
            <Table setup={setup} theme={theme} ui={shown} />
          </div>
        )}
      </div>
    </div>
  );
}
