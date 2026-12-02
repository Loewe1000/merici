// Strahlengang (t: "strahlengang"): Lichtwege zeichnen auf einem Raster in Kästchen (y nach oben): Spiegel, Brechung, Schatten, Lochkamera, Linsen.
// Bedienung (iPad zuerst, alles durch Antippen): Lichtweg in der Leiste wählen, dann nacheinander die Punkte antippen (Anfang, Knick, Ende). Die Punkte
// rasten an markierten Stellen (Auftreffpunkt, Brennpunkt, Linsenmitte, Gegenstandsspitze, Lichtquelle) und an der Linsenebene, sonst im Raster.
// Einen gesetzten Punkt kann man ziehen. Geprüft wird nie hier, sondern mit „Prüfen“ (content/physik/strahlen.ts); die Lösung erscheint nur in der Lösungsansicht.
import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import type { GapInput, Punkt2, StrahlGap, StrahlengangContent, StrahlSzene } from "../../content";
import { strahlLeer, strahlSolution } from "../../content/physik/strahlen";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import { arrowHeadPath } from "@schule/luecken/src/ui/content/arrow";
import { nameGlyphs } from "@schule/luecken/src/ui/content/mathName";
import { clamp } from "@schule/luecken/src/ui/content/geometry";
import "./schaltung.css";
import "./kleinformate.css";

/** Höhe des Rasters auf dem Bildschirm (px, ungefähr): so liegen Werkzeuge und Hinweis auch auf dem iPad (quer) noch über der Falz */
const RASTER_HOEHE = 340;

type StrahlInput = Extract<GapInput, { kind: "strahlengang" }>;
const NO_GAP: StrahlGap = { gap: "strahlengang", ziele: [] };
const FARBE = (f: 1 | 2 | 3 | "grau" | undefined) => (f === 2 ? " f2" : f === 3 ? " f3" : f === "grau" ? " fg" : " f1");

/** Name mit Strich als Index/Strich: "F′" bleibt, "L₁" bleibt; Buchstaben kursiv */
const Beschriftung = ({ text, x, y, anchor = "middle", size = 19 }: { text: string; x: number; y: number; anchor?: "start" | "middle" | "end"; size?: number }) => (
  <text className="st-name" x={x} y={y} textAnchor={anchor} dominantBaseline="central" fontSize={size}>
    {[...text].map((ch, i) => (/[A-Za-zα-ωΑ-Ω]/.test(ch) ? <tspan key={i} className="mm-name">{nameGlyphs(ch)}</tspan> : ch))}
  </text>
);

export function StrahlengangView({ node }: { node: StrahlengangContent }) {
  const sz: StrahlSzene = node.szene;
  const gap = node.draw ?? NO_GAP;
  const view = useGap(gap, strahlLeer(gap) as StrahlInput);
  const nZ = gap.ziele.length, nP = gap.punkte?.length ?? 0;
  const roh = view.input;
  const wege: Punkt2[][] = gap.ziele.map((_, i) => roh.wege?.[i] ?? []);
  const punkte: (Punkt2 | null)[] = (gap.punkte ?? []).map((_, j) => roh.punkte?.[j] ?? null);
  const loesungAn = !!node.draw && view.mode === "solution" && !view.ownCorrect;
  const editierbar = !!node.draw && view.editable && !loesungAn;
  const fehler = !!node.draw && view.mark === "error" && view.mode === "edit";
  const sol = loesungAn ? strahlSolution(gap) : null;
  const zeigWege = sol ? sol.wege : wege;
  const zeigPunkte = sol ? sol.punkte : punkte;

  const C = clamp(Math.floor(520 / Math.max(sz.breite, 1)), 26, 40);
  const W = sz.breite * C, H = sz.hoehe * C;
  const X = (x: number) => x * C, Y = (y: number) => (sz.hoehe - y) * C;
  const snap = sz.snap ?? 0.5;
  const svgRef = useRef<SVGSVGElement>(null);
  const [aktiv, setAktiv] = useState(0);
  const drag = useRef<{ i: number; k: number } | null>(null);

  const vollstaendig = (i: number) => i < nZ ? wege[i]!.length >= gap.ziele[i]!.pfad.length : !!punkte[i - nZ];
  const set = (w: Punkt2[][], p: (Punkt2 | null)[]) => { view.activate(); view.set({ kind: "strahlengang", wege: w, punkte: p }); };
  const zuKaestchen = (ev: PointerEvent<SVGSVGElement>): Punkt2 | null => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r || !r.width) return null;
    return [((ev.clientX - r.left) / r.width * W) / C, sz.hoehe - ((ev.clientY - r.top) / r.height * H) / C];
  };
  /** Rastung: markierte Punkte zuerst, dann Linsenebene (nur x), sonst Raster */
  const rastern = (p: Punkt2): Punkt2 => {
    for (const a of sz.anker ?? []) if (Math.hypot(a[0] - p[0], a[1] - p[1]) <= 0.8) return [a[0], a[1]];
    let x = Math.round(p[0] / snap) * snap, y = Math.round(p[1] / snap) * snap;
    if (sz.linse && Math.abs(p[0] - sz.linse.x) <= 0.45) x = sz.linse.x;
    return [Number(clamp(x, 0, sz.breite).toFixed(3)), Number(clamp(y, 0, sz.hoehe).toFixed(3))];
  };
  const weiter = (fertig: number, w: Punkt2[][], p: (Punkt2 | null)[]) => {
    const voll = (i: number) => (i < nZ ? w[i]!.length >= gap.ziele[i]!.pfad.length : !!p[i - nZ]);
    if (!voll(fertig)) return;
    for (let s = 1; s <= nZ + nP; s++) { const k = (fertig + s) % (nZ + nP); if (!voll(k)) { setAktiv(k); return; } }
  };

  const onDown = (ev: PointerEvent<SVGSVGElement>) => {
    if (!editierbar || nZ + nP === 0) return;
    const pt = zuKaestchen(ev);
    if (!pt) return;
    ev.preventDefault();
    try { ev.currentTarget.setPointerCapture?.(ev.pointerId); } catch { /* weiter */ }
    svgRef.current?.focus({ preventScroll: true });
    view.activate();
    const i = aktiv < nZ + nP ? aktiv : 0;
    // vorhandenen Punkt des gewählten Lichtwegs greifen (ziehen)
    if (i < nZ) {
      const w = wege[i]!;
      let k = -1, bd = 0.75;
      w.forEach((q, j) => { const d = Math.hypot(q[0] - pt[0], q[1] - pt[1]); if (d < bd) { bd = d; k = j; } });
      if (k >= 0) { drag.current = { i, k }; return; }
    }
    const q = rastern(pt);
    if (i < nZ) {
      const n = gap.ziele[i]!.pfad.length;
      const w = wege.map((x) => [...x]);
      if (w[i]!.length >= n) w[i]![n - 1] = q; else w[i]!.push(q);
      set(w, punkte);
      weiter(i, w, punkte);
      if (w[i]!.length >= n) drag.current = { i, k: n - 1 };
    } else {
      const p = [...punkte];
      p[i - nZ] = q;
      set(wege, p);
      weiter(i, wege, p);
      drag.current = null;
    }
  };
  const onMove = (ev: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const pt = zuKaestchen(ev);
    if (!pt) return;
    const q = rastern(pt);
    const w = wege.map((x) => [...x]);
    const alt = w[d.i]![d.k];
    if (!alt || (alt[0] === q[0] && alt[1] === q[1])) return;
    w[d.i]![d.k] = q;
    set(w, punkte);
  };
  const onUp = () => { drag.current = null; };

  const loeschen = () => {
    view.activate();
    if (aktiv < nZ) { const w = wege.map((x) => [...x]); w[aktiv] = []; set(w, punkte); }
    else { const p = [...punkte]; p[aktiv - nZ] = null; set(wege, p); }
  };

  // ---- Zeichnen der Szene
  const linie = (l: NonNullable<StrahlSzene["linien"]>[number], n: number): ReactNode => {
    const a: Punkt2 = [X(l.von[0]), Y(l.von[1])], b: Punkt2 = [X(l.bis[0]), Y(l.bis[1])];
    if (l.art === "spiegel") {
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      // Rückseite rechts von von→bis (im Bild y nach unten): Normale (−dy, dx) zeigt im Bild nach links/oben, die Schraffur nach unten rechts
      const nx = -dy / len, ny = dx / len;
      const striche = Math.floor(len / 14);
      return (
        <g key={"l" + n}>
          <line className="st-spiegel" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
          {Array.from({ length: striche }, (_, k) => { const t = (k + 0.5) / striche; const px = a[0] + dx * t, py = a[1] + dy * t; return <line key={k} className="st-schraffur" x1={px} y1={py} x2={px - nx * 10 - (dx / len) * 6} y2={py - ny * 10 - (dy / len) * 6} />; })}
          {l.name && <Beschriftung text={l.name} x={b[0] - 8} y={b[1] + 24} anchor="end" />}
        </g>
      );
    }
    return (
      <g key={"l" + n}>
        <line className={"st-linie " + l.art} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
        {l.name && <Beschriftung text={l.name} x={b[0] - 8} y={b[1] + (b[1] > H / 2 ? -16 : 16)} anchor="end" />}
      </g>
    );
  };

  const strahl = (pfad: Punkt2[], klasse: string, key: string, ohnePfeil = false): ReactNode => {
    const pts = pfad.map((p) => `${X(p[0])},${Y(p[1])}`).join(" ");
    return (
      <g key={key} className={"st-strahl " + klasse}>
        <polyline className="st-strahl-linie" points={pts} />
        {!ohnePfeil && pfad.slice(1).map((p, k) => {
          const a: Punkt2 = [X(pfad[k]![0]), Y(pfad[k]![1])], b: Punkt2 = [X(p[0]), Y(p[1])];
          if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 30) return null;
          const mid: Punkt2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          return <path key={k} className="st-spitze" d={arrowHeadPath(a, mid, 12, 4.8)} />;
        })}
      </g>
    );
  };

  // Namen der Pfeile (Gegenstand, Bild): Punktnamen rücken auf die andere Seite der Achse, wenn sie sonst darauf lägen
  const pfeilNamen = [...(sz.pfeile ?? []), ...(sol ? gap.loesung?.pfeile ?? [] : [])].filter((p) => p.name).map((p) => ({ x: X(p.x) + 14, y: Y(p.y0 + p.h) + (p.h >= 0 ? -4 : 4) }));
  const punktNameY = (p: NonNullable<StrahlSzene["punkte"]>[number]): number => {
    const unten = Y(p.y) + (p.art === "brennpunkt" ? 18 : -16);
    if (p.art !== "brennpunkt") return unten;
    return pfeilNamen.some((q) => Math.abs(q.x - X(p.x)) < 34 && Math.abs(q.y - unten) < 24) ? Y(p.y) - 18 : unten;
  };

  const linse = sz.linse ? (() => {
    const l = sz.linse!, x = X(l.x), t = Y(l.y0 + l.hoehe / 2), b = Y(l.y0 - l.hoehe / 2), y0 = Y(l.y0), w = 0.7 * C;
    const d = l.art === "sammel"
      ? `M ${x} ${t} Q ${x + w * 1.6} ${y0} ${x} ${b} Q ${x - w * 1.6} ${y0} ${x} ${t} Z`
      : `M ${x - w} ${t} L ${x + w} ${t} Q ${x + w * 0.15} ${y0} ${x + w} ${b} L ${x - w} ${b} Q ${x - w * 0.15} ${y0} ${x - w} ${t} Z`;
    return (
      <g aria-hidden="true">
        <path className="st-linse" d={d} />
        <line className="st-linsenebene" x1={x} y1={t - 6} x2={x} y2={b + 6} />
      </g>
    );
  })() : null;

  const beschr = nZ + nP ? `Strahlengang zeichnen. ${[...gap.ziele.map((z, i) => `${z.name}: ${vollstaendig(i) ? "gezeichnet" : "noch nicht gezeichnet"}`), ...(gap.punkte ?? []).map((p, j) => `${p.name}: ${vollstaendig(nZ + j) ? "gesetzt" : "noch nicht gesetzt"}`)].join(", ")}` : "Strahlengang";
  return (
    <div className={"ct-strahl" + (node.draw ? markClass(view) : "")} data-gap={node.draw && view.index >= 0 ? view.index : undefined}>
      <svg ref={svgRef} className={"ct-svg pb-svg st-svg" + (editierbar ? " editierbar" : "") + (fehler ? " is-error" : "")} viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: Math.min(W * 1.5, (RASTER_HOEHE * W) / H, 760) }}
        role="application" tabIndex={editierbar ? 0 : undefined} aria-label={beschr}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <rect className="pb-flaeche" x={0} y={0} width={W} height={H} rx={6} />
        {(sz.medien ?? []).map((md, n) => (
          <g key={"md" + n}>
            <rect className={"st-medium" + (md.farbe === 1 ? " dicht" : "")} x={X(md.x0)} y={Y(md.y1)} width={X(md.x1) - X(md.x0)} height={Y(md.y0) - Y(md.y1)} />
            {md.name && <text className="st-medium-name" x={X(md.x1) - 8} y={md.y0 >= sz.hoehe / 2 ? Y(md.y1) + 18 : Y(md.y0) - 10} textAnchor="end">{md.name}</text>}
          </g>
        ))}
        {Array.from({ length: sz.breite + 1 }, (_, k) => <line key={"gx" + k} className="pb-gitter" x1={k * C} y1={0} x2={k * C} y2={H} />)}
        {Array.from({ length: sz.hoehe + 1 }, (_, k) => <line key={"gy" + k} className="pb-gitter" x1={0} y1={k * C} x2={W} y2={k * C} />)}
        {(sz.linien ?? []).map(linie)}
        {linse}
        {(sz.pfeile ?? []).map((p, n) => {
          const a: Punkt2 = [X(p.x), Y(p.y0)], b: Punkt2 = [X(p.x), Y(p.y0 + p.h)];
          return (
            <g key={"pf" + n} className={"st-pfeil" + FARBE(p.farbe) + (p.gestrichelt ? " gestrichelt" : "")}>
              <line x1={a[0]} y1={a[1]} x2={b[0] - 0} y2={b[1] + (p.h >= 0 ? 8 : -8)} />
              <path className="st-spitze" d={arrowHeadPath(a, b, 14, 6)} />
              {p.name && <Beschriftung text={p.name} x={b[0] + 14} y={b[1] + (p.h >= 0 ? -4 : 4)} />}
            </g>
          );
        })}
        {(sz.strahlen ?? []).map((s, n) => strahl(s.pfad, (s.gestrichelt ? "gestrichelt" : "") + FARBE(s.farbe ?? 1), "s" + n, s.ohnePfeil))}
        {sol && gap.loesung?.strahlen?.map((s, n) => strahl(s.pfad, "loesung" + (s.gestrichelt ? " gestrichelt" : ""), "ls" + n, s.ohnePfeil))}
        {sol && gap.loesung?.pfeile?.map((p, n) => {
          const a: Punkt2 = [X(p.x), Y(p.y0)], b: Punkt2 = [X(p.x), Y(p.y0 + p.h)];
          return <g key={"lp" + n} className="st-pfeil loesung gestrichelt"><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1] + (p.h >= 0 ? 8 : -8)} /><path className="st-spitze" d={arrowHeadPath(a, b, 14, 6)} />{p.name && <Beschriftung text={p.name} x={b[0] + 14} y={b[1] + (p.h >= 0 ? -4 : 4)} />}</g>;
        })}
        {(sz.punkte ?? []).map((p, n) => (
          <g key={"pk" + n} className={"st-punkt " + (p.art ?? "punkt")}>
            {p.art === "lampe" && <circle className="st-lampe" cx={X(p.x)} cy={Y(p.y)} r={9} />}
            {p.art === "brennpunkt" && <path className="st-kreuz" d={`M ${X(p.x) - 6} ${Y(p.y) - 6} L ${X(p.x) + 6} ${Y(p.y) + 6} M ${X(p.x) - 6} ${Y(p.y) + 6} L ${X(p.x) + 6} ${Y(p.y) - 6}`} />}
            {p.art === "loch" && <circle className="st-loch" cx={X(p.x)} cy={Y(p.y)} r={5} />}
            {(!p.art || p.art === "punkt") && <circle className="st-dot" cx={X(p.x)} cy={Y(p.y)} r={4.5} />}
            {p.name && <Beschriftung text={p.name} x={X(p.x) + (p.art === "lampe" ? -16 : p.art === "loch" ? 14 : 0)} y={punktNameY(p)} anchor={p.art === "loch" ? "start" : "middle"} />}
          </g>
        ))}
        {(sz.texte ?? []).map((t, n) => <text key={"tx" + n} className="st-text" x={X(t.x)} y={Y(t.y)} textAnchor={t.ausrichtung ?? "start"}>{t.text}</text>)}
        {zeigWege.map((w, i) => {
          if (!w.length) return null;
          const z = gap.ziele[i]!;
          const voll = w.length >= z.pfad.length;
          return (
            <g key={"w" + i} className={"st-eigen" + (i === aktiv && editierbar ? " aktiv" : "") + (loesungAn ? " loesung" : "") + (z.gerade ? " gerade" : "")}>
              {voll || w.length > 1 ? strahl(w, "eigen", "e" + i, z.gerade) : null}
              {w.map((q, k) => <circle key={k} className={"st-griff" + (k === w.length - 1 && voll ? " ende" : "")} cx={X(q[0])} cy={Y(q[1])} r={editierbar && i === aktiv ? 8 : 5.5} />)}
            </g>
          );
        })}
        {zeigPunkte.map((p, j) => p && (
          <g key={"bp" + j} className={"st-eigenpunkt" + (loesungAn ? " loesung" : "") + (nZ + j === aktiv && editierbar ? " aktiv" : "")}>
            <path className="st-kreuz dick" d={`M ${X(p[0]) - 8} ${Y(p[1]) - 8} L ${X(p[0]) + 8} ${Y(p[1]) + 8} M ${X(p[0]) - 8} ${Y(p[1]) + 8} L ${X(p[0]) + 8} ${Y(p[1]) - 8}`} />
            {(() => {
              const name = gap.punkte![j]!.name.replace("Bildpunkt ", "").replace("Punkt ", "");
              // In der Lösung trägt schon der gestrichelte Bildpfeil diesen Namen (nicht zweimal „B“)
              if (loesungAn && gap.loesung?.pfeile?.some((q) => q.name === name)) return null;
              return <Beschriftung text={name} x={X(p[0]) + 16} y={Y(p[1]) - 14} />;
            })()}
          </g>
        ))}
      </svg>
      {editierbar && nZ + nP > 0 && (
        <div className="pb-leiste" role="group" aria-label="Lichtweg wählen">
          {gap.ziele.map((z, i) => (
            <button key={i} type="button" className={"pb-chip" + (aktiv === i ? " gewaehlt" : "") + (vollstaendig(i) ? " fertig" : "")} aria-pressed={aktiv === i}
              aria-label={`${z.name} ${vollstaendig(i) ? "gezeichnet" : "zeichnen"}`} onClick={() => { setAktiv(i); view.activate(); }}>
              {z.name}
            </button>
          ))}
          {(gap.punkte ?? []).map((p, j) => (
            <button key={"p" + j} type="button" className={"pb-chip" + (aktiv === nZ + j ? " gewaehlt" : "") + (vollstaendig(nZ + j) ? " fertig" : "")} aria-pressed={aktiv === nZ + j}
              aria-label={`${p.name} ${vollstaendig(nZ + j) ? "gesetzt" : "setzen"}`} onClick={() => { setAktiv(nZ + j); view.activate(); }}>
              {p.name}
            </button>
          ))}
          <button type="button" className="pb-chip pb-loeschen" aria-label="Gewählten Lichtweg löschen" disabled={aktiv < nZ ? !wege[aktiv]?.length : !punkte[aktiv - nZ]} onClick={loeschen}>
            <RotateCcw size={18} aria-hidden="true" /><span>Löschen</span>
          </button>
        </div>
      )}
      {editierbar && nZ + nP > 0 && (
        <p className="st-hinweis" aria-live="polite">
          {aktiv < nZ ? (() => {
            const z = gap.ziele[aktiv]!, n = z.pfad.length;
            // Das Wort für den mittleren Punkt kommt aus der Szene (Loch, Linse), sonst „Knick“
            const mitte = sz.linse ? "Linse" : sz.punkte?.some((p) => p.art === "loch") ? "Loch" : "Knick";
            const wie = n === 2 ? (z.gerade ? "zwei Punkte, durch die die Gerade geht" : "den Anfang und dann einen Punkt auf dem Weg") : `nacheinander die Punkte (Anfang, ${mitte}, Ende)`;
            return <>{z.name}: Tippe {wie}. <span className="st-zaehler">Gesetzt: {Math.min(wege[aktiv]!.length, n)} von {n}.</span></>;
          })() : `${gap.punkte![aktiv - nZ]!.name}: Tippe auf die Stelle.`}
        </p>
      )}
      {node.draw && <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />}
      {node.caption && <p className="pb-caption">{node.caption}</p>}
    </div>
  );
}
