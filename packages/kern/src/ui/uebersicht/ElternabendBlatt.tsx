// Das Klassenblatt für den Elternabend (Paket 18, F2), genau eine Seite A4 hoch: derselbe Aufbau in der Vorschau (mit `bearbeiten`: zwei Felder) und im Druck.
// Für Eltern geschrieben, ohne Namen, ohne Vergleich der Fächer. Die Zahlen sind schon verdeckt, hier stehen nur die Worte dazu. Ohne Laden (Render-Tests).
import { useId } from "react";
import type { ElternabendAntwort } from "../../shared/kennzahlen";
import { fachName } from "../../shared/konto-types";
import { Block, TextFeld } from "./BogenBlatt";
import { fehltSatz, tagVon } from "./bogen-logik";
import { WochenDiagramm, WochenLegende } from "./charts";
import {
  STUFEN, STUFEN_SATZ, UEBERSCHRIFT_MAX_ZEICHEN, UNTERSTUETZEN_TITEL, VERDECKT_SATZ, ausgefalleneFaecher, elternabendTitel, gedruckteUeberschrift, geuebtSatz, stufenHoehe, ueberschriftVon,
  unterstuetzenVon, type ElternabendTexte,
} from "./elternabend-logik";
import { FUSSZEILE, datumKurz, klassenAnzeige, wocheLaeuft } from "./text";

const STUFEN_TEXTE = STUFEN.map((s) => s.text);

export function ElternabendBlatt({ antwort, texte, bearbeiten }: {
  antwort: ElternabendAntwort;
  texte: ElternabendTexte;
  bearbeiten?: { ueberschrift: (text: string) => void; unterstuetzen: (text: string) => void };
}) {
  const id = useId();
  const { klasse, zeitraum, heute, uebung } = antwort;
  const alleWochen = uebung.flatMap((f) => f.verlauf);
  const laeuft = (wochen: readonly { ab: string }[]) => wochen.length > 0 && wocheLaeuft(wochen[wochen.length - 1]!.ab, heute);
  const unterstuetzen = unterstuetzenVon(texte);
  return (
    <article className="gb-blatt ea-blatt" aria-label={elternabendTitel(klassenAnzeige(klasse.name, klasse.jahrgang))}>
      <header className="gb-kopf">
        <div className="ea-titel">
          <p className="gb-art">{elternabendTitel(klassenAnzeige(klasse.name, klasse.jahrgang))}</p>
          {bearbeiten
            ? <>
                <label className="sr-only" htmlFor={id}>Überschrift</label>
                <input id={id} type="text" className="ea-ueberschrift" maxLength={UEBERSCHRIFT_MAX_ZEICHEN} value={ueberschriftVon(texte)} onChange={(e) => bearbeiten.ueberschrift(e.target.value)} />
              </>
            : <h2>{gedruckteUeberschrift(texte)}</h2>}
        </div>
        <dl>
          {zeitraum && <div><dt>Zeitraum</dt><dd>{datumKurz(zeitraum.von, true)} bis {datumKurz(zeitraum.bis, true)}</dd></div>}
          <div><dt>Stand</dt><dd>{tagVon(antwort.stand)}</dd></div>
        </dl>
      </header>
      {ausgefalleneFaecher(antwort).map((f) => <p key={f} className="gb-hinweis">{fehltSatz(f)}</p>)}
      {uebung.map((f) => (
        <section key={f.fach} className="ea-fach" aria-label={fachName(f.fach)}>
          <div className="ea-fach-text">
            <h3>{fachName(f.fach)}</h3>
            <p>{geuebtSatz(f)}</p>
          </div>
          <div className="ea-verlauf">
            <p className="gb-klein">Kinder mit Übung je Woche</p>
            <WochenDiagramm
              punkte={f.verlauf.map((w) => ({ ab: w.ab, wert: stufenHoehe(w.stufe), ferien: w.ferien }))} max={STUFEN.length - 1} stufen={STUFEN_TEXTE} einheit="" titel={`${fachName(f.fach)}, Kinder mit Übung je Woche`}
              hoch={36} laufend={laeuft(f.verlauf)} breite={bearbeiten ? undefined : 440}
            />
          </div>
          {f.kapitel.length > 0
            ? <div className="ea-kapitel"><strong>Daran wurde geübt</strong><ul>{f.kapitel.map((k) => <li key={k}>{k}</li>)}</ul></div>
            : <p className="ea-kapitel">Noch an keinem Kapitel haben mindestens 5 Kinder geübt.</p>}
        </section>
      ))}
      <div className="ea-legende">
        <p className="gb-klein">{STUFEN_SATZ} {VERDECKT_SATZ}</p>
        <WochenLegende ferien={alleWochen.some((w) => w.ferien && w.stufe === "keine")} laufend={uebung.some((f) => laeuft(f.verlauf))} />
      </div>
      {bearbeiten
        ? <TextFeld titel={UNTERSTUETZEN_TITEL} hinweis="Ohne Text steht dieser Block nicht auf dem Blatt." wert={unterstuetzen} aendern={bearbeiten.unterstuetzen} />
        : unterstuetzen.trim() && <Block titel={UNTERSTUETZEN_TITEL} zusammen><p className="gb-text">{unterstuetzen.trim()}</p></Block>}
      <footer className="gb-fuss">{FUSSZEILE}</footer>
    </article>
  );
}
