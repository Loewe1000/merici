// Bilder und kleine Widgets für die Erklär-Level des Kurses „Röntgenstrahlung“ (Register: src/sim/erklaer/register.ts). Ohne three.js.
import { useState, type ReactNode } from "react";
import { ErklaerRegler } from "../erklaer/Regler";
import { poisson } from "../kern/zufall";

const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const STRAHL = "#7c3aed", UMWEG = "#dc2626", ATOM = "#64748b";

function Bild({ b, h, label, children }: { b: number; h: number; label: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${b} ${h}`} role="img" aria-label={label} style={{ width: "100%", maxWidth: b * 1.3, height: "auto", display: "block", margin: "0 auto", fill: "currentColor", fontSize: 17 }}>
      {children}
    </svg>
  );
}

/** Größenvergleich auf einer Zehnerpotenz-Achse: Gitter, sichtbares Licht, Netzebenen, Röntgenwellen */
export function GroessenBild() {
  const x = (m: number) => 30 + ((Math.log10(m) + 11) / 6) * 420; // 10 pm bis 10 µm
  const marken: [number, string, string, number, "start" | "middle" | "end"][] = [
    [7e-11, "Röntgenwelle", "70 pm", 40, "middle"],
    [2e-10, "Abstand im Kristall", "200 pm", 90, "start"],
    [5e-7, "sichtbares Licht", "500 nm", 90, "end"],
    [2e-6, "Gitterabstand", "2 µm", 40, "middle"],
  ];
  return (
    <Bild b={480} h={170} label="Größenvergleich auf einer Achse, jeder Schritt ist das Zehnfache: Röntgenwellen etwa 70 Pikometer, Atomabstände im Kristall etwa 200 Pikometer, sichtbares Licht etwa 500 Nanometer, der Gitterabstand eines Schulgitters etwa 2 Mikrometer.">
      <line x1={30} y1={125} x2={455} y2={125} stroke="currentColor" strokeWidth={2} />
      {[-11, -10, -9, -8, -7, -6, -5].map((e) => (
        <g key={e}>
          <line x1={x(10 ** e)} x2={x(10 ** e)} y1={120} y2={131} stroke="currentColor" />
          <text x={x(10 ** e)} y={150} textAnchor="middle" fontSize={14}>{["10 pm", "100 pm", "1 nm", "10 nm", "100 nm", "1 µm", "10 µm"][e + 11]}</text>
        </g>
      ))}
      {marken.map(([m, name, wert, y, anker]) => {
        const px = x(m), tx = anker === "start" ? px - 8 : anker === "end" ? px + 8 : px;
        return (
          <g key={name}>
            <line x1={px} x2={px} y1={y + 14} y2={125} stroke={STRAHL} strokeDasharray="3 3" />
            <circle cx={px} cy={125} r={5} fill={STRAHL} />
            <text x={tx} y={y - 8} textAnchor={anker} fontSize={15}>{name}</text>
            <text x={tx} y={y + 8} textAnchor={anker} fontSize={14} opacity={0.75}>{wert}</text>
          </g>
        );
      })}
    </Bild>
  );
}

/** Zwei Netzebenen, zwei Strahlen: Der untere läuft den Umweg 2 · d · sin(θ) weiter */
export function BraggWidget() {
  const [theta, setTheta] = useState(35);
  const d = 80; // Bildeinheiten
  const lambda = 2 * d * Math.sin((22 * Math.PI) / 180); // erste Verstärkung bei 22°
  const rad = (theta * Math.PI) / 180;
  const c = Math.cos(rad), s = Math.sin(rad);
  const A = { x: 220, y: 90 }, B = { x: 220, y: 90 + d };
  const L = 160;
  const fuss = (sinn: number) => ({ x: A.x + sinn * d * s * c, y: B.y - d * s * s }); // Lot von A auf den unteren Strahl
  const P = fuss(-1), Q = fuss(1);
  const umweg = (2 * d * Math.sin(rad)) / lambda;
  const voll = Math.abs(umweg - Math.round(umweg)) < 0.06 && Math.round(umweg) >= 1;
  const halb = Math.abs(umweg - Math.floor(umweg) - 0.5) < 0.08;
  return (
    <div className="erkl-widget">
      <Bild b={440} h={250} label={`Zwei Strahlen treffen unter ${theta} Grad auf zwei Netzebenen. Der untere läuft einen Umweg von ${de(umweg, 2)} Wellenlängen.`}>
        {[A.y, B.y].map((y) => (
          <g key={y}>
            <line x1={20} x2={420} y1={y} y2={y} stroke={ATOM} strokeWidth={1.5} strokeDasharray="4 5" />
            {Array.from({ length: 11 }, (_, i) => <circle key={i} cx={20 + i * 40} cy={y} r={6} fill={ATOM} />)}
          </g>
        ))}
        {[A, B].map((O) => (
          <g key={O.y} stroke={STRAHL} strokeWidth={3.5} fill="none">
            <path d={`M${O.x - L * c},${O.y - L * s}L${O.x},${O.y}L${O.x + L * c},${O.y - L * s}`} />
          </g>
        ))}
        <path d={`M${P.x},${P.y}L${B.x},${B.y}L${Q.x},${Q.y}`} stroke={UMWEG} strokeWidth={6} fill="none" />
        <path d={`M${A.x},${A.y}L${P.x},${P.y}M${A.x},${A.y}L${Q.x},${Q.y}`} stroke="currentColor" strokeDasharray="3 3" />
        <line x1={A.x} x2={A.x} y1={A.y} y2={B.y} stroke="currentColor" />
        {/* Maß links neben den Strahlen, damit es im schmalen Dreieck nichts verdeckt */}
        <path d={`M40,${A.y}V${B.y}M34,${A.y}h12M34,${B.y}h12`} stroke="currentColor" fill="none" />
        <text x={48} y={A.y + d / 2 + 6}>d</text>
        {/* θ im Lotdreieck: am oberen Atom zwischen d und dem Lot */}
        <path d={`M${A.x},${A.y + 30}A30,30 0 0 0 ${A.x + 30 * s},${A.y + 30 * c}`} stroke="currentColor" fill="none" />
        {/* im schmalen Dreieck passt das θ nicht zwischen die Linien: dann rechts neben den Bogen */}
        <text x={theta >= 20 ? A.x + 40 * Math.sin(rad / 2) : A.x + 30 * s + 8} y={theta >= 20 ? A.y + 46 * Math.cos(rad / 2) : A.y + 34} textAnchor="middle" fontSize={14}>θ</text>
        <path d={`M${A.x - 55},${A.y}A55,55 0 0 1 ${A.x - 55 * c},${A.y - 55 * s}`} stroke="currentColor" fill="none" />
        {/* bei kleinen Winkeln über den Strahl, sonst zwischen Netzebene und Strahl */}
        <text x={A.x - 100} y={theta >= 18 ? A.y - 5 : A.y - 100 * Math.tan(rad) - 8}>θ</text>
        <text x={20} y={240} fill={UMWEG}>rot: Umweg 2 · d · sin(θ)</text>
      </Bild>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Winkel $\theta$ =" wert={theta} text={`${theta}°`} min={5} max={60} schritt={1} onChange={setTheta} />
        <p className={"erkl-status erkl-status-fest" + (voll ? " ja" : "")} role="status" aria-live="polite">
          Umweg = {de(umweg, 2)} Wellenlängen. {voll ? "Berg trifft auf Berg: Die Wellen verstärken sich." : halb ? "Berg trifft auf Tal: Die Wellen löschen sich aus." : "Die Wellen verstärken sich nur teilweise."}
        </p>
      </div>
    </div>
  );
}

/** Röhre mit Heizstromkreis (links) und Beschleunigungsspannung zwischen Glühdraht und Anode: zwei geschlossene Stromkreise */
export function RoehreBild() {
  return (
    <Bild b={460} h={250} label="Röntgenröhre: Ein Glühdraht im Heizstromkreis gibt Elektronen ab. Die Hochspannung U zwischen Glühdraht (Minuspol) und Anode (Pluspol) beschleunigt sie zur Anode, wo Röntgenstrahlung entsteht.">
      <ellipse cx={230} cy={95} rx={170} ry={62} fill="none" stroke="currentColor" strokeWidth={2} />
      {/* Glühdraht und Heizstromkreis */}
      <path d="M118,80L135,86L118,93L135,100L118,108" fill="none" stroke="#ea580c" strokeWidth={3} />
      <path d="M118,80H30V60M118,108H30V128" fill="none" stroke="currentColor" />
      <path d="M22,60h16M26,52h8" stroke="currentColor" strokeWidth={2} />
      <path d="M30,52V40H12V140H30V128" fill="none" stroke="currentColor" />
      <text x={14} y={30} fontSize={15}>Heizung</text>
      {/* Anode schräg */}
      <path d="M330,62L372,62V128H310Z" fill="#b45309" />
      <text x={352} y={36} textAnchor="middle" fontSize={15}>Anode</text>
      {[84, 96, 108].map((y) => (
        <g key={y}>
          <line x1={145} x2={292} y1={y} y2={y} stroke="#2563eb" strokeWidth={2} />
          <path d={`M302,${y}l-12,-5v10z`} fill="#2563eb" />
        </g>
      ))}
      <text x={212} y={76} textAnchor="middle" fill="#2563eb" fontSize={15}>Elektronen</text>
      <path d="M325,110L260,190" stroke={STRAHL} strokeWidth={4} />
      <path d="M255,196l4,-14l10,9z" fill={STRAHL} />
      <text x={270} y={196} fill={STRAHL} fontSize={15}>Röntgenstrahlung</text>
      {/* Hochspannung: vom Glühdraht zur Anode */}
      <path d="M118,108V222H190M250,222H430V100H372" fill="none" stroke="currentColor" />
      <rect x={190} y={208} width={60} height={28} rx={4} fill="none" stroke="currentColor" />
      <text x={220} y={227} textAnchor="middle">U</text>
      <text x={182} y={217} textAnchor="end">−</text>
      <text x={258} y={217}>+</text>
    </Bild>
  );
}

/** Ein Elektron wird am Atomkern abgebremst und gibt einen Teil seiner Energie als Photon ab */
export function BremsWidget() {
  const [p, setP] = useState(100);
  const anteil = p / 100;
  const welle = 8 + 14 / anteil; // Wellenlänge im Bild
  const pfad = Array.from({ length: 80 }, (_, i) => {
    const x = i * 2.2;
    return `${i ? "L" : "M"}${235 + x},${135 + x * 0.35 + 12 * Math.sin((2 * Math.PI * x) / Math.min(90, welle))}`;
  }).join("");
  return (
    <div className="erkl-widget">
      <Bild b={440} h={230} label={`Ein Elektron läuft am Atomkern vorbei, wird abgebremst und sendet ein Photon aus. Es gibt ${p} Prozent seiner Energie ab, die Wellenlänge ist das ${de(1 / anteil, 1)}-Fache der Grenzwellenlänge.`}>
        <circle cx={210} cy={100} r={22} fill={ATOM} />
        <text x={210} y={106} textAnchor="middle" fill="#fff">Kern</text>
        <path d={`M20,40Q170,55 200,135`} fill="none" stroke="#2563eb" strokeWidth={3} />
        {p < 100 ? <path d="M200,135Q215,168 250,185" fill="none" stroke="#2563eb" strokeWidth={3} /> : <circle cx={200} cy={135} r={7} fill="#2563eb" />}
        <circle cx={20} cy={40} r={7} fill="#2563eb" />
        <text x={32} y={30}>Elektron, Energie e · U</text>
        <path d={pfad} fill="none" stroke={STRAHL} strokeWidth={3} />
        <text x={430} y={125} textAnchor="end" fill={STRAHL}>Photon</text>
        <text x={16} y={214}>{p >= 100 ? "Das Elektron bleibt stehen: kürzeste Welle." : "Das Elektron fliegt langsamer weiter."}</text>
      </Bild>
      <ErklaerRegler label="Abgegebener Anteil der Energie" wert={p} text={`${p} %, Wellenlänge: ${de(1 / anteil, 2)}-mal die kürzeste`} min={25} max={100} schritt={5} onChange={setP} />
    </div>
  );
}

const SCHALEN = { Molybdän: { K: -20.0, L: -2.6, M: -0.4, Z: 42 }, Kupfer: { K: -8.98, L: -0.95, M: -0.1, Z: 29 } } as const;

/** Energieniveaus der inneren Schalen: Ein Sprung nach K sendet ein Photon aus */
export function NiveauWidget() {
  const [stoff, setStoff] = useState<keyof typeof SCHALEN>("Molybdän");
  const [von, setVon] = useState<"L" | "M">("L");
  const s = SCHALEN[stoff];
  const E = s[von] - s.K;
  const lambda = 1239.8 / E; // pm, E in keV
  const Y = { K: 215, L: 95, M: 45 };
  return (
    <div className="erkl-widget">
      <Bild b={440} h={245} label={`Energieniveaus von ${stoff}: K-Schale ${de(s.K, 1)} Kiloelektronvolt, L-Schale ${de(s.L, 1)}, M-Schale ${de(s.M, 1)}. Ein Elektron springt von der ${von}-Schale in die K-Schale.`}>
        {(["M", "L", "K"] as const).map((k) => (
          <g key={k}>
            <line x1={90} x2={330} y1={Y[k]} y2={Y[k]} stroke="currentColor" strokeWidth={3} />
            <text x={74} y={Y[k] + 6} textAnchor="end">{k}</text>
            <text x={342} y={Y[k] + 6}>{de(s[k], 1)} keV</text>
          </g>
        ))}
        <text x={20} y={20} fontSize={14}>Energie (nicht maßstäblich)</text>
        <circle cx={200} cy={Y[von]} r={9} fill="#2563eb" />
        <circle cx={200} cy={Y.K} r={9} fill="none" stroke="#2563eb" strokeWidth={2} />
        <line x1={200} x2={200} y1={Y[von] + 12} y2={Y.K - 18} stroke="#2563eb" strokeWidth={2.5} />
        <path d={`M200,${Y.K - 11}l-6,-11h12z`} fill="#2563eb" />
        <path d={`M208,165q12,-14 24,0t24,0t24,0t24,0`} fill="none" stroke={STRAHL} strokeWidth={3} />
        <text x={290} y={155} fill={STRAHL}>Photon</text>
        <text x={214} y={240} fontSize={14}>Loch in der K-Schale</text>
      </Bild>
      <div className="sp-knoepfe" style={{ justifyContent: "center" }}>
        {(["Molybdän", "Kupfer"] as const).map((n) => <button key={n} type="button" className={"sp-knopf" + (stoff === n ? " gewaehlt" : "")} aria-pressed={stoff === n} onClick={() => setStoff(n)}>{n}</button>)}
        {(["L", "M"] as const).map((n) => <button key={n} type="button" className={"sp-knopf" + (von === n ? " gewaehlt" : "")} aria-pressed={von === n} onClick={() => setVon(n)}>{n} nach K</button>)}
      </div>
      <p className="erkl-status" role="status">{von === "L" ? "Kα" : "Kβ"}: Das Photon trägt {de(E, 1)} keV, seine Wellenlänge ist {de(lambda, 0)} pm.</p>
    </div>
  );
}

/** Dieselbe Strahlung zehnmal gezählt: Die Ergebnisse streuen um etwa die Wurzel aus der Zahl */
export function ZaehlWidget() {
  const [tor, setTor] = useState(1);
  const [lauf, setLauf] = useState(1);
  const werte = Array.from({ length: 10 }, (_, i) => poisson(100 * tor, lauf * 17 + tor, i));
  const mittel = werte.reduce((a, b) => a + b, 0) / werte.length;
  const x = (v: number) => 220 + ((v / mittel - 1) / 0.3) * 190;
  return (
    <div className="erkl-widget">
      <Bild b={440} h={110} label={`Zehn Zählungen mit ${tor} Sekunden Torzeit: ${werte.join(", ")} Impulse.`}>
        <line x1={20} x2={420} y1={60} y2={60} stroke="currentColor" />
        <line x1={220} x2={220} y1={30} y2={70} stroke="currentColor" strokeDasharray="4 4" />
        {werte.map((v, i) => <circle key={i} cx={Math.min(420, Math.max(20, x(v)))} cy={60 - (i % 3) * 9} r={6} fill={STRAHL} fillOpacity={0.8} />)}
        {[-20, -10, 10, 20].map((p) => <text key={p} x={220 + (p / 30) * 190} y={90} textAnchor="middle" fontSize={14}>{p > 0 ? "+" : "−"}{Math.abs(p)} %</text>)}
        <text x={220} y={90} textAnchor="middle" fontSize={14}>Mittel</text>
      </Bild>
      <div className="sp-knoepfe" style={{ justifyContent: "center" }}>
        {[1, 10, 100].map((t) => <button key={t} type="button" className={"sp-knopf" + (tor === t ? " gewaehlt" : "")} aria-pressed={tor === t} onClick={() => setTor(t)}>{t} s</button>)}
        <button type="button" className="sp-knopf" onClick={() => setLauf(lauf + 1)}>Noch zehnmal zählen</button>
      </div>
      <p className="erkl-status" role="status">Zehn Zählungen: {werte.join(", ")}</p>
    </div>
  );
}
