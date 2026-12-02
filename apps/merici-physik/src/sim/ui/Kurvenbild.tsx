// Diagramm für Kurven und Messpunkte (Zeitverläufe, Resonanzkurve, Lade- und Entladekurve) und Oszilloskop-Schirm (Modus „oszi“: Raster mit
// 10 × 8 Kästchen, dunkler Grund, keine Zahlen). Achsenbeschriftung als gesetzte Formel über und unter dem Bild (wie das Auswertungs-Diagramm).
// Daten in Anzeigeeinheiten; die Funktion kennt keine Physik.
import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { UnitMath } from "@schule/luecken/src/ui/content/unitMath";
import { RichText } from "../../ui/content/richText";
import { maxTicks, useSkala } from "./skala";
import "./sim.css";

export type Punkte = readonly (readonly [number, number])[];
export interface Reihe {
  name: string;
  farbe: string;
  punkte: Punkte;
  art?: "linie" | "punkte" | "gestrichelt" | "flaeche";
  /** Dicke der Linie (Standard 2,6) */
  dicke?: number;
}
export interface Marke {
  /** senkrechte Linie bei x (Zeitmarke) oder Punkt bei (x, y) */
  x: number;
  y?: number;
  farbe: string;
  /** kurze Beschriftung an der Marke („τ“, „2τ“, „T½“), als Text im Bild */
  text?: string;
}
export interface Achse {
  /** LaTeX-Formelzeichen ohne Dollarzeichen: "U_{C}" */
  tex: string;
  einheit?: string;
}

const B0 = 420, H0 = 270;
/** Im Laborplatz füllt das Diagramm den ganzen Platz der Anzeige (Breite und Höhe der Karte), wenn das Level die Anzeige braucht; sonst bleibt es bei 420 × 270 */
export const KurvenFuellt = createContext(false);
const de = (v: number) => String(Number(v.toPrecision(4))).replace(".", ",").replace("-", "−");

/** schöne Teilstriche (1, 2, 5 mal Zehnerpotenz) zwischen min und max */
export function teilstriche(min: number, max: number, n = 5): number[] {
  const spanne = max - min;
  if (!(spanne > 0)) return [min];
  const roh = spanne / n;
  const e = Math.floor(Math.log10(roh));
  const f = roh / 10 ** e;
  const s = (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * 10 ** e;
  const out: number[] = [];
  for (let v = Math.ceil(min / s - 1e-9) * s; v <= max + s * 1e-9; v += s) out.push(Number(v.toPrecision(10)));
  return out;
}

export function Kurvenbild({ titel, reihen, x, y, xAchse, yAchse, marken = [], oszi = false, kasten, children, klasse, yFein = false }: {
  /** Beschreibung für Bildschirmleser */
  titel: string;
  reihen: readonly Reihe[];
  x: { min: number; max: number };
  y: { min: number; max: number };
  xAchse?: Achse;
  yAchse?: Achse;
  marken?: readonly Marke[];
  oszi?: boolean;
  /** Oszi: Kästchen in x- und y-Richtung (Standard 10 × 8) */
  kasten?: [number, number];
  /** weitere SVG-Elemente im Bild */
  children?: ReactNode;
  klasse?: string;
  /** feine Hilfslinien zwischen den Teilstrichen der y-Achse (halber Abstand), damit sich Werte genauer ablesen lassen */
  yFein?: boolean;
}) {
  const fuellt = useContext(KurvenFuellt) && !oszi;
  const platz = useRef<HTMLDivElement>(null);
  const [mass, setMass] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = platz.current;
    if (!fuellt || !el || typeof ResizeObserver === "undefined") return;
    const messen = () => { const w = Math.floor(el.clientWidth), h = Math.floor(el.clientHeight); if (w > 40 && h > 40) setMass((alt) => (alt && alt.w === w && alt.h === h ? alt : { w, h })); };
    messen();
    const ro = new ResizeObserver(messen);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fuellt]);
  const B = fuellt && mass ? mass.w : B0, H = fuellt && mass ? mass.h : H0;
  const [bild, { fs }] = useSkala<HTMLElement>(B);
  const L = oszi ? 6 : Math.round(fs * 3.5 + 6), R = oszi ? 6 : 14, T = oszi ? 6 : 12, U = oszi ? 6 : Math.round(fs + 17);
  const sx = (v: number) => L + ((v - x.min) / (x.max - x.min)) * (B - L - R);
  const sy = (v: number) => H - U - ((v - y.min) / (y.max - y.min)) * (H - U - T);
  const clipId = useId().replace(/:/g, "");
  const eps = 1e-9;
  const imX = (v: number) => v >= x.min - eps * Math.abs(x.max - x.min) && v <= x.max + eps * Math.abs(x.max - x.min);
  const imY = (v: number) => v >= y.min - 1e-6 * Math.abs(y.max - y.min) && v <= y.max + 1e-6 * Math.abs(y.max - y.min);
  /** Linien laufen über den Rand hinaus und werden am Rand der Zeichenfläche abgeschnitten (kein Plateau) */
  const verlaesst = !oszi && reihen.some((r) => r.art !== "punkte" && r.punkte.some((p) => !imY(p[1])));
  const innen = marken.filter((m) => imX(m.x) && (m.y === undefined || imY(m.y)));
  const aussen = marken.filter((m) => !innen.includes(m) && m.text).map((m) => m.text);
  const klemmY = (v: number) => Math.max(T - 4, Math.min(H - U + 4, sy(v)));
  const pfad = (p: Punkte) => {
    let d = "";
    for (let k = 0; k < p.length; k++) d += (k ? "L" : "M") + sx(p[k]![0]).toFixed(1) + " " + Math.max(-4000, Math.min(4000, sy(p[k]![1]))).toFixed(1);
    return d;
  };
  const [nx, ny] = kasten ?? [10, 8];
  const xs = oszi ? Array.from({ length: nx + 1 }, (_, i) => x.min + ((x.max - x.min) * i) / nx) : teilstriche(x.min, x.max, maxTicks(B - L - R, fs));
  const ys0 = oszi ? Array.from({ length: ny + 1 }, (_, i) => y.min + ((y.max - y.min) * i) / ny) : teilstriche(y.min, y.max, Math.min(5, Math.max(3, Math.floor((H - U - T) / (fs * 3)))));
  const ys = ys0;
  const fein: number[] = [];
  if (yFein && !oszi && ys.length > 1) {
    // Teilstrichabstand 1, 2 oder 5 (mal Zehnerpotenz): feine Linien in 5, 4 oder 2 Teilen (z. B. 2 V → alle 0,5 V), jede mindestens 11 Pixel vom Nachbarn; so lassen sich Werte auf ein Zehntel genau ablesen
    const st = ys[1]! - ys[0]!;
    const m = Math.round(st / 10 ** Math.floor(Math.log10(st) + 1e-9));
    const pxJeEinheit = (H - U - T) / (y.max - y.min);
    const teile = (m === 2 ? [4, 2] : m === 5 ? [5, 2] : [5, 4, 2]).find((n) => (st / n) * pxJeEinheit >= 11) ?? 1;
    const d = st / teile;
    for (let v = ys[0]! - Math.floor((ys[0]! - y.min) / d + 1e-9) * d; v <= y.max + d * 1e-9; v += d) {
      const w = Number(v.toPrecision(10));
      if (w >= y.min - d * 1e-9 && !ys.some((q) => Math.abs(q - w) < d * 1e-6)) fein.push(w);
    }
  }
  return (
    <figure ref={bild} className={"kv" + (oszi ? " oszi" : "") + (fuellt ? " fuellt" : "") + (klasse ? " " + klasse : "")}>
      {yAchse && <div className="kv-y"><RichText text={`$${yAchse.tex}$`} />{yAchse.einheit && <> in <UnitMath unit={yAchse.einheit} /></>}</div>}
      <div className="kv-platz" ref={platz}>
      <svg viewBox={`0 0 ${B} ${H}`} role="img" aria-label={titel}>
        {oszi && <rect x={0} y={0} width={B} height={H} className="kv-schirm" />}
        {xs.map((t, i) => (
          <g key={"x" + i}>
            <line className={"kv-gitter" + (oszi && i === nx / 2 ? " mitte" : "")} x1={sx(t)} x2={sx(t)} y1={T} y2={H - U} />
            {!oszi && <text className="kv-zahl" style={{ fontSize: fs }} x={sx(t)} y={H - U + fs + 4} textAnchor="middle">{de(t)}</text>}
          </g>
        ))}
        {fein.map((t, i) => <line key={"f" + i} className="kv-gitter fein" x1={L} x2={B - R} y1={sy(t)} y2={sy(t)} />)}
        {ys.map((t, i) => (
          <g key={"y" + i}>
            <line className={"kv-gitter" + (oszi && i === ny / 2 ? " mitte" : "")} x1={L} x2={B - R} y1={sy(t)} y2={sy(t)} />
            {!oszi && <text className="kv-zahl" style={{ fontSize: fs }} x={L - 6} y={sy(t) + fs * 0.36} textAnchor="end">{de(t)}</text>}
          </g>
        ))}
        {!oszi && <><line className="kv-achse" x1={L} x2={B - R} y1={H - U} y2={H - U} /><line className="kv-achse" x1={L} x2={L} y1={T} y2={H - U} /></>}
        {!oszi && y.min < 0 && y.max > 0 && <line className="kv-achse" x1={L} x2={B - R} y1={sy(0)} y2={sy(0)} />}
        <defs><clipPath id={clipId}><rect x={L - 2} y={T - 3} width={B - L - R + 4} height={H - U - T + 6} /></clipPath></defs>
        <g clipPath={`url(#${clipId})`}>
        {reihen.map((r, i) => {
          if (r.art === "punkte") return <g key={i}>{r.punkte.map((p, k) => <circle key={k} cx={sx(p[0])} cy={klemmY(p[1])} r={5} fill={r.farbe} className="kv-punkt" />)}</g>;
          if (r.art === "flaeche") {
            const p = r.punkte;
            if (p.length < 2) return null;
            const grund = sy(Math.max(0, y.min)).toFixed(1);
            return <path key={i} d={pfad(p) + `L${sx(p[p.length - 1]![0]).toFixed(1)} ${grund}L${sx(p[0]![0]).toFixed(1)} ${grund}Z`} fill={r.farbe} opacity={0.28} stroke="none" />;
          }
          return <path key={i} d={pfad(r.punkte)} fill="none" stroke={r.farbe} strokeWidth={r.dicke ?? 2.6} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={r.art === "gestrichelt" ? "6 5" : undefined} />;
        })}
        </g>
        {innen.map((m, i) => m.y === undefined
          ? <line key={i} x1={sx(m.x)} x2={sx(m.x)} y1={T} y2={H - U} stroke={m.farbe} strokeWidth={2} strokeDasharray="4 4" />
          : <circle key={i} cx={sx(m.x)} cy={klemmY(m.y)} r={6.5} fill={m.farbe} stroke="var(--surface)" strokeWidth={2} />)}
        {innen.map((m, i) => m.text ? (
          <text key={"t" + i} className="kv-marke" style={{ fontSize: fs, fill: m.farbe }} x={m.y === undefined ? Math.min(B - R - 2, sx(m.x) + 4) : sx(m.x)} y={m.y === undefined ? T + fs + 2 : klemmY(m.y) - 11}
            textAnchor={m.y === undefined ? "start" : "middle"}>{m.text}</text>
        ) : null)}
        {aussen.length > 0 && <text className="kv-marke" style={{ fontSize: fs, fill: "var(--muted)" }} x={B - R - 2} y={T + fs * 2 + 4} textAnchor="end">{`→ ${aussen.join(", ")} außerhalb`}</text>}
        {children}
      </svg>
      </div>
      {verlaesst && <p className="kv-hinweis" role="status">Die Kurve verlässt den Bereich. Löse die festen Achsen, um sie ganz zu sehen.</p>}
      {xAchse && <figcaption className="kv-x"><RichText text={`$${xAchse.tex}$`} />{xAchse.einheit && <> in <UnitMath unit={xAchse.einheit} /></>}</figcaption>}
    </figure>
  );
}

/** Legende: Farbe und Formelzeichen je Reihe */
export function Legende({ eintraege }: { eintraege: readonly { farbe: string; tex: string; gestrichelt?: boolean }[] }) {
  return (
    <ul className="kv-legende" aria-label="Legende">
      {eintraege.map((e, i) => (
        <li key={i}><svg width="34" height="10" aria-hidden="true"><line x1="1" x2="33" y1="5" y2="5" stroke={e.farbe} strokeWidth="3.5" strokeLinecap="round" strokeDasharray={e.gestrichelt ? "6 4" : undefined} /></svg><RichText text={`$${e.tex}$`} /></li>
      ))}
    </ul>
  );
}
