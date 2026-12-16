// Das Klassenblatt für den Elternabend (Paket 18, F2) am Bildschirm, mit zwei Feldern. Gedruckt wird ein PDF vom Server mit demselben Aufbau, genau eine Seite A4
// hoch (server/kennzahlen/druck-daten.ts, typst/uebersicht-elternabend.typ).
// Für Eltern geschrieben, ohne Namen, ohne Vergleich der Fächer. Der Server liefert nur Stufen, hier stehen die Worte dazu. Ohne Laden (Render-Tests).
import { useId } from "react";
import type { ElternabendAntwort } from "../../shared/kennzahlen";
import { fachName } from "../../shared/konto-types";
import { TextFeld } from "./BogenBlatt";
import { fehltSatz } from "./bogen-logik";
import { WochenDiagramm, WochenLegende } from "./charts";
import {
  BALKEN_SATZ, OHNE_KAPITEL_SATZ, STUFEN, UEBERSCHRIFT_MAX_ZEICHEN, UNTERSTUETZEN_TITEL, ausgefalleneFaecher, blattLegende, elternabendTitel, geuebtSatz, stufenHoehe, ueberschriftVon,
  unterstuetzenVon, verlaufLaeuft, type ElternabendTexte,
} from "./elternabend-logik";
import { FUSSZEILE, datumVoll, klassenAnzeige } from "./text";

export function ElternabendBlatt({ antwort, texte, bearbeiten }: {
  antwort: ElternabendAntwort;
  texte: ElternabendTexte;
  bearbeiten: { ueberschrift: (text: string) => void; unterstuetzen: (text: string) => void };
}) {
  const id = useId();
  const { klasse, zeitraum, heute, uebung } = antwort;
  return (
    <article className="gb-blatt ea-blatt" aria-label={elternabendTitel(klassenAnzeige(klasse.name, klasse.jahrgang))}>
      <header className="gb-kopf">
        <div className="ea-titel">
          <p className="gb-art">{elternabendTitel(klassenAnzeige(klasse.name, klasse.jahrgang))}</p>
          <label className="sr-only" htmlFor={id}>Überschrift</label>
          <input id={id} type="text" className="ea-ueberschrift" maxLength={UEBERSCHRIFT_MAX_ZEICHEN} value={ueberschriftVon(texte)} onChange={(e) => bearbeiten.ueberschrift(e.target.value)} />
        </div>
        <dl>
          {zeitraum && <div><dt>Zeitraum</dt><dd>{datumVoll(zeitraum.von)} bis {datumVoll(zeitraum.bis)}</dd></div>}
          <div><dt>Stand</dt><dd>{datumVoll(antwort.stand)}</dd></div>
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
              punkte={f.verlauf.map((w) => ({ ab: w.ab, wert: stufenHoehe(w.stufe), ferien: w.ferien }))} max={STUFEN.length - 1} stufen={STUFEN} blatt einheit="" titel={`${fachName(f.fach)}, Kinder mit Übung je Woche`}
              hoch={54} laufend={verlaufLaeuft(f.verlauf, heute)}
            />
          </div>
          {f.kapitel.length > 0
            ? <div className="ea-kapitel"><strong>Daran wurde geübt</strong><ul>{f.kapitel.map((k) => <li key={k}>{k}</li>)}</ul></div>
            : <p className="ea-kapitel">{OHNE_KAPITEL_SATZ}</p>}
        </section>
      ))}
      <div className="ea-legende">
        <p className="gb-klein">{BALKEN_SATZ}</p>
        <WochenLegende {...blattLegende(antwort)} blatt />
      </div>
      <TextFeld titel={UNTERSTUETZEN_TITEL} hinweis="Ohne Text steht dieser Block nicht auf dem Blatt." wert={unterstuetzenVon(texte)} aendern={bearbeiten.unterstuetzen} />
      <footer className="gb-fuss">{FUSSZEILE}</footer>
    </article>
  );
}
