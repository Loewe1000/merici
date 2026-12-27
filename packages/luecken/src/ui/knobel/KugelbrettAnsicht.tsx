// Ansicht der Brettart „kugelbrett“: Nagel antippen macht daraus eine Weiche nach links, nach rechts, wieder einen Nagel. Nach „Prüfen“ fallen die
// Kugeln genau nach der Erwartung und stapeln sich in den Fächern, danach steht an jedem Nagel, wie viele vorbeikamen.
import { useMemo } from "react";
import { kugelWege, kugelZahlen, nagelOrt, type KugelbrettBrett } from "../../content/knobel/art-kugelbrett";
import { useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZellen } from "./zellenzug";
import "./kugelbrett.css";

const B = 366, K = 61;
export const kugelMasse = (reihen: number) => {
  const w = Math.min(76, (B - 4) / (reihen + 1)), v = [0, 0, 0, 58, 54, 46][reihen], je = reihen > 4 ? 5 : 4, d = Math.min(17, (w - 7) / je), oben = 44, fach = oben + (reihen - 1) * v + 30, tief = Math.ceil(2 ** reihen / je) * d + 5;
  return { w, v, d, je, oben, fach, tief, hoehe: fach + tief + 50 };
};
const WOHIN = ["Nagel", "Weiche nach links", "Weiche nach rechts"];

export default function KugelbrettAnsicht({ brett, stand, onStand, stellen }: BrettProps<KugelbrettBrett>) {
  const { reihen, ziel } = brett, { w, v, d, je, oben, fach, tief, hoehe } = kugelMasse(reihen), t = useAblauf(), { tipps = 0, ablauf } = useLage(), spielt = !!onStand, { naegel } = stand;
  const x = (r: number, k: number) => B / 2 + (k - r / 2) * w, y = (r: number) => oben + r * v, wege = useMemo(() => kugelWege(reihen, naegel), [reihen, naegel]), { nagel, fach: ist } = kugelZahlen(reihen, naegel), n = wege.length, fertig = t === 1;
  const wo = (px: number, py: number) => { let beste: number | null = null, nah = 34; naegel.forEach((_, i) => { const [r, k] = nagelOrt(i), weit = Math.hypot(px - x(r, k), py - y(r)); if (weit < nah) { nah = weit; beste = i; } }); return beste; };
  const { svg, zeiger, feld } = useZellen({ spalten: naegel.length, zeilen: 1, spielt, wo, beginn: (i) => { onStand?.({ art: "kugelbrett", naegel: naegel.map((q, j) => (j === i ? (q + 1) % 3 : q)) }); return false; } });
  const schlitz = (k: number, i: number): [number, number] => [x(reihen, k) + ((i % je) - (je - 1) / 2) * d, fach + tief - 3 - d / 2 - Math.floor(i / je) * d];
  // jede Kugel: Start versetzt, dann je Reihe ein Stück; der Strom teilt sich an jedem Nagel
  const kugeln = useMemo(() => { const da = ist.map(() => 0), reihenfolge = [...wege.keys()]; return reihenfolge.map((i) => { const k = wege[i][reihen]; return { i, weg: wege[i], platz: da[k]++ }; }); }, [wege, reihen]); // eslint-disable-line react-hooks/exhaustive-deps
  const strecke = reihen + 1.6, versatz = 0.42, ort = (weg: number[], platz: number, i: number): [number, number] | null => {
    if (t === null) return null;
    const s = fertig ? strecke : ((t - (i / n) * versatz) / (1 - versatz - 0.02)) * strecke;
    if (s <= 0) return null;
    const [ex, ey] = schlitz(weg[reihen], platz);
    if (s < 0.6) return [B / 2, 8 + (s / 0.6) * (y(0) - 26)];
    const r = Math.floor(s - 0.6), u = s - 0.6 - r;
    if (r >= reihen) return [ex, ey];
    const ax = x(r, weg[r]), ay = y(r) - 17, letzte = r === reihen - 1, bx = letzte ? ex : x(r + 1, weg[r + 1]), by = letzte ? ey : y(r + 1) - 17;
    return [ax + (bx - ax) * Math.min(1, u * 1.35), ay + (by - ay) * (letzte ? u * u : u * u * 1.15 - 0.15 * u)];
  };
  return (
    <div className="knb knb-kugelbrett" style={masse(B / K, hoehe / K)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 0 ${B} ${hoehe}`} role="group" aria-label={`Kugelbrett mit ${reihen} Reihen, ${n} Kugeln`} {...zeiger}>
        <path className="wand" strokeWidth={2} d={`M${B / 2 - 25} 3L${B / 2 - 13} 16L${x(reihen, 0) - w / 2} ${fach - 10}V${fach + tief}H${x(reihen, reihen) + w / 2}V${fach - 10}L${B / 2 + 13} 16L${B / 2 + 25} 3Z`} />
        {ziel.map((soll, k) => {
          const falsch = !!stellen?.some((s) => s[0] === k), passt = fertig && ist[k] === soll;
          return (
            <g key={k} className={"fach" + (falsch ? " falsch" : "")}>
              {falsch && <rect className="auf" x={x(reihen, k) - w / 2 + 2} y={fach - 4} width={w - 4} height={tief + 2} rx={4} strokeWidth={3} strokeDasharray="8 5" />}
              {Array.from({ length: soll }, (_, i) => { const [cx, cy] = schlitz(k, i); return <circle key={i} className="umriss" cx={cx} cy={cy} r={d / 2 - 1.3} strokeWidth={1.5} strokeDasharray="2.6 2.2" />; })}
              <text className="soll" x={x(reihen, k)} y={fach + tief + 16}>{soll}</text>
              {fertig && <text className={"ist" + (passt ? " gut" : "")} x={x(reihen, k)} y={fach + tief + 37}>{ist[k]}</text>}
            </g>
          );
        })}
        <path className="steg" strokeWidth={3} d={Array.from({ length: reihen }, (_, k) => `M${x(reihen, k) + w / 2} ${fach - 6}V${fach + tief}`).join("")} />
        <text className="zeile" x={2} y={fach + tief + 16}>soll</text>{fertig && <text className="zeile" x={2} y={fach + tief + 37}>ist</text>}
        {naegel.map((q, i) => {
          const [r, k] = nagelOrt(i), tipp = tipps >= 3 && brett.tipp === i && !fertig, s = q === 1 ? -1 : 1;
          return (
            <g key={i} {...feld(i)} className={"nagel" + (q ? " weiche" : "")} transform={`translate(${x(r, k)} ${y(r)})`} aria-label={`Reihe ${r + 1}, Nagel ${k + 1}: ${WOHIN[q]}${fertig ? `, ${nagel[i]} Kugeln` : ""}`}>
              <circle className="fang" r={24} />
              {tipp && <circle className="tipp" r={23} strokeWidth={3} strokeDasharray="7 5" />}
              {q === 0 ? (fertig ? <><circle className="scheibe" r={13} strokeWidth={2} /><text>{nagel[i]}</text></> : <circle className="kopf" r={8} strokeWidth={2} />) : (
                <>
                  <path className="klappe" strokeWidth={7} d={`M${-s * 17} -13L${s * 9} 6`} /><path className="pfeil" strokeWidth={2} d={`M${s * 21} 14.8L${s * 4.4} 13.6L${s * 14.6} -0.6Z`} />
                  <circle className="achse" cx={-s * 17} cy={-13} r={3.6} strokeWidth={1.6} />
                  {fertig && <g transform={`translate(${-s * 9} 12)`}><circle className="scheibe" r={11.5} strokeWidth={2} /><text>{nagel[i]}</text></g>}
                </>
              )}
            </g>
          );
        })}
        {kugeln.map(({ i, weg, platz }) => { const p = ort(weg, platz, i); return p && <circle key={i} className={"kugel" + (fertig && platz >= ziel[weg[reihen]] ? " zuviel" : "")} cx={p[0]} cy={p[1]} r={d / 2 - 0.7} strokeWidth={1.3} />; })}
        {ablauf?.status === "ok" && fertig && <path className="fertig" strokeWidth={2.5} d={`M${x(reihen, 0) - w / 2} ${fach + tief}H${x(reihen, reihen) + w / 2}`} />}
      </svg>
    </div>
  );
}
