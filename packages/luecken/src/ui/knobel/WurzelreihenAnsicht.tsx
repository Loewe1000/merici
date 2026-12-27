// Stäbe der Länge √n in Reihen legen: lückenlos, linksbündig, in wahrer Länge. Antippen legt in die gewählte Reihe, Ziehen in jede.
// Nach „Prüfen“ fährt eine Messlatte an den Enden entlang; fast gleiche Enden zeigt eine Lupe. Gelöst: Die Stäbe zerfallen in ihre Stücke
// (√18 in dreimal √2) und ordnen sich, bei vier Reihen falten sie sich zum Quadrat.
import { useState, type CSSProperties } from "react";
import { alleGleich, FAST, laenge, reihenZahlen, sorte, sorten, spanne, type WurzelreihenBrett, type WurzelreihenStand } from "../../content/knobel/art-wurzelreihen";
import { ausFach, draussen, fachVon, insFach } from "../../content/knobel/verteilen";
import { Term } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useTasten, useZiehen } from "./useZiehen";
import { WurzelText } from "./WurzelText";
import { useMasse } from "./ZahlenPult";
import "./wurzelreihen.css";

export default function WurzelreihenAnsicht({ brett, stand, onStand }: BrettProps<WurzelreihenBrett>) {
  const spielt = !!onStand, t = useAblauf(), n = brett.staebe.length, [wahl, setWahl] = useState(0), [voll, setVoll] = useState<{ reihe: number; bei: string } | null>(null);
  const [feld, { b, h }] = useMasse<HTMLDivElement>(366, 100);
  const reihen = reihenZahlen(brett, stand), jetzt = JSON.stringify(stand.faecher), hinweis = voll?.bei === jetzt ? voll : null;
  const setze = (neu: WurzelreihenStand) => { if (neu !== stand) onStand?.(neu); };
  const lege = (stab: number, reihe: number) => {
    const neu = insFach(stand, stab, reihe);
    if (laenge(reihenZahlen(brett, neu)[reihe]) > brett.platz) { setVoll({ reihe, bei: jetzt }); return; }
    setWahl(reihe); setze(neu);
  };
  const nimm = (stab: number) => { setWahl(fachVon(stand, stab)); setze(ausFach(stand, stab)); };
  const { zug, greife, klick, stil } = useZiehen(spielt, ({ stueck, fach }) => { if (fach === null) setze(ausFach(stand, stueck)); else if (fachVon(stand, stueck) !== fach) lege(stueck, fach); });
  useTasten(spielt, (taste) => {
    if (taste === "ArrowUp" || taste === "ArrowDown") { setWahl((wahl + (taste === "ArrowUp" ? brett.reihen - 1 : 1)) % brett.reihen); return true; }
    if (/^[1-9]$/.test(taste)) { const k = draussen(stand, n)[Number(taste) - 1]; if (k !== undefined) lege(k, wahl); return true; }
    if ((taste === "Backspace" || taste === "Delete") && stand.faecher[wahl].length) { nimm(stand.faecher[wahl].at(-1)!); return true; }
    return false;
  });
  const stab = (k: number, im: "reihe" | "vorrat") => {
    const w = brett.staebe[k], klasse = "wr-stab" + (w < 7 ? " kurz" : ""), lage = { width: `calc(var(--e) * ${Math.sqrt(w).toFixed(4)}${im === "vorrat" ? " * var(--kurz)" : ""})`, ...stil(k) } as CSSProperties, inhalt = <span className="wr-koerper"><Term text={`√${w}`} /></span>;
    return spielt
      ? <button key={k} type="button" className={klasse} style={lage} data-keep-enter aria-label={`Wurzel aus ${w}${im === "reihe" ? ", zurücknehmen" : ""}`} onClick={klick(() => (im === "reihe" ? nimm(k) : lege(k, wahl)))} {...greife(k)}>{inhalt}</button>
      : <span key={k} className={klasse} style={lage} role="img" aria-label={`Wurzel aus ${w}`}>{inhalt}</span>;
  };
  const e = b / brett.platz, fertig = t !== null && reihen.every((r) => r.length), gut = fertig && alleGleich(reihen), { lang, kurz, um } = spanne(reihen);
  const zerlegt = gut && t! > 0.36, ende = laenge(reihen[lang]) * e, zeile = h / brett.reihen, latte = fertig && !zerlegt ? teil(t!, 0, 0.34) : 0;
  return (
    <div className={"knb knb-wurzelreihen" + (brett.reihen > 2 ? " vier" : "")} style={{ "--platz": brett.platz, "--reihen": brett.reihen } as CSSProperties}>
      <div className="wr-reihen" ref={feld}>
        {stand.faecher.map((fach, r) => {
          const gewaehlt = spielt && r === wahl && draussen(stand, n).length > 0;
          return (
            <div key={r} className={"wr-reihe" + (gewaehlt ? " gewaehlt" : "") + (zug?.fach === r ? " ziel" : "")} data-fach={r} role="group" aria-label={`Reihe ${r + 1}: ${fach.map((k) => `Wurzel aus ${brett.staebe[k]}`).join(", ") || "leer"}`}>
              {spielt ? <button type="button" className="wr-grund" data-keep-enter aria-label={`Reihe ${r + 1} wählen`} aria-pressed={gewaehlt} onClick={() => setWahl(r)} /> : <span className="wr-grund" />}
              {!fach.length && <span className="wr-name" aria-hidden="true">Reihe {r + 1}</span>}
              <span className="wr-liegt" style={zerlegt ? { visibility: "hidden" } : undefined}>{fach.map((k) => stab(k, "reihe"))}</span>
            </div>
          );
        })}
        {latte > 0 && <span className="wr-latte" style={{ left: ende * latte }} aria-hidden="true" />}
        {fertig && !gut && um >= FAST && reihen.map((r, i) => (i === lang ? null : <span key={i} className="wr-luecke" style={{ left: laenge(r) * e, width: Math.max(0, ende - laenge(r) * e), top: i * zeile + 8, height: zeile - 16, opacity: teil(t!, 0.34, 0.6) }} aria-hidden="true" />))}
        {zerlegt && <Zerlegt reihen={reihen} e={e} zeile={zeile} b={b} h={h} t={t!} />}
        {fertig && !gut && um < FAST && <Lupe x={ende} y={((lang + kurz + 1) / 2) * zeile} b={b} oben={lang < kurz} fach={52 / (um * e)} auf={teil(t!, 0.36, 0.62)} />}
      </div>
      <p className="wr-hinweis" role="status">{hinweis ? `In Reihe ${hinweis.reihe + 1} ist kein Platz mehr.` : ""}</p>
      <div className="wr-vorrat" role="group" aria-label="Stäbe">
        {brett.staebe.map((w, k) => <span key={k} className="wr-fach" style={{ width: `max(44px, calc(var(--e) * ${Math.sqrt(w).toFixed(4)} * var(--kurz)))` }}>{fachVon(stand, k) < 0 && stab(k, "vorrat")}</span>)}
      </div>
    </div>
  );
}

/** Die beiden Enden stark vergrößert */
function Lupe({ x, y, b, oben, fach, auf }: { x: number; y: number; b: number; oben: boolean; fach: number; auf: number }) {
  const rund = Number(fach.toPrecision(1)), links = Math.min(b - 66, x + 22);
  return (
    <span className="wr-lupe" style={{ left: links, top: y, opacity: auf, transform: `translate(-50%, -50%) scale(${0.5 + auf / 2})` }} role="img" aria-label={`Die Enden der Reihen, ${rund}-fach vergrößert`}>
      <svg viewBox="-60 -60 120 120" aria-hidden="true"><rect className="wr-ende" x={-70} y={-34} width={oben ? 96 : 44} height={28} /><rect className="wr-ende" x={-70} y={0} width={oben ? 44 : 96} height={28} /><path className="wr-spalt" d="M-26 -42V36M26 -42V36" /></svg>
      <b>{rund >= 1000 ? rund.toLocaleString("de-DE").replace(".", "\u202f") : rund}-fach</b>
    </span>
  );
}

/** gelöst: jeder Stab in Stücken seiner Sorte, dann geordnet bzw. zum Quadrat gefaltet (in px der Reihenfläche) */
function Zerlegt({ reihen, e, zeile, b, h, t }: { reihen: number[][]; e: number; zeile: number; b: number; h: number; t: number }) {
  const kerne = sorten(reihen.flat()).map(([k]) => k), lang = laenge(reihen[0]), vier = reihen.length === 4, ordnen = vier ? 0 : teil(t, 0.6, 0.92), falten = vier ? teil(t, 0.55, 0.95) : 0;
  const dick = Math.min(zeile - 10, 64), seite = Math.min(h - 30, lang * e, b - 30), x0 = (b - seite) / 2, y0 = (h - seite) / 2, ecken = [[x0, y0], [x0 + seite, y0], [x0 + seite, y0 + seite], [x0, y0 + seite]];
  return (
    <svg className="wr-zerlegt" viewBox={`0 0 ${b} ${h}`} role="img" aria-label={vier ? "Die vier Reihen bilden den Rand eines Quadrats." : "Beide Reihen bestehen aus denselben Stücken."}>
      {reihen.map((reihe, r) => {
        let ab = 0;
        const stuecke = reihe.flatMap((n, s) => { const { mal, kern } = sorte(n); return Array.from({ length: mal }, () => { const x = ab; ab += Math.sqrt(kern); return { kern, x, s }; }); });
        const ziel = [...stuecke].sort((p, q) => p.kern - q.kern || p.x - q.x), nach = new Map<object, number>();
        let zu = 0; for (const s of ziel) { nach.set(s, zu); zu += Math.sqrt(s.kern); }
        const mitte = (r + 0.5) * zeile, [ex, ey] = ecken[r] ?? [0, 0], x = ex * falten, y = mitte + (ey - mitte) * falten, mass = 1 + (seite / (lang * e) - 1) * falten, d = dick + (Math.min(dick, 22) - dick) * falten;
        return (
          <g key={r} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${r * 90 * falten})`}>
            {stuecke.map((s, i) => { const w = Math.sqrt(s.kern) * e * mass, sx = (s.x + (nach.get(s)! - s.x) * ordnen) * e * mass; return <g key={i} className={`sorte s${kerne.indexOf(s.kern) % 3}`} transform={`translate(${sx.toFixed(2)} 0)`}><rect x={1} y={-d / 2} width={Math.max(1, w - 2)} height={d} rx={4} />{falten < 0.5 && <WurzelText zahl={s.kern} x={w / 2} y={1} g={Math.min(20, w * 0.44)} deckkraft={1 - falten * 2} />}</g>; })}
          </g>
        );
      })}
    </svg>
  );
}
