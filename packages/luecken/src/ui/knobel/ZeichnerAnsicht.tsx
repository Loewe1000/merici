// Zeichenmaschine: zwei oder drei Zeiger hängen aneinander, der Stift an der Spitze zeichnet nach „Prüfen“ eine Figur. Danach wandert ein Blatt farbig einmal
// herum. Das vorige Bild bleibt klein daneben, damit man vergleichen kann.
import { useEffect, useMemo, useRef, useState } from "react";
import { drehzahlen, fluegel, ggt, mitMinus, stift, ZEIGER_LAENGE, type ZeichnerBrett, type ZeichnerStand } from "../../content/knobel/art-zeichner";
import { useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { useTasten, useZiehen } from "./useZiehen";
import "./zeichner.css";

const N = 1440, r2 = (x: number) => Math.round(x * 100) / 100;
const pfad = (punkte: readonly [number, number][], von: number, bis: number) => `M${Array.from({ length: Math.max(2, Math.round(bis - von) + 1) }, (_, i) => { const [x, y] = punkte[(((Math.round(von) + i) % N) + N) % N]; return `${r2(x)},${r2(-y)}`; }).join("L")}`;
/** Punkte der Figur und Anfang eines Blatts (dort ist der Stift der Mitte am nächsten) */
function figur(dreh: number[]) {
  const punkte = Array.from({ length: N }, (_, i) => stift(dreh, i / N)), n = fluegel(dreh), stueck = N / (n * Math.abs(dreh.reduce(ggt, 0)));
  let start = 0, nah = Infinity;
  for (let i = 0; i < stueck; i++) { const d = Math.hypot(...punkte[i]); if (d < nah - 1e-9) { nah = d; start = i; } }
  return { punkte, n, stueck, start };
}
const wort = (n: number, b: ZeichnerBrett) => (n === 1 ? `keine gleichen ${b.zeiger === 2 ? "Blätter" : "Flügel"}` : `${n} ${b.zeiger === 2 ? "Blätter" : "Flügel"}`);

function Bild({ brett, dreh, alt, t }: { brett: ZeichnerBrett; dreh: number[] | null; /** voriger Versuch, grau */ alt: number[] | null; t: number | null }) {
  const f = useMemo(() => (dreh ? figur(dreh) : null), [dreh?.join()]), a = useMemo(() => (alt ? figur(alt) : null), [alt?.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const laenge = ZEIGER_LAENGE.slice(0, brett.zeiger).reduce((x, y) => x + y, 0), w = laenge + 0.7, zeit = t === null || !dreh ? 0 : Math.min(1, t / 0.78), laeuft = dreh && t !== null, blatt = laeuft && zeit === 1 && f!.n > 1 ? Math.min(f!.n - 1, Math.floor(((t - 0.78) / 0.2) * f!.n)) % f!.n : null;
  const gelenke: [number, number][] = [[0, 0]];
  for (let i = 0; i < brett.zeiger; i++) { const [x, y] = gelenke[i], d = dreh?.[i] ?? 0; gelenke.push([x + ZEIGER_LAENGE[i] * Math.cos(2 * Math.PI * d * zeit), y + ZEIGER_LAENGE[i] * Math.sin(2 * Math.PI * d * zeit)]); }
  return (
    <svg viewBox={`${-w} ${-w} ${2 * w} ${2 * w}`} role="img" aria-label={laeuft && t === 1 ? `Fertiges Bild mit ${wort(f!.n, brett)}` : `Zeichenmaschine mit ${brett.zeiger} Zeigern, noch ohne Bild`}>
      <circle className="zch-papier" r={r2(w - 0.1)} />
      {!laeuft && a && <path className="zch-linie alt" d={pfad(a.punkte, 0, N)} />}
      {laeuft && <path className="zch-linie" d={pfad(f!.punkte, 0, zeit * N)} />}
      {blatt !== null && <path className="zch-blatt" d={pfad(f!.punkte, f!.start + (t === 1 ? 0 : blatt) * f!.stueck, f!.start + ((t === 1 ? 0 : blatt) + 1) * f!.stueck)} />}
      {zeit < 1 && <g className="zch-zeiger">{gelenke.slice(1).map(([x, y], i) => <path key={i} className={`z${i}`} d={`M${r2(gelenke[i][0])},${r2(-gelenke[i][1])}L${r2(x)},${r2(-y)}`} />)}{gelenke.slice(0, -1).map(([x, y], i) => <circle key={i} cx={r2(x)} cy={r2(-y)} r=".34" />)}<circle className="zch-stift" cx={r2(gelenke[brett.zeiger][0])} cy={r2(-gelenke[brett.zeiger][1])} r=".5" />
        {!dreh && gelenke.slice(0, -1).map(([x], i) => <text key={i} x={r2(x + ZEIGER_LAENGE[i] / 2)} y="-1">{"ABC"[i]}</text>)}</g>}
    </svg>
  );
}

export default function ZeichnerAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<ZeichnerBrett>) {
  const spielt = !!onStand, t = useAblauf(), { geprueft } = useLage(), { plaetze } = stand, z = brett.zeiger, [gewaehlt, setGewaehlt] = useState<number | null>(null), frei = plaetze.indexOf(null), offen = !spielt ? -1 : gewaehlt ?? frei;
  // vorletzter geprüfter Versuch: steht klein neben dem neuen Bild
  const letzte = useRef<ZeichnerStand | null>(null), [vorige, setVorige] = useState<ZeichnerStand | null>(null);
  useEffect(() => { if (geprueft?.art !== "zeichner" || JSON.stringify(geprueft) === JSON.stringify(letzte.current)) return; setVorige(letzte.current); letzte.current = geprueft; }, [geprueft]);
  useEffect(() => { if (!spielt) setGewaehlt(null); }, [spielt]);
  const setze = (neu: (number | null)[]) => onStand?.({ art: "zeichner", plaetze: neu });
  const lege = (k: number, i: number) => { const von = plaetze.indexOf(k); setze(plaetze.map((q, j) => (j === i ? k : j === von ? plaetze[i] : q))); setGewaehlt(null); };
  const ziehen = useZiehen(spielt, ({ stueck, fach }) => { if (fach !== null) lege(stueck, fach); else if (plaetze.includes(stueck)) setze(plaetze.map((q) => (q === stueck ? null : q))); });
  useTasten(spielt, (taste) => { if (taste !== "Backspace" && taste !== "Delete") return false; const i = Math.max(...plaetze.map((q, j) => (q === null ? -1 : j))); if (i < 0) return false; setze(plaetze.map((q, j) => (j === i ? null : q))); return true; });
  const maschinen = brett.ziel.map((_, m) => m), klein = t === null || t < 1 ? (geprueft?.art === "zeichner" && t !== null ? geprueft : t === null ? null : vorige) : vorige, kleinDreh = brett.ziel.length === 1 && klein ? drehzahlen(brett, klein, 0) : null, kleinBild = useMemo(() => (kleinDreh ? figur(kleinDreh) : null), [kleinDreh?.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const altStand = t === null && geprueft?.art === "zeichner" ? geprueft : null, laenge = ZEIGER_LAENGE.slice(0, z).reduce((x, y) => x + y, 0) + 0.7;
  return (
    <div className={"knb knb-zeichner" + (maschinen.length > 1 ? " zwei" : "")}>
      <div className="zch-bilder">
        {maschinen.map((m) => <figure key={m} className="zch-maschine">{maschinen.length > 1 && <figcaption>{["erstes", "zweites"][m]} Bild: {brett.ziel[m]} Flügel</figcaption>}<div><Bild brett={brett} dreh={drehzahlen(brett, stand, m)} alt={altStand && drehzahlen(brett, altStand, m)} t={t} /></div></figure>)}
        {maschinen.length === 1 && <figure className={"zch-vorher" + (kleinBild ? "" : " leer")}>{kleinBild && <><figcaption>vorher</figcaption><svg viewBox={`${-laenge} ${-laenge} ${2 * laenge} ${2 * laenge}`} role="img" aria-label={`voriges Bild mit ${wort(kleinBild.n, brett)}`}><circle className="zch-papier" r={laenge - 0.1} /><path className="zch-linie alt" d={pfad(kleinBild.punkte, 0, N)} /></svg><span>{kleinDreh!.map(mitMinus).join(", ")}</span><span>{kleinBild.n === 1 ? "ungleich" : wort(kleinBild.n, brett)}</span></>}</figure>}
      </div>
      <div className="zch-plaetze">
        {maschinen.map((m) => <div key={m} className="zch-reihe">{plaetze.slice(m * z, (m + 1) * z).map((k, j) => {
          const i = m * z + j, name = `Zeiger ${"ABC"[j]}${maschinen.length > 1 ? ` der ${["ersten", "zweiten"][m]} Maschine` : ""}: ${k === null ? "leer" : brett.karten[k]}`, art = `zch-platz z${j}${k === null ? " leer" : ""}${i === offen ? " offen" : ""}${ziehen.zug?.fach === i ? " ueber" : ""}`;
          return <span key={i} className="zch-feld" data-fach={i}><i>{"ABC"[j]}</i>{spielt ? k === null ? <button type="button" className={art} data-keep-enter aria-label={name} aria-pressed={i === offen} onClick={() => setGewaehlt(i)} /> : <button type="button" className={art} data-keep-enter aria-label={`${name}, herausnehmen`} {...ziehen.greife(k)} style={ziehen.stil(k)} onClick={ziehen.klick(() => { setze(plaetze.map((q, l) => (l === i ? null : q))); setGewaehlt(i); })}>{mitMinus(brett.karten[k])}</button> : <span className={art} role="img" aria-label={name}>{k !== null && mitMinus(brett.karten[k])}</span>}</span>;
        })}</div>)}
      </div>
      {(imSpiel || spielt || plaetze.every((k) => k === null)) && (
        <div className={"zch-vorrat" + (spielt || !imSpiel ? "" : " aus")} style={{ "--je": brett.karten.length > 8 ? 5 : 4 } as React.CSSProperties} role="group" aria-label="Karten">
          {brett.karten.map((zahl, k) => <span key={k} className="zch-fach">{!plaetze.includes(k) && <button type="button" className="knb-karte zch-karte" data-keep-enter disabled={!spielt} {...ziehen.greife(k)} style={ziehen.stil(k)} onClick={ziehen.klick(() => { if (offen >= 0) lege(k, offen); })}>{mitMinus(zahl)}</button>}</span>)}
        </div>
      )}
    </div>
  );
}
