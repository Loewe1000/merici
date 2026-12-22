// Brett für „Wer sagt 20?“: Zahlenreihe von 1 bis zum Ziel, darunter große Knöpfe „+1, +2, +3“. Die Züge stehen als
// Rechnungen („8 + 3 = 11“) darunter. Nach dem Spiel erscheint die Entdeckung: Welchen Rest lassen die Gewinnzahlen?
import { useState } from "react";
import type { Partie } from "@schule/kern/src/ui/spiele/partie";
import { gewinnZahlen, zaehlModul, zugRechnung, type ZaehlStand, type ZaehlZug } from "../zaehlspiel";
import "./zaehlspiel.css";

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function ZaehlBrett({ partie }: { partie: Partie<ZaehlStand, ZaehlZug> }) {
  const { stand, sitz, amZug, sieger, gegner } = partie;
  const [meldung, setMeldung] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
  const ichDran = amZug === sitz && !sendet;
  const gesagt = new Map<number, "ich" | "andere">();
  for (const z of stand.verlauf) gesagt.set(z.nach, z.sitz === sitz ? "ich" : "andere");
  const gewinn = sieger !== null ? new Set(gewinnZahlen(stand.ziel, stand.schritte)) : new Set<number>();

  const ziehen = async (add: number) => {
    if (sieger !== null || sendet) return;
    if (amZug !== sitz) return;
    setSendet(true);
    const fehler = await partie.zug({ add });
    setSendet(false);
    setMeldung(fehler);
  };

  const status: { art: string; text: string } = sieger !== null
    ? (sieger === sitz ? { art: "gut", text: `Gewonnen! Du hast die ${stand.ziel} gesagt.` } : { art: "info", text: `${gross(gegner)} hat die ${stand.ziel} gesagt.` })
    : meldung ? { art: "falsch", text: meldung }
      : amZug === sitz ? { art: "dran", text: `Du bist dran. Welche Zahl sagst du?` }
        : { art: "info", text: `${gross(gegner)} ist dran …` };

  return (
    <div className="zs">
      <p className={"spiel-status " + status.art} role="status" aria-live="polite">{status.text}</p>
      <div className="zs-zahl">
        <strong aria-label={`Zuletzt gesagt: ${stand.zahl}`}>{stand.zahl}</strong>
        <span>Ziel: {stand.ziel}</span>
      </div>
      <ol className="zs-reihe" aria-label={`Zahlen von 1 bis ${stand.ziel}`}>
        {Array.from({ length: stand.ziel }, (_, i) => i + 1).map((v) => {
          const wer = gesagt.get(v);
          const klassen = [
            wer ?? "",
            v === stand.ziel ? "ziel" : "",
            v === stand.zahl ? "jetzt" : "",
            ichDran && v > stand.zahl && stand.schritte.includes(v - stand.zahl) ? "naechste" : "",
            gewinn.has(v) ? "gewinn" : "",
          ].filter(Boolean).join(" ");
          return (
            <li key={v}>
              <button type="button" className={klassen} onClick={() => void ziehen(v - stand.zahl)} aria-label={`${v}${wer ? (wer === "ich" ? ", von dir gesagt" : `, von ${gegner} gesagt`) : ""}${gewinn.has(v) ? ", Gewinnzahl" : ""}`}>{v}</button>
            </li>
          );
        })}
      </ol>
      <div className="zs-knoepfe" role="group" aria-label="Wie viel zählst du dazu?">
        {stand.schritte.map((s) => (
          <button key={s} type="button" disabled={!ichDran} onClick={() => void ziehen(s)}>+ {s}</button>
        ))}
      </div>
      {stand.verlauf.length > 0 && (
        <ol className="spiel-verlauf">
          {stand.verlauf.map((z, i) => (
            <li key={i} className={z.sitz === sitz ? "ich" : "andere"}><span>{z.sitz === sitz ? "Du" : gross(gegner)}</span> {zugRechnung(z.von, z.nach)}</li>
          ))}
        </ol>
      )}
      {sieger !== null && <Entdeckung stand={stand} gegner={gegner} />}
    </div>
  );
}

/** Nach dem Spiel: Gewinnzahlen und Reste bei der Division, zwei kleine Fragen mit Rückmeldung */
function Entdeckung({ stand, gegner }: { stand: ZaehlStand; gegner: string }) {
  const m = zaehlModul(stand.schritte);
  const gewinn = gewinnZahlen(stand.ziel, stand.schritte).filter((g) => g > 0);
  const rest = stand.ziel % m;
  const g1 = gewinn[0];
  const [antwort1, setAntwort1] = useState<number | null>(null);
  const [antwort2, setAntwort2] = useState<number | null>(null);
  const reste = Array.from({ length: m }, (_, i) => i);
  const a = 2;
  const richtig2 = m - a;
  const antworten2 = stand.schritte;
  const ok1 = antwort1 === rest;
  const ok2 = antwort2 === richtig2;

  return (
    <section className="zs-entdeckung" aria-label="Das Geheimnis der Gewinnzahlen">
      <h3>Das Geheimnis der Gewinnzahlen</h3>
      <p>Wer eine markierte Zahl sagt und dann klug weiterzählt, gewinnt. Das sind {gewinn.slice(0, 6).join(", ")}{gewinn.length > 6 ? " …" : ""}.</p>
      <p>Welchen Rest lassen diese Zahlen bei der Division durch {m}?</p>
      <div className="zs-antworten" role="group" aria-label="Rest wählen">
        {reste.map((r) => (
          <button key={r} type="button" className={antwort1 === r ? (r === rest ? "richtig" : "falsch") : ""} onClick={() => setAntwort1(r)}>{r}</button>
        ))}
      </div>
      {antwort1 !== null && !ok1 && (
        <p className="spiel-antwort nein">Teile die {g1} durch {m}. Bleibt etwas übrig? Probiere auch die {gewinn[1] ?? g1 + m}.</p>
      )}
      {ok1 && (
        <>
          <ul className="zs-rechnungen">
            {gewinn.slice(0, 3).map((g) => <li key={g}>{g} : {m} = {Math.floor(g / m)} Rest {g % m}</li>)}
          </ul>
          <p>Du sagst {g1}. {gross(gegner)} zählt dann {a} dazu. Wie viel zählst du dazu, damit du wieder auf einer markierten Zahl landest?</p>
          <div className="zs-antworten" role="group" aria-label="Zahl wählen">
            {antworten2.map((s) => (
              <button key={s} type="button" className={antwort2 === s ? (s === richtig2 ? "richtig" : "falsch") : ""} onClick={() => setAntwort2(s)}>{s}</button>
            ))}
          </div>
          {antwort2 !== null && !ok2 && (
            <div className="spiel-antwort nein"><p>{g1} + {a} + {antwort2} = {g1 + a + antwort2}</p><p>Das ist keine markierte Zahl. Probiere eine andere.</p></div>
          )}
          {ok2 && (
            <div className="spiel-antwort ja">
              <p>{g1} + {a} + {richtig2} = {g1 + a + richtig2}</p>
              <p>Du und {gegner} zählen zusammen immer {m}. Darum landest du auf den markierten Zahlen und sagst am Ende die {stand.ziel}.</p>
              <p>{gewinnZahlen(stand.ziel, stand.schritte).includes(0) ? "Auch die 0 ist so eine Zahl. Wer anfängt, kann sie nicht vermeiden." : (g1 === 1 ? "Wer anfängt, sagt 1 und gewinnt mit klugem Zählen." : `Wer anfängt, zählt gleich bis ${g1} und gewinnt.`)}</p>
            </div>
          )}
        </>
      )}
    </section>
  );
}
