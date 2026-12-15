// Lehrkraft: Detailseite „Klasse gegen Klasse“ (Route #/lehrkraft/challenges/klassen/<id>), gedacht für den Beamer.
// Große Balken je Klasse (practice: Punkte je Kind, mit Tageswertung die Tagessiege und eine Liste der Tage; mastery: Prozent mit Ziellinie), Sieger,
// Zustand, bei practice eine kleine Kurve. „Alle zusammen“ (together): gemeinsames Ziel mit der generischen TogetherView, kein Sieger.
// Alle 15 Sekunden neu laden, solange das Duell läuft. Beenden und Löschen nur für die Ersteller:in.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BookOpen, CalendarCheck, Clock, CircleStop, Crown, Eye, EyeOff, Flame, Gauge, Layers, Lock, MoreHorizontal, PartyPopper, Pencil, Scale, Trash2, Trophy, Users } from "lucide-react";
import { ConfirmDialog, ErrorBox, Loading } from "../common";
import { MenuItem, PageHead, Pop } from "../layout";
import { classBackOf, classCrumbs } from "../classBack";
import { errorMessage } from "@app/src/api";
import { duelApi } from "./api-duel";
import { EditDuelDialog } from "./EditDuelDialog";
import type { ClassInfo } from "@app/src/shared/api-types";
import type { DuelClass, DuelStanding } from "../../shared/duel-types";
import { href, navigate } from "@app/src/ui/router";
import { DUEL_KIND_TEXT, duelStateText, duelTitle, duelValueText } from "./TeacherDuels";
import { rangeText } from "./TeacherChallenges";
import { teamColor } from "./teamIcons";
import { CLOSE_FLOOR, EndspurtLine, LiveNumber, PracticingNow, TimeLeftChip, endspurt, isCloseRace, leadGap, oneDecimal, rankValues, timeLeft, usePracticing, type Endspurt } from "./challengeLive";
import { unitText, useMinuteClock } from "./kidChallengeUtil";
import { Siegerehrung, type CeremonyEntry } from "./Siegerehrung";
import { TogetherView } from "./TogetherView";
import { DAY_WINS_SENTENCE, duelUnits } from "./KidDuelCard";
import { KidInfoButton } from "./KidInfoButton";
import { goalDaysText, togetherCount } from "./togetherUtil";
import { WEIGHT_STEPS_HINT } from "./kidChallengeUtil";
import { secretNow } from "./secretPhase";
import "./teacher-challenge.css";
import "./teacher-duel.css";

const POLL_MS = 15000;
/** heutiges Datum (YYYY-MM-DD) nach Ortszeit Europe/Berlin, wie der Server die Tage zählt */
const berlinToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const shortDate = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });

/** Zuwachs je Klasse am heutigen Tag (heutiger Wert minus Vortag, auf eine Stelle gerundet, nie negativ); ohne heutigen Tag im Verlauf der letzte Tag, `isToday` false */
function dayGains(standing: DuelStanding): { index: number; isToday: boolean; gain: (classId: string) => number } | null {
  const days = standing.days;
  if (!days || days.length === 0) return null;
  const found = days.findIndex((day) => day.date === berlinToday());
  const index = found >= 0 ? found : days.length - 1;
  return { index, isToday: found >= 0, gain: (classId) => gainAt(days, index, classId) };
}
/** Wert einer Klasse an einem Tag allein: vom Server (gains), bei älteren Ständen die Differenz der aufsummierten Werte (eine Stelle, nie negativ) */
const gainAt = (days: NonNullable<DuelStanding["days"]>, index: number, classId: string) =>
  days[index]?.gains?.[classId] ?? Math.max(0, Math.round(((days[index]?.values[classId] ?? 0) - (index > 0 ? days[index - 1]?.values[classId] ?? 0 : 0)) * 10) / 10);
/** Klasse mit dem größten Zuwachs, nur wenn eindeutig und größer als 0 */
function topGainer(ids: string[], gain: (id: string) => number): string | null {
  const ranked = rankValues(ids, gain);
  return ranked.length > 0 && ranked[0].value > 0 && (ranked.length === 1 || ranked[0].value > ranked[1].value) ? ranked[0].id : null;
}

export function TeacherDuel({ duelId, userId, classes, back }: { duelId: string; userId: string; classes: ClassInfo[] | null; /** aus der Klasse geöffnet (Karte „Challenge läuft“): Brotkrume „Klassen › 5a“ */ back?: string }) {
  const [standing, setStanding] = useState<DuelStanding | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<null | "end" | "delete">(null);
  const [editing, setEditing] = useState(false);
  const [ceremony, setCeremony] = useState(false);
  /** geheime Phase: Stand nur für mich ansehen, Auflösung läuft (Siegerehrung), danach POST reveal */
  const [peek, setPeek] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [revealAsk, setRevealAsk] = useState(false);
  const revealed = useRef(false);
  const now = useMinuteClock();

  const reload = useCallback(async () => {
    try { setStanding(await duelApi.get(duelId)); setError(null); } catch (err) { setError(errorMessage(err)); }
  }, [duelId]);
  useEffect(() => { void reload(); }, [reload]);

  const running = standing?.duel.state === "running";
  const practicing = usePracticing(duelId, running, duelApi.practicing);
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  // auch nach Mitternacht weiter nachsehen, solange die geheime Phase läuft (automatische Auflösung am Morgen)
  const watching = running || !!standing?.secret;
  useEffect(() => {
    if (!watching) return;
    const timer = window.setInterval(() => { if (!document.hidden) void reloadRef.current(); }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [watching]);

  async function run(action: () => Promise<DuelStanding | void>) {
    setBusy(true);
    setError(null);
    try { const next = await action(); if (next) setStanding(next); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }

  // Aufdecken für die Kinder: erst nach der Ehrung bis zum Ende (oder ohne Zeremonie nach Bestätigung); nur einmal je Auflösung
  function doReveal() {
    if (revealed.current) return;
    revealed.current = true;
    void run(() => duelApi.reveal(duelId));
  }

  const classBack = classBackOf(back);
  const crumbs = classBack ? classCrumbs(classBack, classes) : [{ label: "Challenges", href: href.teacherChallenges() }];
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
  const togetherStanding = duel.kind === "together" ? standing.together : undefined;
  /** Tageswertung: Tagessiege je Klasse (der Server füllt sie nur bei practice.dayWins) */
  const dayWinsMap = duel.settings.practice?.dayWins ? standing.dayWins : undefined;
  const winsOf = (classId: string) => dayWinsMap?.[classId] ?? 0;
  const countCfg = duel.settings.practice ?? duel.settings.together;
  const unitWord = unitText(countCfg?.unit);
  const goal = duel.settings.mastery?.goalPercent ?? 0;
  const value = (classId: string) => values[classId] ?? 0;
  const scale = mastery ? 100 : Math.max(1, ...duel.classes.map((entry) => value(entry.classId))) * 1.1;
  /** Tage des Duells insgesamt (Maß der Tagessiege-Balken) */
  const dayTotal = Math.max(1, Math.round((Date.parse(duel.endsOn + "T12:00:00Z") - Date.parse(duel.startsOn + "T12:00:00Z")) / 86400000) + 1);
  const winnerClass = duel.classes.find((entry) => entry.classId === winner?.classId);
  const isOwner = duel.createdBy === userId;
  const live = duel.state === "running" || duel.state === "ended";
  const ids = duel.classes.map((entry) => entry.classId);
  // Rang und Abstand auf den angezeigten (gerundeten) Werten, damit „führt“ und „−0“ nie im Widerspruch zur Anzeige stehen
  const shown = (classId: string) => mastery ? Math.round(value(classId)) : Math.round(value(classId) * 10) / 10;
  // mit Tageswertung zählen zuerst die Tagessiege, bei Gleichstand der Gesamtwert (wie der Server den Sieger bestimmt)
  const ranked = rankValues(ids, dayWinsMap ? (classId) => winsOf(classId) * 1_000_000 + shown(classId) : shown);
  const rankOf = (classId: string) => ranked.find((entry) => entry.id === classId);
  const gains = !mastery ? dayGains(standing) : null;
  const todayGain = running && gains?.isToday ? gains.gain : null;
  const hotId = todayGain ? topGainer(ids, todayGain) : null;
  const gap = leadGap(ranked);
  const leader = duel.classes.find((entry) => entry.classId === ranked[0]?.id);
  const countRule = { fromHour: countCfg?.fromHour ?? 0, toHour: countCfg?.toHour ?? 24, startsOn: duel.startsOn, endsOn: duel.endsOn };
  // Endspurt (letzter Tag, solange gezählt wird), Siegerehrung (vorbei oder letzter Tag nach dem Zeitfenster), knappes Rennen der beiden Ersten
  const sprint: Endspurt = duel.state === "running" ? endspurt(now, countRule) : { active: false, minutesLeft: 0, left: "" };
  const finished = duel.state === "ended" || (duel.state === "running" && timeLeft(now, countRule).phase === "over");
  const closeRace = duel.state === "running" && !winnerClass && !dayWinsMap && ranked.length >= 2 && isCloseRace(ranked[0].value, ranked[1].value, mastery ? CLOSE_FLOOR.points : CLOSE_FLOOR.perKid);
  // Abstand nur zum direkt Vorderen, leise und nur, wenn er aufholbar wirkt (höchstens ein Drittel des Werts davor)
  const toFront = (classId: string): { gap: number; rank: number } | null => {
    const at = ranked.findIndex((entry) => entry.id === classId);
    if (at < 0) return null;
    if (dayWinsMap) return null;
    const front = ranked.slice(0, at).reverse().find((entry) => entry.value > ranked[at].value);
    return front && front.value - ranked[at].value <= front.value / 3 ? { gap: front.value - ranked[at].value, rank: front.rank } : null;
  };
  // Geheime Phase: standardmäßig verdeckt (wie die Kinder), „ansehen“ gilt nur lokal; die Siegerehrung ist dann die Auflösung
  const secret = duel.kind === "practice" && standing.secret ? secretNow(standing.secret, berlinToday(), now, { result: true }) : null;
  const covered = !!secret && !peek;
  const activeOnly = !!duel.settings.practice?.activeOnly;
  const denomText = (entry: DuelClass) => (activeOnly ? `je übendem Kind, Tag für Tag (${entry.active ?? 0} von ${entry.kids} dabei)` : "je Kind der Klasse");
  const ceremonyButton = live && finished && duel.classes.length > 0 && !secret && duel.kind !== "together"
    ? <button type="button" className="button primary tch-big-button" onClick={() => setCeremony(true)}><PartyPopper size={22} aria-hidden="true" /> Siegerehrung starten</button>
    : null;
  const topValue = ranked[0]?.value ?? 0;
  const tied = ranked.filter((entry) => entry.rank === 1).length;
  const tiedWord = tied === ranked.length ? (ranked.length === 2 ? "beide" : "alle") : `${tied} Klassen`;
  // Tageswertung: Lage nach Tagessiegen (Gleichstand der Tagessiege entscheidet der Gesamtwert), dazu wer heute vorn liegt
  const dayWinsTied = ranked.length < 2 || ranked[0].value === ranked[1].value;
  // Tageswertung, läuft heute: der Stand von heute groß (Balken und Zahl), die Tagessiege klein daneben (wie auf der Karte der Kinder)
  const dayView = !!dayWinsMap && duel.state === "running" && !!todayGain;
  const todayOf = (classId: string) => (todayGain ? todayGain(classId) : 0);
  const todayRanked = dayView ? rankValues(ids, todayOf) : [];
  const todayTop = todayRanked[0]?.value ?? 0;
  const todayLeaderId = dayView && todayTop > 0 && todayRanked.filter((entry) => entry.rank === 1).length === 1 ? todayRanked[0]!.id : null;
  const todayLeader = duel.classes.find((entry) => entry.classId === todayLeaderId);
  const todayScale = Math.max(1, todayTop) * 1.15;
  // Kinder, die heute Punkte geholt haben (nur „nur aktive Kinder“; der Nenner bleibt die Zahl der bis heute aktiven Kinder)
  const todayKids = dayView && gains?.isToday ? standing.days?.[gains.index]?.kids : undefined;
  const hotName = hotId ? duel.classes.find((entry) => entry.classId === hotId)?.name : undefined;
  const dayWinsText = `Tagessiege: ${duel.classes.map((entry) => `${entry.name} ${winsOf(entry.classId)}`).join(" · ")}`;
  const dayWinsSub = `${dayWinsText}${ranked.length >= 2 && !dayWinsTied && winsOf(ranked[0].id) === winsOf(ranked[1].id) ? ". Gleich viele Tagessiege, der Gesamtwert entscheidet" : ""}${hotName ? `. Heute vorn: ${hotName}` : ""}`;
  const tieText = gap > 0 ? `${closeRace ? "knapp, " : ""}mit ${oneDecimal(gap)} Punkten je Kind Vorsprung`
    : topValue <= 0 ? "Es geht gleich los"
      : ranked.length < 2 ? `${oneDecimal(topValue)} Punkte je Kind` : `${tiedWord} gleichauf mit ${oneDecimal(topValue)} Punkten je Kind`;
  // aufrunden: „0 %“ erscheint nur, wenn das Ziel erreicht ist
  const restToGoal = Math.max(0, Math.ceil(goal - Math.max(0, ...ids.map(value))));

  // „Bearbeiten …“ sichtbar neben dem Titel (nicht im ⋯-Menü); beendet: ein Satz statt des Knopfs
  const edit = !isOwner ? null
    : duel.state === "invited" || duel.state === "running"
      ? <button type="button" className="button secondary" disabled={busy} onClick={() => setEditing(true)}><Pencil size={18} aria-hidden="true" /> Bearbeiten …</button>
      : duel.state === "ended" ? <span className="tch-locked">Beendet. Nicht mehr änderbar.</span> : null;
  const menu = isOwner ? (
    <Pop label="Weitere Aktionen" className="row-more" disabled={busy} button={<MoreHorizontal size={22} />}>
      {(close) => (
        <>
          {duel.state !== "ended" && <MenuItem icon={<CircleStop size={18} />} label="Beenden …" onClick={() => { close(); setConfirm("end"); }} />}
          <MenuItem icon={<Trash2 size={18} />} label="Löschen …" danger onClick={() => { close(); setConfirm("delete"); }} />
        </>
      )}
    </Pop>
  ) : null;

  const leadText = !live ? null
    : winnerClass
      ? (mastery
        ? <><strong>{winnerClass.name}</strong> hat das Ziel zuerst erreicht.</>
        : dayWinsMap ? <><strong>{winnerClass.name}</strong> hat die meisten Tage gewonnen.</> : <><strong>{winnerClass.name}</strong> hat die meisten Punkte je Kind.</>)
      : mastery ? `Wer zuerst ${goal} % sicher ist, gewinnt.` : dayWinsMap ? "Wer die meisten Tage gewinnt, gewinnt." : "Wer die meisten Punkte je Kind sammelt, gewinnt.";

  return (
    <main className={"page teacher-page tch-page tch-detail"}>
      <PageHead
        crumbs={crumbs}
        title={duelTitle(duel)}
        actions={<>{ceremonyButton}{edit}{menu}</>}
        meta={<><span className={"tch-state " + (duel.state === "running" ? "running" : duel.state === "invited" ? "forming" : "ended")}>{duelStateText(duel)}</span><span>{DUEL_KIND_TEXT[duel.kind]}</span><span>{rangeText(duel.startsOn, duel.endsOn)}</span>{duel.settings.mastery && <span>{duel.settings.mastery.topicsLabel ?? duel.settings.mastery.topic.label}</span>}{togetherStanding && <span>Gesamtziel: {goalDaysText(togetherStanding)}, {togetherStanding.totalGoal} {unitWord}</span>}{dayWinsMap && <span>Tageswertung</span>}{countCfg?.weightSteps && countCfg.unit !== "tasks" && <span>Mehr Schritte, mehr Punkte</span>}</>}
      />
      {error && <ErrorBox message={error} onRetry={() => void reload()} />}
      {duel.edited && !isOwner && <p className="tch-note" role="status">Geändert von {duel.edited.by || "der einladenden Lehrkraft"} am {new Date(duel.edited.at).toLocaleDateString("de-DE", { day: "numeric", month: "numeric", year: "numeric" })}</p>}

      {secret && (
        <div className="tch-secret" role="status">
          <Lock size={22} aria-hidden="true" />
          <p className="tch-secret-text">
            <strong>Geheime Phase:</strong> {secret.frozen ? `Die Kinder sehen den Stand von ${secret.sinceText}. Auflösung ${secret.revealText}.` : `${secret.line}.`}
            {!isOwner && " Die einladende Lehrkraft kann vorher auflösen."}
          </p>
          <span className="tch-secret-actions">
            <button type="button" className="button secondary" onClick={() => setPeek(!peek)} aria-pressed={peek}>
              {peek ? <><EyeOff size={18} aria-hidden="true" /> Wieder verdecken</> : <><Eye size={18} aria-hidden="true" /> Stand ansehen (nur für mich)</>}
            </button>
            {isOwner && (
              <>
                <button type="button" className="link-button small" disabled={busy} onClick={() => { revealed.current = false; setRevealAsk(true); }}>Ohne Zeremonie auflösen</button>
                <button type="button" className="button primary" disabled={busy} onClick={() => { revealed.current = false; setRevealing(true); }}><Trophy size={18} aria-hidden="true" /> Endergebnis auflösen</button>
              </>
            )}
          </span>
        </div>
      )}

      {live && togetherStanding ? (
        <section aria-labelledby="td-together" className="tch-today">
          <h2 className="group-title" id="td-together">Gemeinsames Ziel</h2>
          {duel.state === "running" && <EndspurtLine sprint={sprint} toHour={countRule.toHour} />}
          <div className="td-board">
            <p className="td-board-text" role="status">
              <span className="td-board-big">{duel.state === "ended"
                ? togetherStanding.reached ? <><Trophy size={28} aria-hidden="true" />Geschafft! Alle Klassen zusammen haben das Ziel erreicht.</> : "Das Ziel war diesmal nicht ganz erreicht"
                : togetherStanding.reached ? <><Trophy size={28} aria-hidden="true" />Das gemeinsame Ziel ist erreicht</> : `${togetherCount(togetherStanding.total, unitWord)} von ${togetherStanding.totalGoal}`}</span>
              <span className="td-board-sub">{goalDaysText(togetherStanding)}, das sind {togetherStanding.totalGoal} {unitWord}. Es gibt keine Sieger.</span>
            </p>
            {duel.state === "running" && (
              <div className="td-board-side">
                <PracticingNow count={Object.values(practicing).reduce((sum, n) => sum + n, 0)} className="cl-practicing-big" />
                {!sprint.active && <TimeLeftChip rule={countRule} />}
              </div>
            )}
          </div>
          <TogetherView units={duelUnits(duel, "teacher")} together={togetherStanding} unitWord={unitWord} todayDate={berlinToday()} ended={duel.state === "ended"} legend="Der Strich zeigt das Tagesziel. Jede Klasse hat ihre Farbe." />
          <ul className="td-rules-list">
            <li><span className="td-rule-icon" aria-hidden="true"><Clock size={18} /></span><span>{countRule.fromHour} bis {countRule.toHour} Uhr</span></li>
            {countCfg?.capPerBlock ? <li><span className="td-rule-icon" aria-hidden="true"><Layers size={18} /></span><span>je Kind und Übung höchstens {countCfg.capPerBlock} Aufgaben am Tag</span></li> : null}
            {countCfg?.capPerKidDay ? <li><span className="td-rule-icon" aria-hidden="true"><Gauge size={18} /></span><span>je Kind höchstens {countCfg.capPerKidDay} {unitWord} am Tag</span></li> : null}
            {countCfg?.weightSteps && countCfg.unit !== "tasks" ? <li><span className="td-rule-icon" aria-hidden="true"><Scale size={18} /></span><span>Mehr Schritte, mehr Punkte. {WEIGHT_STEPS_HINT}</span></li> : null}
            {(countCfg?.topicsLabel ?? countCfg?.topic?.label) ? <li><span className="td-rule-icon" aria-hidden="true"><BookOpen size={18} /></span><span>{countCfg?.topicsLabel ?? countCfg?.topic?.label}</span></li> : null}
          </ul>
        </section>
      ) : live && covered ? (
        <section aria-labelledby="td-bars" className="tch-today">
          <h2 className="group-title" id="td-bars">Punkte je Schüler:in</h2>
          {duel.state === "running" && <EndspurtLine sprint={sprint} toHour={countRule.toHour} />}
          <div className="tcx-head">
            <p className="tcx-lead" role="status"><Lock size={20} aria-hidden="true" /> <span>Der Stand ist verdeckt. Alle zählen weiter.</span></p>
            {duel.state === "running" && !sprint.active && <div className="tcx-side"><TimeLeftChip rule={countRule} /></div>}
          </div>
          <ul className="tch-bars tcx-covered">
            {duel.classes.map((entry, index) => (
              <li key={entry.classId} className="tch-bar-row td-bar-row" style={{ ["--tc" as string]: teamColor(index) }}>
                <span className="td-rank" aria-hidden="true" />
                <span className="tch-bar-who"><span className="tch-bar-name">{entry.name}</span><span className="muted td-teacher">{entry.teacher}</span></span>
                <span className="tch-bar-track" role="img" aria-label={`${entry.name}: Stand geheim`}><Lock className="tcx-lock" size={20} aria-hidden="true" /></span>
                <span className="tch-bar-points tcx-secret-word">Geheim</span>
              </li>
            ))}
          </ul>
        </section>
      ) : live ? (
        <section aria-labelledby="td-bars" className="tch-today">
          <h2 className="group-title" id="td-bars">{mastery ? "Schüler:innen, die das Thema sicher können" : dayView ? "Heute" : dayWinsMap ? "Tagessiege" : "Punkte je Schüler:in"}</h2>
          {duel.state === "running" ? (
            <>
            <EndspurtLine sprint={sprint} toHour={countRule.toHour} />
            <div className="td-board">
              <p className="td-board-text" role="status">
                {winnerClass ? (
                  <span className="td-board-big"><Trophy size={28} aria-hidden="true" />{leadText}</span>
                ) : (
                  <>
                    <span className="td-board-big">{dayView ? (todayTop <= 0 ? "Heute geht es gleich los" : todayLeader ? `Heute vorn: ${todayLeader.name}` : "Heute gleichauf") : dayWinsMap ? (dayWinsTied ? (ranked[0]?.value ?? 0) <= 0 ? "Es geht gleich los" : "Gleichstand" : `${leader?.name ?? ""} führt`) : gap > 0 && leader ? `${leader.name} führt` : "Gleichstand"}</span>
                    <span className="td-board-sub">
                      {mastery ? `noch ${restToGoal} % bis zum Ziel${closeRace && gap > 0 ? `, knapp: ${Math.round(gap)} Prozentpunkte Vorsprung` : ""}` : dayView ? (dayWinsTied ? "Insgesamt gleichauf" : `Insgesamt vorn: ${leader?.name ?? ""}`) : dayWinsMap ? dayWinsSub : tieText}
                    </span>
                  </>
                )}
              </p>
              <div className="td-board-side">
                <PracticingNow count={Object.values(practicing).reduce((sum, n) => sum + n, 0)} className="cl-practicing-big" />
                {!sprint.active && <TimeLeftChip rule={countRule} />}
              </div>
            </div>
            </>
          ) : (
            <p className="tch-lead" role="status">{winnerClass && <Trophy size={20} aria-hidden="true" />}{leadText}</p>
          )}
          <ul className="tch-bars">
            {duel.classes.map((entry, index) => (
              <li key={entry.classId} className={"tch-bar-row td-bar-row" + (winner?.classId === entry.classId ? " won" : "")} style={{ ["--tc" as string]: teamColor(index) }}>
                <span className="td-rank">{(dayView ? todayRanked.find((r) => r.id === entry.classId)?.rank : rankOf(entry.classId)?.rank) ?? index + 1}.</span>
                <span className="tch-bar-who"><span className="tch-bar-name">{entry.name}</span><span className="muted td-teacher">{entry.teacher}</span>{todayKids && <span className="muted td-teacher td-denom">heute {todayKids[entry.classId] ?? 0} {(todayKids[entry.classId] ?? 0) === 1 ? "Kind" : "Kinder"} mit Punkten</span>}{!mastery && <span className="muted td-teacher td-denom">{denomText(entry)}</span>}{todayGain && !dayView && (
                    <span className={"td-gain-chip" + (hotId === entry.classId ? " hot" : "")}>
                      {hotId === entry.classId && <Flame size={16} aria-hidden="true" />}+{oneDecimal(todayGain(entry.classId))} heute{hotId === entry.classId && <span className="td-sr">, stärkste Klasse heute</span>}
                    </span>
                  )}<PracticingNow count={practicing[entry.classId]} className="td-practicing" /></span>
                <span className="tch-bar-track" role="img" aria-label={dayView ? `${entry.name}: heute ${oneDecimal(todayOf(entry.classId))} Punkte je Kind${todayLeaderId === entry.classId ? ", heute vorn" : ""}, ${winsOf(entry.classId)} ${winsOf(entry.classId) === 1 ? "Tagessieg" : "Tagessiege"}, insgesamt ${duelValueText(duel, value(entry.classId))}` : dayWinsMap ? `${entry.name}: ${winsOf(entry.classId)} ${winsOf(entry.classId) === 1 ? "Tagessieg" : "Tagessiege"}, ${duelValueText(duel, value(entry.classId))} Punkte je Kind` : `${entry.name}: ${duelValueText(duel, value(entry.classId))}${mastery ? ` von ${goal} % Ziel` : " Punkte je Kind"}`}>
                  <span className="tch-bar-fill" style={{ width: `${Math.min(100, (dayView ? todayOf(entry.classId) / todayScale : (dayWinsMap ? winsOf(entry.classId) : value(entry.classId)) / (dayWinsMap ? dayTotal : scale)) * 100)}%` }} />
                  {mastery && <span className="tch-bar-goal" style={{ left: `${goal}%` }}>{index === 0 && <span>{goal} %</span>}</span>}
                </span>
                <span className="tch-bar-points td-points">
                  {dayView
                    ? <>
                        <span className="td-today"><LiveNumber value={todayOf(entry.classId)} format={oneDecimal} />{todayLeaderId === entry.classId && <Crown size={22} className="td-crown" aria-hidden="true" />}</span>
                        <span className="td-wins" aria-hidden="true"><Trophy size={16} className="kid-cup" /> {winsOf(entry.classId)}</span>
                      </>
                    : dayWinsMap
                    ? <><LiveNumber value={winsOf(entry.classId)} format={(n) => String(Math.round(n))} /><small className="td-behind">{duelValueText(duel, value(entry.classId))} Punkte je Kind</small></>
                    : <LiveNumber value={value(entry.classId)} format={(n) => duelValueText(duel, n)} />}
                  {!dayView && (() => { const front = toFront(entry.classId); return front && <small className="td-behind">{`${duelValueText(duel, front.gap)} bis Platz ${front.rank}`}</small>; })()}
                </span>
              </li>
            ))}
          </ul>
          {dayView && <p className="muted td-key"><Crown size={14} className="td-crown" aria-hidden="true" /> heute vorn · <Trophy size={14} className="kid-cup" aria-hidden="true" /> Tagessiege</p>}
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
          {duel.state !== "declined" && <p className="muted tch-hint">Es geht los, sobald zwei Klassen dabei sind. Wer später zusagt, steigt dann noch ein.</p>}
        </section>
      )}

      {dayWinsMap && live && !covered && days && days.length > 0 && (
        <section aria-labelledby="td-daywins">
          <DaysHeading />
          <ul className="td-wait-list">
            {days.map((day, index) => {
              const open = duel.state === "running" && day.date >= berlinToday();
              const dayWinner = duel.classes.find((entry) => entry.classId === day.winner);
              return (
                <li key={day.date} className="td-wait">
                  <strong>{shortDate(day.date)}</strong>
                  <span className="muted">{duel.classes.map((entry) => `${entry.name} ${oneDecimal(gainAt(days, index, entry.classId))}`).join(" · ")}</span>
                  <span className={"td-tag" + (dayWinner ? " own" : "")}>{open ? (dayWinner ? `${dayWinner.name} vorn` : "läuft") : dayWinner ? `${dayWinner.name} gewinnt` : "kein Sieger"}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {duel.state === "running" && duel.invited && duel.invited.length > 0 && (
        <section aria-labelledby="td-invited">
          <h2 className="group-title" id="td-invited">Eingeladen</h2>
          <ul className="td-wait-list">
            {duel.invited.map((entry) => (
              <li key={entry.classId} className="td-wait">
                <strong>{entry.name}</strong><span className="muted">{entry.teacher}</span>
                <span className="td-tag">wartet auf Zustimmung</span>
              </li>
            ))}
          </ul>
          <p className="muted tch-hint">Das Duell läuft für die anderen Klassen. Sagt eine Klasse zu, zählt sie ab dann mit, bei „Wer übt mehr“ und „Alle zusammen“ rückwirkend ab Beginn.</p>
        </section>
      )}

      {!mastery && live && !covered && days && days.length > 1 && <Curve standing={standing} />}

      {ceremony && <DuelCeremony standing={standing} onClose={() => setCeremony(false)} />}
      {revealing && <DuelCeremony standing={standing} onDone={doReveal} onClose={() => setRevealing(false)} />}
      {revealAsk && (
        <ConfirmDialog title="Ohne Zeremonie auflösen?" text="Die Kinder sehen sofort den vollständigen Stand und das Ergebnis." confirmLabel="Auflösen" onCancel={() => setRevealAsk(false)}
          onConfirm={() => { setRevealAsk(false); doReveal(); }} />
      )}
      {editing && <EditDuelDialog duel={duel} classGrade={classes?.find((item) => item.id === duel.classes[0]?.classId)?.grade ?? null} onSaved={setStanding} onClose={() => setEditing(false)} />}
      {confirm === "end" && (
        <ConfirmDialog title="Duell beenden?" text="Danach zählen keine Punkte mehr. Der Stand bleibt für die Klassen noch 7 Tage sichtbar." confirmLabel="Beenden" danger onCancel={() => setConfirm(null)}
          onConfirm={() => { setConfirm(null); void run(() => duelApi.end(duelId)); }} />
      )}
      {confirm === "delete" && (
        <ConfirmDialog title="Duell löschen?" text="Der Stand verschwindet für alle Klassen. Das lässt sich nicht rückgängig machen." confirmLabel="Löschen" danger onCancel={() => setConfirm(null)}
          onConfirm={() => { setConfirm(null); void run(async () => { await duelApi.remove(duelId); navigate(classBack?.href ?? href.teacherChallenges()); }); }} />
      )}
    </main>
  );
}

/** Schlichte Kurve: Punkte je Kind über die Tage, eine Linie je Klasse */
/** „Die Tage“ mit Info-Knopf: die Regel steht erst nach dem Antippen da, die Seite bleibt kurz */
function DaysHeading() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="td-days-head">
        <h2 className="group-title" id="td-daywins">Die Tage</h2>
        <KidInfoButton open={open} onToggle={() => setOpen(!open)} label="Erklärung zur Tageswertung" />
      </div>
      {open && <p className="muted tch-hint" role="note">{DAY_WINS_SENTENCE} Jeden Tag gewinnt die Klasse mit den meisten Punkten je Kind an diesem Tag. Bei Gleichstand oder ohne Punkte gibt es keinen Tagessieger.</p>}
    </>
  );
}

function Curve({ standing }: { standing: DuelStanding }) {
  const { duel, days = [] } = standing;
  const W = 640, H = 220, L = 50, R = 62, T = 16, B = 34;
  const max = Math.max(1, ...days.flatMap((day) => duel.classes.map((entry) => day.values[entry.classId] ?? 0)));
  const x = (i: number) => L + (days.length === 1 ? 0 : (i / (days.length - 1)) * (W - L - R));
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const step = Math.max(1, Math.ceil(days.length / 7));
  const today = berlinToday();
  const dg = dayGains(standing);
  const i1 = dg?.index ?? days.length - 1;
  const gain = dg?.gain ?? (() => 0);
  const hotId = dg?.isToday ? topGainer(duel.classes.map((entry) => entry.classId), gain) : null;
  const practice = duel.settings.practice;
  // Endwerte als Beschriftung am letzten Punkt; liegen Werte nah beieinander, rücken die Beschriftungen auseinander
  // von unten nach oben auseinanderrücken, damit nichts über die Achse hinausläuft
  const endY = duel.classes.map((entry, index) => ({ index, y: y(days[days.length - 1]?.values[entry.classId] ?? 0) })).sort((a, b) => b.y - a.y);
  // erst nach oben auseinander, dann von oben nach unten: stoßen die Beschriftungen oben an (fast gleicher Höchststand), rücken
  // die unteren nach unten, statt am Rand übereinander zu liegen
  const GAP = 18;
  endY.forEach((item, i) => { if (i > 0) item.y = Math.min(item.y, endY[i - 1].y - GAP); });
  for (let i = endY.length - 1; i >= 0; i--) endY[i].y = i === endY.length - 1 ? Math.max(T + 4, endY[i].y) : Math.max(endY[i].y, endY[i + 1].y + GAP);
  const labelY = (index: number) => endY.find((item) => item.index === index)?.y ?? 0;
  const lastDay = days[days.length - 1];
  const rules: { icon: ReactNode; text: string }[] = [
    ...(practice ? [{ icon: <Clock size={18} />, text: `${practice.fromHour} bis ${practice.toHour} Uhr` }] : []),
    practice?.activeOnly
      ? { icon: <Users size={18} />, text: `${duel.classes.map((entry) => `${entry.name}: ${entry.active ?? 0} von ${entry.kids}`).join(" · ")} Kindern dabei` }
      : { icon: <Users size={18} />, text: `${duel.classes.map((entry) => `${entry.name}: ${entry.kids}`).join(" · ")} Kinder` },
    { icon: <Scale size={18} />, text: practice?.activeOnly ? "Je Tag: Punkte ÷ Kinder, die an dem Tag geübt haben; die Tage zählen zusammen" : "Punkte ÷ Kinder, faire Chancen bei jeder Klassengröße" },
    ...(practice?.capPerBlock ? [{ icon: <Layers size={18} />, text: `je Kind und Übung höchstens ${practice.capPerBlock} Aufgaben am Tag` }] : []),
    ...(practice?.capPerKidDay ? [{ icon: <Gauge size={18} />, text: `je Kind höchstens ${practice.capPerKidDay} ${unitText(practice.unit)} am Tag` }] : []),
    ...(practice?.dayWins ? [{ icon: <CalendarCheck size={18} />, text: "Tageswertung: Jeder Tag zählt einzeln, ein Endspurt entscheidet nur den letzten Tag" }] : []),
    ...(practice?.weightSteps && practice.unit !== "tasks" ? [{ icon: <Scale size={18} />, text: "Mehr Schritte, mehr Punkte" }] : []),
    ...(practice?.secretFromHour !== undefined ? [{ icon: <Lock size={18} />, text: `am letzten Abend ab ${practice.secretFromHour} Uhr geheim, Auflösung um ${practice.revealHour ?? 8} Uhr` }] : []),
    ...((practice?.topicsLabel ?? practice?.topic?.label) ? [{ icon: <BookOpen size={18} />, text: (practice?.topicsLabel ?? practice?.topic?.label) as string }] : []),
  ];
  return (
    <section aria-labelledby="td-curve" className="td-history">
      <div className="td-history-chart">
      <h2 className="group-title" id="td-curve">Verlauf</h2>
      <div className="td-chart-card">
      <svg className="td-curve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Punkte je Kind über die Tage">
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--line-strong)" />
        <line x1={L} y1={T} x2={L} y2={H - B} stroke="var(--line-strong)" />
        <text x={L - 6} y={T + 4} textAnchor="end" className="td-axis">{max.toLocaleString("de-DE", { maximumFractionDigits: 1 })}</text>
        <text x={L - 6} y={H - B + 4} textAnchor="end" className="td-axis">0</text>
        {days.map((day, i) => (i % step === 0 || i === days.length - 1) && <text key={day.date} x={x(i)} y={H - 12} textAnchor="middle" className="td-axis">{shortDate(day.date)}</text>)}
        {duel.classes.map((entry, index) => (
          <g key={entry.classId} stroke={teamColor(index)} fill={teamColor(index)}>
            <polyline fill="none" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" points={days.map((day, i) => `${x(i)},${y(day.values[entry.classId] ?? 0)}`).join(" ")} />
            {days.map((day, i) => <circle key={day.date} cx={x(i)} cy={y(day.values[entry.classId] ?? 0)} r={i === days.length - 1 ? 6 : 3.5} stroke="none" />)}
            <text x={x(days.length - 1) + 10} y={labelY(index) + 4} stroke="none" className="td-end-label">{oneDecimal(lastDay?.values[entry.classId] ?? 0)}</text>
          </g>
        ))}
      </svg>
      <ul className="td-legend">
        {duel.classes.map((entry, index) => <li key={entry.classId}><span className="td-swatch" style={{ background: teamColor(index) }} /> {entry.name}</li>)}
      </ul>
      </div>
      </div>
      <aside className="td-side-col" aria-labelledby="td-side-today">
        <h2 className="group-title" id="td-side-today">{days[i1]?.date === today ? "Heute dazu" : `Am ${shortDate(days[i1]?.date ?? today)} dazu`}</h2>
        <div className="td-side">
          <ul className="td-side-list">
            {duel.classes.map((entry, index) => {
              const hot = hotId === entry.classId;
              return (
                <li key={entry.classId} className={hot ? "hot" : undefined}>
                  <span className="td-swatch" style={{ background: teamColor(index) }} />
                  <span className="td-side-name">{entry.name}</span>
                  {hot && <Flame size={18} aria-label="Stärkste Klasse heute" role="img" />}
                  <span className="td-side-value"><LiveNumber value={gain(entry.classId)} format={(n) => "+" + oneDecimal(n)} /></span>
                </li>
              );
            })}
          </ul>
          <p className="muted td-side-unit">Punkte je Kind</p>
        </div>
        <h2 className="group-title td-rules-title" id="td-rules-title">So wird gezählt</h2>
        <section className="td-rules" aria-labelledby="td-rules-title">
          <ul className="td-rules-list">
            {rules.map((rule, i) => <li key={i}><span className="td-rule-icon" aria-hidden="true">{rule.icon}</span><span>{rule.text}</span></li>)}
          </ul>
        </section>
      </aside>
    </section>
  );
}

const joinNames = (names: string[]) => (names.length <= 1 ? names.join("") : names.slice(0, -1).join(", ") + " und " + names[names.length - 1]);

/** Tagessiege je Klasse aus dem Verlauf (ältere Duelle ohne Tageswertung): an jedem Tag die Klasse mit dem eindeutig größten Zuwachs */
function derivedDayWins(standing: DuelStanding): Record<string, number> {
  const wins: Record<string, number> = {};
  const days = standing.days ?? [];
  const ids = standing.duel.classes.map((entry) => entry.classId);
  days.forEach((_day, i) => {
    const top = topGainer(ids, (id) => gainAt(days, i, id));
    if (top) wins[top] = (wins[top] ?? 0) + 1;
  });
  return wins;
}

/** Siegerehrung „Klasse gegen Klasse“: practice nach Punkten je Kind; mastery: wer das Ziel zuerst erreicht hat, steht oben */
function DuelCeremony({ standing, onClose, onDone }: { standing: DuelStanding; onClose: () => void; /** nach der Ehrung (Auflösung der geheimen Phase) */ onDone?: () => void }) {
  const { duel, values, winner } = standing;
  const mastery = duel.kind === "mastery";
  const unit = unitText(duel.settings.practice?.unit);
  const ids = duel.classes.map((entry) => entry.classId);
  const shownValue = (id: string) => (mastery ? Math.round(values[id] ?? 0) : Math.round((values[id] ?? 0) * 10) / 10);
  // Tageswertung: Platz nach Tagessiegen, bei Gleichstand nach dem Gesamtwert
  const byValue = rankValues(ids, (id) => (standing.dayWins && duel.settings.practice?.dayWins ? (standing.dayWins[id] ?? 0) * 1_000_000 + shownValue(id) : shownValue(id)));
  // mastery mit Zielsieger: dieser Platz 1, die anderen danach nach Stand (eigene Plätze)
  const order = mastery && winner && ids.includes(winner.classId)
    ? [{ id: winner.classId, rank: 1 }, ...byValue.filter((entry) => entry.id !== winner.classId).map((entry, i) => ({ id: entry.id, rank: i + 2 }))]
    : byValue.map((entry) => ({ id: entry.id, rank: entry.rank }));
  const official = !!duel.settings.practice?.dayWins && !!standing.dayWins;
  const dw = standing.dayWins ?? derivedDayWins(standing);
  const bestOf = (id: string) => (official ? dw[id] ?? 0 : shownValue(id));
  const best = Math.max(0, ...ids.map(bestOf));
  const winsWord = (n: number) => `${Math.round(n)} ${Math.round(n) === 1 ? "Tagessieg" : "Tagessiege"}`;
  const entries: CeremonyEntry[] = order.map(({ id, rank }, index) => {
    const cls = duel.classes.find((entry) => entry.classId === id)!;
    const v = shownValue(id);
    let praise: string;
    if (mastery) praise = cls.kids > 0 ? `${Math.round((v / 100) * cls.kids)} von ${cls.kids} Kindern sicher` : "Mit dabei gewesen";
    else {
      const total = duel.settings.practice?.activeOnly && cls.points !== undefined ? cls.points : Math.round((values[id] ?? 0) * (duel.settings.practice?.activeOnly ? cls.active ?? 0 : cls.kids));
      const wins = dw[id] ?? 0;
      praise = total > 0 ? `${total} ${unit} gemeinsam geübt${wins > 0 ? `, ${wins} ${wins === 1 ? "Tagessieg" : "Tagessiege"}` : ""}` : "Mit dabei gewesen";
    }
    return {
      id, name: cls.name, color: teamColor(duel.classes.findIndex((entry) => entry.classId === id)), rank: index === 0 ? 1 : rank, value: official ? dw[id] ?? 0 : v,
      format: (n) => (official ? winsWord(n) : duelValueText(duel, n)), fraction: mastery ? v / 100 : best > 0 ? bestOf(id) / best : 0, praise,
    };
  });
  const top = mastery && winner ? [winner.classId] : order.filter((entry) => entry.rank === 1 && (shownValue(entry.id) > 0 || (official && (dw[entry.id] ?? 0) > 0))).map((entry) => entry.id);
  const names = top.map((id) => duel.classes.find((entry) => entry.classId === id)?.name ?? "");
  const topText = (id: string) => (mastery ? `${shownValue(id)} % sicher` : official ? `${winsWord(dw[id] ?? 0)}, ${oneDecimal(shownValue(id))} ${unit} je Kind` : `${oneDecimal(shownValue(id))} ${unit} je Kind`);
  const banner = top.length === 0 ? "Alle haben mitgemacht" : top.length > 1 ? `Geteilter Sieg: ${joinNames(names)}` : mastery ? `Zuerst am Ziel: ${names[0]}` : `Sieger: ${names[0]}`;
  const sub = top.length === 0 ? "Danke an alle Klassen" : top.length > 1 ? `je ${topText(top[0])}` : topText(top[0]);
  return <Siegerehrung title={duelTitle(duel)} entries={entries} winnerIds={top} banner={banner} bannerSub={sub} onClose={onClose} onDone={onDone} />;
}
