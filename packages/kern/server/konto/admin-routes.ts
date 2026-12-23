// Verwaltung des Kontos (Plan einheitliche Anmeldung, 3.6, Paket 8a, Server): /api/konto/admin/*. Drei Gruppen, streng getrennt:
//
//   Fach-Admin (isAdmin des Fachs der Anfrage):  GET /fach/zuordnungen, POST /fach/trennen
//       Sieht nur Personen MIT Zuordnung in DIESEM Fach, nie „auch in Fach X“ und nie eine Zahl aus einem anderen Fach (2.5, 5.1). Trennen
//       antwortet immer gleich (auch wenn die Person gar keine weitere Fach-Person hat): kein Orakel über andere Fächer. Verlangt eine frische
//       Fach-Sitzung (jünger als 15 Minuten).
//   Lehrkraft:  POST /antrag
//       Verknüpfung beantragen: nur Freitext, nur für ein Kind des eigenen Fachs, ohne Suche über Fachgrenzen (2.6). Antwort immer gleich.
//   Plattform-Admin (KONTO_ADMIN_UUIDS, konto/plattform-admin.ts): /plattform/*
//       Personenliste mit „auch in“, Zweifelsfälle, Zusammenführen, Verknüpfen von Fach-Personen von Hand (auch ohne Konto-Person, Paket 13),
//       Trennen, Sperren, Entsperren, Zweitbestätigung (Freigaben), Anträge, Auskunft. Ohne Konto-Sitzung, mit falscher uuid oder als Nicht-Lehrkraft kein Recht (403, immer derselbe Text). Heikle Operationen
//       verlangen eine frische Anmeldung (403, Code konto-frisch). Zusammenführen mit Lehrkräften, über Rollen, mit Einzelkind-Rechten oder
//       gegen die Sperrliste und Entsperren verlangen bei mindestens zwei Plattform-Admins eine zweite Person (konto/freigabe.ts), bei
//       weniger entfällt sie mit einem Audit-Eintrag. Löschen über Fächer gibt es hier nicht (nur das Betreiberwerkzeug).
//
// Jede Operation läuft in EINER Transaktion (konto/operationen.ts); das Löschprotokoll (Datei im Datenordner) bekommt seinen Eintrag vor
// dem COMMIT, scheitert es, gilt nichts. Antworten tragen Namen nur aus den Fach-Zeilen zur Anfragezeit (Konto-Personen haben keinen Namen).
// Alles fail-closed (Fehler der Prüfung: 503). Ohne laufende Konto-Schicht antworten die Routen mit 404 (nur /status nennt den Zustand).
// Ohne Laufzeit-Import von @app.

import type { DatabaseSync } from "node:sqlite";
import { Hono, type Context } from "hono";
import crypto from "node:crypto";
import { HttpError, readJson } from "../errors.ts";
import { wendeAbmeldungenAn } from "../merge/abmeldungen.ts";
import { AENDERUNGS_ARTEN, AUDIT_SYSTEM, AUDIT_TAGE, kontoAudit, leseAudit, type AenderungsArt } from "./audit.ts";
import { auskunftUeberPerson } from "./auskunft.ts";
import { alle, eine, inTransaktion, schreibe, type KontoRoh } from "./db.ts";
import { gueltigeKontoCodes, zieheAlleKontoCodesZurueck } from "./codes.ts";
import { freigabe, legeFreigabeAn, offeneFreigaben, schliesseFreigabe, type FreigabeArt, type FreigabeZeile } from "./freigabe.ts";
import { fachSitzungAngelegt, frischAngemeldet } from "./mcp-ablauf.ts";
import {
  entsperren, fachPersonenVon, KontoFehler, pruefeZusammenfuehren, sperren, trennen, waehlePerson, zusammenfuehren,
  type FachPersonSicht, type ZusammenfuehrenErgebnis,
} from "./operationen.ts";
import { personDerFachPerson, zielPerson } from "./personen.ts";
import { KlassenFehler } from "./klassenlehrkraft.ts";
import { istRechtArt, vergibRecht } from "./recht.ts";
import { plattformAdminDerAnfrage, verlangeFrisch, verlangePlattformAdmin, zweitbestaetigungAktiv, type PlattformAdminSicht } from "./plattform-admin.ts";
import { datenOrdnerVon, protokolliereFachPersonen } from "./protokoll-betrieb.ts";
import { faecherListe, kontoUebersichtAn, kontoVerwaltungAn } from "./schalter.ts";
import { fachFilterDerPerson } from "./sichtbare-faecher.ts";
import { leseZugriffe, ZUGRIFF_ARTEN, ZUGRIFF_TAGE, type ZugriffArt } from "./zugriff.ts";
import { kontoKontext, kontoPruefung, kontoSitzungDesBrowsers, type KontoKontext } from "./sitzung.ts";
import {
  namensMuster, pruefeVerknuepfen, probeVerknuepfen, sucheFachPersonen, SUCHE_MIN, verknuepfeFachPersonen,
  type FachGriff, type VerknuepfenErgebnis,
} from "./verknuepfen-manuell.ts";

type Umgebung = Record<string, string | undefined>;

const FACH_NAME = /^[a-z]{2,20}$/;
const MAX_TEXT = 500;
const MAX_OFFENE_ANTRAEGE = 20;
const MAX_PERSONEN = 500;
/** Treffer der Auswahl von Fach-Personen je Anfrage (die Auswahl ist eine Suche, keine Liste aller Personen) */
const MAX_FACHSUCHE = 50;

/** Parameter einer manuellen Verknüpfung (so auch in der Freigabe gespeichert: Griffe (Fach, users.id), nie Namen) */
interface VerknuepfenParam { a: FachGriff; b: FachGriff; rollenAusnahme: boolean; kinderRechteBestaetigt: boolean; trotzSperrliste: boolean }

export interface KontoAdminAbhaengigkeiten {
  db: DatabaseSync;
  secure: boolean;
  /** angemeldete Fach-Person dieser Anfrage (users.id, role) oder null */
  fachUser: (c: Context) => { id: string; role: string } | null;
  /** Ist die Person der Anfrage Admin dieses Fachs? (isAdmin des Fachs) */
  istFachAdmin: (c: Context) => boolean;
  /** Wert des Fach-Cookies dieser Anfrage (für die frische Fach-Sitzung beim Trennen im Fach) */
  fachCookie: (c: Context) => string | undefined;
  env?: Umgebung;
  /** Uhr (nur Tests) */
  jetzt?: () => number;
  /**
   * Anderer Prüfer des Plattform-Admins (fachunabhängige Verwaltung, Paket 17: verwaltungsSicht ohne Fach-Person). Ohne Angabe gilt
   * plattformAdminDerAnfrage mit der Fach-Lehrkraft der Anfrage. Freigabe, Frische und Audit bleiben gleich.
   */
  pruefer?: (k: KontoKontext, c: Context, jetzt: number) => PlattformAdminSicht | null;
  /** Routen der Verwaltung an der Wurzel (/api/verwaltung/konto/admin); im Fach ohne Angabe, dort gibt es /plattform/aenderungen nicht */
  verwaltung?: boolean;
}

const tabelleDa = (roh: KontoRoh, name: string) => !!eine(roh, "SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = ?", name);

/** Name und Rolle einer Fach-Person aus ihrer Fach-Zeile (zur Anfragezeit), oder null */
export function fachZeile(roh: KontoRoh, fach: string, userId: string): { name: string; rolle: string } | null {
  if (!FACH_NAME.test(fach) || !tabelleDa(roh, `${fach}__users`)) return null;
  const r = eine<{ name: string | null; role: string | null }>(roh, `SELECT name, role FROM "${fach}__users" WHERE id = ?`, userId);
  return r ? { name: r.name ?? "", rolle: r.role ?? "" } : null;
}

/**
 * Klassen einer Fach-Person aus den Fach-Tabellen (Klassen über IServ, ohne Demo), für die Zweifelsfälle: Name und Jahrgang, damit Plattform-Admins
 * zwei gleichnamige Kinder unterscheiden können. Höchstens drei, nach Name; ohne Tabellen leer.
 */
function klassenDerFachPerson(roh: KontoRoh, fach: string, userId: string): { name: string; jahrgang: number | null }[] {
  if (!FACH_NAME.test(fach) || !tabelleDa(roh, `${fach}__classes`) || !tabelleDa(roh, `${fach}__memberships`)) return [];
  return alle<{ name: string; grade: number | null }>(
    roh,
    `SELECT DISTINCT c.name AS name, c.grade AS grade FROM "${fach}__memberships" m JOIN "${fach}__classes" c ON c.id = m.class_id
      WHERE m.user_id = ? AND m.source <> 'demo' ORDER BY c.name LIMIT 3`,
    userId,
  ).map((k) => ({ name: k.name, jahrgang: k.grade ?? null }));
}

/** Eine Seite eines Zweifelsfalls: Name, Rolle und Klassen aus der Fach-Zeile zur Anfragezeit (ohne Fach-Zeile leer) */
function vorschlagSeite(roh: KontoRoh, fach: string, userId: string | null): { fach: string; userId: string | null; name: string; rolle: string | null; klassen: { name: string; jahrgang: number | null }[] } {
  const z = userId ? fachZeile(roh, fach, userId) : null;
  return { fach, userId, name: z?.name ?? "", rolle: z?.rolle || null, klassen: userId && z ? klassenDerFachPerson(roh, fach, userId) : [] };
}

/** Suchbegriff der Listen: höchstens 100 Zeichen, sonst 400; leer = keine Suche */
export function suchbegriff(c: Context): string {
  const roh = c.req.query("suche")?.trim() ?? "";
  if (roh.length > 100) throw new HttpError(400, "Ungültige Angabe: Suche.");
  return roh;
}

/** Ab dem wievielten Eintrag (Seiten zu je MAX_PERSONEN) */
export function startOffset(c: Context): number {
  const roh = c.req.query("offset");
  if (roh === undefined) return 0;
  if (!/^\d{1,7}$/.test(roh)) throw new HttpError(400, "Ungültige Angabe: Beginn der Liste.");
  return Number(roh);
}

export const text = (wert: unknown, was: string, max = 200): string => {
  if (typeof wert !== "string" || !wert.trim() || wert.length > max) throw new HttpError(400, `Ungültige Angabe: ${was}.`);
  return wert.trim();
};

/** Eine Regel des Kontos verbietet die Operation: 404 bei „unbekannt“, sonst 409 mit festem Code; nichts wurde geändert */
function alsHttp(e: unknown): never {
  if (e instanceof KontoFehler) throw new HttpError(e.code === "unbekannt" ? 404 : 409, e.message, { code: e.code });
  throw e;
}
function mitKontoFehlern<T>(f: () => T): T {
  try {
    return f();
  } catch (e) {
    return alsHttp(e);
  }
}

/**
 * Personen mit Zuordnung in EINEM Fach, für dessen Fach-Admin (im Fach und in der Verwaltung an der Wurzel, fach-zuordnungen-routen.ts). Nur Felder
 * dieses Fachs: keine Quelle der Zuordnung, denn eine manuelle verriete eine Verknüpfung mit einem anderen Fach (2.5). Die Rechte prüft der Aufrufer.
 */
export function fachZuordnungen(roh: KontoRoh, fach: string, o: { suche: string; beginn: number }) {
  // Suche nach Namen nur in den Fach-Zeilen dieses Fachs; ohne diese Tabelle gibt es keinen Treffer
  const mitSuche = o.suche !== "" && FACH_NAME.test(fach) && tabelleDa(roh, `${fach}__users`);
  const muster = o.suche ? namensMuster(o.suche) : [];
  const teil = o.suche
    ? (mitSuche ? `AND EXISTS (SELECT 1 FROM "${fach}__users" u WHERE u.id = z.user_id AND (${muster.map(() => "u.name LIKE ? ESCAPE '\\'").join(" OR ")}))` : "AND 0")
    : "";
  const args = mitSuche ? muster : [];
  const gesamt = eine<{ n: number }>(roh, `SELECT count(*) AS n FROM konto__zuordnung z WHERE z.fach = ? ${teil}`, fach, ...args)!.n;
  const zeilen = alle<{ user_id: string; rolle: string }>(
    roh, `SELECT z.user_id, z.rolle FROM konto__zuordnung z WHERE z.fach = ? ${teil} ORDER BY z.user_id LIMIT ? OFFSET ?`, fach, ...args, MAX_PERSONEN, o.beginn,
  );
  return { personen: zeilen.map((z) => ({ userId: z.user_id, name: fachZeile(roh, fach, z.user_id)?.name ?? "", rolle: z.rolle })), gesamt, beginn: o.beginn };
}

/**
 * Trennen durch den Fach-Admin eines Fachs. Immer dieselbe Antwort: Hat die Person keine weitere Fach-Person, gibt es nichts zu trennen („einzeln“),
 * und das bleibt unsichtbar. 404 nur, wenn es die Person in diesem Fach nicht gibt. Rechte und frische Anmeldung prüft der Aufrufer.
 * `handelnd`: Konto-Person des Fach-Admins für das Protokoll, null ohne Konto-Person (etwa lokales Konto).
 */
export function trenneAlsFachAdmin(k: KontoKontext, fach: string, userId: string, jetzt: string, handelnd: string | null): { ok: true } {
  if (!eine(k.roh, "SELECT 1 AS x FROM konto__zuordnung WHERE fach = ? AND user_id = ?", fach, userId)) throw new HttpError(404, "Diese Person gibt es hier nicht.");
  try {
    trennen(k.roh, { fach, userId }, { jetzt, von: "fach-admin", handelnd, vorCommit: (r) => protokolliereFachPersonen(datenOrdnerVon(k.db), "abmeldung", r.betroffen) });
  } catch (e) {
    if (!(e instanceof KontoFehler && e.code === "einzeln")) alsHttp(e);
  }
  return { ok: true };
}

/** /api/konto/admin/* */
export function kontoAdminRouten(deps: KontoAdminAbhaengigkeiten) {
  const app = new Hono();
  const env = () => deps.env ?? process.env;
  const jetztMs = () => (deps.jetzt ? deps.jetzt() : Date.now());
  const jetztIso = () => new Date(jetztMs()).toISOString();

  app.use("*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  });

  /** Konto-Kontext oder 404, wenn die Schicht nicht läuft */
  const kontext = (): KontoKontext => {
    const k = kontoKontext(deps.db, deps.secure, env());
    if (!k) throw new HttpError(404, "Das gemeinsame Konto ist nicht eingeschaltet.", { code: "konto-aus" });
    return k;
  };
  const admin = (c: Context, k: KontoKontext): PlattformAdminSicht | null =>
    deps.pruefer ? deps.pruefer(k, c, jetztMs()) : plattformAdminDerAnfrage(k, c, deps.fachUser(c), { env: env(), jetzt: jetztMs() });
  const plattform = (c: Context, k: KontoKontext, opt: { frisch?: boolean } = {}): PlattformAdminSicht => {
    const a = verlangePlattformAdmin(admin(c, k));
    return opt.frisch ? verlangeFrisch(a) : a;
  };
  const ordner = () => datenOrdnerVon(deps.db);
  const protokoll = (art: "abmeldung" | "gesperrt" | "entsperrt", personen: FachPersonSicht[]) => protokolliereFachPersonen(ordner(), art, personen);

  /** Fach-Sitzungen und MCP-Schlüssel gesperrter Personen nach der Sperre wirklich beseitigen (die Fächer lehnen sie ohnehin ab); nie ein Fehler nach außen */
  const wendeAn = (k: KontoKontext) => {
    try {
      return wendeAbmeldungenAn(k.roh as unknown as DatabaseSync, { jetzt: jetztIso() });
    } catch (e) {
      console.error(`[konto] Sperre: Fach-Sitzungen nicht bereinigt (die Fächer lehnen sie trotzdem ab): ${(e as Error).message}`);
      return [];
    }
  };

  /**
   * Hat die Lehrkraft dieser Anfrage auch eine Konto-Sitzung (dieselbe Person, nicht per Code)? Der Notfallzugang und andere Anmeldungen nur im Fach
   * haben keine: Sie kommen nicht in die Verwaltung an der Wurzel und behalten deshalb die Reiter im Fach.
   */
  const mitKontoSitzung = (c: Context, k: KontoKontext): boolean => {
    const u = deps.fachUser(c);
    if (!k.sitzungAn || !u || u.role !== "teacher") return false;
    const sitzung = kontoSitzungDesBrowsers(k, c, jetztMs());
    return !!sitzung && !sitzung.perCode && personDerFachPerson(k.roh, k.fach, u.id) === sitzung.personId;
  };

  // ---------------------------------------------------------------------------------------------------------------------------------
  // Status (für die Oberfläche; verrät nichts über andere Personen)

  app.get("/status", (c) => {
    return c.json(kontoPruefung(() => {
      const k = kontoKontext(deps.db, deps.secure, env());
      if (!k) return { schicht: false, fachAdmin: false, plattformAdmin: false, frisch: false, zweitbestaetigung: false };
      const a = admin(c, k);
      return {
        schicht: true, fachAdmin: deps.istFachAdmin(c), plattformAdmin: !!a, frisch: !!a?.frisch, zweitbestaetigung: !!a && zweitbestaetigungAktiv(env()),
        // nur mit der Verwaltung an der Wurzel: Erreicht diese Lehrkraft sie? Dann stehen „Konten“ und „Version“ dort statt im Fach
        ...(kontoVerwaltungAn(env()) ? { kontoSitzung: mitKontoSitzung(c, k) } : {}),
      };
    }));
  });

  // ---------------------------------------------------------------------------------------------------------------------------------
  // Fach-Admin: nur dieses Fach

  const fachAdmin = (c: Context): { id: string } => {
    const u = deps.fachUser(c);
    if (!u) throw new HttpError(401, "Nicht angemeldet.");
    if (u.role !== "teacher" || !deps.istFachAdmin(c)) throw new HttpError(403, "Dafür fehlt die Berechtigung.");
    return u;
  };

  app.get("/fach/zuordnungen", (c) => kontoPruefung(() => {
    const k = kontext();
    fachAdmin(c);
    return c.json(fachZuordnungen(k.roh, k.fach, { suche: suchbegriff(c), beginn: startOffset(c) }));
  }));

  app.post("/fach/trennen", async (c) => {
    const body = await readJson(c);
    const userId = text(body.userId, "Person");
    return kontoPruefung(() => {
      const k = kontext();
      const ich = fachAdmin(c);
      if (!frischAngemeldet(fachSitzungAngelegt(deps.db, deps.fachCookie(c), jetztMs()), jetztMs())) {
        throw new HttpError(403, "Für diese Aktion ist eine frische Anmeldung nötig. Bitte erneut anmelden und es dann nochmal versuchen.", { code: "fach-frisch" });
      }
      return c.json(trenneAlsFachAdmin(k, k.fach, userId, jetztIso(), personDerFachPerson(k.roh, k.fach, ich.id)));
    });
  });

  // ---------------------------------------------------------------------------------------------------------------------------------
  // Lehrkraft: Antrag auf Verknüpfung (Freitext)

  app.post("/antrag", async (c) => {
    const body = await readJson(c);
    const kindUserId = text(body.kindUserId, "Kind");
    const zielFach = text(body.zielFach, "Fach", 20).toLowerCase();
    const freitext = body.text === undefined || body.text === null || body.text === "" ? null : text(body.text, "Text", MAX_TEXT);
    return kontoPruefung(() => {
      const k = kontext();
      const u = deps.fachUser(c);
      if (!u) throw new HttpError(401, "Nicht angemeldet.");
      if (u.role !== "teacher") throw new HttpError(403, "Dafür fehlt die Berechtigung.");
      const person = personDerFachPerson(k.roh, k.fach, u.id);
      if (!person) throw new HttpError(403, "Dafür fehlt die Berechtigung.");
      const faecher = faecherListe(env()).filter(fachFilterDerPerson(k.roh, person, env()));
      if (zielFach === k.fach || !faecher.includes(zielFach) || !FACH_NAME.test(zielFach)) throw new HttpError(400, "Ungültige Angabe: Fach.");
      // das Kind gehört zum eigenen Fach und die Lehrkraft darf es sehen (gemeinsame Klasse oder Admin des Fachs)
      const kind = deps.db.prepare("SELECT id, role FROM users WHERE id = ?").get(kindUserId) as { id: string; role: string } | undefined;
      const darf = kind && kind.role === "student" && (deps.istFachAdmin(c) || !!deps.db.prepare(
        `SELECT 1 AS x FROM memberships mt JOIN memberships mk ON mk.class_id = mt.class_id AND mk.role = 'student'
          WHERE mt.user_id = ? AND mt.role = 'teacher' AND mk.user_id = ?
         UNION SELECT 1 AS x FROM classes cl JOIN memberships mk ON mk.class_id = cl.id AND mk.role = 'student' WHERE cl.owner_id = ? AND mk.user_id = ?`,
      ).get(u.id, kindUserId, u.id, kindUserId));
      if (!darf) throw new HttpError(404, "Dieses Kind gibt es in den eigenen Klassen nicht.");
      const offene = eine<{ n: number }>(k.roh, "SELECT count(*) AS n FROM konto__antrag WHERE person_id = ? AND status = 'offen'", person)!.n;
      if (offene >= MAX_OFFENE_ANTRAEGE) throw new HttpError(409, "Es liegen schon viele offene Anträge vor. Bitte zuerst die offenen Anträge abwarten.", { code: "zu-viele-antraege" });
      const gleich = eine(k.roh, "SELECT 1 AS x FROM konto__antrag WHERE person_id = ? AND fach = ? AND kind_user_id = ? AND ziel_fach IS ? AND status = 'offen'", person, k.fach, kindUserId, zielFach);
      if (!gleich) {
        schreibe(k.roh, "INSERT INTO konto__antrag (id, created_at, person_id, fach, kind_user_id, ziel_fach, text, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'offen')", crypto.randomUUID(), jetztIso(), person, k.fach, kindUserId, zielFach, freitext);
      }
      // dieselbe Antwort mit und ohne Gegenstück in einem anderen Fach: kein Orakel
      return c.json({ ok: true as const });
    });
  });

  // ---------------------------------------------------------------------------------------------------------------------------------
  // Plattform-Admin: Personen, Zweifelsfälle

  /** Fächer mit Zuordnungen und vorhandener Tabelle der Fach-Personen (für die Namenssuche) */
  const faecherMitNamen = (roh: KontoRoh): string[] =>
    alle<{ fach: string }>(roh, "SELECT DISTINCT fach FROM konto__zuordnung").map((r) => r.fach).filter((f) => FACH_NAME.test(f) && tabelleDa(roh, `${f}__users`));

  app.get("/plattform/personen", (c) => kontoPruefung(() => {
    const k = kontext();
    plattform(c, k);
    const nurMehrere = c.req.query("mehrere") === "1";
    const nurFach = c.req.query("fach");
    if (nurFach !== undefined && !FACH_NAME.test(nurFach)) throw new HttpError(400, "Ungültige Angabe: Fach.");
    const suche = suchbegriff(c);
    const beginn = startOffset(c);
    const bedingungen = ["p.merged_into IS NULL", "EXISTS (SELECT 1 FROM konto__zuordnung z WHERE z.person_id = p.id)"];
    const args: string[] = [];
    if (nurMehrere) bedingungen.push("(SELECT count(*) FROM konto__zuordnung z WHERE z.person_id = p.id) > 1");
    if (nurFach) { bedingungen.push("EXISTS (SELECT 1 FROM konto__zuordnung z WHERE z.person_id = p.id AND z.fach = ?)"); args.push(nurFach); }
    if (suche) {
      const muster = namensMuster(suche);
      const faecher = faecherMitNamen(k.roh);
      bedingungen.push(faecher.length
        ? `(${faecher.map((f) => `EXISTS (SELECT 1 FROM konto__zuordnung z JOIN "${f}__users" u ON u.id = z.user_id WHERE z.person_id = p.id AND z.fach = '${f}' AND (${muster.map(() => "u.name LIKE ? ESCAPE '\\'").join(" OR ")}))`).join(" OR ")})`
        : "0");
      for (let i = 0; i < faecher.length; i++) args.push(...muster);
    }
    const wo = bedingungen.join(" AND ");
    const gesamt = eine<{ n: number }>(k.roh, `SELECT count(*) AS n FROM konto__person p WHERE ${wo}`, ...args)!.n;
    const personen = alle<{ id: string; state: string }>(
      k.roh, `SELECT p.id, p.state FROM konto__person p WHERE ${wo} ORDER BY p.created_at, p.id LIMIT ? OFFSET ?`, ...args, MAX_PERSONEN, beginn,
    );
    return c.json({
      gesamt,
      beginn,
      personen: personen.map((p) => ({
        id: p.id,
        gesperrt: p.state === "gesperrt",
        codes: gueltigeKontoCodes(k.roh, p.id, jetztIso()),
        zuordnungen: alle<{ fach: string; user_id: string; rolle: string; quelle: string }>(k.roh, "SELECT fach, user_id, rolle, quelle FROM konto__zuordnung WHERE person_id = ? ORDER BY fach", p.id)
          .map((z) => ({ fach: z.fach, userId: z.user_id, name: fachZeile(k.roh, z.fach, z.user_id)?.name ?? "", rolle: z.rolle, quelle: z.quelle })),
      })),
    });
  }));

  app.get("/plattform/personen/:id/auskunft", (c) => kontoPruefung(() => {
    const k = kontext();
    plattform(c, k);
    return mitKontoFehlern(() => c.json(auskunftUeberPerson(k.roh, waehlePerson(k.roh, c.req.param("id")))));
  }));

  const vorschlagSicht = (k: KontoKontext, v: { id: string; created_at: string; fach_a: string; user_a: string | null; fach_b: string; user_b: string | null; grund: string }) => ({
    id: v.id,
    angelegt: v.created_at,
    grund: v.grund,
    a: vorschlagSeite(k.roh, v.fach_a, v.user_a),
    b: vorschlagSeite(k.roh, v.fach_b, v.user_b),
  });

  app.get("/plattform/vorschlaege", (c) => kontoPruefung(() => {
    const k = kontext();
    plattform(c, k);
    const zeilen = alle<{ id: string; created_at: string; fach_a: string; user_a: string | null; fach_b: string; user_b: string | null; grund: string }>(
      k.roh, "SELECT id, created_at, fach_a, user_a, fach_b, user_b, grund FROM konto__verknuepfung_vorschlag WHERE status = 'offen' ORDER BY created_at LIMIT ?", MAX_PERSONEN,
    );
    const gesamt = eine<{ n: number }>(k.roh, "SELECT count(*) AS n FROM konto__verknuepfung_vorschlag WHERE status = 'offen'")!.n;
    return c.json({ vorschlaege: zeilen.map((v) => vorschlagSicht(k, v)), gesamt });
  }));

  app.post("/plattform/vorschlaege/:id/ablehnen", (c) => kontoPruefung(() => {
    const k = kontext();
    const a = plattform(c, k);
    const v = eine<{ id: string; fach_a: string; user_a: string | null }>(k.roh, "SELECT id, fach_a, user_a FROM konto__verknuepfung_vorschlag WHERE id = ? AND status = 'offen'", c.req.param("id"));
    if (!v) throw new HttpError(404, "Diesen offenen Zweifelsfall gibt es nicht.");
    const jetzt = jetztIso();
    // abgelehnt = Sperrliste: Der Login verknüpft dieses Paar nie automatisch (die Hashes stehen schon in der Zeile)
    schreibe(k.roh, "UPDATE konto__verknuepfung_vorschlag SET status = 'abgelehnt', entschieden_von = ?, entschieden_am = ? WHERE id = ? AND status = 'offen'", a.personId, jetzt, v.id);
    kontoAudit(k.roh, "vorschlag-abgelehnt", v.user_a ? personDerFachPerson(k.roh, v.fach_a, v.user_a) : null, { fach: v.fach_a, zahl: 1, zeit: jetzt, von: a.personId });
    return c.json({ ok: true as const });
  }));

  // ---------------------------------------------------------------------------------------------------------------------------------
  // Plattform-Admin: Zusammenführen (mit Zweitbestätigung), Trennen, Sperren, Entsperren

  interface ZusammenParam { a: string; b: string; rollenAusnahme: boolean; kinderRechteBestaetigt: boolean; trotzSperrliste: boolean }

  /** Braucht diese Zusammenführung eine zweite Person? Lehrkräfte können Admins ihres Fachs sein (ein Worker kennt die Admin-Konfiguration anderer Fächer nicht): jede gilt als möglicher Admin. */
  const brauchtZweite = (k: KontoKontext, p: ZusammenParam): boolean => {
    if (p.rollenAusnahme || p.kinderRechteBestaetigt || p.trotzSperrliste) return true;
    return [...fachPersonenVon(k.roh, p.a), ...fachPersonenVon(k.roh, p.b)].some((f) => f.rolle === "teacher");
  };

  const fuehreZusammen = (k: KontoKontext, a: PlattformAdminSicht, p: ZusammenParam, opt: { freigabe?: string; entfaellt: boolean }): ZusammenfuehrenErgebnis => {
    const jetzt = jetztIso();
    return zusammenfuehren(k.roh, p.a, p.b, {
      rollenAusnahme: p.rollenAusnahme, kinderRechteBestaetigt: p.kinderRechteBestaetigt, trotzSperrliste: p.trotzSperrliste, von: a.personId, handelnd: a.personId, jetzt,
      vorCommit: (r) => {
        if (r.neuGesperrt) protokoll("gesperrt", r.betroffen);
        if (opt.entfaellt) kontoAudit(k.roh, "zweitbestaetigung-entfallen", r.ziel, { zahl: 1, zeit: jetzt, von: a.personId });
        if (opt.freigabe) schliesseFreigabe(k.roh, opt.freigabe, "ausgefuehrt", a.personId, jetzt);
      },
    });
  };

  const zusammenAntwort = (c: Context, k: KontoKontext, a: PlattformAdminSicht, rohParam: { a: string; b: string; rollenAusnahme?: boolean; kinderRechteBestaetigt?: boolean; trotzSperrliste?: boolean }) =>
    mitKontoFehlern(() => {
      // Angaben (Person-ID oder <fach>:<users.id>) sofort in Person-IDs auflösen: Die Freigabe trägt IDs, nie Namen
      const p: ZusammenParam = {
        a: waehlePerson(k.roh, rohParam.a), b: waehlePerson(k.roh, rohParam.b),
        rollenAusnahme: !!rohParam.rollenAusnahme, kinderRechteBestaetigt: !!rohParam.kinderRechteBestaetigt, trotzSperrliste: !!rohParam.trotzSperrliste,
      };
      const noetig = brauchtZweite(k, p);
      if (noetig && zweitbestaetigungAktiv(env())) {
        const f = legeFreigabeAn(k.roh, "zusammenfuehren", { ...p }, a.personId, jetztIso());
        return c.json({ wartet: true as const, freigabe: freigabeSicht(k, f, a.personId) }, 202);
      }
      const e = fuehreZusammen(k, a, p, { entfaellt: noetig });
      return c.json({ ok: true as const, ziel: e.ziel, zuordnungen: e.zuordnungen, fachPersonen: e.betroffen.length, neuGesperrt: e.neuGesperrt });
    });

  app.post("/plattform/zusammenfuehren", async (c) => {
    const body = await readJson(c);
    const param = { a: text(body.a, "Person A"), b: text(body.b, "Person B"), rollenAusnahme: body.rollenAusnahme === true, kinderRechteBestaetigt: body.kinderRechteBestaetigt === true, trotzSperrliste: body.trotzSperrliste === true };
    return kontoPruefung(() => {
      const k = kontext();
      return zusammenAntwort(c, k, plattform(c, k, { frisch: true }), param);
    });
  });

  /**
   * Vorprüfung ohne Wirkung (Plan 2.9: die Zusammenführung zeigt vorher, was passiert): Rollen, Lehrkraft, Sperrliste, Einzelkind-Rechte
   * und harte Hindernisse. Die Oberfläche lässt die zutreffenden Punkte ausdrücklich bestätigen und schickt sie mit der Anfrage mit; so trägt
   * auch die Zweitbestätigung die Ausnahme (sonst liefe sie erst beim Bestätigen in eine Regel, die sich nicht mehr aufheben lässt).
   * Frische Anmeldung ist hier nicht nötig (nur Lesen).
   */
  app.post("/plattform/zusammenfuehren/vorpruefung", async (c) => {
    const body = await readJson(c);
    const roh = { a: text(body.a, "Person A"), b: text(body.b, "Person B") };
    return kontoPruefung(() => {
      const k = kontext();
      plattform(c, k);
      return mitKontoFehlern(() => {
        const v = pruefeZusammenfuehren(k.roh, waehlePerson(k.roh, roh.a), waehlePerson(k.roh, roh.b), { jetzt: jetztIso() });
        const heikel = v.rollenVerschieden || v.lehrkraft || v.sperrlistePaare > 0 || v.einzelkindRechte > 0;
        return c.json({ ...v, zweiteNoetig: heikel && zweitbestaetigungAktiv(env()) });
      });
    });
  });

  app.post("/plattform/vorschlaege/:id/bestaetigen", async (c) => {
    // optional: die ausdrücklichen Bestätigungen der Verwaltung (Rollen, Einzelkind-Rechte, Sperrliste); ohne Körper wie bisher
    const body = await c.req.json().then((b: unknown) => (b && typeof b === "object" && !Array.isArray(b) ? b as Record<string, unknown> : {}), () => ({} as Record<string, unknown>));
    return kontoPruefung(() => {
      const k = kontext();
      const a = plattform(c, k, { frisch: true });
      const v = eine<{ fach_a: string; user_a: string | null; fach_b: string; user_b: string | null; grund: string }>(
        k.roh, "SELECT fach_a, user_a, fach_b, user_b, grund FROM konto__verknuepfung_vorschlag WHERE id = ? AND status = 'offen'", c.req.param("id"),
      );
      if (!v) throw new HttpError(404, "Diesen offenen Zweifelsfall gibt es nicht.");
      if (!v.user_a || !v.user_b) throw new HttpError(409, "Eine der beiden Fach-Personen gibt es nicht mehr.", { code: "unbekannt" });
      return zusammenAntwort(c, k, a, {
        a: `${v.fach_a}:${v.user_a}`, b: `${v.fach_b}:${v.user_b}`,
        rollenAusnahme: v.grund === "rolle" || body.rollenAusnahme === true, kinderRechteBestaetigt: body.kinderRechteBestaetigt === true, trotzSperrliste: body.trotzSperrliste === true,
      });
    });
  });

  // ---------------------------------------------------------------------------------------------------------------------------------
  // Plattform-Admin: Fach-Personen von Hand verknüpfen (Plan 2.6, Paket 13). Auch Fach-Personen ohne Konto-Person (Code, Einladung, lokale
  // Konten): Die Konto-Person entsteht erst dabei, in derselben Transaktion (konto/verknuepfen-manuell.ts). Lehrkräfte beantragen nur (POST /antrag).

  const griff = (wert: unknown, was: string): FachGriff => {
    if (!wert || typeof wert !== "object" || Array.isArray(wert)) throw new HttpError(400, `Ungültige Angabe: ${was}.`);
    const w = wert as Record<string, unknown>;
    const fach = text(w.fach, "Fach", 20);
    if (!FACH_NAME.test(fach)) throw new HttpError(400, "Ungültige Angabe: Fach.");
    return { fach, userId: text(w.userId, "Person") };
  };
  const verknuepfenParam = (body: Record<string, unknown>): VerknuepfenParam => ({
    a: griff(body.a, "Person A"), b: griff(body.b, "Person B"),
    rollenAusnahme: body.rollenAusnahme === true, kinderRechteBestaetigt: body.kinderRechteBestaetigt === true, trotzSperrliste: body.trotzSperrliste === true,
  });
  /** Parameter einer gespeicherten Freigabe prüfen: fehlerhafte Zeilen führen nichts aus */
  const verknuepfenAusFreigabe = (p: Record<string, unknown>): VerknuepfenParam => {
    const g = (w: unknown): FachGriff => {
      const o = (w && typeof w === "object" ? w : {}) as Record<string, unknown>;
      if (typeof o.fach !== "string" || typeof o.userId !== "string" || !FACH_NAME.test(o.fach) || !o.userId) throw new KontoFehler("unbekannt", "Diese Freigabe ist nicht lesbar.");
      return { fach: o.fach, userId: o.userId };
    };
    return { a: g(p.a), b: g(p.b), rollenAusnahme: p.rollenAusnahme === true, kinderRechteBestaetigt: p.kinderRechteBestaetigt === true, trotzSperrliste: p.trotzSperrliste === true };
  };
  const verknuepfenOptionen = (p: VerknuepfenParam, von: string, jetzt: string) => ({
    faecher: faecherListe(env()), von, handelnd: von, jetzt,
    rollenAusnahme: p.rollenAusnahme, kinderRechteBestaetigt: p.kinderRechteBestaetigt, trotzSperrliste: p.trotzSperrliste,
  });

  const fuehreVerknuepfen = (k: KontoKontext, a: PlattformAdminSicht, p: VerknuepfenParam, opt: { freigabe?: string; entfaellt: boolean }): VerknuepfenErgebnis => {
    const jetzt = jetztIso();
    return verknuepfeFachPersonen(k.roh, p.a, p.b, {
      ...verknuepfenOptionen(p, a.personId, jetzt),
      vorCommit: (r) => {
        if (r.neuGesperrt) protokoll("gesperrt", r.betroffen);
        if (opt.entfaellt) kontoAudit(k.roh, "zweitbestaetigung-entfallen", r.ziel, { zahl: 1, zeit: jetzt, von: a.personId });
        if (opt.freigabe) schliesseFreigabe(k.roh, opt.freigabe, "ausgefuehrt", a.personId, jetzt);
      },
    });
  };

  app.get("/plattform/fachpersonen", (c) => kontoPruefung(() => {
    const k = kontext();
    plattform(c, k);
    const faecher = faecherListe(env());
    const fach = c.req.query("fach") ?? "";
    if (!FACH_NAME.test(fach) || !faecher.includes(fach)) throw new HttpError(400, "Ungültige Angabe: Fach.");
    const suche = suchbegriff(c);
    if (suche.length < SUCHE_MIN) throw new HttpError(400, `Bitte mindestens ${SUCHE_MIN} Zeichen für die Suche eingeben.`);
    const beginn = startOffset(c);
    const { zeilen, gesamt } = sucheFachPersonen(k.roh, { fach, suche, faecher, limit: MAX_FACHSUCHE, offset: beginn });
    return c.json({ gesamt, beginn, personen: zeilen });
  }));

  /** Vorprüfung ohne Wirkung (Rollen, Lehrkraft, Sperrliste, Einzelkind-Rechte, harte Hindernisse, wo eine Konto-Person erst entsteht) */
  app.post("/plattform/verknuepfen/vorpruefung", async (c) => {
    const body = await readJson(c);
    const p = verknuepfenParam(body);
    return kontoPruefung(() => {
      const k = kontext();
      plattform(c, k);
      return mitKontoFehlern(() => {
        const v = pruefeVerknuepfen(k.roh, p.a, p.b, { faecher: faecherListe(env()), jetzt: jetztIso() });
        const heikel = v.rollenVerschieden || v.lehrkraft || v.sperrlistePaare > 0 || v.einzelkindRechte > 0;
        return c.json({ ...v, zweiteNoetig: heikel && zweitbestaetigungAktiv(env()) });
      });
    });
  });

  app.post("/plattform/verknuepfen", async (c) => {
    const body = await readJson(c);
    const p = verknuepfenParam(body);
    return kontoPruefung(() => {
      const k = kontext();
      const a = plattform(c, k, { frisch: true });
      return mitKontoFehlern(() => {
        // Probelauf mit denselben Regeln und Ausnahmen: Ein Verstoß (Rollen, Kennungen, Sperrliste, Einzelkind-Rechte) meldet sich sofort, auch wenn die
        // Zweitbestätigung ansteht (sonst liefe die Anfrage erst beim Bestätigen in eine Regel, die sich nicht mehr aufheben lässt)
        const probe = probeVerknuepfen(k.roh, p.a, p.b, verknuepfenOptionen(p, a.personId, jetztIso()));
        const noetig = p.rollenAusnahme || p.kinderRechteBestaetigt || p.trotzSperrliste || probe.betroffen.some((f) => f.rolle === "teacher");
        if (noetig && zweitbestaetigungAktiv(env())) {
          const f = legeFreigabeAn(k.roh, "verknuepfen", { ...p }, a.personId, jetztIso());
          return c.json({ wartet: true as const, freigabe: freigabeSicht(k, f, a.personId) }, 202);
        }
        const e = fuehreVerknuepfen(k, a, p, { entfaellt: noetig });
        return c.json({ ok: true as const, ziel: e.ziel, zuordnungen: e.zuordnungen, fachPersonen: e.betroffen.length, neuGesperrt: e.neuGesperrt, neuAngelegt: e.neuAngelegt });
      });
    });
  });

  app.post("/plattform/trennen", async (c) => {
    const body = await readJson(c);
    const fach = text(body.fach, "Fach", 20);
    const userId = text(body.userId, "Person");
    return kontoPruefung(() => {
      const k = kontext();
      const a = plattform(c, k, { frisch: true });
      return mitKontoFehlern(() => {
        const e = trennen(k.roh, { fach, userId }, { jetzt: jetztIso(), von: "plattform-admin", handelnd: a.personId, vorCommit: (r) => protokoll("abmeldung", r.betroffen) });
        return c.json({ ok: true as const, person: e.person, neuePerson: e.neuePerson, sperrmarken: e.sperrmarken });
      });
    });
  });

  app.post("/plattform/sperren", async (c) => {
    const body = await readJson(c);
    const person = text(body.person, "Person");
    return kontoPruefung(() => {
      const k = kontext();
      const a = plattform(c, k, { frisch: true });
      return mitKontoFehlern(() => {
        const ziel = waehlePerson(k.roh, person);
        if (ziel === a.personId) throw new KontoFehler("gleiche-person", "Die eigene Person lässt sich nicht sperren.");
        const e = sperren(k.roh, ziel, { jetzt: jetztIso(), von: a.personId, handelnd: a.personId, vorCommit: (r) => protokoll("gesperrt", r.betroffen) });
        const faecher = wendeAn(k);
        return c.json({
          ok: true as const, geaendert: e.geaendert, kontoSitzungen: e.sitzungen, fachPersonen: e.betroffen.length,
          faecher: faecher.map((f) => ({ fach: f.fach, sitzungen: f.sessionsGeloescht, schluessel: f.schluesselWiderrufen, pushAbos: f.pushAbosGeloescht })),
        });
      });
    });
  });

  // Alle Anmeldecodes einer Person zurückziehen (Paket 15): auch die anderer Lehrkräfte; die Sitzungen daraus enden, Audit mit der Zahl.
  // Frische Anmeldung wie beim Sperren und Entsperren: Die Aktion sperrt zwar nur, trifft aber Codes vieler Lehrkräfte.
  app.post("/plattform/codes-zurueckziehen", async (c) => {
    const body = await readJson(c);
    const person = text(body.person, "Person");
    return kontoPruefung(() => {
      const k = kontext();
      const a = plattform(c, k, { frisch: true });
      return mitKontoFehlern(() => {
        const ziel = waehlePerson(k.roh, person);
        const zahl = inTransaktion(k.roh, () => zieheAlleKontoCodesZurueck(k.roh, ziel, { jetzt: jetztIso(), audit: true, handelnd: a.personId }));
        return c.json({ ok: true as const, zurueckgezogen: zahl });
      });
    });
  });

  app.post("/plattform/entsperren", async (c) => {
    const body = await readJson(c);
    const person = text(body.person, "Person");
    return kontoPruefung(() => {
      const k = kontext();
      const a = plattform(c, k, { frisch: true });
      return mitKontoFehlern(() => {
        const ziel = waehlePerson(k.roh, person);
        if (zweitbestaetigungAktiv(env())) {
          const f = legeFreigabeAn(k.roh, "entsperren", { person: ziel }, a.personId, jetztIso());
          return c.json({ wartet: true as const, freigabe: freigabeSicht(k, f, a.personId) }, 202);
        }
        return c.json(entsperreMitAudit(k, a, ziel, {}));
      });
    });
  });

  const entsperreMitAudit = (k: KontoKontext, a: PlattformAdminSicht, ziel: string, opt: { freigabe?: string }) => {
    const jetzt = jetztIso();
    const e = entsperren(k.roh, ziel, {
      jetzt, von: a.personId, handelnd: a.personId,
      vorCommit: (r) => {
        if (r.geaendert) protokoll("entsperrt", r.betroffen);
        if (!opt.freigabe) kontoAudit(k.roh, "zweitbestaetigung-entfallen", r.person, { zahl: 1, zeit: jetzt, von: a.personId });
        else schliesseFreigabe(k.roh, opt.freigabe, "ausgefuehrt", a.personId, jetzt);
      },
    });
    return { ok: true as const, geaendert: e.geaendert, fachPersonen: e.betroffen.length };
  };

  // ---------------------------------------------------------------------------------------------------------------------------------
  // Plattform-Admin: Zweitbestätigung

  const freigabeSicht = (k: KontoKontext, f: FreigabeZeile, ich: string) => ({
    id: f.id, art: f.art, personen: Object.entries(f.parameter).filter(([name, v]) => typeof v === "string" && ["a", "b", "person"].includes(name)).map(([name, wert]) => ({ rolle: name, person: wert as string })),
    // manuelles Verknüpfen trägt Fach-Personen (Fach, users.id), keine Konto-Personen: Namen erst zur Anfragezeit aus den Fach-Zeilen
    ...(f.art === "verknuepfen" ? { fachPersonen: fachPersonenDerFreigabe(k, f) } : {}),
    angefragtAm: f.angefragtAm, verfaelltAm: f.verfaelltAm, eigene: f.angefragtVon === ich,
  });
  const fachPersonenDerFreigabe = (k: KontoKontext, f: FreigabeZeile) => {
    try {
      const p = verknuepfenAusFreigabe(f.parameter);
      return [p.a, p.b].map((g, i) => ({ rolle: i === 0 ? "a" : "b", fach: g.fach, name: fachZeile(k.roh, g.fach, g.userId)?.name ?? "" }));
    } catch {
      return [];
    }
  };

  app.get("/plattform/freigaben", (c) => kontoPruefung(() => {
    const k = kontext();
    const a = plattform(c, k);
    // Freigaben für Rollen je Fach (Paket 17.2) bestätigt die Rollen-Seite der Verwaltung: Sie ruft dazu das Fach auf (rollen-routes.ts)
    return c.json({ freigaben: offeneFreigaben(k.roh, jetztIso()).filter((f) => f.art !== "rolle-vergeben").map((f) => freigabeSicht(k, f, a.personId)) });
  }));

  app.post("/plattform/freigaben/:id/bestaetigen", (c) => kontoPruefung(() => {
    const k = kontext();
    const a = plattform(c, k, { frisch: true });
    return mitKontoFehlern(() => {
      const f = freigabe(k.roh, c.req.param("id"), jetztIso());
      if (!f || f.status !== "offen") throw new KontoFehler("unbekannt", "Diese Freigabe gibt es nicht (mehr) oder sie ist abgelaufen.");
      // die anfragende Person bestätigt nie selbst: das ist der Sinn der zweiten Person
      if (f.angefragtVon === a.personId) throw new HttpError(403, "Eine zweite Person muss bestätigen.", { code: "selbst-bestaetigen" });
      const art: FreigabeArt = f.art;
      if (art === "rolle-vergeben") throw new HttpError(409, "Diese Freigabe bestätigen Sie in der Verwaltung unter „Rollen“.", { code: "freigabe-rollen" });
      if (art === "zusammenfuehren") {
        const p = f.parameter as unknown as ZusammenParam;
        const e = fuehreZusammen(k, a, p, { freigabe: f.id, entfaellt: false });
        return c.json({ ok: true as const, ziel: e.ziel, zuordnungen: e.zuordnungen, fachPersonen: e.betroffen.length, neuGesperrt: e.neuGesperrt });
      }
      if (art === "verknuepfen") {
        const e = fuehreVerknuepfen(k, a, verknuepfenAusFreigabe(f.parameter), { freigabe: f.id, entfaellt: false });
        return c.json({ ok: true as const, ziel: e.ziel, zuordnungen: e.zuordnungen, fachPersonen: e.betroffen.length, neuGesperrt: e.neuGesperrt, neuAngelegt: e.neuAngelegt });
      }
      if (art === "recht-vergeben") {
        // Recht ansicht-admin (8.1): vergeben und die Freigabe schließen in EINER Transaktion; die Regeln (kein Schüler, nicht gesperrt) gelten auch jetzt noch
        const recht = f.parameter.recht;
        if (!istRechtArt(recht)) throw new KontoFehler("unbekannt", "Dieses Recht gibt es nicht.");
        const jetzt = jetztIso();
        try {
          const r = vergibRecht(k.roh, { personId: String(f.parameter.person), recht, von: a.personId, jetzt, vorCommit: () => schliesseFreigabe(k.roh, f.id, "ausgefuehrt", a.personId, jetzt) });
          return c.json({ ok: true as const, vergeben: r.vergeben });
        } catch (e) {
          if (e instanceof KlassenFehler) throw new HttpError(e.code === "unbekannt" ? 404 : 409, e.message, { code: e.code });
          throw e;
        }
      }
      return c.json(entsperreMitAudit(k, a, String(f.parameter.person), { freigabe: f.id }));
    });
  }));

  app.post("/plattform/freigaben/:id/ablehnen", (c) => kontoPruefung(() => {
    const k = kontext();
    const a = plattform(c, k);
    const jetzt = jetztIso();
    const f = freigabe(k.roh, c.req.param("id"), jetzt);
    if (!f || f.status !== "offen") throw new HttpError(404, "Diese Freigabe gibt es nicht (mehr) oder sie ist abgelaufen.");
    if (f.art === "rolle-vergeben") throw new HttpError(409, "Diese Freigabe bearbeiten Sie in der Verwaltung unter „Rollen“.", { code: "freigabe-rollen" });
    // die anfragende Person nimmt zurück, jede andere lehnt ab
    schliesseFreigabe(k.roh, f.id, f.angefragtVon === a.personId ? "zurueckgenommen" : "abgelehnt", a.personId, jetzt);
    return c.json({ ok: true as const });
  }));

  // ---------------------------------------------------------------------------------------------------------------------------------
  // Plattform-Admin: Anträge der Lehrkräfte

  app.get("/plattform/antraege", (c) => kontoPruefung(() => {
    const k = kontext();
    plattform(c, k);
    const zeilen = alle<{ id: string; created_at: string; person_id: string; fach: string; kind_user_id: string; ziel_fach: string | null; text: string | null }>(
      k.roh, "SELECT id, created_at, person_id, fach, kind_user_id, ziel_fach, text FROM konto__antrag WHERE status = 'offen' ORDER BY created_at LIMIT ?", MAX_PERSONEN,
    );
    const gesamt = eine<{ n: number }>(k.roh, "SELECT count(*) AS n FROM konto__antrag WHERE status = 'offen'")!.n;
    return c.json({
      gesamt,
      antraege: zeilen.map((z) => {
        const lehrkraft = eine<{ user_id: string }>(k.roh, "SELECT user_id FROM konto__zuordnung WHERE person_id = ? AND fach = ?", z.person_id, z.fach);
        return {
          id: z.id, angelegt: z.created_at, fach: z.fach, zielFach: z.ziel_fach, text: z.text,
          kind: { userId: z.kind_user_id, name: fachZeile(k.roh, z.fach, z.kind_user_id)?.name ?? "" },
          lehrkraft: { name: lehrkraft ? fachZeile(k.roh, z.fach, lehrkraft.user_id)?.name ?? "" : "" },
        };
      }),
    });
  }));

  // Plattform-Admin: Zugriffsprotokoll der fachübergreifenden Ansichten (Plan 8.4). Nur Zähler je (Lehrkraft, Art, Gegenstand, Tag), 180 Tage, keine Inhalte;
  // die Namen werden erst hier aus den Fach-Zeilen und der Klassenliste aufgelöst, nie gespeichert und nie in einer Antwort an Lehrkräfte.
  app.get("/plattform/zugriffe", (c) => kontoPruefung(() => {
    const k = kontext();
    plattform(c, k);
    const art = c.req.query("art");
    if (art && !(ZUGRIFF_ARTEN as readonly string[]).includes(art)) throw new HttpError(400, "Ungültige Angabe: Art.");
    const tage = c.req.query("tage") ? Number(c.req.query("tage")) : undefined;
    if (tage !== undefined && (!Number.isFinite(tage) || tage < 1)) throw new HttpError(400, "Ungültige Angabe: Tage.");
    const beginn = startOffset(c);
    const { zeilen, gesamt } = leseZugriffe(k.roh, {
      jetztMs: jetztMs(), tage, art: art as ZugriffArt | undefined, personId: c.req.query("lehrkraft") || undefined,
      gegenstand: c.req.query("kind") ? `kind:${c.req.query("kind")}` : undefined, limit: MAX_PERSONEN, offset: beginn,
    });
    const personName = (personId: string): string => {
      const z = eine<{ fach: string; user_id: string }>(k.roh, "SELECT fach, user_id FROM konto__zuordnung WHERE person_id = ? ORDER BY fach LIMIT 1", personId);
      return z ? fachZeile(k.roh, z.fach, z.user_id)?.name ?? "" : "";
    };
    const kindImFach = (griff: string): string => {
      const i = griff.indexOf(":");
      return i > 0 ? fachZeile(k.roh, griff.slice(0, i), griff.slice(i + 1))?.name ?? "" : "";
    };
    const klassenName = (gruppenKey: string): string => eine<{ name: string }>(k.roh, "SELECT name FROM konto__klasse WHERE gruppen_key = ?", gruppenKey)?.name ?? "";
    const namen = new Map<string, string>();
    const gemerkt = (schluessel: string, hole: () => string) => { let n = namen.get(schluessel); if (n === undefined) namen.set(schluessel, (n = hole())); return n; };
    return c.json({
      gesamt, beginn, tage: Math.min(tage ?? ZUGRIFF_TAGE, ZUGRIFF_TAGE),
      zugriffe: zeilen.map((z) => ({
        tag: z.tag, art: z.art, zaehler: z.zaehler,
        lehrkraft: { person: z.personId, name: gemerkt(`p:${z.personId}`, () => personName(z.personId)) },
        gegenstand: z.gegenstand.startsWith("klasse:")
          ? { art: "klasse", name: gemerkt(z.gegenstand, () => klassenName(z.gegenstand.slice(7))) }
          : z.gegenstand.startsWith("kind:")
            ? { art: "kind", person: z.gegenstand.slice(5), name: gemerkt(z.gegenstand, () => personName(z.gegenstand.slice(5))) }
            : z.gegenstand.startsWith("kind-fach:")
              // Kind ohne Verbindung, nur in einem Fach angesehen: „kind-fach:<fach>:<users.id>“ (kennzahlen/uebersicht-routen.ts)
              ? { art: "kind", name: gemerkt(z.gegenstand, () => kindImFach(z.gegenstand.slice(10))) }
              : { art: z.gegenstand === "schule" ? "schule" : "sonstige", name: "" },
      })),
    });
  }));

  // Plattform-Admin: Änderungen an Konten und Rechten (Plan 18.6), aus konto__audit, 180 Tage, neueste zuerst. Nur Vorgänge der Verwaltung, keine aus dem
  // Unterricht (AUDIT_UNTERRICHT); der Name der handelnden und der betroffenen Person wird wie oben erst hier aus den Fach-Zeilen aufgelöst. Eine Kennung,
  // zu der es keine Person mehr gibt, zählt als „nicht erfasst“. Nur unter /api/verwaltung und nur mit KONTO_UEBERSICHT und KONTO_VERWALTUNG (Plan 18.2),
  // sonst 404, auch im Fach (/api/konto/admin).
  app.get("/plattform/aenderungen", (c) => kontoPruefung(() => {
    if (!deps.verwaltung || !kontoVerwaltungAn(env())) throw new HttpError(404, "Nicht gefunden.", { code: "verwaltung-aus" });
    if (!kontoUebersichtAn(env())) throw new HttpError(404, "Nicht gefunden.", { code: "uebersicht-aus" });
    const k = kontext();
    plattform(c, k);
    const art = c.req.query("art");
    if (art && !(AENDERUNGS_ARTEN as readonly string[]).includes(art)) throw new HttpError(400, "Ungültige Angabe: Art.");
    const tage = c.req.query("tage") ? Number(c.req.query("tage")) : undefined;
    if (tage !== undefined && (!Number.isFinite(tage) || tage < 1)) throw new HttpError(400, "Ungültige Angabe: Tage.");
    const beginn = startOffset(c);
    const { zeilen, gesamt } = leseAudit(k.roh, { jetztMs: jetztMs(), tage, art: art as AenderungsArt | undefined, limit: MAX_PERSONEN, offset: beginn });
    const namen = new Map<string, { name: string } | null>();
    /** Name einer Konto-Person (nach einer Zusammenführung der Zielperson), null, wenn es sie nicht mehr gibt */
    const person = (id: string): { name: string } | null => {
      let p = namen.get(id);
      if (p === undefined) {
        const da = !!eine(k.roh, "SELECT 1 AS x FROM konto__person WHERE id = ?", id);
        const z = da ? eine<{ fach: string; user_id: string }>(k.roh, "SELECT fach, user_id FROM konto__zuordnung WHERE person_id = ? ORDER BY fach LIMIT 1", zielPerson(k.roh, id)) : undefined;
        namen.set(id, (p = da ? { name: z ? fachZeile(k.roh, z.fach, z.user_id)?.name ?? "" : "" } : null));
      }
      return p;
    };
    return c.json({
      gesamt, beginn, tage: Math.min(tage ?? AUDIT_TAGE, AUDIT_TAGE),
      aenderungen: zeilen.map((zeile) => {
        // Schuleinstellungen betreffen keine Person: person_id nennt dort, wer geändert hat (auch in Einträgen von vor der Spalte von_person_id)
        const z = zeile.art === "schuleinstellung-geaendert" ? { ...zeile, von: zeile.von ?? zeile.personId, personId: null } : zeile;
        const von = z.von && z.von !== AUDIT_SYSTEM ? person(z.von) : null;
        return {
          id: z.id, zeit: z.zeit, art: z.art, person: z.personId ? person(z.personId) : null, fach: z.fach, zahl: z.zahl, rolle: z.rolle,
          von: z.von === AUDIT_SYSTEM ? { art: "system" as const, name: "" } : von ? { art: "person" as const, name: von.name } : { art: "unbekannt" as const, name: "" },
        };
      }),
    });
  }));

  const antragEntscheiden = (status: "erledigt" | "abgelehnt") => (c: Context) => kontoPruefung(() => {
    const k = kontext();
    const a = plattform(c, k);
    // der Freitext kann Namen enthalten und verschwindet mit der Entscheidung
    const n = Number(schreibe(k.roh, "UPDATE konto__antrag SET status = ?, text = NULL, entschieden_von = ?, entschieden_am = ? WHERE id = ? AND status = 'offen'", status, a.personId, jetztIso(), c.req.param("id") ?? "").changes);
    if (n !== 1) throw new HttpError(404, "Diesen offenen Antrag gibt es nicht.");
    return c.json({ ok: true as const });
  });
  app.post("/plattform/antraege/:id/erledigt", antragEntscheiden("erledigt"));
  app.post("/plattform/antraege/:id/abgelehnt", antragEntscheiden("abgelehnt"));

  return app;
}
