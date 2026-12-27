// Wurzelturm: Karten in geschachtelte Wurzeln legen (ziehen oder antippen, Karte auf Karte tauscht). Nach „Prüfen“ fällt der Turm von innen
// zusammen: Unter jeder Wurzel erscheint ihr Wert und wandert zur nächsten. An der ersten Wurzel ohne ganze Zahl bleibt er stehen.
// 1 Einheit = eine Karte. Jede Stufe ist 2 breit: Wurzelzeichen, Karte, Rechenzeichen.
import { useEffect, useState, type CSSProperties } from "react";
import { X } from "lucide-react";
import { falle, turmZahlen, type Wurzel, type WurzelturmBrett, type WurzelturmStand } from "../../content/knobel/art-wurzelturm";
import { Term } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten, useZiehen } from "./useZiehen";
import "./wurzelturm.css";

const ZEICHEN = 0.55, STRICH = 0.2, KARTE = 1.08;
const hoch = (n: number) => n * STRICH + KARTE + 0.2;
/** Maße: Breite eines Turms, Höhe mit der Zeile darunter, Karten je Reihe im Vorrat */
const turmBreite = (n: number) => n * 2 - 0.05, turmHoehe = (n: number) => hoch(n) + 0.72;
const jeReihe = (b: WurzelturmBrett) => (b.karten.length > 6 ? Math.ceil(b.karten.length / 2) : b.karten.length);
const turmMasse = (b: WurzelturmBrett): { breite: number; hoehe: number } => {
  const n = b.zeichen.length + 1;
  return { breite: Math.max(turmBreite(n), jeReihe(b) * 1.12), hoehe: b.tuerme * turmHoehe(n) + (b.tuerme - 1) * 0.22 + 0.24 + Math.ceil(b.karten.length / jeReihe(b)) * 1.18 };
};

export default function WurzelturmAnsicht({ brett, stand, onStand }: BrettProps<WurzelturmBrett>) {
  const spielt = !!onStand, t = useAblauf(), n = brett.zeichen.length + 1, m = turmMasse(brett), [wahl, setWahl] = useState<number | null>(null);
  const { plaetze } = stand, leer = plaetze.every((k) => k === null);
  useEffect(() => { if (leer) setWahl(null); }, [leer]);
  /** dorthin legt Antippen: der gewählte Platz, sonst der innerste freie des ersten Turms mit Lücke */
  const naechster = (p: readonly (number | null)[]) => { for (let turm = 0; turm < brett.tuerme; turm++) for (let i = n - 1; i >= 0; i--) if (p[turm * n + i] === null) return turm * n + i; return null; };
  const ziel = wahl !== null && plaetze[wahl] === null ? wahl : naechster(plaetze);
  const setze = (neu: (number | null)[]) => onStand?.({ art: "wurzelturm", plaetze: neu } satisfies WurzelturmStand);
  const lege = (karte: number, platz: number) => { const alt = plaetze.indexOf(karte); if (alt !== platz) setze(plaetze.map((k, i) => (i === platz ? karte : i === alt ? plaetze[platz] : k))); };
  const nimm = (karte: number) => { setWahl(plaetze.indexOf(karte)); setze(plaetze.map((k) => (k === karte ? null : k))); };
  const { zug, greife, klick, stil } = useZiehen(spielt, ({ stueck, fach }) => { if (fach !== null) { lege(stueck, fach); setWahl(null); } else if (plaetze.includes(stueck)) nimm(stueck); });
  const antippen = (karte: number) => { if (ziel !== null) { lege(karte, ziel); setWahl(null); } };
  useTasten(spielt, (taste) => {
    if (/^[1-9]$/.test(taste)) { const k = brett.karten.map((_, i) => i).filter((i) => !plaetze.includes(i))[Number(taste) - 1]; if (k !== undefined) antippen(k); return true; }
    if ((taste === "ArrowLeft" || taste === "ArrowRight") && ziel !== null) {
      for (let i = 1; i < plaetze.length; i++) { const p = (ziel + (taste === "ArrowLeft" ? -i : i) + plaetze.length) % plaetze.length; if (plaetze[p] === null) { setWahl(p); break; } }
      return true;
    }
    if (taste === "Backspace" || taste === "Delete") { const k = plaetze.find((q) => q !== null); if (k !== undefined && k !== null) nimm(k); return true; }
    return false;
  });
  const karteHtml = (k: number, klasse: string, tun: () => void, name: string) => (spielt
    ? <button type="button" className={"knb-karte wt-karte " + klasse} data-keep-enter aria-label={name} style={stil(k)} onClick={klick(tun)} {...greife(k)}>{brett.karten[k]}</button>
    : <span className={"knb-karte wt-karte " + klasse} role="img" aria-label={name}>{brett.karten[k]}</span>);
  return (
    <div className="knb knb-wurzelturm" style={{ ...masse(m.breite, m.hoehe) }}>
      {Array.from({ length: brett.tuerme }, (_, nr) => {
        const zahlen = turmZahlen(brett, stand, nr), wurzeln = t !== null || brett.laufend ? falle(brett.zeichen, zahlen) : [];
        const ort = brett.tuerme === 2 ? (nr ? "unterer Turm, " : "oberer Turm, ") : "";
        return (
          <div key={nr} className="wt-turm" role="group" aria-label={brett.tuerme === 2 ? (nr ? "Unterer Turm" : "Oberer Turm") : "Turm"} style={{ width: `calc(var(--u) * ${turmBreite(n)})`, height: `calc(var(--u) * ${turmHoehe(n)})` }}>
            <Geruest n={n} hell={t !== null && t < 1 ? wurzeln[Math.min(wurzeln.length - 1, schritt(wurzeln.length, t).nr)]?.platz ?? -1 : -1} />
            {zahlen.map((_, i) => {
              const p = nr * n + i, k = plaetze[p], name = `${ort}Platz ${i + 1} von außen`;
              return (
                <span key={i}>
                  <span className={"wt-platz" + (k === null ? " leer" : "") + (zug?.fach === p ? " ziel" : "") + (spielt && ziel === p ? " gewaehlt" : "")} data-fach={p} style={{ left: `calc(var(--u) * ${i * 2 + ZEICHEN})`, top: `calc(var(--u) * ${n * STRICH + 0.06})` }}>
                    {k !== null ? karteHtml(k, "", () => nimm(k), `${brett.karten[k]}, ${name}, zurücknehmen`) : spielt && <button type="button" className="wt-lueck" data-keep-enter aria-label={`${name} wählen`} aria-pressed={ziel === p} onClick={() => setWahl(p)} />}
                  </span>
                  {i < n - 1 && <span className="wt-zeichen" style={{ left: `calc(var(--u) * ${i * 2 + ZEICHEN + 1})`, top: `calc(var(--u) * ${n * STRICH + 0.06})` }} aria-hidden="true">{brett.zeichen[i]}</span>}
                </span>
              );
            })}
            <Werte wurzeln={wurzeln} n={n} t={t} />
          </div>
        );
      })}
      <div className="wt-vorrat" role="group" aria-label="Karten" style={{ gridTemplateColumns: `repeat(${jeReihe(brett)}, calc(var(--u) * 1.12))` }}>
        {brett.karten.map((zahl, k) => <span key={k} className="wt-fach">{!plaetze.includes(k) && karteHtml(k, "", () => antippen(k), String(zahl))}</span>)}
      </div>
    </div>
  );
}

/** wievielte Wurzel ist gerade dran, wie weit ist sie (0 bis 1)? */
function schritt(anzahl: number, t: number): { nr: number; x: number } { const w = t * (anzahl + 0.25), nr = Math.min(anzahl - 1, Math.floor(w)); return { nr, x: Math.min(1, w - nr) }; }

/** ineinander liegende Wurzelzeichen; hell = Stufe, die gerade ausgerechnet wird */
function Geruest({ n, hell }: { n: number; hell: number }) {
  const b = turmBreite(n), h = hoch(n), unten = h - 0.04;
  return (
    <svg className="wt-geruest" viewBox={`0 0 ${b} ${h}`} style={{ height: `calc(var(--u) * ${h})` }} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => { const x = i * 2, y = 0.05 + i * STRICH; return <path key={i} className={i === hell ? "hell" : undefined} d={`M${x + 0.05} ${unten - 0.55}L${x + 0.14} ${unten - 0.62}L${x + 0.28} ${unten}L${x + 0.47} ${y}H${b - 0.04 - i * 0.07}`} />; })}
    </svg>
  );
}

/** unter jeder Wurzel ihr Wert: √49 = 7 bzw. √23 mit Kreuz; der Wert wandert nach links zur nächsten Wurzel */
function Werte({ wurzeln, n, t }: { wurzeln: Wurzel[]; n: number; t: number | null }) {
  const laeuft = t !== null && t < 1, { nr, x } = laeuft ? schritt(wurzeln.length, t) : { nr: wurzeln.length, x: 1 }, oben = hoch(n) + 0.06;
  const links = (platz: number) => platz * 2 + 0.05, vor = laeuft && nr > 0 ? wurzeln[nr - 1] : null, weg = teil(x, 0, 0.4);
  return (
    <>
      {wurzeln.slice(0, nr + 1).map((w, i) => {
        const jetzt = laeuft && i === nr, auf = jetzt ? teil(x, i ? 0.35 : 0, i ? 0.6 : 0.3) : 1, fertig = !jetzt || x > 0.62, fest = w.wert === null;
        return (
          <span key={i} className={"wt-wert" + (fertig && fest ? " steht" : "") + (t === 1 && w.platz === 0 && !fest ? " ganz" : "")} style={{ left: `calc(var(--u) * ${links(w.platz)})`, top: `calc(var(--u) * ${oben})`, opacity: auf, transform: `scale(${0.8 + auf * 0.2})` } as CSSProperties}>
            <Term text={fertig && !fest ? `√${w.unter} = ${w.wert}` : `√${w.unter}`} />{fertig && fest && <X className="wt-kreuz" strokeWidth={3.2} aria-label="keine ganze Zahl" />}
          </span>
        );
      })}
      {vor && weg < 1 && <span className="wt-kugel" style={{ left: `calc(var(--u) * ${links(vor.platz) + 1.35 - weg * 1.5})`, top: `calc(var(--u) * ${oben - Math.sin(weg * Math.PI) * 0.5})` }} aria-hidden="true">{vor.wert}</span>}
    </>
  );
}
