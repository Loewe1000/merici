// „Mein Konto“ → Benachrichtigungen für alle Fächer (Plan einheitliche Anmeldung, Paket 16, Ergänzung): je Art ganz links „In allen Fächern“,
// daneben je Fach „wie alle“, „an“ oder „aus“. Gilt für die Person auf allen Geräten; ob ein Gerät überhaupt Mitteilungen bekommt, stellt man
// auf dem Gerät ein (Benachrichtigungen im Fach oder Startseite der Merici-App). Spricht mit GET/PUT /api/mail/konto
// (kern/server/mail/routes.ts). Ohne gemeinsames Konto (404) zeigt der Abschnitt nichts. Nur Fächer mit Konto-Sitzung stehen in der Liste;
// für die übrigen Fächer der Person steht ein Hinweis, dass dort die Einstellung im Fach gilt.
import { useEffect, useState } from "react";
import { apiRequest, errorMessage } from "@app/src/api";
import { ApiError } from "../api-basis";
import type { KontoBenachrichtigungAenderung, KontoBenachrichtigungen as Liste, PushFachWahl } from "../shared/mail-types";
import { Segment, Toggle } from "./controls";

const WAHLEN: { value: PushFachWahl; label: string }[] = [
  { value: "wie-alle", label: "wie alle" },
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
      <h2 id="konto-mitteilungen-titel" className="konto-titel">Benachrichtigungen</h2>
      <p className="konto-text">
        Mitteilungen stellst du hier für alle Fächer zusammen ein. Je Fach kannst du davon abweichen. Das gilt auf allen deinen Geräten.
        Ob ein Gerät Mitteilungen bekommt, schaltest du auf dem Gerät selbst ein.
      </p>
      {liste && liste.ohneKonto.length > 0 && (
        <p className="konto-text muted small-print">
          {liste.ohneKonto.length === 1
            ? `Für ${liste.ohneKonto[0]!.name} gilt das noch nicht. Dort stellst du Mitteilungen in den Benachrichtigungen des Fachs ein.`
            : `Für ${aufzaehlung(liste.ohneKonto.map((f) => f.name))} gilt das noch nicht. Dort stellst du Mitteilungen in den Benachrichtigungen des jeweiligen Fachs ein.`}
        </p>
      )}
      {error && <p className="report-problem" role="alert">{error}</p>}
      {liste && (
        <ul className="konto-mitteilungen-liste">
          {liste.arten.map((a) => (
            <li key={a.art} className="konto-mitteilung">
              <strong className="konto-mitteilung-art">{a.label}</strong>
              <Toggle
                checked={a.alle === true}
                disabled={busy !== null}
                label="In allen Fächern"
                hint={a.alle === null ? "Noch nicht festgelegt. Bis dahin gilt die Einstellung im Fach." : undefined}
                onChange={(on) => void aendern({ art: a.art, fach: null, wert: on ? "an" : "aus" })}
              />
              <div className="konto-mitteilung-faecher">
                {liste.faecher.map((f) => {
                  const wahl = a.faecher[f.fach];
                  if (wahl === null || wahl === undefined) return null;
                  const id = `konto-mitteilung-${a.art}-${f.fach}`;
                  return (
                    <div key={f.fach} className="konto-mitteilung-fach">
                      <span id={id} className="konto-mitteilung-name">{f.name}</span>
                      <Segment
                        size="sm"
                        aria-labelledby={id}
                        value={wahl}
                        disabled={busy !== null}
                        options={WAHLEN}
                        onChange={(wert) => void aendern({ art: a.art, fach: f.fach, wert })}
                      />
                    </div>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
