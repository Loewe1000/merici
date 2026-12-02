// Kleine feste Vorschauen der Mathe-Zugspiele (Karten in „Aufgaben verteilen“).
import "./zaehlspiel.css";
import "./teilerjagd.css";
import "./schraege-quadrate.css";

export function ZaehlVorschau() {
  const zahlen = Array.from({ length: 10 }, (_, i) => i + 1);
  return (
    <svg className="spiel-vorschau zs-vorschau" viewBox="0 0 330 110" role="img" aria-label="Vorschau: Zahlenreihe bis 20, einige Zahlen sind schon gesagt">
      {zahlen.map((v, i) => {
        const x = 8 + (i % 5) * 63, y = i < 5 ? 8 : 58;
        const art = v === 3 || v === 8 ? "ich" : v === 5 || v === 10 ? "andere" : v === 4 ? "gewinn" : "";
        return <g key={v}><rect x={x} y={y} width={54} height={42} rx={9} className={"kachel " + art} /><text x={x + 27} y={y + 27}>{v}</text></g>;
      })}
    </svg>
  );
}

export function TeilerVorschau() {
  const zahlen = Array.from({ length: 12 }, (_, i) => i + 1);
  const besitz: Record<number, string> = { 12: "ich", 1: "andere", 2: "andere", 3: "andere", 4: "andere", 6: "andere" };
  return (
    <svg className="spiel-vorschau tj-vorschau" viewBox="0 0 330 110" role="img" aria-label="Vorschau: Zahlen 1 bis 12, die 12 ist genommen, ihre Teiler gehören dem Gegner">
      {zahlen.map((v, i) => {
        const x = 8 + (i % 6) * 53, y = i < 6 ? 8 : 58;
        return <g key={v}><rect x={x} y={y} width={46} height={42} rx={9} className={"kachel " + (besitz[v] ?? "")} /><text x={x + 23} y={y + 27}>{v}</text></g>;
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
