// „Mein Konto“ → Mitteilungen für alle Fächer (Plan einheitliche Anmeldung, Paket 16, Ergänzung; Tabelle: KontoFachTabelle.tsx): je Art eine Karte mit EINEM Schalter
// (an/aus für alle Fächer). Abweichungen je Fach („wie alle Fächer“, „an“, „aus“) stehen eingeklappt unter „Für einzelne Fächer anders
// einstellen“ und nur, wenn es die Art in mehr als einem Fach gibt; aufgeklappt, sobald ein Fach abweicht. Solange für alle Fächer nichts
// festgelegt ist, zeigt der Schalter die Einstellung im antwortenden Fach (Server: `standard`), ein Satz je Seite erklärt das.
// Gilt für die Person auf allen Geräten; ob ein Gerät überhaupt Mitteilungen bekommt, stellt man auf dem Gerät ein (Mitteilungen und E-Mails
// im Fach oder Startseite der Merici-App). E-Mails stellt man je Fach ein: Hier stehen dafür Knöpfe je Fach (im eigenen Fach öffnet sich der
// Dialog, in den anderen „Mein Konto“ des Fachs). Kinder ohne IServ-Anmeldung bekommen keine E-Mails, das steht dann hier.
// Spricht mit GET/PUT /api/mail/konto (kern/server/mail/routes.ts). Ohne gemeinsames Konto (404) zeigt der Abschnitt nichts.
import { useEffect, useState } from "react";
import { Mail } from "lucide-react";
import { apiRequest, errorMessage } from "@app/src/api";
import { ApiError } from "../api-basis";
import type { KontoBenachrichtigungAenderung, KontoBenachrichtigungen as Liste, PushFachWahl } from "../shared/mail-types";
import { fachName } from "../shared/konto-types";
import { Segment, Toggle } from "./controls";
import { MailSettingsDialog } from "./MailSettings";
import { aufzaehlung } from "../shared/aufzaehlung";
import { KontoFachTabelle, type FachTabellenZeile } from "./KontoFachTabelle";

const FACH_WAHLEN: { value: PushFachWahl; label: string }[] = [
  { value: "wie-alle", label: "wie alle Fächer" },
  { value: "an", label: "an" },
  { value: "aus", label: "aus" },
];


export interface KontoFachVerweis { fach: string; pfad: string; hier: boolean }

export function KontoBenachrichtigungen({ faecher = [], student = false }: { faecher?: readonly KontoFachVerweis[]; student?: boolean }) {
  const [liste, setListe] = useState<Liste | null>(null);
  const [fehlt, setFehlt] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mailDialog, setMailDialog] = useState(false);

  useEffect(() => {
    let alive = true;
    apiRequest<Liste>("GET", "/api/mail/konto").then(
      (l) => { if (alive) setListe(l); },
      (err) => { if (!alive) return; if (err instanceof ApiError && err.status === 404) setFehlt(true); else setError(errorMessage(err)); },
    );
    return () => { alive = false; };
  }, []);

  /** Änderungen der Reihe nach (z. B. Abweichung zurücksetzen, dann den Schalter für alle Fächer); der letzte Stand gilt */
  async function aendern(...schritte: KontoBenachrichtigungAenderung[]) {
    setBusy(true);
    setError(null);
    try { for (const body of schritte) setListe(await apiRequest<Liste>("PUT", "/api/mail/konto", body)); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  if (fehlt || (!liste && !error) || (liste && !liste.arten.length)) return null;
  const nochOffen = !!liste?.arten.some((a) => a.alle === null);
  const sortiert = [...faecher].sort((a, b) => Number(b.hier) - Number(a.hier));
  return (
    <section aria-labelledby="konto-mitteilungen-titel" className="konto-mitteilungen">
      <h2 id="konto-mitteilungen-titel" className="konto-titel">Mitteilungen</h2>
      <p className="konto-text">
        Ein Schalter gilt für alle deine Fächer.{(liste?.faecher.length ?? 0) > 1 && " Einzelne Fächer kannst du anders einstellen."}
        {nochOffen && " Ohne deine Wahl gilt die Einstellung im Fach."}
      </p>
      {liste && liste.ohneKonto.length > 0 && (
        <p className="konto-text konto-nebentext">
          {liste.ohneKonto.length === 1
            ? `Für ${liste.ohneKonto[0]!.name} gilt das noch nicht. Dort stellst du Mitteilungen im Fach unter „Mitteilungen und E-Mails“ ein.`
            : `Für ${aufzaehlung(liste.ohneKonto.map((f) => f.name))} gilt das noch nicht. Dort stellst du Mitteilungen im jeweiligen Fach unter „Mitteilungen und E-Mails“ ein.`}
        </p>
      )}
      {error && <p className="report-problem" role="alert">{error}</p>}
      {liste && (
        <KontoFachTabelle
          idPraefix="konto-mitteilung"
          zeilen={liste.arten.map((a): FachTabellenZeile => {
            const faecherDerArt = liste.faecher.filter((f) => a.faecher[f.fach] !== null && a.faecher[f.fach] !== undefined);
            const nurEines = faecherDerArt.length === 1;
            const abweichend = faecherDerArt.filter((f) => a.faecher[f.fach] !== "wie-alle");
            const an = a.alle ?? a.standard;
            // Gibt es die Art nur in einem Fach, wirkt der Schalter dort direkt: eine alte Abweichung des Fachs wird dabei zurückgesetzt
            const umschalten = (wert: boolean) => void aendern(
              ...(nurEines && abweichend.length > 0 ? [{ art: a.art, fach: faecherDerArt[0]!.fach, wert: "wie-alle" as const }] : []),
              { art: a.art, fach: null, wert: wert ? "an" : "aus" },
            );
            const schalterAn = nurEines && abweichend.length > 0 ? a.faecher[faecherDerArt[0]!.fach] === "an" : an;
            return {
              key: a.art,
              titel: a.label,
              hinweis: nurEines && liste.faecher.length > 1 ? `Gibt es nur in ${faecherDerArt[0]!.name}.` : undefined,
              alle: () => (
                <Toggle
                  className="konto-mitteilung-schalter"
                  checked={schalterAn}
                  disabled={busy}
                  label={<><span className="visually-hidden">{a.label}: </span>{schalterAn ? "an" : "aus"}</>}
                  onChange={umschalten}
                />
              ),
              faecher: faecherDerArt.map((f) => ({
                fach: f.fach,
                name: f.name,
                abweichend: a.faecher[f.fach] !== "wie-alle",
                wahl: (labelledBy: string) => (
                  <Segment
                    size="sm"
                    className="konto-mitteilung-wahl"
                    aria-labelledby={labelledBy}
                    value={a.faecher[f.fach]!}
                    disabled={busy}
                    options={FACH_WAHLEN}
                    onChange={(wert) => void aendern({ art: a.art, fach: f.fach, wert })}
                  />
                ),
              })),
            };
          })}
        />
      )}
      {liste && (
        <div className="konto-email">
          <h3 className="konto-titel">E-Mails</h3>
          {liste.ohneIserv ? (
            <p className="konto-text">Ohne IServ gibt es keine E-Mails. Mitteilungen auf deinen Geräten gehen aber.</p>
          ) : (
            <>
              <p className="konto-text">E-Mails stellst du in jedem Fach einzeln ein{student ? ". Sie gehen an deine IServ-Adresse" : ""}.</p>
              {sortiert.length > 0 && (
                <div className="konto-email-knoepfe">
                  {sortiert.map((f) => f.hier
                    ? <button key={f.fach} type="button" className="button small secondary" onClick={() => setMailDialog(true)}><Mail size={18} aria-hidden="true" /> E-Mails in {fachName(f.fach)}</button>
                    : <a key={f.fach} className="button small secondary" href={`${f.pfad}#/konto`}><Mail size={18} aria-hidden="true" /> E-Mails in {fachName(f.fach)}</a>)}
                </div>
              )}
            </>
          )}
        </div>
      )}
      {mailDialog && <MailSettingsDialog student={student} onClose={() => setMailDialog(false)} />}
    </section>
  );
}
