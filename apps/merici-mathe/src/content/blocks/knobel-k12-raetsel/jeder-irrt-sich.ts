// knobel-konfidenz-aussage: Jeder irrt sich mal. Möglichst viele Treffer sind falsch: Jedes Institut muss genau einmal danebenliegen. Man zählt also die
// Fehltreffer und verteilt sie auf die Strahlen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { INSTITUT, type NadelnBrett, nadelLoesungen, STRAHL, undListe, type Zone } from "@schule/luecken/src/content/knobel/art-nadeln";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock, randInt, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// Je Strahl die erste Zahl (zwei Ziffern) und je Institut die Grenzen, gezählt ab der ersten Zahl (a = 10). Der Generator vertauscht Strahlen und Institute,
// verschiebt und spiegelt. Die Lösungen sucht er selbst.
const LISTE = [
  eintraege(`233b9hbh8g32bh595c8g41bj5c9f27675b2728dj 15di7d6ddj25194829ag462aej492a42ae9g177c 2639173aah1637bjdi7f15af598gdi64ahcj9f7e 68biai2a9f476a387ebh03385a5d8f42ci268fdi 7239298e194216bj6b48436d29cj19677c186acg
    30272a7d8e062a7c491923bi9f9f6a477ebf1849 428cbh6e4a317d4a6ddi58bj6dbi2864398e6c28 57266d3b4c59cj297dbj31fjag3a7b65389gcg7d 2817aicj6d16165b375c449h7bdh1953chcj3bcj 079f9eag9g21dj9d6a9e384bdh8e4b42cj177d4c
    065a28164b15277cej7c576a5bbg9f17ae28ae5b 68286ddh8d664bbh6b7f08cibh7f2826488f4abh 673a167f8g3439499g1942af16fj7f53eiah4c6b 54aibh156d512a8d386d5727agai5b16di16dj7f 07ag7e5cfj439e372737539g8eaf8f51ei29377e
    067c29ej4c569e297f9g47fj16afbi357d6a5bbf 21ci37aiag648f48275d60379d593b26276a3719 288f5918ai45agai4bej04ej374a5a097d2a3929 154a8dag2756596d38bj1839ah2a2911agbgciah 534b8f8g1625ahbgah5a049h6d9h9d51dj6d16ai
    424b9gcibh31267f6c9g37aedj7d8f43ci6b6e6e 49cjbjdj18598d6e3b5d509g6aei8f08bgbh5d59 18ag4c4cbh40ch6c4a9d218c3a373a43bgdjbh15 312615295c396aejbjcg05biei27bi69ahcj4b9e 359fai9hbi57dh8c4a9g167bdiaiai21cjaf7c2a
    538fbjbj183128498f6e044bbjbgei249gdh8d4b 709e17297c52fj7e596a64bhbg597f096c7fbhcj 32aibj395d18cg178g5d224aaheiaf45bi8f5d8g 69di6e6ddi336dch6a9e64cjej5dai23cg9fej4a 38189gcj5d03ai9hch39479gdidjbg036ccidj5c`),
  eintraege(`168e9h7eae9e09cj6e6c593b003848dj3a5b025c4a3bbj9f206d179h8e59 135c2a5a8c39009g9d9h7cah164c6d7cbi5a068f28bjbf9d174bcjbfdhbi 006e6e8d6c8d11595c6e9hah147b277e1648108gcg7fdjbj214c198c48ej
    12188d7b59ai038g8fch28fj262a3b37197b10dh8d9fbj9h0249fj5c5b7e 045b8e6c4a8g00bjafcg9d9d179g8d3a15191037bg3baf6e175a8g157d5c 20ei9e9gei8e09385a8e8faf088gah5d8fdi119h385ccgbf00157f48495a
    25178cai9d9g008e2a4cbh6d139h9g9e8g7f043a8g3b5caf168g7c194b4a 18bj5d3a5c7d0027166a274912ae3a8fdi8e007ecibj8gag206c5a8gdi48 127efjcgagcg146d7d5aae3b0349bh6e183b148c49394aaf108e9g7d3a6d
    068d8fbg9e8d019d16af9hdi176c8f7bbi28226a37bi396d034c7c387b6e 169h7c7c3b4919ai8g3b4c8e00bj7d7c7e3b056c7d17bgbj135d4bbf5dci 097c8gcg9g6e00bh7e9g294b138f4c9h295b116dbj4c9e6e21didhbf5d7b
    008f7d6c3bdj176b8g9gdi7d11chbh4b6e8f206eci2a9eaf019hdhbj7fei 06bgbibf5d4821cg59ci6e8d22184a4c3a4a04bi9d7fcj7d00167e8e5a18 009hdi5daf2905497f4c9g5a187d29282a1805497cdh8f6d2318174a9e49
    005c196eag3b14186b6d3b28208c7f374b4b00bjcjcgfj5c162a6c5c1627 21488g7f483a167e28di8g4c02bi5b7d4b5a007d7d397d6e07dj6eai266d 00bfae2a7b8f15ai6acjahai186a7eaf2a151029398f9h4a027e165d596e
    16165b4a9g2906ae3b8cbi9h00bi8daf6d8f118daf391819239hdj9fdh49 028ecg389h9h07bh9dciai5c225cfj8gai7b175daf9h5a5b009h7f3bag7d 1416ai6cch6d037f8caicj7d0938494a4819147c9e8f497c129e8c5d187d
    03498c495c2706155dbj6dci217e3b9g278f197b188c3b28006a6c5b7c9g 199d5bbgag9f089h4b375a2a046ccibh8f4b00197caf292a22299e6a9d9e 044b286b7ddj22bj4c7c9f7f032a9f593839006dah6eaf9h21bf3a5c5dai
    255c9gbiaf5a189d3bbh5b6a026e48397c17005dcibf9ddj10bi5b5c187c 163a3a3a8c6a087f6c3848bf1217bh8e5bae078g7cdhej8e08185d192937 104a8c6e8d7e087d7fch59ag05bg9h3b6d7e22cg8cchejbh037dbj8gai6b
    05cgcg8f5c6e15chdhbg176e194c8fah9e3a02ej387b286c038gaibf9eej 04ah3b9eafdj214a7e6c7e37006e9f18ag4c258gdi394819069e2a273919 163b7d296b1813155abf4a4a006e4cae5dei05164b1737di193b4c8gagbj`),
  eintraege(`139e176e5dci434c5c5bbi1666ci599g3949425a28dj6b19184b4bcj498g 2527266dci261619297f17dj479ddj4b3a7f377ddj6d7e5966397e177d39 439eafej15ch584bbjfjae8d20bfaibf3b27679fag8dbi28649geibh7e3b
    51bhbhaf8fae19bi7b9g6bei0818484a8e6e652a1626ej6a408e4b375d9g 332a3a17273748bi5c8cei3b609d2aaebgbh156b6eah16bh544c8g7f6d5a 236ddi29cjdj44aiaf7e6aai62291516189g469e185b9d6d62af197bbi7b
    257dbfbi27dh49eiei28bj9e29di297c4b19597e5c5c9h3a41399e4bci5b 717c49bj8c7b1348182a3ach686e9fcj5b6b37155a277b6e36276c6b9e48 45dibibh497d17bg7e6d6b37225939bj4a5958bj165dagdj709h6aei4c9d
    329hbich4a8f225b164a37282138cj2a4919094c7bdh5d4b505d6e9g277f 67dhaf179hbg57396dcjci6d237faiagej3a403b6c9gbhcj079hch9g6c7e 5129di6b4a9h053a6b2a39ae297f8c9h481857af7f2a6c29475a8gdidi8d
    469g8d17ag8d69296c8f8f2a517b26283b26116e9dai9hai35dj18ejbjdh 35di5bbf5d8c50373b5b7f9h2827bj3a5d2713bf49196e19648gbg187e19 02298f8dafbf081829174cag236dbfbicicg079d7eej7b7e039hdhagbhah
    06296bei4917318dcj9g5b8f39aiai29cicj665aei8d2a4a58cj7c5bah5b 383b18bi2a2a416d298c8g2740fjei6e9h8e18aeag189g8e628d6b5a9dae 03cgaeaidi5918189edh9hdj59167c7dciai578g8d4bae6d537c6b4ach4c
    257c9f9f7c8c687dai8ebg3909ah6d5d191719189dbg3b7f39aici374c8g 395d5a4bdi9d575a27486efj677e9g2acgei149gaibj275d58cg3b26296c 667cai287b2739173aah7c8f411818397fdh20176ecj7d6e54299d8e5b5c
    252adh2a6b4b50dh9eah5d7c33379gbibffj346c9h4c9hcg44284b16bi3b 67ai8f9h49di592a6ddj3949714a399g8gbi65484c2adi7b20bfbhcj5d9g 4359272a177e50ej4a6b492a405d4b6a1928694b489f9gbg35499f379d5c
    52ci3a2a5b1662af9fah5c9f287b7e5bbj4c693bbh7c7ebh719h8f8edj17 49594c4b3b3b39bj49cg5c8d39269h8c7c6e38ai5b4bah26386bbg289hai 679h9d6c6aah21bh2a394817356d9f9ebg4924bj5b391638169e9d49afbf
    149g4b9e264b648g5aai2a4a26394c394c3911dh378fai9f288g7d8f18ci 3139ag296b5d037f4c8f5cdh30bf8gaieibh408ddi5dch39669dbf6eaiaf 21ai6eai6aai52ch3bdjdhcj209d5a6cah5d06bf7f7bahch452a7dbh3a5a`),
];
const BREIT = 20;

function erzeuge(level: Level, rng: Rng): Draft {
  const n = level === 1 ? 4 : 5, lang = 2 + 2 * n, s = pick(rng, LISTE[level - 1]), wer = shuffle(rng, [0, 1, 2, 3, 4].slice(0, n)), anfang = shuffle(rng, wer).map((k) => s.slice(k * lang, (k + 1) * lang)), von = anfang.map((x) => Number(x.slice(0, 2)));
  // Stufe 2 darf nur gegeneinander verschieben, sonst stimmt die Summe nicht mehr
  if (level === 2) for (let i = 0; i < 4; i++) { const [a, b] = shuffle(rng, [0, 1, 2, 3, 4]), d = randInt(rng, 0, Math.min(6, von[b])); if (von[a] + d <= 40) { von[a] += d; von[b] -= d; } }
  else for (let i = 0; i < n; i++) von[i] = Math.max(2, Math.min(78, von[i] + randInt(rng, -6, 6)));
  const strahlen = anfang.map((x, k) => { const z = ziffern(x.slice(2)), um = level !== 2 && coin(rng); return { von: von[k], intervalle: wer.map((i) => (um ? [von[k] + BREIT - z[2 * i + 1], von[k] + BREIT - z[2 * i]] : [von[k] + z[2 * i], von[k] + z[2 * i + 1]]) as [number, number]) }; });
  const brett: NadelnBrett = { art: "nadeln", strahlen, breit: BREIT, treffer: level === 1 ? [3, 3, 3, 3] : level === 2 ? [4, 4, 4, 4, 4] : [4, 4, 4, 4, 1], wort: level === 2 ? "Partei" : "Anteil", ...(level === 3 ? { frei: true as const } : {}), ...(level === 2 ? { summe: 100 } : {}) };
  const alle = nadelLoesungen(brett), eigen = pick(rng, alle);
  /** Nadeln in die Mitte der Zonen, mit Summe so weit verschoben, bis sie stimmt */
  const nadeln = (l: Zone[]) => { const x = l.map((z) => Math.floor((z.von + z.bis) / 2)); if (level === 2) for (let i = 0, rest = 100 - x.reduce((a, b) => a + b, 0); i < n && rest; i++) { const d = Math.max(l[i].von - x[i], Math.min(l[i].bis - x[i], rest)); x[i] += d; rest -= d; } return x; };
  const namen = (z: Zone) => undListe(z.daneben.map((i) => INSTITUT[i])), wo = alle.length > 1 ? "jeder" : "der", k0 = eigen.reduce((a, z, k) => (z.daneben.length > eigen[a].daneben.length ? k : a), 0), viele = (l: Zone[]) => l.reduce((a, z, k) => (z.daneben.length > l[a].daneben.length ? k : a), 0);
  const rater = (l: Zone[]) => INSTITUT[[0, 1, 2, 3, 4].find((i) => l.filter((z) => z.daneben.includes(i)).length > 1)!];
  const tipp = (l: Zone[], art: string, k: number) => (level === 3 ? `Bei ${art} Lösung hat ${rater(l)} nur geraten.` : `Bei ${art} Lösung ${l[k].daneben.length > 1 ? "liegen" : "liegt"} bei ${STRAHL[k]} genau ${namen(l[k])} daneben.`);
  const drei = tippDrei(alle, eigen, (l) => ({ art: "nadeln", nadeln: nadeln(l) }), (l) => tipp(l, wo, k0), (l) => tipp(l, "einer", viele(l))), x = nadeln(eigen);
  return knobelAufgabe({
    frage: ["Vier Institute haben vier Anteile geschätzt, jedes mit einem Intervall. Setze die wahren Werte so, dass jedes Institut genau dreimal richtig liegt.",
      "Fünf Institute haben fünf Parteien geschätzt, jedes mit einem Intervall. Setze die wahren Werte so, dass jedes Institut genau viermal richtig liegt.",
      "Fünf Institute haben fünf Anteile geschätzt. Vier Institute liegen genau viermal richtig, eines hat nur geraten und trifft einmal. Setze die wahren Werte."][level - 1],
    regelzeile: level === 2 ? "Zusammen sind es 100 %. Möglich sind ganze Prozent, der Rand eines Intervalls zählt dazu." : "Verschiebe die Nadeln, möglich sind ganze Prozent. Der Rand eines Intervalls zählt dazu.",
    brett, regeln: [{ r: "nadeln.treffer" }, ...(level === 2 ? [{ r: "nadeln.summe" }] : [])], loesung: { art: "nadeln", nadeln: x }, formeln: true, ablauf: { dauer: 4 },
    tipps: [
      level === 3 ? "Wie viele Fehltreffer gibt es insgesamt? Verteile sie in Gedanken auf die fünf Anteile." : "Jedes Institut soll einmal danebenliegen. Wie viele Fehltreffer müssen es also insgesamt sein?",
      level === 3 ? "Nimm ein Institut als Rater an. Es soll fast immer danebenliegen, jedes andere Institut dabei nur ein einziges Mal."
        : level === 2 ? "Suche Stellen, an denen mehrere Institute zugleich danebenliegen, jedes nur einmal. Dann schiebe, bis die Summe stimmt."
        : "Suche Stellen, an denen mehrere Institute auf einmal danebenliegen. Jedes Institut darf dabei nur einmal drankommen.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Fehler zählen", text: level === 3 ? "Vier Institute machen je einen Fehler, der Rater macht vier. Zusammen sind das:" : `${n === 4 ? "Vier" : "Fünf"} Institute machen je einen Fehler. Zusammen sind das:`, rechnung: [level === 3 ? "4 · 1 + 4 = 8 Fehltreffer" : `${n} · 1 = ${n} Fehltreffer`] },
      level === 3 ? { titel: "Den Rater suchen", text: `Ein Institut muss viermal verfehlt werden, ohne dass ein anderes dabei zweimal danebenliegt. Mit ${rater(eigen)} geht das auf.` }
        : { titel: "Zonen statt Zahlen", text: "Es kommt nur darauf an, zwischen welchen Intervallenden die Nadel steht. In jeder Zone liegen bestimmte Institute daneben. Zusammen soll jedes genau einmal vorkommen." },
      { titel: alle.length > 1 ? "Eine Lösung" : "Die Lösung", text: `Daneben liegen bei diesen Werten${level === 2 ? ", zusammen 100 %" : ""}:`, rechnung: x.map((w, k) => `${STRAHL[k]} = ${w} %: ${namen(eigen[k])}`) },
    ],
    ueberraschung: ["Ein Verfahren mit 75 % Sicherheit arbeitet genau so: Etwa jedes vierte Intervall verfehlt den wahren Wert.", "80 % Sicherheit heißt genau das: Etwa jedes fünfte Intervall liegt daneben. Dem einzelnen sieht man es nicht an.", "Ohne die wahren Werte sehen geratene Intervalle aus wie alle anderen."][level - 1],
  });
}
export const jederIrrtSich = raetselBlock("knobel-konfidenz-aussage", erzeuge);
