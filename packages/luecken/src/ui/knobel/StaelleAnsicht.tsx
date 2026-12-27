// Ställe: Tier unten antippen, dann den Stall, oder ziehen. Die Sorte bleibt gewählt, bis keins mehr draußen ist. Ein Tier im Stall antippen schickt es
// zurück, Ziehen bringt es in einen anderen Stall. Über dem Zaun die Köpfe, darunter die Beine. Nach „Prüfen“ wird gezählt, erst Köpfe, dann Beine.
import { useState, type CSSProperties } from "react";
import { BEINE, beine, draussenVor, koepfe, ORTE, schickeTier, TIERE, type StaelleBrett } from "../../content/knobel/art-staelle";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZiehen } from "./useZiehen";
import { Tier } from "./Tiere";
import "./staelle.css";

/** halbe Breite je Tier */
const HALB = [20, 22, 28, 35];
/** Tiere einer Sorte hintereinander: Zeichenfläche 100 breit; bei vielen rücken sie zusammen */
function Herde({ sorte, n, takt, hebt }: { sorte: number; n: number; takt?: number; hebt?: number }) {
  const g = sorte === 3 && n > 2 ? 0.86 : sorte === 1 ? 0.9 : 1, eng = n > 1 ? Math.min(20, (98 - 2 * HALB[sorte] * g) / (n - 1)) : 0, x0 = 50 - (eng * (n - 1)) / 2;
  return <>{Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(${x0 + i * eng} ${(i % 2 ? -7 : 0) - (hebt ? Math.abs(Math.sin(hebt * 9 + i)) * 9 : 0) + 88 * (1 - g)}) scale(${g})`}><Tier sorte={sorte} takt={takt === undefined ? 0 : Math.sin(takt * 40 + i * 1.7)} /></g>)}</>;
}

export default function StaelleAnsicht({ brett, stand, onStand }: BrettProps<StaelleBrett>) {
  const spielt = !!onStand, aussen = draussenVor(brett, stand), sorten = [0, 1, 2, 3].filter((k) => brett.tiere[k] > 0), n = brett.staelle;
  const [wahl, setWahl] = useState<number | null>(null), sorte = wahl !== null && spielt && aussen[wahl] > 0 ? wahl : null;
  const schicke = (k: number, von: number, nach: number) => { const neu = schickeTier(brett, stand, k, von, nach); if (neu) onStand?.(neu); };
  // Stücknummer: 10 · (Stall + 1) + Sorte, draußen 0
  const griff = useZiehen(spielt, ({ stueck, fach }) => { const von = Math.floor(stueck / 10) - 1, k = stueck % 10; if (fach === null || fach === 9) { if (von >= 0) schicke(k, von, -1); } else schicke(k, von, fach); });
  const t = useAblauf(), lage = useLage(), lauft = t !== null && t < 1, zk = lauft ? teil(t, 0.02, 0.4) : 1, zb = lauft ? teil(t, 0.42, 0.86) : 1, froh = lage.geloest && lauft && t > 0.86;
  const name = (k: number, zahl: number) => `${zahl} ${TIERE[k][zahl === 1 ? 0 : 1]}`;
  return (
    <div className={`knb knb-staelle n${n}` + (sorte !== null ? " waehlt" : "")} style={masse(6.1, 6.6)}>
      <div className="sl-reihe">
        {stand.staelle.map((st, i) => (
          <div key={i} className={"sl-stall" + (griff.zug?.fach === i ? " ueber" : "")} data-fach={i} onClick={spielt ? griff.klick(() => { if (sorte !== null) schicke(sorte, -1, i); }) : undefined}>
            <svg className="sl-dach" viewBox="0 0 200 34" preserveAspectRatio="none" aria-hidden="true"><path d="M2,33L100,3L198,33Z" /></svg>
            {spielt && <button type="button" className="sl-rein" data-keep-enter disabled={sorte === null} aria-label={`Stall ${ORTE(n)[i]}: ${koepfe(st)} Köpfe, ${beine(st)} Beine${sorte === null ? "" : `. ${TIERE[sorte][0]} hineinschicken`}`} onClick={(e) => { e.stopPropagation(); if (sorte !== null) schicke(sorte, -1, i); }} />}
            <div className="sl-boxen" style={{ "--reihen": Math.ceil(sorten.length / 2) } as CSSProperties}>
              {sorten.map((k) => {
                const zahl = st[k], bild = (
                  <svg viewBox="0 0 100 100" aria-hidden="true">
                    <Herde sorte={k} n={zahl} takt={lauft && zb > 0 && zb < 1 ? t : undefined} hebt={lauft && zk > 0 && zk < 1 ? zk : froh ? t : undefined} />
                    <g className="zaun"><path d="M0,59H100V67H0Z" />{[8, 30, 52, 74, 96].map((x) => <path key={x} d={`M${x - 4},53l4,-4l4,4V73h-8Z`} />)}</g>
                    {zahl > 1 && <g className="mal"><rect x={66} y={74} width={34} height={25} rx={9} /><text x={83} y={87}>{zahl}</text></g>}
                  </svg>
                );
                if (!zahl || !spielt) return <span key={k} className={"sl-box" + (zahl ? "" : " frei")} role="img" aria-label={zahl ? name(k, zahl) : `kein ${TIERE[k][0]}`}>{bild}</span>;
                return <button key={k} type="button" className="sl-box" data-keep-enter style={griff.stil(10 * (i + 1) + k)} aria-label={`${name(k, zahl)} im Stall ${ORTE(n)[i]}, eins zurückschicken`} {...griff.greife(10 * (i + 1) + k)} onClick={(e) => { e.stopPropagation(); griff.klick(() => { schicke(k, i, -1); setWahl(null); })(); }}>{bild}</button>;
              })}
            </div>
            <dl className="sl-zahlen">
              <div className={lauft && zk < 1 ? "jetzt" : ""}><dt>Köpfe</dt><dd>{Math.round(koepfe(st) * zk)}</dd></div>
              <div className={lauft && zk === 1 && zb < 1 ? "jetzt" : ""}><dt>Beine</dt><dd>{Math.round(beine(st) * zb)}</dd></div>
            </dl>
          </div>
        ))}
      </div>
      <div className="sl-vorrat" data-fach={9} role="group" aria-label="Tiere draußen">
        {sorten.map((k) => {
          const zahl = aussen[k], inhalt = <><svg viewBox="8 0 84 96" aria-hidden="true"><Tier sorte={k} x={50} /></svg><span className="sl-wort"><b>{zahl}×</b><i>{BEINE[k]} Beine</i></span></>;
          return spielt && zahl
            ? <button key={k} type="button" className={"sl-tier" + (sorte === k ? " gewaehlt" : "")} data-keep-enter aria-pressed={sorte === k} aria-label={`${name(k, zahl)} draußen, je ${BEINE[k]} Beine`} {...griff.greife(k)} onClick={griff.klick(() => setWahl(sorte === k ? null : k))}><span className="sl-zieh" style={griff.stil(k)}>{inhalt}</span></button>
            : <span key={k} className={"sl-tier" + (zahl ? "" : " aus")} role="img" aria-label={`${zahl ? name(k, zahl) : `kein ${TIERE[k][0]}`} draußen, je ${BEINE[k]} Beine`}><span className="sl-zieh">{inhalt}</span></span>;
        })}
      </div>
    </div>
  );
}
