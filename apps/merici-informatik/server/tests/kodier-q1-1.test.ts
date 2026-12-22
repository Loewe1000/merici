// Q1, Kapitel 1 Datenanalyse und KI: jede Übung ist erzeugbar, die Lösung ist richtig und wird aus den Daten der Aufgabe
// nachgerechnet, eine falsche Antwort fällt durch, und die Aufgaben sind vielfältig.
// npx tsx --test server/tests/kodier-q1-1.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { getBlockDef, taskFromSeed, contentKey } from "../../src/content/index.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { ortVon } from "../../src/content/kodier/gliederung.ts";
import type { Anzeige, Aufgabe, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ, GraphKnoten } from "../../src/content/kodier/aufgaben.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { anzeigeText, fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { Q1_CHANCEN, Q1_EINGABEN_KRITISCH, Q1_RISIKEN, Q1_UMGANG_FAELLE } from "../../src/content/kodier/kapitel/q1-1-datenanalyse-ki.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 5 + 1);
const eintraege = KATALOG.filter((e) => e.ort?.startsWith("q1-1-"));
const hol = <A extends Aufgabe>(id: string, seed: number): A => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as A;

type Tabelle = Extract<Anzeige, { art: "tabelle" }>;
type Graph = Extract<Anzeige, { art: "graph" }>;
type Diagramm = Extract<Anzeige, { art: "diagramm" }>;
const reizListe = (a: Aufgabe): Anzeige[] => {
  const reiz = "reiz" in a ? (a as { reiz?: Anzeige | readonly Anzeige[] }).reiz : undefined;
  return (Array.isArray(reiz) ? reiz : [reiz]).filter((x): x is Anzeige => !!x);
};
const tabelleVon = (a: Aufgabe): Tabelle => reizListe(a).find((x): x is Tabelle => x.art === "tabelle")!;
const graphVon = (a: Aufgabe): Graph => reizListe(a).find((x): x is Graph => x.art === "graph")!;
const diagrammVon = (a: Aufgabe): Diagramm => reizListe(a).find((x): x is Diagramm => x.art === "diagramm")!;
const richtigText = (a: AufgabeS): string => a.optionen.find((o) => o.id === a.richtig)!.text;
const richtigeTexte = (a: AufgabeS): string[] => (a.richtigMehrere ?? [a.richtig]).map((id) => a.optionen.find((o) => o.id === id)!.text);
const zelle = (z: unknown): string => (typeof z === "string" ? z : (z as { erwartet: string[] }).erwartet[0]);
const zahl = (t: string): number => Number(t.replace("−", "-"));

test("Katalog: 5 bis 7 Übungen je Unterkapitel, Erarbeitung zuerst, Formate gemischt", () => {
  const nachOrt = new Map<string, typeof eintraege>();
  for (const e of eintraege) nachOrt.set(e.ort!, [...(nachOrt.get(e.ort!) ?? []), e]);
  assert.equal(nachOrt.size, 6);
  for (const [ort, liste] of nachOrt) {
    assert.ok(ortVon(ort));
    assert.ok(liste.length >= 5 && liste.length <= 7, `${ort}: ${liste.length} Übungen`);
    assert.ok(new Set(liste.map((e) => e.format)).size >= 3, `${ort}: mindestens drei Formate`);
    assert.ok(hol(liste[0].id, 1).info, `${ort}: die erste Übung ist eine Erarbeitung mit Info-Kasten`);
  }
  assert.equal(eintraege.length, 39);
  assert.equal(new Set(eintraege.map((e) => e.id)).size, eintraege.length);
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
      assert.ok(a.auftrag.length <= 160, `${e.id}: Auftrag zu lang (${a.auftrag.length})`);
      assert.equal(new Set(a.tipps).size, 3, `${e.id}: drei verschiedene Tipps`);
      assert.ok(pruefeEingaben(a, richtigeAntwort(a)).richtig, `${e.id} seed ${seed}: richtige Antwort wird nicht angenommen`);
      for (const v of [0, 1, 2]) {
        const p = pruefeEingaben(a, falscheAntwort(a, v));
        assert.ok(!p.richtig, `${e.id} seed ${seed}: falsche Antwort gilt als richtig`);
        assert.ok(p.hinweis && !/—| – |Falsch/.test(p.hinweis), `${e.id}: Hinweis „${p.hinweis}“`);
        const art = fehlerArt(a, p);
        assert.ok(art, `${e.id}: Fehlerart`);
        assert.ok(art.tag !== "Antwort falsch" && art.tag.length >= 3 && art.tag.length <= 40, `${e.id}: Stichwort „${art.tag}“ zu ${p.fehlercode}`);
        assert.ok(!/\d/.test(art.code.split(".")[2] ?? ""), `${art.code}: Fehlercode ohne Zahlen`);
      }
      for (const x of [...reizListe(a), ...(a.info?.anzeige ? [a.info.anzeige] : [])]) assert.ok(anzeigeText(x).length > 5, `${e.id}: Text der Anzeige`);
      if (a.format === "S") {
        for (const o of a.optionen) if (o.id !== a.richtig && !a.richtigMehrere?.includes(o.id)) {
          assert.ok(o.hinweis && o.fehlercode, `${e.id}: falsche Option „${o.text}“ ohne Hinweis`);
          assert.ok(!/—| – |Falsch/.test(o.hinweis), `${e.id}: ${o.hinweis}`);
          const art = fehlerArt(a, { richtig: false, fehlercode: o.fehlercode, hinweis: o.hinweis });
          assert.ok(art && art.tag !== "Antwort falsch", `${e.id}: Fehlercode ${o.fehlercode} braucht ein Stichwort in TAGS`);
          assert.ok(!/\d/.test(art.code.split(".")[2] ?? ""), `${art.code}: Fehlercode ohne Zahlen`);
          codes.add(o.fehlercode!);
        }
        assert.equal(new Set(a.optionen.map((o) => o.text)).size, a.optionen.length, `${e.id} seed ${seed}: doppelte Optionen`);
      }
    }
  }
  assert.ok(codes.size >= 20, `nur ${codes.size} Fehlercodes`);
});

test("Vielfalt: mindestens 40 von 60 Seeds ergeben verschiedene Aufgaben", () => {
  for (const e of eintraege) {
    const def = getBlockDef(e.id)!;
    const keys = new Set(SEEDS.map((s) => contentKey(taskFromSeed(def, 1, s), def)));
    assert.ok(keys.size >= 40, `${e.id}: nur ${keys.size} verschiedene Aufgaben in ${SEEDS.length} Seeds`);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// q1-1-1 Daten strukturieren

test("q1-1-1: Begriffe, Zählen, Notizen, Schlüssel und Probleme stimmen mit der Tabelle überein", () => {
  const begriffe: Record<string, string> = { "ein Wert": "wert", "ein Datensatz": "datensatz", "ein Attribut": "attribut" };
  for (const seed of SEEDS) {
    const b = hol<AufgabeS>("q1-daten-begriffe", seed);
    const t = reizListe(b)[0] as Tabelle;
    const hervor = t.hervor!;
    const modus = hervor.length === 1 ? "wert" : new Set(hervor.map((h) => h[0])).size === 1 ? "datensatz" : "attribut";
    if (modus === "datensatz") assert.equal(hervor.length, t.kopf!.length);
    if (modus === "attribut") assert.equal(hervor.length, t.zeilen.length);
    assert.equal(begriffe[richtigText(b)], modus, `seed ${seed}`);

    const z = hol<AufgabeT>("q1-daten-zaehlen", seed);
    const tz = tabelleVon(z);
    const soll = /Datensätze enthält/.test(z.auftrag) ? tz.zeilen.length : /Attribute/.test(z.auftrag) ? tz.kopf!.length : tz.zeilen.length * tz.kopf!.length;
    assert.equal(z.erwartet[0], String(soll), `seed ${seed}`);

    const n = hol<AufgabeK>("q1-daten-notiz", seed);
    const notizen = (n.reiz as Tabelle).zeilen.map((r) => r[0]);
    n.zeilen.forEach((zeile, i) => {
      assert.ok(notizen[i].startsWith(zelle(zeile[0])) || notizen[i].includes(zelle(zeile[0])), `Notiz ${i} nennt ${zelle(zeile[0])}`);
      for (const c of [1, 2, 3]) assert.ok(notizen.some((x) => x.includes(zelle(zeile[c]))), `${zelle(zeile[c])} steht in einer Notiz`);
      assert.ok(notizen[i].includes(zelle(zeile[1])) && notizen[i].includes(zelle(zeile[2])) && notizen[i].includes(zelle(zeile[3])), `Notiz ${i} enthält alle Werte seiner Zeile`);
    });

    const s = hol<AufgabeS>("q1-daten-schluessel", seed);
    const ts = tabelleVon(s);
    const spalte = (titel: string) => ts.zeilen.map((r) => r[ts.kopf!.indexOf(titel)]);
    const eindeutig = ts.kopf!.filter((k) => new Set(spalte(k)).size === ts.zeilen.length);
    assert.deepEqual(eindeutig, [richtigText(s)], `seed ${seed}`);

    const p = hol<AufgabeS>("q1-daten-problem", seed);
    const tp = tabelleVon(p);
    const alle = tp.zeilen.flat();
    const r = richtigText(p);
    if (/mehrere Werte/.test(r)) assert.ok(alle.some((x) => x.includes(",") && !/\d,\d/.test(x)));
    else if (/Einheiten/.test(r)) assert.ok(alle.some((x) => /min$/.test(x)) && alle.some((x) => /h$/.test(x)));
    else if (/verschieden geschrieben/.test(r)) assert.ok(new Set(tp.zeilen.map((x) => x[1])).size >= 3);
    else {
      assert.match(r, /fehlt/);
      assert.ok(alle.includes(""));
    }
    if (!/mehrere Werte/.test(r)) assert.ok(!alle.some((x) => x.includes(",") && !/\d,\d/.test(x)), "nur ein Problem je Tabelle");
    if (!/fehlt/.test(r)) assert.ok(!alle.includes(""), "keine leeren Zellen ohne das Problem");

    const ty = hol<AufgabeZ>("q1-daten-typen", seed);
    for (const [l, rr] of Object.entries(ty.loesung)) {
      const wert = (ty.links.find((k) => k.id === l)!.anzeige as { text: string }).text.split(": ")[1];
      const typ = (ty.rechts.find((k) => k.id === rr)!.anzeige as { text: string }).text;
      const erkannt = /^(ja|nein)$/.test(wert) ? "Ja oder Nein" : /^\d{2}\.\d{2}\.\d{4}$/.test(wert) ? "Datum" : /^\d+$/.test(wert) ? "ganze Zahl" : /^\d+,\d+$/.test(wert) ? "Dezimalzahl" : "Text";
      // „7b“ und „38“: Klassen sind Text, Schuhgrößen ganze Zahlen
      if (erkannt === "ganze Zahl" || erkannt === "Text") assert.ok(typ === erkannt || /^\d[a-z]$/.test(wert), `${wert} → ${typ}`);
      else assert.equal(typ, erkannt, `${wert}`);
    }
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// q1-1-2 Filtern und sortieren

type Bed = (r: readonly string[]) => boolean;
/** Eine Bedingung wie „Ballwurf in m > 30“ oder „Klasse = 7a“ gegen die Tabelle auswerten */
function bedingung(t: Tabelle, text: string): Bed {
  const m = /^(.+) (>|<|≥|≤|=) (\S+)$/.exec(text)!;
  const c = t.kopf!.indexOf(m[1]);
  assert.ok(c >= 0, `Spalte „${m[1]}“`);
  return (r) => {
    if (m[2] === "=") return r[c] === m[3];
    const a = Number(r[c]);
    const b = Number(m[3]);
    return m[2] === ">" ? a > b : m[2] === "<" ? a < b : m[2] === "≥" ? a >= b : a <= b;
  };
}
const zweiBedingungen = (a: Aufgabe) => {
  const m = /„(.+?) (UND|ODER) (.+?)“/.exec(a.auftrag)!;
  const t = tabelleVon(a);
  return { t, b1: bedingung(t, m[1]), b2: bedingung(t, m[3]), und: m[2] === "UND" };
};

test("q1-1-2: Filter, Sortierung und Formeln werden aus der Tabelle nachgerechnet", () => {
  let wetter = 0;
  let bjs = 0;
  for (const seed of SEEDS) {
    const f = hol<AufgabeT>("q1-filter-zaehlen", seed);
    const tf = tabelleVon(f);
    assert.equal(f.erwartet[0], String(tf.zeilen.filter(bedingung(tf, /„(.+)“/.exec(f.auftrag)![1])).length), `seed ${seed}`);
    if (tf.kopf![0] === "Tag") wetter++;
    else bjs++;

    const u = hol<AufgabeT>("q1-filter-und-oder", seed);
    const zu = zweiBedingungen(u);
    const treffer = zu.t.zeilen.filter((r) => (zu.und ? zu.b1(r) && zu.b2(r) : zu.b1(r) || zu.b2(r))).length;
    const anders = zu.t.zeilen.filter((r) => (zu.und ? zu.b1(r) || zu.b2(r) : zu.b1(r) && zu.b2(r))).length;
    assert.equal(u.erwartet[0], String(treffer), `seed ${seed}`);
    assert.notEqual(treffer, anders, "UND und ODER unterscheiden sich");

    const a = hol<AufgabeS>("q1-filter-auswahl", seed);
    const za = zweiBedingungen(a);
    const soll = za.t.zeilen.filter((r) => (za.und ? za.b1(r) && za.b2(r) : za.b1(r) || za.b2(r))).map((r) => r[0]).sort();
    assert.deepEqual(richtigeTexte(a).sort(), soll, `seed ${seed}`);
    assert.ok(soll.length >= 2);

    const p = hol<AufgabeT>("q1-sort-platz", seed);
    const tp = tabelleVon(p);
    const m = /nach „(.+?)“ (aufsteigend|absteigend).*Platz (\d)\?/.exec(p.auftrag)!;
    const c = tp.kopf!.indexOf(m[1]);
    const sortiert = [...tp.zeilen].sort((x, y) => (m[2] === "aufsteigend" ? Number(x[c]) - Number(y[c]) : Number(y[c]) - Number(x[c])));
    assert.equal(p.erwartet[0], sortiert[Number(m[3]) - 1][0], `seed ${seed}`);

    const o = hol<AufgabeO>("q1-sort-reihenfolge", seed);
    const text = (id: string) => (o.karten.find((k) => k.id === id)!.anzeige as { text: string }).text;
    const geordnet = o.loesung.map(text);
    if (/alphabetisch/.test(o.auftrag)) assert.deepEqual(geordnet, [...geordnet].sort((x, y) => x.localeCompare(y, "de")));
    else {
      const werte = geordnet.map((t) => Number(t.split(": ")[1]));
      assert.deepEqual(werte, [...werte].sort((x, y) => x - y));
      assert.equal(new Set(werte).size, werte.length);
    }
    assert.notDeepEqual(o.karten.map((k) => k.id), o.loesung, "nie schon sortiert");

    const fe = hol<AufgabeT>("q1-formel-ergebnis", seed);
    const tabelle = tabelleVon(fe);
    const formel = /Formel (=.+)\?$/.exec(fe.auftrag)![1];
    const [, fn, sp, von, bis, rest] = /^=(\S+?)\(([A-C])(\d+):[A-C](\d+)(?:;"(>\d+)")?\)$/.exec(formel)!;
    const col = "ABC".indexOf(sp) + 1;
    const werte = tabelle.zeilen.slice(Number(von) - 1, Number(bis)).map((r) => Number(r[col]));
    assert.equal(werte.length, Number(bis) - Number(von) + 1);
    assert.ok(tabelle.zeilen[0].slice(1).every((t) => isNaN(Number(t))), "Zeile 1 enthält Überschriften");
    const summe = werte.reduce((x, y) => x + y, 0);
    const soll2 = fn === "SUMME" ? summe : fn === "MITTELWERT" ? summe / werte.length : fn === "MAX" ? Math.max(...werte) : fn === "MIN" ? Math.min(...werte) : werte.filter((w) => w > Number(rest.slice(1))).length;
    assert.ok(Number.isInteger(soll2), `${formel}: ganze Zahl`);
    assert.equal(fe.erwartet[0], String(soll2), `seed ${seed}: ${formel}`);

    const fw = hol<AufgabeS>("q1-formel-wahl", seed);
    const tw = tabelleVon(fw);
    const bereich = /in ([A-C]\d+:[A-C]\d+)/.exec(fw.auftrag)![1];
    assert.ok(fw.optionen.every((o) => o.text.endsWith(`(${bereich})`)), "alle Formeln haben denselben Bereich");
    const [, sp2, v2, b2] = /^([A-C])(\d+):[A-C](\d+)$/.exec(bereich)!;
    const w2 = tw.zeilen.slice(Number(v2) - 1, Number(b2)).map((r) => Number(r["ABC".indexOf(sp2) + 1]));
    const gefragt = /berechnet (die Summe|den Durchschnitt|den größten Wert|den kleinsten Wert)/.exec(fw.auftrag)![1];
    const fnSoll = { "die Summe": "SUMME", "den Durchschnitt": "MITTELWERT", "den größten Wert": "MAX", "den kleinsten Wert": "MIN" }[gefragt];
    assert.equal(richtigText(fw), `=${fnSoll}(${bereich})`);
    assert.ok(w2.length >= 3);
  }
  assert.ok(wetter > 10 && bjs > 10, `beide Datensätze kommen vor (${wetter} Wetter, ${bjs} Bundesjugendspiele)`);
});

// ---------------------------------------------------------------------------------------------------------------------
// q1-1-3 Diagramme

test("q1-1-3: Diagramme: abgelesene Werte, Unterschiede, Anteile, Aussagen und Achsen stimmen", () => {
  const typen = new Set<string>();
  for (const seed of SEEDS) {
    const t = hol<AufgabeS>("q1-diagramm-typ", seed);
    const situation = (reizListe(t)[0] as { text: string }).text;
    const erwartet = /direkt miteinander vergleichen/.test(situation) ? "Säulendiagramm" : /Du zeigst, wie sich .* entwickelt/.test(situation) ? "Liniendiagramm" : "Kreisdiagramm";
    assert.equal(richtigText(t), erwartet, situation);
    typen.add(erwartet);

    const ab = hol<AufgabeT>("q1-diagramm-ablesen", seed);
    const d = diagrammVon(ab);
    assert.equal(d.typ, "saeulen");
    assert.equal(d.schritt, 5);
    assert.equal(new Set(d.daten.map((x) => x.wert)).size, d.daten.length);
    assert.ok(d.daten.every((x) => x.wert % 5 === 0 && x.wert >= 5 && x.wert <= 40));
    const treffer = d.daten.filter((x) => new RegExp(`(^|[ ])${x.rubrik}([ ?]|$)`).test(ab.auftrag));
    assert.equal(treffer.length, 1, ab.auftrag);
    assert.equal(ab.erwartet[0], String(treffer[0].wert));

    const k = hol<AufgabeK>("q1-diagramm-tabelle", seed);
    const dk = k.reiz as Diagramm;
    const summe = dk.daten.reduce((x, y) => x + y.wert, 0);
    k.zeilen.slice(0, -1).forEach((zeile, i) => {
      assert.equal(zeile[0], dk.daten[i].rubrik);
      assert.equal(zelle(zeile[1]), String(dk.daten[i].wert));
    });
    assert.equal(zelle(k.zeilen[k.zeilen.length - 1][1]), String(summe));

    const li = hol<AufgabeT>("q1-diagramm-linie", seed);
    const dl = diagrammVon(li);
    const [, ra, rb] = /zwischen „(.+?)“ und „(.+?)“/.exec(li.auftrag)!;
    const wa = dl.daten.find((x) => x.rubrik === ra)!.wert;
    const wb = dl.daten.find((x) => x.rubrik === rb)!.wert;
    assert.equal(li.erwartet[0], String(Math.abs(wa - wb)));
    assert.ok(wa !== wb);
    assert.ok(dl.daten.every((x) => (x.wert - dl.min!) % dl.schritt! === 0 && x.wert > dl.min! && x.wert < dl.max!), "Punkte liegen auf Achsenlinien");

    const kr = hol<AufgabeT>("q1-diagramm-kreis", seed);
    const dkr = diagrammVon(kr);
    assert.equal(dkr.daten.reduce((x, y) => x + y.wert, 0), 100);
    const gesamt = Number(/^(\d+) Kinder/.exec(kr.auftrag)![1]);
    const rubrik = /„(.+?)“ gewählt/.exec(kr.auftrag)![1];
    const prozent = dkr.daten.find((x) => x.rubrik === rubrik)!.wert;
    assert.equal(kr.erwartet[0], String((gesamt * prozent) / 100));
    assert.ok(Number.isInteger((gesamt * prozent) / 100));

    const au = hol<AufgabeS>("q1-diagramm-aussagen", seed);
    const da = diagrammVon(au);
    const wert = (r: string) => da.daten.find((x) => x.rubrik === r)!.wert;
    const stimmt = (s: string): boolean => {
      let m = /^„(.+?)“ hat den höchsten Wert\.$/.exec(s);
      if (m) return wert(m[1]) === Math.max(...da.daten.map((x) => x.wert));
      m = /^„(.+?)“ hat den niedrigsten Wert\.$/.exec(s);
      if (m) return wert(m[1]) === Math.min(...da.daten.map((x) => x.wert));
      m = /^„(.+?)“ hat einen höheren Wert als „(.+?)“\.$/.exec(s);
      if (m) return wert(m[1]) > wert(m[2]);
      m = /^„(.+?)“ und „(.+?)“ haben gleich viel\.$/.exec(s);
      if (m) return wert(m[1]) === wert(m[2]);
      throw new Error(`Aussage nicht erkannt: ${s}`);
    };
    for (const o of au.optionen) assert.equal(stimmt(o.text), (au.richtigMehrere ?? []).includes(o.id), `${o.text}`);
    assert.ok(au.richtigMehrere!.length >= 2 && au.richtigMehrere!.length <= 3);

    const ac = hol<AufgabeS>("q1-diagramm-achse", seed);
    const dc = diagrammVon(ac);
    assert.ok(dc.min! >= 50 && dc.max! - dc.min! === 20);
    assert.ok(dc.daten.every((x) => x.wert > dc.min! && x.wert <= dc.max!));
    assert.match(richtigText(ac), /Achse beginnt nicht bei 0/);
    const [a, b] = [dc.daten[0].wert, dc.daten[1].wert];
    assert.ok(a / b < 1.5, "in Wirklichkeit kaum ein Unterschied");
    assert.ok((a - dc.min!) / (b - dc.min!) >= 2, "aber die Säulen wirken mindestens doppelt so hoch");
  }
  assert.equal(typen.size, 3, "alle drei Diagrammtypen kommen vor");
});

// ---------------------------------------------------------------------------------------------------------------------
// q1-1-4 Perzeptron

/** Gewichte (aus den Kantentexten „w1 = −2“) und Schwellenwert (aus „Σ ≥ 3“) einer Skizze; Eingaben, wenn sie in den Knoten stehen */
function perz(g: Graph) {
  const w = g.kanten.filter((k) => /^w\d = /.test(k.text ?? "")).map((k) => zahl(k.text!.split(" = ")[1]));
  const theta = Number(/Σ ≥ (-?\d+)/.exec(g.knoten.find((k) => k.id === "p")!.text)![1]);
  const x = g.knoten.filter((k: GraphKnoten) => /^x\d = /.test(k.text)).map((k) => Number(k.text.split(" = ")[1]));
  return { w, theta, x };
}
const ausgabe = (w: number[], theta: number, x: readonly number[]) => (w.reduce((a, wi, i) => a + wi * x[i], 0) >= theta ? 1 : 0);

test("q1-1-4: Perzeptron: Summen, Ausgaben, Gatter, Lernschritt und Test werden nachgerechnet", () => {
  const gatter: Record<string, (a: number, b: number) => number> = { UND: (a, b) => (a && b ? 1 : 0), ODER: (a, b) => (a || b ? 1 : 0) };
  for (const seed of SEEDS) {
    const s = hol<AufgabeK>("q1-perz-summe", seed);
    const { w, theta } = perz(graphVon(s));
    assert.equal(w.length, 2);
    const ausgaben = new Set<string>();
    for (const zeile of s.zeilen) {
      const x = [Number(zeile[0]), Number(zeile[1])];
      assert.equal(zelle(zeile[2]), String(w[0] * x[0] + w[1] * x[1]));
      assert.equal(zelle(zeile[3]), String(ausgabe(w, theta, x)));
      ausgaben.add(zelle(zeile[3]));
    }
    assert.equal(ausgaben.size, 2, "beide Ausgaben kommen vor");

    const r = hol<AufgabeT>("q1-perz-rechnen", seed);
    const pr = perz(graphVon(r));
    assert.equal(pr.w.length, 3);
    assert.ok(pr.w.some((x) => x < 0), "mindestens ein negatives Gewicht");
    assert.equal(zahl(r.erwartet[0]), pr.w.reduce((a, wi, i) => a + wi * pr.x[i], 0));
    assert.ok(r.erwartet.every((e) => zahl(e) === zahl(r.erwartet[0])));

    const l = hol<AufgabeS>("q1-perz-logik", seed);
    const ziel = /logische (UND|ODER)/.exec(l.auftrag)![1];
    const dreier = (t: string) => {
      const m = /w1 = (\d), w2 = (\d), Schwellenwert (\d+)/.exec(t)!;
      return { w: [Number(m[1]), Number(m[2])], theta: Number(m[3]) };
    };
    for (const o of l.optionen) {
      const d = dreier(o.text);
      const tabelleOk = [[0, 0], [0, 1], [1, 0], [1, 1]].every((x) => ausgabe(d.w, d.theta, x) === gatter[ziel](x[0], x[1]));
      assert.equal(tabelleOk, o.id === l.richtig, `${o.text} für ${ziel}`);
    }

    const le = hol<AufgabeK>("q1-perz-lernen", seed);
    const pl = perz(graphVon(le));
    const soll = Number(zelle(le.zeilen[0][1]));
    const summe = pl.w.reduce((a, wi, i) => a + wi * pl.x[i], 0);
    const y = summe >= pl.theta ? 1 : 0;
    assert.notEqual(y, soll, "das Perzeptron irrt sich, sonst gäbe es nichts zu lernen");
    assert.equal(zahl(zelle(le.zeilen[1][1])), summe);
    assert.equal(zahl(zelle(le.zeilen[2][1])), y);
    assert.equal(zahl(zelle(le.zeilen[3][1])), soll - y);
    assert.equal(zahl(zelle(le.zeilen[4][1])), pl.w[0] + (soll - y) * pl.x[0]);
    assert.equal(zahl(zelle(le.zeilen[5][1])), pl.w[1] + (soll - y) * pl.x[1]);
    assert.deepEqual(
      (le.zeilen[3][1] as { erwartet: string[] }).erwartet.map(zahl).filter((v, i, a) => a.indexOf(v) === i),
      [soll - y],
    );

    const te = hol<AufgabeK>("q1-perz-test", seed);
    const pt = perz(graphVon(te));
    const zielT = /soll (UND|ODER) berechnen/.exec(te.auftrag)![1];
    let falsch = 0;
    for (const zeile of te.zeilen) {
      const x = [Number(zeile[0]), Number(zeile[1])];
      assert.equal(zeile[3], String(pt.w[0] * x[0] + pt.w[1] * x[1]));
      assert.equal(zeile[2], String(gatter[zielT](x[0], x[1])));
      const yy = ausgabe(pt.w, pt.theta, x);
      assert.equal(zelle(zeile[4]), String(yy));
      assert.equal(zelle(zeile[5]), yy === gatter[zielT](x[0], x[1]) ? "ja" : "nein");
      if (yy !== gatter[zielT](x[0], x[1])) falsch++;
    }
    assert.ok(falsch >= 1 && falsch <= 2);

    const au = hol<AufgabeS>("q1-perz-aussagen", seed);
    assert.ok(au.richtigMehrere!.length >= 2 && au.richtigMehrere!.length <= 3);
    for (const o of au.optionen.filter((x) => au.richtigMehrere!.includes(x.id))) assert.ok(!/immer|nie dazu|trotzdem/.test(o.text), `${o.text}`);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// q1-1-5 Einfache KI-Verfahren

test("q1-1-5: k nächste Nachbarn, Entscheidungsbaum und Testdaten werden nachgerechnet", () => {
  for (const seed of SEEDS) {
    const kn = hol<AufgabeS>("q1-knn-klasse", seed);
    const g = graphVon(kn);
    const k = Number(/k = (\d)/.exec(kn.auftrag)![1]);
    const neu = g.knoten.find((n) => n.text === "?")!;
    const punkte = g.knoten.filter((n) => n.text !== "?").map((n) => ({ klasse: n.text, d: (Math.abs(n.x - neu.x) + Math.abs(n.y - neu.y)) / 76, form: n.form }));
    assert.equal(punkte.length, 7);
    assert.ok(punkte.every((p) => (p.klasse === "A") === (p.form === "kreis")), "A ist ein Kreis, B ein Rechteck");
    const nah = [...punkte].sort((a, b) => a.d - b.d);
    assert.ok(nah[k].d - nah[k - 1].d >= 0.99, "der k-te Nachbar ist klar näher als der nächste (Abstand: Unterschied in x plus Unterschied in y)");
    const a = nah.slice(0, k).filter((p) => p.klasse === "A").length;
    assert.equal(richtigText(kn), a > k / 2 ? "Klasse A" : "Klasse B", `seed ${seed}`);
    const alleA = punkte.filter((p) => p.klasse === "A").length;
    assert.notEqual(alleA > 3 ? "Klasse A" : "Klasse B", richtigText(kn), "die Mehrheit aller Punkte führt in die Irre");
    const xs = g.knoten.map((n) => `${n.x},${n.y}`);
    assert.equal(new Set(xs).size, xs.length, "keine zwei Punkte übereinander");

    const ab = hol<AufgabeK>("q1-knn-abstand", seed);
    const t = ab.reiz as Tabelle;
    const n = t.zeilen[t.zeilen.length - 1];
    ab.zeilen.forEach((zeile, i) => {
      const p = t.zeilen[i];
      assert.equal(zelle(zeile[1]), String(Math.abs(Number(p[1]) - Number(n[1])) + Math.abs(Number(p[2]) - Number(n[2]))));
    });

    const na = hol<AufgabeT>("q1-knn-nachbarn", seed);
    const tn = tabelleVon(na);
    const [, xn, yn] = /\(x = (\d), y = (\d)\)/.exec(na.auftrag)!;
    const mit = tn.zeilen.map((r) => ({ klasse: r[3], d: Math.abs(Number(r[1]) - Number(xn)) + Math.abs(Number(r[2]) - Number(yn)) })).sort((x, y) => x.d - y.d);
    assert.ok(mit[2].d < mit[3].d, "die drei nächsten sind eindeutig");
    const klassen = [...new Set(mit.map((m) => m.klasse))];
    assert.equal(klassen.length, 2);
    const best = klassen.find((c) => mit.slice(0, 3).filter((m) => m.klasse === c).length >= 2)!;
    assert.equal(na.erwartet[0], best);

    const ba = hol<AufgabeS>("q1-baum-ausfuehren", seed);
    const gb = graphVon(ba);
    const [, temp, regen, wind] = /Heute: (\d+) °C, es regnet( nicht)?, Wind (\d+) km\/h/.exec(ba.auftrag)!;
    const beantworte = (frage: string): boolean => {
      if (frage === "Regnet es?") return !regen;
      const m = /^(Temperatur|Wind) > (\d+)\?$/.exec(frage)!;
      return Number(m[1] === "Temperatur" ? temp : wind) > Number(m[2]);
    };
    let knoten = "w";
    while (!gb.knoten.find((x) => x.id === knoten)!.ende) {
      const frage = gb.knoten.find((x) => x.id === knoten)!.text;
      knoten = gb.kanten.find((e) => e.von === knoten && e.text === (beantworte(frage) ? "ja" : "nein"))!.nach;
    }
    assert.equal(richtigText(ba), gb.knoten.find((x) => x.id === knoten)!.text, `seed ${seed}`);
    assert.equal(gb.knoten.filter((x) => x.ende).length, 4);
    assert.equal(new Set(gb.knoten.filter((x) => !x.ende).map((x) => x.text.split(" ")[0])).size, 3, "drei verschiedene Fragen");
    assert.ok(gb.knoten.filter((x) => /^(Temperatur|Wind)/.test(x.text)).every((x) => Number(/> (\d+)/.exec(x.text)![1]) !== Number(x.text.startsWith("Temperatur") ? temp : wind)), "kein Wert genau auf der Grenze");

    const te = hol<AufgabeK>("q1-test-auswerten", seed);
    const zeilen = te.zeilen.slice(0, 5);
    const treffer = zeilen.filter((r) => r[1] === r[2]).length;
    zeilen.forEach((r) => assert.equal(zelle(r[3]), r[1] === r[2] ? "ja" : "nein"));
    assert.equal(zelle(te.zeilen[5][3]), String(treffer));
    assert.equal(zelle(te.zeilen[6][3]), String(treffer * 20));
    assert.ok(treffer >= 2 && treffer <= 4);

    const tt = hol<AufgabeS>("q1-train-test", seed);
    assert.match(richtigText(tt), /Testdaten müssen neu sein/);

    const rl = hol<AufgabeS>("q1-regeln-oder-lernen", seed);
    const lernen = richtigeTexte(rl);
    assert.ok(lernen.length >= 2 && lernen.length <= 3);
    assert.ok(lernen.every((l) => /gelernt|trainiert|vorschlägt|Training|Beispiele gesehen|passen/.test(l)), lernen.join(" | "));
    assert.ok(rl.optionen.filter((o) => !lernen.includes(o.text)).every((o) => !/gelernt|trainiert|Training/.test(o.text)));
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// q1-1-6 Chancen und Risiken

test("q1-1-6: Halluzination, Datenschutz, Umgang, Bias und Chancen/Risiken stimmen", () => {
  for (const seed of SEEDS) {
    const h = hol<AufgabeS>("q1-risiko-halluzination", seed);
    assert.match(richtigText(h), /gegenprüfen/);
    assert.equal(h.optionen.length, 4);

    const d = hol<AufgabeS>("q1-risiko-datenschutz", seed);
    const kritisch = richtigeTexte(d);
    assert.ok(kritisch.every((x) => Q1_EINGABEN_KRITISCH.includes(x)));
    assert.ok(d.optionen.filter((o) => !kritisch.includes(o.text)).every((o) => !Q1_EINGABEN_KRITISCH.includes(o.text)));
    assert.ok(kritisch.length >= 2 && kritisch.length <= 3 && d.optionen.length - kritisch.length === 2);

    const u = hol<AufgabeZ>("q1-risiko-umgang", seed);
    assert.equal(u.links.length, 4);
    for (const [l, r] of Object.entries(u.loesung)) {
      const fall = (u.links.find((k) => k.id === l)!.anzeige as { text: string }).text;
      const verhalten = (u.rechts.find((k) => k.id === r)!.anzeige as { text: string }).text;
      const eintrag = Q1_UMGANG_FAELLE.find((f) => f.links.includes(fall))!;
      assert.equal(eintrag.rechts, verhalten);
    }
    assert.equal(new Set(u.rechts.map((k) => (k.anzeige as { text: string }).text)).size, 4);

    // Bias: Anteile aus der Tabelle
    const bz = hol<AufgabeK>("q1-bias-zaehlen", seed);
    const tb = bz.reiz as Tabelle;
    const gruppen = bz.zeilen.map((z) => z[0] as string);
    const anteile: number[] = [];
    bz.zeilen.forEach((zeile, i) => {
      const meine = tb.zeilen.filter((r) => r[1] === gruppen[i]);
      const ja = meine.filter((r) => r[3] === "ja").length;
      assert.equal(zelle(zeile[1]), String(meine.length));
      assert.equal(zelle(zeile[2]), String(ja));
      assert.equal(zelle(zeile[3]), String((ja * 100) / meine.length));
      anteile.push(ja / meine.length);
    });
    assert.ok(Math.abs(anteile[0] - anteile[1]) >= 0.4, "deutlicher Unterschied");

    const be = hol<AufgabeS>("q1-bias-erkennen", seed);
    const tbe = tabelleVon(be);
    const rate = (g: string) => {
      const m = tbe.zeilen.filter((r) => r[1] === g);
      return m.filter((r) => r[3] === "ja").length / m.length;
    };
    const gs = [...new Set(tbe.zeilen.map((r) => r[1]))];
    assert.equal(gs.length, 2);
    assert.equal(richtigText(be), rate(gs[0]) > rate(gs[1]) ? gs[0] : gs[1]);
    assert.ok(be.optionen.some((o) => /ausgewogen/.test(o.text)));

    const cr = hol<AufgabeK>("q1-chancen-risiken", seed);
    let chancen = 0;
    for (const zeile of cr.zeilen) {
      const t = zeile[0] as string;
      const chance = Q1_CHANCEN.includes(t);
      assert.ok(chance || Q1_RISIKEN.includes(t), t);
      assert.equal(zelle(zeile[1]), chance ? "Chance" : "Risiko");
      if (chance) chancen++;
    }
    assert.ok(cr.zeilen.length === 5 && chancen >= 2 && chancen <= 3);
  }
});

test("Diagramm-Anzeige: Text für Screenreader nennt Art, Werte und Achsenbeginn", () => {
  const a = hol<AufgabeS>("q1-diagramm-achse", 1);
  const text = anzeigeText(reizListe(a)[0]);
  assert.match(text, /^Säulendiagramm[ .]/);
  assert.match(text, /Die Werteachse beginnt bei \d+\./);
  const kreis = anzeigeText({ art: "diagramm", typ: "kreis", daten: [{ rubrik: "Bus", wert: 40 }, { rubrik: "Rad", wert: 60 }], einheit: "%" });
  assert.equal(kreis, "Kreisdiagramm. Bus: 40 %; Rad: 60 %.");
});

// ---------------------------------------------------------------------------------------------------------------------
// Kritikrunde: Diagramm-Fragen aus dem Bild beantwortbar, eine Abstandsart, Tipps, Schreibweise

test("Diagramme tragen eine Unterschrift, und der Auftrag passt dazu", () => {
  for (const seed of SEEDS) {
    for (const id of ["q1-diagramm-ablesen", "q1-diagramm-tabelle", "q1-diagramm-linie", "q1-diagramm-aussagen", "q1-diagramm-achse", "q1-diagramm-kreis"]) {
      const a = hol<Aufgabe>(id, seed);
      const d = diagrammVon(a);
      assert.ok(d.unterschrift && d.unterschrift.length > 5, `${id} seed ${seed}: Unterschrift fehlt`);
    }
    const ab = hol<AufgabeT>("q1-diagramm-ablesen", seed);
    const u = diagrammVon(ab).unterschrift!;
    if (/Chor/.test(ab.auftrag)) assert.match(u, /Chor/);
    if (/Lesewettbewerb/.test(ab.auftrag)) assert.match(u, /Lesewettbewerb/);
    if (/Pause/.test(ab.auftrag)) assert.match(u, /Pause/);
    const au = hol<AufgabeS>("q1-diagramm-aussagen", seed);
    assert.ok(/^Das Diagramm zeigt (die|den) [^:]+\. /.test(au.auftrag), au.auftrag);
    const ac = hol<AufgabeS>("q1-diagramm-achse", seed);
    assert.ok(/^Das Diagramm zeigt (die|den) [^:]+\. /.test(ac.auftrag), ac.auftrag);
    const li = hol<AufgabeT>("q1-diagramm-linie", seed);
    assert.ok(/^Das Diagramm zeigt (die|den) /.test(li.auftrag) && !/zeigt der /.test(li.auftrag), li.auftrag);
  }
});

test("k-NN: überall dieselbe, genannte Abstandsart", () => {
  for (const seed of SEEDS) {
    for (const id of ["q1-knn-klasse", "q1-knn-abstand", "q1-knn-nachbarn"]) {
      const a = hol<Aufgabe>(id, seed);
      assert.match(a.auftrag, /Unterschied in x plus (der )?Unterschied in y/, `${id}: Abstandsart nicht genannt`);
      assert.ok(!/gerade Linie|Luftlinie|euklid/i.test([...a.tipps, a.erklaerung, ("hinweis" in a ? a.hinweis ?? "" : "")].join(" ")), `${id}: andere Abstandsart`);
    }
  }
});

test("Tipps verraten keine Schlagwörter, Hinweise zeigen den Knoten, Schreibweise stimmt", () => {
  for (const seed of SEEDS) {
    const t = hol<AufgabeS>("q1-diagramm-typ", seed);
    assert.ok(!t.tipps.some((x) => /entwickelt|Verteilt sich/.test(x)), "Tipp nennt Schlagwörter");
    assert.ok(!/nicht Teile desselben Ganzen/.test(t.optionen.map((o) => o.hinweis ?? "").join(" ")));
    const p = hol<AufgabeS>("q1-daten-problem", seed);
    assert.ok(!/Einheiten wechseln/.test(p.tipps.join(" ")) && !/ein Wert je Zelle/.test(p.auftrag));
    const baum = hol<AufgabeS>("q1-baum-ausfuehren", seed);
    const hinweise = baum.optionen.filter((o) => o.hinweis).map((o) => o.hinweis!);
    assert.ok(hinweise.every((h) => /^Bei „.+“ (lautet die Antwort heute|gilt heute)/.test(h)), hinweise.join(" | "));
    const fz = hol<AufgabeT>("q1-filter-zaehlen", seed);
    const op = /([<>≥≤]) \d+“/.exec(fz.auftrag)![1];
    assert.ok(fz.tipps[2].includes(`„${op}“`) && fz.hinweis!.includes(`„${op}“`), "Hinweis nennt das Zeichen der Bedingung");
    for (const id of ["q1-perz-rechnen", "q1-perz-lernen", "q1-perz-summe"]) {
      const a = hol<Aufgabe>(id, seed);
      assert.ok(!/(^|[\s(])-\d/.test(a.erklaerung), `${id}: ASCII-Minus in „${a.erklaerung}“`);
      assert.ok(!/\+ −\d/.test(a.erklaerung), `${id}: negativer Faktor ohne Klammer`);
    }
    for (const id of ["q1-perz-summe", "q1-knn-abstand", "q1-diagramm-tabelle", "q1-diagramm-linie"]) {
      const a = hol<Aufgabe>(id, seed);
      assert.ok(!a.erklaerung.split("\n").some((l) => /:\s.*\d.*=/.test(l)), `${id}: Rechnung nach Doppelpunkt in derselben Zeile`);
    }
    const sr = hol<AufgabeO>("q1-sort-reihenfolge", seed);
    assert.ok(!/Spalte|Einträge/.test(sr.auftrag), sr.auftrag);
    const ba = hol<AufgabeK>("q1-bias-zaehlen", seed);
    assert.ok(/Entscheidungen über/.test(ba.auftrag) && /Ja-Entscheidungen/.test(ba.auftrag), ba.auftrag);
  }
});
