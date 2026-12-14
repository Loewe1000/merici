// Speicherschicht der Kennzahlen (kennzahlen/speicher.ts, Paket 10a): Schlüssel mit Hash der Personenliste, Frist statt ALL_TAG, Tags
// aller Fach-Klassen der Kinder, geteilte Berechnung, wird-gerechnet, letzter Stand; Teilaufrufe leeren den Speicher nicht (cache.ts).
// npx tsx --test ../../packages/kern/server/tests/mit-app/kennzahlen-speicher.test.ts   (in einer App)
import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { DEFAULT_CLASS_GROUP_PATTERN, normalizeName } from "@app/server/config.ts";
import { get, openDatabase, type Db } from "@app/server/db.ts";
import { provisionUser, type ProvisioningOptions } from "@app/server/provisioning.ts";
import { ALL_TAG, cacheInvalidation, classTag, configureCache, invalidate, invalidateAll, invalidateUser, stampOf, tagVersion } from "../../cache.ts";
import { KennzahlenBusy } from "../../kennzahlen/fehler.ts";
import {
  auftragsKennung, KENNZAHLEN_TTL_MS, kennzahlenAnzahl, kennzahlenHole, kennzahlenTags, listenHash, schluesselText, SCHULZAHLEN_TTL_MS, type KennzahlenSchluessel,
} from "../../kennzahlen/speicher.ts";

const options: ProvisioningOptions = {
  teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "s",
};
const G5A = { id: 1, uuid: "u5a", act: "klasse.5a", name: "Klasse 5a" };
const G5B = { id: 2, uuid: "u5b", act: "klasse.5b", name: "Klasse 5b" };

function welt() {
  const db: Db = openDatabase(":memory:");
  configureCache(db, { enabled: true });
  const kind = (sub: string, groups: Record<string, typeof G5A>) => provisionUser(db, { sub, name: sub, groups }, options).user.id;
  const ids = { anna: kind("anna", { "1": G5A }), ben: kind("ben", { "1": G5A, "2": G5B }), cleo: kind("cleo", {}) };
  const klasse = (name: string) => get<{ id: string }>(db, "SELECT id FROM classes WHERE name = ?", name)!.id;
  const k = { a: klasse("Klasse 5a"), b: klasse("Klasse 5b") };
  return { db, ids, k };
}

const schluessel = (personen: string[], art = "klasse"): KennzahlenSchluessel => ({ art, gruppe: "g", zeitraum: "jahr", personen });
/** zählt die Berechnungen; liefert „n:<Zähler>“ */
const zaehler = (verzoegerungMs = 0) => {
  let n = 0;
  return { get n() { return n; }, compute: async () => { const nr = ++n; if (verzoegerungMs) await new Promise((r) => setTimeout(r, verzoegerungMs)); return `n:${nr}`; } };
};
const text = (a: Awaited<ReturnType<typeof kennzahlenHole>>) => (a.status === "fertig" ? a.text : "wird-gerechnet");

test("Hash der Personenliste: unabhängig von Reihenfolge und Doppelten, andere Liste gibt anderen Schlüssel", () => {
  assert.equal(listenHash(["b", "a", "a"]), listenHash(["a", "b"]));
  assert.notEqual(listenHash(["a", "b"]), listenHash(["a", "c"]));
  assert.match(listenHash(["a"]), /^[0-9a-f]{32}$/);
  assert.notEqual(schluesselText(schluessel(["a"])), schluesselText(schluessel(["b"])));
  assert.notEqual(schluesselText(schluessel(["a"], "klasse")), schluesselText(schluessel(["a"], "kind")));
  assert.equal(auftragsKennung(schluessel(["a"])), auftragsKennung(schluessel(["a"])));
  assert.doesNotMatch(auftragsKennung(schluessel(["geheime-id"])), /geheime/);
});

test("Treffer innerhalb der Frist, danach neu; andere Personenliste rechnet neu", async () => {
  const w = welt();
  const z = zaehler();
  const liste = [w.ids.anna, w.ids.ben];
  const tags = kennzahlenTags(w.db, liste);
  const hole = (personen: string[], jetzt: number, extra: { ttlMs?: number } = {}) => kennzahlenHole(w.db, { schluessel: schluessel(personen), tags: kennzahlenTags(w.db, personen), jetzt, ...extra }, z.compute);
  assert.equal(text(await hole(liste, 1_000)), "n:1");
  assert.equal(text(await hole([w.ids.ben, w.ids.anna], 1_000 + KENNZAHLEN_TTL_MS - 1)), "n:1", "gleiche Liste in anderer Reihenfolge, noch in der Frist");
  assert.equal(z.n, 1);
  assert.equal(text(await hole(liste, 1_000 + KENNZAHLEN_TTL_MS + 1)), "n:2", "Frist abgelaufen");
  assert.equal(text(await hole([w.ids.anna], 1_000 + KENNZAHLEN_TTL_MS + 2)), "n:3", "andere Liste, anderer Eintrag");
  assert.equal(text(await hole(liste, 1_000 + KENNZAHLEN_TTL_MS + 60_000, { ttlMs: SCHULZAHLEN_TTL_MS })), "n:2", "Schulzahlen: längere Frist, der Eintrag von oben gilt");
  assert.ok(tags.length >= 4);
});

test("nicht an ALL_TAG gebunden: Anmeldungen und Schreibzugriffe leeren die Schicht nicht, eine neue Runde eines Kindes schon", async () => {
  const w = welt();
  const z = zaehler();
  const liste = [w.ids.anna, w.ids.ben];
  const hole = (personen = liste) => kennzahlenHole(w.db, { schluessel: schluessel(personen), tags: kennzahlenTags(w.db, personen) }, z.compute);
  assert.equal(text(await hole()), "n:1");
  invalidateAll(w.db);
  invalidateAll(w.db);
  assert.equal(text(await hole()), "n:1", "ALL_TAG ändert nichts");
  invalidateUser(w.db, w.ids.ben);
  assert.equal(text(await hole()), "n:2", "Runde von Ben: neu");
  assert.equal(text(await hole()), "n:2");
});

test("Tags aller Fach-Klassen der Kinder: Runde in einer anderen Fach-Klasse des Kindes macht die Liste ungültig, Kind ohne Klasse hängt an seinem userTag", async () => {
  const w = welt();
  const z = zaehler();
  const hole = (personen: string[]) => kennzahlenHole(w.db, { schluessel: schluessel(personen), tags: kennzahlenTags(w.db, personen) }, z.compute);
  assert.deepEqual(kennzahlenTags(w.db, [w.ids.cleo]).sort(), [`user:${w.ids.cleo}`], "ohne Mitgliedschaft nur der userTag");
  const tagsBen = kennzahlenTags(w.db, [w.ids.ben]);
  assert.ok(tagsBen.includes(classTag(w.k.a)) && tagsBen.includes(classTag(w.k.b)), "beide Klassen von Ben");
  await hole([w.ids.anna, w.ids.ben]);
  await hole([w.ids.anna]);
  assert.equal(z.n, 2);
  invalidate(w.db, classTag(w.k.b));              // Änderung nur in 5b: betrifft Ben, nicht Anna
  await hole([w.ids.anna]);
  assert.equal(z.n, 2, "Liste nur mit Anna bleibt gültig");
  await hole([w.ids.anna, w.ids.ben]);
  assert.equal(z.n, 3, "Liste mit Ben ist ungültig, obwohl die Anfrage Klasse 5a betrifft");
  await hole([w.ids.cleo]);
  const vorher = z.n;
  invalidateUser(w.db, w.ids.cleo);
  await hole([w.ids.cleo]);
  assert.equal(z.n, vorher + 1);
});

test("gleichzeitige Anfragen teilen eine Berechnung; nach einer Änderung während der Rechnung nie das ältere Ergebnis", async () => {
  const w = welt();
  const z = zaehler(60);
  const liste = [w.ids.anna];
  const hole = () => kennzahlenHole(w.db, { schluessel: schluessel(liste), tags: kennzahlenTags(w.db, liste) }, z.compute);
  const alle = await Promise.all(Array.from({ length: 5 }, hole));
  assert.deepEqual(new Set(alle.map(text)), new Set(["n:1"]));
  assert.equal(z.n, 1);
  invalidateUser(w.db, w.ids.anna);
  const laufend = hole();                                // Rechnung 2 läuft …
  await new Promise((r) => setTimeout(r, 10));
  invalidateUser(w.db, w.ids.anna);                      // … Änderung …
  const danach = await hole();                           // … wer jetzt fragt, bekommt eine neue Rechnung
  assert.equal(text(danach), "n:3");
  assert.equal(text(await laufend), "n:2", "die laufende Anfrage bekommt ihr eigenes Ergebnis");
  assert.equal(text(await hole()), "n:3", "gespeichert ist nur das gültige");
  assert.equal(z.n, 3);
});

test("wird-gerechnet mit Auftrags-Kennung, die Nachfrage schließt sich der laufenden Berechnung an", async () => {
  const w = welt();
  const z = zaehler(120);
  const liste = [w.ids.anna, w.ids.ben];
  const hole = (warteMs?: number) => kennzahlenHole(w.db, { schluessel: schluessel(liste), tags: kennzahlenTags(w.db, liste), warteMs }, z.compute);
  const erste = await hole(10);
  assert.equal(erste.status, "wird-gerechnet");
  assert.equal((erste as { auftrag: string }).auftrag, auftragsKennung(schluessel(liste)));
  const zweite = await hole(2_000);
  assert.equal(text(zweite), "n:1");
  assert.equal(z.n, 1, "nicht doppelt gerechnet");
  assert.equal(kennzahlenAnzahl(w.db), 1);
  const dritte = await hole(0);
  assert.equal(text(dritte), "n:1", "aus der Schicht, ohne zu warten");
});

test("letzter Stand sofort, im Hintergrund neu (Schulzahlen): veraltet-Kennzeichen, danach frisch", async () => {
  const w = welt();
  const z = zaehler(30);
  const liste = [w.ids.anna];
  const hole = (jetzt: number, veraltetOk = true) => kennzahlenHole(w.db, { schluessel: schluessel(liste, "schule"), tags: kennzahlenTags(w.db, liste), ttlMs: SCHULZAHLEN_TTL_MS, veraltetOk, jetzt }, z.compute);
  const erste = await hole(1_000);
  assert.deepEqual([erste.status, text(erste)], ["fertig", "n:1"], "ohne Eintrag wird gewartet");
  const alt = await hole(1_000 + SCHULZAHLEN_TTL_MS + 1);
  assert.equal(alt.status, "fertig");
  assert.equal((alt as { veraltet: boolean }).veraltet, true);
  assert.equal(text(alt), "n:1", "sofort der alte Stand");
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(z.n, 2, "im Hintergrund neu gerechnet");
  const frisch = await hole(1_000 + SCHULZAHLEN_TTL_MS + 100);
  assert.equal((frisch as { veraltet: boolean }).veraltet, false);
  assert.equal(text(frisch), "n:2");
  assert.equal((frisch as { stand: number }).stand, 1_000 + SCHULZAHLEN_TTL_MS + 1, "Stand der Berechnung sichtbar");
});

test("Fehler (z. B. KennzahlenBusy) gehen unverändert an den Aufrufer und werden nie gemerkt", async () => {
  const w = welt();
  let versuche = 0;
  const liste = [w.ids.anna];
  const hole = () => kennzahlenHole(w.db, { schluessel: schluessel(liste), tags: kennzahlenTags(w.db, liste) }, async () => { if (++versuche === 1) throw new KennzahlenBusy("warteschlange-voll", 5); return "ok"; });
  await assert.rejects(hole(), (error: unknown) => error instanceof KennzahlenBusy);
  assert.equal(kennzahlenAnzahl(w.db), 0);
  assert.equal(text(await hole()), "ok");
});

test("Teilaufrufe leeren den Speicher nicht: POST /api/konto/kennzahlen/… lässt ALL_TAG und die Stempel unverändert", async () => {
  const w = welt();
  const app = new Hono();
  app.use("*", cacheInvalidation(w.db));
  app.post("/api/konto/kennzahlen/personen", (c) => c.json({ ok: true }));
  app.post("/api/konto/kennzahlen/drossel", (c) => c.json({ ok: true }));
  app.post("/api/andere", (c) => c.json({ ok: true }));
  const vorher = [tagVersion(w.db, ALL_TAG), stampOf(w.db, [classTag(w.k.a)])];
  for (const pfad of ["/api/konto/kennzahlen/personen", "/api/konto/kennzahlen/drossel"]) assert.equal((await app.request(pfad, { method: "POST" })).status, 200);
  assert.deepEqual([tagVersion(w.db, ALL_TAG), stampOf(w.db, [classTag(w.k.a)])], vorher, "version() von ALL_TAG gleich");
  assert.equal((await app.request("/api/andere", { method: "POST" })).status, 200);
  assert.equal(tagVersion(w.db, ALL_TAG), vorher[0] as number + 1, "Gegenprobe: eine andere schreibende Anfrage leert");
});
