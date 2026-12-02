// Klasseneinstellungen (Reiter „Einstellungen“): Challenges an/aus und wie die Teams entstehen.
import { useEffect, useId, useState } from "react";
import { Check } from "lucide-react";
import { errorMessage } from "@app/src/api";
import { challengeApi } from "./api-challenge";
import { DEFAULT_CLASS_CHALLENGE_PREFS, type ClassChallengePrefs, type TeamMode } from "../../shared/challenge-types";
import { Segment, Toggle } from "../controls";
import { TEAM_MODE_OPTIONS } from "./NewChallengeDialog";
import "./teacher-challenge.css";

export function ChallengePrefs({ classId, canEdit }: { classId: string; canEdit: boolean }) {
  const [prefs, setPrefs] = useState<ClassChallengePrefs | null>(null);
  const teamsId = useId();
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
  const modeText = prefs.teamMode === "balanced" ? "Zufällig, ausgewogen" : prefs.teamMode === "random" ? "Ganz zufällig" : "Schüler:innen wählen selbst";
  if (!canEdit) return <span>{prefs.enabled ? `an · ${modeText}` : "aus"}</span>;
  const busy = state?.kind === "saving";
  return (
    <div className="tch-prefs">
      <Toggle checked={prefs.enabled} disabled={busy} onChange={(enabled) => void save({ ...prefs, enabled })} label="Challenges für diese Klasse" />
      {prefs.enabled && (
        <div className="tch-prefs-teams">
          <span className="tch-cap" id={teamsId}>Teams</span>
          <Segment<TeamMode> size="sm" aria-labelledby={teamsId} value={prefs.teamMode} disabled={busy} onChange={(teamMode) => void save({ ...prefs, teamMode })} options={TEAM_MODE_OPTIONS} />
        </div>
      )}
      {state?.kind === "saved" && <span className="state-ok" role="status"><Check size={16} strokeWidth={3} aria-hidden="true" /> gespeichert</span>}
      {state?.kind === "error" && <span className="state-error" role="alert">{state.text}</span>}
    </div>
  );
}
