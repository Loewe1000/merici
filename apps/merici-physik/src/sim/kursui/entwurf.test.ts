// Begonnene Level der Simulations-Kurse überstehen das Abmelden nach Inaktivität: Entwurf hin und zurück für jedes Level, und die echte Level-Ansicht in jsdom
// mit nachgebautem Server (sichern, wiederherstellen, andere Person, Server sichert nicht). Erfundene Daten, kein Netz.
//   npx tsx --test src/sim/kursui/entwurf.test.ts
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
// @ts-expect-error jsdom bringt keine Typen mit
import { JSDOM } from "jsdom";

registerHooks({
  resolve: (name, kontext, weiter) => weiter(name === "mathlive" ? new URL("../../../../../packages/luecken/src/framePlay.mathlive-stub.ts", import.meta.url).href : name, kontext),
  load: (url, kontext, weiter) => {
    if (/\.(css|svg|png|webp|woff2|mp3)$/.test(url.split("?")[0]!) || /\?(url|worker|raw|inline)/.test(url)) return { format: "module", source: "export default \"\";", shortCircuit: true };
    const r = weiter(url, kontext);
    if (!/node_modules/.test(url) && r.source && String(r.source).includes("import.meta.")) return { ...r, source: String(r.source).replaceAll("import.meta.env", "({ DEV: false, PROD: true, BASE_URL: \"/\" })").replace(/import\.meta\.glob\([^)]*\)/g, "({})") };
    return r;
  },
});
const dom = new JSDOM("<!doctype html><body><div id=\"root\"></div></body>", { url: "http://merici.example/physik/", pretendToBeVisual: true });
const w = dom.window as unknown as Window & typeof globalThis;
w.matchMedia ??= (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as never;
for (const name of Object.getOwnPropertyNames(dom.window)) if (!(name in globalThis) && !/^(webkit|on)/.test(name)) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: (dom.window as never)[name] });
Object.assign(globalThis, { window: w, document: w.document, Event: w.Event, CustomEvent: w.CustomEvent, IS_REACT_ACT_ENVIRONMENT: true });
class Beobachter { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
Object.assign(globalThis, { ResizeObserver: Beobachter, IntersectionObserver: Beobachter });
Object.assign(w, { ResizeObserver: Beobachter, IntersectionObserver: Beobachter });
w.Element.prototype.scrollIntoView = () => {};
(globalThis as { CSS?: unknown }).CSS ??= { escape: (t: string) => t };

const React = await import("react");
(globalThis as { React?: unknown }).React = React;
const { act } = React;
const { createRoot } = await import("react-dom/client");
const { KURSE } = await import("../kurse.ts");
const { SIMS } = await import("../registry.ts");
const { istErklaer, istVersuch, levelStart } = await import("../kern/kurs.ts");
const { schritteVon } = await import("../kern/ablauf.ts");
const { uebernehmen, leereTabelle } = await import("../kern/messtabelle.ts");
const { levelEntwurf, levelAusEntwurf, erklaerAusEntwurf, erklaerEntwurf } = await import("./entwurf.ts");
const { LevelAnsicht } = await import("./LevelAnsicht.tsx");
const { ErklaerAnsicht } = await import("./ErklaerAnsicht.tsx");
const { ladeKurse } = await import("./speicher.ts");
const { setLocalUser } = await import("../../ui/localData.ts");
const { bumpSessionEpoch, setRequestUser } = await import("../../api.ts");
const { offeneTexte, sichere } = await import("@schule/kern/src/leerlauf/leerlauf-kern.mjs");
after(() => { setTimeout(() => process.exit(), 200).unref(); });

type KursLevel = import("../kern/kurs.ts").KursLevel;
type ErklaerLevel = import("../kern/kurs.ts").ErklaerLevel;
const schritte = KURSE.flatMap((kurs) => kurs.kapitel.flatMap((kapitel) => kapitel.level.map((level) => ({ kurs, kapitel, level }))));
const simLevel = schritte.filter((s): s is (typeof schritte)[number] & { level: KursLevel } => istVersuch(s.level));
const leer = { text: "", wahl: null, wahlFest: false, begruendung: null, ursache: null, tipps: 0 };
const kopie = (v: unknown) => JSON.parse(JSON.stringify(v)) as unknown;

test("Entwurf jedes Levels: unberührt ist keiner, Regler und Messtabelle der Musterlösung kommen unverändert zurück", () => {
  let zeilen = 0;
  for (const { level } of simLevel) {
    const def = SIMS[level.sim]!.def;
    const start = levelStart(def, level);
    assert.equal(levelEntwurf(def, level, { zustand: start, tabelle: leereTabelle(), ...leer }), null, level.id);
    const m = level.musterloesung;
    let tabelle = leereTabelle();
    let zustand = def.normalisiere({ ...start, ...m.zustand });
    for (const teil of m.messreihe ?? [m.zustand ?? {}]) { zustand = def.normalisiere({ ...start, ...teil }); tabelle = uebernehmen(def, zustand, tabelle, 30, 0).tabelle; }
    // Gesperrte Regler kann ein Kind nicht verstellen (der Entwurf stellt sie auf den Start zurück), auch wenn die Musterreihe sie durchgeht
    zustand = def.normalisiere({ ...zustand, ...Object.fromEntries((level.setup.gesperrt ?? []).filter((id) => id in start).map((id) => [id, start[id]!])) });
    zeilen += tabelle.zeilen.length;
    const e = { zustand, tabelle, ...leer, text: "1,5", tipps: 2 };
    assert.deepEqual(levelAusEntwurf(def, level, kopie(levelEntwurf(def, level, e))), e, level.id);
  }
  assert.ok(zeilen > 100, `nur ${zeilen} Messwerte geprüft`);
});

test("Entwurf lesen: gesperrte Regler, fremde Werte und Antworten außerhalb der Auswahl fallen weg", () => {
  const { level } = simLevel.find((s) => s.level.ziel.typ === "vorhersage" && s.level.setup.gesperrt?.length)!;
  const def = SIMS[level.sim]!.def;
  const start = levelStart(def, level);
  const zu = level.setup.gesperrt!.find((id) => typeof start[id] === "number")!;
  const e = levelAusEntwurf(def, level, { zustand: { [zu]: (start[zu] as number) + 1, fremd: 3 }, tabelle: { zeilen: [5] }, text: 7, wahl: 99, wahlFest: true, begruendung: -1, ursache: 0, tipps: 1e9 })!;
  assert.deepEqual(e, { zustand: start, tabelle: { zeilen: [] }, ...leer, tipps: 3 });
  for (const kaputt of [null, undefined, "x", 3, [], {}]) assert.equal(levelAusEntwurf(def, level, kaputt), null);
  const erklaer = schritte.find((s) => istErklaer(s.level))!.level as ErklaerLevel;
  assert.equal(erklaerEntwurf(erklaer.fragen.map(() => null)), null);
  assert.deepEqual(erklaerAusEntwurf(erklaer, { wahl: erklaer.fragen.map((_, i) => (i === 0 ? 1 : 99)) }), erklaer.fragen.map((_, i) => (i === 0 ? 1 : null)));
  assert.equal(erklaerAusEntwurf(erklaer, null), null);
});

/** Server: Entwürfe je Person (X-MM-User) */
const server = { sichert: true, kaputt: false, entwuerfe: new Map<string, Map<string, unknown>>(), gesendet: [] as string[] };
globalThis.fetch = (async (u: string, i?: RequestInit) => {
  const wer = ((i?.headers ?? {}) as Record<string, string>)["X-MM-User"] ?? "gast";
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  const eigene = server.entwuerfe.get(wer) ?? server.entwuerfe.set(wer, new Map()).get(wer)!;
  const m = /\/progress\/([^/]+)\/entwurf$/.exec(String(u));
  if (m) {
    const { stand } = JSON.parse(String(i!.body)) as { stand: unknown };
    server.gesendet.push(`${wer} ${m[1]} ${stand ? "Entwurf" : "löschen"}`);
    if (server.kaputt) return json(503, {});
    if (stand) eigene.set(m[1]!, stand); else eigene.delete(m[1]!);
    return json(200, { ok: true });
  }
  if (String(u).endsWith("/api/simkurs/progress")) {
    return json(200, { progress: [], access: { mode: "all", releasedTaskIds: [], unlockedTaskIds: [], visibleChapterIds: [], visibleCourseIds: [], locked: {} }, ...(server.sichert ? { entwuerfe: [...eigene].map(([taskId, stand]) => ({ taskId, stand })) } : {}) });
  }
  return json(200, { ok: true });
}) as typeof fetch;

let wurzel: ReturnType<typeof createRoot> | null = null;
const warte = (ms = 30) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
/** wie App.tsx beim Wechsel der Person, danach neu geladener Stand */
async function melde(person: string | null) { setLocalUser(person); setRequestUser(person); bumpSessionEpoch(); if (person) await ladeKurse(); }
async function oeffne({ kurs, kapitel, level }: (typeof schritte)[number]) {
  wurzel = createRoot(document.getElementById("root")!);
  await act(async () => { if (!istErklaer(level) && !istVersuch(level)) throw new Error("Spiel-Level brauchen eine Grafikkarte"); wurzel!.render(istErklaer(level) ? React.createElement(ErklaerAnsicht, { person: "kind", kurs, kapitel, level }) : React.createElement(LevelAnsicht, { person: "kind", kurs, kapitel, level })); });
  await warte();
}
const schliesse = () => act(async () => { wurzel!.unmount(); });
const knopf = (text: string) => [...document.querySelectorAll("button")].find((b) => b.textContent!.includes(text)) as HTMLButtonElement;
const tippe = (b: HTMLElement) => act(async () => { b.click(); });
const feld = () => document.getElementById("kurs-ergebnis-feld") as HTMLInputElement;
const schreibe = (text: string) => act(async () => {
  Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value")!.set!.call(feld(), text);
  feld().dispatchEvent(new w.Event("input", { bubbles: true }));
});
const messen = () => tippe(document.querySelector<HTMLElement>(".mt-uebernehmen, [aria-label='Noch einen Messwert übernehmen']")!);
const messzeilen = () => document.querySelectorAll(".mt-loeschen").length;
/** Level mit eingetippter Antwort ohne vorherige Messreihe (ein einziger Schritt) */
const mitAntwort = simLevel.find(({ level }) => level.ziel.typ === "ergebnis" && !level.messplan && !level.ziel.mindest)!;
/** Level, dessen Versuch sich am Anfang messen lässt */
const mitMessung = simLevel.find(({ level }) => { const def = SIMS[level.sim]!.def; return level.ziel.typ === "ergebnis" && !level.messplan && schritteVon(level).length === 2 && uebernehmen(def, levelStart(def, level), leereTabelle(), 30, 0).tabelle.zeilen.length === 1; })!;

test("Ablauf mitten im Level: Antwort und Tipps liegen im Konto, sind nach der Anmeldung wieder da, nie bei einer anderen Person", async () => {
  const id = mitAntwort.level.id;
  await melde("anna");
  await oeffne(mitAntwort);
  await act(async () => { await sichere(w); });
  assert.deepEqual(server.gesendet, [], "nichts begonnen, nichts gesendet");
  await schreibe("1,76");
  await tippe(knopf("Tipp"));
  assert.equal(offeneTexte().length, 1, "bis zum Sichern gilt es als offen");
  await act(async () => { await sichere(w); });
  await act(async () => { await sichere(w); });
  assert.deepEqual(server.gesendet, [`anna ${id} Entwurf`], "gesendet wird nur, was sich geändert hat");
  assert.deepEqual(offeneTexte(), []);

  // Ablauf: nach dem Ende geht nichts mehr hinaus, auch nicht beim Schließen der Ansicht
  await schreibe("1,769");
  await melde(null);
  await schliesse();
  await warte();
  assert.equal(server.gesendet.length, 1);
  await melde("ben");
  await oeffne(mitAntwort);
  assert.equal(feld().value, "");
  await schliesse();

  await melde("anna");
  await oeffne(mitAntwort);
  assert.equal(feld().value, "1,76");
  assert.equal(document.querySelectorAll(".kurs-tipps li").length, 1);
  // „Von vorn“ beginnt wirklich von vorn; ohne Tipps wäre der Entwurf weg, so bleibt nur der Tipp
  if (!knopf("Von vorn")) await tippe(knopf("Mehr"));
  await tippe(knopf("Von vorn"));
  await warte();
  assert.equal(feld().value, "");
  await schliesse();
  await warte();
  const rest = server.entwuerfe.get("anna")!.get(id) as { text: string; tipps: number };
  assert.deepEqual([rest.text, rest.tipps], ["", 1], "beim Verlassen gesichert");
});

test("Messwerte kommen zurück, „Von vorn“ leert sie", async () => {
  await melde("gina");
  await oeffne(mitMessung);
  await messen();
  assert.equal(messzeilen(), 1);
  await act(async () => { await sichere(w); });
  await melde(null);
  await schliesse();
  await melde("ben");
  await oeffne(mitMessung);
  assert.equal(messzeilen(), 0);
  await schliesse();
  await melde("gina");
  await oeffne(mitMessung);
  assert.equal(messzeilen(), 1);
  if (!knopf("Von vorn")) await tippe(knopf("Mehr"));
  await tippe(knopf("Von vorn"));
  await warte();
  assert.equal(messzeilen(), 0);
  await schliesse();
  await warte();
  assert.equal(server.entwuerfe.get("gina")?.get(mitMessung.level.id), undefined, "ohne Arbeit kein Entwurf");
});

test("Vorhersage: Wahl und verstellter Versuch kommen zurück", async () => {
  const s = simLevel.find(({ level }) => level.ziel.typ === "vorhersage")!;
  await melde("cem");
  await oeffne(s);
  const wahl = () => [...document.querySelectorAll<HTMLElement>("[role=radio], input[type=radio]")];
  await tippe(wahl()[1]!);
  await tippe(knopf("Festlegen"));
  const fest = document.querySelector(".kurs-vermutung")!.textContent;
  await act(async () => { await sichere(w); });
  await melde(null);
  await schliesse();
  await melde("cem");
  await oeffne(s);
  assert.equal(document.querySelector(".kurs-vermutung")?.textContent, fest);
  await schliesse();
});

test("Erklär-Level: gewählte Antwort kommt zurück", async () => {
  const s = schritte.find((x) => istErklaer(x.level))!;
  await melde("dora");
  await oeffne(s);
  await tippe(document.querySelector<HTMLElement>("[role=radio], input[type=radio]")!);
  await act(async () => { await sichere(w); });
  await melde(null);
  await schliesse();
  await melde("dora");
  await oeffne(s);
  assert.equal(document.querySelectorAll("[aria-checked=true], input[type=radio]:checked").length, 1);
  await schliesse();
});

test("Lässt sich das Level nicht sichern, steht es in der Rückfrage; sichert der Server keine Entwürfe, geht nichts hinaus", async () => {
  await melde("emil");
  await oeffne(mitAntwort);
  await schreibe("2");
  server.kaputt = true;
  await act(async () => { await sichere(w); });
  assert.match(offeneTexte().join(), /begonnenes Level/);
  server.kaputt = false;
  await act(async () => { await sichere(w); });
  assert.deepEqual(offeneTexte(), []);
  await schliesse();

  server.sichert = false;
  await melde("finn");
  await oeffne(mitAntwort);
  assert.deepEqual(offeneTexte(), []);
  await schreibe("3");
  server.gesendet.length = 0;
  await act(async () => { await sichere(w); });
  assert.match(offeneTexte().join(), /begonnenes Level/);
  await schliesse();
  await warte();
  assert.deepEqual(server.gesendet, []);
  assert.deepEqual(offeneTexte(), []);
});
