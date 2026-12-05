// Versionshinweis (kern/server/version.ts): Releases lesen, mit der eigenen Version vergleichen, Zwischenspeicher, Aktualisierer-Stand.
//   npx tsx --test packages/kern/server/tests/version.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { aktualisiererStand, eigeneVersion, holeReleases, leseReleases, releaseCache, repoAus, STANDARD_QUELLE, vergleiche } from "../version.ts";

const release = (tag: string, rev: string, commitAt: string, aenderungen: string[]) => ({
  tag_name: tag,
  html_url: `https://github.com/Loewe1000/merici/releases/tag/${tag}`,
  published_at: commitAt,
  draft: false,
  prerelease: false,
  body: `Stand ${rev} vom ${commitAt.slice(0, 10)}.\n\nÄnderungen:\n${aenderungen.map((a) => `- ${a}`).join("\n")}\n\n<!-- merici-version {"rev":"${rev}","commitAt":"${commitAt}"} -->`,
});

const GITHUB = [
  release("stabil-2026-12-12", "ccccccc", "2026-12-12T10:00:00+01:00", ["Brüche: neue Tipps", "Physik: Rückmeldung zum Ohmschen Gesetz"]),
  { tag_name: "v1.0", body: "anderes Release", published_at: "2026-12-10T00:00:00Z" },
  release("stabil-2026-12-05", "bbbbbbb", "2026-12-05T10:00:00+01:00", ["Brüche: neue Tipps", "Informatik: Level 4"]),
  release("stabil-2026-11-28", "aaaaaaa", "2026-11-28T10:00:00+01:00", ["Start"]),
  { tag_name: "stabil-kaputt", body: "<!-- merici-version {kein json} -->" },
  { ...release("stabil-entwurf", "ddddddd", "2026-12-13T10:00:00+01:00", []), draft: true },
];

test("Releases: nur stabile mit Versionszeile, neueste zuerst, Änderungen als Liste", () => {
  const r = leseReleases(GITHUB);
  assert.deepEqual(r.map((v) => v.tag), ["stabil-2026-12-12", "stabil-2026-12-05", "stabil-2026-11-28"]);
  assert.deepEqual(r[0].aenderungen, ["Brüche: neue Tipps", "Physik: Rückmeldung zum Ohmschen Gesetz"]);
  assert.equal(r[0].url, "https://github.com/Loewe1000/merici/releases/tag/stabil-2026-12-12");
  assert.deepEqual(leseReleases({ message: "rate limit" }), []);
  assert.equal(leseReleases([{ ...GITHUB[0], html_url: "javascript:alert(1)" }])[0].url, null);
});

test("Vergleich: eigene Version unter den Releases", () => {
  const r = leseReleases(GITHUB);
  assert.equal(vergleiche({ rev: "ccccccc", commitAt: null }, r).stand, "aktuell");
  const zwei = vergleiche({ rev: "aaaaaaa", commitAt: null }, r);
  assert.equal(zwei.stand, "neuer");
  assert.equal(zwei.neuer, 2);
  // doppelte Einträge zusammengefasst
  assert.deepEqual(zwei.aenderungen, ["Brüche: neue Tipps", "Physik: Rückmeldung zum Ohmschen Gesetz", "Informatik: Level 4"]);
  assert.equal(vergleiche({ rev: "bbbbbbb+", commitAt: null }, r).neuer, 1);
});

test("Vergleich: andere Version (Kanal neu, selbst gebaut) nach Commit-Zeit", () => {
  const r = leseReleases(GITHUB);
  assert.equal(vergleiche({ rev: "eeeeeee", commitAt: "2026-12-13T08:00:00+01:00" }, r).stand, "aktuell");
  const alt = vergleiche({ rev: "eeeeeee", commitAt: "2026-12-06T08:00:00+01:00" }, r);
  assert.equal(alt.stand, "neuer");
  assert.equal(alt.neuer, 1);
  assert.equal(vergleiche({ rev: "unbekannt", commitAt: null }, r).stand, "unbekannt");
  assert.equal(vergleiche({ rev: "ccccccc", commitAt: null }, []).stand, "unbekannt");
});

test("Eigene Version: build-info.json aus dem Image, sonst git", () => {
  const dir = mkdtempSync(join(tmpdir(), "version-"));
  try {
    const git = () => ({ rev: "1234567", commitAt: null, deployedAt: null });
    assert.deepEqual(eigeneVersion(dir, git), { rev: "1234567", commitAt: null, deployedAt: null, quelle: "andere" });
    writeFileSync(join(dir, "build-info.json"), JSON.stringify({ rev: "abcdef0", commitAt: "2026-12-05T01:00:00+01:00", deployedAt: "2026-12-05T02:00:00Z", quelle: "image" }));
    assert.deepEqual(eigeneVersion(dir, git), { rev: "abcdef0", commitAt: "2026-12-05T01:00:00+01:00", deployedAt: "2026-12-05T02:00:00Z", quelle: "image" });
    writeFileSync(join(dir, "build-info.json"), JSON.stringify({ rev: "abcdef0" }));
    assert.equal(eigeneVersion(dir, git).quelle, "andere");
    writeFileSync(join(dir, "build-info.json"), "kaputt");
    assert.equal(eigeneVersion(dir, git).rev, "1234567");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("Aktualisierer: Stand aus data/aktualisierer/status.json, ohne Datei null", () => {
  const dir = mkdtempSync(join(tmpdir(), "version-"));
  try {
    const db = join(dir, "mericimathe.sqlite");
    assert.equal(aktualisiererStand(db), null);
    mkdirSync(join(dir, "aktualisierer"));
    writeFileSync(join(dir, "aktualisierer", "status.json"), '{"zeit":"2026-12-06T03:00:12+01:00","ergebnis":"zurueckgesetzt","meldung":"Die neue Version C startete nicht.","vorher":"B","nachher":"C","modus":"woechentlich","zeitpunkt":"03:00","tag":7,"naechster":"Sonntag 03:00"}\n');
    assert.deepEqual(aktualisiererStand(db), { zeit: "2026-12-06T03:00:12+01:00", ergebnis: "zurueckgesetzt", meldung: "Die neue Version C startete nicht.", vorher: "B", nachher: "C", naechster: "Sonntag 03:00" });
    writeFileSync(join(dir, "aktualisierer", "status.json"), '{"ergebnis":"seltsam"}');
    assert.equal(aktualisiererStand(db)?.ergebnis, "fehler");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("Quelle: besitzer/name oder Adresse auf github.com", () => {
  assert.equal(repoAus("beispiel/merici"), "beispiel/merici");
  assert.equal(repoAus("https://github.com/beispiel/merici.git"), "beispiel/merici");
  assert.match(repoAus(STANDARD_QUELLE), /^[\w.-]+\/merici$/);
});

test("GitHub: Anfrage, Fehler, ungültiges Repository", async () => {
  let url = "";
  const ok = (async (u: string) => { url = u; return new Response(JSON.stringify(GITHUB), { status: 200 }); }) as unknown as typeof fetch;
  assert.equal((await holeReleases({ repo: "beispiel/merici", fetch: ok })).length, 3);
  assert.equal(url, "https://api.github.com/repos/beispiel/merici/releases?per_page=30");
  const limit = (async () => new Response("{}", { status: 403 })) as unknown as typeof fetch;
  await assert.rejects(holeReleases({ repo: "beispiel/merici", fetch: limit }), /403/);
  await assert.rejects(holeReleases({ repo: "../../etc", fetch: ok }), /kein Repository/);
});

test("Zwischenspeicher: 12 Stunden, Fehler 1 Stunde mit altem Ergebnis, Jetzt prüfen höchstens einmal pro Minute", async () => {
  let jetzt = Date.parse("2026-12-05T10:00:00Z");
  let anfragen = 0;
  let kaputt = false;
  const f = (async () => { anfragen++; return kaputt ? new Response("", { status: 500 }) : new Response(JSON.stringify(GITHUB)); }) as unknown as typeof fetch;
  const hole = releaseCache({ repo: "beispiel/merici", fetch: f }, () => jetzt);
  assert.equal((await hole()).releases?.length, 3);
  await hole();
  assert.equal(anfragen, 1);
  await hole(true); // innerhalb einer Minute: nicht nochmal
  assert.equal(anfragen, 1);
  jetzt += 120_000;
  await hole(true);
  assert.equal(anfragen, 2);
  jetzt += 13 * 3_600_000;
  kaputt = true;
  const fehler = await hole();
  assert.equal(anfragen, 3);
  assert.match(fehler.fehler ?? "", /500/);
  assert.equal(fehler.releases?.length, 3, "altes Ergebnis bleibt sichtbar");
  jetzt += 30 * 60_000;
  await hole();
  assert.equal(anfragen, 3, "Fehler wird eine Stunde gemerkt");
  kaputt = false;
  jetzt += 31 * 60_000;
  assert.equal((await hole()).fehler, null);
  assert.equal(anfragen, 4);
});
