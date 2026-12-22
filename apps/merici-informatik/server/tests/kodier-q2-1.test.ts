// Q2, Kapitel 1 Automaten: jede Übung ist erzeugbar, die Lösung wird aus dem gezeigten Automaten nachgerechnet (mit einer
// unabhängigen Auswertung der Sprachbeschreibung), eine falsche Antwort fällt durch, und die Aufgaben sind vielfältig.
// npx tsx --test server/tests/kodier-q2-1.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { getBlockDef, taskFromSeed, contentKey } from "../../src/content/index.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { ortVon } from "../../src/content/kodier/gliederung.ts";
import type { Anzeige, Aufgabe, AufgabeK, AufgabeO, AufgabeS } from "../../src/content/kodier/aufgaben.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { zufall } from "../../src/content/kodier/zufall.ts";
import { deaAkzeptiert, deaLauf, mealyLauf, minimaleZustaende, wortText, woerterVonBis, zaehlAutomat, zufallsDea, zufallsMealy } from "../../src/content/kodier/kapitel/q2-1-automaten.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 5 + 1);
const eintraege = KATALOG.filter((e) => e.ort?.startsWith("q2-1-"));
const hol = <A extends Aufgabe>(id: string, seed: number): A => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as A;

type Graph = Extract<Anzeige, { art: "graph" }>;
const graphVon = (a: Aufgabe): Graph => {
  const reiz = "reiz" in a ? (a as { reiz?: Anzeige | readonly Anzeige[] }).reiz : undefined;
  const g = (Array.isArray(reiz) ? reiz : [reiz]).find((x): x is Graph => x?.art === "graph") ?? (a.info?.anzeige?.art === "graph" ? a.info.anzeige : undefined);
  assert.ok(g, `${a.id}: kein Graph`);
  return g;
};
const richtigText = (a: AufgabeS): string => a.optionen.find((o) => o.id === a.richtig)!.text;
const richtigeTexte = (a: AufgabeS): string[] => (a.richtigMehrere ?? [a.richtig]).map((id) => a.optionen.find((o) => o.id === id)!.text);

// ---------------------------------------------------------------------------------------------------------------------
// Unabhängige Auswertung: Automat aus dem Graphen lesen, Sprache aus ihrer Beschreibung

interface GeleseneDea {
  start: string;
  enden: string[];
  alphabet: string[];
  zustaende: string[];
  delta: Record<string, Record<string, string>>;
}
function leseDea(g: Graph, ergaenzt: Record<string, Record<string, string>> = {}): GeleseneDea {
  const delta: Record<string, Record<string, string>> = {};
  for (const k of g.knoten) delta[k.id] = {};
  const zeichen = new Set<string>();
  for (const k of g.kanten) for (const c of (k.text ?? "").split(", ")) {
    assert.equal(delta[k.von][c], undefined, `doppelter Pfeil ${k.von} ${c}`);
    delta[k.von][c] = k.nach;
    zeichen.add(c);
  }
  for (const [s, r] of Object.entries(ergaenzt)) Object.assign(delta[s], r);
  const alphabet = [...zeichen].sort();
  return { start: g.knoten.find((k) => k.start)!.id, enden: g.knoten.filter((k) => k.ende).map((k) => k.id), alphabet, zustaende: g.knoten.map((k) => k.id), delta };
}
const lauf = (d: GeleseneDea, w: string, start = d.start): string[] => {
  const p = [start];
  for (const c of w) p.push(d.delta[p[p.length - 1]][c]);
  return p;
};
const akz = (d: GeleseneDea, w: string, enden = d.enden): boolean => enden.includes(lauf(d, w).at(-1)!);
const vollstaendig = (d: GeleseneDea): boolean => d.zustaende.every((s) => d.alphabet.every((c) => d.delta[s][c] !== undefined));
const worte = (ab: readonly string[], max: number, min = 0) => woerterVonBis(ab, min, max);

const anzahl = (w: string, x: string) => [...w].filter((c) => c === x).length;
const ZAHL: Record<string, number> = { einem: 1, zwei: 2, drei: 3 };
/** Die Sprachbeschreibung als Prüfung, unabhängig vom Generator */
function sprachPruefung(satz: string): (w: string) => boolean {
  let m: RegExpExecArray | null;
  if ((m = /^Wörter, die (nicht )?auf (\S\S) enden$/.exec(satz))) return (w) => w.endsWith(m![2]) !== !!m![1];
  if ((m = /^Wörter (gerader|ungerader) Länge$/.exec(satz))) return (w) => (w.length % 2 === 0) === (m![1] === "gerader");
  if ((m = /^Wörter mit einer (geraden|ungeraden) Anzahl (\S)$/.exec(satz))) return (w) => (anzahl(w, m![2]) % 2 === 0) === (m![1] === "geraden");
  if ((m = /^Wörter, die (\S\S) (nicht )?enthalten$/.exec(satz))) return (w) => w.includes(m![1]) !== !!m![2];
  if ((m = /^Wörter, die als Binärzahl gelesen (nicht )?durch 3 teilbar sind$/.exec(satz))) return (w) => ((w === "" ? 0 : parseInt(w, 2)) % 3 === 0) !== !!m![1];
  if ((m = /^Wörter, bei denen die Anzahl der (\S) (nicht )?durch 3 teilbar ist$/.exec(satz))) return (w) => (anzahl(w, m![1]) % 3 === 0) !== !!m![2];
  if ((m = /^Wörter ohne (\S)$/.exec(satz))) return (w) => anzahl(w, m![1]) === 0;
  if ((m = /^Wörter mit höchstens (einem|zwei) (\S)$/.exec(satz))) return (w) => anzahl(w, m![2]) <= ZAHL[m![1]];
  if ((m = /^Wörter mit mindestens (einem|zwei|drei) (\S)$/.exec(satz))) return (w) => anzahl(w, m![2]) >= ZAHL[m![1]];
  if ((m = /^Wörter mit genau (einem|zwei) (\S)$/.exec(satz))) return (w) => anzahl(w, m![2]) === ZAHL[m![1]];
  if ((m = /^Wörter, die mit (\S{1,2}) beginnen$/.exec(satz))) return (w) => w.startsWith(m![1]);
  assert.fail(`Sprachbeschreibung nicht erkannt: ${satz}`);
};
/** Die Sprache aus dem Auftrag „… alle <Sprache> akzeptieren“ */
const spracheAusAuftrag = (auftrag: string): string => /alle (Wörter.*?) (?:akzeptieren|erkennen|bauen)/.exec(auftrag)![1].replace(/\.$/, "");
const spracheAusBauAuftrag = (auftrag: string): string => /alle (Wörter.*?) bauen/.exec(auftrag)![1];

// ---------------------------------------------------------------------------------------------------------------------
// Mealy: Automat aus dem Graphen lesen

interface GeleseneMealy {
  start: string;
  delta: Record<string, Record<string, string>>;
  lambda: Record<string, Record<string, string>>;
}
function leseMealy(g: Graph): GeleseneMealy {
  const delta: Record<string, Record<string, string>> = {};
  const lambda: Record<string, Record<string, string>> = {};
  for (const k of g.knoten) (delta[k.id] = {}), (lambda[k.id] = {});
  for (const k of g.kanten) for (const p of (k.text ?? "").split(", ")) {
    const [e, a] = p.split("/");
    assert.equal(delta[k.von][e], undefined, `doppelter Pfeil ${k.von} ${e}`);
    delta[k.von][e] = k.nach;
    lambda[k.von][e] = a;
  }
  return { start: g.knoten.find((k) => k.start)!.id, delta, lambda };
}
const mlauf = (m: GeleseneMealy, w: readonly string[], start = m.start) => {
  const zustaende = [start];
  const aus: string[] = [];
  for (const e of w) {
    const s = zustaende.at(-1)!;
    aus.push(m.lambda[s][e]);
    zustaende.push(m.delta[s][e]);
  }
  return { zustaende, aus };
};
const bit = (b: boolean) => (b ? "1" : "0");
/** Beschreibung eines Mealy-Automaten als Funktion, unabhängig vom Generator */
function mealyFunktion(satz: string): (w: readonly string[]) => string[] {
  let m: RegExpExecArray | null;
  if ((m = /^Er gibt 1 aus, wenn die letzten beiden Eingabezeichen (\S)(\S) sind, sonst 0$/.exec(satz))) return (w) => w.map((c, i) => bit(i >= 1 && w[i - 1] === m![1] && c === m![2]));
  if ((m = /^Er gibt bei jedem (zweiten|dritten) (\S) eine 1 aus, sonst 0$/.exec(satz))) {
    const n = m[1] === "zweiten" ? 2 : 3;
    return (w) => {
      let k = 0;
      return w.map((c) => (c === m![2] ? bit(++k % n === 0) : "0"));
    };
  }
  if ((m = /^Er gibt nach jedem Zeichen 1 aus, wenn bisher eine ungerade Anzahl (\S) gelesen wurde, sonst 0$/.exec(satz))) return (w) => w.map((_, i) => bit(w.slice(0, i + 1).filter((c) => c === m![1]).length % 2 === 1));
  if ((m = /^Er gibt 1 aus, wenn das Zeichen anders ist als das davor, sonst 0 \(vor dem ersten Zeichen gilt (\S)\)$/.exec(satz))) return (w) => w.map((c, i) => bit(c !== (i === 0 ? m![1] : w[i - 1])));
  if (satz === "Er gibt das vorige Eingabezeichen aus (am Anfang 0)") return (w) => w.map((_, i) => (i === 0 ? "0" : w[i - 1]));
  if ((m = /^Er gibt das vorige Eingabezeichen aus, (\S) als 0 und (\S) als 1 \(am Anfang 0\)$/.exec(satz))) return (w) => w.map((_, i) => (i === 0 ? "0" : w[i - 1] === m![1] ? "0" : "1"));
  if (satz === "Er addiert 1 zu einer Binärzahl, die mit dem niedrigsten Bit zuerst eingegeben wird")
    return (w) => {
      let u = 1;
      return w.map((c) => {
        const s = Number(c) + u;
        u = s > 1 ? 1 : 0;
        return String(s % 2);
      });
    };
  if (satz === "Er gibt jedes Bit umgekehrt aus") return (w) => w.map((c) => (c === "0" ? "1" : "0"));
  assert.fail(`Mealy-Beschreibung nicht erkannt: ${satz}`);
}
/** Eingabewort aus dem Auftrag: einzelne Zeichen oder Wörter mit Komma */
const eingabeWort = (t: string): string[] => (t.includes(", ") ? t.split(", ") : [...t]);
const alleWoerter = (ab: readonly string[], max: number): string[][] => worte(ab, max).map((w) => [...w]);

// ---------------------------------------------------------------------------------------------------------------------

test("Katalog: 5 bis 7 Übungen je Unterkapitel, Erarbeitung zuerst, Formate gemischt", () => {
  const nachOrt = new Map<string, typeof eintraege>();
  for (const e of eintraege) nachOrt.set(e.ort!, [...(nachOrt.get(e.ort!) ?? []), e]);
  assert.equal(nachOrt.size, 5);
  for (const [ort, liste] of nachOrt) {
    assert.ok(ortVon(ort));
    assert.ok(liste.length >= 5 && liste.length <= 7, `${ort}: ${liste.length} Übungen`);
    assert.ok(new Set(liste.map((e) => e.format)).size >= 3, `${ort}: mindestens drei Formate`);
    assert.ok(hol(liste[0].id, 1).info, `${ort}: die erste Übung ist eine Erarbeitung mit Info-Kasten`);
  }
  assert.equal(eintraege.length, 34 - 1);
  assert.ok(eintraege.some((e) => e.id === "q2-dea-wort-akzeptiert"), "die Beispielübung bleibt");
});

test("Jede Übung: erzeugbar, Texte frei von Gedankenstrichen, drei Tipps, Lösung richtig, falsche Antwort falsch", () => {
  const codes = new Set<string>();
  for (const e of eintraege) {
    for (const seed of SEEDS) {
      const a = hol(e.id, seed);
      assert.equal(a.id, e.id);
      assert.equal(a.format, e.format);
      const texte = [a.titel, a.auftrag, a.erklaerung, ...a.tipps, a.info?.titel ?? "", ...(a.info?.absaetze ?? []), a.regel?.titel ?? "", ...(a.regel?.schritte ?? [])];
      for (const t of texte) {
        assert.ok(!/—| – /.test(t), `${e.id}: Gedankenstrich in „${t}“`);
        assert.ok(!/undefined|NaN|\[object/.test(t), `${e.id}: ${t}`);
      }
      assert.ok(a.auftrag.length <= 160, `${e.id}: Auftrag zu lang (${a.auftrag.length})`);
      assert.equal(new Set(a.tipps).size, 3, `${e.id}: drei verschiedene Tipps`);
      assert.ok(pruefeEingaben(a, richtigeAntwort(a)).richtig, `${e.id} seed ${seed}: richtige Antwort wird nicht angenommen`);
      for (const v of [0, 1, 2]) {
        const p = pruefeEingaben(a, falscheAntwort(a, v));
        assert.ok(!p.richtig, `${e.id} seed ${seed}: falsche Antwort gilt als richtig`);
        assert.ok(p.hinweis && !/—| – |Falsch/.test(p.hinweis), `${e.id}: Hinweis „${p.hinweis}“`);
        const art = fehlerArt(a, p);
        assert.ok(art, `${e.id}: Fehlerart`);
        assert.ok(art.tag !== "Antwort falsch" && art.tag.length >= 3 && art.tag.length <= 40, `${e.id}: Stichwort „${art.tag}“ zu ${p.fehlercode}`);
      }
      if (a.format === "S")
        for (const o of a.optionen)
          if (o.id !== a.richtig && !a.richtigMehrere?.includes(o.id)) {
            assert.ok(o.hinweis && o.fehlercode, `${e.id}: falsche Option „${o.text}“ ohne Hinweis`);
            assert.ok(!/—| – |Falsch/.test(o.hinweis), `${e.id}: ${o.hinweis}`);
            const art = fehlerArt(a, { richtig: false, fehlercode: o.fehlercode, hinweis: o.hinweis });
            assert.ok(art && art.tag !== "Antwort falsch" && art.tag.length <= 40, `${e.id}: Fehlercode ${o.fehlercode} braucht ein Stichwort in TAGS`);
            codes.add(o.fehlercode!);
          }
      if (a.format === "S") assert.equal(new Set(a.optionen.map((o) => o.text)).size, a.optionen.length, `${e.id} seed ${seed}: doppelte Optionen`);
      if (a.format === "S") assert.ok(a.optionen.length >= 2 && a.optionen.length <= 5, `${e.id}: ${a.optionen.length} Optionen`);
    }
  }
  assert.ok(codes.size >= 20, `nur ${codes.size} Fehlercodes`);
});

test("Vielfalt: mindestens 40 von 60 Seeds ergeben verschiedene Aufgaben", () => {
  for (const e of eintraege) {
    const def = getBlockDef(e.id)!;
    const keys = new Set(SEEDS.map((s) => contentKey(taskFromSeed(def, 1, s), def)));
    assert.ok(keys.size >= 40, `${e.id}: nur ${keys.size} verschiedene Aufgaben in ${SEEDS.length} Seeds`);
  }
});

test("Bausteine: jede DEA-Familie rechnet ihre Sprache, Zustandsbedeutungen und Fehlerzustand stimmen", () => {
  const z = zufall(99);
  const familien = new Set<string>();
  for (let i = 0; i < 500; i++) {
    const d = zufallsDea(z, { mischen: i % 2 === 0 });
    familien.add(d.familie);
    for (const w of woerterVonBis(d.alphabet, 0, 7)) assert.equal(deaAkzeptiert(d, w), d.gehoert(w), `${d.familie} ${d.sprache}: ${w}`);
    const pruef = sprachPruefung(d.sprache);
    for (const w of woerterVonBis(d.alphabet, 1, 6)) assert.equal(pruef(w), d.gehoert(w), `${d.sprache}: ${w}`);
    assert.deepEqual(Object.keys(d.bedeutung).sort(), [...d.zustaende].sort());
    assert.equal(new Set(Object.values(d.bedeutung)).size, d.zustaende.length, `${d.sprache}: Bedeutungen verschieden`);
    for (const s of d.zustaende) for (const c of d.alphabet) assert.ok(d.zustaende.includes(d.delta[s][c]));
    // alle Zustände erreichbar
    const erreicht = new Set(woerterVonBis(d.alphabet, 0, 4).map((w) => deaLauf(d, w).at(-1)));
    assert.equal(erreicht.size, d.zustaende.length, `${d.sprache}: nicht alle Zustände erreichbar`);
    // Fehlerzustand: kein Endzustand erreichbar, alle Pfeile zurück
    if (d.senke) {
      assert.ok(!d.enden.includes(d.senke));
      assert.ok(d.alphabet.every((c) => d.delta[d.senke!][c] === d.senke));
    }
    assert.ok(d.enden.length >= 1 && d.zustaende.length >= 2 && d.zustaende.length <= 5);
  }
  assert.ok(familien.size >= 9, `nur ${familien.size} Familien`);
  // Mealy
  const mf = new Set<string>();
  for (let i = 0; i < 300; i++) {
    const m = zufallsMealy(z, { mischen: i % 2 === 0 });
    mf.add(m.familie);
    const f = mealyFunktion(m.beschreibung);
    for (const w of alleWoerter(m.eingabe, 6)) {
      assert.deepEqual(mealyLauf(m, w).ausgabe, m.funktion(w), `${m.beschreibung}: ${w.join("")}`);
      assert.deepEqual(m.funktion(w), f(w), `${m.beschreibung}: unabhängig ${w.join("")}`);
    }
  }
  assert.ok(mf.size >= 7, `nur ${mf.size} Mealy-Familien`);
});

test("Graphen: lesbar angeordnet (Abstände, kein Pfeil quer durch einen Zustand, alle Pfeile gehören zu Zuständen)", () => {
  const graphen: Graph[] = [];
  for (const e of eintraege) for (const seed of SEEDS.slice(0, 20)) {
    const a = hol(e.id, seed);
    const reiz = "reiz" in a ? (a as { reiz?: Anzeige | readonly Anzeige[] }).reiz : undefined;
    for (const r of Array.isArray(reiz) ? reiz : [reiz]) if (r?.art === "graph") graphen.push(r);
    if (a.info?.anzeige?.art === "graph") graphen.push(a.info.anzeige);
    if (a.format === "S") for (const o of a.optionen) if (o.anzeige.art === "graph") graphen.push(o.anzeige);
  }
  assert.ok(graphen.length > 400);
  for (const g of graphen) {
    const ids = new Set(g.knoten.map((k) => k.id));
    assert.equal(ids.size, g.knoten.length);
    assert.equal(g.knoten.filter((k) => k.start).length, 1, "genau ein Startpfeil");
    for (const a of g.knoten) for (const b of g.knoten) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 100, `${a.id} ${b.id} zu nah`);
    const paare = new Set(g.kanten.map((k) => `${k.von}|${k.nach}`));
    assert.equal(paare.size, g.kanten.length, "eine Kante je Paar");
    for (const k of g.kanten) {
      assert.ok(ids.has(k.von) && ids.has(k.nach) && k.gerichtet);
      if (k.von === k.nach) continue;
      if (paare.has(`${k.nach}|${k.von}`)) continue; // Hin und Rück biegen sich von selbst
      const a = g.knoten.find((x) => x.id === k.von)!;
      const b = g.knoten.find((x) => x.id === k.nach)!;
      for (const c of g.knoten) {
        if (c === a || c === b) continue;
        const t = Math.max(0, Math.min(1, ((c.x - a.x) * (b.x - a.x) + (c.y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2)));
        assert.ok(Math.hypot(a.x + t * (b.x - a.x) - c.x, a.y + t * (b.y - a.y) - c.y) > 45, `${k.von}→${k.nach} läuft durch ${c.id}`);
      }
    }
  }
});

test("q2-1-1: Bestandteile, Ablauf, Tabelle, Wörter, Sprache und Fehlerzustand stimmen mit dem Graphen überein", () => {
  for (const seed of SEEDS) {
    const b = hol<AufgabeS>("q2-dea-bestandteile", seed);
    const d = leseDea(graphVon(b));
    assert.ok(vollstaendig(d));
    if (/Startzustand/.test(b.auftrag)) assert.equal(richtigText(b), d.start);
    else if (/Endzustand|Endzustände/.test(b.auftrag)) assert.deepEqual(richtigeTexte(b).sort(), [...d.enden].sort());
    else if (/Wie viele Zustände/.test(b.auftrag)) assert.equal(richtigText(b), `${d.zustaende.length} Zustände`);
    else assert.equal(richtigText(b), `{${d.alphabet.join(", ")}}`);

    const o = hol<AufgabeO>("q2-dea-ablauf-ordnen", seed);
    const g = leseDea(graphVon(o));
    const w = /Wort (\S+)\./.exec(o.auftrag)![1];
    const p = lauf(g, w);
    const reihe = o.loesung.map((id) => (o.karten.find((k) => k.id === id)!.anzeige as { text: string }).text);
    assert.equal(reihe[0], `Der Automat steht im Startzustand ${g.start}.`);
    assert.equal(reihe[1], `Er liest ${w[0]} und geht von ${p[0]} nach ${p[1]}.`);
    assert.equal(reihe[2], `Er liest ${w[1]} und geht von ${p[1]} nach ${p[2]}.`);
    assert.ok(reihe[4].includes(g.enden.includes(p[2]) ? "wird akzeptiert" : "wird abgelehnt"));

    const t = hol<AufgabeK>("q2-dea-tabelle-lesen", seed);
    const gt = leseDea(graphVon(t));
    t.zeilen.forEach((zeile) => {
      const s = String(zeile[0]).split(" ")[0];
      gt.alphabet.forEach((c, i) => {
        const zelle = zeile[i + 1];
        const ziel = typeof zelle === "string" ? zelle : zelle.erwartet[0];
        assert.equal(ziel, gt.delta[s][c]);
      });
    });
    assert.ok(t.zeilen.flat().some((x) => typeof x !== "string"));

    const m = hol<AufgabeS>("q2-dea-akzeptierte-woerter", seed);
    const gm = leseDea(graphVon(m));
    const ja = richtigeTexte(m);
    assert.ok(ja.length >= 2 && ja.length <= 3);
    for (const o2 of m.optionen) assert.equal(akz(gm, o2.text), ja.includes(o2.text), `${seed}: ${o2.text}`);

    const s = hol<AufgabeS>("q2-dea-sprache-beschreiben", seed);
    const gs = leseDea(graphVon(s));
    const echt = sprachPruefung(richtigText(s));
    for (const w2 of worte(gs.alphabet, 6, 1)) assert.equal(akz(gs, w2), echt(w2), `${richtigText(s)}: ${w2}`);
    for (const opt of s.optionen.filter((x) => x.id !== s.richtig)) {
      const f = sprachPruefung(opt.text);
      const w2 = /Wort ([^\s,.]+)/.exec(opt.hinweis!)![1];
      assert.notEqual(akz(gs, w2), f(w2), `${opt.text}: ${w2} unterscheidet nicht`);
    }

    const f = hol<AufgabeS>("q2-dea-fehlerzustand", seed);
    const gf = leseDea(graphVon(f));
    const tot = gf.zustaende.filter((q) => !worte(gf.alphabet, 5).some((w2) => gf.enden.includes(lauf(gf, w2, q).at(-1)!)));
    assert.deepEqual(tot, [richtigText(f)]);
  }
});

test("q2-1-2: Zustandsfolgen, Reihenfolge, Wort zur Folge, kürzestes Wort und Ablehnung stimmen", () => {
  for (const seed of SEEDS) {
    const a = hol<AufgabeK>("q2-zf-folge-eintragen", seed);
    const g = leseDea(graphVon(a));
    const w = /Wort (\S+)\./.exec(a.auftrag)![1];
    const p = lauf(g, w);
    assert.equal(a.zeilen[0][2], g.start);
    [...w].forEach((c, i) => {
      assert.equal(a.zeilen[i + 1][1], c);
      assert.equal((a.zeilen[i + 1][2] as { erwartet: string[] }).erwartet[0], p[i + 1]);
    });
    assert.equal((a.zeilen.at(-1)![2] as { erwartet: string[] }).erwartet[0], g.enden.includes(p.at(-1)!) ? "ja" : "nein");

    const e = hol<AufgabeS>("q2-zf-endzustand", seed);
    const ge = leseDea(graphVon(e));
    assert.equal(richtigText(e), lauf(ge, /Wort (\S+)\./.exec(e.auftrag)![1]).at(-1));

    const r = hol<AufgabeO>("q2-zf-reihenfolge", seed);
    const gr = leseDea(graphVon(r));
    const wr = /liest (\S+)\./.exec(r.auftrag)![1];
    const pr = lauf(gr, wr);
    const karten = r.loesung.map((id) => (r.karten.find((k) => k.id === id)!.anzeige as { text: string }).text);
    assert.deepEqual(karten, [...wr].map((c, i) => `${pr[i]}, ${c} → ${pr[i + 1]}`));
    assert.equal(new Set(karten).size, karten.length, "keine doppelten Karten");

    const wz = hol<AufgabeS>("q2-zf-wort-zur-folge", seed);
    const gw = leseDea(graphVon(wz));
    const folge = /Zustände (.+)\. Welches/.exec(wz.auftrag)![1].split(" → ");
    assert.deepEqual(lauf(gw, richtigText(wz)), folge);
    for (const o of wz.optionen) if (o.id !== wz.richtig) assert.notDeepEqual(lauf(gw, o.text), folge);

    const k = hol<AufgabeS>("q2-zf-kuerzestes-wort", seed);
    const gk = leseDea(graphVon(k));
    const kurz = worte(gk.alphabet, 6).find((x) => akz(gk, x))!;
    assert.equal(richtigText(k), kurz.length === 1 ? "1 Zeichen" : `${kurz.length} Zeichen`);

    const ab = hol<AufgabeS>("q2-zf-ablehnung-grund", seed);
    const ga = leseDea(graphVon(ab));
    const wa = /Wort (\S+) ab/.exec(ab.auftrag)![1];
    assert.ok(!akz(ga, wa));
    assert.equal(richtigText(ab), `Der Automat endet im Zustand ${lauf(ga, wa).at(-1)}, und der ist kein Endzustand.`);
    for (const o of ab.optionen) if (o.id !== ab.richtig) assert.ok(!/endet im Zustand q\d, und der ist kein Endzustand/.test(o.text) || !o.text.includes(String(lauf(ga, wa).at(-1))));
  }
});

test("q2-1-3: Bau, Bedeutung, Endzustände, fehlende Kante, Tabelle und Automatenwahl stimmen", () => {
  for (const seed of SEEDS) {
    const bau = hol<AufgabeO>("q2-av-bau-ordnen", seed);
    sprachPruefung(spracheAusBauAuftrag(bau.auftrag));
    assert.deepEqual(bau.loesung, ["k0", "k1", "k2", "k3", "k4"]);

    const bed = hol<AufgabeS>("q2-av-zustand-bedeutung", seed);
    const gb = leseDea(graphVon(bed));
    const gefragt = /Zustand (\S+) steht/.exec(bed.auftrag)![1];
    assert.ok(gb.zustaende.includes(gefragt));
    // Der erklärte Zustand ist von q0 aus erreichbar, und die richtige Antwort steht in der Erklärung
    assert.ok(bed.erklaerung.includes(richtigText(bed)));

    const en = hol<AufgabeS>("q2-av-endzustaende", seed);
    const ge = leseDea(graphVon(en));
    assert.equal(ge.enden.length, 0, "Endzustände sind verdeckt");
    const pe = sprachPruefung(spracheAusAuftrag(en.auftrag));
    const gewaehlt = richtigeTexte(en);
    for (const w of worte(ge.alphabet, 6)) assert.equal(akz(ge, w, gewaehlt), pe(w), `${w}`);

    const kf = hol<AufgabeS>("q2-av-kante-waehlen", seed);
    const gk = graphVon(kf);
    const [von, zeichen] = /Kante von (\S+) mit (\S+)\./.exec(kf.auftrag)!.slice(1);
    const pk = sprachPruefung(spracheAusAuftrag(kf.auftrag));
    const teil = leseDea(gk);
    const ziel = (t: string) => ({ ...teil, delta: { ...teil.delta, [von]: { ...teil.delta[von], [zeichen]: t.replace("nach ", "") } } });
    const richtigD = ziel(richtigText(kf));
    assert.ok(vollstaendig(richtigD));
    for (const w of worte(richtigD.alphabet, 6, 1)) assert.equal(akz(richtigD, w), pk(w), `${w}`);
    for (const o of kf.optionen.filter((x) => x.id !== kf.richtig)) {
      const dd = ziel(o.text);
      assert.ok(worte(dd.alphabet, 7, 1).some((w) => akz(dd, w) !== pk(w)), `${o.text} führt zur selben Sprache`);
      const w = /Wort ([^\s,.]+)/.exec(o.hinweis!)![1];
      assert.notEqual(akz(dd, w), pk(w));
    }

    const kt = hol<AufgabeK>("q2-av-kante-tabelle", seed);
    const gt = graphVon(kt);
    const erg: Record<string, Record<string, string>> = {};
    const basis = leseDea(gt);
    kt.zeilen.forEach((zeile) => {
      const s = String(zeile[0]).split(" ")[0];
      erg[s] = {};
      basis.alphabet.forEach((c, i) => {
        const zelle = zeile[i + 1];
        erg[s][c] = typeof zelle === "string" ? zelle : zelle.erwartet[0];
      });
    });
    const voll = leseDea(gt, erg);
    assert.ok(vollstaendig(voll));
    const ptab = sprachPruefung(spracheAusAuftrag(kt.auftrag));
    for (const w of worte(voll.alphabet, 6, 1)) assert.equal(akz(voll, w), ptab(w), `${w}`);
    const fehlend = kt.zeilen.flat().filter((x) => typeof x !== "string").length;
    assert.ok(fehlend >= 2 && fehlend <= 3);

    const aw = hol<AufgabeS>("q2-av-automat-waehlen", seed);
    const pw = sprachPruefung(/genau die (Wörter.*)\?$/.exec(aw.auftrag)![1]);
    for (const o of aw.optionen) {
      const dd = leseDea(o.anzeige as Graph);
      const gleich = worte(dd.alphabet, 7, 1).every((w) => akz(dd, w) === pw(w));
      assert.equal(gleich, o.id === aw.richtig, `${seed}: ${o.text}`);
      if (o.id !== aw.richtig) assert.notEqual(akz(dd, /Wort ([^\s,.]+)/.exec(o.hinweis!)![1]), pw(/Wort ([^\s,.]+)/.exec(o.hinweis!)![1]));
    }
  }
});

test("q2-1-4: Mealy-Übungen rechnen mit dem gezeigten Automaten", () => {
  for (const seed of SEEDS) {
    const b = hol<AufgabeS>("q2-mealy-bestandteile", seed);
    const mb = leseMealy(graphVon(b));
    let m: RegExpExecArray | null;
    if ((m = /^An einem Pfeil steht (\S)\/(\S)\./.exec(b.auftrag))) assert.equal(richtigText(b), `Bei Eingabe ${m[1]} gibt der Automat ${m[2]} aus.`);
    else if ((m = /^Der Automat steht in (\S+) und liest (\S+)\. Was gibt/.exec(b.auftrag))) assert.equal(richtigText(b), `Er gibt ${mb.lambda[m[1]][m[2]]} aus.`);
    else if ((m = /^Der Automat steht in (\S+) und liest (\S+)\. In welchem/.exec(b.auftrag))) assert.equal(richtigText(b), mb.delta[m[1]][m[2]]);
    else assert.equal(richtigText(b), /mit (\d+) Zeichen/.exec(b.auftrag)![1]);

    const t = hol<AufgabeK>("q2-mealy-tabelle", seed);
    const mt = leseMealy(graphVon(t));
    const w = eingabeWort(/Wort (\S+)\. Trage/.exec(t.auftrag)![1]);
    const lt = mlauf(mt, w);
    assert.equal(t.zeilen[0][3], mt.start);
    w.forEach((c, i) => {
      assert.equal(t.zeilen[i + 1][1], c);
      assert.equal((t.zeilen[i + 1][2] as { erwartet: string[] }).erwartet[0], lt.aus[i]);
      assert.equal((t.zeilen[i + 1][3] as { erwartet: string[] }).erwartet[0], lt.zustaende[i + 1]);
    });

    const o = hol<AufgabeO>("q2-mealy-schritte-ordnen", seed);
    const mo = leseMealy(graphVon(o));
    const wo = eingabeWort(/liest (\S+)\. Bringe/.exec(o.auftrag)![1]);
    const lo = mlauf(mo, wo);
    const karten = o.loesung.map((id) => (o.karten.find((k) => k.id === id)!.anzeige as { text: string }).text);
    assert.deepEqual(karten, wo.map((e, i) => `${lo.zustaende[i]}, ${e}/${lo.aus[i]} → ${lo.zustaende[i + 1]}`));
    assert.equal(new Set(karten).size, karten.length);

    const a = hol<AufgabeS>("q2-mealy-ausgabewort", seed);
    const ma = leseMealy(graphVon(a));
    const wa = eingabeWort(/Eingabewort (\S+)\. Welches/.exec(a.auftrag)![1]);
    assert.equal(richtigText(a), wortText(mlauf(ma, wa).aus));
    for (const x of a.optionen) if (x.id !== a.richtig) assert.equal(x.text.length, richtigText(a).length);

    const e = hol<AufgabeS>("q2-mealy-eingabe-gesucht", seed);
    const me = leseMealy(graphVon(e));
    const ziel = /hat (\S+) ausgegeben/.exec(e.auftrag)![1];
    for (const x of e.optionen) assert.equal(mlauf(me, eingabeWort(x.text)).aus.join("") === ziel, x.id === e.richtig, `${x.text}`);

    const al = hol<AufgabeS>("q2-mealy-alltag", seed);
    const mal = leseMealy(graphVon(al));
    const wal = eingabeWort(/ein: (.+)\. Welche/.exec(al.auftrag)![1]);
    assert.equal(richtigText(al), wortText(mlauf(mal, wal).aus));

    const f = hol<AufgabeS>("q2-mealy-funktion", seed);
    const mf = leseMealy(graphVon(f));
    const eingaben = [...new Set(Object.values(mf.delta).flatMap((r) => Object.keys(r)))].sort();
    const alle = alleWoerter(eingaben, 6);
    const echt = mealyFunktion(richtigText(f));
    for (const w2 of alle) assert.deepEqual(mlauf(mf, w2).aus, echt(w2), `${richtigText(f)}: ${w2.join("")}`);
    for (const x of f.optionen.filter((y) => y.id !== f.richtig)) {
      const g2 = mealyFunktion(x.text);
      assert.ok(alle.some((w2) => mlauf(mf, w2).aus.join("") !== g2(w2).join("")), `${x.text} gleicht dem Automaten`);
    }
  }
});

test("q2-1-5: Grenzen: Sprachen, Zähler, Zustandszahlen und Begründung", () => {
  const grenzPruefung = (text: string): ((w: string) => boolean) => {
    let m: RegExpExecArray | null;
    if ((m = /n mal (\S), gefolgt von n mal (\S)/.exec(text))) return (w) => anzahl(w, m![1]) >= 1 && w === m![1].repeat(anzahl(w, m![1])) + m![2].repeat(anzahl(w, m![1]));
    if ((m = /aus (\S) und (\S), zum Beispiel/.exec(text))) {
      return (w) => {
        let n = 0;
        for (const c of w) {
          n += c === m![1] ? 1 : -1;
          if (n < 0) return false;
        }
        return w.length > 0 && n === 0;
      };
    }
    if ((m = /genauso vielen (\S) wie (\S)/.exec(text))) return (w) => w.length > 0 && anzahl(w, m![1]) === anzahl(w, m![2]);
    assert.fail(text);
  };
  const NICHT = [/^Wörter aus n mal \S, gefolgt von n mal \S$/, /^Wörter mit genauso vielen \S wie \S$/, /^richtig geklammerte Ausdrücke/, /^Wörter, die vorwärts und rückwärts/];
  for (const seed of SEEDS) {
    const e = hol<AufgabeS>("q2-grenzen-erkennbar", seed);
    assert.ok(NICHT.some((r) => r.test(richtigText(e))));
    for (const o of e.optionen) if (o.id !== e.richtig) assert.ok(!NICHT.some((r) => r.test(o.text)));

    const w = hol<AufgabeS>("q2-grenzen-wort-in-sprache", seed);
    const pr = grenzPruefung(/gehören (.*)\. Welche/.exec(w.auftrag)![1]);
    const ja = richtigeTexte(w);
    assert.ok(ja.length >= 2 && ja.length <= 3);
    for (const o of w.optionen) assert.equal(pr(o.text), ja.includes(o.text), `${w.auftrag}: ${o.text}`);

    const z = hol<AufgabeK>("q2-grenzen-zaehler", seed);
    const wz = /liest (\S+)\. Bei/.exec(z.auftrag)![1];
    const auf = /Bei (\S) zählt er \+1/.exec(z.auftrag)![1];
    let n = 0;
    let negativ = false;
    [...wz].forEach((c, i) => {
      n += c === auf ? 1 : -1;
      negativ ||= n < 0;
      assert.equal((z.zeilen[i + 1][2] as { erwartet: string[] }).erwartet[0], String(n));
    });
    assert.equal((z.zeilen.at(-1)![2] as { erwartet: string[] }).erwartet[0], !negativ && n === 0 ? "ja" : "nein");

    const wa = hol<AufgabeS>("q2-grenzen-warum", seed);
    assert.ok(/mitzählen|zählen|weit/.test(richtigText(wa)) && /endlich viele Zustände/.test(richtigText(wa)));

    const bg = hol<AufgabeS>("q2-grenzen-begrenzt", seed);
    const ja2 = richtigeTexte(bg);
    const begrenzt = (t: string) => /nur für n ≤|geraden Anzahl|auf \S\S enden|höchstens \d Ebenen|höchstens \d+ Zeichen/.test(t);
    for (const o of bg.optionen) assert.equal(begrenzt(o.text), ja2.includes(o.text), o.text);

    const ar = hol<AufgabeO>("q2-grenzen-argument", seed);
    const txt = ar.loesung.map((id) => (ar.karten.find((k) => k.id === id)!.anzeige as { text: string }).text);
    const k = Number(/mit (\d+) Zuständen/.exec(txt[0])![1]);
    assert.equal(txt.length, 5);
    const x = (/aus n mal (\S)/.exec(txt[0]) ?? /vielen (\S) wie/.exec(txt[0]))![1];
    // Schubfachprinzip: nur k Zustände für k+1 Wörter, danach i < j allgemein
    assert.ok(txt[1].includes(`${x}^0 bis ${x}^${k}`) && txt[1].includes(`von nur ${k} Zuständen`));
    assert.ok(txt[2].includes("gibt es i < j") && txt[2].includes(`nach ${x}^i und nach ${x}^j im selben Zustand`));
    assert.ok(txt[3].includes(`${x}^j`) && txt[4].includes("i < j") && txt[4].includes("nicht zur Sprache"));

    const zu = hol<AufgabeS>("q2-grenzen-zustaende", seed);
    const n2 = Number(/(?:höchstens|genau|mindestens) (\d+)/.exec(zu.auftrag)![1]);
    const art = /höchstens (\d+) Ebenen/.test(zu.auftrag) ? "tiefe" : /mit höchstens/.test(zu.auftrag) ? "hoechstens" : /mit genau/.test(zu.auftrag) ? "genau" : "mindestens";
    const [p, q] = ["a", "b"];
    const auto = zaehlAutomat(art, n2, p, q);
    const gezaehlt = minimaleZustaende(auto.alphabet, auto.zustaende, auto.start, auto.delta, auto.enden);
    assert.equal(richtigText(zu), `${gezaehlt} Zustände`);
    // Unabhängig: Klassen nach dem Verhalten bei allen Fortsetzungen bis Länge n+3
    const fort = worte(auto.alphabet, n2 <= 5 ? n2 + 2 : 0);
    const verhalten = new Set(
      worte(auto.alphabet, n2 <= 5 ? n2 + 2 : 0).map((v) => {
        const start = (() => {
          let s = auto.start;
          for (const c of v) s = auto.delta[s][c];
          return s;
        })();
        return fort
          .map((f) => {
            let s = start;
            for (const c of f) s = auto.delta[s][c];
            return auto.enden.includes(s) ? 1 : 0;
          })
          .join("");
      }),
    );
    if (n2 <= 5) assert.equal(verhalten.size, gezaehlt, `${art} ${n2}`);
  }
});
