// knobel-vf-simpson: Jedes Spiel gewonnen. Ida trifft in jedem Spiel besser, zusammengerechnet soll trotzdem Tom vorn liegen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { BUCHSTABEN, fuehrt, quote, type QuotenBrett, type QuotenStand, type Spiel, summe } from "@schule/luecken/src/content/knobel/art-quoten";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { reihung, ziffer } from "./fassungen";
import { auswahlen, reihenfolgen, teilTipp } from "./teil-tipp";

/** je Spiel vier Zeichen (0 bis z): Treffer und Würfe von Ida, Treffer und Würfe von Tom. Alles andere rechnet der Generator aus */
const DREI = `3b28474b227a151747122215451a 554a347b792b4b173c15bc16291a 339a7859aa164b13aa247767ac16 272c2b1a89123c172279224c676a 443734235b138a14448a459c895b bc243348662326141719223467ac
  554812134a268c5844265813559a 2514454c47486646131422787946 227b33127a4a229a891726143616 6a144a1433391617228a34242229 372b8b13552315165589aa5c4a13 228abc14348c55363c1558193319
  4b19338b22acab574638141a2268 5634181a22894445892788597917 8a474512562522ab4b17281a343a 6c132329999c37277812339a4435 331333bc6a19551333392a2c5713 665a6c259c165a14229c2313565a
  7712228957242327347b3714365c 455c27284a1c7a49352422ab3614 3537aa78663a892329162223228c 4a27347b3b147713132c553c5936 161889366a253c16ac5b462a339c 22bc8a35371b456834693512bb15
  222a9c35bb34994b4c284a133367 22ab9b1878292414236a36387b14 3914347c5517449a341288166618 ab3966ac58355a13bb384a26382c 2314374a244b797b228b772b2916 1617339a442734699a474523ab15
  565b672322bc4712566b673c3917 69283b1456173337336966ab4424 33783423151b787c8c122268445c 7c265737228c683928152335348c 495c55453b1b229a56148c128b59 1249229caa46bb3b9a1223244913
  6924449a48272215232c22134a14 aa6c229a371468158c355623561a 345c8b4949375724cc6733bc3626 893c5c13494b44ab88234534777b 229abc497a1347126a37666b7818 5818356c225734693b17483b5513
  55173a1467467c4a15196824228b 56192515452522bc454c25174915 9c193b15795c152b141957242279 339b4a134b1c363b9b2948132358 893844bc347a292c666846581214 771388247a2712142a17125c569b
  3719227c123a7c3a56192c1b229a 5c13121922359956782b44676635 22ac3c2c241556153348233a8a6b 251a9b9c6c18226747155b264c27 121366125b134535338a241cbb8a 7a16492666469b4b6812229c3a27
  4a193c183b1546174539578c6869 2245125baa232259342622383a27 3715665822bc24275758453b888c 6837669b33241516227939148b13 2915457a89232336471288457a15 45355638229a992657247c477b14
  5a17365c3b1412397919474b229c aa234a1422191329bb4633ac7924 463b181c131723593412236a1249 679b596b77246b3a88ab3b284918 561a881724379b35569baa184c14 229a243989784713556737198a4c
  6c3822596912237b44234c148936 2224332522679a4a221523352917 46199b1c338959395c2547155634 363922143a1422359c8c55bc682b 44abccac46124b163338271a3627 788a25137a69332955279a783389
  228956352358ac2512391415886a 338b471679174b2a392745193b28 49184b13aa154423228a66687a15 22bc227a994a79468c3746126656 2a1913291316459cab128c37337b 5b4b334a4712231baa153a2a44bc
  994b22ac68693626bc164c17457c 3389271c7968226779128c243312`;
const FOLGE = `44893b15bc5b22563415 771422bc7b275c262312 22ab361666134c276768 2278393c33acbc124647 6958221344ab572c2a16 6739449a6c25346b6a12 273c4b262247559b4a14 4624cc7c226822894825 77bc2916223b33457a23
  2817ac1c227c44563b15 1228679c5c2722343a14 8c353519227822692513 4a274425aa89348b4b13 22ab3627221445242816 3c2a339b2218337c1214 7c124b13339b23268c49 22ac231733692b19241b 5615191a3457229b4446
  33134c14221c3346229a 44ab5534662436144913 281812132b183367132a 33ab125c2a17363cab1c 2b1833ac67573816271b 12146a598869338922bc 7946371388bc151b2614 674b228a3817229b4624 12259935361366ac2a16
  cc58228a131427154535 234aab4b229c263b2815 261622ac4b142225123c 2c17353622573524222c 892922783a273312356b 28164c149956334a2289 22791a1b12257b7c5826 22ab334b3b1b337b2714 4913191c33ac38399b79
  22353b15332b236a3512 aa1b2b1769143367229c 4a142415347a121c2267 15163c2b3335339a671c bc674b1522abaa575a49 474a447a792b229a4b13 131468352c1a3323229c 895844bc343737262715 22ac591633ab57164c3b
  44ab796c391512162614 222333ab33243815228a 222922ab66ab237b3726 28172719236a6a12228c 47124b131239331a228a 4478233917192513227a 2b18447c2289aa2a3918 22bc7c12aa2346127a25 77671416191a345b2278
  465b2b189a2922892246 227c3c1733ab37166828 3426236a151a141522bc 29156b1544ac5a166c5b 22784c3abb1b2413336a bc3422ac6a59152b229b 22348826229b12393a27 2c192257563a22895612 3927472422ab447c993a
  33132917338c2915557c 6c133457bc56339a3369 9c1c44476c252615229a 229b58385c1322344439 3b2855235567891a33ab 229a55155735191a3457 33785c25663958135645 44895a27222347244913 34154c291238229b2413
  995922bc3717123a3b18 453438133378ac4b3323 33ab695cbc24191a2278 3a1469366623229a4415 4c14226767ac1218777b 6a16884c4b13339a4b39 46243346151b44bc4a13 131b8a24591233bc3345`;
const MONATE = `22ac228b7b359c126b24338a384c39283423 33891228229b3c2b225637137a12346a4825 5924228b45792829253a6a12449a5b277856 2513237c7b35559b35122256292a22344568 3727339c161b5c13229c455979576b2422ac
  67454b28229b581222891215bcab47245b4b 77785c132614229a3379669b171b22594478 347a558a24131415559a8c12bcab6b24236a 1214371358122a17791222ac57123367227b 3c15383b4a147968121322453423181b339b
  581623352245bc89281622ab191c357c4b26 2256779a889a344627146912581212132918 2c19227978562347125b22453a295c165912 66ab449bbc9a8b4655bc88ab22781a1c4712 45123a145b1322683b2814185c15459c889b
  1215229a6b4839159c2333bc3813337cccbc 4712339b2a2b4a267c2522239c232267237c 475a22ac1417678b5c2537147b1255895746 229c22689a9b381328194712365b47136b24 22ab2268aa9a5c25558a281b261424493839
  1238897912492a193826559b581249134a13 2c174b133335124c59123c29788c44892248 44ab124a77ab3b29226b56136c375b131a1b 13142916229c898b6779348b9b8a4a14291b 22ac235c5b144a133a3c22899b469b794a14
  792325388b122256229b2717777822ab6a12 12259c12122622796c13228a44793a152728 4a146b241429229a4626678a4445229c2526 272867ac8c1256231249449a339a4b151329 33ac33bc8b231213669a7b24373a5c393524
  6a7c3a15123748263a18191c124b559b44ac 591233582915125b4913ac8a236a292a181c 234a4a133457292b5812125b339b449a7c25 5b1655bc33ab7c1412384a4b6924228b4c3b 3914237b44ab181b171b4a4b371378675925
  24256a1223477a233c2a67562278348c5a13 58126b127a35228922671314142a459c4479 237c5835225822ab58123725228a8c12ccab 485b33786a12237b13152312225626152627 5c13229b37161719124c2257191c4b4c447a
  3a143367233548133512123779572b16124c 6768228a5a384b27237c6b126a122258292a 7a1227152c185567591212138879459c237c 3538181c49136847229b569b669b4c163457 6b12381333ac8c123828463722ac2234bb78
  3a2822568a124a3c47126b36339a223433ac 228a7c123b2c2b2c55ab356b392736379c23 348c55234c29334655ab558944ac7c125a37 3b14676c4a1316182358181b59128a6822ab 55896a122b17228a34236c14bc8933146823
  22781429688b471224262616228914174925 1a1b33ab122a25277a6933892256181b7b58 886744678b123b2c22ab354767346b1233ac 22791518141548492a1756796c255925227a 3367123c339a2b1849377b14459c791222bc
  5912475922452715227a161a22ac55673627 384b889a233522781225228b334527147c13 7a12337c228b371355bc2245263a45232b18 282bbc9a45794913587c6c14125b228c3457 3b1a228b235a354a7c248a79282b4a1333bc
  3c2b6b36226788ab2414339c6a124523384b 8c1322ab33ac5b2666ab4b1b225657477b35 8c595b13999a2a17225c229c225644ab3512 47133512338b228c4b1488bc22898b7b281b 67567923347b223438144913591322781617
  48257b12272b225633ac2325789b272844bc 225613143a3c55239aac339c6b367c124a13 39146a121249347caa78228915173c2b3379 9aac1a1b44bc7c12786822ac3512454b5c26 337a899c66893c2b6b12273b6c49449b229c
  6a125912292a55bc22ac8c13132a679c3512 4813372522bc392c476c5634669a3379559a 476b228a4c148a34348c2718336b3813ab9a 899b234b227878353a14227a4813559a6b12 471355ac7c123c1849163b1622ab24184467
  4c3c4a13348c33454612229a2b194515125b 49267b47237c55bc171a559b457949134714 2234282c7b24559b2279237c2289292b3827 2a2c33897c1327148978457a222433ab7912 8b36122589ac38133b143c2a568b15182256`;

const NAMEN: [string, string] = ["Ida", "Tom"], QUOTE = "Eine Quote sagt nichts darüber, wie viele Würfe es waren. Wo wirft Tom viel, und wo wirft Ida viel?";
/** Karten in zufälliger Reihenfolge, jedes zweite Mal gespiegelt: aus Toms Fehlwürfen werden Idas Treffer und umgekehrt, alle Vergleiche bleiben. Einfach der Reihe nach gelegt (gleich) soll es noch nicht passen */
function spieleAus(rng: Rng, liste: string, gleich: (spiele: Spiel[]) => boolean): Spiel[] {
  const alle = pick(rng, liste.split(/\s+/)).match(/.{4}/g)!.map((s) => [...s].map(ziffer) as Spiel), um = coin(rng) && alle.every(([a, n]) => a < n || n < 4);
  let spiele: Spiel[];
  do spiele = shuffle(rng, um ? alle.map(([a, n, b, m]): Spiel => [m - b, m, n - a, n]) : alle); while (gleich(spiele));
  return spiele;
}
const stand = (plaetze: number[]): QuotenStand => ({ art: "quoten", plaetze });
const zeile = (name: string, t: number, w: number) => `${name}: ${t} von ${w}, das sind ${quote(t, w)}`;
const beide = (s: Spiel, vor = "") => `${vor}Ida ${s[0]} von ${s[1]} (${quote(s[0], s[1])}), Tom ${s[2]} von ${s[3]} (${quote(s[2], s[3])})`;

function drei(rng: Rng): Draft {
  const spiele = spieleAus(rng, DREI, (s) => fuehrt(summe(s.slice(0, 3))) === 1), holt = (l: number[]) => summe(l.map((i) => spiele[i])), alle = auswahlen(7, 3).filter((l) => fuehrt(holt(l)) === 1), eigen = pick(rng, alle), s = holt(eigen);
  const { tipp, mehr } = teilTipp(rng, alle, eigen, stand, (l) => l.map((i) => `ist Spiel ${BUCHSTABEN[i]} dabei`));
  return knobelAufgabe({
    frage: "In jedem dieser sieben Spiele trifft Ida besser als Tom. Lege drei Spiele aus, sodass Tom zusammengerechnet die bessere Quote hat.",
    regelzeile: "Quote = Treffer durch Würfe. 5/8 heißt 5 Treffer bei 8 Würfen.",
    brett: { art: "quoten", form: "auswahl", spiele, plaetze: 3, namen: NAMEN } satisfies QuotenBrett, regeln: [{ r: "quoten.fuehrung" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 2.8 },
    tipps: [QUOTE, "Suche ein Spiel, in dem Tom oft wirft und oft trifft. Suche dazu eins, in dem Ida oft wirft und selten trifft.", tipp], ...mehr,
    weg: [
      { titel: "Was zählt", text: "Zusammengerechnet zählen alle Treffer und alle Würfe. Ein Spiel mit vielen Würfen zählt mehr als eins mit wenigen." },
      { titel: "Was Tom hilft", text: "Tom braucht seine vielen Würfe in guten Spielen, Ida ihre vielen Würfe in schlechten." },
      { titel: "Drei Spiele", text: `Zum Beispiel ${reihung(eigen.map((i) => BUCHSTABEN[i]))}`, rechnung: [zeile("Ida", s[0], s[1]), zeile("Tom", s[2], s[3])] },
    ],
    ueberraschung: "Dreimal war Ida besser, und trotzdem liegt Tom vorn. Das kommt auch in echten Statistiken vor.",
  });
}

function folge(rng: Rng): Draft {
  const spiele = spieleAus(rng, FOLGE, (s) => s.every((_, i) => fuehrt(summe(s.slice(0, i + 1))) === i % 2)), bis = (l: number[], n: number) => summe(l.slice(0, n).map((i) => spiele[i]));
  const alle = reihenfolgen([0, 1, 2, 3, 4]).filter((l) => l.every((_, i) => fuehrt(bis(l, i + 1)) === i % 2)), eigen = pick(rng, alle);
  const { tipp, mehr } = teilTipp(rng, alle, eigen, stand, (l) => [`ist ${BUCHSTABEN[l[4]]} das letzte Spiel`]);
  return knobelAufgabe({
    frage: "In jedem Spiel trifft Ida besser als Tom. Lege die fünf Spiele in eine Reihenfolge, bei der die Führung in der Gesamtquote nach jedem Spiel wechselt.",
    regelzeile: "Nach Spiel 1 führt Ida, nach Spiel 2 soll Tom führen, dann wieder Ida und so weiter.",
    brett: { art: "quoten", form: "folge", spiele, plaetze: 5, namen: NAMEN } satisfies QuotenBrett, regeln: [{ r: "quoten.fuehrung" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 3.8 },
    tipps: [QUOTE, "Plane von hinten. Nach allen fünf Spielen führt Ida. Welches Spiel musst du weglassen, damit nach vier Spielen Tom führt?", tipp], ...mehr,
    weg: [
      { titel: "Von hinten", text: "Von hinten ist die Auswahl klein. Fünf Spiele kommen als letztes infrage, danach noch vier als vorletztes." },
      { titel: "Reihenfolge", text: `Diese Reihenfolge passt: ${eigen.map((i) => BUCHSTABEN[i]).join(" → ")}.` },
      { titel: "Die Stände", text: "So steht es nach jedem Spiel", rechnung: eigen.map((_, i) => beide(bis(eigen, i + 1))) },
    ],
    ueberraschung: "Die Führung hat viermal gewechselt, obwohl Tom kein einziges Spiel gewonnen hat.",
  });
}

function monate(rng: Rng): Draft {
  const spiele = spieleAus(rng, MONATE, (s) => [0, 3, 6].every((i) => fuehrt(summe(s.slice(i, i + 3))) === 1)), holt = (l: number[]) => summe(l.map((i) => spiele[i])), gut = auswahlen(9, 3).filter((l) => fuehrt(holt(l)) === 1);
  const alle = gut.filter((a) => a[0] === 0).flatMap((a) => gut.filter((b) => b[0] === Array.from({ length: 9 }, (_, i) => i).find((i) => !a.includes(i)) && !b.some((i) => a.includes(i))).flatMap((b) => { const c = Array.from({ length: 9 }, (_, i) => i).filter((i) => !a.includes(i) && !b.includes(i)); return fuehrt(holt(c)) === 1 ? [[a, b, c]] : []; })), eigen = pick(rng, alle), ganz = summe(spiele);
  const { tipp, mehr } = teilTipp(rng, alle, eigen, (l) => stand(l.flat()), (l) => l.flatMap((m) => auswahlen(3, 2).map(([x, y]) => `liegen ${BUCHSTABEN[m[x]]} und ${BUCHSTABEN[m[y]]} im selben Monat`)));
  return knobelAufgabe({
    frage: "In jedem der neun Spiele trifft Ida besser als Tom. Verteile die Spiele auf drei Monate, sodass in jedem Monat Tom die bessere Quote hat.",
    regelzeile: "In jeden Monat kommen drei Spiele. Ihre Reihenfolge ist egal.",
    brett: { art: "quoten", form: "monate", spiele, plaetze: 9, namen: NAMEN } satisfies QuotenBrett, regeln: [{ r: "quoten.fuehrung" }], loesung: stand(eigen.flat()), formeln: true, ablauf: { dauer: 3.8 },
    tipps: [QUOTE, "In jeden Monat muss ein Spiel, das Tom hilft, und eins, das Ida schadet. Schreib dir auf, welche das sein können.", tipp], ...mehr,
    weg: [
      { titel: "Was Tom hilft", text: "Tom hilft ein Spiel, in dem er oft wirft und oft trifft. Ida schadet ein Spiel, in dem sie oft wirft und selten trifft." },
      { titel: "Knappes zuerst", text: "Diese Spiele sind knapp. Verteile sie zuerst auf die drei Monate, dann die übrigen." },
      ...eigen.map((m) => ({ titel: reihung(m.map((i) => BUCHSTABEN[i])), text: "Dieser Monat geht an Tom", rechnung: [beide(holt(m))] })),
    ],
    ueberraschung: `Jedes Spiel geht an Ida, jeder Monat an Tom. Und über alle neun Spiele führt wieder Ida: ${quote(ganz[0], ganz[1])} gegen ${quote(ganz[2], ganz[3])}.`,
  });
}

export const vfSimpson = raetselBlock("knobel-vf-simpson", (level: Level, rng: Rng) => [drei, folge, monate][level - 1](rng));
