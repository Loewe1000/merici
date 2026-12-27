// Ansicht der Brettart „balance“: Punkte antippen, je drei werden ein Pappdreieck über der Fingerspitze. Nach „Prüfen“ hebt der Finger ein Dreieck nach
// dem anderen an: Es wippt sich aus und bleibt waagerecht oder kippt zur schweren Seite und rutscht ein Stück ab. Blick von oben.
import { useId } from "react";
import type { Punkt } from "../../content/knobel";
import { gleicherPunkt } from "../../content/knobel";
import { balanceName, dreieckName, kippt, waehlePunkt, type BalanceBrett } from "../../content/knobel/art-balance";
import { alsPunkte, Ebene, Gitter } from "./Ebene";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import "./balance.css";

export default function BalanceAnsicht({ brett, stand, onStand }: BrettProps<BalanceBrett>) {
  const t = useAblauf(), id = useId().replace(/[^\w-]/g, ""), spielt = !!onStand, flaeche = { xMin: 0, xMax: brett.xMax, yMin: 0, yMax: brett.yMax, rand: 0.5 }, { gruppen } = stand, stelle = JSON.stringify(gruppen);
  const [hinweis, sag] = useHinweis(stelle), [fx, fy] = brett.finger, fertig = gruppen.filter((g) => g.length === 3).length, halb = gruppen.find((g) => g.length > 0 && g.length < 3), nr = (i: number) => gruppen.findIndex((g) => g.includes(i));
  const tippe = (p: Punkt) => {
    const neu = waehlePunkt(stand, brett.punkte.findIndex((q) => gleicherPunkt(p, q)));
    if (neu) onStand?.(neu); else sag(`${brett.dreiecke === 1 ? "Das Dreieck hat" : "Alle Dreiecke haben"} schon drei Ecken. Tippe eine an, dann ist sie wieder frei.`);
  };
  const wie = (g: number[], k: number) => {
    const n = gruppen.length, ab = 0.04 + (0.94 * k) / n, bis = 0.04 + (0.94 * (k + 1)) / n, w = kippt(brett, g), heil = !w.platt && !w.dx && !w.dy, u = Math.hypot(w.dx, w.dy) || 1, d: Punkt = [w.dx / u, w.dy / u];
    const weit = t === null ? 0 : teil(t, ab, bis), s = t === null ? 0 : Math.max(0, Math.min(1, (t - ab) / (bis - ab)));
    // Wippen klingt aus; wer schief liegt, kippt danach um 48° und rutscht zur schweren Seite
    const wippe = s > 0 && s < 1 ? Math.sin(s * 19) * 0.24 * (1 - s) : 0, kipp = heil ? wippe : wippe * (1 - s) + 0.84 * teil(s, 0.3, 0.85), rutsch = heil ? 0 : 0.55 * teil(s, 0.45, 1), r: Punkt = heil ? [1, 0] : d;
    const lage = (p: Punkt): Punkt => { const x = p[0] - fx, y = p[1] - fy, l = x * r[0] + y * r[1], q = -x * r[1] + y * r[0], tief = 1 - 0.05 * l * Math.sin(kipp), a = l * Math.cos(kipp) + rutsch; return [fx + (a * r[0] - q * r[1]) * tief, fy + (a * r[1] + q * r[0]) * tief]; };
    return { g, k, heil, d, weit, s, lage };
  };
  const dreiecke = gruppen.flatMap((g, k) => (g.length === 3 ? [wie(g, k)] : [])), laeuft = t !== null && t < 1;
  return (
    <MitFuss
      klasse="knb-balance" spielt={spielt} hinweis={hinweis}
      mehr={<p className="knb-noch">{halb ? `Noch ${halb.length === 1 ? "zwei Punkte" : "ein Punkt"}, dann ist das Dreieck fertig.` : fertig === gruppen.length ? "Eine Ecke antippen gibt sie wieder frei." : fertig ? `${fertig} von ${gruppen.length} Dreiecken.` : "Tippe drei Punkte an."}</p>}
      feld={
        <Ebene
          klasse="knb-pappfeld" flaeche={flaeche} erlaubt={brett.punkte} spielt={spielt} fuss={FUSS} sag={(p) => { const i = brett.punkte.findIndex((q) => gleicherPunkt(p, q)); return `Punkt ${balanceName(i)}${nr(i) >= 0 ? ", gewählt" : ""}`; }}
          name={`Fingerspitze und ${brett.punkte.length} Punkte. ${gruppen.some((g) => g.length) ? `Gewählt: ${gruppen.filter((g) => g.length).map(dreieckName).join(", ")}.` : "Noch nichts gewählt."}`} onTipp={tippe}
        >
          {({ px }) => { const f = Math.max(1, px / 62) / px; return (
            <>
              <defs>
                <pattern id={`${id}-1`} width={0.24} height={0.24} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line className="muster m1" x1={0} x2={0} y1={0} y2={0.24} strokeWidth={0.1} /></pattern>
                <pattern id={`${id}-2`} width={0.24} height={0.24} patternUnits="userSpaceOnUse"><circle className="muster m2" cx={0.12} cy={0.12} r={0.05} /></pattern>
              </defs>
              <Gitter flaeche={flaeche} />
              <path className="finger" transform={`translate(${fx} ${-fy}) scale(${f})`} strokeWidth={1.8} d="M-11 44V-2A11 11 0 0 1 11 -2V44" />
              {dreiecke.map(({ g, k, heil, d, weit, s, lage }) => { const p = g.map((i) => brett.punkte[i] as Punkt); return (
                <g key={k} className={`pappe p${k}`} style={{ opacity: laeuft && s >= 1 && k < dreiecke.length - 1 ? 0.45 : 1 }}>
                  {weit > 0 && !heil && <polygon className="alt" points={alsPunkte(p)} strokeWidth={1.8 / px} strokeDasharray={`${5 / px} ${5 / px}`} />}
                  {weit > 0 && <polygon className="schatten" points={alsPunkte(p.map((q) => { const [x, y] = lage(q); return [x + 5 * f * Math.min(1, weit * 3), y - 7 * f * Math.min(1, weit * 3)]; }))} />}
                  <polygon className="flaeche" points={alsPunkte(p.map(lage))} strokeWidth={2.6 / px} />
                  {k > 0 && <polygon points={alsPunkte(p.map(lage))} fill={`url(#${id}-${k})`} />}
                  {!heil && s > 0.75 && <path className="pfeil" style={{ opacity: teil(s, 0.75, 1) }} strokeWidth={3 / px} d={(() => { const a: Punkt = [fx + d[0] * 20 * f, fy + d[1] * 20 * f], b: Punkt = [fx + d[0] * 52 * f, fy + d[1] * 52 * f], w = Math.atan2(d[1], d[0]), z = (o: number) => `${b[0] - 11 * f * Math.cos(w + o)} ${-(b[1] - 11 * f * Math.sin(w + o))}`; return `M${a[0]} ${-a[1]}L${b[0]} ${-b[1]}M${z(0.6)}L${b[0]} ${-b[1]}L${z(-0.6)}`; })()} />}
                </g>
              ); })}
              {gruppen.map((g, k) => g.length === 2 && <path key={k} className={`kante p${k}`} strokeWidth={2.6 / px} d={`M${brett.punkte[g[0]][0]} ${-brett.punkte[g[0]][1]}L${brett.punkte[g[1]][0]} ${-brett.punkte[g[1]][1]}`} />)}
              <circle className="spitze" cx={fx} cy={-fy} r={4.5 * f} strokeWidth={1.8 * f} />
              {brett.punkte.map((p, i) => <g key={i} className={"nagel" + (nr(i) >= 0 ? ` an p${nr(i)}` : "")}><circle cx={p[0]} cy={-p[1]} r={14 * f} strokeWidth={2 * f} /><text x={p[0]} y={-p[1] + 0.6 * f} fontSize={15 * f}>{balanceName(i)}</text></g>)}
              {t !== null && dreiecke.map(({ g, k, heil, s }) => { if (s < 0.85) return null; const p = g.map((i) => brett.punkte[i]), ecken = p.map((q, i) => ({ m: [(q[0] + p[(i + 1) % 3][0]) / 2, (q[1] + p[(i + 1) % 3][1]) / 2] as Punkt, l: Math.hypot(q[0] - p[(i + 1) % 3][0], q[1] - p[(i + 1) % 3][1]) })).sort((a, b) => b.l - a.l); const m = ecken[0].m; return heil && <g key={k} className={`haken p${k}`} transform={`translate(${m[0]} ${-m[1]}) scale(${f})`} style={{ opacity: teil(s, 0.85, 1) }}><circle r={10} /><path d="M-4.6 .4L-1.2 3.8L5 -3.4" strokeWidth={2.4} /></g>; })}
            </>
          ); }}
        </Ebene>
      }
    />
  );
}
