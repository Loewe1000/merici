// Ansicht der Brettart „tortenschnitt“: oben die Torte mit einem Namensschild je Stück, darunter je Person ein Streifen mit ihrer Geschmackskurve. Schnitte gehen
// durch alles hindurch und lassen sich ziehen, Antippen eines Stücks reicht es weiter. Erst nach „Prüfen“ füllen sich die Flächen und die Werte stehen da.
import { useId, useRef, useState, type ReactNode } from "react";
import { halbe, kaestchenText, LAENGE, stuecke, teiltAuf, wertFuer, type TortenschnittBrett, type TortenschnittStand } from "../../content/knobel/art-tortenschnitt";
import { FUSS, MitFuss } from "./EbenenTeile";
import { useFinger } from "./finger";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./schieber.css";
import "./tortenschnitt.css";

const W = 366, CM = 28, LINKS = 15, X = (x: number) => LINKS + x * CM, SCHILD = 44, TORTE = SCHILD + 16, DICK = 34, REIHE = 87, K = 14.4, OBEN = TORTE + DICK + 16, BODEN = (p: number) => OBEN + p * REIHE + 82, H = OBEN + 3 * REIHE + 4;
/** Früchte auf der Torte, eine je Zentimeter */
const FRUCHT = "MGMHGMHMGHMG";

export default function TortenschnittAnsicht({ brett, stand, onStand, stellen }: BrettProps<TortenschnittBrett>) {
  const { schnitte, personen } = stand, spielt = !!onStand, t = useAblauf(), muster = useId(), stk = stuecke(stand), n = stk.length, [gewaehlt, setWahl] = useState<number | null>(null), wahl = spielt && gewaehlt !== null && gewaehlt < schnitte.length ? gewaehlt : null;
  const zug = useRef<{ i: number; dx: number; schon: boolean } | null>(null), max = brett.hoechstens ?? brett.start.length;
  const gib = (s: number[], p: (number | null)[], mit = false) => onStand?.({ art: "tortenschnitt", schnitte: s, personen: p } satisfies TortenschnittStand, mit);
  const rueck = (i: number, x: number, mit = false) => { const neu = Math.max((schnitte[i - 1] ?? 0) + 1, Math.min((schnitte[i + 1] ?? LAENGE) - 1, x)); if (neu === schnitte[i]) return false; gib(schnitte.map((s, k) => (k === i ? neu : s)), personen, mit); return true; };
  const gibWeiter = (i: number) => gib(schnitte, personen.map((p, k) => (k === i ? (p === null ? 0 : p === 2 ? null : p + 1) : p)));
  // Schilder: gleich breit, damit auch ein schmales Stück gut zu treffen ist
  const sb = Math.min(92, (W - 12 - (n - 1) * 5) / n), sx = (i: number) => (W - n * sb - (n - 1) * 5) / 2 + i * (sb + 5), mitte = (i: number) => (X(stk[i][0]) + X(stk[i][1])) / 2;
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => {
      zug.current = null;
      if (p.y < SCHILD + 6) return;
      const i = schnitte.reduce((b, s, k) => (Math.abs(X(s) - p.x) < Math.abs(X(schnitte[b]) - p.x) ? k : b), 0), weit = Math.abs(X(schnitte[i]) - p.x);
      if (weit < 24) { zug.current = { i, dx: X(schnitte[i]) - p.x, schon: false }; setWahl(i); }
    },
    fahr: (p) => { const z = zug.current; if (z && p.weit && rueck(z.i, Math.round((p.x + z.dx - LINKS) / CM), z.schon)) z.schon = true; },
    hoch: (p) => {
      const z = zug.current; zug.current = null;
      if (p.weit) return;
      if (p.y < SCHILD + 6) { const i = stk.findIndex((_, k) => p.x >= sx(k) - 3 && p.x <= sx(k) + sb + 3); if (i >= 0) gibWeiter(i); }
      else if (p.y < TORTE + DICK + 4 && (!z || Math.abs(z.dx) > 9)) { const i = stk.findIndex(([a, e]) => p.x >= X(a) && p.x <= X(e)); if (i >= 0) gibWeiter(i); }
    },
    ab: () => { zug.current = null; },
  });
  useTasten(spielt, (taste) => { if ((taste !== "ArrowLeft" && taste !== "ArrowRight") || !schnitte.length) return false; const i = wahl ?? 0; setWahl(i); if (wahl !== null) rueck(i, schnitte[i] + (taste === "ArrowLeft" ? -1 : 1)); return true; });
  const kann = (d: 1 | -1) => (wahl === null || schnitte[wahl] + d <= (schnitte[wahl - 1] ?? 0) || schnitte[wahl] + d >= (schnitte[wahl + 1] ?? LAENGE) ? null : () => { rueck(wahl, schnitte[wahl] + d); });
  const weg = teiltAuf(brett) && wahl !== null && schnitte.length > 1 ? () => { gib(schnitte.filter((_, k) => k !== wahl), personen.flatMap((p, k) => (k === wahl + 1 ? [] : k === wahl ? [p ?? personen[k + 1]] : [p]))); setWahl(null); } : null;
  // ein neuer Schnitt halbiert das breiteste Stück
  const breit = stk.reduce((b, [a, e], i) => (e - a > stk[b][1] - stk[b][0] ? i : b), 0), dazu = teiltAuf(brett) && schnitte.length < max ? () => { const x = Math.round((stk[breit][0] + stk[breit][1]) / 2); gib([...schnitte.slice(0, breit), x, ...schnitte.slice(breit)], [...personen.slice(0, breit + 1), personen[breit], ...personen.slice(breit + 1)]); setWahl(breit); } : null;

  // ---- nach „Prüfen“: eine Person nach der anderen isst ----
  const q = (p: number) => (t === null ? 0 : teil(t, 0.03 + p * 0.3, 0.33 + p * 0.3)), neidfrei = !brett.mindestens;
  const eigen = (p: number) => wertFuer(brett, stand, p, p), froh = (p: number) => (neidfrei ? [0, 1, 2].every((o) => wertFuer(brett, stand, p, o) <= eigen(p)) : eigen(p) >= 2 * brett.mindestens!);
  const flaeche = (p: number, a: number, e: number) => { const k = brett.kurven[p]; let d = `M${X(a)},${BODEN(p)}`; for (let x = a; x <= e; x++) d += `L${X(x)},${BODEN(p) - k[x] * K}`; return `${d}L${X(e)},${BODEN(p)}Z`; };
  const knopf = (tun: (() => void) | null, was: string, inhalt: ReactNode, klasse = "") => <button type="button" data-keep-enter className={klasse} disabled={!tun} aria-label={was} onClick={() => tun?.()}>{inhalt}</button>, bild = (d: string) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
  return (
    <MitFuss
      klasse="knb-tortenschnitt" spielt={spielt}
      mehr={
        <div className="knb-schieber ts-leiste" role="group" aria-label="Schnitte">
          {wahl === null ? <span className="ts-anfang">Zieh einen Schnitt, tippe ein Stück an.</span> : <>
            {knopf(kann(-1), "Schnitt einen Zentimeter nach links", bild("M15 5L8 12L15 19"))}
            <span className="wo"><small>Schnitt bei</small>{schnitte[wahl]} cm</span>
            {knopf(kann(1), "Schnitt einen Zentimeter nach rechts", bild("M9 5L16 12L9 19"))}
          </>}
          {teiltAuf(brett) && wahl !== null && knopf(weg, "Schnitt weg", bild("M6 6L18 18M18 6L6 18"))}
          {teiltAuf(brett) && knopf(dazu, "Schnitt dazu", bild("M12 5V19M5 12H19"), "ts-dazu")}
        </div>
      }
      feld={
        <div className="knb" style={masse(W / 40, H / 40, FUSS)}>
          <svg ref={svg} {...griff} className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={stk.map(([a, e, p]) => `Stück von ${a} bis ${e} cm: ${p === null ? "noch niemand" : brett.personen[p]}`).join("; ") + "."}>
            <defs>
              <pattern id={`${muster}0`} width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path className="m0" d="M0,3.5H7" /></pattern>
              <pattern id={`${muster}1`} width={8} height={8} patternUnits="userSpaceOnUse"><circle className="m1" cx={4} cy={4} r={1.9} /></pattern>
              <pattern id={`${muster}2`} width={6} height={6} patternUnits="userSpaceOnUse"><path className="m2" d="M3,0V6" /></pattern>
            </defs>
            {/* Torte */}
            <g className="torte"><rect className="platte" x={X(0) - 9} y={TORTE + DICK - 1} width={LAENGE * CM + 18} height={5} rx={2.5} /><rect className="boden" x={X(0)} y={TORTE} width={LAENGE * CM} height={DICK} rx={5} /><path className="creme" d={`M${X(0)},${TORTE + 19}h${LAENGE * CM}`} />
              <path className="guss" d={`M${X(0)},${TORTE + 12}V${TORTE + 5}q0,-5 5,-5H${X(LAENGE) - 5}q5,0 5,5V${TORTE + 12}${Array.from({ length: 24 }, (_, i) => `q-3.5,${i % 3 ? 5 : 9} -7,0q-3.5,-3 -7,0`).join("")}Z`} />
              {[...FRUCHT].map((f, i) => (f === "M" ? <circle key={i} className="kirsche" cx={X(i + 0.5)} cy={TORTE - 1} r={4} /> : f === "G" ? <path key={i} className="blatt" d={`M${X(i + 0.5) - 5},${TORTE + 1}q5,-9 10,0z`} /> : <g key={i}><circle className="beere" cx={X(i + 0.5) - 3} cy={TORTE} r={3} /><circle className="beere" cx={X(i + 0.5) + 3} cy={TORTE - 1} r={3} /></g>))}</g>
            {stk.map(([a, e, p], i) => <g key={i} className={`schild p${p ?? "x"}`}>
              <path className="faden" d={`M${sx(i) + sb / 2},${SCHILD - 1}L${mitte(i)},${TORTE - 6}`} />
              {p !== null && <rect className="decke" x={X(a) + 1} y={TORTE + 20} width={(e - a) * CM - 2} height={DICK - 21} rx={2} />}
              {p !== null && <rect className="muster" x={X(a) + 1} y={TORTE + 20} width={(e - a) * CM - 2} height={DICK - 21} rx={2} fill={`url(#${muster}${p})`} />}
              <rect className="karte" x={sx(i)} y={2} width={sb} height={SCHILD - 4} rx={9} />
              {p !== null && <rect x={sx(i) + 4} y={SCHILD - 13} width={sb - 8} height={7} rx={2} fill={`url(#${muster}${p})`} />}
              <text x={sx(i) + sb / 2} y={p === null ? 22 : 17}>{p === null ? "?" : brett.personen[p]}</text>
            </g>)}

            {/* je Person ein Streifen */}
            {brett.personen.map((name, p) => {
              const k = brett.kurven[p], u = q(p), fertig = u === 1, w = eigen(p), zeigt = t !== null && u > 0;
              return (
                <g key={p} className={`streifen p${p}` + (stellen?.[0]?.[0] === p ? " gemeint" : "")}>
                  <path className="kasten" d={`${Array.from({ length: LAENGE + 1 }, (_, x) => `M${X(x)},${BODEN(p)}V${BODEN(p) - 4 * K}`).join("")}${[0, 1, 2, 3, 4].map((y) => `M${X(0)},${BODEN(p) - y * K}H${X(LAENGE)}`).join("")}`} />
                  <path className="flaeche" d={flaeche(p, 0, LAENGE)} />
                  {stk.map(([a, e, wer], i) => wer === p && <g key={i} className="meins"><path d={flaeche(p, a, e)} /><path d={flaeche(p, a, e)} fill={`url(#${muster}${p})`} /></g>)}
                  <path className="kurve" d={`M${k.map((y, x) => `${X(x)},${BODEN(p) - y * K}`).join("L")}`} />
                  <g className="name"><text x={X(0)} y={BODEN(p) - 4 * K - 14}>{name}</text>
                    {t !== null && u > 0 && <><Gesicht x={X(0) + Math.max(58, 14 + name.length * 8.2)} y={BODEN(p) - 4 * K - 15} froh={fertig && froh(p)} traurig={fertig && !froh(p)} />{!neidfrei && <text className="summe" x={X(LAENGE)} y={BODEN(p) - 4 * K - 14}>{kaestchenText(Math.round(w * u))} von 24 Kästchen</text>}</>}
                  </g>
                  {zeigt && stk.map(([a, e, wer], i) => (neidfrei || wer === p) && <Wert key={i} x={mitte(i)} y={BODEN(p) - 12} text={kaestchenText(halbe(k, a, e))} eigen={wer === p} schmal={e - a < 2} />)}
                </g>
              );
            })}
            {schnitte.map((s, i) => <g key={i} className={"schnitt" + (wahl === i ? " gewaehlt" : "")}>{["hof", "linie"].map((klasse) => <path key={klasse} className={klasse} d={`M${X(s)},${TORTE - 7}V${TORTE + DICK + 6}${[0, 1, 2].map((p) => `M${X(s)},${BODEN(p) - 4 * K - 1}V${BODEN(p) + 2}`).join("")}`} />)}{spielt && <><circle cx={X(s)} cy={TORTE + DICK + 6} r={9.5} /><path className="pfeile" d={`M${X(s) - 6},${TORTE + DICK + 6}l4,-3.6v7.2zM${X(s) + 6},${TORTE + DICK + 6}l-4,-3.6v7.2z`} /></>}</g>)}
          </svg>
        </div>
      }
    />
  );
}
const Wert = ({ x, y, text, eigen, schmal }: { x: number; y: number; text: string; eigen: boolean; schmal: boolean }) => { const b = text.length * 7.6 + (schmal ? 2 : 8); return <g className={"wert" + (eigen ? " eigen" : "")}><rect x={x - b / 2} y={y - 9} width={b} height={18} rx={5} /><text x={x} y={y + 0.5}>{text}</text></g>; };
const Gesicht = ({ x, y, froh, traurig }: { x: number; y: number; froh: boolean; traurig: boolean }) => <g className={"gesicht" + (froh ? " froh" : traurig ? " traurig" : "")} transform={`translate(${x} ${y})`}><circle r={8} /><path d={`M-2.8,-2.2v.2M2.8,-2.2v.2M-3.8,${froh ? 2 : traurig ? 4.4 : 3}Q0,${froh ? 6.4 : traurig ? 0.8 : 3} 3.8,${froh ? 2 : traurig ? 4.4 : 3}`} /></g>;
