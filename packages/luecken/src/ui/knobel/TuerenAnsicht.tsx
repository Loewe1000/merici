// Türen: Plan Kinder × Türen, Antippen macht ein Kreuz. Nach „Prüfen“ laufen alle Verteilungen der Namen als Lämpchen durch; ein Lämpchen antippen
// (oder darüberwischen) zeigt im Plan, hinter welcher Tür in diesem Fall welcher Name hängt.
import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { faelleVon, fallGut, hatSchloss, kreuzeVon, type TuerenBrett } from "../../content/knobel/art-tueren";
import { useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { E, useZellen } from "./zellenzug";
import { useZiel } from "./useZiel";
import "./tueren.css";

const NAME = 140, KOPF = 84;
/** lange Ersatznamen (Namenssperre) kleiner setzen, sonst laufen sie in die Felder */
const eng = (name: string, px: number) => (name.length > 5 ? { fontSize: `${(px * 5) / name.length}px` } : undefined);
const HAAR = ["#5a3a1e", "#22262b", "#b5651d", "#c79a3a", "#7c2f1d"], HAUT = ["#f3cda8", "#a9714b", "#f6d9bd", "#8a5836", "#e8b88f"];
const Gesicht = ({ i }: { i: number }) => (
  <g className="gesicht" aria-hidden="true"><circle cx={0} cy={0} r={19} fill={HAUT[i]} /><path d={i % 2 ? "M-20 2Q-22 -22 0 -22Q22 -22 20 2Q14 -10 0 -10Q-14 -10 -20 2Z" : "M-20 14Q-26 -24 0 -23Q26 -24 20 14Q16 -6 6 -12Q-6 -4 -16 -5Z"} fill={HAAR[i]} /><circle cx={-6.5} cy={2} r={2.3} /><circle cx={6.5} cy={2} r={2.3} /><path className="mund" d="M-6 9Q0 14 6 9" /></g>
);

export default function TuerenAnsicht({ brett, stand, onStand }: BrettProps<TuerenBrett>) {
  const t = useAblauf(), spielt = !!onStand, n = brett.namen.length, faelle = faelleVon(n), text = stand.kreuze.join("");
  const gut = useMemo(() => faelle.map((f) => fallGut(n, stand.kreuze, f)), [faelle, n, stand]);
  const [wahl, setWahl] = useState<{ nr: number; zu: string } | null>(null), gewaehlt = t !== null && t >= 1 && wahl?.zu === text ? wahl.nr : null;
  const { svg, zeiger, feld } = useZellen({ spalten: n, zeilen: n, spielt, erstes: stand.kreuze.findIndex((_, i) => !hatSchloss(brett, i)), beginn: (i) => { if (!hatSchloss(brett, i)) onStand?.({ art: "tueren", kreuze: stand.kreuze.map((q, j) => (j === i ? 1 - q : q)) }); return false; } });
  // Lämpchen: 24 in zwei Reihen, 120 in sechs
  const je = n === 4 ? 12 : 20, reihen = faelle.length / je, breite = NAME + n * E, schritt = (breite - 12) / je, lampenHoehe = Math.max(schritt, 27) * reihen + 16, hoch = (lampenHoehe - 16) / reihen;
  const lampen = useRef<SVGSVGElement>(null), ziel = useZiel(lampen), zieht = useRef(false), lauf = t === null ? 0 : Math.round(Math.min(1, t / 0.94) * faelle.length);
  const zeige = (e: PointerEvent) => { const p = ziel(e); if (!p) return; const x = Math.floor((p.x - 6) / schritt), y = Math.floor((p.y - 8) / hoch); if (x >= 0 && y >= 0 && x < je && y < reihen) setWahl({ nr: y * je + x, zu: text }); };
  const taste = (e: KeyboardEvent) => { const s = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -je, ArrowDown: je } as Record<string, number>)[e.key]; if (!s) return; e.preventDefault(); setWahl({ nr: Math.max(0, Math.min(faelle.length - 1, (gewaehlt ?? -1) + s)), zu: text }); };
  const fall = gewaehlt === null ? null : faelle[gewaehlt], hoehe = KOPF + n * E;
  const lesbar = t !== null && t >= 1;
  return (
    <div className="knb knb-tueren" style={masse(breite / E, (hoehe + lampenHoehe) / E, 34)}>
      <svg ref={svg} className="knb-svg plan" style={{ height: `calc(var(--u) * ${hoehe / E})` }} viewBox={`${-NAME} ${-KOPF} ${breite} ${hoehe}`} role="group" aria-label="Plan: wer öffnet welche Tür" {...zeiger}>
        {Array.from({ length: n }, (_, x) => (
          <g key={x} className="tuer" transform={`translate(${(x + 0.5) * E} ${-KOPF})`} aria-label={`Tür ${x + 1}`}>
            <path className="blatt" d="M-30 80V14Q-30 4 -20 4H20Q30 4 30 14V80Z" />
            {fall ? <><rect className="zettel" x={-41} y={27} width={82} height={34} rx={5} /><text className="wer" style={eng(brett.namen[fall.indexOf(x)], 25)} y={52}>{brett.namen[fall.indexOf(x)]}</text></> : <><text className="nr" y={54}>{x + 1}</text><circle className="knauf" cx={21} cy={66} r={3.6} /></>}
          </g>
        ))}
        {brett.namen.map((name, y) => {
          const ist = kreuzeVon(n, stand.kreuze, y);
          return (
            <g key={name}>
              <rect className="zeile" x={-NAME} y={y * E + 3} width={NAME - 4} height={E - 6} rx={12} />
              <g transform={`translate(${-NAME + 27} ${y * E + (brett.je ? 34 : 50)})`}><Gesicht i={y} /></g>
              <text className="name" style={eng(name, 28)} x={-NAME + 54} y={y * E + (brett.je ? 43 : 59)}>{name}</text>
              {brett.je && <text className="zaehler" x={-NAME / 2} y={y * E + 81}>{ist} von {brett.je[y]}</text>}
            </g>
          );
        })}
        {stand.kreuze.map((q, i) => {
          const x = i % n, y = Math.floor(i / n), zu = hatSchloss(brett, i), hier = fall?.[y] === x;
          return (
            <g key={i} {...(zu ? { role: "img" } : feld(i))} className={"feld" + (q ? " an" : "") + (zu ? " zu" : "") + (hier ? (q ? " trifft" : " vorbei") : "")} aria-label={`${brett.namen[y]}, Tür ${x + 1}, ${zu ? "Schloss" : q ? "Kreuz" : "frei"}${hier ? ", hier hängt der Name" : ""}`}>
              <rect x={x * E + 3} y={y * E + 3} width={E - 6} height={E - 6} rx={12} />
              {zu && <g className="schloss" transform={`translate(${x * E + 50} ${y * E + 54})`}><path d="M-11 -7v-9a11 11 0 0 1 22 0v9" /><rect x={-18} y={-8} width={36} height={28} rx={5} /></g>}
              {q === 1 && <path className="kreuz" d={`M${x * E + 28} ${y * E + 28}l44 44m0 -44l-44 44`} />}
              {hier && <rect className="hier" x={x * E + 7} y={y * E + 7} width={E - 14} height={E - 14} rx={9} />}
            </g>
          );
        })}
      </svg>
      <svg
        ref={lampen} className={"knb-svg lampen" + (lesbar ? " lesbar" : "")} style={{ height: `calc(var(--u) * ${lampenHoehe / E})` }} viewBox={`0 0 ${breite} ${lampenHoehe}`}
        {...(lesbar ? { role: "slider", tabIndex: 0, "aria-valuemin": 1, "aria-valuemax": faelle.length, "aria-valuenow": (gewaehlt ?? 0) + 1, "aria-valuetext": gewaehlt === null ? "kein Fall gewählt" : `Fall ${gewaehlt + 1}, das Tor ${gut[gewaehlt] ? "geht auf" : "bleibt zu"}`, onKeyDown: taste } : { role: "img" })}
        aria-label={`${faelle.length} Fälle als Lämpchen`}
        onPointerDown={(e) => { if (!lesbar || e.button !== 0) return; zieht.current = true; e.currentTarget.setPointerCapture(e.pointerId); zeige(e); }} onPointerMove={(e) => { if (zieht.current) zeige(e); }} onPointerUp={() => { zieht.current = false; }} onPointerCancel={() => { zieht.current = false; }}
      >
        <rect className="brett" x={1} y={1} width={breite - 2} height={lampenHoehe - 2} rx={12} />
        {gut.map((g, i) => {
          const x = 6 + ((i % je) + 0.5) * schritt, y = 8 + (Math.floor(i / je) + 0.5) * hoch, r = Math.min(schritt, hoch) * 0.34, an = i < lauf;
          return <g key={i} className={"lampe" + (an ? (g ? " gut" : " aus") : "") + (i === gewaehlt ? " gewaehlt" : "")}><circle cx={x} cy={y} r={r} />{an && g && <path d={`M${x - r * 0.45} ${y}l${r * 0.33} ${r * 0.38}l${r * 0.6} ${-r * 0.75}`} strokeWidth={r * 0.24} />}{i === gewaehlt && <circle className="reif" cx={x} cy={y} r={r + 5} />}</g>;
        })}
      </svg>
      <p className="satz" aria-live="polite">{!lesbar ? `${faelle.length} Lämpchen: so viele Fälle gibt es.` : gewaehlt === null ? "Jedes Lämpchen zeigt dir seinen Fall." : gut[gewaehlt] ? "In diesem Fall finden alle ihren Namen." : (() => { const w = brett.namen.filter((_, k) => !stand.kreuze[k * n + faelle[gewaehlt][k]]); return w.length === 1 ? `${w[0]} findet den eigenen Namen nicht.` : `Hier finden ${w.length} Kinder ihren Namen nicht.`; })()}</p>
    </div>
  );
}
