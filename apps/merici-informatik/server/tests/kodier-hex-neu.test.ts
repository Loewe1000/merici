// Welle 1, Hexadezimal: hx3-hex-stellenwerte, hx3-hex-nach-dezimal, hx1-bits-nach-hex, hx1-ziffer-waehlen und
// rg3-hex-zurueckrechnen – npx tsx --test server/tests/kodier-hex-neu.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import type { Aufgabe, AufgabeR, AufgabeS, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { KATALOG, eintraegeFuer } from "../../src/content/kodier/katalog.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { hexLesenSoll } from "../../src/content/kodier/pruefen.ts";
import { FARBEN } from "../../src/content/kodier/generatoren.ts";
import { kodierBook, kodierKeyOf } from "../../src/content/kodier/defs.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import type { Eingaben } from "../../src/content/kodier/zusammenfassung.ts";

const SEEDS = Array.from({ length: 120 }, (_, i) => i * 7 + 1);
const IDS = ["hx3-hex-stellenwerte", "hx3-hex-nach-dezimal", "hx1-bits-nach-hex", "hx1-ziffer-waehlen", "rg3-hex-zurueckrechnen"];
const gen = <A extends Aufgabe>(id: string, seed: number): A => KATALOG.find((e) => e.id === id)!.generator(seed) as A;
const hexVon = (zahl: number) => zahl.toString(16).toUpperCase().padStart(2, "0");

test("Katalog: fünf neue Einträge mit Format, Kompetenz und Platz im Unterkapitel", () => {
  const erwartet: Record<string, [string, string]> = {
    "hx3-hex-stellenwerte": ["R", "HX3"],
    "hx3-hex-nach-dezimal": ["T", "HX3"],
    "hx1-bits-nach-hex": ["T", "HX1"],
    "hx1-ziffer-waehlen": ["S", "HX1"],
    "rg3-hex-zurueckrechnen": ["R", "RG3"],
  };
  for (const [id, [format, kompetenz]] of Object.entries(erwartet)) {
    const e = KATALOG.find((x) => x.id === id)!;
    assert.ok(e, id);
    assert.equal(e.format, format);
    assert.equal(e.kompetenz, kompetenz);
  }
  // Reihenfolge im Unterkapitel Hexadezimalkodierung: geführt vor frei
  const hexBuch = kodierBook.chapters[0].sections.find((s) => s.title === "Hexadezimalkodierung")!;
  const ids = hexBuch.blocks.map((b) => b.id);
  const pos = (id: string) => ids.indexOf(id);
  assert.ok(pos("hx1-ziffer-waehlen") >= 0);
  assert.ok(pos("hx1-hexziffer-einstellen") < pos("hx1-ziffer-waehlen"));
  assert.ok(pos("hx1-ziffer-waehlen") < pos("hx1-viererbloecke"));
  assert.ok(pos("hx1-hex-byte") < pos("hx1-bits-nach-hex"));
  assert.ok(pos("hx1-bits-nach-hex") < pos("hx2-division-hex"), "HX1 vor HX2");
  assert.ok(pos("hx2-programm-hex") < pos("hx3-hex-stellenwerte"), "HX3 hinter HX2");
  assert.ok(pos("hx3-hex-stellenwerte") < pos("hx3-hex-nach-dezimal"), "HX3: Tabelle vor freiem Eintippen");
  const farbBuch = kodierBook.chapters[0].sections.find((s) => s.title.startsWith("Farbkodierung"))!;
  const farbIds = farbBuch.blocks.map((b) => b.id);
  assert.ok(farbIds.indexOf("rg3-rgb-in-hex") < farbIds.indexOf("rg3-hex-zurueckrechnen"));
  assert.ok(farbIds.indexOf("rg3-hex-zurueckrechnen") < farbIds.indexOf("rg3-hex-als-rgb"), "geführt vor frei");
  assert.deepEqual(eintraegeFuer("Hexpult", "HX3").map((e) => e.id).filter((id) => id.startsWith("hx3-hex-")).slice(0, 2), ["hx3-hex-stellenwerte", "hx3-hex-nach-dezimal"]);
});

test("Alle fünf: lösbar, wiederholbar, keine undefined-Felder, keine Gedankenstriche, kein ASCII, falsche Antwort fällt durch", () => {
  for (const id of IDS) {
    for (const seed of SEEDS) {
      const a = gen(id, seed);
      assert.equal(a.id, id);
      assert.deepEqual(a, gen(id, seed));
      assert.deepEqual(kodierKeyOf(a), kodierKeyOf(gen(id, seed)));
      for (const [k, v] of Object.entries(a)) assert.notEqual(v, undefined, `${id}.${k}`);
      assert.equal(pruefeEingaben(a, richtigeAntwort(a)).richtig, true, `${id} seed ${seed}`);
      assert.equal(pruefeEingaben(a, falscheAntwort(a, seed)).richtig, false, `${id} seed ${seed}`);
      const texte = [a.auftrag, a.erklaerung, ...a.tipps].join(" ");
      assert.ok(!/[—–]/.test(texte), `${id}: Gedankenstrich`);
      assert.ok(!/ascii|geheim|verschl/i.test(texte), `${id}: Wortwahl`);
    }
  }
});

test("hx3-hex-stellenwerte: Byte 16 bis 255, Ziffern nie gleich, Buchstaben kommen vor, Ziffernmix ist vielfältig", () => {
  const bytes = new Set<number>();
  let nurZiffern = 0;
  let linksBuchstabe = 0;
  let rechtsNull = 0;
  for (const seed of SEEDS) {
    const a = gen<AufgabeR>("hx3-hex-stellenwerte", seed);
    assert.equal(a.art, "stellen");
    assert.equal(a.basis, 16);
    assert.equal(a.modus, "lesen");
    assert.equal(a.summe, true);
    assert.equal(a.tafel, "hex");
    const hex = hexVon(a.zahl!);
    assert.ok(a.zahl! >= 16 && a.zahl! <= 255);
    assert.notEqual(hex[0], hex[1]);
    assert.ok(a.auftrag.includes(hex), "Auftrag nennt das Byte");
    assert.ok(!a.tipps[2].startsWith(`Zum Beispiel trägt bei ${hex} `), "Beispiel im Tipp ist nie das Aufgabenbyte");
    bytes.add(a.zahl!);
    if (/^[0-9]{2}$/.test(hex)) nurZiffern++;
    if (/[A-F]/.test(hex[0])) linksBuchstabe++;
    if (hex[1] === "0") rechtsNull++;
  }
  assert.ok(bytes.size >= 60, `Vielfalt ${bytes.size}`);
  assert.ok(nurZiffern >= 10 && nurZiffern < 60);
  assert.ok(linksBuchstabe >= 10);
  assert.ok(rechtsNull >= 1);
});

test("hx3-hex-stellenwerte: B7 ergibt 11, 176, 7, 7 und 183", () => {
  assert.deepEqual(hexLesenSoll(0xb7), [11, 176, 7, 7]);
  const a = { ...gen<AufgabeR>("hx3-hex-stellenwerte", 1), zahl: 0xb7 };
  assert.equal(pruefeEingaben(a, { stellenWerte: ["11", "176", "7", "7"], stellenSumme: "183" }).richtig, true);
});

test("hx3-hex-stellenwerte: typische Fehler bekommen ihren Fehlercode", () => {
  const a = { ...gen<AufgabeR>("hx3-hex-stellenwerte", 1), zahl: 0xb7 }; // B7: Werte 11 und 7
  const f = (werte: string[], summe: string) => pruefeEingaben(a, { stellenWerte: werte, stellenSumme: summe });
  assert.equal(f(["11", "176", "7", "7"], "183").richtig, true);
  assert.equal(f(["11", "176", "7", "7"], "").fehlercode, "zeilen-offen");
  assert.equal(f(["B", "176", "7", "7"], "183").fehlercode, "ziffernwert-falsch");
  assert.equal(f(["12", "192", "7", "7"], "199").fehlercode, "ziffernwert-falsch");
  assert.equal(f(["11", "11", "7", "7"], "18").fehlercode, "gewicht-vergessen");
  assert.equal(f(["11", "11", "7", "112"], "123").fehlercode, "gewicht-vertauscht");
  assert.equal(f(["11", "175", "7", "7"], "182").fehlercode, "beitrag-falsch");
  assert.equal(f(["11", "110", "7", "7"], "117").fehlercode, "mal-zehn");
  assert.equal(f(["11", "176", "7", "7"], "18").fehlercode, "summe-quersumme");
  assert.equal(f(["11", "176", "7", "7"], "184").fehlercode, "summe-falsch");
  assert.equal(f(["11", "176", "7", "7"], "117").fehlercode, "summe-hintereinander");
  assert.equal(f(["11", "176", "7", "7"], "1767").fehlercode, "summe-hintereinander");
  assert.equal(f(["11", "176", "7", "7"], "300").fehlercode, "summe-zu-gross");
  // Ein falscher Wert mit passendem Beitrag: Wertfehler, kein Rechenfehler, der Hinweis sagt es
  const folge = f(["12", "192", "7", "7"], "199");
  assert.ok((folge.hinweis ?? "").includes("Dein Beitrag passt zu deinem Wert"));
  // Der Hinweis nennt nie die Lösung
  for (const p of [f(["11", "11", "7", "7"], "18"), f(["B", "176", "7", "7"], "183"), f(["11", "176", "7", "7"], "184")])
    assert.ok(!/\b(176|183)\b/.test(p.hinweis ?? ""), p.hinweis ?? "");
});

test("hx3-hex-nach-dezimal: Auftrag ohne Lösung, 9C ergibt 156, Eingabe wie eine Zahl", () => {
  const a = { ...gen<AufgabeT>("hx3-hex-nach-dezimal", 3), reiz: [{ art: "text" as const, text: "9C" }], erwartet: ["156"] };
  const f = (text: string) => pruefeEingaben(a, { text });
  assert.equal(f("156").richtig, true);
  assert.equal(f(" 156. ").richtig, true);
  assert.equal(f("0156").richtig, true);
  assert.equal(f("21").fehlercode, "quersumme");
  assert.equal(f("201").fehlercode, "ziffern-vertauscht");
  assert.equal(f("912").fehlercode, "werte-nebeneinander");
  assert.equal(f("144").fehlercode, "nur-links");
  assert.equal(f("102").fehlercode, "mal-zehn");
  assert.equal(f("155").fehlercode, "ziffernwert-daneben");
  assert.equal(f("157").fehlercode, "ziffernwert-daneben");
  assert.equal(f("140").fehlercode, "ziffernwert-daneben");
  assert.equal(f("172").fehlercode, "ziffernwert-daneben");
  assert.equal(f("9C").fehlercode, "hex-abgeschrieben");
  assert.equal(f("0x9C").fehlercode, "hex-abgeschrieben");
  assert.equal(f("1560").fehlercode, "zu-gross");
  assert.equal(f("15").fehlercode, "laenge-falsch");
  assert.equal(f("").fehlercode, "leer");
  for (const text of ["21", "201", "912", "144", "102", "155", "9C"]) assert.ok(!/\b156\b/.test(f(text).hinweis ?? ""), text);
  // Byte ohne Buchstaben: Abschreiben erkennt der Hinweis ebenfalls
  const b = { ...a, reiz: [{ art: "text" as const, text: "95" }], erwartet: ["149"] };
  assert.equal(pruefeEingaben(b, { text: "95" }).fehlercode, "hex-abgeschrieben");
  assert.equal(pruefeEingaben(b, { text: "149" }).richtig, true);
});

test("hx3-hex-nach-dezimal: Vielfalt, auch A0 und 77, Tipp-Beispiel nie das Aufgabenbyte", () => {
  const zahlen = new Set<number>();
  let rechtsNull = 0;
  let gleich = 0;
  for (const seed of SEEDS) {
    const a = gen<AufgabeT>("hx3-hex-nach-dezimal", seed);
    const hex = (a.reiz[0] as { text: string }).text;
    assert.match(hex, /^[0-9A-F]{2}$/);
    assert.equal(a.eingabe.art, "zahl");
    assert.deepEqual(a.erwartet, [String(parseInt(hex, 16))]);
    assert.ok(parseInt(hex, 16) >= 16);
    assert.ok(!a.tipps[2].includes(`${hex} gleich`));
    zahlen.add(parseInt(hex, 16));
    if (hex[1] === "0") rechtsNull++;
    if (hex[0] === hex[1]) gleich++;
  }
  assert.ok(zahlen.size >= 60, `Vielfalt ${zahlen.size}`);
  assert.ok(rechtsNull >= 5 && gleich >= 3, `${rechtsNull} ${gleich}`);
  // andere Zahl als hx3-hex-stellenwerte bei gleichem Seed
  let gleichSeed = 0;
  for (const seed of SEEDS.slice(0, 40)) if (gen<AufgabeR>("hx3-hex-stellenwerte", seed).zahl === parseInt((gen<AufgabeT>("hx3-hex-nach-dezimal", seed).reiz[0] as { text: string }).text, 16)) gleichSeed++;
  assert.ok(gleichSeed <= 3, `gleiche Zahl bei gleichem Seed: ${gleichSeed}`);
});

test("hx1-bits-nach-hex: 1011 0110 ergibt B6, Eingabe mit Kleinbuchstaben und Präfix, Fehlercodes", () => {
  const a = { ...gen<AufgabeT>("hx1-bits-nach-hex", 2), reiz: [{ art: "text" as const, text: "1011 0110" }], erwartet: ["B6"] };
  const f = (text: string) => pruefeEingaben(a, { text });
  for (const ok of ["B6", "b6", "0xB6", "#b6", " B 6 "]) assert.equal(f(ok).richtig, true, ok);
  assert.equal(f("6B").fehlercode, "bloecke-vertauscht");
  assert.equal(f("116").fehlercode, "blockwerte-dezimal");
  assert.equal(f("D6").fehlercode, "block-gespiegelt");
  assert.equal(f("B9").fehlercode, "block-gespiegelt".replace("block-gespiegelt", "rechter-block-falsch"));
  assert.equal(f("A6").fehlercode, "linker-block-falsch");
  assert.equal(f("A7").fehlercode, "beide-bloecke-falsch");
  assert.equal(f("10110110").fehlercode, "noch-bits");
  assert.equal(f("1011 0110").fehlercode, "noch-bits");
  assert.equal(f("G6").fehlercode, "hex-zeichen");
  // Führende Null fehlt
  const b = { ...a, reiz: [{ art: "text" as const, text: "0000 0110" }], erwartet: ["06"] };
  assert.equal(pruefeEingaben(b, { text: "6" }).fehlercode, "stelle-fehlt");
  assert.equal(pruefeEingaben(b, { text: "06" }).richtig, true);
  // Hinweise nennen nie die Lösung
  for (const text of ["6B", "116", "D6", "A6", "10110110"]) assert.ok(!/B6/.test(f(text).hinweis ?? ""), text);
});

test("hx1-bits-nach-hex: Generator mit und ohne Lücke, Buchstaben, Randfälle, Erklärung rechnet jeden Block", () => {
  let ohneLuecke = 0;
  let beideBuchstaben = 0;
  let nurZiffern = 0;
  let nullByte = 0;
  const bytes = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen<AufgabeT>("hx1-bits-nach-hex", seed);
    const reiz = (a.reiz[0] as { text: string }).text;
    const bin = reiz.replace(/\s+/g, "");
    assert.match(bin, /^[01]{8}$/);
    const hex = hexVon(parseInt(bin, 2));
    assert.deepEqual(a.erwartet, [hex]);
    assert.equal(a.eingabe.art, "hex");
    // Die Erklärung wiederholt nicht das Ergebnis, das Lösungsbild zeigt es
    assert.ok(a.erklaerung.length >= 20 && !a.erklaerung.includes(hex));
    bytes.add(hex);
    if (!reiz.includes(" ")) ohneLuecke++;
    if (/^[A-F]{2}$/.test(hex)) beideBuchstaben++;
    if (/^[0-9]{2}$/.test(hex)) nurZiffern++;
    if (hex === "00" || hex === "FF") nullByte++;
  }
  assert.ok(ohneLuecke >= 15 && ohneLuecke <= 60, `ohne Lücke ${ohneLuecke}`);
  assert.ok(beideBuchstaben >= 15, `beide Buchstaben ${beideBuchstaben}`);
  assert.ok(nurZiffern >= 5, `nur Ziffern ${nurZiffern}`);
  assert.ok(nullByte <= 12);
  assert.ok(bytes.size >= 50, `Vielfalt ${bytes.size}`);
});

test("hx1-ziffer-waehlen: drei Varianten, vier verschiedene Antworten, genau eine richtig, Ablenker kennen ihren Denkfehler", () => {
  const varianten = new Set<string>();
  const codes = new Set<string>();
  let buchstabenA = 0;
  let ziffernA = 0;
  for (const seed of SEEDS) {
    const a = gen<AufgabeS>("hx1-ziffer-waehlen", seed);
    assert.equal(a.optionen.length, 4);
    assert.equal(new Set(a.optionen.map((o) => o.text)).size, 4, "vier verschiedene Antworten");
    assert.equal(a.optionen.filter((o) => o.id === a.richtig).length, 1);
    assert.equal(new Set(a.optionen.map((o) => o.id)).size, 4);
    for (const o of a.optionen) {
      assert.equal(o.anzeige.art, "text");
      if (o.hinweis) assert.ok(o.fehlercode, "Hinweis mit Fehlercode");
      if (o.fehlercode) codes.add(o.fehlercode);
    }
    const richtig = a.optionen.find((o) => o.id === a.richtig)!.text;
    let wert: number;
    if (a.reiz.art === "bits") {
      varianten.add("a");
      wert = parseInt(a.reiz.bits.join(""), 2);
      assert.equal(a.reiz.bits.length, 4);
      assert.equal(richtig, wert.toString(16).toUpperCase());
      if (wert > 9) buchstabenA++;
      else ziffernA++;
    } else if (/^[A-F]$/.test(a.reiz.art === "text" ? a.reiz.text : "")) {
      varianten.add("b");
      assert.equal(richtig, String(parseInt((a.reiz as { text: string }).text, 16)), "Ziffer nach Wert");
      // Ablenker: eine Antwort ist die Alphabet-Position
      const buchstabe = (a.reiz as { text: string }).text;
      assert.ok(a.optionen.some((o) => o.fehlercode === "alphabet-position" && o.text === String(buchstabe.charCodeAt(0) - 64)));
    } else {
      varianten.add("c");
      assert.equal(richtig, Number((a.reiz as { text: string }).text).toString(16).toUpperCase(), "Wert nach Ziffer");
      assert.ok(a.optionen.some((o) => o.fehlercode === "wert-statt-ziffer" && o.text === (a.reiz as { text: string }).text.trim()));
    }
    const hinweise = a.optionen.flatMap((o) => (o.hinweis ? [o.hinweis] : []));
    for (const h of hinweise) assert.ok(!h.includes(`„${richtig}“`));
    // Falsche Wahl liefert Fehlercode und Hinweis, richtige wird erkannt
    assert.equal(pruefeEingaben(a, { wahl: a.richtig }).richtig, true);
    for (const o of a.optionen.filter((x) => x.id !== a.richtig)) {
      const p = pruefeEingaben(a, { wahl: o.id });
      assert.equal(p.richtig, false);
      assert.ok(p.hinweis);
      if (o.fehlercode) assert.equal(p.fehlercode, o.fehlercode);
    }
  }
  assert.deepEqual([...varianten].sort(), ["a", "b", "c"]);
  assert.ok(buchstabenA > ziffernA, `70 % Buchstaben in Variante a: ${buchstabenA} zu ${ziffernA}`);
  for (const c of ["ziffer-daneben", "wert-statt-ziffer", "alphabet-position", "block-gespiegelt"]) assert.ok(codes.has(c), c);
});

test("rg3-hex-zurueckrechnen: ein Kanal des Farbcodes, Auftrag nennt Code und Block, Farbe nicht aus der Liste", () => {
  const kanaele = new Set<number>();
  let unter16 = 0;
  const codes = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen<AufgabeR>("rg3-hex-zurueckrechnen", seed);
    assert.equal(a.art, "stellen");
    assert.equal(a.basis, 16);
    assert.equal(a.modus, "lesen");
    assert.equal(a.summe, true);
    assert.ok(a.rgb && a.kanal !== undefined);
    const hex = `#${a.rgb!.map(hexVon).join("")}`;
    assert.equal(a.zahl, a.rgb![a.kanal!]);
    assert.ok(a.auftrag.includes(hex), "Code im Auftrag");
    assert.ok(a.auftrag.includes(`${["Rot", "Grün", "Blau"][a.kanal!]} (${hexVon(a.zahl!)})`), "Kanal und Block im Auftrag");
    assert.ok(!FARBEN.some((f) => f.rgb.every((w, i) => w === a.rgb![i])), "Farbe nicht in FARBEN");
    kanaele.add(a.kanal!);
    if (a.zahl! < 16) unter16++;
    codes.add(hex);
  }
  assert.deepEqual([...kanaele].sort(), [0, 1, 2]);
  assert.ok(unter16 >= 3 && unter16 <= 40, `Block mit führender Null: ${unter16}`);
  assert.ok(codes.size >= 100, `Vielfalt ${codes.size}`);
});

test("rg3-hex-zurueckrechnen: Fehlercodes der Rechnung, Wert 0 links, Hinweise ohne Lösung", () => {
  const a = { ...gen<AufgabeR>("rg3-hex-zurueckrechnen", 4), zahl: 0x9a }; // 9A: Werte 9 und 10
  const f = (werte: string[], summe: string): ReturnType<typeof pruefeEingaben> => pruefeEingaben(a, { stellenWerte: werte, stellenSumme: summe });
  assert.equal(f(["9", "144", "10", "10"], "154").richtig, true);
  assert.equal(f(["9", "144", "3", "3"], "147").fehlercode, "ziffernwert-falsch");
  assert.equal(f(["9", "90", "10", "10"], "100").fehlercode, "mal-zehn");
  assert.equal(f(["9", "144", "10", "10"], "19").fehlercode, "summe-quersumme");
  assert.equal(f(["9", "9", "10", "10"], "19").fehlercode, "gewicht-vergessen");
  assert.equal(f(["9", "9", "10", "160"], "169").fehlercode, "gewicht-vertauscht");
  assert.equal(f(["9", "144", "10", "10"], "14410").fehlercode, "summe-hintereinander");
  assert.equal(f(["9", "144", "10", "10"], "910").fehlercode, "summe-hintereinander");
  assert.equal(f(["9", "144", "10", "10"], "264").fehlercode, "summe-zu-gross");
  assert.equal(f(["9", "144", "10", "10"], "153").fehlercode, "summe-falsch");
  assert.ok(!/\b154\b/.test(f(["9", "144", "10", "10"], "153").hinweis ?? ""));
  // Block mit führender Null: 0B → 0, 0, 11, 11, Summe 11
  const b = { ...a, zahl: 0x0b };
  assert.deepEqual(hexLesenSoll(0x0b), [0, 0, 11, 11]);
  assert.equal(pruefeEingaben(b, { stellenWerte: ["0", "0", "11", "11"], stellenSumme: "11" }).richtig, true);
  // 255 (FF)
  const c = { ...a, zahl: 255 };
  assert.equal(pruefeEingaben(c, { stellenWerte: ["15", "240", "15", "15"], stellenSumme: "255" }).richtig, true);
});

test("Alle neuen Fehlercodes haben ein Stichwort im Lernstand (nicht „Antwort falsch“)", () => {
  const ohne = new Set<string>();
  for (const id of IDS) {
    for (const seed of SEEDS.slice(0, 40)) {
      const a = gen(id, seed);
      for (const variante of [0, 1, 2, 3, 4, 5]) {
        const p = pruefeEingaben(a, falscheAntwort(a, variante));
        const art = fehlerArt(a, p);
        if (art && art.tag === "Antwort falsch" && p.fehlercode !== "antwort-falsch") ohne.add(`${id}: ${p.fehlercode}`);
      }
      if (a.format === "S") {
        for (const o of a.optionen) {
          const p = pruefeEingaben(a, { wahl: o.id });
          const art = fehlerArt(a, p);
          if (art && art.tag === "Antwort falsch" && p.fehlercode !== "antwort-falsch") ohne.add(`${id}: ${p.fehlercode}`);
        }
      }
    }
  }
  assert.deepEqual([...ohne], []);
  const e: Eingaben = { text: "21" };
  const a = { ...gen<AufgabeT>("hx3-hex-nach-dezimal", 3), reiz: [{ art: "text" as const, text: "9C" }], erwartet: ["156"] };
  const art = fehlerArt(a, pruefeEingaben(a, e))!;
  assert.equal(art.code, "kodier.hx3.quersumme");
  assert.equal(art.tag, "Ziffernwerte nur addiert");
});
