// Ansicht der Brettart „windsprung“: Steine im Teich, abwechselnd etwas höher und tiefer, links der Frosch, rechts das Ufer. Am Stein der Wind (Bruch und
// Fähnchen) und die Sprungweite. Nach „Prüfen“ springen drei Grillen je einen Weg vor, dann wächst unter jedem erreichten Stein seine genaue Chance.
import { useMemo, useState } from "react";
import { aussicht, steine, weitenAn, type WindsprungBrett } from "../../content/knobel/art-windsprung";
import { alsZahl, bruchLesen } from "../../content/knobel/bruch";
import { knapp } from "../../content/knobel/knapp";
import { FUSS, MitFuss } from "./EbenenTeile";
import { useFinger } from "./finger";
import { SvgTerm } from "./Gesetzt";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./schieber.css";
import "./windsprung.css";

const W = 366, H = 304, HOCH = 88, TIEF = 164, TEICH = 203, NULLINIE = 281, SAEULE = 42;

/** Wege für die drei Grillen: gewürfelt, aber bei gleichem Plan immer gleich (nur Bild, keine Wertung) */
function wege(b: WindsprungBrett, weiten: readonly number[], n: number): number[][] {
  let z = 7919 * (n + 3) + weiten.reduce((s, w, i) => s * 7 + w * i, 11) % 100003;
  const wurf = () => { z = (z * 48271 + 11) % 2147483647; return z / 2147483647; };
  return [0, 1, 2].map(() => { let i = b.start; const weg = [i]; while (i > 0 && i < b.laenge && weg.length < 9) { const p = alsZahl(bruchLesen(b.rechts[i])!); i += wurf() < p ? weiten[i] : -weiten[i]; weg.push(i); } return weg; });
}

export default function WindsprungAnsicht({ brett, stand, onStand }: BrettProps<WindsprungBrett>) {
  const { laenge, start, rechts } = brett, { weiten } = stand, spielt = !!onStand, t = useAblauf(), { geprueft, ablauf } = useLage(), alle = steine(brett);
  const DX = 316 / laenge, X = (i: number) => 24 + i * DX, Y = (i: number) => (i === 0 || i === laenge ? (HOCH + TIEF) / 2 : (i - start) % 2 ? TIEF : HOCH), [gewaehlt, setWahl] = useState<number | null>(null), wahl = spielt ? gewaehlt : null;
  const stelle = (i: number, w: number) => onStand?.({ art: "windsprung", weiten: weiten.map((x, k) => (k === i ? w : x)) });
  const { svg, griff } = useFinger(spielt, {
    runter: () => {},
    hoch: (p) => {
      if (p.weit) return;
      const nah = alle.map((i) => ({ i, d: Math.hypot((p.x - X(i)) * 1.15, p.y < Y(i) ? Math.max(0, Y(i) - 44 - p.y) : p.y - Y(i)) })).sort((q, r) => q.d - r.d)[0];
      if (nah.d > 40) { setWahl(null); return; }
      if (nah.i === wahl) { const m = weitenAn(brett, wahl); if (m.length > 1) stelle(wahl, m[(m.indexOf(weiten[wahl]) + 1) % m.length]); } else setWahl(nah.i);
    },
  });
  const weiter = (d: 1 | -1) => { const k = wahl === null ? (d > 0 ? 0 : alle.length - 1) : alle.indexOf(wahl) + d; return k < 0 || k >= alle.length ? null : () => setWahl(alle[k]); };
  const anders = (d: 1 | -1) => { if (wahl === null) return null; const m = weitenAn(brett, wahl), w = m[m.indexOf(weiten[wahl]) + d]; return w === undefined ? null : () => stelle(wahl, w); };
  useTasten(spielt, (taste) => {
    const tun = { ArrowLeft: () => weiter(-1), ArrowRight: () => weiter(1), ArrowUp: () => anders(1), ArrowDown: () => anders(-1) }[taste];
    if (!tun) return false;
    tun()?.();
    return true;
  });

  const jetzt = useMemo(() => aussicht(brett, weiten), [brett, weiten]), alt = t === null && geprueft?.art === "windsprung" ? aussicht(brett, geprueft.weiten) : null, zeige = t === null ? alt : jetzt, waechst = t === null ? 1 : teil(t, 0.56, 0.86);
  const gruppe = useMemo(() => wege(brett, weiten, ablauf?.n ?? 0), [brett, weiten, ablauf?.n]), springt = t !== null && t < 0.56, nie = (i: number) => !!zeige && t !== null && !springt && !zeige.chance.has(i), laengster = Math.max(...gruppe.map((w) => w.length - 1));
  const sitz = (i: number, k = 0) => ({ x: X(i) + (k - 1) * (i > 0 && i < laenge ? 9 : 6), y: i === 0 ? Y(0) - 4 : i === laenge ? Y(i) - 26 + k * 18 : Y(i) - 9 });
  const flug = (weg: number[], k: number) => {
    const s = Math.min(weg.length - 1, (t! / 0.54) * laengster), i = Math.min(weg.length - 2, Math.floor(s)), u = s - i, a = sitz(weg[i], k), z = sitz(weg[i + 1], k);
    return { x: a.x + (z.x - a.x) * u, y: a.y + (z.y - a.y) * u - 4 * u * (1 - u) * (22 + 3 * Math.abs(weg[i + 1] - weg[i])), gefressen: weg[i + 1] === 0 && u >= 1 };
  };
  const zeigt = wahl !== null && (t === null || t >= 1), landung = !zeigt ? [] : [wahl - weiten[wahl], wahl + weiten[wahl]];
  // Weite 1: kleiner Hüpfer. Weiter: neben der Windangabe hoch und über alle Steine dazwischen, sonst sieht es aus, als landete sie auf ihnen
  const bogen = (i: number, z: number) => {
    const r = Math.sign(z - i), weit = Math.abs(z - i), rand = z === 0 || z === laenge, a = { x: X(i), y: Y(i) - 8 }, e = { x: X(z), y: Y(z) - (z === 0 ? 17 : rand ? 0 : 10) };
    if (weit === 1) return `M${a.x},${a.y}Q${(a.x + e.x) / 2},${Math.min(a.y, e.y) - 39} ${e.x},${e.y}`;
    const dazwischen = Array.from({ length: weit - 1 }, (_, k) => Y(i + r * (k + 1))), oben = Math.min(...dazwischen) === HOCH ? 14 : 48, h = (oben - (a.y + e.y) / 8) / 0.75, x0 = a.x + 19 * r, x1 = rand ? e.x : e.x - 19 * r;
    return `M${x0},${a.y + 4}C${x0},${h} ${x1},${h} ${x1},${e.y + (rand ? 0 : 4)}`;
  };
  const knopf = (tun: (() => void) | null, was: string, d: string, klasse = "") => <button type="button" data-keep-enter className={klasse} disabled={!tun} aria-label={was} onClick={() => tun?.()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg></button>;
  const grille = (x: number, y: number, k: string, weg = false) => <g key={k} className="grille" transform={`translate(${x} ${y})`} opacity={weg ? 0 : 1}><path className="bein" d="M-4,1l-3.6,-6.4l-2.4,8M2,2l1.6,4M5,2l2,4" /><ellipse cx={0} cy={0} rx={8} ry={3.9} /><circle cx={7.4} cy={-2} r={3.5} /><path className="bein" d="M9,-5q2,-5 6,-5" /></g>;
  return (
    <MitFuss
      klasse="knb-windsprung" spielt={spielt}
      mehr={wahl === null ? <p className="knb-profilanfang">Tippe einen Stein an und stell die Weite ein.</p> : (
        <div className="knb-schieber ws-leiste" role="group" aria-label={`Sprungweite auf Stein ${wahl}`}>
          {knopf(weiter(-1), "Stein davor", "M15 5L8 12L15 19")}
          {knopf(anders(-1), `Auf Stein ${wahl} kürzer springen`, "M5 12H19", "rechnen")}
          <span className="wo"><small>Stein {wahl}</small>Weite {weiten[wahl]}</span>
          {knopf(anders(1), `Auf Stein ${wahl} weiter springen`, "M5 12H19M12 5V19", "rechnen")}
          {knopf(weiter(1), "Stein danach", "M9 5L16 12L9 19")}
        </div>
      )}
      feld={
        <div className="knb" style={masse(W / 40, H / 40, FUSS)}>
          <svg ref={svg} {...griff} className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Start auf Stein ${start}. ${alle.map((i) => `Stein ${i}: nach rechts ${rechts[i]}, Weite ${weiten[i]}${t === 1 && jetzt.chance.has(i) ? `, Chance ${knapp(100 * alsZahl(jetzt.chance.get(i)!), NaN, 1)} %` : t === 1 ? ", nie erreicht" : ""}`).join("; ")}.`}>
            <rect className="grund" x={1} y={1} width={W - 2} height={H - 2} rx={14} />
            <path className="wasser" d={`M2,15a13,13 0 0 1 13,-13H351a13,13 0 0 1 13,13V${TEICH}H2Z`} />
            <path className="welle" d="M12,34q6,-5 12,0t12,0M8,74q6,-5 12,0t12,0M10,186q6,-5 12,0t12,0" />
            <path className="ufer" d={`M${X(laenge) - 15},2H351a13,13 0 0 1 13,13V${TEICH}H${X(laenge) - 9}q-9,-28 0,-53t-6,-50t4,-50t-4,-48z`} />
            <path className="halm" d={`M${X(laenge) + 6},${TIEF + 26}q-5,-14 -9,-18M${X(laenge) + 8},${TIEF + 26}q0,-16 3,-24M${X(laenge)},44q-4,-12 -8,-14M${X(laenge) + 3},44q1,-13 5,-20`} />
            <g className="frosch" transform={`translate(${X(0) - 1} ${Y(0)})`}><ellipse className="blatt" cx={0} cy={13} rx={20} ry={7} /><path className="koerper" d="M-15,11q-2,-19 15,-19t15,19q-15,5 -30,0z" /><circle className="koerper" cx={-7.5} cy={-9} r={5.4} /><circle className="koerper" cx={7.5} cy={-9} r={5.4} /><circle className="auge" cx={-6.6} cy={-9.6} r={2.4} /><circle className="auge" cx={8.4} cy={-9.6} r={2.4} /><path className="maul" d="M-9,3q9,5.6 18,0" /></g>
            {landung.map((z) => (z > 0 && z < laenge ? <ellipse key={z} className="ziel" cx={X(z)} cy={Y(z)} rx={22.5} ry={16.5} /> : <circle key={z} className="ziel" cx={X(z)} cy={Y(z) + 1} r={z ? 16 : 21} />))}
            {zeigt && landung.map((z) => <path key={z} className="bogen" d={bogen(wahl, z)} />)}
            {alle.map((i) => {
              const x = X(i), y = Y(i), p = bruchLesen(rechts[i])!, r = 2 * p[0] > p[1] ? 1 : -1;
              return (
                <g key={i} className={"stein" + (wahl === i ? " gewaehlt" : "") + (nie(i) ? " nie" : "")}>
                  <ellipse className="schatten" cx={x} cy={y + 3} rx={18} ry={12} /><ellipse className="fels" cx={x} cy={y} rx={18} ry={12} /><text className="weite" x={x} y={y + 0.5}>{weiten[i]}</text>
                  <text className="nummer" x={x} y={y + 24}>Stein {i}</text>
                  <g className="wind"><SvgTerm text={rechts[i]} x={x - 7} y={y - 32} g={13.5} /><path className="mast" d={`M${x + 6 - 3 * r},${y - 15}V${y - 45}`} /><path className="fahne" d={`M${x + 6 - 3 * r},${y - 45}l${11 * r},5l${-11 * r},5z`} /></g>
                </g>
              );
            })}
            {!springt && grille(X(start) + 1, Y(start) - 56, "start")}
            {springt && gruppe.map((weg, k) => { const f = flug(weg, k); return grille(f.x, f.y, String(k), f.gefressen); })}

            {!zeige && <text className="vorher" x={W / 2} y={NULLINIE - 36}>Nach dem Prüfen steht hier die Chance je Stein.</text>}
            <text className="titel" x={12} y={TEICH + 13}>{zeige ? (t === null ? "zuletzt: Chance aufs Ufer" : "Chance aufs Ufer") : ""}</text>
            {zeige && brett.dauer && waechst > 0.9 && <text className="titel dauer" x={W - 12} y={TEICH + 13}>im Mittel {knapp(alsZahl(zeige.dauer.get(start)!), NaN, 1)} Sprünge</text>}
            <path className="linie" d={`M10,${NULLINIE}H${W - 10}`} />
            {Array.from({ length: laenge + 1 }, (_, i) => i).map((i) => {
              const c = zeige?.chance.get(i), wert = i === laenge ? 1 : c ? alsZahl(c) : 0, h = SAEULE * wert * waechst, da = !!zeige && waechst > 0 && (i === laenge || !!c);
              return (
                <g key={i} className={"chance" + (alt ? " alt" : "") + (i === start ? " start" : "") + (i < laenge && nie(i) ? " nie" : "")}>
                  {da && <rect x={X(i) - 11} y={NULLINIE - h} width={22} height={h} rx={2} />}
                  {da && waechst > 0.6 && <text className="wert" x={X(i)} y={NULLINIE - h - 8}>{i === laenge ? "100" : knapp(100 * wert, NaN, laenge > 8 ? 0 : 1)}</text>}
                  {i > 0 && i < laenge && !brett.fehlend?.includes(i) && <text className="nummer" x={X(i)} y={NULLINIE + 12}>{i}</text>}
                </g>
              );
            })}
          </svg>
        </div>
      }
    />
  );
}
