// „Abmelden“ (dieser Browser, alle Fächer) und „Überall abmelden“ (alle Geräte) im Kontomenü von Kindern und Lehrkräften (Paket 19). Der zweite Eintrag
// erscheint nur mit Konto-Sitzung und Konto-Person (ohne sie gäbe es nichts auf anderen Geräten zu beenden) und fragt im Menü kurz nach.
import { useEffect, useState } from "react";
import { LogOut, MonitorSmartphone } from "lucide-react";
import { errorMessage } from "@app/src/api";
import { kontoMeLaden, kontoSitzungAktiv } from "../api-basis";
import type { KontoMe } from "../shared/konto-types";
import { MenuItem } from "./layout";
import "./konto.css";

/** Abmelden der App: ohne Wert dieser Browser, mit true alle Geräte (lehnt ab, wenn es nicht geklappt hat) */
export type Abmelder = (ueberall?: boolean) => Promise<void>;

/** Gibt es „Überall abmelden“? Nur mit laufender Konto-Schicht, Konto-Sitzung und Konto-Person (sonst setzt der Server keine Marke) */
export const kannUeberall = (me: Pick<KontoMe, "schicht" | "sitzungAn" | "faecher"> | null): boolean => !!me?.schicht && me.sitzungAn && me.faecher.length > 0;

export function AbmeldenEintraege({ onLogout, close, lehrkraft = false }: { onLogout: Abmelder; close: () => void; lehrkraft?: boolean }) {
  const [ueberall, setUeberall] = useState(false);
  const [frage, setFrage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  useEffect(() => {
    if (!kontoSitzungAktiv()) return;
    let weg = false;
    kontoMeLaden().then((me) => { if (!weg) setUeberall(kannUeberall(me)); }).catch(() => undefined);
    return () => { weg = true; };
  }, []);
  // Mit Konto-Sitzung bleibt das Menü offen, bis es geklappt hat: Scheitert es, ist die Person weiter in allen Fächern angemeldet und muss es erfahren
  const los = (alle: boolean) => {
    if (!alle && !kontoSitzungAktiv()) { close(); void onLogout(); return; }
    setBusy(true);
    setFehler(null);
    // Danach ist das Menü weg, außer die Person bleibt nach der Rückfrage zu ungespeicherten Texten doch angemeldet
    onLogout(alle).then(() => setBusy(false), (e: unknown) => { setBusy(false); setFehler(errorMessage(e)); });
  };
  return (
    <>
      <MenuItem icon={<LogOut size={18} />} label={busy && !frage ? "Einen Moment …" : "Abmelden"} disabled={busy} onClick={() => los(false)} />
      {fehler && !frage && <div className="konto-menue-frage"><p role="alert">{fehler}</p></div>}
      {ueberall && !frage && <MenuItem icon={<MonitorSmartphone size={18} />} label="Überall abmelden" disabled={busy} onClick={() => { setFehler(null); setFrage(true); }} />}
      {ueberall && frage && (
        <div className="konto-menue-frage" role="group" aria-label="Überall abmelden">
          <p>{lehrkraft ? "Auf allen Geräten und in allen Fächern abmelden?" : "Dich auf allen Geräten und in allen Fächern abmelden?"}</p>
          {fehler && <p role="alert">{fehler}</p>}
          <button type="button" className="button small primary" disabled={busy} autoFocus onClick={() => los(true)}>{busy ? "Einen Moment …" : "Ja, überall"}</button>
          <button type="button" className="button small secondary" disabled={busy} onClick={() => { setFehler(null); setFrage(false); }}>Nein</button>
        </div>
      )}
    </>
  );
}
