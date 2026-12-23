// Koordinator der fachübergreifenden Ansichten (Plan einheitliche Anmeldung, 8.2, Paket 11a). Jedes der Fächer kann Koordinator sein: Der vom
// Browser angesprochene Fach-Worker prüft das Recht auf Konto-Ebene (konto/ansicht-recht.ts, Schritte 1 bis 4), fragt die anderen Fächer über die
// internen Routen (/api/konto/kennzahlen/…, nur mit dem Geheimnis KONTO_INTERN) und führt die Teilergebnisse zusammen (zusammenfuehren.ts).
//
// Drei Runden für die Klasse (Plan 8.2, Übersichten Runde 3, Nr. 2):
//   1. Mitglieder: GET mitglieder/<G> an jedes Fach (nur Konto-Person-IDs und opake Kürzel, billig),
//   2. Vereinigung nach Konto-Person im Koordinator,
//   3. Daten: POST personen an jedes Fach (Liste im Körper, signierter Beleg über Liste, G, Koordinator und Ablaufzeit).
// Für das Kind: eine Anker-Runde (jedes Fach sagt ja, nein oder keine-daten zur Zugehörigkeit), dann die Daten mit dem Beleg „Anker: Fach X“.
//
// Teilfrist 3 Sekunden je Runde und Fach. Ist ein Teilergebnis bis dahin nicht fertig, steht für dieses Fach `wird-gerechnet` (die Oberfläche fragt
// mit ?nachfrage=1 erneut, das zählt nicht gegen die Drosselung und nicht im Zugriffsprotokoll). Eine Nachfrage gilt aber nur, wenn der Koordinator
// für genau diese Person und diese Ansicht selbst „wird-gerechnet“ gemeldet hat (gemerkter Auftrag, `nachfrageGilt`): Das Flag allein öffnet nichts,
// sonst ließen sich Zugriffsprotokoll und Drosselung mit ?nachfrage=1 umgehen. Fällt ein Fach aus (503, keine Verbindung, Zeitüberschreitung),
// steht `nicht-erreichbar`, der Rest bleibt sichtbar. Das Konto-Cookie und `x-konto-intern` reisen mit, nie die Fach-Cookies (Fach-Cookie allein genügt nie).
// Rekursion gibt es nicht: Die fach-lokalen Routen rufen nie weiter.
//
// Der Koordinator hat keine Datenbank-Tabellen des Kontos in der Hand (Wächterregel); alles Konto-Seitige liegt in konto/ (uebersicht-daten.ts).
// Ohne `@app`: Der Aufruf des eigenen Fachs läuft in-process über dieselbe Hono-App der internen Routen, die anderen über 127.0.0.1:<Port> (FACH_PORTS).

import type { Hono } from "hono";
import {
  type FachKind, type KinderAntwort, type MitgliederAntwort, type AnkerAntwort, type FerienAntwort, type NamenAntwort, type UebersichtStatus,
  type ElternabendAntwort, type GespraechsbogenAntwort, type KindGesamt, type KlasseGesamt, type SchuleAntwort, type SchuleGesamt, MAX_LISTE,
} from "../../src/shared/kennzahlen.ts";
import { getFerien } from "../../src/shared/schoolcalendar.ts";
import { HttpError } from "../errors.ts";
import { faecherListe } from "../konto/schalter.ts";
import { fachFilter, zaehlerFach, type FachFilter } from "../konto/sichtbare-faecher.ts";
import { ankerErlaubt, vereinigeDauerpruefung } from "../konto/klassen-mitglieder.ts";
import type { Berechtigung } from "../konto/ansicht-recht.ts";
import { TEXT_KEIN_RECHT } from "../konto/ansicht-recht.ts";
import { Drossel, type DrosselArt } from "./drossel.ts";
import { ANKER_KOPF, BELEG_KOPF, INTERN_KOPF, KOORDINATOR_KOPF, bildeBeleg, internesGeheimnis, kuerzelDesKindes } from "./intern.ts";
import { fuehreBoegenZusammen, fuehreKindZusammen, fuehreKlasseZusammen, inStuecke, kalenderAusFerien, vereinigeMitglieder, type BogenKind, type FachTeil, type KlasseEingabe, type Vereinigung } from "./zusammenfuehren.ts";
import { fuehreElternabendZusammen } from "./elternabend.ts";
import { type Kalender } from "./regeln.ts";
import { fuehreSchuleZusammen, vergleichsWoche, type SchuleTeil } from "./schule-zusammenfuehren.ts";

type Umgebung = Record<string, string | undefined>;

/** Teilfrist je Runde und Fach (Plan 8.2 „Frist und Abholen“) */
export const TEILFRIST_MS = 3000;
/** Wartezeit, die der Koordinator dem Fach für die Berechnung mitgibt (kürzer als die Teilfrist, damit das Fach noch antworten kann) */
export const WARTE_FACH_MS = 2400;
/** Der Referenzkalender des ersten Fachs bleibt so lange im Speicher */
const KALENDER_TTL_MS = 10 * 60_000;
/** Ein gemerkter Auftrag „wird-gerechnet“ erlaubt Nachfragen so lange und so oft (die Oberfläche fragt alle 1,5 s höchstens 40 Mal) */
export const NACHFRAGE_FRIST_MS = 2 * 60_000;
export const NACHFRAGE_MAX = 60;
const MAX_AUFTRAEGE = 2000;

// ---------------------------------------------------------------------------
// Tor: ein Aufruf eines Fachs

export interface TorAnfrage {
  methode: "GET" | "POST";
  /** Pfad unterhalb von /api/konto/kennzahlen, mit führendem Schrägstrich */
  pfad: string;
  query?: Record<string, string>;
  header?: Record<string, string>;
  body?: unknown;
  fristMs: number;
}

export interface TorAntwort {
  /** HTTP-Status 2xx */
  ok: boolean;
  /** HTTP-Status, 0 bei Zeitüberschreitung oder fehlender Verbindung */
  status: number;
  body: Record<string, unknown> | null;
  grund?: "zeit" | "verbindung" | "geheimnis";
  retryAfter?: number;
}

export type FachTor = (fach: string, anfrage: TorAnfrage) => Promise<TorAntwort>;

/** Ports der laufenden Fächer aus FACH_PORTS („mathe:8801,physik:8802“, gesetzt vom Verteiler) */
export function fachPorts(env: Umgebung = process.env): Map<string, number> {
  const aus = new Map<string, number>();
  for (const teil of (env.FACH_PORTS ?? "").split(",")) {
    const [fach, port] = teil.trim().split(":");
    const n = Number(port);
    if (fach && /^[a-z]{2,20}$/.test(fach) && Number.isInteger(n) && n > 0 && n < 65536) aus.set(fach, n);
  }
  return aus;
}

const mitQuery = (pfad: string, query?: Record<string, string>) => {
  const q = new URLSearchParams(query ?? {}).toString();
  return q ? `${pfad}?${q}` : pfad;
};

/**
 * Das Tor zu den Fächern. Das eigene Fach läuft in-process über `eigeneRouten` (die Hono-App der internen Routen dieses Workers, dieselbe wie unter
 * /api/konto/kennzahlen, damit der Zähler der Drosselung und die Tür dieselben sind), die anderen über 127.0.0.1:<Port> mit fetch.
 * Zulässig sind nur Fächer aus FAECHER. Ohne Geheimnis (KONTO_INTERN) gibt es kein Tor.
 */
export function erzeugeTor(o: { eigenesFach: string; eigeneRouten: Hono | null; env?: Umgebung; fetchFn?: typeof fetch; /** Pfad der internen Routen im Fach (Standard: Kennzahlen) */ basis?: string }): FachTor {
  const env = () => o.env ?? process.env;
  const basis = o.basis ?? "/api/konto/kennzahlen";
  const fetchFn = o.fetchFn ?? fetch;
  return async (fach, a) => {
    const geheimnis = internesGeheimnis(env());
    if (!geheimnis) return { ok: false, status: 0, body: null, grund: "geheimnis" };
    const erlaubt = faecherListe(env());
    if (erlaubt.length && !erlaubt.includes(fach)) return { ok: false, status: 0, body: null, grund: "verbindung" };
    const kopf: Record<string, string> = { [INTERN_KOPF]: geheimnis, ...(a.header ?? {}) };
    const init: RequestInit = { method: a.methode, headers: kopf };
    if (a.body !== undefined) { kopf["content-type"] = "application/json"; init.body = JSON.stringify(a.body); }
    const ziel = mitQuery(a.pfad, a.query);
    let zeitgeber: ReturnType<typeof setTimeout> | undefined;
    const zeit = new Promise<"zeit">((r) => { zeitgeber = setTimeout(() => r("zeit"), a.fristMs); });
    try {
      let anfrage: Promise<Response>;
      if (fach === o.eigenesFach && o.eigeneRouten) {
        anfrage = Promise.resolve(o.eigeneRouten.request(ziel, init));
      } else {
        const port = fachPorts(env()).get(fach);
        if (!port) return { ok: false, status: 0, body: null, grund: "verbindung" };
        // „/“ allein fällt weg: Die Basis selbst ist die Route, mit Schrägstrich am Ende fände Hono sie nicht (404)
        anfrage = fetchFn(`http://127.0.0.1:${port}${basis}${ziel.replace(/^\/(?=$|\?)/, "")}`, { ...init, signal: AbortSignal.timeout(a.fristMs) });
      }
      anfrage.catch(() => undefined); // verspätete Fehler nach der Frist nicht als unbehandelt melden
      const res = await Promise.race([anfrage, zeit]);
      if (res === "zeit") return { ok: false, status: 0, body: null, grund: "zeit" };
      let body: Record<string, unknown> | null = null;
      try { const j = await res.json(); body = j && typeof j === "object" && !Array.isArray(j) ? (j as Record<string, unknown>) : null; } catch { body = null; }
      const retry = Number(res.headers.get("retry-after"));
      return { ok: res.status >= 200 && res.status < 300, status: res.status, body, ...(Number.isFinite(retry) && retry > 0 ? { retryAfter: retry } : {}) };
    } catch (fehler) {
      const name = (fehler as { name?: string }).name;
      return { ok: false, status: 0, body: null, grund: name === "TimeoutError" || name === "AbortError" ? "zeit" : "verbindung" };
    } finally {
      clearTimeout(zeitgeber);
    }
  };
}

// ---------------------------------------------------------------------------
// Teilstatus aus der Antwort eines Fachs

/** Status eines Fachs aus der Antwort auf eine Runde: 200 und 202 tragen ihren Status, 404 und 403 heißen keine Berechtigung, alles andere nicht erreichbar */
export function statusAusAntwort(a: TorAntwort): UebersichtStatus {
  if (a.status === 200 || a.status === 202) {
    const s = a.body?.status;
    if (s === "ok" || s === "wird-gerechnet" || s === "keine-daten" || s === "keine-berechtigung" || s === "konto-nicht-eingeschaltet") return s;
    return "ok";
  }
  if (a.status === 404 || a.status === 403) return "keine-berechtigung";
  return "nicht-erreichbar";
}

// ---------------------------------------------------------------------------

export interface AnsichtAnfrage {
  b: Berechtigung;
  /** welche Fächer die Person genannt bekommt; ohne Angabe fehlen die nur für Plattform-Admins */
  sichtbar?: FachFilter;
  /** Cookie-Kopfzeile nur mit dem Konto-Cookie (`name=wert`), sonst null */
  kontoCookie: string | null;
  /** Nachfrage zu „wird-gerechnet“: zählt nicht gegen die Drosselung */
  nachfrage: boolean;
  /** jetzt (ms) für Stand und Belege (Tests setzen eine Uhr) */
  jetzt?: number;
}

export interface KoordinatorDeps {
  tor: FachTor;
  eigenesFach: string;
  env?: Umgebung;
  /** Uhr (ms); Tests setzen eine eigene */
  uhr?: () => number;
}

/** Ergebnis der Runden 1 und 2: die Antworten der Fächer und die Vereinigung der Mitglieder */
interface KlassenMitglieder { runde1: { fach: string; r: TorAntwort; status: UebersichtStatus }[]; v: Vereinigung }

export class Koordinator {
  private readonly env: () => Umgebung;
  private readonly notzaehler = new Drossel();
  /** gemerkte Aufträge „wird-gerechnet“ je (Person, Ansicht): nur dafür zählt ein Aufruf mit ?nachfrage=1 als Nachfrage */
  private readonly auftraege = new Map<string, { bis: number; rest: number }>();
  private kalenderCache: { bis: number; kalender: Kalender } | null = null;

  constructor(private readonly deps: KoordinatorDeps) {
    this.env = () => deps.env ?? process.env;
  }

  private uhr(): number { return (this.deps.uhr ?? Date.now)(); }

  /**
   * Die Fächer, die in einer Ansicht vorkommen, in der Reihenfolge von FAECHER; ohne die Variable nur das eigene (Einzelstart). Ohne `sichtbar`
   * fehlen die Fächer nur für Plattform-Admins (konto/sichtbare-faecher.ts): lieber zu wenig nennen.
   */
  faecher(sichtbar: FachFilter = fachFilter(false, this.env())): string[] {
    const liste = faecherListe(this.env());
    const alle = liste.length ? (liste.includes(this.deps.eigenesFach) ? liste : [...liste, this.deps.eigenesFach]) : [this.deps.eigenesFach];
    return alle.filter(sichtbar);
  }

  /** Drosselung und Referenzkalender hängen nicht daran, wer fragt */
  private zaehler(): string { return zaehlerFach(this.env()) ?? this.deps.eigenesFach; }

  private kopf(a: AnsichtAnfrage, extra: Record<string, string> = {}): Record<string, string> {
    return { ...(a.kontoCookie ? { cookie: a.kontoCookie } : {}), ...extra };
  }

  private parallel<T>(faecher: readonly string[], f: (fach: string) => Promise<T>): Promise<T[]> {
    return Promise.all(faecher.map(f));
  }

  // --- Nachfragen zu „wird-gerechnet“ -----------------------------------------------------------------------------------------------

  /**
   * Gilt ein Aufruf mit ?nachfrage=1 wirklich als Nachfrage? Nur, wenn für dieselbe Person und dieselbe Ansicht vorher eine Antwort mit „wird-gerechnet“
   * ausgeliefert wurde (`merkeAuftrag`), diese noch nicht abgelaufen ist und das Kontingent reicht. Sonst ist es ein ganz normaler Aufruf: Er zählt
   * gegen die Drosselung und steht im Zugriffsprotokoll. Der Zustand liegt im Koordinator, den der Browser anspricht; eine Nachfrage an einen anderen
   * Pfad (anderes Fach) ist deshalb eine normale Ansicht.
   */
  nachfrageGilt(personId: string, gegenstand: string, verlangt: boolean): boolean {
    if (!verlangt) return false;
    const schluessel = `${personId}|${gegenstand}`;
    const auftrag = this.auftraege.get(schluessel);
    if (!auftrag) return false;
    if (auftrag.bis <= this.uhr() || auftrag.rest <= 0) { this.auftraege.delete(schluessel); return false; }
    auftrag.rest--;
    return true;
  }

  /** Merkt nach einer Antwort, ob die Ansicht noch rechnet: ja = Nachfragen erlaubt (frisches Kontingent bei einer neuen Ansicht), nein = vergessen */
  merkeAuftrag(personId: string, gegenstand: string, rechnetNoch: boolean, warNachfrage: boolean): void {
    const schluessel = `${personId}|${gegenstand}`;
    if (!rechnetNoch) { this.auftraege.delete(schluessel); return; }
    if (warNachfrage) return; // Frist und Kontingent laufen weiter, bis die Ansicht fertig ist
    const jetzt = this.uhr();
    if (this.auftraege.size >= MAX_AUFTRAEGE) for (const [k, a] of this.auftraege) if (a.bis <= jetzt) this.auftraege.delete(k);
    if (this.auftraege.size >= MAX_AUFTRAEGE) return; // voll mit gültigen Aufträgen: keine weiteren freien Nachfragen
    this.auftraege.set(schluessel, { bis: jetzt + NACHFRAGE_FRIST_MS, rest: NACHFRAGE_MAX });
  }

  // --- Drosselung ----------------------------------------------------------------------------------------------------------------

  /**
   * Zähler der Drosselung: immer im ERSTEN Fach aus FAECHER (Plan 8.2, Übersichten Runde 3, Nr. 9), damit eine Lehrkraft über vier Pfade nur eine
   * Grenze erreicht. Nachfragen zählen nicht. Ausfall des Zählers (erstes Fach im Neustart): Ansichten fail-open mit einem lokalen Notzähler,
   * Exporte fail-closed (503 mit Retry-After). Liefert null (erlaubt) oder die Wartezeit in Sekunden bei 429.
   */
  async drosseln(personId: string, art: DrosselArt, nachfrage: boolean): Promise<{ warteSek: number } | null> {
    const erstes = this.zaehler();
    const antwort = await this.deps.tor(erstes, { methode: "POST", pfad: "/drossel", body: { person: personId, art, nachfrage }, fristMs: 1500 });
    if (antwort.status === 200) return null;
    if (antwort.status === 429) return { warteSek: Math.max(1, antwort.retryAfter ?? 5) };
    // Zähler nicht erreichbar oder unerwartete Antwort
    if (art === "export") throw new HttpError(503, "Die Drosselung ist gerade nicht erreichbar, der Export ist deshalb kurz gesperrt.", { code: "ueberlastet" });
    const u = this.notzaehler.pruefe(personId, art, nachfrage);
    return u.erlaubt ? null : { warteSek: u.warteSek };
  }

  /** Nimmt die letzte Zählung einer Art zurück (Export, der nicht zustande kam). Best effort: Ein Fehler hält die Antwort nie auf. */
  async erstatteDrossel(personId: string, art: DrosselArt): Promise<void> {
    const erstes = this.zaehler();
    await this.deps.tor(erstes, { methode: "POST", pfad: "/drossel", body: { person: personId, art, erstatten: true }, fristMs: 1500 }).catch(() => undefined);
  }

  // --- Kalender ----------------------------------------------------------------------------------------------------------------------

  /** Referenzkalender des ersten Fachs (Plan 8.2 „Ferienkalender“); bei Ausfall der eigene Kalender dieses Prozesses */
  async kalender(a: AnsichtAnfrage): Promise<Kalender> {
    const eigen = () => kalenderAusFerien(getFerien().map(([von, bis]) => [von, bis] as const));
    const erstes = this.zaehler();
    if (erstes === this.deps.eigenesFach) return eigen();
    const jetzt = this.uhr();
    if (this.kalenderCache && this.kalenderCache.bis > jetzt) return this.kalenderCache.kalender;
    const antwort = await this.deps.tor(erstes, { methode: "GET", pfad: "/ferien", header: this.kopf(a), fristMs: 1500 });
    const liste = (antwort.body as FerienAntwort | null)?.ferien;
    if (antwort.status !== 200 || !Array.isArray(liste)) return eigen();
    const kalender = kalenderAusFerien(liste.filter((p): p is [string, string] => Array.isArray(p) && typeof p[0] === "string" && typeof p[1] === "string"));
    this.kalenderCache = { bis: jetzt + KALENDER_TTL_MS, kalender };
    return kalender;
  }

  // --- Klasse ----------------------------------------------------------------------------------------------------------------------------

  /**
   * Runde 1 (Mitglieder) und Runde 2 (Vereinigung) der Klasse. Wirft 404, wenn kein Fach die Lehrkraft noch als Lehrkraft der Klasse sieht (Dauerprüfung)
   * oder wenn gar kein Fach etwas zur Klasse weiß, und 503, wenn kein Fach antwortet.
   */
  private async klassenMitglieder(a: AnsichtAnfrage, gruppenKey: string): Promise<KlassenMitglieder> {
    const kopf = this.kopf(a);

    // Runde 1
    const runde1 = await this.parallel(this.faecher(a.sichtbar), async (fach) => {
      const r = await this.deps.tor(fach, { methode: "GET", pfad: `/mitglieder/${encodeURIComponent(gruppenKey)}`, header: kopf, fristMs: TEILFRIST_MS });
      return { fach, r, status: statusAusAntwort(r) };
    });
    const erreichbar = runde1.filter((x) => x.status === "ok" || x.status === "keine-daten");
    if (!erreichbar.length) {
      if (runde1.some((x) => x.status === "nicht-erreichbar")) throw new HttpError(503, "Die Fächer sind gerade nicht erreichbar. Bitte später erneut versuchen.", { code: "ueberlastet" });
      throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
    }
    const mitglieder = erreichbar.map((x) => x.r.body as unknown as MitgliederAntwort);
    // Dauerprüfung (8.1): mindestens ein Fach sieht die Lehrkraft noch als Lehrkraft dieser Klasse (Plattform-Admins melden null)
    if (!a.b.admin) {
      const meldungen = mitglieder.map((m) => m.lehrkraftIn).filter((l): l is string[] => Array.isArray(l));
      if (!vereinigeDauerpruefung([gruppenKey], meldungen).length) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
    }

    // Runde 2
    return { runde1, v: vereinigeMitglieder(mitglieder) };
  }

  /**
   * Runde 3 (Daten) für die angegebenen Mitglieder: alle der Klasse oder eine Auswahl daraus. `klasse` sind immer alle Konto-Personen der Klasse: Ob das Fach
   * im Einsatz ist, darf nicht von der Auswahl abhängen. Wirft 503, wenn kein Fach antwortet.
   */
  private async klassenDaten(a: AnsichtAnfrage, gruppenKey: string, runde1: KlassenMitglieder["runde1"], v: Pick<Vereinigung, "personen" | "kuerzel">, klasse: readonly string[] = v.personen): Promise<FachTeil[]> {
    const kopf = this.kopf(a);
    const teile: FachTeil[] = await Promise.all(runde1.map(async (r1): Promise<FachTeil> => {
      const { fach } = r1;
      const nichtUeberIserv = (r1.r.body as MitgliederAntwort | null)?.nichtUeberIserv ?? 0;
      if (r1.status === "nicht-erreichbar") return { fach, status: "nicht-erreichbar", genutzt: null, kinder: [], nichtUeberIserv: 0 };
      if (r1.status === "keine-berechtigung") return { fach, status: "keine-berechtigung", genutzt: null, kinder: [], nichtUeberIserv: 0 };
      const eigeneKuerzel = v.kuerzel.get(fach) ?? [];
      const eintraege = [...v.personen.map((p) => ({ p })), ...eigeneKuerzel.map((k) => ({ k }))];
      if (!eintraege.length) return { fach, status: "keine-daten", genutzt: null, kinder: [], nichtUeberIserv };
      const antworten = await Promise.all(inStuecke(eintraege, MAX_LISTE).map((stueck) => {
        const personen = stueck.flatMap((e) => ("p" in e ? [e.p] : []));
        const kuerzel = stueck.flatMap((e) => ("k" in e ? [e.k] : []));
        const beleg = bildeBeleg({ art: "liste", koordinator: this.deps.eigenesFach, gruppen: [gruppenKey], personen: [...personen, ...kuerzel] }, this.env());
        return this.deps.tor(fach, {
          methode: "POST", pfad: "/personen", fristMs: TEILFRIST_MS, header: kopf,
          body: { gruppe: gruppenKey, koordinator: this.deps.eigenesFach, personen, kuerzel, klasse, beleg, warte: WARTE_FACH_MS },
        });
      }));
      return teilAusAntworten(fach, antworten, nichtUeberIserv);
    }));
    if (teile.every((t) => t.status === "nicht-erreichbar")) throw new HttpError(503, "Die Fächer sind gerade nicht erreichbar. Bitte später erneut versuchen.", { code: "ueberlastet" });
    return teile;
  }

  /** Alle Teilergebnisse einer Klasse: Runde 1 (Mitglieder), Runde 2 (Vereinigung), Runde 3 (Daten). Wirft 404 und 503 wie die beiden Schritte. */
  private async klassenEingabe(a: AnsichtAnfrage, gruppenKey: string, info: { name: string | null; jahrgang: number | null }): Promise<KlasseEingabe> {
    const { runde1, v } = await this.klassenMitglieder(a, gruppenKey);
    const teile = await this.klassenDaten(a, gruppenKey, runde1, v);
    const kal = await this.kalender(a);
    const jetzt = this.uhr();
    return { gruppenKey, name: info.name, jahrgang: info.jahrgang, heute: tagVon(jetzt), stand: jetzt, kalender: kal, teile };
  }

  /** Klasse über alle Fächer */
  async klasse(a: AnsichtAnfrage, gruppenKey: string, info: { name: string | null; jahrgang: number | null }): Promise<KlasseGesamt> {
    return fuehreKlasseZusammen(await this.klassenEingabe(a, gruppenKey, info));
  }

  /** Klassenblatt für den Elternabend (Paket 18): dieselben Runden wie die Klasse, heraus kommen nur verdeckte Zahlen ohne Namen */
  async elternabend(a: AnsichtAnfrage, gruppenKey: string, info: { name: string | null; jahrgang: number | null }): Promise<ElternabendAntwort> {
    return fuehreElternabendZusammen(await this.klassenEingabe(a, gruppenKey, info));
  }

  /**
   * Gesprächsbögen (Paket 18): dieselben Runden wie die Klasse, Daten nur für die gewählten Kinder (Beleg und Zwischenspeicher der Fächer gelten je Liste).
   * Jeder Schlüssel muss in der Vereinigung stehen, sonst 404 für die ganze Anfrage, ohne zu sagen welcher. Lässt sich ein Schlüssel nur deshalb nicht
   * prüfen, weil ein Fach nicht antwortet, 503. `kinder` nennt die geprüften Kinder für das Zugriffsprotokoll.
   */
  async bogen(a: AnsichtAnfrage, gruppenKey: string, info: { name: string | null; jahrgang: number | null }, schluessel: readonly string[]): Promise<{ antwort: GespraechsbogenAntwort; kinder: BogenKind[] }> {
    const { runde1, v } = await this.klassenMitglieder(a, gruppenKey);
    const ausgefallen = new Set(runde1.filter((x) => x.status === "nicht-erreichbar").map((x) => x.fach));
    const personen = new Set(v.personen);
    const kinder: BogenKind[] = [];
    const kuerzel = new Map<string, string[]>();
    let nichtPruefbar = false;
    for (const s of schluessel) {
      if (personen.has(s)) { kinder.push({ schluessel: s, personId: s, nurFach: null }); continue; }
      // „fach:users.id“: Das Fach meldet nur das opake Kürzel, der Koordinator bildet es mit demselben Geheimnis nach
      const trenner = s.indexOf(":");
      const fach = trenner > 0 ? s.slice(0, trenner) : null;
      const k = fach ? kuerzelDesKindes(fach, s.slice(trenner + 1), this.env()) : null;
      if (fach && k && v.kuerzel.get(fach)?.includes(k)) {
        kinder.push({ schluessel: s, personId: null, nurFach: { fach, kindId: s.slice(trenner + 1) } });
        kuerzel.set(fach, [...(kuerzel.get(fach) ?? []), k]);
        continue;
      }
      if (fach ? !ausgefallen.has(fach) : !ausgefallen.size) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
      nichtPruefbar = true;
    }
    if (nichtPruefbar) throw new HttpError(503, "Ein Fach ist gerade nicht erreichbar. Bitte später erneut versuchen.", { code: "ueberlastet" });

    const teile = await this.klassenDaten(a, gruppenKey, runde1, { personen: kinder.flatMap((k) => (k.personId ? [k.personId] : [])), kuerzel }, v.personen);
    const kal = await this.kalender(a);
    const jetzt = this.uhr();
    return { antwort: fuehreBoegenZusammen({ klasse: { gruppenKey, ...info }, heute: tagVon(jetzt), stand: jetzt, kalender: kal, teile, kinder }), kinder };
  }

  // --- Kurzangaben der eigenen Klassen (GET meine) -------------------------------------------------------------------------------

  /**
   * Kinderzahl und Fächer je Klasse für die Auswahl in „Alle Fächer“: nur Runde 1 (Mitglieder, nur IDs und Kürzel, keine Zahlen der Kinder). `kinder` ist die
   * größte Kinderzahl eines Fachs (wie „bekannte Kinder“), `faecher` die Fächer mit Kindern in der Klasse. Antwortet ein Fach nicht oder bestätigt kein Fach
   * die Lehrkraft noch als Lehrkraft der Klasse (Dauerprüfung, nicht bei Admins), fehlen die Angaben dieser Klasse (`null`).
   */
  async klassenKurz(a: AnsichtAnfrage, gruppen: readonly string[]): Promise<Map<string, { kinder: number; faecher: string[] } | null>> {
    const faecher = this.faecher(a.sichtbar);
    const kopf = this.kopf(a);
    const aus = new Map<string, { kinder: number; faecher: string[] } | null>();
    await Promise.all(gruppen.map(async (g) => {
      const runde = await this.parallel(faecher, async (fach) => {
        const r = await this.deps.tor(fach, { methode: "GET", pfad: `/mitglieder/${encodeURIComponent(g)}`, header: kopf, fristMs: TEILFRIST_MS });
        return { fach, r, status: statusAusAntwort(r) };
      });
      if (runde.some((x) => x.status !== "ok" && x.status !== "keine-daten")) { aus.set(g, null); return; }
      const antworten = runde.map((x) => ({ fach: x.fach, m: x.r.body as unknown as MitgliederAntwort }));
      if (!a.b.admin) {
        const meldungen = antworten.map((x) => x.m?.lehrkraftIn).filter((l): l is string[] => Array.isArray(l));
        if (!vereinigeDauerpruefung([g], meldungen).length) { aus.set(g, null); return; }
      }
      const zahlen = antworten.map((x) => ({ fach: x.fach, n: Array.isArray(x.m?.mitglieder) ? x.m.mitglieder.length : 0 }));
      aus.set(g, { kinder: Math.max(0, ...zahlen.map((z) => z.n)), faecher: zahlen.filter((z) => z.n > 0).map((z) => z.fach) });
    }));
    return aus;
  }

  // --- Kind (Konto-Person) --------------------------------------------------------------------------------------------------------

  /**
   * Anker-Runde für ein Kind (Plan 8.2, Klassenweg): Mindestens ein Fach muss „ja“ sagen, und eine der Klassen des Rechts, in denen das Kind Mitglied ist,
   * muss noch eine Lehrkraft-Mitgliedschaft dieser Person haben. Wirft 404 (kein Recht, dieselbe Antwort wie „gibt es nicht“) oder 503 (kein Fach
   * erreichbar) und gibt sonst die Beleg-Kopfzeilen für die Folgeaufrufe zurück. Plattform-Admins (`ohneAnker`) brauchen keine Runde.
   */
  private async pruefeKindAnker(a: AnsichtAnfrage, personId: string): Promise<{ kopf: Record<string, string>; klasse: string | null }> {
    if (a.b.ohneAnker) return { kopf: {}, klasse: null };
    const kopf = this.kopf(a);
    const pfad = `/kind/${encodeURIComponent(personId)}`;
    const runde = await this.parallel(this.faecher(a.sichtbar), async (fach) => {
      const r = await this.deps.tor(fach, { methode: "GET", pfad, query: { modus: "anker" }, header: kopf, fristMs: TEILFRIST_MS });
      return { fach, r, status: statusAusAntwort(r) };
    });
    const antworten = runde.filter((x) => x.r.status === 200).map((x) => ({ fach: x.fach, a: x.r.body as unknown as AnkerAntwort }));
    if (!antworten.length && runde.some((x) => x.status === "nicht-erreichbar")) throw new HttpError(503, "Die Fächer sind gerade nicht erreichbar. Bitte später erneut versuchen.", { code: "ueberlastet" });
    if (!ankerErlaubt(antworten.map((x) => x.a.anker))) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
    // Dauerprüfung: eine Klasse des Kindes hat noch eine Lehrkraft-Mitgliedschaft dieser Person in irgendeinem Fach. Eine andere Klasse der Lehrkraft
    // zählt nicht (wie bei pruefeKindEinesFachs); `lehrkraftIn` nennt schon alle Klassen des Rechts, eine weitere Runde ist nicht nötig
    const meldungen = antworten.map((x) => x.a.lehrkraftIn).filter((l): l is string[] => Array.isArray(l));
    const bestaetigt = vereinigeDauerpruefung(klassenDesKindes(a.b.ankerKlassen, antworten.map((x) => x.a)), meldungen);
    if (!bestaetigt.length) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
    const ja = antworten.find((x) => x.a.anker === "ja")!.fach;
    const beleg = bildeBeleg({ art: "anker", koordinator: this.deps.eigenesFach, gruppen: a.b.ankerKlassen, personen: [personId], anker: ja }, this.env());
    return { kopf: beleg ? { [BELEG_KOPF]: beleg, [KOORDINATOR_KOPF]: this.deps.eigenesFach, [ANKER_KOPF]: ja } : {}, klasse: bestaetigt[0]! };
  }

  /**
   * Kind über alle Fächer. Klassenweg: erst die Anker-Runde (jedes Fach sagt, ob das Kind bei ihm zu einer Klasse der Lehrkraft gehört), sagt kein Fach
   * „ja“, gibt es 404. Einzelkind-Recht und Plattform-Admin brauchen keine Anker-Runde. Danach die Daten aller Fächer, mit dem Beleg „Anker: Fach X“.
   */
  async kind(a: AnsichtAnfrage, personId: string, name: string | null): Promise<KindGesamt> {
    const faecher = this.faecher(a.sichtbar);
    const pfad = `/kind/${encodeURIComponent(personId)}`;
    const { kopf: zusatz, klasse } = await this.pruefeKindAnker(a, personId);
    const teile = await this.parallel(faecher, async (fach): Promise<FachTeil> => {
      const r = await this.deps.tor(fach, { methode: "GET", pfad, query: { warte: String(WARTE_FACH_MS) }, header: this.kopf(a, zusatz), fristMs: TEILFRIST_MS });
      return teilAusAntworten(fach, [r], 0);
    });
    if (teile.every((t) => t.status === "nicht-erreichbar")) throw new HttpError(503, "Die Fächer sind gerade nicht erreichbar. Bitte später erneut versuchen.", { code: "ueberlastet" });
    // gibt es in keinem Fach eine Zeile und keine Berechnung in Arbeit: das Kind gibt es nicht (kein Orakel: dieselbe 404)
    if (teile.every((t) => t.status === "keine-daten" || t.status === "keine-berechtigung" || t.status === "nicht-erreichbar")) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
    const kal = await this.kalender(a);
    const jetzt = this.uhr();
    return { ...fuehreKindZusammen({ personId, nurFach: null, heute: tagVon(jetzt), stand: jetzt, kalender: kal, name, teile }), klasse: klasse ? { gruppenKey: klasse, name: null, jahrgang: null } : null };
  }

  /**
   * Recht auf ein Kind ohne Konto-Zuordnung: Sein Fach sagt, in welchen Klassen des Rechts es Mitglied ist (ohne zu rechnen), und mindestens ein Fach sieht die
   * Lehrkraft noch als Lehrkraft einer dieser Klassen (Dauerprüfung wie bei Klasse und Kind; gefragt werden alle Fächer, sie muss nicht in dem des Kindes
   * Mitglied sein). Plattform-Admins brauchen nur die Antwort des Fachs.
   */
  private async pruefeKindEinesFachs(a: AnsichtAnfrage, fach: string, userId: string): Promise<"ja" | "nein" | "nicht-erreichbar"> {
    if (!this.faecher(a.sichtbar).includes(fach)) return "nein";
    const kopf = this.kopf(a);
    const r = await this.deps.tor(fach, { methode: "GET", pfad: `/kind-fach/${encodeURIComponent(userId)}`, query: { modus: "anker" }, header: kopf, fristMs: TEILFRIST_MS });
    if (statusAusAntwort(r) === "nicht-erreichbar") return "nicht-erreichbar";
    const anker = r.status === 200 ? (r.body as unknown as AnkerAntwort | null) : null;
    if (anker?.anker !== "ja") return "nein";
    if (a.b.admin) return "ja";
    for (const g of anker.gruppen ?? []) {
      const runde = await this.parallel(this.faecher(a.sichtbar), (f) => this.deps.tor(f, { methode: "GET", pfad: `/mitglieder/${encodeURIComponent(g)}`, header: kopf, fristMs: TEILFRIST_MS }));
      const meldungen = runde.map((x) => (x.status === 200 ? (x.body as unknown as MitgliederAntwort | null)?.lehrkraftIn : null)).filter((l): l is string[] => Array.isArray(l));
      if (vereinigeDauerpruefung([g], meldungen).length) return "ja";
    }
    return "nein";
  }

  /** Kind ohne Konto-Zuordnung: (Fach, users.id), das Recht prüft `pruefeKindEinesFachs` */
  async kindEinesFachs(a: AnsichtAnfrage, fach: string, userId: string): Promise<KindGesamt> {
    const recht = await this.pruefeKindEinesFachs(a, fach, userId);
    if (recht === "nicht-erreichbar") throw new HttpError(503, "Das Fach ist gerade nicht erreichbar. Bitte später erneut versuchen.", { code: "ueberlastet" });
    if (recht === "nein") throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
    const r = await this.deps.tor(fach, { methode: "GET", pfad: `/kind-fach/${encodeURIComponent(userId)}`, query: { warte: String(WARTE_FACH_MS) }, header: this.kopf(a), fristMs: TEILFRIST_MS });
    const teil = teilAusAntworten(fach, [r], 0);
    if (teil.status === "nicht-erreichbar") throw new HttpError(503, "Das Fach ist gerade nicht erreichbar. Bitte später erneut versuchen.", { code: "ueberlastet" });
    if (teil.status === "keine-berechtigung" || teil.status === "keine-daten") throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
    const kal = await this.kalender(a);
    const jetzt = this.uhr();
    return fuehreKindZusammen({ personId: null, nurFach: { fach, kindId: userId }, heute: tagVon(jetzt), stand: jetzt, kalender: kal, name: null, teile: [teil] });
  }

  /** Gehört das Kind ohne Konto-Zuordnung zu einer Klasse der Lehrkraft (oder ist sie Plattform-Admin)? Ohne zu rechnen. */
  async kindEinesFachsErlaubt(a: AnsichtAnfrage, fach: string, userId: string): Promise<boolean> {
    return (await this.pruefeKindEinesFachs(a, fach, userId)) === "ja";
  }

  // --- Schule (Paket 12) ----------------------------------------------------------------------------------------------------------

  /**
   * Schulübersicht über alle Fächer in zwei Stufen (Plan 8.3 „Kosten“): Stufe 1 (reine SQL-Aggregate, jedes Fach rechnet für sich) trägt alle
   * Vergleiche und Verläufe, Stufe 2 (classCtx: Hausaufgaben, Zuweisungen) füllt nur die Zahlen der Plattform-Admins nach; sie steht so lange auf
   * `wird-gerechnet`. Das Recht (`schulzahlen` oder Admin) hat die Route schon geprüft; der Koordinator zählt die Kinder über die Konto-Person einmal
   * und schreibt nie Namen, Personen oder Mengen von Schlüsseln in die Antwort. `klassenInfos` liefert Namen der Klassen nur für Admins.
   * Wirft 503, wenn kein Fach antwortet.
   */
  async schule(a: AnsichtAnfrage, klassenInfos: (schluessel: readonly string[]) => ReadonlyMap<string, { name: string; jahrgang: number | null }>): Promise<SchuleGesamt> {
    const faecher = this.faecher(a.sichtbar);
    const kopf = this.kopf(a);
    const jetzt = this.uhr();
    const heute = tagVon(jetzt);
    const kal = await this.kalender(a);
    const v = vergleichsWoche(kal, heute);
    const abfrage = (stufe: "1" | "2"): Record<string, string> => {
      if (stufe === "2") return { stufe, warte: "300" };
      const query: Record<string, string> = { stufe, warte: String(WARTE_FACH_MS) };
      if (v.vorher) query.vergleich = v.vorher.von;
      return query;
    };
    const holen = (fach: string, stufe: "1" | "2"): Promise<SchuleAntwort | null> => this.deps.tor(fach, {
      methode: "GET", pfad: "/schule", header: kopf, fristMs: TEILFRIST_MS,
      query: abfrage(stufe),
    }).then((r) => ({ r, status: statusAusAntwort(r) })).then(({ r, status }) => ({ ...(r.body ?? {}), fach, status } as unknown as SchuleAntwort));
    const teile: SchuleTeil[] = await this.parallel(faecher, async (fach): Promise<SchuleTeil> => {
      const [eins, zwei] = await Promise.all([
        holen(fach, "1"),
        a.b.admin ? holen(fach, "2") : Promise.resolve<SchuleAntwort | null>(null),
      ]);
      const s1 = eins?.status === "ok" ? eins.schule ?? null : null;
      const s2 = zwei?.status === "ok" ? zwei.schule ?? null : null;
      return {
        fach, status: eins?.status ?? "nicht-erreichbar", stufe2: a.b.admin ? zwei?.status ?? "nicht-erreichbar" : "keine-berechtigung",
        stand: eins?.stand, veraltet: eins?.veraltet, s1, s2,
      };
    });
    if (teile.every((t) => t.status === "nicht-erreichbar")) throw new HttpError(503, "Die Fächer sind gerade nicht erreichbar. Bitte später erneut versuchen.", { code: "ueberlastet" });
    const iservKeys = a.b.admin ? [...new Set(teile.flatMap((t) => [...(t.s1?.klassen ?? []), ...(t.s2?.klassen ?? [])]).map((k) => k.iservKey).filter((k): k is string => !!k))] : [];
    return fuehreSchuleZusammen({ heute, stand: jetzt, kalender: kal, admin: a.b.admin, teile, klassenInfos: iservKeys.length ? klassenInfos(iservKeys) : undefined });
  }

  // --- Namen der Einzelkinder ---------------------------------------------------------------------------------------------------

  /** Namen der Kinder mit Einzelkind- oder Admin-Recht: das erste Fach mit einer Zeile liefert den Namen */
  async namen(a: AnsichtAnfrage, personen: readonly string[]): Promise<Record<string, string>> {
    const aus: Record<string, string> = {};
    if (!personen.length) return aus;
    const antworten = await this.parallel(this.faecher(a.sichtbar), (fach) => this.deps.tor(fach, { methode: "POST", pfad: "/namen", header: this.kopf(a), body: { personen: [...personen].slice(0, MAX_LISTE) }, fristMs: TEILFRIST_MS }));
    for (const r of antworten) {
      const namen = (r.body as NamenAntwort | null)?.namen;
      if (r.status === 200 && namen && typeof namen === "object") for (const [p, n] of Object.entries(namen)) if (typeof n === "string" && !(p in aus)) aus[p] = n;
    }
    return aus;
  }
}

const tagVon = (ms: number): string => new Date(ms).toLocaleDateString("sv-SE");

/**
 * Klassen des Rechts, in denen ein Fach mit Anker „ja“ das Kind als Mitglied meldet (`gruppen` der Anker-Antworten), in der Reihenfolge des Rechts. Nur sie
 * zählen für die Dauerprüfung, die erste bestätigte ist der Rückweg der Ansicht. Nie eine fremde Klasse; ohne Meldung leer (dann kein Recht).
 */
export function klassenDesKindes(ankerKlassen: readonly string[], antworten: readonly Pick<AnkerAntwort, "anker" | "gruppen">[]): string[] {
  const gemeldet = new Set(antworten.filter((x) => x.anker === "ja").flatMap((x) => (Array.isArray(x.gruppen) ? x.gruppen : [])));
  return ankerKlassen.filter((g) => gemeldet.has(g));
}

/** Das Teilergebnis eines Fachs aus den Antworten (eine oder mehrere, wenn die Liste in Stücke ging): schlechtester Status gewinnt, Kinder werden vereinigt */
export function teilAusAntworten(fach: string, antworten: readonly TorAntwort[], nichtUeberIserv: number): FachTeil {
  const stati = antworten.map(statusAusAntwort);
  const kinder: FachKind[] = [];
  let genutzt: FachTeil["genutzt"] = null;
  let stand: number | undefined;
  let veraltet = false;
  for (let i = 0; i < antworten.length; i++) {
    const b = antworten[i]!.body as Partial<KinderAntwort> | null;
    if (stati[i] === "ok" && b) {
      if (Array.isArray(b.kinder)) kinder.push(...b.kinder);
      if (b.genutzt) genutzt = genutzt ? { genutzt: genutzt.genutzt || b.genutzt.genutzt, zuweisungen: genutzt.zuweisungen + b.genutzt.zuweisungen, kinderMitAktivitaet: genutzt.kinderMitAktivitaet + b.genutzt.kinderMitAktivitaet } : b.genutzt;
      if (typeof b.stand === "number") stand = stand === undefined ? b.stand : Math.min(stand, b.stand);
      if (b.veraltet) veraltet = true;
    }
  }
  const rang: UebersichtStatus[] = ["nicht-erreichbar", "wird-gerechnet", "konto-nicht-eingeschaltet", "keine-berechtigung", "keine-daten", "ok"];
  const status = rang.find((s) => stati.includes(s)) ?? "keine-daten";
  // teils ok, teils keine-daten (nur ein Stück ohne Treffer): die Kinder der ok-Stücke zählen
  const gesamt: UebersichtStatus = status === "keine-daten" && stati.includes("ok") ? "ok" : status;
  return { fach, status: gesamt, genutzt, stand, veraltet: veraltet || undefined, kinder, nichtUeberIserv };
}
