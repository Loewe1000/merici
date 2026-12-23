// Teilkreis mit Nonius: Hauptskala in halben Graden, der Nonius teilt jeden halben Grad in zehn Schritte zu 0,05°.
// Der Ausschnitt ist gerade gezeichnet (der Kreis ist auf dieser Breite fast gerade). Zahlen an ganzen Graden, „,5“ an den halben und eine Zahl an jedem Strich des Nonius.
import { NONIUS } from "./physik";

export function Nonius({ winkel }: { winkel: number }) {
  const B = 460, H = 118, breite = 5.5, pxProGrad = (B - 24) / breite;
  // Ausschnitt um den Nonius herum: seine Null sitzt bei etwa einem Sechstel der Breite
  const von = winkel - 0.8;
  const px = (grad: number) => 12 + (grad - von) * pxProGrad;
  const haupt: number[] = [];
  for (let i = Math.ceil(von / NONIUS.haupt); i * NONIUS.haupt <= von + breite; i++) if (i >= 0) haupt.push(i * NONIUS.haupt);
  const teil = (NONIUS.teile - 1) * NONIUS.haupt / NONIUS.teile;
  const nonius = Array.from({ length: NONIUS.teile + 1 }, (_, i) => ({ i, x: px(winkel + i * teil) }));
  return (
    <svg className="sp-svg" viewBox={`0 0 ${B} ${H}`} role="img" aria-label="Ausschnitt des Teilkreises mit der Hauptskala in halben Graden und darunter dem Nonius mit zehn Teilen">
      <rect x={4} y={4} width={B - 8} height={52} fill="#e9e6d8" stroke="#4b5563" strokeWidth={1.5} />
      {haupt.map((g) => {
        const ganz = Math.abs(g - Math.round(g)) < 1e-6;
        return (
          <g key={g}>
            <line x1={px(g)} y1={ganz ? 32 : 40} x2={px(g)} y2={56} stroke="#10151b" strokeWidth={1.4} />
            <text x={px(g)} y={25} textAnchor="middle" className={ganz ? "t19" : "t17"} style={{ fill: ganz ? "#10151b" : "#4b5563" }}>{ganz ? `${Math.round(g)}°` : ",5"}</text>
          </g>
        );
      })}
      <rect x={Math.max(4, nonius[0]!.x - 10)} y={58} width={nonius[NONIUS.teile]!.x - nonius[0]!.x + 20} height={54} fill="#cfd6df" stroke="#4b5563" strokeWidth={1.5} />
      {nonius.map((n) => {
        const lang = n.i % 5 === 0;
        return (
          <g key={n.i}>
            <line x1={n.x} y1={58} x2={n.x} y2={lang ? 84 : 76} stroke="#10151b" strokeWidth={1.4} />
            <text x={n.x} y={103} textAnchor="middle" className={lang ? "t19" : "t17"} style={{ fill: "#10151b", fontWeight: lang ? 700 : 400 }}>{n.i}</text>
          </g>
        );
      })}
    </svg>
  );
}
