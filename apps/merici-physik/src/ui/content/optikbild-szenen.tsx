// Weitere Optik-Bilder (t: "optikbild", Klasse 5), ohne Lücke: Spiegel mit Winkelmesser, Marken oder drehbarem Spiegel mit Zielscheibe, Streuung an glatter
// und rauer Fläche, Strohhalm im Wasser und Regenbogen. Nichts wird gespeichert oder geprüft: Geprüft wird die Frage danach.
// Bedienung: Regler (mindestens 44 px) und zusätzlich Ziehen am Spiegel (Pointer Capture); alles Wichtige steht auch im Text der Vorlesehilfe.
import { useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { OptikbildContent } from "../../content";
import { marke, optikbildText, reflektiertWinkel, ZIEL_TOLERANZ } from "../../content/physik/optikbild";

const W = 640;
const SPEKTRUM = ["#e53935", "#fb8c00", "#fdd835", "#43a047", "#1e88e5", "#8e24aa"];
const rad = (g: number) => (g * Math.PI) / 180;
type P = readonly [number, number];
const f = (n: number) => Number(n.toFixed(1));

/** kleine Pfeilspitze auf der Strecke a→b bei Anteil t */
function Spitze({ a, b, t = 0.55, groesse = 11, klasse }: { a: P; b: P; t?: number; groesse?: number; klasse: string }) {
  const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
  const w = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const p = (dw: number, l: number): string => `${f(x + Math.cos(w + dw) * l)},${f(y + Math.sin(w + dw) * l)}`;
  return <polygon className={klasse} points={`${f(x + Math.cos(w) * groesse * 0.6)},${f(y + Math.sin(w) * groesse * 0.6)} ${p(Math.PI - 0.5, groesse)} ${p(Math.PI + 0.5, groesse)}`} />;
}

// ---------------------------------------------------------------------------
// Spiegel

const SH = 290, MX = 320, MY = 240;
/** Punkt im Abstand r vom Auftreffpunkt unter dem Winkel w zum Lot; seite +1 = rechts, −1 = links */
const polar = (w: number, r: number, seite: number): P => [MX + seite * r * Math.sin(rad(w)), MY - r * Math.cos(rad(w))];

export function SpiegelSzene({ node }: { node: OptikbildContent }) {
  const id = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const zieht = useRef(false);
  const [v, setV] = useState(node.neigung ?? 0);
  const regler = !!node.regler;
  const alpha = node.alpha ?? 40;
  const sEin = node.seite === "rechts" ? 1 : -1, sAus = -sEin;
  const theta = regler ? reflektiertWinkel(alpha, v) : alpha;
  const zeige = regler ? "beide" : node.zeige ?? "beide";
  const treffer = regler && node.ziel !== undefined && Math.abs(theta - node.ziel) <= ZIEL_TOLERANZ;
  const M: P = [MX, MY];
  const S = polar(alpha, 195, sEin), E = polar(theta, 195, sAus);
  const markenSeite = zeige === "aus" ? sEin : sAus;

  const zieh = (e: ReactPointerEvent) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!zieht.current || !svg || !m) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(m.inverse());
    let dx = p.x - MX, dy = p.y - MY;
    if (dx < 0) { dx = -dx; dy = -dy; }
    if (dx < 12) return;
    setV(Math.max(-30, Math.min(30, Math.round((Math.atan2(dy, dx) * 180) / Math.PI))));
  };

  const skala = [], skalaZahlen = [];
  if (node.messen && !regler) {
    for (let k = -90; k <= 90; k += 5) {
      const gross = k % 10 === 0;
      const a = polar(Math.abs(k), 120, k < 0 ? -1 : 1), b = polar(Math.abs(k), 120 - (gross ? 15 : 8), k < 0 ? -1 : 1);
      skala.push(<line key={k} x1={f(a[0])} y1={f(a[1])} x2={f(b[0])} y2={f(b[1])} className={gross ? "obd-skala gross" : "obd-skala"} />);
      if (gross) {
        // Zahlen außerhalb des Bogens, über den Strahlen gezeichnet (mit Rand); die 90 steht jenseits des Spiegelendes statt auf der Spiegellinie
        const seite = k < 0 ? -1 : 1;
        const t = Math.abs(k) === 90 ? ([MX + seite * 192, MY] as P) : polar(Math.abs(k), 150, seite);
        skalaZahlen.push(<text key={`t${k}`} x={f(t[0])} y={f(t[1] + 6)} className="obd-skalatext">{Math.abs(k)}</text>);
      }
    }
  }
  const status = regler
    ? (node.ziel !== undefined ? (treffer ? "Der Strahl trifft das Ziel." : "Der Strahl trifft das Ziel noch nicht.") : "")
    : "";
  const beschreibung = regler ? `${v === 0 ? "Der Spiegel liegt waagerecht" : `Der Spiegel ist um ${Math.abs(v)} Grad ${v > 0 ? "rechtsherum" : "linksherum"} gedreht`}. ${status}` : "";

  return (
    <div className="ct-optikbild">
      <svg ref={svgRef} className="ct-svg obd-szene" viewBox={`0 0 ${W} ${SH}`} role="img" aria-label={optikbildText(node)}>
        {node.messen && !regler && (
          <>
            <path d={`M${MX - 120} ${MY} A120 120 0 0 1 ${MX + 120} ${MY} Z`} className="obd-wm" />
            {skala}
          </>
        )}
        {/* Spiegel mit Lot, im Regler-Modus drehbar */}
        <g transform={regler ? `rotate(${v} ${MX} ${MY})` : undefined}>
          <line x1={MX} y1={MY + 28} x2={MX} y2={MY - 178} className="obd-lot" />
          {Array.from({ length: 15 }, (_, i) => MX - 154 + i * 22).map((x) => <line key={x} x1={x} y1={MY + 2} x2={x - 11} y2={MY + 16} className="obd-hatch" />)}
          <line x1={MX - 160} y1={MY} x2={MX + 160} y2={MY} className="obd-spiegel" />
          {regler && (
            <rect x={MX - 175} y={MY - 24} width={350} height={48} className="obd-griff" style={{ touchAction: "none" }}
              onPointerDown={(e) => { zieht.current = true; (e.currentTarget as Element).setPointerCapture(e.pointerId); zieh(e); }}
              onPointerMove={zieh} onPointerUp={() => { zieht.current = false; }} onPointerCancel={() => { zieht.current = false; }} />
          )}
        </g>
        {!regler && <text x={MX - 6} y={MY - 183} className="obd-text" textAnchor="end">Lot</text>}
        {!regler && <text x={MX + 150} y={MY + 42} className="obd-text" textAnchor="end">Spiegel</text>}
        {zeige !== "aus" && (<><line x1={S[0]} y1={S[1]} x2={MX} y2={MY} className="obd-lichtstrahl" /><Spitze a={S} b={M} klasse="obd-spitze" /></>)}
        {zeige !== "ein" && (<><line x1={MX} y1={MY} x2={E[0]} y2={E[1]} className={"obd-lichtstrahl" + (zeige === "beide" && !regler ? " zurueck" : "")} /><Spitze a={M} b={E} klasse={"obd-spitze" + (zeige === "beide" && !regler ? " zurueck" : "")} /></>)}
        <circle cx={MX} cy={MY} r={4.5} className="obd-auftreff" />
        {skalaZahlen}
        {/* Marken auf der Seite des nicht gezeigten Strahls */}
        {(node.zielMarken ?? []).map((k, i) => {
          const a = polar(k, 150, markenSeite), b = polar(k, 163, markenSeite), c = polar(k, 181, markenSeite);
          return (
            <g key={i} className="obd-marke">
              <line x1={f(a[0])} y1={f(a[1])} x2={f(b[0])} y2={f(b[1])} />
              <circle cx={f(c[0])} cy={f(c[1])} r={19} />
              <text x={f(c[0])} y={f(c[1] + 7.5)}>{marke(i)}</text>
            </g>
          );
        })}
        {/* Zielscheibe */}
        {regler && node.ziel !== undefined && (() => {
          const z = polar(node.ziel, 178, sAus);
          return (
            <g className={"obd-ziel" + (treffer ? " treffer" : "")} transform={`translate(${f(z[0])} ${f(z[1])})`}>
              <circle r={21} className="r1" /><circle r={13} className="r2" /><circle r={5.5} className="r3" />
            </g>
          );
        })()}
      </svg>
      {node.caption && <p className="pb-caption">{node.caption}</p>}
      {regler && (
        <div className="obd-regler">
          <label htmlFor={`${id}s`} className="ob-name">Spiegel drehen</label>
          <input id={`${id}s`} type="range" min={-30} max={30} step={1} value={v} onChange={(e) => setV(Number(e.target.value))}
            aria-label="Spiegel drehen" aria-valuetext={`${v === 0 ? "waagerecht" : `${Math.abs(v)} Grad ${v > 0 ? "rechtsherum" : "linksherum"}`}${status ? `. ${status}` : ""}`} />
          <div className="ob-enden"><span>linksherum</span><span>rechtsherum</span></div>
          <p className="match-sr" role="status" aria-live="polite">{beschreibung}</p>
          {node.ziel !== undefined && <p className={"obd-treffer" + (treffer ? " ja" : "")} aria-hidden="true">{treffer ? "Treffer!" : " "}</p>}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Streuung: Lichtbündel an einer Fläche, Rauheit per Regler

const KIPP = [-24, 15, -8, 26, -17];

export function StreuungSzene({ node }: { node: OptikbildContent }) {
  const id = useId();
  const [r, setR] = useState(node.start ?? 0);
  const einfall = 35, y0 = 226;
  const d: P = [Math.sin(rad(einfall)), Math.cos(rad(einfall))];
  const treffer = KIPP.map((_, i) => [196 + i * 56, y0] as P);
  const wort = r < 0.15 ? "glatt" : r > 0.7 ? "rau" : "ein wenig rau";
  return (
    <div className="ct-optikbild">
      <svg className="ct-svg obd-szene" viewBox={`0 0 ${W} 290`} role="img" aria-label={optikbildText({ ...node, start: r })}>
        <rect x={150} y={y0 + 6} width={340} height={40} className="obd-boden" />
        <line x1={150} y1={y0} x2={490} y2={y0} className="obd-basis" style={{ opacity: Math.max(0, 1 - r * 2.2) }} />
        {treffer.map((h, i) => {
          const tau = KIPP[i]! * r;
          const n: P = [Math.sin(rad(tau)), -Math.cos(rad(tau))];
          const dn = d[0] * n[0] + d[1] * n[1];
          const rv: P = [d[0] - 2 * dn * n[0], d[1] - 2 * dn * n[1]];
          const a: P = [h[0] - d[0] * 150, h[1] - d[1] * 150], e: P = [h[0] + rv[0] * 130, h[1] + rv[1] * 130];
          const t: P = [Math.cos(rad(tau)) * 21, Math.sin(rad(tau)) * 21];
          return (
            <g key={i}>
              <line x1={f(a[0])} y1={f(a[1])} x2={h[0]} y2={h[1]} className="obd-lichtstrahl duenn" />
              <Spitze a={a} b={h} t={0.5} groesse={8} klasse="obd-spitze" />
              <line x1={h[0]} y1={h[1]} x2={f(e[0])} y2={f(e[1])} className="obd-lichtstrahl duenn zurueck" />
              <Spitze a={h} b={e} t={0.7} groesse={8} klasse="obd-spitze zurueck" />
              <line x1={f(h[0] - t[0])} y1={f(h[1] - t[1])} x2={f(h[0] + t[0])} y2={f(h[1] + t[1])} className="obd-spiegel kurz" />
            </g>
          );
        })}
      </svg>
      {node.caption && <p className="pb-caption">{node.caption}</p>}
      {node.regler && (
        <div className="obd-regler">
          <label htmlFor={`${id}s`} className="ob-name">Oberfläche</label>
          <input id={`${id}s`} type="range" min={0} max={1} step={0.05} value={r} onChange={(e) => setR(Number(e.target.value))}
            aria-label="Oberfläche" aria-valuetext={wort} />
          <div className="ob-enden"><span>glatt</span><span>rau</span></div>
          <p className="match-sr" role="status" aria-live="polite">{`Die Fläche ist ${wort}.`}</p>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Strohhalm im Wasserglas

export function BrechungSzene({ node }: { node: OptikbildContent }) {
  const yW = 150;
  return (
    <div className="ct-optikbild">
      <svg className="ct-svg obd-szene" viewBox={`0 0 ${W} 290`} role="img" aria-label={optikbildText(node)}>
        <rect x={236} y={yW} width={168} height={110} className="obd-wasser" />
        <path d={`M236 70 L236 260 Q236 270 246 270 L394 270 Q404 270 404 260 L404 70`} className="obd-glas" />
        <line x1={236} y1={yW} x2={404} y2={yW} className="obd-oberflaeche" />
        {/* wirklicher Halm gestrichelt, gesehener Halm durchgezogen */}
        <line x1={402} y1={30} x2={346} y2={246} className="obd-halm wahr" />
        <polyline points={`402,30 ${f(402 - 56 * (yW - 30) / 216)},${yW} 292,${yW + 66}`} className="obd-halm" />
        <text x={132} y={yW - 12} className="obd-text" textAnchor="middle">Luft</text>
        <text x={132} y={yW + 24} className="obd-text" textAnchor="middle">Wasser</text>
        <line x1={186} y1={yW} x2={226} y2={yW} className="obd-oberflaeche duenn" />
        <text x={422} y={98} className="obd-text klein">so liegt er wirklich</text>
        <line x1={446} y1={108} x2={372} y2={190} className="obd-zeiger gestrichelt" />
        <text x={422} y={244} className="obd-text klein">so sieht er aus</text>
        <line x1={418} y1={232} x2={312} y2={yW + 54} className="obd-zeiger" />
      </svg>
      {node.caption && <p className="pb-caption">{node.caption}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Regenbogen

export function RegenbogenSzene({ node }: { node: OptikbildContent }) {
  if (node.variante === "tropfen") {
    const cx = 340, cy = 150, R = 78;
    const pt = (w: number): P => [cx + R * Math.cos(rad(w)), cy - R * Math.sin(rad(w))];
    const A = pt(150), B = pt(-35), C = pt(-135);
    const richtungen = [158, 161.5, 165, 168.5, 172, 175.5];
    return (
      <div className="ct-optikbild">
        <svg className="ct-svg obd-szene" viewBox={`0 0 ${W} 300`} role="img" aria-label={optikbildText(node)}>
          <circle cx={cx} cy={cy} r={R} className="obd-tropfen" />
          <line x1={20} y1={A[1]} x2={A[0]} y2={A[1]} className="obd-weiss" />
          <Spitze a={[20, A[1]]} b={A} t={0.5} klasse="obd-spitze weiss" />
          <polyline points={`${f(A[0])},${f(A[1])} ${f(B[0])},${f(B[1])} ${f(C[0])},${f(C[1])}`} className="obd-weiss innen" />
          {richtungen.map((w, i) => (
            <line key={i} x1={f(C[0])} y1={f(C[1])} x2={f(C[0] + Math.cos(rad(w)) * 190)} y2={f(C[1] + Math.sin(rad(w)) * 190)} stroke={SPEKTRUM[i]} className="obd-farbstrahl" />
          ))}
          <text x={28} y={A[1] - 14} className="obd-text">Sonnenlicht</text>
          <text x={cx + R + 14} y={cy + 4} className="obd-text">Regentropfen</text>
        </svg>
        {node.caption && <p className="pb-caption">{node.caption}</p>}
      </div>
    );
  }
  const bx = 410, by = 236;
  return (
    <div className="ct-optikbild">
      <svg className="ct-svg obd-szene" viewBox={`0 0 ${W} 290`} role="img" aria-label={optikbildText(node)}>
        {/* Regen */}
        {Array.from({ length: 22 }, (_, i) => ({ x: 300 + (i % 11) * 28 + (i > 10 ? 12 : 0), y: 96 + Math.floor(i / 11) * 62 + ((i * 17) % 23) })).map((q, i) => (
          <line key={i} x1={q.x} y1={q.y} x2={q.x - 6} y2={q.y + 22} className="obd-regen" />
        ))}
        {SPEKTRUM.map((c, i) => <path key={c} d={`M${bx - (175 - i * 11)} ${by} A${175 - i * 11} ${175 - i * 11} 0 0 1 ${bx + (175 - i * 11)} ${by}`} stroke={c} className="obd-bogen" />)}
        <rect x={0} y={by} width={W} height={54} className="obd-boden" />
        {/* Sonne hinter dem Beobachter */}
        <circle cx={46} cy={60} r={26} className="obd-sonne" />
        {[0, 1, 2].map((i) => <line key={i} x1={80} y1={72 + i * 16} x2={330} y2={120 + i * 42} className="obd-sonnenstrahl" />)}
        {/* Beobachter */}
        <g className="obd-person">
          <circle cx={196} cy={188} r={13} />
          <line x1={196} y1={201} x2={196} y2={240} /><line x1={196} y1={212} x2={180} y2={228} /><line x1={196} y1={212} x2={212} y2={228} />
          <line x1={196} y1={240} x2={184} y2={266} /><line x1={196} y1={240} x2={208} y2={266} />
        </g>
      </svg>
      {node.caption && <p className="pb-caption">{node.caption}</p>}
    </div>
  );
}
