// „Abmelden“ (dieser Browser, alle Fächer) und „Überall abmelden“ (alle Geräte) im Kontomenü von Kindern und Lehrkräften (Paket 19). Der zweite Eintrag
// erscheint nur mit Konto-Sitzung und Konto-Person (ohne sie gäbe es nichts auf anderen Geräten zu beenden) und fragt vorher nach (frageUeberall).
import { useEffect, useState } from "react";
import { LogOut, MonitorSmartphone } from "lucide-react";
import { errorMessage } from "@app/src/api";
import { kontoMeLaden, kontoSitzungAktiv } from "../api-basis";
import { frageUeberall, iservText } from "../leerlauf/leerlauf-kern.mjs";
import "../leerlauf/leerlauf.css";
import type { KontoMe } from "../shared/konto-types";
import { MenuItem } from "./layout";
import "./konto.css";

/** Abmelden der App: ohne Wert dieser Browser, mit true alle Geräte (lehnt ab, wenn es nicht geklappt hat) */
export type Abmelder = (ueberall?: boolean) => Promise<void>;

/** Gibt es „Überall abmelden“? Nur mit laufender Konto-Schicht, Konto-Sitzung und Konto-Person (sonst setzt der Server keine Marke) */
export const kannUeberall = (me: Pick<KontoMe, "schicht" | "sitzungAn" | "faecher"> | null): boolean => !!me?.schicht && me.sitzungAn && me.faecher.length > 0;

export function AbmeldenEintraege({ onLogout, close, lehrkraft = false }: { onLogout: Abmelder; close: () => void; lehrkraft?: boolean }) {
  const [ueberall, setUeberall] = useState(false);
  const [iserv, setIserv] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  useEffect(() => {
    if (!kontoSitzungAktiv()) return;
    let weg = false;
    kontoMeLaden().then((me) => { if (!weg) { setUeberall(kannUeberall(me)); setIserv(!!me.iservBleibt); } }).catch(() => undefined);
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
      {/* vom Rest des Menüs abgesetzt, nur mit Konto-Sitzung (sonst bleibt das Menü, wie es war) */}
      {kontoSitzungAktiv() && <hr className="menu-sep" />}
      <MenuItem icon={<LogOut size={18} />} label={busy ? "Einen Moment …" : "Abmelden"} disabled={busy} onClick={() => los(false)} />
      {ueberall && (
        <span className="konto-menue-ueberall">
          <MenuItem icon={<MonitorSmartphone size={18} />} label="Überall abmelden" danger disabled={busy} onClick={() => { setFehler(null); void frageUeberall(document, { lehrkraft, iserv }).then((ja) => { if (ja) los(true); }); }} />
        </span>
      )}
      {fehler && <p className="konto-menue-text" role="alert">{fehler}</p>}
      {/* bleibt auch im Menü: „Abmelden“ fragt nicht nach, sonst stünde der Hinweis fürs geteilte Gerät nirgends auf diesem Weg */}
      {iserv && kontoSitzungAktiv() && <><hr className="menu-sep" /><p className="konto-menue-text konto-menue-iserv muted">{iservText(lehrkraft)}</p></>}
    </>
  );
}
