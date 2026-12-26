// Tests zu „Riese, Zwerg, Riese“: Brüche, Läufe, jeder Garten ist schaffbar, ohne Rechnen klappt es meist nicht.
// npx tsx --test src/kurse/riese-zwerg/spiel/regeln.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { KAPITEL } from "./level.js";
import { BILDER, dreheFilm } from "./film.js";
import {
  alleSchritte,
  bogen,
  bruch,
  hindert,
  KINDER,
  lage,
  laufe,
  lies,
  loesungen,
  messe,
  passende,
  sackgassen,
  schritt,
  spiele,
  stellen,
  ueberEins,
  VERSUCHE,
  vergleiche,
  wert,
  wirke,
  wuerfleGarten,
} from "./regeln.js";
import { BOGEN, etappen, hang, imBogen, planBlick, links, rechts, reichweite } from "./strecke.js";
import { wuerfel } from "../../spielwerk/zufall.js";
import { bogenHtml, grenzeHtml, grundHtml, meter, rechnungHtml, tippHinHtml, tippTeilHtml, zahlHtml } from "./text.js";
import { schauHin, zeigTeil } from "./tipps.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall),
  ZUFALL = LEVEL.find((l) => l.zufall),
  mittel = (gaerten, kind, was = "gut", runden = 1500) => gaerten.reduce((a, g) => a + messe(g, kind, runden)[was], 0) / gaerten.length,
  ohneMarken = (html) => html.replace(/<[^>]*>/g, "");

test("Zahlen lesen und Bögen anwenden, alles genau", () => {
  assert.deepEqual(lies("1 1/2"), [3, 2]);
  assert.deepEqual(lies("0.25"), [1, 4]);
  assert.deepEqual(lies("12"), [12, 1]);
  assert.deepEqual(wirke(lies("1.5"), ":0.1"), [15, 1]);
  assert.deepEqual(wirke(lies("15"), "*0.01"), [3, 20]);
  assert.deepEqual(wirke(lies("2"), ":1/4"), [8, 1]);
  assert.deepEqual(wirke(lies("4"), "*3/4"), [3, 1]);
  assert.equal(vergleiche(wirke(wirke(lies("0.3"), "*0.1"), ":0.1"), lies("0.3")), 0);
  assert.equal(stellen(bruch(3, 8)), 3);
  assert.equal(stellen(bruch(1, 3)), null);
  assert.ok(bogen(":0.4").waechst && !bogen("*0.4").waechst && bogen("*2.5").waechst);
});

test("Grenzen gelten einschließlich, die Kirsche nur genau", () => {
  assert.equal(hindert(["mauer", "5"], [5, 1]), null);
  assert.equal(hindert(["mauer", "5"], lies("4.99")), "klein");
  assert.equal(hindert(["loch", "0.2"], lies("0.2")), null);
  assert.equal(hindert(["loch", "0.2"], lies("0.21")), "gross");
  assert.equal(hindert(["teich", "0.25", "0.4"], lies("0.4")), null);
  assert.equal(hindert(["teich", "0.25", "0.4"], lies("0.2")), "klein");
  assert.equal(hindert(["teich", "0.25", "0.4"], lies("0.5")), "gross");
  assert.equal(hindert(["kirsche", "8"], lies("8")), null);
  assert.equal(hindert(["kirsche", "8"], lies("8.1")), "gross");
});

test("Läufe: Jedes Hindernis hält an, auch die Kirsche, zwei Wichtel müssen beide durch", () => {
  const g = {
    start: ["2"],
    stationen: [
      ["kirsche", "4"],
      ["loch", "1"],
    ],
    boegen: ["*3", ":6", "*2"],
  };
  assert.deepEqual([laufe(g, ["*3"]).halt, laufe(g, ["*3", ":6"]).schritte.length], [0, 1]);
  assert.equal(laufe(g, ["*2", "*3"]).halt, 1);
  assert.equal(laufe(g, ["*2", ":6"]).ziel, true);
  assert.deepEqual([laufe(g, ["*2"]).ziel, laufe(g, ["*2"]).halt], [false, null]); // unterwegs
  assert.deepEqual([passende(g, []), passende(g, ["*2"])], [["*2"], [":6"]]);
  const z = laufe({ start: ["2", "1"], stationen: [["mauer", "4"]], boegen: ["*3"] }, ["*3"]);
  assert.deepEqual([z.halt, z.schritte[0].wer, z.schritte[0].grund], [0, 1, "klein"]);
});

test("jeder feste Garten ist schaffbar, Sackgassen gibt es erst ab Level 5", () => {
  for (const l of FEST) {
    assert.equal(l.gaerten.length, 3, l.id);
    l.gaerten.forEach((g, i) => {
      const s = loesungen(g),
        k = sackgassen(g).length;
      assert.ok(s.length >= 1 && s.length <= 3, `${l.id} Garten ${i}: ${s.length}`);
      assert.ok(s.every((f) => laufe(g, f).ziel));
      if (FEST.indexOf(l) < 4) assert.equal(k, 0, `${l.id} Garten ${i} mit Sackgasse`);
      else assert.ok(k >= 1 && k <= 3, `${l.id} Garten ${i}: ${k} Sackgassen`);
      assert.equal(new Set(g.boegen.map((b) => bogen(b).mal.join())).size, g.boegen.length, "gleich wirkende Bögen");
      for (const h of alleSchritte(g).flatMap((x) => x.groessen)) {
        if (l.bruch) assert.ok(h[1] <= 36, `${l.id}: ${h}`);
        else assert.ok(stellen(h) !== null && stellen(h) <= 5, `${l.id}: ${h}`);
      }
    });
  }
});

test("ab Level 2 hilft keine Faustregel: Zahlen über und unter 1 gemischt, oft beide nötig", () => {
  const spaeter = FEST.filter((l) => l.id !== "riese-1"),
    noetig = (g) => loesungen(g).every((f) => f.some(ueberEins));
  assert.ok(ueberEins(":4") && ueberEins("*5/2") && !ueberEins(":0.1") && !ueberEins("*3/4"));
  for (const l of spaeter) {
    for (const g of l.gaerten) {
      const n = g.boegen.filter(ueberEins).length;
      assert.ok(n >= 2 && n < g.boegen.length, `${l.id}: ${g.boegen}`);
    }
    assert.ok(l.gaerten.filter(noetig).length >= 2, l.id);
  }
  // Einstieg: In mindestens zwei Gärten geht es nicht ohne einen Bruch als Bogen
  const ersteBrueche = FEST[0].gaerten.filter((g) => loesungen(g).every((f) => f.some((b) => b.includes("/"))));
  assert.ok(ersteBrueche.length >= 2);
});

test("in Etappen reicht es, eine Größe zu behalten. Ohne Rechnen klappt es meist nicht", () => {
  for (const l of FEST) {
    const misst = (kind) => mittel(l.gaerten, kind),
      erstes = l.id === "riese-1";
    assert.equal(misst("rechnet"), 1, `${l.id} rechnet`);
    // merkt sich nur die jetzige Größe und verrechnet sich bei jeder achten Aufgabe
    assert.ok(misst("einzeln") >= 0.95, `${l.id} einzeln ${misst("einzeln")}`);
    if (erstes) continue;
    for (const kind of ["raet", "irrt", "umgekehrt"]) assert.ok(misst(kind) <= 0.3, `${l.id} ${kind} ${misst(kind)}`);
  }
  // im ersten Level kommt „Mal macht größer“ fast nie ohne Fehlversuch durch und sieht dabei, warum
  assert.ok(mittel(FEST[0].gaerten, "irrt", "glatt") < 0.2);
  assert.equal(Object.keys(KINDER).length, 6);
  assert.equal(VERSUCHE, 3);
  const w = { zahl: () => 0.5, wahl: (x) => x[0], mische: (x) => x };
  assert.equal(spiele({ start: ["2"], stationen: [["mauer", "100"]], boegen: ["*2", "*3", "*4"] }, "raet", w), -1);
});

test("Zufallsgärten: schaffbar, lesbar, mit Sackgasse, dieselbe Saat gibt denselben Garten", () => {
  const gaerten = Array.from({ length: 120 }, (_, i) => wuerfleGarten(i * 7919 + 3, ZUFALL.erzeuge));
  for (const g of gaerten) {
    const l = loesungen(g);
    assert.ok(l.length >= 1 && l.length <= 3);
    assert.ok(sackgassen(g).length >= 1 && sackgassen(g).length <= 3);
    assert.ok(g.boegen.filter(ueberEins).length >= 2);
    for (const [art, a] of g.stationen) if (art === "kirsche") assert.ok(a.replace(".", "").replace(/^0+|0+$/g, "").length <= 2, `Kirsche ${a}`);
    assert.ok(l.every((f) => laufe(g, f).schritte.every((x) => x.groessen.every((h) => stellen(h) <= 3 && wert(h) >= 0.02))));
  }
  assert.deepEqual(wuerfleGarten(99, ZUFALL.erzeuge), wuerfleGarten(99, ZUFALL.erzeuge));
  assert.ok(gaerten.some((g) => g.start.length === 2) && gaerten.some((g) => g.stationen.some((s) => s[0] === "kirsche")));
  for (const kind of ["raet", "irrt", "umgekehrt"]) assert.ok(mittel(gaerten, kind, "gut", 100) < 0.12, kind);
  assert.ok(mittel(gaerten, "einzeln", "gut", 100) > 0.9);
});

test("Texte: Zahlen richtig gesetzt, keine Gedankenstriche und Sternchen, kurz", () => {
  assert.equal(zahlHtml([5, 2]), "2,5");
  assert.match(zahlHtml([5, 2], { bruch: true }), /^2<span class="br"><span>1<\/span><span>2/);
  assert.match(zahlHtml([5, 2], { bruch: true, unecht: true }), /^<span class="br"><span>5<\/span><span>2/);
  assert.match(zahlHtml([4, 3], { unecht: true }), /^<span class="br"><span>4<\/span><span>3/); // bricht als Dezimalzahl nicht ab
  for (const h of [[1, 2], [2, 1], [3, 1]]) assert.equal(zahlHtml(h, { bruch: true, unecht: true }), zahlHtml(h, { bruch: true }));
  assert.equal(zahlHtml([5, 2], { unecht: true }), "2,5");
  assert.match(grundHtml(["loch", "2 1/2"], [15, 2], "gross", "", { bruch: true, unecht: true }), /<span>15<.*nur bis.*<span>5</);
  assert.match(bogenHtml(":0.01"), /:.*0,01/);
  assert.match(meter("0.25"), /0,25\u202fm/);
  assert.match(grenzeHtml(["teich", "0.25", "0.4"]), /0,25.*bis.*0,4/);
  assert.match(grundHtml(["loch", "0.2"], lies("0.6"), "gross", ""), /0,6.*nur bis.*0,2/);
  assert.match(grundHtml(["mauer", "0.5"], lies("0.4"), "klein", "kleine"), /Der kleine Wichtel.*Zaun/);
  assert.match(ohneMarken(rechnungHtml(lies("1.5"), "*4", lies("6"))), /1,5.m·4 =6.m/);
  for (const l of LEVEL) {
    assert.ok(l.name.length <= 16, l.name);
    for (const t of [l.text, l.tipp, l.neu ?? ""]) assert.doesNotMatch(t, /[—–*]| - /);
    assert.ok(l.text.length <= 112 && l.tipp.length <= 112, `${l.id}: ${l.text.length} ${l.tipp.length}`);
  }
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
});

// ---- Tipps
const jedeLage = function* (g) {
  const suche = function* (folge) {
    yield folge;
    if (folge.length < g.stationen.length - 1) for (const b of new Set(passende(g, folge))) yield* suche([...folge, b]);
  };
  yield* suche([]);
};
test("Tipps passen zu jeder Lage: Stufe 2 nennt die Grenze, Stufe 3 einen Teil der Lösung", () => {
  const arten = new Set();
  for (const l of FEST)
    for (const g of l.gaerten)
      for (const folge of jedeLage(g)) {
        const hin = schauHin(g, folge),
          teil = zeigTeil(g, folge),
          geht = loesungen(g, folge),
          i = folge.length;
        arten.add(hin.soll ?? hin.art).add(teil.art);
        assert.equal(hin.art === "sackgasse", !geht.length);
        assert.equal(teil.art === "zurueck", !geht.length);
        if (teil.art === "zurueck") assert.ok(loesungen(g, folge.slice(0, i - teil.weit)).length && !loesungen(g, folge.slice(0, i - teil.weit + 1)).length);
        if (teil.art === "nimm") assert.ok(geht.some((f) => f[i] === teil.bogen) && i < g.stationen.length - 1);
        if (teil.art === "nicht") assert.ok(teil.boegen.length && teil.boegen.every((x) => !geht.some((f) => f[i] === x.bogen)));
        // Ein Bogen wird höchstens einmal genannt, und nur an der Hälfte der Stellen hilft das Spiel überhaupt
        const spaeter = zeigTeil(g, folge, 1),
          zuletzt = zeigTeil(g, folge, Math.floor(g.stationen.length / 2));
        if (geht.length) assert.ok(spaeter.art !== "nimm" && zuletzt.art === "selbst" && zuletzt.bogen);
        if (geht.length) assert.equal(hin.zahl, passende(g, folge).length);
        for (const wie of [{}, { bruch: true }, { bruch: true, unecht: true }])
          for (const html of [tippHinHtml(hin, wie), ...[teil, spaeter, zuletzt].map((t) => tippTeilHtml(t, wie))]) {
            assert.doesNotMatch(html, /undefined|NaN|null|[—–*]/);
            assert.ok(ohneMarken(html).length <= 190, ohneMarken(html));
          }
      }
  for (const a of ["wachsen", "schrumpfen", "genau", "zwischen", "sackgasse", "nimm", "nicht", "zurueck"]) assert.ok(arten.has(a), a);
});
test("Wer nur rät, kommt auch mit allen Tipps nicht sicher ans Ziel", () => {
  const w = wuerfel(5);
  /** drei Fehlversuche, Stufe 3 an jeder Stelle */
  const mitTipps = (g) => {
    let folge = [],
      fehler = 0;
    const raus = {},
      verraten = new Set();
    for (let zug = 0; zug < 60 && folge.length < g.stationen.length; zug++) {
      const hier = folge.join(" "),
        nicht = (raus[hier] ??= []),
        t = zeigTeil(g, folge, [...verraten].filter((x) => x !== hier).length),
        frei = lage(g, folge).rest.filter((b) => !nicht.includes(b) && !(t.art === "nicht" && t.boegen.some((x) => x.bogen === b)));
      if (t.art === "zurueck" || !frei.length) {
        const b = folge.pop();
        (raus[folge.join(" ")] ??= []).push(b);
        continue;
      }
      if (t.art !== "selbst") verraten.add(hier);
      const b = t.art === "nimm" ? t.bogen : w.wahl(frei);
      if (!laufe(g, [...folge, b]).schritte.at(-1).grund) folge.push(b);
      else if ((nicht.push(b), ++fehler >= VERSUCHE)) return 0;
    }
    return +(folge.length === g.stationen.length);
  };
  for (const l of FEST.slice(1)) {
    const quote = l.gaerten.reduce((a, g) => a + Array.from({ length: 800 }, () => mitTipps(g)).reduce((x, y) => x + y), 0) / 2400;
    assert.ok(quote < 0.8 && quote > 1.5 * mittel(l.gaerten, "raet"), `${l.id}: ${quote}`);
  }
});
test("Tipps in beiden Bruchschreibweisen", () => {
  const g = { start: ["1 1/2"], stationen: [["mauer", "2 1/4"], ["loch", "1"]], boegen: ["*3/2", "*1/2", "*1/3"] },
    hin = schauHin(g, []);
  assert.match(tippHinHtml(hin, { bruch: true }), /1<span class="br"><span>1<\/span><span>2/);
  assert.match(tippHinHtml(hin, { bruch: true, unecht: true }), /<span>3<\/span><span>2.*<span>9<\/span><span>4/);
  assert.match(tippTeilHtml(zeigTeil(g, []), { bruch: true, unecht: true }), /Nimm .*<span>9<\/span><span>4/);
});

// ---- Film: Der ganze Gang steht vor dem Loslaufen fest und lässt sich ohne Browser prüfen
const SICHT = [
    { b: 6.8, h: 2.35, px: 170 },
    { b: 5.2, h: 2.35, px: 200 },
    { b: 2.6, h: 2.35, px: 110 },
  ],
  alleGaerten = [...LEVEL.flatMap((l) => l.gaerten ?? [77, 154, 231].map((x) => wuerfleGarten(x, ZUFALL.erzeuge)))];
/** alle Bilder eines Films: { S, cx, bogen, leute: [{ x, y, h, lauf, gang }] } */
function bilder(film) {
  const b = film.behaelter();
  return Array.from({ length: Math.round(film.dauer * BILDER) + 1 }, (_, i) => {
    film.zeige(i / BILDER, b);
    return { S: Math.exp(b.kam.l), cx: b.kam.cx, bogen: { ...b.bogen }, leute: b.leute.map((p) => ({ ...p })) };
  });
}
/** keine Sprünge: Im Bild bewegt sich je 1/60 s nichts weiter als ein Zehntel der Bildhöhe, der Maßstab ändert sich um höchstens 12 % */
function ruhig(alle, wo) {
  for (let i = 1; i < alle.length; i++) {
    const a = alle[i - 1],
      b = alle[i];
    assert.ok(Math.abs(Math.log(b.S / a.S)) < 0.12, `${wo} Bild ${i}: Maßstab ${b.S / a.S}`);
    b.leute.forEach((p, k) => {
      const q = a.leute[k],
        weit = Math.hypot((p.x - b.cx) / b.S - (q.x - a.cx) / a.S, p.y / b.S - q.y / a.S);
      assert.ok(weit < 0.235, `${wo} Bild ${i}: Wichtel springt ${weit}`);
      assert.ok(Math.abs(Math.log(p.h / q.h)) < 0.35, `${wo} Bild ${i}: Größe`);
    });
  }
}
test("Film: ohne Schnitt und Sprung, der nächste Platz taucht außerhalb des Bilds auf, Etappe schließt an Etappe an", () => {
  for (const sicht of SICHT)
    for (const g of alleGaerten) {
      let vorher = null;
      const strecke = etappen(g, loesungen(g)[0], sicht);
      assert.equal(strecke.length, g.stationen.length);
      strecke.forEach((w, i) => {
        const film = dreheFilm({ ...w, sicht }),
          alle = bilder(film),
          wo = `${JSON.stringify(g.start)} ${JSON.stringify(g.stationen[i])}`,
          da = film.behaelter();
        ruhig(alle, wo);
        // die Mitte jedes Wichtels bleibt immer im Bild
        for (const b of alle) for (const p of b.leute) assert.ok(Math.abs(p.x - b.cx) / b.S < sicht.b / 2, `${wo}: Wichtel aus dem Bild`);
        // Ragte er oder sein Bogen in ein voriges Hindernis, ist es fort. Beim Loslaufen liegt es samt Schatten schon neben dem Bild
        w.hinten.forEach((x, k) => {
          assert.ok(reichweite(x, sicht) <= links(alle[0], sicht) + 0.01 * alle[0].S, `${wo}: Hindernis ${k} verschwindet sichtbar`);
          if (film.imWeg[k]) return;
          for (const b of alle) assert.ok(Math.min(b.bogen.x - 0.55 * b.bogen.h, ...b.leute.map((p) => p.x - 0.4 * p.h)) > x.fern, `${wo}: steht im Hindernis ${k}`);
        });
        film.zeige(film.einblenden, da);
        const S = Math.exp(da.kam.l),
          rand = rechts({ cx: da.kam.cx, S }, sicht),
          naechster = w.danach.e ? w.danach.e.x0 - 0.6 * w.neu[0] : w.danach.ziel - 0.8 * w.neu[0];
        assert.ok(naechster > rand - 0.03 * S, `${wo}: nächster Platz im Bild`);
        // Anschluss: Kamera und Wichtel stehen am Ende da, wo der nächste Film beginnt
        const ende = alle.at(-1);
        if (vorher) {
          assert.ok(Math.abs(Math.log(alle[0].S / vorher.S)) < 0.01 && Math.abs(alle[0].cx - vorher.cx) < 0.01 * vorher.S, `${wo}: Kamera schließt nicht an`);
          alle[0].leute.forEach((p, k) => assert.ok(Math.abs(p.x - vorher.leute[k].x) < 0.02 * p.h, `${wo}: Wichtel schließt nicht an`));
        }
        vorher = ende;
        if (w.danach.e) assert.ok(Math.abs(planBlick(w.danach.e, sicht).S / ende.S - 1) < 0.02);
      });
    }
});
test("Film: Auf jeder Bühnenbreite steht der nächste Platz da, bevor weitergespielt wird, und erscheint neben dem Bild", () => {
  for (const px of [80, 200])
    for (let b = 2.5; b <= 12; b += 0.95) {
      const sicht = { b, h: 2.35, px };
      for (const g of alleGaerten)
        for (const folge of loesungen(g).slice(0, 2))
          for (const w of etappen(g, folge, sicht)) {
            const film = dreheFilm({ ...w, sicht }),
              da = film.zeige(film.einblenden, film.behaelter()),
              S = Math.exp(da.kam.l),
              links = w.danach.e ? w.danach.e.x0 - 0.6 * w.neu[0] : w.danach.ziel - 0.8 * w.neu[0],
              wo = `Breite ${b} ${w.hs} zu ${w.neu}`;
            assert.ok(film.einblenden < film.bereit - 0.4, `${wo}: erst nach ${film.einblenden} von ${film.bereit} s`);
            assert.ok(links >= rechts({ cx: da.kam.cx, S }, sicht), `${wo}: nächster Platz im Bild`);
          }
    }
});
test("Mauer und Berg versperren den Weg, auch dem Riesen", () => {
  for (const g of alleGaerten)
    for (const w of etappen(g, loesungen(g)[0], SICHT[0])) if (w.e.art === "mauer") assert.ok(w.e.heran > 1.4 * w.e.weg);
});
test("Film: Am Berg läuft er auf der Flanke und greift bis an den Sattel", () => {
  const e = etappen({ start: ["2"], stationen: [["mauer", "200"], ["loch", "3"]], boegen: [":0.01", "*0.01"] }, [":0.01"], SICHT[0])[0];
  for (const h of [200, 260, 320]) {
    const film = dreheFilm({ ...e, neu: [h], sicht: SICHT[0] }),
      griff = film.ereignisse.find((x) => x.art === "griff"),
      p = film.zeige(griff.t, film.behaelter()).leute[0],
      hand = [p.x + 0.65 * h * Math.sin(p.neig), p.y + 0.65 * h * Math.cos(p.neig)];
    assert.ok(Math.abs(hand[1] - 200) < 0.04 * h && Math.abs(hand[0] - (e.e.X - 24)) < 0.13 * h, `${h} m: Hände bei ${hand.map((x, i) => x - (i ? 200 : e.e.X - 24))}`);
    for (const b of bilder(film)) assert.ok(b.leute[0].y >= hang(e.e, b.leute[0].x) - 0.01 * h || b.leute[0].h < h, "steckt im Berg");
  }
});
test("Film: Füße rutschen nicht, der Wichtel passt in seinen Bogen und durch das Loch", () => {
  const sicht = SICHT[0];
  for (const g of alleGaerten)
    for (const w of etappen(g, loesungen(g)[0], sicht)) {
      const { e } = w,
        alle = bilder(dreheFilm({ ...w, sicht }));
      alle.forEach((b, i) => {
        b.leute.forEach((p, k) => {
          const q = alle[i - 1]?.leute[k];
          // am Boden und gleich groß: Wer sich bewegt, setzt dabei die Füße
          if (q && p.h === q.h && p.y === 0 && q.y === 0 && !p.knie && Math.abs(p.x - q.x) > 0.012 * p.h) assert.ok(Math.abs(p.gang - q.gang) > 0.01 || p.bein, `${e.art} ${e.A}: rutscht in Bild ${i}`);
          if (e.art === "loch" && p.x > e.nah && p.x < e.fern) assert.ok(p.h * p.streck <= e.A * 1.001, `Kopf in der Decke: ${p.h * p.streck} von ${e.A}`);
          if (e.art === "mauer" && Math.abs(p.x - e.X) < 0.3 * e.vor && e.A / p.h > 0.2) assert.ok(p.y > 0.85 * e.A, `geht durch die Mauer: ${p.y} von ${e.A}`);
        });
        assert.ok(b.leute[0].h * b.leute[0].streck < BOGEN * b.bogen.h * b.bogen.hoch * 1.06, `Bild ${i}: Bogen zu klein`);
      });
      assert.ok(Math.abs(alle.at(-1).bogen.x - imBogen(e, w.neu[0])) < 1e-6 * e.h + 1e-9);
      assert.ok(Math.abs(alle.at(-1).bogen.h / w.neu[0] - 1) < 1e-6);
    }
});
test("Film: Scheitern endet vor dem Hindernis, ohne Sprung und in höchstens sechs Sekunden", () => {
  const sicht = SICHT[0];
  for (const g of alleGaerten)
    for (const folge of jedeLage(g)) {
      const w = etappen(g, folge, sicht).at(-1),
        i = folge.length,
        rest = [...g.boegen];
      for (const b of folge) rest.splice(rest.indexOf(b), 1);
      for (const b of rest) {
        const hs = folge.reduce((h, x) => h.map((y) => wirke(y, x)), g.start.map(lies)),
          x = schritt(g, i, hs, b);
        if (!x.grund) continue;
        const film = dreheFilm({ ...w, neu: x.groessen.map(wert), grund: x.grund, wer: x.wer, danach: null, sicht }),
          alle = bilder(film),
          wo = `${g.stationen[i]} ${x.groessen.map(wert)}`;
        ruhig(alle, wo);
        assert.ok(film.bereit < 6 + 2.5 * x.wer, `${wo}: ${film.bereit} s`);
        assert.ok(alle.at(-1).leute[x.wer].x < w.e.fern, wo);
      }
    }
});
test("Film: Ist er viel zu groß, bleibt er vor dem winzigen Hindernis stehen, und ein Fähnchen zeigt es erst nach dem Verwandeln", () => {
  for (const station of [["loch", "0.3"], ["teich", "0.8", "1"], ["kirsche", "0.8"]]) {
    const [w] = etappen({ start: ["2"], stationen: [station], boegen: ["*10"] }, [], SICHT[0]),
      film = dreheFilm({ ...w, neu: [20], grund: "gross", sicht: SICHT[0] }),
      winzling = etappen({ start: ["20"], stationen: [station], boegen: ["*0.01"] }, [], SICHT[0])[0];
    assert.ok(film.fahne(2) === 0 && film.fahne(20) === 1, station[0]);
    assert.equal(dreheFilm({ ...winzling, neu: [0.2], grund: "klein", sicht: SICHT[0] }).fahne(20), 1);
    assert.ok(film.zeige(1e9, film.behaelter()).leute[0].x < w.e.nah - 0.3 * 20, station[0]);
  }
});
