// Synthetische Daten für die lokale Vorschau der einheitlichen Anmeldung (scripts/vorschau-konto.sh). Alles ist erfunden:
// Namen, Klassen, Aufgaben, Zeiten. Nie echte Daten, nie eine Kopie eines Servers.
//
// Die Daten entstehen mit den echten Funktionen der Apps und des Kerns (openDatabase mit Schema-Anlage, provisionUser, kontoNachLogin,
// konten-verknüpfen, Klassenleitung, Sperre), nur die Übungsrunden und Hausaufgaben schreibt das Skript wie die Demo der Apps selbst.
// Jedes Fach läuft in einem eigenen Prozess im Ordner der App, damit @app auf die richtige App zeigt (wie uebersicht-saat.ts in den Tests):
//   cd apps/merici-mathe && MERICI_FACH=mathe FAECHER=mathe,physik,informatik,musik KONTO_SCHICHT=an \
//     npx tsx ../../packages/kern/scripts/vorschau-konto-daten.ts <datei> <fach> [letztes] [<personen.json>]
// Das letzte Fach (musik) legt zusätzlich die Klassenleitungen, Vorschläge, Anträge und Sperren an und schreibt, wenn ein vierter Wert
// angegeben ist, die Anmeldedaten der Rollen (Claims des Mock-Anbieters) und die Schlüssel für die Adressen als JSON.

import fs from "node:fs";
import crypto from "node:crypto";
import { Hono } from "hono";

const [datei, fach, letztes, personenDatei] = process.argv.slice(2);
if (!datei || !fach) { console.error("Aufruf: vorschau-konto-daten.ts <datei> <fach> [letztes] [<personen.json>]"); process.exit(2); }

// ---------------------------------------------------------------------------------------------------------------------------------
// Welt (rein, ohne Datenbank): gleich in jedem Fach-Prozess

const FAECHER = ["mathe", "physik", "informatik", "musik"] as const;
type Fach = (typeof FAECHER)[number];

/** Zufall aus einem Text: stabil, ohne Zustand */
const hash = (...teile: (string | number)[]): number => crypto.createHash("sha256").update(teile.join("|")).digest().readUInt32BE(0) / 0x1_0000_0000;
const waehle = <T>(liste: readonly T[], ...schluessel: (string | number)[]): T => liste[Math.floor(hash(...schluessel) * liste.length)]!;
const uuidVon = (...teile: (string | number)[]): string => {
  const h = crypto.createHash("sha256").update(teile.join("|")).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const mulberry = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const VORNAMEN = ["Aaron", "Amelie", "Anouk", "Ben", "Bruno", "Carla", "Cem", "Dana", "Eliah", "Elin", "Emre", "Fenja", "Filip", "Frida", "Gustav", "Hanna", "Ilvy", "Jannis", "Jasmin", "Jonte", "Kaan", "Karla", "Lasse", "Leni", "Levi", "Lotta", "Malte", "Mara", "Mats", "Mila", "Nele", "Niklas", "Nora", "Olivia", "Oskar", "Pia", "Quentin", "Rafael", "Romy", "Samir", "Sanja", "Silas", "Svea", "Tamo", "Thea", "Tilo", "Ugo", "Vera", "Wanja", "Xaver", "Yara", "Yannik", "Zoe", "Amir", "Bente", "Dario", "Enna", "Fiete", "Greta", "Henri", "Ida", "Juna", "Kasimir", "Lilja", "Milan", "Naomi", "Ole", "Paula", "Rhea", "Sven", "Tessa", "Uwe", "Viola", "Willem", "Zara"];
const NACHNAMEN = ["Abendroth", "Bachmeier", "Brandtstetter", "Dornfeld", "Eckhardt-Lenz", "Falkenrath", "Gerlinger", "Hasenclever", "Ilgner", "Jaspersen", "Kellnerhof", "Lindqvist", "Marwitz", "Nordmeyer", "Ostermann", "Pfannkuch", "Quast", "Rautenberg", "Sandmeier", "Tiedemann", "Uhlenbrock", "Vossberg", "Wellenkamp", "Zimmerling", "Ahlbrecht", "Bergfeld", "Clausnitzer", "Drewitz", "Eilers", "Fuchsloch", "Grünewald", "Hollmann", "Imhoff", "Jungbluth", "Kaltenbach", "Lüttge", "Mohnhaupt", "Neuhaus", "Oldenburger", "Pahlke", "Rothfuss", "Steinbrecher", "Thalmann", "Urbanek", "Veltrup", "Wiesinger", "Yilmaz-Roth", "Zeller", "Ammermann", "Brüggemann", "Dahlke", "Engelke", "Feldkamp", "Gutsmuths", "Hellwege", "Kordes", "Lohmeyer", "Meyerhoff", "Niehaus", "Ostwald", "Purwien", "Reinecke", "Sievers", "Trautwein", "Vahlkamp", "Westerhoff"];

interface KlasseDef { name: string; jahrgang: number; kinder: number; faecher: Fach[]; /** Fächer ohne Zuweisungen: nur gelegentliches freies Üben */ ohneZuweisung?: Fach[]; /** Zuweisungen erst in den letzten Wochen */ spaetEingestiegen?: Fach[]; /** für das Klassenblatt ergänzt: Kinder erst am Ende angelegt, damit alle anderen gleich bleiben */ ergaenzt?: true }
const KLASSEN: KlasseDef[] = [
  { name: "Klasse5a", jahrgang: 5, kinder: 26, faecher: ["mathe", "informatik", "musik"] },
  { name: "Klasse6b", jahrgang: 6, kinder: 24, faecher: ["mathe", "informatik", "musik"] },
  { name: "Klasse7a", jahrgang: 7, kinder: 28, faecher: ["mathe", "physik", "informatik", "musik"] },
  { name: "Klasse7c", jahrgang: 7, kinder: 27, faecher: ["mathe", "physik", "informatik", "musik"] },
  { name: "Klasse8b", jahrgang: 8, kinder: 22, faecher: ["mathe", "physik", "informatik"] },
  { name: "Klasse9a", jahrgang: 9, kinder: 25, faecher: ["mathe", "physik", "informatik"], spaetEingestiegen: ["informatik"] },
  { name: "Klasse10c", jahrgang: 10, kinder: 19, faecher: ["mathe", "physik"], ohneZuweisung: ["physik"] },
  { name: "Klasse11a", jahrgang: 11, kinder: 15, faecher: ["mathe", "physik", "informatik"] },
  // Klassenblatt für den Elternabend: eine Klasse mit nur einem Fach und eine mit zu wenigen Kindern (unter 5)
  { name: "Klasse5b", jahrgang: 5, kinder: 23, faecher: ["mathe"], ergaenzt: true },
  { name: "Klasse6d", jahrgang: 6, kinder: 4, faecher: ["mathe"], ergaenzt: true },
];
const klasseUuid = (k: KlasseDef) => uuidVon("klasse", k.name);
const klasseKey = (k: KlasseDef) => `uuid:${klasseUuid(k)}`;
const gruppe = (k: KlasseDef, i: number) => ({ id: 100 + i, uuid: klasseUuid(k), act: k.name.toLowerCase(), name: k.name });

const ADMIN_UUID = "a0000000-0000-4000-8000-000000000001";
const ADMIN2_UUID = "a0000000-0000-4000-8000-000000000002";

interface LehrDef { key: string; name: string; uuid: string; unterricht: Partial<Record<Fach, string[]>> }
const LEHRKRAEFTE: LehrDef[] = [
  { key: "ada", name: "Ada Weidenfeld", uuid: ADMIN_UUID, unterricht: { mathe: ["Klasse7c", "Klasse9a"], physik: ["Klasse7c", "Klasse9a"], informatik: ["Klasse7c"] } },
  { key: "lena", name: "Lena Hartwig", uuid: uuidVon("lehrkraft", "lena"), unterricht: { mathe: ["Klasse5a", "Klasse6b"], physik: ["Klasse7a"] } },
  { key: "lars", name: "Lars Eichwald", uuid: uuidVon("lehrkraft", "lars"), unterricht: { mathe: ["Klasse8b", "Klasse10c", "Klasse11a"], physik: ["Klasse8b", "Klasse10c", "Klasse11a"], informatik: ["Klasse8b"] } },
  { key: "tina", name: "Tina Rosenau", uuid: uuidVon("lehrkraft", "tina"), unterricht: { informatik: ["Klasse5a", "Klasse6b", "Klasse9a"], musik: ["Klasse5a", "Klasse6b", "Klasse7c"] } },
  { key: "mona", name: "Mona Falkenrath", uuid: ADMIN2_UUID, unterricht: { informatik: ["Klasse11a"], musik: ["Klasse6b"] } },
  // Klassenlehrkraft ohne Admin-Recht, Schulleitung (Recht „schulzahlen“, unterrichtet keine Klasse) und Lehrkraft mit der Rolle „MCP“
  { key: "kai", name: "Kai Brinkhoff", uuid: uuidVon("lehrkraft", "kai"), unterricht: { mathe: ["Klasse7a"], informatik: ["Klasse7a"], musik: ["Klasse7a"] } },
  { key: "sabine", name: "Sabine Ostheim", uuid: uuidVon("lehrkraft", "sabine"), unterricht: { mathe: [] } },
  { key: "nils", name: "Nils Amberg", uuid: uuidVon("lehrkraft", "nils"), unterricht: { mathe: ["Klasse10c", "Klasse5b", "Klasse6d"], physik: ["Klasse10c"] } },
];
const lehrClaims = (l: LehrDef) => ({
  sub: `vorschau-l-${l.key}`, "iserv:uuid": l.uuid, name: l.name, preferred_username: l.key, roles: ["Lehrer"],
  groups: Object.fromEntries([...new Set(Object.values(l.unterricht).flat())].map((n) => { const i = KLASSEN.findIndex((k) => k.name === n); return [String(100 + i), gruppe(KLASSEN[i]!, i)]; })),
});

interface Kind {
  nr: number; klasse: KlasseDef; klassenIndex: number; name: string; sub: string; uuid: string;
  faecher: Fach[];
  /** keine Übungsrunde in keinem Fach (nie geübt) */
  inaktiv: boolean;
  /** stärker, normal, schwächer, später abgesprungen */
  typ: "stark" | "normal" | "schwach" | "abgesprungen";
  ability: number; perWeek: number; reliable: number;
  /** Fächer, in denen das Kind nicht mit dem Konto verknüpft ist (Fach-Person ohne Konto-Zuordnung) */
  ohneKonto: Fach[];
  /** Fächer, in denen das Kind mit anderer Kennung angemeldet ist (zweite Konto-Person, Vorschlag zum Verknüpfen) */
  zweitKennung: Fach[];
}
const kinder: Kind[] = [];
{
  const genutzt = new Set<string>();
  let nr = 0;
  const legeKinderAn = (klasse: KlasseDef, klassenIndex: number) => {
    for (let j = 0; j < klasse.kinder; j++, nr++) {
      let name = "";
      for (let versuch = 0; ; versuch++) {
        name = `${waehle(VORNAMEN, "vor", nr, versuch)} ${waehle(NACHNAMEN, "nach", nr, versuch)}`;
        if (!genutzt.has(name)) break;
      }
      genutzt.add(name);
      // Klasse7c, erstes Kind: der Kind-Zugang der Vorschau, in drei Fächern und aktiv
      const demoKind = klasse.name === "Klasse7c" && j === 0;
      let faecher = klasse.faecher.filter((f) => f === "mathe" ? hash("fach", nr, f) < 0.93 : hash("fach", nr, f) < 0.55);
      if (demoKind) faecher = ["mathe", "physik", "informatik"];
      if (!faecher.length) faecher = ["mathe"];
      const wurf = hash("typ", nr);
      const typ: Kind["typ"] = wurf < 0.12 ? "stark" : wurf < 0.62 ? "normal" : wurf < 0.82 ? "schwach" : "abgesprungen";
      const inaktiv = !demoKind && hash("inaktiv", nr) < 0.09;
      const ohneKonto = faecher.length > 1 && !demoKind && hash("ohneKonto", nr) < 0.1 ? [waehle(faecher.filter((f) => f !== "mathe"), "okf", nr) ?? faecher[1]!] : [];
      const zweitKennung = faecher.length > 1 && !demoKind && ohneKonto.length === 0 && hash("zweit", nr) < 0.05 ? [faecher[faecher.length - 1]!] : [];
      kinder.push({
        nr, klasse, klassenIndex, name, sub: `vorschau-k-${String(nr).padStart(3, "0")}`, uuid: uuidVon("kind", nr), faecher, inaktiv, typ,
        ability: typ === "stark" ? 0.9 : typ === "normal" ? 0.72 : typ === "schwach" ? 0.45 : 0.62,
        perWeek: typ === "stark" ? 3.2 : typ === "normal" ? 1.8 : typ === "schwach" ? 1.0 : 2.0,
        reliable: typ === "stark" ? 0.95 : typ === "normal" ? 0.8 : typ === "schwach" ? 0.45 : 0.7,
        ohneKonto: ohneKonto as Fach[], zweitKennung: zweitKennung as Fach[],
      });
    }
  };
  KLASSEN.forEach((klasse, i) => { if (!klasse.ergaenzt) legeKinderAn(klasse, i); });
  // Zwei feste Kinder in Klasse7a für die Gesprächsbögen, am Ende, damit die anderen Kinder gleich bleiben: eines in Informatik nicht verknüpft, eines neu,
  // nur in Musik und noch ohne Übung und Hausaufgaben („keine Übungsdaten“)
  const klassenIndex = KLASSEN.findIndex((k) => k.name === "Klasse7a");
  kinder.push({
    nr, klasse: KLASSEN[klassenIndex]!, klassenIndex, name: "Ole Ohlsen", sub: `vorschau-k-${String(nr).padStart(3, "0")}`, uuid: uuidVon("kind", nr), faecher: ["mathe", "informatik"], inaktiv: false, typ: "normal",
    ability: 0.72, perWeek: 1.8, reliable: 0.8, ohneKonto: ["informatik"], zweitKennung: [],
  });
  nr++;
  kinder.push({
    nr, klasse: KLASSEN[klassenIndex]!, klassenIndex, name: "Neela Neuhoff", sub: `vorschau-k-${String(nr).padStart(3, "0")}`, uuid: uuidVon("kind", nr), faecher: ["musik"], inaktiv: true, typ: "normal",
    ability: 0.7, perWeek: 0, reliable: 0, ohneKonto: [], zweitKennung: [],
  });
  nr++;
  KLASSEN.forEach((klasse, i) => { if (klasse.ergaenzt) legeKinderAn(klasse, i); });
}
const neuesKind = kinder.find((k) => k.name === "Neela Neuhoff")!;
const kindClaims = (k: Kind, f: Fach) => {
  const zweit = k.zweitKennung.includes(f);
  return {
    sub: zweit ? `${k.sub}-b` : k.sub, "iserv:uuid": zweit ? uuidVon("kind-b", k.nr) : k.uuid, name: k.name, preferred_username: k.sub.replace("vorschau-", ""),
    roles: ["Schüler"], groups: { [String(100 + k.klassenIndex)]: gruppe(k.klasse, k.klassenIndex) },
  };
};
const demoKind = kinder.find((k) => k.klasse.name === "Klasse7c")!;
/** Kinder der Klasse7c mit Anmeldecodes für alle Fächer (Mathe und Physik, mit Konto, ohne zweite Kennung): das erste bekommt zwei Codes */
const codeKinder = kinder.filter((k) => k.klasse.name === "Klasse7c" && k.nr !== demoKind.nr && !k.inaktiv && k.faecher.includes("mathe") && k.faecher.includes("physik") && !k.ohneKonto.length && !k.zweitKennung.length).slice(0, 3);

// ---------------------------------------------------------------------------------------------------------------------------------
// Datenbank des Fachs

delete process.env.MERICI_TEST_PRAEFIX;
process.env.MERICI_LAYOUT = "2";
process.env.MERICI_FACH = fach;
const { openDatabase, run, transaction } = await import("@app/server/db.ts");
const { config, DEFAULT_CLASS_GROUP_PATTERN, normalizeName } = await import("@app/server/config.ts");
const { provisionUser } = await import("@app/server/provisioning.ts");
const { loadBlockCatalog, saveBlockState } = await import("@app/server/blocks.ts");
const { applyRun, initialBlockState, runScore, clampLevel } = await import("@app/src/content/progress.ts");
const { kontoNachLogin } = await import("../server/konto/personen.ts");
const { schreibeKlassen } = await import("../server/konto/klasse.ts");
const { trageKlasseEin, beantrageKlasse } = await import("../server/konto/klassenlehrkraft.ts");
const { legeVorschlagAn, schluesselVon } = await import("../server/konto/vorschlaege.ts");
const { legeVerknuepfungsVorschlagAn } = await import("../server/konto/uebersicht-daten.ts");
const { sperren } = await import("../server/konto/operationen.ts");
const { schuljahrVon } = await import("../server/konto/uhr.ts");
const { legeKontoSitzungAn } = await import("../server/konto/sitzung.ts");

const options = { teacherRoles: ["Lehrer"].map(normalizeName), teacherGroups: [], classPattern: new RegExp(DEFAULT_CLASS_GROUP_PATTERN, "i"), classAllowlist: [], secret: "vorschau" };
const db = openDatabase(datei) as unknown as import("node:sqlite").DatabaseSync;
const roh = (db as unknown as { roh(): import("node:sqlite").DatabaseSync }).roh();
const f = fach as Fach;

const TAG = 86_400_000;
/** Zeitpunkt vor `tage` Tagen, auf einen Werktag gelegt (Wochenende rutscht auf den Freitag davor) */
function vor(tage: number, stunde = 15, minute = 0): string {
  const d = new Date(Date.now() - tage * TAG);
  d.setHours(stunde, minute, 0, 0);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() - 1);
  return d.toISOString();
}
const datum = (tage: number) => new Date(Date.now() + tage * TAG).toLocaleDateString("sv-SE");

// Personen: Lehrkräfte zuerst (sie stehen in den Klassen als Lehrkräfte), dann die Kinder
const lehrId = new Map<string, string>();
for (const l of LEHRKRAEFTE) {
  if (!l.unterricht[f]) continue;
  const claims = lehrClaims(l);
  const id = provisionUser(db as never, claims, options).user.id;
  kontoNachLogin(db, { userId: id, rolle: "teacher", sub: claims.sub, uuid: l["uuid"] });
  lehrId.set(l.key, id);
}
const kindId = new Map<number, string>();
for (const k of kinder) {
  if (!k.faecher.includes(f)) continue;
  const claims = kindClaims(k, f);
  const id = provisionUser(db as never, claims, options).user.id;
  kindId.set(k.nr, id);
  if (!k.ohneKonto.includes(f)) kontoNachLogin(db, { userId: id, rolle: "student", sub: claims.sub, uuid: claims["iserv:uuid"] });
  if (k.inaktiv) run(db as never, "UPDATE users SET has_logged_in = 0, last_login_at = NULL WHERE id = ?", id);
}
const klassenId = (name: string) => (roh.prepare(`SELECT id FROM ${f}__classes WHERE name = ?`).get(name) as { id: string } | undefined)?.id;

// Übungen und Hausaufgaben
let katalog = await loadBlockCatalog();
// Ein Fach im Aufbau (Musik) hat nur Entwürfe: wie ein Admin sie für alle veröffentlichen würde, damit es Übungen zum Üben gibt
if ([...katalog.values()].filter((b) => b.ready).length < 20) {
  const { setPublishedState, readPublished } = await import("../server/entwurf.ts");
  const inhalt = (await import("@app/src/content/index.ts")) as unknown as { books: { chapters: { id?: string; number?: string; sections: { blocks: { id: string }[] }[] }[] }[] };
  for (const buch of inhalt.books) for (const kapitel of buch.chapters) {
    setPublishedState(db as never, "chapter", kapitel.id ?? kapitel.number ?? "", true, null);
    for (const abschnitt of kapitel.sections) for (const b of abschnitt.blocks) setPublishedState(db as never, "block", b.id, true, null);
  }
  katalog = await loadBlockCatalog(readPublished(db as never));
}
const bereit = [...katalog.values()].filter((b) => b.ready && !b.draft && !b.knobeln && !b.withdrawn).sort((a, b) => a.order - b.order);
const bloeckeFuer = (jahrgang: number) => {
  const passend = bereit.filter((b) => b.grade === jahrgang);
  return passend.length >= 12 ? passend : bereit;
};

type Ausgang = "first" | "second" | "failed";
const WOCHEN = 8;
const zustand = new Map<string, ReturnType<typeof initialBlockState> & { sessions: number }>();
let rundenGesamt = 0;
let hausaufgabenGesamt = 0;

function runde(userId: string, block: (typeof bereit)[number], stufe: 1 | 2 | 3, anzahl: number, assignmentId: string | null, zeit: string, faehigkeit: number, zufall: () => number) {
  const level = clampLevel(stufe, block.levels);
  const items: { level: typeof level; outcome: Ausgang }[] = [];
  for (let i = 0; i < anzahl; i++) {
    const p = Math.max(0.1, faehigkeit - 0.18 * (level - 1));
    const r = zufall();
    items.push({ level, outcome: r < p ? "first" : r < p + 0.5 * (1 - p) ? "second" : "failed" });
  }
  const schluessel = `${userId}|${block.id}`;
  const vorher = zustand.get(schluessel) ?? { ...initialBlockState(block, level), sessions: 0 };
  const nachher = { ...applyRun(vorher, items, block, zeit), sessions: vorher.sessions + 1 };
  zustand.set(schluessel, nachher);
  run(
    db as never,
    "INSERT INTO results (user_id, block_id, level, assignment_id, correct, total, score, created_at, items_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    userId, block.id, level, assignmentId, items.filter((i) => i.outcome !== "failed").length, items.length, runScore(items), zeit, JSON.stringify(items),
  );
  rundenGesamt++;
}

transaction(db as never, () => {
  for (const klasse of KLASSEN) {
    if (!klasse.faecher.includes(f)) continue;
    const cid = klassenId(klasse.name);
    if (!cid) continue;
    const zufall = mulberry(Math.floor(hash("klasse", f, klasse.name) * 2 ** 31));
    const lehrer = LEHRKRAEFTE.find((l) => l.unterricht[f]?.includes(klasse.name));
    const lehrerId = lehrer ? lehrId.get(lehrer.key) ?? null : null;
    // Die unterrichtende Lehrkraft hat die Klasse übernommen (betreut sie): Einstellungen, Anmeldecodes, keine Anzeige „fremde Klasse“
    if (lehrerId) run(db as never, "UPDATE classes SET owner_id = ? WHERE id = ? AND owner_id IS NULL", lehrerId, cid);
    const bloecke = bloeckeFuer(klasse.jahrgang);
    const mitglieder = kinder.filter((k) => k.klasse === klasse && k.faecher.includes(f));
    const ohneZuweisung = klasse.ohneZuweisung?.includes(f) ?? false;
    const spaet = klasse.spaetEingestiegen?.includes(f) ?? false;
    // Die Klasse kommt im Buch voran: je Woche ein Stück
    const fensterStart = (woche: number) => Math.min(Math.max(0, bloecke.length - 5), Math.floor(((woche) / WOCHEN) * Math.max(1, bloecke.length - 5)));
    const wochenTage = (woche: number) => (WOCHEN - woche) * 7; // Tage vor heute am Montag der Woche (grob)

    // Wochenhausaufgabe: angelegt am Montag, fällig am nächsten Montag; dazu zwei, die noch laufen
    const aufgaben: { id: string; block: (typeof bereit)[number]; level: 1 | 2; angelegt: number; faellig: number }[] = [];
    if (!ohneZuweisung) {
      for (let w = spaet ? WOCHEN - 3 : 0; w < WOCHEN; w++) {
        const start = fensterStart(w);
        const block = bloecke[Math.min(bloecke.length - 1, start + (w % 3))]!;
        const angelegt = wochenTage(w);
        aufgaben.push({ id: crypto.randomUUID(), block, level: block.levels.includes(2) && w % 3 === 2 ? 2 : 1, angelegt, faellig: angelegt - 7 });
      }
      for (const [versatz, frist] of [[1, 4], [3, 9]] as const) {
        const block = bloecke[Math.min(bloecke.length - 1, fensterStart(WOCHEN) + versatz)]!;
        aufgaben.push({ id: crypto.randomUUID(), block, level: 1, angelegt: versatz, faellig: -frist });
      }
    }
    for (const a of aufgaben) {
      run(
        db as never,
        "INSERT INTO assignments (id, class_id, block_id, level, count, due_date, note, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        a.id, cid, a.block.id, clampLevel(a.level, a.block.levels), 6, datum(-a.faellig), a.faellig === a.angelegt - 7 && a.angelegt % 14 === 0 ? "Bitte vor der Stunde erledigen." : null, lehrerId, vor(a.angelegt, 8, 10),
      );
      hausaufgabenGesamt++;
      // das neue Kind bekommt die Hausaufgaben der Klasse in Musik nicht
      if (mitglieder.includes(neuesKind)) {
        run(db as never, "UPDATE assignments SET audience = 'students' WHERE id = ?", a.id);
        for (const k of mitglieder) if (k !== neuesKind) run(db as never, "INSERT INTO homework_recipients (assignment_id, user_id, created_at) VALUES (?, ?, ?)", a.id, kindId.get(k.nr)!, vor(a.angelegt, 8, 10));
      }
    }

    // Übungsrunden je Kind
    for (const k of mitglieder) {
      if (k.inaktiv) continue;
      const uid = kindId.get(k.nr)!;
      // einzelne Kinder sind nur in einem Teil der Fächer aktiv
      const fachFaktor = 0.5 + hash("faktor", k.nr, f) * 0.9;
      const bis = k.typ === "abgesprungen" ? 21 + Math.floor(hash("stop", k.nr, f) * 14) : 0; // Tage ohne Aktivität am Ende
      const aktiv = (tage: number) => tage >= bis;
      for (const a of aufgaben) {
        if (!aktiv(Math.max(1, a.angelegt - 1))) continue;
        const u = hash("ha", k.nr, f, a.id.slice(0, 8));
        const rel = k.reliable * (0.75 + fachFaktor * 0.25);
        const faelligVorbei = a.faellig > 0;
        if (faelligVorbei) {
          const tag = u < rel * 0.72 ? a.angelegt - 1 - Math.floor(hash("tag", k.nr, a.id.slice(0, 6)) * 5)
            : u < rel * 0.95 ? Math.max(1, a.faellig - 1 - Math.floor(hash("spaet", k.nr, a.id.slice(0, 6)) * 4))
            : null;
          if (tag !== null && tag >= 0) runde(uid, a.block, a.level, 6, a.id, vor(tag, 14 + Math.floor(hash("std", k.nr, a.id.slice(0, 6)) * 5)), k.ability, zufall);
        } else if (u < rel * 0.45) {
          runde(uid, a.block, a.level, 6, a.id, vor(Math.max(0, a.angelegt - 1), 15), k.ability, zufall);
        }
      }
      // freies Üben
      for (let tag = WOCHEN * 7; tag >= 1; tag--) {
        if (!aktiv(tag)) continue;
        if (zufall() > (k.perWeek * fachFaktor * (ohneZuweisung ? 0.25 : 1)) / 7) continue;
        const stelle = Math.min(bloecke.length - 1, fensterStart((WOCHEN * 7 - tag) / 7) + Math.floor(zufall() * 4));
        runde(uid, bloecke[stelle]!, k.typ === "stark" && zufall() < 0.5 ? 2 : 1, 6, null, vor(tag, 15 + Math.floor(zufall() * 4), Math.floor(zufall() * 50)), k.ability, zufall);
      }
    }
  }
  for (const [schluessel, s] of zustand) saveBlockState(db as never, schluessel.split("|")[0]!, s as never);
});

// Anmeldecodes für alle Fächer (Paket 15): Ada stellt in Mathe drei Kindern der Klasse7c einen Code aus, in Physik dem ersten davon einen
// zweiten (in der Mathe-Liste steht er als weiterer Code, in der Verwaltung hat die Person zwei Codes). Braucht KONTO_CODE_GEHEIMNIS wie der Verteiler.
let codes = 0;
if (f === "mathe" || f === "physik") {
  const { kontoKontext } = await import("../server/konto/sitzung.ts");
  const { stelleKontoCodeAus } = await import("../server/konto/codes.ts");
  const k = kontoKontext(db, false);
  const ada = lehrId.get("ada");
  if (k?.codeGeheimnis && ada) {
    for (const kind of f === "mathe" ? codeKinder : codeKinder.slice(0, 1)) {
      const uid = kindId.get(kind.nr);
      if (uid && stelleKontoCodeAus(k, uid, ada, new Date(Date.now() - (f === "mathe" ? 3 : 1) * TAG))) codes++;
    }
  }
}

// Rollen je Fach (Paket 17.2): Tina ist Fach-Admin in Informatik (Zeile in der Datenbank), Nils hat „MCP“ in zwei Fächern, dazu einzelne Fachrechte.
// Ada und Mona sind Admins aus der Betreibereinstellung (ADMIN_ACCOUNTS in vorschau-konto-start.ts).
{
  const { setRoleIntern } = await import("../server/rights.ts");
  const ROLLEN: Record<string, Partial<Record<Fach, ("admin" | "mcp" | "review" | "author")[]>>> = {
    tina: { informatik: ["admin", "mcp"], musik: ["review"] },
    nils: { mathe: ["author", "mcp"], physik: ["mcp"] },
    lars: { mathe: ["review"], physik: ["review", "author"] },
  };
  for (const [key, jeFach] of Object.entries(ROLLEN)) {
    const id = lehrId.get(key);
    if (!id) continue;
    const ziel = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
    for (const rolle of jeFach[f] ?? []) setRoleIntern(db as never, ziel as never, rolle as never, true, lehrId.get("ada") ?? null);
  }
}

// Offene Rückmeldungen und Prüfungen (Zahlen im Fach-Teil der Verwaltung), freigeschaltete Adressen für Anmeldecodes (Adressen aus dem
// Dokumentationsbereich 192.0.2.0/24 und 198.51.100.0/24)
{
  const RUECKMELDUNGEN: Record<Fach, [kind: "report" | "suggestion" | "feedback", category: string, comment: string][]> = {
    mathe: [["report", "task", "Die Beschriftung der Achse fehlt."], ["report", "hint", "Der zweite Tipp passt nicht zur Aufgabe."], ["report", "solution", "Im Lösungsweg fehlt ein Schritt."], ["suggestion", "other", "Mehr Aufgaben zum Überschlagen."], ["feedback", "idea", "Ein dunkles Design wäre schön."]],
    physik: [["report", "input", "Meine Einheit wird nicht angenommen."], ["feedback", "bug", "Das Bild lädt manchmal langsam."]],
    informatik: [["report", "task", "Die Aufgabe ist schwer zu verstehen."], ["report", "feedback", "Die Rückmeldung nennt den falschen Block."], ["suggestion", "other", "Eine Übung zu Listen."]],
    musik: [],
  };
  const melder = [...kindId.values()];
  RUECKMELDUNGEN[f].forEach(([kind, category, comment], i) => {
    const lehrkraft = kind === "suggestion";
    run(
      db as never, "INSERT INTO reports (id, created_at, user_id, role, block_id, level, kind, category, comment) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      crypto.randomUUID(), vor(i + 1, 11), lehrkraft ? [...lehrId.values()][0]! : melder[i * 7]!, lehrkraft ? "teacher" : "student",
      kind === "report" ? bereit[i * 3]!.id : null, kind === "report" ? 1 : null, kind, category, comment,
    );
  });
  const pruefer = [...lehrId.values()][0]!;
  for (const b of bereit.slice(0, { mathe: 2, physik: 1, informatik: 2, musik: 0 }[f])) {
    run(
      db as never, "INSERT INTO task_reviews (block_id, level, aspect, status, note, reviewer_id, fingerprint, created_at, updated_at) VALUES (?, 1, 'hints', 'problem', ?, ?, ?, ?, ?)",
      b.id, "Der Tipp verrät die Lösung.", pruefer, "vorschau", vor(3, 12), vor(3, 12),
    );
  }
  const adressen = { mathe: ["192.0.2.10", "198.51.100.0/24"], physik: ["192.0.2.10"], informatik: ["192.0.2.10", "192.0.2.24"], musik: [] }[f];
  if (adressen.length) run(db as never, "INSERT INTO app_settings (key, value, updated_by, updated_at) VALUES ('code-trusted-ips', ?, NULL, ?)", JSON.stringify(adressen), vor(20));
}

// Einstellungen des Kindes für alle Fächer mit einer Abweichung (Paket 17.5): In Informatik, dem letzten Fach des Kindes, gibt es alle Zuordnungen
if (f === "informatik") {
  const { setzeKontoEinstellung } = await import("../server/konto/person-einstellung.ts");
  const uid = kindId.get(demoKind.nr)!;
  for (const [s, fa, wert] of [["pad_layout", null, "block"], ["text_font", null, "lexend"], ["math_font", null, "fira"], ["pad_layout", "physik", "float"]] as const) {
    if (!setzeKontoEinstellung(db, uid, s, fa, wert)) throw new Error(`Einstellung ${s} des Kindes nicht gesetzt`);
  }
}

// Lehrkräfte: wer in welcher Klasse unterrichtet, ist mit den Claims schon angelegt (Mitgliedschaft über die Gruppen). Im Fach, in dem sie
// eine Klasse nicht unterrichten, sind sie trotzdem Mitglied der Gruppe, wie bei einem echten Anmeldeanbieter.
console.log(`${f}: ${kindId.size} Kinder, ${lehrId.size} Lehrkräfte, ${rundenGesamt} Runden, ${hausaufgabenGesamt} Hausaufgaben${codes ? `, ${codes} Anmeldecodes` : ""}`);

// ---------------------------------------------------------------------------------------------------------------------------------
// Nach dem letzten Fach: alles, was Konto-Personen über Fächer hinweg braucht

if (letztes === "letztes") {
  const personVonSub = (sub: string) => (roh.prepare("SELECT person_id FROM konto__identitaet WHERE sub = ? LIMIT 1").get(sub) as { person_id: string } | undefined)?.person_id ?? null;
  const person = (l: LehrDef) => personVonSub(lehrClaims(l).sub)!;
  const l = Object.fromEntries(LEHRKRAEFTE.map((x) => [x.key, x])) as Record<string, LehrDef>;
  const jetzt = Date.now();
  schreibeKlassen(roh as never, KLASSEN.map((k) => ({ key: klasseKey(k), name: k.name, jahrgang: k.jahrgang })), new Date(jetzt).toISOString());

  // Klassenleitung: Ada (Plattform-Admin) ist bestätigte Klassenlehrkraft von 7c, Mona (zweite Admin) von 6b, Kai von 7a; Lars beantragt 8b, Tina 9a;
  // Lena hat keine Klassenleitung
  const k7c = klasseKey(KLASSEN.find((k) => k.name === "Klasse7c")!);
  const k7a = klasseKey(KLASSEN.find((k) => k.name === "Klasse7a")!);
  const k6b = klasseKey(KLASSEN.find((k) => k.name === "Klasse6b")!);
  const k8b = klasseKey(KLASSEN.find((k) => k.name === "Klasse8b")!);
  const k9a = klasseKey(KLASSEN.find((k) => k.name === "Klasse9a")!);
  trageKlasseEin(roh as never, { personId: person(l.ada!), gruppenKey: k7c, von: person(l.mona!), jetzt });
  trageKlasseEin(roh as never, { personId: person(l.mona!), gruppenKey: k6b, von: person(l.ada!), jetzt });
  trageKlasseEin(roh as never, { personId: person(l.kai!), gruppenKey: k7a, von: person(l.ada!), jetzt });
  beantrageKlasse(roh as never, { personId: person(l.lars!), gruppenKey: k8b, antragstellerName: l.lars!.name, jetzt: jetzt - 2 * TAG });
  beantrageKlasse(roh as never, { personId: person(l.tina!), gruppenKey: k9a, antragstellerName: l.tina!.name, jetzt: jetzt - 5 * TAG });

  // Vorschläge zum Verknüpfen: Kinder mit zweiter Kennung (zwei Konto-Personen, gleicher Name)
  const iso = new Date(jetzt).toISOString();
  let vorschlaege = 0;
  for (const k of kinder.filter((x) => x.zweitKennung.length)) {
    const a = { fach: "mathe", userId: null as string | null, schluessel: schluesselVon({ aussteller: "iserv", sub: kindClaims(k, "mathe").sub, uuid: kindClaims(k, "mathe")["iserv:uuid"] })[0] ?? null };
    const zweit = k.zweitKennung[0]!;
    const userOf = (fa: string, sub: string) => (roh.prepare(`SELECT id FROM ${fa}__users WHERE sub = ?`).get(sub) as { id: string } | undefined)?.id ?? null;
    a.userId = userOf("mathe", kindClaims(k, "mathe").sub);
    const bClaims = kindClaims(k, zweit);
    const b = { fach: zweit, userId: userOf(zweit, bClaims.sub), schluessel: schluesselVon({ aussteller: "iserv", sub: bClaims.sub, uuid: bClaims["iserv:uuid"] })[0] ?? null };
    if (a.userId && legeVorschlagAn(roh as never, a, b, "mehrere-personen", iso)) vorschlaege++;
  }
  // Anträge „Verknüpfung vorschlagen“ von Lehrkräften für Kinder ohne Konto-Zuordnung
  let antraege = 0;
  for (const k of kinder.filter((x) => x.ohneKonto.length).slice(0, 5)) {
    const fa = k.ohneKonto[0]!;
    const uid = (roh.prepare(`SELECT id FROM ${fa}__users WHERE sub = ?`).get(kindClaims(k, fa).sub) as { id: string } | undefined)?.id;
    const lehrer = LEHRKRAEFTE.find((x) => x.unterricht[fa]?.includes(k.klasse.name));
    const pid = lehrer ? personVonSub(lehrClaims(lehrer).sub) : null;
    if (uid && pid && legeVerknuepfungsVorschlagAn(db, { personId: pid, fach: fa, kindUserId: uid, text: antraege % 2 ? "Gehört zu dem Kind mit dem gleichen Namen in Mathe." : null, jetzt: iso }) === "angelegt") antraege++;
  }

  // gesperrte Personen: drei Kinder aus verschiedenen Klassen (nie das Kind der Vorschau)
  const gesperrt = kinder.filter((k) => k.nr !== demoKind.nr && !k.inaktiv && k.typ === "normal").filter((_, i) => i % 41 === 7).slice(0, 3);
  for (const k of gesperrt) { const p = personVonSub(kindClaims(k, k.faecher[0]!).sub); if (p) sperren(roh as never, p, { handelnd: person(l.ada!) }); }

  // Schulleitung: Recht „schulzahlen“. Selbstvergabe, die auf eine zweite Person wartet (Mona bittet um „MCP“ in Musik). Dazu ein
  // MCP-Schlüssel für alle Fächer von Nils, Schuleinstellungen mit Abweichungen und Zugriffe der letzten Tage für das Protokoll.
  const { vergibRecht } = await import("../server/konto/recht.ts");
  const { legeFreigabeAn } = await import("../server/konto/freigabe.ts");
  const { legeMcpSchluesselAn } = await import("../server/konto/mcp-schluessel.ts");
  const { setzeSchulEinstellung } = await import("../server/konto/schul-einstellung.ts");
  const { protokolliereZugriff, gegenstandKind, gegenstandKlasse } = await import("../server/konto/zugriff.ts");
  vergibRecht(roh as never, { personId: person(l.sabine!), recht: "schulzahlen", von: person(l.ada!), jetzt: iso });
  legeFreigabeAn(roh as never, "rolle-vergeben", { fach: "musik", person: person(l.mona!), rolle: "mcp" }, person(l.mona!), new Date(jetzt - 3 * 3_600_000).toISOString());
  legeMcpSchluesselAn(roh as never, person(l.nils!), { name: "Laptop Arbeitszimmer", faecher: ["mathe", "physik"], bereiche: ["lesen", "bearbeiten"] }, { jetzt: jetzt - 12 * TAG });
  setzeSchulEinstellung(roh as never, { schluessel: "schulname", fach: "", wert: "Gesamtschule Musterstadt", person: person(l.ada!), jetzt: iso });
  setzeSchulEinstellung(roh as never, { schluessel: "email-standard", fach: "", wert: { duelle: false }, person: person(l.ada!), jetzt: iso });
  setzeSchulEinstellung(roh as never, { schluessel: "email-standard", fach: "informatik", wert: { duelle: true }, person: person(l.tina!), jetzt: iso });
  {
    const kindPerson = personVonSub(kindClaims(demoKind, "mathe").sub)!;
    for (const [tage, wer, art, was] of [
      [0, "ada", "klasse", gegenstandKlasse(k7c)], [0, "ada", "kind", gegenstandKind(kindPerson)], [1, "ada", "schule", "schule"], [1, "mona", "klasse", gegenstandKlasse(k6b)],
      [2, "kai", "klasse", gegenstandKlasse(k7a)], [2, "kai", "druck", gegenstandKlasse(k7a)], [3, "kai", "elternabend", gegenstandKlasse(k7a)], [4, "sabine", "schule", "schule"], [6, "ada", "export", gegenstandKlasse(k7c)],
    ] as const) protokolliereZugriff(roh as never, person(l[wer]!), art, was, jetzt - tage * TAG);
    // Gesprächsbögen: je Kind eine Zeile (Kai drei Kinder der Klasse7a, Ada das Kind der Vorschau)
    for (const k of kinder.filter((x) => x.klasse.name === "Klasse7a" && !x.ohneKonto.length && !x.zweitKennung.length).slice(0, 3)) {
      protokolliereZugriff(roh as never, person(l.kai!), "bogen", gegenstandKind(personVonSub(kindClaims(k, k.faecher[0]!).sub)!), jetzt - 2 * TAG);
    }
    protokolliereZugriff(roh as never, person(l.ada!), "bogen", gegenstandKind(kindPerson), jetzt - TAG);
  }

  // Protokolle, Reiter „Änderungen“: zu den Einträgen der Schritte oben (handelnde Person) automatische Läufe und Einträge von vor der Erfassung der Person
  const { kontoAudit, AUDIT_SYSTEM } = await import("../server/konto/audit.ts");
  {
    const p = (k: Kind) => personVonSub(kindClaims(k, k.faecher[0]!).sub);
    const [a, b, c] = kinder.filter((k) => k.klasse.name === "Klasse8b").map(p);
    const zeit = (tage: number) => new Date(jetzt - tage * TAG).toISOString();
    kontoAudit(roh as never, "entsperrt", a!, { zahl: 2, zeit: zeit(3), von: person(l.mona!) });
    kontoAudit(roh as never, "rolle-vergeben", person(l.nils!), { fach: "physik", rolle: "mcp", zeit: zeit(9), von: person(l.ada!) });
    kontoAudit(roh as never, "recht-widerrufen", person(l.kai!), { fach: "schulzahlen", zeit: zeit(11), von: person(l.mona!) });
    kontoAudit(roh as never, "bereinigt", null, { zahl: 4, zeit: zeit(1), von: AUDIT_SYSTEM });
    kontoAudit(roh as never, "person-geloescht", null, { zahl: 2, zeit: zeit(6), von: AUDIT_SYSTEM });
    kontoAudit(roh as never, "getrennt", b!, { fach: "physik", zeit: zeit(20) });
    kontoAudit(roh as never, "zusammengefuehrt", c!, { zahl: 1, zeit: zeit(24) });

    // Seite „Schuljahr“: neben den offenen Anträgen und den Klassen ohne Klassenleitung endet eine Klassenleitung und ein Recht für ein Kind bald, und ein
    // paar Kinder, die nie geübt haben, waren in diesem Schuljahr noch nicht angemeldet
    const bald = new Date(jetzt + 40 * TAG).toISOString();
    roh.prepare("UPDATE konto__klassenlehrkraft SET gueltig_bis = ? WHERE person_id = ? AND status = 'aktiv'").run(bald, person(l.mona!));
    roh.prepare("INSERT INTO konto__klassenlehrkraft_kind (id, lehrkraft_person_id, kind_person_id, schuljahr, status, gesetzt_am, bestaetigt_von, gueltig_bis) VALUES ('vorschau-kk1', ?, ?, ?, 'aktiv', ?, ?, ?)")
      .run(person(l.lars!), a!, schuljahrVon(jetzt), zeit(30), person(l.ada!), bald);
    const frueher = new Date(Date.UTC(schuljahrVon(jetzt), 4, 20, 8)).toISOString();
    for (const k of kinder.filter((x) => x.inaktiv && x !== neuesKind).slice(0, 6)) {
      const id = p(k);
      for (const z of roh.prepare("SELECT fach, user_id FROM konto__zuordnung WHERE person_id = ?").all(id) as { fach: Fach; user_id: string }[]) {
        if (FAECHER.includes(z.fach)) roh.prepare(`UPDATE ${z.fach}__users SET last_login_at = ? WHERE id = ?`).run(frueher, z.user_id);
      }
      roh.prepare("UPDATE konto__zuordnung SET created_at = ? WHERE person_id = ?").run(frueher, id);
    }
  }

  // Anmeldedaten der Rollen für das Vorschau-Skript (Claims des Mock-Anbieters) und die Schlüssel für die Adressen
  if (personenDatei) {
    const kindPerson = personVonSub(kindClaims(demoKind, "mathe").sub)!;
    const klasseKinder = kinder.filter((k) => k.klasse.name === "Klasse7c").map((k) => ({ name: k.name, person: personVonSub(kindClaims(k, k.faecher[0]!).sub), faecher: k.faecher }));
    // anmeldeFach: ein Fach, in dem die Person schon Lehrkraft ist (eine Anmeldung in einem anderen Fach legte sie dort neu an)
    const kopf = (x: LehrDef) => ({ claims: lehrClaims(x), person: person(x), anmeldeFach: FAECHER.find((fa) => x.unterricht[fa])! });
    /** Zeilenschlüssel „fach:users.id“ eines nicht verknüpften Kindes der Klasse (Gesprächsbogen) */
    const ohneVerknuepfung = (klasse: string) => {
      const k = kinder.find((x) => x.klasse.name === klasse && x.ohneKonto.length && !x.inaktiv) ?? kinder.find((x) => x.klasse.name === klasse && x.ohneKonto.length);
      if (!k) return null;
      const fa = k.ohneKonto[0]!;
      return `${fa}:${(roh.prepare(`SELECT id FROM ${fa}__users WHERE sub = ?`).get(kindClaims(k, fa).sub) as { id: string }).id}`;
    };
    const klassenIdIn = (fa: Fach, name: string) => (roh.prepare(`SELECT id FROM ${fa}__classes WHERE name = ?`).get(name) as { id: string } | undefined)?.id ?? null;
    const ausgabe = {
      rollen: {
        admin: { ...kopf(l.ada!), beschreibung: "Plattform-Admin und bestätigte Klassenlehrkraft von Klasse7c" },
        lehrkraft: { ...kopf(l.lena!), beschreibung: "Lehrkraft ohne Klassenleitung (Mathe und Physik)" },
        antrag: { ...kopf(l.lars!), beschreibung: "Lehrkraft mit offenem Antrag auf die Klassenleitung von Klasse8b" },
        fachadmin: { ...kopf(l.tina!), beschreibung: "Fach-Admin in Informatik, ohne Plattform-Recht (offener Antrag auf Klasse9a)" },
        klassenleitung: { ...kopf(l.kai!), beschreibung: "bestätigte Klassenlehrkraft von Klasse7a ohne Admin-Recht" },
        schulleitung: { ...kopf(l.sabine!), beschreibung: "Schulleitung mit dem Recht „schulzahlen“, ohne eigene Klasse" },
        mcp: { ...kopf(l.nils!), beschreibung: "Lehrkraft mit der Rolle „MCP“ in Mathe und Physik" },
        kind: { claims: kindClaims(demoKind, "mathe"), person: kindPerson, anmeldeFach: "mathe", beschreibung: "Kind aus Klasse7c in Mathe, Physik und Informatik" },
      },
      adminUuids: [ADMIN_UUID, ADMIN2_UUID],
      klassen: KLASSEN.map((k) => ({ name: k.name, jahrgang: k.jahrgang, key: klasseKey(k) })),
      /** Klasse der Rolle „klassenleitung“ mit ihrer id in Mathe und einem Kind */
      klasseLeitung: {
        name: "Klasse7a", key: k7a, matheId: klassenIdIn("mathe", "Klasse7a"),
        kind: personVonSub(kindClaims(kinder.find((k) => k.klasse.name === "Klasse7a" && !k.inaktiv && k.faecher.length > 2 && k.faecher.includes("mathe") && !k.ohneKonto.length && !k.zweitKennung.length)!, "mathe").sub),
        ohneVerknuepfung: ohneVerknuepfung("Klasse7a"),
        /** neu in der Klasse, ohne Übung und Hausaufgaben */
        ohneDaten: personVonSub(kindClaims(neuesKind, "musik").sub),
      },
      klasseVorschau: {
        name: "Klasse7c", key: k7c, kinder: klasseKinder, ohneVerknuepfung: ohneVerknuepfung("Klasse7c"),
        /** id der Klasse in Mathe (Klassenseite der Lehrkraft, Einstellungen, Anmeldecodes) */
        matheId: (roh.prepare("SELECT id FROM mathe__classes WHERE name = ?").get("Klasse7c") as { id: string } | undefined)?.id ?? null,
        /** Kinder mit Anmeldecodes für alle Fächer (das erste mit zwei Codes) */
        codeKinder: codeKinder.map((k) => k.name),
      },
      kindMitKonto: kindPerson,
      kindOhneKonto: (() => {
        const k = kinder.find((x) => x.ohneKonto.length && x.klasse.name === "Klasse7c") ?? kinder.find((x) => x.ohneKonto.length)!;
        const fa = k.ohneKonto[0]!;
        return { fach: fa, klasse: k.klasse.name, name: k.name, userId: (roh.prepare(`SELECT id FROM ${fa}__users WHERE sub = ?`).get(kindClaims(k, fa).sub) as { id: string }).id };
      })(),
      zaehler: { kinder: kinder.length, vorschlaege, antraege, gesperrt: gesperrt.length },
    };
    fs.writeFileSync(personenDatei, JSON.stringify(ausgabe, null, 2));
  }
  console.log(`Klassenleitung, ${vorschlaege} Vorschläge, ${antraege} Anträge, ${gesperrt.length} gesperrt`);
  void legeKontoSitzungAn; void Hono; void config;
}
(db as unknown as { close(): void }).close();
