// Verwaltung → „Benutzer importieren“ (nur Admins, alle Apps): eine CSV für viele Klassen (Spalte „Klasse“), z. B. der
// Benutzerexport aus IServ. Erst kommt eine Vorschau je Klasse (nichts gespeichert), „Übernehmen“ legt an.
// Server: kern/server/roster-admin.ts
import { useState } from "react";
import { Check, FileUp, Upload } from "lucide-react";
import type { SchoolRosterResult } from "../shared/roster-types";
import { api, errorMessage } from "@app/src/api";
import { ErrorBox } from "./common";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function AdminRoster() {
  const [csv, setCsv] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<SchoolRosterResult | null>(null);
  const [done, setDone] = useState<SchoolRosterResult | null>(null);
  const [busy, setBusy] = useState<"preview" | "apply" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function choose(file: File | undefined) {
    setError(null); setPreview(null); setDone(null); setCsv(null);
    if (!file) return;
    if (file.size > 900_000) { setError("Die Datei ist zu groß (höchstens 900 KB)."); return; }
    const buffer = await file.arrayBuffer();
    // IServ und Excel speichern teils als Windows-1252: ohne gültiges UTF-8 so lesen, damit Umlaute stimmen
    let text: string;
    try { text = new TextDecoder("utf-8", { fatal: true }).decode(buffer); } catch { text = new TextDecoder("windows-1252").decode(buffer); }
    setFileName(file.name);
    setCsv(text);
    setBusy("preview");
    try { setPreview(await api.schoolRosterPreview(text)); } catch (err) { setError(errorMessage(err)); } finally { setBusy(null); }
  }

  async function apply() {
    if (!csv) return;
    setBusy("apply"); setError(null);
    try {
      setDone(await api.schoolRosterApply(csv));
      setPreview(null); setCsv(null);
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(null); }
  }

  const shown = done ?? preview;
  return (
    <div className="admin-roster" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <p>
          Eine CSV-Datei mit Schüler:innen mehrerer Klassen, zum Beispiel aus IServ (Verwaltung, Benutzer, Exportieren).
          Nötig sind eine Spalte <strong>Klasse</strong> und Namen (Vorname und Nachname oder Name). Account oder E-Mail sind gut:
          Dann finden sich die Kinder beim ersten Anmelden über IServ wieder.
        </p>
        <p className="muted small-print">
          Trennzeichen Semikolon, Komma oder Tab. Beispiel: <code>Vorname;Nachname;Account;Klasse</code>.
          Fehlende Klassen werden angelegt. Lehrkräfte in der Liste werden nicht in Klassen aufgenommen.
          Für eine einzelne Klasse gibt es den Import auch in der Klasse unter Einstellungen.
        </p>
      </div>
      <div>
        <label className="button secondary" style={{ cursor: "pointer" }}>
          <FileUp size={18} aria-hidden="true" /> {fileName ? "Andere Datei wählen …" : "CSV-Datei wählen …"}
          <input type="file" accept=".csv,.txt,text/csv,text/plain" hidden onChange={(event) => { void choose(event.target.files?.[0]); event.target.value = ""; }} />
        </label>
        {fileName && <span className="muted small-print" style={{ marginLeft: 12 }}>{fileName}</span>}
      </div>
      {busy === "preview" && <p className="muted">Prüfe die Datei …</p>}
      {error && <ErrorBox message={error} />}
      {done && (
        <div className="notice notice-ok" role="status">
          <p><Check size={18} aria-hidden="true" /> <strong>Übernommen:</strong> {count(done.added, "Kind", "Kinder")} in Klassen aufgenommen, davon {count(done.createdUsers, "neues Konto", "neue Konten")}{done.newClasses ? `, ${count(done.newClasses, "Klasse", "Klassen")} angelegt` : ""}.</p>
        </div>
      )}
      {shown && (
        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {!done && (
            <p>
              <strong>Vorschau</strong> ({count(shown.rows, "Zeile", "Zeilen")}, noch nichts gespeichert):{" "}
              {count(shown.added, "Kind wird", "Kinder werden")} aufgenommen, davon {count(shown.createdUsers, "neues Konto", "neue Konten")}.
              {shown.alreadyMembers ? ` ${count(shown.alreadyMembers, "Kind ist", "Kinder sind")} schon in der Klasse.` : ""}
              {shown.newClasses ? ` ${count(shown.newClasses, "Klasse wird", "Klassen werden")} neu angelegt.` : ""}
            </p>
          )}
          {shown.withoutClass > 0 && <p className="muted">{count(shown.withoutClass, "Zeile hat", "Zeilen haben")} keine Klasse und {shown.withoutClass === 1 ? "wird" : "werden"} übersprungen.</p>}
          {shown.skippedTeachers.length > 0 && <p className="muted">Lehrkräfte, die nicht aufgenommen werden: {shown.skippedTeachers.join(", ")}{shown.skippedTeachers.length >= 20 ? " …" : ""}</p>}
          <div style={{ overflowX: "auto" }}>
            <table className="dash-table">
              <thead>
                <tr><th scope="col">Klasse</th><th scope="col" className="num">Zeilen</th><th scope="col" className="num">{done ? "aufgenommen" : "neu"}</th><th scope="col" className="num">neue Konten</th><th scope="col" className="num">schon da</th></tr>
              </thead>
              <tbody>
                {shown.classes.map((item) => (
                  <tr key={item.name}>
                    <td className="dash-table-name">{item.name}{item.isNew && <span className="muted small-print"> (neu)</span>}</td>
                    <td className="num">{item.rows}</td>
                    <td className="num">{item.added}</td>
                    <td className="num">{item.createdUsers}</td>
                    <td className="num">{item.alreadyMembers}{item.teachers ? <span className="muted small-print"> · {count(item.teachers, "Lehrkraft", "Lehrkräfte")}</span> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!done && (
            <div>
              <button type="button" className="button primary" disabled={busy !== null || shown.added === 0} onClick={() => void apply()}>
                <Upload size={18} aria-hidden="true" /> {busy === "apply" ? "Übernehme …" : shown.added === 0 ? "Nichts zu übernehmen" : "Übernehmen"}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
