// Interner Weg der Kennzahlen (Paket 10c, kennzahlen/intern.ts und drossel.ts): Geheimnis, Beleg, Kürzel, Drosselung. Rein, ohne @app.
// npx tsx --test packages/kern/server/tests/kennzahlen-intern.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { Drossel, DROSSEL_GRENZEN, istDrosselArt } from "../kennzahlen/drossel.ts";
import {
  BELEG_FRIST_MS, bildeBeleg, gleichZeitkonstant, internesGeheimnis, istInternerAufruf, kuerzelDesKindes, protokollKuerzel, pruefeBeleg, type BelegInhalt,
} from "../kennzahlen/intern.ts";

const GEHEIM = "geheimnis-fuer-den-test-0123456789abcdef";
const ENV = { KONTO_INTERN: GEHEIM };
const T0 = Date.parse("2026-12-14T10:00:00.000Z");
const inhalt = (extra: Partial<BelegInhalt> = {}): BelegInhalt => ({ art: "liste", koordinator: "mathe", gruppen: ["uuid:k7b"], personen: ["p1", "p2", "k123"], ...extra });

test("Geheimnis: ohne Wert oder zu kurz nie gesetzt (Standard geschlossen), der Header gilt nur mit genau diesem Wert", () => {
  assert.equal(internesGeheimnis({}), null);
  assert.equal(internesGeheimnis({ KONTO_INTERN: "" }), null);
  assert.equal(internesGeheimnis({ KONTO_INTERN: "kurz" }), null, "ein kurzes Geheimnis gilt als nicht gesetzt");
  assert.equal(internesGeheimnis(ENV), GEHEIM);
  assert.equal(istInternerAufruf(GEHEIM, ENV), true);
  assert.equal(istInternerAufruf(`${GEHEIM}x`, ENV), false);
  assert.equal(istInternerAufruf(GEHEIM.slice(0, -1), ENV), false);
  assert.equal(istInternerAufruf("", ENV), false);
  assert.equal(istInternerAufruf(undefined, ENV), false);
  assert.equal(istInternerAufruf(null, ENV), false);
  // ohne gesetztes Geheimnis öffnet nichts, auch nicht der leere oder ein erratener Wert
  assert.equal(istInternerAufruf(GEHEIM, {}), false);
  assert.equal(istInternerAufruf("", {}), false);
  assert.equal(gleichZeitkonstant("a", "a"), true);
  assert.equal(gleichZeitkonstant("a", "b"), false);
});

test("Beleg: gilt für genau diese Angaben, 60 Sekunden, nur mit dem Geheimnis", () => {
  const beleg = bildeBeleg(inhalt(), ENV, T0)!;
  assert.match(beleg, /^\d+\.[0-9a-f]{64}$/);
  assert.equal(pruefeBeleg(beleg, inhalt(), ENV, T0 + 1000), "ok");
  // Reihenfolge und Doppelte der Listen sind egal
  assert.equal(pruefeBeleg(beleg, inhalt({ personen: ["k123", "p2", "p1", "p1"], gruppen: ["uuid:k7b", "uuid:k7b"] }), ENV, T0 + 1000), "ok");
  // jede Abweichung macht ihn ungültig: andere Person, andere Gruppe, anderer Koordinator, andere Art, anderes Anker-Fach
  assert.equal(pruefeBeleg(beleg, inhalt({ personen: ["p1", "p2"] }), ENV, T0), "ungueltig");
  assert.equal(pruefeBeleg(beleg, inhalt({ personen: ["p1", "p2", "k123", "p3"] }), ENV, T0), "ungueltig");
  assert.equal(pruefeBeleg(beleg, inhalt({ gruppen: ["uuid:k7c"] }), ENV, T0), "ungueltig");
  assert.equal(pruefeBeleg(beleg, inhalt({ koordinator: "physik" }), ENV, T0), "ungueltig");
  assert.equal(pruefeBeleg(beleg, inhalt({ art: "anker" }), ENV, T0), "ungueltig");
  assert.equal(pruefeBeleg(beleg, inhalt({ anker: "mathe" }), ENV, T0), "ungueltig");
  // Frist: bis zur Ablaufzeit gültig, danach abgelaufen
  assert.equal(pruefeBeleg(beleg, inhalt(), ENV, T0 + BELEG_FRIST_MS), "ok");
  assert.equal(pruefeBeleg(beleg, inhalt(), ENV, T0 + BELEG_FRIST_MS + 1), "abgelaufen");
  // anderes Geheimnis, kein Geheimnis, kaputte Werte
  assert.equal(pruefeBeleg(beleg, inhalt(), { KONTO_INTERN: `${GEHEIM}-anders` }, T0), "ungueltig");
  assert.equal(pruefeBeleg(beleg, inhalt(), {}, T0), "ungueltig");
  for (const kaputt of [undefined, null, 42, "", "x", "123.abc", `${T0}.${"0".repeat(64)}`, `${beleg} `, "9".repeat(300)]) assert.equal(pruefeBeleg(kaputt, inhalt(), ENV, T0), "ungueltig", String(kaputt).slice(0, 20));
  assert.equal(bildeBeleg(inhalt(), {}, T0), null, "ohne Geheimnis kein Beleg");
});

test("Beleg: Ablaufzeit lässt sich nicht verlängern (sie steckt im Siegel), und eine Zeit weit in der Zukunft ist nicht von einem Koordinator", () => {
  const beleg = bildeBeleg(inhalt(), ENV, T0)!;
  const [ablauf, siegel] = beleg.split(".");
  const verlaengert = `${Number(ablauf) + 3_600_000}.${siegel}`;
  assert.equal(pruefeBeleg(verlaengert, inhalt(), ENV, T0 + BELEG_FRIST_MS + 10), "ungueltig");
  // ein gültig gesiegelter Beleg mit viel zu später Ablaufzeit (anderer Aussteller mit dem Geheimnis, z. B. ein Test) wird nicht angenommen
  const zuSpaet = bildeBeleg(inhalt(), ENV, T0 + 3_600_000)!;
  assert.equal(pruefeBeleg(zuSpaet, inhalt(), ENV, T0), "ungueltig");
});

test("Beleg der Kind-Ansicht (Anker: Fach X) bindet die Person, die Klassen und das Fach, das „ja“ gesagt hat", () => {
  const anker = inhalt({ art: "anker", personen: ["p9"], gruppen: ["uuid:k7b", "uuid:k7c"], anker: "informatik" });
  const beleg = bildeBeleg(anker, ENV, T0)!;
  assert.equal(pruefeBeleg(beleg, anker, ENV, T0), "ok");
  assert.equal(pruefeBeleg(beleg, { ...anker, personen: ["p8"] }, ENV, T0), "ungueltig", "eine andere Person");
  assert.equal(pruefeBeleg(beleg, { ...anker, anker: "musik" }, ENV, T0), "ungueltig", "ein anderes Anker-Fach");
  assert.equal(pruefeBeleg(beleg, { ...anker, gruppen: ["uuid:k7b"] }, ENV, T0), "ungueltig", "andere Klassen");
});

test("Kürzel: stabil, nicht die users.id, je Fach verschieden, ohne Geheimnis nicht berechenbar", () => {
  const a = kuerzelDesKindes("mathe", "user-1", ENV)!;
  assert.match(a, /^k[0-9a-f]{15}$/);
  assert.equal(a, kuerzelDesKindes("mathe", "user-1", ENV));
  assert.notEqual(a, kuerzelDesKindes("physik", "user-1", ENV));
  assert.notEqual(a, kuerzelDesKindes("mathe", "user-2", ENV));
  assert.notEqual(a, kuerzelDesKindes("mathe", "user-1", { KONTO_INTERN: `${GEHEIM}-anders` }));
  assert.ok(!a.includes("user-1"));
  assert.equal(kuerzelDesKindes("mathe", "user-1", {}), null);
  assert.match(protokollKuerzel("uuid:k7b"), /^[0-9a-f]{8}$/);
  assert.ok(!protokollKuerzel("uuid:k7b").includes("k7b"));
});

test("Drosselung: Ansichten 20 je Minute, Live 6 je Minute, Export 30 je Stunde, je Person und Art getrennt, Nachfragen zählen nicht", () => {
  assert.deepEqual({ ...DROSSEL_GRENZEN.ansicht }, { n: 20, fensterMs: 60_000 });
  assert.deepEqual({ ...DROSSEL_GRENZEN.live }, { n: 6, fensterMs: 60_000 });
  assert.deepEqual({ ...DROSSEL_GRENZEN.export }, { n: 30, fensterMs: 3_600_000 });
  let jetzt = T0;
  const d = new Drossel(() => jetzt);
  for (let i = 0; i < 20; i++) assert.deepEqual(d.pruefe("lena", "ansicht"), { erlaubt: true, rest: 19 - i });
  const gedrosselt = d.pruefe("lena", "ansicht");
  assert.equal(gedrosselt.erlaubt, false);
  assert.equal(!gedrosselt.erlaubt && gedrosselt.warteSek, 60, "die älteste Zählung fällt in 60 Sekunden aus dem Fenster");
  // andere Person und andere Art sind eigene Zähler
  assert.equal(d.pruefe("lars", "ansicht").erlaubt, true);
  assert.equal(d.pruefe("lena", "live").erlaubt, true);
  assert.equal(d.pruefe("lena", "export").erlaubt, true);
  // Nachfragen zu „wird-gerechnet“ zählen nie (und werden auch bei erschöpftem Zähler beantwortet)
  for (let i = 0; i < 50; i++) assert.equal(d.pruefe("lena", "ansicht", true).erlaubt, true);
  // nach dem Fenster geht es weiter
  jetzt += 60_001;
  assert.equal(d.pruefe("lena", "ansicht").erlaubt, true);
  // Live: sechs, dann Sperre
  jetzt += 120_000;
  for (let i = 0; i < 6; i++) assert.equal(d.pruefe("lena", "live").erlaubt, true);
  const live = d.pruefe("lena", "live");
  assert.equal(live.erlaubt, false);
  // Export: 30 je Stunde
  const e = new Drossel(() => jetzt);
  for (let i = 0; i < 30; i++) assert.equal(e.pruefe("lena", "export").erlaubt, true);
  const export31 = e.pruefe("lena", "export");
  assert.equal(export31.erlaubt, false);
  assert.equal(!export31.erlaubt && export31.warteSek, 3600);
  jetzt += 3_600_001;
  assert.equal(e.pruefe("lena", "export").erlaubt, true);
  assert.equal(istDrosselArt("ansicht") && istDrosselArt("live") && istDrosselArt("export"), true);
  assert.equal(istDrosselArt("schule"), false);
  assert.equal(istDrosselArt(undefined), false);
});

test("Drosselung: abgelaufene Einträge werden aufgeräumt, der Speicher wächst nicht mit den Personen", () => {
  let jetzt = T0;
  const d = new Drossel(() => jetzt);
  for (let i = 0; i < 100; i++) d.pruefe(`person-${i}`, "ansicht");
  assert.equal(d.groesse, 100);
  jetzt += 3_600_000;
  d.pruefe("neue-person", "ansicht");
  assert.equal(d.groesse, 1, "die alten Einträge sind weg");
});

test("kennzahlen/ greift nie auf die Konto-Tabellen zu und enthält nirgends ein Geheimnis im Klartext", () => {
  const ordner = path.join(import.meta.dirname, "../kennzahlen");
  for (const datei of fs.readdirSync(ordner).filter((n) => n.endsWith(".ts"))) {
    const text = fs.readFileSync(path.join(ordner, datei), "utf8");
    assert.ok(!/konto__/.test(text), `${datei}: keine Konto-Tabelle`);
    assert.ok(!/\broh\s*\(\s*\)/.test(text), `${datei}: kein roh()`);
  }
});

test("Drosselung: `erstatte` nimmt die letzte Zählung einer Art zurück (Export ohne Datei), andere Arten und Personen bleiben", () => {
  const d = new Drossel(() => T0);
  for (let i = 0; i < 30; i++) assert.equal(d.pruefe("lena", "export").erlaubt, true);
  assert.equal(d.pruefe("lena", "export").erlaubt, false);
  d.erstatte("lena", "export");
  assert.equal(d.pruefe("lena", "export").erlaubt, true, "ein Platz ist wieder frei");
  assert.equal(d.pruefe("lena", "export").erlaubt, false);
  d.erstatte("gibt-es-nicht", "export"); // ohne Zählung wirkungslos
  d.pruefe("lena", "ansicht");
  d.erstatte("lena", "export");
  assert.equal(d.pruefe("lena", "ansicht").erlaubt, true);
});
