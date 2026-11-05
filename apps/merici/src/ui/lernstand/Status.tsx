// Ein Stand, eine Darstellung (PLAN-LERNSTAND-2): Symbol + Farbe + Wort – nie Farbe allein. Dazu die Stufenpunkte
// (l · m · s, gefüllt = auf dieser Stufe sicher) und der Balken „Kinder je Stand“ der Klasse. Dieselben Bausteine für
// Lehrkraft, Kind und Druck.
import { useState, type ReactNode } from "react";
import { BookOpen, CalendarX, Check, Clock, Flag, Info, Lightbulb, MessageCircleQuestion, RotateCcw, UserX } from "lucide-react";
import type { Level } from "../../content/types";
import { Dialog } from "@schule/kern/src/ui/common";
import { LEVEL_NAME, REFRESH_LABEL, REFRESH_TEXT, STATUS_LABEL, STATUS_ORDER, STATUS_TEXT, type KidCount, type LsStatus } from "../../shared/lernstand";
import "./lernstand.css";

/** Symbol im Kreis: ✓ sicher · halber Kreis auf dem Weg · ! noch schwierig · leerer Ring noch nicht geübt */
export function StatusIcon({ status, size = 18 }: { status: LsStatus; size?: number }) {
  const r = 9;
  return (
    <svg className={"ls-icon " + status} width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      {status === "offen" && <circle cx="10" cy="10" r={r - 1} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 2.4" />}
      {status === "weg" && (
        <>
          <circle cx="10" cy="10" r={r - 0.75} fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d={`M10 ${10 - r + 0.75} A ${r - 0.75} ${r - 0.75} 0 0 1 10 ${10 + r - 0.75} Z`} fill="currentColor" />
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
export function StatusMark({ status, refresh = false, word = true, size = 18, label }: {
  status: LsStatus;
  refresh?: boolean;
  /** Wort neben dem Symbol (in engen Rastern aus; dann steht es im title) */
  word?: boolean;
  size?: number;
  /** anderes Wort (z. B. „sicher im Geübten“) */
  label?: string;
}) {
  const text = label ?? STATUS_LABEL[status];
  return (
    <span className={"ls-mark " + status + (refresh ? " refresh" : "")} title={word ? (refresh ? REFRESH_TEXT : undefined) : text + (refresh ? ` · ${REFRESH_LABEL}` : "")}>
      <StatusIcon status={status} size={size} />
      {word ? <span className="ls-mark-word">{text}</span> : <span className="visually-hidden">{text}</span>}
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
export function StatusKey({ stages = false, refresh = false, only, extra, glossary = true }: { stages?: boolean; refresh?: boolean; only?: readonly LsStatus[]; /** weiterer Hinweis am Ende (gleiche Zeile, grau) */ extra?: string; /** Knopf „Was bedeutet das?“ (für Schüler:innen aus) */ glossary?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="ls-legend ls-statuskey">
      {(only ?? STATUS_ORDER).map((s) => <span key={s} title={STATUS_TEXT[s]}><StatusIcon status={s} size={15} /> {STATUS_LABEL[s]}</span>)}
      {stages && <span title="Gefüllt = auf dieser Stufe sicher"><StageDots levels={[1, 2, 3]} sure={[1, 2]} compact /> sicher auf leicht · mittel · schwer</span>}
      {refresh && <span title={REFRESH_TEXT}><span className="ls-mark-refresh">{REFRESH_LABEL}</span> länger nicht geübt</span>}
      {extra && <span className="ls-key-extra">{extra}</span>}
      {glossary && <GlossaryButton onOpen={() => setOpen(true)} />}
      {open && <Glossary onClose={() => setOpen(false)} />}
    </span>
  );
}

/** Kinder je Stand als ein gestapelter Balken mit Zahlen darunter (Klasse, Kapitel, Abschnitt, Übung) */
export function KidBar({ kids, size = "md", sure = true, extra }: { kids: KidCount; size?: "sm" | "md"; /** Zeile „x von y sicher“ */ sure?: boolean; /** weitere Kennzahlen hinter der Zählung (aria-hidden, der Satz steht im Label) */ extra?: ReactNode }) {
  const total = STATUS_ORDER.reduce((n, s) => n + kids[s], 0);
  const words = STATUS_ORDER.filter((s) => kids[s] > 0).map((s) => `${kids[s]} ${STATUS_LABEL[s]}`).join(", ");
  return (
    <span className={"ls-kidbar " + size} role="img" aria-label={`Schüler:innen: ${words || "keine"}`}>
      <span className="ls-kidbar-bar" aria-hidden="true">
        {STATUS_ORDER.map((s) => (kids[s] > 0 ? <b key={s} className={s} style={{ flexGrow: kids[s] }} title={`${kids[s]} ${STATUS_LABEL[s]}`} /> : null))}
        {total === 0 && <b className="offen" style={{ flexGrow: 1 }} />}
      </span>
      <span className="ls-kidbar-nums" aria-hidden="true">
        {STATUS_ORDER.filter((s) => s !== "offen").map((s) => (
          <span key={s} className={kids[s] ? "" : "zero"} title={STATUS_LABEL[s]}><StatusIcon status={s} size={13} />{kids[s]}</span>
        ))}
        {kids.offen > 0 && <span className="muted" title={STATUS_LABEL.offen}><StatusIcon status="offen" size={13} />{kids.offen}</span>}
        {extra}
      </span>
      {sure && total > 0 && <span className="ls-kidbar-sure" title="In einer Übung: sicher nach der Sicher-Regel. Im Kapitel: mindestens 2/3 der geübten Übungen sicher, keine „noch schwierig“, mindestens die Hälfte geübt. Im Abschnitt: alle geübten Übungen sicher."><b>{kids.sicher}</b> von {total} Schüler:innen sicher</span>}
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
  const rows: [ReactNodeLike, string, string][] = [
    [<StatusIcon status="sicher" size={16} />, "sicher", "Auf mittel (oder schwer) 8 der letzten 10 Aufgaben ohne Lösungsweg, oder die letzte Runde dort mit mindestens 5 Aufgaben zu mindestens 80 %. Wer danach schwach übt, fällt auf „auf dem Weg“ zurück."],
    [<StatusIcon status="weg" size={16} />, "auf dem Weg", "Geübt, aber noch nicht sicher."],
    [<StatusIcon status="hilfe" size={16} />, "noch schwierig", "Ab 5 Aufgaben: von den letzten 10 (leicht/mittel) weniger als die Hälfte ohne Lösungsweg."],
    [<StatusIcon status="offen" size={16} />, "noch nicht geübt", "Keine Aufgabe dieser Übung."],
    [<StageDots levels={[1, 2, 3]} sure={[1, 2]} compact />, "Stufenpunkte", "Drei Punkte für leicht · mittel · schwer. Gefüllt = auf dieser Stufe sicher."],
    [<span className="outcome o-first"><Check size={14} strokeWidth={3} /></span>, "sofort richtig", "Im 1. Versuch richtig gelöst."],
    [<span className="outcome o-second"><RotateCcw size={13} strokeWidth={2.6} /></span>, "selbst verbessert", "Erst falsch, im 2. Versuch richtig (Zeichen ↺ statt ✓)."],
    [<span className="outcome o-failed"><BookOpen size={13} strokeWidth={2.4} /></span>, "mit Lösungsweg", "Nicht selbst gelöst. Die Schüler:in hat sich den Lösungsweg zeigen lassen."],
    ["", "ohne Lösungsweg", "Sofort richtig oder selbst verbessert. Tipps sind erlaubt und zählen nicht als Hilfe."],
    [<Lightbulb size={16} />, "Beispiel angesehen", "Die Schüler:in hat vor dieser Aufgabe auf „So geht’s“ getippt und eine ähnliche Aufgabe mit Musterlösung angesehen. Nur eine Marke: Die Aufgabe zählt ganz normal, auch als „sofort richtig“. Bei Hausaufgaben und Plänen lässt sich der Knopf ausschalten."],
    ["", "Hausaufgabe", "Eine Übung mit Termin, die die Lehrkraft verteilt. „x von y erledigt“ zählt nur Hausaufgaben, deren Termin heute oder früher ist."],
    [<CalendarX size={16} />, "versäumt", "Termin vorbei und die Hausaufgabe nicht erledigt."],
    [<Clock size={16} />, "später erledigt", "Nach dem Termin erledigt."],
    ["", "vorzeitig erledigt", "Erledigt, bevor der Termin erreicht ist. Zählt erst ab dem Termin bei „erledigt“."],
    ["", "Runde", "Ein Durchgang mit mehreren Aufgaben einer Übung. Am Ende steht z. B. „5 von 6 geschafft“."],
    ["", "Trainingsplan", "Eine Liste von Übungen. Die Schüler:in wählt selbst, womit sie anfängt. „x von y erledigt“ zeigt den Fortschritt."],
    ["", "frei zum Üben", "Übungen ohne Termin, die Schüler:innen üben können, aber nicht müssen."],
    ["", "Lob-Karte", "Ein kurzer Gruß mit Bild, den die Lehrkraft einer Schüler:in schickt („Lob schicken“). Die Schüler:in sieht sie auf der Startseite unter „Neu für dich“ und später unter „Meine Lob-Karten“."],
    ["", "Kapitel sicher", "Mindestens die Hälfte der verteilten Übungen geübt, davon mindestens 2/3 sicher und keine „noch schwierig“."],
    [<Flag size={16} />, "Häufiger Fehler", "Eine Übung, an der mindestens 3 Schüler:innen (und 30 % der Übenden) hängen: auf einer Stufe unter der Hälfte ohne Lösungsweg, oder immer wieder derselbe Fehler."],
    [<UserX size={16} />, "Nicht angemeldet", "Die Schüler:in hat sich noch nie angemeldet."],
    ["", "Nachfragen", "Länger als 7 Schultage nicht geübt oder nie angemeldet. Das ist ein Anlass, die Schüler:in anzusprechen."],
    [<MessageCircleQuestion size={16} />, "Fragen", "Schüler:innen melden, wenn eine Aufgabe keinen Sinn ergibt. Die Meldungen stehen im Reiter „Fragen“."],
    ["", "Loben", "Lob fällig: Seit Montag der letzten Woche mindestens 5 Übungen sicher geworden, ein Kapitel ganz sicher oder bei einer Übung drangeblieben. Außerdem: in den letzten 7 Tagen an mindestens 5 Tagen oder mit mindestens 100 Aufgaben geübt, ein deutlicher Trend oder das Wochenziel seit mindestens 4 Wochen erreicht. Wer in den letzten 4 Wochen eine Karte bekam, erscheint nur mit besonderem Anlass."],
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
