// Zufallsgeräte (nur Anzeige): Urne/Dose mit Kugeln, Würfel, Münze, Kartenstapel, Ergebnisraster und Plätze.
// Je Gerät ein kleines SVG; mehrere stehen nebeneinander und brechen um. Die Kugeln liegen gemischt (festes Muster aus den Daten,
// ohne Zufall – Server und Browser zeichnen gleich), damit die Anteile nicht an der Anordnung hängen.
import type { ChanceContent, ChanceDevice, PartColor } from "../../content/types";
import { COLOR_DE, PART_ORDER } from "./diagrams";
import { textWidth } from "./geometry";

type Device = ChanceDevice;
type Urn = Extract<Device, { k: "urn" }>;

const ORDER: PartColor[] = PART_ORDER;

/** Zufallszahlen aus einem Text (mulberry32): immer gleiche Folge für gleiche Daten */
function seeded(text: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Urne / Dose

const URN_W = 170, URN_H = 190;
/** Innenraum, in dem die Kugeln liegen (x von … bis …, Boden y) */
const POT = { x0: 40, x1: 130, floor: 172, top: 78 };

interface Ball { x: number; y: number; r: number }

/** Kugelpackung von unten nach oben (versetzte Reihen); Radius so groß, dass n Kugeln in den Innenraum passen */
function packBalls(n: number): Ball[] {
  const width = POT.x1 - POT.x0, height = POT.floor - POT.top;
  // wenige Kugeln (bis 3) größer, sonst wirken sie in der hohen Urne winzig und die Beschriftung ist am Handy kaum lesbar
  let r = n <= 3 ? 20 : 15;
  const rowsFit = (rr: number) => Math.floor((height - rr * 2) / (rr * 1.74)) + 1;
  const perRow = (rr: number) => Math.max(1, Math.floor(width / (rr * 2)));
  // versetzte Reihen fassen eine Kugel weniger, wenn am Rand kein Platz für den halben Versatz ist
  const capacity = (rr: number) => {
    const per = perRow(rr), rows = rowsFit(rr), short = (width - per * rr * 2) / 2 < rr ? 1 : 0;
    return Math.ceil(rows / 2) * per + Math.floor(rows / 2) * Math.max(1, per - short);
  };
  while (r > 3.5 && capacity(r) < n) r -= 0.5;
  const per = perRow(r);
  const margin = (width - per * r * 2) / 2;
  const out: Ball[] = [];
  for (let row = 0; out.length < n && row < 500; row++) {
    const odd = row % 2 === 1;
    const count = odd && margin < r ? per - 1 : per;
    const start = POT.x0 + margin + r + (odd ? r : 0);
    for (let k = 0; k < count && out.length < n; k++) out.push({ x: start + k * r * 2, y: POT.floor - r - row * r * 1.74, r });
  }
  return out;
}

function UrnView({ device }: { device: Urn }) {
  const balls = device.balls.filter((b) => b.n > 0);
  // Farbfolge: nach Farbe geordnet oder gemischt
  const seq: { color: PartColor; label?: string }[] = balls.flatMap((b) => Array.from({ length: b.n }, () => ({ color: b.color, label: b.label })));
  if (!device.sorted) {
    const rnd = seeded(JSON.stringify(device.balls));
    for (let i = seq.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [seq[i], seq[j]] = [seq[j], seq[i]]; }
  }
  const pos = packBalls(seq.length);
  const total = seq.length;
  const box = device.vessel === "box";
  const top = box ? 54 : 0;
  const vessel = box
    ? "M 22 62 L 26 176 Q 26 182 32 182 H 138 Q 144 182 144 176 L 148 62"
    : "M 52 26 Q 50 44 38 56 Q 22 72 24 120 Q 26 172 40 178 Q 46 182 54 182 H 116 Q 124 182 130 178 Q 144 172 146 120 Q 148 72 132 56 Q 120 44 118 26";
  const rim = box ? <path className="ch-vessel" d="M 14 62 H 156" /> : <path className="ch-vessel" d="M 44 26 H 126" />;
  const description = `${box ? "Dose" : "Urne"} mit ${total} Kugeln: ${balls.map((b) => `${b.n} ${COLOR_DE[b.color]}${b.label ? ` (${b.label})` : ""}`).join(", ")}`;
  return (
    <>
      {/* Dose: oben leer (Rand bei y = 62) – abschneiden, sonst steht über der Dose ein großer Freiraum */}
      <svg className="ct-svg ch-svg" viewBox={`0 ${top} ${URN_W} ${URN_H - top}`} style={{ width: URN_W, maxWidth: "100%" }} role="img" aria-label={description}>
        <path className="ch-vessel-fill" d={vessel} />
        {pos.map((p, i) => {
          const b = seq[i];
          return (
            <g key={i}>
              <circle className={"ch-ball pc-" + b.color} cx={p.x} cy={p.y} r={p.r - 0.8} />
              <circle className="ch-shine" cx={p.x - p.r * 0.3} cy={p.y - p.r * 0.32} r={p.r * 0.22} />
              {b.label && p.r >= 8 && <text className="ch-ball-label" x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize={Math.min(15, p.r * 1.1)}>{b.label}</text>}
            </g>
          );
        })}
        <path className="ch-vessel" d={vessel} />
        {rim}
      </svg>
      {device.counts && (
        <ul className="dg-legend ch-legend">
          {balls.map((b, i) => <li key={i}><span className={"dg-swatch pc-" + b.color} aria-hidden="true" /><span>{b.n} {COLOR_DE[b.color]}{b.label ? ` (${b.label})` : ""}</span></li>)}
        </ul>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Würfel

/** Augen eines Würfels: Lage in einem 3 × 3-Feld */
const PIPS: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
};

function DieView({ device }: { device: Extract<Device, { k: "die" }> }) {
  const sides = device.sides ?? 6;
  const value = device.value;
  const color = device.color ?? "white";
  const tetra = sides === 4;
  const pips = sides === 6 && value !== undefined ? PIPS[value] ?? [] : null;
  const label = value === undefined ? "Würfel" : `Würfel zeigt ${value}`;
  return (
    <svg className="ct-svg ch-svg" viewBox="0 0 84 90" style={{ width: 84, maxWidth: "100%" }} role="img" aria-label={sides === 6 ? label : `${sides}-seitiger ${label}`}>
      {tetra
        ? <path className={"ch-die pc-" + color} d="M 42 8 L 78 74 H 6 Z" strokeLinejoin="round" />
        : <rect className={"ch-die pc-" + color} x={8} y={8} width={68} height={68} rx={12} />}
      {pips
        ? pips.map(([cx, cy], i) => <circle key={i} className="ch-pip" cx={22 + cx * 20} cy={22 + cy * 20} r={6} />)
        : <text className="ch-die-num" x={42} y={tetra ? 56 : 43} textAnchor="middle" dominantBaseline="central">{value === undefined ? "?" : value}</text>}
      {sides !== 6 && !tetra && <text className="ch-die-sides" x={72} y={86} textAnchor="end">W{sides}</text>}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Münze

function Coin({ x, side }: { x: number; side: "W" | "Z" }) {
  return (
    <g>
      <circle className="ch-coin" cx={x} cy={44} r={34} />
      <circle className="ch-coin-ring" cx={x} cy={44} r={27} />
      {side === "W"
        ? <path className="ch-coin-sign" d={`M ${x - 11} ${31} H ${x + 11} V ${46} Q ${x + 11} ${58} ${x} ${62} Q ${x - 11} ${58} ${x - 11} ${46} Z`} />
        : <text className="ch-coin-num" x={x} y={45} textAnchor="middle" dominantBaseline="central">1</text>}
    </g>
  );
}

function CoinView({ device }: { device: Extract<Device, { k: "coin" }> }) {
  const both = device.side === undefined;
  const w = both ? 168 : 84;
  return (
    <svg className="ct-svg ch-svg" viewBox={`0 0 ${w} 96`} style={{ width: w, maxWidth: "100%" }} role="img" aria-label={both ? "Münze: Wappen und Zahl" : `Münze zeigt ${device.side === "W" ? "Wappen" : "Zahl"}`}>
      {both ? <><Coin x={44} side="W" /><Coin x={124} side="Z" /></> : <Coin x={42} side={device.side!} />}
      {both && <><text className="svg-muted" x={44} y={94} textAnchor="middle">Wappen</text><text className="svg-muted" x={124} y={94} textAnchor="middle">Zahl</text></>}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Karten

const RED_SUITS = /[♥♦]/;

function CardsView({ device }: { device: Extract<Device, { k: "cards" }> }) {
  const pile = device.pile ?? 0;
  const faces = device.faces ?? [];
  const CW = 50, CH = 72;
  const pileW = pile > 0 ? CW + 12 : 0;
  const w = pileW + faces.length * (CW + 8) + 4;
  return (
    <svg className="ct-svg ch-svg" viewBox={`0 0 ${w} ${CH + 14}`} style={{ width: w, maxWidth: "100%" }} role="img"
      aria-label={`Karten${pile ? `: verdeckter Stapel mit ${pile}` : ""}${faces.length ? `, aufgedeckt ${faces.join(", ")}` : ""}`}>
      {pile > 0 && Array.from({ length: Math.min(4, pile) }, (_, i) => {
        const shown = Math.min(4, pile), k = shown - 1 - i;
        return (
          <g key={i}>
            <rect className="ch-card back" x={2 + k * 3} y={8 - k * 3} width={CW} height={CH} rx={6} />
            {i === shown - 1 && <path className="ch-card-back-pattern" d={`M ${2 + 8} ${8 + 10} L ${2 + CW - 8} ${8 + CH - 10} M ${2 + CW - 8} ${8 + 10} L ${2 + 8} ${8 + CH - 10}`} />}
          </g>
        );
      })}
      {faces.map((face, i) => {
        const x = pileW + 2 + i * (CW + 8);
        const red = RED_SUITS.test(face);
        return (
          <g key={i} className={red ? "ch-card-red" : undefined}>
            <rect className="ch-card" x={x} y={8} width={CW} height={CH} rx={6} />
            <text className="ch-card-face" x={x + CW / 2} y={8 + CH / 2} textAnchor="middle" dominantBaseline="central">{face}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Ergebnisraster

const num = (text: string): number => Number(text.replace("−", "-").replace(",", "."));

function OutcomesView({ device }: { device: Extract<Device, { k: "outcomes" }> }) {
  const { rows, cols } = device;
  const cell = device.cells ?? "none";
  const val = (r: number, c: number): number | null => {
    const a = num(rows[r]), b = num(cols[c]);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    return device.tint === "min" || cell === "min" ? Math.min(a, b) : device.tint === "max" || cell === "max" ? Math.max(a, b) : device.tint === "diff" || cell === "diff" ? Math.abs(a - b) : a + b;
  };
  // alle vorkommenden Werte (für Farbe und Legende)
  const values = device.tint && device.tint !== "same" && !device.colors
    ? [...new Set(rows.flatMap((_, i) => cols.map((__, j) => val(i, j))).filter((x): x is number => x !== null))].sort((x, y) => x - y)
    : [];
  const colorOfValue = (v: number): PartColor => ORDER[values.indexOf(v) % ORDER.length];
  const tintOf = (r: number, c: number): PartColor | null => {
    if (device.colors) return device.colors[r]?.[c] ?? null;
    if (!device.tint) return null;
    if (device.tint === "same") return rows[r] === cols[c] ? "green" : null;
    const v = val(r, c);
    return v === null ? null : colorOfValue(v);
  };
  const text = (r: number, c: number): string => {
    if (cell === "pairs") return `${rows[r]}|${cols[c]}`;
    if (cell === "none") return "";
    const v = val(r, c);
    return v === null ? "" : String(v).replace("-", "−");
  };
  const cw = cell === "pairs" ? 54 : 44, ch = 42;
  const head = Math.max(36, ...rows.map((s) => textWidth(s, 17) + 16));
  const top = (device.colName ? 24 : 0) + ch;
  const left = (device.rowName ? 24 : 0) + head;
  const W = left + cols.length * cw + 4, H = top + rows.length * ch + 4;
  // Legende: welche Farbe zu welchem Wert gehört – nur wenn die Felder die Werte nicht selbst zeigen
  const legend = values.length > 0 && (cell === "pairs" || cell === "none");
  const tintName = { min: "kleinere Zahl", max: "größere Zahl", sum: "Summe", diff: "Unterschied" } as Record<string, string>;
  return (
    <>
      <svg className="ct-svg ch-svg" viewBox={`0 0 ${W} ${H}`} style={{ width: W, maxWidth: "100%" }} role="img"
        aria-label={`Ergebnisraster: ${rows.length} Zeilen (${device.rowName ?? rows.join(", ")}) mal ${cols.length} Spalten (${device.colName ?? cols.join(", ")})`}>
        {device.colName && <text className="svg-muted ch-grid-name" x={left + (cols.length * cw) / 2} y={15} textAnchor="middle">{device.colName}</text>}
        {device.rowName && <text className="svg-muted ch-grid-name" x={13} y={top + (rows.length * ch) / 2} textAnchor="middle" dominantBaseline="central" transform={`rotate(-90 13 ${top + (rows.length * ch) / 2})`}>{device.rowName}</text>}
        {cols.map((label, c) => <text key={"c" + c} className="ch-grid-head" x={left + c * cw + cw / 2} y={top - ch / 2} textAnchor="middle" dominantBaseline="central">{label}</text>)}
        {rows.map((label, r) => <text key={"r" + r} className="ch-grid-head" x={left - head / 2} y={top + r * ch + ch / 2} textAnchor="middle" dominantBaseline="central">{label}</text>)}
        {rows.map((_, r) => cols.map((__, c) => {
          const color = tintOf(r, c);
          return (
            <g key={r + "-" + c}>
              <rect className={"ch-cell " + (color ? "pc-" + color : "plain")} x={left + c * cw} y={top + r * ch} width={cw} height={ch} />
              {text(r, c) && <text className={"ch-cell-text" + (color ? " on-color" : "")} x={left + c * cw + cw / 2} y={top + r * ch + ch / 2} textAnchor="middle" dominantBaseline="central">{text(r, c)}</text>}
            </g>
          );
        }))}
      </svg>
      {legend && (
        <ul className="dg-legend ch-legend" aria-label={`Farben: ${tintName[device.tint!] ?? "Wert"}`}>
          {values.map((v) => <li key={v}><span className={"dg-swatch pc-" + colorOfValue(v)} aria-hidden="true" /><span>{tintName[device.tint!] ?? "Wert"} {String(v).replace("-", "−")}</span></li>)}
        </ul>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Plätze

function SlotsView({ device }: { device: Extract<Device, { k: "slots" }> }) {
  const n = device.n;
  const seats = !!device.seats;
  const sw = n > 14 ? 28 : 40, sh = n > 14 ? 38 : 48;
  const top = device.numbered ? 18 : 4;
  const W = n * sw + 4, H = top + sh + 6;
  const marks = new Map((device.marks ?? []).map((m) => [m.at, m]));
  return (
    <svg className="ct-svg ch-svg" viewBox={`0 0 ${W} ${H}`} style={{ width: W, maxWidth: "100%" }} role="img"
      aria-label={`Reihe mit ${n} ${seats ? "Stühlen" : "Plätzen"}${device.marks?.length ? `, besetzt: ${device.marks.map((m) => m.at).join(", ")}` : ""}`}>
      {Array.from({ length: n }, (_, i) => {
        const mark = marks.get(i + 1);
        const x = 2 + i * sw;
        // Stuhl: Lehne, Sitzfläche, zwei Beine; die Markierung (Person) sitzt vor der Lehne
        const cy = seats ? top + sh * 0.38 : top + sh / 2;
        const r = seats ? Math.min(sw * 0.3, sh * 0.28) : Math.min(sw, sh) / 2 - 6;
        return (
          <g key={i}>
            {seats ? (
              <>
                <rect className="ch-slot" x={x + 5} y={top} width={sw - 10} height={sh * 0.6} rx={5} />
                <rect className="ch-slot" x={x + 2} y={top + sh * 0.6} width={sw - 4} height={sh * 0.16} rx={3} />
                <line className="ch-seat-leg" x1={x + 6} x2={x + 6} y1={top + sh * 0.76} y2={top + sh} />
                <line className="ch-seat-leg" x1={x + sw - 6} x2={x + sw - 6} y1={top + sh * 0.76} y2={top + sh} />
              </>
            ) : <rect className="ch-slot" x={x + 1} y={top} width={sw - 2} height={sh} rx={5} />}
            {device.numbered && <text className="svg-muted ch-slot-num" x={x + sw / 2} y={11} textAnchor="middle">{i + 1}</text>}
            {mark && <circle className={"ch-slot-mark pc-" + (mark.color ?? "cat1")} cx={x + sw / 2} cy={cy} r={r} />}
            {mark?.text && <text className="ch-slot-text" x={x + sw / 2} y={cy} textAnchor="middle" dominantBaseline="central">{mark.text}</text>}
          </g>
        );
      })}
    </svg>
  );
}

// ---------------------------------------------------------------------------

function DeviceBody({ device }: { device: Device }) {
  switch (device.k) {
    case "urn": return <UrnView device={device} />;
    case "die": return <DieView device={device} />;
    case "coin": return <CoinView device={device} />;
    case "cards": return <CardsView device={device} />;
    case "outcomes": return <OutcomesView device={device} />;
    case "slots": return <SlotsView device={device} />;
    default: return null;
  }
}

export function ChanceView({ node }: { node: ChanceContent }) {
  return (
    <div className="ct-chance" role="group" aria-label="Zufallsgeräte">
      {node.devices.map((device, i) => (
        <figure key={i} className={"ch-dev " + device.k}>
          <DeviceBody device={device} />
          {device.name && <figcaption>{device.name}</figcaption>}
        </figure>
      ))}
    </div>
  );
}
