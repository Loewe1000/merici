// Quoten: Spielkarten mit den Trefferquoten zweier Leute auslegen. Unter bzw. neben den Plätzen stehen immer die Summen, nie Prozente. Nach
// „Prüfen“ wachsen zwei Pfeilketten: je Spiel ein Pfeil, Würfe nach rechts, Treffer nach oben (erste Person durchgezogen, zweite gestrichelt). Wer am
// Ende den steileren Weg hat, trifft insgesamt besser. 1 Einheit = Breite einer Karte.
import { Check, X } from "lucide-react";
import { BUCHSTABEN, fuehrt, quote, type QuotenBrett, type QuotenStand, soll, type Spiel, staende, summe } from "../../content/knobel/art-quoten";
import { Term } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { usePlaetze } from "./usePlaetze";
import "./quoten.css";

const KARTE = 0.92, BILD = { auswahl: 1.72, folge: 1.5, monate: 0 } as const, BREITE = 5.06;

export default function QuotenAnsicht({ brett, stand, onStand, stellen }: BrettProps<QuotenBrett>) {
  const t = useAblauf(), { form, spiele, namen } = brett, em = (n: number) => `calc(var(--u) * ${n})`, alle = staende(brett, stand), je = 5, zeilen = Math.ceil(spiele.length / je);
  const feld = form === "monate" ? 3 * KARTE + 0.16 : KARTE + (form === "folge" ? 0.78 : 0) + 0.1 + BILD[form];
  const legen = usePlaetze({
    plaetze: stand.plaetze, karten: spiele.length, onPlaetze: onStand && ((plaetze) => onStand({ art: "quoten", plaetze } satisfies QuotenStand)),
    name: (k) => `Spiel ${BUCHSTABEN[k]}: ${namen[0]} ${spiele[k][0]} von ${spiele[k][1]}, ${namen[1]} ${spiele[k][2]} von ${spiele[k][3]}`,
    bild: (k) => { const [a, n, b, m] = spiele[k]; return <span className="qu-spiel"><i className="wer0">{namen[0]}</i><b>{BUCHSTABEN[k]}</b><i className="wer1">{namen[1]}</i><Term text={`${a}/${n}`} /><span /><Term text={`${b}/${m}`} /></span>; },
  });
  const platz = (p: number, sagt: string) => legen.platz(p, sagt, { klasse: "qu-platz" });
  /** gelegte Spiele zum Stand i, in der Reihenfolge der Plätze */
  const liegen = (von: number, bis: number) => stand.plaetze.slice(von, bis).flatMap((k) => (k === null ? [] : [spiele[k]]));
  const gemeldet = (i: number) => t === 1 && stellen?.some(([s]) => s === i);
  const wer = (s: Spiel | null, weit: number) => [0, 1].map((p) => (
    <span key={p} className={`qu-zeile wer${p}` + (s && weit >= 1 && fuehrt(s) === p ? " vorn" : "")}><i>{namen[p]}</i><span>{s ? `${s[2 * p]} von ${s[2 * p + 1]}` : "0 von 0"}</span>{form === "monate" && <b style={{ opacity: s ? weit : 0 }}>{s ? quote(s[2 * p], s[2 * p + 1]) : ""}</b>}</span>
  ));
  return (
    <div className={`knb knb-quoten ${form}`} style={masse(BREITE, feld + 0.2 + zeilen * (KARTE + 0.06))}>
      {form === "auswahl" && <>
        <div className="qu-reihe" style={{ height: em(KARTE) }}>{[0, 1, 2].map((p) => platz(p, `Platz ${p + 1}`))}<div className={"qu-summe" + (gemeldet(0) ? " gemeldet" : "")} role="group" aria-label="Zusammen">{wer(alle[0], t === null ? 0 : teil(t, 0.8, 0.95))}</div></div>
        <Ketten spiele={liegen(0, 3)} t={t === null ? null : teil01(t, 0, 0.8)} namen={namen} breite={BREITE} hoehe={BILD.auswahl} />
      </>}
      {form === "folge" && <>
        <div className="qu-folge">
          <div className="qu-reihe" style={{ height: em(KARTE) }}>{stand.plaetze.map((_, p) => platz(p, `Spiel Nummer ${p + 1}`))}</div>
          <div className="qu-staende">
            {alle.map((s, i) => {
              const weit = t === null ? 0 : teil(t, (i + 0.6) / 5.5, (i + 1.1) / 5.5), vorn = s && weit >= 0.5 ? fuehrt(s) : null, gut = vorn === soll(brett, i);
              return <div key={i} role="group" aria-label={`Nach ${i + 1} ${i ? "Spielen" : "Spiel"}`}>{wer(s, weit)}<span className={"qu-vorn" + (vorn === null ? "" : gut ? " gut" : " falsch")} aria-label={vorn === null ? `${namen[soll(brett, i)]} soll führen` : vorn < 0 ? "gleich" : `${namen[vorn]} führt`}>{vorn === null ? namen[soll(brett, i)] : <>{vorn < 0 ? "gleich" : namen[vorn]}{gut ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}</>}</span></div>;
            })}
          </div>
        </div>
        <Ketten spiele={stand.plaetze.includes(null) ? [] : liegen(0, 5)} t={t} namen={namen} breite={BREITE} hoehe={BILD.folge} />
      </>}
      {form === "monate" && <div className="qu-monate">{[0, 1, 2].map((m) => { const weit = t === null ? null : teil01(t, m * 0.3, m * 0.3 + 0.36); return (
        <div key={m} className={"qu-reihe monat" + (gemeldet(m) ? " gemeldet" : "")} role="group" aria-label={`Monat ${m + 1}`} style={{ height: em(KARTE) }}>
          {[0, 1, 2].map((p) => platz(3 * m + p, `Monat ${m + 1}, Platz ${p + 1}`))}
          <div className="qu-summe">{wer(alle[m], weit === null ? 0 : teil(weit, 0.75, 1))}</div>
          <Ketten klein spiele={liegen(3 * m, 3 * m + 3)} t={weit} namen={namen} breite={0.66} hoehe={0.86} />
        </div>
      ); })}</div>}
      <div className="pl-vorrat qu-vorrat" role="group" aria-label="Spiele" style={{ gridTemplateColumns: `repeat(${je}, ${em(1)})`, gridAutoRows: em(KARTE + 0.06) }}>{spiele.map((_, k) => legen.vorrat(k, "qu-fach"))}</div>
    </div>
  );
}
/** gleichmäßiger Abschnitt, 0 bis 1 */
const teil01 = (t: number, von: number, bis: number) => Math.max(0, Math.min(1, (t - von) / (bis - von)));

/** zwei Pfeilketten aus dem Ursprung; t = null: nur die Achsen */
function Ketten({ spiele, t, namen, breite, hoehe, klein }: { spiele: Spiel[]; t: number | null; namen: [string, string]; breite: number; hoehe: number; klein?: boolean }) {
  const s = summe(spiele), links = klein ? 0.05 : 0.16, unten = klein ? 0.05 : 0.2, rechts = klein ? 0.08 : 1.05, oben = klein ? 0.08 : 0.2, w = Math.max(1, s[1], s[3]), h = Math.max(1, s[0], s[2]), x = (n: number) => 100 * (links + (n / w) * (breite - links - rechts)), y = (n: number) => 100 * (hoehe - unten - (n / h) * (hoehe - unten - oben));
  const ecken = [0, 1].map((p) => spiele.reduce<[number, number][]>((l, g) => [...l, [l[l.length - 1][0] + g[2 * p + 1], l[l.length - 1][1] + g[2 * p]]], [[0, 0]])), weit = (t ?? 0) * spiele.length, endeY = [0, 1].map((p) => y(s[2 * p])), eng = Math.abs(endeY[0] - endeY[1]) < 20 ? 10 - Math.abs(endeY[0] - endeY[1]) / 2 : 0;
  // endet eine Kette früher und liefe die andere durch ihren Namen, steht er darunter oder, wenn dort die Achse ist, darüber
  const nameY = (p: number) => {
    const frei = endeY[p] + (endeY[p] < endeY[1 - p] || (endeY[p] === endeY[1 - p] && p === 0) ? -eng : eng), hier = s[2 * p + 1], q = ecken[1 - p];
    if (eng || hier >= s[3 - 2 * p]) return frei;
    const bei = (n: number) => { const i = Math.max(1, q.findIndex(([a]) => a >= n)), [a, b] = q[i - 1], [c, d] = q[i]; return y(b + ((d - b) * (n - a)) / Math.max(1, c - a)); }, bis = Math.min(s[3 - 2 * p], hier + (95 * w) / (100 * (breite - links - rechts))), tief = Math.max(bei(hier), bei(bis)), hoch = Math.min(bei(hier), bei(bis));
    return frei <= hoch - 13 || frei >= tief + 13 ? frei : tief + 25 <= 100 * (hoehe - unten) ? tief + 15 : Math.max(10, hoch - 15);
  };
  return (
    <svg className={"qu-bild" + (klein ? " klein" : "")} viewBox={`0 0 ${100 * breite} ${100 * hoehe}`} style={{ width: `calc(var(--u) * ${breite})`, height: `calc(var(--u) * ${hoehe})` }} role={t === null || klein ? undefined : "img"} aria-hidden={t === null || klein ? true : undefined} aria-label={t === null || klein ? undefined : `Pfeilketten: ${namen[0]} endet bei ${s[0]} von ${s[1]}, ${namen[1]} bei ${s[2]} von ${s[3]}`}>
      <path className="achse" d={`M${100 * links} ${100 * (klein ? 0.03 : 0.06)}V${100 * (hoehe - unten)}H${100 * (breite - (klein ? 0.03 : 0.62))}`} />
      {!klein && <><text className="achsname" x={100 * links + 7} y={12}>Treffer</text><text className="achsname" x={100 * (breite - 0.58)} y={100 * (hoehe - unten) + 1}>Würfe</text></>}
      {t !== null && [0, 1].map((p) => (
        <g key={p} className={`kette wer${p}`}>
          {t >= 1 && <path className="ganz" d={`M${x(0)} ${y(0)}L${x(s[2 * p + 1])} ${y(s[2 * p])}`} />}
          {ecken[p].slice(1).map(([ex, ey], i) => {
            const da = Math.max(0, Math.min(1, weit - i)), [vx, vy] = ecken[p][i];
            if (!da) return null;
            const zx = x(vx + (ex - vx) * da), zy = y(vy + (ey - vy) * da), w0 = Math.atan2(zy - y(vy), zx - x(vx)), g = klein ? 6 : 10;
            return <g key={i}><path className="pfeil" d={`M${x(vx)} ${y(vy)}L${zx} ${zy}`} /><path className="spitze" d={`M${zx} ${zy}L${zx - g * Math.cos(w0 - 0.45)} ${zy - g * Math.sin(w0 - 0.45)}M${zx} ${zy}L${zx - g * Math.cos(w0 + 0.45)} ${zy - g * Math.sin(w0 + 0.45)}`} /></g>;
          })}
          {!klein && t >= 1 && <text className="ende" x={(eng ? Math.max(x(s[1]), x(s[3])) : x(s[2 * p + 1])) + 9} y={nameY(p)}>{`${namen[p]} ${quote(s[2 * p], s[2 * p + 1])}`}</text>}
        </g>
      ))}
    </svg>
  );
}
