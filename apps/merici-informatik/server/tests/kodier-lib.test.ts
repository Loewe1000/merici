import test from "node:test";
import assert from "node:assert/strict";
import {
  bits,
  bitsZuZahl,
  divisionsZeilen,
  pruefeRechenweg,
  restZiffern,
  vonBasis,
  zuBasis,
} from "../../src/content/kodier/zahlen.ts";
import { BRAILLE, BUCHSTABEN, MORSE, WINKER, punktNummern, winkerBuchstabe } from "../../src/content/kodier/codes.ts";
import { zufall } from "../../src/content/kodier/zufall.ts";
import type { AufgabeB, AufgabeE, AufgabeF, AufgabeR, AufgabeS, AufgabeT, AufgabeZ } from "../../src/content/kodier/aufgaben.ts";
import { BEISPIEL_GENERATOREN, erzeuge } from "../../src/content/kodier/generatoren.ts";
import { WEITERE_GENERATOREN } from "../../src/content/kodier/weitereGeneratoren.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { hexLesenSoll, pruefeB, pruefeE, pruefeF, pruefeR, pruefeRFarben, pruefeRStellen, pruefeS, pruefeT, pruefeZ } from "../../src/content/kodier/pruefen.ts";

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

test("Zahlensysteme: Umrechnen in beide Richtungen für 0 bis 255", () => {
  for (let n = 0; n <= 255; n++) {
    for (const basis of [2, 8, 10, 16]) assert.equal(vonBasis(zuBasis(n, basis), basis), n, `${n} zur Basis ${basis}`);
    assert.equal(bitsZuZahl(bits(n)), n);
    assert.equal(zuBasis(n, 16, 2).length, 2);
  }
  assert.ok(Number.isNaN(vonBasis("G", 16)));
  assert.ok(Number.isNaN(vonBasis("2", 2)));
  assert.equal(vonBasis(" ff ", 16), 255);
});

test("Divisionsmethode: Reste von unten nach oben ergeben die Zahl im Zielsystem", () => {
  assert.deepEqual(
    divisionsZeilen(13, 2).map((z) => z.rest),
    [1, 0, 1, 1],
  );
  assert.equal(restZiffern(divisionsZeilen(13, 2)), "1101");
  assert.equal(restZiffern(divisionsZeilen(200, 16)), "C8");
  assert.equal(divisionsZeilen(0, 2).length, 1);
  for (let n = 0; n <= 255; n++)
    for (const basis of [2, 16]) {
      const zeilen = divisionsZeilen(n, basis);
      assert.equal(restZiffern(zeilen), zuBasis(n, basis));
      assert.equal(zeilen[zeilen.length - 1].quotient, 0);
      for (let i = 1; i < zeilen.length; i++) assert.equal(zeilen[i].dividend, zeilen[i - 1].quotient);
    }
});

test("Rechenweg prüfen: richtig, falsch, Folgefehler und angefangene Zeilen", () => {
  const richtig = divisionsZeilen(45, 2).map((z) => ({ dividend: String(z.dividend), quotient: String(z.quotient), rest: String(z.rest) }));
  const p = pruefeRechenweg(45, 2, richtig);
  assert.ok(p.fertig);
  assert.deepEqual(new Set(p.status), new Set(["richtig"]));
  const kaputt = richtig.map((z, i) => (i === 2 ? { ...z, rest: z.rest === "0" ? "1" : "0" } : z));
  const k = pruefeRechenweg(45, 2, kaputt);
  assert.equal(k.status[2], "falsch");
  assert.ok(!k.fertig);
  const folge = richtig.map((z, i) => (i === 1 ? { ...z, quotient: "99", rest: "0" } : z));
  assert.equal(pruefeRechenweg(45, 2, folge).status[2], "folgefehler");
  assert.equal(pruefeRechenweg(45, 2, [{ dividend: "45", quotient: "", rest: "" }]).status[0], "leer");
  // leeres Gerüst: der Divisor wird mitgeprüft
  assert.equal(pruefeRechenweg(45, 2, [{ dividend: "45", divisor: "3", quotient: "15", rest: "0" }]).status[0], "falsch");
  assert.equal(pruefeRechenweg(45, 2, [{ dividend: "45", divisor: "2", quotient: "22", rest: "1" }]).status[0], "richtig");
  // nicht fertig, solange der Quotient nicht 0 ist
  assert.ok(!pruefeRechenweg(45, 2, richtig.slice(0, 3)).fertig);
});

test("Zeichentabellen: Einträge sind eindeutig und stimmen mit den Tafeln der Klasse", () => {
  assert.equal(new Set(BUCHSTABEN.map((z) => MORSE[z])).size, 26);
  assert.equal(new Set(BUCHSTABEN.map((z) => BRAILLE[z].join(""))).size, 26);
  assert.equal(new Set(BUCHSTABEN.map((z) => WINKER[z].join(""))).size, 26);
  assert.equal(MORSE.S, "...");
  assert.equal(MORSE.O, "---");
  assert.deepEqual(punktNummern(BRAILLE.A), [1]);
  assert.deepEqual(punktNummern(BRAILLE.B), [1, 2]);
  assert.deepEqual(punktNummern(BRAILLE.W), [2, 4, 5, 6]);
  assert.deepEqual(WINKER.R, [2, 2]);
  assert.equal(winkerBuchstabe(1, 0), "A");
  assert.equal(winkerBuchstabe(4, 2), "J");
  assert.equal(winkerBuchstabe(7, 7), undefined);
});

test("Zufall: gleicher Seed, gleiche Folge; mischen verliert nichts", () => {
  const a = zufall(42);
  const b = zufall(42);
  assert.deepEqual([a.next(), a.next(), a.int(1, 6)], [b.next(), b.next(), b.int(1, 6)]);
  const liste = [1, 2, 3, 4, 5, 6, 7];
  assert.deepEqual([...zufall(7).mischen(liste)].sort(), liste);
  for (let i = 0; i < 1000; i++) {
    const w = zufall(i + 1).int(3, 5);
    assert.ok(w >= 3 && w <= 5);
  }
});

test("Jede Aufgabe: gleicher Seed, gleiche Aufgabe; drei verschiedene Tipps; Texte ohne „Falsch“", () => {
  for (const f of Object.keys(BEISPIEL_GENERATOREN) as (keyof typeof BEISPIEL_GENERATOREN)[])
    for (const seed of SEEDS) {
      const a = erzeuge(f, seed);
      assert.deepEqual(erzeuge(f, seed), a, `${f} ${seed} ist nicht reproduzierbar`);
      assert.equal(new Set(a.tipps).size, 3, `${f} ${seed}: Tipps gleich`);
      assert.ok(a.tipps.every((t) => t.length > 10));
      assert.ok(a.auftrag.length > 20 && a.erklaerung.length > 20);
      assert.ok(!/Falsch/.test(JSON.stringify([a.titel, a.auftrag, a.tipps, a.erklaerung])));
    }
});

test("Weitere Aufgabentypen: reproduzierbar, lösbar, ohne Programmieren", () => {
  const ids = new Set<string>();
  for (const g of WEITERE_GENERATOREN) {
    assert.ok(!ids.has(g.id), `doppelte Kennung ${g.id}`);
    ids.add(g.id);
    assert.notEqual(g.format, "P", "Die neue Welle übt Kodierungen, nicht Programmieren");
    for (const seed of SEEDS) {
      const a = g.generator(seed);
      assert.equal(a.id, g.id);
      assert.equal(a.format, g.format);
      assert.deepEqual(g.generator(seed), a, `${g.id} ${seed} ist nicht reproduzierbar`);
      assert.equal(new Set(a.tipps).size, 3, `${g.id} ${seed}: Tipps gleich`);
      assert.ok(!/Falsch/.test(JSON.stringify([a.titel, a.auftrag, a.tipps, a.erklaerung])));
      if (a.format === "T") {
        assert.ok(a.erwartet.length > 0);
        assert.ok(pruefeT(a, a.erwartet[0]).richtig, `${g.id} ${seed}: erwartete Antwort wird nicht erkannt`);
        assert.ok(!pruefeT(a, a.erwartet[0] + "X").richtig, `${g.id} ${seed}: falsche Antwort gilt als richtig`);
      } else if (a.format === "S") {
        // Unbekannte Kodierungen (CK1, CK2) bieten fünf Wörter an: Raten lohnt weniger
        const anzahl = /^ck[12]-/.test(a.id) ? 5 : 4;
        assert.equal(a.optionen.length, anzahl);
        assert.equal(new Set(a.optionen.map((o) => o.id)).size, anzahl);
        assert.equal(new Set(a.optionen.map((o) => o.text)).size, anzahl);
        assert.ok(a.optionen.some((o) => o.id === a.richtig));
        assert.ok(pruefeS(a, a.richtig).richtig);
        for (const o of a.optionen.filter((x) => x.id !== a.richtig))
          assert.ok(!pruefeS(a, o.id).richtig, `${g.id} ${seed}: ${o.id} gilt als richtig`);
      } else if (a.format === "Z") {
        assert.ok(a.links.length >= 4);
        assert.equal(new Set(a.links.map((k) => JSON.stringify(k.anzeige))).size, a.links.length);
        assert.equal(new Set(a.rechts.map((k) => JSON.stringify(k.anzeige))).size, a.rechts.length);
        assert.ok(pruefeZ(a, a.loesung).richtig);
        const [x, y] = Object.keys(a.loesung);
        const vertauscht = { ...a.loesung, [x]: a.loesung[y], [y]: a.loesung[x] };
        assert.ok(!pruefeZ(a, vertauscht).richtig);
      } else if (a.format === "B") {
        assert.ok(a.teile.some((t) => typeof t !== "string"));
        assert.ok(pruefeB(a, a.loesung).richtig);
        assert.equal(pruefeB(a, []).fehlercode, "unvollstaendig");
      }
    }
  }
  assert.deepEqual(
    [...new Set(WEITERE_GENERATOREN.map((g) => g.kompetenz))].sort(),
    ["BI1", "BI2", "BI3", "BK1", "BK2", "BK3", "CK1", "CK2", "HX1", "HX2", "RG1", "RG2", "RG3", "ZC1", "ZC2"],
  );
});

test("CK1-Codebuch: Die linke Spalte verrät das Wort nicht", () => {
  const g = WEITERE_GENERATOREN.find((item) => item.id === "ck1-codebuch-lesen")!;
  for (const seed of SEEDS) {
    const a = g.generator(seed) as AufgabeT;
    const text = a.reiz.flatMap((teil) => (teil.art === "text" ? [teil.text] : [])).join("\n");
    const buch = text.split("\n").find((zeile) => zeile.startsWith("Codebuch: "))!.slice("Codebuch: ".length);
    const linkeSpalte = buch.split(" · ").map((paar) => paar.split("→")[0]).join("");
    assert.notEqual(linkeSpalte, a.erwartet[0], `Seed ${seed}: Codebuch steht in Wortreihenfolge`);
  }
});

test("Runde 2: Morse-Optionen, Trennungen und sichtbare Lichtsummen", () => {
  const morseWahl = WEITERE_GENERATOREN.find((item) => item.id === "zc1-morse-waehlen")!;
  for (const seed of SEEDS) {
    const a = morseWahl.generator(seed) as AufgabeS;
    const gruppen = a.optionen.map((o) => o.text.trim().split(/\s+/).length);
    assert.equal(new Set(gruppen).size, 1, `Seed ${seed}: Morseoptionen haben verschiedene Gruppenzahlen`);
  }
  const morseSchreiben = WEITERE_GENERATOREN.find((item) => item.id === "zc1-morse-schreiben")!;
  for (const seed of SEEDS) {
    const a = morseSchreiben.generator(seed) as AufgabeT;
    assert.ok(pruefeT(a, a.erwartet[0]).richtig);
    assert.equal(pruefeT(a, a.erwartet[0].replace(/\s+/g, "")).fehlercode, "trennung-fehlt", `Seed ${seed}`);
    assert.ok(!a.erklaerung.endsWith("..`") && !a.erklaerung.endsWith("....`"), `Seed ${seed}: Satzpunkt am Morsezeichen`);
  }
  const helligkeit = WEITERE_GENERATOREN.find((item) => item.id === "rg2-helligkeit-ordnen")!;
  for (const seed of SEEDS) {
    const a = helligkeit.generator(seed) as AufgabeZ;
    // Rechts stehen die vier Plätze der Lichtsumme (kleinste bis größte), nicht die Summen selbst: Das Kind rechnet und ordnet.
    const plaetze = a.rechts.map((r) => (r.anzeige.art === "text" ? r.anzeige.text : ""));
    assert.ok(plaetze.every((t) => /Lichtsumme$/.test(t)), `Seed ${seed}: rechte Karten müssen Plätze der Lichtsumme zeigen`);
    assert.equal(new Set(plaetze).size, 4);
    const summe = (rgb: readonly number[]) => rgb[0] + rgb[1] + rgb[2];
    const links = a.links.map((l) => (l.anzeige.art === "farbe" ? summe(l.anzeige.rgb) : NaN));
    assert.equal(new Set(links).size, 4, `Seed ${seed}: Lichtsummen müssen verschieden sein`);
  }
});

test("Katalog: 119 Einträge (114 Karten- und Gerätformate, 5 Programme), nach Kompetenzen vollständig und lösbar", () => {
  // die ursprünglichen Kodierungen (ohne `ort`); die neuen Kapitel prüft kodier-bausteine.test.ts und die Tests über alle Übungen
  const KODIERUNGEN = KATALOG.filter((e) => !e.ort);
  assert.equal(KODIERUNGEN.length, 119);
  assert.equal(new Set(KODIERUNGEN.map((e) => e.id)).size, 119);
  const geplant: Record<string, string[]> = {
    ZC1: ["E", "E", "E", "E", "E", "E", "T", "F", "S", "S", "S"],
    ZC3: ["B", "E", "Z", "S", "T"],
    ZC2: ["T", "T", "T", "T", "T", "F", "F", "S", "Z", "S", "Z", "Z", "T", "F", "S", "S"],
    BI1: ["E", "T", "R", "S"],
    BI2: ["E", "R", "F", "T", "P"],
    BI3: ["S", "Z", "T", "B"],
    BI4: ["B", "T", "T", "B", "S", "F", "E"],
    HX1: ["Z", "E", "R", "T", "B", "S", "T", "E"],
    HX2: ["R", "T", "F", "P"],
    HX3: ["R", "T", "F"],
    RG1: ["E", "E", "S", "Z", "T", "B", "Z", "T"],
    RG2: ["S", "Z", "T", "B"],
    RG3: ["T", "S", "S", "R", "R", "E", "B", "Z", "T"],
    CK1: ["T", "T", "F", "S", "Z", "P"],
    CK2: ["T", "T", "F", "S", "P"],
    CK3: ["T", "T", "T", "S", "T", "S", "T"],
    CK4: ["P", "T", "S"],
    BK1: ["E", "T", "S", "F"],
    BK2: ["E", "T", "B"],
    BK3: ["B", "S", "T"],
  };
  for (const [kompetenz, formate] of Object.entries(geplant)) {
    const vorhanden = KODIERUNGEN.filter((e) => e.kompetenz === kompetenz).map((e) => e.format).sort();
    assert.deepEqual(vorhanden, [...formate].sort(), kompetenz);
  }

  for (const eintrag of KODIERUNGEN) {
    for (const seed of SEEDS.slice(0, 40)) {
      const a = eintrag.generator(seed);
      assert.equal(a.id, eintrag.id);
      assert.equal(a.format, eintrag.format);
      assert.equal(a.kompetenz, eintrag.kompetenz);
      assert.equal(a.station, eintrag.station);
      assert.equal(new Set(a.tipps).size, 3, `${a.id}: Tipps gleich`);
      if (a.format === "T") {
        assert.ok(pruefeT(a, a.erwartet[0]).richtig, a.id);
      } else if (a.format === "S") {
        assert.ok(pruefeS(a, a.richtig).richtig, a.id);
        assert.equal(new Set(a.optionen.map((o) => o.text)).size, /^ck[12]-/.test(a.id) ? 5 : 4, a.id);
      } else if (a.format === "Z") {
        assert.ok(pruefeZ(a, a.loesung).richtig, a.id);
      } else if (a.format === "B") {
        assert.ok(pruefeB(a, a.loesung).richtig, a.id);
      } else if (a.format === "E") {
        if (a.zielPaare || a.zielCodes || a.zielZellen || a.geraet === "raster") {
          continue; // Mehrzeichen- und Pixelraster-Aufgaben prüfen kodier-mehrzeichen-neu.test.ts und kodier-bild-neu.test.ts
        }
        const antwort =
          a.geraet === "schalter"
            ? (a.zielBits ?? zuBasis(a.ziel!, 2, a.stellen!)).split("").map(Number)
            : a.geraet === "lampen"
              ? a.zielRgb!.map((w) => (w > 0 ? 1 : 0))
              : a.geraet === "farbe"
              ? a.zielRgb!
              : a.geraet === "morse"
                ? a.zielCode!
                : a.geraet === "braille"
                  ? a.zielPunkte!
                  : a.zielPaar!;
        assert.ok(pruefeE(a, antwort, a.geraet === "schalter" ? String(a.ziel) : undefined).richtig, a.id);
      } else if (a.format === "P") {
        assert.ok(a.starter.length > 0 && a.loesung.length > a.starter.length, a.id);
      } else if (a.format === "F") {
        assert.ok(pruefeF(a, a.fehlerIndex).richtig, a.id);
      } else if (a.format === "R") {
        if (a.art === "stellen" && a.modus === "lesen" && a.basis === 16) {
          assert.ok(pruefeRStellen(a, hexLesenSoll(a.zahl!).map(String), String(a.zahl)).richtig, a.id);
        } else if (a.art === "stellen") {
          const zahl = a.zahl!;
          const stellen = a.stellen ?? 8;
          const bin = zuBasis(zahl, 2, 8);
          const werte =
            a.basis === 16
              ? [bin.slice(0, 4), bin.slice(4)]
              : bin
                  .slice(0, stellen)
                  .split("")
                  .map((b, i) => (b === "1" ? String(2 ** (stellen - 1 - i)) : "0"));
          assert.ok(pruefeRStellen(a, werte, a.summe ? String(a.zahl) : "").richtig, a.id);
        } else if (a.art === "farben") {
          const rgb = a.rgb!;
          const hex = `#${rgb.map((w) => zuBasis(w, 16, 2)).join("")}`;
          assert.ok(pruefeRFarben(a, [{ zeilenFertig: true }, { zeilenFertig: true }, { zeilenFertig: true }], hex).richtig, a.id);
        } else {
          assert.ok(pruefeR(a, zuBasis(a.zahl!, a.basis!, a.basis === 16 ? 2 : 0), true).richtig, a.id);
        }
      }
    }
  }
});

test("Z: Zuordnung ist eindeutig lösbar, die Rückmeldung nennt die Zahl richtiger Paare", () => {
  for (const seed of SEEDS) {
    const a = erzeuge("Z", seed) as AufgabeZ;
    assert.equal(a.links.length, 5);
    assert.equal(new Set(a.links.map((k) => JSON.stringify(k.anzeige))).size, 5);
    assert.equal(new Set(Object.values(a.loesung)).size, 5);
    // Alle Wörter sind gleich lang und beginnen gleich: Zählen und der erste Buchstabe helfen nicht.
    const woerter = a.rechts.flatMap((k) => (k.anzeige.art === "text" ? [k.anzeige.text] : []));
    assert.equal(woerter.length, 5);
    assert.equal(new Set(woerter.map((w) => w.length)).size, 1);
    assert.equal(new Set(woerter.map((w) => w[0])).size, 1);
    assert.equal(a.tafelOffen, true);
    assert.ok(pruefeZ(a, a.loesung).richtig);
    const [x, y] = Object.keys(a.loesung);
    const vertauscht = { ...a.loesung, [x]: a.loesung[y], [y]: a.loesung[x] };
    assert.ok(!pruefeZ(a, vertauscht).richtig);
    assert.equal(pruefeZ(a, {}).fehlercode, "unvollstaendig");
    // Es gibt nur zwei Versuche: Schon die erste Rückmeldung nennt die Zahl der richtigen Paare und passt zur Tafel.
    assert.match(pruefeZ(a, vertauscht, 0).hinweis ?? "", /^3 von 5 Zuordnungen stimmen\. .*Tafel/);
    assert.match(pruefeZ(a, vertauscht, 2).hinweis ?? "", /^3 von 5 Zuordnungen stimmen/);
  }
});

test("E: Zielzahl 20 bis 250, Lösung stimmt, jede andere Zahl nicht, Hinweis nennt die erste Abweichung", () => {
  for (const seed of SEEDS) {
    const a = erzeuge("E", seed) as AufgabeE;
    assert.equal(a.kompetenz, "BI2");
    assert.equal(a.geraet, "schalter");
    const ziel = a.ziel!;
    assert.ok(ziel >= 20 && ziel <= 250);
    assert.ok(pruefeE(a, bits(ziel)).richtig);
    for (const falsch of [ziel - 1, ziel + 1, 0, 255]) {
      if (falsch === ziel) continue;
      const p = pruefeE(a, bits(falsch));
      assert.ok(!p.richtig);
      assert.match(p.fehlercode ?? "", /^bit-(fehlt|zu-viel)-(oben|mitte|unten)$/);
      assert.match(p.hinweis ?? "", /stimmen die ersten \d+ Schalter|Schon der linke Schalter|Der linke Schalter stimmt/);
    }
    assert.match(a.erklaerung, /Binärzahl/);
  }
});

test("T: Wort wird mit Winkerfiguren gezeigt und genau so erkannt", () => {
  for (const seed of SEEDS) {
    const a = erzeuge("T", seed) as AufgabeT;
    const reiz = a.reiz[0];
    assert.equal(reiz.art, "winker");
    if (reiz.art !== "winker") continue;
    const wort = reiz.folge.map(([l, r]) => winkerBuchstabe(l, r)).join("");
    assert.equal(wort, a.erwartet[0]);
    assert.equal(a.tafelOffen, true);
    assert.ok(pruefeT(a, ` ${wort.toLowerCase()} `).richtig);
    assert.equal(pruefeT(a, wort + "X").fehlercode, "laenge-falsch");
    assert.equal(pruefeT(a, "").fehlercode, "leer");
    assert.equal(pruefeT(a, wort.replace(/.$/, wort.endsWith("Q") ? "R" : "Q")).fehlercode, "zeichen-falsch");
  }
});

test("F: Genau eine Stelle ist falsch (eine Zeile oder das Ergebnis), alle anderen stimmen", () => {
  const arten = new Set<string>();
  for (const seed of SEEDS) {
    const a = erzeuge("F", seed) as AufgabeF;
    assert.equal(a.art, "division");
    const zahl = a.zahl!;
    const basis = a.basis!;
    const zeilen = a.zeilen!;
    arten.add(a.fehlerCode);
    const richtigeZeilen = divisionsZeilen(zahl, basis);
    const falsch = zeilen.flatMap((z, i) => (Math.floor(z.dividend / z.divisor) === z.quotient && z.dividend % z.divisor === z.rest ? [] : [i]));
    // Gleich viele Zeilen wie die richtige Rechnung: Die Zeilenzahl verrät den Fehler nicht.
    assert.equal(zeilen.length, richtigeZeilen.length);
    for (let i = 1; i < zeilen.length; i++) assert.equal(zeilen[i].dividend, zeilen[i - 1].quotient);
    if (a.fehlerCode === "reste-falsch-gelesen") {
      assert.deepEqual(falsch, [], `Seed ${seed}`);
      assert.equal(a.fehlerIndex, zeilen.length);
      assert.equal(a.ergebnis, [...restZiffern(richtigeZeilen)].reverse().join(""));
      assert.notEqual(a.ergebnis, restZiffern(richtigeZeilen));
    } else if (a.fehlerCode === "letzter-rest-vergessen") {
      assert.deepEqual(falsch, [], `Seed ${seed}`);
      assert.equal(a.fehlerIndex, zeilen.length);
      assert.equal(a.ergebnis, restZiffern(richtigeZeilen).slice(1));
    } else {
      assert.deepEqual(falsch, [a.fehlerIndex], `Seed ${seed}`);
      assert.ok(a.fehlerIndex >= 0 && a.fehlerIndex < zeilen.length);
      // Das Ergebnis passt zur gezeigten Tabelle (aus den gezeigten Resten gebildet): nur die Zeile mit der misslungenen Probe ist falsch
      assert.equal(a.ergebnis, restZiffern(zeilen));
      assert.match(a.erklaerung, /Probe zeigt/);
    }
    assert.ok(pruefeF(a, a.fehlerIndex).richtig);
    const daneben = a.fehlerIndex === 0 ? 1 : 0;
    // Der Fehlercode nennt die übersehene Fehlerart der Aufgabe (für die Auswertung der Lehrkraft)
    assert.equal(pruefeF(a, daneben).fehlercode, `uebersehen-${a.fehlerCode}`);
    assert.equal(pruefeF(a, undefined).fehlercode, "keine-auswahl");
  }
  assert.deepEqual([...arten].sort(), ["letzter-rest-vergessen", "quotient-falsch", "reste-falsch-gelesen", "rest-falsch"].sort());
});

test("S: Genau eine Farbe passt, die anderen sind deutlich anders", () => {
  for (const seed of SEEDS) {
    const a = erzeuge("S", seed) as AufgabeS;
    assert.equal(a.optionen.length, 4);
    // Der Tipp nennt nie „der größte Wert ist …“: bei Grau gibt es keinen, und die Mischung entscheidet.
    assert.ok(!a.tipps.some((t) => /größte Wert ist/.test(t)));
    assert.equal(new Set(a.optionen.map((o) => o.text)).size, 4);
    assert.ok(a.optionen.some((o) => o.id === a.richtig));
    assert.ok(pruefeS(a, a.richtig).richtig);
    for (const o of a.optionen.filter((x) => x.id !== a.richtig)) assert.equal(pruefeS(a, o.id).fehlercode, "farbe-falsch");
    const ziel = a.optionen.find((o) => o.id === a.richtig)!;
    if (ziel.anzeige.art !== "farbe") throw new Error("Farbe erwartet");
    const zielRgb = ziel.anzeige.rgb;
    assert.equal(a.reiz.art === "text" && a.reiz.text, zielRgb.join(", "));
    for (const o of a.optionen.filter((x) => x.id !== a.richtig)) {
      if (o.anzeige.art !== "farbe") continue;
      const d = Math.hypot(...o.anzeige.rgb.map((w, i) => w - zielRgb[i]!));
      assert.ok(d >= 120, `zu ähnlich: ${o.text}`);
    }
  }
});

test("R: Das Ergebnis hat bei Basis 16 zwei Stellen; falsch gelesene Reste und fehlende Null werden erkannt", () => {
  for (const seed of SEEDS) {
    const a = erzeuge("R", seed) as AufgabeR;
    assert.equal(a.art, "division");
    // Hilfe wechselt mit dem Seed: Quotient mit −/+ einstellen oder tippen, Dividenden bei "halb" selbst eintragen
    assert.ok(a.quotientModus === "stellen" || a.quotientModus === "eingabe");
    assert.ok(a.huelle === "voll" || a.huelle === "halb");
    const zahl = a.zahl!;
    const soll = zuBasis(zahl, 16, 2);
    assert.ok(pruefeR(a, soll, true).richtig);
    assert.ok(pruefeR(a, ` ${soll.toLowerCase()}`, true).richtig);
    assert.equal(pruefeR(a, soll, false).fehlercode, "zeilen-offen");
    if (zahl < 16) {
      // 0A und A sind derselbe Wert, aber ein Farbwert hat zwei Stellen: Die Null wird verlangt.
      assert.equal(pruefeR(a, zuBasis(zahl, 16), true).fehlercode, "stelle-fehlt");
    } else assert.ok(pruefeR(a, zuBasis(zahl, 16), true).richtig);
    const umgekehrt = [...soll].reverse().join("");
    if (umgekehrt !== soll) assert.equal(pruefeR(a, umgekehrt, true).fehlercode, "reste-umgekehrt");
    assert.equal(pruefeR(a, "ZZ", true).richtig, false);
  }
});

test("Rechenweg: Rest als Ziffer, Buchstabe oder Zahl 10 bis 15; alles andere ist falsch", () => {
  const z = (rest: string) => pruefeRechenweg(200, 16, [{ dividend: "200", quotient: "12", rest }]).status[0];
  assert.equal(z("8"), "richtig");
  assert.equal(pruefeRechenweg(10, 16, [{ dividend: "10", quotient: "0", rest: "A" }]).status[0], "richtig");
  assert.equal(pruefeRechenweg(10, 16, [{ dividend: "10", quotient: "0", rest: "10" }]).status[0], "richtig");
  assert.equal(pruefeRechenweg(10, 16, [{ dividend: "10", quotient: "0", rest: "AB" }]).status[0], "falsch");
  assert.equal(pruefeRechenweg(10, 16, [{ dividend: "10", quotient: "0", rest: "1A" }]).status[0], "falsch");
  assert.equal(pruefeRechenweg(10, 16, [{ dividend: "10", quotient: "0", rest: "16" }]).status[0], "falsch");
});

test("B: Die Lösung steht in der Wortliste, jede falsche Lücke wird erkannt und genannt", () => {
  const vorlagen = new Set<string>();
  const kompetenzen = new Set<string>();
  for (const seed of SEEDS) {
    const a = erzeuge("B", seed) as AufgabeB;
    vorlagen.add(a.id);
    kompetenzen.add(a.kompetenz);
    assert.equal(a.teile.filter((t) => typeof t !== "string").length, a.loesung.length);
    for (const w of a.loesung) assert.ok(a.wortliste.includes(w), `${w} fehlt in der Wortliste`);
    assert.ok(pruefeB(a, a.loesung).richtig);
    assert.equal(pruefeB(a, []).fehlercode, "unvollstaendig");
    a.loesung.forEach((w, i) => {
      const andere = a.wortliste.find((x) => x !== w)!;
      const antwort = [...a.loesung];
      antwort[i] = andere;
      const p = pruefeB(a, antwort);
      assert.equal(p.fehlercode, "luecke-falsch");
      assert.ok((p.hinweis ?? "").includes(`Lücke ${i + 1} passt noch nicht`));
    });
    // Die Bühne verrät keine gesuchten Zahlen: Mit Namen zeigt die Farbfläche nur den Namen.
    if (a.buehne.art === "farbe") assert.ok(!a.loesung.includes("255") || a.buehne.name !== undefined);
  }
  // BI3 steht nicht mehr in der allgemeinen Vorlagenliste (eigener Generator bi3Luecken im Katalog).
  assert.equal(vorlagen.size, 6);
  assert.deepEqual([...kompetenzen].sort(), ["HX2", "RG1", "RG2", "RG3"]);
});

