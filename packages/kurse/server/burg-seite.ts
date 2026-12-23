// Liefert das Spiel Crypto-Castle (packages/crypto-castle/spiel) als eigene Seite unter /burg/<Fassung>/ aus, in der Entwicklung wie im Betrieb.
//
// - Es ist eine fertige Seite mit eigenem three.js und läuft nicht durch Vite. Die Fassung ist eine Prüfsumme über alle Dateien: Browser dürfen
//   sie für immer behalten, nach einem Update führt die alte Adresse (Lesezeichen, QR-Code) auf die neue Fassung.
// - Die Seite hat eine eigene Content-Security-Policy: wie die App, dazu die Prüfsummen ihrer Skripte in der Seite (die Zuordnung für three.js).
// - Nur Dateien aus der einmal gelesenen Liste sind erreichbar. Die Lösungen liegen daneben und gehören nicht dazu (burg.ts).
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import { Hono } from "hono";
import { acceptsGzip } from "@schule/kern/server/compress.ts";
import { nichtHtmlSicherheit } from "@schule/kern/server/sicherheit.ts";

const PAKET = fileURLToPath(new URL("../../crypto-castle/", import.meta.url));
const SPIEL = path.join(PAKET, "spiel");
export const LOESUNGEN = path.join(PAKET, "lehrkraft", "loesungen.pdf");

const TYP: Record<string, string> = {
  html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", txt: "text/plain; charset=utf-8",
  gltf: "model/gltf+json", glb: "model/gltf-binary", bin: "application/octet-stream", png: "image/png", jpg: "image/jpeg", webp: "image/webp", woff2: "font/woff2", pdf: "application/pdf",
};
const PACKBAR = new Set(["html", "js", "css", "txt", "gltf", "glb", "bin"]);
const gzip = promisify(zlib.gzip);

async function sammle(): Promise<{ dateien: Set<string>; fassung: string }> {
  const namen = (await fs.promises.readdir(SPIEL, { recursive: true, withFileTypes: true }))
    .filter((d) => d.isFile() && !d.name.startsWith(".")).map((d) => path.relative(SPIEL, path.join(d.parentPath, d.name)).split(path.sep).join("/")).sort();
  const summe = crypto.createHash("sha256");
  for (const name of namen) summe.update(`${name}\0`).update(await fs.promises.readFile(path.join(SPIEL, name)));
  return { dateien: new Set(namen), fassung: summe.digest("hex").slice(0, 10) };
}
let bestand: ReturnType<typeof sammle> | undefined;
const lager = () => (bestand ??= sammle().catch((e) => { bestand = undefined; throw e; }));
/** In der Entwicklung immer „dev“ (nichts wird behalten, Änderungen gelten beim Neuladen) */
export const burgFassung = async (isProduction: boolean): Promise<string> => (isProduction ? (await lager()).fassung : "dev");

/** Content-Security-Policy einer Seite des Spiels */
export function burgCsp(html: string): string {
  const skripte = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${crypto.createHash("sha256").update(m[1]).digest("base64")}'`);
  return ["default-src 'self'", ["script-src 'self'", ...skripte].join(" "), "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:", "connect-src 'self' blob:", "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'"].join("; ");
}

export function burgSeite({ isProduction }: { isProduction: boolean }) {
  const app = new Hono();
  // Textdateien einmal packen und behalten (rund 3 MB): Lädt eine ganze Klasse gleichzeitig, rechnet der Server nur einmal
  const gepackt = new Map<string, Promise<Buffer>>();
  app.use("*", nichtHtmlSicherheit());
  app.get("/:fassung/:datei{.*}", async (c) => {
    const { dateien, fassung: neu } = isProduction ? await lager() : { dateien: null, fassung: "dev" };
    const datei = c.req.param("datei") || "index.html", endung = datei.slice(datei.lastIndexOf(".") + 1), typ = TYP[endung];
    const da = dateien ? dateien.has(datei) : !datei.split("/").includes("..") && fs.existsSync(path.join(SPIEL, datei));
    if (!typ || !da) return c.text("Nicht gefunden.", 404, { "Cache-Control": "no-store" });
    if (c.req.param("fassung") !== neu) {
      // Alte Adresse: Seiten und Blätter gibt es in der neuen Fassung. Einzelne Skripte nicht, sonst mischen sich zwei Fassungen (die Seite lädt dann neu)
      if (endung !== "html" && endung !== "pdf") return c.text("Nicht gefunden.", 404, { "Cache-Control": "no-store" });
      return c.body(null, 302, { Location: `${"../".repeat(datei.split("/").length)}${neu}/${datei}${new URL(c.req.url).search}`, "Cache-Control": "no-store" });
    }
    const leseDatei = () => fs.promises.readFile(path.join(SPIEL, datei));
    const kopf: Record<string, string> = { "Content-Type": typ, "Cache-Control": isProduction && endung !== "html" ? "public, max-age=31536000, immutable" : "no-cache" };
    if (endung === "html") { const html = await leseDatei(); return c.body(new Uint8Array(html), 200, { ...kopf, "Content-Security-Policy": burgCsp(html.toString("utf8")) }); }
    if (!isProduction || !PACKBAR.has(endung)) return c.body(new Uint8Array(await leseDatei()), 200, kopf);
    kopf.Vary = "Accept-Encoding";
    if (!acceptsGzip(c.req.header("Accept-Encoding"))) return c.body(new Uint8Array(await leseDatei()), 200, kopf);
    let p = gepackt.get(datei);
    if (!p) { p = leseDatei().then((b) => gzip(b, { level: 6 })); p.catch(() => gepackt.delete(datei)); gepackt.set(datei, p); }
    return c.body(new Uint8Array(await p), 200, { ...kopf, "Content-Encoding": "gzip" });
  });
  return app;
}
