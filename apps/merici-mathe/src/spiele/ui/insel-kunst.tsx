// Gemeinsame Zeichnungen der Schatzsuchen (Schatzkarte, Piratenkarte): Meer, Insel, Palmen, Truhe, Sand, Krabbe.
// Alles selbst gezeichnet (SVG), Bewegung nur mit CSS (insel-kunst.css, bei „weniger Bewegung“ aus).
import "./insel-kunst.css";

/** Meer und Insel hinter einem Gitter. Das Gitter liegt bei x0..x0+b (quadratisch), ringsum `rand` Platz. */
export function InselGrund({ b, rand }: { b: number; rand: number }) {
  const w = b + 2 * rand;
  const m = w / 2;
  const k = rand * 0.86;
  const strand = (d: number) => {
    const a = rand - d, e = w - rand + d, r = 34;
    return `M${a + r} ${a} Q${m * 0.6} ${a - 9} ${m} ${a} T${e - r} ${a} Q${e} ${a} ${e} ${a + r} Q${e + 9} ${m * 0.7} ${e} ${m} T${e} ${e - r} Q${e} ${e} ${e - r} ${e} Q${m * 1.35} ${e + 9} ${m} ${e} T${a + r} ${e} Q${a} ${e} ${a} ${e - r} Q${a - 9} ${m * 1.3} ${a} ${m} T${a} ${a + r} Q${a} ${a} ${a + r} ${a}Z`;
  };
  return (
    <g aria-hidden="true">
      <rect x={0} y={0} width={w} height={w} rx={22} className="ik-meer" />
      {[0.08, 0.3, 0.55, 0.78, 0.96].map((f, i) => (
        <g key={f} className={"ik-welle w" + (i % 3)}>
          <path d={`M${w * ((i * 0.37) % 0.7) + 8} ${w * f} q9 -8 18 0 t18 0 t18 0`} />
          <path d={`M${w * ((i * 0.61 + 0.35) % 0.8)} ${w * (f * 0.9 + 0.06)} q8 -7 16 0 t16 0`} />
        </g>
      ))}
      <path d={strand(k * 0.82)} className="ik-schaum" />
      <path d={strand(k * 0.68)} className="ik-strand" />
      <path d={strand(6)} className="ik-sand" />
    </g>
  );
}

export function Palme({ x, y, s = 1, spiegel = false }: { x: number; y: number; s?: number; spiegel?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${spiegel ? -s : s} ${s})`} aria-hidden="true" className="ik-deko">
      <ellipse cx={4} cy={2} rx={17} ry={5} className="ik-schatten" />
      <path d="M0 0 Q9 -20 4 -44" className="ik-stamm" />
      <g className="ik-krone">
        <path d="M4 -44 Q-14 -60 -30 -44 Q-12 -48 4 -44Z M4 -44 Q22 -62 38 -46 Q20 -49 4 -44Z M4 -44 Q-8 -68 -22 -66 Q-4 -58 4 -44Z M4 -44 Q14 -70 30 -66 Q12 -58 4 -44Z M4 -44 Q-18 -46 -24 -28 Q-8 -40 4 -44Z M4 -44 Q26 -46 30 -30 Q16 -40 4 -44Z" className="ik-blatt" />
        <circle cx={1} cy={-41} r={4} className="ik-nuss" /><circle cx={8} cy={-40} r={4} className="ik-nuss" />
      </g>
    </g>
  );
}

export function Kompass({ x, y, r = 26 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true" className="ik-deko">
      <circle r={r} className="ik-kompass" />
      <path d={`M0 ${-r + 5} L6 0 L0 ${r - 5} L-6 0Z`} className="ik-nadel-s" />
      <path d={`M0 ${-r + 5} L6 0 L-6 0Z`} className="ik-nadel-n" />
      <text y={-r - 4} className="ik-n">N</text>
    </g>
  );
}

export function Schiff({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true" className="ik-deko">
      <g className="ik-schiff">
        <path d="M-24 0 H24 L16 11 H-16Z" className="ik-holz" />
        <path d="M0 -34 V0" className="ik-mast" />
        <path d="M2 -32 Q22 -20 2 -6Z M-2 -28 Q-18 -18 -2 -7Z" className="ik-segel" />
        <path d="M0 -34 l12 4 -12 4Z" className="ik-flagge" />
      </g>
    </g>
  );
}

/** Truhe, die aus dem Sand kommt und aufspringt; Münzen fliegen heraus */
export function Truhe({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="ik-truhe" role="img" aria-label="Die Schatztruhe ist offen">
      <circle r={40} className="ik-glanz" />
      {[[-30, -34], [-12, -46], [8, -50], [26, -36], [-2, -36], [16, -24]].map(([dx, dy], i) => (
        <circle key={i} r={6} className="ik-muenze" style={{ ["--dx" as string]: `${dx}px`, ["--dy" as string]: `${dy}px`, animationDelay: `${0.45 + i * 0.06}s` }} />
      ))}
      <g className="ik-kiste">
        <rect x={-23} y={-6} width={46} height={24} rx={3} className="ik-holz" />
        <path d="M-23 -6 H23 M-14 -6 V18 M14 -6 V18" className="ik-beschlag" />
        <ellipse cy={-6} rx={20} ry={5} className="ik-gold" />
        <g className="ik-deckel"><path d="M-23 -6 Q-23 -24 0 -24 Q23 -24 23 -6Z" className="ik-holz" /><path d="M-14 -7 V-21 M14 -7 V-21" className="ik-beschlag" /></g>
        <rect x={-5} y={0} width={10} height={10} rx={2} className="ik-gold" />
      </g>
    </g>
  );
}

/** Loch nach einem Fehlgriff, mit Krabbe oder altem Stiefel; dazu spritzt Sand */
export function Loch({ x, y, fund }: { x: number; y: number; fund: number }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true" className="ik-lochgruppe">
      <Sandwurf />
      <ellipse rx={17} ry={10} className="ik-loch" />
      {fund % 2 === 0 ? (
        <g className="ik-fund">
          <path d="M-13 -8 q-9 -1 -8 -10 M13 -8 q9 -1 8 -10 M-11 -1 l-7 6 M11 -1 l7 6 M-8 1 l-3 7 M8 1 l3 7" className="ik-krabbe-bein" />
          <ellipse cy={-5} rx={13} ry={9} className="ik-krabbe" />
          <circle cx={-5} cy={-10} r={3} className="ik-auge" /><circle cx={5} cy={-10} r={3} className="ik-auge" />
        </g>
      ) : (
        <g className="ik-fund"><path d="M-9 -24 h11 v14 q12 2 13 9 v5 h-24Z" className="ik-stiefel" /><path d="M-9 -18 h11" className="ik-beschlag" /></g>
      )}
    </g>
  );
}

export function Sandwurf() {
  return (
    <g className="ik-wurf">
      {Array.from({ length: 12 }, (_, i) => {
        const w = (i / 12) * Math.PI * 2;
        return <circle key={i} r={3 + (i % 3)} style={{ ["--dx" as string]: `${Math.cos(w) * (26 + (i % 4) * 7)}px`, ["--dy" as string]: `${Math.sin(w) * 18 - 14}px` }} />;
      })}
    </g>
  );
}

export function Muenze({ groesse = 18 }: { groesse?: number }) {
  return <svg width={groesse} height={groesse} viewBox="0 0 20 20" aria-hidden="true" className="ik-muenz-icon"><circle cx={10} cy={10} r={8.5} /><path d="M10 5.5 L11.6 8.6 L15 9 L12.5 11.3 L13.2 14.6 L10 13 L6.8 14.6 L7.5 11.3 L5 9 L8.4 8.6Z" /></svg>;
}
