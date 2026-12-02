// „Jetzt wichtig“ als EIN Baustein für die Startseite (alle Klassen) und den Klassen-Überblick (UI-Plan P4).
// Regeln an einer Stelle:
// - feste Reihenfolge nach Art: Fragen > fällige Hausaufgabe > häufiger Fehler > Kurs > lange nicht geübt > Lob passt,
// - höchstens 5 Zeilen, der Rest hinter „Alle n zeigen“,
// - je Zeile genau ein Knopf, dessen Wortlaut die Art festlegt,
// - der Titel führt eine Ebene tiefer (Hausaufgabenseite, Fragen der Klasse, Häufige Fehler, gefilterte Schülerliste),
// - Hausaufgaben im Fenster ±2 Tage, Pläne und Hausaufgaben aus mehreren Übungen gehören dazu.
// Die Apps bauen nur die Einträge (Daten je Fach), Aussehen und Reihenfolge kommen von hier.
import { useState, type ReactNode } from "react";
import { Award, Check, ChevronDown, CircleDot, ClipboardCheck, Clock, Flag, MessageCircleQuestion, UserX } from "lucide-react";
import { Panel } from "./DashboardPanels";
import { daysUntil, formatClassName } from "./common";
import { wdDate } from "../shared/lessons";
import { Sk } from "./Skeleton";
import { RANGES, type Range } from "./controls";
import { Pop } from "./layout";
import "./now.css";

export type NowKind = "frage" | "hausaufgabe" | "fehler" | "kurs" | "lange" | "lob";

const RANK: Record<NowKind, number> = { frage: 0, hausaufgabe: 1, fehler: 2, kurs: 3, lange: 4, lob: 5 };
const TONE: Record<NowKind, string> = { frage: "ask", hausaufgabe: "due", fehler: "problem", kurs: "problem", lange: "away", lob: "up" };
const ICON: Record<NowKind, ReactNode> = {
  frage: <MessageCircleQuestion size={17} aria-hidden="true" />,
  hausaufgabe: <ClipboardCheck size={17} aria-hidden="true" />,
  fehler: <Flag size={17} aria-hidden="true" />,
  kurs: <CircleDot size={17} aria-hidden="true" />,
  lange: <Clock size={17} aria-hidden="true" />,
  lob: <Award size={17} aria-hidden="true" />,
};

/** Beschriftung der Zeitraum-Auswahl an der Karte: sie gilt nur für die häufigen Fehler (alles andere ist Stand heute) */
export const NOW_RANGE_LABEL = "Zeitraum der häufigen Fehler";

/** Zeitraum der häufigen Fehler an der Karte: Wert, Änderung und (bei „jahr“) der Schuljahresbeginn vom Server */
export interface NowRange { value: Range; onChange: (value: Range) => void; yearFrom?: string }

const yearStartIso = () => { const t = new Date(); return `${t.getMonth() >= 7 ? t.getFullYear() : t.getFullYear() - 1}-08-01`; };
const dm = (iso: string) => { const [, m, d] = iso.split("-").map(Number); return `${d}.${m}.`; };
const rangeText = (r: NowRange, value: Range = r.value) => (value === "jahr" ? `seit ${dm(r.yearFrom ?? yearStartIso())}` : value === "4w" ? "letzte 4 Wochen" : "diese Woche");

/**
 * Kleiner Textknopf „seit 1.8. ▾“ mit Auswahl (Diese Woche, Letzte 4 Wochen, Seit Schuljahresbeginn). Steht in der ersten
 * Zeile „Häufiger Fehler“ bzw. in der leisen Fußzeile, nicht als eigene große Zeile über der Liste.
 */
export function NowRangeButton({ range }: { range: NowRange }) {
  const option: Record<Range, string> = { woche: "Diese Woche", "4w": "Letzte 4 Wochen", jahr: `Seit Schuljahresbeginn (${dm(range.yearFrom ?? yearStartIso())})` };
  return (
    <Pop label={`${NOW_RANGE_LABEL}: ${rangeText(range)}, ändern`} align="left" className="now-range-pop" button={<span className="now-range-btn">{rangeText(range)}<ChevronDown size={14} aria-hidden="true" /></span>}>
      {(close) => (
        <div className="now-range-menu" role="radiogroup" aria-label={NOW_RANGE_LABEL}>
          <span className="now-range-head">{NOW_RANGE_LABEL}</span>
          {RANGES.map((value) => (
            <button key={value} type="button" role="radio" aria-checked={value === range.value} className={"menu-item" + (value === range.value ? " on" : "")} onClick={() => { close(); if (value !== range.value) range.onChange(value); }}>
              <span className="now-range-check">{value === range.value && <Check size={16} aria-hidden="true" />}</span><span>{option[value]}</span>
            </button>
          ))}
        </div>
      )}
    </Pop>
  );
}

/** höchstens so viele Zeilen, dann „Alle n zeigen“ */
export const NOW_MAX = 5;
/** Hausaufgaben: fällig in höchstens so vielen Tagen oder seit höchstens so vielen Tagen vorbei */
export const NOW_DAYS = 2;

/** Hauptknopf der Zeile: Adresse (eine Ebene tiefer), Fenster (Aufruf) oder ein fertiger Knopf der App (z. B. „Lob schicken …“) */
export type NowAction = { label: string; href: string } | { label: string; onClick: () => void } | { node: ReactNode };

export interface NowEntry {
  kind: NowKind;
  key: string;
  classId: string;
  /** Klasse als Marke vor dem Titel (nur Startseite mit mehreren Klassen) */
  className?: string;
  title: ReactNode;
  sub?: ReactNode;
  /** volle Namen o. Ä. (Kurznamen stehen in der Zeile) */
  tip?: string;
  /** Klick auf den Titel: eine Ebene tiefer (Adresse) bzw. Fenster */
  open: { href: string } | { onClick: () => void };
  action: NowAction;
  /** Reihenfolge innerhalb der Art, kleiner zuerst (z. B. Termin, Zahl der Betroffenen) */
  order?: number;
  /** anderes Symbol als das der Art (z. B. „nie angemeldet“) */
  icon?: ReactNode;
  /** Zusatz hinter dem Titel (z. B. Erklär-(i)) */
  after?: ReactNode;
}

/** Einträge in der festen Reihenfolge */
export const sortNow = (entries: readonly NowEntry[]): NowEntry[] =>
  [...entries].sort((a, b) => RANK[a.kind] - RANK[b.kind] || (a.order ?? 0) - (b.order ?? 0));

// ---------------------------------------------------------------------------
// Wörter und Regeln, die beide Seiten teilen

/** Hausaufgabe gehört nach „Jetzt wichtig“ (Termin ±2 Tage um heute) */
export const inNowWindow = (due: string | null | undefined): due is string => !!due && Math.abs(daysUntil(due)) <= NOW_DAYS;

/** „war fällig Mo 2.11.“, „heute fällig“, „morgen fällig“, „fällig Mi 4.11.“ */
export function nowDueWords(due: string): string {
  const n = daysUntil(due);
  return n < 0 ? `war fällig ${wdDate(due)}` : n === 0 ? "heute fällig" : n === 1 ? "morgen fällig" : `fällig ${wdDate(due)}`;
}

/** „4 von 10 fehlen“, „1 von 10 fehlt“, „alle erledigt“ (Hausaufgabe; dieselben Wörter in „Jetzt wichtig“ und „Nächste Termine“) */
export const homeworkMissingWords = (missing: number, total: number) => (missing <= 0 ? "alle erledigt" : `${missing} von ${total} ${missing === 1 ? "fehlt" : "fehlen"}`);

/** „Ben A., Jonas F. +2“ */
export const kidsShort = (names: readonly string[], max = 3) => names.slice(0, max).join(", ") + (names.length > max ? ` +${names.length - max}` : "");
export const kidsNoun = (n: number) => `${n} ${n === 1 ? "Schüler:in" : "Schüler:innen"}`;

/** „Lange nicht geübt“ einer Schüler:in (Server: kennzahlen().followUp) */
export interface FollowUpLike { studentId: string; name: string; since: string | null; never: boolean }
export const followUpReason = (f: FollowUpLike) => (f.never ? "noch nie angemeldet" : !f.since ? "noch nie geübt" : `zuletzt ${wdDate(f.since)}`);
/** Uhr; nur wenn sich niemand je angemeldet hat, die Person mit Strich */
export const followUpIcon = (list: readonly FollowUpLike[], size = 17) => (list.length > 0 && list.every((f) => f.never) ? <UserX size={size} aria-hidden="true" /> : <Clock size={size} aria-hidden="true" />);

// ---------------------------------------------------------------------------
// Einträge je Art (die Apps geben nur Daten und Adressen)

export function questionEntry(o: { classId: string; className?: string; count: number; href: string }): NowEntry {
  return { kind: "frage", key: "q" + o.classId, classId: o.classId, className: o.className, title: o.count === 1 ? "1 offene Frage" : `${o.count} offene Fragen`, open: { href: o.href }, action: { label: "Lesen ›", href: o.href } };
}

export function homeworkEntry(o: { key: string; classId: string; className?: string; title: string; due: string; missing: number; total: number; /** Kurznamen der Fehlenden */ names?: readonly string[]; tip?: string; href: string }): NowEntry {
  // eine Formulierung für Start, Überblick und „Nächste Termine“: „4 von 10 fehlen“ (im Überblick mit Kurznamen dahinter)
  const who = homeworkMissingWords(o.missing, o.total) + (o.names?.length ? `: ${kidsShort(o.names)}` : "");
  return {
    kind: "hausaufgabe", key: "hw" + o.key, classId: o.classId, className: o.className, title: o.title, sub: `${nowDueWords(o.due)} · ${who}`, tip: o.tip,
    open: { href: o.href }, action: { label: "Ansehen ›", href: o.href }, order: daysUntil(o.due),
  };
}

/** Knopf „Ansehen …“: Fenster mit dem Fehler und den Betroffenen, dort „Als Hausaufgabe wiederholen …“ */
export function problemEntry(o: { classId: string; className?: string; blockId: string; title: string; kids: number; why: string; /** Häufige Fehler im Lernstand, bei dieser Übung (fehlt, wenn die App die Ansicht nicht hat) */ href?: string; onRepeat: () => void }): NowEntry {
  return {
    kind: "fehler", key: "p" + o.classId + o.blockId, classId: o.classId, className: o.className, title: o.title, sub: `Häufiger Fehler · ${kidsNoun(o.kids)}`,
    open: o.href ? { href: o.href } : { onClick: o.onRepeat }, action: { label: "Ansehen …", onClick: o.onRepeat }, order: -o.kids,
  };
}

export function followUpEntry(o: { classId: string; className?: string; list: readonly FollowUpLike[]; short: (f: FollowUpLike) => string; /** gefilterte Schülerliste („?zeigen=lange“) */ href: string }): NowEntry {
  const one = o.list.length === 1;
  return {
    kind: "lange", key: "f" + o.classId, classId: o.classId, className: o.className, icon: followUpIcon(o.list),
    title: `Lange nicht geübt: ${one ? o.short(o.list[0]) : kidsNoun(o.list.length)}`,
    sub: one ? followUpReason(o.list[0]) : kidsShort(o.list.map(o.short)),
    tip: o.list.map((f) => `${f.name} (${followUpReason(f)})`).join(", "),
    open: { href: o.href }, action: { label: "Ansehen ›", href: o.href },
  };
}

export function praiseEntry(o: { classId: string; className?: string; names: readonly { studentId: string; name: string }[]; short: (kid: { studentId: string; name: string }) => string; /** gefilterte Schülerliste („?zeigen=loben“) */ href: string; /** „Lob schicken …“ der App */ button: ReactNode }): NowEntry {
  return {
    kind: "lob", key: "l" + o.classId, classId: o.classId, className: o.className,
    title: `Lob passt: ${o.names.length === 1 ? o.short(o.names[0]) : kidsNoun(o.names.length)}`,
    sub: o.names.length === 1 ? undefined : kidsShort(o.names.map(o.short)), tip: o.names.map((n) => n.name).join(", "),
    open: { href: o.href }, action: { node: o.button },
  };
}

// ---------------------------------------------------------------------------
// Anzeige

function Action({ action }: { action: NowAction }) {
  if ("node" in action) return <>{action.node}</>;
  if ("href" in action) return <a className="button small secondary" href={action.href}>{action.label}</a>;
  return <button type="button" className="button small secondary" onClick={action.onClick}>{action.label}</button>;
}

/** graue Zeilen in der Form der Einträge (gleiche Höhe wie eine Zeile mit Titel und Unterzeile, nichts springt);
 *  `more`: Platz der Zeile „Alle n zeigen“ darunter (wie die fertige Karte bei mehr als NOW_MAX Einträgen) */
export function NowRowsSkeleton({ rows = NOW_MAX, more = true }: { rows?: number; more?: boolean }) {
  return (
    <>
      <ul className="now-list" aria-hidden="true">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="now-item now-sk">
            <Sk w={30} h={30} style={{ borderRadius: 9 }} />
            <span className="now-main"><Sk h={15} w={i % 2 ? "55%" : "70%"} /><Sk h={12} w="40%" style={{ marginTop: 7 }} /></span>
            <Sk w={92} h={32} style={{ borderRadius: 999 }} />
          </li>
        ))}
      </ul>
      {more && <span className="now-more now-more-sk" aria-hidden="true"><Sk w={110} h={14} /></span>}
    </>
  );
}

/** Karte „Jetzt wichtig“ mit derselben Überschrift wie der Lade-Platzhalter (SkNowPanel) */
export function NowPanel({ entries, many = false, loading = false, head, range, info, className = "", empty }: {
  entries: readonly NowEntry[];
  /** mehrere Klassen: Klassenmarke vor jedem Titel */
  many?: boolean;
  /** Daten kommen noch: graue Zeilen statt Liste */
  loading?: boolean;
  /** Zeile über der Liste (selten; der Zeitraum der Fehler steht in `range`) */
  head?: ReactNode;
  /** Zeitraum der häufigen Fehler: klein in der ersten Fehler-Zeile, sonst in einer leisen Fußzeile */
  range?: NowRange;
  /** (i) neben der Überschrift */
  info?: ReactNode;
  className?: string;
  /** ein Satz, wenn nichts ansteht */
  empty: string;
}) {
  const [all, setAll] = useState(false);
  const sorted = sortNow(entries);
  const shown = all ? sorted : sorted.slice(0, NOW_MAX);
  // Zeitraum gehört zu den Fehlern: in die erste sichtbare Fehler-Zeile, sonst (keine oder eingeklappt) leise unten
  const firstError = range ? shown.find((it) => it.kind === "fehler")?.key : undefined;
  const anyError = sorted.some((it) => it.kind === "fehler");
  return (
    // die Zahl erst, wenn alle Quellen da sind (sonst stünde kurz die Zahl ohne Fragen oder Fehler da)
    <Panel title="Jetzt wichtig" count={loading ? undefined : sorted.length || undefined} className={"ls-now now-panel " + className} aside={info}>
      {head}
      {loading ? <NowRowsSkeleton /> : sorted.length === 0 ? <p className="muted now-empty">{empty}</p> : (
        <ul className="now-list">
          {shown.map((it) => (
            <li key={it.key} className="now-item">
              <span className={"now-ico " + TONE[it.kind]}>{it.icon ?? ICON[it.kind]}</span>
              <span className="now-main">
                <span className="now-line">
                  {many && it.className && <span className="dash-class-chip">{formatClassName(it.className)}</span>}
                  {"href" in it.open
                    ? <a className="now-title" href={it.open.href} title={it.tip}>{it.title}</a>
                    : <button type="button" className="now-title" onClick={it.open.onClick} title={it.tip}>{it.title}</button>}
                  {it.after}
                </span>
                {(it.sub || it.key === firstError) && (
                  <small title={it.tip}>{it.sub}{it.key === firstError && range && <>{it.sub ? " · " : ""}<NowRangeButton range={range} /></>}</small>
                )}
              </span>
              <span className="now-act"><Action action={it.action} /></span>
            </li>
          ))}
        </ul>
      )}
      {/* Fußzeile: „Alle n zeigen“ links, Zeitraum der Fehler rechts (nur wenn keine Fehler-Zeile sichtbar ist) */}
      {!loading && (sorted.length > NOW_MAX || (range && !firstError)) && (
        <div className="now-foot">
          {sorted.length > NOW_MAX && (
            <button type="button" className="button ghost small now-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Weniger zeigen" : `Alle ${sorted.length} zeigen`}</button>
          )}
          {range && !firstError && <p className="now-range-foot">{anyError ? "Häufige Fehler" : "Keine häufigen Fehler"} · <NowRangeButton range={range} /></p>}
        </div>
      )}
    </Panel>
  );
}

/** Lade-Platzhalter der Karte: echte Überschrift, 5 graue Zeilen in Eintragsform und die Zeile „Alle n zeigen“ */
export function SkNowPanel({ className = "" }: { className?: string }) {
  return (
    <Panel title="Jetzt wichtig" className={"ls-now now-panel sk-panel " + className}>
      <NowRowsSkeleton />
    </Panel>
  );
}
