// Klasseneinstellungen (Reiter „Einstellungen“): Challenges an/aus und wie die Teams entstehen.
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { errorMessage } from "@app/src/api";
import { challengeApi } from "./api-challenge";
import { DEFAULT_CLASS_CHALLENGE_PREFS, type ClassChallengePrefs, type TeamMode } from "../../shared/challenge-types";
import "./teacher-challenge.css";

export function ChallengePrefs({ classId, canEdit }: { classId: string; canEdit: boolean }) {
  const [prefs, setPrefs] = useState<ClassChallengePrefs | null>(null);
  const [state, setState] = useState<{ kind: "saving" | "saved" } | { kind: "error"; text: string } | null>(null);

  useEffect(() => {
    let live = true;
    setPrefs(null);
    challengeApi.prefs(classId).then((value) => { if (live) setPrefs(value); }).catch((err) => { if (live) { setPrefs(DEFAULT_CLASS_CHALLENGE_PREFS); setState({ kind: "error", text: errorMessage(err) }); } });
    return () => { live = false; };
  }, [classId]);

  async function save(next: ClassChallengePrefs) {
    const before = prefs;
    setPrefs(next);
    setState({ kind: "saving" });
    try { setPrefs(await challengeApi.setPrefs(classId, next)); setState({ kind: "saved" }); } catch (err) { setPrefs(before); setState({ kind: "error", text: errorMessage(err) }); }
  }

  if (!prefs) return <span className="muted">…</span>;
  const modeText = prefs.teamMode === "balanced" ? "Zufällig, ausgewogen" : prefs.teamMode === "random" ? "Ganz zufällig" : "Kinder wählen selbst";
  if (!canEdit) return <span>{prefs.enabled ? `an · ${modeText}` : "aus"}</span>;
  const busy = state?.kind === "saving";
  const mode = (value: TeamMode, label: string) => (
    <label className="tch-opt">
      <input type="radio" name={"tch-mode-" + classId} checked={prefs.teamMode === value} disabled={busy || !prefs.enabled} onChange={() => void save({ ...prefs, teamMode: value })} />
      <span>{label}</span>
    </label>
  );
  return (
    <div className="tch-prefs">
      <label className="tch-opt">
        <input type="checkbox" checked={prefs.enabled} disabled={busy} onChange={(event) => void save({ ...prefs, enabled: event.target.checked })} />
        <span>Challenges für diese Klasse</span>
      </label>
      <div className="tch-opts" role="radiogroup" aria-label="Wie die Teams entstehen">
        {mode("balanced", "Zufällig, ausgewogen")}
        {mode("random", "Ganz zufällig")}
        {mode("self", "Kinder wählen selbst")}
      </div>
      {state?.kind === "saved" && <span className="state-ok" role="status"><Check size={16} strokeWidth={3} aria-hidden="true" /> gespeichert</span>}
      {state?.kind === "error" && <span className="state-error" role="alert">{state.text}</span>}
    </div>
  );
}
