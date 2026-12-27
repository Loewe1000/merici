// Form „saege“ des Zahlenbretts: oben die Stange mit den Schnitten, darunter je Stück − und +. Nach „Prüfen“ klappt jede Auswahl von drei Stücken der
// Reihe nach zusammen: Reichen die zwei kürzeren, wird ein Dreieck daraus, sonst liegen sie auf dem dritten.
import { Lock } from "lucide-react";
import type { ZahlenBrett } from "../../content/knobel";
import { dreier, type Dreier, laengenVon } from "../../content/knobel/form-saege";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { Stufen, useFeldwahl, Zeichnung } from "./ZahlenPult";
import "./saege.css";

/** drei Stäbe über der Grundlinie: zu = 0 (offen) bis 1 (zusammengeklappt), mass = px je cm */
function Klappe({ d, x, y, mass, zu }: { d: Dreier; x: number; y: number; mass: number; zu: number }) {
  const [a, b, c] = d.seiten, lang = c * mass, links = x - lang / 2, rechts = x + lang / 2, hub = d.geht ? 0 : 7 * zu, o = y - hub;
  // Winkel an den Enden des längsten Stücks; was nicht reicht, legt sich flach darüber, so sieht man die Lücke
  const w1 = d.geht ? Math.acos((b * b + c * c - a * a) / (2 * b * c)) : 0, w2 = d.geht ? Math.acos((a * a + c * c - b * b) / (2 * a * c)) : 0, offen = 1.5, l = offen + (w1 - offen) * zu, r = offen + (w2 - offen) * zu;
  const p = [links + Math.cos(l) * b * mass, o - Math.sin(l) * b * mass], q = [rechts - Math.cos(r) * a * mass, o - Math.sin(r) * a * mass], da = zu > 0.98 && d.geht;
  return (
    <g className={"klappe" + (d.geht ? " geht" : " platt") + (zu > 0.98 ? " fertig" : "")}>
      {da && <path className="flaeche" d={`M${links} ${y}L${p[0]} ${p[1]}L${rechts} ${y}Z`} />}
      <path className="stab" d={`M${links} ${y}H${rechts}`} /><path className="stab" d={`M${links} ${o}L${p[0]} ${p[1]}`} /><path className="stab" d={`M${rechts} ${o}L${q[0]} ${q[1]}`} />
      {[links, rechts].map((k) => <circle key={k} cx={k} cy={y} r={2.6} />)}
    </g>
  );
}

export default function SaegeAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), lage = useLage(), wahl = useFeldwahl(brett, stand, onStand), laenge = brett.vorrat!.summe, stuecke = laengenVon(stand), rest = laenge - stuecke.reduce((a, b) => a + b, 0), zeigt = !!onStand || !!imSpiel, n = stuecke.length;
  const geprueft = t === null ? lage.geprueft : stand, alt = t === null && lage.alt, alle = geprueft ? dreier(laengenVon(geprueft)) : [], zellen = n === 4 ? 4 : 10, dran = t === null ? alle.length : (t / 0.97) * alle.length, zahl = alle.filter((d, i) => d.geht && dran >= i + 1).length;
  return (
    <div className="knb knb-mitpult knb-saege" style={{ "--stuecke": n } as React.CSSProperties}>
      <Zeichnung lesen={74} start={{ b: 366, h: 60 }} klasse="knb-stangenbild" name={`Stange, ${laenge} cm lang, zersägt in ${stuecke.join(", ")}. Übrig: ${rest} cm`}>
        {({ b, h }) => {
          const mass = (b - 8) / laenge, dick = Math.min(30, h * 0.42), y = h - dick - 11, schrift = Math.min(24, Math.max(15, h * 0.28));
          let ab = 0;
          return (
            <>
              {stuecke.map((s, i) => { const x = 4 + ab * mass, w = s * mass; ab += s; return <g key={i} className={`stueck${i % 2 ? " zwei" : ""}${onStand && wahl.aktiv === i && brett.felder[i].fest === undefined ? " aktiv" : ""}`}><rect x={x + 1.2} y={y} width={w - 2.4} height={dick} rx={Math.min(5, w / 4)} /><path d={`M${x + 6} ${y + dick * 0.36}H${x + Math.max(6, w - 7)}`} /><text x={x + w / 2} y={y - 6} fontSize={Math.min(schrift, s > 9 ? w * 0.85 : w * 1.05)} textAnchor="middle">{s}</text></g>; })}
              {rest > 0 && <g className="rest"><rect x={4 + ab * mass + 1.2} y={y + 1} width={rest * mass - 2.4} height={dick - 2} rx={4} /></g>}
              <path className="skala" d={Array.from({ length: laenge + 1 }, (_, i) => `M${4 + i * mass} ${h - 8}v${i % 5 ? 3 : 7}`).join("")} />
            </>
          );
        }}
      </Zeichnung>
      <p className={"knb-saegerest" + (rest ? "" : " fertig")}>{rest ? <>Noch übrig: <b>{rest} cm</b></> : "Die ganze Stange ist zersägt."}</p>
      <div className="knb-stuecke6">
        {brett.felder.map((f, i) => (
          <div key={i} className={"knb-stueck6" + (f.fest !== undefined ? " fest" : "")} role="group" aria-label={`${f.titel}: ${stuecke[i]} cm`}>
            {f.fest !== undefined ? <><b>{f.fest}</b><small>cm</small><Lock aria-hidden="true" /></> : <Stufen name={f.titel ?? f.name} wahl={wahl} feld={i} zeigt={zeigt} aus={!onStand}><span className="wert"><b>{stuecke[i]}</b><small>cm</small></span></Stufen>}
          </div>
        ))}
      </div>
      <Zeichnung lesen={zellen > 4 ? 190 : 120} start={{ b: 366, h: zellen > 4 ? 170 : 100 }} klasse={"knb-dreiecke" + (alt ? " alt" : "")} name={!alle.length ? "Noch keine Dreiecke, erst nach Prüfen" : `${zahl} Dreiecke: ${alle.filter((d) => d.geht).map((d) => d.seiten.join(", ")).join("; ") || "keine"}`}>
        {({ b, h: hoch }) => {
          const spalten = zellen > 4 ? 5 : 4, reihen = zellen / spalten, fuss = 20, zb = b / spalten, h = Math.min(hoch, fuss + reihen * zb * 1.05), zh = (h - fuss) / reihen, schrift = Math.max(12, Math.min(18, zh * 0.2)), laengste = Math.max(1, ...alle.map((d) => d.seiten[2])), mass = Math.min((zb - 14) / laengste, (zh - schrift * 1.5 - 8) / (laengste * 0.8));
          return (
            <>
              {!alle.length && <rect className="zelle leer" x={2} y={2} width={b - 4} height={h - fuss - 4} rx={12} />}
              {alle.length > 0 && Array.from({ length: zellen }, (_, i) => {
                const x = ((i % spalten) + 0.5) * zb, oben = Math.floor(i / spalten) * zh, d = alle[i], zu = Math.min(1, Math.max(0, dran - i));
                return (
                  <g key={i}>
                    <rect className={"zelle" + (d && zu >= 0.98 ? (d.geht ? " geht" : " platt") : "")} x={x - zb / 2 + 2} y={oben + 2} width={zb - 4} height={zh - 4} rx={9} />
                    {d && zu > 0 && <><Klappe d={d} x={x} y={oben + zh - schrift * 1.5 - 3} mass={mass} zu={teil(zu, 0.1, 0.95)} /><text className="seiten" x={x} y={oben + zh - 7} fontSize={schrift} textAnchor="middle">{d.seiten.join(", ")}</text></>}
                  </g>
                );
              })}
              {!alle.length && <text className="leise" x={b / 2} y={(h - fuss) / 2} fontSize={16} textAnchor="middle" dominantBaseline="central">Nach „Prüfen“ siehst du hier die Dreiecke.</text>}
              {alle.length > 0 && <text className="summe" x={b / 2} y={h - 3} fontSize={17} textAnchor="middle">{zahl === 1 ? "1 Dreieck" : `${zahl} Dreiecke`}</text>}
            </>
          );
        }}
      </Zeichnung>
    </div>
  );
}
