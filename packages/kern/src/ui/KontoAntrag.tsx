// „Mein Konto“, Lehrkräfte: Verknüpfung eines Kindes beantragen (Plan einheitliche Anmeldung, 2.6, Paket 8b). Die Lehrkraft meldet nur als
// Freitext: „dieses Kind (eigene Klasse) hat auch Zugang in Fach X“. Es gibt keine Suche über Fachgrenzen und keine Liste fremder Personen
// (sonst ein Existenz-Orakel für Kinder anderer Fächer). Der Antrag verknüpft nichts; Plattform-Admins suchen das Gegenstück und entscheiden.
// Die Antwort des Servers ist immer dieselbe, mit und ohne Gegenstück. Texte an Lehrkräfte: sachlich, ohne Anrede.
import { useEffect, useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { apiRequest, errorMessage } from "@app/src/api";
import { kontoAdminApi } from "../konto-admin-api";
import { fachName } from "../shared/konto-types";
import { ErrorBox, Loading } from "./common";
import { Select } from "./Select";
import { ANTRAG_MAX_ZEICHEN, antragZielFaecher, fehlerSicht } from "./konto-admin-text";
import { useUngespeichert } from "./ungespeichert";
import "./konto-admin.css";

interface KlasseKurz { id: string; name: string; studentCount: number; access?: string }
interface KindKurz { id: string; name: string }

export function KontoAntrag({ eigenesFach, laufend }: { eigenesFach: string; laufend?: readonly string[] }) {
  const [klassen, setKlassen] = useState<KlasseKurz[] | null>(null);
  const [kinder, setKinder] = useState<KindKurz[] | null>(null);
  const [klasse, setKlasse] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const [ziel, setZiel] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [gesendet, setGesendet] = useState(false);
  useUngespeichert(text.trim() !== "");

  useEffect(() => {
    let weg = false;
    apiRequest<KlasseKurz[]>("GET", "/api/classes")
      // nur eigene Klassen: Der Server nimmt Anträge nur für Kinder eigener Klassen an (geteilte Klassen und fremde ergeben dort 404)
      .then((liste) => { if (!weg) setKlassen(liste.filter((k) => k.access === "owner" && k.studentCount > 0)); })
      .catch((err) => { if (!weg) setFehler(errorMessage(err)); });
    return () => { weg = true; };
  }, []);

  useEffect(() => {
    setKind(null);
    setKinder(null);
    if (!klasse) return;
    let weg = false;
    apiRequest<KindKurz[]>("GET", `/api/classes/${encodeURIComponent(klasse)}/students`)
      .then((liste) => { if (!weg) setKinder(liste); })
      .catch((err) => { if (!weg) setFehler(errorMessage(err)); });
    return () => { weg = true; };
  }, [klasse]);

  if (!klassen && !fehler) return <Loading />;
  // ohne eigene Klassen gibt es nichts zu beantragen: der Abschnitt bleibt weg
  if (klassen && klassen.length === 0) return null;

  const bereit = !!kind && !!ziel && text.length <= ANTRAG_MAX_ZEICHEN;

  async function senden(event: FormEvent) {
    event.preventDefault();
    if (!bereit || !kind || !ziel) return;
    setBusy(true);
    setFehler(null);
    try {
      await kontoAdminApi.antrag(kind, ziel, text);
      setGesendet(true);
      setKind(null);
      setText("");
    } catch (err) {
      setFehler(fehlerSicht(err).text);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ka-antrag" aria-labelledby="ka-antrag-titel">
      <h2 id="ka-antrag-titel" className="konto-titel">Verbindung für ein Kind beantragen</h2>
      <p className="muted konto-text">
        Hat ein Kind der eigenen Klasse auch Zugang in einem anderen Fach, kann das hier gemeldet werden. Die Administration sucht das Gegenstück und entscheidet.
      </p>
      {fehler && <ErrorBox message={fehler} />}
      {gesendet && <p className="notice notice-ok" role="status">Der Antrag ist eingegangen.</p>}
      <form className="form ka-antrag-form" onSubmit={(event) => void senden(event)}>
        <div className="field">
          <span id="ka-antrag-klasse">Klasse</span>
          <Select aria-labelledby="ka-antrag-klasse" value={klasse} onChange={setKlasse} placeholder="Klasse wählen" options={(klassen ?? []).map((k) => ({ value: k.id, label: k.name }))} />
        </div>
        <div className="field">
          <span id="ka-antrag-kind">Kind</span>
          <Select aria-labelledby="ka-antrag-kind" value={kind} onChange={setKind} disabled={!klasse || !kinder} placeholder={klasse && !kinder ? "Einen Moment …" : "Kind wählen"} options={(kinder ?? []).map((k) => ({ value: k.id, label: k.name }))} />
        </div>
        <div className="field">
          <span id="ka-antrag-fach">Zugang auch in</span>
          <Select aria-labelledby="ka-antrag-fach" value={ziel} onChange={setZiel} placeholder="Fach wählen" options={antragZielFaecher(eigenesFach, laufend).map((f) => ({ value: f, label: fachName(f) }))} />
        </div>
        <label className="field">
          <span>Hinweis (freiwillig)</span>
          <textarea rows={3} maxLength={ANTRAG_MAX_ZEICHEN} value={text} onChange={(event) => setText(event.target.value)} placeholder="z. B. Klasse im anderen Fach oder Name dort, falls abweichend" />
          <span className="muted small-print">Der Hinweis wird mit der Entscheidung gelöscht. Bitte keine weiteren Personen nennen.</span>
        </label>
        <button type="submit" className="button primary" disabled={busy || !bereit}><Send size={18} aria-hidden="true" /> {busy ? "Einen Moment …" : "Antrag senden"}</button>
      </form>
    </section>
  );
}
