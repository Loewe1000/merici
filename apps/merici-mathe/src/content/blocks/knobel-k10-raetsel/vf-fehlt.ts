// knobel-vf-fehlt: Streng geheim. Zahlen einer Tafel schwärzen, sodass man sie auch aus den Summen nicht zurückrechnen kann.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { alleSchwarz, bereich, feldName, type SchwaerzenBrett, type SchwaerzenStand } from "@schule/luecken/src/content/knobel/art-schwaerzen";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { reihung, zahlwort, ziffer } from "./fassungen";

/** Tafel Zeile für Zeile, eine Ziffer (0 bis z) je Zahl : Nummern der geheimen Zahlen : in Stufe 3 der nötige Spielraum : alle Lösungen, je Feld eine Ziffer */
const RAETSEL: Record<Level, string> = {
  1: `36n/7e8/374:06:17-28 41m9/a8k8/2hcl:18:09 a65c/7hih/13lg:89:01-45 d4ke/fcah/aib2:b:038-139-23a-478-579-67a ak58/36i4/2h77:48:59-6a-7b 3dm/h3o/ai4:04:13
    6nl6/ch7c/718b:9:018-12a-13b-458-56a-57b cja2/6768/h8k1:3b:08-19-2a 75hm/f158/25j4:58:49 215/84b/7ob:01:34-67 jb4/4j4/23b:67:01-34 3ljc/3ilm/ffhj:04:15-26-37
    8m1c/6jn1/bglc:27:36 n881/3nj8/kdb8:34:07 gc1/4ha/ld3:28:06-17 lh9/oe3/d2h:57:48 oe1/b3g/9og:24:15 n1kl/ck7j/meac:1:045-089-256-29a-357-39b 49j1/ao67/6e25:3a:2b
    n6gf/9lii/3m1a:8a:02-46 c3ib/j6db/9435:1a:29 f146/726n/gjdk:15:04-26-37 goc3/gd7j/inl4:3:047-08b-157-19b-267-2ab 79do/2gme/omf9:4:015-026-037-589-68a-78b
    ha27/i86h/g64b:2:046-08a-156-19a-367-3ab 2f49/iea2/jln8:07:34 g3j/93g/kfn:14:03-25 be6/2e6/mb3:38:56 i1f1/8na8/e9bb:13:57-9b ai9b/5d18/gk78:6:024-125-237-48a-59a-7ab`,
  2: `l9d4/32n9/o53e/7ii5:45a:029-128-689-8de-9ce 259k/h2ai/bkba/1ldl:05c:14d-16e-17f-26d-37d ho1f/7g9e/nn9i/3852:2cf:03e-067-0ab-346-38a
    m4a59/kfib1/hbl9d/251d6:9fh:047-245-57j-5ce-7ae 5g8ek/9nn3d/onae5/14572:8fj:039-345-59i-5de-9ad iaik1/5o52d/ki5em/25adg:48f:09i-35j 6lb24/gaf7l/8g2d9/f1hoe:3cg:1dh-2bi
    8nmk1/9cm1a/e869n/mfl2f:48i:05j-09f-16j-19g-27j-29h-39j 64l2k/c3ofd/gni7a/2ak9a:36f:08g-15i 2hii/k1n3/4om6/oeen:057:134-18b-1cf-389-3cd
    fcl85/92na6/e3idf/ma2dk:6bh:5cf-7af-7cg-7di-7ej-8ci-9cj hg1n/1edm/4eo4/kb3h:24e:05d-06c-07f-15c-37c o8jo/3d6f/fajn/b31l:4de:016-025-56c-58a-689
    ja476/6gnhe/2g4gj/g161o:agi:01d-03b-56d-58b-bdf a13i/ldln/24ee/4hd8:128:09a-45a-469-9ce-acd o287/f3jh/co9n/5mb2:15f:07c-27e-34c-36e-37d af3f/42kj/75n3/bdjm:25b:17a-369
    ogfi/2i84/2fe8/6j2a:48e:5ad-69d-6ac-6bf-7af k47k2/ljl7o/4oaj8/a1o1n:4gi:13j-189-1de-369-3be 7en4/bf38/eome/o162:6df:127-235-57e-5ab-79a jm7j/n27o/ojo1/3ldc:5bc:49f-78d
    1oal6/b33hk/he8fk/f64kh:067:125-1ac-1fh-2ab-2fg agljg/biaj2/28l98/d491b:9ai:5dj-8ef k938/i7h9/13hm/oce5:289:01a-056-0de-146-1ce
    oo5im/ob62o/jga5c/13h8l:8fg:036-135-56i-5bd-6ad k26a/1ea4/oi9i/kko2:14f:07d-35c d51c/ondb/gc4k/o1e2:2df:13e-167-1ab-356-39a
    4foom/ajadf/j23m9/2m6k6:bcf:01h-02g-56h-57g-agh h1h5k/6f3lb/5d9ll/abej3:17j:29g-46h a8gli/6gid2/93hgn/26oma:9bf:5eg-6aj`,
  3: `mg9mm/di89b/98e68/57b5m:bh:20:14cj-69cj i95e/8cdb/94jb/9cm7:2:20:08a-0ce h9bh7/dg9dd/oj6jm/9co6l:g:30:bej nk55/8bl8/d55f/cgd6:3a:20:046b-156b
    g4m95/join8/oahab/9ldch:f:30:abg gci7/5ig8/4chi/56fb:34:20:059b-06ab obhj/9bo8/ka4i/bc4h:7:25:236 ikdh/9cb8/ak96/k5n5:8:25:019-9cd 9k6ie/h6h5e/cbd8j/bmcc6:i:30:13g
    fd8n/8ali/6kn4/gna5:1:25:0cd-3df ee8ni/59697/odj58/775oc:de:25:034a-134b-234c dobi/mj8l/7ana/fl65:9:30:12a ffod/fo6j/lajj/e9gl:c:35:8bf 47n9/h6l5/8iid/o9i5:b:20:23a
    6d6j7/8ac7i/glgh7/dmga4:5i:20:349f-7cdf-9def ebfjn/gid6f/fm987/fllfl:cf:30:abgh-adhi-aehj bfeof/dl9m8/hd4m5/bcoo4:9:20:146-348-045 f4ib/5f88/miaj/4ob9:3:25:2ab-08b
    5c8j/afc4/5m6o/k7cc:6:20:4ce-125 6fga/g6og/j7bd/6edb:d:25:12e 5oij/d8kb/ci4b/5lf6:5:25:126-6de jcok7/b6bea/ncdd4/97lb7:b:20:01a-12c-13d 77ka/6nk5/df8c/8lll:4:15:589-68a
    fb8i/768h/em8h/6ida:0:25:38b-189 6jb68/b8nke/5km89/kmdfo:3:25:168 bm7ch/45im7/9o6bf/8k9c4:h:20:67g-78i mhec/gch5/e8in/lb4h:35:25:16ab-148b-14cf
    gj6mb/nkn9d/aekcc/7efil:8:30:035 8e8oe/a5jkn/i9jgf/bb7ce:2:25:378-3cd dncd7/cbbhf/7kelj/5ldhl:7:25:8cd-9ce`,
};
const HOBBYS = ["Schach", "Judo", "Tanz", "Chor", "Rudern"], KLASSEN = ["10a", "10b", "10c", "10d"];

function erzeuge(level: Level, rng: Rng): Draft {
  const teile = pick(rng, RAETSEL[level].split(/\s+/)).split(":"), roh = teile[0].split("/").map((z) => [...z].map(ziffer)), m = roh[0].length;
  // Zeilen und Spalten vertauschen: zs[neu] = alt
  const zs = shuffle(rng, roh.map((_, i) => i)), ss = shuffle(rng, roh[0].map((_, i) => i)), nach = (z: string) => { const i = ziffer(z); return zs.indexOf(Math.floor(i / m)) * m + ss.indexOf(i % m); }, felder = (t: string) => [...t].map(nach).sort((a, b) => a - b);
  const geheim = felder(teile[1]), spielraum = level === 3 ? Number(teile[2]) : undefined, alle = teile.at(-1)!.split("-").map((l): SchwaerzenStand => ({ art: "schwaerzen", schwarz: felder(l) })), eigen = alle[0], dazu = eigen.schwarz.length;
  const brett: SchwaerzenBrett = { art: "schwaerzen", zeilen: KLASSEN.slice(0, roh.length), spalten: shuffle(rng, HOBBYS).slice(0, m), zahlen: zs.flatMap((z) => ss.map((s) => roh[z][s])), geheim, dazu, ...(spielraum ? { spielraum } : {}) };
  // Tipp: ein Feld, das möglichst in jeder Lösung schwarz ist
  const immer = eigen.schwarz.find((i) => alle.every((l) => l.schwarz.includes(i)));
  const { tipp, mehr } = immer !== undefined ? { tipp: `Schwärze auf jeden Fall ${feldName(brett, immer)}.`, mehr: {} } : tippDrei(alle, eigen, (l) => l, (l) => `Bei jeder Lösung ist auch ${feldName(brett, l.schwarz[0])} schwarz.`, (l) => `Bei einer Lösung ist auch ${feldName(brett, l.schwarz[0])} schwarz.`);
  const namen = reihung(eigen.schwarz.map((i) => feldName(brett, i))), rot = geheim.length === 1 ? "Die rote Zahl ist geheim" : `Die ${zahlwort(geheim.length)} roten Zahlen sind geheim`;
  return knobelAufgabe({
    frage: `${rot}. Schwärze noch ${zahlwort(dazu)} weitere, sodass ${level < 3 ? "ein Spion keine geschwärzte Zahl aus den Summen ausrechnen kann" : geheim.length === 1 ? `sie mindestens ${spielraum} Spielraum hat` : `beide roten Zahlen mindestens ${spielraum} Spielraum haben`}.`,
    regelzeile: level < 3 ? "Der Spion sieht alle anderen Zahlen und alle Summen." : "Spielraum heißt: größter möglicher Wert minus kleinster. Der Spion sieht alles andere und weiß, dass keine Zahl negativ ist.",
    brett, loesung: eigen, formeln: true, ablauf: { dauer: 3 },
    regeln: [{ r: "schwaerzen.sicher" }, ...(level === 3 ? [{ r: "schwaerzen.spielraum" }] : [])],
    tipps: [
      level < 3 ? "Spiel selbst den Spion: Welche geschwärzte Zahl kannst du mit einer Summe sofort ausrechnen?" : "Spiel selbst den Spion: Wie klein und wie groß könnte eine rote Zahl sein, wenn alle Summen stimmen und nichts negativ wird?",
      ["In jeder Zeile und jeder Spalte dürfen null oder mindestens zwei Zahlen schwarz sein. Eine einzelne verrät sich sofort.", "Verbinde die schwarzen Felder abwechselnd waagerecht und senkrecht. Du brauchst einen Rundweg, der wieder am Anfang ankommt.", "Wird eine rote Zahl um 1 größer, müssen ihre schwarzen Nachbarn um 1 kleiner werden. Wie oft geht das, bis eine Zahl bei 0 ist?"][level - 1],
      tipp,
    ], ...mehr,
    weg: level < 3 ? [
      { titel: "Der Spion", text: "Er findet eine Zahl, sobald sie in ihrer Zeile oder Spalte als einzige fehlt. Danach sucht er weiter." },
      { titel: "Rundweg", text: "Sicher ist ein Rundweg: von Feld zu Feld abwechselnd waagerecht und senkrecht, bis man wieder am Anfang ist. Dann hat jede Zeile und jede Spalte darin zwei schwarze Felder." },
      { titel: "Hier", text: `Man schwärzt zum Beispiel ${namen}.` },
    ] : [
      { titel: "Rundweg", text: "Ändert man eine schwarze Zahl, müssen die anderen im Rundweg mitgehen, abwechselnd um 1 rauf und um 1 runter." },
      { titel: "Engpass", text: "Der Spielraum endet, sobald eine Zahl bei 0 ankommt. Kleine Zahlen im Rundweg machen ihn also klein. Gesucht sind Felder mit großen Zahlen." },
      { titel: "Hier", text: `Man schwärzt zum Beispiel ${namen}. ${geheim.map((i) => { const [u, o] = bereich(brett, alleSchwarz(brett, eigen), i); return `${feldName(brett, i)} kann dann ${u} bis ${o} sein, der Spielraum ist ${o - u}.`; }).join(" ")}` },
    ],
    ueberraschung: ["Eine einzige geheime Zahl zu schwärzen, reicht nie: Mit den Summen ist sie sofort wieder da.", "Statistikämter machen das wirklich so. Sie sperren neben den geheimen Zahlen noch weitere, damit niemand zurückrechnen kann.", "Auch eine geschwärzte Zahl verrät etwas. Statistikämter rechnen deshalb vorher aus, wie genau man sie eingrenzen könnte."][level - 1],
  });
}

export const vfFehlt = raetselBlock("knobel-vf-fehlt", erzeuge);
