// Prüft die Regeln und jedes Level: schaffbar, für ratende Kinder nicht, Texte in Ordnung.
import test from "node:test";
import assert from "node:assert/strict";
import { KAPITEL } from "./level.js";
import { wuerfel } from "../../spielwerk/zufall.js";
import {
  KINDER,
  MINE,
  X,
  Y,
  baueLage,
  beste,
  feuere,
  fertig,
  knapp,
  kuerze,
  laengste,
  neueLage,
  neuePartie,
  nochMoeglich,
  quote,
  schiesse,
  spitze,
  woran,
} from "./regeln.js";
import { tipp } from "./tipps.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall),
  lageMit = (o) => baueLage({ kristalle: [], bomben: [], minen: [], brueche: [1], mMax: 3, schuesse: 3, ziel: 1, ...o });

/** ganze Partie eines gedachten Kindes, auch über das Ziel hinaus */
function zufallspartie(lage, kind, saat) {
  const w = wuerfel(saat);
  let p = neuePartie(lage);
  while (!fertig(p)) {
    const g = KINDER[kind](lage, p.da, p.uebrig, w);
    p = feuere(p, g.z, g.b).partie;
  }
  return p;
}

test("jeder weitere Kristall zählt doppelt, von der Kanone nach außen", () => {
  const lage = lageMit({
      kristalle: [
        [1, 1],
        [2, 2],
        [-3, -3],
        [4, 0],
      ],
    }),
    s = schiesse(lage, lage.alle, 1, 0, 1);
  assert.equal(s.punkte, 7);
  assert.equal(s.kristalle, 3);
  assert.deepEqual(
    s.ereignisse.map((e) => e.punkte),
    [1, 2, 4],
  );
  assert.deepEqual(
    s.ereignisse.map((e) => Math.abs(lage.teile[e.i].x)),
    [1, 2, 3],
  );
  assert.equal(schiesse(lage, lage.alle, 1, 0, 2).punkte, 14);
});

test("Brüche treffen genau, nie ungefähr", () => {
  const lage = lageMit({
    kristalle: [
      [2, 1],
      [4, 2],
      [1, 1],
    ],
    brueche: [1, 2],
  });
  assert.equal(schiesse(lage, lage.alle, lage.nenner / 2, 0, 1).kristalle, 2);
  assert.deepEqual(kuerze(-4, 6), { z: -2, n: 3 });
  assert.deepEqual(kuerze(0, 6), { z: 0, n: 1 });
});

test("Bombe setzt die Kette fort und räumt Minensteine kostenlos", () => {
  const lage = lageMit({
      kristalle: [
        [1, 1],
        [4, 3],
        [2, 4],
      ],
      bomben: [[3, 3]],
      minen: [
        [2, 3],
        [5, 5],
      ],
    }),
    s = schiesse(lage, lage.alle, 1, 0, 1);
  assert.equal(s.kristalle, 3);
  assert.equal(s.minen, 1, "nur der Stein auf der Geraden kostet");
  assert.equal(s.punkte, 7 - MINE);
  assert.equal(s.da, 0);
});

test("Partie: Schüsse, Ende, Unerreichbares", () => {
  const lage = lageMit({
    kristalle: [
      [1, 0],
      [2, 0],
      [3, 3],
    ],
    schuesse: 2,
  });
  let p = neuePartie(lage);
  assert.equal(nochMoeglich(p), 4);
  ({ partie: p } = feuere(p, 0, 0));
  assert.equal(p.punkte, 3);
  assert.equal(p.uebrig, 1);
  assert.ok(!fertig(p));
  ({ partie: p } = feuere(p, 0, 5));
  assert.ok(fertig(p));
  assert.equal(p.punkte, 3);
});

test("Hinweis nach einem Fehlschuss nennt den senkrechten Abstand", () => {
  const lage = lageMit({ kristalle: [[4, 3]], brueche: [1, 2] }),
    k = knapp(lage, lage.alle, lage.nenner / 2, 2);
  assert.equal(lage.teile[k.i].x, 4);
  assert.equal(k.d, 1);
});

test("Minensteine zählen auch im doppelten Schuss einfach, Bestwert und Partie stimmen überein", () => {
  const lage = lageMit({
      kristalle: [
        [1, 1],
        [2, 2],
      ],
      minen: [[3, 3]],
      schuesse: 1,
      doppelt: true,
    }),
    s = schiesse(lage, lage.alle, 1, 0, 2);
  assert.equal(s.punkte, 2 * 3 - MINE);
  assert.equal(
    s.ereignisse.reduce((n, e) => n + e.punkte, 0),
    s.punkte,
  );
});

test("Hinweis folgt der Absicht: die Reihe eine Stufe daneben, nicht irgendein Kristall", () => {
  const lage = baueLage(FEST[1]), // gewollt y = −2x − 1, geschossen y = −2x
    k = knapp(lage, lage.alle, -2, 0),
    t = lage.teile[k.i];
  assert.equal(t.y, -2 * t.x - 1);
  assert.equal(k.d, 1);
});

test("längste Reihe: weiß, ob sie eine Bombe braucht", () => {
  assert.deepEqual(laengste(baueLage(FEST[3])), { zahl: 5, nurBombe: true });
  assert.equal(laengste(baueLage(FEST[8])).nurBombe, false);
});

test("Zielhilfe berührt nie einen Gitterpunkt", () => {
  for (const l of FEST) {
    const lage = baueLage(l);
    for (const z of lage.steigungen) {
      const [x, y] = spitze(z / lage.nenner);
      assert.ok(Math.hypot(x, y) < 1);
      if (z) assert.ok(Math.hypot(x - 1, y - Math.round(y)) > 0.2, "Steigung " + z / lage.nenner);
    }
  }
});

test("Der Grund nach einer Niederlage ist immer wahr", () => {
  const arten = new Set();
  for (const l of FEST)
    for (const kind of ["rechnet", "peilt", "raet"])
      for (let saat = 0; saat < 60; saat++) {
        const r = zufallspartie(baueLage(l), kind, saat);
        if (r.punkte >= l.ziel) continue;
        const g = woran(r),
          s = r.schuesse;
        arten.add(g.art);
        if (g.art === "leer") assert.equal(s.filter((q) => !q.kristalle).length, g.zahl);
        if (g.art === "mine")
          assert.equal(
            s.reduce((n, q) => n + q.minen, 0),
            g.zahl,
          );
        if (g.art === "laenge") assert.ok(s.every((q) => q.kristalle <= g.meiste) && g.meiste < g.zahl);
        if (g.art === "doppelt") assert.ok(s.at(-1).mal === 2 && s.at(-1).kristalle === g.kristalle && s[g.nr].kristalle === g.meiste);
        if (g.art === "schwach") assert.equal(s[g.nr].punkte, g.punkte);
        if (g.art === "schnitt") {
          const t = r.lage.teile[g.i];
          assert.ok(g.zuerst < g.dann);
          assert.ok((t.y - s[g.dann].b) * r.lage.nenner === s[g.dann].z * t.x, "der Schuss ging wirklich hindurch");
          assert.ok(
            s[g.zuerst].ereignisse.some((e) => e.i === g.i),
            "der frühere Schuss hat ihn wirklich geholt",
          );
        }
      }
  for (const art of ["leer", "mine", "laenge", "schnitt", "doppelt"]) assert.ok(arten.has(art), art + " kommt nicht vor");
});

for (const l of FEST)
  test(`${l.name}: schaffbar, Bestwert stimmt, Raten reicht nicht`, () => {
    const lage = baueLage(l);
    for (const t of lage.teile) assert.ok(t.x && Math.abs(t.x) <= X && Math.abs(t.y) <= Y);
    assert.equal(new Set(lage.teile.map((t) => t.x + "|" + t.y)).size, lage.teile.length, "kein Punkt doppelt");
    const b = beste(lage);
    assert.equal(b.punkte, l.best);
    assert.ok(l.ziel < l.best, "es bleibt Luft nach oben");
    let p = neuePartie(lage);
    for (const g of b.folge) ({ partie: p } = feuere(p, g.z, g.b));
    assert.equal(p.punkte, l.best);
    assert.ok(laengste(lage).zahl >= 3);
    assert.ok(lage.steigungen.includes((l.m ?? 1) * lage.nenner), "Anfangswert ist einstellbar");
    for (const kind of ["raet", "waagerecht", "diagonal", "vertauscht", "kehrwert"])
      assert.ok(quote(lage, kind, 40, 5) <= 0.1, kind + " schafft es zu oft");
    const rechnet = quote(lage, "rechnet", 60, 5);
    assert.ok(rechnet >= 0.5, "wer rechnet, schafft es zu selten");
    if (l !== FEST[0]) assert.ok(quote(lage, "legtAn", 60, 5) <= rechnet - 0.2, "die Zielhilfe erspart das Rechnen");
    assert.ok(beste(lage, lage.alle, l.schuesse - 1).punkte >= l.ziel, "ein leerer erster Schuss ist noch nicht das Aus");
  });

test("Zufallslevel: 50 Felder schaffbar und nicht mit Raten zu gewinnen", () => {
  let raet = 0;
  for (let saat = 1; saat <= 50; saat++) {
    const lage = neueLage(saat),
      b = beste(lage);
    assert.equal(b.punkte, lage.best);
    assert.ok(lage.ziel < lage.best);
    raet += quote(lage, "raet", 4, saat);
  }
  assert.ok(raet / 50 < 0.05);
});

test("Texte: kurz, ohne Gedankenstriche, mit den richtigen Zahlen", () => {
  assert.ok(LEVEL.length >= 7 && LEVEL.length <= 10);
  assert.ok(LEVEL.at(-1).zufall);
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  for (const l of LEVEL) {
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp]) assert.ok(t.length <= 115 && !/[<>]/.test(t), t);
    for (const t of [l.name, l.text, l.tipp, l.neu ?? ""]) assert.ok(!/[–—*!]/.test(t), t);
    if (!l.zufall) assert.ok(l.text.startsWith(`Hol mindestens ${l.ziel} Punkte mit ${l.schuesse} Schüssen.`), l.name);
  }
});

test("Tipps: Stufe 3 gehört zu einem Schuss, nach dem das Ziel noch zu schaffen ist, und nennt nie m und b", () => {
  const arten = new Set(),
    klar = (t) => t.replace(/<span class="br"><span>(\d+)<\/span><span>(\d+)<\/span><\/span>/g, "$1/$2").replace(/<[^>]+>/g, "");
  for (const l of LEVEL)
    for (const lage of l.zufall ? [3, 4, 5, 6].map((i) => neueLage(i * 991)) : [baueLage(l)])
      for (const kind of ["tipp", "rechnet", "peilt", "raet"]) {
        const w = wuerfel(17);
        let p = neuePartie(lage);
        while (!fertig(p)) {
          const drin = p.punkte + nochMoeglich(p) >= lage.ziel,
            [zwei, drei] = [2, 3].map((n) => tipp(p, n));
          for (const t of [zwei, drei]) {
            arten.add(t.art);
            assert.ok(!/undefined|NaN|null|[–—]/.test(klar(t.text)) && klar(t.text).length < 165, t.text);
            assert.equal(t.art === "vorbei", !drin, l.id);
            for (const q of t.zeig) assert.ok(p.da & (1 << lage.teile.indexOf(q)), "zeigt nur, was noch da ist");
          }
          if (drin) {
            const g = drei.gerade,
              [neu] = [feuere(p, g.z, g.b).partie];
            assert.ok(neu.punkte + (neu.uebrig ? nochMoeglich(neu) : 0) >= lage.ziel, `${l.id}: ${klar(drei.text)}`);
            for (const q of [...zwei.zeig, ...drei.zeig]) assert.ok((q.y - g.b) * lage.nenner === g.z * q.x);
            // Zwei Punkte, oder ein Punkt und die Höhe: Die Gleichung stellt das Kind selbst auf
            assert.equal(drei.zeig.length, drei.art === "reihe" ? 2 : 1);
            assert.equal(zwei.zeig.length, 1);
          }
          const g = kind === "tipp" && drei.gerade ? drei.gerade : KINDER[kind === "tipp" ? "plant" : kind](lage, p.da, p.uebrig, w);
          p = feuere(p, g.z, g.b).partie;
        }
      }
  for (const a of ["reihe", "einzeln", "vorbei"]) assert.ok(arten.has(a), a);
});
