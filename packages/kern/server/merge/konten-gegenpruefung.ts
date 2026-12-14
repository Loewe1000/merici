// Unabhängiges Gegenprüfen (Plan einheitliche Anmeldung, 4.6, Paket 5a). Dieses Modul ist bewusst getrennt von konten-personen.ts
// geschrieben und benutzt nichts daraus: Es rechnet aus den rohen users-Tabellen mit reinem SQL die Gruppen nach iserv_uuid (und zur
// Information nach sub) und vergleicht Größen und Zusammensetzung mit den Konto-Tabellen. Fehler in den Annahmen des Hauptweges (falsche
// Auswahl der Personen, falsche Gruppierung) fängt es dadurch ab, soweit sie nicht schon in der gemeinsamen Regel selbst stecken;
// für diese gibt es den semantischen Gegencheck (account und Nachname, konten-pruefen).
//
// Nur lesend, nur Zahlen: nie Namen, Kennungen oder Schlüsselwerte. Rang 2 ist nicht gebaut (nicht belegt), die Gruppen nach sub sind
// eine reine Information (wie viele Personen teilen eine sub).

import type { DatabaseSync } from "node:sqlite";
import { FAECHER } from "./faecher.ts";

const q = (n: string) => `"${n.replaceAll('"', '""')}"`;
const da = (db: DatabaseSync, name: string) => !!db.prepare("SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = ?").get(name);
const spalten = (db: DatabaseSync, t: string) => new Set((db.prepare(`PRAGMA table_info(${q(t)})`).all() as { name: string }[]).map((c) => c.name));

export interface Gegenpruefung {
  /** Fach-Personen in den rohen Tabellen, die nach den Regeln eine Konto-Person bekommen sollen (iserv_uuid oder sub, Umgebungs-IServ) */
  kandidaten: number;
  /** Gruppen gleicher iserv_uuid mit mindestens zwei Fach-Personen, nach Größe (alle, auch Zweifelsfälle) */
  gruppenNachGroesse: Record<string, number>;
  /** davon verknüpfbar (eine Rolle, jedes Fach höchstens einmal) und Zweifelsfälle (verschiedene Rollen oder doppelt im Fach) */
  sollGruppen: number;
  zweifelGruppen: number;
  /** Fach-Personen in den verknüpfbaren Gruppen */
  sollFachPersonen: number;
  /** Vergleich der verknüpfbaren Gruppen mit den Konto-Tabellen */
  verknuepft: number;
  getrennt: number;
  teilweise: number;
  ohneZuordnung: number;
  /** Personen im Konto mit mindestens zwei Zuordnungen, und davon die, die sich nicht aus einer Gruppe gleicher iserv_uuid erklären (Login über sub, von Hand) */
  personenMitMehrerenFaechern: number;
  davonUnerklaert: number;
  /** Information: Gruppen gleicher sub über mindestens zwei Fächer nach Größe */
  gruppenNachSub: Record<string, number>;
}

/** SQL (Teilabfrage) mit den Kandidaten aller Fächer: fach, id, uuid, sub, role. Nur Fächer mit Personentabelle. */
function kandidatenSql(db: DatabaseSync): string | null {
  const teile: string[] = [];
  for (const { fach } of FAECHER) {
    const t = `${fach}__users`;
    if (!da(db, t)) continue;
    const sp = spalten(db, t);
    const bed: string[] = [`(${sp.has("iserv_uuid") ? "(trim(iserv_uuid) <> '' AND iserv_uuid IS NOT NULL)" : "0"} OR ${sp.has("sub") ? "(trim(sub) <> '' AND sub IS NOT NULL)" : "0"})`, "id NOT LIKE 'demo-%'"];
    if (sp.has("origin")) bed.push("(origin IS NULL OR origin NOT IN ('demo', 'local'))");
    if (sp.has("sub")) bed.push("(sub IS NULL OR sub NOT LIKE 'sso:%')");
    if (da(db, `${fach}__user_identities`)) bed.push(`id NOT IN (SELECT user_id FROM ${q(`${fach}__user_identities`)})`);
    const uuid = sp.has("iserv_uuid") ? "CASE WHEN trim(iserv_uuid) = '' THEN NULL ELSE iserv_uuid END" : "NULL";
    const sub = sp.has("sub") ? "CASE WHEN trim(sub) = '' THEN NULL ELSE sub END" : "NULL";
    const rolle = sp.has("role") ? "role" : "'student'";
    teile.push(`SELECT '${fach}' AS fach, id, ${uuid} AS uuid, ${sub} AS sub, ${rolle} AS rolle FROM ${q(t)} WHERE ${bed.join(" AND ")}`);
  }
  return teile.length ? teile.join(" UNION ALL ") : null;
}

const hist = (zeilen: { n: number | bigint; c: number | bigint }[]): Record<string, number> => Object.fromEntries(zeilen.map((z) => [String(Number(z.n)), Number(z.c)]));

export function gegenpruefung(db: DatabaseSync): Gegenpruefung {
  const leer: Gegenpruefung = { kandidaten: 0, gruppenNachGroesse: {}, sollGruppen: 0, zweifelGruppen: 0, sollFachPersonen: 0, verknuepft: 0, getrennt: 0, teilweise: 0, ohneZuordnung: 0, personenMitMehrerenFaechern: 0, davonUnerklaert: 0, gruppenNachSub: {} };
  const k = kandidatenSql(db);
  if (!k) return leer;
  const kontoDa = da(db, "konto__zuordnung") && da(db, "konto__person");
  const get = (sql: string) => db.prepare(sql).all() as Record<string, number | bigint>[];

  const kandidaten = Number((get(`WITH p AS (${k}) SELECT count(*) AS n FROM p`)[0] ?? { n: 0 }).n);
  const gruppenNachGroesse = hist(get(`WITH p AS (${k}) SELECT n, count(*) AS c FROM (SELECT count(*) AS n FROM p WHERE uuid IS NOT NULL GROUP BY uuid HAVING count(*) >= 2) GROUP BY n ORDER BY n`) as { n: number; c: number }[]);
  const gruppenNachSub = hist(get(`WITH p AS (${k}) SELECT n, count(*) AS c FROM (SELECT count(*) AS n FROM p WHERE sub IS NOT NULL GROUP BY sub HAVING count(DISTINCT fach) >= 2) GROUP BY n ORDER BY n`) as { n: number; c: number }[]);
  const gruppen = get(`WITH p AS (${k}) SELECT count(*) AS n, count(DISTINCT rolle) AS rollen, count(DISTINCT fach) AS faecher FROM p WHERE uuid IS NOT NULL GROUP BY uuid HAVING count(*) >= 2`);
  const ok = gruppen.filter((g) => Number(g.rollen) === 1 && Number(g.faecher) === Number(g.n));
  const aus: Gegenpruefung = {
    ...leer,
    kandidaten,
    gruppenNachGroesse,
    gruppenNachSub,
    sollGruppen: ok.length,
    zweifelGruppen: gruppen.length - ok.length,
    sollFachPersonen: ok.reduce((s, g) => s + Number(g.n), 0),
  };
  // Hat der Lauf die Konto-Tabellen noch nicht angelegt, gibt es nur die rohen Zahlen
  if (!kontoDa) return { ...aus, ohneZuordnung: ok.length };

  // Vergleich: für jede verknüpfbare Gruppe, an wie vielen Personen (nach merged_into, eine Stufe) ihre Mitglieder hängen
  const vergleich = get(
    `WITH p AS (${k}),
     g AS (SELECT uuid FROM p WHERE uuid IS NOT NULL GROUP BY uuid HAVING count(*) >= 2 AND count(DISTINCT rolle) = 1 AND count(DISTINCT fach) = count(*))
     SELECT count(*) AS n, count(z.person_id) AS zugeordnet, count(DISTINCT COALESCE(pp.merged_into, z.person_id)) AS personen
       FROM p JOIN g ON g.uuid = p.uuid
       LEFT JOIN konto__zuordnung z ON z.fach = p.fach AND z.user_id = p.id
       LEFT JOIN konto__person pp ON pp.id = z.person_id
      GROUP BY p.uuid`,
  );
  let verknuepft = 0, getrennt = 0, teilweise = 0, ohne = 0;
  for (const v of vergleich) {
    const n = Number(v.n), z = Number(v.zugeordnet), pe = Number(v.personen);
    if (z === 0) ohne++;
    else if (pe === 1 && z === n) verknuepft++;
    else if (pe > 1) getrennt++;
    else teilweise++;
  }

  // Personen mit mindestens zwei Zuordnungen: erklärt sich aus einer Gruppe gleicher iserv_uuid?
  const mehrere = get(
    `WITH p AS (${k})
     SELECT COALESCE(pp.merged_into, z.person_id) AS person, count(*) AS n, count(DISTINCT p.uuid) AS uuids, count(p.uuid) AS mitUuid
       FROM konto__zuordnung z LEFT JOIN konto__person pp ON pp.id = z.person_id
       LEFT JOIN p ON p.fach = z.fach AND p.id = z.user_id
      GROUP BY COALESCE(pp.merged_into, z.person_id) HAVING count(*) >= 2`,
  );
  const unerklaert = mehrere.filter((m) => !(Number(m.uuids) === 1 && Number(m.mitUuid) === Number(m.n))).length;

  return { ...aus, verknuepft, getrennt, teilweise, ohneZuordnung: ohne, personenMitMehrerenFaechern: mehrere.length, davonUnerklaert: unerklaert };
}
