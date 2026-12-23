// Treibgut-Aufträge: lösbar, der Reihe nach schwerer, und ohne den neuen Baustein geht es wirklich nicht.
import assert from "node:assert/strict";
import { test } from "node:test";
import Blockly from "../../src/course/blockly.ts";
import { programFromWorkspace, workspaceForProgram } from "../../src/course/blockProgram.ts";
import { taskToolbox } from "../../src/ui/course/blockDefinitions.ts";
import { fromCode, toCode } from "../../src/course/code.ts";
import { countBlocks, type Program } from "../../src/course/engine.ts";
import { spielAufgabe } from "../../src/treibgut/aufgabe.ts";
import { AUFTRAEGE, auftrag, auftraegeVon, zielVon, type Auftrag } from "../../src/treibgut/auftraege.ts";
import { ausbau, BAUM } from "../../src/treibgut/baum.ts";
import { Betrieb, messe } from "../../src/treibgut/betrieb.ts";
import { LOESUNGEN } from "../../src/treibgut/loesungen.ts";
import { lies } from "../../src/treibgut/muster.ts";
import { fehltImFluss, laufe, takteVon } from "../../src/treibgut/pruefe.ts";
import { gleichesProgramm, uebersetze } from "../../src/treibgut/sprachen.ts";
import { neueBucht } from "../../src/treibgut/welt.ts";
import { faltung, laeufe, anfang, loesbar, suche, tue, type Aktion } from "./treibgut-beweis.ts";

/** Alles, was ein Kind bei diesem Auftrag gebaut hat */
function stand(id: string): Record<string, number> {
  const ab: Record<string, number> = {};
  const nimm = (x: string) => { if (x === "start") return; ausbau(x)!.von.forEach(nimm); ab[x] = 0; };
  nimm(id);
  return ab;
}
const a = (id: string) => auftrag(id)!;
const ausser = (x: Auftrag, code: string): string[] => x.strecken.map((s) => laufe(x, s, lies(code), stand(x.ausbau)).geschafft ? "ja" : "nein");

test("Jeder Auftrag ist mit seinen Bausteinen und Steckplätzen zu schaffen", () => {
  for (const x of AUFTRAEGE) {
    const p = lies(LOESUNGEN[x.id]);
    const ab = stand(x.ausbau);
    if (x.bloecke) assert.ok(countBlocks(p) <= x.bloecke, `${x.id}: ${countBlocks(p)} von ${x.bloecke} Blöcken`);
    if (x.fluss) {
      const m = messe({ ...(x.roboter === "steg2" ? { steg: lies(LOESUNGEN["jolle-1"]) } : {}), [x.roboter]: p }, ab, x.anlauf);
      assert.deepEqual([m.fehler, fehltImFluss(x.fluss, m.gut)], [{}, []], x.id);
    } else for (const [i, s] of x.strecken.entries()) assert.ok(laufe(x, s, p, ab).geschafft, `${x.id}, Strecke ${i + 1}: ${JSON.stringify(laufe(x, s, p, ab))}`);
    assert.doesNotThrow(() => fromCode(toCode(p, "python"), "python", spielAufgabe(x.roboter, ab, x.ohne)), x.id);
  }
});

test("Jeder Ausbau mit neuen Bausteinen hat Aufträge, und die Texte halten sich an die Regeln", () => {
  for (const b of BAUM) if (b.bausteine.length) assert.ok(auftraegeVon(b.id).length || b.id === "kutter", b.id);
  assert.equal(new Set(AUFTRAEGE.map((x) => x.titel)).size, AUFTRAEGE.length, "Titel sind eindeutig");
  for (const x of AUFTRAEGE) {
    for (const t of [x.titel, x.text, ...x.tipps]) assert.doesNotMatch(t, / – |—|"/, x.id);
    assert.ok(x.text.length <= 210, `${x.id}: Text zu lang (${x.text.length})`);
    if (x.weiter) assert.ok(AUFTRAEGE.findIndex((y) => y.id === x.weiter) < AUFTRAEGE.indexOf(x), `${x.id} beginnt mit einem früheren Programm`);
    assert.ok(x.fluss || x.strecken.every((s) => s.sagt !== undefined || Object.keys(zielVon(x, s)).length), `${x.id} hat ein Ziel`);
  }
});

test("Der Einstieg ist sanft: erst Anweisungen, dann Schleifen, dann Entscheidungen, dann Variablen, dann eigene Befehle", () => {
  const erster = (muster: RegExp) => AUFTRAEGE.findIndex((x) => muster.test(LOESUNGEN[x.id]));
  const reihe = [/greife/, /hoch|runter/, /fische/, /for _ in/, /for i in/, /while/, /\bif\b/, /kommt\(/, /\w+ = /, /\bdef\b/, /%/].map(erster);
  assert.deepEqual(reihe, [...reihe].sort((x, y) => x - y));
  assert.ok(reihe[3] >= 7, "vor der ersten Schleife stehen sieben Aufträge");
  assert.ok(reihe.at(-1)! > AUFTRAEGE.findIndex((x) => x.id === "jolle-1"), "Rest beim Teilen kommt erst nach dem ersten Schiff");
  const bloecke = (id: string) => countBlocks(lies(LOESUNGEN[id]));
  for (const x of AUFTRAEGE.slice(0, reihe[3])) assert.ok(bloecke(x.id) <= 9, `${x.id} bleibt klein`);
});

const ALLE: Aktion[] = ["greife", "fische", "hoch", "runter", "warte"];
test("Beweis: ohne den neuen Baustein geht es nicht, egal wie lang das Programm ist", () => {
  for (const i of [1, 2, 3]) assert.ok(!loesbar(a(`schienen-${i}`), "blind", ["greife", "warte"]), `schienen-${i} ohne Fahren`);
  for (const i of [1, 2]) assert.ok(!loesbar(a(`kescher-${i}`), "blind", ["greife", "hoch", "runter", "warte"]), `kescher-${i} ohne Kescher`);
  for (const i of [1, 2, 3]) assert.ok(!loesbar(a(`auge-${i}`), "blind"), `auge-${i} ohne Auge`);
  for (const i of [1, 2, 3]) assert.ok(!loesbar(a(`fernrohr-${i}`), "greifer"), `fernrohr-${i} ohne Fernrohr`);
  for (const i of [1, 2]) assert.ok(!loesbar(a(`uhr-${i}`), "fernrohr"), `uhr-${i} ohne Uhr`);
  assert.ok(!loesbar(a("befehle-3"), "blind"), "befehle-3 ohne „meine Bahn“");
});

/** Naheliegende Programme ohne die neue Idee, die nicht reichen dürfen */
test("Abkürzungen: Abwarten, Abschreiben und feste Listen reichen nicht", () => {
  const faellt = (id: string, code: string) => assert.ok(ausser(a(id), code).includes("nein"), id);
  for (const i of [2, 3]) faellt(`haken-${i}`, "while fass_takte() > 0:\n    warte(1)\nausgeben(fass_bahn())");
  faellt("haken-3", LOESUNGEN["haken-2"]);
  faellt("saege-2", 'baue("Brett")\nbaue("Brett")\nbaue("Balken")\nbaue("Balken")\nbaue("Nagel")\nbaue(bestellung())');
  const jolle = lies(LOESUNGEN["jolle-1"]);
  const doppelt = messe({ steg: jolle, steg2: jolle }, stand("steg2"));
  assert.ok(doppelt.gut.flasche < a("steg2-1").fluss!.flasche!, "steg2-1: zweimal dasselbe Programm");
});

test("Beweis: In die Steckplätze passt keine Lösung ohne den neuen Baustein", () => {
  const nichts = (id: string, v: Parameters<typeof suche>[2], max = a(id).bloecke!) => assert.equal(suche(a(id), max, v).fund, null, id);
  for (const i of [1, 2, 3, 4, 5]) nichts(`schleife-${i}`, { aktionen: ALLE });
  for (const i of [1, 2, 3]) nichts(`zaehler-${i}`, { aktionen: ALLE, wdh: true });
  nichts("weiche-1", { aktionen: ALLE, wdh: true, solange: true, warte: 2, runden: 8, dinge: ["H", "F"] });
  nichts("weiche-2", { aktionen: ["greife", "fische", "warte"], wdh: true, solange: true, warte: 3 });
  assert.ok(suche(a("weiche-1"), 5, { aktionen: ALLE, wdh: true, wenn: true, warte: 2, dinge: ["H", "F"] }).fund, "Gegenprobe: mit „wenn“ findet die Suche etwas");
  // Bei den eigenen Befehlen ist der Weg im Nebel fest: Er lässt sich ohne Befehl nicht kürzer falten.
  for (const i of [1, 2, 4, 5]) {
    const n = faltung(spur(a(`befehle-${i}`)));
    assert.ok(n > a(`befehle-${i}`).bloecke!, `befehle-${i}: ohne Befehl ${n}, Plätze ${a(`befehle-${i}`).bloecke}`);
  }
});
/** Was die Lösung in jedem Takt tut, ein Zeichen je Takt */
function spur(x: Auftrag): string {
  const b = new Betrieb(neueBucht(x.strecken[0], stand(x.ausbau)));
  b.starte(x.roboter, lies(LOESUNGEN[x.id]));
  let s = "";
  let vorher = { bahn: b.werft.bahn.steg, n: 0 };
  while (b.motoren.steg!.stand === "laeuft" && b.werft.uhr < takteVon(x, x.strecken[0])) {
    b.takt();
    const jetzt = { bahn: b.werft.bahn.steg, n: b.werft.lager.holz + b.werft.lager.flasche };
    s += jetzt.bahn < vorher.bahn ? "h" : jetzt.bahn > vorher.bahn ? "r" : jetzt.n > vorher.n ? "g" : ".";
    vorher = jetzt;
  }
  return s.replace(/\.+$/, "");
}

test("Die Nachbildung in den Beweisen rechnet wie der echte Fluss", () => {
  const code: Record<Aktion, string> = { greife: "greife()", fische: "fische()", hoch: "hoch()", runter: "runter()", warte: "warte(1)" };
  let z = 7;
  const zufall = (n: number) => (z = (z * 1103515245 + 12345) % 2147483648) % n;
  for (const x of AUFTRAEGE.filter((y) => y.roboter === "steg" && y.strecken.some((s) => s.fluss))) for (const [i, s] of x.strecken.entries()) for (let k = 0; k < 6; k++) {
    const l = laeufe(x)[i];
    const folge = Array.from({ length: 12 }, () => ALLE[zufall(ALLE.length)]);
    let p = anfang(l);
    for (const akt of folge) p = tue(l, p, akt);
    const b = new Betrieb(neueBucht(s, stand("uhr")));
    b.starte("steg", lies(folge.map((f) => code[f]).join("\n")));
    while (b.motoren.steg!.stand === "laeuft" || b.motoren.steg!.frei > b.werft.uhr) b.takt();
    assert.deepEqual([b.motoren.steg!.frei - (s.uhr ?? 0), b.werft.bahn.steg, b.werft.lager.holz, b.werft.lager.flasche], [p.t, p.b, p.h, p.f], `${x.id}/${i}: ${folge.join(" ")}`);
  }
});

test("Wer nur wartet oder ein altes Programm laufen lässt, schafft den nächsten Auftrag nicht", () => {
  assert.ok(ausser(a("auge-3"), LOESUNGEN["schleife-1"]).includes("nein"));
  assert.ok(ausser(a("werkbank-2"), "n = 1\nwhile kisten() > 0:\n    probiere(n)\n    if ist_offen():\n        n = 1\n    else:\n        n += 1").includes("nein"), "Durchzählen klemmt");
  assert.ok(ausser(a("werkbank-3"), LOESUNGEN["werkbank-2"].replace(/\b5\b/g, "4")).includes("nein"), "Sprünge sind zu langsam");
  // 40 Runden reichen im freien Fluss nicht.
  const kurz = messe({ steg: lies(LOESUNGEN["befehle-6"]) }, stand("jolle"), a("jolle-1").anlauf);
  assert.ok(fehltImFluss(a("jolle-1").fluss!, kurz.gut).length > 0);
  // Mit der falschen Zange im gemischten Fluss bleibt fast nichts übrig, auch nicht mit Geduld.
  const stur = messe({ steg: lies("while True:\n    greife()") }, stand("jolle"));
  assert.ok(stur.gut.holz < 8 && stur.gut.flasche === 0, JSON.stringify(stur.gut));
});

test("Lösungen überleben den Weg durch Blöcke, Python und JavaScript", () => {
  for (const [id, code] of Object.entries(LOESUNGEN)) {
    const p: Program = lies(code);
    const python = toCode(p, "python");
    assert.equal(toCode(fromCode(python, "python", spielAufgabe(a(id).roboter, stand(a(id).ausbau), a(id).ohne)), "python"), python, id);
    const js = uebersetze(python, "python", "javascript");
    assert.equal(uebersetze(js, "javascript", "python"), python, id);
    assert.ok(gleichesProgramm(js, "javascript", python, "python"), id);
  }
});

/** Alle Blockarten in einem gespeicherten Arbeitsbereich oder einer Blockleiste */
function arten(x: unknown, da = new Set<string>()): Set<string> {
  if (Array.isArray(x)) x.forEach((y) => arten(y, da));
  else if (x && typeof x === "object") {
    const o = x as Record<string, unknown>;
    if (typeof o.type === "string") da.add(o.type);
    for (const [k, v] of Object.entries(o)) if (k !== "fields" && k !== "extraState") arten(v, da);
  }
  return da;
}
test("Jede Lösung lässt sich mit den Blöcken bauen, die das Kind in der Leiste hat", () => {
  for (const x of AUFTRAEGE) {
    const p = lies(LOESUNGEN[x.id]);
    const task = spielAufgabe(x.roboter, stand(x.ausbau), x.ohne);
    const daten = workspaceForProgram(p);
    const flaeche = new Blockly.Workspace();
    try {
      Blockly.serialization.workspaces.load(daten, flaeche);
      const zurueck = programFromWorkspace(Blockly.serialization.workspaces.save(flaeche));
      assert.equal(toCode(zurueck, "python").replace(/(range\(.*), 1\):/g, "$1):"), toCode(p, "python"), `${x.id}: Blöcke passen ineinander`);
    } finally { flaeche.dispose(); }
    const leiste = arten(taskToolbox(task));
    const eigene = (t: string) => t === "nut_start" || t.startsWith("nut_shadow") || (/^nut_(define|call|return|var$)/.test(t) && task.available.includes("define"))
      // „solange nicht“ steht im Menü des Blocks „solange“.
      || (t === "nut_not" && task.available.includes("while"));
    const fehlt = [...arten(daten.blocks)].filter((t) => !leiste.has(t) && !eigene(t));
    assert.deepEqual(fehlt, [], `${x.id}: fehlt in der Leiste`);
  }
});
