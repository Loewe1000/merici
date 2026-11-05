// gzip für Textantworten (JSON, CSV, HTML, SVG …) ab 1 KB. Ersatz für hono/compress: dessen Web-Streams brauchten in der
// Lastmessung (1000 Kinder) je Antwort mehrere Ereignisschleifen-Runden und den gemeinsamen Thread-Pool (+3 bis 5 ms Latenz je
// Antwort); hier wird kleines JSON gleich synchron gepackt (Stufe 4, unter 0,3 ms), nur große Antworten (ab 64 KB) laufen im
// Thread-Pool. Schon komprimierte Antworten (Content-Encoding, z. B. vorkomprimierte Dateien aus dem Build) bleiben unberührt –
// so komprimiert auch der Proxy davor (Plesk/nginx) nicht doppelt.

import zlib from "node:zlib";
import { promisify } from "node:util";
import type { MiddlewareHandler } from "hono";

const gzipAsync = promisify(zlib.gzip);
const COMPRESSIBLE = /^\s*(?:text\/(?!event-stream)|application\/(?:json|javascript|xml)|[^;\s]+\+(?:json|xml)|image\/svg\+xml)/i;
const SYNC_LIMIT = 64 * 1024;

/** Nimmt der Browser gzip an? (Accept-Encoding mit q-Werten; q=0 heißt nein, „*“ zählt) */
export function acceptsGzip(header: string | undefined): boolean {
  if (!header) return false;
  let star = false;
  for (const part of header.split(",")) {
    const [name, ...params] = part.trim().toLowerCase().split(";");
    const q = Number(params.map((p) => p.trim()).find((p) => p.startsWith("q="))?.slice(2) ?? 1);
    if (name === "gzip") return q > 0;
    if (name === "*" && q > 0) star = true;
  }
  return star;
}

export function compressResponses(options: { threshold?: number } = {}): MiddlewareHandler {
  const threshold = options.threshold ?? 1024;
  return async (c, next) => {
    await next();
    const res = c.res;
    if (c.req.method === "HEAD" || res.status === 204 || res.status === 206 || res.status === 304 || !res.body) return;
    if (res.headers.has("Content-Encoding") || res.headers.has("Transfer-Encoding")) return;
    const type = res.headers.get("Content-Type");
    if (!type || !COMPRESSIBLE.test(type)) return;
    if (/no-transform/i.test(res.headers.get("Cache-Control") ?? "")) return;
    const declared = Number(res.headers.get("Content-Length"));
    if (declared > 0 && declared < threshold) return;
    const vary = res.headers.get("Vary");
    if (vary !== "*" && !/(?:^|,)\s*accept-encoding\s*(?:,|$)/i.test(vary ?? "")) res.headers.set("Vary", vary ? `${vary}, Accept-Encoding` : "Accept-Encoding");
    if (!acceptsGzip(c.req.header("Accept-Encoding"))) return;
    const body = Buffer.from(await res.arrayBuffer());
    if (body.length < threshold) { c.res = new Response(body, res); return; }
    const packed = body.length < SYNC_LIMIT ? zlib.gzipSync(body, { level: 4 }) : await gzipAsync(body, { level: 4 });
    // erst zuweisen, dann die Kopfzeilen ändern: Hono übernimmt bei der Zuweisung die Kopfzeilen der alten Antwort
    c.res = new Response(packed, res);
    c.res.headers.delete("Content-Length");
    c.res.headers.set("Content-Encoding", "gzip");
    const etag = c.res.headers.get("ETag");
    if (etag && !etag.startsWith("W/")) c.res.headers.set("ETag", `W/${etag}`);
  };
}
