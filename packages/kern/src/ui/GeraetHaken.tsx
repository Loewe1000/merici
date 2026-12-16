// Haken „Auf diesem Gerät angemeldet bleiben“ auf den Anmeldeseiten (Paket 19): nur mit Frist (KONTO_LEERLAUF_MINUTEN), nicht in der installierten App
// (dort bleibt die Anmeldung ohnehin). Anfangs nicht gesetzt; nur der Haken der Startseite kommt einmal mit (holeHaken).
import { useEffect, useState, useSyncExternalStore } from "react";
import { holeHaken, istApp } from "../leerlauf/leerlauf-kern.mjs";
import { KONFIG_GELADEN, leerlaufMinuten } from "../api-basis";
import "../leerlauf/leerlauf.css";

export function useHaken(): [boolean, (an: boolean) => void] {
  // „Zurück“ von IServ: Der Browser stellt die Seite samt gesetztem Haken wieder her, womöglich für die nächste Person. Wie die Startseite neu laden.
  useEffect(() => {
    const zurueck = (e: PageTransitionEvent) => { if (e.persisted && leerlaufMinuten() > 0) window.location.reload(); };
    window.addEventListener("pageshow", zurueck);
    return () => window.removeEventListener("pageshow", zurueck);
  }, []);
  return useState(() => { try { return holeHaken(window.sessionStorage); } catch { return false; } });
}

// Manche Anmeldeseiten stehen schon da, bevor die Konfiguration eintrifft
const konfigGeladen = (f: () => void) => { window.addEventListener(KONFIG_GELADEN, f); return () => window.removeEventListener(KONFIG_GELADEN, f); };

export function GeraetHaken({ an, setze, lehrkraft = false }: { an: boolean; setze: (an: boolean) => void; lehrkraft?: boolean }) {
  const frist = useSyncExternalStore(konfigGeladen, leerlaufMinuten, () => 0);
  if (frist <= 0 || istApp(window)) return null;
  return (
    <label className="geraet-haken">
      <input type="checkbox" checked={an} onChange={(e) => setze(e.target.checked)} />
      <span>Auf diesem Gerät angemeldet bleiben<small>{lehrkraft ? "Nur auf dem eigenen Gerät." : "Nur auf deinem eigenen Gerät."}</small></span>
    </label>
  );
}
