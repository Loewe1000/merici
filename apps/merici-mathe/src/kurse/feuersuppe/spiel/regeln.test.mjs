// npx tsx --test src/kurse/feuersuppe/spiel/regeln.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { wuerfel } from "../../spielwerk/zufall.js";
import { KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { ausblick, folgt, rat } from "./tipps.js";
import { bilanz, gerundet, rechnung, sorten, urteil } from "./worte.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall),
  ABENDE = FEST.flatMap((l) => R.abende(l).map((x, k) => ({ ...x, id: `${l.id}, Abend ${k + 1}` }))),
  SAATEN = Array.from({ length: 45 }, (_, i) => i * 37 + 5),
  OHNE = ["raet", "einTopf", "mittelt", "halbiert", "mlStattProzent"];

/** Spielt genau so, wie es das Kind tippen würde, und prüft jeden Schritt */
function loese(lage) {
  const s = R.neueSchicht(lage);
  while (R.stand(s) === "laeuft") {
    const vorher = R.plane(s);
    R.fuelle(s, vorher.mix);
    assert.ok(R.kannServieren(s), "Schüssel lässt sich füllen");
    assert.equal(R.serviere(s).urteil, "gut");
    if (!R.offen(s)) break;
    R.naechster(s);
  }
  return s;
}

test("jedes feste Level ist zu schaffen, sogar mit allen Gästen", () => {
  for (const l of ABENDE) {
    const s = loese(l);
    assert.equal(R.stand(s), "gewonnen", l.id);
    assert.equal(s.zufrieden, l.gaeste.length, l.id);
    assert.equal(R.bestwert(l).zufrieden, l.gaeste.length, l.id);
    assert.ok(l.ziel < l.gaeste.length, `${l.id}: ein Fehler ist erlaubt`);
  }
});

test("wer nicht rechnet, schafft es selten, wer rechnet und plant, immer", () => {
  for (const l of ABENDE) {
    for (const k of OHNE) assert.ok(R.messe(l, k, 60, 7).quote <= 0.15, `${l.id} ${k}`);
    assert.equal(R.messe(l, "plant", 6, 7).quote, 1, l.id);
  }
  for (const l of ABENDE.slice(3)) {
    assert.ok(R.messe(l, "schaetzt", 200, 7).quote <= 0.25, `${l.id} schätzt`);
    const q = R.messe(l, "rechnet", 150, 7).quote;
    assert.ok(q >= 0.5, `${l.id} rechnet ohne Plan: ${q}`);
  }
});

test("ab Level 4 hilft beim nächsten Versuch keine gemerkte Mischung", () => {
  for (const l of FEST.slice(3)) {
    const A = R.abende(l).map((x) => {
      const s = R.neueSchicht({ ...x, toepfe: x.toepfe.map((t) => ({ ...t, ml: 900 })) });
      return new Map(x.gaeste.map((g) => [g.art, new Set(R.passende(s, g).map(String))]));
    });
    assert.equal(A.length, 3, l.id);
    assert.equal(R.abend(l, 3), l, "danach von vorn");
    for (const [i, a] of A.entries()) for (const b of A.slice(i + 1)) for (const [art, m] of a) {
      assert.ok(b.has(art), `${l.id}: dieselben Gäste`);
      assert.ok(![...m].some((x) => b.get(art).has(x)), `${l.id} ${art}: eine alte Mischung passt noch`);
    }
  }
});

test("45 zufällige Abende sind lösbar und nicht mit Mitteln zu schaffen", () => {
  let mittel = 0;
  for (const saat of SAATEN) {
    const l = R.zufallsabend(saat);
    assert.deepEqual(R.zufallsabend(saat), l, "gleiche Saat, gleicher Abend");
    assert.ok(loese(l).zufrieden >= l.ziel, `Saat ${saat}`);
    mittel += R.messe(l, "mittelt", 4, saat).quote;
  }
  assert.ok(mittel / SAATEN.length < 0.15);
});

test("eine Schüssel lässt sich immer füllen, auch wenn vorher alles schiefging", () => {
  for (const l of [...ABENDE, ...SAATEN.map(R.zufallsabend)])
    for (const teuer of [true, false]) {
      const s = R.neueSchicht({ ...l, ziel: 0 });
      for (;;) {
        const ordnung = s.toepfe.map((t, i) => i).sort((a, b) => (s.toepfe[a].p - s.toepfe[b].p) * (teuer ? -1 : 1));
        for (const t of ordnung) while (R.schoepfe(s, t));
        assert.ok(R.kannServieren(s), l.id ?? "Zufall");
        R.serviere(s);
        if (!R.offen(s)) break;
        R.naechster(s);
      }
    }
});

test("Schöpfen und Zurückschütten: nie zu viel, nie aus leeren Töpfen, nichts geht verloren", () => {
  const s = R.neueSchicht({ kelle: 100, ziel: 1, toepfe: [{ p: 0, ml: 200 }, { p: 50, ml: 300 }],
    gaeste: [{ art: "frosch", ml: 300, von: 30, bis: 40 }] });
  assert.equal(R.kannServieren(s), false);
  assert.ok(R.schoepfe(s, 0) && R.schoepfe(s, 0));
  assert.ok(!R.schoepfe(s, 0), "Topf leer");
  assert.ok(R.schoepfe(s, 1));
  assert.ok(!R.schoepfe(s, 1), "Schüssel voll");
  assert.ok(R.zurueck(s, 0));
  assert.deepEqual([s.toepfe[0].rest, s.toepfe[1].rest, R.platz(s)], [100, 200, 100]);
  assert.ok(R.schoepfe(s, 1));
  const e = R.serviere(s);
  assert.equal(e.urteil, "gut");
  assert.ok(!R.schoepfe(s, 1) && !R.zurueck(s, 1), "nach dem Servieren geht nichts mehr");
  assert.equal(R.stand(s), "gewonnen");
});

test("Urteile: Ränder zählen mit, feste Chilimenge braucht beides", () => {
  const lage = (g) => R.neueSchicht({ kelle: 50, ziel: 1, toepfe: [{ p: 0, ml: 900 }, { p: 60, ml: 900 }], gaeste: [g] }),
    u = (g, mix) => R.bewerte(lage(g), mix).urteil;
  assert.equal(u({ art: "maus", ml: 200, von: 30, bis: 40 }, [2, 2]), "gut");
  assert.equal(u({ art: "maus", ml: 200, von: 20, bis: 30 }, [2, 2]), "gut");
  assert.equal(u({ art: "maus", ml: 200, von: 31, bis: 40 }, [2, 2]), "mild");
  assert.equal(u({ art: "maus", ml: 200, von: 20, bis: 29 }, [2, 2]), "scharf");
  const d = { art: "drache", ml: 400, von: 30, bis: 30, chili: 90 };
  assert.deepEqual([[3, 3], [2, 2], [4, 4], [3, 4], [4, 3]].map((m) => u(d, m)), ["gut", "wenig", "viel", "scharf", "mild"]);
  assert.equal(R.bewerte(lage({ art: "igel", ml: 200, von: 30, bis: 40, drin: { ml: 100, p: 20 } }), [0, 2]).prozent, 40);
});

test("angezeigte Prozent passen zum Urteil", () => {
  for (const [prozent, von, bis] of [[45.4, 35, 45], [34.6, 35, 45], [44.7, 35, 45], [40, 40, 40], [100 / 3, 30, 40]]) {
    const { wert } = gerundet({ prozent, h: prozent * 300, ml: 300 }, { von, bis });
    assert.equal(wert >= von && wert <= bis, prozent >= von && prozent <= bis, `${prozent}`);
  }
});

test("Rückmeldung trennt falsche Schärfe und falsche Menge", () => {
  const b = (...u) => bilanz(u.map((urteil) => ({ urteil })));
  assert.equal(b("gut", "mild", "scharf", "mild"), "Einmal war es zu scharf, zweimal zu mild.");
  assert.equal(b("wenig", "gut", "mild"), "Einmal war es zu mild. Einmal stimmte die Schärfe, aber es war zu wenig Chili.");
  assert.equal(b("gut", "viel", "viel"), "Zweimal stimmte die Schärfe, aber es war zu viel Chili.");
  assert.equal(b("gut"), "");
});

test("Texte: kurz, ohne Gedankenstriche und Sternchen, Kennungen eindeutig", () => {
  const texte = LEVEL.flatMap((l) => [l.name, l.text, l.tipp, l.neu ?? ""]).concat(KAPITEL.flatMap((k) => [k.name, k.ziel]));
  for (const l of ABENDE) {
    const s = R.neueSchicht(l);
    for (const m of [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 1]]) {
      const mix = m.slice(0, l.toepfe.length);
      if (!mix.some(Boolean)) continue;
      const e = R.bewerte(s, mix);
      texte.push(urteil(e, s.gaeste[0]), rechnung(e, l.toepfe, s.gaeste[0]));
    }
    assert.equal(sorten(l.toepfe).length, l.toepfe.length);
    assert.equal(new Set(sorten(l.toepfe)).size, l.toepfe.length, `${l.id}: jede Suppe sieht anders aus`);
    assert.ok(l.text.includes(`${l.ziel} von ${l.gaeste.length}`) || l.text.includes(`mindestens ${l.ziel}`), `${l.id} nennt sein Ziel`);
  }
  for (const t of texte) assert.ok(!/[–—*]|undefined|NaN/.test(t), t);
  for (const l of LEVEL) assert.ok(l.text.length <= 112 && l.tipp.length <= 112 && l.name.length <= 16, `${l.id} ${l.text.length} ${l.tipp.length}`);
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
});

test("Tippstufen: Stufe 3 lässt das Ziel erreichbar und nennt nie die ganze Mischung", () => {
  const lagen = [...LEVEL.filter((l) => !l.zufall).flatMap(R.abende), ...[3, 7, 11, 19].map(R.zufallsabend)];
  let treu = 0, alleGut = 0, verloren = 0;
  for (const l of lagen)
    for (let k = 0; k < 6; k++) {
      const s = R.neueSchicht(l), w = wuerfel(k * 13 + 1);
      for (;;) {
        if (k % 2) R.fuelle(s, w.wahl(R.mischungen(s, R.dran(s), R.reste(s))).map((x) => w.ganz(0, x))); // schon halb voll
        const [zwei, drei] = [2, 3].map((n) => rat(s, n)), { alle } = ausblick(s), t = performance.now();
        for (const { text } of [zwei, drei]) {
          assert.doesNotMatch(text, /[—–*!]|undefined|NaN|null|Infinity/, text);
          assert.ok(text.replace(/<[^>]*>/g, "").length <= 160, text);
        }
        assert.ok(performance.now() - t < 1000); // mit Luft für volle Rechner
        const { hilft } = drei, zuSchaffen = alle.some((m) => m.am >= l.ziel);
        assert.equal(!!hilft, zuSchaffen, drei.text);
        // der eigene Löser sagt dasselbe
        if (!k) assert.equal(Math.max(...alle.map((m) => m.am)), s.zufrieden + R.plane(s).zufrieden);
        if (!hilft) {
          verloren++;
          assert.match(zwei.text, /nicht mehr zu schaffen/);
          assert.match(drei.text, /Für das Ziel fehlt .*beim nächsten Versuch/);
          // Mit dem genannten Topf voll ginge es noch
          for (const t of drei.toepfe) {
            const voll = { ...s, toepfe: s.toepfe.map((x, i) => (i === t ? { ...x, rest: x.ml - s.mix[i] * s.kelle } : x)) };
            assert.ok(ausblick(voll).alle.some((m) => m.am >= l.ziel), drei.text);
          }
        } else if (!hilft.ohne) {
          const passt = alle.filter((m) => m.gut && folgt(m.mix, hilft)), gut = passt.filter((m) => m.am >= l.ziel);
          assert.ok(gut.length, drei.text);
          treu++;
          if (gut.length === passt.length) alleGut++;
          // Die Kellenzahl steht nur dabei, wenn noch mindestens zwei Töpfe zu wählen sind. Reicht einer, wird er nicht genannt
          if (hilft.kellen) assert.ok(hilft.mix.filter(Boolean).length > 2);
          if (hilft.einer) assert.doesNotMatch(drei.text.replace(/^Schütte.*? zurück\. /, ""), /Milch|Topf mit/);
        }
        if (hilft && s.i === s.gaeste.length - 1) assert.doesNotMatch(zwei.text + drei.text, /später/, "beim letzten Gast");
        // Was nicht zum Tipp passt, soll zuerst zurück, und nur dann
        if (hilft && !(hilft.ohne && s.i === s.gaeste.length - 1)) {
          const passt = alle.some((m) => m.am >= l.ziel && (hilft.ohne ? m.mix.join() === hilft.mix.join() : m.gut && folgt(m.mix, hilft))
            && s.mix.every((x, t) => x <= m.mix[t]));
          if (!passt) assert.match(drei.text, /^Schütte zuerst .* zurück\./, `${s.mix} ${drei.text}`);
          if (s.mix.every((x, t) => x <= hilft.mix[t])) assert.doesNotMatch(drei.text, /zurück/);
          // Aus der Schüssel muss nie mehr zurück als nötig
          const mehr = (m) => s.mix.reduce((n, x, t) => n + Math.max(0, x - m[t]), 0);
          if (!hilft.ohne) assert.equal(mehr(hilft.mix), Math.min(...alle.filter((m) => m.gut && m.am >= l.ziel).map((m) => mehr(m.mix))));
        }
        while (s.folge.length) R.zurueck(s);
        R.fuelle(s, hilft && w.zahl() < 0.7 ? hilft.mix : w.wahl(R.mischungen(s, R.dran(s), R.reste(s))));
        R.serviere(s);
        if (!R.offen(s)) break;
        R.naechster(s);
      }
    }
  assert.ok(alleGut >= treu * 0.95 && verloren > 0, `${alleGut} von ${treu}, verloren ${verloren}`);
});
