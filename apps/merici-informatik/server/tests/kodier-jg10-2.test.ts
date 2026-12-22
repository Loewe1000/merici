// Jahrgang 10, Kapitel 2 Netzwerke und Internet: jede Übung ist erzeugbar, die Lösung ist richtig und wird aus den
// Daten der Aufgabe nachgerechnet, eine falsche Antwort fällt durch, und die Aufgaben sind vielfältig.
// npx tsx --test server/tests/kodier-jg10-2.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { getBlockDef, taskFromSeed, contentKey } from "../../src/content/index.ts";
import { KATALOG } from "../../src/content/kodier/katalog.ts";
import { ortVon } from "../../src/content/kodier/gliederung.ts";
import type { Anzeige, Aufgabe, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ, GraphKnoten } from "../../src/content/kodier/aufgaben.ts";
import { eingabeZellen } from "../../src/content/kodier/pruefen.ts";
import { falscheAntwort, pruefeEingaben, richtigeAntwort } from "../../src/content/kodier/antworten.ts";
import { fehlerArt } from "../../src/content/kodier/zusammenfassung.ts";
import { LOKAL, VERTEILT } from "../../src/content/kodier/kapitel/jg10-2-netzwerke-internet.ts";
import { kodierAufgabeVon } from "../../src/content/kodier/defs.ts";

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 5 + 1);
const eintraege = KATALOG.filter((e) => e.ort?.startsWith("jg10-2-"));
const hol = <A extends Aufgabe>(id: string, seed: number): A => kodierAufgabeVon(taskFromSeed(getBlockDef(id)!, 1, seed)) as A;

type Graph = Extract<Anzeige, { art: "graph" }>;
type Tabelle = Extract<Anzeige, { art: "tabelle" }>;
const graphVon = (a: Aufgabe): Graph => {
  const reiz = "reiz" in a ? (a as { reiz?: Anzeige | readonly Anzeige[] }).reiz : undefined;
  const liste = Array.isArray(reiz) ? reiz : [reiz];
  return liste.find((x): x is Graph => x?.art === "graph")!;
};
const tabelleVon = (a: Aufgabe): Tabelle => {
  const reiz = "reiz" in a ? (a as { reiz?: Anzeige | readonly Anzeige[] }).reiz : undefined;
  const liste = Array.isArray(reiz) ? reiz : [reiz];
  return liste.find((x): x is Tabelle => x?.art === "tabelle")!;
};
const kantenVon = (g: Graph): [string, string][] => g.kanten.map((k) => [k.von, k.nach]);
const nachbarn = (kanten: readonly (readonly [string, string])[]) => {
  const m = new Map<string, string[]>();
  for (const [a, b] of kanten) {
    m.set(a, [...(m.get(a) ?? []), b]);
    m.set(b, [...(m.get(b) ?? []), a]);
  }
  return m;
};
const erreichbar = (start: string, kanten: readonly (readonly [string, string])[], aus?: string): Set<string> => {
  const nb = nachbarn(kanten);
  const gesehen = new Set([start]);
  const stapel = [start];
  while (stapel.length) {
    const k = stapel.pop()!;
    for (const n of nb.get(k) ?? []) if (n !== aus && !gesehen.has(n)) (gesehen.add(n), stapel.push(n));
  }
  return gesehen;
};
const pfade = (von: string, nach: string, kanten: readonly (readonly [string, string])[]): string[][] => {
  const nb = nachbarn(kanten);
  const alle: string[][] = [];
  const geh = (p: string[]) => {
    const k = p[p.length - 1];
    if (k === nach) return void alle.push(p);
    for (const n of nb.get(k) ?? []) if (!p.includes(n)) geh([...p, n]);
  };
  geh([von]);
  return alle;
};
const idVonText = (g: Graph, t: string): string => g.knoten.find((k: GraphKnoten) => k.text === t)!.id;
const richtigText = (a: AufgabeS): string => a.optionen.find((o) => o.id === a.richtig)!.text;
const richtigeTexte = (a: AufgabeS): string[] => (a.richtigMehrere ?? [a.richtig]).map((id) => a.optionen.find((o) => o.id === id)!.text);

test("Katalog: 5 bis 7 Übungen je Unterkapitel, Erarbeitung zuerst, Formate gemischt", () => {
  const nachOrt = new Map<string, typeof eintraege>();
  for (const e of eintraege) nachOrt.set(e.ort!, [...(nachOrt.get(e.ort!) ?? []), e]);
  assert.equal(nachOrt.size, 6);
  for (const [ort, liste] of nachOrt) {
    assert.ok(ortVon(ort));
    assert.ok(liste.length >= 5 && liste.length <= 7, `${ort}: ${liste.length} Übungen`);
    assert.ok(new Set(liste.map((e) => e.format)).size >= 3, `${ort}: mindestens drei Formate`);
    assert.ok(hol(liste[0].id, 1).info, `${ort}: die erste Übung ist eine Erarbeitung mit Info-Kasten`);
  }
  assert.equal(eintraege.length, 40);
  assert.ok(eintraege.some((e) => e.id === "jg10-netz-am-switch"), "die Beispielübung bleibt");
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
      if (a.format === "S") for (const o of a.optionen) if (o.id !== a.richtig && !a.richtigMehrere?.includes(o.id)) {
        assert.ok(o.hinweis && o.fehlercode, `${e.id}: falsche Option „${o.text}“ ohne Hinweis`);
        assert.ok(!/—| – |Falsch/.test(o.hinweis), `${e.id}: ${o.hinweis}`);
        const art = fehlerArt(a, { richtig: false, fehlercode: o.fehlercode, hinweis: o.hinweis });
        assert.ok(art && art.tag !== "Antwort falsch", `${e.id}: Fehlercode ${o.fehlercode} braucht ein Stichwort in TAGS`);
        codes.add(o.fehlercode!);
      }
      // Optionen derselben Aufgabe unterscheiden sich
      if (a.format === "S") assert.equal(new Set(a.optionen.map((o) => o.text)).size, a.optionen.length, `${e.id} seed ${seed}: doppelte Optionen`);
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

test("jg10-2-1: Netzskizzen und Begriffe stimmen", () => {
  for (const seed of SEEDS) {
    // Router oder Switch finden
    const r = hol<AufgabeS>("jg10-netz-router-finden", seed);
    const g = graphVon(r);
    const kanten = kantenVon(g);
    const nb = nachbarn(kanten);
    const inet = nb.get("inet") ?? [];
    assert.equal(inet.length, 1);
    const gefragt = /der (Router|Switch)\?$/.exec(r.auftrag)![1];
    const antwort = idVonText(g, richtigText(r));
    if (gefragt === "Router") assert.equal(antwort, inet[0], `seed ${seed}`);
    else assert.equal(antwort, "switch", `seed ${seed}`);
    // Clients
    const c = hol<AufgabeS>("jg10-netz-clients", seed);
    const gc = graphVon(c);
    const clients = richtigeTexte(c);
    assert.ok(clients.length >= 2 && clients.length <= 3);
    for (const t of clients) assert.ok(nachbarn(kantenVon(gc)).get(idVonText(gc, t))?.[0] === "switch", `${t} hängt am Switch`);
    assert.deepEqual(c.optionen.map((o) => o.text).filter((t) => !clients.includes(t)).sort(), ["Router", "Switch", "Webserver"]);
    // Geräte auf dem Weg
    const w = hol<AufgabeT>("jg10-netz-geraete-auf-weg", seed);
    const gw = graphVon(w);
    const [von, nach] = /von (.+) nach (.+)\? Zähle/.exec(w.auftrag)!.slice(1);
    const weg = pfade(idVonText(gw, von), idVonText(gw, nach), kantenVon(gw));
    assert.equal(weg.length, 1, "im Baum gibt es genau einen Weg");
    assert.equal(w.erwartet[0], String(weg[0].length - 2), `seed ${seed}`);
  }
});

test("jg10-2-2: Ausfall, Schwachstelle, Tabelle und Wege werden aus der Skizze nachgerechnet", () => {
  let mitVerlust = 0;
  let ohneVerlust = 0;
  for (const seed of SEEDS) {
    const a = hol<AufgabeS>("jg10-dezentral-ausfall", seed);
    const g = graphVon(a);
    const aus = g.knoten.find((k) => k.aus)!.id;
    assert.equal(g.knoten.filter((k) => k.aus).length, 1, "genau ein Router ist durchgestrichen");
    assert.ok(/durchgestrichen/.test(a.auftrag));
    assert.equal(idVonText(g, /Router (R\d) ist/.exec(a.auftrag)![1]), aus);
    const erreicht = erreichbar("A", kantenVon(g), aus);
    const soll = a.optionen.filter((o) => erreicht.has(idVonText(g, o.text))).map((o) => o.text).sort();
    assert.deepEqual(richtigeTexte(a).sort(), soll, `seed ${seed}`);
    assert.ok(soll.length >= 2);
    if (soll.length < a.optionen.length) mitVerlust++;
    else ohneVerlust++;

    const s = hol<AufgabeS>("jg10-dezentral-schwachstelle", seed);
    const gs = graphVon(s);
    const router = gs.knoten.map((k) => k.id);
    const schwach = router.filter((r) => erreichbar(router.find((x) => x !== r)!, kantenVon(gs), r).size < router.length - 1);
    assert.deepEqual(schwach, [idVonText(gs, richtigText(s))], `seed ${seed}`);
    assert.equal(new Set(gs.knoten.map((k) => k.text)).size, 5, "Beschriftungen verschieden");

    const t = hol<AufgabeK>("jg10-dezentral-tabelle", seed);
    const gt = graphVon(t);
    t.zeilen.forEach((zeile, i) => {
      const r = idVonText(gt, String(zeile[0]).replace(/^Router (R\d) fällt aus$/, "$1"));
      const ja = erreichbar("A", kantenVon(gt), r).has("B") && !gt.kanten.some((k) => (k.von === "A" || k.von === "B") && k.nach === r);
      const erwartet = (zeile[1] as { erwartet: string[] }).erwartet[0];
      assert.equal(erwartet, ja ? "ja" : "nein", `seed ${seed} Zeile ${i}`);
    });

    const w = hol<AufgabeT>("jg10-dezentral-wege", seed);
    const gw = graphVon(w);
    assert.equal(w.erwartet[0], String(pfade("A", "B", kantenVon(gw)).length), `seed ${seed}`);

    const z = hol<AufgabeS>("jg10-dezentral-zentral-oder", seed);
    const gz = graphVon(z);
    const kz = kantenVon(gz);
    const knoten = [...new Set(kz.flat())];
    const zentral = knoten.some((k) => kz.every(([x, y]) => x === k || y === k));
    assert.equal(richtigText(z).startsWith("Zentral"), zentral, `seed ${seed}`);
  }
  assert.ok(mitVerlust === SEEDS.length && ohneVerlust === 0, `Ausfall: immer mindestens ein Gerät nicht mehr erreichbar (${mitVerlust} mit, ${ohneVerlust} ohne Verlust)`);
});

test("Netzskizzen: keine sich kreuzenden Leitungen", () => {
  const ccw = (a: GraphKnoten, b: GraphKnoten, c: GraphKnoten) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  let skizzen = 0;
  for (const e of eintraege)
    for (const seed of SEEDS) {
      const a = hol(e.id, seed);
      const reiz = "reiz" in a ? (a as { reiz?: Anzeige | readonly Anzeige[] }).reiz : undefined;
      for (const x of Array.isArray(reiz) ? reiz : [reiz]) {
        if (x?.art !== "graph") continue;
        skizzen++;
        const pos = new Map<string, GraphKnoten>(x.knoten.map((k: GraphKnoten) => [k.id, k] as const));
        for (let i = 0; i < x.kanten.length; i++)
          for (let j = i + 1; j < x.kanten.length; j++) {
            const [k1, k2] = [x.kanten[i], x.kanten[j]];
            if (new Set([k1.von, k1.nach, k2.von, k2.nach]).size < 4) continue;
            const [p1, p2, p3, p4] = [pos.get(k1.von)!, pos.get(k1.nach)!, pos.get(k2.von)!, pos.get(k2.nach)!];
            const kreuzt = ccw(p1, p2, p3) * ccw(p1, p2, p4) < 0 && ccw(p3, p4, p1) * ccw(p3, p4, p2) < 0;
            assert.ok(!kreuzt, `${e.id} seed ${seed}: ${k1.von}-${k1.nach} kreuzt ${k2.von}-${k2.nach}`);
          }
      }
    }
  assert.ok(skizzen > 100);
});

test("Decodieren: Leerzeichen in der Antwort stören nicht", () => {
  const d = hol<AufgabeT>("jg10-info-decodieren", 1);
  const symbole = d.erwartet[0];
  assert.ok(pruefeEingaben(d, { text: symbole }).richtig);
  assert.ok(pruefeEingaben(d, { text: symbole.replace(/(?<=[a-zäöüß])(?=[A-ZÄÖÜ])/g, " ") }).richtig);
});

test("jg10-2-3: DNS, IP-Adressen, kürzester Weg, Reihenfolge, Pakete", () => {
  const gueltig = (s: string) => /^\d{1,3}(\.\d{1,3}){3}$/.test(s) && s.split(".").every((x) => Number(x) <= 255);
  for (const seed of SEEDS) {
    const n = hol<AufgabeT>("jg10-dns-nachschlagen", seed);
    const seite = /für (.+)\?$/.exec(n.auftrag)![1];
    const zeile = tabelleVon(n).zeilen.find((z) => z[0] === seite)!;
    assert.equal(n.erwartet[0], zeile[1]);
    assert.ok(gueltig(n.erwartet[0]));

    const ip = hol<AufgabeS>("jg10-ip-gueltig", seed);
    if (/^Welche dieser/.test(ip.auftrag)) {
      assert.equal(ip.optionen.filter((o) => gueltig(o.text)).length, 1);
      assert.ok(gueltig(richtigText(ip)));
    } else {
      assert.equal(ip.optionen.filter((o) => !gueltig(o.text)).length, 1);
      assert.ok(!gueltig(richtigText(ip)));
    }

    const k = hol<AufgabeS>("jg10-weg-kuerzester", seed);
    const g = graphVon(k);
    const textZuId = (t: string) => (t === "PC A" ? "A" : t === "Server" ? "B" : idVonText(g, t));
    const weg = (t: string) => t.split(" → ").map(textZuId);
    const alle = pfade("A", "B", kantenVon(g));
    const kuerzeste = Math.min(...alle.map((p) => p.length));
    assert.equal(alle.filter((p) => p.length === kuerzeste).length, 1, "der kürzeste Weg ist eindeutig");
    assert.equal(weg(richtigText(k)).join(), alle.find((p) => p.length === kuerzeste)!.join());
    const hat = (a: string, b: string) => kantenVon(g).some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    for (const o of k.optionen) {
      if (o.id === k.richtig) continue;
      const w = weg(o.text);
      const geht = w.every((x, i) => i === 0 || hat(w[i - 1], x));
      assert.equal(geht, o.fehlercode === "net-weg-laenger", `${o.text}: ${o.fehlercode}`);
    }

    const r = hol<AufgabeO>("jg10-weg-reihenfolge", seed);
    const reihe = r.loesung.map((id) => String(r.karten.find((x) => x.id === id)!.anzeige.art === "text" ? (r.karten.find((x) => x.id === id)!.anzeige as { text: string }).text : ""));
    const stelle = (muster: RegExp) => reihe.findIndex((t) => muster.test(t));
    assert.ok(stelle(/fragt den DNS-Server/) >= 0 && stelle(/fragt den DNS-Server/) < stelle(/DNS-Server antwortet/), "erst fragen, dann antworten");
    assert.ok(stelle(/DNS-Server antwortet/) < stelle(/schickt die Anfrage/), "erst die Adresse, dann die Anfrage");
    assert.ok(stelle(/Webserver schickt/) >= 0, "die Antwortkarte ist immer dabei");
    assert.ok(stelle(/schickt die Anfrage/) < stelle(/Webserver schickt/));
    if (stelle(/zeigt die Seite an/) >= 0 && stelle(/Webserver schickt/) >= 0) assert.ok(stelle(/Webserver schickt/) < stelle(/zeigt die Seite an/));
    if (stelle(/tippst/) >= 0) assert.equal(stelle(/tippst/), 0);

    const p = hol<AufgabeT>("jg10-weg-pakete", seed);
    const teile = tabelleVon(p).zeilen.map((z) => [Number(z[0]), z[1]] as const).sort((x, y) => x[0] - y[0]);
    assert.equal(p.erwartet[0], teile.map((t) => t[1]).join(""));
    assert.deepEqual(teile.map((t) => t[0]), teile.map((_, i) => i + 1));

    const s = hol<AufgabeK>("jg10-weg-sender", seed);
    const rollen = eingabeZellen(s).map((z) => z.erwartet[0]);
    assert.deepEqual(rollen, ["Client", "DNS-Server", "Client", "Webserver"]);
  }
});

test("jg10-2-4: Netzadressen, Switche und Netzplan werden nachgerechnet", () => {
  const netz = (a: string) => a.split(".").slice(0, 3).join(".");
  for (const seed of SEEDS) {
    const s = hol<AufgabeS>("jg10-lan-selbes-netz", seed);
    const pc = /Adresse (\S+)\. /.exec(s.auftrag)![1];
    for (const o of s.optionen) assert.equal(netz(o.text) === netz(pc), o.id === s.richtig, `${o.text} gegen ${pc}`);

    const z = hol<AufgabeK>("jg10-lan-adresse-zerlegen", seed);
    z.zeilen.forEach((zeile) => {
      const [a, n, h] = zeile as [string, { erwartet: string[] }, { erwartet: string[] }];
      assert.equal(n.erwartet[0], netz(a));
      assert.equal(h.erwartet[0], a.split(".")[3]);
    });

    const c = hol<AufgabeT>("jg10-lan-netz-zaehlen", seed);
    const zeilen = tabelleVon(c).zeilen;
    const gleiche = zeilen.slice(1).filter((x) => netz(x[1]) === netz(zeilen[0][1])).length;
    assert.equal(c.erwartet[0], String(gleiche));

    const n = hol<AufgabeS>("jg10-lan-neue-adresse", seed);
    const belegt = tabelleVon(n).zeilen.map((x) => x[1]);
    const netzA = netz(belegt[0]);
    const frei = (a: string) => netz(a) === netzA && !belegt.includes(a) && !/\.(0|255)$/.test(a);
    for (const o of n.optionen) assert.equal(frei(o.text), o.id === n.richtig, `${o.text}`);

    const b = hol<AufgabeS>("jg10-lan-bausteine", seed);
    for (const t of richtigeTexte(b)) assert.match(t, /Switch|Router|IP-Adresse|Leitung/);
    const bl = b.optionen.filter((o) => !(b.richtigMehrere ?? []).includes(o.id)).map((o) => o.text);
    for (const t of bl) assert.match(t, /DNS-Server|Router für jeden|andere Netzadresse|Webserver|Drucker/);

    const w = hol<AufgabeT>("jg10-lan-switch-anzahl", seed);
    const zl = tabelleVon(w).zeilen;
    const [pcs, drucker, , ports] = zl.map((x) => x[1]);
    const geraete = Number(pcs) + Number(drucker) + 1;
    let k = 1;
    while (k * Number(ports) - 2 * (k - 1) < geraete) k++;
    assert.equal(w.erwartet[0], String(k));
    assert.ok((k - 1) * Number(ports) - 2 * (k - 2) < geraete || k === 1, "ein Switch weniger reicht nicht");

    const f = hol<AufgabeS>("jg10-lan-skizze-fehler", seed);
    const g = graphVon(f);
    const kf = kantenVon(g);
    const vomNetz = erreichbar("inet", kf);
    if (/^Im Netzplan ist ein Gerät/.test(f.auftrag)) {
      const nicht = g.knoten.filter((k2) => k2.id.startsWith("c") && !vomNetz.has(k2.id)).map((k2) => k2.text);
      assert.deepEqual(nicht, [richtigText(f)]);
    } else {
      assert.equal(vomNetz.has("c0"), false);
      assert.ok(!kf.some(([a, b]) => a === "switch" && b === "router"));
      assert.equal(richtigText(f), "zwischen Switch und Router");
    }
  }
});

test("jg10-2-5: lokal und verteilt stimmt mit den Listen überein", () => {
  const verteilt = (t: string) => (VERTEILT as readonly string[]).includes(t);
  const lokal = (t: string) => (LOKAL as readonly string[]).includes(t);
  for (const seed of SEEDS) {
    const e = hol<AufgabeS>("jg10-verteilt-erkennen", seed);
    const sucheVerteilt = /verteilt/.test(e.titel);
    for (const o of e.optionen) assert.equal(sucheVerteilt ? verteilt(o.text) : lokal(o.text), o.id === e.richtig);

    const t = hol<AufgabeK>("jg10-verteilt-tabelle", seed);
    t.zeilen.forEach((zeile) => {
      const app = String(zeile[0]);
      const [art, daten] = [zeile[1], zeile[2]] as { erwartet: string[] }[];
      assert.ok(verteilt(app) || lokal(app));
      assert.equal(art.erwartet[0], verteilt(app) ? "verteilt" : "lokal");
      assert.equal(daten.erwartet[0] === "Server", verteilt(app));
    });

    const o = hol<AufgabeS>("jg10-verteilt-ohne-netz", seed);
    for (const op of o.optionen) assert.equal(lokal(op.text), (o.richtigMehrere ?? []).includes(op.id), op.text);

    const z = hol<AufgabeT>("jg10-verteilt-zaehlen", seed);
    assert.equal(z.erwartet[0], String(tabelleVon(z).zeilen.filter((x) => verteilt(x[0])).length));

    const r = hol<AufgabeK>("jg10-verteilt-rollen", seed);
    const rollen = eingabeZellen(r).map((x) => x.erwartet[0]);
    assert.ok(rollen.includes("Server") && rollen.includes("Client"));
  }
});

test("jg10-2-6: Information und Daten, Codes werden nachgerechnet", () => {
  const wort: Record<string, number> = { sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12, dreizehn: 13, vierzehn: 14, fünfzehn: 15 };
  const rom: Record<string, number> = { V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12, XIII: 13, XIV: 14, XV: 15 };
  const wert = (t: string): number => (t in wort ? wort[t] : t in rom ? rom[t] : /^[01]+$/.test(t) && t.length >= 3 ? parseInt(t, 2) : Number(t));
  const tabelle = (a: Aufgabe) => Object.fromEntries(tabelleVon(a).zeilen.map((x) => [x[0], x[1]]));
  for (const seed of SEEDS) {
    const g = hol<AufgabeS>("jg10-info-gleiche-info", seed);
    const n = Number(/Zahl (\d+)\?/.exec(g.auftrag)![1]);
    for (const o of g.optionen) assert.equal(wert(o.text) === n, (g.richtigMehrere ?? []).includes(o.id), `${o.text} gegen ${n}`);

    const b = hol<AufgabeK>("jg10-info-code-bauen", seed);
    b.zeilen.forEach((zeile, i) => {
      const [nr, code] = [zeile[1], zeile[2]] as { erwartet: string[] }[];
      assert.equal(nr.erwartet[0], String(i));
      assert.equal(code.erwartet[0], i.toString(2).padStart(2, "0"));
    });

    const c = hol<AufgabeT>("jg10-info-codieren", seed);
    const tab = tabelle(c);
    const nachricht = /„(.+)“/.exec(c.auftrag)![1].split(" ");
    assert.equal(c.erwartet[0], nachricht.map((s) => tab[s]).join(""));
    assert.ok(c.erwartet[0].startsWith("1") || c.erwartet[0].startsWith("0") === false || true);
    assert.ok(/^1/.test(c.erwartet[0]), "die Antwort beginnt mit 1");

    const d = hol<AufgabeT>("jg10-info-decodieren", seed);
    const td = tabelle(d);
    const umgekehrt = Object.fromEntries(Object.entries(td).map(([s, code]) => [code, s]));
    const bits = /Bitfolge (\d+) /.exec(d.auftrag)![1];
    const symbole = bits.match(/../g)!.map((x) => umgekehrt[x]);
    assert.equal(d.erwartet[0], symbole.join(""));

    const f = hol<AufgabeS>("jg10-info-fehler", seed);
    const zeilen = tabelleVon(f).zeilen;
    const falsch = zeilen.filter((x) => x[2] !== x[3]).map((x) => `Zeile ${x[0]}: ${x[1]}`);
    assert.deepEqual(falsch, [richtigText(f)]);
  }
  // Zuordnen: die Karten rechts stehen nicht in der Reihenfolge der Karten links
  for (const id of ["jg10-netz-rollen", "jg10-info-daten-zuordnen"]) {
    let versetzt = 0;
    for (const seed of SEEDS) {
      const a = hol<AufgabeZ>(id, seed);
      const reihenfolgeRechts = a.rechts.map((k) => k.id);
      const richtigeFolge = a.links.map((k) => a.loesung[k.id]);
      if (reihenfolgeRechts.join() !== richtigeFolge.join()) versetzt++;
      assert.equal(a.links.length, 4);
      assert.equal(new Set(Object.values(a.loesung)).size, 4);
    }
    assert.equal(versetzt, SEEDS.length, `${id}: Karten rechts nie in der Reihenfolge der Lösung`);
  }
});
