// Dialog „Benachrichtigungen“ (Kontomenü, Lehrkräfte und Kinder): je Art ein Schalter für E-Mail und, wenn der Server Mitteilungen
// Mitteilungen eingeschaltet hat (Verwaltung), einer für Mitteilungen auf den angemeldeten Geräten (Web-Push, kern/src/push.ts); sofort gespeichert.
// Lehrkräfte haben Klasse gegen Klasse vorab an (Admins zusätzlich die Übersicht der Rückmeldungen); Kinder haben alles aus, bis sie selbst etwas einschalten.
// Ohne gespeicherte Adresse geht nichts raus: dann steht hier ein Hinweis (Adresse kommt mit der nächsten IServ-Anmeldung).
// Mit gemeinsamem Konto (settings.konto, Paket 16): Mitteilungen gelten für alle Fächer zusammen („Mein Konto“); hier steht je Art nur die
// Zeile für dieses Fach („wie alle“, „an“, „aus“) mit dem Hinweis, wo die Einstellung für alle Fächer liegt.
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { apiRequest, errorMessage } from "@app/src/api";
import type { MailKind, MailSettings, MailSettingChange, PushFachWahl } from "../shared/mail-types";
import { fachName } from "../shared/konto-types";
import { appAboFaecher, disablePush, enablePush, pushState, syncPush, testPush, type PushState } from "../push";
import { Segment, Toggle } from "./controls";

/** Mitteilungen auf diesem Gerät: Zustand und Knöpfe */
function DevicePush({ settings, onSettings }: { settings: MailSettings & { push: NonNullable<MailSettings["push"]> }; onSettings: (s: MailSettings) => void }) {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  // Fach schon über die Merici-App als Ganzes gewählt (Abo des Service Workers an der Wurzel): ein Abo hier käme doppelt
  const [ueberApp, setUeberApp] = useState(false);
  const kontoFach = settings.konto?.fach ?? null;
  useEffect(() => {
    if (!kontoFach) return;
    let alive = true;
    void appAboFaecher().then((faecher) => { if (alive) setUeberApp(!!faecher?.includes(kontoFach)); });
    return () => { alive = false; };
  }, [kontoFach]);
  useEffect(() => {
    let alive = true;
    void pushState().then(async (found) => {
      if (!alive) return;
      setState(found);
      if (found === "on") { const synced = await syncPush(); if (alive && synced) onSettings(synced); }
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const run = async (action: () => Promise<void>) => { setBusy(true); setNote(null); try { await action(); } finally { setBusy(false); } };
  const enable = () => run(async () => {
    const result = await enablePush(settings.push.publicKey);
    if ("error" in result) { setNote({ text: result.error, error: true }); setState(await pushState()); return; }
    onSettings(result.settings);
    setState("on");
    setNote({ text: result.settings.kinds.some((k) => k.push) ? "Mitteilungen sind auf diesem Gerät eingeschaltet." : "Eingeschaltet. Wähle unten, wofür du Mitteilungen bekommen möchtest." });
  });
  const disable = () => run(async () => { const next = await disablePush(); if (next) onSettings(next); setState(await pushState()); });
  const probe = () => run(async () => { const error = await testPush(); setNote(error ? { text: error, error: true } : { text: "Test-Mitteilung gesendet. Sie sollte gleich erscheinen." }); });

  return (
    <section className="mail-push" style={{ display: "grid", gap: 8, padding: "12px 14px", border: "1px solid var(--line)", borderRadius: 12 }}>
      <strong>Mitteilungen auf diesem Gerät</strong>
      {state === null && <p className="muted small-print" style={{ margin: 0 }}>Wird geprüft …</p>}
      {state === "on" && <p className="muted small-print" style={{ margin: 0 }}>Eingeschaltet. Mitteilungen kommen auch, wenn die App geschlossen ist (nicht zwischen 21 und 7 Uhr).</p>}
      {state === "off" && <p className="muted small-print" style={{ margin: 0 }}>Mitteilungen erscheinen wie bei anderen Apps, auch wenn die App geschlossen ist.</p>}
      {state === "denied" && <p className="muted small-print" style={{ margin: 0 }}>Mitteilungen sind für diese Seite blockiert. Erlaube sie in den Einstellungen des Browsers (auf dem iPad: Einstellungen, Mitteilungen, dann die App).</p>}
      {state === "ios-home" && <p className="muted small-print" style={{ margin: 0 }}>Auf dem iPad gehen Mitteilungen nur mit der App auf dem Home-Bildschirm. Tippe in Safari auf Teilen und dann auf „Zum Home-Bildschirm“. Öffne die App danach über das neue Symbol und schalte die Mitteilungen hier ein.</p>}
      {state === "unsupported" && <p className="muted small-print" style={{ margin: 0 }}>Dieser Browser kann keine Mitteilungen anzeigen.</p>}
      {ueberApp && kontoFach && (state === "on" || state === "off") && (
        <p className="muted small-print" style={{ margin: 0 }}>
          {state === "on"
            ? `Mitteilungen aus ${fachName(kontoFach)} kommen auf diesem Gerät auch über die Merici-App. So kommt alles doppelt. Schalte sie hier oder in der Merici-App für ${fachName(kontoFach)} aus.`
            : `Mitteilungen aus ${fachName(kontoFach)} kommen auf diesem Gerät schon über die Merici-App. Schaltest du sie hier auch ein, kommt alles doppelt.`}
        </p>
      )}
      {(state === "on" || state === "off") && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {state === "off" && <button type="button" className="button primary" disabled={busy} onClick={() => void enable()}>Mitteilungen erlauben</button>}
          {state === "on" && <button type="button" className="button secondary" disabled={busy} onClick={() => void probe()}>Test-Mitteilung senden</button>}
          {state === "on" && <button type="button" className="link-button" disabled={busy} onClick={() => void disable()}>Auf diesem Gerät ausschalten</button>}
        </div>
      )}
      {note && <p className={note.error ? "report-problem" : "muted small-print"} role={note.error ? "alert" : "status"} style={{ margin: 0 }}>{note.text}</p>}
    </section>
  );
}

const FACH_WAHLEN: { value: PushFachWahl; label: string }[] = [
  { value: "wie-alle", label: "wie alle" },
  { value: "an", label: "an" },
  { value: "aus", label: "aus" },
];

/** Mitteilung mit gemeinsamem Konto: Abweichung dieses Fachs (wie alle, an, aus), daneben der wirksame Stand */
function FachZeile({ kind, push, konto, disabled, onChange }: { kind: MailKind; push: boolean; konto: NonNullable<MailSettings["konto"]>; disabled: boolean; onChange: (wahl: PushFachWahl) => void }) {
  const id = `mail-push-fach-${kind}`;
  const wahl = konto.kinds[kind] ?? "wie-alle";
  const alle = konto.alle[kind];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
      <span id={id}>Mitteilung in {fachName(konto.fach)}</span>
      <Segment size="sm" aria-labelledby={id} value={wahl} disabled={disabled} options={FACH_WAHLEN} onChange={onChange} />
      {wahl === "wie-alle" && <span className="muted small-print">{alle === undefined ? (push ? "(an)" : "(aus)") : `(alle Fächer: ${alle ? "an" : "aus"})`}</span>}
    </div>
  );
}

/** Frei wählbare Uhrzeit: gespeichert beim Verlassen des Felds (oder Enter), nicht bei jedem Drehen am Rad */
function ClockInput({ id, value, min, max, disabled, onCommit }: { id: string; value: string; min?: string; max?: string; disabled: boolean; onCommit: (time: string) => void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const commit = () => { if (/^\d{2}:\d{2}$/.test(draft) && draft !== value) onCommit(draft); else if (!draft) setDraft(value); };
  return (
    <input
      id={id}
      type="time"
      className="input"
      style={{ width: "auto", minHeight: 36 }}
      value={draft}
      min={min}
      max={max}
      step={300}
      disabled={disabled}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => { if (event.key === "Enter") commit(); }}
    />
  );
}

export function MailSettingsDialog({ student, onClose }: { student: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [settings, setSettings] = useState<MailSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<MailKind | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);

  useEffect(() => {
    let alive = true;
    apiRequest<MailSettings>("GET", "/api/mail").then((s) => { if (alive) setSettings(s); }, (err) => { if (alive) setError(errorMessage(err)); });
    return () => { alive = false; };
  }, []);

  async function change(body: MailSettingChange) {
    const { kind } = body;
    setBusy(kind);
    setError(null);
    try {
      setSettings(await apiRequest<MailSettings>("PUT", "/api/mail", body));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  const anyOn = !!settings?.kinds.some((k) => k.enabled);
  const noDevice = !!settings?.push && settings.push.devices === 0;
  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="mail-settings-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="dialog-inner">
        <header className="dialog-head">
          <h2 id="mail-settings-title">Benachrichtigungen</h2>
          <button type="button" className="icon-button" aria-label="Schließen" onClick={onClose}><X size={24} /></button>
        </header>
        <div className="dialog-body mail-settings">
          {!settings && !error && <p className="muted">Wird geladen …</p>}
          {settings && (
            <>
              <p className="muted small-print">
                {settings.address
                  ? <>Mails gehen an <strong>{settings.address}</strong> (deine IServ-Adresse).</>
                  : student
                    ? anyOn
                      ? "Deine IServ-Adresse fehlt noch. Melde dich einmal ab und wieder an, dann kommen die Mails."
                      : "Wenn du etwas einschaltest, bekommst du Mails an deine IServ-Adresse. Danach einmal ab- und wieder anmelden."
                    : "Für dich ist keine E-Mail-Adresse gespeichert. Melde dich einmal ab und über IServ wieder an. Kommt dann immer noch keine Adresse, gibt IServ sie nicht weiter (Admin fragen)."}
              </p>
              {!settings.live && <p className="muted small-print">Der Versand ist auf diesem Server noch nicht eingerichtet. Deine Einstellungen gelten, sobald es losgeht.</p>}
              {settings.push && <DevicePush settings={settings as MailSettings & { push: NonNullable<MailSettings["push"]> }} onSettings={setSettings} />}
              <div className="mail-settings-list" style={{ display: "grid", gap: 12, marginTop: 12 }}>
                {settings.kinds.map((k) => (
                  <div key={k.kind} className="mail-settings-kind">
                    {settings.push ? (
                      <>
                        <div><strong>{k.label}</strong>{k.text && <p className="muted small-print" style={{ margin: "2px 0 0" }}>{k.text}</p>}</div>
                        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 6 }}>
                          <Toggle checked={k.enabled} disabled={busy === k.kind} label="E-Mail" onChange={(on) => void change({ kind: k.kind, enabled: on })} />
                          {settings.konto
                            ? <FachZeile kind={k.kind} push={k.push} konto={settings.konto} disabled={busy === k.kind} onChange={(pushFach) => void change({ kind: k.kind, pushFach })} />
                            : <Toggle checked={k.push} disabled={busy === k.kind || (!k.push && settings.push.devices === 0)} label="Mitteilung" onChange={(on) => void change({ kind: k.kind, push: on })} />}
                        </div>
                        {k.push && k.pushText && <p className="muted small-print" style={{ margin: "4px 0 0" }}>{k.pushText}</p>}
                      </>
                    ) : (
                      <Toggle checked={k.enabled} disabled={busy === k.kind} label={k.label} hint={k.text} onChange={(on) => void change({ kind: k.kind, enabled: on })} />
                    )}
                    {(k.enabled || (k.push && !k.pushText)) && k.rhythms && (
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", margin: settings.push ? "6px 0 0" : "6px 0 0 52px" }}>
                        <span className="muted small-print" id={`mail-rhythm-${k.kind}`}>Wann</span>
                        <Segment
                          size="sm"
                          aria-labelledby={`mail-rhythm-${k.kind}`}
                          value={k.rhythm}
                          disabled={busy === k.kind}
                          options={k.rhythms}
                          onChange={(rhythm) => void change({ kind: k.kind, rhythm })}
                        />
                      </div>
                    )}
                    {(k.enabled || k.push) && k.time && (
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", margin: settings.push ? "6px 0 0" : "6px 0 0 52px" }}>
                        <label className="muted small-print" htmlFor={`mail-time-${k.kind}`}>Erinnern um</label>
                        <ClockInput id={`mail-time-${k.kind}`} value={k.time} min={k.timeMin} max={k.timeMax} disabled={busy === k.kind} onCommit={(time) => void change({ kind: k.kind, time })} />
                        <span className="muted small-print">Uhr</span>
                      </div>
                    )}
                    {(k.enabled || (k.push && !k.pushText)) && k.hours && (
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", margin: settings.push ? "6px 0 0" : "6px 0 0 52px" }}>
                        <span className="muted small-print" id={`mail-hour-${k.kind}`}>{k.kind === "hausaufgaben" ? "Am Tag vorher um" : k.kind === "uebung" ? "Erinnern um" : "Um"}</span>
                        <Segment
                          size="sm"
                          aria-labelledby={`mail-hour-${k.kind}`}
                          value={k.hour}
                          disabled={busy === k.kind}
                          options={k.hours.map((h) => ({ value: h.hour, label: h.label }))}
                          onChange={(hour) => void change({ kind: k.kind, hour })}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
              {settings.konto && settings.push && <p className="muted small-print" style={{ marginTop: 12 }}>Mitteilungen gelten nur für {fachName(settings.konto.fach)}, für alle Fächer stellst du sie in <a href="#/konto">Mein Konto</a> ein.</p>}
              {noDevice && !settings.konto && <p className="muted small-print" style={{ marginTop: 12 }}>Mitteilungen lassen sich einschalten, sobald du sie oben auf einem Gerät erlaubt hast.</p>}
              <p className="muted small-print" style={{ marginTop: 12 }}>Jede Mail hat unten einen Link zum Abbestellen.</p>
            </>
          )}
          {error && <p className="report-problem" role="alert">{error}</p>}
        </div>
        <footer className="dialog-actions">
          <button type="button" className="button primary" onClick={onClose}>Fertig</button>
        </footer>
      </div>
    </dialog>
  );
}
