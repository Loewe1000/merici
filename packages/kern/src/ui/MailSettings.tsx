// Dialog „Mitteilungen und E-Mails“ (Kontomenü, Lehrkräfte und Kinder): je Art ein Schalter für E-Mail und, wenn der Server Mitteilungen
// Mitteilungen eingeschaltet hat (Verwaltung), einer für Mitteilungen auf den angemeldeten Geräten (Web-Push, kern/src/push.ts); sofort gespeichert.
// Lehrkräfte haben Klasse gegen Klasse vorab an (Admins zusätzlich die Übersicht der Rückmeldungen); Kinder haben alles aus, bis sie selbst etwas einschalten.
// Ohne gespeicherte Adresse geht nichts raus: dann steht hier ein Hinweis (Adresse kommt mit der nächsten IServ-Anmeldung).
// Mit gemeinsamem Konto (settings.konto, Paket 16): Mitteilungen gelten für alle Fächer zusammen („Mein Konto“); hier ist der Schalter je Art
// der wirksame Stand in diesem Fach. Umlegen setzt die Abweichung dieses Fachs (gleich wie für alle Fächer = keine Abweichung), darunter steht,
// ob das Fach abweicht. E-Mail und Mitteilung sind beide Schalter. Kinder ohne IServ-Anmeldung (settings.ohneIserv) sehen keine E-Mail-Zeilen.
// Aufbau wie in „Mein Konto“: je Art eine Karte, darin links die Beschriftung, rechts die Wahl.
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { apiRequest, errorMessage } from "@app/src/api";
import type { MailKind, MailSettings, MailSettingChange } from "../shared/mail-types";
import { fachName } from "../shared/konto-types";
import { appAboFaecher, aufIos, disablePush, enablePush, pushState, syncPush, testPush, type PushState } from "../push";
import { Segment, Toggle } from "./controls";
import "./mail-settings.css";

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
    <section className="mail-push mail-karte">
      <strong>Mitteilungen auf diesem Gerät</strong>
      {state === null && <p className="muted small-print" style={{ margin: 0 }}>Wird geprüft …</p>}
      {state === "on" && <p className="muted small-print" style={{ margin: 0 }}>Eingeschaltet. Mitteilungen kommen auch, wenn die App geschlossen ist (nicht zwischen 21 und 7 Uhr).</p>}
      {state === "off" && <p className="muted small-print" style={{ margin: 0 }}>Mitteilungen erscheinen wie bei anderen Apps, auch wenn die App geschlossen ist.</p>}
      {state === "denied" && (
        <p className="muted small-print" style={{ margin: 0 }}>
          {/* hier läuft die Seite auf dem iPad schon als App (sonst wäre der Zustand „ios-home“): dann der Weg über die Einstellungen des Geräts */}
          {aufIos()
            ? "Mitteilungen sind für diese App blockiert. Erlaube sie in den Einstellungen des Geräts: Einstellungen, Mitteilungen, dann die App."
            : "Mitteilungen sind für diese Seite blockiert. Erlaube sie in den Website-Einstellungen des Browsers (meist über das Schloss neben der Adresse)."}
        </p>
      )}
      {state === "ios-home" && (
        <div className="muted small-print">
          <p style={{ margin: 0 }}>Auf dem iPad und iPhone gehen Mitteilungen nur mit der App auf dem Home-Bildschirm:</p>
          <ol className="mail-schritte">
            <li>In Safari auf Teilen tippen (Quadrat mit Pfeil nach oben).</li>
            <li>„Zum Home-Bildschirm“ wählen.</li>
            <li>Die App über das neue Symbol öffnen, im Menü „Mitteilungen und E-Mails“ wählen und auf „Mitteilungen erlauben“ tippen.</li>
          </ol>
        </div>
      )}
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

/** Stand mit gemeinsamem Konto, ausgeschrieben: weicht dieses Fach von „Mein Konto“ ab? */
function standText(konto: NonNullable<MailSettings["konto"]>, kind: MailKind, fach: string): string {
  const wahl = konto.kinds[kind] ?? "wie-alle";
  const alle = konto.alle[kind];
  if (wahl !== "wie-alle") return `Nur für ${fach} so eingestellt. In „Mein Konto“ gilt für alle Fächer ${alle === undefined ? "noch nichts" : alle ? "an" : "aus"}.`;
  return alle === undefined ? "In „Mein Konto“ ist für alle Fächer noch nichts festgelegt." : "Wie in „Mein Konto“ für alle Fächer.";
}

/**
 * Schalter mit gemeinsamem Konto: neue Abweichung dieses Fachs. Gleich wie für alle Fächer heißt keine Abweichung; ist für alle Fächer noch
 * nichts festgelegt, gilt weiter die Einstellung im Fach (push), die Abweichung bleibt „wie alle Fächer“.
 */
function kontoAenderung(konto: NonNullable<MailSettings["konto"]>, kind: MailKind, an: boolean): MailSettingChange {
  const alle = konto.alle[kind];
  if (alle === undefined) return { kind, push: an, pushFach: "wie-alle" };
  return { kind, pushFach: an === alle ? "wie-alle" : an ? "an" : "aus" };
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
  // Kind ohne IServ-Anmeldung: keine E-Mail-Zeilen, nur Mitteilungen
  const ohneMail = !!settings?.ohneIserv;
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
          <h2 id="mail-settings-title">Mitteilungen und E-Mails</h2>
          <button type="button" className="icon-button" aria-label="Schließen" onClick={onClose}><X size={24} /></button>
        </header>
        <div className="dialog-body mail-settings">
          {!settings && !error && <p className="muted">Wird geladen …</p>}
          {settings && (
            <div className="mail-settings-inhalt">
              <p className="mail-einleitung">
                {ohneMail
                  ? "Ohne IServ gibt es keine E-Mails. Mitteilungen auf dem Gerät gehen aber."
                  : settings.address
                  ? <>E-Mails gehen an <strong>{settings.address}</strong>{student ? " (deine IServ-Adresse)" : ""}.</>
                  : student
                    ? anyOn
                      ? "Merici kennt deine IServ-Adresse noch nicht. Melde dich einmal ab und wieder mit IServ an, dann bekommt Merici sie und die E-Mails kommen."
                      : "E-Mails gehen an deine IServ-Adresse."
                    : "Für dich ist keine E-Mail-Adresse gespeichert. Melde dich einmal ab und über IServ wieder an. Kommt dann immer noch keine Adresse, gibt IServ sie nicht weiter (Admin fragen)."}
                {settings.konto && settings.push && <> Mitteilungen für alle Fächer stellst du in <a href="#/konto" onClick={onClose}>Mein Konto</a> ein. Ein Schalter hier gilt nur für {fachName(settings.konto.fach)}.</>}
              </p>
              {/* Probelauf (SMTP noch nicht eingerichtet): nur eine kleine Zeile und nur, wenn die E-Mail-Schalter etwas bewirken würden */}
              {!settings.live && !ohneMail && <p className="muted small-print mail-hinweis" role="note">Noch kommen keine E-Mails an, deine Wahl wird aber schon gespeichert.</p>}
              {settings.push && <DevicePush settings={settings as MailSettings & { push: NonNullable<MailSettings["push"]> }} onSettings={setSettings} />}
              {!(ohneMail && !settings.push) && <ul className="mail-settings-list">
                {settings.kinds.map((k) => {
                  const off = busy === k.kind;
                  const id = (teil: string) => `mail-${teil}-${k.kind}`;
                  const mailAn = !ohneMail && k.enabled;
                  return (
                    <li key={k.kind} className="mail-settings-kind mail-karte">
                      <div>
                        <h3 className="mail-kind-titel">{k.label}</h3>
                        {k.text && <p className="muted small-print" style={{ margin: "2px 0 0" }}>{k.text}</p>}
                      </div>
                      <div className="mail-tabelle">
                        {!ohneMail && (
                          <>
                            <span id={id("mail")}>E-Mail</span>
                            <Toggle checked={k.enabled} disabled={off} label={<><span className="visually-hidden">E-Mail </span>{k.enabled ? "an" : "aus"}</>} onChange={(on) => void change({ kind: k.kind, enabled: on })} />
                          </>
                        )}
                        {settings.push && (
                          <>
                            <span id={id("push")}>Mitteilung</span>
                            <Toggle
                              checked={k.push}
                              disabled={off || (!settings.konto && !k.push && settings.push.devices === 0)}
                              label={<><span className="visually-hidden">Mitteilung </span>{k.push ? "an" : "aus"}</>}
                              onChange={(on) => void change(settings.konto ? kontoAenderung(settings.konto, k.kind, on) : { kind: k.kind, push: on })}
                            />
                            {settings.konto && <span className="mail-tabelle-hinweis muted small-print">{standText(settings.konto, k.kind, fachName(settings.konto.fach))}</span>}
                            {k.push && k.pushText && <span className="mail-tabelle-hinweis muted small-print">{k.pushText}</span>}
                          </>
                        )}
                        {(mailAn || (k.push && !k.pushText)) && k.rhythms && (
                          <>
                            <span id={id("rhythm")}>Wann</span>
                            <Segment size="sm" aria-labelledby={id("rhythm")} value={k.rhythm} disabled={off} options={k.rhythms} onChange={(rhythm) => void change({ kind: k.kind, rhythm })} />
                          </>
                        )}
                        {(mailAn || k.push) && k.time && (
                          <>
                            <label htmlFor={id("time")}>Erinnern um</label>
                            <span className="mail-zeit"><ClockInput id={id("time")} value={k.time} min={k.timeMin} max={k.timeMax} disabled={off} onCommit={(time) => void change({ kind: k.kind, time })} /> Uhr</span>
                          </>
                        )}
                        {(mailAn || (k.push && !k.pushText)) && k.hours && (
                          <>
                            <span id={id("hour")}>{k.kind === "hausaufgaben" ? "Am Tag vorher um" : k.kind === "uebung" ? "Erinnern um" : "Um"}</span>
                            <Segment size="sm" aria-labelledby={id("hour")} value={k.hour} disabled={off} options={k.hours.map((h) => ({ value: h.hour, label: h.label }))} onChange={(hour) => void change({ kind: k.kind, hour })} />
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>}
              {noDevice && !settings.konto && <p className="muted small-print">Mitteilungen lassen sich einschalten, sobald du sie oben auf einem Gerät erlaubt hast.</p>}
              {!ohneMail && <p className="muted small-print">Jede E-Mail hat unten einen Link zum Abbestellen.</p>}
            </div>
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
