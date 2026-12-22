// Anteilmodell (Anzeige, ohne Lücken): Balken, Strecke, Kreis, Rechteck/Raster; Klammern, Maßzahlen, Teilen-Situation.
// Reines SVG, Breite wird gemessen (Schrift bleibt groß). Was nicht angegeben ist, wird nicht gezeichnet.
import { cloneElement, useId, type ReactElement, type ReactNode, type SVGProps } from "react";
import { isCellGrid, shareText, wholeTotal } from "../../content/share";
import { type Content, type PartColor, type ShareBrace, type ShareSeg, type ShareWhole } from "../../content/types";
import { textWidth, useWidth } from "./geometry";
import { clockPoint, sectorPath } from "./diagrams";

type ShareNode = Extract<Content, { t: "share" }>;

/** ohne Angabe: Kategorienfarben, zuerst Hellblau (gefärbter Anteil), dann Orange … – kein Grün/Rot (= richtig/falsch) */
const ORDER: PartColor[] = ["cat2", "cat1", "cat5", "cat4", "cat3", "cat6"];
const PAD = 10;
const BRACE_H = 34;
/** Vergrößerung eines Bruchs an einer Klammer */
const BRACE_FRAC = 1.2;
/** lasagne.webp: Rand der Auflaufform um die Füllung, in Anteilen der Füllung (das Raster liegt genau auf der Füllung) */
const DISH = { l: 0.076, t: 0.0886, r: 0.0803, b: 0.0728 };

const segColor = (seg: ShareSeg, index: number): PartColor => seg.color ?? ORDER[index % ORDER.length];
/** Bruch mit optionalem Ganzen davor und Einheit dahinter: "3/4", "1 1/8 m", "1/2 km" */
const FRACTION = /^(?:(\d+) )?(\d+)\/(\d+)(?: (\S.*))?$/;

/** Breiten der Teile eines Bruch-Texts: Ganzes, Bruch, Einheit */
function fracParts(text: string) {
  const m = FRACTION.exec(text);
  if (!m) return null;
  const wholeW = m[1] ? textWidth(m[1], 15) + 3 : 0;
  const fracW = Math.max(m[2].length, m[3].length) * 9 + 8;
  const unitW = m[4] ? textWidth(m[4], 15) + 4 : 0;
  return { whole: m[1], num: m[2], den: m[3], unit: m[4], wholeW, fracW, unitW, w: wholeW + fracW + unitW };
}

/** Text im Bild; "3/4" (auch "1 1/8 m") wird als Bruch übereinander gesetzt. y = Mitte der Zeile */
function Label({ x, y, text, className, anchor = "middle" }: { x: number; y: number; text: string; className: string; anchor?: "start" | "middle" | "end" }) {
  const f = fracParts(text);
  if (f) {
    const left = anchor === "middle" ? x - f.w / 2 : anchor === "start" ? x : x - f.w;
    const fl = left + f.wholeW;
    const cx = fl + f.fracW / 2;
    return (
      <g className={className}>
        {f.whole && <text x={left} y={y} textAnchor="start" dominantBaseline="central">{f.whole}</text>}
        <text x={cx} y={y - 3} textAnchor="middle">{f.num}</text>
        <line className="sh-frac" x1={fl + 1} x2={fl + f.fracW - 1} y1={y} y2={y} />
        <text x={cx} y={y + 13} textAnchor="middle">{f.den}</text>
        {f.unit && <text x={fl + f.fracW + 4} y={y} textAnchor="start" dominantBaseline="central">{f.unit}</text>}
      </g>
    );
  }
  return <text className={className} x={x} y={y} textAnchor={anchor} dominantBaseline="central">{text}</text>;
}
const isFrac = (text: string) => FRACTION.test(text);
const labelWidth = (text: string) => fracParts(text)?.w ?? textWidth(text, 15);
/** Mitte so schieben, dass der Text nicht über den Rand ragt */
const keepIn = (x: number, text: string, W: number) => Math.min(Math.max(x, PAD + labelWidth(text) / 2), W - PAD - labelWidth(text) / 2);

/** Klammer über (top) oder unter (bottom) dem Stück x1…x2; y = Kante des Ganzen. Beschriftung außen */
function Brace({ x1, x2, y, side, label }: { x1: number; x2: number; y: number; side: "top" | "bottom"; label: string }) {
  const s = side === "top" ? -1 : 1;
  const m = (x1 + x2) / 2;
  const a = y + s * 5; // Linie
  const b = a + s * 6;
  const tip = b + s * 6;
  const d = x2 - x1 < 30
    ? `M ${x1} ${a} V ${b} H ${x2} V ${a}`
    : `M ${x1} ${a} q 0 ${s * 6} 6 ${s * 6} H ${m - 6} q 6 0 6 ${s * 6} q 0 ${-s * 6} 6 ${-s * 6} H ${x2 - 6} q 6 0 6 ${-s * 6}`;
  return (
    <g>
      <path className="sh-brace" d={d} />
      {label && !isFrac(label) && <Label x={m} y={tip + s * 12} text={label} className="sh-brace-label" />}
      {/* Bruch an der Klammer etwas größer (gestapelt wirkt er sonst kleiner als die übrigen Beschriftungen) */}
      {label && isFrac(label) && (() => { const ly = tip + s * (side === "top" ? 23 : 29); return <g transform={`translate(${m} ${ly}) scale(${BRACE_FRAC}) translate(${-m} ${-ly})`}><Label x={m} y={ly} text={label} className="sh-brace-label" /></g>; })()}
    </g>
  );
}

/**
 * Farbe eines Teils auf einem Bild (Pizza, Beet): Bild bleibt erkennbar, nimmt aber deutlich die Teilfarbe an
 * (Farbton per Mischmodus „color“, dazu eine leichte deckende Schicht – sonst wirken helle Farben grau).
 */
function tintOnLook(key: string, color: PartColor, shape: ReactElement<SVGProps<SVGElement>>): ReactNode[] {
  return [
    cloneElement(shape, { key: key + "t", className: "pc-" + color + " sh-tint" }),
    cloneElement(shape, { key: key + "w", className: "pc-" + color + " sh-wash" }),
  ];
}

/** Person als Strichmännchen-Symbol: Kopf + Körper; Name darunter */
function Person({ x, y, name, color }: { x: number; y: number; name: string; color?: PartColor }) {
  return (
    <g className={color ? "pc-" + color + " sh-person-c" : undefined}>
      <circle className="sh-person" cx={x} cy={y + 8} r={8} />
      <path className="sh-person" d={`M ${x - 14} ${y + 36} q 0 -15 14 -15 q 14 0 14 15 z`} />
      <text className="sh-person-name" x={x} y={y + 52} textAnchor="middle" dominantBaseline="central">{name}</text>
    </g>
  );
}

/** Legende (Farbe + Name) für Kreis und Raster: dort passen Namen nicht unter die Teile (Bänder sind am Raster beschriftet) */
function legendOf(wholes: readonly ShareWhole[]): { color: PartColor; label: string; look?: string }[] {
  const out: { color: PartColor; label: string; look?: string }[] = [];
  for (const whole of wholes) {
    (whole.segs ?? []).forEach((seg, i) => {
      if (seg.label && !out.some((o) => o.label === seg.label)) out.push({ color: segColor(seg, i), label: seg.label, look: whole.look && !seg.open ? whole.look : undefined });
    });
  }
  return out;
}

/** Legendenfeld: auf einem Bild (Pizza, Melone) dieselbe Mischung wie im Bild (Bildausschnitt + Farbton + Schicht), sonst Vollfarbe */
function Swatch({ color, look }: { color: PartColor; look?: string }) {
  if (!look) return <span className={"dg-swatch pc-" + color} aria-hidden="true" />;
  return (
    <svg className="dg-swatch on-look" viewBox="0 0 20 20" aria-hidden="true">
      <image href={`/anteil/${look}.webp`} x={-26} y={-34} width={80} height={80} preserveAspectRatio="xMidYMid slice" />
      <rect className={"pc-" + color + " sh-tint"} width={20} height={20} />
      <rect className={"pc-" + color + " sh-wash"} width={20} height={20} />
    </svg>
  );
}

/** Stellen für Text in einem Abschnitt (from…to in Einheiten): unitText in jedem Teil; Text, dessen Mitte genau auf einer
 *  Teilungslinie läge (Abschnitt aus gerade vielen Teilen), rückt in die Mitte des Teils davor – sonst läuft die Linie durch die Schrift */
function textSpots(seg: ShareSeg, from: number, unit: number | null, fits: (a: number, b: number, text: string) => boolean): { a: number; b: number; text: string }[] {
  if (seg.unitText && unit) {
    const out: { a: number; b: number; text: string }[] = [];
    for (let u = from; u + unit <= from + seg.n + 1e-9; u += unit) out.push({ a: u, b: u + unit, text: seg.unitText });
    return out;
  }
  if (!seg.text) return [];
  const c = from + seg.n / 2;
  if (unit && seg.n > unit + 1e-9 && Math.abs(c / unit - Math.round(c / unit)) < 1e-6 && fits(c - unit, c, seg.text)) return [{ a: c - unit, b: c, text: seg.text }];
  return [{ a: from, b: from + seg.n, text: seg.text }];
}

export function ShareView({ node }: { node: ShareNode }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const uid = useId().replace(/:/g, "");
  const wholes = node.wholes;
  const shape = node.shape;
  const curved = shape === "circle";
  const inner = W - 2 * PAD;
  const parts: ReactNode[] = [];
  let y = PAD;
  let centerX = W / 2;
  // Breite aller Ganzen (für die Teilen-Klammer, wenn mehrere Ganze verteilt werden)
  let spanL = Infinity, spanR = -Infinity, wholeCount = 0;
  // untereinander gestapelte Ganze (Riegel, Rechtecke): rechte Kante und Höhe aller – für die senkrechte Teilen-Klammer
  let stackR = -Infinity, stackTop = Infinity, stackBottom = -Infinity;

  if (!curved) {
    // Spalte links für die Namen der Ganzen
    const names = wholes.map((whole) => whole.label).filter((label): label is string => !!label);
    const nameW = names.length ? Math.min(Math.max(...names.map((label) => (isFrac(label) ? labelWidth(label) : textWidth(label, 16)))) + 14, W * 0.3) : 0;
    const left0 = PAD + nameW;
    const fullW = W - left0 - PAD;
    const maxTotal = Math.max(...wholes.map((whole) => wholeTotal(shape, whole)));
    wholes.forEach((whole, w) => {
      const total = wholeTotal(shape, whole);
      const grid = isCellGrid(shape, whole);
      const segs = whole.segs ?? [];
      const braces = whole.braces ?? [];
      const top = braces.filter((brace) => brace.side !== "bottom");
      const bottom = braces.filter((brace) => brace.side === "bottom");
      /** Ebene einer Klammer: eine tiefer als jede frühere, mit der sie sich überschneidet */
      const levelOf = (list: ShareBrace[], brace: ShareBrace): number => {
        const i = list.indexOf(brace), a = brace.from ?? 0, b = brace.to ?? total;
        return list.slice(0, i).reduce((lv, other) => ((other.from ?? 0) < b - 1e-9 && a < (other.to ?? total) - 1e-9 ? Math.max(lv, levelOf(list, other) + 1) : lv), 0);
      };
      const levels = (list: ShareBrace[]) => (list.length ? Math.max(...list.map((brace) => levelOf(list, brace))) + 1 : 0);
      let barW = node.common ? (fullW * total) / maxTotal : fullW;
      // Teilen-Situation mit Balken (Riegel, Baguette): schmaler, damit Ganze und Personen zusammen auf einen Blick passen
      if (shape === "bar" && !node.common && node.recipients?.length) barW = Math.min(barW, 300);
      let height: number;
      let cell = 0;
      if (grid) {
        // Lasagne: Auflaufform ragt rundum über das Raster hinaus (Platz lassen)
        cell = Math.min(80, Math.floor(Math.min(fullW * (whole.look === "lasagne" ? 0.84 : 1), 420) / whole.cols!), Math.floor(320 / whole.rows!));
        barW = cell * whole.cols!;
        height = cell * whole.rows!;
      } else if (shape === "line") height = 44;
      else if (shape === "rect") { barW = Math.min(barW, 420); height = Math.round(whole.look === "beet" ? barW * 0.26 : Math.min(150, Math.max(90, barW * 0.34))); } // Beet-Bild: 800 × 207
      else height = 46;
      // schmaler als der Platz (Raster, Rechteck) und ohne Namen-Spalte: mittig, damit Legende und Bild zusammenstehen
      const x0 = !names.length && !node.common && barW < fullW - 1 ? (W - barW) / 2 : left0;
      const X = (u: number) => x0 + (u / total) * barW;
      const colBands = (whole.bands ?? []).filter((band) => band.dir === "col" && band.label);
      const fracBand = colBands.some((band) => isFrac(band.label!));
      const bandTop = colBands.length ? (fracBand ? 40 : 26) : 0;
      const nameBelow = !grid && segs.some((seg) => seg.label);
      const marks = whole.marks ?? [];
      let nameRows = 1;
      const dish = grid && whole.look === "lasagne" ? DISH : null;
      const top0 = y + levels(top) * BRACE_H + (top.some((brace) => isFrac(brace.label)) ? 18 : 0) + bandTop + (dish ? Math.ceil(dish.t * cell * whole.rows!) : 0);
      const mid = top0 + height / 2;
      const bottom0 = top0 + height;
      const items: ReactNode[] = [];

      if (whole.label) items.push(<Label key="wl" className="sh-whole-label" x={x0 - 12} y={mid} anchor="end" text={whole.label} />);
      if (colBands.length) for (const [k, band] of colBands.entries()) {
        items.push(<Label key={"cb" + k} x={x0 + (band.from ?? 0) * cell + (band.n * cell) / 2} y={top0 - (fracBand ? 24 : 14)} text={band.label!} className="sh-name" />);
      }

      if (grid) {
        // Raster: Abschnitte füllen Kästchen zeilenweise, Spalten/Zeilen-Bänder legen sich darüber
        const cells: ReactNode[] = [];
        let index = 0;
        const whole1 = whole.look === "lasagne"; // ein Bild unter dem ganzen Raster
        segs.forEach((seg, i) => {
          for (let k = 0; k < Math.round(seg.n); k++, index++) {
            const cx = x0 + (index % whole.cols!) * cell, cy = top0 + Math.floor(index / whole.cols!) * cell;
            if (whole1 && !seg.open) cells.push(...tintOnLook(`c${i}-${k}`, segColor(seg, i), <rect x={cx} y={cy} width={cell} height={cell} />));
            else cells.push(<rect key={`c${i}-${k}`} className={seg.open ? "sh-open" : "pc-" + segColor(seg, i)} x={cx} y={cy} width={cell} height={cell} />);
          }
        });
        // Schokolade: ein Stück je Kästchen, Abschnitte halbdurchsichtig darüber
        const pieces: ReactNode[] = [];
        if (whole.look === "schoko") for (let i = 0; i < whole.cols! * whole.rows!; i++) {
          pieces.push(<image key={"lk" + i} href="/anteil/schoko.webp" x={x0 + (i % whole.cols!) * cell} y={top0 + Math.floor(i / whole.cols!) * cell} width={cell} height={cell} preserveAspectRatio="xMidYMid slice" />);
        }
        if (dish) pieces.push(<image key="lk" href="/anteil/lasagne.webp" x={x0 - dish.l * barW} y={top0 - dish.t * height} width={barW * (1 + dish.l + dish.r)} height={height * (1 + dish.t + dish.b)} preserveAspectRatio="none" />);
        if (!dish) items.push(<rect key="bg" className="sh-bg" x={x0} y={top0} width={barW} height={height} />);
        items.push(...pieces, ...(whole.look === "schoko" ? cells.map((c) => <g key={(c as { key: string }).key} className="sh-on-look">{c}</g>) : cells));
        (whole.bands ?? []).forEach((band, k) => {
          const c = "pc-" + (band.color ?? ORDER[(k + 2) % ORDER.length]);
          items.push(band.dir === "col"
            ? <rect key={"b" + k} className={"sh-band " + c} x={x0 + (band.from ?? 0) * cell} y={top0} width={band.n * cell} height={height} />
            : <rect key={"b" + k} className={"sh-band " + c} x={x0} y={top0 + (band.from ?? 0) * cell} width={barW} height={band.n * cell} />);
        });
        const onDish = dish ? " sh-on-dish" : "";
        if (whole.hide !== "cols") for (let i = 1; i < whole.cols!; i++) items.push(<line key={"gx" + i} className={"sh-div" + onDish} x1={x0 + i * cell} x2={x0 + i * cell} y1={top0} y2={bottom0} />);
        if (whole.hide !== "rows") for (let i = 1; i < whole.rows!; i++) items.push(<line key={"gy" + i} className={"sh-div" + onDish} x1={x0} x2={x0 + barW} y1={top0 + i * cell} y2={top0 + i * cell} />);
        items.push(<rect key="rim" className={"sh-rim" + onDish} x={x0} y={top0} width={barW} height={height} />);
        (whole.bands ?? []).filter((band) => band.dir === "row" && band.label).forEach((band, k) => {
          items.push(<Label key={"rb" + k} x={x0 + barW + 10} y={top0 + (band.from ?? 0) * cell + (band.n * cell) / 2} text={band.label!} className="sh-name" anchor="start" />);
        });
      } else {
        const bh = shape === "line" ? 20 : height;
        const by = shape === "line" ? mid - bh / 2 : top0;
        items.push(<rect key="bg" className="sh-bg" x={x0} y={by} width={barW} height={bh} />);
        if (whole.look === "beet") items.push(<image key="look" href="/anteil/beet.webp" x={x0} y={by} width={barW} height={bh} preserveAspectRatio="xMidYMid slice" />);
        let at = 0;
        segs.forEach((seg, i) => {
          const x1 = X(at), x2 = X(at + seg.n);
          if (whole.look && !seg.open) items.push(...tintOnLook("s" + i, segColor(seg, i), <rect x={x1} y={by} width={Math.max(0, x2 - x1)} height={bh} />));
          else items.push(<rect key={"s" + i} className={seg.open ? "sh-open" : "pc-" + segColor(seg, i)} x={x1} y={by} width={Math.max(0, x2 - x1)} height={bh} />);
          at += seg.n;
        });
        // Schilder (Text auf Bild oder über einer Teilungslinie) vorab: die Teilungslinie setzt um das Schild herum aus
        const chipOf = (text: string, x1: number, x2: number) => {
          if (!text || !(x2 - x1 > labelWidth(text) + 10) || (isFrac(text) && bh < 34)) return null;
          const tw = labelWidth(text) + 10, cxl = (x1 + x2) / 2;
          const crossed = !!whole.look || (!!whole.parts && Array.from({ length: whole.parts - 1 }, (_, k) => X(((k + 1) * total) / whole.parts!)).some((px) => Math.abs(px - cxl) < tw / 2 + 2));
          const th = Math.min(bh - 6, isFrac(text) ? 38 : 24);
          return { tw, cxl, crossed, th, ty: by + bh / 2 - th / 2 + (isFrac(text) ? 2 : 0), text };
        };
        const unit = whole.parts ? total / whole.parts : null;
        const fitsBar = (a: number, b: number, text: string) => X(b) - X(a) > labelWidth(text) + 10;
        const segChips = (seg: ShareSeg, from: number) => textSpots(seg, from, unit, fitsBar).map((t) => chipOf(t.text, X(t.a), X(t.b))).filter((c) => !!c);
        const chips: { l: number; r: number; t: number; b: number }[] = [];
        segs.reduce((from, seg) => {
          for (const c of segChips(seg, from)) if (c.crossed) chips.push({ l: c.cxl - c.tw / 2 - 4, r: c.cxl + c.tw / 2 + 4, t: c.ty - 5, b: c.ty + c.th + 5 });
          return from + seg.n;
        }, 0);
        if (whole.parts) for (let i = 1; i < whole.parts; i++) {
          const px = X((i * total) / whole.parts);
          const y1 = shape === "line" ? mid - 14 : by, y2 = shape === "line" ? mid + 14 : by + bh;
          const chip = chips.find((c) => px > c.l && px < c.r);
          if (chip) {
            if (chip.t > y1) items.push(<line key={"p" + i} className="sh-div" x1={px} x2={px} y1={y1} y2={chip.t} />);
            if (chip.b < y2) items.push(<line key={"p" + i + "b"} className="sh-div" x1={px} x2={px} y1={chip.b} y2={y2} />);
          } else items.push(<line key={"p" + i} className="sh-div" x1={px} x2={px} y1={y1} y2={y2} />);
        }
        at = 0;
        // Namen unter den Teilen; stoßen zwei zusammen (schmales Teil), rückt der spätere eine Zeile tiefer
        const nameY = bottom0 + (segs.some((seg) => seg.label && isFrac(seg.label)) ? 22 : 18);
        // rechter Rand des letzten Namens je Zeile (bis zu drei Zeilen)
        const lastRight = [-Infinity, -Infinity, -Infinity];
        segs.forEach((seg, i) => {
          const x1 = X(at), x2 = X(at + seg.n);
          const spotChips = segChips(seg, at);
          at += seg.n;
          if (i > 0) items.push(<line key={"sb" + i} className="sh-seg-edge" x1={x1} x2={x1} y1={by} y2={by + bh} />);
          spotChips.forEach((chip, j) => {
            // Bild oder Teilungslinie hinter dem Text: helles Schild mit Rand dahinter (die Linie setzt dort aus, s. o.)
            if (chip.crossed) items.push(<rect key={`sk${i}-${j}b`} className="sh-chip" rx={5} x={chip.cxl - chip.tw / 2} y={chip.ty} width={chip.tw} height={chip.th} />);
            items.push(<Label key={`st${i}-${j}`} x={chip.cxl} y={by + bh / 2} text={chip.text} className={seg.open || chip.crossed ? "sh-text open" : "sh-text"} />);
          });
          if (seg.label) {
            const lx = keepIn((x1 + x2) / 2, seg.label, W), half = labelWidth(seg.label) / 2;
            const free = lastRight.findIndex((right) => lx - half >= right + 10);
            const row = free < 0 ? lastRight.length - 1 : free;
            if (row > 0) { nameRows = Math.max(nameRows, row + 1); items.push(<line key={"sk" + i} className="sh-tick" x1={(x1 + x2) / 2} x2={(x1 + x2) / 2} y1={by + bh + 2} y2={nameY + 22 * row - 12} />); }
            items.push(<Label key={"sl" + i} x={lx} y={nameY + 22 * row} text={seg.label} className="sh-name" />);
            lastRight[row] = lx + half;
          }
        });
        // Rand um ein Foto (Beet): in hell und dunkel dunkel – ein heller Rahmen wirkt im Dunkelmodus wie ein Fremdkörper
        items.push(<rect key="rim" className={"sh-rim" + (whole.look ? " sh-on-dish" : "")} x={x0} y={by} width={barW} height={bh} />);
        if (shape === "line") {
          for (const end of [0, total]) items.push(<line key={"e" + end} className="sh-end" x1={X(end)} x2={X(end)} y1={mid - 15} y2={mid + 15} />);
        }
      }

      let below = bottom0;
      if (marks.length) {
        marks.forEach((mark, k) => {
          items.push(<line key={"mt" + k} className="sh-end" x1={X(mark.at)} x2={X(mark.at)} y1={shape === "line" ? mid + 10 : bottom0} y2={bottom0 + (shape === "line" ? 14 : 8)} />);
          items.push(<Label key={"ml" + k} x={keepIn(X(mark.at), mark.label, W)} y={bottom0 + (isFrac(mark.label) ? 31 : 26)} text={mark.label} className="sh-name" />);
        });
        below = bottom0 + (marks.some((mark) => isFrac(mark.label)) ? 50 : 40);
      } else if (nameBelow) below = bottom0 + (segs.some((seg) => seg.label && isFrac(seg.label)) ? 40 : 34);
      if (nameBelow && marks.length) below = Math.max(below, bottom0 + 40);
      if (nameBelow && nameRows > 1) below += 22 * (nameRows - 1);

      const drawBrace = (brace: ShareBrace, k: number, side: "top" | "bottom") => {
        const from = brace.from ?? 0, to = brace.to ?? total;
        // mehrere Klammern: die weiter außen liegen höher bzw. tiefer (nebeneinander liegende teilen sich eine Ebene)
        const level = levelOf(side === "top" ? top : bottom, brace);
        const edge = side === "top" ? top0 - level * BRACE_H - 0 : below + level * BRACE_H;
        items.push(<Brace key={`${side}${k}`} x1={X(from)} x2={X(to)} y={edge} side={side} label={brace.label} />);
      };
      top.forEach((brace, k) => drawBrace(brace, k, "top"));
      bottom.forEach((brace, k) => drawBrace(brace, k, "bottom"));
      const blockBottom = below + levels(bottom) * BRACE_H + (bottom.length ? 6 : 0) + (bottom.some((brace) => isFrac(brace.label)) ? 24 : 0);
      parts.push(<g key={w}>{items}</g>);
      y = Math.max(blockBottom, bottom0 + 4 + (dish ? Math.ceil(dish.b * height) : 0)) + (w < wholes.length - 1 ? 18 : 6);
      centerX = x0 + barW / 2;
      stackR = Math.max(stackR, x0 + barW); stackTop = Math.min(stackTop, top0); stackBottom = Math.max(stackBottom, bottom0);
      // Teilen eines Rests: die Pfeile beginnen unter dem verteilten Teil (offene Abschnitte, sonst die gefärbten)
      if (!grid && wholes.length === 1 && node.recipients?.length && segs.length) {
        let at = 0;
        const spans = segs.map((seg) => { const s = { seg, a: at, b: at + seg.n }; at += seg.n; return s; });
        const shared = spans.some((s) => s.seg.open) ? spans.filter((s) => s.seg.open) : spans;
        const a = Math.min(...shared.map((s) => s.a)), b = Math.max(...shared.map((s) => s.b));
        if (b - a < total - 1e-9) centerX = X((a + b) / 2);
      }
    });
  } else {
    // Kreise nebeneinander, bei Platzmangel in mehreren Zeilen
    const perRow = Math.min(wholes.length, Math.max(1, Math.floor(inner / 150)));
    const cw = Math.min(220, inner / perRow);
    const r = Math.min(cw / 2 - 12, 92);
    const lines = Math.ceil(wholes.length / perRow);
    for (let line = 0; line < lines; line++) {
      const row = wholes.slice(line * perRow, (line + 1) * perRow);
      const hasName = row.some((whole) => whole.label);
      row.forEach((whole, k) => {
        const total = wholeTotal(shape, whole);
        const cx = W / 2 - (row.length * cw) / 2 + cw * (k + 0.5);
        const cy = y + r + 2;
        spanL = Math.min(spanL, cx - r); spanR = Math.max(spanR, cx + r); wholeCount++;
        const segs = whole.segs ?? [];
        const items: ReactNode[] = [<circle key="bg" className="sh-bg" cx={cx} cy={cy} r={r} />];
        // Bild statt Fläche (z. B. Pizza von oben), auf den Kreis zugeschnitten; Teile liegen halbdurchsichtig darüber
        const clip = `${uid}-c${line}-${k}`;
        // Rest (lookRest): Bild nur in den Abschnitten, z. B. 3/4 Pizza
        const kept = whole.lookRest ? Math.min(total, segs.reduce((sum, seg) => sum + seg.n, 0)) : total;
        if (whole.look) items.push(
          <clipPath key="clip" id={clip}>{kept >= total ? <circle cx={cx} cy={cy} r={r} /> : <path d={sectorPath([cx, cy], r, 0, (kept / total) * 360)} />}</clipPath>,
          <image key="look" href={`/anteil/${whole.look}.webp`} x={cx - r} y={cy - r} width={r * 2} height={r * 2} clipPath={`url(#${clip})`} preserveAspectRatio="xMidYMid slice" />,
        );
        if (whole.look && kept < total) items.push(<path key="rest" className="sh-open" d={sectorPath([cx, cy], r, (kept / total) * 360, 360)} />);
        let at = 0;
        segs.forEach((seg, i) => {
          const from = (at / total) * 360, to = ((at + seg.n) / total) * 360;
          if (!whole.lookRest) {
            const d = sectorPath([cx, cy], r, from, to);
            if (whole.look && !seg.open) items.push(...tintOnLook("s" + i, segColor(seg, i), <path d={d} />));
            else items.push(<path key={"s" + i} className={seg.open ? "sh-open" : "pc-" + segColor(seg, i)} d={d} />);
          }
          at += seg.n;
        });
        if (whole.parts) for (let i = 0; i < whole.parts; i++) {
          if (whole.parts === 1) break;
          const p = clockPoint([cx, cy], r, (i * 360) / whole.parts);
          items.push(<line key={"p" + i} className={"sh-div" + (whole.look ? " on-look" : "")} x1={cx} y1={cy} x2={p[0]} y2={p[1]} />);
        }
        at = 0;
        segs.forEach((seg, i) => {
          const from = (at / total) * 360;
          at += seg.n;
          if (!(segs.length === 1 && seg.n >= total - 1e-9)) {
            const p = clockPoint([cx, cy], r, from);
            items.push(<line key={"sb" + i} className="sh-seg-edge" x1={cx} y1={cy} x2={p[0]} y2={p[1]} />);
          }
          const deg = (u: number) => (u / total) * 360;
          textSpots(seg, at - seg.n, whole.parts ? total / whole.parts : null, (a, b) => deg(b) - deg(a) >= 24).forEach((t, j) => {
            const a = deg(t.a), b = deg(t.b);
            if (b - a < 24) return;
            const p = clockPoint([cx, cy], r * (b - a > 200 ? 0.45 : 0.62), (a + b) / 2);
            // Teilungslinie oder Bild hinter dem Text: helles Schild mit Rand (sieht nicht wie ein abgeschnittener Strich aus)
            const chip = !!(whole.parts || whole.look);
            if (chip) { const tw = labelWidth(t.text) + 10, th = isFrac(t.text) ? 38 : 24; items.push(<rect key={`st${i}-${j}b`} className="sh-chip" x={p[0] - tw / 2} y={p[1] - th / 2 + (isFrac(t.text) ? 2 : 0)} width={tw} height={th} rx={5} />); }
            items.push(<Label key={`st${i}-${j}`} x={p[0]} y={p[1]} text={t.text} className={seg.open || chip ? "sh-text open" : "sh-text"} />);
          });
        });
        if (segs.length && Math.abs(segs.reduce((sum, seg) => sum + seg.n, 0) - total) > 1e-9) {
          const p = clockPoint([cx, cy], r, (segs.reduce((sum, seg) => sum + seg.n, 0) / total) * 360);
          items.push(<line key="end" className="sh-seg-edge" x1={cx} y1={cy} x2={p[0]} y2={p[1]} />);
        }
        items.push(<circle key="rim" className="sh-rim" cx={cx} cy={cy} r={r} />);
        if (whole.label) items.push(<text key="wl" className="sh-whole-label center" x={cx} y={cy + r + 20} textAnchor="middle" dominantBaseline="central">{whole.label}</text>);
        parts.push(<g key={`${line}-${k}`}>{items}</g>);
      });
      y += 2 * r + 4 + (hasName ? 30 : 0) + (line < lines - 1 ? 14 : 0);
    }
  }

  // Teilen-Situation: ein Pfeil vom Ganzen zu jeder Person
  const people = node.recipients ?? [];
  // Person in der Farbe ihrer Teile (Legende), sonst Standardblau
  const personColor = new Map(legendOf(wholes).map((item) => [item.label, item.color] as const));
  if (people.length) {
    // mehrere Ganze: eine Klammer unter allen, damit sichtbar alles verteilt wird – Pfeile ab ihrer Spitze
    const brace = wholeCount > 1 && spanR > spanL;
    // mehrere Ganze untereinander: senkrechte Klammer rechts neben allen, der Pfeil beginnt an ihrer Spitze (nicht nur unter dem untersten)
    const stack = !curved && wholes.length > 1 && !node.common && stackBottom > stackTop && stackR + 40 < W;
    const named = curved && wholes.some((whole) => whole.label);
    const braceY = y + 2, stemTop = brace ? braceY + 18 : named ? y + 2 : y - 2, bend = stemTop + 16, personY = bend + 22;
    const gap = Math.min(150, inner / people.length);
    if (brace) {
      const l = spanL + 6, rr = spanR - 6, mid = (l + rr) / 2;
      parts.push(<path key="brace" className="sh-flow" d={`M ${l} ${braceY} q 0 9 9 9 H ${mid - 9} q 9 0 9 9 q 0 -9 9 -9 H ${rr - 9} q 9 0 9 -9`} />);
      centerX = mid;
    }
    if (stack) {
      const bx = stackR + 6, t = stackTop, b = stackBottom, m = (t + b) / 2;
      parts.push(<path key="vbrace" className="sh-flow" d={`M ${bx} ${t} q 9 0 9 9 V ${m - 9} q 0 9 9 9 q -9 0 -9 9 V ${b - 9} q 0 9 -9 9`} />);
      centerX = bx + 18;
      parts.push(<line key="stem" className="sh-flow" x1={centerX} x2={centerX} y1={m} y2={bend} />);
    } else parts.push(<line key="stem" className="sh-flow" x1={centerX} x2={centerX} y1={stemTop} y2={bend} />);
    people.forEach((name, k) => {
      const px = W / 2 - (people.length * gap) / 2 + gap * (k + 0.5);
      parts.push(<path key={"f" + k} className="sh-flow" d={`M ${centerX} ${bend} H ${px} V ${personY - 4}`} />);
      parts.push(<path key={"h" + k} className="sh-arrow" d={`M ${px - 6} ${personY - 10} L ${px} ${personY - 2} L ${px + 6} ${personY - 10} Z`} />);
      parts.push(<Person key={"p" + k} x={px} y={personY} name={name} color={personColor.get(name)} />);
    });
    y = personY + 66;
  }

  const legend = curved || wholes.some((whole) => isCellGrid(shape, whole)) ? legendOf(wholes) : [];
  const H = Math.ceil(y + PAD - 4);
  return (
    <figure className="ct-diagram share" ref={ref}>
      {node.title && <figcaption className="dg-title">{node.title}</figcaption>}
      <svg className="ct-svg dg-share" viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ maxWidth: W }} role="img" aria-label={shareText(node)}>
        {parts}
      </svg>
      {legend.length > 0 && (
        <ul className="dg-legend">
          {legend.map((item) => <li key={item.label}><Swatch color={item.color} look={item.look} /><span>{item.label}</span></li>)}
        </ul>
      )}
    </figure>
  );
}
