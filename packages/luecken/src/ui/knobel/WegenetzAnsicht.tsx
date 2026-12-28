// Ansicht der Brettart „wegenetz“: Straßennetz, an jeder Strecke die Dauer „8 ± 3“. Der Weg entsteht durch Antippen oder Ziehen von Kreuzung zu Kreuzung.
// Nach „Prüfen“ fährt ein Punkt den Weg ab; darunter wandert die Glocke der Gesamtdauer, wird breiter und flacher, am Ende zählt der Teil an der Abfahrt.
import { useRef, useState } from "react";
import { dauerVon, ortName, prozentText, rechtzeitig, strecke, type WegenetzBrett, zielOrt } from "../../content/knobel/art-wegenetz";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { useFinger, type Stelle } from "./finger";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./wegenetz.css";

const W = 366, X0 = 33, DX = 100, Y0 = 28, DY = 78, R = 15.5, GLOCKE = 108;
export default function WegenetzAnsicht({ brett, stand, onStand }: BrettProps<WegenetzBrett>) {
  const { breite, hoehe, strecken, zeit, erwischt } = brett, { weg } = stand, spielt = !!onStand, t = useAblauf(), { geprueft } = useLage(), ziel = zielOrt(brett), ab = Y0 + (hoehe - 1) * DY + 26, H = ab + GLOCKE + 22, BODEN = ab + GLOCKE;
  const X = (k: number) => X0 + (k % breite) * DX, Y = (k: number) => Y0 + Math.floor(k / breite) * DY, [hinweis, sag] = useHinweis(JSON.stringify(weg)), zieht = useRef<{ schon: boolean; neu: boolean } | null>(null), [zeiger, setZeiger] = useState<number | null>(null);
  const gib = (neu: number[], mit = false) => onStand?.({ art: "wegenetz", weg: neu }, mit), ende = weg.at(-1)!;
  const ort = (p: Stelle, r: number) => { const k = Array.from({ length: ziel + 1 }, (_, i) => i).sort((a, c) => Math.hypot(p.x - X(a), p.y - Y(a)) - Math.hypot(p.x - X(c), p.y - Y(c)))[0]; return Math.hypot(p.x - X(k), p.y - Y(k)) <= r ? k : null; };
  /** Kreuzung k antippen: verlängern, zurücknehmen oder sagen, warum nicht */
  const tippe = (k: number) => {
    const i = weg.indexOf(k);
    if (k === ende) { if (weg.length > 1) gib(weg.slice(0, -1)); }
    else if (i >= 0) gib(weg.slice(0, i + 1));
    else if (ende === ziel) sag(`Der Weg ist schon am Bahnhof. Tippe eine Kreuzung auf dem Weg an, um ihn zu kürzen.`);
    else if (strecke(brett, ende, k)) gib([...weg, k]);
    else sag(`Von ${ortName(ende)} führt keine Strecke direkt nach ${ortName(k)}.`);
  };
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => { zieht.current = ort(p, 36) === ende ? { schon: false, neu: false } : null; },
    fahr: (p) => {
      const z = zieht.current, k = p.weit && z ? ort(p, 30) : null;
      if (k === null || k === ende || !z) return;
      const i = weg.indexOf(k), neu = i >= 0 ? weg.slice(0, i + 1) : ende !== ziel && strecke(brett, ende, k) ? [...weg, k] : null;
      if (neu) { gib(neu, z.schon); z.schon = true; }
    },
    hoch: (p) => { const k = ort(p, 38), z = zieht.current; zieht.current = null; if (!p.weit && !z?.schon && k !== null) { setZeiger(null); tippe(k); } },
    ab: () => { zieht.current = null; },
  });
  useTasten(spielt, (taste) => {
    const um = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -breite, ArrowDown: breite }[taste];
    if (um !== undefined) { const k = ende + um; if (k >= 0 && k <= ziel && (Math.abs(um) > 1 || Math.floor(k / breite) === Math.floor(ende / breite))) { setZeiger(k); if (!weg.includes(k) || weg.at(-2) === k) tippe(k); } return true; }
    if (taste === "Backspace" && weg.length > 1) { gib(weg.slice(0, -1)); return true; }
    return false;
  });

  // Fahrt und Glocke: s Strecken sind gefahren (mit Bruchteil)
  const alt = t === null && geprueft?.art === "wegenetz" && geprueft.weg.at(-1) === ziel ? geprueft.weg : null, w = alt ?? weg, ganz = w.at(-1) === ziel && (alt !== null || t !== null), n = w.length - 1, s = t === null ? n : teil(t, 0.02, 0.76) * n, ganzS = Math.min(n, Math.floor(s)), rest = s - ganzS;
  const wert = ganz ? dauerVon(brett, w) : { mittel: 0, varianz: 0 }, bis = ganz ? dauerVon(brett, w, ganzS) : wert, naechste = ganz && ganzS < n ? strecke(brett, w[ganzS], w[ganzS + 1])! : null;
  const mittel = bis.mittel + (naechste ? naechste[2] * rest : 0), sigma = Math.sqrt(bis.varianz + (naechste ? naechste[3] ** 2 * rest : 0)), schluss = Math.sqrt(wert.varianz), farbig = t === null ? 1 : teil(t, 0.78, 0.94);
  const hi = Math.max(zeit * 1.36, wert.mittel + 2.6 * schluss), lo = Math.min(zeit * 0.5, hi * 0.5), MX = (m: number) => 14 + ((m - lo) / (hi - lo)) * (W - 28), spitze = 56, hoch = (m: number) => (sigma < 0.05 ? 0 : Math.min(60, (spitze * Math.max(schluss, 0.8)) / Math.max(sigma, 0.3)) * Math.exp(-0.5 * ((m - mittel) / Math.max(sigma, 0.3)) ** 2));
  const kurve = (von: number, zu: number) => { const m = 60; return zu <= von ? "" : `M${MX(von)},${BODEN}` + Array.from({ length: m + 1 }, (_, i) => { const x = von + ((zu - von) * i) / m; return `L${MX(x).toFixed(1)},${(BODEN - hoch(x)).toFixed(1)}`; }).join("") + `L${MX(zu)},${BODEN}Z`; };
  const teilstueck = (i: number) => (t === null || alt ? 0 : Math.max(0, Math.min(1, s - i))), p = rechtzeitig(zeit, wert.mittel, wert.varianz), auto = ganz && t !== null ? (naechste ? { x: X(w[ganzS]) + (X(w[ganzS + 1]) - X(w[ganzS])) * rest, y: Y(w[ganzS]) + (Y(w[ganzS + 1]) - Y(w[ganzS])) * rest } : { x: X(ziel), y: Y(ziel) }) : null;
  const links = erwischt && MX(zeit) > 128, schrittweite = hi - lo > 45 ? 10 : 5, striche = Array.from({ length: 40 }, (_, i) => i * schrittweite).filter((m) => m >= lo && m <= hi), summe = dauerVon(brett, weg).mittel;
  return (
    <MitFuss
      klasse="knb-wegenetz" spielt={spielt} hinweis={hinweis}
      mehr={weg.length < 2 ? <p className="knb-profilanfang">Tippe die Kreuzungen nacheinander an oder zieh ab A.</p> : <p className="wn-summe">Weg {weg.map((k) => <b key={k}>{ortName(k)}</b>)}<span>im Mittel <strong>{summe}</strong> Minuten</span></p>}
      feld={
        <div className="knb" style={masse(W / 40, H / 40, FUSS)}>
          <svg ref={svg} {...griff} className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Weg ${weg.map(ortName).join(" ")}, im Mittel ${summe} Minuten. Strecken: ${strecken.map(([a, c, m, z]) => `${ortName(a)} ${ortName(c)} ${m} plus minus ${z}`).join("; ")}.`}>
            <rect className="grund" x={1} y={1} width={W - 2} height={H - 2} rx={14} />
            {strecken.map(([a, c]) => <path key={`${a}-${c}`} className="strasse" d={`M${X(a)},${Y(a)}L${X(c)},${Y(c)}`} />)}
            {strecken.map(([a, c]) => <path key={`${a}-${c}`} className="mitte" d={`M${X(a)},${Y(a)}L${X(c)},${Y(c)}`} />)}
            {weg.slice(1).map((k, i) => <path key={k} className="weg" d={`M${X(weg[i])},${Y(weg[i])}L${X(k)},${Y(k)}`} />)}
            {weg.slice(1).map((k, i) => { const f = teilstueck(i), a = weg[i]; return f > 0 && <path key={k} className="gefahren" d={`M${X(a)},${Y(a)}L${X(a) + (X(k) - X(a)) * f},${Y(a) + (Y(k) - Y(a)) * f}`} />; })}
            {strecken.map(([a, c, m, z]) => { const i = weg.indexOf(a), j = weg.indexOf(c), dran = i >= 0 && j >= 0 && Math.abs(i - j) === 1, x = (X(a) + X(c)) / 2, y = (Y(a) + Y(c)) / 2; return <g key={`${a}-${c}`} className={"dauer" + (dran ? " dran" : "")}><rect x={x - 27} y={y - 11} width={54} height={22} rx={7} /><text x={x} y={y + 5.4}>{m}<tspan className="pm"> ± </tspan>{z}</text></g>; })}
            {Array.from({ length: ziel + 1 }, (_, k) => (
              <g key={k} className={"ort" + (weg.includes(k) ? " drauf" : "") + (k === ende && spielt ? " ende" : "") + (k === zeiger && spielt ? " zeiger" : "")} transform={`translate(${X(k)} ${Y(k)})`}>
                {k === ziel ? <rect x={-R - 1} y={-R} width={2 * R + 2} height={2 * R} rx={5} /> : <circle r={R} />}
                <text y={0.5}>{ortName(k)}</text>
              </g>
            ))}
            {auto && <g className="auto" transform={`translate(${auto.x} ${auto.y})`}><circle r={9.5} /><circle className="kern" r={3.6} /></g>}

            <text className={"wort" + (MX(zeit) < 190 ? " rechts" : "")} x={MX(zeit) < 190 ? W - 12 : 12} y={ab + 10}>{ganz ? (alt ? "zuletzt: Fahrzeit" : "Fahrzeit in Minuten") : "Fahrzeit in Minuten"}</text>
            {ganz && <path className={"glocke" + (alt ? " alt" : "")} d={sigma < 0.05 ? `M${MX(mittel) - 1.5},${BODEN}v-60h3v60z` : kurve(Math.max(lo, mittel - 4 * sigma), Math.min(hi, mittel + 4 * sigma))} />}
            {ganz && farbig > 0 && <path className={(erwischt ? "gut" : "spaet") + (alt ? " alt" : "")} opacity={farbig * (alt ? 0.45 : 1)} d={erwischt ? kurve(Math.max(lo, mittel - 4 * sigma), Math.min(zeit, mittel + 4 * sigma)) : kurve(Math.max(zeit, mittel - 4 * sigma), Math.min(hi, mittel + 4 * sigma))} />}
            <path className="achse" d={`M10,${BODEN}H${W - 10}`} />
            {striche.map((m) => <g key={m} className="strich"><path d={`M${MX(m)},${BODEN}v5`} /><text x={MX(m)} y={BODEN + 13}>{m}</text></g>)}
            <path className="abfahrt" d={`M${MX(zeit)},${BODEN + 4}V${ab + 22}`} /><g className="fahne"><rect x={MX(zeit) - 47} y={ab + 2} width={94} height={20} rx={6} /><text x={MX(zeit)} y={ab + 12.5}>Abfahrt {zeit}</text></g>
            {ganz && farbig > 0.5 && <text className={"anteil" + (links ? " links" : "") + (alt ? " alt" : "")} x={links ? 12 : W - 12} y={ab + 42}>{erwischt ? "erwischt" : "zu spät"} <tspan className="z">{prozentText(erwischt ? p : 1 - p).replace("weniger als ", "<\u202f").replace("mehr als ", ">\u202f")}</tspan></text>}
          </svg>
        </div>
      }
    />
  );
}
