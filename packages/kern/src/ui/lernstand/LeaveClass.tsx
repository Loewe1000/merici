// Kind verlässt die Klasse (Wunsch Lehrkraft 25.10.2026): „Aus der Klasse nehmen“ (Bearbeiten-Recht; Daten bleiben am Konto, IServ
// holt es nicht zurück), „Kind und alle Daten löschen“ (nur Admins, Bestätigung mit Namen) und in den Einstellungen der Klasse die
// Liste der Herausgenommenen mit „Wieder aufnehmen“.
import { useEffect, useState } from "react";
import { MoreHorizontal, Trash2, UserMinus, UserPlus } from "lucide-react";
import { api, errorMessage } from "@app/src/api";
import { Dialog, ErrorBox } from "../common";
import { MenuItem, Pop } from "../layout";
import { dayLabel } from "@app/src/shared/lernstand";

let adminPromise: Promise<boolean> | null = null;
/** ist die angemeldete Lehrkraft Admin? (einmal je Seitenaufruf gefragt) */
function useIsAdmin(): boolean {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    let alive = true;
    adminPromise ??= api.me().then((user) => !!user?.isAdmin).catch(() => false);
    void adminPromise.then((value) => { if (alive) setAdmin(value); });
    return () => { alive = false; };
  }, []);
  return admin;
}

/** „…“ an der Kind-Seite: aus der Klasse nehmen bzw. ganz löschen */
export function LeaveClassMenu({ classId, className, studentId, name, canEdit, onDone }: {
  classId: string; className: string; studentId: string; name: string; canEdit: boolean;
  /** danach: zurück zur Liste der Klasse */
  onDone: () => void;
}) {
  const admin = useIsAdmin();
  const [dialog, setDialog] = useState<null | "remove" | "delete">(null);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!canEdit && !admin) return null;
  const close = () => { setDialog(null); setTyped(""); setError(null); };
  const remove = async () => {
    setBusy(true); setError(null);
    try { await api.removeFromClass(classId, studentId); close(); onDone(); }
    catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };
  const deleteAll = async () => {
    setBusy(true); setError(null);
    try { await api.deleteStudent(studentId); close(); onDone(); }
    catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };
  return (
    <>
      <Pop label="Weitere Aktionen" className="ls-more" button={<MoreHorizontal size={18} aria-hidden="true" />}>
        {(closeMenu) => (
          <>
            {canEdit && <MenuItem icon={<UserMinus size={18} />} label="Aus der Klasse nehmen …" onClick={() => { closeMenu(); setDialog("remove"); }} />}
            {admin && <MenuItem icon={<Trash2 size={18} />} label="Kind und alle Daten löschen …" danger onClick={() => { closeMenu(); setDialog("delete"); }} />}
          </>
        )}
      </Pop>
      {dialog === "remove" && (
        <Dialog
          title={`${name} aus der Klasse nehmen?`}
          onClose={close}
          actions={<>
            <button type="button" className="button secondary" onClick={close}>Abbrechen</button>
            <button type="button" className="button primary" disabled={busy} onClick={() => void remove()}>{busy ? "Wird entfernt …" : "Aus der Klasse nehmen"}</button>
          </>}
        >
          <p>{name} steht danach nicht mehr in der Klasse {className}. Ergebnisse, Lob und Rückmeldungen bleiben beim Kind. Kommt es in eine andere Klasse, ist alles noch da.</p>
          <p className="muted">Auch über IServ kommt es nicht automatisch zurück. Wieder aufnehmen kannst du es unter „Einstellungen“ der Klasse.</p>
          {error && <ErrorBox message={error} />}
        </Dialog>
      )}
      {dialog === "delete" && (
        <Dialog
          title={`${name} endgültig löschen?`}
          onClose={close}
          actions={<>
            <button type="button" className="button secondary" onClick={close}>Abbrechen</button>
            <button type="button" className="button danger" disabled={busy || typed.trim() !== name.trim()} onClick={() => void deleteAll()}>{busy ? "Wird gelöscht …" : "Endgültig löschen"}</button>
          </>}
        >
          <p>Das Konto von {name} wird mit <strong>allen Daten</strong> gelöscht: Ergebnisse, Hausaufgaben-Stand, Lob-Karten, Einstellungen. Das gilt für alle Klassen. Das lässt sich nicht rückgängig machen.</p>
          <p className="muted">Meldet sich das Kind später wieder über IServ an, beginnt es mit einem leeren Konto.</p>
          <label className="field">
            <span>Zur Bestätigung den Namen eintippen: <strong>{name}</strong></span>
            <input type="text" value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" />
          </label>
          {error && <ErrorBox message={error} />}
        </Dialog>
      )}
    </>
  );
}

/** Einstellungen der Klasse: aus der Klasse genommene Kinder mit „Wieder aufnehmen“ (nichts, solange niemand herausgenommen ist) */
export function RemovedStudents({ classId, onRestored }: { classId: string; onRestored: () => void }) {
  const [list, setList] = useState<{ id: string; name: string; removedAt: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    api.removedStudents(classId).then((rows) => { if (alive) setList(rows); }).catch(() => { if (alive) setList([]); });
    return () => { alive = false; };
  }, [classId]);
  if (!list?.length) return null;
  const restore = async (id: string) => {
    setError(null);
    try { await api.restoreStudent(classId, id); setList((rows) => rows?.filter((row) => row.id !== id) ?? rows); onRestored(); }
    catch (err) { setError(errorMessage(err)); }
  };
  return (
    <div className="removed-list">
      <span className="muted small-print">Aus der Klasse genommen (Daten bleiben erhalten):</span>
      <ul>
        {list.map((row) => (
          <li key={row.id}>
            <span>{row.name} <span className="muted small-print">· {dayLabel(row.removedAt)}</span></span>
            <button type="button" className="button ghost small" onClick={() => void restore(row.id)}><UserPlus size={16} aria-hidden="true" /> Wieder aufnehmen</button>
          </li>
        ))}
      </ul>
      {error && <ErrorBox message={error} />}
    </div>
  );
}
