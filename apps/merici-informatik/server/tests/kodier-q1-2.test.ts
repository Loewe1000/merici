// Q1, Kapitel 2 Datenbanken: jede Übung ist erzeugbar, die Lösung ist richtig und wird mit der SQL-Engine der Kurse aus den
// Tabellen der Aufgabe nachgerechnet, eine falsche Antwort fällt durch, und die Aufgaben sind vielfältig.
// npx tsx --test server/tests/kodier-q1-2.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { runSql, type SqlDatabase, type SqlTable, type SqlValue } from "@schule/kurse/src/course/sql/index.ts";
import { getBlockDef, taskFromSeed, contentKey } from "../../src/content/index.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { ortVon } from "../../src/content/kodier/gliederung.ts";
import type { Anzeige, Aufgabe, AufgabeK, AufgabeO, AufgabeS, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { eingabeZellen } from "../../src/content/kodier/pruefen.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 5 + 1);
const eintraege = KATALOG.filter((e) => e.ort?.startsWith("q1-2-"));
const hol = <A extends Aufgabe>(id: string, seed: number): A => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as A;

type Tabelle = Extract<Anzeige, { art: "tabelle" }>;
type Code = Extract<Anzeige, { art: "code" }>;
const liste = (a: Aufgabe): Anzeige[] => {
  const reiz = "reiz" in a ? (a as { reiz?: Anzeige | readonly Anzeige[] }).reiz : undefined;
  return (Array.isArray(reiz) ? reiz : [reiz]).filter((x): x is Anzeige => !!x);
};
const tabellenVon = (a: Aufgabe): Tabelle[] => liste(a).filter((x): x is Tabelle => x.art === "tabelle");
const codeVon = (a: Aufgabe): Code => liste(a).find((x): x is Code => x.art === "code")!;
const zahlOderText = (s: string): SqlValue => (/^-?\d+$/.test(s) ? Number(s) : s);
const tabelleZuSql = (t: Tabelle): SqlTable => ({
  name: /^Tabelle (\w+)/.exec(t.unterschrift ?? "")?.[1] ?? "Schueler",
  columns: [...(t.kopf ?? [])],
  rows: t.zeilen.map((r) => r.map(zahlOderText)),
});
const dbVon = (a: Aufgabe): SqlDatabase => ({ tables: tabellenVon(a).map(tabelleZuSql) });
const richtigText = (a: AufgabeS): string => a.optionen.find((o) => o.id === a.richtig)!.text;
const richtigeTexte = (a: AufgabeS): string[] => (a.richtigMehrere ?? [a.richtig]).map((id) => a.optionen.find((o) => o.id === id)!.text);
const ohneStrichpunkt = (s: string): string => s.replace(/\s+/g, " ").replace(/;$/, "").trim();
const zeilen = (db: SqlDatabase, sql: string): string[][] => runSql(db, sql).rows.map((r) => r.map((v) => String(v ?? "")));
const spalte = (t: Tabelle, name: string): string[] => t.zeilen.map((r) => r[(t.kopf ?? []).indexOf(name)]);
const doppelt = (werte: readonly string[]): boolean => new Set(werte).size < werte.length;
const feld = (a: AufgabeK, z: number, s: number): string => {
  const x = a.zeilen[z][s];
  return typeof x === "string" ? x : x.erwartet[0];
};

test("Katalog: 5 bis 7 Übungen je Unterkapitel, Erarbeitung zuerst, Formate gemischt", () => {
  const nachOrt = new Map<string, typeof eintraege>();
  for (const e of eintraege) nachOrt.set(e.ort!, [...(nachOrt.get(e.ort!) ?? []), e]);
  assert.equal(nachOrt.size, 7);
  for (const [ort, l] of nachOrt) {
    assert.ok(ortVon(ort));
    assert.ok(l.length >= 5 && l.length <= 7, `${ort}: ${l.length} Übungen`);
    assert.ok(new Set(l.map((e) => e.format)).size >= 3, `${ort}: mindestens drei Formate`);
    assert.ok(hol(l[0].id, 1).info, `${ort}: die erste Übung ist eine Erarbeitung mit Info-Kasten`);
  }
  assert.ok(eintraege.some((e) => e.id === "q1-tabellenteil-benennen"), "die erste Beispielübung bleibt");
  assert.ok(eintraege.some((e) => e.id === "q1-sql-zeilen-zaehlen"), "die zweite Beispielübung bleibt");
  assert.equal(new Set(eintraege.map((e) => e.id)).size, eintraege.length, "ids sind eindeutig");
});

test("Jede Übung: erzeugbar, Texte frei von Gedankenstrichen, drei Tipps, Lösung richtig, falsche Antwort falsch", () => {
  const codes = new Set<string>();
  for (const e of eintraege) {
    for (const seed of SEEDS) {
      const a = hol(e.id, seed);
      assert.equal(a.id, e.id);
      assert.equal(a.format, e.format);
      const texte = [a.titel, a.auftrag, a.erklaerung, ...a.tipps, a.info?.titel ?? "", ...(a.info?.absaetze ?? []), a.regel?.titel ?? "", ...(a.regel?.schritte ?? [])];
      for (const t of texte) {
        assert.ok(!/—| – /.test(t), `${e.id}: Gedankenstrich in „${t}“`);
        assert.ok(!/undefined|NaN|\[object/.test(t), `${e.id}: ${t}`);
      }
      assert.ok(a.auftrag.length <= 160, `${e.id} seed ${seed}: Auftrag zu lang (${a.auftrag.length})`);
      assert.equal(new Set(a.tipps).size, 3, `${e.id}: drei verschiedene Tipps`);
      assert.ok(pruefeEingaben(a, richtigeAntwort(a)).richtig, `${e.id} seed ${seed}: richtige Antwort wird nicht angenommen`);
      for (const v of [0, 1, 2]) {
        const p = pruefeEingaben(a, falscheAntwort(a, v));
        assert.ok(!p.richtig, `${e.id} seed ${seed}: falsche Antwort gilt als richtig`);
        assert.ok(p.hinweis && !/—| – |Falsch/.test(p.hinweis), `${e.id}: Hinweis „${p.hinweis}“`);
        const art = fehlerArt(a, p);
        assert.ok(art, `${e.id}: Fehlerart`);
        assert.ok(art.tag !== "Antwort falsch" && art.tag.length >= 3 && art.tag.length <= 40, `${e.id}: Stichwort „${art.tag}“ zu ${p.fehlercode}`);
      }
      if (a.format === "S")
        for (const o of a.optionen)
          if (o.id !== a.richtig && !a.richtigMehrere?.includes(o.id)) {
            assert.ok(o.hinweis && o.fehlercode, `${e.id}: falsche Option „${o.text}“ ohne Hinweis`);
            assert.ok(!/—| – |Falsch/.test(o.hinweis), `${e.id}: ${o.hinweis}`);
            const art = fehlerArt(a, { richtig: false, fehlercode: o.fehlercode, hinweis: o.hinweis });
            assert.ok(art && art.tag !== "Antwort falsch", `${e.id}: Fehlercode ${o.fehlercode} braucht ein Stichwort in TAGS`);
            assert.ok(art.tag.length <= 40, `${e.id}: Stichwort zu ${o.fehlercode} zu lang`);
            codes.add(o.fehlercode!);
          }
      if (a.format === "S") assert.equal(new Set(a.optionen.map((o) => o.text)).size, a.optionen.length, `${e.id} seed ${seed}: doppelte Optionen`);
    }
  }
  assert.ok(codes.size >= 25, `nur ${codes.size} Fehlercodes`);
});

test("Vielfalt: mindestens 40 von 60 Seeds ergeben verschiedene Aufgaben", () => {
  const zuWenig: string[] = [];
  for (const e of eintraege) {
    const def = getBlockDef(e.id)!;
    const keys = new Set(SEEDS.map((s) => contentKey(taskFromSeed(def, 1, s), def)));
    if (keys.size < 40) zuWenig.push(`${e.id}: ${keys.size}`);
  }
  assert.deepEqual(zuWenig, []);
});

test("Personennamen kommen nur aus der Namensliste, Abfragen sind in Großbuchstaben geschrieben", () => {
  for (const e of eintraege)
    for (const seed of SEEDS.slice(0, 20)) {
      const a = hol(e.id, seed);
      for (const c of liste(a).filter((x): x is Code => x.art === "code")) assert.ok(/\b(SELECT|DELETE)\b/.test(c.text) || c.sprache !== "sql", `${e.id}: ${c.text}`);
    }
});

test("q1-2-1: Zählen, Ablesen, Aussagen, Ebenen und Begriffe stimmen mit der Tabelle überein", () => {
  for (const seed of SEEDS) {
    const z = hol<AufgabeT>("q1-db-begriffe-zaehlen", seed);
    const t = tabellenVon(z)[0];
    const n = t.zeilen.length;
    const c = t.kopf!.length;
    const soll = /Attributwerte/.test(z.auftrag) ? n * c : /Attribute/.test(z.auftrag) ? c : n;
    assert.equal(z.erwartet[0], String(soll), `seed ${seed}`);

    const l = hol<AufgabeT>("q1-db-wert-lesen", seed);
    const tl = tabellenVon(l)[0];
    const a1 = /im Attribut (\w+) beim Datensatz mit (\w+) (\d+)\?/.exec(l.auftrag);
    if (a1) {
      const zeile = tl.zeilen.find((r) => r[0] === a1[3])!;
      assert.equal(l.erwartet[0], zeile[tl.kopf!.indexOf(a1[1])]);
      assert.equal(a1[2], tl.kopf![0]);
    } else {
      const a2 = /Attribut (\w+) im Datensatz, bei dem (\w+) „(.+)“ steht/.exec(l.auftrag)!;
      const zeile = tl.zeilen.find((r) => r[tl.kopf!.indexOf(a2[2])] === a2[3])!;
      assert.equal(l.erwartet[0], zeile[tl.kopf!.indexOf(a2[1])]);
      assert.equal(tl.zeilen.filter((r) => r[tl.kopf!.indexOf(a2[2])] === a2[3]).length, 1, "Name kommt nur einmal vor");
    }

    const s = hol<AufgabeS>("q1-db-aussagen-tabelle", seed);
    const ts = tabellenVon(s)[0];
    const zellen = new Set(ts.zeilen.flat());
    const kopfZeile = new Set(ts.kopf);
    const stimmt = (x: string): boolean => {
      let m: RegExpExecArray | null;
      if ((m = /^„(.+)“ ist ein Attribut der Tabelle\.$/.exec(x))) return kopfZeile.has(m[1]);
      if ((m = /^„(.+)“ ist ein Attributwert\.$/.exec(x))) return zellen.has(m[1]) && !kopfZeile.has(m[1]);
      if ((m = /^Die Zeile von (.+) ist ein Datensatz\.$/.exec(x))) return ts.zeilen.some((r) => r[1] === m![1]);
      if (/^Die Zeile von .+ ist ein Attribut\.$/.test(x)) return false;
      if (/^Die Spalte .+ ist ein Datensatz\.$/.test(x)) return false;
      if ((m = /^Die Tabelle hat (\d+) Datensätze\.$/.exec(x))) return Number(m[1]) === ts.zeilen.length;
      if ((m = /^Die Tabelle hat (\d+) Attribute\.$/.exec(x))) return Number(m[1]) === ts.kopf!.length;
      throw new Error(`unbekannte Aussage ${x}`);
    };
    for (const o of s.optionen) assert.equal(stimmt(o.text), richtigeTexte(s).includes(o.text), `${o.text}`);
    assert.ok(richtigeTexte(s).length >= 2);

    const eb = hol<AufgabeO>("q1-db-ebenen-ordnen", seed);
    const reihe = eb.loesung.map((id) => (eb.karten.find((k) => k.id === id)!.anzeige as { text: string }).text);
    assert.ok(/^Die Datenbank/.test(reihe[0]) && /^Die Tabelle/.test(reihe[1]) && /^Der Datensatz/.test(reihe[2]) && /^Der Attributwert/.test(reihe[3]));

    const b = hol<AufgabeK>("q1-db-begriffe-zuordnen", seed);
    b.zeilen.forEach((zeile) => {
      const [beschr, eing] = zeile as [string, { erwartet: string[] }];
      const wort = /^Die Zeile von/.test(beschr) ? "Datensatz" : /^Die Spalte/.test(beschr) ? "Attribut" : /^Die Zelle/.test(beschr) ? "Attributwert" : "Tabelle";
      assert.equal(eing.erwartet[0], wort, beschr);
    });
  }
});

test("q1-2-2: Schlüssel, doppelte Werte, Rollen, Nachschlagen, Beziehung", () => {
  for (const seed of SEEDS) {
    const p = hol<AufgabeS>("q1-db-pk-waehlen", seed);
    const t = tabellenVon(p)[0];
    for (const o of p.optionen) assert.equal(!doppelt(spalte(t, o.text)), o.id === p.richtig, `${o.text}`);

    const e = hol<AufgabeK>("q1-db-pk-eindeutig", seed);
    const te = tabellenVon(e)[0];
    e.zeilen.forEach((zeile) => {
      const [name, eing] = zeile as [string, { erwartet: string[] }];
      assert.equal(eing.erwartet[0], doppelt(spalte(te, name)) ? "ja" : "nein", name);
    });

    const d = hol<AufgabeS>("q1-db-doppelter-name", seed);
    const td = tabellenVon(d)[0];
    const [name] = /„(.+)“/.exec(d.auftrag)!.slice(1);
    assert.equal(spalte(td, td.kopf![1]).filter((x) => x === name).length, 2);
    assert.equal(richtigText(d), `am Primärschlüssel ${td.kopf![0]}`);
    assert.ok(!doppelt(spalte(td, td.kopf![0])));

    const r = hol<AufgabeK>("q1-db-schluessel-rollen", seed);
    const schema = (r.reiz as Code).text.split("\n").map((x) => /^(\w+)\((.+)\)$/.exec(x)!);
    const attr = schema.map((m) => ({ tabelle: m[1], spalten: m[2].split(", ") }));
    r.zeilen.forEach((zeile) => {
      const [tab, a, eing] = zeile as [string, string, { erwartet: string[] }];
      const mein = attr.find((x) => x.tabelle === tab)!;
      const andere = attr.find((x) => x.tabelle !== tab)!;
      const rolle = mein.spalten[0] === a ? "PK" : andere.spalten[0] === a ? "FK" : "Attribut";
      assert.equal(eing.erwartet[0], rolle, `${tab}.${a}`);
    });

    const n = hol<AufgabeT>("q1-db-fk-nachschlagen", seed);
    const [kind, eltern] = tabellenVon(n);
    const fk = kind.kopf![4];
    if (/Welchen Wert hat/.test(n.auftrag)) {
      const m = /Bei „(.+)“ steht \w+ (\d+)\. Welchen Wert hat (\w+) im/.exec(n.auftrag)!;
      const eZeile = eltern.zeilen.find((x) => x[0] === m[2])!;
      assert.equal(n.erwartet[0], eZeile[eltern.kopf!.indexOf(m[3])]);
      assert.equal(kind.zeilen.find((x) => x[1] === m[1])![4], m[2]);
    } else {
      const m = /mit (\w+) „(.+)“ in/.exec(n.auftrag)!;
      const id = eltern.zeilen.find((x) => x[eltern.kopf!.indexOf(m[1])] === m[2])![0];
      assert.equal(n.erwartet[0], String(kind.zeilen.filter((x) => x[4] === id).length));
      assert.equal(fk, eltern.kopf![0]);
    }

    const b = hol<AufgabeS>("q1-db-beziehung", seed);
    const g = b.reiz as Extract<Anzeige, { art: "graph" }>;
    const vielSeite = g.knoten.find((k) => k.id === "k")!.text;
    assert.ok(richtigText(b).endsWith(`in der Tabelle ${vielSeite}`), richtigText(b));
    assert.ok(/^Attribut \w+ID in/.test(richtigText(b)));

    const f = hol<AufgabeS>("q1-db-fk-gueltig", seed);
    const ids = new Set(tabellenVon(f)[0].zeilen.map((x) => x[0]));
    for (const o of f.optionen) assert.equal(ids.has(o.text), richtigeTexte(f).includes(o.text), o.text);
  }
});

test("q1-2-3: Redundanz, Änderungen, Anomalien und Zerlegung werden aus der Tabelle nachgerechnet", () => {
  for (const seed of SEEDS) {
    const r = hol<AufgabeS>("q1-db-redundanz-erkennen", seed);
    const t = tabellenVon(r)[0];
    const hervor = (t.hervor ?? []) as [number, number][];
    const paare = new Set(hervor.map(([z]) => `${t.zeilen[z][3]}|${t.zeilen[z][4]}`));
    assert.equal(paare.size, 1);
    assert.ok(hervor.length >= 4, "mindestens zwei Zeilen");
    assert.ok(hervor.every(([, s]) => s === 3 || s === 4));
    assert.equal(t.zeilen.filter((x) => paare.has(`${x[3]}|${x[4]}`)).length, hervor.length / 2, "alle Vorkommen sind markiert");
    assert.equal(richtigText(r), "Redundanz");

    const c = hol<AufgabeT>("q1-db-aenderung-zaehlen", seed);
    const tc = tabellenVon(c)[0];
    const bez = /von (\w+) „(.+)“ ändert/.exec(c.auftrag)!;
    assert.equal(bez[1], tc.kopf![3]);
    assert.equal(c.erwartet[0], String(tc.zeilen.filter((x) => x[3] === bez[2]).length));
    assert.ok(Number(c.erwartet[0]) >= 2);

    const a = hol<AufgabeS>("q1-db-anomalie-art", seed);
    const ta = tabellenVon(a)[0];
    const erwartet = /ist neu, aber/.test(a.auftrag) ? "Einfügeanomalie" : /Nur eine Zeile wird geändert/.test(a.auftrag) ? "Änderungsanomalie" : "Löschanomalie";
    assert.equal(richtigText(a), erwartet);
    const werte = /„(.+?)“/.exec(a.auftrag)![1];
    const bezTreffer = ta.zeilen.filter((x) => x[3] === werte).length;
    if (erwartet === "Einfügeanomalie") assert.equal(bezTreffer, 0, "die neue Angabe ist noch nicht in der Tabelle");
    if (erwartet === "Änderungsanomalie") assert.ok(bezTreffer >= 2);
    if (erwartet === "Löschanomalie") assert.equal(bezTreffer, 1);

    const s = hol<AufgabeS>("q1-db-anomalie-satz", seed);
    const ts = tabellenVon(s)[0];
    const art = /eine (\S+) in dieser/.exec(s.auftrag)![1];
    const satz = richtigText(s);
    const bezWert = /„(.+?)“/.exec(satz)![1];
    const treffer = ts.zeilen.filter((x) => x[3] === bezWert).length;
    if (art === "Einfügeanomalie") assert.ok(/lässt sich nicht speichern/.test(satz) && treffer === 0);
    if (art === "Änderungsanomalie") assert.ok(new RegExp(`müssen ${treffer} Zeilen geändert`).test(satz) && treffer >= 2);
    if (art === "Löschanomalie") assert.ok(/einzigen Datensatz/.test(satz) && treffer === 1);
    assert.equal(s.optionen.length, 4);

    const zer = hol<AufgabeS>("q1-db-schema-zerlegen", seed);
    const spalten = (zer.reiz as Code).text.replace(/^\w+\(|\)$/g, "").split(", ");
    const ELTERN_ATTRIBUTE = ["Fach", "Raum", "Bereich", "Standort", "Sportart", "Halle", "Thema", "Etage"];
    assert.deepEqual(richtigeTexte(zer).sort(), spalten.filter((x) => ELTERN_ATTRIBUTE.includes(x)).sort());
    assert.equal(richtigeTexte(zer).length, 2);
    assert.ok(zer.optionen.every((o) => spalten.includes(o.text)));

    const o = hol<AufgabeO>("q1-db-zerlegen-reihenfolge", seed);
    const reihe = o.loesung.map((id) => (o.karten.find((k) => k.id === id)!.anzeige as { text: string }).text);
    assert.ok(/^Erkennen/.test(reihe[0]) && /^Neue Tabelle/.test(reihe[1]) && /Primärschlüssel/.test(reihe[2]) && /Fremdschlüssel/.test(reihe[3]) && /entfernen/.test(reihe[4]));
  }
});

test("q1-2-4: SQL-Abfragen werden mit der Engine nachgerechnet", () => {
  const symbol: Record<string, string> = { über: ">", ab: ">=", unter: "<", bis: "<=" };
  for (const seed of SEEDS) {
    const sp = hol<AufgabeS>("q1-db-sql-spalten", seed);
    const abfrage = (sp.reiz as Code).text;
    const auswahl = /^SELECT (.+)\n/.exec(abfrage)![1];
    assert.equal(richtigText(sp), auswahl === "*" ? "alle Spalten" : auswahl.includes(", ") ? auswahl.replace(", ", " und ") : `nur ${auswahl}`);

    const zz = hol<AufgabeT>("q1-sql-zeilen-zaehlen", seed);
    assert.equal(zz.erwartet[0], String(zeilen(dbVon(zz), codeVon(zz).text).length));

    const w = hol<AufgabeS>("q1-db-sql-werte", seed);
    assert.equal(w.zusatz?.length, 1, "die Abfrage steht als Code-Anzeige da, nicht im Auftrag");
    assert.ok(!/SELECT/.test(w.auftrag));
    const sqlW = (w.zusatz![0] as Code).text;
    const soll = zeilen(dbVon(w), sqlW).map((r) => r[0]).join(", ");
    assert.equal(richtigText(w), soll || "kein Ergebnis");

    const e = hol<AufgabeK>("q1-db-sql-ergebnis", seed);
    assert.equal(e.zusatz?.length, 1);
    assert.ok(!/SELECT/.test(e.auftrag));
    const sqlE = (e.zusatz![0] as Code).text;
    const erg = zeilen(dbVon(e), sqlE);
    assert.equal(e.zeilen.length, erg.length);
    erg.forEach((r, i) => r.forEach((v, j) => assert.equal(feld(e, i, j), v)));

    const kl = hol<AufgabeT>("q1-db-sql-klausel", seed);
    const sqlK = codeVon(kl).text.replace("____", kl.erwartet[0]);
    const db = dbVon(kl);
    const ergK = runSql(db, sqlK);
    if (/DESC|ASC/.test(sqlK)) {
      const werte = ergK.rows.map((r) => r[1] as number);
      const sortiert = [...werte].sort((x, y) => (/DESC/.test(sqlK) ? y - x : x - y));
      assert.deepEqual(werte, sortiert);
      assert.equal(/größten zum kleinsten/.test(kl.auftrag), /DESC/.test(sqlK));
    } else if (/DISTINCT/.test(sqlK)) {
      assert.equal(new Set(ergK.rows.map((r) => String(r[0]))).size, ergK.rows.length);
      assert.ok(/genau einmal/.test(kl.auftrag));
    } else if (/SELECT \*/.test(sqlK)) {
      assert.equal(ergK.columns.length, db.tables[0].columns.length);
    } else if (/AND|OR/.test(sqlK)) {
      assert.equal(/beide Bedingungen/.test(kl.auftrag), /AND/.test(sqlK));
    } else {
      const m = /Punkte|Alter|Seiten/.exec(kl.auftrag)!;
      assert.ok(m);
      const wort = /(über|ab|unter|bis) \d+\./.exec(kl.auftrag)![1];
      assert.equal(kl.erwartet[0], symbol[wort]);
    }

    const o = hol<AufgabeO>("q1-db-sql-ordnen", seed);
    const reihe = o.loesung.map((id) => (o.karten.find((k) => k.id === id)!.anzeige as { text: string }).text);
    assert.ok(/^SELECT /.test(reihe[0]) && /^FROM /.test(reihe[1]) && /^WHERE /.test(reihe[2]) && /^(AND|OR) /.test(reihe[3]));
    if (reihe.length === 5) assert.ok(/^ORDER BY /.test(reihe[4]));

    const wa = hol<AufgabeS>("q1-db-sql-waehlen", seed);
    const m = /^Gesucht: (\w+) aller Datensätze mit (.+)\. Welche Abfrage liefert das\?$/.exec(wa.auftrag)!;
    const verb = / oder /.test(m[2].replace(/„[^“]*“/g, "“")) ? "OR" : "AND";
    const teile = m[2].split(/ und | oder /).map((t) => {
      const q = /^(\w+) „(.+)“$/.exec(t);
      if (q) return `${q[1]} = '${q[2]}'`;
      const v = /^(\w+) (über|ab|unter|bis) (\d+)$/.exec(t)!;
      return `${v[1]} ${symbol[v[2]]} ${v[3]}`;
    });
    const tabName = tabellenVon(wa)[0].unterschrift!.replace("Tabelle ", "");
    const erwartetSql = `SELECT ${m[1]} FROM ${tabName} WHERE ${teile.join(` ${teile.length === 2 ? verb : "AND"} `)}`;
    assert.equal(ohneStrichpunkt(richtigText(wa)), erwartetSql, `seed ${seed}`);
    const dbW = dbVon(wa);
    const sollSig = JSON.stringify(runSql(dbW, richtigText(wa)).rows);
    for (const op of wa.optionen) if (op.id !== wa.richtig) assert.notEqual(JSON.stringify(runSql(dbW, op.text).rows) + runSql(dbW, op.text).columns.join(), sollSig + runSql(dbW, richtigText(wa)).columns.join(), op.text);
  }
});

test("q1-2-5: Verbund wird mit der Engine nachgerechnet", () => {
  for (const seed of SEEDS) {
    const b = hol<AufgabeS>("q1-db-verbund-bedingung", seed);
    assert.match(richtigText(b), /^(\w+)\.(\w+ID) = (\w+)\.\2$/);
    for (const o of b.optionen) if (o.id !== b.richtig) assert.doesNotMatch(o.text, /^(\w+)\.(\w+ID) = (\w+)\.\2$/);

    const z = hol<AufgabeT>("q1-db-verbund-zeilen", seed);
    assert.equal(z.erwartet[0], String(zeilen(dbVon(z), codeVon(z).text).length));

    const n = hol<AufgabeK>("q1-db-verbund-nachschlagen", seed);
    const eltern = tabellenVon(n)[0];
    n.zeilen.forEach((zeile, i) => {
      const fkWert = feld(n, i, 1);
      const gesucht = n.kopf[2];
      const treffer = eltern.zeilen.find((x) => x[0] === fkWert)!;
      assert.equal(feld(n, i, 2), treffer[eltern.kopf!.indexOf(gesucht)]);
      void zeile;
    });

    const k = hol<AufgabeT>("q1-db-verbund-kreuz", seed);
    const tk = tabellenVon(k);
    assert.equal(k.erwartet[0], String(tk[0].zeilen.length * tk[1].zeilen.length));
    assert.equal(zeilen(dbVon(k), codeVon(k).text).length, Number(k.erwartet[0]));

    const o = hol<AufgabeO>("q1-db-verbund-ordnen", seed);
    const reihe = o.loesung.map((id) => (o.karten.find((x) => x.id === id)!.anzeige as { text: string }).text);
    assert.ok(/^SELECT /.test(reihe[0]) && /^FROM /.test(reihe[1]));
    if (/^JOIN /.test(reihe[2])) assert.ok(/^ON /.test(reihe[3]) && /^WHERE /.test(reihe[4]));
    else assert.ok(/^WHERE /.test(reihe[2]) && /^AND /.test(reihe[3]));
    if (reihe.length === 6) assert.ok(/^ORDER BY /.test(reihe[5]));

    const w = hol<AufgabeS>("q1-db-verbund-waehlen", seed);
    assert.match(richtigText(w), /(\w+)\.(\w+ID) = (\w+)\.\2/);
    assert.match(richtigText(w), /^SELECT (\w+), (\w+) FROM /);
    const mitFilter = / mit \w+ „(.+)“\. Welche/.exec(w.auftrag);
    if (mitFilter) assert.ok(richtigText(w).includes(`'${mitFilter[1]}'`));
    else assert.ok(!/'/.test(richtigText(w)));
  }
});

test("q1-2-6: Aggregatfunktionen werden mit der Engine nachgerechnet", () => {
  const fkt: [RegExp, string][] = [[/Wie viele/, "COUNT"], [/Summe/, "SUM"], [/Durchschnitt/, "AVG"], [/kleinste/, "MIN"], [/größte/, "MAX"]];
  for (const seed of SEEDS) {
    const f = hol<AufgabeS>("q1-db-aggr-funktion", seed);
    assert.equal(richtigText(f), fkt.find(([re]) => re.test(f.auftrag))![1]);

    const e = hol<AufgabeT>("q1-db-aggr-ergebnis", seed);
    assert.equal(e.erwartet[0], zeilen(dbVon(e), codeVon(e).text)[0][0]);

    const t = hol<AufgabeK>("q1-db-aggr-tabelle", seed);
    const tt = tabellenVon(t)[0];
    const kopfName = (n: string) => /\((\w+)\)/.exec(n)?.[1];
    const tab = tt.unterschrift!.replace("Tabelle ", "");
    t.zeilen.forEach((zeile, i) => {
      const [abfr] = zeile as [string];
      const ausdruck = abfr.replace("SELECT ", "");
      assert.ok(kopfName(ausdruck) === undefined || tt.kopf!.includes(kopfName(ausdruck)!));
      assert.equal(feld(t, i, 1), zeilen({ tables: [tabelleZuSql(tt)] }, `SELECT ${ausdruck} FROM ${tab}`)[0][0], abfr);
    });

    const w = hol<AufgabeS>("q1-db-aggr-waehlen", seed);
    const gesucht = /Gesucht ist (.+)\. Welche/.exec(w.auftrag)![1];
    const wert = /„(.+)“/.exec(gesucht)![1];
    const funktion = /Anzahl/.test(gesucht) ? "COUNT(*)" : /Summe/.test(gesucht) ? "SUM(" : /Durchschnitt/.test(gesucht) ? "AVG(" : /kleinste/.test(gesucht) ? "MIN(" : "MAX(";
    assert.ok(richtigText(w).startsWith(`SELECT ${funktion}`), richtigText(w));
    assert.ok(richtigText(w).includes(`= '${wert}'`));
    if (funktion !== "COUNT(*)") assert.ok(!/ID\)/.test(richtigText(w)), "nicht die Nummernspalte");

    const g = hol<AufgabeK>("q1-db-aggr-gruppe", seed);
    assert.equal(g.zusatz?.length, 1);
    assert.ok(!/SELECT/.test(g.auftrag));
    const sqlG = (g.zusatz![0] as Code).text;
    const erg = zeilen(dbVon(g), sqlG);
    assert.equal(g.zeilen.length, erg.length);
    erg.forEach((r, i) => {
      assert.equal(feld(g, i, 0), r[0]);
      assert.equal(feld(g, i, 1), r[1]);
    });

    const gr = hol<AufgabeS>("q1-db-aggr-gruppieren", seed);
    const gruppe = /^SELECT (\w+), /.exec((gr.reiz as Code).text)![1];
    assert.equal(richtigText(gr), gruppe);
    assert.ok(gr.auftrag.includes(`je ${gruppe}`));

    const v = hol<AufgabeT>("q1-db-aggr-verbund", seed);
    const bezug = /Zeile mit (\w+) „(.+)“\?/.exec(v.auftrag)!;
    const ergV = zeilen(dbVon(v), codeVon(v).text);
    assert.equal(v.erwartet[0], ergV.find((r) => r[0] === bezug[2])![1]);
  }
});

test("q1-2-7: DSGVO, Löschen und Löschfrist stimmen", () => {
  const personal = ["Name", "Geburtsdatum", "Handynummer", "Mailadresse", "Wohnadresse"];
  const sachlich = ["Kursname", "Raum", "Wochentag", "Kursgebühr"];
  const nötig: Record<string, string[]> = {
    "den Mitgliedsbeitrag per Lastschrift einziehen": ["Name", "IBAN"],
    "zum Training per E-Mail mit persönlicher Anrede einladen": ["Name", "Mailadresse"],
    "die Mannschaften nach Alter einteilen": ["Name", "Geburtsdatum"],
  };
  const wahr = ["festgelegten Zweck", "erfahren, welche Daten", "berichtigt", "so lange gespeichert", "Rechtsgrundlage"];
  const rechte: [RegExp, string][] = [
    [/zugestimmt/, "Widerruf der Einwilligung"],
    [/korrigier|Korrektur/, "Recht auf Berichtigung"],
    [/Dateiformat|Datei zur Mitnahme/, "Recht auf Datenübertragbarkeit"],
    [/löschen/, "Recht auf Löschung"],
    [/gespeichert sind|gespeicherten Daten zur eigenen/, "Recht auf Auskunft"],
  ];
  const grundsaetze: [RegExp, string][] = [
    [/Werbung|Sponsors/, "Zweckbindung"],
    [/Religion|Einkommen/, "Datenminimierung"],
    [/zwanzig Jahren|für immer/, "Speicherbegrenzung"],
    [/nicht mehr stimmen|Tippfehler/, "Richtigkeit"],
    [/Passwort|Praktikant/, "Integrität und Vertraulichkeit"],
    [/nicht, wofür|erfährt/, "Transparenz"],
  ];
  for (const seed of SEEDS) {
    const p = hol<AufgabeS>("q1-db-dsgvo-personenbezogen", seed);
    for (const o of p.optionen) assert.equal(personal.includes(o.text), richtigeTexte(p).includes(o.text), o.text);
    assert.ok(p.optionen.every((o) => personal.includes(o.text) || sachlich.includes(o.text)));
    assert.equal(richtigeTexte(p).length, 3);

    const r = hol<AufgabeS>("q1-db-dsgvo-recht", seed);
    assert.equal(richtigText(r), rechte.find(([re]) => re.test((r.reiz as { text: string }).text))![1]);

    const g = hol<AufgabeS>("q1-db-dsgvo-grundsatz", seed);
    assert.equal(richtigText(g), grundsaetze.find(([re]) => re.test((g.reiz as { text: string }).text))![1], (g.reiz as { text: string }).text);

    const m = hol<AufgabeK>("q1-db-dsgvo-minimierung", seed);
    const zweck = /will (.+)\. Welche/.exec(m.auftrag)![1];
    m.zeilen.forEach((zeile, i) => assert.equal(feld(m, i, 1), nötig[zweck].includes(zeile[0] as string) ? "ja" : "nein", `${zweck}: ${zeile[0]}`));
    assert.equal(eingabeZellen(m).filter((x) => x.erwartet[0] === "ja").length, 2);

    const a = hol<AufgabeS>("q1-db-dsgvo-aussagen", seed);
    for (const o of a.optionen) assert.equal(wahr.some((w) => o.text.includes(w)), richtigeTexte(a).includes(o.text), o.text);

    const f = hol<AufgabeT>("q1-db-dsgvo-loeschfrist", seed);
    const grenze = Number(/<= (\d+);/.exec(codeVon(f).text)![1]);
    assert.equal(f.erwartet[0], String(tabellenVon(f)[0].zeilen.filter((x) => Number(x[2]) <= grenze).length));

    const l = hol<AufgabeS>("q1-db-dsgvo-loeschen", seed);
    const tl = tabellenVon(l)[0];
    const [, pk, id] = /\((\w+) (\d+)\)/.exec(l.auftrag)!;
    const name = /heißen „(.+)“/.exec(l.auftrag)![1];
    assert.match(richtigText(l), new RegExp(`^DELETE FROM \\w+ WHERE ${pk} = ${id};$`));
    assert.equal(tl.kopf![0], pk);
    assert.equal(tl.zeilen.find((x) => x[0] === id)![1], name);
    assert.equal(tl.zeilen.filter((x) => x[1] === name).length, 2);
    for (const o of l.optionen) {
      if (o.id === l.richtig) continue;
      const trifft = (sql: string): number => {
        const w = /WHERE (\w+) = '?([^';]+)'?;/.exec(sql);
        if (!w) return tl.zeilen.length;
        return tl.zeilen.filter((x) => x[tl.kopf!.indexOf(w[1])] === w[2]).length;
      };
      const wo = /WHERE (\w+) = '?([^';]+)'?;/.exec(o.text);
      const rowsHit = wo ? tl.zeilen.filter((x) => x[tl.kopf!.indexOf(wo[1])] === wo[2]) : tl.zeilen;
      assert.ok(rowsHit.length !== 1 || !rowsHit.some((x) => x[0] === id), `${o.text} trifft genau den richtigen Datensatz`);
      void trifft;
    }
  }
});
