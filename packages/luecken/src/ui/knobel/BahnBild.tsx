// Preis-Achterbahn über den Karten: ein Punkt je Karte, dazwischen Schienen. Decke, Boden und Fähnchen stehen fest; wo die Bahn anstößt, sitzt
// ein Stern. Ist das Rätsel gelöst, fährt ein Wagen die ganze Bahn ab.
import { bahnPreise, preisText } from "../../content/knobel/bild-bahn";
import { alsZahl, bruch, vergleiche } from "../../content/knobel/bruch";
import type { KartenBildProps } from "./ansichten";
import { teil, useAblauf, useLage } from "./lage";
import "./bahn.css";

export default function BahnBild({ bild, b, h, ort, v }: KartenBildProps<"bahn">) {
  const { ablauf } = useLage(), t = useAblauf(), n = v.plaetze, preise = bahnPreise(bild.start, Array.from({ length: n }, (_, i) => v.wert(i)));
  const { hoechstens, mindestens, station } = bild, decke = hoechstens ?? bild.skala ?? bild.start * 1.6, boden = mindestens ?? bild.start * 0.5;
  // Zwischen Decke und Boden maßstäblich. Zu hohe und zu tiefe Preise sitzen gleich weit jenseits des Streifens, die Zahl sagt den Preis
  const oben = hoechstens === undefined ? 0.5 : 1.14, unten = h - (mindestens === undefined ? 0.5 : 1.14);
  const y = (preis: number) => (preis > decke ? (hoechstens === undefined ? 0.4 : 0.5) : preis < boden ? h - 0.5 : oben + ((decke - preis) / (decke - boden)) * (unten - oben));
  const rand = 0.5, schritt = (b - 2 * rand) / n, x = (i: number) => rand + i * schritt, punkte = preise.map((p, i) => ({ x: x(i), y: y(alsZahl(p)), preis: p, zuHoch: hoechstens !== undefined && vergleiche(p, bruch(hoechstens)) > 0, zuTief: mindestens !== undefined && vergleiche(p, bruch(mindestens)) < 0 }));
  /** Schiene von Punkt zu Punkt, oben und unten waagerecht wie bei einer Achterbahn */
  const bogen = (i: number) => { const p = punkte[i], q = punkte[i + 1], m = (p.x + q.x) / 2; return `C${m},${p.y} ${m},${q.y} ${q.x},${q.y}`; };
  /** hier kreuzt die Bahn den Streifen: Mitte jeder Strecke, die hinaus oder zurück führt. Sitzt der Wert ganz am Ende draußen, zählt der Punkt nicht */
  const durch = (wo: "zuHoch" | "zuTief") => punkte.slice(1).flatMap((q, i) => (q[wo] === punkte[i][wo] ? [] : [(q.x + punkte[i].x) / 2]));
  const weg = punkte.length > 1 ? `M${punkte[0].x},${punkte[0].y}${punkte.slice(1).map((_, i) => bogen(i)).join("")}` : null;
  const faehrt = ablauf?.status === "ok" && t !== null && t < 1 && punkte.length > 1, bei = faehrt ? teil(t, 0.02, 0.98) * (punkte.length - 1) : 0, k = Math.min(punkte.length - 2, Math.floor(bei)), s = bei - k;
  const wagen = faehrt ? stelle(punkte[k], punkte[k + 1], s) : null, g = Math.min(0.32, schritt * 0.27);
  return (
    <svg className="knb-kbild kb-bahn" style={ort} viewBox={`0 0 ${b} ${h}`} role="img" aria-label={`Preise: ${preise.map((p) => preisText(p)).join(", ")}${hoechstens === undefined ? "" : `. Höchstens ${hoechstens} Euro`}${mindestens === undefined ? "" : `. Mindestens ${mindestens} Euro`}`}>
      {hoechstens !== undefined && <Grenze y={y(hoechstens)} b={b} nach={-1} text={`höchstens ${hoechstens} €`} g={g} meide={durch("zuHoch")} />}
      {mindestens !== undefined && <Grenze y={y(mindestens)} b={b} nach={1} text={`mindestens ${mindestens} €`} g={g} meide={durch("zuTief")} />}
      {punkte.map((p, i) => <path key={i} className="stuetze" d={`M${p.x},${p.y}V${mindestens === undefined ? h : Math.max(p.y, y(mindestens))}`} />)}
      {station !== undefined && <g className="fahne"><path d={`M${x(station)},${y(bild.start)}v-.62`} /><path className="tuch" d={`M${x(station)},${y(bild.start) - 0.64}h.42l-.12,.13 .12,.13h-.42Z`} /><circle cx={x(station)} cy={y(bild.start)} r={0.13} /></g>}
      {weg && <><path className="schwelle" d={weg} /><path className="schiene" d={weg} /></>}
      {punkte.map((p, i) => {
        // Zahl auf einem Berg darüber, im Tal darunter; stößt sie an Decke oder Boden, auf die andere Seite
        const falsch = p.zuHoch || p.zuTief, berg = i === 0 || punkte[i - 1].y >= p.y, drueber = p.zuHoch || (!p.zuTief && (berg && i !== station ? hoechstens === undefined || p.y - 0.46 > oben : mindestens !== undefined && p.y + 0.52 > unten)), ty = p.y + (drueber ? -0.3 : 0.32);
        return (
          <g key={i} className={"halt" + (falsch ? " falsch" : "") + (i === punkte.length - 1 ? " letzter" : "")}>
            {falsch ? <g transform={`translate(${p.x} ${p.y})`}><path className="stern" d="M0,-.24L.07,-.08 .23,-.1 .11,.02 .19,.17 .03,.11 -.06,.24 -.09,.08 -.25,.05 -.11,-.04 -.16,-.19 -.03,-.11Z" /></g> : <circle cx={p.x} cy={p.y} r={0.1} />}
            <Schrift x={Math.max(g * 1.5, Math.min(b - g * 1.5, p.x))} y={Math.max(g * 0.6, Math.min(h - g * 0.5, ty))} g={g}>{preisText(p.preis, i === 0 ? " €" : "")}</Schrift>
          </g>
        );
      })}
      {wagen && <g className="wagen" transform={`translate(${wagen.x} ${wagen.y}) rotate(${wagen.winkel})`}><path d="M-.27,-.12h.54l-.05,-.24h-.12l-.06,.1h-.2l-.04,-.1h-.05Z" /><circle cx={-0.14} cy={-0.08} r={0.075} /><circle cx={0.14} cy={-0.08} r={0.075} /></g>}
    </svg>
  );
}
type Punkt = { x: number; y: number };
/** Ort und Neigung auf dem Bogen (Bézier wie in bogen) */
function stelle(p: Punkt, q: Punkt, s: number): Punkt & { winkel: number } {
  const m = (p.x + q.x) / 2, r = 1 - s, von = (a: number, b: number, c: number, d: number) => r * r * r * a + 3 * r * r * s * b + 3 * r * s * s * c + s * s * s * d, ab = (a: number, b: number, c: number, d: number) => r * r * (b - a) + 2 * r * s * (c - b) + s * s * (d - c);
  return { x: von(p.x, m, m, q.x), y: von(p.y, p.y, q.y, q.y), winkel: (Math.atan2(ab(p.y, p.y, q.y, q.y), ab(p.x, m, m, q.x)) * 180) / Math.PI };
}
/** Streifen jenseits der Grenze, darin die Beschriftung: rechts, außer dort steigt oder fällt die Bahn durch den Streifen */
function Grenze({ y, b, nach, text, g, meide }: { y: number; b: number; nach: 1 | -1; text: string; g: number; meide: number[] }) {
  const lang = text.length * g * 0.47, orte = Array.from({ length: 40 }, (_, i) => b - 0.1 - i * 0.2).filter((x) => x - lang > 0.05), luft = (x: number) => Math.min(9, ...meide.map((m) => Math.max(m - x, x - lang - m))), frei = orte.find((x) => luft(x) > 0.3) ?? orte.reduce((a, x) => (luft(x) > luft(a) ? x : a), orte[0]);
  return <g className="grenze"><path className="feld" d={`M0,${y}H${b}V${y + nach * 0.38}H0Z`} /><path d={`M0,${y}H${b}`} /><Schrift klasse="rechts" x={frei} y={y + nach * 0.2} g={g * 0.86}>{text}</Schrift></g>;
}
/** Schrift hundertfach groß gesetzt und verkleinert: Winzige Schriftgrößen zeichnet Safari unsauber */
const Schrift = ({ x, y, g, klasse, children }: { x: number; y: number; g: number; klasse?: string; children: string }) => <g transform={`translate(${x} ${y}) scale(.01)`}><text className={klasse} fontSize={g * 100}>{children}</text></g>;
