// Mondphasen-Lagebild (t: "mond", Klasse 5): Draufsicht mit Sonne, Erde und dem Mond auf einer Bahn mit acht Stellungen, daneben „So siehst du den
// Mond von der Erde aus“. Bedienung (iPad, Finger oder Maus): den Mond auf der Bahn ziehen oder eine Stellung antippen; mit Tastatur Pfeiltasten.
// Anzeige ohne draw: ansicht "beides" | "bahn" | "phase" (als Bildkarte in choice.cards). Geprüft wird nie hier (content/physik/mond.ts).
import { useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import type { GapInput, MondContent, MondGap } from "../../content";
import { MOND_ANBLICK, gross, mondLeer, mondName, mondSolution, mondWinkel, phasenPfad, stellungVon } from "../../content/physik/mond";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import "./kleinformate.css";
import "./schatten-mond.css";

type MondInput = Extract<GapInput, { kind: "mond" }>;
const NO_GAP: MondGap = { gap: "mond", ziel: "phase", phase: 0 };
const CX = 260, CY = 150, BAHN = 100, MOND_R = 16, ERDE_R = 26, TREFFER = 36;

const punktAuf = (pos: number, sonne: "links" | "rechts"): [number, number] => {
  const w = (mondWinkel(pos, sonne) * Math.PI) / 180;
  return [CX + BAHN * Math.cos(w), CY - BAHN * Math.sin(w)];
};

/** Mondscheibe, wie wir sie von der Erde aus sehen: dunkle Scheibe mit heller Fläche */
function Scheibe({ pos, r, finster }: { pos: number; r: number; finster?: boolean }) {
  const pfad = phasenPfad(pos, r);
  return (
    <>
      <circle className={"mo-dunkel" + (finster ? " finster" : "")} r={r} />
      {finster ? null : pos === 4 ? <circle className="mo-hell" r={r} /> : pfad && <path className="mo-hell" d={pfad} />}
      <circle className="mo-rand" r={r} />
    </>
  );
}

const STERNE: [number, number][] = [[14, 18], [140, 26], [26, 128], [132, 120], [70, 10], [150, 70], [10, 74], [104, 146]];

/** Ansicht von der Erde aus: Nachthimmel mit dem Mond in seiner Phase (pos null = noch verborgen) */
function Himmel({ pos, klein, beschriftung, finster }: { pos: number | null; klein?: boolean; beschriftung?: string; finster?: boolean }) {
  return (
    <svg className={"mo-himmel" + (klein ? " klein" : "")} viewBox="0 0 160 160" role="img" aria-label={beschriftung ?? (pos === null ? "Ansicht des Mondes von der Erde aus: noch nicht zu sehen" : finster ? "Ansicht des Mondes von der Erde aus: dunkle, rötliche Scheibe im Erdschatten" : `Ansicht des Mondes von der Erde aus: ${MOND_ANBLICK[pos]}`)}>
      <rect className="mo-nacht" x={0} y={0} width={160} height={160} rx={14} />
      {STERNE.map(([x, y], i) => <circle key={i} className="mo-stern" cx={x} cy={y} r={1.6} />)}
      <g transform="translate(80 80)">
        {pos === null ? <text className="mo-frage" y={14} aria-hidden="true">?</text> : <Scheibe pos={pos} r={46} finster={finster} />}
      </g>
    </svg>
  );
}

export function MondView({ node }: { node: MondContent }) {
  const gap = node.draw ?? NO_GAP;
  const view = useGap(gap, mondLeer() as MondInput);
  const svgRef = useRef<SVGSVGElement>(null);
  const [zieht, setZieht] = useState<number | null>(null);
  const sonne = gap.sonne ?? node.sonne ?? "links";
  const hatLuecke = !!node.draw;
  const editierbar = hatLuecke && view.editable;
  const loesung = hatLuecke && view.mode === "solution" && !view.ownCorrect;
  const input: MondInput = loesung ? mondSolution(gap) : view.input.kind === "mond" ? view.input : mondLeer();
  const fehler = hatLuecke && view.mark === "error" && view.mode === "edit";
  const ansicht = hatLuecke ? "beides" : node.ansicht ?? "beides";
  const anzeigePos = hatLuecke ? (input.pos ?? gap.start ?? null) : node.stellung === undefined ? null : ((node.stellung % 8) + 8) % 8;
  const erdeSichtbar = hatLuecke ? anzeigePos !== null && (!!gap.zeigen || loesung || view.mode === "done" || view.mark === "error") : anzeigePos !== null;
  // Der Name der Phase steht nur einmal und bei Aufgaben erst nach „Prüfen“ (sonst ließe sich nach Wörtern statt nach dem Bild ziehen)
  const nameSichtbar = !hatLuecke || loesung || view.mode === "done" || view.mark === "error";
  // Finsternis: Bei der Mondfinsternis liegt der Mond im Erdschatten (Stellung 4), bei der Sonnenfinsternis fällt sein Schatten auf die Erde (Stellung 0).
  // Gezeigt wird das nur, wo es um die Finsternis geht: in der Finsternis-Aufgabe, sobald der Mond dort steht und die Erdsicht sichtbar ist, und in Anzeigen
  // mit „Finsternis“ in der Bildunterschrift. Bei Vollmond und Neumond ohne Finsternis gibt es keinen Schatten (die Bahn liegt etwas schräg).
  const finsterZiel = hatLuecke && erdeSichtbar && (gap.ziel === "mondfinsternis" ? anzeigePos === 4 : gap.ziel === "sonnenfinsternis" ? anzeigePos === 0 : false);
  const finsterAnzeige = !hatLuecke && /Finsternis/.test(node.caption ?? "") && (anzeigePos === 0 || anzeigePos === 4);
  const erdschatten = (finsterZiel || finsterAnzeige) && anzeigePos === 4;
  const mondschatten = (finsterZiel || finsterAnzeige) && anzeigePos === 0;

  const set = (pos: number) => { if (!editierbar || pos === input.pos) return; view.activate(); view.set({ kind: "mond", pos }); };
  const stellungAm = (e: { clientX: number; clientY: number }): number | null => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    if (Math.hypot(p.x - CX, p.y - CY) < 34) return null;
    return stellungVon(p.x - CX, p.y - CY, sonne);
  };
  const down = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!editierbar || (e.pointerType === "mouse" && e.button !== 0)) return;
    const pos = stellungAm(e);
    if (pos === null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setZieht(e.pointerId);
    set(pos);
  };
  const move = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (zieht === null || e.pointerId !== zieht) return;
    e.preventDefault();
    const pos = stellungAm(e);
    if (pos !== null) set(pos);
  };
  const up = (e: ReactPointerEvent<SVGSVGElement>) => { if (zieht !== null && e.pointerId === zieht) setZieht(null); };
  const taste = (e: ReactKeyboardEvent<SVGGElement>, i: number) => {
    if (!editierbar) return;
    const schritt = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? 7 : 0;
    if (schritt) {
      e.preventDefault();
      const n = (i + schritt) % 8;
      set(n);
      svgRef.current?.querySelector<SVGGElement>(`[data-pos="${n}"]`)?.focus();
    } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); set(i); }
  };

  if (ansicht === "phase") {
    return (
      <div className="ct-mond phase">
        {node.caption && <p className="pb-caption">{node.caption}</p>}
        <Himmel pos={anzeigePos} klein />
      </div>
    );
  }

  const sonneX = sonne === "links" ? 58 : 462;
  const richtung = sonne === "links" ? 1 : -1;
  const strahlen = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);
  const lichtY = [66, 108, 150, 192, 234];
  const mondPunkt = anzeigePos === null ? null : punktAuf(anzeigePos, sonne);
  const hinweis = "Zieh den Mond auf seiner Bahn um die Erde oder tippe eine Stellung an.";
  const alt = `Draufsicht: Sonne ${sonne} der Erde, der Mond kreist auf einer Bahn um die Erde.${mondPunkt && anzeigePos !== null ? ` Der Mond steht auf Stellung ${anzeigePos + 1} von 8.` : ""}`;

  return (
    <div className={"ct-mond" + (hatLuecke ? markClass(view) : "")} data-gap={hatLuecke && view.index >= 0 ? view.index : undefined}>
      {editierbar && (hatLuecke || !node.caption) && <p className="pb-caption">{hinweis}</p>}
      {node.caption && <p className="pb-caption">{node.caption}</p>}
      <div className="mo-ansichten">
        <svg ref={svgRef} className={"ct-svg mo-szene" + (editierbar ? " aktiv" : "")} viewBox="0 0 520 300" role={editierbar ? "radiogroup" : "img"} aria-label={editierbar ? "Mondbahn mit acht Stellungen" : alt}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          {/* Sonne und ihr Licht */}
          <g aria-hidden="true">
            {strahlen.map((a, i) => <line key={i} className="mo-sonnenstrahl" x1={sonneX + 40 * Math.cos(a)} y1={150 + 40 * Math.sin(a)} x2={sonneX + 54 * Math.cos(a)} y2={150 + 54 * Math.sin(a)} />)}
            <circle className="mo-sonne" cx={sonneX} cy={150} r={34} />
            {lichtY.map((y) => {
              const x1 = sonneX + richtung * 64, x2 = x1 + richtung * 28;
              return <g key={y}><line className="mo-licht" x1={x1} y1={y} x2={x2} y2={y} /><polygon className="mo-lichtspitze" points={`${x2 + richtung * 9},${y} ${x2},${y - 5} ${x2},${y + 5}`} /></g>;
            })}
          </g>
          <text className="mo-text" x={sonneX} y={216}>Sonne</text>
          {/* Bahn */}
          <circle className="mo-bahn" cx={CX} cy={CY} r={BAHN} />
          {/* Erdschatten (Mondfinsternis): dunkler Kegel auf der Seite der Erde, die von der Sonne wegzeigt */}
          {erdschatten && (
            <g aria-hidden="true">
              <polygon className="mo-erdschatten" points={`${CX},${CY - ERDE_R} ${CX + richtung * 190},${CY - 12} ${CX + richtung * 190},${CY + 12} ${CX},${CY + ERDE_R}`} />
              <text className="mo-text klein" x={CX + richtung * 150} y={CY - 32}>Erdschatten</text>
            </g>
          )}
          {/* Mondschatten (Sonnenfinsternis): schmaler Kegel vom Mond zur Erde */}
          {mondschatten && mondPunkt && (
            <g aria-hidden="true">
              <polygon className="mo-mondschatten" points={`${mondPunkt[0] + richtung * MOND_R},${CY - MOND_R} ${CX - richtung * (ERDE_R + 1)},${CY - 3} ${CX - richtung * (ERDE_R + 1)},${CY + 3} ${mondPunkt[0] + richtung * MOND_R},${CY + MOND_R}`} />
              <text className="mo-text klein" x={CX - richtung * 36} y={CY - 48}>Mondschatten</text>
            </g>
          )}
          {/* Erde: die Seite zur Sonne ist hell */}
          <g transform={`translate(${CX} ${CY})`} aria-hidden="true">
            <circle className="mo-erde-nacht" r={ERDE_R} />
            <path className="mo-erde-tag" d={`M0 ${-ERDE_R} A${ERDE_R} ${ERDE_R} 0 0 ${sonne === "links" ? 0 : 1} 0 ${ERDE_R}Z`} />
            <circle className="mo-erde-rand" r={ERDE_R} />
          </g>
          <text className="mo-text" x={CX} y={CY + ERDE_R + 20}>Erde</text>
          {/* Stellungen */}
          {Array.from({ length: 8 }, (_, i) => {
            const [x, y] = punktAuf(i, sonne);
            const hier = anzeigePos === i;
            if (!editierbar) return hier ? null : <circle key={i} className="mo-marke" cx={x} cy={y} r={3.5} aria-hidden="true" />;
            return (
              <g key={i} data-pos={i} className={"mo-stellung" + (hier ? " hier" : "") + (fehler && hier ? " is-error" : "")} role="radio" aria-checked={input.pos === i}
                aria-label={`Stellung ${i + 1} von 8`} tabIndex={input.pos === i || (input.pos === null && i === 0) ? 0 : -1} onKeyDown={(e) => taste(e, i)}>
                <circle className="mo-treffer" cx={x} cy={y} r={TREFFER} />
                {!hier && <circle className="mo-geist" cx={x} cy={y} r={MOND_R + 1} />}
              </g>
            );
          })}
          {/* der Mond: immer die Seite zur Sonne hell */}
          {mondPunkt && (
            <g className={"mo-mond" + (zieht !== null ? " zieht" : "") + (fehler ? " is-error" : "")} transform={`translate(${mondPunkt[0]} ${mondPunkt[1]})`} aria-hidden="true">
              <circle className="mo-fass" r={MOND_R + 6} />
              <circle className={"mo-dunkel" + (erdschatten ? " finster" : "")} r={MOND_R} />
              {!erdschatten && <path className="mo-hell" d={`M0 ${-MOND_R} A${MOND_R} ${MOND_R} 0 0 ${sonne === "links" ? 0 : 1} 0 ${MOND_R}Z`} />}
              <circle className="mo-rand" r={MOND_R} />
            </g>
          )}
          {mondPunkt && !editierbar && <text className="mo-text klein" x={mondPunkt[0]} y={mondPunkt[1] + MOND_R + 22}>Mond</text>}
        </svg>
        {ansicht === "beides" && (
          <figure className="mo-erde">
            <Himmel pos={erdeSichtbar ? anzeigePos : null} finster={erdschatten} />
            <figcaption>So siehst du den Mond von der Erde aus</figcaption>
            {erdeSichtbar && anzeigePos !== null && nameSichtbar && (hatLuecke || node.stellung !== undefined) && <p className="mo-name" aria-live="polite">{erdschatten ? "Mondfinsternis" : gross(mondName(anzeigePos))}</p>}
          </figure>
        )}
      </div>
      {hatLuecke && <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />}
    </div>
  );
}
