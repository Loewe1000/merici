// „Klasse über alle Fächer“ (Paket 11, Plan 8.3 B): Matrix, Hinweise der Woche (Standardansicht), Zusammenfassung je Fach, Fristenleiste, Verknüpfung.
// Sortierung nur nach Name, zuletzt aktiv oder Hinweisen (nie nach Menge oder Leistung). Gesamtzahlen über Fächer sind „vorläufig“ unter 80 Prozent
// Verknüpfung, die Reichweite fehlt dann. Druck: Matrix quer. Texte an Lehrkräfte: sachlich, ohne Anrede.
import { useEffect, useMemo, useState } from "react";
import { ClipboardList, FileText, Printer } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import type { KlasseGesamt, MatrixZeile } from "../../shared/kennzahlen";
import { uebersichtKrumen, useUebersichtQuelle } from "../quellen";
import { Dialog, ErrorBox } from "../common";
import { PageHead, Tabs } from "../layout";
import { Select } from "../Select";
import { WochenDiagramm, WochenLegende, ohneLeerenAnfang } from "./charts";
import { HinweisListe } from "./HinweisListe";
import { Matrix, MatrixLegende } from "./Matrix";
import { AusfallHinweis } from "../verwaltung/Ausfall";
import { Datenschutzzeile, Laden, Seite } from "./Seite";
import { klassenNamen } from "./adressen";
import { Abschnitt } from "./Abschnitt";
import { Anmeldehinweis } from "./Anmeldehinweis";
import { ExportKnoepfe } from "./ExportKnoepfe";
import { FUSSZEILE, HINWEISE_UNVOLLSTAENDIG, SORTIERUNGEN, fehlerText, prozent, fussnoten, hinweiseZaehlung, klassenAnzeige, sortiere, tagMitWochentag, teilstatus, wocheLaeuft, type Sortierung } from "./text";
import { useAnsicht } from "./useAnsicht";
import { useUngespeichert } from "../ungespeichert";
import "./uebersicht.css";

type Ansicht = "hinweise" | "matrix" | "zusammenfassung";

/** „Verknüpfung vorschlagen“: Freitext an die Plattform-Admins; der Server prüft, ob das Kind zu dieser Klasse gehört */
function VorschlagDialog({ zeile, gruppenKey, onClose }: { zeile: MatrixZeile; gruppenKey: string; onClose: () => void }) {
  const { api: uebersichtApi } = useUebersichtQuelle();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [fertig, setFertig] = useState(false);
  useUngespeichert(!fertig && text.trim() !== "");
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
  const quelle = useUebersichtQuelle();
  const { api: uebersichtApi, href: uebersichtHref } = quelle;
  const { daten, fehler, rechnet, neuLaden } = useAnsicht<KlasseGesamt>((nachfrage, signal) => uebersichtApi.klasse(gruppenKey, nachfrage, signal), (k) => k.faecher, `klasse:${gruppenKey}`);
  const [ansicht, setAnsicht] = useState<Ansicht>("hinweise");
  const [sortierung, setSortierung] = useState<Sortierung>("name");
  const [nurAuffaellig, setNurAuffaellig] = useState(false);
  const [alleHinweise, setAlleHinweise] = useState(false);
  const [vorschlag, setVorschlag] = useState<MatrixZeile | null>(null);
  const zeilen = useMemo(() => (daten ? sortiere(daten.zeilen, sortierung) : []), [daten, sortierung]);
  const ohneKonto = useMemo(() => (daten ? sortiere(daten.ohneKonto, sortierung) : []), [daten, sortierung]);
  const crumbs = uebersichtKrumen(quelle);
  useEffect(() => { if (daten) klassenNamen.set(gruppenKey, klassenAnzeige(daten.name, daten.jahrgang)); }, [daten, gruppenKey]);
  /** Zur Tabelle der Konten ohne Verknüpfung springen (die Matrix muss dafür offen sein) */
  const [zuOhneKonto, setZuOhneKonto] = useState(false);
  useEffect(() => {
    if (!zuOhneKonto || ansicht !== "matrix") return;
    setZuOhneKonto(false);
    document.getElementById("ue-ohne-verknuepfung")?.scrollIntoView({ block: "start" });
  }, [zuOhneKonto, ansicht]);
  const zeigeOhneKonto = () => { setAnsicht("matrix"); setNurAuffaellig(false); setZuOhneKonto(true); };
  if (fehler) {
    return (
      <Seite>
        <PageHead crumbs={crumbs} title="Klasse" />
        {fehler === "anmeldung" ? <Anmeldehinweis /> : <ErrorBox message={fehlerText(fehler)} onRetry={fehler === "nicht-erreichbar" || fehler === "sonst" ? neuLaden : undefined} />}
      </Seite>
    );
  }
  if (!daten) return <Seite><PageHead crumbs={crumbs} title="Klasse" /><Laden /></Seite>;
  const k = daten;
  const ausgefallen = k.faecher.filter((f) => f.status === "nicht-erreichbar").map((f) => f.fach);
  const probleme = teilstatus(k.faecher.filter((f) => f.status !== "nicht-erreichbar"));
  const imEinsatz = k.faecher.filter((f) => f.imEinsatz);
  const sichtbar = alleHinweise ? k.hinweise : k.hinweise.slice(0, k.hinweiseSichtbar);
  const leer = k.zeilen.length + k.ohneKonto.length === 0;
  const nichtVerknuepft = k.nichtVerknuepft.reduce((n, x) => n + x.n, 0);
  const fachReihe = (fach: string) => { const i = k.faecher.findIndex((f) => f.fach === fach); return i < 0 ? 99 : i; };
  const kinderJeFach = new Map(k.zusammenfassung.map((z) => [z.fach, z.kinder]));
  // „läuft noch“: Die letzte Woche der Reihen ist die Woche von heute
  const laufendDiagramm = (wochen: readonly { ab: string }[]) => wochen.length > 0 && wocheLaeuft(wochen[wochen.length - 1]!.ab, k.heute);
  const druck = () => { void uebersichtApi.druck({ gegenstand: "klasse", gruppenKey }); window.print(); };
  const reichweiteSumme = k.reichweite ? k.reichweite.keinFach + k.reichweite.einFach + k.reichweite.mehrere : 0;
  // Übersteigt die Summe die Kinderzahl der Klasse (Doppelzählungen, solange Konten nicht verbunden sind), steht der Satz nicht da: Er wäre nicht aufzulösen
  const reichweiteSatz = k.reichweite && reichweiteSumme > 0 && reichweiteSumme <= k.bekannteKinder
    ? `${k.reichweite.mehrere} von ${reichweiteSumme} Kindern haben in den letzten 28 Tagen in mindestens zwei Fächern geübt, ${k.reichweite.einFach} in einem Fach und ${k.reichweite.keinFach} in keinem.`
    : null;
  return (
    <Seite klasse="ue-klasse">
      <PageHead
        crumbs={crumbs}
        title={klassenAnzeige(k.name, k.jahrgang)}
        meta={<>{k.bekannteKinder} {k.bekannteKinder === 1 ? "Kind" : "Kinder"}, {imEinsatz.length} {imEinsatz.length === 1 ? "Fach" : "Fächer"} im Einsatz{k.vorlaeufig && k.verknuepfungsgrad !== null ? <>, <span className="badge draft">vorläufig</span></> : null}{nichtVerknuepft > 0 && <button type="button" className="ue-sprungmarke" title="Zur Liste der Konten, die noch nicht über die Fächer verbunden sind" onClick={zeigeOhneKonto}>{nichtVerknuepft} {nichtVerknuepft === 1 ? "Konto" : "Konten"} ohne Verknüpfung</button>}</>}
        actions={<>
          {!leer && ansicht === "matrix" && <ExportKnoepfe adresse={(format, pseudo) => uebersichtApi.exportAdresse.klasse(gruppenKey, format, pseudo)} mitPseudo />}
          {quelle.verwaltung && !leer && <a className="button secondary no-print" href={uebersichtHref.bogen(gruppenKey)}><ClipboardList size={18} aria-hidden="true" /> Gesprächsbögen</a>}
          {quelle.verwaltung && !leer && <a className="button secondary no-print" href={uebersichtHref.elternabend(gruppenKey)}><FileText size={18} aria-hidden="true" /> Blatt für den Elternabend</a>}
          <button type="button" className="button secondary no-print" onClick={druck}><Printer size={18} aria-hidden="true" /> Drucken</button>
        </>}
        tabs={<Tabs className="no-print" label="Ansicht der Klasse" current={ansicht} onSelect={(id) => setAnsicht(id as Ansicht)} items={[{ id: "hinweise", label: "Hinweise der Woche" }, { id: "matrix", label: "Matrix" }, { id: "zusammenfassung", label: "Zusammenfassung" }]} />}
      />
      <Datenschutzzeile />
      {rechnet && <p className="ue-teil" role="status"><span className="spinner" aria-hidden="true" />Ein Fach rechnet noch. Die Zahlen kommen gleich dazu.</p>}
      <AusfallHinweis faecher={ausgefallen} folge={(n) => `Zahlen über mehrere Fächer sind ohne ${n} gerechnet, die übrigen Fächer sind vollständig.`} />
      {probleme.length > 0 && <div className="notice" role="status"><ul className="ue-liste-schlicht">{probleme.map((t) => <li key={t}>{t}</li>)}</ul><p className="muted small-print">Die übrigen Fächer sind vollständig gezeigt. Gesamtzahlen sind ohne das fehlende Fach gerechnet.</p></div>}
      {leer && <p className="muted">Für diese Klasse liegen noch keine Daten vor. Sobald Kinder in einem Fach der Klasse geübt haben, erscheinen sie hier.</p>}
      {!leer && ansicht === "hinweise" && (
        <>
          <Abschnitt id="hinweise" titel="Hinweise der Woche">
            {k.hinweiseUnvollstaendig && <p className="ue-klein" role="status">{HINWEISE_UNVOLLSTAENDIG}</p>}
            {k.hinweise.length === 0 ? (k.hinweiseUnvollstaendig ? null : <p className="muted">Zurzeit gibt es keine Hinweise für diese Klasse.</p>) : (
              <>
                <p className="ue-klein" style={{ margin: "0 0 8px" }}>{hinweiseZaehlung(k.hinweise, k.bekannteKinder)}.</p>
                <HinweisListe hinweise={sichtbar} />
                {k.hinweise.length > sichtbar.length && <button type="button" className="link-button small no-print ue-mehr-link" onClick={() => setAlleHinweise(true)}>Weitere anzeigen ({k.hinweise.length - sichtbar.length})</button>}
              </>
            )}
          </Abschnitt>
          {k.fristen.length > 0 && (
            <Abschnitt id="fristen" titel="Hausaufgaben mit Frist in den nächsten 14 Tagen">
              <p className="ue-klein" style={{ margin: "0 0 8px" }}>Kinder, die bis zur Frist noch nicht abgegeben haben, nach nächster Frist geordnet. „Heute“ gilt bis zum Ende des Tages. Ein Kind zählt in jedem Fach, in dem es fehlt.</p>
              <div className="ue-tabelle-wrap ue-fristen">
                <table className="ue-tabelle">
                  <thead><tr><th scope="col">Frist</th><th scope="col">Fach</th><th scope="col" className="zahl">Noch nicht abgegeben</th></tr></thead>
                  <tbody>
                    {[...k.fristen].sort((a, b) => (a.naechste ?? "9").localeCompare(b.naechste ?? "9") || fachReihe(a.fach) - fachReihe(b.fach)).map((f, i, alle) => {
                      const frist = !f.naechste ? "ohne Frist" : f.naechste === k.heute ? "heute" : tagMitWochentag(f.naechste);
                      const folge = i > 0 && (alle[i - 1]!.naechste ?? "") === (f.naechste ?? "");
                      return <tr key={f.woche + f.fach} className={folge ? "folge" : ""}><th scope="row" className="ue-nb">{folge ? <span className="sr-only">{frist}</span> : frist}</th><td>{fachName(f.fach)}</td><td className="zahl">{f.offen}{kinderJeFach.get(f.fach) ? <small className="ue-von"> von {kinderJeFach.get(f.fach)}</small> : null}</td></tr>;
                    })}
                  </tbody>
                </table>
              </div>
            </Abschnitt>
          )}
          {nichtVerknuepft > 0 && (
            <p className="ue-teil no-print-bg" role="note">
              <span>Noch nicht über die Fächer verbunden: {nichtVerknuepft} {nichtVerknuepft === 1 ? "Konto" : "Konten"} ({k.nichtVerknuepft.map((n) => `${n.n} in ${fachName(n.fach)}`).join(", ")}). Zahlen über mehrere Fächer sind deshalb ungenau. In der Matrix lassen sie sich zur Verknüpfung vorschlagen.</span>
              <button type="button" className="link-button small no-print" onClick={zeigeOhneKonto}>In der Matrix anzeigen</button>
            </p>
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
            <label className="ue-nur-auffaellig"><input type="checkbox" checked={nurAuffaellig} onChange={(e) => setNurAuffaellig(e.target.checked)} /> Nur Kinder mit Hinweis</label>
          </div>
          <Matrix klasse={k} zeilen={zeilen} ohneKonto={ohneKonto} onVorschlag={setVorschlag} nurAuffaellig={nurAuffaellig} />
        </section>
      )}

      {!leer && ansicht === "zusammenfassung" && (
        <section aria-labelledby="ue-zus">
          <h2 id="ue-zus" className="ue-h2 ue-kopf-abstand">Zusammenfassung je Fach</h2>
          <ul className="ue-streifen ue-streifen-zwei">
            {k.zusammenfassung.filter((z) => z.imEinsatz).map((z) => {
              const punkte = ohneLeerenAnfang(z.wochen.map((w) => ({ ab: w.ab, wert: w.aktiveKinder, ferien: w.ferien })));
              const laeuft = laufendDiagramm(punkte);
              return (
                <li key={z.fach}>
                  <section className="ue-karte" aria-labelledby={`ue-z-${z.fach}`}>
                    <h3 id={`ue-z-${z.fach}`}>{fachName(z.fach)}, {z.kinder} {z.kinder === 1 ? "Kind" : "Kinder"}</h3>
                    <dl className="ue-werte">
                      <div><dt>Aktiv in 7 Schultagen</dt><dd>{z.aktiveKinder} von {z.kinder}</dd></div>
                      <div><dt>Hausaufgaben pünktlich</dt><dd>{z.hausaufgabenPuenktlich === null ? "keine fällig" : prozent(z.hausaufgabenPuenktlich)}</dd></div>
                    </dl>
                    <div className="ue-anteil" role="img" aria-label={`${z.aktiveKinder} von ${z.kinder} Kindern`}><span style={{ width: `${z.kinder > 0 ? Math.min(100, Math.round((z.aktiveKinder / z.kinder) * 100)) : 0}%` }} /></div>
                    <div className="ue-diagramm-fuss">
                      <span className="ue-klein">Kinder mit Übung je Woche</span>
                      {punkte.length > 0 ? <WochenDiagramm punkte={punkte} max={Math.max(1, z.kinder)} einheit="Kinder" titel={`${fachName(z.fach)}, Kinder mit Übung je Woche`} hoch={48} laufend={laeuft} /> : <p className="ue-klein" style={{ margin: 0 }}>Noch keine Daten.</p>}
                    </div>
                  </section>
                </li>
              );
            })}
          </ul>
          <p className="ue-klein ue-abstand-oben">Die Skala der Balken reicht bis zur Zahl der Kinder im Fach. Ein flacher Strich heißt: in dieser Woche hat kein Kind geübt.{k.zusammenfassung.some((z) => z.imEinsatz && laufendDiagramm(z.wochen)) ? " Die letzte Woche läuft noch und ist gestrichelt." : ""}</p>
          <WochenLegende ferien={k.zusammenfassung.some((z) => z.imEinsatz && z.wochen.some((w) => w.ferien && w.aktiveKinder === 0))} laufend={k.zusammenfassung.some((z) => z.imEinsatz && laufendDiagramm(z.wochen))} />
          {k.zusammenfassung.every((z) => !z.imEinsatz) && <p className="muted">In dieser Klasse ist zurzeit kein Fach im Einsatz.</p>}
          {reichweiteSatz && (
            <>
              <h2 className="ue-h2 ue-reichweite-kopf">Reichweite</h2>
              <p className="ue-reichweite ue-abstand-oben">{reichweiteSatz}</p>
            </>
          )}
        </section>
      )}

      <footer className="ue-fuss">
        <p>{FUSSZEILE}</p>
        {fussnoten(k, nichtVerknuepft > 0).slice(0, 1).map((t) => <p key={t}>{t}</p>)}
      </footer>
      {vorschlag && <VorschlagDialog zeile={vorschlag} gruppenKey={gruppenKey} onClose={() => setVorschlag(null)} />}
    </Seite>
  );
}
