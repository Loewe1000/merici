// Saat für merici-alle-uebersicht.test.ts: legt in der Gesamtdatei EINES Fachs Kinder, Lehrkräfte, Konto-Personen und ein paar Runden an
// (mit dem echten openDatabase der App; im App-Ordner aufrufen, damit @app auf die App zeigt). Das letzte Fach legt auch die Klassenleitungen an
// und gibt als JSON auf stdout aus, was der Test braucht (Klassenschlüssel, Personen, Konto-Cookies). Keine echten Daten, nur erfundene Namen.
// cd apps/merici-mathe && MERICI_FACH=mathe FAECHER=… KONTO_SCHICHT=an … npx tsx ../../packages/kern/server/tests/uebersicht-saat.ts <datei> <fach> [letztes]

import { Hono } from "hono";

const [datei, fach, letztes] = process.argv.slice(2);
delete process.env.MERICI_TEST_PRAEFIX;
process.env.MERICI_LAYOUT = "2";
process.env.MERICI_FACH = fach;
const { openDatabase, run } = await import("@app/server/db.ts");
const { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } = await import("@app/server/config.ts");
const { provisionUser } = await import("@app/server/provisioning.ts");
const { kontoNachLogin } = await import("../konto/personen.ts");
const { schreibeKlassen } = await import("../konto/klasse.ts");
const { trageKlasseEin } = await import("../konto/klassenlehrkraft.ts");
const { legeKontoSitzungAn } = await import("../konto/sitzung.ts");
const { createSession } = await import("../sessions.ts");

const ADMIN_UUID = "aaaaaaaa-1111-2222-3333-444444444444";
const options = { teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s" };
const G = (n: number, name: string) => ({ id: n, uuid: `u${name.replace(/\W/g, "")}`, act: `klasse.${name.replace(/\W/g, "")}`, name });
const G5A = G(1, "Klasse 5a");
const G5B = G(2, "Klasse 5b");

const db = openDatabase(datei) as unknown as import("node:sqlite").DatabaseSync;
const roh = (db as unknown as { roh(): import("node:sqlite").DatabaseSync }).roh();

const kind = (sub: string, groups: Record<string, typeof G5A>, mitKonto = true) => {
  const id = provisionUser(db as never, { sub, name: sub, uuid: `uuid-${sub}`, groups }, options).user.id;
  if (mitKonto) kontoNachLogin(db, { userId: id, rolle: "student", sub, uuid: `uuid-${sub}` });
  return id;
};
const lehrkraft = (sub: string, groups: Record<string, typeof G5A>, uuid = `uuid-${sub}`) => {
  const id = provisionUser(db as never, { sub, name: sub, uuid, roles: ["Lehrer"], groups }, options).user.id;
  kontoNachLogin(db, { userId: id, rolle: "teacher", sub, uuid });
  return id;
};
const runde = (userId: string) => run(db as never, "INSERT INTO results (user_id, kind, block_id, level, correct, total, score, created_at, items_json) VALUES (?, 'block', 'a', 2, 5, 6, 80, ?, '[]')", userId, new Date().toISOString());

// Anna in allen vier Fächern, Ben in Mathe und Physik, Cleo nur in Mathe, Ulf ohne Konto-Zuordnung in Mathe und Physik (gleicher Name: nur Anzeige)
const mitgliedIn: Record<string, string[]> = { anna: ["mathe", "physik", "informatik", "musik"], ben: ["mathe", "physik"], cleo: ["mathe"], ulf: ["mathe", "physik"] };
const ids: Record<string, string> = {};
for (const [name, faecher] of Object.entries(mitgliedIn)) {
  if (!faecher.includes(fach)) continue;
  ids[name] = kind(name, { "1": G5A }, name !== "ulf");
  if (name !== "cleo") runde(ids[name]!);
}
if (fach === "mathe") ids.dora = kind("dora", { "2": G5B });
ids.lena = lehrkraft("lena", { "1": G5A });
if (fach === "mathe") ids.lars = lehrkraft("lars", { "2": G5B });
ids.ada = lehrkraft("ada", { "1": G5A }, ADMIN_UUID);

if (letztes === "letztes") {
  const personVonSub = (sub: string) => (roh.prepare("SELECT person_id FROM konto__identitaet WHERE sub = ? LIMIT 1").get(sub) as { person_id: string } | undefined)?.person_id ?? null;
  // die Klassen 5a und 5b gibt es in Mathe (Schlüssel gleich in allen Fächern)
  const key = (name: string) => (roh.prepare("SELECT iserv_key FROM mathe__classes WHERE name = ?").get(name) as { iserv_key: string }).iserv_key;
  const KEY = { a5: key("Klasse 5a"), b5: key("Klasse 5b") };
  const p = { anna: personVonSub("anna"), ben: personVonSub("ben"), cleo: personVonSub("cleo"), lena: personVonSub("lena"), lars: personVonSub("lars"), ada: personVonSub("ada"), dora: personVonSub("dora") };
  const jetzt = new Date().toISOString();
  schreibeKlassen(roh as never, [{ key: KEY.a5, name: "Klasse 5a", jahrgang: 5 }, { key: KEY.b5, name: "Klasse 5b", jahrgang: 5 }], jetzt);
  trageKlasseEin(roh as never, { personId: p.lena!, gruppenKey: KEY.a5, von: p.ada!, jetzt: Date.now() });
  trageKlasseEin(roh as never, { personId: p.lars!, gruppenKey: KEY.b5, von: p.ada!, jetzt: Date.now() });
  const anmelden = async (personId: string, uuid: string | null): Promise<string> => {
    const h = new Hono();
    h.get("/", (c) => c.json({ ok: legeKontoSitzungAn(db as never, c, personId, { secure: config.cookieSecure, uuid }) }));
    const r = await h.request("/");
    if (!((await r.json()) as { ok: boolean }).ok) throw new Error(`keine Sitzung für ${personId}`);
    return r.headers.getSetCookie().map((s) => s.split(";")[0]).join("; ");
  };
  const cookie = { lena: await anmelden(p.lena!, "uuid-lena"), lars: await anmelden(p.lars!, "uuid-lars"), ada: await anmelden(p.ada!, ADMIN_UUID), anna: await anmelden(p.anna!, "uuid-anna") };
  // eine echte Fach-Sitzung von Lena in diesem (letzten) Fach: Sie gilt für die Ansichten nie, nur die Konto-Sitzung zählt
  const fachCookie = await (async () => {
    const h = new Hono();
    h.get("/", (c) => { createSession(db as never, c, ids.lena!, { days: 30, secure: config.cookieSecure }); return c.json({ ok: true }); });
    const r = await h.request("/");
    return r.headers.getSetCookie().map((x) => x.split(";")[0]).join("; ");
  })();
  console.log(JSON.stringify({ KEY, p, cookie, fachCookie, fachCookieName: fachCookie.split("=")[0] }));
}
(db as unknown as { close(): void }).close();
