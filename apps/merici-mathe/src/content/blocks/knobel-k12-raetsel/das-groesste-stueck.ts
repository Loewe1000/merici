// knobel-qint-gleich: Das größte Stück. Der Wert eines Stücks ist die Fläche unter der eigenen Geschmackskurve. Weil der Geschmack verschieden ist, kann jeder
// viel mehr bekommen als ein Drittel. Gespiegelt und mit vertauschten Leuten wird aus einem Eintrag bis zu zwölfmal ein anderes Rätsel.
import { knobelAufgabe, knobelMessung } from "@schule/luecken/src/content/knobel";
import { halbe, kaestchenText, LAENGE, stuecke, type TortenschnittBrett, type TortenschnittStand, tortenLoesungen, wertFuer } from "@schule/luecken/src/content/knobel/art-tortenschnitt";
import type { Brett } from "@schule/luecken/src/content/knobel/typen";
import type { Level, Rng } from "../../types";
import { type Draft, coin, pick, raetselBlock, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// drei Kurven zu je 13 Höhen, jede hat 24 Kästchen
const KURVEN = [
  eintraege(`001210123444443200124432104444212101022 002444312310020000134344244444310010132 343210001244332134432010134444312102002 020101213444400120124443224342333110102
  000101334343444322001342020101021234444 022000234334244442310012020123424312110 234431312110010011234433210020102324444 444431212010002320112223440243342321000
  132443220101343212001223444444312101200 223444210210001000243234344444321201010 210210023444444443101210204342322320100 010201213444423443221310000001023434234
  434432210102010001243344212002012134444 201101213444410022134432133443100232121 432101244310223101011244443443423101001 421001013444443234421001120100023442342
  010121023444400012332443204442421202100 431212343210044434210120104210010134444 232101343320243234431001100101012234444 444432110102042100102424442313343211012
  213444310210002123200134444444321200102 210012324323400024432113244444221010212 201212102444423442321220000010024344232 210101123444443343321010120010212443234
  201200123444420011234442122334333120010 100012343442124343200012320021012134444 444432021020010100233443232234442100202 000012343243442434431000104444211310102
  001343323212010011134343234444310100124 001012324433244232102121242001210234444`),
  eintraege(`001202124343431010233423233422342001221 342111200244343431000023442112132313134 442434212000043432123111100011012424434 234201001343423322231002424432121001342
  234434212000031011013443333100021234443 243234312100044423110232002101002434432 343431211210110121022434332312121334210 432232001233244344220010204244423201000
  442232001024413432322012112123200132442 332122422013132122201124431020234243121 434442100021202001312442341102420023443 334442010102323210122134324344323110100
  013422200134442110133123422310124323212 121312343112131223421321114434421011102 023313431211044213224310001001012343443 234344200210000023234323124344210222110
  001332124232243323431010122344212100134 001012443133401023321232342123320111344 233233431010000012344332124423421012120 102132211244310112123334312244212312110
  213343213120000120023443344311012131344 243421312011212002321134434443233100102 213200123442200112123233444421012122332 442321231012242021212433124323432121100
  110010234434323232134320001001344324201 232444210102000134423212202434211000244 012334310023421132002432342422324320010 122232123123144423100123204323210012432
  232212132122401234323321003443201212121 002444210023401221023443202001013234434`),
  eintraege(`201010234442400013442013444444231200012 001123444220242321000134443444431020001 001012124344444442000102340024433431000 011000234443400134432002423443100021243
  100242002444334434421000012000233443212 100101243344343134343100004344421000024 102002444322100232101234443434342101001 442000012443400010134423442344432001200
  212244432100001110023433444443120002322 011344421012244431210023200002002344434 001344431120220100123433444444210232000 242100021344444434200022103101024443211
  244434210100021013110244440100024443224 102334432200144431012421000010102443434 431344421000000021022444344444210010232 120012444321144443212010020021311024444
  110010234434344442001231100123444220012 131000234442143434420001102100244211244 210200123444421344442010004443102100234 002344431210001101022344443443200102421
  010113444420001231010244444444320001310 444432120200044210010134440000244343212 002232444210023210001244444443421210100 210100234443212444200012334342344200000
  001343431212020001023443444434210010242 002010124444443124442000124344202000234 000244244310044431232101102010012424344 100024444212101000134334424344422001200
  100124444310143202100134444434422100102 000212444212444344320100102102420013444`),
];
const NAMEN: [string, string, string] = ["Ida", "Ben", "Tom"], ANZAHL = ["", "ein Stück", "zwei Stücke", "drei Stücke"];
/** so viel haben alle drei zusammen bekommen, jeder nach eigenem Geschmack */
knobelMessung("tortenschnitt.zusammen", (v) => { const b = v.brett as Brett as TortenschnittBrett, s = v.stand as TortenschnittStand; return [0, 1, 2].reduce((n, p) => n + wertFuer(b, s, p, p), 0) / 2; });

function erzeuge(level: Level, rng: Rng): Draft {
  const z = ziffern(pick(rng, KURVEN[level - 1])), um = coin(rng), kurven = shuffle(rng, [0, 13, 26].map((i) => { const k = z.slice(i, i + 13); return um ? k.reverse() : k; }));
  const brett: TortenschnittBrett = { art: "tortenschnitt", personen: NAMEN, kurven, start: [4, 8], ...(level === 1 ? { mindestens: 12 } : level === 3 ? { mindestens: 14, hoechstens: 4 } : {}) };
  type L = { schnitte: number[]; personen: number[] };
  const alle = tortenLoesungen(brett), eigen = pick(rng, alle), stand = (l: L): TortenschnittStand => ({ art: "tortenschnitt", ...l }), teile = (l: L, p: number) => stuecke(l).filter((s) => s[2] === p);
  const mehrfach = (l: L) => { const p = [0, 1, 2].find((q) => teile(l, q).length > 1)!, [a, e] = teile(l, p).sort((s, t) => t[1] - t[0] - s[1] + s[0])[0]; return `bekommt ${NAMEN[p]} ${ANZAHL[teile(l, p).length]}. Eines davon reicht von ${a} cm bis ${e} cm.`; };
  const drei = level === 1 ? tippDrei(alle, eigen, stand, (l) => `Das linke Stück bekommt ${NAMEN[l.personen[0]]}.`, (l) => `Bei einer Lösung bekommt ${NAMEN[l.personen[0]]} das linke Stück.`)
    : level === 2 ? tippDrei(alle, eigen, stand, (l) => `Der linke Schnitt liegt bei ${l.schnitte[0]} cm.`, (l) => `Bei einer Lösung liegt der linke Schnitt bei ${l.schnitte[0]} cm.`)
      : tippDrei(alle, eigen, stand, (l) => `Bei jeder Lösung ${mehrfach(l)}`, (l) => `Bei einer Lösung ${mehrfach(l)}`);
  return knobelAufgabe({
    frage: level === 1 ? "Schneide die Torte zweimal durch und verteile die drei Stücke. Nach dem eigenen Geschmack soll jeder mindestens die halbe Torte bekommen."
      : level === 2 ? "Schneide die Torte zweimal durch und verteile die drei Stücke. Niemand soll ein anderes Stück besser finden als das eigene."
        : "Schneide die Torte höchstens viermal durch und verteile alle Stücke. Nach dem eigenen Geschmack soll jeder mindestens 14 der 24 Kästchen bekommen.",
    regelzeile: "Die Fläche unter der Kurve ist der Wert für diese Person, die ganze Torte immer 24 Kästchen.",
    brett, regeln: [{ r: "tortenschnitt.zufrieden" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 3.2 },
    tipps: [
      level === 1 ? "Dasselbe Stück ist nicht jedem gleich viel wert. Wer mag welchen Teil fast gar nicht?" : level === 2 ? "Neidisch ist man nur nach dem eigenen Geschmack. Vergleiche in einer Kurve alle drei Flächen." : "Wer zwei getrennte Stücke bekommt, kann sich zwei Lieblingsstellen holen. Für wen lohnt sich das?",
      level === 1 ? "Leg fest, wer das linke Stück bekommt, und schneide, sobald es dieser Person reicht. Mach es rechts genauso und prüfe die Mitte."
        : level === 2 ? "Schneide zuerst so, dass eine Person alle drei Stücke fast gleich gut findet. Gib ihr das Stück, das die anderen zwei nicht wollen."
          : "Gib zuerst jeden Zentimeter dem, dessen Kurve dort am höchsten ist. Verschiebe oder streiche dann Schnitte, wo es wenig kostet.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Ansehen", text: level === 1 ? "Lies in jeder Kurve ab, ab wo links 12 Kästchen zusammen sind, und dasselbe von rechts. Dann probiere, wer links, in der Mitte und rechts satt wird."
        : level === 2 ? "Zähle in jeder Kurve die Flächen aller drei Stücke. Ein Schnitt verschiebt immer nur zwei davon. Rücke ihn, bis niemand mehr tauschen will."
          : "Am meisten kommt heraus, wenn jeder Zentimeter an den geht, der ihn am liebsten mag. Danach spart man Schnitte an Stellen, wo zwei Kurven fast gleich hoch sind, und gleicht aus." },
      { titel: "Aufteilen", text: "Diese Aufteilung passt:", rechnung: stuecke(eigen).map(([a, e, p]) => `${a} cm bis ${e} cm für ${NAMEN[p!]}`) },
      level === 2 ? { titel: "Vergleichen", text: "So viel sind die Stücke von links jedem wert:", rechnung: NAMEN.map((n, p) => `${n}: ${stuecke(eigen).map(([a, e]) => kaestchenText(halbe(kurven[p], a, e))).join("; ")}, bekommt ${kaestchenText(wertFuer(brett, eigen, p, p))}`) }
        : { titel: "Nachzählen", text: "Nach dem eigenen Geschmack sind das:", rechnung: NAMEN.map((n, p) => `${n}: ${kaestchenText(wertFuer(brett, eigen, p, p))} Kästchen`) },
    ],
    ...(level === 1 ? { ueberraschungen: [{ text: `Zusammen haben die drei {1} Kästchen bekommen, obwohl die Torte jedem nur ${2 * LAENGE} wert ist.`, werte: [{ m: "tortenschnitt.zusammen" }] }] }
      : { ueberraschung: level === 2 ? "Für drei Personen gibt es immer zwei Schnitte, bei denen niemand neidisch ist. Bewiesen wurde das erst 1980." : "Hätten alle denselben Geschmack, wären bei gerechter Teilung nur 8 Kästchen für jeden drin." }),
  });
}
export const dasGroessteStueck = raetselBlock("knobel-qint-gleich", erzeuge);
