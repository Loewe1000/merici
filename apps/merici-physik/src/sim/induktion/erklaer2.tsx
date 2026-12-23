// Weitere Widgets der Erklär-Level zur Induktion, als SVG in React gezeichnet: kabelloses Laden (Gleich- und Wechselstrom), sinusförmiger Fluss mit
// Tangente und Spannung, Energie beim Ausschalten einer Spule. Eigener Zustand, keine Props, ohne three.js.
import { useEffect, useRef, useState } from "react";
import { MathView } from "@schule/luecken/src/ui/content/MathView";
import { ErklaerRegler } from "../erklaer/Regler";
import { K } from "./physik";
import { de, tex } from "./zahlen";

const BLAU = "#2563eb", ORANGE = "#d97706", ROT = "#d23b2f", GRUEN = "#138a5c";

/** Punkte einer Kurve als SVG-Pfad: x von 0 bis 1, Wert von −1 bis 1 */
const pfad = (f: (x: number) => number, x0: number, breite: number, mitte: number, hoehe: number): string =>
  Array.from({ length: 121 }, (_, i) => `${i ? "L" : "M"}${(x0 + (breite * i) / 120).toFixed(1)} ${(mitte - hoehe * f(i / 120)).toFixed(1)}`).join("");

function Achsen({ mitte, hoehe, name }: { mitte: number; hoehe: number; name: string }) {
  return (
    <g stroke="currentColor" strokeWidth={1.2}>
      <line x1={50} x2={400} y1={mitte} y2={mitte} />
      <line x1={50} x2={50} y1={mitte - hoehe - 6} y2={mitte + hoehe + 6} />
      <text x={400} y={mitte - hoehe - 10} textAnchor="end" stroke="none" fill="currentColor">{name}</text>
      <text x={404} y={mitte + 5} stroke="none" fill="currentColor" fontStyle="italic">t</text>
    </g>
  );
}

export function LadeWidget() {
  const [wechsel, setWechsel] = useState(false);
  const [x, setX] = useState(20);
  const t = x / 100;
  const strom = (s: number) => (wechsel ? Math.sin(4 * Math.PI * s) : 0.7);
  const spannung = (s: number) => (wechsel ? -Math.cos(4 * Math.PI * s) : 0);
  const staerke = Math.abs(strom(t));
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" style={{ fontFamily: "inherit" }} viewBox="0 0 420 330" role="img" aria-label={`Zwei Spulen übereinander: unten die Ladestation, oben das Handy. ${wechsel ? "Durch die untere Spule fließt Wechselstrom, in der oberen entsteht eine wechselnde Spannung." : "Durch die untere Spule fließt Gleichstrom, in der oberen entsteht keine Spannung."}`}>
        <rect x={110} y={14} width={160} height={40} rx={8} fill="none" stroke="currentColor" strokeWidth={2} />
        <text x={280} y={40} fill="currentColor">Spule im Handy</text>
        <rect x={110} y={92} width={160} height={40} rx={8} fill="none" stroke="currentColor" strokeWidth={2} />
        <text x={280} y={118} fill="currentColor">Ladestation</text>
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} stroke={ORANGE} strokeWidth={4}>
            <line x1={130 + i * 30} x2={130 + i * 30} y1={20} y2={48} />
            <line x1={130 + i * 30} x2={130 + i * 30} y1={98} y2={126} />
          </g>
        ))}
        {[150, 190, 230].map((px) => {
          const h = 62 * staerke, hoch = strom(t) >= 0;
          const spitze = hoch ? 96 - h : 96;
          return (
            <g key={px} stroke={BLAU} strokeWidth={2.5} fill="none" opacity={staerke < 0.05 ? 0 : 1}>
              <line x1={px} x2={px} y1={96} y2={96 - h} />
              <path d={hoch ? `M${px - 5} ${spitze + 8}L${px} ${spitze}L${px + 5} ${spitze + 8}` : `M${px - 5} ${spitze - 8}L${px} ${spitze}L${px + 5} ${spitze - 8}`} />
            </g>
          );
        })}
        <text x={100} y={78} fill={BLAU} textAnchor="end">Feld B</text>
        <Achsen mitte={188} hoehe={30} name="Strom in der Station" />
        <path d={pfad(strom, 50, 340, 188, 30)} fill="none" stroke={BLAU} strokeWidth={3} />
        <Achsen mitte={284} hoehe={30} name="Spannung im Handy" />
        <path d={pfad(spannung, 50, 340, 284, 30)} fill="none" stroke={ORANGE} strokeWidth={3} />
        <line x1={50 + 340 * t} x2={50 + 340 * t} y1={150} y2={320} stroke={ROT} strokeDasharray="5 4" strokeWidth={1.8} />
      </svg>
      <div className="erkl-bedienung">
        <div className="sp-knoepfe" role="group" aria-label="Stromart">
          <button type="button" className={"sp-knopf" + (!wechsel ? " gewaehlt" : "")} aria-pressed={!wechsel} onClick={() => setWechsel(false)}>Gleichstrom</button>
          <button type="button" className={"sp-knopf" + (wechsel ? " gewaehlt" : "")} aria-pressed={wechsel} onClick={() => setWechsel(true)}>Wechselstrom</button>
        </div>
        <ErklaerRegler label="Zeitpunkt" wert={x} text="" ariaText={`${x} Prozent der gezeigten Zeit`} min={0} max={100} schritt={1} onChange={setX} />
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">{wechsel ? "Das Feld ändert sich ständig, also auch der Fluss durch die Spule im Handy. Dort entsteht eine wechselnde Spannung." : "Das Feld ist da, aber es bleibt gleich. Der Fluss im Handy ändert sich nicht, es entsteht keine Spannung."}</p>
      </div>
    </div>
  );
}

export function SinusWidget() {
  const [grad, setGrad] = useState(40);
  const N = 200, B = 0.5, f = 2;
  const spitze = N * B * K.aG * 2 * Math.PI * f;
  const bogen = (grad * Math.PI) / 180;
  const u = spitze * Math.sin(bogen);
  const t = grad / 360;
  const x = (s: number) => 50 + 340 * s, yPhi = (s: number) => 86 - 56 * Math.cos(2 * Math.PI * s);
  // Tangente: Steigung von cos in Bildkoordinaten
  const m = (56 * Math.sin(2 * Math.PI * t) * 2 * Math.PI) / 340;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" style={{ fontFamily: "inherit" }} viewBox="0 0 420 320" role="img" aria-label={`Oben der Fluss als Kosinuskurve mit Tangente beim Drehwinkel ${grad} Grad, unten die Induktionsspannung als Sinuskurve mit dem Wert ${de(u, 1)} Volt.`}>
        <Achsen mitte={86} hoehe={56} name="Fluss Φ" />
        <path d={pfad((s) => Math.cos(2 * Math.PI * s), 50, 340, 86, 56)} fill="none" stroke={BLAU} strokeWidth={3} />
        <line x1={x(t) - 46} y1={yPhi(t) - 46 * m} x2={x(t) + 46} y2={yPhi(t) + 46 * m} stroke={GRUEN} strokeWidth={4} />
        <circle cx={x(t)} cy={yPhi(t)} r={5} fill={ROT} />
        <Achsen mitte={236} hoehe={56} name="Spannung U" />
        <path d={pfad((s) => Math.sin(2 * Math.PI * s), 50, 340, 236, 56)} fill="none" stroke={ORANGE} strokeWidth={3} />
        <circle cx={x(t)} cy={236 - 56 * Math.sin(2 * Math.PI * t)} r={5} fill={ROT} />
        <line x1={x(t)} x2={x(t)} y1={20} y2={300} stroke={ROT} strokeDasharray="5 4" strokeWidth={1.5} />
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Drehwinkel $\omega t$ =" wert={grad} text={`${grad}°`} min={0} max={360} schritt={10} onChange={setGrad} />
        <div className="erkl-rechnung">
          <MathView tex={`U_{\\mathrm{ind}} = \\hat{U} \\cdot \\sin(\\omega t) = ${tex(spitze, 1)}\\,\\mathsf{V} \\cdot \\sin(${grad}^{\\circ}) = ${tex(u, 1)}\\,\\mathsf{V}`} align="left" />
        </div>
        <p className="erkl-status erkl-status-fest" role="status" aria-live="polite">{Math.abs(Math.sin(bogen)) < 0.05 ? "Die Tangente an den Fluss ist waagerecht: Die Spannung ist null." : Math.sin(bogen) > 0 ? "Der Fluss fällt, die Tangente zeigt nach unten: Die Spannung ist positiv." : "Der Fluss steigt, die Tangente zeigt nach oben: Die Spannung ist negativ."} Zahlen: 200 Windungen, 500 mT, 24 cm², 2 Hz.</p>
      </div>
    </div>
  );
}

export function EnergieWidget() {
  const [mH, setMH] = useState(240);
  const [mA, setMA] = useState(600);
  const L = mH / 1000, I = mA / 1000, R = 10;
  const tau = L / R;
  const E = 0.5 * L * I * I;
  // feste Achsen: Zeit 0 bis 100 ms, Leistung 0 bis 10 W
  const x = (ms: number) => 50 + (350 * ms) / 100, y = (p: number) => 190 - 16 * p;
  const punkte = Array.from({ length: 101 }, (_, ms) => `L${x(ms).toFixed(1)} ${y(R * I * I * Math.exp((-2 * ms) / 1000 / tau)).toFixed(1)}`).join("");
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" style={{ fontFamily: "inherit" }} viewBox="0 0 420 220" role="img" aria-label={`Leistung am Widerstand gegen die Zeit nach dem Ausschalten. Die Fläche unter der Kurve ist die Energie ${de(E * 1000, 0)} Millijoule.`}>
        <path d={`M${x(0)} ${y(0)}${punkte}L${x(100)} ${y(0)}Z`} fill={ORANGE} fillOpacity={0.3} />
        <path d={`M${punkte.slice(1)}`} fill="none" stroke={ORANGE} strokeWidth={3} />
        <g stroke="currentColor" strokeWidth={1.2}>
          <line x1={50} x2={405} y1={190} y2={190} />
          <line x1={50} x2={50} y1={20} y2={190} />
        </g>
        <g fill="currentColor">
          <text x={56} y={18}>Leistung P in W</text>
          <text x={44} y={y(5) + 5} textAnchor="end">5</text>
          <text x={44} y={y(10) + 5} textAnchor="end">10</text>
          <text x={x(50)} y={210} textAnchor="middle">50</text>
          <text x={x(100)} y={210} textAnchor="end">100 ms</text>
        </g>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Induktivität $L$ =" wert={mH} text={`${mH} mH`} min={40} max={400} schritt={40} onChange={setMH} />
        <ErklaerRegler label="Anfangsstrom $I_{0}$ =" wert={mA} text={`${mA} mA`} min={200} max={1000} schritt={100} onChange={setMA} />
        <div className="erkl-rechnung">
          <MathView tex={`W = \\frac{1}{2} \\cdot L \\cdot I_{0}^{2} = \\frac{1}{2} \\cdot ${tex(L, 2)}\\,\\mathsf{H} \\cdot (${tex(I, 2)}\\,\\mathsf{A})^{2} = ${tex(E * 1000, 0)}\\,\\mathsf{mJ}`} align="left" />
        </div>
      </div>
    </div>
  );
}

/** Beobachten: Die Schleife wird von Hand durch ein Feld geschoben, nur ein Zeigerinstrument mit Nullpunkt in der Mitte zeigt etwas. Der Ausschlag folgt
 *  der Änderung der Fläche im Feld (geglättet), ohne Zahlen und ohne Formel. Ort 0 … 100: Feld von 30 bis 70, Schleife 16 breit. */
const imFeld = (x: number) => Math.max(0, Math.min(70, x + 8) - Math.max(30, x - 8));
const HALTE = [10, 50, 90];

export function BeobachtenWidget() {
  const [x, setX] = useState(10);
  const [zeiger, setZeiger] = useState(0);
  const ort = useRef(10);
  const ausschlag = useRef(0);
  const fahrt = useRef<{ ziel: number; tempo: number } | null>(null);
  const richtung = useRef(1);
  const setze = (neu: number) => {
    // jeder Schritt stößt den Zeiger an; er kehrt von selbst zur Mitte zurück, schnelles Schieben summiert sich
    ausschlag.current += (imFeld(neu) - imFeld(ort.current)) * 3.2;
    ort.current = neu;
    setX(neu);
  };
  useEffect(() => {
    let id = 0, vorher = performance.now();
    const lauf = (jetzt: number) => {
      const dt = Math.min(0.05, Math.max(0, (jetzt - vorher) / 1000));
      vorher = jetzt;
      const f = fahrt.current;
      if (f) {
        const rest = f.ziel - ort.current;
        const s = Math.sign(rest) * Math.min(Math.abs(rest), f.tempo * dt);
        setze(ort.current + s);
        if (Math.abs(rest - s) < 1e-6) fahrt.current = null;
      }
      ausschlag.current *= Math.exp(-dt / 0.3);
      const w = Math.max(-55, Math.min(55, ausschlag.current));
      setZeiger(Math.abs(w) < 0.3 ? 0 : w);
      id = requestAnimationFrame(lauf);
    };
    id = requestAnimationFrame(lauf);
    return () => cancelAnimationFrame(id);
  }, []);
  const weiter = (tempo: number) => {
    const naechster = () => (richtung.current > 0 ? HALTE.find((h) => h > ort.current + 1) : [...HALTE].reverse().find((h) => h < ort.current - 1));
    let ziel = naechster();
    if (ziel === undefined) { richtung.current *= -1; ziel = naechster(); }
    if (ziel !== undefined) fahrt.current = { ziel, tempo };
  };
  const px = (o: number) => 20 + o * 3.8;
  const bogen = (zeiger * Math.PI) / 180;
  const lage = x + 8 <= 30 || x - 8 >= 70 ? "außerhalb des Feldes" : x - 8 >= 30 && x + 8 <= 70 ? "ganz im Feld" : "am Rand des Feldes";
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" style={{ fontFamily: "inherit" }} viewBox="0 0 420 290" role="img" aria-label={`Eine Drahtschleife ${lage}. Darunter ein Zeigerinstrument, der Zeiger steht ${Math.abs(zeiger) < 3 ? "in der Mitte" : zeiger > 0 ? "rechts von der Mitte" : "links von der Mitte"}.`}>
        <rect x={px(30)} y={24} width={px(70) - px(30)} height={100} rx={6} fill={BLAU} fillOpacity={0.14} stroke={BLAU} />
        {[36, 43, 50, 57, 64].flatMap((a) => [46, 74, 102].map((b) => (
          <path key={`${a}-${b}`} d={`M${px(a) - 5} ${b - 5}l10 10m0 -10l-10 10`} stroke={BLAU} strokeWidth={1.6} opacity={0.75} />
        )))}
        <text x={px(50)} y={16} textAnchor="middle" fill={BLAU}>Magnetfeld</text>
        <rect x={px(x - 8)} y={44} width={px(16) - px(0)} height={60} fill="none" stroke={ORANGE} strokeWidth={5} />
        <text x={px(x)} y={136} textAnchor="middle" fill="currentColor">Schleife</text>
        <rect x={90} y={160} width={240} height={124} rx={12} fill="none" stroke="currentColor" strokeWidth={2} />
        <path d="M135 205A100 100 0 0 1 285 205" fill="none" stroke="currentColor" strokeWidth={1.5} />
        {[-50, -25, 0, 25, 50].map((g) => {
          const r = (g * Math.PI) / 180;
          return <line key={g} x1={210 + 96 * Math.sin(r)} y1={270 - 96 * Math.cos(r)} x2={210 + 108 * Math.sin(r)} y2={270 - 108 * Math.cos(r)} stroke="currentColor" strokeWidth={g === 0 ? 3 : 1.5} />;
        })}
        <line x1={210} y1={270} x2={210 + 92 * Math.sin(bogen)} y2={270 - 92 * Math.cos(bogen)} stroke={ROT} strokeWidth={3.5} />
        <circle cx={210} cy={270} r={6} fill="currentColor" />
        <text x={150} y={266} textAnchor="middle" fill="currentColor">Spannung</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Ort der Schleife" wert={Math.round(x)} text="" ariaText={lage} min={10} max={90} schritt={2} onChange={(v) => { fahrt.current = null; setze(v); }} />
        <div className="sp-knoepfe" role="group" aria-label="Weiterschieben">
          <button type="button" className="sp-knopf" onClick={() => weiter(20)}>langsam weiterschieben</button>
          <button type="button" className="sp-knopf" onClick={() => weiter(90)}>schnell weiterschieben</button>
        </div>
      </div>
    </div>
  );
}

/** B(t) mit drei Abschnitten: 0 bis 0,40 T in 2 s, 3 s gleich, in 1 s zurück auf null */
export function DiagrammBild() {
  const x = (t: number) => 64 + 54 * t, y = (b: number) => 190 - 360 * b;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" style={{ fontFamily: "inherit" }} viewBox="0 0 420 232" role="img" aria-label="Diagramm der Flussdichte gegen die Zeit: von 0 bis 2 Sekunden steigt sie gleichmäßig von null auf 0,40 Tesla, bis 5 Sekunden bleibt sie gleich, bis 6 Sekunden fällt sie gleichmäßig auf null.">
        {[0, 1, 2, 3, 4, 5, 6].map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={y(0.4)} y2={y(0)} stroke="currentColor" strokeOpacity={0.18} />
            <text x={x(t)} y={210} textAnchor="middle" fill="currentColor">{t}</text>
          </g>
        ))}
        {[0, 0.1, 0.2, 0.3, 0.4].map((b) => (
          <g key={b}>
            <line x1={x(0)} x2={x(6)} y1={y(b)} y2={y(b)} stroke="currentColor" strokeOpacity={0.18} />
            <text x={x(0) - 8} y={y(b) + 5} textAnchor="end" fill="currentColor">{de(b, 1)}</text>
          </g>
        ))}
        <path d={`M${x(0)} 24V${y(0)}H${x(6) + 14}`} fill="none" stroke="currentColor" strokeWidth={1.4} />
        <path d={`M${x(0)} ${y(0)}L${x(2)} ${y(0.4)}H${x(5)}L${x(6)} ${y(0)}`} fill="none" stroke={BLAU} strokeWidth={3.5} strokeLinejoin="round" />
        <text x={x(0) + 8} y={24} fill="currentColor"><tspan fontStyle="italic">B</tspan> in T</text>
        <text x={x(6) + 14} y={228} textAnchor="end" fill="currentColor"><tspan fontStyle="italic">t</tspan> in s</text>
      </svg>
    </div>
  );
}
