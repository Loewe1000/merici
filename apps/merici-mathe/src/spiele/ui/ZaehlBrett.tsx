// Brett für „Wer sagt 20?“ als Gipfelsturm: Die Zahlen sind Trittsteine eines Pfads, der sich den Berg hinaufschlängelt, ganz
// oben liegt die Truhe. Beide Seiten haben eine eigene Kletterfigur, sie steht auf der Zahl, die diese Seite zuletzt gesagt
// hat: ein Wettrennen zur Truhe. Beim Sieg springt die Truhe auf, die Münzen fliegen und die Siegerfigur jubelt. Die Züge stehen als
// Rechnungen („8 + 3 = 11“) daneben. Nach dem Spiel erscheint die Entdeckung: Welchen Rest lassen die Gewinnzahlen?
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { useGefuehl } from "@schule/kern/src/ui/spiele/gefuehl/kontext";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import type { Partie } from "@schule/kern/src/ui/spiele/partie";
import { gewinnZahlen, zaehlModul, zugRechnung, type ZaehlStand, type ZaehlZug } from "../zaehlspiel";
import { Revanche } from "./revanche";
import "./zaehlspiel.css";

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Siege in Folge gegen die App, je Spielvariante (bleibt, bis die Seite neu geladen wird) */
const SERIEN = new Map<string, number>();

/** Die Figur klettert Stein für Stein bis zur gesagten Zahl und zählt dabei mit */
function useKlettern(ziel: number) {
  const [wert, setWert] = useState(ziel);
  useEffect(() => {
    if (wert === ziel) return;
    if (wenigBewegung() || ziel < wert) { setWert(ziel); return; }
    const t = setTimeout(() => { klang("plopp"); setWert(wert + 1); }, 230);
    return () => clearTimeout(t);
  }, [wert, ziel]);
  return wert;
}

export function ZaehlBrett({ partie, revanche }: { partie: Partie<ZaehlStand, ZaehlZug>; revanche?: boolean }) {
  const { stand, sitz, amZug, sieger, gegner } = partie;
  const [meldung, setMeldung] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
  const { melde } = useGefuehl();
  const hier = useKlettern(stand.zahl);
  const angekommen = hier >= stand.zahl;
  // erst ziehen, wenn der andere oben angekommen ist: vorher steht noch die alte Zahl da
  const ichDran = amZug === sitz && !sendet && angekommen;
  const oben = sieger !== null && angekommen;
  const gesagt = new Map<number, "ich" | "andere">();
  for (const z of stand.verlauf) if (z.nach <= hier) gesagt.set(z.nach, z.sitz === sitz ? "ich" : "andere");
  // die Gewinnzahlen werden erst markiert, wenn das Kind die ersten selbst gefunden hat
  const [entdeckt, setEntdeckt] = useState(false);
  const gewinn = entdeckt ? new Set(gewinnZahlen(stand.ziel, stand.schritte)) : new Set<number>();

  const ziehen = async (add: number) => {
    if (sieger !== null || sendet) return;
    if (amZug !== sitz || !angekommen) return;
    setSendet(true);
    const fehler = await partie.zug({ add });
    setSendet(false);
    setMeldung(fehler);
    if (fehler) melde("daneben");
  };
  // Siegesserie gegen die App; in der Revanche meldet das Brett den Sieg selbst (der Rahmen kennt nur das erste Spiel)
  const schluessel = stand.variante + (revanche ? "-rv" : "");
  const gezaehlt = useRef(false);
  const [serie, setSerie] = useState(SERIEN.get(schluessel) ?? 0);
  useEffect(() => {
    if (sieger === null || gezaehlt.current) return;
    gezaehlt.current = true;
    const n = sieger === sitz ? (SERIEN.get(schluessel) ?? 0) + 1 : 0;
    SERIEN.set(schluessel, n);
    setSerie(n);
    if (revanche && sieger === sitz) melde("sieg");
  }, [sieger, sitz, schluessel, revanche, melde]);

  const status: { art: string; text: string } = sieger !== null
    ? (sieger === sitz ? { art: "gut", text: `Gewonnen! Du hast die ${stand.ziel} gesagt.` } : { art: "info", text: `${gross(gegner)} hat die ${stand.ziel} gesagt.` })
    : meldung ? { art: "falsch", text: meldung }
      : amZug === sitz && !angekommen ? { art: "info", text: `${gross(gegner)} klettert …` }
        : amZug === sitz ? { art: "dran", text: `Du bist dran. Welche Zahl sagst du?` }
        : { art: "info", text: `${gross(gegner)} ist dran …` };

  const punkte = pfad(stand.ziel);
  const lager: [number, number] = [3, 99];
  const ort = (v: number): [number, number] => (v === 0 ? lager : punkte[v - 1]);
  const letzter = stand.verlauf[stand.verlauf.length - 1];
  const zieht = !angekommen && letzter ? (letzter.sitz === sitz ? "ich" : "andere") : null;
  const stehtAuf = (wer: "ich" | "andere") => (zieht === wer ? hier : [...stand.verlauf].reverse().find((z) => (z.sitz === sitz ? "ich" : "andere") === wer)?.nach ?? 0);
  /** wer dran ist, kann die Zielzahl jetzt sagen */
  const nah = sieger === null && angekommen && stand.ziel - stand.zahl <= Math.max(...stand.schritte);
  const yeti = revanche === true;
  const dran = sieger !== null ? null : amZug === sitz ? "ich" : "andere";

  return (
    <div className="zs">
      <p className={"spiel-status " + status.art} role="status" aria-live="polite">{status.text}</p>
      <div className="zs-feld">
        <div className="zs-berg">
          <Gipfel />
          <div className="zs-hang">
            <svg className="zs-weg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polyline points={[lager, ...punkte].map((p) => p.join(",")).join(" ")} className="rand" />
              <polyline points={[lager, ...punkte].map((p) => p.join(",")).join(" ")} className="sand" />
              {hier > 0 && <polyline points={[lager, ...punkte.slice(0, hier)].map((p) => p.join(",")).join(" ")} className="geschafft" />}
            </svg>
            <ol className="zs-steine" aria-label={`Zahlen von 1 bis ${stand.ziel}`}>
              {punkte.map(([x, y], i) => {
                const v = i + 1;
                const wer = gesagt.get(v);
                const klassen = [
                  wer ?? "",
                  v === stand.ziel ? "ziel" : "",
                  v === hier ? "jetzt" : "",
                  zieht && letzter && v > letzter.von && v <= hier ? "zaehlt" : "",
                  v < stand.zahl && !wer ? "vorbei" : "",
                  ichDran && v > stand.zahl && stand.schritte.includes(v - stand.zahl) ? "naechste" : "",
                  gewinn.has(v) ? "gewinn" : "",
                ].filter(Boolean).join(" ");
                return (
                  <li key={v} style={{ left: `${x}%`, top: `${y}%` }}>
                    <button type="button" className={klassen} onClick={() => void ziehen(v - stand.zahl)} aria-label={`${v}${wer ? (wer === "ich" ? ", von dir gesagt" : `, von ${gegner} gesagt`) : ""}${gewinn.has(v) ? ", Gewinnzahl" : ""}`}>
                      {v}{v === stand.ziel && <Schatz offen={oben} bebt={nah} />}
                    </button>
                  </li>
                );
              })}
            </ol>
            {(["andere", "ich"] as const).map((wer) => {
              const v = stehtAuf(wer);
              const [x, y] = ort(v);
              const jubel = oben && (sieger === sitz) === (wer === "ich");
              return (
                <div key={wer} className={`zs-kletterer ${wer}${yeti && wer === "andere" ? " yeti" : ""}${v === 0 ? " unten" : ""}${dran === wer ? " dran" : ""}${jubel ? " jubel" : ""}`} style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true">
                  <b>{wer === "ich" ? "Du" : yeti ? "Yeti" : gegner === "die App" ? "App" : gegner}{zieht === wer && letzter ? ` +${hier - letzter.von}` : ""}{nah && dran === wer ? " !" : ""}</b>
                  <Kletterer key={v} />
                </div>
              );
            })}
            {oben && letzter && (
              <div className="zs-muenzen" style={{ left: `${punkte[stand.ziel - 1][0]}%`, top: `${punkte[stand.ziel - 1][1]}%` }} aria-hidden="true">
                {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ "--dx": `${Math.cos(i * 0.9) * (50 + (i % 4) * 22)}px`, "--dy": `${-60 - (i % 5) * 24}px`, animationDelay: `${(i % 7) * 0.08}s` } as CSSProperties} />)}
              </div>
            )}
          </div>
          <p className="zs-lager">Start bei 0</p>
          {nah && <p className="zs-alarm">Die Truhe ist in Reichweite!</p>}
          {serie > 1 && <p className="zs-serie">{serie} Siege in Folge</p>}
        </div>
        <div className="zs-seite">
          <div className="zs-zahl">
            <strong key={hier} aria-label={`Zuletzt gesagt: ${stand.zahl}`}>{hier}</strong>
            <span>Ziel: {stand.ziel}</span>
          </div>
          {sieger === null && (
            <div className="zs-knoepfe" role="group" aria-label="Wie viel zählst du dazu?">
              {stand.schritte.map((s) => (
                <button key={s} type="button" disabled={!ichDran || stand.zahl + s > stand.ziel} onClick={() => void ziehen(s)}>+ {s}</button>
              ))}
            </div>
          )}
          {stand.verlauf.length > 0 && (
            <ol className="zs-verlauf" aria-label="Die letzten Züge, der neueste oben">
              {[...stand.verlauf].reverse().slice(0, 5).map((z, i) => (
                <li key={stand.verlauf.length - i} className={z.sitz === sitz ? "ich" : "andere"}><span>{z.sitz === sitz ? "Du" : gross(gegner)}</span> {zugRechnung(z.von, z.nach)}</li>
              ))}
            </ol>
          )}
        </div>
      </div>
      {sieger !== null && !revanche && <Entdeckung stand={stand} gegner={gegner} onEntdeckt={() => setEntdeckt(true)} />}
      {sieger !== null && !revanche && gegner === "die App" && (
        <Revanche<ZaehlStand, ZaehlZug> spiel="wer-sagt-20" variante={stand.variante} gegner="der Yeti" titel="Revanche gegen den schlauen Yeti"
          text="Der Yeti macht keinen Fehler, den er vermeiden kann. Schlägst du ihn trotzdem? Überlege gut, wer anfängt."
          brett={(p) => <ZaehlBrett partie={p} revanche />} />
      )}
    </div>
  );
}

/** Trittsteine als Schlangenpfad in Prozent des Hangs: wenige, weit auseinander liegende Reihen (dazwischen stehen die
 *  Figuren), die Zielzahl allein auf dem Gipfel */
function pfad(ziel: number): [number, number][] {
  const reihen = ziel > 20 ? 4 : 3;
  const gewicht = Array.from({ length: reihen }, (_, r) => reihen + 2 - r);
  const summe = gewicht.reduce((a, b) => a + b, 0);
  const anzahl = gewicht.map((g) => Math.floor(((ziel - 1) * g) / summe));
  for (let r = 0; anzahl.reduce((a, b) => a + b, 0) < ziel - 1; r++) anzahl[r % reihen]++;
  const unten = 89, gipfel = 21;
  const hoch = (unten - gipfel) / reihen;
  const punkte: [number, number][] = [];
  anzahl.forEach((c, r) => {
    const breite = 88 - (r * 40) / Math.max(1, reihen - 1);
    for (let i = 0; i < c; i++) {
      const t = c === 1 ? 0.5 : i / (c - 1);
      const x = 50 - breite / 2 + breite * (r % 2 === 0 ? t : 1 - t);
      punkte.push([Math.round(x * 10) / 10, Math.round((unten - r * hoch - t * hoch * 0.12) * 10) / 10]);
    }
  });
  punkte.push([50, gipfel]);
  return punkte;
}

function Gipfel() {
  return (
    <svg className="zs-kulisse" viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 400 L0 330 L90 190 L150 260 L235 40 L320 210 L400 130 L400 400Z" className="fern" />
      <path d="M0 400 L60 300 L130 345 L250 120 L330 300 L400 260 L400 400Z" className="nah" />
      <path d="M20 400 L200 20 L385 400Z" className="fels" />
      <path d="M200 20 L172 82 L190 74 L204 92 L218 72 L229 84Z" className="schnee" />
      <path d="M235 40 L212 100 L228 92 L242 108 L255 90 L266 100Z M250 120 L228 158 L246 150 L258 170 L268 148 L278 165Z" className="schnee" />
      <g className="wolke"><ellipse cx="70" cy="62" rx="34" ry="13" /><ellipse cx="90" cy="52" rx="22" ry="14" /><ellipse cx="340" cy="44" rx="30" ry="11" /></g>
    </svg>
  );
}

function Kletterer() {
  return (
    <svg viewBox="0 0 40 52">
      <circle cx="20" cy="10" r="9" className="kopf" />
      <path d="M9 36 q0 -18 11 -18 t11 18z" className="jacke" />
      <path d="M14 36 L11 50 M26 36 L29 50" className="bein" />
      <path d="M11 24 L2 14 M29 24 L38 14" className="arm" />
      <path d="M11 6 q9 -12 18 0z" className="muetze" />
      <circle cx="17" cy="10" r="1.400" className="auge" /><circle cx="23" cy="10" r="1.400" className="auge" />
    </svg>
  );
}

function Schatz({ offen, bebt }: { offen: boolean; bebt: boolean }) {
  return (
    <svg viewBox="0 0 40 30" className={"zs-schatz" + (offen ? " offen" : bebt ? " bebt" : "")} aria-hidden="true">
      <g className="gold"><circle cx="14" cy="13" r="4.500" /><circle cx="22" cy="11" r="5" /><circle cx="28" cy="14" r="4" /></g>
      <rect x="7" y="15" width="26" height="14" rx="2" className="holz" />
      <path d="M7 16 q0 -10 13 -10 t13 10z" className="deckel" />
      <rect x="18" y="14" width="5" height="6" className="schloss" />
    </svg>
  );
}

/** Nach dem Spiel: erst rückwärts die Zahlen finden, die man sagen muss, dann Rest bei der Division und das Weiterzählen */
function Entdeckung({ stand, gegner, onEntdeckt }: { stand: ZaehlStand; gegner: string; onEntdeckt: () => void }) {
  const m = zaehlModul(stand.schritte);
  const gewinn = gewinnZahlen(stand.ziel, stand.schritte).filter((g) => g > 0);
  const rest = stand.ziel % m;
  const g1 = gewinn[0];
  /** wie viele Zahlen rückwärts schon gefunden sind (zwei Fragen) */
  const [gefunden, setGefunden] = useState(0);
  const [versuch, setVersuch] = useState<number | null>(null);
  const [antwort1, setAntwort1] = useState<number | null>(null);
  const [antwort2, setAntwort2] = useState<number | null>(null);
  const reste = Array.from({ length: m }, (_, i) => i);
  const [a] = useState(() => stand.schritte[Math.floor(Math.random() * stand.schritte.length)]);
  const richtig2 = m - a;
  const antworten2 = stand.schritte;
  const ok1 = antwort1 === rest;
  const ok2 = antwort2 === richtig2;
  const gesucht = stand.ziel - (gefunden + 1) * m;
  const vorher = stand.ziel - gefunden * m;
  const auswahl = Array.from({ length: 2 * m - 2 }, (_, i) => vorher - 2 * m + 2 + i);
  const waehle = (z: number) => {
    if (z !== gesucht) { setVersuch(z); return; }
    setVersuch(null);
    setGefunden(gefunden + 1);
    if (gefunden === 1) onEntdeckt();
  };

  return (
    <section className="zs-entdeckung" aria-label="Das Geheimnis der Gewinnzahlen">
      <h3>Das Geheimnis der Gewinnzahlen</h3>
      {gefunden < 2 && (
        <>
          <p>{gefunden === 0
            ? `Denke rückwärts. Welche Zahl musst du sagen, damit du danach sicher die ${stand.ziel} sagen kannst?`
            : `Richtig, die ${vorher}. Und welche Zahl musst du davor sagen, damit du sicher zur ${vorher} kommst?`}</p>
          <div className="zs-antworten" role="group" aria-label="Zahl wählen">
            {auswahl.map((z) => (
              <button key={z} type="button" className={versuch === z ? "falsch" : ""} onClick={() => waehle(z)}>{z}</button>
            ))}
          </div>
          {versuch !== null && (
            <p className="spiel-antwort nein">{versuch > gesucht
              ? `Du sagst ${versuch}. Dann kann ${gegner} selbst die ${vorher} sagen.`
              : `Du sagst ${versuch}. Dann kann ${gegner} selbst die ${gesucht} sagen und du kommst nicht mehr zur ${vorher}.`}</p>
          )}
        </>
      )}
      {gefunden >= 2 && (
        <>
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
        </>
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
              <p>{rest === 0 ? "Darum ist es hier besser, nicht anzufangen. Wer anfängt, verliert, wenn der andere klug zählt." : (g1 === 1 ? "Wer anfängt, sagt 1 und gewinnt mit klugem Zählen." : `Wer anfängt, zählt gleich bis ${g1} und gewinnt.`)}</p>
            </div>
          )}
        </>
      )}
    </section>
  );
}
