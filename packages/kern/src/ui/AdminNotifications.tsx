// Verwaltung → „Benachrichtigungen“ (nur Admins): Stand von E-Mail und Mitteilungen (Web-Push) und der Schalter, mit dem die Schule
// Mitteilungen ein- oder ausschaltet. Die Schlüssel für Mitteilungen erzeugt der Server selbst und legt sie verschlüsselt in der
// Datenbank ab (kern/server/push/keys.ts); stehen VAPID-Schlüssel in der .env, gelten diese.
import { useCallback, useEffect, useState } from "react";
import { apiRequest, errorMessage } from "@app/src/api";
import { ErrorBox, Loading } from "./common";
import { Toggle } from "./controls";

interface AdminView {
  mailLive: boolean;
  push: { on: boolean; source: "env" | "datenbank"; people: number; devices: number; sent7: number; failed7: number };
  mail: { sent7: number; failed7: number };
}

const box = { display: "grid", gap: 8, padding: "14px 16px", border: "1px solid var(--line)", borderRadius: 12 } as const;

export function AdminNotifications() {
  const [data, setData] = useState<AdminView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try { setData(await apiRequest<AdminView>("GET", "/api/mail/verwaltung")); } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function switchPush(on: boolean) {
    setBusy(true); setError(null);
    try { setData(await apiRequest<AdminView>("PUT", "/api/mail/verwaltung", { push: on })); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }

  if (!data) return error ? <ErrorBox message={error} onRetry={() => void load()} /> : <Loading />;
  const { push, mail } = data;
  return (
    <div className="admin-notifications" style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 720 }}>
      <p className="muted small-print" style={{ margin: 0 }}>
        Jede Person wählt im Kontomenü unter „Mitteilungen und E-Mails“ selbst, was sie per E-Mail oder als Mitteilung bekommt. Hier steht, ob das für die Schule eingerichtet ist.
      </p>

      <section style={box}>
        <strong>Mitteilungen auf Geräten</strong>
        <Toggle
          checked={push.on}
          disabled={busy}
          label="Mitteilungen für die Schule eingeschaltet"
          hint={push.on ? "Lehrkräfte und Kinder können Mitteilungen auf ihren Geräten erlauben." : "Ausgeschaltet: Niemand sieht die Einstellung, es gehen keine Mitteilungen raus. Angemeldete Geräte bleiben gespeichert."}
          onChange={(on) => void switchPush(on)}
        />
        <p className="muted small-print" style={{ margin: 0 }}>
          {push.source === "env"
            ? "Die Schlüssel stehen in der .env des Servers."
            : "Die Schlüssel hat der Server selbst erzeugt und verschlüsselt in der Datenbank abgelegt. Es ist nichts weiter einzurichten."}
        </p>
        <p className="small-print" style={{ margin: 0 }}>
          {push.people === 1 ? "1 Person" : `${push.people} Personen`} mit {push.devices === 1 ? "1 Gerät" : `${push.devices} Geräten`}. Letzte 7 Tage: {push.sent7} zugestellt{push.failed7 ? `, ${push.failed7} nicht zugestellt` : ""}.
        </p>
      </section>

      <section style={box}>
        <strong>E-Mail</strong>
        <p className="small-print" style={{ margin: 0 }}>
          {data.mailLive
            ? `Der Versand ist eingerichtet. Letzte 7 Tage: ${mail.sent7} verschickt${mail.failed7 ? `, ${mail.failed7} fehlgeschlagen` : ""}.`
            : "Der Versand ist nicht eingerichtet (SMTP-Zugang in der .env fehlt). Mails werden nur protokolliert."}
        </p>
      </section>

      {error && <p className="report-problem" role="alert">{error}</p>}
    </div>
  );
}
