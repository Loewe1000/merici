// „Mein Konto“, Lehrkräfte: „Ich bin Klassenlehrkraft von …“ (Plan einheitliche Anmeldung, 8.1, Paket 9). Die Lehrkraft kreuzt ihre Klassen an
// (nur IServ-Klassengruppen, in denen sie selbst Lehrkraft ist); ein Antrag gilt erst, wenn die Plattform-Admins ihn bestätigen (oder, je nach
// Einstellung, zusätzlich eine bereits bestätigte Lehrkraft derselben Klasse). Ab dem 1. August fragt der Abschnitt, ob die Klassenleitung
// weiterläuft: Ja ist ein neuer Antrag mit derselben Bestätigung. Einzelne Kinder (Kurse, Tutorium) gehen immer über die Plattform-Admins.
// Der Server entscheidet alles (kern/server/konto/klassenlehrkraft-routes.ts). Texte an Lehrkräfte: sachlich, ohne Anrede.
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@app/src/api";
import { klassenleitungApi } from "../klassenleitung-api";
import type { KlassenleitungMein, MeineKlasse } from "../shared/konto-klassenleitung-types";
import { ErrorBox, Loading } from "./common";
import { Select } from "./Select";
import { fehlerSicht } from "./konto-admin-text";
import "./konto-admin.css";

const datum = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "numeric", year: "numeric" }) : "");

const klasseText = (k: MeineKlasse) => (k.name || k.gruppenKey);

interface KlasseKurz { id: string; name: string; studentCount: number; access?: string }
interface KindKurz { id: string; name: string }

/** Antrag für ein einzelnes Kind: nur Kinder aus eigenen Klassen dieses Fachs (der Server prüft es noch einmal und antwortet sonst mit 404) */
function KindAntrag({ busy, onSenden }: { busy: boolean; onSenden: (kindUserId: string, grund: string) => Promise<void> }) {
  const [klassen, setKlassen] = useState<KlasseKurz[] | null>(null);
  const [kinder, setKinder] = useState<KindKurz[] | null>(null);
  const [klasse, setKlasse] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const [grund, setGrund] = useState("");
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
  if (klassen && klassen.length === 0) return null;
  return (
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
        <span>Grund (Pflicht)</span>
        <input className="input" value={grund} onChange={(e) => setGrund(e.target.value)} maxLength={200} />
        <span className="muted small-print">Der Grund gehört zum Antrag, nicht zum Kind. Bitte keine weiteren Namen nennen.</span>
      </label>
      <button type="submit" className="button small primary" disabled={busy || !kind || !grund.trim()}>Antrag für ein Kind</button>
    </form>
  );
}

export function KlassenleitungMeinKonto() {
  const [mein, setMein] = useState<KlassenleitungMein | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [meldung, setMeldung] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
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
      <p className="muted small-print">
        Klassenlehrkräfte sehen die Klasse über alle Fächer. Angekreuzt wird jede Klasse, in der die Person in IServ Lehrkraft der Klassengruppe ist.
        Ein Antrag gilt erst nach der Bestätigung durch die Plattform-Admins{mein.bestaetigung === "zweite-lehrkraft" ? " oder durch eine bereits bestätigte Lehrkraft derselben Klasse" : ""}.
        Je Klasse sind höchstens {mein.maxJeKlasse} Klassenlehrkräfte möglich. Die Zuordnung gilt bis zum 30. September des folgenden Schuljahres.
      </p>
      {fehler && <ErrorBox message={fehler} />}
      {meldung && <p className="notice notice-ok" role="status">{meldung}</p>}

      {mein.verlaengerungen.length > 0 && (
        <div className="notice notice-info" role="note">
          <p>Die Klassenleitung läuft aus und lässt sich für das neue Schuljahr verlängern. Die Verlängerung ist ein neuer Antrag mit derselben Bestätigung.</p>
          <ul className="ka-liste">
            {mein.verlaengerungen.map((v) => (
              <li key={v.gruppenKey} className="ka-zeile">
                <span>{v.klasseName ?? "Klasse"}, gültig bis {datum(v.gueltigBis)}</span>
                <button type="button" className="button small primary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.beantragen(v.gruppenKey), "Der Antrag ist eingegangen.")}>Verlängerung beantragen</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {mein.klassen.length === 0 && <p className="muted">In IServ ist keine Klassengruppe mit dieser Person als Lehrkraft bekannt. Die Klassen erscheinen nach der nächsten Anmeldung über IServ.</p>}
      {mein.klassen.length > 0 && (
        <ul className="list ka-liste">
          {mein.klassen.map((k) => {
            const offen = offenZeile(k.gruppenKey);
            const aktiv = aktivZeile(k.gruppenKey);
            return (
              <li key={k.gruppenKey} className="row compact ka-zeile">
                <span className="row-main">
                  <span className="row-title">Ich bin Klassenlehrkraft von {klasseText(k)}</span>
                  <span className="row-meta">
                    {aktiv ? `bestätigt, gültig bis ${datum(aktiv.gueltigBis)}` : offen ? "beantragt, wartet auf die Bestätigung" : !k.platzFrei ? "Für diese Klasse gibt es schon drei Klassenlehrkräfte. Bitte bei den Administratoren melden." : "nicht beantragt"}
                  </span>
                </span>
                <span className="ka-knoepfe">
                  {k.status === "frei" && k.platzFrei && <button type="button" className="button small primary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.beantragen(k.gruppenKey), "Der Antrag ist eingegangen.")}>Beantragen</button>}
                  {offen && <button type="button" className="button small secondary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.beenden(offen.id), "Der Antrag ist zurückgenommen.")}>Zurücknehmen</button>}
                  {aktiv && <button type="button" className="button small secondary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.beenden(aktiv.id), "Die Klassenleitung ist beendet.")}>Zurücktreten</button>}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {mein.zuBestaetigen.length > 0 && (
        <>
          <h3 className="konto-titel">Anträge in den eigenen Klassen</h3>
          <ul className="list ka-liste">
            {mein.zuBestaetigen.map((z) => (
              <li key={z.id} className="row compact ka-zeile">
                <span className="row-main"><span className="row-title">{z.antragstellerName || "Eine Lehrkraft"} beantragt die Klassenleitung von {z.klasseName}</span></span>
                <button type="button" className="button small primary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.zweiteBestaetigt(z.id), "Bestätigt.")}>Bestätigen</button>
              </li>
            ))}
          </ul>
        </>
      )}

      <h3 className="konto-titel">Einzelne Kinder</h3>
      <p className="muted small-print">
        Für ein einzelnes Kind (Kurs, Tutorium) gibt es ein eigenes Recht. Es braucht immer die Bestätigung der Plattform-Admins.
      </p>
      {mein.einzelkinder.length > 0 && (
        <ul className="list ka-liste">
          {mein.einzelkinder.map((e) => (
            <li key={e.id} className="row compact ka-zeile">
              <span className="row-main">
                <span className="row-title">{e.kindName || "Ein Kind"}</span>
                <span className="row-meta">{e.status === "aktiv" ? `bestätigt, gültig bis ${datum(e.gueltigBis)}` : "beantragt, wartet auf die Bestätigung"}{e.begruendung ? ` · ${e.begruendung}` : ""}</span>
              </span>
              <button type="button" className="button small secondary" disabled={busy} onClick={() => void tun(() => klassenleitungApi.kindBeenden(e.id), e.status === "aktiv" ? "Das Recht ist beendet." : "Der Antrag ist zurückgenommen.")}>{e.status === "aktiv" ? "Beenden" : "Zurücknehmen"}</button>
            </li>
          ))}
        </ul>
      )}
      <KindAntrag busy={busy} onSenden={(id, grund) => tun(() => klassenleitungApi.kindBeantragen(id, grund), "Der Antrag ist eingegangen.")} />
    </section>
  );
}
