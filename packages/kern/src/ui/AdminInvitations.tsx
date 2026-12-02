// Verwaltung, Reiter „Einladungen“ (nur Admins, nur mit EINLADUNGEN=true): persönliche Einladungscodes für Lehrkräfte oder
// Kinder erzeugen (Bezeichnung, Ablaufdatum, bei Kindern Klasse und freiwillig Namen), einmal im Klartext zeigen und als
// Karten mit QR-Code drucken (gleiche Karten wie die Anmeldecodes, LoginCodes.tsx; der QR-Code öffnet die Anmeldeseite mit
// eingetragenem Einladungscode, #einladung=…). Liste mit Status, Zurückziehen. Server: kern/server/invitations.ts.
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Printer, Ticket } from "lucide-react";
import { apiRequest, errorMessage } from "@app/src/api";
import { ErrorBox, Loading } from "./common";
import { Select } from "./Select";
import { CARDS_PER_PAGE, QrCard, printCards } from "./LoginCodes";
import { appBaseUrl, invitationUrl } from "./qr-svg";
import type { InvitationCreated, InvitationEntry, InvitationList, InvitationRole, InvitationStatus } from "../shared/invitation-types";
import "./login-codes.css";
import "./invitations.css";

const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const longDate = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
const shortDate = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "numeric", year: "2-digit" });

const ROLE_LABEL: Record<InvitationRole, string> = { teacher: "Lehrkraft", student: "Kind" };
const STATUS_LABEL: Record<InvitationStatus, string> = { offen: "offen", eingeloest: "eingelöst", abgelaufen: "abgelaufen", zurueckgezogen: "zurückgezogen" };

function statusText(entry: InvitationEntry): string {
  const who = entry.redeemed ? `eingelöst von ${entry.userName ?? "einem gelöschten Konto"}` : null;
  if (entry.status === "eingeloest") return `${who}, gilt bis ${shortDate(entry.expiresAt)}`;
  if (entry.status === "offen") return `offen bis ${shortDate(entry.expiresAt)}`;
  return who ? `${STATUS_LABEL[entry.status]}, ${who}` : STATUS_LABEL[entry.status];
}

export function AdminInvitations() {
  const [data, setData] = useState<InvitationList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<InvitationCreated | null>(null);

  const load = () => {
    apiRequest<InvitationList>("GET", "/api/invitations").then((list) => { setData(list); setError(null); }).catch((err) => setError(errorMessage(err)));
  };
  useEffect(load, []);

  if (!data) return error ? <ErrorBox message={error} onRetry={load} /> : <Loading />;
  return (
    <>
      {created
        ? <CreatedCodes created={created} onDone={() => setCreated(null)} />
        : <CreateForm data={data} onCreated={(result) => { setCreated(result); load(); }} />}
      <InvitationTable entries={data.invitations} onChanged={load} />
    </>
  );
}

function CreateForm({ data, onCreated }: { data: InvitationList; onCreated: (created: InvitationCreated) => void }) {
  const today = useMemo(() => new Date(), []);
  const [role, setRole] = useState<InvitationRole>("teacher");
  const [label, setLabel] = useState("");
  const [until, setUntil] = useState(() => isoDay(addDays(today, 30)));
  const [classId, setClassId] = useState<string | null>(null);
  const [names, setNames] = useState("");
  const [count, setCount] = useState("1");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const minDay = isoDay(addDays(today, 1));
  const maxDay = isoDay(addDays(today, data.maxDays));
  const nameList = role === "student" ? names.split("\n").map((name) => name.trim()).filter(Boolean) : [];
  const amount = nameList.length || Number(count);
  const ready = label.trim() !== "" && until >= minDay && until <= maxDay && (role === "teacher" || !!classId) && Number.isInteger(amount) && amount >= 1;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError(null);
    try {
      const body = { role, label, until, ...(role === "student" ? { classId, ...(nameList.length ? { names: nameList } : { count: amount }) } : { count: amount }) };
      onCreated(await apiRequest<InvitationCreated>("POST", "/api/invitations", body));
      setNames("");
      setCount("1");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section" aria-labelledby="inv-new">
      <h2 id="inv-new" className="section-title">Neue Einladungen</h2>
      <p className="muted">
        Jeder Code gehört genau einer Person. Beim ersten Anmelden entsteht damit ein eigenes Konto, danach meldet der Code
        immer wieder in dasselbe Konto an, bis er abläuft oder du ihn zurückziehst. Admin-Rechte gibt es über einen Code nie.
      </p>
      <form className="form inv-form" onSubmit={(event) => void submit(event)}>
        <fieldset className="lc-validity">
          <legend>Einladung für</legend>
          {(["teacher", "student"] as InvitationRole[]).map((value) => (
            <label key={value} className="lc-row lc-radio">
              <input type="radio" name="inv-role" value={value} checked={role === value} onChange={() => setRole(value)} />
              <span>{value === "teacher" ? "Lehrkräfte (bekommen eine eigene Beispielklasse, wenn die App das kann)" : "Kinder einer Klasse"}</span>
            </label>
          ))}
        </fieldset>
        <label className="field">
          <span>Bezeichnung</span>
          <input value={label} onChange={(event) => setLabel(event.target.value)} maxLength={120} placeholder="z. B. Fachgruppe Mathe" />
        </label>
        <label className="field">
          <span>Gültig bis</span>
          <input type="date" className="lc-date inv-date" min={minDay} max={maxDay} value={until} onChange={(event) => setUntil(event.target.value)} />
        </label>
        {role === "student" && (
          <>
            <div className="field">
              <span id="inv-class-label">Klasse</span>
              {data.classes.length
                ? <Select aria-labelledby="inv-class-label" value={classId} onChange={setClassId} placeholder="Klasse wählen" options={data.classes.map((c) => ({ value: c.id, label: c.name }))} />
                : <p className="muted">Es gibt noch keine Klasse. Lege zuerst eine an.</p>}
            </div>
            <label className="field">
              <span>Namen (freiwillig, einer je Zeile)</span>
              <textarea rows={4} value={names} onChange={(event) => setNames(event.target.value)} placeholder={"Leer lassen: Das Kind gibt seinen Namen beim ersten Anmelden selbst ein."} />
            </label>
          </>
        )}
        {nameList.length === 0 && (
          <label className="field inv-count">
            <span>Anzahl Codes</span>
            <input type="number" inputMode="numeric" min={1} max={60} value={count} onChange={(event) => setCount(event.target.value)} />
          </label>
        )}
        {error && <ErrorBox message={error} />}
        <button type="submit" className="button primary" disabled={busy || !ready}>
          <Ticket size={18} aria-hidden="true" /> {busy ? "Einen Moment …" : amount > 1 ? `${amount} Codes erzeugen` : "Code erzeugen"}
        </button>
      </form>
    </section>
  );
}

function CreatedCodes({ created, onDone }: { created: InvitationCreated; onDone: () => void }) {
  return (
    <section className="section" aria-labelledby="inv-created">
      <h2 id="inv-created" className="section-title">{created.codes.length === 1 ? "Neuer Einladungscode" : `${created.codes.length} neue Einladungscodes`}</h2>
      <p className="lc-note">
        {created.role === "teacher" ? "Für Lehrkräfte" : `Für Kinder der Klasse ${created.className ?? ""}`}, „{created.label}“.
        Jeder Code gilt bis <strong>{longDate(created.expiresAt)}</strong>. Gib jeder Person nur ihren eigenen.
      </p>
      <p className="lc-once" role="note">
        <strong>Nur jetzt zu sehen:</strong> Drucke die Karten jetzt aus oder schreib die Codes ab.
        Nach „Fertig“ können sie nicht mehr angezeigt oder gedruckt werden.
        Auf jeder Karte ist ein QR-Code. Damit öffnet sich die Anmeldeseite mit dem Code schon eingetragen.
      </p>
      <table className="lc-table">
        <thead><tr><th scope="col">{created.role === "student" ? "Name" : "Nr."}</th><th scope="col">Code</th></tr></thead>
        <tbody>
          {created.codes.map((c, index) => (
            <tr key={c.id}><td>{c.name ?? (created.role === "student" ? "ohne Namen" : index + 1)}</td><td className="lc-code">{c.code}</td></tr>
          ))}
        </tbody>
      </table>
      <div className="inv-actions">
        <button type="button" className="button secondary" onClick={printCards}><Printer size={18} aria-hidden="true" /> Karten drucken</button>
        <button type="button" className="button primary" onClick={onDone}>Fertig</button>
      </div>
      {createPortal(<PrintSheet created={created} />, document.body)}
    </section>
  );
}

function InvitationTable({ entries, onChanged }: { entries: InvitationEntry[]; onChanged: () => void }) {
  const [confirm, setConfirm] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function revoke(id: string) {
    setBusy(true);
    setError(null);
    try {
      await apiRequest<{ revoked: number }>("POST", "/api/invitations/revoke", { ids: [id] });
      setConfirm(null);
      onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section" aria-labelledby="inv-list">
      <h2 id="inv-list" className="section-title">Einladungen</h2>
      {entries.length === 0 ? <p className="muted">Noch keine Einladungen.</p> : (
        <ul className="list inv-list">
          {entries.map((entry) => {
            const active = entry.status === "offen" || entry.status === "eingeloest";
            return (
              <li key={entry.id} className={"row compact inv-row" + (active ? "" : " inv-inactive")}>
                <span className="row-main">
                  <span className="row-title">
                    {entry.label}
                    <span className={"inv-status inv-status-" + entry.status}>{STATUS_LABEL[entry.status]}</span>
                  </span>
                  <span className="row-meta">
                    {ROLE_LABEL[entry.role]}
                    {entry.role === "student" && `, Klasse ${entry.className ?? "gelöscht"}`}
                    {entry.presetName && !entry.redeemed && `, für ${entry.presetName}`}
                    {`, ${statusText(entry)}`}
                  </span>
                </span>
                {active && (confirm === entry.id ? (
                  <span className="lc-confirm" role="group" aria-label="Einladung zurückziehen">
                    <span className="small-print">{entry.redeemed ? "Zurückziehen meldet das Konto sofort ab." : "Code ungültig machen?"}</span>
                    <button type="button" className="button danger small" disabled={busy} onClick={() => void revoke(entry.id)}>Ja, zurückziehen</button>
                    <button type="button" className="button ghost small" disabled={busy} onClick={() => setConfirm(null)}>Nein</button>
                  </span>
                ) : (
                  <button type="button" className="link-button small" disabled={busy} onClick={() => setConfirm(entry.id)}>zurückziehen</button>
                ))}
              </li>
            );
          })}
        </ul>
      )}
      {error && <ErrorBox message={error} />}
    </section>
  );
}

/** Druckansicht: A4-Seiten mit je 2×5 Karten (Gestaltung aus login-codes.css, am Bildschirm unsichtbar) */
function PrintSheet({ created }: { created: InvitationCreated }) {
  const [publicUrl, setPublicUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    apiRequest<{ publicUrl?: string }>("GET", "/api/config").then((config) => { if (alive) setPublicUrl(config.publicUrl ?? null); }, () => undefined);
    return () => { alive = false; };
  }, []);
  const base = appBaseUrl(window.location, publicUrl);
  const pages: InvitationCreated["codes"][] = [];
  for (let i = 0; i < created.codes.length; i += CARDS_PER_PAGE) pages.push(created.codes.slice(i, i + CARDS_PER_PAGE));
  const sub = created.role === "teacher" ? "Einladung für Lehrkräfte" : `Klasse ${created.className ?? ""}`;
  const valid = `Gilt bis ${longDate(created.expiresAt)}. Nur für dich, gut aufbewahren und niemandem zeigen.`;
  return (
    <div className="lc-print-sheet" aria-hidden="true">
      {pages.map((page, index) => (
        <div key={index} className="lc-page">
          {page.map((c) => (
            <div key={c.id} className="lc-slip">
              <div className="lc-slip-text">
                <div className="lc-slip-name">{c.name ?? created.label}</div>
                <div className="lc-slip-class">{sub}</div>
                <div className="lc-slip-hint">
                  QR-Code scannen und auf „Anmelden“ tippen. Oder auf der Anmeldeseite „Mit Einladungscode anmelden“ wählen und den Code eingeben.
                </div>
              </div>
              <QrCard url={invitationUrl(base, c.code)} />
              <div className="lc-slip-foot">
                <div className="lc-slip-code">{c.code}</div>
                <div className="lc-slip-valid">{valid}</div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
