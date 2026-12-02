// Gespielte Runden im Rahmen des Kerns ohne Browser (jsdom + Vite im Server-Modus). Siehe packages/luecken/src/framePlay.harness.tsx.
// Aufruf (in der App): npx tsx scripts/frame-play.mts [Anzahl Übungen=40] [Übungs-ID]
import { JSDOM } from "jsdom";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
const g = globalThis as unknown as Record<string, unknown>;
for (const key of Object.getOwnPropertyNames(dom.window)) {
  if (key in g || key.startsWith("_")) continue;
  try { g[key] = (dom.window as unknown as Record<string, unknown>)[key]; } catch { /* nur lesbar */ }
}
for (const key of ["window", "document", "navigator", "localStorage", "sessionStorage", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame"]) {
  try { Object.defineProperty(g, key, { value: (dom.window as unknown as Record<string, unknown>)[key], configurable: true, writable: true }); } catch { /* schon da */ }
}
g.IS_REACT_ACT_ENVIRONMENT = true;
// jsdom kennt keine Zeichenfläche (Zeichnungen mit three.js): die Meldungen darüber nicht ausgeben
const quiet = (original: (...args: unknown[]) => void) => (...args: unknown[]) => { if (/getContext|WebGLRenderer|The above error|React will try|MathField/.test(String(args[0]))) return; original(...args); };
console.error = quiet(console.error.bind(console));
console.warn = quiet(console.warn.bind(console));
g.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
g.matchMedia = (query: string) => ({ matches: false, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false });
(dom.window as unknown as Record<string, unknown>).matchMedia = g.matchMedia;
g.scrollTo = () => {};
(dom.window.HTMLElement.prototype as unknown as Record<string, unknown>).scrollIntoView = () => {};
(dom.window.HTMLElement.prototype as unknown as Record<string, unknown>).scrollTo = () => {};

const root = fileURLToPath(new URL("..", import.meta.url));
const server = await createServer({ root, configFile: root + "vite.config.ts", server: { middlewareMode: true, hmr: false, watch: null }, appType: "custom", logLevel: "error", resolve: { alias: [{ find: /^mathlive$/, replacement: fileURLToPath(new URL("../../../packages/luecken/src/framePlay.mathlive-stub.ts", import.meta.url)) }] }, optimizeDeps: { noDiscovery: true, include: [] } });
let ok = false;
try {
  const harness = await server.ssrLoadModule(fileURLToPath(new URL("../../../packages/luecken/src/framePlay.harness.tsx", import.meta.url)));
  ok = await harness.main(process.argv.slice(2));
} finally {
  await server.close();
}
process.exit(ok ? 0 : 1);
