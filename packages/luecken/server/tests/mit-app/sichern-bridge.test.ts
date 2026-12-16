// Kurz vor dem Abmelden (Paket 19) meldet die Lücken-Ansicht auch Eingaben, die noch nie geprüft wurden (src/hooks/useEmbedBridge.tsx).
//   npx tsx --test ../../packages/luecken/server/tests/mit-app/sichern-bridge.test.ts   (in Mathe oder Physik)
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { JSDOM } from "jsdom";

registerHooks({ load: (url, kontext, weiter) => (/\.(css|svg|png|webp|woff2)$/.test(url.split("?")[0]!) || /\?(url|raw|inline|worker)/.test(url) ? { format: "module", source: "export default \"\";", shortCircuit: true } : weiter(url, kontext)) });
const dom = new JSDOM("<!doctype html><body><div id=\"root\"></div></body>", { url: "http://merici.example/" });
const w = dom.window as unknown as Window & typeof globalThis;
w.matchMedia ??= (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as never;
for (const name of Object.getOwnPropertyNames(dom.window)) if (!(name in globalThis) && !/^(webkit|on)/.test(name)) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: (dom.window as never)[name] });
Object.assign(globalThis, { window: w, document: w.document, Event: w.Event, IS_REACT_ACT_ENVIRONMENT: true });

const React = await import("react");
(globalThis as { React?: unknown }).React = React;
const { createRoot } = await import("react-dom/client");
const { sichere } = await import("@schule/kern/src/leerlauf/leerlauf-kern.mjs");
const { useEmbedBridge } = await import("../../../src/hooks/useEmbedBridge.tsx");

const ref = <T,>(current: T) => ({ current });
/** nur, was die Verbindung liest: eine Aufgabe, ein Schritt, nichts geprüft */
function runde(eingabe: string, editing = true) {
  const run = { errors: 0, mode: "edit", inputs: [{ kind: "number", text: eingabe }] };
  const host = { setDock() {}, setReportContext() {}, setBegun() {}, nextLabel: "Weiter", skip() {} };
  return {
    embed: { host }, stepIsBroken: false, run, runs: [run], stepIdx: 0, hintLevel: 0, editing, task: {}, taskKey: "0:a", pauseKey: "a", recordedRef: ref(null), logRef: ref({ key: "", steps: [] }),
    mainRef: ref(null), introBeside: false, primaryRef: ref(null),
  };
}

test("Eingabe in der ersten, ungeprüften Aufgabe wird beim Sichern gemeldet; leere Felder und eine fertige Aufgabe nicht", async () => {
  for (const [r, erwartet] of [[runde("7"), [[{ kind: "number", text: "7" }]]], [runde(""), []], [runde("7", false), [null]]] as const) {
    const gemeldet: unknown[] = [];
    const onDraft = (d: unknown) => void gemeldet.push(d);
    const Ansicht = () => { useEmbedBridge(r as never, {} as never, () => {}, onDraft); return null; };
    const wurzel = createRoot(document.getElementById("root")!);
    await React.act(async () => { wurzel.render(React.createElement(Ansicht)); });
    await sichere(window);
    assert.deepEqual(gemeldet, erwartet);
    await React.act(async () => { wurzel.unmount(); });
    await sichere(window);
    assert.deepEqual(gemeldet, erwartet, "nach dem Verlassen hört niemand mehr zu");
  }
});
