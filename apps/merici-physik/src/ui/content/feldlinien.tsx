// Feldlinienbilder (t: "feldlinien"): Stabmagnet, Hufeisen, Erde, Spule, gerader Leiter, Plattenkondensator, Punktladungen.
// Drei Aufgaben: ein Bild aus mehreren wählen (bild), Richtungsmarken an markierten Feldlinien setzen (richtung: antippen wechselt die Richtung),
// Kompassnadeln in Feldrichtung drehen (kompass: Nadel antippen = 45° weiter, ziehen = frei drehen in 15°-Schritten, Knöpfe ↺ ↻ = 15°).
// Geometrie und Prüfung: content/physik/feldGeo.ts und feldcheck.ts. Die Lösung erscheint nie vor der Lösungsansicht.
import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { RotateCcw, RotateCw } from "lucide-react";
import type { FeldGap, FeldlinienContent, FeldQuelle, GapInput } from "../../content";
import { feldLeer, feldSolution } from "../../content/physik/feldcheck";
import { FELD_B, FELD_H, feldKoerper, feldLinien, linienLaenge, linienMarke, type P } from "../../content/physik/feldGeo";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import "./zeichnen.css";

type FeldInput = Extract<GapInput, { kind: "feldlinien" }>;
const NO_GAP: FeldGap = { gap: "feldlinien", modus: "richtung", markiert: [], soll: [] };

const pfad = (pts: readonly P[]) => pts.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ");
/** Erdbild ohne Rahmen und Fläche: die Erde steht frei, die Beschriftung N und S sitzt im Kreis */
const ERDE_FLAECHE = { fill: "transparent", stroke: "none" } as const;
const winkelSvg = (tx: number, ty: number) => (Math.atan2(ty, tx) * 180) / Math.PI;

// ---------------------------------------------------------------------------
// Körper der Quelle

function Koerper({ q }: { q: FeldQuelle }) {
  const k = feldKoerper(q);
  return (
    <g aria-hidden="true">
      {k.huf && <path className="fl-draht" d={pfad(k.huf)} style={{ strokeWidth: 28, stroke: "var(--draw-aux)", strokeLinejoin: "round", strokeLinecap: "butt" }} />}
      {k.kreis && <circle className="fl-erde" cx={k.kreis.x} cy={k.kreis.y} r={k.kreis.r} />}
      {k.rechtecke.map((r, i) => (
        q.art === "kondensator"
          ? <g key={i}><rect className={"fl-platte " + (r.pol === "+" ? "plus" : "minus")} x={r.x} y={r.y} width={r.b} height={r.h} rx={2} /><text className="fl-text" x={r.x + r.b + 18} y={r.y + r.h / 2} style={{ fill: "var(--ink)" }}>{r.pol === "+" ? "+" : "−"}</text></g>
          : <g key={i}><rect className={r.pol === "N" ? "fl-magnet-n" : "fl-magnet-s"} x={r.x} y={r.y} width={r.b} height={r.h} /><text className="fl-text" x={r.x + r.b / 2} y={r.y + r.h / 2}>{r.pol}</text></g>
      ))}
      {k.punkte.map((p, i) => (q.art === "erde"
        ? <text key={i} className="fl-text dunkel" x={p.x} y={p.y}>{p.text}</text>
        : <g key={i}><circle className={"fl-ladung " + (p.text === "+" ? "plus" : "minus")} cx={p.x} cy={p.y} r={14} /><text className="fl-text" x={p.x} y={p.y}>{p.text}</text></g>))}
      {k.spule && <Spule s={k.spule} />}
      {k.leiter && (
        <g>
          <circle className="fl-leiter" cx={k.leiter.x} cy={k.leiter.y} r={15} />
          {k.leiter.strom === "heraus"
            ? <circle cx={k.leiter.x} cy={k.leiter.y} r={5} fill="var(--ink)" />
            : <path d={`M ${k.leiter.x - 8} ${k.leiter.y - 8} L ${k.leiter.x + 8} ${k.leiter.y + 8} M ${k.leiter.x - 8} ${k.leiter.y + 8} L ${k.leiter.x + 8} ${k.leiter.y - 8}`} stroke="var(--ink)" strokeWidth={3.2} strokeLinecap="round" />}
        </g>
      )}
    </g>
  );
}

function Spule({ s }: { s: { x: number; y: number; b: number; h: number; vorne: "oben" | "unten" } }) {
  const n = 8, dx = s.b / n;
  const hoch = s.vorne === "oben";
  return (
    <g>
      <rect className="fl-spule" x={s.x} y={s.y} width={s.b} height={s.h} rx={6} />
      {Array.from({ length: n }, (_, i) => {
        const x = s.x + dx * (i + 0.5);
        const y1 = hoch ? s.y + s.h - 6 : s.y + 6, y2 = hoch ? s.y + 6 : s.y + s.h - 6;
        return (
          <g key={i}>
            <line className="fl-wicklung" x1={x} y1={y1} x2={x} y2={y2} />
            <path d={`M ${x - 5} ${y2 + (hoch ? 9 : -9)} L ${x} ${y2} L ${x + 5} ${y2 + (hoch ? 9 : -9)}`} className="fl-wicklung" />
          </g>
        );
      })}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Feldlinienbild

interface Marke { k: number; wert: 0 | 1 | -1; richtig?: boolean }

function FeldBild({ q, mitRichtung, umgekehrt, spitze = 1, marken, onMarke, markeFehler, children }: {
  q: FeldQuelle;
  /** Pfeilspitzen auf allen Linien in Feldrichtung */
  mitRichtung: boolean;
  /** Pfeilspitzen gegen die Feldrichtung (falsches Bild zur Auswahl) */
  umgekehrt?: boolean;
  /** Größe der Pfeilspitzen (1 = 17 Einheiten lang); in kleinen Vorschaubildern größer, damit sie mindestens etwa 14 Pixel lang bleiben */
  spitze?: number;
  marken?: Marke[];
  onMarke?: (i: number) => void;
  markeFehler?: boolean;
  children?: React.ReactNode;
}) {
  const linien = useMemo(() => feldLinien(q), [q]);
  return (
    <>
      <rect className="fl-flaeche" x={0} y={0} width={FELD_B} height={FELD_H} rx={8} style={q.art === "erde" ? ERDE_FLAECHE : undefined} />
      {linien.map((l, i) => <path key={i} className="fl-linie" d={pfad(l.pts)} />)}
      <Koerper q={q} />
      {mitRichtung && linien.map((l, i) => {
        if (linienLaenge(l.pts) < 50) return null;
        const m = linienMarke(l.pts);
        const f = umgekehrt ? -l.dir : l.dir;
        const w = winkelSvg(m.tx * f, m.ty * f);
        return <polygon key={"r" + i} className="fl-pfeilspitze" points="10,0 -7,6.5 -7,-6.5" transform={`translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) rotate(${w.toFixed(1)}) scale(${spitze})`} />;
      })}
      {marken?.map((mk, i) => {
        const l = linien[mk.k];
        if (!l) return null;
        const m = linienMarke(l.pts);
        const w = winkelSvg(m.tx * (mk.wert || 1), m.ty * (mk.wert || 1));
        return (
          <g key={"m" + i} className={"fl-marke" + (mk.wert ? " gesetzt" : "") + (markeFehler ? " is-error" : "")} role={onMarke ? "button" : undefined} tabIndex={onMarke ? 0 : undefined}
            aria-label={`Richtungsmarke ${i + 1}: ${mk.wert ? "gesetzt" : "noch offen"}. Antippen wechselt die Richtung.`}
            onClick={onMarke ? () => onMarke(i) : undefined}
            onKeyDown={onMarke ? (event: KeyboardEvent) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onMarke(i); } } : undefined}>
            <circle className="fl-treffer" cx={m.x} cy={m.y} r={30} />
            <circle className="fl-marke-kreis" cx={m.x} cy={m.y} r={19} />
            {mk.wert
              ? <polygon className="fl-marke-pfeil" points="12,0 -8,8 -8,-8" transform={`translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) rotate(${w.toFixed(1)})`} />
              : <text className="fl-marke-text" x={m.x} y={m.y}>?</text>}
          </g>
        );
      })}
      {children}
    </>
  );
}

function Nadel({ x, y, winkel, nr, gewaehlt, offen, loesung }: { x: number; y: number; winkel: number; nr: number; gewaehlt: boolean; offen: boolean; loesung?: boolean }) {
  return (
    <g className={"fl-nadel" + (gewaehlt ? " gewaehlt" : "") + (loesung ? " is-loesung" : "")} transform={`translate(${x} ${y})`} opacity={offen ? 0.7 : 1}>
      <circle className="fl-treffer" r={34} />
      <circle className="fl-nadel-ring" r={23} style={{ fillOpacity: 0.82 }} />
      <g transform={`rotate(${-winkel})`}>
        <polygon className="fl-nadel-n" points="19,0 0,-6.5 0,6.5" />
        <polygon className="fl-nadel-s" points="-19,0 0,-6.5 0,6.5" />
        <circle r={2.4} fill="var(--ink)" />
      </g>
      <text className="fl-nadel-nr" x={0} y={-36}>{nr}</text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Knoten

export function FeldlinienView({ node }: { node: FeldlinienContent }) {
  const gap = node.draw ?? NO_GAP;
  const view = useGap(gap, feldLeer(gap) as FeldInput);
  const [gewaehlt, setGewaehlt] = useState(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ i: number; bewegt: boolean } | null>(null);
  const editierbar = !!node.draw && view.editable;
  const loesung = !!node.draw && view.mode === "solution" && !view.ownCorrect;
  const eingabe = loesung ? feldSolution(gap) : view.input;
  const fehler = !!node.draw && view.mark === "error" && view.mode === "edit";
  const q = gap.quelle ?? node.quelle;

  // --- Bild wählen
  if (node.draw && gap.modus === "bild") {
    const bilder = gap.bilder ?? [];
    return (
      <div className={"ct-feld" + markClass(view)} data-gap={view.index >= 0 ? view.index : undefined}>
        <div className={"fl-bilder" + markClass(view)} role="radiogroup" aria-label="Feldlinienbild wählen">
          {bilder.map((b, i) => (
            <button key={i} type="button" role="radio" aria-checked={eingabe.index === i} disabled={!editierbar && !loesung && view.mode === "edit"}
              className={"fl-bild" + (eingabe.index === i ? " gewaehlt" : "") + (loesung && i === gap.richtig ? " richtig" : "")}
              aria-label={`Bild ${i + 1}`}
              onClick={() => { if (editierbar) { view.activate(); view.set({ kind: "feldlinien", index: i, richtung: [], winkel: [] }); } }}>
              <svg className="ct-svg fl-svg" viewBox={`0 0 ${FELD_B} ${FELD_H}`} aria-hidden="true"><FeldBild q={b} mitRichtung umgekehrt={b.umgekehrt} spitze={1.7} /></svg>
              <span className="fl-bild-nr">Bild {i + 1}</span>
            </button>
          ))}
        </div>
        <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />
        {node.caption && <p className="pb-caption">{node.caption}</p>}
      </div>
    );
  }
  if (!q) return null;

  // --- Richtung ergänzen
  const marken: Marke[] | undefined = node.draw && gap.modus === "richtung" ? (gap.markiert ?? []).map((k, i) => ({ k, wert: (eingabe.richtung[i] ?? 0) as 0 | 1 | -1 })) : undefined;
  const wechsel = (i: number) => {
    if (!editierbar) return;
    view.activate();
    const next = [...(view.input.richtung.length === (gap.markiert?.length ?? 0) ? view.input.richtung : (gap.markiert ?? []).map(() => 0))] as (0 | 1 | -1)[];
    next[i] = next[i] === 1 ? -1 : 1;
    view.set({ kind: "feldlinien", index: null, richtung: next, winkel: [] });
  };

  // --- Kompassnadeln
  const kompass = node.draw && gap.modus === "kompass";
  const nadeln = kompass ? (gap.nadeln ?? []) : node.nadeln ?? [];
  const winkelVon = (i: number): number | null => (kompass ? (eingabe.winkel[i] ?? null) : node.nadeln?.[i]?.winkel ?? 0);
  const setWinkel = (i: number, w: number) => {
    const next = [...(view.input.winkel.length === nadeln.length ? view.input.winkel : nadeln.map(() => null))];
    next[i] = ((Math.round(w / 15) * 15) % 360 + 360) % 360;
    view.set({ kind: "feldlinien", index: null, richtung: [], winkel: next });
  };
  const punkt = (event: PointerEvent<SVGSVGElement>): P | null => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r || !r.width) return null;
    return [((event.clientX - r.left) / r.width) * FELD_B, ((event.clientY - r.top) / r.height) * FELD_H];
  };
  const handlers = kompass && editierbar ? {
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
      const p = punkt(event);
      if (!p) return;
      let best = -1, bd = 40;
      nadeln.forEach((n, i) => { const d = Math.hypot(n.x - p[0], n.y - p[1]); if (d < bd) { bd = d; best = i; } });
      if (best < 0) return;
      event.preventDefault();
      try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* weiter */ }
      svgRef.current?.focus({ preventScroll: true });
      view.activate();
      setGewaehlt(best);
      drag.current = { i: best, bewegt: false };
    },
    onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
      const d = drag.current, p = punkt(event);
      if (!d || !p) return;
      const n = nadeln[d.i]!;
      if (Math.hypot(p[0] - n.x, p[1] - n.y) < 12) return;
      d.bewegt = true;
      setWinkel(d.i, (Math.atan2(-(p[1] - n.y), p[0] - n.x) * 180) / Math.PI);
    },
    onPointerUp: () => {
      const d = drag.current;
      drag.current = null;
      if (d && !d.bewegt) { const alt = winkelVon(d.i); setWinkel(d.i, alt === null ? 90 : alt + 45); }
    },
    onPointerCancel: () => { drag.current = null; },
    onKeyDown: (event: KeyboardEvent<SVGSVGElement>) => {
      if (event.key === "Tab") return;
      const alt = winkelVon(gewaehlt) ?? 90;
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") { event.preventDefault(); view.activate(); setWinkel(gewaehlt, alt + 15); }
      else if (event.key === "ArrowRight" || event.key === "ArrowDown") { event.preventDefault(); view.activate(); setWinkel(gewaehlt, alt - 15); }
      else if (event.key === "+" || event.key === "=") { event.preventDefault(); setGewaehlt((gewaehlt + 1) % nadeln.length); }
    },
  } : {};
  const drehen = (schritt: number) => { view.activate(); setWinkel(gewaehlt, (winkelVon(gewaehlt) ?? 90) + schritt); };

  return (
    <div className={"ct-feld" + (node.draw ? markClass(view) : "")} data-gap={node.draw && view.index >= 0 ? view.index : undefined}>
      <svg
        ref={svgRef}
        className="ct-svg fl-svg"
        viewBox={`0 0 ${FELD_B} ${FELD_H}`}
        style={{ touchAction: kompass && editierbar ? "none" : undefined, maxWidth: q.art === "erde" ? 380 : undefined }}
        role={kompass && editierbar ? "application" : "img"}
        tabIndex={kompass && editierbar ? 0 : undefined}
        aria-label={kompass ? "Feldlinienbild mit Kompassnadeln. Nadel antippen oder ziehen, Pfeiltasten drehen die gewählte Nadel." : "Feldlinienbild"}
        {...handlers}
      >
        <FeldBild q={q} mitRichtung={!node.draw || (gap.modus !== "richtung" && gap.modus !== "kompass")} marken={marken} onMarke={editierbar ? wechsel : undefined} markeFehler={fehler}>
          {nadeln.map((n, i) => {
            const w = winkelVon(i);
            return <Nadel key={i} x={n.x} y={n.y} winkel={w ?? 90} nr={i + 1} gewaehlt={!!kompass && editierbar && gewaehlt === i} offen={!!kompass && w === null} loesung={loesung} />;
          })}
        </FeldBild>
      </svg>
      {kompass && editierbar && (
        <div className="fl-knoepfe" role="group" aria-label={`Nadel ${gewaehlt + 1} drehen`}>
          <button type="button" className="pb-chip" aria-label="Nadel um 15 Grad gegen den Uhrzeigersinn drehen" onClick={() => drehen(15)}><RotateCcw size={18} aria-hidden="true" /><span>15°</span></button>
          <button type="button" className="pb-chip" aria-label="Nadel um 15 Grad mit dem Uhrzeigersinn drehen" onClick={() => drehen(-15)}><RotateCw size={18} aria-hidden="true" /><span>15°</span></button>
        </div>
      )}
      {node.draw && <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />}
      {node.caption && <p className="pb-caption">{node.caption}</p>}
      {kompass && <p className="ze-hinweis">Der rote Teil der Nadel ist ihr Nordpol.</p>}
    </div>
  );
}
