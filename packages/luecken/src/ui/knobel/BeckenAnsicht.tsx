// Durstige Krähe: Die Karten unten schalten je Stein weiter: draußen, flach, hochkant, draußen. Man kann sie auch ins Becken ziehen. Beim Planen sind die
// Steine nur gestrichelt, das Wasser bleibt stehen. Nach „Prüfen“ fallen sie der Reihe nach hinein, und das Wasser steigt bei jedem ein Stück.
import { useState, type CSSProperties } from "react";
import { masseVon, pegel, steinText, stelleStein, zuviel, breiteIm, type BeckenBrett, type Stein } from "../../content/knobel/art-becken";
import { alsZahl } from "../../content/knobel/bruch";
import { useHinweis } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZiehen } from "./useZiehen";
import "./becken.css";

const C = 100, WAND = 24, KRAEHE = 158;
/** Umriss eines Steins, unten links bei 0|0, nach oben negativ */
const umriss = (form: Stein[0], b: number, h: number) => (form === "D" ? `M0,0H${b * C}L0,${-h * C}Z` : `M0,0H${b * C}V${-h * C}H0Z`);

export default function BeckenAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<BeckenBrett>) {
  const spielt = !!onStand, zwei = brett.becken.length > 1, [wahl, setWahl] = useState(0), aktiv = zwei ? wahl : 0, [hinweis, sage] = useHinweis(JSON.stringify(stand.drin));
  const t = useAblauf(), einwand = t === null ? hinweis : null, lage = useLage(), N = stand.drin.length, TAKT = 0.82 / Math.max(1, N);
  const hochste = Math.max(...brett.steine.map(([, , q]) => q)) + 0.35, unten = 78, H = hochste * C + unten, boden = hochste * C;
  let x = WAND + 6;
  const orte = brett.becken.map(([b]) => { const ab = x; x += b * C + KRAEHE + WAND; return ab; }), WEIT = x - WAND - 2;
  /** Stein k des Stands: wie weit gefallen, wie weit hat er das Wasser gehoben */
  const fall = (k: number) => (t === null ? 0 : t === 1 ? 1 : Math.min(1, Math.max(0, (t - k * TAKT) / (TAKT * 0.55))) ** 2), hub = (k: number) => (t === null ? 0 : teil(t, (k + 0.45) * TAKT, (k + 1) * TAKT));
  const stehen = brett.becken.map(() => 0), plaetze = stand.drin.map(([n, b, h]) => { const [breit, hoch] = masseVon(brett.steine[n], h), ab = stehen[b]; stehen[b] += breit; return { n, b, h, breit, hoch, ab }; });
  const wasser = (i: number) => { if (t === null) return brett.becken[i][2]; let da = brett.becken[i][2]; stand.drin.forEach(([, b], k) => { if (b === i) da += (pegel(brett, stand.drin.slice(0, k + 1), i) - pegel(brett, stand.drin.slice(0, k), i)) * hub(k); }); return da; };

  const probiere = (nr: number, becken: number, lagen: number[]) => {
    for (const l of lagen) { const neu = stelleStein(brett, stand, nr, becken, l); if (neu) { onStand?.(neu); return; } }
    const frei = brett.becken[becken][0] - breiteIm(brett, stand.drin.filter(([k]) => k !== nr), becken);
    sage(`Zu breit, ${frei ? `nur noch ${frei} Kästchen` : "am Boden ist nichts mehr"} frei.`);
  };
  const tippe = (nr: number) => {
    const da = stand.drin.find(([k]) => k === nr), quadrat = brett.steine[nr][0] === "R" && brett.steine[nr][1] === brett.steine[nr][2];
    if (!da) probiere(nr, aktiv, quadrat ? [1] : [0, 1]); else if (da[2] || quadrat) onStand?.(stelleStein(brett, stand, nr, da[1], null)!); else probiere(nr, da[1], [1]);
  };
  const griff = useZiehen(spielt, ({ stueck, fach }) => { const da = stand.drin.find(([k]) => k === stueck); if (fach === null) { if (da) onStand?.(stelleStein(brett, stand, stueck, 0, null)!); } else { setWahl(fach); if (da?.[1] !== fach) probiere(stueck, fach, da ? [da[2], 1 - da[2]] : [0, 1]); } });
  const lang = Math.max(...brett.steine.map(([, , q]) => q)), uebrig = brett.steine.length - N;
  return (
    <div className="knb knb-becken" style={masse(WEIT / C, H / C, 122)}>
      <svg className="knb-svg" viewBox={`0 0 ${WEIT} ${H}`} role="group" aria-label={zwei ? "Zwei Becken mit Wasser" : "Becken mit Wasser"}>
        {brett.becken.map(([b, rand], i) => {
          const h = wasser(i), zu = alsZahl(zuviel(brett, stand.drin, i)), fertig = t === null ? 0 : teil(t, 0.84, 1), laeuftUeber = zu > 0 && t !== null && t > 0.82, X = orte[i], trinkt = zu === 0 && t !== null ? fertig : 0;
          return (
            <g key={i} transform={`translate(${X} ${boden})`} data-fach={i} className={"becken" + (zwei && aktiv === i && spielt ? " aktiv" : "") + (griff.zug?.fach === i ? " ueber" : "")} onClick={zwei && spielt ? () => setWahl(i) : undefined}>
              <rect className="luft" x={0} y={-boden + 4} width={b * C} height={boden - 4} />
              <g className="papier">{Array.from({ length: b + 1 }, (_, k) => <path key={`s${k}`} d={`M${k * C},0V${-rand * C}`} />)}{Array.from({ length: rand + 1 }, (_, k) => <path key={`w${k}`} d={`M0,${-k * C}H${b * C}`} />)}</g>
              <g className="oben">{Array.from({ length: b + 1 }, (_, k) => <path key={`s${k}`} d={`M${k * C},${-rand * C}V${-boden + 10}`} />)}{Array.from({ length: Math.floor(hochste) - rand }, (_, k) => <path key={`w${k}`} d={`M0,${-(rand + k + 1) * C}H${b * C}`} />)}</g>
              <rect className="wasser" x={0} y={-h * C} width={b * C} height={h * C} />
              {plaetze.map((p, k) => p.b === i && (
                <g key={p.n} transform={`translate(${p.ab * C} ${-(1 - (t === null ? 1 : fall(k))) * (boden + 40)})`} className={"stein" + (t === null ? " plan" : "")} opacity={t !== null && fall(k) === 0 ? 0 : 1}>
                  <path d={umriss(brett.steine[p.n][0], p.breit, p.hoch)} />
                </g>
              ))}
              <path className="spiegel" d={`M0,${-h * C}H${b * C}`} />
              <path className="randlinie" d={`M0,${-rand * C}H${b * C}`} />
              {/* Beschriftung über Wasser- und Randlinie */}
              {plaetze.map((p, k) => p.b === i && p.breit * p.hoch > 1 && (p.breit >= 2 || p.hoch >= 2) && (
                <g key={`t${p.n}`} transform={`translate(${p.ab * C} ${-(1 - (t === null ? 1 : fall(k))) * (boden + 40)})`} className={"stein" + (t === null ? " plan" : "")} opacity={t !== null && fall(k) === 0 ? 0 : 1}>
                  <text transform={brett.steine[p.n][0] === "D" ? `translate(${p.breit * 32} -36) scale(${p.breit < 3 ? 0.78 : 1})` : p.breit >= 2 ? `translate(${p.breit * 50} ${Math.abs(p.hoch * 50 - rand * C) < 45 ? 50 - rand * C : -p.hoch * 50})` : `translate(50 ${-p.hoch * 50}) rotate(-90)`}>{`${brett.steine[p.n][1]} × ${brett.steine[p.n][2]}`}</text>
                </g>
              ))}
              <path className="wand" d={`M${-WAND / 2},${-rand * C}V${WAND / 2}H${b * C + WAND / 2}V${-rand * C}`} />
              {laeuftUeber && <g className="schwall" opacity={fertig}><path d={`M-4,${-rand * C - 6}q-26,0 -24,60v60M${b * C + 4},${-rand * C - 6}q26,0 24,60v90`} /></g>}
              <text className="mass" x={(b * C) / 2} y={52}>{b}</text>
              <path className="masslinie" d={`M${(b * C) / 2 - (b > 9 ? 54 : 34)},52H8M${(b * C) / 2 + (b > 9 ? 54 : 34)},52H${b * C - 8}`} />
              <text className="mass" x={b * C + 74} y={-(rand * C) / 2 + 24}>{rand}</text>
              <path className="masslinie" d={`M${b * C + 74},${-(rand * C) / 2 + 60}V-4M${b * C + 74},${-(rand * C) / 2 - 14}V${-rand * C + 12}`} />
              <g transform={`translate(${b * C + 34} ${-rand * C - 4}) rotate(${-trinkt * 30})`}><Kraehe trinkt={trinkt} froh={lage.geloest && t === 1} /></g>
            </g>
          );
        })}
      </svg>
      {(spielt || imSpiel) && <div className={"be-zeile" + (einwand ? " hinweis" : "") + (spielt ? "" : " aus")} role="status">{einwand ? einwand.text : brett.alle ? `Steine übrig: ${uebrig}` : ""}</div>}
      <div className="be-karten" role="group" aria-label="Steine">
        {brett.steine.map((s, nr) => {
          const da = stand.drin.find(([k]) => k === nr), [b, h] = masseVon(s, da?.[2] ?? 0), klasse = "be-karte" + (da ? " drin" : ""), name = `${steinText(s)}, ${da ? `${da[2] || s[1] === s[2] ? "hochkant" : "flach"} im ${zwei ? (da[1] ? "rechten " : "linken ") : ""}Becken` : "draußen"}`;
          const bild = <><svg viewBox={`${-lang * C / 2 - 8} ${-lang * C - 8} ${lang * C + 16} ${lang * C + 16}`} aria-hidden="true"><path transform={`translate(${(-b * C) / 2} ${-(lang - h) * C / 2})`} d={umriss(s[0], b, h)} /></svg><b>{s[1]} × {s[2]}</b></>;
          return spielt
            ? <button key={nr} type="button" className={klasse} data-keep-enter aria-label={name} onClick={griff.klick(() => tippe(nr))} {...griff.greife(nr)}><span className="be-zieh" style={griff.stil(nr) as CSSProperties}>{bild}</span></button>
            : <span key={nr} className={klasse} role="img" aria-label={name}><span className="be-zieh">{bild}</span></span>;
        })}
      </div>
    </div>
  );
}
/** Krähe, Füße bei 0|0, schaut nach links ins Becken */
const Kraehe = ({ trinkt, froh }: { trinkt: number; froh: boolean }) => (
  <g className="kraehe">
    <path className="fuss" d="M-4,0V-24M12,0V-24M-14,0H4M2,0H20" />
    <path className="feder" d="M34,-34L92,-14L84,-34L98,-34L46,-68Z" />
    <path className="feder" d="M-26,-62Q-24,-20 8,-20Q48,-20 52,-52Q44,-84 4,-92Q-28,-94 -26,-62Z" />
    <path className="fluegel" d="M4,-66Q44,-66 62,-28Q24,-26 4,-66Z" />
    <g transform={`rotate(${-trinkt * 26} -6 -86)`}><circle className="feder" cx={-10} cy={-100} r={25} /><path className="schnabel" d="M-30,-112L-68,-97L-31,-90Z" /><circle className="augweiss" cx={-17} cy={-105} r={6.5} /><circle className="auge" cx={froh ? -17 : -19} cy={-105} r={3.2} /></g>
  </g>
);
