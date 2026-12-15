// Fächerstreifen eines Kindes (Paket 11, Plan 8.3 A): je Fach eine Karte mit Zustand, Aufgaben (zugewiesen und frei getrennt), Kurs-Level (nie
// zu den Aufgaben addiert), Wochenziel. „Sicher“ und Hausaufgaben stehen nur in den Tabellen der Kind-Ansicht (eine Quelle für jede Zahl).
import { fachName } from "../../shared/konto-types";
import type { KindFachZeile } from "../../shared/kennzahlen";
import { statusHinweis, zustandSymbol, zustandText } from "./text";

export function FaecherStreifen({ faecher }: { faecher: readonly KindFachZeile[] }) {
  return (
    <ul className="ue-streifen" aria-label="Die Fächer des Kindes">
      {faecher.map((f) => <li key={f.fach} className={!f.kennzahlen && (f.status === "ok" || f.status === "keine-daten") ? "leer" : ""}><FachKarte zeile={f} /></li>)}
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
        <p className="ue-leer-text">{f.status === "ok" || f.status === "keine-daten" ? <><span aria-hidden="true" className="ue-sym">–</span> Kein Konto gefunden. Falls das Kind in {fachName(f.fach)} übt, könnte es dort unter anderem Namen angemeldet sein.</> : "Zahlen fehlen."}</p>
      ) : (
        <>
          <p className={"ue-zustand " + f.zustand}><span aria-hidden="true" className="ue-sym">{zustandSymbol(f.zustand)}</span> {zustandText(f.zustand, f.ruhigSeit)}</p>
          {f.zustand === "nicht-im-einsatz" ? null : (
            <dl className="ue-werte">
              <div><dt>Aufgaben zugewiesen</dt><dd>{k.aufgaben.zugewiesen}</dd></div>
              <div><dt>Aufgaben selbst gewählt</dt><dd>{k.aufgaben.frei}</dd></div>
              {(k.lerneinheiten.kursLevel > 0 || k.kurse) && <div><dt>Kurs-Level</dt><dd>{k.kurse?.levelGesamt != null ? `${k.kurse.levelGeloest} von ${k.kurse.levelGesamt}` : k.lerneinheiten.kursLevel}</dd></div>}
              <div><dt>Wochenziel diese Woche</dt><dd>{k.wochenziel.ziel > 0 ? `${k.wochenziel.erreicht} von ${k.wochenziel.ziel} Übungstagen` : "keines"}</dd></div>
              {k.wochenziel.serie > 1 && <div><dt>Serie</dt><dd>{k.wochenziel.serie} Wochen</dd></div>}
            </dl>
          )}
        </>
      )}
    </section>
  );
}
