// knobel-zuf-wege: Buchstabensalat. Buchstaben so ins Gitter legen, dass man ein Wort auf genau so vielen Wegen lesen kann wie verlangt.
import { knobelAufgabe, legung } from "@schule/luecken/src/content/knobel";
import { gitterBrett, lesewege } from "@schule/luecken/src/content/knobel/bild-wortgitter";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { reihe } from "../knobel-k5-raetsel/suche";
/** Wort im Satz: fett, sonst setzt die App vier Großbuchstaben kursiv wie den Namen eines Vierecks */
const wortText = (wort: string) => `**${wort}**`;

/** Stufe 1: Wort, Ziel, größte Zahl. Stufe 2: zwei Wörter, zwei Ziele. Stufe 3: Wort, größte Zahl, „alle Anordnungen/beste“. Dann feste Buchstaben, Musterlösung (zeilenweise) und das Feld aus Tipp 3 */
const LISTEN = [`EIS 4 8 .......I. SSSIEISII 3 | HUT 5 8 .U....... TUTHHUUUT 5 | ZUG 4 5 ........U GUGGUGUZU 4 | OHR 5 5 ...R..... HOHRHRHRR 4 | ARM 6 6 .....M...
  MRMRAMMRA 1 | BUS 6 6 B........ BSUBUBUSS 4 | TOR 6 6 .......T. TTOROROTR 4 | BOX 4 7 .......X. BBOOOXXXO 4 | EIS 5 6 ..S...... SISEEIISE 1 | HUT 5 8
  T........ TUTUHUUTH 1 | ZUG 6 6 ....Z.... ZUGUZUGGG 1 | OHR 5 8 ...H..... HRRHOHRHR 5 | ARM 4 6 ...A..... MRAARMRMM 4 | BUS 4 8 ......S.. BUSUSUSUS 1
  | TOR 4 5 O........ ORROROROT 3 | BOX 5 8 ....X.... OXBOXOBOX 3 | EIS 5 6 E........ EEIEISSSI 4 | HUT 4 5 .....T... HUTUTTTUU 1 | ZUG 5 6 ........Z
  GUGGZUUZZ 1 | OHR 5 6 H........ HRROHRHOR 4 | ARM 6 6 ........M MRMRARAMM 1 | BUS 6 6 ......S.. SUBUBUSSS 1 | TOR 6 6 ....T.... ROROTORTT 1 | BOX 4 5
  .X....... XXOOOBXXO 4 | EIS 6 6 .......S. SISIEIESS 1 | HUT 7 7 .......H. UHUTUTUHT 4 | ZUG 6 6 .G....... ZGZUZUGUG 3 | OHR 4 5 ....H.... HOHRHRRHR 7
  | ARM 7 7 ...A..... RMRARARMM 4 | BUS 7 7 ....U.... UBUSUSUBS 0`, `ROSE+HOSE 2 4 .RO....RE... EROESOHREHSS 5 | KOHL+WOHL 2 4 ..WL.K.H.... HOWLHKOHHKWL 6 | SAND+WAND 2 4 NW.D.......A NWADSANDDADA 2 | MAUS+HAUS 4 2
  A...HU.....S ASHAHUAMMAUS 3 | HUND+MUND 2 4 .....HU.H..U NUMDDHUNHNMU 0 | WALD+BALD 2 5 .W....L.AB.. AWDWDALDABAL 5 | HAND+LAND 2 5 ...L....AND.
  DHALADNAANDN 2 | TOPF+KOPF 2 6 .FO..PF..... TFOFOPFPKOKP 4 | WALD+BALD 5 2 ..W..LD...B. LDWBALDAWABA 9 | RAND+BAND 5 2 .ARR...D.... NARRDNADBDBA 5 |
  KOHL+WOHL 5 2 O.....H..W.K OHLHHLHOKWOK 3 | DOSE+ROSE 3 5 ......O..ESS RERSOSODEESS 4 | WALD+BALD 3 5 .D......AD.L BDBLALAWADLL 3 | RAND+BAND 2 6
  .DB..N.....A NDBNDNARAABA 9 | WEIN+BEIN 7 2 ...E..EW.N.. WNIEEIEWBNIB 5 | HUND+MUND 6 4 .H....NDD... UHUUMUNDDNDD 2 | HUND+MUND 3 5 ..DM..N..M..
  NNDMHUNDHMUD 1 | KOHL+WOHL 6 2 LOL........W LOLOKOHLHKOW 5 | ROSE+HOSE 4 6 R.....E...RE ROHOOSESHERE 3 | TURM+WURM 3 5 .....UW..RU. MTWRRUWMMRUR 4 |
  DOSE+ROSE 2 6 ..OO.S....R. DEOOOSEDRORS 9 | SAND+WAND 6 2 ....WAS..N.. ASDNWASADNDN 3 | DOSE+ROSE 3 6 .OSE.S...... DOSEESOROERS 6 | SAND+WAND 3 6
  .D.A...W..N. DDSAANAWWDNA 5 | TOPF+KOPF 3 5 ...FF.O.O... KFTFFPOPOOKT 7 | BUCH+TUCH 6 3 ...CB.....HU CTHCBUCHHBHU 5 | RAND+BAND 2 8 ...DANA.....
  ADNDANABRDBN 2 | TURM+WURM 2 7 R..U..M..U.. RUWUMRMRTUWM 5 | MAUS+HAUS 2 7 U.A..S.A.... UUAHMSUAAUSH 6 | RING+DING 6 3 ....I..N.G.N NGRGININDGRN 5`, `MAUS 5 5040/7 U....S.....S UAMASSAUUSUS 6 | HUND 8 7560/7 ....D...NH.. UHUHDUNDNHDN 5 | KINO 7 5040/4 ..O.....N.I. ONOININONKIO 5 | WOLF 10 7560/5
  .....LF..O.. WOWOFLFLWOLF 1 | MOND 6 5040/4 ..O...M..O.. DMONNOMDDOMN 5 | BROT 8 5040/6 ....O....T.T RRBTOBROOTOT 6 | WALD 10 7560/5 WA....D.....
  WAWAALDLWDLD 5 | FILM 6 7560/5 ..M..FI..... FIMLIFIFLMLM 1 | MAUS 4 5040/12 ..U..S.A.... AUUSSSUASUAM 6 | HUND 4 5040/19 .D....N....D UDUHNDNUNNDD 2 |
  KINO 10 7560/4 .N.....O...I ONOIKINONKOI 5 | WOLF 5 3780/4 ....FO...F.. OWOLFOLFLFFL 6 | MOND 8 3780/7 M......N...O MOMDDNONDDNO 5 | BROT 10 7560/4
  R.T.....T... RBTRBROTTOTO 5 | WALD 7 1260/4 .D.A...W.... ADLADLAWLDLD 5 | FILM 8 5040/4 ...M...I.I.. FILMMLMIFILM 5 | MAUS 4 1260/8 A..U.M......
  AAUUSMSSUAUS 1 | HUND 8 7560/4 .N.....D..N. DNUNNUHDDHNU 5 | KINO 3 1260/9 ..I...II.... KOINONIINOKN 5 | WOLF 8 5040/4 .F....L.L... OFFWLFLOLWOW 4 |
  MOND 7 5040/4 M...N.....N. MOMONNONDDND 5 | BROT 4 2520/16 ..T..BT..... RRTOOBTOBROT 1 | WALD 5 5040/4 .L....D.L... ALDDWADLLWWA 5 | FILM 8 7560/16
  .LI.......M. MLIFFILMILMM 5 | MAUS 8 7560/6 ....M.A...U. AAMSMMAUUSUS 1 | HUND 7 5040/6 H......DN... HUHUUNDDNDNN 5 | KINO 5 1680/6 .K....O....K
  IKINNIOOONOK 5 | WOLF 4 5040/20 .L...FF..... WLLOOFFWLFLO 2 | MOND 7 7560/11 N......O.D.. NMOMODNODDDN 6 | BROT 5 5040/8 ......R..B.B RTOTTORORBBB 5`].map((l) => l.split("|").map((e) => e.trim().split(/\s+/)));

const ortText = (i: number, spalten: number) => `Reihe ${Math.floor(i / spalten) + 1}, Feld ${(i % spalten) + 1}`;

function erzeuge(level: Level, rng: Rng): Draft {
  const [w, a, b, fest, muster, hex] = pick(rng, LISTEN[level - 1]), spalten = level === 1 ? 3 : 4, worte = w.split("+"), feld = parseInt(hex, 16), wort = worte[0], ziel = Number(a);
  const brett = gitterBrett({ spalten, fest, karten: [...muster].filter((_, i) => fest[i] === ".").sort(), worte, feld }), felder = [...muster], wege = worte.map((t) => lesewege(felder, spalten, t)), wegWort = (n: number) => `${n} ${n === 1 ? "Weg" : "Wege"}`;
  /** Zweige von jedem Feld mit dem n-ten Buchstaben des Worts: Ort und Zahl der Wege */
  const zweige = (t: string, n: number) => { const l = lesewege(felder, spalten, t), je = new Map<number, number>(); l.forEach((p) => je.set(p[n], (je.get(p[n]) ?? 0) + 1)); return [...je].sort((x, y) => x[0] - y[0]); };
  const baum = (t: string, n: number) => ({ text: zweige(t, n).map(([i, z]) => `${ortText(i, spalten)} hat ${wegWort(z)}`), summe: `${zweige(t, n).map(([, z]) => z).join(" + ")}${zweige(t, n).length > 1 ? ` = ${lesewege(felder, spalten, t).length}` : ""}` });
  const basis = { brett, loesung: legung(brett, felder), regelzeile: "Von Feld zu Feld geht es nach oben, unten, links oder rechts, nie schräg.", formeln: true }, tipp3 = (wo: string) => `Bei einer ${wo} liegt in ${ortText(feld, spalten)} ein ${wortText(muster[feld])}.`;
  if (level === 1) {
    const mitte = baum(wort, 1), max = Number(b);
    return knobelAufgabe({
      ...basis, frage: `Lege alle Karten. Man soll das Wort ${wortText(wort)} auf genau ${ziel} Wegen lesen können.`, regeln: [{ r: "wortgitter.genau", worte, ziele: [ziel], spalten }], ablauf: { dauer: 3.4 },
      tipps: ["Wie viele Wege gehen durch das Feld in der Mitte? Wie viele durch eine Ecke?", "Fange beim ersten Buchstaben an und zeichne einen Baum: Wohin geht es weiter, und wohin von dort?", tipp3("Lösung")],
      weg: [{ titel: "Eine Lösung", text: `Von oben gelesen stehen in den Reihen ${reihe(muster.match(/.{3}/g)!.map(wortText))}.` }, { titel: "Durch die Mitte zählen", text: `Zähle bei jedem ${wortText(wort[1])}, wie viele ${wortText(wort[0])} und wie viele ${wortText(wort[2])} daneben liegen, und nimm beides mal. ${mitte.text.join(". ")}.` }, { titel: "Zusammenzählen", text: "Zusammen sind das so viele Wege", rechnung: [mitte.summe] }],
      ueberraschung: max === ziel ? "Mehr Wege gehen mit diesen Karten nicht." : `Mit diesen Karten wären sogar ${max} Wege möglich.`,
    });
  }
  if (level === 2) {
    const ziele = [ziel, Number(b)], rest = wort.slice(1), schwanz = baum(rest, 0), anfang = worte.map((t) => baum(t, 0));
    return knobelAufgabe({
      ...basis, frage: `Lege alle Karten. Man soll ${wortText(worte[0])} auf genau ${ziele[0]} Wegen lesen können und ${wortText(worte[1])} auf genau ${ziele[1]}.`, regeln: [{ r: "wortgitter.genau", worte, ziele, spalten }], ablauf: { dauer: 4 },
      tipps: ["Was haben beide Wörter gemeinsam? Baue diesen Teil zuerst.", "Schreibe an jedes Feld mit dem zweiten Buchstaben, auf wie vielen Wegen es von dort bis zum Ende geht. Lege dann die Anfangsbuchstaben passend daneben.", tipp3("Lösung")],
      weg: [{ titel: "Eine Lösung", text: `Von oben gelesen stehen in den Reihen ${reihe(muster.match(/.{4}/g)!.map(wortText))}.` }, { titel: "Der gemeinsame Teil", text: `Beide Wörter enden auf ${wortText(rest)}. So oft geht es von jedem ${wortText(rest[0])} bis zum Ende. ${schwanz.text.join(". ")}.` }, ...worte.map((t, i) => ({ titel: i ? "Das zweite Wort" : "Das erste Wort", text: `Zähle bei jedem ${wortText(t[0])} die Wege der ${wortText(rest[0])} daneben zusammen. ${anfang[i].text.join(". ")}. Zusammen`, rechnung: [anfang[i].summe] }))],
      ueberraschung: "Nach dem ersten Buchstaben laufen beide Wörter über genau dieselben Wege.",
    });
  }
  const [raum, gut] = b.split("/").map(Number), tot = felder.flatMap((_, i) => (wege[0].some((p) => p.includes(i)) ? [] : [i]));
  return knobelAufgabe({
    ...basis, frage: `Lege alle Karten. Man soll das Wort ${wortText(wort)} auf so vielen Wegen lesen können, wie es nur geht.`, regeln: [{ r: "wortgitter.meiste", wort, spalten, ziel, weiter: true }], ablauf: { dauer: 3.8 },
    anzeige: [{ name: "Wege", wert: { m: "wortgitter.wege", wort, spalten }, erst: "geprueft", bisher: "gross" }],
    tipps: ["Welche Karten nützen gar nichts? Dort steckt noch Platz für mehr Wege.", "Die mittleren Buchstaben gehören auf Felder mit vielen Nachbarn. Anfang und Ende dürfen an den Rand.", tipp3("der besten Lösungen")],
    weg: [{ titel: "Eine der besten Lösungen", text: `Von oben gelesen stehen in den Reihen ${reihe(muster.match(/.{4}/g)!.map(wortText))}.` }, { titel: "Kaum etwas verschenkt", text: tot.length ? `Nur ${tot.length === 1 ? "eine Karte liegt" : `${tot.length} Karten liegen`} auf keinem Weg. Die mittleren Buchstaben ${wortText(wort[1])} und ${wortText(wort[2])} liegen nebeneinander und haben viele passende Nachbarn.` : `Jede Karte liegt auf einem Weg. Die mittleren Buchstaben ${wortText(wort[1])} und ${wortText(wort[2])} liegen nebeneinander und haben viele passende Nachbarn.` }, { titel: "Zählen", text: `So viele Wege gehen durch jedes ${wortText(wort[1])}. ${baum(wort, 1).text.join(". ")}. Zusammen`, rechnung: [baum(wort, 1).summe] }],
    ueberraschung: `Von ${raum} Möglichkeiten, die Karten zu legen, schaffen das nur ${gut}.`,
  });
}

export const wortgitter = raetselBlock("knobel-zuf-wege", erzeuge);
