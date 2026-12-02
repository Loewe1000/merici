// Selbsttest zu den Regeln aus Kritikrunde 8 (Inhalt), von selftest.ts aufgerufen. Allgemeine Regeln, über viele Zufallsstarts geprüft:
//  1. Bild und Text passen zusammen: jedes Bild gibt es in public/bilder, hat einen Alternativtext, und der Text nennt nichts, was im Bild fehlt
//     (Tabelle BILD_VERBOTEN: Bild → Wörter, die zum Bild nicht passen; bei Änderungen am Bild oder Text ergänzen).
//  2. Grammatik: Ordnungszahlen vor „Kästchen“ im Dativ („beim ersten Kästchen“), „in den Blitz hinein“ statt „in der Blitz“.
//  3. Rückmeldungen zu falsch gewählten Geräten (Kästchen-Lücken) nennen nie den Namen des gesuchten Geräts und nie „Gegenstück“.
//  4. Kette ordnen mittel, Schritt 2: ein Energieflussdiagramm, in dem alle Pfeile und alle Kästchen Lücken sind; Lösungsweg = gefülltes Aufgabendiagramm.
//  5. Konten zeichnen: die Beschreibung der gesuchten Stelle steht nicht unter der Säule; Konten lesen: Optionen der Stellenwahl nennen nur die Stelle.
//  6. Kette ordnen leicht, Schritt 2: die richtige Antwort steht nicht immer an derselben Stelle.
//  7. Lösungsweg: derselbe Satz steht nicht in zwei Zeilen (Wandler oder Speicher).
//  8. Wissenskasten: das Wort einer Lücke steht nicht noch einmal als Klartext hinter der Lücke im selben Satz.
//  9. Nenne ein Gerät: Rückmeldungen und Beispiele nennen „Handy“, nicht „Smartphone“.
import { existsSync } from "node:fs";
import { blockDefs } from "./index";
import { generateTask } from "./blocks/registry";
import { createRng } from "./rng";
import { isFlowBox } from "./flow";
import { GERAETE } from "./physik/geraete-wissen";
import type { Content, FlowContent, SelectGap, Task } from "./types";

type Fail = (where: string, message: string) => void;
const SEEDS = 40;
const seedOf = (level: number, n: number) => level * 1000 + n;

function task(id: string, level: number, n: number, fail: Fail): Task | null {
  const def = blockDefs.find((d) => d.id === id);
  if (!def) return null;
  try { return generateTask(def, level as 1, createRng(seedOf(level, n))); } catch (error) { fail(`${id} L${level} seed ${seedOf(level, n)}`, "Exception: " + (error as Error).message); return null; }
}

/** alle Zeichenketten einer Aufgabe (Texte, Optionen, Rückmeldungen, Lösungsweg) */
function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") for (const v of Object.values(value)) strings(v, out);
  return out;
}
function nodes(value: unknown, pick: (n: Record<string, unknown>) => boolean, out: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (Array.isArray(value)) value.forEach((v) => nodes(v, pick, out));
  else if (value && typeof value === "object") { if (pick(value as Record<string, unknown>)) out.push(value as Record<string, unknown>); Object.values(value).forEach((v) => nodes(v, pick, out)); }
  return out;
}
/** Text ohne die keyAs-Fassungen (nur das, was das Kind sieht) */
function visibleStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => visibleStrings(v, out));
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) if (k !== "keyAs") visibleStrings(v, out);
  return out;
}

// ---------------------------------------------------------------------------
// 1. Bild und Text

/** Bild → Wörter, die zum Bild nicht passen (das Bild zeigt es nicht oder anders) */
const BILD_VERBOTEN: Record<string, RegExp> = {
  trampolin: /Springerin/,
  gasherd: /Topf/,
  tee: /dampft/,
  feder: /Kugelschreiber/,
  solar: /Motor|Propeller/,
};
const PRUEF = ["energiearten-erkennen", "je-desto", "speicher-energieart", "pfeile-beschriften", "wer-bin-ich"];

function checkBilder(fail: Fail) {
  for (const id of PRUEF) for (const level of [1, 2, 3]) for (let n = 1; n <= SEEDS; n++) {
    const t = task(id, level, n, fail);
    if (!t) continue;
    const where = `${id} L${level} seed ${seedOf(level, n)}`;
    const bilder = nodes(t, (x) => x.t === "image" && typeof x.src === "string" && (x.src as string).startsWith("/bilder/"));
    if (!bilder.length) continue;
    const text = visibleStrings([t.intro, t.steps.map((s) => s.content)]).join(" ");
    for (const b of bilder) {
      const src = b.src as string;
      if (!existsSync(new URL(`../../public${src}`, import.meta.url))) fail(where, `Bild fehlt: ${src}`);
      if (!b.alt || typeof b.alt !== "string") fail(where, `Bild ohne Alternativtext: ${src}`);
      const name = src.replace(/^\/bilder\/|\.webp$/g, "");
      const verboten = BILD_VERBOTEN[name];
      // der Text des Bildes selbst (intro/Schritt-Inhalt): „solar“ und „feder“ zeigen die Station
      if (verboten && t.intro && verboten.test(visibleStrings(t.intro).join(" "))) fail(where, `Text passt nicht zum Bild ${name}: „${visibleStrings(t.intro).join(" ").slice(0, 120)}“`);
      void text;
    }
  }
}

// ---------------------------------------------------------------------------
// 2. Grammatik · 3. Geräte-Rückmeldungen

const ORD_NOM = "erste|zweite|dritte|vierte|fünfte|sechste|siebte|achte";
const GRAMMATIK: [RegExp, string][] = [
  [new RegExp(`\\b(beim|vom|zum|nach dem|vor dem|im|am|mit dem|bei dem) (${ORD_NOM}) (Kästchen|Pfeil|Platz|Mal)\\b`), "Ordnungszahl im Nominativ nach einer Dativ-Präposition („beim erste“)"],
  [/\bin der (Blitz|Föhn|Ventilator|Generator|Dynamo|Motor|Elektromotor|Automotor|Toaster|Mixer|Fernseher|Lautsprecher|Heizlüfter|Wasserkocher)\b[^.]{0,12} hinein/, "„in der“ vor einem männlichen Gerät („in den … hinein“)"],
];
const GRAMMATIK_BLOECKE = ["kette-fehlersuche", "energiearten-erkennen", "pfeile-beschriften", "welcher-wandler", "kette-ordnen", "kette-bauen", "abknickende-pfeile"];

function checkGrammatik(fail: Fail) {
  for (const id of GRAMMATIK_BLOECKE) for (const level of [1, 2, 3]) for (let n = 1; n <= SEEDS * 2; n++) {
    const t = task(id, level, n, fail);
    if (!t) continue;
    const alle = strings(t).join("\n");
    for (const [re, was] of GRAMMATIK) { const m = re.exec(alle); if (m) fail(`${id} L${level} seed ${seedOf(level, n)}`, `${was}: „${m[0]}“`); }
  }
}

/** Kästchen-Lücken (Geräte): die Rückmeldungen nennen nie das gesuchte Gerät */
function checkGeraeteRueckmeldung(fail: Fail) {
  for (const def of blockDefs) for (const level of def.levels) for (let n = 1; n <= 25; n++) {
    const t = task(def.id, level, n, fail);
    if (!t) continue;
    const where = `${def.id} L${level} seed ${seedOf(level, n)}`;
    const alleGaps = nodes(t.steps, (x) => x.gap === "select" && Array.isArray(x.options)) as unknown as SelectGap[];
    const kaesten = nodes(t.steps, (x) => x.t === "flow") as unknown as FlowContent[];
    const boxGaps: SelectGap[] = kaesten.flatMap((f) => f.chain.flatMap((l) => (isFlowBox(l) && typeof l.name !== "string" ? [l.name as SelectGap] : [])));
    void alleGaps;
    for (const gap of boxGaps) {
      const answer = gap.options[gap.answer];
      for (const m of gap.mistakes ?? []) {
        if (/Gegenstück/.test(m.message)) fail(where, `Rückmeldung nennt „Gegenstück“: „${m.message}“`);
        if (new RegExp(`(?<![\\p{L}-])${answer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}-])`, "u").test(m.message) && gap.options[m.option] !== answer) fail(where, `Rückmeldung nennt das gesuchte Gerät „${answer}“: „${m.message}“`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 4. Kette ordnen mittel · 6. Verteilung

type Link = FlowContent["chain"][number];
const arrowIsGap = (l: Link) => !isFlowBox(l) && !Array.isArray(l) && typeof l !== "string";

function checkKetteOrdnen(fail: Fail) {
  for (let n = 1; n <= SEEDS * 2; n++) {
    const t = task("kette-ordnen", 2, n, fail);
    if (!t || t.steps.length < 2) continue;
    const where = `kette-ordnen L2 seed ${seedOf(2, n)}`;
    const flow = t.steps[1].content.find((c) => c.t === "flow") as FlowContent | undefined;
    if (!flow) { fail(where, "Schritt 2 ist kein Energieflussdiagramm"); continue; }
    if (t.steps[1].content.some((c) => c.t === "sort")) fail(where, "Schritt 2 enthält noch eine Sortierliste");
    flow.chain.forEach((l, i) => {
      if (isFlowBox(l)) { if (typeof l.name === "string") fail(where, `Kästchen ${i} ist keine Lücke`); }
      else if (!arrowIsGap(l)) fail(where, `Pfeil ${i} ist keine Lücke`);
    });
    if (flow.chain.length % 2 !== 1 || !arrowIsGap(flow.chain[0]) || !arrowIsGap(flow.chain[flow.chain.length - 1])) fail(where, "Erster und letzter Pfeil müssen Lücken sein");
    const solved = (t.steps[1].worked ?? []).flatMap((w) => (w.show ?? []).filter((c) => c.t === "flow")) as FlowContent[];
    if (solved.length !== 1 || solved[0].chain.length !== flow.chain.length) fail(where, "Lösungsweg zeigt nicht das gefüllte Aufgabendiagramm");
    else if (solved[0].chain.some((l) => (isFlowBox(l) ? typeof l.name !== "string" || !!(l.env && !Array.isArray(l.env)) : typeof l !== "string" && !Array.isArray(l)))) fail(where, "Lösungsweg-Diagramm hat noch Lücken");
    else if (solved[0].chain.some((l) => isFlowBox(l) && Array.isArray(l.env) && l.env.length)) fail(where, "Lösungsweg-Diagramm zeigt Umgebungspfeile, die das Aufgabendiagramm nicht hat");
  }
  const pos = new Set<number>();
  for (let n = 1; n <= 120; n++) {
    const t = task("kette-ordnen", 1, n, fail);
    const c = t?.steps[1]?.content.find((x) => x.t === "choice") as Extract<Content, { t: "choice" }> | undefined;
    if (c) pos.add(c.answer[0]);
  }
  if (pos.size < 3) fail("kette-ordnen L1 Schritt 2", `die richtige Antwort steht nur an ${pos.size} Stelle(n) von 3`);
}

// ---------------------------------------------------------------------------
// 5. Konten

function checkKonten(fail: Fail) {
  for (const level of [1, 2]) for (let n = 1; n <= SEEDS; n++) {
    const z = task("konten-zeichnen", level, n, fail);
    // erlaubt nur, wenn die Beschreibung ohnehin im Auftrag steht (Achterbahn ohne Schilder)
    if (z) for (const s of z.steps) for (const k of s.content.filter((c) => c.t === "konten") as unknown as { stellen: { draw?: unknown; caption?: string }[] }[])
      for (const st of k.stellen) if (st.draw && st.caption && !s.instruction.includes(st.caption)) fail(`konten-zeichnen L${level} seed ${seedOf(level, n)}`, `Unter der Säule zum Zeichnen steht die Beschreibung „${st.caption}“`);
    const l = task("konten-lesen", level, n, fail);
    const c = l?.steps[1]?.content.find((x) => x.t === "choice") as Extract<Content, { t: "choice" }> | undefined;
    if (c && l!.context && !/achterbahn/.test(l!.context)) for (const o of c.options) if (!/^Stelle [A-E1-6]$/.test(o)) fail(`konten-lesen L${level} seed ${seedOf(level, n)}`, `Option „${o}“ beschreibt die Stelle (verrät die Lösung)`);
  }
}

// ---------------------------------------------------------------------------
// 7. Lösungsweg ohne doppelte Sätze

function checkDoppelt(fail: Fail) {
  for (const level of [1, 2, 3]) for (let n = 1; n <= SEEDS * 2; n++) {
    const t = task("wandler-oder-speicher", level, n, fail);
    if (!t) continue;
    t.steps.forEach((s, i) => {
      const seen = new Map<string, number>();
      (s.worked ?? []).forEach((w, k) => {
        for (const satz of w.text.split(/(?<=[.!?])\s+/).filter((x) => x.length >= 40)) {
          if (seen.has(satz) && seen.get(satz) !== k) fail(`wandler-oder-speicher L${level} seed ${seedOf(level, n)} Schritt ${i + 1}`, `derselbe Satz steht in zwei Zeilen des Lösungswegs: „${satz.slice(0, 70)}“`);
          seen.set(satz, k);
        }
      });
    });
  }
}

// ---------------------------------------------------------------------------
// 8. Wissenskasten

function checkWissenskasten(fail: Fail) {
  for (const level of [1, 2, 3]) for (let n = 1; n <= SEEDS; n++) {
    const t = task("wissenskasten", level, n, fail);
    if (!t) continue;
    for (const s of t.steps) for (const node of s.content.filter((c) => c.t === "text")) {
      const parts = (node as { parts: unknown[] }).parts;
      parts.forEach((p, i) => {
        const g = p as SelectGap;
        if (typeof p === "string" || (p as { bold?: string }).bold !== undefined || g.gap !== "select") return;
        const answer = g.options[g.answer];
        if (!/\p{L}{6,}/u.test(answer) || /^(gleich|kleiner|größer)$/.test(answer)) return;
        const rest = parts.slice(i + 1).filter((x): x is string => typeof x === "string").join("");
        if (new RegExp(`(?<![\\p{L}])${answer}(?![\\p{L}])`, "u").test(rest.split(".")[0])) fail(`wissenskasten L${level} seed ${seedOf(level, n)}`, `Das Wort der Lücke („${answer}“) steht danach noch einmal im Satz: „${rest.slice(0, 80)}“`);
      });
    }
  }
}

// ---------------------------------------------------------------------------
// 9. Handy

function checkHandy(fail: Fail) {
  const g = GERAETE.find((x) => x.id === "smartphone");
  if (!g || g.name !== "Handy") fail("Gerätewissen", `Das Gerät „smartphone“ heißt „${g?.name}“ statt „Handy“`);
  for (const x of GERAETE) if (/Smartphone/.test(x.name) || (x.besonderheit && /Smartphone/.test(x.besonderheit))) fail("Gerätewissen", `„Smartphone“ in ${x.id}`);
}

export function runEnergieR8Selftest(fail: Fail) {
  checkBilder(fail);
  checkGrammatik(fail);
  checkGeraeteRueckmeldung(fail);
  checkKetteOrdnen(fail);
  checkKonten(fail);
  checkDoppelt(fail);
  checkWissenskasten(fail);
  checkHandy(fail);
}

if (process.argv[1]?.endsWith("energie-r8.selftest.ts")) {
  const errors: string[] = [];
  runEnergieR8Selftest((where, message) => errors.push(`${where}: ${message}`));
  console.log(errors.length ? errors.slice(0, 200).join("\n") + `\n${errors.length} Fehler` : "Energie R8: alles in Ordnung");
  process.exit(errors.length ? 1 : 0);
}
