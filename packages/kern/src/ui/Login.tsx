import { Check } from "lucide-react";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import type { AppConfig, Role, User } from "@app/src/shared/api-types";
import { api, apiRequest, errorMessage, ISERV_LOGIN_URL } from "@app/src/api";
import { aktuelleKeineZuordnung, endeteDurchLeerlauf, leerlaufMinuten, onKeineZuordnung, starteStilleAnmeldung } from "../api-basis";
import { mitBasis } from "../basis";
import { ErrorBox, Loading, Logo } from "./common";
import { MericiZeile } from "./MericiMark";
import { profil } from "../shared/profil";
import { startUrl } from "../shared/start";
import { AnmeldeKnoepfe } from "./AnmeldeKnoepfe";
import { GeraetHaken, useHaken } from "./GeraetHaken";
import { LeerlaufHinweis } from "./LeerlaufHinweis";
import { frageStandOhneFach, geraetWert, LEERLAUF_HINWEIS, LEERLAUF_SEITE, mitGeraet, rufeAndereTabs, useLeerlauf, vorAbmelden } from "./leerlauf";
import { clearPendingLoginCode, formatCodeInput, onLoginCodeLink, pendingCodeKind, pendingLoginCode, zurStartseiteNachCode, type CodeKind } from "./loginCodeFragment";
import type { InvitationRedeemed, InvitationRole } from "../shared/invitation-types";
import "./login-codes.css";
import "./konto.css";
const codeComplete = (code: string, kind: CodeKind) => (kind === "invite" ? [12] : [8, 12]).includes(code.replace(/-/g, "").length);

export function LoginScreen({ config, configError, notice: hinweis, onRetryConfig, onLogin }: {
  config: AppConfig | null;
  configError: string | null;
  /** Hinweis nach einer abgebrochenen/fehlgeschlagenen IServ-Anmeldung */
  notice: string | null;
  onRetryConfig: () => void;
  onLogin: (user: User) => void;
}) {
  // Endete die Anmeldung durch Inaktivität (Paket 19), sagt die Seite das auch nach einem Neuladen und öffnet kein Fach von selbst
  const notice = hinweis ?? (endeteDurchLeerlauf() ? LEERLAUF_SEITE : null);
  const [bleiben, setBleiben] = useHaken();
  const [busy, setBusy] = useState<Role | null>(null);
  // angemeldet (Konto-Sitzung), in diesem Fach aber noch ohne Zugang: „Fach öffnen“ statt neuer Anmeldung (Plan 2.4)
  const keineZuordnung = useSyncExternalStore(onKeineZuordnung, aktuelleKeineZuordnung);
  const [oeffnet, setOeffnet] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Code aus dem QR-Link der Anmelde- oder Einladungskarte (#code=… / #einladung=…, schon aus der Adresse entfernt):
  // Feld ausfüllen, Absenden bleibt bei der Person
  const [fromQr, setFromQr] = useState(() => pendingLoginCode());
  // Eingabe offen: Anmeldecode (Lehrkraft) oder Einladungscode (Admin, nur mit EINLADUNGEN=true)
  // Auch hier ist jemand angemeldet (nur nicht in diesem Fach): Frage „Bist du noch da?“ und Ende wie in den Fächern. Danach lädt die Seite neu.
  const [ohneFach] = useState(() => ({ liste: "" }));
  if (keineZuordnung && !ohneFach.liste) ohneFach.liste = JSON.stringify(keineZuordnung);
  // Gerätewahl dieser laufenden Anmeldung: Eine erneute Anmeldung ersetzt sie und soll Haken oder App behalten. Der Haken fehlt hier, deshalb geht sie still mit.
  const [laufendesGeraet, setLaufendesGeraet] = useState<string | null>(null);
  const geraetFuerIserv = (keineZuordnung && laufendesGeraet) || geraetWert(bleiben);
  useLeerlauf(config?.kontoSitzung && keineZuordnung ? { id: "konto", lehrkraft: keineZuordnung.some((f) => f.rolle === "teacher") } : null, {
    frage: async (meldung) => {
      const stand = await frageStandOhneFach(ohneFach.liste, meldung);
      if ("an" in stand && stand.an) setLaufendesGeraet(stand.geraet);
      return stand;
    },
    abmelden: async () => { if (!(await vorAbmelden())) return; await apiRequest("POST", "/api/logout", {}); rufeAndereTabs(); window.location.reload(); },
    ende: () => window.location.reload(),
  });
  const [codeKind, setCodeKind] = useState<CodeKind | null>(() => (fromQr !== null ? pendingCodeKind() : null));
  const [code, setCode] = useState(fromQr ?? "");
  const [codeBusy, setCodeBusy] = useState(false);
  // Einladung, erstes Einlösen: Name fehlt noch
  const [nameFor, setNameFor] = useState<InvitationRole | null>(null);
  const [name, setName] = useState("");
  // QR-Link bei schon offener Anmeldeseite
  useEffect(() => onLoginCodeLink((next, kind) => { setFromQr(next); setCode(next); setCodeKind(kind); setNameFor(null); setError(null); }), []);

  function closeCode() {
    clearPendingLoginCode();
    setFromQr(null);
    setCodeKind(null);
    setCode("");
    setNameFor(null);
    setName("");
    setError(null);
  }

  async function submitCode(event: FormEvent) {
    event.preventDefault();
    setCodeBusy(true);
    setError(null);
    try {
      // Code nur im Körper der Anfrage, nie in der Adresse
      if (codeKind === "invite") {
        const answer = await apiRequest<InvitationRedeemed>("POST", "/api/invitation", { code, ...(nameFor ? { name } : {}), geraet: geraetWert(bleiben) });
        if ("needName" in answer) { setNameFor(answer.role); return; }
      } else {
        const answer = await apiRequest<{ ok: true; faecher?: string[]; hier?: boolean }>("POST", "/api/login-code", { code, geraet: geraetWert(bleiben) });
        // Code für alle Fächer (Paket 15), aber in diesem Fach ist das Kind nicht: weiter zur Startseite mit seinen Fächern
        if (zurStartseiteNachCode(answer)) { clearPendingLoginCode(); window.location.assign(startUrl()); return; }
      }
      const user = await api.me();
      if (user) { clearPendingLoginCode(); onLogin(user); }
      else setError("Die Anmeldung hat nicht geklappt. Bitte versuch es nochmal.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setCodeBusy(false);
    }
  }

  async function faecherOeffnen(automatisch = false) {
    setOeffnet(true);
    // Weg ohne Passwort über den Server; geht er nicht, ist es der gewohnte Klick auf „Mit IServ anmelden“
    const url = await starteStilleAnmeldung();
    if (url) { window.location.assign(url); return; }
    // Automatischer Versuch abgelehnt (Schleifenbremse, Anbieter aus): kein Sprung zur IServ-Anmeldung, der Knopf bleibt
    if (automatisch) { setOeffnet(false); return; }
    window.location.assign(mitBasis(mitGeraet(ISERV_LOGIN_URL, geraetFuerIserv)));
  }

  // Konto-Sitzung da, im Fach noch ohne Zugang: das Fach öffnet sich von selbst (stille Anmeldung). Nicht nach einem
  // gescheiterten Versuch (Hinweis der Anmeldeseite) und nicht bei offener Code-Eingabe; der Server bremst ohnehin auf einen Versuch je Stunde.
  const automatischOeffnen = Boolean(config?.sso.enabled && config.kontoSitzung && keineZuordnung && codeKind === null && !notice);
  useEffect(() => {
    if (automatischOeffnen) void faecherOeffnen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [automatischOeffnen]);

  async function demo(role: Role) {
    setBusy(role);
    setError(null);
    try {
      onLogin(await api.demoLogin(role));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  const invite = codeKind === "invite";
  const ready = codeKind !== null && codeComplete(code, codeKind) && (!nameFor || name.trim().length > 0);

  return (
    <main className="login">
      <div className="login-card">
        <Logo size="large" />
        {config && config.schoolName && config.schoolName !== profil.name && <p className="login-school">{config.schoolName}</p>}
        <p className="login-lead">{profil.loginLead}</p>

        {notice && (notice.startsWith(LEERLAUF_HINWEIS)
          ? <LeerlaufHinweis erster={LEERLAUF_HINWEIS}>{notice.slice(LEERLAUF_HINWEIS.length).trim()}</LeerlaufHinweis>
          : <p className="notice notice-info" role="status">{notice}</p>)}
        {!config && !configError && <Loading />}
        {configError && <ErrorBox message={configError} onRetry={onRetryConfig} />}

        {config?.sso.enabled && config.kontoSitzung && keineZuordnung && codeKind === null && (
          <div className="login-fach-oeffnen" role="status">
            {oeffnet
              ? <p>Du bist schon angemeldet. Das Fach öffnet sich gleich.</p>
              : <>
                  <p>Du bist schon angemeldet. Das Fach hat sich nicht von selbst geöffnet.</p>
                  <button type="button" className="button primary" onClick={() => void faecherOeffnen()}>Fach öffnen</button>
                </>}
          </div>
        )}

        {/* vor den Knöpfen: Der Haken muss sitzen, bevor man auf „Anmelden“ tippt */}
        {config && codeKind === null && (config.sso.enabled || config.invitations) && !keineZuordnung && <GeraetHaken an={bleiben} setze={setBleiben} />}
        {/* ein Knopf je Anmeldeanbieter, ohne Anbieter der Hinweis mit Link zur Einrichtung (AnmeldeKnoepfe.tsx);
            mit Einladungen ohne Anbieter (schon eingerichtet) steht statt des Hinweises nur „Mit Einladungscode anmelden“ */}
        {config && codeKind === null && !(config.invitations && !config.sso.enabled && !config.demo && config.setupUrl !== "/einrichtung") && (
          <AnmeldeKnoepfe sso={config.sso} setupUrl={config.setupUrl} demo={config.demo} fallbackHref={ISERV_LOGIN_URL} geraet={geraetFuerIserv} />
        )}
        {config?.sso.enabled && config.kontoSitzung && codeKind === null && !keineZuordnung && (
          <p className="login-konto-hinweis">{leerlaufMinuten() > 0 ? "Mit IServ bist du gleich in allen Fächern angemeldet." : "Mit IServ bleibst du in allen Fächern angemeldet."}</p>
        )}
        {config?.invitations && codeKind === null && (
          <button type="button" className={"login-code-link " + (config.sso.enabled || config.demo ? "link-button login-code-alt" : "button primary login-invite-main")} onClick={() => { setCodeKind("invite"); setError(null); }}>
            Mit Einladungscode anmelden
          </button>
        )}
        {config && codeKind === null && (
          <button type="button" className="link-button login-code-link login-code-alt" onClick={() => { setCodeKind("code"); setError(null); }}>
            Kein IServ? Mit Code anmelden
          </button>
        )}
        {config && codeKind !== null && (
          <form className="login-code" onSubmit={(event) => void submitCode(event)}>
            <label htmlFor="login-code-input">{invite ? "Dein Einladungscode" : "Anmeldecode von deiner Lehrkraft"}</label>
            <input
              id="login-code-input"
              className="login-code-input"
              value={code}
              onChange={(event) => { setCode(formatCodeInput(event.target.value)); setNameFor(null); }}
              placeholder={invite ? "ACDE-FH34-KMNP" : "ACDE-FH34"}
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              maxLength={14}
              readOnly={nameFor !== null}
              autoFocus={!fromQr}
            />
            {/* Bestätigung nur bei vollständigem Code (codeComplete); ein abgeschnittener Link sagt, dass noch etwas fehlt */}
            {fromQr && code === fromQr && !nameFor && codeComplete(code, codeKind ?? "code") && <p className="login-code-qr" role="status"><Check size={18} aria-hidden="true" /> <span>Dein Code ist eingetragen. Tippe auf „Anmelden“, dann geht es in {profil.fach} weiter.</span></p>}
            {fromQr && code === fromQr && !nameFor && !codeComplete(code, codeKind ?? "code") && <p className="login-code-qr" role="status"><span>Noch ein Teil fehlt. Tippe den ganzen Code von deiner Karte ab.</span></p>}
            {nameFor && (
              <>
                <p className="login-code-qr" role="status">
                  {nameFor === "teacher"
                    ? "Willkommen! Du meldest dich zum ersten Mal mit diesem Code an. Wie sollen dich Kinder und Kolleg:innen in der App sehen?"
                    : "Willkommen! Du meldest dich zum ersten Mal mit diesem Code an. Wie heißt du?"}
                </p>
                <label htmlFor="login-invite-name">{nameFor === "teacher" ? "Dein Anzeigename, z. B. „Frau Muster“" : "Dein Vorname"}</label>
                <input
                  id="login-invite-name"
                  className="login-invite-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                  autoComplete={nameFor === "teacher" ? "name" : "given-name"}
                  enterKeyHint="go"
                  autoFocus
                />
              </>
            )}
            <GeraetHaken an={bleiben} setze={setBleiben} />
            <div className="login-code-actions">
              <button type="submit" className="button primary" autoFocus={!!fromQr && !nameFor} disabled={codeBusy || !ready}>{codeBusy ? "Einen Moment …" : "Anmelden"}</button>
              {/* warum der Knopf noch grau ist (nur mit gemeinsamer Anmeldung, sonst bleibt die Seite wie vorher) */}
              {config.kontoSitzung && !ready && !nameFor && !fromQr && <p className="login-code-fehlt">Gib zuerst den ganzen Code ein.</p>}
              {!(fromQr && code === fromQr) && (
                <button type="button" className="link-button login-code-alt login-code-zurueck" disabled={codeBusy} onClick={closeCode}>
                  {!invite && config.sso.enabled ? "Mit IServ anmelden" : "Zurück"}
                </button>
              )}
            </div>
          </form>
        )}

        {config?.demo && (
          <p className="login-demo">
            Demo ausprobieren:{" "}
            <button type="button" className="link-button" disabled={busy !== null} onClick={() => void demo("student")}>
              {busy === "student" ? "Einen Moment …" : "als Schüler:in"}
            </button>
            {" / "}
            <button type="button" className="link-button" disabled={busy !== null} onClick={() => void demo("teacher")}>
              {busy === "teacher" ? "Einen Moment …" : "als Lehrkraft"}
            </button>
          </p>
        )}
        {error && <ErrorBox message={error} />}
        {import.meta.env.DEV && <a className="dev-link" href="#/dev">Entwickler-Vorschau der Eingaben</a>}
        <MericiZeile />
      </div>
    </main>
  );
}
