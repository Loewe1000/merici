// Logik-Test für den Zielschuss-Baustein und die vier Spiele (Zahlenstrahl, Bruch, Winkel, Wurzel).
import test from "node:test";
import assert from "node:assert/strict";
import {
  ABZUG, abstandGerundet, ausschnittVon, muenzen, bewerte, goldPunkte, lupeFalschText, laengsterSatz, MINDEST_PUNKTE, pruefeRunde, rastern, rueckmeldung, rundenPunkte, strahlTipp, winkelAusRichtung, zahlText,
  zielImAusschnitt, zufallsfolge, ZS_RUNDEN, type ZielRunde,
} from "./zielschuss";
import { zahlenstrahlRunden } from "./zahlenstrahl-zielschuss";
import { bruchRunden } from "./bruch-zielschuss";
import { winkelRunden } from "./winkel-schaetzmeister";
import { wurzelRunden } from "./wurzel-zielschuss";
import { ZIELSCHUSS_SPIELE } from "./zielschuss-spiele";

type Erzeuger = (stufe: 1 | 2 | 3, rnd: () => number) => ZielRunde[];
const SPIELE: { name: string; erzeuge: Erzeuger; maxSatz: number }[] = [
  { name: "Zahlenstrahl", erzeuge: zahlenstrahlRunden, maxSatz: 12 },
  { name: "Bruch", erzeuge: bruchRunden, maxSatz: 12 },
  { name: "Winkel", erzeuge: winkelRunden, maxSatz: 12 },
  { name: "Wurzel", erzeuge: wurzelRunden, maxSatz: 16 },
];

for (const spiel of SPIELE) {
  for (const stufe of [1, 2, 3] as const) {
    test(`${spiel.name} Stufe ${stufe}: über 200 Startwerte lösbare, eindeutige Runden`, () => {
      for (let seed = 1; seed <= 250; seed++) {
        const runden = spiel.erzeuge(stufe, zufallsfolge(seed));
        assert.equal(runden.length, ZS_RUNDEN, `Seed ${seed}: Anzahl Runden`);
        const ziele = runden.map((r) => r.ziel);
        assert.equal(new Set(ziele.map((z) => z.toFixed(6))).size, ZS_RUNDEN, `Seed ${seed}: doppeltes Ziel ${ziele}`);
        assert.equal(new Set(runden.map((r) => r.aufgabe)).size, ZS_RUNDEN, `Seed ${seed}: doppelte Aufgabe`);
        for (const r of runden) {
          assert.deepEqual(pruefeRunde(r), [], `Seed ${seed}: ${r.aufgabe}`);
          // volle Punkte sind erreichbar, weit daneben gibt keinen Punkt
          const nah = rastern(r.ziel, r.zoom ? r.zoom.schritt[0] : r.schritt[0]);
          assert.equal(bewerte(r, nah).punkte, 3, `Seed ${seed}: kein Treffer möglich bei ${r.aufgabe}`);
          assert.equal(bewerte(r, r.ziel + (r.spiegel ? -1 : 1) * r.toleranz[2] * 1.5).punkte, 0);
          assert.equal(bewerte(r, r.ziel + (r.spiegel ? -1 : 1) * r.toleranz[1] * 0.9).punkte >= 1, true);
          for (const satz of [r.aufgabe, r.tipp]) assert.ok(laengsterSatz(satz) <= spiel.maxSatz, `Satz zu lang (${laengsterSatz(satz)}): ${satz}`);
          // Rückmeldung nennt Abstand und Tipp und enthält keine Gedankenstriche
          const zeilen = rueckmeldung(r, r.ziel + r.toleranz[1], 1, null);
          assert.ok(zeilen.length >= 3 && zeilen[zeilen.length - 1] === r.tipp);
          assert.ok(!/—| – /.test(zeilen.join(" ")));
        }
      }
    });
  }
}

test("Zahlenstrahl: Stufe 3 hat Zoom, die Ausschnitte der Runden sind verschieden", () => {
  for (let seed = 1; seed <= 50; seed++) {
    const runden = zahlenstrahlRunden(3, zufallsfolge(seed));
    assert.ok(runden.every((r) => r.zoom));
    assert.equal(new Set(runden.map((r) => ausschnittVon(r.ziel, r))).size, ZS_RUNDEN);
  }
});

test("Zahlenstrahl: Rückmeldung wie im Plan (Abstand und Zwischenwerte)", () => {
  const r = zahlenstrahlRunden(1, zufallsfolge(7))[0];
  const zeilen = rueckmeldung({ ...r, ziel: 730_000, tipp: "730\u202f000 liegt zwischen 700\u202f000 und 750\u202f000." }, 742_000, 3, null);
  assert.ok(zeilen.some((z) => z === "Du lagst 12 000 zu weit rechts."));
  assert.ok(zeilen.some((z) => z.includes("zwischen 700 000 und 750 000")));
});

test("Zoom: Ausschnitt, Ziel im Ausschnitt, falscher Ausschnitt wird erklärt", () => {
  const r = { ...zahlenstrahlRunden(3, zufallsfolge(3))[0], ziel: 734_000 };
  assert.equal(ausschnittVon(734_000, r), 700_000);
  assert.equal(ausschnittVon(1_000_000, r), 900_000);
  assert.equal(ausschnittVon(0, r), 0);
  assert.ok(zielImAusschnitt(r, 700_000));
  assert.ok(!zielImAusschnitt(r, 600_000));
  assert.ok(rueckmeldung(r, 698_000, 0, 600_000).some((z) => z.startsWith("Du hast von 600\u202f000 bis 700\u202f000 gezoomt. Richtig war 700\u202f000")));
});

test("Probe falsch kostet 2 Punkte, Kopfzeile passt zu den Punkten", () => {
  const r = wurzelRunden(2, zufallsfolge(4))[0];
  assert.equal(rundenPunkte(3, true), 1);
  assert.equal(ABZUG, 2);
  assert.equal(rundenPunkte(0, true), 0);
  const zeilen = rueckmeldung(r, r.ziel, 1, null, true);
  assert.equal(zeilen[0], "Voll getroffen! 1 Punkt.");
  assert.ok(zeilen.includes("Die Probe war zuerst falsch. Das kostet 2 Punkte."));
});

test("Bewertung: Punkte nach Nähe, genau auf der Grenze zählt noch", () => {
  const r = bruchRunden(1, zufallsfolge(5))[0];
  const [a, b, c] = r.toleranz;
  assert.equal(bewerte(r, r.ziel + a).punkte, 3);
  assert.equal(bewerte(r, r.ziel - b).punkte, 2);
  assert.equal(bewerte(r, r.ziel + c).punkte, 1);
  assert.equal(bewerte(r, r.ziel + c + 0.01).punkte, 0);
});

test("Bruch: Stufe 1 Stammbrüche und Zehntel, Stufe 3 Strahl bis 2 mit Prozent und gemischten Zahlen", () => {
  for (let seed = 1; seed <= 100; seed++) {
    const s1 = bruchRunden(1, zufallsfolge(seed));
    assert.ok(s1.every((r) => r.bis === 1 && r.ziel > 0 && r.ziel < 1));
    assert.ok(s1.some((r) => /^1\/\d+$/.test(r.zielText)) && s1.some((r) => /^\d+\/10$/.test(r.zielText)));
    const s2 = bruchRunden(2, zufallsfolge(seed));
    assert.ok(s2.some((r) => r.zielText.includes(",")) && s2.some((r) => r.zielText.includes("/")));
    const s3 = bruchRunden(3, zufallsfolge(seed));
    assert.ok(s3.every((r) => r.bis === 2 && r.ziel > 0.1 && r.ziel < 2));
    assert.ok(s3.some((r) => r.zielText.includes("%")) && s3.some((r) => r.ziel > 1));
  }
});

test("Wurzel: Ziel ist die Wurzel, Tipp nennt die benachbarten Quadratzahlen", () => {
  for (let seed = 1; seed <= 100; seed++) {
    for (const r of wurzelRunden(1, zufallsfolge(seed))) {
      const n = Number(/\\sqrt\{(\d+)\}/.exec(r.aufgabe)?.[1]);
      assert.ok(Math.abs(r.ziel - Math.sqrt(n)) < 1e-12);
      assert.ok(!Number.isInteger(r.ziel));
      const k = Math.floor(r.ziel);
      assert.ok(r.tipp.includes(`${k}² = ${k * k}`) && r.tipp.includes(`${k + 1}² = ${(k + 1) ** 2}`));
    }
    const s3 = wurzelRunden(3, zufallsfolge(seed));
    assert.ok(s3.every((r) => r.zoom && r.bis === 15));
    assert.ok(s3.some((r) => /[+−]|\\cdot/.test(r.zielText)));
  }
});

test("Wurzel Stufe 1: immer k,5 tippen reicht nie", () => {
  for (let seed = 1; seed <= 500; seed++) {
    const summe = wurzelRunden(1, zufallsfolge(seed)).reduce((s, r) => s + bewerte(r, Math.floor(r.ziel) + 0.5).punkte, 0);
    assert.ok(summe < MINDEST_PUNKTE, `Seed ${seed}: ${summe} Punkte`);
  }
});

test("Winkel: Lage, Hilfslinien nur in Stufe 1, Stufe 3 überstumpf", () => {
  for (let seed = 1; seed <= 100; seed++) {
    assert.ok(winkelRunden(1, zufallsfolge(seed)).every((r) => r.basis === 0 && r.drehsinn === 1 && r.hilfslinien?.length === 2 && r.ziel < 180));
    const s2 = winkelRunden(2, zufallsfolge(seed));
    assert.ok(s2.every((r) => (r.hilfslinien ?? []).length === 0 && r.ziel <= 180));
    const s3 = winkelRunden(3, zufallsfolge(seed));
    assert.ok(s3.every((r) => r.ziel > 185 && r.ziel < 355));
    assert.ok(s3.some((r) => r.aufgabe.includes("Ergänzungswinkel") || r.aufgabe.includes("Minutenzeiger") || r.aufgabe.includes("Vollwinkel") || r.aufgabe.includes("überstumpfen")));
  }
  // Über 100 Seeds kommt auch der Uhrzeigersinn vor
  const dreh = new Set<number>();
  for (let seed = 1; seed <= 100; seed++) for (const r of winkelRunden(2, zufallsfolge(seed))) dreh.add(r.drehsinn ?? 0);
  assert.deepEqual([...dreh].sort(), [-1, 1]);
});

test("Winkel aus Richtung: Quadranten, Drehsinn, Überspringen an 0° und 360°", () => {
  // Scheitelpunkt in der Mitte, dy zeigt nach unten
  assert.equal(Math.round(winkelAusRichtung(10, 0, 0, 1, null)), 0);
  assert.equal(Math.round(winkelAusRichtung(0, -10, 0, 1, null)), 90);
  assert.equal(Math.round(winkelAusRichtung(-10, 0, 0, 1, null)), 180);
  assert.equal(Math.round(winkelAusRichtung(0, 10, 0, 1, null)), 270);
  // im Uhrzeigersinn: nach oben ist 90° im Uhrzeigersinn gegen einen Basisschenkel nach rechts ... = 270 gegen den Uhrzeigersinn
  assert.equal(Math.round(winkelAusRichtung(0, -10, 0, -1, null)), 270);
  // gedrehter fester Schenkel
  assert.equal(Math.round(winkelAusRichtung(0, -10, 45, 1, null)), 45);
  // Ziehen über die 0°-Linie springt nicht auf 359°
  assert.equal(winkelAusRichtung(10, 1, 0, 1, 5), 0);
  assert.equal(winkelAusRichtung(10, -1, 0, 1, 355), 360);
});

test("Texte: Zahlen wie in der App", () => {
  assert.equal(zahlText(1_000_000), "1 000 000");
  assert.equal(zahlText(0.35), "0,35");
  assert.equal(zahlText(6.3246, 2), "6,32");
  assert.equal(zahlText(2500), "2\u202f500");
  assert.equal(zahlText(250), "250");
});

test("Anmeldung: vier Einzelspiele mit drei Stufen und einem Ziel", () => {
  assert.equal(ZIELSCHUSS_SPIELE.length, 4);
  const ids = new Set<string>();
  for (const a of ZIELSCHUSS_SPIELE) {
    assert.ok(a.block.startsWith("spiel-") && a.solo);
    ids.add(a.solo.id);
    assert.deepEqual(Object.keys(a.solo.stufen).sort(), ["1", "2", "3"]);
    assert.ok(a.solo.ziel.includes(String(MINDEST_PUNKTE)));
    for (const t of [a.solo.kurz, a.solo.ziel, ...Object.values(a.solo.stufen)]) assert.ok(!/—| – /.test(t));
  }
  assert.equal(ids.size, 4);
});

test("Winkel bis 180°: Schenkel auf beiden Seiten zählt, Rückmeldung nennt den gebauten Winkel", () => {
  const r = winkelRunden(1, zufallsfolge(9))[0];
  assert.equal(r.spiegel, true);
  assert.equal(bewerte(r, 360 - r.ziel).punkte, 3);
  assert.ok(rueckmeldung(r, 360 - r.ziel, 3, null).some((z) => z.startsWith(`Dein Winkel misst ${r.ziel}°`) || z.includes("fast genau")));
  for (const r3 of winkelRunden(3, zufallsfolge(9))) assert.ok(!r3.spiegel);
  for (let seed = 1; seed <= 100; seed++) for (const x of winkelRunden(2, zufallsfolge(seed))) assert.ok((x.basis ?? 0) % 90 !== 0);
});

test("Wurzel: Stufe 2 und 3 mit Vorfrage (Probe mit k,5) und Zehntel-Tipp", () => {
  for (let seed = 1; seed <= 200; seed++) {
    for (const stufe of [2, 3] as const) {
      for (const r of wurzelRunden(stufe, zufallsfolge(seed))) {
        assert.ok(r.vorfrage && r.zoom);
        const n = Number(/\\sqrt\{(\d+)\}/.exec(r.vorfrage.frage)?.[1]);
        const k = Number(/als (\d+),5/.exec(r.vorfrage.frage)?.[1]);
        assert.equal(r.vorfrage.antwort === "kleiner", Math.sqrt(n) < k + 0.5);
        assert.ok(r.vorfrage.richtig.includes(`${k},5²`) && r.vorfrage.falsch.includes(`${k},5²`));
        assert.ok(/zwischen \d+,\d und \d+,\d\.$/.test(r.tipp));
      }
    }
  }
});

test("Grobtipp wird nicht auf die Ausschnittsgrenze gerastet", () => {
  for (let seed = 1; seed <= 500; seed++) {
    for (const stufe of [2, 3] as const) {
      for (const r of wurzelRunden(stufe, zufallsfolge(seed))) {
        // Ziel liegt mindestens 0,1 neben jeder ganzen Zahl, ein Tipp mit 0,08 Fehler öffnet das richtige Fenster
        for (const d of [-0.08, 0.08]) {
          const tipp = strahlTipp(r.ziel + d, r.schritt[0], r.von, r.bis, true);
          assert.equal(ausschnittVon(tipp, r), ausschnittVon(r.ziel, r), `${r.aufgabe} ${d}`);
        }
      }
    }
  }
  assert.equal(strahlTipp(8.97, 0.1, 0, 10, true), 8.97);
  assert.equal(strahlTipp(8.97, 0.1, 0, 10, false), 9);
});

test("Goldschuss: nur der Volltreffer zählt, dann doppelt; die Kopfzeile sagt das", () => {
  assert.deepEqual([0, 1, 2, 3].map(goldPunkte), [0, 0, 0, 6]);
  const r = bruchRunden(1, zufallsfolge(2))[0];
  assert.equal(rueckmeldung(r, r.ziel, 3, null, false, true)[0], "Goldschuss sitzt! 6 Punkte.");
  assert.equal(rueckmeldung(r, r.ziel + r.toleranz[1], 2, null, false, true)[0], "Goldschuss nicht im Gold. 0 Punkte.");
});

test("Bilder nach dem Schuss: Teile enden beim Ziel, Nachbarn und Quadrate schließen das Ziel ein", () => {
  for (let seed = 1; seed <= 200; seed++) {
    for (const stufe of [1, 2, 3] as const) {
      for (const r of bruchRunden(stufe, zufallsfolge(seed))) {
        const t = r.teilung;
        assert.ok(t);
        const ende = t.von + t.anzahl * t.schritt;
        assert.ok(ende <= r.ziel + 1e-9 && r.ziel - ende < t.schritt - 1e-9, r.aufgabe);
      }
      for (const r of zahlenstrahlRunden(stufe, zufallsfolge(seed))) {
        assert.ok(r.nachbarn && r.nachbarn[0] <= r.ziel && r.ziel <= r.nachbarn[1], r.aufgabe);
      }
      for (const r of wurzelRunden(stufe, zufallsfolge(seed))) {
        const q = r.quadrate;
        assert.ok(q && q.k * q.k < q.n && q.n < (q.k + 1) ** 2);
      }
    }
  }
});

test("Abstand: Bild und Text nennen dieselbe gerundete Zahl", () => {
  for (let seed = 1; seed <= 100; seed++) {
    for (const stufe of [1, 2, 3] as const) {
      for (const r of [...bruchRunden(stufe, zufallsfolge(seed)), ...wurzelRunden(stufe, zufallsfolge(seed))]) {
        for (const tipp of [0.47, 0.5, rastern(r.ziel + 0.345, 0.01)]) {
          const d = abstandGerundet(r, tipp);
          if (d === 0) continue;
          assert.ok(rueckmeldung(r, tipp, 0).some((z) => z.startsWith(`Du lagst ${zahlText(d, r.stellen)} zu weit`)), `${r.aufgabe} ${tipp}`);
        }
      }
    }
  }
});

test("Wurzel: falsche Lupe wird erklärt, Terme enden beim Term", () => {
  for (let seed = 1; seed <= 200; seed++) {
    for (const stufe of [2, 3] as const) {
      for (const r of wurzelRunden(stufe, zufallsfolge(seed))) {
        const richtig = ausschnittVon(r.ziel, r);
        assert.deepEqual(lupeFalschText(r, richtig), []);
        const falsch = richtig >= 1 ? richtig - 1 : richtig + 1;
        const zeilen = lupeFalschText(r, falsch);
        assert.ok(zeilen.length >= 2 && zeilen[0].startsWith("Die Lupe passt nicht."), r.aufgabe);
        const term = r.zielText.split(" ≈")[0];
        // bei reinen Wurzeln stimmt die genannte Probe
        const m = /^(\d+)² = /.exec(zeilen[1]);
        if (m) assert.equal(zeilen[2].includes("mehr"), Number(m[1]) ** 2 > (r.quadrate?.n ?? 0));
        const letzte = r.tipp.split("\n").at(-1) as string;
        if (term !== `√${r.quadrate?.n}`) {
          const g = /liegt zwischen (\d+,\d) und (\d+,\d)\.$/.exec(letzte);
          assert.ok(g && Number(g[1].replace(",", ".")) < r.ziel && r.ziel < Number(g[2].replace(",", ".")), `${r.aufgabe}: ${letzte}`);
        }
      }
    }
  }
  const r = wurzelRunden(2, zufallsfolge(4))[0];
  assert.ok(rueckmeldung(r, r.ziel, 1, null, "lupe").includes("Die erste Lupe passte nicht. Das kostet 2 Punkte."));
});

test("Wurzel: Zündcode hat vier Werte, genau einer ist das Quadrat der Mitte", () => {
  for (let seed = 1; seed <= 200; seed++) {
    for (const stufe of [2, 3] as const) {
      for (const r of wurzelRunden(stufe, zufallsfolge(seed))) {
        const v = r.vorfrage;
        assert.ok(v);
        const k = Number(/Rechne (\d+),5²/.exec(v.code.frage)?.[1]);
        assert.equal(v.code.loesung, zahlText((k + 0.5) ** 2, 2));
        assert.equal(v.code.wahl.length, 4);
        assert.equal(new Set(v.code.wahl).size, 4);
        assert.equal(v.code.wahl.filter((w) => w === v.code.loesung).length, 1);
      }
    }
  }
});

test("Wurzel: mit einem Fehler in jeder Runde wird die Stufe nicht geschafft", () => {
  assert.ok(ZS_RUNDEN * rundenPunkte(3, true) < MINDEST_PUNKTE);
  assert.equal(goldPunkte(rundenPunkte(3, true)), 0);
});

test("Schatzkammer: die letzte Truhe bringt doppeltes Gold", () => {
  assert.deepEqual([0, 1, 2, 3, 6].map((p) => muenzen(p, false)), [0, 20, 50, 100, 200]);
  assert.equal(muenzen(3, true), 200);
});
