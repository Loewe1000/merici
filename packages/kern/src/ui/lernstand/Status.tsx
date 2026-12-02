// Ein Stand, eine Darstellung (PLAN-LERNSTAND-2): Symbol + Farbe + Wort – nie Farbe allein. Dazu die Stufenpunkte
// (l · m · s, gefüllt = auf dieser Stufe sicher) und der Balken „Kinder je Stand“ der Klasse. Dieselben Bausteine für
// Lehrkraft, Kind und Druck.
import { useState, type ReactNode } from "react";
import { BookOpen, CalendarX, Check, Clock, Flag, Info, Lightbulb, MessageCircleQuestion, RotateCcw, UserX } from "lucide-react";
import type { Level } from "@app/src/content/types";
import { Dialog } from "../common";
import { LEVEL_NAME, LEICHT_EXPLAIN, REFRESH_LABEL, REFRESH_TEXT, STATUS_LABEL, STATUS_ORDER, type KidCount, type LsStatus } from "@app/src/shared/lernstand";
import { LeichtDavon, LeichtGlyph, leichtMarkTexts } from "./leicht";
import { lernstandApp } from "@app/src/ui/lernstand.app";
import "./lernstand.css";

/** Maß für „selbst gelöst“: Mathe und Physik „ohne Lösungsweg“, Informatik (kein Lösungsweg-Knopf) „nicht gescheitert“ */
export const OHNE_HILFE = lernstandApp.solution ? "ohne Lösungsweg" : "nicht gescheitert";
/** Gegenstück: „mit Lösungsweg“ bzw. „nicht geschafft“ */
export const MIT_HILFE = lernstandApp.solution ? "mit Lösungsweg" : "nicht geschafft";

/** Symbol im Kreis: ✓ sicher · halber Kreis auf dem Weg · ! noch schwierig · leerer Ring noch nicht geübt */
export function StatusIcon({ status, size = 18, leicht = false }: { status: LsStatus; size?: number; /** nur bei „auf dem Weg“: auf leicht geschafft = dasselbe Zeichen mit dunklem unterem Drittel */ leicht?: boolean }) {
  const r = 9;
  return (
    <svg className={"ls-icon " + status} width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      {status === "offen" && <circle cx="10" cy="10" r={r - 1} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 2.4" />}
      {status === "weg" && (
        <>
          <circle cx="10" cy="10" r={r - 0.75} fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d={`M10 ${10 - r + 0.75} A ${r - 0.75} ${r - 0.75} 0 0 1 10 ${10 + r - 0.75} Z`} fill="currentColor" />
          {leicht && <LeichtGlyph />}
        </>
      )}
      {status === "sicher" && (
        <>
          <circle cx="10" cy="10" r={r} fill="currentColor" />
          <path d="M5.6 10.4l2.9 2.9 5.9-6.2" fill="none" stroke="var(--ls-on, #fff)" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {status === "hilfe" && (
        <>
          <circle cx="10" cy="10" r={r} fill="currentColor" />
          <path d="M10 5.2v6" stroke="var(--ls-on, #fff)" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="10" cy="14.6" r="1.4" fill="var(--ls-on, #fff)" />
        </>
      )}
    </svg>
  );
}

/** Stand als Symbol mit Wort; refresh = sicher, aber länger nicht geübt („auffrischen?“) */
export function StatusMark({ status, refresh = false, word = true, size = 18, label, leicht = false, kid = false, davon = true }: {
  status: LsStatus;
  /** auf dem Weg, davon auf leicht geschafft: Zeichen mit dunklem unterem Drittel, dazu „davon leicht geschafft“ (nur Anzeige, der Stand bleibt „auf dem Weg“) */
  leicht?: boolean;
  /** Kinder: „davon schon auf leicht geschafft“ */
  kid?: boolean;
  /** Zusatz „, davon … auf leicht geschafft“ sichtbar neben dem Wort (aus, wenn die Zeile den Stand schon anders sagt; Zeichen und Vorlesetext bleiben) */
  davon?: boolean;
  refresh?: boolean;
  /** Wort neben dem Symbol (in engen Rastern aus; dann steht es im title) */
  word?: boolean;
  size?: number;
  /** anderes Wort (z. B. „sicher im Geübten“) */
  label?: string;
}) {
  const isLeicht = leicht && status === "weg";
  const base = label ?? STATUS_LABEL[status];
  const { davonText, text: leichtText } = leichtMarkTexts(base, kid);
  const text = isLeicht ? leichtText : base;
  return (
    <span className={"ls-mark " + status + (refresh ? " refresh" : "") + (isLeicht ? " leicht" : "")} title={word ? (refresh ? REFRESH_TEXT : isLeicht ? text : undefined) : text + (refresh ? ` · ${REFRESH_LABEL}` : "")}>
      <StatusIcon status={status} size={size} leicht={isLeicht} />
      {word ? <span className="ls-mark-word">{base}{isLeicht && davon && <span className="ls-mark-leicht" aria-hidden="true">, {davonText}</span>}</span> : <span className="visually-hidden">{text}</span>}
      {word && isLeicht && <span className="visually-hidden">, {davonText}</span>}
      {refresh && <span className="ls-mark-refresh">{REFRESH_LABEL}</span>}
    </span>
  );
}

/** Stufenpunkte leicht · mittel · schwer (ausgeschrieben): gefüllt = auf dieser Stufe sicher; fehlende Stufen der Übung bleiben weg */
export function StageDots({ levels, sure, compact = false }: { levels: readonly Level[]; sure: readonly Level[]; compact?: boolean }) {
  const label = sure.length ? `sicher auf ${sure.map((l) => LEVEL_NAME[l]).join(", ")}` : "noch auf keiner Stufe sicher";
  return (
    <span className={"ls-stages" + (compact ? " compact" : "")} role="img" aria-label={label} title={label}>
      {levels.map((level) => (
        <span key={level} className={"ls-stage" + (sure.includes(level) ? " on" : "")}>
          <i aria-hidden="true" />
          {!compact && <small aria-hidden="true">{LEVEL_NAME[level]}</small>}
        </span>
      ))}
    </span>
  );
}

/** Legende: vier Stände mit Symbol und Wort, optional Stufenpunkte und „auffrischen?“ */
export function StatusKey({ stages = false, refresh = false, only, extra, glossary = true, leicht = false }: { /** Zusatz „davon auf leicht geschafft“ bei „auf dem Weg“ (nur wo die Zahl auch gezeigt wird) */ leicht?: boolean; stages?: boolean; refresh?: boolean; only?: readonly LsStatus[]; /** weiterer Hinweis am Ende (gleiche Zeile, grau) */ extra?: string; /** Knopf „Was bedeutet das?“ (für Schüler:innen aus) */ glossary?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="ls-legend ls-statuskey">
      {(only ?? STATUS_ORDER).map((s) => (
        <span key={s}>
          <StatusIcon status={s} size={15} />
          {/* Wort und „, davon …“ in EINEM Element: als getrennte Kinder der Flex-Zeile bekäme das Komma den Abstand (gap) davor */}
          <span className="ls-key-word">{STATUS_LABEL[s]}{leicht && s === "weg" && <LeichtDavon icon={<StatusIcon status="weg" size={15} leicht />} />}</span>
        </span>
      ))}
      {stages && <span><StageDots levels={[1, 2, 3]} sure={[1, 2]} compact /> sicher auf leicht · mittel · schwer</span>}
      {refresh && <span title={REFRESH_TEXT}><span className="ls-mark-refresh">{REFRESH_LABEL}</span> länger nicht geübt</span>}
      {extra && <span className="ls-key-extra">{extra}</span>}
      {glossary && <GlossaryButton onOpen={() => setOpen(true)} />}
      {open && <Glossary onClose={() => setOpen(false)} />}
    </span>
  );
}

/** Kinder je Stand als ein gestapelter Balken mit Zahlen darunter (Klasse, Kapitel, Abschnitt, Übung) */
/** Begriffe für Tooltip und Vorlesen der Symbol-Zahl-Paare (labelled) */
/** dieselben Wörter wie Legende und Glossar („noch schwierig“, „noch nicht geübt“) */
const KIDBAR_WORD: Record<LsStatus, string> = STATUS_LABEL;

export function KidBar({ kids, size = "md", sure = true, extra, labelled = false, what = "Schüler:innen" }: { kids: KidCount; size?: "sm" | "md" | "lg"; /** Was gezählt wird (Vorlesetext der Gruppe), z. B. „Übungen“ */ what?: string; /** Zeile „x von y sicher“ */ sure?: boolean; /** weitere Kennzahlen hinter der Zählung (aria-hidden, der Satz steht im Label) */ extra?: ReactNode; /** nur Symbol und Zahl in einer Zeile, Begriff als Tooltip und Vorlesetext („8 sicher“), z. B. Klassenkarte der Startseite */ labelled?: boolean }) {
  const total = STATUS_ORDER.reduce((n, s) => n + kids[s], 0);
  const words = STATUS_ORDER.filter((s) => kids[s] > 0).map((s) => `${kids[s]} ${STATUS_LABEL[s]}`).join(", ");
  return (
    <span className={"ls-kidbar " + size + (labelled ? " labelled" : "")} role={labelled ? "group" : "img"} aria-label={labelled ? what : `${what}: ${words || "keine"}`}>
      <span className="ls-kidbar-bar" aria-hidden="true">
        {STATUS_ORDER.map((s) => (kids[s] > 0 ? <b key={s} className={s} style={{ flexGrow: kids[s] }} title={`${kids[s]} ${STATUS_LABEL[s]}`} /> : null))}
        {total === 0 && <b className="offen" style={{ flexGrow: 1 }} />}
      </span>
      <span className="ls-kidbar-nums" aria-hidden={labelled ? undefined : true}>
        {STATUS_ORDER.filter((s) => s !== "offen").map((s) => (
          <span key={s} className={kids[s] ? "" : "zero"} title={labelled ? `${kids[s]} ${KIDBAR_WORD[s]}` : STATUS_LABEL[s]} role={labelled ? "img" : undefined} aria-label={labelled ? `${kids[s]} ${KIDBAR_WORD[s]}` : undefined}><StatusIcon status={s} size={size === "lg" ? 18 : 13} />{kids[s]}</span>
        ))}
        {kids.offen > 0 && <span className="muted" title={labelled ? `${kids.offen} ${KIDBAR_WORD.offen}` : STATUS_LABEL.offen} role={labelled ? "img" : undefined} aria-label={labelled ? `${kids.offen} ${KIDBAR_WORD.offen}` : undefined}><StatusIcon status="offen" size={size === "lg" ? 18 : 13} />{kids.offen}</span>}
        {extra}
      </span>
      {sure && total > 0 && <span className="ls-kidbar-sure"><b>{kids.sicher}</b> von {total} Schüler:innen sicher</span>}
    </span>
  );
}

/** kleines (i) im Kreis: öffnet das Glossar */
export function GlossaryButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className="ls-glossary-i" onClick={onOpen} aria-label="Was bedeuten die Zeichen und Begriffe?" title="Was bedeuten die Zeichen und Begriffe?">
      <Info size={16} aria-hidden="true" />
    </button>
  );
}

/** Glossar mit eigenem Knopf (z. B. neben der Legende der Runden) */
export function GlossaryLink() {
  const [open, setOpen] = useState(false);
  return <>{<GlossaryButton onOpen={() => setOpen(true)} />}{open && <Glossary onClose={() => setOpen(false)} />}</>;
}

/** Begriffe des Lernstands in einem Fenster – von jeder Legende aus erreichbar */
export function Glossary({ onClose }: { onClose: () => void }) {
  const solution = lernstandApp.solution;
  const rows: [ReactNodeLike, string, string][] = [
    [<StatusIcon status="sicher" size={16} />, "sicher", `Auf mittel oder schwer 8 der letzten 10 Aufgaben ${OHNE_HILFE}, oder die letzte Runde dort ab 5 Aufgaben zu 80 %. Wer danach schwach übt, ist wieder „auf dem Weg“.`],
    [<StatusIcon status="weg" size={16} />, "auf dem Weg", "Geübt, aber noch nicht sicher."],
    ...(lernstandApp.leicht() ? [[<StatusIcon status="weg" size={16} leicht />, "davon auf leicht geschafft", LEICHT_EXPLAIN] as [ReactNodeLike, string, string]] : []),
    [<StatusIcon status="hilfe" size={16} />, "noch schwierig", `Ab 5 Aufgaben: von den letzten 10 (leicht/mittel) weniger als die Hälfte ${OHNE_HILFE}.`],
    [<StatusIcon status="offen" size={16} />, "noch nicht geübt", "Keine Aufgabe dieser Übung."],
    [<StageDots levels={[1, 2, 3]} sure={[1, 2]} compact />, "Stufenpunkte", "Drei Punkte für leicht · mittel · schwer. Gefüllt = auf dieser Stufe sicher."],
    [<span className="outcome o-first"><Check size={14} strokeWidth={3} /></span>, "sofort richtig", "Im 1. Versuch richtig gelöst."],
    [<span className="outcome o-second"><RotateCcw size={13} strokeWidth={2.6} /></span>, "selbst verbessert", "Erst falsch, im 2. Versuch richtig (Zeichen ↺ statt ✓)."],
    [<span className="outcome o-failed"><BookOpen size={13} strokeWidth={2.4} /></span>, MIT_HILFE, solution ? "Nicht selbst gelöst. Die Schüler:in hat sich den Lösungsweg zeigen lassen." : "Auch im 2. Versuch nicht gelöst (gescheitert)."],
    ["", OHNE_HILFE, "Sofort richtig oder selbst verbessert. Tipps sind erlaubt und zählen nicht als Hilfe."],
    // „So geht’s“ (ähnliches Beispiel) gibt es nur zusammen mit dem Lösungsweg (Mathe, Physik)
    ...(solution ? [[<Lightbulb size={16} />, "Beispiel angesehen", "Vor dieser Aufgabe „So geht’s“ angetippt und ein ähnliches Beispiel angesehen. Die Aufgabe zählt trotzdem normal, bei Hausaufgaben und Plänen lässt sich der Knopf ausschalten."] as [ReactNodeLike, string, string]] : []),
    ["", "Hausaufgabe", "Übungen, ein Trainingsplan oder eine Aufgabenserie, von der Lehrkraft verteilt, meist mit Termin. „x von y erledigt“ zählt nur Hausaufgaben mit Termin bis heute."],
    [<CalendarX size={16} />, "versäumt", "Termin vorbei und die Hausaufgabe nicht erledigt."],
    [<Clock size={16} />, "später erledigt", "Nach dem Termin erledigt."],
    ["", "vorzeitig erledigt", "Erledigt, bevor der Termin erreicht ist. Zählt erst ab dem Termin bei „erledigt“."],
    ["", "Runde", "Ein Durchgang mit mehreren Aufgaben einer Übung. Am Ende steht z. B. „5 von 6 geschafft“."],
    ["", "Trainingsplan", "Eine Liste von Übungen. Die Schüler:innen wählen selbst, womit sie anfangen."],
    ["", "Freiwillig", "Ohne Termin verteilt: Schüler:innen können üben, müssen aber nicht."],
    ["", "selbst gewählt", "Ohne Auftrag geübt. Zählt nicht zum Stand von Kapitel und Hausaufgabe."],
    ["", "Lob-Karte", "Ein kurzer Gruß mit Bild, den die Lehrkraft einer Schüler:in schickt („Lob schicken“). Die Schüler:in sieht sie auf der Startseite unter „Neu für dich“ und später unter „Meine Lob-Karten“."],
    ["", "Kapitel sicher", "Mindestens die Hälfte der verteilten Übungen geübt, davon mindestens 2/3 sicher und keine „noch schwierig“."],
    [<Flag size={16} />, "Häufiger Fehler", `Eine Übung, an der mindestens 3 Schüler:innen (und 30 % der Übenden) hängen: auf einer Stufe unter der Hälfte ${OHNE_HILFE}, oder immer wieder derselbe Fehler.`],
    [<UserX size={16} />, "nie angemeldet", "Das Konto wurde noch nie benutzt. Zählt zu „Lange nicht geübt“."],
    [<Clock size={16} />, "Lange nicht geübt", "Nie angemeldet, noch nie geübt oder länger als 7 Schultage nicht geübt. Ein Anlass, die Schüler:in anzusprechen."],
    ["", "Kapitel im Blick", "Das Kapitel auf Start und Überblick: fest gewählt, sonst das der nächsten Hausaufgabe, das zuletzt geübte oder das erste."],
    [<MessageCircleQuestion size={16} />, "Fragen", "Schüler:innen fragen nach, wenn eine Aufgabe unklar ist. Alle Fragen stehen im Reiter „Fragen“."],
    ["", "Lob passt", "Seit Montag der letzten Woche 5 Übungen oder ein Kapitel sicher, oder viel und regelmäßig geübt. Wer lange nicht geübt hat, erscheint nicht, wer in den letzten 4 Wochen eine Karte bekam, nur mit besonderem Anlass."],
    ["", "Zeitraum", "Ändert Mengen (Aufgaben, Tage), Hausaufgaben und häufige Fehler. Der Stand (sicher, auf dem Weg …) ist immer der Stand heute."],
  ];
  return (
    <Dialog title="Was bedeutet das?" subtitle="Begriffe im Lernstand" onClose={onClose} wide>
      <dl className="ls-glossary">
        {rows.map(([icon, term, text]) => (
          <div key={term}><dt><span className="ls-glossary-ico">{icon}</span>{term}</dt><dd>{text}</dd></div>
        ))}
      </dl>
    </Dialog>
  );
}
type ReactNodeLike = import("react").ReactNode;
