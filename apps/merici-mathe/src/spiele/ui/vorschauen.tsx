// Kleine feste Vorschauen der Mathe-Zugspiele (Karten in „Aufgaben verteilen“).
import "./schraege-quadrate.css";

export function ZaehlVorschau() {
  const stufen = [1, 2, 3, 4, 5, 6, 7];
  return (
    <svg className="spiel-vorschau" viewBox="0 0 330 120" role="img" aria-label="Vorschau: Trittstufen mit Zahlen führen einen Berg hinauf zu einer Truhe">
      <rect width="330" height="120" rx="12" fill="#bfe3f8" />
      <path d="M0 120 L80 60 L130 92 L250 14 L330 70 L330 120Z" fill="#6f9a72" /><path d="M250 14 L230 30 L246 28 L254 38 L262 26 L272 32Z" fill="#fff" />
      {stufen.map((v) => {
        const x = 24 + (v - 1) * 38, y = 102 - (v - 1) * 11;
        const farbe = v === 3 ? "#3fae7c" : v === 5 ? "#f08a6a" : v === 7 ? "#f0b429" : "#e7e1d2";
        return <g key={v}><ellipse cx={x} cy={y + 4} rx="19" ry="11" fill="#6b6350" /><ellipse cx={x} cy={y} rx="19" ry="11" fill={farbe} /><text x={x} y={y + 5} textAnchor="middle" fontSize="13" fontWeight="800" fill="#2c2618">{v}</text></g>;
      })}
      <g transform="translate(176 46)"><circle cx="0" cy="0" r="6" fill="#f4c8a0" /><path d="M-7 18 q0 -12 7 -12 t7 12z" fill="#2a9d6f" /></g>
      <g transform="translate(266 24)"><rect x="-11" y="0" width="22" height="13" rx="2" fill="#a0652a" /><path d="M-11 1 q0 -9 11 -9 t11 9z" fill="#b9783a" /><rect x="-2" y="-1" width="5" height="6" fill="#ffd45e" /></g>
    </svg>
  );
}

export function TeilerVorschau() {
  const besitz: Record<number, string> = { 12: "#1f7a57", 1: "#9b3d27", 2: "#9b3d27", 3: "#9b3d27", 4: "#9b3d27", 6: "#9b3d27" };
  return (
    <svg className="spiel-vorschau" viewBox="0 0 330 120" role="img" aria-label="Vorschau: Goldmünzen 1 bis 12 in einer Höhle, die 12 ist genommen, ihre Teiler gehören dem Drachen">
      <rect width="330" height="120" rx="12" fill="#3b291d" />
      {Array.from({ length: 12 }, (_, i) => i + 1).map((v, i) => {
        const x = 34 + (i % 6) * 52.5, y = i < 6 ? 34 : 86;
        return (
          <g key={v}>
            <circle cx={x} cy={y + 3} r="22" fill="#1d120b" />
            <circle cx={x} cy={y} r="22" fill={besitz[v] ?? "#f2b733"} stroke={besitz[v] ? "#fff6" : "#a8660c"} strokeWidth="2.5" />
            <text x={x} y={y + 6} textAnchor="middle" fontSize="17" fontWeight="800" fill={besitz[v] ? "#fff" : "#3d2600"}>{v}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function QuadratVorschau() {
  const S = 34, R = 26;
  const p = (x: number, y: number) => [R + x * S, R + (3 - y) * S] as const;
  const ecken = [[1, 0], [3, 1], [2, 3], [0, 2]].map(([x, y]) => p(x, y));
  return (
    <svg className="spiel-vorschau sq-vorschau" viewBox="0 0 280 150" role="img" aria-label="Vorschau: schräges Quadrat auf dem Gitter mit Seite √5">
      {[0, 1, 2, 3].map((i) => <g key={i}><line x1={p(0, i)[0]} x2={p(3, i)[0]} y1={p(0, i)[1]} y2={p(0, i)[1]} className="linie" /><line x1={p(i, 0)[0]} x2={p(i, 0)[0]} y1={p(0, 3)[1]} y2={p(0, 0)[1]} className="linie" /></g>)}
      <polygon points={ecken.map((e) => e.join(",")).join(" ")} className="quadrat" />
      <polyline points={`${p(1, 0)[0]},${p(1, 0)[1]} ${p(3, 0)[0]},${p(3, 0)[1]} ${p(3, 1)[0]},${p(3, 1)[1]}`} className="dreieck" />
      {[[0, 0], [1, 1], [2, 2], [3, 3], [3, 0], [0, 3]].map(([x, y]) => <circle key={`${x}${y}`} cx={p(x, y)[0]} cy={p(x, y)[1]} r={4} className="leer" />)}
      {ecken.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={7} className="ich" />)}
      <text x={200} y={60}>√(2² + 1²)</text>
      <text x={200} y={82}>= √5</text>
    </svg>
  );
}
