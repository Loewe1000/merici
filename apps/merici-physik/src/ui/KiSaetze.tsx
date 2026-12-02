// Lehrkraft → Rückmeldungen → „KI-Antworten“ → „Sätze“: die Sätze bei „Sag es in einem Satz“ und „Wo ist die Energie geblieben?“,
// ohne Namen. Je Satz: der Satz, was die KI las, das Urteil, die Rückmeldung an das Kind und der Stand. Die Lehrkraft bestätigt oder korrigiert
// das Urteil. Texte erscheinen nur als Text (React maskiert).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, MessageSquareText } from "lucide-react";
import type { KiSatzEintrag, KiSaetzeListe, KiSatzZurueck } from "../shared/api-types";
import { api, errorMessage } from "../api";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { Empty } from "@schule/kern/src/ui/layout";
import { ENERGIEN } from "../content/physik/energie";
import type { EnergyForm } from "../content/types";
import { Entscheiden, lernstandText, type UndoInfo } from "./KiEntscheiden";
import "./ki-freitext.css";

const URTEIL: Record<string, string> = { richtig: "richtig", falsch: "falsch", unklar: "nicht lesbar, zählt nicht" };
const ART: Record<string, string> = { wandler: "Sag es in einem Satz", erhaltung: "Wo ist die Energie geblieben?" };
const zeit = (iso: string) => new Date(iso).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const GRUENDE = ["die Energiearten nicht stimmen", "die Richtung vertauscht ist", "der Ort der Energie fehlt", "er nicht zur Aufgabe passt"] as const;
type Filter = "alle" | "falsch" | "unklar" | "richtig";
const FILTER: { id: Filter; label: string }[] = [{ id: "alle", label: "Alle" }, { id: "falsch", label: "Falsch" }, { id: "unklar", label: "Nicht lesbar" }, { id: "richtig", label: "Richtig" }];

/** Mitteilung an das Kind, wie der Server sie schreibt (satzMitteilung in server/ki/satz-daten.ts) */
function vorschau(e: KiSatzEintrag, grund: string): string {
  const satz = e.text.length > 60 ? `${e.text.slice(0, 60)} …` : e.text;
  const g = grund.replace(/[.!\s]+$/, "");
  return `„Dein Satz ‚${satz}‘ bei ‚${e.aufgabe}‘ wurde nachgeprüft: Er passt nicht${g ? `, weil ${g}` : ""}.“`;
}

const ENERGIE_NAME = (f: string) => (f in ENERGIEN ? ENERGIEN[f as EnergyForm].name : f);
const liste = (t: string, leer: string) => {
  const w = t.trim();
  return !w || w === "keine" ? leer : w.split(/,\s*/).map(ENERGIE_NAME).join(", ");
};

/** Merkmale, wie der Server sie als Text ablegt (merkmaleText in server/ki/satz.ts), als kurze Sätze; Unbekanntes bleibt unverändert */
export function merkmaleLesbar(m: string | null): string[] {
  if (!m) return [];
  return m.split(";").map((t) => t.trim()).filter(Boolean).map((t) => {
    const i = t.indexOf(":");
    if (i < 0) return t === "Richtung vertauscht" ? "Eingang und Ausgang sind vertauscht." : `${t}.`;
    const k = t.slice(0, i).trim();
    const w = t.slice(i + 1).trim();
    switch (k) {
      case "aufgenommen": return `Nimmt auf: ${liste(w, "nichts genannt")}.`;
      case "abgegeben": return `Gibt ab: ${liste(w, "nichts genannt")}.`;
      case "an die Umgebung": return `An die Umgebung: ${liste(w, "nichts genannt")}.`;
      case "Energiearten": return `Energieart: ${liste(w, "keine genannt")}.`;
      case "Ort Umgebung": return `Umgebung als Ort genannt: ${w}.`;
      case "genaue Orte": return `Genaue Orte: ${w === "keine" ? "keine genannt" : w}.`;
      case "verschwunden": return `Sagt, die Energie sei verschwunden: ${w}.`;
      case "Wortwahl": return `Auffällige Wörter: ${w}.`;
      default: return `${t}.`;
    }
  });
}

/** Was das Kind zuletzt gesehen hat (nach einer Korrektur die Mitteilung der Lehrkraft, wie satzMitteilung in server/ki/satz-daten.ts sie schreibt) */
function mitteilung(e: KiSatzEintrag): { text: string | null; ki: string | null } {
  // Text vom Server (fertig, so sieht ihn das Kind); Nachbau nur bei alten Zeilen ohne das Feld
  if (e.mitteilung) return { text: e.mitteilung, ki: e.rueckmeldung && e.rueckmeldung !== e.mitteilung ? e.rueckmeldung : null };
  const neu = e.stand !== null && (e.stand === "korrigiert" || !!e.lehrkraftText) && (e.v === "richtig" || e.v === "falsch");
  if (!neu) return { text: e.rueckmeldung, ki: null };
  const satz = e.text.length > 60 ? `${e.text.slice(0, 60)} …` : e.text;
  const kopf = `Dein Satz ‚${satz}‘ bei ‚${e.aufgabe}‘ wurde nachgeprüft:`;
  const g = (e.lehrkraftText ?? "").trim().replace(/[.!\s]+$/, "");
  const text = e.v === "richtig" ? `${kopf} richtig.` : g ? `${kopf} Er passt nicht, weil ${g}.` : `${kopf} Er passt nicht.`;
  return { text: `„${text}“`, ki: e.rueckmeldung };
}

export function KiSaetze({ onChanged, onUndo }: { onChanged?: () => void; onUndo: (info: UndoInfo | null) => void }) {
  const [data, setData] = useState<KiSaetzeListe | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("alle");
  const [nurUngeprueft, setNurUngeprueft] = useState(false);
  const load = useCallback(async () => {
    setError(null);
    try { setData(await api.kiSaetze()); } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const zahl = useMemo(() => {
    const z: Record<Filter, number> = { alle: 0, falsch: 0, unklar: 0, richtig: 0 };
    for (const e of data?.eintraege ?? []) { z.alle += 1; z[e.v] += 1; }
    return z;
  }, [data]);
  const liste = (data?.eintraege ?? []).filter((e) => (filter === "alle" || e.v === filter) && (!nurUngeprueft || e.stand === null));

  async function entscheiden(e: KiSatzEintrag, v: "richtig" | "falsch", text: string) {
    const vorher: KiSatzZurueck = { v: e.v, vKi: e.vKi, stand: e.stand, lehrkraftText: e.lehrkraftText };
    const r = await api.kiSatzEntscheiden(e.id, { v, ...(v === "falsch" && text ? { text } : {}) });
    setData((d) => d && { ...d, eintraege: d.eintraege.map((x) => (x.id === e.id ? r.eintrag : x)) });
    onChanged?.();
    onUndo({
      id: Date.now(),
      text: `Der Satz „${e.text.length > 40 ? `${e.text.slice(0, 40)} …` : e.text}“ gilt jetzt als ${v}. ${r.benachrichtigt ? "Das Kind bekommt eine Mitteilung." : "Das Kind bekommt keine neue Mitteilung."}${lernstandText(r.lernstand)} „Rückgängig“ stellt das Urteil der KI wieder her.`,
      rueckgaengig: async () => {
        const z = await api.kiSatzZurueck(e.id, vorher);
        setData((d) => d && { ...d, eintraege: d.eintraege.map((x) => (x.id === e.id ? z.eintrag : x)) });
        onChanged?.();
        return (r.benachrichtigt ? "Zurückgenommen. Eine ungelesene Mitteilung ist gelöscht, eine gelesene bleibt." : "Zurückgenommen.") + lernstandText(z.lernstand);
      },
    });
  }

  /** Karte zurück auf den Stand ohne Lehrkraft-Entscheidung (die KI-Fassung steht in vKi) */
  async function zurueck(e: KiSatzEintrag) {
    const z = await api.kiSatzZurueck(e.id, { v: e.vKi ?? e.v, vKi: null, stand: null, lehrkraftText: null });
    setData((d) => d && { ...d, eintraege: d.eintraege.map((x) => (x.id === e.id ? z.eintrag : x)) });
    onChanged?.();
    onUndo({ id: Date.now(), text: `Zurückgenommen, der Satz steht wieder auf dem Urteil der KI.${lernstandText(z.lernstand)}` });
  }

  return (
    <section className="ki-saetze" aria-label="Sätze der Kinder">
      <div className="ki-hilfe muted small-print">
        <p>Die Sätze der Kinder, ohne Namen. Die KI liest nur Energiearten und Orte, die App vergleicht mit der Musterlösung.</p>
        <ul>
          <li>Du bestätigst oder korrigierst das KI-Urteil. Eine Korrektur gilt nur für diesen Satz.</li>
          <li>Das Kind bekommt eine Mitteilung, wenn sich das Urteil ändert oder du einen Grund schreibst. Bei einer Korrektur zeigt die App, ob sich der Lernstand ändert.</li>
        </ul>
      </div>
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!data && !error && <Loading />}
      {data && data.eintraege.length === 0 && <Empty icon={<MessageSquareText size={28} />} title="Noch keine Sätze." />}
      {data && data.eintraege.length > 0 && (
        <>
          <div className="reports-filters ki-filter">
            <div className="seg" role="group" aria-label="KI-Urteil">
              {FILTER.map((f) => (
                <button key={f.id} type="button" className={filter === f.id ? "on" : ""} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}<span className="tabs-count">{zahl[f.id]}</span></button>
              ))}
            </div>
            <button type="button" className={"button small " + (nurUngeprueft ? "primary" : "secondary")} aria-pressed={nurUngeprueft} onClick={() => setNurUngeprueft(!nurUngeprueft)}>{nurUngeprueft && <Check size={18} aria-hidden="true" />} Nur ungeprüfte</button>
          </div>
          {liste.length === 0 && <p className="muted">Kein Satz passt zu dieser Auswahl.</p>}
          <ul className="report-list">
            {liste.map((e) => <Satz key={e.id} eintrag={e} onEntscheiden={(v, text) => entscheiden(e, v, text)} onZurueck={() => zurueck(e)} />)}
          </ul>
        </>
      )}
    </section>
  );
}

function Satz({ eintrag: e, onEntscheiden, onZurueck }: { eintrag: KiSatzEintrag; onEntscheiden: (v: "richtig" | "falsch", text: string) => Promise<void>; onZurueck: () => Promise<void> }) {
  const wer = e.vonDir ? "von dir" : "von einer Lehrkraft";
  const stand = e.stand === null ? "nicht geprüft" : e.stand === "bestaetigt" ? `${wer} bestätigt` : `${wer} korrigiert${e.vKi ? ` (KI-Urteil: ${URTEIL[e.vKi]})` : ""}`;
  const m = mitteilung(e);
  const merkmale = merkmaleLesbar(e.merkmale);
  const entschieden = e.stand !== null && (e.v === "richtig" || e.v === "falsch");
  return (
    <li className={"report-item ki-satz" + (e.stand ? " geprueft" : "")}>
      <div className="ki-satz-kopf">
        <span className="report-cat">{ART[e.art] ?? e.art}</span>
        <strong>{e.aufgabe}</strong>
        <span className="muted small-print report-when">{zeit(e.am)}</span>
        <span className={"ki-stand" + (e.stand ? " geprueft" : "")}>{stand}</span>
      </div>
      <p className="ki-satz-text">„{e.text}“</p>
      <dl className="ki-fakten">
        <div><dt>Die KI las</dt><dd>{merkmale.length ? <ul className="ki-merkmale">{merkmale.map((t) => <li key={t}>{t}</li>)}</ul> : "nichts Lesbares"}</dd></div>
        <div><dt>{e.stand ? "Urteil jetzt" : "KI-Urteil"}</dt><dd><span className={"ki-urteil " + e.v}>{URTEIL[e.v] ?? e.v}</span></dd></div>
        <div><dt>Das Kind sieht</dt><dd>{m.text ?? <span className="muted">Keine Mitteilung.</span>}</dd></div>
        {m.ki && <div><dt>Die KI schrieb</dt><dd className="muted">{m.ki}</dd></div>}
      </dl>
      <Entscheiden
        richtigAus={entschieden && e.v === "richtig"}
        falschAus={false}
        anfang={e.lehrkraftText ?? ""}
        gruende={GRUENDE}
        vorschau={(g) => vorschau(e, g)}
        onSend={onEntscheiden}
        ki={e.stand === null && (e.v === "richtig" || e.v === "falsch") ? e.v : null}
        aktuell={entschieden ? { v: e.v as "richtig" | "falsch", text: `${e.vonDir ? "Entschieden von dir" : "Entschieden von einer Lehrkraft"}: ${e.v}${e.v === "falsch" ? (e.lehrkraftText ? ", mit Grund" : ", ohne Grund") : ""}` } : null}
        onZurueck={e.stand !== null ? onZurueck : undefined}
        reichweite="Gilt nur für diesen Satz. „Rückgängig“ stellt das Urteil der KI wieder her."
        falschPrompt="Warum passt der Satz nicht? (Das Kind sieht den Grund, kurz und ohne Namen. Du kannst ihn auch leer lassen.)"
      />
    </li>
  );
}
