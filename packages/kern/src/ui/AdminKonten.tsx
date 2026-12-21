// Verwaltung, Reiter „Konten“ (Plan einheitliche Anmeldung, 3.6, Paket 8b): Zuordnungen zwischen den Fächern. Zwei Bereiche, streng getrennt:
//   - Fach-Admin: nur Personen MIT Zuordnung in diesem Fach, Trennen. Nie ein Hinweis auf andere Fächer, nie eine Zahl daraus (2.5).
//   - Plattform-Admin (Betreiberliste, frische Anmeldung, bei zwei Personen Zweitbestätigung): Personenliste mit „auch in“, Zweifelsfälle,
//     Zusammenführen, Fach-Personen von Hand verknüpfen (auch Kinder ohne Konto-Person, etwa mit Anmeldecode: die Konto-Person entsteht erst dabei),
//     Trennen, Sperren, Entsperren, Anträge der Lehrkräfte, Auskunft (nur Zahlen). Löschen über Fächer gibt es hier nicht.
// Der Server entscheidet alles (kern/server/konto/admin-routes.ts); diese Seite zeigt nur, was er liefert, und leitet Ablehnungen in
// verständliche Nachfragen um. Zusammenführen fragt vorher beim Server nach (Vorprüfung ohne Wirkung) und lässt die zutreffenden Punkte
// (Rollen, Einzelkind-Rechte, Sperrliste) ausdrücklich bestätigen, bevor die Anfrage geht: So trägt auch eine Zweitbestätigung die
// Ausnahme. Listen holt der Server seitenweise (Suche, Fach und „mehrere Fächer“ filtert er, nicht diese Seite). Texte an Lehrkräfte:
// sachlich, ohne Anrede.
import { useCallback, useEffect, useRef, useState } from "react";
import { Ban, ChevronDown, GitMerge, Info, KeyRound, Link2, Link2Off, MoreHorizontal, ShieldCheck, UserCheck } from "lucide-react";
import { kontoUebersichtAktiv } from "../api-basis";
import { profil } from "../shared/profil";
import { gemerkterStatus, statusLaden, type FachZuordnungenApi } from "../konto-admin-api";
import { KontoQuelleRahmen, useKontoQuelle, type KontoQuelle } from "./quellen";
import { FACH_NAMEN, fachName } from "../shared/konto-types";
import type { AntragZeile, AuskunftSicht, FachGriff, FachPersonZeile, FachSuchZeile, FreigabeZeile, KontoAdminStatus, PersonZeile, Seite, VerknuepfenVorpruefung, VorschlagZeile, ZugriffsZeile, ZusammenErgebnis } from "../shared/konto-admin-types";
import { ConfirmDialog, Dialog, ErrorBox, Loading } from "./common";
import { AdminKlassenleitung, Bereich, datumText, datumZeitText } from "./AdminKlassenleitung";
import { klassenName } from "./uebersicht/text";
import { Pop, Tabs, type TabItem } from "./layout";
import { Select } from "./Select";
import { verwaltungHref } from "./verwaltung/adressen";
import {
  alleBestaetigt, ausnahmeFuerCode, auswahlUmschalten, fachPersonKurz, fachSuchText, FACHSUCHE_MIN, FRISCH_HINWEIS, FREIGABE_NEU_ANFRAGEN, fehlerSicht,
  freigabeArtText, freigabeFachPersonenText, grundText, KONTO_ZAEHLER_TEXT, kuerzungText, neuePersonenText, personText, rolleText, tabellenText, zuordnungText,
  vorschlagSeiteText, zusammenAngaben, zusammenPunkte, zweitHinweis, KNOPF_NICHT_DIESELBE, KNOPF_VERBINDEN,
  type Ausnahme, type ZusammenPunkt,
} from "./konto-admin-text";
import "./konto-admin.css";

// ---------------------------------------------------------------------------------------------------------------------------------
// kleine Bausteine

function useLaden<T>(laden: () => Promise<T>, aktiv: boolean) {
  const [daten, setDaten] = useState<T | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [zaehler, setZaehler] = useState(0);
  useEffect(() => {
    if (!aktiv) return;
    let weg = false;
    laden().then((d) => { if (!weg) { setDaten(d); setFehler(null); } }).catch((e) => { if (!weg) setFehler(fehlerSicht(e).text); });
    return () => { weg = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zaehler, aktiv]);
  return { daten, fehler, neu: useCallback(() => setZaehler((n) => n + 1), []) };
}

/** Wert, der sich erst setzt, wenn er eine Weile gleich blieb (Suchfeld: nicht bei jedem Buchstaben eine Anfrage) */
function useVerzoegert<T>(wert: T, ms: number): T {
  const [spaeter, setSpaeter] = useState(wert);
  useEffect(() => {
    const t = window.setTimeout(() => setSpaeter(wert), ms);
    return () => window.clearTimeout(t);
  }, [wert, ms]);
  return spaeter;
}

/**
 * Eine Liste, die der Server seitenweise liefert: lädt die erste Seite neu, wenn sich `abhaengig` ändert (Filter) oder `neu` gerufen wird, und hängt mit
 * `mehrLaden` die nächste an. Alte Zeilen bleiben stehen, bis die neuen da sind (kein Aufblitzen). `gesamt` ist die Zahl aller Treffer.
 */
export interface SeitenListe<T> { zeilen: T[] | null; gesamt: number; fehler: string | null; neu: () => void; mehrLaden: () => void; ladeMehr: boolean }
export function useSeitenListe<T>(laden: (offset: number) => Promise<Seite<T>>, abhaengig: readonly unknown[]): SeitenListe<T> {
  const [zeilen, setZeilen] = useState<T[] | null>(null);
  const [gesamt, setGesamt] = useState(0);
  const [fehler, setFehler] = useState<string | null>(null);
  const [ladeMehr, setLadeMehr] = useState(false);
  const [zaehler, setZaehler] = useState(0);
  const lauf = useRef(0);
  const ladenRef = useRef(laden);
  ladenRef.current = laden;
  useEffect(() => {
    const mein = ++lauf.current;
    ladenRef.current(0)
      .then((s) => { if (mein === lauf.current) { setZeilen(s.zeilen); setGesamt(s.gesamt); setFehler(null); } })
      .catch((e) => { if (mein === lauf.current) setFehler(fehlerSicht(e).text); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...abhaengig, zaehler]);
  const mehrLaden = useCallback(() => {
    const mein = lauf.current;
    setLadeMehr(true);
    ladenRef.current(zeilen?.length ?? 0)
      .then((s) => { if (mein === lauf.current) { setZeilen((alt) => [...(alt ?? []), ...s.zeilen]); setGesamt(s.gesamt); } })
      .catch((e) => { if (mein === lauf.current) setFehler(fehlerSicht(e).text); })
      .finally(() => setLadeMehr(false));
  }, [zeilen?.length]);
  return { zeilen, gesamt, fehler, neu: useCallback(() => setZaehler((n) => n + 1), []), mehrLaden, ladeMehr };
}

/** Suchfeld im Stil der übrigen Felder (Beschriftung darüber, runder Rahmen, feste Höhe) */
/** Suchfeld der Listen (auch Verwaltung → Rollen) */
export function SuchFeld({ label, value, onChange, placeholder, hilfe }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; hilfe?: string }) {
  return (
    <label className="field ka-suche">
      <span>{label}</span>
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
      {hilfe && <small className="ka-hilfe">{hilfe}</small>}
    </label>
  );
}

/** Hinweis auf eine gekürzte Liste mit „Weitere laden“ (Server liefert höchstens eine Seite je Anfrage) */
export function Kuerzung({ liste, was, weitere = true }: { liste: SeitenListe<unknown>; was: string; weitere?: boolean }) {
  const text = liste.zeilen ? kuerzungText(liste.zeilen.length, liste.gesamt, was) : null;
  if (!text) return null;
  return (
    <div className="notice notice-info ka-kuerzung" role="status">
      <p>{text}{weitere ? " Mit Suche oder Filter eingrenzen oder weitere laden." : " Nach dem Bearbeiten erscheinen die weiteren."}</p>
      {weitere && <button type="button" className="button small secondary" disabled={liste.ladeMehr} onClick={liste.mehrLaden}>{liste.ladeMehr ? "Einen Moment …" : "Weitere laden"}</button>}
    </div>
  );
}

/** Eine Aktion mit Wartezustand, Fehlermeldung und Erfolgsmeldung; danach lädt der Aufrufer neu (auch bei einem Fehler: `beiFehler`) */
function useAktion(danach: () => void, beiFehler?: (f: { text: string; code?: string; frisch: boolean }) => void) {
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState<{ text: string; frisch: boolean } | null>(null);
  const [meldung, setMeldung] = useState<string | null>(null);
  async function run<T>(f: () => Promise<T>, ok: string | ((ergebnis: T) => string), bei?: (err: unknown) => boolean): Promise<boolean> {
    setBusy(true);
    setFehler(null);
    setMeldung(null);
    try {
      const ergebnis = await f();
      setMeldung(typeof ok === "string" ? ok : ok(ergebnis));
      danach();
      return true;
    } catch (err) {
      const f = fehlerSicht(err);
      if (!bei?.(err)) setFehler(f);
      beiFehler?.(f);
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, fehler, meldung, run, zeigeFehler: (text: string) => { setMeldung(null); setFehler({ text, frisch: false }); } };
}

/** Rückmeldung (Erfolg und Fehler) am unteren Rand des sichtbaren Bereichs: nah an der Liste, auf der geklickt wurde, nicht oben im Abschnitt */
function Rueckmeldung({ fehler, meldung }: { fehler: { text: string; frisch: boolean } | null; meldung: string | null }) {
  if (!fehler && !meldung) return null;
  return (
    <div className="ka-rueck">
      {fehler && <ErrorBox message={fehler.frisch ? `${fehler.text} ${FRISCH_HINWEIS}` : fehler.text} />}
      {meldung && <p className="notice notice-ok" role="status">{meldung}</p>}
    </div>
  );
}

/**
 * Status der Verwaltung des Kontos für die Reiterleiste der Verwaltung: undefined = lädt noch, null = nicht lesbar, sonst der Status.
 * Der Reiter „Konten“ erscheint nur, wenn kontenTabSichtbar(status) gilt (Schicht läuft, Fach-Admin oder Plattform-Admin). Der Status wird kurz
 * zwischengespeichert (konto-admin-api.ts): Wechselt man den Reiter, steht er sofort da, statt dass „Konten“ kurz fehlt.
 */
export function useKontoAdminStatus(): KontoAdminStatus | null | undefined {
  const [status, setStatus] = useState<KontoAdminStatus | null | undefined>(() => gemerkterStatus() ?? undefined);
  useEffect(() => {
    let weg = false;
    statusLaden().then((s) => { if (!weg) setStatus(s); }).catch(() => { if (!weg) setStatus((alt) => alt ?? null); });
    return () => { weg = true; };
  }, []);
  return status;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Reiter

/** Der Reiter „Konten“ (nur sichtbar, wenn der Status Schicht und eine Berechtigung meldet, siehe konto-admin-text.ts kontenTabSichtbar) */
export function AdminKonten({ quelle }: { quelle?: KontoQuelle } = {}) {
  return <KontoQuelleRahmen quelle={quelle}><AdminKontenSeite /></KontoQuelleRahmen>;
}

function AdminKontenSeite() {
  const { kontoAdmin } = useKontoQuelle();
  const [status, setStatus] = useState<KontoAdminStatus | null>(() => kontoAdmin.gemerkterStatus());
  const [fehler, setFehler] = useState<string | null>(null);
  /** Status neu vom Server lesen (nach Aktionen, beim Zurückkehren in den Tab, jede Minute): „frisch“ läuft nach 15 Minuten ab */
  const neuStatus = useCallback(() => {
    kontoAdmin.statusLaden({ neu: true }).then((s) => { setStatus(s); setFehler(null); }).catch((e) => setFehler((alt) => alt ?? fehlerSicht(e).text));
  }, [kontoAdmin]);
  useEffect(() => {
    let weg = false;
    kontoAdmin.statusLaden().then((s) => { if (!weg) { setStatus(s); setFehler(null); } }).catch((e) => { if (!weg) setFehler(fehlerSicht(e).text); });
    return () => { weg = true; };
  }, [kontoAdmin]);
  const plattformAdmin = !!status?.plattformAdmin;
  useEffect(() => {
    if (!plattformAdmin) return;
    const takt = window.setInterval(neuStatus, 60_000);
    const sichtbar = () => { if (document.visibilityState === "visible") neuStatus(); };
    document.addEventListener("visibilitychange", sichtbar);
    return () => { window.clearInterval(takt); document.removeEventListener("visibilitychange", sichtbar); };
  }, [plattformAdmin, neuStatus]);

  if (!status) return fehler ? <ErrorBox message={fehler} onRetry={neuStatus} /> : <Loading />;
  if (!status.schicht) return <p className="muted">Das gemeinsame Konto ist in diesem Fach nicht eingeschaltet. Die Verwaltung der Zuordnungen steht erst mit der Konto-Schicht zur Verfügung.</p>;
  return (
    <div className="ka-seite">
      <p className="muted ka-einleitung">
        Konten derselben Person in verschiedenen Fächern verbinden oder trennen. Ergebnisse und Rechte bleiben je Fach.
      </p>
      {status.plattformAdmin
        ? (
          <>
            <PlattformBereich status={status} neuStatus={neuStatus} />
            {status.fachAdmin && <FachBereich eingeklappt />}
          </>
        )
        : (
          <>
            {status.fachAdmin && <FachBereich />}
            <p className="muted small-print">Fachübergreifende Funktionen (Zusammenführen, Sperren, Zweifelsfälle) sind Plattform-Admins vorbehalten.</p>
          </>
        )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Fach-Admin: nur dieses Fach

/**
 * Der Teil dieses Fachs, gleichrangig neben „Plattform“ (eigene Überschrift, Trennlinie, gleicher Abstand). `eingeklappt`: bei Plattform-Admins ans
 * Ende gesetzt und hinter einer sichtbar aufklappbaren Zeile (dort gibt es dieselbe Suche unter „Personen“, mit mehr Möglichkeiten).
 * Ohne `fach` und `api` gilt das eigene Fach; die Verwaltung an der Wurzel reicht beides je Fach herein.
 */
export function FachBereich({ eingeklappt = false, fach, api }: { eingeklappt?: boolean; fach?: string; api?: FachZuordnungenApi }) {
  const eigene = useKontoQuelle().kontoAdmin;
  const kontoAdminApi = api ?? eigene;
  const id = fach ? `ka-fach-${fach}` : "ka-fach";
  const [suche, setSuche] = useState("");
  const gesucht = useVerzoegert(suche.trim(), 300);
  const sucht = gesucht.length >= FACHSUCHE_MIN;
  // Ohne Suche gibt es keine Liste: Wer getrennt werden soll, wird gesucht. So steht kein „Trennen“ neben Personen, die nichts zu trennen haben.
  const liste = useSeitenListe((offset) => (sucht ? kontoAdminApi.fachZuordnungen({ suche: gesucht, offset }) : Promise.resolve({ zeilen: [], gesamt: 0 })), [gesucht, sucht]);
  const aktion = useAktion(liste.neu);
  const [frage, setFrage] = useState<FachPersonZeile | null>(null);
  const { zeilen, fehler } = liste;

  const titel = fach ? fachName(fach) : `Dieses Fach (${profil.fach})`;
  const inhalt = (
    <>
      <p className="muted">Falsch verbunden? Nach der Person suchen und trennen.</p>
      <SuchFeld label="Person suchen" value={suche} onChange={setSuche} placeholder="Name der Person" hilfe={`Mindestens ${FACHSUCHE_MIN} Zeichen. Es gibt keine Liste aller Personen.`} />
      {fehler && <ErrorBox message={fehler} onRetry={liste.neu} />}
      {sucht && !zeilen && !fehler && <Loading />}
      {sucht && zeilen && (
        <>
          <Kuerzung liste={liste} was="Personen" />
          {zeilen.length === 0 ? <p className="muted">Keine Person mit diesem Namen.</p> : (
            <ul className="list ka-liste">
              {zeilen.map((p) => (
                <li key={p.userId} className="row compact ka-zeile">
                  <span className="row-main">
                    <span className="row-title">{p.name || "ohne Namen"}</span>
                    <span className="row-meta">{rolleText(p.rolle)}</span>
                  </span>
                  <button type="button" className="button small secondary" disabled={aktion.busy} aria-label={`${p.name || "Person"} trennen`} onClick={() => setFrage(p)}><Link2Off size={16} aria-hidden="true" /> Trennen</button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <Rueckmeldung fehler={aktion.fehler} meldung={aktion.meldung} />
      {frage && (
        <ConfirmDialog
          title="Verbindung trennen?"
          text={`${frage.name || "Diese Person"} wird von den Konten in anderen Fächern gelöst und bekommt ein eigenes Konto. Das Paar wird nie wieder automatisch verbunden, wieder verbinden können nur Plattform-Admins. Die Daten in den Fächern bleiben unverändert. Die Antwort ist immer dieselbe, auch wenn es nichts zu trennen gab. Für diesen Vorgang ist eine frische Anmeldung nötig.`}
          confirmLabel="Trennen"
          danger
          onCancel={() => setFrage(null)}
          onConfirm={() => { const p = frage; setFrage(null); void aktion.run(() => kontoAdminApi.fachTrennen(p.userId), "Die Verbindung ist gelöst, soweit es eine gab."); }}
        />
      )}
    </>
  );
  return (
    <section className="section ka-fachteil" aria-labelledby={id}>
      <h2 id={id} className="section-title">{titel}</h2>
      {eingeklappt ? (
        <details className="ka-aufklapp">
          <summary>Verbindung trennen<span className="ka-aufklapp-hinweis">Person suchen und die Verbindung zu anderen Fächern lösen</span></summary>
          {inhalt}
        </details>
      ) : inhalt}
    </section>
  );
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Plattform-Admin

/** Schalter der Zusammenführung, die ein Wiederholen ausdrücklich bestätigt (rollenAusnahme, kinderRechteBestaetigt, trotzSperrliste) */
type Zusatz = Partial<Record<Ausnahme["schalter"], boolean>>;

/** Nachfrage nach einer abgelehnten Operation, die eine ausdrückliche Bestätigung aufhebt (Rückfall, falls sich der Stand nach der Vorprüfung geändert hat) */
interface Nachfrage { text: string; ausnahme: Ausnahme; senden: (zusatz: Zusatz) => Promise<ZusammenErgebnis | null> }

/**
 * Eine Zusammenführung, die im Dialog vorgeprüft und bestätigt wird: Angaben für den Server (Person-ID oder fach:userId), Anzeige, ggf. der Zweifelsfall.
 * `manuell` gesetzt: Fach-Personen von Hand verknüpfen (Paket 13), auch solche ohne Konto-Person; dann gelten die Griffe (Fach, users.id).
 */
interface ZusammenFrage { a: string; b: string; text: string; vorschlag?: string; manuell?: { a: FachGriff; b: FachGriff } }

/** Eine in der Auswahl gewählte Fach-Person (Name und Rolle nur zur Anzeige, der Server liest beides selbst aus der Fach-Zeile) */
interface GewaehltePerson extends FachGriff { name: string; rolle: string }

/** Unterreiter der Plattform-Ansicht; „Klassenleitung“ und „Protokoll“ nur im Fach, in der Verwaltung an der Wurzel sind das eigene Seiten */
type KontenReiter = "offen" | "personen" | "klassen" | "protokoll";

function PlattformBereich({ status, neuStatus }: { status: KontoAdminStatus; neuStatus: () => void }) {
  const { kontoAdmin: kontoAdminApi, alleFaecher } = useKontoQuelle();
  const [suche, setSuche] = useState("");
  const gesucht = useVerzoegert(suche.trim(), 300);
  const [nurMehrere, setNurMehrere] = useState(false);
  const [fach, setFach] = useState("");
  // „mehrere Fächer“, Fach und Suche filtert der Server, sonst gälten sie nur für die ersten 500 Personen
  const personen = useSeitenListe((offset) => kontoAdminApi.personen({ mehrere: nurMehrere, fach: fach || undefined, suche: gesucht, offset }), [nurMehrere, fach, gesucht]);
  const vorschlaege = useSeitenListe(() => kontoAdminApi.vorschlaege(), []);
  const freigaben = useLaden(() => kontoAdminApi.freigaben(), true);
  const antraege = useSeitenListe(() => kontoAdminApi.antraege(), []);
  const alleNeu = () => { personen.neu(); vorschlaege.neu(); freigaben.neu(); antraege.neu(); neuStatus(); };
  // eine abgelehnte frische Anmeldung ist ein Zeichen, dass der Status veraltet war
  const aktion = useAktion(alleNeu, (f) => { if (f.frisch) neuStatus(); });
  const [nachfrage, setNachfrage] = useState<Nachfrage | null>(null);
  /** „Nicht dieselbe Person“ merkt sich das Paar für immer: vorher fragen, nicht nur im Tooltip stehen lassen */
  const [ablehnFrage, setAblehnFrage] = useState<VorschlagZeile | null>(null);
  const [zusammenFrage, setZusammenFrage] = useState<ZusammenFrage | null>(null);
  /** zählt hoch, wenn eine Zusammenführung abgeschickt wurde: Die Personenliste nimmt dann ihre Auswahl zurück */
  const [auswahlZaehler, setAuswahlZaehler] = useState(0);
  const [auskunftFuer, setAuskunftFuer] = useState<string | null>(null);
  /** Fach-Person aus einem Antrag der Lehrkraft, die als Seite A der Verknüpfung vorbelegt wird (`nr` zählt hoch, damit dieselbe Wahl erneut greift) */
  const [vorgabe, setVorgabe] = useState<(GewaehltePerson & { nr: number }) | null>(null);
  /** Unterreiter der Plattform-Ansicht: Offenes (Alltag) vor Personen, Klassenleitung und Protokoll (selten) */
  const [reiter, setReiter] = useState<KontenReiter>("offen");
  const uebersicht = kontoUebersichtAktiv();
  /** offene Anträge auf Klassenleitung (null: noch nicht gelesen oder nicht eingeschaltet) */
  const [klAntraege, setKlAntraege] = useState<number | null>(null);
  const offenGeladen = !!vorschlaege.zeilen && !!freigaben.daten && !!antraege.zeilen && (!uebersicht || klAntraege !== null);
  // In der Verwaltung an der Wurzel werden Anträge auf Klassenleitung nur unter „Klassenleitung“ bearbeitet: Hier stehen nur Zahl und Link, gezählt wird dort
  const klHier = alleFaecher ? 0 : klAntraege ?? 0;
  const offenZahl = (vorschlaege.zeilen ? vorschlaege.gesamt : 0) + (freigaben.daten?.length ?? 0) + (antraege.zeilen ? antraege.gesamt : 0) + klHier;
  /** Zahl aller Personen für den Reiter: nur aus der Liste ohne Suche und Filter */
  const [personenZahl, setPersonenZahl] = useState<number | null>(null);
  const ungefiltert = !gesucht && !suche.trim() && !nurMehrere && !fach;
  useEffect(() => { if (ungefiltert && personen.zeilen) setPersonenZahl(personen.gesamt); }, [ungefiltert, personen.zeilen, personen.gesamt]);

  // Reihenfolge wie die Abschnitte darunter
  const offenSumme = offenSummeText([
    [klHier, "Antrag auf Klassenleitung", "Anträge auf Klassenleitung"],
    [vorschlaege.zeilen ? vorschlaege.gesamt : 0, "Zweifelsfall", "Zweifelsfälle"],
    [freigaben.daten?.length ?? 0, "zweite Bestätigung", "zweite Bestätigungen"],
    [antraege.zeilen ? antraege.gesamt : 0, "Meldung", "Meldungen"],
  ]);
  /** Bereiche ohne Fälle stehen nicht einzeln da (leere Überschriften wirken wie Fußzeilen), sondern gesammelt in einer Zeile am Ende */
  const leereBereiche = [
    !alleFaecher && uebersicht && klAntraege === 0 ? "Kein Antrag auf Klassenleitung." : "",
    vorschlaege.zeilen && !vorschlaege.fehler && vorschlaege.gesamt === 0 ? "Keine Zweifelsfälle." : "",
    !alleFaecher && status.zweitbestaetigung && freigaben.daten && freigaben.daten.length === 0 ? "Keine Anfrage wartet auf eine zweite Bestätigung." : "",
    antraege.zeilen && !antraege.fehler && antraege.gesamt === 0 ? "Keine Meldung einer Lehrkraft." : "",
  ].filter(Boolean);

  const nameVon = useCallback((id: string) => {
    const p = personen.zeilen?.find((x) => x.id === id);
    return p ? personText(p) : `Person ${id.slice(0, 8)}`;
  }, [personen.zeilen]);

  /** Zusammenführen oder Verknüpfen mit Rückfrage bei Regeln, die eine ausdrückliche Bestätigung kennen (Rückfall; der Normalfall ist der Dialog mit der Vorprüfung) */
  const zusammen = (senden: (zusatz: Zusatz) => Promise<ZusammenErgebnis | null>) =>
    aktion.run(
      () => senden({}),
      (e) => zusammenText(e),
      (err) => {
        const f = fehlerSicht(err);
        const ausnahme = ausnahmeFuerCode(f.code);
        if (!ausnahme) return false;
        setNachfrage({ text: f.text, ausnahme, senden });
        return true;
      },
    );

  const reiterListe: TabItem[] = [
    { id: "offen", label: "Offen", count: offenZahl, countTitle: "Offene Fälle, die auf eine Entscheidung warten" },
    { id: "personen", label: "Personen", ...(alleFaecher ? { count: personenZahl, countTitle: "Personen mit Konto" } : {}) },
    ...(uebersicht && !alleFaecher ? [{ id: "klassen", label: "Klassenleitung" }, { id: "protokoll", label: "Protokoll" }] : []),
  ];

  const zweitFrage = status.zweitbestaetigung ? "Welche Fälle brauchen eine zweite Person?" : "Nur eine Plattform-Admin-Person eingetragen";
  const zweitText = status.zweitbestaetigung ? (
    <>
      <p className="muted">Diese Fälle wirken erst, wenn eine zweite Plattform-Admin-Person sie bestätigt:</p>
      <ul className="ka-punkte-liste">
        <li>Zusammenführen mit Lehrkräften</li>
        <li>Zusammenführen über Rollen hinweg</li>
        <li>Zusammenführen mit Einzelkind-Rechten</li>
        <li>Zusammenführen gegen die Sperrliste</li>
        <li>Entsperren</li>
      </ul>
    </>
  ) : <p className="muted">{zweitHinweis(status)}</p>;

  return (
    <section className="ka-plattform" {...(alleFaecher ? { "aria-label": "Konten aller Fächer" } : { "aria-labelledby": "ka-plattform" })}>
      {/* In der Verwaltung an der Wurzel steht die Rolle neben der Seitenüberschrift und die Frage als Symbol neben den Reitern */}
      {!alleFaecher && <div className="ka-plattform-titel">
        <h2 id="ka-plattform" className="section-title">Plattform</h2>
        <span className="ka-etikett"><ShieldCheck size={14} aria-hidden="true" /> Angemeldet als Plattform-Admin</span>
      </div>}
      <div className="ka-plattform-kopf">
        {!alleFaecher && <details className="ka-aufklapp ka-zweit">
          <summary>{zweitFrage}</summary>
          {zweitText}
        </details>}
        {!status.frisch && <p className="notice notice-info" role="note">{FRISCH_HINWEIS}</p>}
      </div>
      <div className="ka-reiterzeile">
        <Tabs className="ka-reiter" label="Bereiche der Konten" items={reiterListe} current={reiter} onSelect={(id) => setReiter(id as typeof reiter)} />
        {reiter === "offen" && offenGeladen && <p className="ka-summe" role="status">{offenSumme}</p>}
        {alleFaecher && (
          <Pop className="ka-frage" label={reiter === "personen" ? "Hilfe zur Liste" : zweitFrage} button={<Info size={20} aria-hidden="true" />}>
            {() => (
              <div className="ka-frage-text">
                {reiter === "personen" && (
                  <>
                    <p><strong>Hilfe zur Liste</strong></p>
                    <ul className="ka-punkte-liste">
                      <li>Vor dem Zusammenführen zeigt ein Dialog, was das bedeutet.</li>
                      <li>Ein Tippen auf die Fächer einer Person zeigt ihre einzelnen Verbindungen und „Trennen“.</li>
                      <li>Offene Anmeldecodes stehen als Marke in der Zeile. Zurückziehen und Sperren stehen im Menü mit den drei Punkten.</li>
                    </ul>
                  </>
                )}
                <p><strong>{zweitFrage}</strong></p>
                {zweitText}
                {status.zweitbestaetigung && freigaben.daten?.length === 0 && <p className="muted">Zurzeit wartet keine Anfrage.</p>}
              </div>
            )}
          </Pop>
        )}
      </div>

      <div className={"ka-inhalt" + (reiter === "offen" ? " ka-offen" : "")}>

      {uebersicht && <AdminKlassenleitung teil={alleFaecher ? "keine" : reiter === "offen" ? "offen" : reiter === "klassen" ? "verwalten" : "keine"} onAntraege={setKlAntraege} />}

      {reiter === "offen" && (
        <>
          {alleFaecher && !!klAntraege && (
            <p className="ka-weiter"><a href={verwaltungHref.klassenleitung()}>{klAntraege === 1 ? "1 Antrag" : `${klAntraege} Anträge`} auf Klassenleitung</a> {klAntraege === 1 ? "wartet" : "warten"} auf der Seite „Klassenleitung“.</p>
          )}
          <Vorschlaege
            liste={vorschlaege} busy={aktion.busy}
            onBestaetigen={(v) => setZusammenFrage({
              a: `${v.a.fach}:${v.a.userId ?? ""}`, b: `${v.b.fach}:${v.b.userId ?? ""}`, vorschlag: v.id,
              text: `${v.a.name || "ohne Namen"} (${fachName(v.a.fach)}) und ${v.b.name || "ohne Namen"} (${fachName(v.b.fach)})`,
            })}
            onAblehnen={setAblehnFrage}
          />

          {(status.zweitbestaetigung || (freigaben.daten?.length ?? 0) > 0) && (
            <Freigaben
              kompakt={alleFaecher} zeilen={freigaben.daten} fehler={freigaben.fehler} onRetry={freigaben.neu} busy={aktion.busy} nameVon={nameVon}
              onBestaetigen={(f) => void aktion.run(() => kontoAdminApi.freigabeBestaetigen(f.id), "Bestätigt und ausgeführt.", (err) => {
                // Die Regel (z. B. verschiedene Rollen) greift erst beim Ausführen, und eine ältere Freigabe trägt die Ausnahme nicht: neu anfragen
                const e = fehlerSicht(err);
                if (!ausnahmeFuerCode(e.code)) return false;
                aktion.zeigeFehler(`${e.text} ${FREIGABE_NEU_ANFRAGEN}`);
                return true;
              })}
              onAblehnen={(f) => void aktion.run(() => kontoAdminApi.freigabeAblehnen(f.id), f.eigene ? "Zurückgenommen." : "Abgelehnt.")}
            />
          )}

          <Antraege
            liste={antraege} busy={aktion.busy}
            onVerknuepfen={(a) => {
              setVorgabe({ fach: a.fach, userId: a.kind.userId, name: a.kind.name, rolle: "student", nr: Date.now() });
              setReiter("personen");
              window.setTimeout(() => document.getElementById("ka-verknuepfen")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
            }}
            onErledigt={(a) => void aktion.run(() => kontoAdminApi.antragErledigt(a.id), "Als geklärt vermerkt. Der Hinweis der Lehrkraft ist gelöscht.")}
            onAbgelehnt={(a) => void aktion.run(() => kontoAdminApi.antragAbgelehnt(a.id), "Meldung verworfen. Der Hinweis der Lehrkraft ist gelöscht.")}
          />

          {leereBereiche.length > 0 && offenZahl > 0 && <p className="ka-leerzeile">{leereBereiche.join(" ")}</p>}
        </>
      )}

      {reiter === "personen" && (
        <>
          <PersonenListe
            liste={personen} busy={aktion.busy} auswahlZuruecksetzen={auswahlZaehler}
            filter={{ suche, setSuche, nurMehrere, setNurMehrere, fach, setFach }}
            onAuskunft={setAuskunftFuer}
            onSperren={(p) => void aktion.run(() => kontoAdminApi.sperren(p.id), "Gesperrt. Fach-Sitzungen, Konto-Sitzungen, MCP-Schlüssel und Mitteilungen der Person sind beendet.")}
            onEntsperren={(p) => void aktion.run(() => kontoAdminApi.entsperren(p.id), (e) => e.wartet ? "Entsperren wartet auf die Bestätigung einer zweiten Plattform-Admin-Person." : "Entsperrt.")}
            onCodesZurueck={(p) => void aktion.run(() => kontoAdminApi.codesZurueckziehen(p.id), (e) => `${e.zurueckgezogen === 1 ? "1 Anmeldecode" : `${e.zurueckgezogen} Anmeldecodes`} zurückgezogen. Anmeldungen damit sind beendet.`)}
            onTrennen={(z) => void aktion.run(() => kontoAdminApi.trennen(z.fach, z.userId), "Getrennt. Die Fach-Person hat jetzt ein eigenes Konto, das Paar wird nie automatisch wieder verbunden.")}
            onZusammen={(a, b) => setZusammenFrage({ a: a.id, b: b.id, text: `${personText(a)} und ${personText(b)}` })}
          />

          <VerknuepfenBereich
            busy={aktion.busy} vorgabe={vorgabe} zuruecksetzen={auswahlZaehler}
            onVerknuepfen={(a, b) => setZusammenFrage({
              a: `${a.fach}:${a.userId}`, b: `${b.fach}:${b.userId}`, text: `${fachPersonKurz(a)} und ${fachPersonKurz(b)}`,
              manuell: { a: { fach: a.fach, userId: a.userId }, b: { fach: b.fach, userId: b.userId } },
            })}
          />
        </>
      )}

      {uebersicht && reiter === "protokoll" && <ProtokollBereich />}
      </div>

      <Rueckmeldung fehler={aktion.fehler} meldung={aktion.meldung} />

      {zusammenFrage && (
        <ZusammenDialog
          frage={zusammenFrage}
          onCancel={() => setZusammenFrage(null)}
          onSenden={(angaben) => {
            const f = zusammenFrage;
            setZusammenFrage(null);
            setAuswahlZaehler((n) => n + 1);
            const { a: _a, b: _b, ...schalter } = angaben;
            void zusammen((zusatz) => f.manuell
              ? kontoAdminApi.verknuepfen({ ...f.manuell, ...schalter, ...zusatz })
              : f.vorschlag
                ? kontoAdminApi.vorschlagBestaetigen(f.vorschlag, { ...schalter, ...zusatz })
                : kontoAdminApi.zusammenfuehren({ ...angaben, ...zusatz }));
          }}
        />
      )}
      {nachfrage && (
        <ConfirmDialog
          title="Trotzdem zusammenführen?"
          text={`${nachfrage.text} Der Vorgang geht nur mit ausdrücklicher Bestätigung${status.zweitbestaetigung ? " und wartet auf eine zweite Plattform-Admin-Person" : ""}.`}
          confirmLabel={nachfrage.ausnahme.knopf}
          danger
          onCancel={() => setNachfrage(null)}
          onConfirm={() => {
            const n = nachfrage;
            setNachfrage(null);
            void zusammen((zusatz) => n.senden({ ...zusatz, [n.ausnahme.schalter]: true }));
          }}
        />
      )}
      {ablehnFrage && (
        <ConfirmDialog
          title="Nicht dieselbe Person?"
          text={`${ablehnFrage.a.name || "ohne Namen"} (${fachName(ablehnFrage.a.fach)}) und ${ablehnFrage.b.name || "ohne Namen"} (${fachName(ablehnFrage.b.fach)}) werden nie automatisch verbunden. Wieder verbinden lassen sie sich nur von Hand unter „Personen“.`}
          confirmLabel="Nicht dieselbe Person"
          onCancel={() => setAblehnFrage(null)}
          onConfirm={() => { const v = ablehnFrage; setAblehnFrage(null); void aktion.run(() => kontoAdminApi.vorschlagAblehnen(v.id), "Abgelehnt. Das Paar wird nie automatisch verbunden."); }}
        />
      )}
      {auskunftFuer && <AuskunftDialog person={auskunftFuer} onClose={() => setAuskunftFuer(null)} />}
    </section>
  );
}

/** „2 Anträge auf Klassenleitung, 7 Zweifelsfälle, 5 Meldungen“ (nur die Gruppen mit Einträgen; die Gesamtzahl steht schon am Reiter „Offen“) */
function offenSummeText(gruppen: [number, string, string][]): string {
  const zahl = gruppen.reduce((n, g) => n + g[0], 0);
  if (zahl === 0) return "Nichts wartet auf eine Entscheidung.";
  return gruppen.filter((g) => g[0] > 0).map((g) => `${g[0]} ${g[0] === 1 ? g[1] : g[2]}`).join(", ");
}

function zusammenText(e: ZusammenErgebnis | null): string {
  if (!e) return "Erledigt.";
  if (e.wartet) return "Wartet auf die Bestätigung einer zweiten Plattform-Admin-Person. Die Anfrage gilt 24 Stunden.";
  return `Zusammengeführt: ${e.zuordnungen} ${e.zuordnungen === 1 ? "Zuordnung" : "Zuordnungen"}${e.neuGesperrt ? ", die Person ist gesperrt, weil eine der beiden gesperrt war" : ""}.`;
}

// ---- Zusammenführen: vorher zeigen, was passiert, und die zutreffenden Punkte ausdrücklich bestätigen lassen (Plan 2.9)

function ZusammenDialog({ frage, onCancel, onSenden }: { frage: ZusammenFrage; onCancel: () => void; onSenden: (angaben: { a: string; b: string; rollenAusnahme?: boolean; kinderRechteBestaetigt?: boolean; trotzSperrliste?: boolean }) => void }) {
  const kontoAdminApi = useKontoQuelle().kontoAdmin;
  const manuell = frage.manuell;
  const { daten, fehler, neu } = useLaden<{ v: VerknuepfenVorpruefung | Awaited<ReturnType<typeof kontoAdminApi.zusammenVorpruefung>> }>(
    async () => ({ v: manuell ? await kontoAdminApi.verknuepfenVorpruefung(manuell.a, manuell.b) : await kontoAdminApi.zusammenVorpruefung(frage.a, frage.b) }), true,
  );
  const v = daten?.v ?? null;
  const [bestaetigt, setBestaetigt] = useState<string[]>([]);
  const punkte: ZusammenPunkt[] = v ? zusammenPunkte(v) : [];
  const heikel = !!v && (v.lehrkraft || punkte.length > 0);
  const bereit = !!v && !v.hindernis && alleBestaetigt(punkte, bestaetigt);
  const umschalten = (schalter: string) => setBestaetigt((alt) => (alt.includes(schalter) ? alt.filter((x) => x !== schalter) : [...alt, schalter]));
  // beim Verknüpfen von Hand liefert der Server zusätzlich die Seiten und die Zahl der neu entstehenden Konto-Personen
  const mv = manuell && v ? (v as VerknuepfenVorpruefung) : null;
  const seiten = mv?.seiten ?? [];
  const neuText = mv ? neuePersonenText(mv.neuePersonen) : null;
  return (
    <Dialog
      title={manuell ? "Zwei Fach-Personen verbinden?" : "Zwei Personen zusammenführen?"} subtitle={frage.text} onClose={onCancel}
      actions={<>
        <button type="button" className="button secondary" onClick={onCancel} data-autofocus>Abbrechen</button>
        <button type="button" className="button primary" disabled={!bereit} onClick={() => onSenden(zusammenAngaben(frage.a, frage.b, punkte, bestaetigt))}>{manuell ? "Verbinden" : "Zusammenführen"}</button>
      </>}
    >
      {fehler && <ErrorBox message={fehler} onRetry={neu} />}
      {!daten && !fehler && <Loading />}
      {daten && !v && <ErrorBox message="Die Prüfung ist nicht lesbar. Bitte später erneut versuchen." />}
      {v?.hindernis && <ErrorBox message={`${v.hindernis.text} Dieses Paar lässt sich nicht ${manuell ? "verbinden" : "zusammenführen"}.`} />}
      {v && !v.hindernis && (
        <div className="ka-zusammen">
          <p>
            Die beiden {manuell ? "Fach-Personen werden" : "Personen werden"} eine Person. Die Fach-Personen und ihre Daten bleiben unverändert. Rückgängig machen lässt sich das unter „Personen“: dort bei der Person die Fächer öffnen und „Trennen“ wählen. Das Paar steht danach auf der Sperrliste.
          </p>
          {seiten.length > 0 && (
            <ul className="ka-zuordnungen">
              {seiten.map((x) => (
                <li key={`${x.fach}:${x.userId}`}>
                  <span>{fachPersonKurz(x)}, {rolleText(x.rolle)}{x.neu ? ", noch ohne Konto" : x.auchIn.length ? `, schon verbunden mit ${x.auchIn.map(fachName).join(" und ")}` : ""}</span>
                </li>
              ))}
            </ul>
          )}
          {neuText && <p>{neuText} Sie bekommt keine Konto-Sitzung: Wer sich nur mit Anmeldecode oder lokal anmeldet, öffnet damit nie ein anderes Fach.</p>}
          {punkte.length > 0 && (
            <>
              <p className="ka-punkte-titel">Dafür ist eine ausdrückliche Bestätigung nötig:</p>
              <ul className="ka-punkte">
                {punkte.map((p) => (
                  <li key={p.schalter}>
                    <label className="ka-nur">
                      <input type="checkbox" checked={bestaetigt.includes(p.schalter)} onChange={() => umschalten(p.schalter)} />
                      <span>{p.text}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
          {heikel && v.lehrkraft && punkte.length === 0 && <p className="muted">Mindestens eine der Personen ist Lehrkraft.</p>}
          {heikel && (v.zweiteNoetig
            ? <p className="notice notice-info" role="note">Der Vorgang wartet danach auf die Bestätigung einer zweiten Plattform-Admin-Person und gilt 24 Stunden.</p>
            : <p className="muted">Es ist nur eine Plattform-Admin-Person eingetragen: Die zweite Bestätigung entfällt, der Vorgang wird im Audit vermerkt.</p>)}
        </div>
      )}
    </Dialog>
  );
}

// ---- Fach-Personen von Hand verknüpfen (Paket 13)

/** Auswahl einer Fach-Person: Fach wählen, nach dem Namen suchen (mindestens zwei Zeichen), Treffer wählen. Der Server liefert nie eine Liste aller Personen. */
function FachPersonWahl({ titel, wert, vorbelegtesFach, onWahl }: { titel: string; wert: GewaehltePerson | null; vorbelegtesFach: string; onWahl: (p: GewaehltePerson | null) => void }) {
  const kontoAdminApi = useKontoQuelle().kontoAdmin;
  const [fach, setFach] = useState(vorbelegtesFach);
  const [suche, setSuche] = useState("");
  const gesucht = useVerzoegert(suche.trim(), 300);
  const liste = useSeitenListe<FachSuchZeile>(
    (offset) => (gesucht.length >= FACHSUCHE_MIN ? kontoAdminApi.fachPersonen(fach, { suche: gesucht, offset }) : Promise.resolve({ zeilen: [], gesamt: 0 })),
    [fach, gesucht],
  );
  const { zeilen, fehler } = liste;
  if (wert) {
    return (
      <div className="ka-wahlkasten">
        <p className="ka-wahltitel">{titel}</p>
        <p><strong>{fachPersonKurz(wert)}</strong>, {rolleText(wert.rolle)}</p>
        <button type="button" className="button small ghost" onClick={() => onWahl(null)}>Andere Person wählen</button>
      </div>
    );
  }
  return (
    <div className="ka-wahlkasten">
      <p className="ka-wahltitel">{titel}</p>
      <div className="ka-werkzeuge">
        <label className="field ka-fach">
          <span>Fach</span>
          <Select value={fach} onChange={setFach} options={FACH_OPTIONEN.filter((o) => o.value !== "")} />
        </label>
        <SuchFeld label="Name" value={suche} onChange={setSuche} placeholder="Name der Person" />
      </div>
      {fehler && <ErrorBox message={fehler} onRetry={liste.neu} />}
      {gesucht.length < FACHSUCHE_MIN && <p className="muted small-print">Der Name wird nur in diesem Fach gesucht. Es gibt keine Liste aller Personen.</p>}
      {gesucht.length >= FACHSUCHE_MIN && !zeilen && !fehler && <Loading />}
      {gesucht.length >= FACHSUCHE_MIN && zeilen && <Kuerzung liste={liste} was="Personen" />}
      {gesucht.length >= FACHSUCHE_MIN && zeilen && (zeilen.length === 0 ? <p className="muted">Keine Person gefunden.</p> : (
        <ul className="list ka-liste">
          {zeilen.map((p) => (
            <li key={p.userId} className="row compact ka-zeile">
              <span className="row-main">
                <span className="row-title">{fachSuchText(p)}</span>
              </span>
              <button type="button" className="button small secondary" onClick={() => onWahl({ fach, userId: p.userId, name: p.name, rolle: p.rolle })}>Wählen</button>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

/**
 * Zwei Fach-Personen von Hand verknüpfen. Für Kinder ohne IServ-Anmeldung (Anmeldecode, Einladung) und Fälle, die die automatische Zuordnung nicht
 * erkennt. Die Konto-Person entsteht erst beim Verknüpfen. Der Dialog prüft vorab, was geschieht (Vorprüfung ohne Wirkung).
 */
function VerknuepfenBereich({ busy, vorgabe, zuruecksetzen, onVerknuepfen }: {
  busy: boolean; vorgabe: (GewaehltePerson & { nr: number }) | null; zuruecksetzen: number; onVerknuepfen: (a: GewaehltePerson, b: GewaehltePerson) => void;
}) {
  const faecher = Object.keys(FACH_NAMEN);
  const [a, setA] = useState<GewaehltePerson | null>(null);
  const [b, setB] = useState<GewaehltePerson | null>(null);
  useEffect(() => { setA(null); setB(null); }, [zuruecksetzen]);
  useEffect(() => { if (vorgabe) { const { nr: _nr, ...person } = vorgabe; setA(person); setB(null); } }, [vorgabe]);
  const gleichesFach = !!a && !!b && a.fach === b.fach;
  // Verwaltung an der Wurzel: zugeklappt (seltener Handgriff unter einer langen Liste); eine Meldung aus „Offen“ klappt den Teil auf
  const { alleFaecher } = useKontoQuelle();
  const [auf, setAuf] = useState(false);
  useEffect(() => { if (vorgabe) setAuf(true); }, [vorgabe]);
  const inhalt = (
    <>
      <p className="muted">
        Zwei Fach-Personen von Hand zu einer Person verbinden, zum Beispiel ein Kind mit Anmeldecode in zwei Fächern. Ergebnisse, Klassen und Rechte
        bleiben je Fach. Eine Anmeldung mit Code oder lokal öffnet danach trotzdem kein anderes Fach.
      </p>
      <div className="ka-verknuepfen">
        <FachPersonWahl key={`a-${vorgabe?.nr ?? 0}-${zuruecksetzen}`} titel="Erste Fach-Person" wert={a} vorbelegtesFach={faecher[0]} onWahl={setA} />
        <FachPersonWahl key={`b-${zuruecksetzen}-${b ? "gewaehlt" : "offen"}`} titel="Zweite Fach-Person" wert={b} vorbelegtesFach={faecher.find((f) => f !== a?.fach) ?? faecher[1] ?? faecher[0]} onWahl={setB} />
      </div>
      {gleichesFach && <p className="notice notice-info" role="note">Beide Fach-Personen liegen im selben Fach. Eine Person hat höchstens eine Fach-Person je Fach.</p>}
      <div className="ka-knoepfe ka-verknuepfen-knopf">
        <button type="button" className="button primary" disabled={busy || !a || !b || gleichesFach} onClick={() => a && b && onVerknuepfen(a, b)}><Link2 size={16} aria-hidden="true" /> Verbinden</button>
        {(!a || !b) && <span className="muted ka-grund">Zuerst zwei Personen aus verschiedenen Fächern wählen.</span>}
      </div>
    </>
  );
  if (!alleFaecher) return <Bereich id="ka-verknuepfen" titel="Fach-Personen verbinden">{inhalt}</Bereich>;
  return (
    <section className="section ka-bereich" aria-labelledby="ka-verknuepfen">
      <details className="ka-aufklapp" open={auf} onToggle={(e) => setAuf(e.currentTarget.open)}>
        <summary id="ka-verknuepfen">Fach-Personen verbinden<span className="ka-aufklapp-hinweis">von Hand, etwa Kinder mit Anmeldecode in zwei Fächern</span></summary>
        {inhalt}
      </details>
    </section>
  );
}

// ---- Zweifelsfälle

/** „Olivia Dornfeld: Mathe und Informatik“, bei verschiedenen Namen „Name (Fach) und Name (Fach)“ */
function vorschlagTitel(v: VorschlagZeile): string {
  if (v.a.name && v.a.name === v.b.name) return `${v.a.name}: ${fachName(v.a.fach)} und ${fachName(v.b.fach)}`;
  return `${v.a.name || "ohne Namen"} (${fachName(v.a.fach)}) und ${v.b.name || "ohne Namen"} (${fachName(v.b.fach)})`;
}

function Vorschlaege({ liste, busy, onBestaetigen, onAblehnen }: {
  liste: SeitenListe<VorschlagZeile>; busy: boolean; onBestaetigen: (v: VorschlagZeile) => void; onAblehnen: (v: VorschlagZeile) => void;
}) {
  const { zeilen, fehler } = liste;
  const { alleFaecher } = useKontoQuelle();
  // Ohne Zweifelsfälle steht der Abschnitt nicht da; die Verwaltung nennt ihn gesammelt in einer Zeile am Ende
  if (zeilen && !fehler && liste.gesamt === 0) return null;
  // Das Datum steht nur an den Zeilen, wenn es sich unterscheidet; sonst einmal neben der Überschrift (sieben gleiche Zeilen sind Rauschen)
  const tage = new Set((zeilen ?? []).map((v) => datumText(v.angelegt)));
  // Verwaltung an der Wurzel: Haben alle Fälle denselben Grund, steht er einmal oben, sonst an jeder Zeile
  const gruende = new Set((zeilen ?? []).map((v) => grundText(v.grund)));
  const einGrund = alleFaecher && zeilen && zeilen.length > 1 && gruende.size === 1 ? [...gruende][0]! : "";
  const einTag = zeilen && zeilen.length > 0 && tage.size === 1 ? [...tage][0] : "";
  return (
    <Bereich id="ka-vorschlaege" titel="Zweifelsfälle" zahl={zeilen ? liste.gesamt : undefined} neben={einTag ? `Fälle erkannt am ${einTag}` : undefined}>
      <p className="muted">
        {einGrund
          ? `Diese Paare sind vielleicht dieselbe Person. Grund bei allen: ${einGrund} „${KNOPF_VERBINDEN}“ führt nur die Person zusammen, Ergebnisse bleiben je Fach.`
          : "Das System hat Fach-Personen gefunden, die vielleicht dieselbe Person sind. Verbinden: Ergebnisse bleiben je Fach getrennt, nur die Person wird zusammengeführt."}
      </p>
      {fehler && <ErrorBox message={fehler} onRetry={liste.neu} />}
      {!zeilen && !fehler && <Loading />}
      {zeilen && <Kuerzung liste={liste} was="Zweifelsfällen" weitere={false} />}
      {zeilen && (
        <ul className="list ka-liste">
          {zeilen.map((v) => {
            // Im Fach nur abweichende Gründe, der häufigste steht nirgends
            const grund = einGrund ? "" : alleFaecher ? `Grund: ${grundText(v.grund)}` : v.grund === "mehrere-personen" ? "" : grundText(v.grund);
            const meta = [grund, einTag || !v.angelegt ? "" : `erkannt am ${datumText(v.angelegt)}`].filter(Boolean).join(" · ");
            return (
              <li key={v.id} className="row compact ka-zeile ka-karte">
                <div className="ka-karte-kopf">
                  <span className="row-title">{vorschlagTitel(v)}</span>
                  <span className="ka-knoepfe">
                    <button type="button" className="button small secondary" disabled={busy || !v.a.userId || !v.b.userId} onClick={() => onBestaetigen(v)}><Link2 size={16} aria-hidden="true" /> {KNOPF_VERBINDEN}</button>
                    <button type="button" className="button small secondary" disabled={busy} onClick={() => onAblehnen(v)}>{KNOPF_NICHT_DIESELBE}</button>
                  </span>
                </div>
                <span className="row-meta">{vorschlagSeiteText(v.a)} · {vorschlagSeiteText(v.b)}</span>
                {meta && <span className="row-meta">{meta}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </Bereich>
  );
}

// ---- Zweitbestätigung

/** Liste der Zweitbestätigungen (auch Verwaltung → Rollen, Art rolle-vergeben) */
export function Freigaben({ zeilen, fehler, onRetry, busy, nameVon, onBestaetigen, onAblehnen, kompakt = false }: {
  /** Verwaltung an der Wurzel: sagt in Worten, worum es geht, und braucht nur eine Zeile je Anfrage */
  kompakt?: boolean;
  zeilen: FreigabeZeile[] | null; fehler: string | null; onRetry: () => void; busy: boolean; nameVon: (id: string) => string;
  onBestaetigen: (f: FreigabeZeile) => void; onAblehnen: (f: FreigabeZeile) => void;
}) {
  if (zeilen && !fehler && zeilen.length === 0) return null;
  return (
    <Bereich id="ka-freigaben" titel={kompakt ? "Wartet auf eine zweite Person" : "Zweite Bestätigung"} zahl={zeilen?.length}>
      <p className="muted">{kompakt ? "Bestätigen muss eine andere Plattform-Admin-Person als die, die angefragt hat. Nach 24 Stunden verfällt eine Anfrage." : "Fälle, die auf eine zweite Person warten. Wer angefragt hat, kann nur zurücknehmen. Anfragen verfallen nach 24 Stunden."}</p>
      {fehler && <ErrorBox message={fehler} onRetry={onRetry} />}
      {!zeilen && !fehler && <Loading />}
      {zeilen && (
        <ul className="list ka-liste">
          {zeilen.map((f) => (
            <li key={f.id} className="row compact ka-zeile ka-karte">
              <div className="ka-karte-kopf">
                <span className="row-title">{freigabeArtText(f)}</span>
                <span className="ka-knoepfe">
                  {!f.eigene && <button type="button" className="button small primary" disabled={busy} onClick={() => onBestaetigen(f)}>Bestätigen</button>}
                  <button type="button" className="button small secondary" disabled={busy} onClick={() => onAblehnen(f)}>{f.eigene ? "Zurücknehmen" : "Ablehnen"}</button>
                </span>
              </div>
              <span className="row-meta">{freigabeFachPersonenText(f) ?? f.personen.map((p) => nameVon(p.person)).join(" und ")} · angefragt {datumZeitText(f.angefragtAm)}{f.eigene ? " · selbst angefragt" : ""}, gültig bis {datumZeitText(f.verfaelltAm)}</span>
            </li>
          ))}
        </ul>
      )}
    </Bereich>
  );
}

// ---- Meldungen der Lehrkräfte (Kind in mehreren Fächern)

function Antraege({ liste, busy, onVerknuepfen, onErledigt, onAbgelehnt }: {
  liste: SeitenListe<AntragZeile>; busy: boolean; onVerknuepfen: (a: AntragZeile) => void; onErledigt: (a: AntragZeile) => void; onAbgelehnt: (a: AntragZeile) => void;
}) {
  const { zeilen, fehler } = liste;
  const { alleFaecher } = useKontoQuelle();
  const knopf = alleFaecher ? "Gegenstück suchen" : "Verbinden";
  /** Beide Entscheidungen löschen den Hinweis der Lehrkraft und lassen sich nicht zurücknehmen: vorher mit der Folge fragen (nicht nur im Tooltip) */
  const [frage, setFrage] = useState<{ art: "geklaert" | "falsch"; a: AntragZeile } | null>(null);
  if (zeilen && !fehler && liste.gesamt === 0) return null;
  // Melden alle dieselbe Lehrkraft am selben Tag, steht das einmal oben statt an jeder Zeile
  const absender = new Set((zeilen ?? []).map((a) => `${a.lehrkraft.name}|${datumText(a.angelegt)}`));
  const gleich = !!zeilen && zeilen.length > 1 && absender.size === 1 ? zeilen[0] : null;
  return (
    <Bereich id="ka-antraege" titel="Meldungen: Kind in mehreren Fächern" zahl={zeilen ? liste.gesamt : undefined}>
      <p className="muted">
        Lehrkräfte melden Kinder, die auch in einem anderen Fach Zugang haben.{gleich ? ` Gemeldet von ${gleich.lehrkraft.name || "einer Lehrkraft"} am ${datumText(gleich.angelegt)}.` : ""}
        {" "}{alleFaecher
          ? "„Gegenstück suchen“ öffnet unter „Personen“ die Suche im anderen Fach. Verbunden wird erst dort, Ergebnisse bleiben je Fach."
          : "„Verbinden“ öffnet unter „Personen“ die Suche nach dem Gegenstück."}
      </p>
      {fehler && <ErrorBox message={fehler} onRetry={liste.neu} />}
      {!zeilen && !fehler && <Loading />}
      {zeilen && <Kuerzung liste={liste} was="Anträgen" weitere={false} />}
      {zeilen && (
        <ul className="list ka-liste">
          {zeilen.map((a) => (
            <li key={a.id} className="row compact ka-zeile ka-karte">
              <div className="ka-karte-kopf">
                <span className="row-title">{a.kind.name || "Ein Kind"} ({fachName(a.fach)}){a.zielFach ? `, auch in ${fachName(a.zielFach)}` : ""}</span>
                <span className="ka-knoepfe">
                  <button type="button" className={"button small " + (alleFaecher ? "secondary" : "primary")} disabled={busy || !a.kind.userId} onClick={() => onVerknuepfen(a)}><Link2 size={16} aria-hidden="true" /> {knopf}</button>
                  <button type="button" className="button small secondary" disabled={busy} onClick={() => setFrage({ art: "geklaert", a })}>Schon geklärt</button>
                  <button type="button" className={"button small secondary" + (alleFaecher ? "" : " ka-gefahr")} disabled={busy} onClick={() => setFrage({ art: "falsch", a })}>Meldung stimmt nicht</button>
                </span>
              </div>
              {!gleich && <span className="row-meta">Gemeldet von {a.lehrkraft.name || "einer Lehrkraft"} am {datumText(a.angelegt)}</span>}
              {a.text && <span className="ka-hinweis-lehrkraft"><Info size={16} aria-hidden="true" /><span>Hinweis der Lehrkraft: {a.text}</span></span>}
            </li>
          ))}
        </ul>
      )}
      {frage && (
        <ConfirmDialog
          title={frage.art === "geklaert" ? "Meldung als geklärt vermerken?" : "Meldung verwerfen?"}
          text={`${frage.a.kind.name || "Ein Kind"} (${fachName(frage.a.fach)}): ${frage.art === "geklaert"
            ? "Die Meldung gilt als erledigt, zum Beispiel weil die Verbindung schon geklärt ist."
            : "Die Meldung stimmt nicht, es wird nichts verbunden."} Der Hinweis der Lehrkraft kann Namen enthalten und wird mit der Entscheidung gelöscht.`}
          confirmLabel={frage.art === "geklaert" ? "Schon geklärt" : "Meldung stimmt nicht"}
          danger={frage.art === "falsch"}
          onCancel={() => setFrage(null)}
          onConfirm={() => { const f = frage; setFrage(null); (f.art === "geklaert" ? onErledigt : onAbgelehnt)(f.a); }}
        />
      )}
    </Bereich>
  );
}

// ---- Zugriffsprotokoll der fachübergreifenden Ansichten (Plan 8.4)

const ZUGRIFF_ART_TEXT: Record<ZugriffsZeile["art"], string> = { klasse: "Klasse", kind: "Kind", schule: "Schule", export: "Export", druck: "Druck", bogen: "Gesprächsbogen", elternabend: "Elternabend" };
const ZUGRIFF_ART_OPTIONEN = [{ value: "", label: "alle Arten" }, ...Object.entries(ZUGRIFF_ART_TEXT).map(([value, label]) => ({ value, label }))];
const ZUGRIFF_TAGE_OPTIONEN = [{ value: "7", label: "7 Tage" }, { value: "30", label: "30 Tage" }, { value: "180", label: "180 Tage" }];

function zugriffGegenstand(z: ZugriffsZeile): string {
  if (z.gegenstand.art === "klasse") return z.gegenstand.name ? klassenName(z.gegenstand.name) : "Klasse nicht mehr vorhanden";
  if (z.gegenstand.art === "kind") return z.gegenstand.name || "Kind nicht mehr vorhanden";
  return z.gegenstand.art === "schule" ? "Schulübersicht" : "nicht mehr zuzuordnen";
}

/** Was eine Zeile je Art bedeutet, unter der Liste der Verwaltung */
const ZUGRIFF_ART_ERKLAERUNG: [string, string][] = [
  ["Klasse", "Klassenansicht über alle Fächer geöffnet, auch für die Auswahl der Gesprächsbögen"],
  ["Kind", "Ansicht eines Kindes über alle Fächer geöffnet"],
  ["Schule", "Schulübersicht geöffnet"],
  ["Gesprächsbogen", "Zahlen eines Kindes für ein Elterngespräch geöffnet, eine Zeile je Kind"],
  ["Elternabend", "Blatt einer Klasse für den Elternabend geöffnet, ohne Namen"],
  ["Export", "Datei heruntergeladen"],
  ["Druck", "auf „Drucken“ geklickt, bei Bögen und beim Blatt zum Elternabend steht die Klasse"],
];

/** Wer wann welche fachübergreifende Ansicht geöffnet, exportiert oder gedruckt hat: nur Zähler je Lehrkraft, Art, Gegenstand und Tag, ohne Inhalte, 180 Tage */
export function Zugriffsprotokoll({ quelle }: { quelle: KontoQuelle }) {
  return <KontoQuelleRahmen quelle={quelle}><ProtokollBereich ohneTitel /></KontoQuelleRahmen>;
}

/** `ohneTitel`: eigene Seite, deren Überschrift und Reiter („Protokolle“, „Zugriffe“) den Titel schon nennen */
function ProtokollBereich({ ohneTitel = false }: { ohneTitel?: boolean }) {
  const kontoAdminApi = useKontoQuelle().kontoAdmin;
  const [tage, setTage] = useState("30");
  const [art, setArt] = useState("");
  const [lehrkraft, setLehrkraft] = useState("");
  const [kind, setKind] = useState("");
  const liste = useSeitenListe((offset) => kontoAdminApi.zugriffe({ tage: Number(tage), art: art || undefined, lehrkraft: lehrkraft || undefined, kind: kind || undefined, offset }), [tage, art, lehrkraft, kind]);
  const { zeilen, fehler } = liste;
  /** Lehrkräfte aus allen bisher gelesenen Zeilen: Die Auswahl schrumpft nicht, wenn der Filter greift */
  const [bekannte, setBekannte] = useState<ReadonlyMap<string, string>>(new Map());
  /** ebenso die Kinder mit Konto-Person; ein Kind ohne Verbindung kennt der Filter des Servers nicht */
  const [kinder, setKinder] = useState<ReadonlyMap<string, string>>(new Map());
  useEffect(() => {
    if (zeilen) setKinder((alt) => new Map([...alt, ...zeilen.flatMap((z) => (z.gegenstand.art === "kind" && z.gegenstand.person ? [[z.gegenstand.person, zugriffGegenstand(z)] as const] : []))]));
    if (zeilen) setBekannte((alt) => new Map([...alt, ...zeilen.map((z) => [z.lehrkraft.person, z.lehrkraft.name || "Lehrkraft ohne Namen"] as const)]));
  }, [zeilen]);
  return (
    <Bereich id="ka-zugriffe" titel="Zugriffsprotokoll" ohneTitel={ohneTitel} zahl={zeilen ? liste.gesamt : undefined}>
      <p className="muted">
        Je Tag gezählt, ohne Uhrzeit und ohne Inhalte: eine Zeile je Lehrkraft, Art, Gegenstand und Tag.{!ohneTitel && " Nach 180 Tagen gelöscht."}
      </p>
      <div className={"ka-werkzeuge" + (ohneTitel ? " ka-filter" : "")}>
        <label className="field ka-fach">
          <span>Zeitraum</span>
          <Select highlight={ohneTitel && tage !== "30"} value={tage} onChange={setTage} options={ZUGRIFF_TAGE_OPTIONEN} />
        </label>
        <label className="field ka-fach">
          <span>Art</span>
          <Select highlight={art !== ""} value={art} onChange={setArt} options={ZUGRIFF_ART_OPTIONEN} />
        </label>
        {ohneTitel && (
          <label className="field ka-fach">
            <span>Lehrkraft</span>
            <Select highlight={lehrkraft !== ""} value={lehrkraft} onChange={setLehrkraft} options={[{ value: "", label: "alle Lehrkräfte" }, ...[...bekannte].sort((a, b) => a[1].localeCompare(b[1], "de")).map(([value, label]) => ({ value, label }))]} />
          </label>
        )}
        {ohneTitel && (
          <label className="field ka-fach">
            <span>Kind</span>
            <Select highlight={kind !== ""} value={kind} onChange={setKind} options={[{ value: "", label: "alle Kinder" }, ...[...kinder].sort((a, b) => a[1].localeCompare(b[1], "de")).map(([value, label]) => ({ value, label }))]} />
          </label>
        )}
      </div>
      {fehler && <ErrorBox message={fehler} onRetry={liste.neu} />}
      {!zeilen && !fehler && <Loading />}
      {zeilen && <Kuerzung liste={liste} was="Zeilen" />}
      {zeilen && (zeilen.length === 0 ? <p className="muted">Keine Zugriffe in diesem Zeitraum.</p> : (
        <div className="ka-tabelle-rahmen">
          <table className="ka-tabelle">
            <thead>
              <tr><th scope="col">Tag</th><th scope="col">Lehrkraft</th><th scope="col">Art</th><th scope="col">Gegenstand</th><th scope="col" className="ka-zahlspalte">Aufrufe</th></tr>
            </thead>
            <tbody>
              {zeilen.map((z, i) => (
                <tr key={`${z.tag}|${z.lehrkraft.person}|${z.art}|${z.gegenstand.art}|${z.gegenstand.person ?? z.gegenstand.name}|${i}`}>
                  <td className="ka-nowrap">{datumText(z.tag)}</td>
                  <td>{z.lehrkraft.name || "Lehrkraft ohne Namen"}</td>
                  <td>{ZUGRIFF_ART_TEXT[z.art]}</td>
                  <td>{zugriffGegenstand(z)}</td>
                  <td className="ka-zahlspalte">{z.zaehler}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      {ohneTitel && zeilen && zeilen.length > 0 && (
        <dl className="ka-arten" aria-label="Was die Arten bedeuten">{ZUGRIFF_ART_ERKLAERUNG.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
      )}
    </Bereich>
  );
}

// ---- Personenliste

type Frage = { art: "sperren" | "entsperren" | "codes"; person: PersonZeile } | { art: "trennen"; zuordnung: PersonZeile["zuordnungen"][number] };

interface PersonenFilter {
  suche: string; setSuche: (s: string) => void; nurMehrere: boolean; setNurMehrere: (b: boolean) => void; fach: string; setFach: (f: string) => void;
}

const FACH_OPTIONEN = [{ value: "", label: "alle" }, ...Object.keys(FACH_NAMEN).map((f) => ({ value: f, label: fachName(f) }))];

function PersonenListe({ liste, busy, auswahlZuruecksetzen, filter, onAuskunft, onSperren, onEntsperren, onCodesZurueck, onTrennen, onZusammen }: {
  liste: SeitenListe<PersonZeile>; busy: boolean; auswahlZuruecksetzen: number; filter: PersonenFilter; onAuskunft: (id: string) => void;
  onSperren: (p: PersonZeile) => void; onEntsperren: (p: PersonZeile) => void; onCodesZurueck: (p: PersonZeile) => void; onTrennen: (z: PersonZeile["zuordnungen"][number]) => void; onZusammen: (a: PersonZeile, b: PersonZeile) => void;
}) {
  const { zeilen, fehler } = liste;
  // In der Verwaltung an der Wurzel ist die Liste knapper: halb so viele Zeilen je Schritt, „Sperren“ im Menü „Mehr“ statt rot in jeder Zeile
  const knapp = !!useKontoQuelle().alleFaecher;
  const schritt = knapp ? 25 : 50;
  // Die gewählten Personen selbst liegen im State (nicht nur ihre ids): Eine neue Suche oder ein anderer Fach-Filter nimmt sie aus der geladenen
  // Liste, sie bleiben aber gewählt und sichtbar. Sind sie noch in der Liste, gilt der frische Stand der Zeile.
  const [auswahl, setAuswahl] = useState<PersonZeile[]>([]);
  const [frage, setFrage] = useState<Frage | null>(null);
  /** Verwaltung an der Wurzel: Personen, deren einzelne Verbindungen offen stehen */
  const [offene, setOffene] = useState<ReadonlySet<string>>(new Set());
  const oeffnen = (id: string) => setOffene((alt) => { const neu = new Set(alt); if (!neu.delete(id)) neu.add(id); return neu; });
  /** Der Server liefert Seiten bis zu 500 Zeilen; angezeigt werden 50 (in der Verwaltung 25), „Weitere anzeigen“ blättert, der Rest kommt mit „Weitere laden“ */
  const [zeigeN, setZeigeN] = useState(schritt);
  useEffect(() => { setZeigeN(schritt); }, [filter.suche, filter.fach, filter.nurMehrere, schritt]);
  useEffect(() => { setAuswahl([]); }, [auswahlZuruecksetzen]);
  const gewaehlt = auswahl.map((p) => zeilen?.find((z) => z.id === p.id) ?? p);
  const umschalten = (p: PersonZeile) => setAuswahl((a) => auswahlUmschalten(a.map((x) => x.id), p.id).map((id) => (id === p.id ? p : a.find((x) => x.id === id)!)));

  return (
    <Bereich id="ka-personen" titel="Personen" ohneTitel={knapp} zahl={zeilen ? liste.gesamt : undefined}>
      {knapp ? (
        <p className="muted">Konten mit ihren Fächern. Zwei Personen ankreuzen, um sie zusammenzuführen.</p>
      ) : <p className="muted">
        Konten mit ihren Fächern. Für „Zusammenführen“ zwei Personen ankreuzen, der Dialog zeigt vorab, was das bedeutet.
        Einzelne Verbindungen zeigt „Fächer anzeigen“. Offene Anmeldecodes stehen als Marke „offene Anmeldecodes“ in der Zeile der Person, daneben der Knopf zum Zurückziehen.
      </p>}
      {fehler && <ErrorBox message={fehler} onRetry={liste.neu} />}
      {!zeilen && !fehler && <Loading />}
      {zeilen && (
        <>
          <div className="ka-werkzeuge">
            <SuchFeld label="Person suchen" value={filter.suche} onChange={filter.setSuche} placeholder="Name" />
            <label className="field ka-fach">
              <span>Fach</span>
              <Select highlight={filter.fach !== ""} value={filter.fach} onChange={filter.setFach} options={FACH_OPTIONEN} />
            </label>
            <label className="ka-nur">
              <input type="checkbox" checked={filter.nurMehrere} onChange={(e) => filter.setNurMehrere(e.target.checked)} /> nur Personen mit mehreren Fächern
            </label>
          </div>
          <Kuerzung liste={liste} was="Personen" />
          {gewaehlt.length > 0 && (
            <div className="notice notice-info ka-auswahl" role="status">
              <p>
                Ausgewählt: {gewaehlt.map(personText).join(" und ")}.
                {gewaehlt.length === 1 && " Eine zweite Person ankreuzen, auch nach einer neuen Suche oder einem anderen Fach."}
              </p>
              {gewaehlt.length === 2 && (
                <button type="button" className="button small primary" disabled={busy} onClick={() => onZusammen(gewaehlt[0], gewaehlt[1])}><GitMerge size={16} aria-hidden="true" /> Zusammenführen</button>
              )}
              <button type="button" className="button small ghost" onClick={() => setAuswahl([])}>Auswahl aufheben</button>
            </div>
          )}
          {zeilen.length === 0 ? <p className="muted">Keine Personen für diese Auswahl.</p> : (
            <>
              <ul className="list ka-liste">
                {zeilen.slice(0, zeigeN).map((p) => {
                  const faecher = [...new Set(p.zuordnungen.map((z) => fachName(z.fach)))];
                  const rollen = [...new Set(p.zuordnungen.map((z) => rolleText(z.rolle)))];
                  const mehrere = p.zuordnungen.length > 1;
                  const verbindungen = (
                    <ul className="ka-zuordnungen">
                      {p.zuordnungen.map((z) => (
                        <li key={`${z.fach}:${z.userId}`}>
                          <span className="ka-z-fach">{fachName(z.fach)}</span>
                          <span className="ka-z-rolle">{rolleText(z.rolle)}{z.quelle === "manuell" ? ", manuell" : ""}</span>
                          <button type="button" className="button small ghost" disabled={busy} aria-label={`${zuordnungText(z)} trennen`} onClick={() => setFrage({ art: "trennen", zuordnung: z })}><Link2Off size={14} aria-hidden="true" /> Trennen</button>
                        </li>
                      ))}
                    </ul>
                  );
                  return (
                    <li key={p.id} className={"row compact ka-person" + (p.gesperrt ? " ka-gesperrt" : "")}>
                      <label className="ka-wahl" title="Für Zusammenführen auswählen">
                        <input type="checkbox" checked={auswahl.some((x) => x.id === p.id)} onChange={() => umschalten(p)} aria-label={`${personText(p)} auswählen`} />
                      </label>
                      <span className="row-main">
                        <span className="row-title">
                          {p.zuordnungen[0]?.name || "ohne Namen"}
                          {p.gesperrt && <span className="badge ka-badge-gesperrt">gesperrt</span>}
                        </span>
                        <span className="row-meta">
                          {knapp && mehrere
                            ? <button type="button" className="ka-faecher" aria-expanded={offene.has(p.id)} aria-label={`${faecher.join(", ")}: Verbindungen von ${personText(p)}`} onClick={() => oeffnen(p.id)}>{faecher.join(", ")}<ChevronDown size={16} aria-hidden="true" /></button>
                            : faecher.join(", ")} · {rollen.join(", ")}
                          {!!p.codes && <span className="badge ka-badge-codes">{p.codes === 1 ? "1 offener Anmeldecode" : `${p.codes} offene Anmeldecodes`}</span>}
                        </span>
                        {knapp ? mehrere && offene.has(p.id) && verbindungen : mehrere && (
                          <details className="ka-details">
                            <summary>Fächer anzeigen</summary>
                            {verbindungen}
                          </details>
                        )}
                      </span>
                      {knapp ? (
                        // überall dieselben zwei Spalten: „Auskunft“ als Text und das Menü mit den eingreifenden Aktionen
                        <span className="ka-knoepfe">
                          <button type="button" className="ka-auskunft-knopf" aria-label={`Auskunft zu ${personText(p)}`} onClick={() => onAuskunft(p.id)}>Auskunft</button>
                          <Pop className="ka-mehr-menue" label={`Mehr zu ${personText(p)}`} button={<MoreHorizontal size={20} aria-hidden="true" />}>
                            {(zu) => <>
                              {!!p.codes && <button type="button" className="menu-item" disabled={busy} onClick={() => { zu(); setFrage({ art: "codes", person: p }); }}><KeyRound size={16} aria-hidden="true" /> {p.codes === 1 ? "Anmeldecode zurückziehen" : `${p.codes} Anmeldecodes zurückziehen`}</button>}
                              {p.gesperrt
                                ? <button type="button" className="menu-item" disabled={busy} onClick={() => { zu(); setFrage({ art: "entsperren", person: p }); }}><UserCheck size={16} aria-hidden="true" /> Entsperren</button>
                                : <button type="button" className="menu-item danger" disabled={busy} onClick={() => { zu(); setFrage({ art: "sperren", person: p }); }}><Ban size={16} aria-hidden="true" /> Sperren</button>}
                            </>}
                          </Pop>
                        </span>
                      ) : (
                        <span className="ka-knoepfe">
                          <button type="button" className="button small secondary" onClick={() => onAuskunft(p.id)}>Auskunft</button>
                          {!!p.codes && (
                            <button type="button" className="button small secondary" disabled={busy} onClick={() => setFrage({ art: "codes", person: p })}>
                              {p.codes === 1 ? "Code zurückziehen" : `${p.codes} Codes zurückziehen`}
                            </button>
                          )}
                          {p.gesperrt
                            ? <button type="button" className="button small secondary" disabled={busy} onClick={() => setFrage({ art: "entsperren", person: p })}>Entsperren</button>
                            : <button type="button" className="button small secondary ka-eingriff" disabled={busy} onClick={() => setFrage({ art: "sperren", person: p })}><Ban size={16} aria-hidden="true" /> Sperren</button>}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
              {zeigeN < zeilen.length && (
                <p className="ka-mehr">
                  <button type="button" className="button small secondary" onClick={() => setZeigeN((n) => n + schritt)}>Weitere anzeigen ({zeigeN} von {zeilen.length})</button>
                </p>
              )}
            </>
          )}
        </>
      )}

      {frage?.art === "sperren" && (
        <ConfirmDialog
          title="Person sperren?"
          text={`${personText(frage.person)}: Alle Fach-Sitzungen, Konto-Sitzungen, MCP-Schlüssel und Mitteilungen in allen Fächern werden beendet, jede Anmeldung wird abgelehnt, bis die Sperre aufgehoben ist.`}
          confirmLabel="Sperren" danger onCancel={() => setFrage(null)}
          onConfirm={() => { const p = frage.person; setFrage(null); onSperren(p); }}
        />
      )}
      {frage?.art === "codes" && (
        <ConfirmDialog
          title="Anmeldecodes zurückziehen?"
          text={`${personText(frage.person)}: ${frage.person.codes === 1 ? "Der offene Anmeldecode gilt" : `Alle ${frage.person.codes} offenen Anmeldecodes gelten`} danach nicht mehr, in allen Fächern (${[...new Set(frage.person.zuordnungen.map((z) => fachName(z.fach)))].join(", ")}): Codes für alle Fächer und alte Codes einzelner Fächer, auch die anderer Lehrkräfte. Anmeldungen damit enden sofort: Das Kind ist dann abgemeldet und braucht einen neuen Code von seiner Lehrkraft oder meldet sich mit IServ an.`}
          confirmLabel="Zurückziehen" danger onCancel={() => setFrage(null)}
          onConfirm={() => { const p = frage.person; setFrage(null); onCodesZurueck(p); }}
        />
      )}
      {frage?.art === "entsperren" && (
        <ConfirmDialog
          title="Sperre aufheben?" text={`${personText(frage.person)} kann sich danach wieder anmelden.`}
          confirmLabel="Entsperren" onCancel={() => setFrage(null)}
          onConfirm={() => { const p = frage.person; setFrage(null); onEntsperren(p); }}
        />
      )}
      {frage?.art === "trennen" && (
        <ConfirmDialog
          title="Fach-Person trennen?"
          text={`${zuordnungText(frage.zuordnung)} wird von diesem Konto gelöst und bekommt ein eigenes. Das Paar wird nie wieder automatisch verbunden. Anmeldecodes beider Seiten gelten danach nicht mehr, bitte neue ausstellen. Die Daten in den Fächern bleiben unverändert.`}
          confirmLabel="Trennen" danger onCancel={() => setFrage(null)}
          onConfirm={() => { const z = frage.zuordnung; setFrage(null); setAuswahl([]); onTrennen(z); }}
        />
      )}
    </Bereich>
  );
}

// ---- Auskunft (nur Zahlen)

function AuskunftDialog({ person, onClose }: { person: string; onClose: () => void }) {
  const kontoAdminApi = useKontoQuelle().kontoAdmin;
  const { daten: antwort, fehler, neu } = useLaden<{ auskunft: AuskunftSicht | null }>(async () => ({ auskunft: await kontoAdminApi.auskunft(person) }), true);
  const daten = antwort?.auskunft ?? null;
  return (
    <Dialog title="Auskunft" subtitle="Nur Zahlen und Tabellennamen, keine Inhalte, Namen oder Kennungen" onClose={onClose} wide actions={<button type="button" className="button primary" onClick={onClose} data-autofocus>Schließen</button>}>
      {fehler && <ErrorBox message={fehler} onRetry={neu} />}
      {!antwort && !fehler && <Loading />}
      {antwort && !daten && <p className="muted">Zu dieser Person gibt es keine lesbare Auskunft.</p>}
      {daten && (
        <div className="ka-auskunft">
          <p>Zustand: <strong>{daten.zustand === "gesperrt" ? "gesperrt" : "aktiv"}</strong>
            {daten.zusammengefuehrteAufgegebene > 0 && <> · {daten.zusammengefuehrteAufgegebene} früher zusammengeführte Person(en)</>}
          </p>
          {daten.fachPersonen.map((f) => (
            <section key={f.fach} className="ka-auskunft-fach">
              <h3>{fachName(f.fach)}, {rolleText(f.rolle)}{f.quelle === "manuell" ? ", manuell zugeordnet" : ""}</h3>
              {!f.fachZeile && <p className="muted">Die Fach-Zeile fehlt.</p>}
              {f.tabellen.length > 0 && <ul>{f.tabellen.map((t) => <li key={`${t.tabelle}:${t.spalte}`}>{tabellenText(t)}</li>)}</ul>}
            </section>
          ))}
          <section className="ka-auskunft-fach">
            <h3>Konto</h3>
            <ul>{Object.entries(daten.konto).map(([k, n]) => <li key={k}>{KONTO_ZAEHLER_TEXT[k] ?? k}: {n}</li>)}</ul>
          </section>
          <p className="muted small-print">Löschen über alle Fächer gibt es nur im Betreiberwerkzeug, nicht in dieser Oberfläche. Kinder werden je Fach gelöscht.</p>
        </div>
      )}
    </Dialog>
  );
}
