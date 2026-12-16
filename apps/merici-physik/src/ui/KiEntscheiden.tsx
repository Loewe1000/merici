// Gemeinsame Bausteine für „KI-Antworten“ und „Sätze der Kinder“ der Lehrkraft: Richtig/Falsch mit Begründung und Vorschau,
// dazu die Meldung „Rückgängig“ über der Liste (nicht fixiert, verdeckt keine Karten). Texte der Kinder erscheinen nur als Text (React maskiert).
import { useEffect, useState } from "react";
import { Check, Undo2, X } from "lucide-react";
import { errorMessage } from "../api";
import { useUngespeichert } from "@schule/kern/src/ui/ungespeichert";
import type { KiSatzLernstand } from "../shared/api-types";
import "./ki-freitext.css";

/** Meldung nach einer Entscheidung; `rueckgaengig` nimmt sie zurück und liefert den Text für die Bestätigung */
export interface UndoInfo { id: number; text: string; /** fehlt = nur Hinweis ohne Knopf */ rueckgaengig?: () => Promise<string>; /** frühere Entscheidungen, deren Meldung schon ersetzt ist */ davor?: number }

const OUTCOME: Record<string, string> = { first: "gelöst", second: "gelöst (2. Versuch)", failed: "nicht gelöst" };
/** Kurzer Satz, ob sich der Lernstand des Kindes geändert hat (Antwort des Servers nach Korrektur oder Rückgängig) */
export function lernstandText(l: KiSatzLernstand | undefined): string {
  if (!l) return "";
  if (l.angepasst) return ` Lernstand angepasst${l.vorher && l.nachher ? `: ${OUTCOME[l.vorher] ?? l.vorher} → ${OUTCOME[l.nachher] ?? l.nachher}` : ""}.`;
  return ` Der Lernstand des Kindes bleibt, nur das Urteil wurde geändert${l.grund ? ` (${l.grund})` : ""}.`;
}

/** Hinweis über der Liste (im Fluss, nicht fixiert), etwa 10 Sekunden lang, mit „Rückgängig“ */
export function UndoLeiste({ info, onClose }: { info: UndoInfo; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [danach, setDanach] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    setBusy(false);
    setDanach(null);
  }, [info.id]);
  useEffect(() => {
    if (busy) return;
    const t = setTimeout(onClose, danach ? 6000 : 10000);
    return () => clearTimeout(t);
  }, [info.id, busy, danach, onClose]);
  async function zurueck() {
    setBusy(true);
    try { setDanach({ ok: true, text: info.rueckgaengig ? await info.rueckgaengig() : "" }); } catch (err) { setDanach({ ok: false, text: errorMessage(err) }); } finally { setBusy(false); }
  }
  return (
    <div className={"ki-undo" + (danach && !danach.ok ? " fehler" : "")} role={danach && !danach.ok ? "alert" : "status"}>
      <span className="ki-undo-text">{danach ? danach.text : info.text}{!danach && info.davor ? <span className="ki-undo-davor"> Davor {info.davor === 1 ? "noch eine Entscheidung" : `noch ${info.davor} Entscheidungen`}, jeweils mit „Rückgängig“ auf der Karte.</span> : null}</span>
      {!danach && info.rueckgaengig && <button type="button" className="button secondary small" disabled={busy} onClick={() => void zurueck()}><Undo2 size={18} aria-hidden="true" /> Rückgängig</button>}
      <button type="button" className="button ghost small icon-only" aria-label="Meldung schließen" onClick={onClose}><X size={18} aria-hidden="true" /></button>
    </div>
  );
}

/** Beschriftung der Entscheidung, die schon getroffen ist (Karte im Segment „Entschieden“ bzw. Satz mit Stand) */
export interface Aktuell { text: string; v: "richtig" | "falsch" }

/** Ja/Nein mit Begründung und Vorschau dessen, was die Kinder sehen.
 *  `ki`: Meinung der KI (diese Taste ist hervorgehoben, die andere neutral); `aktuell`: schon entschieden (dann „Ändern:“ und, mit `onZurueck`, „Rückgängig“) */
export function Entscheiden({ richtigAus, falschAus, anfang, gruende, vorschau, onSend, falschPrompt, ki, aktuell, onZurueck, reichweite }: {
  richtigAus: boolean; falschAus: boolean; anfang: string; gruende: readonly string[]; vorschau: (grund: string) => string; onSend: (v: "richtig" | "falsch", text: string) => Promise<void>; falschPrompt: string;
  ki?: "richtig" | "falsch" | null; aktuell?: Aktuell | null; onZurueck?: () => Promise<void>;
  /** kurzer Satz, wen die Entscheidung betrifft und was „Rückgängig“ bewirkt */
  reichweite?: string;
}) {
  const [warum, setWarum] = useState(false);
  const [text, setText] = useState(anfang);
  useUngespeichert(warum && text.trim() !== "" && text !== anfang && !gruende.includes(text));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function senden(v: "richtig" | "falsch") {
    setBusy(true);
    setError(null);
    try {
      await onSend(v, v === "falsch" ? text.trim() : "");
      setWarum(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  async function zurueck() {
    if (!onZurueck) return;
    setBusy(true);
    setError(null);
    try { await onZurueck(); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }
  const grossAnfang = /^\p{Lu}/u.test(text.trim());
  const richtigStil = ki === "richtig" ? "primary" : "secondary";
  const falschStil = ki === "falsch" ? "primary" : "secondary";
  return (
    <>
      {aktuell && <p className="ki-aktuell"><strong>{aktuell.text}</strong></p>}
      {warum && (
        <div className="ki-warum">
          <label className="field">
            <span className="small-print">{falschPrompt}</span>
            <input value={text} maxLength={300} onChange={(event) => setText(event.target.value)} placeholder="Eigener Grund, oder unten einen auswählen" />
          </label>
          <div className="ki-chips" role="group" aria-label="Vorschläge für den Grund">
            {gruende.map((g) => (
              <button key={g} type="button" className={"ki-chip" + (text === g ? " on" : "")} aria-pressed={text === g} onClick={() => setText(text === g ? "" : g)}>{g}</button>
            ))}
          </div>
          {grossAnfang && <p className="small-print ki-hinweis">Der Grund steht nach „weil“. Schreibe ihn als Nebensatz mit kleinem Anfangsbuchstaben, zum Beispiel „der Ort der Energie fehlt“.</p>}
          <p className="small-print ki-vorschau"><strong>Das Kind sieht:</strong> {vorschau(text.trim())}</p>
        </div>
      )}
      {error && <p className="report-problem" role="alert">{error}</p>}
      {reichweite && <p className="small-print muted ki-reichweite">{reichweite}</p>}
      <div className="report-actions">
        {aktuell && <span className="ki-aendern small-print"><strong>Ändern:</strong> das Kind bekommt dann eine neue Mitteilung.</span>}
        <button type="button" className={"button small " + richtigStil + (ki === "richtig" ? " ki-meinung" : "")} disabled={busy || richtigAus} onClick={() => void senden("richtig")}><Check size={18} aria-hidden="true" /> Ja, richtig</button>
        {warum
          ? <button type="button" className={"button small " + (text.trim() ? "danger" : "secondary")} disabled={busy} onClick={() => void senden("falsch")}><X size={18} aria-hidden="true" /> {text.trim() ? "Falsch mit Grund senden" : "Falsch senden"}</button>
          : <button type="button" className={"button small " + falschStil + (ki === "falsch" ? " ki-meinung" : "")} disabled={busy || falschAus} onClick={() => setWarum(true)}><X size={18} aria-hidden="true" /> {aktuell?.v === "falsch" ? "Anderer Grund" : "Nein, falsch"}</button>}
        {warum && <button type="button" className="button ghost small" disabled={busy} onClick={() => setWarum(false)}>Abbrechen</button>}
        {onZurueck && <button type="button" className="button ghost small" disabled={busy} onClick={() => void zurueck()}><Undo2 size={18} aria-hidden="true" /> Rückgängig</button>}
      </div>
    </>
  );
}

