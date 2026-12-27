// Bruchmauer: Steine in Reihen legen. Im Vorrat sind alle gleich groß, erst in der Mauer nimmt ein Stein seine wahre Breite an.
// Antippen legt ans Ende der gewählten Reihe, Ziehen an jede Stelle. Nach „Prüfen“ reißt die Mauer an der Fuge, oder ein Ball prallt ab.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { gleicheFuge, kanten, reihenLaenge, schiefeReihe, steinLaenge, type WandBrett, type WandStand } from "../../content/knobel/art-wand";
import { alsZahl, EINS, vergleiche } from "../../content/knobel/bruch";
import { ausFach, draussen, fachVon, insFach } from "../../content/knobel/verteilen";
import { gesprochen, Term } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useTasten, useZiehen } from "./useZiehen";
import "./wand.css";

/** Platz rechts für überstehende Steine, als Teil einer Reihe */
const UEBER = 0.13;
const prozent = (x: number) => `${((x / (1 + UEBER)) * 100).toFixed(3)}%`;

export default function WandAnsicht({ brett, stand, onStand }: BrettProps<WandBrett>) {
  const spielt = !!onStand, n = brett.steine.length, mauer = useRef<HTMLDivElement>(null), t = useAblauf();
  const [wahl, setWahl] = useState(0), [marke, setMarke] = useState<{ reihe: number; stelle: number } | null>(null);
  useEffect(() => { if (stand.faecher.every((f) => !f.length)) setWahl(0); }, [stand]);
  const laenge = stand.faecher.map((r) => reihenLaenge(brett, r)), frei = (r: number, s: WandStand = stand) => s.faecher[r].length < brett.jeReihe && vergleiche(reihenLaenge(brett, s.faecher[r]), EINS) < 0;
  /** ein Stein darf überstehen, aber keiner ganz draußen liegen (sonst fände man ihn nicht wieder) */
  const erlaubt = (s: WandStand, r: number) => { const k = kanten(brett, s.faecher[r]); return k.length < 2 || vergleiche(k[k.length - 2], EINS) < 0; };
  const reihe = frei(wahl) ? wahl : [...stand.faecher.keys()].map((i) => (wahl + i) % brett.reihen).find((r) => frei(r)) ?? wahl;
  const setze = (neu: WandStand) => { if (neu !== stand) onStand?.(neu); };
  const lege = (stein: number) => { if (frei(reihe)) { setWahl(reihe); setze(insFach(stand, stein, reihe, brett.jeReihe)); } };
  const nimm = (stein: number) => { setWahl(fachVon(stand, stein)); setze(ausFach(stand, stein)); };
  /** Stelle in der Reihe: vor dem ersten Stein, dessen Mitte rechts vom Finger liegt */
  const stelleBei = (r: number, x: number, stein: number): number => {
    const kasten = mauer.current!.getBoundingClientRect(), bei = ((x - kasten.left) / kasten.width) * (1 + UEBER), rand = kanten(brett, stand.faecher[r]).map(alsZahl);
    const i = stand.faecher[r].findIndex((s, k) => s !== stein && rand[k] - alsZahl(steinLaenge(brett, s)) / 2 > bei);
    return i < 0 ? stand.faecher[r].length : i;
  };
  const { zug, greife, klick, stil } = useZiehen(spielt, ({ stueck, fach, x }) => {
    setMarke(null);
    if (fach === null) { setze(ausFach(stand, stueck)); return; }
    const neu = insFach(stand, stueck, fach, brett.jeReihe, stelleBei(fach, x, stueck));
    if (erlaubt(neu, fach)) { setWahl(fach); setze(neu); }
  });
  const fachJetzt = zug?.fach ?? null, xJetzt = zug ? zug.x + zug.dx : 0;
  useEffect(() => {
    if (!zug || fachJetzt === null) { setMarke(null); return; }
    const stelle = stelleBei(fachJetzt, xJetzt, zug.stueck);
    setMarke((m) => (m && m.reihe === fachJetzt && m.stelle === stelle ? m : { reihe: fachJetzt, stelle }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fachJetzt, xJetzt, zug?.stueck]);
  useTasten(spielt, (taste) => {
    if (taste === "ArrowUp" || taste === "ArrowDown") { setWahl((reihe + (taste === "ArrowUp" ? brett.reihen - 1 : 1)) % brett.reihen); return true; }
    const da = draussen(stand, n);
    if (/^[1-9]$/.test(taste)) { const k = da[Number(taste) - 1]; if (k !== undefined) lege(k); return true; }
    if ((taste === "Backspace" || taste === "Delete") && stand.faecher[wahl].length) { nimm(stand.faecher[wahl].at(-1)!); return true; }
    return false;
  });
  // was die Prüfung zeigt: Riss an der doppelten Fuge, Ball gegen eine Mauer, die hält
  const passt = t !== null && schiefeReihe(brett, stand) < 0, fuge = passt ? gleicheFuge(brett, stand) : null, haelt = passt && !fuge;
  const druck = haelt && t! < 1 ? Math.max(0, 1 - Math.abs(t! - 0.42) / 0.06) : 0;
  return (
    <div className="knb knb-wand" style={{ "--reihen": brett.reihen } as CSSProperties}>
      <div className="wa-mauer" ref={mauer}>
        <span className="wa-pfosten links" style={{ left: 0 }} aria-hidden="true" />
        {stand.faecher.map((liste, r) => {
          const rand = kanten(brett, liste), ueber = vergleiche(laenge[r], EINS) > 0, gewaehlt = spielt && r === reihe && draussen(stand, n).length > 0;
          return (
            <div key={r} className={"wa-reihe" + (gewaehlt ? " gewaehlt" : "") + (zug?.fach === r ? " ziel" : "") + (druck ? " druck" : "")} data-fach={r} role="group" aria-label={`Reihe ${r + 1}: ${liste.map((s) => gesprochen(brett.steine[s])).join(", ") || "leer"}`}>
              {spielt ? <button type="button" className="wa-grund" data-keep-enter aria-label={`Reihe ${r + 1} wählen`} aria-pressed={gewaehlt} style={{ width: prozent(1) }} onClick={() => setWahl(r)} /> : <span className="wa-grund" style={{ width: prozent(1) }} />}
              {liste.map((s, k) => {
                const rechts = alsZahl(rand[k]), breit = alsZahl(steinLaenge(brett, s)), ab = rechts - breit, ragt = ueber && k === liste.length - 1, sicht = Math.min(rechts, 1 + UEBER) - ab;
                const klasse = "wa-stein" + (ragt ? " ragt" : ""), lage = { left: prozent(ab), width: prozent(sicht), ...stil(s) }, name = `${gesprochen(brett.steine[s])}${ragt ? ", ragt über den Rand" : ""}`;
                return spielt
                  ? <button key={s} type="button" className={klasse} data-keep-enter style={lage} aria-label={`${name}, zurücknehmen`} onClick={klick(() => nimm(s))} {...greife(s)}><span className="wa-koerper"><Term text={brett.steine[s]} /></span></button>
                  : <span key={s} className={klasse} style={lage} role="img" aria-label={name}><span className="wa-koerper"><Term text={brett.steine[s]} /></span></span>;
              })}
              {marke?.reihe === r && zug && <span className="wa-marke" style={{ left: prozent(marke.stelle ? alsZahl(rand[marke.stelle - 1]) : 0) }} />}
            </div>
          );
        })}
        <span className="wa-pfosten" style={{ left: prozent(1) }} aria-hidden="true" />
        {fuge && <Riss von={fuge.oben} bis={fuge.unten} bei={alsZahl(fuge.bei)} reihen={brett.reihen} t={t!} />}
        {haelt && t! < 1 && <Ball t={t!} />}
      </div>
      <div className="wa-vorrat" role="group" aria-label="Steine" style={{ "--je": Math.ceil(n / 2), "--alle": n } as CSSProperties}>
        {brett.steine.map((text, s) => (
          <span key={s} className="wa-fach">
            {fachVon(stand, s) < 0 && (spielt
              ? <button type="button" className="wa-karte" data-keep-enter aria-label={gesprochen(text)} style={stil(s)} onClick={klick(() => lege(s))} {...greife(s)}><Term text={text} /></button>
              : <span className="wa-karte" role="img" aria-label={gesprochen(text)}><Term text={text} /></span>)}
          </span>
        ))}
      </div>
    </div>
  );
}

/** gezackter Riss von Fuge zu Fuge, er läuft von oben nach unten */
function Riss({ von, bis, bei, reihen, t }: { von: number; bis: number; bei: number; reihen: number; t: number }) {
  const x = (bei / (1 + UEBER)) * 1000, oben = (von / reihen) * 400 + 2, unten = ((bis + 1) / reihen) * 400 - 2, n = (bis - von + 1) * 6;
  const zacken = Array.from({ length: n + 1 }, (_, i) => `${(x + (i === 0 || i === n ? 0 : i % 2 ? 7 : -7)).toFixed(1)},${(oben + ((unten - oben) * i) / n).toFixed(1)}`).join(" L");
  return <svg className="wa-riss" viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true"><path className="hell" pathLength={1} d={`M${zacken}`} style={{ strokeDashoffset: 1 - teil(t, 0.1, 0.8) }} /><path pathLength={1} d={`M${zacken}`} style={{ strokeDashoffset: 1 - teil(t, 0.1, 0.8) }} /></svg>;
}
/** Ball: fliegt auf die Mauer zu (wird kleiner), prallt ab und fällt nach vorn */
function Ball({ t }: { t: number }) {
  const hin = Math.min(1, t / 0.42), weg = Math.max(0, (t - 0.42) / 0.58);
  const x = weg ? 44 + weg * 20 : 12 + hin * 32, y = weg ? 45 - Math.sin(Math.min(1, weg * 1.3) * Math.PI) * 26 + weg * weg * 105 : 120 - hin * 75 - Math.sin(hin * Math.PI) * 30, g = weg ? 0.62 + weg * 0.7 : 1.5 - hin * 0.88;
  return <span className="wa-ball" style={{ left: `${x}%`, top: `${y}%`, transform: `translate(-50%, -50%) scale(${g.toFixed(3)}) rotate(${Math.round(t * 420)}deg)`, opacity: 1 - teil(t, 0.9, 1) }}><svg viewBox="-20 -20 40 40" aria-hidden="true"><circle r="18" /><path d="M-18,0C-8,-7 8,-7 18,0M0,-18C-7,-8 -7,8 0,18" /></svg></span>;
}
