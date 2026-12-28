// Ansicht der Brettart „busring“: Farbe wählen, Platz auf dem Uhrring antippen. Mit zweiter Haltestelle liegt innen der Ring der Schule, die Busse
// erscheinen dort gleich verschoben. Nach „Prüfen“ läuft ein Zeiger einmal um, jeder Bogen bekommt die Farbe des nächsten Busses, der Balken wächst.
import { useState } from "react";
import { anteilText, type BusringBrett, type Linie, linieName, minute, naechster, schulplan, wartezeit, zahlVon } from "../../content/knobel/art-busring";
import { SvgTerm } from "./Gesetzt";
import { useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZellen } from "./zellenzug";
import "./busring.css";
import "./ebenenteile.css";

const B = 366, H = 338, R = 137, RI = 78, FUSS = 60;
const ort = (i: number, r: number): [number, number] => { const a = (i * Math.PI) / 6; return [Math.sin(a) * r, -Math.cos(a) * r]; };
const bogen = (von: number, bis: number, r: number): string => { const [a, b] = [ort(von, r), ort(bis, r)]; return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}A${r} ${r} 0 ${bis - von > 6 ? 1 : 0} 1 ${b[0].toFixed(1)} ${b[1].toFixed(1)}`; };

/** Rot ist rund, Blau eckig: man sieht die Linie auch ohne Farbe */
function Bus({ l, r, text, x = 0, y = 0 }: { l: string; r: number; text?: string; x?: number; y?: number }) {
  return <g className={`bus ${l}`} transform={`translate(${x} ${y})`}>{l === "r" ? <circle r={r} strokeWidth={2} /> : <rect x={-r * 0.92} y={-r * 0.92} width={r * 1.84} height={r * 1.84} rx={r * 0.26} strokeWidth={2} />}{text && <text fontSize={r > 18 ? 18 : 13.5}>{text}</text>}</g>;
}
/** Ring einer Haltestelle: Bögen, bis zum Zeiger gefärbt; weit = Plätze, die der Zeiger schon gelaufen ist */
function Bogen({ plan, r, weit, breit }: { plan: string; r: number; weit: number; breit: number }) {
  const farben = naechster(plan);
  return <>
    <circle className="gleis" r={r} strokeWidth={breit} />
    {[...farben].map((_, i) => { const k = (i + 1) % 12, da = Math.min(1, weit - i); return da > 0 && farben[k] !== "." && <path key={i} className={`bogen ${farben[k]}`} strokeWidth={farben[k] === "r" ? breit : breit * 0.72} d={bogen(i, i + da, r)} />; })}
  </>;
}
/** Anteilsbalken der gesuchten Farbe mit Marke beim verlangten Anteil */
function Balken({ plan, l, soll, weit, y, breite, gross }: { plan: string; l: Linie; soll: [number, number]; weit: number; y: number; breite: number; gross: boolean }) {
  const farben = naechster(plan), teil = (f: string) => [...farben].reduce((s, _, i) => s + (farben[(i + 1) % 12] === f ? Math.max(0, Math.min(1, weit - i)) : 0), 0) / 12, h = gross ? 18 : 11, m = -breite / 2 + (breite * soll[0]) / soll[1], w = teil(l) * breite;
  return (
    <g className="balken" transform={`translate(0 ${y})`}>
      <rect className="hinten" x={-breite / 2} width={breite} height={h} rx={3} strokeWidth={1.5} />
      {w > 0 && <rect className={`vorn ${l}`} x={-breite / 2} width={w} height={h} rx={Math.min(3, w / 2)} />}
      <path className="marke" strokeWidth={2.5} d={`M${m} ${-4}V${h + 4}`} />
    </g>
  );
}

export default function BusringAnsicht({ brett, stand, onStand, imSpiel, stellen }: BrettProps<BusringBrett>) {
  const { je, fest, fahrt, anteil } = brett, { plan } = stand, t = useAblauf(), spielt = !!onStand, nurBlau = zahlVon(fest, "r") === je, [farbe, setFarbe] = useState<Linie>(nurBlau ? "b" : "r");
  const weit = t === null ? 0 : Math.min(1, t / 0.94) * 12, fertig = t === 1, dort = fahrt && schulplan(plan, fahrt), da = spielt || !!imSpiel || t !== null, soll = `${anteil[0]}/${anteil[1]}`;
  const setze = (i: number) => {
    if (fest[i] !== "." || !onStand) return false;
    // ist die gewählte Farbe aufgebraucht, aber der Platz frei, geschieht nichts: der Knopf zeigt „3 von 3“
    if (plan[i] !== farbe && zahlVon(plan, farbe) >= je) return false;
    onStand({ art: "busring", plan: plan.slice(0, i) + (plan[i] === farbe ? "." : farbe) + plan.slice(i + 1) });
    return false;
  };
  const { svg, zeiger, feld } = useZellen({ spalten: 12, zeilen: 1, spielt, beginn: setze, wo: (x, y) => { const dx = x - B / 2, dy = y - H / 2, r = Math.hypot(dx, dy); return r < R - 36 || r > R + 40 ? null : ((Math.round((Math.atan2(dx, -dy) * 6) / Math.PI) % 12) + 12) % 12; } });
  const sagt = (i: number) => `Minute ${minute(i)}: ${plan[i] === "." ? (fest[i] === "x" ? "gesperrt" : "frei") : linieName(plan[i] as Linie)}${"rb".includes(fest[i]) ? ", fest" : ""}`;
  return (
    <div className="knb-mitfuss knb-busring">
      <div className="knb" style={masse(B / 40, H / 40, da ? FUSS : 0)}>
        <svg ref={svg} className="knb-svg" viewBox={`0 0 ${B} ${H}`} role="group" aria-label={`Fahrplan einer Stunde${fahrt ? ", außen am Markt, innen an der Schule" : ""}`} {...zeiger}>
          <g transform={`translate(${B / 2} ${H / 2})`}>
            <Bogen plan={plan} r={R} weit={weit} breit={11} />
            {dort && <Bogen plan={dort} r={RI} weit={weit} breit={9} />}
            {t !== null && !fertig && <g className="zeiger" transform={`rotate(${weit * 30})`}><path d="M0 -112L-8 -98H8Z" />{dort && <path d="M0 -92L-7 -98H7Z" />}</g>}
            {[...plan].map((z, i) => {
              const [x, y] = ort(i, R), zu = fest[i] !== ".";
              return (
                <g key={i} {...(zu ? { role: "img" } : feld(i))} className={"halt" + (zu ? " fest" : "")} aria-label={sagt(i)}>
                  {z === "." ? <g transform={`translate(${x} ${y})`}><circle className="platz" r={22} strokeWidth={1.8} />{fest[i] === "x" ? <path className="kreuz" strokeWidth={3} d="M-9 -9L9 9M9 -9L-9 9" /> : <text fontSize={18}>{minute(i)}</text>}</g> : <Bus l={z} r={22} x={x} y={y} text={minute(i)} />}
                  {"rb".includes(fest[i]) && <g className="schloss" transform={`translate(${x * 1.16} ${y * 1.16})`}><circle r={9.5} strokeWidth={1.4} /><path strokeWidth={1.8} d="M-4 -1.2H4V4.8H-4ZM-2.6 -1.2V-3.4A2.6 2.6 0 0 1 2.6 -3.4V-1.2" /></g>}
                </g>
              );
            })}
            {dort && [...dort].map((z, i) => {
              const [x, y] = ort(i, RI);
              return z === "." ? <circle key={i} className="tupfen" cx={x} cy={y} r={4} strokeWidth={1.5} /> : <g key={i} role="img" aria-label={`Schule, Minute ${minute(i)}: ${z === "2" ? "zwei Busse zugleich" : linieName(z as Linie)}`}>{z === "2" ? <g className="doppelt"><Bus l="r" r={11} x={x - 8} y={y} /><Bus l="b" r={11} x={x + 8} y={y} /><circle cx={x} cy={y} r={21} strokeWidth={2.5} strokeDasharray="5 4" /></g> : <Bus l={z} r={14.5} x={x} y={y} text={minute(i)} />}</g>;
            })}
            {dort ? (
              <g className="mitte">
                <text className={stellen?.[0]?.[0] === 0 ? "gemeint" : ""} y={-42} fontSize={13.5}>außen Markt</text><Balken plan={plan} l="r" soll={anteil} weit={weit} y={-26} breite={100} gross={false} />
                <text className={stellen?.[0]?.[0] === 1 ? "gemeint" : ""} y={9} fontSize={13.5}>innen Schule</text><Balken plan={dort} l="b" soll={anteil} weit={dort.includes("2") ? 0 : weit} y={24} breite={100} gross={false} />
              </g>
            ) : (
              <g className="mitte">
                <text y={brett.warten === undefined ? -44 : -62} fontSize={17}>Rot kommt zuerst</text>
                <g transform={`translate(0 ${brett.warten === undefined ? -14 : -34})`}><Balken plan={plan} l="r" soll={anteil} weit={weit} y={0} breite={160} gross /><SvgTerm text={soll} x={-80 + (160 * anteil[0]) / anteil[1]} y={43} g={15} klasse="soll" />{fertig && <SvgTerm text={anteilText(plan, "r")} x={-80 + (160 * anteil[0]) / anteil[1] < 25 ? 60 : -50} y={43} g={17} klasse="ist" />}</g>
                {brett.warten !== undefined && <><text y={45} fontSize={16}>{fertig ? `Wartezeit ${wartezeit(plan).toFixed(2).replace(/0$/, "").replace(".", ",")} min` : "Mittlere Wartezeit"}</text><text className="klein" y={67} fontSize={15}>höchstens {String(brett.warten).replace(".", ",")} min</text></>}
              </g>
            )}
          </g>
        </svg>
      </div>
      {da && <div className={"knb-ebenenfuss" + (spielt ? "" : " aus")}>{(nurBlau ? ["b"] as const : ["r", "b"] as const).map((l) => (
        <button key={l} type="button" className={"knb-wahl" + (farbe === l ? " an" : "")} aria-pressed={farbe === l} onClick={() => setFarbe(l)} data-keep-enter><svg viewBox="-13 -13 26 26" aria-hidden="true"><Bus l={l} r={11} /></svg>{linieName(l)}: {zahlVon(plan, l)} von {je}</button>
      ))}</div>}
    </div>
  );
}
