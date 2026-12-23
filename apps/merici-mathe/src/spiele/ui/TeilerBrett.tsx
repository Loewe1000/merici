// Brett für die Teilerjagd: Zahlentafel 1 bis N. Zahl antippen (wird markiert), dann „Nehmen“. Wer eine Zahl nimmt, bekommt
// sie als Punkte; der Gegner bekommt die Teiler, die noch auf der Tafel liegen. Darunter die Züge als Rechnungen.
import { useEffect, useState } from "react";
import type { Partie } from "@schule/kern/src/ui/spiele/partie";
import { liegendeTeiler, teilerRechnung, type TeilerStand, type TeilerZug } from "../teilerjagd";
import { Knopfleiste } from "./runden";
import "./teilerjagd.css";

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function TeilerBrett({ partie }: { partie: Partie<TeilerStand, TeilerZug> }) {
  const { stand, sitz, amZug, sieger, gegner } = partie;
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);
  const [meldung, setMeldung] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
  const ichDran = amZug === sitz && !sendet;
  const andererSitz = sitz === 0 ? 1 : 0;
  const letzter = stand.verlauf[stand.verlauf.length - 1];
  const frisch = new Set<number>(letzter ? [letzter.nimm, ...letzter.teiler] : []);
  const wer = (s: number) => (s === sitz ? "Du" : gross(gegner));

  // die App hat die gewählte Zahl in ihrem Zug weggenommen: Auswahl löschen
  useEffect(() => { if (gewaehlt !== null && stand.besitz[gewaehlt] !== null) setGewaehlt(null); }, [stand, gewaehlt]);

  const antippen = (n: number) => {
    if (sieger !== null) return;
    if (stand.besitz[n] !== null) { setMeldung(`Die ${n} ist schon weg. Wähle eine Zahl, die noch auf der Tafel liegt.`); return; }
    if (liegendeTeiler(stand, n).length === 0) { setGewaehlt(null); setMeldung(n === 1 ? "Die 1 hat keinen Teiler außer sich selbst. Wähle eine Zahl, zu der noch ein Teiler liegt." : `Zur ${n} liegt kein Teiler mehr auf der Tafel. Wähle eine Zahl, zu der noch ein Teiler liegt.`); return; }
    setMeldung(null);
    setGewaehlt(gewaehlt === n ? null : n);
  };
  const nehmen = async () => {
    if (gewaehlt === null || !ichDran) return;
    setSendet(true);
    const fehler = await partie.zug({ nimm: gewaehlt });
    setSendet(false);
    setMeldung(fehler);
    if (!fehler) setGewaehlt(null);
  };

  const gleichstand = stand.punkte[0] === stand.punkte[1] ? " Bei Gleichstand gewinnt, wer nicht angefangen hat." : "";
  const status: { art: string; text: string } = sieger !== null
    ? (sieger === sitz ? { art: "gut", text: `Gewonnen! ${stand.punkte[sitz]} zu ${stand.punkte[andererSitz]} Punkten.${gleichstand}` } : { art: "info", text: `${gross(gegner)} hat gewonnen, ${stand.punkte[andererSitz]} zu ${stand.punkte[sitz]} Punkten.${gleichstand}` })
    : meldung ? { art: "falsch", text: meldung }
      : amZug === sitz ? { art: "dran", text: gewaehlt === null ? "Du bist dran. Wähle eine Zahl." : `Du nimmst die ${gewaehlt}. Dein Gegner bekommt ihre Teiler.` }
        : { art: "info", text: `${gross(gegner)} ist dran …` };

  return (
    <div className="tj">
      <p className={"spiel-status " + status.art} role="status" aria-live="polite">{status.text}</p>
      <div className="tj-punkte">
        <div className="ich"><span>Du</span><strong>{stand.punkte[sitz]}</strong></div>
        <div className="andere"><span>{gross(gegner)}</span><strong>{stand.punkte[andererSitz]}</strong></div>
      </div>
      <ol className="tj-tafel" aria-label={`Zahlen von 1 bis ${stand.max}`}>
        {Array.from({ length: stand.max }, (_, i) => i + 1).map((n) => {
          const b = stand.besitz[n];
          const klassen = [b === null ? "" : "weg", b === sitz ? "ich" : b === null ? "" : "andere", gewaehlt === n ? "gewaehlt" : "", frisch.has(n) ? "frisch" : ""].filter(Boolean).join(" ");
          const beschr = b === null ? `${n}, liegt auf der Tafel` : `${n}, ${b === sitz ? "gehört dir" : `gehört ${gegner}`}`;
          return <li key={n}><button type="button" className={klassen} aria-label={beschr} aria-pressed={gewaehlt === n} onClick={() => antippen(n)}>{n}</button></li>;
        })}
      </ol>
      {sieger === null && (
        <Knopfleiste>
          <button type="button" className="button primary" disabled={gewaehlt === null || !ichDran} onClick={() => void nehmen()}>
            {gewaehlt === null ? "Nehmen" : `Die ${gewaehlt} nehmen`}
          </button>
        </Knopfleiste>
      )}
      {stand.verlauf.length > 0 && (
        <ol className="tj-verlauf" aria-label="Bisherige Züge, der neueste oben">
          {stand.rest && (
            <li>
              Kein Zug geht mehr. Diese Zahlen zählen für niemanden.
              <span>{stand.rest.join(", ")}</span>
            </li>
          )}
          {[...stand.verlauf].reverse().map((z, i) => (
            <li key={stand.verlauf.length - i} className={z.sitz === sitz ? "ich" : "andere"}>
              <b>{wer(z.sitz)}</b> {z.sitz === sitz ? "nimmst" : "nimmt"} die {z.nimm}
              <span>{z.sitz === sitz ? gross(gegner) : "Du"} {z.sitz === sitz ? "bekommt" : "bekommst"} {teilerRechnung(z.teiler)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
