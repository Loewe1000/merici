// „Mein Konto“ (#/konto, Kontomenü von Kindern und Lehrkräften): Fächer, in denen ich ein Konto habe, und „Überall abmelden“.
// Spricht nur mit /api/konto/me und /api/konto/abmelden-ueberall (kern/server/konto/routen.ts). Ohne laufende Konto-Schicht zeigt die
// Seite nur das aktuelle Fach und „Abmelden“ ist das gewohnte Abmelden.
import { useCallback, useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import type { User } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { abmeldenUeberall, kontoMeLaden, kontoUebersichtAktiv } from "./../api-basis";
import { fachName, type KontoMe } from "../shared/konto-types";
import { profil } from "../shared/profil";
import { ErrorBox, Loading } from "./common";
import { PageHead } from "./layout";
import { KontoAntrag } from "./KontoAntrag";
import { KlassenleitungMeinKonto } from "./KlassenleitungMeinKonto";
import "./konto.css";

export function KontoSeite({ user, onLoggedOut }: { user: User; onLoggedOut?: () => void }) {
  const [me, setMe] = useState<KontoMe | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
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
  const faecher = me?.faecher.length ? me.faecher : [{ fach: profil.key, rolle: user.role === "teacher" ? "teacher" as const : "student" as const, hier: true, pfad: "./" }];
  const mehrere = !!me?.schicht && me.sitzungAn;
  return (
    <main className={"page konto-seite " + (kid ? "kid-page" : "teacher-page")}>
      <PageHead title="Mein Konto" />
      <p className="muted small-print">Angemeldet als {user.name}.</p>
      {error && <ErrorBox message={error} onRetry={() => void laden()} />}
      {!me && !error && <Loading />}
      {me && (
        <>
          <h2 className="konto-titel">Deine Fächer</h2>
          <ul className="konto-faecher">
            {faecher.map((f) => (
              <li key={f.fach} className="konto-fach">
                <span className="konto-fach-name">{fachName(f.fach)}</span>
                <span className="muted small-print">{f.rolle === "teacher" ? "als Lehrkraft" : "als Schüler:in"}</span>
                {f.hier ? <span className="konto-hier">hier</span> : <a className="button ghost" href={f.pfad}>Öffnen</a>}
              </li>
            ))}
          </ul>
          {/* Antrag nur mit Konto-Person in diesem Fach (sonst endet er beim Server mit 403, z. B. beim lokalen Notfall-Admin) */}
          {user.role === "teacher" && me.schicht && me.faecher.some((f) => f.hier) && <KontoAntrag eigenesFach={me.faecher.find((f) => f.hier)!.fach} />}
          {user.role === "teacher" && me.schicht && me.sitzungAn && kontoUebersichtAktiv() && <KlassenleitungMeinKonto />}
          <div className="konto-aktionen">
            {mehrere ? (
              <>
                <button type="button" className="button primary" disabled={busy} onClick={() => void ueberallAbmelden()}>
                  <LogOut size={18} aria-hidden="true" /> {busy ? "Einen Moment …" : "Überall abmelden"}
                </button>
                <p className="muted small-print">Meldet dich in allen Fächern auf diesem Gerät und in allen Browsern ab, in denen du angemeldet bist.</p>
              </>
            ) : (
              <button type="button" className="button primary" disabled={busy} onClick={() => void hierAbmelden()}>
                <LogOut size={18} aria-hidden="true" /> {busy ? "Einen Moment …" : "Abmelden"}
              </button>
            )}
          </div>
        </>
      )}
    </main>
  );
}
