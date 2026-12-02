// Selbsttest des Energieflussdiagramms (t: "flow"; von selftest.ts aufgerufen): richtige Antworten gelten, falsche nicht, gezielte
// Fehlerhinweise greifen, die Umgebung wird als genaue Menge geprüft, Textfassung, Formprüfung, Fingerabdruck (animate und picture
// zählen nicht), Gerätebilder und Fachwörter der Beispiele.
import { checkStep, collectGaps, solutionInput, stepStatus, type AnyGap } from "./check";
import { taskKey } from "./blocks/registry";
import { FLOW_PLAIN, deviceSelect, energySelect, envChoice, flowElements, flowGaps, flowProblems, flowText, flowWrongGap } from "./flow";
import { ENERGIEN, ENERGY_FORMS, energyName, energyOfName } from "./physik/energie";
import { existsSync } from "node:fs";
import { DEVICE_CATALOG, DEVICE_IDS, RASTER_BILDER, devicePicture, deviceIdOfName, rasterSrc } from "../ui/content/geraete";
import { FLOW_SAMPLE_SPECS } from "../ui/flowSamples";
import type { Content, GapInput, GapVerdict, Step } from "./types";

type Fail = (where: string, message: string) => void;
type Flow = Extract<Content, { t: "flow" }>;

const instruction = { instruction: "Aufgabe", hint: "Tipp", explanation: "Erklärung" };

/** Urteile zu den Lücken eines Diagramms, nachdem `patch` Eingaben verändert hat (Standard: Musterlösung) */
function verdicts(node: Flow, patch: (gaps: readonly AnyGap[], inputs: GapInput[]) => void = () => {}): GapVerdict[] {
  const step: Step = { ...instruction, content: [node] };
  const gaps = collectGaps(step);
  const inputs = gaps.map(solutionInput);
  patch(gaps, inputs);
  return checkStep(step, inputs);
}

const select = (index: number | null): GapInput => ({ kind: "select", index });
const choice = (...indices: number[]): GapInput => ({ kind: "choice", indices });

export function runFlowSelftest(fail: Fail) {
  const where = (name: string) => `Energiefluss: ${name}`;
  const expect = (name: string, ok: boolean, message: string) => { if (!ok) fail(where(name), message); };

  // ---- Energiearten: Namen wie im Unterricht, Symbol und Farbe zu jeder Art
  expect("Energiearten", ENERGY_FORMS.length === 9, "neun Energiearten erwartet (acht mit Gerät, Kernenergie nur als Wort)");
  const names = ENERGY_FORMS.map(energyName).join("|");
  expect("Energiearten", names === "Bewegungsenergie|Höhenenergie|Spannenergie|Strahlungsenergie|thermische Energie|elektrische Energie|chemische Energie|Schallenergie|Kernenergie", `Namen weichen vom Unterricht ab: ${names}`);
  for (const form of ENERGY_FORMS) {
    expect("Energiearten", energyOfName(energyName(form)) === form, `${form}: Name nicht umkehrbar`);
    expect("Energiearten", /<(path|circle|ellipse|rect)/.test(ENERGIEN[form].icon) && /^#[0-9a-f]{6}$/.test(ENERGIEN[form].accent), `${form}: Symbol oder Farbe fehlt`);
  }
  for (const wrongWord of ["Lichtenergie", "Wärmeenergie", "Lageenergie", "Elektroenergie"]) expect("Energiearten", energyOfName(wrongWord) === null, `„${wrongWord}“ ist kein Wort des Unterrichts`);
  expect("Energiearten", energyOfName("Elektrische energie") === "elektrisch", "Groß-/Kleinschreibung am Wortanfang soll erkannt werden");

  // ---- Gerätebilder
  for (const device of DEVICE_CATALOG) {
    const picture = devicePicture(device.id);
    expect("Geräte", !!picture && /^-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+$/.test(picture.viewBox) && (picture.src ? true : picture.markup.includes("<g")), `${device.id}: Bild fehlt oder ungültig`);
    for (const name of device.names) expect("Geräte", deviceIdOfName(name) === device.id, `${name}: kein Bild`);
  }
  for (const id of ["batterie", "kerze", "luft", "generator", "motor", "lampe", "solarzelle", "feder", "glocke", "pumpe", "wasserrad", "ventilator", "windrad", "lautsprecher", "kurbel", "heizplatte", "wasser", "hochbehaelter"]) {
    expect("Geräte", devicePicture(id) !== null, `${id}: Bild aus der Energiemaschine fehlt`);
  }
  // Rasterbilder: jede eingetragene Kennung hat ihre Datei in public/bilder und ist im Katalog
  for (const id of RASTER_BILDER) {
    expect("Geräte", existsSync(new URL(`../../public/bilder/${id}.webp`, import.meta.url)), `${id}: public/bilder/${id}.webp fehlt`);
    expect("Geräte", DEVICE_IDS.includes(id) && devicePicture(id)?.src === rasterSrc(id), `${id}: Rasterbild eingetragen, aber nicht im Katalog (DEVICES)`);
  }
  expect("Geräte", devicePicture("gibtsnicht") === null && devicePicture("") === null && devicePicture(undefined) === null, "unbekannte Kennung ergibt kein Bild");
  expect("Geräte", deviceIdOfName("Heizkessel") === "heizkessel" && deviceIdOfName("Kugel") === undefined, "„Heizkessel“ hat ein Rasterbild, „Kugel“ keins (nur Text)");

  // ---- Beispiele: Form in Ordnung, Fachwörter, Lücken in fester Reihenfolge
  const forbidden = /Lichtenergie|Wärmeenergie|Lageenergie|Elektroenergie|geht verloren|verbraucht|Energie verlorengeht/;
  for (const spec of FLOW_SAMPLE_SPECS) {
    for (const s of spec.steps) for (const node of s.content) {
      if (node.t !== "flow") continue;
      for (const problem of flowProblems(node)) fail(where(spec.name), problem);
      const text = JSON.stringify(node) + s.instruction + s.hint + s.explanation;
      if (forbidden.test(text)) fail(where(spec.name), "Wort, das im Unterricht nicht benutzt wird");
      const gaps = flowGaps(node);
      if (collectGaps(s).length !== gaps.length) fail(where(spec.name), "collectGaps und flowGaps zählen verschieden");
      if (node.wrong && flowGaps(node)[gaps.length - 1] !== flowWrongGap(node)) fail(where(spec.name), "Fehlersuche muss die letzte Lücke sein");
      if (flowWrongGap(node) !== flowWrongGap(node)) fail(where(spec.name), "Fehlersuche-Lücke ist nicht stabil");
    }
  }

  // ---- Pfeil-Lücke: richtig, falsch, gezielter Hinweis
  const torch = FLOW_SAMPLE_SPECS[0].steps[0].content[0] as Flow;
  expect("Pfeil", stepStatus(verdicts(torch)) === "ok", "Musterlösung wird nicht erkannt");
  {
    const gap = flowGaps(torch)[0] as Extract<AnyGap, { gap: "select" }>;
    const optionIndex = (name: string) => gap.options.indexOf(name);
    const v = verdicts(torch, (_, inputs) => { inputs[0] = select(optionIndex("thermische Energie")); });
    expect("Pfeil", v[0].status === "error", "falsche Energieart gilt nicht als Fehler");
    const hinted = verdicts(torch, (_, inputs) => { inputs[0] = select(optionIndex("chemische Energie")); })[0];
    expect("Pfeil", hinted.status === "error" && "message" in hinted && /Batterie speichert chemische Energie/.test(hinted.message ?? ""), "gezielter Hinweis (chemisch) kommt nicht an");
    expect("Pfeil", verdicts(torch, (_, inputs) => { inputs[0] = select(null); })[0].status === "empty", "leere Wahl ist nicht „leer“");
  }

  // ---- Kästchen-Lücke: Wandler wählen, Motor ↔ Generator
  const car = FLOW_SAMPLE_SPECS[1].steps[0].content[0] as Flow;
  {
    expect("Kästchen", stepStatus(verdicts(car)) === "ok", "Musterlösung wird nicht erkannt");
    const gap = flowGaps(car)[0] as Extract<AnyGap, { gap: "select" }>;
    const v = verdicts(car, (_, inputs) => { inputs[0] = select(gap.options.indexOf("Generator")); })[0];
    expect("Kästchen", v.status === "error" && /Aus Bewegung elektrische Energie|Bewegung elektrische/.test((v as { message?: string }).message ?? ""), "Hinweis Motor ↔ Generator kommt nicht an");
    expect("Kästchen", (v as { code?: string }).code === "ener.motor-generator", "Fehlercode fehlt");
    expect("Kästchen", gap.options.every((name) => deviceIdOfName(name)), "alle Optionen sollen ein Bild haben");
  }

  // ---- Umgebung: genaue Menge
  const env = FLOW_SAMPLE_SPECS[7].steps[0].content[0] as Flow;
  {
    const gap = flowGaps(env)[0] as Extract<Content, { t: "choice" }>;
    const at = (...names: string[]) => names.map((name) => gap.options.indexOf(name));
    const run = (...names: string[]) => verdicts(env, (_, inputs) => { inputs[0] = choice(...at(...names)); })[0];
    expect("Umgebung", stepStatus(verdicts(env)) === "ok", "Musterlösung wird nicht erkannt");
    expect("Umgebung", run("Schallenergie", "thermische Energie").status === "ok", "Reihenfolge der Wahl darf nicht zählen");
    expect("Umgebung", run("thermische Energie").status === "error", "zu wenig (Schall fehlt) muss falsch sein");
    expect("Umgebung", /Schall/.test((run("thermische Energie") as { message?: string }).message ?? ""), "Hinweis „Schall vergessen“ kommt nicht an");
    expect("Umgebung", run("thermische Energie", "Schallenergie", "Strahlungsenergie").status === "error", "zu viel (Strahlung) muss falsch sein");
    expect("Umgebung", run("keine").status === "error", "„keine“ allein muss falsch sein");
    expect("Umgebung", run("Schallenergie").status === "error", "nur Schall muss falsch sein");
    expect("Umgebung", verdicts(env, (_, inputs) => { inputs[0] = choice(); })[0].status === "empty", "nichts gewählt ist „leer“");
    // keine Energie an die Umgebung: richtig ist genau „keine“
    const none: Flow = { t: "flow", chain: ["elektrisch", { name: "Heizplatte", env: envChoice([], ["thermisch", "schall"]) }, "thermisch"] };
    const noneGap = flowGaps(none)[0] as Extract<Content, { t: "choice" }>;
    expect("Umgebung", noneGap.answer.length === 1 && noneGap.options[noneGap.answer[0]] === "keine", "envChoice([]) soll „keine“ als Antwort setzen");
    expect("Umgebung", stepStatus(verdicts(none)) === "ok", "„keine“ als Lösung wird nicht erkannt");
    expect("Umgebung", verdicts(none, (_, inputs) => { inputs[0] = choice(0); })[0].status === "error", "thermisch statt „keine“ muss falsch sein");
  }

  // ---- Fehlersuche: Menge der falschen Glieder
  const find = FLOW_SAMPLE_SPECS[8].steps[0].content[0] as Flow;
  {
    const gap = flowGaps(find)[0] as Extract<Content, { t: "choice" }>;
    const ids = flowElements(find).map((element) => element.id);
    const at = (...wanted: string[]) => wanted.map((id) => ids.indexOf(id));
    const run = (...wanted: string[]) => verdicts(find, (_, inputs) => { inputs[0] = choice(...at(...wanted)); })[0];
    expect("Fehlersuche", ids.join(",") === "0,1,1.0,2,3,3.0,3.1,4,5,5.0,6", `Kennungen in Lesereihenfolge erwartet, erhalten ${ids.join(",")}`);
    expect("Fehlersuche", stepStatus(verdicts(find)) === "ok", "Musterlösung wird nicht erkannt");
    expect("Fehlersuche", run("4", "1.0").status === "ok", "Reihenfolge der Wahl darf nicht zählen");
    expect("Fehlersuche", run("4").status === "error", "nur ein Fehler gefunden muss falsch sein");
    expect("Fehlersuche", run("4", "1.0", "6").status === "error", "ein richtiges Glied mehr angetippt muss falsch sein");
    expect("Fehlersuche", /Dynamo ist richtig/.test((run("4", "1.0", "3") as { message?: string }).message ?? ""), "gezielter Hinweis zum Dynamo kommt nicht an");
    expect("Fehlersuche", gap.multiple === true && gap.answer.length === 2, "Fehlersuche ist eine Mehrfachauswahl mit zwei Fehlern");
    expect("Fehlersuche", gap.options[ids.indexOf("4")] === "Pfeil 3: thermische Energie", `Optionstext: ${gap.options[ids.indexOf("4")]}`);
    expect("Fehlersuche", verdicts(find, (_, inputs) => { inputs[0] = choice(); })[0].status === "empty", "nichts angetippt ist „leer“");
  }

  // ---- Textfassung
  const lamp: Flow = { t: "flow", chain: ["chemisch", { name: "Batterie", storage: true }, "elektrisch", { name: "Glühlampe", env: ["thermisch"] }, "strahlung"] };
  expect("Text", flowText(lamp) === "chemische Energie → [Batterie (Speicher)] → elektrische Energie → [Glühlampe; an die Umgebung: thermische Energie] → Strahlungsenergie", `Textfassung: ${flowText(lamp)}`);
  const store: Flow = { t: "flow", chain: ["elektrisch", { name: "Akku", sub: "(wird geladen)", storage: true }, "chemisch", { name: "Akku", sub: "(gibt ab)", storage: true }, "elektrisch"] };
  expect("Text", flowText(store).includes("[Akku (wird geladen)] → chemische Energie → [Akku (gibt ab)]"), `Textfassung Speicher: ${flowText(store)}`);
  const fan = FLOW_SAMPLE_SPECS[3].steps[0].content[0] as Flow;
  expect("Text", flowText(fan) === "chemische Energie → [Kerze] → thermische Energie + [[Strahlungsenergie]] (gleichzeitig)", `Textfassung mehrere Ausgänge: ${flowText(fan)}`);
  expect("Text", flowText(torch, FLOW_PLAIN).includes("[[elektrische Energie]]"), "Lücke soll als [[…]] erscheinen");
  expect("Text", flowText(env).includes("[[thermische Energie + Schallenergie]]"), `Textfassung Umgebungs-Lücke: ${flowText(env)}`);
  expect("Text", flowText(find).includes("Fehlersuche"), "Fehlersuche soll in der Textfassung stehen");

  // ---- Form: ungültige Diagramme fallen auf
  const bad = (name: string, node: unknown, pattern: RegExp) => expect("Form", flowProblems(node as Flow).some((problem) => pattern.test(problem)), `${name}: kein Problem gemeldet`);
  bad("zu kurz", { t: "flow", chain: ["elektrisch"] }, /mindestens/);
  bad("gerade Länge", { t: "flow", chain: ["elektrisch", { name: "A" }, "elektrisch", { name: "B" }] }, /ungerade/);
  bad("Kästchen am Anfang", { t: "flow", chain: [{ name: "A" }, "elektrisch", { name: "B" }] }, /Pfeil/);
  bad("unbekannte Energieart", { t: "flow", chain: ["licht", { name: "A" }, "elektrisch"] }, /unbekannte Energieart/);
  bad("Liste in der Mitte", { t: "flow", chain: [["elektrisch", "thermisch"], { name: "A" }, "elektrisch"] }, /nur am Ende/);
  bad("Option kein Name", { t: "flow", chain: [energySelectBad(), { name: "A" }, "elektrisch"] }, /keine Energieart/);
  bad("Umgebung ohne keine", { t: "flow", chain: ["elektrisch", { name: "A", env: { t: "choice", multiple: true, options: ["thermische Energie", "Schallenergie"], answer: [0] } }, "elektrisch"] }, /„keine“/);
  bad("keine mit Energie", { t: "flow", chain: ["elektrisch", { name: "A", env: { t: "choice", multiple: true, options: ["thermische Energie", "keine"], answer: [0, 1] } }, "elektrisch"] }, /gehört nicht zusammen/);
  bad("Umgebung doppelt", { t: "flow", chain: ["elektrisch", { name: "A", env: ["thermisch", "thermisch"] }, "elektrisch"] }, /doppelter/);
  bad("Fehlersuche unbekanntes Glied", { t: "flow", wrong: { answer: ["9"] }, chain: ["elektrisch", { name: "A" }, "elektrisch"] }, /gibt es nicht/);
  bad("Fehlersuche mit Lücke", { t: "flow", wrong: { answer: ["0"] }, chain: [energySelect("elektrisch", ["elektrisch", "thermisch"]), { name: "A" }, "elektrisch"] }, /nicht zusammen/);
  bad("Wandler-Auswahl", { t: "flow", chain: ["elektrisch", { name: { gap: "select", options: ["A"], answer: 0 } }, "elektrisch"] }, /mindestens zwei/);
  expect("Form", flowProblems(lamp).length === 0 && flowProblems(store).length === 0, "gültige Diagramme sollen keine Probleme melden");

  // ---- Fingerabdruck: animate und picture zählen nicht, der Inhalt schon
  {
    const make = (patch: (node: Flow) => void): string => {
      const node: Flow = JSON.parse(JSON.stringify(lamp));
      patch(node);
      return taskKey({ steps: [{ ...instruction, content: [node] }] });
    };
    const base = make(() => {});
    expect("Schlüssel", make((n) => { n.animate = "always"; }) === base, "animate darf den Schlüssel nicht ändern");
    expect("Schlüssel", make((n) => { n.animate = "never"; }) === base, "animate darf den Schlüssel nicht ändern");
    expect("Schlüssel", make((n) => { (n.chain[1] as { picture?: string }).picture = "batterie"; }) === base, "picture darf den Schlüssel nicht ändern");
    expect("Schlüssel", make((n) => { (n.chain[3] as { picture?: string }).picture = ""; }) === base, "picture darf den Schlüssel nicht ändern");
    expect("Schlüssel", make((n) => { n.chain[2] = "thermisch"; }) !== base, "andere Energieart muss den Schlüssel ändern");
    expect("Schlüssel", make((n) => { (n.chain[3] as { env?: string[] }).env = []; }) !== base, "andere Umgebung muss den Schlüssel ändern");
    // Beispiele: eigener Schlüssel je Beispiel
    const keys = new Set(FLOW_SAMPLE_SPECS.map((spec) => taskKey({ steps: spec.steps })));
    expect("Schlüssel", keys.size === FLOW_SAMPLE_SPECS.length, "Beispiele sollen verschiedene Schlüssel haben");
  }

  // ---- Auswahl-Helfer: Fehler bei unbekannter Option
  { let threw = false; try { deviceSelect("Gibtsnicht", ["A", "B"]); } catch { threw = true; } expect("Helfer", threw, "deviceSelect mit unbekannter Antwort soll werfen"); }
  { const g = energySelect("elektrisch", ["chemisch", "elektrisch"]); expect("Helfer", g.options[g.answer] === "elektrische Energie", "energySelect: Antwort falsch"); }
}

/** Auswahl-Lücke mit Option, die keine Energieart ist (für den Formtest) */
function energySelectBad() {
  return { gap: "select" as const, options: ["Licht", "elektrische Energie"], answer: 1 };
}
