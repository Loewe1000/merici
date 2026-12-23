// Bilder und kleine Widgets für die Erklär-Level des Spektrometer-Kurses (Register: src/sim/erklaer/register.ts). Jedes hat eigenen Zustand
// und eigene Regler, kennt kein three.js und rechnet mit physik.ts.
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import { ErklaerRegler } from "../erklaer/Regler";
import { de, rgb, tex } from "./farbe";
import { Nonius } from "./nonius";
import { R_H, R_HE, wellenlaenge } from "./physik";

const RAD = Math.PI / 180;
const INK = "var(--ink)", MUTED = "var(--muted)";

/** Zwei benachbarte Spalte, parallele Strahlen unter α: Der untere Weg ist um Δs = g·sin(α) länger */
function WegUnterschied() {
  const w = 30 * RAD, x = 90, y1 = 70, y2 = 170, g = y2 - y1, ds = g * Math.sin(w);
  const rx = Math.cos(w), ry = -Math.sin(w);
  // Fußpunkt des Lots vom oberen Spalt auf den unteren Strahl
  const fx = x + ds * rx, fy = y2 + ds * ry;
  return (
    <svg className="sp-svg" viewBox="0 0 400 200" role="img" aria-label="Zwei benachbarte Spalte im Abstand g. Zwei parallele Strahlen laufen unter dem Winkel α weiter. Der untere Weg ist um das Stück Δs länger.">
      <line x1={x} y1={10} x2={x} y2={y1 - 5} stroke={INK} strokeWidth={6} />
      <line x1={x} y1={y1 + 5} x2={x} y2={y2 - 5} stroke={INK} strokeWidth={6} />
      <line x1={x} y1={y2 + 5} x2={x} y2={194} stroke={INK} strokeWidth={6} />
      {[y1, y2].map((y) => <g key={y}><line x1={20} y1={y} x2={x} y2={y} stroke={MUTED} strokeWidth={2} /><line x1={x} y1={y} x2={x + 130 * rx} y2={y + 130 * ry} stroke={rgb(550)} strokeWidth={3} /></g>)}
      <line x1={x} y1={y1} x2={fx} y2={fy} stroke={INK} strokeWidth={1.5} strokeDasharray="5 4" />
      <line x1={x} y1={y2} x2={fx} y2={fy} stroke="#c2410c" strokeWidth={7} />
      <text x={230} y={182} className="t19" style={{ fill: "#c2410c" }}>Δs = g · sin(α)</text>
      <text x={x - 22} y={(y1 + y2) / 2 + 6} className="kursiv t19">g</text>
      <line x1={x} y1={y2} x2={x + 90} y2={y2} stroke={MUTED} strokeWidth={1.2} strokeDasharray="4 4" />
      <path d={`M ${x + 70} ${y2} A 70 70 0 0 0 ${x + 70 * rx} ${y2 + 70 * ry}`} fill="none" stroke={INK} strokeWidth={1.5} />
      <text x={x + 78} y={y2 - 14} className="kursiv t19">α</text>
    </svg>
  );
}

/** Gitter: Wegunterschied benachbarter Spalte und die Ordnungen als Richtungen */
export function GitterWidget() {
  const [nm, setNm] = useState(550);
  const [k, setK] = useState(1);
  const g = 1e-3 / 600;
  const s = (k * nm * 1e-9) / g;
  const alpha = s < 1 ? Math.asin(s) / RAD : null;
  const cx = 120, cy = 110, L = 190;
  return (
    <div className="erkl-widget">
      <WegUnterschied />
      <svg className="sp-svg" viewBox="0 0 400 230" role="img" aria-label={`Gitter mit 600 Linien je Millimeter. Licht mit ${nm} Nanometer, ${k}. Ordnung: ${alpha === null ? "diese Ordnung gibt es nicht" : `Winkel ${de(alpha, 1)} Grad`}`}>
        <line x1={10} y1={cy} x2={cx} y2={cy} stroke={rgb(nm)} strokeWidth={3} />
        <rect x={cx - 3} y={40} width={6} height={140} fill="#9ec9ee" stroke="#4b6a88" />
        <line x1={cx} y1={cy} x2={cx + L} y2={cy} stroke={MUTED} strokeWidth={1.5} strokeDasharray="5 5" />
        {alpha !== null && (
          <>
            <line x1={cx} y1={cy} x2={cx + L * Math.cos(alpha * RAD)} y2={cy - L * Math.sin(alpha * RAD)} stroke={rgb(nm)} strokeWidth={4} />
            <path d={`M ${cx + 55} ${cy} A 55 55 0 0 0 ${cx + 55 * Math.cos(alpha * RAD)} ${cy - 55 * Math.sin(alpha * RAD)}`} fill="none" stroke={INK} strokeWidth={1.5} />
            <text x={cx + 72 * Math.cos((alpha / 2) * RAD)} y={cy - 72 * Math.sin((alpha / 2) * RAD) + 6} className="kursiv t19">α</text>
          </>
        )}
        <text x={cx} y={205} textAnchor="middle" className="t19">Gitter</text>
        {alpha === null && <text x={cx + 20} y={70} className="t19">diese Ordnung gibt es nicht</text>}
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Wellenlänge $\lambda$ =" wert={nm} text={`${nm} nm`} min={400} max={700} schritt={10} onChange={setNm} />
        <ErklaerRegler label="Ordnung $k$ =" wert={k} text={String(k)} min={1} max={3} schritt={1} onChange={setK} />
      </div>
      <p className="erkl-zeile"><RichText text={alpha === null ? `Für $k = ${k}$ wäre $\\sin(\\alpha) = ${tex(s, 2)}$ und damit größer als 1.` : `$\\sin(\\alpha) = \\frac{k \\cdot \\lambda}{g} = ${tex(s, 3)}$, also $\\alpha = ${tex(alpha, 1)}^{\\circ}$.`} /></p>
    </div>
  );
}

/** Nonius ablesen üben: Winkel wählen, Schritt für Schritt erklärt */
export function NoniusWidget() {
  const [schritt, setSchritt] = useState(463);
  const w = schritt * 0.05;
  const haupt = Math.floor(w / 0.5 + 1e-9) * 0.5;
  const n = Math.round((w - haupt) / 0.05);
  return (
    <div className="erkl-widget">
      <Nonius winkel={w} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Fernrohr drehen:" wert={schritt} text="" ariaText="Winkel" min={200} max={600} schritt={1} onChange={setSchritt} />
      </div>
      <p className="erkl-zeile"><RichText text={`Hauptskala vor der Nonius-Null: $${tex(haupt, 1)}^{\\circ}$. Passender Nonius-Strich: ${n}. Zusammen:`} /></p>
      <p className="erkl-zeile"><RichText text={`$${tex(haupt, 1)}^{\\circ} + ${n} \\cdot 0{,}05^{\\circ} = ${tex(w, 2)}^{\\circ}$`} /></p>
    </div>
  );
}

/** e bestimmt die Lage des Strichs, wert die angeschriebene Energie, falls das Schema anders zählt */
interface Stufe { name: string; e: number; wert?: number }
/** Niveauschema mit Pfeil: dient mehreren Widgets */
function Schema({ stufen, von, nach, farbe, label }: { stufen: Stufe[]; von: number; nach: number; farbe: string; label: string }) {
  const H = 230, unten = H - 24, oben = 20;
  const max = Math.max(...stufen.map((s) => s.e));
  const y = (e: number) => unten - (e / max) * (unten - oben);
  // Beschriftungen mit mindestens 20 Einheiten Abstand (von unten nach oben), damit dicht liegende Niveaus lesbar bleiben
  const ly: number[] = [];
  stufen.forEach((s, i) => { ly[i] = i === 0 ? y(s.e) : Math.min(y(s.e), ly[i - 1]! - 20); });
  return (
    <svg className="sp-svg" viewBox={`0 ${Math.min(0, ly[ly.length - 1]! - 20)} 400 ${H - Math.min(0, ly[ly.length - 1]! - 20)}`} role="img" aria-label={label}>
      {stufen.map((s, i) => (
        <g key={s.name}>
          <line x1={90} y1={y(s.e)} x2={290} y2={y(s.e)} stroke={INK} strokeWidth={2} />
          <line x1={290} y1={y(s.e)} x2={304} y2={ly[i]!} stroke={MUTED} strokeWidth={1} />
          <text x={8} y={ly[i]! + 6} className="t19">{s.name}</text>
          <text x={388} y={ly[i]! + 6} textAnchor="end" className="t17">{de(s.wert ?? s.e, 2)} eV</text>
        </g>
      ))}
      <line x1={200} y1={y(stufen[von]!.e)} x2={200} y2={y(stufen[nach]!.e) - 8} stroke={farbe} strokeWidth={4} />
      <polygon points={`193,${y(stufen[nach]!.e) - 11} 207,${y(stufen[nach]!.e) - 11} 200,${y(stufen[nach]!.e)}`} fill={farbe} />
    </svg>
  );
}

const ATOM: Stufe[] = [{ name: "E₀", e: 0 }, { name: "E₁", e: 1.9 }, { name: "E₂", e: 2.75 }];

/** Drei Niveaus, drei Sprünge, drei Wellenlängen */
export function NiveauWidget() {
  const wege = [[2, 0], [2, 1], [1, 0]] as const;
  const [i, setI] = useState(0);
  const [von, nach] = wege[i]!;
  const dE = ATOM[von]!.e - ATOM[nach]!.e;
  const nm = wellenlaenge(dE);
  return (
    <div className="erkl-widget">
      <Schema stufen={ATOM} von={von} nach={nach} farbe={nm >= 380 && nm <= 780 ? rgb(nm) : "#7c3aed"} label={`Ein erdachtes Atom mit drei Energieniveaus. Sprung von E${von} nach E${nach}: ${de(dE, 2)} Elektronenvolt, ${de(nm, 0)} Nanometer`} />
      <div className="sp-knoepfe" role="group" aria-label="Sprung wählen">
        {wege.map(([a, b], j) => <button key={j} type="button" className={"sp-knopf" + (i === j ? " gewaehlt" : "")} aria-pressed={i === j} onClick={() => setI(j)}>E{a} → E{b}</button>)}
      </div>
      <p className="erkl-zeile"><RichText text={`$\\Delta E = ${tex(dE, 2)}\\,\\mathsf{eV}$, also $\\lambda = \\frac{1240\\,\\mathsf{eV} \\cdot \\mathsf{nm}}{${tex(dE, 2)}\\,\\mathsf{eV}} = ${tex(nm, 0)}\\,\\mathsf{nm}$.`} /></p>
    </div>
  );
}

/** Balmer-Formel: Sprung von n nach 2 */
export function BalmerWidget() {
  const [n, setN] = useState(3);
  const e = (m: number) => 13.6 * (1 - 1 / (m * m));
  const stufen: Stufe[] = [2, 3, 4, 5, 6].map((m) => ({ name: `n = ${m}`, e: e(m) - e(2), wert: -13.6 / (m * m) }));
  const nm = 1e9 / (R_H * (1 / 4 - 1 / (n * n)));
  return (
    <div className="erkl-widget">
      <Schema stufen={stufen} von={n - 2} nach={0} farbe={rgb(nm)} label={`Wasserstoffniveaus n gleich 2 bis 6, Sprung von n gleich ${n} nach n gleich 2 mit ${de(nm, 0)} Nanometer`} />
      <div className="erkl-bedienung">
        <ErklaerRegler label="Startniveau $n$ =" wert={n} text={String(n)} min={3} max={6} schritt={1} onChange={setN} />
      </div>
      <p className="erkl-zeile"><RichText text={`$\\frac{1}{\\lambda} = R \\cdot \\left(\\frac{1}{4} - \\frac{1}{${n}^{2}}\\right)$, also $\\lambda = ${tex(nm, 0)}\\,\\mathsf{nm}$.`} /></p>
      <p className="erkl-zeile">Je größer n ist, desto näher rücken die oberen Stufen zusammen.</p>
    </div>
  );
}

const LEUCHT: Stufe[] = [{ name: "Grund", e: 0 }, { name: "Mitte 1", e: 0.6 }, { name: "Mitte 2", e: 2.9 }, { name: "oben", e: 4.9 }];

/** Fluoreszenz in vier Schritten: UV rein, Wärme, sichtbares Licht, Wärme */
export function FluoreszenzWidget() {
  const schritte = [
    { von: 0, nach: 3, farbe: "#7c3aed", text: "Ein UV-Photon mit $4{,}9\\,\\mathsf{eV}$ hebt den Leuchtstoff auf das obere Niveau. Es wird dabei aufgenommen." },
    { von: 3, nach: 2, farbe: "#b45309", text: "Ein kleiner Schritt nach unten ohne Licht: Die Energie wird Wärme im Stoff." },
    { von: 2, nach: 1, farbe: rgb(540), text: "Ein großer Schritt: Ein sichtbares Photon mit $2{,}3\\,\\mathsf{eV}$ (grün) wird ausgesendet." },
    { von: 1, nach: 0, farbe: "#b45309", text: "Der letzte Schritt ohne Licht bringt den Stoff zurück in den Grundzustand." },
  ];
  const [i, setI] = useState(0);
  const s = schritte[i]!;
  // Der erste Schritt geht nach oben: Schema mit umgekehrtem Pfeil
  const H = 230, unten = H - 24, oben = 20;
  const y = (e: number) => unten - (e / 4.9) * (unten - oben);
  const von = y(LEUCHT[s.von]!.e), nach = y(LEUCHT[s.nach]!.e), r = nach < von ? -1 : 1;
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox={`0 0 400 ${H}`} role="img" aria-label={`Fluoreszenz, Schritt ${i + 1} von 4`}>
        {LEUCHT.map((st) => (
          <g key={st.name}><line x1={110} y1={y(st.e)} x2={380} y2={y(st.e)} stroke={INK} strokeWidth={2} /><text x={8} y={y(st.e) + 6} className="t19">{st.name}</text></g>
        ))}
        <line x1={230} y1={von} x2={230} y2={nach - r * 9} stroke={s.farbe} strokeWidth={5} strokeDasharray={i === 1 || i === 3 ? "4 4" : undefined} />
        <polygon points={`223,${nach - r * 12} 237,${nach - r * 12} 230,${nach}`} fill={s.farbe} />
      </svg>
      <div className="sp-knoepfe" role="group" aria-label="Schritt wählen">
        {schritte.map((_, j) => <button key={j} type="button" className={"sp-knopf" + (i === j ? " gewaehlt" : "")} aria-pressed={i === j} onClick={() => setI(j)}>Schritt {j + 1}</button>)}
      </div>
      <p className="erkl-zeile" aria-live="polite"><RichText text={s.text} /></p>
    </div>
  );
}

const NA: Stufe[] = [{ name: "3s", e: 0 }, { name: "3p", e: 2.1 }];

/** Nur ein Photon mit passender Energie wird aufgenommen */
export function ResonanzWidget() {
  const [e, setE] = useState(1.8);
  const passt = Math.abs(e - 2.1) < 0.02;
  const nm = wellenlaenge(e);
  const H = 170;
  const y = (v: number) => H - 30 - (v / 2.6) * (H - 60);
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox={`0 0 400 ${H}`} role="img" aria-label={`Natrium-Niveaus 3s und 3p, Photon mit ${de(e, 2)} Elektronenvolt: ${passt ? "wird aufgenommen" : "fliegt hindurch"}`}>
        {NA.map((n) => <g key={n.name}><line x1={60} y1={y(n.e)} x2={220} y2={y(n.e)} stroke={INK} strokeWidth={2} /><text x={8} y={y(n.e) + 6} className="t19">{n.name}</text><text x={222} y={y(n.e) - 6} textAnchor="end" className="t17">{de(n.e, 2)} eV</text></g>)}
        <line x1={140} y1={y(0)} x2={140} y2={y(e) + 4} stroke={rgb(nm)} strokeWidth={4} />
        <line x1={120} y1={y(e)} x2={160} y2={y(e)} stroke={rgb(nm)} strokeWidth={4} />
        <text x={300} y={60} textAnchor="middle" className="t19">{passt ? "aufgenommen" : "fliegt durch"}</text>
        <circle cx={300} cy={100} r={22} fill={passt ? "var(--line-strong)" : rgb(nm)} stroke={INK} />
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Energie des Photons =" wert={e} text={`${de(e, 2)} eV`} min={1.7} max={2.5} schritt={0.05} onChange={setE} />
      </div>
      <p className="erkl-zeile"><RichText text={passt ? "Die Energie passt genau zum Sprung von 3s nach 3p: Das Atom nimmt das Photon auf und wird angeregt." : "Die Energie passt nicht zum Sprung: Das Atom kann nichts davon nehmen, das Photon fliegt weiter."} /></p>
    </div>
  );
}

/** Wasserstoff und wasserstoffähnliche Ionen: Kernladungszahl Z */
export function IonenWidget() {
  const [zz, setZ] = useState(1);
  const e = (n: number) => -13.6 * zz * zz / (n * n);
  const stufen = [1, 2, 3, 4];
  // Höhen nach 1/n (nicht maßstäblich, sonst lägen die oberen Niveaus aufeinander); die Zahlen zeigen, wie tief sie bei größerem Z liegen
  const H = 260, y = (n: number) => 20 + (n === 0 ? 0 : 1 / n) * (H - 44);
  const nm32 = 1e9 / ((zz === 2 ? R_HE : R_H) * zz * zz * (1 / 4 - 1 / 9));
  return (
    <div className="erkl-widget">
      <svg className="sp-svg" viewBox={`0 0 400 ${H}`} role="img" aria-label={`Energieniveaus für Kernladungszahl ${zz}`}>
        <line x1={150} y1={y(0)} x2={380} y2={y(0)} stroke={MUTED} strokeWidth={1.5} strokeDasharray="5 5" />
        <text x={8} y={y(0) + 4} className="t17">frei: 0 eV</text>
        {stufen.map((n) => <g key={n}><line x1={150} y1={y(n)} x2={380} y2={y(n)} stroke={INK} strokeWidth={2} /><text x={8} y={y(n) + 6} className="t17">n = {n}: {de(e(n), 1)} eV</text></g>)}
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Kernladungszahl $Z$ =" wert={zz} text={zz === 1 ? "1 (H)" : zz === 2 ? "2 (He⁺)" : "3 (Li²⁺)"} min={1} max={3} schritt={1} onChange={setZ} />
      </div>
      <p className="erkl-zeile"><RichText text={`Grundzustand: $E_1 = -13{,}6\\,\\mathsf{eV} \\cdot ${zz}^{2} = ${tex(e(1), 1)}\\,\\mathsf{eV}$. Der Sprung 3 nach 2 hat die Wellenlänge $${tex(nm32, 0)}\\,\\mathsf{nm}$.`} /></p>
    </div>
  );
}
