// „Kind über alle Fächer“ (Paket 11, Plan 8.3 A): Kopf, Kacheln, Gesprächsanlässe (mit Stärken und Lücken je Fach), Fächerstreifen, Kapitel je Fach, Hausaufgaben, Verlauf.
// Aufgaben und Kurs-Level stehen getrennt und werden nie addiert. Kein Rang, kein Vergleich, keine Übungszeit. Druck: diese Ansicht quer (Browser-Druck).
// Der Gesprächsbogen für Eltern ist eine eigene Seite (Bogen.tsx), der Weg dorthin steht nur in der Verwaltung und nur, wenn die Klasse bekannt ist.
import { ClipboardList, Printer } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import type { KindGesamt } from "../../shared/kennzahlen";
import { uebersichtKrumen, useUebersichtQuelle } from "../quellen";
import { ErrorBox } from "../common";
import { PageHead } from "../layout";
import { WochenDiagramm, WochenLegende } from "./charts";
import { AusfallHinweis } from "../verwaltung/Ausfall";
import { HinweisListe } from "./HinweisListe";
import { Datenschutzzeile, Laden, Seite } from "./Seite";
import { FaecherStreifen } from "./FaecherStreifen";
import { klassenNamen } from "./adressen";
import { FUSSZEILE, HINWEISE_UNVOLLSTAENDIG, datumKurz, fehlerText, klassenAnzeige, standText, teilstatus, wocheLaeuft } from "./text";
import { Abschnitt } from "./Abschnitt";
import { Anmeldehinweis } from "./Anmeldehinweis";
import { useAnsicht } from "./useAnsicht";
import "./uebersicht.css";

/** Knöpfe im Kopf: der Gesprächsbogen nur mit Adresse (Verwaltung, Klasse bekannt), der Druck der Ansicht immer (für Render-Tests exportiert) */
export function KindAktionen({ bogen, drucken }: { bogen: string | null; drucken: () => void }) {
  return (
    <>
      {bogen && <a className="button secondary no-print" href={bogen}><ClipboardList size={18} aria-hidden="true" /> Gesprächsbogen</a>}
      <button type="button" className="button secondary no-print" onClick={drucken} title="Druckt Kacheln, Gesprächsanlässe, Fächer, Kapitel, Hausaufgaben und Verlauf"><Printer size={18} aria-hidden="true" /> Ansicht drucken</button>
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
  /** Der Klick zählt im Zugriffsprotokoll (Art „druck“, Gegenstand wie beim Öffnen), danach öffnet sich der Druckdialog */
  const druck = () => {
    void uebersichtApi.druck(personId ? { gegenstand: "kind", personId } : { gegenstand: "kind-fach", fach: nurFach!.fach, userId: nurFach!.userId });
    window.print();
  };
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
  const mitDaten = k.faecher.filter((f) => f.kennzahlen);
  const aktiveNamen = k.faecher.filter((f) => f.zustand === "aktiv").map((f) => fachName(f.fach));
  // Hausaufgaben: Kachel und Tabelle rechnen aus denselben Spalten (pünktlich, spät, versäumt; offene stehen daneben)
  const haSumme = (feld: "puenktlich" | "spaet" | "versaeumt" | "laufend") => mitDaten.reduce((n, f) => n + f.kennzahlen!.hausaufgaben[feld], 0);
  const haAbgelaufen = haSumme("puenktlich") + haSumme("spaet") + haSumme("versaeumt");
  const haKachelVonTabelle = mitDaten.length > 0;
  const ohneKonten = k.faecher.filter((f) => !f.kennzahlen && f.status !== "nicht-erreichbar").map((f) => fachName(f.fach));
  const verlaufLaeuft = k.verlauf.length > 0 && wocheLaeuft(k.verlauf[k.verlauf.length - 1]!.ab, k.heute);
  // Stärken und Lücken je Fach ohne die Themen, die schon in einem Gesprächsanlass stehen (sonst stünde „Kette für den Körper“ zweimal da)
  const schonGenannt = (thema: string) => k.hinweise.some((h) => h.text.includes(thema));
  const staerkenLuecken = mitDaten
    .map((f) => ({ fach: f.fach, sicher: f.kennzahlen!.staerken.filter((t) => !schonGenannt(t)), offen: f.kennzahlen!.luecken.filter((t) => !schonGenannt(t)) }))
    .filter((z) => z.sicher.length + z.offen.length > 0);
  const verlaufMax = Math.max(5, ...k.verlauf.flatMap((w) => mitDaten.map((f) => w.tage[f.fach] ?? 0)));
  return (
    <Seite klasse="ue-kind">
      <PageHead
        crumbs={crumbs}
        title={`${k.name || "Kind"} über alle Fächer`}
        meta={<>{standText(k.stand)}. Letzte Aktivität: {k.kacheln.letzteAktivitaet ? datumKurz(k.kacheln.letzteAktivitaet, true) : "keine"}.</>}
        actions={<KindAktionen bogen={quelle.verwaltung && rueck ? uebersichtHref.bogen(rueck, personId ?? `${nurFach!.fach}:${nurFach!.userId}`) : null} drucken={druck} />}
      />
      <Datenschutzzeile />
      {rechnet && <p className="ue-teil" role="status"><span className="spinner" aria-hidden="true" />Ein Fach rechnet noch. Die Zahlen kommen gleich dazu.</p>}
      <AusfallHinweis faecher={ausgefallen} folge={(n) => `Zahlen über mehrere Fächer sind ohne ${n} gerechnet, die übrigen Fächer sind vollständig.`} />
      {probleme.length > 0 && <div className="notice" role="status"><ul className="ue-liste-schlicht">{probleme.map((t) => <li key={t}>{t}</li>)}</ul><p className="muted small-print">Die übrigen Fächer sind vollständig. Zahlen über mehrere Fächer sind ohne das fehlende Fach gerechnet.</p></div>}
      {k.nurFach && <p className="ue-teil" role="note">Wir kennen dieses Kind nur in {fachName(k.nurFach.fach)}. Es ist noch nicht mit seinen anderen Fächern verbunden, deshalb fehlen Zahlen aus den anderen Fächern. {rueck ? <>In der Matrix der <a href={uebersichtHref.klasse(rueck)}>{rueckName}</a> lässt sich bei diesem Kind „Verknüpfung vorschlagen“ wählen.</> : <>Dazu in der Klasse des Kindes in der Matrix bei diesem Kind „Verknüpfung vorschlagen“ wählen.</>}</p>}
      {!k.vollstaendig && !k.nurFach && <p className="ue-klein">Nicht in allen Fächern verknüpft: Hinweise über mehrere Fächer entfallen.</p>}
      {k.mitgliedschaftUnsicher && <p className="ue-klein">Seit dem Beginn des Schuljahres keine Anmeldung: Die Klassenzugehörigkeit kann veraltet sein.</p>}

      <section aria-label="Überblick">
        <ul className="ue-kacheln">
          <li className="ue-kachel"><span className="ue-zahl">{k.kacheln.aufgabenJahr}</span><span className="ue-label">Aufgaben im Schuljahr</span><span className="ue-klein">davon {k.kacheln.aufgaben4Wochen} in den letzten 4 Wochen</span></li>
          <li className="ue-kachel"><span className="ue-zahl">{k.kacheln.aktiveTage28}</span><span className="ue-label">Übungstage in 28 Tagen</span><span className="ue-klein">alle Fächer zusammen, jeder Tag einmal</span></li>
          <li className="ue-kachel"><span className="ue-zahl">{k.kacheln.aktiveWochen} <small>von 12</small></span><span className="ue-label">Wochen mit Übung</span><span className="ue-klein">in den letzten 12 Wochen</span></li>
          <li className="ue-kachel"><span className="ue-zahl">{k.kacheln.aktiveFaecher} <small>von {Math.max(k.kacheln.eingesetzteFaecher, k.faecher.length)}</small></span><span className="ue-label">Fächer aktiv</span><span className="ue-klein">{aktiveNamen.length > 0 ? aktiveNamen.join(", ") : "kein Fach aktiv"}{ohneKonten.length > 0 ? `. ${ohneKonten.join(", ")}: kein Konto gefunden` : ""}</span></li>
          <li className="ue-kachel">
            <span className="ue-zahl">{haKachelVonTabelle ? (haAbgelaufen > 0 ? <>{haSumme("puenktlich")} <small>von {haAbgelaufen}</small></> : "0") : (k.kacheln.hausaufgaben.faellig > 0 ? <>{k.kacheln.hausaufgaben.puenktlich} <small>von {k.kacheln.hausaufgaben.faellig}</small></> : "0")}</span>
            <span className="ue-label">Hausaufgaben pünktlich</span><span className="ue-klein">{haKachelVonTabelle ? (haAbgelaufen > 0 ? `von ${haAbgelaufen} Hausaufgaben, deren Frist vorbei ist${haSumme("laufend") > 0 ? ` (${haSumme("laufend")} noch offen)` : ""}` : "keine abgelaufen") : (k.kacheln.hausaufgaben.faellig > 0 ? "von den fälligen Hausaufgaben" : "keine fällig")}</span>
          </li>
          {k.kacheln.kursLevel > 0 && <li className="ue-kachel"><span className="ue-zahl">{k.kacheln.kursLevel}</span><span className="ue-label">Kurs-Level gelöst</span><span className="ue-klein">getrennt von den Aufgaben</span></li>}
        </ul>
      </section>

      {(k.hinweise.length > 0 || k.hinweiseUnvollstaendig || staerkenLuecken.length > 0) && (
        <Abschnitt id="k-hinweise" titel="Gesprächsanlässe">
          {k.hinweiseUnvollstaendig && <p className="ue-klein" role="status">{HINWEISE_UNVOLLSTAENDIG}</p>}
          {k.hinweise.some((h) => !h.positiv) && k.hinweise.some((h) => h.positiv) && <h3 className="ue-h3 ue-hinweise-gruppe">Zum Ansprechen</h3>}
          {k.hinweise.some((h) => !h.positiv) && <HinweisListe hinweise={k.hinweise.filter((h) => !h.positiv).slice(0, 5)} mitName={false} beschriftung="Gesprächsanlässe" />}
          {k.hinweise.some((h) => h.positiv) && (
            <>
              <h3 className="ue-h3 ue-hinweise-gruppe">Das läuft gut</h3>
              <HinweisListe hinweise={k.hinweise.filter((h) => h.positiv)} mitName={false} beschriftung="Das läuft gut" />
            </>
          )}
          {/* Stärken und Lücken je Fach (früher eigener Abschnitt): nur, was die Gesprächsanlässe nicht schon nennen */}
          {staerkenLuecken.length > 0 && (
            <>
              <h3 className="ue-h3 ue-hinweise-gruppe">Je Fach</h3>
              <ul className="ue-liste-schlicht ue-sl">
                {staerkenLuecken.map((z) => (
                  <li key={z.fach}>
                    <strong>{fachName(z.fach)}:</strong>{" "}
                    {[z.sicher.length > 0 ? `sicher in ${z.sicher.join(", ")}` : "", z.offen.length > 0 ? `noch offen: ${z.offen.join(", ")}` : ""].filter(Boolean).join(". ")}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Abschnitt>
      )}

      <Abschnitt id="k-faecher" titel="Die Fächer">
        <FaecherStreifen faecher={k.faecher} />
      </Abschnitt>

      {mitDaten.some((f) => f.kennzahlen!.kapitel.length > 0) && (
        <Abschnitt id="k-kapitel" titel="Übungen je Kapitel">
          {mitDaten.filter((f) => f.kennzahlen!.kapitel.length > 0).map((f) => (
            <details key={f.fach} className="ue-details" open>
              <summary>{fachName(f.fach)}</summary>
              <div className="ue-tabelle-wrap">
                <table className="ue-tabelle ue-kapitel">
                  <thead><tr><th scope="col">Kapitel</th><th scope="col" className="zahl">Übungen geübt (von gesamt)</th><th scope="col" className="zahl">davon sicher</th></tr></thead>
                  <tbody>
                    {f.kennzahlen!.kapitel.map((c) => <tr key={c.schluessel}><th scope="row">{c.titel}</th><td className="zahl">{c.geuebt} von {c.gesamt}</td><td className="zahl">{c.sicher}</td></tr>)}
                    {f.kennzahlen!.kapitel.length > 1 && <tr className="ue-summe"><th scope="row">Alle Kapitel</th><td className="zahl">{f.kennzahlen!.kapitel.reduce((n, c) => n + c.geuebt, 0)} von {f.kennzahlen!.kapitel.reduce((n, c) => n + c.gesamt, 0)}</td><td className="zahl">{f.kennzahlen!.kapitel.reduce((n, c) => n + c.sicher, 0)}</td></tr>}
                  </tbody>
                </table>
              </div>
            </details>
          ))}
          <p className="ue-klein" style={{ margin: "6px 0 0" }}>„Sicher“ heißt: Die letzten Aufgaben dieser Übung auf der Zielstufe hat das Kind fast alle geschafft, so wie es auch der Lernstand im Fach zeigt.</p>
        </Abschnitt>
      )}

      {mitDaten.some((f) => f.kennzahlen!.hausaufgaben.faellig + f.kennzahlen!.hausaufgaben.laufend > 0) && (
        <Abschnitt id="k-ha" titel="Hausaufgaben">
          <div className="ue-tabelle-wrap">
            <table className="ue-tabelle">
              <thead><tr><th scope="col">Fach</th><th scope="col" className="zahl">pünktlich</th><th scope="col" className="zahl">spät</th><th scope="col" className="zahl">versäumt</th><th scope="col" className="zahl">offen</th><th scope="col" className="zahl">nächste Frist</th></tr></thead>
              <tbody>
                {mitDaten.map((f) => { const h = f.kennzahlen!.hausaufgaben; return <tr key={f.fach}><th scope="row">{fachName(f.fach)}</th><td className="zahl">{h.puenktlich}</td><td className="zahl">{h.spaet}</td><td className="zahl">{h.versaeumt}</td><td className="zahl">{h.laufend}</td><td className="zahl">{datumKurz(h.naechsteFrist)}</td></tr>; })}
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
          <WochenLegende ferien={k.verlauf.some((w) => w.ferien && Object.values(w.tage).every((t) => t === 0))} laufend={verlaufLaeuft} leer={k.verlauf.some((w) => !w.ferien && mitDaten.some((f) => (w.tage[f.fach] ?? 0) === 0))} />
        </Abschnitt>
      )}

      <footer className="ue-fuss"><p>{FUSSZEILE}</p></footer>
    </Seite>
  );
}
