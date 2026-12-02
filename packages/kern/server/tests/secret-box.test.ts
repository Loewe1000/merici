// secret-box.ts: verschlüsseln und wieder öffnen; anderes Server-Geheimnis, anderer Zweck oder veränderte Daten → null.
//   npx tsx --test packages/kern/server/tests/secret-box.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { secretBox } from "../secret-box.ts";

test("hin und zurück, jedes Mal anders verschlüsselt, ohne Klartext", () => {
  const box = secretBox("server-geheimnis", "sso-client-secret");
  const a = box.seal("mein Client-Geheimnis äöü");
  const b = box.seal("mein Client-Geheimnis äöü");
  assert.notEqual(a, b, "zufälliger IV");
  assert.match(a, /^v1:/);
  assert.ok(!a.includes("Client-Geheimnis"));
  assert.equal(box.open(a), "mein Client-Geheimnis äöü");
  assert.equal(box.open(box.seal("")), "");
});

test("falscher Schlüssel, fremder Zweck, veränderte Daten: null", () => {
  const stored = secretBox("server-geheimnis", "sso-client-secret").seal("geheim");
  assert.equal(secretBox("anderes-geheimnis", "sso-client-secret").open(stored), null);
  assert.equal(secretBox("server-geheimnis", "ai-keys").open(stored), null);
  const [v, iv, tag, data] = stored.split(":");
  const flipped = Buffer.from(data!, "base64");
  flipped[0] = flipped[0]! ^ 1;
  assert.equal(secretBox("server-geheimnis", "sso-client-secret").open([v, iv, tag, flipped.toString("base64")].join(":")), null);
  assert.equal(secretBox("server-geheimnis", "sso-client-secret").open("kaputt"), null);
});
