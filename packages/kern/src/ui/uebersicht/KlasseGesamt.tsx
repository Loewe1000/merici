// „Klasse über alle Fächer“ (Paket 11, Plan 8.3 B): Matrix, Hinweise der Woche (Standardansicht), Zusammenfassung je Fach, Fristenleiste, Verknüpfung.
// Sortierung nur nach Name, zuletzt aktiv oder Hinweisen (nie nach Menge oder Leistung). Gesamtzahlen über Fächer sind „vorläufig“ unter 80 Prozent
// Verknüpfung, die Reichweite fehlt dann. Druck: Matrix quer. Texte an Lehrkräfte: sachlich, ohne Anrede.
import { useMemo, useState } from "react";
import { Check, Info, Printer } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import type { KlasseGesamt, MatrixZeile } from "../../shared/kennzahlen";
import { uebersichtApi } from "../../uebersicht-api";
import { Dialog, ErrorBox, Loading } from "../common";
import { PageHead, Tabs } from "../layout";
import { Select } from "../Select";
import { WochenDiagramm } from "./charts";
import { Matrix, MatrixLegende } from "./Matrix";
import { Seite } from "./Seite";
import { uebersichtHref, zeilenHref } from "./adressen";
import { Abschnitt } from "./Abschnitt";
import { Anmeldehinweis } from "./Anmeldehinweis";
import { ExportKnoepfe } from "./ExportKnoepfe";
import { FUSSZEILE, HINWEISE_UNVOLLSTAENDIG, SORTIERUNGEN, fehlerText, fussnoten, klassenAnzeige, prozent, sortiere, tagMitWochentag, teilstatus, type Sortierung } from "./text";
import { useAnsicht } from "./useAnsicht";
import "./uebersicht.css";

type Ansicht = "hinweise" | "matrix" | "zusammenfassung";

/** „Verknüpfung vorschlagen“: Freitext an die Plattform-Admins; der Server prüft, ob das Kind zu dieser Klasse gehört */
function VorschlagDialog({ zeile, gruppenKey, onClose }: { zeile: MatrixZeile; gruppenKey: string; onClose: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [fertig, setFertig] = useState(false);
  async function senden() {
    if (!zeile.nurFach) return;
    setBusy(true);
    setFehler(null);
    try {
      await uebersichtApi.vorschlagen(gruppenKey, zeile.nurFach.fach, zeile.nurFach.kindId, text.trim());
      setFertig(true);
    } catch {
      setFehler("Der Vorschlag konnte nicht gesendet werden. Bitte später erneut versuchen.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title="Verknüpfung vorschlagen"
      subtitle={zeile.nurFach ? `${zeile.name}, ${fachName(zeile.nurFach.fach)}` : undefined}
      onClose={onClose}
      actions={fertig ? <button type="button" className="button primary" data-autofocus onClick={onClose}>Schließen</button> : <>
        <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
        <button type="button" className="button primary" disabled={busy || text.trim().length < 3} onClick={() => void senden()}>Vorschlag senden</button>
      </>}
    >
      {fertig ? <p>Der Vorschlag liegt bei den Plattform-Admins. Die Verknüpfung selbst legen sie fest.</p> : (
        <>
          <p className="muted">Kurz beschreiben, zu welchem Kind in einem anderen Fach diese Zeile gehört. Der Text geht an die Plattform-Admins. Bitte keine weiteren Namen nennen.</p>
          <label className="field">
            <span>Hinweis (Pflicht)</span>
            <textarea className="input" rows={4} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} data-autofocus />
          </label>
          {fehler && <ErrorBox message={fehler} />}
        </>
      )}
    </Dialog>
  );
}

export function KlasseGesamtAnsicht({ gruppenKey }: { gruppenKey: string }) {
  const { daten, fehler, rechnet, neuLaden } = useAnsicht<KlasseGesamt>((nachfrage, signal) => uebersichtApi.klasse(gruppenKey, nachfrage, signal), (k) => k.faecher, `klasse:${gruppenKey}`);
  const [ansicht, setAnsicht] = useState<Ansicht>("hinweise");
  const [sortierung, setSortierung] = useState<Sortierung>("name");
  const [alleHinweise, setAlleHinweise] = useState(false);
  const [vorschlag, setVorschlag] = useState<MatrixZeile | null>(null);
  const zeilen = useMemo(() => (daten ? sortiere(daten.zeilen, sortierung) : []), [daten, sortierung]);
  const ohneKonto = useMemo(() => (daten ? sortiere(daten.ohneKonto, sortierung) : []), [daten, sortierung]);
  const crumbs = [{ label: "Alle Fächer", href: uebersichtHref.start() }];
  if (fehler) {
    return (
      <Seite>
        <PageHead crumbs={crumbs} title="Klasse" />
        {fehler === "anmeldung" ? <Anmeldehinweis /> : <ErrorBox message={fehlerText(fehler)} onRetry={fehler === "nicht-erreichbar" || fehler === "sonst" ? neuLaden : undefined} />}
      </Seite>
    );
  }
  if (!daten) return <Seite><PageHead crumbs={crumbs} title="Klasse" /><Loading text="Die Fächer werden gefragt …" /></Seite>;
  const k = daten;
  const probleme = teilstatus(k.faecher);
  const imEinsatz = k.faecher.filter((f) => f.imEinsatz);
  const sichtbar = alleHinweise ? k.hinweise : k.hinweise.slice(0, k.hinweiseSichtbar);
  const leer = k.zeilen.length + k.ohneKonto.length === 0;
  const nichtVerknuepft = k.nichtVerknuepft.reduce((n, x) => n + x.n, 0);
  const druck = () => { void uebersichtApi.druck({ gegenstand: "klasse", gruppenKey }); window.print(); };
  const reichweiteSumme = k.reichweite ? k.reichweite.keinFach + k.reichweite.einFach + k.reichweite.mehrere : 0;
  const reichweiteSatz = k.reichweite
    ? `In den letzten 28 Tagen haben von ${reichweiteSumme} Kindern, die über die Fächer verknüpft sind, ${k.reichweite.mehrere} in mindestens zwei Fächern geübt, ${k.reichweite.einFach} in einem Fach und ${k.reichweite.keinFach} in keinem.`
    : null;
  return (
    <Seite klasse="ue-klasse">
      <PageHead
        crumbs={crumbs}
        title={klassenAnzeige(k.name, k.jahrgang)}
        meta={<>{k.bekannteKinder} {k.bekannteKinder === 1 ? "Kind" : "Kinder"}, {imEinsatz.length} {imEinsatz.length === 1 ? "Fach" : "Fächer"} im Einsatz{k.vorlaeufig && k.verknuepfungsgrad !== null ? <>, <span className="badge draft">vorläufig</span></> : null}</>}
        actions={<>
          {!leer && ansicht === "matrix" && <ExportKnoepfe adresse={(format, pseudo) => uebersichtApi.exportAdresse.klasse(gruppenKey, format, pseudo)} mitPseudo />}
          <button type="button" className="button secondary no-print" onClick={druck}><Printer size={18} aria-hidden="true" /> Drucken</button>
        </>}
        tabs={<Tabs className="no-print" label="Ansicht der Klasse" current={ansicht} onSelect={(id) => setAnsicht(id as Ansicht)} items={[{ id: "hinweise", label: "Hinweise der Woche" }, { id: "matrix", label: "Matrix" }, { id: "zusammenfassung", label: "Zusammenfassung" }]} />}
      />
      {rechnet && <p className="ue-teil" role="status">Ein Fach rechnet noch. Die Zahlen kommen gleich dazu.</p>}
      {probleme.length > 0 && <div className="notice" role="status"><ul className="ue-liste-schlicht">{probleme.map((t) => <li key={t}>{t}</li>)}</ul><p className="muted small-print">Die übrigen Fächer sind vollständig gezeigt. Gesamtzahlen sind ohne das fehlende Fach gerechnet.</p></div>}
      {leer && <p className="muted">Für diese Klasse liegen noch keine Daten vor. Sobald Kinder in einem Fach der Klasse geübt haben, erscheinen sie hier.</p>}
      {!leer && nichtVerknuepft > 0 && (
        <p className="ue-teil" role="note">
          <span>{nichtVerknuepft} {nichtVerknuepft === 1 ? "Kind ist" : "Kinder sind"} in einzelnen Fächern noch nicht mit {nichtVerknuepft === 1 ? "dem anderen Konto" : "den anderen Konten"} verbunden ({k.nichtVerknuepft.map((n) => `${n.n} in ${fachName(n.fach)}`).join(", ")}). Zahlen über mehrere Fächer sind deshalb noch ungenau{k.verknuepfungsgrad !== null ? `, verbunden sind ${prozent(k.verknuepfungsgrad)}` : ""}.</span>
          {ansicht !== "matrix" && <button type="button" className="link-button small no-print" onClick={() => setAnsicht("matrix")}>In der Matrix anzeigen</button>}
        </p>
      )}

      {!leer && ansicht === "hinweise" && (
        <>
          <Abschnitt id="hinweise" titel="Hinweise der Woche">
            {k.hinweiseUnvollstaendig && <p className="ue-klein" role="status">{HINWEISE_UNVOLLSTAENDIG}</p>}
            {k.hinweise.length === 0 ? (k.hinweiseUnvollstaendig ? null : <p className="muted">Zurzeit gibt es keine Hinweise für diese Klasse.</p>) : (
              <>
                <ul className="ue-hinweise">
                  {sichtbar.map((h, i) => (
                    <li key={i} className={h.positiv ? "positiv" : ""}>
                      <span className="ue-hin-symbol">{h.positiv ? <Check size={18} aria-label="Läuft gut" /> : <Info size={18} aria-label="Gespräch anbieten" />}</span>
                      <span>
                        {h.zeile && h.name ? <a href={zeilenHref(h.zeile)}>{h.name}</a> : null}
                        {h.name ? ": " : ""}{h.fach ? <span className="ue-plakette">{fachName(h.fach)}</span> : null}{h.text}
                      </span>
                    </li>
                  ))}
                </ul>
                {k.hinweise.length > sichtbar.length && <button type="button" className="link-button small no-print ue-mehr-link" onClick={() => setAlleHinweise(true)}>Weitere anzeigen ({k.hinweise.length - sichtbar.length})</button>}
              </>
            )}
          </Abschnitt>
          {k.fristen.length > 0 && (
            <Abschnitt id="fristen" titel="Hausaufgaben mit Frist in den nächsten 14 Tagen">
              <p className="ue-klein" style={{ margin: "0 0 8px" }}>Kinder mit offener Hausaufgabe, nach nächster Frist geordnet.</p>
              <div className="ue-tabelle-wrap ue-fristen">
                <table className="ue-tabelle">
                  <thead><tr><th scope="col">Frist</th><th scope="col">Fach</th><th scope="col" className="zahl">Kinder mit offener Hausaufgabe</th></tr></thead>
                  <tbody>
                    {[...k.fristen].sort((a, b) => (a.naechste ?? "9").localeCompare(b.naechste ?? "9") || a.fach.localeCompare(b.fach)).map((f) => (
                      <tr key={f.woche + f.fach}><th scope="row" className="ue-nb">{!f.naechste ? "offen" : f.naechste === k.heute ? "heute" : tagMitWochentag(f.naechste)}</th><td>{fachName(f.fach)}</td><td className="zahl">{f.offen}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Abschnitt>
          )}
          {/* Im Druck steht die Matrix auch dann dabei, wenn der Reiter „Hinweise der Woche“ offen ist (Querformat, eigene Seite) */}
          <div className="ue-nur-druck" aria-hidden="true"><Matrix klasse={k} zeilen={zeilen} ohneKonto={ohneKonto} onVorschlag={setVorschlag} /></div>
        </>
      )}

      {!leer && ansicht === "matrix" && (
        <section aria-label="Matrix" className="ue-inhalt">
          <MatrixLegende />
          <div className="ue-werkzeuge no-print">
            <span id="ue-sort">Sortieren nach</span>
            <Select aria-labelledby="ue-sort" size="sm" value={sortierung} onChange={(v) => setSortierung(v as Sortierung)} options={SORTIERUNGEN.map((s) => ({ value: s.id, label: s.label }))} />
          </div>
          <Matrix klasse={k} zeilen={zeilen} ohneKonto={ohneKonto} onVorschlag={setVorschlag} />
        </section>
      )}

      {!leer && ansicht === "zusammenfassung" && (
        <section aria-labelledby="ue-zus">
          <h2 id="ue-zus" className="ue-h2 ue-kopf-abstand">Zusammenfassung je Fach</h2>
          <ul className="ue-streifen">
            {k.zusammenfassung.filter((z) => z.imEinsatz).map((z) => {
              const punkte = z.wochen.map((w) => ({ ab: w.ab, wert: w.aktiveKinder }));
              return (
                <li key={z.fach}>
                  <section className="ue-karte" aria-labelledby={`ue-z-${z.fach}`}>
                    <h3 id={`ue-z-${z.fach}`}>{fachName(z.fach)}</h3>
                    <dl className="ue-werte">
                      <div><dt>Kinder im Fach</dt><dd>{z.kinder}</dd></div>
                      <div><dt>davon aktiv (in den letzten 7 Schultagen geübt)</dt><dd>{z.aktiveKinder} von {z.kinder}</dd></div>
                      <div><dt>Hausaufgaben pünktlich (Anteil der fälligen)</dt><dd>{z.hausaufgabenPuenktlich === null ? "keine fällig" : prozent(z.hausaufgabenPuenktlich)}</dd></div>
                    </dl>
                    <div className="ue-diagramm-fuss">
                      <span className="ue-klein">Kinder mit Übung je Woche, letzte {Math.max(1, punkte.length)} Wochen</span>
                      {punkte.length > 0 ? <WochenDiagramm punkte={punkte} max={Math.max(1, z.kinder)} einheit="Kinder" titel={`${fachName(z.fach)}, Kinder mit Übung je Woche`} hoch={48} /> : <p className="ue-klein" style={{ margin: 0 }}>Noch keine Daten.</p>}
                      <span className="ue-klein ue-legende">Skala bis {z.kinder} Kinder (alle Kinder im Fach). Zahlen unter den Balken: Kalenderwoche.</span>
                    </div>
                  </section>
                </li>
              );
            })}
          </ul>
          {k.zusammenfassung.every((z) => !z.imEinsatz) && <p className="muted">In dieser Klasse ist zurzeit kein Fach im Einsatz.</p>}
          {reichweiteSatz && <p className="ue-reichweite ue-abstand-oben">{reichweiteSatz}</p>}
        </section>
      )}

      <footer className="ue-fuss">
        <p>{FUSSZEILE}</p>
        {fussnoten(k).slice(0, 1).map((t) => <p key={t}>{t}</p>)}
      </footer>
      {vorschlag && <VorschlagDialog zeile={vorschlag} gruppenKey={gruppenKey} onClose={() => setVorschlag(null)} />}
    </Seite>
  );
}
