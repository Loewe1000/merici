// Hölzchen umlegen: Hölzchen antippen (es hebt sich), freien Platz antippen, oder ziehen. Alte Plätze bleiben als graue Striche zu sehen.
// Nach „Prüfen“ zeichnet das Brett die gefundenen Symmetrieachsen und dreht auf Wunsch ein Abbild der Figur.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { legeUm, platzEnden, platzWorte, platzZahl, symmetrie, umgelegt, type Achse, type StaebeBrett } from "../../content/knobel/art-staebe";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZiel } from "./useZiel";
import "./staebe.css";

const RAND = 0.4;
const RICHTUNG: Record<Achse, [number, number]> = { senkrecht: [0, 1], waagerecht: [1, 0], steigend: [1, 1], fallend: [1, -1] };

export default function StaebeAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<StaebeBrett>) {
  const svg = useRef<SVGSVGElement>(null), ziel = useZiel(svg), t = useAblauf(), spielt = !!onStand;
  const [gewaehlt, setGewaehlt] = useState<number | null>(null), [zug, setZug] = useState<{ von: number; ueber: number | null; x: number; y: number } | null>(null), [ring, setRing] = useState<number | null>(null), [voll, setVoll] = useState(0);
  const start = useRef<{ nr: number | null; x: number; y: number; zieht: boolean } | null>(null);
  const oben = brett.zeilen - 1, b = brett.spalten - 1 + 2 * RAND, h = oben + 2 * RAND, plaetze = Array.from({ length: platzZahl(brett) }, (_, i) => i);
  const enden = (nr: number) => { const [p, q] = platzEnden(brett, nr); return { x1: p[0], y1: oben - p[1], x2: q[0], y2: oben - q[1] }; }, mitte = (nr: number) => { const e = enden(nr); return { x: (e.x1 + e.x2) / 2, y: (e.y1 + e.y2) / 2 }; };
  const neu = umgelegt(brett, stand.hoelzer), rest = brett.umlegen - neu.length;
  useEffect(() => { if (!spielt) { setGewaehlt(null); setZug(null); setRing(null); } }, [spielt]);
  useEffect(() => { if (gewaehlt !== null && !stand.hoelzer.includes(gewaehlt)) setGewaehlt(null); }, [stand, gewaehlt]);

  /** nächster Platz zu einer Stelle: Abstand zur Strecke, in der Mitte bevorzugt */
  const platzBei = (p: { x: number; y: number }, weit = 0.42): number | null => {
    let beste: number | null = null, kurz = weit;
    for (const nr of plaetze) { const m = mitte(nr), d = Math.abs(p.x - m.x) + Math.abs(p.y - m.y); if (d / 1.2 < kurz) { kurz = d / 1.2; beste = nr; } }
    return beste;
  };
  const lege = (von: number, nach: number) => {
    const s = legeUm(brett, stand, von, nach);
    if (s) { setVoll(0); onStand?.(s); } else if (!stand.hoelzer.includes(nach)) setVoll((n) => n + 1);
  };
  const tippe = (nr: number | null) => {
    if (!spielt || nr === null) { setGewaehlt(null); return; }
    if (stand.hoelzer.includes(nr)) { setGewaehlt(gewaehlt === nr ? null : nr); setVoll(0); return; }
    if (gewaehlt !== null) { lege(gewaehlt, nr); setGewaehlt(null); }
  };
  const runter = (e: PointerEvent<SVGSVGElement>) => { const p = spielt && e.button === 0 ? ziel(e) : null; if (!p) return; e.currentTarget.setPointerCapture(e.pointerId); setRing(null); start.current = { nr: platzBei(p), x: e.clientX, y: e.clientY, zieht: false }; };
  const bewegt = (e: PointerEvent<SVGSVGElement>) => {
    const s = start.current;
    if (!s || s.nr === null || !stand.hoelzer.includes(s.nr) || (!s.zieht && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 8)) return;
    const p = ziel(e);
    s.zieht = true;
    if (p) { setGewaehlt(null); setZug({ von: s.nr, ueber: platzBei(p, 0.6), ...p }); }
  };
  const hoch = (e: PointerEvent<SVGSVGElement>) => { const s = start.current, p = ziel(e); start.current = null; setZug(null); if (!s || !p) return; if (!s.zieht) { tippe(s.nr); return; } const nach = platzBei(p, 0.6); if (nach !== null && nach !== s.nr) lege(s.nr!, nach); };
  const taste = (e: KeyboardEvent) => {
    const um = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (um) {
      e.preventDefault();
      if (ring === null) { setRing(stand.hoelzer[0]); return; }
      const m = mitte(ring);
      const weiter = plaetze.map((nr) => { const q = mitte(nr), vor = (q.x - m.x) * um[0] + (q.y - m.y) * um[1], quer = Math.abs((q.x - m.x) * um[1]) + Math.abs((q.y - m.y) * um[0]); return { nr, vor, d: vor + 2 * quer }; }).filter((q) => q.vor > 0.1).sort((p, q) => p.d - q.d)[0];
      if (weiter) setRing(weiter.nr);
    } else if ((e.key === "Enter" || e.key === " ") && ring !== null) { e.preventDefault(); e.stopPropagation(); tippe(ring); }
    else if (e.key === "Escape" && gewaehlt !== null) { e.preventDefault(); e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); setGewaehlt(null); }
  };

  const zeigt = t !== null && brett.zeigt ? symmetrie(brett, stand.hoelzer) : null, dreht = brett.zeigt?.dreht;
  // erst die Achsen nacheinander, danach die Drehung
  const nachAchsen = dreht ? 0.45 : 0.9, achse = (i: number) => teil(t ?? 0, (i * nachAchsen) / (zeigt?.achsen.length ?? 1), ((i + 1) * nachAchsen) / (zeigt?.achsen.length ?? 1)), drehung = dreht && t !== null ? teil(t, zeigt?.achsen.length ? 0.45 : 0.08, 0.92) : 0;
  const offen = gewaehlt ?? zug?.von ?? null, m = zeigt && { x: zeigt.mitte[0], y: oben - zeigt.mitte[1] };
  return (
    <div className="knb knb-staebe" style={masse(b, h, spielt || imSpiel ? 34 : 0)}>
      <svg
        ref={svg} className="knb-svg" viewBox={`${-RAND} ${-RAND} ${b} ${h}`} role={spielt ? "application" : "img"} tabIndex={spielt ? 0 : undefined}
        aria-label={`Figur aus ${stand.hoelzer.length} Hölzchen.` + (spielt ? " Pfeiltasten wandern von Platz zu Platz, Leertaste nimmt ein Hölzchen und legt es ab." : "")}
        onPointerDown={runter} onPointerMove={bewegt} onPointerUp={hoch} onPointerCancel={() => { start.current = null; setZug(null); }} onKeyDown={spielt ? taste : undefined} onBlur={() => setRing(null)}
      >
        {plaetze.filter((nr) => !stand.hoelzer.includes(nr)).map((nr) => <line key={nr} data-platz={nr} className={"frei" + (brett.hoelzer.includes(nr) ? " alt" : "") + (offen !== null ? " lockt" : "") + (zug?.ueber === nr ? " ueber" : "")} {...enden(nr)} />)}
        {Array.from({ length: brett.spalten * brett.zeilen }, (_, i) => <circle key={i} className="punkt" cx={i % brett.spalten} cy={Math.floor(i / brett.spalten)} r={0.055} />)}
        {stand.hoelzer.map((nr) => { const { x, y } = mitte(nr), quer = enden(nr).y1 === enden(nr).y2; return (
          <g key={nr} data-holz={nr} className={"holz" + (gewaehlt === nr ? " gewaehlt" : "") + (zug?.von === nr ? " leer" : "") + (neu.includes(nr) ? " neu" : "")} transform={`translate(${x} ${y})${quer ? "" : " rotate(90)"}`}>
            <rect x={-0.43} y={-0.075} width={0.86} height={0.15} rx={0.06} /><path d="M-.34 -.02H.2M-.1 .03H.34" />
          </g>
        ); })}
        {zug && <g className="holz gezogen" transform={`translate(${zug.x} ${zug.y})${zug.ueber !== null && enden(zug.ueber).x1 === enden(zug.ueber).x2 ? " rotate(90)" : ""}`}><rect x={-0.45} y={-0.085} width={0.9} height={0.17} rx={0.06} /></g>}
        {ring !== null && <circle className="ring" cx={mitte(ring).x} cy={mitte(ring).y} r={0.24} />}
        {m && zeigt.achsen.map((a, i) => { const [dx, dy] = RICHTUNG[a], lang = (dx && dy ? 1.75 : 1.95) * achse(i) * (brett.spalten - 1) / 3 / Math.max(1, Math.hypot(dx, dy) * 0.78); return <line key={a} className="achse" x1={m.x - dx * lang} y1={m.y + dy * lang} x2={m.x + dx * lang} y2={m.y - dy * lang} />; })}
        {m && drehung > 0 && (
          <g className="drehbild" opacity={drehung >= 1 ? 0 : 1}>
            <g transform={`rotate(${-(360 / dreht!) * drehung} ${m.x} ${m.y})`}>{stand.hoelzer.map((nr) => <line key={nr} {...enden(nr)} />)}</g>
          </g>
        )}
        {m && dreht && drehung > 0 && <circle className="drehpunkt" cx={m.x} cy={m.y} r={0.09} />}
      </svg>
      {(spielt || imSpiel) && <p key={voll} className={"rest" + (voll ? " voll" : "") + (spielt ? "" : " aus")} aria-live="polite">{rest > 0 ? `noch ${rest} Hölzchen` : voll ? "Mehr Hölzchen darfst du nicht umlegen" : "kein Hölzchen mehr übrig"}</p>}
      <span className="visually-hidden" aria-live="polite">{ring === null ? "" : `${stand.hoelzer.includes(ring) ? "" : "leerer Platz: "}${platzWorte(brett, ring).replace(/^das /, "")}${gewaehlt === ring ? ", gewählt" : ""}`}</span>
    </div>
  );
}
