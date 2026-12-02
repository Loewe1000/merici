import { useEffect, useMemo } from "react";
import { createState } from "../../../course/engine";
import {
  fmt,
  THEMES,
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
 * erscheint das Perzeptron-Schema mit den Eingaben, bei Häufigkeiten ein Säulendiagramm der Ausgabe.
 */

const W = 560,
  H = 400;
const M = { left: 62, right: 18, top: 16, bottom: 52 };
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
  return hits.length >= 2 ? [hits[0], hits[hits.length - 1]] : null;
}

function Plot({
  setup,
  theme,
  ui,
  done,
}: {
  setup: KiSetup;
  theme: KiTheme;
  ui: KiState;
  done: boolean;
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
          <text className="ki-tick" x={sx(v)} y={M.top + PH + 18} textAnchor="middle">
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
      <text className="ki-axis" x={M.left + PW / 2} y={H - 10} textAnchor="middle">
        {label(theme.units[0], theme.features[0])}
      </text>
      {!one && (
        <text
          className="ki-axis"
          transform={`translate(15 ${M.top + PH / 2}) rotate(-90)`}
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
            {marked.has(i) && <circle className="ki-ring" cx={x} cy={y} r={14} />}
            <Mark x={x} y={y} cls={setup.classes?.[i] ?? 0} className={setup.classes ? "" : "plain"} />
            <text className="ki-num" x={x + 9} y={y - 9}>
              {i}
            </text>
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
                  points={`${x},${y - 10} ${x + 10},${y} ${x},${y + 10} ${x - 10},${y}`}
                />
                <text className="ki-q" x={x} y={y + 4} textAnchor="middle">
                  ?
                </text>
              </>
            ) : (
              <Mark x={x} y={y} cls={given} r={6.5} test />
            )}
            {wrong && (
              <text className="ki-wrong" x={x} y={y - 14} textAnchor="middle">
                ✗
              </text>
            )}
            <text className="ki-num is-test" x={x + 12} y={y - 9}>
              {i}
            </text>
          </g>
        );
      })}
      <g className="ki-legend" transform={`translate(${M.left + 8} ${M.top + 8})`}>
        {setup.classes &&
          Array.from({ length: classCount }, (_, k) => (
            <g key={k} transform={`translate(0 ${k * 20})`}>
              <Mark x={8} y={9} cls={k} r={5.5} />
              <text x={22} y={13}>
                {k} {theme.classNames[k]}
              </text>
            </g>
          ))}
        {setup.test?.length ? (
          <g transform={`translate(0 ${setup.classes ? classCount * 20 : 0})`}>
            <polygon className="ki-mark is-test is-open" points="8,1 16,9 8,17 0,9" />
            <text x={22} y={13}>
              Testobjekt
            </text>
          </g>
        ) : null}
      </g>
    </svg>
  );
}

/** Säulendiagramm der ausgegebenen Häufigkeiten (nur Aufgaben mit `bins`). */
function Bars({ values, labels }: { values: number[]; labels: string[] }) {
  const top = Math.max(1, ...values);
  const bw = 520 / Math.max(1, values.length);
  return (
    <svg className="ki-bars" viewBox="0 0 560 200" role="img" aria-label="Säulendiagramm deiner Häufigkeiten">
      <line className="ki-base" x1={20} x2={540} y1={160} y2={160} />
      {values.map((v, i) => {
        const h = (v / top) * 120;
        const cx = 30 + i * bw + (bw - 14) / 2;
        return (
          <g key={i}>
            <rect className="ki-bar" x={30 + i * bw} y={160 - h} width={bw - 14} height={h} rx={3} />
            <text className="ki-bar-num" x={cx} y={154 - h} textAnchor="middle">
              {fmt(v)}
            </text>
            <text className="ki-bar-label" x={cx} y={180} textAnchor="middle">
              {labels[i] ? `ab ${labels[i].split(" ")[0]}` : i}
            </text>
          </g>
        );
      })}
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
    <svg className="ki-neuron" viewBox="0 0 560 300" role="img" aria-label="Schema eines Perzeptrons">
      <line className="ki-wire" x1={110} y1={80} x2={290} y2={150} />
      <line className="ki-wire" x1={110} y1={220} x2={290} y2={150} />
      <line className="ki-wire" x1={392} y1={150} x2={470} y2={150} />
      <line className="ki-wire is-bias" x1={340} y1={40} x2={340} y2={98} />
      <circle className="ki-node" cx={80} cy={80} r={30} />
      <text className="ki-node-t" x={80} y={76} textAnchor="middle">
        x1
      </text>
      <text className="ki-node-v" x={80} y={96} textAnchor="middle">
        {num(x1)}
      </text>
      <circle className="ki-node" cx={80} cy={220} r={30} />
      <text className="ki-node-t" x={80} y={216} textAnchor="middle">
        x2
      </text>
      <text className="ki-node-v" x={80} y={236} textAnchor="middle">
        {num(x2)}
      </text>
      <text className="ki-weight" x={170} y={100} textAnchor="middle">
        w1 = {num(w1)}
      </text>
      <text className="ki-weight" x={170} y={214} textAnchor="middle">
        w2 = {num(w2)}
      </text>
      <circle className="ki-node is-sum" cx={340} cy={150} r={52} />
      <text className="ki-node-t" x={340} y={144} textAnchor="middle">
        Summe s
      </text>
      <text className="ki-node-v" x={340} y={166} textAnchor="middle">
        w1·x1 + w2·x2 + b
      </text>
      <text className="ki-weight" x={340} y={30} textAnchor="middle">
        Bias b = {num(b)}
      </text>
      <rect className="ki-step" x={470} y={118} width={78} height={64} rx={8} />
      <text className="ki-node-t" x={509} y={146} textAnchor="middle">
        Stufe
      </text>
      <text className="ki-node-v" x={509} y={166} textAnchor="middle">
        s ≥ 0 → 1
      </text>
      {update && (
        <text className="ki-weight" x={280} y={286} textAnchor="middle">
          Ziel = {num(v[5])}, Lernrate = {num(v[6])}
        </text>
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
  const rows = test ? (setup.test ?? []) : setup.rows;
  if (!rows.length) return null;
  const marked = new Set(ui.marked);
  const showClass = test ? true : !!setup.classes;
  return (
    <div className="ki-sheet">
      <p className="ki-caption">{test ? "Testobjekte" : "Datensätze"}</p>
      <div className={`ki-scroll${rows.length > 12 ? " is-tall" : ""}`}>
        <table className="ki-table">
          <thead>
            <tr>
              <th>Nr.</th>
              {theme.features.map((name, k) => (
                <th key={name}>
                  {name}
                  {theme.units[k] ? <small> {theme.units[k]}</small> : null}
                </th>
              ))}
              {showClass && <th>{test ? "Zuordnung" : "Klasse"}</th>}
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
                      {empty ? "?" : `${cls} ${theme.classNames[cls] ?? ""}`}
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

  const done = state.steps > 0 && (state.status === "success" || state.status === "error");
  const bars =
    setup.bins && state.output.length
      ? state.output.filter((value): value is number => typeof value === "number")
      : null;

  return (
    <div className="ki-view">
      <div className="ki-inner">
        <div className="ki-main">
          <h3>
            {theme.title}
            <small>
              {setup.neuron ? " · ein Perzeptron" : ` · ${theme.features.join(" und ")}`}
            </small>
          </h3>
          {setup.neuron ? (
            <Neuron setup={setup} />
          ) : (
            <Plot setup={setup} theme={theme} ui={ui} done={done} />
          )}
          {bars && bars.length > 0 && <Bars values={bars} labels={setup.labels ?? []} />}
        </div>
        {!setup.neuron && (
          <div className="ki-side">
            <Table setup={setup} theme={theme} ui={ui} />
            <Table setup={setup} theme={theme} ui={ui} test />
          </div>
        )}
      </div>
    </div>
  );
}
