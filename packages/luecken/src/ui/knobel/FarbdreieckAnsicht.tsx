// Ansicht der Brettart „farbdreieck“: zwei Töpfe antippen oder vom einen zum anderen ziehen, in der Mitte entsteht die Mischung. Darunter ein Platz je Mischung,
// ebenso zum Antippen. Nach „Prüfen“ werden die Mischungen der Reihe nach noch einmal gezeigt.
import { useRef, useState, type KeyboardEvent } from "react";
import { anteile, fehlende, gemischt, mitte, rezept, rezeptText, type FarbdreieckBrett, type FarbdreieckStand } from "../../content/knobel/art-farbdreieck";
import { useHinweis, useZug } from "./EbenenTeile";
import { useFinger, type Stelle } from "./finger";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import "./farbdreieck.css";

const WEIT = 366, SEITE = 296, HOCH = 345, H = (SEITE * Math.sqrt(3)) / 2, LINKS = (WEIT - SEITE) / 2, UNTEN = 49 + H, REIHE = 64;
const zu = ([r, , b]: readonly number[]): [number, number] => [LINKS + (SEITE * (b + r / 2)) / 64, UNTEN - (H * r) / 64], ortVon = (ton: string) => zu(anteile(ton));
// Rot, Gelb, Blau und ihre halben Mischungen, dazwischen weich
const ECKEN = [[214, 52, 45], [250, 210, 50], [40, 98, 190]], HALB: [number, number, number[]][] = [[0, 1, [240, 134, 40]], [0, 2, [126, 62, 146]], [1, 2, [70, 158, 82]]];
function farbe(t: readonly number[]): string {
  const [a, b, c] = t.map((n) => n / 64), w = [a, b, c];
  return `rgb(${[0, 1, 2].map((k) => Math.round(w.reduce((s, x, i) => s + x * x * ECKEN[i][k], 0) + HALB.reduce((s, [i, j, f]) => s + 2 * w[i] * w[j] * f[k], 0))).join(" ")})`;
}
const TEILE = 8, eck = (r: number, b: number) => zu([(r * 64) / TEILE, 0, (b * 64) / TEILE]).map((n) => n.toFixed(1)).join(",");
const MOSAIK = Array.from({ length: TEILE }, (_, r) => Array.from({ length: TEILE - r }, (__, b) => [0, 1].flatMap((k) => {
  if (k && b === TEILE - r - 1) return [];
  const m = [r + (k ? 2 : 1) / 3, 0, b + (k ? 2 : 1) / 3].map((n) => (n * 64) / TEILE);
  return [{ d: k ? `${eck(r + 1, b)} ${eck(r, b + 1)} ${eck(r + 1, b + 1)}` : `${eck(r, b)} ${eck(r, b + 1)} ${eck(r + 1, b)}`, f: farbe([m[0], 64 - m[0] - m[2], m[2]]) }];
}))).flat(2);
const LINIEN = Array.from({ length: 15 }, (_, i) => (i + 1) * 4).flatMap((n) => [[[n, 64 - n, 0], [n, 0, 64 - n]], [[64 - n, n, 0], [0, n, 64 - n]], [[64 - n, 0, n], [0, 64 - n, n]]].map((l) => ({ n, l: l.map(zu) })));
const BUCHSTABE = "RGB";

export default function FarbdreieckAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<FarbdreieckBrett>) {
  const { paare } = stand, spielt = !!onStand, toene = gemischt(stand), alle = [...brett.toepfe, ...toene], voll = paare.length >= brett.mischungen, t = useAblauf();
  const [wahl, setWahl] = useState<string | null>(null), [zieh, setZieh] = useState<{ von: string; x: number; y: number } | null>(null), [hinweis, sag] = useHinweis(paare.map(String).join()), von = useRef<string | null>(null), frisch = useRef("");
  const z = useZug(String(paare.length), 0.4, spielt), gewaehlt = wahl && alle.includes(wahl) ? wahl : null, da = t === null ? [] : fehlende(brett, stand);
  const mische = (a: string, b: string) => {
    setWahl(null);
    if (voll) { sag(`Alle ${brett.mischungen} Mischungen sind verbraucht. Nimm eine zurück.`); return; }
    if (alle.includes(mitte(a, b))) { sag("Diesen Farbton hast du schon."); return; }
    frisch.current = mitte(a, b);
    onStand?.({ art: "farbdreieck", paare: [...paare, [a, b]] } satisfies FarbdreieckStand);
  };
  const antippen = (ton: string) => {
    if (gewaehlt === ton) setWahl(null);
    else if (gewaehlt) mische(gewaehlt, ton);
    else if (voll) sag(`Alle ${brett.mischungen} Mischungen sind verbraucht. Nimm eine zurück.`);
    else setWahl(ton);
  };
  const nah = (p: Stelle, weit: number) => alle.map((ton) => { const [x, y] = ortVon(ton); return { ton, d: Math.hypot(x - p.x, y - p.y) }; }).filter((q) => q.d <= weit).sort((a, b) => a.d - b.d)[0]?.ton ?? null;
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => { von.current = nah(p, Math.max(30, 24 * p.je)); },
    fahr: (p) => { if (p.weit && von.current) setZieh({ von: von.current, x: p.x, y: p.y }); },
    hoch: (p) => {
      const a = von.current, b = nah(p, Math.max(26, 22 * p.je));
      von.current = null; setZieh(null);
      if (p.weit) { if (a && b && a !== b) mische(a, b); } else if (a) antippen(a); else setWahl(null);
    },
    ab: () => { von.current = null; setZieh(null); },
  });
  const taste = (ton: string) => (e: KeyboardEvent) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopPropagation(); antippen(ton); };
  // Ablauf: eine Mischung nach der anderen, am Ende die Bestellung
  const n = paare.length, schritt = t === null ? n : Math.min(n, Math.floor((t / 0.85) * n)), lauf = t === null || t >= 0.85 ? 1 : teil((t / 0.85) * n - schritt, 0, 0.8), fertig = t !== null && t >= 0.85;
  const ziel = zieh ? nah({ x: zieh.x, y: zieh.y, je: 1, weit: true, finger: false }, 26) : null, ende = zieh ? (ziel && ziel !== zieh.von ? ortVon(ziel) : [zieh.x, zieh.y]) : null;
  return (
    <div className="knb knb-farbdreieck" style={masse(WEIT / 40, (HOCH + REIHE) / 40)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 0 ${WEIT} ${HOCH}`} style={{ width: `calc(var(--u) * ${WEIT / 40})`, height: `calc(var(--u) * ${HOCH / 40})` }} role="group" aria-label={`Farbdreieck. Bestellt: ${brett.ziele.map(rezeptText).join("; ")}.`} {...griff}>
        <g className="mosaik">{MOSAIK.map((m) => <polygon key={m.d} points={m.d} fill={m.f} stroke={m.f} />)}</g>
        {LINIEN.map(({ n: k, l }, i) => <line key={i} className={k % 16 === 0 ? "netz stark" : k % 8 === 0 ? "netz" : "netz fein"} x1={l[0][0]} y1={l[0][1]} x2={l[1][0]} y2={l[1][1]} />)}
        <polygon className="umriss" points={["64-0-0", "0-64-0", "0-0-64"].map((e) => ortVon(e).join()).join(" ")} />
        {brett.ziele.map((ton, i) => {
          const hin = i ? WEIT - 116 : 0, offen = fertig && da.includes(ton);
          return (
            <g key={ton} className="bestellt" transform={`translate(${hin} 0)`}>
              <rect x={1} y={1} width={114} height={90} rx={11} />
              <text className="wort" x={11} y={16}>Bestellt</text>
              <circle cx={27} cy={57} r={16} fill={farbe(anteile(ton))} />
              <Zeilen ton={ton} x={51} y={57} />
              {fertig && <g className={offen ? "zeichen offen" : "zeichen da"} transform="translate(100 17)"><circle r={9} /><path d={offen ? "M-3.4,-3.4L3.4,3.4M3.4,-3.4L-3.4,3.4" : "M-4.2,.2L-1.2,3.4L4.4,-3.2"} /></g>}
            </g>
          );
        })}
        {paare.map(([a, b], i) => {
          const [x, y] = ortVon(a), [u, v] = ortVon(b), jetzt = t !== null && t < 0.85 && i === schritt;
          return <line key={i} className={"strecke" + (jetzt ? " jetzt" : "") + (gewaehlt === toene[i] ? " wahl" : "")} x1={x} y1={y} x2={u} y2={v} />;
        })}
        {brett.ziele.map((ton) => { const [x, y] = ortVon(ton); return <g key={ton} className={"ring" + (fertig && !da.includes(ton) ? " da" : "")} transform={`translate(${x} ${y})`}><circle className="hof" r={13.5} /><circle r={13.5} /></g>; })}
        {ende && zieh && <><line className="band" x1={ortVon(zieh.von)[0]} y1={ortVon(zieh.von)[1]} x2={ende[0]} y2={ende[1]} />{ziel && ziel !== zieh.von && <circle className="vorschau" cx={(ortVon(zieh.von)[0] + ende[0]) / 2} cy={(ortVon(zieh.von)[1] + ende[1]) / 2} r={8} />}</>}
        {alle.map((ton, i) => {
          const [x, y] = ortVon(ton), k = i - brett.toepfe.length, r = rezept(ton), grund = r.filter((m) => m > 0).length === 1, neu = k >= 0 && ((ton === frisch.current && z < 1 && t === null) || (t !== null && t < 0.85 && k === schritt)), weit = neu ? (t === null ? teil(z, 0, 1) : lauf) : 1;
          const wartet = t !== null && t < 0.85 && k > schritt, halb = grund ? 17 : 10.5;
          return (
            <g key={ton} className={"topf" + (gewaehlt === ton ? " wahl" : "") + (wartet ? " wartet" : "")} {...(spielt ? { role: "button", tabIndex: 0, "aria-label": `Topf ${rezeptText(ton)}`, "aria-pressed": gewaehlt === ton, onKeyDown: taste(ton) } : {})}>
              {neu && weit < 1 ? paare[k].map((e, j) => { const [u, v] = ortVon(e); return <circle key={j} cx={u + (x - u) * weit} cy={v + (y - v) * weit} r={halb} fill={farbe(anteile(e))} />; })
                : <>{gewaehlt === ton && <circle className="hell" cx={x} cy={y} r={halb + 6} />}<circle cx={x} cy={y} r={halb} fill={farbe(anteile(ton))} />{grund && <text className="buchstabe" x={x} y={y}>{BUCHSTABE[r.findIndex((m) => m > 0)]}</text>}{grund && <text className="wort name" x={x} y={i ? y + 32 : y - 34}>{rezeptText(ton)}</text>}{!grund && k < 0 && <Schild r={r} x={x} y={y} />}</>}
            </g>
          );
        })}
      </svg>
      <div className={"fd-reihe" + (spielt || !imSpiel ? "" : " ruht")} style={{ height: `calc(var(--u) * ${REIHE / 40})` }}>
        {hinweis ? <p key={hinweis.n} className="knb-einwand" role="status">{hinweis.text}</p> : Array.from({ length: brett.mischungen }, (_, i) => {
          const ton = toene[i];
          if (!ton) return <span key={i} className="fd-platz leer" aria-hidden="true">{i + 1}</span>;
          return <button key={i} type="button" className={"fd-platz" + (gewaehlt === ton ? " wahl" : "")} disabled={!spielt} aria-pressed={gewaehlt === ton} aria-label={`Mischung ${i + 1}: ${rezeptText(ton)}`} onClick={() => antippen(ton)}><i style={{ background: farbe(anteile(ton)) }} /><Kurz ton={ton} /></button>;
        })}
      </div>
    </div>
  );
}
/** je Farbe eine Zeile: „3 Blau“ */
function Zeilen({ ton, x, y }: { ton: string; x: number; y: number }) {
  const z = rezept(ton).flatMap((n, i) => (n ? [[n, ["Rot", "Gelb", "Blau"][i]] as const] : []));
  return <>{z.map(([n, wort], i) => <text key={wort} className="teile" x={x} y={y + (i - (z.length - 1) / 2) * 16.5}><tspan className="zahl" x={x + 13}>{n}</tspan><tspan x={x + 18}>{wort}</tspan></text>)}</>;
}
/** fertig gemischter Topf: seine Teile stehen außen neben dem Dreieck, bei einem Topf im Inneren darunter */
function Schild({ r, x, y }: { r: number[]; x: number; y: number }) {
  const rand = r.indexOf(0), [wo, dx, dy]: ["start" | "middle" | "end", number, number] = rand === 2 ? ["end", -17, -3] : rand === 1 ? ["start", 17, -3] : ["middle", 0, 23];
  return <text className="schild" x={x + dx} y={y + dy} textAnchor={wo}>{r.flatMap((n, i) => (n ? [`${n} ${BUCHSTABE[i]}`] : [])).join(", ")}</text>;
}
const Kurz = ({ ton }: { ton: string }) => <span className={"fd-kurz" + (rezept(ton).join("").length > 4 || rezept(ton).filter((n) => n > 9).length ? " eng" : "")}>{rezept(ton).map((n, i) => (n ? <span key={i}>{n}<b>{BUCHSTABE[i]}</b></span> : null))}</span>;
