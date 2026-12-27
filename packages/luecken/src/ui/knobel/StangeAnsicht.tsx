// Form „stange“ des Zahlenbretts: Vögel auf einer Stange, darunter je Runde ein Streifen mit gleich langen Teilen. Vögel stellt man mit Tasten,
// mit − und + oder mit dem Finger auf der Stange. Nach „Prüfen“ leuchten die Runden der Reihe nach auf, bis zur ersten, die nicht stimmt.
import { useRef, type PointerEvent } from "react";
import { Lock, Minus, Plus } from "lucide-react";
import type { ZahlenBrett } from "../../content/knobel";
import { ersterFehler, grenze, stangenSchritte, vogelPlaetze } from "../../content/knobel/form-stange";
import { SvgTerm } from "./Gesetzt";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { Halteknopf, useFeldwahl, Zeichnung, Ziffernpult } from "./ZahlenPult";
import "./stange.css";

/** Vogel, Füße bei (x, y), Höhe g */
function Vogel({ x, y, g, nr, klasse }: { x: number; y: number; g: number; nr: number; klasse: string }) {
  return (
    <g className={`vogel ${klasse}`} transform={`translate(${x} ${y}) scale(${g / 40})`}>
      <path className="bein" d="M-4 0V-7M4 0V-7" /><path className="schwanz" d="M-12 -14L-24 -7L-20 -18Z" />
      <path className="leib" d="M-15 -18C-15 -32 -4 -40 5 -40C13 -40 17 -34 16 -26C15 -13 8 -6 -1 -6C-9 -6 -15 -10 -15 -18Z" /><path className="schnabel" d="M15 -33L23 -30L15 -27Z" /><circle className="auge" cx={9} cy={-32} r={1.9} />
      <text x={-1} y={-16.5} fontSize={17} textAnchor="middle" dominantBaseline="central">{nr}</text>
    </g>
  );
}

export default function StangeAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), { ablauf } = useLage(), wahl = useFeldwahl(brett, stand, onStand), { aktiv } = wahl;
  const plaetze = vogelPlaetze(brett, stand), n = plaetze.length, N = stangenSchritte(brett), runden = Array.from({ length: n - 1 }, (_, i) => i + 2);
  const fehler = ablauf && plaetze.every((p) => p !== null) ? ersterFehler(plaetze as number[], N) : null, bis = fehler?.runde ?? n;
  const zug = useRef<{ vogel: number; x: number; bewegt: boolean; mit: boolean; setzt: boolean } | null>(null), spielt = !!onStand, zeigtTasten = spielt || !!imSpiel;
  const feld = brett.felder[aktiv], name = feld?.titel ?? `${aktiv + 1}. Vogel`;

  return (
    <div className="knb knb-mitpult knb-stange">
      <Zeichnung lesen={250} rolle={spielt ? "group" : "img"} start={{ b: 366, h: 290 }} name={`Stange von 0 bis 1. ${plaetze.map((p, i) => `${i + 1}. Vogel ${p === null ? "sitzt noch nicht" : `bei ${stand.texte[i]}`}`).join(", ")}.`}>
        {({ b, h }) => {
          const eng = b < 560, riesig = b > 780 && h > 600, links = eng ? 28 : 44, breit = b - links - (eng ? 12 : 20), x = (p: number) => links + (p / N) * breit, g = Math.min(eng ? 34 : riesig ? 74 : 58, h * 0.17), stange = g + (eng ? 8 : 14);
          const je = Math.min(eng ? 46 : riesig ? 126 : 92, (h - stange - (eng ? 16 : 30)) / runden.length), oben = stange + (eng ? 16 : 30), hoch = eng ? 16 : Math.min(48, je * 0.46), schrift = Math.max(12, Math.min(riesig ? 26 : 18, je * 0.27));
          const platz = (e: PointerEvent) => { const r = (e.currentTarget as Element).getBoundingClientRect(); return Math.max(1, Math.min(N - 1, Math.round(((e.clientX - r.left - 14) / breit) * N))); };
          const runter = (e: PointerEvent<SVGRectElement>) => {
            if (!spielt || e.button !== 0) return;
            const hier = platz(e), nah = plaetze.map((p, i) => ({ i, d: p === null || brett.felder[i].fest ? Infinity : Math.abs(p - hier) * (breit / N) - (i === aktiv ? 4 : 0) })).sort((p, q) => p.d - q.d)[0];
            e.currentTarget.setPointerCapture(e.pointerId);
            // Ziehen nimmt den nächsten Vogel. Tippen wählt nur einen Vogel, den man wirklich trifft, sonst kommt der gewählte hierher, auch dicht daneben
            const trifft = nah.d < g * 0.42 && plaetze[aktiv] !== null;
            zug.current = { vogel: nah.d < g * 0.75 ? nah.i : aktiv, x: e.clientX, bewegt: false, mit: false, setzt: !trifft };
            if (trifft) wahl.waehle(nah.i);
          };
          const bewegt = (e: PointerEvent<SVGRectElement>) => {
            const z = zug.current;
            if (!z || (!z.bewegt && Math.abs(e.clientX - z.x) < 5)) return;
            if (!z.bewegt) wahl.waehle(z.vogel);
            z.bewegt = true; const p = platz(e);
            if (p !== plaetze[z.vogel]) { wahl.stelle(z.vogel, p / N, z.mit); z.mit = true; }
          };
          const hoch2 = (e: PointerEvent<SVGRectElement>) => { const z = zug.current; zug.current = null; if (z && !z.bewegt && z.setzt && !brett.felder[aktiv].fest) wahl.stelle(aktiv, platz(e) / N); };
          const folge = plaetze.map((_, i) => i).sort((p, q) => Number(p === aktiv) - Number(q === aktiv));
          return (
            <>
              <rect className="stange" x={links - 8} y={stange} width={breit + 16} height={eng ? 6 : 9} rx={4} />
              {Array.from({ length: 11 }, (_, i) => <line key={i} className="marke" x1={x((i * N) / 10)} x2={x((i * N) / 10)} y1={stange + (eng ? 6 : 9)} y2={stange + (eng ? 6 : 9) + (i % 5 ? 3 : 6)} />)}
              {folge.map((i) => plaetze[i] !== null && <Vogel key={i} x={x(plaetze[i]!)} y={stange + 1} g={g} nr={i + 1} klasse={brett.felder[i].fest ? "fest" : spielt && i === aktiv ? "aktiv" : ""} />)}
              {spielt && <rect className="greif" x={links - 14} y={0} width={breit + 28} height={stange + 14} onPointerDown={runter} onPointerMove={bewegt} onPointerUp={hoch2} onPointerCancel={() => { zug.current = null; }} />}
              {runden.map((k, r) => {
                const y = oben + r * je, von = r / runden.length, da = t !== null && k <= bis ? teil(t, von, von + 0.6 / runden.length) : 0, falsch = fehler?.runde === k;
                return (
                  <g key={k} className={"runde" + (da > 0.5 ? (falsch ? " falsch" : " passt") : "")}>
                    <text className="nummer" x={links - (eng ? 16 : 24)} y={y + hoch / 2} fontSize={schrift * 1.15} textAnchor="middle" dominantBaseline="central">{k}</text>
                    {Array.from({ length: k }, (_, i) => <rect key={i} className={"feld" + (i % 2 ? " zwei" : "")} x={x((i * N) / k)} y={y} width={breit / k} height={hoch} />)}
                    {da > 0 && !falsch && <rect className="hell" x={links} y={y} width={breit * da} height={hoch} />}
                    {da > 0 && falsch && fehler!.teil !== undefined && <rect className="luecke" x={x((fehler!.teil * N) / k) + 1.5} y={y + 1.5} width={breit / k - 3} height={hoch - 3} opacity={da} />}
                    <rect className="rahmen" x={links} y={y} width={breit} height={hoch} />
                    {Array.from({ length: k - 1 }, (_, i) => <g key={i}><line className="grenze" x1={x(((i + 1) * N) / k)} x2={x(((i + 1) * N) / k)} y1={y} y2={y + hoch + 3} /><SvgTerm text={grenze(i + 1, k)} x={x(((i + 1) * N) / k)} y={y + hoch + 3 + schrift * (eng ? 0.98 : 1.12)} g={schrift * 0.86} /></g>)}
                    {plaetze.slice(0, k).map((p, i) => p !== null && <g key={i} className={"punkt" + (falsch && da > 0.5 && fehler!.vogel === i + 1 ? " auf" : "")}><circle cx={x(p)} cy={y + hoch / 2} r={Math.min(hoch * 0.46, 13)} /><text x={x(p)} y={y + hoch / 2 + 0.5} fontSize={Math.min(hoch * 0.62, 17)} textAnchor="middle" dominantBaseline="central">{i + 1}</text></g>)}
                    {da > 0.5 && <path className="zeichen" transform={`translate(${links + breit + (eng ? 1 : 4)} ${y + hoch / 2 - 5})`} d={falsch ? "M1 1L9 9M9 1L1 9" : "M1 5L4 9L10 0"} />}
                  </g>
                );
              })}
            </>
          );
        }}
      </Zeichnung>
      <div className="knb-voegel" role="group" aria-label="Vögel">
        {brett.felder.map((f, i) => {
          const [, nach = ""] = (stand.texte[i] ?? "").split(","), inhalt = <><span className="nr">{i + 1}</span><span className="wert">0,<span className={"ziffern" + (nach ? "" : " leer")}>{nach || "_".repeat(f.komma ?? 2)}</span></span></>, sagt = `${i + 1}. Vogel: ${nach ? stand.texte[i] : "leer"}`;
          return f.fest !== undefined || !spielt
            ? <span key={i} className={"knb-vogelfeld" + (f.fest !== undefined ? " fest" : "")} role="img" aria-label={sagt + (f.fest !== undefined ? ", fest" : "")}>{inhalt}{f.fest !== undefined && <Lock aria-hidden="true" />}</span>
            : <button key={i} type="button" className={"knb-vogelfeld" + (i === aktiv ? " aktiv" : "")} aria-pressed={i === aktiv} aria-label={sagt} onClick={() => wahl.waehle(i)} data-keep-enter>{inhalt}</button>;
        })}
      </div>
      {zeigtTasten && <Ziffernpult wahl={wahl} aus={!spielt} name={name} />}
      {zeigtTasten && (
        <div className={"knb-vogelschritt" + (spielt ? "" : " aus")}>
          <Halteknopf name={`${name} nach links`} aus={!wahl.kann(-1)} tun={() => wahl.schritt(-1)}><Minus size={22} strokeWidth={2.6} aria-hidden="true" /></Halteknopf>
          <span>{plaetze[aktiv] === null ? `${name}: Tippe auf die Stange` : `${name} bei ${stand.texte[aktiv]}`}</span>
          <Halteknopf name={`${name} nach rechts`} aus={!wahl.kann(1)} tun={() => wahl.schritt(1)}><Plus size={22} strokeWidth={2.6} aria-hidden="true" /></Halteknopf>
        </div>
      )}
    </div>
  );
}
