// Routen der fachübergreifenden Ansichten für den Browser (Plan einheitliche Anmeldung, 8.2 und 8.3 A und B, Paket 11a): /api/konto/uebersicht/…
//
//   GET  /meine                         was die Lehrkraft in „Alle Fächer“ sehen darf (Menüeintrag, Auswahl der Klassen und Einzelkinder);
//                                       ?zahlen=1 mit Kinderzahl und Fächern der eigenen Klassen, antragOffen bei eigenem offenem Antrag
//   GET  /klasse/:gruppenKey            Klasse über alle Fächer (Matrix, Hinweise, Zusammenfassung, Fristen, Verknüpfung)
//   GET  /kind/:personId                Kind über alle Fächer (Konto-Person)
//   GET  /kind-fach/:fach/:userId       Kind ohne Konto-Zuordnung: nur dieses Fach
//   GET  /schule                        Schulübersicht über alle Fächer (Recht `schulzahlen` oder Plattform-Admin, Paket 12; ohne Namen)
//   GET  /schule/export                 dieselbe Ansicht als CSV oder XLSX (?format=csv|xlsx&pseudo=1), 30 Exporte je Stunde und Lehrkraft
//   GET  /klasse/:gruppenKey/export     Klasse über alle Fächer als CSV oder XLSX (?format=csv|xlsx&pseudo=1: Nummern statt Namen)
//   POST /druck/klasse, /druck/kind, /druck/schule  dieselben Ansichten als PDF zum Drucken (Typst, druck.ts): im Körper nur Auswahl und Schalter, die Zahlen kommen
//                                       neu aus den Fächern. Ein Eintrag der Art „druck“ im Zugriffsprotokoll je PDF, VOR der Antwort (sonst 503 ohne PDF)
//   POST /druck/bogen, /druck/elternabend  Gesprächsbögen und Klassenblatt als PDF, nur unter /api/verwaltung/uebersicht: dazu die Texte der Lehrkraft und Namen aus der Klassenliste, falls gerade kein Fach einen liefert
//                                       (Länge begrenzt, nur im Speicher und im Temp-Verzeichnis des Laufs, nie gespeichert oder protokolliert)
//   POST /vorschlag                     „Verknüpfung vorschlagen“: Freitext-Antrag an die Plattform-Admins
//   POST /bogen                         Daten der Gesprächsbögen für 1 bis 60 Kinder einer Klasse (Paket 18), nur unter /api/verwaltung/uebersicht.
//                                       Nur über das Recht an der Klasse, je Kind eine Protokollzeile VOR der Antwort (sonst 503 ohne Daten)
//   GET  /klasse/:gruppenKey/elternabend  Klassenblatt für den Elternabend (Paket 18), nur unter /api/verwaltung/uebersicht: ohne Namen, kleine Zahlen verdeckt;
//                                       Recht, Drosselung und Protokoll wie die Klasse
//
// Der Koordinator ist der Fach-Worker, den der Browser anspricht (jedes der vier Fächer kann es sein). Die Routen prüfen das Recht auf Konto-Ebene
// (konto/ansicht-recht.ts: Konto-Sitzung, Lehrkraft, Recht am Gegenstand; Kind-Sitzung 403, fremder Gegenstand 404, ohne Konto-Sitzung 403 mit Code
// konto-anmeldung statt 401), drosseln über das erste Fach (20 Ansichten je Minute und Person), rufen die Fächer, schreiben einmal je Ansicht und Tag das
// Zugriffsprotokoll (nicht bei Nachfragen zu „wird-gerechnet“) und antworten mit `faecher[]` samt Teilstatus. Alle Antworten sind JSON { error, code }
// bei Fehlern. Die Routen stehen vor der Sitzungs-Middleware des Fachs (ein Fach-Cookie genügt nie, es entsteht nie eine Fach-Sitzung), aber hinter
// dem CSRF-Schutz (/vorschlag legt einen Antrag an, /druck/… und /bogen schreiben nur das Zugriffsprotokoll).
//
// Ohne KONTO_UEBERSICHT oder ohne KONTO_INTERN (Einzelstart, Entwicklung) antworten die Routen mit 404 bzw. 503: Standard geschlossen.

import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { Hono, type Context } from "hono";
import { getCookie } from "hono/cookie";
import { BOGEN_MAX_KINDER, MAX_KLASSEN_KURZ, type ElternabendAntwort, type GespraechsbogenAntwort, type KindGesamt, type MeineUebersicht } from "../../src/shared/kennzahlen.ts";
import { profil } from "../../src/shared/profil.ts";
import { klasseKurz } from "../../src/ui/uebersicht/bogen-logik.ts";
import { blattSperre } from "../../src/ui/uebersicht/elternabend-logik.ts";
import { klassenAnzeige } from "../../src/ui/uebersicht/text.ts";
import { BESETZT_SEKUNDEN, BESETZT_TEXT, istDatenbankBesetzt } from "../db-besetzt.ts";
import { HttpError, readJson } from "../errors.ts";
import { fachSchluessel } from "../fach-db/fach-database.ts";
import { offenerAntragDerSitzung, pruefeAnsichtRecht, pruefeVerwaltungsAnsichtRecht, TEXT_KEIN_RECHT, type Berechtigung, type Gegenstand } from "../konto/ansicht-recht.ts";
import { kontoFach } from "../konto/db.ts";
import { kontoPruefung } from "../konto/sitzung.ts";
import { fachFilterAusFachDb } from "../konto/sichtbare-faecher.ts";
import { istAnkreuzbar } from "../konto/klasse.ts";
import { kontoCookieName } from "../konto/schalter.ts";
import { kontoJetzt } from "../konto/uhr.ts";
import { alleKlassenInfos, klassenInfos, legeVerknuepfungsVorschlagAn, protokolliereAnsicht, protokolliereBoegen, protokolliereDruck, protokolliereExport, VORSCHLAG_MAX_ZEICHEN } from "../konto/uebersicht-daten.ts";
import { gegenstandKind, gegenstandKindFach, gegenstandKlasse } from "../konto/zugriff.ts";
import type { DrosselArt } from "./drossel.ts";
import { druckPdf, pdfAntwort, type DruckVorlage } from "./druck.ts";
import { bogenDruck, druckDatei, elternabendDruck, kindDruck, klasseDruck, liesAusgeblendet, liesBogenEingabe, liesElternabendTexte, liesKlasseEingabe, liesSchuleEingabe, schuleDruck } from "./druck-daten.ts";
import { Koordinator, erzeugeTor, type AnsichtAnfrage, type FachTor } from "./koordinator.ts";
import { EXPORT_FORMATE, klasseBlaetter, schuleBlaetter, type ExportFormat } from "./export.ts";
import { baueDatei } from "./export-datei.ts";
import { internesGeheimnis } from "./intern.ts";

type Umgebung = Record<string, string | undefined>;

const FACH_NAME = /^[a-z]{2,20}$/;

export interface UebersichtRoutenDeps {
  db: DatabaseSync;
  secure: boolean;
  env?: Umgebung;
  /** Fachschlüssel dieses Workers (Standard: aus der Verbindung bzw. dem App-Schlüssel) */
  fach?: string;
  /** die Hono-App der internen Routen dieses Workers (für den Aufruf des eigenen Fachs im Prozess); ohne sie gibt es nur Aufrufe über das Netz */
  intern?: Hono | null;
  /** eigenes Tor (Tests) statt `erzeugeTor` */
  tor?: FachTor;
  uhr?: () => number;
  /** für die fachunabhängige Verwaltung (/api/verwaltung/uebersicht, Paket 17.4): Prüfung ohne Fach-Person, zusätzlich mit Schalter KONTO_VERWALTUNG */
  verwaltung?: boolean;
  /**
   * gemeinsamer Koordinator (uebersichtKoordinator): Fach-Pfad und Verwaltungspfad teilen Drosselung, Nachfrage-Zustand und Aufträge. Ohne Angabe
   * baut jede Instanz ihren eigenen.
   */
  koordinator?: Koordinator;
}

/** Ein Koordinator für mehrere Instanzen der Routen desselben Fachs (/api/konto/uebersicht und /api/verwaltung/uebersicht) */
export function uebersichtKoordinator(deps: Pick<UebersichtRoutenDeps, "db" | "intern" | "env" | "fach" | "tor" | "uhr">): Koordinator {
  const env = () => deps.env ?? process.env;
  const fachKey = deps.fach ?? kontoFach(deps.db) ?? fachSchluessel(profil.key);
  const jetzt = () => (deps.uhr ? deps.uhr() : kontoJetzt(env()));
  const tor = deps.tor ?? erzeugeTor({ eigenesFach: fachKey, eigeneRouten: deps.intern ?? null, env: deps.env });
  return new Koordinator({ tor, eigenesFach: fachKey, env: deps.env, uhr: jetzt });
}

const text = (wert: unknown, was: string, max = 200): string => {
  if (typeof wert !== "string" || !wert.trim() || wert.length > max) throw new HttpError(400, `Ungültige Angabe: ${was}.`, { code: "ungueltig" });
  return wert.trim();
};

/** Gewählte Kinder eines Gesprächsbogens: 1 bis 60 verschiedene Zeilenschlüssel (Konto-Person oder „fach:users.id“) */
const schluesselListe = (wert: unknown): string[] => {
  const liste = Array.isArray(wert) && wert.every((x) => typeof x === "string" && x !== "" && x.length <= 250) ? [...new Set(wert as string[])] : [];
  if (!liste.length || liste.length > BOGEN_MAX_KINDER) throw new HttpError(400, `Ungültige Angabe: Kinder (1 bis ${BOGEN_MAX_KINDER}).`, { code: "ungueltig" });
  return liste;
};

export function uebersichtRouten(deps: UebersichtRoutenDeps): Hono {
  const { db, secure } = deps;
  const env = () => deps.env ?? process.env;
  const opt = () => ({ secure, env: env() });
  const jetzt = () => (deps.uhr ? deps.uhr() : kontoJetzt(env()));
  const koordinator = deps.koordinator ?? uebersichtKoordinator(deps);
  const r = new Hono();
  const pruefe = (c: Context, g: Gegenstand): Berechtigung => (deps.verwaltung ? pruefeVerwaltungsAnsichtRecht : pruefeAnsichtRecht)(db, c, g, opt());

  r.notFound((c) => c.json({ error: TEXT_KEIN_RECHT, code: "nicht-gefunden" }, 404));
  // alle Fehler als JSON { error, code }: Die Oberfläche unterscheidet daran „keine Berechtigung“, „nicht gefunden“ und „Server nicht erreichbar“
  r.onError((fehler, c) => {
    if (fehler instanceof HttpError) return c.json({ ...(fehler.extra ?? {}), error: fehler.message }, fehler.status);
    if (istDatenbankBesetzt(fehler)) { c.header("Retry-After", String(BESETZT_SEKUNDEN)); return c.json({ error: BESETZT_TEXT, code: "ueberlastet" }, 503); }
    console.error("[uebersicht] Unerwarteter Fehler:", fehler);
    return c.json({ error: "Auf dem Server ist ein Fehler passiert. Bitte versuch es gleich nochmal.", code: "fehler" }, 500);
  });

  const kontoCookie = (c: Context): string | null => {
    const name = kontoCookieName(secure);
    const wert = getCookie(c, name);
    return wert && wert.length <= 200 ? `${name}=${wert}` : null;
  };

  /** Ohne das Geheimnis des Verteilers gibt es keinen Weg zu den Fächern (Einzelstart, Entwicklung): Standard geschlossen */
  const geoeffnet = () => {
    if (!internesGeheimnis(env())) throw new HttpError(503, "Diese Ansicht ist in dieser Installation nicht eingerichtet.", { code: "intern-fehlt" });
  };

  /** Welche Fächer diese Person genannt bekommt (Fächer nur für Plattform-Admins) */
  const sichtbar = (b: Berechtigung) => kontoPruefung(() => fachFilterAusFachDb(db, b.personId, env()));

  /** `nachfrage` ist nur dann wahr, wenn der Koordinator für diese Person und Ansicht „wird-gerechnet“ gemeldet hat; das Flag allein genügt nie */
  const anfrage = (c: Context, b: Berechtigung, gegenstand: string): AnsichtAnfrage => ({
    b, sichtbar: sichtbar(b), kontoCookie: kontoCookie(c), nachfrage: koordinator.nachfrageGilt(b.personId, gegenstand, c.req.query("nachfrage") === "1"), jetzt: jetzt(),
  });

  /** Nach der Antwort: Rechnet noch ein Fach, sind Nachfragen zu dieser Ansicht erlaubt, sonst nicht mehr */
  const merke = (a: AnsichtAnfrage, gegenstand: string, faecher: readonly { status: string }[]) =>
    koordinator.merkeAuftrag(a.b.personId, gegenstand, faecher.some((f) => f.status === "wird-gerechnet"), a.nachfrage);

  /** Drosselung über das erste Fach; Ergebnis ist eine fertige 429-Antwort oder null */
  const gedrosselt = async (c: Context, a: AnsichtAnfrage, art: DrosselArt = "ansicht"): Promise<Response | null> => {
    const d = await koordinator.drosseln(a.b.personId, art, a.nachfrage);
    return d ? c.json({ error: "Zu viele Anfragen, bitte kurz warten.", code: "gedrosselt", retryAfter: d.warteSek }, 429, { "Retry-After": String(d.warteSek) }) : null;
  };

  // --- Menü: was darf ich sehen? -------------------------------------------------------------------------------------------------------
  r.get("/meine", async (c) => {
    let b: Berechtigung;
    try {
      b = pruefe(c, { art: "irgendeine" });
    } catch (fehler) {
      // noch kein Recht, aber ein eigener offener Antrag: eine leere Auswahl mit dem Hinweis „Der Antrag ist eingegangen“ (der Menüeintrag bleibt aus)
      if (fehler instanceof HttpError && fehler.status === 403 && fehler.extra?.code === "keine-berechtigung" && internesGeheimnis(env()) && offenerAntragDerSitzung(db, c, opt())) {
        return c.json<MeineUebersicht>({ admin: false, schulzahlen: false, klassen: [], einzelkinder: [], faecher: koordinator.faecher(), antragOffen: true });
      }
      throw fehler;
    }
    geoeffnet();
    const klassen = b.admin ? alleKlassenInfos(db) : [...klassenInfos(db, b.klassen).values()];
    const bekannt = new Set(klassen.map((k) => k.gruppenKey));
    // eine Klasse mit Recht, aber ohne Eintrag im Konto (Name fehlt): mit ihrem Schlüssel statt eines Namens
    for (const g of b.admin ? [] : b.klassen) if (!bekannt.has(g)) klassen.push({ gruppenKey: g, name: "Klasse", jahrgang: null });
    const einzel = b.admin ? [] : b.einzelkinder;
    const namen = einzel.length ? await koordinator.namen(anfrage(c, b, "meine"), einzel) : {};
    // ?zahlen=1 (nur die Auswahlseite, nie der Menüeintrag): Kinderzahl und Fächer der eigenen Klassen, gedrosselt wie eine Ansicht; gedrosselt ohne Zahlen
    let kurz = new Map<string, { kinder: number; faecher: string[] } | null>();
    const eigene = b.admin ? [] : b.klassen.filter(istAnkreuzbar);
    if (c.req.query("zahlen") === "1" && eigene.length > 0 && eigene.length <= MAX_KLASSEN_KURZ) {
      const a = anfrage(c, b, "meine");
      if (!(await koordinator.drosseln(b.personId, "ansicht", false))) kurz = await koordinator.klassenKurz(a, eigene);
    }
    return c.json<MeineUebersicht>({
      admin: b.admin, schulzahlen: b.schulzahlen,
      klassen: klassen.map((k) => {
        const z = kurz.get(k.gruppenKey);
        return { gruppenKey: k.gruppenKey, name: k.name, jahrgang: k.jahrgang, ...(z ? { kinder: z.kinder, faecher: z.faecher } : {}) };
      }),
      einzelkinder: einzel.map((personId) => ({ personId, name: namen[personId] ?? null })),
      faecher: koordinator.faecher(sichtbar(b)),
      ...(!b.admin && offenerAntragDerSitzung(db, c, opt()) ? { antragOffen: true } : {}),
    });
  });

  // --- Klasse ----------------------------------------------------------------------------------------------------------------------------------
  r.get("/klasse/:gruppenKey", async (c) => {
    const gruppenKey = c.req.param("gruppenKey");
    const b = pruefe(c, { art: "klasse", gruppenKey });
    if (!istAnkreuzbar(gruppenKey)) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
    geoeffnet();
    const gegenstand = gegenstandKlasse(gruppenKey);
    const a = anfrage(c, b, gegenstand);
    const zu = await gedrosselt(c, a);
    if (zu) return zu;
    const info = klassenInfos(db, [gruppenKey]).get(gruppenKey);
    const gesamt = await koordinator.klasse(a, gruppenKey, { name: info?.name ?? null, jahrgang: info?.jahrgang ?? null });
    if (!a.nachfrage) protokolliereAnsicht(db, b.personId, "klasse", gegenstand, jetzt());
    merke(a, gegenstand, gesamt.faecher);
    return c.json(gesamt);
  });

  // --- Schule über alle Fächer (Paket 12) ---------------------------------------------------------------------------------------------------------
  r.get("/schule", async (c) => {
    const b = pruefe(c, { art: "schule" });
    geoeffnet();
    const a = anfrage(c, b, "schule");
    const zu = await gedrosselt(c, a);
    if (zu) return zu;
    const gesamt = await koordinator.schule(a, (keys) => new Map([...klassenInfos(db, keys)].map(([k, i]) => [k, { name: i.name, jahrgang: i.jahrgang }])));
    if (!a.nachfrage) protokolliereAnsicht(db, b.personId, "schule", "schule", jetzt());
    merke(a, "schule", gesamt.faecher.flatMap((f) => [{ status: f.status }, { status: f.stufe2 }]));
    return c.json(gesamt);
  });

  // --- Export (CSV und XLSX) am Koordinator --------------------------------------------------------------------------------------------------------
  /**
   * Gemeinsamer Ablauf: Format prüfen, über das erste Fach drosseln (Ausfall des Zählers sperrt den Export, 503), Daten holen, nur vollständige Daten
   * herausgeben (rechnet noch ein Fach: 409), den Export protokollieren (gelingt das nicht: 503, keine Datei) und die Datei ohne Zwischenspeicher senden.
   */
  const exportiere = async <T extends { faecher: readonly { status: string; stufe2?: string }[] }>(
    c: Context, b: Berechtigung, gegenstand: string, kern: string, holen: (a: AnsichtAnfrage) => Promise<T>, blaetter: (g: T, pseudo: boolean) => import("../xlsx.ts").XSheet[],
  ): Promise<Response> => {
    const format = c.req.query("format") ?? "xlsx";
    if (!EXPORT_FORMATE.includes(format as ExportFormat)) throw new HttpError(400, "Ungültige Angabe: Format (csv oder xlsx).", { code: "ungueltig" });
    const pseudo = c.req.query("pseudo") === "1";
    const a: AnsichtAnfrage = { b, sichtbar: sichtbar(b), kontoCookie: kontoCookie(c), nachfrage: false, jetzt: jetzt() };
    const d = await koordinator.drosseln(b.personId, "export", false);
    if (d) return c.json({ error: "Zu viele Exporte, bitte später noch einmal versuchen.", code: "gedrosselt", retryAfter: d.warteSek }, 429, { "Retry-After": String(d.warteSek) });
    const gesamt = await holen(a).catch(async (fehler: unknown) => { await koordinator.erstatteDrossel(b.personId, "export"); throw fehler; });
    if (gesamt.faecher.some((f) => f.status === "wird-gerechnet" || f.stufe2 === "wird-gerechnet")) {
      // es gibt keine Datei: Der Wiederholungsversuch soll eines der 30 Exporte je Stunde nicht verbrauchen
      await koordinator.erstatteDrossel(b.personId, "export");
      throw new HttpError(409, "Die Zahlen werden noch gerechnet. Bitte in einer Minute noch einmal exportieren.", { code: "wird-gerechnet" });
    }
    try { protokolliereExport(db, b.personId, "export", gegenstand, jetzt()); } catch (fehler) {
      console.error(`[konto] Export nicht protokolliert, keine Datei: ${(fehler as Error).message}`);
      throw new HttpError(503, "Der Export ist gerade nicht möglich. Bitte später erneut versuchen.", { code: "ueberlastet" });
    }
    const datei = baueDatei(blaetter(gesamt, pseudo), format as ExportFormat, kern, jetzt());
    return c.body(typeof datei.inhalt === "string" ? datei.inhalt : (datei.inhalt as Uint8Array<ArrayBuffer>), 200, {
      "Content-Type": datei.typ, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `attachment; filename="${datei.name}"; filename*=UTF-8''${encodeURIComponent(datei.name)}`,
    });
  };

  r.get("/schule/export", async (c) => {
    const b = pruefe(c, { art: "schule" });
    geoeffnet();
    return exportiere(c, b, "schule", "Schulübersicht",
      (a) => koordinator.schule(a, (keys) => new Map([...klassenInfos(db, keys)].map(([k, i]) => [k, { name: i.name, jahrgang: i.jahrgang }]))),
      (g, pseudo) => schuleBlaetter(g, { pseudo }));
  });

  r.get("/klasse/:gruppenKey/export", async (c) => {
    const gruppenKey = c.req.param("gruppenKey");
    const b = pruefe(c, { art: "klasse", gruppenKey });
    if (!istAnkreuzbar(gruppenKey)) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
    geoeffnet();
    const info = klassenInfos(db, [gruppenKey]).get(gruppenKey);
    return exportiere(c, b, gegenstandKlasse(gruppenKey), info?.name ? klassenAnzeige(info.name, info.jahrgang) : "Klasse ohne Namen",
      (a) => koordinator.klasse(a, gruppenKey, { name: info?.name ?? null, jahrgang: info?.jahrgang ?? null }),
      (g, pseudo) => klasseBlaetter(g, { pseudo }));
  });

  // --- Druck als PDF ------------------------------------------------------------------------------------------------------------------------------------
  /**
   * Gemeinsamer Ablauf: über das erste Fach drosseln, die Zahlen wie für die Ansicht neu holen (vom Browser kommen nur Auswahl, Schalter und Texte), nur
   * vollständige Zahlen drucken (rechnet noch ein Fach: 409), das PDF setzen und den Druck genau einmal protokollieren, VOR der Antwort (gelingt das nicht: 503
   * ohne PDF). Rechnet noch ein Fach oder liegt es am Server, verbraucht der Versuch keinen der 30 Exporte je Stunde.
   */
  const drucke = async <T>(c: Context, b: Berechtigung, o: {
    art?: DrosselArt; gegenstand: string; vorlage: DruckVorlage; datei: string;
    holen: (a: AnsichtAnfrage) => Promise<T>;
    /** Status der Fächer, auf die es ankommt */
    status: (g: T) => readonly string[];
    daten: (g: T) => unknown;
    /** Gesprächsbögen: die Kinder dieses Drucks (Gegenstände des Protokolls) */
    boegen?: (g: T) => readonly string[];
  }): Promise<Response> => {
    const art = o.art ?? "ansicht";
    const a: AnsichtAnfrage = { b, sichtbar: sichtbar(b), kontoCookie: kontoCookie(c), nachfrage: false, jetzt: jetzt() };
    const zu = await gedrosselt(c, a, art);
    if (zu) return zu;
    try {
      const g = await o.holen(a);
      if (o.status(g).includes("wird-gerechnet")) throw new HttpError(409, "Die Zahlen werden noch gerechnet. Bitte in einer Minute noch einmal drucken.", { code: "wird-gerechnet" });
      const pdf = await druckPdf(o.vorlage, o.daten(g));
      try { protokolliereDruck(db, b.personId, o.gegenstand, o.boegen?.(g) ?? [], jetzt()); } catch (fehler) {
        console.error(`[konto] Druck nicht protokolliert, kein PDF: ${(fehler as Error).message}`);
        throw new HttpError(503, "Das Drucken ist gerade nicht möglich. Bitte später erneut versuchen.", { code: "ueberlastet" });
      }
      return pdfAntwort(c, pdf, o.datei);
    } catch (fehler) {
      // nur was nicht an der Anfrage liegt: Sonst ließe sich die Abfrage aller Fächer mit einem fremden Kind in der Auswahl beliebig oft auslösen
      const unverschuldet = !(fehler instanceof HttpError) || fehler.status >= 500 || fehler.extra?.code === "wird-gerechnet";
      if (art === "export" && unverschuldet) await koordinator.erstatteDrossel(b.personId, art);
      throw fehler;
    }
  };
  const infoVon = (gruppenKey: string) => {
    const info = klassenInfos(db, [gruppenKey]).get(gruppenKey);
    return { name: info?.name ?? null, jahrgang: info?.jahrgang ?? null };
  };
  /** Recht an der Klasse aus dem Körper; zuerst das Recht an irgendeiner Klasse (eine Kind-Sitzung bekommt 403, nie 400 wegen des Körpers) */
  const klasseAusKoerper = async (c: Context) => {
    pruefe(c, { art: "klassen" });
    const body = await readJson(c);
    const gruppenKey = text(body.gruppenKey, "Klasse", 300);
    const b = pruefe(c, { art: "klasse", gruppenKey });
    if (!istAnkreuzbar(gruppenKey)) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
    geoeffnet();
    const info = infoVon(gruppenKey);
    return { b, body, gruppenKey, info, kurz: klasseKurz({ gruppenKey, ...info }) };
  };

  r.post("/druck/schule", async (c) => {
    const b = pruefe(c, { art: "schule" });
    const eingabe = liesSchuleEingabe(await readJson(c));
    geoeffnet();
    return drucke(c, b, {
      gegenstand: "schule", vorlage: "ansicht", datei: druckDatei("Schuluebersicht"),
      holen: (a) => koordinator.schule(a, (keys) => new Map([...klassenInfos(db, keys)].map(([k, i]) => [k, { name: i.name, jahrgang: i.jahrgang }]))),
      // die Stufe 2 sieht nur der Plattform-Admin
      status: (g) => g.faecher.flatMap((f) => [f.status, ...(g.admin ? [f.stufe2] : [])]), daten: (g) => schuleDruck(g, eingabe),
    });
  });

  r.post("/druck/klasse", async (c) => {
    const { b, body, gruppenKey, info, kurz } = await klasseAusKoerper(c);
    const eingabe = liesKlasseEingabe(body);
    return drucke(c, b, {
      gegenstand: gegenstandKlasse(gruppenKey), vorlage: "ansicht", datei: druckDatei(/^klasse/i.test(kurz) ? "" : "Klasse", kurz, { hinweise: "Hinweise", matrix: "Matrix", zusammenfassung: "Zusammenfassung" }[eingabe.ansicht]),
      holen: (a) => koordinator.klasse(a, gruppenKey, info), status: (g) => g.faecher.map((f) => f.status), daten: (g) => klasseDruck(g, eingabe),
    });
  });

  r.post("/druck/kind", async (c) => {
    pruefe(c, { art: "irgendeine" });
    const body = await readJson(c);
    const ausgeblendet = liesAusgeblendet(body.ausgeblendet);
    const gemeinsam = { vorlage: "ansicht" as const, datei: druckDatei("Kind-alle-Faecher"), status: (g: KindGesamt) => g.faecher.map((f) => f.status), daten: (g: KindGesamt) => kindDruck(g, ausgeblendet) };
    if (body.personId === undefined) {
      // Kind ohne Konto-Zuordnung (nur ein Fach): wie die Ansicht, Recht an den Klassen
      const fach = text(body.fach, "Fach", 20);
      const userId = text(body.userId, "Kind", 200);
      if (!FACH_NAME.test(fach)) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
      const b = pruefe(c, { art: "klassen" });
      geoeffnet();
      return drucke(c, b, { ...gemeinsam, gegenstand: gegenstandKindFach(fach, userId), holen: (a) => koordinator.kindEinesFachs(a, fach, userId) });
    }
    const personId = text(body.personId, "Kind", 200);
    const b = pruefe(c, { art: "kind", personId });
    geoeffnet();
    return drucke(c, b, {
      ...gemeinsam, gegenstand: gegenstandKind(personId),
      holen: async (a) => { const g = await koordinator.kind(a, personId, null); return g.klasse ? { ...g, klasse: { ...g.klasse, ...infoVon(g.klasse.gruppenKey) } } : g; },
    });
  });

  if (deps.verwaltung) r.post("/druck/bogen", async (c) => {
    const { b, body, gruppenKey, info, kurz } = await klasseAusKoerper(c);
    const kinder = schluesselListe(body.kinder);
    const eingabe = liesBogenEingabe(body, kinder, koordinator.faecher(sichtbar(b)));
    return drucke(c, b, {
      art: kinder.length === 1 ? "ansicht" : "export", gegenstand: gegenstandKlasse(gruppenKey), vorlage: "bogen", datei: druckDatei(kinder.length === 1 ? "Gespraechsbogen" : "Gespraechsboegen", kurz),
      holen: (a) => koordinator.bogen(a, gruppenKey, info, kinder), status: (g) => g.antwort.faecher.map((f) => f.status), daten: (g) => bogenDruck(g.antwort, eingabe),
      boegen: (g) => g.kinder.map((k) => (k.nurFach ? gegenstandKindFach(k.nurFach.fach, k.nurFach.kindId) : gegenstandKind(k.personId!))),
    });
  });

  if (deps.verwaltung) r.post("/druck/elternabend", async (c) => {
    const { b, body, gruppenKey, info, kurz } = await klasseAusKoerper(c);
    const texte = liesElternabendTexte(body);
    return drucke(c, b, {
      gegenstand: gegenstandKlasse(gruppenKey), vorlage: "elternabend", datei: druckDatei("Elternabend", kurz),
      holen: async (a) => {
        const blatt = await koordinator.elternabend(a, gruppenKey, info);
        // dieselben Gründe wie am Bildschirm: zu wenige Kinder oder zurzeit keine Zahlen
        const sperre = blattSperre(blatt);
        if (sperre && sperre.art !== "rechnet") throw new HttpError(409, sperre.text, { code: sperre.art });
        return blatt;
      },
      status: (g) => g.faecher.map((f) => f.status), daten: (g) => elternabendDruck(g, texte),
    });
  });

  // --- Kind (Konto-Person) ---------------------------------------------------------------------------------------------------------------------
  r.get("/kind/:personId", async (c) => {
    const personId = c.req.param("personId");
    const gegenstand: Gegenstand = { art: "kind", personId };
    const b = pruefe(c, gegenstand);
    geoeffnet();
    const gegenstandKey = gegenstandKind(personId);
    const a = anfrage(c, b, gegenstandKey);
    const zu = await gedrosselt(c, a);
    if (zu) return zu;
    const gesamt = await koordinator.kind(a, personId, null);
    if (!a.nachfrage) protokolliereAnsicht(db, b.personId, "kind", gegenstandKey, jetzt());
    merke(a, gegenstandKey, gesamt.faecher);
    // Rückweg „Klasse 7c“: Name und Jahrgang aus dem Konto (die Klasse gehört zum Recht dieser Lehrkraft, der Koordinator nennt nur deren Schlüssel)
    if (gesamt.klasse) {
      const info = klassenInfos(db, [gesamt.klasse.gruppenKey]).get(gesamt.klasse.gruppenKey);
      gesamt.klasse = { gruppenKey: gesamt.klasse.gruppenKey, name: info?.name ?? null, jahrgang: info?.jahrgang ?? null };
    }
    return c.json(gesamt);
  });

  // --- Kind ohne Konto-Zuordnung: (Fach, users.id) ---------------------------------------------------------------------------------------------
  r.get("/kind-fach/:fach/:userId", async (c) => {
    const fach = c.req.param("fach");
    const userId = c.req.param("userId");
    if (!FACH_NAME.test(fach) || userId.length > 200) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
    const b = pruefe(c, { art: "klassen" });
    geoeffnet();
    const gegenstand = gegenstandKindFach(fach, userId);
    const a = anfrage(c, b, gegenstand);
    const zu = await gedrosselt(c, a);
    if (zu) return zu;
    const gesamt = await koordinator.kindEinesFachs(a, fach, userId);
    if (!a.nachfrage) protokolliereAnsicht(db, b.personId, "kind", gegenstand, jetzt());
    merke(a, gegenstand, gesamt.faecher);
    return c.json(gesamt);
  });

  // --- Gesprächsbögen (Paket 18): nur in der Verwaltung an der Wurzel -----------------------------------------------------------------------------
  if (deps.verwaltung) r.post("/bogen", async (c) => {
    c.header("Cache-Control", "no-store");
    // zuerst das Recht an irgendeiner Klasse (eine Kind-Sitzung bekommt 403, nie 400 wegen des Körpers), danach der Körper und das Recht an dieser Klasse
    pruefe(c, { art: "klassen" });
    const body = await readJson(c);
    const gruppenKey = text(body.gruppenKey, "Klasse", 300);
    const kinder = schluesselListe(body.kinder);
    const b = pruefe(c, { art: "klasse", gruppenKey });
    if (!istAnkreuzbar(gruppenKey)) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
    geoeffnet();
    // Eine Nachfrage gilt nur für dieselbe Klasse UND dieselbe Auswahl: Sonst ließen sich nach „wird-gerechnet“ weitere Kinder ohne Protokolleintrag laden
    const gegenstand = `bogen:${gruppenKey}:${crypto.createHash("sha256").update(JSON.stringify([...kinder].sort())).digest("hex")}`;
    const a = anfrage(c, b, gegenstand);
    const art = kinder.length === 1 ? "ansicht" : "export";
    const zu = await gedrosselt(c, a, art);
    if (zu) return zu;
    // kommt wegen eines Ausfalls nichts zustande, verbraucht der Versuch keinen der 30 Exporte je Stunde (eine Nachfrage hat nichts gezählt)
    const erstatte = async () => { if (art === "export" && !a.nachfrage) await koordinator.erstatteDrossel(b.personId, art); };
    const info = klassenInfos(db, [gruppenKey]).get(gruppenKey);
    const ergebnis = await koordinator.bogen(a, gruppenKey, { name: info?.name ?? null, jahrgang: info?.jahrgang ?? null }, kinder).catch(async (fehler: unknown) => {
      if (fehler instanceof HttpError && fehler.status === 503) await erstatte();
      throw fehler;
    });
    // auch die erste Antwort mit „wird-gerechnet“ steht im Protokoll, sie kann schon Namen und Zahlen enthalten
    if (!a.nachfrage) {
      try {
        protokolliereBoegen(db, b.personId, ergebnis.kinder.map((k) => (k.nurFach ? gegenstandKindFach(k.nurFach.fach, k.nurFach.kindId) : gegenstandKind(k.personId!))), jetzt());
      } catch (fehler) {
        console.error(`[konto] Gesprächsbogen nicht protokolliert, keine Daten: ${(fehler as Error).message}`);
        await erstatte();
        throw new HttpError(503, "Der Gesprächsbogen ist gerade nicht möglich. Bitte später erneut versuchen.", { code: "ueberlastet" });
      }
    }
    merke(a, gegenstand, ergebnis.antwort.faecher);
    return c.json<GespraechsbogenAntwort>(ergebnis.antwort);
  });

  // --- Klassenblatt für den Elternabend (Paket 18): nur in der Verwaltung an der Wurzel ------------------------------------------------------------
  if (deps.verwaltung) r.get("/klasse/:gruppenKey/elternabend", async (c) => {
    c.header("Cache-Control", "no-store");
    const gruppenKey = c.req.param("gruppenKey");
    const b = pruefe(c, { art: "klasse", gruppenKey });
    if (!istAnkreuzbar(gruppenKey)) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
    geoeffnet();
    // eigener Auftrag: „wird-gerechnet“ beim Blatt erlaubt keine freie Nachfrage zur Klassenansicht mit Namen und umgekehrt
    const auftrag = `elternabend:${gruppenKey}`;
    const a = anfrage(c, b, auftrag);
    const zu = await gedrosselt(c, a);
    if (zu) return zu;
    const info = klassenInfos(db, [gruppenKey]).get(gruppenKey);
    const blatt = await koordinator.elternabend(a, gruppenKey, { name: info?.name ?? null, jahrgang: info?.jahrgang ?? null });
    if (!a.nachfrage) protokolliereAnsicht(db, b.personId, "elternabend", gegenstandKlasse(gruppenKey), jetzt());
    merke(a, auftrag, blatt.faecher);
    return c.json<ElternabendAntwort>(blatt);
  });

  // --- „Verknüpfung vorschlagen“ ---------------------------------------------------------------------------------------------------------------
  r.post("/vorschlag", async (c) => {
    // zuerst das Recht (eine Kind-Sitzung bekommt 403, nie 400 wegen des Körpers), danach der Körper und das Recht an der angegebenen Klasse
    pruefe(c, { art: "klassen" });
    const body = await readJson(c);
    const gruppenKey = text(body.gruppenKey, "Klasse", 300);
    const fach = text(body.fach, "Fach", 20).toLowerCase();
    const kindId = text(body.kindId, "Kind");
    const freitext = body.text === undefined || body.text === null || body.text === "" ? null : text(body.text, "Text", VORSCHLAG_MAX_ZEICHEN);
    if (!FACH_NAME.test(fach)) throw new HttpError(400, "Ungültige Angabe: Fach.", { code: "ungueltig" });
    const b = pruefe(c, { art: "klasse", gruppenKey });
    if (!istAnkreuzbar(gruppenKey)) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
    geoeffnet();
    if (!(await koordinator.kindEinesFachsErlaubt(anfrage(c, b, "vorschlag"), fach, kindId))) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
    const klasse = klassenInfos(db, [gruppenKey]).get(gruppenKey)?.name;
    const ergebnis = legeVerknuepfungsVorschlagAn(db, {
      personId: b.personId, fach, kindUserId: kindId, jetzt: new Date(jetzt()).toISOString(),
      text: [klasse ? `Klasse ${klasse}` : null, freitext].filter(Boolean).join(": ") || null,
    });
    if (ergebnis === "zu-viele") throw new HttpError(409, "Es liegen schon viele offene Anträge vor. Bitte zuerst die offenen Anträge abwarten.", { code: "zu-viele-antraege" });
    // dieselbe Antwort mit und ohne Gegenstück in einem anderen Fach: kein Orakel
    return c.json({ ok: true as const });
  });

  return r;
}
