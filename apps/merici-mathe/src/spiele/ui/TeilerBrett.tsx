// Brett für die Teilerjagd als Schatzhöhle: Die Zahlen 1 bis N liegen als Goldmünzen auf dem Höhlenboden. Zahl antippen,
// dann „Nehmen“: Die Münze fliegt in deine Truhe, ihre freien Teiler fliegen zum Gegner (die App ist ein Drache).
// Drei Lupen je Partie zeigen vorher, was der Gegner bekäme. Sonst rechnet das Kind selbst.
import { useEffect, useRef, useState } from "react";
import type { Partie } from "@schule/kern/src/ui/spiele/partie";
import { useGefuehl } from "@schule/kern/src/ui/spiele/gefuehl/kontext";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { liegendeTeiler, teilerRechnung, type TeilerStand, type TeilerZug } from "../teilerjagd";
import { flieg, gross } from "./zug-buehne";
import "./teilerjagd.css";

const LUPEN = 3;

export function TeilerBrett({ partie }: { partie: Partie<TeilerStand, TeilerZug> }) {
  const { stand, sitz, amZug, sieger, gegner } = partie;
  const { melde } = useGefuehl();
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);
  const [meldung, setMeldung] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
  const [lupen, setLupen] = useState(LUPEN);
  const [lupe, setLupe] = useState<number | null>(null);
  const tafel = useRef<HTMLOListElement>(null);
  const truheIch = useRef<HTMLDivElement>(null);
  const truheAndere = useRef<HTMLDivElement>(null);
  const zuege = useRef(stand.verlauf.length);
  const ichDran = amZug === sitz && !sendet;
  const andererSitz = sitz === 0 ? 1 : 0;
  const letzter = stand.verlauf[stand.verlauf.length - 1];
  const frisch = new Set<number>(letzter ? [letzter.nimm, ...letzter.teiler] : []);
  const wer = (s: number) => (s === sitz ? "Du" : gross(gegner));
  const drache = gegner === "die App";
  const schau = lupe !== null && lupe === gewaehlt ? new Set(liegendeTeiler(stand, lupe)) : new Set<number>();

  // die App hat die gewählte Zahl in ihrem Zug weggenommen: Auswahl löschen
  useEffect(() => { if (gewaehlt !== null && stand.besitz[gewaehlt] !== null) setGewaehlt(null); }, [stand, gewaehlt]);

  // Münzen fliegen: die genommene zum Nehmenden, die Teiler zum anderen
  useEffect(() => {
    if (stand.verlauf.length <= zuege.current) { zuege.current = stand.verlauf.length; return; }
    zuege.current = stand.verlauf.length;
    const z = stand.verlauf[stand.verlauf.length - 1];
    const muenze = (n: number) => tafel.current?.querySelector(`[data-n="${n}"]`) ?? null;
    const ziel = z.sitz === sitz ? truheIch.current : truheAndere.current;
    const gegenziel = z.sitz === sitz ? truheAndere.current : truheIch.current;
    flieg(muenze(z.nimm), ziel, String(z.nimm), "gold");
    z.teiler.forEach((t, i) => flieg(muenze(t), gegenziel, String(t), "gold", 250 + i * 140));
    klang("plopp");
  }, [stand.verlauf.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const antippen = (n: number) => {
    if (sieger !== null) return;
    if (stand.besitz[n] !== null) { setMeldung(`Die ${n} ist schon weg. Wähle eine Zahl, die noch auf der Tafel liegt.`); return; }
    if (liegendeTeiler(stand, n).length === 0) {
      setGewaehlt(null); melde("daneben");
      setMeldung(n === 1 ? "Die 1 hat keinen Teiler außer sich selbst. Wähle eine Zahl, zu der noch ein Teiler liegt." : `Zur ${n} liegt kein Teiler mehr auf der Tafel. Wähle eine Zahl, zu der noch ein Teiler liegt.`);
      return;
    }
    setMeldung(null);
    klang("plopp");
    setGewaehlt(gewaehlt === n ? null : n);
  };
  const nehmen = async () => {
    if (gewaehlt === null || !ichDran) return;
    const n = gewaehlt;
    const t = liegendeTeiler(stand, n).reduce((a, b) => a + b, 0);
    setSendet(true);
    const fehler = await partie.zug({ nimm: n });
    setSendet(false);
    setMeldung(fehler);
    if (!fehler) { setGewaehlt(null); setLupe(null); melde(n > t ? "teil" : "runde"); }
  };
  const nimmLupe = () => { if (gewaehlt !== null && lupen > 0 && lupe !== gewaehlt) { setLupe(gewaehlt); setLupen(lupen - 1); } };

  const gleichstand = stand.punkte[0] === stand.punkte[1] ? " Bei Gleichstand gewinnt, wer nicht angefangen hat." : "";
  const status: { art: string; text: string } = sieger !== null
    ? (sieger === sitz ? { art: "gut", text: `Gewonnen! ${stand.punkte[sitz]} zu ${stand.punkte[andererSitz]} Punkten.${gleichstand}` } : { art: "info", text: `${gross(gegner)} hat gewonnen, ${stand.punkte[andererSitz]} zu ${stand.punkte[sitz]} Punkten.${gleichstand}` })
    : meldung ? { art: "falsch", text: meldung }
      : amZug === sitz ? { art: "dran", text: gewaehlt === null ? "Du bist dran. Wähle eine Münze." : `Du nimmst die ${gewaehlt}. Dein Gegner bekommt ihre Teiler.` }
        : { art: "info", text: `${gross(gegner)} ist dran …` };

  const summe = stand.punkte[0] + stand.punkte[1];
  const anteil = summe === 0 ? 50 : (stand.punkte[sitz] / summe) * 100;
  const zeige = [...stand.verlauf].reverse();

  return (
    <div className="tj">
      <p className={"spiel-status " + status.art} role="status" aria-live="polite">{status.text}</p>
      <div className="tj-hoehle">
        <div className="tj-boden">
          <ol className={"tj-tafel n" + stand.max} ref={tafel} aria-label={`Zahlen von 1 bis ${stand.max}`}>
            {Array.from({ length: stand.max }, (_, i) => i + 1).map((n) => {
              const b = stand.besitz[n];
              const klassen = [b === null ? "" : "weg", b === sitz ? "ich" : b === null ? "" : "andere", gewaehlt === n ? "gewaehlt" : "", frisch.has(n) ? "frisch" : "", schau.has(n) ? "schau" : ""].filter(Boolean).join(" ");
              const beschr = b === null ? `${n}, liegt auf der Tafel` : `${n}, ${b === sitz ? "gehört dir" : `gehört ${gegner}`}`;
              return <li key={n}><button type="button" data-n={n} className={klassen} aria-label={beschr} aria-pressed={gewaehlt === n} onClick={() => antippen(n)}><span>{n}</span></button></li>;
            })}
          </ol>
        </div>
        <div className="tj-seite">
          <div className="tj-schaetze">
            <div className="tj-hort ich" ref={truheIch}><Truhe offen={sieger === sitz} /><span>Du</span><strong key={stand.punkte[sitz]}>{stand.punkte[sitz]}</strong></div>
            <div className="tj-hort andere" ref={truheAndere}>{drache ? <Drache froh={letzter?.sitz === sitz || sieger === andererSitz} /> : <Truhe offen={sieger === andererSitz} />}<span>{gross(gegner)}</span><strong key={stand.punkte[andererSitz]}>{stand.punkte[andererSitz]}</strong></div>
          </div>
          <div className="tj-tau" role="img" aria-label={`Du ${stand.punkte[sitz]}, ${gegner} ${stand.punkte[andererSitz]} Punkte`}><i style={{ width: `${anteil}%` }} /></div>
          {sieger === null && (
            <div className="tj-knoepfe">
              <button type="button" className="button tj-lupe" disabled={gewaehlt === null || lupen === 0 || lupe === gewaehlt || !ichDran} onClick={nimmLupe}>Lupe ({lupen})</button>
              <button type="button" className="button primary" disabled={gewaehlt === null || !ichDran} onClick={() => void nehmen()}>{gewaehlt === null ? "Nehmen" : `Die ${gewaehlt} nehmen`}</button>
            </div>
          )}
          {lupe !== null && lupe === gewaehlt && (
            <p className="tj-blick">{gross(gegner)} bekäme {teilerRechnung(liegendeTeiler(stand, lupe))}. Du bekommst {lupe}.</p>
          )}
          {zeige.length > 0 && (
            <ol className="tj-verlauf" aria-label="Die letzten Züge, der neueste oben">
              {stand.rest && <li>Kein Zug geht mehr. Diese Zahlen zählen für niemanden.<span>{stand.rest.join(", ")}</span></li>}
              {zeige.slice(0, 2).map((z, i) => <Zug key={zeige.length - i} z={z} wer={wer} sitz={sitz} gegner={gegner} />)}
              {zeige.length > 2 && (
                <li className="mehr">
                  <details><summary>Alle Züge</summary><ol className="tj-verlauf">{zeige.slice(2).map((z, i) => <Zug key={zeige.length - 2 - i} z={z} wer={wer} sitz={sitz} gegner={gegner} />)}</ol></details>
                </li>
              )}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}

function Zug({ z, wer, sitz, gegner }: { z: TeilerStand["verlauf"][number]; wer: (s: number) => string; sitz: number; gegner: string }) {
  return (
    <li className={z.sitz === sitz ? "ich" : "andere"}>
      <b>{wer(z.sitz)}</b> {z.sitz === sitz ? "nimmst" : "nimmt"} die {z.nimm}
      <span>{z.sitz === sitz ? gross(gegner) : "Du"} {z.sitz === sitz ? "bekommt" : "bekommst"} {teilerRechnung(z.teiler)}</span>
    </li>
  );
}

function Truhe({ offen }: { offen: boolean }) {
  return (
    <svg viewBox="0 0 80 64" className={"tj-truhe" + (offen ? " offen" : "")} aria-hidden="true">
      <g className="gold"><circle cx="24" cy="30" r="8" /><circle cx="40" cy="26" r="9" /><circle cx="56" cy="30" r="8" /></g>
      <rect x="10" y="32" width="60" height="28" rx="4" className="holz" />
      <path d="M10 33 q0 -20 30 -20 t30 20z" className="deckel" />
      <path d="M22 32 v28 M58 32 v28" className="band" />
      <rect x="34" y="30" width="12" height="13" rx="2" className="schloss" />
    </svg>
  );
}

function Drache({ froh }: { froh: boolean }) {
  return (
    <svg viewBox="0 0 80 64" className={"tj-drache" + (froh ? " froh" : "")} aria-hidden="true">
      <path d="M8 58 q-6 -22 12 -26 q-10 -12 -6 -22 q10 2 14 12 q14 -8 30 0 q4 -10 14 -12 q4 10 -6 22 q14 8 8 26z" className="koerper" />
      <path d="M22 54 q18 8 38 0 l-4 8 h-30z" className="bauch" />
      <circle cx="30" cy="33" r="6" className="auge" /><circle cx="52" cy="33" r="6" className="auge" />
      <circle cx="31" cy="34" r="2.8" className="pupille" /><circle cx="51" cy="34" r="2.8" className="pupille" />
      <path d={froh ? "M28 46 q13 14 26 0z" : "M30 48 q11 4 22 0"} className="maul" />
      {froh && <path d="M33 47 l3 5 3 -4 3 4 3 -4 3 4 3 -5" className="zahn" />}
    </svg>
  );
}
