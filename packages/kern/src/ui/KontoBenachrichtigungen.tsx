// „Mein Konto“ → Mitteilungen für alle Fächer (Plan einheitliche Anmeldung, Paket 16, Ergänzung): je Art eine Karte mit der Zeile „Alle Fächer“
// („noch offen“, „an“, „aus“) und darunter einer festen Tabelle mit einer Zeile je Fach („wie alle Fächer“, „an“, „aus“). Gilt für die Person auf
// allen Geräten; ob ein Gerät überhaupt Mitteilungen bekommt, stellt man auf dem Gerät ein (Benachrichtigungen im Fach oder Startseite der
// Merici-App). E-Mails stellt man weiter je Fach ein (Dialog „Benachrichtigungen“). Spricht mit GET/PUT /api/mail/konto (kern/server/mail/routes.ts).
// Ohne gemeinsames Konto (404) zeigt der Abschnitt nichts. Nur Fächer mit Konto-Sitzung stehen in der Liste; für die übrigen Fächer der Person
// steht ein Hinweis, dass dort die Einstellung im Fach gilt.
import { useEffect, useState } from "react";
import { apiRequest, errorMessage } from "@app/src/api";
import { ApiError } from "../api-basis";
import type { KontoBenachrichtigungAenderung, KontoBenachrichtigungen as Liste, PushFachWahl } from "../shared/mail-types";
import { Segment } from "./controls";

/** Wahl für alle Fächer: „noch offen“ heißt nicht festgelegt (der Server nimmt dafür „wie-alle“), dann gilt die Wahl im Fach */
const ALLE_WAHLEN: { value: PushFachWahl; label: string }[] = [
  { value: "wie-alle", label: "noch offen" },
  { value: "an", label: "an" },
  { value: "aus", label: "aus" },
];
export const FACH_WAHLEN: { value: PushFachWahl; label: string }[] = [
  { value: "wie-alle", label: "wie alle Fächer" },
  { value: "an", label: "an" },
  { value: "aus", label: "aus" },
];

/** „Physik“, „Physik und Musik“, „Physik, Informatik und Musik“ */
const aufzaehlung = (namen: string[]) => (namen.length <= 1 ? (namen[0] ?? "") : `${namen.slice(0, -1).join(", ")} und ${namen[namen.length - 1]}`);

export function KontoBenachrichtigungen() {
  const [liste, setListe] = useState<Liste | null>(null);
  const [fehlt, setFehlt] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    apiRequest<Liste>("GET", "/api/mail/konto").then(
      (l) => { if (alive) setListe(l); },
      (err) => { if (!alive) return; if (err instanceof ApiError && err.status === 404) setFehlt(true); else setError(errorMessage(err)); },
    );
    return () => { alive = false; };
  }, []);

  async function aendern(body: KontoBenachrichtigungAenderung) {
    setBusy(`${body.art}:${body.fach ?? ""}`);
    setError(null);
    try { setListe(await apiRequest<Liste>("PUT", "/api/mail/konto", body)); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(null); }
  }

  if (fehlt || (!liste && !error) || (liste && !liste.arten.length)) return null;
  return (
    <section aria-labelledby="konto-mitteilungen-titel" className="konto-mitteilungen">
      <h2 id="konto-mitteilungen-titel" className="konto-titel">Mitteilungen</h2>
      <p className="konto-text">
        Mitteilungen erscheinen auf deinen Geräten wie bei anderen Apps. Hier stellst du sie für alle Fächer zusammen ein, je Fach kannst du abweichen.
        E-Mails stellst du in jedem Fach unter „Benachrichtigungen“ ein.
      </p>
      {liste && liste.ohneKonto.length > 0 && (
        <p className="konto-text konto-nebentext">
          {liste.ohneKonto.length === 1
            ? `Für ${liste.ohneKonto[0]!.name} gilt das noch nicht. Dort stellst du Mitteilungen in den Benachrichtigungen des Fachs ein.`
            : `Für ${aufzaehlung(liste.ohneKonto.map((f) => f.name))} gilt das noch nicht. Dort stellst du Mitteilungen in den Benachrichtigungen des jeweiligen Fachs ein.`}
        </p>
      )}
      {error && <p className="report-problem" role="alert">{error}</p>}
      {liste && (
        <ul className="konto-mitteilungen-liste">
          {liste.arten.map((a) => {
            const faecher = liste.faecher.filter((f) => a.faecher[f.fach] !== null && a.faecher[f.fach] !== undefined);
            const alleId = `konto-mitteilung-${a.art}-alle`;
            // Gibt es die Art nur in einem Fach (z. B. Rückmeldungen nur in Mathe), steht das dabei
            const nurEines = faecher.length === 1 && liste.faecher.length > 1;
            return (
              <li key={a.art} className="konto-mitteilung">
                <h3 className="konto-mitteilung-art">{a.label}</h3>
                {nurEines && <p className="konto-nebentext">Gibt es nur in {faecher[0]!.name}.</p>}
                <div className="konto-mitteilung-tabelle">
                  <div className="konto-mitteilung-zeile konto-mitteilung-alle">
                    <span id={alleId} className="konto-mitteilung-name">Alle Fächer</span>
                    <Segment
                      size="sm"
                      aria-labelledby={alleId}
                      value={a.alle === null ? "wie-alle" : a.alle ? "an" : "aus"}
                      disabled={busy !== null}
                      options={ALLE_WAHLEN}
                      onChange={(wert) => void aendern({ art: a.art, fach: null, wert })}
                    />
                    {a.alle === null && <span className="konto-nebentext konto-mitteilung-hinweis">Noch nicht festgelegt. Bis dahin gilt, was in jedem Fach eingestellt ist.</span>}
                  </div>
                  {faecher.map((f) => {
                    const id = `konto-mitteilung-${a.art}-${f.fach}`;
                    return (
                      <div key={f.fach} className="konto-mitteilung-zeile">
                        <span id={id} className="konto-mitteilung-name">{f.name}</span>
                        <Segment
                          size="sm"
                          aria-labelledby={id}
                          value={a.faecher[f.fach]!}
                          disabled={busy !== null}
                          options={FACH_WAHLEN}
                          onChange={(wert) => void aendern({ art: a.art, fach: f.fach, wert })}
                        />
                      </div>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
