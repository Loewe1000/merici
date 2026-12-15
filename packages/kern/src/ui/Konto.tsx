// „Mein Konto“ (#/konto, Kontomenü von Kindern und Lehrkräften): Fächer, in denen ich ein Konto habe, und „Überall abmelden“.
// Spricht mit /api/konto/me und /api/konto/abmelden-ueberall, der Abschnitt „Mitteilungen“ mit /api/mail/konto (kern/server/konto/routen.ts). Ohne laufende Konto-Schicht zeigt die
// Seite nur das aktuelle Fach und „Abmelden“ ist das gewohnte Abmelden.
import { useCallback, useEffect, useState } from "react";
import { Check, LogOut } from "lucide-react";
import type { User } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { abmeldenUeberall, kontoMeLaden, kontoUebersichtAktiv } from "./../api-basis";
import { fachName, type KontoMe } from "../shared/konto-types";
import { profil } from "../shared/profil";
import { ErrorBox, Loading } from "./common";
import { PageHead } from "./layout";
import { KontoAntrag } from "./KontoAntrag";
import { KlassenleitungMeinKonto } from "./KlassenleitungMeinKonto";
import { KontoBenachrichtigungen } from "./KontoBenachrichtigungen";
import "./konto.css";

export function KontoSeite({ user, onLoggedOut }: { user: User; onLoggedOut?: () => void }) {
  const [me, setMe] = useState<KontoMe | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // „Überall abmelden“ ist folgenreicher (alle Fächer, alle Geräte): erst nach einer kurzen Rückfrage
  const [frageUeberall, setFrageUeberall] = useState(false);
  const laden = useCallback(async () => {
    setError(null);
    try { setMe(await kontoMeLaden()); } catch (err) { setError(errorMessage(err)); }
  }, []);
  useEffect(() => { void laden(); }, [laden]);

  async function ueberallAbmelden() {
    setBusy(true);
    setError(null);
    try {
      // Mitteilungen dieses Geräts zuerst abmelden (geteiltes iPad), dann alle Konto-Sitzungen der Person beenden
      await (await import("../push")).forgetPushDevice();
      await abmeldenUeberall();
      window.location.hash = "#/";
      onLoggedOut?.();
      window.location.reload();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }
  async function hierAbmelden() {
    setBusy(true);
    try { await api.logout(); window.location.hash = "#/"; window.location.reload(); } catch (err) { setError(errorMessage(err)); setBusy(false); }
  }

  const kid = user.role === "student";
  const faecher = me?.faecher.length ? me.faecher : [{ fach: profil.fach.toLowerCase(), rolle: user.role === "teacher" ? "teacher" as const : "student" as const, hier: true, pfad: "./" }];
  const mehrere = !!me?.schicht && me.sitzungAn;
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
  // Abmelden: Fächer, in denen die Person nach „Nur hier“ angemeldet bleibt
  const andere = me ? me.faecher.filter((f) => !f.hier).sort((a, b) => rang(a.fach) - rang(b.fach)).map((f) => fachName(f.fach)) : [];
  // Name des Fachs für Kinder („Mathe“), nie der technische App-Name
  const hierName = me?.faecher.find((f) => f.hier) ? fachName(me.faecher.find((f) => f.hier)!.fach) : profil.fach;
  const liste = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} und ${l[l.length - 1]}` : l[0] ?? "");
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
            {/* Antrag nur mit Konto-Person in diesem Fach (sonst endet er beim Server mit 403, z. B. beim lokalen Notfall-Admin); Admins verbinden selbst in der Verwaltung */}
            {user.role === "teacher" && !user.isAdmin && me.schicht && me.faecher.some((f) => f.hier) && <KontoAntrag eigenesFach={me.faecher.find((f) => f.hier)!.fach} />}
            {user.role === "teacher" && me.schicht && me.sitzungAn && kontoUebersichtAktiv() && <KlassenleitungMeinKonto admin={!!user.isAdmin} />}
            <section className="konto-aktionen" aria-labelledby="konto-abmelden-titel">
              <h2 id="konto-abmelden-titel" className="konto-titel">Abmelden</h2>
              {mehrere ? (
                <ul className="konto-abmelden">
                  <li>
                    <button type="button" className="button small secondary" disabled={busy} onClick={() => void hierAbmelden()}>
                      <LogOut size={18} aria-hidden="true" /> Aus {hierName} abmelden
                    </button>
                    <p className="konto-text">{andere.length > 0 ? `Du bleibst in ${liste(andere)} angemeldet.` : `Du wirst nur in ${hierName} abgemeldet.`}</p>
                  </li>
                  <li>
                    <button type="button" className="button small secondary konto-ueberall" disabled={busy || frageUeberall} onClick={() => setFrageUeberall(true)}>
                      <LogOut size={18} aria-hidden="true" /> Überall abmelden
                    </button>
                    {frageUeberall ? (
                      <div className="konto-abmelden-frage" role="group" aria-label="Überall abmelden">
                        <span className="konto-text" style={{ margin: 0 }}>In allen Fächern und auf allen Geräten abmelden?</span>
                        <button type="button" className="button small primary" disabled={busy} onClick={() => void ueberallAbmelden()}>{busy ? "Einen Moment …" : "Ja, überall"}</button>
                        <button type="button" className="button small secondary" disabled={busy} onClick={() => setFrageUeberall(false)}>Nein</button>
                      </div>
                    ) : (
                      <p className="konto-text">Du bist danach in allen Fächern abgemeldet, auch auf anderen Geräten.</p>
                    )}
                  </li>
                </ul>
              ) : (
                <button type="button" className="button small secondary" disabled={busy} onClick={() => void hierAbmelden()}>
                  <LogOut size={18} aria-hidden="true" /> {busy ? "Einen Moment …" : "Abmelden"}
                </button>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
