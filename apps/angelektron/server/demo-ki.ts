// Beispieldaten für „Rückmeldungen → KI-Antworten“ in der Demo: Antworten der Demo-Kinder bei „Nenne ein Gerät“ (offen, von der KI beurteilt,
// von der Lehrkraft entschieden, darunter mehrdeutige wie „Kocher“) und Sätze der Kinder (richtig, falsch, nicht lesbar, korrigiert).
// Alles ausgedacht, ohne echte Kinderdaten und ohne Aufruf einer KI. Läuft in der Transaktion von seedDemoData (server/demo.ts).
import type { GeraeteFrage } from "../src/shared/api-types.ts";
import { get, run, type Db } from "./db.ts";
import { frageSchluessel } from "./ki/daten.ts";
import { sorgeFuerSatzTabelle } from "./ki/satz-daten.ts";
import { normalisiere } from "../src/content/physik/geraete-wissen.ts";

const ET: GeraeteFrage = { art: "umwandlung", eingang: "elektrisch", ziel: "thermisch" };
const EB: GeraeteFrage = { art: "umwandlung", eingang: "elektrisch", ziel: "bewegung" };
const CT: GeraeteFrage = { art: "umwandlung", eingang: "chemisch", ziel: "thermisch" };
const SC: GeraeteFrage = { art: "speicher", energie: "chemisch" };

interface Ein { istGeraet: boolean; eingang: string | null; ziel: string[]; umgebung: string[]; speicher?: string; sicher: boolean }
interface DemoAntwort {
  text: string; frage: GeraeteFrage; kinder: number[]; tage: number;
  /** Urteil der KI (offen = unsicher, ohne Urteil) */
  v: "richtig" | "falsch" | "offen"; ein: Ein | null; vText?: string;
  /** Entscheidung der Lehrkraft */
  lehrkraft?: { v: "richtig" | "falsch"; status: "bestaetigt" | "korrigiert"; text?: string };
}

const ANTWORTEN: DemoAntwort[] = [
  { text: "Kocher", frage: ET, kinder: [2, 4, 8], tage: 1, v: "offen", ein: { istGeraet: true, eingang: "chemisch", ziel: ["thermisch"], umgebung: [], sicher: false } },
  { text: "Kocher", frage: CT, kinder: [1], tage: 1, v: "offen", ein: { istGeraet: true, eingang: "chemisch", ziel: ["thermisch"], umgebung: [], sicher: false } },
  { text: "Heizstrahler", frage: ET, kinder: [0, 5], tage: 2, v: "richtig", ein: { istGeraet: true, eingang: "elektrisch", ziel: ["thermisch", "strahlung"], umgebung: [], sicher: true } },
  { text: "Tauchsieder", frage: ET, kinder: [3], tage: 2, v: "richtig", ein: { istGeraet: true, eingang: "elektrisch", ziel: ["thermisch"], umgebung: [], sicher: true } },
  { text: "Pizza", frage: ET, kinder: [4], tage: 1, v: "falsch", ein: { istGeraet: false, eingang: null, ziel: [], umgebung: [], sicher: true }, vText: "Das ist kein Gerät." },
  { text: "Powerbank", frage: SC, kinder: [2, 7], tage: 3, v: "richtig", ein: { istGeraet: false, eingang: null, ziel: [], umgebung: [], speicher: "chemisch", sicher: false } },
  { text: "Handmixer", frage: EB, kinder: [1, 6, 8], tage: 4, v: "richtig", ein: { istGeraet: true, eingang: "elektrisch", ziel: ["bewegung"], umgebung: ["thermisch"], sicher: true }, lehrkraft: { v: "richtig", status: "bestaetigt" } },
  { text: "Kerze", frage: CT, kinder: [0, 3], tage: 5, v: "falsch", ein: { istGeraet: true, eingang: "chemisch", ziel: ["strahlung"], umgebung: [], sicher: false }, vText: "Das passt nicht zur Frage.", lehrkraft: { v: "richtig", status: "korrigiert" } },
  { text: "Fernseher", frage: ET, kinder: [5], tage: 4, v: "richtig", ein: { istGeraet: true, eingang: "elektrisch", ziel: ["strahlung", "schall"], umgebung: ["thermisch"], sicher: true }, lehrkraft: { v: "falsch", status: "korrigiert", text: "der Fernseher vor allem Licht und Ton liefert" } },
];

interface DemoSatz {
  art: "wandler" | "erhaltung"; kennung: string; aufgabe: string; kind: number; tage: number; text: string;
  v: "richtig" | "falsch" | "unklar"; merkmale: string | null; rueckmeldung: string | null;
  lehrkraft?: { v: "richtig" | "falsch"; text?: string };
}

const SAETZE: DemoSatz[] = [
  { art: "wandler", kennung: "foehn", aufgabe: "Föhn", kind: 0, tage: 1, text: "Der Föhn nimmt elektrische Energie auf und gibt Bewegungsenergie und thermische Energie ab.", v: "richtig", merkmale: "aufgenommen: elektrisch; abgegeben: bewegung, thermisch; an die Umgebung: keine", rueckmeldung: null },
  { art: "wandler", kennung: "foehn", aufgabe: "Föhn", kind: 4, tage: 1, text: "Der Föhn macht aus Wärme Wind.", v: "falsch", merkmale: "aufgenommen: thermisch; abgegeben: bewegung; an die Umgebung: keine; Richtung vertauscht", rueckmeldung: "Schau nochmal, welche Energie der Föhn aufnimmt und welche er abgibt." },
  { art: "wandler", kennung: "mixer", aufgabe: "Mixer (mit Umgebung)", kind: 2, tage: 2, text: "Der Mixer ist schnell und macht Smoothies.", v: "unklar", merkmale: null, rueckmeldung: "Aus deinem Satz konnte ich keine Energiearten lesen. Stell den Satz aus Bausteinen zusammen." },
  { art: "wandler", kennung: "lampe", aufgabe: "Lampe", kind: 6, tage: 3, text: "Die Lampe macht aus Strom Licht und ein bisschen Wärme.", v: "richtig", merkmale: "aufgenommen: elektrisch; abgegeben: strahlung; an die Umgebung: thermisch", rueckmeldung: null, lehrkraft: { v: "richtig" } },
  { art: "wandler", kennung: "lampe", aufgabe: "Lampe", kind: 8, tage: 3, text: "Die Lampe wandelt Energie um.", v: "falsch", merkmale: "aufgenommen: keine; abgegeben: keine; an die Umgebung: keine", rueckmeldung: "Nenne die Energieart, die hineingeht, und die, die herauskommt." },
  { art: "erhaltung", kennung: "flummi", aufgabe: "Flummi", kind: 1, tage: 1, text: "Die Bewegungsenergie ist jetzt thermische Energie im Boden und in der Luft.", v: "richtig", merkmale: "Energiearten: thermisch; Ort Umgebung: ja; genaue Orte: keine; verschwunden: nein", rueckmeldung: null },
  { art: "erhaltung", kennung: "flummi", aufgabe: "Flummi", kind: 3, tage: 1, text: "Die Energie ist weg.", v: "falsch", merkmale: "Energiearten: keine; Ort Umgebung: nein; genaue Orte: keine; verschwunden: ja", rueckmeldung: "Energie geht nie verloren. Sie steckt nur an einem anderen Ort." },
  { art: "erhaltung", kennung: "flummi", aufgabe: "Flummi", kind: 5, tage: 2, text: "Die Energie ist im Ball geblieben und der Ball ist warm.", v: "falsch", merkmale: "Energiearten: thermisch; Ort Umgebung: nein; genaue Orte: ball; verschwunden: nein", rueckmeldung: "Fast: Ein Teil ist beim Aufprall in die Umgebung gegangen.", lehrkraft: { v: "richtig" } },
  { art: "erhaltung", kennung: "flummi", aufgabe: "Flummi", kind: 9, tage: 5, text: "Alles ist Wärme, die weggeht und Schall.", v: "unklar", merkmale: null, rueckmeldung: "Aus deinem Satz konnte ich nichts Sicheres lesen. Stell den Satz aus Bausteinen zusammen." },
];

const kid = (n: number) => `demo-student-${n + 1}`;
const vorTagen = (tage: number, stunde = 10) => { const d = new Date(); d.setUTCDate(d.getUTCDate() - tage); d.setUTCHours(stunde, 15, 0, 0); return d.toISOString(); };

/** ein Ergebnis des Kindes, an dem die Antwort hängt. Es braucht ein Protokoll (log_json), sonst räumt der Server die Antwort beim Start weg
 *  (server/db.ts, purgeOldLogs): das neueste Ergebnis des Kindes (bekommt ein leeres Protokoll, falls es keins hat), sonst ein kleines neues. */
function ergebnisVon(db: Db, userId: string, at: string): number {
  const neu = get<{ id: number; log_json: string | null }>(db, "SELECT id, log_json FROM results WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 1", userId);
  if (neu) {
    if (neu.log_json === null) run(db, "UPDATE results SET log_json = '[]' WHERE id = ?", neu.id);
    return neu.id;
  }
  const r = run(db, "INSERT INTO results (user_id, block_id, level, correct, total, score, created_at, log_json) VALUES (?, 'demo-ki', 1, 1, 1, 100, ?, '[]')", userId, at);
  return Number(r.lastInsertRowid);
}

export function seedDemoKi(db: Db, teacherId: string) {
  sorgeFuerSatzTabelle(db);
  run(db, "DELETE FROM ki_verdicts WHERE id LIKE 'demo-ki-%'");
  ANTWORTEN.forEach((a, i) => {
    const id = `demo-ki-${i + 1}`;
    const at = vorTagen(a.tage);
    const entschieden = a.lehrkraft ?? null;
    const v = entschieden ? entschieden.v : a.v;
    const vText = entschieden ? entschieden.text ?? null : a.vText ?? null;
    run(
      db,
      `INSERT INTO ki_verdicts (id, text_norm, text_raw, frage_key, frage_json, einordnung_json, sicher, quelle, modell, v, v_text, status, decided_by, decided_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id, normalisiere(a.text), a.text, frageSchluessel(a.frage), JSON.stringify(a.frage),
      a.ein ? JSON.stringify({ ...a.ein, modell: "Demo-Modell", anbieter: "Schul-KI" }) : null, a.ein?.sicher ? 1 : 0,
      entschieden ? "lehrkraft" : "ki", a.ein ? "Demo-Modell" : null, v, vText, entschieden ? entschieden.status : "offen",
      entschieden ? teacherId : null, entschieden ? vorTagen(Math.max(0, a.tage - 1), 15) : null, at,
    );
    a.kinder.forEach((k, j) => {
      run(
        db,
        "INSERT INTO ki_answers (id, user_id, result_id, task_no, gap_no, text, verdict_id, v, src, notified_v, created_at) VALUES (?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?)",
        `demo-ki-a${i + 1}-${j + 1}`, kid(k), ergebnisVon(db, kid(k), at), a.text, id, a.v, a.v === "offen" ? "offen" : "ki", entschieden ? v : null, vorTagen(a.tage, 11 + j),
      );
    });
  });
  SAETZE.forEach((s, i) => {
    const l = s.lehrkraft;
    run(
      db,
      `INSERT INTO ki_saetze (id, user_id, art, aufgabe_key, aufgabe, text, v, merkmale, rueckmeldung, created_at, stand, v_ki, lehrkraft_text, decided_by, decided_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      `demo-ki-satz-${i + 1}`, kid(s.kind), s.art, `${s.art}:${s.kennung}`, s.aufgabe, s.text, l ? l.v : s.v, s.merkmale, s.rueckmeldung, vorTagen(s.tage, 13),
      l ? (l.v === s.v ? "bestaetigt" : "korrigiert") : null, l ? s.v : null, l?.text ?? null, l ? teacherId : null, l ? vorTagen(Math.max(0, s.tage - 1), 16) : null,
    );
  });
}
