// Ansicht der Brettart „wanderweg“: Karte mit Höhenlinien, auf jeder Linie ein Wegpunkt (antippen oder auf der Linie ziehen). Nach „Prüfen“ läuft jemand
// los, an jedem Stück steht die Steigung; am ersten Stück, das nicht geht, ist Schluss.
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { abstand, gleicherPunkt, type Punkt, type Zelle } from "../../content/knobel";
import { stellenAuf, steigungText, wegpunkte, wegPatzer, zwischenlinien, type WanderwegBrett } from "../../content/knobel/art-wanderweg";
import { alsPunkte, Ebene, Gitter } from "./Ebene";
import { FUSS, MitFuss } from "./EbenenTeile";
import { massstab, Schild, schildMasse, schildOrte, zwischen } from "./GitterTeile";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen } from "./SetzenBilder";
import type { BrettProps } from "./typen";
import "./wanderweg.css";

const RAND = 0.74;
/** merkt sich, welcher Punkt gerade am Finger hängt */
function Merke({ was, in: ziel }: { was: string | null; in: RefObject<string | null> }) { useEffect(() => { ziel.current = was; }, [was, ziel]); return null; }
/** Stelle für die Höhenangabe: auf der Linie zwischen zwei Gitterpunkten, weit weg von Start, Hütte und den anderen Angaben */
function hoehenOrte(b: WanderwegBrett): Punkt[] {
  if (b.linien) { const x = [b.xMax - 0.5, 0.5, 4.5, 6.5, 2.5].find((n) => Math.min(Math.abs(n - b.huette[0]), Math.abs(n - b.start[0])) > 1) ?? 4.5; return b.linien.map((y): Punkt => [x, y]); }
  const orte: Punkt[] = [];
  b.ringe!.forEach((ring, i) => {
    let beste = -Infinity, ort: Punkt = ring[0];
    ring.forEach((p, j) => { const q = ring[(j + 1) % ring.length]; if (p[1] !== q[1]) return; for (let x = Math.min(p[0], q[0]) + 0.5; x < Math.max(p[0], q[0]); x++) { const d = Math.min(1.6, Math.hypot(x - b.start[0], p[1] - b.start[1]), Math.hypot(x - b.huette[0], p[1] - b.huette[1])) - (i ? 0.3 * Math.abs(x - orte[i - 1][0]) : 0.1 * Math.abs(x - b.xMax / 2)) - (i && Math.abs(p[1] - orte[i - 1][1]) > 1 ? 1 : 0); if (d > beste) { beste = d; ort = [x, p[1]]; } } });
    orte.push(ort);
  });
  return orte;
}

export default function WanderwegAnsicht({ brett, stand, onStand }: BrettProps<WanderwegBrett>) {
  const { xMax, yMax, linien, ringe, seen = [], start, huette } = brett, flaeche = { xMin: 0, xMax, yMin: 0, yMax, rand: RAND }, t = useAblauf(), { ablauf } = useLage(), n = zwischenlinien(brett), hand = useRef<string | null>(null);
  const stellen = useMemo(() => Array.from({ length: n }, (_, i) => stellenAuf(brett, i)), [brett, n]), alle = useMemo(() => stellen.flat(), [stellen]), zahlen = useMemo(() => hoehenOrte(brett), [brett]);
  const weg = wegpunkte(brett, stand), voll = weg.every(Boolean), fehlen = stand.punkte.filter((p) => !p).length, ok = ablauf?.status === "ok", patzer = voll && t !== null && !ok ? wegPatzer(brett, weg as Zelle[]) : null, m = patzer ? patzer.i + 1 : weg.length - 1;
  const f = t === null || !voll ? 0 : Math.max(0, Math.min(m, ((t - 0.03) / 0.92) * m)), im = Math.max(0, Math.min(m - 1, Math.floor(f))), schritt = teil(f - im, 0, 0.85), mensch = t === null || !voll ? null : zwischen(weg[im]!, weg[im + 1]!, patzer && im === patzer.i ? 0.55 * schritt : schritt);
  const setze = (i: number, p: Punkt, mit?: boolean) => onStand?.({ art: "wanderweg", punkte: stand.punkte.map((q, k): Zelle | null => (k === i ? [p[0], p[1]] : q)) }, mit);
  // Gezogen bleibt ein Punkt auf seiner Linie. Ist er nur gewählt, zählt ein Tipp auf eine andere Linie für diese.
  const versetze = (id: string, nach: Punkt, mit: boolean) => {
    const i = Number(id), auf = stellen.findIndex((l) => l.some((q) => gleicherPunkt(nach, q)));
    if (hand.current === null || auf === i) { setze(auf, nach, mit); return; }
    const p = stellen[i].reduce((a, b) => (abstand(b, nach) < abstand(a, nach) ? b : a));
    if (!gleicherPunkt(p, stand.punkte[i])) setze(i, p, mit);
  };
  const text = (p: readonly number[] | null) => p?.join(" | ") ?? "noch offen", da = (i: number) => t !== null && voll && f >= i + (patzer?.i === i ? 0.5 : 0.8);
  const strecken = weg.slice(1).flatMap((q, i) => (q && weg[i] ? [{ i, a: weg[i]!, b: q }] : []));
  return (
    <MitFuss
      klasse="knb-gitterbrett knb-wanderweg" spielt={!!onStand}
      mehr={<p className="knb-noch">{fehlen === n ? "Tippe auf jeder Linie eine Stelle an." : fehlen ? `Auf ${fehlen === 1 ? "einer Linie" : `${["", "", "zwei", "drei"][fehlen]} Linien`} fehlt noch ein Punkt.` : "Jeden Punkt kannst du auf seiner Linie ziehen."}</p>}
      feld={
        <Ebene
          flaeche={flaeche} erlaubt={alle} spielt={!!onStand} fuss={FUSS} zeigeGriffe={false}
          griffe={onStand ? stand.punkte.flatMap((p, i) => (p ? [{ id: String(i), bei: p, name: `Wegpunkt ${i + 1}`, erlaubt: alle }] : [])) : []}
          onTipp={(p) => setze(stellen.findIndex((l) => l.some((q) => gleicherPunkt(p, q))), p)} onGriff={versetze}
          name={`Wanderkarte. Start ${text(start)}, Hütte ${text(huette)}. ${linien ? `Höhenlinien bei y gleich ${linien.join(", ")}.` : `${ringe!.length} Höhenlinien rund um den Berg.`}${seen.length ? ` Seen: ${seen.map(([a, b, c, d]) => `${a} | ${b} bis ${c} | ${d}`).join(", ")}.` : ""} Wegpunkte: ${stand.punkte.map(text).join(", ")}.`}
        >
          {({ px, gewaehlt, zieht }) => {
            const k = massstab(px, 42), an = gewaehlt ?? zieht, b = RAND, orte = schildOrte(strecken.map((s) => [s.a, s.b] as const), strecken.map((s) => schildMasse(steigungText(brett, s.a, s.b), k, 14)), weg.flatMap((p) => (p ? [{ bei: p, b: 24 * k, h: 24 * k }] : [])), { xMin: -0.6, xMax: xMax + 0.6, yMin: -0.6, yMax: yMax + 0.6 }, 85 * k);
            return (
              <>
                <Merke was={zieht} in={hand} />
                <rect className="grund" x={-b} y={-yMax - b} width={xMax + 2 * b} height={yMax + 2 * b} />
                {linien?.map((y, i) => <rect key={i} className={`stufe h${i}`} x={-b} width={xMax + 2 * b} y={-(i + 1 < linien.length ? linien[i + 1] : yMax + b)} height={(i + 1 < linien.length ? linien[i + 1] : yMax + b) - y} />)}
                {ringe?.map((r, i) => <polygon key={i} className={`stufe h${i + 1}`} points={alsPunkte(r)} />)}
                <Gitter flaeche={flaeche} />
                {seen.map(([x0, y0, x1, y1], i) => <g key={i} className="see"><rect x={x0} y={-y1} width={x1 - x0} height={y1 - y0} rx={0.22} strokeWidth={2 * k} /><path d={`M${(x0 + x1) / 2 - 0.4} ${-(y0 + y1) / 2}q.2 -.16 .4 0t.4 0`} strokeWidth={1.8 * k} /></g>)}
                {linien?.map((y, i) => <line key={i} className="hoehenlinie" x1={-b} x2={xMax + b} y1={-y} y2={-y} strokeWidth={2.4 * k} />)}
                {ringe?.map((r, i) => <polygon key={i} className="hoehenlinie" points={alsPunkte(r)} strokeWidth={2.4 * k} />)}
                {stellen.map((l, i) => l.map((p) => <circle key={`${i} ${p.join()}`} className={"stelle" + (stand.punkte[i] ? "" : " frei")} cx={p[0]} cy={-p[1]} r={(stand.punkte[i] ? 2.4 : 3.8) * k} strokeWidth={1.5 * k} />))}
                <Achsen xMax={xMax} yMax={yMax} px={px} />
                {zahlen.map((p, i) => <g key={i} className="hoehe" transform={`translate(${p[0]} ${-p[1]}) scale(${k})`}><text fontSize={12}>{i * brett.hoehe}</text></g>)}
                {strecken.map(({ i, a, b: q }) => { const schlecht = patzer?.i === i && da(i), gut = !schlecht && da(i); return <line key={i} className={"weg" + (schlecht ? " schlecht" : gut ? " gut" : "")} x1={a[0]} y1={-a[1]} x2={q[0]} y2={-q[1]} strokeWidth={(gut || schlecht ? 4.6 : 3.6) * k} strokeDasharray={gut ? undefined : `${8 * k} ${6 * k}`} />; })}
                <g className="start" transform={`translate(${start[0]} ${-start[1]}) scale(${k})`}><circle r={7} strokeWidth={2} /><path d="M0 0V-20L14 -15L0 -10" strokeWidth={2} /></g>
                <g className="huette" transform={`translate(${huette[0]} ${-huette[1]}) scale(${k})`}><path className="mauer" d="M-10 10V-3H10V10Z" strokeWidth={1.5} /><path className="dach" d="M-14 -2L0 -14L14 -2Z" strokeWidth={1.5} /><path className="tuer" d="M-3 10V2H3V10Z" /></g>
                {stand.punkte.map((p, i) => p && <g key={i} className={"marke" + (an === String(i) ? " wahl" : "")} transform={`translate(${p[0]} ${-p[1]}) scale(${k})`}>{an === String(i) && <circle r={16} strokeWidth={2.4} strokeDasharray="5 4" />}<circle className="punkt" r={8} strokeWidth={1.8} /></g>)}
                {strecken.map(({ i, a, b: q }, j) => da(i) && <Schild key={i} text={steigungText(brett, a, q)} bei={orte[j]} k={k} g={14} klasse={patzer?.i === i ? "rot" : ""} />)}
                {mensch && t !== 1 && <g className="mensch" transform={`translate(${mensch[0]} ${-mensch[1]}) scale(${k})`}><path d={Math.floor(f * 8) % 2 ? "M0 -9L-4 0M0 -9L4 0M0 -17V-9M0 -15L6 -11" : "M0 -9L-1 0M0 -9L1 0M0 -17V-9M0 -15L5 -12"} strokeWidth={3} /><circle cy={-21} r={4} /></g>}
              </>
            );
          }}
        </Ebene>
      }
    />
  );
}
