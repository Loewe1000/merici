// Ansicht der Brettart „anschnallen“: Stützen ziehen, die Bahn aus Parabelstücken folgt sofort und schaukelt sich dahinter auf. Unter jeder Stütze steht die
// Steigung, zu steile mit Ausrufezeichen. Nach „Prüfen“ rollt der Wagen bis zur ersten zu steilen Stütze oder bis in den Bahnhof.
import { useId } from "react";
import { bahnHoehe, geaendert, steigungen, type AnschnallenBrett } from "../../content/knobel/art-anschnallen";
import { zahl } from "../../content/knobel/profil";
import { FUSS, MitFuss } from "./EbenenTeile";
import { useGleiten } from "./gleiten";
import { teil, useAblauf, useLage } from "./lage";
import { Schloss, Spalte, useProfil } from "./ProfilTeile";
import { masse, type BrettProps } from "./typen";
import "./anschnallen.css";

const W = 366, S = 19, LINKS = 24, RECHTS = 24, OBEN = 36, MEHR = 2.2, BLATT = 7;

export default function AnschnallenAnsicht({ brett, stand, onStand, stellen }: BrettProps<AnschnallenBrett>) {
  const { hoechstens, steil } = brett, h = stand.hoehen, n = h.length, spielt = !!onStand, t = useAblauf(), { ablauf } = useLage(), kappe = useId();
  const dx = (W - LINKS - RECHTS) / (n - 1), X = (i: number) => LINKS + i * dx, OBERKANTE = OBEN + MEHR * S, BODEN = OBERKANTE + BLATT * S, Y = (y: number) => BODEN - y * S, UNTEN = BODEN + MEHR * S, H = UNTEN + 54;
  const fest = (i: number) => brett.fest.includes(i + 1), neu = geaendert(brett, h);
  const gib = (hoehen: number[], mit?: boolean) => onStand?.({ art: "anschnallen", hoehen }, mit);
  const { svg, griff, wahl, leiste } = useProfil({
    spielt, hoehen: h, fest, von: 0, bis: hoechstens, gib: (hoehen, mit) => gib(hoehen as number[], mit),
    spalte: (x) => Math.max(0, Math.min(n - 1, Math.round((x - LINKS) / dx))), hoehe: (y) => (BODEN - y) / S, name: (i) => `Stütze ${i + 1}`, anfang: "Zieh eine Stütze hoch oder runter.",
  });
  const s = steigungen(h), weich = useGleiten(h, 0.18), sw = steigungen(weich), zuSteil = s.map((x) => Math.abs(x) > steil), erste = zuSteil.indexOf(true);
  // ein Parabelstück ist eine Bézierkurve mit dem Schnittpunkt der Tangenten als Mitte
  const teilBahn = (i: number) => `M${X(i)},${Y(weich[i])}Q${X(i + 0.5)},${Y(weich[i] + sw[i])} ${X(i + 1)},${Y(weich[i + 1])}`;
  const bis = erste < 0 ? n - 1 : erste, faehrt = t !== null, ort = faehrt ? bis * teil(t, 0.04, 0.9) : 0, da = faehrt && t > 0.9, i = Math.min(n - 2, Math.floor(ort));
  const yW = bahnHoehe(weich, sw, ort), steigung = sw[i] + (sw[i + 1] - sw[i]) * (ort - i), winkel = (-Math.atan2(steigung * S, dx / 2) * 180) / Math.PI, gut = ablauf?.status === "ok" && t === 1;
  const zurueck = wahl !== null && neu.includes(wahl) ? () => gib(h.map((y, k) => (k === wahl ? brett.hoehen[k] : y))) : null;
  return (
    <MitFuss
      klasse="knb-anschnallen" spielt={spielt}
      mehr={<div className="as-leiste">{leiste}{wahl !== null && !fest(wahl) && <button type="button" className="as-zurueck" data-keep-enter disabled={!zurueck} aria-label={`Stütze ${wahl + 1} auf die alte Höhe`} onClick={() => zurueck?.()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5L4 9L8 13M4.6 9H14a5 5 0 0 1 0 10H9" /></svg></button>}</div>}
      feld={
        <div className="knb" style={masse(W / 40, H / 40, FUSS)}>
          <svg ref={svg} {...griff} className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Bahn über ${n} Stützen im Abstand 2. ${h.map((y, k) => `Stütze ${k + 1}: Höhe ${y}, Steigung ${zahl(s[k])}`).join("; ")}.`}>
            <rect className="himmel" x={1} y={1} width={W - 2} height={H - 2} rx={14} />
            <path className="gras" d={`M1,${BODEN}H${W - 1}V${UNTEN}H1Z`} />
            <clipPath id={kappe}><rect x={2} y={2} width={W - 4} height={UNTEN - 2} rx={13} /></clipPath>
            <g className="linien">{Array.from({ length: hoechstens + 1 }, (_, y) => <path key={y} d={`M10,${Y(y)}H${W - 10}`} />)}</g>
            {wahl !== null && <Spalte x={X(wahl)} breite={dx} blatt={W} y={OBEN - 4} hoch={H - OBEN - 2} />}
            {neu.map((k) => <path key={`alt${k}`} className="alt" d={`M${X(k) - 9},${Y(brett.hoehen[k])}h18`} />)}
            {h.map((_, k) => <path key={k} className={"stuetze" + (fest(k) ? " fest" : "")} d={`M${X(k)},${BODEN}V${Y(weich[k])}M${X(k) - 7},${BODEN}h14`} />)}
            <g clipPath={`url(#${kappe})`}>
              {h.slice(1).map((_, k) => <path key={k} className={"bahn" + (zuSteil[k] || zuSteil[k + 1] ? " steil" : "")} d={teilBahn(k)} />)}
              {h.slice(1).map((_, k) => <path key={k} className="schwellen" d={teilBahn(k)} />)}
              {s.map((x, k) => { const w = Math.atan2(x * S, dx / 2), r = 15; return zuSteil[k] && <path key={k} className="tangente" d={`M${X(k) - r * Math.cos(w)},${Y(h[k]) + r * Math.sin(w)}L${X(k) + r * Math.cos(w)},${Y(h[k]) - r * Math.sin(w)}`} />; })}
            </g>
            <text className="kopfzeile frei" x={14} y={18}>geänderte Stützen: {neu.length}</text>
            {h.map((_, k) => <g key={k} className={"kopf" + (fest(k) ? " fest" : "") + (neu.includes(k) ? " neu" : "") + (wahl === k ? " gewaehlt" : "")}>{neu.includes(k) ? <rect x={X(k) - 7.6} y={Y(weich[k]) - 7.6} width={15.2} height={15.2} rx={2.4} transform={`rotate(45 ${X(k)} ${Y(weich[k])})`} /> : <circle cx={X(k)} cy={Y(weich[k])} r={8.4} />}{fest(k) && <Schloss x={X(k)} y={Y(weich[k]) - 0.6} />}</g>)}
            {/* Ziel: waagerecht ankommen */}
            <g className="fahne" transform={`translate(${X(n - 1)} ${Y(weich[n - 1])})`}><path className="mast" d="M10,2V-30" /><path className="tuch" d="M10,-30h-17l4,5.5l-4,5.5h17z" /></g>
            <g className={"wagen" + (da && erste >= 0 ? " halt" : "")} transform={`translate(${X(ort)} ${Math.max(OBEN, Math.min(UNTEN, Y(yW)))}) rotate(${winkel}) translate(0 ${-8 * Math.max(0, 1 - ort * 3)})`}><path className="kasten" d="M-13,-7V-17q0,-4 4,-4H7q6,0 7,7V-7Z" /><path className="fenster" d="M-8,-17h6v5h-6zM1,-17h6q2,1 3,5H1z" /><circle cx={-7} cy={-6} r={3.6} /><circle cx={7} cy={-6} r={3.6} /></g>
            {da && erste >= 0 && <g className="stopp" transform={`translate(${X(erste)} ${Math.max(OBEN + 10, Math.min(UNTEN - 30, Y(h[erste]) - 40))})`}><circle r={11} /><path d="M0,-5.5V1.5M0,5.2V5.4" /></g>}
            {gut && <path className="ankunft" d={`M${X(n - 1) - 24},${Y(h[n - 1]) + 13}h34`} />}
            <text className="kopfzeile" x={14} y={UNTEN + 12}>Steigung</text>
            {/* Abstand zweier Stützen: Ihre Steigungen ergeben zusammen den Höhenunterschied */}
            <path className="mass" d={`M${X(n - 2) + 1},${UNTEN + 12}H${X(n - 1) - 1}m-5,-3.5l5,3.5l-5,3.5M${X(n - 2) + 6},${UNTEN + 8.5}l-5,3.5l5,3.5`} /><rect className="massfeld" x={X(n - 1.5) - 7} y={UNTEN + 4} width={14} height={16} /><text className="kopfzeile zahl mitte" x={X(n - 1.5)} y={UNTEN + 12}>2</text>
            {s.map((x, k) => <g key={k} className={"steigung" + (zuSteil[k] ? " steil" : k === n - 1 && x !== 0 ? " schief" : "") + (stellen?.[0]?.[0] === k ? " gemeint" : "")}><rect x={X(k) - Math.min(18.5, dx / 2 - 1)} y={UNTEN + 22} width={Math.min(37, dx - 2)} height={25} rx={7} /><text x={X(k)} y={UNTEN + 35}>{zahl(x)}{zuSteil[k] ? "!" : ""}</text></g>)}
          </svg>
        </div>
      }
    />
  );
}
