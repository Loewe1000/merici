// Startbilder (kleine feste SVG) für Stäbe-Baukasten, Schatzkarte, Konstruktions-Werkstatt, Waagenmeister und Piratenkarte.
import { InselGrund, Loch, Palme, Truhe } from "./insel-kunst";
import "./vorschau-werkstatt.css";

export function StaebeVorschau() {
  return (
    <svg className="spiel-vorschau vw" viewBox="0 0 280 200" role="img" aria-label="Vorschau: drei Holzstäbe bilden ein Dreieck">
      <path d="M40 160 A150 150 0 0 1 185 62 M240 160 A110 110 0 0 0 135 40" className="bogen" />
      <polygon points="40,160 240,160 165,58" className="flaeche" />
      <path d="M40 160 H240" className="stab s3" /><path d="M40 160 L165 58" className="stab s2" /><path d="M240 160 L165 58" className="stab s1" />
      {[[40, 160], [240, 160], [165, 58]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={5} className="niete" />)}
      <text x={140} y={188}>9 cm</text><text x={84} y={100}>7 cm</text><text x={226} y={104}>5 cm</text>
    </svg>
  );
}

export function SchatzVorschau() {
  return (
    <svg className="spiel-vorschau vw" viewBox="0 0 280 280" role="img" aria-label="Vorschau: Schatzinsel mit Kreis, Mittelsenkrechte und Truhe">
      <InselGrund b={180} rand={50} />
      <circle cx={110} cy={160} r={70} className="ort a" /><path d="M160 55 V225" className="ort b" />
      {[[95, 75], [225, 75], [110, 160]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={8} className="stelle" />)}
      <Palme x={28} y={258} /><Palme x={252} y={258} spiegel /><Truhe x={160} y={111} />
    </svg>
  );
}

export function KonstruktionVorschau() {
  return (
    <svg className="spiel-vorschau vw" viewBox="0 0 280 200" role="img" aria-label="Vorschau: zwei Zirkelkreise und eine goldene Mittelsenkrechte">
      <circle cx={105} cy={100} r={70} className="ort a" /><circle cx={175} cy={100} r={70} className="ort a" />
      <path d="M140 14 V186" className="gold" /><path d="M105 100 H175" className="strecke" />
      <circle cx={105} cy={100} r={6} className="stelle" /><circle cx={175} cy={100} r={6} className="stelle" />
      <text x={92} y={94}>A</text><text x={188} y={94}>B</text>
      <path d="M214 186 L240 108 L266 186" className="zirkel" /><circle cx={240} cy={108} r={7} className="niete" />
    </svg>
  );
}

export function WaageVorschau() {
  return (
    <svg className="spiel-vorschau vw" viewBox="0 0 280 200" role="img" aria-label="Vorschau: Balkenwaage mit Kisten und Gewichten">
      <path d="M100 192 Q140 176 180 192Z" className="holz" /><path d="M135 184 L137 40 H143 L145 184Z" className="holz" />
      <rect x={48} y={36} width={184} height={8} rx={4} className="messing" /><circle cx={140} cy={40} r={7} className="messing" />
      {[62, 218].map((x) => <g key={x}><path d={`M${x} 40 L${x - 44} 132 M${x} 40 L${x + 44} 132`} className="kette" /><path d={`M${x - 52} 132 H${x + 52} Q${x + 36} 148 ${x} 148 Q${x - 36} 148 ${x - 52} 132Z`} className="messing" /></g>)}
      {[30, 64].map((x) => <g key={x}><rect x={x} y={100} width={30} height={32} rx={3} className="kiste" /><text x={x + 15} y={123} className="x">x</text></g>)}
      {[190, 216, 242, 203, 229].map((x, i) => <path key={x} d={`M${x - 12} ${i < 3 ? 132 : 109} l3 -20 h18 l3 20Z`} className="gewicht" />)}
    </svg>
  );
}

export function PiratenVorschau() {
  return (
    <svg className="spiel-vorschau vw" viewBox="0 0 280 280" role="img" aria-label="Vorschau: Insel mit Koordinatengitter, zwei Seilen und Schatztruhe">
      <InselGrund b={180} rand={50} />
      {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${50 + i * 30} 50 V230 M50 ${50 + i * 30} H230`} className="gitter" />)}
      <path d="M50 200 L215 57" className="seil a" /><path d="M80 50 L200 230" className="seil b" />
      <Loch x={195} y={175} fund={0} /><Truhe x={136} y={133} />
      <Palme x={256} y={70} spiegel /><Palme x={24} y={262} />
    </svg>
  );
}
