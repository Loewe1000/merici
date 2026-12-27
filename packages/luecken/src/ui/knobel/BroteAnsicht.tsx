// Form „brote“ des Zahlenbretts: je Sorte eine Zeile mit geschnittenen Broten, − und +. Nach „Prüfen“ wandern die Stücke gerecht auf den Teller für
// ein Kind, was nicht aufgeht, bleibt rot umrandet liegen.
import type { ZahlenBrett } from "../../content/knobel";
import { sortenName, stuecke, verteile, type Verteilt } from "../../content/knobel/form-brote";
import { SvgTerm, Term } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { Stufen, useFeldwahl, Zeichnung } from "./ZahlenPult";
import "./brote.css";

/** ein Brot von oben mit Schnitten; weg = so viele Stücke sind verteilt, rest = so viele bleiben (am Ende) liegen */
function Laib({ x, y, b, h, n, ab = 0, verteilt = 0, weg = 0 }: { x: number; y: number; b: number; h: number; n: number; /** Nummer des ersten Stücks */ ab?: number; /** ab diesem Stück geht es nicht auf */ verteilt?: number; /** 0 bis 1: so weit sind die Stücke schon weg */ weg?: number }) {
  const s = b / n, r = Math.min(b * 0.22, h * 0.42);
  const id = Math.max(0, Math.min(n, verteilt - ab));
  return (
    <g transform={`translate(${x} ${y})`}>
      <g opacity={id === n ? 1 - 0.78 * weg : 1}><rect className="laib" width={b} height={h} rx={r} />{n > 1 && <path className="schnitt" d={Array.from({ length: n - 1 }, (_, i) => `M${(i + 1) * s} 0V${h}`).join("")} strokeWidth={Math.min(2, s * 0.3)} />}</g>
      {weg > 0 && id > 0 && id < n && <rect className="fort" width={id * s} height={h} rx={r} opacity={0.78 * weg} />}
      {weg > 0 && id < n && <rect className={"uebrig" + (h < 14 ? " klein" : "")} x={id * s + 1} y={1} width={(n - id) * s - 2} height={h - 2} rx={Math.min(r, ((n - id) * s) / 3)} opacity={weg} />}
    </g>
  );
}

/** alle Brote einer Sorte in höchstens zwei Reihen, so groß wie möglich */
function Reihe({ s, b, h, weg }: { s: Verteilt; b: number; h: number; weg: number }) {
  const passt = (reihen: number) => { const je = Math.ceil(s.brote / reihen), w = Math.min(h * 1.7, (b - 4 * (je - 1)) / je); return { reihen, je, w, hoch: Math.min((h - 4 * (reihen - 1)) / reihen, w * 0.62) }; };
  const eins = passt(1), zwei = passt(2), g = zwei.w * zwei.hoch > eins.w * eins.hoch ? zwei : eins, oben = (h - g.reihen * g.hoch - (g.reihen - 1) * 4) / 2;
  return <>{Array.from({ length: s.brote }, (_, i) => <Laib key={i} x={(i % g.je) * (g.w + 4)} y={oben + Math.floor(i / g.je) * (g.hoch + 4)} b={g.w} h={g.hoch} n={s.n} ab={i * s.n} verteilt={s.stuecke - s.rest} weg={weg} />)}</>;
}

function Teller({ alle, kinder, t, b, h }: { alle: Verteilt[]; kinder: number; t: number | null; b: number; h: number }) {
  const da = alle.flatMap((s, i) => Array.from({ length: t === null ? 0 : s.jeKind }, () => ({ ...s, i }))), schild = h > 100 ? 17 : 15;
  // ein ganzes Brot so breit, dass alles auf den Teller passt; schmale Stücke bekommen Platz für ihren Bruch
  let brot = Math.min(h * 2.6, b * 0.6);
  const breite = (n: number) => Math.max(brot / n, schild * 1.5), ganz = () => da.reduce((a, s) => a + breite(s.n) + 6, -6);
  while (brot > 20 && ganz() > b - 40) brot *= 0.94;
  let x = (b - ganz()) / 2;
  // unten ein Streifen für die Brüche, darüber der Teller
  const unten = h - schild * 2.5, hoch = Math.min(brot * 0.5, unten * 0.66), y = 3 + (unten * 0.66 - hoch) / 2, ry = unten * 0.38, cy = unten - ry - 1;
  return (
    <>
      <ellipse className="teller" cx={b / 2} cy={cy} rx={Math.min(b / 2 - 2, Math.max(schild * 6.6, ganz() / 2 + 30))} ry={ry} />
      {!da.length && <text className="leise" x={b / 2} y={cy} fontSize={schild} textAnchor="middle" dominantBaseline="central">Für jedes der {kinder} Kinder</text>}
      {da.map((s, k) => {
        const w = brot / s.n, m = x + breite(s.n) / 2, k1 = teil(t!, 0.1 + (0.7 * s.i) / alle.length, 0.3 + (0.7 * s.i) / alle.length);
        x += breite(s.n) + 6;
        return <g key={k} opacity={k1} transform={`translate(0 ${-18 * (1 - k1)})`}><rect className="laib" x={m - w / 2} y={y} width={w} height={hoch} rx={Math.min(5, w * 0.3)} /><SvgTerm text={s.n === 1 ? "1" : `1/${s.n}`} x={m} y={h - schild * 1.25} g={schild} /></g>;
      })}
    </>
  );
}

export default function BroteAnsicht({ brett, stand, onStand, imSpiel, zettel }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), wahl = useFeldwahl(brett, stand, onStand), alle = verteile(brett, stand), { kinder } = brett.brote!, summe = brett.vorrat!.summe;
  const rest = summe - alle.reduce((a, s) => a + s.brote, 0), zeigt = !!onStand || !!imSpiel, aus = !onStand;
  const weg = (i: number) => (t === null ? 0 : teil(t, 0.05 + (0.7 * i) / alle.length, 0.25 + (0.7 * i) / alle.length));
  const fehl = t === null ? -1 : alle.findIndex((s) => s.rest > 0);
  return (
    <div className="knb knb-mitpult knb-brote">
      <div className="knb-brotvorrat" role="img" aria-label={`Noch ${rest} von ${summe} Broten`}>
        <span>{rest ? <>Noch <b>{rest}</b> {rest === 1 ? "Brot" : "Brote"}</> : "Alle Brote geschnitten"}</span>
        <span className="laibe" aria-hidden="true">{Array.from({ length: rest }, (_, i) => <i key={i} />)}</span>
      </div>
      <div className="knb-brotsorten" style={{ "--sorten": alle.length } as React.CSSProperties}>
        {alle.map((s, i) => (
          <div key={s.n} className={"knb-brotsorte" + (s.brote ? "" : " ohne") + (i === fehl && t! > 0.2 ? " fehlt" : "") + (aus ? "" : wahl.aktiv === i ? " aktiv" : "")} role="group" aria-label={sortenName(s.n)}>
            <span className="knb-brotbruch"><Term text={s.n === 1 ? "1" : `1/${s.n}`} /></span>
            <Zeichnung lesen={40} start={{ b: 150, h: 40 }} klasse="knb-brotreihe" name={stuecke(s.n, s.stuecke)}>{({ b, h }) => <Reihe s={s} b={b} h={h} weg={weg(i)} />}</Zeichnung>
            <span className="knb-brotzahl">{s.brote ? stuecke(s.n, s.stuecke) : sortenName(s.n)}</span>
            <Stufen name={sortenName(s.n)} wahl={wahl} feld={i} zeigt={zeigt} aus={aus}><b className="knb-brotwert" key={s.brote}>{s.brote}</b></Stufen>
          </div>
        ))}
      </div>
      <div className="knb-tellerzeile">
        <Zeichnung lesen={96} start={{ b: 340, h: 96 }} klasse="knb-brotteller" name={t === null ? `Leerer Teller für jedes der ${kinder} Kinder` : `Für jedes Kind: ${alle.filter((s) => s.jeKind).map((s) => stuecke(s.n, s.jeKind)).join(", ")}`}>{({ b, h }) => <Teller alle={alle} kinder={kinder} t={t} b={b} h={h} />}</Zeichnung>
        {zettel && <div className="knb-brotzettel" role="group" aria-label={zettel.titel}><span className="knb-notiztitel">{zettel.titel}</span><ol>{[...zettel.zeilen].reverse().slice(0, 2).map((z, i) => <li key={zettel.zeilen.length - i}><Term text={z} /></li>)}</ol></div>}
      </div>
    </div>
  );
}
