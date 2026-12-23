// Paare finden (Memory): Kartenmodell und Spielregeln, rein rechnerisch (ohne React), damit sie sich testen lassen.
// Eine Gruppe sind 2 bis 4 Karten derselben Sache in verschiedenen Darstellungen (Darstellungswechsel ist der Lerninhalt).
// Die Karten einer Aufgabe liegen gemischt; je Zug deckt das Kind der Reihe nach Karten auf. Gehört die neue Karte zur selben
// Gruppe wie die schon offenen, bleibt sie offen; sonst ist es ein Fehlversuch (alle offenen Karten drehen sich wieder um).
// Ein Fehlversuch kostet nur dann ein Herz, wenn das Kind es wissen konnte: die falsche Karte war schon einmal offen, oder die
// passende Karte dieser Art war schon einmal offen. Sonst ist es Erkunden und kostet nichts (sonst wäre Memory reines Glück).
// Die Erzeuger der drei Spiele: paare-bruch.ts, paare-zuordnung.ts, paare-gleichung.ts. Oberfläche: ui/Paare.tsx.

export type Zufall = () => number;

/** Stück auf der Waage: Sack mit x, Gewicht mit Zahl oder ein Bündel (Klammer) aus Stücken */
export type WaageStueck = { t: "x" } | { t: "g"; wert: number } | { t: "b"; inhalt: WaageStueck[] };

export interface GraphKurve {
  typ: "prop" | "anti" | "lin";
  /** prop und lin: Steigung; anti: Produkt x · y */
  k: number;
  /** lin: Wert bei x = 0 */
  b?: number;
}

export type Inhalt =
  | { art: "text"; text: string }
  | { art: "tabelle"; kopf: [string, string]; zeilen: [string, string][] }
  | { art: "graph"; kurve: GraphKurve; xmax: number; ymax: number; xschritt: number; yschritt: number }
  | { art: "bruchbild"; form: "kreis" | "streifen" | "raster"; z: number; n: number }
  | { art: "waage"; links: WaageStueck[]; rechts: WaageStueck[] };

export interface Karte {
  /** Platz im gemischten Stapel (0 bis n−1) */
  id: number;
  /** Nummer der Gruppe, zu der die Karte gehört */
  gruppe: number;
  /** Art der Darstellung („bruch“, „tabelle“ …), für die Rückmeldungen */
  sorte: string;
  inhalt: Inhalt;
  /** Klartext ohne Formeln (Vorlesen, Tests) */
  label: string;
}

export interface PaareAufgabe {
  karten: Karte[];
  gruppen: number;
  /** Karten je Gruppe (2 bis 4) */
  groesse: number;
  /** erlaubte Fehlversuche (Herzen) */
  fehlerMax: number;
  /** Mindestbreite einer Karte in Pixeln (Karten mit Graph oder Waage brauchen mehr) */
  breite: number;
  /** Eindeutiger Schlüssel je Gruppe (die Sache, um die es geht); für Tests und gegen doppelte Gruppen */
  schluessel: string[];
  /** Rückmeldung bei einem Fehlpaar: warum es nicht passt, ohne das richtige Paar zu verraten ($…$ erlaubt) */
  warum: (a: Karte, b: Karte) => string;
  /** Rückmeldung, wenn eine Gruppe vollständig ist */
  gefunden: (gruppe: number) => string;
  /** Hinweis zu Beginn */
  start: string;
}

export type Stand = {
  /** gerade aufgedeckte Karten (noch nicht vollständige Gruppe oder Fehlpaar), in der Reihenfolge des Aufdeckens */
  offen: number[];
  /** vollständig gefundene Gruppen */
  gefunden: number[];
  /** verlorene Herzen: Fehlversuche, bei denen das Kind es wissen konnte */
  fehler: number;
  /** alle Karten, die schon einmal offen waren */
  gesehen: number[];
  /** Fehlpaar sichtbar: bis zum Zudecken keine Eingabe außer „weiter“ */
  sperre: boolean;
};

export type Folge =
  | { art: "ignoriert" }
  | { art: "auf" }
  | { art: "gruppe"; gruppe: number; fertig: boolean }
  | { art: "fehl"; a: Karte; b: Karte; zaehlt: boolean; neu: boolean };

export const neuerStand = (): Stand => ({ offen: [], gefunden: [], fehler: 0, gesehen: [], sperre: false });

/** Karte index aufdecken. Reine Funktion: gibt den neuen Stand und die Folge zurück. */
export function decke(a: PaareAufgabe, s: Stand, index: number): { stand: Stand; folge: Folge } {
  const karte = a.karten[index];
  if (!karte || s.sperre || s.offen.includes(index) || s.gefunden.includes(karte.gruppe)) return { stand: s, folge: { art: "ignoriert" } };
  const vorher = s.gesehen;
  const neu = !vorher.includes(index);
  if (neu) s = { ...s, gesehen: [...s.gesehen, index] };
  if (s.offen.length === 0) return { stand: { ...s, offen: [index] }, folge: { art: "auf" } };
  const erste = a.karten[s.offen[0]];
  if (erste.gruppe !== karte.gruppe) {
    const zaehlt = !neu || a.karten.some((c) => c.gruppe === erste.gruppe && c.sorte === karte.sorte && !s.offen.includes(c.id) && vorher.includes(c.id));
    return { stand: { ...s, offen: [...s.offen, index], fehler: s.fehler + (zaehlt ? 1 : 0), sperre: true }, folge: { art: "fehl", a: erste, b: karte, zaehlt, neu } };
  }
  const offen = [...s.offen, index];
  if (offen.length >= a.groesse) {
    const gefunden = [...s.gefunden, karte.gruppe];
    return { stand: { ...s, offen: [], gefunden }, folge: { art: "gruppe", gruppe: karte.gruppe, fertig: gefunden.length >= a.gruppen } };
  }
  return { stand: { ...s, offen }, folge: { art: "auf" } };
}

/** Nach einem Fehlpaar: alle offenen Karten wieder umdrehen */
export const deckeZu = (s: Stand): Stand => ({ ...s, offen: [], sperre: false });

// ---- kleine Hilfen für die Erzeuger ----

export const ganz = (r: Zufall, von: number, bis: number) => von + Math.floor(r() * (bis - von + 1));
export const waehle = <T,>(r: Zufall, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
export function mische<T>(r: Zufall, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Zahl für Fließtext: Komma, Minuszeichen − */
export function fmt(n: number): string {
  const s = String(Math.round(n * 1e6) / 1e6).replace(".", ",");
  return s.startsWith("-") ? "−" + s.slice(1) : s;
}
/** Zahl in einer Formel ($…$): Komma als 0{,}75 */
export const fmtTex = (n: number): string => String(Math.round(n * 1e6) / 1e6).replace(".", "{,}");
export function euro(n: number): string {
  const r = Math.round(n * 100) / 100;
  return (Number.isInteger(r) ? String(r) : r.toFixed(2)).replace(".", ",") + " €";
}
export const gross = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Stapel bauen: Gruppen (je eine Liste Karten ohne Nummer) mischen und nummerieren.
 * Gemischt wird so lange, bis keine Gruppe lückenlos nebeneinander liegt (sonst wäre der Anfang geschenkt).
 */
export function stapel(r: Zufall, gruppen: Omit<Karte, "id" | "gruppe">[][]): Karte[] {
  const alle = gruppen.flatMap((karten, g) => karten.map((k) => ({ ...k, gruppe: g })));
  let m = mische(r, alle);
  for (let versuch = 0; versuch < 20 && nebeneinander(m); versuch++) m = mische(r, alle);
  return m.map((k, id) => ({ ...k, id }));
}

function nebeneinander(karten: { gruppe: number }[]): boolean {
  for (let i = 0; i + 1 < karten.length; i++) if (karten[i].gruppe === karten[i + 1].gruppe) return true;
  return false;
}
