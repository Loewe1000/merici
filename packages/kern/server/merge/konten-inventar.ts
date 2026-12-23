// konten-inventar (Plan einheitliche Anmeldung, 3.4 und 4.3, Paket 5a): Was steht in den Fach-Tabellen, und was würde konten-verknuepfen
// daraus machen? Schreibt nichts, nur Zahlen (nie Namen, Kennungen oder Schlüsselwerte). Läuft auf einer Kopie der Gesamtdatei (mitKopie)
// und damit auch bei laufendem Container.
//
// Zuerst und maßgeblich: die Gegenüberstellung Mathe, Physik, Informatik (gleiche iserv_uuid, sub gleich oder verschieden) und die
// Risikozahl je Fach und Rolle (sub gesetzt, iserv_uuid fehlt), beides ohne Zeitfilter. Daraus folgt, ob die Massenverknüpfung gebraucht
// wird (4.3 Nr. 1): Ist die Zahl der Personen in mindestens zwei Fächern mit hartem Merkmal gering, entfällt sie, es gilt die Verknüpfung
// beim Login.

import type { DatabaseSync } from "node:sqlite";
import { FAECHER } from "./faecher.ts";
import { faecherMitPersonen, istVerknuepfbar, liesFachPersonen, plane, spaltenVon, tabelleDa, type FachPerson, type Plan } from "./konten-personen.ts";

const q = (n: string) => `"${n.replaceAll('"', '""')}"`;
const zahl = (db: DatabaseSync, sql: string, ...p: (string | number)[]) => Number((db.prepare(sql).get(...p) as { n: number | bigint } | undefined)?.n ?? 0);
const prozent = (teil: number, gesamt: number) => (gesamt ? Math.round((1000 * teil) / gesamt) / 10 : 0);

export interface FachInventar {
  fach: string;
  personen: number;
  lehrkraefte: number;
  kinder: number;
  mitUuid: number;
  mitSub: number;
  /** Anteil der Personen mit iserv_uuid in Prozent */
  uuidAbdeckung: number;
  /** Personen mit iserv_uuid, die in den letzten 12 Monaten angemeldet waren, und deren Anteil an allen in den letzten 12 Monaten angemeldeten */
  letzte12Monate: { angemeldet: number; mitUuid: number; anteilMitUuid: number };
  /** Risikozahl: sub gesetzt, iserv_uuid fehlt, je Rolle (ohne uuid keine sichere Verknüpfung) */
  risiko: { lehrkraefte: number; kinder: number };
  nachArt: { umgebung: number; verwaltung: number; demo: number; lokal: number; ohneKennung: number };
  nachOrigin: Record<string, number>;
  /** Personen mit Zeile in user_identities (Verwaltungs-Anbieter oder legacy, 2.5a) */
  mitIdentitaetenZeile: number;
  /** Namen, die mehrfach vorkommen (Namenskollision), und die Zahl der Personen darin */
  namensdubletten: { namen: number; personen: number };
  /** Kinder mit Anmeldecode: gesamt, mit iserv_uuid, nach origin (Codes lösen jedes Klassenmitglied ein, 4.2) */
  codeKinder: { gesamt: number; mitUuid: number; nachOrigin: Record<string, number> };
  anbieter: {
    /** Zeilen in sso_providers, davon legacy, davon mit updated_at nach created_at (geändert) */
    gesamt: number;
    legacy: number;
    legacyGeaendert: number;
    /** Personen mit Zeile in user_identities eines legacy-Anbieters */
    personenLegacy: number;
    /** Einträge provider.create und provider.delete in auth_audit (ohne Nachweis, dass nie ein Anbieter existierte, bleibt Unsicherheit) */
    auditAngelegt: number | null;
    auditGeloescht: number | null;
  };
}

export interface PaarInventar {
  a: string;
  b: string;
  /** Personen mit gleicher iserv_uuid in beiden Fächern (ohne Demo, ohne lokale und Verwaltungs-Personen) */
  gleicheUuid: number;
  gleicheSub: number;
  verschiedeneSub: number;
  /** Rang 2: gleiche sub, iserv_uuid fehlt auf mindestens einer Seite */
  gleicheSubOhneUuid: number;
}

export interface KontenInventar {
  faecher: FachInventar[];
  paare: PaarInventar[];
  quer: {
    /** Fach-Personen, die eine Konto-Person bekämen (jede mit Kennung des Umgebungs-IServ, auch Einzelne) */
    kandidaten: number;
    /** Fach-Personen in Gruppen mit mindestens zwei Fächern, ohne Zweifel: die verknüpft würden (Soll-Wert) */
    verknuepfbar: number;
    /** Anteil der verknüpfbaren an den Kandidaten in Prozent */
    verknuepfbarAnteil: number;
    /** Gruppen (Komponenten) mit mindestens zwei Fächern, nach Zahl der Fächer */
    gruppenNachFaecherzahl: Record<string, number>;
    /** Zweifelsfälle: Paare, die als offener Vorschlag entstünden, nach Grund; und Gruppen mit mindestens zwei Fächern, die deswegen nicht verknüpft würden */
    zweifelsfaelle: number;
    zweifelNachGrund: Record<string, number>;
    komponentenAbgebrochen: number;
    /** Gruppen mit mindestens zwei verschiedenen sub (Normalfall bei je Fach verschiedener sub) und mit Rollenunterschied */
    gruppenMitVerschiedenerSub: number;
    gruppenMitRollenunterschied: number;
    /** Personen, die erwartet angelegt würden (Gruppen ohne Zweifel plus jedes Mitglied einer Zweifels-Gruppe einzeln) */
    personenSoll: number;
    ausgenommen: Plan["ausgenommen"];
    rang2Paare: number;
    rang3Paare: number;
  };
}

function inventarFach(db: DatabaseSync, fach: string, personen: FachPerson[], jetzt: Date): FachInventar {
  const meine = personen.filter((p) => p.fach === fach);
  const grenze = new Date(jetzt.getTime() - 365 * 86_400_000).toISOString();
  const nachOrigin: Record<string, number> = {};
  const nachArt = { umgebung: 0, verwaltung: 0, demo: 0, lokal: 0, ohneKennung: 0 };
  const risiko = { lehrkraefte: 0, kinder: 0 };
  const namen = new Map<string, number>();
  let mitUuid = 0, mitSub = 0, lehrkraefte = 0, angemeldet = 0, angemeldetUuid = 0;
  for (const p of meine) {
    nachOrigin[p.origin ?? "ohne"] = (nachOrigin[p.origin ?? "ohne"] ?? 0) + 1;
    if (p.art === "ohne-kennung") nachArt.ohneKennung++; else nachArt[p.art]++;
    if (p.rolle === "teacher") lehrkraefte++;
    if (p.uuid) mitUuid++;
    if (p.sub) mitSub++;
    if (p.sub && !p.uuid) (p.rolle === "teacher" ? risiko.lehrkraefte++ : risiko.kinder++);
    if (p.letzterLogin && p.letzterLogin >= grenze) { angemeldet++; if (p.uuid) angemeldetUuid++; }
    if (p.name) namen.set(p.name.trim().toLowerCase(), (namen.get(p.name.trim().toLowerCase()) ?? 0) + 1);
  }
  const doppelte = [...namen.values()].filter((n) => n > 1);

  const identitaeten = tabelleDa(db, `${fach}__user_identities`) ? zahl(db, `SELECT count(DISTINCT user_id) AS n FROM ${q(`${fach}__user_identities`)}`) : 0;

  // Code-Kinder
  const code = { gesamt: 0, mitUuid: 0, nachOrigin: {} as Record<string, number> };
  if (tabelleDa(db, `${fach}__login_codes`)) {
    const ids = new Set((db.prepare(`SELECT DISTINCT student_id AS id FROM ${q(`${fach}__login_codes`)}`).all() as { id: string }[]).map((r) => r.id));
    for (const p of meine)
      if (ids.has(p.id)) {
        code.gesamt++;
        if (p.uuid) code.mitUuid++;
        code.nachOrigin[p.origin ?? "ohne"] = (code.nachOrigin[p.origin ?? "ohne"] ?? 0) + 1;
      }
  }

  // Anbieter aus der Verwaltung
  const anbieter: FachInventar["anbieter"] = { gesamt: 0, legacy: 0, legacyGeaendert: 0, personenLegacy: 0, auditAngelegt: null, auditGeloescht: null };
  if (tabelleDa(db, `${fach}__sso_providers`)) {
    const t = q(`${fach}__sso_providers`);
    const sp = spaltenVon(db, `${fach}__sso_providers`);
    anbieter.gesamt = zahl(db, `SELECT count(*) AS n FROM ${t}`);
    if (sp.has("legacy")) {
      anbieter.legacy = zahl(db, `SELECT count(*) AS n FROM ${t} WHERE legacy = 1`);
      if (sp.has("created_at") && sp.has("updated_at")) anbieter.legacyGeaendert = zahl(db, `SELECT count(*) AS n FROM ${t} WHERE legacy = 1 AND updated_at > created_at`);
      if (tabelleDa(db, `${fach}__user_identities`))
        anbieter.personenLegacy = zahl(db, `SELECT count(DISTINCT user_id) AS n FROM ${q(`${fach}__user_identities`)} WHERE provider_id IN (SELECT id FROM ${t} WHERE legacy = 1)`);
    }
  }
  if (tabelleDa(db, `${fach}__auth_audit`)) {
    const t = q(`${fach}__auth_audit`);
    anbieter.auditAngelegt = zahl(db, `SELECT count(*) AS n FROM ${t} WHERE action = 'provider.create'`);
    anbieter.auditGeloescht = zahl(db, `SELECT count(*) AS n FROM ${t} WHERE action = 'provider.delete'`);
  }

  return {
    fach,
    personen: meine.length,
    lehrkraefte,
    kinder: meine.length - lehrkraefte,
    mitUuid,
    mitSub,
    uuidAbdeckung: prozent(mitUuid, meine.length),
    letzte12Monate: { angemeldet, mitUuid: angemeldetUuid, anteilMitUuid: prozent(angemeldetUuid, angemeldet) },
    risiko,
    nachArt,
    nachOrigin,
    mitIdentitaetenZeile: identitaeten,
    namensdubletten: { namen: doppelte.length, personen: doppelte.reduce((s, n) => s + n, 0) },
    codeKinder: code,
    anbieter,
  };
}

/** Das Inventar über eine geöffnete Gesamtdatei (lesend; der Aufrufer gibt eine Kopie oder eine gesperrte Verbindung) */
export function kontenInventar(db: DatabaseSync, opt: { jetzt?: Date; personen?: FachPerson[] } = {}): KontenInventar {
  const faecher = faecherMitPersonen(db);
  const personen = opt.personen ?? liesFachPersonen(db, faecher);
  const plan = plane(personen);
  const jetzt = opt.jetzt ?? new Date();

  const paare: PaarInventar[] = [];
  const tauglich = personen.filter((p) => p.art === "umgebung");
  for (let i = 0; i < faecher.length; i++)
    for (let j = i + 1; j < faecher.length; j++) {
      const [a, b] = [faecher[i], faecher[j]];
      const inB = new Map(tauglich.filter((p) => p.fach === b && p.uuid).map((p) => [p.uuid!, p]));
      const inBSub = new Map(tauglich.filter((p) => p.fach === b && p.sub).map((p) => [p.sub!, p]));
      const eintrag: PaarInventar = { a, b, gleicheUuid: 0, gleicheSub: 0, verschiedeneSub: 0, gleicheSubOhneUuid: 0 };
      for (const p of tauglich.filter((x) => x.fach === a)) {
        const y = p.uuid ? inB.get(p.uuid) : undefined;
        if (y) {
          eintrag.gleicheUuid++;
          if (p.sub && y.sub) { if (p.sub === y.sub) eintrag.gleicheSub++; else eintrag.verschiedeneSub++; }
        } else if (p.sub) {
          const z = inBSub.get(p.sub);
          if (z && !(p.uuid && z.uuid)) eintrag.gleicheSubOhneUuid++;
        }
      }
      paare.push(eintrag);
    }

  let verknuepfbar = 0, personenSoll = 0, abgebrochen = 0, mitVerschiedenerSub = 0, mitRollenunterschied = 0;
  const nachFaecher: Record<string, number> = {};
  const zweifelNachGrund: Record<string, number> = {};
  for (const p of plan.paare) zweifelNachGrund[p.grund] = (zweifelNachGrund[p.grund] ?? 0) + 1;
  for (const g of plan.gruppen) {
    const m = g.mitglieder;
    if (m.length >= 2) {
      if (new Set(m.map((p) => p.sub)).size > 1) mitVerschiedenerSub++;
      if (new Set(m.map((p) => p.rolle)).size > 1) mitRollenunterschied++;
    }
    if (g.zweifel.length) {
      if (m.length >= 2) abgebrochen++;
      personenSoll += m.length;
    } else {
      personenSoll++;
      if (istVerknuepfbar(g)) {
        verknuepfbar += m.length;
        nachFaecher[String(m.length)] = (nachFaecher[String(m.length)] ?? 0) + 1;
      }
    }
  }

  return {
    faecher: faecher.map((f) => inventarFach(db, f, personen, jetzt)),
    paare,
    quer: {
      kandidaten: tauglich.length,
      verknuepfbar,
      verknuepfbarAnteil: prozent(verknuepfbar, tauglich.length),
      gruppenNachFaecherzahl: nachFaecher,
      zweifelsfaelle: plan.paare.length,
      zweifelNachGrund,
      komponentenAbgebrochen: abgebrochen,
      gruppenMitVerschiedenerSub: mitVerschiedenerSub,
      gruppenMitRollenunterschied: mitRollenunterschied,
      personenSoll,
      ausgenommen: plan.ausgenommen,
      rang2Paare: plan.rang2Paare,
      rang3Paare: plan.rang3Paare,
    },
  };
}

/** Fächer im Aufbau: „fehlen“ erst, wenn die Installation sie in FAECHER nennt */
const IM_AUFBAU = new Set(["deutsch", "englisch", "franzoesisch", "spanisch", "latein"]);

/** Fächer, die der Container kennt, aber ohne Personentabelle in der Datei (Hinweis in der Ausgabe) */
export function fehlendeFaecher(db: DatabaseSync, env: Record<string, string | undefined> = process.env): string[] {
  const laufen = new Set((env.FAECHER ?? "").split(",").map((f) => f.trim().toLowerCase()));
  return FAECHER.map((f) => f.fach).filter((f) => (!IM_AUFBAU.has(f) || laufen.has(f)) && !tabelleDa(db, `${f}__users`));
}
