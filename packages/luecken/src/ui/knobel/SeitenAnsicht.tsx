// Wer steht auf? Oben die Kinder mit ihren Zahlen für x, darunter die zwei Seiten einer Gleichung (oder zwei Gleichungen untereinander), unten der
// Vorrat. Bei einer Gleichung wandert eine Karte beim Antippen links, rechts, zurück; bei zweien erst die Karte, dann die Seite antippen. Ziehen
// geht immer. Liegen alle Karten, steht unter jedem Kind <, = oder >. Nach „Prüfen“ stehen die Kinder mit = auf.
import { useEffect, useState, type KeyboardEvent } from "react";
import { seitenVoll, vergleicheSeiten, type SeitenBrett } from "../../content/knobel/art-seiten";
import { ausFach, draussen, fachVon, insFach } from "../../content/knobel/verteilen";
import { gesprochen, Term } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useTasten, useZiehen } from "./useZiehen";
import "./seiten.css";

const MEHR = 6;
export default function SeitenAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<SeitenBrett>) {
  const spielt = !!onStand, zwei = brett.gleichungen === 2, hoechstens = zwei ? MEHR : 99, [wahl, setWahl] = useState<number | null>(null), rest = draussen(stand, brett.karten.length), voll = seitenVoll(brett, stand);
  useEffect(() => { if (!spielt) setWahl(null); }, [spielt]);
  const setze = (s: typeof stand) => { if (s !== stand) onStand?.(s); setWahl(null); };
  const z = useZiehen(spielt, ({ stueck, fach }) => setze(fach === null ? ausFach(stand, stueck) : insFach(stand, stueck, fach, hoechstens)));
  const tippKarte = (k: number) => {
    if (!spielt) return;
    if (zwei) { setWahl(wahl === k ? null : k); return; }
    const f = fachVon(stand, k);
    setze(f === 1 ? ausFach(stand, k) : insFach(stand, k, f + 1));
  };
  const tippFach = (f: number) => { if (spielt && wahl !== null) setze(insFach(stand, wahl, f, hoechstens)); };
  useTasten(spielt, (taste) => {
    if (taste === "Escape" && wahl !== null) { setWahl(null); return true; }
    if ((taste === "Backspace" || taste === "Delete") && wahl !== null) { setze(ausFach(stand, wahl)); return true; }
    const k = /^[1-9]$/.test(taste) ? Number(taste) - 1 : -1;
    if (k >= 0 && k < brett.karten.length) { tippKarte(k); return true; }
    return false;
  });
  const karte = (k: number) => {
    const text = brett.karten[k], f = fachVon(stand, k), wo = f < 0 ? "noch nicht gelegt" : `${zwei ? (f < 2 ? "oben " : "unten ") : ""}${f % 2 ? "rechts" : "links"}`;
    if (!spielt) return <span key={k} className="knb-karte st-karte"><Term text={text} /></span>;
    return <button key={k} type="button" className={"knb-karte st-karte" + (wahl === k ? " gewaehlt" : "")} data-keep-enter aria-pressed={zwei ? wahl === k : undefined} aria-label={`Karte ${gesprochen(text)}, ${wo}`} style={z.stil(k)} {...z.greife(k)} onClick={(e) => { e.stopPropagation(); z.klick(() => tippKarte(k))(); }}><Term text={text} /></button>;
  };
  const fach = (f: number) => (
    <div key={f} className={"st-fach" + (stand.faecher[f].length > (zwei ? 4 : 6) ? " eng" : "") + (z.zug?.fach === f ? " ziel" : "") + (wahl !== null ? " lockt" : "") + (stand.faecher[f].length ? "" : " leer")} data-fach={f} role="group" tabIndex={spielt && wahl !== null ? 0 : undefined}
      aria-label={`${zwei ? (f < 2 ? "Oben " : "Unten ") : ""}${f % 2 ? "rechte" : "linke"} Seite`} onClick={() => tippFach(f)} onKeyDown={(e: KeyboardEvent) => { if ((e.key === "Enter" || e.key === " ") && wahl !== null && e.target === e.currentTarget) { e.preventDefault(); e.stopPropagation(); tippFach(f); } }}>
      {stand.faecher[f].map(karte)}
    </div>
  );
  return (
    <div className={"knb knb-seiten" + (zwei ? " zwei" : "")}>
      {Array.from({ length: brett.gleichungen }, (_, g) => (
        <div key={g} className="st-gleichung">
          <Kinder zeichen={vergleicheSeiten(brett, stand, g)} zeigt={voll} knapp={zwei} spaeter={g * 0.25} />
          <div className="st-seiten">{fach(2 * g)}<span className="st-gleich"><Term text="=" /></span>{fach(2 * g + 1)}</div>
        </div>
      ))}
      {(spielt || imSpiel || rest.length > 0) && <div className="st-vorrat" role="group" aria-label="Karten">{Array.from({ length: brett.karten.length }, (_, k) => <span key={k} className="st-stelle">{rest.includes(k) && karte(k)}</span>)}</div>}
    </div>
  );
}

const HAARE = ["#5b3a1e", "#2d2622", "#b5762b", "#7b3f1d", "#3d3330"], HAUT = ["#f3cda9", "#d9a273", "#a96f45", "#f0c09a", "#7d4f31"];
/** Reihe Kinder hinter einer Bank: sitzen, oder stehen mit den Armen oben. Ihre Zahl steht auf der Bank, darunter das Zeichen zwischen den Seiten */
function Kinder({ zeichen, zeigt, knapp, spaeter }: { zeichen: { x: number; zeichen: -1 | 0 | 1 }[]; zeigt: boolean; knapp: boolean; spaeter: number }) {
  const t = useAblauf(), n = zeichen.length, bank = knapp ? 1.3 : 1.55, h = bank + 1.2, steht = zeichen.filter((k) => zeigt && t !== null && k.zeichen === 0).map((k) => k.x);
  return (
    <svg className="st-kinder" viewBox={`0 0 ${n} ${h}`} role="img" aria-label={`Kinder mit den Zahlen ${String(zeichen[0].x).replace("-", "−")} bis ${zeichen[n - 1].x}.${zeigt ? ` Gleich ist es bei ${zeichen.filter((k) => k.zeichen === 0).map((k) => String(k.x).replace("-", "−")).join(", ") || "keinem"}.` : ""}${t !== null ? ` ${steht.length ? `Es stehen auf: ${steht.join(", ").replace(/-/g, "−")}` : "Niemand steht auf"}.` : ""}`}>
      {zeichen.map(({ zeichen: q }, i) => {
        const auf = zeigt && t !== null && q === 0 ? teil(t, spaeter + 0.04 + i * 0.045, spaeter + 0.26 + i * 0.045) : 0, y = bank - 0.32 - auf * (bank - 0.88);
        return (
          <g key={i} transform={`translate(${i + 0.5} ${y})`}>
            {auf > 0.4 && <path className="arme" stroke={HAUT[i % 5]} d="M-.2,.3L-.34,-.12M.2,.3L.34,-.12" />}
            <path className={`koerper c${i % 3}`} d={`M-.27,${(bank + 0.3 - y).toFixed(3)}V.42Q-.27,.2 0,.2T.27,.42V${(bank + 0.3 - y).toFixed(3)}Z`} />
            <circle className="kopf" r={0.23} fill={HAUT[(i * 2) % 5]} />
            <path fill={HAARE[i % 5]} d={i % 2 ? "M-.25,.02C-.27,-.3 .27,-.3 .25,.02C.12,-.1 -.05,-.12 -.25,.02Z" : "M-.25,.16C-.34,-.32 .34,-.32 .25,.16L.2,-.04C.06,-.1 -.08,-.08 -.2,-.04Z"} />
            <circle className="auge" cx={-0.08} cy={0.04} r={0.026} /><circle className="auge" cx={0.08} cy={0.04} r={0.026} />
            <path className="mund" d={auf > 0.4 ? "M-.08,.11Q0,.19 .08,.11" : "M-.06,.13H.06"} />
          </g>
        );
      })}
      <rect className="bank" x={0.03} y={bank} width={n - 0.06} height={0.5} rx={0.08} />
      {zeichen.map(({ x, zeichen: q }, i) => (
        <g key={x}>
          <g transform={`translate(${i + 0.5} ${bank + 0.26}) scale(.01)`}><text className="zahl" fontSize={39}>{String(x).replace("-", "−")}</text></g>
          {zeigt && <g className={"zeichen" + (q === 0 ? " gleich" : "")} transform={`translate(${i + 0.5} ${bank + 0.89})`}><rect x={-0.36} y={-0.25} width={0.72} height={0.5} rx={0.12} /><path d={q === 0 ? "M-.17,-.075H.17M-.17,.075H.17" : q < 0 ? "M.17,-.18L-.17,0L.17,.18" : "M-.17,-.18L.17,0L-.17,.18"} /></g>}
        </g>
      ))}
    </svg>
  );
}
