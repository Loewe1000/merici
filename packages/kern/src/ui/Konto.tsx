// „Mein Konto“ (#/konto, Kontomenü von Kindern und Lehrkräften): Fächer, in denen ich ein Konto habe, „Abmelden“ (dieser
// Browser, alle Fächer) und mit Konto-Sitzung „Überall abmelden“ (alle Geräte, mit Rückfrage).
// Spricht mit /api/konto/me und /api/konto/abmelden-ueberall, der Abschnitt „Mitteilungen“ mit /api/mail/konto, „Einstellungen“ mit /api/konto/einstellungen (kern/server/konto/routen.ts). Ohne laufende Konto-Schicht zeigt die
// Seite nur das aktuelle Fach und „Abmelden“ ist das gewohnte Abmelden.
import { useCallback, useEffect, useState } from "react";
import { Check, LogOut, MonitorSmartphone } from "lucide-react";
import type { User } from "@app/src/shared/api-types";
import { errorMessage } from "@app/src/api";
import { kontoMeLaden, kontoUebersichtAktiv } from "./../api-basis";
import { fachName, type KontoMe } from "../shared/konto-types";
import { profil } from "../shared/profil";
import { ErrorBox, Loading } from "./common";
import { PageHead } from "./layout";
import { kannUeberall, type Abmelder } from "./AbmeldenEintraege";
import { KontoAntrag } from "./KontoAntrag";
import { KlassenleitungMeinKonto } from "./KlassenleitungMeinKonto";
import { KontoBenachrichtigungen } from "./KontoBenachrichtigungen";
import { KontoEinstellungen } from "./KontoEinstellungen";
import { inVerwaltung, verwaltungHref } from "./verwaltung/adressen";
import { verwaltungIch } from "./verwaltung/quelle";
import { rollenName, type FachRollen } from "../shared/verwaltung-types";
import "./konto.css";

/**
 * Rollen je Fach (Paket 17.2), nur für Lehrkräfte mit Verwaltung an der Wurzel: aus GET /api/verwaltung/ich (Rollen-Abfrage in jedem Fach).
 * Scheitert das Laden, fehlt der Abschnitt (Mein Konto bleibt bedienbar).
 */
function MeineRollen() {
  const [faecher, setFaecher] = useState<FachRollen[] | null>(null);
  useEffect(() => {
    let weg = false;
    verwaltungIch().then((ich) => { if (!weg) setFaecher(ich.faecher.filter((f) => f.status === "ok" && f.lehrkraft)); }).catch(() => undefined);
    return () => { weg = true; };
  }, []);
  if (!faecher || faecher.length === 0) return null;
  return (
    <section aria-labelledby="konto-rollen-titel">
      <h2 id="konto-rollen-titel" className="konto-titel">Rollen je Fach</h2>
      <ul className="konto-faecher">
        {faecher.map((f) => (
          <li key={f.fach} className="konto-fach">
            <span className="konto-fach-text">
              <span className="konto-fach-name">{fachName(f.fach)}</span>
              <span className="muted small-print">{f.rollen === undefined ? (f.admin ? "Fach-Admin" : "Lehrkraft") : f.rollen.length ? f.rollen.map(rollenName).join(", ") : "Lehrkraft ohne weitere Rollen"}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="konto-text">Rollen vergeben Plattform-Admins und die Admins eines Fachs in der <a href={inVerwaltung(verwaltungHref.meinZugang())}>Verwaltung</a>.</p>
    </section>
  );
}

export function KontoSeite({ user, onLogout }: { user: User; onLogout: Abmelder }) {
  const [me, setMe] = useState<KontoMe | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [abmeldeFehler, setAbmeldeFehler] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // „Überall abmelden“ ist folgenreicher (alle Geräte): erst nach einer kurzen Rückfrage
  const [frageUeberall, setFrageUeberall] = useState(false);
  const laden = useCallback(async () => {
    setError(null);
    try { setMe(await kontoMeLaden()); } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => { void laden(); }, [laden]);

  // Derselbe Weg wie im Kontomenü: offene Runden und Editoren werden vorher gesichert, persönliche Reste dieses Browsers gelöscht
  async function abmelden(ueberall: boolean) {
    setBusy(true);
    setAbmeldeFehler(null);
    try { await onLogout(ueberall); } catch (err) { setAbmeldeFehler(errorMessage(err)); }
    setBusy(false);
  }

  const kid = user.role === "student";
  const faecher = me?.faecher.length ? me.faecher : [{ fach: profil.fach.toLowerCase(), rolle: user.role === "teacher" ? "teacher" as const : "student" as const, hier: true, pfad: "./" }];
  // Nur mit Konto-Person (me.faecher nicht leer): Für ein Code-Kind ohne Konto-Person setzt „Überall abmelden“ keine Marke, eine Code-Anmeldung in einem
  // anderen Fach bliebe gültig. Dann stimmte „in allen Fächern und auf allen Geräten“ nicht, es bleibt beim Abmelden in diesem Fach.
  const mehrere = kannUeberall(me);
  // gleiche Reihenfolge wie auf der Startseite „Fach wählen“
  const REIHENFOLGE = ["mathe", "physik", "informatik", "musik"];
  const rang = (fach: string) => { const i = REIHENFOLGE.indexOf(fach); return i < 0 ? REIHENFOLGE.length : i; };
  const sortiert = [...faecher].sort((a, b) => rang(a.fach) - rang(b.fach));
  // Rolle einmal in der Kopfzeile; eine Unterzeile je Fach nur, wenn die Rollen in den Fächern voneinander abweichen
  const rollenVerschieden = new Set(faecher.map((f) => f.rolle)).size > 1;
  const rolleText = kid ? "" : ` (${user.isAdmin ? "Lehrkraft, Administration" : "Lehrkraft"})`;
  // „Noch kein Konto in“: nur Fächer, die in diesem Container laufen (FAECHER vom Server), nie eine feste Liste; ohne Angabe des Servers keine
  const ohneKonto = me?.schicht && me.faecher.length > 0 ? [...new Set(me.laufend ?? [])].filter((f) => !me.faecher.some((x) => x.fach === f)).sort((a, b) => rang(a) - rang(b)) : [];
  // Pfad eines Fachs ohne Konto aus dem Pfad eines vorhandenen Fachs („/mathe/“ wird „/musik/“); ohne erkennbares Muster kein Knopf
  const pfadVon = (fach: string) => {
    const vorlage = me?.faecher[0]?.pfad ?? "";
    return /^\/[^/]+\/$/.test(vorlage) ? `/${fach}/` : null;
  };
  return (
    <main className={"page konto-seite " + (kid ? "kid-page" : "teacher-page")}>
      <div className="konto-spalte">
        <PageHead title="Mein Konto" meta={`Angemeldet als ${user.name}${rolleText}.`} />
        {error && <ErrorBox message={error} onRetry={() => void laden()} />}
        {!me && !error && <Loading />}
        {me && (
          <>
            <section aria-labelledby="konto-faecher-titel">
              <h2 id="konto-faecher-titel" className="konto-titel">Deine Fächer</h2>
              <ul className="konto-faecher">
                {sortiert.map((f) => (
                  <li key={f.fach} className={"konto-fach" + (f.hier ? " konto-fach-hier" : "")}>
                    <span className="konto-fach-text">
                      <span className="konto-fach-name">{fachName(f.fach)}</span>
                      {rollenVerschieden && <span className="muted small-print">{f.rolle === "teacher" ? "als Lehrkraft" : "als Schüler:in"}</span>}
                    </span>
                    {f.hier
                      ? <span className="konto-hier"><Check size={16} aria-hidden="true" /> Du bist hier</span>
                      : <a className="button small secondary" href={f.pfad} aria-label={fachName(f.fach) + " öffnen"}>Öffnen</a>}
                  </li>
                ))}
              </ul>
              {ohneKonto.length > 0 && (
                <ul className="konto-faecher konto-ohne">
                  {ohneKonto.map((fach) => {
                    const pfad = pfadVon(fach);
                    return (
                      <li key={fach} className="konto-fach konto-fach-neu">
                        <span className="konto-fach-text">
                          <span className="konto-fach-name">{fachName(fach)}</span>
                          <span className="muted small-print">Das Konto entsteht, wenn du {fachName(fach)} zum ersten Mal öffnest.</span>
                        </span>
                        {pfad && <a className="button small secondary" href={pfad} aria-label={fachName(fach) + " öffnen"}>Öffnen</a>}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
            {/* Benachrichtigungen für alle Fächer (Paket 16): nur mit gemeinsamem Konto; ohne es antwortet der Server mit 404 und der Abschnitt fehlt */}
            {me.schicht && me.sitzungAn && me.faecher.some((f) => f.hier) && <KontoBenachrichtigungen faecher={sortiert} student={kid} />}
            {/* Einstellungen für alle Fächer (Paket 17.5): nur mit gemeinsamem Konto und KONTO_VERWALTUNG; sonst antwortet der Server mit 404 und der Abschnitt fehlt */}
            {me.schicht && me.sitzungAn && me.faecher.some((f) => f.hier) && <KontoEinstellungen student={kid} />}
            {/* Antrag nur mit Konto-Person in diesem Fach (sonst endet er beim Server mit 403, z. B. beim lokalen Notfall-Admin); Admins verbinden selbst in der Verwaltung */}
            {user.role === "teacher" && !user.isAdmin && me.schicht && me.faecher.some((f) => f.hier) && <KontoAntrag eigenesFach={me.faecher.find((f) => f.hier)!.fach} />}
            {user.role === "teacher" && me.schicht && me.sitzungAn && kontoUebersichtAktiv() && <KlassenleitungMeinKonto admin={!!user.isAdmin} />}
            {user.role === "teacher" && me.verwaltung && <MeineRollen />}
            {/* Verwaltung an der Wurzel (Paket 17): nur für Lehrkräfte mit Konto-Sitzung, wenn der Server sie anbietet (KONTO_VERWALTUNG) */}
            {user.role === "teacher" && me.verwaltung && (
              <section aria-labelledby="konto-verwaltung-titel">
                <h2 id="konto-verwaltung-titel" className="konto-titel">Verwaltung</h2>
                <p className="konto-text">Konten, Klassenleitung, Rollen und Übersichten über alle Fächer.</p>
                <p><a className="button small secondary" href={inVerwaltung()}>Verwaltung</a></p>
              </section>
            )}
            <section className="konto-aktionen" aria-labelledby="konto-abmelden-titel">
              <h2 id="konto-abmelden-titel" className="konto-titel">Abmelden</h2>
              {/* bei den Knöpfen, nicht oben auf der langen Seite: dort sähe man ihn nach dem Tippen nicht */}
              {abmeldeFehler && <ErrorBox message={abmeldeFehler} />}
              <ul className="konto-abmelden">
                <li>
                  <button type="button" className="button small secondary" disabled={busy} onClick={() => void abmelden(false)}>
                    <LogOut size={18} aria-hidden="true" /> {busy && !frageUeberall ? "Einen Moment …" : "Abmelden"}
                  </button>
                  {mehrere && <p className="konto-text">{kid ? "Du wirst in diesem Browser in allen Fächern abgemeldet." : "In diesem Browser, in allen Fächern."}</p>}
                </li>
                {mehrere && (
                  <li>
                    <button type="button" className="button small secondary konto-ueberall" disabled={busy || frageUeberall} onClick={() => setFrageUeberall(true)}>
                      <MonitorSmartphone size={18} aria-hidden="true" /> Überall abmelden
                    </button>
                    {frageUeberall ? (
                      <div className="konto-abmelden-frage" role="group" aria-label="Überall abmelden">
                        <span className="konto-text" style={{ margin: 0 }}>In allen Fächern und auf allen Geräten abmelden?</span>
                        <button type="button" className="button small primary" disabled={busy} onClick={() => void abmelden(true)}>{busy ? "Einen Moment …" : "Ja, überall abmelden"}</button>
                        <button type="button" className="button small secondary" disabled={busy} onClick={() => setFrageUeberall(false)}>Nein</button>
                      </div>
                    ) : (
                      <p className="konto-text">{kid ? "Auch auf allen anderen Geräten. Gut, wenn du irgendwo vergessen hast, dich abzumelden." : "Auch auf allen anderen Geräten, etwa nach einer vergessenen Abmeldung."}</p>
                    )}
                  </li>
                )}
              </ul>
              {me.iservBleibt && (
                <p className="konto-text">Deine Anmeldung bei IServ bleibt in diesem Browser bestehen. Auf einem geteilten Gerät meldest du dich deshalb auch bei IServ ab.</p>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
