// Werkstatt und Abmelden (Paket 19): Ungespeicherte Änderungen, Kommentar und KI-Nachricht nennt die Rückfrage vor dem Abmelden. Erfundene Daten, kein Netz.
//   npx tsx --test ../../packages/luecken/server/tests/mit-app/werkstatt-ungespeichert.test.ts   (in Mathe oder Physik)
import { after, afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { JSDOM } from "jsdom";

registerHooks({
  load: (url, kontext, weiter) => {
    if (/\.(css|svg|png|webp|woff2|mp3)$/.test(url.split("?")[0]!) || /\?(url|raw|inline|worker)/.test(url)) return { format: "module", source: "export default \"\";", shortCircuit: true };
    const r = weiter(url, kontext);
    if (!/node_modules/.test(url) && r.source && String(r.source).includes("import.meta.")) return { ...r, source: String(r.source).replaceAll("import.meta.env", "({ DEV: false, PROD: true, BASE_URL: \"/\" })").replace(/import\.meta\.glob\([^)]*\)/g, "({})") };
    return r;
  },
});
const dom = new JSDOM("<!doctype html><body><div id=\"root\"></div></body>", { url: "http://merici.example/fach/#/", pretendToBeVisual: true });
const w = dom.window as unknown as Window & typeof globalThis;
w.matchMedia ??= (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as never;
for (const name of Object.getOwnPropertyNames(dom.window)) if (!(name in globalThis) && !/^(webkit|on)/.test(name)) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: (dom.window as never)[name] });
Object.assign(globalThis, { window: w, document: w.document, Event: w.Event, CustomEvent: w.CustomEvent, IS_REACT_ACT_ENVIRONMENT: true });
class Beobachter { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
Object.assign(globalThis, { ResizeObserver: Beobachter, IntersectionObserver: Beobachter });
Object.assign(w, { ResizeObserver: Beobachter, IntersectionObserver: Beobachter });
(w.Element.prototype as unknown as { scrollTo(): void }).scrollTo = () => {};

const React = await import("react");
const { act } = React;
(globalThis as { React?: unknown }).React = React;
const { createRoot } = await import("react-dom/client");
const { offeneTexte } = await import("@schule/kern/src/leerlauf/leerlauf-kern.mjs");
const { WERKSTATT_OFFEN } = await import("@schule/kern/src/ui/entwuerfe");
const { profil } = await import("@schule/kern/src/shared/profil");
const { WorkshopEditor } = await import("../../../src/ui/workshop/WorkshopEditor.tsx");
const { CommentsTab } = await import("../../../src/ui/workshop/Panels.tsx");
const { WorkshopChat } = await import("../../../src/ui/workshop/ai/index.ts");

const vorlage = { title: "Probe", levels: {} };
const uebung = { id: "ws-1", title: "Probe", status: "draft", version: 1, template: vorlage, versions: [], comments: [], testOk: null, can: { edit: true, submit: true, publish: false, delete: true }, sectionId: null, grade: 7 };
globalThis.fetch = (async (u: string) => new Response(JSON.stringify(/workshop\/(blocks\/)?ws-1$/.test(String(u)) ? uebung : { error: "gerade nicht" }), { status: /ws-1$/.test(String(u)) ? 200 : 503, headers: { "content-type": "application/json" } })) as typeof fetch;

const warte = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
let wurzel: ReturnType<typeof createRoot> | null = null;
const zeige = async (was: React.ReactElement) => { wurzel = createRoot(document.getElementById("root")!); await act(async () => { wurzel!.render(was); }); await warte(300); };
const weg = async () => { await act(async () => { wurzel?.unmount(); }); wurzel = null; };
const tippe = (feld: HTMLTextAreaElement, text: string) => act(async () => {
  Object.getOwnPropertyDescriptor(w.HTMLTextAreaElement.prototype, "value")!.set!.call(feld, text);
  feld.dispatchEvent(new Event("input", { bubbles: true }));
});
const knopf = (text: string) => [...document.querySelectorAll("button")].find((b) => b.textContent!.trim() === text)!;
afterEach(async () => { await weg(); localStorage.clear(); });
after(() => { dom.window.close(); setTimeout(() => process.exit(), 50).unref(); });

test("Editor: ein Entwurf im Browser ist genannt, solange er auf „Wiederherstellen“ wartet und danach als Änderung; verworfen oder ohne Änderung nicht", async () => {
  const editor = () => React.createElement(WorkshopEditor, { user: { id: "anna", name: "Anna Muster", role: "teacher" } as never, blockId: "ws-1" });
  const schluessel = `${profil.storage.dash}-ws-draft:anna:ws-1`;
  await zeige(editor());
  assert.match(document.body.textContent!, /Probe/);
  assert.deepEqual(offeneTexte(), []);
  await weg();
  for (const wahl of ["Wiederherstellen", "Verwerfen"]) {
    localStorage.setItem(schluessel, JSON.stringify({ json: JSON.stringify({ ...vorlage, title: "Geändert" }), at: 1, base: 1 }));
    await zeige(editor());
    assert.deepEqual(offeneTexte(), [WERKSTATT_OFFEN]);
    await act(async () => { knopf(wahl).click(); });
    assert.deepEqual(offeneTexte(), wahl === "Verwerfen" ? [] : [WERKSTATT_OFFEN]);
    await weg();
    assert.deepEqual(offeneTexte(), [], "Editor zu: dann zählt die Sicherung im Browser (entwuerfe.ts)");
  }
});

test("Kommentar und Nachricht an die KI: genannt, solange Text dasteht", async () => {
  const faelle = [
    React.createElement(CommentsTab, { comments: [], busy: false, onSend: async () => undefined }),
    React.createElement(WorkshopChat, { template: vorlage, report: null, onApply() {}, storageKey: "ws-1", userId: "anna" }),
  ];
  for (const fall of faelle) {
    await zeige(fall);
    const feld = document.querySelector("textarea")!;
    assert.deepEqual(offeneTexte(), []);
    await tippe(feld, "Bitte mit krummeren Zahlen.");
    assert.equal(offeneTexte().length, 1);
    assert.doesNotMatch(offeneTexte()[0]!, /krummeren/);
    await tippe(feld, "  ");
    assert.deepEqual(offeneTexte(), []);
    await weg();
  }
});
