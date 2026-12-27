// Ansicht der Brettart „geraden“: zwei Gitterpunkte antippen (oder von einem zum anderen ziehen), dann liegt eine Gerade in der gewählten Farbe.
// Kreuzungen: nach „Prüfen“ fährt das Bild heraus, bis alle zu sehen sind, und wieder zurück. Messungen: am Ende brennen die Kerzen einmal ab.
import { useState } from "react";
import { abstand, gleicherPunkt, type Punkt } from "../../content/knobel";
import { aufBlatt, aufGerade, FARBEN, ganzeGeraden, hoeheBei, kreuzungen, uebrig, type GeradenBrett } from "../../content/knobel/art-geraden";
import { Ebene, Gitter } from "./Ebene";
import { FUSS, MitFuss } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen, bisRand } from "./SetzenBilder";
import type { BrettProps } from "./typen";
import "./geraden.css";

const STRICH = [[], [13, 7], [1, 8], [14, 7, 1, 7]], RAND = 0.74, WEIT = 60;
const strich = (i: number, px: number, dick = 3.4) => ({ strokeWidth: dick / px, strokeDasharray: STRICH[i].map((n) => n / px).join(" ") || undefined });

export default function GeradenAnsicht({ brett, stand, onStand, stellen }: BrettProps<GeradenBrett>) {
  const { xMax, yMax, fest = [], messungen } = brett, flaeche = { xMin: 0, xMax, yMin: 0, yMax, rand: RAND }, { geraden } = stand, spielt = !!onStand, t = useAblauf(), { ablauf } = useLage(), ok = ablauf?.status === "ok";
  const [wunsch, setWunsch] = useState(0), [zug, setZug] = useState<{ i: number; g: number[] } | null>(null);
  // gewählte Farbe; liegt ihre Gerade schon, ist die nächste freie dran
  const frei = geraden.findIndex((g) => g.length < 4), i = geraden[wunsch]?.length < 4 ? wunsch : frei;
  const gib = (k: number, g: number[]) => onStand?.({ art: "geraden", geraden: geraden.map((h, j) => (j === k ? g : h)) });
  const tippe = (p: Punkt) => {
    if (i < 0) return;
    const g = geraden[i];
    if (!g.length) gib(i, [p[0], p[1]]);
    else gib(i, g[0] === p[0] && g[1] === p[1] ? [] : [...g, p[0], p[1]]);
  };
  /** Griff einer liegenden Geraden an dieser Stelle: [Gerade, 0 = erster, 2 = zweiter Punkt] */
  const griff = (p: Punkt, weit: number): [number, number] | null => {
    let beste: [number, number] | null = null, nah = weit;
    geraden.forEach((g, k) => { if (g.length === 4) for (const e of [0, 2]) { const d = abstand(p, [g[e], g[e + 1]]); if (d <= nah) { nah = d; beste = [k, e]; } } });
    return beste;
  };
  const ziehe = (von: Punkt, nach: Punkt, fertig: boolean) => {
    if (fertig) setZug(null);
    if (i >= 0 && geraden[i].length === 2) { if (fertig) tippe(nach); else if (!gleicherPunkt(nach, [geraden[i][0], geraden[i][1]])) setZug({ i, g: [...geraden[i], ...nach] }); return; }
    const an = griff(von, i < 0 ? 1.01 : 0.01), [k, e] = an ?? [i, 2], alt = an ? geraden[k] : [...von, ...von];
    if (k < 0) return;
    const neu = e ? [alt[0], alt[1], ...nach] : [...nach, alt[2], alt[3]];
    if (neu[0] === neu[2] && neu[1] === neu[3]) { setZug(null); return; }
    if (fertig) gib(k, neu); else setZug({ i: k, g: neu });
  };
  const liste = geraden.map((g, k) => (zug?.i === k ? zug.g : g)), liegt = liste.flatMap((g, k) => (g.length === 4 ? [{ g, k }] : []));
  const punkte = messungen ? [] : kreuzungen([...fest, ...liegt.map((l) => l.g)]), draussen = punkte.filter((p) => !aufBlatt(brett, p));
  // so weit herausfahren, dass alle Kreuzungen bis 60 Einheiten zu sehen sind
  const mx = xMax / 2, my = yMax / 2, begrenzt = (d: number, halb: number) => Math.min(d, WEIT + halb), eng = Math.min(1, ...draussen.flatMap(([x, y]) => [(mx + 0.35) / begrenzt(Math.abs(x - mx), mx), (my + 0.35) / begrenzt(Math.abs(y - my), my)]));
  const z = messungen || t === null || t === 1 ? 1 : eng ** (teil(t, 0.02, 0.36) * (1 - teil(t, 0.74, 1))), kerzen = !!messungen && ok && t !== null && t < 1, stunde = kerzen ? Math.max(0, Math.min(1, (t - 0.06) / 0.86)) * xMax : 0;
  const lang = ([x1, y1, x2, y2]: readonly number[]): [Punkt, Punkt] => { if (z === 1) return bisRand({ von: [x1, y1], bis: [x2, y2] }, xMax, yMax); const l = 220 / Math.hypot(x2 - x1, y2 - y1); return [[x1 - (x2 - x1) * l, y1 - (y2 - y1) * l], [x2 + (x2 - x1) * l, y2 + (y2 - y1) * l]]; };
  const rest = messungen && ok ? uebrig(brett, stand) : [], geordnet = [...punkte].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return (
    <MitFuss
      klasse="knb-geraden" spielt={spielt}
      mehr={
        <div className="farbwahl" role="group" aria-label="Eigene Geraden">
          {geraden.map((g, k) => {
            const da = g.length === 4;
            return (
              <button key={k} type="button" className={`g${k}` + (k === i ? " an" : "") + (da ? " da" : "")} disabled={!spielt} aria-pressed={k === i} aria-label={da ? `${FARBEN[k][0]} wegnehmen` : `${FARBEN[k][0]} legen`} onClick={() => { setWunsch(k); if (da) gib(k, []); }}>
                <svg viewBox="0 0 30 12" aria-hidden="true"><line x1={2} y1={6} x2={28} y2={6} strokeWidth={4} strokeDasharray={[undefined, "8 5", "0.5 6.5", "9 5 0.5 5"][k]} /></svg>{FARBEN[k][0]}{da && <svg className="weg" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5" /></svg>}
              </button>
            );
          })}
          {geraden.length < 3 && <span className={"anleitung" + (spielt && geraden.every((g) => !g.length) ? "" : " aus")}>Tippe zwei Punkte an.</span>}
        </div>
      }
      feld={
        <Ebene
          flaeche={flaeche} erlaubt={{ gitter: 1 }} spielt={spielt} fuss={FUSS} onTipp={tippe} onAufziehen={ziehe}
          name={`Koordinatensystem. ${fest.length ? `Schwarze Geraden: ${fest.map((g) => `(${g[0]} | ${g[1]}) und (${g[2]} | ${g[3]})`).join("; ")}. ` : ""}${messungen ? `Messungen: ${messungen.map((p) => p.join(" | ")).join(", ")}. ` : ""}Eigene Geraden: ${ganzeGeraden(stand).length} von ${brett.eigene}.`}
        >
          {({ px }) => {
            const k = Math.max(1, px / 50) / px, q = px * z, kr = k / z;
            return (
              <>
                <g transform={z === 1 ? undefined : `translate(${mx} ${-my}) scale(${z}) translate(${-mx} ${my})`}>
                  <rect className="blatt" x={0} y={-yMax} width={xMax} height={yMax} strokeWidth={1.6 / q} />
                  <Gitter flaeche={flaeche} />
                  {fest.map((g, j) => { const [a, b] = lang(g); return <line key={j} className="gegeben" x1={a[0]} y1={-a[1]} x2={b[0]} y2={-b[1]} strokeWidth={3 / q} />; })}
                  {liegt.map(({ g, k: f }) => { const [a, b] = lang(g); return <line key={f} className={`eigen g${f}` + (stellen?.some((s) => s[0] === f) ? " markiert" : "")} x1={a[0]} y1={-a[1]} x2={b[0]} y2={-b[1]} {...strich(f, q, stellen?.some((s) => s[0] === f) ? 6 : 3.6)} />; })}
                  {z === 1 && <Achsen xMax={xMax} yMax={yMax} px={px} />}
                  {geordnet.map((p, j) => {
                    const innen = aufBlatt(brett, p), weit = t === null || t === 1 ? 1 : teil(t, 0.34 + (0.3 * j) / geordnet.length, 0.4 + (0.3 * j) / geordnet.length);
                    if (!innen && z === 1) return null;
                    return <g key={j} transform={`translate(${p[0]} ${-p[1]}) scale(${kr})`}><circle className="kreuzung" r={6} strokeWidth={2} />{t !== null && weit > 0 && <circle className="gezaehlt" r={10.5} strokeWidth={2.6} style={{ opacity: weit }} />}</g>;
                  })}
                </g>
                {t !== null && draussen.map((p, j) => {
                  // außerhalb: Pfeil am Rand in ihre Richtung, bei fast gleicher Richtung nur einer
                  if (t === 1 && draussen.slice(0, j).some((q) => Math.abs(Math.sin(Math.atan2(p[1] - my, p[0] - mx) - Math.atan2(q[1] - my, q[0] - mx))) < 0.12 && (p[0] - mx) * (q[0] - mx) + (p[1] - my) * (q[1] - my) > 0)) return null;
                  const fern = Math.max(Math.abs(p[0] - mx) - mx, Math.abs(p[1] - my) - my) > WEIT;
                  if (t < 1 && !(fern && z < 0.5)) return null;
                  const dx = p[0] - mx, dy = p[1] - my, s = Math.min((mx + 0.5) / Math.abs(dx || 1e-9), (my + 0.5) / Math.abs(dy || 1e-9)), x = mx + dx * s, y = my + dy * s;
                  return <g key={`p${j}`} className="fernpfeil" transform={`translate(${x} ${-y}) scale(${k}) rotate(${(-Math.atan2(dy, dx) * 180) / Math.PI})`}><path d="M-13 -8L5 0L-13 8Z" strokeWidth={1.6} /></g>;
                })}
                {geraden.map((g, j) => g.length === 2 && zug?.i !== j && <circle key={j} className={`anfang g${j}`} cx={g[0]} cy={-g[1]} r={8 * k} strokeWidth={3 * k} />)}
                {spielt && z === 1 && liegt.map(({ g, k: f }) => [0, 2].map((e) => <circle key={`${f}${e}`} className={`griffpunkt g${f}`} cx={g[e]} cy={-g[e + 1]} r={(messungen ? 4.5 : 5.5) * k} strokeWidth={1.6 * k} />))}
                {messungen?.map((m, j) => {
                  const auf = liegt.filter((l) => aufGerade(l.g, m));
                  return (
                    <g key={j} className="messung" transform={`translate(${m[0]} ${-m[1]}) scale(${k})`}>
                      <circle className="punkt" r={5.6} />
                      {auf.map((l, n) => <circle key={l.k} className={`ring g${l.k}`} r={9.5 + 4 * n} strokeWidth={2.8} />)}
                      {rest.includes(j) && t === 1 && <path className="falsch" d="M-9 -9L9 9M9 -9L-9 9" strokeWidth={3.4} />}
                    </g>
                  );
                })}
                {kerzen && (
                  <g className="kerzen" style={{ opacity: 1 - teil(t, 0.94, 1) }}>
                    <line className="jetzt" x1={stunde} x2={stunde} y1={0} y2={-yMax} strokeWidth={2 / px} strokeDasharray={`${5 / px} ${4 / px}`} />
                    {geraden.map((g, j) => {
                      const b = 0.34, n = geraden.length, x = Math.max(0.1, Math.min(xMax - n * 0.46, stunde - (n * 0.46) / 2)) + j * 0.46, h = Math.max(0, Math.min(yMax + 0.3, hoeheBei(g, stunde) ?? 0)), f = 1 + 0.12 * Math.sin(t * 90 + j * 2);
                      return <g key={j} className={`kerze g${j}`} transform={`translate(${x} 0)`}><rect x={0} y={-h} width={b} height={h} rx={0.05} strokeWidth={1.4 / px} />{h > 0.02 && h < yMax + 0.2 && <path className="flamme" transform={`translate(${b / 2} ${-h - 0.04}) scale(1 ${f})`} d="M0 0C-.17 -.1 -.13 -.28 0 -.48C.13 -.28 .17 -.1 0 0Z" />}</g>;
                    })}
                  </g>
                )}
              </>
            );
          }}
        </Ebene>
      }
    />
  );
}
