// Ansicht der Brettart „brieftauben“: Seiten ankreuzen (je Taube eine Zeile) oder Zettel auf Tauben legen. Darunter ein Lämpchen je Morgen. Nach
// „Prüfen“ laufen die Morgen durch: Tauben, die nicht ankommen, verblassen, ein Zettel, der nichts Neues sagt, ist durchgestrichen umrandet.
import { useMemo, useState } from "react";
import { angekommen, type BrieftaubenBrett, type BrieftaubenStand, type Morgen, morgenListe, morgenVon, plaetzeDer, SEITE } from "../../content/knobel/art-brieftauben";
import { Term, termGroesse } from "./Gesetzt";
import { fallLauf, Lampenfeld } from "./Lampenfeld";
import { useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { usePlaetze } from "./usePlaetze";
import { useZellen } from "./zellenzug";
import "./brieftauben.css";

const B = 366, K = 40, em = (x: number) => `calc(var(--u) * ${x / K})`;
/** Taube von der Seite, etwa 58 × 40; fehlt = nicht angekommen */
const Taube = ({ nr, fehlt }: { nr: number; fehlt: boolean }) => (
  <g className={"taube" + (fehlt ? " fehlt" : "")}>
    <path className="schwanz" d="M-14 3L-30 -3L-28 4L-31 9Z" strokeWidth={1.3} />
    <path className="rumpf" d="M-17 5C-13 -5 -2 -7 7 -7C8 -14 13 -17 18 -15.500C22 -14 23 -10 22 -6C20 5 10 14 -2 13C-9 12.500 -14 10 -17 5Z" strokeWidth={1.3} />
    <path className="fluegel" d="M9 -2C4 -6 -2 -17 -13 -19C-13 -10 -10 -1 -3 5C2 8 8 5 9 -2Z" strokeWidth={1.3} />
    <path className="schnabel" d="M22.500 -11L28.500 -8.500L22 -7Z" /><circle className="auge" cx={18} cy={-10.500} r={1.5} />
    {fehlt && <path className="kreuz" strokeWidth={2.6} d="M-14 -15L16 13M16 -15L-14 13" />}
    <circle className="schild" cx={5} cy={5} r={8} strokeWidth={1.2} /><text x={5} y={5.400} fontSize={12.500}>{nr}</text>
  </g>
);

export default function BrieftaubenAnsicht({ brett, stand, onStand, imSpiel, stellen }: BrettProps<BrieftaubenBrett>) {
  const t = useAblauf(), n = brett.je.length, alle = useMemo(() => morgenListe(n), [n]), seiten = brett.seiten ?? 0, da = !!onStand || !!imSpiel || t !== null, fertig = t !== null && t >= 1, lauf = fallLauf(t, alle.length, 4, 0.7);
  const [wahl, setWahl] = useState<{ nr: number; zu: unknown } | null>(null), nr = fertig ? (wahl && wahl.zu === stellen ? wahl.nr : stellen?.[0]?.[0] ?? null) : lauf.fall === null ? null : Math.floor((lauf.fall * alle.length) / 4) + 2;
  const morgen: Morgen[] = useMemo(() => (t === null ? [] : alle.map((m) => morgenVon(brett, stand, m))), [t === null, alle, brett, stand]), m = nr === null ? null : morgen[nr], hier = nr === null ? null : angekommen(alle[nr], n);
  const je = Math.min(16, alle.length), lampen = 24 * (alle.length / je) + 8, zettel = brett.zettel ?? [], maxJe = seiten ? 0 : brett.je[0], spalten = Math.min(5, Math.ceil(zettel.length / 2)), oben = seiten ? n * 48 : 42 + maxJe * 48, vorrat = seiten ? 0 : 10 + Math.ceil(zettel.length / spalten) * 48;
  const text = (s: number) => zettel[s], kurz = hier?.length ? `Taube ${hier.map((x) => x + 1).join(", ")}: ` : "";
  const satz = t === null ? `${alle.length} mögliche Morgen, je ein Lämpchen` : !m ? (fertig ? "Tippe ein Lämpchen an, es zeigt seinen Morgen." : "") : !hier!.length ? "Keine Taube kommt an." : kurz + (m.gut ? (seiten ? "Der Brief ist ganz." : "Alle Zahlen sind bekannt.") : seiten ? `Seite ${SEITE[m.fehlt!]} fehlt.` : "zu wenige Zettel");
  return (
    <div className={"knb knb-brieftauben" + (seiten ? " seiten" : "")} style={masse(B / K, (oben + vorrat + (da ? lampen + 6 : 0)) / K, da ? 28 : 0)}>
      {seiten ? <Seiten brett={brett} stand={stand} onStand={onStand} hier={hier} fehlt={m?.fehlt} /> : <Zettel brett={brett} stand={stand} onStand={onStand} hier={hier} zuviel={m?.zuviel} spalten={spalten} />}
      {da && <>
        <div style={{ flex: "none", height: em(6) }} />
        <Lampenfeld lampen={(morgen.length ? morgen : alle.map(() => ({ gut: false }))).map((x, i) => { const wer = angekommen(alle[i], n).map((k) => k + 1).join(", "); return x.gut ? { art: "gut", name: `Morgen mit Taube ${wer}: alles da` } : { art: "aus", zeichen: "×", name: wer ? `Morgen mit Taube ${wer}: es fehlt etwas` : "Morgen ohne Taube" }; })} je={je} breite={B} hoehe={lampen} einheit={`(var(--u) / ${K})`} lauf={t === null ? 0 : lauf.lauf} lesbar={fertig} gewaehlt={nr} onWahl={(k) => setWahl({ nr: k, zu: stellen })} name="Alle Morgen" />
        <p className="knb-lampensatz" aria-live="polite">{m && hier?.length && !m.gut && m.zuviel !== undefined ? <>{kurz}<Term text={text(stand.plaetze[m.zuviel]!)} /> sagt nichts Neues.</> : satz}</p>
      </>}
    </div>
  );
}

function Seiten({ brett, stand, onStand, hier, fehlt }: { brett: BrieftaubenBrett; stand: BrieftaubenStand; onStand?: BrettProps<BrieftaubenBrett>["onStand"]; hier: number[] | null; fehlt?: number }) {
  const s = brett.seiten!, n = brett.je.length, x0 = 64, zb = Math.min(60, (B - x0 - 38) / s), h = n * 48;
  const { svg, zeiger, feld } = useZellen({
    spalten: s, zeilen: n, spielt: !!onStand, wo: (x, y) => { const q = Math.floor((x - x0) / zb), z = Math.floor(y / 48); return q < 0 || q >= s || z < 0 || z >= n ? null : z * s + q; },
    beginn: (i) => { onStand?.({ art: "brieftauben", plaetze: [], kopien: stand.kopien.map((x, k) => (k === i ? 1 - x : x)) }); return false; },
  });
  return (
    <svg ref={svg} className="knb-svg" viewBox={`0 0 ${B} ${h}`} style={{ height: em(h) }} role="group" aria-label="Seiten je Taube" {...zeiger}>
      {brett.je.map((soll, z) => {
        const weg = !!hier && !hier.includes(z), hat = stand.kopien.slice(z * s, z * s + s).filter(Boolean).length;
        return (
          <g key={z} transform={`translate(0 ${z * 48})`} className={"zeile" + (weg ? " weg" : "")}>
            {z > 0 && <path className="trenner" strokeWidth={1} d={`M4 0H${B - 4}`} />}
            <g transform="translate(32 25)"><Taube nr={z + 1} fehlt={weg} /></g>
            {Array.from({ length: s }, (_, q) => { const an = stand.kopien[z * s + q] === 1; return (
              <g key={q} {...feld(z * s + q)} className={"seite" + (an ? " an" : "") + (fehlt === q ? " sucht" : "")} transform={`translate(${x0 + q * zb} 2)`} aria-label={`Taube ${z + 1}, Seite ${SEITE[q]}: ${an ? "trägt sie" : "nein"}`}>
                <path className="blatt" d={`M3 4Q3 2 5 2H${zb - 12}L${zb - 3} 11V40Q${zb - 3} 42 ${zb - 5} 42H5Q3 42 3 40Z`} strokeWidth={an ? 2 : 1.4} strokeDasharray={an ? undefined : "4 3"} />
                {an && <path className="knick" d={`M${zb - 12} 2V11H${zb - 3}`} strokeWidth={1.6} />}
                <text x={zb / 2} y={23} fontSize={19}>{SEITE[q]}</text>
              </g>); })}
            <text className={"zaehler" + (hat === soll ? " voll" : "")} x={B - 3} y={18} fontSize={15}>{hat}</text><text className="zaehler" x={B - 3} y={34} fontSize={13}>{`von ${soll}`}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Zettel({ brett, stand, onStand, hier, zuviel, spalten }: { brett: BrieftaubenBrett; stand: BrieftaubenStand; onStand?: BrettProps<BrieftaubenBrett>["onStand"]; hier: number[] | null; zuviel?: number; spalten: number }) {
  const zettel = brett.zettel!, n = brett.je.length, b = B / n, fach = Math.min(b, B / spalten);
  const legen = usePlaetze({
    plaetze: stand.plaetze, karten: zettel.length, onPlaetze: onStand && ((plaetze) => onStand({ art: "brieftauben", kopien: [], plaetze })), name: (k) => zettel[k],
    bild: (k) => <span style={{ fontSize: `calc(var(--u) * ${termGroesse(zettel[k], (fach + 5) / K, 1.1, 0.46)})` }}><Term text={zettel[k]} /></span>,
  });
  return <>
    <div className="bt-tauben" style={{ gridTemplateColumns: `repeat(${n}, ${em(b)})` }}>
      {brett.je.map((_, z) => { const weg = !!hier && !hier.includes(z); return (
        <div key={z} className={"bt-taube" + (weg ? " weg" : "")}>
          <svg viewBox={`0 0 ${b} 42`} style={{ width: em(b), height: em(42) }} role="img" aria-label={`Taube ${z + 1}${weg ? ", nicht angekommen" : ""}`}><g transform={`translate(${b / 2 + 2} 22)`}><Taube nr={z + 1} fehlt={weg} /></g></svg>
          {plaetzeDer(brett, z).map((p, i) => legen.platz(p, `Taube ${z + 1}${brett.je[z] > 1 ? `, Platz ${i + 1}` : ""}`, { klasse: zuviel === p ? "zuviel" : "", style: { width: em(b - 4), height: em(44), margin: `0 auto ${em(4)}` } }))}
        </div>); })}
    </div>
    <div className="pl-vorrat" role="group" aria-label="Zettel" style={{ paddingTop: em(10), gridTemplateColumns: `repeat(${spalten}, ${em(fach)})`, gridAutoRows: em(48) }}>{zettel.map((_, k) => legen.vorrat(k, "bt-fach", { margin: em(2) }))}</div>
  </>;
}
