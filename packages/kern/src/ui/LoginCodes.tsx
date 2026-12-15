// Anmeldecodes (Klasse → Einstellungen → Schüler:innen): oben die offenen Codes (alle anzeigen, alle zurückziehen), dann 1. Kinder auswählen
// (eigener Scrollbereich), 2. Gültigkeit wählen (zwei Vorgaben „Nur heute“ und „Bis Schuljahresende“ ohne Vorauswahl, weitere unter „Mehr
// Möglichkeiten“; Tagescode einmal bis heute Abend oder Dauercode bis zu einem Datum), Codes als Liste abschreiben oder als Karten mit QR-Code drucken (A4, 2×5,
// der QR-Code öffnet die Anmeldeseite mit ausgefülltem Code, siehe loginCodeFragment.ts); offene Codes
// erneut anzeigen und nachdrucken (verloren), neu ausstellen oder zurückziehen. Server: kern/server/login-codes.ts (dort
// verschlüsselt gespeichert; ältere Codes nur als Hash, die lassen sich nur neu ausstellen). Drucken als PDF in vier Layouts
// (codekarten.typ): Übersicht für die Lehrkraft, A5 zum Einheften, A6-Karten, kleine Kärtchen.
// Im gemeinsamen Container mit Konto-Sitzung (Antwort mit `konto`, Paket 15) gibt es zusätzlich Codes für alle Fächer: bis zum Ende des
// Schuljahres, Karte „Merici“ mit QR-Code auf die Startseite (/anmelden#code=…). Die Lehrkraft sieht und verwaltet nur ihre eigenen, von
// weiteren Codes anderer Lehrkräfte nur Zahl und Fächer. Codes nur für dieses Fach (Tag, Woche, Monat, Schuljahr, Datum) bleiben wählbar, vor
// allem für Kinder ohne Zuordnung. Alte Codes zugeordneter Kinder (wirdKontoCode: ausgestellt, bevor es hier Codes für alle Fächer gab) werden
// beim Nachdruck durch einen Code für alle Fächer ersetzt; danach bewusst „nur in diesem Fach“ ausgestellte bleiben Fach-Codes.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, KeyRound, Printer, RotateCcw, X } from "lucide-react";
import { apiRequest, errorMessage, userHeaders } from "@app/src/api";
import type { KontoCodeKindSicht, LoginCodeClass, LoginCodeCreated, LoginCodeOpen, LoginCodeShown } from "../shared/login-code-types";
import { fachName } from "../shared/konto-types";
import { appBaseUrl, loginCodeUrl, qrShape } from "./qr-svg";
import { Select } from "./Select";
import "./login-codes.css";

const timeText = (iso: string) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const dayText = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return "heute";
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  if (d.toDateString() === tomorrow.toDateString()) return "morgen";
  return d.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" });
};
const validText = (iso: string) => `${dayText(iso)}, ${timeText(iso)} Uhr`;
const longDate = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
const shortDate = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "numeric", year: "2-digit" });

/** höchstens so viele Tage (wie MAX_VALID_DAYS auf dem Server) */
const MAX_DAYS = 400;
type Validity = "alle" | "today" | "week" | "month" | "schoolyear" | "date";

/** lokales Datum als „JJJJ-MM-TT“ */
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** Ende des Schuljahres: 31. Juli (ab August das des nächsten Jahres) */
const schoolYearEnd = (d: Date) => new Date(d.getMonth() >= 7 ? d.getFullYear() + 1 : d.getFullYear(), 6, 31);
function presetDay(v: Validity, today: Date): string | undefined {
  if (v === "week") return isoDay(addDays(today, 7));
  if (v === "month") {
    const target = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    return isoDay(new Date(target.getFullYear(), target.getMonth(), Math.min(today.getDate(), last)));
  }
  if (v === "schoolyear") return isoDay(schoolYearEnd(today));
  return undefined;
}
const dayLabel = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString("de-DE", { day: "numeric", month: "numeric", year: "numeric" });

function openText(o: LoginCodeOpen, nurHier: boolean): string {
  const fach = nurHier ? "Nur dieses Fach, " : "";
  if (!o.reusable) return `${fach}${nurHier ? "einmal" : "Einmal"} bis ${timeText(o.expiresAt)} Uhr`;
  const used = o.lastUsedAt ? `, zuletzt benutzt ${dayText(o.lastUsedAt)}` : ", noch nicht benutzt";
  return `${fach}${nurHier ? "bis" : "Bis"} ${shortDate(o.expiresAt)}${used}`;
}

/** Codes auf dem Ergebnis-Bildschirm: frisch erzeugt oder erneut angezeigt; alleFaecher: Code der Konto-Person (Paket 15) */
interface ShownCode { studentId: string; name: string; code: string; expiresAt: string; reusable: boolean; alleFaecher?: boolean }
interface ShownCodes { codes: ShownCode[]; missing: number; ohneKonto?: { studentId: string; name: string }[]; ersetzt?: number }
const fromCreated = (c: LoginCodeCreated): ShownCodes => ({
  codes: c.codes.map((code) => ({ ...code, expiresAt: c.expiresAt, reusable: c.reusable, alleFaecher: c.alleFaecher })), missing: 0, ohneKonto: c.ohneKonto,
});
const validityOf = (c: Pick<ShownCode, "expiresAt" | "reusable" | "alleFaecher">) => `${c.alleFaecher ? "a" : c.reusable ? "d" : "t"}|${c.expiresAt}`;
/** gemeinsame Gültigkeit aller Codes, sonst null */
const commonValidity = (codes: ShownCode[]) => (codes.length && codes.every((c) => validityOf(c) === validityOf(codes[0]!)) ? codes[0]! : null);
const shortValid = (c: Pick<ShownCode, "expiresAt" | "reusable" | "alleFaecher">) => (c.alleFaecher ? `alle Fächer, bis ${shortDate(c.expiresAt)}` : c.reusable ? `bis ${shortDate(c.expiresAt)}, immer wieder` : `einmal, bis ${validText(c.expiresAt)}`);

/** Zeile zum Code für alle Fächer eines Kindes */
function kontoText(k: NonNullable<KontoCodeKindSicht["eigener"]>): string {
  const used = k.zuletztGenutzt ? `, zuletzt benutzt ${dayText(k.zuletztGenutzt)}` : ", noch nicht benutzt";
  return `Von dir: Code für alle Fächer, bis ${shortDate(k.laeuftAb)}${used}`;
}

/**
 * „Dazu 1 Code einer anderen Lehrkraft (Physik)“: Codes anderer Lehrkräfte, nur Zahl und Fächer (wer sie ausgestellt hat, sieht die Lehrkraft
 * nach der Datenschutz-Linie nicht); ändern kann sie nur, wer sie ausgestellt hat, oder die Administration
 */
export function weitereText(w: KontoCodeKindSicht["weitere"]): string | null {
  if (!w.anzahl) return null;
  const faecher = w.faecher.map(fachName).join(", ");
  return `Dazu ${w.anzahl === 1 ? "1 Code einer anderen Lehrkraft" : `${w.anzahl} Codes anderer Lehrkräfte`}${faecher ? ` (${faecher})` : ""}. ${w.anzahl === 1 ? "Den kann" : "Die können"} nur sie oder die Administration ändern.`;
}

/** Adresse der Startseite zum Einlösen der Codes für alle Fächer: das Fach ohne seinen Pfad, dazu /anmelden */
export function kontoAnmeldeUrl(appBase: string): string {
  try {
    const u = new URL(appBase);
    const teile = u.pathname.split("/").filter(Boolean);
    teile.pop();
    return `${u.origin}/${teile.length ? `${teile.join("/")}/` : ""}anmelden`;
  } catch {
    return appBase;
  }
}

export function LoginCodesDialog({ classId, className, onClose }: { classId: string; className: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<LoginCodeClass | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [created, setCreated] = useState<ShownCodes | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // keine Vorgabe: Die Lehrkraft wählt bewusst zwischen „nur heute“ und „bis Schuljahresende“ (der längste Code soll nicht still vorgewählt sein)
  const [validity, setValidity] = useState<Validity | null>(null);
  const konto = data?.konto ?? null;
  const [customDay, setCustomDay] = useState("");
  const [confirmAll, setConfirmAll] = useState(false);
  const [confirmShowAll, setConfirmShowAll] = useState(false);
  const [confirmReissue, setConfirmReissue] = useState<string | null>(null);
  const today = useMemo(() => new Date(), []);
  const minDay = isoDay(addDays(today, 1));
  const maxDay = isoDay(addDays(today, MAX_DAYS));
  const until = validity === "date" ? customDay : validity ? presetDay(validity, today) : undefined;
  const untilOk = validity !== null && (validity === "today" || validity === "alle" || (!!until && until >= minDay && until <= maxDay));
  const base = `/api/login-codes/classes/${encodeURIComponent(classId)}`;

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);

  async function load() {
    try { setData(await apiRequest<LoginCodeClass>("GET", base)); } catch (err) { setError(errorMessage(err)); }
  }
  useEffect(() => { void load(); }, [classId]); // eslint-disable-line react-hooks/exhaustive-deps

  const openBy = useMemo(() => {
    const map = new Map<string, LoginCodeOpen[]>();
    for (const o of data?.open ?? []) map.set(o.studentId, [...(map.get(o.studentId) ?? []), o]);
    return map;
  }, [data]);

  function toggle(id: string, on: boolean) {
    setPicked((prev) => { const next = new Set(prev); if (on) next.add(id); else next.delete(id); return next; });
  }

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const art = validity === "alle" ? { alleFaecher: true } : validity === "today" ? {} : { until };
      setCreated(fromCreated(await apiRequest<LoginCodeCreated>("POST", base, { studentIds: [...picked], ...art })));
      setPicked(new Set());
      void load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function revoke(ids?: string[]) {
    setBusy(true);
    setError(null);
    try {
      await apiRequest<{ revoked: number }>("POST", `${base}/revoke`, ids ? { ids } : {});
      setConfirmAll(false);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function reissue(id: string) {
    setBusy(true);
    setError(null);
    try {
      setCreated(fromCreated(await apiRequest<LoginCodeCreated>("POST", `${base}/reissue`, { id })));
      setConfirmReissue(null);
      void load();
    } catch (err) {
      setError(errorMessage(err));
      void load();
    } finally {
      setBusy(false);
    }
  }

  async function show(ids?: string[]) {
    setBusy(true);
    setError(null);
    try {
      const result = await apiRequest<LoginCodeShown>("POST", `${base}/show`, ids ? { ids } : {});
      if (!result.codes.length) {
        setError("Dieser Code lässt sich nicht anzeigen, weil davon nur eine Prüfsumme gespeichert ist. Stell ihn bei Bedarf neu aus.");
        void load();
        return;
      }
      setCreated({ codes: result.codes, missing: result.missing, ersetzt: result.ersetzt });
      setConfirmShowAll(false);
      if (result.ersetzt) void load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const appBase = useAppBase();
  const cards = useMemo(() => (created ? loginCards(created, className, appBase) : []), [created, className, appBase]);
  // Karte „Merici“ (ohne Fach) für Codes für alle Fächer, Fach-Marke für die übrigen; gemischt: zwei Druckreihen
  const kartenMerici = cards.filter((c) => c.key.endsWith(":a"));
  const kartenFach = cards.filter((c) => !c.key.endsWith(":a"));
  const head = useMemo(() => (created ? sheetHead(created, className) : undefined), [created, className]);
  const common = created ? commonValidity(created.codes) : null;

  const students = data?.students ?? [];
  const nurHier = konto ? "nur in diesem Fach, " : "";
  const kontoEigene = Object.values(konto?.kinder ?? {}).map((k) => k.eigener).filter((e): e is NonNullable<typeof e> => !!e);
  const viewableCount = (data?.open.filter((o) => o.viewable).length ?? 0) + kontoEigene.filter((e) => e.anzeigbar).length;
  const openCount = (data?.open.length ?? 0) + kontoEigene.length;
  /** alte Codes nur für dieses Fach, die beim Anzeigen durch Codes für alle Fächer ersetzt werden */
  const umstellbar = data?.open.filter((o) => o.wirdKontoCode).length ?? 0;
  const allPicked = students.length > 0 && students.every((s) => picked.has(s.id));
  const close = () => { if (!busy) onClose(); };

  return (
    <dialog
      ref={ref}
      className="dialog lc-dialog"
      aria-labelledby="lc-title"
      onCancel={(event) => { event.preventDefault(); close(); }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}
    >
      <div className="dialog-inner">
        <header className="dialog-head">
          <h2 id="lc-title">Anmeldecodes {className}</h2>
          <button type="button" className="icon-button" aria-label="Schließen" onClick={close}><X size={24} /></button>
        </header>

        {!created ? (
          <div className="dialog-body lc-body">
            <p className="lc-intro">Für Kinder ohne IServ-Zugang: Mit dem Code melden sie sich in ihrem eigenen Konto an.</p>
            <details className="lc-regeln">
              <summary>So funktionieren Anmeldecodes</summary>
              <ul>
                <li>Nach der Anmeldung mit dem Code bleibt das Kind 12 Stunden angemeldet.</li>
                {konto && <li>Ein Code für alle Fächer öffnet jedes Fach, in dem das Kind schon ist.</li>}
                <li>Code verloren? Beim Kind „anzeigen“ tippen und nachdrucken. „Neu ausstellen“ macht den alten Code ungültig.</li>
                {konto && <li>Codes anderer Lehrkräfte gelten daneben weiter. Ändern kannst du nur deine eigenen.</li>}
              </ul>
            </details>
            {openCount > 0 && (
              <section className="lc-offen" aria-labelledby="lc-offen-titel">
                <h3 id="lc-offen-titel" className="lc-schritt">Offene Codes ({openCount})</h3>
                {!confirmAll && !confirmShowAll && (
                  <span className="lc-offen-knoepfe">
                    {viewableCount > 0 && (
                      <button type="button" className="button small secondary" disabled={busy} onClick={() => (umstellbar ? setConfirmShowAll(true) : void show())}>
                        <Eye size={16} aria-hidden="true" /> {viewableCount === openCount ? "Alle anzeigen und drucken" : `${viewableCount} anzeigen und drucken`}
                      </button>
                    )}
                    <button type="button" className="button small secondary lc-gefahr" disabled={busy} onClick={() => setConfirmAll(true)}>
                      Alle zurückziehen
                    </button>
                  </span>
                )}
                {confirmShowAll && (
                  <span className="lc-confirm" role="group" aria-label="Offene Codes anzeigen">
                    <span className="small-print">
                      {umstellbar === 1 ? "Ein älterer Code nur für dieses Fach wird" : `${umstellbar} ältere Codes nur für dieses Fach werden`} dabei durch
                      {umstellbar === 1 ? " einen Code" : " Codes"} für alle Fächer ersetzt, {umstellbar === 1 ? "gültig" : "jeweils gültig"} bis {konto ? longDate(konto.ablauf) : "Schuljahresende"}.
                      Die alten Karten gelten dann nicht mehr.
                    </span>
                    <button type="button" className="button primary small" disabled={busy} onClick={() => void show()}>Anzeigen</button>
                    <button type="button" className="button ghost small" disabled={busy} onClick={() => setConfirmShowAll(false)}>Nein</button>
                  </span>
                )}
                {confirmAll && (
                  <span className="lc-confirm" role="group" aria-label="Alle offenen Codes zurückziehen">
                    <span className="small-print">
                      Alle {openCount} Codes ungültig machen?
                      {konto && kontoEigene.length > 0 && (kontoEigene.length === 1
                        ? " Auch dein Code für alle Fächer gilt dann nicht mehr, in keinem Fach."
                        : ` Auch deine ${kontoEigene.length} Codes für alle Fächer gelten dann nicht mehr, in keinem Fach.`)}
                      {konto && " Codes anderer Lehrkräfte für alle Fächer bleiben."}
                    </span>
                    <button type="button" className="button danger small" disabled={busy} onClick={() => void revoke()}>Ja, zurückziehen</button>
                    <button type="button" className="button ghost small" disabled={busy} onClick={() => setConfirmAll(false)}>Nein</button>
                  </span>
                )}
              </section>
            )}
            {!data && !error && <p className="muted">Wird geladen …</p>}
            {data && students.length === 0 && <p className="muted">In dieser Klasse sind noch keine Schüler:innen.</p>}
            {students.length > 0 && (
              <>
                <div className="lc-tools">
                  <h3 className="lc-schritt">1. Kinder auswählen</h3>
                  <label className="lc-row lc-all">
                    <input type="checkbox" checked={allPicked} onChange={(e) => setPicked(e.target.checked ? new Set(students.map((s) => s.id)) : new Set())} />
                    <span>Alle auswählen</span>
                  </label>
                </div>
                <ul className="lc-list" aria-label="Schüler:innen">
                  {students.map((s) => {
                    const open = openBy.get(s.id) ?? [];
                    const kk = konto?.kinder[s.id];
                    const eigener = kk?.eigener ?? null;
                    const weitere = kk ? weitereText(kk.weitere) : null;
                    return (
                      <li key={s.id} className="lc-item">
                        <label className="lc-row">
                          <input type="checkbox" checked={picked.has(s.id)} onChange={(e) => toggle(s.id, e.target.checked)} />
                          <span className="lc-name">{s.name}</span>
                        </label>
                        {open.map((o) => (
                          <span key={o.id} className="lc-open">
                            <span className="lc-open-text">{openText(o, !!konto)}</span>
                            {confirmReissue === o.id ? (
                              <span className="lc-confirm" role="group" aria-label={`Code für ${s.name} neu ausstellen`}>
                                <span className="small-print">
                                  {o.wirdKontoCode
                                    ? `Das Kind bekommt einen Code für alle Fächer, gültig bis ${konto ? longDate(konto.ablauf) : "Schuljahresende"}. Dieser Code gilt dann nicht mehr.`
                                    : "Der alte Code gilt dann nicht mehr."}
                                </span>
                                <button type="button" className="button primary small" disabled={busy} onClick={() => void reissue(o.id)}>
                                  {o.wirdKontoCode ? "Ersetzen" : "Neu ausstellen"}
                                </button>
                                <button type="button" className="button ghost small" disabled={busy} onClick={() => setConfirmReissue(null)}>Nein</button>
                              </span>
                            ) : (
                              <span className="lc-open-actions">
                                {o.wirdKontoCode ? (
                                  <button type="button" className="link-button small" disabled={busy} onClick={() => setConfirmReissue(o.id)}>
                                    <RotateCcw size={16} aria-hidden="true" /> durch Code für alle Fächer ersetzen
                                  </button>
                                ) : o.viewable ? (
                                  <button type="button" className="link-button small" disabled={busy} onClick={() => void show([o.id])}>
                                    <Eye size={16} aria-hidden="true" /> anzeigen
                                  </button>
                                ) : (
                                  <button type="button" className="link-button small" disabled={busy} title="Der alte Code wird ungültig" onClick={() => setConfirmReissue(o.id)}>
                                    <RotateCcw size={16} aria-hidden="true" /> neu ausstellen
                                  </button>
                                )}
                                <button type="button" className="link-button small lc-gefahr" disabled={busy} onClick={() => void revoke([o.id])}>zurückziehen</button>
                              </span>
                            )}
                          </span>
                        ))}
                        {eigener && (
                          <span className="lc-open">
                            <span className="lc-open-text">{kontoText(eigener)}</span>
                            {confirmReissue === eigener.id ? (
                              <span className="lc-confirm" role="group" aria-label={`Code für alle Fächer für ${s.name} neu ausstellen`}>
                                <span className="small-print">Dein alter Code gilt dann nicht mehr.</span>
                                <button type="button" className="button primary small" disabled={busy} onClick={() => void reissue(eigener.id)}>Neu ausstellen</button>
                                <button type="button" className="button ghost small" disabled={busy} onClick={() => setConfirmReissue(null)}>Nein</button>
                              </span>
                            ) : (
                              <span className="lc-open-actions">
                                {eigener.anzeigbar && (
                                  <button type="button" className="link-button small" disabled={busy} onClick={() => void show([eigener.id])}>
                                    <Eye size={16} aria-hidden="true" /> anzeigen
                                  </button>
                                )}
                                <button type="button" className="link-button small" disabled={busy} title="Der alte Code wird ungültig" onClick={() => setConfirmReissue(eigener.id)}>
                                  <RotateCcw size={16} aria-hidden="true" /> neu ausstellen
                                </button>
                                <button type="button" className="link-button small lc-gefahr" disabled={busy} onClick={() => void revoke([eigener.id])}>zurückziehen</button>
                              </span>
                            )}
                          </span>
                        )}
                        {weitere && <span className="lc-open"><span className="lc-open-text">{weitere}</span></span>}
                        {kk && !kk.moeglich && validity === "alle" && (
                          <span className="lc-open"><span className="lc-open-text">Code für alle Fächer erst nach der ersten Anmeldung mit dem Schulkonto</span></span>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <fieldset className="lc-validity">
                  <legend className="lc-schritt">2. Wie lange soll der Code gelten?</legend>
                  <div className="lc-vorgaben">
                    {([
                      ["today", "Nur heute", konto ? "Einmal, nur in diesem Fach, bis heute Abend. Für eine Stunde im Unterricht." : "Einmal, bis heute Abend. Für eine Stunde im Unterricht."],
                      konto
                        ? ["alle", "Bis Schuljahresende", `In allen Fächern, immer wieder bis ${longDate(konto.ablauf)}. Für Kinder, die dauerhaft ohne IServ üben.`]
                        : ["schoolyear", "Bis Schuljahresende", `Immer wieder bis ${dayLabel(presetDay("schoolyear", today)!)}. Für Kinder, die dauerhaft ohne IServ üben.`],
                    ] as [Validity, string, string][]).map(([value, label, text]) => (
                      <label key={value} className={"lc-vorgabe" + (validity === value ? " on" : "")}>
                        <input type="radio" name="lc-validity" value={value} checked={validity === value} onChange={() => setValidity(value)} />
                        <span><strong>{label}</strong><span className="lc-vorgabe-text">{text}</span></span>
                      </label>
                    ))}
                  </div>
                  <details className="lc-mehr" open={validity !== null && validity !== "today" && validity !== (konto ? "alle" : "schoolyear")}>
                    <summary>Mehr Möglichkeiten</summary>
                    {([
                      ["week", `${nurHier}immer wieder, 1 Woche (bis ${dayLabel(presetDay("week", today)!)})`],
                      ["month", `${nurHier}immer wieder, 1 Monat (bis ${dayLabel(presetDay("month", today)!)})`],
                      ...(konto ? [["schoolyear", `${nurHier}immer wieder, bis Schuljahresende (${dayLabel(presetDay("schoolyear", today)!)})`]] : []),
                      ["date", `${nurHier}immer wieder, bis zu einem Datum`],
                    ] as [Validity, string][]).map(([value, label]) => (
                      <label key={value} className="lc-row lc-radio">
                        <input type="radio" name="lc-validity" value={value} checked={validity === value} onChange={() => setValidity(value)} />
                        <span>{label}</span>
                      </label>
                    ))}
                    {validity === "date" && (
                      <input
                        type="date"
                        className="lc-date"
                        aria-label="Gültig bis"
                        min={minDay}
                        max={maxDay}
                        value={customDay}
                        onChange={(e) => setCustomDay(e.target.value)}
                      />
                    )}
                  </details>
                </fieldset>
              </>
            )}
            {error && <p className="report-problem" role="alert">{error}</p>}
          </div>
        ) : (
          <div className="dialog-body">
            <button type="button" className="link-button lc-zurueck" onClick={() => setCreated(null)}>Zurück zur Liste</button>
            {!common ? (
              <p className="lc-note">Wie lange jeder Code gilt, steht in der Liste. Gib jedem Kind nur seinen eigenen.</p>
            ) : common.alleFaecher ? (
              <p className="lc-note">
                {created.codes.length > 1 ? "Jeder Code gilt" : "Der Code gilt"} <strong>in allen Fächern</strong>, in denen das Kind schon ist, immer wieder
                bis <strong>{longDate(common.expiresAt)}</strong>. Gib jedem Kind nur seinen eigenen.
              </p>
            ) : common.reusable ? (
              <p className="lc-note">
                {created.codes.length > 1 ? "Jeder Code gilt" : "Der Code gilt"} <strong>immer wieder</strong> bis <strong>{longDate(common.expiresAt)}</strong>.
                Gib jedem Kind nur seinen eigenen.
              </p>
            ) : (
              <p className="lc-note">
                {created.codes.length > 1 ? "Jeder Code gilt" : "Der Code gilt"} <strong>einmal</strong> und bis <strong>{validText(common.expiresAt)}</strong>.
                Gib jedem Kind nur seinen eigenen.
              </p>
            )}
            {!!created.ohneKonto?.length && (
              <p className="lc-once" role="note">
                Kein Code für alle Fächer für {created.ohneKonto.map((k) => k.name).join(", ")}: {created.ohneKonto.length === 1 ? "Das Kind hat" : "Die Kinder haben"} sich
                noch nie mit dem Schulkonto angemeldet. Für {created.ohneKonto.length === 1 ? "das Kind" : "sie"} geht ein Code nur für dieses Fach: oben bei „Der Code gilt“
                „nur in diesem Fach“ wählen.
              </p>
            )}
            {!!created.ersetzt && (
              <p className="lc-once" role="note">
                {created.ersetzt === 1 ? "Ein älterer Code nur für dieses Fach wurde" : `${created.ersetzt} ältere Codes nur für dieses Fach wurden`} durch
                {created.ersetzt === 1 ? " einen Code" : " Codes"} für alle Fächer ersetzt. Die alten Karten gelten nicht mehr, bitte die neuen austeilen.
              </p>
            )}
            {created.missing > 0 && (
              <p className="lc-once" role="note">
                {created.missing === 1 ? "Ein älterer Code lässt" : `${created.missing} ältere Codes lassen`} sich nicht anzeigen, weil davon nur eine Prüfsumme
                gespeichert ist. Bei Bedarf beim Kind neu ausstellen.
              </p>
            )}
            {kartenMerici.length > 0 && kartenFach.length > 0 && <p className="lc-note">Karten für alle Fächer:</p>}
            {kartenMerici.length > 0 && <PrintChoices cards={kartenMerici} adresse={hostOf(kontoAnmeldeUrl(appBase))} kopf={head} marke="merici" />}
            {kartenMerici.length > 0 && kartenFach.length > 0 && <p className="lc-note">Karten nur für dieses Fach:</p>}
            {kartenFach.length > 0 && <PrintChoices cards={kartenFach} adresse={hostOf(appBase)} kopf={head} />}
            <table className="lc-table">
              <thead><tr><th scope="col">Name</th><th scope="col">Code</th>{!common && <th scope="col">gilt</th>}</tr></thead>
              <tbody>
                {created.codes.map((c) => (
                  <tr key={`${c.studentId}:${c.alleFaecher ? "a" : "f"}:${c.code}`}>
                    <td>{c.name}</td><td className="lc-code">{c.code}</td>
                    {!common && <td className="muted small-print">{shortValid(c)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="muted small-print">Offene Codes kannst du später hier wieder anzeigen und drucken.</p>
            {error && <p className="report-problem" role="alert">{error}</p>}
          </div>
        )}

        <footer className="dialog-actions">
          {!created ? (
            <>
              {students.length > 0 && (picked.size === 0 || !untilOk) && (
                <span className="lc-fuss-hinweis" role="status">{picked.size === 0 ? "Wähle zuerst oben Kinder aus." : validity === "date" ? "Wähle ein Datum." : "Wähle, wie lange der Code gilt."}</span>
              )}
              <button type="button" className="button ghost" disabled={busy} onClick={close}>Abbrechen</button>
              <button type="button" className="button primary" disabled={busy || picked.size === 0 || !untilOk} onClick={() => void create()}>
                <KeyRound size={18} aria-hidden="true" /> {picked.size > 1 ? `${picked.size} Codes erzeugen` : "Code erzeugen"}
              </button>
            </>
          ) : (
            <button type="button" className="button primary" onClick={onClose}>Fertig</button>
          )}
        </footer>
      </div>
    </dialog>
  );
}

/** Texte einer Karte (Anmelde- oder Einladungscode); Druck als PDF vom Server (kern/server/code-cards.ts) */
export interface CardText { key: string; name: string; zeile: string; hinweis: string; code: string; gueltig: string; url: string }

/** Karten je A4-Seite (2 Spalten × 5 Zeilen) */
export const CARDS_PER_PAGE = 10;

/** Adresse der App für die QR-Codes: PUBLIC_URL (GET /api/config), solange die noch lädt bzw. ohne Angabe die im Browser */
export function useAppBase(): string {
  const [publicUrl, setPublicUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    apiRequest<{ publicUrl?: string }>("GET", "/api/config").then((config) => { if (alive) setPublicUrl(config.publicUrl ?? null); }, () => undefined);
    return () => { alive = false; };
  }, []);
  return appBaseUrl(window.location, publicUrl);
}

/**
 * Notlösung ohne Typst auf dem Server: nur die Karten (.lc-print-sheet) über den Browser drucken. Mit sheetId nur diesen Kartensatz (gemischter
 * Druck: Karten für alle Fächer und Karten nur für dieses Fach hängen je als eigener Satz an der Seite), die übrigen bleiben weg.
 */
function printSheet(sheetId?: string) {
  const andere = sheetId ? [...document.querySelectorAll<HTMLElement>(".lc-print-sheet")].filter((el) => el.id !== sheetId) : [];
  for (const el of andere) el.classList.add("lc-print-weg");
  document.body.classList.add("lc-printing");
  const done = () => {
    document.body.classList.remove("lc-printing");
    for (const el of andere) el.classList.remove("lc-print-weg");
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  window.print();
}

/**
 * Karten als PDF holen und in einem neuen Tab öffnen (dort drucken oder speichern). Der Tab wird schon beim Klick geöffnet,
 * sonst blockiert Safari ihn nach dem Warten als Popup; Drucken über einen unsichtbaren Rahmen ergibt in Safari leere Seiten.
 * Ist kein Tab da, wird die Datei heruntergeladen. Fehlt Typst auf dem Server, druckt der Browser die Karten selbst.
 */
async function printCards(cards: CardText[], win: Window | null, sheet: PrintSheet = {}): Promise<"tab" | "datei" | "browser"> {
  const { layout = "karten10", adresse, kopf, filename = "karten.pdf", marke, sheetId, frei } = sheet;
  const response = await fetch("/api/login-codes/cards.pdf", {
    method: "POST", credentials: "same-origin",
    headers: { Accept: "application/pdf", "Content-Type": "application/json", ...userHeaders() },
    body: JSON.stringify({ layout, ...(adresse ? { adresse } : {}), ...(kopf ? { kopf } : {}), ...(marke ? { marke } : {}), ...(frei ? { frei } : {}), cards: cards.map(({ key: _key, ...card }) => card) }),
  });
  if (!response.ok) {
    let message = "";
    try { message = ((await response.json()) as { error?: string }).error ?? ""; } catch { /* kein JSON */ }
    win?.close();
    if (response.status === 503 && /Typst/.test(message) && layout === "karten10") { printSheet(sheetId); return "browser"; }
    throw new Error(message || `Die Karten konnten nicht erzeugt werden (Fehler ${response.status}).`);
  }
  const blobUrl = URL.createObjectURL(new Blob([await response.arrayBuffer()], { type: "application/pdf" }));
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 10 * 60_000);
  if (win && !win.closed) {
    win.location.href = blobUrl;
    return "tab";
  }
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  return "datei";
}

/** Drucklayouts (kern/typst/codekarten.typ) */
export type PrintLayout = "karten10" | "a6" | "a5" | "uebersicht";
interface PrintSheet {
  layout?: PrintLayout; adresse?: string; kopf?: { titel: string; datum: string; gueltig: string }; filename?: string;
  /** „merici“: Karte für alle Fächer (Name „Merici“ und Merici-Logo statt des Fachs) */
  marke?: "merici";
  /** id des Kartensatzes für den Browser-Druck (CardSheet), damit nur er gedruckt wird */
  sheetId?: string;
  /** nur kleine Kärtchen: so viele Plätze am Anfang des Blatts bleiben frei (angefangenes Blatt) */
  frei?: number;
}

/** Adresse ohne Protokoll und ohne Schrägstrich am Ende („schule.example/mathe“, „schule.example/anmelden“): steht unter dem QR-Code */
const hostOf = (url: string) => { try { const u = new URL(url); return (u.host + u.pathname).replace(/\/+$/, ""); } catch { return ""; } };
const fileSafe = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "Klasse";

/** Kopf der Übersicht für die Lehrkraft */
function sheetHead(created: ShownCodes, className: string) {
  const common = commonValidity(created.codes);
  return {
    titel: classLabel(className),
    datum: new Date().toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }),
    gueltig: !common ? "Gültigkeit steht auf den Karten"
      : common.alleFaecher ? `Gilt in allen Fächern immer wieder bis ${longDate(common.expiresAt)}`
      : common.reusable ? `Gilt immer wieder bis ${longDate(common.expiresAt)}` : `Gilt einmal, bis ${validText(common.expiresAt)}`,
  };
}

/** Druckformate, das meist genutzte zuerst und hervorgehoben */
const PRINT_CHOICES: { layout: PrintLayout; label: string; text: string; file: string; empfohlen?: boolean }[] = [
  { layout: "karten10", label: "Kleine Kärtchen", text: "Meist genutzt. 10 je A4-Seite zum Ausschneiden", file: "Kaertchen", empfohlen: true },
  { layout: "a6", label: "Karten A6", text: "4 je A4-Seite", file: "A6" },
  { layout: "a5", label: "Zum Einheften", text: "2 je A4-Seite (A5), mit Lochrand", file: "A5" },
  { layout: "uebersicht", label: "Übersicht für dich", text: "A4-Liste mit allen Namen und Codes", file: "Uebersicht" },
];

/** Anleitung auf der Karte je Layout (A5 bringt die Anleitung selbst mit); nie nur „iPad“: auch Handy und Laptop */
const LOGIN_HINT: Record<PrintLayout, string> = {
  karten10: "Mit der Kamera scannen und auf „Anmelden“ tippen.",
  a6: "Mit der Kamera deines Geräts scannen und auf „Anmelden“ tippen. Ohne Kamera: die Adresse unter dem QR-Code im Browser öffnen und mit dem Code anmelden. Bewahre die Karte auf: Du brauchst den Code wieder, wenn du abgemeldet bist.",
  a5: "",
  uebersicht: "",
};

/**
 * Vier PDF-Kacheln für Anmeldecodes, alle gleich gebaut (Symbol links, Text linksbündig, gleiche Höhe). Ein Klick erstellt das PDF sofort;
 * darunter steht, dass es erstellt wird und wann es fertig ist, mit dem Hinweis, die Datei nach dem Drucken zu löschen. Bei wenigen Kärtchen
 * lässt sich ein angefangenes Blatt weiter nutzen: Die Wahl der ersten freien Stelle steht nur in der Kachel „Kleine Kärtchen“.
 */
function PrintChoices({ cards, adresse, kopf, marke }: { cards: CardText[]; adresse: string; kopf?: PrintSheet["kopf"]; marke?: "merici" }) {
  const [busy, setBusy] = useState<PrintLayout | null>(null);
  const [fertig, setFertig] = useState<{ layout: PrintLayout; wie: "tab" | "datei" | "browser" } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [frei, setFrei] = useState(0);
  const sheetId = `lc-sheet-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const freiId = `${sheetId}-frei`;
  const titleId = `${sheetId}-titel`;
  const labelOf = (layout: PrintLayout) => PRINT_CHOICES.find((c) => c.layout === layout)?.label ?? "";
  async function run(choice: (typeof PRINT_CHOICES)[number]) {
    setBusy(choice.layout);
    setFertig(null);
    setError(null);
    const win = window.open("", "_blank");
    if (win) win.document.title = "PDF wird erstellt …";
    const filename = `Anmeldecodes-${fileSafe(kopf?.titel ?? "")}-${choice.file}.pdf`;
    try {
      const wie = await printCards(cards.map((c) => ({ ...c, hinweis: LOGIN_HINT[choice.layout] })), win, {
        layout: choice.layout, adresse, kopf, filename, marke, sheetId, frei: choice.layout === "karten10" ? frei : 0,
      });
      setFertig({ layout: choice.layout, wie });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  }
  const status = busy
    ? `PDF „${labelOf(busy)}“ wird erstellt …`
    : fertig
      ? fertig.wie === "browser"
        ? `„${labelOf(fertig.layout)}“ geht an den Drucker.`
        : `PDF „${labelOf(fertig.layout)}“ ist fertig${fertig.wie === "tab" ? " und in einem neuen Tab geöffnet" : " und heruntergeladen"}. Lösche die Datei nach dem Drucken, sie enthält die Codes.`
      : "Die PDF-Datei enthält die Codes. Lösche sie nach dem Drucken.";
  return (
    <section className="lc-print" aria-labelledby={titleId}>
      <h3 id={titleId} className="lc-print-title">Als PDF drucken</h3>
      <div className="lc-print-grid">
        {PRINT_CHOICES.map((choice) => {
          const mitFrei = choice.layout === "karten10" && cards.length < CARDS_PER_PAGE;
          return (
            <div key={choice.layout} className={"lc-print-kachel" + (choice.empfohlen ? " lc-empfohlen" : "")}>
              <button type="button" className="lc-print-choice" disabled={busy !== null} onClick={() => void run(choice)}>
                <Printer size={20} aria-hidden="true" />
                <span>
                  <span className="lc-print-label">{busy === choice.layout ? "Wird erstellt …" : choice.label}</span>
                  <span className="lc-print-text">{choice.text}</span>
                </span>
              </button>
              {mitFrei && (
                <span className="lc-frei">
                  <span id={freiId}>Angefangenes Blatt? Erste freie Stelle:</span>
                  <Select size="sm" aria-labelledby={freiId} value={frei} onChange={setFrei} options={Array.from({ length: CARDS_PER_PAGE - cards.length + 1 }, (_, i) => ({ value: i, label: String(i + 1) }))} />
                </span>
              )}
            </div>
          );
        })}
      </div>
      <p className={"lc-print-status" + (fertig && !busy ? " fertig" : "")} role="status">{status}</p>
      {error && <p className="report-problem" role="alert">{error}</p>}
      {createPortal(<CardSheet id={sheetId} cards={cards.map((c) => ({ ...c, hinweis: LOGIN_HINT.karten10 }))} />, document.body)}
    </section>
  );
}

/** Knopf „Karten drucken“ samt Druckansicht für den Notfall (am Bildschirm unsichtbar) und Fehlermeldung */
export function PrintCardsButton({ cards }: { cards: CardText[] }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run() {
    setBusy(true);
    setError(null);
    // Tab sofort beim Klick öffnen (Popup-Sperre), das PDF kommt nach
    const win = window.open("", "_blank");
    if (win) win.document.title = "Karten werden erstellt …";
    try { await printCards(cards, win); } catch (err) { setError(err instanceof Error ? err.message : String(err)); } finally { setBusy(false); }
  }
  return (
    <>
      <button type="button" className="button secondary" disabled={busy} onClick={() => void run()}>
        <Printer size={18} aria-hidden="true" /> {busy ? "Einen Moment …" : "Karten drucken"}
      </button>
      {error && <span className="report-problem lc-print-error" role="alert">{error}</span>}
      {createPortal(<CardSheet cards={cards} />, document.body)}
    </>
  );
}

/** Druckansicht für den Browser-Druck: A4-Seiten mit je 2×5 Karten zum Ausschneiden; Reihenfolge wie im PDF: Name, QR-Code, Code, Gültigkeit, Anleitung */
function CardSheet({ cards, id }: { cards: CardText[]; id?: string }) {
  const pages: CardText[][] = [];
  for (let i = 0; i < cards.length; i += CARDS_PER_PAGE) pages.push(cards.slice(i, i + CARDS_PER_PAGE));
  return (
    <div className="lc-print-sheet" id={id} aria-hidden="true">
      {pages.map((page, index) => (
        <div key={index} className="lc-page">
          {page.map((c) => (
            <div key={c.key} className="lc-slip">
              <div className="lc-slip-text">
                <div className="lc-slip-name">{c.name}</div>
                <div className="lc-slip-class">{c.zeile}</div>
              </div>
              <QrCard url={c.url} />
              <div className="lc-slip-foot">
                <div className="lc-slip-code">{c.code}</div>
                <div className="lc-slip-valid">{c.gueltig}</div>
                <div className="lc-slip-hint">{c.hinweis}</div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Kartentexte für Anmeldecodes */
const classLabel = (className: string) => (/^klasse\b/i.test(className.trim()) ? className : `Klasse ${className}`);

function loginCards(created: ShownCodes, className: string, base: string): CardText[] {
  const zeile = classLabel(className);
  // kindgerecht, „Gib ihn niemandem.“ als eigene Zeile (\n, Typst und Browser-Druck setzen sie um)
  const gueltig = (c: ShownCode) => (c.alleFaecher
    ? `Dein Anmeldecode für alle Fächer bis ${longDate(c.expiresAt)}.\nGib ihn niemandem.`
    : c.reusable
      ? `Dein Anmeldecode bis ${longDate(c.expiresAt)}.\nGib ihn niemandem.`
      : `Gilt nur einmal, bis ${validText(c.expiresAt)}.`);
  const hinweis = LOGIN_HINT.karten10;
  // Code für alle Fächer: QR-Code auf die Startseite (/anmelden#code=…), nicht auf das Fach
  return created.codes.map((c) => ({
    key: `${c.studentId}:${c.alleFaecher ? "a" : "f"}`, name: c.name, zeile, hinweis, code: c.code, gueltig: gueltig(c),
    url: loginCodeUrl(c.alleFaecher ? kontoAnmeldeUrl(base) : base, c.code),
  }));
}

/** QR-Code der Karte (SVG mit weißer Ruhezone, ca. 3 cm im Druck); auch für Einladungskarten (AdminInvitations.tsx) */
export function QrCard({ url }: { url: string }) {
  const { size, path } = useMemo(() => qrShape(url), [url]);
  return (
    <svg className="lc-slip-qr" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges">
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}
