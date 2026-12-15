// Verwaltung → „Einstellungen“ (Paket 17.3): Schuleinstellungen für alle Fächer. Abschnitte Schule (Name), Schulkalender (Ferien), Mitteilungen und
// E-Mails (je Art ein Schalter für alle Fächer, darunter eingeklappt die Abweichungen je Fach wie in „Mein Konto“: „wie alle Fächer“, „an“, „aus“),
// Anmeldung (nur lesend: Anbieter aus der Umgebung, Klassengruppen, freigeschaltete Adressen der Codes je Fach) und Betrieb (Version).
// Plattform-Admins sehen und ändern alles; Fach-Admins sehen nur die Mitteilungen und E-Mails und ändern dort die Abweichungen ihrer Fächer.
// Die Code-Adressen stehen hier als eigene kleine Tabelle über alle Fächer, nicht über AdminCodeIps: Das ist ein Bearbeiten-Formular für ein Fach
// (mit eigener Adresse und Speichern) und ließe sich nur lesend und je Fach schlecht wiederverwenden. Bearbeitet werden sie weiter im Fach unter „Anmeldung“.
// Server: /api/verwaltung/einstellungen (konto/einstellungen-routen.ts).
import { useCallback, useEffect, useMemo, useState } from "react";
import { errorMessage } from "@app/src/api";
import { fachName } from "../../shared/konto-types";
import type { SchulEinstellungen, StandardFachWahl, StandardZeile } from "../../shared/verwaltung-types";
import { AdminFerien, type FerienQuelle } from "../AdminFerien";
import { Schulname, type SchulnameQuelle } from "../AdminSchool";
import { AdminVersion } from "../AdminVersion";
import { ErrorBox, Loading } from "../common";
import { Segment, Toggle } from "../controls";
import { einstellungenApi, VERWALTUNG_VERSION_QUELLE } from "./quelle";
import "../konto.css";

const FACH_WAHLEN: { value: StandardFachWahl; label: string }[] = [
  { value: "wie-alle", label: "wie alle Fächer" },
  { value: "an", label: "an" },
  { value: "aus", label: "aus" },
];

/** „Physik“, „Physik und Musik“, „Physik, Informatik und Musik“ */
const aufzaehlung = (namen: string[]) => (namen.length <= 1 ? (namen[0] ?? "") : `${namen.slice(0, -1).join(", ")} und ${namen[namen.length - 1]}`);

type Tabelle = "mitteilungen-standard" | "email-standard";

/** Eine Tabelle der Standards (Art × alle Fächer und je Fach), dieselbe Gestalt wie „Mitteilungen“ in „Mein Konto“ */
function StandardTabelle({ titel, text, schluessel, zeilen, daten, busy, aendern }: {
  titel: string; text: string; schluessel: Tabelle; zeilen: StandardZeile[]; daten: SchulEinstellungen; busy: boolean;
  aendern: (schluessel: Tabelle, fach: string | null, art: string, wahl: StandardFachWahl) => void;
}) {
  const faecher = daten.plattformAdmin ? daten.faecher : daten.bearbeitbar;
  return (
    <section className="section" aria-labelledby={`vw-${schluessel}`}>
      <h3 id={`vw-${schluessel}`} className="konto-titel">{titel}</h3>
      <p className="konto-text">{text}</p>
      <ul className="konto-mitteilungen-liste">
        {zeilen.map((z) => {
          const an = z.alle ?? z.code;
          const titelId = `vw-${schluessel}-${z.art}`;
          const abweichend = faecher.filter((f) => z.faecher[f] && z.faecher[f] !== "wie-alle");
          return (
            <li key={z.art} className="konto-mitteilung">
              <div className="konto-mitteilung-kopf">
                <span className="konto-mitteilung-text">
                  <h4 id={titelId} className="konto-mitteilung-art">{z.label}</h4>
                  <span className="konto-nebentext">
                    Für {z.fuer}. {z.alle === null ? `Vorgabe: ${z.code ? "an" : "aus"}.` : "Für alle Fächer festgelegt."}
                    {z.alle !== null && daten.plattformAdmin && (
                      <> <button type="button" className="link-button small" disabled={busy} onClick={() => aendern(schluessel, null, z.art, "wie-alle")}>Zur Vorgabe zurück</button></>
                    )}
                  </span>
                </span>
                <Toggle
                  className="konto-mitteilung-schalter"
                  checked={an}
                  disabled={busy || !daten.plattformAdmin}
                  label={<><span className="visually-hidden">{z.label}, alle Fächer: </span>{an ? "an" : "aus"}</>}
                  onChange={(wert) => aendern(schluessel, null, z.art, wert ? "an" : "aus")}
                />
              </div>
              {faecher.length > 0 && (
                <details className="ka-sogehts konto-abweichen" open={abweichend.length > 0 || !daten.plattformAdmin}>
                  <summary>
                    Für einzelne Fächer anders einstellen
                    {abweichend.length > 0 && <span className="konto-nebentext"> ({aufzaehlung(abweichend.map(fachName))} weicht ab)</span>}
                  </summary>
                  <div className="konto-mitteilung-tabelle">
                    {faecher.map((f) => {
                      const id = `${titelId}-${f}`;
                      return (
                        <div key={f} className="konto-mitteilung-zeile">
                          <span id={id} className="konto-mitteilung-name">{fachName(f)}</span>
                          <Segment
                            size="sm"
                            className="konto-mitteilung-wahl"
                            aria-labelledby={`${titelId} ${id}`}
                            value={z.faecher[f] ?? "wie-alle"}
                            disabled={busy || !daten.bearbeitbar.includes(f)}
                            options={FACH_WAHLEN}
                            onChange={(wahl) => aendern(schluessel, f, z.art, wahl)}
                          />
                        </div>
                      );
                    })}
                  </div>
                </details>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Anmeldung({ daten }: { daten: SchulEinstellungen }) {
  const a = daten.anmeldung;
  if (!a) return null;
  return (
    <section className="section" aria-labelledby="vw-anmeldung">
      <h2 id="vw-anmeldung" className="section-title">Anmeldung</h2>
      <p className="muted small-print">Nur zum Lesen. Diese Werte stehen in der Einstellung des Servers (.env) oder werden je Fach unter „Anmeldung“ gepflegt.</p>
      <dl className="vw-rechte">
        <dt>Anmeldeanbieter</dt>
        <dd>{a.anbieter.adresse ? `${a.anbieter.adresse}${a.anbieter.eingerichtet ? "" : " (unvollständig eingerichtet)"}` : "keiner in der Einstellung des Servers"}</dd>
        {a.anbieter.beschriftung && <><dt>Beschriftung</dt><dd>{a.anbieter.beschriftung}</dd></>}
        <dt>Klassengruppen</dt>
        <dd><code>{a.klassengruppen.muster}</code>{a.klassengruppen.standard ? " (Standard)" : ""}</dd>
      </dl>
      {daten.codeIps && (
        <>
          <h3 className="konto-titel">Freigeschaltete Adressen für Anmeldecodes</h3>
          <table className="vw-tabelle">
            <thead><tr><th scope="col">Fach</th><th scope="col">Adressen</th></tr></thead>
            <tbody>
              {daten.codeIps.map((f) => (
                <tr key={f.fach}>
                  <th scope="row">{fachName(f.fach)}</th>
                  <td>{f.ips === null ? <span className="muted">gerade nicht erreichbar</span> : f.ips.length === 0 ? <span className="muted">keine</span> : f.ips.join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

export function EinstellungenSeite() {
  const [daten, setDaten] = useState<SchulEinstellungen | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const laden = useCallback(async () => {
    setFehler(null);
    try { setDaten(await einstellungenApi.laden()); } catch (err) { setFehler(errorMessage(err)); }
  }, []);
  useEffect(() => { void laden(); }, [laden]);

  const aendern = useCallback((schluessel: Tabelle, fach: string | null, art: string, wahl: StandardFachWahl) => {
    setBusy(true);
    setFehler(null);
    einstellungenApi.aendern({ schluessel, fach, art, wahl })
      .then(setDaten, (err: unknown) => setFehler(errorMessage(err)))
      .finally(() => setBusy(false));
  }, []);

  const schulname = useMemo<SchulnameQuelle | null>(() => (daten?.schulname ? {
    stand: daten.schulname,
    speichern: async (wert) => { setDaten(await einstellungenApi.aendern({ schluessel: "schulname", wert })); },
  } : null), [daten?.schulname]);

  const ferien = useMemo<FerienQuelle>(() => ({
    alleFaecher: true,
    laden: async () => {
      const d = await einstellungenApi.laden();
      return d.ferien ?? { holidays: [], knownUntil: null, global: false };
    },
    vorschau: () => einstellungenApi.ferienVorschau(),
    uebernehmen: async () => {
      const d = await einstellungenApi.ferienUebernehmen();
      setDaten(d);
      const f = d.ferien ?? { holidays: [], knownUntil: null, global: true };
      return { ...f, applied: d.applied };
    },
  }), []);

  if (!daten) return fehler ? <ErrorBox message={fehler} onRetry={() => void laden()} /> : <Loading />;
  return (
    <div className="konto-seite vw-einstellungen">
      {!daten.plattformAdmin && (
        <p className="muted">Als Admin eines Fachs stellen Sie hier ein, was in Ihren Fächern von der Einstellung für alle Fächer abweicht.</p>
      )}
      {fehler && <ErrorBox message={fehler} />}
      {schulname && (
        <section className="section" aria-labelledby="vw-schule">
          <h2 id="vw-schule" className="section-title">Schule</h2>
          <Schulname quelle={schulname} />
        </section>
      )}
      {daten.ferien && (
        <section className="section" aria-labelledby="vw-kalender">
          <h2 id="vw-kalender" className="section-title">Schulkalender</h2>
          <p className="muted small-print">Die Ferien gelten für alle Fächer. Sie werden einmal für alle bei OpenHolidays abgerufen.</p>
          <AdminFerien quelle={ferien} />
        </section>
      )}
      <section className="section" aria-labelledby="vw-mitteilungen">
        <h2 id="vw-mitteilungen" className="section-title">Mitteilungen und E-Mails</h2>
        <p className="muted small-print">
          Was hier steht, gilt für alle, die selbst noch nichts gewählt haben. Wer im Fach oder in „Mein Konto“ selbst etwas einstellt, behält seine Wahl.
        </p>
        <StandardTabelle
          titel="Mitteilungen" schluessel="mitteilungen-standard" zeilen={daten.mitteilungen} daten={daten} busy={busy} aendern={aendern}
          text="Mitteilungen erscheinen auf den Geräten, auf denen Mitteilungen eingeschaltet sind."
        />
        <StandardTabelle
          titel="E-Mails" schluessel="email-standard" zeilen={daten.email} daten={daten} busy={busy} aendern={aendern}
          text="E-Mails gehen an die IServ-Adresse. E-Mails an Kinder schalten nur die Kinder selbst ein, deshalb fehlen ihre Arten hier."
        />
      </section>
      <Anmeldung daten={daten} />
      {daten.plattformAdmin && (
        <section className="section" aria-labelledby="vw-betrieb">
          <h2 id="vw-betrieb" className="section-title">Betrieb</h2>
          <AdminVersion quelle={VERWALTUNG_VERSION_QUELLE} />
        </section>
      )}
    </div>
  );
}
