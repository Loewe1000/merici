// Eine gemeinsame Redirect-URI (Paket 1C), reine Regeln ohne Server: Schalter, state mit Fach-Präfix, Auswahl des Ziels im Verteiler,
// Wurzel-Adresse des Fachs, Umgebung der Worker, Spike-Seite. Die Wege über den echten Verteiler mit Workern stehen in konto-verteiler.test.ts.
//   npx tsx --test packages/kern/server/tests/oidc-callback.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  callbackAnbieterPfad, fachName, gemeinsamerCallback, gemeinsamerCallbackAn, stateGehoertZu, stateMitPraefix, waehleCallbackZiel, zerlegeState,
} from "../oidc-callback.mjs";
import { baueAuthorizeUrl, ruecksprungUrl } from "../../../../apps/merici-alle/spike-0b.mjs";

const ALLE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../apps/merici-alle");
const { fachUmgebung, kontoSchalterFehler } = (await import(path.join(ALLE_DIR, "faecher.mjs"))) as {
  fachUmgebung: (fach: string, env: Record<string, string>, o: Record<string, unknown>) => Record<string, string>;
  kontoSchalterFehler: (env: Record<string, string>) => string[];
};

const FAECHER = ["mathe", "physik", "informatik", "musik"];

test("Schalter: Standard aus, nur klare Werte schalten ein, ein Tippfehler gilt als aus", () => {
  assert.equal(gemeinsamerCallbackAn({}), false);
  for (const wert of ["an", "AN", " ein ", "ja", "true", "1", "on"]) assert.equal(gemeinsamerCallbackAn({ OIDC_GEMEINSAMER_CALLBACK: wert }), true, wert);
  for (const wert of ["", "aus", "nein", "0", "false", "anschalten", "a"]) assert.equal(gemeinsamerCallbackAn({ OIDC_GEMEINSAMER_CALLBACK: wert }), false, wert);
});

test("state mit Fach-Präfix: zerlegen, prüfen, nur erlaubte Zeichen", () => {
  assert.equal(stateMitPraefix("mathe", "abc_DEF-123"), "mathe.abc_DEF-123");
  assert.deepEqual(zerlegeState("mathe.abc_DEF-123"), { praefix: "mathe", rest: "abc_DEF-123" });
  assert.deepEqual(zerlegeState("informatik.a.b"), { praefix: "informatik", rest: "a.b" }, "weitere Punkte im Rest sind erlaubt, das Präfix endet am ersten");
  for (const schlecht of [undefined, null, 5, "", "abc", "mathe.", ".abc", "Mathe.abc", "mathe.a b", "mathe.a/b", "mathe.a\nb", `mathe.${"x".repeat(201)}`, `${"m".repeat(33)}.abc`, "mathe..abc", "ma the.abc"]) {
    assert.equal(zerlegeState(schlecht), null, String(schlecht));
  }
  assert.equal(stateGehoertZu("mathe.abc", "mathe"), true);
  assert.equal(stateGehoertZu("mathe.abc", "physik"), false, "der state eines Fachs gilt in keinem anderen");
  assert.equal(stateGehoertZu("abc", "mathe"), false, "ohne Präfix nie");
  assert.equal(stateGehoertZu(undefined, "mathe"), false);
  assert.equal(fachName("Mathe"), "mathe");
  assert.equal(fachName("../x"), null);
  assert.equal(fachName(""), null);
  assert.equal(fachName(undefined), null);
});

test("Callback-Pfade am Wurzelpfad: nur /auth/iserv/callback und /auth/sso/<id>/callback, nie dekodiert", () => {
  assert.equal(callbackAnbieterPfad("/auth/iserv/callback"), "/auth/iserv");
  assert.equal(callbackAnbieterPfad("/auth/sso/abc-123_X.y/callback"), "/auth/sso/abc-123_X.y");
  for (const schlecht of ["/auth/iserv/callback/", "/auth/iserv/login", "/auth/iserv", "/auth/other/callback", "/mathe/auth/iserv/callback", "/auth/sso//callback", "/auth/sso/a/b/callback",
    "/auth/sso/%2e%2e/callback", "/auth/iserv/%63allback", "/auth/iserv/callback%2f", "//auth/iserv/callback", "/Auth/iserv/callback", "/auth/sso/../iserv/callback", "/auth/sso/a b/callback", undefined]) {
    assert.equal(callbackAnbieterPfad(schlecht), null, String(schlecht));
  }
});

test("Ziel im Verteiler: Fach aus fester Liste, sonst 400, Spike nur im Testsystem, nie eine Weiterleitung", () => {
  const ziel = (pfad: string, suche: string, spike = false) => waehleCallbackZiel({ pfad, suche, faecher: FAECHER, spike });
  assert.equal(ziel("/mathe/auth/iserv/callback", "?state=mathe.x"), null, "kein Wurzel-Callback: der Verteiler behandelt die Anfrage wie sonst");
  assert.equal(ziel("/auth/iserv/login", "?state=mathe.x"), null);
  assert.deepEqual(ziel("/auth/iserv/callback", "?code=c&state=mathe.xyz"), { art: "fach", fach: "mathe", pfad: "/auth/iserv/callback" });
  assert.deepEqual(ziel("/auth/iserv/callback", "state=musik.xyz&code=c"), { art: "fach", fach: "musik", pfad: "/auth/iserv/callback" }, "mit und ohne Fragezeichen");
  assert.deepEqual(ziel("/auth/sso/abc/callback", "?state=physik.xyz"), { art: "fach", fach: "physik", pfad: "/auth/sso/abc/callback" });
  const ungueltig = { art: "ungueltig" };
  assert.deepEqual(ziel("/auth/iserv/callback", ""), ungueltig, "ohne state");
  assert.deepEqual(ziel("/auth/iserv/callback", "?code=c"), ungueltig);
  assert.deepEqual(ziel("/auth/iserv/callback", "?state="), ungueltig);
  assert.deepEqual(ziel("/auth/iserv/callback", "?state=xyz"), ungueltig, "ohne Präfix");
  assert.deepEqual(ziel("/auth/iserv/callback", "?state=quiz.xyz"), ungueltig, "unbekanntes Fach");
  assert.deepEqual(ziel("/auth/iserv/callback", "?state=auth.xyz"), ungueltig, "Pfadwort ist kein Fach");
  assert.deepEqual(ziel("/auth/iserv/callback", "?state=mathe.x&state=physik.y"), ungueltig, "doppelter state");
  assert.deepEqual(ziel("/auth/iserv/callback", "?state=mathe.x&state=mathe.x"), ungueltig, "auch gleicher doppelter state");
  assert.deepEqual(ziel("/auth/iserv/callback", "?state=..%2Fphysik.x"), ungueltig);
  assert.deepEqual(ziel("/auth/iserv/callback", "?state=%2F%2Fevil.example%2Fx"), ungueltig);
  assert.deepEqual(waehleCallbackZiel({ pfad: "/auth/iserv/callback", suche: "?state=musik.x", faecher: ["mathe"] }), ungueltig, "ein nicht laufendes Fach");
  // Spike
  assert.deepEqual(ziel("/auth/iserv/callback", "?state=spike.abc"), ungueltig, "ohne Testsystem");
  assert.deepEqual(ziel("/auth/iserv/callback", "?state=spike.abc", true), { art: "spike" });
  assert.deepEqual(ziel("/auth/sso/abc/callback", "?state=spike.abc", true), ungueltig, "die Spike-Seite kennt nur den IServ-Rücksprung");
  assert.deepEqual(waehleCallbackZiel({ pfad: "/auth/iserv/callback", suche: "?state=spike.abc", faecher: ["spike"], spike: false }), ungueltig, "auch ein Fach namens spike öffnet die Spike-Seite nie");
});

test("Wurzel-Adresse des Fachs: nur mit Schalter, Fach aus MERICI_FACH und PUBLIC_URL auf /<fach>", () => {
  const an = { OIDC_GEMEINSAMER_CALLBACK: "an", MERICI_FACH: "mathe" };
  assert.deepEqual(gemeinsamerCallback("https://merici.schule.example/mathe", an), { fach: "mathe", wurzel: "https://merici.schule.example" });
  assert.deepEqual(gemeinsamerCallback("https://merici.schule.example/mathe/", an), { fach: "mathe", wurzel: "https://merici.schule.example" }, "Schrägstrich am Ende");
  assert.deepEqual(gemeinsamerCallback("http://localhost:8787/mathe", an), { fach: "mathe", wurzel: "http://localhost:8787" });
  assert.deepEqual(gemeinsamerCallback("https://h.example/merici/mathe", an), { fach: "mathe", wurzel: "https://h.example/merici" });
  assert.equal(gemeinsamerCallback("https://merici.schule.example/mathe", { MERICI_FACH: "mathe" }), null, "ohne Schalter");
  assert.equal(gemeinsamerCallback("https://merici.schule.example/mathe", { ...an, OIDC_GEMEINSAMER_CALLBACK: "aus" }), null);
  assert.equal(gemeinsamerCallback("https://merici.schule.example/mathe", { OIDC_GEMEINSAMER_CALLBACK: "an" }), null, "Einzel-Container ohne MERICI_FACH");
  assert.equal(gemeinsamerCallback("https://merici.schule.example", an), null, "Einzel-Container: PUBLIC_URL ohne Fach, es gibt keinen Verteiler");
  assert.equal(gemeinsamerCallback("https://merici.schule.example/physik", an), null, "Fach und Pfad passen nicht zusammen");
  assert.equal(gemeinsamerCallback("https://merici.schule.example/mathe", { ...an, MERICI_FACH: "../x" }), null);
  assert.equal(gemeinsamerCallback("/mathe", an), null, "eine Wurzel ohne Host gibt es nicht");
});

test("Umgebung der Worker: der Schalter gilt für alle gleich, ein Fach-Präfix bricht den Start ab", () => {
  const o = { publicUrl: "https://m.example", hops: 1, datenOrdner: "/data", faecher: FAECHER };
  for (const f of FAECHER) {
    assert.equal(fachUmgebung(f, { OIDC_GEMEINSAMER_CALLBACK: "an" }, o).OIDC_GEMEINSAMER_CALLBACK, "an", `${f} bekommt den globalen Wert`);
    assert.equal(fachUmgebung(f, {}, o).OIDC_GEMEINSAMER_CALLBACK, undefined, `${f}: ohne Eintrag bleibt er ungesetzt (Standard aus)`);
    assert.equal(fachUmgebung(f, { OIDC_GEMEINSAMER_CALLBACK: "an" }, o).PUBLIC_URL, `https://m.example/${f}`, "die PUBLIC_URL des Fachs endet auf das Fach");
    assert.equal(fachUmgebung(f, { OIDC_GEMEINSAMER_CALLBACK: "an" }, o).MERICI_FACH, f);
  }
  // ein Fach-Präfix gewinnt nie (der Verteiler lehnt es ohnehin ab)
  assert.equal(fachUmgebung("mathe", { OIDC_GEMEINSAMER_CALLBACK: "an", MATHE__OIDC_GEMEINSAMER_CALLBACK: "aus" }, o).OIDC_GEMEINSAMER_CALLBACK, "an");
  assert.equal(fachUmgebung("mathe", { MATHE__OIDC_GEMEINSAMER_CALLBACK: "an" }, o).OIDC_GEMEINSAMER_CALLBACK, undefined);
  assert.deepEqual(kontoSchalterFehler({ OIDC_GEMEINSAMER_CALLBACK: "an" }), []);
  assert.deepEqual(kontoSchalterFehler({ MATHE__OIDC_GEMEINSAMER_CALLBACK: "an", MUSIK__OIDC_GEMEINSAMER_CALLBACK: "aus" }), ["MATHE__OIDC_GEMEINSAMER_CALLBACK", "MUSIK__OIDC_GEMEINSAMER_CALLBACK"]);
});

test("Spike-Seite: dieselbe Redirect-URI mit Präfix spike, ohne Schalter fest unter /spike-0b/rueck", () => {
  assert.equal(ruecksprungUrl("https://m.example"), "https://m.example/spike-0b/rueck");
  assert.equal(ruecksprungUrl("https://m.example/", true), "https://m.example/auth/iserv/callback");
  const parameter = (gemeinsam: boolean) => new URL(baueAuthorizeUrl({ authorizeUrl: "https://idp.example/auth", clientId: "c", publicUrl: "https://m.example", prompt: "none", state: "spike.abc", nonce: "n", gemeinsam })).searchParams;
  assert.equal(parameter(true).get("redirect_uri"), "https://m.example/auth/iserv/callback");
  assert.equal(parameter(false).get("redirect_uri"), "https://m.example/spike-0b/rueck", "ohne den Schalter wie bisher");
  assert.equal(parameter(true).get("state"), "spike.abc");
});
