// ASCII mit Hex: ck3-hex-wort-lesen, ck3-hex-satzzeichen-waehlen, ck3-hex-gross-klein, ck3-hexdump-lesen, ck3-hex-text-schreiben
// npx tsx --test server/tests/kodier-ascii-hex.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { kodierAbschnitt } from "../../src/content/kodier/defs.ts";
import type { AufgabeS, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { ASCII_GROSS_HEX, ASCII_HEX_ZEICHEN, ASCII_KLEIN_HEX, TAFEL_TITEL } from "../../src/content/kodier/tafeln.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";

const SEEDS = Array.from({ length: 120 }, (_, i) => i * 7 + 1);
const IDS = ["ck3-hex-wort-lesen", "ck3-hex-satzzeichen-waehlen", "ck3-hex-gross-klein", "ck3-hexdump-lesen", "ck3-hex-text-schreiben"];
const ein = (id: string) => KATALOG.find((e) => e.id === id)!;
const gen = (id: string, seed: number) => ein(id).generator(seed) as AufgabeT | AufgabeS;
const genT = (id: string, seed: number) => gen(id, seed) as AufgabeT;
const genS = (id: string, seed: number) => gen(id, seed) as AufgabeS;
const pruefeT = (a: AufgabeT, text: string) => pruefeAufgabe(a, { text });
const reizT = (a: AufgabeT) => (a.reiz[0].art === "text" ? a.reiz[0].text : "");
const reizS = (a: AufgabeS) => (a.reiz.art === "text" ? a.reiz.text : "");
/** Hex-Byte mit toString(16), unabhängig von der Hilfsfunktion der Generatoren */
const hex = (c: string) => c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0");
const bytesAus = (text: string) => text.split(/\s+/).filter(Boolean);
const zeichenVon = (bytes: readonly string[]) => bytes.map((b) => String.fromCharCode(parseInt(b, 16))).join("");

test("Einträge: Formate, Kompetenz, Unterkapitel, Reihenfolge, ids ohne morse, winker, braille, ascii", () => {
  assert.deepEqual(IDS.map((id) => ein(id).format), ["T", "S", "T", "S", "T"]);
  assert.deepEqual(IDS.map((id) => ein(id).reihenfolge), [5.1, 5.2, 5.3, 5.4, 5.5]);
  for (const id of IDS) {
    assert.equal(ein(id).kompetenz, "CK3");
    assert.equal(ein(id).station, "Codeknacker");
    assert.equal(kodierAbschnitt(ein(id)), "ASCII");
    assert.ok(!/morse|winker|braille|ascii/.test(id), id);
  }
});

test("Alle Aufgaben: Lösung richtig, wiederholbar, keine undefined-Felder, Auftrag kurz, keine Gedankenstriche, kein Verschlüsseln", () => {
  for (const id of IDS)
    for (const seed of SEEDS) {
      const a = gen(id, seed);
      assert.deepEqual(a, gen(id, seed));
      if (a.format === "T") assert.equal(pruefeAufgabe(a, { text: a.erwartet[0] }).richtig, true, `${id} ${seed} ${a.erwartet[0]}`);
      if (a.format === "S") {
        assert.equal(pruefeAufgabe(a, { wahl: a.richtig }).richtig, true, `${id} ${seed}`);
        assert.equal(new Set(a.optionen.map((o) => o.text)).size, 4, `${id} ${seed}: vier verschiedene Optionen`);
        assert.deepEqual(a.optionen.map((o) => o.id), ["o0", "o1", "o2", "o3"]);
        assert.equal(a.optionen.filter((o) => o.id === a.richtig).length, 1);
      }
      assert.equal(new Set(a.tipps).size, 3, `${id} ${seed}: Tipps verschieden`);
      assert.ok(a.auftrag.length <= 160, `${id} ${seed}: Auftrag zu lang`);
      assert.equal(a.tafel, "asciiHex");
      for (const [k, v] of Object.entries(a)) assert.notEqual(v, undefined, k);
      const alles = [a.auftrag, ...(a.regel?.schritte ?? []), ...a.tipps, a.erklaerung, a.hinweis ?? "", ...(a.format === "S" ? a.optionen.flatMap((o) => [o.text, o.hinweis ?? ""]) : [])].join(" ");
      assert.ok(!/[—–]| – /.test(alles), `Gedankenstrich ${id}`);
      assert.ok(!/geheim|verschlüssel|Chiffre/i.test(alles), `Verschlüsselung ${id}`);
      assert.ok(!/\bFalsch\b/.test(alles), `„Falsch“ ${id}`);
      assert.ok(!/odieren|odierung/.test(alles.replace(/[Kk]odier/g, "")), `„Kodierung“ mit K ${id}`);
    }
});

test("Nur ASCII 0x20 bis 0x7E und Zeilenumbruch 0A, keine Umlaute", () => {
  for (const id of IDS)
    for (const seed of SEEDS) {
      const a = gen(id, seed);
      const reiz = a.format === "T" ? reizT(a) : reizS(a as AufgabeS);
      const texte = [reiz, ...(a.format === "T" ? a.erwartet : (a as AufgabeS).optionen.map((o) => o.text))].join("\n");
      assert.ok(!/[äöüÄÖÜß\r]/.test(texte), `${id} ${seed}: Umlaut oder CR`);
      for (const c of texte.replace(/„|“|\n/g, "")) assert.ok(c.charCodeAt(0) >= 0x20 && c.charCodeAt(0) <= 0x7e, `${id} ${seed}: Zeichen ${c}`);
    }
});

test("ck3-hex-wort-lesen: Bytes sind die Zeichen des Wortes (Gegenprobe), Wort oder zwei Wörter, Vielfalt", () => {
  const texte = new Set<string>();
  let zwei = 0;
  for (const seed of SEEDS) {
    const a = genT("ck3-hex-wort-lesen", seed);
    const m = /^Bytes: ((?:[0-9A-F]{2} ?)+)$/.exec(reizT(a));
    assert.ok(m, reizT(a));
    const bytes = bytesAus(m![1]);
    const text = a.erwartet[0];
    assert.equal(zeichenVon(bytes), text);
    assert.deepEqual(bytes, [...text].map(hex));
    assert.match(text, /^[A-Z][a-z]+( [A-Z][a-z]+)?$/);
    if (text.includes(" ")) {
      zwei++;
      assert.ok(bytes.includes("20"));
      assert.match(a.auftrag, /beide Wörter/);
    } else assert.ok(!bytes.includes("20"));
    assert.equal(a.eingabe.art, "text");
    assert.equal(a.tafelOffen, true);
    assert.ok(a.regel && a.regel.schritte.length >= 2 && a.regel.schritte.length <= 3);
    texte.add(text);
  }
  assert.ok(zwei > 20 && zwei < 100, `zwei Wörter: ${zwei}`);
  assert.ok(texte.size >= 30, `Vielfalt ${texte.size}`);
});

test("ck3-hex-wort-lesen: typische Fehler", () => {
  const gesehen = new Set<string>();
  for (const seed of SEEDS) {
    const a = genT("ck3-hex-wort-lesen", seed);
    const text = a.erwartet[0];
    const bytes = bytesAus(reizT(a).slice("Bytes: ".length));
    const wie = (eingabe: string) => pruefeT(a, eingabe);
    assert.equal(wie(bytes.join(" ")).fehlercode, "nummern-abgeschrieben");
    assert.equal(wie("").fehlercode, "leer");
    assert.equal(wie(text + "Q").fehlercode, "laenge-falsch");
    // Groß und klein ist bei Freitext egal (Handytastatur)
    assert.equal(wie(text.toLowerCase()).richtig, true);
    assert.equal(wie(text.toUpperCase()).richtig, true);
    if (text.includes(" ")) {
      const ohne = wie(text.replace(" ", ""));
      assert.equal(ohne.richtig, false);
      assert.equal(ohne.fehlercode, "ascii-leerzeichen-vergessen");
      gesehen.add("leerzeichen");
    }
    // Ein Zeichen um eins daneben (nicht das Leerzeichen)
    const i = [...text].findIndex((c) => c !== " ");
    const nachbar = [...text];
    nachbar[i] = String.fromCharCode(text.charCodeAt(i) + 1);
    const p = wie(nachbar.join(""));
    assert.equal(p.richtig, false);
    assert.equal(p.fehlercode, "ascii-nachbar");
    gesehen.add(p.fehlercode!);
    // Byte aus Ziffern wie eine Dezimalzahl gelesen
    const ziffernIndex = bytes.findIndex((b) => /^\d\d$/.test(b));
    if (ziffernIndex >= 0) {
      const dez = [...text];
      dez[ziffernIndex] = String.fromCharCode(parseInt(bytes[ziffernIndex], 10));
      const q = wie(dez.join(""));
      if (q.fehlercode === "hex-als-dezimal-gelesen") gesehen.add(q.fehlercode);
      else assert.equal(q.richtig, false);
    }
    // Nie „Antwort falsch“ als Stichwort bei den bekannten Fehlern
    assert.notEqual(fehlerArt(a, wie(bytes.join(" "))!)!.tag, "Antwort falsch");
  }
  for (const c of ["leerzeichen", "ascii-nachbar", "hex-als-dezimal-gelesen"]) assert.ok(gesehen.has(c), c);
});

test("ck3-hex-satzzeichen-waehlen: Bytes passen zur richtigen Option, Ablenker tragen die Fehlerkarten", () => {
  const codes = new Set<string>();
  const nachrichten = new Set<string>();
  for (const seed of SEEDS) {
    const a = genS("ck3-hex-satzzeichen-waehlen", seed);
    const bytes = bytesAus(reizS(a).slice("Bytes: ".length));
    const richtig = a.optionen.find((o) => o.id === a.richtig)!;
    assert.deepEqual(bytes, [...richtig.text].map(hex));
    assert.equal(zeichenVon(bytes), richtig.text);
    nachrichten.add(richtig.text);
    assert.ok(/[ ,.!?]/.test(richtig.text), "mindestens ein Leerzeichen oder Satzzeichen");
    const falsche = a.optionen.filter((o) => o.id !== a.richtig);
    assert.deepEqual(falsche.map((o) => o.fehlercode).sort(), ["ascii-leerzeichen-vergessen", "satzzeichen-vergessen", "satzzeichen-verwechselt"]);
    for (const o of falsche) {
      const p = pruefeAufgabe(a, { wahl: o.id });
      assert.equal(p.richtig, false);
      assert.equal(p.fehlercode, o.fehlercode);
      assert.ok(p.hinweis && p.hinweis.length > 10);
      assert.notEqual(fehlerArt(a, p)!.tag, "Antwort falsch");
      codes.add(o.fehlercode!);
    }
    // „ohne Leerzeichen“ hat wirklich keins, „ohne Satzzeichen“ hat keins am Ende, „verwechselt“ gleiche Länge
    assert.ok(!falsche.find((o) => o.fehlercode === "ascii-leerzeichen-vergessen")!.text.includes(" "));
    assert.equal(falsche.find((o) => o.fehlercode === "satzzeichen-verwechselt")!.text.length, richtig.text.length);
    assert.ok(falsche.find((o) => o.fehlercode === "satzzeichen-vergessen")!.text.length < richtig.text.length);
  }
  assert.equal(codes.size, 3);
  assert.ok(nachrichten.size >= 30, `Vielfalt ${nachrichten.size}`);
});

test("ck3-hex-gross-klein: Soll ist Byte plus oder minus 20 hex, keine Aufgabe mit dem A", () => {
  let einzeln = 0, wort = 0;
  const schluessel = new Set<string>();
  for (const seed of SEEDS) {
    const a = genT("ck3-hex-gross-klein", seed);
    assert.equal(a.eingabe.art, "hex");
    assert.equal(a.tafelOffen, false);
    schluessel.add(JSON.stringify(a.reiz));
    const e = /^Zeichen (.), Byte ([0-9A-F]{2})$/.exec(reizT(a));
    if (e) {
      einzeln++;
      assert.notEqual(e[1].toLowerCase(), "a");
      assert.equal(e[2], hex(e[1]));
      const g = parseInt(e[2], 16);
      const soll = a.erwartet[0];
      const klein = e[1] === e[1].toLowerCase();
      assert.equal(parseInt(soll, 16), klein ? g - 0x20 : g + 0x20);
      assert.equal(soll, hex(klein ? e[1].toUpperCase() : e[1].toLowerCase()));
      assert.ok(!a.eingabe.platzhalter.includes(soll), "Platzhalter verrät die Lösung");
    } else {
      wort++;
      const bytes = bytesAus(reizT(a).slice("Bytes: ".length));
      const soll = bytesAus(a.erwartet[0]);
      assert.equal(soll.length, bytes.length);
      assert.equal(zeichenVon(bytes).slice(1), zeichenVon(bytes).slice(1).toLowerCase());
      assert.equal(parseInt(soll[0], 16), parseInt(bytes[0], 16) + 0x20);
      assert.deepEqual(soll.slice(1), bytes.slice(1));
      assert.equal(zeichenVon(soll), zeichenVon(bytes).toLowerCase());
    }
  }
  assert.ok(einzeln > 60 && wort > 5, `${einzeln} einzeln, ${wort} Wörter`);
  assert.ok(schluessel.size >= 30, `Vielfalt ${schluessel.size}`);
});

test("ck3-hex-gross-klein: Fehlerkarten", () => {
  const gesehen = new Set<string>();
  const merke = (a: AufgabeT, eingabe: string, code: string) => {
    const p = pruefeT(a, eingabe);
    assert.equal(p.richtig, false, `${eingabe}`);
    assert.equal(p.fehlercode, code, `${a.auftrag} Eingabe ${eingabe}`);
    assert.notEqual(fehlerArt(a, p)!.tag, "Antwort falsch");
    gesehen.add(code);
  };
  const hex2 = (n: number) => n.toString(16).toUpperCase().padStart(2, "0");
  for (const seed of SEEDS) {
    const a = genT("ck3-hex-gross-klein", seed);
    const e = /^Zeichen (.), Byte ([0-9A-F]{2})$/.exec(reizT(a));
    if (e) {
      const g = parseInt(e[2], 16);
      const soll = parseInt(a.erwartet[0], 16);
      const hoch = soll > g;
      merke(a, e[1], "zeichen-statt-hex");
      merke(a, String(soll), "noch-dezimal");
      merke(a, e[2], "differenz-vergessen");
      merke(a, hex2(g + (hoch ? 0x32 : -0x32)), "differenz-dezimal");
      merke(a, hex2(g + (hoch ? -0x20 : 0x20)), "differenz-richtung");
      if (a.erwartet[0][0] !== a.erwartet[0][1]) merke(a, a.erwartet[0][1] + a.erwartet[0][0], "hex-ziffern-vertauscht");
      merke(a, hex2(soll + 1), "ascii-nachbar");
      // Groß und klein als Hex mit Präfix ist richtig
      assert.equal(pruefeT(a, "0x" + a.erwartet[0].toLowerCase()).richtig, true);
    } else {
      const bytes = bytesAus(reizT(a).slice("Bytes: ".length));
      merke(a, bytes.join(" "), "differenz-vergessen");
      merke(a, bytes.map((b) => hex2(parseInt(b, 16) + 0x20)).join(" "), "differenz-bei-allen");
      merke(a, zeichenVon(bytes), "zeichen-statt-hex");
      merke(a, bytesAus(a.erwartet[0]).map((b) => String(parseInt(b, 16))).join(" "), "noch-dezimal");
    }
  }
  for (const c of ["zeichen-statt-hex", "noch-dezimal", "differenz-vergessen", "differenz-dezimal", "differenz-richtung", "hex-ziffern-vertauscht", "ascii-nachbar", "differenz-bei-allen"])
    assert.ok(gesehen.has(c), c);
});

test("ck3-hexdump-lesen: Dump zeigt die Bytes, letztes Byte 0A, Zahl der Bytes stimmt, vier verschiedene Optionen", () => {
  const schluessel = new Set<string>();
  let eineZeile6 = 0;
  for (const seed of SEEDS) {
    const a = genS("ck3-hexdump-lesen", seed);
    const text = reizS(a);
    assert.ok(text.startsWith("Hex-Dump\n"));
    const zeilen = text.split("\n").slice(1);
    assert.ok(zeilen.length >= 2, "mindestens zwei Zeilen");
    const proZeile = zeilen[0].split(" ").length;
    assert.ok(proZeile === 4 || proZeile === 6, `Zeilenlänge ${proZeile}`);
    for (const z of zeilen.slice(0, -1)) assert.equal(z.split(" ").length, proZeile);
    assert.ok(zeilen[zeilen.length - 1].split(" ").length <= proZeile);
    if (proZeile === 6) eineZeile6++;
    const bytes = bytesAus(zeilen.join(" "));
    assert.equal(bytes[bytes.length - 1], "0A");
    assert.ok(!bytes.slice(0, -1).includes("0A"));
    const richtig = a.optionen.find((o) => o.id === a.richtig)!;
    const m = /^„(.+)“ mit (\d+) Bytes$/.exec(richtig.text)!;
    assert.ok(m, richtig.text);
    assert.equal(zeichenVon(bytes.slice(0, -1)), m[1]);
    assert.equal(Number(m[2]), bytes.length);
    // Kniff: Buchstaben plus Leerzeichen plus 1
    assert.equal(bytes.length, m[1].length + 1);
    schluessel.add(text);
    const codes: Record<string, string> = {};
    for (const o of a.optionen.filter((x) => x.id !== a.richtig)) {
      const p = pruefeAufgabe(a, { wahl: o.id });
      assert.equal(p.richtig, false);
      assert.equal(p.fehlercode, o.fehlercode);
      assert.notEqual(fehlerArt(a, p)!.tag, "Antwort falsch");
      codes[o.fehlercode!] = o.text;
    }
    const buchstaben = m[1].replace(/ /g, "").length;
    assert.equal(codes["nur-buchstaben-gezaehlt"], `„${m[1]}“ mit ${buchstaben} Bytes`);
    assert.equal(codes["ziffern-statt-bytes-gezaehlt"], `„${m[1]}“ mit ${2 * bytes.length} Bytes`);
    assert.equal(codes["gross-klein"], `„${m[1][0].toLowerCase() + m[1].slice(1)}“ mit ${bytes.length} Bytes`);
  }
  assert.ok(eineZeile6 > 0, "auch Zeilen mit 6 Bytes");
  assert.ok(schluessel.size >= 30, `Vielfalt ${schluessel.size}`);
});

test("ck3-hex-text-schreiben: Soll sind die Bytes des Textes (Gegenprobe), Zeilenumbruch 0A, Arten", () => {
  const art = [0, 0, 0];
  const schluessel = new Set<string>();
  for (const seed of SEEDS) {
    const a = genT("ck3-hex-text-schreiben", seed);
    const m = /^(Wort|Zeile): (.+)$/.exec(reizT(a))!;
    assert.ok(m, reizT(a));
    const bytes = bytesAus(a.erwartet[0]);
    const text = m[2];
    const mitUmbruch = m[1] === "Zeile";
    art[text.includes(" ") ? 2 : mitUmbruch ? 1 : 0]++;
    assert.deepEqual(bytes, [...text].map(hex).concat(mitUmbruch ? ["0A"] : []));
    if (mitUmbruch) assert.equal(bytes[bytes.length - 1], "0A");
    else assert.ok(!bytes.includes("0A"));
    assert.ok(a.auftrag.includes(`„${text}“`));
    assert.equal(a.eingabe.art, "hex");
    schluessel.add(a.erwartet[0]);
    // mit und ohne Leerzeichen zwischen den Bytes, Kleinbuchstaben und 0x-Präfix sind richtig
    assert.equal(pruefeT(a, bytes.join("")).richtig, true);
    assert.equal(pruefeT(a, bytes.join(" ").toLowerCase()).richtig, true);
  }
  assert.ok(art.every((n) => n > 5), `Arten ${art}`);
  assert.ok(schluessel.size >= 30, `Vielfalt ${schluessel.size}`);
});

test("ck3-hex-text-schreiben: Fehlerkarten", () => {
  const gesehen = new Set<string>();
  const hex2 = (n: number) => n.toString(16).toUpperCase().padStart(2, "0");
  const merke = (a: AufgabeT, eingabe: string, code: string) => {
    const p = pruefeT(a, eingabe);
    assert.equal(p.richtig, false, eingabe);
    assert.equal(p.fehlercode, code, `${reizT(a)} Eingabe ${eingabe}`);
    assert.ok(p.hinweis && p.hinweis.length > 10);
    assert.notEqual(fehlerArt(a, p)!.tag, "Antwort falsch");
    gesehen.add(code);
  };
  for (const seed of SEEDS) {
    const a = genT("ck3-hex-text-schreiben", seed);
    const m = /^(Wort|Zeile): (.+)$/.exec(reizT(a))!;
    const text = m[2];
    const mitUmbruch = m[1] === "Zeile";
    const soll = bytesAus(a.erwartet[0]);
    merke(a, text, "wort-abgeschrieben");
    merke(a, [...text, ...(mitUmbruch ? ["\n"] : [])].map((c) => c.charCodeAt(0)).join(" "), "noch-dezimal");
    if (mitUmbruch) merke(a, soll.slice(0, -1).join(" "), "zeilenumbruch-vergessen");
    if (text.includes(" ")) merke(a, soll.filter((b) => b !== "20").join(" "), "ascii-leerzeichen-vergessen");
    merke(a, soll.concat("41").join(" "), "zahlenanzahl-falsch");
    const j = soll.findIndex((b) => b[0] !== b[1]);
    merke(a, soll.map((b, i) => (i === j ? b[1] + b[0] : b)).join(" "), "hex-ziffern-vertauscht");
    merke(a, soll.map((b, i) => (i === 0 ? hex2(parseInt(b, 16) + 0x20) : b)).join(" "), "gross-klein");
    merke(a, soll.map((b, i) => (i === 1 ? hex2(parseInt(b, 16) + 1) : b)).join(" "), "ascii-nachbar");
    merke(a, soll.map((b, i) => (i === 1 ? "7E" : b)).join(" "), "zeichen-falsch");
  }
  for (const c of ["wort-abgeschrieben", "noch-dezimal", "zeilenumbruch-vergessen", "ascii-leerzeichen-vergessen", "zahlenanzahl-falsch", "hex-ziffern-vertauscht", "gross-klein", "ascii-nachbar", "zeichen-falsch"])
    assert.ok(gesehen.has(c), c);
});

test("Die Hilfe wirft nie und meldet für fremde Übungen nichts", () => {
  for (const id of IDS.filter((i) => ein(i).format === "T"))
    for (const seed of SEEDS.slice(0, 30))
      for (const eingabe of ["", " ", "?", "0x", "ZZ ZZ", "1 2 3", "48  61\n6C", "é", "4B", "😀"]) assert.doesNotThrow(() => pruefeT(genT(id, seed), eingabe), `${id} ${JSON.stringify(eingabe)}`);
  // eine andere Übung mit demselben Aufbau bleibt unberührt
  const fremd = KATALOG.find((e) => e.id === "ck3-ascii-lesen")!.generator(1) as AufgabeT;
  assert.equal(pruefeT(fremd, fremd.erwartet[0]).richtig, true);
});

test("Tafel: asciiHex hat Titel und die Daten", () => {
  assert.ok(TAFEL_TITEL.asciiHex.length > 3);
  assert.equal(ASCII_GROSS_HEX.length, 26);
  assert.equal(ASCII_KLEIN_HEX.length, 26);
  assert.equal(ASCII_GROSS_HEX[0].join(" "), "A 41");
  assert.equal(ASCII_GROSS_HEX[25].join(" "), "Z 5A");
  assert.equal(ASCII_KLEIN_HEX[0].join(" "), "a 61");
  assert.equal(ASCII_KLEIN_HEX[25].join(" "), "z 7A");
  for (const [g, k] of ASCII_GROSS_HEX.map((x, i) => [x, ASCII_KLEIN_HEX[i]] as const)) assert.equal(parseInt(k[1], 16) - parseInt(g[1], 16), 0x20);
  const zeichen = new Map(ASCII_HEX_ZEICHEN.map(([z, h]) => [h, z]));
  for (const h of ["20", "21", "2C", "2D", "2E", "3A", "3F", "0A"]) assert.ok(zeichen.has(h), h);
  assert.equal(zeichen.get("20"), " ");
  assert.equal(zeichen.get("21"), "!");
  assert.equal(zeichen.get("2E"), ".");
  assert.equal(ASCII_HEX_ZEICHEN.length, 8);
  // Die Tafel nennt für jedes Zeichen der Aufgaben das richtige Byte
  for (const [z, h] of ASCII_HEX_ZEICHEN.filter(([z]) => z !== "↵")) assert.equal(h, hex(z));
});
