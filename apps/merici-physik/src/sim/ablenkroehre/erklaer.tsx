// Bilder und kleine Widgets für die Erklär-Level der Ablenkröhre (Register: src/sim/erklaer/register.ts). Eigener Zustand, kein three.js, Rechnung aus physik.ts.
import { useState, type ReactNode } from "react";
import { RichText } from "../../ui/content/richText";
import { ErklaerRegler } from "../erklaer/Regler";
import { K, geschwindigkeit } from "./physik";

const de = (v: number, stellen: number): string => v.toFixed(stellen).replace(".", ",").replace("-", "−");

const BLAU = "#2563eb", ROT = "#d23b2f", GRUEN = "#0f8a4c";

function Bild({ w, h, label, children }: { w: number; h: number; label: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} style={{ display: "block", width: "100%", height: "auto", maxWidth: 640, margin: "0 auto", background: "#f7f9fc", borderRadius: 12, border: "1px solid #c9d2de" }}>
      <defs>
        {[["blau", BLAU], ["rot", ROT], ["grau", "#475569"]].map(([n, f]) => (
          <marker key={n} id={"abl-" + n} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill={f} /></marker>
        ))}
      </defs>
      {children}
    </svg>
  );
}
const T = ({ x, y, children, anker = "start", farbe = "#1f2a3a", gr = 17, kursiv = false }: { x: number; y: number; children: ReactNode; anker?: "start" | "middle" | "end"; farbe?: string; gr?: number; kursiv?: boolean }) => (
  <text x={x} y={y} textAnchor={anker} fill={farbe} fontSize={gr} fontStyle={kursiv ? "italic" : "normal"} fontFamily="system-ui, sans-serif">{children}</text>
);
const Pfeil = ({ x1, y1, x2, y2, f }: { x1: number; y1: number; x2: number; y2: number; f: "blau" | "rot" | "grau" }) => (
  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={f === "blau" ? BLAU : f === "rot" ? ROT : "#475569"} strokeWidth={3} markerEnd={`url(#abl-${f})`} />
);
const Platte = ({ x, y, w, zeichen }: { x: number; y: number; w: number; zeichen: string }) => (
  <g>
    <rect x={x} y={y} width={w} height={8} rx={2} fill="#8d99a8" />
    <T x={x - 12} y={y + 10} anker="end" gr={20}>{zeichen}</T>
  </g>
);

/** Elektronenkanone: Spannung wählen, Tempo ablesen */
export function EnergieWidget() {
  const [kv, setKv] = useState(2);
  const v = geschwindigkeit(kv * 1000);
  const len = 40 + (v / geschwindigkeit(5000)) * 200;
  return (
    <div className="erkl-widget">
      <Bild w={480} h={190} label={`Elektronenkanone mit Kathode und Anode. Bei ${de(kv, 1)} Kilovolt fliegt das Elektron hinter der Anode mit dem blauen Geschwindigkeitspfeil weiter.`}>
        <rect x={40} y={50} width={16} height={90} rx={3} fill="#b45309" />
        <T x={48} y={165} anker="middle">Kathode</T>
        <rect x={150} y={50} width={12} height={38} fill="#8d99a8" />
        <rect x={150} y={102} width={12} height={38} fill="#8d99a8" />
        <T x={156} y={165} anker="middle">Anode</T>
        <line x1={48} y1={50} x2={48} y2={24} stroke="#475569" strokeWidth={2} />
        <line x1={48} y1={24} x2={156} y2={24} stroke="#475569" strokeWidth={2} />
        <line x1={156} y1={24} x2={156} y2={50} stroke="#475569" strokeWidth={2} />
        <circle cx={102} cy={24} r={14} fill="#fff" stroke="#475569" strokeWidth={2} />
        <T x={102} y={30} anker="middle" kursiv>U</T>
        <T x={62} y={46} gr={20}>−</T>
        <T x={136} y={46} gr={20}>+</T>
        <circle cx={90} cy={95} r={7} fill={BLAU} />
        <T x={90} y={125} anker="middle">Elektron</T>
        <circle cx={185} cy={95} r={7} fill={BLAU} />
        <Pfeil x1={195} y1={95} x2={195 + len} y2={95} f="blau" />
        <T x={195 + len / 2} y={80} anker="middle" farbe={BLAU} kursiv>v</T>
      </Bild>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Beschleunigungsspannung $U_{B}$ =" wert={kv} text={`${de(kv, 1)} kV`} min={0.5} max={5} schritt={0.5} onChange={setKv} />
        <p className="erkl-zeile"><RichText text={`Tempo: $v \\approx ${de(v / 1e7, 2).replace(",", "{,}")} \\cdot 10^{7}\\,\\frac{\\mathsf{m}}{\\mathsf{s}}$`} /></p>
      </div>
    </div>
  );
}

/** Ball und Elektron nach gleichen Zeitschritten */
export function WurfWidget() {
  const [n, setN] = useState(4);
  const k = Array.from({ length: n + 1 }, (_, i) => i);
  const X = (i: number) => 40 + i * 30;
  return (
    <div className="erkl-widget">
      <Bild w={540} h={220} label={`Links ein waagerecht geworfener Ball, rechts ein Elektron zwischen zwei Platten. Nach ${n} gleichen Zeitschritten sind beide gleich weit nach rechts gekommen, quer dazu wächst der Weg quadratisch.`}>
        <T x={20} y={22}>Ball im Schwerefeld</T>
        {k.map((i) => <circle key={i} cx={X(i)} cy={50 + i * i * 3.6} r={6} fill="#b45309" />)}
        {k.map((i) => <line key={i} x1={X(i)} y1={32} x2={X(i)} y2={40} stroke="#475569" strokeWidth={2} />)}
        <Pfeil x1={232} y1={60} x2={232} y2={110} f="rot" />
        <T x={240} y={92} farbe={ROT} kursiv>g</T>
        <T x={288} y={22}>Elektron zwischen Platten</T>
        <Platte x={300} y={32} w={212} zeichen="+" />
        <Platte x={300} y={204} w={212} zeichen="−" />
        {k.map((i) => <circle key={i} cx={308 + i * 30} cy={180 - i * i * 3.6} r={6} fill={BLAU} />)}
        <Pfeil x1={522} y1={160} x2={522} y2={110} f="rot" />
        <T x={516} y={104} anker="end" farbe={ROT} kursiv>a</T>
      </Bild>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Zeitschritte" wert={n} text={String(n)} min={1} max={6} schritt={1} onChange={setN} />
        <p className="erkl-zeile">Gleiche Abstände nach rechts, quer dazu immer größere: erst 1, dann 4, dann 9 Höhenschritte.</p>
      </div>
    </div>
  );
}

/** Parabel für U_y und U_B (Plattenabstand der Röhre), gestrichelt zum Vergleich U_y = 1 kV, U_B = 2 kV */
export function BahnWidget() {
  const [ua, setUa] = useState(1);
  const [ub, setUb] = useState(2);
  const y = (a: number, b: number, x: number) => (a * x * x) / (4 * K.d * 100 * b);
  const X = (cm: number) => 40 + cm * 40, Y = (cm: number) => 130 - cm * 36;
  const pfad = (a: number, b: number) => Array.from({ length: 41 }, (_, i) => i / 4).map((x, i) => `${i ? "L" : "M"}${X(x)} ${Y(Math.max(-3, Math.min(3, y(a, b, x))))}`).join(" ");
  const ende = y(ua, ub, 10);
  return (
    <div className="erkl-widget">
      <Bild w={480} h={260} label={`Bahn des Elektrons auf einem Raster von 10 Zentimetern bei Ablenkspannung ${de(ua, 1)} Kilovolt und Beschleunigungsspannung ${de(ub, 1)} Kilovolt. Gestrichelt zum Vergleich 1 und 2 Kilovolt.`}>
        {Array.from({ length: 11 }, (_, i) => <line key={i} x1={X(i)} x2={X(i)} y1={Y(3)} y2={Y(-3)} stroke="#c9d2de" />)}
        {[-3, -2, -1, 0, 1, 2, 3].map((j) => <line key={j} x1={X(0)} x2={X(10)} y1={Y(j)} y2={Y(j)} stroke={j === 0 ? "#64748b" : "#c9d2de"} />)}
        {[0, 2, 4, 6, 8, 10].map((i) => <T key={i} x={X(i)} y={Y(-3) + 18} anker="middle" gr={14}>{i}</T>)}
        <T x={X(10)} y={Y(-3) - 6} anker="end" gr={14}>x in cm</T>
        {[-2, 0, 2].map((j) => <T key={j} x={X(0) - 6} y={Y(j) + 5} anker="end" gr={14}>{de(j, 0)}</T>)}
        <T x={X(0) + 4} y={Y(3) + 14} gr={14}>y in cm</T>
        <path d={pfad(1, 2)} fill="none" stroke="#9a6b00" strokeWidth={2.5} strokeDasharray="6 6" />
        <path d={pfad(ua, ub)} fill="none" stroke={GRUEN} strokeWidth={3.5} />
      </Bild>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Ablenkspannung $U_{y}$ =" wert={ua} text={`${de(ua, 1)} kV`} min={-2} max={2} schritt={0.5} onChange={setUa} />
        <ErklaerRegler label="Beschleunigungsspannung $U_{B}$ =" wert={ub} text={`${de(ub, 1)} kV`} min={1} max={5} schritt={1} onChange={setUb} />
        <p className="erkl-zeile"><RichText text={`Bei $d = 5{,}4\\,\\mathsf{cm}$ und $x = 10\\,\\mathsf{cm}$: $y = ${Math.abs(ende) > 3 ? "" : de(ende, 2).replace(",", "{,}") + "\\,\\mathsf{cm}"}${Math.abs(ende) > 3 ? "\\text{außerhalb des Rasters}" : ""}$`} /></p>
      </div>
    </div>
  );
}

/** Herleitung als Fragenkette: Der nächste Schritt erscheint erst nach der richtigen Wahl */
const SCHRITTE: { frage: string; optionen: string[]; richtig: number; warum: string }[] = [
  {
    frage: "1. Längs der Platten fliegt das Elektron gleichförmig mit $v$. Wann ist es an der Stelle $x$?",
    optionen: ["$t = \\frac{v}{x}$", "$t = \\frac{x}{v}$", "$t = x \\cdot v$"],
    richtig: 1,
    warum: "Bei gleichförmiger Bewegung ist der Weg das Tempo mal die Zeit. Prüfe auch die Einheit.",
  },
  {
    frage: "2. Quer dazu ist es gleichmäßig beschleunigt mit $a$. Setze die Zeit ein: Wie groß ist $y$?",
    optionen: ["$y = \\frac{a x}{2 v}$", "$y = \\frac{a x^{2}}{2 v}$", "$y = \\frac{a x^{2}}{2 v^{2}}$"],
    richtig: 2,
    warum: "Es gilt $y = \\frac{1}{2} a t^{2}$. Die Zeit geht im Quadrat ein, Zähler und Nenner.",
  },
  {
    frage: "3. Setze $a = \\frac{e U_y}{m d}$ und $v^{2} = \\frac{2 e U_B}{m}$ (Energiebilanz) ein. Was bleibt?",
    optionen: ["$y = \\frac{U_y x^{2}}{4 d U_B}$", "$y = \\frac{U_y x^{2}}{2 d U_B}$", "$y = \\frac{e U_y x^{2}}{4 m d U_B}$"],
    richtig: 0,
    warum: "Im Nenner treffen die $2$ aus der Bewegung und die $2$ aus der Energiebilanz zusammen. Prüfe, was sich kürzt.",
  },
  {
    frage: "4. Am Plattenende ($x = l$) hat die Kraft die Zeit $\\frac{l}{v}$ lang gewirkt. Wie groß ist das Tempo quer, $v_y$?",
    optionen: ["$v_y = a \\cdot l \\cdot v$", "$v_y = \\frac{a \\cdot l}{v}$", "$v_y = \\frac{a \\cdot v}{l}$"],
    richtig: 1,
    warum: "Bei gleichmäßiger Beschleunigung aus der Ruhe ist das Tempo die Beschleunigung mal die Zeit.",
  },
  {
    frage: "5. Für die Richtung am Plattenende gilt $\\tan(\\alpha) = \\frac{v_y}{v}$. Setze $v_y$, $a$ und $v^{2}$ ein. Was erhältst du?",
    optionen: ["$\\tan(\\alpha) = \\frac{U_y l}{4 d U_B}$", "$\\tan(\\alpha) = \\frac{U_y l}{2 d U_B}$", "$\\tan(\\alpha) = \\frac{U_y l^{2}}{4 d U_B}$"],
    richtig: 1,
    warum: "Zusammen steht im Nenner $v^{2}$. Setze dafür die Energiebilanz ein und prüfe, welche Zahl nach dem Kürzen übrig bleibt.",
  },
];

export function HerleitungWidget() {
  const [wahl, setWahl] = useState<(number | null)[]>(() => SCHRITTE.map(() => null));
  const offen = SCHRITTE.findIndex((s, i) => wahl[i] !== s.richtig);
  const bis = offen < 0 ? SCHRITTE.length : offen + 1;
  return (
    <div className="erkl-widget">
      {SCHRITTE.slice(0, bis).map((s, i) => (
        <div key={i} role="group" aria-label={`Schritt ${i + 1}`}>
          <p className="erkl-zeile"><RichText text={s.frage} /></p>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
            {s.optionen.map((o, j) => (
              <button key={j} type="button" className={"chip" + (wahl[i] === j ? " on" : "")} aria-pressed={wahl[i] === j} style={{ minWidth: 140, minHeight: 60, fontSize: "1.15em" }}
                onClick={() => setWahl((w) => w.map((v, k) => (k === i ? j : v)))}>
                <RichText text={o} />
              </button>
            ))}
          </div>
          {wahl[i] !== null && <p className="erkl-zeile" role="status"><RichText text={wahl[i] === s.richtig ? "Richtig." : "Noch nicht. " + s.warum} /></p>}
        </div>
      ))}
      {offen < 0 && <p className="erkl-zeile">Geschafft: Du hast die Bahngleichung und die Richtung am Plattenende hergeleitet.</p>}
    </div>
  );
}

/** Geschwindigkeit am Plattenende: Anteil längs v, quer v_y */
export function SchritteBild() {
  return (
    <Bild w={480} h={220} label="Parabel zwischen zwei Platten der Länge l. Am Plattenende setzt sich die Geschwindigkeit aus v nach rechts und v y nach oben zusammen, der Winkel dazwischen heißt alpha.">
      <Platte x={40} y={20} w={260} zeichen="+" />
      <Platte x={40} y={180} w={260} zeichen="−" />
      <line x1={20} y1={120} x2={460} y2={120} stroke="#64748b" strokeDasharray="5 5" />
      <path d="M40 120 Q170 120 300 60" fill="none" stroke={GRUEN} strokeWidth={3.5} />
      <circle cx={300} cy={60} r={6} fill={BLAU} />
      <Pfeil x1={300} y1={60} x2={430} y2={60} f="blau" />
      <Pfeil x1={430} y1={60} x2={430} y2={0 + 1} f="rot" />
      <Pfeil x1={300} y1={60} x2={430} y2={1} f="grau" />
      <T x={370} y={82} anker="middle" farbe={BLAU} kursiv>v</T>
      <T x={440} y={36} farbe={ROT} kursiv>v<tspan dy={5} fontSize={12}>y</tspan></T>
      <path d="M340 60 A40 40 0 0 0 336 44" fill="none" stroke="#1f2a3a" strokeWidth={2} />
      <T x={346} y={54} kursiv>α</T>
      <line x1={40} y1={140} x2={300} y2={140} stroke="#475569" strokeWidth={2} markerStart="url(#abl-grau)" markerEnd="url(#abl-grau)" />
      <T x={170} y={160} anker="middle" kursiv>l</T>
    </Bild>
  );
}

/** Gerade hinter den Platten: rückwärts verlängert trifft sie die Mittellinie bei l/2 */
export function SchirmBild() {
  return (
    <Bild w={480} h={260} label="Parabel zwischen den Platten und Gerade dahinter. Die Gerade, rückwärts verlängert, trifft die Mittellinie in der Mitte der Platten.">
      <Platte x={40} y={88} w={160} zeichen="+" />
      <Platte x={40} y={226} w={160} zeichen="−" />
      <line x1={20} y1={165} x2={460} y2={165} stroke="#64748b" strokeDasharray="5 5" />
      <path d="M40 165 Q120 165 200 125" fill="none" stroke={GRUEN} strokeWidth={3.5} />
      <line x1={200} y1={125} x2={400} y2={25} stroke={GRUEN} strokeWidth={3.5} />
      <line x1={120} y1={165} x2={200} y2={125} stroke="#475569" strokeWidth={2} strokeDasharray="6 5" />
      <circle cx={120} cy={165} r={5} fill={ROT} />
      <T x={120} y={188} anker="middle" farbe={ROT}>Mitte bei l/2</T>
      <line x1={400} y1={165} x2={400} y2={25} stroke="#475569" strokeWidth={2} />
      <T x={408} y={100} kursiv>y</T>
      <line x1={120} y1={210} x2={400} y2={210} stroke="#475569" strokeWidth={2} markerStart="url(#abl-grau)" markerEnd="url(#abl-grau)" />
      <T x={270} y={204} anker="middle">x − l/2</T>
    </Bild>
  );
}
