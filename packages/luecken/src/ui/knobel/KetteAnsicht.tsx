// Schrittkette: Knöpfe drücken, bis das Ziel erreicht ist. Zahlen laufen als Bögen über einen Strahl, bei Krügen zeigt das Bild den Wasserstand
// nach dem letzten Schritt. Antippen eines gedrückten Schritts nimmt ihn heraus; die Lücke bleibt gewählt, bis sie gefüllt ist.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { bruchText, type Bruch } from "../../content/knobel";
import { krugGroessen, krugLauf, krugName, schrittText, zahlenLauf, type KettenBrett, type KettenStand } from "../../content/knobel/art-kette";
import { alsZahl } from "../../content/knobel/bruch";
import { gesprochen, Term } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./kette.css";

/** Zeichen auf einem Zahlenknopf; „Kehrwert“ als zwei Pfeile, die Zähler und Nenner tauschen */
const Zeichen = ({ schritt, wort }: { schritt: string; wort?: boolean }) => schritt === "Kehrwert"
  ? <><svg className="kt-kehrwert" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 20V5M3.5 8.5 7 5l3.5 3.5M17 4v15M13.5 15.5 17 19l3.5-3.5" /></svg>{wort && <span>Kehrwert</span>}</>
  : <Term text={schritt} />;

function useBreite() {
  const kasten = useRef<HTMLDivElement>(null), [breite, setBreite] = useState(360);
  useLayoutEffect(() => {
    const el = kasten.current;
    if (!el) return;
    const miss = () => { if (el.clientWidth) setBreite(el.clientWidth); };
    miss();
    const beobachter = new ResizeObserver(miss);
    beobachter.observe(el);
    return () => beobachter.disconnect();
  }, []);
  return { kasten, breite };
}

export default function KetteAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<KettenBrett>) {
  const { kasten, breite } = useBreite(), spielt = !!onStand, zahl = "zahl" in brett.start;
  const [gewaehlt, setLuecke] = useState<number | null>(null);
  const luecke = gewaehlt !== null && gewaehlt < stand.schritte.length ? gewaehlt : null;
  useEffect(() => { if (!spielt) setLuecke(null); }, [spielt]);
  const n = stand.schritte.length, voll = n >= brett.plaetze;
  const setze = (schritte: number[]) => onStand?.({ art: "kette", schritte });
  const druecke = (knopf: number) => {
    if (!spielt || voll || !brett.schritte[knopf]) return;
    const bei = luecke ?? n;
    setze([...stand.schritte.slice(0, bei), knopf, ...stand.schritte.slice(bei)]);
    setLuecke(null);
  };
  const nimm = (bei: number) => { setze(stand.schritte.filter((_, i) => i !== bei)); setLuecke(bei < n - 1 ? bei : null); };
  useTasten(spielt, (taste) => {
    if ((taste === "Backspace" || taste === "Delete") && n) { setze(stand.schritte.slice(0, -1)); setLuecke(null); return true; }
    if (/^[1-9]$/.test(taste) && Number(taste) <= brett.schritte.length) { druecke(Number(taste) - 1); return true; }
    if (taste === "+" || taste === "-") { const k = brett.schritte.findIndex((s) => s[0] === (taste === "+" ? "+" : "−")); if (k >= 0) { druecke(k); return true; } }
    return false;
  });
  /** Plätze der Reihe nach: gedrückter Schritt (Nummer im Stand), Lücke oder frei */
  const plaetze = Array.from({ length: brett.plaetze }, (_, p) => (luecke !== null && p === luecke ? null : (luecke !== null && p > luecke ? p - 1 : p)));
  const teile: TeilProps = { brett, stand, plaetze: plaetze.map((k) => (k !== null && k < n ? k : null)), offen: luecke ?? n, breite, spielt, nimm, waehle: (p) => setLuecke(p === luecke ? null : p < n ? p : null) };
  return (
    <div ref={kasten} className={`knb knb-kette ${zahl ? "zahl" : "kruege"}`}>
      {zahl ? <Bogenkette {...teile} /> : <Krugkette {...teile} />}
      {(imSpiel || spielt) && (
        <div className={"kt-knoepfe" + (spielt ? "" : " aus")} role="group" aria-label="Knöpfe" style={{ "--spalten": zahl ? brett.schritte.length : Math.ceil(brett.schritte.length / 2) } as CSSProperties}>
          {brett.schritte.map((s, i) => (
            <button key={s} type="button" className="knb-karte kt-knopf" data-keep-enter disabled={!spielt || voll} onClick={() => druecke(i)} aria-label={zahl ? gesprochen(s) : schrittText(s)}>
              {zahl ? <Zeichen schritt={s} wort /> : schrittText(s)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface TeilProps { brett: KettenBrett; stand: KettenStand; /** je Platz die Nummer des Schritts im Stand oder null */ plaetze: (number | null)[]; /** hier kommt der nächste Schritt hin */ offen: number; breite: number; spielt: boolean; nimm: (bei: number) => void; waehle: (platz: number) => void }

/** Zahl läuft in Bögen weiter: unten die Zahlen, auf jedem Bogen der Knopf. Jede Zeile beginnt mit der Zahl, bei der die vorige aufhört. */
function Bogenkette({ brett, stand, plaetze, offen, breite, spielt, nimm, waehle }: TeilProps) {
  const lauf = zahlenLauf(brett, stand.schritte), n = stand.schritte.length, haengt = lauf.length <= n ? lauf.length - 1 : -1;
  const jeReihe = breite >= 560 && brett.plaetze <= 6 ? brett.plaetze : Math.ceil(brett.plaetze / 2), reihen = Math.ceil(brett.plaetze / jeReihe);
  const t = useAblauf(), lauft = t !== null && t < 1, weg = lauft ? teil(t, 0, 0.94) * n : null;
  /** Zahl hinter Platz p (0 = Anfang) */
  const zahlBei = (p: number): { text: string; ende: boolean } | null => {
    if (p === 0) return { text: bruchText(lauf[0]), ende: n === 0 };
    const k = plaetze[p - 1];
    return k === null || k + 1 >= lauf.length ? null : { text: bruchText(lauf[k + 1]), ende: k === n - 1 };
  };
  return (
    <div className="kt-reihen" style={{ "--je": jeReihe } as CSSProperties}>
      {Array.from({ length: reihen }, (_, r) => {
        const da = Array.from({ length: jeReihe }, (_, i) => r * jeReihe + i).filter((p) => p < brett.plaetze), davor = zahlBei(r * jeReihe);
        return (
          <div key={r} className="kt-reihe">
            <svg className="kt-boegen" viewBox={`0 0 ${jeReihe + 0.72} 1`} preserveAspectRatio="none" aria-hidden="true">
              {da.map((p, i) => <path key={p} className={plaetze[p] === null ? "frei" : haengt >= 0 && plaetze[p]! >= haengt ? "halt" : "da"} d={`M${i + 0.36 + 0.1},.94 C${i + 0.5},.1 ${i + 1.22},.1 ${i + 1.36 - 0.1},.94`} />)}
            </svg>
            <span className={"kt-zahl anfang" + (r ? " wieder" : "")} style={{ gridColumn: 1 }}>{davor && <Term text={davor.text} />}</span>
            {da.map((p, i) => {
              const k = plaetze[p], schritt = k === null ? null : brett.schritte[stand.schritte[k]], zahl = zahlBei(p + 1), tot = haengt >= 0 && k !== null && k >= haengt;
              const klasse = "kt-schritt" + (schritt ? " da" : " leer") + (p === offen && spielt ? " offen" : "") + (tot ? k === haengt ? " haengt" : " danach" : "") + (weg !== null && k !== null && Math.floor(weg) === k ? " jetzt" : "");
              const name = `Schritt ${p + 1}: ${schritt ? gesprochen(schritt) : "frei"}${tot ? k === haengt ? ", geht nicht" : ", kommt nicht dran" : ""}`;
              return (
                <span key={p} className="kt-feld" style={{ gridColumn: i + 2 }}>
                  {spielt && schritt
                    ? <button type="button" className={klasse} data-keep-enter aria-label={`${name}, herausnehmen`} onClick={() => nimm(k!)}><Zeichen schritt={schritt} />{k === haengt && <Kreuz />}</button>
                    : spielt && p <= offen ? <button type="button" className={klasse} data-keep-enter aria-label={name} onClick={() => waehle(p)} />
                      : <span className={klasse} role="img" aria-label={name}>{schritt && <Zeichen schritt={schritt} />}{k === haengt && k !== null && <Kreuz />}</span>}
                  <span className={"kt-zahl" + (zahl?.ende ? " ende" : "") + (zahl ? "" : " offen")} role="img" aria-label={zahl ? gesprochen(zahl.text) : "noch keine Zahl"}>{zahl && <span key={zahl.text} className="knb-zahl"><Term text={zahl.text} /></span>}</span>
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
const Kreuz = () => <svg className="kt-kreuz" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2l-6 6" /></svg>;

const KRUG = { b: 78, abstand: 34, hoch: 118, oben: 26, unten: 4 };
/** Bild der Krüge: gleich breit, die Höhe zeigt, was hineinpasst */
function Krugkette({ brett, stand, plaetze, offen, spielt, nimm, waehle }: TeilProps) {
  const groessen = krugGroessen(brett), lauf = krugLauf(brett, stand.schritte), n = stand.schritte.length, t = useAblauf();
  const gross = Math.max(...groessen.map(alsZahl)), hoehe = (m: Bruch) => (alsZahl(m) / gross) * KRUG.hoch;
  // nach dem Lösen läuft die ganze Folge noch einmal
  const lauft = t !== null && t < 1, bei = lauft ? teil(t, 0, 0.92) * n : n, k = Math.min(n, Math.floor(bei)), rest = teil(bei - k, 0, 1);
  const pegel = lauf[k].map((m, i) => hoehe(m) + (k < n ? (hoehe(lauf[k + 1][i]) - hoehe(m)) * rest : 0));
  // gerade gedrückt: Strahl von Krug zu Krug
  const vorher = useRef(n), [strahl, setStrahl] = useState<{ schritt: string; nr: number } | null>(null);
  useEffect(() => {
    const alt = vorher.current;
    vorher.current = n;
    if (!spielt || n !== alt + 1) { setStrahl(null); return; }
    setStrahl((s) => ({ schritt: brett.schritte[stand.schritte[n - 1]], nr: (s?.nr ?? 0) + 1 }));
    const uhr = window.setTimeout(() => setStrahl(null), 620);
    return () => window.clearTimeout(uhr);
  }, [n, spielt, brett, stand.schritte]);
  const jetzt = lauft && k < n && rest > 0 ? brett.schritte[stand.schritte[k]] : strahl?.schritt ?? null;
  const x = (i: number) => 22 + i * (KRUG.b + KRUG.abstand), breit = 44 + groessen.length * KRUG.b + (groessen.length - 1) * KRUG.abstand, boden = KRUG.oben + KRUG.hoch;
  const mengen = t === 1 ? lauf[n] : null;
  const wort = (i: number) => (mengen ? `${gesprochen(bruchText(mengen[i]))} Liter` : lauf[n][i][0] === 0 ? "leer" : alsZahl(lauf[n][i]) === alsZahl(groessen[i]) ? "voll" : "nicht ganz voll");
  const [was, a, b] = (jetzt ?? "").split(" "), von = Number(a), nach = Number(b);
  return (
    <>
      <svg className="kt-kruege" viewBox={`0 0 ${breit} ${boden + KRUG.unten}`} role="img" aria-label={groessen.map((g, i) => `Krug ${krugName(i)} fasst ${gesprochen(bruchText(g))} Liter, ${wort(i)}`).join(". ")} style={{ "--weit": breit, "--hoch": boden + KRUG.unten } as CSSProperties}>
        <path className="kt-tisch" d={`M6,${boden + 2}H${breit - 6}`} />
        {groessen.map((g, i) => {
          const h = hoehe(g), oben = boden - h, kippt = was === "um" && von === i ? (nach > i ? 1 : -1) : 0;
          return (
            <g key={i} className={`kt-krug k${i}`}>
              <g className="kt-kippe" style={{ transform: kippt ? `translateY(-7px) rotate(${kippt * 9}deg)` : "none", transformOrigin: `${x(i) + KRUG.b / 2}px ${boden}px` }}>
                <clipPath id={`kt-form-${groessen.length}-${i}-${Math.round(h)}`}><path d={`M${x(i)},${oben}H${x(i) + KRUG.b}V${boden - 8}q0,8 -8,8H${x(i) + 8}q-8,0 -8,-8Z`} /></clipPath>
                <g clipPath={`url(#kt-form-${groessen.length}-${i}-${Math.round(h)})`}>
                  <rect className="kt-glas" x={x(i)} y={oben} width={KRUG.b} height={h} />
                  <g className={"kt-wasser" + (lauft ? " sofort" : "")} style={{ transform: `translateY(${boden - pegel[i]}px)` }}><rect x={x(i)} y={0} width={KRUG.b} height={KRUG.hoch + 4} /><path d={`M${x(i)},1.2H${x(i) + KRUG.b}`} /></g>
                </g>
                <path className="kt-rand" d={`M${x(i) - 5},${oben - 3}L${x(i)},${oben + 3}V${boden - 8}q0,8 8,8H${x(i) + KRUG.b - 8}q8,0 8,-8V${oben + 3}L${x(i) + KRUG.b + 5},${oben - 3}`} />
              </g>
            </g>
          );
        })}
        {jetzt && <Strahl key={strahl?.nr ?? `l${k}`} was={was} von={von} nach={nach} x={x} groessen={groessen} hoehe={hoehe} boden={boden} />}
      </svg>
      <div className="kt-schilder" style={{ "--weit": breit } as CSSProperties} aria-hidden="true">
        {groessen.map((g, i) => <span key={i} className="kt-schild" style={{ left: `${((x(i) + KRUG.b / 2) / breit) * 100}%` }}><span className={mengen ? "kt-menge" : "kt-fasst"}><b className="kt-name">{krugName(i)}</b>{mengen ? <>drin <Term text={bruchText(mengen[i])} /></> : <><Term text={bruchText(g)} /> Liter</>}</span></span>)}
      </div>
      <div className="kt-plaetze" style={{ "--je": brett.plaetze / 2 } as CSSProperties}>
        {plaetze.map((s, p) => {
          const schritt = s === null ? null : schrittText(brett.schritte[stand.schritte[s]]), klasse = "kt-schritt" + (schritt ? " da" : " leer") + (p === offen && spielt ? " offen" : "") + (lauft && s === k ? " jetzt" : ""), name = `Schritt ${p + 1}: ${schritt ?? "frei"}`;
          if (spielt && schritt) return <button key={p} type="button" className={klasse} data-keep-enter aria-label={`${name}, herausnehmen`} onClick={() => nimm(s!)}>{schritt}</button>;
          if (spielt && p <= offen) return <button key={p} type="button" className={klasse} data-keep-enter aria-label={name} onClick={() => waehle(p)}><i>{p + 1}</i></button>;
          return <span key={p} className={klasse} role="img" aria-label={name}>{schritt ?? <i>{p + 1}</i>}</span>;
        })}
      </div>
    </>
  );
}

/** Wasser in Bewegung: aus dem Hahn, in den Ausguss oder von Krug zu Krug */
function Strahl({ was, von, nach, x, groessen, hoehe, boden }: { was: string; von: number; nach: number; x: (i: number) => number; groessen: Bruch[]; hoehe: (m: Bruch) => number; boden: number }) {
  const mitte = x(von) + KRUG.b / 2, oben = boden - hoehe(groessen[von]);
  if (was === "voll") return <g className="kt-strahl"><path className="kt-hahn" d={`M${mitte - 15},${Math.max(4, oben - 20)}h20q6,0 6,6v3`} /><path d={`M${mitte + 11},${Math.max(12, oben - 10)}V${boden - 4}`} /></g>;
  if (was === "leer") return <g className="kt-strahl"><path d={`M${mitte - 22},${boden + 4}v13M${mitte},${boden + 4}v18M${mitte + 22},${boden + 4}v13`} /></g>;
  const rechts = nach > von, ab = rechts ? x(von) + KRUG.b + 4 : x(von) - 4, zu = x(nach) + (rechts ? 18 : KRUG.b - 18), ziel = boden - hoehe(groessen[nach]), hoch = Math.max(4, Math.min(oben, ziel) - 16);
  return <g className="kt-strahl"><path d={`M${ab},${oben - 6}C${(ab + zu) / 2},${hoch} ${zu},${hoch} ${zu},${ziel + 8}V${boden - 6}`} /></g>;
}
