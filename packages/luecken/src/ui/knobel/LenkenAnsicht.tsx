// Ansicht der Brettart „lenken“: links die Parabel im Achsenkreuz, rechts Term, Münzen und die vier Knöpfe. Nach jedem Knopf gleitet der Scheitel auf seinem
// Bogen weiter, seine Orte bleiben als Punkte stehen. Ein verbotener Zug zuckt nur. Nach „Prüfen“ läuft die ganze Fahrt noch einmal ab.
import { useId, useState, type CSSProperties } from "react";
import { type Knopf, KNOEPFE, lenkEinwand, lenkWeg, muenzenZug, nachKnopf, ortText, parabelTerm, scheitel, type LenkenBrett, type LenkenStand } from "../../content/knobel/art-lenken";
import { FUSS, MitFuss, useHinweis, useZug } from "./EbenenTeile";
import { Term } from "./Gesetzt";
import { useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./lenken.css";

const S = 26.6, RAND = 0.46, BREIT = (8 + 2 * RAND) * S, HOCH = (12 + 2 * RAND) * S, X = (x: number) => (x + 4 + RAND) * S, Y = (y: number) => (6 + RAND - y) * S;
const SCHRIFT: Record<Knopf, string> = { "<": "b − 2", ">": "b + 2", "-": "c − 1", "+": "c + 1" }, SAGT: Record<Knopf, string> = { "<": "b um 2 kleiner", ">": "b um 2 größer", "-": "c um 1 kleiner", "+": "c um 1 größer" };
/** Parabel y = a · x² + bx + c über das ganze Feld als eine Bézierkurve */
const kurve = (b: number, c: number, a = 1) => { const f = (x: number) => a * x * x + b * x + c, l = -4 - RAND, r = 4 + RAND, m = (l + r) / 2, s = f(l) + ((2 * a * l + b) * (r - l)) / 2; return `M${X(l)},${Y(f(l))}Q${X(m)},${Y(s)} ${X(r)},${Y(f(r))}`; };
const em = (px: number) => `calc(var(--u) * ${px / 40})`;

export default function LenkenAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<LenkenBrett>) {
  const { zuege } = stand, spielt = !!onStand, kappe = useId(), weg = lenkWeg(brett, zuege) ?? [brett.start], n = zuege.length, noch = brett.zuege - n;
  const [hinweis, sag] = useHinweis(zuege), t = useAblauf(), { ablauf } = useLage(), gut = ablauf?.status === "ok" && t !== null, film = t !== null && t < 1 && n > 0;
  // Zugbewegung von der vorigen Lage aus, auch beim Zurücknehmen
  const [paar, setPaar] = useState({ von: zuege, nach: zuege });
  if (paar.nach !== zuege) setPaar({ von: paar.nach, nach: zuege });
  const zugZeit = useZug(zuege, 0.3, spielt), [zuck, setZuck] = useState<{ k: Knopf; n: number } | null>(null), zuckt = useZug(`z${zuck?.n ?? 0}`, 0.32, spielt);
  const druecke = (k: Knopf) => {
    if (!spielt) return;
    if (noch <= 0) { sag(`Alle ${brett.zuege} Züge sind verbraucht. „Zurück“ nimmt den letzten weg.`); return; }
    const nein = lenkEinwand(brett, nachKnopf(weg.at(-1)!, k));
    if (nein) { sag(nein); setZuck({ k, n: (zuck?.n ?? 0) + 1 }); } else onStand?.({ art: "lenken", zuege: zuege + k } satisfies LenkenStand);
  };
  useTasten(spielt, (taste) => { const k = ({ ArrowLeft: "<", ArrowRight: ">", ArrowDown: "-", ArrowUp: "+" } as Record<string, Knopf>)[taste]; if (k) druecke(k); return !!k; });

  const zwischen = (a: readonly number[], b: readonly number[], u: number) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  let lage: number[] = weg.at(-1)!, bis = n;
  if (film) { const s = Math.min(n - 1, Math.floor(t * n)), u = t * n - s; lage = zwischen(weg[s], weg[s + 1], u * u * (3 - 2 * u)); bis = s; }
  else if (zugZeit < 1) lage = zwischen(lenkWeg(brett, paar.von)?.at(-1) ?? brett.start, lage, zugZeit * (2 - zugZeit));
  else if (zuck && zuckt < 1) lage = zwischen(lage, nachKnopf(lage, zuck.k), Math.sin(zuckt * Math.PI) * 0.22);
  const [sx, sy] = scheitel(lage), wann = muenzenZug(brett, weg), hat = (i: number) => wann[i] >= 0 && wann[i] <= bis && !(zugZeit < 0.85 && !film && wann[i] === n && n > 0);
  const da = gut && t === 1, term = parabelTerm(weg[film ? bis : n]), ende = weg.at(-1)!;
  return (
    <MitFuss
      klasse="knb-lenkfeld" spielt={spielt} hinweis={hinweis} noch={noch} von={brett.zuege} wort={["Zug", "Züge"]}
      feld={
        <div className="knb" style={masse(366 / 40, HOCH / 40, FUSS)}>
          <div className="lk-ganz">
            <svg className="knb-svg" viewBox={`0 0 ${BREIT} ${HOCH}`} style={{ width: em(BREIT), height: em(HOCH) }} role="img" aria-label={`Parabel f(x) = ${term}, Scheitel ${ortText(scheitel(weg[film ? bis : n]))}. ${brett.muenzen.map((m, i) => `Münze ${ortText(m)}${hat(i) ? " eingesammelt" : ""}`).join(", ")}.${brett.dornen ? ` Dornen ${brett.dornen.map(ortText).join(", ")}.` : ""}`}>
              <rect className="grund" x={1} y={1} width={BREIT - 2} height={HOCH - 2} rx={12} />
              <clipPath id={kappe}><rect x={2} y={2} width={BREIT - 4} height={HOCH - 4} rx={11} /></clipPath>
              <g className="gitter">{Array.from({ length: 9 }, (_, i) => <path key={`x${i}`} d={`M${X(i - 4)},${Y(-6)}V${Y(6)}`} />)}{Array.from({ length: 13 }, (_, i) => <path key={`y${i}`} d={`M${X(-4)},${Y(i - 6)}H${X(4)}`} />)}</g>
              <path className="achsen" d={`M${X(-4.3)},${Y(0)}H${X(4.36)}M${X(4.12)},${Y(0.18)}L${X(4.36)},${Y(0)}L${X(4.12)},${Y(-0.18)}M${X(0)},${Y(-6.3)}V${Y(6.36)}M${X(-0.18)},${Y(6.12)}L${X(0)},${Y(6.36)}L${X(0.18)},${Y(6.12)}`} />
              <g className="zahlen" aria-hidden="true">{[-4, -2, 2, 4].map((x) => <text key={`x${x}`} x={X(x)} y={Y(0) + 11}>{String(x).replace("-", "−")}</text>)}{[-6, -4, -2, 2, 4, 6].map((y) => <text key={`y${y}`} x={X(0) - 10} y={Y(y)}>{String(y).replace("-", "−")}</text>)}</g>
              <g clipPath={`url(#${kappe})`}>
                {da && <path className="bogen" d={kurve(0, ende[1], -1)} />}
                <path className={"parabel" + (da ? " da" : "")} d={kurve(lage[0], lage[1])} />
              </g>
              {weg.slice(0, bis + 1).map((l, i) => { const p = scheitel(l), q = i && l[0] !== weg[i - 1][0] ? scheitel(zwischen(weg[i - 1], l, 0.5)) : null; return <g key={i} className="spur">{q && <circle cx={X(q[0])} cy={Y(q[1])} r={1.5} />}<circle cx={X(p[0])} cy={Y(p[1])} r={2.7} /></g>; })}
              {brett.dornen?.map((d) => <path key={ortText(d)} className="dorn" transform={`translate(${X(d[0])} ${Y(d[1])})`} d={STERN} />)}
              {brett.muenzen.map((m, i) => <g key={ortText(m)} transform={`translate(${X(m[0])} ${Y(m[1])})`}><Muenze weg={hat(i)} /></g>)}
              <g className={"rad" + (da ? " da" : "")} transform={`translate(${X(sx)} ${Y(sy)}) rotate(${-lage[0] * 30})`}><circle r={9.5} /><path d="M0,0V9M0,0L-8,-4.6M0,0L8,-4.6" /><circle className="nabe" r={2.6} /></g>
            </svg>
            <div className="lk-seite" style={{ width: em(366 - BREIT - 8), "--k": em(1) } as CSSProperties}>
              <p className="lk-term"><Term text="f(x) =" /><Term text={term} /></p>
              <p className="lk-kasse" aria-hidden="true">{brett.muenzen.map((m, i) => <svg key={ortText(m)} viewBox="-12 -12 24 24"><Muenze weg={i >= brett.muenzen.filter((_, j) => hat(j)).length} kasse /></svg>)}</p>
              {(spielt || imSpiel) && <div className={"lk-knoepfe" + (spielt ? "" : " aus")}>{KNOEPFE.map((k) => <button key={k} type="button" className="knb-karte lk-knopf" data-keep-enter aria-label={SAGT[k]} onClick={() => druecke(k)}><Term text={SCHRIFT[k]} /></button>)}</div>}
            </div>
          </div>
        </div>
      }
    />
  );
}

/** Stachel mit acht Zacken */
const STERN = Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 4.6 : 11.5, w = (i * Math.PI) / 8; return `${i ? "L" : "M"}${(r * Math.sin(w)).toFixed(1)},${(-r * Math.cos(w)).toFixed(1)}`; }).join("") + "Z";
/** Münze; weg = schon eingesammelt (auf dem Feld) bzw. noch nicht da (in der Kasse) */
const Muenze = ({ weg, kasse }: { weg: boolean; kasse?: boolean }) => <g className={"muenze" + (weg ? " weg" : "")}><circle r={10} />{!weg && <circle className="innen" r={6.6} />}{!weg && <path d="M0,-3.6V3.6" />}{weg && !kasse && <path className="haken" d="M-4,0L-1.2,3L4.4,-3.4" />}</g>;
