// Schutz rund um die KI-Anbieter und hochgeladene Bilder der Werkstatt:
//  - Ziel-Prüfung (SSRF): Basis-URLs und vom Anbieter gelieferte Bild-URLs dürfen nicht auf private, Loopback- oder
//    Link-Local-Adressen zeigen (Hostnamen werden aufgelöst, IPv4 und IPv6 samt eingebetteter IPv4: ::ffff:, ::a.b.c.d, 6to4,
//    NAT64, Teredo); nur https; Ausnahme AI_ALLOW_PRIVATE_URLS=1 (lokale Modelle, Tests: dann auch http)
//  - DNS-Rebinding: die geprüfte Adresse wird für die Verbindung festgenagelt (pinnedFetch, eigener lookup)
//  - Antworten nur bis zu einer Obergrenze lesen (Stream wird abgebrochen)
//  - Metadaten (EXIF, XMP, Textchunks, Kommentare, unbekannte Chunks) aus JPEG, PNG und WebP entfernen; Bildmaße lesen und
//    auf MAX_IMAGE_SIDE × MAX_IMAGE_SIDE begrenzen (gegen riesige Bilder, die beim Dekodieren Speicher fressen)
//  - einfache Ratenbegrenzung je Person

import dns from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { Readable } from "node:stream";
import { aiAllowPrivateUrls } from "@app/server/config.ts";
import { HttpError } from "@schule/kern/server/errors.ts";

/** Die Anfrage wurde vom Client abgebrochen (Abbrechen-Knopf, Seite geschlossen): Arbeit einstellen, Sperren lösen */
export class RequestAborted extends Error {
  constructor() { super("Die Anfrage wurde abgebrochen."); this.name = "RequestAborted"; }
}

// ---------------------------------------------------------------------------
// Ziel-Prüfung

const blocked = new net.BlockList();
for (const [net_, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]] as const) blocked.addSubnet(net_, bits, "ipv4");
for (const [net_, bits] of [["::", 128], ["::1", 128], ["fc00::", 7], ["fe80::", 10], ["fec0::", 10], ["ff00::", 8]] as const) blocked.addSubnet(net_, bits, "ipv6");

/** IPv6-Adresse (gültig, ggf. mit Zonen-Kennung und IPv4-Endung) in acht 16-Bit-Gruppen */
function hextets(address: string): number[] | null {
  let text = address.toLowerCase().split("%")[0];
  const dotted = /^(.*:)(\d+\.\d+\.\d+\.\d+)$/.exec(text);
  if (dotted) {
    const parts = dotted[2].split(".").map(Number);
    if (parts.some((n) => n > 255)) return null;
    text = dotted[1] + ((parts[0] << 8) | parts[1]).toString(16) + ":" + ((parts[2] << 8) | parts[3]).toString(16);
  }
  const halves = text.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const fill = halves.length === 2 ? 8 - head.length - tail.length : 0;
  if (fill < 0 || (halves.length === 1 && head.length !== 8)) return null;
  const groups = [...head, ...Array<string>(fill).fill("0"), ...tail].map((g) => parseInt(g, 16));
  return groups.length === 8 && groups.every((g) => Number.isInteger(g) && g >= 0 && g <= 0xffff) ? groups : null;
}
const v4Of = (hi: number, lo: number) => `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`;

/**
 * Prüft eine IPv6-Adresse samt eingebetteter IPv4: ::ffff:a.b.c.d, ::ffff:0:a.b.c.d (SIIT), 64:ff9b::/96 (NAT64, dessen
 * IPv4 zählt), 6to4 (2002:AABB:CCDD::), IPv4-kompatibel ::a.b.c.d (ganz gesperrt), lokales NAT64 64:ff9b:1::/48 und Teredo
 * (2001::/32) – ganz gesperrt. Unlesbares gilt als gesperrt.
 */
function privateV6(address: string): boolean {
  const h = hextets(address);
  if (!h) return true;
  const zeros = (from: number, to: number) => h.slice(from, to).every((g) => g === 0);
  if (zeros(0, 5) && h[5] === 0xffff) return blocked.check(v4Of(h[6], h[7]), "ipv4"); // ::ffff:a.b.c.d
  if (zeros(0, 4) && h[4] === 0xffff && h[5] === 0) return blocked.check(v4Of(h[6], h[7]), "ipv4"); // ::ffff:0:a.b.c.d
  if (zeros(0, 6)) return true; // ::, ::1 und IPv4-kompatible ::a.b.c.d
  if (h[0] === 0x64 && h[1] === 0xff9b) {
    if (h[2] === 1) return true; // 64:ff9b:1::/48 (lokal nutzbares NAT64)
    if (zeros(2, 6)) return blocked.check(v4Of(h[6], h[7]), "ipv4"); // 64:ff9b::/96
  }
  if (h[0] === 0x2002) return blocked.check(v4Of(h[1], h[2]), "ipv4"); // 6to4: eingebettete IPv4
  if (h[0] === 0x2001 && h[1] === 0) return true; // Teredo
  return blocked.check(address.split("%")[0], "ipv6");
}

export function isPrivateAddress(address: string): boolean {
  const kind = net.isIP(address);
  if (kind === 0) return true; // unbekannt → vorsichtshalber ja
  if (kind === 6) return privateV6(address);
  return blocked.check(address, "ipv4");
}

/** Hostname ohne eckige Klammern (IPv6) und ohne Punkt am Ende („metadata.google.internal.“ ist derselbe Name wie ohne Punkt) */
const bareHost = (url: URL) => url.hostname.replace(/^\[|\]$/g, "").replace(/\.+$/, "").toLowerCase();
/** Namen, die nur im internen Netz gelten (localhost, *.local, *.internal, *.localhost) */
const isInternalName = (host: string) => host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || host === "internal" || host === "local";

export interface ResolvedAddress { address: string; family: 4 | 6 }
export interface TargetInfo { url: URL; isPrivate: boolean; /** die geprüfte Adresse, auf die die Verbindung festgenagelt wird (null = unbekannt) */ address: ResolvedAddress | null }

/**
 * Prüft eine Anbieter-Adresse. Wirft HttpError 400 bei privaten Zielen (außer AI_ALLOW_PRIVATE_URLS=1) und bei http
 * (außer mit AI_ALLOW_PRIVATE_URLS=1). Lässt sich der Hostname nicht auflösen, wird er abgelehnt (400). Die aufgelöste Adresse kommt mit zurück, damit der Abruf genau sie benutzt (kein DNS-Rebinding).
 */
export async function checkTarget(rawUrl: string, options: { privat?: boolean } = {}): Promise<TargetInfo> {
  // `privat`: nur für einen Anbieter im eigenen Netz (Schul-KI-API im Docker-Netz): private Adressen und http sind erlaubt.
  // Der Aufrufer setzt es nur für diesen Anbieter, alle anderen bleiben streng (Standard).
  const allowPrivate = options.privat === true || aiAllowPrivateUrls();
  let url: URL;
  try { url = new URL(rawUrl); } catch { throw new HttpError(400, "Die Adresse des KI-Anbieters ist ungültig."); }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new HttpError(400, "Die Adresse des KI-Anbieters muss mit https:// beginnen.");
  if (url.protocol === "http:" && !allowPrivate) throw new HttpError(400, "Die Adresse des KI-Anbieters muss mit https:// beginnen.");
  const host = bareHost(url);
  let isPrivate = false;
  let address: ResolvedAddress | null = null;
  if (net.isIP(host)) isPrivate = isPrivateAddress(host);
  else if (isInternalName(host)) isPrivate = true;
  else {
    try {
      const found = await dns.lookup(host, { all: true, verbatim: true });
      isPrivate = found.some((a) => isPrivateAddress(a.address));
      if (found.length) address = { address: found[0].address, family: found[0].family === 6 ? 6 : 4 };
    } catch { /* unten */ }
    // Nicht auflösbar: ablehnen. Sonst löste node:https den Namen später selbst auf (ungenagelt, DNS-Rebinding möglich).
    // Test-Naht: ersetzt ein Test globalThis.fetch, wird ohnehin nichts verbunden.
    if (!address && globalThis.fetch === nativeFetch) throw new HttpError(400, "Der Hostname der KI-Adresse lässt sich nicht auflösen. Bitte die Adresse prüfen.");
  }
  if (isPrivate && !allowPrivate) {
    throw new HttpError(400, "Diese Adresse zeigt auf ein internes Netz (privat, localhost oder Link-Local) und ist für den KI-Anbieter nicht erlaubt.");
  }
  return { url, isPrivate, address };
}

/** nur für die Eingabe in den Einstellungen: ohne Namensauflösung, fängt IP-Adressen und localhost sofort ab */
export function checkTargetSync(url: URL) {
  const host = bareHost(url);
  if (url.protocol === "http:" && !aiAllowPrivateUrls()) throw new HttpError(400, "Die Basis-URL muss mit https:// beginnen.");
  const privateHost = net.isIP(host) ? isPrivateAddress(host) : isInternalName(host);
  if (privateHost && !aiAllowPrivateUrls()) throw new HttpError(400, "Die Basis-URL darf nicht auf ein internes Netz (localhost, private oder Link-Local-Adresse) zeigen.");
}

// ---------------------------------------------------------------------------
// Abruf mit festgenagelter Adresse (gegen DNS-Rebinding)

const nativeFetch = globalThis.fetch;

export interface SafeFetchInit { method?: string; headers?: Record<string, string>; body?: string; signal?: AbortSignal }

/**
 * Ruft das geprüfte Ziel ab und verbindet sich dabei NUR mit der Adresse, die checkTarget geprüft hat (eigener lookup;
 * Zertifikat und SNI gelten weiter für den Hostnamen). Weiterleitungen werden nicht gefolgt (3xx kommt als Antwort zurück).
 * Hinweis: Node bringt undici nur eingebaut mit (kein Dispatcher importierbar) – darum node:https statt fetch. Tests
 * ersetzen globalThis.fetch; dann wird dieses benutzt (Test-Naht).
 */
export function safeFetch(target: TargetInfo, init: SafeFetchInit = {}): Promise<Response> {
  if (globalThis.fetch !== nativeFetch) return globalThis.fetch(target.url, { ...init, redirect: "error" });
  const pin = target.address;
  const lib = target.url.protocol === "https:" ? https : http;
  return new Promise<Response>((resolve, reject) => {
    const req = lib.request(target.url, {
      method: init.method ?? "GET",
      headers: init.headers,
      signal: init.signal,
      lookup: pin
        ? ((_host: string, options: { all?: boolean }, cb: (...args: unknown[]) => void) => (options?.all ? cb(null, [{ address: pin.address, family: pin.family }]) : cb(null, pin.address, pin.family))) as never
        : undefined,
    }, (res) => {
      const headers = new Headers();
      for (const [key, value] of Object.entries(res.headers)) for (const v of Array.isArray(value) ? value : value === undefined ? [] : [value]) headers.append(key, v);
      const status = res.statusCode ?? 502;
      const empty = status === 204 || status === 205 || status === 304 || (status >= 100 && status < 200);
      if (empty) res.resume();
      resolve(new Response(empty ? null : (Readable.toWeb(res) as unknown as ReadableStream<Uint8Array>), { status, statusText: res.statusMessage, headers }));
    });
    req.on("error", reject);
    if (init.body !== undefined) req.write(init.body);
    req.end();
  });
}

// ---------------------------------------------------------------------------
// Begrenztes Lesen

/** liest den Antworttext höchstens bis maxBytes; bricht den Stream ab und wirft `tooBig`, wenn mehr kommt */
export async function readLimited(response: Response, maxBytes: number, tooBig: () => Error): Promise<Buffer> {
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) { void response.body?.cancel().catch(() => undefined); throw tooBig(); }
  if (!response.body) return Buffer.alloc(0);
  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > maxBytes) { void reader.cancel().catch(() => undefined); throw tooBig(); }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks);
}

// ---------------------------------------------------------------------------
// Ratenbegrenzung (im Speicher, je Person und Art)

const hits = new Map<string, number[]>();
export function rateLimit(key: string, max: number, windowMs: number, message: string, now = Date.now()) {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) { hits.set(key, recent); throw new HttpError(429, message); }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k);
}

// ---------------------------------------------------------------------------
// Metadaten entfernen

const bad = () => new HttpError(415, "Das Bild ist beschädigt oder hat ein ungewöhnliches Format. Bitte exportiere es neu als PNG oder JPEG.");

/** JPEG-Marker, die bleiben dürfen: APP0 (JFIF), APP2 (ICC-Profil), APP14 (Adobe, Farbraum); alle anderen APPn und Kommentare fallen weg */
const JPEG_DROP = (marker: number) => (marker >= 0xe1 && marker <= 0xef && marker !== 0xe2 && marker !== 0xee) || marker === 0xfe;

/**
 * JPEG: alle Anwendungs-Marker außer APP0, APP2 (ICC) und APP14 sowie Kommentare herausschneiden (EXIF, XMP, IPTC, MPF …).
 * Nach dem Ende des Bildes (EOI) wird abgeschnitten: angehängte Daten oder ein zweites JPEG (Vorschaubild mit EXIF/GPS) fallen weg.
 */
function stripJpeg(b: Buffer): Buffer {
  const out: Buffer[] = [b.subarray(0, 2)];
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) throw bad();
    while (b[i + 1] === 0xff) i++; // Füllbytes
    const marker = b[i + 1];
    if (marker === undefined) throw bad();
    if (marker === 0xd9) { out.push(b.subarray(i, i + 2)); return Buffer.concat(out); } // EOI: Ende, nichts danach behalten
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) { out.push(b.subarray(i, i + 2)); i += 2; continue; }
    if (i + 4 > b.length) throw bad();
    const length = b.readUInt16BE(i + 2);
    if (length < 2 || i + 2 + length > b.length) throw bad();
    if (!JPEG_DROP(marker)) out.push(b.subarray(i, i + 2 + length));
    i += 2 + length;
    if (marker === 0xda) {
      // Bilddaten bis zum nächsten echten Marker (FF 00 = Füllung, FF D0–D7 = Neustart, FF FF = Füllbytes gehören dazu)
      let j = i;
      while (j + 1 < b.length && !(b[j] === 0xff && b[j + 1] !== 0x00 && b[j + 1] !== 0xff && !(b[j + 1] >= 0xd0 && b[j + 1] <= 0xd7))) j++;
      out.push(b.subarray(i, j));
      i = j;
    }
  }
  throw bad();
}

/** Hilfs-Chunks (Kleinbuchstabe am Anfang), die für die Darstellung nötig sind – alle anderen (Text, EXIF, Zeit, Animation …) fallen weg */
const PNG_KEEP_ANCILLARY = new Set(["tRNS", "gAMA", "sRGB", "iCCP", "cHRM", "pHYs"]);
/** PNG: alle Hilfs-Chunks außer den für die Darstellung nötigen entfernen (kritische wie IHDR, PLTE, IDAT, IEND bleiben); nach IEND wird abgeschnitten */
function stripPng(b: Buffer): Buffer {
  const out: Buffer[] = [b.subarray(0, 8)];
  let i = 8;
  let sawEnd = false;
  while (i < b.length) {
    if (i + 12 > b.length) throw bad();
    const length = b.readUInt32BE(i);
    const type = b.toString("latin1", i + 4, i + 8);
    const end = i + 12 + length;
    if (end > b.length) throw bad();
    const ancillary = (b[i + 4] & 0x20) !== 0;
    if (!ancillary || PNG_KEEP_ANCILLARY.has(type)) out.push(b.subarray(i, end));
    i = end;
    if (type === "IEND") { sawEnd = true; break; }
  }
  if (!sawEnd) throw bad();
  return Buffer.concat(out);
}

/** WebP-Chunks, die bleiben: Bilddaten (VP8, VP8L, VP8X), Alpha, Animation, Farbprofil – alles andere (EXIF, XMP, unbekannt) fällt weg */
const WEBP_KEEP = new Set(["VP8 ", "VP8L", "VP8X", "ALPH", "ANIM", "ANMF", "ICCP"]);

/** WebP: nur die Chunks der Liste behalten, VP8X-Flags und RIFF-Größe nachziehen */
function stripWebp(b: Buffer): Buffer {
  const out: Buffer[] = [];
  let i = 12;
  while (i < b.length) {
    if (i + 8 > b.length) throw bad();
    const type = b.toString("latin1", i, i + 4);
    const size = b.readUInt32LE(i + 4);
    const end = i + 8 + size + (size & 1);
    if (end > b.length + 1) throw bad();
    const chunk = Buffer.from(b.subarray(i, Math.min(end, b.length)));
    if (type === "VP8X" && chunk.length >= 9) chunk[8] &= ~(0x08 | 0x04); // EXIF- und XMP-Flag
    if (WEBP_KEEP.has(type)) out.push(chunk);
    i = end;
  }
  const body = Buffer.concat(out);
  const head = Buffer.from(b.subarray(0, 12));
  head.writeUInt32LE(body.length + 4, 4);
  return Buffer.concat([head, body]);
}

// ---------------------------------------------------------------------------
// Bildmaße

/** längste erlaubte Seite eines Bildes in Pixeln (größere Bilder belegen beim Dekodieren im Browser sehr viel Speicher) */
export const MAX_IMAGE_SIDE = 4096;

/** Breite und Höhe aus dem Kopf des Bildes (PNG: IHDR, JPEG: SOFn, WebP: VP8/VP8L/VP8X); wirft 415 bei beschädigten Dateien */
export function imageSize(b: Buffer, mime: "image/png" | "image/jpeg" | "image/webp"): { width: number; height: number } {
  if (mime === "image/png") {
    if (b.length < 24 || b.toString("latin1", 12, 16) !== "IHDR") throw bad();
    return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  }
  if (mime === "image/jpeg") {
    let i = 2;
    while (i + 4 <= b.length) {
      if (b[i] !== 0xff) throw bad();
      while (b[i + 1] === 0xff) i++;
      const marker = b[i + 1];
      if (marker === 0xd9 || marker === 0xda) break; // Bilddaten oder Ende ohne Kopf
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) { i += 2; continue; }
      if (i + 4 > b.length) break;
      const length = b.readUInt16BE(i + 2);
      if (length < 2) throw bad();
      // SOF0–SOF15 außer DHT (C4), JPG (C8) und DAC (CC)
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        if (i + 9 > b.length) throw bad();
        return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
      }
      i += 2 + length;
    }
    throw bad();
  }
  // WebP: Chunks ab Byte 12
  let i = 12;
  while (i + 8 <= b.length) {
    const type = b.toString("latin1", i, i + 4);
    const size = b.readUInt32LE(i + 4);
    const data = i + 8;
    if (type === "VP8X" && data + 10 <= b.length) return { width: 1 + b.readUIntLE(data + 4, 3), height: 1 + b.readUIntLE(data + 7, 3) };
    if (type === "VP8L" && data + 5 <= b.length && b[data] === 0x2f) {
      const bits = b.readUInt32LE(data + 1);
      return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >>> 14) & 0x3fff) };
    }
    if (type === "VP8 " && data + 10 <= b.length && b[data + 3] === 0x9d && b[data + 4] === 0x01 && b[data + 5] === 0x2a) {
      return { width: b.readUInt16LE(data + 6) & 0x3fff, height: b.readUInt16LE(data + 8) & 0x3fff };
    }
    i = data + size + (size & 1);
  }
  throw bad();
}

/** Bildmaße prüfen: unlesbar → 415, größer als MAX_IMAGE_SIDE × MAX_IMAGE_SIDE → 413 mit den Maßen in der Meldung */
export function checkImageDimensions(bytes: Buffer, mime: "image/png" | "image/jpeg" | "image/webp"): { width: number; height: number } {
  const size = imageSize(bytes, mime);
  if (size.width < 1 || size.height < 1) throw bad();
  if (size.width > MAX_IMAGE_SIDE || size.height > MAX_IMAGE_SIDE) {
    throw new HttpError(413, `Das Bild ist mit ${size.width} × ${size.height} Pixeln zu groß (höchstens ${MAX_IMAGE_SIDE} × ${MAX_IMAGE_SIDE}). Bitte verkleinere es.`);
  }
  return size;
}

/** entfernt Metadaten (Ort, Kamera, Autor …) aus einem Bild; wirft HttpError 415 bei beschädigten Dateien */
export function stripImageMetadata(bytes: Buffer, mime: "image/png" | "image/jpeg" | "image/webp"): Buffer {
  if (mime === "image/jpeg") return stripJpeg(bytes);
  if (mime === "image/png") return stripPng(bytes);
  return stripWebp(bytes);
}
