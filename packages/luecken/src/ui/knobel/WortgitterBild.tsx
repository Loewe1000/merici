// Über dem Gitter: Nach „Prüfen“ läuft eine Schlange alle Lesewege nacheinander ab, darunter zählt ein Zähler mit. Bei Tipp 3 ist ein Feld eingerahmt.
import { wegeIm } from "../../content/knobel/bild-wortgitter";
import type { KartenBildProps } from "./ansichten";
import { useAblauf, useLage } from "./lage";
import "./wortgitter.css";

export default function WortgitterBild({ bild, b, h, ort, v }: KartenBildProps<"wortgitter">) {
  const t = useAblauf(), { tipps = 0, geloest } = useLage(), s = bild.schritt * 100, W = b * 100, H = h * 100, mitte = (i: number): [number, number] => [((i % bild.spalten) + 0.5) * s, (Math.floor(i / bild.spalten) + 0.5) * s];
  const alle = t === null ? [] : bild.worte.flatMap((w, nr) => wegeIm(v, w, bild.spalten).map((weg) => ({ nr, weg })));
  // jeder Weg bekommt gleich viel Zeit; am Ende steht nur noch die Zahl da
  const lauft = t !== null && t < 1 && alle.length > 0, bei = lauft ? Math.min(alle.length - 1e-6, (t / 0.95) * alle.length) : 0, k = Math.floor(bei), weit = lauft ? Math.min(1, (bei - k) * 1.35) : 0;
  const fertig = (nr: number) => (t === null ? null : lauft ? alle.slice(0, k + (weit >= 1 ? 1 : 0)).filter((q) => q.nr === nr).length : alle.filter((q) => q.nr === nr).length);
  const jetzt = lauft ? alle[k] : null, punkte = jetzt ? jetzt.weg.map(mitte) : [];
  const linie = (p: [number, number][]) => p.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join("");
  const teilstrecke = (): [number, number][] => { const n = (punkte.length - 1) * weit, g = Math.floor(n), rest = punkte.slice(0, g + 1); if (g < punkte.length - 1) { const [a, c] = [punkte[g], punkte[g + 1]]; rest.push([a[0] + (c[0] - a[0]) * (n - g), a[1] + (c[1] - a[1]) * (n - g)]); } return rest; };
  const strecke = jetzt ? teilstrecke() : [], kopf = strecke[strecke.length - 1], vor = strecke[strecke.length - 2] ?? kopf, dreh = kopf ? (Math.atan2(kopf[1] - vor[1], kopf[0] - vor[0]) * 180) / Math.PI : 0;
  const spuren = new Set(t === null ? [] : (lauft ? alle.slice(0, k) : alle).flatMap(({ nr, weg }) => weg.slice(1).map((q, i) => `${nr}|${Math.min(q, weg[i])}|${Math.max(q, weg[i])}`)));
  return (
    <svg className="knb-kbild kb-wortgitter" style={ort} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={bild.worte.map((w, nr) => `${w}: ${fertig(nr) ?? "Zahl der Wege erst nach dem Prüfen"}`).join(", ")}>
      {[...spuren].map((q) => { const [nr, a, c] = q.split("|").map(Number), [x1, y1] = mitte(a), [x2, y2] = mitte(c), um = bild.worte.length > 1 ? (nr ? 7 : -7) : 0, quer = Math.abs(y1 - y2) < 1; return <path key={q} className={`spur w${nr}`} d={`M${x1 + (quer ? 30 : um)},${y1 + (quer ? um : 30)}L${x2 - (quer ? 30 : -um)},${y2 - (quer ? -um : 30)}`} />; })}
      {jetzt && kopf && <g className={`schlange w${jetzt.nr}`}><path className="leib" d={linie(strecke)} /><path className="muster" d={linie(strecke)} /><g transform={`translate(${kopf[0]} ${kopf[1]}) rotate(${dreh})`}><path className="zunge" d="M20,0h12m0,0l6,-4m-6,4l6,4" /><ellipse className="kopf" cx={4} rx={19} ry={15} /><circle className="auge" cx={10} cy={-6} r={3.4} /><circle className="auge" cx={10} cy={6} r={3.4} /></g></g>}
      {tipps >= 3 && !geloest && <rect className="tipp" x={(bild.feld % bild.spalten) * s + 1} y={Math.floor(bild.feld / bild.spalten) * s + 1} width={s - 2} height={s - 2} rx={18} />}
      {bild.worte.map((w, nr) => { const n = fertig(nr), zwei = bild.worte.length > 1; return <g key={w} className={`zaehler w${nr}`} transform={`translate(${zwei ? W * (nr ? 0.79 : 0.21) : W / 2} ${H - 27})`}><text>{w}: {n === null ? "?" : n} {n === 1 ? "Weg" : "Wege"}</text></g>; })}
    </svg>
  );
}
