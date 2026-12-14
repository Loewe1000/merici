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
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Ban, GitMerge, Link2, Link2Off, ShieldCheck } from "lucide-react";
import { kontoUebersichtAktiv } from "../api-basis";
import { gemerkterStatus, kontoAdminApi, statusLaden } from "../konto-admin-api";
import { FACH_NAMEN, fachName } from "../shared/konto-types";
import type { AntragZeile, AuskunftSicht, FachGriff, FachPersonZeile, FachSuchZeile, FreigabeZeile, KontoAdminStatus, PersonZeile, Seite, VerknuepfenVorpruefung, VorschlagZeile, ZugriffsZeile, ZusammenErgebnis } from "../shared/konto-admin-types";
import { ConfirmDialog, Dialog, ErrorBox, Loading } from "./common";
import { AdminKlassenleitung } from "./AdminKlassenleitung";
import { Select } from "./Select";
import {
  alleBestaetigt, antragText, ausnahmeFuerCode, auchIn, auswahlUmschalten, fachPersonKurz, fachSuchText, FACHSUCHE_MIN, FRISCH_HINWEIS, FREIGABE_NEU_ANFRAGEN, fehlerSicht,
  freigabeArtText, freigabeFachPersonenText, grundText, KONTO_ZAEHLER_TEXT, kuerzungText, neuePersonenText, personText, rolleText, tabellenText, zeitText, zuordnungText,
  zusammenAngaben, zusammenPunkte, zweitHinweis,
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
interface SeitenListe<T> { zeilen: T[] | null; gesamt: number; fehler: string | null; neu: () => void; mehrLaden: () => void; ladeMehr: boolean }
function useSeitenListe<T>(laden: (offset: number) => Promise<Seite<T>>, abhaengig: readonly unknown[]): SeitenListe<T> {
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

/** Hinweis auf eine gekürzte Liste mit „Weitere laden“ (Server liefert höchstens eine Seite je Anfrage) */
function Kuerzung({ liste, was, weitere = true }: { liste: SeitenListe<unknown>; was: string; weitere?: boolean }) {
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

const Bereich = ({ id, titel, children, zahl }: { id: string; titel: string; children: ReactNode; zahl?: number }) => (
  <section className="section ka-bereich" aria-labelledby={id}>
    <h2 id={id} className="section-title">{titel}{zahl !== undefined && <span className="ka-zahl">{zahl}</span>}</h2>
    {children}
  </section>
);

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
export function AdminKonten() {
  const [status, setStatus] = useState<KontoAdminStatus | null>(() => gemerkterStatus());
  const [fehler, setFehler] = useState<string | null>(null);
  /** Status neu vom Server lesen (nach Aktionen, beim Zurückkehren in den Tab, jede Minute): „frisch“ läuft nach 15 Minuten ab */
  const neuStatus = useCallback(() => {
    statusLaden({ neu: true }).then((s) => { setStatus(s); setFehler(null); }).catch((e) => setFehler((alt) => alt ?? fehlerSicht(e).text));
  }, []);
  useEffect(() => {
    let weg = false;
    statusLaden().then((s) => { if (!weg) { setStatus(s); setFehler(null); } }).catch((e) => { if (!weg) setFehler(fehlerSicht(e).text); });
    return () => { weg = true; };
  }, []);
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
        Eine Person kann in mehreren Fächern ein Konto haben. Das gemeinsame Konto verbindet diese Fach-Personen, ohne Daten zu verschieben:
        Ergebnisse, Klassen und Rechte bleiben je Fach.
      </p>
      {status.fachAdmin && <FachBereich />}
      {status.plattformAdmin
        ? <PlattformBereich status={status} neuStatus={neuStatus} />
        : <p className="muted small-print">Fachübergreifende Funktionen (Zusammenführen, Sperren, Zweifelsfälle) sind Plattform-Admins vorbehalten.</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Fach-Admin: nur dieses Fach

function FachBereich() {
  const [suche, setSuche] = useState("");
  const gesucht = useVerzoegert(suche.trim(), 300);
  const liste = useSeitenListe((offset) => kontoAdminApi.fachZuordnungen({ suche: gesucht, offset }), [gesucht]);
  const aktion = useAktion(liste.neu);
  const [frage, setFrage] = useState<FachPersonZeile | null>(null);
  const { zeilen, fehler } = liste;

  return (
    <Bereich id="ka-fach" titel="Dieses Fach" zahl={zeilen ? liste.gesamt : undefined}>
      <p className="muted">
        Personen mit Zuordnung in diesem Fach. „Trennen“ löst die Verbindung einer Person zu Personen anderer Fächer. Das Paar wird danach nie wieder automatisch
        verknüpft. Die Daten in den Fächern bleiben unverändert.
      </p>
      {fehler && <ErrorBox message={fehler} onRetry={liste.neu} />}
      {!zeilen && !fehler && <Loading />}
      {zeilen && (
        <>
          <label className="ka-suche">
            <span className="muted small-print">Suche nach Namen</span>
            <input type="search" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Name" />
          </label>
          <Kuerzung liste={liste} was="Personen" />
          {zeilen.length === 0 ? <p className="muted">Keine Personen für diese Auswahl.</p> : (
            <ul className="list ka-liste">
              {zeilen.map((p) => (
                <li key={p.userId} className="row compact ka-zeile">
                  <span className="row-main">
                    <span className="row-title">{p.name || "ohne Namen"}</span>
                    <span className="row-meta">{rolleText(p.rolle)}</span>
                  </span>
                  <button type="button" className="button small secondary" disabled={aktion.busy} onClick={() => setFrage(p)}><Link2Off size={16} aria-hidden="true" /> Trennen</button>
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
          text={`${frage.name || "Diese Person"} wird von den Konten in anderen Fächern gelöst und bekommt ein eigenes Konto. Die Antwort ist immer dieselbe, auch wenn es nichts zu trennen gab. Für diesen Vorgang ist eine frische Anmeldung nötig.`}
          confirmLabel="Trennen"
          danger
          onCancel={() => setFrage(null)}
          onConfirm={() => { const p = frage; setFrage(null); void aktion.run(() => kontoAdminApi.fachTrennen(p.userId), "Die Verbindung ist gelöst, soweit es eine gab."); }}
        />
      )}
    </Bereich>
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

function PlattformBereich({ status, neuStatus }: { status: KontoAdminStatus; neuStatus: () => void }) {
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
  const [zusammenFrage, setZusammenFrage] = useState<ZusammenFrage | null>(null);
  /** zählt hoch, wenn eine Zusammenführung abgeschickt wurde: Die Personenliste nimmt dann ihre Auswahl zurück */
  const [auswahlZaehler, setAuswahlZaehler] = useState(0);
  const [auskunftFuer, setAuskunftFuer] = useState<string | null>(null);
  /** Fach-Person aus einem Antrag der Lehrkraft, die als Seite A der Verknüpfung vorbelegt wird (`nr` zählt hoch, damit dieselbe Wahl erneut greift) */
  const [vorgabe, setVorgabe] = useState<(GewaehltePerson & { nr: number }) | null>(null);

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

  return (
    <>
      <Bereich id="ka-plattform" titel="Plattform">
        <p className="muted"><ShieldCheck size={16} aria-hidden="true" className="ka-icon" /> Angemeldet als Plattform-Admin. {zweitHinweis(status)}</p>
        {!status.frisch && <p className="notice notice-info" role="note">{FRISCH_HINWEIS}</p>}
      </Bereich>

      <Vorschlaege
        liste={vorschlaege} busy={aktion.busy}
        onBestaetigen={(v) => setZusammenFrage({
          a: `${v.a.fach}:${v.a.userId ?? ""}`, b: `${v.b.fach}:${v.b.userId ?? ""}`, vorschlag: v.id,
          text: `${v.a.name || "ohne Namen"} (${fachName(v.a.fach)}) und ${v.b.name || "ohne Namen"} (${fachName(v.b.fach)})`,
        })}
        onAblehnen={(v) => void aktion.run(() => kontoAdminApi.vorschlagAblehnen(v.id), "Abgelehnt. Das Paar wird nie automatisch verknüpft.")}
      />

      {(status.zweitbestaetigung || (freigaben.daten?.length ?? 0) > 0) && (
        <Freigaben
          zeilen={freigaben.daten} fehler={freigaben.fehler} onRetry={freigaben.neu} busy={aktion.busy} nameVon={nameVon}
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

      {kontoUebersichtAktiv() && <AdminKlassenleitung />}

      <Antraege
        liste={antraege} busy={aktion.busy}
        onVerknuepfen={(a) => {
          setVorgabe({ fach: a.fach, userId: a.kind.userId, name: a.kind.name, rolle: "student", nr: Date.now() });
          window.setTimeout(() => document.getElementById("ka-verknuepfen")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
        }}
        onErledigt={(a) => void aktion.run(() => kontoAdminApi.antragErledigt(a.id), "Als erledigt vermerkt. Der Freitext ist gelöscht.")}
        onAbgelehnt={(a) => void aktion.run(() => kontoAdminApi.antragAbgelehnt(a.id), "Abgelehnt. Der Freitext ist gelöscht.")}
      />

      <VerknuepfenBereich
        busy={aktion.busy} vorgabe={vorgabe} zuruecksetzen={auswahlZaehler}
        onVerknuepfen={(a, b) => setZusammenFrage({
          a: `${a.fach}:${a.userId}`, b: `${b.fach}:${b.userId}`, text: `${fachPersonKurz(a)} und ${fachPersonKurz(b)}`,
          manuell: { a: { fach: a.fach, userId: a.userId }, b: { fach: b.fach, userId: b.userId } },
        })}
      />

      {kontoUebersichtAktiv() && <Zugriffsprotokoll />}

      <PersonenListe
        liste={personen} busy={aktion.busy} auswahlZuruecksetzen={auswahlZaehler}
        filter={{ suche, setSuche, nurMehrere, setNurMehrere, fach, setFach }}
        onAuskunft={setAuskunftFuer}
        onSperren={(p) => void aktion.run(() => kontoAdminApi.sperren(p.id), "Gesperrt. Fach-Sitzungen, Konto-Sitzungen, MCP-Schlüssel und Mitteilungen der Person sind beendet.")}
        onEntsperren={(p) => void aktion.run(() => kontoAdminApi.entsperren(p.id), (e) => e.wartet ? "Entsperren wartet auf die Bestätigung einer zweiten Plattform-Admin-Person." : "Entsperrt.")}
        onTrennen={(z) => void aktion.run(() => kontoAdminApi.trennen(z.fach, z.userId), "Getrennt. Die Fach-Person hat jetzt ein eigenes Konto, das Paar wird nie automatisch wieder verknüpft.")}
        onZusammen={(a, b) => setZusammenFrage({ a: a.id, b: b.id, text: `${personText(a)} und ${personText(b)}` })}
      />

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
      {auskunftFuer && <AuskunftDialog person={auskunftFuer} onClose={() => setAuskunftFuer(null)} />}
    </>
  );
}

function zusammenText(e: ZusammenErgebnis | null): string {
  if (!e) return "Erledigt.";
  if (e.wartet) return "Wartet auf die Bestätigung einer zweiten Plattform-Admin-Person. Die Anfrage gilt 24 Stunden.";
  return `Zusammengeführt: ${e.zuordnungen} ${e.zuordnungen === 1 ? "Zuordnung" : "Zuordnungen"}${e.neuGesperrt ? ", die Person ist gesperrt, weil eine der beiden gesperrt war" : ""}.`;
}

// ---- Zusammenführen: vorher zeigen, was passiert, und die zutreffenden Punkte ausdrücklich bestätigen lassen (Plan 2.9)

function ZusammenDialog({ frage, onCancel, onSenden }: { frage: ZusammenFrage; onCancel: () => void; onSenden: (angaben: { a: string; b: string; rollenAusnahme?: boolean; kinderRechteBestaetigt?: boolean; trotzSperrliste?: boolean }) => void }) {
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
      title={manuell ? "Zwei Fach-Personen verknüpfen?" : "Zwei Personen zusammenführen?"} subtitle={frage.text} onClose={onCancel}
      actions={<>
        <button type="button" className="button secondary" onClick={onCancel} data-autofocus>Abbrechen</button>
        <button type="button" className="button primary" disabled={!bereit} onClick={() => onSenden(zusammenAngaben(frage.a, frage.b, punkte, bestaetigt))}>{manuell ? "Verknüpfen" : "Zusammenführen"}</button>
      </>}
    >
      {fehler && <ErrorBox message={fehler} onRetry={neu} />}
      {!daten && !fehler && <Loading />}
      {daten && !v && <ErrorBox message="Die Prüfung ist nicht lesbar. Bitte später erneut versuchen." />}
      {v?.hindernis && <ErrorBox message={`${v.hindernis.text} Dieses Paar lässt sich nicht ${manuell ? "verknüpfen" : "zusammenführen"}.`} />}
      {v && !v.hindernis && (
        <div className="ka-zusammen">
          <p>
            Die beiden {manuell ? "Fach-Personen werden" : "Personen werden"} eine Person. Die Fach-Personen und ihre Daten bleiben unverändert. Rückgängig machen lässt sich das nur durch Trennen, das Paar steht danach auf der Sperrliste.
          </p>
          {seiten.length > 0 && (
            <ul className="ka-zuordnungen">
              {seiten.map((x) => (
                <li key={`${x.fach}:${x.userId}`}>
                  <span>{fachPersonKurz(x)}, {rolleText(x.rolle)}{x.neu ? ", noch ohne Konto-Person" : x.auchIn.length ? `, schon verbunden mit ${x.auchIn.map(fachName).join(" und ")}` : ""}</span>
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
        <label className="ka-fach">
          <span className="muted small-print">Fach</span>
          <Select size="sm" value={fach} onChange={setFach} options={FACH_OPTIONEN.filter((o) => o.value !== "")} />
        </label>
        <label className="ka-suche">
          <span className="muted small-print">Suche nach Namen</span>
          <input type="search" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder={`Mindestens ${FACHSUCHE_MIN} Zeichen`} />
        </label>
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
  return (
    <Bereich id="ka-verknuepfen" titel="Fach-Personen verknüpfen">
      <p className="muted">
        Zwei Fach-Personen von Hand zu einer Person verbinden, zum Beispiel ein Kind mit Anmeldecode in zwei Fächern. Die Konto-Person entsteht erst dabei. Ergebnisse, Klassen und Rechte
        bleiben je Fach. Eine Anmeldung mit Code oder lokal öffnet danach trotzdem kein anderes Fach. Lehrkräfte beantragen nur (siehe Anträge).
      </p>
      <div className="ka-verknuepfen">
        <FachPersonWahl key={`a-${vorgabe?.nr ?? 0}-${zuruecksetzen}`} titel="Erste Fach-Person" wert={a} vorbelegtesFach={faecher[0]} onWahl={setA} />
        <FachPersonWahl key={`b-${zuruecksetzen}-${b ? "gewaehlt" : "offen"}`} titel="Zweite Fach-Person" wert={b} vorbelegtesFach={faecher.find((f) => f !== a?.fach) ?? faecher[1] ?? faecher[0]} onWahl={setB} />
      </div>
      {gleichesFach && <p className="notice notice-info" role="note">Beide Fach-Personen liegen im selben Fach. Eine Person hat höchstens eine Fach-Person je Fach.</p>}
      <div className="ka-knoepfe ka-verknuepfen-knopf">
        <button type="button" className="button primary" disabled={busy || !a || !b || gleichesFach} onClick={() => a && b && onVerknuepfen(a, b)}><Link2 size={16} aria-hidden="true" /> Verknüpfen</button>
      </div>
    </Bereich>
  );
}

// ---- Zweifelsfälle

function Vorschlaege({ liste, busy, onBestaetigen, onAblehnen }: {
  liste: SeitenListe<VorschlagZeile>; busy: boolean; onBestaetigen: (v: VorschlagZeile) => void; onAblehnen: (v: VorschlagZeile) => void;
}) {
  const { zeilen, fehler } = liste;
  return (
    <Bereich id="ka-vorschlaege" titel="Zweifelsfälle" zahl={zeilen ? liste.gesamt : undefined}>
      <p className="muted">Zwei Fach-Personen, die vielleicht dieselbe Person sind. Bestätigen prüft vorab, was die Zusammenführung bedeutet, und verbindet sie dann. Ablehnen sperrt das Paar dauerhaft gegen automatisches Verknüpfen.</p>
      {fehler && <ErrorBox message={fehler} onRetry={liste.neu} />}
      {!zeilen && !fehler && <Loading />}
      {zeilen && <Kuerzung liste={liste} was="Zweifelsfällen" weitere={false} />}
      {zeilen && (zeilen.length === 0 ? <p className="muted">Keine offenen Zweifelsfälle.</p> : (
        <ul className="list ka-liste">
          {zeilen.map((v) => (
            <li key={v.id} className="row compact ka-zeile">
              <span className="row-main">
                <span className="row-title">{v.a.name || "ohne Namen"} ({fachName(v.a.fach)}) und {v.b.name || "ohne Namen"} ({fachName(v.b.fach)})</span>
                <span className="row-meta">{grundText(v.grund)}{v.angelegt ? ` Angelegt ${zeitText(v.angelegt)}.` : ""}</span>
              </span>
              <span className="ka-knoepfe">
                <button type="button" className="button small primary" disabled={busy || !v.a.userId || !v.b.userId} onClick={() => onBestaetigen(v)}><GitMerge size={16} aria-hidden="true" /> Bestätigen</button>
                <button type="button" className="button small secondary" disabled={busy} onClick={() => onAblehnen(v)}>Ablehnen</button>
              </span>
            </li>
          ))}
        </ul>
      ))}
    </Bereich>
  );
}

// ---- Zweitbestätigung

function Freigaben({ zeilen, fehler, onRetry, busy, nameVon, onBestaetigen, onAblehnen }: {
  zeilen: FreigabeZeile[] | null; fehler: string | null; onRetry: () => void; busy: boolean; nameVon: (id: string) => string;
  onBestaetigen: (f: FreigabeZeile) => void; onAblehnen: (f: FreigabeZeile) => void;
}) {
  return (
    <Bereich id="ka-freigaben" titel="Zweite Bestätigung" zahl={zeilen?.length}>
      <p className="muted">Vorgänge, die auf eine zweite Person warten. Wer den Vorgang angefragt hat, kann ihn nur zurücknehmen. Offene Anfragen verfallen nach 24 Stunden.</p>
      {fehler && <ErrorBox message={fehler} onRetry={onRetry} />}
      {!zeilen && !fehler && <Loading />}
      {zeilen && (zeilen.length === 0 ? <p className="muted">Nichts wartet auf eine Bestätigung.</p> : (
        <ul className="list ka-liste">
          {zeilen.map((f) => (
            <li key={f.id} className="row compact ka-zeile">
              <span className="row-main">
                <span className="row-title">{freigabeArtText(f)}</span>
                <span className="row-meta">{freigabeFachPersonenText(f) ?? f.personen.map((p) => nameVon(p.person)).join(" und ")} · angefragt {zeitText(f.angefragtAm)}{f.eigene ? " · selbst angefragt" : ""}, gültig bis {zeitText(f.verfaelltAm)}</span>
              </span>
              <span className="ka-knoepfe">
                {!f.eigene && <button type="button" className="button small primary" disabled={busy} onClick={() => onBestaetigen(f)}>Bestätigen</button>}
                <button type="button" className="button small secondary" disabled={busy} onClick={() => onAblehnen(f)}>{f.eigene ? "Zurücknehmen" : "Ablehnen"}</button>
              </span>
            </li>
          ))}
        </ul>
      ))}
    </Bereich>
  );
}

// ---- Anträge der Lehrkräfte

function Antraege({ liste, busy, onVerknuepfen, onErledigt, onAbgelehnt }: {
  liste: SeitenListe<AntragZeile>; busy: boolean; onVerknuepfen: (a: AntragZeile) => void; onErledigt: (a: AntragZeile) => void; onAbgelehnt: (a: AntragZeile) => void;
}) {
  const { zeilen, fehler } = liste;
  return (
    <Bereich id="ka-antraege" titel="Anträge der Lehrkräfte" zahl={zeilen ? liste.gesamt : undefined}>
      <p className="muted">
        Lehrkräfte melden, dass ein Kind ihres Fachs auch in einem anderen Fach Zugang hat. Der Antrag verknüpft nichts. Das Gegenstück ist selbst zu suchen:
        „Verknüpfen“ übernimmt das Kind als erste Fach-Person in den Bereich „Fach-Personen verknüpfen“. Der Freitext kann Namen enthalten und wird mit der Entscheidung gelöscht.
      </p>
      {fehler && <ErrorBox message={fehler} onRetry={liste.neu} />}
      {!zeilen && !fehler && <Loading />}
      {zeilen && <Kuerzung liste={liste} was="Anträgen" weitere={false} />}
      {zeilen && (zeilen.length === 0 ? <p className="muted">Keine offenen Anträge.</p> : (
        <ul className="list ka-liste">
          {zeilen.map((a) => (
            <li key={a.id} className="row compact ka-zeile">
              <span className="row-main">
                <span className="row-title">{antragText(a)}</span>
                <span className="row-meta">Von {a.lehrkraft.name || "einer Lehrkraft"} · {zeitText(a.angelegt)}</span>
                {a.text && <span className="ka-freitext">{a.text}</span>}
              </span>
              <span className="ka-knoepfe">
                <button type="button" className="button small secondary" disabled={busy || !a.kind.userId} onClick={() => onVerknuepfen(a)}><Link2 size={16} aria-hidden="true" /> Verknüpfen</button>
                <button type="button" className="button small primary" disabled={busy} onClick={() => onErledigt(a)}>Erledigt</button>
                <button type="button" className="button small secondary" disabled={busy} onClick={() => onAbgelehnt(a)}>Ablehnen</button>
              </span>
            </li>
          ))}
        </ul>
      ))}
    </Bereich>
  );
}

// ---- Zugriffsprotokoll der fachübergreifenden Ansichten (Plan 8.4)

const ZUGRIFF_ART_TEXT: Record<ZugriffsZeile["art"], string> = { klasse: "Klasse", kind: "Kind", schule: "Schule", export: "Export", druck: "Druck" };
const ZUGRIFF_ART_OPTIONEN = [{ value: "", label: "alle Arten" }, ...Object.entries(ZUGRIFF_ART_TEXT).map(([value, label]) => ({ value, label }))];
const ZUGRIFF_TAGE_OPTIONEN = [{ value: "7", label: "7 Tage" }, { value: "30", label: "30 Tage" }, { value: "180", label: "180 Tage" }];

function zugriffGegenstand(z: ZugriffsZeile): string {
  if (z.gegenstand.art === "klasse") return `Klasse ${z.gegenstand.name || "ohne Namen"}`;
  if (z.gegenstand.art === "kind") return `Kind ${z.gegenstand.name || "ohne Namen"}`;
  return z.gegenstand.art === "schule" ? "Schulübersicht" : "";
}

/** Wer wann welche fachübergreifende Ansicht geöffnet, exportiert oder gedruckt hat: nur Zähler je Lehrkraft, Art, Gegenstand und Tag, ohne Inhalte, 180 Tage */
function Zugriffsprotokoll() {
  const [tage, setTage] = useState("30");
  const [art, setArt] = useState("");
  const liste = useSeitenListe((offset) => kontoAdminApi.zugriffe({ tage: Number(tage), art: art || undefined, offset }), [tage, art]);
  const { zeilen, fehler } = liste;
  return (
    <Bereich id="ka-zugriffe" titel="Zugriffsprotokoll" zahl={zeilen ? liste.gesamt : undefined}>
      <p className="muted">
        Je Lehrkraft, Art und Gegenstand eine Zeile je Tag mit der Zahl der Aufrufe. Es gibt keine Inhalte und keine Uhrzeiten. Die Zeilen werden nach 180 Tagen gelöscht,
        die zu einem Kind mit dem Kind, die zu einer Lehrkraft mit ihrer Person.
      </p>
      <div className="ka-werkzeuge">
        <Select size="sm" value={tage} onChange={setTage} options={ZUGRIFF_TAGE_OPTIONEN} />
        <Select size="sm" highlight={art !== ""} value={art} onChange={setArt} options={ZUGRIFF_ART_OPTIONEN} />
      </div>
      {fehler && <ErrorBox message={fehler} onRetry={liste.neu} />}
      {!zeilen && !fehler && <Loading />}
      {zeilen && <Kuerzung liste={liste} was="Zeilen" />}
      {zeilen && (zeilen.length === 0 ? <p className="muted">Keine Zugriffe in diesem Zeitraum.</p> : (
        <ul className="list ka-liste">
          {zeilen.map((z, i) => (
            <li key={`${z.tag}|${z.lehrkraft.person}|${z.art}|${z.gegenstand.art}|${z.gegenstand.person ?? z.gegenstand.name}|${i}`} className="row compact ka-zeile">
              <span className="row-main">
                <span className="row-title">{z.lehrkraft.name || "Lehrkraft ohne Namen"}: {ZUGRIFF_ART_TEXT[z.art]}{zugriffGegenstand(z) ? `, ${zugriffGegenstand(z)}` : ""}</span>
                <span className="row-meta">{z.tag}{z.zaehler > 1 ? `, ${z.zaehler} Aufrufe` : ""}</span>
              </span>
            </li>
          ))}
        </ul>
      ))}
    </Bereich>
  );
}

// ---- Personenliste

type Frage = { art: "sperren" | "entsperren"; person: PersonZeile } | { art: "trennen"; zuordnung: PersonZeile["zuordnungen"][number] };

interface PersonenFilter {
  suche: string; setSuche: (s: string) => void; nurMehrere: boolean; setNurMehrere: (b: boolean) => void; fach: string; setFach: (f: string) => void;
}

const FACH_OPTIONEN = [{ value: "", label: "alle" }, ...Object.keys(FACH_NAMEN).map((f) => ({ value: f, label: fachName(f) }))];

function PersonenListe({ liste, busy, auswahlZuruecksetzen, filter, onAuskunft, onSperren, onEntsperren, onTrennen, onZusammen }: {
  liste: SeitenListe<PersonZeile>; busy: boolean; auswahlZuruecksetzen: number; filter: PersonenFilter; onAuskunft: (id: string) => void;
  onSperren: (p: PersonZeile) => void; onEntsperren: (p: PersonZeile) => void; onTrennen: (z: PersonZeile["zuordnungen"][number]) => void; onZusammen: (a: PersonZeile, b: PersonZeile) => void;
}) {
  const { zeilen, fehler } = liste;
  // Die gewählten Personen selbst liegen im State (nicht nur ihre ids): Eine neue Suche oder ein anderer Fach-Filter nimmt sie aus der geladenen
  // Liste, sie bleiben aber gewählt und sichtbar. Sind sie noch in der Liste, gilt der frische Stand der Zeile.
  const [auswahl, setAuswahl] = useState<PersonZeile[]>([]);
  const [frage, setFrage] = useState<Frage | null>(null);
  useEffect(() => { setAuswahl([]); }, [auswahlZuruecksetzen]);
  const gewaehlt = auswahl.map((p) => zeilen?.find((z) => z.id === p.id) ?? p);
  const umschalten = (p: PersonZeile) => setAuswahl((a) => auswahlUmschalten(a.map((x) => x.id), p.id).map((id) => (id === p.id ? p : a.find((x) => x.id === id)!)));

  return (
    <Bereich id="ka-personen" titel="Personen" zahl={zeilen ? liste.gesamt : undefined}>
      <p className="muted">
        Konto-Personen mit ihren Fach-Personen. Für „Zusammenführen“ zwei Personen ankreuzen. Der Dialog zeigt vorab, was die Zusammenführung bedeutet. Mit Lehrkräften,
        über Rollen hinweg, mit Einzelkind-Rechten oder gegen die Sperrliste verlangt sie eine ausdrückliche Bestätigung.
      </p>
      {fehler && <ErrorBox message={fehler} onRetry={liste.neu} />}
      {!zeilen && !fehler && <Loading />}
      {zeilen && (
        <>
          <div className="ka-werkzeuge">
            <label className="ka-suche">
              <span className="muted small-print">Suche nach Namen</span>
              <input type="search" value={filter.suche} onChange={(e) => filter.setSuche(e.target.value)} placeholder="Name" />
            </label>
            <label className="ka-fach">
              <span className="muted small-print">Fach</span>
              <Select size="sm" highlight={filter.fach !== ""} value={filter.fach} onChange={filter.setFach} options={FACH_OPTIONEN} />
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
            <ul className="list ka-liste">
              {zeilen.map((p) => (
                <li key={p.id} className={"row compact ka-person" + (p.gesperrt ? " ka-gesperrt" : "")}>
                  <label className="ka-wahl" title="Für Zusammenführen auswählen">
                    <input type="checkbox" checked={auswahl.some((x) => x.id === p.id)} onChange={() => umschalten(p)} aria-label={`${personText(p)} auswählen`} />
                  </label>
                  <span className="row-main">
                    <span className="row-title">
                      {p.zuordnungen[0]?.name || "ohne Namen"}
                      {p.gesperrt && <span className="badge ka-badge-gesperrt">gesperrt</span>}
                      {p.zuordnungen.length > 1 && <span className="badge">auch in: {auchIn(p, p.zuordnungen[0].fach).join(", ")}</span>}
                    </span>
                    <ul className="ka-zuordnungen">
                      {p.zuordnungen.map((z) => (
                        <li key={`${z.fach}:${z.userId}`}>
                          <span>{zuordnungText(z)}{z.quelle === "manuell" ? ", manuell" : ""}</span>
                          {p.zuordnungen.length > 1 && <button type="button" className="button small ghost" disabled={busy} onClick={() => setFrage({ art: "trennen", zuordnung: z })}><Link2Off size={14} aria-hidden="true" /> Trennen</button>}
                        </li>
                      ))}
                    </ul>
                  </span>
                  <span className="ka-knoepfe">
                    <button type="button" className="button small secondary" onClick={() => onAuskunft(p.id)}>Auskunft</button>
                    {p.gesperrt
                      ? <button type="button" className="button small secondary" disabled={busy} onClick={() => setFrage({ art: "entsperren", person: p })}>Entsperren</button>
                      : <button type="button" className="button small secondary" disabled={busy} onClick={() => setFrage({ art: "sperren", person: p })}><Ban size={16} aria-hidden="true" /> Sperren</button>}
                  </span>
                </li>
              ))}
            </ul>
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
          text={`${zuordnungText(frage.zuordnung)} wird von der Konto-Person gelöst und bekommt eine eigene. Das Paar wird nie wieder automatisch verknüpft. Die Daten in den Fächern bleiben unverändert.`}
          confirmLabel="Trennen" danger onCancel={() => setFrage(null)}
          onConfirm={() => { const z = frage.zuordnung; setFrage(null); setAuswahl([]); onTrennen(z); }}
        />
      )}
    </Bereich>
  );
}

// ---- Auskunft (nur Zahlen)

function AuskunftDialog({ person, onClose }: { person: string; onClose: () => void }) {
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
