// Jahrgang 9, Kapitel 1 Informatiksysteme: jede Übung erzeugbar, Lösung richtig, falsche Antwort falsch, Vielfalt
// npx tsx --test server/tests/kodier-jg9-1.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { contentKey, getBlockDef, taskFromSeed } from "../../src/content/index.ts";
import { JG9_1_EINTRAEGE } from "../../src/content/kodier/kapitel/jg9-1-informatiksysteme.ts";
import type { Aufgabe, AufgabeK, AufgabeO, AufgabeS, AufgabeZ } from "../../src/content/kodier/aufgaben.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7 + 1);
const hol = (id: string, seed: number): Aufgabe => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as Aufgabe;

test("Kapitel: je Unterkapitel fünf bis sieben Übungen, Erarbeitung zuerst, Formate gemischt", () => {
  for (const ort of ["jg9-1-1", "jg9-1-2", "jg9-1-3"]) {
    const liste = JG9_1_EINTRAEGE.filter((e) => e.ort === ort);
    assert.ok(liste.length >= 5 && liste.length <= 7, `${ort}: ${liste.length} Übungen`);
    assert.ok(liste[0].generator(1).info, `${ort}: die erste Übung ist eine Erarbeitung`);
    assert.ok(new Set(liste.map((e) => e.format)).size >= 3, `${ort}: mindestens drei Formate`);
  }
  assert.equal(new Set(JG9_1_EINTRAEGE.map((e) => e.id)).size, JG9_1_EINTRAEGE.length, "ids eindeutig");
  const formate = new Set(JG9_1_EINTRAEGE.map((e) => e.format));
  for (const f of ["S", "Z", "O", "K", "B", "T"]) assert.ok(formate.has(f as never), `Format ${f} kommt vor`);
  assert.ok(JG9_1_EINTRAEGE.some((e) => e.generator(1).format === "S" && (e.generator(1) as AufgabeS).richtigMehrere), "Mehrfachauswahl kommt vor");
});

for (const e of JG9_1_EINTRAEGE) {
  test(`${e.id} (${e.format}): erzeugbar, Lösung richtig, falsche Antwort falsch, Texte in Ordnung`, () => {
    assert.ok(getBlockDef(e.id), "im Katalog");
    for (const seed of SEEDS) {
      const a = hol(e.id, seed);
      assert.equal(a.id, e.id);
      assert.equal(a.format, e.format);
      assert.equal(a.seed, seed);
      // Lösung wird als richtig erkannt
      assert.equal(pruefeEingaben(a, richtigeAntwort(a)).richtig, true, `seed ${seed}: Lösung`);
      // eine falsche Antwort wird als falsch erkannt, mit Hinweis und benannter Fehlerart
      for (const v of [0, 1, 2]) {
        const p = pruefeEingaben(a, falscheAntwort(a, v));
        assert.equal(p.richtig, false, `seed ${seed}: falsche Antwort ${v}`);
        assert.ok(p.hinweis && !/—| – |Falsch/.test(p.hinweis), `${e.id}: ${p.hinweis}`);
        const art = fehlerArt(a, p);
        assert.ok(art, `${e.id}: Fehlerart`);
        assert.ok(art.tag !== "Antwort falsch", `${e.id}: Fehlercode „${p.fehlercode}“ fehlt in TAGS`);
      }
      // Texte
      assert.ok(a.auftrag.length <= 160, `${e.id}: Auftrag zu lang (${a.auftrag.length}): ${a.auftrag}`);
      const texte = [a.titel, a.auftrag, a.erklaerung, ...a.tipps, a.info?.titel ?? "", ...(a.info?.absaetze ?? [])];
      for (const t of texte) {
        assert.ok(!/—| – /.test(t), `${e.id}: Gedankenstrich in „${t}“`);
        assert.ok(!/undefined|NaN|\[object/.test(t), `${e.id}: ${t}`);
      }
      assert.equal(new Set(a.tipps).size, 3, `${e.id}: drei verschiedene Tipps`);
      assert.ok(a.tipps.every((t) => t.length > 10), `${e.id}: Tipps nicht leer`);
      assert.ok(a.erklaerung.length > 20);
    }
  });

  test(`${e.id}: Vielfalt (mindestens 40 von 60 Seeds verschieden)`, () => {
    const def = getBlockDef(e.id)!;
    const keys = new Set(SEEDS.map((s) => contentKey(taskFromSeed(def, 1, s), def)));
    assert.ok(keys.size >= 40, `${e.id}: nur ${keys.size} verschiedene Aufgaben in ${SEEDS.length} Seeds`);
  });
}

test("Format S: genau eine richtige Option oder die ids der Mehrfachauswahl, Optionen verschieden, Hinweis je falscher Option", () => {
  for (const e of JG9_1_EINTRAEGE.filter((x) => x.format === "S")) {
    for (const seed of SEEDS) {
      const a = hol(e.id, seed) as AufgabeS;
      assert.equal(new Set(a.optionen.map((o) => o.text)).size, a.optionen.length, `${e.id}: Optionen verschieden`);
      const soll = a.richtigMehrere ?? [a.richtig];
      assert.ok(soll.every((id) => a.optionen.some((o) => o.id === id)));
      if (a.richtigMehrere) {
        assert.ok(a.richtigMehrere.length >= 2 && a.richtigMehrere.length <= 3);
        assert.equal(a.optionen.length, 5);
      }
      for (const o of a.optionen.filter((x) => !soll.includes(x.id))) assert.ok(o.hinweis && o.fehlercode, `${e.id}: Hinweis und Fehlercode je falscher Option`);
    }
  }
});

test("Format Z: jede linke Karte genau eine rechte, keine Doppelung", () => {
  for (const e of JG9_1_EINTRAEGE.filter((x) => x.format === "Z")) {
    for (const seed of SEEDS) {
      const a = hol(e.id, seed) as AufgabeZ;
      assert.equal(Object.keys(a.loesung).length, a.links.length);
      assert.equal(new Set(Object.values(a.loesung)).size, a.rechts.length, `${e.id}: jede rechte Karte einmal`);
      const rechtsTexte = a.rechts.map((r) => JSON.stringify(r.anzeige));
      assert.equal(new Set(rechtsTexte).size, rechtsTexte.length, `${e.id}: rechte Karten verschieden`);
    }
  }
});

test("Format O: jede Karte einmal, Anfang nie schon gelöst, Karten verschieden", () => {
  for (const e of JG9_1_EINTRAEGE.filter((x) => x.format === "O")) {
    for (const seed of SEEDS) {
      const a = hol(e.id, seed) as AufgabeO;
      assert.equal(new Set(a.loesung).size, a.karten.length);
      assert.ok(a.karten.length >= 4 && a.karten.length <= 5);
      assert.notDeepEqual(a.karten.map((k) => k.id), a.loesung, `${e.id}: Anfang schon gelöst`);
      assert.equal(new Set(a.karten.map((k) => JSON.stringify(k.anzeige))).size, a.karten.length);
    }
  }
});

test("Format K: Eingabezellen mit erlaubten Antworten, falsche Zelle wird benannt", () => {
  for (const e of JG9_1_EINTRAEGE.filter((x) => x.format === "K")) {
    for (const seed of SEEDS) {
      const a = hol(e.id, seed) as AufgabeK;
      assert.ok(a.zeilen.length >= 4);
      const eingaben = a.zeilen.flat().filter((z) => typeof z !== "string");
      assert.equal(eingaben.length, a.zeilen.length, `${e.id}: eine Eingabezelle je Zeile`);
      const p = pruefeEingaben(a, falscheAntwort(a, 1));
      assert.equal(p.fehlercode, "zelle-falsch");
    }
  }
});

test("Fachliche Stichproben: Bauteile, EVA-Zuordnung, Dateiendung", () => {
  // Erarbeitung Bauteil: die richtige Option nennt das beschriebene Bauteil
  for (const seed of SEEDS) {
    const a = hol("jg9-hw-bauteil-aufgabe", seed) as AufgabeS;
    const richtig = a.optionen.find((o) => o.id === a.richtig)!.text;
    const teile: Record<string, RegExp> = {
      "Prozessor (CPU)": /Befehle|rechnet|Programm/,
      "Arbeitsspeicher (RAM)": /laufen|kurz|Zwischenspeicher/,
      "Festplatte oder SSD": /dauerhaft|ohne Strom|Fotos/,
      Mainboard: /verbindet|Platine|weiter/,
      Grafikkarte: /Bild/,
      Netzteil: /Strom|Spannung/,
      "Lüfter (Kühler)": /kühlt|Luft|überhitzt/,
      "Netzwerkkarte (WLAN)": /Netz|Daten im Netzwerk|Internet/,
    };
    assert.match(a.auftrag, teile[richtig], `${a.auftrag} -> ${richtig}`);
  }
  // Dateiendung: die richtige Antwort steht im gezeigten Dateinamen
  for (const seed of SEEDS) {
    const a = hol("jg9-eva-dateiname", seed);
    assert.equal(a.format, "T");
    if (a.format !== "T") continue;
    const datei = a.reiz[0].art === "text" ? a.reiz[0].text : "";
    assert.ok(datei.includes(".") && datei.toLowerCase().endsWith(a.auftrag.includes("Endung") && !a.auftrag.includes("ohne") ? a.erwartet[0] : datei.toLowerCase()), datei);
  }
  // Eingabegeräte im Alltag: Eingabe und Ausgabe sind je Kontext getrennt
  for (const seed of SEEDS) {
    const a = hol("jg9-ea-kontext-geraete", seed) as AufgabeS;
    assert.equal(a.richtigMehrere!.length + a.optionen.filter((o) => o.hinweis).length, 5);
  }
});
