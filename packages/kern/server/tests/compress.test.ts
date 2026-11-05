// gzip-Middleware (server/compress.ts): wann komprimiert wird und wann nicht – npx tsx --test server/tests/compress.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import { Hono } from "hono";
import { acceptsGzip, compressResponses } from "../compress.ts";

const big = JSON.stringify({ rows: Array.from({ length: 400 }, (_, i) => ({ id: i, name: `Kind ${i}`, text: "lorem ipsum" })) });
const huge = JSON.stringify({ rows: Array.from({ length: 6000 }, (_, i) => ({ id: i, name: `Kind ${i}`, text: "lorem ipsum" })) });

function app() {
  const a = new Hono();
  a.use("*", compressResponses());
  a.get("/big", (c) => c.body(big, 200, { "Content-Type": "application/json" }));
  a.get("/huge", (c) => c.body(huge, 200, { "Content-Type": "application/json" }));
  a.get("/small", (c) => c.json({ ok: true }));
  a.get("/pdf", (c) => c.body(big, 200, { "Content-Type": "application/pdf" }));
  a.get("/packed", (c) => c.body(Buffer.from("x".repeat(3000)), 200, { "Content-Type": "text/javascript", "Content-Encoding": "br" }));
  a.get("/notransform", (c) => c.body(big, 200, { "Content-Type": "application/json", "Cache-Control": "no-transform" }));
  a.get("/etag", (c) => c.body(big, 200, { "Content-Type": "application/json", ETag: '"abc"' }));
  a.get("/redirect", (c) => c.body(null, 304));
  return a;
}
const get = (path: string, encoding?: string, method = "GET") => app().request(path, { method, headers: encoding ? { "Accept-Encoding": encoding } : {} });

test("acceptsGzip: q-Werte, Sternchen, fehlender Kopf", () => {
  assert.equal(acceptsGzip(undefined), false);
  assert.equal(acceptsGzip("gzip, deflate, br"), true);
  assert.equal(acceptsGzip("br;q=1.0, gzip;q=0.8"), true);
  assert.equal(acceptsGzip("gzip;q=0"), false);
  assert.equal(acceptsGzip("identity"), false);
  assert.equal(acceptsGzip("*"), true);
  assert.equal(acceptsGzip("*;q=0"), false);
});

test("große JSON-Antwort wird gepackt und ist danach dieselbe; kleine und große (Thread-Pool) gleichermaßen", async () => {
  for (const [path, text] of [["/big", big], ["/huge", huge]] as const) {
    const res = await get(path, "gzip, deflate");
    assert.equal(res.headers.get("Content-Encoding"), "gzip", path);
    assert.match(res.headers.get("Vary") ?? "", /Accept-Encoding/);
    assert.equal(res.headers.get("Content-Length"), null);
    const packed = Buffer.from(await res.arrayBuffer());
    assert.ok(packed.length < text.length / 4, `${path}: deutlich kleiner`);
    assert.equal(zlib.gunzipSync(packed).toString(), text, `${path}: unverändert nach dem Entpacken`);
  }
});

test("keine Kompression: ohne Accept-Encoding, unter 1 KB, PDF, schon codiert, no-transform, HEAD, 304", async () => {
  const plain = await get("/big");
  assert.equal(plain.headers.get("Content-Encoding"), null);
  assert.match(plain.headers.get("Vary") ?? "", /Accept-Encoding/, "Vary auch ohne Kompression (Caches)");
  assert.equal(await plain.text(), big);
  assert.equal((await get("/small", "gzip")).headers.get("Content-Encoding"), null);
  assert.equal(await (await get("/small", "gzip")).text(), '{"ok":true}');
  assert.equal((await get("/pdf", "gzip")).headers.get("Content-Encoding"), null);
  assert.equal((await get("/packed", "gzip")).headers.get("Content-Encoding"), "br", "vorkomprimierte Datei bleibt, wie sie ist");
  assert.equal((await get("/notransform", "gzip")).headers.get("Content-Encoding"), null);
  assert.equal((await get("/big", "gzip", "HEAD")).headers.get("Content-Encoding"), null);
  assert.equal((await get("/redirect", "gzip")).status, 304);
});

test("ETag wird schwach, sobald gepackt wird", async () => {
  const res = await get("/etag", "gzip");
  assert.equal(res.headers.get("ETag"), 'W/"abc"');
});
