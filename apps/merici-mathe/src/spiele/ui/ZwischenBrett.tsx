// Brett für das „Zwischen-Duell“ (Kl. 10, Kap. 7): Zahlenstrahl von 0 bis 1 mit den genannten Brüchen, die aktuelle Lücke ist
// hervorgehoben. Darunter liegen alle möglichen Brüche als Kacheln (nach Nenner geordnet, nicht nach Größe): Das Kind muss
// selbst vergleichen, welche in die Lücke passen. Nach dem Spiel folgt die Entdeckung zur geraden und ungeraden Anzahl.
import { useState } from "react";
import type { Partie } from "@schule/kern/src/ui/spiele/partie";
import { gleich, text, type Bruch, type DuellStand, type DuellZug } from "../zwischenduell";
import "./zwischenduell.css";

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function B({ b }: { b: Bruch }) {
  return <span className="zd-bruch" aria-label={`${b.p} von ${b.q}`}><i>{b.p}</i><i>{b.q}</i></span>;
}

export function ZwischenBrett({ partie }: { partie: Partie<DuellStand, DuellZug> }) {
  const { stand, sitz, amZug, sieger, gegner } = partie;
  const [meldung, setMeldung] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
  const ichDran = amZug === sitz && !sendet;
  const besitz = (b: Bruch): "ich" | "andere" | null => {
    const z = stand.verlauf.find((v) => gleich(v.bruch, b));
    return z ? (z.sitz === sitz ? "ich" : "andere") : null;
  };

  const nennen = async (b: Bruch) => {
    if (sieger !== null || sendet) return;
    if (amZug !== sitz) return;
    setSendet(true);
    const fehler = await partie.zug({ p: b.p, q: b.q });
    setSendet(false);
    setMeldung(fehler);
  };

  const daneben = stand.meldung && !meldung ? stand.meldung : null;
  // der eigene Zug ist verfallen und der andere hat schon gezogen: das bleibt in der Statuszeile stehen
  const zuletzt = stand.verlauf[stand.verlauf.length - 1];
  const meinVerfallen = zuletzt?.verfallen && zuletzt.verfallen.sitz === sitz ? zuletzt.verfallen.bruch : null;
  const status: { art: string; text: string } = sieger !== null
    ? (sieger === sitz ? { art: "gut", text: `Gewonnen! ${gross(gegner)} findet keinen Bruch mehr in der Lücke.` } : { art: "info", text: `${gross(gegner)} hat gewonnen. Du findest keinen Bruch mehr in der Lücke.` })
    : meldung ? { art: "falsch", text: meldung }
      : daneben && daneben.sitz === sitz ? { art: "falsch", text: daneben.text }
        : amZug === sitz ? { art: "dran", text: `${meinVerfallen ? `Dein Zug ist verfallen, weil ${text(meinVerfallen)} nicht in der Lücke lag. ` : daneben ? `${gross(gegner)} hat daneben getippt. ` : "Du bist dran. "}Nenne einen neuen Bruch zwischen ${text(stand.lo)} und ${text(stand.hi)}.` }
          : { art: "info", text: `${gross(gegner)} ist dran …` };

  return (
    <div className="zd">
      <p className={"spiel-status " + status.art} role="status" aria-live="polite">{status.text}</p>
      <Strahl stand={stand} sitz={sitz} />
      <div className="zd-kacheln" role="group" aria-label="Brüche zur Auswahl">
        {stand.alle.map((b) => {
          const wer = besitz(b);
          return (
            <button key={text(b)} type="button" className={wer ?? ""} disabled={!ichDran || wer !== null}
              onClick={() => void nennen(b)} aria-label={`${b.p} von ${b.q}${wer ? (wer === "ich" ? ", von dir genannt" : `, von ${gegner} genannt`) : ""}`}>
              <B b={b} />
            </button>
          );
        })}
      </div>
      {stand.verlauf.length > 0 && (
        <ol className="spiel-verlauf">
          {stand.verlauf.flatMap((z, i) => [
            ...(z.verfallen ? [<li key={`v${i}`} className={z.verfallen.sitz === sitz ? "ich" : "andere"}><span>{z.verfallen.sitz === sitz ? "Du" : gross(gegner)}</span> Zug verfallen, <B b={z.verfallen.bruch} /> lag nicht in der Lücke</li>] : []),
            <li key={i} className={z.sitz === sitz ? "ich" : "andere"}><span>{z.sitz === sitz ? "Du" : gross(gegner)}</span> <B b={z.bruch} /></li>,
          ])}
        </ol>
      )}
      {sieger !== null && <Entdeckung stand={stand} ichGewonnen={sieger === sitz} />}
    </div>
  );
}

const BR = 640, X0 = 24, X1 = BR - 24;
const posX = (b: Bruch) => X0 + (b.p / b.q) * (X1 - X0);

function Strahl({ stand, sitz }: { stand: DuellStand; sitz: number }) {
  return (
    <svg viewBox={`0 0 ${BR} 114`} className="zd-strahl" role="img" aria-label={`Zahlenstrahl von 0 bis 1, aktuelle Lücke von ${text(stand.lo)} bis ${text(stand.hi)}`}>
      <rect x={posX(stand.lo)} y={22} width={Math.max(2, posX(stand.hi) - posX(stand.lo))} height={22} rx={6} className="luecke" />
      <line x1={X0} x2={X1} y1={33} y2={33} className="achse" />
      {[stand.lo, stand.hi].map((g, i) => (<g key={i}><line x1={posX(g)} x2={posX(g)} y1={22} y2={44} className="grenze" /></g>))}
      {[{ p: 0, q: 1 }, { p: 1, q: 1 }].map((e) => (<g key={e.p}><circle cx={posX(e)} cy={33} r={6} className="rand" /><text x={posX(e)} y={70} textAnchor="middle" className="beschr">{e.p}</text></g>))}
      {[stand.lo, stand.hi].map((g, i) => (g.q === 1 ? null : <text key={text(g)} x={posX(g) + (i === 0 ? 6 : -6)} y={16} textAnchor={i === 0 ? "end" : "start"} className="beschr klein">{text(g)}</text>))}
      {stand.verlauf.map((z, i) => (
        <g key={i}>
          <circle cx={posX(z.bruch)} cy={33} r={8} className={z.sitz === sitz ? "ich" : "andere"} />
          {i >= stand.verlauf.length - 3 && !gleich(z.bruch, stand.lo) && !gleich(z.bruch, stand.hi) && <text x={posX(z.bruch)} y={[70, 88, 106][i % 3]} textAnchor="middle" className="beschr klein">{text(z.bruch)}</text>}
        </g>
      ))}
    </svg>
  );
}

function Entdeckung({ stand, ichGewonnen }: { stand: DuellStand; ichGewonnen: boolean }) {
  const n = stand.alle.length;
  const [antwort, setAntwort] = useState<"gerade" | "ungerade" | null>(null);
  const [dicht, setDicht] = useState<number | null>(null);
  const optionen = [
    "Das Spiel endet nie: Zwischen zwei Brüchen liegt immer noch ein weiterer.",
    "Das Spiel endet nach genau 100 Zügen.",
    "Wer anfängt, verliert immer.",
  ];
  return (
    <section className="zd-entdeckung" aria-label="Das Geheimnis der Lücken">
      <h3>Das Geheimnis der Lücken</h3>
      <p>Am Anfang lagen {n} Brüche mit Nenner höchstens {stand.nenner} zwischen 0 und 1. Ist {n} gerade oder ungerade?</p>
      <div className="zd-antworten" role="group" aria-label="Gerade oder ungerade">
        {(["gerade", "ungerade"] as const).map((a) => (
          <button key={a} type="button" className={antwort === a ? (a === "ungerade" ? "richtig" : "falsch") : ""} onClick={() => setAntwort(a)}>{a}</button>
        ))}
      </div>
      {antwort === "gerade" && <p className="spiel-antwort nein">Teile {n} durch 2. Bleibt ein Rest?</p>}
      {antwort === "ungerade" && (
        <>
          <p className="spiel-antwort ja">Genau.</p>
          <p className="spiel-antwort">
            Wer anfängt, kann den Bruch so wählen, dass links und rechts je eine gerade Anzahl bleibt. Der Gegner kann nur in eine Seite mit gerader Anzahl ziehen.
            Danach bleibt auf einer Seite eine ungerade Anzahl übrig. Dann kannst du wieder so wählen, dass beide Seiten gerade sind.
            {ichGewonnen ? " Zähle auch beim nächsten Spiel nach jedem Zug nach." : " Beim nächsten Mal zählst du nach jedem Zug nach."}
          </p>
          <p>Und wenn es für den Nenner gar keine Grenze gäbe? Was würde dann mit dem Spiel passieren?</p>
          <div className="zd-optionen" role="group" aria-label="Was passiert ohne Nennergrenze">
            {optionen.map((o, i) => (
              <button key={i} type="button" className={dicht === i ? (i === 0 ? "richtig" : "falsch") : ""} onClick={() => setDicht(i)}>{o}</button>
            ))}
          </div>
          {dicht !== null && dicht !== 0 && <p className="spiel-antwort nein">Nimm zwei Brüche, zum Beispiel 1/3 und 1/2. Findest du einen Bruch dazwischen? Und dann wieder einen zwischen dem neuen und 1/2?</p>}
          {dicht === 0 && <div className="spiel-antwort ja"><p>Richtig. Der Mittelwert zweier Brüche liegt immer dazwischen.</p><p>(1/3 + 1/2) : 2 = 5/12</p><p>Die rationalen Zahlen liegen dicht. Nur die Nennergrenze beendet das Spiel.</p></div>}
        </>
      )}
    </section>
  );
}
