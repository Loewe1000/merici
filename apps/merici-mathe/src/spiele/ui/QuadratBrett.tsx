// Brett für „Schräge Quadrate“ als Nagelbrett: Gummibänder spannen sich um vollendete Quadrate. Wer eines sieht, ruft
// „Quadrat!“ und trägt die Fläche ein. Um das neueste schräge Quadrat erscheint das große Quadrat mit vier Eckdreiecken
// (Satz des Pythagoras zum Anschauen: (a + b)² minus vier Dreiecke).
import { useEffect, useRef, useState } from "react";
import type { Partie } from "@schule/kern/src/ui/spiele/partie";
import { Tipp } from "./runden";
import { useGefuehl } from "@schule/kern/src/ui/spiele/gefuehl/kontext";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { flieg, gross, Rennen, Tastenfeld } from "./zug-buehne";
import { feldIndex, koord, punkteRechnung, seitenText, type Quadrat, type QuadratSchritt, type QuadratStand, type QuadratZug } from "../schraege-quadrate";
import { tippen } from "@schule/kern/src/ui/spiele/tippen";
import "./schraege-quadrate.css";

const ABSTAND = 80;
const RAND = 46;

export function QuadratBrett({ partie }: { partie: Partie<QuadratStand, QuadratZug> }) {
  const { stand, sitz, amZug, sieger, gegner } = partie;
  const [meldung, setMeldung] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
  /** „Quadrat!“ gerufen: der nächste Tipp wählt erst aus, dann wird die Fläche eingetragen */
  const [ruf, setRuf] = useState(false);
  /** der gewählte Punkt; die App verrät nicht, ob er ein Quadrat vollendet: das Kind sieht es selbst und trägt dann die Fläche ein */
  const [frage, setFrage] = useState<{ x: number; y: number } | null>(null);
  const [eingabe, setEingabe] = useState("");
  const n = stand.n;
  const breite = 2 * RAND + (n - 1) * ABSTAND;
  const px = (x: number) => RAND + x * ABSTAND;
  const py = (y: number) => RAND + (n - 1 - y) * ABSTAND;
  const ichDran = amZug === sitz && !sendet;
  const andererSitz = sitz === 0 ? 1 : 0;
  const letzter = stand.verlauf[stand.verlauf.length - 1];
  const mitQuadrat = stand.verlauf.filter((z) => z.quadrate.length > 0);
  const letztesQuadrat = mitQuadrat[mitQuadrat.length - 1];
  const schraeg = letztesQuadrat?.quadrate.find((q) => q.b > 0);
  const wer = (s: number) => (s === sitz ? "Du" : gross(gegner));

  const { melde } = useGefuehl();
  const gitter = useRef<HTMLDivElement>(null);
  const zaehler = useRef<HTMLDivElement>(null);
  const zuege = useRef(stand.verlauf.length);
  useEffect(() => {
    if (stand.verlauf.length <= zuege.current) { zuege.current = stand.verlauf.length; return; }
    zuege.current = stand.verlauf.length;
    const z = stand.verlauf[stand.verlauf.length - 1];
    klang("plopp");
    if (!z.quadrate.length) return;
    const ich = z.sitz === sitz;
    if (z.verfallen) { if (ich) melde("falsch"); return; }
    melde(ich ? "richtig" : "daneben");
    flieg(gitter.current, zaehler.current?.querySelector(`.zb-bahn.${ich ? "ich" : "andere"} strong`) ?? null, `+${z.quadrate.reduce((t, q) => t + q.flaeche, 0)}`, ich ? "ich" : "andere");
  }, [stand.verlauf.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const setzen = async (x: number, y: number) => {
    if (sieger !== null || sendet) return;
    if (amZug !== sitz) return;
    if (ruf && stand.felder[feldIndex(n, x, y)] === null) { setFrage({ x, y }); setMeldung(null); return; }
    // ohne Ruf wird sofort gesetzt; ist der Punkt besetzt, antworten die Regeln mit der Meldung
    setFrage(null);
    setSendet(true);
    setMeldung(await partie.zug({ x, y }));
    setSendet(false);
  };

  const flaecheSenden = async () => {
    if (!frage || sendet) return;
    const text = eingabe.trim().replace(",", ".");
    const wert = Number(text);
    if (text !== "" && !Number.isFinite(wert)) { setMeldung("Trage eine Zahl ein oder lass das Feld leer."); return; }
    setSendet(true);
    const fehler = await partie.zug(text === "" ? { x: frage.x, y: frage.y } : { x: frage.x, y: frage.y, flaeche: wert });
    setSendet(false);
    setMeldung(fehler);
    if (!fehler) { setFrage(null); setEingabe(""); setRuf(false); }
  };

  const letzterText = !letzter ? "" : letztesQuadrat && letzter === letztesQuadrat
    ? (letzter.verfallen ? (letzter.eingabe === undefined ? "Da war ein Quadrat, aber ohne „Quadrat!“ gibt es keine Punkte. " : "Die Fläche stimmt nicht, die Punkte verfallen. ") : `${wer(letzter.sitz)} ${letzter.sitz === sitz ? "hast" : "hat"} ein Quadrat gebaut. `)
    : `${wer(letzter.sitz)} ${letzter.sitz === sitz ? "hast" : "hat"} ${koord(letzter.x, letzter.y)} gesetzt. `;
  const gleichstand = stand.punkte[0] === stand.punkte[1] ? " Bei Gleichstand gewinnt, wer nicht angefangen hat." : "";
  const status: { art: string; text: string } = sieger !== null
    ? (sieger === sitz ? { art: "gut", text: `Gewonnen! ${stand.punkte[sitz]} zu ${stand.punkte[andererSitz]} Punkten.${gleichstand}` } : { art: "info", text: `${gross(gegner)} hat gewonnen, ${stand.punkte[andererSitz]} zu ${stand.punkte[sitz]} Punkten.${gleichstand}` })
    : amZug !== sitz ? { art: "info", text: `${gross(gegner)} ist dran …` }
      : meldung ? { art: "falsch", text: meldung }
        : frage ? { art: "dran", text: `Du setzt ${koord(frage.x, frage.y)}. Wie groß ist das Quadrat? Bei mehreren Quadraten zählst du die Flächen zusammen.` }
        : ruf ? { art: "dran", text: "Tippe den Punkt an, der dein Quadrat vollendet." }
          : { art: "dran", text: `${letzterText}Du bist dran. Tippe einen freien Punkt an.` };

  // Punkte-Verlauf als Rechnung: nur Züge, die ein Quadrat vollenden
  const laufend: [number, number] = [0, 0];
  const zeilen = stand.verlauf.flatMap((z, i) => {
    const vorher = laufend[z.sitz];
    const plus = z.quadrate.map((q) => q.flaeche);
    if (!z.verfallen) laufend[z.sitz] += plus.reduce((a, b) => a + b, 0);
    return plus.length ? [{ i, z, text: z.verfallen ? `Fläche falsch oder nicht gemeldet, die Punkte verfallen. Es bleiben ${vorher}.` : punkteRechnung(vorher, plus) }] : [];
  });

  return (
    <div className="sq">
      <p className={"spiel-status " + status.art} role="status" aria-live="polite">{status.text}</p>
      <div className="sq-spiel">
      <div className="sq-gitter" ref={gitter}>
        <svg viewBox={`0 0 ${breite} ${breite}`} role="group" aria-label={`Gitter mit ${n} mal ${n} Punkten`}>
          <rect x={2} y={2} width={breite - 4} height={breite - 4} rx={26} className="holz" />
          {Array.from({ length: n }, (_, i) => (
            <g key={i}>
              <line x1={px(0)} x2={px(n - 1)} y1={py(i)} y2={py(i)} className="linie" />
              <line x1={px(i)} x2={px(i)} y1={py(0)} y2={py(n - 1)} className="linie" />
              <text x={px(i)} y={breite - 12} className="achse">{i}</text>
              <text x={14} y={py(i) + 5} className="achse">{i}</text>
            </g>
          ))}
          {stand.verlauf.map((z, k) => z.quadrate.map((q, j) => (
            <polygon key={`${k}-${j}`} pathLength={1} points={q.ecken.map(([x, y]) => `${px(x)},${py(y)}`).join(" ")} className={`quadrat ${z.sitz === sitz ? "ich" : "andere"}${z === letztesQuadrat ? " spannt" : " alt"}`} />
          )))}
          {schraeg && <Rahmen key={stand.verlauf.indexOf(letztesQuadrat)} q={schraeg} px={px} py={py} />}
          {Array.from({ length: n * n }, (_, k) => k).map((k) => {
            const x = k % n, y = Math.floor(k / n);
            const b = stand.felder[k];
            const frei = b === null && sieger === null;
            return (
              <g key={k} className={"stelle" + (frei && ichDran ? " frei" : "")} {...tippen(() => void setzen(x, y))} role="button" tabIndex={frei ? 0 : -1}
                aria-label={b === null ? `Punkt ${koord(x, y)}, frei` : `Punkt ${koord(x, y)}, ${b === sitz ? "deiner" : `von ${gegner}`}`}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); void setzen(x, y); } }}>
                <circle cx={px(x)} cy={py(y)} r={ABSTAND * 0.42} className="treffer" />
                {b === null && <><circle cx={px(x)} cy={py(y)} r={9} className="leer" /><circle cx={px(x) - 2.5} cy={py(y) - 2.5} r={3} className="glanz" /></>}
                {b === sitz && <circle cx={px(x)} cy={py(y)} r={15} className="ich" />}
                {b !== null && b !== sitz && <rect x={px(x) - 13} y={py(y) - 13} width={26} height={26} transform={`rotate(45 ${px(x)} ${py(y)})`} className="andere" />}
                {letzter && letzter.x === x && letzter.y === y && <circle cx={px(x)} cy={py(y)} r={23} className="neu" />}
                {frage && frage.x === x && frage.y === y && b === null && <circle cx={px(x)} cy={py(y)} r={14} className="ich waehlt" />}
              </g>
            );
          })}
          {schraeg && <Katheten key={"k" + stand.verlauf.indexOf(letztesQuadrat)} q={schraeg} px={px} py={py} />}
        </svg>
      </div>
      <div className="sq-seite">
        <div ref={zaehler}><Rennen ich={stand.punkte[sitz]} andere={stand.punkte[andererSitz]} ziel={stand.ziel} nameAndere={gross(gegner)} /></div>
        <p className="sq-ziel">Ziel: {stand.ziel} Punkte. Du hast Kreise, {gegner === "die App" ? "die App hat" : `${gegner} hat`} Rauten.</p>
        {sieger === null && (
          <button type="button" className={"sq-ruf" + (ruf ? " an" : "")} aria-pressed={ruf} disabled={!ichDran} onClick={() => { setRuf(!ruf); setFrage(null); setEingabe(""); setMeldung(null); }}>
            Quadrat!
          </button>
        )}
        {ruf && sieger === null && (
          <form className="sq-frage" onSubmit={(e) => { e.preventDefault(); void flaecheSenden(); }}>
            <Tastenfeld wert={eingabe} setze={setEingabe} komma={false} aus={!frage || !ichDran} beschriftung="Fläche in Kästchen" platzhalter="Fläche" onEnter={() => void flaecheSenden()} />
            <button type="submit" className="button primary" disabled={sendet || !frage || !ichDran || eingabe === ""}>Punkt setzen</button>
          </form>
        )}
        {letztesQuadrat && <LetztesQuadrat z={letztesQuadrat} name={letztesQuadrat.sitz === sitz ? "Dein letztes Quadrat" : gegner === "die App" ? "Das letzte Quadrat der App" : `Das letzte Quadrat von ${gegner}`} her={stand.verlauf.length - 1 - stand.verlauf.indexOf(letztesQuadrat)} />}
        {zeilen.length > 0 && (
          <Tipp titel="Punkteverlauf">
            <ol className="sq-verlauf" aria-label="Punkte der Quadrate">
              {zeilen.map(({ i, z, text }) => (
                <li key={i} className={z.sitz === sitz ? "ich" : "andere"}><span>{wer(z.sitz)}</span> {text}</li>
              ))}
            </ol>
          </Tipp>
        )}
      </div>
      </div>
    </div>
  );
}

/** das große gerade Quadrat um ein schräges: vier gleiche rechtwinklige Dreiecke in den Ecken, Katheten a und b */
function Rahmen({ q, px, py }: { q: Quadrat; px: (x: number) => number; py: (y: number) => number }) {
  if (q.b === 0) return null;
  const xs = q.ecken.map((e) => e[0]), ys = q.ecken.map((e) => e[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), s = q.a + q.b;
  // Ecken des großen Quadrats, jeweils mit den zwei anliegenden Ecken des schrägen Quadrats
  const [e0, e1, e2, e3] = q.ecken;
  const dreiecke: [number, number][][] = [[[x0 + s, y0], e1, e0], [[x0 + s, y0 + s], e2, e1], [[x0, y0 + s], e3, e2], [[x0, y0], e0, e3]];
  const punkte = (l: [number, number][]) => l.map(([x, y]) => `${px(x)},${py(y)}`).join(" ");
  return (
    <g aria-hidden="true" className="rahmen">
      {dreiecke.map((d, i) => <polygon key={i} points={punkte(d)} className="eck" />)}
      <rect x={px(x0)} y={py(y0 + s)} width={px(x0 + s) - px(x0)} height={py(y0) - py(y0 + s)} className="gross" />
    </g>
  );
}

/** Kathetenlängen als Schilder innerhalb des großen Quadrats (über den Steinen), damit sie nie neben den Achsenzahlen stehen */
function Katheten({ q, px, py }: { q: Quadrat; px: (x: number) => number; py: (y: number) => number }) {
  const x0 = Math.min(...q.ecken.map((e) => e[0])), y0 = Math.min(...q.ecken.map((e) => e[1]));
  const ecke = q.ecken[0][0];
  const schild = (von: number, bis: number, zahl: number) => (
    <g transform={`translate(${(px(von) + px(bis)) / 2} ${py(y0) - 29})`}>
      <rect x={-15} y={-13} width={30} height={26} rx={8} />
      <text y={7}>{zahl}</text>
    </g>
  );
  return (
    <g aria-hidden="true" className="katheten">
      {schild(x0, ecke, q.b)}
      {schild(ecke, x0 + q.a + q.b, q.a)}
    </g>
  );
}

function LetztesQuadrat({ z, name, her }: { z: QuadratSchritt; name: string; her: number }) {
  return (
    <div className="sq-letztes">
      {her > 0 && <p className="klein">Vor {her} {her === 1 ? "Zug" : "Zügen"}:</p>}
      <p className="gross">{z.quadrate.length > 1 ? name.replace("Dein letztes Quadrat", "Deine letzten Quadrate").replace("Das letzte Quadrat", "Die letzten Quadrate") : name}</p>
      {z.quadrate.map((q, j) => (
        <div key={j}>
          <p>{q.b === 0 ? `Eine Seite ist ${q.a} lang, das Quadrat steht gerade.` : `Eine Seite geht ${q.a} nach rechts und ${q.b} nach oben.`}</p>
          <p>Seitenlänge {seitenText(q.a, q.b)}</p>
          {q.b > 0 && j === z.quadrate.findIndex((x) => x.b > 0) && (
            <div className="sq-beweis">
              <p>Großes Quadrat minus vier Ecken:</p>
              <p>({q.a} + {q.b})² − 4 · ({q.a} · {q.b} : 2) = {(q.a + q.b) ** 2} − {2 * q.a * q.b} = {q.flaeche}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
