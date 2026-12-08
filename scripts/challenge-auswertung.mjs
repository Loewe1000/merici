// Auswertung der zuletzt beendeten Challenge bzw. „Klasse gegen Klasse“ einer Klasse (nur lesen, keine Namen, nur Zahlen).
// Läuft im Container der App, das Skript kommt über stdin (muss nicht deployt sein):
//   ssh "$SCHULSERVER_HOST" 'docker exec -i -e KLASSE=5a mericimathe node --input-type=module -' < scripts/challenge-auswertung.mjs
// Punkte nachgerechnet nach den Zählregeln (Stufe je richtiger Aufgabe, 2. Versuch halb, keine Zwillinge, Zeitfenster,
// Deckel je Übung und Tag, Höchstmenge je Kind und Tag). Nicht nachgerechnet: Themenfilter und Plausibilitätsprüfung (zu schnelle Aufgaben),
// die Werte können daher leicht über denen der App liegen.
import { DatabaseSync } from "node:sqlite";

const KLASSE = process.env.KLASSE ?? "5a";
// Gemeinsamer Merici-Container: eine Datei für alle Fächer (Marke in PRAGMA application_id), Tabellen heißen dort <fach>__<name>.
// Dann muss das Fach angegeben werden: docker exec -i -e FACH=mathe -e KLASSE=5a merici node --input-type=module -
const db = new DatabaseSync(process.env.DATABASE_PATH || "/data/merici.sqlite", { readOnly: true });
const gesamt = db.prepare("PRAGMA application_id").get().application_id === 0x4d455231;
if (gesamt && !/^[a-z]+$/.test(process.env.FACH ?? "")) { console.log("Gemeinsame Datei aller Fächer: bitte FACH=mathe|physik|informatik|musik angeben."); process.exit(1); }
const T = (sql) => (gesamt ? sql.replace(/\b(challenge_members|challenge_teams|challenges|classes|duel_classes|duels|memberships|results|users)\b/g, (m) => `${process.env.FACH}__${m}`) : sql);
const all = (sql, ...a) => db.prepare(T(sql)).all(...a);
const get = (sql, ...a) => db.prepare(T(sql)).get(...a);

const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const berlin = (iso) => { const p = Object.fromEntries(fmt.formatToParts(new Date(iso)).map((x) => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), min: Number(p.minute) }; };
const addDays = (d, n) => { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const r1 = (n) => Math.round(n * 10) / 10;
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);

// genauer Name, sonst ähnliche (Groß-/Kleinschreibung egal, auch „Mathe 5a“, „5A“); nur Klassen mit beendeten Wettbewerben zählen
let classes = all("SELECT id, name FROM classes WHERE name = ?", KLASSE);
if (!classes.length) classes = all("SELECT id, name FROM classes WHERE lower(name) LIKE ?", `%${KLASSE.toLowerCase()}%`);
const withComp = classes.filter((c) => get("SELECT 1 AS x FROM duel_classes dc JOIN duels d ON d.id = dc.duel_id WHERE dc.class_id = ? AND d.state IN ('ended', 'running')", c.id) || get("SELECT 1 AS x FROM challenges WHERE class_id = ? AND state IN ('ended', 'running')", c.id));
if (withComp.length) classes = withComp;
if (!classes.length) {
  console.log(`Keine Klasse „${KLASSE}“ gefunden. Klassen mit beendeten Wettbewerben:`);
  const names = all(`SELECT DISTINCT c.name FROM classes c WHERE c.id IN (SELECT dc.class_id FROM duel_classes dc JOIN duels d ON d.id = dc.duel_id WHERE d.state = 'ended') OR c.id IN (SELECT class_id FROM challenges WHERE state = 'ended') ORDER BY c.name`).map((r) => r.name);
  console.log(names.join(", ") || "keine");
  process.exit(0);
}
console.log(`Klasse(n): ${classes.map((c) => c.name).join(", ")}`);
const classIds = classes.map((c) => c.id);
const ph = classIds.map(() => "?").join(",");
const kidsOf = (classId) => all("SELECT user_id AS id FROM memberships WHERE class_id = ? AND role = 'student'", classId).map((r) => r.id);
const className = (id) => get("SELECT name FROM classes WHERE id = ?", id)?.name ?? "?";

function roundsOf(userIds, from, to) {
  if (!userIds.length) return [];
  const rows = all(`SELECT user_id, block_id, level, created_at, items_json FROM results WHERE user_id IN (${userIds.map(() => "?").join(",")}) AND created_at >= ? AND created_at < ? AND items_json IS NOT NULL ORDER BY created_at`, ...userIds, from, to);
  const out = [];
  for (const row of rows) {
    let items; try { items = JSON.parse(row.items_json); } catch { continue; }
    if (!Array.isArray(items)) continue;
    const units = [];
    for (const it of items) {
      if (!it || it.twin === true || (it.outcome !== "first" && it.outcome !== "second")) continue;
      const level = [1, 2, 3].includes(it.level) ? it.level : row.level;
      units.push({ key: typeof it.blockId === "string" ? it.blockId : row.block_id, points: level, half: it.outcome === "second" });
    }
    if (units.length) out.push({ userId: row.user_id, at: row.created_at, units });
  }
  return out;
}

/** gezählte Punkte je Runde nach Zeitfenster, Deckel je Übung und Tag, Höchstmenge je Kind und Tag */
function count(rounds, rule) {
  const perKey = new Map(), perDay = new Map(), out = [];
  for (const r of rounds) {
    const b = berlin(r.at);
    if (b.day < rule.startsOn || b.day > rule.endsOn || b.hour < rule.fromHour || b.hour >= rule.toHour) continue;
    let pts = 0;
    for (const u of r.units) {
      const k = `${r.userId}|${b.day}|${u.key}`;
      const n = perKey.get(k) ?? 0;
      if (n >= rule.capPerBlock) continue;
      perKey.set(k, n + 1);
      pts += (rule.unit === "tasks" ? 1 : u.points) * (u.half ? 0.5 : 1);
    }
    const dk = `${r.userId}|${b.day}`;
    const had = perDay.get(dk) ?? 0;
    if (rule.capPerKidDay !== undefined) pts = Math.max(0, Math.min(pts, rule.capPerKidDay - had));
    perDay.set(dk, had + pts);
    if (pts > 0) out.push({ userId: r.userId, at: r.at, day: b.day, hour: b.hour, min: b.min, pts, capHit: rule.capPerKidDay !== undefined && had + pts >= rule.capPerKidDay });
  }
  return out;
}

function report(title, groups, rule, days) {
  console.log(`\n=== ${title} ===`);
  console.log(`Zeitraum ${rule.startsOn} bis ${rule.endsOn}, Zeitfenster ${rule.fromHour} bis ${rule.toHour} Uhr, Deckel je Übung ${rule.capPerBlock}, Höchstmenge je Kind und Tag ${rule.capPerKidDay ?? "keine"}, Zählart ${rule.unit ?? "points"}`);
  const lastDay = rule.endsOn;
  let grand = 0;
  for (const g of groups) {
    const gained = g.gained;
    const total = gained.reduce((s, p) => s + p.pts, 0); grand += total;
    const perKid = new Map(); for (const p of gained) perKid.set(p.userId, (perKid.get(p.userId) ?? 0) + p.pts);
    const active = perKid.size;
    const sorted = [...perKid.values()].sort((a, b) => b - a).map(r1);
    const top3 = sorted.slice(0, 3).reduce((a, b) => a + b, 0);
    const last = gained.filter((p) => p.day === lastDay);
    const lastPts = last.reduce((s, p) => s + p.pts, 0);
    const last2h = last.filter((p) => p.hour >= rule.toHour - 2).reduce((s, p) => s + p.pts, 0);
    const lastHour = last.filter((p) => p.hour >= rule.toHour - 1).reduce((s, p) => s + p.pts, 0);
    const capHits = new Set(gained.filter((p) => p.capHit).map((p) => `${p.userId}|${p.day}`)).size;
    console.log(`\n-- ${g.name}: ${g.kids} Kinder, davon ${active} mit Punkten (${pct(active, g.kids)} %)`);
    console.log(`   Punkte gesamt ${r1(total)}, je Kind der Gruppe ${r1(total / Math.max(1, g.kids))}, je mitmachendem Kind ${r1(total / Math.max(1, active))}`);
    console.log(`   Punkte je Kind, absteigend (anonym): ${sorted.join(", ") || "keine"}`);
    console.log(`   Anteil der 3 fleißigsten Kinder: ${pct(top3, total)} %`);
    console.log(`   letzter Tag: ${r1(lastPts)} Punkte (${pct(lastPts, total)} % von allem), letzte 2 Stunden ${r1(last2h)} (${pct(last2h, total)} %), letzte Stunde ${r1(lastHour)} (${pct(lastHour, total)} %)`);
    console.log(`   Kind-Tage mit erreichter Tagesgrenze: ${capHits}`);
    console.log(`   je Tag (Punkte / Kinder aktiv): ${days.map((d) => { const x = gained.filter((p) => p.day === d); return `${d.slice(5)} ${r1(x.reduce((s, p) => s + p.pts, 0))}/${new Set(x.map((p) => p.userId)).size}`; }).join(" · ")}`);
    const hours = []; for (let h = rule.fromHour; h < rule.toHour; h++) { const v = last.filter((p) => p.hour === h).reduce((s, p) => s + p.pts, 0); if (v) hours.push(`${h} Uhr ${r1(v)}`); }
    console.log(`   letzter Tag je Stunde: ${hours.join(" · ") || "nichts"}`);
    const tail = last.filter((p) => p.hour === rule.toHour - 1); const mins = [0, 15, 30, 45].map((m) => r1(tail.filter((p) => p.min >= m && p.min < m + 15).reduce((s, p) => s + p.pts, 0)));
    console.log(`   letzte Stunde je Viertelstunde: ${mins.join(" · ")}`);
    const kidsLast = new Set(last.map((p) => p.userId)).size, kidsLast2h = new Set(last.filter((p) => p.hour >= rule.toHour - 2).map((p) => p.userId)).size;
    console.log(`   Kinder aktiv am letzten Tag ${kidsLast}, davon in den letzten 2 Stunden ${kidsLast2h}`);
    const blocks = new Map(); for (const r of g.rounds) for (const u of r.units) blocks.set(u.key, (blocks.get(u.key) ?? 0) + 1);
    console.log(`   meistgeübte Übungen (Aufgaben): ${[...blocks.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `${k} ${n}`).join(", ")}`);
  }
  console.log(`\nAlle zusammen: ${r1(grand)} Punkte`);
}

// Klasse gegen Klasse
// zuletzt gelaufen (auch wenn der Zustand noch nicht auf ended steht: das setzt der Server erst beim nächsten Abruf)
const duel = get(`SELECT d.* FROM duels d JOIN duel_classes dc ON dc.duel_id = d.id WHERE dc.class_id IN (${ph}) AND d.state IN ('ended', 'running') AND d.kind = 'practice' ORDER BY d.ends_on DESC, d.created_at DESC LIMIT 1`, ...classIds);
if (duel) {
  const s = JSON.parse(duel.settings_json).practice ?? {};
  const rule = { startsOn: duel.starts_on, endsOn: duel.ends_on, fromHour: s.fromHour ?? 7, toHour: s.toHour ?? 20, capPerBlock: s.capPerBlock ?? 10, capPerKidDay: s.capPerKidDay, unit: s.unit };
  const dcs = all("SELECT class_id FROM duel_classes WHERE duel_id = ? AND accepted_at IS NOT NULL AND declined_at IS NULL", duel.id);
  const from = `${addDays(duel.starts_on, -1)}T00:00:00.000Z`, to = `${addDays(duel.ends_on, 2)}T00:00:00.000Z`;
  const days = []; for (let d = duel.starts_on; d <= duel.ends_on; d = addDays(d, 1)) days.push(d);
  const groups = dcs.map((dc) => { const kids = kidsOf(dc.class_id); const rounds = roundsOf(kids, from, to); return { name: className(dc.class_id), kids: kids.length, rounds, gained: count(rounds, rule) }; });
  report(`Klasse gegen Klasse: „${duel.title}“, Zustand ${duel.state} (Sieger laut App: ${(() => { try { const w = JSON.parse(duel.winner_json ?? "null"); return w ? className(w.classId) : "keiner"; } catch { return "?"; } })()})`, groups, rule, days);
} else console.log("Kein „Wer übt mehr“ mit dieser Klasse.");

// Team-Challenge
const ch = get(`SELECT * FROM challenges WHERE class_id IN (${ph}) AND state IN ('ended', 'running') ORDER BY ends_on DESC, created_at DESC LIMIT 1`, ...classIds);
if (ch) {
  const s = JSON.parse(ch.settings_json);
  const rule = { startsOn: ch.starts_on, endsOn: ch.ends_on, fromHour: s.fromHour ?? 7, toHour: s.toHour ?? 20, capPerBlock: s.capPerBlock ?? 10, capPerKidDay: s.capPerKidDay, unit: s.unit };
  const from = `${addDays(ch.starts_on, -1)}T00:00:00.000Z`, to = `${addDays(ch.ends_on, 2)}T00:00:00.000Z`;
  const days = []; for (let d = ch.starts_on; d <= ch.ends_on; d = addDays(d, 1)) days.push(d);
  const teams = all("SELECT id, name FROM challenge_teams WHERE challenge_id = ? ORDER BY sort", ch.id);
  const groups = teams.map((t) => { const kids = all("SELECT student_id AS id FROM challenge_members WHERE team_id = ?", t.id).map((r) => r.id); const rounds = roundsOf(kids, from, to); return { name: `Team ${t.name}`, kids: kids.length, rounds, gained: count(rounds, rule) }; });
  report(`Team-Challenge: „${ch.title}“, Zustand ${ch.state}`, groups, rule, days);
} else console.log("\nKeine Team-Challenge in dieser Klasse.");
