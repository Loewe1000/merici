// Selbsttest der Physik-Darstellungen (von selftest.ts aufgerufen): Physik der Szenen gegen die Zahlen der Arbeitsblätter
// (MATERIAL-ENERGIE-7.md 3.8), Energieerhaltung, Prüfung der Konten-Säulen und Kästchenstreifen, Textfassungen,
// Fingerabdruck, Beispiele der Galerie und Fachsprache.
import { checkGap, collectGaps, solutionInput } from "./check";
import { taskKey } from "./blocks/registry";
import { bewegungText, kaestchenStripText, kontenText } from "./physik/physiktext";
import { createSim, energiesAt, energiesAtHalbe, sceneInfo, SCENE_IDS, visibleKonten, type SceneId, type SimOptions } from "./physik/sims";
import { kontenAusEnergien, kontenSumme, type KontenWerte } from "./physik/konten";
import { KAESTCHEN_FARBEN, kaestchenCount } from "./physik/kontencheck";
import { renderLimitsProblem } from "./workshop/limits";
import { GGFRA_SPECS, MESSREIHE_SPECS, PHYSIK_SAMPLE_SPECS } from "../ui/physikSamples";
import { messreihe } from "./physik/messreihe";
import { ggfra, ggfraErgebnis } from "./physik/ggfra";
import { formelToLatex, gleichungTex, latexToFormel } from "./physik/formelLatex";
import type { Content, CurveGap, GapInput, GroesseGap, KaestchenGap, KontenGap, Step, UmstellenGap } from "./types";

type Fail = (where: string, message: string) => void;

const lcg = (seed: number) => { let x = seed; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; };

/** Formelzeichen, die außerhalb von $…$ stehen (Zeichen gehören immer gesetzt und kursiv in eine Formel) */
const loseZeichen = (text: string, symbols: readonly string[]) => {
  const rest = text.replace(/\$[^$]*\$/g, " ");
  return symbols.filter((symbol) => new RegExp(`(?<![\\p{L}\\d_])${symbol.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\d_₀-₉])`, "u").test(rest));
};

/** Zahlen aus MATERIAL 3.8 (Aufgaben 2–8); Werte, die dort nicht stehen, fehlen */
const TABLE: { scene: SceneId; mark: string; options?: SimOptions & { pass?: number }; want: KontenWerte; note: string }[] = [
  ...(["A", "B", "C", "D", "E"] as const).map((m, i) => ({ scene: "skatepark" as const, mark: m, want: { H: [8, 4, 0, 4, 8][i], B: [0, 4, 8, 4, 0][i] }, note: `Skatepark ${m}` })),
  ...(["A", "B", "C", "D", "E"] as const).map((m, i) => ({ scene: "pendel" as const, mark: m, want: { H: [8, 4, 0, 4, 8][i], B: [0, 4, 8, 4, 0][i] }, note: `Fadenpendel ${m}` })),
  ...(["flummi", "trampolin"] as const).flatMap((scene) => ["1", "2", "3", "4", "5", "6"].map((m, i) => ({ scene, mark: m, want: { H: [8, 4, 0, 0, 4, 8][i], B: [0, 4, 8, 0, 4, 0][i], S: [0, 0, 0, 8, 0, 0][i] }, note: `${scene} ${m}` }))),
  ...["1", "2", "3", "4", "5"].map((m, i) => ({ scene: "federpendel" as const, mark: m, want: { H: [8, 4, 0, 4, 8][i], B: [0, 2, 0, 2, 0][i], S: [0, 2, 8, 2, 0][i] }, note: `Federpendel ${m}` })),
  { scene: "achterbahn", mark: "A", want: { H: 8, B: 0 }, note: "Achterbahn A (Start 8)" },
  { scene: "achterbahn", mark: "C", want: { H: 4, B: 4 }, note: "Achterbahn C oben im Looping (Start 8)" },
  { scene: "achterbahn", mark: "C", options: { startHeight: 5 }, want: { H: 4, B: 1 }, note: "Achterbahn C bei Starthöhe 5: 1 Kästchen Bewegungsenergie oben" },
  { scene: "kugelbahn", mark: "A", want: { H: 6, B: 0, C: 9 }, note: "Murmelbahn A" },
  { scene: "kugelbahn", mark: "B", want: { H: 0, B: 9, C: 6 }, note: "Murmelbahn B (nach dem Schubs)" },
  { scene: "kugelbahn", mark: "C", want: { H: 4, B: 5, C: 6 }, note: "Murmelbahn C" },
  { scene: "kugelbahn", mark: "D", want: { H: 8.4, B: 0.6, C: 6 }, note: "Murmelbahn D (Summe 15)" },
  // mit Reibung (Aufgaben 6 und 7)
  { scene: "skatepark", mark: "A", options: { friction: true }, want: { H: 8, B: 0, T: 0 }, note: "Skatepark mit Reibung A" },
  { scene: "skatepark", mark: "C", options: { friction: true, pass: 1 }, want: { H: 0, B: 7.6, T: 0.4 }, note: "Skatepark mit Reibung C 1. Mal" },
  { scene: "skatepark", mark: "C", options: { friction: true, pass: 2 }, want: { H: 0, B: 6.9, T: 1.1 }, note: "Skatepark mit Reibung C 2. Mal" },
  { scene: "skatepark", mark: "C", options: { friction: true, pass: 3 }, want: { H: 0, B: 6.2, T: 1.8 }, note: "Skatepark mit Reibung C 3. Mal" },
  { scene: "flummi", mark: "3", options: { friction: true, pass: 2 }, want: { B: 6.4, T: 1.6 }, note: "Flummi 2. Mal am Boden" },
  { scene: "flummi", mark: "3", options: { friction: true, pass: 3 }, want: { B: 5.1, T: 2.9 }, note: "Flummi 3. Mal am Boden" },
  { scene: "trampolin", mark: "3", options: { friction: true, pass: 2 }, want: { B: 6.8, T: 1.2 }, note: "Trampolin 2. Mal" },
  { scene: "trampolin", mark: "3", options: { friction: true, pass: 3 }, want: { B: 5.8, T: 2.2 }, note: "Trampolin 3. Mal" },
  { scene: "federpendel", mark: "2", options: { friction: true, pass: 1 }, want: { H: 4, S: 2, B: 1.6, T: 0.4 }, note: "Federpendel Mitte 1. Mal" },
  { scene: "federpendel", mark: "2", options: { friction: true, pass: 2 }, want: { H: 4, S: 2, B: 0.7, T: 1.3 }, note: "Federpendel Mitte 2. Mal" },
  { scene: "federpendel", mark: "2", options: { friction: true, pass: 3 }, want: { H: 4, S: 2, B: 0.3, T: 1.7 }, note: "Federpendel Mitte 3. Mal" },
];
const ENDS: { scene: SceneId; want: KontenWerte; note: string }[] = [
  { scene: "skatepark", want: { H: 0, B: 0, T: 8 }, note: "Skatepark am Ende" },
  { scene: "flummi", want: { H: 0, B: 0, S: 0, T: 8 }, note: "Flummi am Ende" },
  { scene: "trampolin", want: { H: 0, B: 0, S: 0, T: 8 }, note: "Trampolin am Ende" },
  { scene: "federpendel", want: { H: 4, B: 0, S: 2, T: 2 }, note: "Federpendel am Ende (hängt still in der Mitte)" },
];

const kontenGap = (extra: Partial<KontenGap> = {}): KontenGap => ({ gap: "konten", accounts: ["H", "B"], answer: [4, 4], ...extra });
const verdict = (gap: KontenGap, values: (number | null)[]) => checkGap(gap, { kind: "konten", values }) as { status: string; code?: string; message?: string };
const strip = (gap: KaestchenGap, cells: number[]) => checkGap(gap, { kind: "kaestchen", cells }) as { status: string; code?: string };

/** Alle Knoten einer Aufgabe */
function allNodes(spec: { intro?: Content[]; steps: Step[] }): Content[] {
  return [...(spec.intro ?? []), ...spec.steps.flatMap((s) => [...s.content, ...(s.worked ?? []).flatMap((w) => w.show ?? [])])];
}

export function runPhysikSelftest(fail: Fail) {
  const w = "Physik";

  // 1. Zahlen der Arbeitsblätter
  for (const row of TABLE) {
    const got = energiesAt(row.scene, row.mark, row.options);
    if (!got) { fail(w, `${row.note}: Stelle wird nicht erreicht`); continue; }
    for (const [id, want] of Object.entries(row.want) as [keyof KontenWerte, number][]) {
      if (Math.abs((got[id] ?? 0) - want) > 0.1 + 1e-9) fail(w, `${row.note}: Konto ${id} ist ${got[id]}, erwartet ${want} (±0,1)`);
    }
  }
  for (const row of ENDS) {
    const got = energiesAt(row.scene, "end", { friction: true });
    if (!got) { fail(w, `${row.note}: kommt nicht zur Ruhe`); continue; }
    for (const [id, want] of Object.entries(row.want) as [keyof KontenWerte, number][]) {
      if (Math.abs((got[id] ?? 0) - want) > 0.1 + 1e-9) fail(w, `${row.note}: Konto ${id} ist ${got[id]}, erwartet ${want}`);
    }
  }
  // Achterbahn: ab Starthöhe 5 bleibt der Wagen im Looping, darunter fällt er heraus
  if (energiesAt("achterbahn", "C", { startHeight: 4.5 }) !== null) fail(w, "Achterbahn: bei Starthöhe 4,5 muss der Wagen aus dem Looping fallen");
  if (energiesAt("achterbahn", "C", { startHeight: 5 }) === null) fail(w, "Achterbahn: bei Starthöhe 5 muss der Wagen oben ankommen");
  // ohne Reibung ändert sich nichts beim zweiten Durchlauf
  const c1 = energiesAt("skatepark", "C", { pass: 1 }), c3 = energiesAt("skatepark", "C", { pass: 3 });
  if (JSON.stringify(c1) !== JSON.stringify(c3)) fail(w, "Skatepark ohne Reibung: beim 3. Durchlauf sind die Konten anders");

  // 2. Energieerhaltung über einen Lauf (Summe bleibt, mit und ohne Reibung); Murmelbahn bis Stelle D
  for (const id of SCENE_IDS.filter((s) => s !== "kugelbahn")) for (const friction of [false, true]) {
    const sim = createSim(id, { friction });
    sim.heizAn = false;
    const total = () => Object.values(sim.energien()).reduce((a, b) => a + (b ?? 0), 0);
    const start = total();
    let worst = 0;
    for (let i = 0; i < 120 * 40; i++) {
      sim.schritt(1 / 120, false);
      if (i % 5 === 0) worst = Math.max(worst, Math.abs(total() - start));
      if (sim.fertig) break;
    }
    if (worst > 0.01 * Math.max(start, 1) + 0.05) fail(w, `${id}${friction ? " mit Reibung" : ""}: die Summe aller Konten schwankt um ${worst.toFixed(2)} Kästchen (Start ${start.toFixed(2)})`);
  }
  { const sim = createSim("kugelbahn"); sim.heizAn = false; const total = () => Object.values(sim.energien()).reduce((a, b) => a + (b ?? 0), 0);
    const start = total(); let worst = 0, k = 0;
    for (let i = 0; i < 240 * 10 && k !== 3; i++) { const r = sim.schritt(1 / 240, true); if (r === 3) k = 3; worst = Math.max(worst, Math.abs(total() - start)); }
    if (worst > 0.15) fail(w, `Murmelbahn bis D: die Summe aller Konten schwankt um ${worst.toFixed(2)} (Start ${start})`); }
  // 2b. Summe der Konten an ALLEN Stellen aller Szenen (energiesAtHalbe): nur ganze und halbe Kästchen, und die Summe ist überall
  // dieselbe, ohne Reibung genauso wie mit Reibung (H + B + S + T bzw. + C bei der Murmelbahn). Jede Säule einzeln zu runden
  // ließ die Summe schwanken (7,9 oder 8,1): der Rest zur Summe muss in einem Konto (T, sonst B) landen.
  const halbeOk = (v: number) => Math.abs(v * 2 - Math.round(v * 2)) < 1e-9;
  const kombis: { scene: SceneId; options: SimOptions; total: number }[] = [
    ...(["skatepark", "pendel", "flummi", "trampolin", "federpendel"] as SceneId[]).flatMap((scene) => [false, true].map((friction) => ({ scene, options: { friction }, total: 8 }))),
    ...Array.from({ length: 13 }, (_, i) => 3 + i * 0.5).flatMap((startHeight) => [false, true].map((friction) => ({ scene: "achterbahn" as SceneId, options: { friction, startHeight }, total: startHeight }))),
    { scene: "kugelbahn", options: { inside: true }, total: 15 },
    { scene: "kugelbahn", options: { inside: true, friction: true }, total: 15 },
    { scene: "kugelbahn", options: { battery: false, friction: true }, total: 6 },
    { scene: "kugelbahn", options: { battery: false }, total: 6 },
  ];
  for (const k of kombis) {
    const names = [...sceneInfo(k.scene).marks.map((m) => m.name), ...(k.options.friction ? ["end"] : [])];
    for (const mark of names) for (const pass of mark === "end" ? [1] : k.options.friction ? [1, 2, 3] : [1]) {
      const got = energiesAtHalbe(k.scene, mark, { ...k.options, pass });
      if (!got) continue;
      const where = `${k.scene} ${JSON.stringify(k.options)} Stelle ${mark}${pass > 1 ? ` (${pass}. Mal)` : ""}`;
      for (const [id, v] of Object.entries(got) as [string, number][]) if (!halbeOk(v) || v < 0) fail(w, `${where}: Konto ${id} = ${v} ist kein ganzes oder halbes Kästchen`);
      const sum = Object.values(got).reduce((a, b) => a + (b ?? 0), 0);
      if (Math.abs(sum - k.total) > 1e-9) fail(w, `${where}: Summe aller Konten ist ${sum}, erwartet ${k.total} (${JSON.stringify(got)})`);
    }
  }
  // Anzeige in der Simulation (mitlaufende Konten): zu jeder Zeit dieselbe Summe, nur ganze und halbe Kästchen
  for (const k of kombis.filter((x) => x.scene !== "achterbahn" || x.options.startHeight === 8)) {
    const sim = createSim(k.scene, k.options);
    sim.heizAn = false;
    if (k.scene === "kugelbahn") sim.optionen.sockel = true;
    for (let i = 0; i < 60 * 40; i++) {
      sim.schritt(1 / 60, false);
      const shown = kontenAusEnergien(sim.energien(), visibleKonten(sim));
      const sum = Object.values(shown).reduce((a, b) => a + (b ?? 0), 0);
      const bad = Object.values(shown).find((v) => !halbeOk(v ?? 0));
      if (bad !== undefined || Math.abs(sum - k.total) > 1e-9) { fail(w, `Anzeige ${k.scene} ${JSON.stringify(k.options)}, Bild ${i}: Summe ${sum} (erwartet ${k.total}) ${JSON.stringify(shown)}`); break; }
      if (sim.fertig) break;
    }
  }
  // 2c. Szenen mit einmaligem Ablauf (Bogenschuss, Aufziehauto, Fahrrad): Summe 8 an jeder Stelle und in jedem Bild, nur ganze und
  // halbe Kästchen, alle Stellen erreichbar, am Ende alles thermisch, T wächst nur, Springen setzt Körper und Konten
  for (const id of ["bogen", "aufziehauto", "fahrrad"] as SceneId[]) {
    const marks = sceneInfo(id).marks.map((m) => m.name);
    for (const mark of [...marks, "end"]) {
      const got = energiesAtHalbe(id, mark);
      if (!got) { fail(w, `${id}: Stelle ${mark} wird nicht erreicht`); continue; }
      for (const [k, v] of Object.entries(got) as [string, number][]) if (!halbeOk(v) || v < 0) fail(w, `${id} Stelle ${mark}: Konto ${k} = ${v} ist kein ganzes oder halbes Kästchen`);
      const sum = Object.values(got).reduce((a, b) => a + (b ?? 0), 0);
      if (Math.abs(sum - 8) > 1e-9) fail(w, `${id} Stelle ${mark}: Summe ${sum}, erwartet 8`);
    }
    const end = energiesAtHalbe(id, "end");
    if (!end || end.T !== 8) fail(w, `${id}: am Ende muss alle Energie T sein (${JSON.stringify(end)})`);
    const sim = createSim(id);
    sim.heizAn = false;
    let tAlt = 0, hit = 0;
    for (let i = 0; i < 60 * 30; i++) {
      const r = sim.schritt(1 / 60, false);
      if (r !== null) hit++;
      const shown = kontenAusEnergien(sim.energien(), visibleKonten(sim), true);
      const sum = Object.values(shown).reduce((a, b) => a + (b ?? 0), 0);
      if (Math.abs(sum - 8) > 1e-9 || Object.values(shown).some((v) => !halbeOk(v ?? 0))) { fail(w, `Anzeige ${id}, Bild ${i}: Summe ${sum} ${JSON.stringify(shown)}`); break; }
      const T = sim.energien().thermisch;
      if (T < tAlt - 1e-9) { fail(w, `${id}, Bild ${i}: thermische Energie nimmt ab`); break; }
      tAlt = T;
      if (sim.fertig) break;
    }
    if (!sim.fertig) fail(w, `${id}: Ablauf endet nicht`);
    // Sprung: Körper und Konten stehen an der Stelle
    for (let k = 1; k < marks.length; k++) {
      const s2 = createSim(id);
      if (!s2.springeZu(k)) { fail(w, `${id}: Sprung zu Stelle ${marks[k]} gelingt nicht`); continue; }
      const direct = energiesAt(id, marks[k]);
      // T ohne Wert (Bogenschuss vor dem Aufprall) wird nicht als Säule gezeigt: für den Vergleich weglassen
      const ohneT0 = (w: KontenWerte | null) => JSON.stringify(Object.fromEntries(Object.entries(w ?? {}).filter(([key, v]) => key !== "T" || v !== 0)));
      if (ohneT0(kontenAusEnergien(s2.energien(), visibleKonten(s2), true)) !== ohneT0(energiesAtHalbe(id, marks[k]))) fail(w, `${id}: nach dem Sprung zu ${marks[k]} stimmen die Konten nicht (${JSON.stringify(direct)})`);
    }
  }
  // Skala der Säulen: überall 8 Kästchen (Achterbahn 10 wegen Starthöhe bis 9, Murmelbahn 15)
  for (const id of ["skatepark", "pendel", "flummi", "trampolin", "federpendel", "bogen", "aufziehauto", "fahrrad"] as SceneId[]) if (sceneInfo(id).scale !== 8) fail(w, `${id}: Skala ${sceneInfo(id).scale}, erwartet 8`);

  // Wärmebild: die ausgegebene Wärme entspricht dem Konto T (Skatepark mit Reibung)
  { const sim = createSim("skatepark", { friction: true }); sim.heizAn = true;
    for (let i = 0; i < 120 * 6; i++) sim.schritt(1 / 120, false);
    const heat = sim.waerme.summe(), t = sim.energien().thermisch;
    if (t <= 0.1 || Math.abs(heat - t) > 0.05 * t) fail(w, `Wärmebild: Wärmesumme ${heat.toFixed(2)} passt nicht zum Konto T (${t.toFixed(2)})`); }
  // Szenen-Daten
  for (const id of SCENE_IDS) {
    const info = sceneInfo(id);
    if (info.marks.length < 4 || info.konten.length < 3) fail(w, `${id}: Stellen oder Konten fehlen`);
    if (![8, 10, 15].includes(info.scale)) fail(w, `${id}: Skala ${info.scale}`);
  }

  // 3. Prüfung der Konten (Säulen)
  const g = kontenGap();
  if (verdict(g, [4, 4]).status !== "ok") fail(w, "Konten: richtige Säulen nicht erkannt");
  if (verdict(g, [null, null]).status !== "empty") fail(w, "Konten: leere Eingabe ist nicht „leer“");
  if (verdict(g, [4, 3]).code !== "konten.summe") fail(w, "Konten: eine falsche Säule ändert die Summe → konten.summe");
  if (verdict(g, [3, 5]).code !== "konten.saeule") fail(w, "Konten: Summe stimmt, Säulen nicht → konten.saeule");
  if (verdict(g, [4, null]).code !== "konten.fehlt") fail(w, "Konten: fehlende Säule → konten.fehlt");
  { const v = verdict(kontenGap({ answer: [2, 6] }), [6, 2]); if (v.code !== "konten.vertauscht") fail(w, `Konten: H und B vertauscht → ${v.code}`); }
  { const v = verdict(kontenGap({ answer: [4, 4], tolerance: 0 }), [5, 5]); if (v.code !== "konten.summe") fail(w, `Konten: falsche Summe → ${v.code}`); }
  { const t = kontenGap({ accounts: ["H", "B", "T"], answer: [0, 7.6, 0.4], snap: 0.1 }); const v = verdict(t, [0, 7.6, 0]); if (v.code !== "konten.t-fehlt") fail(w, `Konten: Konto T vergessen → ${v.code}`); if (verdict(t, [0, 7.6, 0.4]).status !== "ok") fail(w, "Konten: Zehntel nicht erkannt"); if (verdict(t, [0, 7.5, 0.4]).status === "ok") fail(w, "Konten: 7,5 statt 7,6 gilt als richtig"); }
  { const t = kontenGap({ tolerance: 0.5, answer: [4.5, 3.5] }); if (verdict(t, [4, 4]).status !== "ok" || verdict(t, [5, 3]).status !== "ok" || verdict(t, [6, 4]).status === "ok") fail(w, "Konten: Toleranz 0,5 falsch"); }
  { const t = kontenGap({ answer: [0.5, 7.5], snap: 0.5 }); if (verdict(t, [0.5, 7.5]).status !== "ok" || verdict(t, [1, 7]).status === "ok") fail(w, "Konten: halbe Kästchen falsch"); }
  { const t = kontenGap({ mistakes: [{ values: [8, 0], message: "Beides oben?", tag: "x" }] }); if (verdict(t, [8, 0]).message !== "Beides oben?") fail(w, "Konten: eigener Fehler wird nicht erkannt"); }
  { const t = kontenGap({ answer: [0, 0] }); if (verdict(t, [0, 0]).status !== "ok") fail(w, "Konten: alles 0 bei Antwort 0"); }
  for (const gap of [g, kontenGap({ accounts: ["H", "B", "S"], answer: [4, 2, 2] })]) {
    const sol = solutionInput(gap);
    if (sol.kind !== "konten" || checkGap(gap, sol).status !== "ok") fail(w, "Konten: Musterlösung wird nicht als richtig erkannt");
  }

  // 4. Kästchenstreifen
  const sg: KaestchenGap = { gap: "kaestchen", n: 20, answer: { strahlung: 1, umgebung: 19 } };
  const cells = (y: number, r: number, n = 20) => Array.from({ length: n }, (_, i) => (i < y ? 1 : i < y + r ? 2 : 0));
  if (strip(sg, cells(1, 19)).status !== "ok") fail(w, "Kästchen: richtige Färbung nicht erkannt");
  if (strip(sg, [...cells(1, 19)].reverse()).status !== "ok") fail(w, "Kästchen: Reihenfolge der Farben muss egal sein");
  if (strip(sg, cells(0, 0)).status !== "empty") fail(w, "Kästchen: leerer Streifen ist nicht „leer“");
  if (strip(sg, cells(19, 1)).code !== "kaestchen.vertauscht") fail(w, "Kästchen: vertauschte Farben nicht erkannt");
  if (strip(sg, cells(1, 10)).code !== "kaestchen.unfertig") fail(w, "Kästchen: ungefärbte Kästchen nicht erkannt");
  if (strip(sg, cells(2, 18)).code !== "kaestchen.beide" || strip(sg, cells(1, 18)).code !== "kaestchen.unfertig") fail(w, "Kästchen: falsche Anzahl gelb/rot bzw. unfertig falsch gemeldet");
  { const part: KaestchenGap = { gap: "kaestchen", n: 20, answer: { strahlung: 1, umgebung: 5 } }; if (strip(part, cells(2, 5)).code !== "kaestchen.gelb" || strip(part, cells(1, 6)).code !== "kaestchen.rot") fail(w, "Kästchen: nur gelb/nur rot falsch gemeldet"); }
  const led: KaestchenGap = { gap: "kaestchen", n: 3, answer: { strahlung: 1, umgebung: 2 } };
  if (strip(led, [1, 2, 2]).status !== "ok" || strip(led, [2, 1, 2]).status !== "ok" || strip(led, [1, 1, 1]).code !== "kaestchen.beide" || strip(led, [1, 1, 2]).code !== "kaestchen.vertauscht") fail(w, "Kästchen: LED falsch geprüft");
  { const count = kaestchenCount([1, 2, 2, 0]); if (count.strahlung !== 1 || count.umgebung !== 2 || count.leer !== 1) fail(w, "Kästchen: Zählung falsch"); }
  if (KAESTCHEN_FARBEN.join() !== ",strahlung,umgebung") fail(w, "Kästchen: Farbfolge leer → gelb → rot");
  { const sol = solutionInput(sg); if (sol.kind !== "kaestchen" || checkGap(sg, sol).status !== "ok") fail(w, "Kästchen: Musterlösung nicht richtig"); }
  { const wrong: GapInput = { kind: "number", text: "1" }; if (checkGap(g, wrong).status !== "error") fail(w, "Konten: falsche Eingabeart muss Fehler sein"); }

  // 5. Textfassungen
  { const mark = (a: string) => `[[${a}]]`;
    const t = kontenText({ t: "konten", scale: 8, sum: true, stellen: [{ label: "C", values: { H: 0, B: 8 } }, { label: "B", draw: { gap: "konten", accounts: ["H", "B"], answer: [4, 4] } }] }, mark);
    if (!t.includes("Stelle C: H 0 · B 8 (Summe 8)") || !t.includes("Stelle B: H [[4]] · B [[4]] (Summe 8)") || !t.includes("Σ")) fail(w, `Konten: Textform „${t}“`);
    const r = kontenText({ t: "konten", scale: 10, stellen: [{ label: "C", values: { B: 7.6, T: 0.4 } }] }, mark);
    if (!r.includes("B 7,6 · T 0,4 (Summe 8)")) fail(w, `Konten: Zehntel in der Textform „${r}“`);
    const k = kaestchenStripText({ t: "kaestchen", draw: sg }, mark);
    if (!k.includes("20 Kästchen") || !k.includes("[[1× gelb, 19× rot]]")) fail(w, `Kästchen: Textform „${k}“`);
    const b = bewegungText({ t: "bewegung", scene: "skatepark" });
    if (b !== "Simulation Skatepark mit Stellen A–E (Reibung aus)") fail(w, `Bewegung: Textform „${b}“`); }

  // 6. Fingerabdruck: Szene zählt nicht, Säulen schon
  { const step = (content: Content[]): Step => ({ instruction: "Zeichne.", content, hint: "", explanation: "" });
    const konten: Content = { t: "konten", scale: 10, stellen: [{ label: "A", draw: kontenGap() }] };
    const without = taskKey({ steps: [step([konten])] });
    for (const id of SCENE_IDS) if (taskKey({ steps: [step([{ t: "bewegung", scene: id, friction: true }, konten])] }) !== without) fail(w, `Fingerabdruck: Szene „${id}“ ändert den Schlüssel`);
    if (taskKey({ steps: [step([{ t: "konten", scale: 10, stellen: [{ label: "A", draw: kontenGap({ answer: [3, 5] }) }] }])] }) === without) fail(w, "Fingerabdruck: andere Antwort, gleicher Schlüssel");
    if (taskKey({ steps: [step([{ t: "konten", scale: 10, stellen: [{ label: "A", draw: kontenGap({ mistakes: [{ values: [1, 1], message: "x" }] }) }] }])] }) !== without) fail(w, "Fingerabdruck: Fehlerhinweise ändern den Schlüssel"); }

  // 7. Beispiele der Galerie
  const forbidden = /Lageenergie|Wärmeenergie|Lichtenergie|Elektroenergie|geht verloren|verbraucht|Verlust/i;
  for (const spec of PHYSIK_SAMPLE_SPECS) {
    const where = `Beispiel „${spec.name}“`;
    const json = JSON.stringify(spec);
    const bad = forbidden.exec(json);
    if (bad) fail(where, `Fachsprache: „${bad[0]}“ kommt nicht vor im Unterricht`);
    for (const node of allNodes(spec)) {
      const limit = renderLimitsProblem(node);
      if (limit) fail(where, limit);
      if (node.t === "konten") {
        node.stellen.forEach((s, i) => {
          const at = `${where}, Stelle ${i + 1}`;
          const drawn = s.draw?.accounts ?? [];
          for (const id of drawn) if (s.values && id in s.values) fail(at, `Konto ${id} ist fest und gezeichnet`);
          if (s.draw) {
            const snap = s.draw.snap ?? 1;
            if (s.draw.answer.length !== drawn.length) fail(at, "answer und accounts verschieden lang");
            s.draw.answer.forEach((v) => { if (v < 0 || v > node.scale) fail(at, `Höhe ${v} außerhalb 0…${node.scale}`); if (Math.abs(v / snap - Math.round(v / snap)) > 1e-9) fail(at, `Höhe ${v} nicht auf dem Raster ${snap} – unlösbar`); });
          }
          for (const [id, v] of Object.entries(s.values ?? {})) if ((v as number) > node.scale || (v as number) < 0) fail(at, `Konto ${id}: ${v} außerhalb der Skala`);
          const total = kontenSumme({ ...s.values, ...Object.fromEntries(drawn.map((id, k) => [id, s.draw!.answer[k]])) });
          if (total > node.scale + 1e-9) fail(at, `Summe ${total} größer als die Skala ${node.scale}`);
        });
      }
      if (node.t === "kaestchen") {
        const n = node.draw?.n ?? node.n ?? node.cells?.length ?? 0;
        if (node.draw && node.draw.answer.strahlung + node.draw.answer.umgebung > n) fail(where, "Kästchen: mehr Antwort-Kästchen als Streifen");
        if (node.cells && node.cells.length !== n) fail(where, "Kästchen: cells hat nicht n Einträge");
      }
      if (node.t === "bewegung" && node.focus && !sceneInfo(node.scene).marks.some((m) => m.name === node.focus)) fail(where, `Bewegung: ${node.scene} hat keine Stelle „${node.focus}“`);
    }
  }
  // Lücken der Beispiele lassen sich einsammeln und lösen
  for (const spec of PHYSIK_SAMPLE_SPECS) for (const step of spec.steps) for (const gap of collectGaps(step)) {
    if (checkGap(gap, solutionInput(gap)).status !== "ok") fail(`Beispiel „${spec.name}“`, `Lücke „${"gap" in gap ? gap.gap : gap.t}“: Musterlösung nicht richtig`);
  }
  // Größe mit Einheit (groessecheck.ts)
  {
    const gv: GroesseGap = { gap: "groesse", answer: 20, unit: "m/s" };
    const code = (value: string, unit: string) => { const v = checkGap(gv, { kind: "groesse", value, unit }) as { status: string; code?: string }; return v.status === "ok" ? "ok" : `${v.status}:${v.code}`; };
    const cases: [string, string, string][] = [
      ["20", "m/s", "ok"], ["72", "km/h", "ok"], ["72 km/h", "", "ok"], ["20,1", "m/s", "ok"], ["", "", "empty:undefined"],
      ["20", "", "error:groesse.ohne-einheit"], ["20", "m/s²", "error:groesse.falsche-groesse"], ["20", "mps", "remark:groesse.einheit-unbekannt"],
      ["zwanzig", "m/s", "remark:groesse.zahl"], ["20000", "m/s", "error:groesse.faktor"], ["72", "m/s", "error:groesse.faktor"], ["23", "m/s", "error:groesse.wert"],
    ];
    for (const [value, unit, want] of cases) if (code(value, unit) !== want) fail(w, `Größe: „${value}“ „${unit}“ ergibt ${code(value, unit)}, erwartet ${want}`);
    const exact: GroesseGap = { gap: "groesse", answer: 2.5, unit: "kWh", unitMode: "exact" };
    const ex = checkGap(exact, { kind: "groesse", value: "9000000", unit: "J" });
    if (ex.status !== "remark") fail(w, `Größe: richtiger Wert in J statt kWh soll Anmerkung sein, ist ${ex.status}`);
    const sol = solutionInput(exact);
    if (sol.kind !== "groesse" || checkGap(exact, sol).status !== "ok") fail(w, "Größe: Lösung ist nicht richtig");
    const wrong = checkGap(gv, { kind: "groesse", value: "5", unit: "J" }) as { message?: string };
    if (!wrong.message?.includes("Energie") || !wrong.message.includes("Geschwindigkeit")) fail(w, `Größe: Rückmeldung bei falscher Größe: ${wrong.message}`);
  }

  // Formel umstellen (umstellen.ts): gleichwertig bei positiven Einsetzungen, typische Fehler mit eigener Rückmeldung
  {
    const mk = (formel: string, ziel: string, answer: string, symbols: string[]): UmstellenGap => ({ gap: "umstellen", formel, ziel, answer, symbols });
    const v = (gap: UmstellenGap, text: string) => { const r = checkGap(gap, { kind: "umstellen", text }) as { status: string; code?: string }; return r.status === "ok" ? "ok" : `${r.status}:${r.code}`; };
    const tabelle: [UmstellenGap, [string, string][]][] = [
      [mk("P = U · I", "I", "P/U", ["P", "U", "I"]), [
        ["P/U", "ok"], ["P:U", "ok"], ["P÷U", "ok"], ["1/U·P", "ok"], ["", "empty:undefined"], ["I = P/U", "remark:umstellen.linke-seite"],
        ["P·U", "error:umstellen.mal-statt-geteilt"], ["U/P", "error:umstellen.kehrwert"], ["P", "error:umstellen.teilen-fehlt"], ["P/(U", "remark:umstellen.unfertig"],
        ["x/U", "remark:umstellen.unbekannt"], ["U·I/U", "error:umstellen.ziel-rechts"], ["2P/U", "error:umstellen.faktor"], ["-P/U", "error:umstellen.vorzeichen"], ["U = P/I", "remark:umstellen.gleichung"],
      ]],
      [mk("E_kin = ½ · m · v²", "v", "sqrt(2*E_kin/m)", ["E_kin", "m", "v"]), [
        ["√(2·E_kin:m)", "ok"], ["sqrt(2*Ekin/m)", "ok"], ["√(2E_kin/m)", "ok"], ["√(E_kin·2/m)", "ok"], ["2E_kin/m", "error:umstellen.wurzel-vergessen"], ["√(2E_kin·m)", "error:umstellen.mal-statt-geteilt"],
["(2E_kin/m)^0.5", "remark:umstellen.wurzel-schreibweise"],
      ]],
      [mk("E_kin = ½ · m · v²", "m", "2*E_kin/v^2", ["E_kin", "m", "v"]), [
        ["2E_kin/v²", "ok"], ["E_kin/(v²/2)", "ok"], ["2E_kin/v", "error:umstellen.quadrat-vergessen"], ["2E_kin·v²", "error:umstellen.mal-statt-geteilt"], ["E_kin/v²", "error:umstellen.faktor"],
      ]],
      [mk("ρ = m : V", "V", "m/ρ", ["ρ", "m", "V"]), [["m/ρ", "ok"], ["m/rho", "ok"], ["ρ/m", "error:umstellen.kehrwert"], ["m·ρ", "error:umstellen.mal-statt-geteilt"]]],
      [mk("s = ½ · a · t² + v₀ · t", "v₀", "(s-a*t^2/2)/t", ["s", "a", "t", "v₀"]), [["(s-a·t²/2)/t", "ok"], ["s/t-a·t/2", "ok"], ["s/t-v0", "error:umstellen.ziel-rechts"], ["(s+a·t²/2)/t", "error:umstellen.falsch"]]],
    ];
    for (const [gap, cases] of tabelle) {
      for (const [text, want] of cases) if (v(gap, text) !== want) fail(w, `Umstellen ${gap.formel} nach ${gap.ziel}: „${text}“ ergibt ${v(gap, text)}, erwartet ${want}`);
      const sol = solutionInput(gap);
      if (sol.kind !== "umstellen" || checkGap(gap, sol).status !== "ok") fail(w, `Umstellen ${gap.formel} nach ${gap.ziel}: Lösung ist nicht richtig`);
    }
    // Texte des Formats: Formelzeichen gesetzt, auch in den Rückmeldungen
    for (const spec of PHYSIK_SAMPLE_SPECS.filter((x) => x.name.startsWith("Formel umstellen"))) for (const st of spec.steps) {
      const gap = collectGaps(st)[0] as UmstellenGap;
      for (const t of [st.instruction, st.hint, st.explanation]) { const lose = loseZeichen(t, gap.symbols); if (lose.length) fail(w, `Umstellen: Zeichen ${lose.join(", ")} nicht gesetzt in „${t}“`); }
      for (const probe of ["x", gap.answer.replace(/[a-zA-Z_₀-₉ρ]+/g, "1"), gap.ziel, `${gap.ziel}=1`, gap.symbols[0] + "*" + gap.symbols[1], gap.symbols[1] + "/" + gap.symbols[0], gap.symbols[0] + "/" + gap.symbols[0] + "/" + gap.symbols[1]]) {
        const r = checkGap(gap, { kind: "umstellen", text: probe }) as { message?: string };
        if (r.message) { const lose = loseZeichen(r.message, gap.symbols); if (lose.length) fail(w, `Umstellen: Zeichen ${lose.join(", ")} nicht gesetzt in der Rückmeldung „${r.message}“`); }
      }
    }
    const eigener: UmstellenGap = { ...mk("P = U · I", "I", "P/U", ["P", "U", "I"]), mistakes: [{ term: "P-U", message: "Hier wird geteilt, nicht abgezogen." }] };
    if (!(checkGap(eigener, { kind: "umstellen", text: "P-U" }) as { message?: string }).message?.includes("geteilt")) fail(w, "Umstellen: eigener Fehler (mistakes) wird nicht gemeldet");
  }

  // MathLive-Feld (formelLatex.ts): Hin- und Rückweg und Ausgaben des Felds
  {
    const feld: [string, string[], string[]][] = [
      // Lösung, Zeichen, MathLive-Ausgaben, die dasselbe bedeuten müssen
      ["P/U", ["P", "U", "I"], ["\\frac{P}{U}", "\\frac{\\mathsf{P}}{\\mathsf{U}}"]],
      ["sqrt(2*E_kin/m)", ["E_kin", "m", "v"], ["\\sqrt{\\frac{2E_{kin}}{m}}", "\\sqrt{\\frac{2\\cdot E_{\\mathrm{kin}}}{m}}", "\\sqrt{\\frac{2E_{k i n}}{m}}"]],
      ["(s-a*t^2/2)/t", ["s", "a", "t", "v₀"], ["\\frac{s-\\frac{at^2}{2}}{t}", "\\frac{s-\\frac{a\\cdot t^{2}}{2}}{t}"]],
      ["m/ρ", ["ρ", "m", "V"], ["\\frac{m}{\\rho}", "\\frac{m}{\\rho }"]],
      ["2*E_kin/v^2", ["E_kin", "m", "v"], ["\\frac{2E_{kin}}{v^2}"]],
      ["(s-a*t^2/2)/t", ["s", "a", "t", "v₀"], []],
    ];
    for (const [answer, symbols, ausgaben] of feld) {
      const ziel = symbols[symbols.length - 1];
      const gap: UmstellenGap = { gap: "umstellen", formel: "x", ziel: answer === "(s-a*t^2/2)/t" ? "v₀" : ziel, answer, symbols };
      const rund = latexToFormel(formelToLatex(answer, symbols), symbols);
      if (checkGap(gap, { kind: "umstellen", text: rund }).status !== "ok") fail(w, `Formel-Feld: Rundweg ${answer} gibt ${formelToLatex(answer, symbols)} und zurück „${rund}“`);
      if (/\//.test(formelToLatex(answer, symbols))) fail(w, `Formel-Feld: ${answer} enthält einen Schrägstrich im LaTeX`);
      for (const latex of ausgaben) { const text = latexToFormel(latex, symbols); if (checkGap(gap, { kind: "umstellen", text }).status !== "ok") fail(w, `Formel-Feld: Ausgabe ${latex} gibt „${text}“, nicht richtig`); }
    }
    if (!formelToLatex("v₀*t", ["v₀", "t"]).includes("v_{0}")) fail(w, "Formel-Feld: v₀ nicht als Index gesetzt");
    if (!formelToLatex("m/ρ", ["ρ", "m"]).includes("\\rho")) fail(w, "Formel-Feld: ρ nicht als Buchstabe gesetzt");
    const sg: UmstellenGap = { gap: "umstellen", formel: "x", ziel: "I", answer: "P/U", symbols: ["P", "U", "I"] };
    if (checkGap(sg, { kind: "umstellen", text: latexToFormel("\\frac{U}{P}", sg.symbols) }).status === "ok") fail(w, "Formel-Feld: Kehrwert darf nicht richtig sein");
    // Anzeige: Gleichungen mit Bruchstrich, ohne Schrägstrich
    const g = gleichungTex("ρ = m : V", ["ρ", "m", "V"]);
    if (!g.includes("\\frac{m}{V}") || !g.includes("\\rho") || g.includes("/")) fail(w, `Gleichung gesetzt: ${g}`);
    if (!gleichungTex("E_kin = ½ · m · v²").includes("\\frac{1}{2}")) fail(w, "Gleichung gesetzt: ½ nicht als Bruch");
  }

  // Rechenschema ggfra (ggfra.ts): Schritte je Stufe, Ergebnis aus den Textwerten (auch mit verschiedenen Einheiten), alle Lücken lösbar
  {
    const erwartet: Record<1 | 2 | 3, { schritte: string[]; ergebnis: number }> = {
      1: { schritte: ["umstellen", "text", "groesse", "choice"], ergebnis: 7.83 },
      // Stufe 2/3: Einsetzen und Ausrechnen in einem Schritt, kein Antwortsatz; Stufe 3 ohne Abtippen von „Gegeben“/„Gesucht“
      2: { schritte: ["choice", "groesse", "groesse"], ergebnis: 10 },
      3: { schritte: ["choice", "umstellen", "groesse"], ergebnis: 10 },
    };
    for (const stufe of [1, 2, 3] as const) {
      const wo = `Rechenschema Stufe ${stufe}`;
      const spec = GGFRA_SPECS[stufe];
      if (Math.abs(ggfraErgebnis(spec) - erwartet[stufe].ergebnis) > 1e-9) fail(wo, `Ergebnis ${ggfraErgebnis(spec)}, erwartet ${erwartet[stufe].ergebnis}`);
      for (let seed = 1; seed <= 20; seed++) {
        let x = seed;
        const aufgabe = ggfra(spec, () => { x = (x * 16807) % 2147483647; return x / 2147483647; });
        const arten = aufgabe.steps.map((st) => { const n = st.content.find((c) => c.t !== "table" && c.t !== "text") ?? st.content.find((c) => c.t === "text"); return n ? n.t : "?"; });
        if (arten.join() !== erwartet[stufe].schritte.join()) fail(wo, `Schritte ${arten.join()}, erwartet ${erwartet[stufe].schritte.join()}`);
        for (const st of aufgabe.steps) {
          const gaps = collectGaps(st);
          if (!gaps.length) fail(wo, `Schritt „${st.instruction}“ ohne Lücke`);
          for (const gap of gaps) if (checkGap(gap, solutionInput(gap)).status !== "ok") fail(wo, `Schritt „${st.instruction}“: Musterlösung nicht richtig`);
        }
        // Formeln und Einheiten gesetzt: Dollarzeichen vorhanden, darin kein Schrägstrich
        const alleTexte = aufgabe.steps.flatMap((st) => [st.instruction, st.explanation, ...st.content.flatMap((c) => (c.t === "choice" ? c.options : c.t === "table" ? c.rows.flat(2).filter((x): x is string => typeof x === "string") : []))]);
        for (const t of alleTexte) for (const m of t.matchAll(/\$([^$]*)\$/g)) if (m[1].includes("/")) fail(wo, `Schrägstrich in gesetzter Formel: ${m[0]}`);
        if (!alleTexte.some((t) => t.includes("\\frac")) && stufe !== 2) fail(wo, "keine gesetzte Formel mit Bruch");
        const zeichen = [...new Set([...spec.formel.symbols, ...spec.gegeben.map((g) => g.symbol), spec.gesucht.symbol])];
        for (const t of [...alleTexte, ...aufgabe.steps.map((st) => st.hint)]) { const lose = loseZeichen(t, zeichen); if (lose.length) fail(wo, `Formelzeichen ${lose.join(", ")} nicht gesetzt in „${t}“`); }
        if (JSON.stringify(aufgabe.steps).includes("mathsf{" + "U")) fail(wo, "Formelzeichen in \\mathsf");
        const text = JSON.stringify(aufgabe.steps.map((st) => [st.instruction, st.hint, st.explanation]));
        if (/[—–]/.test(text)) fail(wo, "Gedankenstrich im Text");
        // Stufe 1 gibt Gegeben, Gesucht und Formel vor, Stufe 3 nur den Text
        const erstes = aufgabe.steps[0].content.find((c) => c.t === "table");
        if ((stufe === 3) === !!erstes) fail(wo, stufe === 3 ? "Stufe 3 zeigt Vorgaben" : "Stufe 1/2 zeigt keine Vorgabe-Tabelle");
        // der Schlüssel ändert sich nicht durch die Reihenfolge der Auswahl nicht prüfbar; Auswahl enthält die richtige Antwort genau einmal
        for (const st of aufgabe.steps) for (const c of st.content) if (c.t === "choice" && (c.answer.length !== 1 || new Set(c.options).size !== c.options.length)) fail(wo, `Auswahl „${st.instruction}“ mit doppelten Optionen`);
      }
    }
    // verschiedene Einheiten: mA und km/h rechnen über SI
    const mixed = { ...GGFRA_SPECS[2], gegeben: [{ symbol: "U", name: "Spannung", wert: 230, einheit: "V" }, { symbol: "I", name: "Stromstärke", wert: 500, einheit: "mA" }], gesucht: { ...GGFRA_SPECS[2].gesucht, einheit: "W" } };
    if (Math.abs(ggfraErgebnis(mixed) - 115) > 1e-9) fail(w, `Rechenschema: 230 V · 500 mA = ${ggfraErgebnis(mixed)} W, erwartet 115`);
  }

  // Messreihen-Schema (messreihe.ts): alle Stufen, viele Würfe; Musterlösungen richtig, Steigung nahe am wahren Wert, Zeichen gesetzt
  {
    const wo = "Messreihe";
    for (const basis of MESSREIHE_SPECS) for (const stufe of [1, 2, 3] as const) {
      const spec = { ...basis, stufe };
      const name = `${wo} ${spec.y.name} gegen ${spec.x.name}, Stufe ${stufe}`;
      const erwartet = spec.modell === "exponentiell" ? spec.params[1]! : spec.params[0]!;
      for (let seed = 1; seed <= 12; seed++) {
        let x = seed;
        let aufgabe;
        try { aufgabe = messreihe(spec, () => { x = (x * 16807) % 2147483647; return x / 2147483647; }); } catch (e) { fail(name, `Wurf ${seed}: ${(e as Error).message}`); continue; }
        if (Math.abs(aufgabe.steigung - erwartet) > 0.07 * Math.abs(erwartet)) fail(name, `Steigung ${aufgabe.steigung} weit vom wahren Wert ${erwartet}`);
        // Zusammenhang, Gerade, Steigung, Deutung; dazu Punkte/Spalte, Dreieck ablesen, Ergebnisgröße.
        // Welle 0 hat Punkte, Spalte und Deutung gestrafft; Leitlinie 6 begrenzt nur nach oben (Stufe 2 höchstens 5, Stufe 3 höchstens 6).
        const maxSchritte = stufe === 3 ? 6 : 5;
        if (aufgabe.steps.length < 4) fail(name, `${aufgabe.steps.length} Schritte, weniger als die vier Pflichtschritte (Zusammenhang, Gerade, Steigung, Deutung)`);
        if (aufgabe.steps.length > maxSchritte) fail(name, `${aufgabe.steps.length} Schritte, mehr als ${maxSchritte} (Leitlinie 6)`);
        for (const st of aufgabe.steps) {
          const gaps = collectGaps(st);
          if (!gaps.length) fail(name, `Schritt „${st.instruction}“ ohne Lücke`);
          for (const gap of gaps) if (checkGap(gap, solutionInput(gap)).status !== "ok") fail(name, `Schritt „${st.instruction}“: Musterlösung nicht richtig (${"gap" in gap ? gap.gap : gap.t})`);
        }
        // Prüfung der Hand-Geraden: Musterlösung ok, stark verdrehte oder verschobene Gerade falsch, leicht abweichende ok
        const linie = aufgabe.steps.flatMap((st) => collectGaps(st)).find((g) => "gap" in g && g.gap === "curve") as CurveGap | undefined;
        if (!linie) fail(name, "keine Gerade zu zeichnen");
        else {
          const [wx0, wx1] = [0, 1];
          const ursprung = linie.kind === "line" && !!linie.throughOrigin;
          const bei = (m: number, b: number): GapInput => ({ kind: "curve", points: ursprung ? [[wx1 + 1, m * (wx1 + 1)]] : [[wx0, b], [wx1 + 1, m * (wx1 + 1) + b]], level: null });
          const ans = linie.answer as { m: number; b: number };
          const spanM = Math.abs(ans.m);
          const flach = checkGap(linie, bei(0, ans.b + ans.m * 3)).status;
          const steil = checkGap(linie, bei(ans.m * 2.5, ans.b)).status;
          if (flach === "ok") fail(name, "waagerechte Gerade wird angenommen");
          if (steil === "ok") fail(name, "viel zu steile Gerade wird angenommen");
          if (spanM === 0) fail(name, "Steigung 0");
        }
        // gesetzte Formelzeichen, Einheiten ohne Schrägstrich, keine Gedankenstriche
        const alleTexte = aufgabe.steps.flatMap((st) => [st.instruction, st.explanation, st.hint, ...st.content.flatMap((c) => (c.t === "choice" ? [...c.options, ...(c.mistakes ?? []).map((mm) => mm.message ?? "")] : c.t === "table" ? [...(c.head ?? []), ...c.rows.flat(2)].flat().filter((v): v is string => typeof v === "string") : []))]);
        for (const t of alleTexte) {
          for (const mm of t.matchAll(/\$([^$]*)\$/g)) if (mm[1].includes("/")) fail(name, `Schrägstrich in gesetzter Formel: ${mm[0]}`);
          const lose = loseZeichen(t, [spec.x.symbol, spec.y.symbol, spec.steigung.symbol ?? "m", spec.ergebnis?.symbol ?? "g"]);
          if (lose.length) fail(name, `Formelzeichen ${lose.join(", ")} nicht gesetzt in „${t}“`);
          if (/[—–]/.test(t)) fail(name, `Gedankenstrich in „${t}“`);
        }
        // Achsenbeschriftungen: Formelzeichen zwischen Dollarzeichen, keine Schrägstriche
        for (const st of aufgabe.steps) for (const c of st.content) if (c.t === "coord") {
          for (const lab of [c.xLabel, c.yLabel]) if (!lab || !lab.includes("$") || lab.includes("/")) fail(name, `Achsenbeschriftung „${lab}“ ohne gesetztes Zeichen oder mit Schrägstrich`);
        }
        // Spalte beim Linearisieren: Zahlfelder in der Tabelle nur ab Stufe 2
        const luecken = aufgabe.steps.flatMap((st) => st.content.flatMap((c) => (c.t === "table" ? c.rows.flat(2).filter((v) => typeof v === "object") : [])));
        if ((luecken.length > 0) !== (stufe >= 2 && spec.modell !== "proportional" && spec.modell !== "linear")) fail(name, `Zahlfelder in der Tabelle: ${luecken.length}`);
      }
    }
    // Ergebnisgröße: g = 2 · Steigung, τ = −1 : Steigung liegen nahe an den wahren Werten
    for (const basis of MESSREIHE_SPECS.filter((s) => s.ergebnis)) {
      const a = messreihe(basis, lcg(5));
      const wahr = basis.ergebnis!.aus(basis.modell === "exponentiell" ? basis.params[1]! : basis.params[0]!);
      if (a.ergebnis === undefined || Math.abs(a.ergebnis - wahr) > 0.08 * Math.abs(wahr)) fail(wo, `Ergebnis ${a.ergebnis} weit vom wahren Wert ${wahr}`);
    }
  }

  // ungültige Daten fallen auf
  for (const [name, node] of [["scale 9", { t: "konten", scale: 9, stellen: [] }], ["Streifen mit 0 Kästchen", { t: "kaestchen", n: 0 }]] as [string, unknown][]) {
    if (!renderLimitsProblem(node)) fail(w, `„${name}“ fiel nicht auf`);
  }
}
