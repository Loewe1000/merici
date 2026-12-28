// Gemeinsames für Bretter mit Stangen oder Punkten im Raum (schnur, kontrollflug, kaesewuerfel, glasscheibe): Stange mit Marken, Leiste mit wählbaren Teilen
// und den Knöpfen − und +, Ziehen und Tippen längs einer Stange.
import type { ReactNode } from "react";
import type { V } from "../../content/knobel/raum";
import type { Raum } from "./raum";
import "./stangen.css";

export interface Teilwahl { id: string; /** Farbe f0 bis f3 */ f?: number; name: ReactNode; wert: ReactNode; laut: string; an: boolean; leer?: boolean }
/** Leiste unter dem Bild: wählbare Teile, davor und dahinter − und + für das gewählte. schritt = [darf weniger, darf mehr] */
export function Leiste({ teile, spielt, onWahl, schritt, onSchritt, was, mehr, zwei }: {
  teile: Teilwahl[]; spielt: boolean; onWahl: (id: string) => void; schritt?: [boolean, boolean]; onSchritt?: (d: 1 | -1) => void; /** „die rote Perle“ */ was?: string; mehr?: ReactNode; /** am Handy zwei Zeilen: oben die Teile, darunter die Knöpfe */ zwei?: boolean;
}) {
  const knopf = (d: 1 | -1) => <button type="button" className="schritt" data-keep-enter disabled={!spielt || !schritt?.[d < 0 ? 0 : 1]} aria-label={`${was ?? ""} eine Marke ${d < 0 ? "zurück" : "weiter"}`.trim()} onClick={() => onSchritt?.(d)}><svg viewBox="-12 -12 24 24" aria-hidden="true"><path d={d < 0 ? "M-7 0H7" : "M-7 0H7M0 -7V7"} /></svg></button>;
  return (
    <div className={"st-leiste" + (zwei ? " zwei" : "")}>
      {onSchritt && knopf(-1)}
      <div className="st-teile" role="group" aria-label="Auswahl">
        {teile.map((o) => <button key={o.id} type="button" data-keep-enter disabled={!spielt} aria-pressed={o.an} aria-label={o.laut} className={`${o.f === undefined ? "" : `f${o.f} `}${o.an ? "an " : ""}${o.leer ? "leer" : ""}`} onClick={() => onWahl(o.id)}><span className="name">{o.name}</span><span className="wert">{o.wert}</span></button>)}
      </div>
      {onSchritt && knopf(1)}
      {mehr}
    </div>
  );
}

/** Stange von a bis b in Farbe f mit Marken; blass = gehört gerade nicht dazu */
export function Stab({ raum, a, b, f, marken, blass, gross = () => false }: { raum: Raum; a: V; b: V; f: number; marken: readonly V[]; blass?: boolean; /** hervorgehobene Marken */ gross?: (i: number) => boolean }) {
  const [x1, y1] = raum.P(a), [x2, y2] = raum.P(b), kurz = Math.hypot(x2 - x1, y2 - y1) < 5, d = `M${raum.weg([a, b])}`;
  return (
    <g className={`st-stab f${f}${blass ? " blass" : ""}`}>
      {kurz ? <><circle className="ende" cx={x2} cy={y2} r={9} /><circle className="loch" cx={x2} cy={y2} r={3} /></> : <><path className="rand" d={d} /><path className="kern" d={d} /><path className="muster" d={d} />{marken.map((m, i) => { const [x, y] = raum.P(m); return <circle key={i} className="marke" cx={x} cy={y} r={gross(i) ? 3 : 1.9} />; })}</>}
    </g>
  );
}
/** Schild mit Text und Saum, der es überall lesbar hält */
export const Schild = ({ x, y, text, klasse = "", g = 13 }: { x: number; y: number; text: string; klasse?: string; g?: number }) => <text className={`st-schild ${klasse}`} x={x} y={y} fontSize={g}>{text}</text>;

/** Stellen für die Namen der Stangen: an einem Ende, möglichst weit weg von den anderen Namen, von besetzt und von schon gezeichneten Texten (Stellen im Bild) */
export function namensorte(raum: Raum, staebe: readonly (readonly [V, V])[], besetzt: readonly V[], oben = 0, texte: readonly (readonly number[])[] = []): [number, number][] {
  const voll = [...besetzt.map((p) => raum.P(p)), ...texte], out: [number, number][] = [];
  for (const [a, b] of staebe) {
    const [p, q] = [raum.P(a), raum.P(b)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = l < 10 ? 0 : (q[0] - p[0]) / l, uy = l < 10 ? 0 : (q[1] - p[1]) / l;
    const wahl = (l < 10 ? [[0, -19], [0, 19], [26, 0], [-26, 0]].map(([x, y]) => [q[0] + x, q[1] + y]) : ([[q, 1], [p, -1]] as const).flatMap(([e, s]) => [[e[0] + 20 * s * ux, e[1] + 15 * s * uy], [e[0] - 14 * s * ux + 15 * uy, e[1] - 14 * s * uy - 15 * ux], [e[0] - 14 * s * ux - 15 * uy, e[1] - 14 * s * uy + 15 * ux]]))
      .map(([x, y]): [number, number] => [Math.max(16, Math.min(350, x)), Math.max(oben + 9, Math.min(raum.hoehe - 9, y))]);
    // die erste Stelle mit genug Platz, sonst die freieste
    const luft = wahl.map((w) => Math.min(99, ...voll.map((v) => Math.hypot((w[0] - v[0]) * 0.8, w[1] - v[1])), ...out.map((v) => Math.hypot((w[0] - v[0]) * 0.65, w[1] - v[1])))), i = luft.findIndex((x) => x > 19), ort = wahl[i < 0 ? luft.indexOf(Math.max(...luft)) : i];
    out.push(ort);
  }
  return out;
}
/** Abstand der Stelle von der Strecke a–b im Bild und wie weit längs sie liegt (0 bis 1); lang = Länge im Bild */
export function amStab(raum: Raum, p: { x: number; y: number }, a: V, b: V): { d: number; u: number; lang: number } {
  const [x1, y1] = raum.P(a), [x2, y2] = raum.P(b), dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy, u = l2 < 1 ? 0 : Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.y - y1) * dy) / l2));
  return { d: Math.hypot(p.x - x1 - u * dx, p.y - y1 - u * dy), u, lang: Math.sqrt(l2) };
}
/** Zeichen für „längs geschaut“: Stange, die auf das Auge zukommt */
export const LAENGS = <><circle r={8} /><circle r={2.6} /><path d="M0 -11.4V-8M0 8V11.4M-11.4 0H-8M8 0H11.4" /></>;
