// Schatten-Szene (t: "schatten", Klasse 5): Lampe, Gegenstand und Schirm von der Seite. Zwei Bedienarten (iPad, Finger oder Maus):
// „markieren“: auf den Schirm tippen setzt eine Marke (höchstens zwei, die dritte verschiebt die nächstgelegene), Marken lassen sich ziehen;
// „lampe“: die Lampe waagerecht ziehen, der Schatten wächst und schrumpft dabei sichtbar (Versuch). Anzeige ohne draw: Szene mit Schatten,
// bei zwei Lampen Kern- und Halbschatten. Geprüft wird nie hier (content/physik/schatten.ts).
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { GapInput, SchattenContent, SchattenGap, SchattenSzene } from "../../content";
import { kernUndHalb, lampeFuerHoehe, schattenLeer, schattenSolution, schattenVon, treffHoehe } from "../../content/physik/schatten";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import "./kleinformate.css";
import "./schatten-mond.css";

type SchattenInput = Extract<GapInput, { kind: "schatten" }>;
const U = 40; // Pixel je Kästchen
const SNAP = 0.25;
const LEER_SZENE: SchattenSzene = { breite: 1, hoehe: 1, lampen: [], koerper: { x: 0, y0: 0, y1: 0 }, schirm: 1 };
const NO_GAP: SchattenGap = { gap: "schatten", modus: "markieren", szene: LEER_SZENE };
const snap = (v: number) => Math.round(v / SNAP) * SNAP;
const zahl = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");

export function SchattenView({ node }: { node: SchattenContent }) {
  const gap = node.draw ?? NO_GAP;
  const view = useGap(gap, schattenLeer() as SchattenInput);
  const svgRef = useRef<SVGSVGElement>(null);
  const [zieht, setZieht] = useState<{ was: "lampe" | number; id: number } | null>(null);
  const szene = node.draw?.szene ?? node.szene ?? LEER_SZENE;
  const { breite, hoehe, koerper: k, schirm } = szene;
  const X = (x: number) => x * U, Y = (y: number) => (hoehe - y) * U;

  const hatLuecke = !!node.draw;
  const editierbar = hatLuecke && view.editable;
  const loesung = hatLuecke && view.mode === "solution" && !view.ownCorrect;
  const input: SchattenInput = loesung ? schattenSolution(gap) : view.input.kind === "schatten" ? view.input : schattenLeer();
  const fehler = view.mark === "error" && view.mode === "edit";
  const lampeMod = gap.modus === "lampe";
  const bereich = gap.bereich ?? [0.5, k.x - 1];
  const lampeX = lampeMod ? (input.lampe ?? szene.lampen[0]!.x) : szene.lampen[0]?.x ?? 0;

  const set = (next: Partial<SchattenInput>) => { if (!editierbar) return; view.activate(); view.set({ ...input, ...next }); };
  const punkt = (e: { clientX: number; clientY: number }): [number, number] => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return [0, 0];
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return [p.x / U, hoehe - p.y / U];
  };
  const yAufSchirm = (y: number) => Math.min(hoehe - 0.25, Math.max(0, snap(y)));

  const down = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!editierbar || (e.pointerType === "mouse" && e.button !== 0)) return;
    const [x, y] = punkt(e);
    if (lampeMod) {
      const l = szene.lampen[0]!;
      if (Math.abs(x - lampeX) < 1.2 && Math.abs(y - l.y) < 1.6) {
        e.currentTarget.setPointerCapture(e.pointerId);
        setZieht({ was: "lampe", id: e.pointerId });
      }
      return;
    }
    if (x < schirm - 1.5) return;
    const yy = yAufSchirm(y);
    const marken = [...input.marken];
    const naechste = marken.length ? marken.reduce((b, m, i) => (Math.abs(m - yy) < Math.abs(marken[b]! - yy) ? i : b), 0) : -1;
    let index: number;
    if (naechste >= 0 && (Math.abs(marken[naechste]! - y) < 0.6 || marken.length >= 2)) { index = naechste; marken[index] = yy; }
    else { marken.push(yy); index = marken.length - 1; }
    set({ marken });
    e.currentTarget.setPointerCapture(e.pointerId);
    setZieht({ was: index, id: e.pointerId });
  };
  const move = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!zieht || e.pointerId !== zieht.id) return;
    e.preventDefault();
    const [x, y] = punkt(e);
    if (zieht.was === "lampe") set({ lampe: Math.min(bereich[1], Math.max(bereich[0], snap(x))) });
    else { const marken = [...input.marken]; marken[zieht.was] = yAufSchirm(y); set({ marken }); }
  };
  const up = (e: ReactPointerEvent<SVGSVGElement>) => { if (zieht && e.pointerId === zieht.id) setZieht(null); };

  // Was ist zu sehen?
  const echteZeigen = !hatLuecke ? !!node.zeigen : lampeMod || loesung || view.mode === "done";
  const zweiLampen = szene.lampen.length > 1 && !hatLuecke;
  const lampen = szene.lampen.map((l, i) => (i === 0 ? { ...l, x: lampeX } : l));
  const schattenPoly = (lx: number, ly: number) => {
    const a = treffHoehe(lx, ly, k.x, k.y1, schirm), b = treffHoehe(lx, ly, k.x, k.y0, schirm);
    return `${X(k.x)},${Y(k.y1)} ${X(schirm)},${Y(Math.min(a, hoehe))} ${X(schirm)},${Y(Math.max(b, 0))} ${X(k.x)},${Y(k.y0)}`;
  };
  const kh = zweiLampen ? kernUndHalb(szene) : null;
  const [su, so] = schattenVon(szene, 0, lampeX);
  const marken = [...input.marken].sort((a, b) => a - b);
  const ticks = Array.from({ length: Math.floor(hoehe) + 1 }, (_, i) => i);

  const hinweis = lampeMod
    ? `Zieh die Lampe nach links oder rechts, bis der Schatten ${zahl(gap.zielHoehe ?? 0)} Kästchen hoch ist.`
    : "Tippe auf den Schirm: Setze eine Marke, wo der Schatten oben endet, und eine, wo er unten endet. Marken kannst du ziehen.";

  return (
    <div className={"ct-schatten" + (hatLuecke ? markClass(view) : "")} data-gap={hatLuecke && view.index >= 0 ? view.index : undefined}>
      {editierbar && (hatLuecke || !node.caption) && <p className="pb-caption">{hinweis}</p>}
      {node.caption && <p className="pb-caption">{node.caption}</p>}
      {lampeMod && hatLuecke && <p className="sch-anzeige" aria-live="polite">Schatten: {zahl(so - su)} Kästchen hoch{loesung ? ` (Lampe bei ${zahl(lampeFuerHoehe(szene, gap.zielHoehe ?? 0))})` : ""}</p>}
      <svg ref={svgRef} className={"ct-svg sch-szene" + (editierbar ? " aktiv" : "")} viewBox={`-10 -10 ${X(breite) + 20} ${Y(0) + 34}`}
        role="img" aria-label={`Lampe, Gegenstand und Schirm von der Seite.${echteZeigen ? ` Der Schatten reicht von ${zahl(su)} bis ${zahl(so)} Kästchen Höhe.` : ""}`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {/* Licht der Lampe(n) bis zum Schirm */}
        {echteZeigen && lampen.map((l, i) => <polygon key={i} className={"sch-licht" + (i ? " zwei" : "")} points={`${X(l.x)},${Y(l.y)} ${X(schirm)},${Y(hoehe)} ${X(schirm)},${Y(0)}`} />)}
        {/* Schatten */}
        {echteZeigen && !zweiLampen && <polygon className="sch-schatten" points={schattenPoly(lampeX, lampen[0]!.y)} />}
        {echteZeigen && zweiLampen && lampen.map((l, i) => <polygon key={i} className="sch-schatten halb" points={schattenPoly(l.x, l.y)} />)}
        {echteZeigen && (loesung || zweiLampen) && lampen.flatMap((l, i) => [k.y0, k.y1].map((ky) => (
          <line key={`${i}-${ky}`} className={"sch-strahl" + (i ? " zwei" : "")} x1={X(l.x)} y1={Y(l.y)} x2={X(schirm)} y2={Y(treffHoehe(l.x, l.y, k.x, ky, schirm))} />
        )))}
        {/* Boden, Schirm mit Skala */}
        <line className="sch-boden" x1={0} y1={Y(0)} x2={X(breite)} y2={Y(0)} />
        <rect className="sch-schirm" x={X(schirm)} y={Y(hoehe)} width={14} height={hoehe * U} rx={3} />
        {ticks.map((t) => <g key={t}><line className="sch-tick" x1={X(schirm) + 14} y1={Y(t)} x2={X(schirm) + 22} y2={Y(t)} />{t % 2 === 0 && <text className="sch-tick-text" x={X(schirm) + 26} y={Y(t) + 5}>{t}</text>}</g>)}
        {echteZeigen && !zweiLampen && <rect className="sch-auf-schirm" x={X(schirm)} y={Y(Math.min(so, hoehe))} width={14} height={(Math.min(so, hoehe) - Math.max(su, 0)) * U} />}
        {echteZeigen && kh && kh.halb.map((h, i) => <rect key={i} className="sch-auf-schirm halb" x={X(schirm)} y={Y(h[1])} width={14} height={(h[1] - h[0]) * U} />)}
        {echteZeigen && kh?.kern && <rect className="sch-auf-schirm" x={X(schirm)} y={Y(kh.kern[1])} width={14} height={(kh.kern[1] - kh.kern[0]) * U} />}
        {/* Gegenstand */}
        <rect className="sch-koerper" x={X(k.x) - 7} y={Y(k.y1)} width={14} height={(k.y1 - k.y0) * U} rx={4} />
        {k.y0 > 0 && <line className="sch-staender" x1={X(k.x)} y1={Y(k.y0)} x2={X(k.x)} y2={Y(0)} />}
        {k.name && <text className="sch-text" x={X(k.x)} y={Y(0) + 22}>{k.name}</text>}
        <text className="sch-text" x={X(schirm) + 7} y={Y(0) + 22}>Schirm</text>
        {/* Bahn und Lampen */}
        {lampeMod && <line className="sch-bahn" x1={X(bereich[0])} y1={Y(lampen[0]!.y) + 30} x2={X(bereich[1])} y2={Y(lampen[0]!.y) + 30} />}
        {lampen.map((l, i) => (
          <g key={i} className={"sch-lampe" + (i ? " zwei" : "") + (lampeMod && i === 0 && editierbar ? " ziehbar" : "") + (zieht?.was === "lampe" && i === 0 ? " zieht" : "")}>
            <line className="sch-staender" x1={X(l.x)} y1={Y(l.y) + 12} x2={X(l.x)} y2={Y(0)} />
            <circle className="sch-glanz" cx={X(l.x)} cy={Y(l.y)} r={22} />
            <circle className="sch-birne" cx={X(l.x)} cy={Y(l.y)} r={zweiLampen ? 13 : 11} />
            {zweiLampen && <text className="sch-buchstabe" x={X(l.x)} y={Y(l.y) + 5} aria-hidden="true">{l.name ?? String.fromCharCode(65 + i)}</text>}
            {lampeMod && i === 0 && editierbar && <text className="sch-griff" x={X(l.x)} y={Y(l.y) + 36} aria-hidden="true">◀ ▶</text>}
            {l.name && <text className="sch-text" x={X(l.x)} y={Y(0) + 22}>{l.name}</text>}
          </g>
        ))}
        {/* Marken des Kindes */}
        {!lampeMod && hatLuecke && !loesung && marken.length === 2 && <rect className="sch-dein" x={X(schirm) - 4} y={Y(marken[1]!)} width={22} height={(marken[1]! - marken[0]!) * U} />}
        {!lampeMod && hatLuecke && !loesung && input.marken.map((m, i) => (
          <g key={i} className={"sch-marke" + (fehler ? " is-error" : "")}>
            <line x1={X(schirm) - 26} y1={Y(m)} x2={X(schirm) + 20} y2={Y(m)} />
            <circle cx={X(schirm) - 30} cy={Y(m)} r={12} />
          </g>
        ))}
      </svg>
      {!lampeMod && editierbar && input.marken.length > 0 && <button type="button" className="link-button muted sch-leeren" onClick={() => set({ marken: [] })}>Marken löschen</button>}
      {hatLuecke && <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />}
    </div>
  );
}
