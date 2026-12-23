// Bilder und kleine Widgets für die Erklär-Level des Polarisationskurses (ohne three.js).
import { useState } from "react";
import { RichText } from "../../ui/content/richText";
import { ErklaerRegler } from "../erklaer/Regler";
import { cos2 } from "./physik";
import { Doppelpfeil, punkt } from "./scheibe";

const RAD = Math.PI / 180;
const tex = (v: number, stellen: number) => v.toFixed(stellen).replace(".", "{,}");
const bild = { display: "block", width: "100%", maxWidth: 520, margin: "0 auto" } as const;

function Wahl({ name, optionen, wert, onWert }: { name: string; optionen: string[]; wert: number; onWert: (i: number) => void }) {
  return (
    <div role="group" aria-label={name} style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", margin: "8px 0" }}>
      {optionen.map((o, i) => <button key={o} type="button" className={"button " + (i === wert ? "primary" : "secondary")} aria-pressed={i === wert} onClick={() => onWert(i)}>{o}</button>)}
    </div>
  );
}

/** Welle entlang x: quer (Auslenkung nach oben und schräg nach vorn) oder längs (Verdichtungen) */
export function WelleWidget() {
  const [art, setArt] = useState(0);
  const xs = Array.from({ length: 41 }, (_, i) => 30 + i * 9.5);
  const phase = (x: number) => ((x - 30) / 95) * 2 * Math.PI;
  // schräg nach vorn (nach links unten) als Andeutung der dritten Richtung
  const richtungen = art === 0 ? [0] : [];
  return (
    <div className="erkl-widget">
      <Wahl name="Art der Welle" optionen={["quer, eine Richtung", "quer, alle Richtungen", "längs (Schall)"]} wert={art} onWert={setArt} />
      {art === 1 ? <VonVorn /> : <svg viewBox="0 0 440 150" role="img" aria-label={art === 2 ? "Längswelle: Teilchen werden in Ausbreitungsrichtung verschoben, es gibt keine Querrichtung." : "Querwelle, die nur senkrecht schwingt."} style={bild}>
        <line x1={20} x2={425} y1={75} y2={75} stroke="currentColor" opacity={0.4} />
        <path d="M410,68 L425,75 L410,82" fill="none" stroke="currentColor" />
        <text x={425} y={140} textAnchor="end" fontSize={15} fill="currentColor">Ausbreitung</text>
        {art === 2
          ? xs.map((x, i) => <circle key={i} cx={x + 8 * Math.sin(phase(x))} cy={75} r={4} fill="#1765c4" />)
          : richtungen.map((g) => {
            const ort = (x: number) => {
              const w = 48 * Math.sin(phase(x));
              return `${x + w * Math.sin(g * RAD) * 0.35},${75 - w * Math.cos(g * RAD)}`;
            };
            const linie = Array.from({ length: 96 }, (_, i) => ort(30 + i * 4)).join(" ");
            return (
              <g key={g} stroke="#c77800" fill="none">
                <polyline points={linie} strokeWidth={2.5} />
                {xs.filter((_, i) => i % 2 === 0).map((x) => <line key={x} x1={x} y1={75} x2={ort(x).split(",")[0]} y2={ort(x).split(",")[1]} strokeWidth={1.5} />)}
              </g>
            );
          })}
      </svg>}
    </div>
  );
}

/** Blick entlang des Strahls: Lampenlicht schwingt in allen Querrichtungen, hinter dem Filter nur noch in einer */
function VonVorn() {
  return (
    <svg viewBox="0 0 440 170" role="img" aria-label="Von vorn gesehen: Lampenlicht schwingt in allen Richtungen quer zum Strahl, hinter einem Filter nur noch in einer." style={bild}>
      {[90, 350].map((cx) => <circle key={cx} cx={cx} cy={70} r={60} fill="none" stroke="currentColor" opacity={0.3} />)}
      {[0, 30, 60, 90, 120, 150].map((g) => <Doppelpfeil key={g} cx={90} cy={70} r={54} grad={g} dicke={3} />)}
      <circle cx={220} cy={70} r={44} fill="#8a93a3" fillOpacity={0.28} stroke="currentColor" strokeWidth={2} />
      <line x1={220} y1={26} x2={220} y2={114} stroke="currentColor" strokeDasharray="5 4" />
      <Doppelpfeil cx={350} cy={70} r={54} grad={0} />
      {["Lampenlicht", "Filter", "dahinter"].map((t, i) => <text key={t} x={[90, 220, 350][i]} y={158} textAnchor="middle" fontSize={16} fill="currentColor">{t}</text>)}
    </svg>
  );
}

/** Feldstärke-Komponente entlang der Durchlassrichtung und Helligkeit als Quadrat */
export function KomponenteWidget() {
  const [a, setA] = useState(30);
  const cx = 120, cy = 110, E = 90;
  const teil = E * Math.cos(a * RAD);
  const [ex, ey] = punkt(cx, cy, E, 0), [px, py] = punkt(cx, cy, teil, a);
  const [l1x, l1y] = punkt(cx, cy, E + 10, a), [l2x, l2y] = punkt(cx, cy, E + 10, a + 180);
  return (
    <div className="erkl-widget">
      <svg viewBox="0 0 420 220" role="img" aria-label={`Zeiger E0 senkrecht, Filter um ${a} Grad gedreht. Die Komponente entlang des Filters und die Helligkeit als Balken.`} style={bild}>
        <line x1={l1x} y1={l1y} x2={l2x} y2={l2y} stroke="currentColor" strokeDasharray="6 4" />
        <line x1={cx} y1={cy} x2={ex} y2={ey} stroke="#8a93a3" strokeWidth={5} />
        <line x1={cx} y1={cy} x2={px} y2={py} stroke="#c77800" strokeWidth={6} />
        <line x1={ex} y1={ey} x2={px} y2={py} stroke="currentColor" strokeDasharray="3 3" />
        <text x={cx - 30} y={cy - E + 10} fontSize={18} fontStyle="italic" fill="currentColor">E₀</text>
        <text x={l1x + 4} y={l1y} fontSize={14} fill="currentColor">Durchlassrichtung</text>
        {[["E", Math.cos(a * RAD)], ["I", cos2(a)]].map(([n, v], i) => (
          <g key={n as string}>
            <rect x={285 + i * 60} y={190 - 150 * (v as number)} width={38} height={150 * (v as number)} fill={i ? "#1765c4" : "#c77800"} />
            <rect x={285 + i * 60} y={40} width={38} height={150} fill="none" stroke="currentColor" />
            <text x={304 + i * 60} y={210} textAnchor="middle" fontSize={17} fontStyle="italic" fill="currentColor">{n}</text>
          </g>
        ))}
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Winkel $\alpha$ =" wert={a} text={`${a}°`} min={0} max={90} schritt={15} onChange={setA} />
        <p className="erkl-zeile"><RichText text={`$\\frac{E}{E_{0}} = ${tex(Math.cos(a * RAD), 2)}$ und $\\frac{I}{I_{0}} = ${tex(cos2(a), 2)}$`} /></p>
      </div>
    </div>
  );
}

/** Drei Schritte von der Quelle aus gesehen: senkrecht, Anteil bei 45°, davon der Anteil waagerecht. Ohne Zahlen */
export function AnteilBild() {
  const L = 84, cy = 125;
  // [Durchlassrichtung des Filters, Richtung davor, Länge davor]
  const stufen = [[0, 0, L], [45, 0, L], [90, 45, L * Math.cos(45 * RAD)]] as const;
  const namen = [["hinter Filter 1", "senkrecht"], ["Mittelfilter", "schräg"], ["Filter 2", "waagerecht"]];
  return (
    <svg viewBox="0 0 480 190" role="img" aria-label="Drei Pfeile: hinter Filter 1 senkrecht. Am schrägen Mittelfilter bleibt davon ein kürzerer schräger Anteil. An Filter 2 bleibt davon ein noch kürzerer waagerechter Anteil." style={bild}>
      {stufen.map(([filter, davor, l], k) => {
        const cx = 40 + k * 170;
        const teil = l * Math.cos((filter - davor) * RAD);
        const [vx, vy] = punkt(cx, cy, l, davor), [nx, ny] = punkt(cx, cy, teil, filter);
        const [ax, ay] = punkt(cx, cy, L + 8, filter), [bx, by] = punkt(cx, cy, 16, filter + 180);
        return (
          <g key={k}>
            {k > 0 && <line x1={bx} y1={by} x2={ax} y2={ay} stroke="currentColor" strokeDasharray="6 4" />}
            {k > 0 && <Pfeil x={cx} y={cy} ex={vx} ey={vy} farbe="#8a93a3" />}
            {k > 0 && <line x1={vx} y1={vy} x2={nx} y2={ny} stroke="currentColor" strokeDasharray="3 3" />}
            <Pfeil x={cx} y={cy} ex={nx} ey={ny} farbe="#c77800" />
            {namen[k]!.map((t, i) => <text key={t} x={cx + 30} y={159 + i * 21} textAnchor="middle" fontSize={18} fill="currentColor">{t}</text>)}
          </g>
        );
      })}
    </svg>
  );
}

/** Zeiger vom Ursprung mit Spitze */
function Pfeil({ x, y, ex, ey, farbe }: { x: number; y: number; ex: number; ey: number; farbe: string }) {
  const g = (Math.atan2(ex - x, y - ey) * 180) / Math.PI;
  const [a, b] = [punkt(ex, ey, 11, g + 152), punkt(ex, ey, 11, g - 152)];
  return <path d={`M${x},${y} L${ex},${ey} M${a[0]},${a[1]} L${ex},${ey} L${b[0]},${b[1]}`} stroke={farbe} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
}

/** Drei ideale Filter: Filter 1 bei 0°, Mittelfilter und Filter 2 frei */
export function KetteWidget() {
  const [b, setB] = useState(45);
  const [c, setC] = useState(90);
  const i2 = cos2(b), i3 = i2 * cos2(c - b);
  const stufen = [[0, 1], [b, i2], [c, i3]] as const;
  return (
    <div className="erkl-widget">
      <svg viewBox="0 0 480 160" role="img" aria-label={`Zeiger hinter drei Filtern bei 0, ${b} und ${c} Grad mit Helligkeit 100, ${Math.round(i2 * 100)} und ${Math.round(i3 * 100)} Prozent.`} style={bild}>
        {stufen.map(([g, i], k) => (
          <g key={k}>
            <circle cx={80 + k * 160} cy={62} r={52} fill="none" stroke="currentColor" opacity={0.3} />
            <Doppelpfeil cx={80 + k * 160} cy={62} r={50 * Math.sqrt(i)} grad={g} />
            <text x={80 + k * 160} y={135} textAnchor="middle" fontSize={15} fill="currentColor">{`Filter bei ${g}°`}</text>
            <text x={80 + k * 160} y={155} textAnchor="middle" fontSize={16} fontWeight={700} fill="currentColor">{`${Math.round(i * 100)} %`}</text>
          </g>
        ))}
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Mittelfilter" wert={b} text={`${b}°`} min={0} max={90} schritt={15} onChange={setB} />
        <ErklaerRegler label="letztes Filter" wert={c} text={`${c}°`} min={0} max={180} schritt={15} onChange={setC} />
      </div>
    </div>
  );
}

/** Ein Pixel: gekreuzte Filter, dazwischen Flüssigkristall mit und ohne Spannung */
export function PixelWidget() {
  const [spannung, setSpannung] = useState(0);
  const richtung = spannung ? [0, 0, 0, 0, 0] : [0, 22, 45, 68, 90];
  return (
    <div className="erkl-widget">
      <Wahl name="Spannung am Pixel" optionen={["ohne Spannung", "mit Spannung"]} wert={spannung} onWert={setSpannung} />
      <svg viewBox="0 0 440 180" role="img" aria-label={spannung ? "Mit Spannung dreht der Kristall die Schwingung nicht, das zweite Filter verschluckt das Licht: dunkel." : "Ohne Spannung dreht der Kristall die Schwingung um 90 Grad, das Licht passiert das zweite Filter: hell."} style={bild}>
        <rect x={52} y={30} width={14} height={100} fill="#8a93a3" />
        <rect x={132} y={30} width={180} height={100} fill="#4c9bd6" opacity={0.18} stroke="#4c9bd6" />
        <rect x={352} y={30} width={14} height={100} fill="#8a93a3" />
        {richtung.map((g, i) => <Doppelpfeil key={i} cx={150 + i * 36} cy={80} r={20} grad={g} dicke={3} />)}
        <Doppelpfeil cx={96} cy={80} r={20} grad={0} dicke={3} />
        <text x={14} y={85} fontSize={15} fill="currentColor">Licht</text>
        <text x={59} y={150} textAnchor="middle" fontSize={14} fill="currentColor">Filter 0°</text>
        <text x={222} y={150} textAnchor="middle" fontSize={14} fill="currentColor">Flüssigkristall</text>
        <text x={359} y={150} textAnchor="middle" fontSize={14} fill="currentColor">Filter 90°</text>
        <rect x={384} y={55} width={50} height={50} rx={6} fill={spannung ? "#222831" : "#ffe27a"} stroke="currentColor" />
        <text x={409} y={124} textAnchor="middle" fontSize={15} fill="currentColor">{spannung ? "dunkel" : "hell"}</text>
      </svg>
    </div>
  );
}

/** Wahrscheinlichkeit für Detektor 1 abhängig vom Winkel zwischen Zustand und Analysator */
export function PhotonWidget() {
  const [a, setA] = useState(45);
  const p = cos2(a);
  return (
    <div className="erkl-widget">
      <svg viewBox="0 0 420 130" role="img" aria-label={`Bei ${a} Grad landen im Mittel ${Math.round(p * 20)} von 20 Photonen in Detektor 1.`} style={bild}>
        {Array.from({ length: 20 }, (_, i) => <circle key={i} cx={30 + (i % 10) * 40} cy={28 + Math.floor(i / 10) * 40} r={14} fill={i < Math.round(p * 20) ? "#c77800" : "#1765c4"} />)}
        <text x={30} y={118} fontSize={15} fill="#c77800">Detektor 1</text>
        <text x={390} y={118} textAnchor="end" fontSize={15} fill="#1765c4">Detektor 2</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Winkel $\alpha - \varphi$ =" wert={a} text={`${a}°`} min={0} max={90} schritt={15} onChange={setA} />
        <p className="erkl-zeile"><RichText text={`$p_{1} = ${tex(p, 2)}$, im Mittel. Die Kreise sind nach Ziel sortiert, die Reihenfolge ist zufällig.`} /></p>
      </div>
    </div>
  );
}

/** Schräger Zustand als Summe aus senkrecht und waagerecht */
export function SuperWidget() {
  const [a, setA] = useState(45);
  const cx = 150, cy = 150, L = 110;
  const [x, y] = punkt(cx, cy, L, a);
  return (
    <div className="erkl-widget">
      <svg viewBox="0 0 420 180" role="img" aria-label={`Zeiger bei ${a} Grad, zerlegt in eine senkrechte und eine waagerechte Komponente.`} style={bild}>
        <line x1={cx} y1={cy} x2={cx} y2={cy - L} stroke="#1765c4" strokeWidth={2} strokeDasharray="6 4" />
        <line x1={cx} y1={cy} x2={cx + L} y2={cy} stroke="#2f7d4f" strokeWidth={2} strokeDasharray="6 4" />
        <line x1={cx} y1={cy} x2={cx} y2={y} stroke="#1765c4" strokeWidth={6} />
        <line x1={cx} y1={cy} x2={x} y2={cy} stroke="#2f7d4f" strokeWidth={6} />
        <line x1={x} y1={y} x2={x} y2={cy} stroke="currentColor" strokeDasharray="3 3" />
        <line x1={x} y1={y} x2={cx} y2={y} stroke="currentColor" strokeDasharray="3 3" />
        <line x1={cx} y1={cy} x2={x} y2={y} stroke="#c77800" strokeWidth={5} />
        <text x={cx - 8} y={28} textAnchor="end" fontSize={15} fill="#1765c4">senkrecht</text>
        <text x={cx + L + 6} y={cy + 5} fontSize={15} fill="#2f7d4f">waagerecht</text>
        <text x={x + 6} y={y - 6} fontSize={15} fill="#c77800">Zustand</text>
      </svg>
      <div className="erkl-bedienung">
        <ErklaerRegler label="Richtung $\varphi$ =" wert={a} text={`${a}°`} min={0} max={90} schritt={15} onChange={setA} />
        <p className="erkl-zeile"><RichText text={`Anteile: senkrecht $(\\cos(\\varphi))^{2} = ${tex(cos2(a), 2)}$, waagerecht $(\\sin(\\varphi))^{2} = ${tex(1 - cos2(a), 2)}$`} /></p>
      </div>
    </div>
  );
}
