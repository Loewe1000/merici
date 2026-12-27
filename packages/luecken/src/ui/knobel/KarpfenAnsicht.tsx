// Form „karpfen“ des Zahlenbretts: oben der Teich mit Korb, darunter die Säulen mit dem Zuwachs im Winter, unten je Herbst ein Zähler für den Fang.
// Marken über den Säulen zeigen, welche Säule in welchem Winter dran ist. Nach „Prüfen“ laufen die Jahre ab: Karpfen springen in den Korb, junge kommen dazu.
import type { ZahlenBrett } from "../../content/knobel";
import { faengeVon, jahreVon } from "../../content/knobel/form-karpfen";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { Stufen, useFeldwahl, Zeichnung } from "./ZahlenPult";
import "./karpfen.css";

/** „1“, „2–4“, „1, 3“ */
const nummern = (l: readonly number[]): string => { const out: string[] = []; for (let i = 0; i < l.length; i++) { let k = i; while (l[k + 1] === l[k] + 1) k++; out.push(k > i + 1 ? `${l[i]}–${l[k]}` : k > i ? `${l[i]}, ${l[k]}` : `${l[i]}`); i = k; } return out.join(", "); };

export default function KarpfenAnsicht({ brett, stand, onStand, imSpiel, stellen }: BrettProps<ZahlenBrett>) {
  const k = brett.karpfen!, platz = k.zuwachs.length - 1, n = brett.felder.length, t = useAblauf(), wahl = useFeldwahl(brett, stand, onStand), zeigt = !!onStand || !!imSpiel, { jahre, zuviel } = jahreVon(k, faengeVon(stand));
  // ---- welches Jahr läuft, wie weit ist es ----
  const uhr = t === null ? null : Math.min(jahre.length - 1e-6, (t / 0.95) * jahre.length), lauf = uhr === null ? -1 : Math.floor(uhr), weit = t === null ? 0 : t >= 0.95 ? 1 : uhr! - lauf, fertig = t === 1;
  const jetzt = lauf >= 0 ? jahre[lauf] : null, halt = jetzt !== null && jetzt.rest < 0, korb = jahre.slice(0, Math.max(0, lauf)).reduce((a, j) => a + j.fang, 0);
  /** Karpfen im Bild: Nummer und wie weit er im Korb (0 bis 1) oder schon da ist */
  const da = jetzt ? jetzt.da : k.start, faengt = jetzt && !halt ? jetzt.fang : 0, neu = jetzt ? jetzt.dazu : 0;
  const imKorb = (i: number) => (i < da - faengt ? 0 : teil(weit, 0.04 + (0.2 * (i - (da - faengt))) / Math.max(1, faengt), 0.3 + (0.2 * (i - (da - faengt))) / Math.max(1, faengt)));
  const drin = korb + (jetzt ? Array.from({ length: faengt }, (_, i) => da - faengt + i).filter((i) => imKorb(i) > 0.9).length : 0);
  /** vor dem Ablauf zeigt der Korb die geplante Summe */
  const geplant = faengeVon(stand).reduce((a, x) => a + x, 0);
  // ---- Marken über den Säulen ----
  const gruppen = new Map<number, number[]>();
  jahre.forEach((j, i) => { if (j.rest >= 0 && i < n - 1) gruppen.set(j.rest, [...(gruppen.get(j.rest) ?? []), i + 1]); });
  const hoechster = Math.max(...k.zuwachs);
  return (
    <div className="knb knb-mitpult knb-karpfen">
      <Zeichnung lesen={250} start={{ b: 360, h: 210 }} name={`Teich mit ${da} Karpfen. Zuwachs im Winter bei 0 bis ${platz} Karpfen: ${k.zuwachs.join(", ")}.${jetzt ? ` Im Korb: ${drin}.` : ` Geplant sind zusammen ${geplant}.`}`}>
        {({ b, h }) => {
          const f = Math.max(1, Math.min(1.9, b / 420, h / 250)), th = Math.max(56, Math.min(h * 0.34, 220)), kb = Math.min(th * 1.05, b * 0.2), tb = b - kb - 8;
          // Plätze im Teich
          const reihen = Math.max(2, Math.round(Math.sqrt((platz * th) / (tb * 0.62)))), spalten = Math.ceil(platz / reihen), fx = (tb - 18 * f) / spalten, fy = (th - 12 * f) / reihen, g = Math.min(fx / 27, fy / 15.5);
          const ort = (i: number): [number, number] => { const p = (i * 11 + 4) % (reihen * spalten), s = p % spalten, r = Math.floor(p / spalten); return [9 * f + fx * (s + 0.5 + 0.1 * Math.sin(i * 5.1)), 6 * f + fy * (r + 0.5 + 0.1 * Math.cos(i * 3.7))]; };
          const wende = (i: number) => (i % 3 === 1 ? -1 : 1), kx = tb + 8 + kb / 2, ky = th * 0.62;
          // Säulen
          const x0 = 4, y1 = th + 24 * f, spuren = 2, y2 = y1 + spuren * 18 * f + 14 * f, y0 = h - 33 * f, cw = (b - 2 * x0) / (platz + 1), X = (m: number) => x0 + cw * (m + 0.5), Y = (w: number) => y0 - ((y0 - y2) * w) / hoechster, jeder = cw >= 21 * f ? 1 : 2, ziff = Math.min(13.5 * f, cw * 0.86);
          const ende: number[] = [], marken = [...gruppen].sort((p, q) => p[0] - q[0]).map(([rest, l]) => { const text = nummern(l), breite = Math.max(18 * f, (text.length * 7 + 11) * f), x = Math.min(b - 2 - breite / 2, Math.max(2 + breite / 2, X(rest))); let s = 0; while (s < spuren - 1 && (ende[s] ?? -1) > x - breite / 2 - 2) s++; ende[s] = x + breite / 2; return { rest, l, text, breite, x, y: y1 + (spuren - 1 - s) * 18 * f + 9 * f }; });
          return (
            <g>
              <rect className="wasser" x={1} y={1} width={tb - 2} height={th - 2} rx={16 * f} />
              <path className="welle" strokeWidth={1.6 * f} d={[0.18, 0.5, 0.8].map((u, i) => `M${tb * u} ${th * [0.86, 0.14, 0.9][i]}q${5 * f} ${-4 * f} ${10 * f} 0t${10 * f} 0`).join("")} />
              <Korb x={kx} y={ky} g={kb / 62} />
              {Array.from({ length: da }, (_, i) => { const [x, y] = ort(i), u = imKorb(i); return u >= 1 ? null : <Fisch key={i} x={x + (kx - x) * u} y={y + (ky - 6 * f - y) * u - Math.sin(Math.PI * u) * th * 0.35} g={g * (1 - 0.35 * u)} um={u > 0 ? 1 : wende(i)} dreh={u > 0 ? 40 * u : 6 * Math.sin(i * 2.3 + (uhr ?? 0) * 4)} />; })}
              {neu > 0 && Array.from({ length: neu }, (_, i) => { const u = teil(weit, 0.55 + (0.25 * i) / neu, 0.72 + (0.25 * i) / neu); if (u <= 0) return null; const [x, y] = ort(jetzt!.rest + i); return <Fisch key={`n${i}`} x={x} y={y} g={g * u} um={wende(jetzt!.rest + i)} dreh={0} jung={weit < 1} />; })}
              <text className="korbzahl" x={kx} y={ky + kb * 0.17} fontSize={Math.max(16, kb * 0.3)}>{jetzt ? drin : geplant}</text>
              {halt && <g className="schild" transform={`translate(${tb / 2} ${th / 2})`}><rect x={-62 * f} y={-15 * f} width={124 * f} height={30 * f} rx={9 * f} /><text fontSize={15 * f}>{da === 1 ? "nur 1 ist da" : `nur ${da} sind da`}</text></g>}
              <text className="titel" x={x0} y={th + 13 * f} fontSize={13 * f}>So viele kommen im Winter dazu</text><text className="titel rechts" x={b - x0} y={th + 13 * f} fontSize={13 * f}>zusammen</text>
              {k.zuwachs.map((w, m) => {
                const an = gruppen.has(m), hier = jetzt && !halt && lauf < n - 1 && jetzt.rest === m && weit > 0.5 && !fertig;
                return (
                  <g key={m} className={`saeule${an ? " an" : ""}${hier ? " hier" : ""}`}>
                    <rect x={X(m) - cw * 0.41} y={Y(w)} width={cw * 0.82} height={y0 - Y(w)} rx={Math.min(3, cw * 0.15)} />
                    <text x={X(m)} y={Y(w) - ziff * 0.62} fontSize={ziff}>{w}</text>
                    {m % jeder === 0 && <text className="unten" x={X(m)} y={y0 + 10 * f} fontSize={Math.min(12.5 * f, cw * jeder * 0.6)}>{m}</text>}
                  </g>
                );
              })}
              <path className="achse" d={`M${x0} ${y0}H${b - x0}`} strokeWidth={1.4 * f} />
              <text className="titel rechts" x={b - x0} y={h - 8 * f} fontSize={13 * f}>Karpfen, die nach dem Angeln übrig sind</text>
              {marken.map((m) => <g key={m.rest} className="marke"><path d={`M${X(m.rest)} ${m.y + 8 * f}V${Y(k.zuwachs[m.rest]) - ziff * 1.2}`} strokeWidth={1.5 * f} /><rect x={m.x - m.breite / 2} y={m.y - 8.5 * f} width={m.breite} height={17 * f} rx={8.5 * f} /><text x={m.x} y={m.y + 0.5} fontSize={12.5 * f}>{m.text}</text></g>)}
            </g>
          );
        }}
      </Zeichnung>
      {zeigt && <div className={`kpf-jahre n${n}`} role="group" aria-label="Fang je Herbst">
        {brett.felder.map((_, i) => { const j = jahre[i], zuviele = zuviel === i, hier = stellen?.some(([s]) => s === i); return (
          <div key={i} className={`zelle${zuviele ? " zuviel" : ""}${hier ? " markiert" : ""}${lauf === i && !fertig ? " laeuft" : ""}`}>
            <small><b>{i + 1}</b><span>{j ? `${j.da} da` : "?"}</span></small>
            <Stufen name={`${i + 1}. Herbst`} wahl={wahl} feld={i} zeigt aus={!onStand}><strong role="img" aria-label={`${i + 1}. Herbst: ${stand.texte[i]} geangelt`}>{stand.texte[i]}</strong></Stufen>
            <small className="uebrig">{!j ? "?" : j.rest < 0 ? "zu viele" : `${j.rest} übrig`}</small>
          </div>
        ); })}
      </div>}
    </div>
  );
}

function Fisch({ x, y, g, um, dreh, jung }: { x: number; y: number; g: number; um: number; dreh: number; jung?: boolean }) {
  return <g className={"fisch" + (jung ? " jung" : "")} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(g * um).toFixed(3)} ${g.toFixed(3)}) rotate(${dreh.toFixed(1)})`}><path d="M-7 0L-13 -5Q-11 0 -13 5Z" /><path d="M-8 0Q-2 -7 6 -4.4Q11 -2.6 12 0Q11 2.6 6 4.4Q-2 7 -8 0Z" /><path className="linie" d="M4.4 -4Q2.4 0 4.4 4M-1 -5.2L-3.4 -7.4M-4 0H1.4" /><circle cx={8} cy={-1.2} r={1.1} /></g>;
}
const Korb = ({ x, y, g }: { x: number; y: number; g: number }) => <g className="korb" transform={`translate(${x} ${y}) scale(${g})`}><path className="henkel" d="M-23 -10C-23 -42 23 -42 23 -10" /><path d="M-28 -10H28L22 24H-22Z" /><path className="geflecht" d="M-26.6 -2H26.6M-23.4 16H23.4" /></g>;
