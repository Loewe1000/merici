// Form „schneiden“ des Zahlenbretts: das Blatt im richtigen Verhältnis, die lange Seite liegt waagerecht. Nach „Prüfen“ schneidet die Maschine Quadrat für
// Quadrat ab, der eigene Zettel zählt mit, und das kleinste Quadrat meldet am Ende seine Seite.
import type { ZahlenBrett } from "../../content/knobel";
import { seitenVon, zerlege } from "../../content/knobel/form-schneiden";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { Werteknopf } from "./Werteknopf";
import { useFeldwahl, Zeichnung, Ziffernpult } from "./ZahlenPult";
import "./schneiden.css";

interface Quadrat { x: number; y: number; s: number; art: number }
/** Quadrate der Reihe nach, in cm vom linken oberen Eck */
function quadrate(l: number, k: number): Quadrat[] {
  const out: Quadrat[] = [];
  let x = 0, y = 0, b = l, h = k;
  zerlege(l, k).forEach(({ anzahl, seite }, art) => { for (let i = 0; i < anzahl; i++) { out.push({ x, y, s: seite, art }); if (b >= h) { x += seite; b -= seite; } else { y += seite; h -= seite; } } });
  return out;
}

export default function SchneidenAnsicht({ brett, stand, onStand, imSpiel, zettel }: BrettProps<ZahlenBrett>) {
  const s = brett.schneiden!, t = useAblauf(), wahl = useFeldwahl(brett, stand, onStand), zeigt = !!onStand || !!imSpiel, paar = seitenVon(stand), zeilen = [...(zettel?.zeilen ?? [])].reverse();
  const l = paar ? Math.max(...paar) : 0, k = paar ? Math.min(...paar) : 0, stufen = paar ? zerlege(l, k) : [], da = t !== null && !!paar;
  // jede Größe bekommt gleich viel Zeit, darin fallen die Quadrate gleichmäßig
  const weit = da ? Math.min(1, t / 0.88) * stufen.length : 0, fertig = (art: number, i: number, anzahl: number) => weit >= art + ((i + 1) / anzahl) * 0.92, zahl = (art: number) => { const n = stufen[art].anzahl; return da ? Math.min(n, Math.max(0, Math.floor(((weit - art) / 0.92) * n + 1e-6))) : 0; };
  return (
    <div className="knb knb-mitpult knb-schneiden">
      <div className="schn-oben">
        <Zeichnung lesen={210} start={{ b: 214, h: 220 }} name={`${paar ? `Blatt ${l} mal ${k} cm.` : "Noch kein Blatt."}${da ? ` Auf dem Zettel steht ${stufen.map((x) => x.anzahl).join(", ")}.` : ""} Verlangt: ${s.anzahlen.join(", ")}${s.frei ? " in beliebiger Reihenfolge" : ""}.`}>
          {({ b, h }) => {
            const f = Math.max(0.92, Math.min(1.8, Math.min(b / 330, h / 250))), kasten = Math.min(28 * f, (b - 62 * f) / Math.max(5, stufen.length, s.anzahlen.length) - 4 * f), luecke = 4 * f, zettelH = 2 * (30 * f) + 12 * f, platzB = b - 34 * f, platzH = h - zettelH - 54 * f;
            const e = paar ? Math.min(platzB / l, platzH / k) : 1, B = paar ? l * e : platzB, H = paar ? Math.max(2, k * e) : Math.min(platzH, platzB * 0.6), x0 = (b - 24 * f - B) / 2, y0 = 22 * f + (platzH - H) / 2, alle = paar ? quadrate(l, k) : [], klein = stufen.at(-1), zu = alle.at(-1);
            const reihe = (name: string, y: number, werte: (string | number)[], klasse: string, plaetze: number) => (
              <g className={`zeile ${klasse}`} transform={`translate(0 ${y})`}><text className="name" x={0} y={14 * f} fontSize={13.5 * f}>{name}</text>
                {Array.from({ length: Math.max(plaetze, werte.length) }, (_, i) => <g key={i} transform={`translate(${58 * f + i * (kasten + luecke)} 0)`}><rect width={kasten} height={27 * f} rx={6 * f} /><text x={kasten / 2} y={14 * f} fontSize={Math.min(17 * f, String(werte[i] ?? "").length > 2 ? kasten * 0.5 : 99)}>{werte[i] ?? ""}</text></g>)}
              </g>
            );
            let laufend = -1;
            return (
              <g strokeWidth={1.4 * f}>
                {paar ? <>
                  <text className="mass" x={x0 + B / 2} y={y0 - 11 * f} fontSize={14.5 * f}>{l} cm</text><text className="mass" x={x0 + B + 6 * f} y={y0 + H / 2} fontSize={14.5 * f} style={{ textAnchor: "start" }}>{k}</text>
                  <rect className="blatt" x={x0} y={y0} width={B} height={H} />
                  {alle.map((q, i) => { if (i && q.art === alle[i - 1].art) laufend++; else laufend = 0; const ab = da && fertig(q.art, laufend, stufen[q.art].anzahl); return ab && <rect key={i} className={`quadrat q${q.art % 5}`} x={x0 + q.x * e} y={y0 + q.y * e} width={Math.max(1, q.s * e)} height={Math.max(1, q.s * e)} strokeWidth={q.s * e < 5 ? 0.4 : 1.4 * f} />; })}
                  {da && stufen.map((x, art) => { const erste = alle.find((q) => q.art === art)!, letzte = alle.filter((q) => q.art === art).at(-1)!, breit = (letzte.x - erste.x + x.seite) * e, hoch = (letzte.y - erste.y + x.seite) * e, g = Math.min(20 * f, Math.min(breit, hoch) * 0.8); return zahl(art) === x.anzahl && g >= 11 && <text key={art} className="anzahl" x={x0 + erste.x * e + breit / 2} y={y0 + erste.y * e + hoch / 2} fontSize={g}>{x.anzahl}</text>; })}
                  {da && t < 0.88 && (() => { const n = alle.findIndex((q, i) => { const j = i - alle.findIndex((r) => r.art === q.art); return !fertig(q.art, j, stufen[q.art].anzahl); }), q = alle[n]; return q && <path className="messer" d={q.x > (alle[n - 1]?.x ?? -1) || n === 0 ? `M${x0 + (q.x + q.s) * e} ${y0 - 7 * f}V${y0 + H + 7 * f}` : `M${x0 - 7 * f} ${y0 + (q.y + q.s) * e}H${x0 + B + 7 * f}`} strokeWidth={2.4 * f} />; })()}
                  {da && t >= 0.88 && zu && klein && (() => { const an = teil(t, 0.88, 0.94), x = x0 + (zu.x + zu.s / 2) * e, y = y0 + (zu.y + zu.s / 2) * e, r = Math.max(7 * f, zu.s * e * 0.72), text = `${klein.seite} cm`, tb = text.length * 8.4 * f + 14 * f, tx = Math.min(b - tb / 2 - 2, Math.max(tb / 2 + 2, x)), ty = Math.max(y0 + H, y + r) + 17 * f; return <g className="kleinstes" opacity={an}><circle cx={x} cy={y} r={r} strokeWidth={2.4 * f} /><path d={`M${x} ${y + r}V${ty - 13 * f}`} strokeWidth={2 * f} /><rect x={tx - tb / 2} y={ty - 13 * f} width={tb} height={26 * f} rx={8 * f} /><text x={tx} y={ty} fontSize={15 * f}>{text}</text></g>; })()}
                </> : <><rect className="blatt leer" x={x0} y={y0} width={B} height={H} rx={4 * f} /><text className="mass" x={x0 + B / 2} y={y0 + H / 2} fontSize={14.5 * f}>Blatt</text></>}
                {reihe("Soll", h - zettelH + 6 * f, s.anzahlen, "soll", s.anzahlen.length)}
                {reihe("Deiner", h - zettelH + 40 * f, da ? stufen.map((_, i) => (weit > i + 0.02 ? zahl(i) || "" : "")) : [], "deiner", s.anzahlen.length)}
              </g>
            );
          }}
        </Zeichnung>
        {zeigt && <div className="schn-seite">
          <div className="felder">{brett.felder.map((feld, i) => <Werteknopf key={i} brett={brett} stand={stand} feld={i} wahl={wahl} frei={!!onStand} titel={feld.titel} nach="cm" />)}</div>
          <div className="schn-zettel" role="group" aria-label="Geprüfte Blätter"><span>{zettel?.titel}</span><ol>{zeilen.slice(0, 6).map((z, i) => { const [blatt, zahlen] = z.split(" | "); return <li key={zeilen.length - i}><b>{blatt}</b><span>{zahlen}</span></li>; })}</ol></div>
        </div>}
      </div>
      {zeigt && <Ziffernpult wahl={wahl} aus={!onStand} name={brett.felder[wahl.aktiv ?? 0].titel ?? "die Seite"} />}
    </div>
  );
}
