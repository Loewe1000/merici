// Brett für „Mal-Tausend“ (Kl. 10, Kap. 3) als Raketenstart: Die Höhe ist eine Leiter, auf der jede Verzehnfachung gleich
// hoch ist (1, 10, 100, 1000). Jeder Faktor zündet eine Stufe und stapelt einen Block in der Farbe des Spielers, oben wartet
// der Mond. Nach der Partie führt eine Entdeckung zum Rückwärtsdenken; die gefundenen sicheren Zonen erscheinen an der Leiter.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Partie } from "@schule/kern/src/ui/spiele/partie";
import { useGefuehl } from "@schule/kern/src/ui/spiele/gefuehl/kontext";
import { wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { leseZahl, zahl } from "./runden";
import { MAL_SIEGE, sichereUntergrenze, sofortGrenze, verlierZahlen, zugRechnung, type MalStand, type MalZug } from "../maltausend";
import { Tastenfeld, flieg, gross } from "./zug-buehne";
import "./maltausend.css";

const H = 560, W = 420, UNTEN = 520, OBEN = 92;

/** Varianten, deren sichere Zonen schon entdeckt sind: in späteren Partien als Hilfe zuschaltbar (bis die Seite neu lädt) */
const FREI = new Set<string>();

/** die Zahl zählt beim Zünden sichtbar hoch (gleichmäßig je Faktor, also erst langsam, dann immer schneller) */
function useZaehlen(ziel: number) {
  const [wert, setWert] = useState(ziel);
  const von = useRef(ziel);
  useEffect(() => {
    const a = von.current;
    if (a === ziel) return;
    if (wenigBewegung() || ziel < a) { von.current = ziel; setWert(ziel); return; }
    let bild = 0;
    const t0 = performance.now();
    const lauf = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / 1000));
      const v = p >= 1 ? ziel : Math.round(a * Math.pow(ziel / a, p));
      von.current = v;
      setWert(v);
      if (p < 1) bild = requestAnimationFrame(lauf);
    };
    bild = requestAnimationFrame(lauf);
    return () => cancelAnimationFrame(bild);
  }, [ziel]);
  return wert;
}

/** sichere Zonen: alle Zahlen, bei denen verliert, wer dran ist */
function sichereZonen(stand: Pick<MalStand, "ziel" | "faktoren">): [number, number][] {
  const verliert = verlierZahlen(stand.ziel, stand.faktoren);
  const zonen: [number, number][] = [];
  for (let n = 1, von = -1; n < stand.ziel; n++) {
    if (verliert[n] && von < 0) von = n;
    if (von >= 0 && (!verliert[n] || n === stand.ziel - 1)) { zonen.push([von, verliert[n] ? n : n - 1]); von = -1; }
  }
  return zonen;
}

export function MalBrett({ partie }: { partie: Partie<MalStand, MalZug> }) {
  const { stand, sitz, amZug, sieger, gegner } = partie;
  const { melde } = useGefuehl();
  const [meldung, setMeldung] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
  const [zonen, setZonen] = useState<[number, number][]>([]);
  // Nach jeder Runde bleibt die Landung kurz stehen, erst dann zeigt das Brett die nächste
  const [gezeigt, setGezeigt] = useState(stand.runde);
  const halt = sieger === null && stand.runde > gezeigt && !!stand.letzte;
  const bild = halt ? { zahl: stand.letzte!.zahl, verlauf: stand.letzte!.verlauf, gewinner: stand.letzte!.sieger } : { zahl: stand.zahl, verlauf: stand.verlauf, gewinner: sieger };
  const anzeige = useZaehlen(bild.zahl);
  const ichDran = amZug === sitz && !sendet && !halt;
  useEffect(() => {
    if (!halt) return;
    melde(stand.letzte!.sieger === sitz ? "teil" : "runde");
    const t = setTimeout(() => setGezeigt(stand.runde), 3200);
    return () => clearTimeout(t);
  }, [halt, stand.runde]); // eslint-disable-line react-hooks/exhaustive-deps
  const hoehe = (v: number) => UNTEN - Math.min(1.04, Math.log(Math.max(1, v)) / Math.log(stand.ziel)) * (UNTEN - OBEN);
  const marken = [1, 10, 100, 1000].filter((v) => v < stand.ziel).concat(stand.ziel);

  // bei jedem Zug: Ton und der Faktor fliegt von seiner Taste zur Zahl (der des Gegners ebenso)
  const gesamt = bild.verlauf.length;
  const zuege = useRef(gesamt);
  const tasten = useRef<HTMLDivElement>(null);
  const zahlFeld = useRef<HTMLElement>(null);
  const himmel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (gesamt > zuege.current) {
      klang("plopp");
      const z = bild.verlauf[gesamt - 1];
      flieg(tasten.current?.querySelector(`[aria-label="mal ${z.mal}"]`) ?? zahlFeld.current, himmel.current?.querySelector(".mt-rakete .schild") ?? null, `· ${z.mal}`, z.sitz === sitz ? "ich" : "andere");
    }
    zuege.current = gesamt;
  }, [gesamt]); // eslint-disable-line react-hooks/exhaustive-deps

  const ziehen = async (mal: number) => {
    if (sieger !== null || sendet || halt) return;
    if (amZug !== sitz) return;
    setSendet(true);
    const fehler = await partie.zug({ mal });
    setSendet(false);
    setMeldung(fehler);
    if (fehler) melde("daneben");
  };

  const status: { art: string; text: string } = sieger !== null
    ? (sieger === sitz ? { art: "gut", text: "Gewonnen! Du hast zwei Runden geholt." } : { art: "info", text: `${gross(gegner)} hat zwei Runden geholt.` })
    : halt ? { art: bild.gewinner === sitz ? "gut" : "info", text: `${bild.gewinner === sitz ? "Deine Runde!" : `Runde für ${gegner}.`} Gleich geht es wieder bei ${stand.start} los, ${stand.beginnt === sitz ? "du fängst an" : `${gegner} fängt an`}.` }
    : meldung ? { art: "falsch", text: meldung }
      : amZug === sitz ? { art: "dran", text: `Du bist dran. Mit welcher Zahl multiplizierst du ${zahl(stand.zahl)}?` }
        : { art: "info", text: `${gross(gegner)} ist dran …` };

  const n = gesamt;
  const gelandet = bild.gewinner !== null;
  // am Ende setzt die Rakete auf dem Mond auf
  const rakete = gelandet ? { x: W - 92, y: OBEN - 48 } : { x: 250, y: hoehe(bild.zahl) };
  const meine = bild.gewinner === sitz;
  const punkte = (wer: number) => Array.from({ length: MAL_SIEGE }, (_, i) => <i key={i} className={i < stand.siege[wer] ? "voll" : ""} />);

  return (
    <div className="mt">
      <p className={"spiel-status " + status.art} role="status" aria-live="polite">{status.text}</p>
      <div className="mt-feld">
        <div className={"mt-himmel" + (n > 0 && !gelandet ? (n % 2 ? " bebt" : " bebt2") : "")} ref={himmel}>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Höhenleiter bis ${stand.ziel}. Die Rakete ist bei ${bild.zahl}. Jede Verzehnfachung ist gleich hoch.`}>
            <Sterne />
            <ellipse cx={W / 2} cy={H + 58} rx={W * 0.8} ry={96} className="erde" />
            {zonen.map(([x, y]) => (
              <g key={x} className="mt-zone">
                <rect x={64} y={hoehe(y) - 4} width={W - 74} height={Math.max(8, hoehe(x) - hoehe(y) + 8)} rx={6} />
                <text x={W - 16} y={(hoehe(x) + hoehe(y)) / 2 + 6} textAnchor="end">{x === y ? x : `${x} bis ${y}`}</text>
              </g>
            ))}
            {marken.map((v) => (
              <g key={v} className={"mt-marke" + (v === stand.ziel ? " ziel" : "")}>
                <line x1={66} x2={W - 8} y1={hoehe(v)} y2={hoehe(v)} />
                <text x={58} y={hoehe(v) + 6} textAnchor="end">{zahl(v)}</text>
              </g>
            ))}
            <g className={"mt-mond" + (gelandet ? " erreicht" : "")} transform={`translate(${W - 92} ${OBEN - 30})`}>
              <circle r={34} className="mond" />
              <circle cx={-10} cy={-9} r={7} className="krater" /><circle cx={12} cy={8} r={9} className="krater" /><circle cx={8} cy={-16} r={4} className="krater" />
            </g>
            {bild.verlauf.map((z, i) => {
              const oben = hoehe(z.nach), unten = hoehe(z.von);
              return (
                <g key={i} className={"mt-block " + (z.sitz === sitz ? "ich" : "andere") + (i === n - 1 ? " neu" : "")}>
                  <rect x={92} y={oben} width={96} height={Math.max(3, unten - oben)} rx={6} />
                  {unten - oben > 20 && <text x={140} y={(unten + oben) / 2 + 6} textAnchor="middle">· {z.mal}</text>}
                </g>
              );
            })}
            {n > 0 && !gelandet && (
              <g key={"qualm" + n} className="mt-qualm" transform={`translate(250 ${hoehe(bild.verlauf[n - 1].von) + 34})`} aria-hidden="true">
                {[-3, -2, -1, 1, 2, 3].map((k) => <circle key={k} r={15 - Math.abs(k) * 2} style={{ "--dx": `${k * 22}px`, "--dy": `${10 + Math.abs(k) * 4}px` } as CSSProperties} />)}
              </g>
            )}
            <g className={"mt-rakete" + (gelandet ? " gelandet" : "")} style={{ transform: `translate(${rakete.x}px, ${rakete.y}px)` }} aria-hidden="true">
              <g key={n} className={n > 0 ? "zuendet" : ""}>
                <path d="M-9 26 Q 0 62 9 26 Z" className="flamme" />
                <path d="M-15 24 L-27 38 L-13 34 Z M15 24 L27 38 L13 34 Z" className="flosse" />
                <path d="M0 -40 C 20 -24 20 8 14 30 H-14 C -20 8 -20 -24 0 -40Z" className="rumpf" />
                <circle cy={-9} r={8} className="fenster" />
              </g>
              {!gelandet && <>
                <g transform="translate(52 0)">
                  <rect x={-24} y={-19} width={86} height={38} rx={11} className="schild" />
                  <text x={19} y={8} textAnchor="middle" className="wert">{zahl(anzeige)}</text>
                </g>
                <line x1={-62} x2={-22} y1={0} y2={0} className="zeiger" />
              </>}
            </g>
            {gelandet && (
              <g aria-hidden="true">
                <g className={"mt-fahne " + (meine ? "ich" : "andere")} transform={`translate(${W - 58} ${OBEN - 30})`}>
                  <line y1={0} y2={-46} /><path d={meine ? "M0 -46 L34 -37 L0 -27Z" : "M0 -46 H32 L22 -36.500 L32 -27 H0Z"} />
                </g>
                {[[70, 140, 0], [230, 240, 0.35], [360, 190, 0.6], [200, 90, 0.9]].map(([x, y, t]) => (
                  <g key={x} transform={`translate(${x} ${y})`} className="mt-feuerwerk">
                    {Array.from({ length: 10 }, (_, i) => <circle key={i} r={5} style={{ "--dx": `${Math.cos(i * 0.628) * 46}px`, "--dy": `${Math.sin(i * 0.628) * 46}px`, animationDelay: `${0.7 + t}s` } as CSSProperties} />)}
                  </g>
                ))}
              </g>
            )}
          </svg>
          {halt && <button type="button" className="mt-weiter" onClick={() => setGezeigt(stand.runde)}>Nächste Runde</button>}
        </div>
        <div className="mt-pult">
          <div className="mt-zahl" ref={zahlFeld as never}>
            <strong aria-label={`Aktuelle Zahl: ${bild.zahl}`}>{zahl(anzeige)}</strong>
            <span>Ziel: mindestens {zahl(stand.ziel)}</span>
            <div className="mt-stand" role="img" aria-label={`Runden: Du ${stand.siege[sitz]}, ${gegner} ${stand.siege[1 - sitz]}. Wer zwei holt, gewinnt.`}>
              <span className="ich">Du {punkte(sitz)}</span>
              <span className="andere">{gross(gegner)} {punkte(1 - sitz)}</span>
            </div>
          </div>
          {sieger === null && (
            <div className="mt-knoepfe" role="group" aria-label="Womit multiplizierst du?" ref={tasten}>
              {stand.faktoren.map((f) => (
                <button key={f} type="button" disabled={!ichDran} onClick={() => void ziehen(f)} aria-label={`mal ${f}`}>· {f}</button>
              ))}
            </div>
          )}
          {sieger === null && FREI.has(stand.variante) && (
            <button type="button" className="button secondary mt-hilfe" aria-pressed={zonen.length > 0} onClick={() => setZonen(zonen.length ? [] : sichereZonen(stand))}>
              {zonen.length ? "Sichere Zonen ausblenden" : "Deine Entdeckung: Zonen zeigen"}
            </button>
          )}
          {sieger === null && bild.verlauf.length > 0 && (
            <ol className="mt-verlauf" aria-label="Die letzten Züge, der neueste oben">
              {[...bild.verlauf].reverse().slice(0, 4).map((z, i) => (
                <li key={n - i} className={z.sitz === sitz ? "ich" : "andere"}><span>{z.sitz === sitz ? "Du" : gross(gegner)}</span> {zugRechnung(z)}</li>
              ))}
            </ol>
          )}
          {sieger !== null && <Entdeckung stand={stand} onZonen={(z) => { FREI.add(stand.variante); setZonen(z); }} />}
        </div>
      </div>
    </div>
  );
}

const STERNE: [number, number, number][] = [[30, 40, 2], [96, 110, 1.4], [210, 36, 1.6], [330, 160, 2.2], [386, 250, 1.3], [44, 250, 1.6], [230, 200, 1.2], [372, 380, 1.8], [180, 300, 1.1], [290, 90, 1.3], [40, 400, 1.2], [200, 450, 1.5]];
function Sterne() {
  return <g aria-hidden="true">{STERNE.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} className="stern" style={{ animationDelay: `${(i % 5) * 0.6}s` }} />)}</g>;
}

/** Nach dem Spiel: Rückwärtsdenken und Wachstum in vier Fragen nacheinander, dann die Zonen der sicheren Zahlen */
function Entdeckung({ stand, onZonen }: { stand: MalStand; onZonen: (z: [number, number][]) => void }) {
  const max = Math.max(...stand.faktoren), min = Math.min(...stand.faktoren);
  const a = sofortGrenze(stand.ziel, stand.faktoren);
  const b = sichereUntergrenze(stand.ziel, stand.faktoren);
  const c = Math.floor((stand.ziel - 1) / max);
  const zuege = (f: number) => { let n = 0, x = stand.start; while (x < stand.ziel) { x *= f; n++; } return n; };
  const fragen: { text: string; antwort: number; hinweis: string; label: string }[] = [
    { label: "Kleinste Zahl für den Sofortsieg", antwort: a, text: `Denke rückwärts. Der größte Faktor ist ${max}. Von welcher Zahl an gewinnt, wer dran ist, sofort mit · ${max}? Gib die kleinste Zahl an.`,
      hinweis: `Die Zahl mal ${max} muss mindestens ${zahl(stand.ziel)} ergeben. Probiere eine Zahl und rechne nach.` },
    { label: "Kleinste sichere Zahl zum Hinterlassen", antwort: b, text: `Du willst dem Gegner eine Zahl hinterlassen, bei der er verliert. Mit jedem Faktor soll er dort landen, wo man sofort gewinnt (Frage 1 oder mehr). Welche kleinste Zahl hinterlässt du? Der kleinste Faktor ist ${min}.`,
      hinweis: `Welche Zahl mal ${min} reicht für den Sofortsieg aus Frage 1? Probiere ein paar Zahlen und rechne nach.` },
    { label: "Zahl der Züge mit dem größten Faktor", antwort: zuege(max), text: `Wie viele Züge braucht man mindestens, wenn man von ${stand.start} aus immer mit ${max} multipliziert, bis man ${zahl(stand.ziel)} erreicht?`,
      hinweis: `Rechne ${max}, dann ${max} · ${max}, dann noch einmal mal ${max} und so weiter. Wann ist das Ergebnis mindestens ${zahl(stand.ziel)}?` },
    { label: "Zahl der Verdopplungen", antwort: zuege(2), text: `Und wenn man immer nur verdoppelt? Wie viele Verdopplungen braucht man von ${stand.start} aus, bis man ${zahl(stand.ziel)} erreicht?`,
      hinweis: `Rechne 2, 4, 8, 16 und so weiter. Nach wie vielen Verdopplungen ist die Zahl mindestens ${zahl(stand.ziel)}?` },
  ];
  const [schritt, setSchritt] = useState(0);
  const [text, setText] = useState("");
  const [geprueft, setGeprueft] = useState(false);
  const f = fragen[Math.min(schritt, fragen.length - 1)];
  const fertig = schritt >= fragen.length;
  const wert = leseZahl(text);
  const ok = geprueft && wert === f.antwort;
  const weiter = () => { setSchritt(schritt + 1); setText(""); setGeprueft(false); };
  const verliert = verlierZahlen(stand.ziel, stand.faktoren);
  const zonen = sichereZonen(stand);
  const startFaktoren = stand.faktoren.filter((x) => verliert[stand.start * x]);
  // alle vier Fragen beantwortet: die sicheren Zonen erscheinen an der Höhenleiter
  useEffect(() => { if (fertig) onZonen(zonen); }, [fertig]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="mt-entdeckung" aria-label="Das Geheimnis der sicheren Zahlen">
      <h3>Das Geheimnis der sicheren Zahlen</h3>
      {fertig && <p className="spiel-antwort ja">Schau auf die Leiter: Die gelben Zonen sind sicher.</p>}
      {schritt >= fragen.length && (
        <p className="spiel-antwort">
          Hinterlasse eine Zahl von {b} bis {c}. Der Gegner landet dann zwischen {a} und {zahl(stand.ziel - 1)}, und du gewinnst im nächsten Zug.
          {zonen.length > 1 ? ` Sichere Zahlen: ${zonen.map(([x, y]) => (x === y ? String(x) : `${x} bis ${y}`)).join(" und ")}.` : ""}
          {startFaktoren.length > 0 ? ` Wer anfängt, multipliziert ${stand.start} mit ${startFaktoren.join(", ").replace(/, (\d+)$/, " oder $1")}.` : " Wer anfängt, verliert, wenn der andere klug rechnet."}
        </p>
      )}
      {!fertig && (
        <>
          <p>{f.text}</p>
          <div className="mt-antwort">
            <Tastenfeld key={schritt} wert={text} setze={(t) => { setText(t); setGeprueft(false); }} beschriftung={f.label} platzhalter="Deine Zahl" onEnter={() => setGeprueft(true)} />
            <div className="mt-antwort-knoepfe">
              <button type="button" className="button secondary" disabled={text === ""} onClick={() => setGeprueft(true)}>Prüfen</button>
              {ok && <button type="button" className="button primary" onClick={weiter}>{schritt === fragen.length - 1 ? "Fertig" : "Weiter"}</button>}
            </div>
          </div>
          {geprueft && !ok && <p className="spiel-antwort nein">{wert == null ? "Gib eine ganze Zahl ein." : f.hinweis}</p>}
          {ok && <p className="spiel-antwort ja">Richtig.</p>}
        </>
      )}
      {fertig && <p className="spiel-antwort">So wächst eine Zahl, wenn man immer mit demselben Faktor rechnet. Mit {max} geht es viel schneller als mit 2. Das ist exponentielles Wachstum. Probiere eine andere Variante.</p>}
    </section>
  );
}
