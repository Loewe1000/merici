// knobel-zahl-neuner: Das Bild im Bild. Kästchen färben oder das ganze Bild verkleinert hineinsetzen, bis eine Farbe genau den gesuchten Anteil hat.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { anteilText, anteilVon, anteilWort, BILD, type BildimbildBrett, type BildimbildStand } from "@schule/luecken/src/content/knobel/art-bildimbild";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { drehung } from "./fassungen";

/** vorgegebene Kästchen (Spalte, Zeile, Inhalt; 0 leer, 1 rot, in Stufe 2 2 blau und 3 Bild, sonst 2 Bild) : alle Lösungen Zeile für Zeile, R rot, B blau, * Bild, Punkt leer */
const RAETSEL: Record<Level, string> = {
  1: `:R.R.R.R.*-R.R.R.*.R-R.R.*.R.R-R.*.R.R.R-*.R.R.R.R-.***R****-*.**R****-*R**.****-**.*R****-***.R****-***R.****-****.R***-****.**R*-****R.***-****R*.**-****R**.*-****R***.
    021:R.R.*.R.*-R.*.R.R.*-R.*.*.R.R-*.R.R.R.*-*.R.*.R.R-*.*.R.R.R 020121:.R.R.*.R.-.R.*.R.R.-.*.R.R.R. 100:R.R.R.R.*-R.R.R.*.R-R.R.*.R.R-R.*.R.R.R-*.R.R.R.R-*.**R****
    021120:R.R.R.R.*-R.R.*.R.R-R.*.R.R.R-*.R.R.R.R 112021:R.R.*.R.*-R.*.*.R.R-*.R.*.R.R 000:..R.R.R.*-..R.R.*.R-..R.*.R.R-..*.R.R.R-.R.R.R.*.-.R.R.*.R.-.R.*.R.R.-.*.R.R.R.
    021:R.R.R.R.*-R.R.*.R.R-R.*.R.R.R-*.R.R.R.R 002010:*.R.R.R.*-*.R.R.*.R-*.R.*.R.R-*.*.R.R.R 002212:*R...*.R.-*R...*R..-*R.R.*...
    202:..*.R.R.R-R.*...R.R-R.*.R...R-R.*.R.R.. 011212:.**R.**R.-*R.R.*.** 110:*R**.****-***R.****-****.R***-****.**R*
    020:.R.R.R.*.-.R.R.*.R.-.R.*.R.R.-.*.R.R.R.-R.R.R...*-R.R.*...R-R.*.R...R-*.R.R...R 201:R.R.R.*.*-R.R.*.R.*-R.R.*.*.R-*.R.R.R.*-*.R.R.*.R-*.R.*.R.R
    122222:..RR...**-.R.R...** 022220:.R**.R**.-.**R.**R. 100200:R...R.R.*-R...R.*.R-R...*.R.R-*...R.R.R 022:..R.R.*.R-R...R.*.R-R.R...*.R-R.R.R.*..
    201112:R.R.*.*.*-*.R.*.R.*-*.R.*.*.R-*.R**.*** 010:R.R.R.R.*-R.R.R.*.R-R.R.*.R.R-R.*.R.R.R-*.R.R.R.R-***.R**** 100201:R.R.R.R.*-R.R.R.*.R-R.R.*.R.R-*.R.R.R.R
    000:.R**.R**.-.**R.**R. 221:R.R.*.*.R-R.*.R.*.R-R.*.*.R.R-*.R.R.*.R-*.R.*.R.R-*.*.R.R.R 120:R.R.R.R.*-R.R.R.*.R-R.R.*.R.R-R.*.R.R.R-*.R.R.R.R-****R**.*
    012220:.R.*.R.*.-.R.*.R*..-.R.*.*.R.-.R**...R.-.R**.R...-.*.*.R.R.-*..*.R.R.-*.R*...R. 002122:*..R.R.*.-*.RR...*.-*R.R...*.
    112020:..R.*...R-R...*...R-R.R.*....-R.*.**.**-*.R**..**-*****...R 212021:.R...*R..-R....*R..-.**.**R.*-*.*.**R.*-**..**R.*-***..*R.*-***.**R..
    002221:*.R.*.*.R-*.*.R.*.R-*.*.*.R.R-*****.*.R 010112:R.R.*.*.*-R.*.*.R.*-R.*.*.*.R-*.R.*.R.*-*.R.*.*.R-*.*.*.R.R-R.*.*****-***.**R.*
    012221:..R*....R-.R.*....R-.****.*.R-*.***.*.R-**.**.*.R-****..*.R-*****...R`,
  2: `021222:R.*BR.R.B-RB*.R.R.B 012:R.RBR.R.*-R.RBR.*.R-R.*BR.R.R-*.RBR.R.R 102200:*B.R.R*.*-*B.*.R.R*
    102:RBR.R.*B*-RB*.R.RB*-RB*.R.*BR-RB*.RB*.R-*BR.R.RB*-*BR.R.*BR-*BRBR.R.*-*B*.R.RBR
    201220:*.R.R.*B.-*.R.RB*..-*.RR.B.*.-*.RRB..*.-*.RBR.*..-*.R*.B.R.-*.R*B..R.-*BR.R.*..-*BRR...*.-*BR*...R.
    100212:R.RBRB*.*-R.*BRBR.*-R.*BRB*.R-*.R.RBRB*-*.RBRBR.*-*.RBRB*.R-*.*BRBR.R 012021:R.RBR.R.*-R.*BR.R.R-*.RBR.R.R 121:.RB*.R.RB-.*.R.RBRB-BR.R.*BR.
    :*R**B****-*B**R****-***RB****-***BR****-****RB***-****R**B*-****BR***-****B**R* 023:*R**B****-*B**R****-***RB****-***BR****-****RB***-****R**B*-****BR***-****B**R*
    022:.**R.*BR.-*.*R.RB.*-*R.R.*B.*-*R*...BR*-**...RBR* 212:R.R.RBRB*-R.RBRBR.*-R.RBRB*.R-R.*BRBR.R-RBR.RB*.R-RB*.RBR.R-*.R.RBRBR-*.RBRBR.R
    203:.R**BR**.-.**RB**R.-*.*R.R*B*-*.*RBR*.*-*R*..B*R*-*R*.B.*R*-*R*B..*R*-*B*R.R*.* 122:R.R.RBRB*-R.RBR.*BR-R.*BR.RBR-RBR.R.RB*-RBR.R.*BR-RB*.R.RBR-*.R.RBRBR-*BR.R.RBR
    212122:..R.RBRB*-R...RBRB*-R.R..BRB*-R.R.RB.B*-*...RBRBR-*.R..BRBR-*.R.RB.BR-*.R.RBRB. 221:R.*BR.*BR-R.*BRB*.R-RB*.R.*BR-RB*.RB*.R-*.RBRB*.R-*.*BRBR.R-*BR.R.*BR-*B*.R.RBR
    :.R**BR**.-.**RB**R.-*.*R.R*B*-*.*RBR*.*-*R.RB*.**-*R*..B*R*-*R*.B.*R*-*R*B..*R*-*B*R.R*.*-**.*BR.R*
    210:R.*BR.*BR-RBR.R.*B*-RB*.R.RB*-RB*.R.*BR-*BR.R.RB*-*BR.R.*BR-*BRBR.R.*-*B*.R.RBR 110222:.R.*.R.RB-.*.R.R.RB 013:.R.*.R.RB-.R.*BR.R.-.RB*.R.R.
    210:R.RBR.*BR-R.*BR.RBR-RBR.R.RB*-RBR.R.*BR-RBRBR.R.*-RB*.R.RBR-*BR.R.RBR-*BRBR.R.R 203120:R.*.RBR.R-R.*BR.R.R-RB*.R.R.R
    122:R.R.R.*B*-R.*.R.RB*-R.*.R.*BR-*.R.R.RB*-*.R.R.*BR-*.*.R.RBR 201023:R.R.R.*B*-R.R.RB*.*-R.RBR.*.*-RBR.R.*.*-*.R.R.*BR-*.R.RB*.R-*.RBR.*.R-*BR.R.*.R
    201010:R.R.R.*B*-R.R.RB*.*-RBR.R.*.*-*.R.R.RB*-*.R.R.*BR-*.R.RBR.*-*.R.RB*.R-*BR.R.R.*-*BR.R.*.R 023:R.RBR.*BR-R.RBRB*.R-RBR.R.*BR-RBR.RB*.R
    013110:.RB*.R**.-.R**.R*.B-.R**.R*B.-.R**.B.R*-*.B*.R.R*-*B.*.R.R*-**.*.R.RB 112210:R.R.B.R.*-R.R.B.*.R-R.*.B.R.R-*.R.B.R.R
    103022:.*...RBRB-.*.R..BRB-.*.R.RB.B-.*.R.BB.R-.*.R.BBR.-***..*BR*-***.R*B.*-***R.*B.* 003:*.R.RBRBR-*.RBRBR.R-*BR.R.RBR-*BRBR.R.R
    201012:..RBR.*.*-R.RB..*.*-*.RB...R*-*.RB..R.*-*.RB..*.R-*.RBR...*-*.RBR.*.. 000201:..RBRB*.*-.BR.R.*B*
    200112:B..RBR*.*-BR..B.*R*-*...BRBR*-*..RBRB.*-*..RBR*.B-*R..B.BR*-*R..B.*RB-*R.RB.B.*
    000100:..RBRB*.*-..BRBR*.*-..*RB.*RB-..*RBRB.*-..*RBR*.B-..*BR.*BR-..*BRBR.*-..*BRB*.R`,
  3: `102010220:****.R****.R****-****.*R**R.***** 220030:*R.**.R**R.*..R*-****R.R..R.R.***
    002310232:*.**R.R..R.R****-**.*R.R..R.R****-***.R.R..R.R****-****R.R..R.R.***-****R.R..R.R*.**-****R.R..R.R***. 221330:*.R**R.**.R**R..-****.R.RR.R.***.
    100:..R**R.**.R**R.*-*.R.*R.**.R**R.*-*.R*.R.**.R**R.*-*.R**R..*.R**R.*-*.R**R.*..R**R.*-*.R**R.**.R.*R.*-*.R**R.**.R*.R.*-*.R**R.**.R**R..-*.**.R.RR.R.****-*.**R.R..R.R****
    310:*****R*.**R*****-******R.*R****** 122322:.R.RR.R..*.*R.R.-*R.**.R***.**.R*
    211312132:.*****R**R******-*.****R**R******-**.***R**R******-***.**R**R******-****.*R**R******-*****.R**R******-******R*.R******-******R**R.*****-******R**R*.****-******R**R**.***-******R**R****.*-******R**R*****.
    101301012:.R.R*....R.RR.R.-.R.R*.R....RR.R.-.R.R*.R..R..R..R-.R.R*.R..R..R.R.-.R.R*.R..R.R..R.-.R.R*.R..R.RR...-.R.R*.R.**.R***.
    112022:.*****R**R******-*.****R**R******-**.***R**R******-***.**R**R******-****.*R**R******-******R.*R******-******R**R.*****-******R**R*.****-******R**R**.***-******R**R***.**-******R**R****.*-******R**R*****.
    202012130:.R***.R**R.**.**-*R*.*.R**R.**.**-*R***.R.*R.**.**-*R***.R*.R.**.**-*R***.R**R..*.**-*R***.R**R.*..**-*R***.R**R.**..*-*R***.R**R.**.*.-*****.R*.R.R*.**-*****R.*R.R.*.**
    220320:*R***.R**R..*.**-**.**.R**R..**R*-****R.R.*R..**** 200010:**.*..R**R.***R*-**.*.R.R*.R***** 112231:**.R***.**.R*.R.-*******..*.RR.R.
    212320:.***R.***R..**R.-*R.*R.**.*R.**.*-*R.**.***R..*.R*-****.***R.*..R.R 000012112:..R***.**.R**R.*-.**.**.R*.R*.R**
    001022:R....R.R*.R..R.R-R..R.R..*.R..R.R-R.R....R*.R..R.R-R.R..R..*.R..R.R-R.R..R.R*....R.R-R.R..R.R*.R....R-R.R..R.R*.R..R..-R.R..R.R*.*.****
    212122321:****.R****.R****-**********.R**** 310232:*****R*.**R*****-******R.*R****** 330:*****R****R****.-******R**R*****. 100200:*..**.R**R.***R*-*..**R.**.R**R**
    012310131:..R**R..*.R**R.*-*.R.*R..*.R**R.*-*.R**R....R**R.*-*.R**R..*.R.*R.*-*.R**R..*.R*.R.*-*.R**R..*.R**R..-*.***R*.*.***R**-**.***R.*.***R**-******..*.R**R**
    012320:*****R****R.****-******R**R*.**** 010:****.R****R*****-****.*R**R****** 100:*.***R****R*****-*.****R**R****** 200010:**.*.R****R*****-**.*.*R**R******
    120220230:R.R..R.RR....R.*-R.R..R.RR....*.R-R.R..R.R*....R.R-R.R..R.*R....R.R-R.R..*.RR....R.R-R.*..R.RR....R.R-*.R..R.RR....R.R
    311322132:****.R.R*.R*****-****.R.R********-******.R.R******-******.R*.R*****-******.R******** 100330:*.***R****R****.-*.****R**R*****.
    011132:****R.R..R.R****-****R.R.*R.*****-****R.R.********-****R.***R.*****-****R.****R.****-****R.********** 100200012:*..**R****R*****-*..***R**R******
    300010332:***..R****R*****-***..*R**R****** 300130:***.*R****R**.**-***.**R**R***.** 002112021:******R.R.******-********R.R.****-********R.******`,
};
const ZEICHEN = ".RB*";
const zaehle = (felder: readonly number[], f: number) => felder.filter((g) => g === f).length;

function erzeuge(level: Level, rng: Rng): Draft {
  const [vorgabe, loesungen] = pick(rng, RAETSEL[level].split(/\s+/)).split(":"), n = level === 3 ? 4 : 3, wo = drehung(rng, n), tausch = level === 2 && coin(rng);
  const farbe = (f: number) => (tausch && (f === 1 || f === 2) ? 3 - f : f);
  const fest = (vorgabe.match(/.../g) ?? []).map((t): [number, number] => { const f = Number(t[2]); return [wo(Number(t[1]) * n + Number(t[0])), level !== 2 && f === 2 ? BILD : farbe(f)]; }).sort((a, b) => a[0] - b[0]);
  const alle = loesungen.split("-").map((l): BildimbildStand => { const felder: number[] = Array(n * n).fill(0); [...l].forEach((z, i) => { felder[wo(i)] = farbe(ZEICHEN.indexOf(z)); }); return { art: "bildimbild", felder }; });
  const eigen = alle[0], farben = level === 2 ? 2 : 1, soll = [1, 2].slice(0, farben).map((f) => anteilText(anteilVon(eigen.felder, f))), brett: BildimbildBrett = { art: "bildimbild", n, farben, fest, ziel: soll };
  const zaehlung = (s: BildimbildStand) => {
    const [leer, rot, blau, bilder] = [0, 1, 2, BILD].map((f) => zaehle(s.felder, f)), teile = [`${rot} ${rot === 1 ? "rotes" : "rote"}`, ...(brett.farben === 2 ? [`${blau} ${blau === 1 ? "blaues" : "blaue"}`] : []), ...(leer ? [`${leer} ${leer === 1 ? "leeres" : "leere"}`] : [])];
    return `sind es ${teile.join(", ")} und ${bilder} ${bilder === 1 ? "Bild" : "Bilder"}.`;
  };
  const { tipp, mehr } = tippDrei(alle, eigen, (s) => s, (s) => `Bei jeder Lösung ${zaehlung(s)}`, (s) => `Bei einer Lösung ${zaehlung(s)}`);
  const rot = zaehle(eigen.felder, 1), bilder = zaehle(eigen.felder, BILD), rest = n * n - bilder, hinein = "oder setze das ganze Bild verkleinert hinein, immer wieder, ohne Ende.";
  return knobelAufgabe({
    frage: level === 2 ? `Mach Kästchen rot oder blau ${hinein} Rot soll genau ${anteilWort(soll[0])} der Fläche sein, Blau genau ${anteilWort(soll[1])}.` : `Mach Kästchen rot ${hinein} Rot soll genau ${anteilWort(soll[0])} der Fläche sein.`,
    regelzeile: level === 2 ? "Gleiche Farben dürfen sich nirgends an einer Seite berühren, auch nicht im kleinen Bild." : "Rote Flächen dürfen sich nirgends an einer Seite berühren, auch nicht im kleinen Bild.",
    brett, loesung: eigen, formeln: true, ablauf: { dauer: 2.4 },
    anzeige: [{ name: "Rot", wert: { m: "bildimbild.anteil", farbe: 1 }, erst: "geprueft" }, ...(level === 2 ? [{ name: "Blau", wert: { m: "bildimbild.anteil", farbe: 2 }, erst: "geprueft" as const }] : [])],
    regeln: [{ r: "bildimbild.beruehrung" }, { r: "bildimbild.anteil" }],
    tipps: [
      ["Setze irgendwo ein Bild hinein und prüfe. Welcher Bruch kommt heraus?", "Setze irgendwo ein Bild hinein und prüfe. Welche Brüche kommen heraus?", "Ein Bild mit Rot am Rand stößt schnell an. Wo kann Rot liegen, damit das nicht passiert?"][level - 1],
      `Das kleine Bild ist genauso aufgeteilt wie das große. Für den Anteil zählen nur die ${level === 2 ? "roten, blauen" : "roten"} und leeren Kästchen.`,
      tipp,
    ], ...mehr,
    weg: [
      { titel: "Das Bild zählt nicht mit", text: `In jedem Bild ist Rot genauso verteilt wie im Ganzen. Es bleiben ${rest} Kästchen, davon ${rot === 1 ? "1 rotes" : `${rot} rote`}.` },
      { titel: "Als Gleichung", text: "Ist x der rote Anteil, dann gilt", rechnung: [`x = ${rot}/${n * n} + ${bilder}/${n * n} · x`, `x = ${soll[0]}`] },
      { titel: "Platz", text: level === 2 ? "Ein Bild darf nur dort neben einer Farbe liegen, wo sein eigener Rand diese Farbe nicht hat." : "Ein Bild darf nur dort neben Rot liegen, wo sein eigener Rand kein Rot hat." },
    ],
    ueberraschung: [`Das ist kein Näherungswert. Unendlich viele rote Stücke sind zusammen genau ${anteilWort(soll[0])} der Fläche.`, "Ohne Bilder gehen auf neun Kästchen nur Neuntel. Jedes Bild macht neue Brüche möglich.", "Ein rotes Kästchen im Inneren und sonst nur Bilder: Dann ist der rote Anteil genau 1, so wie 0,999… genau 1 ist."][level - 1],
  });
}

export const zahlNeuner = raetselBlock("knobel-zahl-neuner", erzeuge);
