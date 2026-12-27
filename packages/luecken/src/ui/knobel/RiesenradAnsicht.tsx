// Riesenrad: Gruppen oder einzelne Leute auf die Gondeln setzen. Nach „Prüfen“ schwingt das Rad, bis die schwere Seite unten ist, und dreht zurück; ein Pfeil
// in der Achse zeigt weiter auf die schwere Seite. Ist alles im Gleichgewicht, dreht es eine ruhige Runde und bleibt stehen, wo es ist.
import { useRef, type PointerEvent } from "react";
import { radGewichte, schwereSeite, type RiesenradBrett } from "../../content/knobel/art-riesenrad";
import { useGreifen, type Stelle } from "./greifen";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useZiel } from "./useZiel";
import "./riesenrad.css";

const CX = 183, CY = 172, VY = 372, r2 = (x: number) => Math.round(x * 100) / 100;
const Mensch = ({ g = 1 }: { g?: number }) => <g className="rsr-mensch" transform={`scale(${g})`}><path d="M-9,11C-9,2.5 -5,1 0,1S9,2.5 9,11Z" /><circle cy="-6" r="6.6" /></g>;
const Gruppe = ({ zahl, einzeln }: { zahl: number; einzeln?: boolean }) => (einzeln ? <Mensch /> : <><g transform="translate(-9 1) scale(.62)"><Mensch /></g><text className="rsr-zahl" x="7" y="1">{zahl}</text></>);

export default function RiesenradAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<RiesenradBrett>) {
  const { gondeln: n, karten, fest, einzeln } = brett, spielt = !!onStand, svg = useRef<SVGSVGElement>(null), ziel = useZiel(svg), t = useAblauf(), plaetze = stand.plaetze, gr = n === 6 ? 1.34 : 1, R = n === 6 ? 130 : 138;
  const setze = (neu: (number | null)[]) => onStand?.({ art: "riesenrad", plaetze: neu }), istFest = (i: number) => fest.some(([p]) => p === i), vorrat = karten.map((_, k) => k).filter((k) => !plaetze.includes(k));
  const lege = (k: number, i: number) => { if (!istFest(i)) setze(plaetze.map((q, j) => (j === i ? k : q === k ? null : q))); };
  const ort = (i: number, dreh = 0): [number, number] => { const a = ((i * 360) / n + dreh) * (Math.PI / 180); return [CX + R * Math.sin(a), CY - R * Math.cos(a)]; };
  const unter = (x: number, y: number, weit: number) => { let best: number | null = null, d = weit; for (let i = 0; i < n; i++) { const [u, v] = ort(i), e = Math.hypot(x - u, y - v - 8); if (e < d) { d = e; best = i; } } return best; };
  const vx = (k: number) => CX + (k - (karten.length - 1) / 2) * Math.min(64, 340 / karten.length);
  const was = (x: number, y: number): Stelle | null => {
    const k = karten.findIndex((_, i) => !plaetze.includes(i) && Math.abs(x - vx(i)) < 31 && Math.abs(y - VY) < 27);
    if (k >= 0) return { von: "vorrat", sorte: k };
    const nr = unter(x, y, 36 * gr);
    return nr === null || istFest(nr) ? null : { von: "platz", nr };
  };
  const griff = useGreifen({ spielt, ziel, was, platz: (x, y) => { const i = unter(x, y, 52); return i !== null && istFest(i) ? null : i; }, belegt: (i) => plaetze[i] !== null, lege, tausche: (a, b) => { if (!istFest(a) && !istFest(b)) setze(plaetze.map((q, j) => (j === a ? plaetze[b] : j === b ? plaetze[a] : q))); }, nimm: (i) => setze(plaetze.map((q, j) => (j === i ? null : q))) });
  // lauter gleiche Leute: Antippen einer Gondel setzt jemanden hinein oder holt ihn heraus, ohne dass erst gewählt werden muss
  const wechsle = (i: number) => { if (istFest(i)) return; if (plaetze[i] !== null) setze(plaetze.map((q, j) => (j === i ? null : q))); else if (vorrat.length) lege(vorrat[0], i); };
  const zeiger = !einzeln ? griff.zeiger : { ...griff.zeiger, onPointerUp: (e: PointerEvent<SVGSVGElement>) => { if (griff.zug) { griff.zeiger.onPointerUp(e); return; } griff.zeiger.onPointerCancel(); const p = spielt ? ziel(e) : null, s = p && was(p.x, p.y); if (s?.von === "platz") wechsle(s.nr); } };
  const x = radGewichte(brett, stand), seite = t === null ? null : schwereSeite(x), grad = 360 / n;
  const zeigt = imSpiel || spielt || vorrat.length === karten.length;
  let dreh = 0;
  if (t !== null && t < 1) {
    if (seite === null) dreh = 360 * teil(t, 0.02, 0.95);
    else {
      // so weit muss das Rad: schwere Seite von oben gemessen nach 180°; ist sie schon unten, wird es erst ein Stück angestoßen
      const weit = ((180 - seite * grad + 540) % 360) - 180, stoss = Math.abs(weit) < 1 ? 70 * teil(t, 0, 0.2) : 0, ab = stoss ? 0.2 : 0.04, s = Math.max(0, Math.min(1, (t - ab) / (0.7 - ab))), schwung = Math.exp(-4.2 * s) * Math.cos(9.5 * s);
      const unten = stoss ? stoss * (t < 0.2 ? 1 : schwung) : weit * (1 - schwung);
      dreh = stoss ? unten : unten * (1 - teil(t, 0.78, 0.97));
    }
  }
  const g = griff.gewaehlt, zug = griff.zug, zugKarte = zug ? (zug.stelle.von === "vorrat" ? zug.stelle.sorte : plaetze[zug.stelle.nr]) : null;
  const name = (i: number) => `Gondel ${i + 1}: ${istFest(i) ? `${einzeln ? "besetzt" : x[i]}, fest` : plaetze[i] === null ? "leer" : einzeln ? "besetzt" : `Gruppe mit ${x[i]}`}`;
  return (
    <div className="knb knb-riesenrad">
      <svg ref={svg} viewBox={`0 0 366 ${zeigt ? 402 : 346}`} role="group" aria-label={`Riesenrad mit ${n} Gondeln, Gondel 1 ist oben, gezählt wird im Uhrzeigersinn.${t === 1 && seite !== null ? ` Schwer ist die Seite bei Gondel ${Math.floor(seite) + 1}.` : ""}`} {...(spielt ? zeiger : {})}>
        <path className="rsr-gestell" d={`M${CX},${CY}L${CX - 62},340M${CX},${CY}L${CX + 62},340`} />
        <path className="rsr-boden" d="M66,341H300" data-unten />
        <g transform={`rotate(${r2(dreh)} ${CX} ${CY})`}>
          <circle className="rsr-rad" cx={CX} cy={CY} r={R} /><circle className="rsr-rad innen" cx={CX} cy={CY} r={R * 0.52} />
          {plaetze.map((_, i) => { const [a, b] = ort(i); return <path key={i} className="rsr-speiche" d={`M${CX},${CY}L${r2(a)},${r2(b)}`} />; })}
          {seite !== null && t! > 0.55 && <path className="rsr-pfeil" transform={`rotate(${r2(seite * grad)} ${CX} ${CY})`} d={`M${CX},${CY - 10}V${CY - 58}M${CX - 11},${CY - 45}L${CX},${CY - 60}L${CX + 11},${CY - 45}`} />}
        </g>
        <circle className="rsr-achse" cx={CX} cy={CY} r="9" />
        {plaetze.map((q, i) => {
          const [a, b] = ort(i, dreh), nr = ((i * 360) / n + dreh) * (Math.PI / 180), innen = R - 40 * gr, f = istFest(i), voll = x[i] > 0 && !(zug?.stelle.von === "platz" && zug.stelle.nr === i), gew = g?.von === "platz" && g.nr === i, ueber = zug?.ueber === i;
          const wie = f ? { role: "img", "aria-label": name(i) } : einzeln && spielt ? { ...griff.knopf({ von: "platz", nr: i }, name(i)), "aria-pressed": q !== null, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); wechsle(i); } } } : griff.knopf({ von: "platz", nr: i }, name(i));
          return (
            <g key={i}>
              <text className="rsr-nr" x={r2(CX + innen * Math.sin(nr))} y={r2(CY - innen * Math.cos(nr))}>{i + 1}</text>
              <g {...wie} className={`rsr-gondel${voll ? " voll" : ""}${f ? " fest" : ""}${gew || ueber ? " gewaehlt" : ""}`} transform={`translate(${r2(a)} ${r2(b)}) scale(${gr})`}>
                <rect className="rsr-tippen" x="-22" y="-14" width="44" height="46" />
                <path className="rsr-dach" d="M-19,-4Q0,-19 19,-4Z" /><path className="rsr-korb" d="M-18,-4V21Q-18,27 -12,27H12Q18,27 18,21V-4Z" />
                {voll && <g transform="translate(0 12)"><Gruppe zahl={x[i]} einzeln={einzeln} /></g>}
                {f && <g className="rsr-schloss" transform="translate(17 25)"><circle r="7" /><path d="M-3,-.6h6v4.2h-6zM-1.9,-.6v-1.6a1.9,1.9 0 0 1 3.8,0v1.6" /></g>}
              </g>
            </g>
          );
        })}
        {zeigt && karten.map((zahl, k) => { const weg = plaetze.includes(k) || (zug?.stelle.von === "vorrat" && zug.stelle.sorte === k); return <g key={k} className={"rsr-karte" + (weg ? " weg" : "") + (g?.von === "vorrat" && g.sorte === k ? " gewaehlt" : "")} {...(weg ? {} : griff.knopf({ von: "vorrat", sorte: k }, einzeln ? "Person" : `Gruppe mit ${zahl}`))} transform={`translate(${vx(k)} ${VY})`}><rect x="-27" y="-25" width="54" height="50" rx="10" />{!weg && <g transform="scale(1.3)"><Gruppe zahl={zahl} einzeln={einzeln} /></g>}</g>; })}
        {zug && zugKarte !== null && <g className="rsr-karte zug" transform={`translate(${r2(zug.x)} ${r2(zug.y)})`}><rect x="-27" y="-25" width="54" height="50" rx="10" /><g transform="scale(1.3)"><Gruppe zahl={karten[zugKarte]} einzeln={einzeln} /></g></g>}
      </svg>
    </div>
  );
}
