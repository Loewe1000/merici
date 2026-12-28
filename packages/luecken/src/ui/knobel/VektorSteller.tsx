// Drei Zahlen x₁, x₂, x₃ mit − und + einstellen, gedrückt halten läuft weiter. Eine Zeile, 44 px hoch, ab 288 px Breite. Benutzt von „sonden“ und „kippkoerper“.
import { Minus, Plus } from "lucide-react";
import type { V3 } from "../../content/knobel/raum";
import { Halteknopf } from "./ZahlenPult";
import "./vektorsteller.css";

export function VektorSteller({ wert, bis, spielt, name = "", onWert }: { wert: V3; bis: number; spielt: boolean; /** davor für Vorleser, z. B. „Sonde 1, “ */ name?: string; onWert: (v: V3) => void }) {
  const um = (k: number, d: number) => { const n = wert[k] + d; if (spielt && Math.abs(n) <= bis) onWert(wert.map((x, i) => (i === k ? n : x)) as V3); };
  return (
    <div className="knb-steller" role="group" aria-label={`${name}drei Zahlen`}>
      {wert.map((n, k) => (
        <div key={k}>
          <Halteknopf klasse="" name={`x${k + 1} weniger`} aus={!spielt || n <= -bis} tun={() => um(k, -1)}><Minus size={20} strokeWidth={2.6} aria-hidden="true" /></Halteknopf>
          <output aria-label={`${name}x${k + 1}: ${n < 0 ? "minus " : ""}${Math.abs(n)}`}><small>x<sub>{k + 1}</sub></small>{n < 0 ? `−${-n}` : n}</output>
          <Halteknopf klasse="" name={`x${k + 1} mehr`} aus={!spielt || n >= bis} tun={() => um(k, 1)}><Plus size={20} strokeWidth={2.6} aria-hidden="true" /></Halteknopf>
        </div>
      ))}
    </div>
  );
}
