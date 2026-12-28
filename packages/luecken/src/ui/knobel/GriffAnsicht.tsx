// Ansicht der Brettart „griff“: durchsichtige Kugel mit markierten Stellen, Finger halten von außen. Nach „Prüfen“ rutscht die Kugel in die freie Richtung und kommt
// zurück. Hält sie, hebt sich in Stufe 2 und 3 ein Finger nach dem anderen ab.
import { useMemo } from "react";
import { freieRichtung, griffTest, RADIUS, STELLENNAMEN, type GriffBrett } from "../../content/knobel/art-griff";
import { laenge3, mal3, ortLaut, plus3, type V, type V3 } from "../../content/knobel/raum";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen, blick, kanteVon, listenHoehe, Punktliste, RaumBrett, useRaum, zwischen, type Raum, type RaumPunkt } from "./raum";
import type { BrettProps } from "./typen";
import "./griff.css";

const START = { dreh: 24, kipp: 16 }, NULL: V3 = [0, 0, 0], LAENGE = 0.35, WEITE = 1.15;
const einheit = (v: V): V3 => mal3(v, 1 / laenge3(v));
/** hin und zurück: 0, 1, 0 */
const hinHer = (u: number) => teil(u, 0, 0.4) - teil(u, 0.6, 1);

/** Großkreis senkrecht zu einer Achse, vorderer und hinterer Bogen getrennt */
function Kreis({ raum, achse, um }: { raum: Raum; achse: number; um: V }) {
  const l = Array.from({ length: 73 }, (_, i) => { const w = (i * Math.PI) / 36, p = [0, 0, 0]; p[(achse + 1) % 3] = RADIUS * Math.cos(w); p[(achse + 2) % 3] = RADIUS * Math.sin(w); return p as V3; });
  const bogen = (vorn: boolean) => l.slice(1).flatMap((p, i) => ((raum.zu(plus3(p, l[i])) > 0) === vorn ? [`M${raum.weg([plus3(l[i], um), plus3(p, um)])}`] : [])).join("");
  return <><path className="hinten" d={bogen(false)} /><path d={bogen(true)} /></>;
}

export default function GriffAnsicht({ brett, stand, onStand }: BrettProps<GriffBrett>) {
  const spielt = !!onStand, t = useAblauf(), { ablauf } = useLage(), gut = ablauf?.status === "ok" && t !== null, falsch = ablauf?.status === "falsch" && t !== null, { stellen } = brett;
  const punkte = useMemo((): RaumPunkt[] => stellen.map((bei, i) => ({ id: String(i), bei, name: STELLENNAMEN[i] })), [stellen]);
  const tippe = (id: string) => { const i = +id; onStand?.({ art: "griff", finger: stand.finger.includes(i) ? stand.finger.filter((x) => x !== i) : [...stand.finger, i].sort((a, b) => a - b) }); };
  // was passiert: welcher Finger lässt los, wohin rutscht die Kugel dann?
  const los = useMemo(() => {
    const ohne = (i: number) => freieRichtung(stand.finger.filter((x) => x !== i).map((x) => stellen[x]));
    if (gut) return brett.dazu ? stand.finger.map((i) => ({ finger: i as number | null, frei: ohne(i) })) : [{ finger: null, frei: null }];
    if (!falsch) return [];
    const test = griffTest(brett, stand.finger);
    return test.frei ? [{ finger: null, frei: test.frei }] : test.finger === null ? [] : [{ finger: test.finger as number | null, frei: ohne(test.finger) }];
  }, [gut, falsch, brett, stand.finger, stellen]);
  const einzeln = falsch ? los[0]?.frei ?? null : null;
  const raum = useRaum({
    spielt, start: START, mitte: NULL, radius: 4.2, hoehe: 252, rand: 4, punkte, onTipp: tippe,
    // von der Seite sieht man, wohin sie rutscht
    fahrt: einzeln ? (u, ab) => zwischen(ab, kanteVon(einzeln, ab), teil(u, 0, 0.26) - teil(u, 0.82, 1)) : gut ? (u, ab) => ({ ...ab, dreh: ab.dreh + 55 * Math.sin(2 * Math.PI * u) }) : undefined,
  });
  // Abschnitt des Ablaufs: Finger hebt sich, Kugel rutscht oder ruckelt nur
  const n = los.length, lauf = t === null || t >= 1 || !n ? null : gut ? Math.min(n - 1, Math.floor(t * n)) : t > 0.24 ? 0 : null, u = lauf === null ? 0 : gut ? t! * n - lauf : (t! - 0.24) / 0.6, jetzt = lauf === null ? null : los[lauf];
  const ruck = Math.sin(u * Math.PI * 6) * 0.09 * hinHer(Math.min(1, u)), weg: V3 = !jetzt ? NULL : jetzt.frei ? mal3(einheit(jetzt.frei), WEITE * hinHer(Math.min(1, u))) : mal3(blick(raum.sicht).r, ruck), hebt = (i: number) => (jetzt && jetzt.finger === i ? hinHer(Math.min(1, u * 1.02)) : 0);
  const pfeil = falsch ? einzeln : null, [mx, my] = raum.P(weg), R = RADIUS * raum.S, sortiert = stellen.map((p, i) => ({ p, i })).sort((a, b) => raum.fern(b.p) - raum.fern(a.p));
  // Funktion statt Baustein: Ein bei jedem Bild neu gebauter Baustein würde das berührte Element austauschen
  const stelle = ({ p, i }: { p: V3; i: number }) => {
    const an = stand.finger.includes(i), hinten = raum.zu(p) < 0, r = 9.8;
    if (!an) { const [x, y] = raum.P(plus3(p, weg)); return <g key={i} className={"stelle" + (hinten ? " hinten" : "")}><circle cx={x} cy={y} r={r} /><text x={x} y={y} fontSize={13}>{STELLENNAMEN[i]}</text></g>; }
    const h = 1 + 0.17 * hebt(i), a = raum.P(mal3(p, h + 0.055)), b = raum.P(mal3(p, h + LAENGE - 0.05)), locker = jetzt?.finger === i;
    // Fingerkuppe an der Kugel, der Buchstabe sitzt auf dem Nagel am sichtbaren Ende
    return <g key={i} className={`finger${hinten ? " hinten" : ""}${locker ? " locker" : ""}`}><path className="rand" d={`M${a}L${b}`} /><path d={`M${a}L${b}`} /><text x={(a[0] + b[0]) / 2} y={(a[1] + b[1]) / 2} fontSize={14}>{STELLENNAMEN[i]}</text></g>;
  };
  const spitze = pfeil && (() => { const [x0, y0] = raum.P(mal3(einheit(pfeil), 0.4)), [x, y] = raum.P(mal3(einheit(pfeil), 2.7)), l = Math.hypot(x - x0, y - y0); if (l < 8) return null; const [a, b] = [(x - x0) / l, (y - y0) / l]; return <g className="pfeil" opacity={teil(t!, 0.16, 0.3)}><path d={`M${x0} ${y0}L${x - 9 * a} ${y - 9 * b}`} /><path className="spitze" d={`M${x} ${y}L${x - 14 * a - 7 * b} ${y - 14 * b + 7 * a}L${x - 14 * a + 7 * b} ${y - 14 * b - 7 * a}Z`} /></g>; })();
  return (
    <RaumBrett
      raum={raum} klasse="knb-griff" name={`Kugel mit Radius 3 um den Ursprung. ${stellen.map((p, i) => `${STELLENNAMEN[i]}: ${ortLaut(p)}${stand.finger.includes(i) ? ", Finger" : ""}`).join("; ")}.`}
      eng={listenHoehe(stellen.length, 4)} weit={listenHoehe(stellen.length, 6)}
      links={<p className="zahl">{stand.finger.length}<small>von {brett.finger}<br />Fingern</small></p>}
      unten={<Punktliste punkte={punkte} spalten={[4, 6]} spielt={spielt} onTipp={tippe} an={(id) => stand.finger.includes(+id)} />}
    >
      <defs><radialGradient id="knb-griff-kugel" cx="0.36" cy="0.3" r="0.8"><stop offset="0" className="hell" /><stop offset="1" className="tief" /></radialGradient></defs>
      {sortiert.filter(({ p }) => raum.zu(p) < 0).map(stelle)}
      <Achsen raum={raum} bis={3} schritt={3} dazu={1} />
      <circle className="kugel" cx={mx} cy={my} r={R} fill="url(#knb-griff-kugel)" />
      <g className="kreise"><Kreis raum={raum} achse={2} um={weg} /><Kreis raum={raum} achse={0} um={weg} /></g>
      {spitze}
      {sortiert.filter(({ p }) => raum.zu(p) >= 0).map(stelle)}
    </RaumBrett>
  );
}
