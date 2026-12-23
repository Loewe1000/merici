import { fmt, type KiSetup, type KiState } from "../../../course/universes/ki";
import { useSize } from "./KiBlatt";

/**
 * Das Perzeptron als Maschine aus Holz, Messing und Glas: Eingaben im Glas, Leitungen, je Gewicht ein Drehknopf, ein Zeigerinstrument
 * für die Summe s und eine Lampe, die ab der Schwelle leuchtet. Zeiger und Lampe zeigen erst etwas, wenn das Programm es ausgegeben hat.
 */
const Verlauf = () => (
  <defs>
    <linearGradient id="ki-brett" x2="0" y2="1">
      <stop offset="0" stopColor="var(--w-holz-hell)" />
      <stop offset="1" stopColor="var(--w-holz)" />
    </linearGradient>
    <linearGradient id="ki-messing" x2=".4" y2="1">
      <stop offset="0" stopColor="#ffe3a0" />
      <stop offset=".5" stopColor="#e5ab35" />
      <stop offset="1" stopColor="#a8701c" />
    </linearGradient>
  </defs>
);

/** Zwei Anordnungen derselben Teile: flache Bühne (mit Kästen darunter) und hohe Bühne. */
interface Anordnung {
  size: [number, number];
  ein: number;
  y: [number, number];
  knopf: number;
  schild: [number, number];
  meter: [number, number];
  bias: [number, number];
  lampe: [number, number];
  ziel: [number, number];
  rate: [number, number];
  formel: [number, number];
}
const BREIT: Anordnung = {
  size: [700, 240], ein: 60, y: [62, 160], knopf: 154, schild: [84, 0], meter: [382, 88], bias: [382, 180], lampe: [602, 78],
  ziel: [618, 166], rate: [600, 198], formel: [176, 214],
};
const HOCH: Anordnung = {
  size: [470, 340], ein: 58, y: [88, 220], knopf: 156, schild: [-28, 49], meter: [264, 150], bias: [264, 240], lampe: [392, 146],
  ziel: [226, 38], rate: [350, 38], formel: [250, 308],
};
/** Zahl mit richtigem Minuszeichen. */
const zahl = (n: number) => fmt(n).replace("-", "−");
const rund = (v: number) => [5, 10, 20, 50, 100].find((r) => r >= v) ?? v;

function Knopf({ x, y, r, value, vorher, range }: { x: number; y: number; r: number; value: number | undefined; /** Stellung vor dem Lernschritt. */ vorher?: number; range: number }) {
  const angle = (v: number | undefined) => Math.max(-135, Math.min(135, ((v ?? 0) / range) * 135));
  return (
    <g transform={`translate(${x} ${y})`} className="ki-knopf">
      {Array.from({ length: 11 }, (_, i) => (
        <path key={i} className={i === 5 ? "ki-skala is-null" : "ki-skala"} d={`M0 ${-r - 4}V${-r - (i % 5 ? 7 : 10)}`} transform={`rotate(${-135 + i * 27})`} />
      ))}
      <circle r={r + 1} className="ki-messing-dunkel" cy="2" />
      <circle r={r} className="ki-messing" />
      <circle r={r * 0.72} className="ki-knopf-kappe" />
      {vorher !== undefined && <path d={`M0 ${-r * 0.2}V${-r * 0.86}`} className="ki-knopf-vorher" transform={`rotate(${angle(vorher)})`} />}
      <g className="ki-gleiten" style={{ transform: `rotate(${angle(value)}deg)` }}>
        <path d={`M0 ${-r * 0.2}V${-r * 0.86}`} className="ki-knopf-zeiger" />
      </g>
    </g>
  );
}

function Schild({ x, y, text, neu, w }: { x: number; y: number; text: string; neu?: boolean; w: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className={neu ? "ki-plakette is-neu" : "ki-plakette"}>
      <rect x={-w / 2} y="-12" width={w} height="24" rx="5" />
      <text y="5.5" textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

const Lampe = ({ x, y, on }: { x: number; y: number; on: boolean }) => (
  <g transform={`translate(${x} ${y})`} className={on ? "ki-lampe is-an" : "ki-lampe"}>
    <circle className="ki-lampe-schein" r="46" />
    <path className="ki-lampe-glas" d="M-11 20C-12 10-22 6-22-8A22 22 0 1 1 22-8C22 6 12 10 11 20Z" />
    <path className="ki-lampe-draht" d="M-6 18-8-2-3 4 0-4 3 4 8-2 6 18" />
    <path d="M-15-12A15 15 0 0 1-6-22" className="ki-glanz" />
    <rect x="-12" y="20" width="24" height="7" rx="2.5" className="ki-messing" />
    <rect x="-10" y="27" width="20" height="7" rx="2.5" className="ki-messing-dunkel" />
  </g>
);

/** Aufgaben zu einem einzelnen Perzeptron: alle Eingaben stehen auf der Maschine. */
export function Maschine({ setup, output, solved }: { setup: KiSetup; output: number[]; solved: boolean }) {
  const v = (setup.inputs ?? []) as number[];
  const update = setup.answer === "updateStep";
  const [x1, x2, w1, w2, b] = update ? [v[3], v[4], v[0], v[1], v[2]] : v;
  const num = (n: number | undefined) => (n === undefined ? "?" : zahl(n));
  const fresh = update && output.length >= 3 ? output : null;
  const real = w1 * x1 + w2 * x2 + b;
  const sum = setup.answer === "weightedSum" ? output[0] : solved ? real : undefined;
  const on = setup.answer === "step" ? output[0] === 1 : sum !== undefined && sum >= 0;
  const range = rund(Math.abs(w1 * x1) + Math.abs(w2 * x2) + Math.abs(b));
  const needle = sum === undefined ? -62 : Math.max(-58, Math.min(58, (sum / range) * 50));
  const kr = Math.max(5, ...[w1, w2, ...(fresh ?? [])].map((n) => Math.abs(n || 0))),
    br = Math.max(5, Math.abs(b || 0), Math.abs(fresh?.[2] ?? 0));
  const weight = (name: string, before: number, i: number) => (fresh ? `${name}: ${num(before)} → ${num(fresh[i])}` : `${name} = ${num(before)}`);
  const running = output.length > 0;
  const [box, [w, h]] = useSize([600, 270]);
  const o = w / h > 1.7 ? BREIT : HOCH;
  const [W, H] = o.size,
    [mx, my] = o.meter,
    [bx, by] = o.bias,
    [lx, ly] = o.lampe;
  return (
    <div className="ki-werkstatt" ref={box}>
      <svg
        className={`ki-maschine ${running ? "is-an" : ""}`}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Schema eines Perzeptrons: x1 = ${num(x1)}, x2 = ${num(x2)}, w1 = ${num(w1)}, w2 = ${num(w2)}, Bias b = ${num(b)}${update ? `, Ziel ${num(v[5])}, Lernrate ${num(v[6])}` : ""}. Summe s = w1 · x1 + w2 · x2 + b, Stufe: 1, wenn s mindestens 0 ist, sonst 0.`}
      >
        <Verlauf />
        <rect className="ki-brett-schatten" x="6" y="12" width={W - 12} height={H - 14} rx="20" />
        <rect x="4" y="4" width={W - 8} height={H - 14} rx="20" fill="var(--w-holz-dunkel)" />
        <rect x="11" y="11" width={W - 22} height={H - 28} rx="14" fill="url(#ki-brett)" />
        <path className="ki-maser" d={[0.18, 0.42, 0.66, 0.88].map((f, i) => `M20 ${H * f}C${W * 0.3} ${H * f + (i % 2 ? 9 : -8)} ${W * 0.6} ${H * f + (i % 2 ? -10 : 9)} ${W - 20} ${H * f}`).join("")} />
        {[
          [24, 24],
          [W - 24, 24],
          [24, H - 30],
          [W - 24, H - 30],
        ].map(([x, y]) => (
          <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
            <circle r="5.5" className="ki-messing" />
            <path d="M-3-1.5 3 1.5" stroke="#7a4f12" strokeWidth="1.6" />
          </g>
        ))}

        {[`M${o.ein} ${o.y[0]}H${mx - 40}V${my}`, `M${o.ein} ${o.y[1]}H${mx - 40}V${my}`, `M${bx} ${by}V${my}`, `M${mx} ${my}H${lx}`].map((d) => (
          <g key={d}>
            <path className="ki-leitung" d={d} />
            <path className="ki-strom" d={d} />
          </g>
        ))}

        {[x1, x2].map((value, i) => (
          <g key={i} transform={`translate(${o.ein} ${o.y[i]})`}>
            <circle r="33" cy="2" className="ki-messing-dunkel" />
            <circle r="33" className="ki-messing" />
            <circle r="27" className="ki-glas" />
            <text className="ki-ein-name" y="-8" textAnchor="middle">
              x{i + 1}
            </text>
            <text className="ki-ein-wert" y="14" textAnchor="middle">
              {num(value)}
            </text>
            <path d="M-20-8A21 21 0 0 1-6-20" className="ki-glanz" />
          </g>
        ))}

        {[w1, w2].map((value, i) => (
          <g key={i}>
            <Knopf x={o.knopf} y={o.y[i]} r={24} value={fresh?.[i] ?? value} vorher={fresh ? value : undefined} range={kr} />
            <Schild x={o.knopf + o.schild[0]} y={o.y[i] + o.schild[1]} w={fresh ? 116 : 84} text={weight(`w${i + 1}`, value, i)} neu={!!fresh} />
          </g>
        ))}
        <Knopf x={bx} y={by} r={19} value={fresh?.[2] ?? b} vorher={fresh ? b : undefined} range={br} />
        <Schild x={bx + (fresh ? 86 : 82)} y={by} w={fresh ? 104 : 112} text={fresh ? weight("b", b, 2) : `Bias b = ${num(b)}`} neu={!!fresh} />

        {/* Zeigerinstrument: Summe s, die Null ist die Schwelle */}
        <g transform={`translate(${mx} ${my})`}>
          <rect x="-70" y="-52" width="140" height="96" rx="14" className="ki-messing-dunkel" />
          <rect x="-70" y="-55" width="140" height="96" rx="14" className="ki-messing" />
          <rect x="-62" y="-47" width="124" height="80" rx="8" className="ki-anzeige" />
          <path className="ki-anzeige-minus" d="M-39.8-7.4A52 52 0 0 1 0-26" />
          <path className="ki-anzeige-plus" d="M0-26A52 52 0 0 1 39.8-7.4" />
          {Array.from({ length: 11 }, (_, i) => (
            <path key={i} className="ki-skala" d={`M0-26V${i % 5 ? -30 : -34}`} transform={`rotate(${-50 + i * 10} 0 26)`} />
          ))}
          <text className="ki-anzeige-zahl" y="-36" textAnchor="middle">
            0
          </text>
          <g className={`ki-gleiten ki-nadel ${sum === undefined ? "is-ruhe" : ""}`} style={{ transform: `translate(0, 26px) rotate(${needle}deg)` }}>
            <path d="M-1.6 0 0-48 1.6 0Z" />
            <circle r="5" />
          </g>
          <rect x="-60" y="10" width="120" height="21" rx="5" className="ki-anzeige-feld" />
          <text className="ki-anzeige-wert" y="26" textAnchor="middle">
            {sum === undefined ? "Summe s" : `${fresh ? "s vorher" : "s"} = ${num(sum)}`}
          </text>
        </g>

        <Lampe x={lx} y={ly - 6} on={on} />
        <Schild x={lx} y={ly + 50} w={o === BREIT ? 150 : 124} text={o === BREIT ? "Stufe: s ≥ 0 → 1" : "s ≥ 0 → 1"} />
        {o === HOCH && (
          <text className="ki-klein" x={lx + 36} y={ly + 78} textAnchor="middle">
            Stufe
          </text>
        )}
        {update && (
          <>
            <Schild x={o.ziel[0]} y={o.ziel[1]} w={100} text={`Ziel = ${num(v[5])}`} />
            <Schild x={o.rate[0]} y={o.rate[1]} w={136} text={`Lernrate = ${num(v[6])}`} />
          </>
        )}
        <text className="ki-formel" x={o.formel[0]} y={o.formel[1]} textAnchor="middle">
          s = w1 · x1 + w2 · x2 + b
        </text>
      </svg>
    </div>
  );
}

/** Kleine Ausgabe für das Training: Die Knöpfe drehen mit der zuletzt gezeigten Geraden mit. */
export function Reglerleiste({ line }: { line: KiState["line"] }) {
  const range = Math.max(5, ...(line ?? []).map(Math.abs));
  return (
    <div
      className="ki-regler"
      role="img"
      aria-label={line ? `Gewichte der Geraden: w1 = ${fmt(line[0])}, w2 = ${fmt(line[1])}, b = ${fmt(line[2])}` : "Drehknöpfe für w1, w2 und b"}
    >
      {["w1", "w2", "b"].map((name, i) => (
        <div key={name}>
          <svg viewBox="-29 -28 58 50" aria-hidden="true" focusable="false">
            <Verlauf />
            <Knopf x={0} y={0} r={16} value={line?.[i]} range={range} />
          </svg>
          <span>{line ? `${name} = ${zahl(line[i])}` : name}</span>
        </div>
      ))}
    </div>
  );
}
