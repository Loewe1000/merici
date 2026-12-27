// Fliesenkranz: regelmäßige Vielecke mit gleicher Seitenlänge rund um eine Fliese. Fliese antippen, Platz antippen, oder ziehen.
// 1 Einheit = eine Seitenlänge. Das Blatt zeigt erst die Mitte groß und rückt weiter weg, sobald große Fliesen liegen. Eine Eckfliese schließt an die vorige Seitenfliese an (fehlt sie: an die nächste).
import { useMemo, useRef } from "react";
import { ausPlaetzen, eckSumme, FLIESEN, innenwinkel, kranzPlaetze, uebrigeFliesen, type KranzBrett, type KranzStand } from "../../content/knobel/art-kranz";
import { useGreifen, type Stelle } from "./greifen";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZiel } from "./useZiel";
import "./kranz.css";

type P = [number, number];
/** ab hier zählt die Höhe eines Zeigers zum Vorrat (weit unter jedem Kranz) */
const RAND = 1000;
const G = Math.PI / 180, dreh = ([x, y]: P, w: number): P => [x * Math.cos(w) - y * Math.sin(w), x * Math.sin(w) + y * Math.cos(w)], plus = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
/** Vieleck mit Kante von a in Richtung w, Inneres links davon (rechnerisch, y nach oben) */
function vieleck(n: number, a: P, w: number): P[] { const out: P[] = [a]; for (let k = 0; k < n - 1; k++) out.push(plus(out[k], dreh([1, 0], w + (k * 2 * Math.PI) / n))); return out; }
const mitteVon = (e: readonly P[]): P => [e.reduce((s, p) => s + p[0], 0) / e.length, e.reduce((s, p) => s + p[1], 0) / e.length];
const punkte = (e: readonly P[]) => e.map(([x, y]) => `${x.toFixed(4)},${(-y).toFixed(4)}`).join(" ");
const drin = (e: readonly P[], [x, y]: P) => e.every((p, i) => { const q = e[(i + 1) % e.length]; return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) > -0.02; });

/** Ecken der Mitte gegen den Uhrzeigersinn, Ecke i am Ende von Seite i; Seite 0 liegt unten */
function mittelfliese(m: number): P[] { const e = vieleck(m, [-0.5, 0], 0), c = mitteVon(e); return e.map(([x, y]): P => [x - c[0], y - c[1]]); }
const richtung = (a: P, b: P) => Math.atan2(b[1] - a[1], b[0] - a[0]);

export default function KranzAnsicht({ brett, stand, onStand, imSpiel, stellen }: BrettProps<KranzBrett>) {
  const svg = useRef<SVGSVGElement>(null), zielSvg = useZiel(svg), t = useAblauf(), spielt = !!onStand, m = brett.mitte, mitte = useMemo(() => mittelfliese(m), [m]);
  const seite = (i: number): [P, P] => [mitte[i], mitte[(i + 1) % m]];
  /** Lage der Fliese auf einem Platz (0 bis m − 1 Seiten, danach Ecken) */
  const fliese = (nr: number, n: number, s: KranzStand = stand): P[] => {
    if (nr < m) { const [a, b] = seite(nr); return vieleck(n, b, richtung(b, a)); }
    const i = nr - m, ecke = mitte[(i + 1) % m], links = s.seiten[i], rechts = s.seiten[(i + 1) % m], w = innenwinkel(n) * G;
    // gegen den Uhrzeigersinn um die Ecke: rechts die Seite i, dann die Lücke, dann Seite i + 1
    const anfang = richtung(ecke, mitte[i]) + (innenwinkel(links) * G), ende = richtung(ecke, mitte[(i + 2) % m]) - innenwinkel(rechts) * G;
    const offen = (((ende - anfang) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), von = links ? anfang : rechts ? ende - w : anfang + (offen - w) / 2;
    return vieleck(n, ecke, von);
  };
  const ort = (nr: number): P => { if (nr < m) { const [a, b] = seite(nr), mm: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = Math.hypot(...mm); return [mm[0] * (1 + 0.42 / r), mm[1] * (1 + 0.42 / r)]; } const e = mitte[(nr - m + 1) % m], r = Math.hypot(...e); return [e[0] * (1 + 0.82 / r), e[1] * (1 + 0.82 / r)]; };
  const p = kranzPlaetze(stand), r0 = Math.hypot(...mitte[0]), weit = r0 + 1.95;
  // Ausschnitt: das Feld um die Mitte und alles, was liegt; so bleibt der Kranz so groß wie möglich
  const ecken = p.flatMap((n, nr) => (n ? fliese(nr, n) : [])), xs = ecken.map((e) => e[0]), ys = ecken.map((e) => -e[1]);
  const [x0, x1, y0, y1] = [Math.min(-weit, ...xs.map((x) => x - 0.1)), Math.max(weit, ...xs.map((x) => x + 0.1)), Math.min(-weit, ...ys.map((y) => y - 0.1)), Math.max(weit, ...ys.map((y) => y + 0.1))];
  const k = (2 * weit) / Math.max(x1 - x0, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const uebrig = uebrigeFliesen(brett, stand), sorten = [...new Set(brett.vorrat)], b = 2 * weit, feldB = b / Math.max(4, sorten.length), VH = Math.min(1.75, feldB * 1.3), h = 2 * weit + 0.12 + VH, links = -((sorten.length * feldB) / 2);
  const setze = (neu: number[]) => onStand?.(ausPlaetzen(neu)), zoom = { transform: `scale(${k}) translate(${-cx}px, ${-cy}px)` };
  /** Zeiger: über dem Vorrat in Einheiten der Zeichnung, über dem Kranz in Seitenlängen */
  const ziel = (e: { clientX: number; clientY: number }) => { const q = zielSvg(e); return q && (q.y > weit ? { x: q.x, y: RAND + q.y } : { x: q.x / k + cx, y: q.y / k + cy }); };
  const platz = (x: number, y: number): number | null => { if (y >= RAND) return null; const nah = p.map((_, nr) => { const o = ort(nr); return { nr, d: Math.hypot(o[0] - x, -o[1] - y) }; }).sort((q, r) => q.d - r.d)[0]; return nah.d < 0.95 ? nah.nr : null; };
  const griff = useGreifen({
    spielt, ziel, belegt: (nr) => p[nr] > 0,
    platz: (x, y) => { if (y >= RAND) return null; const nah = platz(x, y); if (nah !== null) return nah; const im = p.findIndex((n, nr) => n > 0 && drin(fliese(nr, n), [x, -y])); return im < 0 ? null : im; },
    was: (x, y): Stelle | null => {
      if (y >= RAND) { const n = sorten[Math.floor((x - links) / feldB)]; return n && uebrig.includes(n) ? { von: "vorrat", sorte: n } : null; }
      const nah = platz(x, y);
      if (nah !== null && !p[nah] && Math.hypot(ort(nah)[0] - x, -ort(nah)[1] - y) < 0.42) return { von: "platz", nr: nah };
      const im = p.map((n, nr) => ({ n, nr })).filter((q) => q.n > 0 && drin(fliese(q.nr, q.n), [x, -y])).sort((q, r) => q.n - r.n)[0];
      return im ? { von: "platz", nr: im.nr } : nah === null ? null : { von: "platz", nr: nah };
    },
    lege: (n, nr) => setze(p.map((q, i) => (i === nr ? n : q))), tausche: (a, c) => setze(p.map((q, i) => (i === a ? p[c] : i === c ? p[a] : q))), nimm: (nr) => setze(p.map((q, i) => (i === nr ? 0 : q))),
  });
  const { gewaehlt, zug } = griff, gezogen = zug ? (zug.stelle.von === "vorrat" ? zug.stelle.sorte : p[zug.stelle.nr]) : 0;
  const name = (nr: number) => (nr < m ? `Seite ${nr + 1}` : `Ecke zwischen Seite ${nr - m + 1} und ${((nr - m + 1) % m) + 1}`);
  /** Sektor der Überdeckung an Ecke i: so viel ist es zu viel */
  const zuviel = (i: number) => {
    const um = eckSumme(m, stand, i) - 360;
    if (um <= 0) return null;
    const ecke = mitte[(i + 1) % m], ab = richtung(ecke, mitte[(i + 2) % m]) - innenwinkel(stand.seiten[(i + 1) % m]) * G, r = 0.92, q = Array.from({ length: 9 }, (_, k): P => plus(ecke, dreh([r, 0], ab + (um * G * k) / 8)));
    return <polygon key={`z${i}`} className="zuviel" points={punkte([ecke, ...q])} />;
  };
  const wahlName = gewaehlt?.von === "vorrat" ? FLIESEN[gewaehlt.sorte] : gewaehlt && p[gewaehlt.nr] ? FLIESEN[p[gewaehlt.nr]] : null;
  const ganz = p.every((_, i) => i >= m || eckSumme(m, stand, i) === 360);
  return (
    <div className="knb knb-kranz" style={masse(b, h, spielt || imSpiel ? 32 : 0)}>
      <svg ref={svg} className="knb-svg" viewBox={`${-weit} ${-weit} ${b} ${h}`} role="group" aria-label={`Kranz um ein ${FLIESEN[m]}`} {...griff.zeiger}>
        <g className="blatt" style={zoom}>
          <polygon className={"fliese mitte" + (ganz && t !== null ? " zu" : "")} points={punkte(mitte)} />
          {p.map((n, nr) => (n ? <polygon key={nr} data-fliese={nr} className={`fliese n${n}` + (gewaehlt?.von === "platz" && gewaehlt.nr === nr ? " gewaehlt" : "") + (zug?.stelle.von === "platz" && zug.stelle.nr === nr ? " leer" : "")} points={punkte(fliese(nr, n))} style={t !== null && t < 1 && ganz ? { opacity: 0.35 + 0.65 * teil(t, (nr % m) / m * 0.7, (nr % m) / m * 0.7 + 0.3) } : undefined} /> : null))}
          {Array.from({ length: m }, (_, i) => zuviel(i))}
          {t !== null && t < 1 && Array.from({ length: m }, (_, i) => {
            // der Reihe nach jede Ecke ansehen, bis eine nicht passt
            const bis = Array.from({ length: m }, (_, k) => eckSumme(m, stand, k)).findIndex((w) => w !== 360), ecke = mitte[(i + 1) % m], gut = eckSumme(m, stand, i) === 360;
            return bis >= 0 && i > bis ? null : <circle key={`p${i}`} className={"probe" + (gut ? " gut" : "")} cx={ecke[0]} cy={-ecke[1]} r={0.24 * teil(t, (i / m) * 0.8, (i / m) * 0.8 + 0.18)} />;
          })}
          {p.map((n, nr) => { const [x, y] = ort(nr), wahl = gewaehlt?.von === "platz" && gewaehlt.nr === nr, zeigt = !n && (spielt || imSpiel) && !(nr >= m && eckSumme(m, stand, nr - m) >= 360) && !p.some((q, i) => q > 0 && drin(fliese(i, q), [x, y])); return (
            <g key={nr} data-platz={nr} className={"platz" + (n ? " voll" : "") + (wahl ? " gewaehlt" : "") + (zug?.ueber === nr ? " ueber" : "") + (!n && (gewaehlt?.von === "vorrat" || zug) ? " lockt" : "")} {...griff.knopf({ von: "platz", nr }, `${name(nr)}, ${n ? FLIESEN[n] : "leer"}`)}>
              {n ? <circle className="hof" cx={mitteVon(fliese(nr, n))[0]} cy={-mitteVon(fliese(nr, n))[1]} r={0.16} /> : <>{zeigt && <circle className="punkt" cx={x} cy={-y} r={Math.min(0.2, 0.14 / k)} />}<circle className="hof" cx={x} cy={-y} r={0.46} /></>}
            </g>
          ); })}
          {stellen?.map(([i]) => { const e = mitte[(i + 1) % m]; return <circle key={i} className="stelle" cx={e[0]} cy={-e[1]} r={0.3} />; })}
        </g>
        {sorten.map((n, i) => {
          const da = uebrig.filter((q) => q === n).length, e = vieleck(n, [-0.5, 0], 0), c = mitteVon(e), r = Math.hypot(e[0][0] - c[0], e[0][1] - c[1]), g = Math.min((feldB * 0.4) / r, (VH * 0.33) / r, 0.62), x = links + feldB * (i + 0.5), wahl = gewaehlt?.von === "vorrat" && gewaehlt.sorte === n;
          return (
            <g key={n} data-vorrat={n} className={"sorte" + (da ? "" : " aus") + (wahl ? " gewaehlt" : "")} transform={`translate(${x} ${weit + 0.12 + VH / 2})`} {...(da ? griff.knopf({ von: "vorrat", sorte: n }, `${FLIESEN[n]}, noch ${da}`) : { role: "img", "aria-label": `${FLIESEN[n]}, keins mehr übrig` })}>
              <rect className="fach" x={-feldB / 2 + 0.04} y={-VH / 2} width={feldB - 0.08} height={VH - 0.03} rx={0.12} />
              <polygon className={`fliese n${n}`} points={punkte(e.map(([a, d]): P => [(a - c[0]) * g, (d - c[1]) * g]))} transform={`translate(0 ${-VH * 0.12})`} style={{ strokeWidth: 0.025 }} />
              <text y={VH * 0.32} fontSize={Math.min(0.34, VH * 0.25)}>{`${da}×`}</text>
            </g>
          );
        })}
        {zug && gezogen > 0 && <g style={zug.y >= RAND ? { transform: `translate(0, ${-RAND}px)` } : zoom}>{(zug.ueber !== null
          ? <polygon className={`fliese gezogen n${gezogen}`} points={punkte(fliese(zug.ueber, gezogen))} />
          : (() => { const e = vieleck(gezogen, [-0.5, 0], 0), c = mitteVon(e); return <polygon className={`fliese gezogen n${gezogen}`} points={punkte(e.map(([a, d]): P => [(a - c[0]) * (zug.y >= RAND ? k : 1) + zug.x, (d - c[1]) * (zug.y >= RAND ? k : 1) - zug.y]))} />; })())}</g>}
      </svg>
      {(spielt || imSpiel) && <p className="rest" aria-live="polite">{uebrig.length ? `noch ${uebrig.length} ${uebrig.length === 1 ? "Fliese" : "Fliesen"}` : "keine Fliese mehr übrig"}{wahlName && <span>{`, ${wahlName} gewählt`}</span>}</p>}
    </div>
  );
}
