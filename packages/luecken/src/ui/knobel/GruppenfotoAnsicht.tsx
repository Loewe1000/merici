// Ansicht der Brettart „gruppenfoto“: Leute mit und ohne Mütze, Brille und Schal; wer angetippt ist, steht hell auf dem Foto. Darunter zählt die
// Vierfeldertafel mit. Nach „Prüfen“ blitzt die Kamera, und aus jeder Zeile der Tafel wird ein Streifen: gleiche Anteile sind gleich lang.
import { type GruppenfotoBrett, MERKMALE, paare, tafelVon } from "../../content/knobel/art-gruppenfoto";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZellen } from "./zellenzug";
import "./gruppenfoto.css";
import "./ebenenteile.css";

const B = 366, KH = 62, FUSS = 34, HAAR = ["#5b3a24", "#c98a3c", "#2f2623", "#8a4a2b", "#e0b65a"], HAUT = ["#f3cfae", "#c98f63", "#e9b98f", "#8f5e3f"];

function Person({ merkmal, i }: { merkmal: number; i: number }) {
  const haar = HAAR[(i * 3) % 5], haut = HAUT[(i * 5 + (i >> 2)) % 4], lang = i % 3 === 1;
  return (
    <g className="person">
      <path className={`pulli p${i % 4}`} d="M-19 27C-19 16-10 13-6 13H6C10 13 19 16 19 27Z" />
      {lang && <path d="M-13.5-6C-14 6-13 12-15 15H-7L-7 0H7L7 15H15C13 12 14 6 13.5-6Z" style={{ fill: haar }} />}
      <rect x={-4} y={7} width={8} height={9} style={{ fill: haut }} /><ellipse cy={0} rx={11.5} ry={13} style={{ fill: haut }} className="kopf" />
      <path d="M-12.2-1C-13.5-15-6-17 0-17S13.5-15 12.2-1C10-8 5-10 0-10S-10-8-12.2-1Z" style={{ fill: haar }} />
      <circle className="auge" cx={-4.3} cy={0} r={1.35} /><circle className="auge" cx={4.3} cy={0} r={1.35} /><path className="mund" d={i % 4 === 2 ? "M-3 7.2H3" : "M-3.6 6.2Q0 9.4 3.6 6.2"} />
      {(merkmal & 1) > 0 && <g className="muetze"><path d="M-12.5-7C-13-20-6-22 0-22S13-20 12.5-7Z" /><rect x={-14} y={-10.5} width={28} height={6} rx={3} /><circle cy={-23} r={3.4} /></g>}
      {(merkmal & 2) > 0 && <g className="brille"><rect x={-10} y={-4.2} width={8.6} height={8} rx={3} /><rect x={1.4} y={-4.2} width={8.6} height={8} rx={3} /><path d="M-1.4-1H1.4M-10-1.4H-12M10-1.4H12" /></g>}
      {(merkmal & 4) > 0 && <g className="schal"><path d="M-9 13Q0 9 9 13L10 17Q0 23-10 17Z" /><path d="M1 17L8 16L10 28H3Z" /><path className="streif" d="M-5 12.5L-6 18.5M4.5 12L5.5 18M3 24.5H9.5" /></g>}
    </g>
  );
}
/** Zeichen für ein Merkmal, durchgestrichen = ohne */
function Zeichen({ k, ohne, x, y }: { k: number; ohne?: boolean; x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="person">
      {k === 0 && <g className="muetze" transform="translate(0 13)"><path d="M-12.5-7C-13-20-6-22 0-22S13-20 12.5-7Z" /><rect x={-14} y={-10.5} width={28} height={6} rx={3} /><circle cy={-23} r={3.4} /></g>}
      {k === 1 && <g className="brille" transform="scale(1.25)"><rect x={-10} y={-4.2} width={8.6} height={8} rx={3} /><rect x={1.4} y={-4.2} width={8.6} height={8} rx={3} /><path d="M-1.4-1H1.4M-10-1.4H-12M10-1.4H12" /></g>}
      {k === 2 && <g className="schaltuch">{["kontur", "stoff"].map((c) => <g key={c} className={c}><ellipse cy={-5.5} rx={11} ry={5.5} /><path d="M2 0L0 13" /><path d="M6-1.5L10 11" /></g>)}<path className="streif" d="M-1.8 7L3.8 7.8M5.8 7.4L11.2 5.6M-8.5-11.5L-6.5-7.2M8.5-11.5L6.5-7.2" /></g>}
      {ohne && <path className="ohne" d="M-13 11L13-11" />}
    </g>
  );
}

export default function GruppenfotoAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<GruppenfotoBrett>) {
  const { leute, merkmale, genau } = brett, spielt = !!onStand, t = useAblauf(), je = leute.length > 15 ? Math.ceil(leute.length / 3) : 5, reihen = Math.ceil(leute.length / je), kb = B / je, drei = merkmale === 3;
  const oben = reihen * KH + 10, unten = drei ? 108 : 104, H = oben + unten, zahl = stand.drin.filter(Boolean).length;
  const { svg, zeiger, feld } = useZellen({
    spalten: je, zeilen: reihen, spielt, wo: (x, y) => { const a = Math.floor(x / kb), c = Math.floor(y / KH), i = c * je + a; return a < 0 || c < 0 || a >= je || i >= leute.length ? null : i; },
    beginn: (i) => { onStand?.({ art: "gruppenfoto", drin: stand.drin.map((f, j) => (j === i ? 1 - f : f)) }); return false; },
  });
  const blitz = t === null ? 0 : t < 0.12 ? t / 0.12 : Math.max(0, 1 - (t - 0.12) / 0.2), da = t === null ? 0 : teil(t, 0.36, 0.95);
  return (
    <div className="knb knb-gruppenfoto" style={masse(B / 40, (H + 2) / 40, spielt || imSpiel ? FUSS : 0)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 -1 ${B} ${H + 2}`} role="group" aria-label={`${leute.length} Leute, ${zahl} auf dem Foto.`} {...zeiger}>
        {leute.map((p, i) => {
          const an = stand.drin[i] === 1, x = (i % je) * kb, y = Math.floor(i / je) * KH;
          return (
            <g key={i} transform={`translate(${x} ${y})`} className={"platz" + (an ? " an" : "")}>
              <rect {...(spielt ? feld(i) : {})} className="feld" x={2} y={2} width={kb - 4} height={KH - 4} rx={9} aria-label={`${MERKMALE.slice(0, merkmale).map((m, k) => ((p >> k) & 1 ? m.mit : m.ohne)).join(", ")}, ${an ? "auf dem Foto" : "nicht auf dem Foto"}`} aria-pressed={an} />
              <g transform={`translate(${kb / 2} ${KH / 2 + 0.5})`}><Person merkmal={p} i={i} /></g>
              {an && <g className="haken" transform={`translate(${kb - 11} 11)`}><circle r={7.5} /><path d="M-3.4 .2L-1 2.8L3.6-2.6" /></g>}
            </g>
          );
        })}
        {paare(merkmale).map(([z, s], n) => {
          const tafel = tafelVon(leute, stand.drin, [z, s]), links = drei ? 1 + n * 124 : 63, b = drei ? 116 : 240, kopf = drei ? 34 : 46, sp = drei ? (b - kopf) / 2 : 64;
          return (
            <g key={n} transform={`translate(${links} ${oben})`} className="tafel">
              {t === null ? <>
                <Zeichen k={s} x={kopf + sp / 2} y={16} /><Zeichen k={s} ohne x={kopf + sp * 1.5} y={16} />
                {[0, 1].map((r) => <g key={r}>
                  <Zeichen k={z} ohne={r === 1} x={16} y={52 + r * 34} />
                  {[0, 1].map((c) => <g key={c}><rect className="zelle" x={kopf + c * sp} y={35 + r * 34} width={sp} height={34} /><text x={kopf + (c + 0.5) * sp} y={52.5 + r * 34}>{tafel[r * 2 + c]}</text></g>)}
                  {!drei && <text className="summe" x={kopf + 2 * sp + 32} y={52.5 + r * 34}>{tafel[r * 2] + tafel[r * 2 + 1]}</text>}
                </g>)}
              </> : <g style={{ opacity: Math.min(1, da * 4) }}>
                {/* Kopf: welcher Anteil gemessen wird */}
                <Zeichen k={s} x={(drei ? 34 : -20) + (drei ? 41 : 160)} y={15} />
                {[0, 1].map((r) => {
                  const mit = tafel[r * 2], alle = mit + tafel[r * 2 + 1], x0 = drei ? 34 : -20, w = drei ? 82 : 232, y0 = 34 + r * 37;
                  return <g key={r}><Zeichen k={z} ohne={r === 1} x={x0 - 18} y={y0 + (drei ? 14 : 13)} />
                    <rect className="leer" x={x0} y={y0} width={w} height={drei ? 15 : 26} rx={3} />{alle > 0 && <rect className="voll" x={x0} y={y0} width={(w * mit * da) / alle} height={drei ? 15 : 26} />}<rect className="kante" x={x0} y={y0} width={w} height={drei ? 15 : 26} rx={3} />
                    <text className="anteil" x={drei ? x0 + w / 2 : x0 + w + 40} y={y0 + (drei ? 25 : 14)}>{mit} von {alle}</text></g>;
                })}
              </g>}
            </g>
          );
        })}
        {blitz > 0 && <rect className="blitz" y={-1} width={B} height={oben} style={{ opacity: blitz * 0.85 }} />}
      </svg>
      {(spielt || imSpiel) && <p className={"knb-noch fussnote" + (spielt ? "" : " aus")}>{genau ? `${zahl} von ${genau} Leuten auf dem Foto` : `${zahl} ${zahl === 1 ? "Person" : "Leute"} auf dem Foto`}</p>}
    </div>
  );
}
