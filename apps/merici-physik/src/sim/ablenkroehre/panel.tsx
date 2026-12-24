// Anzeigen der Ablenkröhre: der Leuchtschirm von vorn (Zentimeterraster mit Spur) und, wo abgelesen wird, eine Lupe auf die Messstelle
// mit Millimeterteilung. Die Zahl zum Messwert steht nirgends.
import type { Ref } from "react";
import type { PanelProps } from "../ui/panelTyp";
import { lupenFenster, lupeStriche } from "../kern/ablese";
import { useSkala } from "../ui/skala";
import { K, bahn, messwert, normalisiere } from "./physik";

const de = (v: number) => String(v).replace(".", ",").replace("-", "−");

const kv = (v: number) => de(Number((v / 1000).toFixed(1)));

/** Schirm von vorn: x 0 bis 10 cm, y von −3 bis 3 cm */
function Schirm({ zustand }: { zustand: PanelProps["zustand"] }) {
  const z = normalisiere(zustand);
  const b = bahn(z);
  const [bild, { fs }] = useSkala<HTMLElement>(560, 14);
  const L = 44, R = 16, T = fs + 10, U = 2 * fs + 16;
  const W = 560, H = T + U + 6 * 50;
  const X = (cm: number) => L + (cm / 10) * (W - L - R);
  const Y = (cm: number) => T + ((3 - cm) / 6) * (H - T - U);
  const pfad = (p: [number, number][]) => p.map(([x, y], i) => `${i ? "L" : "M"}${X(x * 100).toFixed(1)} ${Y(y * 100).toFixed(1)}`).join(" ");
  const l = z.platten === 1 ? 5 : 10;
  const d = (z.unbekannt === 2 ? K.dUnbekannt : K.d) * 100;
  return (
      <svg ref={bild as unknown as Ref<SVGSVGElement>} className="sp-leinwand" viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label="Leuchtschirm von vorn mit Zentimeterraster: waagerecht x von 0 bis 10 cm, senkrecht y von minus 3 bis 3 cm. Die grüne Spur zeigt die Bahn der Elektronen.">
        <rect x={0} y={0} width={W} height={H} rx={10} fill="#0d1d18" />
        {Array.from({ length: 11 }, (_, i) => <line key={"x" + i} x1={X(i)} x2={X(i)} y1={Y(3)} y2={Y(-3)} stroke="#4f7a65" strokeWidth={i === 0 ? 2.5 : 1} />)}
        {Array.from({ length: 7 }, (_, i) => <line key={"y" + i} x1={X(0)} x2={X(10)} y1={Y(i - 3)} y2={Y(i - 3)} stroke="#4f7a65" strokeWidth={i === 3 ? 2.5 : 1} />)}
        {Array.from({ length: 11 }, (_, i) => (i % 2 === 0 ? <text key={i} x={X(i)} y={Y(-3) + fs + 4} textAnchor="middle" fill="#dcf5e6" fontSize={fs}>{i}</text> : null))}
        {[-2, 0, 2].map((j) => <text key={j} x={X(0) - 8} y={Y(j) + fs / 3} textAnchor="end" fill="#dcf5e6" fontSize={fs}>{de(j)}</text>)}
        <text x={X(10)} y={H - 6} textAnchor="end" fill="#dcf5e6" fontSize={fs}>x in cm</text>
        <text x={6} y={fs} fill="#dcf5e6" fontSize={fs}>y in cm</text>
        {/* Platten */}
        {z.unbekannt === 2
          ? [1, -1].map((s) => (
            <g key={s}>
              <linearGradient id={"abl-blende" + (s > 0 ? "-o" : "-u")} x1="0" x2="0" y1={s > 0 ? 0 : 1} y2={s > 0 ? 1 : 0}>
                <stop offset="0.3" stopColor="#8d99a8" />
                <stop offset="1" stopColor="#8d99a8" stopOpacity="0" />
              </linearGradient>
              <rect x={X(0)} y={Math.min(Y(s * 3), Y(s * 1.5))} width={X(l) - X(0)} height={Math.abs(Y(3) - Y(1.5))} fill={`url(#abl-blende${s > 0 ? "-o" : "-u"})`} />
            </g>
          ))
          : [d / 2, -d / 2].map((y) => <rect key={y} x={X(0)} y={Y(y) - 3} width={X(l) - X(0)} height={6} fill="#b9c0ca" />)}
        {z.unbekannt === 2 && <text x={X(l / 2)} y={Y(2.7) + fs / 3} textAnchor="middle" fill="#0d1d18" fontSize={fs} fontWeight={700}>Platten verdeckt</text>}
        {z.UA !== 0 && [1, -1].map((s) => <text key={s} x={X(0) - 8} y={Y(s * (z.unbekannt === 2 ? 2.45 : d / 2)) + fs / 3} textAnchor="end" fill="#ffd24a" fontSize={fs * 1.2} fontWeight={700}>{(z.UA > 0) === (s > 0) ? "+" : "−"}</text>)}
        {z.refB > 0 && <path d={pfad(bahn(z, z.refA, z.refB).punkte)} fill="none" stroke="#ffd24a" strokeWidth={2.5} strokeDasharray="7 6" />}
        {b.sichtbar && <path d={pfad(b.punkte)} fill="none" stroke="#35e08a" strokeWidth={8} opacity={0.3} strokeLinecap="round" />}
        {b.sichtbar && <path d={pfad(b.punkte)} fill="none" stroke="#c8ffdd" strokeWidth={2.5} />}
        {b.sichtbar && b.ende !== "rand" && <circle cx={X(b.xEnde * 100)} cy={Y(b.yEnde * 100)} r={6} fill="#c8ffdd" />}
        {z.zielX > 0 && (
          <g stroke="#ff5a3c" strokeWidth={3}>
            <line x1={X(z.zielX) - 9} x2={X(z.zielX) + 9} y1={Y(z.zielY) - 9} y2={Y(z.zielY) + 9} />
            <line x1={X(z.zielX) - 9} x2={X(z.zielX) + 9} y1={Y(z.zielY) + 9} y2={Y(z.zielY) - 9} />
          </g>
        )}
        {z.ablesen > 0 && <line x1={X(z.xm)} x2={X(z.xm)} y1={Y(3)} y2={Y(-3)} stroke="#ffd24a" strokeWidth={1.5} strokeDasharray="4 4" />}
      </svg>
  );
}

/** senkrechte Skala an der Messstelle, stark vergrößert: Teilstriche im Abstand 1 mm */
function Lupe({ yCm, hilfslinie }: { yCm: number; hilfslinie: boolean }) {
  const f = lupenFenster(yCm, 1.4, -3, 3, 0.1);
  const W = 220, H = 280, T = 12, B = 12, fs = 20;
  const Y = (cm: number) => T + ((f.bis - cm) / (f.bis - f.von)) * (H - T - B);
  return (
    <svg className="sp-leinwand sim-lupe" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Senkrechte Skala an der Messstelle in cm, vergrößert, Teilstriche im Abstand 1 mm. Markiert ist die Lage der Spur.">
      <rect className="sl-grund" x={0} y={0} width={W} height={H} rx={10} />
      <rect className="sl-lineal" x={8} y={4} width={112} height={H - 8} rx={6} />
      {lupeStriche(f, 0.1, 10, 0).map((s) => (
        <g key={s.i}>
          <line className={"sl-strich " + s.art} x1={120 - (s.art === "gross" ? 46 : s.art === "mittel" ? 32 : 20)} x2={120} y1={Y(s.wert)} y2={Y(s.wert)} />
          {s.art === "gross" && <text className="sl-zahl" style={{ fontSize: fs }} x={62} y={Y(s.wert) + fs / 3} textAnchor="end">{de(Math.round(s.wert))}</text>}
        </g>
      ))}
      {hilfslinie && <line className="sl-hilfe" x1={74} x2={160} y1={Y(yCm)} y2={Y(yCm)} />}
      {hilfslinie ? <line className="sl-marke" x1={116} x2={160} y1={Y(yCm)} y2={Y(yCm)} /> : (
        // ohne Hilfslinie sieht die Spur aus wie am Schirm: ein etwa 1,2 mm breites, weiches Band
        <g>
          <linearGradient id="abl-spur" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#1fbf6a" stopOpacity="0" />
            <stop offset="0.5" stopColor="#1fbf6a" stopOpacity="0.9" />
            <stop offset="1" stopColor="#1fbf6a" stopOpacity="0" />
          </linearGradient>
          <rect x={96} y={Y(yCm + 0.07)} width={66} height={Y(yCm - 0.07) - Y(yCm + 0.07)} fill="url(#abl-spur)" />
        </g>
      )}
      {hilfslinie && <circle className="sl-punkt" cx={164} cy={Y(yCm)} r={5} />}
      <text className="sl-markenname" style={{ fontSize: fs }} x={172} y={Y(yCm) + fs / 3}>Spur</text>
    </svg>
  );
}

export default function AblenkPanel({ zustand }: PanelProps) {
  const z = normalisiere(zustand);
  const m = messwert(z);
  return (
    <div className={"sim-panel" + (z.ablesen > 0 ? " zweispaltig" : "")} aria-label="Leuchtschirm der Ablenkröhre">
      <section className="sp-karte" aria-labelledby="abl-schirm">
        <h3 id="abl-schirm">Leuchtschirm von vorn</h3>
        <Schirm zustand={zustand} />
        {z.refB > 0 && <p className="sp-hinweis">Gestrichelt zum Vergleich: die Spur bei Ablenkung {kv(z.refA)} kV und Beschleunigung {kv(z.refB)} kV.</p>}
      </section>
      {z.ablesen > 0 && (
        <section className="sp-karte" aria-labelledby="abl-lupe">
          <h3 id="abl-lupe" data-kurz="Lupe">Lupe an der Messstelle x = {de(z.xm)} cm</h3>
          {m.ok ? <Lupe yCm={m.y * 100} hilfslinie={z.ablesen === 1} /> : <p className="sp-hinweis" role="status">{m.grund}</p>}
          {m.ok && <p className="sp-hinweis">Skala in cm, kleine Teilstriche im Abstand 1 mm</p>}
        </section>
      )}
      {!bahn(z).sichtbar && <p className="sp-hinweis" role="status">Auf dem Schirm ist noch keine Spur zu sehen.</p>}
    </div>
  );
}
