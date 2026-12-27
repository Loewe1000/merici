// Form „fliesen“ des Zahlenbretts: Vorrat oben, darunter das Rechteck, das man über seine zwei Seiten einstellt. Bei mehreren Rechtecken wechselt man über
// kleine Bilder. Nach „Prüfen“ werden die Fliesen aus dem Vorrat gelegt: Fehlende lassen Löcher, übrige bleiben im Vorrat.
import { useEffect, useState } from "react";
import type { ZahlenBrett } from "../../content/knobel";
import { FLIESEN, fliesenVon, liegt, type Rechteck, rechteckeVon } from "../../content/knobel/form-fliesen";
import { useGleiten } from "./gleiten";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { Stufen, useFeldwahl, Zeichnung } from "./ZahlenPult";
import "./fliesen.css";

/** lange Kante in kurzen: bewusst krumm, damit man sie nicht gegen kurze tauschen kann */
const LANG = 3.3;
const KLASSE = ["gross", "streifen", "klein"] as const;
const laenge = (p: number, q: number) => p * LANG + q;
const kanten = (p: number, q: number): [ab: number, lang: number][] => [...Array.from({ length: p }, (_, i): [number, number] => [i * LANG, LANG]), ...Array.from({ length: q }, (_, i): [number, number] => [p * LANG + i, 1])];

/** Rechteck mit linker oberer Ecke in (0 | 0), u = kurze Kante in px. t = Ablauf (null = einfach da), vorrat = so viele gibt es je Sorte */
function Figur({ x, u, t = null, vorrat }: { x: Rechteck; u: number; t?: number | null; vorrat?: readonly number[] }) {
  const [p, q, r, s] = x, oben = kanten(p, q), links = kanten(r, s), zahl = [0, 0, 0], ganz = fliesenVon(x), n = ganz[0] + ganz[1] + ganz[2], vor = [0, ganz[0], ganz[0] + ganz[1]];
  return (
    <g className="figur">
      {links.flatMap(([y, h], j) => oben.map(([ab, b], i) => {
        const art = b === h ? (b === 1 ? 2 : 0) : 1, nr = zahl[art]++, fehlt = !!vorrat && t !== null && nr >= vorrat[art], da = t === null ? 1 : teil(t, (0.72 * (vor[art] + nr)) / n, (0.72 * (vor[art] + nr)) / n + 0.2), l = Math.min(1.2, u * 0.09);
        return da > 0 && <rect key={`${i}-${j}`} className={fehlt ? "loch" : KLASSE[art]} x={ab * u + l} y={y * u + l - (1 - da) * 14} width={b * u - 2 * l} height={h * u - 2 * l} rx={Math.min(3, u * 0.12)} opacity={da} />;
      }))}
      {/* noch keine Fläche: die Kanten, die schon eingestellt sind */}
      {!liegt(x) && [...oben.map(([ab, l]) => `M${ab * u + 1.5} 0H${(ab + l) * u - 1.5}`), ...links.map(([ab, l]) => `M0 ${ab * u + 1.5}V${(ab + l) * u - 1.5}`)].map((d) => <path key={d} className="kante" d={d} />)}
    </g>
  );
}
const passt = ([p, q, r, s]: Rechteck, b: number, h: number) => Math.min(b / Math.max(LANG, laenge(p, q)), h / Math.max(LANG, laenge(r, s)));
/** liegendes Rechteck so herum, wie es am größten zu sehen ist */
const gedreht = (x: Rechteck, b: number, h: number): Rechteck => { const y: Rechteck = [x[2], x[3], x[0], x[1]]; return passt(y, b, h) > passt(x, b, h) ? y : x; };

/** ein oder mehrere Rechtecke nebeneinander im selben Maßstab */
function Flaeche({ alle, titel, t, vorrat, b, h, klasse }: { alle: Rechteck[]; titel?: (string | null)[]; t: number | null; vorrat?: readonly number[]; b: number; h: number; klasse: string }) {
  const kopf = titel ? (b > 900 ? 34 : 24) : 4, n = alle.length, luecke = 26, bb = (b - luecke * (n - 1)) / n - 4, hh = h - kopf - 6;
  const u = useGleiten([Math.min(b > 900 ? 36 : b > 500 ? 22 : 15, ...alle.map((x) => passt(x, bb, hh)))], 0.22)[0];
  const hoch = kopf + 3 + (hh - Math.max(...alle.map((x) => laenge(x[2], x[3]) * u))) / 2;
  return (
    <g className={klasse}>
      {alle.map((x, i) => {
        const w = laenge(x[0], x[1]) * u, tief = laenge(x[2], x[3]) * u, mitte = i * (bb + luecke + 4) + 2 + bb / 2, y0 = kopf + 3 + (hh - tief) / 2;
        return <g key={i}>{titel?.[i] && <text className="titel" x={mitte} y={hoch - 8} fontSize={Math.min(26, Math.max(14.5, b * 0.026))} textAnchor="middle">{titel[i]}</text>}<g transform={`translate(${mitte - w / 2} ${y0})`}><Figur x={x} u={u} t={n > 1 && titel?.[i] === "liegt schon" ? null : t} vorrat={vorrat} /></g></g>;
      })}
    </g>
  );
}

const Muster = ({ art }: { art: number }) => <svg viewBox="0 0 34 34" className="muster" aria-hidden="true">{art === 0 ? <rect className="gross" x={1} y={1} width={32} height={32} rx={3} /> : art === 1 ? <rect className="streifen" x={1} y={12} width={32} height={10} rx={2} /> : <rect className="klein" x={12} y={12} width={10} height={10} rx={2} />}</svg>;
const Kante = ({ kurz, hoch }: { kurz: boolean; hoch: boolean }) => <svg viewBox="0 0 34 34" className={"kantenbild" + (hoch ? " hoch" : "")} aria-hidden="true"><path d={kurz ? "M12 17H22M12 12V22M22 12V22" : "M1.5 17H32.5M1.5 12V22M32.5 12V22"} /></svg>;

export default function FliesenAnsicht({ brett, stand, onStand, imSpiel, stellen, geloest }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), lage = useLage(), wahl = useFeldwahl(brett, stand, onStand), { vorrat, gegeben } = brett.fliesen!, alle = rechteckeVon(stand), viele = alle.length > 1, [aktiv, setAktiv] = useState(0), zeigt = !!onStand || !!imSpiel, aus = !onStand;
  const fehler = stellen?.[0]?.[0], n = lage.pruefung?.n;
  // das Rechteck, von dem die Meldung spricht, nach vorn holen
  useEffect(() => { if (viele && fehler !== undefined) setAktiv(fehler); }, [viele, fehler, n]);
  const laeuft = t !== null && t < 1, zuEnde = t !== null && !laeuft, gelegt = alle.filter(liegt).length || 1, schritt = laeuft ? Math.min(gelegt - 1, Math.floor(t * gelegt)) : 0;
  const vorn = laeuft && viele ? schritt : zuEnde && fehler !== undefined ? fehler : aktiv, alleZeigen = viele && ((!!geloest && zuEnde) || !zeigt), tHier = laeuft ? (viele ? t * gelegt - schritt : t) : zuEnde ? 1 : null;
  const braucht = fliesenVon(alle[vorn]), wort = (i: number) => (viele ? `Rechteck ${i + 1}` : "Rechteck");
  const gelegtJetzt = (art: number) => { if (tHier === null) return 0; const vor = [0, braucht[0], braucht[0] + braucht[1]][art], ganz = braucht[0] + braucht[1] + braucht[2], da = Math.max(0, Math.min(braucht[art], Math.floor((Math.min(1, tHier / 0.8) * ganz) - vor))); return Math.min(vorrat[art], tHier >= 0.8 ? braucht[art] : da); };
  const beschreibe = ([p, q, r, s]: Rechteck) => `${p} lange und ${q} kurze mal ${r} lange und ${s} kurze Kanten`;
  return (
    <div className={"knb knb-mitpult knb-fliesen" + (viele ? " viele" : "")}>
      <ul className="knb-vorratsfliesen" aria-label="Vorrat">
        {vorrat.map((hast, i) => <li key={i} aria-label={`${FLIESEN[i][1]}: ${hast} im Vorrat, ${tHier === null ? `dieses Rechteck braucht ${braucht[i]}` : `noch ${hast - gelegtJetzt(i)} übrig`}`}><Muster art={i} /><span>hast <b>{hast}</b></span><span className="braucht">{tHier === null ? <>brauchst <b>{braucht[i]}</b></> : <>übrig <b>{hast - gelegtJetzt(i)}</b></>}</span></li>)}
      </ul>
      <div className="knb-fliesenfeld">
        <Zeichnung lesen={200} start={{ b: viele ? 296 : 366, h: 180 }} name={gegeben ? `Links liegt schon ein Rechteck: ${beschreibe(gegeben)}. Rechts deins: ${beschreibe(alle[0])}` : alleZeigen ? alle.map((x, i) => `${wort(i)}: ${beschreibe(x)}`).join(". ") : `${wort(vorn)}: ${beschreibe(alle[vorn])}`}>
          {({ b, h }) => gegeben ? <Flaeche klasse="paar" alle={[gedreht(gegeben, b / 2 - 16, h - 30), alle[0]]} titel={["liegt schon", "dein Rechteck"]} t={tHier} vorrat={tHier === null ? undefined : vorrat} b={b} h={h} />
            : alleZeigen ? <Flaeche key="alle" klasse="alle" titel={alle.map((_, i) => String(i + 1))} alle={alle.map((x) => gedreht(x, b / alle.length - 28, h - 30))} t={null} b={b} h={h} />
              : alle[vorn].every((z) => !z) ? <text className="titel" x={b / 2} y={h / 2} fontSize={b > 900 ? 26 : 16} textAnchor="middle">Stell unten beide Seiten ein.</text> : <Flaeche key={vorn} klasse="eins" alle={[alle[vorn]]} t={tHier} vorrat={tHier === null ? undefined : vorrat} b={b} h={h} />}
        </Zeichnung>
        {viele && zeigt && (
          <div className="knb-fliesenwahl" role="group" aria-label="Rechteck wählen">
            {alle.map((x, i) => (
              <button key={i} type="button" className={i === vorn ? "aktiv" : ""} aria-pressed={i === vorn} aria-label={`${wort(i)}${liegt(x) ? "" : ", noch leer"}`} disabled={laeuft} onClick={() => setAktiv(i)} data-keep-enter>
                <b>{i + 1}</b><svg viewBox="0 0 60 44" aria-hidden="true">{liegt(x) && (() => { const u = Math.min(passt(x, 58, 42), 4); return <g transform={`translate(${30 - (laenge(x[0], x[1]) * u) / 2} ${22 - (laenge(x[2], x[3]) * u) / 2})`}>{([[0, 0, x[0] * LANG, x[2] * LANG, 0], [x[0] * LANG, 0, x[1], x[2] * LANG, 1], [0, x[2] * LANG, x[0] * LANG, x[3], 1], [x[0] * LANG, x[2] * LANG, x[1], x[3], 2]] as const).map(([a, c, d, e, k], j) => <rect key={j} className={KLASSE[k]} x={a * u} y={c * u} width={d * u} height={e * u} />)}</g>; })()}</svg>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="knb-seitenfelder">
        {(["oben", "links"] as const).map((seite, k) => (
          <div key={seite} className="knb-seitenfeld" role="group" aria-label={`Seite ${seite}`}>
            <span className="seite">{seite}</span>
            {([0, 1] as const).map((kurz) => { const feld = 4 * vorn + 2 * k + kurz; return <Stufen key={kurz} name={`${wort(vorn)}, ${seite}, ${kurz ? "kurze" : "lange"} Kanten`} wahl={wahl} feld={feld} zeigt={zeigt} aus={aus}><span className="zahl"><Kante kurz={!!kurz} hoch={k === 1} /><b>{stand.texte[feld]}</b></span></Stufen>; })}
          </div>
        ))}
      </div>
    </div>
  );
}
