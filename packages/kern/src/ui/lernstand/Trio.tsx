// Tooltip-Knopf, Stand-Marke und Kapitel-Balken (Abdeckung bzw. Menge) des Lernstands. Die früheren „Trios“ (drei
// Balken je Stufe) sind ersetzt durch Status.tsx (Symbol + Wort, Stufenpunkte, Kinder je Stand).
// Der Tooltip hängt per Portal am <body> (Safari schneidet sonst in scrollenden Tabellen ab); immer nur einer ist offen.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { coverageShort, KID_STATUS_LABEL, STATUS_LABEL, type LsClassTasks, type LsCoverage, type LsStatus, type Trio } from "@app/src/shared/lernstand";
import { KidBar, StatusIcon, StatusMark } from "./Status";
import "./lernstand.css";
import "./leicht.css";
import { profil } from "../../shared/profil";

export type Tone = "low" | "mid" | "high" | "none";

// ---------------------------------------------------------------------------
// Tooltip

/** Kompakte Tabelle im Tooltip: Zeilen schwer · mittel · leicht, Zahlen rechtsbündig */
export interface TipTable {
  head: ReactNode[];
  rows: { label: string; cells: ReactNode[] }[];
}

export interface TipContent {
  /** Kopfzeile über dem Titel (z. B. Icon + Art) */
  head?: ReactNode;
  /** schmal (≈ 260 px), Zahlen tabellarisch */
  compact?: boolean;
  title?: string;
  rows?: { tone?: Tone | "none"; text: string }[];
  table?: TipTable;
  note?: string;
  /** freier Block unter Zeilen und Tabelle (z. B. Mini-Balken Vergleich zur Klasse) */
  extra?: ReactNode;
}

const TIP_OPEN = `${profil.storage.dash}-ls-tip-open`;

/** Knopf mit Tooltip: Maus zeigt beim Darüberfahren, Tippen/Tastatur heftet an; onOpen = Klick mit der Maus bzw. Knopf im Tooltip */
export function TipButton({ tip, label, className = "", onOpen, openLabel = "Verlauf ansehen", children, tabIndex, busy = false }: {
  tip: TipContent;
  label: string;
  className?: string;
  /** -1 = kein eigener Tabstopp (z. B. in Listenzeilen: ein Tabstopp je Zeile) */
  tabIndex?: number;
  busy?: boolean;
  onOpen?: () => void;
  openLabel?: string;
  children: ReactNode;
}) {
  const id = useId();
  const ref = useRef<HTMLButtonElement>(null);
  const [state, setState] = useState<null | { pinned: boolean; left: number; top: number; arrow: number; above: boolean }>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  /** Platz ausrechnen: mittig unter dem Knopf (zu wenig Platz unten → darüber), am Rand eingerückt */
  const layout = useCallback((pinned: boolean, width: number) => {
    const el = ref.current;
    if (!el) return null;
    const box = el.getBoundingClientRect();
    const left = Math.max(8, Math.min(box.left + box.width / 2 - width / 2, window.innerWidth - width - 8));
    const above = box.bottom + 170 > window.innerHeight && box.top > 180;
    return { pinned, left, top: above ? box.top - 10 : box.bottom + 10, arrow: box.left + box.width / 2 - left, above };
  }, []);
  const place = useCallback((pinned: boolean) => {
    window.dispatchEvent(new CustomEvent(TIP_OPEN, { detail: id }));
    setState(layout(pinned, Math.min(280, window.innerWidth - 16)));
  }, [id, layout]);
  // nach dem Zeichnen mit der echten Breite nachrücken (Pfeil bleibt über dem Knopf)
  useLayoutEffect(() => {
    if (!state || !tipRef.current) return;
    const next = layout(state.pinned, tipRef.current.offsetWidth);
    if (next && Math.abs(next.left - state.left) > 1) setState(next);
  }, [state, layout]);
  const close = useCallback(() => setState(null), []);
  useEffect(() => {
    if (!state) return;
    const onOther = (event: Event) => { if ((event as CustomEvent).detail !== id) close(); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    // angeheftet (Tippen) bleibt beim Scrollen der Seite stehen, nur der schwebende Hover-Tipp schließt
    const onScroll = () => { if (!state.pinned) close(); else place(true); };
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (ref.current?.contains(target) || document.getElementById(id + "-tip")?.contains(target)) return;
      close();
    };
    // Safari (iPad): Ein- und Ausblenden der Leiste löst resize aus – nur echte Breitenänderungen schließen
    const width = window.innerWidth;
    const onResize = () => { if (Math.abs(window.innerWidth - width) > 2) close(); };
    window.addEventListener(TIP_OPEN, onOther);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener(TIP_OPEN, onOther);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [state, id, close]);
  const lastPointer = useRef<string>("");
  return (
    <>
      <button
        ref={ref}
        type="button"
        className={className}
        aria-label={label}
        tabIndex={tabIndex}
        aria-busy={busy || undefined}
        aria-describedby={state ? id + "-tip" : undefined}
        aria-expanded={state?.pinned ? true : undefined}
        onPointerDown={(event) => { lastPointer.current = event.pointerType; }}
        onPointerEnter={(event) => { if (event.pointerType === "mouse" && !state?.pinned) place(false); }}
        onPointerLeave={(event) => { if (event.pointerType === "mouse" && !state?.pinned) close(); }}
        onFocus={(event) => { if (event.currentTarget.matches(":focus-visible") && !state) place(false); }}
        onBlur={() => { if (!state?.pinned) close(); }}
        onClick={(event) => {
          event.stopPropagation();
          // Maus: Klick öffnet direkt (der Tooltip steht schon); Tippen/Tastatur: anheften bzw. lösen
          if (lastPointer.current === "mouse" && onOpen) { close(); onOpen(); return; }
          lastPointer.current = "";
          if (state?.pinned) close(); else place(true);
        }}
      >
        {children}
      </button>
      {state && createPortal(
        <div
          ref={tipRef}
          id={id + "-tip"}
          role="tooltip"
          className={"ls-tip" + (state.pinned ? " pinned" : "") + (state.above ? " above" : "") + (tip.compact ? " compact" : "")}
          style={{ left: state.left, top: state.top, ["--ax" as string]: state.arrow + "px" }}
        >
          {tip.head}
          {tip.title && <b>{tip.title}</b>}
          {tip.rows?.map((row, index) => (
            <span key={index} className="ls-tip-row">{row.tone && <i className={"ls-sw " + row.tone} aria-hidden="true" />}{row.text}</span>
          ))}
          {tip.table && (
            <table className="ls-tip-table">
              <thead><tr><th />{tip.table.head.map((cell, i) => <th key={i}>{cell}</th>)}</tr></thead>
              <tbody>
                {tip.table.rows.map((row) => (
                  <tr key={row.label}><th scope="row">{row.label}</th>{row.cells.map((cell, i) => <td key={i}>{cell}</td>)}</tr>
                ))}
              </tbody>
            </table>
          )}
          {tip.extra}
          {tip.note && <span className="ls-tip-note">{tip.note}</span>}
          {state.pinned && onOpen && <button type="button" className="ls-tip-open" onClick={() => { close(); onOpen(); }}>{openLabel}</button>}
        </div>,
        ref.current?.closest("dialog[open]") ?? document.body,
      )}
    </>
  );
}

const STATUS_TONE: Record<LsStatus, Tone> = { sicher: "high", weg: "mid", hilfe: "low", offen: "none" };

/** Stand als Punkt + Wort; partial = sicher im Geübten, aber Mindestumfang fehlt (Stand bleibt „auf dem Weg“) */
export function StatusTag({ status, kid = false, short = false, partial = false }: { status: LsStatus; kid?: boolean; short?: boolean; partial?: boolean }) {
  // Kinder: „sicher im Geübten“ heißt für sie „auf dem Weg“ (der Mindestumfang ist eine Regel für Lehrkräfte)
  void short;
  const label = kid ? KID_STATUS_LABEL[partial ? "weg" : status] : partial ? "sicher im Geübten" : STATUS_LABEL[status];
  const shown = partial ? "weg" : status;
  return <span className={"ls-status " + shown + (partial && !kid ? " partial" : "")}><StatusMark status={shown} label={label} /></span>;
}

// ---------------------------------------------------------------------------
// Abdeckungs-Balken: ein Balken für alle verteilten Übungen eines Kindes (Kapitel)

const COVERAGE_ORDER: LsStatus[] = ["sicher", "weg", "hilfe", "offen"];

/** Klartext (aria-label): „18 von 30 Übungen geübt: 12 sicher, 5 auf dem Weg, 1 noch schwierig, 12 noch nicht geübt“ */
export function coverageWords(c: LsCoverage, kid = false, leichtWords = ""): string {
  const names = kid ? KID_STATUS_LABEL : STATUS_LABEL;
  // Zusatz „davon …“ (leichtWords, vom Aufrufer gebaut) steht in Klammern direkt hinter „auf dem Weg“, nie als eigene Gruppe
  const parts = COVERAGE_ORDER.filter((st) => c[st] > 0).map((st) => `${c[st]} ${names[st]}${st === "weg" && leichtWords ? ` (${leichtWords})` : ""}`);
  return `${c.practiced} von ${c.total} ${c.total === 1 ? "Übung" : "Übungen"} geübt${parts.length ? ": " + parts.join(", ") : ""}`;
}

/** Balken ohne Knopf; Länge = Anteil der verteilten Übungen (voll = alle): sicher · auf dem Weg · noch schwierig, der Rest grau = noch nicht geübt */
export function CoverageBar({ coverage, size = "md", leicht = 0 }: { coverage: LsCoverage; size?: "sm" | "md" | "lg"; /** davon „auf dem Weg“ mit „auf leicht geschafft“: gleiche Farbe, dunkles unteres Drittel (Teilmenge von weg) */ leicht?: number }) {
  const total = Math.max(1, coverage.total);
  return (
    <span className={"ls-cov " + size} aria-hidden="true">
      {COVERAGE_ORDER.filter((st) => st !== "offen" && coverage[st] > 0).map((st) => (
        <b key={st} className={STATUS_TONE[st] + (st === "weg" && leicht > 0 ? " has-leicht" : "")} style={{ flexGrow: coverage[st], flexBasis: 0, minWidth: 3 }}>
          {st === "weg" && leicht > 0 && <i className="ls-cov-leicht" style={{ width: `${Math.min(100, (leicht / Math.max(1, coverage.weg)) * 100)}%` }} />}
        </b>
      ))}
      {coverage.offen > 0 && <b className="none" style={{ flexGrow: coverage.offen, flexBasis: 0 }} />}
      {coverage.practiced === 0 && coverage.offen === 0 && total > 0 && <b className="none" style={{ flexGrow: 1 }} />}
    </span>
  );
}

/**
 * Tooltip eines Kapitel-Balkens: Titel, eine Zeile Stand (geübt, sicher), eine Zeile Menge im Zeitraum (nur Lehrkraft)
 * bzw. der Hinweis zu „sicher im Geübten“. Keine Prozentzahlen je Stufe, die haben verwirrt.
 */
export function coverageTip(c: LsCoverage, _trio: Trio | null, title: string, kid: boolean, partial: boolean, tasks?: number, cls?: LsClassTasks, leichtWords = ""): TipContent {
  const names = kid ? KID_STATUS_LABEL : STATUS_LABEL;
  const showTasks = !kid && tasks !== undefined;
  return {
    title,
    compact: true,
    rows: [
      { text: `${c.practiced} von ${c.total} ${kid ? "" : "verteilten "}${c.total === 1 ? "Übung" : "Übungen"} geübt, ${c.sicher} ${names.sicher}.` },
      ...(leichtWords ? [{ text: `${c.weg} ${names.weg}, ${leichtWords}.` }] : []),
      ...(partial
        ? [{ text: "Bis mindestens die Hälfte der verteilten Übungen geübt ist, bleibt der Stand „auf dem Weg“." }]
        : showTasks ? [{ text: `${tasks} ${tasks === 1 ? "Aufgabe" : "Aufgaben"} im Zeitraum${cls && cls.max > 0 ? `, Klassenmitte ${String(cls.median).replace(".", ",")}` : ""}.` }] : []),
    ],
  };
}

/**
 * Balken als Knopf: Zeigen/Fokus/Antippen öffnet den Tooltip. Überall dieselbe Regel: Balken = Anteil der verteilten Übungen
 * (grau = noch nicht geübt). Lehrkraft (tasks gegeben): daneben „10/12 Übungen · 48 Aufgaben“ als Zahl (showText aus = nur
 * Balken, die Zahlen stehen im Tooltip). Kinder ohne Klassenvergleich.
 */
export function CoverageButton({ coverage, trio, title, kid = false, partial = false, size = "md", tabIndex, showText = true, hideCount = false, tasks, classTasks, unit = false, leicht = 0, leichtWords = "" }: {
  coverage: LsCoverage;
  trio?: Trio | null;
  title: string;
  kid?: boolean;
  partial?: boolean;
  size?: "sm" | "md" | "lg";
  tabIndex?: number;
  showText?: boolean;
  /** Lehrkraft: Zahl der Aufgaben nicht neben dem Balken zeigen (steht schon an anderer Stelle; Tooltip und Vorlesetext behalten sie) */
  hideCount?: boolean;
  /** Lehrkraft: bearbeitete Aufgaben */
  tasks?: number;
  classTasks?: LsClassTasks;
  /** Lehrkraft: „5 von 12 Übungen sicher“ statt „5 von 12 sicher“ (Schülerseite: das Wovon steht sichtbar da) */
  unit?: boolean;
  /** davon „auf dem Weg“ auf leicht geschafft (Teilmenge von weg, nur Anzeige) und der fertige Text dazu („davon 2 auf leicht geschafft“) */
  leicht?: number;
  leichtWords?: string;
}) {
  const amount = !kid && tasks !== undefined;
  const label = `${title}: ${coverageWords(coverage, kid, leichtWords)}${amount ? `, ${tasks} Aufgaben${classTasks && classTasks.max > 0 ? `, Klassenmitte ${String(classTasks.median).replace(".", ",")}, höchstens ${classTasks.max}` : ""}` : ""}${partial ? ", sicher im Geübten" : ""}`;
  return (
    <TipButton tip={coverageTip(coverage, trio ?? null, title, kid, partial, tasks, classTasks, leichtWords)} label={label} className="ls-cov-btn" tabIndex={tabIndex}>
      <CoverageBar coverage={coverage} size={size} leicht={leicht} />
      {showText && (coverage.practiced
        ? (amount
          ? <span className={"ls-cov-text" + (hideCount ? "" : " two")}><b>{coverage.sicher} von {coverage.total}{unit ? ` ${coverage.total === 1 ? "Übung" : "Übungen"}` : ""} sicher</b>{!hideCount && <small>{tasks} Aufgaben</small>}</span>
          : <span className="ls-cov-text">{coverageShort(coverage)}</span>)
        : <span className="ls-cov-text">noch nichts geübt</span>)}
    </TipButton>
  );
}

/** Legende des Abdeckungs-Balkens: ein Balken, vier Stände */
export function CoverageKey({ kid = false }: { kid?: boolean }) {
  const names = kid ? KID_STATUS_LABEL : STATUS_LABEL;
  return (
    <span className="ls-legend">
      {COVERAGE_ORDER.map((st) => <span key={st}><i className={"ls-sw " + STATUS_TONE[st]} aria-hidden="true" />{names[st]}</span>)}
    </span>
  );
}

/**
 * Kennzahl „5 von 12“ (Übungen sicher) mit dem Balken der Klassenkarte (KidBar, hier gezählt in Übungen): Zahl groß, das Wort „Übung(en) sicher“
 * steht nur im Vorlesetext. Darunter in der grauen Fußzone der Balken über die ganze Breite und je Stand Zeichen mit Zahl, die Wörter
 * (sicher, auf dem Weg …) stehen im Tooltip und Vorlesetext. `aside`: kleine Zusatzangabe neben der Zahl („dazu 3 selbst gewählt“).
 */
export function CoverageFigure({ coverage, title, aside }: { coverage: LsCoverage; title: string; aside?: ReactNode }) {
  const unit = coverage.total === 1 ? "Übung" : "Übungen";
  const complete = coverage.total > 0 && coverage.sicher === coverage.total;
  return (
    <>
      <span className="lt-num">
        <span className="ls-tile-big">
          <span className={"lt-check" + (complete ? " done" : "")} aria-hidden="true"><StatusIcon status="sicher" size={22} /></span>
          <span aria-hidden="true">{coverage.sicher} von {coverage.total}</span>
          <span className="visually-hidden">{title}: {coverage.sicher} von {coverage.total} {unit} sicher</span>
        </span>
        {aside}
      </span>
      <span className="lt-foot">
        <KidBar kids={coverage} size="lg" labelled sure={false} what={`${title}, ${coverage.total} ${unit}`} />
      </span>
    </>
  );
}
