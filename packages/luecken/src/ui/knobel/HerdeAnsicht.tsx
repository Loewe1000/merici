// Form „herde“ des Zahlenbretts: oben die Herde in Zehnerreihen, geliehene Kamele mit Decke. Unten je Kind ein Teil 1/☐. Nach „Prüfen“ laufen die Kamele
// zu den Kindern, der Rest bleibt rechts. Geht ein Teil 1/n nicht auf, stellen sie sich in n gleichen Gruppen auf und einige bleiben über.
import type { ZahlenBrett } from "../../content/knobel";
import { verteilung } from "../../content/knobel/form-herde";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { Werteknopf } from "./Werteknopf";
import { useFeldwahl, Zeichnung, Ziffernpult } from "./ZahlenPult";
import "./herde.css";

/** Kamel im Kasten 40 × 32, schaut nach rechts */
const KOERPER = "M4 15C4 11 8 11 10 11C12 6 14 3.5 17 3.5C20 3.5 22 7 24 11C27 12 29 11 30 8L30.6 4.4C31 2 33 1.4 35 2L38.4 4.2C39.4 5 39 6.6 37.6 6.8L34.8 7L34 12C33.2 16 31 18 28 18.6L28.6 30.5H25.6L24.4 20.4C20 21.4 15 21 11.6 19.6L10.6 30.5H7.6L7 20C5.4 19 4 17.4 4 15Z";
const BEINE = "M12.6 19.6L14.6 30.5H12L10.6 20.4ZM22.2 20.6L22.4 30.5H19.8L19.8 20.8Z";
function Kamel({ x, y, g, geliehen, klasse = "", opacity }: { x: number; y: number; g: number; geliehen: boolean; klasse?: string; opacity?: number }) {
  return <g className={`kamel${geliehen ? " geliehen" : ""} ${klasse}`} transform={`translate(${x - g / 2} ${y - g * 0.8}) scale(${g / 40})`} opacity={opacity}><path className="hinten" d={BEINE} /><path className="koerper" d={KOERPER} />{geliehen && <path className="decke" d="M12.4 9.4C13.6 6 15 3.5 17 3.5C19 3.5 20.6 6 22 9.4L23 15.6C19.6 17 15 17 11.4 15.6Z" />}</g>;
}
/** größtes Kamel, sodass n davon in b × h passen (höchstens max breit) */
function groesse(n: number, b: number, h: number, max: number): { g: number; je: number } { for (let g = max; g > 7; g -= 0.5) { const je = Math.floor(b / g); if (je && Math.ceil(n / je) * g * 0.86 <= h) return { g, je }; } return { g: 7, je: Math.max(1, Math.floor(b / 7)) }; }

export default function HerdeAnsicht({ brett, stand, onStand, imSpiel, stellen }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), wahl = useFeldwahl(brett, stand, onStand), { geliehen, von, bis } = brett.herde!, { herde, nenner, alle, teile, summe } = verteilung(brett, stand), kinder = nenner.length, T = alle ?? geliehen, zeigt = !!onStand || !!imSpiel;
  const inGrenzen = herde !== null && (von === undefined || (herde >= von && herde <= bis!)), geht = t !== null && inGrenzen && teile.every((n) => n !== null);
  // der erste Teil, der nicht aufgeht: so viele gleiche Gruppen werden versucht
  const krumm = t !== null && inGrenzen ? teile.indexOf(null) : -1, n0 = krumm < 0 ? null : nenner[krumm], gruppiert = n0 && n0 < T ? { n: n0, je: Math.floor(T / n0), rest: T % n0 } : null;
  const gruppen = geht ? [...(teile as number[]), Math.max(0, T - summe)] : null, fehlen = geht && summe > T, da = geht ? teil(t!, 0.76, 0.9) : 0, gut = geht && T - summe === geliehen;
  const markiert = (i: number) => !!stellen?.some(([s]) => s === i), wer = (i: number) => (i < kinder ? `${i + 1}. Kind` : "übrig");
  return (
    <div className="knb knb-mitpult knb-herde" style={{ "--spalten": kinder + 1 } as React.CSSProperties}>
      <div className="knb-herdenzeile">
        <span className="wort">Herde</span>{brett.felder[0].fest !== undefined ? <b className="zahl">{herde}</b> : <Werteknopf brett={brett} stand={stand} feld={0} wahl={wahl} frei={!!onStand} markiert={markiert(0)} />}
        <span>+ <b className="zahl">{geliehen}</b> geliehen</span><span className="gesamt">= <b className="zahl">{alle ?? "?"}</b> Kamele</span>
      </div>
      <Zeichnung lesen={170} start={{ b: 366, h: 170 }} name={`${T} Kamele, davon ${geliehen} geliehen.${geht && t === 1 ? ` ${gruppen!.map((n, i) => `${wer(i)} ${n}`).join(", ")}.` : gruppiert && t === 1 ? ` In ${gruppiert.n} gleichen Gruppen bleiben ${gruppiert.rest} über.` : ""}`}>
        {({ b, h }) => {
          const passt = (z: number) => Math.min((b - 24) / (10 * z + (z > 1 ? 1.4 : 0.5)), (h - 8) / Math.max(3, Math.ceil(T / (10 * z))) / 0.88, b > 900 ? 84 : 54), zehner = passt(2) > passt(1) ? 2 : 1, reihen = Math.ceil(T / (10 * zehner)), g1 = passt(zehner), breite = (10 * zehner + 0.4 + (zehner > 1 ? 0.9 : 0)) * g1, x1 = (b - breite) / 2, y1 = (h - reihen * g1 * 0.88) / 2;
          const herdenplatz = (i: number): [number, number] => { const s = i % (10 * zehner), r = Math.floor(i / (10 * zehner)); return [x1 + (s + 0.5 + (s % 10 > 4 ? 0.4 : 0) + (s > 9 ? 0.9 : 0)) * g1, y1 + (r + 0.92) * g1 * 0.88]; };
          if (gruppiert) {
            const zeilen = gruppiert.n > 30 ? 3 : gruppiert.n > 12 ? 2 : 1, spalten = Math.ceil(gruppiert.n / zeilen), unten = b > 900 ? 44 : 28, bg = (b * 0.8) / spalten, hg = (h - unten - 4) / zeilen, rand = bg > 24 ? 3 : 1, { g: g2, je } = groesse(gruppiert.je, bg - 2 * rand - 2, hg - 8, g1 * 1.05), da = teil(t!, 0.72, 0.86), fertig = gruppiert.n * gruppiert.je, { g: g3, je: je3 } = groesse(gruppiert.rest, b * 0.2 - 14, h - unten - 12, g1 * 1.05);
            const ziel = (i: number): [number, number, number] => {
              if (i >= fertig) { const j = i - fertig, r = Math.floor(j / je3), n = Math.min(je3, gruppiert.rest - r * je3); return [b * 0.9 + ((j % je3) - (n - 1) / 2) * g3, h - unten - 6 - r * g3 * 0.86, g3]; }
              const k = i % gruppiert.n, j = Math.floor(i / gruppiert.n), r = Math.floor(j / je), n = Math.min(je, gruppiert.je - r * je);
              return [bg * ((k % spalten) + 0.5) + ((j % je) - (n - 1) / 2) * g2, 2 + hg * (Math.floor(k / spalten) + 1) - 5 - r * g2 * 0.86, g2];
            };
            return (
              <>
                {Array.from({ length: gruppiert.n }, (_, k) => <rect key={k} className="weide" x={bg * (k % spalten) + rand} y={2 + hg * Math.floor(k / spalten)} width={bg - 2 * rand} height={hg - 3} rx={Math.min(10, bg / 4)} opacity={teil(t!, 0, 0.15)} />)}
                <rect className="weide rest zuviel" x={b * 0.8 + 5} y={2} width={b * 0.2 - 8} height={h - unten - 7} rx={10} opacity={teil(t!, 0, 0.15)} />
                {Array.from({ length: T }, (_, i) => { const p = teil(t!, 0.08 + (0.36 * i) / T, 0.34 + (0.36 * i) / T), [xa, ya] = herdenplatz(i), [x2, y2, g] = ziel(i); return <Kamel key={i} x={xa + (x2 - xa) * p} y={ya + (y2 - ya) * p - Math.abs(Math.sin(p * Math.PI * 4)) * 4 * (p < 1 ? 1 : 0)} g={g1 + (g - g1) * p} geliehen={i >= herde!} />; })}
                <text className="hinweis" x={b * 0.4} y={h - unten * 0.25} fontSize={unten * 0.62} textAnchor="middle" opacity={da}>{gruppiert.n} gleiche Gruppen</text><text className="hinweis" x={b * 0.9} y={h - unten * 0.25} fontSize={unten * 0.62} textAnchor="middle" opacity={da}>Rest {gruppiert.rest}</text>
              </>
            );
          }
          if (!gruppen) return Array.from({ length: T }, (_, i) => { const [x, y] = herdenplatz(i); return <Kamel key={i} x={x} y={y} g={g1} geliehen={i >= (herde ?? 0)} />; });
          const spalte = b / (kinder + 1), innen = spalte - 14, unten = b > 900 ? 40 : 26, { g: g2, je } = groesse(Math.max(...gruppen), innen, h - unten - 4, Math.min(b > 900 ? 66 : 44, g1 * 1.1)), ab = gruppen.map((_, k) => gruppen.slice(0, k).reduce((p, q) => p + q, 0));
          const platz = (k: number, i: number): [number, number] => { const r = Math.floor(i / je), n = Math.min(je, gruppen[k] - r * je); return [spalte * (k + 0.5) + ((i % je) - (n - 1) / 2) * g2, h - unten - 3 - r * g2 * 0.86]; };
          return (
            <>
              {gruppen.map((_, k) => <rect key={k} className={"weide" + (k === kinder ? " rest" : "") + (k === kinder && gut && da > 0.5 ? " gut" : "")} x={spalte * k + 3} y={2} width={spalte - 6} height={h - 3} rx={12} opacity={teil(t!, 0, 0.15)} />)}
              {gruppen.flatMap((n, k) => Array.from({ length: n }, (_, j) => {
                const nr = ab[k] + j, [x2, y2] = platz(k, j);
                if (nr >= T) return <g key={nr} opacity={da} className="fehlend"><Kamel x={x2} y={y2} g={g2} geliehen={false} /></g>;
                const p = teil(t!, 0.08 + (0.42 * nr) / T, 0.34 + (0.42 * nr) / T), [xa, ya] = herdenplatz(nr), g = g1 + (g2 - g1) * p;
                return <Kamel key={nr} x={xa + (x2 - xa) * p} y={ya + (y2 - ya) * p - Math.abs(Math.sin(p * Math.PI * 4)) * 4 * (p < 1 ? 1 : 0)} g={g} geliehen={nr >= herde!} />;
              }))}
              {gruppen.slice(0, kinder).map((n, k) => <text key={k} className="anzahl" x={spalte * (k + 0.5)} y={h - unten * 0.27} fontSize={unten * 0.77} textAnchor="middle" opacity={da}>{n}</text>)}
              {fehlen && <text className="hinweis" x={spalte * (kinder + 0.5)} y={h / 2} fontSize={unten * 0.58} textAnchor="middle" opacity={da}>nichts</text>}
            </>
          );
        }}
      </Zeichnung>
      <div className="knb-kinderreihe">
        {nenner.map((_, i) => <Werteknopf key={i} brett={brett} stand={stand} feld={i + 1} wahl={wahl} frei={!!onStand} titel={wer(i)} markiert={markiert(i + 1)}><span className="bruch"><span>1</span><b className={stand.texte[i + 1] ? "" : "leer"}>{stand.texte[i + 1] || "?"}</b></span></Werteknopf>)}
        <span className="uebrig"><small>übrig</small><b>{gruppen && da > 0.5 ? gruppen[kinder] : "?"}</b></span>
      </div>
      {zeigt && <Ziffernpult wahl={wahl} aus={!onStand} name={brett.felder[wahl.aktiv]?.titel ?? ""} />}
    </div>
  );
}
