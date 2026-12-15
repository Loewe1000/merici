// Karten „Klasse gegen Klasse“ für die Startseite des Kindes (gebündelt über GET /api/home-cards, homeCards.ts): Balken je Klasse, eigene Klasse hervorgehoben.
// practice: Punkte je Kind (ohne Zahlen), mit Tageswertung (dayWins) Tagessiege und der Stand von heute; mastery: Thema, Prozent sicher, Ziellinie bei goalPercent;
// together („Alle zusammen“ mit mehreren Klassen): gemeinsames Ziel mit der generischen TogetherView, Klassen als Einheiten, keine Sieger.
// Einbindung: <KidDuelCards /> in StudentHome, keine Props. Ohne Duelle erscheint nichts.
import "../skeleton.css";
import { CheckCircle2, Equal, Flag, Handshake, Sparkles, Sprout, Swords, TrendingUp, Trophy } from "lucide-react";
import type { Duel, DuelClass, DuelStanding, StudentDuelView } from "../../shared/duel-types";
import type { TogetherStanding } from "../../shared/challenge-types";
import { challengeUi } from "@app/src/ui/challenge.app";
import { useHomeCards, useHomeCardsSettled } from "./homeCards";
import { HomeCardPlaceholders } from "../KidHomeSkeleton";
import { KidCountHint } from "./KidCountHint";
import { berlinNow, countText, dayLabel, useMinuteClock, WEIGHT_STEPS_RULE } from "./kidChallengeUtil";
import { CLOSE_FLOOR, endspurt, oneDecimal, PracticingNow, rankValues, timeLeft } from "./challengeLive";
import { KidEndspurt, KidRaceHint, KidSecret } from "./KidFestive";
import { duelSecretAhead, secretNow } from "./secretPhase";
import { amountText, raceHint } from "./kidRace";
import { TogetherView, type TogetherUnit } from "./TogetherView";
import { goalDaysText, togetherCount, togetherRoom, type TogetherRoom } from "./togetherUtil";
import { teamColor } from "./teamIcons";
import { KidDayBoard, type DayBoardClass } from "./KidDayBoard";
import "./kid-challenge.css";

/** Satz zur Tageswertung (Kinderkarte, Dialoge der Lehrkraft) */
export const DAY_WINS_SENTENCE = "Jeder Tag zählt einzeln, ein Endspurt entscheidet nur den letzten Tag.";

/**
 * Einheiten für TogetherView aus den Klassen eines Duells (nur die zugestimmten). Lehrkraft: Farbe als CSS-Wert (teamColor), Kinder:
 * Farbklasse kid-duel-t0 bis t3 (wie die Balken der Karte).
 */
export function duelUnits(duel: Duel, style: "teacher" | "kid"): TogetherUnit[] {
  return duel.classes.flatMap((entry, index) => (entry.acceptedAt === null ? [] : [{ id: entry.classId, name: entry.name, ...(style === "teacher" ? { color: teamColor(index) } : { colorClass: `kid-duel-t${index % 4}` }) }]));
}

/** Wert je Klasse am angegebenen Tag allein (vom Server, sonst Differenz der aufsummierten Werte, eine Stelle); null ohne diesen Tag im Verlauf */
export function dayValuesOn(standing: DuelStanding, date: string): Record<string, number> | null {
  const days = standing.days;
  const index = days?.findIndex((day) => day.date === date) ?? -1;
  if (!days || index < 0) return null;
  return Object.fromEntries(standing.duel.classes.map((entry) => [entry.classId, days[index]!.gains?.[entry.classId] ?? Math.max(0, Math.round(((days[index]!.values[entry.classId] ?? 0) - (index > 0 ? days[index - 1]!.values[entry.classId] ?? 0 : 0)) * 10) / 10)]));
}

/** Karten „Klasse gegen Klasse“. cards = Ansichten von außen (Kindersicht der Lehrkraft): dann kein Abruf. */
export function KidDuelCards({ cards: given }: { cards?: StudentDuelView[] } = {}) {
  const fromStore = useHomeCards(given === undefined);
  const views = given ?? fromStore.duels;
  const settled = useHomeCardsSettled(undefined, given === undefined);
  const shown = views.filter((view) => view.standing.duel.state === "running" || view.standing.duel.state === "ended");
  if (!settled) return <HomeCardPlaceholders kind="duels" />;
  if (shown.length === 0) return null;
  return (
    <section className="kid-teams sk-reveal" aria-label="Klasse gegen Klasse">
      {shown.map((view) => (view.standing.duel.kind === "together" && view.standing.together
        ? <KidDuelTogether key={view.standing.duel.id} view={view} together={view.standing.together} />
        : <KidDuelCard key={view.standing.duel.id} view={view} />))}
    </section>
  );
}

function KidDuelCard({ view }: { view: StudentDuelView }) {
  const clock = useMinuteClock();
  const { standing, myClassId } = view;
  const { duel, values, winner } = standing;
  const mastery = duel.kind === "mastery" ? duel.settings.mastery : undefined;
  // Tageswertung: jeder Tag zählt einzeln (Tagessiege je Klasse, dazu der Stand von heute); sonst gilt der Gesamtwert
  const dayWins = !mastery && duel.settings.practice?.dayWins && standing.dayWins ? standing.dayWins : null;
  // Klassen, die zugestimmt haben (abgelehnte oder offene fehlen in den Balken); Farbe ruhig nach Reihenfolge
  const classes = duel.classes.map((entry, index) => ({ entry, tone: index % 4 })).filter(({ entry }) => entry.acceptedAt !== null);
  const top = Math.max(0, ...classes.map(({ entry }) => (dayWins ? dayWins[entry.classId] ?? 0 : values[entry.classId] ?? 0)));
  const goal = mastery?.goalPercent ?? null;
  // Tageswertung: die Balken zählen Tage (ganze Tage des Duells als Maß), sonst Punkte je Kind
  const dayCount = Math.round((Date.parse(duel.endsOn + "T12:00:00Z") - Date.parse(duel.startsOn + "T12:00:00Z")) / 86400000) + 1;
  const scale = mastery ? 100 : dayWins ? Math.max(1, dayCount) : Math.max(1, top * 1.15);
  const winnerClass: DuelClass | undefined = winner ? duel.classes.find((entry) => entry.classId === winner.classId) : undefined;
  const iWon = !!winnerClass && winnerClass.classId === myClassId;
  // Geheime Phase (nur „Wer übt mehr“, letzter Abend): Werte bis zum Beginn eingefroren, keine Lage, kein Sieger; nach Mitternacht ist das Duell
  // schon beendet, das Ergebnis aber noch nicht aufgelöst
  const secret = duel.kind === "practice" && view.secret ? secretNow(view.secret, berlinNow(clock).day, clock, { result: true }) : null;
  const ahead = !secret ? duelSecretAhead(duel, berlinNow(clock).day) : null;
  const ended = duel.state === "ended" && !secret;
  const practice = duel.kind === "practice" && duel.state === "running" ? duel.settings.practice : undefined;
  const practiceTopic = duel.kind === "practice" ? duel.settings.practice?.topicsLabel ?? duel.settings.practice?.topic?.label : undefined;
  const todayValues = dayWins && !secret && duel.state === "running" ? dayValuesOn(standing, berlinNow(clock).day) : null;
  // Tageswertung, Stand von heute: Balken und Zahl je Klasse groß, Tagessiege klein daneben (KidDayBoard)
  const board: DayBoardClass[] | null = dayWins && todayValues ? (() => {
    const topToday = Math.max(0, ...classes.map(({ entry }) => todayValues[entry.classId] ?? 0));
    const leaders = classes.filter(({ entry }) => (todayValues[entry.classId] ?? 0) === topToday);
    return classes.map(({ entry, tone }): DayBoardClass => ({
      id: entry.classId, name: entry.name, tone, mine: entry.classId === myClassId, today: todayValues[entry.classId] ?? 0, wins: dayWins[entry.classId] ?? 0,
      leading: topToday > 0 && leaders.length === 1 && leaders[0]!.entry.classId === entry.classId,
    }));
  })() : null;
  const sentence = mastery ? `Übt die Übungen zu ${mastery.topicsLabel ?? mastery.topic.label}, bis ihr sie sicher könnt.`
    : challengeUi.duelPracticeNote + (practiceTopic && !practice ? ` Es zählen Aufgaben aus ${practiceTopic}.` : "") + (dayWins ? ` ${DAY_WINS_SENTENCE}` : "");

  // Lagezeile für die eigene Klasse (die Zahlen stehen an den Balken) und die Restzeit
  // Tageswertung: die Lage ist die von heute (wer heute vorn liegt), die Tagessiege stehen an den Balken
  const ranked = rankValues(classes.map(({ entry }) => entry.classId), (id) => (todayValues ? todayValues[id] ?? 0 : values[id] ?? 0));
  const me = ranked.find((entry) => entry.id === myClassId);
  const leaderName = duel.classes.find((entry) => entry.classId === ranked[0]?.id)?.name ?? "";
  const tied = ranked.filter((entry) => entry.rank === 1).length > 1;
  let status: { text: string; Icon: typeof Flag } | null = null;
  // Knappes Rennen: eigener Wert (Punkte je Kind) gegen die nächste Klasse
  const myValue = values[myClassId] ?? 0;
  const raceUnit: [string, string] = mastery ? ["%", "%"] : practiceUnitTasks(duel) ? ["Aufgabe", "Aufgaben"] : ["Punkt", "Punkte"];
  const race = !ended && !secret && !winnerClass && !dayWins && me && ranked.length > 1
    ? raceHint(myValue, classes.filter(({ entry }) => entry.classId !== myClassId).map(({ entry }) => ({ name: entry.name, value: values[entry.classId] ?? 0 })),
      mastery ? CLOSE_FLOOR.points : CLOSE_FLOOR.perKid, (gap) => amountText(gap, raceUnit[0], raceUnit[1]))
    : null;
  if (!ended && !secret && !winnerClass && me && ranked.length > 1) {
    if ((todayValues ? ranked[0]?.value ?? 0 : top) <= 0) status = { text: dayWins ? "Heute geht es los" : "Es geht los", Icon: Flag };
    else if (me.rank === 1) status = tied ? { text: "Gleichstand", Icon: Equal } : { text: dayWins ? "Heute seid ihr vorn" : race?.kind === "ahead" ? "Ihr seid knapp vorn" : "Ihr seid vorn", Icon: Sparkles };
    else if (tied) status = { text: dayWins ? "Heute liegen mehrere Klassen vorn" : "Mehrere Klassen liegen vorn. Holt auf.", Icon: TrendingUp };
    else status = { text: dayWins ? `Heute ist ${leaderName} vorn` : `${leaderName} ist vorn. Holt auf.`, Icon: TrendingUp };
  }
  // Endspurt: letzter Tag, solange gezählt wird
  const rule = { fromHour: practice?.fromHour ?? 0, toHour: practice?.toHour ?? 24, startsOn: duel.startsOn, endsOn: duel.endsOn };
  const spurt = ended || secret ? null : endspurt(clock, rule);
  const spurtOn = !!spurt?.active && !winnerClass;
  const left = ended || secret ? null : timeLeft(clock, { fromHour: practice?.fromHour ?? 0, toHour: practice?.toHour ?? 24, startsOn: duel.startsOn, endsOn: duel.endsOn });
  // Erklärsatz bei Üben nur am ersten Tag (danach genügt die Lagezeile und der Themenhinweis), bei mastery immer (Thema)
  const showSentence = ended || secret ? false : dayWins ? false : mastery ? true : berlinNow(clock).day <= duel.startsOn;
  const myClass = duel.classes.find((entry) => entry.classId === myClassId);
  // Nenner „je Kind“: bei „nur aktive Kinder“ die Mitmachenden der eigenen Klasse (nie wer)
  const denom = duel.settings.practice?.activeOnly ? `je übendem Kind, Tag für Tag (${myClass?.active ?? 0} von ${myClass?.kids ?? 0} dabei)` : "je Kind der Klasse";

  return (
    <article className={`kid-card${ended ? " ended" : ""}${ended && iWon ? " won" : ""}`}>
      <div className="kid-card-head">
        <span className="kid-badge kid-duel-badge" aria-hidden="true"><Swords size={30} /></span>
        <span className="kid-card-names">
          <span className="kid-card-kicker">{duel.title}</span>
          <span className="kid-card-team">Klasse gegen Klasse</span>
        </span>
      </div>
      {spurtOn && <KidEndspurt left={spurt!.left} toHour={rule.toHour} />}
      {secret && <KidSecret text={secret.line} />}
      {!secret && ahead && <KidSecret text={ahead} quiet />}
      {status && (
        <div className="kid-status">
          <span className="kid-status-line"><status.Icon size={26} aria-hidden="true" /> {status.text}</span>
          {left && left.phase !== "over" && !spurtOn && <span className="kid-status-left">{left.big}</span>}
        </div>
      )}
      {race && race.kind !== "ahead" && <KidRaceHint hint={race} />}
      {showSentence && <p className="kid-note">{sentence}</p>}
      {!board && <p className="kid-duel-unit">{mastery ? "Prozent sicher" : dayWins ? "Tagessiege" : `Punkte ${denom}`}</p>}
      {secret?.frozen && <p className="kid-note">Ihr seht den Stand von {secret.sinceText}. Gezählt wird weiter, auch bei den anderen Klassen.</p>}
      {board && <KidDayBoard classes={board} unitWord={practiceUnitTasks(duel) ? "Aufgaben" : "Punkte"} />}
      {!board && <div className={`kid-bars${secret?.frozen ? " secret" : ""}`} role="list" aria-label={secret?.frozen ? `Stand von ${secret.sinceText}` : undefined}>
        {classes.map(({ entry, tone }) => {
          const value = dayWins ? dayWins[entry.classId] ?? 0 : values[entry.classId] ?? 0;
          const wins = dayWins?.[entry.classId] ?? 0;
          const mine = entry.classId === myClassId;
          const won = !secret && winnerClass?.classId === entry.classId && (mastery !== undefined || ended);
          return (
            <div key={entry.classId} role="listitem" className={`kid-row kid-duel-t${tone}${mine ? " mine" : ""}`}
              aria-label={`${entry.name}${mine ? " (deine Klasse)" : ""}: ${mastery ? `${Math.round(value)} Prozent sicher` : dayWins ? `${wins} ${wins === 1 ? "Tagessieg" : "Tagessiege"}` : `${oneDecimal(value)} Punkte je Kind`}${won ? ", vorn" : ""}`}>
              <span className="kid-duel-name">{entry.name}</span>
              <span className="kid-track" aria-hidden="true">
                <span className="kid-fill" style={{ width: `${Math.min(100, (value / scale) * 100)}%` }} />
                {goal !== null && <span className="kid-goal" style={{ left: `${goal}%` }} />}
              </span>
              <span className="kid-row-end kid-duel-end" aria-hidden="true">
                {/* eigene Spalte je Klasse: nichts überschneidet sich; Üben mit einer Nachkommastelle (Durchschnitt, sonst stünde bei knappem Stand zweimal dieselbe Zahl) */}
                <span className="kid-duel-pct">{mastery ? `${Math.round(value)} %` : dayWins ? value : oneDecimal(value)}</span>
                {won && <Trophy size={20} className="kid-cup" />}
              </span>
            </div>
          );
        })}
      </div>}
      {!secret && <PracticingNow count={view.practicingNow} who="aus deiner Klasse" className="kid-practicing" />}
      {practice && <KidCountHint fold rule={{ fromHour: practice.fromHour, toHour: practice.toHour, startsOn: duel.startsOn, endsOn: duel.endsOn }} count={view.count} />}
      {goal !== null && <span className="kid-goal-note"><span className="kid-goal-mark" aria-hidden="true" /> Ziel: {goal} %</span>}
      {secret ? null : ended ? <DuelResult view={view} winnerClass={winnerClass} iWon={iWon} /> : winnerClass && mastery && (
        <p className="kid-end-line">
          <Trophy size={22} className="kid-cup" aria-hidden="true" />
          {iWon ? "Eure Klasse ist vorn. Glückwunsch!" : `${winnerClass.name} ist zuerst am Ziel.`}
        </p>
      )}
    </article>
  );
}

const practiceUnitTasks = (duel: StudentDuelView["standing"]["duel"]) => duel.settings.practice?.unit === "tasks";

/** „Eure Klasse kann heute noch 12 Punkte beitragen“ (bis zum Maximum; über dem eigenen Anteil steht es als Zugabe) */
function classRoomText(room: TogetherRoom, word: string): string {
  if (room.toCap <= 0) return "Eure Klasse hat heute das Maximum erreicht. Mehr zählt heute nicht.";
  if (room.toShare > 0) return `Eure Klasse kann heute noch ${togetherCount(room.toCap, word)} beitragen. Bis zum eigenen Anteil fehlen ${togetherCount(room.toShare, word)}.`;
  return `Eure Klasse hat ihren Anteil geschafft. Sie kann heute noch ${togetherCount(room.toCap, word)} beitragen.`;
}

/**
 * „Alle zusammen“ mit mehreren Klassen: alle Klassen arbeiten an einem Ziel, es gibt keine Sieger und keine Rangfolge. Gesamtbalken, die letzten
 * Tage und „voll dabei“ je Klasse über TogetherView (Klassen als Einheiten, die eigene hervorgehoben); nur Klassenwerte, nie Kinder.
 */
function KidDuelTogether({ view, together }: { view: StudentDuelView; together: TogetherStanding }) {
  const clock = useMinuteClock();
  const { standing, myClassId } = view;
  const { duel } = standing;
  const cfg = duel.settings.together;
  const ended = duel.state === "ended";
  const word = cfg?.unit === "tasks" ? "Aufgaben" : "Punkte";
  const rule = { fromHour: cfg?.fromHour ?? 0, toHour: cfg?.toHour ?? 24, startsOn: duel.startsOn, endsOn: duel.endsOn };
  const today = berlinNow(clock).day;
  const counting = timeLeft(clock, rule).phase === "counting";
  const spurt = ended ? null : endspurt(clock, rule);
  const room = duel.classes.some((entry) => entry.classId === myClassId) ? togetherRoom(together, myClassId, today) : null;
  const status = !room || ended || !counting ? null
    : room.toShare <= 0 ? { text: "Eure Klasse ist heute voll dabei", Icon: CheckCircle2, done: true }
    : { text: "Heute zählt jeder Beitrag", Icon: Sprout, done: false };
  const mine = Math.round(together.days.reduce((sum, day) => sum + (day.contrib[myClassId] ?? 0), 0));
  const firstDay = today <= duel.startsOn;
  return (
    <article className={`kid-card${ended ? " ended" : ""}`}>
      <div className="kid-card-head">
        <span className="kid-badge kid-duel-badge" aria-hidden="true"><Handshake size={30} /></span>
        <span className="kid-card-names">
          <span className="kid-card-kicker">{ended ? duel.title : `${duel.title} · bis ${dayLabel(duel.endsOn)} · ${goalDaysText(together)}`}</span>
          <span className="kid-card-team">Alle Klassen zusammen</span>
        </span>
      </div>
      {spurt?.active && <KidEndspurt left={spurt.left} toHour={rule.toHour} />}
      {status && <div className="kid-status"><span className={`kid-status-line${status.done ? " done" : ""}`}><status.Icon size={26} aria-hidden="true" /> {status.text}</span></div>}
      {firstDay && !ended && <p className="kid-note">Alle Klassen arbeiten an einem gemeinsamen Ziel. Jede Klasse hat einen Anteil am Tagesziel. Es gibt keine Sieger.{cfg?.weightSteps && cfg.unit !== "tasks" ? ` ${WEIGHT_STEPS_RULE}` : ""}</p>}
      <TogetherView units={duelUnits(duel, "kid")} together={together} unitWord={word} todayDate={today} ended={ended} highlightId={myClassId} compact legend="Der Strich zeigt das Tagesziel. Jede Klasse hat ihre Farbe." />
      {room && duel.state === "running" && counting && <p className="kid-note" role="status">{classRoomText(room, word)}</p>}
      {duel.state === "running" && (
        <>
          <PracticingNow count={view.practicingNow} who="aus deiner Klasse" className="kid-practicing" />
          {cfg && <KidCountHint rule={rule} count={view.count} />}
        </>
      )}
      {ended && (
        <div className="kid-end kid-result">
          {together.reached
            ? <p className="kid-result-main"><Trophy size={24} className="kid-cup" aria-hidden="true" /> Geschafft! Alle Klassen zusammen haben das gemeinsame Ziel erreicht.</p>
            : <p className="kid-result-main"><Sparkles size={24} aria-hidden="true" /> Das Ziel war diesmal nicht ganz erreicht. Ihr habt zusammen {togetherCount(together.total, word)} von {together.totalGoal} geschafft.</p>}
          {together.reached ? <p className="kid-end-line">Alle Klassen zusammen: {togetherCount(together.total, word)}.</p> : <p className="kid-end-line">Das ist eine starke Leistung.</p>}
          {mine > 0 && <p className="kid-note">Eure Klasse hat {togetherCount(mine, word)} dazu beigetragen.</p>}
          <p className="kid-note">Danke an alle fürs Mitmachen.</p>
        </div>
      )}
    </article>
  );
}

/** Ergebnis nach dem Ende: etwas Gutes für alle (Leistung der Klasse), die vorn liegende Klasse wird gefeiert, die anderen bekommen Anerkennung */
function DuelResult({ view, winnerClass, iWon }: { view: StudentDuelView; winnerClass: DuelClass | undefined; iWon: boolean }) {
  const { standing, myClassId } = view;
  const { duel, values } = standing;
  const mastery = duel.kind === "mastery" ? duel.settings.mastery : undefined;
  const mine = duel.classes.find((entry) => entry.classId === myClassId);
  const value = values[myClassId] ?? 0;
  // Üben: Punkte der ganzen Klasse (nur aktive Kinder: vom Server, sonst Punkte je Kind mal Kinderzahl); zuerst sicher: Prozent
  const total = duel.settings.practice?.activeOnly && mine?.points !== undefined ? mine.points : Math.round(value * (duel.settings.practice?.activeOnly ? mine?.active ?? 0 : mine?.kids ?? 0));
  const main = mastery
    ? value > 0 ? `Eure Klasse kann ${Math.round(value)} % sicher.` : null
    : total > 0 ? `Eure Klasse hat ${countText(total, practiceUnitTasks(duel) ? "tasks" : "points")} geschafft.` : value > 0 ? `Eure Klasse hat ${oneDecimal(value)} Punkte je Kind geschafft.` : null;
  return (
    <div className="kid-end kid-result">
      {main && <p className="kid-result-main"><Sparkles size={24} aria-hidden="true" /> {main}</p>}
      {winnerClass && (
        <p className={`kid-end-line${iWon ? " win" : ""}`}>
          <Trophy size={22} className="kid-cup" aria-hidden="true" />
          {iWon ? "Eure Klasse ist vorn. Glückwunsch!" : `${winnerClass.name} ist vorn. Glückwunsch!`}
        </p>
      )}
      {!iWon && main && <p className="kid-end-line">Stark gemacht, ihr könnt stolz sein!</p>}
      <p className="kid-note">Danke an alle fürs Mitmachen.</p>
    </div>
  );
}
