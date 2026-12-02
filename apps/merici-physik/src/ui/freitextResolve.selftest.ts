// Selbsttest der Auflösung vor dem Prüfen (ui/freitextResolve.ts) mit einem Fake für fetch: der Server wird nur bei unbekannten Wörtern
// gefragt, Fehler und fehlende Routen ergeben einen Hinweis ohne Versuch. Liegt neben der Ansicht (nicht in src/content), weil der Server-Build kein DOM kennt.
// Aufruf: npm run test:content (nach dem Selbsttest der Inhalte) oder allein: tsx src/ui/freitextResolve.selftest.ts
import { checkGap, collectGaps, type AnyGap } from "../content/check";
import { blockDefs } from "../content/index";
import { generateTask } from "../content/blocks/registry";
import { createRng } from "../content/rng";
import type { FreitextGap, GapInput } from "../content/types";
import { TEXT_NICHT_PRUEFBAR } from "../content/physik/freitext-vorfilter";
import { resolveFreitext } from "./freitextResolve";

type Fail = (where: string, message: string) => void;
type FreitextInput = Extract<GapInput, { kind: "freitext" }>;
const nodesOf = (steps: { content: { t: string; draw?: unknown }[] }[]): FreitextGap[] => steps.flatMap((s) => s.content.flatMap((c) => (c.t === "freitext" ? [c.draw as FreitextGap] : [])));

async function run(fail: Fail) {
  const w = "Nenne ein Gerät, Auflösung";
  const def = blockDefs.find((d) => d.id === "geraet-nennen");
  if (!def) return;
  const task = generateTask(def, 1, createRng(1001));
  const step = task.steps[0];
  const gaps = collectGaps(step) as AnyGap[];
  const saved = globalThis.fetch;
  let calls: { url: string; body: unknown }[] = [];
  const antworten = (fake: (url: string) => unknown, status = 200) => {
    calls = [];
    globalThis.fetch = (async (url: string, init?: { body?: string }) => {
      calls.push({ url, body: init?.body ? JSON.parse(init.body) : undefined });
      const body = fake(url);
      if (body === "weg") throw new TypeError("Failed to fetch");
      return { ok: status === 200, status, headers: { get: () => "application/json" }, json: async () => body };
    }) as unknown as typeof fetch;
  };
  const eingabe = (text: string, extra: Partial<FreitextInput> = {}): GapInput[] => [{ kind: "freitext", text, ...extra }];
  try {
    // bekanntes Wort: sofort, ohne Netz, ohne Anfrage
    antworten(() => { throw new Error("darf nicht gefragt werden"); });
    const bekannt = resolveFreitext(step, gaps, eingabe("Haartrockner"), false);
    if (!bekannt || "run" in bekannt || (bekannt.inputs[0] as FreitextInput).ruling?.kennung !== "foehn" || calls.length) fail(w, "bekanntes Wort wird nicht sofort aus der Liste gelöst");
    // schon gelöst: nichts zu tun
    if (bekannt && !("run" in bekannt) && resolveFreitext(step, gaps, bekannt.inputs, false) !== null) fail(w, "gelöste Eingabe wird noch einmal aufgelöst");
    // leer: nichts zu tun (die Prüfung fragt nach)
    if (resolveFreitext(step, gaps, eingabe("  "), false) !== null) fail(w, "leere Eingabe wird aufgelöst");
    // unplausibel zum ersten Mal: Hinweis, kein Versuch, kein Aufruf
    const unplausibel = resolveFreitext(step, gaps, eingabe("qwertzu"), false);
    if (!unplausibel || "run" in unplausibel || unplausibel.hint !== "Das kenne ich nicht. Nenne ein Gerät." || (unplausibel.inputs[0] as FreitextInput).warned !== "qwertzu" || calls.length) fail(w, "unplausibles Wort: erster Hinweis fehlt");
    // unbekanntes Wort: Auftrag „Ich schaue nach …“, Antwort mit Urteil
    antworten(() => ({ ruling: { v: "richtig", src: "ki", kennung: "heizdeckchen", text: "Beim Heizdeckchen kommt elektrische Energie hinein." } }));
    const job = resolveFreitext(step, gaps, eingabe("Heizdeckchen"), false);
    if (!job || !("run" in job) || job.busy !== "Ich schaue nach …") fail(w, "unbekanntes Wort: kein Auftrag „Ich schaue nach …“");
    else {
      const ergebnis = await job.run();
      const urteil = (ergebnis.inputs[0] as FreitextInput).ruling;
      if (urteil?.v !== "richtig" || urteil.src !== "ki" || calls.length !== 1 || calls[0].url !== "/api/ki/urteil") fail(w, "Urteil des Servers wird nicht übernommen");
      const body = calls[0].body as { frage?: unknown; text?: string; unplausibelVorher?: boolean };
      if (body.text !== "Heizdeckchen" || !body.frage || body.unplausibelVorher) fail(w, "Anfrage an den Server hat die falsche Form");
      if (checkGap(nodesOf(task.steps)[0], ergebnis.inputs[0]).status !== "ok") fail(w, "Urteil richtig des Servers wird nicht als richtig geprüft");
    }
    // unplausibel beim zweiten Mal: weiter zum Server, mit Marke
    antworten(() => ({ ruling: { v: "offen", src: "ki" } }));
    const zweites = resolveFreitext(step, gaps, eingabe("qwertzu", { warned: "qwertzu" }), false);
    if (!zweites || !("run" in zweites) || zweites.busy !== "Ich kenne das Wort nicht. Ich frage nach.") fail(w, "unplausibel zum zweiten Mal geht nicht zum Server");
    else {
      await zweites.run();
      if ((calls[0]?.body as { unplausibelVorher?: boolean } | undefined)?.unplausibelVorher !== true) fail(w, "unplausibelVorher fehlt in der Anfrage");
    }
    // Server nicht erreichbar, 404 (Routen fehlen) oder Fehler: Hinweis „Das kann ich gerade nicht prüfen“, kein Urteil, kein Versuch, keine Marke
    for (const [name, wie, status] of [["Netzfehler", "weg", 200], ["404", { error: "x" }, 404], ["500", {}, 500]] as const) {
      antworten(() => wie, status);
      const j = resolveFreitext(step, gaps, eingabe("Heizdeckchen"), false);
      if (!j || !("run" in j)) { fail(w, `${name}: kein Auftrag`); continue; }
      const out = await j.run();
      const i = out.inputs[0] as FreitextInput;
      if (out.hint !== TEXT_NICHT_PRUEFBAR) fail(w, `${name}: Hinweis „nicht prüfbar“ fehlt`);
      if (i.ruling) fail(w, `${name}: es gibt ein Urteil, obwohl der Server nicht geantwortet hat`);
      if (i.warned) fail(w, `${name}: Marke „unplausibel“ gesetzt, obwohl das Wort nicht beanstandet wurde`);
    }
    // Server antwortet nur mit Hinweis (KI aus oder unbrauchbar, ohne unplausibel): Hinweis, kein Urteil, keine Marke
    antworten(() => ({ hinweis: TEXT_NICHT_PRUEFBAR }));
    const nurHinweis = resolveFreitext(step, gaps, eingabe("Heizdeckchen"), false);
    if (nurHinweis && "run" in nurHinweis) {
      const out = await nurHinweis.run();
      const i = out.inputs[0] as FreitextInput;
      if (out.hint !== TEXT_NICHT_PRUEFBAR || i.ruling || i.warned) fail(w, "Hinweis des Servers ohne unplausibel wird nicht als Hinweis ohne Marke behandelt");
    } else fail(w, "unbekanntes Wort: kein Auftrag (Hinweis ohne unplausibel)");
    // Server hält das Wort für unplausibel: nur Hinweis, kein Urteil
    antworten(() => ({ unplausibel: true, hinweis: "Das kenne ich nicht. Nenne ein Gerät." }));
    const hinweis = resolveFreitext(step, gaps, eingabe("Heizdeckchen"), false);
    if (hinweis && "run" in hinweis) {
      const out = await hinweis.run();
      if (out.hint === undefined || (out.inputs[0] as FreitextInput).ruling || (out.inputs[0] as FreitextInput).warned !== "heizdeckchen") fail(w, "Hinweis des Servers wird nicht als Hinweis ohne Versuch behandelt");
    } else fail(w, "unbekanntes Wort: kein Auftrag (Hinweis des Servers)");
  } finally {
    globalThis.fetch = saved;
  }
}

const errors: string[] = [];
await run((where, message) => errors.push(`${where}: ${message}`));
if (errors.length) { console.log(`✗ ${errors.length} Fehler in der Auflösung des Freitexts:\n  ` + errors.join("\n  ")); process.exit(1); }
console.log("✓ Auflösung des Freitexts (Liste, Server, Fehler) in Ordnung");
