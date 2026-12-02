import { useId } from "react";
import type { GraphKante, GraphKnoten } from "../../../content/kodier/aufgaben";
import { graphText } from "../../../content/kodier/anzeigen";
import "./kodier.css";
import "./bausteine.css";

interface Punkt {
  x: number;
  y: number;
}
interface Mass {
  kreis: boolean;
  /** Halbe Breite und Höhe der Form (beim Kreis der Radius), ohne den äußeren Ring des Endzustands */
  rx: number;
  ry: number;
  /** Abstand des äußeren Rings vom Rand (nur Endzustand) */
  ring: number;
}

const RING = 6;

function mass(k: GraphKnoten): Mass {
  const n = [...k.text].length;
  if ((k.form ?? "kreis") === "kreis") {
    const r = Math.max(26, Math.min(44, 14 + n * 6.5));
    return { kreis: true, rx: r, ry: r, ring: k.ende ? RING : 0 };
  }
  return { kreis: false, rx: Math.max(36, (n * 9.5 + 30) / 2), ry: 21, ring: k.ende ? RING - 1 : 0 };
}

/** Der Punkt am Rand des Knotens (samt Ring), in Richtung eines Zielpunkts */
function rand(k: GraphKnoten, m: Mass, ziel: Punkt): Punkt {
  const dx = ziel.x - k.x;
  const dy = ziel.y - k.y;
  const laenge = Math.hypot(dx, dy) || 1;
  if (m.kreis) {
    const r = m.rx + m.ring;
    return { x: k.x + (dx / laenge) * r, y: k.y + (dy / laenge) * r };
  }
  const t = Math.min((m.rx + m.ring) / (Math.abs(dx) || 1e-9), (m.ry + m.ring) / (Math.abs(dy) || 1e-9));
  return { x: k.x + dx * t, y: k.y + dy * t };
}

const drehe = (p: Punkt, grad: number): Punkt => {
  const w = (grad * Math.PI) / 180;
  return { x: p.x * Math.cos(w) - p.y * Math.sin(w), y: p.x * Math.sin(w) + p.y * Math.cos(w) };
};
const LAGE_GRAD = { oben: 0, rechts: 90, unten: 180, links: 270 } as const;

interface Weg {
  d: string;
  /** Pfad in Knotenkoordinaten statt in Bildkoordinaten (Schleife) */
  drehung?: string;
  label?: Punkt;
  punkte: Punkt[];
}

/** Gerade oder gebogene Kante zwischen zwei Knoten */
function wegZwischen(kante: GraphKante, a: GraphKnoten, b: GraphKnoten, ma: Mass, mb: Mass, gegenlaeufig: boolean): Weg {
  const mitte = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const laenge = Math.hypot(dx, dy) || 1;
  const links = { x: dy / laenge, y: -dx / laenge };
  const bogen = kante.bogen ?? (gegenlaeufig ? 30 : 0);
  const seite = bogen === 0 ? 1 : Math.sign(bogen);
  if (bogen === 0) {
    const p1 = rand(a, ma, b);
    const p2 = rand(b, mb, a);
    return {
      d: `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`,
      label: { x: mitte.x + links.x * 14, y: mitte.y + links.y * 14 },
      punkte: [p1, p2],
    };
  }
  const c = { x: mitte.x + links.x * 2 * bogen, y: mitte.y + links.y * 2 * bogen };
  const p1 = rand(a, ma, c);
  const p2 = rand(b, mb, c);
  const q = { x: 0.25 * p1.x + 0.5 * c.x + 0.25 * p2.x, y: 0.25 * p1.y + 0.5 * c.y + 0.25 * p2.y };
  return { d: `M ${p1.x} ${p1.y} Q ${c.x} ${c.y} ${p2.x} ${p2.y}`, label: { x: q.x + links.x * 14 * seite, y: q.y + links.y * 14 * seite }, punkte: [p1, p2, q] };
}

/** Schleife auf einem Knoten, als Bogen oberhalb gezeichnet und um den Knoten gedreht */
function schleife(kante: GraphKante, k: GraphKnoten, m: Mass): Weg {
  const grad = LAGE_GRAD[kante.lage ?? "oben"];
  const quer = grad === 90 || grad === 270;
  const rb = (quer ? m.rx : m.ry) + m.ring;
  const spreizung = m.kreis ? rb * 0.5 : Math.min(16, rb * 0.6);
  const hoeheAnsatz = m.kreis ? Math.sqrt(rb * rb - spreizung * spreizung) : rb;
  const s = { x: -spreizung, y: -hoeheAnsatz };
  const e = { x: spreizung, y: -hoeheAnsatz };
  const hoch = Math.max(rb, 26) * 2.6;
  const d = `M ${s.x} ${s.y} C ${s.x - rb * 0.7} ${-hoch} ${e.x + rb * 0.7} ${-hoch} ${e.x} ${e.y}`;
  const gipfel = 0.25 * s.y + 0.75 * -hoch;
  const lokal = { x: 0, y: gipfel - 13 };
  const bild = drehe(lokal, grad);
  const punkte = [drehe({ x: -rb, y: gipfel - 26 }, grad), drehe({ x: rb, y: gipfel - 26 }, grad)].map((p) => ({ x: k.x + p.x, y: k.y + p.y }));
  return { d, drehung: `translate(${k.x} ${k.y}) rotate(${grad})`, label: { x: k.x + bild.x, y: k.y + bild.y }, punkte };
}

/**
 * Graph aus Knoten und Kanten als SVG: Kreise und Rechtecke, Endzustand mit doppeltem Kreis, Startpfeil, gerichtete oder
 * ungerichtete Kanten mit Beschriftung, Schleifen auf sich selbst, gebogene Hin- und Rückkanten. Der Ausschnitt ergibt
 * sich aus den Koordinaten. Farben und Schrift kommen aus den Tokens, hell und dunkel.
 */
export default function GraphAnzeige({ knoten, kanten, unterschrift }: { knoten: readonly GraphKnoten[]; kanten: readonly GraphKante[]; unterschrift?: string }) {
  const markerId = `kd-pfeil-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const nach = new Map(knoten.map((k) => [k.id, { k, m: mass(k) }]));
  const punkte: Punkt[] = [];

  const wege = kanten.flatMap((kante, i) => {
    const a = nach.get(kante.von);
    const b = nach.get(kante.nach);
    if (!a || !b) return [];
    const weg =
      kante.von === kante.nach
        ? schleife(kante, a.k, a.m)
        : wegZwischen(kante, a.k, b.k, a.m, b.m, kanten.some((x) => x.von === kante.nach && x.nach === kante.von));
    punkte.push(...weg.punkte);
    if (weg.label && kante.text) punkte.push({ x: weg.label.x - 4 * [...kante.text].length - 6, y: weg.label.y - 10 }, { x: weg.label.x + 4 * [...kante.text].length + 6, y: weg.label.y + 10 });
    return [{ kante, weg, i }];
  });
  for (const { k, m } of nach.values()) {
    punkte.push({ x: k.x - m.rx - m.ring - (k.start ? 50 : 0), y: k.y - m.ry - m.ring }, { x: k.x + m.rx + m.ring, y: k.y + m.ry + m.ring });
  }
  const rand0 = 16;
  const minX = Math.min(...punkte.map((p) => p.x)) - rand0;
  const minY = Math.min(...punkte.map((p) => p.y)) - rand0;
  const breite = Math.max(...punkte.map((p) => p.x)) + rand0 - minX;
  const hoehe = Math.max(...punkte.map((p) => p.y)) + rand0 - minY;

  return (
    <figure className="kd-comp kd-graph-rahmen">
      <svg
        className="kd-graph"
        viewBox={`${minX} ${minY} ${breite} ${hoehe}`}
        style={{ maxWidth: `${Math.round(breite * 1.3)}px` }}
        role="img"
        aria-label={graphText(knoten, kanten)}
      >
        <defs>
          <marker id={markerId} viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="13" markerHeight="13" markerUnits="userSpaceOnUse" orient="auto">
            <path className="kd-graph__pfeil" d="M 0 0 L 10 5 L 0 10 z" />
          </marker>
        </defs>
        {wege.map(({ kante, weg, i }) => (
          <path
            key={i}
            className="kd-graph__linie"
            data-hervor={kante.hervor ? "ja" : undefined}
            data-aus={nach.get(kante.von)?.k.aus || nach.get(kante.nach)?.k.aus ? "ja" : undefined}
            d={weg.d}
            transform={weg.drehung}
            markerEnd={kante.gerichtet ? `url(#${markerId})` : undefined}
          />
        ))}
        {knoten.filter((k) => k.start).map((k) => {
          const m = mass(k);
          const x1 = k.x - m.rx - m.ring;
          return <path key={`s-${k.id}`} className="kd-graph__linie" d={`M ${x1 - 46} ${k.y} L ${x1} ${k.y}`} markerEnd={`url(#${markerId})`} />;
        })}
        {knoten.map((k) => {
          const m = mass(k);
          const hervor = k.hervor ? "ja" : undefined;
          const aus = k.aus ? "ja" : undefined;
          return (
            <g key={k.id}>
              {m.kreis ? (
                <circle className="kd-graph__form" data-hervor={hervor} data-aus={aus} cx={k.x} cy={k.y} r={m.rx} />
              ) : (
                <rect className="kd-graph__form" data-hervor={hervor} data-aus={aus} x={k.x - m.rx} y={k.y - m.ry} width={m.rx * 2} height={m.ry * 2} rx={6} />
              )}
              {k.ende &&
                (m.kreis ? (
                  <circle className="kd-graph__form kd-graph__form--ring" data-hervor={hervor} cx={k.x} cy={k.y} r={m.rx + m.ring} />
                ) : (
                  <rect className="kd-graph__form kd-graph__form--ring" data-hervor={hervor} x={k.x - m.rx - m.ring} y={k.y - m.ry - m.ring} width={(m.rx + m.ring) * 2} height={(m.ry + m.ring) * 2} rx={9} />
                ))}
              <text className="kd-graph__text" data-aus={aus} x={k.x} y={k.y}>
                {k.text}
              </text>
              {k.aus && <path className="kd-graph__kreuz" d={`M ${k.x - m.rx + 6} ${k.y - m.ry + 6} L ${k.x + m.rx - 6} ${k.y + m.ry - 6} M ${k.x + m.rx - 6} ${k.y - m.ry + 6} L ${k.x - m.rx + 6} ${k.y + m.ry - 6}`} />}
            </g>
          );
        })}
        {wege.map(
          ({ kante, weg, i }) =>
            kante.text &&
            weg.label && (
              <text key={`t-${i}`} className="kd-graph__kantentext" x={weg.label.x} y={weg.label.y}>
                {kante.text}
              </text>
            ),
        )}
      </svg>
      {unterschrift && <figcaption>{unterschrift}</figcaption>}
    </figure>
  );
}
