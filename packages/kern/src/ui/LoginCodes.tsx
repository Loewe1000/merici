// Anmeldecodes (Klasse → Einstellungen → Schüler:innen): Kinder auswählen, Gültigkeit wählen (Tagescode einmal bis heute
// Abend oder Dauercode bis zu einem Datum), Codes als Liste abschreiben oder als Karten mit QR-Code drucken (A4, 2×5,
// der QR-Code öffnet die Anmeldeseite mit ausgefülltem Code, siehe loginCodeFragment.ts); offene Codes
// zurückziehen. Bei Verlust einfach neu erzeugen, der alte Code gilt dann nicht mehr. Server: kern/server/login-codes.ts.
// Die Codes sind nur direkt nach dem Erzeugen zu sehen (gespeichert wird nur ein Hash).
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { KeyRound, Printer, X } from "lucide-react";
import { apiRequest, errorMessage, userHeaders } from "@app/src/api";
import type { LoginCodeClass, LoginCodeCreated, LoginCodeOpen } from "../shared/login-code-types";
import { appBaseUrl, loginCodeUrl, qrShape } from "./qr-svg";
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
type Validity = "today" | "week" | "month" | "schoolyear" | "date";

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

function openText(o: LoginCodeOpen): string {
  if (!o.reusable) return `Tagescode bis ${timeText(o.expiresAt)} Uhr`;
  const used = o.lastUsedAt ? `, zuletzt benutzt ${dayText(o.lastUsedAt)}` : ", noch nicht benutzt";
  return `Dauercode bis ${shortDate(o.expiresAt)}${used}`;
}

export function LoginCodesDialog({ classId, className, onClose }: { classId: string; className: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<LoginCodeClass | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [created, setCreated] = useState<LoginCodeCreated | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validity, setValidity] = useState<Validity>("today");
  const [customDay, setCustomDay] = useState("");
  const [confirmAll, setConfirmAll] = useState(false);
  const today = useMemo(() => new Date(), []);
  const minDay = isoDay(addDays(today, 1));
  const maxDay = isoDay(addDays(today, MAX_DAYS));
  const until = validity === "date" ? customDay : presetDay(validity, today);
  const untilOk = validity === "today" || (!!until && until >= minDay && until <= maxDay);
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
      setCreated(await apiRequest<LoginCodeCreated>("POST", base, { studentIds: [...picked], ...(validity === "today" ? {} : { until }) }));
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

  const appBase = useAppBase();
  const cards = useMemo(() => (created ? loginCards(created, className, appBase) : []), [created, className, appBase]);

  const students = data?.students ?? [];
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
          <div className="dialog-body">
            <p className="muted small-print">
              Für Kinder ohne IServ-Zugang. Mit dem Code melden sie sich im eigenen Konto an, ohne IServ.
              Die Anmeldung gilt danach 12 Stunden.
            </p>
            <fieldset className="lc-validity">
              <legend>Der Code gilt</legend>
              {([
                ["today", "einmal, bis heute Abend"],
                ["week", `immer wieder, 1 Woche (bis ${dayLabel(presetDay("week", today)!)})`],
                ["month", `immer wieder, 1 Monat (bis ${dayLabel(presetDay("month", today)!)})`],
                ["schoolyear", `immer wieder, bis Schuljahresende (${dayLabel(presetDay("schoolyear", today)!)})`],
                ["date", "immer wieder, bis zu einem Datum"],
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
            </fieldset>
            {validity !== "today" && (
              <p className="muted small-print">
                Code verloren? Kind auswählen und einen neuen erzeugen. Der alte Code gilt dann nicht mehr.
              </p>
            )}
            {!data && !error && <p className="muted">Wird geladen …</p>}
            {data && students.length === 0 && <p className="muted">In dieser Klasse sind noch keine Schüler:innen.</p>}
            {students.length > 0 && (
              <>
                <div className="lc-tools">
                  <label className="lc-row lc-all">
                    <input type="checkbox" checked={allPicked} onChange={(e) => setPicked(e.target.checked ? new Set(students.map((s) => s.id)) : new Set())} />
                    <span>Alle auswählen</span>
                  </label>
                  {data!.open.length > 0 && !confirmAll && (
                    <button type="button" className="link-button small" disabled={busy} onClick={() => setConfirmAll(true)}>
                      Alle offenen Codes zurückziehen ({data!.open.length})
                    </button>
                  )}
                  {confirmAll && (
                    <span className="lc-confirm" role="group" aria-label="Alle offenen Codes zurückziehen">
                      <span className="small-print">Alle {data!.open.length} Codes ungültig machen?</span>
                      <button type="button" className="button danger small" disabled={busy} onClick={() => void revoke()}>Ja, zurückziehen</button>
                      <button type="button" className="button ghost small" disabled={busy} onClick={() => setConfirmAll(false)}>Nein</button>
                    </span>
                  )}
                </div>
                <ul className="lc-list" aria-label="Schüler:innen">
                  {students.map((s) => {
                    const open = openBy.get(s.id) ?? [];
                    return (
                      <li key={s.id} className="lc-item">
                        <label className="lc-row">
                          <input type="checkbox" checked={picked.has(s.id)} onChange={(e) => toggle(s.id, e.target.checked)} />
                          <span className="lc-name">{s.name}</span>
                        </label>
                        {open.map((o) => (
                          <span key={o.id} className="lc-open">
                            <span className="muted small-print">{openText(o)}</span>
                            <button type="button" className="link-button small" disabled={busy} onClick={() => void revoke([o.id])}>zurückziehen</button>
                          </span>
                        ))}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
            {error && <p className="report-problem" role="alert">{error}</p>}
          </div>
        ) : (
          <div className="dialog-body">
            {created.reusable ? (
              <p className="lc-note">
                Jeder Code gilt <strong>immer wieder</strong> bis <strong>{longDate(created.expiresAt)}</strong>.
                Gib jedem Kind nur seinen eigenen. Geht ein Code verloren, erzeuge einen neuen. Der alte gilt dann nicht mehr.
              </p>
            ) : (
              <p className="lc-note">
                Jeder Code gilt <strong>einmal</strong> und bis <strong>{validText(created.expiresAt)}</strong>.
                Gib jedem Kind nur seinen eigenen.
              </p>
            )}
            <p className="lc-once" role="note">
              <strong>Nur jetzt zu sehen:</strong> Drucke die Karten jetzt aus oder schreib die Codes ab.
              Nach „Fertig“ können sie nicht mehr angezeigt oder gedruckt werden.
              Auf jeder Karte ist ein QR-Code. Damit öffnet sich die Anmeldeseite mit dem Code schon eingetragen.
            </p>
            <table className="lc-table">
              <thead><tr><th scope="col">Name</th><th scope="col">Code</th></tr></thead>
              <tbody>
                {created.codes.map((c) => (
                  <tr key={c.studentId}><td>{c.name}</td><td className="lc-code">{c.code}</td></tr>
                ))}
              </tbody>
            </table>
            {error && <p className="report-problem" role="alert">{error}</p>}
          </div>
        )}

        <footer className="dialog-actions">
          {!created ? (
            <>
              <button type="button" className="button ghost" disabled={busy} onClick={close}>Abbrechen</button>
              <button type="button" className="button primary" disabled={busy || picked.size === 0 || !untilOk} onClick={() => void create()}>
                <KeyRound size={18} aria-hidden="true" /> {picked.size > 1 ? `${picked.size} Codes erzeugen` : "Code erzeugen"}
              </button>
            </>
          ) : (
            <>
              <PrintCardsButton cards={cards} />
              <button type="button" className="button primary" onClick={onClose}>Fertig</button>
            </>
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

/** Notlösung ohne Typst auf dem Server: nur die Karten (.lc-print-sheet) über den Browser drucken */
function printSheet() {
  document.body.classList.add("lc-printing");
  const done = () => { document.body.classList.remove("lc-printing"); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  window.print();
}

/**
 * Karten als PDF holen und in einem neuen Tab öffnen (dort drucken oder speichern). Der Tab wird schon beim Klick geöffnet,
 * sonst blockiert Safari ihn nach dem Warten als Popup; Drucken über einen unsichtbaren Rahmen ergibt in Safari leere Seiten.
 * Ist kein Tab da, wird die Datei heruntergeladen. Fehlt Typst auf dem Server, druckt der Browser die Karten selbst.
 */
async function printCards(cards: CardText[], win: Window | null) {
  const response = await fetch("/api/login-codes/cards.pdf", {
    method: "POST", credentials: "same-origin",
    headers: { Accept: "application/pdf", "Content-Type": "application/json", ...userHeaders() },
    body: JSON.stringify({ cards: cards.map(({ key: _key, ...card }) => card) }),
  });
  if (!response.ok) {
    let message = "";
    try { message = ((await response.json()) as { error?: string }).error ?? ""; } catch { /* kein JSON */ }
    win?.close();
    if (response.status === 503 && /Typst/.test(message)) return printSheet();
    throw new Error(message || `Die Karten konnten nicht erzeugt werden (Fehler ${response.status}).`);
  }
  const blobUrl = URL.createObjectURL(new Blob([await response.arrayBuffer()], { type: "application/pdf" }));
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 10 * 60_000);
  if (win && !win.closed) {
    win.location.href = blobUrl;
    return;
  }
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = "karten.pdf";
  document.body.append(link);
  link.click();
  link.remove();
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

/** Druckansicht für den Browser-Druck: A4-Seiten mit je 2×5 Karten zum Ausschneiden */
function CardSheet({ cards }: { cards: CardText[] }) {
  const pages: CardText[][] = [];
  for (let i = 0; i < cards.length; i += CARDS_PER_PAGE) pages.push(cards.slice(i, i + CARDS_PER_PAGE));
  return (
    <div className="lc-print-sheet" aria-hidden="true">
      {pages.map((page, index) => (
        <div key={index} className="lc-page">
          {page.map((c) => (
            <div key={c.key} className="lc-slip">
              <div className="lc-slip-text">
                <div className="lc-slip-name">{c.name}</div>
                <div className="lc-slip-class">{c.zeile}</div>
                <div className="lc-slip-hint">{c.hinweis}</div>
              </div>
              <QrCard url={c.url} />
              <div className="lc-slip-foot">
                <div className="lc-slip-code">{c.code}</div>
                <div className="lc-slip-valid">{c.gueltig}</div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Kartentexte für Anmeldecodes */
function loginCards(created: LoginCodeCreated, className: string, base: string): CardText[] {
  const zeile = /^klasse\b/i.test(className.trim()) ? className : `Klasse ${className}`;
  const gueltig = created.reusable
    ? `Gilt immer wieder bis ${longDate(created.expiresAt)}. Gut aufbewahren und niemandem zeigen.`
    : `Gilt einmal, bis ${validText(created.expiresAt)}.`;
  const hinweis = "QR-Code mit dem iPad scannen und auf „Anmelden“ tippen. Oder auf der Anmeldeseite „Mit Anmeldecode anmelden“ wählen und den Code eingeben.";
  return created.codes.map((c) => ({ key: c.studentId, name: c.name, zeile, hinweis, code: c.code, gueltig, url: loginCodeUrl(base, c.code) }));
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
