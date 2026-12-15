// Verwaltung › Version (nur Admins): eigene Version, ob es eine neuere stabile gibt und was sich geändert hat, Stand des
// Aktualisierers oder wie man von Hand aktualisiert. Daten: GET /api/admin/version (kern/server/version-routes.ts).
// Anleitung für Schulen: apps/merici-alle/installation/README.md
import { useCallback, useEffect, useState } from "react";
import { apiRequest, errorMessage } from "@app/src/api";
import type { AktualisiererStand, VersionsStand } from "../shared/version";
import { ErrorBox, Loading } from "./common";

const box = { display: "grid", gap: 8, padding: "14px 16px", border: "1px solid var(--line)", borderRadius: 12 } as const;
const zeile = { margin: 0 } as const;
const ANLEITUNG = "https://github.com/Loewe1000/merici/blob/main/apps/merici-alle/installation/README.md";

const datum = (iso: string | null) => {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(t) ? null : new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
};
const zeitpunkt = (iso: string | null) => {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(t) ? null : new Date(t).toLocaleString("de-DE", { day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

const ERGEBNIS: Record<AktualisiererStand["ergebnis"], string> = {
  aktuell: "Nichts Neues, Merici war aktuell.",
  aktualisiert: "Aktualisiert.",
  zurueckgesetzt: "Die neue Version startete nicht. Merici läuft wieder mit der vorigen, die Daten sind wie vorher.",
  uebersprungen: "Eine Version, die schon einmal nicht startete, wurde übersprungen.",
  fehler: "Fehler beim letzten Lauf.",
  aus: "Automatische Aktualisierung ist ausgeschaltet.",
  bereit: "Bereit, noch kein Lauf.",
};

function Aktualisierer({ a }: { a: AktualisiererStand }) {
  const wann = zeitpunkt(a.zeit);
  return (
    <section style={box}>
      <strong>Automatische Aktualisierung</strong>
      <p className="small-print" style={zeile}>
        {a.naechster ? `Eingeschaltet: ${a.naechster} Uhr.` : "Der Aktualisierer läuft, holt aber nichts automatisch (MERICI_UPDATE=aus)."}
      </p>
      {a.ergebnis !== "bereit" && a.ergebnis !== "aus" && (
        <p className={a.ergebnis === "zurueckgesetzt" || a.ergebnis === "fehler" ? "report-problem" : "small-print"} style={zeile}>
          Letzter Lauf{wann ? ` am ${wann}` : ""}: {ERGEBNIS[a.ergebnis]}
          {a.ergebnis === "aktualisiert" && a.vorher && a.nachher ? ` Von ${a.vorher} auf ${a.nachher}.` : ""}
          {a.ergebnis === "fehler" && a.meldung ? ` ${a.meldung}` : ""}
        </p>
      )}
      <p className="muted small-print" style={zeile}>
        Sofort prüfen auf dem Server: <code>docker exec merici-aktualisierer aktualisierer jetzt</code>
      </p>
    </section>
  );
}

function VonHand({ image }: { image: boolean }) {
  return (
    <section style={box}>
      <strong>So holt ihr die neue Version</strong>
      {image ? (
        <>
          <p className="small-print" style={zeile}>Auf dem Server im Ordner der Installation:</p>
          <code style={{ whiteSpace: "pre-wrap" }}>docker compose pull && docker compose up -d</code>
          <p className="muted small-print" style={zeile}>
            Automatisch geht es mit dem Aktualisierer: in der .env <code>COMPOSE_PROFILES=aktualisierer</code> setzen. Er sichert vorher die
            Datenbanken und geht zurück, wenn die neue Version nicht startet.
          </p>
        </>
      ) : (
        <p className="small-print" style={zeile}>
          Diese Installation ist selbst gebaut. Neue Version auf demselben Weg wie beim Einrichten einspielen, z. B. <code>git pull</code> und
          neu bauen. Einfacher geht es mit dem fertigen Image, auf Wunsch mit automatischen Updates.
        </p>
      )}
      <p className="small-print" style={zeile}><a href={ANLEITUNG} target="_blank" rel="noreferrer">Anleitung zur Installation und zu Updates</a></p>
    </section>
  );
}

/** Startseite der Verwaltung: Zahl neuerer Versionen für den Hinweis am Eintrag „Version“. 0, wenn ein eingeschalteter
 * Aktualisierer sie ohnehin holt, wenn nicht Admin oder wenn nichts bekannt ist. Der Server fragt GitHub höchstens alle 12 Stunden. */
export function useVersionHinweis(admin: boolean): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!admin) return;
    let aktiv = true;
    apiRequest<VersionsStand>("GET", "/api/admin/version")
      .then((d) => { if (aktiv) setN(d.stand === "neuer" && !d.aktualisierer?.naechster ? d.neuer : 0); })
      .catch(() => undefined);
    return () => { aktiv = false; };
  }, [admin]);
  return n;
}

/** Quelle der Versionsseite: Standard die Fach-API (/api/admin/version), die Verwaltung (Paket 17) reicht /api/verwaltung/version herein */
export interface VersionQuelle { adresse: string }

export function AdminVersion({ quelle }: { quelle?: VersionQuelle } = {}) {
  const adresse = quelle?.adresse ?? "/api/admin/version";
  const [data, setData] = useState<VersionsStand | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [alle, setAlle] = useState(false);

  const load = useCallback(async (pruefen = false) => {
    setError(null); setBusy(true);
    try { setData(await apiRequest<VersionsStand>("GET", `${adresse}${pruefen ? "?pruefen=1" : ""}`)); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }, [adresse]);
  useEffect(() => { void load(); }, [load]);

  if (!data) return error ? <ErrorBox message={error} onRetry={() => void load()} /> : <Loading />;
  const { eigen, neueste } = data;
  const stand = datum(eigen.commitAt);
  const installiert = datum(eigen.deployedAt);
  const gezeigt = alle ? data.aenderungen : data.aenderungen.slice(0, 8);

  return (
    <div className="admin-version" style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 720 }}>
      <section style={box}>
        <strong>
          {data.stand === "neuer" ? (data.neuer === 1 ? "Eine neue Version ist verfügbar" : `${data.neuer} neue Versionen sind verfügbar`)
            : data.stand === "aktuell" ? "Merici ist aktuell"
            : data.stand === "aus" ? "Merici"
            : !data.neueste && !data.fehler ? "Noch keine stabile Version zum Vergleich"
            : "Ob es eine neuere Version gibt, ist gerade nicht bekannt"}
        </strong>
        <p className="small-print" style={zeile}>
          Diese Installation: Version {eigen.rev}{stand ? ` vom ${stand}` : ""}{installiert && installiert !== stand ? `, gebaut am ${installiert}` : ""}.
        </p>
        {neueste && (
          <p className="small-print" style={zeile}>
            Neueste stabile Version: {neueste.rev}{datum(neueste.datum) ? ` vom ${datum(neueste.datum)}` : ""}
            {neueste.url && <> (<a href={neueste.url} target="_blank" rel="noreferrer">auf GitHub</a>)</>}.
          </p>
        )}
        {data.stand === "aus" && <p className="muted small-print" style={zeile}>Die Suche nach neuen Versionen ist ausgeschaltet (UPDATE_HINWEIS=false).</p>}
      </section>

      {data.stand === "neuer" && data.aenderungen.length > 0 && (
        <section style={box}>
          <strong>Was sich geändert hat</strong>
          <ul className="small-print" style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 4 }}>
            {gezeigt.map((a) => <li key={a}>{a}</li>)}
          </ul>
          {data.aenderungen.length > gezeigt.length && (
            <button type="button" className="button ghost small" style={{ justifySelf: "start" }} onClick={() => setAlle(true)}>
              Alle {data.aenderungen.length} Änderungen zeigen
            </button>
          )}
        </section>
      )}

      {data.aktualisierer ? <Aktualisierer a={data.aktualisierer} /> : data.stand === "neuer" && <VonHand image={eigen.quelle === "image"} />}

      {data.stand !== "aus" && (
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <button type="button" className="button secondary small" disabled={busy} onClick={() => void load(true)}>Jetzt nachsehen</button>
          <span className="muted small-print">
            {data.geprueft ? `Zuletzt nachgesehen: ${zeitpunkt(data.geprueft)}.` : ""}
            {data.fehler ? ` GitHub war nicht erreichbar (${data.fehler}).` : ""}
          </span>
        </div>
      )}

      {error && <p className="report-problem" role="alert">{error}</p>}
    </div>
  );
}
