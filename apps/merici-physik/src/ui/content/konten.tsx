// Energiekonten (t: "konten"): Säulen aus Kästchen je Konto, mehrere Stellen nebeneinander, optional Σ-Säule.
// Anzeige oder Zeichnen: Tippen auf ein Kästchen setzt die Höhe, Ziehen an der Oberkante verstellt sie, Pfeiltasten und
// die Knöpfe − / + darunter ändern sie in Schritten (1, 0,5 oder 0,1). Es erscheint nie ein Wert der Lösung.
import type { CSSProperties } from "react";
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Minus, Plus } from "lucide-react";
import type { Content, GapInput, KaestchenGap, KontenContent, KontenGap, KontenStelle } from "../../content";
import { KONTEN, KONTO_IDS, kaestchenGenau, kaestchenText, kontenSumme, rundeZehntel, type KontoId } from "../../content/physik/konten";
import { kontenOrder } from "../../content/physik/kontenorder";
import { kaestchenCount, kaestchenSolution, kontenSnap, kontenWrong, stelleWerte } from "../../content/physik/kontencheck";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import { clamp, snapTo } from "@schule/luecken/src/ui/content/geometry";
import "./physik.css";

type KontenInput = Extract<GapInput, { kind: "konten" }>;

const COL_W = 44;
const COL_GAP = 10;
const PAD_X = 8;
const PLAKETTE_H = 46;
const NUMBER_H = 24;
/** Platz unter den Säulen für die Konto-Buchstaben (H, B, S, Σ): Abstand zur Unterkante, damit sie nicht an den Säulen kleben */
const LETTER_H = 42;
const LETTER_Y = 32;
/** Plakette: Petrol wie im Arbeitsblatt (MATERIAL 4.3) */
const PETROL = "#236759";

const NO_GAP: KontenGap = { gap: "konten", accounts: [], answer: [] };

/** Kästchenhöhe in px: hohe Skalen werden kleiner, damit die Säulen nicht zu hoch werden */
const boxHeight = (scale: number) => clamp(Math.floor(240 / scale), 16, 26);

/** Breite einer Stelle mit n Säulen (inkl. Σ) in Logik-Pixeln */
const stelleWidth = (columns: number) => PAD_X * 2 + columns * COL_W + (columns - 1) * COL_GAP;
const ROW_GAP = 16;
/** Nur Anzeige darf kleiner werden (nie unter 62 %); gezeichnete Säulen bleiben in voller Größe (Tippfläche ≥ 44 px) */
const MIN_SHOW_SCALE = 0.62;

/**
 * „Bilder“: Säulenbilder derselben Stelle zu verschiedenen Zeitpunkten (Zuordnen, Konten lesen Stufe 3). Sie tragen nur Ziffern als
 * Beschriftung und keine Unterschrift; Stellen der Szene (Pendel, Flummi) haben immer eine Unterschrift. Diese Bilder zeigen eine
 * eckige Plakette „Bild 1“, damit sie nicht mit den runden Stellenmarken 1 bis 6 der Szene verwechselt werden.
 */
export function isBildKonten(node: KontenContent): boolean {
  // mitlaufende Konten der Simulation (genau) zeigen eine Stelle der Szene, kein „Bild“: runde Plakette mit der Stellenzahl
  if (node.genau) return false;
  return node.stellen.length > 0 && node.stellen.every((s) => !!s.label && /^\d+$/.test(s.label) && !s.caption && !s.draw);
}

export function KontenView({ node }: { node: KontenContent }) {
  const order = kontenOrder(node);
  const bild = isBildKonten(node);
  const firstDraw = node.stellen.findIndex((s) => s.draw);
  const rowRef = useRef<HTMLDivElement>(null);
  const [rowWidth, setRowWidth] = useState(0);
  useLayoutEffect(() => {
    const element = rowRef.current;
    if (!element) return;
    const update = () => setRowWidth(element.clientWidth);
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  // Anzeige ohne Eingabe: so viele Stellen je Reihe, dass sie nicht zu klein werden (Handy: zwei statt eine je Reihe)
  let scale = 1;
  if (firstDraw < 0 && rowWidth > 0) {
    const W = stelleWidth(order.length + (node.sum ? 1 : 0));
    for (let k = node.stellen.length; k >= 1; k--) {
      const s = Math.min(1, (rowWidth - 2 - ROW_GAP * (k - 1)) / (k * W));
      if (s >= MIN_SHOW_SCALE || k === 1) { scale = s; break; }
    }
  }
  // natürliche Breite (alle Stellen in einer Reihe, Maßstab 1): neben einer Szene (.ct-pair) die feste Grundbreite. Sonst hinge die
  // gemessene Breite am Inhalt, und jede Verkleinerung würde die nächste auslösen (Säulen schrumpfen ohne Ende)
  const natural = node.stellen.length * stelleWidth(order.length + (node.sum ? 1 : 0)) + ROW_GAP * (node.stellen.length - 1) + 2;
  return (
    <div className="ct-konten" style={{ "--kn-nat": `${Math.ceil(natural)}px` } as CSSProperties}>
      {node.title && <p className="kn-title">{node.title}</p>}
      <div className="kn-row" ref={rowRef}>
        {node.stellen.map((stelle, index) => <StelleView key={index} node={node} stelle={stelle} order={order} scale={scale} bild={bild} />)}
      </div>
    </div>
  );
}

function StelleView({ node, stelle, order, scale: fit, bild = false }: { node: KontenContent; stelle: KontenStelle; order: KontoId[]; scale: number; bild?: boolean }) {
  const gap = stelle.draw ?? NO_GAP;
  const drawing = !!stelle.draw;
  const view = useGap(gap, { kind: "konten", values: gap.accounts.map(() => null) } as KontenInput);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef<{ col: number; start: number; moved: boolean; selectOnly?: boolean } | null>(null);
  const [selected, setSelected] = useState(0);
  const editable = drawing && view.editable;
  const snap = kontenSnap(gap);
  const own = view.input.values;
  const scale = node.scale;
  const kh = boxHeight(scale);
  const solution = drawing && view.mode === "solution" && !view.ownCorrect;
  const wrong = drawing && view.mark === "error" && view.mode === "edit" ? new Set(kontenWrong(gap, own)) : new Set<number>();

  const cols = order.length + (node.sum ? 1 : 0);
  const W = stelleWidth(cols);
  const top = (stelle.label ? PLAKETTE_H : 8) + NUMBER_H;
  const colH = scale * kh;
  const bottom = top + colH;
  const H = bottom + LETTER_H;
  const colX = (i: number) => PAD_X + i * (COL_W + COL_GAP);

  // Höhe je Konto: feste Werte, sonst die eigene Eingabe (nicht gesetzt = 0)
  const drawn = drawing ? gap.accounts.map((_, i) => own[i]) : [];
  const werte = stelleWerte(stelle, drawn);
  const valueOf = (id: KontoId) => werte[id] ?? 0;
  const drawIndex = (id: KontoId) => (drawing ? gap.accounts.indexOf(id) : -1);
  const showAnswer = (id: KontoId) => (solution ? gap.answer[gap.accounts.indexOf(id)] : undefined);
  const sumValue = stelle.sumWert ?? kontenSumme(werte);
  const numbers = node.numbers !== false;
  // mitlaufende Konten (Simulation): immer genau eine Nachkommastelle („8,0“, „7,6“), damit die Zahlen nicht zwischen „8“ und „7,57“ springen
  const fmt = node.genau ? kaestchenGenau : kaestchenText;

  const setValue = (accountIndex: number, value: number) => {
    const next = [...own];
    const v = clamp(snapTo(value, snap), 0, scale);
    if ((next[accountIndex] ?? null) === v) return;
    next[accountIndex] = v;
    view.set({ kind: "konten", values: next });
  };
  const point = (event: PointerEvent<SVGSVGElement>): [number, number] | null => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || !rect.width) return null;
    return [((event.clientX - rect.left) / rect.width) * W, ((event.clientY - rect.top) / rect.height) * H];
  };
  /** Spalte (Index in order) unter x; -1 = keine */
  const columnAt = (x: number) => {
    const i = Math.floor((x - PAD_X + COL_GAP / 2) / (COL_W + COL_GAP));
    return i >= 0 && i < order.length ? i : -1;
  };
  const activate = (accountIndex: number) => { setSelected(accountIndex); view.activate(); };
  const handlers = editable ? {
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
      const p = point(event);
      if (!p) return;
      const col = columnAt(p[0]);
      const accountIndex = col < 0 ? -1 : drawIndex(order[col]);
      if (accountIndex < 0) return;
      event.preventDefault();
      try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* weiter */ }
      svgRef.current?.focus({ preventScroll: true });
      // erster Tipp auf eine nicht gewählte Säule wählt sie nur aus (ein Ziehen zeichnet trotzdem sofort), die Höhe ändert sich erst beim nächsten Tipp
      const fresh = accountIndex !== selected;
      activate(accountIndex);
      const start = own[accountIndex] ?? 0;
      dragging.current = { col: accountIndex, start, moved: false, selectOnly: fresh };
      // Tippen auf ein Kästchen: Säule reicht bis zu diesem Kästchen (ganzes Kästchen aufrunden)
      if (!fresh) setValue(accountIndex, Math.ceil((bottom - p[1]) / kh - 1e-9));
    },
    onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
      const d = dragging.current;
      if (!d) return;
      const p = point(event);
      if (!p) return;
      d.moved = true;
      setValue(d.col, (bottom - p[1]) / kh);
    },
    onPointerUp: () => {
      const d = dragging.current;
      dragging.current = null;
      // erneutes Tippen auf das oberste Kästchen nimmt es wieder weg
      if (d && !d.moved && !d.selectOnly && (own[d.col] ?? 0) === d.start && d.start > 0) setValue(d.col, d.start - Math.max(1, snap));
    },
    onPointerCancel: () => { dragging.current = null; },
    onKeyDown: (event: KeyboardEvent<SVGSVGElement>) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        const n = gap.accounts.length;
        activate((selected + (event.key === "ArrowRight" ? 1 : n - 1)) % n);
      } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        view.activate();
        setValue(selected, (own[selected] ?? 0) + (event.key === "ArrowUp" ? snap : -snap));
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        setValue(selected, event.key === "Home" ? 0 : scale);
      }
    },
  } : {};

  // Beschriftungen bleiben auch verkleinert (Handy) lesbar: mindestens etwa 12 bzw. 14 Pixel auf dem Bildschirm
  const numSize = Math.min(26, Math.max(18, 14 / Math.max(fit, 0.3)));
  const letterSize = Math.min(30, Math.max(22, 17 / Math.max(fit, 0.3)));
  const label = `Stelle ${stelle.label ?? ""}`.trim();
  const description = `${label}: ` + order.map((id) => `${KONTEN[id].name} ${drawIndex(id) >= 0 && (own[drawIndex(id)] ?? null) === null ? "nicht gesetzt" : kaestchenText(valueOf(id)) + " Kästchen"}`).join(", ");
  const selId = editable ? gap.accounts[selected] : null;

  return (
    <figure className="kn-stelle">
      <div className="kn-stage" style={{ width: Math.floor(W * fit) }}>
        <svg
          ref={svgRef}
          className={"ct-svg konten" + (editable ? " is-editable" : "") + (drawing ? markClass(view) : "")}
          viewBox={`0 0 ${W} ${H}`}
          width={W}
          height={H}
          style={{ maxWidth: "100%", "--kn-num": `${numSize}px`, "--kn-letter": `${letterSize}px` } as CSSProperties}
          role={editable ? "group" : "img"}
          aria-label={editable ? `${label}: Säule antippen oder an der Oberkante ziehen. Pfeil links und rechts wählen das Konto, Pfeil hoch und runter ändern die Höhe um ${kaestchenText(snap)} Kästchen.` : description}
          tabIndex={editable ? 0 : -1}
          data-gap={drawing ? view.index : undefined}
          {...handlers}
        >
          <rect className="coord-hit" x={0} y={0} width={W} height={H} />
          {stelle.label && (bild ? <BildPlakette x={W / 2} y={4 + 20} nummer={stelle.label} /> : <Plakette x={W / 2} y={4 + 20} text={stelle.label} />)}
          {order.map((id, i) => {
            const x = colX(i);
            const info = KONTEN[id];
            const di = drawIndex(id);
            const isDrawn = di >= 0;
            const v = clamp(valueOf(id), 0, scale);
            const isSel = editable && selId === id;
            const shownNumber = isDrawn ? (own[di] ?? null) !== null : numbers && werte[id] !== undefined;
            const ans = showAnswer(id);
            return (
              <g key={id} className={"kn-col" + (isDrawn ? " drawn" : "") + (isSel ? " sel" : "") + (isDrawn && wrong.has(di) ? " bad" : "") + (solution && isDrawn ? " own-wrong" : "")}>
                <rect className="kn-bg" x={x} y={top} width={COL_W} height={colH} />
                {v > 0 && <rect className="kn-fill" x={x} y={bottom - v * kh} width={COL_W} height={v * kh} fill={info.hell} />}
                {v > 0 && <rect className="kn-edge" x={x} y={bottom - v * kh} width={COL_W} height={3} fill={info.farbe} />}
                <path className="kn-grid" d={Array.from({ length: scale - 1 }, (_, j) => `M ${x} ${bottom - (j + 1) * kh} h ${COL_W}`).join(" ")} />
                {ans !== undefined && <rect className="kn-solution" x={x - 2} y={bottom - ans * kh} width={COL_W + 4} height={Math.max(0, ans * kh)} />}
                <rect className="kn-frame" x={x} y={top} width={COL_W} height={colH} />
                {isSel && <rect className="kn-sel" x={x - 3} y={top - 3} width={COL_W + 6} height={colH + 6} rx={3} />}
                {shownNumber && <text className="kn-num" x={x + COL_W / 2} y={bottom - v * kh - 6} textAnchor="middle">{fmt(valueOf(id))}</text>}
                <text className="kn-letter" x={x + COL_W / 2} y={bottom + LETTER_Y} textAnchor="middle">{id}</text>
                <title>{info.name}</title>
              </g>
            );
          })}
          {node.sum && <SumColumn x={colX(order.length)} top={top} bottom={bottom} kh={kh} scale={scale} order={order} werte={werte} total={sumValue} fmt={fmt} />}
        </svg>
        {drawing && <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} className="corner" />}
      </div>
      {stelle.caption && <figcaption className="kn-caption">{stelle.caption}</figcaption>}
      {/* nach dem Prüfen (nicht mehr editierbar) bleibt der Platz der −/+-Knöpfe frei: die Seite springt nicht, wenn die Rückmeldung erscheint */}
      {drawing && !(editable && selId) && <div className="kn-step kn-step-off" aria-hidden="true" />}
      {editable && selId && (
        <div className="kn-step" role="group" aria-label={`${KONTEN[selId].name} ändern`}>
          <button type="button" className="kn-btn" aria-label={`${KONTEN[selId].name} um ${kaestchenText(snap)} Kästchen kleiner`} onClick={() => { view.activate(); setValue(selected, (own[selected] ?? 0) - snap); }}><Minus size={20} /></button>
          <span className="kn-readout" aria-live="polite"><b>{selId}</b> {own[selected] === null || own[selected] === undefined ? "–" : kaestchenText(own[selected]!)} <small>Kästchen</small></span>
          <button type="button" className="kn-btn" aria-label={`${KONTEN[selId].name} um ${kaestchenText(snap)} Kästchen größer`} onClick={() => { view.activate(); setValue(selected, (own[selected] ?? 0) + snap); }}><Plus size={20} /></button>
        </div>
      )}
    </figure>
  );
}

/** Summensäule: alle Konten in ihren Farben übereinander, gestrichelt umrandet, wächst nie über die Skala */
function SumColumn({ x, top, bottom, kh, scale, order, werte, total, fmt }: { fmt: (v: number) => string; x: number; top: number; bottom: number; kh: number; scale: number; order: KontoId[]; werte: Partial<Record<KontoId, number>>; total: number }) {
  let used = 0;
  const parts: { id: KontoId; y: number; h: number }[] = [];
  for (const id of KONTO_IDS) {
    if (!order.includes(id)) continue;
    const h = Math.min(Math.max(0, werte[id] ?? 0), scale - used);
    if (h <= 0) continue;
    parts.push({ id, y: bottom - (used + h) * kh, h: h * kh });
    used += h;
  }
  /** nicht gezeigter Teil der Summe (die gesuchte Säule): bleibt leer */
  const rest = Math.max(0, Math.min(total, scale) - used);
  return (
    <g className="kn-col kn-sum">
      <rect className="kn-bg" x={x} y={top} width={COL_W} height={scale * kh} />
      {parts.map((p) => <rect key={p.id} className="kn-fill" x={x} y={p.y} width={COL_W} height={p.h} fill={KONTEN[p.id].hell} />)}
      {parts.map((p) => <rect key={"e" + p.id} className="kn-edge" x={x} y={p.y} width={COL_W} height={3} fill={KONTEN[p.id].farbe} />)}
      {rest > 1e-9 && <rect className="kn-sum-rest" x={x + 1.5} y={bottom - Math.min(total, scale) * kh} width={COL_W - 3} height={rest * kh} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 4" opacity={0.55} />}
      <path className="kn-grid" d={Array.from({ length: scale - 1 }, (_, j) => `M ${x} ${bottom - (j + 1) * kh} h ${COL_W}`).join(" ")} />
      <rect className="kn-frame dashed" x={x} y={top} width={COL_W} height={scale * kh} />
      {total > 0 && <text className="kn-num" x={x + COL_W / 2} y={bottom - Math.min(total, scale) * kh - 6} textAnchor="middle">{(total > scale + 1e-9 ? "▲" : "") + fmt(rundeZehntel(total))}</text>}
      <text className="kn-letter" x={x + COL_W / 2} y={bottom + LETTER_Y} textAnchor="middle">Σ</text>
      <title>Summe aller Konten</title>
    </g>
  );
}

/** runde petrolfarbene Plakette mit weißem Rand (Stellenbuchstabe wie im Arbeitsblatt) */
export function Plakette({ x, y, text: full }: { x: number; y: number; text: string }) {
  // „Bild 1“ passt nicht in den Kreis: dort steht nur die Zahl
  const text = /^Bild (\d+)$/.exec(full)?.[1] ?? full;
  return (
    <g className="kn-plakette" aria-hidden="true">
      <circle cx={x} cy={y} r={20} fill={PETROL} stroke="#ffffff" strokeWidth={3} />
      <circle cx={x} cy={y} r={22} fill="none" stroke={PETROL} strokeWidth={1.5} />
      <text x={x} y={y + 1} textAnchor="middle" dominantBaseline="central" fill="#ffffff" fontWeight={800} fontSize={text.length > 1 ? 17 : 21}>{text}</text>
    </g>
  );
}

/** eckige Plakette „Bild 1“ (dunkles Blau): bewusst anders als die runden Stellenmarken der Szene */
const BILD_BLAU = "#2f3f66";
export function BildPlakette({ x, y, nummer }: { x: number; y: number; nummer: string }) {
  return (
    <g className="kn-plakette kn-bild" aria-hidden="true">
      <rect x={x - 34} y={y - 15} width={68} height={30} rx={5} fill={BILD_BLAU} stroke="#ffffff" strokeWidth={3} />
      <rect x={x - 36} y={y - 17} width={72} height={34} rx={7} fill="none" stroke={BILD_BLAU} strokeWidth={1.5} />
      <text x={x} y={y + 1} textAnchor="middle" dominantBaseline="central" fill="#ffffff" fontWeight={800} fontSize={16}>{`Bild ${nummer}`}</text>
    </g>
  );
}

const MINI_COL = 14;
const MINI_GAP = 4;
const MINI_HEIGHT = 56;
/** Säulen-Miniatur eines Bildes (ohne Zahlen, ohne Eingabe): steht in der Zuordnungszeile neben dem Feld, damit Bild und Feld zugleich sichtbar sind */
export function KontenMini({ node, index }: { node: KontenContent; index: number }) {
  const stelle = node.stellen[index];
  if (!stelle) return null;
  const order = kontenOrder(node);
  const werte = stelleWerte(stelle);
  const w = order.length * MINI_COL + (order.length - 1) * MINI_GAP + 4;
  const unit = MINI_HEIGHT / node.scale;
  const h = MINI_HEIGHT + 4;
  return (
    <svg className="kn-mini" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={`Säulen von Bild ${stelle.label ?? index + 1}: ` + order.map((id) => `${id} ${kaestchenText(clamp(werte[id] ?? 0, 0, node.scale))}`).join(", ")}>
      {order.map((id, i) => {
        const x = 2 + i * (MINI_COL + MINI_GAP);
        const v = clamp(werte[id] ?? 0, 0, node.scale);
        return (
          <g key={id}>
            <rect className="kn-bg" x={x} y={2} width={MINI_COL} height={MINI_HEIGHT} />
            {v > 0 && <rect className="kn-fill" x={x} y={2 + (node.scale - v) * unit} width={MINI_COL} height={v * unit} fill={KONTEN[id].hell} />}
            {v > 0 && <rect className="kn-edge" x={x} y={2 + (node.scale - v) * unit} width={MINI_COL} height={2} fill={KONTEN[id].farbe} />}
            <rect className="kn-frame" x={x} y={2} width={MINI_COL} height={MINI_HEIGHT} />
          </g>
        );
      })}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Kästchenstreifen (t: "kaestchen")

type KaestchenNode = Extract<Content, { t: "kaestchen" }>;
type KaestchenInput = Extract<GapInput, { kind: "kaestchen" }>;
const NO_STRIP: KaestchenGap = { gap: "kaestchen", n: 0, answer: { strahlung: 0, umgebung: 0 } };
/** Farben der Kästchen: Gelb (Strahlungsenergie, #ffd23f) und Rot (thermische Energie an die Umgebung, #ef5b4c) */
export const STRIP_COLORS = { strahlung: "#ffd23f", umgebung: "#ef5b4c" } as const;
const STRIP_NAMES = ["leer", "gelb (Strahlungsenergie)", "rot (thermische Energie an die Umgebung)"];

export function KaestchenView({ node }: { node: KaestchenNode }) {
  const gap = node.draw ?? NO_STRIP;
  const drawing = !!node.draw;
  const n = node.draw?.n ?? node.n ?? node.cells?.length ?? 0;
  const view = useGap(gap, { kind: "kaestchen", cells: Array.from({ length: n }, () => 0) } as KaestchenInput);
  const editable = drawing && view.editable;
  const solution = drawing && view.mode === "solution" && !view.ownCorrect;
  const cells: number[] = drawing
    ? Array.from({ length: n }, (_, i) => view.input.cells[i] ?? 0)
    : Array.from({ length: n }, (_, i) => { const c = node.cells?.[i]; return c === "strahlung" ? 1 : c === "umgebung" ? 2 : 0; });
  const count = kaestchenCount(cells);
  const filled = count.strahlung + count.umgebung;
  const shown = solution ? kaestchenSolution(gap) : cells;
  const cycle = (i: number) => {
    if (!editable) return;
    const next = [...cells];
    next[i] = (next[i] + 1) % 3;
    view.set({ kind: "kaestchen", cells: next });
  };
  const size = n <= 10 ? 52 : 44;
  return (
    <div className={"ct-kaestchen" + (drawing ? markClass(view) : "")}>
      {node.title && <p className="kn-title">{node.title}</p>}
      <div className="ks-stage">
        <div className="ks-strip" role={editable ? "group" : "img"} aria-label={drawing ? `Streifen aus ${n} Kästchen` : `Streifen aus ${n} Kästchen: ${count.strahlung} gelb, ${count.umgebung} rot, ${count.leer} leer`} style={{ ["--ks" as string]: `${size}px`, ...(n > 10 ? { maxWidth: `calc(10 * (${size}px - 2px) + 2px)` } : {}) }}>
          {shown.map((c, i) => {
            const cls = "ks-box" + (c === 1 ? " strahlung" : c === 2 ? " umgebung" : "") + (solution ? " solution" : "");
            return editable
              ? <button key={i} type="button" className={cls} aria-label={`Kästchen ${i + 1} von ${n}: ${STRIP_NAMES[c]}`} onClick={() => { view.activate(); cycle(i); }} />
              : <span key={i} className={cls} />;
          })}
        </div>
        {drawing && <ErrorFlag show={view.mark === "error" && view.mode === "edit"} ok={okFlag(view)} className="corner" />}
      </div>
      {node.legend !== false && (
        <p className="ks-legend">
          <span className="ks-key"><i className="ks-box strahlung" /> Strahlungsenergie</span>
          <span className="ks-key"><i className="ks-box umgebung" /> thermische Energie an die Umgebung</span>
        </p>
      )}
      {editable && <p className="ct-note kn-note" style={filled === 0 ? undefined : { visibility: "hidden" }}>Tippe ein Kästchen an: Es wird gelb, noch einmal rot, noch einmal wieder leer.</p>}
    </div>
  );
}
