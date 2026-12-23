// Baut die Hono-App zusammen (getrennt von index.ts, damit Tests sie ohne Netzwerk-Port nutzen können).

import fs from "node:fs";
import path from "node:path";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { secureHeaders } from "hono/secure-headers";
import { serveStatic } from "@hono/node-server/serve-static";
import type { Config } from "./config.ts";
import type { Db } from "./db.ts";
import { nichtHtmlSicherheit } from "@schule/kern/server/sicherheit.ts";
import { apiRoutes, csrfGuard, sessionMiddleware, type AppEnv } from "./api.ts";
import { HttpError } from "@schule/kern/server/errors.ts";
import { cacheInvalidation, configureCache } from "@schule/kern/server/cache.ts";
import { createClassCompute } from "@schule/kern/server/class-compute.ts";
import { kennzahlenRouten } from "@schule/kern/server/kennzahlen/routen.ts";
import { uebersichtKoordinator, uebersichtRouten } from "@schule/kern/server/kennzahlen/uebersicht-routen.ts";
import { compressResponses } from "@schule/kern/server/compress.ts";
import { ATTACHMENT_REQUEST_BYTES, ATTACHMENT_UPLOAD_PATH } from "@schule/kern/server/suggestion-attachments.ts";
import { oidcRoutes, ssoRoutes } from "@schule/kern/server/oidc.ts";
import { ensureSsoSchema } from "@schule/kern/server/sso-schema.ts";
import { mailApiRoutes, mailPublicRoutes } from "@schule/kern/server/mail/routes.ts";
import { mailLive } from "@schule/kern/server/mail/index.ts";
import { loginCodeRoutes } from "@schule/kern/server/login-codes.ts";
import { localAdminRoutes } from "@schule/kern/server/local-admin.ts";
import { codeIpRoutes } from "@schule/kern/server/code-throttle.ts";
import { invitationRoutes, type InvitedTeacherSeeder } from "@schule/kern/server/invitations.ts";
import { createInvitedTeacherSeeder } from "./demo.ts";
import { registerSsoAdminCheck } from "@schule/kern/server/sso-admins.ts";
import { profil } from "@schule/kern/src/shared/profil.ts";
import type { ProvisioningOptions } from "./provisioning.ts";
import { SESSION_COOKIE, type SessionOptions } from "./sessions.ts";
import { kontoCookieWaechter } from "@schule/kern/server/konto/cookie-waechter.ts";
import { PLATTFORM_ADMIN_INTERN_BASIS, plattformAdminInternRouten } from "@schule/kern/server/konto/plattform-admin-intern.ts";
import { kontoSitzungStartHinweis } from "@schule/kern/server/konto/sitzung.ts";
import type { BlockCatalog, TaskFactory } from "./blocks.ts";
import type { PracticeSheet } from "../src/shared/api-types.ts";
import { mcpHandler } from "@schule/kern/server/mcp/http.ts";
import { mcpGesamtHandler } from "@schule/kern/server/mcp/gesamt.ts";
import { pwaRoutes } from "@schule/kern/server/pwa.ts";
import { ferienAbgleich, loadFerien } from "@schule/kern/server/ferien.ts";
import { activityRoutes } from "@schule/kern/server/activities.ts";
import { createFingerprinter, type Fingerprinter } from "@schule/luecken/server/reviews.ts";
import { basisPfad, indexSeite as indexSeiteFuer } from "@schule/kern/server/basis.ts";
import { BESETZT_SEKUNDEN, BESETZT_TEXT, istDatenbankBesetzt } from "@schule/kern/server/db-besetzt.ts";

export function createApp({ db, config, secret, catalog, builtinSheets = [], makeTask, prints = createFingerprinter(makeTask), seedInvitedTeacher }: {
  db: Db;
  config: Config;
  secret: string;
  catalog: BlockCatalog;
  builtinSheets?: readonly PracticeSheet[];
  makeTask?: TaskFactory;
  /** Fingerabdrücke für die Prüfung der Aufgaben (server/reviews.ts); Standard: aus makeTask */
  prints?: Fingerprinter;
  /** Beispielklasse für eingeladene Lehrkräfte (nur mit EINLADUNGEN=true); Standard: ohne Lösungsprotokolle */
  seedInvitedTeacher?: InvitedTeacherSeeder;
}) {
  const session: SessionOptions = { days: config.sessionDays, secure: config.cookieSecure };
  const provisioning: ProvisioningOptions = {
    teacherRoles: config.teacherRoles,
    teacherGroups: config.teacherGroups,
    classPattern: config.classPattern,
    classAllowlist: config.classAllowlist,
    secret,
  };

  const kontoHinweis = kontoSitzungStartHinweis(db, config.cookieSecure);
  if (kontoHinweis) console.warn(kontoHinweis);
  loadFerien(db);
  // Anmeldeanbieter aus der Verwaltung (kern/server/sso-schema.ts): Tabellen und Spalten anlegen, falls sie fehlen
  ensureSsoSchema(db);
  // Admin-Gruppen der Anbieter zählen in isAdmin (kern/server/sso-admins.ts über admin-checks.ts)
  registerSsoAdminCheck();
  // Zwischenspeicher teurer Auswertungen (kern/server/cache.ts); jede schreibende Anfrage leert ihn, außer den Schnellwegen dort
  configureCache(db, { enabled: config.responseCache });
  // Rechenhaus für die Klassen-Auswertungen: Worker-Thread, wenn der Zwischenspeicher an ist und die Datenbank eine Datei ist
  // kennzahlenModul: Rechner der Kennzahlen dieser App für den Rechen-Thread der Bahn „kennzahlen“ (kennzahlen.app.ts, Paket 10c)
  createClassCompute({ db, catalog, builtinSheets, useWorker: config.responseCache && config.classWorker, kennzahlenModul: new URL("./kennzahlen.app.ts", import.meta.url).href });

  const app = new Hono<AppEnv>();
  app.use("*", cacheInvalidation(db));
  // Ferien für alle Fächer (Paket 17.3): Schulkalender abgleichen, wenn die Verwaltung sie geändert hat (gedrosselt; ohne Schalter nichts)
  app.use("*", ferienAbgleich(db));
  // Konto-Sitzung (kern/server/konto): Cookie-Wächter gegen doppelte Sitzungs-Cookies, wirksam nur mit KONTO_SITZUNG=an im Fach
  app.use("*", kontoCookieWaechter({ db, fachCookie: SESSION_COOKIE, publicUrl: config.publicUrl, secure: config.cookieSecure }));

  if (config.logRequests) {
    app.use("*", async (c, next) => {
      const start = Date.now();
      await next();
      // Nur der Pfad, ohne Query (der OIDC-Callback enthält den Autorisierungscode).
      console.log(`${c.req.method} ${c.req.path} ${c.res.status} ${Date.now() - start}ms`);
    });
  }

  app.use(
    "*",
    secureHeaders({
      // CSP nur für die ausgelieferte Oberfläche (siehe unten); API-Antworten sind reines JSON.
      contentSecurityPolicy: undefined,
      crossOriginEmbedderPolicy: false,
      strictTransportSecurity: config.cookieSecure ? "max-age=15552000" : false,
      referrerPolicy: "same-origin",
      xFrameOptions: "DENY",
      permissionsPolicy: { camera: [], microphone: [], geolocation: [] },
    }),
  );

  app.onError((error, c) => {
    if (error instanceof HttpError) return c.json({ ...(error.extra ?? {}), error: error.message }, error.status);
    if (istDatenbankBesetzt(error)) {
      console.warn("[server] Datenbank besetzt:", c.req.method, c.req.path);
      c.header("Retry-After", String(BESETZT_SEKUNDEN));
      return c.json({ error: BESETZT_TEXT }, 503);
    }
    console.error("[server] Unerwarteter Fehler:", error);
    return c.json({ error: "Auf dem Server ist ein Fehler passiert. Bitte versuch es gleich nochmal." }, 500);
  });

  // --- API ---
  // JSON-Antworten komprimieren (gzip, ab 1 KB, server/compress.ts); der Proxy davor sieht Content-Encoding und komprimiert nicht doppelt
  app.use("/api/*", compressResponses());
  app.use("/api/*", async (c, next) => {
    await next();
    // Standard: nichts zwischenspeichern (Ausnahme: öffentliche Übungsseiten setzen selbst max-age)
    if (!c.res.headers.get("Cache-Control")) c.header("Cache-Control", "no-store");
  });
  const apiLimit = (maxSize: number) => bodyLimit({ maxSize, onError: (c) => c.json({ error: "Die Anfrage ist zu groß." }, 413) });
  const smallLimit = apiLimit(1024 * 1024);
  const imageLimit = apiLimit(3 * 1024 * 1024); // Bild-Upload der Werkstatt: 2 MB als Base64 in JSON
  const attachmentLimit = apiLimit(ATTACHMENT_REQUEST_BYTES); // Anhang zu „Aufgabentyp vorschlagen“: 10 MB als Base64 in JSON
  app.use("/api/*", (c, next) => {
    if (c.req.method !== "POST") return smallLimit(c, next);
    if (c.req.path === "/api/workshop/images") return imageLimit(c, next);
    if (c.req.path === ATTACHMENT_UPLOAD_PATH) return attachmentLimit(c, next);
    return smallLimit(c, next);
  });
  // Interne Kennzahlen-Routen für die fachübergreifenden Übersichten (kern/server/kennzahlen/routen.ts): nur mit Header x-konto-intern (Geheimnis des
  // Verteilers), sonst 404; laufen vor dem CSRF-Schutz und der Sitzungs-Middleware, lesen nur das Konto-Cookie und stellen nie eine Fach-Sitzung aus
  const kennzahlen = kennzahlenRouten({ db, secure: config.cookieSecure });
  app.route("/api/konto/kennzahlen", kennzahlen);
  // Frage des Verteilers „ist dieser Browser Plattform-Admin?“ für die Fächer aus FAECHER_NUR_ADMIN (ebenfalls nur intern)
  app.route(PLATTFORM_ADMIN_INTERN_BASIS, plattformAdminInternRouten({ db, secure: config.cookieSecure }));
  app.use("/api/*", csrfGuard(config.publicUrl));
  // Fachübergreifende Ansichten für den Browser (Koordinator, kern/server/kennzahlen/uebersicht-routen.ts): Recht auf Konto-Ebene, nie ein Fach-Cookie; nach dem
  // CSRF-Schutz (die einzige ändernde Route ist der Antrag „Verknüpfung vorschlagen“), vor der Sitzungs-Middleware (403 mit Code statt 401, kein Abmelden im Fach)
  const uebersichtTeile = { db, secure: config.cookieSecure, intern: kennzahlen };
  const uebersichtKoord = uebersichtKoordinator(uebersichtTeile);
  app.route("/api/konto/uebersicht", uebersichtRouten({ ...uebersichtTeile, koordinator: uebersichtKoord }));
  // dieselben Ansichten in der fachunabhängigen Verwaltung (Paket 17.4): Prüfung ohne Fach-Person, nur mit KONTO_VERWALTUNG (sonst 404); derselbe
  // Koordinator, damit Drosselung und Nachfrage-Zustand zwischen Fach- und Verwaltungspfad gleich sind
  app.route("/api/verwaltung/uebersicht", uebersichtRouten({ ...uebersichtTeile, koordinator: uebersichtKoord, verwaltung: true }));
  app.use("/api/*", sessionMiddleware({ db, config, session, secret, catalog }));
  for (const { path, app: sub } of activityRoutes({ db, config, secret })) app.route(path, sub); // Aktivitäten (Merici Informatik: Kurse)
  app.route("/api/mail", mailApiRoutes({ db, live: mailLive, adminAccounts: config.adminAccounts, secret })); // E-Mail-Benachrichtigungen: Einstellungen (kern/server/mail)
  app.route("/api", loginCodeRoutes({ db, secret, session, trustProxyHops: config.trustProxyHops, logoFile: [path.join(config.staticDir, "icon.svg"), path.join(config.staticDir, "..", "public", "icon.svg")] })); // Anmeldecodes für Kinder ohne IServ-Zugang (kern/server/login-codes.ts)
  app.route("/api", codeIpRoutes({ db, config })); // Verwaltung → Anmeldung: Adressen mit mehr Fehlversuchen beim Code-Einlösen (kern/server/code-throttle.ts)
  app.route("/api", localAdminRoutes({ db, config, session })); // Einrichtung, lokaler Admin-Zugang, Notfallzugang (kern/server/local-admin.ts)
  // Einladungscodes nur mit EINLADUNGEN=true (kern/server/invitations.ts); eingeladene Lehrkräfte bekommen eine Beispielklasse (server/demo.ts)
  if (config.invitations) app.route("/api", invitationRoutes({ db, secret, session, config, seedTeacher: seedInvitedTeacher ?? createInvitedTeacherSeeder(catalog, builtinSheets) }));
  app.route("/api", apiRoutes({ db, config, session, secret, catalog, builtinSheets, makeTask, prints }));

  // --- MCP (Claude Code u. a.; Bearer-Schlüssel statt Cookie, daher ohne CSRF-Prüfung und Sitzung) ---
  app.use("/mcp", async (c, next) => {
    await next();
    c.header("Cache-Control", "no-store");
  });
  app.use(
    "/mcp",
    bodyLimit({
      maxSize: 1024 * 1024,
      onError: (c) => c.json({ jsonrpc: "2.0", error: { code: -32600, message: "Die Anfrage ist zu groß." }, id: null }, 413),
    }),
  );
  const mcp = mcpHandler({ db, config, secret, catalog, builtinSheets, makeTask, prints });
  app.route("/mcp", mcp);
  // Ein MCP-Server für alle Fächer (nur im gemeinsamen Container mit KONTO_VERWALTUNG; der Verteiler reicht <Wurzel>/mcp hierher)
  app.route("/mcp-gesamt", mcpGesamtHandler({ db, publicUrl: config.publicUrl, eigenerHandler: mcp }));

  // --- Anmeldung (OpenID Connect): .env-Anbieter unter /auth/iserv, Anbieter aus der Verwaltung unter /auth/sso/:id ---
  app.route("/auth/iserv", oidcRoutes({ db, config, provisioning, session, secret }));
  app.route("/auth/sso", ssoRoutes({ db, config, provisioning, session, secret }));
  // --- Abmelden aus E-Mails (signierter Link, ohne Anmeldung; kern/server/mail/routes.ts) ---
  app.route("/mail", mailPublicRoutes({ db, secret, appName: profil.name, publicUrl: config.publicUrl }));
  app.all("/auth/*", (c) => c.json({ error: "Unbekannte Adresse." }, 404));

  // Web-App: Hintergrunddienst für Mitteilungen (gemeinsam im Kern)
  app.route("/", pwaRoutes());

  // --- Oberfläche (nur Produktion; in der Entwicklung liefert Vite aus) ---
  if (config.isProduction) {
    const indexFile = path.join(config.staticDir, "index.html");
    if (!fs.existsSync(indexFile)) {
      console.warn(`[server] ${indexFile} fehlt. Bitte zuerst "npm run build" ausführen.`);
    }
    const csp = [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; ");

    // Antworten ohne HTML (SVG, PDF, JSON, Downloads) bekommen einen eigenen Schutzkopf (kern/server/sicherheit.ts)
    app.use("*", nichtHtmlSicherheit());
    app.use("*", async (c, next) => {
      await next();
      if ((c.res.headers.get("content-type") ?? "").startsWith("text/html")) {
        c.header("Content-Security-Policy", csp);
        c.header("Cache-Control", "no-cache");
      } else if (c.req.path.startsWith("/assets/") && c.res.status === 200) {
        // Vite versieht Dateien unter /assets mit Inhalts-Hash → dauerhaft cachebar.
        c.header("Cache-Control", "public, max-age=31536000, immutable");
      }
    });
    // Beim Bau vorkomprimierte Dateien (.br/.gz, packages/kern/scripts/precompress.mjs) werden direkt ausgeliefert; alles andere
    // Komprimierbare (außer API und MCP, s. o.) komprimiert compressResponses im Vorbeigehen
    const gz = compressResponses();
    app.use("*", (c, next) => (c.req.path.startsWith("/api/") || c.req.path === "/mcp" ? next() : gz(c, next)));
    app.use("*", serveStatic({ root: config.staticDir, precompressed: true }));
    // SPA-Fallback: alle übrigen GET-Anfragen bekommen index.html.
    // Unterseiten mit <base> für die relativen Dateipfade, auch unter einem Basispfad (/mathe/…, kern/server/basis.ts)
    const indexSeite = indexSeiteFuer(indexFile, basisPfad(config.publicUrl));
    app.get("*", async (c) => {
      // Fehlende Dateien (z. B. alte /assets/…js nach einem Update) nicht mit index.html beantworten.
      if (/\.[a-z0-9]{1,8}$/i.test(c.req.path)) return c.text("Nicht gefunden.", 404);
      return indexSeite(c);
    });
  }

  app.notFound((c) => c.json({ error: "Nicht gefunden." }, 404));
  return app;
}
