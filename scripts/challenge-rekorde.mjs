// Rekorde und Kennzahlen des zuletzt gelaufenen „Wer übt mehr“ einer Klasse, als JSON für die Präsentation
// (apps/merici-mathe/docs/praesentation/challenge/). Nur lesen, keine Namen, keine IDs; Kinder-Rekorde ohne Zuordnung.
//   ssh "$SCHULSERVER_HOST" 'docker exec -i -e KLASSE=5a mericimathe node --input-type=module -' < scripts/challenge-rekorde.mjs \
//     > apps/merici-mathe/docs/praesentation/challenge/rekorde.json
// Gezählt wie in der App (Stufe, 2. Versuch halb, keine Zwillinge, Zeitfenster, Deckel je Übung und Tag, Höchstmenge je Kind und Tag,
// Plausibilität: Aufgaben unter 3 s nach der vorigen zählen nicht, Runden mit über 1 h Vorlauf nicht). Nicht nachgerechnet: Themenfilter.
// Zeitpunkte je Aufgabe aus dem Lösungsprotokoll (letzte Prüfung der Aufgabe); ohne Protokoll der Speicherzeitpunkt der Runde.
import { DatabaseSync } from "node:sqlite";
import zlib from "node:zlib";

const KLASSE = process.env.KLASSE ?? "5a";
// Gemeinsamer Merici-Container: eine Datei für alle Fächer (Marke in PRAGMA application_id), Tabellen heißen dort <fach>__<name>.
// Dann muss das Fach angegeben werden: docker exec -i -e FACH=mathe -e KLASSE=5a merici node --input-type=module -
const db = new DatabaseSync(process.env.DATABASE_PATH || "/data/merici.sqlite", { readOnly: true });
const gesamt = db.prepare("PRAGMA application_id").get().application_id === 0x4d455231;
if (gesamt && !/^[a-z]+$/.test(process.env.FACH ?? "")) { console.log("Gemeinsame Datei aller Fächer: bitte FACH=mathe|physik|informatik|musik angeben."); process.exit(1); }
const T = (sql) => (gesamt ? sql.replace(/\b(classes|duel_classes|duels|memberships|results|users)\b/g, (m) => `${process.env.FACH}__${m}`) : sql);
const all = (sql, ...a) => db.prepare(T(sql)).all(...a);
const get = (sql, ...a) => db.prepare(T(sql)).get(...a);

const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
const berlin = (ms) => { const p = Object.fromEntries(fmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), min: Number(p.minute), sec: Number(p.second), clock: `${p.hour}:${p.minute}`, clockSec: `${p.hour}:${p.minute}:${p.second}` }; };
const addDays = (d, n) => { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const r1 = (n) => Math.round(n * 10) / 10;
const short = (name) => String(name).replace(/^Klasse\s*/i, "");
const unpack = (t) => (t == null ? null : t.startsWith("gz:") ? (() => { try { return zlib.gunzipSync(Buffer.from(t.slice(3), "base64")).toString("utf8"); } catch { return null; } })() : t);
const when = (ms) => (ms == null ? null : { iso: new Date(ms).toISOString(), ...berlin(ms) });

// Klasse finden (genauer Name, sonst ähnlich), Duell: zuletzt gelaufen
let classes = all("SELECT id, name FROM classes WHERE name = ?", KLASSE);
if (!classes.length) classes = all("SELECT id, name FROM classes WHERE lower(name) LIKE ?", `%${KLASSE.toLowerCase()}%`);
const ids = classes.map((c) => c.id);
const duel = ids.length ? get(`SELECT d.* FROM duels d JOIN duel_classes dc ON dc.duel_id = d.id WHERE dc.class_id IN (${ids.map(() => "?").join(",")}) AND d.state IN ('ended', 'running') AND d.kind = 'practice' ORDER BY d.ends_on DESC, d.created_at DESC LIMIT 1`, ...ids) : null;
if (!duel) { console.log(JSON.stringify({ error: `Kein „Wer übt mehr“ für ${KLASSE} gefunden` })); process.exit(0); }
const settings = JSON.parse(duel.settings_json).practice ?? {};
const rule = { startsOn: duel.starts_on, endsOn: duel.ends_on, fromHour: settings.fromHour ?? 7, toHour: settings.toHour ?? 20, capPerBlock: settings.capPerBlock ?? 10, capPerKidDay: settings.capPerKidDay, unit: settings.unit ?? "points" };
const focusId = ids.find((id) => get("SELECT 1 AS x FROM duel_classes WHERE duel_id = ? AND class_id = ?", duel.id, id)) ?? ids[0];
const dcs = all("SELECT dc.class_id, c.name FROM duel_classes dc JOIN classes c ON c.id = dc.class_id WHERE dc.duel_id = ? AND dc.accepted_at IS NOT NULL AND dc.declined_at IS NULL ORDER BY c.name", duel.id);
const from = `${addDays(rule.startsOn, -1)}T00:00:00.000Z`, to = `${addDays(rule.endsOn, 2)}T00:00:00.000Z`;
const dates = []; for (let d = rule.startsOn; d <= rule.endsOn; d = addDays(d, 1)) dates.push(d);

/** Aufgaben einer Klasse mit Zeitpunkt, Kind (nur intern), Übung, Punkten (gezählt) und Runden-Intervallen */
function tasksOf(classId) {
  const kids = all("SELECT user_id AS id FROM memberships WHERE class_id = ? AND role = 'student'", classId).map((r) => r.id);
  const alias = new Map(kids.map((k, i) => [k, i]));   // nur Nummern, nie IDs nach außen
  if (!kids.length) return { kids: 0, tasks: [], rounds: [] };
  const rows = all(`SELECT user_id, block_id, title, level, created_at, items_json, log_json FROM results WHERE user_id IN (${kids.map(() => "?").join(",")}) AND created_at >= ? AND created_at < ? AND items_json IS NOT NULL ORDER BY created_at`, ...kids, from, to);
  const tasks = [], rounds = [];
  for (const row of rows) {
    let items; try { items = JSON.parse(row.items_json); } catch { continue; }
    if (!Array.isArray(items) || !items.length) continue;
    const saved = Date.parse(row.created_at);
    let times = null;
    try {
      const log = JSON.parse(unpack(row.log_json) ?? "null");
      if (Array.isArray(log) && log.length === items.length) times = log.map((t) => { const at = (t?.steps ?? []).flatMap((s) => s?.checks ?? []).map((c) => Date.parse(c?.at)).filter(Number.isFinite); return at.length ? { first: Math.min(...at), last: Math.max(...at) } : null; });
    } catch { times = null; }
    const firsts = times ? times.filter(Boolean).map((t) => t.first) : [];
    if (firsts.length && Math.min(...firsts) < saved - 3600_000) continue;   // zurückgehaltene Runde
    const kid = alias.get(row.user_id);
    const start = firsts.length ? Math.min(...firsts) : saved, end = times ? Math.max(...times.filter(Boolean).map((t) => t.last), start) : saved;
    rounds.push({ kid, start, end, timed: firsts.length > 0 });
    items.forEach((it, i) => {
      const t = times?.[i]?.last ?? saved;
      const prev = i > 0 ? times?.[i - 1]?.last ?? null : null;
      const plausible = prev == null || times?.[i] == null || t - prev >= 3000;
      const ok = it && it.twin !== true && (it.outcome === "first" || it.outcome === "second") && plausible;
      const level = [1, 2, 3].includes(it?.level) ? it.level : row.level;
      tasks.push({ kid, at: t, timed: times?.[i] != null, ok, first: it?.outcome === "first", twin: it?.twin === true, key: typeof it?.blockId === "string" ? it.blockId : row.block_id, title: row.title || row.block_id, level, half: it?.outcome === "second", steps: Number.isInteger(it?.steps) ? it.steps : 1 });
    });
  }
  tasks.sort((a, b) => a.at - b.at);
  // zählen wie die App
  const perKey = new Map(), perDay = new Map();
  for (const t of tasks) {
    t.pts = 0;
    if (!t.ok) continue;
    const b = berlin(t.at);
    if (b.day < rule.startsOn || b.day > rule.endsOn || b.hour < rule.fromHour || b.hour >= rule.toHour) continue;
    const k = `${t.kid}|${b.day}|${t.key}`, n = perKey.get(k) ?? 0;
    if (n >= rule.capPerBlock) continue;
    perKey.set(k, n + 1);
    const factor = settings.weightSteps && rule.unit !== "tasks" ? Math.min(2, 1 + 0.5 * Math.max(0, t.steps - 1)) : 1;
    let pts = (rule.unit === "tasks" ? 1 : t.level * factor) * (t.half ? 0.5 : 1);
    const dk = `${t.kid}|${b.day}`, had = perDay.get(dk) ?? 0;
    if (rule.capPerKidDay !== undefined) pts = Math.max(0, Math.min(pts, rule.capPerKidDay - had));
    perDay.set(dk, had + pts);
    t.pts = pts; t.day = b.day; t.counted = pts > 0;
  }
  return { kids: kids.length, tasks, rounds };
}

/** größte Summe in einem gleitenden Fenster (ms) über Ereignisse mit Zeitpunkt und Wert */
function maxWindow(events, ms, value = () => 1) {
  let best = { v: 0, at: null }, sum = 0, j = 0;
  for (let i = 0; i < events.length; i++) {
    sum += value(events[i]);
    while (events[i].at - events[j].at > ms) { sum -= value(events[j]); j++; }
    if (sum > best.v) best = { v: sum, at: events[j].at, until: events[i].at };
  }
  return { value: r1(best.v), from: when(best.at), until: when(best.until) };
}

/** höchste Zahl gleichzeitig übender Kinder (Runden-Intervalle, je Kind zusammengefasst; mind. 1 Minute je Runde) */
function maxOnline(rounds, keyOf = (r) => r.kid) {
  const ev = [];
  for (const r of rounds) { const s = r.start, e = Math.max(r.end, r.start + 60_000); ev.push([s, 1, keyOf(r)], [e, -1, keyOf(r)]); }
  ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const active = new Map(); let best = { n: 0, at: null };
  for (const [t, d, k] of ev) {
    active.set(k, (active.get(k) ?? 0) + d);
    if (active.get(k) <= 0) active.delete(k);
    if (active.size > best.n) best = { n: active.size, at: t };
  }
  return { n: best.n, at: when(best.at) };
}

/** nur der Zeitraum des Duells und sein Zählfenster (die Abfrage holt einen Tag davor und danach mit) */
const inWindow = (ms) => { const b = berlin(ms); return b.day >= rule.startsOn && b.day <= rule.endsOn && b.hour >= rule.fromHour && b.hour < rule.toHour; };

function statsOf(name, all) {
  const data = { kids: all.kids, tasks: all.tasks.filter((t) => inWindow(t.at)), rounds: all.rounds.filter((r) => inWindow(r.start) || inWindow(r.end)) };
  const counted = data.tasks.filter((t) => t.counted);
  const solved = data.tasks.filter((t) => t.ok && !t.twin);
  const tried = data.tasks.filter((t) => !t.twin);
  const points = counted.reduce((s, t) => s + t.pts, 0);
  const active = new Set(counted.map((t) => t.kid)).size;
  const perKidPts = new Map(); for (const t of counted) perKidPts.set(t.kid, (perKidPts.get(t.kid) ?? 0) + t.pts);
  // Kinder-Rekorde (anonym)
  let best5 = { value: 0 }, bestStreak = 0, bestDayPts = 0, bestDayTasks = 0;
  const byKid = new Map(); for (const t of data.tasks) { if (!byKid.has(t.kid)) byKid.set(t.kid, []); byKid.get(t.kid).push(t); }
  for (const list of byKid.values()) {
    const ok = list.filter((t) => t.ok && !t.twin && t.timed);
    const w = maxWindow(ok, 5 * 60_000); if (w.value > best5.value) best5 = w;
    let s = 0; for (const t of list.filter((x) => !x.twin)) { s = t.first ? s + 1 : 0; bestStreak = Math.max(bestStreak, s); }
    const dayPts = new Map(), dayTasks = new Map();
    for (const t of list) if (t.counted) { dayPts.set(t.day, (dayPts.get(t.day) ?? 0) + t.pts); dayTasks.set(t.day, (dayTasks.get(t.day) ?? 0) + 1); }
    bestDayPts = Math.max(bestDayPts, ...dayPts.values(), 0); bestDayTasks = Math.max(bestDayTasks, ...dayTasks.values(), 0);
  }
  const minutes = data.rounds.reduce((s, r) => s + Math.max(1, (r.end - r.start) / 60_000), 0);
  const hours = new Map(); for (const t of counted) { const h = berlin(t.at).hour; hours.set(h, (hours.get(h) ?? 0) + t.pts); }
  const busiest = [...hours.entries()].sort((a, b) => b[1] - a[1])[0];
  const blocks = new Map(); for (const t of solved) { const k = t.title; blocks.set(k, (blocks.get(k) ?? 0) + 1); }
  const lastDay = counted.filter((t) => t.day === rule.endsOn);
  const lastHourPts = lastDay.filter((t) => berlin(t.at).hour >= rule.toHour - 1).reduce((s, t) => s + t.pts, 0);
  return {
    name: short(name), kids: data.kids, active,
    points: r1(points), perKid: r1(points / Math.max(1, data.kids)), perActiveKid: r1(points / Math.max(1, active)),
    solved: solved.length, tried: tried.length, firstTryPct: tried.length ? Math.round((100 * data.tasks.filter((t) => t.first && !t.twin).length) / tried.length) : 0,
    rounds: data.rounds.length, minutes: Math.round(minutes),
    days: dates.map((d) => { const x = counted.filter((t) => t.day === d); return { date: d, points: r1(x.reduce((s, t) => s + t.pts, 0)), kids: new Set(x.map((t) => t.kid)).size, tasks: x.length }; }),
    // Rekorde nur aus Aufgaben mit echtem Zeitstempel (ohne Protokoll hätten alle Aufgaben einer Runde denselben Zeitpunkt)
    maxTasksMinute: maxWindow(solved.filter((t) => t.timed), 60_000), maxPoints5min: maxWindow(counted.filter((t) => t.timed), 5 * 60_000, (t) => t.pts), maxPointsHour: maxWindow(counted.filter((t) => t.timed), 60 * 60_000, (t) => t.pts),
    timedPct: solved.length ? Math.round((100 * solved.filter((t) => t.timed).length) / solved.length) : 0,
    maxOnline: maxOnline(data.rounds.filter((r) => r.timed)),
    earliest: when(solved[0]?.at ?? null), latest: when(solved.at(-1)?.at ?? null),
    busiestHour: busiest ? { hour: busiest[0], points: r1(busiest[1]) } : null,
    lastDayPct: points ? Math.round((100 * lastDay.reduce((s, t) => s + t.pts, 0)) / points) : 0, lastHourPct: points ? Math.round((100 * lastHourPts) / points) : 0,
    kidRecords: { tasks5min: best5.value, streakFirstTry: bestStreak, pointsDay: r1(bestDayPts), tasksDay: bestDayTasks },
    topBlocks: [...blocks.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([title, n]) => ({ title, n })),
    kidsOver100: [...perKidPts.values()].filter((v) => v >= 100).length,
    lastDayHours: Array.from({ length: rule.toHour - rule.fromHour }, (_, i) => { const h = rule.fromHour + i; return { hour: h, points: r1(lastDay.filter((t) => berlin(t.at).hour === h).reduce((s, t) => s + t.pts, 0)) }; }),
    lastHourQuarters: [0, 15, 30, 45].map((m) => r1(lastDay.filter((t) => { const b = berlin(t.at); return b.hour === rule.toHour - 1 && b.min >= m && b.min < m + 15; }).reduce((s, t) => s + t.pts, 0))),
  };
}

const perClass = dcs.map((dc) => ({ dc, data: tasksOf(dc.class_id) }));
const out = {
  duel: { title: duel.title, state: duel.state, startsOn: rule.startsOn, endsOn: rule.endsOn, fromHour: rule.fromHour, toHour: rule.toHour, capPerKidDay: rule.capPerKidDay ?? null },
  focus: short(classes.find((c) => c.id === focusId)?.name ?? KLASSE),
  classes: perClass.map(({ dc, data }) => statsOf(dc.name, data)),
  together: (() => {
    const tasks = perClass.flatMap(({ data }) => data.tasks.filter((t) => t.ok && !t.twin && t.timed && inWindow(t.at)));
    tasks.sort((a, b) => a.at - b.at);
    const rounds = perClass.flatMap(({ dc, data }) => data.rounds.filter((r) => r.timed && (inWindow(r.start) || inWindow(r.end))).map((r) => ({ ...r, cls: dc.class_id })));
    return { solved: perClass.reduce((n, { data }) => n + data.tasks.filter((t) => t.ok && !t.twin && inWindow(t.at)).length, 0), maxTasksMinute: maxWindow(tasks, 60_000), maxOnline: maxOnline(rounds, (r) => `${r.cls}|${r.kid}`) };
  })(),
  winnerByScript: null,
  note: "Werte nach den Zählregeln der App nachgerechnet (ohne Themenfilter); das offizielle Ergebnis zeigt die App.",
};
const ranked = [...out.classes].sort((a, b) => b.perKid - a.perKid);
out.winnerByScript = ranked[0] && ranked[1] && ranked[0].perKid !== ranked[1].perKid ? ranked[0].name : null;
console.log(JSON.stringify(out, null, 2));
