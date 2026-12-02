// Codieren statt decodieren (ck1-codebuch-schreiben, ck2-zahlen-schreiben) und ASCII (ck3-ascii-lesen)
// npx tsx --test server/tests/kodier-codebuch-neu.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { kodierAbschnitt } from "../../src/content/kodier/defs.ts";
import type { AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { pruefeAufgabe } from "../../src/content/kodier/diagnose.ts";
import { liesCodebuch } from "../../src/content/kodier/unbekannteHilfen.ts";
import { ASCII_TAFEL, asciiNummer } from "../../src/content/kodier/tafeln.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";

const SEEDS = Array.from({ length: 120 }, (_, i) => i * 7 + 1);
const ein = (id: string) => KATALOG.find((e) => e.id === id)!;
const gen = (id: string, seed: number) => ein(id).generator(seed) as AufgabeT;
const pruefe = (a: AufgabeT, text: string) => pruefeAufgabe(a, { text });
const reizText = (a: AufgabeT) => (a.reiz[0].art === "text" ? a.reiz[0].text : "");
const IDS = ["ck1-codebuch-schreiben", "ck2-zahlen-schreiben", "ck3-ascii-lesen"];

test("Einträge: Format T, Kompetenz, Unterkapitel, Reihenfolge", () => {
  assert.deepEqual(IDS.map((id) => [ein(id).format, ein(id).kompetenz]), [["T", "CK1"], ["T", "CK2"], ["T", "CK3"]]);
  assert.equal(kodierAbschnitt(ein("ck1-codebuch-schreiben")), "Unbekannte Kodierungen anwenden");
  assert.equal(kodierAbschnitt(ein("ck2-zahlen-schreiben")), "Unbekannte Kodierungen anwenden");
  assert.equal(kodierAbschnitt(ein("ck3-ascii-lesen")), "ASCII");
  assert.equal(ein("ck1-codebuch-schreiben").reihenfolge, 5.5);
  assert.equal(ein("ck2-zahlen-schreiben").reihenfolge, 5.5);
});

test("Alle Aufgaben: Lösung richtig, wiederholbar, keine undefined-Felder, keine Gedankenstriche, kein Verschlüsseln", () => {
  for (const id of IDS)
    for (const seed of SEEDS) {
      const a = gen(id, seed);
      assert.deepEqual(a, gen(id, seed));
      assert.equal(pruefe(a, a.erwartet[0]).richtig, true, `${id} ${seed} ${a.erwartet[0]}`);
      assert.equal(a.tipps.length, 3);
      for (const [k, v] of Object.entries(a)) assert.notEqual(v, undefined, k);
      const alles = [a.auftrag, ...(a.regel?.schritte ?? []), ...a.tipps, a.erklaerung, a.hinweis ?? ""].join(" ");
      assert.ok(!/[—–]| – /.test(alles), `Gedankenstrich ${id}`);
      assert.ok(!/geheim|verschlüssel|Chiffre/i.test(alles), `Verschlüsselung ${id}`);
    }
});

test("ck1-codebuch-schreiben: Wort im Reiz, Code ist die Abbildung, nie auf sich selbst, Vielfalt", () => {
  const woerter = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("ck1-codebuch-schreiben", seed);
    const buch = liesCodebuch(reizText(a))!;
    assert.ok(buch.wort && !buch.code);
    woerter.add(buch.wort!);
    const map = new Map(buch.eintraege);
    assert.equal([...buch.wort!].map((b) => map.get(b)).join(""), a.erwartet[0]);
    for (const [k, c] of buch.eintraege) assert.notEqual(k, c);
    assert.equal(new Set(buch.eintraege.map(([, c]) => c)).size, buch.eintraege.length);
    assert.equal(a.tafel, undefined);
  }
  assert.ok(woerter.size >= 30);
});

test("ck1-codebuch-schreiben: typische Fehler", () => {
  let verkehrt = 0, nachbar = 0;
  for (const seed of SEEDS) {
    const a = gen("ck1-codebuch-schreiben", seed);
    const buch = liesCodebuch(reizText(a))!;
    const wort = buch.wort!;
    assert.equal(pruefe(a, wort).fehlercode, "wort-abgeschrieben");
    assert.equal(pruefe(a, "").fehlercode, "leer");
    assert.equal(pruefe(a, a.erwartet[0] + "Q").fehlercode, "laenge-falsch");
    // Gegenrichtung
    const inv = new Map(buch.eintraege.map(([k, c]) => [c, k]));
    const gefunden = [...wort].filter((b) => inv.has(b)).length;
    const rueck = [...wort].map((b, i) => inv.get(b) ?? (a.erwartet[0][i] === "X" ? "Y" : "X")).join("");
    const treffer = [...rueck].filter((c, i) => c === a.erwartet[0][i]).length;
    if (gefunden >= 2 && gefunden > treffer && rueck !== wort) {
      assert.equal(pruefe(a, rueck).fehlercode, "richtung-verkehrt", `${seed}`);
      verkehrt++;
    }
    // Nachbarspalte
    const idx = buch.eintraege.findIndex(([k]) => k === wort[0]);
    const nb = buch.eintraege[idx + 1]?.[1] ?? buch.eintraege[idx - 1]?.[1];
    const falsch = nb + a.erwartet[0].slice(1);
    if (nb && a.erwartet[0].length > 1 && falsch !== wort) {
      assert.equal(pruefe(a, falsch).fehlercode, "nachbarspalte");
      nachbar++;
    }
    const fa = pruefe(a, falsch);
    assert.ok(fehlerArt(a, fa), "Stichwort");
    assert.ok(fa.hinweis && !/[—–]/.test(fa.hinweis));
  }
  assert.ok(verkehrt >= 3 && nachbar >= 40, `${verkehrt} ${nachbar}`);
});

test("ck2-zahlen-schreiben: Format im Auftrag, hohe Buchstaben, beide Varianten", () => {
  const arten = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("ck2-zahlen-schreiben", seed);
    const wort = /^Wort: (\S+)$/.exec(reizText(a))![1];
    assert.ok([...wort].some((b) => b.charCodeAt(0) - 64 >= 14), wort);
    const paare = a.regel!.schritte.join(" ").includes("zwei Stellen");
    arten.add(paare ? "paare" : "strich");
    const soll = [...wort].map((b) => b.charCodeAt(0) - 64);
    assert.equal(a.erwartet[0], paare ? soll.map((n) => String(n).padStart(2, "0")).join("") : soll.join("-"));
  }
  assert.deepEqual([...arten].sort(), ["paare", "strich"]);
});

test("ck2-zahlen-schreiben: typische Fehler", () => {
  const codes = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("ck2-zahlen-schreiben", seed);
    const wort = /^Wort: (\S+)$/.exec(reizText(a))![1];
    const paare = a.regel!.schritte.join(" ").includes("zwei Stellen");
    const n = [...wort].map((b) => b.charCodeAt(0) - 64);
    const fmt = (zahlen: number[], trenner: string, zwei: boolean) => zahlen.map((x) => (zwei ? String(x).padStart(2, "0") : String(x))).join(trenner);
    // Trennung falsch
    const ohneStrich = paare ? fmt(n, "-", true) : fmt(n, " ", false);
    assert.equal(pruefe(a, ohneStrich).fehlercode, "trennung-falsch", ohneStrich);
    // Einstellig bei Paaren, Nullen bei Strich
    if (paare && n.some((x) => x < 10)) assert.equal(pruefe(a, fmt(n, "", false)).fehlercode, "zahlenformat-falsch");
    if (!paare && n.some((x) => x < 10)) assert.equal(pruefe(a, fmt(n, "-", true)).fehlercode, "zahlenformat-falsch");
    // Ab null
    const abNull = n.map((x) => x - 1);
    if (!paare) assert.equal(pruefe(a, fmt(abNull, "-", false)).fehlercode, "ab-null");
    // Verzählt
    const verz = [...n];
    verz[verz.length - 1] += 1;
    assert.equal(pruefe(a, paare ? fmt(verz, "", true) : fmt(verz, "-", false)).fehlercode, "verzaehlt");
    // Anzahl
    assert.equal(pruefe(a, paare ? fmt(n.slice(1), "", true) : fmt(n.slice(1), "-", false)).fehlercode, "zahlenanzahl-falsch");
    // Anderer Strich ist richtig
    if (!paare) assert.equal(pruefe(a, fmt(n, " – ", false)).richtig, true);
    // Buchstabennummer falsch
    const weit = [...n];
    weit[0] = (weit[0] % 26) + 3;
    const p = pruefe(a, paare ? fmt(weit, "", true) : fmt(weit, "-", false));
    assert.equal(p.richtig, false);
    codes.add(String(p.fehlercode));
    assert.ok(fehlerArt(a, p));
    for (const c of ["trennung-falsch", "ab-null", "verzaehlt", "zahlenanzahl-falsch", "zahlenformat-falsch"]) assert.ok(fehlerArt(a, { richtig: false, fehlercode: c }), c);
  }
  assert.ok(codes.has("buchstabenzahl-falsch"));
});

test("ck3-ascii-lesen: Nummern aus der Tafel, Tafel offen, drei Arten, Vielfalt", () => {
  const arten = new Set<string>();
  const woerter = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("ck3-ascii-lesen", seed);
    assert.equal(a.tafel, "ascii");
    assert.equal(a.tafelOffen, true);
    const nummern = /^Nummern: ([\d ]+)$/.exec(reizText(a))![1].split(" ").map(Number);
    const antwort = a.erwartet[0];
    assert.deepEqual(nummern, [...antwort].map(asciiNummer));
    for (const nr of nummern) assert.ok(ASCII_TAFEL.some(([, x]) => x === nr), String(nr));
    woerter.add(antwort);
    if (!antwort.includes(" ")) arten.add("wort");
    else if (/\d$/.test(antwort)) {
      arten.add("ziffern");
      assert.ok(/^[A-Z]+ [1-9]{1,2}$/.test(antwort), antwort);
    } else {
      arten.add("zwei");
      assert.ok(/^[A-Z]{3,4} [A-Z]{3,4}$/.test(antwort), antwort);
    }
  }
  assert.deepEqual([...arten].sort(), ["wort", "zwei", "ziffern"].sort());
  assert.ok(woerter.size >= 40);
});

test("ck3-ascii-lesen: Leerzeichen zählt, Groß-/Kleinschreibung nicht", () => {
  let mit = 0;
  for (const seed of SEEDS) {
    const a = gen("ck3-ascii-lesen", seed);
    const antwort = a.erwartet[0];
    assert.equal(pruefe(a, antwort.toLowerCase()).richtig, true);
    assert.equal(pruefe(a, ` ${antwort.replace(" ", "   ")} `).richtig, true);
    if (antwort.includes(" ")) {
      mit++;
      const p = pruefe(a, antwort.replace(" ", ""));
      assert.equal(p.fehlercode, "ascii-leerzeichen-vergessen");
      assert.ok(fehlerArt(a, p));
    }
  }
  assert.ok(mit > 30);
});

test("ck3-ascii-lesen: typische Fehler", () => {
  const gesehen = new Set<string>();
  for (const seed of SEEDS) {
    const a = gen("ck3-ascii-lesen", seed);
    const antwort = a.erwartet[0];
    const nummern = [...antwort].map(asciiNummer);
    const hat = (p: { fehlercode?: string }, c: string) => assert.equal(p.fehlercode, c, `${seed} ${antwort}`);
    hat(pruefe(a, nummern.join(" ")), "nummern-abgeschrieben");
    hat(pruefe(a, nummern.join("")), "nummern-abgeschrieben");
    // Nachbarzeichen: erstes Zeichen eines Buchstabens um eins in der Tafel verschoben (nur Buchstaben, kein Z, keine Ziffern am Rand)
    const buchstabe = antwort[0];
    const nachbar = buchstabe === "Z" ? "Y" : String.fromCharCode(buchstabe.charCodeAt(0) + 1);
    const pn = pruefe(a, nachbar + antwort.slice(1));
    hat(pn, "ascii-nachbar");
    gesehen.add("ascii-nachbar");
    // Ziffer statt Buchstabe
    const pz = pruefe(a, "7" + antwort.slice(1));
    hat(pz, "ascii-ziffer-statt-buchstabe");
    if (/\d$/.test(antwort) && antwort.includes(" ")) {
      // Nummer der Ziffer getippt
      const num = asciiNummer(antwort[antwort.length - 1]);
      hat(pruefe(a, antwort.slice(0, antwort.indexOf(" ") + 1) + num), "ascii-nummer-statt-zeichen");
      // Buchstabe statt Ziffer
      hat(pruefe(a, antwort.slice(0, -1) + "X"), "ascii-buchstabe-statt-ziffer");
      gesehen.add("ziffern");
    }
    if (antwort.includes(" ") && !/\d$/.test(antwort)) {
      // 32 als Zahl getippt
      hat(pruefe(a, antwort.replace(" ", "32")), "ascii-nummer-statt-zeichen");
      gesehen.add("32");
    }
    // zu kurz
    hat(pruefe(a, antwort.slice(0, 2)), antwort.includes(" ") ? "ascii-leerzeichen-vergessen" : "laenge-falsch");
    for (const c of ["nummern-abgeschrieben", "ascii-nachbar", "ascii-leerzeichen-vergessen", "ascii-nummer-statt-zeichen", "ascii-ziffer-statt-buchstabe", "ascii-buchstabe-statt-ziffer", "laenge-falsch"])
      assert.ok(fehlerArt(a, { richtig: false, fehlercode: c }), c);
  }
  assert.ok(gesehen.has("ziffern") && gesehen.has("32"));
});
