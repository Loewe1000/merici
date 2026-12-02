// Selbsttest der neuen Übungen zum Kapitel „Energie“ (energie-6-neu.ts), von selftest.ts aufgerufen:
//  wer-bin-ich:    Karten und Hinweise der erzeugten Aufgabe erfüllen die Regeln (erst alle drei Hinweise zusammen treffen genau ein Gerät, in beiden
//                  Lesarten; nach Hinweis 1 und 2 passen noch mindestens zwei Karten), Hinweisarten je Stufe, Bilder, Auflösung stimmt mit der Geräte-Tabelle
//  vorhersage:     nur die Vorhersage zählt nie (free), die Beobachtung wird gewertet (richtig = Simulation, falsche Wahl = Denkanstoß ohne Lösung, kein Korrekturschritt), die Simulation zeigt, was die Lösung sagt, Zeilen je Vorhersage, nie „Reibung“ in der
//                  Frage, Säulen der Stufe 3 passen zur Simulation und zur Summe
//  wer-hat-recht:  höchstens eine Aussage widerspricht dem Modell, Gründe, Alltagswörter nur in den Sprechblasen (die Sprachprüfung lässt genau
//                  diese Knoten aus, sonst nichts), mindestens 12 Aussagepaare je Stufe, Namen und Initialen variieren
//  alle:           gezielte Fehlerhinweise greifen und nehmen die Lösung nicht vorweg, Vielfalt der Aufgaben
import { checkGap, collectGaps, solutionInput, type AnyGap } from "./check";
import { blockDefs, books, locateBlock } from "./index";
import { generateTask } from "./blocks/registry";
import { createRng } from "./rng";
import { energiesAt } from "./physik/sims";
import { isBubble, energieSprachProblems } from "./energie.selftest";
import { FORBIDDEN } from "./blocks/energie-45-util";
import { BILD_NAMEN, GERAETE, SCHALL_UNKLAR, alleHinweise, umkehrpunkt, wagenFaellt, type Geraet, type Hinweis } from "./blocks/energie-6-neu";
import { FAELLE_1, FAELLE_2, FAELLE_3, FAELLE_BEIDE } from "./blocks/energie-6-recht-daten";
import { isFlowBox } from "./flow";
import { NO_ENERGY } from "./physik/energie";
import type { BewegungContent, Content, EnergyForm, FlowContent, KontenContent, Step, Task } from "./types";

type Fail = (where: string, message: string) => void;
type ChoiceNode = Extract<Content, { t: "choice" }>;
type TextNode = Extract<Content, { t: "text" }>;

export const NEUE_UEBUNGEN = ["wer-bin-ich", "vorhersage", "wer-hat-recht"] as const;

const seedOf = (level: number, n: number) => level * 1000 + n;
const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

function nodesOf<T extends Content>(root: unknown, name: T["t"], out: T[] = []): T[] {
  if (Array.isArray(root)) root.forEach((item) => nodesOf(item, name, out));
  else if (root && typeof root === "object") {
    if ((root as { t?: unknown }).t === name) out.push(root as T);
    Object.values(root).forEach((item) => nodesOf(item, name, out));
  }
  return out;
}
const strings = (node: unknown, out: string[] = []): string[] => {
  if (typeof node === "string") out.push(node);
  else if (Array.isArray(node)) node.forEach((item) => strings(item, out));
  else if (node && typeof node === "object") Object.values(node).forEach((item) => strings(item, out));
  return out;
};
const choiceOf = (step: Step): ChoiceNode | undefined => step.content.find((n): n is ChoiceNode => n.t === "choice");
const textOf = (node: TextNode) => node.parts.map((p) => (typeof p === "string" ? p : "bold" in p ? p.bold : "")).join("");

/** Texte: keine Gedankenstriche, nur typografische Anführungszeichen, Auftragssatz endet mit Punkt, kein „Dein …“ in der Anweisung */
function checkTexte(task: Task, where: string, fail: Fail) {
  for (const text of strings([task.intro, task.steps])) {
    if (/—|\s[–-]\s/.test(text)) fail(where, `Gedankenstrich in „${text.slice(0, 70)}“`);
    if (/"/.test(text) && !/^\/bilder\//.test(text)) fail(where, `gerades Anführungszeichen in „${text.slice(0, 70)}“`);
    if (/\s{2,}|\s[.,;:!?]/.test(text)) fail(where, `Leerzeichen/Satzzeichen in „${text.slice(0, 70)}“`);
  }
  task.steps.forEach((step, i) => {
    if (!/[.?!]$/.test(step.instruction.trim())) fail(`${where} Schritt ${i + 1}`, `Anweisung ohne Schlusszeichen: „${step.instruction}“`);
    if ((step.instruction.match(/[.!?]\s/g) ?? []).length > 0) fail(`${where} Schritt ${i + 1}`, `mehr als ein Auftragssatz: „${step.instruction}“`);
  });
}

/** Jeder angekündigte Fehler greift mit seiner Meldung (Auswahl und Säulen) und nimmt die Lösung nicht an */
function checkMistakes(task: Task, where: string, fail: Fail) {
  task.steps.forEach((step, index) => {
    const at = `${where} Schritt ${index + 1}`;
    for (const gap of collectGaps(step) as AnyGap[]) {
      if (!("gap" in gap) && gap.t === "choice") {
        if (new Set(gap.options).size !== gap.options.length) fail(at, `doppelte Optionen: ${gap.options.join(" | ")}`);
        if (gap.options.length < 2) fail(at, "weniger als zwei Optionen");
        if (gap.free) {
          gap.options.forEach((_, i) => { if (checkGap(gap, { kind: "choice", indices: [i] }).status !== "ok") fail(at, `Auswahl ohne Wertung: Option ${i} wird nicht angenommen`); });
          if (checkGap(gap, { kind: "choice", indices: [] }).status !== "empty") fail(at, "Auswahl ohne Wertung: leere Wahl muss „empty“ sein");
          continue;
        }
        for (const m of gap.mistakes ?? []) {
          // Mehrfachauswahl: eine Meldung an einer richtigen Option gilt, wenn sie vergessen wurde (alle anderen richtigen gewählt)
          const vergessen = !!gap.multiple && gap.answer.includes(m.option);
          const verdict = checkGap(gap, { kind: "choice", indices: vergessen ? gap.answer.filter((i) => i !== m.option) : [m.option] });
          if (gap.answer.includes(m.option) && !vergessen) fail(at, `Fehlerhinweis an der richtigen Option ${m.option}`);
          else if (vergessen && gap.answer.length === 1) fail(at, `Option ${m.option}: Rückmeldung zu einer vergessenen Karte, aber nur eine Karte ist richtig`);
          else if (verdict.status !== "error" || !(verdict as { message?: string }).message?.includes(m.message)) fail(at, `Option ${m.option}: Fehlerhinweis kommt nicht zurück`);
        }
      } else if ("gap" in gap && gap.gap === "konten") {
        for (const m of gap.mistakes ?? []) {
          const verdict = checkGap(gap, { kind: "konten", values: [...m.values] });
          if (verdict.status === "ok") fail(at, `Säulen ${m.values.join("/")}: angekündigter Fehler gilt als richtig`);
          else if (!(verdict as { message?: string }).message?.includes(m.message)) fail(at, `Säulen ${m.values.join("/")}: Fehlerhinweis kommt nicht zurück`);
        }
      }
    }
  });
}

// ---------------------------------------------------------------------------
// wer-bin-ich

const GERAETE_NACH_NAME = new Map(GERAETE.map((g) => [g.name, g]));

function arrowSet(link: FlowContent["chain"][number] | undefined): EnergyForm[] | null {
  if (link === undefined || isFlowBox(link)) return null;
  const list = Array.isArray(link) ? link : [link];
  return list.every((a) => typeof a === "string") ? (list as EnergyForm[]) : null;
}

/**
 * Alltags-Hinweise (Ort, Aussehen, Gegenstand) sind keine Physik: Jeder Hinweis muss Energie nennen (aufnehmen, abgeben, speichern, nebenbei an die Umgebung).
 * Gibt das gefundene Alltagswort zurück, sonst null.
 */
export function alltagsHinweis(text: string): string | null {
  const ALLTAG = /(K(ü|ue)che|Bad(ezimmer)?\b|Wohnzimmer|Haust(ü|ue)r|Werkstatt|B(ü|ue)hne|Zelt|Stra(ß|ss)e|Kraftwerk|Geburtstag|Fahrr(ä|ae)der|\bdu (findest|brauchst|siehst)\b|Du (findest|brauchst|siehst)|sehe ich aus|Ich sehe|Farbe|Brot|Teig|Kleidung|Wäsche|Haare|Töpfe|Wasser|Schrauben|Menschen)/i;
  const hit = ALLTAG.exec(text);
  if (hit) return hit[0];
  if (!/(energie|Akku|Batterie)/i.test(text)) return "ohne Energie";
  return null;
}

function checkWerBinIch(level: number, seeds: number, fail: Fail) {
  const def = blockDefs.find((d) => d.id === "wer-bin-ich");
  if (!def) return;
  const known = alleHinweise();
  const targets: string[] = [];
  const keys = new Map<string, number>();
  const soll = level === 1 ? 4 : 6;
  for (let n = 1; n <= seeds; n++) {
    const where = `Neue Übung wer-bin-ich L${level} seed ${seedOf(level, n)}`;
    let task: Task;
    try { task = generateTask(def, level as 1, createRng(seedOf(level, n))); } catch (error) { fail(where, "Exception: " + (error as Error).message); continue; }
    checkMistakes(task, where, fail);
    checkTexte(task, where, fail);
    // drei Hinweise, bei Geräten ohne Nebenstrom (kein Umgebungs-Hinweis) nur zwei
    const m = task.steps.length;
    if (m !== 2 && m !== 3) { fail(where, `${m} Schritte statt 2 oder 3`); continue; }
    if (n <= 8) keys.set(task.key, (keys.get(task.key) ?? 0) + 1);
    // Hinweise: Schritt i zeigt genau i + 1 Hinweise, derselbe Text wie im letzten Schritt
    const hints: Hinweis[] = [];
    const lastLines = task.steps[m - 1].content.filter((c): c is TextNode => c.t === "text" && /^Hinweis \d/.test(textOf(c))).map(textOf);
    for (const l of lastLines) { const h = known.get(l.replace(/^Hinweis \d:\s*/, "").trim()); if (h) hints.push(h); else fail(where, `unbekannter Hinweis: „${l}“`); }
    if (hints.length !== m) { fail(where, `${hints.length} Hinweise bei ${m} Schritten`); continue; }
    // Karten je Schritt
    const stepCards: Geraet[][] = [];
    let ok = true;
    task.steps.forEach((step, i) => {
      const lines = step.content.filter((c): c is TextNode => c.t === "text" && /^Hinweis \d/.test(textOf(c)));
      if (lines.length !== i + 1) fail(where, `Schritt ${i + 1} zeigt ${lines.length} Hinweise statt ${i + 1}`);
      lines.forEach((l, k) => { if (textOf(l) !== lastLines[k]) fail(where, `Schritt ${i + 1}: Hinweis ${k + 1} weicht vom letzten Schritt ab`); });
      const node = choiceOf(step);
      if (!node) { fail(where, `Schritt ${i + 1}: keine Auswahl`); ok = false; return; }
      if (node.free) fail(where, `Schritt ${i + 1}: Wertung fehlt (free)`);
      if (!!node.multiple !== (i < m - 1)) fail(where, `Schritt ${i + 1}: ${i < m - 1 ? "Mehrfachauswahl" : "Einfachauswahl"} erwartet`);
      const cards = node.options.map((name) => GERAETE_NACH_NAME.get(name));
      if (cards.some((c) => !c)) { fail(where, "Karte ohne Gerät in der Tabelle"); ok = false; return; }
      stepCards.push(cards as Geraet[]);
      if (!node.cards || node.cards.length !== node.options.length) fail(where, `Schritt ${i + 1}: Bildkarten fehlen`);
      (node.cards ?? []).forEach((card, c) => {
        if (card.t !== "image") { fail(where, `Karte ${c}: kein Bild`); return; }
        const id = card.src.replace(/^\/bilder\/(.+)\.webp$/, "$1");
        if (id === card.src || !(BILD_NAMEN as readonly string[]).includes(id)) fail(where, `Karte ${c}: Bild „${card.src}“ gibt es laut Absprache nicht`);
        if (!card.alt) fail(where, `Karte ${c}: Alternativtext fehlt`);
      });
      // nie eine Anzahl im Text (Aufgabe, Hinweise, Rückmeldungen)
      const alle = [step.instruction, step.hint, step.explanation, ...(node.mistakes ?? []).map((m) => m.message)].join(" ");
      if (/\b(eine|zwei|drei|vier|fünf|sechs|\d)\s+(Karte|Karten|Geräte)\b|\bnur (eine|zwei|drei) /i.test(alle)) fail(where, `Schritt ${i + 1}: Anzahl im Text: „${alle.slice(0, 120)}“`);
      // Lösungsweg: nur dieser Schritt (ein Hinweis; dazu, warum die ausgeschiedenen Karten nicht passen; im letzten Schritt dazu das Gerät)
      const worked = (step.worked ?? []).filter((w) => w.title !== "Warum die anderen nicht passen");
      if (worked.length !== (i === m - 1 ? 2 : 1)) fail(where, `Schritt ${i + 1}: Lösungsweg hat ${worked.length} Zeilen`);
      if (worked.some((w) => w.title !== `Hinweis ${i + 1}` && w.title !== "Das Gerät")) fail(where, `Schritt ${i + 1}: Lösungsweg nennt einen anderen Hinweis`);
    });
    if (!ok) continue;
    // Karten: Anzahl, Eindeutigkeit jeder Karte je Hinweis, schrumpfende Mengen, am Ende genau eine
    const alleKarten = stepCards[0];
    if (alleKarten.length !== soll) fail(where, `${alleKarten.length} Karten statt ${soll}`);
    if (new Set(alleKarten.map((g) => g.id)).size !== alleKarten.length) fail(where, "Karte doppelt");
    const mengen = hints.map((_, k0) => k0 + 1).map((k) => alleKarten.filter((g) => hints.slice(0, k).every((h) => h.exakt(g))));
    mengen.forEach((m, k) => {
      const rest = task.steps[k].content.find((c) => c.t === "choice") as ChoiceNode | undefined;
      const right = new Set(rest ? rest.answer.map((i) => rest.options[i]) : []);
      if (right.size !== m.length || m.some((g) => !right.has(g.name))) fail(where, `Schritt ${k + 1}: richtige Karten stimmen nicht mit den Hinweisen überein`);
      const hint = hints[k];
      // eindeutig: exakte und weite Lesart gleich
      for (const g of alleKarten) if (hint.exakt(g) !== hint.weit(g)) fail(where, `Karte ${g.name}: Hinweis ${k + 1} nicht eindeutig (exakt ≠ weit)`);
    });
    for (let k = 1; k < m; k++) if (!sameSet(stepCards[k].map((g) => g.id), mengen[k - 1].map((g) => g.id))) fail(where, `Schritt ${k + 1} zeigt nicht genau die Karten, die zu den Hinweisen 1 bis ${k} passen`);
    let davor = alleKarten.length;
    mengen.forEach((x) => { if (x.length >= davor) fail(where, `Mengen schrumpfen nicht: ${alleKarten.length}, ${mengen.map((y) => y.length).join(", ")}`); davor = x.length; });
    if (mengen[0].length < (m === 3 ? 3 : 2) || (m === 3 && mengen[1].length < 2)) fail(where, "Zu wenige Karten nach Hinweis 1 oder 2");
    if (mengen[m - 1].length !== 1) fail(where, `${mengen[m - 1].length} Karten passen zu allen Hinweisen statt einer`);
    const last = choiceOf(task.steps[m - 1])!;
    const target = stepCards[m - 1][last.answer[0]];
    targets.push(target.name);
    if (mengen[m - 1][0] !== target) fail(where, "Die richtige Karte im letzten Schritt ist nicht die, die zu allen Hinweisen passt");
    // zwei Hinweise nur, wenn das Gerät keinen Umgebungs-Hinweis haben kann
    if ((m === 2) !== !(target.umg.length > 0 && !SCHALL_UNKLAR.includes(target.id))) fail(where, `${target.name}: ${m} Hinweise, passt nicht zum Nebenstrom`);
    // Denkanstöße: Rückmeldung zu vergessenen und falsch gewählten Karten, nennt die Karte, nie das gesuchte Gerät als Lösung (Schritt 3)
    const nSteps = m;
    task.steps.forEach((step, i) => {
      const node = choiceOf(step)!;
      for (const m of node.mistakes ?? []) {
        const card = stepCards[i][m.option];
        const should = i < nSteps - 1 ? true : !node.answer.includes(m.option);
        if (!should) fail(where, `Schritt ${i + 1}: Rückmeldung zur richtigen Karte „${card.name}“`);
        if (!new RegExp(`(?<![\\p{L}-])${card.name}(?![\\p{L}-])`, "u").test(m.message)) fail(where, `Schritt ${i + 1}: Rückmeldung nennt die Karte „${card.name}“ nicht: „${m.message}“`);
        if (!/\?$/.test(m.message)) fail(where, `Schritt ${i + 1}: Rückmeldung ist kein Denkanstoß (Frage): „${m.message}“`);
        if (i === nSteps - 1 && m.message.includes(target.name)) fail(where, `Fehlerhinweis nennt das gesuchte Gerät: „${m.message}“`);
        const vergessen = (m as { code?: string }).code === "wer.karte-vergessen";
        if (vergessen !== node.answer.includes(m.option)) fail(where, `Schritt ${i + 1}: Karte „${card.name}“ hat die falsche Rückmeldungsart`);
      }
      // jede Karte (richtig vergessen oder falsch gewählt) bekommt eine Rückmeldung
      const covered = new Set((node.mistakes ?? []).map((m) => m.option));
      if (i < nSteps - 1 ? covered.size !== node.options.length : covered.size !== node.options.length - 1) fail(where, `Schritt ${i + 1}: nicht jede Karte hat eine Rückmeldung`);
    });
    // Hinweisarten je Stufe
    const arts = hints.map((h) => h.art);
    if (new Set(arts).size !== m) fail(where, `Hinweisarten doppelt: ${arts.join(", ")}`);
    // alle Hinweise nennen Energie (aufnehmen, abgeben, speichern, nebenbei an die Umgebung); Eingang, Ziel und Umgebung bzw. Speicher
    const artsEin = arts.map((a) => (a === "speicher" && target.speicher ? "ein" : a));
    if (!sameSet(artsEin, target.umg.length && !SCHALL_UNKLAR.includes(target.id) ? ["ein", "ziel", "umg"] : ["ein", "ziel"])) fail(where, `nur Eingang, Ziel und Umgebung (ohne Nebenstrom nur Eingang und Ziel) (${arts.join(", ")})`);
    for (const h of hints) {
      if (/keine Energie in die Umgebung/.test(h.text)) fail(where, `schiefer Umgebungs-Hinweis: „${h.text}“`);
      if (h.art === "ziel" && !/^(Mein einziges Ziel ist|Meine Ziele sind) /.test(h.text)) fail(where, `Ziel-Hinweis ohne „Mein einziges Ziel …“ / „Meine Ziele …“: „${h.text}“`);
      if (h.art === "umg" && !target.umg.length) fail(where, "Umgebungs-Hinweis bei einem Gerät ohne Nebenstrom");
      if (/nimmt chemische Energie auf|Ich nehme chemische Energie auf/.test(h.text) && target.speicher) fail(where, `${target.name}: Hinweis „chemische Energie aufnehmen“ statt ${target.speicher}`);
    }
    // keine Raumbilder mehr: kein Ort-Hinweis
    task.steps.forEach((step, i) => { if (step.content.some((c) => c.t === "image")) fail(where, `Schritt ${i + 1}: Bild bei den Hinweisen (Alltags-Hinweis?)`); });
    for (const h of hints) { const bad = alltagsHinweis(h.text); if (bad) fail(where, `Alltags-Hinweis statt Energie-Hinweis („${bad}“): „${h.text}“`); }
    // Auflösung: Flussdiagramm passt zur Tabelle
    const flows = nodesOf<Extract<Content, { t: "flow" }>>(task.steps[m - 1].worked, "flow");
    if (flows.length !== 1) { fail(where, `${flows.length} Flussdiagramme in der Auflösung`); continue; }
    const chain = flows[0].chain;
    const first = arrowSet(chain[0]), lastForms = arrowSet(chain[chain.length - 1]);
    if (!first || !sameSet(first, [target.ein])) fail(where, `Fluss beginnt mit ${first?.join("+")} statt ${target.ein}`);
    if (!lastForms || !sameSet(lastForms, target.ziel)) fail(where, `Fluss endet mit ${lastForms?.join("+")} statt ${target.ziel.join("+")}`);
    const env = new Set<string>();
    for (const link of chain) if (isFlowBox(link) && Array.isArray(link.env)) link.env.forEach((f) => env.add(f));
    if (!sameSet([...env], target.umg)) fail(where, `Fluss: Umgebung ${[...env].join("+") || "keine"} statt ${target.umg.join("+") || "keine"}`);
    if (["Gong", "Glocke", "Türklingel"].includes(target.name) && env.size) fail(where, `${target.name} hat nie einen Pfeil an die Umgebung`);
    if (!/alle Hinweise genau gelesen/.test(task.steps[m - 1].explanation)) fail(where, "letzter Schritt: Lob „Du hast alle Hinweise genau gelesen“ fehlt");
  }
  // Vielfalt
  for (const [key, count] of keys) if (count > 1) fail(`Neue Übung wer-bin-ich L${level}`, `dieselbe Aufgabe (${key}) ${count}× in den Startwerten 1…8`);
  // Stufe 3: Geräte mit Umgebungs-Hinweis brauchen mehrere ähnliche Karten, ohne Kurbeltaschenlampe und Fahrraddynamo (Schall nicht ableitbar) gehen weniger Geräte
  if (new Set(targets).size < (level === 3 ? 6 : 8)) fail(`Neue Übung wer-bin-ich L${level}`, `nur ${new Set(targets).size} verschiedene gesuchte Geräte in ${seeds} Aufgaben`);
  const per = new Map<string, number>();
  targets.forEach((t) => per.set(t, (per.get(t) ?? 0) + 1));
  for (const [t, c] of per) if (c > Math.ceil(seeds * 0.3)) fail(`Neue Übung wer-bin-ich L${level}`, `${t} ${c}× von ${seeds}`);
}

// ---------------------------------------------------------------------------
// vorhersage

const STAND: Record<string, string> = { skatepark: "C", pendel: "C", flummi: "3" };

function checkVorhersage(level: number, seeds: number, fail: Fail) {
  const def = blockDefs.find((d) => d.id === "vorhersage");
  if (!def) return;
  const keys = new Map<string, number>();
  const all = new Set<string>();
  const contexts = new Set<string>();
  for (let n = 1; n <= seeds; n++) {
    const where = `Neue Übung vorhersage L${level} seed ${seedOf(level, n)}`;
    let task: Task;
    try { task = generateTask(def, level as 1, createRng(seedOf(level, n))); } catch (error) { fail(where, "Exception: " + (error as Error).message); continue; }
    checkMistakes(task, where, fail);
    checkTexte(task, where, fail);
    if (n <= 8) keys.set(task.key, (keys.get(task.key) ?? 0) + 1);
    all.add(task.key);
    contexts.add(task.context ?? "");
    const [s0, s1, ...rest] = task.steps;
    // bedingte Schritte: nur die Erklärungen (showIf auf Schritt 1); den Korrekturschritt „Schau noch einmal genau hin“ gibt es nicht mehr
    const korrektur = rest.filter((v) => v.showIf?.step === 1);
    const variants = rest.filter((v) => v.showIf?.step !== 1);
    const predict = choiceOf(s0), watch = choiceOf(s1);
    if (!predict?.free) { fail(where, "Die Vorhersage muss ohne Wertung sein (free)"); continue; }
    if (!watch || watch.free) { fail(where, "Die Beobachtung muss gewertet werden (nicht free)"); continue; }
    if (watch.multiple) fail(where, "Beobachtung: Einfachauswahl erwartet");
    if (predict.options.join("|") !== watch.options.join("|")) fail(where, "Vorhersage und Beobachtung haben verschiedene Optionen");
    if (korrektur.length || task.steps.some((v) => v.instruction === "Schau noch einmal genau hin.")) fail(where, "Es darf keinen Korrekturschritt „Schau noch einmal genau hin“ geben");
    // Fehlversuch: jede falsche Wahl bekommt einen Denkanstoß ohne Lösung (Simulation noch einmal abspielen, wohin schauen), nie das Ergebnis
    watch.options.forEach((option, i) => {
      if (watch.answer.includes(i)) return;
      const m = (watch.mistakes ?? []).find((x) => x.option === i);
      if (!m) { fail(where, `Beobachtung: falsche Wahl „${option}“ ohne Rückmeldung`); return; }
      if (!/^Spiel die Simulation noch einmal ab und (achte|schau)/.test(m.message)) fail(where, `Beobachtung: Rückmeldung ist kein Denkanstoß: „${m.message}“`);
      for (const o of watch.options) if (new RegExp(`(?<![\\p{L}])${o}(?![\\p{L}])`, "u").test(m.message)) fail(where, `Beobachtung: Rückmeldung nennt ein Ergebnis („${o}“): „${m.message}“`);
    });
    const scene = nodesOf<BewegungContent>(s0.content, "bewegung")[0], scene1 = nodesOf<BewegungContent>(s1.content, "bewegung")[0];
    if (!scene || !scene1) { fail(where, "Szene fehlt in Schritt 1 oder 2"); continue; }
    if (!scene.noPlay) fail(where, "Schritt 1: die Szene darf vor der Vorhersage nicht abspielbar sein (noPlay)");
    if (scene1.noPlay) fail(where, "Schritt 2: die Szene muss abspielbar sein");
    if (variants.length !== predict.options.length) fail(where, `${variants.length} Folgeschritte statt ${predict.options.length} (je Vorhersage einer)`);
    // wahr: aus der Zeile „Es war: …“
    const lines = variants.map((v) => v.content.filter((c): c is TextNode => c.t === "text").map(textOf).join(" "));
    const was = new Set(lines.map((l) => /Es war: ([^.]+)\./.exec(l)?.[1]));
    if (was.size !== 1) { fail(where, "die Folgeschritte nennen verschiedene Ergebnisse"); continue; }
    const wahr = [...was][0] as string;
    if (watch.options[watch.answer[0]] !== wahr) fail(where, "Beobachtung: eingetragene Antwort ist nicht das Ergebnis");
    variants.forEach((v, i) => {
      const at = `${where} Folgeschritt ${i + 1}`;
      if (!v.showIf || v.showIf.step !== 0 || (v.showIf.gap ?? 0) !== 0 || !sameSet(v.showIf.equals.map(String), [String(i)])) fail(at, `showIf falsch: ${JSON.stringify(v.showIf)}`);
      const expected = `Du hast gedacht: ${predict.options[i]}. Es war: ${wahr}.`;
      if (!lines[i].startsWith(expected)) fail(at, `Zeile „${expected}“ fehlt`);
      if ((predict.options[i] !== wahr) !== lines[i].includes("Überraschend, oder? Genau dafür beobachten wir.")) fail(at, "„Überraschend“ nur bei falscher Vorhersage");
      for (const g of collectGaps(v) as AnyGap[]) if (!("gap" in g) && g.t === "choice" && g.free) fail(at, "die Erklärung wird gewertet, nicht ohne Wertung");
      if (!collectGaps(v).length) fail(at, "gewerteter Schritt ohne Lücke");
    });
    // Frage ohne das Wort „Reibung“ (in Fragen, Anweisungen, Zeilen), nur in den Antworten der Erklärung
    for (const step of task.steps) {
      const prompt = [step.instruction, ...step.content.filter((c): c is TextNode => c.t === "text").map(textOf)].join(" ");
      if (/Reibung/i.test(prompt)) fail(where, `„Reibung“ in der Frage: „${prompt.slice(0, 80)}“`);
    }
    // Physik: Die Simulation zeigt, was die Lösung sagt
    const opts = { friction: !!scene.friction, ...(scene.startHeight !== undefined ? { startHeight: scene.startHeight } : {}) };
    const question = s0.content.filter((c): c is TextNode => c.t === "text").map(textOf).join(" ");
    if (scene.scene === "achterbahn") {
      const faellt = wagenFaellt(scene.startHeight ?? 8);
      if (wahr !== (faellt ? "nein" : "ja")) fail(where, `Achterbahn Start ${scene.startHeight}: Simulation ${faellt ? "fällt" : "schafft es"}, Lösung „${wahr}“`);
      if (opts.friction) fail(where, "Achterbahn nie mit Reibung (nach dem ersten Durchlauf fällt der Wagen)");
    } else if (/Wie viel Bewegungsenergie/.test(question)) {
      const bottom = energiesAt(scene.scene, STAND[scene.scene], opts);
      const h = scene.startHeight ?? 8;
      const real = !bottom ? "?" : Math.abs((bottom.B ?? 0) - h) < 0.15 ? "genauso viel" : (bottom.B ?? 0) < h ? "weniger" : "mehr";
      if (wahr !== real) fail(where, `Bewegungsenergie unten: Simulation „${real}“, Lösung „${wahr}“`);
      if (!scene.showKonten) fail(where, "Frage nach der Bewegungsenergie: die Säulen müssen mitlaufen (showKonten)");
    } else {
      const top = umkehrpunkt(scene.scene, opts);
      const h = scene.startHeight ?? 8;
      const real = !top ? "?" : Math.abs(top.hoehe - h) < 0.15 ? "genauso hoch" : top.hoehe < h ? "niedriger" : "höher";
      if (wahr !== real) fail(where, `${scene.scene} Start ${h}${opts.friction ? " mit Reibung" : ""}: Simulation „${real}“, Lösung „${wahr}“`);
    }
    if (level < 3 && opts.friction) fail(where, "Stufe 1 und 2 ohne „wie in echt“");
    if (level < 3) {
      for (const v of variants) {
        const c = choiceOf(v);
        if (!c || c.free || c.options.length !== 3 || c.answer.length !== 1) fail(where, "Erklärung: Auswahl aus drei Sätzen mit genau einer richtigen Antwort erwartet");
        if (c && (c.mistakes?.length ?? 0) !== 2) fail(where, "Erklärung: beide Irrtümer brauchen eine Rückmeldung");
        // die richtige Erklärung verrät sich nicht durch ihre Länge: alle drei Sätze ähnlich lang
        if (c) {
          const lengths = c.options.map((o) => o.length);
          if (Math.max(...lengths) / Math.min(...lengths) > 1.3) fail(where, `Erklärung: Sätze sehr unterschiedlich lang (${lengths.join(", ")})`);
          if (lengths[c.answer[0]] > Math.max(...lengths.filter((_, i) => i !== c.answer[0])) * 1.15) fail(where, "Erklärung: die richtige Antwort ist deutlich die längste");
        }
      }
    } else {
      // Stufe 3: Säulen an zwei Stellen, Summe = Starthöhe, Werte passen zur Simulation (auf halbe Kästchen gerundet)
      const h = scene.startHeight ?? 8;
      for (const v of variants) {
        const konten = nodesOf<KontenContent>(v.content, "konten")[0];
        if (!konten) { fail(where, "Stufe 3: Energiekonten fehlen"); continue; }
        const draws = konten.stellen.filter((s) => s.draw);
        if (draws.length !== 2) fail(where, `Stufe 3: ${draws.length} Stellen zum Zeichnen statt 2`);
        konten.stellen.forEach((s) => {
          const values = s.draw ? s.draw.answer : konten.accounts!.map((id) => s.values?.[id] ?? 0);
          const sum = values.reduce((a, b) => a + b, 0);
          if (Math.abs(sum - h) > 1e-9) fail(where, `Stufe 3: Summe ${sum} statt Starthöhe ${h}`);
          if (s.draw && s.draw.answer.some((x) => Math.abs(x * 2 - Math.round(x * 2)) > 1e-9)) fail(where, "Stufe 3: nur ganze und halbe Kästchen");
          if (s.draw && opts.friction && s.draw.snap !== 0.5) fail(where, "Stufe 3 mit Reibung: Rastung 0,5");
        });
        const accounts = konten.accounts!;
        const bottom = scene.scene === "achterbahn" ? energiesAt("achterbahn", "B", opts) : energiesAt(scene.scene, STAND[scene.scene], opts);
        const topE = scene.scene === "achterbahn" ? energiesAt("achterbahn", "C", opts) : (() => { const t = umkehrpunkt(scene.scene, opts); return t ? { H: t.hoehe, B: t.bewegung } : null; })();
        const check = (name: string, drawn: number[] | undefined, real: Partial<Record<string, number>> | null) => {
          if (!drawn || !real) { fail(where, `${name}: Simulation liefert keinen Wert`); return; }
          accounts.forEach((id, i) => { if (id !== "T" && Math.abs(drawn[i] - (real[id] ?? 0)) > 0.51) fail(where, `${name}: ${id} gezeichnet ${drawn[i]}, Simulation ${(real[id] ?? 0).toFixed(2)}`); });
        };
        check("Stelle 2", draws[0]?.draw?.answer, bottom);
        check("Stelle 3", draws[1]?.draw?.answer, topE);
        if (opts.friction && !accounts.includes("T")) fail(where, "mit „wie in echt“ fehlt das Konto T");
        if (!opts.friction && accounts.includes("T")) fail(where, "ohne „wie in echt“ gibt es kein Konto T");
      }
    }
  }
  for (const [key, count] of keys) if (count > 1) fail(`Neue Übung vorhersage L${level}`, `dieselbe Aufgabe (${key}) ${count}× in den Startwerten 1…8`);
  if (all.size < seeds * 0.6) fail(`Neue Übung vorhersage L${level}`, `nur ${all.size} verschiedene Aufgaben in ${seeds}`);
  if (contexts.size < 3) fail(`Neue Übung vorhersage L${level}`, `nur ${contexts.size} verschiedene Szenen`);
}

// ---------------------------------------------------------------------------
// wer-hat-recht

function checkWerHatRecht(level: number, seeds: number, fail: Fail) {
  const def = blockDefs.find((d) => d.id === "wer-hat-recht");
  if (!def) return;
  const bank = level === 1 ? FAELLE_1 : level === 2 ? FAELLE_2 : FAELLE_3;
  const pairs = bank.length + (level === 3 ? FAELLE_BEIDE.length : 0);
  if (pairs < 12) fail(`Neue Übung wer-hat-recht L${level}`, `nur ${pairs} Aussagepaare (mindestens 12)`);
  const nameKeys = new Set<string>();
  const themen = new Set<string>();
  let beide = 0, einer = 0;
  for (let n = 1; n <= seeds; n++) {
    const where = `Neue Übung wer-hat-recht L${level} seed ${seedOf(level, n)}`;
    let task: Task;
    try { task = generateTask(def, level as 1, createRng(seedOf(level, n))); } catch (error) { fail(where, "Exception: " + (error as Error).message); continue; }
    checkMistakes(task, where, fail);
    checkTexte(task, where, fail);
    themen.add(task.context ?? "");
    if (task.steps.length !== 2) { fail(where, `${task.steps.length} Schritte statt 2`); continue; }
    const [s0, s1] = task.steps;
    const bubbles = s0.content.filter((c): c is TextNode => c.t === "text" && !!c.bubble);
    if (bubbles.length !== 2) { fail(where, `${bubbles.length} Sprechblasen statt 2`); continue; }
    if (s1.content.some(isBubble) || s1.content.some((c) => c.t === "text" && c.bubble)) fail(where, "Schritt 2 darf keine Sprechblase haben");
    const nameOf = (b: TextNode) => (b.parts[0] as { bold: string }).bold.replace(/:$/, "");
    const [nameA, nameB] = bubbles.map(nameOf);
    if (nameA === nameB || nameA[0] === nameB[0]) fail(where, `Namen/Initialen nicht verschieden: ${nameA}, ${nameB}`);
    nameKeys.add([nameA, nameB].sort().join("+"));
    const answer = choiceOf(s0)!;
    const sayA = textOf(bubbles[0]).slice(nameA.length + 1).trim(), sayB = textOf(bubbles[1]).slice(nameB.length + 1).trim();
    const faelle = [...bank, ...(level === 3 ? FAELLE_BEIDE : [])];
    const isBoth = answer.options.length === 3 && answer.answer[0] === 2;
    if (answer.options.length !== (level === 3 ? 3 : 2)) fail(where, `${answer.options.length} Antwortmöglichkeiten`);
    if (isBoth) {
      beide++;
      const fall = FAELLE_BEIDE.find((f) => [f.a, f.b].includes(sayA) && [f.a, f.b].includes(sayB));
      if (!fall) fail(where, "Beide-recht-Aufgabe: Aussagen nicht aus der Liste der richtigen Aussagenpaare");
      else if (strings([s0.worked, s0.explanation, s0.hint]).join(" ").includes(fall.fix)) fail(where, "Schritt 1 verrät die Zusammenfassung von Schritt 2");
    } else {
      einer++;
      const fall = bank.find((f) => (f.falsch === sayA && f.ok === sayB) || (f.falsch === sayB && f.ok === sayA));
      if (!fall) { fail(where, "keine Aussagenpaar der Liste (genau eine falsche, eine richtige)"); continue; }
      const rightName = fall.ok === sayA ? nameA : nameB;
      const richtigText = level === 1 ? `${rightName} benutzt die Fachsprache richtig` : `${rightName} hat recht`;
      if (level === 1 && !/Fachsprache/.test(s0.instruction)) fail(where, `Stufe 1: Die Anweisung nennt die Fachsprache nicht: „${s0.instruction}“`);
      if (answer.options[answer.answer[0]] !== richtigText) fail(where, `richtige Antwort ist „${answer.options[answer.answer[0]]}“, richtig ist ${rightName}`);
      // Die falsche Aussage wird erst im Lösungsweg des zweiten Schritts richtiggestellt (fett); Schritt 1 verrät sie nicht
      const worked = strings(s1.worked).join(" ");
      if (!worked.includes(fall.fix) || !/\*\*[^*]+\*\*/.test(fall.fix)) fail(where, "Lösung (Schritt 2): richtiggestellte Fassung fehlt oder ist nicht fett");
      const first = strings([s0.worked, s0.explanation, s0.hint]).join(" ");
      if (first.includes(fall.fix) || first.includes(fall.grund[0])) fail(where, "Schritt 1 verrät die Richtigstellung oder den Grund von Schritt 2");
      // Der Rückmeldung beim Fehlversuch nennt keinen Namen (bei zwei Möglichkeiten wäre sonst die Lösung verraten)
      for (const m of answer.mistakes ?? []) if (m.message.includes(nameA) || m.message.includes(nameB)) fail(where, `Rückmeldung nennt einen Namen: „${m.message}“`);
    }
    void faelle;
    // Grund-Frage erst im zweiten Schritt, drei Antworten, genau eine richtig
    const reason = choiceOf(s1);
    if (!reason || reason.options.length !== 3 || reason.answer.length !== 1 || reason.multiple) fail(where, "Grund-Frage: drei Antworten, genau eine richtig");
    if (strings(s0.content.filter((c) => c.t === "choice")).some((x) => /Grund|warum/i.test(x))) fail(where, "Schritt 1 stellt schon die Grund-Frage");
    // Alltagswörter nur in den Sprechblasen
    for (const problem of energieSprachProblems(task)) fail(where, problem);
    const outside = strings(JSON.parse(JSON.stringify([task.intro, task.steps], (_key, value) => (isBubble(value) ? null : value))));
    const bad = outside.find((t) => FORBIDDEN.test(t));
    if (bad) fail(where, `Alltagswort außerhalb der Sprechblasen: „${bad.slice(0, 80)}“`);
  }
  if (nameKeys.size < Math.min(8, seeds / 3)) fail(`Neue Übung wer-hat-recht L${level}`, `nur ${nameKeys.size} verschiedene Namenspaare in ${seeds} Aufgaben`);
  if (themen.size < Math.min(10, pairs - 2)) fail(`Neue Übung wer-hat-recht L${level}`, `nur ${themen.size} verschiedene Themen in ${seeds} Aufgaben`);
  if (level === 3 && (beide < 2 || einer < 2)) fail("Neue Übung wer-hat-recht L3", `„beide“ ${beide}×, „einer“ ${einer}× in ${seeds} Aufgaben (beides soll vorkommen)`);
}

/** Die richtige Antwort verrät sich nicht durch die Länge: alle drei Gründe ähnlich lang (höchstens ein Drittel Unterschied) */
function checkGrundLaengen(grund: readonly string[], where: string, fail: Fail) {
  const len = grund.map((g) => g.length);
  if (Math.max(...len) > Math.min(...len) * 1.35) fail(where, `Gründe sehr verschieden lang (${len.join("/")} Zeichen): die längste fällt auf`);
}

// Eine falsche Begründung (Irrtum) darf nicht einfach die falsche Aussage der Person noch einmal sagen: Sie muss eine eigene, plausible
// Fehlvorstellung sein. Prüfung: Die Inhaltswörter der falschen Aussage kommen fast alle in der Option vor, und die Option nennt keine
// weitere Energieart (sonst behauptet sie etwas Eigenes).
const REPEAT_STOP = new Set(["der", "die", "das", "den", "dem", "ein", "eine", "einer", "einen", "und", "ist", "sind", "hat", "weil", "nur", "auch", "aber", "sonst", "nicht", "kein", "keine", "wird", "wie", "mit", "aus", "von", "für", "sie", "ihr", "als", "dort", "noch", "erst", "dann", "gibt", "macht", "wenn", "dass", "mein", "meine"]);
const FORM_WORDS: [string, RegExp][] = [["therm", /thermi|wärme|warm|heiß/], ["strahl", /strahl|licht|leucht/], ["elekt", /elektr|strom/], ["chem", /chemi/], ["bewegung", /bewegung/], ["hoehe", /höhen|lage/], ["spann", /spann|dehn/], ["schall", /schall|klang|lärm/]];
const stemsOf = (t: string) => new Set(t.toLowerCase().replace(/glühlampe/g, "lampe").replace(/[^a-zäöüß ]/g, " ").split(/\s+/).filter((w) => w.length > 3 && !REPEAT_STOP.has(w)).map((w) => w.slice(0, 5)));
const formsOf = (t: string) => new Set(FORM_WORDS.filter(([, re]) => re.test(t.toLowerCase())).map(([k]) => k));
const VERNEINT = /\b(kein\w*|nichts|nie|nicht|ohne|gar)\b/i;
export function wiederholtAussage(falsch: string, option: string): boolean {
  const a = stemsOf(falsch), b = stemsOf(option);
  if (a.size < 3) return false;
  for (const w of a) if (!b.has(w)) return false; // alle Inhaltswörter der falschen Aussage kommen vor
  const fa = formsOf(falsch);
  for (const f of formsOf(option)) if (!fa.has(f)) return false; // keine weitere Energieart: sonst behauptet die Option etwas Eigenes
  const ohneFloskel = (t: string) => t.replace(/sonst \w+ kein\w*/gi, "nur").replace(/aus dem nichts/gi, "neu"); // „sonst geht keine …“ heißt „nur“; „aus dem Nichts“ heißt „neu“
  if (VERNEINT.test(ohneFloskel(falsch)) !== VERNEINT.test(ohneFloskel(option))) return false; // Verneinung dreht die Aussage
  if (/\bnur\b/i.test(falsch) && /\bauch\b/i.test(option)) return false;
  return true;
}

/** Eigenprüfung der Eigenprüfung: früher vorhandene Wiederholungen werden erkannt, echte Fehlvorstellungen nicht */
function checkWiederholung(fail: Fail) {
  const soll: [string, string, boolean][] = [
    ["Die Glühlampe macht aus elektrischer Energie nur Licht.", "Die Lampe macht aus elektrischer Energie Licht, und sonst geht keine Energie ab.", true],
    ["Die Solarzelle erzeugt Energie.", "Die Solarzelle erzeugt Energie aus dem Nichts, sobald die Sonne scheint.", true],
    ["Die Glühlampe macht aus elektrischer Energie nur Licht.", "Die Lampe macht aus elektrischer Energie nur thermische Energie und kein Licht.", false],
    ["Die Solarzelle erzeugt Energie.", "Die Solarzelle speichert das Sonnenlicht und gibt es später als Strom ab.", false],
  ];
  for (const [falsch, option, erwartet] of soll) if (wiederholtAussage(falsch, option) !== erwartet) fail("Wer hat recht? Eigenprüfung Wiederholung", `„${option.slice(0, 60)}“ gegen „${falsch.slice(0, 40)}“: erwartet ${erwartet ? "erkannt" : "nicht erkannt"}`);
}

/** Die Daten selbst: Aussagen verschieden, Gründe verschieden, nur `falsch` darf Alltagswörter haben */
function checkDaten(fail: Fail) {
  const all = [...FAELLE_1.map((f) => ["1", f] as const), ...FAELLE_2.map((f) => ["2", f] as const), ...FAELLE_3.map((f) => ["3", f] as const)];
  const seen = new Set<string>();
  for (const [stufe, f] of all) {
    const where = `Wer hat recht? Stufe ${stufe} „${f.thema}“`;
    for (const t of [f.ok, f.falsch]) { if (seen.has(t)) fail(where, `Aussage doppelt: „${t}“`); seen.add(t); }
    if (f.ok === f.falsch) fail(where, "richtige und falsche Aussage gleich");
    if (!/\*\*[^*]+\*\*/.test(f.fix)) fail(where, "richtiggestellte Fassung ohne Fettdruck");
    if (new Set(f.grund).size !== 3) fail(where, "drei verschiedene Gründe erwartet");
    checkGrundLaengen(f.grund, where, fail);
    for (const t of [f.ok, f.fix, ...f.grund, ...f.irrtum, f.tipp]) if (FORBIDDEN.test(t)) fail(where, `Alltagswort außerhalb der Sprechblase: „${t.slice(0, 70)}“`);
    for (const t of [f.fix, ...f.grund, ...f.irrtum, f.tipp]) if (t.includes(f.falsch)) fail(where, "die falsche Aussage wird außerhalb der Sprechblase wiederholt");
    // Schritt 2 („Warum stimmt die Aussage nicht?“): keine Option wiederholt die falsche Aussage selbst
    for (const t of f.grund.slice(1)) if (wiederholtAussage(f.falsch, t)) fail(where, `Option wiederholt die falsche Aussage: „${t.slice(0, 80)}“`);
  }
  checkWiederholung(fail);
  for (const f of FAELLE_BEIDE) {
    const where = `Wer hat recht? beide „${f.thema}“`;
    for (const t of [f.a, f.b]) { if (seen.has(t)) fail(where, `Aussage doppelt: „${t}“`); seen.add(t); }
    if (new Set(f.grund).size !== 3) fail(where, "drei verschiedene Gründe erwartet");
    checkGrundLaengen(f.grund, where, fail);
    for (const t of [f.a, f.b, f.fix, ...f.grund, ...f.irrtum, f.tipp]) if (FORBIDDEN.test(t)) fail(where, `Alltagswort in einer richtigen Aussage: „${t.slice(0, 70)}“`);
  }
}

// ---------------------------------------------------------------------------
// Sprechblasen nur in „Wer hat recht?“, Sprachfilter lässt genau sie aus
const JG7_KLASSENCHAT = new Set(["haus-verbrauch-fachsprache", "ladung-reiben", "strom-elektronenmodell", "kreis-elektronen-energie", "kreis-fachsprache", "stromst-reihe"]);

function checkSprachfilter(fail: Fail) {
  const bubble = { t: "text" as const, bubble: true, parts: ["Ben: Das ist Lichtenergie."] };
  const plain = { t: "text" as const, parts: ["Das ist Lichtenergie."] };
  const base = { blockId: "wer-hat-recht", hint: "Tipp", explanation: "Erklärung" };
  const inBubble = energieSprachProblems({ blockId: "wer-hat-recht", steps: [{ ...base, instruction: "Tippe an.", content: [bubble] }] });
  if (inBubble.length) fail("Sprachfilter", `Sprechblase wird beanstandet: ${inBubble[0]}`);
  const outside = energieSprachProblems({ blockId: "wer-hat-recht", steps: [{ ...base, instruction: "Tippe an.", content: [plain] }] });
  if (outside.length !== 1) fail("Sprachfilter", "Alltagswort im normalen Text wird nicht beanstandet");
  const inInstruction = energieSprachProblems({ blockId: "wer-hat-recht", steps: [{ ...base, instruction: "Tippe die Lichtenergie an.", content: [bubble] }] });
  if (inInstruction.length !== 1) fail("Sprachfilter", "Alltagswort in der Anweisung wird neben einer Sprechblase nicht beanstandet");
  const inHint = energieSprachProblems({ blockId: "wer-hat-recht", steps: [{ ...base, instruction: "Tippe an.", hint: "Das ist Wärmeenergie.", content: [bubble] }] });
  if (inHint.length !== 1) fail("Sprachfilter", "Alltagswort im Tipp wird neben einer Sprechblase nicht beanstandet");
  // Sprechblasen gibt es nur in den neuen Übungen (und im Klassenchat von Physik 5)
  for (const def of blockDefs) {
    if (def.id === "wer-hat-recht") continue;
    // Physik 5 nutzt den Klassenchat in mehreren Übungen (werHatRecht in blocks/phy5-kit.ts)
    if (locateBlock(def.id)?.book.grade === 5) continue;
    // Physik 7, Kapitel Joule bis Elektrik: Klassenchat (werHatRecht) in je einer Sprach- oder Elektronenmodell-Übung
    if (JG7_KLASSENCHAT.has(def.id)) continue;
    for (const level of def.levels) {
      for (let n = 1; n <= 2; n++) {
        let task: Task;
        try { task = generateTask(def, level, createRng(seedOf(level, n))); } catch { continue; }
        if (nodesOf<TextNode>([task.intro, task.steps], "text").some((node) => node.bubble)) fail(`Sprachfilter ${def.id}`, "Sprechblase außerhalb von „Wer hat recht?“");
      }
    }
  }
  void NO_ENERGY;
}

/** Eigenprüfung der Hinweise: Alle Hinweise nennen Energie; typische Alltags-Hinweise werden gemeldet (und die Prüfung meldet nichts Falsches) */
function checkAlltagsHinweise(fail: Fail) {
  // Der Umgebungs-Hinweis sagt „Sie ist nicht mein Ziel.“: Das stimmt nur, wenn kein Gerät dieselbe Energieart als Ziel und nebenbei abgibt
  for (const g of GERAETE) if (g.ziel.some((f) => g.umg.includes(f))) fail("wer-bin-ich Hinweise", `${g.name}: ${g.ziel.filter((f) => g.umg.includes(f)).join(", ")} ist Ziel und Nebenstrom`);
  for (const [text, h] of alleHinweise()) {
    const bad = alltagsHinweis(text);
    if (bad) fail("wer-bin-ich Hinweise", `Alltags-Hinweis („${bad}“): „${text}“ (${h.art})`);
  }
  for (const schlecht of ["Du findest mich in fast jeder Küche.", "Ich erwärme Brot.", "Ich sehe aus wie ein Kasten.", "Du brauchst mich beim Zelten.", "Ich bin rot und rund.", "Ich bewege Teig."]) {
    if (!alltagsHinweis(schlecht)) fail("wer-bin-ich Hinweise", `Eigenprüfung erkennt den Alltags-Hinweis nicht: „${schlecht}“`);
  }
  for (const gut of ["Ich nehme elektrische Energie auf.", "Mein einziges Ziel ist thermische Energie.", "Nebenbei strömt nur Schallenergie in die Umgebung.", "In mir steckt ein Akku."]) {
    if (alltagsHinweis(gut)) fail("wer-bin-ich Hinweise", `Eigenprüfung meldet einen Energie-Hinweis: „${gut}“`);
  }
}

export function runNeueUebungenSelftest(fail: Fail, seeds = 40) {
  const known = new Set<string>();
  for (const book of books) for (const chapter of book.chapters) for (const section of chapter.sections) for (const block of section.blocks) known.add(block.id);
  for (const id of NEUE_UEBUNGEN) {
    const def = blockDefs.find((d) => d.id === id);
    if (!def) { fail(`Neue Übung ${id}`, "Übung fehlt"); continue; }
    if (!known.has(id)) fail(`Neue Übung ${id}`, "Übung steht in keinem Buch des Katalogs");
    if (def.levels.length !== 3) fail(`Neue Übung ${id}`, "nicht alle drei Stufen");
  }
  checkDaten(fail);
  checkSprachfilter(fail);
  checkAlltagsHinweise(fail);
  for (const level of [1, 2, 3]) {
    checkWerBinIch(level, seeds, fail);
    checkVorhersage(level, seeds, fail);
    checkWerHatRecht(level, seeds, fail);
  }
  void solutionInput;
}
