// Brett für das „Zwischen-Duell“ (Kl. 10, Kap. 7) als Schlucht: Die beiden Felswände sind die Grenzen der Lücke, jede Wahl
// stellt eine Säule hinein. Je weniger Brüche noch passen, desto enger wird die Schlucht; am Seil hängt, wer dran ist. Ist
// kein Platz mehr, schlagen die Wände zusammen. Oben klein der ganze Strahl von 0 bis 1. Darunter liegen alle möglichen Brüche als Kacheln (nach Nenner geordnet, nicht nach Größe): Das Kind muss
// selbst vergleichen, welche in die Lücke passen. Nach dem Spiel folgt die Entdeckung zur geraden und ungeraden Anzahl.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useGefuehl } from "@schule/kern/src/ui/spiele/gefuehl/kontext";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import type { Partie } from "@schule/kern/src/ui/spiele/partie";
import { erlaubte, gleich, text, type Bruch, type DuellStand, type DuellZug } from "../zwischenduell";
import "./zwischenduell.css";

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function B({ b }: { b: Bruch }) {
  if (b.q === 1) return <span className="zd-bruch ganz">{b.p}</span>;
  return <span className="zd-bruch" aria-label={`${b.p} von ${b.q}`}><i>{b.p}</i><i>{b.q}</i></span>;
}

export function ZwischenBrett({ partie }: { partie: Partie<DuellStand, DuellZug> }) {
  const { stand, sitz, amZug, sieger, gegner } = partie;
  const [meldung, setMeldung] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
  const { melde } = useGefuehl();
  const zuege = useRef(stand.verlauf.length);
  useEffect(() => { if (stand.verlauf.length > zuege.current) klang("plopp"); zuege.current = stand.verlauf.length; }, [stand.verlauf.length]);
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
    // Fehlgriff (die Regeln merken ihn im Stand) oder ungültige Wahl: kurzes Wackeln
    if (fehler || b.p / b.q <= stand.lo.p / stand.lo.q || b.p / b.q >= stand.hi.p / stand.hi.q) melde("daneben");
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

  const verlauf = stand.verlauf.flatMap((z, i) => [
    ...(z.verfallen ? [<li key={`v${i}`} className={"verfallen " + (z.verfallen.sitz === sitz ? "ich" : "andere")}><span>{z.verfallen.sitz === sitz ? "Du" : gross(gegner)}</span> verfallen <B b={z.verfallen.bruch} /></li>] : []),
    <li key={i} className={z.sitz === sitz ? "ich" : "andere"}><span>{z.sitz === sitz ? "Du" : gross(gegner)}</span> <B b={z.bruch} /></li>,
  ]);

  return (
    <div className="zd">
      <p className={"spiel-status " + status.art} role="status" aria-live="polite">{status.text}</p>
      <Uebersicht stand={stand} sitz={sitz} />
      <div className="zd-feld">
      <div className="zd-buehne">
      <Schlucht stand={stand} sitz={sitz} zu={sieger !== null} amSeil={(sieger !== null ? sieger !== sitz : amZug === sitz) ? "ich" : "andere"} name={(sieger !== null ? sieger !== sitz : amZug === sitz) ? "Du" : gegner === "die App" ? "App" : gegner} />
      {verlauf.length > 0 && <ol className="zd-verlauf" aria-label="Die letzten Brüche, der neueste zuletzt">{verlauf.slice(-7)}</ol>}
      </div>
      <div className="zd-pult">
      {sieger === null && (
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
      )}
      {sieger !== null && <Entdeckung stand={stand} ichGewonnen={sieger === sitz} />}
      </div>
      </div>
    </div>
  );
}

const lage = (b: Bruch) => (b.p / b.q) * 100;

/** ganzer Zahlenstrahl klein: wo liegt die Lücke, was wurde schon genannt */
function Uebersicht({ stand, sitz }: { stand: DuellStand; sitz: number }) {
  return (
    <div className="zd-ueber" role="img" aria-label={`Zahlenstrahl von 0 bis 1, die Lücke geht von ${text(stand.lo)} bis ${text(stand.hi)}`}>
      <b>0</b>
      <span className="zd-linie">
        <i className="zd-ausschnitt" style={{ left: `${lage(stand.lo)}%`, width: `${lage(stand.hi) - lage(stand.lo)}%` }} />
        {stand.verlauf.map((z, i) => <i key={i} className={"zd-punkt " + (z.sitz === sitz ? "ich" : "andere")} style={{ left: `${lage(z.bruch)}%` }} />)}
      </span>
      <b>1</b>
    </div>
  );
}

/** Lücke zwischen den Wänden in Prozent: je weniger Brüche noch hineinpassen, desto enger. Nur ein Bild, keine Anzahl.
 *  Am Ende bleibt nur ein Spalt, so breit wie die gestauchte Figur. */
const oeffnung = (rest: number, alle: number) => (rest === 0 ? 7 : 16 + 54 * Math.sqrt(rest / alle));

/** Gezackte Bruchkante beider Wände (x um die Mitte 100, y von oben nach unten): Beide nutzen dieselbe Linie, darum passen
 *  sie beim Zusammenschlagen bündig ineinander */
const KANTE: [number, number][] = [[100, 0], [96, 34], [103, 62], [101, 96], [95, 128], [104, 166], [99, 204], [105, 238], [96, 262], [102, 300], [97, 330], [101, 360]];
const linie = (dx = 0) => KANTE.map(([x, y]) => `${x + dx} ${y}`).join(" L ");

/** Gesteinsschichten: Oberkante und Farbe */
const SCHICHTEN: [number, string][] = [[0, "#c98a52"], [52, "#a9633a"], [96, "#d39a62"], [128, "#8f4f31"], [182, "#bd7a46"], [236, "#7c432c"], [272, "#a3603a"], [322, "#5f3222"]];

function Wand({ links }: { links: boolean }) {
  const x0 = links ? -10 : 210;
  const id = links ? "zd-clip-l" : "zd-clip-r";
  const form = `M ${x0} 0 L ${linie()} L ${x0} 360 Z`;
  return (
    <svg viewBox={links ? "0 0 108 360" : "92 0 108 360"} preserveAspectRatio="none" aria-hidden="true">
      <clipPath id={id}><path d={form} /></clipPath>
      <g clipPath={`url(#${id})`}>
        {SCHICHTEN.map(([y, farbe], i) => (
          <path key={y} fill={farbe} d={i === 0 ? "M-10 0 H210 V360 H-10Z" : `M-10 ${y + 6} Q 30 ${y - 8} 70 ${y + 3} T 140 ${y - 2} T 210 ${y + 4} V360 H-10Z`} />
        ))}
        {/* Steine und Risse in den Schichten */}
        {[[22, 74], [62, 150], [30, 214], [70, 300], [16, 330], [52, 26]].map(([x, y], i) => (
          <g key={i} transform={`translate(${links ? x : 200 - x} ${y})`}>
            <path d="M-9 3 L-3 -6 L8 -4 L10 4 L0 7Z" className="brocken" />
            <path d="M12 -12 l6 9 l-3 8 l5 9" className="riss" />
          </g>
        ))}
        {/* Seitenfläche an der Kante: links von der Sonne beschienen, rechts im Schatten */}
        <path d={`M ${linie()} L ${linie(links ? -9 : 9).split(" L ").reverse().join(" L ")} Z`} className={links ? "licht" : "schatten"} />
      </g>
      <path d={`M ${linie()}`} className="kante" />
      <path d={links ? "M-10 0 H101 L99 9 Q 90 16 84 9 Q 72 18 62 9 Q 48 17 36 9 Q 20 18 -10 10Z" : "M210 0 H99 L101 9 Q 110 16 116 9 Q 128 18 138 9 Q 152 17 164 9 Q 180 18 210 10Z"} className="gras" />
    </svg>
  );
}

/** Zwei Felswände (die Grenzen der Lücke), dazwischen der zuletzt genannte Bruch als Säule an seiner Stelle und am Seil, wer dran ist */
function Schlucht({ stand, sitz, zu, amSeil, name }: { stand: DuellStand; sitz: number; zu: boolean; amSeil: "ich" | "andere"; name: string }) {
  const letzter = stand.verlauf[stand.verlauf.length - 1];
  const w = (b: Bruch) => b.p / b.q;
  const offen = oeffnung(erlaubte(stand).length, stand.alle.length);
  // Öffnung vor dem letzten Bruch: von dort rücken die Wände zusammen
  const davor = letzter ? { ...stand, genannt: stand.genannt.slice(0, -1), lo: stand.verlauf[stand.verlauf.length - 2]?.links ?? { p: 0, q: 1 }, hi: stand.verlauf[stand.verlauf.length - 2]?.rechts ?? { p: 1, q: 1 } } : stand;
  const vorher = letzter ? Math.max(offen, oeffnung(erlaubte(davor).length, stand.alle.length)) : offen;
  const anteil = letzter ? (w(letzter.bruch) - w(stand.lo)) / (w(stand.hi) - w(stand.lo)) : 0;
  const stelle = 50 - offen / 2 + offen * (0.12 + 0.76 * anteil);
  // die Figur hängt in der freieren Hälfte, damit die Säule sichtbar bleibt
  const seil = 50 + (letzter ? (anteil < 0.5 ? offen * 0.2 : -offen * 0.2) : 0);
  // die Wände sind starre Körper und werden nur verschoben (Anteil ihrer eigenen Breite)
  const stil = { "--weg": `${offen / 1.08}%`, "--vorher": `${vorher / 1.08}%` } as CSSProperties;
  return (
    <div className={"zd-schlucht" + (zu ? " zu" : "") + (letzter ? " ruck" : "")} key={stand.verlauf.length} style={stil}>
      <svg className="zd-ferne" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
        <circle cx="200" cy="62" r="30" className="sonne" />
        <path d="M0 210 L60 130 L110 180 L175 100 L250 190 L300 140 L400 205 V300 H0Z" className="berg" />
        <path d="M0 250 L90 205 L170 250 L260 200 L400 245 V300 H0Z" className="nah" />
        <path d="M0 272 Q 50 262 100 272 T 200 272 T 300 272 T 400 272 V300 H0Z" className="fluss" />
      </svg>
      {!zu && letzter && (
        <div className={"zd-saeule " + (letzter.sitz === sitz ? "ich" : "andere")} style={{ left: `${stelle}%` }}><span><B b={letzter.bruch} /></span></div>
      )}
      <div className={"zd-held " + amSeil + (zu ? " platt" : "")} style={{ left: `${zu ? 50 : seil}%` }} aria-hidden="true">
        <i className="zd-seil" />
        <Held platt={zu} />
        {!zu && <b>{name}</b>}
      </div>
      <div className="zd-wand links"><Wand links /><span><B b={stand.lo} /></span></div>
      <div className="zd-wand rechts"><Wand links={false} /><span><B b={stand.hi} /></span></div>
      {zu && <p className="zd-uff" aria-hidden="true">Uff!</p>}
      {zu && <div className="zd-sterne" aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} style={{ animationDelay: `${1.1 + i * 0.33}s` }}>★</i>)}</div>}
      {letzter && <div className={"zd-staub" + (zu ? " gross" : "")} aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ left: `${50 + (i % 2 ? 1 : -1) * offen / 2}%`, top: `${20 + (i % 6) * 13}%`, "--dx": `${(i % 2 ? -1 : 1) * (14 + (i % 3) * 16)}px`, "--dy": `${20 + (i % 4) * 14}px` } as CSSProperties} />)}</div>}
      <p className="zd-frage">{zu ? "Kein Platz mehr!" : "Was liegt dazwischen?"}</p>
    </div>
  );
}

function Held({ platt }: { platt: boolean }) {
  return (
    <svg viewBox="0 0 60 80">
      <path d={platt ? "M25 54 L24 76 M35 54 L36 76" : "M22 54 L16 74 M38 54 L44 74"} className="bein" />
      <path d={platt ? "M19 40 L14 12 M41 40 L46 12" : "M20 38 L30 6 M40 38 L30 6"} className="arm" />
      <path d="M17 58 q0 -26 13 -26 t13 26z" className="jacke" />
      <circle cx="30" cy="24" r="12" className="kopf" />
      {platt && <path d="M21 29 h5 M34 29 h5" className="wange" />}
      <path d="M17 21 q13 -20 26 0z" className="helm" />
      {platt ? <><circle cx="24.500" cy="24" r="4.500" className="glotz" /><circle cx="35.500" cy="24" r="4.500" className="glotz" /></> : null}
      <circle cx={platt ? 24.5 : 25.5} cy={platt ? 24 : 25} r="2" className="auge" /><circle cx={platt ? 35.5 : 34.5} cy={platt ? 24 : 25} r="2" className="auge" />
      <path d={platt ? "M25 34 q2.500 -4 5 0 t5 0" : "M25 30 q5 5 10 0"} className="mund" />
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
