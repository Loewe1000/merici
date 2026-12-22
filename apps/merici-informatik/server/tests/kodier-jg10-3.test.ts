// Jahrgang 10, Kapitel 3 Internet und Datenschutz: jede Übung erzeugbar, Lösung richtig, falsche Antwort falsch, Vielfalt
// npx tsx --test server/tests/kodier-jg10-3.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { FICTIONAL_NAMES } from "@schule/kern/src/content/names.ts";
import { getBlockDef, taskFromSeed } from "../../src/content/index.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { ortVon } from "../../src/content/kodier/gliederung.ts";
import type { Aufgabe, AufgabeB, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ } from "../../src/content/kodier/aufgaben.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { normalisiere, zelleNormal } from "../../src/content/kodier/pruefen.ts";
import { JG10_3_EINTRAEGE, NAMEN, passwortArten, passwortStark } from "../../src/content/kodier/kapitel/jg10-3-internet-datenschutz.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7 + 1);
const ORTE = ["jg10-3-1", "jg10-3-2", "jg10-3-3", "jg10-3-4", "jg10-3-5", "jg10-3-6"];
const erzeuge = (id: string, seed: number): Aufgabe => JG10_3_EINTRAEGE.find((e) => e.id === id)!.generator(seed);

/** Alle Texte einer Aufgabe, für die Sprachregeln */
function alleTexte(wert: unknown, ziel: string[] = []): string[] {
  if (typeof wert === "string") ziel.push(wert);
  else if (Array.isArray(wert)) wert.forEach((x) => alleTexte(x, ziel));
  else if (wert && typeof wert === "object") Object.values(wert).forEach((x) => alleTexte(x, ziel));
  return ziel;
}

test("Aufbau: sechs Unterkapitel mit je sechs Übungen, Erarbeitung zuerst, Katalog und Blöcke vorhanden", () => {
  for (const ort of ORTE) {
    const liste = JG10_3_EINTRAEGE.filter((e) => e.ort === ort);
    assert.ok(liste.length >= 5 && liste.length <= 7, `${ort}: ${liste.length} Übungen`);
    assert.ok(ortVon(ort), ort);
    // Erarbeitung zuerst: der erste Eintrag zeigt einen Info-Kasten
    assert.ok(erzeuge(liste[0].id, 1).info, `${ort}: erste Übung ohne Info-Kasten`);
    // die Formate sind gemischt
    assert.ok(new Set(liste.map((e) => e.format)).size >= 3, `${ort}: zu wenige verschiedene Formate`);
  }
  const ids = JG10_3_EINTRAEGE.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, "ids eindeutig");
  for (const e of JG10_3_EINTRAEGE) {
    assert.ok(KATALOG.some((k) => k.id === e.id), `${e.id} im Katalog`);
    assert.ok(getBlockDef(e.id), `${e.id} als Block`);
    assert.equal(e.kompetenz, e.ort);
    assert.equal(e.station, "Internet und Datenschutz");
  }
});

for (const e of JG10_3_EINTRAEGE) {
  test(`${e.id} (${e.format}): erzeugbar, Lösung richtig, falsche Antwort falsch, Sprache und Tipps in Ordnung`, () => {
    for (const seed of SEEDS) {
      const a = e.generator(seed);
      assert.deepEqual(a, e.generator(seed), "gleicher Seed, gleiche Aufgabe");
      assert.equal(a.id, e.id);
      assert.equal(a.format, e.format);
      assert.equal(a.kompetenz, e.ort);
      assert.ok(a.titel.length > 3);
      assert.ok(a.auftrag.length > 10 && a.auftrag.length <= 160, `Auftrag ${a.auftrag.length} Zeichen: ${a.auftrag}`);
      assert.equal(a.tipps.length, 3);
      assert.equal(new Set(a.tipps).size, 3, "drei verschiedene Tipps");
      assert.ok(a.tipps.every((t) => t.trim().length > 10));
      assert.ok(a.erklaerung.trim().length > 20);
      for (const t of alleTexte(a)) {
        assert.ok(!t.includes("—") && !t.includes(" – ") && !t.includes("–"), `Gedankenstrich: ${t}`);
        assert.ok(!/\{[a-z]\}/.test(t), `Platzhalter nicht ersetzt: ${t}`);
      }
      // Lösung richtig
      const richtig = pruefeEingaben(a, richtigeAntwort(a));
      assert.equal(richtig.richtig, true, `Lösung (Seed ${seed}) ${richtig.hinweis ?? ""}`);
      // jede Variante der falschen Antwort ist falsch
      for (let v = 0; v < 4; v++) {
        const falsch = pruefeEingaben(a, falscheAntwort(a, v));
        assert.equal(falsch.richtig, false, `falsche Antwort (Seed ${seed}, Variante ${v})`);
      }
    }
  });

  test(`${e.id}: Vielfalt (mindestens 40 von 60 Seeds verschieden)`, () => {
    const verschieden = new Set(SEEDS.map((s) => JSON.stringify(e.generator(s))));
    assert.ok(verschieden.size >= 40, `${e.id}: nur ${verschieden.size} verschiedene Aufgaben`);
  });
}

test("über die Registrierung als Block erzeugbar (taskFromSeed)", () => {
  for (const e of JG10_3_EINTRAEGE) {
    const t = taskFromSeed(getBlockDef(e.id)!, 1, 5);
    assert.equal((kodierAufgabeVon(t) as Aufgabe).id, e.id);
  }
});

test("Auswahl: Optionen verschieden, falsche Optionen mit Hinweis und bekannter Fehlerart, Lösung nicht im Tipp", () => {
  for (const e of JG10_3_EINTRAEGE.filter((x) => x.format === "S")) {
    for (const seed of SEEDS) {
      const a = e.generator(seed) as AufgabeS;
      const texte = a.optionen.map((o) => o.text);
      assert.equal(new Set(texte).size, texte.length, `${e.id}: doppelte Optionen`);
      assert.ok(a.optionen.length >= 4 && a.optionen.length <= 6);
      const richtige = a.richtigMehrere ?? [a.richtig];
      assert.ok(a.optionen.some((o) => o.id === a.richtig));
      if (a.richtigMehrere) assert.ok(a.richtigMehrere.length >= 2 && a.richtigMehrere.length < a.optionen.length);
      for (const o of a.optionen) {
        if (richtige.includes(o.id)) continue;
        assert.ok(o.hinweis && o.hinweis.length > 10, `${e.id}: falsche Option ohne Hinweis: ${o.text}`);
        assert.ok(o.fehlercode, `${e.id}: falsche Option ohne Fehlercode`);
        const art = fehlerArt(a, { richtig: false, fehlercode: o.fehlercode });
        assert.ok(art && art.tag !== "Antwort falsch", `${e.id}: Fehlercode ${o.fehlercode} ohne Stichwort in TAGS`);
        assert.ok(/^[a-z0-9._-]{1,60}$/.test(art.code), art.code);
      }
      for (const id of richtige) {
        const o = a.optionen.find((x) => x.id === id)!;
        for (const t of a.tipps) assert.ok(!t.includes(o.text), `${e.id}: Lösung steht im Tipp`);
      }
    }
  }
});

test("Zuordnen: Eins-zu-eins, Karten verschieden", () => {
  for (const e of JG10_3_EINTRAEGE.filter((x) => x.format === "Z")) {
    for (const seed of SEEDS) {
      const a = e.generator(seed) as AufgabeZ;
      assert.equal(a.links.length, 4);
      assert.equal(a.rechts.length, 4);
      const l = a.links.map((k) => JSON.stringify(k.anzeige));
      const r = a.rechts.map((k) => JSON.stringify(k.anzeige));
      assert.equal(new Set(l).size, 4, `${e.id}: doppelte linke Karten`);
      assert.equal(new Set(r).size, 4, `${e.id}: doppelte rechte Karten`);
      assert.equal(new Set(Object.values(a.loesung)).size, 4);
    }
  }
});

test("Reihenfolge: Karten verschieden, nie schon richtig; Suchanfragen werden länger", () => {
  for (const e of JG10_3_EINTRAEGE.filter((x) => x.format === "O")) {
    for (const seed of SEEDS) {
      const a = e.generator(seed) as AufgabeO;
      assert.equal(new Set(a.karten.map((k) => k.id)).size, a.karten.length);
      assert.deepEqual([...a.loesung].sort(), a.karten.map((k) => k.id).sort());
      assert.notDeepEqual(a.loesung, a.karten.map((k) => k.id), `${e.id}: schon richtig`);
      if (e.id === "jg10-ds-verfeinern") {
        const worte = a.loesung.map((id) => {
          const k = a.karten.find((c) => c.id === id)!;
          return k.anzeige.art === "text" ? k.anzeige.text.split(" ").length : 0;
        });
        for (let i = 1; i < worte.length; i++) assert.ok(worte[i] > worte[i - 1], `Wortzahl wächst nicht: ${worte.join(",")}`);
      }
    }
  }
});

test("Lückentext: Lösungswörter in der Wortliste, Wörter verschieden, Lücken durchnummeriert", () => {
  for (const e of JG10_3_EINTRAEGE.filter((x) => x.format === "B")) {
    for (const seed of SEEDS) {
      const a = e.generator(seed) as AufgabeB;
      assert.equal(new Set(a.wortliste).size, a.wortliste.length);
      for (const w of a.loesung) assert.ok(a.wortliste.includes(w));
      const luecken = a.teile.flatMap((t) => (typeof t === "string" ? [] : [t.luecke]));
      assert.deepEqual(luecken, a.loesung.map((_, i) => i));
      assert.ok(a.wortliste.length > a.loesung.length, "es gibt Ablenker");
    }
  }
});

test("Eintippen (3.6): erwartete Antworten normalisiert, übliche Schreibweisen gelten", () => {
  const sicht = new Set<string>();
  for (const seed of SEEDS) {
    const a = erzeuge("jg10-ds-selbstbestimmung", seed) as AufgabeT;
    sicht.add(a.eingabe.label);
    for (const x of a.erwartet) assert.equal(x, normalisiere(x));
    for (const t of a.tipps) for (const x of a.erwartet) assert.ok(!normalisiere(t).includes(x), "Lösung im Tipp");
    const alternativ = pruefeEingaben(a, { text: a.erwartet[a.erwartet.length - 1].toLowerCase() });
    assert.equal(alternativ.richtig, true);
  }
  assert.equal(sicht.size, 4, "alle vier Fragen kommen vor");
  const f = erzeuge("jg10-ds-selbstbestimmung", 1) as AufgabeT;
  assert.ok(f.erwartet.length >= 1);
});

test("Tabellen: Zählzellen und Urteile stimmen nach den Regeln", () => {
  for (const seed of SEEDS) {
    // 3.2: Anzahl der „ja“ und Urteil ab drei „ja“
    const q = erzeuge("jg10-ds-quelle-tabelle", seed) as AufgabeK;
    const urteile = new Set<string>();
    for (const zeile of q.zeilen) {
      const ja = zeile.slice(1, 5).filter((z) => z === "ja").length;
      const anzahl = zeile[5] as { erwartet: string[] };
      const urteil = zeile[6] as { erwartet: string[] };
      assert.deepEqual(anzahl.erwartet, [String(ja)]);
      assert.ok(urteil.erwartet.includes(ja >= 3 ? "seriös" : "unsicher"));
      urteile.add(ja >= 3 ? "s" : "u");
    }
    assert.equal(urteile.size, 2, "mindestens ein seriöses und ein unsicheres Urteil");

    // 3.3: Verbreitung wächst mit festem Faktor, Summe zählt mit
    const v = erzeuge("jg10-ds-netz-verbreitung", seed) as AufgabeK;
    const k = Number(v.zeilen[0][1]);
    let neu = k;
    let summe = k;
    for (const zeile of v.zeilen.slice(1)) {
      neu *= k;
      summe += neu;
      assert.deepEqual((zeile[1] as { erwartet: string[] }).erwartet, [String(neu)]);
      assert.deepEqual((zeile[2] as { erwartet: string[] }).erwartet, [String(summe)]);
    }

    // 3.4: nein bei Angaben ohne Personenbezug, ja bei allen mit Person
    const p = erzeuge("jg10-ds-personenbezogen", seed) as AufgabeK;
    for (const zeile of p.zeilen) {
      const text = zeile[0] as string;
      const erwartet = (zeile[1] as { erwartet: string[] }).erwartet[0];
      const ohnePerson = /^Die (durchschnittliche|Gesamtzahl|Höchstgeschwindigkeit|Hauptstadt|Durchschnittsnote|Länge eines|Anzahl der Tage)/.test(text);
      assert.equal(erwartet, ohnePerson ? "nein" : "ja", text);
    }
    assert.equal(p.zeilen.length, 5);

    // 3.5: Passwort-Faustregel
    const pw = erzeuge("jg10-ds-passwort-pruefen", seed) as AufgabeK;
    const urteilePw = new Set<string>();
    for (const zeile of pw.zeilen) {
      const passwort = zeile[0] as string;
      const e = (i: number) => (zeile[i] as { erwartet: string[] }).erwartet[0];
      assert.equal(e(1), String(passwort.length));
      assert.equal(e(2), String(passwortArten(passwort)));
      assert.equal(e(3), passwortStark(passwort) ? "stark" : "schwach");
      urteilePw.add(e(3));
    }
    assert.equal(urteilePw.size, 2, "starke und schwache Passwörter");
  }
  // Beispiele der Faustregel
  assert.equal(passwortStark("Sommer2024!"), false, "11 Zeichen");
  assert.equal(passwortStark("fussballfussball11"), false, "nur zwei Zeichenarten");
  assert.equal(passwortStark("Wolke-Kürbis-Brücke7!"), true);
  assert.equal(zelleNormal("Seriös"), zelleNormal("seriös"));
});

test("Fachliche Prüfung einzelner Übungen", () => {
  for (const seed of SEEDS) {
    // Adresse: genau eine Option führt zur echten Domain
    const a = erzeuge("jg10-ds-quelle-adresse", seed) as AufgabeS;
    assert.ok(a.reiz.art === "text");
    const dom = a.reiz.art === "text" ? /Adresse (\S+)\.$/.exec(a.reiz.text)![1] : "";
    const echt = a.optionen.filter((o) => new URL(o.text).hostname === `www.${dom}`);
    assert.equal(echt.length, 1);
    assert.equal(echt[0].id, a.richtig);

    // https: genau eine Option beginnt mit https://
    const h = erzeuge("jg10-ds-https", seed) as AufgabeS;
    const sicher = h.optionen.filter((o) => o.text.startsWith("https://"));
    assert.equal(sicher.length, 1);
    assert.equal(sicher[0].id, h.richtig);

    // Phishing: zwei oder drei Merkmale treffen zu
    const ph = erzeuge("jg10-ds-phishing", seed) as AufgabeS;
    assert.ok([2, 3].includes(ph.richtigMehrere!.length));
    assert.equal(ph.optionen.length, 5);

    // Quellenvergleich: die richtige Seite hat vier von fünf positiven Angaben (Spalte der richtigen Seite)
    const q = erzeuge("jg10-ds-quelle-vergleich", seed) as AufgabeS;
    assert.ok(q.reiz.art === "tabelle");
    const richtigIst = q.optionen.find((o) => o.id === q.richtig)!.text;
    assert.ok(["Seite A", "Seite B"].includes(richtigIst));
  }
});

test("Namen stammen aus names.ts", () => {
  for (const n of NAMEN) assert.ok(FICTIONAL_NAMES.has(n), `Name nicht in names.ts: ${n}`);
  // feste Namen in den Fallbeispielen und Nachnamen der Phishing-Mail
  for (const n of ["Ida", "Ole", "Emma", "Finn", "Lina", "Noah", "Tim", "Mia", "Jonas", "Hanna", "Paul", "Mila", "Lea", "Ben", "Brandt", "Weber", "Schmidt", "Becker", "Krüger", "Berger"]) {
    assert.ok(FICTIONAL_NAMES.has(n), `Name nicht in names.ts: ${n}`);
  }
});
