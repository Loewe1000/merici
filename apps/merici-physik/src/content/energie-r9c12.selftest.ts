// Selbsttest zu den Regeln aus Kritikrunde 9 (Inhalt 1.1/1.2), von selftest.ts aufgerufen. Über viele Zufallsstarts geprüft:
//  1. Auswahlmenüs und Auswahlfragen (ab drei Optionen, eine richtige): Die richtige Option steht nicht in mehr als 60 % der Aufgaben an erster Stelle.
//  2. Auswahlfragen mit Sätzen (Gründe in „Wer hat recht?“): Die richtige Option ist in höchstens 50 % der Fälle die längste und in höchstens 70 % die kürzeste.
//  3. Wer bin ich: Jeder Fehler hat eine Zeile für den Lösungsweg, die die Karte nennt (nicht den Tipp-Text); der Lösungsweg erklärt die ausgeschiedenen
//     Karten (Föhn und Heizlüfter bei „einziges Ziel“); Kurbeltaschenlampe und Fahrraddynamo scheiden nie an einem Umgebungs-Hinweis aus.
//  4. Glühlampen-Tipp: nirgends „anfassen“ oder „Fasse …“ (Hand in die Nähe halten).
//  5. Nenne ein Gerät: Grammatik der Rückmeldungen („von chemischer“, nie „von chemische“), Akku bei der Wandler-Frage nicht als reiner Speicher,
//     die richtige Karte der Auswahl ist nie Geschirrspüler oder Waschmaschine.
import { blockDefs } from "./index";
import { generateTask } from "./blocks/registry";
import { createRng } from "./rng";
import { GERAETE, SCHWACHE_BEISPIELE, pruefeFrage, type Frage } from "./physik/geraete-wissen";
import { FRAGEN_STUFE_1_2, FRAGEN_STUFE_3 } from "./blocks/energie-8-nennen";
import { SCHALL_UNKLAR } from "./blocks/energie-6-neu";
import type { Task } from "./types";

type Fail = (where: string, message: string) => void;
const SEEDS = 120;
const seedOf = (level: number, n: number) => level * 1000 + n;

/** Übungen der Abschnitte 1.1 und 1.2 */
const BLOECKE = ["energiearten-erkennen", "je-desto", "wer-hat-recht", "wandler-oder-speicher", "welcher-wandler", "geraet-nennen", "speicher-energieart", "wer-bin-ich"];

function task(id: string, level: number, n: number, fail: Fail): Task | null {
  const def = blockDefs.find((d) => d.id === id);
  if (!def) return null;
  try { return generateTask(def, level as 1, createRng(seedOf(level, n))); } catch (error) { fail(`${id} L${level} seed ${seedOf(level, n)}`, "Exception: " + (error as Error).message); return null; }
}

/** alle Knoten (ohne keyAs-Fassungen, die nur den Fingerabdruck tragen) */
function nodes(value: unknown, pick: (n: Record<string, unknown>) => boolean, out: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (Array.isArray(value)) value.forEach((v) => nodes(v, pick, out));
  else if (value && typeof value === "object") {
    if (pick(value as Record<string, unknown>)) out.push(value as Record<string, unknown>);
    for (const [k, v] of Object.entries(value)) if (k !== "keyAs") nodes(v, pick, out);
  }
  return out;
}
function visibleStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => visibleStrings(v, out));
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) if (k !== "keyAs") visibleStrings(v, out);
  return out;
}

// ---------------------------------------------------------------------------
// 1 und 2. Stelle und Länge der richtigen Option

function checkOptionen(fail: Fail) {
  for (const id of BLOECKE) for (const level of [1, 2, 3]) {
    const gruppen = new Map<string, { n: number; erste: number }>();
    const saetze = new Map<string, { optionen: string[]; antwort: number }>();
    for (let n = 1; n <= SEEDS; n++) {
      const t = task(id, level, n, fail);
      if (!t) continue;
      t.steps.forEach((s, si) => {
        for (const node of nodes(s.content, (x) => (x.t === "choice" || x.gap === "select") && Array.isArray(x.options))) {
          const optionen = node.options as unknown[];
          const antwort = node.answer as number | number[];
          const richtig = Array.isArray(antwort) ? antwort : [antwort];
          if (optionen.length < 3 || richtig.length !== 1 || typeof optionen[0] !== "string") continue;
          const key = `Schritt ${si + 1} ${node.t === "choice" ? "Auswahl" : "Menü"} mit ${optionen.length}`;
          const g = gruppen.get(key) ?? { n: 0, erste: 0 };
          g.n++;
          if (richtig[0] === 0) g.erste++;
          gruppen.set(key, g);
          // ganze Sätze (Gründe): jede Fassung einmal zählen
          const texte = optionen as string[];
          if (texte.every((o) => o.length > 40 && !/ hat recht$/.test(o))) saetze.set(texte.slice().sort().join("§"), { optionen: texte, antwort: richtig[0] });
        }
      });
    }
    for (const [key, g] of gruppen) {
      if (g.n >= 20 && g.erste / g.n > 0.6) fail(`${id} L${level} ${key}`, `Die richtige Option steht in ${Math.round((100 * g.erste) / g.n)} % an erster Stelle`);
    }
    if (saetze.size >= 6) {
      let laengste = 0, kuerzeste = 0;
      for (const { optionen, antwort } of saetze.values()) {
        const l = optionen.map((o) => o.length);
        if (l[antwort] === Math.max(...l) && l.filter((x) => x === l[antwort]).length === 1) laengste++;
        if (l[antwort] === Math.min(...l) && l.filter((x) => x === l[antwort]).length === 1) kuerzeste++;
      }
      if (laengste / saetze.size > 0.5) fail(`${id} L${level}`, `Die richtige Begründung ist in ${laengste} von ${saetze.size} Fällen die längste`);
      if (kuerzeste / saetze.size > 0.7) fail(`${id} L${level}`, `Die richtige Begründung ist in ${kuerzeste} von ${saetze.size} Fällen die kürzeste`);
    }
  }
}

// ---------------------------------------------------------------------------
// 3. Wer bin ich

function checkWerBinIch(fail: Fail) {
  let ziele = 0;
  for (const level of [1, 2, 3]) for (let n = 1; n <= SEEDS; n++) {
    const t = task("wer-bin-ich", level, n, fail);
    if (!t) continue;
    const where = `wer-bin-ich L${level} seed ${seedOf(level, n)}`;
    const hinweise = visibleStrings(t.steps.map((s) => s.content)).join(" ");
    const mitUmg = /Nebenbei str/.test(hinweise);
    const ziel = /^wer: (.*)$/.exec(t.context ?? "")?.[1] ?? "";
    t.steps.forEach((s, si) => {
      for (const node of nodes(s.content, (x) => x.t === "choice")) {
        const optionen = node.options as string[];
        const fehler = (node.mistakes ?? []) as { option: number; message: string; short?: string }[];
        for (const m of fehler) {
          const name = optionen[m.option];
          if (!m.short) fail(where, `Schritt ${si + 1}: Fehler bei „${name}“ ohne Zeile für den Lösungsweg`);
          else if (!m.short.includes(name)) {
            // Schritt 3 (eine Karte): Die Zeile beginnt mit „Er/Sie/Es passt nicht“, den Namen setzt die Oberfläche davor
            if (!(node.multiple !== true && /^(Er|Sie|Es) passt nicht/.test(m.short))) fail(where, `Schritt ${si + 1}: Zeile zu „${name}“ nennt die Karte nicht: „${m.short.slice(0, 60)}“`);
          }
          if (m.short && m.short === m.message) fail(where, `Schritt ${si + 1}: Zeile für den Lösungsweg ist der Tipp-Text`);
        }
        // die Karten eines Schritts werden an den bis dahin gezeigten Hinweisen geprüft: kein Umgebungs-Hinweis darunter, wenn eine unklare Karte dabei ist
        const gezeigt = visibleStrings(s.content.filter((x) => (x as { t?: string }).t === "text")).join(" ");
        if (/Nebenbei str/.test(gezeigt) && optionen.some((o) => SCHALL_UNKLAR.includes(o.toLowerCase()))) fail(where, `Schritt ${si + 1}: Kurbeltaschenlampe oder Fahrraddynamo wird an einem Umgebungs-Hinweis geprüft`);
      }
      const lines = (s.worked ?? []).map((w) => `${w.title}: ${w.text}`).join(" ");
      if (/Warum die anderen nicht passen: .*(Föhn|Heizlüfter) sind .* die Ziele/.test(lines)) ziele++;
    });
    if (mitUmg && SCHALL_UNKLAR.includes(ziel.toLowerCase())) fail(where, `${ziel} ist gesucht und bekommt einen Umgebungs-Hinweis`);
    // Lösungsweg jedes Schritts erklärt die ausgeschiedenen Karten, ohne spätere Hinweise zu nennen
    t.steps.forEach((s, si) => {
      const lines = (s.worked ?? []).map((w) => `${w.title}: ${w.text}`).join(" ");
      for (let k = si + 2; k <= 3; k++) if (new RegExp(`Hinweis ${k}\\b`).test(lines)) fail(where, `Lösungsweg von Schritt ${si + 1} nennt Hinweis ${k}`);
    });
  }
  if (ziele === 0) fail("wer-bin-ich", "Kein Lösungsweg erklärt, warum Föhn oder Heizlüfter bei „einziges Ziel“ nicht passen (Stichprobe zu klein oder Erklärung fehlt)");
}

// ---------------------------------------------------------------------------
// 4. Kein Anfassen von Lampen

function checkAnfassen(fail: Fail) {
  for (const id of ["erwuenscht-oder-umgebung", "abknickende-pfeile", "wo-ist-die-energie", "wer-hat-recht", "energiearten-erkennen", "welcher-wandler"]) for (const level of [1, 2, 3]) for (let n = 1; n <= 60; n++) {
    const t = task(id, level, n, () => undefined);
    if (!t) continue;
    for (const s of visibleStrings([t.intro, t.steps])) {
      if (/Glühlampe|Lampe/.test(s) && /anfass|[Ff]asse? |berühr/.test(s)) fail(`${id} L${level} seed ${seedOf(level, n)}`, `Lampe wird angefasst: „${s.slice(0, 80)}“`);
    }
  }
}

// ---------------------------------------------------------------------------
// 5. Nenne ein Gerät

function checkNennen(fail: Fail) {
  const fragen: Frage[] = [...FRAGEN_STUFE_1_2, ...FRAGEN_STUFE_3];
  for (const frage of fragen) for (const g of GERAETE) {
    const text = pruefeFrage(frage, g.id).text;
    const falsch = /\b(von|mit|aus|bei|nach) (chemische|thermische|elektrische|mechanische) Energie/.exec(text);
    if (falsch) fail(`Gerätewissen ${g.id}`, `Fall: „${falsch[0]}“ in „${text}“`);
  }
  const akku = GERAETE.find((g) => g.id === "akku");
  for (const frage of fragen.filter((f) => f.art === "umwandlung")) {
    const p = akku ? pruefeFrage(frage, akku.id) : null;
    if (p && (p.hart || /kein Speicher|ums Speichern/.test(p.text) || !/wandelt/.test(p.text))) fail("Gerätewissen akku", `Akku bei der Wandler-Frage wird als reiner Speicher behandelt: „${p.text}“`);
  }
  for (const level of [1, 2, 3]) for (let n = 1; n <= SEEDS; n++) {
    const t = task("geraet-nennen", level, n, fail);
    if (!t) continue;
    for (const node of nodes(t.steps.map((s) => s.content), (x) => x.gap === "freitext")) {
      const liste = node.liste as { richtig: string[] };
      const karten = (node.auswahl as string[]).filter((k) => liste.richtig.includes(k));
      for (const k of karten) if (SCHWACHE_BEISPIELE.includes(k)) fail(`geraet-nennen L${level} seed ${seedOf(level, n)}`, `Die richtige Karte ist ${k}`);
    }
  }
}

export function runEnergieR9C12Selftest(fail: Fail) {
  checkOptionen(fail);
  checkWerBinIch(fail);
  checkAnfassen(fail);
  checkNennen(fail);
}

if (process.argv[1]?.endsWith("energie-r9c12.selftest.ts")) {
  const errors: string[] = [];
  runEnergieR9C12Selftest((where, message) => errors.push(`${where}: ${message}`));
  console.log(errors.length ? errors.slice(0, 200).join("\n") + `\n${errors.length} Fehler` : "Energie R9 (1.1/1.2): alles in Ordnung");
  process.exit(errors.length ? 1 : 0);
}
