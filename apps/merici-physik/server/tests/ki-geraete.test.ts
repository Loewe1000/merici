// Tests: Gerätewissen – Normalisierung, findeGeraet (Synonyme, Tippfehler), pruefeFrage – npx tsx --test server/tests/ki-geraete.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { GERAETE, abstand, findeGeraet, geraetVonKennung, normalisiere, offenerFall, pruefeFrage, wortformen, type Frage } from "../../src/content/physik/geraete-wissen.ts";
import { grammatikFehler } from "./grammatik-helfer.ts";
import { ENERGIEN, isEnergyForm } from "../../src/content/physik/energie.ts";

const ET: Frage = { art: "umwandlung", eingang: "elektrisch", ziel: "thermisch" };

test("Tabelle: mindestens 60 Einträge, eindeutige Kennungen, gültige Energiearten", () => {
  assert.ok(GERAETE.length >= 60, `nur ${GERAETE.length}`);
  assert.equal(new Set(GERAETE.map((g) => g.id)).size, GERAETE.length);
  for (const g of GERAETE) {
    for (const f of [...g.ziel, ...g.umgebung, ...(g.eingang ? [g.eingang] : []), ...(g.speicher ? [g.speicher] : [])]) assert.ok(isEnergyForm(f), `${g.id}: ${f}`);
    if (g.speicher) assert.equal(g.eingang, null);
    else assert.ok(g.eingang, g.id);
    assert.match(g.id, /^[a-z]+(-[a-z]+)*$/);
  }
  const bilder = new Set(GERAETE.map((g) => g.bild).filter(Boolean));
  for (const b of ["foehn", "wasserkocher", "buegeleisen", "mixer", "akkuschrauber", "mikrofon", "pflanze", "gasherd", "heizluefter", "automotor", "turbine", "radio", "fernseher", "elektroauto", "fahrraddynamo", "tuerklingel", "kuehlschrank", "led", "toaster", "taschenlampe", "kurbeltaschenlampe", "kerze-ab", "lautsprecher-ab"]) assert.ok(bilder.has(b), b);
});

test("Tabelle: kein Schlüssel gehört zwei Geräten", () => {
  const gesehen = new Map<string, string>();
  for (const g of GERAETE) {
    for (const t of new Set([g.name, g.id, ...g.varianten])) {
      const k = normalisiere(t);
      const vorher = gesehen.get(k);
      assert.ok(!vorher || vorher === g.id, `${t}: ${vorher} und ${g.id}`);
      gesehen.set(k, g.id);
    }
  }
});

test("Tabelle: Modell der Lehrkraft", () => {
  const d = (id: string) => geraetVonKennung(id)!;
  assert.deepEqual([d("batterie").speicher, d("akku").speicher], ["chemisch", "chemisch"]);
  assert.deepEqual([d("foehn").eingang, d("foehn").ziel], ["elektrisch", ["thermisch", "bewegung"]]);
  assert.deepEqual([d("ventilator").ziel, d("ventilator").umgebung], [["bewegung"], ["thermisch", "schall"]]);
  assert.deepEqual([d("gluehlampe").ziel, d("gluehlampe").umgebung], [["strahlung"], ["thermisch"]]);
  assert.deepEqual([d("pumpe").eingang, d("pumpe").ziel], ["bewegung", ["hoehe"]]);
  for (const id of ["gong", "glocke", "tuerklingel"]) assert.deepEqual(d(id).umgebung, [], id);
});

test("normalisiere: Umlaute, ß, Bindestrich, Leerzeichen, Unicode", () => {
  assert.equal(normalisiere("Föhn"), "foehn");
  assert.equal(normalisiere("  Straßen-Laterne "), "strassenlaterne");
  assert.equal(normalisiere("E-Auto"), normalisiere("e auto"));
  assert.equal(normalisiere("Föhn"), "foehn");
  assert.equal(normalisiere("ＦÖＨＮ"), "foehn");
});

test("findeGeraet: Synonyme und Schreibvarianten", () => {
  const faelle: Array<[string, string]> = [
    ["Föhn", "foehn"], ["Fön", "foehn"], ["foehn", "foehn"], ["fohn", "foehn"], ["Haartrockner", "foehn"], ["haar-trockner", "foehn"],
    ["Glühbirne", "gluehlampe"], ["gluehbirne", "gluehlampe"], ["Gluhbirne", "gluehlampe"], ["E-Auto", "elektroauto"], ["e auto", "elektroauto"],
    ["ein Kühlschrank", "kuehlschrank"], ["Türklingel", "tuerklingel"], ["Turklingel", "tuerklingel"], ["handy", "smartphone"], ["Akku", "akku"],
  ];
  for (const [text, id] of faelle) assert.equal(findeGeraet(text)?.kennung, id, text);
});

test("findeGeraet: Tippfehler nur ab 5 Buchstaben und Abstand 1", () => {
  assert.equal(findeGeraet("Wasserkoher")?.kennung, "wasserkocher");
  assert.equal(findeGeraet("Wasserkoher")?.genau, false);
  assert.equal(findeGeraet("Toastr")?.kennung, "toaster");
  assert.equal(findeGeraet("Mixxer")?.kennung, "mixer");
  assert.equal(findeGeraet("Kuehlschrnk")?.kennung, "kuehlschrank");
  assert.equal(findeGeraet("Wasserkohr"), null, "Abstand 2");
  assert.equal(findeGeraet("Foen")?.kennung, "foehn", "exakte Variante");
  assert.equal(findeGeraet("Akk"), null, "unter 5 Buchstaben keine Toleranz");
  assert.equal(findeGeraet("Gonk"), null);
  assert.equal(findeGeraet("Hundehütte"), null);
  assert.equal(findeGeraet(""), null);
});

test("abstand", () => {
  assert.equal(abstand("kitten", "sitten", 2), 1);
  assert.equal(abstand("abc", "xyz", 2), 3);
});

test("pruefeFrage: richtig", () => {
  const p = pruefeFrage(ET, "foehn");
  assert.equal(p.richtig, true);
  assert.equal(p.text, "Beim Föhn kommt elektrische Energie hinein, erwünscht ist thermische Energie und Bewegungsenergie.");
  assert.equal(pruefeFrage({ art: "umwandlung", eingang: "elektrisch", ziel: "bewegung" }, "foehn").richtig, true);
});

test("pruefeFrage: Nebenprodukt der Glühlampe", () => {
  const p = pruefeFrage(ET, "gluehlampe");
  assert.equal(p.richtig, false);
  assert.equal(p.hart, false);
  assert.equal(p.text, "Bei der Glühlampe strömt thermische Energie an die Umgebung, erwünscht ist dort Strahlungsenergie. Gesucht ist ein Gerät, bei dem die thermische Energie erwünscht ist.");
});

test("pruefeFrage: Ventilator mehrere Nebenprodukte, falscher Eingang, Sonderfall", () => {
  assert.match(pruefeFrage(ET, "ventilator").text, /^Beim Ventilator strömen thermische Energie und Schallenergie an die Umgebung, erwünscht ist dort Bewegungsenergie\./);
  assert.match(pruefeFrage(ET, "gasherd").text, /^Beim Gasherd kommt chemische Energie hinein\. Gesucht ist ein Gerät, bei dem elektrische Energie hineinkommt\.$/);
  assert.match(pruefeFrage(ET, "kuehlschrank").text, /nicht das Ziel/);
});

test("pruefeFrage: Speicher", () => {
  const chem: Frage = { art: "speicher", energie: "chemisch" };
  const elek: Frage = { art: "speicher", energie: "elektrisch" };
  assert.equal(pruefeFrage(chem, "batterie").richtig, true);
  assert.equal(pruefeFrage(chem, "akku").richtig, true);
  const hart = pruefeFrage(elek, "batterie");
  assert.deepEqual([hart.richtig, hart.hart, hart.stolperstein], [false, true, true]);
  assert.match(hart.text, /Bei der Batterie wird chemische Energie gespeichert, keine elektrische Energie\./);
  assert.equal(pruefeFrage(chem, "stausee").richtig, false);
  assert.equal(pruefeFrage(chem, "stausee").hart, false);
  const kein = pruefeFrage(chem, "foehn");
  assert.deepEqual([kein.richtig, kein.hart], [false, true]);
  assert.equal(kein.text, "Der Föhn ist kein Speicher. Er wandelt Energie um.");
});

test("pruefeFrage: Speicher bei der Umwandlungsfrage hart falsch; unbekannte Kennung wirft", () => {
  const p = pruefeFrage(ET, "batterie");
  assert.deepEqual([p.richtig, p.hart], [false, true]);
  assert.throws(() => pruefeFrage(ET, "gibtesnicht"));
});

test("Kindertexte: keine verbotenen Wörter, keine Gedankenstriche", () => {
  const verboten = /Lichtenergie|Lageenergie|Wärmeenergie|Elektroenergie|verbraucht|geht verloren|—| – /;
  const fragen: Frage[] = [ET, { art: "speicher", energie: "chemisch" }, { art: "speicher", energie: "elektrisch" }, { art: "umwandlung", eingang: "bewegung", ziel: "hoehe" }];
  for (const g of GERAETE) for (const f of fragen) assert.doesNotMatch(pruefeFrage(f, g.id).text, verboten, g.id);
  for (const e of Object.values(ENERGIEN)) assert.doesNotMatch(e.name, verboten);
});

test("Drohne, Hauptziele und zweiter Eingang der Pumpe stehen in der Tabelle", () => {
  const d = (id: string) => geraetVonKennung(id)!;
  assert.deepEqual([d("drohne").eingang, d("drohne").ziel], ["elektrisch", ["hoehe"]]);
  assert.equal(pruefeFrage({ art: "umwandlung", eingang: "elektrisch", ziel: "hoehe" }, "drohne").richtig, true);
  assert.deepEqual(["foehn", "waschmaschine", "lagerfeuer"].map((id) => d(id).hauptziel), ["thermisch", "bewegung", "thermisch"]);
  for (const g of GERAETE) if (g.hauptziel) assert.ok(g.ziel.includes(g.hauptziel), g.id);
  assert.deepEqual(d("pumpe").eingangAuch, ["elektrisch"]);
  // Lehrkraft: auch bei der Gerätefrage ist die Pumpe für elektrisch → Höhe richtig und steht in den Lösungen
  assert.equal(pruefeFrage({ art: "umwandlung", eingang: "elektrisch", ziel: "hoehe" }, "pumpe").richtig, true);
  assert.equal(pruefeFrage({ art: "umwandlung", eingang: "bewegung", ziel: "hoehe" }, "pumpe").richtig, true);
  assert.equal(pruefeFrage({ art: "umwandlung", eingang: "thermisch", ziel: "hoehe" }, "pumpe").richtig, false);
});

test("offene Fälle: Kocher, Grill und „Strahler“; Heizstrahler ist entschieden (Wärme und Strahlung)", () => {
  const ES: Frage = { art: "umwandlung", eingang: "elektrisch", ziel: "strahlung" };
  assert.equal(offenerFall("ein Kocher", ET)?.art, "mehrdeutig");
  assert.equal(offenerFall("Strahler", ES)?.art, "mehrdeutig");
  assert.equal(offenerFall("Heizstrahler", ES), null);
  assert.equal(offenerFall("Heizstrahler", ET), null);
  assert.equal(pruefeFrage(ES, "heizstrahler").richtig, true);
  assert.equal(pruefeFrage(ET, "heizstrahler").richtig, true);
  // Taschenlampe: elektrisch (Lampe) und chemisch (Batterie) als Eingang
  assert.equal(pruefeFrage({ art: "umwandlung", eingang: "chemisch", ziel: "strahlung" }, "taschenlampe").richtig, true);
  assert.equal(pruefeFrage(ES, "taschenlampe").richtig, true);
  assert.equal(offenerFall("Wasserkocher", ET), null);
  assert.equal(offenerFall("Heizstrahler", { art: "speicher", energie: "chemisch" }), null);
});

test("Wortformen: Artikel und Fall zum Genus; Rückmeldungen der Gerätefragen für alle Geräte grammatisch richtig", () => {
  assert.deepEqual(wortformen("Mixer", "m"), { nom: "der Mixer", akk: "den Mixer", dat: "dem Mixer", bei: "beim Mixer", von: "vom Mixer", hinein: "in den Mixer", drin: "im Mixer" });
  assert.deepEqual(wortformen("Bohrmaschine", "f"), { nom: "die Bohrmaschine", akk: "die Bohrmaschine", dat: "der Bohrmaschine", bei: "bei der Bohrmaschine", von: "von der Bohrmaschine", hinein: "in die Bohrmaschine", drin: "in der Bohrmaschine" });
  assert.equal(wortformen("Handy", "n").hinein, "in das Handy");
  assert.equal(wortformen("Zack").bei, "bei „Zack“");
  const fragen: Frage[] = [ET, { art: "umwandlung", eingang: "bewegung", ziel: "hoehe" }, { art: "umwandlung", eingang: "elektrisch", ziel: "bewegung" }, { art: "speicher", energie: "chemisch" }, { art: "speicher", energie: "elektrisch" }];
  let n = 0;
  for (const g of GERAETE) for (const f of fragen) { n++; assert.deepEqual(grammatikFehler(pruefeFrage(f, g.id).text, g.name, g.genus), [], `${g.id} ${JSON.stringify(f)}`); }
  assert.ok(n > 300);
  assert.equal(pruefeFrage(ET, "bohrmaschine").text.startsWith("Bei der Bohrmaschine kommt"), false, "Bohrmaschine ist kein Gerät mit elektrisch → thermisch");
  assert.match(pruefeFrage(ET, "bohrmaschine").text, /^Bei der Bohrmaschine strömen thermische Energie und Schallenergie an die Umgebung/);
  assert.match(pruefeFrage(ET, "mixer").text, /^Beim Mixer strömen/);
});
