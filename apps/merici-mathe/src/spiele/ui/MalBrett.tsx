// Brett für „Mal-Tausend“ (Kl. 10, Kap. 3): große Zahl, Balken (logarithmisch bis zum Ziel), Knöpfe „· 2 … · 9“, Rechnungen
// darunter. Nach dem Spiel führt eine Entdeckung zum Rückwärtsdenken: ab welcher Zahl gewinnt man sofort, welche hinterlässt man.
import { useState } from "react";
import type { Partie } from "@schule/kern/src/ui/spiele/partie";
import { leseZahl, zahl } from "./runden";
import { sichereUntergrenze, sofortGrenze, verlierZahlen, zugRechnung, type MalStand, type MalZug } from "../maltausend";
import "./maltausend.css";

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function MalBrett({ partie }: { partie: Partie<MalStand, MalZug> }) {
  const { stand, sitz, amZug, sieger, gegner } = partie;
  const [meldung, setMeldung] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
  const ichDran = amZug === sitz && !sendet;
  const anteil = Math.min(1, Math.log(Math.max(1, stand.zahl)) / Math.log(stand.ziel));

  const ziehen = async (mal: number) => {
    if (sieger !== null || sendet) return;
    if (amZug !== sitz) return;
    setSendet(true);
    const fehler = await partie.zug({ mal });
    setSendet(false);
    setMeldung(fehler);
  };

  const status: { art: string; text: string } = sieger !== null
    ? (sieger === sitz ? { art: "gut", text: `Gewonnen! Du hast ${zahl(stand.zahl)} erreicht.` } : { art: "info", text: `${gross(gegner)} hat ${zahl(stand.zahl)} erreicht.` })
    : meldung ? { art: "falsch", text: meldung }
      : amZug === sitz ? { art: "dran", text: `Du bist dran. Mit welcher Zahl multiplizierst du ${zahl(stand.zahl)}?` }
        : { art: "info", text: `${gross(gegner)} ist dran …` };

  return (
    <div className="mt">
      <p className={"spiel-status " + status.art} role="status" aria-live="polite">{status.text}</p>
      <div className="mt-zahl">
        <strong aria-label={`Aktuelle Zahl: ${stand.zahl}`}>{zahl(stand.zahl)}</strong>
        <span>Ziel: mindestens {zahl(stand.ziel)}</span>
      </div>
      <div className="mt-balken" role="img" aria-label={`Fortschritt zum Ziel ${stand.ziel}, auf einer Skala, die bei jeder Verdopplung gleich viel weiterrückt`}>
        <i style={{ width: `${Math.max(2, anteil * 100)}%` }} />
        <span className="mt-ziel">{zahl(stand.ziel)}</span>
      </div>
      <div className="mt-knoepfe" role="group" aria-label="Womit multiplizierst du?">
        {stand.faktoren.map((f) => (
          <button key={f} type="button" disabled={!ichDran} onClick={() => void ziehen(f)} aria-label={`mal ${f}, ergibt ${stand.zahl * f}`}>· {f}</button>
        ))}
      </div>
      {stand.verlauf.length > 0 && (
        <ol className="spiel-verlauf">
          {stand.verlauf.map((z, i) => (
            <li key={i} className={z.sitz === sitz ? "ich" : "andere"}><span>{z.sitz === sitz ? "Du" : gross(gegner)}</span> {zugRechnung({ ...z, von: z.von })}</li>
          ))}
        </ol>
      )}
      {sieger !== null && <Entdeckung stand={stand} />}
    </div>
  );
}

/** Nach dem Spiel: Rückwärtsdenken und Wachstum in vier Fragen nacheinander, dann die Zonen der sicheren Zahlen */
function Entdeckung({ stand }: { stand: MalStand }) {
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
  const zonen: [number, number][] = [];
  for (let n = 1, von = -1; n < stand.ziel; n++) {
    if (verliert[n] && von < 0) von = n;
    if (von >= 0 && (!verliert[n] || n === stand.ziel - 1)) { zonen.push([von, verliert[n] ? n : n - 1]); von = -1; }
  }
  const startFaktoren = stand.faktoren.filter((x) => verliert[stand.start * x]);

  return (
    <section className="mt-entdeckung" aria-label="Das Geheimnis der sicheren Zahlen">
      <h3>Das Geheimnis der sicheren Zahlen</h3>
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
          <div className="sm-eingabe">
            <input inputMode="numeric" aria-label={f.label} value={text} onChange={(e) => { setText(e.target.value); setGeprueft(false); }} onKeyDown={(e) => { if (e.key === "Enter") setGeprueft(true); }} />
            <button type="button" className="button secondary sm-knopf" onClick={() => setGeprueft(true)}>Prüfen</button>
            {ok && <button type="button" className="button primary sm-knopf" onClick={weiter}>{schritt === fragen.length - 1 ? "Fertig" : "Weiter"}</button>}
          </div>
          {geprueft && !ok && <p className="spiel-antwort nein">{wert == null ? "Gib eine ganze Zahl ein." : f.hinweis}</p>}
          {ok && <p className="spiel-antwort ja">Richtig.</p>}
        </>
      )}
      {fertig && <p className="spiel-antwort">So wächst eine Zahl, wenn man immer mit demselben Faktor rechnet. Mit {max} geht es viel schneller als mit 2. Das ist exponentielles Wachstum. Probiere eine andere Variante.</p>}
    </section>
  );
}
