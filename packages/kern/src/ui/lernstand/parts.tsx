// Gemeinsame Bausteine des Lernstands: Zeitraum, „Das fällt auf“-Icons, Mini-Wochensäulen, Export-Menü, Download.
import { useEffect, useState, type ReactNode } from "react";
import { ArrowUp, CalendarDays, Check, ChevronDown, Clock, Download, FileSpreadsheet, FileText, Flag, Lightbulb, Lock, MessageCircleQuestion, Sheet, TriangleAlert, UserX } from "lucide-react";
import { api, ApiError, OFFLINE_MESSAGE } from "@app/src/api";
import { dayLabel, NOTICE_LABEL, type Notice, type NoticeKind, type RangePreset, type WeekBar } from "@app/src/shared/lernstand";
import { Pop } from "../layout";
import { href } from "@app/src/ui/router";
import { TipButton } from "./Trio";
import { Select } from "../Select";
import { profil } from "../../shared/profil";

// ---------------------------------------------------------------------------
// Datum

/** „20.9.“ */
export const dm = (value: string | null | undefined) => {
  if (!value) return "–";
  const d = value.length > 10 ? new Date(value) : new Date(value + "T12:00:00");
  return `${d.getDate()}.${d.getMonth() + 1}.`;
};
/** „Do 1.10.“ (eine Funktion für alle Ansichten: shared dayLabel) */
export const wdm = (day: string) => dayLabel(day);

// ---------------------------------------------------------------------------
// Zeitraum

const RANGE_KEY = `${profil.storage.dot}.lernstand.zeitraum`;
export const RANGE_LABEL: Record<RangePreset, string> = { jahr: "seit Schuljahresbeginn", "4w": "letzte 4 Wochen", frei: "Zeitraum" };

export function useRangePreset(): [RangePreset, (value: RangePreset) => void] {
  const [preset, setPreset] = useState<RangePreset>(() => {
    try { return localStorage.getItem(RANGE_KEY) === "4w" ? "4w" : "jahr"; } catch { return "jahr"; }
  });
  return [preset, (value) => {
    setPreset(value);
    try { localStorage.setItem(RANGE_KEY, value); } catch { /* nur für jetzt */ }
  }];
}

/** Kleine Zeile an Karten: „Stand heute“ (hängt nicht vom Zeitraum ab) bzw. der gewählte Zeitraum */
export const SCOPE_NOW = "Stand heute";
export const scopeRange = (preset: RangePreset) => `Zeitraum: ${RANGE_LABEL[preset]}`;

export function RangeSelect({ preset, from, onChange }: { preset: RangePreset; from?: string; onChange: (value: RangePreset) => void }) {
  // am Handy kürzer („seit 1.8.“), damit der Knopf nicht abgeschnitten wird
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia?.("(max-width: 639px)").matches);
  useEffect(() => {
    const query = window.matchMedia?.("(max-width: 639px)");
    if (!query) return;
    const on = () => setNarrow(query.matches);
    query.addEventListener("change", on);
    return () => query.removeEventListener("change", on);
  }, []);
  // Beginn des Schuljahrs immer selbst bestimmen (1. August, wie server/lernstand.ts schoolYearStart) – `from` ist der
  // Beginn des GEWÄHLTEN Zeitraums und wäre bei „4 Wochen“ das Datum vor 4 Wochen
  const yearFrom = preset === "jahr" && from ? from : (() => { const t = new Date(); const y = t.getMonth() >= 7 ? t.getFullYear() : t.getFullYear() - 1; return `${y}-08-01`; })();
  return (
    <Select<RangePreset>
      size="sm"
      className="ls-select"
      aria-label="Zeitraum"
      icon={<CalendarDays size={18} />}
      value={preset}
      onChange={onChange}
      options={[
        { value: "jahr", label: narrow ? `seit ${dm(yearFrom)}` : `${RANGE_LABEL.jahr} (${dm(yearFrom)})` },
        { value: "4w", label: narrow ? "4 Wochen" : RANGE_LABEL["4w"] },
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// „Das fällt auf“

const NOTICE_ICON: Record<NoticeKind, typeof Clock> = { pause: Clock, up: ArrowUp, err: Flag, tip: Lightbulb };

export function NoticeIcon({ kind, large = false, icon }: { kind: NoticeKind; large?: boolean; /** anderes Symbol (z. B. „nie angemeldet“) */ icon?: typeof Clock }) {
  const Icon = icon ?? NOTICE_ICON[kind];
  return <span className={"ls-fa-ic " + kind + (large ? " lg" : "")} aria-hidden="true"><Icon size={large ? 18 : 14} strokeWidth={2.2} /></span>;
}

/** Liste: Icon + 2–4 Wörter; Tooltip knapp: Art, Übung, höchstens zwei Zeilen mit Zahlen (Regel nur auf der Seite des Kindes) */
export function NoticeChip({ notice, tabIndex, oneLine = false, more }: {
  notice: Notice;
  tabIndex?: number;
  /** Übung einzeilig mit „…“ (voller Text im title), z. B. in der Schüler:innen-Liste */
  oneLine?: boolean;
  /** „+n“ direkt hinter dem Titel: weitere Hinweise auf der Seite der Schüler:in (Klick führt dorthin) */
  more?: { n: number; href: string; title: string };
}) {
  // „nie angemeldet“ hat ein eigenes Symbol (UserX), nicht die Uhr
  const icon = notice.kind === "pause" && /nie angemeldet/i.test(notice.words) ? UserX : undefined;
  return (
    <TipButton
      className="ls-fa-chip"
      tabIndex={tabIndex}
      label={`${NOTICE_LABEL[notice.kind]}: ${notice.block ? notice.block + ", " : ""}${(notice.facts ?? []).join(", ")}${more ? `, ${more.n} weitere ${more.n === 1 ? "Hinweis" : "Hinweise"}` : ""}`}
      tip={{
        head: <span className="ls-tip-kind"><NoticeIcon kind={notice.kind} icon={icon} />{NOTICE_LABEL[notice.kind]}</span>,
        title: notice.block,
        rows: (notice.facts ?? []).slice(0, 2).map((text) => ({ text })),
        compact: true,
      }}
    >
      <NoticeIcon kind={notice.kind} icon={icon} />
      {/* zwei Zeilen: oben die Art kurz, darunter die Übung (einmal gekürzt, nur per CSS) */}
      <span className={"ls-fa-two" + (oneLine ? " one" : "")}>
        <span className="ls-fa-top">
          <b>{notice.words}</b>
          {/* kein eigener Link im Knopf: Klick auf „+n“ öffnet die Seite der Schüler:in statt des Tooltips (wie bisher „+n weitere“) */}
          {more && <span className="ls-fa-more-n" title={more.title} aria-hidden="true" onClick={(event) => { event.stopPropagation(); event.preventDefault(); window.location.href = more.href; }}>+{more.n}</span>}
        </span>
        {notice.block && <small title={oneLine ? notice.block : undefined}>{notice.block}</small>}
      </span>
    </TipButton>
  );
}

// ---------------------------------------------------------------------------
// Wochen

/** 8 Mini-Säulen ohne Zahlen (Bild mit Beschriftung, kein eigener Tabstopp); laufende Woche gestrichelt */
/** Mini-Säulen „Aufgaben je Woche“; scaleMax = gemeinsamer Höchstwert (Klasse), damit Säulen zwischen Kindern vergleichbar sind */
export function MiniWeeks({ weeks, name, scaleMax }: { weeks: readonly WeekBar[]; name: string; scaleMax?: number }) {
  const max = Math.max(1, scaleMax ?? 0, ...weeks.map((w) => w.homework + w.free));
  const text = weeks.map((w, i) => `KW ${w.kw}${i === weeks.length - 1 ? " (läuft)" : ""}: ${w.homework + w.free}`).join(", ");
  return (
    <span className="ls-mini-weeks" role="img" aria-label={`${name}, Aufgaben je Woche: ${text}`} title={text}>
      {weeks.map((w, i) => {
        const n = w.homework + w.free;
        return <i key={w.start} className={i === weeks.length - 1 ? "now" : ""} style={{ height: n ? Math.max(3, Math.round((n / max) * 22)) + "px" : "2px" }} />;
      })}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Download und Export-Menü

/** Datei herunterladen (fetch → Blob), Fehlermeldung des Servers als ApiError */
export async function downloadFile(url: string): Promise<{ name: string; headers: Headers }> {
  let response: Response;
  try { response = await fetch(url, { credentials: "same-origin" }); } catch { throw new ApiError(OFFLINE_MESSAGE, 0, true); }
  if (!response.ok) {
    let message = `Der Download ist fehlgeschlagen (Fehler ${response.status}).`;
    try { const data = (await response.json()) as { error?: string }; if (data.error) message = data.error; } catch { /* keine JSON-Antwort */ }
    throw new ApiError(message, response.status);
  }
  const disposition = response.headers.get("content-disposition") ?? "";
  const name = decodeURIComponent(/filename\*=UTF-8''([^;]+)/.exec(disposition)?.[1] ?? /filename="([^"]+)"/.exec(disposition)?.[1] ?? "export");
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  return { name, headers: response.headers };
}

const FIRST_EXPORT_KEY = `${profil.storage.dot}.export.hinweis`;
const firstExportSeen = () => { try { return localStorage.getItem(FIRST_EXPORT_KEY) === "1"; } catch { return true; } };

/** Knopf „Exportieren ▾“: Als PDF / als Excel-Tabelle / als CSV (mit Optionen), Fußzeile zum Datenschutz */
export function ExportMenu({ onPdf, pdfUrl, xlsxUrl, xlsxText, pdfText, csvText, csvUrl, csvOptions }: {
  /** PDF im Browser (Druckansicht) – oder pdfUrl: fertiges PDF vom Server herunterladen */
  onPdf?: () => void;
  pdfUrl?: (options: { pseudo: boolean }) => string;
  /** Excel-Arbeitsmappe (mit Farben, festen Kopfzeilen) */
  xlsxUrl?: (options: { pseudo: boolean }) => string;
  xlsxText?: string;
  pdfText: string;
  csvText: string;
  /** Adresse der CSV aus den gewählten Optionen */
  csvUrl: (options: { level: "chapter" | "block"; pseudo: boolean }) => string;
  /** Klasse: Zeilen je Kapitel/Übung und Nummern statt Namen wählbar */
  csvOptions?: boolean;
}) {
  const [level, setLevel] = useState<"chapter" | "block">("chapter");
  const [pseudo, setPseudo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [seen, setSeen] = useState(firstExportSeen);
  const remember = () => { if (!seen) { setSeen(true); try { localStorage.setItem(FIRST_EXPORT_KEY, "1"); } catch { /* egal */ } } };
  async function csv() { await download(csvUrl({ level, pseudo })); }
  async function download(url: string) {
    setBusy(true);
    setMessage(null);
    try {
      const { name } = await downloadFile(url);
      remember();
      setMessage({ ok: true, text: `Gespeichert: ${name}` });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  }
  return (
    <Pop label="Exportieren" className="ls-export" button={<><Download size={18} aria-hidden="true" /> <span className="ls-export-label">Export</span> <ChevronDown size={16} aria-hidden="true" /></>}>
      {(close) => (
        <div className="ls-export-pop">
          {!seen && <p className="ls-export-first"><Lock size={14} aria-hidden="true" /> Die Datei enthält personenbezogene Daten. Nur auf dienstlichen Geräten bzw. in der Schul-Cloud speichern, nach Gebrauch löschen.</p>}
          {csvOptions && <label className="ls-check ls-export-pseudo"><input type="checkbox" checked={pseudo} onChange={(event) => setPseudo(event.target.checked)} /> Namen durch Nummern ersetzen</label>}
          <button type="button" className="ls-export-item" disabled={busy} onClick={() => { remember(); if (pdfUrl) void download(pdfUrl({ pseudo })); else { close(); onPdf?.(); } }}>
            <FileText size={20} aria-hidden="true" />
            <span><b>Als PDF</b><span>{pdfText}</span></span>
          </button>
          {xlsxUrl && (
            <button type="button" className="ls-export-item" disabled={busy} onClick={() => void download(xlsxUrl({ pseudo }))}>
              <Sheet size={20} aria-hidden="true" />
              <span><b>Als Excel-Tabelle</b><span>{xlsxText}</span></span>
            </button>
          )}
          <button type="button" className="ls-export-item" disabled={busy} onClick={() => void csv()}>
            <FileSpreadsheet size={20} aria-hidden="true" />
            <span><b>Als CSV</b><span>{csvText}</span></span>
          </button>
          {csvOptions && (
            <div className="ls-export-opts">
              <span className="ls-mini-seg" role="radiogroup" aria-label="Zeilen der CSV">
                <span className="muted">CSV-Zeilen:</span>
                <button type="button" role="radio" aria-checked={level === "chapter"} onClick={() => setLevel("chapter")}>je Kapitel</button>
                <button type="button" role="radio" aria-checked={level === "block"} onClick={() => setLevel("block")}>je Übung</button>
              </span>
            </div>
          )}
          {message && <p className={"ls-export-msg" + (message.ok ? " ok" : " bad")} role="status">{message.ok ? <Check size={16} aria-hidden="true" /> : <TriangleAlert size={16} aria-hidden="true" />} {message.text}</p>}
          <p className="ls-export-foot"><Lock size={14} aria-hidden="true" /> Nur Kennzahlen, keine Eingaben, keine Lösungen. Nur für Lehrkräfte der Klasse; der Download wird protokolliert.</p>
        </div>
      )}
    </Pop>
  );
}

/** Karte mit Kopfzeile (Titel links, Zusatz rechts) */
export function Card({ title, aside, children, className = "", titleAside, scope }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string; titleAside?: ReactNode; /** kleine graue Zeile unter der Kopfzeile: „Stand heute“ oder der Zeitraum */ scope?: ReactNode }) {
  return (
    <section className={"ls-card " + className}>
      {(title || aside) && (
        <div className="ls-card-head">
          {title && <h2 className="ls-card-title">{title}{titleAside}</h2>}
          {aside && <div className="ls-card-aside">{aside}</div>}
        </div>
      )}
      {scope && <p className="ls-scope">{scope}</p>}
      {children}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Fragen eines Kindes

/** Offene (neue) Fragen eines Kindes aus der Klasse; null = noch nicht geladen. Zählt über die Konto-Kennung der Meldung. */
export function useOpenQuestions(classId: string, studentId: string | undefined): number | null {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (!studentId) return;
    let live = true;
    api.classReports({ classId, status: "neu" }).then((list) => { if (live) setCount(list.reports.filter((r) => r.userId === studentId).length); }).catch(() => { /* nur ein Hinweis */ });
    return () => { live = false; };
  }, [classId, studentId]);
  return count;
}

/** Hinweis „2 offene Fragen von Anna“ mit Link zum Reiter Fragen; ohne offene Fragen nichts */
export function OpenQuestionsNote({ classId, studentId, name }: { classId: string; studentId: string | undefined; name: string | undefined }) {
  const n = useOpenQuestions(classId, studentId);
  if (!n || !name || !studentId) return null;
  return (
    <a className="ls-qnote" href={href.teacherClass(classId, "fragen", studentId)}>
      <MessageCircleQuestion size={16} aria-hidden="true" /> {n} offene {n === 1 ? "Frage" : "Fragen"} von {name}: im Reiter „Fragen“ ansehen
    </a>
  );
}
