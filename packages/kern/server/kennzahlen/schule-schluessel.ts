// Schlüssel der Mengen in den Schulzahlen (Paket 12). Das Fach rechnet mit opaken Schlüsseln je Kind (`opakerSchluessel`, nicht die users.id). Damit der
// Koordinator ein Kind in mehreren Fächern EINMAL zählen kann, schreibt die interne Route des Fachs die Schlüssel verknüpfter Kinder auf `p:<Konto-Person>`
// um; Kinder ohne Konto-Zuordnung behalten ihren opaken, fach-eigenen Schlüssel (sie lassen sich nie fächerübergreifend zusammenlegen). Die Mengen gehen nur
// über den internen Weg (Geheimnis KONTO_INTERN) und kommen nie in eine Antwort an den Browser. Rein, ohne @app und ohne Datenbank.
import type { FachFenster, FachSchule, FachSchuleKlasse } from "../../src/shared/kennzahlen.ts";

const mapKeys = <T,>(satz: Record<string, T> | undefined, neu: (k: string) => string): Record<string, T> | undefined =>
  satz ? Object.fromEntries(Object.entries(satz).map(([k, v]) => [neu(k), v])) : undefined;
const liste = (l: readonly string[] | undefined, neu: (k: string) => string): string[] | undefined => (l ? [...new Set(l.map(neu))] : undefined);

/** Die Schlüssel aller Mengen einer Fach-Klasse durch `abbildung` ersetzen (nicht abgebildete bleiben) */
export function klasseMitSchluesseln(k: FachSchuleKlasse, abbildung: ReadonlyMap<string, string>): FachSchuleKlasse {
  const neu = (key: string) => abbildung.get(key) ?? key;
  return {
    ...k,
    wochenmaske: mapKeys(k.wochenmaske, neu) ?? {},
    ...(k.alle ? { alle: liste(k.alle, neu) } : {}),
    ...(k.aktiv28 ? { aktiv28: liste(k.aktiv28, neu) } : {}),
    ...(k.uebungstage ? { uebungstage: mapKeys(k.uebungstage, neu) } : {}),
    ...(k.mitZuweisung ? { mitZuweisung: liste(k.mitZuweisung, neu) } : {}),
    ...(k.haKind ? { haKind: mapKeys(k.haKind, neu) } : {}),
  };
}

const fensterMitSchluesseln = (f: FachFenster, abbildung: ReadonlyMap<string, string>): FachFenster => {
  const neu = (key: string) => abbildung.get(key) ?? key;
  return { ...f, aktive: liste(f.aktive, neu) ?? [], lehrkraefte: liste(f.lehrkraefte, neu) ?? [] };
};

/** Schulzahlen eines Fachs mit umgeschriebenen Schlüsseln */
export function schuleMitSchluesseln(schule: FachSchule, abbildung: ReadonlyMap<string, string>): FachSchule {
  if (!abbildung.size) return schule;
  return {
    ...schule,
    klassen: schule.klassen.map((k) => klasseMitSchluesseln(k, abbildung)),
    ...(schule.woche ? { woche: { diese: fensterMitSchluesseln(schule.woche.diese, abbildung), vorher: schule.woche.vorher ? fensterMitSchluesseln(schule.woche.vorher, abbildung) : null } } : {}),
    ...(schule.lehrkraefte ? { lehrkraefte: liste(schule.lehrkraefte, (k) => abbildung.get(k) ?? k) } : {}),
  };
}

/** Der Schlüssel eines verknüpften Kindes oder einer Lehrkraft über alle Fächer */
export const personenSchluessel = (personId: string): string => `p:${personId}`;
