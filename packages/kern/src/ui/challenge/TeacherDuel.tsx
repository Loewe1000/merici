// Lehrkraft: Detailseite „Klasse gegen Klasse“ (Route #/lehrkraft/challenges/klassen/<id>), gedacht für den Beamer.
// Große Balken je Klasse (practice: Punkte je Kind, mastery: Prozent mit Ziellinie), Sieger, Zustand, bei practice eine kleine Kurve.
// Alle 15 Sekunden neu laden, solange das Duell läuft. Beenden und Löschen nur für die Ersteller:in.
import { useCallback, useEffect, useRef, useState } from "react";
import { MoreHorizontal, Square, Trash2, Trophy } from "lucide-react";
import { ConfirmDialog, ErrorBox, Loading } from "../common";
import { MenuItem, PageHead, Pop } from "../layout";
import { errorMessage } from "@app/src/api";
import { duelApi } from "./api-duel";
import type { ClassInfo } from "@app/src/shared/api-types";
import type { DuelStanding } from "../../shared/duel-types";
import { href, navigate } from "@app/src/ui/router";
import { DUEL_KIND_TEXT, duelStateText, duelTitle, duelValueText } from "./TeacherDuels";
import { rangeText } from "./TeacherChallenges";
import { teamColor } from "./teamIcons";
import "./teacher-duel.css";

const POLL_MS = 15000;
const shortDate = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });

export function TeacherDuel({ duelId, userId }: { duelId: string; userId: string; classes: ClassInfo[] | null }) {
  const [standing, setStanding] = useState<DuelStanding | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<null | "end" | "delete">(null);

  const reload = useCallback(async () => {
    try { setStanding(await duelApi.get(duelId)); setError(null); } catch (err) { setError(errorMessage(err)); }
  }, [duelId]);
  useEffect(() => { void reload(); }, [reload]);

  const running = standing?.duel.state === "running";
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => { if (!document.hidden) void reloadRef.current(); }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [running]);

  async function run(action: () => Promise<DuelStanding | void>) {
    setBusy(true);
    setError(null);
    try { const next = await action(); if (next) setStanding(next); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }

  const crumbs = [{ label: "Challenges", href: href.teacherChallenges() }];
  if (!standing) {
    return (
      <main className="page teacher-page tch-page">
        <PageHead crumbs={crumbs} title="Klasse gegen Klasse" />
        {error ? <ErrorBox message={error} onRetry={() => void reload()} /> : <Loading />}
      </main>
    );
  }

  const { duel, values, winner, days } = standing;
  const mastery = duel.kind === "mastery";
  const goal = duel.settings.mastery?.goalPercent ?? 0;
  const value = (classId: string) => values[classId] ?? 0;
  const scale = mastery ? 100 : Math.max(1, ...duel.classes.map((entry) => value(entry.classId))) * 1.1;
  const winnerClass = duel.classes.find((entry) => entry.classId === winner?.classId);
  const isOwner = duel.createdBy === userId;
  const live = duel.state === "running" || duel.state === "ended";

  const menu = isOwner ? (
    <Pop label="Mehr" className="row-more" disabled={busy} button={<MoreHorizontal size={22} />}>
      {(close) => (
        <>
          {duel.state !== "ended" && <MenuItem icon={<Square size={18} />} label="Beenden …" onClick={() => { close(); setConfirm("end"); }} />}
          <MenuItem icon={<Trash2 size={18} />} label="Löschen …" danger onClick={() => { close(); setConfirm("delete"); }} />
        </>
      )}
    </Pop>
  ) : null;

  const leadText = !live ? null
    : winnerClass
      ? (mastery
        ? <><strong>{winnerClass.name}</strong> hat das Ziel zuerst erreicht.</>
        : <><strong>{winnerClass.name}</strong> hat die meisten Punkte je Kind.</>)
      : mastery ? `Wer zuerst ${goal} % sicher ist, gewinnt.` : "Wer die meisten Punkte je Kind sammelt, gewinnt.";

  return (
    <main className="page teacher-page tch-page tch-detail">
      <PageHead
        crumbs={crumbs}
        title={duelTitle(duel)}
        actions={menu}
        meta={<><span className={"tch-state " + (duel.state === "running" ? "running" : duel.state === "invited" ? "forming" : "ended")}>{duelStateText(duel)}</span><span>{DUEL_KIND_TEXT[duel.kind]}</span><span>{rangeText(duel.startsOn, duel.endsOn)}</span>{duel.settings.mastery && <span>{duel.settings.mastery.topicsLabel ?? duel.settings.mastery.topic.label}</span>}</>}
      />
      {error && <ErrorBox message={error} onRetry={() => void reload()} />}

      {live ? (
        <section aria-labelledby="td-bars" className="tch-today">
          <h2 className="group-title" id="td-bars">{mastery ? "Kinder, die das Thema sicher können" : "Punkte je Kind"}</h2>
          <p className="tch-lead" role="status">{winnerClass && <Trophy size={20} aria-hidden="true" />}{leadText}</p>
          <ul className="tch-bars">
            {duel.classes.map((entry, index) => (
              <li key={entry.classId} className={"tch-bar-row td-bar-row" + (winner?.classId === entry.classId ? " won" : "")} style={{ ["--tc" as string]: teamColor(index) }}>
                <span className="tch-bar-who"><span className="tch-bar-name">{entry.name}</span><span className="muted td-teacher">{entry.teacher}</span></span>
                <span className="tch-bar-track" role="img" aria-label={`${entry.name}: ${duelValueText(duel, value(entry.classId))}${mastery ? ` von ${goal} % Ziel` : " Punkte je Kind"}`}>
                  <span className="tch-bar-fill" style={{ width: `${Math.min(100, (value(entry.classId) / scale) * 100)}%` }} />
                  {mastery && <span className="tch-bar-goal" style={{ left: `${goal}%` }}>{index === 0 && <span>{goal} %</span>}</span>}
                </span>
                <span className="tch-bar-points">{duelValueText(duel, value(entry.classId))}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section aria-labelledby="td-wait">
          <h2 className="group-title" id="td-wait">{duel.state === "declined" ? "Abgelehnt" : "Wartet auf Zustimmung"}</h2>
          <ul className="td-wait-list">
            {duel.classes.map((entry) => (
              <li key={entry.classId} className="td-wait">
                <strong>{entry.name}</strong><span className="muted">{entry.teacher}</span>
                <span className={"td-tag" + (entry.acceptedAt ? " own" : "")}>{entry.acceptedAt ? "dabei" : "offen"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!mastery && live && days && days.length > 1 && <Curve standing={standing} />}

      {confirm === "end" && (
        <ConfirmDialog title="Duell beenden?" text="Danach zählen keine Punkte mehr. Der Stand bleibt für die Klassen noch 7 Tage sichtbar." confirmLabel="Beenden" danger onCancel={() => setConfirm(null)}
          onConfirm={() => { setConfirm(null); void run(() => duelApi.end(duelId)); }} />
      )}
      {confirm === "delete" && (
        <ConfirmDialog title="Duell löschen?" text="Der Stand verschwindet für alle Klassen. Das lässt sich nicht rückgängig machen." confirmLabel="Löschen" danger onCancel={() => setConfirm(null)}
          onConfirm={() => { setConfirm(null); void run(async () => { await duelApi.remove(duelId); navigate(href.teacherChallenges()); }); }} />
      )}
    </main>
  );
}

/** Schlichte Kurve: Punkte je Kind über die Tage, eine Linie je Klasse */
function Curve({ standing }: { standing: DuelStanding }) {
  const { duel, days = [] } = standing;
  const W = 640, H = 220, L = 40, R = 16, T = 14, B = 30;
  const max = Math.max(1, ...days.flatMap((day) => duel.classes.map((entry) => day.values[entry.classId] ?? 0)));
  const x = (i: number) => L + (days.length === 1 ? 0 : (i / (days.length - 1)) * (W - L - R));
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const step = Math.max(1, Math.ceil(days.length / 7));
  return (
    <section aria-labelledby="td-curve">
      <h2 className="group-title" id="td-curve">Verlauf</h2>
      <svg className="td-curve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Punkte je Kind über die Tage">
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--line-strong)" />
        <line x1={L} y1={T} x2={L} y2={H - B} stroke="var(--line-strong)" />
        <text x={L - 6} y={T + 4} textAnchor="end" className="td-axis">{max.toLocaleString("de-DE", { maximumFractionDigits: 1 })}</text>
        <text x={L - 6} y={H - B + 4} textAnchor="end" className="td-axis">0</text>
        {days.map((day, i) => (i % step === 0 || i === days.length - 1) && <text key={day.date} x={x(i)} y={H - 10} textAnchor="middle" className="td-axis">{shortDate(day.date)}</text>)}
        {duel.classes.map((entry, index) => (
          <g key={entry.classId} stroke={teamColor(index)} fill={teamColor(index)}>
            <polyline fill="none" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" points={days.map((day, i) => `${x(i)},${y(day.values[entry.classId] ?? 0)}`).join(" ")} />
            {days.map((day, i) => <circle key={day.date} cx={x(i)} cy={y(day.values[entry.classId] ?? 0)} r={3.5} stroke="none" />)}
          </g>
        ))}
      </svg>
      <ul className="td-legend">
        {duel.classes.map((entry, index) => <li key={entry.classId}><span className="td-swatch" style={{ background: teamColor(index) }} /> {entry.name}</li>)}
      </ul>
    </section>
  );
}
