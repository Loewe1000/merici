// Verwaltung, Reiter „Konten“, Plattform-Admins: Klassenleitungen (Plan einheitliche Anmeldung, 8.1, Paket 9). Offene Anträge der Lehrkräfte
// (mit Klassenname, Schlüsselart und Belegzahlen je Fach), direkt eintragen (auch aus einer Liste „Klasse, Lehrkraft“, die nur Vorschläge macht),
// aktive Zuordnungen mit Widerruf, Einzelkind-Rechte und die Rechte „ansicht-admin“ und „schulzahlen“ samt Einmal-Übernahme der Fach-Admins.
// Der Server entscheidet alles (kern/server/konto/klassenlehrkraft-routes.ts). Texte an Lehrkräfte und Admins: sachlich, ohne Anrede.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { klassenleitungApi, type RechtName } from "../klassenleitung-api";
import { fachName } from "../shared/konto-types";
import type { KlassenleitungAdmin, ListenErgebnis, OffenerAntragZeile } from "../shared/konto-klassenleitung-types";
import { ErrorBox, Loading } from "./common";
import { Select } from "./Select";
import { FRISCH_HINWEIS, fehlerSicht } from "./konto-admin-text";
import "./konto-admin.css";

const datum = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "numeric", year: "numeric" }) : "");

const Bereich = ({ id, titel, zahl, children }: { id: string; titel: string; zahl?: number; children: ReactNode }) => (
  <section className="section ka-bereich" aria-labelledby={id}>
    <h2 id={id} className="section-title">{titel}{zahl !== undefined && <span className="ka-zahl">{zahl}</span>}</h2>
    {children}
  </section>
);

const RECHT_TEXT: Record<RechtName, string> = { "ansicht-admin": "Ansicht aller Klassen und Kinder", schulzahlen: "Schulweite Zahlen" };

function antragTitel(a: OffenerAntragZeile): string {
  if (a.art === "einzelkind") return `Einzelkind: ${a.kindName || "ohne Namen"}, beantragt von ${a.antragstellerName || "einer Lehrkraft"}`;
  return `${a.verlaengerung ? "Verlängerung: " : ""}${a.antragstellerName || "Eine Lehrkraft"} für ${a.klasseName || "eine Klasse"}${a.schluesselArt ? ` (Schlüssel: ${a.schluesselArt})` : ""}`;
}

export function AdminKlassenleitung() {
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
  }, []);
  useEffect(() => { void laden(); }, [laden]);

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

  const [person, setPerson] = useState<string | null>(null);
  const [klasse, setKlasse] = useState<string | null>(null);
  const [listeText, setListeText] = useState("");
  const [liste, setListe] = useState<ListenErgebnis | null>(null);

  if (aus) return null;
  if (!daten && !fehler) return <Loading />;
  if (!daten) return <ErrorBox message={fehler ?? ""} onRetry={() => void laden()} />;

  const rechtMeldung = (e: { wartet: boolean }) => (e.wartet ? "Wartet auf die Bestätigung einer zweiten Plattform-Admin-Person unter „Zweite Bestätigung“." : "Das Recht ist vergeben.");
  const verknuepfbar = daten.klassen.filter((k) => k.verknuepfbar);

  return (
    <>
      <Bereich id="kl-antraege" titel="Klassenleitung: Anträge" zahl={daten.antraege.length}>
        <p className="muted">
          Anträge der Lehrkräfte für eine Klasse oder ein einzelnes Kind. Die Belegzahlen zeigen je Fach, wie viele Kinder und Lehrkräfte über IServ in der Klasse stehen.
          Namen stehen nur bis zur Entscheidung im Antrag. Je Klasse höchstens {daten.maxJeKlasse} Klassenlehrkräfte.
          {daten.bestaetigung === "zweite-lehrkraft" ? " Zusätzlich darf eine bereits bestätigte Lehrkraft derselben Klasse einen Antrag bestätigen (nie eine Verlängerung, nie ein Einzelkind)." : ""}
        </p>
        {daten.antraege.length === 0 ? <p className="muted">Keine offenen Anträge.</p> : (
          <ul className="list ka-liste">
            {daten.antraege.map((a) => (
              <li key={a.id} className="row compact ka-zeile">
                <span className="row-main">
                  <span className="row-title">{antragTitel(a)}</span>
                  <span className="row-meta">
                    {a.art === "klasse"
                      ? (a.belege.length ? a.belege.map((b) => `${fachName(b.fach)}: ${b.kinder} Kinder, ${b.lehrkraefte} Lehrkräfte`).join(" · ") : "keine Belege über IServ")
                      : a.begruendung ?? ""}
                    {a.art === "klasse" && a.platzFrei === 0 ? " · Klasse voll" : ""}
                  </span>
                </span>
                <span className="ka-knoepfe">
                  <button type="button" className="button small primary" disabled={busy || (a.art === "klasse" && a.platzFrei === 0)} onClick={() => void tun(() => (a.art === "klasse" ? klassenleitungApi.antragBestaetigen(a.id) : klassenleitungApi.kindBestaetigen(a.id)), "Bestätigt.")}>Bestätigen</button>
                  <button type="button" className="button small secondary" disabled={busy} onClick={() => void tun(() => (a.art === "klasse" ? klassenleitungApi.antragAblehnen(a.id) : klassenleitungApi.kindAblehnen(a.id)), "Abgelehnt.")}>Ablehnen</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Bereich>

      <Bereich id="kl-aktiv" titel="Klassenleitung: aktive Zuordnungen" zahl={daten.aktive.length + daten.kinder.length}>
        {daten.aktive.length + daten.kinder.length === 0 ? <p className="muted">Noch keine Zuordnung.</p> : (
          <ul className="list ka-liste">
            {daten.aktive.map((z) => (
              <li key={z.id} className="row compact ka-zeile">
                <span className="row-main">
                  <span className="row-title">{z.name || "Lehrkraft"} für {z.klasseName || "eine Klasse"}</span>
                  <span className="row-meta">Schuljahr {z.schuljahr}, gültig bis {datum(z.gueltigBis)}, Quelle: {z.quelle}</span>
                </span>
                <button type="button" className="button small secondary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.eintragWiderrufen(z.id), "Widerrufen. Das Recht endet sofort.")}>Widerrufen</button>
              </li>
            ))}
            {daten.kinder.map((z) => (
              <li key={z.id} className="row compact ka-zeile">
                <span className="row-main">
                  <span className="row-title">{z.lehrkraft || "Lehrkraft"} für das Kind {z.kind || "ohne Namen"}</span>
                  <span className="row-meta">Einzelkind, gültig bis {datum(z.gueltigBis)}</span>
                </span>
                <button type="button" className="button small secondary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.kindWiderrufen(z.id), "Widerrufen. Das Recht endet sofort.")}>Widerrufen</button>
              </li>
            ))}
          </ul>
        )}

        <h3 className="konto-titel">Direkt eintragen</h3>
        <p className="muted small-print">Trägt eine Lehrkraft ohne Antrag ein. Es gelten dieselben Grenzen (nur Klassengruppen mit IServ-Schlüssel, höchstens {daten.maxJeKlasse} je Klasse).</p>
        <form
          className="form ka-antrag-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!person || !klasse) return;
            void tun(() => klassenleitungApi.eintragen(person, klasse), "Eingetragen.").then((ok) => { if (ok) { setPerson(null); setKlasse(null); } });
          }}
        >
          <div className="field">
            <span id="kl-ein-person">Lehrkraft (Person-ID)</span>
            <input className="input" aria-labelledby="kl-ein-person" value={person ?? ""} onChange={(e) => setPerson(e.target.value.trim() || null)} maxLength={80} placeholder="Person-ID oder fach:Kennung" />
          </div>
          <div className="field">
            <span id="kl-ein-klasse">Klasse</span>
            <Select aria-labelledby="kl-ein-klasse" value={klasse} onChange={setKlasse} placeholder="Klasse wählen" options={verknuepfbar.map((k) => ({ value: k.gruppenKey, label: `${k.name} (${k.schluesselArt}, ${k.aktive} aktiv)` }))} />
          </div>
          <button type="submit" className="button small primary" disabled={busy || !person || !klasse}>Eintragen</button>
        </form>

        <h3 className="konto-titel">Liste einlesen</h3>
        <p className="muted small-print">Je Zeile „Klasse; Lehrkraft“. Die Liste speichert nichts: Sie macht Vorschläge, die einzeln eingetragen werden.</p>
        <textarea className="input" rows={5} maxLength={100_000} value={listeText} onChange={(e) => setListeText(e.target.value)} aria-label="Liste mit Klasse und Lehrkraft" />
        <p>
          <button type="button" className="button small secondary" disabled={busy || !listeText.trim()} onClick={() => void tun(async () => { setListe(await klassenleitungApi.liste(listeText)); }, "Die Liste ist gelesen.")}>Vorschläge erzeugen</button>
        </p>
        {liste && (
          <>
            {liste.abgeschnitten && <p className="notice notice-info" role="note">Gelesen wurden die ersten {liste.zeilen.length} von {liste.gesamt} Zeilen.</p>}
            <ul className="list ka-liste">
              {liste.zeilen.map((z, i) => (
                <li key={i} className="row compact ka-zeile">
                  <span className="row-main">
                    <span className="row-title">{z.klasseText} · {z.lehrkraftText}</span>
                    <span className="row-meta">{z.eindeutig ? `${z.klasse?.name}, ${z.lehrkraft?.name}` : z.hinweis}</span>
                  </span>
                  {z.eindeutig && z.klasse && z.lehrkraft && (
                    <button type="button" className="button small primary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.eintragen(z.lehrkraft!.personId, z.klasse!.gruppenKey, "liste"), "Eingetragen.")}>Eintragen</button>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </Bereich>

      <Bereich id="kl-rechte" titel="Rechte für Ansichten" zahl={daten.rechte.length}>
        <p className="muted">
          „Ansicht aller Klassen und Kinder“ sieht über alle Fächer, wie ein Plattform-Admin, aber ohne Verwaltungsrechte.
          {daten.zweitbestaetigung ? " Das Vergeben wartet auf eine zweite Plattform-Admin-Person." : " Es ist nur eine Plattform-Admin-Person eingetragen, die zweite Bestätigung entfällt und wird im Audit vermerkt."}
          {" "}„Schulweite Zahlen“ zeigt nur Zahlen. Ein Widerruf wirkt sofort.
        </p>
        {daten.rechte.length > 0 && (
          <ul className="list ka-liste">
            {daten.rechte.map((r) => (
              <li key={`${r.personId}-${r.recht}`} className="row compact ka-zeile">
                <span className="row-main">
                  <span className="row-title">{r.name || `Person ${r.personId.slice(0, 8)}`}</span>
                  <span className="row-meta">{RECHT_TEXT[r.recht]}, seit {datum(r.vergebenAm)}</span>
                </span>
                <button type="button" className="button small secondary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.rechtWiderrufen(r.personId, r.recht), "Widerrufen.")}>Widerrufen</button>
              </li>
            ))}
          </ul>
        )}
        <RechtVergeben busy={busy} onVergeben={(p, r) => tun(() => klassenleitungApi.rechtVergeben(p, r), rechtMeldung)} />
        {daten.uebernahme.length > 0 && (
          <>
            <h3 className="konto-titel">Übernahme der Fach-Admins</h3>
            <p className="muted small-print">Einmalig: die heutigen Admins dieses Fachs, die noch kein Recht haben (andere Fächer melden ihre eigenen). Es gelten dieselben Regeln wie beim Vergeben.</p>
            <ul className="list ka-liste">
              {daten.uebernahme.map((u) => <li key={u.personId} className="row compact ka-zeile"><span className="row-main"><span className="row-title">{u.name || `Person ${u.personId.slice(0, 8)}`}</span></span></li>)}
            </ul>
            <button
              type="button" className="button small secondary" disabled={busy}
              onClick={() => void tun(() => klassenleitungApi.uebernahme(daten.uebernahme.map((u) => u.personId)), (e) => (e.angefragt ? `${e.angefragt} Anfrage(n) warten auf die zweite Bestätigung.` : `${e.vergeben} Recht(e) vergeben.`))}
            >Alle übernehmen</button>
          </>
        )}
      </Bereich>

      {fehler && <div className="ka-rueck"><ErrorBox message={fehler} /></div>}
      {meldung && <div className="ka-rueck"><p className="notice notice-ok" role="status">{meldung}</p></div>}
    </>
  );
}

function RechtVergeben({ busy, onVergeben }: { busy: boolean; onVergeben: (person: string, recht: RechtName) => Promise<boolean> }) {
  const [person, setPerson] = useState("");
  const [recht, setRecht] = useState<RechtName | null>(null);
  return (
    <form
      className="form ka-antrag-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!person.trim() || !recht) return;
        void onVergeben(person.trim(), recht).then((ok) => { if (ok) setPerson(""); });
      }}
    >
      <div className="field">
        <span id="kl-recht-person">Person (Person-ID oder fach:Kennung)</span>
        <input className="input" aria-labelledby="kl-recht-person" value={person} onChange={(e) => setPerson(e.target.value)} maxLength={80} />
      </div>
      <div className="field">
        <span id="kl-recht-art">Recht</span>
        <Select aria-labelledby="kl-recht-art" value={recht} onChange={(v) => setRecht(v as RechtName)} placeholder="Recht wählen" options={(Object.keys(RECHT_TEXT) as RechtName[]).map((r) => ({ value: r, label: RECHT_TEXT[r] }))} />
      </div>
      <button type="submit" className="button small primary" disabled={busy || !person.trim() || !recht}>Vergeben</button>
    </form>
  );
}
