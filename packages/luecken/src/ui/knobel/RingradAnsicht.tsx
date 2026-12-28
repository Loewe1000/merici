// Ansicht der Brettart „ringrad“: Tippen malt ein Innenfeld blau oder weiß. Die Leiste darunter hat ein Lämpchen je Stellung: Wischen oder die Pfeile
// drehen den inneren Ring dorthin. Nach „Prüfen“ dreht er sich einmal herum, und je Stellung geht ein Lämpchen an oder bleibt aus.
import { useState } from "react";
import { hinterRot, type RingradBrett, verraterisch } from "../../content/knobel/art-ringrad";
import { useGleiten } from "./gleiten";
import { Lampenfeld } from "./Lampenfeld";
import { useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZellen } from "./zellenzug";
import "./ringrad.css";
import "./ebenenteile.css";

const B = 366, H = 348, R = 171, MITTE = 131, INNEN = 60, FUSS = 80;
const p = (grad: number, r: number): string => { const a = (grad * Math.PI) / 180; return `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`; };
const stueck = (m: number, w: number, a: number, i: number): string => `M${p(m - w / 2, a)}A${a} ${a} 0 0 1 ${p(m + w / 2, a)}L${p(m + w / 2, i)}A${i} ${i} 0 0 0 ${p(m - w / 2, i)}Z`;

export default function RingradAnsicht({ brett, stand, onStand, stellen, imSpiel }: BrettProps<RingradBrett>) {
  const t = useAblauf(), { ablauf } = useLage(), n = brett.aussen.length, w = 360 / n, spielt = !!onStand, laeuft = t !== null && t < 1, { innen } = stand;
  const [dreh, setDreh] = useState(0), [weg, setWeg] = useState<unknown>(null), gemeldet = stellen?.length && weg !== stellen ? stellen[0][0] : null;
  const ziel = gemeldet !== null ? gemeldet + Math.round((dreh - gemeldet) / n) * n : dreh, [lauf] = useGleiten([ziel], 0.25);
  const jetzt = laeuft ? Math.min(0.96, t) / 0.96 * n : lauf, hier = (((laeuft ? Math.floor(jetzt + 0.5) : ziel) % n) + n) % n, winkel = (laeuft ? Math.floor(jetzt) + Math.max(0, Math.min(1, ((jetzt % 1) - 0.45) / 0.5)) : jetzt) * w;
  const stelle = (k: number) => { setWeg(stellen); setDreh(k); }, schlecht = verraterisch(brett.aussen, innen), blau = [...innen].filter((z) => z === "1").length, rot = [...brett.aussen].filter((z) => z === "1").length;
  const setze = (i: number) => { if (onStand && brett.fest[i] === ".") onStand({ art: "ringrad", innen: innen.slice(0, i) + (innen[i] === "1" ? "0" : "1") + innen.slice(i + 1) }); };
  const { svg, zeiger, feld } = useZellen({
    spalten: n, zeilen: 1, spielt, erstes: brett.fest.indexOf("."), beginn: (i) => { setze(i); return false; },
    wo: (x, y) => { const dx = x - B / 2, dy = y - H / 2, r = Math.hypot(dx, dy); return r < INNEN - 6 || r > MITTE + 2 ? null : ((Math.round(((Math.atan2(dx, -dy) * 180) / Math.PI - winkel) / w) % n) + n) % n; },
  });
  const da = spielt || !!imSpiel || t !== null, geprueft = t !== null && !laeuft;
  return (
    <div className="knb-mitfuss knb-ringrad">
      <div className="knb" style={masse(B / 40, H / 40, da ? FUSS : 0)}>
        <svg ref={svg} {...zeiger} className="knb-svg" viewBox={`0 0 ${B} ${H}`} role="group" aria-label={`Rad mit ${n} Feldern, außen ${rot} rot, innen ${blau} blau. Stellung ${hier + 1} von ${n}.`}>
          <g transform={`translate(${B / 2} ${H / 2})`}>
            {[...brett.aussen].map((z, i) => <path key={i} className={"aussen" + (z === "1" ? " rot" : "")} strokeWidth={1.5} d={stueck(i * w, w, R, MITTE)} role="img" aria-label={`Außenfeld ${i + 1}: ${z === "1" ? "rot" : "weiß"}`} />)}
            <g transform={`rotate(${winkel.toFixed(2)})`}>
              {[...innen].map((z, i) => {
                const zu = brett.fest[i] !== ".", [x, y] = p(i * w, zu ? 105 : 97).split(" ").map(Number), [sx, sy] = p(i * w, 80).split(" ").map(Number);
                return (
                  <g key={i} data-feld={i} className={"innenfeld" + (z === "1" ? " blau" : "") + (zu ? " fest" : "")} {...(spielt && !zu ? feld(i) : { role: "img" })} aria-label={`Innenfeld ${i + 1}: ${z === "1" ? "blau" : "weiß"}${zu ? ", fest" : ""}`}>
                    <path d={stueck(i * w, w, MITTE - 3, INNEN)} strokeWidth={1.5} />
                    <text x={x} y={y} fontSize={19} transform={`rotate(${(-winkel).toFixed(2)} ${x} ${y})`}>{i + 1}</text>
                    {zu && <path className="schloss" strokeWidth={2} transform={`rotate(${(-winkel).toFixed(2)} ${sx} ${sy}) translate(${sx} ${sy - 2})`} d="M-5 -1H5V8H-5ZM-3.2 -1V-4A3.2 3.2 0 0 1 3.2 -4V-1" />}
                  </g>
                );
              })}
            </g>
            {[...brett.aussen].map((z, i) => z === "1" && <path key={i} className="fenster" strokeWidth={3.5} d={stueck(i * w, w, R - 1, INNEN + 2)} />)}
            <text className="zahl" y={-9} fontSize={34}>{blau}</text><text className="wort" y={21} fontSize={15}>{brett.blau === undefined ? "innen blau" : `von ${brett.blau} blau`}</text>
          </g>
        </svg>
      </div>
      {da && (
        <div className="ringleiste">
          <div>
            <button type="button" className="knb-wahl" aria-label="Inneren Ring ein Feld zurückdrehen" disabled={laeuft} onClick={() => stelle(ziel - 1)} data-keep-enter><Pfeil links /></button>
            <Lampenfeld lampen={[...innen].map((_, k) => (schlecht.includes(k) || !blau || blau === n ? { art: "aus", name: `Stellung ${k + 1}${geprueft ? ": Rot verrät etwas" : ""}` } : { art: "gut", zeichen: "haken", name: `Stellung ${k + 1}${geprueft ? ": Rot verrät nichts" : ""}` }))}
              je={n} breite={246} hoehe={40} einheit="var(--rl)" lauf={t === null ? 0 : laeuft ? Math.floor(jetzt + 0.4) : n} lesbar={!laeuft} gewaehlt={hier} onWahl={stelle} name="Stellungen des inneren Rings" />
            <button type="button" className="knb-wahl" aria-label="Inneren Ring ein Feld weiterdrehen" disabled={laeuft} onClick={() => stelle(ziel + 1)} data-keep-enter><Pfeil /></button>
          </div>
          <p>{geprueft || ablauf?.status === "ok" ? `Stellung ${hier + 1}: hinter Rot ${hinterRot(brett.aussen, innen, hier)} von ${rot} blau` : `Stellung ${hier + 1} von ${n}`}</p>
        </div>
      )}
    </div>
  );
}
const Pfeil = ({ links }: { links?: boolean }) => <svg viewBox="0 0 28 28" aria-hidden="true" style={links ? { transform: "scaleX(-1)" } : undefined}><path d="M6 17A8.6 8.6 0 1 1 20.5 18.8M21.6 11.5L21 19.4L13.6 17.2" /></svg>;
