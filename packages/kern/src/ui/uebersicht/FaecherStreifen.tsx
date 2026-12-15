// Fächerstreifen eines Kindes (Paket 11, Plan 8.3 A): je Fach eine Karte mit Zustand, Aufgaben (zugewiesen und frei getrennt), Kurs-Level (nie
// zu den Aufgaben addiert), „sicher: x von y geübten“ (nie gegen den Katalog), den drei zuletzt geübten Kapiteln, Wochenziel und Hausaufgaben.
import { fachName } from "../../shared/konto-types";
import type { KindFachZeile } from "../../shared/kennzahlen";
import { statusHinweis, zustandSymbol, zustandText } from "./text";

export function FaecherStreifen({ faecher }: { faecher: readonly KindFachZeile[] }) {
  return (
    <ul className="ue-streifen" aria-label="Die Fächer des Kindes">
      {faecher.map((f) => <li key={f.fach}><FachKarte zeile={f} /></li>)}
    </ul>
  );
}

function FachKarte({ zeile: f }: { zeile: KindFachZeile }) {
  const k = f.kennzahlen;
  const problem = statusHinweis(f.fach, f.status);
  return (
    <section className={"ue-karte" + (f.status === "nicht-erreichbar" ? " ausgefallen" : "") + (!k ? " leer" : "")} aria-labelledby={`ue-fach-${f.fach}`}>
      <h3 id={`ue-fach-${f.fach}`}>{fachName(f.fach)}</h3>
      {problem && f.status !== "keine-daten" && <p className="ue-teil" role="status">{problem}</p>}
      {!k ? (
        <p className="muted">{f.status === "ok" || f.status === "keine-daten" ? `Keine Daten zu diesem Kind. Falls das Kind in ${fachName(f.fach)} übt, könnte es dort unter anderem Namen angemeldet sein.` : "Zahlen fehlen."}</p>
      ) : (
        <>
          <p className={"ue-zustand " + f.zustand}><span aria-hidden="true" className="ue-sym">{zustandSymbol(f.zustand)}</span> {zustandText(f.zustand, f.ruhigSeit)}</p>
          {f.zustand === "nicht-im-einsatz" ? null : (
            <dl className="ue-werte">
              <div><dt>Aufgaben zugewiesen</dt><dd>{k.aufgaben.zugewiesen}</dd></div>
              <div><dt>Aufgaben selbst gewählt</dt><dd>{k.aufgaben.frei}</dd></div>
              {(k.lerneinheiten.kursLevel > 0 || k.kurse) && <div><dt>Kurs-Level</dt><dd>{k.kurse?.levelGesamt != null ? `${k.kurse.levelGeloest} von ${k.kurse.levelGesamt}` : k.lerneinheiten.kursLevel}</dd></div>}
              <div><dt>Sicher</dt><dd>{k.themen.sicher} von {k.themen.geuebt} geübten Übungen</dd></div>
              <div><dt>Wochenziel</dt><dd>{k.wochenziel.ziel > 0 ? `${k.wochenziel.erreicht} von ${k.wochenziel.ziel} Übungstagen` : "keines"}</dd></div>
              {k.wochenziel.serie > 1 && <div><dt>Serie</dt><dd>{k.wochenziel.serie} Wochen</dd></div>}
            </dl>
          )}
        </>
      )}
    </section>
  );
}
