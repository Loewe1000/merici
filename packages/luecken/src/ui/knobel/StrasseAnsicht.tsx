// Ansicht der Brettart „strasse“: Pfosten antippen oder mit dem Finger von Pfosten zu Pfosten fahren, die Straße wächst mit. Bei einer Fahrt von A nach B steht an
// jedem Pfosten ein Pfeil links oder rechts, bei einer Runde erst nach „Prüfen“. Danach fährt das Auto, das Lenkrad darunter dreht sich mit.
import { useRef } from "react";
import { amWeg, BOGEN, kreuzung, lenkung, name, strassenWeg, type StrasseBrett, type StrasseStand, type Stueck, verlauf, vollzaehlig, wechselStuecke } from "../../content/knobel/art-strasse";
import type { Zelle } from "../../content/knobel";
import { useHinweis } from "./EbenenTeile";
import { useFinger, type Stelle } from "./finger";
import { useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./strasse.css";

const RAND = 1, WEIT = 366, S = WEIT / (8 + 2 * RAND), HOCH = (6 + 2 * RAND) * S, UNTEN = 70, X = (x: number) => (x + RAND) * S, Y = (y: number) => (6 + RAND - y) * S, r = BOGEN * S;
const pfad = (stuecke: readonly Stueck[]) => stuecke.map((s, i) => `${i ? "" : `M${X(s.von[0])},${Y(s.von[1])}`}${s.mitte ? `A${r},${r} 0 ${Math.abs(s.w1 - s.w0) > Math.PI ? 1 : 0} ${s.e > 0 ? 0 : 1} ` : "L"}${X(s.bis[0]).toFixed(1)},${Y(s.bis[1]).toFixed(1)}`).join("");
const grad = (w: number) => (-w * 180) / Math.PI;

export default function StrasseAnsicht({ brett, stand, onStand }: BrettProps<StrasseBrett>) {
  const { pfosten, runde } = brett, { folge } = stand, spielt = !!onStand, voll = vollzaehlig(brett, stand), weg = strassenWeg(brett, stand), seiten = lenkung(brett, stand), stuecke = verlauf(brett, stand);
  const [hinweis, sag] = useHinweis(folge.join()), t = useAblauf(), { ablauf } = useLage(), fahrt = useRef<{ von: number; dazu: boolean } | null>(null);
  const setze = (neu: number[], mit = false) => onStand?.({ art: "strasse", folge: neu } satisfies StrasseStand, mit);
  const antippen = (nr: number) => {
    const i = folge.indexOf(nr);
    if (!runde && nr === 1) { sag(voll ? "Die Straße ist fertig." : "B ist das Ziel. Erst kommen alle anderen Pfosten dran."); return; }
    if (i < 0) setze([...folge, nr]);
    else if (i === folge.length - 1) { if (runde || i > 0) setze(folge.slice(0, -1)); else sag("Bei A geht es los. Tippe den nächsten Pfosten an."); } else setze(folge.slice(0, i + 1));
  };
  const nah = (p: Stelle, weit: number) => pfosten.map(([x, y], i) => ({ i, d: Math.hypot(X(x) - p.x, Y(y) - p.y) })).filter((q) => q.d <= weit).sort((a, b) => a.d - b.d)[0]?.i ?? -1;
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => { fahrt.current = { von: nah(p, Math.max(30, 24 * p.je)), dazu: false }; },
    fahr: (p) => {
      const f = fahrt.current, nr = f && p.weit ? nah(p, 15) : -1;
      if (!f || nr < 0 || folge.includes(nr) || (!runde && nr === 1)) return;
      // von einem anderen Pfosten aus fährt man nicht weiter
      if (!f.dazu && f.von >= 0 && folge.length && f.von !== folge.at(-1)) return;
      setze([...(folge.length || f.von < 0 || f.von === nr ? folge : [f.von]), nr], f.dazu); f.dazu = true;
    },
    hoch: (p) => { const f = fahrt.current; fahrt.current = null; if (f && !f.dazu && f.von >= 0 && (!p.weit || nah(p, 30) === f.von)) antippen(f.von); },
    ab: () => { fahrt.current = null; },
  });
  useTasten(spielt, (taste) => { const nr = taste.length === 1 ? taste.toUpperCase().charCodeAt(0) - 65 : -1; if (nr < 0 || nr >= pfosten.length) return false; antippen(nr); return true; });

  // ---- Fahrt nach „Prüfen“: bis zur Kreuzung, bis zum ersten Rechts (wenn nur links geht) oder ganz herum ----
  const ganz = stuecke.reduce((s, q) => s + q.lang, 0), bisStueck = (i: number) => { let l = 0, k = -1; for (const q of stuecke) { if (!q.mitte && ++k === i) return l; l += q.lang; } return ganz; };
  const kreuz = t === null ? null : kreuzung(brett, stand);
  const gerade = stuecke.filter((q) => !q.mitte), stelle = kreuz ? schnitt(gerade[kreuz[0]], gerade[kreuz[1]]) : null, halt = kreuz ? bisStueck(kreuz[1]) + Math.hypot(stelle![0] - gerade[kreuz[1]].von[0], stelle![1] - gerade[kreuz[1]].von[1]) : ganz;
  const u = t === null ? 0 : Math.min(1, t / 0.94), auto = t === null ? null : amWeg(stuecke, halt * (u < 1 ? u * (1.12 - 0.12 * u) : 1)), hier = auto ? halt * (u < 1 ? u * (1.12 - 0.12 * u) : 1) : 0;
  // Lenkrad: Mittel über ein kurzes Stück Straße, damit es sich weich dreht
  const dreh = auto && t! < 1 ? [-3, -2, -1, 0, 1, 2, 3].reduce((s, k) => s + amWeg(stuecke, Math.max(0, Math.min(halt, hier + k * 0.13))).e, 0) / 7 : 0;
  const wechsel = t === null || kreuz ? [] : wechselStuecke(brett, stand).map((i) => { const q = gerade[i], l = bisStueck(i) + q.lang / 2; return { l, x: (q.von[0] + q.bis[0]) / 2, y: (q.von[1] + q.bis[1]) / 2 }; }), schon = wechsel.filter((w) => hier >= w.l - 0.02).length;
  const zeigt = !runde || t === 1, gut = ablauf?.status === "ok" && t === 1;
  const n = weg.length, offen = spielt && !voll;
  return (
    <div className="knb knb-strasse" style={masse(WEIT / 40, (HOCH + UNTEN) / 40)}>
      <svg ref={svg} className="knb-svg" viewBox={`0 0 ${WEIT} ${HOCH}`} style={{ width: `calc(var(--u) * ${WEIT / 40})`, height: `calc(var(--u) * ${HOCH / 40})` }} role="group" aria-label={`Straße: ${weg.map(name).join(", ") || "noch leer"}`} {...griff}>
        <rect className="wiese" x={1} y={1} width={WEIT - 2} height={HOCH - 2} rx={14} />
        {stuecke.length > 0 && <><path className="rand" d={pfad(stuecke)} /><path className={"belag" + (gut ? " gut" : "")} d={pfad(stuecke)} /><path className="strich" d={pfad(stuecke)} /></>}
        {kreuz && t === 1 && <circle className="kreuzung" cx={X(stelle![0])} cy={Y(stelle![1])} r={17} />}
        {wechsel.map((w, i) => hier >= w.l - 0.02 && <g key={i} className="wende" transform={`translate(${X(w.x)} ${Y(w.y)})`}><path d="M0,-10L10,0L0,10L-10,0Z" /><circle r={2.6} /></g>)}
        {zeigt && weg.map((p, i) => seiten[i] !== 0 && <Lenkpfeil key={p} ort={pfosten[p]} stueck={stuecke.find((q) => q.mitte === pfosten[p])} />)}
        {pfosten.map(([x, y], i) => {
          const da = weg.includes(i), letzter = offen && folge.at(-1) === i, ende = !runde && i < 2;
          return (
            <g key={i} className={"pfosten" + (da ? " da" : "") + (letzter ? " letzter" : "") + (ende ? " ende" : "")} transform={`translate(${X(x)} ${Y(y)})`} {...(spielt ? { role: "button", tabIndex: 0, "aria-label": `Pfosten ${name(i)}${ende ? (i ? ", Ziel" : ", Start") : ""}${da ? `, Nummer ${weg.indexOf(i) + 1}` : ""}`, onKeyDown: (e) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); e.stopPropagation(); antippen(i); } } : {})}>
              {letzter && <circle className="ring" r={15.5} />}
              {ende ? <rect x={-11} y={-11} width={22} height={22} rx={5} /> : <circle r={10.2} />}
              <text>{name(i)}</text>
              {ende && <text className="wort" y={y < 0.6 ? -19 : 20}>{i ? "Ziel" : "Start"}</text>}
            </g>
          );
        })}
        {auto && n > 1 && <g className="auto" transform={`translate(${X(auto.x)} ${Y(auto.y)}) rotate(${grad(auto.w)})`}><rect className="reifen" x={-8} y={-7.4} width={5} height={14.8} rx={1.4} /><g transform={`translate(5.4 0) rotate(${grad(dreh * 0.5)})`}><rect className="reifen" x={-2.5} y={-7.4} width={5} height={14.8} rx={1.4} /></g><path className="blech" d="M-12,-5.6H7Q12.5,-5 12.5,0T7,5.6H-12Z" /><path className="scheibe" d="M2,-4.4L5.4,-3.6V3.6L2,4.4Z" /></g>}
      </svg>
      <div className="st-unten" style={{ height: `calc(var(--u) * ${UNTEN / 40})` }}>
        <svg className="st-lenkrad" viewBox="-32 -32 64 64" aria-hidden="true"><g transform={`rotate(${-dreh * 100})`}><circle r={25.5} /><path d="M-24,-3Q0,-12 24,-3M0,-3V24" /><circle className="nabe" r={6.5} /><path className="marke" d="M0,-29V-22" /></g></svg>
        {hinweis ? <p key={hinweis.n} className="knb-einwand" role="status">{hinweis.text}</p>
          : t !== null ? <p className="st-text">{t < 1 ? <b>{dreh > 0.2 ? "lenkt nach links" : dreh < -0.2 ? "lenkt nach rechts" : "geradeaus"}</b> : null}{kreuz ? t === 1 && <span>Hier ist eine Kreuzung.</span> : runde || wechsel.length > 0 ? <span>Wechsel: {schon}</span> : t === 1 && <span>{seiten.includes(-1) ? "lenkt nur nach rechts" : "lenkt nur nach links"}</span>}</p>
          : spielt ? <p className="st-text"><span>{runde && !n ? "Tippe einen Pfosten nach dem anderen an." : `Pfosten ${n} von ${pfosten.length}`}</span></p> : null}
      </div>
    </div>
  );
}
/** Schnittpunkt zweier Stücke; berühren sie sich im Bild nur fast, die Mitte des zweiten */
function schnitt(a: Stueck, b: Stueck): Zelle {
  const d = [a.bis[0] - a.von[0], a.bis[1] - a.von[1]], e = [b.bis[0] - b.von[0], b.bis[1] - b.von[1]], n = d[0] * e[1] - d[1] * e[0], v = ((b.von[0] - a.von[0]) * d[1] - (b.von[1] - a.von[1]) * d[0]) / (n || 1), k = v > 0 && v < 1 ? v : 0.5;
  return [b.von[0] + e[0] * k, b.von[1] + e[1] * k];
}
/** gebogener Pfeil außen am Bogen: links blau gegen den Uhrzeigersinn, rechts orange im Uhrzeigersinn */
function Lenkpfeil({ ort: [x, y], stueck: s }: { ort: Zelle; stueck?: Stueck }) {
  if (!s) return null;
  const w = (s.w0 + s.w1) / 2, dx = s.e * Math.sin(w), dy = -s.e * Math.cos(w), weit = BOGEN + 0.37;
  return <g className={s.e > 0 ? "pfeil links" : "pfeil rechts"} transform={`translate(${X(x + dx * weit)} ${Y(y + dy * weit)})`}><circle r={7.6} /><path transform={s.e > 0 ? "scale(.9)" : "scale(-.9 .9)"} d="M3.6,4.8V.6Q3.6,-2.6 .4,-2.6H-4M-1.2,-5.6L-4.4,-2.6L-1.2,.4" /></g>;
}
