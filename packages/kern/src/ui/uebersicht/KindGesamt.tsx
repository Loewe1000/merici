// „Kind über alle Fächer“ (Paket 11, Plan 8.3 A): Kopf, Kacheln, Gesprächsanlässe (mit Stärken und Lücken je Fach), Fächerstreifen, Kapitel je Fach, Hausaufgaben, Verlauf.
// Aufgaben und Kurs-Level stehen getrennt und werden nie addiert. Kein Rang, kein Vergleich, keine Übungszeit. Gedruckt wird ein PDF vom Server (pdfDruck.tsx).
// Der Gesprächsbogen für Eltern ist eine eigene Seite (Bogen.tsx), der Weg dorthin steht nur in der Verwaltung und nur, wenn die Klasse bekannt ist.
import { ClipboardList, Printer } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import type { KindGesamt } from "../../shared/kennzahlen";
import { uebersichtKrumen, useUebersichtQuelle } from "../quellen";
import { ErrorBox } from "../common";
import { PageHead } from "../layout";
import { PDF_WIRD_ERSTELLT, usePdfDruck } from "../pdfDruck";
import { WochenDiagramm, WochenLegende } from "./charts";
import { AusfallHinweis } from "../verwaltung/Ausfall";
import { HinweisListe } from "./HinweisListe";
import { Datenschutzzeile, Laden, Seite } from "./Seite";
import { FaecherStreifen } from "./FaecherStreifen";
import { klassenNamen } from "./adressen";
import { FUSSZEILE, HINWEISE_UNVOLLSTAENDIG, datumKurz, fehlerText, klassenAnzeige, standText, teilstatus } from "./text";
import { NICHT_UEBERALL_SATZ, SICHER_SATZ, UNSICHER_SATZ, kindAuswertung, nurFachKindSatz } from "./kind-logik";
import { Abschnitt, useAusgeblendeteAbschnitte } from "./Abschnitt";
import { Anmeldehinweis } from "./Anmeldehinweis";
import { useAnsicht } from "./useAnsicht";
import "./uebersicht.css";

/** Knöpfe im Kopf: der Gesprächsbogen nur mit Adresse (Verwaltung, Klasse bekannt), der Druck der Ansicht immer (für Render-Tests exportiert) */
export function KindAktionen({ bogen, drucken, laeuft = false }: { bogen: string | null; drucken: () => void; laeuft?: boolean }) {
  return (
    <>
      {bogen && <a className="button secondary" href={bogen}><ClipboardList size={18} aria-hidden="true" /> Gesprächsbogen</a>}
      <button type="button" className="button secondary" disabled={laeuft} onClick={drucken} title="Druckt Kacheln, Gesprächsanlässe, Fächer, Kapitel, Hausaufgaben und Verlauf"><Printer size={18} aria-hidden="true" /> {laeuft ? PDF_WIRD_ERSTELLT : "Ansicht drucken"}</button>
    </>
  );
}

export function KindGesamtAnsicht({ personId, nurFach, rueckKlasse }: { personId: string | null; nurFach: { fach: string; userId: string } | null; rueckKlasse?: string | null }) {
  const quelle = useUebersichtQuelle();
  const { api: uebersichtApi, href: uebersichtHref } = quelle;
  const schluessel = personId ? `kind:${personId}` : `kind-fach:${nurFach?.fach}:${nurFach?.userId}`;
  const { daten, fehler, rechnet, neuLaden } = useAnsicht<KindGesamt>(
    (nachfrage, signal) => (personId ? uebersichtApi.kind(personId, nachfrage, signal) : uebersichtApi.kindEinesFachs(nurFach!.fach, nurFach!.userId, nachfrage, signal)),
    (k) => k.faecher,
    schluessel,
  );
  const ausgeblendet = useAusgeblendeteAbschnitte();
  const { laeuft, drucke, meldung } = usePdfDruck(() => ({ ...(personId ? { personId } : { fach: nurFach!.fach, userId: nurFach!.userId }), ausgeblendet }));
  const druck = () => void drucke(uebersichtApi.druckAdresse("kind"));
  // Rückweg: die zuletzt geöffnete Klasse, sonst die Klasse, die der Server nennt (Kind direkt geöffnet, etwa aus einem Lesezeichen)
  const serverKlasse = daten?.klasse ?? null;
  const rueck = rueckKlasse ?? serverKlasse?.gruppenKey ?? null;
  const rueckName = rueck ? klassenNamen.get(rueck) ?? (serverKlasse?.gruppenKey === rueck ? klassenAnzeige(serverKlasse.name, serverKlasse.jahrgang) : "Klasse") : null;
  const crumbs = [...uebersichtKrumen(quelle), ...(rueck ? [{ label: rueckName, href: uebersichtHref.klasse(rueck) }] : [])];
  if (fehler) {
    return (
      <Seite>
        <PageHead crumbs={crumbs} title="Kind über alle Fächer" />
        {fehler === "anmeldung" ? <Anmeldehinweis /> : <ErrorBox message={fehlerText(fehler)} onRetry={fehler === "nicht-erreichbar" || fehler === "sonst" ? neuLaden : undefined} />}
      </Seite>
    );
  }
  if (!daten) return <Seite><PageHead crumbs={crumbs} title="Kind über alle Fächer" /><Laden /></Seite>;
  const k = daten;
  const ausgefallen = k.faecher.filter((f) => f.status === "nicht-erreichbar").map((f) => f.fach);
  const probleme = teilstatus(k.faecher.filter((f) => f.status !== "nicht-erreichbar"));
  const { mitDaten, haSumme, kacheln, staerkenLuecken, ansprechen, laeuftGut, verlaufLaeuft, verlaufMax, verlaufLegende } = kindAuswertung(k);
  return (
    <Seite klasse="ue-kind">
      <PageHead
        crumbs={crumbs}
        title={`${k.name || "Kind"} über alle Fächer`}
        meta={<>{standText(k.stand)}. Letzte Aktivität: {k.kacheln.letzteAktivitaet ? datumKurz(k.kacheln.letzteAktivitaet, true) : "keine"}.</>}
        actions={<KindAktionen bogen={quelle.verwaltung && rueck ? uebersichtHref.bogen(rueck, personId ?? `${nurFach!.fach}:${nurFach!.userId}`) : null} drucken={druck} laeuft={!!laeuft} />}
      />
      {meldung}
      <Datenschutzzeile />
      {rechnet && <p className="ue-teil" role="status"><span className="spinner" aria-hidden="true" />Ein Fach rechnet noch. Die Zahlen kommen gleich dazu.</p>}
      <AusfallHinweis faecher={ausgefallen} folge={(n) => `Zahlen über mehrere Fächer sind ohne ${n} gerechnet, die übrigen Fächer sind vollständig.`} />
      {probleme.length > 0 && <div className="notice" role="status"><ul className="ue-liste-schlicht">{probleme.map((t) => <li key={t}>{t}</li>)}</ul><p className="muted small-print">Die übrigen Fächer sind vollständig. Zahlen über mehrere Fächer sind ohne das fehlende Fach gerechnet.</p></div>}
      {k.nurFach && <p className="ue-teil" role="note">{nurFachKindSatz(k.nurFach.fach)} {rueck ? <>In der Matrix der <a href={uebersichtHref.klasse(rueck)}>{rueckName}</a> lässt sich bei diesem Kind „Verknüpfung vorschlagen“ wählen.</> : <>Dazu in der Klasse des Kindes in der Matrix bei diesem Kind „Verknüpfung vorschlagen“ wählen.</>}</p>}
      {!k.vollstaendig && !k.nurFach && <p className="ue-klein">{NICHT_UEBERALL_SATZ}</p>}
      {k.mitgliedschaftUnsicher && <p className="ue-klein">{UNSICHER_SATZ}</p>}

      <section aria-label="Überblick">
        <ul className="ue-kacheln">
          {kacheln.map((z) => <li key={z.label} className="ue-kachel"><span className="ue-zahl">{z.zahl}{z.von && <> <small>{z.von}</small></>}</span><span className="ue-label">{z.label}</span><span className="ue-klein">{z.klein}</span></li>)}
        </ul>
      </section>

      {(k.hinweise.length > 0 || k.hinweiseUnvollstaendig || staerkenLuecken.length > 0) && (
        <Abschnitt id="k-hinweise" titel="Gesprächsanlässe">
          {k.hinweiseUnvollstaendig && <p className="ue-klein" role="status">{HINWEISE_UNVOLLSTAENDIG}</p>}
          {ansprechen.length > 0 && laeuftGut.length > 0 && <h3 className="ue-h3 ue-hinweise-gruppe">Zum Ansprechen</h3>}
          {ansprechen.length > 0 && <HinweisListe hinweise={ansprechen} mitName={false} beschriftung="Gesprächsanlässe" />}
          {laeuftGut.length > 0 && (
            <>
              <h3 className="ue-h3 ue-hinweise-gruppe">Das läuft gut</h3>
              <HinweisListe hinweise={laeuftGut} mitName={false} beschriftung="Das läuft gut" />
            </>
          )}
          {/* Stärken und Lücken je Fach (früher eigener Abschnitt): nur, was die Gesprächsanlässe nicht schon nennen */}
          {staerkenLuecken.length > 0 && (
            <>
              <h3 className="ue-h3 ue-hinweise-gruppe">Je Fach</h3>
              <ul className="ue-liste-schlicht ue-sl">
                {staerkenLuecken.map((z) => (
                  <li key={z.fach}><strong>{fachName(z.fach)}:</strong> {z.text}</li>
                ))}
              </ul>
            </>
          )}
        </Abschnitt>
      )}

      <Abschnitt id="k-faecher" titel="Die Fächer">
        <FaecherStreifen faecher={k.faecher} />
      </Abschnitt>

      {mitDaten.some((f) => f.kennzahlen.kapitel.length > 0) && (
        <Abschnitt id="k-kapitel" titel="Übungen je Kapitel">
          {mitDaten.filter((f) => f.kennzahlen.kapitel.length > 0).map((f) => (
            <details key={f.fach} className="ue-details" open>
              <summary>{fachName(f.fach)}</summary>
              <div className="ue-tabelle-wrap">
                <table className="ue-tabelle ue-kapitel">
                  <thead><tr><th scope="col">Kapitel</th><th scope="col" className="zahl">Übungen geübt (von gesamt)</th><th scope="col" className="zahl">davon sicher</th></tr></thead>
                  <tbody>
                    {f.kennzahlen.kapitel.map((c) => <tr key={c.schluessel}><th scope="row">{c.titel}</th><td className="zahl">{c.geuebt} von {c.gesamt}</td><td className="zahl">{c.sicher}</td></tr>)}
                    {f.kennzahlen.kapitel.length > 1 && <tr className="ue-summe"><th scope="row">Alle Kapitel</th><td className="zahl">{f.kennzahlen.kapitel.reduce((n, c) => n + c.geuebt, 0)} von {f.kennzahlen.kapitel.reduce((n, c) => n + c.gesamt, 0)}</td><td className="zahl">{f.kennzahlen.kapitel.reduce((n, c) => n + c.sicher, 0)}</td></tr>}
                  </tbody>
                </table>
              </div>
            </details>
          ))}
          <p className="ue-klein" style={{ margin: "6px 0 0" }}>{SICHER_SATZ}</p>
        </Abschnitt>
      )}

      {mitDaten.some((f) => f.kennzahlen.hausaufgaben.faellig + f.kennzahlen.hausaufgaben.laufend > 0) && (
        <Abschnitt id="k-ha" titel="Hausaufgaben">
          <div className="ue-tabelle-wrap">
            <table className="ue-tabelle">
              <thead><tr><th scope="col">Fach</th><th scope="col" className="zahl">pünktlich</th><th scope="col" className="zahl">spät</th><th scope="col" className="zahl">versäumt</th><th scope="col" className="zahl">offen</th><th scope="col" className="zahl">nächste Frist</th></tr></thead>
              <tbody>
                {mitDaten.map((f) => { const h = f.kennzahlen.hausaufgaben; return <tr key={f.fach}><th scope="row">{fachName(f.fach)}</th><td className="zahl">{h.puenktlich}</td><td className="zahl">{h.spaet}</td><td className="zahl">{h.versaeumt}</td><td className="zahl">{h.laufend}</td><td className="zahl">{datumKurz(h.naechsteFrist)}</td></tr>; })}
                {mitDaten.length > 1 && <tr className="ue-summe"><th scope="row">Alle Fächer</th>{(["puenktlich", "spaet", "versaeumt", "laufend"] as const).map((feld) => <td key={feld} className="zahl">{haSumme(feld)}</td>)}<td className="zahl" /></tr>}
              </tbody>
            </table>
          </div>
        </Abschnitt>
      )}

      {k.verlauf.length > 0 && (
        <Abschnitt id="k-verlauf" titel="Verlauf der letzten Wochen">
          <p className="ue-klein" style={{ margin: "0 0 8px" }}>Übungstage je Woche, alle Reihen mit derselben Skala (0 bis {verlaufMax}).</p>
          <div className="ue-verlaeufe">
            {mitDaten.map((f) => (
              <div key={f.fach} className="ue-verlauf-zeile">
                <span>{fachName(f.fach)}</span>
                <WochenDiagramm punkte={k.verlauf.map((w) => ({ ab: w.ab, wert: w.tage[f.fach] ?? 0, ferien: w.ferien }))} max={verlaufMax} einheit="Übungstage" titel={`${fachName(f.fach)}, Übungstage je Woche`} laufend={verlaufLaeuft} achse={f === mitDaten[mitDaten.length - 1]} />
              </div>
            ))}
          </div>
          <WochenLegende laufend={verlaufLaeuft} {...verlaufLegende} />
        </Abschnitt>
      )}

      <footer className="ue-fuss"><p>{FUSSZEILE}</p></footer>
    </Seite>
  );
}
