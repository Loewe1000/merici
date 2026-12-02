// Optik-Bilder (t: "optikbild", Klasse 5, ohne Lücke): Auge, Fotoapparat, Lochkamera und Prisma als Zeichnung. Mit regler lässt sich beim Auge die
// Helligkeit (Pupille), beim Fotoapparat die Blende verstellen; die Lichtstrahlen und die Helligkeit des Bildes folgen. Nichts wird gespeichert oder
// geprüft: Geprüft wird die Frage danach (Zuordnen, Auswahl). Beschriftung mit Buchstaben (marken), damit das Bild nicht schon die Antwort nennt.
import { useId, useState, type ReactNode } from "react";
import type { OptikbildContent } from "../../content";
import { marke, optikbildText } from "../../content/physik/optikbild";
import { BrechungSzene, RegenbogenSzene, SpiegelSzene, StreuungSzene } from "./optikbild-szenen";
import "./kleinformate.css";

const SPEKTRUM = ["#e53935", "#fb8c00", "#fdd835", "#43a047", "#1e88e5", "#8e24aa"];
const W = 640;

/** Marke: Buchstabe im Kreis mit Linie zum Teil */
function Marke({ i, x, y, zx, zy, name }: { i: number; x: number; y: number; zx: number; zy: number; name?: string }) {
  if (name) {
    // Schrift 21 (bei verkleinerter Anzeige noch mindestens 14 px)
    const b = 26 + name.length * 12;
    return (
      <g className="obd-marke name">
        <line x1={x} y1={y} x2={zx} y2={zy} />
        <circle cx={zx} cy={zy} r={4} className="punkt" />
        <rect x={x - b / 2} y={y - 19} width={b} height={38} rx={19} />
        <text x={x} y={y + 7}>{name}</text>
      </g>
    );
  }
  return (
    <g className="obd-marke">
      <line x1={x} y1={y} x2={zx} y2={zy} />
      <circle cx={zx} cy={zy} r={4} className="punkt" />
      <circle cx={x} cy={y} r={19} />
      <text x={x} y={y + 7.5}>{marke(i)}</text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Auge

function Auge({ p, marken, namen }: { p: number; marken: boolean; namen: boolean }) {
  const abstaende = [-36, -24, -12, 0, 12, 24, 36];
  const R = 104, cx = 390, cy = 150;
  const bogen = (grad: number) => [cx + R * Math.cos((grad * Math.PI) / 180), cy + R * Math.sin((grad * Math.PI) / 180)] as const;
  const [a0x, a0y] = bogen(-62), [a1x, a1y] = bogen(62);
  return (
    <>
      <circle cx={cx} cy={cy} r={112} className="obd-haut" />
      <path d={`M${a0x} ${a0y} A${R} ${R} 0 0 1 ${a1x} ${a1y}`} className="obd-netz" />
      <path d="M494 152 L588 196" className="obd-nerv" />
      <path d="M300 92 Q246 150 300 208 Z" className="obd-horn" />
      <ellipse cx={327} cy={150} rx={13} ry={42} className="obd-linse" />
      <line x1={303} y1={92} x2={303} y2={150 - p} className="obd-iris" />
      <line x1={303} y1={150 + p} x2={303} y2={208} className="obd-iris" />
      {abstaende.map((d) => (Math.abs(d) <= p ? (
        <polyline key={d} className="obd-strahl" points={`20,${150 + d} 327,${150 + d} 494,150`} />
      ) : (
        <polyline key={d} className="obd-strahl" points={`20,${150 + d} 298,${150 + d}`} />
      )))}
      <circle cx={494} cy={150} r={12} className="obd-fleck" style={{ opacity: 0.25 + 0.75 * (p / 34) }} />
      {marken && namen && (
        <>
          <Marke i={0} x={112} y={36} zx={268} zy={122} name="Hornhaut" />
          <Marke i={1} x={330} y={24} zx={303} zy={104} name="Iris" />
          <Marke i={5} x={128} y={238} zx={303} zy={150} name="Pupille" />
          <Marke i={2} x={262} y={272} zx={330} zy={186} name="Linse" />
          <Marke i={3} x={516} y={270} zx={442} zy={238} name="Netzhaut" />
          <Marke i={4} x={556} y={100} zx={540} zy={174} name="Sehnerv" />
        </>
      )}
      {marken && !namen && (
        <>
          <Marke i={0} x={226} y={40} zx={268} zy={122} />
          <Marke i={1} x={324} y={30} zx={303} zy={104} />
          <Marke i={2} x={346} y={262} zx={330} zy={186} />
          <Marke i={3} x={462} y={268} zx={442} zy={238} />
          <Marke i={4} x={566} y={140} zx={540} zy={174} />
        </>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Fotoapparat

function Foto({ p, marken }: { p: number; marken: boolean }) {
  const abstaende = [-40, -28, -16, -4, 8, 20, 32, 44];
  const xL = 238, xB = 290, xS = 500;
  return (
    <>
      <rect x={190} y={62} width={330} height={176} rx={14} className="obd-gehaeuse" />
      <rect x={150} y={96} width={90} height={108} rx={8} className="obd-tubus" />
      <ellipse cx={xL} cy={150} rx={12} ry={52} className="obd-linse" />
      <line x1={xB} y1={84} x2={xB} y2={150 - p} className="obd-lamelle" />
      <line x1={xB} y1={150 + p} x2={xB} y2={216} className="obd-lamelle" />
      <rect x={xS} y={96} width={12} height={108} rx={2} className="obd-sensor" />
      {abstaende.map((d) => {
        const yb = 150 + d * (1 - (xB - xL) / (xS - xL));
        const offen = Math.abs(yb - 150) <= p;
        return offen
          ? <polyline key={d} className="obd-strahl" points={`20,${150 + d} ${xL},${150 + d} ${xS},150`} />
          : <polyline key={d} className="obd-strahl" points={`20,${150 + d} ${xL},${150 + d} ${xB - 2},${yb}`} />;
      })}
      <circle cx={xS} cy={150} r={12} className="obd-fleck" style={{ opacity: 0.2 + 0.8 * (p / 38) }} />
      {marken && (
        <>
          <Marke i={0} x={200} y={40} zx={xL} zy={106} />
          <Marke i={1} x={xB + 10} y={268} zx={xB} zy={206} />
          <Marke i={2} x={xS + 40} y={40} zx={xS + 6} zy={104} />
        </>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Lochkamera

const LOCH_H = { klein: 3, mittel: 9, gross: 24, fehlt: 0 } as const;

function Lochkamera({ n }: { n: OptikbildContent }) {
  const loch = n.loch ?? "klein", h = LOCH_H[loch], durch = n.wand === "durchsichtig", schirm = n.schirm !== "fehlt";
  const fid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const x0 = 200, x1 = 440, y0 = 150, oben = 76, unten = 224;
  const punkte = [{ x: 70, y: 112, name: "oben" }, { x: 70, y: 188, name: "unten" }];
  const strahlen = h === 0 ? [] : punkte.flatMap((q) => [-h, h].map((dy) => ({ q, yl: y0 + dy })));
  const ende = (q: { x: number; y: number }, yl: number) => { const t = (x1 - q.x) / (x0 - q.x); return q.y + (yl - q.y) * t; };
  return (
    <>
      <defs>
        <filter id={`${fid}u`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={loch === "gross" ? 7 : loch === "mittel" ? 3 : 0} /></filter>
      </defs>
      {durch && <rect x={x0} y={oben} width={x1 - x0} height={unten - oben} className="obd-hell" />}
      {/* Gegenstand: Kerze */}
      <g transform="translate(70 188)">
        <rect x={-9} y={-52} width={18} height={52} className="obd-kerze" rx={2} />
        <path d="M0 -76 C9 -66 8 -58 0 -54 C-8 -58 -9 -66 0 -76Z" className="obd-flamme" />
      </g>
      {/* Kasten */}
      <line x1={x0} y1={oben} x2={x1} y2={oben} className={"obd-wand" + (durch ? " durch" : "")} />
      <line x1={x0} y1={unten} x2={x1} y2={unten} className="obd-wand" />
      <line x1={x0} y1={oben} x2={x0} y2={y0 - Math.max(h, 0)} className="obd-wand" />
      <line x1={x0} y1={y0 + h} x2={x0} y2={unten} className="obd-wand" />
      {schirm && <line x1={x1} y1={oben} x2={x1} y2={unten} className="obd-papier" />}
      {strahlen.map((s, i) => {
        const ye = ende(s.q, s.yl);
        return <polyline key={i} className="obd-strahl" points={`${s.q.x},${s.q.y} ${x0},${s.yl} ${x1 + (schirm ? 0 : 60)},${ye + (schirm ? 0 : (ye - s.yl) * (60 / (x1 - x0)))}`} />;
      })}
      {durch && [250, 300, 350, 400].map((x) => <polyline key={x} className="obd-fremd" points={`${x},${oben - 34} ${x},${oben + 18}`} />)}
      {/* Bild auf dem Schirm: umgekehrte Kerze */}
      {schirm && h > 0 && (
        <g transform={`translate(${x1 - 4} ${y0 + 32}) scale(0.5 -0.5)`} filter={`url(#${fid}u)`} opacity={durch ? 0.35 : 1}>
          <rect x={-9} y={-52} width={18} height={52} className="obd-kerze" rx={2} />
          <path d="M0 -76 C9 -66 8 -58 0 -54 C-8 -58 -9 -66 0 -76Z" className="obd-flamme" />
        </g>
      )}
      {n.marken && (
        <>
          <Marke i={0} x={x0 + 56} y={oben - 40} zx={x0 + 70} zy={oben} />
          <Marke i={1} x={x0 - 40} y={y0 - 52} zx={x0} zy={y0 - Math.max(h, 4)} />
          <Marke i={2} x={x1 + 38} y={unten + 30} zx={x1} zy={unten - 20} />
        </>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Prisma

/** Schnittpunkt der Geraden durch p mit Richtung d und der Strecke a-b; null, wenn keiner */
function schnitt(p: [number, number], d: [number, number], a: [number, number], b: [number, number]): [number, number] | null {
  const e: [number, number] = [b[0] - a[0], b[1] - a[1]];
  const det = d[0] * e[1] - d[1] * e[0];
  if (Math.abs(det) < 1e-9) return null;
  const t = ((a[0] - p[0]) * e[1] - (a[1] - p[1]) * e[0]) / det;
  return [p[0] + d[0] * t, p[1] + d[1] * t];
}

function Prisma({ v }: { v: NonNullable<OptikbildContent["variante"]> }) {
  const P2: [number, number] = [309, 170];
  const winkel = [12, 14, 16, 18, 20, 22];
  const richt = (w: number): [number, number] => [Math.cos((w * Math.PI) / 180), Math.sin((w * Math.PI) / 180)];
  const einfach = v === "gruen";
  const farben = einfach ? [SPEKTRUM[3]!] : SPEKTRUM;
  const ws = einfach ? [17] : winkel;
  // weißes Licht wird weiß gezeichnet (mit dunklem Rand, damit es auf hellem Grund sichtbar bleibt), grünes Licht grün
  const ein = SPEKTRUM[3]!;
  const einKlasse = einfach ? "obd-gruen" : "obd-weiss";
  let rest: ReactNode = null;
  if (v === "zerlegen" || v === "gruen") {
    rest = (
      <>
        <line x1={600} y1={120} x2={600} y2={300} className="obd-schirm" />
        {ws.map((w, i) => { const d = richt(w); const y = P2[1] + d[1] * (600 - P2[0]) / d[0]; return <line key={i} x1={P2[0]} y1={P2[1]} x2={600} y2={y} stroke={farben[i]} className="obd-farbstrahl" />; })}
      </>
    );
  } else if (v === "zurueck") {
    const A: [number, number] = [388, 140], B: [number, number] = [488, 140], C: [number, number] = [438, 236];
    const R: [number, number] = [463, 188];
    rest = (
      <>
        <polygon points={`${A} ${B} ${C}`} className="obd-prisma" />
        {ws.map((w, i) => { const d = richt(w); const q = schnitt(P2, d, A, C) ?? A; return (<g key={i}><line x1={P2[0]} y1={P2[1]} x2={q[0]} y2={q[1]} stroke={farben[i]} className="obd-farbstrahl" /><line x1={q[0]} y1={q[1]} x2={R[0]} y2={R[1]} stroke={farben[i]} className="obd-farbstrahl" /></g>); })}
        <line x1={R[0]} y1={R[1]} x2={600} y2={R[1]} className="obd-weiss" />
      </>
    );
  } else {
    rest = (
      <>
        <ellipse cx={420} cy={212} rx={13} ry={74} className="obd-linse" />
        {ws.map((w, i) => { const d = richt(w); const y = P2[1] + d[1] * (420 - P2[0]) / d[0]; return (<g key={i}><line x1={P2[0]} y1={P2[1]} x2={420} y2={y} stroke={farben[i]} className="obd-farbstrahl" /><line x1={420} y1={y} x2={560} y2={218} stroke={farben[i]} className="obd-farbstrahl" /></g>); })}
        <circle cx={560} cy={218} r={13} className="obd-weissfleck" />
      </>
    );
  }
  return (
    <>
      <line x1={20} y1={150} x2={202} y2={150} stroke={einfach ? ein : undefined} className={einKlasse} />
      <polygon points="250,60 170,210 330,210" className="obd-prisma" />
      <line x1={202} y1={150} x2={P2[0]} y2={P2[1]} stroke={einfach ? ein : undefined} className={einKlasse} />
      {rest}
    </>
  );
}

// ---------------------------------------------------------------------------

export function OptikbildView({ node }: { node: OptikbildContent }) {
  if (node.motiv === "spiegel") return <SpiegelSzene node={node} />;
  if (node.motiv === "streuung") return <StreuungSzene node={node} />;
  if (node.motiv === "brechung") return <BrechungSzene node={node} />;
  if (node.motiv === "regenbogen") return <RegenbogenSzene node={node} />;
  return <OptikbildAlt node={node} />;
}

function OptikbildAlt({ node }: { node: OptikbildContent }) {
  const [wert, setWert] = useState(node.start ?? 0.5);
  const sliderId = useId();
  const hatRegler = !!node.regler && (node.motiv === "auge" || node.motiv === "foto");
  const auge = node.motiv === "auge";
  const p = auge ? 34 - 26 * wert : 6 + 32 * wert; // Pupille bzw. Blende: halbe Öffnung
  const hoehe = node.motiv === "prisma" ? 320 : 300;
  const wort = auge ? (wert < 0.2 ? "dunkel" : wert > 0.8 ? "sehr hell" : "mittel hell") : (wert < 0.2 ? "fast zu" : wert > 0.8 ? "weit offen" : "halb offen");
  const beschr = optikbildText(node);
  return (
    <div className="ct-optikbild">
      <svg className="ct-svg obd-szene" viewBox={`0 0 ${W} ${hoehe}`} role="img" aria-label={beschr}>
        {auge && <Auge p={p} marken={!!node.marken || !!node.beschriftet} namen={!!node.beschriftet} />}
        {node.motiv === "foto" && <Foto p={p} marken={!!node.marken} />}
        {node.motiv === "lochkamera" && <Lochkamera n={node} />}
        {node.motiv === "prisma" && <Prisma v={node.variante ?? "zerlegen"} />}
      </svg>
      {node.caption && <p className="pb-caption">{node.caption}</p>}
      {hatRegler && (
        <div className="obd-regler">
          <label htmlFor={sliderId} className="ob-name">{auge ? "Helligkeit im Raum" : "Blende"}</label>
          <input id={sliderId} type="range" min={0} max={1} step={0.05} value={wert} onChange={(e) => setWert(Number(e.target.value))}
            aria-label={auge ? "Helligkeit im Raum" : "Blende"} aria-valuetext={auge ? `${wort}, die Pupille ist ${wert > 0.5 ? "klein" : "groß"}` : `${wort}, ${wert > 0.5 ? "viel" : "wenig"} Licht kommt durch`} />
          <div className="ob-enden"><span>{auge ? "dunkel" : "fast zu"}</span><span>{auge ? "hell" : "weit offen"}</span></div>
          <p className="match-sr" role="status" aria-live="polite">{auge ? `Der Raum ist ${wort}. Die Pupille ist ${wert > 0.5 ? "klein" : "groß"}.` : `Die Blende ist ${wort}.`}</p>
        </div>
      )}
        </div>
  );
}
