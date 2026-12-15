// Adressen der fachübergreifenden Ansichten („Alle Fächer“, Paket 11). Jede App trägt nur die Route { name: "alleFaecher", teil } ein und gibt den
// Rest des Pfades an die Seite weiter; die Seite liest ihn hier. Schlüssel mit Doppelpunkt (Klassen) und IDs werden kodiert.
const enc = encodeURIComponent;

export const ALLE_FAECHER_PFAD = "alle-faecher";

/** Adressen unter einem Präfix: in den Fächern „#/lehrkraft/alle-faecher“, in der Verwaltung (Paket 17.4) „#/uebersicht“ */
export function erzeugeUebersichtHref(praefix = `#/lehrkraft/${ALLE_FAECHER_PFAD}`) {
  const href = {
    start: () => praefix,
    schule: () => `${praefix}/schule`,
    klasse: (gruppenKey: string) => `${praefix}/klasse/${enc(gruppenKey)}`,
    kind: (personId: string) => `${praefix}/kind/${enc(personId)}`,
    kindEinesFachs: (fach: string, userId: string) => `${praefix}/kind-fach/${enc(fach)}/${enc(userId)}`,
    /** Gesprächsbögen einer Klasse, mit `schluessel` (Zeilenschlüssel) gleich für dieses Kind; nur in der Verwaltung */
    bogen: (gruppenKey: string, schluessel?: string) => `${praefix}/bogen/${enc(gruppenKey)}${schluessel ? `/${enc(schluessel)}` : ""}`,
    /** Klassenblatt für den Elternabend; nur in der Verwaltung */
    elternabend: (gruppenKey: string) => `${praefix}/elternabend/${enc(gruppenKey)}`,
    /** Adresse zum Schlüssel einer Zeile: eine Konto-Person („…-…“) oder „fach:users.id“ eines Kindes ohne Verknüpfung */
    zeile: (schluessel: string) => {
      const m = /^([a-z]{2,20}):(.+)$/.exec(schluessel);
      return m ? href.kindEinesFachs(m[1]!, m[2]!) : href.kind(schluessel);
    },
  };
  return href;
}

export type UebersichtHref = ReturnType<typeof erzeugeUebersichtHref>;
export const uebersichtHref: UebersichtHref = erzeugeUebersichtHref();

export type UebersichtZiel =
  | { art: "start" }
  | { art: "schule" }
  | { art: "klasse"; gruppenKey: string }
  | { art: "bogen"; gruppenKey: string; schluessel: string | null }
  | { art: "elternabend"; gruppenKey: string }
  | { art: "kind"; personId: string }
  | { art: "kind-fach"; fach: string; userId: string };

/**
 * Liest den Rest des Pfades hinter „alle-faecher“ (schon dekodiert); Unbekanntes führt zur Startseite der Ansichten. Gesprächsbögen und Elternabend gibt es nur
 * in der `verwaltung` an der Wurzel, in einem Fach führen auch ihre Adressen zur Startseite.
 */
export function zielAusTeil(teil: readonly string[], verwaltung = false): UebersichtZiel {
  const [a, b, c] = teil;
  if (a === "schule" && teil.length === 1) return { art: "schule" };
  if (a === "klasse" && b && teil.length === 2) return { art: "klasse", gruppenKey: b };
  if (verwaltung && a === "bogen" && b && teil.length <= 3) return { art: "bogen", gruppenKey: b, schluessel: c ?? null };
  if (verwaltung && a === "elternabend" && b && teil.length === 2) return { art: "elternabend", gruppenKey: b };
  if (a === "kind" && b && teil.length === 2) return { art: "kind", personId: b };
  if (a === "kind-fach" && b && c && teil.length === 3) return { art: "kind-fach", fach: b, userId: c };
  return { art: "start" };
}

/** Der Teil einer Adresse hinter „#/lehrkraft/alle-faecher“ für die Route der Apps */
export function teilAusPfad(parts: readonly string[]): string[] | null {
  return parts[0] === "lehrkraft" && parts[1] === ALLE_FAECHER_PFAD ? parts.slice(2) : null;
}

/** Adresse zum Schlüssel einer Zeile: eine Konto-Person („…-…“) oder „fach:users.id“ eines Kindes ohne Verknüpfung */
export function zeilenHref(schluessel: string): string {
  return uebersichtHref.zeile(schluessel);
}

/** Angezeigte Namen der zuletzt geöffneten Klassen („Klasse 7c“), damit der Rückweg eines Kindes die Klasse beim Namen nennt */
export const klassenNamen = new Map<string, string>();
