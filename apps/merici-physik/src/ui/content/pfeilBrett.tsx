// Zeichenbrett für Pfeile (Kraftpfeile und Zeiger): Raster in Kästchen (y nach oben), Pfeile antippen und ziehen.
// Bedienung (iPad zuerst): Pfeil in der Leiste wählen; Angriffspunkt antippen und die Spitze ziehen oder danach antippen; ein fester
// Anfang (Zeigerkette, Zerlegung) ist vorgegeben, dann genügt die Spitze. Anfasser sind groß (Trefferfläche über 44 px); Pfeiltasten verschieben die Spitze.
// Zeiger drehen (kreis): die Spitze rastet auf dem Kreis um den Anfang, Winkel in Rastung (Standard 15°).
// Das Brett prüft nichts; es meldet nur die gezeichneten Pfeile [x0, y0, x1, y1] nach oben.
import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import type { PfeilAnzeige, PfeilEin, PfeilZiel } from "../../content";
import { MIN_LAENGE, vektorLatex } from "../../content/physik/pfeile";
import { splitSymbol } from "../../content/physik/umstellen";
import { arrowHeadPath } from "@schule/luecken/src/ui/content/arrow";
import { nameGlyphs } from "@schule/luecken/src/ui/content/mathName";
import { FormulaStatic } from "@schule/luecken/src/ui/content/formulaMath";
import { clamp } from "@schule/luecken/src/ui/content/geometry";
import "./zeichnen.css";

export interface BrettBox { xMin: number; yMin: number; xMax: number; yMax: number }
/** Umrechnung Kästchen → Bild (y nach unten) */
export interface Tr { X: (x: number) => number; Y: (y: number) => number; C: number }

/** Formelzeichen als Vektor gesetzt (HTML) */
export function VektorMath({ name }: { name: string }) {
  return <FormulaStatic latex={vektorLatex(name)} fallback={name} />;
}

/** Beschriftung eines Pfeils im Bild: kursives Zeichen, Index aufrecht, Pfeil darüber */
export function PfeilName({ name, x, y, size = 21, className }: { name: string; x: number; y: number; size?: number; className?: string }) {
  const { base, sub } = splitSymbol(name);
  const wBase = base.length * size * 0.62, wSub = sub ? sub.length * size * 0.5 : 0, w = wBase + wSub;
  const left = x - w / 2, ay = y - size * 0.78;
  return (
    <g className={"pb-name" + (className ? " " + className : "")} role="img" aria-label={`Vektor ${name}`}>
      <text x={left} y={y} textAnchor="start" dominantBaseline="central" fontSize={size}><tspan className="mm-name">{nameGlyphs(base)}</tspan>{sub && <tspan fontSize={size * 0.68} dy={size * 0.22}>{sub}</tspan>}</text>
      <path className="pb-name-pfeil" d={`M ${(left + 1).toFixed(1)} ${ay.toFixed(1)} L ${(left + wBase).toFixed(1)} ${ay.toFixed(1)} M ${(left + wBase - 5).toFixed(1)} ${(ay - 3.5).toFixed(1)} L ${(left + wBase).toFixed(1)} ${ay.toFixed(1)} L ${(left + wBase - 5).toFixed(1)} ${(ay + 3.5).toFixed(1)}`} />
    </g>
  );
}

/** Pfeil zwischen zwei Bildpunkten mit Spitze */
export function PfeilForm({ a, b, className, kopf = 14 }: { a: [number, number]; b: [number, number]; className?: string; kopf?: number }) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (d < 1) return null;
  const k = Math.min(kopf, d * 0.6), u: [number, number] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  return (
    <g className={className}>
      <line x1={a[0]} y1={a[1]} x2={b[0] - u[0] * k * 0.6} y2={b[1] - u[1] * k * 0.6} />
      <path className="pb-spitze" d={arrowHeadPath(a, b, kopf, kopf * 0.42)} />
    </g>
  );
}

/** Beschriftungsplatz: hinter der Spitze (mitte = neben der Pfeilmitte, oberhalb der Linie) */
function labelPos(a: [number, number], b: [number, number], W: number, H: number, mitte = false, abstand = 24): [number, number] {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const u: [number, number] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  if (mitte) {
    let n: [number, number] = [u[1], -u[0]];
    if (n[1] > 0.1 || (Math.abs(n[1]) <= 0.1 && n[0] < 0)) n = [-n[0], -n[1]];
    return [clamp((a[0] + b[0]) / 2 + n[0] * abstand, 16, W - 16), clamp((a[1] + b[1]) / 2 + n[1] * abstand, 22, H - 12)];
  }
  return [clamp(b[0] + u[0] * 26 + (Math.abs(u[0]) < 0.3 ? 12 : 0), 16, W - 16), clamp(b[1] + u[1] * 26 - (u[1] > 0.7 ? 0 : 4), 22, H - 12)];
}

const KOPF_GROSS = 34;
const FARBE = (f: PfeilAnzeige["farbe"]) => (f === 2 ? " f2" : f === 3 ? " f3" : f === "grau" ? " fg" : " f1");

interface Props {
  box: BrettBox;
  gitter?: boolean;
  /** Achsen durch den Ursprung zeichnen (Zeiger) */
  achsen?: boolean;
  snap: number;
  snapWinkel?: number;
  ziele: readonly PfeilZiel[];
  pfeile: readonly (PfeilEin | null)[];
  /** fehlt = nur Anzeige */
  onChange?: (pfeile: (PfeilEin | null)[]) => void;
  /** Lösung gestrichelt zeigen */
  loesung?: readonly PfeilEin[];
  anzeige?: readonly PfeilAnzeige[];
  anker?: readonly [number, number][];
  hinten?: (t: Tr) => ReactNode;
  vorn?: (t: Tr) => ReactNode;
  /** Bildschirmtext, z. B. „Kraftpfeile zeichnen“ */
  beschreibung: string;
  markFehler?: boolean;
  /** Aktivieren des Feldes im Player (Fokus) */
  onAktiv?: () => void;
  /** gezeigte Pfeile antippbar (Paare kennzeichnen): gewaehlt = Indizes, loesung = richtige Indizes (nur in der Lösungsansicht) */
  waehlbar?: { gewaehlt: readonly number[]; onToggle: (i: number) => void; loesung?: readonly number[] };
  /** Beschriftung neben der Pfeilmitte statt hinter der Spitze (Zeiger) */
  beschriftungMitte?: boolean;
  /** große Pfeilspitzen und Namen mit Abstand über dem Pfeil (kleine Bildkarten, Ladungskugeln) */
  gross?: boolean;
}

export function PfeilBrett({ box, gitter = true, achsen = false, snap, snapWinkel = 15, ziele, pfeile, onChange, loesung, anzeige = [], anker = [], hinten, vorn, beschreibung, markFehler, onAktiv, waehlbar, beschriftungMitte, gross }: Props) {
  const nx = box.xMax - box.xMin, ny = box.yMax - box.yMin;
  const C = clamp(Math.floor(480 / Math.max(nx, 1)), 28, 44);
  const W = nx * C, H = ny * C;
  const tr: Tr = { X: (x) => (x - box.xMin) * C, Y: (y) => (box.yMax - y) * C, C };
  const svgRef = useRef<SVGSVGElement>(null);
  const [aktiv, setAktiv] = useState(0);
  const drag = useRef<{ i: number; modus: "spitze" | "schieben"; von: [number, number]; ur: PfeilEin } | null>(null);
  const editierbar = !!onChange;

  const imBild = (p: [number, number]): [number, number] => [clamp(p[0], box.xMin, box.xMax), clamp(p[1], box.yMin, box.yMax)];
  const rastern = (p: [number, number]): [number, number] => {
    const q = imBild([Number((Math.round(p[0] / snap) * snap).toFixed(4)), Number((Math.round(p[1] / snap) * snap).toFixed(4))]);
    // antippbare Angriffspunkte rasten zuerst
    for (const a of anker) if (Math.hypot(tr.X(a[0]) - tr.X(q[0]), tr.Y(a[1]) - tr.Y(q[1])) < 22 || Math.hypot(tr.X(a[0]) - tr.X(p[0]), tr.Y(a[1]) - tr.Y(p[1])) < 30) return [a[0], a[1]];
    return q;
  };
  const zuKaestchen = (event: PointerEvent<SVGSVGElement>): [number, number] | null => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r || !r.width) return null;
    const px = ((event.clientX - r.left) / r.width) * W, py = ((event.clientY - r.top) / r.height) * H;
    return [box.xMin + px / C, box.yMax - py / C];
  };
  const fest = (i: number) => !!ziele[i]?.fest || !!ziele[i]?.kreis;
  const anfang = (i: number): [number, number] | null => (fest(i) && ziele[i]!.von ? [ziele[i]!.von![0], ziele[i]!.von![1]] : pfeile[i] ? [pfeile[i]![0], pfeile[i]![1]] : null);
  /** Spitze zu einem Zeigerpunkt: Kreis = Länge fest, Winkel gerastet; sonst Raster */
  const spitze = (i: number, von: [number, number], p: [number, number]): [number, number] => {
    const z = ziele[i];
    if (z?.kreis) {
      const L = Math.hypot(z.dx, z.dy);
      let a = (Math.atan2(p[1] - von[1], p[0] - von[0]) * 180) / Math.PI;
      a = Math.round(a / snapWinkel) * snapWinkel;
      const r = (a * Math.PI) / 180;
      return [Number((von[0] + L * Math.cos(r)).toFixed(4)), Number((von[1] + L * Math.sin(r)).toFixed(4))];
    }
    return rastern(p);
  };
  const setze = (i: number, p: PfeilEin | null) => { const next = [...pfeile]; next[i] = p; onChange?.(next); };
  const vollstaendig = (p: PfeilEin | null) => !!p && Math.hypot(p[2] - p[0], p[3] - p[1]) >= MIN_LAENGE;
  /** nach dem Loslassen zum nächsten noch nicht gezeichneten Pfeil springen */
  const weiter = (fertig: number) => {
    if (!vollstaendig(pfeile[fertig] ?? null)) return;
    const k = pfeile.findIndex((p, j) => j !== fertig && !vollstaendig(p));
    if (k >= 0) setAktiv(k);
  };

  const treffer = (p: [number, number]) => {
    // nächster Anfasser (Spitze zuerst) innerhalb 32 Bildeinheiten
    let best: { i: number; was: "spitze" | "anfang"; d: number } | null = null;
    pfeile.forEach((pf, i) => {
      if (!pf || !vollstaendig(pf)) return;
      const ds = Math.hypot(tr.X(pf[2]) - tr.X(p[0]), tr.Y(pf[3]) - tr.Y(p[1]));
      if (ds <= 32 && (!best || ds < best.d)) best = { i, was: "spitze", d: ds };
      if (!fest(i)) {
        const da = Math.hypot(tr.X(pf[0]) - tr.X(p[0]), tr.Y(pf[1]) - tr.Y(p[1]));
        if (da <= 26 && (!best || da + 6 < best.d)) best = { i, was: "anfang", d: da + 6 };
      }
    });
    return best as { i: number; was: "spitze" | "anfang"; d: number } | null;
  };

  const handlers = editierbar ? {
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
      const p = zuKaestchen(event);
      if (!p || !ziele.length) return;
      event.preventDefault();
      try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* weiter */ }
      svgRef.current?.focus({ preventScroll: true });
      onAktiv?.();
      const gefunden = treffer(p);
      // Mehrere Pfeile am selben Punkt: Ist der gewählte noch nicht gezeichnet, beginnt er hier, statt den Anfang eines anderen zu verschieben
      const hit = gefunden?.was === "anfang" && gefunden.i !== aktiv && aktiv < ziele.length && !pfeile[aktiv] ? null : gefunden;
      if (hit) {
        setAktiv(hit.i);
        const pf = pfeile[hit.i]!;
        drag.current = { i: hit.i, modus: hit.was === "spitze" ? "spitze" : "schieben", von: p, ur: [...pf] as PfeilEin };
        return;
      }
      const i = aktiv < ziele.length ? aktiv : 0;
      const a = anfang(i);
      if (fest(i) && a) {
        const t = spitze(i, a, p);
        setze(i, [a[0], a[1], t[0], t[1]]);
        drag.current = { i, modus: "spitze", von: p, ur: [a[0], a[1], t[0], t[1]] };
        return;
      }
      const vorhanden = pfeile[i];
      if (vorhanden && !vollstaendig(vorhanden)) {
        // Anfang gesetzt, Spitze fehlt: Tippen setzt die Spitze
        const t = rastern(p);
        setze(i, [vorhanden[0], vorhanden[1], t[0], t[1]]);
        drag.current = { i, modus: "spitze", von: p, ur: [vorhanden[0], vorhanden[1], t[0], t[1]] };
      } else if (vorhanden) {
        const t = rastern(p);
        setze(i, [vorhanden[0], vorhanden[1], t[0], t[1]]);
        drag.current = { i, modus: "spitze", von: p, ur: [...vorhanden] as PfeilEin };
      } else {
        const s = rastern(p);
        setze(i, [s[0], s[1], s[0], s[1]]);
        drag.current = { i, modus: "spitze", von: p, ur: [s[0], s[1], s[0], s[1]] };
      }
    },
    onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
      const d = drag.current;
      if (!d) return;
      const p = zuKaestchen(event);
      if (!p) return;
      if (d.modus === "spitze") {
        const von: [number, number] = [d.ur[0], d.ur[1]];
        const t = spitze(d.i, von, p);
        if (pfeile[d.i] && pfeile[d.i]![2] === t[0] && pfeile[d.i]![3] === t[1]) return;
        setze(d.i, [von[0], von[1], t[0], t[1]]);
      } else {
        const dx = Number((Math.round((p[0] - d.von[0]) / snap) * snap).toFixed(4)), dy = Number((Math.round((p[1] - d.von[1]) / snap) * snap).toFixed(4));
        const nx0 = clamp(d.ur[0] + dx, box.xMin, box.xMax), ny0 = clamp(d.ur[1] + dy, box.yMin, box.yMax);
        const ex = nx0 + (d.ur[2] - d.ur[0]), ey = ny0 + (d.ur[3] - d.ur[1]);
        if (ex < box.xMin || ex > box.xMax || ey < box.yMin || ey > box.yMax) return;
        setze(d.i, [nx0, ny0, ex, ey]);
      }
    },
    onPointerUp: () => {
      const d = drag.current;
      drag.current = null;
      if (d) weiter(d.i);
    },
    onPointerCancel: () => { drag.current = null; },
    onKeyDown: (event: KeyboardEvent<SVGSVGElement>) => {
      const richt: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
      if (event.key === "Tab" && ziele.length > 1) return;
      const r = richt[event.key];
      if (!r) return;
      event.preventDefault();
      onAktiv?.();
      const i = aktiv < ziele.length ? aktiv : 0;
      const a = anfang(i) ?? ziele[i]?.von ?? [box.xMin + nx / 2, box.yMin + ny / 2];
      const alt = pfeile[i];
      if (ziele[i]?.kreis) {
        const L = Math.hypot(ziele[i]!.dx, ziele[i]!.dy);
        const aktuell = alt ? (Math.atan2(alt[3] - alt[1], alt[2] - alt[0]) * 180) / Math.PI : 0;
        const w = aktuell + (r[0] > 0 || r[1] < 0 ? -snapWinkel : snapWinkel);
        const rad = (w * Math.PI) / 180;
        setze(i, [a[0], a[1], Number((a[0] + L * Math.cos(rad)).toFixed(4)), Number((a[1] + L * Math.sin(rad)).toFixed(4))]);
        return;
      }
      const spitzeAlt: [number, number] = alt ? [alt[2], alt[3]] : [a[0], a[1]];
      const t = imBild([spitzeAlt[0] + r[0] * snap, spitzeAlt[1] + r[1] * snap]);
      setze(i, [a[0], a[1], t[0], t[1]]);
    },
  } : {};

  const zeigt = (p: PfeilEin, schluessel: string, name: string | undefined, klasse: string) => {
    const a: [number, number] = [tr.X(p[0]), tr.Y(p[1])], b: [number, number] = [tr.X(p[2]), tr.Y(p[3])];
    const lp = labelPos(a, b, W, H, beschriftungMitte, gross ? 40 : 24);
    return (
      <g key={schluessel}>
        <PfeilForm a={a} b={b} className={klasse} kopf={gross ? KOPF_GROSS : undefined} />
        {name && <PfeilName name={name} x={lp[0]} y={lp[1]} />}
      </g>
    );
  };

  const beschr = ziele.map((z, i) => `${z.name}: ${pfeile[i] && vollstaendig(pfeile[i]!) ? "gezeichnet" : "noch nicht gezeichnet"}`).join(", ");
  return (
    <div className="pb-brett">
      {editierbar && <p className="ct-note">{ziele.length > 0 && ziele.every((z) => z.kreis)
        ? "Anfang und Länge sind vorgegeben. Tippe dorthin, wohin der Zeiger zeigen soll."
        : ziele.length > 0 && ziele.every((_, i) => fest(i)) ? "Der Anfang ist vorgegeben. Ziehe die Pfeilspitze." : "Tippe auf den Anfangspunkt und ziehe die Pfeilspitze."}</p>}
      <svg
        ref={svgRef}
        className={"ct-svg pb-svg" + (editierbar ? " editierbar" : "") + (markFehler ? " is-error" : "")}
        viewBox={`0 0 ${W} ${H}`}
        style={{ maxWidth: Math.min(W * 1.5, 680) }}
        role="application"
        tabIndex={editierbar ? 0 : undefined}
        aria-label={`${beschreibung}. ${beschr}`}
        {...handlers}
      >
        <rect className="pb-flaeche" x={0} y={0} width={W} height={H} rx={6} />
        {gitter && Array.from({ length: nx + 1 }, (_, k) => <line key={"gx" + k} className="pb-gitter" x1={k * C} y1={0} x2={k * C} y2={H} />)}
        {gitter && Array.from({ length: ny + 1 }, (_, k) => <line key={"gy" + k} className="pb-gitter" x1={0} y1={k * C} x2={W} y2={k * C} />)}
        {achsen && <><line className="pb-achse" x1={0} y1={tr.Y(0)} x2={W} y2={tr.Y(0)} /><line className="pb-achse" x1={tr.X(0)} y1={0} x2={tr.X(0)} y2={H} /></>}
        {hinten?.(tr)}
        {anzeige.map((p, i) => {
          const el = zeigt([p.von[0], p.von[1], p.von[0] + p.dx, p.von[1] + p.dy], "a" + i, p.name, "pb-pfeil anzeige" + FARBE(p.farbe) + (p.gestrichelt ? " gestrichelt" : ""));
          if (!waehlbar) return el;
          const a: [number, number] = [tr.X(p.von[0]), tr.Y(p.von[1])], b: [number, number] = [tr.X(p.von[0] + p.dx), tr.Y(p.von[1] + p.dy)];
          const an = waehlbar.gewaehlt.includes(i), richtig = !!waehlbar.loesung?.includes(i);
          return (
            <g key={"w" + i} className={"pb-wahl" + (an ? " gewaehlt" : "") + (richtig ? " richtig" : "")} role="button" tabIndex={0} aria-pressed={an} aria-label={`Pfeil ${p.name ?? i + 1}${an ? ", gewählt" : ""}`}
              onClick={() => { onAktiv?.(); waehlbar.onToggle(i); }}
              onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onAktiv?.(); waehlbar.onToggle(i); } }}>
              <line className="pb-hof" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
              {el}
              <line className="pb-treffer" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
            </g>
          );
        })}
        {loesung?.map((p, i) => zeigt(p, "l" + i, ziele[i]?.name, "pb-pfeil loesung"))}
        {anker.map((a, i) => <circle key={"k" + i} className={"pb-anker" + (editierbar ? " tippbar" : "")} cx={tr.X(a[0])} cy={tr.Y(a[1])} r={editierbar ? 8 : 5} />)}
        {!loesung && editierbar && ziele.map((z, i) => {
          // fester Anfang: Startpunkt schon vor dem Ziehen zeigen
          if (pfeile[i] || !fest(i) || !z.von) return null;
          return <g key={"s" + i}><circle className="pb-start" cx={tr.X(z.von[0])} cy={tr.Y(z.von[1])} r={6} />{z.name && <text className="pb-start-name" x={tr.X(z.von[0]) + 12} y={tr.Y(z.von[1])} dominantBaseline="central" fontSize={15}>{z.name.split("_")[0]}<tspan fontSize={11} dy={4}>{z.name.split("_")[1] ?? ""}</tspan></text>}</g>;
        })}
        {!loesung && pfeile.map((p, i) => {
          if (!p) return null;
          const voll = vollstaendig(p);
          const a: [number, number] = [tr.X(p[0]), tr.Y(p[1])], b: [number, number] = [tr.X(p[2]), tr.Y(p[3])];
          const lp = labelPos(a, b, W, H, beschriftungMitte, gross ? 40 : 24);
          return (
            <g key={"p" + i} className={"pb-eigen" + (i === aktiv && editierbar ? " aktiv" : "")}>
              {voll && <PfeilForm a={a} b={b} className="pb-pfeil eigen" kopf={gross ? KOPF_GROSS : undefined} />}
              <circle className="pb-start" cx={a[0]} cy={a[1]} r={6} />
              {voll && editierbar && <circle className="pb-griff" cx={b[0]} cy={b[1]} r={i === aktiv ? 17 : 14} />}
              {voll && <PfeilName name={ziele[i]?.name ?? ""} x={lp[0]} y={lp[1]} />}
            </g>
          );
        })}
        {editierbar && ziele[aktiv]?.kreis && anfang(aktiv) && (() => {
          const a = anfang(aktiv)!; const z = ziele[aktiv]!; const L = Math.hypot(z.dx, z.dy);
          return <circle className="pb-bahn" cx={tr.X(a[0])} cy={tr.Y(a[1])} r={L * C} />;
        })()}
        {vorn?.(tr)}
      </svg>
      {editierbar && ziele.length > 0 && (
        <div className="pb-leiste" role="group" aria-label="Pfeil wählen">
          {ziele.map((z, i) => (
            <button key={i} type="button" className={"pb-chip" + (aktiv === i ? " gewaehlt" : "") + (vollstaendig(pfeile[i] ?? null) ? " fertig" : "")} aria-pressed={aktiv === i} aria-label={`Pfeil ${z.name} ${vollstaendig(pfeile[i] ?? null) ? "gezeichnet" : "zeichnen"}`} onClick={() => { setAktiv(i); onAktiv?.(); }}>
              <VektorMath name={z.name} />
            </button>
          ))}
          <button type="button" className="pb-chip pb-loeschen" aria-label="Gewählten Pfeil löschen" disabled={!pfeile[aktiv]} onClick={() => { setze(aktiv, null); onAktiv?.(); }}>
            <RotateCcw size={18} aria-hidden="true" /><span>Löschen</span>
          </button>
        </div>
      )}
    </div>
  );
}
