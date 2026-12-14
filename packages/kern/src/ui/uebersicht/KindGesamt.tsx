// „Kind über alle Fächer“ (Paket 11, Plan 8.3 A): Kopf, Kacheln, Fächerstreifen, Kapitel je Fach, Stärken und Lücken, Hausaufgaben, Verlauf.
// Aufgaben und Kurs-Level stehen getrennt und werden nie addiert. Kein Rang, kein Vergleich, keine Übungszeit. Druck: Gesprächsbogen quer (Browser-Druck).
import { Printer } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import type { KindGesamt } from "../../shared/kennzahlen";
import { uebersichtApi } from "../../uebersicht-api";
import { ErrorBox, Loading } from "../common";
import { PageHead } from "../layout";
import { VerlaufReihe } from "./charts";
import { FaecherStreifen } from "./FaecherStreifen";
import { uebersichtHref } from "./adressen";
import { FUSSZEILE, HINWEISE_UNVOLLSTAENDIG, datumKurz, faecherText, fehlerText, hausaufgabenText, standText, teilstatus } from "./text";
import { Abschnitt } from "./Abschnitt";
import { Anmeldehinweis } from "./Anmeldehinweis";
import { useAnsicht } from "./useAnsicht";
import "./uebersicht.css";

export function KindGesamtAnsicht({ personId, nurFach, rueckKlasse }: { personId: string | null; nurFach: { fach: string; userId: string } | null; rueckKlasse?: string | null }) {
  const schluessel = personId ? `kind:${personId}` : `kind-fach:${nurFach?.fach}:${nurFach?.userId}`;
  const { daten, fehler, rechnet, neuLaden } = useAnsicht<KindGesamt>(
    (nachfrage, signal) => (personId ? uebersichtApi.kind(personId, nachfrage, signal) : uebersichtApi.kindEinesFachs(nurFach!.fach, nurFach!.userId, nachfrage, signal)),
    (k) => k.faecher,
    schluessel,
  );
  /** Der Klick zählt im Zugriffsprotokoll (Art „druck“, Gegenstand wie beim Öffnen), danach öffnet sich der Druckdialog */
  const druck = () => {
    void uebersichtApi.druck(personId ? { gegenstand: "kind", personId } : { gegenstand: "kind-fach", fach: nurFach!.fach, userId: nurFach!.userId });
    window.print();
  };
  const crumbs = [{ label: "Alle Fächer", href: uebersichtHref.start() }, ...(rueckKlasse ? [{ label: "Klasse", href: uebersichtHref.klasse(rueckKlasse) }] : [])];
  if (fehler) {
    return (
      <div className="ue-seite">
        <PageHead crumbs={crumbs} title="Kind über alle Fächer" />
        {fehler === "anmeldung" ? <Anmeldehinweis /> : <ErrorBox message={fehlerText(fehler)} onRetry={fehler === "nicht-erreichbar" || fehler === "sonst" ? neuLaden : undefined} />}
      </div>
    );
  }
  if (!daten) return <div className="ue-seite"><PageHead crumbs={crumbs} title="Kind über alle Fächer" /><Loading text="Die Fächer werden gefragt …" /></div>;
  const k = daten;
  const probleme = teilstatus(k.faecher);
  const mitDaten = k.faecher.filter((f) => f.kennzahlen);
  return (
    <div className="ue-seite ue-kind">
      <PageHead
        crumbs={crumbs}
        title={`${k.name || "Kind"} über alle Fächer`}
        meta={<>{standText(k.stand)}{k.nurFach ? `. Nur dieses Fach, nicht verknüpft: ${fachName(k.nurFach.fach)}.` : ""}</>}
        actions={<button type="button" className="button secondary no-print" onClick={druck}><Printer size={18} aria-hidden="true" /> Gesprächsbogen drucken</button>}
      />
      {rechnet && <p className="ue-teil" role="status">Ein Fach rechnet noch. Die Zahlen kommen gleich dazu.</p>}
      {probleme.length > 0 && <div className="notice" role="status"><ul className="ue-liste-schlicht">{probleme.map((t) => <li key={t}>{t}</li>)}</ul><p className="muted small-print">Die übrigen Fächer sind vollständig. Zahlen über mehrere Fächer sind ohne das fehlende Fach gerechnet.</p></div>}
      {!k.vollstaendig && !k.nurFach && <p className="muted ue-klein">Nicht in allen Fächern verknüpft: Hinweise über mehrere Fächer entfallen.</p>}
      {k.mitgliedschaftUnsicher && <p className="muted ue-klein">Seit dem Beginn des Schuljahres keine Anmeldung: Die Klassenzugehörigkeit kann veraltet sein.</p>}

      <section aria-label="Überblick">
        <ul className="ue-kacheln">
          <li className="ue-kachel"><span className="ue-zahl">{k.kacheln.aufgabenJahr}</span><span className="ue-label">Aufgaben im Schuljahr</span><span className="ue-klein">davon {k.kacheln.aufgaben4Wochen} in den letzten 4 Wochen</span></li>
          <li className="ue-kachel"><span className="ue-zahl">{k.kacheln.kursLevel}</span><span className="ue-label">Kurs-Level gelöst</span><span className="ue-klein">getrennt von den Aufgaben</span></li>
          <li className="ue-kachel"><span className="ue-zahl">{k.kacheln.aktiveTage28}</span><span className="ue-label">aktive Tage in 28 Tagen</span><span className="ue-klein">in allen Fächern zusammen, je Tag einmal</span></li>
          <li className="ue-kachel"><span className="ue-zahl">{k.kacheln.aktiveWochen}</span><span className="ue-label">aktive Wochen</span><span className="ue-klein">der letzten 12</span></li>
          <li className="ue-kachel"><span className="ue-zahl">{faecherText(k.kacheln)}</span><span className="ue-label">Fächer aktiv</span></li>
          <li className="ue-kachel"><span className="ue-zahl ue-text">{hausaufgabenText(k.kacheln.hausaufgaben)}</span><span className="ue-label">Hausaufgaben</span></li>
          <li className="ue-kachel"><span className="ue-zahl ue-text">{k.kacheln.letzteAktivitaet ? datumKurz(k.kacheln.letzteAktivitaet, true) : "keine"}</span><span className="ue-label">letzte Aktivität</span></li>
        </ul>
      </section>

      {(k.hinweise.length > 0 || k.hinweiseUnvollstaendig) && (
        <Abschnitt id="k-hinweise" titel="Gesprächsanlässe">
          {k.hinweiseUnvollstaendig && <p className="muted ue-klein" role="status">{HINWEISE_UNVOLLSTAENDIG}</p>}
          <ul className="ue-hinweise">
            {k.hinweise.slice(0, 5).map((h, i) => <li key={i} className={h.positiv ? "positiv" : ""}>{h.text}{h.fach ? <span className="ue-klein"> ({fachName(h.fach)})</span> : null}</li>)}
          </ul>
        </Abschnitt>
      )}

      <Abschnitt id="k-faecher" titel="Die Fächer">
        <FaecherStreifen faecher={k.faecher} />
      </Abschnitt>

      {mitDaten.some((f) => f.kennzahlen!.kapitel.length > 0) && (
        <Abschnitt id="k-kapitel" titel="Kapitel je Fach">
          {mitDaten.filter((f) => f.kennzahlen!.kapitel.length > 0).map((f) => (
            <details key={f.fach} className="ue-details" open={mitDaten.length === 1}>
              <summary>{fachName(f.fach)}</summary>
              <table className="ue-tabelle">
                <thead><tr><th scope="col">Kapitel</th><th scope="col">geübt</th><th scope="col">sicher</th></tr></thead>
                <tbody>{f.kennzahlen!.kapitel.map((c) => <tr key={c.schluessel}><th scope="row">{c.titel}</th><td>{c.geuebt} von {c.gesamt}</td><td>{c.sicher}</td></tr>)}</tbody>
              </table>
            </details>
          ))}
        </Abschnitt>
      )}

      {mitDaten.some((f) => f.kennzahlen!.staerken.length + f.kennzahlen!.luecken.length > 0) && (
        <Abschnitt id="k-sl" titel="Stärken und Lücken">
          <div className="ue-zwei">
            {mitDaten.filter((f) => f.kennzahlen!.staerken.length + f.kennzahlen!.luecken.length > 0).map((f) => (
              <div key={f.fach} className="ue-karte">
                <h3>{fachName(f.fach)}</h3>
                {f.kennzahlen!.staerken.length > 0 && <p><strong>Sicher:</strong> {f.kennzahlen!.staerken.join(", ")}</p>}
                {f.kennzahlen!.luecken.length > 0 && <p><strong>Noch offen:</strong> {f.kennzahlen!.luecken.join(", ")}</p>}
              </div>
            ))}
          </div>
        </Abschnitt>
      )}

      {mitDaten.some((f) => f.kennzahlen!.hausaufgaben.faellig + f.kennzahlen!.hausaufgaben.laufend > 0) && (
        <Abschnitt id="k-ha" titel="Hausaufgaben">
          <table className="ue-tabelle">
            <thead><tr><th scope="col">Fach</th><th scope="col">pünktlich</th><th scope="col">spät</th><th scope="col">versäumt</th><th scope="col">offen</th><th scope="col">nächste Frist</th></tr></thead>
            <tbody>{mitDaten.map((f) => { const h = f.kennzahlen!.hausaufgaben; return <tr key={f.fach}><th scope="row">{fachName(f.fach)}</th><td>{h.puenktlich}</td><td>{h.spaet}</td><td>{h.versaeumt}</td><td>{h.laufend}</td><td>{datumKurz(h.naechsteFrist)}</td></tr>; })}</tbody>
          </table>
        </Abschnitt>
      )}

      {k.verlauf.length > 0 && (
        <Abschnitt id="k-verlauf" titel="Verlauf der letzten Wochen">
          <p className="muted ue-klein">Übungstage je Woche. Ferienwochen sind hinterlegt.</p>
          <div className="ue-verlaeufe">
            {mitDaten.map((f) => <div key={f.fach} className="ue-verlauf-zeile"><span>{fachName(f.fach)}</span><VerlaufReihe fach={f.fach} verlauf={k.verlauf} /></div>)}
          </div>
        </Abschnitt>
      )}

      <p className="ue-fuss">{FUSSZEILE}</p>
    </div>
  );
}
