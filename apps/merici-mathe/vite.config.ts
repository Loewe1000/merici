import { defineConfig, type ProxyOptions } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { readBuildInfo } from "../../packages/kern/build-info.ts";

// Im Entwicklungsmodus leitet Vite /api und /auth an den Node-Server (server/) weiter.
const apiTarget = "http://localhost:" + (process.env.PORT ?? "8787");

// Die ursprüngliche Adresse (z. B. localhost:5174 oder die WLAN-IP beim Test auf dem iPad) mitgeben,
// damit der CSRF-Schutz des Servers die Anfrage als „eigene Seite“ erkennt.
const proxy: ProxyOptions = {
  target: apiTarget,
  configure: (server) => {
    server.on("proxyReq", (proxyReq, req) => {
      if (req.headers.host) proxyReq.setHeader("x-forwarded-host", req.headers.host);
    });
  },
};

export default defineConfig({
  // relative Pfade: dieselbe gebaute Oberfläche läuft oben auf der Adresse und unter einem Pfad (/mathe/, apps/merici-alle; kern/src/basis.ts)
  base: "./",
  plugins: [react()],
  // Versionsvermerk im Kontomenü (Commit, Deploy-Zeit): packages/kern/build-info.ts, src/ui/BuildStamp.tsx
  define: { __BUILD_INFO__: JSON.stringify(readBuildInfo(fileURLToPath(new URL(".", import.meta.url)))) },
  // @app = Ordner der App: der gemeinsame Kern (packages/kern) greift darüber auf App-Eigenes zu (src/profil.app, server/profil.app)
  resolve: { alias: { "@app": fileURLToPath(new URL(".", import.meta.url)).replace(/\/$/, "") } },
  // Klänge nie als data:-Adresse einbetten: Die Kurse laden sie mit fetch, und connect-src des Servers erlaubt nur die eigene Adresse
  build: { assetsInlineLimit: (datei) => (datei.endsWith(".mp3") ? false : undefined) },
  server: {
    host: true, // im WLAN erreichbar, z. B. zum Testen auf dem iPad
    proxy: { "/api": proxy, "/auth": proxy, "/sw.js": proxy }, // /sw.js: Hintergrunddienst aus dem Kern (Mitteilungen testen)
  },
});
