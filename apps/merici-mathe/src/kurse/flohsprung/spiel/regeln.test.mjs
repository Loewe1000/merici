import assert from "node:assert/strict";
import { test } from "node:test";
import { ARTEN, KAPITEL } from "./level.js";
import * as R from "./regeln.js";
import { planZu, rat, tipp } from "./tipps.js";
import { baueSchreibweise, BRUECHE, schreibe } from "../../spielwerk/schreibweise.js";

const LEVEL = KAPITEL.flatMap((k) => k.level),
  FEST = LEVEL.filter((l) => !l.zufall),
  weiten = (text) => text.split(" ").map((t) => ({ z: Number(t.split("/")[0]), n: Number(t.split("/")[1]) })),
  saaten = Array.from({ length: 60 }, (_, i) => i * 977 + 3);
/** Anteil der Kinder, die in höchstens `bis` Versuchen gewinnen */
const quote = (lage, kind, bis, n = 200) => Array.from({ length: n }, (_, i) => R.versucheBis(lage, kind, i + 1,
  bis)).filter((x) => x <= bis).length / n;

test("Zahlen lesen und schreiben", () => {
  for (const [f, w] of [["3/4", 90], ["1 1/4", 150], ["2", 240], ["0,75", 90], ["150%", 180], ["2,(6)", 320], ["0,(3)", 40], ["0,8(3)",
    100], ["1,875", 225]]) assert.equal(R.wertVon(f), w, f);
  assert.throws(() => R.wertVon("1/7"));
  for (const w of [90, 150, 240, 320, 100]) assert.equal(R.wertVon(R.form(w)), w);
  for (const w of [40, 90, 120, 150, 225, 320]) for (const f of R.schreibweisen(w, "begdpu")) assert.equal(R.wertVon(f), w, f);
});

test("Sprungfolgen behalten den eingestellten Nenner", () => {
  assert.deepEqual(R.folge(3, { z: 3, n: 4 }).map((s) => s.z + "/" + s.n), ["3/4", "6/4", "9/4", "12/4"]);
  assert.deepEqual(R.folge(3, { z: 4, n: 5 }, "rechts").map((s) => s.z + "/" + s.n), ["11/5", "7/5", "3/5"]);
  assert.equal(R.folge(3, { z: 1, n: 12 }).length, 36);
  assert.equal(R.folge(1, { z: 3, n: 2 }).length, 0);
});

test("Gründe: Netz, müde, daneben, zu viele Sprünge, zu lange Weite", () => {
  const l = LEVEL.find((x) => x.id === "floh-7");
  assert.equal(R.versuche(l, weiten("3/4 5/8")).sieg, true);
  const netz = R.versuche(l, weiten("3/8 5/8"));
  assert.deepEqual([netz.grund.art, netz.grund.floh, netz.floehe[0].sprung.length], ["netz", 0, 1]);
  const zuviel = R.versuche(LEVEL.find((x) => x.id === "floh-6"), weiten("3/4 2/5"));
  assert.deepEqual([zuviel.grund.art, zuviel.grund.spruenge], ["zuviel", 11]);
  const eins = { ende: 2, fliegen: ["1 1/4"], spruenge: 9 },
    g = R.versuche(eins, weiten("6/5")).grund;
  assert.deepEqual([g.art, g.abstand, g.zuweit, g.nr], ["daneben", 6, false, 0]);
  assert.equal(R.versuche(eins, weiten("4/3")).grund.zuweit, true);
  const rechts = { ende: 3, floehe: ["rechts"], fliegen: ["2"], spruenge: 9 };
  assert.equal(R.versuche(rechts, weiten("6/5")).grund.zuweit, true); // von rechts liegt „zu weit“ links von der Fliege
  // müde nur, wer nicht ankommt: mit 1/8 träfe der Floh die Fliege bei 15/8, die Sprünge sind aber verbraucht
  const lang = LEVEL.find((x) => x.id === "floh-3"),
    muede = R.versuche(lang, weiten("1/8"));
  assert.deepEqual([muede.grund.art, muede.floehe[0].sprung.length, muede.floehe[0].muede], ["muede", 8, true]);
  assert.equal(R.versuche(lang, weiten("3/8")).floehe[0].muede, false);
  assert.equal(R.versuche({ ende: 1, fliegen: ["1/2"], spruenge: 9 }, weiten("3/2")).grund.art, "keiner");
});

test("Rückmeldung bei einem Floh: zwischen welchen Landungen die Fliege sitzt, ohne die Lücke zu nennen", () => {
  const nenne = (id, w) => R.versuche(LEVEL.find((x) => x.id === id), weiten(w)).grund,
    wo = (g) => [g.davor?.z ?? null, g.danach?.z ?? null];
  assert.deepEqual(wo(nenne("floh-3", "3/4")), [6, 9]);
  assert.deepEqual(wo(nenne("floh-2", "2/3")), [4, 6]);
  assert.deepEqual(wo(nenne("floh-3", "4/2")), [null, 4]);
  assert.deepEqual(wo(nenne("floh-2", "3/2")), [3, null]);
  for (const l of FEST.filter((x) => !x.floehe))
    for (const w of R.WEITEN) {
      const g = R.versuche(l, [w]).grund;
      if (g?.art !== "daneben") continue;
      const f = R.werte(l).fliegen[g.fliege];
      assert.ok(g.offen && (!g.davor || g.davor.wert < f) && (!g.danach || g.danach.wert > f));
      // wer eine genannte Zahl abschreibt, gewinnt höchstens im ersten Level
      if (l.id !== "floh-1") for (const x of R.genannt(g)) assert.ok(!R.loesungen(l).some((s) => R.weite(s.weiten[0]) === x), l.id);
    }
});

test("Der Startwert gehört in keinem Level zur Lösung und klebt mit zwei Flöhen nie sofort", () => {
  for (const l of FEST) {
    assert.ok(R.loesungen(l).every((s) => s.weiten.every((w) => R.weite(w) !== R.weite(R.START))), l.id);
    assert.ok(R.versuche(l, R.kopf(l).map(() => R.START)).floehe.every((f) => !f.klebt), l.id);
  }
});

test("Netze entscheiden: ohne sie gäbe es in allen Leveln mit Netz weitere Lösungen", () => {
  for (const l of FEST.filter((x) => x.spinnen)) assert.ok(R.loesungen({ ...l, spinnen: [] }).length > R.loesungen(l).length, l.id);
});

test("jedes feste Level ist schaffbar, das Ziel steht im Text, höchstens zwei Lösungen", () => {
  for (const l of FEST) {
    const s = R.loesungen(l);
    assert.ok(s.length >= 1 && s.length <= 2, l.id + " " + s.length);
    assert.equal(R.versuche(l, s[0].weiten).sieg, true);
    assert.ok(l.text.includes(l.spruenge + " Sprüngen") || l.text.includes(l.spruenge + " Sprünge."), l.id);
    if (l.id !== "floh-1") assert.equal(R.billig(l), false, l.id + ": Ablesen genügt");
  }
});

test("ohne Mathematik gelingt es selten, mit Rechnen fast immer", () => {
  for (const l of FEST.slice(1)) {
    assert.ok(R.versucheBis(l, "rechnet", 1, 5) <= 5, l.id);
    for (const kind of ["liestAb", "schreibtAb", "faul"]) assert.equal(R.versucheBis(l, kind, 1, 3), Infinity, `${l.id} ${kind}`);
    for (const kind of ["raet", "probiert"]) assert.ok(quote(l, kind, 5) < 0.2, `${l.id} ${kind}`);
  }
});

test("neue Leinen: schaffbar, nicht abzulesen, gut zu sehen", () => {
  for (const art of ARTEN) {
    let naiv = 0;
    for (const x of saaten) {
      const l = R.erzeuge(x, art),
        { fliegen, spinnen } = R.werte(l),
        s = R.loesungen(l);
      assert.ok(s.length >= 1);
      assert.deepEqual(l, R.erzeuge(x, art));
      assert.equal(new Set([...fliegen, ...spinnen]).size, art.fliegen + art.spinnen);
      const alle = [...fliegen, ...spinnen].sort((a, b) => a - b);
      assert.ok(alle.every((w, i) => !i || w - alle[i - 1] >= 20));
      assert.equal(R.billig(l), false);
      assert.ok(R.versucheBis(l, "rechnet", 1, 6) <= 6);
      assert.ok(s.every((q) => q.weiten.every((w) => R.weite(w) !== R.weite(R.START))));
      assert.ok(R.versuche(l, R.kopf(l).map(() => R.START)).floehe.every((f) => !f.klebt));
      naiv += quote(l, "probiert", 5, 10);
    }
    assert.ok(naiv / saaten.length < 0.1);
  }
});

test("Leveltexte", () => {
  assert.equal(new Set(LEVEL.map((l) => l.id)).size, LEVEL.length);
  assert.equal(LEVEL.at(-1).zufall, true);
  for (const l of LEVEL)
    for (const t of [l.name, l.text, l.tipp, l.neu ?? "", l.tippUnecht ?? ""]) {
      assert.ok(t.length <= 112, l.id + " " + t.length);
      assert.doesNotMatch(t, /[—–*]| - /);
    }
  for (const l of LEVEL) assert.ok(l.name.length <= 16);
});

test("Brüche über 1 umschreiben: nur sie ändern sich, der Nenner bleibt", () => {
  const je = (art, paare) => paare.forEach(([a, b]) => assert.equal(schreibe(a, art), b, `${art} ${a}`));
  je("unecht", [["1 1/3", "4/3"], ["2 2/3", "8/3"], ["1 2/4", "6/4"], ["1 2/5 und 3/5", "7/5 und 3/5"]]);
  je("gemischt", [["8/5", "1 3/5"], ["6/4", "1 2/4"], ["15/8", "1 7/8"], ["1 1/3", "1 1/3"]]);
  for (const art of ["unecht", "gemischt"]) je(art, ["3/4", "2", "8/4", "4/4", "0,75", "150%", "2,(6)", "Mit 2 Sprüngen"].map((x) => [x, x]));
  assert.equal(schreibe("8/5 und 1 1/5"), "8/5 und 1 1/5");
});

test("beide Schreibweisen: gleicher Wert, keine zwei Schilder gleich, die Mischung bleibt", () => {
  const passt = (l, art) => {
    const alt = [...l.fliegen, ...(l.spinnen ?? [])],
      neu = alt.map((x) => schreibe(x, art));
    assert.deepEqual(neu.map(R.wertVon), alt.map(R.wertVon), l.id);
    assert.equal(new Set(neu).size, neu.length, l.id);
    for (const x of neu) if (art === "unecht") assert.doesNotMatch(x, / /);
      else if (x.includes("/")) assert.ok(x.includes(" ") || R.wertVon(x) < R.GANZ, x);
    return neu;
  };
  for (const art of ["unecht", "gemischt"]) {
    for (const l of FEST) passt(l, art);
    let bunt = 0;
    for (const x of saaten) for (const a of ARTEN) if (passt(R.erzeuge(x, a), art).some((f) => /[,%]/.test(f))) bunt++;
    assert.ok(bunt / (saaten.length * ARTEN.length) > 0.9, `${art}: ${bunt} Leinen mit Dezimalzahl oder Prozent`);
  }
  // Der Tipp nennt bei unechten Brüchen nie zweimal dieselbe Zahl als Umwandlung („4/3 sind 4/3“)
  for (const l of LEVEL) assert.doesNotMatch(schreibe(l.tippUnecht ?? l.tipp, "unecht"), /(\S+) sind \1/, l.id);
  // und rät nicht, alles in einem Nenner zu schreiben, der schon auf allen Schildern steht
  const nenner = { Drittel: 3, Viertel: 4, Fünftel: 5, Achtel: 8 };
  for (const l of FEST) {
    const rat = /^Schreib alle .*?als (\S+?)\./.exec(l.tippUnecht ?? l.tipp)?.[1];
    if (rat) assert.ok(l.fliegen.some((x) => !schreibe(x, "unecht").endsWith("/" + nenner[rat])), l.id);
  }
});

test("Schreibweise: Lehrkraft vor Kind, sonst schaltet der Eintrag um und merkt es sich", () => {
  let heft = {},
    neu = 0;
  const r = { lies: () => heft, merke: (x) => (heft = { ...heft, ...x }), klang: { tipp() {} }, fuehrt: () => false, karteZu() {} },
    baue = (einstellungen) => baueSchreibweise(r, { einstellungen }, () => neu++),
    frei = baue();
  assert.equal(frei.art(), undefined);
  assert.equal(frei.mehr()[0].text, "Unechte Brüche zeigen");
  frei.mehr()[0].tu();
  assert.deepEqual([heft, frei.art(), neu], [{ brueche: "unecht" }, "unecht", 1]);
  assert.equal(frei.mehr()[0].text, "Gemischte Zahlen zeigen");
  for (const { id } of BRUECHE.werte) assert.deepEqual([baue({ brueche: id }).art(), baue({ brueche: id }).mehr()], [id, []]);
  assert.equal(baue({ brueche: "quatsch" }).art(), "unecht"); // Unbekanntes zählt wie nichts festgelegt
  // ohne Bruch über 1 im Level gibt es nichts umzuschalten
  const da = (id) => LEVEL.find((l) => l.id === id);
  assert.equal(frei.mehr([...da("floh-6").fliegen, ...da("floh-6").spinnen]).length, 0);
  for (const id of ["floh-1", "floh-4", "floh-7"]) assert.equal(frei.mehr(da(id).fliegen).length, 1, id);
  assert.deepEqual([frei.mehr(false), frei.mehr(["3/4", "2", "8/4", "150%"])], [[], []]);
});

// ---------- Tippstufen ----------
const alle = (l) => R.kopf(l).length === 1 ? R.WEITEN.map((w) => [w]) : R.WEITEN.flatMap((a) => R.WEITEN.map((b) => [a, b])),
  TIPPLEVEL = [...FEST, ...ARTEN.flatMap((a) => [3, 980, 4000].map((s) => ({ ...R.erzeuge(s, a), id: "Zufall " + s })))],
  gleich = (a, b) => R.weite(a) === R.weite(b);

test("Tipps zu jeder Einstellung: Der Plan dahinter gewinnt, die genannten Fliegen, Netze und Sprünge stimmen", () => {
  for (const l of TIPPLEVEL) {
    const { fliegen, spinnen } = R.werte(l);
    for (const ws of alle(l)) {
      const t = rat(l, ws), wo = `${l.id} ${ws.map((w) => w.z + "/" + w.n)}`;
      if (t.art === "los") {
        assert.equal(R.versuche(l, ws).sieg, true, wo);
        continue;
      }
      assert.equal(R.versuche(l, ws).sieg, false, wo);
      // Mit der gesuchten Weite für diesen Floh gibt es eine Lösung, mit der eingestellten nicht
      const plan = planZu(l, ws), wege = (w) => R.folge(l.ende, w, R.kopf(l)[t.floh]).map((s) => s.wert);
      assert.equal(R.versuche(l, plan).sieg, true, wo);
      assert.ok(gleich(plan[t.floh], t.w) && !gleich(ws[t.floh], t.w), wo);
      if (t.fertig >= 0) assert.ok(gleich(ws[t.fertig], plan[t.fertig]), wo);
      assert.ok(t.fliegen.length > 1 && t.fliegen.every((x) => wege(t.w).includes(fliegen[x])), wo);
      if (t.art === "netz") assert.ok(wege(ws[t.floh]).includes(spinnen[t.netz]), wo);
      if (t.art === "viele") assert.ok(t.spruenge === wege(ws[t.floh]).length && !wege(ws[t.floh]).some((x) => spinnen.includes(x)), wo);
      if (t.art === "sprung" || t.art === "nenner") assert.ok(t.nr > 1 && wege(t.w)[t.nr - 1] === fliegen[t.bei], wo);
      // Was er schon trifft, sieht man nach diesem Versuch auch auf der Leine, und das sagen die Texte
      const da = R.versuche(l, ws).floehe[t.floh], hat = (x) => da.sprung.some((s) => s.wert === fliegen[x]);
      assert.ok(t.schon.every(hat) && !t.fehlt.some(hat) && t.schon.length + t.fehlt.length === t.fliegen.length, wo);
      const zwei = tipp(l, ws, 2).text, drei = tipp(l, ws, 3);
      if (/trifft (Rot|Blau|der Floh) (seine|beide|alle)/.test(zwei)) assert.ok(!t.fehlt.length, wo + zwei);
      if (/ käme /.test(zwei)) assert.ok(t.fehlt.length && (da.klebt || da.muede), wo + zwei);
      if (/da bleiben für/.test(drei.text)) { // auch mit der gesuchten Weite des anderen reichen die Sprünge nicht
        const an = plan[1 - t.floh];
        assert.ok(R.folge(l.ende, ws[t.floh], R.kopf(l)[t.floh]).length + R.folge(l.ende, an, R.kopf(l)[1 - t.floh]).length > l.spruenge, wo);
      }
      if (/ schon die /.test(zwei)) assert.ok(t.schon.length && t.fehlt.length, wo + zwei);
      if (t.fertig >= 0 && t.schon.length && !da.klebt && !da.muede && t.fehlt.length) assert.match(zwei, / schon die /, wo);
      // Stufe 3 nennt nie nur eine Fliege, die er schon hat, solange eine andere fehlt
      if ((t.art === "sprung" || t.art === "nenner") && t.fehlt.length)
        assert.ok(drei.fliegen.some((x) => t.fehlt.includes(x)), wo + drei.text);
      assert.ok(l.id.startsWith("Zufall") || R.kopf(l).length === 1 || t.fliegen.length < fliegen.length, wo);
    }
  }
});
test("Tippstufe 3 nennt nie die gesuchte Weite, und ihr zu folgen führt zum Ziel", () => {
  for (const l of TIPPLEVEL) {
    const ws = R.kopf(l).map(() => R.START);
    let mal = 0;
    for (; rat(l, ws).art !== "los"; mal++) {
      const t = rat(l, ws), zahlen = [], x = tipp(l, ws, 3, (form) => (zahlen.push(form), form));
      // Genannt werden nur Zahlen, die auf Schildern stehen oder schon eingestellt sind
      for (const form of zahlen) assert.ok([...l.fliegen, ...(l.spinnen ?? []), ...ws.map((w) => `${w.z}/${w.n}`)].includes(form), `${l.id} ${form}`);
      const rest = zahlen.sort((a, b) => b.length - a.length).reduce((s, form) => s.replace(form, ""), x.text);
      assert.doesNotMatch(rest, new RegExp(`${t.w.z}/${t.w.n}|Zähler ${t.w.z}\\b`), l.id);
      assert.ok(x.fliegen.length === 1 || /^(Stell .* Er|Rot|Blau) soll .* fangen und .* landen/.test(x.text), l.id);
      ws[t.floh] = t.w; // Das Kind rechnet die Weite aus der Sprungzahl aus
    }
    assert.equal(mal, R.kopf(l).length, l.id);
    assert.equal(R.versuche(l, ws).sieg, true, l.id);
  }
});
test("Tipptexte: kurz, zwei Sätze, ohne Lücken", () => {
  for (const l of TIPPLEVEL) for (const ws of alle(l).filter((_, i) => i % 7 === 0)) for (const stufe of [2, 3]) {
    const { text } = tipp(l, ws, stufe);
    assert.ok(text.length <= 150 && !/undefined|NaN|[—–*]/.test(text), `${text.length}: ${text}`);
  }
});
test("Nennt Stufe 1 das Paar schon, gibt Stufe 2 die Strecken dorthin", () => {
  const je = (id, art) => {
    const l = LEVEL.find((x) => x.id === id);
    return tipp(l, R.kopf(l).map(() => R.START), 2, (form, eigen) => (eigen ? form : schreibe(form, art))).text;
  };
  assert.equal(je("floh-5"), "Für Rot sind es bis 1 1/3 genau 4/3 und bis 2 2/3 genau 8/3. Welche Weite passt in beide und meidet das Netz bei 2/3?");
  assert.equal(je("floh-8"),
    "Von 3 aus sind es bis 1 2/5 genau 8/5 und bis 3/5 genau 12/5. Welche Weite passt in beide und meidet das Netz bei 1 4/5?");
  assert.doesNotMatch(je("floh-5", "unecht"), /(\S+) genau \1/);
  assert.match(je("floh-4"), /^Rot kann die Fliegen bei/);
});
