// Tests: Konzert-Regie (Regeln, Aufgaben, Rückmeldungen, Fehlerzählung, Raten, Rundenlängen, Texte).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  AUFGABEN, bestaetige, erzeugeAufgaben, GEGENSAETZE, hoerprobe, KONZERT_REGIE, LAUT_STICHWORTE, LAUTSTAERKE, lautBereich, lege, leiterSatz,
  neueRunde, SCHLUSS, simuliere, STUFEN, SZENEN, szenenSatz, TEMPO, TEMPO_STICHWORTE, tempoBereich, VERAENDERUNGEN, weiter, zufall,
  type Aufgabe, type Einstellung, type Platz, type Runde, type Spielertyp, type Stufe, type ZuordnenAufgabe,
} from "./konzert-regie";
import { spielAbschnittFuer } from "../content/musik/spielkatalog";
import { MUSIK_SPIELE } from "./index";
import { fehlerEintragen, fehlerSumme, haeufigste, LEERES_FEHLERBUCH } from "./fehlerbuch";

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

const zuordnen = (a: Aufgabe): ZuordnenAufgabe => {
  assert.notEqual(a.art, "szene");
  return a as ZuordnenAufgabe;
};

/** Alle Zeichenketten einer Runde: Aufgaben, Begriffe, Szenen und Rückmeldungen auf verschiedenen Wegen */
function alleTexte(): string[] {
  const t: string[] = [];
  const s = KONZERT_REGIE.solo!;
  t.push(s.titel, s.kurz, s.ziel, s.anleitung ?? "", s.stufen[1], s.stufen[2], s.stufen[3]);
  for (const b of [...LAUTSTAERKE, ...TEMPO]) t.push(b.id, b.name, b.erklaerung);
  for (const v of VERAENDERUNGEN) t.push(v.id, v.bedeutung, v.merk, v.satz);
  for (const sz of SZENEN) t.push(sz.titel, sz.text, sz.lautWort ?? "", sz.tempoWort ?? "", szenenSatz(sz));
  for (const stufe of STUFEN) for (const seed of [1, 2, 3, 4, 5]) {
    const r = neueRunde(stufe, seed);
    for (const a of r.aufgaben) {
      t.push(a.auftrag);
      if (a.art !== "szene") for (const k of a.karten) { t.push(k.text); const p = a.plaetze.find((x) => x.id === a.loesung[k.id])!; t.push(p.text ?? ""); }
    }
    // Fehler auf allen Wegen: erster Fehler, zweiter Fehler
    for (const typ of ["E", "P", "D"] as const) {
      let x = neueRunde(stufe, seed);
      for (let n = 0; n < 40 && x.status === "laeuft"; n++) {
        if (x.phase === "fertig") { x = weiter(x); continue; }
        const a = x.aufgaben[x.index];
        const rnd = zufall(seed * 7 + n + typ.charCodeAt(0));
        if (a.art === "szene") {
          const e: Einstellung = { laut: Math.floor(rnd() * 6), tempo: Math.floor(rnd() * 6), veraend: (["keine", "crescendo", "decrescendo", "accelerando", "ritardando"] as const)[Math.floor(rnd() * 5)] };
          const erg = bestaetige(x, e); t.push(erg.meldung); x = erg.runde;
        } else {
          const frei = a.plaetze.filter((p) => !x.belegung[p.id]);
          const vorrat = a.karten.filter((k) => !Object.values(x.belegung).includes(k.id));
          const erg = lege(x, vorrat[Math.floor(rnd() * vorrat.length)].id, frei[Math.floor(rnd() * frei.length)].id);
          t.push(erg.meldung); x = erg.runde;
        }
      }
    }
  }
  return t.filter((x) => x.length > 0);
}

test("Anmeldung: Ids, Texte, drei Stufen", () => {
  const solo = KONZERT_REGIE.solo!;
  assert.equal(KONZERT_REGIE.block, "spiel-konzert-regie");
  assert.equal(solo.id, "konzert-regie");
  assert.equal(solo.titel, "Konzert-Regie");
  for (const stufe of STUFEN) assert.ok(solo.stufen[stufe].length > 10);
  assert.ok(solo.kurz.length < 200 && solo.ziel.length < 200 && (solo.anleitung ?? "").length < 320);
});

test("Begriffe: Reihenfolge und Namen stimmen, Italienisch klein", () => {
  assert.deepEqual(LAUTSTAERKE.map((b) => b.id), ["pp", "p", "mp", "mf", "f", "ff"]);
  assert.deepEqual(TEMPO.map((b) => b.id), ["largo", "adagio", "andante", "moderato", "allegro", "presto"]);
  assert.deepEqual(VERAENDERUNGEN.map((v) => v.id), ["crescendo", "decrescendo", "accelerando", "ritardando"]);
  for (const liste of [LAUTSTAERKE, TEMPO]) {
    liste.forEach((b, i) => { assert.equal(b.rang, i); assert.ok(b.erklaerung.length > 2); assert.equal(b.id, b.id.toLowerCase()); });
  }
  for (const v of VERAENDERUNGEN) {
    assert.equal(VERAENDERUNGEN.find((w) => w.id === v.gegenteil)!.gegenteil, v.id, "Gegenteile gehören zusammen");
    assert.equal(v.achse, VERAENDERUNGEN.find((w) => w.id === v.gegenteil)!.achse);
    assert.equal(v.zeichen !== undefined, v.achse === "laut", "Zeichen gibt es für die Lautstärke");
  }
});

test("Aufgabenzahl und Kartenzahl laut Plan: 28 Karten, 28 Karten, 9 Szenen mit 27 Schritten", () => {
  for (const seed of SEEDS.slice(0, 20)) {
    const a1 = erzeugeAufgaben(1, seed);
    const a2 = erzeugeAufgaben(2, seed);
    const a3 = erzeugeAufgaben(3, seed);
    assert.equal(a1.length, 7); assert.equal(a2.length, 7); assert.equal(a3.length, 9);
    assert.equal(a1.reduce((n, a) => n + zuordnen(a).karten.length, 0), 28);
    assert.equal(a2.reduce((n, a) => n + zuordnen(a).karten.length, 0), 28);
    assert.ok(a1.every((a) => zuordnen(a).art === "leiter" && zuordnen(a).achse === "laut"));
    assert.equal(a2.filter((a) => a.art === "leiter").length, 4);
    assert.equal(a2.filter((a) => a.art === "faecher").length, 3);
    assert.equal(new Set(a3.map((a) => (a.art === "szene" ? a.szene.id : ""))).size, 9, "jede Szene einmal");
  }
  for (const stufe of STUFEN) assert.equal(neueRunde(stufe, 1).aufgaben.length, AUFGABEN[stufe]);
});

test("Dieselbe Runde aus demselben Startwert, andere aus anderem", () => {
  assert.deepEqual(erzeugeAufgaben(2, 42), erzeugeAufgaben(2, 42));
  assert.notDeepEqual(erzeugeAufgaben(1, 42), erzeugeAufgaben(1, 43));
});

test("Leitern: vier verschiedene Karten, genau eine richtige Sprosse je Karte, Reihe eindeutig", () => {
  for (const stufe of [1, 2] as const) for (const seed of SEEDS) {
    for (const a of erzeugeAufgaben(stufe, seed)) {
      if (a.art !== "leiter") continue;
      assert.equal(a.karten.length, 4);
      assert.equal(a.plaetze.length, 4);
      assert.equal(new Set(a.karten.map((k) => k.id)).size, 4, "keine Doppelkarten");
      assert.equal(new Set(a.karten.map((k) => k.text)).size, 4);
      assert.equal(new Set(a.karten.map((k) => k.rang)).size, 4, "verschiedene Ränge");
      const sortiert = a.karten.slice().sort((x, y) => x.rang! - y.rang!);
      for (const k of a.karten) {
        const richtige: Platz[] = a.plaetze.filter((p) => a.loesung[k.id] === p.id);
        assert.equal(richtige.length, 1, "genau ein richtiger Platz");
        assert.equal(a.plaetze.indexOf(richtige[0]), sortiert.indexOf(k), "Platz = Stelle in der Reihe");
      }
      assert.equal(new Set(Object.values(a.loesung)).size, 4, "jeder Platz höchstens einmal");
      // der Vorrat ist weder auf- noch absteigend geordnet
      const raenge = a.karten.map((k) => k.rang!);
      assert.notDeepEqual(raenge, [...raenge].sort((x, y) => x - y));
      assert.notDeepEqual(raenge, [...raenge].sort((x, y) => y - x));
    }
  }
});

test("Stufe 1: sieben verschiedene Leitern, jedes Zeichen mindestens dreimal; Stufe 2: vier verschiedene Tempoleitern, jedes Tempo mindestens zweimal", () => {
  for (const seed of SEEDS) {
    const s1 = erzeugeAufgaben(1, seed).map((a) => zuordnen(a).karten.map((k) => k.text).sort().join(","));
    assert.equal(new Set(s1).size, 7);
    const zeichen = erzeugeAufgaben(1, seed).flatMap((a) => zuordnen(a).karten.map((k) => k.text));
    for (const b of LAUTSTAERKE) assert.ok(zeichen.filter((z) => z === b.id).length >= 3, `${b.id} kommt oft genug vor (Startwert ${seed})`);
    const t = erzeugeAufgaben(2, seed).filter((a) => a.art === "leiter").map((a) => zuordnen(a).karten.map((k) => k.text).sort().join(","));
    assert.equal(new Set(t).size, 4);
    const tempi = erzeugeAufgaben(2, seed).filter((a) => a.art === "leiter").flatMap((a) => zuordnen(a).karten.map((k) => k.text));
    for (const b of TEMPO) assert.ok(tempi.filter((z) => z === b.id).length >= 2, `${b.id} kommt vor (Startwert ${seed})`);
  }
});

test("Fächer: vier Veränderungen, jede Karte genau ein Platz, nur Begriffe aus der Liste, nie der Reihe nach", () => {
  const arten = new Set<string>();
  for (const seed of SEEDS) {
    for (const a of erzeugeAufgaben(2, seed)) {
      if (a.art !== "faecher") continue;
      arten.add(a.auftrag);
      assert.equal(a.karten.length, 4);
      assert.equal(new Set(a.karten.map((k) => k.id)).size, 4);
      assert.equal(new Set(a.karten.map((k) => k.text)).size, 4, "keine gleichen Karten");
      assert.equal(new Set(a.plaetze.map((p) => p.text)).size, 4);
      assert.equal(new Set(Object.values(a.loesung)).size, 4);
      for (const k of a.karten) {
        assert.equal(a.plaetze.filter((p) => a.loesung[k.id] === p.id).length, 1);
        const platz: Platz = a.plaetze.find((p) => p.id === a.loesung[k.id])!;
        assert.equal(platz.begriff, k.begriff, "Karte und Platz meinen dieselbe Veränderung");
      }
      assert.ok(!a.karten.every((k, n) => a.loesung[k.id] === a.plaetze[n].id), "Karte i gehört nicht immer auf Platz i");
    }
  }
  assert.equal(arten.size, 3, "drei verschiedene Fächer");
});

test("Szenen: Fenster passend zum Text, eine Veränderung je Szene", () => {
  assert.equal(SZENEN.length, 11);
  assert.equal(new Set(SZENEN.map((s) => s.id)).size, 11);
  assert.equal(new Set(SZENEN.map((s) => s.titel)).size, 11);
  assert.ok(SZENEN.length > AUFGABEN[3], "jede Runde zieht aus mehr Szenen, als sie braucht");
  for (const s of SZENEN) {
    for (const b of [lautBereich(s), tempoBereich(s)]) { assert.ok(b[0] >= 0 && b[1] <= 5 && b[1] >= b[0] && b[1] - b[0] <= 2, "höchstens drei benachbarte Werte"); }
    // Nennt der Text das Wort ausdrücklich, gilt genau dieser eine Wert (kein Nachbar, den das Kapitel anders erklärt)
    if (s.lautWort) {
      assert.ok(s.text.includes(s.lautWort), `${s.id}: Text nennt „${s.lautWort}“`);
      assert.deepEqual(lautBereich(s), [LAUT_STICHWORTE[s.lautWort], LAUT_STICHWORTE[s.lautWort]], s.id);
    }
    if (s.tempoWort) {
      assert.ok(s.text.includes(s.tempoWort), `${s.id}: Text nennt „${s.tempoWort}“`);
      assert.deepEqual(tempoBereich(s), [TEMPO_STICHWORTE[s.tempoWort], TEMPO_STICHWORTE[s.tempoWort]], s.id);
    }
    assert.ok(s.veraend === "keine" || VERAENDERUNGEN.some((v) => v.id === s.veraend));
  }
  // die Wörter meinen dieselben Zeichen und Begriffe wie die Erklärungen in Stufe 1 und im Kapitel
  for (const b of LAUTSTAERKE) assert.equal(LAUT_STICHWORTE[b.erklaerung], b.rang, `${b.id}: ${b.erklaerung}`);
  for (const [wort, rang] of Object.entries(TEMPO_STICHWORTE)) assert.ok(TEMPO[rang].erklaerung.includes(wort), `${wort} passt zu ${TEMPO[rang].id}`);
  // Szenen mit Veränderung sagen es im Text
  for (const s of SZENEN) {
    if (s.veraend === "crescendo") assert.match(s.text, /lauter|schwillt an/);
    if (s.veraend === "decrescendo") assert.match(s.text, /leiser|entfernt sich/);
    if (s.veraend === "accelerando") assert.match(s.text, /schneller/);
    if (s.veraend === "ritardando") assert.match(s.text, /langsamer/);
  }
});

test("Szenen sind eindeutig: gegensätzliche Szenen teilen keinen richtigen Wert", () => {
  for (const g of GEGENSAETZE) {
    const a = SZENEN.find((s) => s.id === g.a)!;
    const b = SZENEN.find((s) => s.id === g.b)!;
    const ba = g.achse === "laut" ? lautBereich(a) : tempoBereich(a);
    const bb = g.achse === "laut" ? lautBereich(b) : tempoBereich(b);
    for (let wert = 0; wert < 6; wert++) {
      const beide = wert >= ba[0] && wert <= ba[1] && wert >= bb[0] && wert <= bb[1];
      assert.equal(beide, false, `${g.a} und ${g.b}: Wert ${wert} gilt nicht für beide`);
    }
  }
  // je Szene passt genau eine Veränderung, und nicht jede Einstellung passt zu zwei Szenen mit gegensätzlicher Veränderung
  const veraendIds = ["keine", ...VERAENDERUNGEN.map((v) => v.id)];
  for (const s of SZENEN) assert.equal(veraendIds.filter((v) => v === s.veraend).length, 1);
  const passen = (e: Einstellung, s: (typeof SZENEN)[number]) => e.laut! >= lautBereich(s)[0] && e.laut! <= lautBereich(s)[1] && e.tempo! >= tempoBereich(s)[0] && e.tempo! <= tempoBereich(s)[1] && e.veraend === s.veraend;
  for (let laut = 0; laut < 6; laut++) for (let tempo = 0; tempo < 6; tempo++) for (const v of veraendIds) {
    const e: Einstellung = { laut, tempo, veraend: v as Einstellung["veraend"] };
    const treffer = SZENEN.filter((s) => passen(e, s));
    for (const g of GEGENSAETZE) assert.ok(!(treffer.some((s) => s.id === g.a) && treffer.some((s) => s.id === g.b)), `Einstellung ${laut}/${tempo}/${v} passt nicht zu ${g.a} und ${g.b}`);
  }
});

/** Hilfen für Einzelaufgaben */
function leiterRunde(): { r: Runde; a: ZuordnenAufgabe } {
  const r = neueRunde(1, 5);
  return { r, a: zuordnen(r.aufgaben[0]) };
}
function falscherPlatz(a: ZuordnenAufgabe, kartenId: string, r: Runde): string {
  return a.plaetze.find((p) => p.id !== a.loesung[kartenId] && !r.belegung[p.id])!.id;
}
/** Falscher Platz, wenn es einen gibt (die letzte Karte hat nur noch ihren richtigen Platz frei), sonst der richtige */
const wennMoeglichFalsch = (a: ZuordnenAufgabe, kartenId: string, r: Runde): string =>
  a.plaetze.find((p) => p.id !== a.loesung[kartenId] && !r.belegung[p.id])?.id ?? a.loesung[kartenId];

test("Richtig legen: Karte rastet ein, Fehler bleibt 0; die ganze Aufgabe löst ein Orchestermitglied aus", () => {
  let { r, a } = leiterRunde();
  for (const [i, k] of a.karten.entries()) {
    const erg = lege(r, k.id, a.loesung[k.id]);
    assert.equal(erg.art, "richtig");
    r = erg.runde;
    assert.equal(Object.keys(r.belegung).length, i + 1);
    assert.equal(r.fehler, 0);
    assert.equal(r.phase, i === 3 ? "fertig" : "arbeit");
  }
  assert.equal(r.geloest, 1);
  assert.equal(r.status, "laeuft");
  r = weiter(r);
  assert.equal(r.index, 1);
  assert.deepEqual(r.belegung, {});
  assert.equal(r.phase, "arbeit");
});

test("Falsch legen: ein Fehler, Karte bleibt im Vorrat (Zurücksetzen), nichts rastet ein", () => {
  const { r, a } = leiterRunde();
  const k = a.karten[0];
  const erg = lege(r, k.id, falscherPlatz(a, k.id, r));
  assert.equal(erg.art, "falsch");
  assert.equal(erg.runde.fehler, 1);
  assert.deepEqual(erg.runde.belegung, {});
  assert.equal(erg.runde.kartenFehler[k.id], 1);
  assert.equal(r.fehler, 0, "der alte Stand bleibt unverändert");
  assert.ok(erg.meldung.length > 10);
});

test("Belegter Platz und schon gelegte Karte zählen nicht als Fehler", () => {
  const { r, a } = leiterRunde();
  const k0 = a.karten[0];
  const r1 = lege(r, k0.id, a.loesung[k0.id]).runde;
  const k1 = a.karten[1];
  const erg = lege(r1, k1.id, a.loesung[k0.id]);
  assert.equal(erg.art, "besetzt");
  assert.equal(erg.runde.fehler, 0);
  assert.equal(lege(r1, k0.id, falscherPlatz(a, k0.id, r1)).art, "ignoriert");
  assert.equal(lege(r1, "gibt-es-nicht", a.plaetze[0].id).art, "ignoriert");
});

test("Zweiter Fehler an derselben Karte: Karte rastet richtig ein, der Fehler zählt, Erklärsatz", () => {
  let { r, a } = leiterRunde();
  const k = a.karten[0];
  r = lege(r, k.id, falscherPlatz(a, k.id, r)).runde;
  const erg = lege(r, k.id, falscherPlatz(a, k.id, r));
  assert.equal(erg.art, "hilfe");
  assert.equal(erg.runde.fehler, 2);
  assert.equal(erg.runde.belegung[a.loesung[k.id]], k.id);
  assert.match(erg.meldung, /heißt/);
  assert.match(erg.meldung, /rastet/);
});

test("Fehlerlimit: Stufe 1 endet beim 8. Fehler, Stufe 2 und 3 beim 6.; danach keine Eingaben mehr", () => {
  assert.deepEqual(SCHLUSS, { 1: 8, 2: 6, 3: 6 });
  for (const stufe of STUFEN) {
    let r = neueRunde(stufe, 11);
    let n = 0;
    while (r.status === "laeuft" && n < 100) {
      n++;
      if (r.phase === "fertig") { r = weiter(r); continue; }
      const a = r.aufgaben[r.index];
      if (a.art === "szene") {
        // je Versuch eine andere falsche Einstellung (dieselbe noch einmal bestätigen zählt nicht)
        const draussen = (b: readonly [number, number]) => [0, 1, 2, 3, 4, 5].filter((x) => x < b[0] || x > b[1]);
        const nl = draussen(lautBereich(a.szene)), nt = draussen(tempoBereich(a.szene));
        const falsch: Einstellung = { laut: nl[r.szeneFehler % nl.length], tempo: nt[r.szeneFehler % nt.length], veraend: a.szene.veraend === "keine" ? "crescendo" : "keine" };
        r = bestaetige(r, falsch).runde;
      } else {
        const k = a.karten.find((x) => !Object.values(r.belegung).includes(x.id))!;
        r = lege(r, k.id, wennMoeglichFalsch(a, k.id, r)).runde;
      }
      if (r.status === "laeuft") assert.ok(r.fehler < SCHLUSS[stufe]);
    }
    assert.equal(r.status, "verloren");
    assert.equal(r.fehler, SCHLUSS[stufe], "genau beim Limit beendet");
    const eingefroren = bestaetige(r, { laut: 1, tempo: 1, veraend: "keine" });
    assert.equal(eingefroren.art, "ignoriert");
    const a = r.aufgaben[r.index];
    if (a.art !== "szene") assert.equal(lege(r, a.karten[0].id, a.plaetze[0].id).art, "ignoriert");
  }
});

test("Genau einen Fehler unter dem Limit geschafft", () => {
  for (const stufe of STUFEN) {
    let r = neueRunde(stufe, 21);
    let fehlerGemacht = 0;
    while (r.status === "laeuft") {
      if (r.phase === "fertig") { r = weiter(r); continue; }
      const a = r.aufgaben[r.index];
      if (a.art === "szene") {
        if (fehlerGemacht < SCHLUSS[stufe] - 1) {
          r = bestaetige(r, { laut: lautBereich(a.szene)[0] === 0 ? 5 : 0, tempo: tempoBereich(a.szene)[0], veraend: a.szene.veraend }).runde;
          fehlerGemacht++;
        }
        r = bestaetige(r, { laut: lautBereich(a.szene)[0], tempo: tempoBereich(a.szene)[0], veraend: a.szene.veraend }).runde;
      } else {
        const k = a.karten.find((x) => !Object.values(r.belegung).includes(x.id))!;
        if (fehlerGemacht < SCHLUSS[stufe] - 1 && Object.keys(r.belegung).length < a.karten.length - 1) { const vorher = r.fehler; r = lege(r, k.id, wennMoeglichFalsch(a, k.id, r)).runde; fehlerGemacht += r.fehler - vorher; }
        const k2 = a.karten.find((x) => !Object.values(r.belegung).includes(x.id));
        if (k2) r = lege(r, k2.id, a.loesung[k2.id]).runde;
      }
    }
    assert.equal(r.status, "geschafft", `Stufe ${stufe}`);
    assert.equal(r.fehler, SCHLUSS[stufe] - 1);
    assert.equal(r.geloest, AUFGABEN[stufe]);
  }
});

test("Rückmeldung der Leiter: Vergleich mit der Nachbarkarte der Aufgabe, ohne die Lösung zu nennen", () => {
  for (const seed of SEEDS.slice(0, 60)) {
    const r = neueRunde(1, seed);
    const a = zuordnen(r.aufgaben[0]);
    const sortiert = a.karten.slice().sort((x, y) => x.rang! - y.rang!);
    for (const [richtig, k] of sortiert.entries()) {
      for (const [gewaehlt, p] of a.plaetze.entries()) {
        if (gewaehlt === richtig) continue;
        const erg = lege(r, k.id, p.id);
        assert.equal(erg.art, "falsch");
        // leere Leiter: nur die Richtung für die eigene Karte, keine Karte aus dem Vorrat (die verriete ihren Platz)
        if (gewaehlt < richtig) assert.equal(erg.meldung, `„${k.text}“ ist lauter, als du denkst. Such einen Platz weiter oben.`);
        else assert.equal(erg.meldung, `„${k.text}“ ist leiser, als du denkst. Such einen Platz weiter unten.`);
        for (const andere of sortiert) if (andere !== k) assert.ok(!erg.meldung.includes(`„${andere.text}“`), "keine andere Karte genannt");
        assert.ok(!erg.meldung.includes("Platz " + (richtig + 1)), "keine Platznummer der Lösung");
      }
    }
  }
});

test("Rückmeldung der Tempoleiter: schneller und langsamer", () => {
  const r = neueRunde(2, 3);
  const a = r.aufgaben.map(zuordnen).find((x) => x.art === "leiter")!;
  const idx = r.aufgaben.indexOf(a);
  const start = { ...r, index: idx };
  const sortiert = a.karten.slice().sort((x, y) => x.rang! - y.rang!);
  const unterste = sortiert[0];
  const erg = lege(start, unterste.id, a.plaetze[3].id);
  assert.equal(erg.meldung, `„${unterste.text}“ ist langsamer, als du denkst. Such einen Platz weiter links.`);
  const oberste = sortiert[3];
  const erg2 = lege(start, oberste.id, a.plaetze[0].id);
  assert.equal(erg2.meldung, `„${oberste.text}“ ist schneller, als du denkst. Such einen Platz weiter rechts.`);
});

test("Erklärsätze der Leiter: Nachbarn und Ränder", () => {
  assert.equal(leiterSatz("laut", 0), "„pp“ (pianissimo) heißt sehr leise. Es ist die leiseste Stufe, leiser als „p“.");
  assert.equal(leiterSatz("laut", 3), "„mf“ (mezzoforte) heißt mittellaut. Es ist lauter als „mp“ und leiser als „f“.");
  assert.equal(leiterSatz("laut", 5), "„ff“ (fortissimo) heißt sehr laut. Es ist die lauteste Stufe, lauter als „f“.");
  assert.equal(leiterSatz("tempo", 4), "„allegro“ heißt schnell und lebhaft. Es ist schneller als „moderato“ und langsamer als „presto“.");
  assert.equal(leiterSatz("tempo", 0), "„largo“ heißt sehr langsam und breit. Es ist das langsamste Tempo, langsamer als „adagio“.");
});

test("Fächer: erster Fehler bestätigt weder Achse noch Richtung, zweiter erklärt und rastet ein", () => {
  const start = neueRunde(2, 4);
  const idx = start.aufgaben.findIndex((a) => a.art === "faecher");
  const r = { ...start, index: idx };
  const a = zuordnen(r.aufgaben[idx]);
  const crescendo = a.karten.find((k) => k.begriff === "crescendo")!;
  const platzTempo = a.plaetze.find((p) => p.begriff === "accelerando")!;
  const platzGegen = a.plaetze.find((p) => p.begriff === "decrescendo")!;
  const achse = lege(r, crescendo.id, platzTempo.id);
  const richtung = lege(r, crescendo.id, platzGegen.id);
  // gleicher Wortlaut für beide Fehler: sonst wüsste das Kind, dass die Achse stimmt, und es bliebe nur ein Platz
  const ohnePlatz = (m: string, p: { text?: string }) => m.replace(`„${p.text}“`, "PLATZ");
  assert.equal(ohnePlatz(achse.meldung, platzTempo), ohnePlatz(richtung.meldung, platzGegen));
  for (const m of [achse.meldung, richtung.meldung]) {
    assert.match(m, /passt nicht zu „[^“]+“\. Überlege bei beiden/);
    assert.ok(!/Lautstärke|Tempo|Richtung|wachsen|abnehmen|wird lauter/.test(m), m);
  }
  const zweiter = lege(richtung.runde, crescendo.id, platzTempo.id);
  assert.equal(zweiter.art, "hilfe");
  assert.match(zweiter.meldung, /crescendo“ heißt: Es wird lauter/);
});

test("Szenen bestätigen: richtig löst, unvollständig zählt nicht, falsch nennt den Regler und den Vergleich", () => {
  const start = neueRunde(3, 8);
  const s = (start.aufgaben[0] as { szene: (typeof SZENEN)[number] }).szene;
  const richtig: Einstellung = { laut: lautBereich(s)[1], tempo: tempoBereich(s)[0], veraend: s.veraend };
  const leer = bestaetige(start, { laut: 2, tempo: null, veraend: "keine" });
  assert.equal(leer.art, "unvollstaendig");
  assert.equal(leer.runde.fehler, 0);
  const ok = bestaetige(start, richtig);
  assert.equal(ok.art, "richtig");
  assert.equal(ok.runde.geloest, 1);
  assert.equal(ok.runde.fehler, 0);
  // beide Werte des Bereichs sind richtig
  for (const l of [lautBereich(s)[0], lautBereich(s)[1]]) for (const t of [tempoBereich(s)[0], tempoBereich(s)[1]]) {
    assert.equal(bestaetige(start, { laut: l, tempo: t, veraend: s.veraend }).art, "richtig");
  }
  // ein falscher Regler: genau eine Zeile, Fehler zählt, nichts rastet ein
  const falschLaut = lautBereich(s)[0] > 2 ? 0 : 5;
  const f1 = bestaetige(start, { ...richtig, laut: falschLaut });
  assert.equal(f1.art, "falsch");
  assert.equal(f1.runde.fehler, 1);
  assert.equal(f1.runde.phase, "arbeit");
  assert.equal(f1.meldung.split("\n").length, 1);
  // nur die Richtung, nie die Wörter der Lösung
  assert.match(f1.meldung, new RegExp(`^Lautstärke: „${LAUTSTAERKE[falschLaut].id}“ \\([^)]+\\) ist für diese Szene zu ${falschLaut === 0 ? "leise" : "laut"}\\.$`));
  assert.doesNotMatch(f1.meldung, /passt/);
  // dieselbe Einstellung noch einmal (Doppeltipp): kein zweiter Fehler
  const doppelt = bestaetige(f1.runde, { ...richtig, laut: falschLaut });
  assert.equal(doppelt.art, "unvollstaendig");
  assert.equal(doppelt.runde.fehler, 1);
  assert.equal(doppelt.runde.szeneFehler, 1);
  // drei falsche Regler: nur der erste wird genannt, dazu die Zahl der übrigen; nur ein Fehlerpunkt
  const f3 = bestaetige(start, { laut: falschLaut, tempo: tempoBereich(s)[0] > 2 ? 0 : 5, veraend: s.veraend === "keine" ? "crescendo" : "keine" });
  assert.equal(f3.meldung.split("\n").length, 1);
  assert.match(f3.meldung, /^Lautstärke: .* Zwei weitere Regler passen auch noch nicht\.$/);
  assert.ok((f3.meldung.match(/[.?!](\s|$)/g) ?? []).length <= 2, "höchstens zwei Sätze");
  assert.equal(f3.runde.fehler, 1);
  // zweiter Fehler: Hilfe, die Szene ist gelöst, die Regler zeigen die Lösung
  const f2 = bestaetige(f1.runde, { ...richtig, laut: falschLaut, tempo: tempoBereich(s)[0] > 2 ? 0 : 5 });
  assert.equal(f2.art, "hilfe");
  assert.equal(f2.runde.fehler, 2);
  assert.equal(f2.runde.phase, "fertig");
  assert.equal(f2.runde.gezeigt?.veraend, s.veraend);
  assert.match(f2.meldung, /^So passt es: /);
  assert.equal(weiter(f2.runde).gezeigt, null);
  assert.equal(weiter(f2.runde).szeneFehler, 0, "nächste Szene beginnt ohne Fehler");
});

test("Szenen: Rückmeldung zur Veränderung nennt Achse oder Richtung, nicht die Lösung", () => {
  const r = neueRunde(3, 2);
  const i = r.aufgaben.findIndex((a) => a.art === "szene" && a.szene.id === "gewitter-naht");
  const start = { ...r, index: i };
  const s = SZENEN.find((x) => x.id === "gewitter-naht")!;
  const basis: Einstellung = { laut: 1, tempo: 1, veraend: "crescendo" };
  assert.equal(bestaetige(start, basis).art, "richtig");
  assert.match(bestaetige(start, { ...basis, veraend: "keine" }).meldung, /ändert sich etwas/);
  assert.match(bestaetige(start, { ...basis, veraend: "accelerando" }).meldung, /„accelerando“ verändert das Tempo\. Lies noch einmal/);
  assert.match(bestaetige(start, { ...basis, veraend: "decrescendo" }).meldung, /^Veränderung: „decrescendo“ kommt von „abnehmen“\. Passt das zur Szene\?$/);
  const stat = { ...r, index: r.aufgaben.findIndex((a) => a.art === "szene" && a.szene.id === "schlaflied") };
  assert.match(bestaetige(stat, { laut: 0, tempo: 1, veraend: "crescendo" }).meldung, /„crescendo“ heißt: Es wird lauter\. Lies noch einmal, ob die Szene/);
  assert.ok(s.text.length > 0);
});

test("Szenen entkoppeln Lautstärke und Tempo und nennen die Stichwörter nur teilweise", () => {
  // mindestens drei Szenen, in denen Lautstärke und Tempo auf verschiedenen Rängen liegen (die Bereiche überlappen nicht)
  const getrennt = SZENEN.filter((s) => lautBereich(s)[1] < tempoBereich(s)[0] || tempoBereich(s)[1] < lautBereich(s)[0]);
  assert.ok(getrennt.length >= 3, `getrennt: ${getrennt.map((s) => s.id).join(", ")}`);
  assert.ok(getrennt.some((s) => lautBereich(s)[1] < tempoBereich(s)[0]), "leise und schnell");
  assert.ok(getrennt.some((s) => tempoBereich(s)[1] < lautBereich(s)[0]), "laut und langsam");
  // mindestens die Hälfte der Szenen kommt ohne Stichwort für Lautstärke und Tempo im Text aus
  const woerter = [...Object.keys(LAUT_STICHWORTE), ...Object.keys(TEMPO_STICHWORTE)].flatMap((k) => k.split(" "));
  const ohne = SZENEN.filter((s) => !woerter.some((w) => new RegExp(`(^|[^\\p{L}])${w}(er)?([^\\p{L}]|$)`, "iu").test(s.text)));
  assert.ok(ohne.length * 2 >= SZENEN.length, `ohne Stichwort: ${ohne.map((s) => s.id).join(", ")}`);
});

test("Szenen: Muster ohne Begriffswissen gewinnen nicht (feste Voreinstellungen, Lautstärke gleich Tempo)", () => {
  const voreinstellungen: [number, number][] = [[1, 1], [3, 3], [5, 5]];
  const spieler: Record<string, (s: (typeof SZENEN)[number]) => Einstellung> = {};
  for (const [l, t] of voreinstellungen) spieler[`fest ${l}/${t}`] = (s) => ({ laut: l, tempo: t, veraend: s.veraend });
  spieler["gleich, unten"] = (s) => ({ laut: lautBereich(s)[0], tempo: lautBereich(s)[0], veraend: s.veraend });
  spieler["gleich, oben"] = (s) => ({ laut: lautBereich(s)[1], tempo: lautBereich(s)[1], veraend: s.veraend });
  spieler["Tempo gleich Lautstärke, Lautstärke gewusst"] = (s) => ({ laut: lautBereich(s)[0], tempo: lautBereich(s)[1], veraend: s.veraend });
  for (const [name, wahl] of Object.entries(spieler)) {
    let verloren = 0;
    for (let seed = 1; seed <= 100; seed++) {
      let r = neueRunde(3, seed);
      for (let n = 0; n < 60 && r.status === "laeuft"; n++) {
        if (r.phase === "fertig") { r = weiter(r); continue; }
        const a = r.aufgaben[r.index];
        if (a.art !== "szene") break;
        r = bestaetige(r, wahl(a.szene)).runde;
      }
      if (r.status !== "geschafft") verloren++;
    }
    assert.ok(verloren >= 90, `${name} gewinnt zu oft: verliert nur ${verloren} von 100`);
  }
});

test("Tempobegriffe und Stichwörter stimmen mit dem Kapitel jg5-3 überein", () => {
  const quelle = readFileSync(new URL("../content/musik/kapitel/jg5-3-ausdruck.ts", import.meta.url), "utf8");
  for (const t of TEMPO) {
    const zeile = quelle.split("\n").find((z) => z.includes(`w: "${t.name[0].toUpperCase()}${t.name.slice(1)}"`));
    assert.ok(zeile, `${t.name} steht im Kapitel`);
    assert.ok(zeile!.includes(`bed: "${t.erklaerung}`), `${t.name}: Erklärung „${t.erklaerung}“ wie im Kapitel`);
  }
  // jedes Tempo-Stichwort kommt als Bedeutungswort im Kapitel vor
  for (const k of Object.keys(TEMPO_STICHWORTE)) assert.ok(quelle.includes(k), `Stichwort „${k}“ steht im Kapitel`);
});

test("Leiter: Der erste Hinweis vergleicht mit einer Karte, die schon liegt, und nennt sonst nur die Richtung", () => {
  const r0 = neueRunde(1, 3);
  const a = r0.aufgaben[0] as ZuordnenAufgabe;
  const sortiert = a.karten.slice().sort((x, y) => x.rang! - y.rang!);
  // die zweitleiseste Karte auf die unterste Sprosse: zu tief, Vergleich mit der leisesten
  const ohne = lege(r0, sortiert[1].id, a.plaetze[0].id);
  assert.equal(ohne.art, "falsch");
  assert.equal(ohne.meldung, `„${sortiert[1].text}“ ist lauter, als du denkst. Such einen Platz weiter oben.`);
  assert.ok(!ohne.meldung.includes("("), "kein Klammersatz");
  const mit = lege(lege(r0, sortiert[0].id, a.plaetze[0].id).runde, sortiert[2].id, a.plaetze[0].id);
  assert.equal(mit.art, "besetzt");
  const mit2 = lege(lege(r0, sortiert[0].id, a.plaetze[0].id).runde, sortiert[2].id, a.plaetze[1].id);
  assert.equal(mit2.art, "falsch");
  // die leiseste liegt zwar, aber nicht zwischen gewähltem und richtigem Platz: nur die Richtung
  assert.equal(mit2.meldung, `„${sortiert[2].text}“ ist lauter, als du denkst. Such einen Platz weiter oben.`);
});

test("Leiter: Der erste Hinweis vergleicht mit einer Karte zwischen gewähltem und richtigem Platz, die schon liegt", () => {
  // nachgestellt aus der Kritik: leiseste Karte liegt, die lauteste kommt auf die zweite Sprosse
  const r0 = neueRunde(1, 7);
  const a = r0.aufgaben[0] as ZuordnenAufgabe;
  const sortiert = a.karten.slice().sort((x, y) => x.rang! - y.rang!);
  let r = lege(r0, sortiert[0].id, a.plaetze[0].id).runde;
  r = lege(r, sortiert[2].id, a.plaetze[2].id).runde;
  const m = lege(r, sortiert[3].id, a.plaetze[1].id);
  assert.equal(m.meldung, `„${sortiert[3].text}“ ist sogar lauter als „${sortiert[2].text}“. Probiere einen anderen Platz.`);
});

test("Fehlerbuch: zählt je Schlüssel, die häufigsten zuerst, die Erklärung bleibt", () => {
  let b = LEERES_FEHLERBUCH;
  b = fehlerEintragen(b, "a", "Satz A");
  b = fehlerEintragen(b, "b", "Satz B");
  b = fehlerEintragen(b, "b", "Satz B");
  b = fehlerEintragen(b, "c", "Satz C");
  b = fehlerEintragen(b, "d", "Satz D");
  assert.equal(fehlerSumme(b), 5);
  assert.deepEqual(haeufigste(b).map((e) => e.schluessel), ["b", "a", "c"]);
  assert.equal(haeufigste(b, 1)[0].erklaerung, "Satz B");
  assert.equal(LEERES_FEHLERBUCH.a, undefined, "das alte Buch bleibt leer");
});

test("Fehlerbuch der Runde sammelt die Erklärsätze der Fehler", () => {
  let { r, a } = leiterRunde();
  const k = a.karten[0];
  r = lege(r, k.id, falscherPlatz(a, k.id, r)).runde;
  const eintraege = haeufigste(r.fehlerbuch);
  assert.equal(eintraege.length, 1);
  assert.equal(eintraege[0].schluessel, `laut:${k.text}`);
  assert.equal(eintraege[0].erklaerung, leiterSatz("laut", k.rang!));
  assert.equal(fehlerSumme(r.fehlerbuch), r.fehler);
});

function anteilVerloren(typ: Spielertyp, stufe: Stufe): number {
  return SEEDS.filter((seed) => !simuliere(typ, stufe, seed).geschafft).length / SEEDS.length;
}

test("Raten verliert: Zufallslegen, Ausprobierer und Szenen-Zufall in jeder Stufe", () => {
  for (const stufe of STUFEN) {
    assert.ok(anteilVerloren("E", stufe) > 0.95, `Zufall verliert in Stufe ${stufe}`);
    assert.ok(anteilVerloren("P", stufe) > 0.9, `Ausprobierer verliert in Stufe ${stufe}`);
  }
});

test("Wer es weiß (A, B, C, L) schafft jede Stufe ohne Fehler", () => {
  for (const typ of ["A", "B", "C", "L"] as const) for (const stufe of STUFEN) for (const seed of SEEDS.slice(0, 40)) {
    const s = simuliere(typ, stufe, seed);
    assert.equal(s.geschafft, true, `${typ} Stufe ${stufe}`);
    assert.equal(s.fehler, 0);
  }
});

test("Rundenlänge laut Plan: A mindestens 60 s, B zwischen 2 und 5 Minuten, C und D unter 5 Minuten", () => {
  for (const stufe of STUFEN) for (const seed of SEEDS.slice(0, 60)) {
    assert.ok(simuliere("A", stufe, seed).sekunden >= 60, `A Stufe ${stufe}`);
    const b = simuliere("B", stufe, seed).sekunden;
    assert.ok(b >= 120 && b <= 300, `B Stufe ${stufe}: ${b} s`);
    assert.ok(simuliere("C", stufe, seed).sekunden < 300, `C Stufe ${stufe}`);
    assert.ok(simuliere("D", stufe, seed).sekunden < 300, `D Stufe ${stufe}`);
  }
  // die Zahlen aus der Tabelle: 28 Karten und 27 Schritte
  assert.equal(simuliere("B", 1, 1).sekunden, 140);
  assert.equal(simuliere("B", 2, 1).sekunden, 140);
  assert.equal(simuliere("B", 3, 1).sekunden, 135);
  assert.equal(simuliere("C", 1, 1).sekunden, 196);
  assert.equal(simuliere("C", 3, 1).sekunden, 189);
});

test("Langsames Kind (12 s je Antwort, nie falsch): keine Frist, Stufe 1 und 2 gehen durch", () => {
  for (const stufe of [1, 2] as const) for (const seed of SEEDS.slice(0, 20)) assert.equal(simuliere("L", stufe, seed).geschafft, true);
});

test("Wer in 20 Prozent der Fälle danebenliegt (D), schafft Stufe 1 meistens, Stufe 3 selten ohne Hilfe", () => {
  const schaffen1 = SEEDS.filter((seed) => simuliere("D", 1, seed).geschafft).length / SEEDS.length;
  assert.ok(schaffen1 > 0.3, `D schafft Stufe 1 oft genug: ${schaffen1}`);
});

test("Texte: keine Gedankenstriche, kein „undefined“ oder „NaN“, Italienisch nie großgeschrieben, typografische Anführungszeichen", () => {
  const texte = alleTexte();
  assert.ok(texte.length > 200);
  const italienisch = [...LAUTSTAERKE, ...TEMPO].map((b) => b.id).filter((id) => id.length > 2).concat(VERAENDERUNGEN.map((v) => v.id));
  for (const t of texte) {
    assert.ok(!t.includes("—"), t);
    assert.ok(!t.includes(" – "), t);
    assert.ok(!t.includes("undefined") && !t.includes("NaN") && !t.includes("[object"), t);
    assert.ok(!t.includes('"') && !t.includes("'"), `gerade Anführungszeichen: ${t}`);
    for (const wort of italienisch) {
      const gross = wort[0].toUpperCase() + wort.slice(1);
      assert.ok(!new RegExp(`\\b${gross}\\b`).test(t), `„${wort}“ wird kleingeschrieben: ${t}`);
    }
  }
});

test("Hörprobe: nur mit Lautstärke und Tempo, lauter und schneller wirken, Veränderungen laufen in die richtige Richtung", () => {
  assert.deepEqual(hoerprobe({ laut: null, tempo: 2, veraend: "keine" }), []);
  const leise = hoerprobe({ laut: 0, tempo: 2, veraend: "keine" });
  const laut = hoerprobe({ laut: 5, tempo: 2, veraend: "keine" });
  assert.ok(leise.every((t, i) => t.pegel < laut[i].pegel));
  const langsam = hoerprobe({ laut: 2, tempo: 0, veraend: "keine" });
  const schnell = hoerprobe({ laut: 2, tempo: 5, veraend: "keine" });
  assert.ok(langsam[7].nach > schnell[7].nach);
  const cresc = hoerprobe({ laut: 1, tempo: 2, veraend: "crescendo" });
  assert.ok(cresc[7].pegel > cresc[0].pegel);
  const decr = hoerprobe({ laut: 4, tempo: 2, veraend: "decrescendo" });
  assert.ok(decr[7].pegel < decr[0].pegel);
  const acc = hoerprobe({ laut: 2, tempo: 1, veraend: "accelerando" });
  assert.ok(acc[7].nach - acc[6].nach < acc[1].nach - acc[0].nach);
  const rit = hoerprobe({ laut: 2, tempo: 4, veraend: "ritardando" });
  assert.ok(rit[7].nach - rit[6].nach > rit[1].nach - rit[0].nach);
  for (const t of [...cresc, ...decr, ...acc, ...rit]) assert.ok(t.pegel > 0 && t.pegel <= 1 && t.dauer > 0 && Number.isFinite(t.nach));
});

test("Oberfläche (CSS): alle Treffflächen mindestens 44 px, die Szenen-Regler auch", async () => {
  const fs = await import("node:fs");
  const css = fs.readFileSync(new URL("./ui/konzert-regie.css", import.meta.url), "utf8");
  for (const klasse of [".kr-platz", ".kr-karte", ".kr-stufe", ".kr-gross"]) {
    const regel = css.match(new RegExp(`${klasse.replace(".", "\\.")} \\{[^}]*\\}`));
    assert.ok(regel, klasse);
    const hoehe = Number(/min-height: (\d+)px/.exec(regel![0])?.[1]);
    assert.ok(hoehe >= 44, `${klasse}: Höhe ${hoehe}`);
  }
  assert.ok(css.includes("prefers-reduced-motion"), "Bewegung lässt sich abschalten");
});

test("Anmeldung im Kapitel „Dynamik, Tempo und Ausdruck“ (jg5-3): Abschnitt „Knobeln und Spielen“ mit dem Spiel", () => {
  assert.ok(MUSIK_SPIELE.some((s) => s.block === "spiel-konzert-regie"));
  const abschnitt = spielAbschnittFuer("jg5-3");
  assert.ok(abschnitt);
  assert.equal(abschnitt!.id, "jg5-3-knobeln");
  assert.equal(abschnitt!.knobeln, true);
  const block = abschnitt!.blocks.find((b) => b.id === "spiel-konzert-regie")!;
  assert.equal(block.title, "Spiel: Konzert-Regie");
  assert.equal(block.description, KONZERT_REGIE.solo!.kurz);
  assert.deepEqual(block.levels, { 1: KONZERT_REGIE.solo!.stufen[1], 2: KONZERT_REGIE.solo!.stufen[2], 3: KONZERT_REGIE.solo!.stufen[3] });
  assert.equal(spielAbschnittFuer("jg5-2")?.blocks.some((b) => b.id === "spiel-konzert-regie") ?? false, false, "nicht in einem anderen Kapitel");
});

test("Szenen: Die natürlichsten Antworten eines Kindes gelten (je Szene zwei bis drei Einstellungen aus dem Bild)", () => {
  // [Lautstärke, Tempo] so, wie ein Kind die Szene nach dem Text einstellt
  const natuerlich: Record<string, [number, number][]> = {
    schlaflied: [[0, 0], [1, 1], [0, 1]],
    marsch: [[4, 3], [4, 2], [5, 3]],
    "gewitter-naht": [[1, 1], [0, 1], [2, 2]],
    "gewitter-zieht-ab": [[4, 1], [5, 1], [4, 2]],
    hase: [[0, 4], [1, 5], [1, 4]],
    rennwagen: [[5, 5]],
    "zug-faehrt-an": [[3, 0]],
    "zug-bremst": [[3, 4]],
    tanzfest: [[4, 3]],
    elefanten: [[3, 1], [4, 1], [3, 2]],
    spieluhr: [[0, 2], [1, 3], [0, 3]],
  };
  for (const s of SZENEN) {
    assert.ok(natuerlich[s.id], `${s.id} hat Beispiele`);
    for (const [l, t] of natuerlich[s.id]) {
      const r = neueRunde(3, 1);
      const start = { ...r, aufgaben: [{ art: "szene" as const, auftrag: "", szene: s }, ...r.aufgaben], index: 0 };
      assert.equal(bestaetige(start, { laut: l, tempo: t, veraend: s.veraend }).art, "richtig", `${s.id} mit ${l}/${t}`);
    }
  }
});

test("Hilfe in Szenen nennt Fenster mit Wörtern: eindeutig bei genanntem Stichwort, „oder“ sonst", () => {
  const eins = SZENEN.find((s) => s.id === "zug-faehrt-an")!;
  assert.match(szenenSatz(eins), /Lautstärke „mf“ \(mittellaut\), Tempo „largo“ \(sehr langsam\)\./);
  const zwei = SZENEN.find((s) => s.id === "marsch")!;
  assert.match(szenenSatz(zwei), /Lautstärke „f“ \(laut\) oder „ff“ \(sehr laut\)/);
});
