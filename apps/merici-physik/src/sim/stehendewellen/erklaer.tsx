// Bilder und kleine Widgets für die Erklär-Level des Wellen-Kurses (Register: src/sim/erklaer/register.ts). Eigene Regler, ohne three.js.
import { useEffect, useState, type ReactNode } from "react";
import { ErklaerRegler } from "../erklaer/Regler";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const BLAU = "#1d6fd8", ORANGE = "#d9480f", SCHWARZ = "var(--ink)";

/** Zeit in Sekunden, läuft nur, solange `an` */
function useLauf(an: boolean, start = 0): [number, (t: number) => void] {
  const [t, setT] = useState(start);
  useEffect(() => {
    if (!an) return;
    let raf = 0, alt = 0;
    const bild = (ts: number) => {
      raf = requestAnimationFrame(bild);
      if (alt) setT((v) => v + Math.min(0.05, (ts - alt) / 1000));
      alt = ts;
    };
    raf = requestAnimationFrame(bild);
    return () => cancelAnimationFrame(raf);
  }, [an]);
  return [t, setT];
}

const linie = (f: (x: number) => number, von: number, bis: number, px: (x: number) => number, py: (y: number) => number, n = 160) =>
  Array.from({ length: n + 1 }, (_, i) => { const x = von + ((bis - von) * i) / n; return `${px(x).toFixed(1)},${py(f(x)).toFixed(1)}`; }).join(" ");

/** Maßpfeil mit zwei Spitzen */
function Mass({ x1, y1, x2, y2, farbe = SCHWARZ }: { x1: number; y1: number; x2: number; y2: number; farbe?: string }) {
  const w = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const spitze = (x: number, y: number, r: number) => <path d="M 0 0 L -10 -5 L -10 5 Z" transform={`translate(${x} ${y}) rotate(${r})`} fill={farbe} />;
  return <g><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={farbe} strokeWidth={2} />{spitze(x2, y2, w)}{spitze(x1, y1, w + 180)}</g>;
}

/** Momentbild y(x) und Verlauf y(t) einer Welle mit Regler für Frequenz und Amplitude */
export function GroessenWidget() {
  const [f, setF] = useState(1);
  const [amp, setAmp] = useState(3);
  const c = 2, lambda = c / f, T = 1 / f, A = (amp / 5) * 38;
  const px = (x: number) => 40 + (x / 4) * 420, pt = (t: number) => 40 + (t / 2) * 420;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 480 270" role="img" aria-label={`Oben ein Momentbild der Welle über dem Ort: Wellenlänge ${de(lambda, 1)} Meter. Unten der Verlauf an einer Stelle über der Zeit: Periode ${de(T, 2)} Sekunden.`}>
        <text x={8} y={20}>Momentbild: alle Orte zur selben Zeit</text>
        <line x1={40} x2={460} y1={75} y2={75} stroke="#8a93a0" />
        <polyline points={linie((x) => Math.sin((2 * Math.PI * x) / lambda), 0, 4, px, (y) => 75 - A * y)} fill="none" stroke={ORANGE} strokeWidth={3} />
        <Mass x1={px(lambda / 4)} y1={28} x2={px(lambda / 4 + lambda)} y2={28} />
        <text x={px(lambda * 0.75)} y={44} textAnchor="middle" className="kursiv">λ</text>
        <Mass x1={px(lambda / 4)} y1={75} x2={px(lambda / 4)} y2={75 - A} farbe={BLAU} />
        <text x={px(lambda / 4) + 8} y={70} className="kursiv">ŷ</text>
        <text x={460} y={130} textAnchor="end">Ort x von 0 bis 4 m</text>
        <text x={8} y={158}>Ein Punkt des Seils im Lauf der Zeit</text>
        <line x1={40} x2={460} y1={210} y2={210} stroke="#8a93a0" />
        <polyline points={linie((t) => Math.sin((2 * Math.PI * t) / T), 0, 2, pt, (y) => 210 - A * y)} fill="none" stroke={BLAU} strokeWidth={3} />
        <Mass x1={pt(T / 4)} y1={164} x2={pt(T / 4 + T)} y2={164} />
        <text x={pt(T * 0.75)} y={182} textAnchor="middle" className="kursiv">T</text>
        <text x={460} y={262} textAnchor="end">Zeit t von 0 bis 2 s</text>
      </svg>
      <ErklaerRegler label="Frequenz $f$ =" wert={f} text={`${de(f, 1)} Hz`} min={0.5} max={2} schritt={0.5} onChange={setF} />
      <ErklaerRegler label="Amplitude" wert={amp} text={`${amp} von 5`} min={1} max={5} schritt={1} onChange={setAmp} />
      <p className="erkl-zeile">Die Welle läuft mit 2,0 m/s: Periode {de(T, 2)} s, Wellenlänge {de(lambda, 1)} m.</p>
    </div>
  );
}

/** Teilchenkette: quer (transversal) oder längs (longitudinal) zur Ausbreitung */
export function RichtungWidget() {
  const [laengs, setLaengs] = useState(false);
  const [an, setAn] = useState(true);
  const [t] = useLauf(an);
  const n = 33, markiert = 12;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 480 150" role="img" aria-label={laengs ? "Längswelle: Die Teilchen pendeln in Ausbreitungsrichtung, es entstehen dichte und dünne Stellen." : "Querwelle: Die Teilchen pendeln senkrecht zur Ausbreitungsrichtung."}>
        {Array.from({ length: n }, (_, i) => {
          const ph = 2 * Math.PI * (t * 0.6 - i / 11);
          const x = 20 + i * 13.75 + (laengs ? 10 * Math.sin(ph) : 0);
          const y = 70 - (laengs ? 0 : 38 * Math.sin(ph));
          return <circle key={i} cx={x} cy={y} r={i === markiert ? 7 : 5} fill={i === markiert ? ORANGE : "#475569"} />;
        })}
        <line x1={20 + markiert * 13.75} x2={20 + markiert * 13.75} y1={20} y2={122} stroke={ORANGE} strokeDasharray="3 5" />
        <line x1={300} x2={450} y1={136} y2={136} stroke={SCHWARZ} strokeWidth={2} /><path d="M 462 136 l -13 -6 v 12 z" fill={SCHWARZ} />
        <text x={20} y={142}>Die Welle läuft nach rechts.</text>
      </svg>
      <div className="sp-knoepfe" role="group" aria-label="Art der Welle">
        <button type="button" className={"sp-knopf" + (!laengs ? " gewaehlt" : "")} aria-pressed={!laengs} onClick={() => setLaengs(false)}>transversal (quer)</button>
        <button type="button" className={"sp-knopf" + (laengs ? " gewaehlt" : "")} aria-pressed={laengs} onClick={() => setLaengs(true)}>longitudinal (längs)</button>
        <button type="button" className="sp-knopf" onClick={() => setAn(!an)}>{an ? "Anhalten" : "Laufen lassen"}</button>
      </div>
    </div>
  );
}

/** Zwei gegenläufige Wellen, ihre Summe und die Zeiger an einer Stelle */
export function UeberlagerungWidget() {
  const [an, setAn] = useState(false);
  const [t, setT] = useLauf(an, 1);
  const [x, setX] = useState(1);
  const tau = (t * 0.25) % 1; // Anteil einer Periode
  const lambda = 1; // in Wellenlängen
  const w = 2 * Math.PI * tau;
  const y1 = (u: number) => Math.sin(w - (2 * Math.PI * u) / lambda), y2 = (u: number) => Math.sin(w + (2 * Math.PI * u) / lambda);
  const xs = x / 8; // Stelle in Wellenlängen
  const px = (u: number) => 20 + (u / 2) * 320;
  const zx = 410, zy = 150, r = 32;
  const a1 = w - 2 * Math.PI * xs, a2 = w + 2 * Math.PI * xs;
  const s1 = [zx + r * Math.cos(a1), zy - r * Math.sin(a1)] as const;
  const s2 = [s1[0] + r * Math.cos(a2), s1[1] - r * Math.sin(a2)] as const;
  const zeiger = (a: readonly [number, number], b: readonly [number, number], farbe: string, dick = 3) => {
    const g = Math.atan2(b[1] - a[1], b[0] - a[0]), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return l < 1 ? null : <g><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={farbe} strokeWidth={dick} /><path d="M 0 0 L -9 -5 L -9 5 Z" transform={`translate(${b[0]} ${b[1]}) rotate(${(g * 180) / Math.PI})`} fill={farbe} /></g>;
  };
  const hoch = 20; // alle drei Reihen im selben senkrechten Maßstab, sonst lassen sich die Höhen nicht addieren
  const reihe = (y: number, titel: string, farbe: string, f: (u: number) => number, weit = 1) => (
    <g>
      <text x={8} y={y - weit * hoch - 10}>{titel}</text>
      <line x1={20} x2={340} y1={y} y2={y} stroke="#8a93a0" />
      <polyline points={linie(f, 0, 2, px, (v) => y - hoch * v)} fill="none" stroke={farbe} strokeWidth={3} />
      <circle cx={px(xs)} cy={y - hoch * f(xs)} r={5} fill={farbe} />
    </g>
  );
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 480 280" role="img" aria-label={`Oben eine Welle nach rechts, darunter eine nach links, unten ihre Summe. Rechts die zwei Zeiger an der markierten Stelle. Zeit ${de(tau, 2)} Perioden.`}>
        {reihe(52, "Welle nach rechts", BLAU, y1)}
        {reihe(122, "Welle nach links", ORANGE, y2)}
        {reihe(224, "Summe beider Wellen", "#111827", (u) => y1(u) + y2(u), 2)}
        <line x1={px(xs)} x2={px(xs)} y1={30} y2={272} stroke="#8a93a0" strokeDasharray="4 4" />
        <text x={350} y={78}>Zeiger an der</text><text x={350} y={96}>Stelle</text>
        <circle cx={zx} cy={zy} r={r} fill="none" stroke="#c4ccd8" />
        {zeiger([zx, zy], s1, BLAU)}{zeiger(s1, s2, ORANGE)}{zeiger([zx, zy], s2, "#111827", 4)}
        <text x={350} y={246}>Höhe der</text><text x={350} y={264}>Spitze: Summe</text>
      </svg>
      <ErklaerRegler label="Zeit" wert={Math.round(tau * 16) % 16} text={`${de(tau, 2)} Perioden`} min={0} max={15} schritt={1} onChange={(v) => { setAn(false); setT(v / 4); }} />
      <ErklaerRegler label="Stelle" wert={x} text={`${de(xs, 3)} λ`} min={0} max={16} schritt={1} onChange={setX} />
      <div className="sp-knoepfe"><button type="button" className="sp-knopf" onClick={() => setAn(!an)}>{an ? "Anhalten" : "Laufen lassen"}</button></div>
    </div>
  );
}

/** Umhüllende einer stehenden Welle mit Knoten und Bäuchen */
export function KnotenBild() {
  const px = (u: number) => 30 + (u / 1.5) * 420;
  const huelle = (v: number) => linie((u) => v * Math.sin(2 * Math.PI * u), 0, 1.5, px, (y) => 100 - 46 * y);
  return (
    <svg className="sp-svg" viewBox="0 0 480 210" role="img" aria-label="Stehende Welle: Sie schwingt zwischen zwei Kurven. Knoten K bleiben in Ruhe, Bäuche B schwingen am stärksten. Von Knoten zu Knoten ist es eine halbe Wellenlänge.">
      <line x1={30} x2={450} y1={100} y2={100} stroke="#8a93a0" />
      <polyline points={huelle(1)} fill="none" stroke={ORANGE} strokeWidth={3} />
      <polyline points={huelle(-1)} fill="none" stroke={ORANGE} strokeWidth={3} strokeDasharray="7 5" />
      {[0, 0.5, 1, 1.5].map((u) => <g key={u}><circle cx={px(u)} cy={100} r={6} fill={SCHWARZ} /><text x={px(u)} y={132} textAnchor="middle">K</text></g>)}
      {[0.25, 0.75, 1.25].map((u) => <text key={u} x={px(u)} y={44} textAnchor="middle">B</text>)}
      <Mass x1={px(0)} y1={164} x2={px(0.5)} y2={164} />
      <text x={px(0.25)} y={190} textAnchor="middle"><tspan className="kursiv">λ</tspan> / 2</text>
      <Mass x1={px(0.5)} y1={164} x2={px(1.5)} y2={164} farbe={BLAU} />
      <text x={px(1)} y={190} textAnchor="middle" className="kursiv">λ</text>
    </svg>
  );
}

/** Schallwelle vor einer Wand: Luftteilchen und Amplitude der Mikrofonspannung */
export function WandBild() {
  const [an, setAn] = useState(true);
  const [t] = useLauf(an);
  const k = (2 * Math.PI) / 160, wand = 420;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 480 220" role="img" aria-label="Luftteilchen vor einem Reflektor. An manchen Stellen ändert sich die Dichte stark, an anderen kaum. Darunter über dem Ort die Druckschwankung am Mikrofon und das Pendeln der Teilchen: Wo die Teilchen ruhen, schwankt der Druck am stärksten, so auch am Reflektor.">
        {Array.from({ length: 3 }, (_, r) => Array.from({ length: 41 }, (_, i) => {
          const x0 = 20 + i * 10;
          const aus = 9 * Math.sin(k * (wand - x0)) * Math.cos(t * 4);
          return <circle key={`${r}-${i}`} cx={x0 + aus} cy={34 + r * 18} r={3.4} fill="#475569" />;
        }))}
        <rect x={wand + 2} y={16} width={14} height={80} fill="#94a3b8" />
        <text x={wand + 9} y={112} textAnchor="middle">Reflektor</text>
        <text x={16} y={132} style={{ fill: ORANGE }}>Druck (Mikrofon)</text>
        <text x={210} y={132} style={{ fill: BLAU }}>Pendeln der Teilchen (gestrichelt)</text>
        <polyline points={linie((x) => Math.abs(Math.sin(k * (wand - x))), 20, wand, (x) => x, (y) => 196 - 52 * y)} fill="none" stroke={BLAU} strokeWidth={2} strokeDasharray="6 5" />
        <line x1={20} x2={wand} y1={196} y2={196} stroke="#8a93a0" />
        <polyline points={linie((x) => 0.3 + 0.7 * Math.abs(Math.cos(k * (wand - x))), 20, wand, (x) => x, (y) => 196 - 52 * y)} fill="none" stroke={ORANGE} strokeWidth={3} />
        <Mass x1={wand - 120} y1={208} x2={wand - 40} y2={208} />
        <text x={wand - 128} y={214} textAnchor="end">Minimum zu Minimum</text>
      </svg>
      <div className="sp-knoepfe"><button type="button" className="sp-knopf" onClick={() => setAn(!an)}>{an ? "Anhalten" : "Laufen lassen"}</button></div>
    </div>
  );
}

/** Zwei Sender: Wege, Gangunterschied und Zeigersumme (schematisch, Wellenlänge vergrößert) */
export function GangWidget() {
  const [y, setY] = useState(8);
  const L = 300, d = 80, lambda = 25; // Zeichenmaß
  const r1 = Math.hypot(L, y * 2 - d / 2), r2 = Math.hypot(L, y * 2 + d / 2);
  const ds = (r2 - r1) / lambda;
  const phi = 2 * Math.PI * ds;
  const sum = Math.abs(2 * Math.cos(phi / 2));
  const q1 = [40, 110 - d / 2] as const, q2 = [40, 110 + d / 2] as const, P = [40 + L, 110 - y * 2] as const;
  const o = [400, 110] as const, r = 30;
  const e1 = [o[0] + r, o[1]] as const, e2 = [e1[0] + r * Math.cos(phi), e1[1] - r * Math.sin(phi)] as const;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox="0 0 480 220" role="img" aria-label={`Zwei Sender links, ein Punkt rechts. Gangunterschied ${de(Math.abs(ds), 2)} Wellenlängen, Amplitude ${de(sum, 1)} mal so groß wie bei einem Sender.`}>
        <line x1={P[0]} x2={P[0]} y1={16} y2={204} stroke="#8a93a0" strokeWidth={2} />
        <line x1={q1[0]} y1={q1[1]} x2={P[0]} y2={P[1]} stroke={BLAU} strokeWidth={3} />
        <line x1={q2[0]} y1={q2[1]} x2={P[0]} y2={P[1]} stroke={ORANGE} strokeWidth={3} />
        <circle cx={q1[0]} cy={q1[1]} r={8} fill={BLAU} /><circle cx={q2[0]} cy={q2[1]} r={8} fill={ORANGE} />
        <circle cx={P[0]} cy={P[1]} r={7} fill={SCHWARZ} />
        <text x={8} y={q1[1] - 10}>Sender 1</text><text x={8} y={q2[1] + 24}>Sender 2</text>
        <text x={400} y={46} textAnchor="middle">Zeiger</text>
        <line x1={o[0]} y1={o[1]} x2={e1[0]} y2={e1[1]} stroke={BLAU} strokeWidth={4} />
        <line x1={e1[0]} y1={e1[1]} x2={e2[0]} y2={e2[1]} stroke={ORANGE} strokeWidth={4} />
        <line x1={o[0]} y1={o[1]} x2={e2[0]} y2={e2[1]} stroke={SCHWARZ} strokeWidth={3} strokeDasharray="5 4" />
        <circle cx={o[0]} cy={o[1]} r={4} fill={SCHWARZ} />
        <text x={400} y={190} textAnchor="middle">Summe: {de(sum, 1)}</text>
      </svg>
      <ErklaerRegler label="Ort des Punkts" wert={y} text={`Gangunterschied ${de(Math.abs(ds), 2)} λ`} min={-44} max={44} schritt={1} onChange={setY} />
    </div>
  );
}

/** Elektromagnetische Welle: elektrisches Feld senkrecht zur Ausbreitung */
export function EmBild() {
  const px = (u: number) => 50 + (u / 2) * 380;
  return (
    <svg className="sp-svg" viewBox="0 0 480 220" role="img" aria-label="Elektromagnetische Welle: Das elektrische Feld E steht senkrecht auf der Ausbreitungsrichtung, das magnetische Feld B senkrecht dazu und auf E.">
      <line x1={50} x2={455} y1={110} y2={110} stroke={SCHWARZ} strokeWidth={2} /><path d="M 468 110 l -14 -6 v 12 z" fill={SCHWARZ} />
      {Array.from({ length: 25 }, (_, i) => {
        const u = i / 12, v = Math.sin(2 * Math.PI * u);
        return <g key={i}><line x1={px(u)} x2={px(u)} y1={110} y2={110 - 70 * v} stroke={ORANGE} strokeWidth={2.5} /><line x1={px(u)} x2={px(u) - 26 * v} y1={110} y2={110 + 36 * v} stroke={BLAU} strokeWidth={2.5} /></g>;
      })}
      <polyline points={linie((u) => Math.sin(2 * Math.PI * u), 0, 2, px, (y) => 110 - 70 * y)} fill="none" stroke={ORANGE} strokeWidth={2} />
      <text x={px(0.25)} y={30} className="kursiv" style={{ fill: ORANGE, fontSize: 22 }}>E</text>
      <text x={px(0.25) - 52} y={158} className="kursiv" style={{ fill: BLAU, fontSize: 22 }}>B</text>
      <text x={470} y={40} textAnchor="end">Ausbreitung →</text>
      <text x={50} y={208}>Kein Stoff nötig: Die Felder selbst schwingen.</text>
    </svg>
  );
}

/** Ein Wellenberg an festem und losem Ende: vorher und nachher */
export function ReflexionBild() {
  const puls = (x0: number, y0: number, breite: number, mitte: number, h: number) =>
    linie((x) => h * Math.exp(-(((x - mitte) / 18) ** 2)), 0, breite, (x) => x0 + x, (v) => y0 - v);
  const reihe = (y: number, fest: boolean) => (
    <g>
      <text x={8} y={y - 62}>{fest ? "Festes Ende" : "Loses Ende"}</text>
      {[0, 250].map((x0, i) => (
        <g key={x0}>
          <polyline points={puls(x0 + 10, y, 195, i === 0 ? 80 : 110, i === 1 && fest ? -36 : 36)} fill="none" stroke={ORANGE} strokeWidth={3} />
          {fest
            ? <rect x={x0 + 205} y={y - 26} width={8} height={52} fill="#475569" />
            : <g><line x1={x0 + 209} x2={x0 + 209} y1={y - 44} y2={y + 32} stroke="#475569" strokeWidth={4} /><circle cx={x0 + 209} cy={y} r={7} fill="none" stroke="#475569" strokeWidth={3} /></g>}
          <text x={x0 + 105} y={y + 58} textAnchor="middle">{i === 0 ? "vorher →" : "← nachher"}</text>
        </g>
      ))}
    </g>
  );
  return (
    <svg className="sp-svg" viewBox="0 0 480 284" role="img" aria-label="Am festen Ende kommt ein Wellenberg als Wellental zurück, am losen Ende als Wellenberg.">
      {reihe(76, true)}
      {reihe(214, false)}
    </svg>
  );
}

/** Die ersten drei Eigenschwingungen eines an beiden Enden festen Seils */
export function EigenBild() {
  const px = (u: number) => 30 + u * 290;
  return (
    <svg className="sp-svg" viewBox="0 0 480 270" role="img" aria-label="Eigenschwingungen: ein Bauch bei halber Wellenlänge auf dem Seil, zwei Bäuche bei einer ganzen, drei Bäuche bei anderthalb Wellenlängen.">
      {[1, 2, 3].map((n) => {
        const y = 40 + (n - 1) * 76;
        const kurve = (v: number) => linie((u) => v * Math.sin(n * Math.PI * u), 0, 1, px, (a) => y - 28 * a);
        return (
          <g key={n}>
            <polyline points={kurve(1)} fill="none" stroke={ORANGE} strokeWidth={3} />
            <polyline points={kurve(-1)} fill="none" stroke={ORANGE} strokeWidth={2} strokeDasharray="6 5" />
            {Array.from({ length: n + 1 }, (_, i) => <circle key={i} cx={px(i / n)} cy={y} r={5} fill={SCHWARZ} />)}
            <text x={340} y={y - 4}>n = {n}</text>
            <text x={340} y={y + 18}>L = {n} · λ / 2</text>
          </g>
        );
      })}
      <Mass x1={px(0)} y1={244} x2={px(1)} y2={244} />
      <text x={px(0.5)} y={264} textAnchor="middle">Seillänge L</text>
    </svg>
  );
}

/** Amplitude von 2ŷ·cos(2πx/λ): Bauch bei x = 0 */
export function KnotenBauchBild() {
  const px = (u: number) => 30 + u * 420;
  const huelle = (v: number) => linie((u) => v * Math.cos(2 * Math.PI * u), 0, 1, px, (y) => 70 - 46 * y);
  return (
    <svg className="sp-svg" viewBox="0 0 480 170" role="img" aria-label="Stehende Welle mit Bauch bei x gleich null und Knoten bei einem Viertel und drei Vierteln der Wellenlänge.">
      <line x1={30} x2={450} y1={70} y2={70} stroke="#8a93a0" />
      <polyline points={huelle(1)} fill="none" stroke={ORANGE} strokeWidth={3} />
      <polyline points={huelle(-1)} fill="none" stroke={ORANGE} strokeWidth={3} strokeDasharray="7 5" />
      {[0.25, 0.75].map((u) => <g key={u}><circle cx={px(u)} cy={70} r={6} fill={SCHWARZ} /><text x={px(u)} y={52} textAnchor="middle">K</text></g>)}
      {["0", "λ/4", "λ/2", "3λ/4", "λ"].map((t, i) => <text key={t} x={px(i / 4)} y={140} textAnchor="middle">{t}</text>)}
      <text x={470} y={164} textAnchor="end">Ort x</text>
    </svg>
  );
}

/** Fernfeld: fast parallele Wege, Lot, Gangunterschied und Lage auf der Schiene */
export function FernfeldBild() {
  const w = (20 * Math.PI) / 180, c = Math.cos(w), si = Math.sin(w);
  const q1 = [50, 80] as const, q2 = [50, 180] as const, m = [50, 130] as const;
  const fuss = [q2[0] + 100 * si * c, q2[1] - 100 * si * si] as const;
  const xs = 390, py = m[1] - (xs - m[0]) * Math.tan(w);
  const bis = (q: readonly [number, number]) => ({ x1: q[0], y1: q[1], x2: q[0] + 190 * c, y2: q[1] - 190 * si });
  return (
    <svg className="sp-svg" viewBox="0 0 480 232" role="img" aria-label="Zwei Sender im Abstand d. Ihre Wege zu einem weit entfernten Punkt laufen fast parallel unter dem Winkel alpha. Das Lot von Sender 1 auf den Weg von Sender 2 trennt den Gangunterschied ab. Der Winkel alpha liegt bei Sender 1 zwischen d und dem Lot. Der Punkt liegt im Abstand a und um y neben der Mitte.">
      <line x1={m[0]} x2={xs} y1={m[1]} y2={m[1]} stroke="#8a93a0" strokeDasharray="6 4" />
      <line x1={xs} x2={xs} y1={8} y2={196} stroke="#8a93a0" strokeWidth={2} />
      <line x1={m[0]} y1={m[1]} x2={xs} y2={py} stroke={SCHWARZ} strokeDasharray="3 4" />
      <line {...bis(q1)} stroke={BLAU} strokeWidth={2.5} />
      <line {...bis(q2)} stroke={ORANGE} strokeWidth={2.5} />
      <line x1={q2[0]} y1={q2[1]} x2={fuss[0]} y2={fuss[1]} stroke={ORANGE} strokeWidth={7} />
      <line x1={q1[0]} y1={q1[1]} x2={fuss[0]} y2={fuss[1]} stroke={SCHWARZ} strokeWidth={2} />
      <line x1={q1[0]} y1={q1[1]} x2={q2[0]} y2={q2[1]} stroke={SCHWARZ} strokeWidth={2} />
      <circle cx={q1[0]} cy={q1[1]} r={7} fill={BLAU} /><circle cx={q2[0]} cy={q2[1]} r={7} fill={ORANGE} /><circle cx={xs} cy={py} r={6} fill={SCHWARZ} />
      <text x={34} y={136} textAnchor="end" className="kursiv">d</text>
      <text x={fuss[0] - 2} y={fuss[1] + 28}>Δs</text>
      <path d={`M ${q1[0]} ${q1[1] + 26} A 26 26 0 0 0 ${q1[0] + 26 * si} ${q1[1] + 26 * c}`} fill="none" stroke={SCHWARZ} strokeWidth={1.5} />
      <text x={53} y={121} className="kursiv">α</text>
      <text x={8} y={q1[1] - 14}>Sender 1</text><text x={8} y={q2[1] + 22}>Sender 2</text>
      <text x={124} y={124} className="kursiv">α</text>
      <Mass x1={m[0]} y1={220} x2={xs} y2={220} />
      <text x={230} y={214} textAnchor="middle" className="kursiv">a</text>
      <Mass x1={xs + 24} y1={m[1]} x2={xs + 24} y2={py} farbe={BLAU} />
      <text x={xs + 36} y={(m[1] + py) / 2 + 5} className="kursiv">y</text>
    </svg>
  );
}

/** Zeigerkette längs des Ortes: fünf Orte im Abstand λ/4, jeder Zeiger gegen den vorigen um eine Viertelumdrehung zurück */
export function PhaseBild() {
  const px = (x: number) => 60 + x * 360; // x in Wellenlängen
  const R = 30;
  return (
    <svg className="sp-svg" style={{ maxWidth: 560 }} viewBox="0 0 480 240" role="img" aria-label="Momentbild einer Welle über eine Wellenlänge. Darunter an fünf Orten Zeiger: oben, rechts, unten, links, oben. Jeder ist gegen den vorigen um eine Viertelumdrehung zurückgedreht.">
      <line x1={40} x2={440} y1={60} y2={60} stroke="#8a93a0" />
      <polyline points={linie((x) => Math.cos(2 * Math.PI * x), 0, 1, px, (y) => 60 - R * y)} fill="none" stroke={ORANGE} strokeWidth={3} />
      <Mass x1={px(0)} y1={14} x2={px(1)} y2={14} />
      <text x={px(0.5)} y={32} textAnchor="middle" className="kursiv">λ</text>
      {[0, 0.25, 0.5, 0.75, 1].map((x) => {
        const w = Math.PI / 2 - 2 * Math.PI * x;
        const cx = px(x), cy = 150, sx = cx + R * Math.cos(w), sy = cy - R * Math.sin(w);
        return (
          <g key={x}>
            <line x1={cx} x2={cx} y1={60 - R * Math.cos(2 * Math.PI * x)} y2={cy - R - 6} stroke="#8a93a0" strokeDasharray="3 5" />
            <circle cx={cx} cy={cy} r={R} fill="none" stroke="#8a93a0" />
            <line x1={cx} y1={cy} x2={sx} y2={sy} stroke={BLAU} strokeWidth={4} />
            <circle cx={sx} cy={sy} r={5} fill={BLAU} />
          </g>
        );
      })}
      <text x={px(0)} y={204} textAnchor="middle">0</text>
      <text x={px(0.25)} y={204} textAnchor="middle">λ/4</text>
      <text x={px(0.5)} y={204} textAnchor="middle">λ/2</text>
      <text x={px(0.75)} y={204} textAnchor="middle">3λ/4</text>
      <text x={px(1)} y={204} textAnchor="middle">λ</text>
      <text x={240} y={232} textAnchor="middle">Die Welle läuft nach rechts.</text>
    </svg>
  );
}

/** Wellenwanne von oben: Reflexion, Brechung (c im flachen Teil kleiner) und Beugung am Spalt */
export function WanneBild() {
  const L = 22; // Abstand der Fronten im tiefen Wasser
  const alpha = Math.PI / 4, q = 0.65; // c flach : c tief
  const beta = Math.asin(q * Math.sin(alpha));
  const front = (x1: number, y1: number, x2: number, y2: number, k: string, farbe = BLAU) => <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={farbe} strokeWidth={2.5} />;
  // Schnittpunkte der Fronten mit der Grenze liegen oben und unten gleich: Abstand L / sin(α)
  const stellen = Array.from({ length: 9 }, (_, i) => -60 + i * (L / Math.sin(alpha)));
  // Laufrichtung senkrecht zu den Fronten: heller Rand, damit der Pfeil sich von den Fronten abhebt
  const strahl = (x1: number, y1: number, x2: number, y2: number, k: string) => (
    <g key={k}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--surface)" strokeWidth={8} />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={SCHWARZ} strokeWidth={3} />
      <path d="M 2 0 L -11 -6.5 L -11 6.5 Z" transform={`translate(${x2} ${y2}) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI})`} fill={SCHWARZ} />
    </g>
  );
  const kasten = (x: number, name: string, id: string, kinder: ReactNode) => (
    <g transform={`translate(${x} 0)`}>
      <clipPath id={id}><rect x={0} y={0} width={150} height={150} /></clipPath>
      <g clipPath={`url(#${id})`}>{kinder}</g>
      <rect x={0} y={0} width={150} height={150} fill="none" stroke="#8a93a0" />
      <text x={75} y={172} textAnchor="middle">{name}</text>
    </g>
  );
  return (
    <svg className="sp-svg" viewBox="0 0 480 180" role="img" aria-label="Drei Bilder von oben. Reflexion: schräge gerade Wellenfronten treffen eine Wand und laufen unter gleichem Winkel zurück. Brechung: Im flachen Wasser liegen die Fronten enger und knicken ab, die Pfeile für die Laufrichtung verlaufen dort steiler. Beugung: Hinter einem schmalen Spalt breiten sich die Wellen als Halbkreise aus.">
      {kasten(4, "Reflexion", "ww-r", <>
        <rect x={0} y={128} width={150} height={8} fill="var(--ink)" />
        {[0, 1, 2, 3].map((i) => {
          const x = 24 + i * L * Math.SQRT2;
          return <g key={i}>{front(x, 128, x + 34, 94, "a")}{front(x, 128, x - 34, 94, "b", ORANGE)}</g>;
        })}
        <path d="M 14 46 L 44 76 M 44 76 l -11 -3 M 44 76 l -3 -11" stroke={BLAU} strokeWidth={2.5} fill="none" />
        <path d="M 106 76 L 136 46 M 136 46 l -3 11 M 136 46 l -11 3" stroke={ORANGE} strokeWidth={2.5} fill="none" />
      </>)}
      {kasten(165, "Brechung", "ww-b", <>
        <rect x={0} y={75} width={150} height={75} fill="#1d6fd8" opacity={0.14} />
        {stellen.map((x, i) => (
          <g key={i}>
            {front(x, 75, x + 140 * Math.cos(alpha), 75 - 140 * Math.sin(alpha), "o")}
            {front(x, 75, x - 140 * Math.cos(beta), 75 + 140 * Math.sin(beta), "u")}
          </g>
        ))}
        {strahl(72 - 46 * Math.sin(alpha), 75 - 46 * Math.cos(alpha), 72, 75, "ein")}
        {strahl(72, 75, 72 + 54 * Math.sin(beta), 75 + 54 * Math.cos(beta), "gebrochen")}
        <rect x={3} y={4} width={38} height={21} rx={4} fill="var(--surface)" />
        <text x={8} y={19}>tief</text>
        <rect x={96} y={126} width={51} height={21} rx={4} fill="var(--surface)" />
        <text x={143} y={142} textAnchor="end">flach</text>
      </>)}
      {kasten(326, "Beugung", "ww-s", <>
        {[0, 1, 2].map((i) => front(0, 62 - i * L, 150, 62 - i * L, `e${i}`))}
        {[1, 2, 3, 4].map((i) => <path key={i} d={`M ${75 - i * L} 72 A ${i * L} ${i * L} 0 0 0 ${75 + i * L} 72`} fill="none" stroke={BLAU} strokeWidth={2.5} />)}
        <rect x={0} y={68} width={64} height={8} fill="var(--ink)" />
        <rect x={86} y={68} width={64} height={8} fill="var(--ink)" />
      </>)}
    </svg>
  );
}
