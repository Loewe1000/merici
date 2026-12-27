// Ansicht der Brettart „floh“: Landepunkte antippen oder ziehen, dazwischen gestrichelte Bögen. Merkpunkte sind Notizen und zählen nie. Nach „Prüfen“
// hüpft der Floh los, an jedem Bogen erscheint die Länge; beim ersten Sprung, der nicht geht, bleibt er stehen.
import { useEffect, useState } from "react";
import { gleicherPunkt, type Punkt, type Zelle } from "../../content/knobel";
import { FLOH_MERKPUNKTE, flohPatzer, istRundweg, type FlohBrett, type FlohStand } from "../../content/knobel/art-floh";
import { laengenQuadrat, laengeText } from "../../content/knobel/laengen";
import { Ebene, Gitter } from "./Ebene";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { amBogen, massstab, Schild, schildMasse, schildOrte } from "./GitterTeile";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen } from "./SetzenBilder";
import type { BrettProps } from "./typen";
import "./floh.css";

function Melde({ was, an }: { was: string | null; an: (was: string | null) => void }) { useEffect(() => { an(was); }, [was, an]); return null; }

export default function FlohAnsicht({ brett, stand, onStand }: BrettProps<FlohBrett>) {
  const { xMax, yMax, start, ziel } = brett, flaeche = { xMin: 0, xMax, yMin: 0, yMax, rand: 0.74 }, { punkte, merk } = stand, [hinweis, sag] = useHinweis(JSON.stringify([punkte, merk])), t = useAblauf(), { ablauf } = useLage(), [merken, setMerken] = useState(false), [gewaehlt, setGewaehlt] = useState<string | null>(null);
  const weg: Zelle[] = [start, ...punkte], n = punkte.length, ok = ablauf?.status === "ok", patzer = t !== null && !ok ? flohPatzer(brett, punkte) : null, zahl = patzer ? patzer.i + 1 : n;
  const f = t === null ? 0 : Math.max(0, Math.min(zahl, ((t - 0.04) / 0.9) * zahl)), im = Math.max(0, Math.min(zahl - 1, Math.floor(f))), sprung = teil(f - im, 0.05, 0.75);
  const gib = (neu: Partial<FlohStand>, mit?: boolean) => onStand?.({ art: "floh", punkte, merk, ...neu }, mit);
  const tippe = (p: Punkt) => {
    const z: Zelle = [p[0], p[1]];
    if (merken) { const weniger = merk.filter((q) => !gleicherPunkt(p, q)); if (weniger.length < merk.length) gib({ merk: weniger }); else if (merk.length < FLOH_MERKPUNKTE) gib({ merk: [...merk, z] }); }
    else if (n >= brett.spruenge) sag(`Alle ${brett.spruenge} Sprünge sind gesetzt. Zieh einen Punkt weiter oder tippe ihn an.`);
    else gib({ punkte: [...punkte, z] });
  };
  /** Bogen von a nach b, nach oben gewölbt, am oberen Rand so flach, dass er im Bild bleibt */
  const bauch = (a: Punkt, b: Punkt): Punkt => {
    let y = (a[1] + b[1]) / 2 + 0.55 + 0.12 * Math.abs(a[0] - b[0]);
    const scheitel = (m: number) => (m <= Math.max(a[1], b[1]) ? 0 : (m * m - a[1] * b[1]) / (2 * m - a[1] - b[1]));
    while (scheitel(y) > yMax + 0.36) y -= 0.05;
    return [(a[0] + b[0]) / 2, y];
  };
  const auf = (a: Punkt, b: Punkt, s: number): Punkt => { const m = bauch(a, b); return [0, 1].map((i) => (1 - s) ** 2 * a[i] + 2 * s * (1 - s) * m[i] + s * s * b[i]) as unknown as Punkt; };
  const floh: Punkt = t === null || !n ? start : auf(weg[im], weg[im + 1], sprung), gw = gewaehlt !== null && punkte[Number(gewaehlt)] ? Number(gewaehlt) : null, rund = istRundweg(brett);
  const besucht = (p: Punkt) => punkte.some((q) => gleicherPunkt(p, q)), text = (l: readonly (readonly number[])[]) => l.map((p) => p.join(" | ")).join(", ");
  const wort = merken ? "Merkpunkte zählen nicht als Sprung." : gw !== null ? "Tippe auf die neue Stelle." : n === 0 ? "Tippe an, wo der Floh landet." : n < brett.spruenge ? `Wohin geht der ${n + 1}. Sprung?` : "Ziehen verschiebt einen Punkt.";
  return (
    <MitFuss
      klasse="knb-gitterbrett knb-floh" spielt={!!onStand} hinweis={hinweis}
      mehr={<><p className="knb-noch">{wort}</p>{gw !== null && !merken ? <button type="button" className="knb-wegknopf" onClick={() => gib({ punkte: punkte.filter((_, i) => i !== gw) })}>Wegnehmen</button> : <button type="button" className={"knb-wahl" + (merken ? " an" : "")} aria-pressed={merken} onClick={() => setMerken(!merken)} data-keep-enter>Merken</button>}</>}
      feld={
        <Ebene
          flaeche={flaeche} erlaubt={{ gitter: 1 }} spielt={!!onStand} fuss={FUSS} zeigeGriffe={false} onTipp={tippe}
          griffe={onStand && !merken ? punkte.map((p, i) => ({ id: String(i), bei: p, name: `Landung ${i + 1}`, erlaubt: { gitter: 1, ausser: (q: Punkt) => punkte.some((r, k) => k !== i && gleicherPunkt(q, r)) } })) : []}
          onGriff={(id, nach, mit) => gib({ punkte: punkte.map((p, i): Zelle => (i === Number(id) ? [nach[0], nach[1]] : p)) }, mit)}
          name={`Gitter mit x von 0 bis ${xMax} und y von 0 bis ${yMax}. Floh bei ${start.join(" | ")}, Haus ${rund ? "auch dort" : `bei ${ziel.join(" | ")}`}.${brett.blumen.length ? ` Blumen bei ${text(brett.blumen)}.` : ""}${brett.pfuetzen.length ? ` Pfützen bei ${text(brett.pfuetzen)}.` : ""} Landungen: ${text(punkte) || "noch keine"}.${merk.length ? ` Gemerkt: ${text(merk)}.` : ""}`}
        >
          {({ px, gewaehlt: g, zieht }) => {
            const k = massstab(px, 40), an = g ?? zieht;
            // Strecken durch den Scheitel der Bögen, damit die Schilder auf den Linien liegen
            const orte = t === null ? [] : schildOrte(punkte.slice(0, zahl).map((b, i) => amBogen(weg[i], auf(weg[i], b, 0.5), b)), punkte.slice(0, zahl).map((b, i) => schildMasse(laengeText(laengenQuadrat(weg[i], b)), k, 14)), [...weg, ...brett.blumen, ziel].map((bei) => ({ bei, b: 24 * k, h: 24 * k })), { xMin: -0.4, xMax: xMax + 0.6, yMin: -0.3, yMax: yMax + 0.7 }, 60 * k);
            return (
              <>
                <Melde was={g} an={setGewaehlt} />
                <Gitter flaeche={flaeche} />
                <Achsen xMax={xMax} yMax={yMax} px={px} />
                {brett.pfuetzen.map((p) => <g key={p.join()} className="pfuetze" transform={`translate(${p[0]} ${-p[1]}) scale(${k})`}><path d="M-14 1C-15 -7 -6 -10 0 -8C6 -11 15 -6 14 1C15 8 5 10 -1 8C-7 11 -14 8 -14 1Z" strokeWidth={1.4} /><path className="glanz" d="M-7 -3C-4 -5 0 -5 3 -4" strokeWidth={1.8} /></g>)}
                <g className="haus" transform={`translate(${ziel[0]} ${-ziel[1]}) scale(${k})`}><path className="mauer" d="M-10 13V-2H10V13Z" strokeWidth={1.4} /><path className="dach" d="M-14 -1L0 -14L14 -1Z" strokeWidth={1.4} /><path className="tuer" d="M-3.5 13V4H3.5V13Z" /></g>
                {brett.blumen.map((p) => { const da = besucht(p); return <g key={p.join()} className={"blume" + (da ? " da" : "")} transform={`translate(${p[0]} ${-p[1]}) scale(${k})`}>{[0, 72, 144, 216, 288].map((w) => <ellipse key={w} cx={0} cy={-8.2} rx={4.8} ry={6} transform={`rotate(${w})`} strokeWidth={1.2} />)}<circle r={4.6} strokeWidth={1} /></g>; })}
                {merk.map((p) => <path key={p.join()} className="merkpunkt" transform={`translate(${p[0]} ${-p[1]}) scale(${k})`} d="M0 -8L8 0L0 8L-8 0Z" strokeWidth={2.4} />)}
                {punkte.map((b, i) => {
                  const a = weg[i], m = bauch(a, b), schlecht = patzer?.i === i && f >= i + 0.75, fertig = t !== null && f >= i + 0.75;
                  return <path key={i} className={"bogen" + (schlecht ? " schlecht" : fertig ? " gut" : "")} d={`M${a[0]} ${-a[1]}Q${m[0]} ${-m[1]} ${b[0]} ${-b[1]}`} strokeWidth={(fertig ? 3.4 : 2.6) * k} strokeDasharray={fertig && !schlecht ? undefined : `${6 * k} ${5 * k}`} />;
                })}
                {punkte.map((p, i) => <g key={i} className={"marke" + (an === String(i) ? " wahl" : "")} transform={`translate(${p[0]} ${-p[1]}) scale(${k})`}>{an === String(i) && <circle r={16} strokeWidth={2.4} strokeDasharray="5 4" />}<circle className="punkt" r={10} strokeWidth={1.8} /><text y={0.5} fontSize={13}>{i + 1}</text></g>)}
                {t !== null && punkte.map((b, i) => i < zahl && f >= i + 0.75 && <Schild key={i} text={laengeText(laengenQuadrat(weg[i], b))} bei={orte[i]} k={k} g={14} klasse={patzer?.i === i ? "rot" : ""} />)}
                <g className="tier" transform={`translate(${floh[0]} ${-floh[1]}) scale(${k}) translate(0 ${t === null && rund ? -17 : -11})`}>
                  <path className="bein" d="M-4 5L-9 1L-10 9M2 5L6 2L8 9" strokeWidth={2} /><ellipse cx={-1} cy={1} rx={8.5} ry={6.4} strokeWidth={1.4} /><circle cx={7} cy={-3} r={4.6} strokeWidth={1.4} /><circle className="auge" cx={8.4} cy={-3.8} r={1.5} /><path className="bein" d="M8 -7L11 -11M5 -7L6 -12" strokeWidth={1.4} />
                </g>
              </>
            );
          }}
        </Ebene>
      }
    />
  );
}
