// „Mein Konto“ → Einstellungen für alle Fächer (Plan einheitliche Anmeldung, Paket 17.5): Tastenfeld, Schriften, Formeln in der Werkstatt und Ton der
// Musik-Welt. Dieselbe Tabelle wie die Mitteilungen (KontoFachTabelle.tsx): je Einstellung eine Wahl für alle Fächer, darunter eingeklappt je Fach
// „wie alle Fächer“ oder ein eigener Wert. Solange für alle Fächer nichts festgelegt ist, ist keine Wahl markiert; der Nebentext nennt die
// Einstellung im antwortenden Fach.
// Spricht mit GET/PUT /api/konto/einstellungen (kern/server/konto/routen.ts). Ohne gemeinsames Konto (404) zeigt der Abschnitt nichts.
// Nach einer Änderung übernimmt dieses Fach die neuen Werte sofort (globalePrefs.ts, meldeKontoWerte); die anderen Fächer beim nächsten Laden.
import { useEffect, useState } from "react";
import { apiRequest, errorMessage } from "@app/src/api";
import { ApiError } from "../api-basis";
import { FELD_DER_EINSTELLUNG, type KontoEinstellungAenderung, type KontoEinstellungen as Lage, type PersonEinstellung } from "../shared/person-einstellung-types";
import { Segment } from "./controls";
import { aufzaehlung } from "../shared/aufzaehlung";
import { KontoFachTabelle, type FachTabellenZeile } from "./KontoFachTabelle";
import { meldeKontoWerte } from "./globalePrefs";

/** wirksame Werte dieses Fachs an die Einstellungen auf diesem Gerät melden (Feldnamen wie am User) */
function melde(lage: Lage) {
  const werte: Record<string, string> = {};
  for (const [s, wert] of Object.entries(lage.hier.werte) as [PersonEinstellung, string][]) werte[FELD_DER_EINSTELLUNG[s]] = wert;
  meldeKontoWerte({ werte, global: lage.hier.global.map((s) => FELD_DER_EINSTELLUNG[s]) });
}

/** Texte des Abschnitts: Kinder in Du-Form, Lehrkräfte ohne Anrede (rein, für Tests) */
export const einstellungenTexte = (student: boolean) => (student ? {
  einleitung: "Was du hier wählst, gilt in allen deinen Fächern und auf allen Geräten.",
  offen: "Solange du eine Einstellung hier nicht änderst, gilt in jedem Fach dessen eigene Wahl.",
  ohneKonto: (faecher: string) => `Für ${faecher} gilt das noch nicht. Dort stellst du es im Fach unter „Einstellungen“ ein.`,
} : {
  einleitung: "Die Wahl hier gilt in allen eigenen Fächern und auf allen Geräten.",
  offen: "Ohne Wahl an dieser Stelle gilt in jedem Fach dessen eigene Einstellung.",
  ohneKonto: (faecher: string) => `Für ${faecher} gilt das noch nicht. Dort steht die Wahl im Fach unter „Einstellungen“.`,
});

export function KontoEinstellungen({ student }: { student: boolean }) {
  const texte = einstellungenTexte(student);
  const [lage, setLage] = useState<Lage | null>(null);
  const [fehlt, setFehlt] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    apiRequest<Lage>("GET", "/api/konto/einstellungen").then(
      (l) => { if (alive) setLage(l); },
      (err) => { if (!alive) return; if (err instanceof ApiError && err.status === 404) setFehlt(true); else setError(errorMessage(err)); },
    );
    return () => { alive = false; };
  }, []);

  async function aendern(body: KontoEinstellungAenderung) {
    setBusy(true);
    setError(null);
    try {
      const neu = await apiRequest<Lage>("PUT", "/api/konto/einstellungen", body);
      setLage(neu);
      melde(neu);
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  if (fehlt || (!lage && !error) || (lage && !lage.zeilen.length)) return null;
  const nochOffen = !!lage?.zeilen.some((z) => z.alle === null);
  return (
    <section aria-labelledby="konto-einstellungen-titel" className="konto-mitteilungen konto-einstellungen">
      <h2 id="konto-einstellungen-titel" className="konto-titel">Einstellungen</h2>
      <p className="konto-text">
        {texte.einleitung}{nochOffen && ` ${texte.offen}`}
      </p>
      {lage && lage.ohneKonto.length > 0 && (
        <p className="konto-text konto-nebentext">
          {texte.ohneKonto(aufzaehlung(lage.ohneKonto.map((f) => f.name)))}
        </p>
      )}
      {error && <p className="report-problem" role="alert">{error}</p>}
      {lage && (
        <KontoFachTabelle
          idPraefix="konto-einstellung"
          zeilen={lage.zeilen.map((z): FachTabellenZeile => {
            const faecherDerZeile = lage.faecher.filter((f) => z.faecher[f.fach] !== null && z.faecher[f.fach] !== undefined);
            const nurEines = faecherDerZeile.length === 1;
            const optionen = z.werte.map((w) => ({ value: w.value, label: w.label }));
            // Solange für alle Fächer nichts festgelegt ist, ist keine Wahl markiert: Sonst ließe sich der gerade gezeigte Wert nicht anklicken
            // (ein Klick auf die markierte Wahl ändert nichts) und damit nicht für alle Fächer festlegen. Gibt es die Einstellung nur in einem Fach,
            // gibt es nichts für andere festzulegen: Dort ist der gerade geltende Wert markiert.
            const gilt = z.alle === null ? (z.werte.find((w) => w.value === z.standard)?.label ?? z.standard) : null;
            const hinweise = [
              nurEines && lage.faecher.length > 1 ? `Gilt nur in ${faecherDerZeile[0]!.name}.` : null,
              gilt !== null && nurEines ? `Jetzt: ${gilt}.` : gilt !== null ? `Noch nicht für alle Fächer festgelegt. Hier gilt gerade „${gilt}“.` : null,
              z.schluessel === "ton" ? "Ein Gerät, auf dem der Ton in der Musik-Welt umgestellt wurde, behält diese Wahl." : null,
            ].filter(Boolean);
            return {
              key: z.schluessel,
              titel: z.label,
              hinweis: hinweise.length ? hinweise.join(" ") : undefined,
              alle: (titelId) => (
                <Segment
                  size="sm"
                  wide
                  className="konto-einstellung-alle"
                  aria-labelledby={titelId}
                  value={z.alle ?? (nurEines ? z.standard : null)}
                  disabled={busy}
                  options={optionen}
                  onChange={(wert) => void aendern({ schluessel: z.schluessel, fach: null, wert })}
                />
              ),
              faecher: faecherDerZeile.map((f) => ({
                fach: f.fach,
                name: f.name,
                abweichend: z.faecher[f.fach] !== "wie-alle",
                wahl: (labelledBy: string) => (
                  <Segment
                    size="sm"
                    wide
                    className="konto-einstellung-wahl"
                    aria-labelledby={labelledBy}
                    value={z.faecher[f.fach]!}
                    disabled={busy}
                    options={[{ value: "wie-alle", label: "wie alle Fächer" }, ...optionen]}
                    onChange={(wert) => void aendern({ schluessel: z.schluessel, fach: f.fach, wert })}
                  />
                ),
              })),
            };
          })}
        />
      )}
    </section>
  );
}
