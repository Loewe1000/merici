// „Mein Konto“, Lehrkräfte: „Ich bin Klassenlehrkraft von …“ (Plan einheitliche Anmeldung, 8.1, Paket 9). Die Lehrkraft kreuzt ihre Klassen an
// (nur IServ-Klassengruppen, in denen sie selbst Lehrkraft ist); ein Antrag gilt erst, wenn die Plattform-Admins ihn bestätigen (oder, je nach
// Einstellung, zusätzlich eine bereits bestätigte Lehrkraft derselben Klasse). Ab dem 1. August fragt der Abschnitt, ob die Klassenleitung
// weiterläuft: Ja ist ein neuer Antrag mit derselben Bestätigung. Einzelne Kinder (Kurse, Tutorium) gehen immer über die Plattform-Admins.
// Der Server entscheidet alles (kern/server/konto/klassenlehrkraft-routes.ts). Texte an Lehrkräfte: sachlich, mit „du“.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { apiRequest } from "@app/src/api";
import { klassenleitungApi } from "../klassenleitung-api";
import type { KlassenleitungMein, MeineKlasse } from "../shared/konto-klassenleitung-types";
import { ErrorBox, Loading } from "./common";
import { Select } from "./Select";
import { fehlerSicht } from "./konto-admin-text";
import { useUngespeichert } from "./ungespeichert";
import { uebersichtHref } from "./uebersicht/adressen";
import "./konto-admin.css";

// Das Ende der Gültigkeit liegt auf dem 30.9., 23:59:59 UTC: in UTC lesen, sonst steht dort der 1.10.
const datum = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "");

const datumKurz = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" }) : "");
/** Ende der Klassenleitung dieses Schuljahres: 30. September nach dem Schuljahresende (Schuljahr beginnt am 1. August) */
const gueltigBisDiesesJahr = () => { const jetzt = new Date(); return `30. September ${jetzt.getMonth() >= 7 ? jetzt.getFullYear() + 1 : jetzt.getFullYear()}`; };

/** „Klasse 7c“: auch aus „Klasse7c“ oder „7c“ (Ersatzwert aus der Gruppe); mit Leerzeichen, wie es Lehrkräfte schreiben */
const klassenName = (roh: string) => {
  const n = roh.trim();
  if (/^klasse\s*\S/i.test(n)) return "Klasse " + n.replace(/^klasse\s*/i, "");
  return "Klasse " + n;
};
const klasseText = (k: MeineKlasse) => klassenName(k.name || k.gruppenKey);
/** natürliche Reihenfolge: 5a, 6b, 7c, 10c (nicht als Text) */
const klassenReihenfolge = (a: MeineKlasse, b: MeineKlasse) => klasseText(a).localeCompare(klasseText(b), "de", { numeric: true });

interface KlasseKurz { id: string; name: string; studentCount: number; access?: string }
interface KindKurz { id: string; name: string }

/** Antrag für ein einzelnes Kind: nur Kinder aus eigenen Klassen dieses Fachs (der Server prüft es noch einmal und antwortet sonst mit 404) */
function KindAntrag({ busy, mitTitel, onSenden }: { busy: boolean; mitTitel: boolean; onSenden: (kindUserId: string, grund: string) => Promise<void> }) {
  const [klassen, setKlassen] = useState<KlasseKurz[] | null>(null);
  const [kinder, setKinder] = useState<KindKurz[] | null>(null);
  const [klasse, setKlasse] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const [grund, setGrund] = useState("");
  useUngespeichert(grund.trim() !== "");
  useEffect(() => {
    let weg = false;
    apiRequest<KlasseKurz[]>("GET", "/api/classes").then((l) => { if (!weg) setKlassen(l.filter((k) => k.access === "owner" && k.studentCount > 0)); }).catch(() => { if (!weg) setKlassen([]); });
    return () => { weg = true; };
  }, []);
  useEffect(() => {
    setKind(null);
    setKinder(null);
    if (!klasse) return;
    let weg = false;
    apiRequest<KindKurz[]>("GET", `/api/classes/${encodeURIComponent(klasse)}/students`).then((l) => { if (!weg) setKinder(l); }).catch(() => { if (!weg) setKinder([]); });
    return () => { weg = true; };
  }, [klasse]);
  // ohne eigene Klasse mit Kindern gibt es nichts zu beantragen: der Abschnitt bleibt dann weg
  if (klassen && klassen.length === 0) return null;
  return (
    <>
    {mitTitel && <h3 className="konto-titel">Einzelne Kinder (Kurs, Tutorium)</h3>}
    <p className="muted konto-text">Du unterrichtest einen Kurs oder ein Tutorium und möchtest einzelne Kinder sehen? Beantrage sie hier einzeln. Die Administration bestätigt jeden Antrag.</p>
    <form
      className="form ka-antrag-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!kind || !grund.trim()) return;
        void onSenden(kind, grund.trim()).then(() => { setKind(null); setGrund(""); });
      }}
    >
      <div className="field">
        <span id="kl-kind-klasse">Klasse</span>
        <Select aria-labelledby="kl-kind-klasse" value={klasse} onChange={setKlasse} placeholder="Klasse wählen" options={(klassen ?? []).map((k) => ({ value: k.id, label: k.name }))} />
      </div>
      <div className="field">
        <span id="kl-kind-kind">Kind</span>
        <Select aria-labelledby="kl-kind-kind" value={kind} onChange={setKind} disabled={!klasse || !kinder} placeholder={klasse && !kinder ? "Einen Moment …" : "Kind wählen"} options={(kinder ?? []).map((k) => ({ value: k.id, label: k.name }))} />
      </div>
      <label className="field">
        <span>Grund (Pflichtfeld)</span>
        <input className="input" value={grund} onChange={(e) => setGrund(e.target.value)} maxLength={200} />
        <span className="muted small-print">Der Grund gehört zum Antrag, nicht zum Kind. Bitte keine weiteren Namen nennen.</span>
      </label>
      <button type="submit" className="button small primary" disabled={busy || !kind || !grund.trim()}>Kind beantragen</button>
    </form>
    </>
  );
}

/** Aufklapper „So geht’s“: solange noch keine Klasse bestätigt ist, zu Beginn offen; danach merkt er sich, was die Person gewählt hat */
function SoGehts({ offen, children }: { offen: boolean; children: ReactNode }) {
  const [anfang] = useState(offen);
  return (
    <details className="ka-sogehts" open={anfang}>
      <summary>So geht’s: Antrag und Bestätigung</summary>
      {children}
    </details>
  );
}

export function KlassenleitungMeinKonto({ admin = false }: { admin?: boolean }) {
  const [mein, setMein] = useState<KlassenleitungMein | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [meldung, setMeldung] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Zurücktreten braucht eine Bestätigung: id der Zeile, die gerade nachfragt
  const [rueckfrage, setRueckfrage] = useState<string | null>(null);
  const laden = useCallback(async () => {
    try {
      const m = await klassenleitungApi.mein();
      setMein(m);
      setFehler(m ? null : "Die Antwort ist nicht lesbar. Bitte später erneut versuchen.");
    } catch (err) {
      const f = fehlerSicht(err);
      // Schalter aus oder Anmeldung zu alt: der Abschnitt bleibt dann still bzw. fragt nach neuer Anmeldung
      if (f.code === "uebersicht-aus" || f.code === "konto-aus") setMein(null);
      else setFehler(f.text);
    }
  }, []);
  useEffect(() => { void laden(); }, [laden]);

  async function tun(f: () => Promise<unknown>, ok: string) {
    setBusy(true);
    setFehler(null);
    setMeldung(null);
    try {
      await f();
      setMeldung(ok);
      await laden();
    } catch (err) {
      setFehler(fehlerSicht(err).text);
    } finally {
      setBusy(false);
    }
  }

  if (!mein && !fehler) return <Loading />;
  if (!mein) return fehler ? <ErrorBox message={fehler} onRetry={() => void laden()} /> : null;

  const offenZeile = (gruppenKey: string) => mein.zeilen.find((z) => z.gruppenKey === gruppenKey && z.status === "beantragt");
  const aktivZeile = (gruppenKey: string) => mein.zeilen.find((z) => z.gruppenKey === gruppenKey && z.status === "aktiv" && z.gueltig);

  return (
    <section className="ka-antrag" aria-labelledby="kl-titel">
      <h2 id="kl-titel" className="konto-titel">Klassenleitung</h2>
      <p className="konto-text">
        {admin
          ? "Als Administration siehst du alle Klassen. Die Klassenleitung brauchst du nur für eine Klasse, die du selbst als Klassenlehrkraft führst."
          : "Mit der Klassenleitung siehst du deine Klasse in allen Fächern: Matrix, Hinweise der Woche und Zusammenfassung."}
      </p>
      {fehler && <ErrorBox message={fehler} />}
      {meldung && <p className="notice notice-ok" role="status">{meldung}</p>}

      {mein.verlaengerungen.length > 0 && (
        <div className="notice notice-info" role="note">
          <p>Die Klassenleitung läuft aus und lässt sich für das neue Schuljahr verlängern. Die Verlängerung ist ein neuer Antrag, den die Administration wieder bestätigt.</p>
          <ul className="ka-liste">
            {mein.verlaengerungen.map((v) => (
              <li key={v.gruppenKey} className="ka-zeile">
                <span>{v.klasseName ? klassenName(v.klasseName) : "Klasse"}, gültig bis {datum(v.gueltigBis)}</span>
                <button type="button" className="button small primary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.beantragen(v.gruppenKey), "Der Antrag ist eingegangen.")}>Verlängerung beantragen</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {mein.klassen.length === 0 && <p className="muted">In IServ ist keine Klasse bekannt, in der du Lehrkraft bist. Die Klassen erscheinen nach der nächsten Anmeldung über IServ.</p>}
      {mein.klassen.length > 0 && (
        <ul className="list ka-liste" aria-label="Klassen, in denen du in IServ Lehrkraft bist">
          {[...mein.klassen].sort(klassenReihenfolge).map((k) => {
            const offen = offenZeile(k.gruppenKey);
            const aktiv = aktivZeile(k.gruppenKey);
            return (
              <li key={k.gruppenKey} className="row compact ka-zeile">
                <span className="row-main">
                  <span className="row-title">{klasseText(k)}</span>
                  {/* „frei“ heißt: Du unterrichtest die Klasse (in „Klassen“ steht dann „Du betreust“), die Klassenleitung ist aber nicht beantragt */}
                  {!aktiv && !offen && k.platzFrei && <span className="row-meta">Du unterrichtest hier. Die Klassenleitung ist noch nicht beantragt.</span>}
                  {!aktiv && !offen && !k.platzFrei
                    ? <span className="row-meta">Schon {mein.maxJeKlasse} Klassenlehrkräfte. Bitte bei der Administration melden.</span>
                    : (aktiv || offen) && <span className={"ka-status " + (aktiv ? "ok" : "offen")}>
                        {aktiv ? `Bestätigt bis ${datumKurz(aktiv.gueltigBis)}` : mein.bestaetigung === "zweite-lehrkraft" ? "Beantragt. Die Administration oder eine Lehrkraft der Klasse bestätigt." : "Beantragt. Die Administration bestätigt."}
                      </span>}
                  {aktiv && rueckfrage === aktiv.id && <span className="row-meta">Die Klasse verschwindet dann aus deinen Ansichten über alle Fächer. Danach brauchst du einen neuen Antrag.</span>}
                </span>
                <span className="ka-knoepfe">
                  {k.status === "frei" && k.platzFrei && <button type="button" className="button small secondary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.beantragen(k.gruppenKey), "Der Antrag ist eingegangen.")} aria-label={`Klassenleitung für ${klasseText(k)} beantragen`}>Klassenleitung beantragen</button>}
                  {offen && <button type="button" className="button small secondary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.beenden(offen.id), "Der Antrag ist zurückgenommen.")}>Zurücknehmen</button>}
                  {aktiv && rueckfrage !== aktiv.id && (
                    <>
                      <a className="button small secondary" href={uebersichtHref.klasse(k.gruppenKey)} aria-label={`${klasseText(k)} über alle Fächer ansehen`}>Klasse ansehen</a>
                      <button type="button" className="button small secondary" disabled={busy} onClick={() => setRueckfrage(aktiv.id)}>Beenden</button>
                    </>
                  )}
                  {aktiv && rueckfrage === aktiv.id && (
                    <>
                      <button type="button" className="button small secondary" disabled={busy} onClick={() => setRueckfrage(null)}>Abbrechen</button>
                      <button type="button" className="button small secondary" disabled={busy} onClick={() => { setRueckfrage(null); void tun(() => klassenleitungApi.beenden(aktiv.id), "Die Klassenleitung ist beendet."); }}>Ja, beenden</button>
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <SoGehts offen={!mein.zeilen.some((z) => z.status === "aktiv" && z.gueltig)}>
        <ol className="ka-ablauf">
          <li>Beantrage oben die Klassen, die du leitest. Es stehen die Klassen da, in denen du in IServ als Lehrkraft eingetragen bist.</li>
          <li>Die Administration{mein.bestaetigung === "zweite-lehrkraft" ? " oder eine bereits bestätigte Lehrkraft derselben Klasse" : ""} bestätigt den Antrag.</li>
          <li>Die Klassenleitung gilt bis zum {gueltigBisDiesesJahr()}. Danach beantragst du sie erneut.</li>
          {mein.klassen.some((k) => !k.platzFrei && k.status === "frei") && <li>Pro Klasse sind höchstens {mein.maxJeKlasse} Klassenlehrkräfte möglich.</li>}
        </ol>
      </SoGehts>

      {mein.zuBestaetigen.length > 0 && (
        <>
          <h3 className="konto-titel">Anträge in den eigenen Klassen</h3>
          <ul className="list ka-liste">
            {mein.zuBestaetigen.map((z) => (
              <li key={z.id} className="row compact ka-zeile">
                <span className="row-main"><span className="row-title">{z.antragstellerName || "Eine Lehrkraft"} beantragt die Klassenleitung von {klassenName(z.klasseName)}</span></span>
                <button type="button" className="button small primary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.zweiteBestaetigt(z.id), "Bestätigt.")}>Bestätigen</button>
              </li>
            ))}
          </ul>
        </>
      )}

      {mein.einzelkinder.length > 0 && <h3 className="konto-titel">Einzelne Kinder (Kurs, Tutorium)</h3>}
      {mein.einzelkinder.length > 0 && (
        <ul className="list ka-liste">
          {mein.einzelkinder.map((e) => (
            <li key={e.id} className="row compact ka-zeile">
              <span className="row-main">
                <span className="row-title">{e.kindName || "Ein Kind"}</span>
                <span className="row-meta">{e.status === "aktiv" ? `Bestätigt, gültig bis ${datum(e.gueltigBis)}` : "Beantragt, wartet auf die Bestätigung"}{e.begruendung ? ` · ${e.begruendung}` : ""}</span>
              </span>
              <button type="button" className="button small secondary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.kindBeenden(e.id), e.status === "aktiv" ? "Das Recht ist beendet." : "Der Antrag ist zurückgenommen.")}>{e.status === "aktiv" ? "Beenden" : "Zurücknehmen"}</button>
            </li>
          ))}
        </ul>
      )}
      {!admin && <KindAntrag busy={busy} mitTitel={mein.einzelkinder.length === 0} onSenden={(id, grund) => tun(() => klassenleitungApi.kindBeantragen(id, grund), "Der Antrag ist eingegangen.")} />}
    </section>
  );
}
