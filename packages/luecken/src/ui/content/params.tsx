// Parameter-Regler ohne Zahlanzeige (coord.sliders) und Einheitskreis mit ziehbarem Punkt (t: "unitcircle").
// Regel der Lehrkraft: Es werden nie Parameterwerte, Winkel oder Koordinaten angezeigt – nur die Wirkung.
import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { svgName } from "./mathName";
import type { Content, GapInput, Pt, SliderGap, UnitPointGap } from "../../content/types";
import { compileFn, sampleFn } from "../../content/fn";
import { ErrorFlag, okFlag, markClass, useGap, type GapView } from "./gaps";
import { useWidth } from "./geometry";

type SliderInput = Extract<GapInput, { kind: "slider" }>;

/** Vorschrift mit eingesetztem Parameter p */
export const sliderFn = (gap: SliderGap, value: number) => compileFn(gap.fn.replace(/\bp\b/g, `(${value})`));

export function useSliders(sliders: readonly SliderGap[]) {
  // feste Anzahl je Knoten → Reihenfolge der Hooks bleibt stabil
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return sliders.map((gap) => useGap(gap, { kind: "slider", value: null } as SliderInput));
}

/** Graphen der Regler im Koordinatensystem: Startwert grau gestrichelt, eingestellt grün (Lösung: richtiger Graph grün) */
export function SliderGraphs({ sliders, views, toPx, window, clipId }: {
  sliders: readonly SliderGap[];
  views: GapView<SliderInput>[];
  toPx: (p: Pt) => [number, number];
  window: [number, number, number, number];
  clipId: string;
}) {
  const [x0, x1, y0, y1] = window;
  const path = (gap: SliderGap, value: number) => {
    const f = sliderFn(gap, value);
    if (!f) return "";
    return sampleFn(f, x0, x1, y0, y1, 360).map((run) => "M " + run.map((p) => toPx(p).map((v) => v.toFixed(1)).join(" ")).join(" L ")).join(" ");
  };
  return (
    <g className="sl-graphs">
      {sliders.map((gap, index) => {
        const view = views[index];
        const value = view.input.value ?? gap.start;
        const wrongSolution = view.mode === "solution" && !view.ownCorrect;
        return (
          <g key={index} className={"sl-graph" + markClass(view)}>
            <path className="sl-start" d={path(gap, gap.start)} clipPath={`url(#${clipId})`} />
            {wrongSolution && <path className="sl-solution" d={path(gap, gap.answer)} clipPath={`url(#${clipId})`} />}
            <path className={"sl-now" + (wrongSolution ? " own-wrong" : "")} d={path(gap, value)} clipPath={`url(#${clipId})`} />
          </g>
        );
      })}
    </g>
  );
}

/** Regler unter dem Koordinatensystem – ohne Zahl, nur Name und Schieber */
export function SliderControls({ sliders, views }: { sliders: readonly SliderGap[]; views: GapView<SliderInput>[] }) {
  return (
    <div className="sl-controls">
      {sliders.map((gap, index) => {
        const view = views[index];
        const value = view.input.value ?? gap.start;
        return (
          <label key={index} className={"sl-row" + markClass(view)} data-gap={view.index}>
            <span className="sl-name">{gap.label ?? "p"}</span>
            <span className="sl-track">
              <input
                type="range"
                min={gap.min}
                max={gap.max}
                step={gap.step}
                value={value}
                disabled={!view.editable}
                aria-label={`Regler ${gap.label ?? "p"}`}
                aria-valuetext={`Regler ${gap.label ?? "p"}`}
                onChange={(event) => view.set({ kind: "slider", value: Number(event.target.value) })}
              />
            </span>
            <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} />
          </label>
        );
      })}
      {sliders.map((gap, index) => (views[index].editable && views[index].input.value === null
        ? <p key={"n" + index} className="ct-note coord-note">Beweg den Regler {gap.label ?? "p"}.</p>
        : null))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Einheitskreis

const fmtDeg = (d: number) => `${String(Math.round(d * 10) / 10).replace(".", ",")}°`;

type UnitInput = Extract<GapInput, { kind: "unitpoint" }>;
const NO_POINT: UnitPointGap = { gap: "unitpoint", answer: 0 };

export function UnitCircleView({ node }: { node: Extract<Content, { t: "unitcircle" }> }) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const gap = node.point ?? NO_POINT;
  const view = useGap(gap, { kind: "unitpoint", value: null } as UnitInput);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const size = Math.min(measured, 440);
  const pad = 34;
  const R = (size - 2 * pad) / 2.4; // Achsen −1,2 … 1,2
  const cx = size / 2, cy = size / 2;
  const P = (x: number, y: number): [number, number] => [cx + x * R, cy - y * R];
  const editable = !!node.point && view.editable;
  const showSolution = !!node.point && view.mode === "solution" && !view.ownCorrect;
  const own = node.point ? view.input.value : node.angle ?? null;
  const snap = gap.snap ?? 5;
  // liegt ein Punkt bis 12° vor (after = false) bzw. nach (after = true) der Achsenrichtung axis?
  const nearMark = (axis: number, after = false) => (node.points ?? []).some((pt) => {
    const d = (((after ? pt.angle - axis : axis - pt.angle) % 360) + 360) % 360;
    return d < 12;
  });

  const angleAt = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || !rect.width) return null;
    const x = ((clientX - rect.left) / rect.width) * size - cx, y = cy - ((clientY - rect.top) / rect.height) * size;
    const deg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
    return (Math.round(deg / snap) * snap) % 360;
  };
  const set = (deg: number | null) => { if (deg !== null && deg !== view.input.value) view.set({ kind: "unitpoint", value: deg }); };
  const handlers = editable ? {
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => { event.preventDefault(); dragging.current = true; try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* weiter */ } set(angleAt(event.clientX, event.clientY)); },
    onPointerMove: (event: PointerEvent<SVGSVGElement>) => { if (dragging.current) set(angleAt(event.clientX, event.clientY)); },
    onPointerUp: () => { dragging.current = false; },
    onPointerCancel: () => { dragging.current = false; },
    onKeyDown: (event: KeyboardEvent<SVGSVGElement>) => {
      const step = event.key === "ArrowUp" || event.key === "ArrowLeft" ? snap : event.key === "ArrowDown" || event.key === "ArrowRight" ? -snap : 0;
      if (!step) return;
      event.preventDefault();
      set(((view.input.value ?? 0) + step + 360) % 360);
    },
  } : {};

  const grid = [];
  for (let i = -12; i <= 12; i++) {
    const v = i / 10;
    grid.push(<line key={"gx" + i} className={"uc-grid" + (i % 5 === 0 ? " major" : "")} x1={P(v, -1.2)[0]} x2={P(v, 1.2)[0]} y1={P(v, -1.2)[1]} y2={P(v, 1.2)[1]} />);
    grid.push(<line key={"gy" + i} className={"uc-grid" + (i % 5 === 0 ? " major" : "")} x1={P(-1.2, v)[0]} x2={P(1.2, v)[0]} y1={P(-1.2, v)[1]} y2={P(1.2, v)[1]} />);
  }
  const show = new Set(node.show ?? []);
  const pointLayer = (deg: number, cls: string, withLines: boolean) => {
    const t = (deg * Math.PI) / 180;
    const [px, py] = P(Math.cos(t), Math.sin(t));
    const arcR = R * 0.22;
    const large = deg > 180 ? 1 : 0;
    const [ax, ay] = [cx + arcR * Math.cos(t), cy - arcR * Math.sin(t)];
    return (
      <g className={cls}>
        {deg > 0.5 && <path className="uc-arc" d={`M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 ${large} 0 ${ax} ${ay}`} />}
        <line className="uc-radius" x1={cx} y1={cy} x2={px} y2={py} />
        {withLines && show.has("cos") && <line className="uc-cos" x1={cx} y1={cy} x2={px} y2={cy} />}
        {withLines && show.has("sin") && <line className="uc-sin" x1={px} y1={cy} x2={px} y2={py} />}
        {withLines && show.has("tan") && Math.abs(Math.cos(t)) > 0.15 && (() => { const [tx, ty] = P(1, Math.tan(t)); return <line className="uc-tan" x1={P(1, 0)[0]} y1={P(1, 0)[1]} x2={tx} y2={Math.max(0, Math.min(size, ty))} />; })()}
        {withLines && show.has("cos") && <text className="uc-label cos" x={(cx + px) / 2} y={cy + (Math.sin(t) >= 0 ? 20 : -10)} textAnchor="middle">cos({svgName(node.angleLabel ?? "α")})</text>}
        {/* sin-Beschriftung außen neben der Senkrechten (von der y-Achse weg), damit sie nicht am Radius steht */}
        {withLines && show.has("sin") && (() => {
          // Platz zwischen Senkrechter und Kreis auf halber Höhe: reicht er nicht für die waagerechte Beschriftung,
          // steht sie senkrecht neben der Strecke (sonst läge sie auf dem Kreisbogen)
          const c = Math.cos(t), s = Math.sin(t), side = c >= 0 ? 1 : -1;
          const room = R * (Math.sqrt(Math.max(0, 1 - (s * s) / 4)) - Math.abs(c));
          const label = svgName(`sin(${node.angleLabel ?? "α"})`);
          const my = (cy + py) / 2;
          if (room < 62 && room >= 22 && Math.abs(s) * R >= 64) {
            const lx = px + side * 13;
            return <text className="uc-label sin" x={lx} y={my} textAnchor="middle" dominantBaseline="central" transform={`rotate(-90 ${lx} ${my})`}>{label}</text>;
          }
          return <text className="uc-label sin" x={px + side * 8} y={my} textAnchor={side > 0 ? "start" : "end"} dominantBaseline="central">{label}</text>;
        })()}
        <text className="uc-label angle" x={cx + arcR * 1.5 * Math.cos(t / 2)} y={cy - arcR * 1.5 * Math.sin(t / 2)} textAnchor="middle" dominantBaseline="central">{svgName(node.angleLabel ?? "α")}</text>
        <circle className="uc-point" cx={px} cy={py} r={4.5} />
        <text className="uc-label p" x={px + 12 * Math.cos(t)} y={py - 12 * Math.sin(t) - 4} textAnchor={Math.cos(t) >= 0 ? "start" : "end"}>{svgName("P")}</text>
      </g>
    );
  };
  return (
    <div className="ct-unitcircle" ref={ref}>
      <svg
        ref={svgRef}
        className={"ct-svg uc" + (editable ? " is-editable" : "") + (node.point ? markClass(view) : "")}
        viewBox={`0 0 ${size} ${size}`}
        width={size}
        height={size}
        role={editable ? "group" : "img"}
        aria-label={editable ? "Einheitskreis: Punkt P auf dem Kreis ziehen. Pfeiltasten drehen." : "Einheitskreis"}
        tabIndex={editable ? 0 : -1}
        data-gap={node.point ? view.index : undefined}
        {...handlers}
      >
        <rect x={0} y={0} width={size} height={size} className="coord-hit" />
        {grid}
        <line className="coord-axis" x1={P(-1.25, 0)[0]} x2={P(1.3, 0)[0]} y1={cy} y2={cy} />
        <line className="coord-axis" x1={cx} x2={cx} y1={P(0, -1.25)[1]} y2={P(0, 1.3)[1]} />
        {/* Achsenmarke ±1 weglassen, wenn ein Lösungspunkt direkt daneben liegt (Marken stehen unter der x-Achse bzw. links der
            y-Achse, also kurz vor 360° und 270°, kurz nach 180° und 90°), sonst berühren sich Punkt und Ziffer */}
        {[-1, 1].filter((v) => !nearMark(v > 0 ? 360 : 180, v < 0)).map((v) => <text key={"nx" + v} className="coord-num over" x={P(v, 0)[0] + (v > 0 ? 8 : -8)} y={cy + 18} textAnchor={v > 0 ? "start" : "end"}>{v > 0 ? "1" : "−1"}</text>)}
        {[-1, 1].filter((v) => !nearMark(v > 0 ? 90 : 270, v > 0)).map((v) => <text key={"ny" + v} className="coord-num over" x={cx - 8} y={P(0, v)[1] + (v > 0 ? -6 : 16)} textAnchor="end">{v > 0 ? "1" : "−1"}</text>)}
        <circle className="uc-circle" cx={cx} cy={cy} r={R} />
        {/* unbeschriftete Winkelstriche alle 15° (lange alle 90°, mittlere alle 30°) – Orientierung ohne Werte */}
        {Array.from({ length: 24 }, (_, i) => {
          const t = (i * 15 * Math.PI) / 180;
          const len = i % 6 === 0 ? 0 : i % 2 === 0 ? 10 : 6;
          if (!len) return null;
          return <line key={"t" + i} className="uc-tick" x1={cx + (R - len) * Math.cos(t)} y1={cy - (R - len) * Math.sin(t)} x2={cx + (R + len) * Math.cos(t)} y2={cy - (R + len) * Math.sin(t)} />;
        })}
        {node.quadrants && (["I", "II", "III", "IV"] as const).map((name, i) => {
          const [qx, qy] = P(i === 0 || i === 3 ? 1.04 : -1.04, i < 2 ? 1.04 : -1.04);
          return <text key={"q" + name} className="uc-label quadrant" x={qx} y={qy} textAnchor="middle" dominantBaseline="central">{name}</text>;
        })}
        {(node.lines ?? []).map((item, index) => {
          // Hilfslinie über die ganze Fläche (Schnittpunkte mit dem Kreis bleiben unmarkiert); Name am Ende
          if (typeof item.y === "number") {
            const [x0, y0] = P(-1.2, item.y), [x1] = P(1.2, item.y);
            return (
              <g key={"hl" + index}>
                <line className="uc-help" x1={x0} y1={y0} x2={x1} y2={y0} />
                {/* ohne Punkte auf dem Kreis: Name innen rechts neben der y-Achse (nicht auf dem Kreisbogen am Rand) – bei kleiner
                    Höhe über der Linie, nahe am Kreis auf der Seite zur Mitte hin; mit Punkten am rechten Ende, auf der Seite zur
                    x-Achse hin (die Punktnamen stehen von der x-Achse weg, sonst lägen beide übereinander) */}
                {item.label && (node.points?.length
                  ? <text className="uc-label help" x={Math.min(size - 2, x1 + 30)} y={y0 + (item.y >= 0 ? 18 : -8)} textAnchor="end">{svgName(item.label)}</text>
                  : <text className="uc-label help" x={cx + 8} y={y0 + (Math.abs(item.y) <= 0.7 ? (item.y >= 0 ? -8 : 18) : (item.y >= 0 ? 18 : -8))} textAnchor="start">{svgName(item.label)}</text>)}
              </g>
            );
          }
          if (typeof item.x !== "number") return null;
          const [x0, y0] = P(item.x, -1.2), [, y1] = P(item.x, 1.2);
          return (
            <g key={"vl" + index}>
              <line className="uc-help" x1={x0} y1={y0} x2={x0} y2={y1} />
              {item.label && <text className="uc-label help" x={x0 + (item.x >= 0 ? 6 : -6)} y={Math.max(14, y1 - 6)} textAnchor={item.x >= 0 ? "start" : "end"}>{svgName(item.label)}</text>}
            </g>
          );
        })}
        {node.range && (() => {
          // gesuchter Bereich: dicker Bogen auf dem Kreis (Graph-1-Farbe), unter den Punkten
          const [a0, a1] = node.range;
          const span = ((((a1 - a0) % 360) + 360) % 360) || 360;
          const t0 = (a0 * Math.PI) / 180, t1 = ((a0 + span) * Math.PI) / 180;
          const [x0, y0] = P(Math.cos(t0), Math.sin(t0)), [x1, y1] = P(Math.cos(t1), Math.sin(t1));
          return <path className="uc-range" d={`M ${x0} ${y0} A ${R} ${R} 0 ${span > 180 ? 1 : 0} 0 ${x1} ${y1}`} />;
        })()}
        {(node.points ?? []).map((item, index) => {
          const t = (item.angle * Math.PI) / 180;
          const [px, py] = P(Math.cos(t), Math.sin(t));
          const arcR = R * (0.16 + 0.07 * index);
          const deg = ((item.angle % 360) + 360) % 360;
          const [ax, ay] = [cx + arcR * Math.cos(t), cy - arcR * Math.sin(t)];
          return (
            <g key={"pt" + index} className={"uc-extra" + (item.color ? " " + item.color : "")}>
              {item.arc && deg > 0.5 && <path className="uc-arc thin" d={`M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 ${deg > 180 ? 1 : 0} 0 ${ax} ${ay}`} />}
              <line className="uc-radius thin" x1={cx} y1={cy} x2={px} y2={py} />
              <circle className="uc-point" cx={px} cy={py} r={4.5} />
              {item.label && (() => {
                // dicht an einer Achse liegen dort die Achsenzahlen 1 und −1: Namen weiter nach außen (unter bzw. über die Zahl)
                const c = Math.cos(t), sn = Math.sin(t);
                // y-Achse: die Zahlen 1/−1 stehen links der Achse – Namen mit Abstand rechts daneben; x-Achse: unter der Achse stehen 1/−1 außen
                // am Kreis – Namen unterhalb der Achse nach innen (unter den Radius), oberhalb wie bisher außen
                if (Math.abs(c) < 0.26) return <text className="uc-label p" x={cx + 18} y={py + (sn >= 0 ? -10 : 26)} textAnchor="start">{svgName(item.label)}</text>;
                if (Math.abs(sn) < 0.26) return sn >= 0
                  ? <text className="uc-label p" x={px + 12 * c} y={py - 10} textAnchor={c >= 0 ? "start" : "end"}>{svgName(item.label)}</text>
                  : <text className="uc-label p" x={px - 22 * Math.sign(c || 1)} y={py + 28} textAnchor={c >= 0 ? "end" : "start"}>{svgName(item.label)}</text>;
                return <text className="uc-label p" x={px + 12 * c} y={py - 12 * sn + (sn >= 0 ? -4 : 12)} textAnchor={c >= 0 ? "start" : "end"}>{svgName(item.label)}</text>;
              })()}
            </g>
          );
        })}
        {node.mirror !== undefined && own !== null && (() => {
          const t1 = (own * Math.PI) / 180, t2 = (node.mirror * Math.PI) / 180;
          const [p1x, p1y] = P(Math.cos(t1), Math.sin(t1));
          const [p2x, p2y] = P(Math.cos(t2), Math.sin(t2));
          const arcR = R * 0.5;
          const [ax, ay] = [cx + arcR * Math.cos(t2), cy - arcR * Math.sin(t2)];
          const half = t2 / 2;
          return (
            <g className="uc-mirror">
              <line className="uc-help" x1={p1x} y1={p1y} x2={p2x} y2={p2y} />
              <line className="uc-radius thin" x1={cx} y1={cy} x2={p2x} y2={p2y} />
              <path className="uc-arc thin" d={`M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 ${node.mirror > 180 ? 1 : 0} 0 ${ax} ${ay}`} />
              <text className="uc-label angle" x={cx + (arcR + 26) * Math.cos(half)} y={cy - (arcR + 26) * Math.sin(half)} textAnchor="middle" dominantBaseline="central">{fmtDeg(node.mirror)}</text>
              <circle className="uc-point" cx={p2x} cy={p2y} r={4.5} />
              <text className="uc-label p" x={p2x + 12 * Math.cos(t2)} y={p2y - 12 * Math.sin(t2) - 4} textAnchor={Math.cos(t2) >= 0 ? "start" : "end"}>{svgName("P′")}</text>
            </g>
          );
        })()}
        {showSolution && pointLayer(gap.answer, "uc-solution", false)}
        {own !== null && pointLayer(own, "uc-own" + (showSolution ? " own-wrong" : ""), !showSolution)}
      </svg>
      {editable && own === null && <p className="ct-note coord-note">Tippe auf den Kreis und zieh den Punkt P an die richtige Stelle.</p>}
      <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} className="corner" />
    </div>
  );
}
