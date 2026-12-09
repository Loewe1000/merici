// Tests: Tonleiter-Treppe (Regeln, Tasten, Rückmeldungen, Detektiv, Nebel, Riegel, Rundenlängen, Raten).
import test from "node:test";
import assert from "node:assert/strict";
import { DUR_SCHRITTE, TONARTEN, durTonleiter } from "@schule/noten/src/tonleiter";
import { midi, type Stamm } from "@schule/noten/src/tonhoehe";
import { zufall } from "../content/musik/zufall";
import {
  BLOCK_ID, FEHLER_GRENZE, MELDUNG_MIN, NEBEL_FRIST, NEBEL_MAX_PUNKTE, NEBEL_RUECK, SPIEL_ID, TONLEITER_TREPPE, TREPPEN_TONARTEN,
  bauFertig, bauStart, bauWahl, detFertig, detFreieTasten, detKorrekturen, detStart, detTippe, detWahl, fehlerText, flaggeVerdient,
  freieTasten, geschafft, hoehenSichtbar, karteNamen, karteText, loesungText, meldungHaelt, nameVon, nebelAnteil, nebelNeu, nebelTick,
  nebelZurueck, neueRunde, optionenFuer, riegelKarte, riegelKarten, riegelStart, simuliere, steckPruefen, steckVersuch, tastenText,
  treppeBauen, type SpielerTyp, type Stufe,
} from "./tonleiter-treppe";

const STUFEN: Stufe[] = [1, 2, 3];
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);
const KEIN_STRICH = /—| – |undefined|NaN|"/;

test("Anmeldung: Ids und Texte, drei Stufen, keine Gedankenstriche", () => {
  assert.equal(TONLEITER_TREPPE.block, BLOCK_ID);
  assert.equal(TONLEITER_TREPPE.solo?.id, SPIEL_ID);
  const info = TONLEITER_TREPPE.solo!;
  for (const text of [info.titel, info.kurz, info.ziel, info.anleitung ?? "", info.stufen[1], info.stufen[2], info.stufen[3]]) {
    assert.ok(text.length > 0);
    assert.ok(!KEIN_STRICH.test(text), `unsauberer Text: ${text}`);
  }
});

test("Optionen: nie fes, ces, eis, his; für f, c, e, h zwei Tasten, sonst drei; Reihenfolge b, ohne, Kreuz", () => {
  const zwei: Stamm[] = ["f", "c", "e", "h"];
  for (const s of ["c", "d", "e", "f", "g", "a", "h"] as Stamm[]) {
    const o = optionenFuer(s);
    assert.equal(o.length, zwei.includes(s) ? 2 : 3, s);
    assert.deepEqual(o, [...o].sort((a, b) => a - b));
    for (const vz of o) assert.ok(!["fes", "ces", "eis", "his"].includes(nameVon(s, vz)));
  }
});

test("Jede Stufe jeder Tonart hat genau eine richtige Option, gleich durTonleiter, Schrittfolge 2, 2, 1, 2, 2, 2, 1", () => {
  assert.deepEqual([...DUR_SCHRITTE], [2, 2, 1, 2, 2, 2, 1]);
  for (const t of TONARTEN) {
    const treppe = treppeBauen(t, { modus: "bauen", hilfe: "immer" });
    const soll = durTonleiter(t.grundton, 4);
    for (let i = 1; i <= 7; i++) {
      const o = optionenFuer(treppe.toene[i].stamm);
      const passend = o.filter((vz) => midi({ ...treppe.toene[i], vz }) - midi(treppe.toene[i - 1]) === DUR_SCHRITTE[i - 1]);
      assert.equal(passend.length, 1, `${t.name} Stufe ${i + 1}`);
      assert.equal(passend[0], soll[i].vz);
      assert.equal(treppe.toene[i].vz, soll[i].vz);
      assert.equal(treppe.hoehen[i - 1], DUR_SCHRITTE[i - 1]);
    }
  }
});

test("Tastenbeschriftung: Buchstabe mit Symbol, deutscher Name darunter, nie „b“ allein für den Buchstaben b", () => {
  assert.deepEqual(tastenText("h", -1), { gross: "h♭", klein: "(b)", lesen: "h b, auf Deutsch b" });
  assert.equal(tastenText("e", -1).gross, "e♭");
  assert.equal(tastenText("e", -1).klein, "(es)");
  assert.equal(tastenText("a", -1).klein, "(as)");
  assert.equal(tastenText("f", 1).gross, "f♯");
  assert.equal(tastenText("f", 1).klein, "(fis)");
  assert.equal(tastenText("h", 0).gross, "h");
  assert.equal(tastenText("h", 0).klein, "");
  for (const s of ["c", "d", "e", "f", "g", "a", "h"] as Stamm[]) for (const vz of optionenFuer(s)) {
    const t = tastenText(s, vz);
    assert.ok(t.gross.startsWith(s));
    if (vz !== 0) assert.ok(/[♭♯]/.test(t.gross), `${s}${vz}: Symbol`);
    assert.ok(!/(^| )b$/.test(t.gross), "kein einzelnes b als Tastenname");
    assert.ok(!KEIN_STRICH.test(t.lesen + t.klein));
  }
});

test("Runden: Pools, Anzahl, Modus, je Treppe drei Tasten an mindestens drei Stufen (200 Seeds je Stufe)", () => {
  for (const stufe of STUFEN) for (const seed of SEEDS) {
    const runde = neueRunde(stufe, seed);
    assert.equal(runde.length, 4);
    for (const t of runde) {
      const drei = t.toene.slice(1).filter((x) => optionenFuer(x.stamm).length === 3).length;
      assert.ok(drei >= 3, `${t.tonart.name}: ${drei} Stufen mit drei Tasten`);
    }
    const namen = runde.map((t) => t.tonart.name);
    assert.equal(new Set(namen).size, 4, "verschiedene Tonarten");
    if (stufe === 1) {
      assert.equal(namen[0], "C-Dur");
      assert.equal(runde[0].modus, "probe");
      assert.equal(runde[0].zaehlt, false);
      for (const t of runde.slice(1)) {
        assert.ok(TREPPEN_TONARTEN.stufe1.includes(t.tonart.name as never));
        assert.equal(t.modus, "bauen");
        assert.equal(t.hilfe, "immer");
        assert.equal(t.riegel, null);
        assert.equal(t.nebelFrist, null);
        assert.equal(t.zaehlt, true);
      }
    } else {
      assert.ok(namen.some((n) => TREPPEN_TONARTEN.schwer.includes(n as never)), "A-Dur oder Es-Dur dabei");
      for (const n of namen) assert.ok(TREPPEN_TONARTEN.stufe23.includes(n as never));
      assert.deepEqual(runde.map((t) => t.modus), ["bauen", "detektiv", "bauen", "detektiv"]);
      for (const t of runde) {
        if (t.modus === "bauen") {
          assert.equal(t.nebelFrist, NEBEL_FRIST[stufe]);
          assert.equal(t.riegel, stufe === 2 ? "karten" : "stecken");
          assert.equal(t.hilfe, stufe === 2 ? "nachFehler" : "nie");
        } else {
          assert.equal(t.nebelFrist, null);
          assert.equal(t.riegel, null);
          assert.equal(t.falsch.length, stufe === 2 ? 1 : 2);
        }
      }
    }
  }
});

test("Runden sind deterministisch und der Seed ändert sie", () => {
  assert.deepEqual(neueRunde(2, 5).map((t) => t.tonart.name), neueRunde(2, 5).map((t) => t.tonart.name));
  const verschieden = new Set(SEEDS.map((s) => neueRunde(3, s).map((t) => t.tonart.name).join()));
  assert.ok(verschieden.size > 10);
});

test("Detektiv: nie Grundton oder Oktave, nie benachbart, falsche Namen sind echte Tasten, Korrektur per Brute-Force eindeutig", () => {
  for (const stufe of [2, 3] as Stufe[]) for (const seed of SEEDS) {
    for (const t of neueRunde(stufe, seed).filter((x) => x.modus === "detektiv")) {
      assert.equal(t.falsch.length, stufe === 2 ? 1 : 2);
      for (const i of t.falsch) {
        assert.ok(i >= 1 && i <= 6, "nie Grundton oder Oktave");
        assert.notEqual(t.angezeigt[i], t.toene[i].vz);
        assert.ok(optionenFuer(t.toene[i].stamm).includes(t.angezeigt[i]));
      }
      if (t.falsch.length === 2) assert.ok(t.falsch[1] - t.falsch[0] >= 2, "nicht benachbart");
      assert.equal(t.angezeigt[0], t.toene[0].vz);
      assert.equal(t.angezeigt[7], t.toene[7].vz);
      const korrekturen = detKorrekturen(t);
      assert.equal(korrekturen.length, 1, `${t.tonart.name}: genau eine Korrektur gleicher Größe`);
      assert.deepEqual(korrekturen[0].map((k) => k.index).sort(), t.falsch);
      for (const k of korrekturen[0]) assert.equal(k.vz, t.toene[k.index].vz);
    }
  }
});

test("Detektiv: Antippen ohne Wackeln, Fehltipp kostet einen Fehler, Korrektur setzt die Stufe", () => {
  const t = neueRunde(2, 4).find((x) => x.modus === "detektiv")!;
  const f = t.falsch[0];
  let z = detStart(t);
  assert.deepEqual(z.angezeigt, t.angezeigt, "vor dem Tippen bleibt alles, wie es ist");
  // Grundton antippen: kein Fehler
  let r = detTippe(t, z, 0);
  assert.equal(r.ergebnis.fehler, 0);
  // eine richtige Stufe tippen
  const richtigeStufe = [1, 2, 3, 4, 5, 6].find((i) => i !== f && Math.abs(i - f) > 1)!;
  r = detTippe(t, z, richtigeStufe);
  assert.equal(r.ergebnis.art, "stimmt");
  assert.equal(r.ergebnis.fehler, 1);
  assert.ok(r.ergebnis.meldung && /stimmt/.test(r.ergebnis.meldung));
  z = r.zustand;
  assert.equal(detTippe(t, z, richtigeStufe).ergebnis.fehler, 0, "dieselbe Stufe zählt nicht doppelt");
  // Nachbar der falschen Stufe: Hinweis auf die Nachbarschaft
  const nachbar = f > 1 ? f - 1 : f + 1;
  const n = detTippe(t, z, nachbar);
  assert.equal(n.ergebnis.fehler, 2, "der zweite Fehltipp zählt doppelt");
  assert.ok(/doppelt/.test(n.ergebnis.meldung!));
  assert.ok(/daneben/.test(n.ergebnis.meldung!));
  z = n.zustand;
  // falsche Stufe: Auswahl, dann richtiges Vorzeichen
  r = detTippe(t, z, f);
  assert.equal(r.ergebnis.art, "gewaehlt");
  z = r.zustand;
  const richtig = t.toene[f].vz;
  const falscheTaste = detFreieTasten(t, z).find((vz) => vz !== richtig);
  if (falscheTaste !== undefined) {
    const w = detWahl(t, z, falscheTaste);
    assert.equal(w.ergebnis.fehler, 1);
    z = w.zustand;
    if (w.ergebnis.art === "gesetzt") assert.ok(detFertig(z));
    else {
      z = detWahl(t, z, richtig).zustand;
      assert.ok(detFertig(z));
    }
  } else {
    z = detWahl(t, z, richtig).zustand;
    assert.ok(detFertig(z));
  }
  assert.equal(z.angezeigt[f], richtig);
});

test("Fehlertexte: bei zwei Tasten sofort mit Lösung, bei drei Tasten nie in der ersten Meldung; Singular und Plural stimmen", () => {
  for (const t of TONARTEN) {
    const treppe = treppeBauen(t, { modus: "bauen", hilfe: "immer" });
    for (let i = 1; i <= 7; i++) {
      const richtig = treppe.toene[i];
      const optionen = optionenFuer(richtig.stamm);
      for (const vz of optionen.filter((x) => x !== richtig.vz)) {
        const erste = fehlerText(treppe, i, vz, optionen.length === 2);
        const mit = fehlerText(treppe, i, vz, true);
        const loesung = nameVon(richtig.stamm, richtig.vz);
        assert.ok(!KEIN_STRICH.test(erste + mit), erste);
        assert.ok(!/1 Halbtöne|[2-9] Halbton( |\.)/.test(erste + mit), erste);
        if (optionen.length === 2) assert.ok(erste.includes(`Hier passt ${loesung}`), `${t.name} ${i}: ${erste}`);
        else {
          assert.ok(!erste.includes("Hier passt"), erste);
          assert.ok(!new RegExp(`(^|[^a-zäöü])${loesung}([^a-zäöü]|$)`).test(erste.replace(nameVon(treppe.toene[i - 1].stamm, treppe.toene[i - 1].vz), "")), `${erste} verrät ${loesung}`);
          assert.ok(mit.includes(`Hier passt ${loesung}`));
        }
        assert.ok(/Halbton|Ganzton|genauso hoch/.test(erste));
      }
    }
  }
  // Beispiel aus dem Plan: cis nach h (C-Dur, letzter Schritt)
  const c = treppeBauen(TONARTEN.find((x) => x.name === "C-Dur")!, { modus: "bauen", hilfe: "immer" });
  assert.equal(fehlerText(c, 7, 1, false), "cis ist 2 Halbtöne über h. Die Treppe braucht hier einen Halbton.");
});

test("Natürliche Halbtöne: bei e nach f und h nach c steht der Hinweis", () => {
  const f = treppeBauen(TONARTEN.find((x) => x.name === "F-Dur")!, { modus: "bauen", hilfe: "immer" });
  const text = fehlerText(f, 3, 0, true);
  assert.ok(text.includes("Hier passt"), text);
  const c = treppeBauen(TONARTEN.find((x) => x.name === "C-Dur")!, { modus: "bauen", hilfe: "immer" });
  assert.ok(fehlerText(c, 3, 1, true).includes("e nach f und h nach c sind von Natur aus Halbtöne"));
  assert.ok(fehlerText(c, 7, 1, true).includes("e nach f und h nach c sind von Natur aus Halbtöne"));
  assert.ok(!fehlerText(c, 1, 1, true).includes("von Natur aus"));
  const d = treppeBauen(TONARTEN.find((x) => x.name === "D-Dur")!, { modus: "bauen", hilfe: "immer" });
  assert.ok(!fehlerText(d, 2, 0, true).includes("von Natur aus"), "e nach fis ist ein Ganzton, kein natürlicher Halbton");
});

test("Bauen: richtige Taste setzt, falsche bricht nur die gewählte Stufe weg, richtige Stufen bleiben, Fehler zählen", () => {
  const t = treppeBauen(TONARTEN.find((x) => x.name === "G-Dur")!, { modus: "bauen", hilfe: "immer" });
  let z = bauStart();
  // Stufe 2 von G-Dur: a (drei Tasten)
  assert.equal(freieTasten(t, z).length, 3);
  let r = bauWahl(t, z, 1);
  assert.equal(r.ergebnis.art, "falsch");
  assert.equal(r.ergebnis.fehler, 1);
  assert.equal(r.zustand.schritt, 1, "die Stufe wird nicht gesetzt");
  assert.deepEqual(freieTasten(t, r.zustand), [-1, 0]);
  assert.equal(bauWahl(t, r.zustand, 1).ergebnis.art, "ignoriert", "die weggebrochene Taste gilt nicht noch einmal");
  z = r.zustand;
  r = bauWahl(t, z, -1);
  assert.equal(r.ergebnis.art, "gesetzt", "zweiter Fehler an derselben Stufe: die Stufe wird gesetzt");
  assert.equal(r.zustand.schritt, 2);
  assert.equal(r.zustand.fehler, 2);
  assert.ok(r.ergebnis.meldung!.includes("Hier passt a"));
  // zwei Tasten: h-Stufe (Index 2): falsch -> sofort gesetzt mit Lösung
  z = bauWahl(t, bauStart(), 0).zustand;
  assert.equal(z.schritt, 2);
  const zwei = bauWahl(t, z, 1);
  assert.equal(zwei.ergebnis.art, "ignoriert", "his gibt es nicht");
  const zwei2 = bauWahl(t, z, -1);
  assert.equal(zwei2.ergebnis.art, "gesetzt", "zwei Tasten: nach dem Fehler bleibt nur die richtige, sie wird gesetzt");
  assert.ok(!bauFertig(z));
  // ganze Treppe fehlerfrei
  let y = bauStart();
  for (let i = 1; i <= 7; i++) y = bauWahl(t, y, t.toene[i].vz).zustand;
  assert.ok(bauFertig(y));
  assert.equal(y.fehler, 0);
  assert.ok(flaggeVerdient(y.fehler, 0));
  assert.ok(!flaggeVerdient(1, 0));
  assert.ok(!flaggeVerdient(0, 1));
});

test("Stufenhöhen: Stufe 1 immer, Stufe 2 erst nach einem Fehler, Stufe 3 beim Bauen nie, beim Detektiv immer", () => {
  const t = TONARTEN[1];
  assert.ok(hoehenSichtbar(treppeBauen(t, { modus: "bauen", hilfe: "immer" }), 0));
  const s2 = treppeBauen(t, { modus: "bauen", hilfe: "nachFehler" });
  assert.ok(!hoehenSichtbar(s2, 0));
  assert.ok(hoehenSichtbar(s2, 1));
  const s3 = treppeBauen(t, { modus: "bauen", hilfe: "nie" });
  assert.ok(!hoehenSichtbar(s3, 0) && !hoehenSichtbar(s3, 5));
  assert.ok(hoehenSichtbar(treppeBauen(t, { modus: "detektiv", hilfe: "nie" }), 0));
});

test("Nebel: weicht pro fehlerfreier Stufe 8 Sekunden zurück, bricht nie ab, kostet höchstens zwei Punkte, steht bei Meldung", () => {
  assert.equal(NEBEL_RUECK, 8);
  let n = nebelNeu(90);
  n = nebelTick(n, 50).nebel;
  assert.equal(n.verbraucht, 50);
  n = nebelZurueck(n);
  assert.equal(n.verbraucht, 42);
  assert.equal(nebelZurueck(nebelNeu(90)).verbraucht, 0);
  // erster Punkt
  let r = nebelTick(n, 60);
  assert.ok(r.punkt);
  assert.equal(r.nebel.punkte, 1);
  assert.equal(r.nebel.verbraucht, 45, "weicht auf die Hälfte zurück");
  // zweiter Punkt
  r = nebelTick(r.nebel, 60);
  assert.ok(r.punkt);
  assert.equal(r.nebel.punkte, NEBEL_MAX_PUNKTE);
  // danach kein Punkt mehr, egal wie lange
  let m = r.nebel;
  for (let i = 0; i < 100; i++) {
    const x = nebelTick(m, 30);
    assert.ok(!x.punkt);
    m = x.nebel;
  }
  assert.equal(m.punkte, 2);
  assert.ok(nebelAnteil(m) <= 1 && nebelAnteil(m) >= 0);
  // Meldung hält die Uhr an
  for (const s of STUFEN) {
    assert.ok(meldungHaelt(s, 0));
    assert.ok(meldungHaelt(s, MELDUNG_MIN[s] - 0.1));
    assert.ok(!meldungHaelt(s, MELDUNG_MIN[s]));
  }
  assert.equal(MELDUNG_MIN[1], 4);
  assert.equal(MELDUNG_MIN[2], 4);
  assert.equal(MELDUNG_MIN[3], 2.5);
  assert.deepEqual([NEBEL_FRIST[1], NEBEL_FRIST[2], NEBEL_FRIST[3]], [null, 90, 80]);
});

test("Vorzeichen-Riegel (Karten): genau eine richtige Karte, vier verschiedene, Kategorien getrennt, Texte stimmen", () => {
  const mit = TONARTEN.filter((t) => t.art !== "keine");
  for (const t of mit) for (const seed of SEEDS) {
    const karten = riegelKarten(t, zufall(seed));
    assert.equal(karten.length, 4);
    assert.equal(karten.filter((k) => k.kategorie === "richtig").length, 1);
    const schluessel = karten.map((k) => `${k.art}:${k.staemme.join("")}`);
    assert.equal(new Set(schluessel).size, 4, `${t.name}: vier verschiedene Karten`);
    const richtig = karten.find((k) => k.kategorie === "richtig")!;
    assert.deepEqual(richtig.staemme, [...t.vorzeichen]);
    assert.equal(richtig.art, t.art);
    const kategorien = new Set(karten.map((k) => k.kategorie));
    assert.ok(kategorien.has("anzahl") || kategorien.has("art"), "eine Karte weicht in Anzahl oder Art ab");
    assert.ok(kategorien.has("ton"), "mindestens eine falsche Karte hat gleiche Art und Anzahl, aber andere Buchstaben");
    assert.ok(t.vorzeichen.length === 1 ? karten.filter((k) => k.kategorie === "ton").length === 2 : kategorien.has("reihenfolge"));
    // ohne Fachwissen lassen sich über Art und Anzahl höchstens zwei Karten aussortieren, mindestens drei bleiben übrig
    const musterGleich = karten.filter((k) => k.art === t.art && k.staemme.length === t.vorzeichen.length);
    assert.ok(musterGleich.length >= 3, `${t.name}: nur ${musterGleich.length} Karten mit gleichem Muster`);
    for (const k of karten.filter((x) => x.kategorie !== "richtig")) {
      const text = karteText(t, k);
      assert.ok(text.length > 10 && !KEIN_STRICH.test(text), text);
      if (k.kategorie === "anzahl") assert.notEqual(k.staemme.length, t.vorzeichen.length);
      if (k.kategorie === "art") assert.notEqual(k.art, t.art);
      if (k.kategorie === "reihenfolge") assert.deepEqual([...k.staemme].sort(), [...t.vorzeichen].sort());
      if (k.kategorie === "ton") {
        assert.equal(k.art, t.art);
        assert.equal(k.staemme.length, t.vorzeichen.length);
        assert.ok(k.staemme.some((s) => !t.vorzeichen.includes(s)));
      }
    }
  }
  const a = TONARTEN.find((t) => t.name === "A-Dur")!;
  assert.equal(karteText(a, { art: "kreuz", staemme: ["f", "c", "g", "d"], kategorie: "anzahl" }), "Das sind vier Kreuze, A-Dur hat aber drei Kreuze.");
  assert.equal(loesungText(a), "A-Dur hat drei Kreuze: fis, cis und gis.");
  assert.equal(loesungText(TONARTEN.find((t) => t.name === "B-Dur")!), "B-Dur hat zwei b: b und es.");
  assert.equal(loesungText(TONARTEN.find((t) => t.name === "F-Dur")!), "F-Dur hat ein b: b.");
  assert.deepEqual(karteNamen({ art: "b", staemme: ["h", "e"] }), ["b", "es"]);
});

test("Riegel: falsche Karte kostet einen Fehler und ist weg, richtige beendet; Stecken: Art, Anzahl, Reihenfolge getrennt, zweiter Versuch nennt die Lösung", () => {
  const d = TONARTEN.find((t) => t.name === "D-Dur")!;
  const karten = riegelKarten(d, zufall(1));
  let z = riegelStart();
  const falsch = karten.findIndex((k) => k.kategorie !== "richtig");
  let r = riegelKarte(d, karten, z, falsch);
  assert.equal(r.fehler, 1);
  assert.ok(r.meldung);
  z = r.zustand;
  assert.equal(riegelKarte(d, karten, z, falsch).fehler, 0, "dieselbe Karte nicht noch einmal");
  r = riegelKarte(d, karten, z, karten.findIndex((k) => k.kategorie === "richtig"));
  assert.ok(r.richtig && r.zustand.fertig);

  assert.equal(steckPruefen(d, "kreuz", ["f", "c"]).ok, true);
  assert.equal(steckPruefen(d, "b", ["f", "c"]).kategorie, "art");
  assert.equal(steckPruefen(d, "kreuz", ["f", "c", "g"]).kategorie, "anzahl");
  assert.equal(steckPruefen(d, "kreuz", []).kategorie, "anzahl");
  assert.equal(steckPruefen(d, "kreuz", ["c", "f"]).kategorie, "reihenfolge");
  assert.equal(steckPruefen(d, "kreuz", ["f", "g"]).kategorie, "reihenfolge");
  assert.equal(steckPruefen(d, "kreuz", ["f", "c", "g"]).meldung, "Das sind drei Kreuze, D-Dur hat aber zwei Kreuze.");
  const eins = steckVersuch(d, "kreuz", ["c", "f"], 0);
  assert.deepEqual([eins.ok, eins.fertig, eins.fehler], [false, false, 1]);
  assert.ok(!eins.meldung!.includes("fis, cis") && !eins.meldung!.includes("D-Dur hat zwei"));
  const zwei = steckVersuch(d, "kreuz", ["c", "f"], 1);
  assert.deepEqual([zwei.ok, zwei.fertig, zwei.fehler], [false, true, 1]);
  assert.ok(zwei.meldung!.includes("D-Dur hat zwei Kreuze: fis und cis."));
  assert.deepEqual(Object.values(steckVersuch(d, "kreuz", ["f", "c"], 0)).slice(0, 3), [true, true, 0]);
  const b = TONARTEN.find((t) => t.name === "B-Dur")!;
  assert.ok(steckPruefen(b, "b", ["e", "h"]).meldung!.includes("h, e, a, d, g, c, f"));
});

test("Wertung: Stufe 1 höchstens 4 Fehler, Stufe 2 und 3 höchstens 5", () => {
  assert.deepEqual([FEHLER_GRENZE[1], FEHLER_GRENZE[2], FEHLER_GRENZE[3]], [4, 5, 5]);
  assert.ok(geschafft(1, 4) && !geschafft(1, 5));
  assert.ok(geschafft(2, 5) && !geschafft(2, 6));
  assert.ok(geschafft(3, 0) && !geschafft(3, 6));
});

test("Probetreppe zählt keine Fehler", () => {
  for (const seed of SEEDS.slice(0, 20)) {
    const s = simuliere("E", 1, seed);
    assert.equal(s.proTreppe.length, 3, "nur die drei gezählten Treppen");
  }
});

const mittel = (typ: SpielerTyp, stufe: Stufe) => {
  const l = SEEDS.map((s) => simuliere(typ, stufe, s));
  return { min: Math.min(...l.map((x) => x.sekunden)), max: Math.max(...l.map((x) => x.sekunden)), alle: l };
};

test("Rundenlänge: A mindestens eine Minute, B zwischen zwei und fünf Minuten, C und D unter fünf Minuten", () => {
  for (const stufe of STUFEN) {
    assert.ok(mittel("A", stufe).min >= 60, `A Stufe ${stufe}: ${mittel("A", stufe).min}`);
    const b = mittel("B", stufe);
    assert.ok(b.min >= 120 && b.max <= 300, `B Stufe ${stufe}: ${b.min} bis ${b.max}`);
    assert.ok(mittel("C", stufe).max < 300, `C Stufe ${stufe}: ${mittel("C", stufe).max}`);
    assert.ok(mittel("D", stufe).max < 300, `D Stufe ${stufe}: ${mittel("D", stufe).max}`);
  }
});

test("Typ A, B, C und L schaffen jede Stufe ohne Fehler; Typ C und L ohne Nebelpunkt; L bis Stufe 3", () => {
  for (const typ of ["A", "B", "C", "L"] as SpielerTyp[]) for (const stufe of STUFEN) for (const seed of SEEDS.slice(0, 60)) {
    const s = simuliere(typ, stufe, seed);
    assert.ok(s.geschafft, `${typ} Stufe ${stufe}`);
    assert.equal(s.fehler, 0);
    assert.equal(s.nebelPunkte, 0, `${typ} Stufe ${stufe} Seed ${seed}: Nebelpunkt`);
  }
});

test("Typ D (4 Sekunden, 20 Prozent Fehler) schafft Stufe 1 manchmal, aber nicht immer", () => {
  const l = SEEDS.map((s) => simuliere("D", 1, s));
  const anteil = l.filter((x) => x.geschafft).length / l.length;
  assert.ok(anteil > 0.1 && anteil < 0.95, `Anteil ${anteil}`);
});

test("Raten verliert: Zufall und Ausschluss-Spieler überschreiten die Fehlergrenze in über 95 Prozent der Seeds", () => {
  for (const typ of ["E", "X"] as SpielerTyp[]) for (const stufe of STUFEN) {
    const l = Array.from({ length: 400 }, (_, i) => simuliere(typ, stufe, i + 1));
    const verloren = l.filter((x) => !x.geschafft).length / l.length;
    assert.ok(verloren > 0.95, `${typ} Stufe ${stufe}: nur ${verloren} verloren`);
  }
});

test("Nebel kostet Typ C auch mit 12 Sekunden je Stufe in Stufe 3 keinen Punkt (13 Sekunden mit Animation)", () => {
  // Rechnung ohne Simulation: 7 Stufen, je 13 Sekunden plus 8 Sekunden zurück
  let n = nebelNeu(80);
  for (let i = 0; i < 7; i++) n = nebelZurueck(nebelTick(n, 13).nebel);
  assert.equal(n.punkte, 0);
  assert.ok(nebelAnteil(n) < 0.6);
});

test("Sichtbare Texte der Rückmeldungen: ohne Gedankenstriche, Anführungszeichen, undefined (alle Tonarten, alle falschen Tasten)", () => {
  const alle: string[] = [];
  for (const t of TONARTEN) {
    const treppe = treppeBauen(t, { modus: "bauen", hilfe: "immer" });
    for (let i = 1; i <= 7; i++) for (const vz of optionenFuer(treppe.toene[i].stamm)) {
      if (vz === treppe.toene[i].vz) continue;
      alle.push(fehlerText(treppe, i, vz, false), fehlerText(treppe, i, vz, true));
    }
    if (t.art !== "keine") {
      for (const k of riegelKarten(t, zufall(2))) if (k.kategorie !== "richtig") alle.push(karteText(t, k));
      alle.push(loesungText(t));
    }
  }
  assert.ok(alle.length > 100);
  for (const text of alle) assert.ok(!KEIN_STRICH.test(text), text);
});

test("Durchtipper (weiß alles außer der Fehlersuche, tippt die Stufen 2 bis 7 der Reihe nach): verliert die Runde meist und liegt im Mittel über der Fehlergrenze", () => {
  for (const stufe of [2, 3] as Stufe[]) {
    const l = Array.from({ length: 400 }, (_, i) => simuliere("T", stufe, i + 1));
    const verloren = l.filter((x) => !x.geschafft).length / l.length;
    const mittelFehler = l.reduce((s, x) => s + x.fehler, 0) / l.length;
    // Stufe 2 hat nur eine falsche Stufe je Detektiv-Treppe: Liegt sie vorn, kommt das Durchtippen glimpflich davon
    assert.ok(verloren > (stufe === 2 ? 0.7 : 0.9), `T Stufe ${stufe}: nur ${verloren} verloren, im Mittel ${mittelFehler} Fehler`);
    assert.ok(mittelFehler > FEHLER_GRENZE[stufe], `T Stufe ${stufe}: im Mittel nur ${mittelFehler} Fehler`);
  }
});

test("Detektiv: das angezeigte falsche Vorzeichen ist keine Taste mehr; bei zwei Tasten bleibt nur die richtige", () => {
  for (const stufe of [2, 3] as Stufe[]) for (const seed of SEEDS.slice(0, 80)) for (const t of neueRunde(stufe, seed).filter((x) => x.modus === "detektiv")) {
    for (const f of t.falsch) {
      const z = detTippe(t, detStart(t), f).zustand;
      const frei = detFreieTasten(t, z);
      assert.ok(!frei.includes(t.angezeigt[f]), "das falsche Vorzeichen ist weg");
      assert.ok(frei.includes(t.toene[f].vz), "die richtige Taste bleibt");
      assert.equal(frei.length, optionenFuer(t.toene[f].stamm).length - 1);
      if (frei.length === 1) assert.equal(detWahl(t, z, frei[0]).ergebnis.fehler, 0);
    }
  }
});

test("Oktave setzt sich von selbst: nach Stufe 7 ist die Treppe fertig", () => {
  const t = treppeBauen(TONARTEN.find((x) => x.name === "G-Dur")!, { modus: "bauen", hilfe: "immer" });
  let z = bauStart();
  for (let i = 1; i <= 6; i++) { assert.ok(!bauFertig(z)); z = bauWahl(t, z, t.toene[i].vz).zustand; }
  assert.ok(bauFertig(z));
  assert.equal(z.fehler, 0);
});
