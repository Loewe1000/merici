// Satz-Urteile und Lernstand: Wer einen Satz schreibt, bekommt ein Urteil der KI; es steht im Protokoll der Runde (results.log_json) und bestimmt, wie die
// Aufgabe ausging (first/second/failed in results.items_json). Ändert die Lehrkraft das Urteil (oder nimmt es zurück), ziehen wir das Ergebnis nach:
// Protokoll, Ergebnis der Aufgabe, richtig/Punkte der Runde und der Stand der Übung (block_states.solved/mastered/best_score), also auch „sicher“.
//
// Zuordnung: Das Urteil entsteht beim Schreiben (POST /api/ki/satz), das Ergebnis erst am Ende der Runde (POST /results). Beim Speichern der Runde
// verknüpft `verknuepfeSaetze` jeden Satz der Runde mit seiner Zeile in ki_saetze (result_id, task_no, step_no, check_no, input_no). Alte Zeilen
// ohne Zuordnung bleiben unberührt: die Korrektur wirkt dort nur auf ki_saetze.
//
// Rückgängig: Beim ersten Eingriff merkt sich ki_ergebnis_vorher (je Runde) den Zustand der Runde (Protokoll, Aufgaben, Zähler) und die Änderung am Stand der
// Übung. Jede weitere Korrektur rechnet wieder vom Original aus; stimmt das Urteil wieder mit dem der KI überein (oder wird es zurückgenommen), stellen wir
// das Original exakt wieder her. Beim Stand der Übung gilt: nur zurücknehmen, was noch so dasteht, wie wir es gesetzt haben (hat das Kind inzwischen
// weitergeübt, bleibt das).
import { roundMastery, runScore, type ItemResult, type Outcome } from "../../src/content/progress.ts";
import { satzVorfilter } from "../../src/content/physik/satz-vorfilter.ts";
import type { Level } from "../../src/content/types.ts";
import { all, get, run, transaction, type Db } from "../db.ts";

type Obj = Record<string, unknown>;
const istObj = (x: unknown): x is Obj => !!x && typeof x === "object" && !Array.isArray(x);
const lies = <T>(text: string | null | undefined): T | null => { if (!text) return null; try { return JSON.parse(text) as T; } catch { return null; } };

/** wie lange nach dem Schreiben die Runde noch gespeichert werden darf, damit wir den Satz ihr zuordnen (pausierte Runden) */
const ZUORDNUNG_TAGE = 3;

// ---------------------------------------------------------------------------
// Ergebnis einer Aufgabe aus ihrem Protokoll (dieselbe Regel wie der Aufgaben-Player: luecken/logic/stepRun.ts taskOutcome, resolve.ts okResult)

/** Schritt: zwei Fehlversuche oder nie richtig = failed; ein Fehlversuch oder Urteil offen = second; sonst first. null = nicht berechenbar */
export function schrittErgebnis(step: unknown): Outcome | null {
  if (!istObj(step) || !Array.isArray(step.checks)) return null;
  // zählende Prüfungen: abgeschickt (nichts leer, keine bloße Anmerkung) oder mit Fehler
  const zaehlend: string[][] = [];
  for (const check of step.checks) {
    if (!istObj(check) || !Array.isArray(check.status)) return null;
    const s = check.status.map(String);
    if (s.includes("error") || (s.length > 0 && s.every((x) => x === "ok" || x === "open"))) zaehlend.push(s);
  }
  if (!zaehlend.length) return null;
  const fehler = zaehlend.filter((s) => s.includes("error")).length;
  const letzte = zaehlend[zaehlend.length - 1];
  if (fehler >= 2 || letzte.includes("error")) return "failed";
  return fehler === 0 && !letzte.includes("open") ? "first" : "second";
}

/** Aufgabe: das schlechteste Ergebnis ihrer Schritte; null = nicht berechenbar */
export function aufgabenErgebnis(entry: unknown): Outcome | null {
  if (!istObj(entry) || !Array.isArray(entry.steps) || !entry.steps.length) return null;
  const alle = entry.steps.map(schrittErgebnis);
  if (alle.some((x) => x === null)) return null;
  return alle.includes("failed") ? "failed" : alle.includes("second") ? "second" : "first";
}

// ---------------------------------------------------------------------------
// Zuordnung beim Speichern der Runde

interface Fundort { task: number; step: number; check: number; input: number; text: string; v: "richtig" | "falsch" }

/** alle Sätze mit Urteil der KI im Protokoll einer Runde */
export function saetzeImProtokoll(log: unknown): Fundort[] {
  const out: Fundort[] = [];
  if (!Array.isArray(log)) return out;
  log.forEach((entry, task) => {
    if (!istObj(entry) || !Array.isArray(entry.steps)) return;
    entry.steps.forEach((step, stepNo) => {
      if (!istObj(step) || !Array.isArray(step.checks)) return;
      step.checks.forEach((check, checkNo) => {
        if (!istObj(check) || !Array.isArray(check.inputs)) return;
        check.inputs.forEach((input, inputNo) => {
          if (!istObj(input) || input.kind !== "kisatz" || typeof input.text !== "string" || !istObj(input.ruling)) return;
          const { v, src } = input.ruling;
          if (src !== "ki" || (v !== "richtig" && v !== "falsch")) return;
          const filter = satzVorfilter(input.text);
          if (filter.ok) out.push({ task, step: stepNo, check: checkNo, input: inputNo, text: filter.text.slice(0, 200), v });
        });
      });
    });
  });
  return out;
}

/** Beim Speichern einer Runde: jeden Satz der Runde mit seiner Zeile in ki_saetze verknüpfen. Hat die Lehrkraft den Satz schon korrigiert, gilt das gleich fürs Ergebnis.
 *  Gibt die Zahl der verknüpften Sätze zurück. */
export function verknuepfeSaetze(db: Db, userId: string, resultId: number, log: unknown, now = new Date().toISOString()): number {
  if (resultId <= 0) return 0;
  const funde = saetzeImProtokoll(log);
  if (!funde.length) return 0;
  if (!get(db, "SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = 'ki_saetze'")) return 0;
  const seit = new Date(Date.parse(now) - ZUORDNUNG_TAGE * 24 * 60 * 60 * 1000).toISOString();
  let n = 0;
  transaction(db, () => { for (const f of funde) {
    // das Urteil der KI (vor einer Korrektur): v_ki, sonst v
    const row = get<{ id: string; stand: string | null }>(
      db,
      `SELECT id, stand FROM ki_saetze WHERE user_id = ? AND result_id IS NULL AND text = ? AND COALESCE(v_ki, v) = ? AND created_at >= ? ORDER BY created_at DESC LIMIT 1`,
      userId, f.text, f.v, seit,
    );
    if (!row) continue;
    run(db, "UPDATE ki_saetze SET result_id = ?, task_no = ?, step_no = ?, check_no = ?, input_no = ? WHERE id = ?", resultId, f.task, f.step, f.check, f.input, row.id);
    n += 1;
    if (row.stand !== null) gleicheErgebnisAn(db, row.id);
  } });
  return n;
}

// ---------------------------------------------------------------------------
// Nachziehen nach einer Korrektur

export interface LernstandFolge { angepasst: boolean; /** Ergebnis der Aufgabe vorher und nachher (nur wenn angepasst) */ vorher?: Outcome; nachher?: Outcome; /** warum nichts angepasst wurde */ grund?: string }

interface BlockAenderung {
  blockId: string;
  vorher: { solved: number; mastered: number; mastered_at: string | null; best_score: number };
  nachher: { solved: number; mastered: number; mastered_at: string | null; best_score: number };
}
interface Vorher { ergebnis: { items_json: string | null; log_json: string | null; correct: number; score: number }; bloecke: BlockAenderung[] }

interface SatzRow { id: string; user_id: string; v: string; result_id: number | null; task_no: number | null; step_no: number | null; check_no: number | null; input_no: number | null }
interface ErgebnisRow { id: number; user_id: string; block_id: string | null; created_at: string; correct: number; total: number; score: number; items_json: string | null; log_json: string | null }
interface StandRow { solved: number; mastered: number; mastered_at: string | null; best_score: number }

const stand = (db: Db, userId: string, blockId: string): StandRow | undefined =>
  get<StandRow>(db, "SELECT solved, mastered, mastered_at, best_score FROM block_states WHERE user_id = ? AND block_id = ?", userId, blockId);

/** Aufgaben der Runde nach Übung (Block-Runde ohne blockId an der Aufgabe: die Übung der Runde) */
function jeBlock(items: readonly ItemResult[], rundenBlock: string | null): Map<string, ItemResult[]> {
  const out = new Map<string, ItemResult[]>();
  for (const item of items) {
    const id = item.blockId ?? rundenBlock;
    if (!id || item.twin) continue;
    out.set(id, [...(out.get(id) ?? []), item]);
  }
  return out;
}
// Stufen der Aufgaben sind beim Speichern schon auf die Stufen der Übung begrenzt; über 1 bis 3 zu laufen ergibt dasselbe wie über die Stufen der Übung
const STUFEN: { levels: Level[] } = { levels: [1, 2, 3] };

/** Stand der Übung zurücknehmen, soweit er noch so dasteht, wie wir ihn gesetzt haben */
function standZurueck(db: Db, userId: string, a: BlockAenderung) {
  const s = stand(db, userId, a.blockId);
  if (!s) return;
  const solved = Math.max(0, s.solved - (a.nachher.solved - a.vorher.solved));
  const mastered = s.mastered === a.nachher.mastered ? a.vorher.mastered : s.mastered;
  const masteredAt = s.mastered === a.nachher.mastered && a.vorher.mastered !== a.nachher.mastered ? a.vorher.mastered_at : s.mastered_at;
  const best = s.best_score === a.nachher.best_score ? a.vorher.best_score : s.best_score;
  run(db, "UPDATE block_states SET solved = ?, mastered = ?, mastered_at = ?, best_score = ? WHERE user_id = ? AND block_id = ?", solved, mastered, masteredAt, best, userId, a.blockId);
}

function stelleHer(db: Db, userId: string, resultId: number, vorher: Vorher) {
  run(db, "UPDATE results SET items_json = ?, log_json = ?, correct = ?, score = ? WHERE id = ?", vorher.ergebnis.items_json, vorher.ergebnis.log_json, vorher.ergebnis.correct, vorher.ergebnis.score, resultId);
  for (const a of vorher.bloecke) standZurueck(db, userId, a);
}

/** beste Meisterung und beste Punkte einer Übung aus den übrigen gespeicherten Runden des Kindes */
function ausUebrigenRunden(db: Db, userId: string, blockId: string, ausser: number): { mastered: number; best: number } {
  let mastered = 0;
  let best = 0;
  for (const r of all<{ block_id: string | null; items_json: string | null }>(db, "SELECT block_id, items_json FROM results WHERE user_id = ? AND id <> ? AND items_json IS NOT NULL", userId, ausser)) {
    const items = lies<ItemResult[]>(r.items_json);
    if (!Array.isArray(items)) continue;
    const eigene = jeBlock(items, r.block_id).get(blockId);
    if (!eigene) continue;
    mastered = Math.max(mastered, roundMastery(eigene, STUFEN));
    best = Math.max(best, runScore(eigene));
  }
  return { mastered, best };
}

/** Das Ergebnis der Runde den Urteilen in ki_saetze anpassen (gewünscht ist je Satz ki_saetze.v). Eine Runde kann mehrere Sätze haben: gerechnet wird immer vom
 *  Original der Runde aus (Tabelle ki_ergebnis_vorher) mit allen korrigierten Sätzen zusammen, so ist jede Reihenfolge von Korrektur und Rückgängig gleich.
 *  Ohne Zuordnung, ohne Protokoll oder wenn sich das Ergebnis nicht sicher neu berechnen lässt, bleibt alles, wie es ist. Schreibt mehrere Tabellen:
 *  der Aufrufer sorgt für die Transaktion (Transaktionen lassen sich nicht schachteln). */
export function gleicheErgebnisAn(db: Db, satzId: string, now = new Date().toISOString()): LernstandFolge {
  const satz = get<{ user_id: string; result_id: number | null; v_ki: string | null; v: string; created_at: string }>(db, "SELECT user_id, result_id, v_ki, v, created_at FROM ki_saetze WHERE id = ?", satzId);
  if (!satz) return { angepasst: false, grund: "Satz fehlt" };
  if (satz.result_id === null) {
    // „unklar“ war kein Versuch (das Kind hat mit Satzbausteinen weitergemacht); sonst ist die Runde noch nicht gespeichert: dann zieht verknuepfeSaetze die Korrektur beim Speichern nach
    if ((satz.v_ki ?? satz.v) === "unklar") return { angepasst: false, grund: "zählte nicht als Versuch: die KI hatte keine Antwort, das Kind hat mit Satzbausteinen weitergemacht" };
    const offen = Date.parse(now) - Date.parse(satz.created_at) < ZUORDNUNG_TAGE * 24 * 60 * 60 * 1000;
    return { angepasst: false, grund: offen ? "Runde noch nicht gespeichert: die Korrektur gilt, sobald das Kind die Runde beendet" : "keine Zuordnung zu einem Ergebnis (Runde nicht beendet oder alter Satz)" };
  }
  const r = get<ErgebnisRow>(db, "SELECT id, user_id, block_id, created_at, correct, total, score, items_json, log_json FROM results WHERE id = ?", satz.result_id);
  if (!r || r.user_id !== satz.user_id) return { angepasst: false, grund: "Ergebnis nicht mehr vorhanden" };
  const merk = lies<Vorher>(get<{ json: string }>(db, "SELECT json FROM ki_ergebnis_vorher WHERE result_id = ?", r.id)?.json);
  const vorherAufgabe = lies<ItemResult[]>(r.items_json)?.[satzTask(db, satzId)]?.outcome;

  // immer vom Original ausgehen: erst zurückstellen, was wir früher geändert haben
  if (merk) { stelleHer(db, r.user_id, r.id, merk); run(db, "DELETE FROM ki_ergebnis_vorher WHERE result_id = ?", r.id); }
  const basis = merk ? merk.ergebnis : { items_json: r.items_json, log_json: r.log_json, correct: r.correct, score: r.score };
  const log = lies<unknown[]>(basis.log_json);
  const items = lies<ItemResult[]>(basis.items_json);
  const fehlt = (grund: string): LernstandFolge => (merk ? { angepasst: true, grund: `${grund} (Ergebnis wiederhergestellt)` } : { angepasst: false, grund });
  if (!Array.isArray(log) || !Array.isArray(items)) return fehlt("Protokoll fehlt");

  // alle Sätze dieser Runde, deren Urteil vom Original abweicht
  const zeilen = all<SatzRow>(db, "SELECT id, user_id, v, result_id, task_no, step_no, check_no, input_no FROM ki_saetze WHERE result_id = ? AND task_no IS NOT NULL AND step_no IS NOT NULL AND check_no IS NOT NULL AND input_no IS NOT NULL", r.id);
  const neuLog = structuredClone(log) as Obj[];
  const aufgaben = new Set<number>();
  for (const z of zeilen) {
    const entry = log[z.task_no!];
    const step = istObj(entry) && Array.isArray(entry.steps) ? entry.steps[z.step_no!] : undefined;
    const check = istObj(step) && Array.isArray(step.checks) ? step.checks[z.check_no!] : undefined;
    const input = istObj(check) && Array.isArray(check.inputs) ? check.inputs[z.input_no!] : undefined;
    if (!istObj(check) || !istObj(input) || input.kind !== "kisatz" || !istObj(input.ruling) || !Array.isArray(check.status)) continue;
    const ziel = z.v === "richtig" || z.v === "falsch" ? z.v : null;
    if (ziel === null || ziel === input.ruling.v) continue;
    const neuCheck = ((((neuLog[z.task_no!].steps as Obj[])[z.step_no!]).checks as Obj[])[z.check_no!]);
    ((neuCheck.inputs as Obj[])[z.input_no!].ruling as Obj).v = ziel;
    (neuCheck.status as string[])[z.input_no!] = ziel === "richtig" ? "ok" : "error";
    aufgaben.add(z.task_no!);
  }
  if (!aufgaben.size) return merk ? { angepasst: true, vorher: vorherAufgabe, nachher: items[satzTask(db, satzId)]?.outcome } : { angepasst: false };

  const neuItems = items.map((x) => ({ ...x }));
  for (const t of aufgaben) {
    const alt = aufgabenErgebnis(log[t]);
    const neu = aufgabenErgebnis(neuLog[t]);
    if (!items[t] || alt === null || neu === null || alt !== (log[t] as Obj).outcome || items[t].outcome !== alt) return fehlt("Ergebnis der Aufgabe lässt sich nicht sicher neu berechnen");
    neuLog[t].outcome = neu;
    neuItems[t].outcome = neu;
  }
  const correct = neuItems.filter((x) => x.outcome !== "failed").length;
  const score = runScore(neuItems);

  // Stand der betroffenen Übung(en)
  const bloecke: BlockAenderung[] = [];
  const vorherJe = jeBlock(items, r.block_id);
  const nachherJe = jeBlock(neuItems, r.block_id);
  for (const [blockId, nachherItems] of nachherJe) {
    const vorherItems = vorherJe.get(blockId) ?? [];
    if (vorherItems.every((x, i) => x.outcome === nachherItems[i].outcome)) continue;
    const s = stand(db, r.user_id, blockId);
    if (!s) continue;
    const solvedDelta = nachherItems.filter((x) => x.outcome !== "failed").length - vorherItems.filter((x) => x.outcome !== "failed").length;
    const mAlt = roundMastery(vorherItems, STUFEN);
    const mNeu = roundMastery(nachherItems, STUFEN);
    const bAlt = runScore(vorherItems);
    const bNeu = runScore(nachherItems);
    let mastered = s.mastered;
    let masteredAt = s.mastered_at;
    let best = s.best_score;
    if (mNeu > s.mastered) { mastered = mNeu; masteredAt = now; }
    else if (mNeu < mAlt && s.mastered === mAlt) {
      mastered = Math.max(ausUebrigenRunden(db, r.user_id, blockId, r.id).mastered, mNeu);
    }
    if (bNeu > s.best_score) best = bNeu;
    else if (bNeu < bAlt && s.best_score === bAlt) best = Math.max(ausUebrigenRunden(db, r.user_id, blockId, r.id).best, bNeu);
    const nachher = { solved: Math.max(0, s.solved + solvedDelta), mastered, mastered_at: masteredAt, best_score: best };
    run(db, "UPDATE block_states SET solved = ?, mastered = ?, mastered_at = ?, best_score = ? WHERE user_id = ? AND block_id = ?", nachher.solved, nachher.mastered, nachher.mastered_at, nachher.best_score, r.user_id, blockId);
    bloecke.push({ blockId, vorher: { solved: s.solved, mastered: s.mastered, mastered_at: s.mastered_at, best_score: s.best_score }, nachher });
  }
  run(db, "UPDATE results SET items_json = ?, log_json = ?, correct = ?, score = ? WHERE id = ?", JSON.stringify(neuItems), JSON.stringify(neuLog), correct, score, r.id);
  run(db, "INSERT INTO ki_ergebnis_vorher (result_id, json) VALUES (?, ?)", r.id, JSON.stringify({ ergebnis: basis, bloecke } satisfies Vorher));
  const t = satzTask(db, satzId);
  return { angepasst: true, vorher: items[t]?.outcome, nachher: neuItems[t]?.outcome };
}

const satzTask = (db: Db, satzId: string): number => get<{ t: number }>(db, "SELECT task_no AS t FROM ki_saetze WHERE id = ?", satzId)?.t ?? -1;
