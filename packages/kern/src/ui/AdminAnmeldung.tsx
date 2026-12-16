// Verwaltung → „Anmeldung“ (nur Admins): Anmeldeanbieter einrichten (IServ, Moodle, Microsoft Entra, Google, Keycloak,
// allgemein OpenID Connect). Anbieter aus der .env stehen schreibgeschützt oben und lassen sich in die Datenbank übernehmen.
// Je Anbieter: Redirect-URI zum Kopieren, „Verbindung prüfen“ (Discovery + Schlüssel), „Testanmeldung“ (legt niemanden an,
// zeigt Claims, Gruppen, Rollen und eine Vorschau; Gruppen per Klick als Lehrkraft-, Klassen- oder Admin-Gruppe markieren).
// Server: kern/server/sso-admin-routes.ts, Beschreibung: packages/kern/docs/ANMELDUNG.md
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, Copy, FlaskConical, KeyRound, Pencil, Plug, Plus, Trash2, X } from "lucide-react";
import { apiRequest, errorMessage } from "@app/src/api";
import { ConfirmDialog, ErrorBox, Loading } from "./common";
import { Segment, Toggle } from "./controls";
import {
  EMPTY_MAPPING, SSO_TEMPLATES, entraIssuer, type SsoAdminState, type SsoAuditEntry, type SsoCheckResult, type SsoMapping,
  type SsoProviderInput, type SsoProviderView, type SsoTemplate, type SsoTestResult,
} from "../shared/sso-types";
import "./anmeldung.css";
import { mitBasis } from "../basis";
import { AdminCodeIps } from "./AdminCodeIps";
import { useUngespeichert } from "./ungespeichert";

const BASE = "/api/admin/sso";
const templateName = (id: SsoTemplate) => SSO_TEMPLATES.find((t) => t.id === id)?.name ?? "OpenID Connect";
const lines = (items: string[]) => items.join("\n");
const parseLines = (text: string) => text.split(/[\n,]+/).map((item) => item.trim()).filter(Boolean);
const norm = (text: string) => text.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[\s._-]+/g, "");
const has = (list: string[], value: string) => list.some((item) => norm(item) === norm(value));
const toggled = (list: string[], value: string) => (has(list, value) ? list.filter((item) => norm(item) !== norm(value)) : [...list, value]);
const when = (iso: string) => new Date(iso).toLocaleString("de-DE", { day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });

const ACTIONS: Record<string, string> = {
  "provider.create": "angelegt", "provider.update": "geändert", "provider.delete": "gelöscht", "provider.adopt-env": "aus .env übernommen",
  "provider.check": "Verbindung geprüft", "provider.test": "Testanmeldung", "provider.test-failed": "Testanmeldung gescheitert",
};

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="sso-copy">
      <span className="muted small-print">{label}</span>
      <code>{value}</code>
      <button type="button" className="button secondary small" onClick={() => void navigator.clipboard?.writeText(value).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}>
        {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />} {copied ? "Kopiert" : "Kopieren"}
      </button>
    </div>
  );
}

function CheckView({ result }: { result: SsoCheckResult }) {
  return (
    <ul className="sso-check" aria-label="Ergebnis der Prüfung">
      {result.steps.map((step) => (
        <li key={step.label} className={step.ok ? "ok" : "bad"}>
          {step.ok ? <Check size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />}
          <strong>{step.label}</strong> <span className="small-print">{step.detail}</span>
        </li>
      ))}
    </ul>
  );
}

type FormState = Omit<SsoProviderInput, "clientSecret"> & { clientSecret: string; tenant: string; ownPattern: boolean };

function formFrom(view: SsoProviderView | null, template: SsoTemplate): FormState {
  if (view) {
    const { id: _i, secretSet: _s, secretBroken: _b, legacy: _l, loginUrl: _u, redirectUri: _r, updatedAt: _a, ...rest } = view;
    return { ...rest, clientSecret: "", tenant: "", ownPattern: view.mapping.classPattern !== null };
  }
  const info = SSO_TEMPLATES.find((t) => t.id === template)!;
  return { ...info.defaults, mapping: { ...info.defaults.mapping }, issuer: info.issuer, clientId: "", clientSecret: "", enabled: false, sort: 0, tenant: "", ownPattern: false };
}

function ProviderForm({ view, template, state, onSaved, onCancel }: {
  view: SsoProviderView | null;
  template: SsoTemplate;
  state: SsoAdminState;
  onSaved: (view: SsoProviderView) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<FormState>(() => formFrom(view, template));
  useUngespeichert(JSON.stringify(form) !== JSON.stringify(formFrom(view, template)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const info = SSO_TEMPLATES.find((t) => t.id === form.template)!;
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((old) => ({ ...old, [key]: value }));
  const setMapping = <K extends keyof SsoMapping>(key: K, value: SsoMapping[K]) => setForm((old) => ({ ...old, mapping: { ...old.mapping, [key]: value } }));

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(null);
    const { tenant, ownPattern, clientSecret, ...rest } = form;
    const body: SsoProviderInput = {
      ...rest,
      issuer: info.tenant && tenant.trim() ? entraIssuer(tenant) : rest.issuer,
      mapping: { ...rest.mapping, classPattern: ownPattern ? rest.mapping.classPattern ?? "" : null },
      ...(clientSecret ? { clientSecret } : {}),
    };
    try {
      onSaved(view ? await apiRequest<SsoProviderView>("PUT", `${BASE}/providers/${encodeURIComponent(view.id)}`, body) : await apiRequest<SsoProviderView>("POST", `${BASE}/providers`, body));
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }

  const listField = (key: "teacherRoles" | "teacherGroups" | "teacherEmailDomains" | "teacherEmails" | "classAllowlist" | "adminGroups", label: string, hint: string) => (
    <label className="field">
      <span>{label}</span>
      <textarea className="plain" rows={2} value={lines(form.mapping[key])} onChange={(event) => setMapping(key, event.target.value.split("\n"))} onBlur={(event) => setMapping(key, parseLines(event.target.value))} />
      <small className="muted">{hint}</small>
    </label>
  );

  return (
    <form className="form sso-form" onSubmit={(event) => void save(event)}>
      <h3 className="sso-form-title">{view ? `${view.label} bearbeiten` : `Neuer Anbieter: ${info.name}`}</h3>
      <p className="muted small-print">{info.hint}</p>
      <label className="field"><span>Beschriftung des Knopfs</span><input value={form.label} maxLength={80} onChange={(event) => set("label", event.target.value)} required /></label>
      {info.tenant && !view && (
        <label className="field"><span>Tenant-ID oder Domain</span><input value={form.tenant} onChange={(event) => set("tenant", event.target.value)} placeholder="z. B. meine-schule.onmicrosoft.com" /><small className="muted">Daraus wird der Issuer {form.tenant.trim() ? entraIssuer(form.tenant) : "https://login.microsoftonline.com/…/v2.0"}.</small></label>
      )}
      {!(info.tenant && !view && form.tenant.trim()) && (
        <label className="field"><span>Issuer</span><input value={form.issuer} onChange={(event) => set("issuer", event.target.value)} placeholder={info.issuerPlaceholder} inputMode="url" required /></label>
      )}
      <label className="field"><span>Client-ID</span><input value={form.clientId} onChange={(event) => set("clientId", event.target.value)} autoComplete="off" required /></label>
      <label className="field">
        <span>Client-Geheimnis</span>
        <input type="password" value={form.clientSecret} onChange={(event) => set("clientSecret", event.target.value)} autoComplete="new-password" placeholder={view?.secretSet ? "hinterlegt (leer lassen = unverändert)" : ""} />
        {view?.secretBroken && <small className="sso-problem">Das gespeicherte Geheimnis lässt sich nicht mehr lesen (Server-Geheimnis geändert). Bitte neu eintragen.</small>}
      </label>
      <details className="sso-more">
        <summary>Technische Einstellungen</summary>
        <label className="field"><span>Scopes</span><input value={form.scopes} onChange={(event) => set("scopes", event.target.value)} /></label>
        <label className="field"><span>Gruppen-Claim</span><input value={form.groupsClaim} onChange={(event) => set("groupsClaim", event.target.value)} placeholder="groups" /><small className="muted">Punkte trennen Ebenen, z. B. resource_access.app.roles</small></label>
        <label className="field"><span>Rollen-Claim</span><input value={form.rolesClaim} onChange={(event) => set("rolesClaim", event.target.value)} placeholder="roles" /></label>
        <Toggle checked={form.pkce} onChange={(value) => set("pkce", value)} label="PKCE verwenden" hint="Nur ausschalten, wenn die Anmeldung sonst scheitert." />
      </details>

      <fieldset className="field sso-mapping">
        <legend>Wer ist Lehrkraft?</legend>
        {listField("teacherRoles", "Rollen", "Eine je Zeile. Groß- und Kleinschreibung, Umlaute und Leerzeichen zählen nicht.")}
        {listField("teacherGroups", "Gruppen", "Name, Accountname oder ID der Gruppe (Microsoft liefert IDs).")}
        {listField("teacherEmailDomains", "E-Mail-Domains", "z. B. lehrer.meine-schule.de (ohne @). Hilft bei Google ohne Gruppen.")}
        {listField("teacherEmails", "Einzelne E-Mail-Adressen", "Eine je Zeile.")}
      </fieldset>
      <fieldset className="field sso-mapping">
        <legend>Klassen</legend>
        <Segment
          aria-label="Woher kommen die Klassen?"
          value={form.mapping.classSource}
          options={[{ value: "groups", label: "aus Gruppen des Anbieters" }, { value: "manual", label: "von Hand in der App" }]}
          onChange={(value) => setMapping("classSource", value)}
          wide
        />
        {form.mapping.classSource === "groups" && (
          <>
            <Toggle checked={!form.ownPattern} onChange={(value) => set("ownPattern", !value)} label="Standardmuster für Klassengruppen" hint={<code>{state.defaultClassPattern}</code>} />
            {form.ownPattern && (
              <label className="field"><span>Eigenes Muster (regulärer Ausdruck, leer = keins)</span><input value={form.mapping.classPattern ?? ""} onChange={(event) => setMapping("classPattern", event.target.value)} /></label>
            )}
            {listField("classAllowlist", "Diese Gruppen sind immer Klassen", "Eine je Zeile.")}
          </>
        )}
      </fieldset>
      <fieldset className="field sso-mapping">
        <legend>Admins</legend>
        {listField("adminGroups", "Admin-Gruppen", "Mitglieder dieser Gruppen dürfen die Verwaltung nutzen.")}
      </fieldset>
      <Toggle checked={form.enabled} onChange={(value) => set("enabled", value)} label="Eingeschaltet" hint="Erst einschalten, wenn die Testanmeldung klappt. Dann erscheint der Knopf auf der Anmeldeseite." />
      {error && <ErrorBox message={error} />}
      <div className="sso-actions">
        <button type="submit" className="button primary" disabled={busy}>{busy ? "Wird gespeichert …" : "Speichern"}</button>
        <button type="button" className="button ghost" disabled={busy} onClick={onCancel}>Abbrechen</button>
      </div>
    </form>
  );
}

function TestResultView({ result, provider, onMark, onClose }: {
  result: SsoTestResult;
  /** null = .env-Anbieter (nur ansehen) */
  provider: SsoProviderView | null;
  onMark: (mapping: SsoMapping) => void;
  onClose: () => void;
}) {
  const mapping = provider?.mapping ?? EMPTY_MAPPING;
  const mark = (key: "teacherGroups" | "classAllowlist" | "adminGroups" | "teacherRoles", value: string) => onMark({ ...mapping, [key]: toggled(mapping[key], value) });
  const markButton = (key: "teacherGroups" | "classAllowlist" | "adminGroups", value: string, on: boolean, label: string) => (
    <button type="button" className={"sso-mark" + (on ? " on" : "")} aria-pressed={on} disabled={!provider || (key === "classAllowlist" && mapping.classSource !== "groups")} onClick={() => mark(key, value)}>{label}</button>
  );
  return (
    <section className="section sso-test" aria-label="Ergebnis der Testanmeldung">
      <div className="sso-test-head">
        <h2 className="section-title"><FlaskConical size={18} aria-hidden="true" /> Testanmeldung: {result.providerLabel}</h2>
        <button type="button" className="button ghost small" onClick={onClose}><X size={16} aria-hidden="true" /> Schließen</button>
      </div>
      <p className="muted small-print">{when(result.at)}. Es wurde niemand angelegt. Die Angaben werden nicht gespeichert und verschwinden nach zehn Minuten.</p>
      {result.error ? <p className="sso-problem" role="alert">{result.error}</p> : (
        <>
          <p className="sso-preview">
            <strong>{result.preview.name}</strong> würde {result.preview.role === "teacher" ? "Lehrkraft" : "Schüler:in"}
            {result.preview.classes.length ? `, Klassen: ${result.preview.classes.join(", ")}` : ", ohne Klassen"}
            {result.preview.admin ? ", Admin" : ""}.
          </p>
          {result.preview.warnings.map((warning) => <p key={warning} className="notice notice-info">{warning}</p>)}
          {!provider && <p className="muted small-print">Anbieter aus der .env: Zuordnung nur in der .env änderbar (oder erst in die Datenbank übernehmen).</p>}
          {result.groups && result.groups.length > 0 && (
            <>
              <h3 className="sso-sub">Gruppen</h3>
              <ul className="sso-groups">
                {result.groups.map((group) => (
                  <li key={group.key}>
                    <span className="sso-group-name">{group.name}{group.act && group.act !== group.name ? <span className="muted small-print"> {group.act}</span> : null}</span>
                    <span className="sso-group-marks">
                      {markButton("teacherGroups", group.value, group.teacher, "Lehrkraft")}
                      {markButton("classAllowlist", group.value, group.klass, "Klasse")}
                      {markButton("adminGroups", group.value, group.admin, "Admin")}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {result.roles && result.roles.length > 0 && (
            <>
              <h3 className="sso-sub">Rollen</h3>
              <ul className="sso-groups">
                {result.roles.map((role) => (
                  <li key={role}>
                    <span className="sso-group-name">{role}</span>
                    <span className="sso-group-marks">
                      <button type="button" className={"sso-mark" + (has(mapping.teacherRoles, role) ? " on" : "")} aria-pressed={has(mapping.teacherRoles, role)} disabled={!provider} onClick={() => mark("teacherRoles", role)}>Lehrkraft</button>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <details className="sso-more">
            <summary>Alle erhaltenen Angaben (Claims)</summary>
            <pre className="sso-claims">{JSON.stringify(result.claims, null, 2)}</pre>
          </details>
        </>
      )}
    </section>
  );
}

export function AdminAnmeldung() {
  const [state, setState] = useState<SsoAdminState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ view: SsoProviderView | null; template: SsoTemplate } | null>(null);
  const [picking, setPicking] = useState(false);
  const [checks, setChecks] = useState<Record<string, SsoCheckResult | "busy">>({});
  const [test, setTest] = useState<SsoTestResult | null>(null);
  const [deleting, setDeleting] = useState<SsoProviderView | null>(null);
  const [audit, setAudit] = useState<SsoAuditEntry[] | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [next, result] = await Promise.all([apiRequest<SsoAdminState>("GET", BASE), apiRequest<SsoTestResult | null>("GET", `${BASE}/test-result`)]);
      setState(next);
      setTest(result);
    } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function act(run: () => Promise<unknown>, message?: string) {
    setError(null); setDone(null);
    try { await run(); if (message) setDone(message); await load(); } catch (err) { setError(errorMessage(err)); }
  }
  async function check(key: string, issuer: string, kind: "iserv" | "oidc", providerId?: string) {
    setChecks((old) => ({ ...old, [key]: "busy" }));
    try {
      const result = await apiRequest<SsoCheckResult>("POST", `${BASE}/check`, { issuer, kind, providerId });
      setChecks((old) => ({ ...old, [key]: result }));
    } catch (err) { setChecks((old) => { const { [key]: _gone, ...rest } = old; return rest; }); setError(errorMessage(err)); }
  }
  const startTest = (href: string) => { window.location.href = mitBasis(href); };

  if (!state) return error ? <ErrorBox message={error} onRetry={() => void load()} /> : <Loading />;
  const testProvider = test ? state.providers.find((p) => p.id === test.providerId) ?? null : null;
  const checkButton = (key: string, issuer: string, kind: "iserv" | "oidc", providerId?: string) => (
    <button type="button" className="button secondary small" disabled={checks[key] === "busy"} onClick={() => void check(key, issuer, kind, providerId)}>
      <Plug size={16} aria-hidden="true" /> {checks[key] === "busy" ? "Wird geprüft …" : "Verbindung prüfen"}
    </button>
  );

  return (
    <div className="sso-page">
      <p className="muted small-print">
        Hier richtest du ein, womit sich Lehrkräfte und Kinder anmelden. Mehrere Anbieter sind möglich, jeder bekommt einen eigenen Knopf auf der Anmeldeseite.
        {state.httpsOnly ? " Auf dem Schulserver gehen nur Adressen mit https://." : ""}
      </p>
      {error && <ErrorBox message={error} />}
      {done && <p className="notice notice-ok" role="status"><Check size={18} aria-hidden="true" /> {done}</p>}

      {test && (
        <TestResultView
          result={test}
          provider={testProvider}
          onMark={(mapping) => testProvider && void act(() => apiRequest("PUT", `${BASE}/providers/${encodeURIComponent(testProvider.id)}`, { mapping }))}
          onClose={() => void act(() => apiRequest("DELETE", `${BASE}/test-result`))}
        />
      )}

      {state.env && (
        <section className="section sso-card" aria-label="Anmeldung aus der .env">
          <div className="sso-card-head">
            <span className="sso-card-title"><KeyRound size={18} aria-hidden="true" /> {state.env.label}<span className="badge draft">aus .env</span><span className="badge ok">aktiv</span></span>
          </div>
          <p className="muted small-print">Schreibgeschützt: eingerichtet über die .env des Servers ({state.env.issuer}, Client-ID {state.env.clientId}). Diese Werte haben Vorrang.</p>
          <CopyField label="Redirect-URI" value={state.env.redirectUri} />
          <div className="sso-actions">
            {checkButton("env", state.env.issuer, "iserv")}
            <button type="button" className="button secondary small" onClick={() => startTest("/auth/iserv/test")}><FlaskConical size={16} aria-hidden="true" /> Testanmeldung</button>
            {!state.env.adopted && (
              <button type="button" className="button secondary small" onClick={() => void act(() => apiRequest("POST", `${BASE}/adopt-env`), "Übernommen. Solange die Werte in der .env stehen, gelten weiter diese. Danach die .env-Einträge entfernen und den Server neu starten: die Anmeldung läuft mit gleicher Redirect-URI weiter.")}>
                In Datenbank übernehmen
              </button>
            )}
          </div>
          {checks.env && checks.env !== "busy" && <CheckView result={checks.env} />}
        </section>
      )}

      {state.providers.map((provider) => {
        const shadowed = provider.legacy && !!state.env;
        return (
          <section key={provider.id} className="section sso-card" aria-label={provider.label}>
            <div className="sso-card-head">
              <span className="sso-card-title">
                <KeyRound size={18} aria-hidden="true" /> {provider.label}
                <span className="badge draft">{templateName(provider.template)}</span>
                {shadowed ? <span className="badge draft">wartet (.env hat Vorrang)</span> : provider.enabled ? <span className="badge ok">eingeschaltet</span> : <span className="badge draft">aus</span>}
              </span>
              <span className="sso-actions">
                <button type="button" className="button ghost small" onClick={() => { setEditing({ view: provider, template: provider.template }); setPicking(false); }}><Pencil size={16} aria-hidden="true" /> Bearbeiten</button>
                <button type="button" className="button ghost small" onClick={() => setDeleting(provider)}><Trash2 size={16} aria-hidden="true" /> Löschen</button>
              </span>
            </div>
            <p className="muted small-print">{provider.issuer} · Client-ID {provider.clientId} · Geheimnis {provider.secretSet ? (provider.secretBroken ? "nicht lesbar, bitte neu eintragen" : "hinterlegt") : "fehlt"}</p>
            <CopyField label="Redirect-URI (beim Anbieter eintragen)" value={provider.redirectUri} />
            <div className="sso-actions">
              {checkButton(provider.id, provider.issuer, provider.kind, provider.id)}
              {!shadowed && <button type="button" className="button secondary small" onClick={() => startTest(provider.loginUrl.replace(/\/login$/, "/test"))}><FlaskConical size={16} aria-hidden="true" /> Testanmeldung</button>}
              {!shadowed && (
                <Toggle
                  checked={provider.enabled}
                  label="Eingeschaltet"
                  onChange={(enabled) => void act(() => apiRequest("PUT", `${BASE}/providers/${encodeURIComponent(provider.id)}`, { enabled }))}
                />
              )}
            </div>
            {checks[provider.id] && checks[provider.id] !== "busy" && <CheckView result={checks[provider.id] as SsoCheckResult} />}
            {editing?.view?.id === provider.id && (
              <ProviderForm view={provider} template={provider.template} state={state} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); void load(); }} />
            )}
          </section>
        );
      })}

      {editing && !editing.view && (
        <section className="section sso-card" aria-label="Neuer Anbieter">
          <ProviderForm view={null} template={editing.template} state={state} onCancel={() => setEditing(null)} onSaved={(view) => { setEditing(null); setDone(`„${view.label}“ angelegt. Jetzt die Redirect-URI beim Anbieter eintragen und die Testanmeldung machen.`); void load(); }} />
        </section>
      )}

      {!editing && (picking ? (
        <section className="section" aria-label="Vorlage wählen">
          <h2 className="section-title">Vorlage wählen</h2>
          <ul className="sso-templates">
            {SSO_TEMPLATES.map((template) => (
              <li key={template.id}>
                <button type="button" className="sso-template" onClick={() => { setEditing({ view: null, template: template.id }); setPicking(false); }}>
                  <strong>{template.name}</strong>
                  <span className="muted small-print">{template.hint}</span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="button ghost" onClick={() => setPicking(false)}>Abbrechen</button>
        </section>
      ) : (
        <p><button type="button" className="button primary" onClick={() => setPicking(true)}><Plus size={18} aria-hidden="true" /> Anbieter hinzufügen</button></p>
      ))}

      <AdminCodeIps />

      <details className="sso-more" onToggle={(event) => { if ((event.target as HTMLDetailsElement).open && !audit) void apiRequest<SsoAuditEntry[]>("GET", `${BASE}/audit`).then(setAudit).catch(() => setAudit([])); }}>
        <summary>Protokoll der Änderungen</summary>
        {!audit ? <Loading /> : audit.length === 0 ? <p className="muted">Noch keine Einträge.</p> : (
          <ul className="sso-audit">
            {audit.map((entry, index) => (
              <li key={index}>
                <span className="small-print muted">{when(entry.at)}</span> {entry.actor ?? "unbekannt"}: {state.providers.find((p) => p.id === entry.providerId)?.label ?? (entry.providerId ? "gelöschter Anbieter" : "")} {ACTIONS[entry.action] ?? entry.action}
                {entry.fields.length > 0 && entry.action === "provider.update" ? <span className="muted small-print"> ({entry.fields.join(", ")})</span> : null}
              </li>
            ))}
          </ul>
        )}
      </details>

      {deleting && (
        <ConfirmDialog
          title={`„${deleting.label}“ löschen?`}
          text="Der Knopf verschwindet von der Anmeldeseite. Konten und Klassen bleiben, die Verbindung zum Anbieter geht verloren."
          confirmLabel="Löschen"
          danger
          onCancel={() => setDeleting(null)}
          onConfirm={() => { const target = deleting; setDeleting(null); void act(() => apiRequest("DELETE", `${BASE}/providers/${encodeURIComponent(target.id)}`), `„${target.label}“ gelöscht.`); }}
        />
      )}
    </div>
  );
}
