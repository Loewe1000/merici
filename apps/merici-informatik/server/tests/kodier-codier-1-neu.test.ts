// Einführungsphase, Kapitel 1 Kodierungen, neue Unterkapitel 1.11 bis 1.15: jede Übung erzeugbar, Lösung richtig,
// falsche Antwort falsch, Vielfalt, Nachrechnen
// npx tsx --test server/tests/kodier-codier-1-neu.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { contentKey, getBlockDef, taskFromSeed } from "../../src/content/index.ts";
import {
  CODIER_1_NEU_EINTRAEGE,
  HAM_FEHLERSTELLE_ID,
  HAM_KORRIGIEREN_ID,
  HUFF_BAUM_BAUEN_ID,
  HUFF_CODES_ABLESEN_ID,
  HUFF_ERSPARNIS_ID,
  HUFF_HAEUFIGKEIT_ID,
  HUFF_PRAEFIX_ID,
  HUFF_TABELLE_NUTZEN_ID,
  EAN_BERECHNEN_ID,
  EAN_KENNNUMMER_ID,
  EAN_LESEFEHLER_ID,
  EAN_MUSTER_ID,
  EAN_TABELLE_ID,
  LAUF_DEKODIEREN_ID,
  LAUF_ERSPARNIS_ID,
  LAUF_KODIEREN_ID,
  LAUF_LOHNT_ID,
  LAUF_PIXELZEILEN_ID,
  HAM_BYTE_ID,
  HAM_TABELLE_ID,
  VN_BUS_ID,
  VN_SPEICHERZUGRIFFE_ID,
} from "../../src/content/kodier/kapitel/codier-1-kodierungen-neu.ts";
import type { Aufgabe, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ } from "../../src/content/kodier/aufgaben.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7 + 1);
const hol = (id: string, seed: number): Aufgabe => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as Aufgabe;
const E = CODIER_1_NEU_EINTRAEGE;
const ORTE = ["codier-1-11", "codier-1-12", "codier-1-13", "codier-1-14", "codier-1-15"];

test("Kapitel: je Unterkapitel fünf bis sieben Übungen, Erarbeitung zuerst, Formate gemischt", () => {
  for (const ort of ORTE) {
    const liste = E.filter((e) => e.ort === ort);
    // 1.13 trägt zusätzlich die drei Strichcode-Übungen für den Kurs EP-if3 (codier-1-ean8.ts, Wunsch Lehrkraft 22.11.2026)
    const hoechstens = ort === "codier-1-13" ? 10 : 7;
    assert.ok(liste.length >= 5 && liste.length <= hoechstens, `${ort}: ${liste.length} Übungen`);
    assert.ok(liste[0].generator(1).info, `${ort}: die erste Übung ist eine Erarbeitung`);
    assert.ok(new Set(liste.map((e) => e.format)).size >= 3, `${ort}: mindestens drei Formate`);
  }
  assert.equal(new Set(E.map((e) => e.id)).size, E.length, "ids eindeutig");
  const formate = new Set(E.map((e) => e.format));
  for (const f of ["S", "Z", "O", "K", "T"]) assert.ok(formate.has(f as never), `Format ${f} kommt vor`);
  assert.ok(E.some((e) => e.format === "S" && (e.generator(1) as AufgabeS).richtigMehrere), "Mehrfachauswahl kommt vor");
});

for (const e of E) {
  test(`${e.id} (${e.format}): erzeugbar, Lösung richtig, falsche Antwort falsch, Texte in Ordnung`, () => {
    assert.ok(getBlockDef(e.id), "im Katalog");
    for (const seed of SEEDS) {
      const a = hol(e.id, seed);
      assert.equal(a.id, e.id);
      assert.equal(a.format, e.format);
      assert.equal(a.seed, seed);
      assert.equal(pruefeEingaben(a, richtigeAntwort(a)).richtig, true, `seed ${seed}: Lösung`);
      for (const v of [0, 1, 2]) {
        const p = pruefeEingaben(a, falscheAntwort(a, v));
        assert.equal(p.richtig, false, `seed ${seed}: falsche Antwort ${v}`);
        assert.ok(p.hinweis && !/—| – |Falsch/.test(p.hinweis), `${e.id}: ${p.hinweis}`);
        const art = fehlerArt(a, p);
        assert.ok(art, `${e.id}: Fehlerart`);
        assert.ok(art.tag !== "Antwort falsch", `${e.id}: Fehlercode „${p.fehlercode}“ fehlt in TAGS`);
        assert.ok(art.tag.length <= 40, `${e.id}: Stichwort zu lang`);
      }
      assert.ok(a.auftrag.length <= 160, `${e.id}: Auftrag zu lang (${a.auftrag.length}): ${a.auftrag}`);
      const texte = [a.titel, a.auftrag, a.erklaerung, ...a.tipps, a.info?.titel ?? "", ...(a.info?.absaetze ?? []), ...(a.regel?.schritte ?? [])];
      for (const t of texte) {
        assert.ok(!/—| – /.test(t), `${e.id}: Gedankenstrich in „${t}“`);
        assert.ok(!/undefined|NaN|\[object/.test(t), `${e.id}: ${t}`);
        assert.ok(!/geheim|verschlüssel|Chiffre/i.test(t), `${e.id}: Verschlüsselung in „${t}“`);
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

test("Format S: Optionen verschieden, Hinweis je falscher Option, Mehrfachauswahl mit fünf Optionen", () => {
  for (const e of E.filter((x) => x.format === "S")) {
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

test("Format Z und O: Zuordnung ohne Doppelung, Reihenfolge nie schon gelöst", () => {
  for (const e of E.filter((x) => x.format === "Z")) {
    for (const seed of SEEDS) {
      const a = hol(e.id, seed) as AufgabeZ;
      assert.equal(Object.keys(a.loesung).length, a.links.length);
      assert.equal(new Set(Object.values(a.loesung)).size, a.rechts.length);
      const r = a.rechts.map((x) => JSON.stringify(x.anzeige));
      assert.equal(new Set(r).size, r.length, `${e.id}: rechte Karten verschieden`);
    }
  }
  for (const e of E.filter((x) => x.format === "O")) {
    for (const seed of SEEDS) {
      const a = hol(e.id, seed) as AufgabeO;
      assert.equal(new Set(a.loesung).size, a.karten.length);
      assert.ok(a.karten.length >= 3 && a.karten.length <= 5);
      assert.notDeepEqual(a.karten.map((k) => k.id), a.loesung, `${e.id}: Anfang schon gelöst`);
      assert.equal(new Set(a.karten.map((k) => JSON.stringify(k.anzeige))).size, a.karten.length, `${e.id}: Karten verschieden`);
    }
  }
});

test("Format K: Eingabezellen mit erlaubten Antworten, falsche Zelle wird benannt", () => {
  for (const e of E.filter((x) => x.format === "K")) {
    for (const seed of SEEDS) {
      const a = hol(e.id, seed) as AufgabeK;
      assert.ok(a.zeilen.length >= 4);
      const eingaben = a.zeilen.flat().filter((z) => typeof z !== "string");
      assert.ok(eingaben.length >= 4, `${e.id}: mindestens vier Eingabezellen`);
      assert.equal(pruefeEingaben(a, falscheAntwort(a, 1)).fehlercode, "zelle-falsch");
    }
  }
});

// --- Nachrechnen mit einer zweiten, unabhängigen Rechnung

const ziff = (s: string): number[] => [...s].filter((c) => /\d/.test(c)).map(Number);
const quer = (d: number[], w: number[]): number => d.reduce((s, x, i) => s + x * w[i % w.length], 0);

test("Lauflänge: Kodierung und Dekodierung gegen eine eigene Rechnung", () => {
  const kodiere = (t: string) => t.replace(/(.)\1*/g, (m, c) => `${m.length}${c}`);
  for (const seed of SEEDS) {
    const k = hol(LAUF_KODIEREN_ID, seed) as AufgabeT;
    const klar = (k.reiz[0] as { text: string }).text;
    assert.equal(k.erwartet[0], kodiere(klar));
    const d = hol(LAUF_DEKODIEREN_ID, seed) as AufgabeT;
    const code = (d.reiz[0] as { text: string }).text;
    assert.equal(kodiere(d.erwartet[0]), code);
    const e = hol(LAUF_ERSPARNIS_ID, seed) as AufgabeT;
    const c2 = (e.reiz[0] as { text: string }).text;
    const original = [...c2.matchAll(/(\d+)([A-Z])/g)].reduce((s, m) => s + Number(m[1]), 0);
    assert.equal(Number(e.erwartet[0]), original - c2.length);
    const p = hol(LAUF_PIXELZEILEN_ID, seed) as AufgabeK;
    for (const zeile of p.zeilen) {
      const pixel = (zeile[1] as string).replace(/ /g, "");
      const soll = pixel.replace(/(.)\1*/g, (m, c) => `${m.length}${c === "□" ? "W" : "S"}`);
      assert.deepEqual((zeile[2] as { erwartet: string[] }).erwartet, [soll]);
    }
    const l = hol(LAUF_LOHNT_ID, seed) as AufgabeS;
    const text = l.optionen.find((o) => o.id === l.richtig)!.text;
    assert.ok(kodiere(text).length > text.length);
    for (const o of l.optionen.filter((x) => x.id !== l.richtig)) assert.ok(kodiere(o.text).length < o.text.length);
  }
});

test("Huffman: Codes präfixfrei, Baum stimmt mit der Tabelle, Bitzahl und Dekodieren nachgerechnet", () => {
  const praefixfrei = (codes: string[]) => codes.every((a, i) => codes.every((b, j) => i === j || !b.startsWith(a)));
  for (const seed of SEEDS) {
    const k = hol(HUFF_CODES_ABLESEN_ID, seed) as AufgabeK;
    const codes = k.zeilen.map((z) => (z[1] as { erwartet: string[] }).erwartet[0]);
    assert.ok(praefixfrei(codes), `seed ${seed}: ${codes}`);
    // Kraft-Ungleichung mit Gleichheit: ein vollständiger Baum
    assert.equal(codes.reduce((s, c) => s + 2 ** -c.length, 0), 1);
    const graph = k.reiz as unknown as { art: "graph"; knoten: { id: string; text: string }[]; kanten: { von: string; nach: string; text: string }[] };
    // Der Weg von der Wurzel zu jedem Blatt ergibt den Code
    const kinder = new Map<string, { nach: string; text: string }[]>();
    graph.kanten.forEach((x) => kinder.set(x.von, [...(kinder.get(x.von) ?? []), { nach: x.nach, text: x.text }]));
    const wurzel = graph.knoten.find((n) => !graph.kanten.some((x) => x.nach === n.id))!;
    const gelesen: Record<string, string> = {};
    const geh = (id: string, weg: string) => {
      const kk = kinder.get(id);
      if (!kk) gelesen[graph.knoten.find((n) => n.id === id)!.text[0]] = weg;
      else kk.forEach((x) => geh(x.nach, weg + x.text));
    };
    geh(wurzel.id, "");
    k.zeilen.forEach((z) => assert.equal(gelesen[z[0] as string], (z[1] as { erwartet: string[] }).erwartet[0]));

    const t = hol(HUFF_TABELLE_NUTZEN_ID, seed) as AufgabeT;
    const tafel = t.reiz[0] as { art: "tabelle"; zeilen: string[][] };
    const tab = Object.fromEntries(tafel.zeilen.map((z) => [z[0], z[1]]));
    if (t.eingabe.art === "bits") assert.equal(t.erwartet[0], [...(t.reiz[1] as { text: string }).text].map((c) => tab[c]).join(""));
    else {
      const bits = (t.reiz[1] as { bits: string }).bits;
      assert.equal([...t.erwartet[0]].map((c) => tab[c]).join(""), bits);
    }

    const s = hol(HUFF_ERSPARNIS_ID, seed) as AufgabeT;
    const z = (s.reiz[0] as unknown as { zeilen: string[][] }).zeilen;
    const fest = z.length === 4 ? 2 : 3;
    const gesamt = z.reduce((x, r) => x + Number(r[1]), 0);
    assert.equal(Number(s.erwartet[0]), fest * gesamt - z.reduce((x, r) => x + Number(r[1]) * r[2].length, 0));
    assert.ok(Number(s.erwartet[0]) > 0);

    const h = hol(HUFF_HAEUFIGKEIT_ID, seed) as AufgabeK;
    const folge = (h.reiz as { text: string }).text.split(" ");
    for (const zeile of h.zeilen) assert.deepEqual((zeile[1] as { erwartet: string[] }).erwartet, [String(folge.filter((c) => c === zeile[0]).length)]);

    const b = hol(HUFF_BAUM_BAUEN_ID, seed) as AufgabeO;
    const gewichte = [...b.karten.map((x) => (x.anzeige as { text: string }).text)].flatMap((x) => [...x.matchAll(/(\d+)\)?/g)].length);
    assert.ok(gewichte.length > 0);

    const px = hol(HUFF_PRAEFIX_ID, seed) as AufgabeS;
    const tabellen = px.optionen.map((o) => ({ id: o.id, codes: o.text.split(", ").map((x) => x.split(" = ")[1]) }));
    for (const o of tabellen) assert.equal(praefixfrei(o.codes), o.id === px.richtig, `seed ${seed}: ${o.codes}`);
  }
});

test("Prüfziffern: EAN-8, EAN-13, ISBN-13, Ausweisnummer und Lesefehler unabhängig nachgerechnet", () => {
  const ergaenze = (s: number) => (10 - (s % 10)) % 10;
  for (const seed of SEEDS) {
    const t = hol(EAN_TABELLE_ID, seed) as AufgabeK;
    const d = t.zeilen.slice(0, 7).map((z) => Number(z[1]));
    const pz = ergaenze(quer(d, [3, 1]));
    assert.deepEqual((t.zeilen[8][3] as { erwartet: string[] }).erwartet, [String(pz)]);
    const b = hol(EAN_BERECHNEN_ID, seed) as AufgabeT;
    assert.equal(b.erwartet[0], String(ergaenze(quer(ziff((b.reiz[0] as { text: string }).text), [3, 1]))));
    const k = hol(EAN_KENNNUMMER_ID, seed) as AufgabeT;
    const ziffern = ziff((k.reiz[0] as { text: string }).text);
    if (ziffern.length === 12) assert.equal(k.erwartet[0], String(ergaenze(quer(ziffern, [1, 3]))));
    else {
      assert.equal(ziffern.length, 9);
      assert.equal(k.erwartet[0], String(quer(ziffern, [7, 3, 1]) % 10));
    }
    const l = hol(EAN_LESEFEHLER_ID, seed) as AufgabeS;
    for (const o of l.optionen) {
      const n = ziff(o.text);
      assert.equal(n.length, 8);
      const stimmt = ergaenze(quer(n.slice(0, 7), [3, 1])) === n[7];
      assert.equal(stimmt, !(l.richtigMehrere ?? []).includes(o.id), `seed ${seed}: ${o.text}`);
    }
    const m = hol(EAN_MUSTER_ID, seed) as AufgabeT;
    const tafel = (m.reiz[0] as unknown as { zeilen: string[][] }).zeilen;
    const gruppen = (m.reiz[1] as { bits: string }).bits.split(" ");
    assert.equal(gruppen.length, 4);
    const spalte = m.auftrag.includes("linke") ? 1 : 2;
    assert.equal(gruppen.map((g) => tafel.find((z) => z[spalte] === g)![0]).join(""), m.erwartet[0]);
  }
});

test("Hamming: Kodieren, Fehlerstelle und Korrigieren unabhängig nachgerechnet", () => {
  const xor = (w: number[], pos: number[]) => pos.reduce((s, p) => s ^ w[p - 1], 0);
  const kodiere = (d: number[]) => {
    const w = [0, 0, d[0], 0, d[1], d[2], d[3]];
    w[0] = xor(w, [3, 5, 7]);
    w[1] = xor(w, [3, 6, 7]);
    w[3] = xor(w, [5, 6, 7]);
    return w;
  };
  for (const seed of SEEDS) {
    const t = hol(HAM_TABELLE_ID, seed) as AufgabeK;
    for (const spalte of [1, 2]) {
      const w = t.zeilen.map((z) => z[spalte]);
      const daten = [2, 4, 5, 6].map((i) => Number(w[i]));
      const soll = kodiere(daten);
      [0, 1, 3].forEach((i) => assert.deepEqual((w[i] as { erwartet: string[] }).erwartet, [String(soll[i])]));
    }
    const by = hol(HAM_BYTE_ID, seed) as AufgabeT;
    const hälften = (by.reiz[0] as { bits: string }).bits.split(" ").map((h) => ziff(h));
    assert.equal(by.erwartet[0], hälften.map((h) => kodiere(h).join("")).join(""));
    const f = hol(HAM_FEHLERSTELLE_ID, seed) as AufgabeT;
    const empf = ziff(((f.reiz[0] as unknown as { zeilen: string[][] }).zeilen[0]).join(""));
    const c = [xor(empf, [1, 3, 5, 7]), xor(empf, [2, 3, 6, 7]), xor(empf, [4, 5, 6, 7])];
    assert.equal(f.erwartet[0], String(c[0] + 2 * c[1] + 4 * c[2]));
    const ko = hol(HAM_KORRIGIEREN_ID, seed) as AufgabeT;
    const empf2 = ziff(((ko.reiz[0] as unknown as { zeilen: string[][] }).zeilen[0]).join(""));
    const c2 = [xor(empf2, [1, 3, 5, 7]), xor(empf2, [2, 3, 6, 7]), xor(empf2, [4, 5, 6, 7])];
    const pos = c2[0] + 2 * c2[1] + 4 * c2[2];
    const heil = empf2.map((b, i) => (i === pos - 1 ? 1 - b : b));
    assert.equal(xor(heil, [1, 3, 5, 7]) + xor(heil, [2, 3, 6, 7]) + xor(heil, [4, 5, 6, 7]), 0);
    assert.equal(ko.erwartet[0], ko.eingabe.label === "Wort" ? heil.join("") : [2, 4, 5, 6].map((i) => heil[i]).join(""));
  }
});

test("Hamming und Huffman: führende Nullen zählen, mit eigener Rückmeldung", () => {
  let geprueft = 0;
  for (const id of [HUFF_TABELLE_NUTZEN_ID, HAM_BYTE_ID, HAM_KORRIGIEREN_ID])
    for (const seed of SEEDS) {
      const a = hol(id, seed) as AufgabeT;
      if (a.eingabe.art !== "bits") continue;
      assert.equal(a.eingabe.genaueLaenge, true, `${id} seed ${seed}`);
      const soll = a.erwartet[0];
      assert.equal(pruefeEingaben(a, { text: soll }).richtig, true);
      assert.equal(pruefeEingaben(a, { text: `0b${soll}` }).richtig, true);
      assert.equal(pruefeEingaben(a, { text: `0${soll}` }).richtig, false);
      if (!/^0+[01]/.test(soll)) continue;
      geprueft++;
      const p = pruefeEingaben(a, { text: soll.replace(/^0+(?=.)/, "") });
      assert.equal(p.richtig, false, `${id} seed ${seed}: ${soll}`);
      assert.equal(p.fehlercode, "nullen-fehlen");
      assert.equal(fehlerArt(a, p)?.tag, "Führende Nullen fehlen");
    }
  assert.ok(geprueft > 0, "Fälle mit führender Null kommen vor");
});

test("Von-Neumann: Speicherzugriffe und Bus nachgerechnet", () => {
  for (const seed of SEEDS) {
    const s = hol(VN_SPEICHERZUGRIFFE_ID, seed) as AufgabeT;
    const zeilen = (s.reiz[0] as { text: string }).text.split("\n");
    const mit = zeilen.filter((z) => /\d/.test(z)).length;
    assert.equal(s.erwartet[0], String(zeilen.length + mit));
    const b = hol(VN_BUS_ID, seed) as AufgabeS;
    const bus = b.titel.replace("Was läuft über den ", "").replace("?", "");
    const richtig = b.optionen.find((o) => o.id === b.richtig)!.text;
    const erwartet = bus === "Adressbus" ? /^Die Adresse \d+$/ : bus === "Datenbus" ? /^Der Wert \d+$/ : /Signal/;
    assert.match(richtig, erwartet);
  }
});
