// „Klasse über alle Fächer“ (Paket 11, Plan 8.3 B): Matrix, Hinweise der Woche (Standardansicht), Zusammenfassung je Fach, Fristenleiste, Verknüpfung.
// Sortierung nur nach Name, zuletzt aktiv oder Hinweisen (nie nach Menge oder Leistung). Gesamtzahlen über Fächer sind „vorläufig“ unter 80 Prozent
// Verknüpfung, die Reichweite fehlt dann. Druck: Matrix quer. Texte an Lehrkräfte: sachlich, ohne Anrede.
import { useMemo, useState } from "react";
import { Printer } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import type { KlasseGesamt, MatrixZeile } from "../../shared/kennzahlen";
import { uebersichtApi } from "../../uebersicht-api";
import { Dialog, ErrorBox, Loading } from "../common";
import { PageHead, Tabs } from "../layout";
import { Select } from "../Select";
import { KinderReihe } from "./charts";
import { Matrix } from "./Matrix";
import { uebersichtHref, zeilenHref } from "./adressen";
import { Abschnitt } from "./Abschnitt";
import { Anmeldehinweis } from "./Anmeldehinweis";
import { ExportKnoepfe } from "./ExportKnoepfe";
import { FUSSZEILE, HINWEISE_UNVOLLSTAENDIG, SORTIERUNGEN, datumKurz, fehlerText, fussnoten, prozent, sortiere, teilstatus, wocheText, type Sortierung } from "./text";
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
      <div className="ue-seite">
        <PageHead crumbs={crumbs} title="Klasse über alle Fächer" />
        {fehler === "anmeldung" ? <Anmeldehinweis /> : <ErrorBox message={fehlerText(fehler)} onRetry={fehler === "nicht-erreichbar" || fehler === "sonst" ? neuLaden : undefined} />}
      </div>
    );
  }
  if (!daten) return <div className="ue-seite"><PageHead crumbs={crumbs} title="Klasse über alle Fächer" /><Loading text="Die Fächer werden gefragt …" /></div>;
  const k = daten;
  const probleme = teilstatus(k.faecher);
  const imEinsatz = k.faecher.filter((f) => f.imEinsatz);
  const sichtbar = alleHinweise ? k.hinweise : k.hinweise.slice(0, k.hinweiseSichtbar);
  const leer = k.zeilen.length + k.ohneKonto.length === 0;
  return (
    <div className="ue-seite ue-klasse">
      <PageHead
        crumbs={crumbs}
        title={`${k.name ?? "Klasse"} über alle Fächer`}
        meta={<>Bekannte Kinder ({k.bekannteKinder}){k.vorlaeufig && k.verknuepfungsgrad !== null ? <>, <span className="badge draft">vorläufig</span></> : null}. {imEinsatz.length} {imEinsatz.length === 1 ? "Fach" : "Fächer"} im Einsatz.</>}
        actions={<button type="button" className="button secondary no-print" onClick={() => { void uebersichtApi.druck({ gegenstand: "klasse", gruppenKey }); window.print(); }}><Printer size={18} aria-hidden="true" /> Drucken</button>}
        tabs={<Tabs className="no-print" label="Ansicht der Klasse" current={ansicht} onSelect={(id) => setAnsicht(id as Ansicht)} items={[{ id: "hinweise", label: "Hinweise der Woche" }, { id: "matrix", label: "Matrix" }, { id: "zusammenfassung", label: "Zusammenfassung" }]} />}
      />
      {!leer && <ExportKnoepfe adresse={(format, pseudo) => uebersichtApi.exportAdresse.klasse(gruppenKey, format, pseudo)} mitPseudo />}
      {rechnet && <p className="ue-teil" role="status">Ein Fach rechnet noch. Die Zahlen kommen gleich dazu.</p>}
      {probleme.length > 0 && <div className="notice" role="status"><ul className="ue-liste-schlicht">{probleme.map((t) => <li key={t}>{t}</li>)}</ul><p className="muted small-print">Die übrigen Fächer sind vollständig gezeigt. Gesamtzahlen sind ohne das fehlende Fach gerechnet.</p></div>}
      {leer && <p className="muted">Für diese Klasse liegen noch keine Daten vor. Sobald Kinder in einem Fach der Klasse geübt haben, erscheinen sie hier.</p>}
      {!leer && k.nichtVerknuepft.length > 0 && (
        <p className="muted ue-klein">Nicht verknüpft: {k.nichtVerknuepft.map((n) => `${n.n} in ${fachName(n.fach)}`).join(", ")}. Verknüpfungsgrad {k.verknuepfungsgrad !== null ? prozent(k.verknuepfungsgrad) : "unbekannt"}.</p>
      )}

      {!leer && ansicht === "hinweise" && (
        <>
          <Abschnitt id="hinweise" titel="Hinweise der Woche">
            {k.hinweiseUnvollstaendig && <p className="muted ue-klein" role="status">{HINWEISE_UNVOLLSTAENDIG}</p>}
            {k.hinweise.length === 0 ? (k.hinweiseUnvollstaendig ? null : <p className="muted">Zurzeit gibt es keine Hinweise für diese Klasse.</p>) : (
              <>
                <ul className="ue-hinweise">
                  {sichtbar.map((h, i) => (
                    <li key={i} className={h.positiv ? "positiv" : ""}>
                      {h.zeile && h.name ? <a href={zeilenHref(h.zeile)}>{h.name}</a> : null}
                      {h.name ? ": " : ""}{h.text}{h.fach ? <span className="ue-klein"> ({fachName(h.fach)})</span> : null}
                    </li>
                  ))}
                </ul>
                {k.hinweise.length > sichtbar.length && <button type="button" className="button secondary small no-print" onClick={() => setAlleHinweise(true)}>Weitere anzeigen ({k.hinweise.length - sichtbar.length})</button>}
              </>
            )}
            {k.reichweite && (
              <p className="ue-reichweite">Reichweite in 28 Tagen: {k.reichweite.mehrere} {k.reichweite.mehrere === 1 ? "Kind" : "Kinder"} in mehreren Fächern aktiv, {k.reichweite.einFach} in einem Fach, {k.reichweite.keinFach} in keinem.</p>
            )}
          </Abschnitt>
          {k.fristen.length > 0 && (
            <Abschnitt id="fristen" titel="Fristen der nächsten 14 Tage">
              <ul className="ue-fristen-liste">{k.fristen.map((f) => <li key={f.woche + f.fach}>Woche ab {wocheText(f.woche)}, {fachName(f.fach)}: {f.offen} {f.offen === 1 ? "Kind mit" : "Kinder mit"} offener Hausaufgabe, nächste Frist {datumKurz(f.naechste)}</li>)}</ul>
            </Abschnitt>
          )}
          {/* Im Druck steht die Matrix auch dann dabei, wenn der Reiter „Hinweise der Woche“ offen ist (Querformat) */}
          <div className="ue-nur-druck" aria-hidden="true"><Matrix klasse={k} zeilen={zeilen} ohneKonto={ohneKonto} onVorschlag={setVorschlag} /></div>
        </>
      )}

      {!leer && ansicht === "matrix" && (
        <section aria-label="Matrix">
          <div className="ue-werkzeuge no-print">
            <span id="ue-sort">Sortieren nach</span>
            <Select aria-labelledby="ue-sort" size="sm" value={sortierung} onChange={(v) => setSortierung(v as Sortierung)} options={SORTIERUNGEN.map((s) => ({ value: s.id, label: s.label }))} />
          </div>
          <Matrix klasse={k} zeilen={zeilen} ohneKonto={ohneKonto} onVorschlag={setVorschlag} />
        </section>
      )}

      {!leer && ansicht === "zusammenfassung" && (
        <section aria-labelledby="ue-zus">
          <h2 id="ue-zus" className="ue-h2">Zusammenfassung je Fach</h2>
          <ul className="ue-streifen">
            {k.zusammenfassung.filter((z) => z.imEinsatz).map((z) => (
              <li key={z.fach}>
                <section className="ue-karte" aria-labelledby={`ue-z-${z.fach}`}>
                  <h3 id={`ue-z-${z.fach}`}>{fachName(z.fach)}</h3>
                  <dl className="ue-werte">
                    <div><dt>Kinder im Fach</dt><dd>{z.kinder}</dd></div>
                    <div><dt>aktiv</dt><dd>{z.aktiveKinder} von {z.kinder}</dd></div>
                    <div><dt>Hausaufgaben pünktlich</dt><dd>{z.hausaufgabenPuenktlich === null ? "keine fällig" : prozent(z.hausaufgabenPuenktlich)}</dd></div>
                  </dl>
                  <span className="ue-klein">aktive Kinder je Woche</span>
                  <KinderReihe fach={z.fach} wochen={z.wochen} />
                </section>
              </li>
            ))}
          </ul>
          {k.zusammenfassung.every((z) => !z.imEinsatz) && <p className="muted">In dieser Klasse ist zurzeit kein Fach im Einsatz.</p>}
          {k.reichweite && <p className="ue-reichweite">Reichweite in 28 Tagen: {k.reichweite.mehrere} in mehreren Fächern aktiv, {k.reichweite.einFach} in einem Fach, {k.reichweite.keinFach} in keinem.</p>}
        </section>
      )}

      <footer className="ue-fuss">
        <p>{FUSSZEILE}</p>
        {fussnoten(k).slice(0, 1).map((t) => <p key={t} className="ue-klein">{t}</p>)}
      </footer>
      {vorschlag && <VorschlagDialog zeile={vorschlag} gruppenKey={gruppenKey} onClose={() => setVorschlag(null)} />}
    </div>
  );
}
