// Schaltzeichen nach DIN EN 60617 (Format „schaltplan“): Batterie, Lampe, Schalter, Wechselschalter, Widerstand (Rechteck), Motor, Diode, LED,
// Strommesser, Spannungsmesser, Leitungsknoten. Gezeichnet in einem lokalen Rahmen: Klemme 0 bei (0, 0), Klemme 1 bei (2·C, 0), Länge 2·C.
// Die Lage im Bild (Verschiebung, Drehung) setzt der Aufrufer; Beschriftungen drehen nicht mit (TeilName, MarkenText).
import type { ReactNode } from "react";
import type { SchaltArt } from "../../content";
import { nameGlyphs } from "@schule/luecken/src/ui/content/mathName";
import { splitSymbol } from "../../content/physik/umstellen";
import "./schaltung.css";

/** Abstand zweier Rasterpunkte im Bild */
export const SC = 52;

export interface SymbolZustand {
  /** Schalter geschlossen bzw. Wechselschalter unten (Klemme 2) */
  zu?: boolean;
  /** Lampe herausgedreht */
  weg?: boolean;
  /** Helligkeit 0 bis 1 (Lampe, LED, Motor läuft) */
  hell?: number;
}

const L = (x1: number, y1: number, x2: number, y2: number, k = "sp-linie") => <line className={k} x1={x1} y1={y1} x2={x2} y2={y2} />;

/** Schaltzeichen im lokalen Rahmen (ohne Klemmenpunkte) */
export function Schaltzeichen({ art, z = {}, dreh = 0 }: { art: SchaltArt; z?: SymbolZustand; dreh?: number }): ReactNode {
  /** Buchstaben und Vorzeichen bleiben beim Drehen des Zeichens lesbar */
  const aufrecht = (x: number, y: number) => (dreh ? `rotate(${-dreh} ${x} ${y})` : undefined);
  const m = SC, e = 2 * SC;
  const glow = (r: number) => (z.hell && z.hell > 0.02 ? <circle className="sp-glut" cx={m} cy={0} r={r} style={{ opacity: Math.min(1, 0.25 + 0.75 * z.hell) }} /> : null);
  switch (art) {
    case "quelle":
      return (
        <g>
          {L(0, 0, m - 8, 0)}{L(m + 8, 0, e, 0)}
          <line className="sp-linie sp-plus" x1={m - 8} y1={-20} x2={m - 8} y2={20} />
          <line className="sp-linie sp-minus" x1={m + 8} y1={-11} x2={m + 8} y2={11} />
          <text className="sp-zeichen" x={m - 20} y={-26} textAnchor="middle" transform={aufrecht(m - 20, -26)}>+</text>
          <text className="sp-zeichen" x={m + 22} y={-18} textAnchor="middle" transform={aufrecht(m + 22, -18)}>−</text>
        </g>
      );
    case "lampe":
      return (
        <g>
          {L(0, 0, m - 20, 0)}{L(m + 20, 0, e, 0)}
          {glow(29)} {/* Schein etwas kleiner: er berührte sonst den Namen L₁ neben der Lampe */}
          <circle className={"sp-rund" + (z.weg ? " weg" : "")} cx={m} cy={0} r={20} />
          {!z.weg && <>{L(m - 14, -14, m + 14, 14)}{L(m - 14, 14, m + 14, -14)}</>}
        </g>
      );
    case "schalter": {
      const blatt = z.zu ? L(24, 0, e - 24, 0, "sp-linie sp-blatt") : L(24, 0, e - 30, -26, "sp-linie sp-blatt");
      return (<g>{L(0, 0, 24, 0)}{L(e - 24, 0, e, 0)}{blatt}<circle className="sp-punkt" cx={24} cy={0} r={4.5} /><circle className="sp-punkt" cx={e - 24} cy={0} r={4.5} /></g>);
    }
    case "wechsler": {
      return (
        <g>
          {L(0, m, 24, m)}{L(e - 24, 0, e, 0)}{L(e - 24, e, e, e)}
          <line className="sp-linie sp-blatt" x1={24} y1={m} x2={e - 24} y2={z.zu ? e : 0} />
          <circle className="sp-punkt" cx={24} cy={m} r={4.5} /><circle className="sp-punkt" cx={e - 24} cy={0} r={4.5} /><circle className="sp-punkt" cx={e - 24} cy={e} r={4.5} />
        </g>
      );
    }
    case "widerstand":
      return (<g>{L(0, 0, m - 26, 0)}{L(m + 26, 0, e, 0)}<rect className="sp-rund" x={m - 26} y={-11} width={52} height={22} rx={2} /></g>);
    case "motor":
      return (<g>{L(0, 0, m - 21, 0)}{L(m + 21, 0, e, 0)}{glow(32)}<circle className="sp-rund" cx={m} cy={0} r={21} /><text className="sp-zeichen gross" x={m} y={1} textAnchor="middle" dominantBaseline="central" transform={aufrecht(m, 1)}>M</text></g>);
    case "diode": case "led":
      return (
        <g>
          {L(0, 0, m - 14, 0)}{L(m + 14, 0, e, 0)}
          {art === "led" && glow(32)}
          <path className="sp-rund" d={`M ${m - 14} -16 L ${m - 14} 16 L ${m + 14} 0 Z`} />
          {L(m + 14, -16, m + 14, 16)}
          {art === "led" && <g className="sp-strahl"><path d={`M ${m + 2} -22 l 12 -12 m -7 0 h 7 v 7`} /><path d={`M ${m + 14} -18 l 12 -12 m -7 0 h 7 v 7`} /></g>}
        </g>
      );
    case "strommesser": case "spannungsmesser":
      return (<g>{L(0, 0, m - 22, 0)}{L(m + 22, 0, e, 0)}<circle className="sp-rund" cx={m} cy={0} r={22} /><text className="sp-zeichen gross" x={m} y={1} textAnchor="middle" dominantBaseline="central" transform={aufrecht(m, 1)}>{art === "strommesser" ? "A" : "V"}</text></g>);
    case "knoten":
      return <circle className="sp-knoten" cx={0} cy={0} r={6.5} />;
  }
}

/** Name (kursiv, Index aufrecht) als SVG-Text, zentriert bei (x, y) */
export function TeilName({ name, x, y, size = 19, className }: { name: string; x: number; y: number; size?: number; className?: string }) {
  const { base, sub } = splitSymbol(name);
  return (
    <text className={"sp-name" + (className ? " " + className : "")} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={size}>
      <tspan className="mm-name">{nameGlyphs(base)}</tspan>{sub && <tspan fontSize={size * 0.68} dy={size * 0.22}>{sub}</tspan>}
    </text>
  );
}

/** Messwert-Marke: „I₁ = 0,4 A“ oder „U₂ = ?“ (gesucht hervorgehoben) */
export function MarkenText({ symbol, wert, x, y, size = 19 }: { symbol: string; wert: string; x: number; y: number; size?: number }) {
  const { base, sub } = splitSymbol(symbol);
  const gesucht = wert.trim() === "?";
  return (
    <text className={"sp-marke" + (gesucht ? " gesucht" : "")} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={size}>
      <tspan className="mm-name">{nameGlyphs(base)}</tspan>{sub && <tspan fontSize={size * 0.68} dy={size * 0.22}>{sub}</tspan>}
      {wert.trim() !== "" && <tspan dy={sub ? -size * 0.22 : 0}>{` = ${wert}`}</tspan>}
    </text>
  );
}
