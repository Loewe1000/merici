// Fächerstreifen eines Kindes (Paket 11, Plan 8.3 A): je Fach eine Karte mit Zustand, Aufgaben (zugewiesen und frei getrennt), Kurs-Level (nie
// zu den Aufgaben addiert), Wochenziel. „Sicher“ und Hausaufgaben stehen nur in den Tabellen der Kind-Ansicht (eine Quelle für jede Zahl).
import { fachName } from "../../shared/konto-types";
import type { KindFachZeile } from "../../shared/kennzahlen";
import { fachOhneZahlen, fachWerte } from "./kind-logik";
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
  const werte = fachWerte(f);
  const problem = statusHinweis(f.fach, f.status);
  return (
    <section className={"ue-karte" + (f.status === "nicht-erreichbar" ? " ausgefallen" : "") + (!k ? " leer" : "")} aria-labelledby={`ue-fach-${f.fach}`}>
      <h3 id={`ue-fach-${f.fach}`}>{fachName(f.fach)}</h3>
      {problem && f.status !== "keine-daten" && <p className="ue-teil" role="status">{problem}</p>}
      {!k ? (
        <p className="ue-leer-text">{fachOhneZahlen(f)}</p>
      ) : (
        <>
          <p className={"ue-zustand " + f.zustand}><span aria-hidden="true" className="ue-sym">{zustandSymbol(f.zustand)}</span> {zustandText(f.zustand, f.ruhigSeit)}</p>
          {werte.length > 0 && <dl className="ue-werte">{werte.map(([was, wert]) => <div key={was}><dt>{was}</dt><dd>{wert}</dd></div>)}</dl>}
        </>
      )}
    </section>
  );
}
