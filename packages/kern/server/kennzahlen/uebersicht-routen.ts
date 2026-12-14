// Routen der fachübergreifenden Ansichten für den Browser (Plan einheitliche Anmeldung, 8.2 und 8.3 A und B, Paket 11a): /api/konto/uebersicht/…
//
//   GET  /meine                         was die Lehrkraft in „Alle Fächer“ sehen darf (Menüeintrag, Auswahl der Klassen und Einzelkinder)
//   GET  /klasse/:gruppenKey            Klasse über alle Fächer (Matrix, Hinweise, Zusammenfassung, Fristen, Verknüpfung)
//   GET  /kind/:personId                Kind über alle Fächer (Konto-Person)
//   GET  /kind-fach/:fach/:userId       Kind ohne Konto-Zuordnung: nur dieses Fach
//   POST /vorschlag                     „Verknüpfung vorschlagen“: Freitext-Antrag an die Plattform-Admins
//
// Der Koordinator ist der Fach-Worker, den der Browser anspricht (jedes der vier Fächer kann es sein). Die Routen prüfen das Recht auf Konto-Ebene
// (konto/ansicht-recht.ts: Konto-Sitzung, Lehrkraft, Recht am Gegenstand; Kind-Sitzung 403, fremder Gegenstand 404, ohne Konto-Sitzung 403 mit Code
// konto-anmeldung statt 401), drosseln über das erste Fach (20 Ansichten je Minute und Person), rufen die Fächer, schreiben einmal je Ansicht und Tag das
// Zugriffsprotokoll (nicht bei Nachfragen zu „wird-gerechnet“) und antworten mit `faecher[]` samt Teilstatus. Alle Antworten sind JSON { error, code }
// bei Fehlern. Die Routen stehen vor der Sitzungs-Middleware des Fachs (ein Fach-Cookie genügt nie, es entsteht nie eine Fach-Sitzung), aber hinter
// dem CSRF-Schutz (die einzige ändernde Route ist /vorschlag).
//
// Ohne KONTO_UEBERSICHT oder ohne KONTO_INTERN (Einzelstart, Entwicklung) antworten die Routen mit 404 bzw. 503: Standard geschlossen.

import type { DatabaseSync } from "node:sqlite";
import { Hono, type Context } from "hono";
import { getCookie } from "hono/cookie";
import type { MeineUebersicht } from "../../src/shared/kennzahlen.ts";
import { profil } from "../../src/shared/profil.ts";
import { BESETZT_SEKUNDEN, BESETZT_TEXT, istDatenbankBesetzt } from "../db-besetzt.ts";
import { HttpError, readJson } from "../errors.ts";
import { fachSchluessel } from "../fach-db/fach-database.ts";
import { pruefeAnsichtRecht, TEXT_KEIN_RECHT, type Berechtigung, type Gegenstand } from "../konto/ansicht-recht.ts";
import { kontoFach } from "../konto/db.ts";
import { istAnkreuzbar } from "../konto/klasse.ts";
import { kontoCookieName } from "../konto/schalter.ts";
import { kontoJetzt } from "../konto/uhr.ts";
import { alleKlassenInfos, klassenInfos, legeVerknuepfungsVorschlagAn, protokolliereAnsicht, VORSCHLAG_MAX_ZEICHEN } from "../konto/uebersicht-daten.ts";
import { gegenstandKind, gegenstandKlasse } from "../konto/zugriff.ts";
import { Koordinator, erzeugeTor, type AnsichtAnfrage, type FachTor } from "./koordinator.ts";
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
}

const text = (wert: unknown, was: string, max = 200): string => {
  if (typeof wert !== "string" || !wert.trim() || wert.length > max) throw new HttpError(400, `Ungültige Angabe: ${was}.`, { code: "ungueltig" });
  return wert.trim();
};

export function uebersichtRouten(deps: UebersichtRoutenDeps): Hono {
  const { db, secure } = deps;
  const env = () => deps.env ?? process.env;
  const fachKey = () => deps.fach ?? kontoFach(db) ?? fachSchluessel(profil.key);
  const opt = () => ({ secure, env: env() });
  const jetzt = () => (deps.uhr ? deps.uhr() : kontoJetzt(env()));
  const tor = deps.tor ?? erzeugeTor({ eigenesFach: fachKey(), eigeneRouten: deps.intern ?? null, env: deps.env });
  const koordinator = new Koordinator({ tor, eigenesFach: fachKey(), env: deps.env, uhr: jetzt });
  const r = new Hono();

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

  /** `nachfrage` ist nur dann wahr, wenn der Koordinator für diese Person und Ansicht „wird-gerechnet“ gemeldet hat; das Flag allein genügt nie */
  const anfrage = (c: Context, b: Berechtigung, gegenstand: string): AnsichtAnfrage => ({
    b, kontoCookie: kontoCookie(c), nachfrage: koordinator.nachfrageGilt(b.personId, gegenstand, c.req.query("nachfrage") === "1"), jetzt: jetzt(),
  });

  /** Nach der Antwort: Rechnet noch ein Fach, sind Nachfragen zu dieser Ansicht erlaubt, sonst nicht mehr */
  const merke = (a: AnsichtAnfrage, gegenstand: string, faecher: readonly { status: string }[]) =>
    koordinator.merkeAuftrag(a.b.personId, gegenstand, faecher.some((f) => f.status === "wird-gerechnet"), a.nachfrage);

  /** Drosselung über das erste Fach; Ergebnis ist eine fertige 429-Antwort oder null */
  const gedrosselt = async (c: Context, a: AnsichtAnfrage): Promise<Response | null> => {
    const d = await koordinator.drosseln(a.b.personId, "ansicht", a.nachfrage);
    return d ? c.json({ error: "Zu viele Anfragen, bitte kurz warten.", code: "gedrosselt", retryAfter: d.warteSek }, 429, { "Retry-After": String(d.warteSek) }) : null;
  };

  // --- Menü: was darf ich sehen? -------------------------------------------------------------------------------------------------------
  r.get("/meine", async (c) => {
    const b = pruefeAnsichtRecht(db, c, { art: "irgendeine" }, opt());
    geoeffnet();
    const klassen = b.admin ? alleKlassenInfos(db) : [...klassenInfos(db, b.klassen).values()];
    const bekannt = new Set(klassen.map((k) => k.gruppenKey));
    // eine Klasse mit Recht, aber ohne Eintrag im Konto (Name fehlt): mit ihrem Schlüssel statt eines Namens
    for (const g of b.admin ? [] : b.klassen) if (!bekannt.has(g)) klassen.push({ gruppenKey: g, name: "Klasse", jahrgang: null });
    const einzel = b.admin ? [] : b.einzelkinder;
    const namen = einzel.length ? await koordinator.namen(anfrage(c, b, "meine"), einzel) : {};
    return c.json<MeineUebersicht>({
      admin: b.admin, schulzahlen: b.schulzahlen,
      klassen: klassen.map((k) => ({ gruppenKey: k.gruppenKey, name: k.name, jahrgang: k.jahrgang })),
      einzelkinder: einzel.map((personId) => ({ personId, name: namen[personId] ?? null })),
      faecher: koordinator.faecher(),
    });
  });

  // --- Klasse ----------------------------------------------------------------------------------------------------------------------------------
  r.get("/klasse/:gruppenKey", async (c) => {
    const gruppenKey = c.req.param("gruppenKey");
    const b = pruefeAnsichtRecht(db, c, { art: "klasse", gruppenKey }, opt());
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

  // --- Kind (Konto-Person) ---------------------------------------------------------------------------------------------------------------------
  r.get("/kind/:personId", async (c) => {
    const personId = c.req.param("personId");
    const gegenstand: Gegenstand = { art: "kind", personId };
    const b = pruefeAnsichtRecht(db, c, gegenstand, opt());
    geoeffnet();
    const gegenstandKey = gegenstandKind(personId);
    const a = anfrage(c, b, gegenstandKey);
    const zu = await gedrosselt(c, a);
    if (zu) return zu;
    const gesamt = await koordinator.kind(a, personId, null);
    if (!a.nachfrage) protokolliereAnsicht(db, b.personId, "kind", gegenstandKey, jetzt());
    merke(a, gegenstandKey, gesamt.faecher);
    return c.json(gesamt);
  });

  // --- Kind ohne Konto-Zuordnung: (Fach, users.id) ---------------------------------------------------------------------------------------------
  r.get("/kind-fach/:fach/:userId", async (c) => {
    const fach = c.req.param("fach");
    const userId = c.req.param("userId");
    if (!FACH_NAME.test(fach) || userId.length > 200) throw new HttpError(404, TEXT_KEIN_RECHT, { code: "nicht-gefunden" });
    const b = pruefeAnsichtRecht(db, c, { art: "klassen" }, opt());
    geoeffnet();
    const gegenstand = `kind-fach:${fach}:${userId}`;
    const a = anfrage(c, b, gegenstand);
    const zu = await gedrosselt(c, a);
    if (zu) return zu;
    const gesamt = await koordinator.kindEinesFachs(a, fach, userId);
    if (!a.nachfrage) protokolliereAnsicht(db, b.personId, "kind", gegenstand, jetzt());
    merke(a, gegenstand, gesamt.faecher);
    return c.json(gesamt);
  });

  // --- „Verknüpfung vorschlagen“ ---------------------------------------------------------------------------------------------------------------
  r.post("/vorschlag", async (c) => {
    // zuerst das Recht (eine Kind-Sitzung bekommt 403, nie 400 wegen des Körpers), danach der Körper und das Recht an der angegebenen Klasse
    pruefeAnsichtRecht(db, c, { art: "klassen" }, opt());
    const body = await readJson(c);
    const gruppenKey = text(body.gruppenKey, "Klasse", 300);
    const fach = text(body.fach, "Fach", 20).toLowerCase();
    const kindId = text(body.kindId, "Kind");
    const freitext = body.text === undefined || body.text === null || body.text === "" ? null : text(body.text, "Text", VORSCHLAG_MAX_ZEICHEN);
    if (!FACH_NAME.test(fach)) throw new HttpError(400, "Ungültige Angabe: Fach.", { code: "ungueltig" });
    const b = pruefeAnsichtRecht(db, c, { art: "klasse", gruppenKey }, opt());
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
