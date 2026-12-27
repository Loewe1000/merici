// Ansicht der Brettart „ofen“: oben die drei Kartoffeln mit ihrem Bruchteil, darunter Zeit und Temperatur, unten je Abschnitt ein Schalter. Antippen schaltet,
// Wischen schaltet mehrere. Nach „Prüfen“ laufen die drei Kurven durch, an den Kartoffeln stehen die Temperaturen zu den Prüfzeiten.
import { useRef, type PointerEvent } from "react";
import { Flame } from "lucide-react";
import { fuehrt, grade, MINUTEN, type OfenBrett, type OfenStand, SORTEN, temperaturen, zielGilt } from "../../content/knobel/art-ofen";
import { useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { SvgTerm } from "./Gesetzt";
import { Zeichnung } from "./ZahlenPult";
import "./ofen.css";

const NAMEN = ["klein", "mittel", "groß"], GROESSE = [0.62, 0.82, 1.04];
/** eine Kartoffel, Mitte (0|0), etwa 40 breit */
const Kartoffel = ({ x, y, g }: { x: number; y: number; g: number }) => <g className="kartoffel" transform={`translate(${x} ${y}) scale(${g})`}><path d="M-20 1C-21 -9 -12 -14 -3 -13C6 -15 19 -11 20 0C21 10 12 14 2 13C-8 15 -19 11 -20 1Z" /><path className="auge" d="M-9 -4q2 2 4 0M5 5q2 2 4 0M8 -5q2 2 4 0M-5 7q2 2 4 0" /></g>;

export default function OfenAnsicht({ brett, stand, onStand }: BrettProps<OfenBrett>) {
  const { ofen, kueche, abschnitte: n, ziele } = brett, spielt = !!onStand, t = useAblauf(), { geprueft } = useLage(), an = stand.an, wisch = useRef<{ wert: number; zuletzt: number } | null>(null);
  const zeit = t === null ? 0 : Math.min(n, (t / 0.93) * n), fertig = t !== null && zeit >= n, laeuft = t !== null && !fertig;
  const alt = t === null && geprueft?.art === "ofen" ? (geprueft as OfenStand).an : null, werte = temperaturen(brett, t === null && alt ? alt : an);
  /** Temperatur der Kartoffel k zur Zeit z (in Abschnitten), zwischen den Abschnitten stetig nach demselben Gesetz */
  const beiZeit = (plan: readonly number[], w: number[][], k: number, z: number): number => { const i = Math.min(n - 1, Math.floor(z)), ziel = plan[i] ? ofen : kueche; return ziel + (w[i][k] - ziel) * (1 - 1 / brett.anteile[k]) ** (z - i); };
  const setze = (i: number, wert: number, mit = false) => { if (an[i] !== wert) onStand?.({ art: "ofen", an: an.map((a, j) => (j === i ? wert : a)) } satisfies OfenStand, mit); };
  const wo = (e: PointerEvent): number | null => { const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-abschnitt]"); return el ? Number(el.dataset.abschnitt) : null; };
  const zeigt = t !== null || alt !== null;
  return (
    <div className={`knb knb-mitpult knb-ofen${ziele.length > 1 ? " zwei" : ""}`}>
      <div className="of-karten">
        {SORTEN.map((_, k) => {
          const soll = ziele.filter((z) => z.sorte === k);
          return (
            <div key={k} className={`of-karte s${k}`} role="img" aria-label={`Kartoffel ${NAMEN[k]}, Bruchteil 1 durch ${brett.anteile[k]}.${soll.map((z) => ` Soll nach ${z.nach * MINUTEN} Minuten führen.`).join("")}${fertig ? ziele.map((z) => ` Nach ${z.nach * MINUTEN} Minuten ${grade(werte[z.nach])[k]} Grad.`).join("") : ""}`}>
              <svg viewBox="0 0 112 44" aria-hidden="true"><Kartoffel x={24} y={21} g={GROESSE[k]} /><text className="name" x={49} y={15}>{NAMEN[k]}</text><path className={`kurve s${k}`} d="M50 32H80" /><SvgTerm text={`1/${brett.anteile[k]}`} x={98} y={22} g={16} /></svg>
              <div className={"of-werte" + (alt ? " alt" : "")}>{ziele.map((z) => { const kommt = t !== null && zeit < z.nach, f = fuehrt(werte[z.nach]), vorn = zeigt && !kommt && f?.sorte === k; return <p key={z.nach} className={vorn ? "vorn" : ""}>{!zeigt ? "\u00a0" : <>{ziele.length > 1 && <small>{z.nach * MINUTEN} min</small>}{kommt ? (ziele.find((q) => zeit < q.nach) === z ? `${Math.round(beiZeit(an, werte, k, zeit))} °C` : "\u00a0") : `${grade(werte[z.nach])[k]} °C`}</>}</p>; })}</div>
            </div>
          );
        })}
      </div>
      <Zeichnung lesen={200} start={{ b: 366, h: 170 }} name={`Zeit von 0 bis ${n * MINUTEN} Minuten, Temperatur von ${kueche} bis ${ofen} °C.`}>
        {({ b, h }) => {
          const f = Math.max(1, Math.min(1.7, b / 480, h / 200)), oben = 30 * f, y0 = h - 19 * f, X = (z: number) => 1 + ((b - 2) * z) / n, Y = (w: number) => y0 - 17 * f - ((y0 - oben - 23 * f) * (w - kueche)) / (ofen - kueche), mitte = Math.round((ofen + kueche) / 40) * 20;
          // Prüfzeiten und Ende stehen immer da, sonst jede zweite Zeit, wenn daneben Platz bleibt
          const muss = [n, ...ziele.map((z) => z.nach)], zeigeZeit = (i: number) => muss.includes(i) || ((n < 8 || i % 2 === 0) && !muss.some((m) => Math.abs(m - i) < (n < 8 ? 1 : 2)));
          const kurve = (plan: readonly number[], w: number[][], k: number, bis: number) => { const p: string[] = []; for (let s = 0; s <= Math.ceil(bis * 8); s++) { const z = Math.min(bis, s / 8); p.push(`${s ? "L" : "M"}${X(z).toFixed(1)} ${Y(z >= n ? w[n][k] : beiZeit(plan, w, k, z)).toFixed(1)}`); } return p.join(""); };
          return (
            <g>
              <rect className="feld" x={1} y={oben} width={b - 2} height={y0 - oben} />
              {an.map((a, i) => (a ? <rect key={i} className={"glut" + (laeuft && Math.floor(zeit) === i ? " jetzt" : "")} x={X(i)} y={oben} width={X(1) - X(0)} height={y0 - oben} /> : null))}
              {Array.from({ length: n - 1 }, (_, i) => <path key={i} className="gitter" d={`M${X(i + 1)} ${oben}V${y0}`} />)}
              {[kueche, mitte, ofen].map((w) => <g key={w}><path className="gitter waag" d={`M1 ${Y(w)}H${b - 1}`} /><text className="grad" x={6} y={Y(w) + (w === ofen ? 9 : w === kueche ? 9 : -8) * f} fontSize={12.5 * f}>{w} °C</text></g>)}
              <path className="achse" d={`M1 ${y0}H${b - 1}`} strokeWidth={1.5 * f} />
              {Array.from({ length: n + 1 }, (_, i) => zeigeZeit(i) && <text key={i} className="minute" x={X(i)} y={y0 + 11 * f} fontSize={12.5 * f} style={{ textAnchor: i === 0 ? "start" : i === n ? "end" : "middle" }}>{i * MINUTEN}{i === n ? " min" : ""}</text>)}
              {ziele.map((z) => { const da = t !== null && zeit >= z.nach, gut = da && zielGilt(brett, z, werte[z.nach]), rechts = z.nach === n; return (
                <g key={z.nach} className={"ziel" + (da ? (gut ? " gut" : " schlecht") : "")}>
                  <path d={`M${X(z.nach) - (rechts ? 1 : 0)} ${oben - 3}V${y0}`} strokeWidth={2.6 * f} />
                  <g transform={`translate(${X(z.nach) - (rechts ? 76 * f : 38 * f)} 0) scale(${f})`}><rect x={1} y={1} width={74} height={26} rx={9} /><Kartoffel x={20} y={14} g={GROESSE[z.sorte] * 0.66} />{da ? <path className="haken" d={gut ? "M47 14l5 5l9 -11" : "M48 8l11 11m0 -11l-11 11"} /> : <text x={53} y={14.5} fontSize={12.5}>{NAMEN[z.sorte]}</text>}</g>
                </g>
              ); })}
              {alt && [0, 1, 2].map((k) => <path key={k} className={`kurve alt s${k}`} d={kurve(alt, werte, k, n)} strokeWidth={(k + 1.6) * f} />)}
              {t !== null && zeit > 0 && [0, 1, 2].map((k) => <g key={k}><path className={`kurve s${k}`} d={kurve(an, werte, k, zeit)} strokeWidth={(k + 1.6) * f} /><circle className={`punkt s${k}`} cx={Math.min(b - 6 * f, X(zeit))} cy={Y(zeit >= n ? werte[n][k] : beiZeit(an, werte, k, zeit))} r={(3 + k * 1.3) * f} /></g>)}
            </g>
          );
        }}
      </Zeichnung>
      <div
        className={`of-schalter n${n}`} role="group" aria-label="Ofen je Abschnitt" style={{ "--n": n, "--halb": Math.ceil(n / 2) } as React.CSSProperties}
        onPointerDown={(e) => { const i = spielt && e.button === 0 ? wo(e) : null; if (i === null) return; e.currentTarget.setPointerCapture(e.pointerId); wisch.current = { wert: 1 - an[i], zuletzt: i }; setze(i, 1 - an[i]); }}
        onPointerMove={(e) => { const w = wisch.current, i = w && wo(e); if (!w || i === null || i === w.zuletzt) return; w.zuletzt = i; setze(i, w.wert, true); }}
        onPointerUp={() => { wisch.current = null; }} onPointerCancel={() => { wisch.current = null; }}
      >
        {an.map((a, i) => { const klasse = `of-feld${a ? " an" : ""}${laeuft && Math.floor(zeit) === i ? " jetzt" : ""}`, inhalt = <span><small>{i + 1}</small>{a ? <Flame size={21} strokeWidth={2.2} aria-hidden="true" /> : <i>aus</i>}</span>; return spielt
          ? <button key={i} type="button" className={klasse} data-abschnitt={i} data-keep-enter aria-pressed={!!a} aria-label={`Abschnitt ${i + 1}: Ofen ${a ? "an" : "aus"}`} onClick={(e) => { if (e.detail === 0) setze(i, 1 - a); }}>{inhalt}</button>
          : <div key={i} className={klasse} role="img" aria-label={`Abschnitt ${i + 1}: Ofen ${a ? "an" : "aus"}`}>{inhalt}</div>; })}
      </div>
    </div>
  );
}
