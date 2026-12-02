// Typenschild (t: "typenschild", Klasse 7, ohne Lücke): gezeichnetes Geräteschild mit Hersteller, Gerät, Modell, Leistungsangabe in W oder kW und weiteren
// Aufschrift (Spannung, Frequenz) als bloßer Text; Prüfzeichen und weitere Zeilen werden nicht gezeigt. Die Platte bleibt auch im Dunkelmodus hell wie ein echtes Schild.
// Nichts wird gespeichert oder geprüft (die Frage zum Schild steht in einem anderen Knoten). Text für Vorlesehilfe: content/physik/typenschild.ts.
import { useId } from "react";
import type { TypenschildContent } from "../../content";
import { leistungAufschrift, typenschildText } from "../../content/physik/typenschild";
import "./sankey.css";

const B = 420;

export function TypenschildView({ node }: { node: TypenschildContent }) {
  const id = useId();
  // Nur die Zeile mit dem Netzanschluss (V, Hz) bleibt neben dem Wert; Baujahr, Schutzklasse und Prüfzeichen lenken vom gesuchten Wert ab
  const weitere = (node.weitere ?? []).slice(0, 1);
  const metall = (node.material ?? "metall") === "metall";
  const hatLeistung = !!node.leistung;
  const yLeistung = 84;
  const yWeitere = hatLeistung ? 170 : 90;
  const h = yWeitere + weitere.length * 27 + (weitere.length ? 2 : 0) + 14;
  return (
    <figure className="ct-typenschild">
      <svg className="ct-svg tn-schild" viewBox={`0 0 ${B} ${h}`} style={{ maxWidth: 420 }} role="img" aria-label={typenschildText(node)}>
        <defs>
          <linearGradient id={`${id}-m`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e9ecef" /><stop offset=".35" stopColor="#c9cfd6" /><stop offset=".6" stopColor="#e3e7eb" /><stop offset="1" stopColor="#b8bfc7" />
          </linearGradient>
        </defs>
        <rect x={3} y={3} width={B - 6} height={h - 6} rx={12} fill={metall ? `url(#${id}-m)` : "#f6f5ef"} stroke={metall ? "#7b8591" : "#b9b8ae"} strokeWidth={2} />
        {metall && [[18, 18], [B - 18, 18], [18, h - 18], [B - 18, h - 18]].map(([cx, cy], i) => <circle key={i} className="tn-niete" cx={cx} cy={cy} r={4.5} aria-hidden="true" />)}
        {/* Kopf: Hersteller und Modell */}
        <text className="tn-hersteller" x={32} y={40}>{node.hersteller.toUpperCase()}</text>
        <path className="tn-linie" d={`M28 50H${B - 28}`} />
        <text className="tn-geraet" x={32} y={78}>{node.geraet}</text>
        {node.modell && <text className="tn-modell" x={B - 32} y={78}>{node.modell}</text>}
        {/* Leistung */}
        {node.leistung && (
          <g>
            <rect x={28} y={yLeistung + 4} width={B - 56} height={70} rx={6} fill={metall ? "rgba(255,255,255,.35)" : "#ffffff"} stroke="#5f6c7a" strokeWidth={1.5} />
            <text className="tn-wort" style={{ fontSize: 15 }} x={42} y={yLeistung + 46}>{(node.wort ?? "Leistung").toUpperCase()}</text>
            <text className="tn-leistung" x={B - 44} y={yLeistung + 56}>{leistungAufschrift(node.leistung)}</text>
          </g>
        )}
        {/* weitere Aufschriften */}
        {weitere.map(([k, v], i) => (
          <g key={k + i}>
            <text className="tn-zeile" x={32} y={yWeitere + 18 + i * 27}>{k}</text>
            <text className="tn-wert" x={B - 32} y={yWeitere + 18 + i * 27}>{v}</text>
            <path className="tn-linie fein" d={`M28 ${yWeitere + 26 + i * 27}H${B - 28}`} />
          </g>
        ))}
      </svg>
      {node.caption && <figcaption className="pb-caption">{node.caption}</figcaption>}
    </figure>
  );
}
