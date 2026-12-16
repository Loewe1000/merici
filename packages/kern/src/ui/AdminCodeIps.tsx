// Verwaltung → Anmeldung, Abschnitt „Falsche Codes“ (nur Admins): Adressen der Schule freischalten, damit eine ganze Klasse
// hinter einer Adresse nicht nach wenigen Tippfehlern gesperrt wird. Server: kern/server/code-throttle.ts
import { useEffect, useState } from "react";
import { AlertTriangle, Check, Plus, ShieldCheck } from "lucide-react";
import { apiRequest, errorMessage } from "@app/src/api";
import type { CodeIpState } from "../shared/login-code-types";
import { useUngespeichert } from "./ungespeichert";

const CODE_IPS = "/api/admin/code-ips";

export function AdminCodeIps() {
  const [state, setState] = useState<CodeIpState | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const apply = (next: CodeIpState) => { setState(next); setText(next.ips.join("\n")); };
  useEffect(() => {
    apiRequest<CodeIpState>("GET", CODE_IPS).then(apply, (err) => setError(errorMessage(err)));
  }, []);

  async function save(ips: string[]) {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      apply(await apiRequest<CodeIpState>("PUT", CODE_IPS, { ips }));
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const lines = text.split(/[\n,]+/).map((line) => line.trim()).filter(Boolean);
  const changed = !!state && lines.join("\n") !== state.ips.join("\n");
  useUngespeichert(changed);

  if (!state) return error ? <p className="report-problem" role="alert">{error}</p> : null;
  const { limits } = state;

  return (
    <section className="section sso-card" aria-labelledby="code-ips-title">
      <div className="sso-card-head">
        <span className="sso-card-title" id="code-ips-title"><ShieldCheck size={18} aria-hidden="true" /> Falsche Anmeldecodes</span>
      </div>
      <p className="muted small-print">
        Nach {limits.perIp} falschen Codes in {limits.minutes} Minuten von einer Adresse ist dort kurz Pause. Kommt die ganze Schule über
        eine Adresse ins Internet, trag sie hier ein. Dann gelten für sie {limits.perTrustedIp} Versuche.
      </p>
      <label className="code-ips-field">
        <span>Freigeschaltete Adressen, eine je Zeile (z. B. 203.0.113.7 oder 203.0.113.0/24)</span>
        <textarea rows={Math.min(8, Math.max(3, lines.length + 1))} value={text} spellCheck={false} onChange={(e) => { setText(e.target.value); setSaved(false); }} />
      </label>
      <p className="code-ips-you small-print">
        Deine Adresse gerade: <strong>{state.yourIp}</strong>
        {state.yourIpTrusted ? (
          <span className="muted"> (freigeschaltet)</span>
        ) : (
          !lines.includes(state.yourIp) && (
            <button type="button" className="link-button small" disabled={busy} onClick={() => setText([...lines, state.yourIp].join("\n"))}>
              <Plus size={14} aria-hidden="true" /> hinzufügen
            </button>
          )
        )}
      </p>
      {state.yourIpLooksLikeProxy && (
        <p className="notice notice-warn small-print" role="note">
          <AlertTriangle size={16} aria-hidden="true" /> Diese Adresse sieht nach dem Proxy oder Docker aus, nicht nach deinem Gerät.
          Dann kommen alle Anfragen scheinbar von hier, und eine Freigabe gälte für alle. Prüfe TRUST_PROXY_HOPS in der .env des Servers.
        </p>
      )}
      {error && <p className="report-problem" role="alert">{error}</p>}
      <div className="sso-actions">
        <button type="button" className="button primary small" disabled={busy || !changed} onClick={() => void save(lines)}>Speichern</button>
        {saved && !changed && <span className="small-print"><Check size={14} aria-hidden="true" /> Gespeichert</span>}
      </div>
    </section>
  );
}
