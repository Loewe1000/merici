// Routen der Klassenleitung (Plan einheitliche Anmeldung, 8.1, Paket 9): /api/konto/klassenlehrkraft/*. Zwei Gruppen:
//
//   Lehrkraft (Konto-Sitzung dieses Browsers, Lehrkraft-Zuordnung in diesem Fach mit frischem claims_stand):
//       GET /                      „Ich bin Klassenlehrkraft von …“: meine Klassen (Klassengruppen mit IServ-Mitgliedschaft), meine Zeilen, Verlängerungen,
//                                  Einzelkinder, bei KLASSENLEHRKRAFT_BESTAETIGUNG=zweite-lehrkraft die Anträge, die ich als bestätigte Lehrkraft bestätigen darf
//       POST /antrag               Antrag für eine Klasse (auch die Verlängerung)
//       POST /kind/antrag          Antrag für ein einzelnes Kind (immer Bestätigung durch Plattform-Admins)
//       POST /:id/beenden          eigenen Antrag zurücknehmen oder von der Klassenleitung zurücktreten
//       POST /kind/:id/beenden     dasselbe für ein Einzelkind-Recht
//       POST /:id/bestaetigen      nur mit zweite-lehrkraft, nur als Kette
//   Plattform-Admin (KONTO_ADMIN_UUIDS, frische Anmeldung für jede Änderung, konto/plattform-admin.ts): /plattform/*
//       GET /plattform/klassenleitung   offene Anträge (Namen und Belege), Verlängerungen, aktive Zuordnungen, Klassen, Rechte, Übernahme
//       POST /plattform/antraege/:id/(bestaetigen|ablehnen), /plattform/kinder/:id/(bestaetigen|ablehnen)
//       POST /plattform/eintragen       direkt eintragen (Klasse und Lehrkraft), quelle admin oder liste
//       POST /plattform/eintraege/:id/widerrufen, /plattform/kinder/:id/widerrufen
//       POST /plattform/liste           Liste (Klasse, Lehrkraft) als Vorschlagsquelle einlesen: nur Vorschläge, nichts wird gespeichert
//       POST /plattform/rechte, /plattform/rechte/widerrufen, /plattform/rechte/uebernahme   Rechte ansicht-admin und schulzahlen
//
// Schalter KONTO_UEBERSICHT (Standard aus): ohne ihn antworten alle Routen mit 404 (Code uebersicht-aus). Ohne laufende Konto-Schicht ebenso
// (Code konto-aus). Alles fail-closed (503). Kein Name in den Antworten außer aus den Fach-Zeilen zur Anfragezeit und den Namensfeldern offener
// Anträge. Ohne Laufzeit-Import von @app.

import type { DatabaseSync } from "node:sqlite";
import { Hono, type Context } from "hono";
import { HttpError, readJson } from "../errors.ts";
import { classKey } from "../../src/shared/roster-types.ts";
import { kontoAudit } from "./audit.ts";
import { alle, eine, type KontoRoh } from "./db.ts";
import { legeFreigabeAn } from "./freigabe.ts";
import { klassenDerLehrkraft, istAnkreuzbar, klassenSchluessel } from "./klasse.ts";
import { ueberUmgebungsanbieter } from "./klassen-mitglieder.ts";
import {
  aktiveKlassen, aktiveZeilenDerKlasse, beantrageEinzelkind, beantrageKlasse, bestaetigeEinzelkind, bestaetigeKlasse, beendeEigene, beendeEinzelkind, eigeneKinderZeilen,
  KlassenFehler, lehneEinzelkindAb, lehneKlasseAb, MAX_AKTIVE_JE_KLASSE, offeneAntraege, trageKlasseEin, verlaengerungen, widerrufeKlasse, zeilenDerLehrkraft, zuBestaetigenVon, type KlassenFehlerCode,
} from "./klassenlehrkraft.ts";
import { KontoFehler, waehlePerson } from "./operationen.ts";
import { personDerFachPerson, zielPerson } from "./personen.ts";
import { plattformAdminDerAnfrage, verlangeFrisch, verlangePlattformAdmin, zweitbestaetigungAktiv, type PlattformAdminSicht } from "./plattform-admin.ts";
import { alleRechte, istRechtArt, vergibRecht, widerrufeRecht, type RechtArt } from "./recht.ts";
import { klassenlehrkraftBestaetigung, kontoUebersichtAn, plattformAdminUuids } from "./schalter.ts";
import { kontoKontext, kontoPruefung, kontoSitzungDesBrowsers, type KontoKontext } from "./sitzung.ts";
import { kontoJetzt } from "./uhr.ts";

type Umgebung = Record<string, string | undefined>;

const FACH_NAME = /^[a-z]{2,20}$/;
const MAX_LISTE_ZEILEN = 400;
const MAX_LISTE_ZEICHEN = 100_000;
/** Frist der Anmeldung für Anträge der Lehrkraft (wie die Rechteprüfung, ansicht-recht.ts): 7 Tage */
const FRISCHE_MS = 7 * 86_400_000;

export interface KlassenleitungAbhaengigkeiten {
  db: DatabaseSync;
  secure: boolean;
  /** angemeldete Fach-Person dieser Anfrage (users.id, role) oder null */
  fachUser: (c: Context) => { id: string; role: string } | null;
  /** users.id aller Admins DIESES Fachs (isAdmin des Fachs): nur für die Einmal-Übernahme als ansicht-admin; fehlt es, bleibt die Liste leer */
  fachAdmins?: () => string[];
  env?: Umgebung;
  /** Uhr in Millisekunden (nur Tests; sonst die Uhr der Konto-Schicht, uhr.ts) */
  jetzt?: () => number;
  /** Anderer Prüfer des Plattform-Admins (fachunabhängige Verwaltung, Paket 17); ohne Angabe plattformAdminDerAnfrage mit der Fach-Lehrkraft */
  pruefer?: (k: KontoKontext, c: Context, jetzt: number) => PlattformAdminSicht | null;
  /**
   * Konto-Personen der Fach-Admins für die Einmal-Übernahme (Verwaltung an der Wurzel: Admins aller Fächer). Ohne Angabe die Admins dieses Fachs
   * aus fachAdmins.
   */
  fachAdminPersonen?: (c: Context, k: KontoKontext) => string[];
  /** In welchen Fächern ist eine dieser Personen Admin? Nur zur Anzeige in der Liste der Einmal-Übernahme (Verwaltung an der Wurzel) */
  fachAdminFaecher?: (c: Context, personId: string) => string[];
}

const tabelleDa = (roh: KontoRoh, name: string) => !!eine(roh, "SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = ?", name);

/** Name einer Fach-Person aus ihrer Fach-Zeile (zur Anfragezeit) oder null */
function fachName(roh: KontoRoh, fach: string, userId: string): string | null {
  if (!FACH_NAME.test(fach) || !tabelleDa(roh, `${fach}__users`)) return null;
  return eine<{ name: string | null }>(roh, `SELECT name FROM "${fach}__users" WHERE id = ?`, userId)?.name ?? null;
}

/** Name einer Konto-Person aus der ersten Zuordnung, deren Fach-Zeile es gibt (bevorzugt `fach`) */
function personName(roh: KontoRoh, personId: string, bevorzugt?: string): string {
  const zeilen = alle<{ fach: string; user_id: string }>(roh, "SELECT fach, user_id FROM konto__zuordnung WHERE person_id = ? ORDER BY fach", personId);
  zeilen.sort((a, b) => Number(b.fach === bevorzugt) - Number(a.fach === bevorzugt));
  for (const z of zeilen) {
    const n = fachName(roh, z.fach, z.user_id);
    if (n) return n;
  }
  return "";
}

/** Eine Regel der Klassenleitung verbietet die Aktion: 404 bei „unbekannt“, 403 bei fehlender Berechtigung, sonst 409 mit festem Code; nichts wurde geändert */
function alsHttp(e: unknown): never {
  if (e instanceof KlassenFehler) {
    const status = e.code === "unbekannt" || e.code === "klasse-unbekannt" || e.code === "kind-unbekannt" ? 404 : e.code === "keine-berechtigung" ? 403 : 409;
    throw new HttpError(status, e.message, { code: e.code satisfies KlassenFehlerCode });
  }
  if (e instanceof KontoFehler) throw new HttpError(e.code === "unbekannt" ? 404 : 409, e.message, { code: e.code });
  throw e;
}
function mitFehlern<T>(f: () => T): T {
  try {
    return f();
  } catch (e) {
    return alsHttp(e);
  }
}

const text = (wert: unknown, was: string, max = 200): string => {
  if (typeof wert !== "string" || !wert.trim() || wert.length > max) throw new HttpError(400, `Ungültige Angabe: ${was}.`);
  return wert.trim();
};

/** Namen für den Vergleich in der Liste: klein, ohne Satzzeichen, Wörter sortiert („Müller, Anna“ und „Anna Müller“ sind gleich) */
export const namensSchluessel = (name: string): string =>
  name.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean).sort().join(" ");

export interface ListenVorschlag {
  klasseText: string;
  lehrkraftText: string;
  klasse: { gruppenKey: string; name: string } | null;
  lehrkraft: { personId: string; name: string } | null;
  /** beide eindeutig gefunden: der Vorschlag lässt sich mit einem Klick eintragen */
  eindeutig: boolean;
  hinweis: string | null;
}

/**
 * Liest eine Liste „Klasse; Lehrkraft“ (je Zeile, getrennt durch Semikolon, Tabulator oder Komma) als Vorschlagsquelle: Jede Zeile wird gegen die
 * bekannten Klassen (konto__klasse) und die Namen der Lehrkräfte mit Zuordnung (Fach-Zeilen) gehalten. Gespeichert wird nichts, die Plattform-Admins
 * ordnen von Hand zu (Eintragen mit quelle `liste`). Nur ankreuzbare Klassen (uuid, act) zählen.
 */
export function leseListe(roh: KontoRoh, textListe: string): { zeilen: ListenVorschlag[]; gesamt: number; abgeschnitten: boolean } {
  const klassen = alle<{ gruppen_key: string; name: string }>(roh, "SELECT gruppen_key, name FROM konto__klasse ORDER BY gruppen_key").filter((k) => istAnkreuzbar(k.gruppen_key));
  const lehrkraefte = alle<{ person_id: string; fach: string; user_id: string }>(roh, "SELECT person_id, fach, user_id FROM konto__zuordnung WHERE rolle = 'teacher' ORDER BY fach");
  const namen = new Map<string, Map<string, string>>();
  for (const z of lehrkraefte) {
    const n = fachName(roh, z.fach, z.user_id);
    if (!n) continue;
    const s = namensSchluessel(n);
    const p = zielPerson(roh, z.person_id);
    if (!namen.has(s)) namen.set(s, new Map());
    if (!namen.get(s)!.has(p)) namen.get(s)!.set(p, n);
  }
  const zeilen = textListe.split(/\r?\n/).map((z) => z.trim()).filter(Boolean);
  const abgeschnitten = zeilen.length > MAX_LISTE_ZEILEN;
  const vorschlaege: ListenVorschlag[] = [];
  for (const zeile of zeilen.slice(0, MAX_LISTE_ZEILEN)) {
    const teile = zeile.split(/[;\t]/).length > 1 ? zeile.split(/[;\t]/) : zeile.split(",");
    const klasseText = (teile[0] ?? "").trim().slice(0, 80);
    const lehrkraftText = teile.slice(1).join(",").trim().slice(0, 120);
    const kl = klassen.filter((k) => classKey(k.name) === classKey(klasseText));
    const lk = lehrkraftText ? [...(namen.get(namensSchluessel(lehrkraftText)) ?? new Map()).entries()] : [];
    const klasse = kl.length === 1 ? { gruppenKey: kl[0].gruppen_key, name: kl[0].name } : null;
    const lehrkraft = lk.length === 1 ? { personId: lk[0][0], name: lk[0][1] } : null;
    const hinweis = !klasseText || !lehrkraftText ? "Zeile unvollständig" : kl.length === 0 ? "Klasse nicht bekannt (noch kein Login einer Lehrkraft)" : kl.length > 1 ? "Mehrere Klassen passen" : lk.length === 0 ? "Lehrkraft nicht gefunden" : lk.length > 1 ? "Mehrere Lehrkräfte passen" : null;
    vorschlaege.push({ klasseText, lehrkraftText, klasse, lehrkraft, eindeutig: !!klasse && !!lehrkraft, hinweis });
  }
  return { zeilen: vorschlaege, gesamt: zeilen.length, abgeschnitten };
}

/**
 * Belegzahlen eines Antrags, die die Lehrkraft nicht fälschen kann: Zahl der Kinder und Lehrkräfte über IServ je Fach in der Klasse (nur Zähler).
 * Mit `personId` (der Antragsteller) zusätzlich je Fach `lehrkraftDabei`: Steht diese Person dort selbst als Lehrkraft in der Klasse (Quelle IServ, über
 * ihre Zuordnung in diesem Fach)? Ohne Zuordnung im Fach `false`.
 */
export function belegeZurKlasse(roh: KontoRoh, gruppenKey: string, personId?: string): { fach: string; kinder: number; lehrkraefte: number; lehrkraftDabei?: boolean }[] {
  const faecher = alle<{ fach: string }>(roh, "SELECT DISTINCT fach FROM konto__zuordnung ORDER BY fach").map((r) => r.fach).filter((f) => FACH_NAME.test(f) && tabelleDa(roh, `${f}__classes`) && tabelleDa(roh, `${f}__memberships`) && tabelleDa(roh, `${f}__users`));
  return faecher.map((f) => {
    const zaehle = (rolle: "student" | "teacher") => eine<{ n: number }>(
      roh,
      `SELECT count(DISTINCT m.user_id) AS n FROM "${f}__memberships" m JOIN "${f}__classes" c ON c.id = m.class_id JOIN "${f}__users" u ON u.id = m.user_id
        WHERE c.iserv_key = ? AND m.role = ? AND m.source = 'iserv' AND COALESCE(u.sub, '') NOT LIKE 'sso:%'
          ${tabelleDa(roh, `${f}__user_identities`) ? `AND NOT EXISTS (SELECT 1 FROM "${f}__user_identities" i WHERE i.user_id = u.id)` : ""}`,
      gruppenKey, rolle,
    )!.n;
    const beleg: { fach: string; kinder: number; lehrkraefte: number; lehrkraftDabei?: boolean } = { fach: f, kinder: zaehle("student"), lehrkraefte: zaehle("teacher") };
    if (personId) {
      const ziel = zielPerson(roh, personId);
      const ids = alle<{ id: string }>(roh, "SELECT id FROM konto__person WHERE id = ? OR merged_into = ?", ziel, ziel).map((r) => r.id);
      beleg.lehrkraftDabei = !!eine<{ x: number }>(
        roh,
        `SELECT 1 AS x FROM konto__zuordnung z JOIN "${f}__memberships" m ON m.user_id = z.user_id JOIN "${f}__classes" c ON c.id = m.class_id
          WHERE z.fach = ? AND z.person_id IN (${ids.map(() => "?").join(", ")}) AND c.iserv_key = ? AND m.role = 'teacher' AND m.source = 'iserv' LIMIT 1`,
        f, ...ids, gruppenKey,
      );
    }
    return beleg;
  }).filter((b) => b.kinder > 0 || b.lehrkraefte > 0);
}

/** /api/konto/klassenlehrkraft/* */
export function klassenlehrkraftRouten(deps: KlassenleitungAbhaengigkeiten) {
  const app = new Hono();
  const env = () => deps.env ?? process.env;
  const jetztMs = () => (deps.jetzt ? deps.jetzt() : kontoJetzt(env()));
  const jetztIso = () => new Date(jetztMs()).toISOString();

  app.use("*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  });

  /** Konto-Kontext oder 404, wenn der Schalter oder die Schicht aus ist */
  const kontext = (): KontoKontext => {
    if (!kontoUebersichtAn(env())) throw new HttpError(404, "Dazu gibt es nichts zu sehen.", { code: "uebersicht-aus" });
    const k = kontoKontext(deps.db, deps.secure, env());
    if (!k) throw new HttpError(404, "Das gemeinsame Konto ist nicht eingeschaltet.", { code: "konto-aus" });
    return k;
  };

  /** Lehrkraft dieser Anfrage mit Konto-Sitzung und frischer Zuordnung (403 konto-anmeldung, konto-frisch), sonst wirft es */
  const lehrkraft = (c: Context, k: KontoKontext): { userId: string; person: string } => {
    const u = deps.fachUser(c);
    if (!u) throw new HttpError(401, "Nicht angemeldet.");
    if (u.role !== "teacher") throw new HttpError(403, "Dafür fehlt die Berechtigung.", { code: "keine-berechtigung" });
    const sitzung = kontoSitzungDesBrowsers(k, c, jetztMs());
    const person = personDerFachPerson(k.roh, k.fach, u.id);
    if (!sitzung || !person || sitzung.personId !== person) throw new HttpError(403, "Bitte melde dich über IServ an.", { code: "konto-anmeldung" });
    const z = eine<{ claims_stand: string | null }>(k.roh, "SELECT claims_stand FROM konto__zuordnung WHERE fach = ? AND user_id = ?", k.fach, u.id);
    const stand = z?.claims_stand ? Date.parse(z.claims_stand) : NaN;
    if (!Number.isFinite(stand) || jetztMs() - stand > FRISCHE_MS) throw new HttpError(403, "Bitte erneut anmelden.", { code: "konto-frisch" });
    return { userId: u.id, person };
  };

  const adminPersonen = (c: Context, k: KontoKontext): string[] =>
    deps.fachAdminPersonen ? deps.fachAdminPersonen(c, k) : (deps.fachAdmins?.() ?? []).map((id) => personDerFachPerson(k.roh, k.fach, id)).filter((p): p is string => !!p);
  const admin = (c: Context, k: KontoKontext): PlattformAdminSicht | null =>
    deps.pruefer ? deps.pruefer(k, c, jetztMs()) : plattformAdminDerAnfrage(k, c, deps.fachUser(c), { env: env(), jetzt: jetztMs() });
  const plattform = (c: Context, k: KontoKontext, opt: { frisch?: boolean } = {}): PlattformAdminSicht => {
    const a = verlangePlattformAdmin(admin(c, k));
    return opt.frisch ? verlangeFrisch(a) : a;
  };

  /**
   * Klassen, die diese Lehrkraft beantragen darf (Plan 8.1, Voraussetzungen für den Antrag, Übersichten Runde 3, Nr. 3): nur wenn ihre Fach-Person über den
   * Umgebungsanbieter angemeldet ist. Eine Lehrkraft mit Anbieter aus der Verwaltung oder verknüpfter Identität bekommt keine Klassen, auch wenn deren
   * Gruppen echte IServ-Schlüssel tragen (sonst wirkte ein solcher Antrag mit echten Belegzahlen glaubwürdig).
   */
  const beantragbareKlassen = (userId: string) => (ueberUmgebungsanbieter(deps.db, userId) ? klassenDerLehrkraft(deps.db, userId, env()) : []);

  const klasseName = (k: KontoKontext, key: string): string => eine<{ name: string }>(k.roh, "SELECT name FROM konto__klasse WHERE gruppen_key = ?", key)?.name ?? "";

  // ---------------------------------------------------------------------------------------------------------------------------------
  // Lehrkraft

  // „Diese Klasse in allen Fächern“ auf der Klassenseite (Paket 17): Gruppenschlüssel einer Klasse DIESES Fachs, wenn die Lehrkraft sie gültig aktiv
  // leitet, sonst null. Zugeordnet wird über den gemeinsamen Schlüssel der Fach-Klasse (classes.iserv_key, Rückfall auf den nackten Namen wie
  // klassenSchluessel), nicht über den angezeigten Namen; Fach-Tabelle über die Fach-Verbindung, nur lesend.
  app.get("/fach-klasse/:classId", (c) => c.json(kontoPruefung(() => {
    const k = kontext();
    const l = lehrkraft(c, k);
    const zeile = deps.db.prepare("SELECT name, iserv_key FROM classes WHERE id = ?").get(c.req.param("classId") ?? "") as { name: string; iserv_key: string | null } | undefined;
    const schluessel = zeile ? klassenSchluessel(zeile.iserv_key, zeile.name) : null;
    const gruppenKey = schluessel && aktiveKlassen(k.roh, l.person, jetztIso()).includes(schluessel.key) ? schluessel.key : null;
    return { gruppenKey };
  })));

  app.get("/", (c) => c.json(kontoPruefung(() => {
    const k = kontext();
    const l = lehrkraft(c, k);
    const jetzt = jetztIso();
    const eigene = zeilenDerLehrkraft(k.roh, l.person);
    const sj = Math.max(...[0, ...eigene.map((z) => z.schuljahr)]);
    const meine = beantragbareKlassen(l.userId);
    const bekannt = meine.filter((m) => eine(k.roh, "SELECT 1 AS x FROM konto__klasse WHERE gruppen_key = ?", m.key));
    const aktiv = new Set(aktiveKlassen(k.roh, l.person, jetzt));
    const offen = new Set(eigene.filter((z) => z.status === "beantragt").map((z) => z.gruppenKey));
    const modus = klassenlehrkraftBestaetigung(env());
    const zuBestaetigen = modus === "zweite-lehrkraft"
      ? zuBestaetigenVon(k.roh, l.person, jetztMs()).map((z) => ({ id: z.id, antragstellerName: z.antragstellerName, klasseName: klasseName(k, z.gruppenKey) }))
      : [];
    return {
      bestaetigung: modus,
      maxJeKlasse: MAX_AKTIVE_JE_KLASSE,
      klassen: bekannt.map((m) => ({
        gruppenKey: m.key, name: m.name, jahrgang: m.jahrgang,
        status: aktiv.has(m.key) ? "aktiv" as const : offen.has(m.key) ? "beantragt" as const : "frei" as const,
        platzFrei: aktiveZeilenDerKlasse(k.roh, m.key, jetzt).filter((z) => zielPerson(k.roh, z.personId) !== l.person).length < MAX_AKTIVE_JE_KLASSE,
      })),
      zeilen: eigene.filter((z) => z.status === "beantragt" || z.status === "aktiv").map((z) => ({
        id: z.id, gruppenKey: z.gruppenKey, klasseName: klasseName(k, z.gruppenKey) || null, status: z.status, schuljahr: z.schuljahr, gueltigBis: z.gueltigBis,
        gueltig: z.status === "aktiv" && !!z.gueltigBis && z.gueltigBis >= jetzt,
      })),
      verlaengerungen: verlaengerungen(k.roh, l.person, jetztMs()),
      einzelkinder: eigeneKinderZeilen(k.roh, l.person).filter((z) => z.status === "beantragt" || z.status === "aktiv").map((z) => {
        const zuo = alle<{ fach: string; user_id: string }>(k.roh, "SELECT fach, user_id FROM konto__zuordnung WHERE person_id = ? ORDER BY fach", zielPerson(k.roh, z.kindPersonId));
        const name = z.kindName ?? zuo.map((x) => fachName(k.roh, x.fach, x.user_id)).find(Boolean) ?? "";
        return { id: z.id, kindName: name, status: z.status, begruendung: z.begruendung, gueltigBis: z.gueltigBis };
      }),
      zuBestaetigen,
      schuljahr: sj || null,
    };
  })));

  app.post("/antrag", async (c) => {
    const body = await readJson(c);
    const gruppenKey = text(body.gruppenKey, "Klasse", 200);
    return kontoPruefung(() => {
      const k = kontext();
      const l = lehrkraft(c, k);
      // nur Klassen, in denen diese Fach-Person selbst über IServ Lehrkraft ist (vom Worker aktuell berechnet), nie über eine Angabe des Browsers allein
      if (!beantragbareKlassen(l.userId).some((m) => m.key === gruppenKey)) throw new HttpError(404, "Diese Klasse gibt es hier nicht.", { code: "klasse-unbekannt" });
      const name = (deps.db.prepare("SELECT name FROM users WHERE id = ?").get(l.userId) as { name: string } | undefined)?.name ?? null;
      const z = mitFehlern(() => beantrageKlasse(k.roh, { personId: l.person, gruppenKey, antragstellerName: name, jetzt: jetztMs() }));
      return c.json({ ok: true as const, id: z.id, status: z.status });
    });
  });

  app.post("/kind/antrag", async (c) => {
    const body = await readJson(c);
    const kindUserId = text(body.kindUserId, "Kind");
    const begruendung = text(body.begruendung, "Grund", 200);
    return kontoPruefung(() => {
      const k = kontext();
      const l = lehrkraft(c, k);
      // wie beim Verknüpfungsantrag: nur Kinder aus eigenen Klassen (Besitz oder Lehrkraft-Mitgliedschaft), keine Suche über Fächer, keine Antwort über Fremdes
      const kind = deps.db.prepare("SELECT id, name, role FROM users WHERE id = ?").get(kindUserId) as { id: string; name: string; role: string } | undefined;
      const darf = kind && kind.role === "student" && !!deps.db.prepare(
        `SELECT 1 AS x FROM memberships mt JOIN memberships mk ON mk.class_id = mt.class_id AND mk.role = 'student'
          WHERE mt.user_id = ? AND mt.role = 'teacher' AND mk.user_id = ?
         UNION SELECT 1 AS x FROM classes cl JOIN memberships mk ON mk.class_id = cl.id AND mk.role = 'student' WHERE cl.owner_id = ? AND mk.user_id = ?`,
      ).get(l.userId, kindUserId, l.userId, kindUserId);
      if (!kind || !darf) throw new HttpError(404, "Dieses Kind gibt es in den eigenen Klassen nicht.", { code: "kind-unbekannt" });
      const kindPerson = personDerFachPerson(k.roh, k.fach, kindUserId);
      if (!kindPerson) throw new HttpError(409, "Dieses Kind ist noch nicht im gemeinsamen Konto. Bitte bei den Administratoren melden.", { code: "kind-ohne-konto" });
      const z = mitFehlern(() => beantrageEinzelkind(k.roh, { lehrkraftPersonId: l.person, kindPersonId: kindPerson, begruendung, kindName: kind.name, jetzt: jetztMs() }));
      return c.json({ ok: true as const, id: z.id, status: z.status });
    });
  });

  app.post("/kind/:id/beenden", (c) => kontoPruefung(() => {
    const k = kontext();
    const l = lehrkraft(c, k);
    mitFehlern(() => beendeEinzelkind(k.roh, c.req.param("id") ?? "", jetztMs(), l.person, { nurEigene: true }));
    return c.json({ ok: true as const });
  }));

  app.post("/:id/beenden", (c) => kontoPruefung(() => {
    const k = kontext();
    const l = lehrkraft(c, k);
    mitFehlern(() => beendeEigene(k.roh, c.req.param("id") ?? "", l.person, jetztMs()));
    return c.json({ ok: true as const });
  }));

  // zweite Lehrkraft (nur KLASSENLEHRKRAFT_BESTAETIGUNG=zweite-lehrkraft, nur als Kette, nie Verlängerung, nie sich selbst)
  app.post("/:id/bestaetigen", (c) => kontoPruefung(() => {
    const k = kontext();
    const l = lehrkraft(c, k);
    const modus = klassenlehrkraftBestaetigung(env());
    if (modus !== "zweite-lehrkraft") throw new HttpError(403, "Dafür fehlt die Berechtigung.", { code: "keine-berechtigung" });
    mitFehlern(() => bestaetigeKlasse(k.roh, c.req.param("id") ?? "", { von: l.person, istPlattformAdmin: false, modus, jetzt: jetztMs() }));
    return c.json({ ok: true as const });
  }));

  // ---------------------------------------------------------------------------------------------------------------------------------
  // Plattform-Admin

  app.get("/plattform/klassenleitung", (c) => c.json(kontoPruefung(() => {
    const k = kontext();
    plattform(c, k);
    const jetzt = jetztIso();
    const antraege = offeneAntraege(k.roh, jetztMs()).map(({ personId, ...a }) => ({
      ...a,
      belege: a.gruppenKey ? belegeZurKlasse(k.roh, a.gruppenKey, personId) : [],
    }));
    const aktive = alle<{ id: string; gruppen_key: string; person_id: string; schuljahr: number; quelle: string; gueltig_bis: string | null }>(
      k.roh, "SELECT id, gruppen_key, person_id, schuljahr, quelle, gueltig_bis FROM konto__klassenlehrkraft WHERE status = 'aktiv' AND gueltig_bis >= ? ORDER BY gruppen_key, gesetzt_am", jetzt,
    ).map((z) => ({ id: z.id, gruppenKey: z.gruppen_key, klasseName: klasseName(k, z.gruppen_key), name: personName(k.roh, z.person_id), schuljahr: z.schuljahr, quelle: z.quelle, gueltigBis: z.gueltig_bis }));
    const kinder = alle<{ id: string; lehrkraft_person_id: string; kind_person_id: string; gueltig_bis: string | null }>(
      k.roh, "SELECT id, lehrkraft_person_id, kind_person_id, gueltig_bis FROM konto__klassenlehrkraft_kind WHERE status = 'aktiv' AND gueltig_bis >= ? ORDER BY gesetzt_am", jetzt,
    ).map((z) => ({ id: z.id, lehrkraft: personName(k.roh, z.lehrkraft_person_id), kind: personName(k.roh, z.kind_person_id), gueltigBis: z.gueltig_bis }));
    const klassen = alle<{ gruppen_key: string; name: string; jahrgang: number | null }>(k.roh, "SELECT gruppen_key, name, jahrgang FROM konto__klasse ORDER BY jahrgang, name").map((x) => ({
      gruppenKey: x.gruppen_key, name: x.name, jahrgang: x.jahrgang, schluesselArt: x.gruppen_key.startsWith("uuid:") ? "uuid" : x.gruppen_key.startsWith("act:") ? "act" : "name",
      verknuepfbar: istAnkreuzbar(x.gruppen_key), aktive: aktiveZeilenDerKlasse(k.roh, x.gruppen_key, jetzt).length,
    }));
    const rechte = alleRechte(k.roh).map((r) => ({ personId: r.personId, name: personName(k.roh, r.personId), recht: r.recht, vergebenAm: r.vergebenAm }));
    // Einmal-Übernahme: die heutigen Admins dieses Fachs mit Konto-Person, die noch kein Recht und keinen Eintrag in der Umgebungsliste haben
    const liste = new Set(plattformAdminUuids(env()));
    const uebernahme = [...new Set(adminPersonen(c, k))]
      .filter((p) => !rechte.some((r) => r.personId === p && r.recht === "ansicht-admin"))
      .filter((p) => !alle<{ iserv_uuid: string | null }>(k.roh, "SELECT iserv_uuid FROM konto__identitaet WHERE person_id = ?", p).some((i) => i.iserv_uuid && liste.has(i.iserv_uuid.toLowerCase())))
      .map((p) => ({ personId: p, name: personName(k.roh, p, k.fach), ...(deps.fachAdminFaecher ? { faecher: deps.fachAdminFaecher(c, p) } : {}) }));
    return { bestaetigung: klassenlehrkraftBestaetigung(env()), zweitbestaetigung: zweitbestaetigungAktiv(env()), maxJeKlasse: MAX_AKTIVE_JE_KLASSE, antraege, aktive, kinder, klassen, rechte, uebernahme };
  })));

  app.post("/plattform/antraege/:id/bestaetigen", (c) => kontoPruefung(() => {
    const k = kontext();
    const a = plattform(c, k, { frisch: true });
    mitFehlern(() => bestaetigeKlasse(k.roh, c.req.param("id") ?? "", { von: a.personId, istPlattformAdmin: true, modus: klassenlehrkraftBestaetigung(env()), jetzt: jetztMs() }));
    return c.json({ ok: true as const });
  }));

  app.post("/plattform/antraege/:id/ablehnen", (c) => kontoPruefung(() => {
    const k = kontext();
    const a = plattform(c, k, { frisch: true });
    mitFehlern(() => lehneKlasseAb(k.roh, c.req.param("id") ?? "", jetztMs(), a.personId));
    return c.json({ ok: true as const });
  }));

  app.post("/plattform/kinder/:id/bestaetigen", (c) => kontoPruefung(() => {
    const k = kontext();
    const a = plattform(c, k, { frisch: true });
    mitFehlern(() => bestaetigeEinzelkind(k.roh, c.req.param("id") ?? "", a.personId, jetztMs()));
    return c.json({ ok: true as const });
  }));

  app.post("/plattform/kinder/:id/ablehnen", (c) => kontoPruefung(() => {
    const k = kontext();
    const a = plattform(c, k, { frisch: true });
    mitFehlern(() => lehneEinzelkindAb(k.roh, c.req.param("id") ?? "", jetztMs(), a.personId));
    return c.json({ ok: true as const });
  }));

  app.post("/plattform/eintragen", async (c) => {
    const body = await readJson(c);
    const person = text(body.person, "Person");
    const gruppenKey = text(body.gruppenKey, "Klasse", 200);
    const quelle = body.quelle === "liste" ? "liste" as const : "admin" as const;
    return kontoPruefung(() => {
      const k = kontext();
      const a = plattform(c, k, { frisch: true });
      return mitFehlern(() => {
        const z = trageKlasseEin(k.roh, { personId: waehlePerson(k.roh, person), gruppenKey, von: a.personId, quelle, jetzt: jetztMs() });
        return c.json({ ok: true as const, id: z.id });
      });
    });
  });

  app.post("/plattform/eintraege/:id/widerrufen", (c) => kontoPruefung(() => {
    const k = kontext();
    const a = plattform(c, k, { frisch: true });
    mitFehlern(() => widerrufeKlasse(k.roh, c.req.param("id") ?? "", jetztMs(), a.personId));
    return c.json({ ok: true as const });
  }));

  app.post("/plattform/kinder/:id/widerrufen", (c) => kontoPruefung(() => {
    const k = kontext();
    const a = plattform(c, k, { frisch: true });
    mitFehlern(() => beendeEinzelkind(k.roh, c.req.param("id") ?? "", jetztMs(), a.personId));
    return c.json({ ok: true as const });
  }));

  app.post("/plattform/liste", async (c) => {
    const body = await readJson(c);
    if (typeof body.text !== "string" || !body.text.trim() || body.text.length > MAX_LISTE_ZEICHEN) throw new HttpError(400, "Ungültige Angabe: Liste.");
    const liste = body.text;
    return kontoPruefung(() => {
      const k = kontext();
      plattform(c, k);
      return c.json(leseListe(k.roh, liste));
    });
  });

  // Rechte ansicht-admin und schulzahlen
  const rechtPerson = (k: KontoKontext, angabe: unknown) => mitFehlern(() => waehlePerson(k.roh, text(angabe, "Person")));
  const rechtArt = (wert: unknown): RechtArt => {
    if (!istRechtArt(wert)) throw new HttpError(400, "Ungültige Angabe: Recht.");
    return wert;
  };

  /**
   * Vorprüfung ohne Wirkung: Die Regeln (kein Schüler, nicht gesperrt, hat eine Zuordnung) gelten schon beim Anfragen, nicht erst beim Bestätigen
   * (die Transaktion läuft bis vor COMMIT und wird durch die Marke zurückgenommen).
   */
  const vorpruefeRecht = (k: KontoKontext, a: PlattformAdminSicht, person: string, recht: RechtArt) => {
    try {
      vergibRecht(k.roh, { personId: person, recht, von: a.personId, jetzt: jetztIso(), vorCommit: () => { throw new VorpruefungOk(); } });
    } catch (e) {
      if (!(e instanceof VorpruefungOk)) throw e;
    }
  };

  /** Vergibt ein Recht sofort, mit Audit (bei ansicht-admin ohne zweite Person ausdrücklich als „Zweitbestätigung entfallen“) */
  const vergebeRechtSofort = (k: KontoKontext, a: PlattformAdminSicht, person: string, recht: RechtArt): boolean => {
    const jetzt = jetztIso();
    return vergibRecht(k.roh, {
      personId: person, recht, von: a.personId, jetzt,
      vorCommit: (r) => { if (recht === "ansicht-admin" && r.vergeben) kontoAudit(k.roh, "zweitbestaetigung-entfallen", r.person, { zahl: 1, zeit: jetzt, von: a.personId }); },
    }).vergeben;
  };

  app.post("/plattform/rechte", async (c) => {
    const body = await readJson(c);
    const recht = rechtArt(body.recht);
    return kontoPruefung(() => {
      const k = kontext();
      const a = plattform(c, k, { frisch: true });
      const person = rechtPerson(k, body.person);
      return mitFehlern(() => {
        if (recht === "ansicht-admin" && zweitbestaetigungAktiv(env())) {
          vorpruefeRecht(k, a, person, recht);
          const f = legeFreigabeAn(k.roh, "recht-vergeben", { person, recht }, a.personId, jetztIso());
          return c.json({ wartet: true as const, freigabe: { id: f.id, art: f.art, verfaelltAm: f.verfaelltAm } }, 202);
        }
        return c.json({ ok: true as const, vergeben: vergebeRechtSofort(k, a, person, recht) });
      });
    });
  });

  app.post("/plattform/rechte/widerrufen", async (c) => {
    const body = await readJson(c);
    const recht = rechtArt(body.recht);
    return kontoPruefung(() => {
      const k = kontext();
      const a = plattform(c, k, { frisch: true });
      const person = rechtPerson(k, body.person);
      const n = widerrufeRecht(k.roh, person, recht, jetztIso(), a.personId);
      if (!n) throw new HttpError(404, "Dieses Recht gibt es nicht (mehr).", { code: "unbekannt" });
      return c.json({ ok: true as const });
    });
  });

  app.post("/plattform/rechte/uebernahme", async (c) => {
    const body = await readJson(c);
    const personen = Array.isArray(body.personen) ? body.personen.filter((p): p is string => typeof p === "string").slice(0, 50) : [];
    if (!personen.length) throw new HttpError(400, "Ungültige Angabe: Personen.");
    return kontoPruefung(() => {
      const k = kontext();
      const a = plattform(c, k, { frisch: true });
      const erlaubt = new Set(adminPersonen(c, k));
      let angefragt = 0;
      let vergeben = 0;
      for (const angabe of personen) {
        const person = rechtPerson(k, angabe);
        if (!erlaubt.has(person)) throw new HttpError(404, "Diese Person ist kein Admin dieses Fachs.", { code: "unbekannt" });
        if (zweitbestaetigungAktiv(env())) {
          mitFehlern(() => {
            vorpruefeRecht(k, a, person, "ansicht-admin");
            legeFreigabeAn(k.roh, "recht-vergeben", { person, recht: "ansicht-admin" }, a.personId, jetztIso());
          });
          angefragt++;
        } else if (mitFehlern(() => vergebeRechtSofort(k, a, person, "ansicht-admin"))) vergeben++;
      }
      return c.json({ ok: true as const, angefragt, vergeben });
    });
  });

  return app;
}

/** Marke: die Vorprüfung einer Vergabe ist gut gegangen (die Transaktion wird dabei zurückgenommen) */
class VorpruefungOk extends Error {}
