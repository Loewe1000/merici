// Ansicht der Brettart „huepfer“: Fähnchen auf den Boden stecken, antippen oder ziehen. Beim Planen ist nur der Boden zu sehen. Nach „Prüfen“ hüpft der
// Flummi los, bis er an einem Hindernis hängen bleibt; seine Spur bleibt grau stehen, wenn man weiterplant.
import { useId, useState } from "react";
import { ersterStoss, flughoehe, gleichLang, spruengeVon, type HuepferBrett, type HuepferStand } from "../../content/knobel/art-huepfer";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { useFinger } from "./finger";
import { useAblauf, useLage } from "./lage";
import { Schieber } from "./Schieber";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./huepfer.css";

const WEIT = 366, SEITE = 17, OBEN = 12, HOCH = 226, BODEN = OBEN + HOCH;

export default function HuepferAnsicht({ brett, stand, onStand }: BrettProps<HuepferBrett>) {
  const { laenge: L, mauern, lampen, spruenge } = brett, { stellen } = stand, spielt = !!onStand, kappe = useId();
  const t = useAblauf(), { geprueft, ablauf } = useLage(), alt = t === null, [hinweis, sag] = useHinweis(stellen.join());
  const [gewaehlt, setGewaehlt] = useState<number | null>(null), [zug, setZug] = useState<{ alt: number | null; x: number; weit: boolean } | null>(null);
  const yMax = Math.max(16, ...[...mauern, ...lampen].map(([, h]) => h + 2.5)), sx = (WEIT - 2 * SEITE) / L, sy = HOCH / yMax, X = (x: number) => SEITE + x * sx, Y = (y: number) => BODEN - y * sy;
  const unten = brett.verschieden ? 62 : 36, H = BODEN + unten, wahl = spielt && gewaehlt !== null && stellen.includes(gewaehlt) ? gewaehlt : null, voll = stellen.length >= spruenge - 1;
  // Fähnchen, wie sie gerade zu sehen sind
  const liste = zug ? [...stellen.filter((n) => n !== zug.alt), zug.x].sort((a, b) => a - b) : stellen;

  const setze = (neu: number[], merke: number | null) => { onStand?.({ art: "huepfer", stellen: neu.sort((a, b) => a - b) } satisfies HuepferStand); setGewaehlt(merke); };
  const frei = (x: number, von: number | null) => { const n = Math.round((x - SEITE) / sx); let beste: number | null = null; for (let k = 1; k < L; k++) if ((k === von || !stellen.includes(k)) && (beste === null || Math.abs(k - n) < Math.abs(beste - n))) beste = k; return beste; };
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => {
      const nah = stellen.filter((n) => Math.abs(X(n) - p.x) <= Math.min(0.5 * sx + 0.01, 22 * p.je));
      const da = nah[0] ?? null, ziel = da ?? frei(p.x, voll ? wahl : null);
      if (ziel === null || (da === null && voll && wahl === null)) { sag(voll ? `Alle ${spruenge - 1} Fähnchen stecken. Tippe eins an, um es zu versetzen.` : ""); return; }
      setZug({ alt: da ?? (voll ? wahl : null), x: ziel, weit: false });
    },
    fahr: (p) => setZug((z) => { if (!z || (!p.weit && !z.weit)) return z; const n = frei(p.x, z.alt); return n === null ? z : { ...z, x: n, weit: true }; }),
    hoch: () => {
      if (!zug) return;
      setZug(null);
      if (zug.alt === zug.x) { if (zug.weit) setGewaehlt(zug.x); else setGewaehlt(wahl === zug.x ? null : zug.x); } else setze([...stellen.filter((n) => n !== zug.alt), zug.x], zug.x);
    },
    ab: () => setZug(null),
  });
  const schritt = (d: number) => { if (wahl === null) return null; let n = wahl + d; while (stellen.includes(n)) n += d; return n > 0 && n < L ? () => setze([...stellen.filter((k) => k !== wahl), n], n) : null; };
  const weg = () => setze(stellen.filter((n) => n !== wahl), null);
  useTasten(spielt, (taste) => {
    if (taste === "ArrowLeft" || taste === "ArrowRight") { const d = taste === "ArrowLeft" ? -1 : 1, tun = schritt(d); if (wahl === null) { if (stellen.length) setGewaehlt(d < 0 ? stellen.at(-1)! : stellen[0]); else return false; } else tun?.(); return true; }
    if ((taste === "Backspace" || taste === "Delete") && wahl !== null) { weg(); return true; }
    if (taste === "+" && !voll) { const n = frei(X(L / 2), null); if (n !== null) setze([...stellen, n], n); return true; }
    return false;
  });

  // ---- Flug des zuletzt geprüften Plans ----
  // während die Bewegung läuft, gilt schon der Stand auf dem Brett
  const da = t !== null ? stellen : geprueft?.art === "huepfer" ? geprueft.stellen : null, plan = da ? spruengeVon(brett, da) : [], gleich = da && brett.verschieden ? gleichLang(brett, da) : null, stoss = da && !gleich ? ersterStoss(brett, da) : null;
  const ende = gleich ? plan[gleich[1]][1] : stoss ? stoss.x : L, s = t ?? 1, AN = Math.max(0.34, Math.min(0.84, (ende / L) * 0.84));
  const flug = Math.min(1, s / AN), x = ende * flug, y = da ? (stoss && flug === 1 ? stoss.hoehe : flughoehe(plan, x)) : 0, faellt = stoss ? Math.max(0, Math.min(1, (s - AN) / 0.12)) : 0;
  const gut = ablauf?.status === "ok" && !!da && !alt, ballX = stoss?.was === "mauer" ? x - faellt * Math.min(0.62, 13 / sx) : x, ballY = y * (1 - faellt * faellt), wackel = stoss?.was === "lampe" && flug === 1 ? Math.exp(-(s - AN) * 9) * Math.sin((s - AN) * 60) * 16 : 0;
  const spur = (bis: number) => { const pfad: string[] = []; for (const [a, b] of plan) { if (a >= bis) break; const n = Math.max(8, Math.round((b - a) * 6)); for (let i = 0; i <= n; i++) { const q = a + ((b - a) * i) / n; if (q > bis + 1e-9) { pfad.push(`${X(bis)},${Y(flughoehe(plan, bis))}`); break; } pfad.push(`${X(q)},${Y((q - a) * (b - q))}`); } } return pfad.join(" "); };
  const oben = Y(ballY) < OBEN + 4, platt = da && !oben && ballY < 0.9 && t !== null && t < 1 && flug < 1 ? 1 - 0.28 * (1 - ballY / 0.9) : 1;
  const ruhe = spruengeVon(brett, liste), name = `Boden von 0 bis ${L}. ${liste.length ? `Fähnchen bei ${liste.join(", ")}.` : "Noch kein Fähnchen."} Mauern ${mauern.map(([a, h]) => `bei ${a}, ${h} hoch`).join("; ")}. ${lampen.length ? `Lampen ${lampen.map(([a, h]) => `bei ${a} in Höhe ${h}`).join("; ")}.` : ""}`;
  const schildX = zug && zug.weit ? X(zug.x) : null;
  return (
    <MitFuss
      klasse="knb-huepfer" spielt={spielt} hinweis={hinweis?.text ? hinweis : null} noch={spruenge - 1 - stellen.length} von={spruenge - 1} wort={["Fähnchen", "Fähnchen"]}
      mehr={wahl !== null && spielt ? <Schieber name={`Fähnchen bei ${wahl}`} links={schritt(-1)} rechts={schritt(1)} weg={weg}>x = {wahl}</Schieber> : undefined}
      feld={
        <div className="knb" style={masse(WEIT / 40, H / 40, FUSS)}>
          <svg ref={svg} className="knb-svg" viewBox={`0 0 ${WEIT} ${H}`} role="group" aria-label={name} {...griff}>
            <clipPath id={kappe}><rect x={0} y={OBEN - 8} width={WEIT} height={H} /></clipPath>
            <rect className="himmel" x={1} y={1} width={WEIT - 2} height={H - 2} rx={14} />
            {[5, 10, 15].filter((h) => h < yMax - 0.5).map((h) => <g key={h} className="hoehe"><path d={`M${SEITE + 4},${Y(h)}H${WEIT - 8}`} /><text x={10} y={Y(h)}>{h}</text></g>)}
            {/* Spur: fest, solange der Plan der geprüfte ist, sonst gestrichelt */}
            {da && plan.length > 0 && <polyline className={"spur" + (alt ? " alt" : gut ? " gut" : "")} clipPath={`url(#${kappe})`} points={spur(alt ? ende : x)} />}
            {gleich && t !== null && t > AN && gleich.map((i) => <text key={i} className="gleich" x={X((plan[i][0] + plan[i][1]) / 2)} y={Math.max(OBEN + 16, Y(flughoehe(plan, (plan[i][0] + plan[i][1]) / 2)) - 12)}>{plan[i][1] - plan[i][0]}</text>)}
            <path className="boden" d={`M4,${BODEN}H${WEIT - 4}V${BODEN + 6}H4Z`} />
            {mauern.map(([a, h]) => <Mauer key={a} x={X(a)} y={Y(h)} h={h * sy} zahl={h} rot={stoss?.was === "mauer" && stoss.x === a && !alt && flug === 1} />)}
            {lampen.map(([a, h]) => (
              <g key={a} className={"lampe" + (stoss?.was === "lampe" && stoss.x === a && !alt && flug === 1 ? " rot" : "")} transform={stoss?.x === a && !alt ? `rotate(${wackel} ${X(a)} 2)` : undefined}>
                <path className="kabel" d={`M${X(a)},2V${Y(h) - 24}`} />
                <circle className="birne" cx={X(a)} cy={Y(h) - 4.5} r={4.5} />
                <path className="schirm" d={`M${X(a) - 6},${Y(h) - 26}H${X(a) + 6}L${X(a) + 10.5},${Y(h) - 6}H${X(a) - 10.5}Z`} />
                <text x={X(a)} y={Y(h) - 15}>{h}</text>
              </g>
            ))}
            {Array.from({ length: L + 1 }, (_, n) => { const an = liste.includes(n); return <g key={n} className={"stelle" + (an ? " an" : "") + (n === (zug ? zug.x : wahl) ? " gewaehlt" : "")}><path className="strich" d={`M${X(n)},${BODEN + 6}v5`} />{an && <rect x={X(n) - Math.min(11, sx / 2 + 1)} y={BODEN + 12} width={Math.min(22, sx + 2)} height={19} rx={6} />}<text x={X(n)} y={BODEN + 22}>{n}</text></g>; })}
            {liste.map((n, i) => <g key={i} className={"fahne" + (n === (zug ? zug.x : wahl) ? " gewaehlt" : "")} transform={`translate(${X(n)} ${BODEN})`}><path className="stock" d="M0,2V-32" /><path className="tuch" d="M0,-33L15,-26.5L0,-20Z" /></g>)}
            <g className="ziel" transform={`translate(${X(L)} ${BODEN})`}><path className="napf" d="M-13,-9H13L9,3H-9Z" /><path className="napfrand" d="M-14,-9H14" /></g>
            {brett.verschieden && liste.length > 0 && ruhe.map(([a, b], i) => (i === ruhe.length - 1 || liste.length) && <g key={i} className="spanne"><path d={`M${X(a) + 3},${BODEN + 38}v5H${X(b) - 3}v-5`} /><text x={X((a + b) / 2)} y={BODEN + 53}>{b - a}</text></g>)}
            {/* Der Flummi: am Start, im Flug, oben aus dem Bild nur als Marke */}
            {alt || !da ? <Ball x={X(0)} y={BODEN - 8} /> : oben ? <g className="marke"><path d={`M${X(x) - 8},${OBEN + 13}L${X(x)},${OBEN + 1}L${X(x) + 8},${OBEN + 13}Z`} /></g> : <Ball x={X(ballX)} y={Math.min(Y(ballY) - (stoss && flug === 1 && faellt < 1 ? 0 : 8 * platt), BODEN - 8 * platt)} platt={platt} />}
            {schildX !== null && <g className="schild" transform={`translate(${Math.max(26, Math.min(WEIT - 26, schildX))} ${BODEN - 74})`}><rect x={-23} y={-18} width={46} height={36} rx={10} /><text>{zug!.x}</text></g>}
          </svg>
        </div>
      }
    />
  );
}

function Mauer({ x, y, h, zahl, rot }: { x: number; y: number; h: number; zahl: number; rot: boolean }) {
  const steine = Array.from({ length: Math.max(1, Math.floor(h / 8)) }, (_, i) => i);
  return (
    <g className={"mauer" + (rot ? " rot" : "")}>
      <rect className="koerper" x={x - 8} y={y} width={16} height={h} rx={1.5} />
      {steine.map((i) => i > 0 && <path key={i} className="fuge" d={`M${x - 8},${y + (i * h) / steine.length}h16`} />)}
      <rect className="tafel" x={x - 9.5} y={y + 2} width={19} height={16} rx={3} /><text x={x} y={y + 10.5}>{zahl}</text>
    </g>
  );
}
const Ball = ({ x, y, platt = 1 }: { x: number; y: number; platt?: number }) => <g className="ball" transform={`translate(${x} ${y}) scale(${2 - platt} ${platt})`}><circle r={8} /><path d="M-6,-4.6Q0,0 6,-4.6M-6,4.6Q0,0 6,4.6" /><circle className="glanz" cx={-3} cy={-3.6} r={1.8} /></g>;
