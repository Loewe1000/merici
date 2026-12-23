// Brett für „Schräge Quadrate“: Gitter mit Punkten zum Antippen. Ein vollendetes Quadrat wird gezeichnet, dazu das
// rechtwinklige Dreieck mit den Katheten a und b (Satz des Pythagoras) und die Rechnung für Seitenlänge und Fläche.
import { useState } from "react";
import type { Partie } from "@schule/kern/src/ui/spiele/partie";
import { Knopfleiste, Tipp } from "./runden";
import { feldIndex, koord, punkteRechnung, seitenText, type Quadrat, type QuadratSchritt, type QuadratStand, type QuadratZug } from "../schraege-quadrate";
import { tippen } from "@schule/kern/src/ui/spiele/tippen";
import "./schraege-quadrate.css";

const ABSTAND = 80;
const RAND = 46;
const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function QuadratBrett({ partie }: { partie: Partie<QuadratStand, QuadratZug> }) {
  const { stand, sitz, amZug, sieger, gegner } = partie;
  const [meldung, setMeldung] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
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
  const wer = (s: number) => (s === sitz ? "Du" : gross(gegner));

  const setzen = async (x: number, y: number) => {
    if (sieger !== null || sendet) return;
    if (amZug !== sitz) return;
    if (stand.felder[feldIndex(n, x, y)] === null) { setFrage({ x, y }); setMeldung(null); return; }
    // besetzt: die Regeln antworten mit der Meldung
    setFrage(null);
    setMeldung(await partie.zug({ x, y }));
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
    if (!fehler) { setFrage(null); setEingabe(""); }
  };

  const letzterText = !letzter ? "" : letztesQuadrat && letzter === letztesQuadrat
    ? (letzter.verfallen ? `${wer(letzter.sitz)}: Die Fläche stimmt nicht, die Punkte verfallen. ` : `${wer(letzter.sitz)} ${letzter.sitz === sitz ? "hast" : "hat"} ein Quadrat gebaut. `)
    : `${wer(letzter.sitz)} ${letzter.sitz === sitz ? "hast" : "hat"} ${koord(letzter.x, letzter.y)} gesetzt. `;
  const gleichstand = stand.punkte[0] === stand.punkte[1] ? " Bei Gleichstand gewinnt, wer nicht angefangen hat." : "";
  const status: { art: string; text: string } = sieger !== null
    ? (sieger === sitz ? { art: "gut", text: `Gewonnen! ${stand.punkte[sitz]} zu ${stand.punkte[andererSitz]} Punkten.${gleichstand}` } : { art: "info", text: `${gross(gegner)} hat gewonnen, ${stand.punkte[andererSitz]} zu ${stand.punkte[sitz]} Punkten.${gleichstand}` })
    : amZug !== sitz ? { art: "info", text: `${gross(gegner)} ist dran …` }
      : meldung ? { art: "falsch", text: meldung }
        : frage ? { art: "dran", text: `Du setzt ${koord(frage.x, frage.y)}. Entsteht ein Quadrat? Dann trage seine Fläche ein, bei mehreren Quadraten die Summe ihrer Flächen. Sonst lass das Feld leer.` }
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
      <div className="sq-punkte">
        <div className="ich"><span>Du (Kreise)</span><strong>{stand.punkte[sitz]}</strong></div>
        <div className="andere"><span>{gross(gegner)} (Rauten)</span><strong>{stand.punkte[andererSitz]}</strong></div>
        <div><span>Ziel</span><strong>{stand.ziel}</strong></div>
      </div>
      <div className="sq-gitter">
        <svg viewBox={`0 0 ${breite} ${breite}`} role="group" aria-label={`Gitter mit ${n} mal ${n} Punkten`}>
          {Array.from({ length: n }, (_, i) => (
            <g key={i}>
              <line x1={px(0)} x2={px(n - 1)} y1={py(i)} y2={py(i)} className="linie" />
              <line x1={px(i)} x2={px(i)} y1={py(0)} y2={py(n - 1)} className="linie" />
              <text x={px(i)} y={breite - 12} className="achse">{i}</text>
              <text x={14} y={py(i) + 5} className="achse">{i}</text>
            </g>
          ))}
          {stand.verlauf.map((z, k) => z.quadrate.map((q, j) => (
            <polygon key={`${k}-${j}`} points={q.ecken.map(([x, y]) => `${px(x)},${py(y)}`).join(" ")} className={`quadrat ${z.sitz === sitz ? "ich" : "andere"}${z === letztesQuadrat ? "" : " alt"}`} />
          )))}
          {letztesQuadrat?.quadrate.map((q, j) => <Dreieck key={j} q={q} px={px} py={py} />)}
          {Array.from({ length: n * n }, (_, k) => k).map((k) => {
            const x = k % n, y = Math.floor(k / n);
            const b = stand.felder[k];
            const frei = b === null && sieger === null;
            return (
              <g key={k} className={"stelle" + (frei && ichDran ? " frei" : "")} {...tippen(() => void setzen(x, y))} role="button" tabIndex={frei ? 0 : -1}
                aria-label={b === null ? `Punkt ${koord(x, y)}, frei` : `Punkt ${koord(x, y)}, ${b === sitz ? "deiner" : `von ${gegner}`}`}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); void setzen(x, y); } }}>
                <circle cx={px(x)} cy={py(y)} r={ABSTAND * 0.42} className="treffer" />
                {b === null && <circle cx={px(x)} cy={py(y)} r={6} className="leer" />}
                {b === sitz && <circle cx={px(x)} cy={py(y)} r={15} className="ich" />}
                {b !== null && b !== sitz && <rect x={px(x) - 13} y={py(y) - 13} width={26} height={26} transform={`rotate(45 ${px(x)} ${py(y)})`} className="andere" />}
                {letzter && letzter.x === x && letzter.y === y && <circle cx={px(x)} cy={py(y)} r={23} className="neu" />}
                {frage && frage.x === x && frage.y === y && b === null && <circle cx={px(x)} cy={py(y)} r={14} className="ich waehlt" />}
              </g>
            );
          })}
        </svg>
      </div>
      <form className="sq-frage" onSubmit={(e) => { e.preventDefault(); void flaecheSenden(); }}>
        <input type="text" inputMode="numeric" autoComplete="off" value={eingabe} onChange={(e) => setEingabe(e.target.value)} placeholder="Fläche" disabled={!frage || !ichDran} aria-label="Fläche in Kästchen, nur wenn ein Quadrat entsteht" />
        <Knopfleiste>
          <button type="button" className="button" disabled={!frage} onClick={() => { setFrage(null); setMeldung(null); }}>Anderen Punkt wählen</button>
          <button type="submit" className="button primary" disabled={sendet || !frage || !ichDran}>Punkt setzen</button>
        </Knopfleiste>
      </form>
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
  );
}

/** rechtwinkliges Dreieck an der ersten Seite des Quadrats: waagerecht a, senkrecht b, Hypotenuse = Quadratseite */
function Dreieck({ q, px, py }: { q: Quadrat; px: (x: number) => number; py: (y: number) => number }) {
  if (q.b === 0) return null;
  const [x0, y0] = q.ecken[0];
  const [x1, y1] = q.ecken[1];
  return (
    <g aria-hidden="true">
      <polyline points={`${px(x0)},${py(y0)} ${px(x1)},${py(y0)} ${px(x1)},${py(y1)}`} className="dreieck" />
      <text x={(px(x0) + px(x1)) / 2} y={py(y0) + 22} className="kathete">{q.a}</text>
      <text x={px(x1) + 16} y={(py(y0) + py(y1)) / 2 + 6} className="kathete">{q.b}</text>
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
        </div>
      ))}
    </div>
  );
}
