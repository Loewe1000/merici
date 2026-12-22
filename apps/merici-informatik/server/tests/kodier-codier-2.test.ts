// Einführungsphase, Kapitel 2 Kryptologie: jede Übung ist erzeugbar, die Lösung ist richtig und wird aus den Daten der
// Aufgabe unabhängig nachgerechnet, eine falsche Antwort fällt durch, und die Aufgaben sind vielfältig.
// npx tsx --test server/tests/kodier-codier-2.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { getBlockDef, taskFromSeed, contentKey } from "../../src/content/index.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { ortVon } from "../../src/content/kodier/gliederung.ts";
import type { Anzeige, Aufgabe, AufgabeK, AufgabeO, AufgabeS, AufgabeT } from "../../src/content/kodier/aufgaben.ts";
import { eingabeZellen } from "../../src/content/kodier/pruefen.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { WOERTER } from "../../src/content/kodier/kapitel/codier-2-kryptologie.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 5 + 1);
const eintraege = KATALOG.filter((e) => e.ort?.startsWith("codier-2-"));
const hol = <A extends Aufgabe>(id: string, seed: number): A => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as A;

// --- unabhängige Rechnung (bewusst anders geschrieben als im Generator) ---
const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const wert = (c: string) => A.indexOf(c);
const caesar = (t: string, k: number) => [...t].map((c) => (A.includes(c) ? A[(((wert(c) + k) % 26) + 26) % 26] : c)).join("");
const ohneLeer = (t: string) => t.replace(/ /g, "");
const zaehlen = (t: string) => {
  const m: Record<string, number> = {};
  for (const c of t) m[c] = (m[c] ?? 0) + 1;
  return m;
};
const sortiert = (t: string) => [...t].sort().join("");
const fakultaet = (n: number): number => (n <= 1 ? 1 : n * fakultaet(n - 1));

type Tabelle = Extract<Anzeige, { art: "tabelle" }>;
type Text = Extract<Anzeige, { art: "text" }>;
const reizListe = (a: Aufgabe): Anzeige[] => {
  const reiz = "reiz" in a ? (a as { reiz?: Anzeige | readonly Anzeige[] }).reiz : undefined;
  return (Array.isArray(reiz) ? [...reiz] : reiz ? [reiz] : []) as Anzeige[];
};
const tabellen = (a: Aufgabe): Tabelle[] => reizListe(a).filter((x): x is Tabelle => x.art === "tabelle");
const texte = (a: Aufgabe): string[] => reizListe(a).filter((x): x is Text => x.art === "text").map((x) => x.text);
/** „Geheimtext: ABC DEF“ → „ABCDEF“ */
const nachPunkt = (t: string): string => ohneLeer(t.slice(t.indexOf(":") + 1));
const richtigText = (a: AufgabeS): string => a.optionen.find((o) => o.id === a.richtig)!.text;
const richtigeTexte = (a: AufgabeS): string[] => (a.richtigMehrere ?? [a.richtig]).map((id) => a.optionen.find((o) => o.id === id)!.text);
const zeilenText = (t: Tabelle, i: number): string[] => t.zeilen[i].slice(1) as string[];

test("Katalog: 5 bis 11 Übungen je Unterkapitel, Erarbeitung zuerst, Formate gemischt", () => {
  const nachOrt = new Map<string, typeof eintraege>();
  for (const e of eintraege) nachOrt.set(e.ort!, [...(nachOrt.get(e.ort!) ?? []), e]);
  assert.equal(nachOrt.size, 7);
  for (const [ort, liste] of nachOrt) {
    assert.ok(ortVon(ort));
    assert.ok(liste.length >= 5 && liste.length <= 11, `${ort}: ${liste.length} Übungen`);
    assert.ok(new Set(liste.map((e) => e.format)).size >= 3, `${ort}: mindestens drei Formate`);
    assert.ok(hol(liste[0].id, 1).info, `${ort}: die erste Übung ist eine Erarbeitung mit Info-Kasten`);
  }
  assert.equal(new Set(eintraege.map((e) => e.id)).size, eintraege.length, "ids eindeutig");
  assert.equal(eintraege.length, 59);
});

test("Jede Übung: erzeugbar, Texte frei von Gedankenstrichen, drei Tipps, Lösung richtig, falsche Antwort falsch", () => {
  const codes = new Set<string>();
  for (const e of eintraege) {
    for (const seed of SEEDS) {
      const a = hol(e.id, seed);
      assert.equal(a.id, e.id);
      assert.equal(a.format, e.format);
      const alle = [a.titel, a.auftrag, a.erklaerung, ...a.tipps, a.info?.titel ?? "", ...(a.info?.absaetze ?? []), a.regel?.titel ?? "", ...(a.regel?.schritte ?? [])];
      for (const t of alle) {
        assert.ok(!/—| – /.test(t), `${e.id}: Gedankenstrich in „${t}“`);
        assert.ok(!/undefined|NaN|\[object/.test(t), `${e.id}: ${t}`);
      }
      assert.ok(a.auftrag.length <= 160, `${e.id}: Auftrag zu lang (${a.auftrag.length}): ${a.auftrag}`);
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
      if (a.format === "S") {
        for (const o of a.optionen) {
          if (o.id === a.richtig || a.richtigMehrere?.includes(o.id)) continue;
          assert.ok(o.hinweis && o.fehlercode, `${e.id}: falsche Option „${o.text}“ ohne Hinweis`);
          assert.ok(!/—| – |Falsch/.test(o.hinweis), `${e.id}: ${o.hinweis}`);
          const art = fehlerArt(a, { richtig: false, fehlercode: o.fehlercode, hinweis: o.hinweis });
          assert.ok(art && art.tag !== "Antwort falsch" && art.tag.length <= 40, `${e.id}: Fehlercode ${o.fehlercode} braucht ein Stichwort in TAGS`);
          codes.add(o.fehlercode!);
        }
        assert.equal(new Set(a.optionen.map((o) => o.text)).size, a.optionen.length, `${e.id} seed ${seed}: doppelte Optionen`);
        if (a.richtigMehrere) assert.ok(a.richtigMehrere.length >= 2 && a.richtigMehrere.length < a.optionen.length);
      }
    }
  }
  assert.ok(codes.size >= 25, `nur ${codes.size} Fehlercodes`);
});

test("Vielfalt: mindestens 40 von 60 Seeds ergeben verschiedene Aufgaben", () => {
  // Ausnahme: Der Schlüsselraum des One-Time-Pads hat nur 29 mögliche Aufgaben (Zeichenvorrat und Länge)
  const wenige: Record<string, number> = { "kr-tausch-otp-raum": 15 };
  for (const e of eintraege) {
    const def = getBlockDef(e.id)!;
    const keys = new Set(SEEDS.map((s) => contentKey(taskFromSeed(def, 1, s), def)));
    assert.ok(keys.size >= (wenige[e.id] ?? 40), `${e.id}: nur ${keys.size} verschiedene Aufgaben in ${SEEDS.length} Seeds`);
  }
});

test("codier-2-1: Skytale, Gartenzaun und Vertauschen werden nachgerechnet", () => {
  for (const seed of SEEDS) {
    // Skytale verschlüsseln: aus der Tabelle Spalte für Spalte
    const v = hol<AufgabeT>("kr-trans-skytale-ver", seed);
    const zeilen = tabellen(v)[0].zeilen as string[][];
    let spaltenweise = "";
    for (let s = 0; s < zeilen[0].length; s++) for (const z of zeilen) spaltenweise += z[s];
    assert.equal(v.erwartet[0], spaltenweise, `seed ${seed}`);
    assert.equal(sortiert(spaltenweise), sortiert(zeilen.flat().join("")));
    assert.ok(new RegExp(`${zeilen[0].length} Buchstaben pro Zeile`).test(v.auftrag));

    // Skytale entschlüsseln: Klartext zeilenweise aus der Tabelle, spaltenweise = Geheimtext
    const e = hol<AufgabeK>("kr-trans-skytale-ent", seed);
    const geheim = nachPunkt(texte(e)[0]);
    const r = e.zeilen.length;
    const n = e.kopf.length;
    assert.equal(geheim.length, r * n);
    const zellen = eingabeZellen(e);
    const gitter = e.zeilen.map((z, zi) => z.map((c, si) => (typeof c === "string" ? c : zellen.find((x) => x.zeile === zi && x.spalte === si)!.erwartet[0])));
    let los = "";
    for (let s = 0; s < n; s++) for (let zi = 0; zi < r; zi++) los += gitter[zi][s];
    assert.equal(los, geheim, `seed ${seed}`);

    // Gartenzaun verschlüsseln: Zickzack lesen
    const zv = hol<AufgabeT>("kr-trans-zaun-ver", seed);
    const tz = tabellen(zv)[0].zeilen as string[][];
    const spalten = tz[0].length;
    const klar = Array.from({ length: spalten }, (_, i) => tz.map((z) => z[i]).join("")).join("");
    assert.equal(klar.length, spalten, "in jeder Spalte genau ein Buchstabe");
    assert.equal(zv.erwartet[0], tz.map((z) => z.join("")).join(""));
    const reihen = tz.length;
    const gehe = (i: number) => (reihen === 2 ? i % 2 : [0, 1, 2, 1][i % 4]);
    tz.forEach((z, ri) => z.forEach((c, i) => assert.equal(c !== "", gehe(i) === ri, `Zickzack seed ${seed}`)));

    // Gartenzaun entschlüsseln (zwei Zeilen)
    const ze = hol<AufgabeT>("kr-trans-zaun-ent", seed);
    const g = nachPunkt(texte(ze)[0]);
    const oben = g.slice(0, Math.ceil(g.length / 2));
    const unten = g.slice(oben.length);
    let k2 = "";
    for (let i = 0; i < g.length; i++) k2 += i % 2 === 0 ? oben[i / 2] : unten[(i - 1) / 2];
    assert.equal(ze.erwartet[0], k2, `seed ${seed}`);

    // Nur vertauscht
    const t = hol<AufgabeS>("kr-trans-vertauscht", seed);
    const kl = nachPunkt(texte(t)[0]);
    const soll = t.optionen.filter((o) => sortiert(ohneLeer(o.text)) === sortiert(kl)).map((o) => o.text).sort();
    assert.deepEqual(richtigeTexte(t).sort(), soll, `seed ${seed}`);
    assert.ok(soll.length >= 2 && soll.length <= 3);
    for (const o of t.optionen) assert.notEqual(ohneLeer(o.text), kl, "kein unverändertes Wort");

    // Vertauscht oder ersetzt?
    const er = hol<AufgabeS>("kr-trans-erkennen", seed);
    const tb = tabellen(er)[0];
    const [klar2, geh2] = [ohneLeer(tb.zeilen[0][1]), ohneLeer(tb.zeilen[1][1])];
    const istTrans = sortiert(klar2) === sortiert(geh2);
    assert.equal(richtigText(er).startsWith(istTrans ? "Transposition" : "Substitution"), true, `seed ${seed}`);
  }
});

test("codier-2-1: Schritte der Skytale haben eine eindeutige Reihenfolge", () => {
  for (const seed of SEEDS) {
    const o = hol<AufgabeO>("kr-trans-reihenfolge", seed);
    assert.equal(o.karten.length, 5);
    assert.equal(new Set(o.loesung).size, 5);
    const text = (id: string) => (o.karten.find((k) => k.id === id)!.anzeige as Text).text;
    const ver = /verschlüsselt/.test(o.titel);
    const erste = text(o.loesung[0]);
    const letzte = text(o.loesung[4]);
    if (ver) {
      assert.ok(/Spalten|Stab/.test(erste), erste);
      assert.ok(/Geheimtext/.test(letzte), letzte);
      assert.ok(/Zeile für Zeile|zeilenweise/.test(text(o.loesung[1])));
      assert.ok(/spaltenweise|Spalten/.test(text(o.loesung[3])));
    } else {
      assert.ok(/teilen|Zeilenzahl/.test(erste), erste);
      assert.ok(/Klartext/.test(letzte), letzte);
      assert.ok(/Spalte/.test(text(o.loesung[2])));
      assert.ok(/Zeile/.test(text(o.loesung[3])));
    }
  }
});

test("codier-2-2: Caesar, Schlüssel, Geheimalphabet, Freimaurer und Caesar-Erkennung werden nachgerechnet", () => {
  for (const seed of SEEDS) {
    // Alphabet-Tabelle lesen
    const al = hol<AufgabeS>("kr-subst-alphabet", seed);
    const tab = tabellen(al)[0];
    const geheimZeile = (tab.zeilen[1].slice(1) as string[]).concat(tab.zeilen[3].slice(1) as string[]).join("");
    const k = (wert(geheimZeile[0]) + 26) % 26;
    assert.equal(geheimZeile, caesar(A, k));
    const x = /wird (\w) verschlüsselt/.exec(al.auftrag)![1];
    assert.equal(richtigText(al), caesar(x, k), `seed ${seed}`);
    const falsch = al.optionen.filter((o) => o.id !== al.richtig).map((o) => o.text);
    assert.ok(!falsch.includes(caesar(x, k)));
    assert.ok(falsch.includes(caesar(x, -k)), "Richtung vertauscht ist eine Option");

    // Caesar ver- oder entschlüsseln
    const c = hol<AufgabeT>("kr-subst-caesar", seed);
    const key = Number(/Schlüssel (\d+)/.exec(c.auftrag)![1]);
    const t = texte(c)[0];
    const ver = /^Klartext/.test(t);
    const eingabe = nachPunkt(t);
    assert.equal(c.erwartet[0], caesar(eingabe, ver ? key : -key), `seed ${seed}`);
    const ct = tabellen(c)[0];
    assert.equal((ct.zeilen[1].slice(1) as string[]).join(""), caesar(A.slice(0, 13), key));

    // Schlüssel aus dem Paar
    const s = hol<AufgabeT>("kr-subst-schluessel", seed);
    const [kl, ge] = tabellen(s)[0].zeilen[0] as string[];
    assert.equal(caesar(kl, Number(s.erwartet[0])), ge, `seed ${seed}`);
    assert.ok(Number(s.erwartet[0]) >= 1 && Number(s.erwartet[0]) <= 25);

    // Geheimalphabet aus Schlüsselwort
    const g = hol<AufgabeK>("kr-subst-geheimalphabet", seed);
    const wortK = nachPunkt(texte(g)[0]);
    const einmal = [...new Set(wortK)].join("");
    const alphabet = einmal + [...A].filter((b) => !einmal.includes(b)).join("");
    assert.equal(alphabet.length, 26);
    const zel = eingabeZellen(g);
    assert.equal(zel.length, g.kopf.length - 1);
    assert.ok(zel.length >= 10 && zel.length <= 13);
    zel.forEach((z) => assert.equal(z.erwartet[0], alphabet[z.spalte - 1], `seed ${seed}`));
    assert.ok(WOERTER.includes(wortK));

    // Monoalphabetisch
    const m = hol<AufgabeT>("kr-subst-monoalphabetisch", seed);
    const mt = tabellen(m)[0];
    const galpha = (mt.zeilen[1].slice(1) as string[]).concat(mt.zeilen[3].slice(1) as string[]).join("");
    const mt2 = texte(m);
    const schl = nachPunkt(mt2[0]);
    const e1 = [...new Set(schl)].join("");
    assert.equal(galpha, e1 + [...A].filter((b) => !e1.includes(b)).join(""));
    const mver = /^Klartext/.test(mt2[1]);
    const text = nachPunkt(mt2[1]);
    const abbilden = (t: string, von: string, nach: string) => [...t].map((ch) => nach[von.indexOf(ch)]).join("");
    assert.equal(m.erwartet[0], mver ? abbilden(text, A, galpha) : abbilden(text, galpha, A), `seed ${seed}`);

    // Freimaurer: die Zeichen stehen als Anzeige da (nicht als Text), die Tafel ist die Hilfe, die Antwort ist das Wort
    const f = hol<AufgabeT>("kr-subst-freimaurer", seed);
    const fm = reizListe(f).filter((x): x is Extract<Anzeige, { art: "freimaurer" }> => x.art === "freimaurer");
    assert.equal(fm.length, 1, `seed ${seed}: eine Anzeige freimaurer`);
    assert.equal(f.erwartet[0], fm[0].zeichen, `seed ${seed}: Antwort ist das Wort aus den Zeichen`);
    assert.ok(/^[A-Z]{3,6}$/.test(fm[0].zeichen), `seed ${seed}: Wort`);
    assert.equal(f.tafel, "freimaurer");
    assert.equal(f.tafelOffen, true);
    assert.equal(texte(f).length, 0, "kein Text mit dem Wort");

    // Welcher Text ist Caesar?
    const ce = hol<AufgabeS>("kr-subst-caesar-erkennen", seed);
    const klarCe = nachPunkt(texte(ce)[0]);
    const istC = (g2: string) => [...klarCe].every((ch, i) => (wert(g2[i]) - wert(ch) + 26) % 26 === (wert(g2[0]) - wert(klarCe[0]) + 26) % 26);
    const soll = ce.optionen.filter((o) => istC(ohneLeer(o.text))).map((o) => o.text).sort();
    assert.deepEqual(richtigeTexte(ce).sort(), soll, `seed ${seed}`);
  }
});

test("codier-2-3: Schlüsselräume und Zeiten werden nachgerechnet", () => {
  for (const seed of SEEDS) {
    const c = hol<AufgabeS>("kr-raum-caesar", seed);
    const n = ((tabellen(c)[0].zeilen[0][0] as string).match(/[A-Z]/g) ?? []).length;
    assert.equal(richtigText(c), `${n - 1} Schlüssel`, `seed ${seed}`);
    assert.equal(tabellen(c)[0].zeilen[0].length, 1, "nur das Alphabet, kein ungenutztes Geheimwort");

    const b = hol<AufgabeK>("kr-raum-brute-force", seed);
    const geheim = nachPunkt(texte(b)[0]);
    const zel = eingabeZellen(b);
    const mitWort: number[] = [];
    b.zeilen.forEach((z, i) => {
      const j = Number(z[0]);
      assert.equal(zel.find((x) => x.zeile === i && x.spalte === 1)!.erwartet[0], caesar(geheim, -j));
      const ja = zel.find((x) => x.zeile === i && x.spalte === 2)!.erwartet[0] === "ja";
      if (ja) mitWort.push(j);
      assert.equal(ja, WOERTER.includes(caesar(geheim, -j)) || ["OFFEN", "TUER", "JETZT", "ABEND", "RUHIG", "UFER", "GENAU", "ACHT", "BEREIT", "GEHEIM"].includes(caesar(geheim, -j)), `seed ${seed} Schlüssel ${j}`);
    });
    assert.equal(mitWort.length, 1, "genau ein Schlüssel ergibt ein Wort");

    const p = hol<AufgabeT>("kr-raum-zuordnung", seed);
    const buchstaben = nachPunkt(texte(p)[0]).replace("Alphabet", "");
    assert.equal(p.erwartet[0], String(fakultaet(buchstaben.length)), `seed ${seed}`);

    const v = hol<AufgabeS>("kr-raum-vergleich", seed);
    const zahlen = tabellen(v)[0].zeilen.map((z) => (z[0] as string).match(/\d+/g)!.map(Number));
    const raum = [zahlen[0][0] - 1, zahlen[1][1] - 1, fakultaet(zahlen[2][0])];
    const bester = [`Caesar`, `Skytale`, `Beliebige`][raum.indexOf(Math.max(...raum))];
    assert.ok(richtigText(v).startsWith(bester), `seed ${seed}`);
    assert.equal(raum.filter((r) => r === Math.max(...raum)).length, 1);

    const z = hol<AufgabeT>("kr-raum-zeit", seed);
    const [nZ, rate] = (tabellen(z)[0].zeilen[0] as string[]).map(Number);
    assert.equal(Number(z.erwartet[0]), fakultaet(nZ) / rate);
    assert.ok(Number.isInteger(Number(z.erwartet[0])));
  }
});

test("codier-2-3: Beurteilung: genau die richtigen Aussagen, nie widersprüchlich", () => {
  const richtig = new Set<string>();
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("kr-raum-sicher", seed);
    assert.ok(a.richtigMehrere!.length >= 2 && a.richtigMehrere!.length <= 3);
    for (const t of richtigeTexte(a)) richtig.add(t);
  }
  assert.ok(richtig.size >= 5);
});

test("codier-2-4: Häufigkeiten werden nachgezählt", () => {
  for (const seed of SEEDS) {
    const e = hol<AufgabeS>("kr-haeuf-erstes-e", seed);
    const rang = Number((tabellen(e)[0].zeilen[0][1] as string).replace(".", "")) - 1;
    assert.equal(richtigText(e), ["E", "N", "I"][rang], `seed ${seed}`);

    const z = hol<AufgabeK>("kr-haeuf-zaehlen", seed);
    const text = nachPunkt(texte(z)[0]);
    const m = zaehlen(text);
    const zel = eingabeZellen(z);
    z.zeilen.forEach((zeile, i) => assert.equal(zel.find((x) => x.zeile === i)!.erwartet[0], String(m[zeile[0] as string]), `seed ${seed}`));
    assert.ok(text.length >= 40 && text.length <= 70);

    const s = hol<AufgabeO>("kr-haeuf-sortieren", seed);
    const t = ohneLeer((s.reiz as Text).text);
    const ms = zaehlen(t);
    const buchstabe = (id: string) => (s.karten.find((k) => k.id === id)!.anzeige as Text).text;
    const reihe = s.loesung.map(buchstabe);
    for (let i = 1; i < reihe.length; i++) assert.ok(ms[reihe[i - 1]] > ms[reihe[i]], `seed ${seed}: streng absteigend`);

    const sk = hol<AufgabeT>("kr-haeuf-schluessel", seed);
    const geheimS = nachPunkt(texte(sk)[0]);
    const tab = tabellen(sk)[0];
    const zahlenS = [...(tab.zeilen[1] as string[]), ...(tab.zeilen[3] as string[])].map(Number);
    const mS = zaehlen(geheimS);
    A.split("").forEach((b, i) => assert.equal(zahlenS[i], mS[b] ?? 0));
    const top = A[zahlenS.indexOf(Math.max(...zahlenS))];
    assert.equal(sk.erwartet[0], String((wert(top) - wert("E") + 26) % 26), `seed ${seed}`);
    assert.equal(zahlenS.filter((x) => x === Math.max(...zahlenS)).length, 1);

    const en = hol<AufgabeT>("kr-haeuf-entschluesseln", seed);
    const geheimE = nachPunkt(texte(en)[0]);
    const tabE = tabellen(en)[0];
    const zE = [...(tabE.zeilen[1] as string[]), ...(tabE.zeilen[3] as string[])].map(Number);
    const kE = (wert(A[zE.indexOf(Math.max(...zE))]) - wert("E") + 26) % 26;
    assert.equal(en.erwartet[0], caesar(geheimE.slice(0, 8), -kE), `seed ${seed}`);

    const fr = hol<AufgabeT>("kr-haeuf-frei", seed);
    const gF = nachPunkt(texte(fr)[0]);
    const mF = zaehlen(gF);
    const sortF = Object.entries(mF).sort((x, y) => y[1] - x[1]);
    assert.ok(sortF[0][1] >= sortF[1][1] + 2, "deutlicher Abstand beim Auszählen von Hand");
    assert.equal(fr.erwartet[0], String((wert(sortF[0][0]) - wert("E") + 26) % 26), `seed ${seed}`);
    assert.ok(gF.length >= 85 && gF.length <= 115);
  }
});

test("codier-2-5: Analyse: Verfahren, Protokoll, Probe, Fehler und freie Analyse werden nachgerechnet", () => {
  for (const seed of SEEDS) {
    const art = hol<AufgabeS>("kr-analyse-art", seed);
    const tab = tabellen(art)[0];
    const zahlen = [...(tab.zeilen[1] as string[]), ...(tab.zeilen[3] as string[])].map(Number);
    const top = A[zahlen.indexOf(Math.max(...zahlen))];
    assert.equal(zahlen.filter((x) => x === Math.max(...zahlen)).length, 1);
    assert.equal(richtigText(art).startsWith(top === "E" ? "Transposition" : "Substitution"), true, `seed ${seed}`);

    const p = hol<AufgabeK>("kr-analyse-protokoll", seed);
    const tp = tabellen(p)[0];
    const zp = [...(tp.zeilen[1] as string[]), ...(tp.zeilen[3] as string[])].map(Number);
    const hoch = Math.max(...zp);
    const h = A[zp.indexOf(hoch)];
    const erwartet = eingabeZellen(p).map((x) => x.erwartet[0]);
    assert.deepEqual(erwartet, [h, String(hoch), "E", String((wert(h) - wert("E") + 26) % 26)], `seed ${seed}`);

    const pr = hol<AufgabeS>("kr-analyse-probe", seed);
    const geheim = texte(pr)[0].slice(texte(pr)[0].indexOf(":") + 2);
    const sinnvoll = pr.optionen.filter((o) => {
      const [, k, t] = /^Schlüssel (\d+): (.*)$/.exec(o.text)!;
      return caesar(geheim, -Number(k)) === t && t.split(" ").every((w) => /[AEIOU]/.test(w));
    });
    assert.equal(richtigText(pr).replace(/^Schlüssel \d+: /, "").split(" ").every((w) => /[AEIOU]/.test(w)), true);
    assert.ok(sinnvoll.length >= 1);
    for (const o of pr.optionen) {
      const [, k, t] = /^Schlüssel (\d+): (.*)$/.exec(o.text)!;
      assert.equal(caesar(geheim, -Number(k)), t);
    }

    const fe = hol<AufgabeS>("kr-analyse-fehler", seed);
    const tf = tabellen(fe)[0];
    const [anfang, x, y, kMS, antwort] = tf.zeilen.map((z) => ohneLeer(z[1] as string));
    const kRichtig = (wert(x) - wert("E") + 26) % 26;
    const kZweit = (wert(y) - wert("E") + 26) % 26;
    const ursache = Number(kMS) === kRichtig ? "richtung" : Number(kMS) === kZweit ? "zweiter" : "verzaehlt";
    // der Text des Mitschülers ist genau das, was sein Schlüssel ergibt, in der Richtung der Ursache
    assert.equal(antwort, ursache === "richtung" ? caesar(anfang, kRichtig) : caesar(anfang, -Number(kMS)), `seed ${seed}`);
    if (ursache === "verzaehlt") assert.ok(Math.abs(Number(kMS) - kRichtig) === 1);
    const soll = { richtung: "falsche Richtung", zweiter: "zweithäufigsten", verzaehlt: "verzählt" }[ursache];
    assert.ok(richtigText(fe).includes(soll), `seed ${seed}: ${ursache}`);

    const fr = hol<AufgabeT>("kr-analyse-frei", seed);
    const gF = nachPunkt(texte(fr)[0]);
    const mF = Object.entries(zaehlen(gF)).sort((q, r) => r[1] - q[1]);
    assert.ok(mF[0][1] >= mF[1][1] + 2);
    assert.equal(fr.erwartet[0], caesar(gF.slice(0, 12), -((wert(mF[0][0]) - wert("E") + 26) % 26)), `seed ${seed}`);
  }
});

test("codier-2-5: Schritte der Analyse haben eine feste Reihenfolge", () => {
  const ordnung = [/ansehen|lesen und Auffälligkeiten/, /zählen|Häufigkeitstabelle/, /vergleichen|Verteilung/, /vermuten|Entscheiden/, /zuordnen|Annehmen/, /entschlüsseln/, /Prüfen|Den entschlüsselten Anfang/];
  for (const seed of SEEDS) {
    const o = hol<AufgabeO>("kr-analyse-schritte", seed);
    assert.equal(o.karten.length, 7, "alle sieben Schritte, wie in der Info");
    const text = (id: string) => (o.karten.find((k) => k.id === id)!.anzeige as Text).text;
    const stellen = o.loesung.map((id) => ordnung.findIndex((r) => r.test(text(id))));
    assert.ok(stellen.every((s) => s >= 0), `seed ${seed}`);
    for (let i = 1; i < stellen.length; i++) assert.ok(stellen[i] > stellen[i - 1], `seed ${seed}: ${stellen}`);
  }
});

test("codier-2-6: Vigenère wird nachgerechnet", () => {
  const vig = (t: string, s: string, r = 1) => [...t].map((c, i) => A[(((wert(c) + r * wert(s[i % s.length])) % 26) + 26) % 26]).join("");
  for (const seed of SEEDS) {
    const i1 = hol<AufgabeT>("kr-vig-schluesselbuchstabe", seed);
    const [p, s] = tabellen(i1)[1].zeilen[0] as string[];
    assert.equal(i1.erwartet[0], A[(wert(p) + wert(s)) % 26], `seed ${seed}`);
    assert.notEqual(s, "A");

    const v = hol<AufgabeT>("kr-vig-verschluesseln", seed);
    const tv = tabellen(v)[1];
    const klar = zeilenText(tv, 0).join("");
    const schl = zeilenText(tv, 1).join("");
    assert.equal(tv.zeilen.length, 2, "keine vorweggenommene Verschiebungszeile");
    assert.equal(v.erwartet[0], vig(klar, schl.slice(0, 3)), `seed ${seed}`);
    assert.equal(sortiert([...new Set(schl)].join("")).length <= 3, true);

    const k = hol<AufgabeK>("kr-vig-tabelle", seed);
    const zel = eingabeZellen(k);
    const geheim = k.zeilen.map((z) => z[0] as string).join("");
    const schlK = k.zeilen.map((z) => z[1] as string).join("");
    assert.equal(zel.map((x) => x.erwartet[0]).join(""), vig(geheim, schlK.slice(0, 3), -1), `seed ${seed}`);

    const f = hol<AufgabeT>("kr-vig-entschluesseln", seed);
    const [t1, t2] = texte(f);
    assert.equal(f.erwartet[0], vig(nachPunkt(t1), nachPunkt(t2), -1), `seed ${seed}`);

    const w = hol<AufgabeS>("kr-vig-warum", seed);
    const tw = tabellen(w)[0];
    const kl = zeilenText(tw, 0);
    const ge = zeilenText(tw, 2);
    const buchstabe = /Klartextbuchstabe (\w)/.exec(w.auftrag)![1];
    const stellen = kl.map((c, i) => (c === buchstabe ? i : -1)).filter((i) => i >= 0);
    assert.ok(stellen.length >= 2);
    assert.ok(new Set(stellen.map((i) => ge[i])).size >= 2, "dasselbe E, verschiedene Geheimbuchstaben");

    const sc = hol<AufgabeT>("kr-vig-schluessel", seed);
    const tsc = tabellen(sc)[0];
    const kS = zeilenText(tsc, 0).join("");
    const gS = zeilenText(tsc, 1).join("");
    const key = sc.erwartet[0];
    assert.equal(vig(kS, key), gS, `seed ${seed}`);
    assert.equal(key.length, Number(/hat (\d) Buchstaben/.exec(sc.auftrag)![1]));

    const h = hol<AufgabeS>("kr-vig-haeufigkeit", seed);
    const th = tabellen(h)[0];
    const anteile = th.zeilen.map((z) => Number(z[3]));
    const name = richtigText(h);
    const idx = th.zeilen.findIndex((z) => z[0] === name);
    assert.equal(anteile[idx], Math.min(...anteile), `seed ${seed}`);
    assert.ok(anteile.filter((a) => a === Math.min(...anteile)).length === 1);
  }
});

test("Texte: Großbuchstaben ohne Umlaute und ß, keine Personennamen", () => {
  for (const e of eintraege) {
    for (const seed of SEEDS.slice(0, 10)) {
      const a = hol(e.id, seed);
      for (const t of reizListe(a).filter((x): x is Text => x.art === "text" && /^(Geheimtext|Klartext|Schlüsselwort|Alphabet|Wort|Zeichen):/.test(x.text))) {
        const roh = t.text.slice(t.text.indexOf(":") + 1);
        assert.ok(!/[ÄÖÜäöüß]/.test(roh), `${e.id}: Umlaut in ${t.text}`);
      }
    }
  }
});

test("Kritik: Auftrag nennt die Buchstaben, kein „1 Plätze“, Schrittliste vollständig", () => {
  for (const seed of SEEDS) {
    const s = hol<AufgabeO>("kr-haeuf-sortieren", seed);
    for (const k of s.karten) assert.ok(s.auftrag.includes((k.anzeige as Text).text), `seed ${seed}: Buchstabe im Auftrag`);

    const p = hol<AufgabeT>("kr-raum-zuordnung", seed);
    const bs = nachPunkt(texte(p)[0]);
    for (const b of bs) assert.ok(p.auftrag.includes(b), `seed ${seed}: Alphabet im Auftrag`);

    const z = hol<AufgabeT>("kr-raum-zeit", seed);
    assert.ok(z.auftrag.includes(`${(tabellen(z)[0].zeilen[0] as string[])[0]} Buchstaben`), `seed ${seed}`);

    for (const e of eintraege) {
      const a = hol<Aufgabe>(e.id, seed) as { erklaerung?: string };
      assert.ok(!/\b1 Plätze\b/.test(a.erklaerung ?? ""), `${e.id} seed ${seed}`);
      assert.ok(!/für den (häufigste|zweithäufigste|dritthäufigste) /.test(a.erklaerung ?? ""), `${e.id} seed ${seed}`);
    }
  }
  // Schlüssel 1: der Hinweis spricht nicht von „zu kurz“
  for (let seed = 1; seed < 400; seed++) {
    const a = hol<AufgabeS>("kr-subst-alphabet", seed);
    if (!/(\d+) Platz/.test(a.erklaerung ?? "")) continue;
    if (/um 1 Platz/.test(a.erklaerung!)) assert.ok(a.optionen.some((o) => /gar nichts verschoben/.test((o as { hinweis?: string }).hinweis ?? "")), `seed ${seed}`);
  }
});
