// Ansicht der Brettart „fragebaum“: unten die Ergebniskarten, darüber der Baum aus Fragen. Zwei Gruppen antippen verbindet sie; eine angetippte Frage
// lässt sich unten wegnehmen oder (Ja und Nein) tauschen. Nach „Prüfen“ rollen Kugeln durch den Baum, seltene Ergebnisse kleine, jede Frage kostet Zeit.
import { useRef, useState } from "react";
import { blaetter, type FragebaumBrett, type Gabel, gesamt, kostenJe, kostenSumme, ohneGabel, wurzeln } from "../../content/knobel/art-fragebaum";
import { knapp } from "../../content/knobel/knapp";
import { FUSS, MitFuss, useZug } from "./EbenenTeile";
import { useFinger } from "./finger";
import { SvgTerm } from "./Gesetzt";
import { useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./fragebaum.css";

const W = 366, OBEN = 48, KH = 58;
/** Höhe des Baums über den Karten; auch die längste Kette passt hinein, dann mit flacheren Kästen */
const baumHoehe = (n: number) => (n > 6 ? 212 : 200);
interface Ort { x: number; y: number }

/** Wo liegt jeder Knoten? Gruppen stehen nebeneinander, die Karten einer Gruppe in der Reihenfolge des Baums */
function lage(b: FragebaumBrett, gabeln: readonly Gabel[]): Ort[] {
  const n = b.ergebnisse.length, BAUM = baumHoehe(n), KARTE = OBEN + BAUM, dx = Math.min(b.minuten ? 54 : 58, 356 / n), x0 = (W - n * dx) / 2 + dx / 2, erstes = (k: number) => Math.min(...blaetter(n, gabeln, k));
  const reihe = wurzeln(n, gabeln).sort((p, q) => erstes(p) - erstes(q)).flatMap((k) => blaetter(n, gabeln, k)), hoch: number[] = Array(n).fill(0) as number[];
  gabeln.forEach(([p, q]) => hoch.push(1 + Math.max(hoch[p], hoch[q])));
  const stufe = BAUM / Math.max(4, ...hoch), orte: Ort[] = b.ergebnisse.map((_, i) => ({ x: x0 + reihe.indexOf(i) * dx, y: KARTE }));
  gabeln.forEach(([p, q], i) => orte.push({ x: (orte[p].x + orte[q].x) / 2, y: KARTE - hoch[n + i] * stufe }));
  return orte;
}

/** Zahl der Ebenen des höchsten Baums */
const tiefeVon = (n: number, gabeln: readonly Gabel[]): number => { const hoch: number[] = Array(n).fill(0) as number[]; gabeln.forEach(([p, q]) => hoch.push(1 + Math.max(hoch[p], hoch[q]))); return Math.max(...hoch); };

export default function FragebaumAnsicht({ brett, stand, onStand }: BrettProps<FragebaumBrett>) {
  const { ergebnisse, minuten } = brett, n = ergebnisse.length, N = gesamt(brett), spielt = !!onStand, t = useAblauf(), { geprueft } = useLage(), BAUM = baumHoehe(n), KARTE = OBEN + BAUM, H = KARTE + KH + 32;
  // in den Stufen ohne Ja und Nein steht die häufigere Gruppe links, dann wandern die Karten wenig
  const erstes = (g: readonly Gabel[], k: number) => Math.min(...blaetter(n, g, k)), geordnet = (g: readonly Gabel[]): Gabel[] => (minuten ? [...g] : g.map(([p, q]) => (erstes(g, p) < erstes(g, q) ? [p, q] : [q, p])));
  const gabeln = geordnet(stand.gabeln), schluessel = JSON.stringify(gabeln), orte = lage(brett, gabeln), dx = Math.min(brett.minuten ? 54 : 58, 356 / n), kw = dx - 4;
  const alt = useRef({ schluessel, orte, vorher: orte });
  if (alt.current.schluessel !== schluessel) alt.current = { schluessel, orte, vorher: alt.current.orte };
  const hoechste = n + gabeln.length > n ? (KARTE - Math.min(...orte.map((o) => o.y))) : 0, ebenen = tiefeVon(n, gabeln), PILLE = Math.min(17, hoechste ? hoechste / Math.max(1, ebenen) / 2 - 0.6 : 17);
  const zug = useZug(schluessel, 0.32, spielt), u = zug * zug * (3 - 2 * zug), ort = (k: number): Ort => { const z = orte[k], v = alt.current.vorher[k] ?? { x: z.x, y: z.y }; return { x: v.x + (z.x - v.x) * u, y: v.y + (z.y - v.y) * u }; };
  const gewicht = (k: number) => blaetter(n, gabeln, k).reduce((s, i) => s + ergebnisse[i].gewicht, 0), wurzel = wurzeln(n, gabeln), eltern = (k: number) => gabeln.findIndex((g) => g.includes(k));
  const [gemerkt, setWahl] = useState<{ k: number; zu: string } | null>(null), wahl = spielt && gemerkt?.zu === schluessel ? gemerkt.k : null, waehle = (k: number | null) => setWahl(k === null ? null : { k, zu: schluessel });
  const gib = (neu: Gabel[], dann?: number) => { onStand?.({ art: "fragebaum", gabeln: neu }); setWahl(dann === undefined ? null : { k: dann, zu: JSON.stringify(geordnet(neu)) }); };
  const wurzelVon = (k: number): number => { const e = eltern(k); return e < 0 ? k : wurzelVon(n + e); };
  const tippe = (k: number) => {
    if (k === wahl) { waehle(null); return; }
    if (wahl !== null && eltern(wahl) < 0 && eltern(k) < 0) { gib([...stand.gabeln, [wahl, k]]); return; }
    waehle(k);
  };
  const { svg, griff } = useFinger(spielt, {
    runter: () => {},
    hoch: (p) => {
      if (p.weit) return;
      const nah = orte.map((o, k) => ({ k, d: k < n ? (p.y > KARTE - 14 && Math.abs(p.x - o.x) <= dx / 2 ? 0 : 99) : Math.hypot(p.x - o.x, p.y - o.y) })).sort((q, r) => q.d - r.d)[0];
      if (nah.d < 27) tippe(nah.k < n ? wurzelVon(nah.k) : nah.k); else waehle(null);
    },
  });
  const dreh = wahl !== null && wahl >= n && minuten ? () => gib(stand.gabeln.map((g, i): Gabel => (i === wahl - n ? [g[1], g[0]] : g)), wahl) : null, nimm = wahl !== null && wahl >= n ? () => gib(ohneGabel(n, stand.gabeln, wahl - n)) : null;
  useTasten(spielt, (taste) => {
    const reihe = orte.map((o, k) => ({ k, o })).filter(({ k }) => eltern(k) < 0 || k >= n).sort((p, q) => p.o.x - q.o.x || p.o.y - q.o.y).map(({ k }) => k);
    if (taste === "ArrowLeft" || taste === "ArrowRight") { const i = wahl === null ? -1 : reihe.indexOf(wahl); waehle(reihe[(i + (taste === "ArrowRight" ? 1 : i < 0 ? 0 : -1) + reihe.length) % reihe.length]); return true; }
    if ((taste === "Backspace" || taste === "Delete") && nimm) { nimm(); return true; }
    return false;
  });

  // Ablauf: jede Kugel läuft vom obersten Knoten zu ihrer Karte, je Frage (bzw. Minute) gleich lang
  const kosten = kostenJe(brett, gabeln), laengste = kosten ? Math.max(...kosten) : 1, zeit = t === null ? 0 : Math.min(1, t / 0.84) * laengste, [ja, nein] = minuten ?? [1, 1];
  const kugel = (i: number): Ort => {
    const weg: { von: number; nach: number; c: number }[] = [];
    for (let k = i, e = eltern(k); e >= 0; k = n + e, e = eltern(k)) weg.unshift({ von: n + e, nach: k, c: gabeln[e][0] === k ? ja : nein });
    let rest = zeit;
    for (const { von, nach, c } of weg) {
      if (rest >= c) { rest -= c; continue; }
      const a = orte[von], z = orte[nach], quer = Math.abs(z.x - a.x), s = (rest / c) * (quer + z.y - a.y);
      return s < quer ? { x: a.x + Math.sign(z.x - a.x) * s, y: a.y } : { x: z.x, y: a.y + s - quer };
    }
    return { x: orte[i].x, y: KARTE };
  };
  const zuletzt = t === null && geprueft?.art === "fragebaum" ? geprueft.gabeln : null, alteKosten = zuletzt && kostenJe(brett, zuletzt), wort = minuten ? "Minuten" : "Fragen", fertig = t !== null && t >= 0.88, oben = orte[n + gabeln.length - 1], ganz = gabeln.length === n - 1;
  const farbe = { rot: "#d9534a", gelb: "#e9b93a", blau: "#3f86c6" }, nenner = `/${N}`;
  return (
    <MitFuss
      klasse="knb-fragebaum" spielt={spielt}
      mehr={wahl === null ? <p className="knb-profilanfang">{ganz ? "Tippe eine Frage an, um sie zu ändern." : gabeln.length ? "Tippe zwei Gruppen an oder eine Frage." : "Tippe zwei Karten an, die eine Frage trennen soll."}</p> : (
        <div className="fb-leiste">
          {nimm ? <button type="button" data-keep-enter onClick={nimm}>Frage wegnehmen</button> : <p className="knb-profilanfang">{minuten ? "Diese Gruppe kommt zu „Ja“. Tippe die zweite an." : "Tippe die zweite Gruppe an."}</p>}
          {dreh && <button type="button" data-keep-enter onClick={dreh}>Ja und Nein tauschen</button>}
        </div>
      )}
      feld={
        <div className="knb" style={masse(W / 40, H / 40, FUSS)}>
          <svg ref={svg} {...griff} className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`${wurzel.length} ${wurzel.length === 1 ? "Baum" : "Gruppen"}: ${wurzel.map((k) => `${blaetter(n, gabeln, k).map((i) => ergebnisse[i].name).join(", ")} mit ${gewicht(k)} von ${N}`).join("; ")}.`}>
            <rect className="grund" x={1} y={1} width={W - 2} height={H - 2} rx={14} />
            {!ganz && <g className="ziel"><path d={`M${W / 2},${OBEN + 19}v14`} /><rect x={W / 2 - 52} y={OBEN - PILLE} width={104} height={2 * PILLE} rx={17} /><text x={W / 2} y={OBEN + 0.5}>erste Frage</text></g>}
            {(fertig || alteKosten) && <text className={"mittel" + (fertig ? "" : " alt")} x={W / 2} y={21}>{fertig ? "" : "zuletzt "}im Mittel <tspan className="z">{knapp(kostenSumme(brett, fertig ? gabeln : zuletzt!) / N)}</tspan> {wort}</text>}
            {gabeln.map(([p, q], i) => {
              const k = n + i, o = ort(k), a = ort(p), z = ort(q);
              return (
                <g key={k} className={"aeste" + (wahl !== null && wurzelVon(k) === wurzelVon(wahl) ? " dran" : "")}>
                  <path d={`M${a.x},${a.y}V${o.y}H${o.x}`} /><path className={minuten ? "nein" : ""} d={`M${o.x},${o.y}H${z.x}V${z.y}`} />
                </g>
              );
            })}
            {t !== null && t < 1 && kosten && ergebnisse.map((e, i) => ({ e, i, o: kugel(i) })).sort((p, q) => q.e.gewicht - p.e.gewicht).map(({ e, i, o }) => (zeit < kosten[i] ? <circle key={i} className="kugel" cx={o.x} cy={o.y} r={4 + 13 * Math.sqrt(e.gewicht / N)} /> : null))}
            {gabeln.map(([p, q], i) => {
              const k = n + i, o = ort(k), a = ort(p), z = ort(q);
              return (
                <g key={k} className={"frage" + (wahl === k ? " gewaehlt" : "")}>
                  <rect x={o.x - 19} y={o.y - PILLE} width={38} height={2 * PILLE} rx={11} /><SvgTerm text={gewicht(k) + nenner} x={o.x} y={o.y} g={PILLE < 16 ? 11 : N > 99 ? 12.5 : 13.5} />
                  {minuten && ([[a, "Ja"], [z, "Nein"]] as const).map(([w, text]) => <g key={text} className={`antwort ${text}`}><text x={w.x + (text === "Ja" ? -4 : 4)} y={o.y + 0.5}>{text}</text></g>)}
                </g>
              );
            })}
            {ergebnisse.map((e, i) => {
              const o = ort(i), da = kosten && t !== null && zeit >= kosten[i], alteZahl = alteKosten?.[i];
              return (
                <g key={i} className={"karte" + (wahl !== null && wurzelVon(i) === wahl ? " gewaehlt" : "")}>
                  <rect className="blatt" x={o.x - kw / 2} y={KARTE} width={kw} height={KH} rx={7} />
                  {e.farbe && <rect x={o.x - kw / 2 + 5} y={KARTE + 4.5} width={kw - 10} height={5} rx={2.5} fill={farbe[e.farbe]} />}
                  <text className="name" x={o.x} y={KARTE + (e.farbe ? 19 : 14)}>{e.name}</text><SvgTerm text={e.gewicht + nenner} x={o.x} y={KARTE + 41} g={13} />
                  {(da || (t === null && alteZahl !== undefined)) && <g className={"kosten" + (da ? "" : " alt")}><circle cx={o.x} cy={KARTE + KH + 17} r={12.5} /><text x={o.x} y={KARTE + KH + 17.5}>{da ? kosten[i] : alteZahl}</text></g>}
                </g>
              );
            })}
            {ganz && oben && t !== null && t < 0.06 && <circle className="kugel" cx={oben.x} cy={oben.y} r={17} />}
          </svg>
        </div>
      }
    />
  );
}
