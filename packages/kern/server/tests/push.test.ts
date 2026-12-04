// Web-Push (kern/server/push/webpush.ts): Verschlüsselung nach RFC 8291 im Rundlauf (Gerät entschlüsselt), VAPID-Ausweis prüfbar,
// Antworten des Push-Dienstes, nur bekannte Push-Dienste als Adresse.
//   npx tsx --test packages/kern/server/tests/push.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from "node:crypto";
import { encryptPayload, generateVapidKeys, plausibleEndpoint, sendPush, vapidAuthorization, vapidFromEnv } from "../push/webpush.ts";

/** Gegenstück im Browser: aes128gcm-Nachricht mit dem privaten Geräteschlüssel öffnen */
function decrypt(body: Buffer, ua: ReturnType<typeof createECDH>, auth: Buffer): string {
  const salt = body.subarray(0, 16);
  const rs = body.readUInt32BE(16);
  const idlen = body.readUInt8(20);
  const asPublic = body.subarray(21, 21 + idlen);
  const data = body.subarray(21 + idlen);
  assert.equal(rs, 4096);
  const shared = ua.computeSecret(asPublic);
  const keyInfo = Buffer.concat([Buffer.from("WebPush: info\0"), ua.getPublicKey(), asPublic]);
  const ikm = Buffer.from(hkdfSync("sha256", shared, auth, keyInfo, 32));
  const cek = Buffer.from(hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
  const nonce = Buffer.from(hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12));
  const decipher = createDecipheriv("aes-128-gcm", cek, nonce);
  decipher.setAuthTag(data.subarray(data.length - 16));
  const plain = Buffer.concat([decipher.update(data.subarray(0, data.length - 16)), decipher.final()]);
  assert.equal(plain[plain.length - 1], 2, "Trenner des letzten Datensatzes");
  return plain.subarray(0, plain.length - 1).toString("utf8");
}

const device = () => {
  const ua = createECDH("prime256v1");
  ua.generateKeys();
  const auth = randomBytes(16);
  return { ua, auth, sub: { endpoint: "https://fcm.googleapis.com/fcm/send/abc", p256dh: ua.getPublicKey().toString("base64url"), auth: auth.toString("base64url") } };
};

test("Verschlüsselung: das Gerät kann die Nachricht öffnen, jedes Mal anders verschlüsselt", () => {
  const d = device();
  const text = JSON.stringify({ title: "Zeit zum Üben", body: "Ein paar Aufgaben reichen schon. äöü ß" });
  const one = encryptPayload(text, d.sub);
  const two = encryptPayload(text, d.sub);
  assert.equal(decrypt(one, d.ua, d.auth), text);
  assert.equal(decrypt(two, d.ua, d.auth), text);
  assert.notDeepEqual(one, two);
});

test("RFC 8291, Anhang A: bekannte Testwerte ergeben genau die erwartete Nachricht", () => {
  const b = (s: string) => Buffer.from(s, "base64url");
  const as = createECDH("prime256v1");
  as.setPrivateKey(b("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw"));
  const out = encryptPayload("When I grow up, I want to be a watermelon", { p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg" }, { salt: b("DGv6ra1nlYgDCS1FRnbzlw"), ecdh: as });
  assert.equal(out.toString("base64url"), "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");
});

test("VAPID: Ausweis ist mit dem öffentlichen Schlüssel prüfbar und nennt den Push-Dienst", () => {
  const keys = { ...generateVapidKeys(), subject: "mailto:admin@schule.example" };
  const header = vapidAuthorization("https://web.push.apple.com/abc", keys, Date.parse("2026-12-04T10:00:00Z"));
  const match = /^vapid t=([^,]+), k=(.+)$/.exec(header)!;
  assert.equal(match[2], keys.publicKey);
  const [h, c, s] = match[1].split(".");
  const claims = JSON.parse(Buffer.from(c, "base64url").toString());
  assert.equal(claims.aud, "https://web.push.apple.com");
  assert.equal(claims.sub, "mailto:admin@schule.example");
  const pub = Buffer.from(keys.publicKey, "base64url");
  const key = createPublicKey({ key: { kty: "EC", crv: "P-256", x: pub.subarray(1, 33).toString("base64url"), y: pub.subarray(33).toString("base64url") }, format: "jwk" });
  assert.ok(verify("sha256", Buffer.from(`${h}.${c}`), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(s, "base64url")));
});

test("Schlüssel aus der Umgebung: fehlend oder falsch lang = keine Mitteilungen", () => {
  const keys = generateVapidKeys();
  assert.equal(vapidFromEnv({}), null);
  assert.equal(vapidFromEnv({ VAPID_PUBLIC_KEY: "abc", VAPID_PRIVATE_KEY: keys.privateKey }), null);
  assert.equal(vapidFromEnv({ VAPID_PUBLIC_KEY: keys.publicKey, VAPID_PRIVATE_KEY: keys.privateKey }, "https://app.example")?.subject, "https://app.example");
});

test("Versand: Antworten des Push-Dienstes (201 ok, 410 Gerät weg, 429 später, 400 Fehler)", async () => {
  const keys = { ...generateVapidKeys(), subject: "mailto:a@b.de" };
  const d = device();
  let seen: { url: string; headers: Record<string, string>; body: Uint8Array } | null = null;
  const fake = (status: number) => (async (url: string, init: { headers: Record<string, string>; body: Uint8Array }) => { seen = { url, headers: init.headers, body: init.body }; return new Response("", { status }); }) as unknown as typeof fetch;
  assert.deepEqual(await sendPush(d.sub, { title: "T", body: "B", tag: "meldungen" }, keys, 60, fake(201)), { ok: true });
  assert.equal(seen!.headers.TTL, "60");
  assert.equal(seen!.headers.Topic, "meldungen");
  assert.equal(seen!.headers["Content-Encoding"], "aes128gcm");
  assert.deepEqual(JSON.parse(decrypt(Buffer.from(seen!.body), d.ua, d.auth)), { title: "T", body: "B", tag: "meldungen" });
  assert.equal((await sendPush(d.sub, { body: "B" }, keys, 60, fake(410)) as { gone?: boolean }).gone, true);
  assert.equal((await sendPush(d.sub, { body: "B" }, keys, 60, fake(429)) as { retry?: boolean }).retry, true);
  const bad = await sendPush(d.sub, { body: "B" }, keys, 60, fake(400));
  assert.equal(bad.ok, false);
  // Apple: kein Topic (sonst 400 BadWebPushTopic), Begründung aus {"reason":"…"}
  const apple = { ...d.sub, endpoint: "https://web.push.apple.com/QK" };
  assert.deepEqual(await sendPush(apple, { body: "B", tag: "probe" }, keys, 60, fake(201)), { ok: true });
  assert.equal(seen!.headers.Topic, undefined);
  const appleBad = (async () => new Response('{"reason":"BadDeviceToken"}', { status: 400 })) as unknown as typeof fetch;
  assert.equal((await sendPush(apple, { body: "B" }, keys, 60, appleBad) as { message: string }).message, "BadDeviceToken");
  assert.ok(!(bad as { retry?: boolean }).retry && !(bad as { gone?: boolean }).gone);
});

test("Nur Adressen bekannter Push-Dienste", () => {
  for (const ok of ["https://fcm.googleapis.com/fcm/send/x", "https://web.push.apple.com/QK", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://wns2-par02p.notify.windows.com/w/?token=x"]) assert.ok(plausibleEndpoint(ok), ok);
  for (const bad of ["http://fcm.googleapis.com/x", "https://localhost/x", "https://127.0.0.1/x", "https://evil.example/fcm.googleapis.com", "https://fcm.googleapis.com.evil.example/x", "https://fcm.googleapis.com:8443/x", 42]) assert.ok(!plausibleEndpoint(bad), String(bad));
});
