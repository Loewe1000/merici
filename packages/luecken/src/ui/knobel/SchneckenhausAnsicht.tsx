// Rechtwinklige Dreiecke rund um einen Punkt: Antippen legt eine Karte an die letzte Seite des gewählten Kranzes, das Bild zoomt mit. Antippen eines
// liegenden Dreiecks (oder seines leeren Platzes) nimmt es heraus. Nach „Prüfen“ läuft ein Zeiger herum und zeigt die Lücke oder die Stufe.
import { useState } from "react";
import { type DreieckCode, DREIECKE, kranz, type Laenge, lang, type SchneckenhausBrett } from "../../content/knobel/art-schneckenhaus";
import { ausFach, fachVon, insFach } from "../../content/knobel/verteilen";
import { useGleiten } from "./gleiten";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useTasten, useZiehen } from "./useZiehen";
import { useMasse } from "./ZahlenPult";
import "./schneckenhaus.css";

type P = [number, number];
/** Ort in Richtung w (Grad, gegen den Uhrzeigersinn), Abstand r; y nach unten */
const pol = (r: number, w: number): P => [r * Math.cos((w * Math.PI) / 180), -r * Math.sin((w * Math.PI) / 180)];
const d = (p: P[]) => `M${p.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`;
const faktor = (c: DreieckCode) => lang([DREIECKE[c].zwei, DREIECKE[c].drei]);
/** Zeichen für den rechten Winkel im Dreieck M, A (erste Seite), B (nächste Seite) */
function rechterWinkel(c: DreieckCode, m: P, a: P, b: P, g: number): string {
  const [e, p, q] = DREIECKE[c].grad === 90 ? [m, a, b] : c.endsWith("+") ? [a, m, b] : [b, m, a], hin = (z: P): P => { const l = Math.hypot(z[0] - e[0], z[1] - e[1]) || 1; return [((z[0] - e[0]) / l) * g, ((z[1] - e[1]) / l) * g]; }, u = hin(p), v = hin(q);
  return `M${e[0] + u[0]} ${e[1] + u[1]}l${v[0]} ${v[1]}l${-u[0]} ${-u[1]}`;
}

/** Karte: Dreieck mit M unten links, erste Seite waagerecht, ein Pfeil dreht von der ersten zur nächsten Seite */
function Karte({ code }: { code: DreieckCode }) {
  const { grad } = DREIECKE[code], f = faktor(code), roh: P[] = [[0, 0], pol(1, 0), pol(f, grad)], xs = roh.map((p) => p[0]), hoch = Math.max(...roh.map((p) => -p[1])), breit = Math.max(...xs), s = Math.min((grad === 90 ? 33 : 50) / breit, (grad === 90 ? 29 : 38) / hoch);
  const x0 = (grad === 90 ? 22 : 30) - (breit * s) / 2, y0 = 43, [m, a, b] = roh.map(([x, y]): P => [x0 + x * s, y0 + y * s]), r = Math.min(s, s * f) * (grad === 30 ? 0.62 : grad === 90 ? 0.72 : 0.56), [px, py] = pol(r, 0), [qx, qy] = pol(r, grad), w = ((grad - 14) * Math.PI) / 180;
  const neben = grad === 90 ? Math.round((Math.atan(f) * 180) / Math.PI) : 0;
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <path className={`flaeche g${grad}`} d={d([m, a, b])} /><path className="winkel" d={rechterWinkel(code, m, a, b, 5)} />
      <path className="erste" d={`M${m[0]} ${m[1]}L${a[0]} ${a[1]}`} />
      <path className="dreh" d={`M${m[0] + px} ${m[1] + py}A${r} ${r} 0 0 0 ${m[0] + qx} ${m[1] + qy}`} /><path className="spitze" d={`M${m[0] + qx} ${m[1] + qy}l${4.6 * Math.sin(w + 0.5)} ${4.6 * Math.cos(w + 0.5)}M${m[0] + qx} ${m[1] + qy}l${4.6 * Math.sin(w - 0.7)} ${4.6 * Math.cos(w - 0.7)}`} />
      <circle className="m" cx={m[0]} cy={m[1]} r={2.4} />
      {neben ? <><text x={Math.min(a[0] + 2, 40)} y={y0} fontSize={11.5} textAnchor="start">{neben}°</text><text x={b[0] + 3} y={Math.max(b[1] + 4, 11)} fontSize={11.5} textAnchor="start">{90 - neben}°</text></> : null}
      <text className="grad" x={30} y={57} fontSize={13.5} textAnchor="middle">{grad}°</text>
    </svg>
  );
}

const name = (c: DreieckCode) => { const { grad } = DREIECKE[c]; return `Dreieck mit ${grad} Grad in der Mitte, nächste Seite ${c === "90=" ? "gleich lang" : `${c.endsWith("+") ? "länger" : "kürzer"}, mal ${String(Math.round(faktor(c) * 100) / 100).replace(".", ",")}`}`; };

export default function SchneckenhausAnsicht({ brett, stand, onStand, stellen }: BrettProps<SchneckenhausBrett>) {
  const spielt = !!onStand, [wahl, setWahl] = useState(0), viele = brett.kraenze > 1, setze = (neu: typeof stand) => { if (neu !== stand) onStand?.(neu); };
  const tipp = (k: number) => { const f = fachVon(stand, k); if (f >= 0) setWahl(f); setze(f >= 0 ? ausFach(stand, k) : insFach(stand, k, wahl)); };
  const { zug, greife, klick, stil } = useZiehen(spielt, ({ stueck, fach }) => { if (fach === null) setze(ausFach(stand, stueck)); else { setWahl(fach); if (fachVon(stand, stueck) !== fach) setze(insFach(stand, stueck, fach)); } });
  useTasten(spielt && viele, (taste) => { if (taste !== "ArrowLeft" && taste !== "ArrowRight") return false; setWahl(1 - wahl); return true; });
  const reihen = Math.ceil(brett.karten.length / 6), je = Math.ceil(brett.karten.length / reihen);
  return (
    <div className={"knb knb-schneckenhaus" + (viele ? " zwei" : "")} style={{ "--je": je, "--reihen": reihen } as React.CSSProperties}>
      <div className="sh-kraenze">
        {stand.faecher.map((fach, i) => <Kranz key={i} nr={i} brett={brett} fach={fach} gewaehlt={spielt && viele && wahl === i} ziel={zug?.fach === i} markiert={!!stellen?.some(([s]) => s === i)} spielt={spielt} waehle={() => setWahl(i)} nimm={(k) => { setWahl(i); setze(ausFach(stand, k)); }} />)}
      </div>
      <div className="sh-vorrat" role="group" aria-label="Karten">
        {brett.karten.map((c, k) => {
          const f = fachVon(stand, k), klasse = `sh-karte${f >= 0 ? " liegt" : ""}`;
          return spielt ? <button key={k} type="button" className={klasse} data-keep-enter aria-label={`${name(c)}${f >= 0 ? ", liegt, herausnehmen" : ""}`} style={stil(k)} onClick={klick(() => tipp(k))} {...greife(k)}><Karte code={c} />{f >= 0 && viele && <b>{f + 1}</b>}</button>
            : <span key={k} className={klasse} role="img" aria-label={name(c)}><Karte code={c} />{f >= 0 && viele && <b>{f + 1}</b>}</span>;
        })}
      </div>
    </div>
  );
}

function Kranz({ brett, fach, nr, gewaehlt, ziel, markiert, spielt, waehle, nimm }: { brett: SchneckenhausBrett; fach: number[]; nr: number; gewaehlt: boolean; ziel: boolean; markiert: boolean; spielt: boolean; waehle: () => void; nimm: (k: number) => void }) {
  const t = useAblauf(), [ref, { b, h }] = useMasse<HTMLDivElement>(brett.kraenze > 1 ? 180 : 366, 190), soll: Laenge = brett.ziel ?? [0, 0], { grad, ende } = kranz(brett, fach), zu = grad === 360 && ende[0] === soll[0] && ende[1] === soll[1], schnecke = lang(soll) !== 1;
  const stuecke: { k: number; c: DreieckCode; r: number; s: number; w: number; g: number }[] = [];
  { let r = 1, w = 0; for (const k of fach) { const c = brett.karten[k], g = DREIECKE[c].grad, s = r * faktor(c); stuecke.push({ k, c, r, s, w, g }); r = s; w += g; } }
  const dreht = t !== null ? teil(t, 0, 0.62) : 0, nochmal = zu && schnecke ? teil(t ?? 0, 0.62, 0.95) : 0, letzte = lang(ende);
  // alles, was zu sehen sein soll: Dreiecke, erste Seite, Marke; dazu nach dem Lösen die zweite Runde
  const punkte: P[] = [[0, 0], [1, 0], [Math.min(lang(soll), 4), 0], ...stuecke.flatMap((x) => [pol(x.r, x.w), pol(x.s, x.w + x.g)])], mal = 1 + (Math.max(1, lang(soll)) - 1) * nochmal, rand = Math.min(26, h * 0.12);
  let [x0, x1, y0, y1] = [Math.min(...punkte.map((p) => p[0])), Math.max(...punkte.map((p) => p[0])), Math.min(...punkte.map((p) => p[1])), Math.max(...punkte.map((p) => p[1]))].map((x) => x * mal);
  if (!fach.length) [x0, x1, y0, y1] = [-1.1, Math.max(1.3, x1), -1.1, 1.1];
  const fertigesMass = Math.min((b - 2 * rand) / (x1 - x0), (h - 2 * rand) / (y1 - y0)), [m, mx, my] = useGleiten([fertigesMass, b / 2 - ((x0 + x1) / 2) * fertigesMass, h / 2 - ((y0 + y1) / 2) * fertigesMass], 0.35), an = ([x, y]: P): P => [mx + x * m, my + y * m], M = an([0, 0]);
  const zeiger = t !== null && t < 0.62 ? dreht * grad : null, bei = zeiger === null ? null : stuecke.find((x) => zeiger < x.w + x.g) ?? null, dick = h > 300 ? 5 : 3.6;
  const eigen = (e: { r: number; s: number; w: number; g: number; c: DreieckCode }, f = 1): P[] => [M, an(pol(e.r * f, e.w)), an(pol(e.s * f, e.w + e.g))];
  const luecke = t !== null && t > 0.62 && !zu && fach.length > 0 ? teil(t, 0.62, 0.85) : 0, stufe = grad === 360 && !zu;
  return (
    <div ref={ref} className={"sh-kranz" + (gewaehlt ? " gewaehlt" : "") + (ziel ? " ziel" : "") + (markiert ? " markiert" : "")} data-fach={nr} onClick={spielt ? waehle : undefined}>
      <svg width={b} height={h} viewBox={`0 0 ${b} ${h}`} role="group" aria-label={`${brett.kraenze > 1 ? `Kranz ${nr + 1}, ` : ""}${fach.length} ${fach.length === 1 ? "Dreieck" : "Dreiecke"}`}>
        {nochmal > 0 && <g opacity={nochmal * 0.55}>{stuecke.map((x) => <path key={x.k} className={`flaeche g${x.g}`} d={d(eigen(x, lang(soll)))} />)}</g>}
        {stuecke.map((x) => { const p = eigen(x), [a, e] = [Math.hypot(p[1][0] - M[0], p[1][1] - M[1]), Math.hypot(p[2][0] - M[0], p[2][1] - M[1])], g = Math.min(11, Math.min(a, e) * 0.2), mitte: P = [(p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3], gross = Math.min(a, e) > 34 && x.g > 30 || Math.min(a, e) > 58; return (
          <g key={x.k} className={"stueck" + (bei?.k === x.k ? " dran" : "")} onClick={spielt ? (ev) => { ev.stopPropagation(); nimm(x.k); } : undefined}>
            <path className={`flaeche g${x.g}`} d={d(p)} />{g > 3 && <path className="winkel" d={rechterWinkel(x.c, p[0], p[1], p[2], g)} />}
            {gross && <text x={mitte[0]} y={mitte[1] + 5} fontSize={h > 300 ? 18 : 13} textAnchor="middle">{x.g}°</text>}
          </g>); })}
        <path className="erste" d={`M${M[0]} ${M[1]}L${an([1, 0])[0]} ${M[1]}`} strokeWidth={dick} />
        {fach.length > 0 && <path className="letzte" d={`M${M[0]} ${M[1]}L${an(pol(letzte, grad)).join(" ")}`} strokeWidth={dick} />}
        {schnecke && <g className="marke" transform={`translate(${an([lang(soll), 0])[0]} ${M[1]})`}><path d="M0 -9V9" /><path className="fahne" d="M0 9V22M0 22L-5 29H5Z" /></g>}
        {zeiger !== null && fach.length > 0 && <path className="zeiger" d={`M${M[0]} ${M[1]}L${an(pol(bei ? (bei.r * (1 - (zeiger - bei.w) / bei.g) + (bei.s * (zeiger - bei.w)) / bei.g) * 1.02 : letzte, zeiger)).join(" ")}`} />}
        {luecke > 0 && !stufe && (() => { const r = Math.min(b, h) * 0.2, [a, e] = grad < 360 ? [grad, 360] : [0, grad - 360], p = pol(r, a), q = pol(r, a + (e - a) * luecke); return <path className="luecke" d={`M${M[0]} ${M[1]}l${p[0]} ${p[1]}A${r} ${r} 0 ${(e - a) * luecke > 180 ? 1 : 0} 0 ${M[0] + q[0]} ${M[1] + q[1]}Z`} />; })()}
        {luecke > 0 && stufe && <path className="stufe" opacity={luecke} d={`M${an([letzte, 0])[0]} ${M[1]}H${an([lang(soll), 0])[0]}`} strokeWidth={dick * 2} />}
        <circle className="m" cx={M[0]} cy={M[1]} r={dick * 1.2} />
        {spielt && !fach.length && (brett.kraenze === 1 || gewaehlt) && <><circle className="leise" cx={M[0]} cy={M[1]} r={m} /><text className="hinweis" x={b / 2} y={M[1] + m + 24} fontSize={15} textAnchor="middle">Tippe ein Dreieck an.</text></>}
        {brett.kraenze > 1 && <text className="nummer" x={8} y={20} fontSize={h > 300 ? 20 : 14}>{nr + 1}</text>}
      </svg>
    </div>
  );
}
