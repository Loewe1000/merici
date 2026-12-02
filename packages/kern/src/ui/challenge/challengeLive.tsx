// Gemeinsame Bausteine, die die Challenge-Seiten lebendiger machen (Lehrkraft: Duell und Challenge; Kind: Karten).
// Alles wird aus den vorhandenen Daten gerechnet (Werte, Verlauf, Zeitraum, Zeitfenster), der Server liefert nichts Neues.
// Grundsatz aus docs/CHALLENGES.md: nur Team- bzw. Klassenwerte, nie Kinder; kein Zeitdruck, deshalb keine tickenden Sekunden,
// sondern ruhige Angaben wie „Noch 3 Tage“ oder „Zählt noch bis 20 Uhr“.
import { useEffect, useRef, useState } from "react";
import { CalendarDays, Clock } from "lucide-react";
import { dayLabel, useMinuteClock, type CountWindow } from "./kidChallengeUtil";
import "../live.css";
import "./challenge-live.css";

// ---------------------------------------------------------------------------
// Zeit

const berlinParts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** Tag (YYYY-MM-DD), Stunde und Minute in Berlin */
export function berlinClock(now: Date): { day: string; hour: number; minute: number } {
  const parts = Object.fromEntries(berlinParts.formatToParts(now).map((part) => [part.type, part.value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour), minute: Number(parts.minute) };
}

/** Kalendertage von `from` bis `to` (beide YYYY-MM-DD); gleicher Tag = 0 */
export function daysBetween(from: string, to: string): number {
  const ms = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((ms(to) - ms(from)) / 86_400_000);
}

const hourText = (hour: number) => (hour >= 24 ? "Mitternacht" : `${hour} Uhr`);

/** „2 Std. 15 Min.“, „40 Min.“ */
export function durationText(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${Math.max(1, m)} Min.`;
  const h = Math.floor(m / 60), rest = m % 60;
  return rest === 0 ? `${h} Std.` : `${h} Std. ${rest} Min.`;
}

export type LivePhase = "before" | "counting" | "paused" | "over";

export interface TimeLeft {
  phase: LivePhase;
  /** Hauptangabe, kurz: „Noch 3 Tage“, „Letzter Tag“, „Startet Mo., 10.11.“, „Vorbei“ */
  big: string;
  /** Zusatz zum Zeitfenster: „Zählt noch 2 Std. 15 Min. (bis 20 Uhr)“, „Zählt wieder ab 7 Uhr“; leer, wenn vorbei */
  small: string;
  /** verbleibende Tage einschließlich heute (0 = vorbei) */
  daysLeft: number;
}

/**
 * Wie viel Zeit bleibt? `rule` ohne Zeitfenster (mastery): ganzer Tag.
 * Die Tage zählen einschließlich heute: endet die Challenge morgen, heißt es „Noch 2 Tage“.
 */
export function timeLeft(now: Date, rule: CountWindow): TimeLeft {
  const { day, hour, minute } = berlinClock(now);
  const allDay = rule.fromHour <= 0 && rule.toHour >= 24;
  if (day > rule.endsOn) return { phase: "over", big: "Vorbei", small: "", daysLeft: 0 };
  if (day < rule.startsOn) {
    const inDays = daysBetween(day, rule.startsOn);
    return { phase: "before", big: inDays === 1 ? "Startet morgen" : `Startet ${dayLabel(rule.startsOn)}`, small: allDay ? "" : `Zählt dann ab ${hourText(rule.fromHour)}`, daysLeft: daysBetween(day, rule.endsOn) + 1 };
  }
  const daysLeft = daysBetween(day, rule.endsOn) + 1;
  const lastDay = daysLeft === 1;
  const nowMin = hour * 60 + minute;
  if (hour < rule.fromHour) {
    return { phase: "paused", big: lastDay ? "Letzter Tag" : `Noch ${daysLeft} Tage`, small: `Zählt heute ab ${hourText(rule.fromHour)}`, daysLeft };
  }
  if (hour < rule.toHour) {
    const left = rule.toHour * 60 - nowMin;
    const small = allDay ? "Zählt den ganzen Tag" : left <= 180 ? `Zählt noch ${durationText(left)} (bis ${hourText(rule.toHour)})` : `Zählt bis ${hourText(rule.toHour)}`;
    return { phase: "counting", big: lastDay ? "Letzter Tag" : `Noch ${daysLeft} Tage`, small, daysLeft };
  }
  if (lastDay) return { phase: "over", big: "Vorbei", small: "", daysLeft: 0 };
  // nach dem Fenster: heute zählt nichts mehr, die restlichen Tage ab morgen
  const rest = daysLeft - 1;
  return { phase: "paused", big: rest === 1 ? "Noch 1 Tag" : `Noch ${rest} Tage`, small: `Zählt wieder morgen ab ${hourText(rule.fromHour)}`, daysLeft: rest };
}

// ---------------------------------------------------------------------------
// Endspurt und knappes Rennen (gemeinsame Regeln für Kind, Player und Lehrkraft)

export interface Endspurt {
  /** letzter Tag und das Zeitfenster läuft gerade */
  active: boolean;
  /** Minuten bis zum Schluss (Ende des Zeitfensters am letzten Tag) */
  minutesLeft: number;
  /** „Noch 2 Std. 15 Min.“ (ruhig: Minuten, keine Sekunden) */
  left: string;
}

/** Endspurt: am letzten Tag, solange gezählt wird. Sonst active false. */
export function endspurt(now: Date, rule: CountWindow): Endspurt {
  const { day, hour, minute } = berlinClock(now);
  const nowMin = hour * 60 + minute;
  const minutesLeft = rule.toHour * 60 - nowMin;
  const active = day === rule.endsOn && day >= rule.startsOn && hour >= rule.fromHour && minutesLeft > 0;
  return { active, minutesLeft: active ? minutesLeft : 0, left: active ? `Noch ${durationText(minutesLeft)}` : "" };
}

/**
 * Knappes Rennen zwischen zwei Werten (Team- bzw. Klassenwerte): Abstand höchstens 10 % des größeren Werts, mindestens aber
 * `floor` (Punkte 5, Aufgaben 2, Punkte je Kind 1,5). Beide 0 zählt nicht als knapp (noch nichts passiert).
 */
export function isCloseRace(a: number, b: number, floor: number): boolean {
  if (a <= 0 && b <= 0) return false;
  return Math.abs(a - b) <= Math.max(floor, 0.1 * Math.max(a, b));
}

/** Untergrenze für isCloseRace je Zählart */
export const CLOSE_FLOOR = { points: 5, tasks: 2, perKid: 1.5 } as const;

/** „noch 2 Std. 15 Min.“ (klein geschrieben, steht mitten im Satz) */
export const spurtLeft = (sprint: Endspurt) => sprint.left.replace(/^Noch/, "noch");

/**
 * Endspurt als ruhige Zeile in der Lagekarte der Lehrkraft-Seiten: Uhr-Symbol, „Letzter Tag · noch 2 Std. 15 Min. (zählt bis 20 Uhr)“,
 * Akzentfarbe nur für die Zeit. Nur sichtbar, solange `sprint.active`; sonst nichts (dann zeigt TimeLeftChip die ruhige Angabe).
 */
export function EndspurtLine({ sprint, toHour }: { sprint: Endspurt; toHour: number }) {
  if (!sprint.active) return null;
  return (
    <p className="cl-spurt" role="status">
      <Clock size={20} aria-hidden="true" />
      <span>Letzter Tag · <span className="cl-spurt-time">{spurtLeft(sprint)}</span> (zählt bis {hourText(toHour)})</span>
    </p>
  );
}

/**
 * Satz für ein knappes Rennen zwischen den beiden Ersten, z. B. „Knapp: 1,3 Punkte zwischen 5a und 5c“.
 * `gapText` ist der Abstand samt Einheit („1,3 Punkte“), bei Abstand 0 steht „gleichauf“.
 */
export function closeRaceText(a: string, b: string, gap: number, gapText: string): string {
  return gap < 0.05 ? `Gleichauf: ${a} und ${b}` : `Knapp: ${gapText} zwischen ${a} und ${b}`;
}

/** Ruhige Zeile „Knapp: …“ (nur aufrufen, wenn isCloseRace gilt und die Lagekarte den Abstand nicht schon nennt) */
export function CloseRaceHint({ text }: { text: string }) {
  return <p className="cl-close" role="status">{text}</p>;
}

/** Ruhige Zeitangabe für die Lehrkraft-Seiten (Beamer): Kalender und Uhr, aktualisiert jede halbe Minute */
export function TimeLeftChip({ rule }: { rule: CountWindow }) {
  const left = timeLeft(useMinuteClock(), rule);
  return (
    <span className={`cl-time cl-${left.phase}`} role="status">
      <span className="cl-time-big"><CalendarDays size={20} aria-hidden="true" /> {left.big}</span>
      {left.small && <span className="cl-time-small"><Clock size={16} aria-hidden="true" /> {left.small}</span>}
    </span>
  );
}

// ---------------------------------------------------------------------------
// „x üben gerade“ (nur Zahlen, nie wer)

const PRACTICING_POLL_MS = 15_000;

/**
 * Wie viele je Team bzw. Klasse gerade üben: eigener Abruf (der Stand selbst kommt aus dem Zwischenspeicher), alle 15 Sekunden bei
 * sichtbarem Tab und sofort beim Zurückkehren. `id` wechselt mit der Challenge; ohne `running` leer.
 */
export function usePracticing(id: string, running: boolean, load: (id: string) => Promise<Record<string, number>>): Record<string, number> {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const loadRef = useRef(load);
  loadRef.current = load;
  useEffect(() => {
    setCounts({});
    if (!running) return;
    let cancelled = false;
    const fetchNow = () => { if (document.visibilityState === "visible") loadRef.current(id).then((next) => { if (!cancelled) setCounts(next); }).catch(() => { /* still: nächster Versuch beim nächsten Takt */ }); };
    fetchNow();
    const timer = window.setInterval(fetchNow, PRACTICING_POLL_MS);
    document.addEventListener("visibilitychange", fetchNow);
    return () => { cancelled = true; window.clearInterval(timer); document.removeEventListener("visibilitychange", fetchNow); };
  }, [id, running]);
  return counts;
}

/** „3 üben gerade“, „1 aus deinem Team übt gerade“ mit pulsierendem Punkt; bei 0 nichts (niemand wird als untätig vorgeführt) */
export function PracticingNow({ count, who, className }: { count: number | undefined; /** z. B. „aus deinem Team“ */ who?: string; className?: string }) {
  if (!count || count <= 0) return null;
  return <span className={`cl-practicing${className ? " " + className : ""}`}><span className="live-dot uebt" aria-hidden="true" />{count}{who ? ` ${who}` : ""} {count === 1 ? "übt" : "üben"} gerade</span>;
}

// ---------------------------------------------------------------------------
// Rangfolge

export interface Ranked { id: string; value: number; rank: number; /** Abstand zum Ersten (0 für den Ersten) */ behind: number }

/** Absteigend sortiert, Gleichstand teilt den Rang (1, 1, 3) */
export function rankValues(ids: string[], valueOf: (id: string) => number): Ranked[] {
  const sorted = ids.map((id) => ({ id, value: valueOf(id) })).sort((a, b) => b.value - a.value);
  const top = sorted[0]?.value ?? 0;
  let rank = 0, last = Number.NaN;
  return sorted.map((entry, index) => {
    if (entry.value !== last) { rank = index + 1; last = entry.value; }
    return { ...entry, rank, behind: top - entry.value };
  });
}

/** Vorsprung des Ersten auf den Zweiten; 0 = Gleichstand oder nur einer */
export function leadGap(ranked: Ranked[]): number {
  return ranked.length < 2 ? 0 : ranked[0].value - ranked[1].value;
}

// ---------------------------------------------------------------------------
// Bewegung (mit prefers-reduced-motion: sofort, ohne Animation)

function reducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Zahl, die beim Wechsel sanft zum neuen Wert läuft (beim ersten Anzeigen sofort) */
export function useAnimatedNumber(value: number, ms = 700): number {
  const [shownValue, setShownValue] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value || reducedMotion()) { from.current = value; setShownValue(value); return; }
    let frame = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = start + (value - start) * eased;
      from.current = next;
      setShownValue(next);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, ms]);
  return shownValue;
}

/** true für gut eine Sekunde, nachdem `value` gestiegen ist (für ein kurzes Aufleuchten; nicht beim ersten Anzeigen) */
export function useBump(value: number): boolean {
  const [bump, setBump] = useState(false);
  const last = useRef(value);
  useEffect(() => {
    const rose = value > last.current;
    last.current = value;
    if (!rose || reducedMotion()) return;
    setBump(true);
    const timer = window.setTimeout(() => setBump(false), 1200);
    return () => window.clearTimeout(timer);
  }, [value]);
  return bump;
}

/** Zahl mit sanftem Hochzählen und kurzem Aufleuchten, wenn sie steigt */
export function LiveNumber({ value, format, className }: { value: number; format(n: number): string; className?: string }) {
  const animated = useAnimatedNumber(value);
  const bump = useBump(value);
  return <span className={`cl-num${bump ? " cl-bump" : ""}${className ? " " + className : ""}`}>{format(animated)}</span>;
}

/** „1,2“ (eine Nachkommastelle, deutsch) */
export const oneDecimal = (n: number) => n.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
