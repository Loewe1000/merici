// Fächerstreifen eines Kindes (Paket 11, Plan 8.3 A): je Fach eine Karte mit Zustand, Aufgaben (zugewiesen und frei getrennt), Kurs-Level (nie
// zu den Aufgaben addiert), „sicher: x von y geübten“ (nie gegen den Katalog), den drei zuletzt geübten Kapiteln, Wochenziel und Hausaufgaben.
import { fachName } from "../../shared/konto-types";
import type { KindFachZeile } from "../../shared/kennzahlen";
import { hausaufgabenText, statusHinweis, zustandSymbol, zustandText } from "./text";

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
  const geuebt = k ? k.kapitel.filter((c) => c.geuebt > 0).slice(0, 3) : [];
  return (
    <section className={"ue-karte" + (f.status === "nicht-erreichbar" ? " ausgefallen" : "")} aria-labelledby={`ue-fach-${f.fach}`}>
      <h3 id={`ue-fach-${f.fach}`}>{fachName(f.fach)}</h3>
      {problem && f.status !== "keine-daten" && <p className="ue-teil" role="status">{problem}</p>}
      {!k ? (
        <p className="muted">{f.status === "ok" || f.status === "keine-daten" ? `Noch keine Zahlen in ${fachName(f.fach)}: Das Kind ist dort noch nicht angemeldet oder nicht verknüpft.` : "Zahlen fehlen."}</p>
      ) : (
        <>
          <p className="ue-zustand"><span aria-hidden="true">{zustandSymbol(f.zustand)}</span> {zustandText(f.zustand, f.ruhigSeit)}</p>
          {f.zustand === "nicht-im-einsatz" ? null : (
            <dl className="ue-werte">
              <div><dt>Aufgaben zugewiesen</dt><dd>{k.aufgaben.zugewiesen}</dd></div>
              <div><dt>Aufgaben selbst gewählt</dt><dd>{k.aufgaben.frei}</dd></div>
              {(k.lerneinheiten.kursLevel > 0 || k.kurse) && <div><dt>Kurs-Level</dt><dd>{k.kurse?.levelGesamt != null ? `${k.kurse.levelGeloest} von ${k.kurse.levelGesamt}` : k.lerneinheiten.kursLevel}</dd></div>}
              <div><dt>sicher</dt><dd>{k.themen.sicher} von {k.themen.geuebt} geübten Themen</dd></div>
              <div><dt>Wochenziel diese Woche</dt><dd>{k.wochenziel.ziel > 0 ? `${k.wochenziel.erreicht} von ${k.wochenziel.ziel}` : "keines"}{k.wochenziel.serie > 1 ? `, Serie ${k.wochenziel.serie} Wochen` : ""}</dd></div>
              <div><dt>Hausaufgaben</dt><dd>{hausaufgabenText(k.hausaufgaben)}{k.hausaufgaben.laufend > 0 ? `, ${k.hausaufgaben.laufend} offen` : ""}</dd></div>
            </dl>
          )}
          {geuebt.length > 0 && (
            <div className="ue-kapitel-kurz">
              <span className="ue-klein">geübte Kapitel</span>
              <ul>{geuebt.map((c) => <li key={c.schluessel}>{c.titel}</li>)}</ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
