// Mobile: Gewicht antippen, dann den Haken, oder ziehen. Ein Stab kippt zur schwereren Seite, sobald unter ihm alles hängt, vorher ist er blass.
// Es gibt nur drei Stellungen, keine Zahlen. Nach „Prüfen“ wird das Mobile angestoßen und pendelt aus.
import { useMemo, useRef } from "react";
import { angehaengt, hakenVon, neigung, staebe, type MobileBrett, type Stab } from "../../content/knobel/art-mobile";
import { useZug } from "./EbenenTeile";
import { useGreifen } from "./greifen";
import { useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useZiel } from "./useZiel";
import "./mobile.css";

/** Maße in Pixeln am Handy (366 breit); 60 = 1 Einheit */
const KARTE = 46, LUFT = 5, FADEN = 24, UNTER = 22, SCHRITT = 52, WINKEL = 7, TIEFER = 50;
/** kleinster Kerbenabstand je Stab, bei dem sich nichts überdeckt; links und rechts = so weit reicht der Stab mit allem darunter */
interface Mass { d: number; links: number; rechts: number; tief: number; /** Haken, die tiefer hängen, weil direkt daneben schon einer hängt */ tiefer: Set<number>; /** Abstand vom Stab bis zu den Stäben darunter */ unter: number }
function messe(stab: Stab, alle: Map<Stab, Mass>): Mass {
  const kinder = stab.map(([k, w]) => ({ k, m: typeof w === "number" ? null : messe(w, alle) })).sort((a, b) => a.k - b.k);
  // liegen zwei Haken eine Kerbe auseinander, hängt der zweite tiefer; sein Faden läuft dann neben dem ersten Gewicht vorbei
  let d = 17, vor: { k: number; tief: boolean } | null = null;
  const tiefer = new Set<number>();
  for (const q of kinder) { if (q.m) { vor = null; continue; } const tief: boolean = !!vor && q.k - vor.k === 1 && !vor.tief; if (tief) tiefer.add(q.k); vor = { k: q.k, tief }; }
  kinder.slice(1).forEach((r, i) => { const l = kinder[i]; d = Math.max(d, (l.m && r.m ? l.m.rechts + r.m.links + 10 : l.m || r.m ? KARTE / 2 + 9 : tiefer.has(l.k) !== tiefer.has(r.k) ? KARTE / 2 + 4 : KARTE + LUFT) / (r.k - l.k)); });
  // auch über ein Kind hinweg braucht es Platz: zwei gleich hohe Haken oder zwei untere Stäbe
  kinder.forEach((l, i) => { const r = kinder[i + 2]; if (r && !l.m === !r.m) d = Math.max(d, (l.m && r.m ? l.m.rechts + r.m.links + 10 : KARTE + LUFT) / (r.k - l.k)); });
  const karten = stab.some(([, w]) => typeof w === "number"), reicht = FADEN + KARTE + (tiefer.size ? TIEFER : 0), unter = karten ? reicht + UNTER : FADEN + 22, sub = kinder.filter((q) => q.m);
  const m = {
    d, links: Math.max(...kinder.map((q) => -q.k * d + (q.m?.links ?? KARTE / 2)), 12), rechts: Math.max(...kinder.map((q) => q.k * d + (q.m?.rechts ?? KARTE / 2)), 12),
    tief: Math.max(karten ? reicht : 0, ...sub.map((q) => unter + q.m!.tief)) + 0.12 * d * Math.max(...stab.map(([k]) => Math.abs(k))), tiefer, unter,
  };
  alle.set(stab, m);
  return m;
}
export function mobileMasse(brett: MobileBrett) { const alle = new Map<Stab, Mass>(), m = messe(brett.mobile, alle), weit = Math.max(brett.gewichte.length * SCHRITT, m.links + m.rechts, 300) + 8; return { alle, weit, mitte: (weit - m.links - m.rechts) / 2 + m.links, tief: 46 + m.tief }; }

interface Ort { x: number; y: number }
interface Gestellt { staebe: { stab: Stab; x: number; y: number; w: number; d: number }[]; haken: (Ort & { oben: Ort })[] }
/** Orte aller Stäbe und Haken bei diesen Winkeln (in Grad, im Uhrzeigersinn) */
function stelle(brett: MobileBrett, alle: Map<Stab, Mass>, mitte: number, winkel: readonly number[]): Gestellt {
  const out: Gestellt = { staebe: [], haken: [] }, reihe = staebe(brett.mobile);
  const baue = (stab: Stab, x: number, y: number) => {
    const w = winkel[reihe.indexOf(stab)] ?? 0, { d, tiefer, unter } = alle.get(stab)!, r = (w * Math.PI) / 180;
    out.staebe.push({ stab, x, y, w, d });
    for (const [k, q] of stab) {
      const p = { x: x + k * d * Math.cos(r), y: y + k * d * Math.sin(r) };
      if (typeof q === "number") out.haken[q] = { x: p.x, y: p.y + FADEN + KARTE / 2 + (tiefer.has(k) ? TIEFER : 0), oben: p }; else baue(q, p.x, p.y + unter);
    }
  };
  baue(brett.mobile, mitte, 40);
  return out;
}

/** Gewicht mit Öse, Mitte bei 0 */
const Gewicht = ({ zahl }: { zahl: number }) => <><circle className="oese" cy={-KARTE / 2 + 4} r={5} /><path className="koerper" d="M-13,-15H13L21,18Q21,22 17,22H-17Q-21,22 -21,18Z" /><text y={5}>{zahl}</text></>;

export default function MobileAnsicht({ brett, stand, onStand }: BrettProps<MobileBrett>) {
  const svg = useRef<SVGSVGElement>(null), ziel = useZiel(svg), spielt = !!onStand, m = useMemo(() => mobileMasse(brett), [brett]), reihe = useMemo(() => staebe(brett.mobile), [brett]);
  const an = angehaengt(brett, stand), lage = reihe.map((s) => neigung(s, an)), soll = lage.map((n) => Math.sign(n ?? 0) * WINKEL), geloest = useLage().geloest;
  // Schwung: beim Umhängen federnd in die neue Lage, nach „Prüfen“ auspendeln
  const von = useRef(soll), zug = useZug(JSON.stringify(stand.haken), 0.6, spielt), t = useAblauf(), feder = zug === 1 ? 1 : 1 - Math.cos(zug * Math.PI * 1.5) * (1 - zug);
  const winkel = soll.map((w, i) => von.current[i] + (w - von.current[i]) * feder + (t !== null && t < 1 ? 9 * Math.sin(t * 24 + i * 1.3) * (1 - t) ** 1.6 * Math.min(1, t * 12) : 0));
  if (zug === 1) von.current = soll;
  const da = stelle(brett, m.alle, m.mitte, winkel), fest = stelle(brett, m.alle, m.mitte, soll), H = m.tief + 20 + KARTE + 10, vy = m.tief + 20 + KARTE / 2, vx = (i: number) => m.weit / 2 + (i - (brett.gewichte.length - 1) / 2) * SCHRITT;
  const setze = (haken: (number | null)[]) => onStand?.({ art: "mobile", haken });
  const platz = (x: number, y: number): number | null => { if (y > m.tief + 12) return null; const n = fest.haken.map((h, i) => ({ i, w: Math.hypot(h.x - x, h.y - y) })).sort((a, b) => a.w - b.w)[0]; return n && n.w <= 36 ? n.i : null; };
  const griff = useGreifen({
    spielt, ziel, platz, belegt: (i) => stand.haken[i] !== null,
    was: (x, y) => { if (y > m.tief + 12) { const g = brett.gewichte.findIndex((_, i) => Math.abs(vx(i) - x) <= SCHRITT / 2); return g >= 0 && !stand.haken.includes(g) ? { von: "vorrat", sorte: g } : null; } const nr = platz(x, y); return nr === null ? null : { von: "platz", nr }; },
    lege: (g, i) => setze(stand.haken.map((k, j) => (j === i ? g : k === g ? null : k))), tausche: (a, b) => setze(stand.haken.map((k, j) => (j === a ? stand.haken[b] : j === b ? stand.haken[a] : k))), nimm: (i) => setze(stand.haken.map((k, j) => (j === i ? null : k))),
  });
  const { gewaehlt, zug: zieht } = griff, gezogen = zieht && (zieht.stelle.von === "vorrat" ? zieht.stelle.sorte : stand.haken[zieht.stelle.nr]);
  return (
    <div className="knb knb-mobile" style={masse(m.weit / 60, H / 60)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 0 ${m.weit} ${H}`} role="group" aria-label="Mobile und Gewichte" {...griff.zeiger}>
        <path className="decke" d={`M${m.mitte - 34},6H${m.mitte + 34}`} /><path className="faden" d={`M${m.mitte},7V${da.staebe[0].y}`} />
        {da.staebe.map(({ stab, x, y, w, d }, i) => {
          const ks = stab.map(([k]) => k), a = Math.min(...ks), b = Math.max(...ks), offen = lage[i] === null, kippt = !!lage[i] && zug === 1, seite = Math.sign(lage[i] ?? 0);
          const unten = stab.flatMap(([k, q]) => { if (typeof q === "number") return []; const s = da.staebe.find((r) => r.stab === q)!; return [{ k, s }]; }), r = (w * Math.PI) / 180;
          return (
            <g key={i} role="img" aria-label={`Stab ${i + 1}: ${offen ? "noch nicht voll" : seite === 0 ? "waagerecht" : `kippt nach ${seite < 0 ? "links" : "rechts"}`}`}>
              {unten.map(({ k, s }) => <path key={k} className="faden" d={`M${x + k * d * Math.cos(r)},${y + k * d * Math.sin(r)}V${s.y}`} />)}
              <g className={"stab" + (offen ? " offen" : seite === 0 ? " ruht" : "") + (geloest ? " gut" : "")} transform={`translate(${x} ${y}) rotate(${w})`}>
                <path className="holz" d={`M${a * d - 7},0H${b * d + 7}`} />
                {Array.from({ length: b - a + 1 }, (_, j) => a + j).map((k) => k !== 0 && <path key={k} className="kerbe" d={`M${k * d},-6V6`} />)}
                <circle className="mitte" r={5.5} />
                {kippt && <path className="kipp" d={`M${seite * ((seite < 0 ? -a : b) * d + 19)},-9v15m-6,-6l6,7l6,-7`} transform={`rotate(${-w} ${seite * ((seite < 0 ? -a : b) * d + 19)} 0)`} />}
              </g>
              <g className="nr" transform={`translate(${x + (i && x > m.mitte ? 17 : -17)} ${y - 18})`}><circle r={9.5} /><text>{i + 1}</text></g>
            </g>
          );
        })}
        {hakenVon(brett.mobile).map((i) => {
          const h = da.haken[i], g = stand.haken[i], wahl = gewaehlt?.von === "platz" && gewaehlt.nr === i, weg = zieht?.stelle.von === "platz" && zieht.stelle.nr === i;
          return (
            <g key={i} data-haken={i} className={"haken" + (g === null || weg ? " leer" : "") + (wahl ? " gewaehlt" : "") + (zieht?.ueber === i ? " ueber" : "") + (gewaehlt?.von === "vorrat" || zieht ? " lockt" : "")} {...griff.knopf({ von: "platz", nr: i }, `Haken ${i + 1}: ${g === null ? "frei" : `Gewicht ${brett.gewichte[g]}`}`)}>
              <path className="faden" d={`M${h.oben.x},${h.oben.y}V${h.y - KARTE / 2 + 2}`} />
              <g transform={`translate(${h.x} ${h.y})`}><rect className="hof" x={-24} y={-22} width={48} height={46} rx={10} />{g !== null && !weg ? <Gewicht zahl={brett.gewichte[g]} /> : <path className="oese" d="M0,-21v6a6,6 0 1 1 -6,6" />}</g>
            </g>
          );
        })}
        {brett.gewichte.map((zahl, g) => {
          const frei = !stand.haken.includes(g), wahl = gewaehlt?.von === "vorrat" && gewaehlt.sorte === g, weg = zieht?.stelle.von === "vorrat" && zieht.stelle.sorte === g;
          return <g key={g} data-gewicht={zahl} className={"vorrat" + (frei && !weg ? "" : " aus") + (wahl ? " gewaehlt" : "")} transform={`translate(${vx(g)} ${vy})`} {...(frei ? griff.knopf({ von: "vorrat", sorte: g }, `Gewicht ${zahl}`) : { "aria-hidden": true })}><rect className="fach" x={-24} y={-26} width={48} height={52} rx={10} />{frei && !weg && <Gewicht zahl={zahl} />}</g>;
        })}
        {zieht && gezogen !== null && gezogen !== undefined && <g className="gezogen" transform={zieht.ueber === null ? `translate(${zieht.x} ${zieht.y - 14})` : `translate(${fest.haken[zieht.ueber].x} ${fest.haken[zieht.ueber].y})`}><Gewicht zahl={brett.gewichte[gezogen]} /></g>}
      </svg>
    </div>
  );
}
