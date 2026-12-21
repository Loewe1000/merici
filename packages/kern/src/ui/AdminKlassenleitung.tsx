import { useCallback, useEffect, useState, type ReactNode } from "react";
import { type RechtName } from "../klassenleitung-api";
import { KontoQuelleRahmen, useKontoQuelle, type KontoQuelle } from "./quellen";
import { fachName } from "../shared/konto-types";
import type { BelegZeile, KlassenleitungAdmin, ListenErgebnis, OffenerAntragZeile } from "../shared/konto-klassenleitung-types";
import type { PersonZeile } from "../shared/konto-admin-types";
import { ConfirmDialog, ErrorBox, Loading } from "./common";
import { Select } from "./Select";
import { FACHSUCHE_MIN, FRISCH_HINWEIS, fehlerSicht } from "./konto-admin-text";
import { useUngespeichert } from "./ungespeichert";
import { klassenName } from "./uebersicht/text";
import "./konto-admin.css";

/** Ein Datumsformat für die ganze Verwaltung: 15.12.2026 (ISO-Zeitpunkt oder Tag „2026-12-15“) */
export function datumText(iso: string | null): string {
  if (!iso) return "";
  const tag = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (tag) return `${tag[3]}.${tag[2]}.${tag[1]}`;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
}
/** Ende einer Gültigkeit: Es liegt auf 23:59:59 UTC, also in UTC lesen (in Ortszeit stünde dort der Tag danach) */
export const endeText = (iso: string | null): string => datumText(iso ? iso.slice(0, 10) : null);
/** Datum mit Uhrzeit, nur wo die Uhrzeit zählt (Gültigkeit einer Anfrage): 15.12.2026, 01:54 */
export function datumZeitText(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${datumText(iso)}, ${d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`;
}
/** „Klasse 7c“ im Satz, auch wenn der Gruppenname das Wort schon trägt; ohne Namen „eine Klasse“ */
const klasseText = (name: string | null, ohne = "eine Klasse"): string => (name ? `Klasse ${klassenName(name)}` : ohne);

/**
 * Abschnitt der Verwaltung; mit `leer` nur eine Zeile („Aktive Klassenleitungen 0, noch keine Zuordnung“) statt Überschrift, Erklärung und leerer Liste.
 * `ohneTitel`: Die Seite oder der Reiter nennt den Namen schon, die Überschrift bleibt nur für Screenreader.
 * `neben` steht rechts neben der Überschrift (kleine Angabe, die nicht in den Erklärtext gehört, etwa das Datum der Anlage).
 */
export const Bereich = ({ id, titel, zahl, leer, neben, ohneTitel = false, children }: { id: string; titel: string; zahl?: number; leer?: string; neben?: string; ohneTitel?: boolean; children: ReactNode }) => leer ? (
  <section className="ka-bereich ka-leer" aria-labelledby={id}>
    <h2 id={id} className="section-title ka-leer-titel">{titel}<span className="ka-zahl">{zahl ?? 0}</span></h2>
    <p className="muted">{leer}</p>
  </section>
) : (
  <section className="section ka-bereich" aria-labelledby={id}>
    {ohneTitel ? <h2 id={id} className="visually-hidden">{titel}</h2> : <div className="ka-bereich-kopf">
      <h2 id={id} className="section-title">{titel}{zahl !== undefined && <span className="ka-zahl">{zahl}</span>}</h2>
      {neben && <span className="ka-neben">{neben}</span>}
    </div>}
    {children}
  </section>
);

const RECHT_TEXT: Record<RechtName, string> = { "ansicht-admin": "Ansicht aller Klassen und Kinder", schulzahlen: "Schulweite Zahlen" };
const QUELLE_TEXT: Record<string, string> = { admin: "von Admin eingetragen", liste: "aus einer Liste eingetragen", selbst: "von der Lehrkraft beantragt und bestätigt" };

function antragTitel(a: OffenerAntragZeile): string {
  const wer = a.antragstellerName || "Name nicht lesbar";
  if (a.art === "einzelkind") return `${wer} möchte das Kind ${a.kindName || "ohne Namen"} betreuen`;
  return a.verlaengerung ? `${wer} möchte die Betreuung von ${klasseText(a.klasseName)} verlängern` : `${wer} möchte ${klasseText(a.klasseName)} betreuen`;
}

/**
 * Kinder und Lehrkräfte je Fach laut Klassenzuordnung der Schule als kleine Tabelle: nur Fächer mit Einträgen, Zahlen rechtsbündig, Nullen leise, Fächer ohne
 * Kinder mit Hinweis. Spalte „Unterrichtet die Klasse?“: Steht die Lehrkraft in diesem Fach selbst in der Klasse? (nur, wenn der Server es meldet)
 */
function Belege({ belege }: { belege: BelegZeile[] }) {
  const zeilen = belege.filter((b) => b.kinder > 0 || b.lehrkraefte > 0);
  if (zeilen.length === 0) return <span className="row-meta">Die Schule ordnet dieser Klasse in keinem Fach Kinder oder Lehrkräfte zu.</span>;
  const mitDabei = zeilen.some((b) => typeof b.lehrkraftDabei === "boolean");
  return (
    <table className="ka-beleg" aria-label="Kinder und Lehrkräfte je Fach in der Klasse laut Klassenzuordnung der Schule">
      <thead><tr><th scope="col">Fach</th><th scope="col" className="ka-zahlspalte">Kinder</th><th scope="col" className="ka-zahlspalte">Lehrkräfte</th>{mitDabei && <th scope="col" className="ka-dabei" title="Steht die Lehrkraft des Antrags in diesem Fach selbst in der Klasse?">Unterrichtet die Klasse?</th>}</tr></thead>
      <tbody>{zeilen.map((b) => (
        <tr key={b.fach} className={b.kinder === 0 ? "ka-ohne-kinder" : undefined}>
          <th scope="row">{fachName(b.fach)}{b.kinder === 0 && <span className="ka-null-hinweis">keine Kinder</span>}</th>
          <td className={"ka-zahlspalte" + (b.kinder === 0 ? " ka-null" : "")}>{b.kinder}</td>
          <td className={"ka-zahlspalte" + (b.lehrkraefte === 0 ? " ka-null" : "")}>{b.lehrkraefte}</td>
          {mitDabei && <td className={"ka-dabei" + (b.lehrkraftDabei ? "" : " ka-null")}>{belegDabeiText(b.lehrkraftDabei)}</td>}
        </tr>
      ))}</tbody>
    </table>
  );
}

/** Zelle „Unterrichtet die Klasse?“: ja, nein oder unbekannt (älterer Server) */
const belegDabeiText = (dabei: boolean | undefined): string => (dabei === true ? "ja" : dabei === false ? "nein" : "unbekannt");

function useVerzoegert<T>(wert: T, ms: number): T {
  const [spaeter, setSpaeter] = useState(wert);
  useEffect(() => {
    const t = window.setTimeout(() => setSpaeter(wert), ms);
    return () => window.clearTimeout(t);
  }, [wert, ms]);
  return spaeter;
}

/** Eine gewählte Person: Konto-Person-ID (oder fach:Kennung) und Name nur zur Anzeige */
interface GewahltePerson { id: string; name: string }

/**
 * Lehrkraft nach Namen suchen und wählen, statt eine Person-ID einzutippen. Die ID bleibt als Ausweichmöglichkeit hinter „Person-ID eingeben“.
 * Gesucht wird in der Personenliste der Plattform (nur Lehrkräfte werden angeboten).
 */
function PersonWahl({ titel, wert, onWahl }: { titel: string; wert: GewahltePerson | null; onWahl: (p: GewahltePerson | null) => void }) {
  const kontoAdminApi = useKontoQuelle().kontoAdmin;
  const [suche, setSuche] = useState("");
  const gesucht = useVerzoegert(suche.trim(), 300);
  const [treffer, setTreffer] = useState<PersonZeile[] | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  useEffect(() => {
    if (gesucht.length < FACHSUCHE_MIN) { setTreffer(null); setFehler(null); return; }
    let weg = false;
    kontoAdminApi.personen({ suche: gesucht })
      .then((s) => { if (!weg) { setTreffer(s.zeilen.filter((p) => p.zuordnungen.some((z) => z.rolle === "teacher")).slice(0, 8)); setFehler(null); } })
      .catch((e) => { if (!weg) setFehler(fehlerSicht(e).text); });
    return () => { weg = true; };
  }, [gesucht, kontoAdminApi]);
  if (wert) {
    return (
      <div className="field ka-gewaehlt">
        <span>{titel}</span>
        <p><strong>{wert.name}</strong> <button type="button" className="button small ghost" onClick={() => onWahl(null)}>Andere wählen</button></p>
      </div>
    );
  }
  return (
    <div className="ka-personwahl">
      <label className="field ka-suche">
        <span>{titel}</span>
        <input type="search" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Name suchen" />
      </label>
      {fehler && <p className="muted small-print">{fehler}</p>}
      {treffer && (treffer.length === 0 ? <p className="muted small-print">Keine Lehrkraft gefunden.</p> : (
        <ul className="ka-treffer">
          {treffer.map((p) => (
            <li key={p.id}>
              <button type="button" className="button small secondary" onClick={() => onWahl({ id: p.id, name: p.zuordnungen[0]?.name || "ohne Namen" })}>
                {p.zuordnungen[0]?.name || "ohne Namen"} ({[...new Set(p.zuordnungen.map((z) => fachName(z.fach)))].join(", ")})
              </button>
            </li>
          ))}
        </ul>
      ))}
      <details className="ka-id">
        <summary>Stattdessen eine Person-ID eingeben</summary>
        <input type="text" className="ka-id-feld" aria-label={`${titel}: Person-ID oder fach:Kennung`} maxLength={80} placeholder="Person-ID oder fach:Kennung"
          onChange={(e) => { const v = e.target.value.trim(); if (v) onWahl({ id: v, name: v }); }} />
      </details>
    </div>
  );
}

export type KlTeil = "offen" | "verwalten" | "beides" | "keine";

/**
 * `teil` bestimmt, was sichtbar ist: „offen“ (Anträge auf Klassenleitung), „verwalten“ (aktive Zuordnungen, Eintragen, Rechte), „beides“ (beides
 * untereinander mit einmal geladenen Daten, Verwaltung an der Wurzel) oder „keine“ (nur laden). Die Komponente bleibt beim Reiterwechsel eingehängt; `onAntraege` meldet die Zahl offener Anträge für den Zähler im Reiter.
 */
export function AdminKlassenleitung({ quelle, ...rest }: { teil?: KlTeil; onAntraege?: (n: number | null) => void; quelle?: KontoQuelle }) {
  return <KontoQuelleRahmen quelle={quelle}><KlassenleitungSeite {...rest} /></KontoQuelleRahmen>;
}

function KlassenleitungSeite({ teil = "verwalten", onAntraege }: { teil?: KlTeil; onAntraege?: (n: number | null) => void }) {
  const { klassenleitung: klassenleitungApi, alleFaecher } = useKontoQuelle();
  const [daten, setDaten] = useState<KlassenleitungAdmin | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [meldung, setMeldung] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [aus, setAus] = useState(false);
  const laden = useCallback(async () => {
    try {
      const d = await klassenleitungApi.admin();
      setDaten(d);
      setFehler(d ? null : "Die Antwort ist nicht lesbar. Bitte später erneut versuchen.");
    } catch (err) {
      const f = fehlerSicht(err);
      if (f.code === "uebersicht-aus" || f.code === "konto-aus") setAus(true);
      else setFehler(f.text);
    }
  }, [klassenleitungApi]);
  useEffect(() => { void laden(); }, [laden]);
  useEffect(() => { onAntraege?.(aus || !daten ? null : daten.antraege.length); }, [aus, daten, onAntraege]);

  async function tun<T>(f: () => Promise<T>, ok: string | ((ergebnis: T) => string)): Promise<boolean> {
    setBusy(true);
    setFehler(null);
    setMeldung(null);
    try {
      const e = await f();
      setMeldung(typeof ok === "string" ? ok : ok(e));
      await laden();
      return true;
    } catch (err) {
      const s = fehlerSicht(err);
      setFehler(s.frisch ? `${s.text} ${FRISCH_HINWEIS}` : s.text);
      return false;
    } finally {
      setBusy(false);
    }
  }

  const [person, setPerson] = useState<GewahltePerson | null>(null);
  const [klasse, setKlasse] = useState<string | null>(null);
  const [listeText, setListeText] = useState("");
  const [liste, setListe] = useState<ListenErgebnis | null>(null);
  useUngespeichert(!liste && listeText.trim() !== "");
  /** Rückfrage vor dem Widerruf: Das Recht endet sofort */
  const [widerruf, setWiderruf] = useState<{ text: string; los: () => void } | null>(null);

  if (aus || teil === "keine") return null;
  if (!daten && !fehler) return <Loading />;
  if (!daten) return <ErrorBox message={fehler ?? ""} onRetry={() => void laden()} />;

  const rechtMeldung = (e: { wartet: boolean }) => (e.wartet ? "Wartet auf die Bestätigung einer zweiten Plattform-Admin-Person unter " + (alleFaecher ? "„Konten“, Reiter „Offen“." : "„Zweite Bestätigung“.") : "Das Recht ist vergeben.");
  const verknuepfbar = daten.klassen.filter((k) => k.verknuepfbar);
  const rueck = (
    <>
      {fehler && <div className="ka-rueck"><ErrorBox message={fehler} /></div>}
      {meldung && <div className="ka-rueck"><p className="notice notice-ok" role="status">{meldung}</p></div>}
    </>
  );

  // Ohne Anträge steht nichts da: Die Verwaltung nennt leere Bereiche gesammelt in einer Zeile am Ende (leereBereiche in AdminKonten.tsx)
  const offenBlock = daten.antraege.length === 0 ? null : (
    <Bereich id="kl-antraege" titel="Anträge auf Klassenleitung" zahl={daten.antraege.length}>
      <p className="muted">
        Lehrkräfte beantragen eine Klasse oder ein einzelnes Kind. Die Tabelle zeigt je Fach, wie viele Kinder und Lehrkräfte die Schule der Klasse zuordnet. Höchstens {daten.maxJeKlasse} Klassenlehrkräfte je Klasse.
        {" "}Eine Ablehnung vergibt nichts. Ein bestätigtes Recht lässt sich später unter „Klassenleitung“ wieder entziehen.
        {daten.bestaetigung === "zweite-lehrkraft" ? " Auch eine bereits bestätigte Lehrkraft derselben Klasse darf einen Antrag bestätigen (nie eine Verlängerung, nie ein Einzelkind)." : ""}
      </p>
      <ul className="list ka-liste">
        {daten.antraege.map((a) => {
          const wer = a.antragstellerName || "Die Lehrkraft";
          const was = a.art === "klasse" ? `die Ergebnisse der Kinder in ${klasseText(a.klasseName)} mit Namen über alle Fächer` : "die Ergebnisse dieses Kindes mit Namen über alle Fächer";
          return (
            <li key={a.id} className="row compact ka-zeile ka-karte">
              <div className="ka-karte-kopf">
                <span className="row-title" title={a.schluesselArt ? `Schlüssel: ${a.schluesselArt}` : undefined}>{antragTitel(a)}</span>
                <span className="ka-knoepfe">
                  <button type="button" className="button small primary" disabled={busy || (a.art === "klasse" && a.platzFrei === 0)} onClick={() => void tun(() => (a.art === "klasse" ? klassenleitungApi.antragBestaetigen(a.id) : klassenleitungApi.kindBestaetigen(a.id)), "Bestätigt.")}>Bestätigen</button>
                  <button type="button" className="button small secondary ka-gefahr" disabled={busy} onClick={() => void tun(() => (a.art === "klasse" ? klassenleitungApi.antragAblehnen(a.id) : klassenleitungApi.kindAblehnen(a.id)), "Abgelehnt.")}>Ablehnen</button>
                </span>
              </div>
              <div className="ka-antrag-koerper">
                <div>
                  {a.art === "klasse" ? <Belege belege={a.belege} /> : <span className="row-meta">{a.begruendung ?? ""}</span>}
                  {a.art === "klasse" && a.platzFrei === 0 && <span className="row-meta">Klasse voll</span>}
                </div>
                <div className="row-meta ka-folgen">
                  <p>Nach dem Bestätigen sieht {wer} {was}.</p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Bereich>
  );
  if (teil === "offen") return <>{offenBlock}{rueck}</>;

  const gesamtAktiv = daten.aktive.length + daten.kinder.length;
  const eintragenFehlt = !person ? "Zuerst eine Lehrkraft wählen." : !klasse ? "Noch eine Klasse wählen." : null;
  return (
    <>
      {teil === "beides" && offenBlock}
      {teil !== "beides" && daten.antraege.length > 0 && <p className="muted ka-hinweis-offen">{daten.antraege.length === 1 ? "Ein Antrag wartet" : `${daten.antraege.length} Anträge warten`} auf eine Entscheidung, siehe „Offen“.</p>}
      <Bereich id="kl-aktiv" titel="Aktive Klassenleitungen" zahl={gesamtAktiv} leer={gesamtAktiv === 0 ? "noch keine Zuordnung" : undefined}>
        <ul className="list ka-liste">
          {daten.aktive.map((z) => (
            <li key={z.id} className="row compact ka-zeile">
              <span className="row-main">
                <span className="row-title">{z.name || "Lehrkraft"}, {klasseText(z.klasseName)}</span>
                <span className="row-meta">bis {endeText(z.gueltigBis)}, {QUELLE_TEXT[z.quelle] ?? z.quelle}</span>
              </span>
              <button type="button" className="button small secondary" disabled={busy}
                onClick={() => setWiderruf({ text: `${z.name || "Die Lehrkraft"} verliert sofort den Zugriff auf ${klasseText(z.klasseName)}.`, los: () => void tun(() => klassenleitungApi.eintragWiderrufen(z.id), "Widerrufen. Das Recht endet sofort.") })}>Widerrufen</button>
            </li>
          ))}
          {daten.kinder.map((z) => (
            <li key={z.id} className="row compact ka-zeile">
              <span className="row-main">
                <span className="row-title">{z.lehrkraft || "Lehrkraft"}, Kind {z.kind || "ohne Namen"}</span>
                <span className="row-meta">Einzelkind, bis {endeText(z.gueltigBis)}</span>
              </span>
              <button type="button" className="button small secondary" disabled={busy}
                onClick={() => setWiderruf({ text: `${z.lehrkraft || "Die Lehrkraft"} verliert sofort den Zugriff auf das Kind ${z.kind || "ohne Namen"}.`, los: () => void tun(() => klassenleitungApi.kindWiderrufen(z.id), "Widerrufen. Das Recht endet sofort.") })}>Widerrufen</button>
            </li>
          ))}
        </ul>
      </Bereich>

      <section className="section ka-bereich" aria-labelledby="kl-ohne-antrag">
        <details className="ka-aufklapp">
          <summary id="kl-ohne-antrag">Klassenleitung ohne Antrag eintragen</summary>
          <h3 className="konto-titel">Direkt eintragen</h3>
          <p className="muted">Es gelten dieselben Grenzen wie bei Anträgen: nur Klassengruppen mit Klassenschlüssel der Schule, höchstens {daten.maxJeKlasse} je Klasse.</p>
          <form
            className="ka-form-zeile"
            onSubmit={(e) => {
              e.preventDefault();
              if (!person || !klasse) return;
              void tun(() => klassenleitungApi.eintragen(person.id, klasse), "Eingetragen.").then((ok) => { if (ok) { setPerson(null); setKlasse(null); } });
            }}
          >
            <PersonWahl titel="Lehrkraft" wert={person} onWahl={setPerson} />
            <div className="field ka-klasse">
              <span id="kl-ein-klasse">Klasse</span>
              <Select aria-labelledby="kl-ein-klasse" value={klasse} onChange={setKlasse} placeholder="Klasse wählen" options={verknuepfbar.map((k) => ({ value: k.gruppenKey, label: `${klassenName(k.name)} (${k.schluesselArt}, ${k.aktive} aktiv)` }))} />
            </div>
            <div className="ka-absenden">
              <button type="submit" className="button primary" disabled={busy || !person || !klasse}>Eintragen</button>
              {eintragenFehlt && <span className="muted ka-grund">{eintragenFehlt}</span>}
            </div>
          </form>

          <h3 className="konto-titel">Liste einlesen</h3>
          <p className="muted">Je Zeile „Klasse; Lehrkraft“. Die Liste speichert nichts: Sie macht Vorschläge, die einzeln eingetragen werden.</p>
          <label className="field">
            <span>Liste</span>
            <textarea rows={5} maxLength={100_000} value={listeText} onChange={(e) => setListeText(e.target.value)} placeholder={"7c; Ada Weidenfeld\n8b; Lars Eichwald"} />
          </label>
          <div className="ka-absenden">
            <button type="button" className="button secondary" disabled={busy || !listeText.trim()} onClick={() => void tun(async () => { setListe(await klassenleitungApi.liste(listeText)); }, "Die Liste ist gelesen.")}>Vorschläge erzeugen</button>
            {!listeText.trim() && <span className="muted ka-grund">Zuerst die Liste einfügen.</span>}
          </div>
          {liste && (
            <>
              {liste.abgeschnitten && <p className="notice notice-info" role="note">Gelesen wurden die ersten {liste.zeilen.length} von {liste.gesamt} Zeilen.</p>}
              <ul className="list ka-liste">
                {liste.zeilen.map((z, i) => (
                  <li key={i} className="row compact ka-zeile">
                    <span className="row-main">
                      <span className="row-title">{z.klasseText} · {z.lehrkraftText}</span>
                      <span className="row-meta">{z.eindeutig ? `${klasseText(z.klasse?.name ?? null)}, ${z.lehrkraft?.name}` : z.hinweis}</span>
                    </span>
                    {z.eindeutig && z.klasse && z.lehrkraft && (
                      <button type="button" className="button small primary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.eintragen(z.lehrkraft!.personId, z.klasse!.gruppenKey, "liste"), "Eingetragen.")}>Eintragen</button>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </details>
      </section>

      <Bereich id="kl-rechte" titel="Rechte für Ansichten" zahl={daten.rechte.length}>
        <p className="muted">
          „Ansicht aller Klassen und Kinder“ sieht über alle Fächer, aber ohne Verwaltungsrechte. „Schulweite Zahlen“ zeigt nur Zahlen. Ein Widerruf wirkt sofort.
          {daten.zweitbestaetigung ? " Das Vergeben wartet auf eine zweite Plattform-Admin-Person." : " Es ist nur eine Plattform-Admin-Person eingetragen: Die zweite Bestätigung entfällt und wird im Audit vermerkt."}
        </p>
        {daten.rechte.length > 0 && (
          <ul className="list ka-liste">
            {daten.rechte.map((r) => (
              <li key={`${r.personId}-${r.recht}`} className="row compact ka-zeile">
                <span className="row-main">
                  <span className="row-title">{r.name || `Person ${r.personId.slice(0, 8)}`}</span>
                  <span className="row-meta">{RECHT_TEXT[r.recht]}, seit {datumText(r.vergebenAm)}</span>
                </span>
                <button type="button" className="button small secondary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.rechtWiderrufen(r.personId, r.recht), "Widerrufen.")}>Widerrufen</button>
              </li>
            ))}
          </ul>
        )}
        <RechtVergeben busy={busy} onVergeben={(p, r) => tun(() => klassenleitungApi.rechtVergeben(p, r), rechtMeldung)} />
        {daten.uebernahme.length > 0 && (
          <>
            <div className="ka-uebernahme">
            <h3 className="konto-titel">Übernahme der Fach-Admins</h3>
            <p className="muted">{alleFaecher ? "Einmalig: die heutigen Admins aller Fächer, die noch kein Recht haben." : "Einmalig: die heutigen Admins dieses Fachs, die noch kein Recht haben (andere Fächer melden ihre eigenen)."} Es gelten dieselben Regeln wie beim Vergeben.</p>
            <ul className="list ka-liste">
              {daten.uebernahme.map((u) => <li key={u.personId} className="row compact ka-zeile"><span className="row-main"><span className="row-title">{u.name || `Person ${u.personId.slice(0, 8)}`}</span></span>{!!u.faecher?.length && <span className="ka-fachmarken" aria-label="Fach-Admin in">{u.faecher.map((f) => <span key={f} className="ka-etikett">{fachName(f)}</span>)}</span>}</li>)}
            </ul>
            <p className="muted ka-uebernahme-folge">„Alle übernehmen“ gibt {daten.uebernahme.length === 1 ? "dieser Person" : `diesen ${daten.uebernahme.length} Personen`} das Recht „{RECHT_TEXT["ansicht-admin"]}“{daten.zweitbestaetigung ? ", sobald eine zweite Plattform-Admin-Person zustimmt" : ""}.</p>
            <button
              type="button" className="button small secondary ka-uebernehmen" disabled={busy}
              onClick={() => void tun(() => klassenleitungApi.uebernahme(daten.uebernahme.map((u) => u.personId)), (e) => (e.angefragt ? `${e.angefragt} Anfrage(n) warten auf die zweite Bestätigung.` : `${e.vergeben} Recht(e) vergeben.`))}
            >Alle übernehmen</button>
            </div>
          </>
        )}
      </Bereich>

      {widerruf && (
        <ConfirmDialog
          title="Zugriff widerrufen?" text={widerruf.text} confirmLabel="Widerrufen" danger onCancel={() => setWiderruf(null)}
          onConfirm={() => { const w = widerruf; setWiderruf(null); w.los(); }}
        />
      )}
      {rueck}
    </>
  );
}

function RechtVergeben({ busy, onVergeben }: { busy: boolean; onVergeben: (person: string, recht: RechtName) => Promise<boolean> }) {
  const [person, setPerson] = useState<GewahltePerson | null>(null);
  const [recht, setRecht] = useState<RechtName | null>(null);
  const fehlt = !person ? "Zuerst eine Person wählen." : !recht ? "Noch ein Recht wählen." : null;
  return (
    <form
      className="ka-form-zeile"
      onSubmit={(e) => {
        e.preventDefault();
        if (!person || !recht) return;
        void onVergeben(person.id, recht).then((ok) => { if (ok) setPerson(null); });
      }}
    >
      <PersonWahl titel="Person" wert={person} onWahl={setPerson} />
      <div className="field ka-klasse">
        <span id="kl-recht-art">Recht</span>
        <Select aria-labelledby="kl-recht-art" value={recht} onChange={(v) => setRecht(v as RechtName)} placeholder="Recht wählen" options={(Object.keys(RECHT_TEXT) as RechtName[]).map((r) => ({ value: r, label: RECHT_TEXT[r] }))} />
      </div>
      <div className="ka-absenden">
        <button type="submit" className="button primary" disabled={busy || !person || !recht}>Vergeben</button>
        {fehlt && <span className="muted ka-grund">{fehlt}</span>}
      </div>
    </form>
  );
}
