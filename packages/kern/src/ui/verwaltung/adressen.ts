// Adressen der fachunabhängigen Verwaltung (Paket 17): <PUBLIC_URL>/verwaltung/ mit Hash-Routen. Dazu die Umleitung alter Adressen der Fach-Apps
// (#/lehrkraft/alle-faecher/…, #/lehrkraft/verwaltung/konto) und die Erkennung des Verwaltungsmodus im Bundle des Wurzel-Fachs.
import { kontoSitzungAktiv, verwaltungAktiv } from "../../api-basis";
import type { KontoAdminStatus } from "../../shared/konto-admin-types";
import { ALLE_FAECHER_PFAD } from "../uebersicht/adressen";

const enc = encodeURIComponent;

/** Pfad der Verwaltung an der Wurzel */
export const VERWALTUNG_WURZEL = "/verwaltung/";
/** Präfix der Übersichten in der Verwaltung (Pfad-Teile hinter „alle-faecher“ 1:1) */
export const UEBERSICHT_PRAEFIX = "#/uebersicht";

/** Reiter der Einstellungen */
export const EINSTELLUNGS_TEILE = ["kalender", "mitteilungen", "email", "anmeldung", "betrieb"] as const;
export type EinstellungsTeil = (typeof EINSTELLUNGS_TEILE)[number];

/** Adressen innerhalb der Verwaltung (Hash) */
export const verwaltungHref = {
  start: () => "#/",
  konten: () => "#/konten",
  klassenleitung: () => "#/klassenleitung",
  uebersicht: () => UEBERSICHT_PRAEFIX,
  rollen: () => "#/rollen",
  /** mit `teil` gleich der Reiter (EINSTELLUNGS_TEILE) */
  einstellungen: (teil?: EinstellungsTeil) => (teil ? `#/einstellungen/${teil}` : "#/einstellungen"),
  /** Protokolle: Zugriffe auf die fachübergreifenden Ansichten */
  zugriffe: () => "#/zugriffe",
  /** Protokolle, Reiter „Änderungen“ an Konten und Rechten (Paket 18.6) */
  aenderungen: () => "#/zugriffe/aenderungen",
  /** Was zum Schuljahreswechsel offen ist (Paket 18.5) */
  schuljahr: () => "#/schuljahr",
  faecher: () => "#/fach",
  fach: (fach: string) => `#/fach/${enc(fach)}`,
  meinZugang: () => "#/mein-zugang",
  version: () => "#/version",
};

/** Ganze Adresse in die Verwaltung (für Links aus den Fach-Apps: ganzer Seitenwechsel) */
export const inVerwaltung = (hash = "#/"): string => VERWALTUNG_WURZEL + hash;

/**
 * Anmeldung über IServ aus der Verwaltung: Der Verteiler reicht /verwaltung/auth/… an das Wurzel-Fach weiter, „nach=verwaltung“ wählt das Ziel nach der
 * Rückkehr aus einer festen Liste des Servers (konto/anmelde-ruecksprung.ts); unbekannte Werte führen wie immer in das Fach. `geraet`: Haken oder App
 * (Paket 19).
 */
export const anmeldeHref = (geraet?: string | null): string => `${VERWALTUNG_WURZEL}auth/iserv/login?nach=verwaltung${geraet ? `&geraet=${geraet}` : ""}`;

/** Adresse der Fach-Verwaltung eines Fachs (Links aus dem Fach-Teil) */
export const fachVerwaltungHref = (fach: string, tab?: string): string => `/${enc(fach)}/#/lehrkraft/verwaltung${tab ? `/${enc(tab)}` : ""}`;

export type VerwaltungsZiel =
  | { art: "start" }
  | { art: "konten" }
  | { art: "klassenleitung" }
  | { art: "uebersicht"; teil: string[] }
  | { art: "rollen" }
  | { art: "einstellungen"; teil?: EinstellungsTeil }
  | { art: "zugriffe"; teil?: "aenderungen" }
  | { art: "schuljahr" }
  | { art: "fach"; fach?: string }
  | { art: "mein-zugang" }
  | { art: "version" };

/** Pfad-Teile eines Hash (ohne Abfrage), dekodiert; nicht dekodierbare Teile bleiben roh */
function teileVon(hash: string): string[] {
  const roh = hash.replace(/^#/, "");
  const ohneAbfrage = roh.split("?")[0] ?? "";
  return ohneAbfrage.replace(/^\/+/, "").replace(/\/+$/, "").split("/").filter(Boolean).map((t) => {
    try { return decodeURIComponent(t); } catch { return t; }
  });
}

/** Liest die Hash-Route der Verwaltung; Unbekanntes führt zur Startseite */
export function verwaltungsZiel(hash: string): VerwaltungsZiel {
  const [a, b, ...rest] = teileVon(hash);
  switch (a) {
    case undefined: return { art: "start" };
    case "konten": return { art: "konten" };
    case "klassenleitung": return { art: "klassenleitung" };
    case "uebersicht": return { art: "uebersicht", teil: [b, ...rest].filter((x): x is string => typeof x === "string") };
    case "rollen": return { art: "rollen" };
    case "einstellungen": {
      // der Schulname hatte einen eigenen Reiter „Schule“, er steht jetzt unter „Anmeldung“
      const teil = b === "schule" ? "anmeldung" as const : EINSTELLUNGS_TEILE.find((t) => t === b);
      return teil ? { art: "einstellungen", teil } : { art: "einstellungen" };
    }
    case "zugriffe": return b === "aenderungen" ? { art: "zugriffe", teil: b } : { art: "zugriffe" };
    case "schuljahr": return { art: "schuljahr" };
    case "fach": return b === undefined ? { art: "fach" } : /^[a-z]{2,20}$/.test(b) && rest.length === 0 ? { art: "fach", fach: b } : { art: "start" };
    case "mein-zugang": return { art: "mein-zugang" };
    case "version": return { art: "version" };
    default: return { art: "start" };
  }
}

/**
 * Läuft diese Seite als Verwaltung? Pfad /verwaltung/ (oder /verwaltung/index.html) UND die Marke „merici-verwaltung“, die nur der Verteiler in die
 * index.html unter /verwaltung/ setzt. Ohne die Marke (Einzel-Container, Entwicklung, /verwaltung/anmelden des lokalen Admins) bleibt alles wie vorher.
 */
export function istVerwaltungsAdresse(ort: Pick<Location, "pathname"> | null = typeof location === "undefined" ? null : location, dok: Pick<Document, "querySelector"> | null = typeof document === "undefined" ? null : document): boolean {
  if (!ort || !dok) return false;
  if (ort.pathname !== VERWALTUNG_WURZEL && ort.pathname !== `${VERWALTUNG_WURZEL}index.html`) return false;
  return dok.querySelector('meta[name="merici-verwaltung"][content="an"]') !== null;
}

/**
 * Ziel der Umleitung einer alten Adresse einer Fach-App (rein, ohne Prüfung der Schalter): „#/lehrkraft/alle-faecher[/…]“ führt nach
 * „/verwaltung/#/uebersicht[/…]“ (Pfad-Teile 1:1, so wie sie in der Adresse stehen). „#/lehrkraft/verwaltung/konto“ führt nur mit `konten`
 * (die Person hat eine Konto-Sitzung, laut Status der Konten) nach „/verwaltung/#/konten“. Sonst null.
 */
export function umleitungsZiel(hash: string, opt: { konten?: boolean } = {}): string | null {
  const roh = (hash.replace(/^#/, "").split("?")[0] ?? "").replace(/^\/+/, "").replace(/\/+$/, "");
  const teile = roh.split("/").filter(Boolean);
  if (teile[0] !== "lehrkraft") return null;
  if (teile[1] === ALLE_FAECHER_PFAD) return inVerwaltung(UEBERSICHT_PRAEFIX + (teile.length > 2 ? "/" + teile.slice(2).join("/") : ""));
  if (opt.konten && teile[1] === "verwaltung" && teile[2] === "konto" && teile.length === 3) return inVerwaltung(verwaltungHref.konten());
  return null;
}

/**
 * Läuft die Verwaltung an der Wurzel (dieses Fach nimmt Konto-Sitzungen an und KONTO_VERWALTUNG, laut Konfiguration)? Das sind nur die Schalter; ob die
 * Person sie erreicht, sagt hatKontoSitzung.
 */
export const verwaltungZentral = (): boolean => kontoSitzungAktiv() && verwaltungAktiv();

/**
 * Hat die Person in diesem Browser eine Konto-Sitzung, erreicht sie also die Verwaltung? Das sagt erst der Status vom Server, nicht die Konfiguration:
 * Der Notfallzugang und andere Anmeldungen nur im Fach haben keine.
 */
export const hatKontoSitzung = (status: Pick<KontoAdminStatus, "kontoSitzung" | "plattformAdmin"> | null | undefined): boolean => !!status && (status.kontoSitzung === true || status.plattformAdmin);

export type UebersichtUmleitung = { art: "bleiben" } | { art: "warten" } | { art: "umleiten"; ziel: string };

/**
 * Was passiert mit der alten Adresse „Alle Fächer“ eines Fachs? Ohne die Schalter bleibt die Seite im Fach, ohne auf etwas zu warten. Mit ihnen entscheidet
 * der Status der Person: undefined = lädt noch (warten), null = nicht lesbar (bleiben), ohne Konto-Sitzung bleiben, mit Konto-Sitzung umleiten.
 */
export function uebersichtUmleitung(hash: string, lage: { zentral: boolean; status: Pick<KontoAdminStatus, "kontoSitzung" | "plattformAdmin"> | null | undefined }): UebersichtUmleitung {
  const ziel = lage.zentral ? umleitungsZiel(hash) : null;
  if (!ziel) return { art: "bleiben" };
  if (lage.status === undefined) return { art: "warten" };
  return hatKontoSitzung(lage.status) ? { art: "umleiten", ziel } : { art: "bleiben" };
}
