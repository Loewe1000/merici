import { memo, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fmt, predict, type KiSetup, type KiState, type KiTheme } from "../../../course/universes/ki";
import {
  achse,
  axisLabel,
  borders,
  className,
  enge,
  findings,
  freiePlaetze,
  freiePlatte,
  grenzwerte,
  neighbourCount,
  neighboursOf,
  placeLabels,
  regionOf,
  threshold,
  ticks,
} from "./kiDaten";
import { MessContext } from "./kiMess";
import { Ding, Karte, Zeichen } from "./KiZeichen";

/**
 * Das Streudiagramm als Blatt Millimeterpapier. Ein Bildpunkt ist eine Einheit: Das Blatt misst sich selbst, Schrift und Dinge
 * bleiben auf jedem Gerät gleich groß. Trainingsdaten liegen als Dinge auf dem Blatt, Testobjekte als Kärtchen. Die Gerade des
 * Perzeptrons ist ein Lineal: Zu seiner Rechten feuert es. Eine Lupe aus Messing zeigt den Punkt zur gewählten Tabellenzeile;
 * bei Aufgaben mit nächsten Nachbarn treten stattdessen die befragten Nachbarn hervor, samt Ergebnis der Abstimmung.
 */

/** Zeile, um die es gerade geht (Tabelle und Blatt zeigen sie gemeinsam). */
export interface Fokus {
  test: boolean;
  i: number;
  /** Name der Zählvariablen, die auf diese Zeile zeigt. */
  name?: string;
}

/** Breite und Höhe eines Elements in Bildpunkten. */
export function useSize(fallback: [number, number]) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(fallback);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const read = () => {
      // Auf großen Bühnen (Beamer) wachsen Schrift und Marken mit: gezeichnet wird im kleineren Maß, der viewBox vergrößert.
      const scale = Math.max(1, Math.min(1.6, Math.min(box.clientWidth, box.clientHeight) / 330));
      const w = Math.round(box.clientWidth / scale),
        h = Math.round(box.clientHeight / scale);
      if (w > 60 && h > 60) setSize((old) => (old[0] === w && old[1] === h ? old : [w, h]));
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}

type Line = [number, number, number];
interface Lage {
  /** Fußpunkt und Richtung (Grad) der Seite, auf der das Perzeptron feuert. */
  x: number;
  y: number;
  angle: number;
}

/** Lineal samt den beiden Gebieten; gleitet über `transform` in jede neue Lage. */
function Lineal({ lage, soft }: { lage: Lage; soft?: boolean }) {
  // Auf dem kürzesten Weg drehen: Winkel fortlaufend zählen statt bei 180 Grad zu springen.
  const [state, setState] = useState({ raw: lage.angle, shown: lage.angle });
  let shown = state.shown;
  if (state.raw !== lage.angle) {
    shown = lage.angle + 360 * Math.round((state.shown - lage.angle) / 360);
    setState({ raw: lage.angle, shown });
  }
  return (
    <g className="ki-gleiten" style={{ transform: `translate(${lage.x}px, ${lage.y}px) rotate(${shown}deg)` }}>
      <rect className="ki-gebiet c1" x="0" y="-3000" width="3000" height="6000" />
      <rect className="ki-gebiet c0" x="-3000" y="-3000" width="3000" height="6000" />
      <g className={soft ? "ki-lineal is-soft" : "ki-lineal"}>
        <rect x="-19" y="-2400" width="19" height="4800" className="ki-lineal-holz" />
        <rect x="-19" y="-2400" width="19" height="4800" fill="url(#ki-lineal-marken)" />
        <path d="M0-2400V2400" className="ki-lineal-kante" />
      </g>
    </g>
  );
}

const Wrong = ({ x, y }: { x: number; y: number }) => (
  <g className="ki-falsch" transform={`translate(${x} ${y})`}>
    <circle r="7.5" />
    <path d="M-3-3 3 3M3-3-3 3" />
  </g>
);

/** Messlinien vom Testobjekt zu den Trainingspunkten: schon verglichene dünn, der aktuelle kräftig. */
function Messung({ von, zu, r }: { von: (i: number) => [number, number]; zu: (j: number) => [number, number]; r: number }) {
  const mess = useContext(MessContext);
  if (!mess) return null;
  const start = von(mess.i),
    ziel = zu(mess.j);
  return (
    <g className="ki-messung" aria-hidden="true">
      <path className="is-alt" d={Array.from({ length: mess.j }, (_, j) => `M${start}L${zu(j)}`).join("")} />
      <path className="is-rand" d={`M${start}L${ziel}`} />
      <path d={`M${start}L${ziel}`} />
      <circle cx={ziel[0]} cy={ziel[1]} r={r} />
      <circle cx={start[0]} cy={start[1]} r={r} />
    </g>
  );
}

export const Blatt = memo(function Blatt({
  setup,
  theme,
  ui,
  done,
  solved,
  fokus,
  onFokus,
}: {
  setup: KiSetup;
  theme: KiTheme;
  ui: KiState;
  done: boolean;
  solved: boolean;
  fokus: Fokus | null;
  onFokus: (fokus: Fokus | null) => void;
}) {
  const [box, [W, H]] = useSize([400, 290]);
  const one = theme.features.length === 1;
  const logic = setup.theme === "logik";
  const test = useMemo(() => setup.test ?? [], [setup]);
  // Flache Bühne: Der Name der x-Achse rückt in die Zeichenfläche, das Blatt gewinnt Höhe. Nur wenn dort überall
  // Punkte liegen, bleibt er unter den Werten.
  const nameX = axisLabel(theme, 0),
    nameB = nameX.length * 8.2;
  const niedrig = H < 215;
  // Vierstellige Werte (Luftdruck) brauchen mehr Rand, damit der Name der y-Achse sie nicht berührt.
  const links = one ? 16 : achse(setup, theme, 1)[1] >= 1000 ? 59 : 50;
  const nameF = useMemo(() => {
    if (!niedrig) return null;
    const x = achse(setup, theme, 0),
      y: [number, number] = one ? [0, 1] : achse(setup, theme, 1);
    const pw = W - links - 14;
    const tief = [...setup.rows, ...test].filter((row) => !one && ((row[1] - y[0]) / (y[1] - y[0])) * (H - 33) < 26).map((row) => ((row[0] - x[0]) / (x[1] - x[0])) * pw);
    const frei = [1, 0.8, 0.6, 0.4, 0.2, 0].find((f) => {
      const mitte = 6 + nameB / 2 + f * Math.max(0, pw - 12 - nameB);
      return tief.every((px) => Math.abs(px - mitte) > nameB / 2 + 10);
    });
    return frei ?? (logic ? 1 : null);
  }, [niedrig, setup, theme, one, links, test, W, H, nameB, logic]);
  const flach = nameF !== null;
  const M = { left: links, right: 14, top: solved && findings(setup).length ? 24 : 10, bottom: flach ? 23 : niedrig ? 39 : 42 };
  const PW = Math.max(40, W - M.left - M.right),
    PH = Math.max(40, H - M.top - M.bottom);
  const [xr, yr] = useMemo(() => {
    const x = achse(setup, theme, 0),
      y: [number, number] = one ? [0, 1] : achse(setup, theme, 1);
    if (!logic) return [x, y];
    // Logik-Tabelle: beide Achsen im selben Maß, die Gerade x1 + x2 = 1 liegt wirklich unter 45 Grad.
    const je = Math.max((x[1] - x[0]) / PW, (y[1] - y[0]) / PH);
    const weit = ([lo, hi]: [number, number], size: number): [number, number] => [(lo + hi - je * size) / 2, (lo + hi + je * size) / 2];
    return [weit(x, PW), weit(y, PH)];
  }, [setup, theme, one, logic, PW, PH]);
  const sx = (v: number) => M.left + ((v - xr[0]) / (xr[1] - xr[0])) * PW;
  const sy = (v: number) => M.top + PH - ((v - yr[0]) / (yr[1] - yr[0])) * PH;
  /** Ort einer Zeile: bei einem Merkmal liegen Trainings- und Testdaten in zwei Bändern. */
  const at = (row: number[], i: number, isTest: boolean): [number, number] => [
    sx(row[0]),
    one ? sy((isTest ? 0.2 : 0.66) + ((i * 7) % 5) * 0.035) : sy(row[1]),
  ];
  /** Lage einer Geraden w1 x + w2 y + b = 0 auf dem Blatt; ohne Richtung (w1 = w2 = 0) gibt es keine. */
  const lageOf = (w: Line): Lage | null => {
    const a = (w[0] * (xr[1] - xr[0])) / PW,
      b = (-w[1] * (yr[1] - yr[0])) / PH;
    const n = a * a + b * b;
    if (n < 1e-18) return null;
    const c = w[0] * (xr[0] - (M.left * (xr[1] - xr[0])) / PW) + w[1] * (yr[0] + ((M.top + PH) * (yr[1] - yr[0])) / PH) + w[2];
    const cx = M.left + PW / 2,
      cy = M.top + PH / 2;
    const t = (a * cx + b * cy + c) / n;
    return { x: cx - a * t, y: cy - b * t, angle: (Math.atan2(b, a) * 180) / Math.PI };
  };

  const lucke = logic ? Math.max(46, (0.3 * PW) / (xr[1] - xr[0])) : 0;
  const X = ticks(xr, PW, lucke || 46),
    Y = ticks(yr, PH, lucke || 30);
  const mm = (t: { step: number }, range: [number, number], size: number) => ((t.step / 10) * size) / (range[1] - range[0]);
  const gx = Math.max(4, mm(X, xr, PW)),
    gy = one ? gx : Math.max(4, mm(Y, yr, PH));

  const line = one ? null : ui.line;
  const lage = line ? lageOf(line) : null;
  const old = line ? ui.lines.slice(0, -1).map(lageOf) : [];
  const given = solved && !line && (setup.answer === "perceptronAll" || setup.answer === "errorCount") ? lageOf(setup.inputs as Line) : null;
  const t = solved ? threshold(setup) : null;

  // Gebiete einer gelösten Regel: gerasterte Fläche je Klasse (nur einmal je Aufgabe und Größe).
  const areas = useMemo(() => {
    const region = solved && t === null ? regionOf(setup) : null;
    if (!region) return [];
    const cell = Math.max(3, Math.round(Math.max(PW, PH) / 110));
    const paths = ["", "", ""];
    for (let y = 0; y < PH; y += one ? PH : cell) {
      const h = one ? PH : Math.min(cell, PH - y);
      let from = 0,
        cls = -1;
      for (let x = 0; x <= PW; x += cell) {
        const k =
          x < PW
            ? region([
                xr[0] + ((x + cell / 2) / PW) * (xr[1] - xr[0]),
                ...(one ? [] : [yr[1] - ((y + h / 2) / PH) * (yr[1] - yr[0])]),
              ])
            : -1;
        if (k !== cls) {
          if (cls >= 0) paths[cls] += `M${from} ${y}h${Math.min(x, PW) - from}v${h}h${from - Math.min(x, PW)}z`;
          from = x;
          cls = k;
        }
      }
      if (cls >= 0) paths[cls] += `M${from} ${y}h${PW - from}v${h}h${from - PW}z`;
    }
    return paths;
  }, [setup, solved, t, one, PW, PH, xr, yr]);

  const k = neighbourCount(setup);
  // Verbindungen zu den befragten Nachbarn: beim gewählten Testobjekt kräftig, nach dem Lösen bei allen anderen dünn.
  const stimmen = test
    .map((row, i) => ({ row, i, strong: !!fokus?.test && fokus.i === i }))
    .filter(({ i, strong }) => k > 0 && ui.assigned[i] !== null && ui.assigned[i] !== undefined && (strong || solved))
    .map(({ row, i, strong }) => ({ i, strong, von: at(row, i, true), nachbarn: neighboursOf(setup.rows, row, k).sort((a, b) => a - b).map((j) => ({ j, c: setup.classes?.[j] ?? 0, ort: at(setup.rows[j], j, false) })) }));
  const total = setup.rows.length + test.length;
  const orte = useMemo(
    () => [...setup.rows.map((row, i) => at(row, i, false)), ...test.map((row, i) => at(row, i, true))],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setup, W, H, M.top, M.bottom],
  );
  const base = Math.max(0.78, Math.min(1.35, Math.min(PW, PH) / 260));
  const size = useMemo(() => (total > 26 ? base * 0.85 : Math.max(0.68, base * enge(orte, 19 * base))), [orte, base, total]);
  const numbered = total <= 24;
  const marked = new Set(ui.marked);
  const nameY = flach ? M.top + PH - 7 : H - (niedrig ? 4 : 6);
  const nameAn = nameF !== null ? M.left + 6 + nameB / 2 + nameF * Math.max(0, PW - 12 - nameB) : M.left + PW / 2;
  const namePunkte = flach ? Array.from({ length: Math.ceil(nameB / 24) }, (_, n): [number, number] => [nameAn - nameB / 2 + 12 + n * 24, nameY - 5]) : [];
  const grenze = solved ? grenzwerte(setup) : {};
  const labels = useMemo(
    () =>
      numbered
        ? // Die Stelle für das Fehlerkreuz eines Testobjekts bleibt frei.
          placeLabels(orte, 10 * size, logic ? 34 : 13, [...orte.slice(setup.rows.length).map(([x, y]): [number, number] => [x - 11 * size, y - 11 * size]), ...namePunkte], [M.left, M.top, M.left + PW, M.top + PH])
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [orte, numbered, logic, size],
  );
  // Die befragten Nachbarn des gewählten Testobjekts: Wo es eng ist, rückt ihre Marke auf freies
  // Papier, damit sie keinen anderen Punkt verdeckt; ein Strich führt dann zum echten Ort.
  const wahl = (() => {
    const s = stimmen.find((s) => s.strong);
    if (!s) return null;
    const r = 12.5 * size;
    const feld: [number, number, number, number] = [M.left + r, M.top + r, M.left + PW - r, M.top + PH - r];
    const fremd = (_: unknown, n: number) => !s.nachbarn.some((x) => x.j === n);
    const andere = orte.filter(fremd);
    const platz = freiePlaetze(
      s.von,
      s.nachbarn.map((n) => n.ort),
      2 * r + 3,
      [...andere.map(([x, y]): [number, number, number] => [x, y, r + 11 * size]), ...labels.filter(fremd).map(([x, y]): [number, number, number] => [x, y, r + 7])],
      feld,
    );
    const nummern = placeLabels(platz, r + 1, 15, [...andere, ...labels.filter(fremd)], [M.left, M.top, M.left + PW, M.top + PH]);
    return { ...s, nachbarn: s.nachbarn.map((n, i) => ({ ...n, echt: n.ort, ort: platz[i], nummer: nummern[i] })) };
  })();
  const gewaehlt = new Set(wahl?.nachbarn.map((n) => n.j));
  /** Schild mit den drei Stimmen und dem Ergebnis der Abstimmung, an einer freien Stelle neben dem Testobjekt. */
  const urteil = (() => {
    if (!wahl || k < 3) return null;
    const c = ui.assigned[wahl.i] ?? 0,
      dafuer = wahl.nachbarn.filter((n) => n.c === c).length;
    const rest = [...orte.filter((_, n) => n !== setup.rows.length + wahl.i), ...labels.filter((_, n) => !gewaehlt.has(n)),
      // Nachbarn, ihre Nummern und die Mitte ihrer Linien
      ...wahl.nachbarn.flatMap((n): [number, number][] => [n.ort, n.nummer, [(n.ort[0] + wahl.von[0]) / 2, (n.ort[1] + wahl.von[1]) / 2]]), wahl.von, ...namePunkte];
    const [x, y] = freiePlatte(wahl.von, 116, 46, rest, [M.left, M.top, M.left + PW, M.top + PH]);
    return { x, y, c, text: `${dafuer} zu ${k - dafuer}` };
  })();
  const focusRow = fokus ? (fokus.test ? test : setup.rows)[fokus.i] : undefined;
  const focusAt = focusRow ? at(focusRow, fokus!.i, fokus!.test) : null;
  const classCount = Math.max(theme.classNames.length, ...(setup.classes ?? [0]).map((c) => c + 1));
  const hover = (isTest: boolean, i: number) => ({
    onPointerEnter: () => onFokus({ test: isTest, i }),
    // Beim Antippen bleibt die Auswahl stehen, bis woanders getippt wird.
    onPointerLeave: (e: { pointerType: string }) => e.pointerType === "mouse" && onFokus(null),
  });

  return (
    <div className="ki-blatt">
      <span className="ki-klebeband" aria-hidden="true" />
      <div className="ki-blattkopf">
        <h3>
          {theme.title} <small>{theme.features.join(" und ")}</small>
        </h3>
        <ul className="ki-legende">
          {setup.classes &&
            Array.from({ length: classCount }, (_, c) => (
              <li key={c}>
                <Zeichen theme={setup.theme} k={c} />
                {className(theme, c) ? `${c} ${className(theme, c)}` : `Klasse ${c}`}
              </li>
            ))}
          {test.length > 0 && (
            <li>
              <Zeichen theme={setup.theme} k={null} test />
              Testobjekt
            </li>
          )}
        </ul>
      </div>
      <div className="ki-plotfeld" ref={box}>
        <svg
          className="ki-plot"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Streudiagramm: ${theme.title}, ${setup.rows.length} Datensätze${test.length ? `, ${test.length} Testobjekte` : ""}`}
        >
          <defs>
            <clipPath id="ki-feld">
              <rect x={M.left} y={M.top} width={PW} height={PH} />
            </clipPath>
            <pattern id="ki-mm" width={gx} height={gy} patternUnits="userSpaceOnUse" x={sx(X.values[0] ?? 0)} y={one ? 0 : sy(Y.values[0] ?? 0)}>
              <path className="ki-mm" d={`M${gx} 0H0V${gy}`} />
            </pattern>
            <pattern id="ki-lineal-marken" width="19" height="40" patternUnits="userSpaceOnUse">
              <path className="ki-lineal-strich" d="M19 .5H8M19 8.5H13M19 16.5H13M19 24.5H13M19 32.5H13" />
            </pattern>
          </defs>
          <rect className="ki-feld" x={M.left} y={M.top} width={PW} height={PH} />
          <rect x={M.left} y={M.top} width={PW} height={PH} fill="url(#ki-mm)" />
          {X.values.map((v) => (
            <g key={v}>
              <path className="ki-raster" d={`M${sx(v)} ${M.top}V${M.top + PH}`} />
              {!(grenze.x !== undefined && Math.abs(sx(v) - sx(grenze.x)) < 32) && (
                <text className="ki-wert" x={sx(v)} y={M.top + PH + 17} textAnchor="middle">
                  {fmt(v).replace("-", "−")}
                </text>
              )}
            </g>
          ))}
          {!one &&
            Y.values.map((v) => (
              <g key={v}>
                <path className="ki-raster" d={`M${M.left} ${sy(v)}H${M.left + PW}`} />
                {!(grenze.y !== undefined && Math.abs(sy(v) - sy(grenze.y)) < 18) && (
                  <text className="ki-wert" x={M.left - 7} y={sy(v) + 4.5} textAnchor="end">
                    {fmt(v).replace("-", "−")}
                  </text>
                )}
              </g>
            ))}

          <g clipPath="url(#ki-feld)">
            {areas.some(Boolean) && (
              <g className="ki-flaechen" transform={`translate(${M.left} ${M.top})`}>
                {areas.map((d, c) => d && <path key={c} className={`ki-gebiet c${c}`} d={d} />)}
              </g>
            )}
            {lage && <Lineal lage={lage} />}
            {line && !lage && <rect className={`ki-gebiet c${line[2] >= 0 ? 1 : 0}`} x={M.left} y={M.top} width={PW} height={PH} />}
            {given && <Lineal lage={given} soft />}
            {t !== null && <Lineal lage={{ x: sx(t), y: M.top + PH / 2, angle: 0 }} soft />}
            {old.map(
              (l, i) =>
                l && <path key={i} className="ki-altgerade" d="M0-3000V3000" transform={`translate(${l.x} ${l.y}) rotate(${l.angle})`} />,
            )}
            {solved &&
              borders(setup, xr, yr).map(([x1, y1, x2, y2], i) => (
                <path key={i} className="ki-grenze" pathLength="1" d={`M${sx(x1)} ${sy(y1)}L${sx(x2)} ${sy(y2)}`} />
              ))}
          </g>
          <path className="ki-achse" d={`M${M.left} ${M.top - 4}V${M.top + PH}H${M.left + PW + 5}`} />
          <text className="ki-achsname" x={nameAn} y={nameY} textAnchor="middle">
            {nameX}
          </text>
          {!one && (
            <text className="ki-achsname" transform={`translate(12 ${M.top + PH / 2}) rotate(-90)`} textAnchor="middle">
              {axisLabel(theme, 1)}
            </text>
          )}
          {one && (
            <>
              <path className="ki-raster is-stark" d={`M${M.left} ${sy(0.5)}H${M.left + PW}`} />
              <text className="ki-band" x={M.left + 8} y={M.top + 18}>
                Trainingsdaten
              </text>
              <text className="ki-band" x={M.left + 8} y={sy(0.5) + 18}>
                Testobjekte
              </text>
            </>
          )}
          {[
            grenze.x !== undefined && { wert: grenze.x, x: sx(grenze.x), y: M.top + PH + 12, links: 0.5 },
            grenze.y !== undefined && { wert: grenze.y, x: M.left - 1, y: sy(grenze.y), links: 1 },
          ].map((m) => {
            if (!m) return null;
            const text = fmt(m.wert).replace("-", "−"),
              b = text.length * 8 + 5;
            return (
              <g key={m.links} className="ki-grenzschild" transform={`translate(${m.x - b * m.links} ${m.y})`}>
                <rect y="-9.5" width={b} height="19" rx="5" />
                <text x={b / 2} y="5" textAnchor="middle">
                  {text}
                </text>
              </g>
            );
          })}
          {solved &&
            findings(setup).map(({ value, text }, i, all) => {
              const x = sx(value);
              // Beschriftung außen neben ihrer Linie, aber immer ganz auf dem Blatt.
              const half = text.length * 4.1;
              const side = all.length > 1 ? (i === 0 ? -half : i === all.length - 1 ? half : 0) : 0;
              return (
                <g key={i} className="ki-befund">
                  <path d={`M${x} ${M.top}V${M.top + PH}`} />
                  <circle cx={x} cy={M.top} r="4" />
                  <text
                    x={Math.max(half + 2, Math.min(W - half - 2, x + side))}
                    y={M.top - 9}
                    textAnchor="middle"
                  >
                    {text}
                  </text>
                </g>
              );
            })}

          {stimmen
            .filter((s) => !s.strong)
            .map(({ i, von, nachbarn }) =>
              nachbarn.map(({ c, ort }, n) => <path key={`${i}-${n}`} className={`ki-nachbar c${c}`} pathLength="1" d={`M${von}L${ort}`} />),
            )}

          <Messung von={(i) => at(test[i], i, true)} zu={(j) => at(setup.rows[j], j, false)} r={13 * size} />

          {setup.rows.map((row, i) => {
            const [x, y] = at(row, i, false);
            const wrong = done && !solved && setup.separate && line && predict(line, row) !== setup.classes?.[i];
            return (
              <g key={i} className={`ki-punkt ${gewaehlt.has(i) ? "is-gewaehlt" : ""}`} {...hover(false, i)}>
                {marked.has(i) && <circle className="ki-markiert" cx={x} cy={y} r={14.5 * size} />}
                <g transform={`translate(${x} ${y}) scale(${size})`}>
                  <Ding theme={setup.theme} k={setup.classes?.[i] ?? 0} />
                </g>
                {wrong && <Wrong x={x - 10 * size} y={y - 10 * size} />}
              </g>
            );
          })}
          {test.map((row, i) => {
            const [x, y] = at(row, i, true);
            const given = ui.assigned[i];
            const open = given === null || given === undefined;
            const wrong = done && !open && given !== setup.testClasses?.[i];
            return (
              <g key={i} className="ki-punkt" {...hover(true, i)}>
                <g transform={`translate(${x} ${y}) scale(${size * 0.92})`}>
                  {!open && <circle key={`welle${given}`} className={`ki-welle c${given}`} r="12" />}
                  <g key={open ? "offen" : given} className={open ? undefined : "ki-ankunft"}>
                    <Karte theme={setup.theme} k={given} />
                  </g>
                </g>
                {wrong && <Wrong x={x - 11 * size} y={y - 11 * size} />}
              </g>
            );
          })}
          {wahl && (
            <g key={`wahl${wahl.i}`} className="ki-wahl" aria-hidden="true">
              {wahl.nachbarn.map(({ j, c, echt, ort: [x, y] }) => {
                const d = Math.hypot(x - echt[0], y - echt[1]);
                const b = 1 - (12.5 * size) / d;
                return (
                  d > 3 && (
                    <g key={`ort${j}`} className={`is-ort c${c}`}>
                      {b > 0 && <path d={`M${echt}L${echt[0] + (x - echt[0]) * b} ${echt[1] + (y - echt[1]) * b}`} />}
                      <circle cx={echt[0]} cy={echt[1]} r="3.6" />
                    </g>
                  )
                );
              })}
              {/* Erst alle hellen Ränder, dann die Farben. Von Rand zu Rand: Die Linie verdeckt weder das Testobjekt noch den Nachbarn. */}
              {[false, true].map((farbe) =>
                wahl.nachbarn.map(({ c, ort: [nx, ny] }, n) => {
                  const [x, y] = wahl.von,
                    d = Math.hypot(nx - x, ny - y) || 1,
                    a = (11 * size) / d,
                    b = 1 - (12.5 * size) / d;
                  return (
                    <g key={`${farbe}${n}`} className={farbe ? `is-farbe c${c}` : "is-rand"}>
                      {b > a && <path pathLength="1" d={`M${x + (nx - x) * a} ${y + (ny - y) * a}L${x + (nx - x) * b} ${y + (ny - y) * b}`} />}
                      <circle cx={nx} cy={ny} r={12.5 * size} />
                      {farbe && (
                        <g transform={`translate(${nx} ${ny}) scale(${size * 0.86})`}>
                          <Ding theme={setup.theme} k={c} />
                        </g>
                      )}
                    </g>
                  );
                }),
              )}
              {wahl.nachbarn.map(({ j, nummer: [x, y] }) => (
                <text key={j} className="ki-nummer" x={x} y={y + 4.5} textAnchor="middle">
                  {j}
                </text>
              ))}
              {urteil && (
                <g transform={`translate(${urteil.x} ${urteil.y})`} className={`ki-urteil c${urteil.c}`}>
                  <rect x="-58" y="-23" width="116" height="46" rx="10" />
                  {wahl.nachbarn.map(({ j, c }, n) => (
                    <g key={j} transform={`translate(${(n - 1) * 37} -9)`}>
                      <g transform="translate(-9 0) scale(.72)">
                        <Ding theme={setup.theme} k={c} />
                      </g>
                      <text x={j > 9 ? 9 : 6} y="5" textAnchor="middle">
                        {j}
                      </text>
                    </g>
                  ))}
                  <text y="17" textAnchor="middle">
                    {urteil.text}
                  </text>
                </g>
              )}
            </g>
          )}
          {focusAt && !(k > 0 && fokus?.test) && (
            <g className="ki-gleiten ki-lupe" style={{ transform: `translate(${focusAt[0]}px, ${focusAt[1]}px)` }} aria-hidden="true">
              <path d={`M${13 * size} ${13 * size}L${22 * size} ${22 * size}`} className="ki-lupe-stiel" />
              <circle r={18 * size} />
              <path className="ki-lupe-glanz" d={`M${-12 * size} ${-6 * size}A${13.4 * size} ${13.4 * size} 0 0 1 ${-3 * size} ${-13 * size}`} />
            </g>
          )}
          {labels.map(([x, y], n) => {
            const [px, py] = orte[n],
              d = Math.hypot(x - px, y - py);
            const a = (9 * size) / d,
              b = 1 - 9 / d;
            return d > 27 * Math.max(1, size) && !logic && !gewaehlt.has(n) ? <path key={n} className="ki-hinweis" d={`M${px + (x - px) * a} ${py + (y - py) * a}L${px + (x - px) * b} ${py + (y - py) * b}`} /> : null;
          })}
          {labels.map(([x, y], n) => !gewaehlt.has(n) && (
            <text key={n} className={`ki-nummer ${n < setup.rows.length ? "" : "is-test"}`} x={x} y={y + 4.5} textAnchor="middle">
              {logic && n < setup.rows.length ? `Nr. ${n}` : n < setup.rows.length ? n : n - setup.rows.length}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
});

/** Häufigkeiten als Stapel aus Klötzen: leer beim Start, gefüllt durch die Ausgabe des Programms. */
export function Stapel({ values, setup, theme }: { values: number[]; setup: KiSetup; theme: KiTheme }) {
  const [box, [W, H]] = useSize([400, 260]);
  const { start, width, count } = setup.bins!;
  const counts = Array.from({ length: count }, (_, i) => values[i] ?? 0);
  const top = Math.max(6, ...counts);
  const base = H - 60,
    bw = (W - 24) / count,
    room = base - 30;
  const single = counts.every((v) => Number.isInteger(v) && v >= 0) && top <= 16;
  const w = Math.min(bw - 14, 86);
  const block = room / top;
  return (
    <div className="ki-blatt">
      <span className="ki-klebeband" aria-hidden="true" />
      <div className="ki-blattkopf">
        <h3>
          {theme.title} <small>Häufigkeiten</small>
        </h3>
      </div>
      <div className="ki-plotfeld" ref={box}>
        <svg className="ki-plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Säulendiagramm deiner Häufigkeiten">
          <defs>
            <pattern id="ki-mm" width="8" height="8" patternUnits="userSpaceOnUse">
              <path className="ki-mm" d="M8 0H0V8" />
            </pattern>
          </defs>
          <rect className="ki-feld" x="8" y="6" width={W - 16} height={base - 6} />
          <rect x="8" y="6" width={W - 16} height={base - 6} fill="url(#ki-mm)" />
          {counts.map((v, i) => {
            const cx = 12 + (i + 0.5) * bw,
              h = Math.max(0, (v / top) * room);
            return (
              <g key={i}>
                <rect className="ki-schacht" x={cx - w / 2 - 3} y={24} width={w + 6} height={base - 24} rx="4" />
                {single ? (
                  Array.from({ length: v }, (_, n) => (
                    <g key={n} className="ki-klotz" style={{ animationDelay: `calc(${n * 45}ms * var(--ki-takt))` }}>
                      <rect x={cx - w / 2} y={base - (n + 1) * block + 1} width={w} height={block - 2} rx={Math.min(4, block / 4)} />
                      <path d={`M${cx - w / 2 + 5} ${base - (n + 1) * block + block * 0.3}h${w - 10}`} />
                    </g>
                  ))
                ) : (
                  <rect className="ki-saeule" x={cx - w / 2} y={base - h} width={w} height={h} rx="4" />
                )}
                {i < values.length && (
                  <text className="ki-anzahl" x={cx} y={base - h - 7} textAnchor="middle">
                    {fmt(v).replace("-", "−")}
                  </text>
                )}
                <text className="ki-wert" x={cx} y={base + 16} textAnchor="middle">
                  {start + i * width} bis
                  <tspan x={cx} dy="15">
                    {start + (i + 1) * width - 1}
                  </tspan>
                </text>
              </g>
            );
          })}
          <path className="ki-achse" d={`M8 ${base}H${W - 8}`} />
          <text className="ki-achsname" x={W / 2} y={H - 6} textAnchor="middle">
            {axisLabel(theme, 0)}
          </text>
        </svg>
      </div>
    </div>
  );
}
