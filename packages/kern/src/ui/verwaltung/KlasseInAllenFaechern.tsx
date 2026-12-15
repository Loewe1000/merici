// Link „Diese Klasse in allen Fächern“ auf der Klassenseite eines Fachs (Paket 17): nur mit der Verwaltung an der Wurzel (Konto-Sitzung und
// KONTO_VERWALTUNG) und nur für die Klassenleitung dieser Klasse. Der Server ordnet die Fach-Klasse über ihren gemeinsamen Schlüssel zu
// (classes.iserv_key, Rückfall auf den nackten Namen) und nennt den Gruppenschlüssel nur, wenn die Lehrkraft die Klasse gültig aktiv leitet
// (GET /api/konto/klassenlehrkraft/fach-klasse/:classId). Das Ergebnis gilt eine Minute je Klasse, danach fragt die Seite neu.
import { useEffect, useState } from "react";
import { kontoUebersichtAktiv } from "../../api-basis";
import { klassenleitungApi } from "../../klassenleitung-api";
import { erzeugeUebersichtHref } from "../uebersicht/adressen";
import { inVerwaltung, UEBERSICHT_PRAEFIX, verwaltungZentral } from "./adressen";

const verwaltungsUebersicht = erzeugeUebersichtHref(UEBERSICHT_PRAEFIX);

/** wie lange ein Ergebnis je Klasse gilt */
export const KLASSE_MERKEN_MS = 60_000;

const gemerkt = new Map<string, { bis: number; antwort: Promise<string | null> }>();

/** Gruppenschlüssel der Klasse (gemerkt für KLASSE_MERKEN_MS, ein Fehler wird nicht gemerkt); `holen` und `jetzt` nur für Tests */
export function klassenleitungDerKlasse(classId: string, holen: (id: string) => Promise<string | null> = klassenleitungApi.fachKlasse, jetzt: number = Date.now()): Promise<string | null> {
  const alt = gemerkt.get(classId);
  if (alt && alt.bis > jetzt) return alt.antwort;
  const antwort = holen(classId).catch(() => { gemerkt.delete(classId); return null; });
  gemerkt.set(classId, { bis: jetzt + KLASSE_MERKEN_MS, antwort });
  return antwort;
}

export function KlasseInAllenFaechern({ klasseId }: { klasseId: string }) {
  const an = verwaltungZentral() && kontoUebersichtAktiv();
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => {
    setKey(null);
    if (!an) return;
    let weg = false;
    klassenleitungDerKlasse(klasseId).then((k) => { if (!weg) setKey(k); });
    return () => { weg = true; };
  }, [an, klasseId]);
  if (!an || !key) return null;
  return <a className="klasse-alle-faecher" href={inVerwaltung(verwaltungsUebersicht.klasse(key))}>Diese Klasse in allen Fächern</a>;
}
