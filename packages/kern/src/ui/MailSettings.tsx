// Dialog „E-Mail-Benachrichtigungen“ (Kontomenü, Lehrkräfte und Kinder): je Art ein Schalter, sofort gespeichert.
// Lehrkräfte haben Klasse gegen Klasse vorab an (Admins zusätzlich die Übersicht der Rückmeldungen); Kinder haben alles aus, bis sie selbst etwas einschalten.
// Ohne gespeicherte Adresse geht nichts raus: dann steht hier ein Hinweis (Adresse kommt mit der nächsten IServ-Anmeldung).
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { apiRequest, errorMessage } from "@app/src/api";
import type { MailKind, MailSettings, MailSettingChange } from "../shared/mail-types";
import { Segment, Toggle } from "./controls";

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
          <h2 id="mail-settings-title">E-Mail-Benachrichtigungen</h2>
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
              <div className="mail-settings-list" style={{ display: "grid", gap: 12, marginTop: 12 }}>
                {settings.kinds.map((k) => (
                  <div key={k.kind} className="mail-settings-kind">
                    <Toggle checked={k.enabled} disabled={busy === k.kind} label={k.label} hint={k.text} onChange={(on) => void change({ kind: k.kind, enabled: on })} />
                    {k.enabled && k.rhythms && (
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", margin: "6px 0 0 52px" }}>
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
                    {k.enabled && k.hours && (
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", margin: "6px 0 0 52px" }}>
                        <span className="muted small-print" id={`mail-hour-${k.kind}`}>{k.kind === "hausaufgaben" ? "Am Tag vorher um" : "Um"}</span>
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
