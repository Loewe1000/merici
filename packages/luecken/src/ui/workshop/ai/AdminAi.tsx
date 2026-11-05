// Verwaltung → Reiter „KI“ (nur Admin): Anbieter und Schlüssel für Chat und Bilder, Standard-Monatslimits und Verbrauch je Person.
// Schlüssel werden nie angezeigt (nur „gesetzt …abcd“) und liegen verschlüsselt in der Datenbank.
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, KeyRound, Save, Trash2 } from "lucide-react";
import type { AiSettings, AiSettingsUpdate, AiUserUsage } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { ConfirmDialog, ErrorBox, Loading } from "@schule/kern/src/ui/common";
import "./ai.css";

type Provider = AiSettings["chat"]["provider"];
const PROVIDERS: { id: Provider; label: string; baseUrl: string; model: string }[] = [
  { id: "deepseek", label: "DeepSeek", baseUrl: "https://api.deepseek.com", model: "deepseek-chat" },
  { id: "openai", label: "OpenAI", baseUrl: "https://api.openai.com/v1", model: "gpt-4.1-mini" },
  { id: "custom", label: "Anderer Anbieter", baseUrl: "", model: "" },
];
const SIZES = ["1024x1024", "1536x1024", "1024x1536", "auto"];
const QUALITIES: { id: AiSettings["image"]["quality"]; label: string }[] = [{ id: "low", label: "Niedrig" }, { id: "medium", label: "Mittel" }, { id: "high", label: "Hoch" }];

const fmt = (n: number) => n.toLocaleString("de-DE");
const thisMonth = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" }).slice(0, 7);
const shiftMonth = (month: string, by: number) => {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 15));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};
const monthLabel = (month: string) => new Date(`${month}-15T12:00:00Z`).toLocaleString("de-DE", { month: "long", year: "numeric", timeZone: "UTC" });
/** Eingabe → Limit: leer = unbegrenzt/Standard (null), sonst ganze Zahl */
const toLimit = (text: string): number | null | "bad" => {
  const t = text.trim().replace(/\./g, "");
  if (!t) return null;
  return /^\d+$/.test(t) ? Number(t) : "bad";
};

export function AdminAi() {
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try { setSettings(await api.aiSettings()); } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  return (
    <div className="ai-admin">
      <div className="notice notice-info ai-privacy-note"><p><strong>Datenschutz:</strong> An die Anbieter gehen nur Aufgabenvorlagen, Prüfberichte, Bildbeschreibungen und die Nachrichten der Lehrkräfte, keine Namen, Klassen oder Ergebnisse von Schüler:innen. Die Anbieter sitzen außerhalb der EU. Schlüssel liegen verschlüsselt in der Datenbank und werden nie wieder angezeigt.</p></div>
      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!settings && !error && <Loading />}
      {settings && <>
        <ChatSection settings={settings} onSaved={setSettings} />
        <ImageSection settings={settings} onSaved={setSettings} />
        <LimitsSection settings={settings} onSaved={setSettings} />
        <UsageSection settings={settings} />
      </>}
    </div>
  );
}

/** Schlüsselzeile: „gesetzt …abcd“ mit Ersetzen/Löschen, sonst Eingabefeld */
function KeyField({ id, keySet, keyHint, value, onChange, onClear, label }: { id: string; keySet: boolean; keyHint: string | null; value: string; onChange: (v: string) => void; onClear: () => void; label: string }) {
  const [replacing, setReplacing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (!keySet) setReplacing(false); }, [keySet]);
  return (
    <div className="field ai-key">
      <span id={id}>{label}</span>
      {keySet && !replacing ? (
        <div className="ai-key-set">
          <span className="ai-key-badge"><KeyRound size={16} aria-hidden="true" /> gesetzt …{keyHint ?? "????"}</span>
          <button type="button" className="button secondary small" onClick={() => setReplacing(true)}>Ersetzen</button>
          <button type="button" className="button secondary small danger-text" onClick={() => setConfirm(true)}><Trash2 size={16} aria-hidden="true" /> Löschen</button>
        </div>
      ) : (
        <div className="ai-key-set">
          <input type="password" autoComplete="off" spellCheck={false} aria-labelledby={id} value={value} onChange={(event) => onChange(event.target.value)} placeholder="Schlüssel einfügen (sk-…)" />
          {replacing && <button type="button" className="button secondary small" onClick={() => { setReplacing(false); onChange(""); }}>Abbrechen</button>}
        </div>
      )}
      {confirm && <ConfirmDialog title="Schlüssel löschen?" text="Danach funktioniert die KI nicht mehr, bis ein neuer Schlüssel eingetragen ist." confirmLabel="Löschen" danger onConfirm={() => { setConfirm(false); onClear(); }} onCancel={() => setConfirm(false)} />}
    </div>
  );
}

function useSaver(onSaved: (s: AiSettings) => void) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  async function save(update: AiSettingsUpdate, okText = "Gespeichert.") {
    setBusy(true);
    setMessage(null);
    try { onSaved(await api.saveAiSettings(update)); setMessage({ ok: true, text: okText }); return true; }
    catch (err) { setMessage({ ok: false, text: errorMessage(err) }); return false; }
    finally { setBusy(false); }
  }
  return { busy, message, save };
}

const Result = ({ message }: { message: { ok: boolean; text: string } | null }) =>
  message ? <p className={message.ok ? "ai-saved" : "field-error"} role={message.ok ? "status" : "alert"}>{message.text}</p> : null;

function ChatSection({ settings, onSaved }: { settings: AiSettings; onSaved: (s: AiSettings) => void }) {
  const [provider, setProvider] = useState<Provider>(settings.chat.provider);
  const [baseUrl, setBaseUrl] = useState(settings.chat.baseUrl);
  const [model, setModel] = useState(settings.chat.model);
  const [maxTokens, setMaxTokens] = useState(String(settings.chat.maxTokens));
  const [key, setKey] = useState("");
  const { busy, message, save } = useSaver(onSaved);

  function pick(next: Provider) {
    setProvider(next);
    const preset = PROVIDERS.find((p) => p.id === next);
    if (preset && next !== "custom") { setBaseUrl(preset.baseUrl); setModel(preset.model); }
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const tokens = Number(maxTokens.replace(/\D/g, ""));
    if (await save({ chat: { provider, baseUrl, model, ...(tokens ? { maxTokens: tokens } : {}), ...(key.trim() ? { key: key.trim() } : {}) } })) setKey("");
  }
  return (
    <section className="section ai-section" aria-labelledby="ai-chat-h">
      <h2 id="ai-chat-h" className="section-title">Chat (Textmodell)</h2>
      <form className="form" onSubmit={submit}>
        <div className="field">
          <span id="ai-prov">Anbieter</span>
          <div className="seg" role="group" aria-labelledby="ai-prov">
            {PROVIDERS.map((p) => <button key={p.id} type="button" className={provider === p.id ? "on" : ""} aria-pressed={provider === p.id} onClick={() => pick(p.id)}>{p.label}</button>)}
          </div>
        </div>
        <details className="ai-advanced">
          <summary>Erweitert</summary>
          <p className="muted small-print">Jeder Anbieter mit OpenAI-kompatibler Schnittstelle (/chat/completions) geht.</p>
        <label className="field"><span>Basis-URL</span><input value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} inputMode="url" placeholder="https://api.deepseek.com" /></label>
        <label className="field"><span>Modell</span><input value={model} onChange={(event) => setModel(event.target.value)} placeholder="deepseek-chat" /></label>
        <label className="field"><span>Höchstlänge einer Antwort (Tokens)</span><input value={maxTokens} onChange={(event) => setMaxTokens(event.target.value)} inputMode="numeric" placeholder="8192" />
          <span className="muted small-print">DeepSeek „deepseek-chat“ erlaubt höchstens 8192, „deepseek-reasoner“ und OpenAI-Modelle deutlich mehr. Zu große Werte lehnt der Anbieter ab. Wird eine Antwort trotzdem abgeschnitten, bittet die App die KI automatisch, in kleineren Schritten weiterzumachen.</span></label>
        </details>
        <KeyField id="ai-chat-key" label="API-Schlüssel" keySet={settings.chat.keySet} keyHint={settings.chat.keyHint} value={key} onChange={setKey} onClear={() => void save({ chat: { key: "" } }, "Schlüssel gelöscht.")} />
        <div className="ai-save-row"><button type="submit" className="button primary" disabled={busy}><Save size={20} aria-hidden="true" /> Speichern</button><Result message={message} /></div>
      </form>
    </section>
  );
}

function ImageSection({ settings, onSaved }: { settings: AiSettings; onSaved: (s: AiSettings) => void }) {
  const [baseUrl, setBaseUrl] = useState(settings.image.baseUrl);
  const [model, setModel] = useState(settings.image.model);
  const [size, setSize] = useState(settings.image.size);
  const [quality, setQuality] = useState(settings.image.quality);
  const [key, setKey] = useState("");
  const { busy, message, save } = useSaver(onSaved);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (await save({ image: { baseUrl, model, size, quality, ...(key.trim() ? { key: key.trim() } : {}) } })) setKey("");
  }
  return (
    <section className="section ai-section" aria-labelledby="ai-img-h">
      <h2 id="ai-img-h" className="section-title">Bilder</h2>
      <form className="form" onSubmit={submit}>
        <label className="field"><span>Basis-URL</span><input value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} inputMode="url" placeholder="https://api.openai.com/v1" /></label>
        <label className="field"><span>Modell</span><input value={model} onChange={(event) => setModel(event.target.value)} placeholder="gpt-image-1" /><span className="muted small-print">z. B. gpt-image-1 oder das günstigere gpt-image-1-mini.</span></label>
        <div className="field">
          <span id="ai-size">Standardgröße</span>
          <div className="seg" role="group" aria-labelledby="ai-size">
            {SIZES.map((s) => <button key={s} type="button" className={size === s ? "on" : ""} aria-pressed={size === s} onClick={() => setSize(s)}>{s === "auto" ? "Automatisch" : s.replace("x", " × ")}</button>)}
          </div>
        </div>
        <div className="field">
          <span id="ai-qual">Qualität</span>
          <div className="seg" role="group" aria-labelledby="ai-qual">
            {QUALITIES.map((q) => <button key={q.id} type="button" className={quality === q.id ? "on" : ""} aria-pressed={quality === q.id} onClick={() => setQuality(q.id)}>{q.label}</button>)}
          </div>
          <span className="muted small-print">Höhere Qualität kostet mehr je Bild.</span>
        </div>
        <KeyField id="ai-img-key" label="API-Schlüssel (OpenAI)" keySet={settings.image.keySet} keyHint={settings.image.keyHint} value={key} onChange={setKey} onClear={() => void save({ image: { key: "" } }, "Schlüssel gelöscht.")} />
        {!settings.image.keySet && settings.chat.provider === "openai" && settings.chat.keySet && <p className="muted small-print">Ohne eigenen Schlüssel nutzen die Bilder den Chat-Schlüssel (beide bei OpenAI).</p>}
        <div className="ai-save-row"><button type="submit" className="button primary" disabled={busy}><Save size={20} aria-hidden="true" /> Speichern</button><Result message={message} /></div>
      </form>
    </section>
  );
}

function LimitsSection({ settings, onSaved }: { settings: AiSettings; onSaved: (s: AiSettings) => void }) {
  const show = (n: number | null) => (n === null ? "" : String(n));
  const [chat, setChat] = useState(show(settings.limits.chatTokensPerMonth));
  const [images, setImages] = useState(show(settings.limits.imagesPerMonth));
  const { busy, message, save } = useSaver(onSaved);
  const [bad, setBad] = useState<string | null>(null);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const c = toLimit(chat), i = toLimit(images);
    if (c === "bad" || i === "bad") return setBad("Bitte ganze Zahlen eintragen (leer = unbegrenzt).");
    setBad(null);
    await save({ limits: { chatTokensPerMonth: c, imagesPerMonth: i } });
  }
  return (
    <section className="section ai-section" aria-labelledby="ai-lim-h">
      <h2 id="ai-lim-h" className="section-title">Standard-Monatslimits je Person</h2>
      <form className="form ai-limits" onSubmit={submit}>
        <label className="field"><span>Chat (Tokens pro Monat)</span><input inputMode="numeric" value={chat} onChange={(event) => setChat(event.target.value)} placeholder="unbegrenzt" /></label>
        <label className="field"><span>Bilder pro Monat</span><input inputMode="numeric" value={images} onChange={(event) => setImages(event.target.value)} placeholder="unbegrenzt" /></label>
        <p className="muted small-print ai-limit-hint">Leer = unbegrenzt, 0 = gesperrt. Das Standard-Kontingent von 1 Million Tokens reicht für etwa 30–100 Bitten an die KI im Monat.</p>
        {bad && <p className="field-error" role="alert">{bad}</p>}
        <div className="ai-save-row"><button type="submit" className="button primary" disabled={busy}><Save size={20} aria-hidden="true" /> Speichern</button><Result message={message} /></div>
      </form>
    </section>
  );
}

function UsageSection({ settings }: { settings: AiSettings }) {
  const [month, setMonth] = useState(thisMonth());
  const [rows, setRows] = useState<AiUserUsage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setRows(null);
    api.aiUsage(month).then((r) => { if (alive) { setRows(r); setError(null); } }).catch((err) => { if (alive) setError(errorMessage(err)); });
    return () => { alive = false; };
  }, [month]);
  const replace = (row: AiUserUsage) => setRows((list) => (list ?? []).map((r) => (r.userId === row.userId ? row : r)));
  const current = thisMonth();
  return (
    <section className="section ai-section" aria-labelledby="ai-use-h">
      <h2 id="ai-use-h" className="section-title">Verbrauch im Monat</h2>
      <div className="ai-month">
        <button type="button" className="icon-button" aria-label="Vorheriger Monat" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={22} /></button>
        <strong>{monthLabel(month)}</strong>
        <button type="button" className="icon-button" aria-label="Nächster Monat" disabled={month >= current} onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={22} /></button>
      </div>
      {error && <ErrorBox message={error} />}
      {!rows && !error && <Loading />}
      {rows && rows.length === 0 && <p className="muted">Noch niemand mit Autor- oder Moderationsrecht und kein Verbrauch in diesem Monat.</p>}
      {rows && rows.length > 0 && (
        <table className="ai-table">
          <thead><tr><th scope="col">Lehrkraft</th><th scope="col">Chat-Tokens</th><th scope="col">Bilder</th><th scope="col">Eigenes Limit (Chat · Bilder)</th></tr></thead>
          <tbody>{rows.map((row) => <UsageRow key={row.userId} row={row} defaults={settings.limits} onChanged={replace} />)}</tbody>
        </table>
      )}
    </section>
  );
}

function UsageRow({ row, defaults, onChanged }: { row: AiUserUsage; defaults: AiSettings["limits"]; onChanged: (r: AiUserUsage) => void }) {
  const show = (n: number | null) => (n === null ? "" : String(n));
  const [chat, setChat] = useState(show(row.chatTokenLimit));
  const [images, setImages] = useState(show(row.imageLimit));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const dirty = chat !== show(row.chatTokenLimit) || images !== show(row.imageLimit);
  const over = (used: number, own: number | null, std: number | null) => { const l = own ?? std; return l !== null && used >= l; };

  async function save() {
    const c = toLimit(chat), i = toLimit(images);
    if (c === "bad" || i === "bad") return setNote("Nur ganze Zahlen.");
    setBusy(true);
    setNote(null);
    try {
      const updated = await api.setAiUserLimits(row.userId, { chatTokenLimit: c, imageLimit: i });
      onChanged(updated ?? { ...row, chatTokenLimit: c, imageLimit: i });
      setNote("Gespeichert.");
    } catch (err) { setNote(errorMessage(err)); } finally { setBusy(false); }
  }
  return (
    <tr>
      <th scope="row">{row.name}</th>
      <td data-label="Chat-Tokens" className={over(row.chatTokens, row.chatTokenLimit, defaults.chatTokensPerMonth) ? "ai-over" : ""}>{fmt(row.chatTokens)}</td>
      <td data-label="Bilder" className={over(row.images, row.imageLimit, defaults.imagesPerMonth) ? "ai-over" : ""}>{row.images}</td>
      <td data-label="Eigenes Limit">
        <div className="ai-limit-cell">
          <input aria-label={`Chat-Limit für ${row.name}`} inputMode="numeric" value={chat} onChange={(event) => setChat(event.target.value)} placeholder={defaults.chatTokensPerMonth === null ? "Standard: unbegrenzt" : `Standard: ${fmt(defaults.chatTokensPerMonth)}`} />
          <input aria-label={`Bild-Limit für ${row.name}`} inputMode="numeric" value={images} onChange={(event) => setImages(event.target.value)} placeholder={defaults.imagesPerMonth === null ? "Standard: unbegrenzt" : `Standard: ${defaults.imagesPerMonth}`} />
          <button type="button" className="button secondary small" disabled={busy || !dirty} onClick={() => void save()}>Speichern</button>
          {note && <span className="muted small-print" role="status">{note}</span>}
        </div>
      </td>
    </tr>
  );
}
