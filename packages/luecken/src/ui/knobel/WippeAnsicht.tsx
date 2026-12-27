// Brettart „wippe“: Turm antippen, dann Platz antippen, oder den obersten Stein ziehen. Die Wippe kippt sofort in drei Stufen. Wo am Anfang mehr
// Steine lagen, bleibt ein Umriss. Nach „Prüfen“ schwingt sie aus, dann leuchten höchster Turm und Spannweite auf, bis zur ersten falschen Bedingung.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { hoechste, schiebeStein, spannweite, tuerme, uebergewicht, type WippeBrett } from "../../content/knobel/art-wippe";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { Zeichnung } from "./ZahlenPult";
import "./wippe.css";

const neigung = (u: number): number => Math.sign(u) * (u === 0 ? 0 : Math.abs(u) <= 2 ? 2.6 : Math.abs(u) <= 5 ? 5 : 7.4);

export default function WippeAnsicht({ brett, stand, onStand }: BrettProps<WippeBrett>) {
  const t = useAblauf(), spielt = !!onStand, { plaetze: P, mittel, pfeil } = brett, anfang = tuerme(brett.steine, P), jetzt = tuerme(stand.lage, P);
  const [gewaehlt, setGewaehlt] = useState<number | null>(null), [zug, setZug] = useState<{ von: number; dx: number; dy: number; nach: number } | null>(null);
  const start = useRef<{ platz: number; x: number; y: number; zieht: boolean } | null>(null);
  useEffect(() => { if (!spielt) { setGewaehlt(null); setZug(null); } }, [spielt]);
  const u = uebergewicht(brett, stand.lage), hoch = hoechste(stand.lage, P), gerade = u === 0, turmPasst = pfeil === undefined || (hoch.length === 1 && hoch[0] === pfeil);
  // Schwingen: läuft in Ruhe auf die Neigung zu
  const pendel = t === null || t >= 0.45 ? 0 : Math.sin(t * 34) * 5 * (1 - t / 0.45), winkel = neigung(u) + pendel;
  const turmDa = t !== null && gerade ? teil(t, 0.45, 0.6) : 0, spanneDa = t !== null && gerade && turmPasst && brett.spanne ? teil(t, 0.65, 0.95) : 0;
  const schiebe = (von: number, nach: number) => {
    setGewaehlt(null);
    // zuerst der Stein, der hier neu ist: so führt Zurückschieben wieder zum alten Stand
    const da = stand.lage.flatMap((p, i) => (p === von ? [i] : [])), stein = da.find((i) => brett.steine[i] !== von) ?? da[0];
    if (stein === undefined || von === nach) return;
    const neu = schiebeStein(brett, stand, stein, nach);
    if (neu !== stand) onStand?.(neu);
  };
  const tippe = (p: number) => { if (!spielt) return; if (gewaehlt === null) { if (jetzt[p]) setGewaehlt(p); } else if (gewaehlt === p) setGewaehlt(null); else schiebe(gewaehlt, p); };

  return (
    <div className="knb knb-mitpult knb-wippe">
      <Zeichnung lesen={290} rolle={spielt ? "group" : "img"} start={{ b: 366, h: 320 }} name={`Wippe, ${gerade ? "im Gleichgewicht" : `sie kippt nach ${u > 0 ? "rechts" : "links"}`}. Steine auf ${[...stand.lage].sort((a, b) => a - b).join(", ")}. Drehpunkt unter der ${mittel}.`}>
        {({ b, h }) => {
          const s = Math.min(108, (b - 8) / P), links = (b - s * P) / 2, x = (p: number) => links + (p - 0.5) * s, brettH = Math.min(38, Math.max(26, s * 0.5));
          const arm = Math.max(x(mittel) - links, b - links - x(mittel)), hub = arm * Math.sin((7.4 * Math.PI) / 180), klammer = brett.spanne ? 30 : 6, stein = Math.min(s * 0.62, (h - hub * 1.5 - brettH - klammer - 26) / 6);
          const bockH = hub + 10, frei = h - bockH - 6 - brettH - 6 * stein - klammer - 26, oben = klammer + 26 + 6 * stein + Math.max(0, frei * 0.45), dreh = { x: x(mittel), y: oben + brettH }, boden = dreh.y + bockH;
          const platzUnter = (e: { clientX: number }, ziel: Element) => Math.max(1, Math.min(P, Math.ceil((e.clientX - ziel.closest("svg")!.getBoundingClientRect().left - links) / s)));
          const runter = (e: PointerEvent<SVGRectElement>, platz: number) => { if (!spielt || e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); start.current = { platz, x: e.clientX, y: e.clientY, zieht: false }; };
          const bewegt = (e: PointerEvent<SVGRectElement>) => {
            const z = start.current;
            if (!z || !jetzt[z.platz] || (!z.zieht && Math.hypot(e.clientX - z.x, e.clientY - z.y) < 7)) return;
            z.zieht = true; setGewaehlt(null); setZug({ von: z.platz, dx: e.clientX - z.x, dy: e.clientY - z.y, nach: platzUnter(e, e.currentTarget) });
          };
          const los = (e: PointerEvent<SVGRectElement>) => { const z = start.current; start.current = null; setZug(null); if (!z) return; if (z.zieht) schiebe(z.platz, platzUnter(e, e.currentTarget)); else tippe(z.platz); };
          const Stein = ({ p, i, klasse }: { p: number; i: number; klasse: string }) => <rect className={`stein ${klasse}`} x={x(p) - s * 0.42} y={oben - (i + 1) * stein + 1} width={s * 0.84} height={stein - 2} rx={Math.min(9, stein * 0.28)} />;
          const spW = spannweite(stand.lage), erster = Math.min(...stand.lage), letzter = Math.max(...stand.lage), hoechst = Math.max(...jetzt), spanneY = oben - Math.max(hoechst, ...anfang) * stein - (pfeil === undefined ? 14 : 44), fuss = (p: number) => oben - (p === pfeil ? Math.max(jetzt[p], anfang[p]) * stein + 32 : jetzt[p] * stein + 5);
          return (
            <>
              <line className="boden" x1={links} x2={b - links} y1={boden} y2={boden} />
              <path className="bock" d={`M${dreh.x} ${dreh.y}L${dreh.x + bockH * 0.72} ${boden}H${dreh.x - bockH * 0.72}Z`} />
              <g className={t !== null && t < 0.45 ? "brett" : "brett weich"} style={{ transform: `rotate(${winkel}deg)`, transformOrigin: `${dreh.x}px ${dreh.y}px` }}>
                <rect className="balken" x={links} y={oben} width={s * P} height={brettH} rx={7} />
                {Array.from({ length: P }, (_, i) => i + 1).map((p) => (
                  <g key={p}>
                    {(gewaehlt !== null && gewaehlt !== p) || zug?.nach === p ? <rect className={"ziel" + (zug?.nach === p ? " hier" : "")} x={x(p) - s * 0.46} y={oben - (jetzt[p] + 1) * stein} width={s * 0.92} height={stein} rx={Math.min(9, stein * 0.28)} /> : null}
                    <text className={p === pfeil ? "zahl gesucht" : "zahl"} x={x(p)} y={oben + brettH / 2} fontSize={brettH * 0.62} textAnchor="middle" dominantBaseline="central">{p}</text>
                    {Array.from({ length: Math.max(0, anfang[p] - jetzt[p]) }, (_, i) => <Stein key={`u${i}`} p={p} i={jetzt[p] + i} klasse="umriss" />)}
                    {Array.from({ length: jetzt[p] }, (_, i) => { const obenauf = i === jetzt[p] - 1; return (zug?.von === p && obenauf) ? null : <g key={i} transform={gewaehlt === p && obenauf ? `translate(0 ${-stein * 0.28})` : undefined}><Stein p={p} i={i} klasse={(i >= anfang[p] ? "neu" : "") + (gewaehlt === p && obenauf ? " gewaehlt" : "")} /></g>; })}
                    {turmDa > 0 && hoch.includes(p) && <rect className={"turm" + (turmPasst ? "" : " daneben")} opacity={turmDa} x={x(p) - s * 0.47} y={oben - hoechst * stein - 3} width={s * 0.94} height={hoechst * stein + 4} rx={8} />}
                  </g>
                ))}
                {pfeil !== undefined && <path className="pfeil" transform={`translate(${x(pfeil)} ${oben - Math.max(jetzt[pfeil], anfang[pfeil]) * stein - 8})`} d="M0 0L-8 -10H-3V-20H3V-10H8Z" />}
                {spanneDa > 0 && <g className="spanne" opacity={spanneDa}><path d={`M${x(erster)} ${fuss(erster)}V${spanneY}H${x(letzter)}V${fuss(letzter)}`} /><rect x={(x(erster) + x(letzter)) / 2 - 17} y={spanneY - 12} width={34} height={24} rx={7} /><text x={(x(erster) + x(letzter)) / 2} y={spanneY + 0.5} fontSize={18} textAnchor="middle" dominantBaseline="central">{spW}</text></g>}
              </g>
              {zug && <rect className="stein neu gezogen" x={x(zug.von) - s * 0.42 + zug.dx} y={oben - jetzt[zug.von] * stein + zug.dy} width={s * 0.84} height={stein - 2} rx={Math.min(9, stein * 0.28)} />}
              {spielt && Array.from({ length: P }, (_, i) => i + 1).map((p) => (
                <rect key={p} className="griff" x={x(p) - s / 2} y={0} width={s} height={oben + brettH + 10} role="button" tabIndex={0} aria-pressed={gewaehlt === p} aria-label={`Platz ${p}: ${jetzt[p]} ${jetzt[p] === 1 ? "Stein" : "Steine"}${gewaehlt !== null && gewaehlt !== p ? ", Stein hierher legen" : ""}`}
                  onPointerDown={(e) => runter(e, p)} onPointerMove={bewegt} onPointerUp={los} onPointerCancel={() => { start.current = null; setZug(null); }}
                  onKeyDown={(e: KeyboardEvent) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopPropagation(); tippe(p); }} />
              ))}
            </>
          );
        }}
      </Zeichnung>
    </div>
  );
}
