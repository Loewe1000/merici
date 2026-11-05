// Lehrkraft: „Klasse gegen Klasse“ in der Liste (Einladungen, Karten). Vertrag: src/shared/duel-types.ts.
import { useState } from "react";
import { Check, X } from "lucide-react";
import { ErrorBox } from "../common";
import { errorMessage } from "@app/src/api";
import { duelApi } from "./api-duel";
import type { ClassInfo } from "@app/src/shared/api-types";
import type { Duel, DuelKind, DuelStanding, DuelState } from "../../shared/duel-types";
import { href } from "@app/src/ui/router";
import { teamColor } from "./teamIcons";
import { rangeText } from "./TeacherChallenges";
import "./teacher-duel.css";

export const DUEL_KIND_TEXT: Record<DuelKind, string> = { practice: "Wer übt mehr", mastery: "Wer ist zuerst sicher" };

/** Zustand in Worten: „wartet auf 7b, 7c“, „läuft“, „vorbei“ */
export function duelStateText(duel: Duel): string {
  if (duel.state === "invited") {
    const waiting = duel.classes.filter((entry) => !entry.acceptedAt).map((entry) => entry.name);
    return waiting.length ? `wartet auf ${waiting.join(", ")}` : "wartet";
  }
  const text: Record<Exclude<DuelState, "invited">, string> = { running: "läuft", ended: "vorbei", declined: "abgelehnt" };
  return text[duel.state];
}

export const duelTitle = (duel: Duel) => duel.classes.map((entry) => entry.name).join(" gegen ");
export const duelValueText = (duel: Duel, value: number) => (duel.kind === "mastery" ? `${Math.round(value)} %` : `${value.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`);

/** Einladungen an mich: Klassen, die ich betreue und die noch nicht zugestimmt haben */
export function pendingInvites(items: DuelStanding[], classes: ClassInfo[]): { duel: Duel; classId: string; name: string }[] {
  const mine = new Set(classes.filter((item) => item.canAssign).map((item) => item.id));
  return items.flatMap(({ duel }) => (duel.state === "invited"
    ? duel.classes.filter((entry) => !entry.acceptedAt && mine.has(entry.classId)).map((entry) => ({ duel, classId: entry.classId, name: entry.name }))
    : []));
}

export function DuelInvites({ invites, onChanged }: { invites: { duel: Duel; classId: string; name: string }[]; onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function answer(duelId: string, classId: string, accept: boolean) {
    setBusy(duelId + classId);
    setError(null);
    try { await (accept ? duelApi.accept(duelId, classId) : duelApi.decline(duelId, classId)); onChanged(); } catch (err) { setError(errorMessage(err)); } finally { setBusy(null); }
  }
  if (invites.length === 0) return null;
  return (
    <section aria-labelledby="td-invites" className="td-invites">
      <h2 className="group-title" id="td-invites">Einladungen</h2>
      {error && <ErrorBox message={error} />}
      <ul className="td-invite-list">
        {invites.map(({ duel, classId, name }) => {
          const from = duel.classes.find((entry) => entry.acceptedAt && entry.classId !== classId);
          return (
            <li key={duel.id + classId} className="td-invite">
              <div className="td-invite-text">
                <strong>{name} ist eingeladen</strong>
                <span className="muted">{DUEL_KIND_TEXT[duel.kind]}{from ? ` · von ${from.teacher} (${from.name})` : ""} · {rangeText(duel.startsOn, duel.endsOn)}</span>
                <span className="muted">{duel.classes.map((entry) => entry.name).join(" gegen ")}{duel.settings.mastery ? ` · ${duel.settings.mastery.topicsLabel ?? duel.settings.mastery.topic.label}` : ""}</span>
              </div>
              <div className="td-invite-actions">
                <button type="button" className="button primary" disabled={busy !== null} onClick={() => void answer(duel.id, classId, true)}><Check size={20} aria-hidden="true" /> Annehmen</button>
                <button type="button" className="button secondary" disabled={busy !== null} onClick={() => void answer(duel.id, classId, false)}><X size={20} aria-hidden="true" /> Ablehnen</button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Karte in der Liste: Klassen, Art, Zeitraum, kleine Balken */
export function DuelRow({ standing }: { standing: DuelStanding }) {
  const { duel, values } = standing;
  const mastery = duel.kind === "mastery";
  const scale = mastery ? 100 : Math.max(1, ...Object.values(values));
  const goal = duel.settings.mastery?.goalPercent;
  return (
    <li>
      <a className={"tch-row " + duel.state} href={href.teacherDuel(duel.id)}>
        <span className="tch-row-head">
          <strong className="tch-row-title">{duelTitle(duel)}</strong>
          <span className="tch-row-dates">{rangeText(duel.startsOn, duel.endsOn)}</span>
          <span className={"tch-state " + (duel.state === "running" ? "running" : duel.state === "invited" ? "forming" : "ended")}>{duelStateText(duel)}</span>
        </span>
        <span className="muted">{DUEL_KIND_TEXT[duel.kind]}{duel.settings.mastery ? ` · ${duel.settings.mastery.topicsLabel ?? duel.settings.mastery.topic.label}` : ""}</span>
        {(duel.state === "running" || duel.state === "ended") && (
          <span className="tch-mini">
            {duel.classes.map((entry, index) => (
              <span key={entry.classId} className="tch-mini-bar" title={`${entry.name}: ${duelValueText(duel, values[entry.classId] ?? 0)}`}>
                <span className="td-mini-name">{entry.name}</span>
                <span className="tch-track"><span className="tch-fill" style={{ width: `${Math.min(100, ((values[entry.classId] ?? 0) / scale) * 100)}%`, background: teamColor(index) }} />{goal !== undefined && <span className="tch-goal" style={{ left: `${goal}%` }} />}</span>
              </span>
            ))}
          </span>
        )}
      </a>
    </li>
  );
}
