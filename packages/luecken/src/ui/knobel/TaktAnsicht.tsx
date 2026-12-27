// Ansicht der Brettart „takt“: Kreis mit Lichtstrahlen, darunter der gesuchte Rhythmus als Band und die Schalter. Nach „Prüfen“ läuft der Punkt eine
// Runde; wo er einen Strahl trifft, blitzt es, und im eigenen Band steht ein Ton.
import { HOEHEN, LAGEN, strahlName, type TaktBrett, type TaktStand, toene } from "../../content/knobel/art-takt";
import { useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import "./takt.css";
import "./ebenenteile.css";

const R = 84, WEIT = 97, SCHRIFT = [92, 76, 61, 42, 0, -42, -61, -76, -92], ort = (schritt: number, r = R): [number, number] => { const w = (schritt * Math.PI) / 12; return [r * Math.cos(w), -r * Math.sin(w)]; };
/** Strahl Nummer i als Strecke */
const strecke = (i: number) => { const h = LAGEN[i % 9] * R; return i < 9 ? { x1: -WEIT, y1: -h, x2: WEIT, y2: -h } : { x1: h, y1: -WEIT, x2: h, y2: WEIT }; };
const Richtung = ({ senkrecht }: { senkrecht: boolean }) => <svg className="richtung" viewBox="-14 -14 28 28" role="img" aria-label={senkrecht ? "senkrecht" : "waagerecht"}><circle r={9} /><path d={senkrecht ? "M4.5-13V13" : "M-13-4.5H13"} /></svg>;

export default function TaktAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<TaktBrett>) {
  const { schlaege, rhythmus, richtungen, hoechstens, fest } = brett, spielt = !!onStand, t = useAblauf(), lage = useLage(), je = 24 / schlaege;
  const da = toene(stand.an), alt = t === null && lage.geprueft?.art === "takt" ? toene((lage.geprueft as TaktStand).an) : null, gezeigt = t === null ? alt : da;
  // passt der Rhythmus, beginnt die Runde dort, wo beide Bänder übereinstimmen
  const deckt = Array.from({ length: 24 }, (_, a) => a).find((a) => gezeigt?.length === rhythmus.length && gezeigt.every((w) => rhythmus.includes(((w - a + 24) % 24) / je))), anfang = deckt ?? (gezeigt?.length ? gezeigt[0] % je : 0), nach = (w: number) => (w - anfang + 24) % 24;
  // der Punkt startet so, dass sein erster Ton auf einem Schlag liegt
  const weg = t === null ? 0 : Math.min(1, t / 0.95) * 24, punkt = ort(anfang + weg), zahl = stand.an.filter(Boolean).length;
  const schalte = (i: number) => { if (i !== fest) onStand?.({ art: "takt", an: stand.an.map((a, j) => (j === i ? 1 - a : a)) }); };
  const LINKS = 72, feld = (366 - LINKS) / schlaege, r = schlaege === 12 ? 8.2 : 5.2, x = (s: number) => LINKS + (s + 0.5) * feld;
  const Band = ({ y, titel, stellen, klasse }: { y: number; titel: string; stellen: number[]; klasse: string }) => (
    <g className={klasse}>
      <text x={0} y={y + 15}>{titel}</text>
      <rect className="band" x={LINKS} y={y} width={366 - LINKS} height={22} rx={4} />
      <path className="takte" d={Array.from({ length: schlaege - 1 }, (_, i) => `M${LINKS + (i + 1) * feld} ${y}v22`).join("")} />
      {stellen.map((s) => <circle key={s} className="ton" cx={x(s)} cy={y + 11} r={r} />)}
    </g>
  );
  return (
    <div className={`knb-takt r${richtungen}`}>
      <div className="kreisfeld"><svg className="kreisbild" viewBox="-136 -114 272 228" role="img" aria-label={`Kreis mit ${zahl} ${zahl === 1 ? "Strahl" : "Strahlen"}.`}>
        <g className="hilfe">{Array.from({ length: 9 * richtungen }, (_, i) => <line key={i} {...strecke(i)} />)}</g>
        <circle className="bahn" r={R} />
        {stand.an.map((a, i) => a > 0 && <g key={i} className="strahl"><line className="schein" {...strecke(i)} /><line className="kern" {...strecke(i)} />{i < 9 ? <text x={WEIT + 4} y={4.5 - SCHRIFT[i]}>{HOEHEN[i]}</text> : <text className="mitte" x={LAGEN[i - 9] * (Math.abs(LAGEN[i - 9]) === 1 ? R + 9 : R)} y={i % 2 ? WEIT + 13 : -WEIT - 5}>{HOEHEN[i - 9]}</text>}</g>)}
        {t !== null && da.filter((w) => nach(w) <= weg).map((w) => { const [a, b] = ort(w), jung = Math.max(0, 1 - (weg - nach(w)) / 1.4); return <g key={w}>{t < 1 && jung > 0 && <circle className="blitz" cx={a} cy={b} r={6 + 13 * (1 - jung)} style={{ opacity: jung }} />}<circle className="treffer" cx={a} cy={b} r={5} /></g>; })}
        <circle className="laeufer" cx={punkt[0]} cy={punkt[1]} r={7.5} />
      </svg></div>
      <svg className="baender" viewBox="0 0 366 52" role="img" aria-label={`Gesuchter Rhythmus: Piepton auf ${rhythmus.map((s) => s + 1).join(", ")} von ${schlaege}.`}>
        <Band y={1} titel="Gesucht" stellen={rhythmus} klasse="ziel" />
        <Band y={29} titel="Dein Punkt" stellen={(gezeigt ?? []).filter((w) => t === null || nach(w) <= weg).map((w) => nach(w) / je)} klasse={"eigen" + (alt ? " alt" : "")} />
      </svg>
      <div className="schalter">
        {Array.from({ length: richtungen }, (_, z) => (
          <div key={z} className="reihe" role="group" aria-label={z ? "senkrechte Strahlen" : "waagerechte Strahlen"}>
            <Richtung senkrecht={z === 1} />
            {HOEHEN.map((h, k) => { const i = z * 9 + k, an = stand.an[i] === 1; return (
              <button key={i} type="button" className={"lampe" + (an ? " an" : "") + (i === fest ? " fest" : "")} aria-pressed={an} disabled={!spielt || i === fest} aria-label={strahlName(i) + (i === fest ? ", fest" : "")} onClick={() => schalte(i)} data-keep-enter>
                <i aria-hidden="true">{i === fest && <svg viewBox="0 0 12 14"><rect x={1} y={6} width={10} height={7} rx={1.4} /><path d="M3 6V4a3 3 0 0 1 6 0v2" /></svg>}</i>{h}
              </button>
            ); })}
          </div>
        ))}
      </div>
      {(spielt || imSpiel) && <p className={"knb-noch zahl" + (spielt ? "" : " aus")}>{zahl} {zahl === 1 ? "Strahl" : "Strahlen"}, höchstens {hoechstens}</p>}
    </div>
  );
}
