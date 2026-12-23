// Fach-lokale, INTERNE Routen der Kennzahlen (Plan einheitliche Anmeldung, 8.2, Paket 10c): /api/konto/kennzahlen/…
//
//   GET  /mitglieder/:gruppenKey   Runde 1: Konto-Person-IDs (oder opake Kürzel ohne Konto) der Kinder in den Fach-Klassen mit Schlüssel G
//   GET  /kind/:personId           Kind in diesem Fach. ?modus=anker: nur ja, nein oder keine-daten (Anker-Runde); sonst die Kennzahlen,
//                                  über den Klassenweg nur mit eigener Zugehörigkeit oder dem Beleg „Anker: Fach X“ (Header x-konto-beleg …)
//   GET  /kind-fach/:userId        Kind ohne Konto-Zuordnung über (Fach, users.id): das Recht prüft das Fach (Mitglied einer Klasse aus G); ?modus=anker: nur die Zugehörigkeit
//   GET  /klasse/:gruppenKey       die Kinder der Fach-Klassen mit Schlüssel G, mit Kennzahlen (fach-lokal, auch Test- und Notweg)
//   POST /personen                 Runde 3: Kennzahlen einer Personenliste (Konto-Personen, Kürzel), mit signiertem Beleg, höchstens 60
//   GET  /schule                   Schulzahlen dieses Fachs, Zellen unter 5 Kindern zusammengefasst. ?stufe=1: reine SQL-Aggregate (schnell, schule-sql.ts),
//                                  sonst (Stufe 2): Teilaufträge je Fach-Klasse über classCtx (Hausaufgaben, Zuweisungen). Mengen mit Schlüsseln der Konto-Person
//   POST /drossel                  Zähler der Drosselung (nur im ersten Fach aus FAECHER)
//   GET  /ferien                   die Ferienzeiträume dieses Fachs (Referenzkalender des ersten Fachs, Paket 11)
//   POST /namen                    Namen von Kindern mit Einzelkind- oder Admin-Recht (Liste „Einzelne Kinder“, Paket 11)
//
// NUR INTERN. Antworten nur auf Aufrufe mit dem Header `x-konto-intern` gleich dem Geheimnis KONTO_INTERN (zeitkonstant), sonst 404.
// Ist das Geheimnis nicht gesetzt (Einzelstart, Entwicklung), antworten die Routen immer mit 404. Ohne den Schalter KONTO_UEBERSICHT
// ebenso. Der Verteiler leitet Browser-Anfragen an diese Pfade nie weiter (ziel() in verteiler.mjs, beide Wege: Pfad und Referer).
// Damit gibt es keinen Browser-Weg, der Drosselung, Exportgrenze und Zugriffsprotokoll umgeht, und die Mengen opaker Kind-Schlüssel in
// FachSchule kommen nie zu einer Lehrkraft mit nur dem Recht `schulzahlen`.
//
// Jeder Teilaufruf prüft Konto-Sitzung und Recht selbst (konto/ansicht-recht.ts, Schritte 1 bis 4: Kind-Sitzung 403, fremder Gegenstand
// 404), die Zugehörigkeit zum Fach (Schritt 5) das Fach selbst. Die Routen sind nur lesend, rufen nie weiter, laufen VOR der
// Sitzungs-Middleware, lesen nur das Konto-Cookie und stellen nie eine Fach-Sitzung aus. Teilaufrufe protokollieren nichts im
// Zugriffsprotokoll (das schreibt nur der Koordinator, einmal je Ansicht und Tag). Alle Antworten tragen JSON { error, code }.
// POST-Routen stehen in QUIET_WRITES (cache.ts): Sie leeren den Zwischenspeicher nicht.

import type { DatabaseSync } from "node:sqlite";
import { Hono, type Context } from "hono";
import { resolveRange } from "@app/server/lernstand.ts";
import { profil } from "../../src/shared/profil.ts";
import {
  MAX_LISTE, type AnkerAntwort, type FachGenutzt, type FachKind, type FachKlasse, type FachSchuleKlasse, type FerienAntwort, type KinderAntwort, type KlasseAntwort,
  type MitgliederAntwort, type NamenAntwort, type SchuleAntwort,
} from "../../src/shared/kennzahlen.ts";
import { getFerien } from "../../src/shared/schoolcalendar.ts";
import { classComputeOf, type ClassCompute } from "../class-compute.ts";
import type { KennzahlenKlassenJob, KennzahlenListenJob } from "../class-jobs.ts";
import { fachSchluessel } from "../fach-db/fach-database.ts";
import { BESETZT_SEKUNDEN, BESETZT_TEXT, istDatenbankBesetzt } from "../db-besetzt.ts";
import { HttpError, readJson } from "../errors.ts";
import { pruefeAnsichtRecht, TEXT_KEIN_RECHT, type Berechtigung } from "../konto/ansicht-recht.ts";
import { kontoFach } from "../konto/db.ts";
import { istAnkreuzbar } from "../konto/klasse.ts";
import { ankerAntwort, gruppenMitLehrkraft, kinderDerKlassen } from "../konto/klassen-mitglieder.ts";
import { userIdsDerPerson, personenDerUsers } from "../konto/kennzahlen-personen.ts";
import { faecherListe, kontoUebersichtAn } from "../konto/schalter.ts";
import { zaehlerFach } from "../konto/sichtbare-faecher.ts";
import { istDrosselArt, Drossel } from "./drossel.ts";
import { berechneSchule, fachGenutzt, opakerSchluessel } from "./fach.ts";
import { busyAntwort, istKennzahlenBusy, KennzahlenBusy } from "./fehler.ts";
import {
  ANKER_KOPF, BELEG_KOPF, INTERN_KOPF, KOORDINATOR_KOPF, istInternerAufruf, kuerzelDesKindes, protokollKuerzel, pruefeBeleg, TEST_AUSFALL_ANTWORT, testAusfall,
} from "./intern.ts";
import { berechneSchuleSql, SCHULE_TAGE } from "./schule-sql.ts";
import { personenSchluessel, schuleMitSchluesseln } from "./schule-schluessel.ts";
import { kennzahlenHole, kennzahlenTags, SCHULZAHLEN_TTL_MS, type KennzahlenAbfrage } from "./speicher.ts";
import { montag, plusTage } from "./regeln.ts";

type Umgebung = Record<string, string | undefined>;

/** So lange wartet eine Route auf eine Berechnung, danach antwortet sie mit `wird-gerechnet` (Teilfrist des Koordinators 3 Sekunden) */
export const WARTE_MS = 2500;
const WARTE_MAX_MS = 3000;
const FACH_NAME = /^[a-z]{2,20}$/;
/** Eine andere Lerngruppe (Kurs, AG) sagt erst ab so vielen Kindern der Klasse etwas darüber, ob das Fach für die Klasse im Einsatz ist */
const LERNGRUPPE_KINDER = 5;
const MAX_KLASSEN = 12;
const MAX_KLASSENPERSONEN = 200;

export interface KennzahlenRoutenDeps {
  db: DatabaseSync;
  /** Cookie-Name der Konto-Sitzung (PUBLIC_URL mit https) */
  secure: boolean;
  env?: Umgebung;
  /** Fachschlüssel (mathe, physik …); Standard: aus der Verbindung bzw. dem App-Schlüssel */
  fach?: string;
  /** Protokollzeile je Personenliste (Standard: console.log); keine IDs, nur Zahl, Kürzel von G und Koordinator */
  log?: (zeile: string) => void;
  /** Zähler der Drosselung (Tests setzen eine eigene Uhr) */
  drossel?: Drossel;
}

const nichtGefunden = () => new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });

/**
 * Der Zähler der Drosselung dieses Prozesses (Fach-Worker). Der Koordinator desselben Fachs ruft die Route /drossel im Prozess auf (nie über
 * das Netz): Beide Wege müssen denselben Zähler treffen, sonst zählte das erste Fach für sich selbst anders als für die anderen.
 */
const gemeinsameDrossel = new Drossel();

const textListe = (wert: unknown, was: string): string[] => {
  if (wert === undefined || wert === null) return [];
  if (!Array.isArray(wert) || wert.some((x) => typeof x !== "string" || !x || x.length > 200)) throw new HttpError(400, `Ungültige Angabe: ${was}.`, { code: "ungueltig" });
  return [...new Set(wert as string[])];
};

export function kennzahlenRouten(deps: KennzahlenRoutenDeps): Hono {
  const { db, secure } = deps;
  const env = () => deps.env ?? process.env;
  const fachKey = () => deps.fach ?? kontoFach(db) ?? fachSchluessel(profil.key);
  const log = deps.log ?? ((zeile: string) => console.log(zeile));
  const drossel = deps.drossel ?? gemeinsameDrossel;
  const opt = () => ({ secure, env: env() });
  const r = new Hono();

  // --- Tür: nur mit dem Geheimnis, nur mit Schalter, sonst 404 (auch für alle unbekannten Pfade darunter) ---------------------------
  r.use("*", async (c, next) => {
    if (!istInternerAufruf(c.req.header(INTERN_KOPF), env()) || !kontoUebersichtAn(env())) return c.json({ error: TEXT_KEIN_RECHT, code: "nicht-gefunden" }, 404);
    // Test-Haken (Übersichten Runde 2, Nr. 32): ein einzelner Fach-Worker lässt sich im Container nicht stoppen, deshalb antwortet dieses Fach auf
    // Teilaufrufe mit 503, damit „nicht erreichbar, der Rest bleibt sichtbar“ prüfbar ist. Nur im Testsystem (TESTSYSTEM_HINWEIS gesetzt).
    if (await testAusfall(fachKey(), env())) return c.json(TEST_AUSFALL_ANTWORT, 503, { "Retry-After": "5" });
    await next();
  });
  r.notFound((c) => c.json({ error: TEXT_KEIN_RECHT, code: "nicht-gefunden" }, 404));
  // Fehler dieser Routen immer als JSON { error, code }, auch wenn der Koordinator dieses Fach im selben Prozess aufruft (Hono-Aufruf ohne die App darüber)
  r.onError((fehler, c) => {
    if (fehler instanceof HttpError) return c.json({ ...(fehler.extra ?? {}), error: fehler.message }, fehler.status);
    if (istDatenbankBesetzt(fehler)) { c.header("Retry-After", String(BESETZT_SEKUNDEN)); return c.json({ error: BESETZT_TEXT, code: "ueberlastet" }, 503); }
    console.error("[kennzahlen] Unerwarteter Fehler:", fehler);
    return c.json({ error: "Auf dem Server ist ein Fehler passiert. Bitte versuch es gleich nochmal.", code: "fehler" }, 500);
  });

  // --- Hilfen -------------------------------------------------------------------------------------------------------------------------
  const rechenhaus = (): ClassCompute => {
    const compute = classComputeOf(db);
    if (!compute) throw new KennzahlenBusy("kein-worker", 30);
    return compute;
  };

  const zeitraum = (q: { zeitraum?: unknown; von?: unknown; bis?: unknown }) => {
    const wert = (v: unknown) => (typeof v === "string" ? v : undefined);
    const range = resolveRange({ zeitraum: wert(q.zeitraum), von: wert(q.von), bis: wert(q.bis) }, new Date().toLocaleDateString("sv-SE"));
    return { range, text: `${range.preset}|${range.from}|${range.to}` };
  };

  const warte = (q: unknown): number => {
    const n = typeof q === "string" && q.trim() !== "" ? Number(q) : WARTE_MS;
    return Number.isFinite(n) ? Math.max(0, Math.min(WARTE_MAX_MS, Math.round(n))) : WARTE_MS;
  };

  /** users.id der Personen dieses Fachs mit Rolle Schüler:in (Reihenfolge der Eingabe, ohne Doppelte) */
  const nurKinder = (ids: readonly string[]): string[] => {
    const kinder: string[] = [];
    for (let i = 0; i < ids.length; i += 400) {
      const stueck = ids.slice(i, i + 400);
      const zeilen = db.prepare(`SELECT id FROM users WHERE role = 'student' AND id IN (${stueck.map(() => "?").join(",")})`).all(...stueck) as { id: string }[];
      const da = new Set(zeilen.map((z) => z.id));
      for (const id of stueck) if (da.has(id)) kinder.push(id);
    }
    return [...new Set(kinder)];
  };

  /** Dauerprüfung (8.1): in welchen der Klassen `gruppen` des Rechts ist die Lehrkraft in DIESEM Fach noch Lehrkraft? Plattform-Admins und Einzelkind-Recht: null */
  const dauerpruefung = (b: Berechtigung, gruppen: readonly string[], fach: string): string[] | null => {
    if (b.admin) return null;
    const relevant = gruppen.filter((g) => b.klassen.includes(g));
    const treffer = new Set<string>();
    for (const uid of userIdsDerPerson(db, fach, b.personId)) for (const g of gruppenMitLehrkraft(db, uid, relevant)) treffer.add(g);
    return [...treffer].sort();
  };

  /** Kennzahlen einer Personenliste aus der Speicherschicht oder dem Rechen-Thread (kein Rückfall: KennzahlenBusy wird 503) */
  const listeHolen = (userIds: readonly string[], gruppe: string | null, z: ReturnType<typeof zeitraum>, warteMs: number): Promise<KennzahlenAbfrage> => {
    const ids = [...userIds].sort();
    const job: KennzahlenListenJob = { kind: "kennzahlen-liste", userIds: ids, gruppe, range: z.range };
    return kennzahlenHole(db, {
      schluessel: { art: "liste", gruppe: gruppe ?? "-", zeitraum: z.text, personen: ids },
      tags: kennzahlenTags(db, ids),
      warteMs,
    }, () => rechenhaus().runKennzahlen(job));
  };

  /** Die Kennzahlen aus dem Text des Rechners, je Kind mit der Konto-Person seiner Zuordnung (der Rechner kennt das Konto nicht) */
  const mitPersonen = (text: string, fach: string): FachKind[] => {
    const liste = JSON.parse(text) as FachKind[];
    const personen = personenDerUsers(db, fach, liste.map((k) => k.kindId));
    return liste.map((k) => ({ ...k, personId: personen.get(k.kindId) ?? null }));
  };

  /** Summe von `fachGenutzt` über höchstens 12 Klassen (billige Zählungen): im Einsatz, wenn es eine davon ist */
  const genutztIn = (klassen: readonly string[]): FachGenutzt => klassen.slice(0, MAX_KLASSEN).map((id) => fachGenutzt(db, id)).reduce<FachGenutzt>(
    (summe, g) => ({ genutzt: summe.genutzt || g.genutzt, zuweisungen: summe.zuweisungen + g.zuweisungen, kinderMitAktivitaet: summe.kinderMitAktivitaet + g.kinderMitAktivitaet }),
    { genutzt: false, zuweisungen: 0, kinderMitAktivitaet: 0 },
  );

  /** Fach-Klassen, in denen diese Kinder Mitglied sind, mit ihrer Zahl, die mit den meisten zuerst */
  const klassenDerKinder = (userIds: readonly string[]): { id: string; kinder: number }[] => {
    const zahl = new Map<string, number>();
    for (let i = 0; i < userIds.length; i += 400) {
      const stueck = userIds.slice(i, i + 400);
      for (const k of db.prepare(`SELECT class_id AS id, COUNT(DISTINCT user_id) AS n FROM memberships WHERE role = 'student' AND user_id IN (${stueck.map(() => "?").join(",")}) GROUP BY class_id`).all(...stueck) as { id: string; n: number }[]) zahl.set(k.id, (zahl.get(k.id) ?? 0) + k.n);
    }
    return [...zahl].map(([id, kinder]) => ({ id, kinder })).sort((a, b) => b.kinder - a.kinder || a.id.localeCompare(b.id));
  };

  /**
   * Ist das Fach im Einsatz? Für einzelne Kinder (`gruppe` null) zählen alle ihre Klassen. Für eine Klasse zählen zuerst nur ihre Fach-Klassen, andere
   * Lerngruppen erst, wenn genug Kinder der Klasse darin sind: Ein Kind in einer AG macht das Fach nicht zum Fach der Klasse. `userIds` sind dann alle
   * bekannten Kinder der Klasse, nicht nur die gewählten.
   */
  const genutztFuer = (userIds: readonly string[], gruppe: string | null): FachGenutzt => {
    if (!gruppe) return genutztIn(klassenDerKinder(userIds).map((k) => k.id));
    const eigene = (db.prepare("SELECT id FROM classes WHERE iserv_key = ?").all(gruppe) as { id: string }[]).map((k) => k.id);
    const ausKlasse = genutztIn(eigene);
    if (ausKlasse.genutzt) return ausKlasse;
    return genutztIn([...eigene, ...klassenDerKinder(userIds).filter((k) => k.kinder >= LERNGRUPPE_KINDER && !eigene.includes(k.id)).map((k) => k.id)]);
  };

  const kinderAntwort = (c: Context, fach: string, a: KennzahlenAbfrage, lehrkraftIn?: string[] | null, genutztVon?: { userIds: readonly string[]; gruppe: string | null }) => {
    if (a.status === "wird-gerechnet") return c.json<KinderAntwort>({ fach, status: "wird-gerechnet", auftrag: a.auftrag, kinder: [], ...(lehrkraftIn !== undefined ? { lehrkraftIn } : {}) }, 202);
    return c.json<KinderAntwort>({
      fach, status: "ok", stand: a.stand, veraltet: a.veraltet, kinder: mitPersonen(a.text, fach),
      ...(genutztVon ? { genutzt: genutztFuer(genutztVon.userIds, genutztVon.gruppe) } : {}),
      ...(lehrkraftIn !== undefined ? { lehrkraftIn } : {}),
    });
  };

  /** Rechenfehler „Fach rechnet gerade nicht“ wird 503 mit Retry-After und JSON { error, code } (kein Inline-Rückfall, Plan 8.2) */
  const mitBusy = async (c: Context, f: () => Promise<Response>): Promise<Response> => {
    try {
      return await f();
    } catch (fehler) {
      if (istKennzahlenBusy(fehler)) { const a = busyAntwort(fehler); return c.json(a.body, a.status, a.headers); }
      throw fehler;
    }
  };

  // --- Runde 1: Mitglieder -------------------------------------------------------------------------------------------------------
  r.get("/mitglieder/:gruppenKey", (c) => {
    const gruppe = c.req.param("gruppenKey");
    const b = pruefeAnsichtRecht(db, c, { art: "klasse", gruppenKey: gruppe }, opt());
    const fach = fachKey();
    const menge = istAnkreuzbar(gruppe) ? kinderDerKlassen(db, [gruppe]) : { kinder: [], nichtUeberIserv: 0 };
    const personen = personenDerUsers(db, fach, menge.kinder.map((k) => k.userId));
    const mitglieder = menge.kinder.map((k) => {
      const person = personen.get(k.userId) ?? null;
      return { person, kuerzel: person ? null : kuerzelDesKindes(fach, k.userId, env()) };
    });
    return c.json<MitgliederAntwort>({ fach, status: mitglieder.length ? "ok" : "keine-daten", gruppe, mitglieder, nichtUeberIserv: menge.nichtUeberIserv, lehrkraftIn: dauerpruefung(b, [gruppe], fach) });
  });

  // --- Kind (Konto-Person): Anker-Runde und Kennzahlen -------------------------------------------------------------------------
  r.get("/kind/:personId", (c) => mitBusy(c, async () => {
    const personId = c.req.param("personId");
    const b = pruefeAnsichtRecht(db, c, { art: "kind", personId }, opt());
    const fach = fachKey();
    const users = nurKinder(userIdsDerPerson(db, fach, personId));
    const dauer = b.ohneAnker ? null : dauerpruefung(b, b.ankerKlassen, fach);
    const eigeneZugehoerigkeit = (): boolean => users.some((u) => ankerAntwort(db, u, b.ankerKlassen) === "ja");

    if (c.req.query("modus") === "anker") {
      const anker: AnkerAntwort["anker"] = !users.length ? "keine-daten" : b.ohneAnker || eigeneZugehoerigkeit() ? "ja" : "nein";
      // Rückweg der Ansicht („Klasse 7c“): nur über den Klassenweg und nur Klassen aus dem Recht der Lehrkraft, in denen das Kind hier Mitglied ist
      const gruppen = anker === "ja" && !b.ohneAnker ? b.ankerKlassen.filter((g) => users.some((u) => ankerAntwort(db, u, [g]) === "ja")) : [];
      return c.json<AnkerAntwort>({ fach, status: "ok", anker, lehrkraftIn: dauer, ...(gruppen.length ? { gruppen } : {}) });
    }

    // Kennzahlen: Einzelkind-Recht und Plattform-Admin ohne Anker-Runde, sonst eigene Zugehörigkeit oder der Beleg „Anker: Fach X“
    let erlaubt = b.ohneAnker || eigeneZugehoerigkeit();
    if (!erlaubt) {
      erlaubt = pruefeBeleg(c.req.header(BELEG_KOPF), { art: "anker", koordinator: c.req.header(KOORDINATOR_KOPF) ?? "", gruppen: b.ankerKlassen, personen: [personId], anker: c.req.header(ANKER_KOPF) ?? "" }, env()) === "ok";
    }
    if (!erlaubt) throw nichtGefunden();
    if (!users.length) return c.json<KinderAntwort>({ fach, status: "keine-daten", kinder: [], lehrkraftIn: dauer });
    return kinderAntwort(c, fach, await listeHolen(users, null, zeitraum(c.req.query()), warte(c.req.query("warte"))), dauer, { userIds: users, gruppe: null });
  }));

  // --- Kind ohne Konto-Zuordnung: (Fach, users.id), das Recht prüft das Fach ------------------------------------------------------
  r.get("/kind-fach/:userId", (c) => mitBusy(c, async () => {
    const userId = c.req.param("userId");
    const b = pruefeAnsichtRecht(db, c, { art: "klassen" }, opt());
    const fach = fachKey();
    // eine bloße users.id öffnet nichts: Mitglied (Quelle IServ, über den Umgebungsanbieter) einer Klasse der Lehrkraft, oder Plattform-Admin
    const erlaubt = nurKinder([userId]).length === 1 && (b.admin || (b.klassen.length > 0 && ankerAntwort(db, userId, b.klassen) === "ja"));
    if (!erlaubt) throw nichtGefunden();
    // ?modus=anker: nur die Zugehörigkeit (ohne zu rechnen), für „Verknüpfung vorschlagen“
    // mit den Klassen des Rechts, in denen das Kind hier Mitglied ist: Für sie holt der Koordinator die Dauerprüfung aller Fächer
    if (c.req.query("modus") === "anker") {
      const gruppen = b.admin ? [] : b.klassen.filter((g) => ankerAntwort(db, userId, [g]) === "ja");
      return c.json<AnkerAntwort>({ fach, status: "ok", anker: "ja", lehrkraftIn: b.admin ? null : dauerpruefung(b, b.klassen, fach), ...(gruppen.length ? { gruppen } : {}) });
    }
    return kinderAntwort(c, fach, await listeHolen([userId], null, zeitraum(c.req.query()), warte(c.req.query("warte"))), b.admin ? null : dauerpruefung(b, b.klassen, fach), { userIds: [userId], gruppe: null });
  }));

  // --- Klasse (fach-lokal) --------------------------------------------------------------------------------------------------------
  r.get("/klasse/:gruppenKey", (c) => mitBusy(c, async () => {
    const gruppe = c.req.param("gruppenKey");
    const b = pruefeAnsichtRecht(db, c, { art: "klasse", gruppenKey: gruppe }, opt());
    const fach = fachKey();
    const lehrkraftIn = dauerpruefung(b, [gruppe], fach);
    const menge = istAnkreuzbar(gruppe) ? kinderDerKlassen(db, [gruppe]) : { kinder: [], nichtUeberIserv: 0 };
    if (!menge.kinder.length) return c.json<KlasseAntwort>({ fach, status: "keine-daten", nichtUeberIserv: menge.nichtUeberIserv, lehrkraftIn });
    const z = zeitraum(c.req.query());
    const a = await listeHolen(menge.kinder.map((k) => k.userId), gruppe, z, warte(c.req.query("warte")));
    if (a.status === "wird-gerechnet") return c.json<KlasseAntwort>({ fach, status: "wird-gerechnet", auftrag: a.auftrag, lehrkraftIn }, 202);
    const kinder = mitPersonen(a.text, fach);
    const klassenIds = db.prepare("SELECT id FROM classes WHERE iserv_key = ?").all(gruppe) as { id: string }[];
    const genutzt = klassenIds.map((k) => fachGenutzt(db, k.id)).reduce(
      (summe, g) => ({ genutzt: summe.genutzt || g.genutzt, zuweisungen: summe.zuweisungen + g.zuweisungen, kinderMitAktivitaet: summe.kinderMitAktivitaet + g.kinderMitAktivitaet }),
      { genutzt: false, zuweisungen: 0, kinderMitAktivitaet: 0 },
    );
    const mitKonto = kinder.filter((k) => k.personId).length;
    const klasse: FachKlasse = { fach, zeitraum: { von: z.range.from, bis: z.range.to }, gruppenKey: gruppe, genutzt, verknuepfungsgrad: kinder.length ? mitKonto / kinder.length : null, kinder };
    return c.json<KlasseAntwort>({ fach, status: "ok", stand: a.stand, veraltet: a.veraltet, klasse, nichtUeberIserv: menge.nichtUeberIserv, lehrkraftIn });
  }));

  // --- Runde 3: Personenliste mit Beleg -------------------------------------------------------------------------------------------
  r.post("/personen", (c) => mitBusy(c, async () => {
    const body = await readJson(c);
    const gruppe = typeof body.gruppe === "string" ? body.gruppe : "";
    if (!gruppe || gruppe.length > 300) throw new HttpError(400, "Ungültige Angabe: gruppe.", { code: "ungueltig" });
    const koordinator = typeof body.koordinator === "string" ? body.koordinator : "";
    if (!FACH_NAME.test(koordinator) || (faecherListe(env()).length > 0 && !faecherListe(env()).includes(koordinator))) throw new HttpError(400, "Ungültige Angabe: koordinator.", { code: "ungueltig" });
    const personenIds = textListe(body.personen, "personen");
    const kuerzelListe = textListe(body.kuerzel, "kuerzel");
    // alle Konto-Personen der Klasse, nur für „im Einsatz“ (eine Auswahl für Gesprächsbögen sagt darüber nichts)
    const klassenPersonen = textListe(body.klasse, "klasse").slice(0, MAX_KLASSENPERSONEN);
    if (personenIds.length + kuerzelListe.length > MAX_LISTE) throw new HttpError(400, `Die Liste ist zu lang (höchstens ${MAX_LISTE}).`, { code: "liste-zu-lang" });

    const b = pruefeAnsichtRecht(db, c, { art: "klasse", gruppenKey: gruppe }, opt());
    const fach = fachKey();
    // eine Protokollzeile je Liste: Zahl, Kürzel von G, Koordinator, keine IDs
    log(`[kennzahlen] Liste von ${koordinator} für Gruppe ${protokollKuerzel(gruppe)}: ${personenIds.length + kuerzelListe.length} Personen`);

    // die Personen dieses Fachs: Konto-Personen über ihre Zuordnung, Kürzel über die Mitglieder der Klasse
    const userIds: string[] = [];
    for (const p of personenIds) userIds.push(...nurKinder(userIdsDerPerson(db, fach, p)));
    if (kuerzelListe.length) {
      const gesucht = new Set(kuerzelListe);
      for (const k of kinderDerKlassen(db, istAnkreuzbar(gruppe) ? [gruppe] : []).kinder) if (gesucht.has(kuerzelDesKindes(fach, k.userId, env()) ?? "")) userIds.push(k.userId);
    }
    const kinder = [...new Set(userIds)].sort();
    const klassenKinder = (): string[] => [...new Set([
      ...kinder, ...nurKinder(klassenPersonen.flatMap((p) => userIdsDerPerson(db, fach, p))), ...kinderDerKlassen(db, istAnkreuzbar(gruppe) ? [gruppe] : []).kinder.map((k) => k.userId),
    ])];
    const dauer = dauerpruefung(b, [gruppe], fach);

    // Zugehörigkeit (8.2, zweistufig): in einer Fach-Klasse aus G ODER ein gültiger Beleg des Koordinators über die ganze Liste
    let erlaubt = b.admin || kinder.every((id) => ankerAntwort(db, id, [gruppe]) === "ja");
    if (!erlaubt) {
      erlaubt = pruefeBeleg(body.beleg, { art: "liste", koordinator, gruppen: [gruppe], personen: [...personenIds, ...kuerzelListe] }, env()) === "ok";
    }
    if (!erlaubt) return c.json<KinderAntwort>({ fach, status: "keine-berechtigung", kinder: [], lehrkraftIn: dauer });
    if (!kinder.length) return c.json<KinderAntwort>({ fach, status: "keine-daten", kinder: [], lehrkraftIn: dauer });
    return kinderAntwort(c, fach, await listeHolen(kinder, gruppe, zeitraum(body), warte(body.warte)), dauer, { userIds: klassenKinder(), gruppe });
  }));

  // --- Schule: Stufe 1 (SQL) und Stufe 2 (Teilaufträge je Fach-Klasse) -------------------------------------------------------------
  /** Opake Schlüssel verknüpfter Kinder und Lehrkräfte auf `p:<Konto-Person>` umschreiben, damit der Koordinator sie über Fächer einmal zählen kann */
  const schluesselAbbildung = (): Map<string, string> => {
    const fach = fachKey();
    const ids = (db.prepare("SELECT id FROM users").all() as { id: string }[]).map((u) => u.id);
    const personen = personenDerUsers(db, fach, ids);
    const abbildung = new Map<string, string>();
    for (const id of ids) { const person = personen.get(id); if (person) abbildung.set(opakerSchluessel(fach, id), personenSchluessel(person)); }
    return abbildung;
  };
  const schuljahrAb = (heute: string) => { const [j, m] = heute.split("-").map(Number) as [number, number]; return `${m >= 8 ? j : j - 1}-08-01`; };

  r.get("/schule", (c) => mitBusy(c, async () => {
    pruefeAnsichtRecht(db, c, { art: "schule" }, opt());
    const fach = fachKey();
    const z = zeitraum(c.req.query());
    const klassenIds = (db.prepare("SELECT id FROM classes ORDER BY id").all() as { id: string }[]).map((k) => k.id);
    const stufe = c.req.query("stufe") === "1" ? 1 : 2;
    const heute = new Date().toLocaleDateString("sv-SE");
    // Montag der Vergleichswoche (vom Koordinator nach dem Referenzkalender bestimmt): ein Montag in den Daten, vor dieser Woche
    const wunsch = c.req.query("vergleich");
    const vergleichAb = stufe === 1 && wunsch && /^\d{4}-\d{2}-\d{2}$/.test(wunsch) && montag(wunsch) === wunsch && wunsch < montag(heute) && wunsch >= plusTage(heute, -(SCHULE_TAGE - 1)) ? wunsch : null;
    const a = await kennzahlenHole(db, {
      schluessel: stufe === 1 ? { art: "schule-1", gruppe: `v:${vergleichAb ?? "-"}`, zeitraum: heute } : { art: "schule", gruppe: "-", zeitraum: z.text },
      // Stufe 1 hängt nur an der Frist (15 Minuten): jede gespeicherte Runde im Unterricht würde sonst die Schulansicht leeren
      tags: stufe === 1 ? [] : kennzahlenTags(db, [], klassenIds),
      ttlMs: SCHULZAHLEN_TTL_MS,
      warteMs: warte(c.req.query("warte")),
      veraltetOk: true,
    }, async () => {
      if (stufe === 1) return JSON.stringify(await berechneSchuleSql(db, { fach, heute, vergleichAb, schuljahrAb: schuljahrAb(heute) }));
      const jobs: KennzahlenKlassenJob[] = klassenIds.map((classId) => ({ kind: "kennzahlen-klasse", classId, range: z.range }));
      const teile = await rechenhaus().runTeile(jobs);
      const klassen = teile.map((t) => JSON.parse(t.text) as FachSchuleKlasse).filter((k) => k.kinder > 0);
      return JSON.stringify(berechneSchule(fach, z.range, klassen));
    });
    if (a.status === "wird-gerechnet") return c.json<SchuleAntwort>({ fach, status: "wird-gerechnet", auftrag: a.auftrag }, 202);
    const schule = schuleMitSchluesseln(JSON.parse(a.text), schluesselAbbildung());
    return c.json<SchuleAntwort>({ fach, status: "ok", stand: a.stand, veraltet: a.veraltet, schule });
  }));

  // --- Ferien: der Koordinator übernimmt den Kalender des ersten Fachs ---------------------------------------------------------
  r.get("/ferien", (c) => c.json<FerienAntwort>({ fach: fachKey(), ferien: getFerien().map(([von, bis]) => [von, bis] as [string, string]) }));

  // --- Namen: nur für Kinder, die die Anfrage ohne Klassenweg sehen darf (Einzelkind-Recht, Admin) -----------------------------
  r.post("/namen", async (c) => {
    const body = await readJson(c);
    const personen = textListe(body.personen, "personen");
    if (personen.length > MAX_LISTE) throw new HttpError(400, `Die Liste ist zu lang (höchstens ${MAX_LISTE}).`, { code: "liste-zu-lang" });
    const fach = fachKey();
    const namen: Record<string, string> = {};
    for (const personId of personen) {
      let darf = false;
      try { darf = pruefeAnsichtRecht(db, c, { art: "kind", personId }, opt()).ohneAnker; } catch (fehler) { if (!(fehler instanceof HttpError) || fehler.status !== 404) throw fehler; }
      if (!darf) continue;
      const nur = nurKinder(userIdsDerPerson(db, fach, personId));
      const zeile = nur.length ? (db.prepare("SELECT name FROM users WHERE id = ?").get(nur[0]) as { name: string } | undefined) : undefined;
      if (zeile) namen[personId] = zeile.name;
    }
    return c.json<NamenAntwort>({ fach, namen });
  });

  // --- Drosselung: der Zähler steht im ersten Fach aus FAECHER ---------------------------------------------------------------------
  r.post("/drossel", async (c) => {
    if (zaehlerFach(env()) !== fachKey()) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "kein-zaehler" });
    const body = await readJson(c);
    const person = typeof body.person === "string" ? body.person : "";
    if (!person || person.length > 100 || !istDrosselArt(body.art)) throw new HttpError(400, "Ungültige Angabe.", { code: "ungueltig" });
    if (body.erstatten === true) { drossel.erstatte(person, body.art); return c.json({ erlaubt: true }); }
    const urteil = drossel.pruefe(person, body.art, body.nachfrage === true);
    if (urteil.erlaubt) return c.json({ erlaubt: true, rest: urteil.rest });
    return c.json({ error: "Zu viele Anfragen, bitte kurz warten.", code: "gedrosselt" }, 429, { "Retry-After": String(urteil.warteSek) });
  });

  return r;
}
