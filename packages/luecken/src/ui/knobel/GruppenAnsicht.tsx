// Brettart „gruppen“: je Gruppe ein Zahlenstrahl von 0 bis 20 mit ihren Kindern und dem Durchschnitt als Strich. Zwei Gruppen: Antippen schickt ein
// Kind hinüber. Drei Gruppen: Kind antippen, dann Gruppe antippen. Ziehen geht immer. Nach „Prüfen“ laufen die Wechsel noch einmal ab.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { GRUPPEN, schicke, schnitt, schnittPaar, schnittText, wohnt, type GruppenBrett } from "../../content/knobel/art-gruppen";
import { alsZahl, vergleiche } from "../../content/knobel/bruch";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { Zeichnung } from "./ZahlenPult";
import "./gruppen.css";

const KLASSE = ["rot", "blau", "gelb"], ZEICHEN = ["M0 -6A6 6 0 1 1 -.01 -6Z", "M-5.4 -5.4H5.4V5.4H-5.4Z", "M0 -7L6.8 5H-6.8Z"];
/** Lage je Kind: enge Nachbarn rutschen eine Reihe höher */
function reihen(brett: GruppenBrett, wo: readonly number[], g: number, eng: number): Map<number, number> {
  const enden: number[] = [], aus = new Map<number, number>();
  brett.kinder.map(([p], i) => ({ p, i })).filter(({ i }) => wo[i] === g).sort((a, b) => a.p - b.p || a.i - b.i).forEach(({ p, i }) => {
    let r = enden.findIndex((e) => p - e >= eng);
    if (r < 0) r = enden.length;
    enden[r] = p; aus.set(i, r);
  });
  return aus;
}

export default function GruppenAnsicht({ brett, stand, onStand }: BrettProps<GruppenBrett>) {
  const t = useAblauf(), spielt = !!onStand, G = brett.gruppen, { zuege } = stand, n = zuege.length;
  const [gewaehlt, setGewaehlt] = useState<number | null>(null), [satz, setSatz] = useState(""), [zug, setZug] = useState<{ kind: number; dx: number; dy: number; nach: number } | null>(null);
  const start = useRef<{ kind: number; x: number; y: number; zieht: boolean } | null>(null);
  useEffect(() => { if (!spielt) { setGewaehlt(null); setZug(null); } }, [spielt]);
  useEffect(() => { setSatz(""); setGewaehlt(null); }, [stand]);
  // Film: 0 bis 0,92 alle Wechsel nacheinander, sonst der jetzige Stand
  const film = t !== null && t < 0.92 && n > 0, weit = film ? (t / 0.92) * n : n, k = film ? Math.min(n - 1, Math.floor(weit)) : n, p = film ? teil(weit - k, 0.15, 0.85) : 0;
  const wo = wohnt(brett, zuege, k), danach = film ? wohnt(brett, zuege, k + 1) : wo, anfang = wohnt(brett, []), steht = film && p > 0.5 ? danach : wo;
  const gib = (kind: number, nach: number) => {
    const neu = schicke(brett, stand, kind, nach);
    if (typeof neu === "string") setSatz(neu); else if (neu !== stand) onStand?.(neu); else setSatz("");
    setGewaehlt(null);
  };
  const tippe = (kind: number) => { if (!spielt) return; if (G === 2) gib(kind, 1 - wo[kind]); else { setSatz(""); setGewaehlt(gewaehlt === kind ? null : kind); } };
  const taste = (tun: () => void) => (e: KeyboardEvent) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopPropagation(); tun(); };

  return (
    <div className="knb knb-mitpult knb-gruppen">
      <Zeichnung lesen={G * 142} rolle={spielt ? "group" : "img"} start={{ b: 366, h: G * 136 }} name={Array.from({ length: G }, (_, g) => `${GRUPPEN[g]}: ${brett.kinder.filter((_, i) => steht[i] === g).map(([x]) => x).join(", ")}, Durchschnitt ${schnittText(schnitt(brett, steht, g)!)}`).join(". ")}>
        {({ b, h }) => {
          const luecke = 8, f = h > 760 ? 1.3 : 1, bh = Math.min(250, (h - luecke * (G - 1)) / G), rand = (h - G * bh - luecke * (G - 1)) / 2, by = (g: number) => rand + g * (bh + luecke);
          const eng = b < 560, innen = eng ? 26 : 38 * f, gross = Math.min(eng ? 36 : 52 * f, bh * 0.33), x = (z: number) => innen + (z / 20) * (b - 2 * innen), kopf = eng ? 25 : 32 * f, achse = bh - (eng ? 22 : 27 * f), proPunkt = (b - 2 * innen) / 20, hoechste = Math.max(...Array.from({ length: G }, (_, g) => Math.max(...reihen(brett, wo, g, (gross - 2) / proPunkt).values()))), d = eng && hoechste > 1 ? 30 : gross, abstand = (d - 2) / proPunkt;
          const stufen = Array.from({ length: G }, (_, g) => reihen(brett, wo, g, abstand)), nachStufen = film ? Array.from({ length: G }, (_, g) => reihen(brett, danach, g, abstand)) : stufen;
          const y = (i: number, haus: readonly number[], st: Map<number, number>[]) => { const g = haus[i], anzahl = Math.max(...st[g].values()) + 1, hub = Math.min(d + 1, anzahl > 1 ? (achse - kopf - d - (eng ? 4 : 0)) / (anzahl - 1) : 0); return by(g) + achse - 3 - d / 2 - (st[g].get(i) ?? 0) * hub; };
          const gruppeUnter = (e: { clientY: number }, el: Element) => { const oben = e.clientY - el.closest("svg")!.getBoundingClientRect().top - rand; return Math.max(0, Math.min(G - 1, Math.floor(oben / (bh + luecke)))); };
          return (
            <>
              {Array.from({ length: G }, (_, g) => {
                const vorher = schnitt(brett, anfang, g)!, a = schnitt(brett, wo, g)!, e = schnitt(brett, danach, g)!, jetzt = schnitt(brett, steht, g)!, wert = alsZahl(a) + (alsZahl(e) - alsZahl(a)) * p, um = vergleiche(jetzt, vorher), [v, j] = schnittPaar(vorher, jetzt);
                const offen = gewaehlt !== null && wo[gewaehlt] !== g, hier = zug?.nach === g && wo[zug.kind] !== g;
                return (
                  <g key={g} className={`gruppe ${KLASSE[g]}${offen || hier ? " offen" : ""}${hier ? " hier" : ""}`}>
                    <rect className="band" x={1.5} y={by(g) + 1} width={b - 3} height={bh - 2} rx={12} {...(spielt && offen ? { role: "button", tabIndex: 0, "aria-label": `nach ${GRUPPEN[g]} schicken`, onClick: () => gib(gewaehlt, g), onKeyDown: taste(() => gib(gewaehlt, g)) } : {})} />
                    <path className="zeichen" transform={`translate(${eng ? 16 : 20} ${by(g) + kopf * 0.58}) scale(${eng ? 1 : 1.25})`} d={ZEICHEN[g]} />
                    <text className="name" x={eng ? 28 : 38} y={by(g) + kopf * (eng ? 0.52 : 0.6)} fontSize={eng ? 15 : 20 * f} dominantBaseline="central">{GRUPPEN[g]}</text>
                    <text className="schnitt" x={b - (eng ? 30 : 40)} y={by(g) + kopf * 0.6 + (eng ? 5 : 6.5 * f)} fontSize={eng ? 14.5 : 19 * f} textAnchor="end"><tspan className="leise">vorher </tspan>{v}<tspan className="leise">, jetzt </tspan>{j}</text>
                    <path className={`richtung ${um > 0 ? "hoch" : um < 0 ? "tief" : "gleich"}`} transform={`translate(${b - (eng ? 17 : 22)} ${by(g) + kopf * 0.58}) scale(${eng ? 1 : 1.3})`} d={um > 0 ? "M0 -6L6.5 5H-6.5Z" : um < 0 ? "M0 6L6.5 -5H-6.5Z" : "M-6 -3H6M-6 3H6"} />
                    <line className="achse" x1={x(0)} x2={x(20)} y1={by(g) + achse} y2={by(g) + achse} />
                    {Array.from({ length: 21 }, (_, z) => <line key={z} className="achse" x1={x(z)} x2={x(z)} y1={by(g) + achse} y2={by(g) + achse + (z % 5 ? 3.5 : 6)} />)}
                    {[0, 5, 10, 15, 20].map((z) => <text key={z} className="skala" x={x(z)} y={by(g) + achse + (eng ? 12.5 : 16 * f)} fontSize={eng ? 11.5 : 14 * f} textAnchor="middle" dominantBaseline="central">{z}</text>)}
                    {vergleiche(vorher, jetzt) !== 0 && <line className="alt" x1={x(alsZahl(vorher))} x2={x(alsZahl(vorher))} y1={by(g) + kopf + 3} y2={by(g) + achse} />}
                    <g className={film ? "" : "weich"} style={{ transform: `translateX(${x(wert)}px)` }}><line className="mittel" x1={0} x2={0} y1={by(g) + kopf + 3} y2={by(g) + achse + 2} /></g>
                  </g>
                );
              })}
              {brett.kinder.map(([punkte], i) => {
                const y0 = y(i, wo, stufen), y1 = film ? y(i, danach, nachStufen) : y0, ruht = zug?.kind !== i, g0 = brett.kinder[i][1], fremd = steht[i] !== g0;
                const name = `Kind mit ${punkte} Punkten in ${GRUPPEN[wo[i]]}${fremd ? `, vorher in ${GRUPPEN[g0]}` : ""}`;
                return (
                  <g key={i} className={`kind ${KLASSE[g0]}${gewaehlt === i ? " gewaehlt" : ""}${fremd ? " fremd" : ""}${film || !ruht ? "" : " weich"}`} style={{ transform: `translate(${x(punkte) + (ruht ? 0 : zug!.dx)}px, ${y0 + (y1 - y0) * p + (ruht ? 0 : zug!.dy)}px)` }}
                    {...(spielt ? {
                      role: "button", tabIndex: 0, "aria-label": name, "aria-pressed": gewaehlt === i, onKeyDown: taste(() => tippe(i)),
                      onPointerDown: (e: PointerEvent<SVGGElement>) => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); start.current = { kind: i, x: e.clientX, y: e.clientY, zieht: false }; },
                      onPointerMove: (e: PointerEvent<SVGGElement>) => { const z = start.current; if (!z || (!z.zieht && Math.hypot(e.clientX - z.x, e.clientY - z.y) < 7)) return; z.zieht = true; setGewaehlt(null); setZug({ kind: i, dx: e.clientX - z.x, dy: e.clientY - z.y, nach: gruppeUnter(e, e.currentTarget) }); },
                      onPointerUp: (e: PointerEvent<SVGGElement>) => { const z = start.current; start.current = null; setZug(null); if (!z) return; if (z.zieht) gib(i, gruppeUnter(e, e.currentTarget)); else tippe(i); },
                      onPointerCancel: () => { start.current = null; setZug(null); },
                    } : {})}>
                    <circle className="ziel" r={Math.max(22, d / 2)} /><circle className="kopf" r={d / 2 - 1} /><text fontSize={d * 0.46} textAnchor="middle" dominantBaseline="central">{punkte}</text>
                    {fremd && <g transform={`translate(${d * 0.36} ${-d * 0.36})`}><circle className="marke" r={eng ? 7.5 : 9.5} /><path className="herkunft" transform={`scale(${eng ? 0.66 : 0.85})`} d={ZEICHEN[g0]} /></g>}
                  </g>
                );
              })}
            </>
          );
        }}
      </Zeichnung>
      {brett.kette && <p className="knb-gruppensatz" role="status">{satz}</p>}
    </div>
  );
}
