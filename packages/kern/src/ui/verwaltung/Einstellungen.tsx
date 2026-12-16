// Verwaltung → „Einstellungen“ (Paket 17.3): Schuleinstellungen für alle Fächer. Abschnitte Schulkalender (Ferien), Mitteilungen und
// E-Mails (je Art ein Schalter für alle Fächer, darunter eingeklappt die Abweichungen je Fach wie in „Mein Konto“: „wie alle Fächer“, „an“, „aus“),
// Jeder Abschnitt ist ein Reiter mit eigener Adresse (#/einstellungen/<teil>), weil der Kalender sonst alles andere nach unten schiebt.
// Anmeldung (Schulname der Anmeldeseite; nur lesend: Anbieter aus der Umgebung, Klassengruppen, freigeschaltete Adressen der Codes je Fach) und Betrieb (Version).
// Plattform-Admins sehen und ändern alles; Fach-Admins sehen nur die Mitteilungen und E-Mails und ändern dort die Abweichungen ihrer Fächer.
// Die Code-Adressen stehen hier als eigene kleine Tabelle über alle Fächer, nicht über AdminCodeIps: Das ist ein Bearbeiten-Formular für ein Fach
// (mit eigener Adresse und Speichern) und ließe sich nur lesend und je Fach schlecht wiederverwenden. Bearbeitet werden sie weiter im Fach unter „Anmeldung“.
// Server: /api/verwaltung/einstellungen (konto/einstellungen-routen.ts).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { errorMessage } from "@app/src/api";
import { fachName } from "../../shared/konto-types";
import type { SchulEinstellungen, StandardFachWahl, StandardZeile } from "../../shared/verwaltung-types";
import { AdminFerien, type FerienQuelle } from "../AdminFerien";
import { Schulname, type SchulnameQuelle } from "../AdminSchool";
import { AdminVersion } from "../AdminVersion";
import { ErrorBox, Loading } from "../common";
import { Segment, Toggle } from "../controls";
import { Tabs } from "../layout";
import { EINSTELLUNGS_TEILE, verwaltungHref, type EinstellungsTeil } from "./adressen";
import { einstellungenApi, VERWALTUNG_VERSION_QUELLE } from "./quelle";
import "../konto.css";
import "../roles.css";

const FACH_WAHLEN: { value: StandardFachWahl; label: string }[] = [
  { value: "wie-alle", label: "wie alle Fächer" },
  { value: "an", label: "an" },
  { value: "aus", label: "aus" },
];

/** Wann etwas kommt, je Art (Arten aus server/mail/prefs.ts); eine Art ohne Eintrag steht ohne diese Zeile da */
const ANLASS: Record<string, string> = {
  meldungen: "Zum Beispiel, wenn ein Kind einen Fehler in einer Aufgabe meldet.",
  duelle: "Zum Beispiel, wenn eine andere Klasse zu einem Duell einlädt oder zusagt.",
  duellverlauf: "Wenn ein Duell beginnt und wenn das Ergebnis feststeht.",
};

const TEIL_NAME: Record<EinstellungsTeil, string> = { kalender: "Schulkalender", mitteilungen: "Mitteilungen", email: "E-Mails", anmeldung: "Anmeldung", betrieb: "Betrieb" };

/** Reiter, die die Person sieht: Fach-Admins nur Mitteilungen und E-Mails (rein, für Tests) */
export const einstellungsTeile = (d: Pick<SchulEinstellungen, "plattformAdmin" | "schulname" | "ferien" | "anmeldung">): EinstellungsTeil[] =>
  EINSTELLUNGS_TEILE.filter((t) => t === "kalender" ? !!d.ferien : t === "anmeldung" ? !!d.anmeldung || !!d.schulname : t === "betrieb" ? d.plattformAdmin : true);

type Tabelle = "mitteilungen-standard" | "email-standard";

/** Eine Tabelle der Standards (Art × alle Fächer und je Fach), dieselbe Gestalt wie „Mitteilungen“ in „Mein Konto“ */
function StandardTabelle({ titel, text, kinder, schluessel, zeilen, daten, busy, gespeichert, aendern }: {
  titel: string; text: string;
  /** warum die Arten der Kinder fehlen, am Ende der Liste */
  kinder: string; schluessel: Tabelle; zeilen: StandardZeile[]; daten: SchulEinstellungen; busy: boolean;
  /** Art, deren Änderung gerade gespeichert wurde */
  gespeichert: string | null;
  aendern: (schluessel: Tabelle, fach: string | null, art: string, wahl: StandardFachWahl) => void;
}) {
  const faecher = daten.plattformAdmin ? daten.faecher : daten.bearbeitbar;
  // Fach-Admins ändern nur ihr Fach: Der Wert für alle Fächer steht als Text da (kein Schalter, der nichts tut), bei einem einzigen Fach sitzt die Wahl im Kopf
  const einFach = !daten.plattformAdmin && faecher.length === 1 ? faecher[0]! : null;
  const fachWahl = (z: StandardZeile, f: string, beschriftung: { "aria-labelledby"?: string; "aria-label"?: string }) => (
    <Segment
      size="sm" className="konto-mitteilung-wahl" {...beschriftung}
      value={z.faecher[f] ?? "wie-alle"} disabled={busy || !daten.bearbeitbar.includes(f)} options={FACH_WAHLEN}
      onChange={(wahl) => aendern(schluessel, f, z.art, wahl)}
    />
  );
  return (
    <section className="section" aria-labelledby={`vw-${schluessel}`}>
      {/* Der aktive Reiter nennt den Abschnitt schon sichtbar */}
      <h2 id={`vw-${schluessel}`} className="visually-hidden">{titel}</h2>
      <ul className="vw-regeln">
        <li>{text} {daten.plattformAdmin ? "Ein Schalter gilt für alle Fächer und wirkt sofort." : "Änderungen wirken sofort."}</li>
        <li>Wer in „Mein Konto“ oder im Fach selbst gewählt hat, behält seine Wahl.</li>
      </ul>
      <ul className="konto-mitteilungen-liste">
        {zeilen.map((z) => {
          const an = z.alle ?? z.code;
          const titelId = `vw-${schluessel}-${z.art}`;
          const abweichend = faecher.filter((f) => z.faecher[f] && z.faecher[f] !== "wie-alle");
          return (
            <li key={z.art} className="konto-mitteilung">
              <div className="konto-mitteilung-kopf">
                <span className="konto-mitteilung-text">
                  <h3 id={titelId} className="konto-mitteilung-art">{z.label}</h3>
                  {ANLASS[z.art] && <span className="konto-nebentext">{ANLASS[z.art]}</span>}
                  <span className="konto-nebentext">
                    Für {z.fuer}. {!daten.plattformAdmin ? `Schulweit: ${an ? "an" : "aus"}.` : z.alle === null ? `Solange nichts festgelegt ist: ${z.code ? "an" : "aus"}.` : "Für alle Fächer festgelegt."}
                    {z.alle !== null && daten.plattformAdmin && (
                      <> <button type="button" className="link-button small" disabled={busy} onClick={() => aendern(schluessel, null, z.art, "wie-alle")}>Festlegung aufheben</button></>
                    )}
                  </span>
                </span>
                {gespeichert === z.art && <span className="vw-gespeichert" role="status"><Check size={16} aria-hidden="true" /> Gespeichert</span>}
                {einFach && fachWahl(z, einFach, { "aria-label": `${z.label}, ${fachName(einFach)}` })}
                {daten.plattformAdmin && <Toggle
                  className="konto-mitteilung-schalter"
                  checked={an}
                  disabled={busy}
                  label={<><span className="visually-hidden">{z.label}, alle Fächer: </span>{an ? "an" : "aus"}</>}
                  onChange={(wert) => aendern(schluessel, null, z.art, wert ? "an" : "aus")}
                />}
              </div>
              {faecher.length > 0 && !einFach && (
                <details className="ka-sogehts konto-abweichen" open={!daten.plattformAdmin}>
                  <summary>
                    Je Fach
                    {abweichend.length > 0
                      ? <span className="rl-implicit rl-admin" title={abweichend.map(fachName).join(", ")}>{abweichend.length === 1 ? `${fachName(abweichend[0]!)} abweichend` : `${abweichend.length} Fächer abweichend`}</span>
                      : <span className="konto-nebentext">alle gleich</span>}
                  </summary>
                  <p className="konto-nebentext vw-je-fach">„wie alle Fächer“ folgt {daten.plattformAdmin ? "dem Schalter oben" : "der Einstellung für die ganze Schule"}, „an“ und „aus“ gelten nur in diesem Fach.</p>
                  <div className="konto-mitteilung-tabelle">
                    {faecher.map((f) => {
                      const id = `${titelId}-${f}`;
                      return (
                        <div key={f} className="konto-mitteilung-zeile">
                          <span id={id} className="konto-mitteilung-name">{fachName(f)}</span>
                          {fachWahl(z, f, { "aria-labelledby": `${titelId} ${id}` })}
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
      <p className="muted vw-kinder-hinweis">{kinder}</p>
    </section>
  );
}

function Anmeldung({ daten }: { daten: SchulEinstellungen }) {
  const a = daten.anmeldung;
  if (!a) return null;
  return (
    <section className="section" aria-labelledby="vw-anmeldung">
      <h2 id="vw-anmeldung" className="section-title">Anmeldeanbieter und Anmeldecodes</h2>
      <p className="muted">Nur zum Lesen. Diese Werte stehen in der Einstellung des Servers (.env) oder werden je Fach unter „Anmeldung“ gepflegt.</p>
      <div className="vw-karte">
      <dl className="vw-rechte">
        <dt>Anmeldeanbieter</dt>
        <dd>{a.anbieter.adresse ? `${a.anbieter.adresse}${a.anbieter.eingerichtet ? "" : " (unvollständig eingerichtet)"}` : "keiner in der Einstellung des Servers"}</dd>
        {a.anbieter.beschriftung && <><dt>Beschriftung</dt><dd>{a.anbieter.beschriftung}</dd></>}
        <dt>Klassengruppen</dt>
        <dd><code>{a.klassengruppen.muster}</code>{a.klassengruppen.standard ? " (Standard)" : ""}</dd>
      </dl>
      </div>
      {daten.codeIps && (
        <div className="vw-karte">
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
        </div>
      )}
    </section>
  );
}

export function EinstellungenSeite({ teil }: { teil?: EinstellungsTeil } = {}) {
  const [daten, setDaten] = useState<SchulEinstellungen | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [gespeichert, setGespeichert] = useState<string | null>(null);

  const laden = useCallback(async () => {
    setFehler(null);
    try { setDaten(await einstellungenApi.laden()); } catch (err) { setFehler(errorMessage(err)); }
  }, []);
  useEffect(() => { void laden(); }, [laden]);

  const aendern = useCallback((schluessel: Tabelle, fach: string | null, art: string, wahl: StandardFachWahl) => {
    setBusy(true);
    setFehler(null);
    setGespeichert(null);
    einstellungenApi.aendern({ schluessel, fach, art, wahl })
      .then((d) => { setDaten(d); setGespeichert(`${schluessel}|${art}`); }, (err: unknown) => setFehler(errorMessage(err)))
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
  const teile = einstellungsTeile(daten);
  const aktiv = teil && teile.includes(teil) ? teil : teile[0]!;
  const tabelle = { daten, busy, aendern };
  const art = (schluessel: Tabelle) => (gespeichert?.startsWith(`${schluessel}|`) ? gespeichert.slice(schluessel.length + 1) : null);
  return (
    <div className="konto-seite vw-einstellungen">
      <Tabs label="Bereiche der Einstellungen" current={aktiv} items={teile.map((t) => ({ id: t, label: TEIL_NAME[t], href: verwaltungHref.einstellungen(t) }))} />
      {!daten.plattformAdmin && (
        <p className="muted">Als Fach-Admin stellen Sie hier ein, was in {daten.bearbeitbar.length === 0 ? "Ihren Fächern" : daten.bearbeitbar.map(fachName).join(", ")} von der Einstellung für alle Fächer abweicht.</p>
      )}
      {fehler && <ErrorBox message={fehler} />}
      {aktiv === "kalender" && daten.ferien && (
        <section className="section" aria-labelledby="vw-kalender">
          <h2 id="vw-kalender" className="section-title">Schulkalender</h2>
          <AdminFerien quelle={ferien} />
        </section>
      )}
      {aktiv === "mitteilungen" && (
        <StandardTabelle {...tabelle} titel="Mitteilungen" schluessel="mitteilungen-standard" zeilen={daten.mitteilungen} gespeichert={art("mitteilungen-standard")}
          text="Mitteilungen erscheinen auf den Geräten, auf denen sie eingeschaltet sind."
          kinder="Mitteilungen an Kinder schalten nur die Kinder selbst ein, jedes in „Mein Konto“. Deshalb fehlen ihre Arten hier." />
      )}
      {aktiv === "email" && (
        <StandardTabelle {...tabelle} titel="E-Mails" schluessel="email-standard" zeilen={daten.email} gespeichert={art("email-standard")}
          text="E-Mails gehen an die IServ-Adresse von Lehrkräften."
          kinder="E-Mails an Kinder schalten nur die Kinder selbst ein, jedes in „Mein Konto“. Deshalb fehlen ihre Arten hier." />
      )}
      {/* Der Name steht auf der Anmeldeseite aller Fächer, deshalb gehört er hierher statt in einen eigenen Reiter mit einem einzigen Feld */}
      {aktiv === "anmeldung" && schulname && (
        <section className="section" aria-labelledby="vw-schulname">
          <h2 id="vw-schulname" className="section-title">Schulname</h2>
          <div className="vw-karte"><Schulname quelle={schulname} /></div>
        </section>
      )}
      {aktiv === "anmeldung" && <Anmeldung daten={daten} />}
      {aktiv === "betrieb" && (
        <section className="section" aria-labelledby="vw-betrieb">
          <h2 id="vw-betrieb" className="section-title">Betrieb</h2>
          <AdminVersion quelle={VERWALTUNG_VERSION_QUELLE} />
        </section>
      )}
    </div>
  );
}
