// knobel-lin-ausreisser: Das Kerzenbild. Messungen mehrerer Kerzen in einem Bild; je Kerze eine fallende Gerade legen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { aufGerade, FARBEN, type GeradenBrett, type Strecke } from "@schule/luecken/src/content/knobel/art-geraden";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";
import { ort, type P, punkte, ziffern } from "../knobel-k7-raetsel/gitterpunkte";

/** Messungen (Stunde, Höhe), dann je Kerze zwei Punkte der Geraden; die erste Kerze steht in Tipp 3 (Stufe 1 und 2). Um 180 Grad gedreht fallen alle Geraden wieder: Höhen 1 bis 7 bleiben 1 bis 7 */
const RAETSEL: Record<Level, string> = {
  1: `173744455153727391a1-539117a13751 151737535471727391a1-17a115913771 07173435374551536191-079117513761 030514323352536171a1-05a103611471 071744455764717381a1-078117a15771
    16275556677583859194-169427856791 0736476567758494a1a3-47a3079467a1 050726343544535463a1-07a105632653 0716455456647274a1a3-07a116a35672 05151634445463729293-159305921672
    174547556367717481a1-17a147716781 061627454654657484a2-06a216742784 050616344454637292a2-06a205921672 162744454653616572a3-167227a34561 072735365464659294a1-27a107943592
    274755576364717491a1-27a147715791 14172325334152538192-149217412381 174547647375818391a1-478117a17591 060725364754616365a1-076506a14761 0717455557737491a1a3-07a317a15791
    04050734434463818292-048205920781 2637656677859395a1a4-26a4379577a1 151636455464749293a3-159316a33692 1727454647647381a1a3-27a317a14781 06172526445455828491-179106822684
    04151733344351627191-157104911751 243563646775839193a2-24a235936791 16262745646574a1a3a4-26a416a327a1 0507144344547281a1a3-05a3078114a1 062746556567758391a4-06a427656791`,
  2: `060724263544546364818293a2-0781069324a22682 0727454657646573748185a1a3-078527a145a35781 27455765666773748184a1a3a5-27a545a3578167a1 071625363745546164657392a3-25a3076516923761
    0716252735434451546472a1a3-07a1167225a32751 232527444754556162637183a1-23a1258327614771 050713163444525463729192a1-07a1059213911672 07172534374445515354618183-0781175125833761
    151727353743455471727391a1-159117a127433771 0615262744455464738284a1a2-068415a2268227a1 050607273435434454638192a2-06a2059207812743 0607172643445354637291a1a2-06a20791175343a1
    0716274563646573748191a1a3-079116a327a16581 072526444754556364718182a3-078125a326824771 0716172435444554638192a1a2-17a10781169224a2 1726274547566465738185a1a4-26a417a127854781
    0727364647556364657494a1a2-27a1079446a24763 0607273537455461636491a1a2-06a2079127a13761 060717242533344144626381a2-07810662174124a2 0716274445545661647274a1a3-07a116a327615672
    07161734455153546163739192-0791169217514561 2646576465677174758391a2a4-26a446a257716791 050617273645636474849293a1-05920684179327a1 0716273644455254557483a1a3-07a116a327833652
    0717254547545564738183a1a3-07a317a125834781 141733374553546271739192a1-149217a133913771 06071726444554657381a1a2a4-06a2078117a126a4 052527444753556364718183a1-0583258127a14771
    07173536374754556365719192-4792079117553771 06072534374445535461628183-0781066225833761`,
  3: `062745464755636475818384a4-0684278346a44781 050607152433446163728191a2-05610781159124a2 0716242735434454636472a1a2-07a1167224a22743 050717253334354453547381a1-05a1078117333573
    0607454654566472737484a1a2-068407a146a25672 072425263442445354638183a2-078124a225832642 050716274455636473839192a1-05830791169227a1 071517264445546773828491a1-07451573179167a1
    0716255464656774849294a1a3-0794169225a367a1 0307253644455253616481a1a3-03a1078125a34561 030723253542525461638183a1-03a1076323612583 062437445153545556637182a2-06a2248237515571
    052543445354667274818283a1-0583258143a16682 0716242735434445546374a1a2-07a1167424a22743 06072736444555656774818384-0684076527836781 16173645545657646573749192-1674179136925773
    1523274547556264738183a1a2-15a223a127834781 072746475564658183858794a1-07852783478187a1 071524274344455153638191a2-0781159124a22751 051627444553566163647274a1-05a1167427615672
    050727364446536364658192a1-05a1078127653692 0727364447525464658182a1a3-07a127a336524781 0507262754556364838491a1a3-05a30791268427a1 071617343744546371738192a1-078117a134923771
    061517343651545564919293a4-06a4159317513692 06073644454755636481849192-0684078136924763 07152425273441434453718182-0781157124822741 050607173435435153546291a1-05a1066217913551
    050607263334424453628191a1-05a1078126423391 052425274446535462648283a1-0583248227a14662`,
};

const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : Math.abs(a));

function erzeuge(level: Level, rng: Rng): Draft {
  const [vorn, hinten] = pick(rng, RAETSEL[level].split(/\s+/)).split("-"), halb = coin(rng), dreh = ([x, y]: readonly number[]): P => (halb ? [10 - x, 8 - y] : [x, y]), messungen = punkte(vorn).map(dreh), z = ziffern(hinten), geraden = Array.from({ length: z.length / 4 }, (_, i) => [...dreh(z.slice(4 * i, 4 * i + 2)), ...dreh(z.slice(4 * i + 2, 4 * i + 4))] as Strecke), n = geraden.length, wort = n === 3 ? "drei" : "vier", Wort = n === 3 ? "Drei" : "Vier";
  const brett: GeradenBrett = { art: "geraden", xMax: 10, yMax: 7, eigene: n, messungen }, falsch = messungen.filter((m) => !geraden.some((g) => aufGerade(g, m))), falle = Math.max(...messungen.flatMap((a, i) => messungen.slice(0, i).map((b) => { const g = [...a, ...b]; return (a[0] - b[0]) * (a[1] - b[1]) < 0 && !geraden.some((h) => aufGerade(h, a) && aufGerade(h, b)) ? messungen.filter((m) => aufGerade(g, m)).length : 0; }))), [a, b, c, d] = geraden[0];
  return knobelAufgabe({
    frage: `${Wort} Kerzen brennen${level === 3 ? ", und eine Messung ist falsch" : ". Jeder Punkt ist eine Messung, aber niemand weiß, von welcher Kerze"}. Lege ${wort} Geraden, sodass ${level === 3 ? "alle anderen Messungen auf einer liegen" : "jede Messung auf einer liegt"}.`,
    regelzeile: "Nach rechts: Stunden, nach oben: Höhe in cm. Jede Kerze brennt gleichmäßig ab. Zwei Punkte antippen legt eine Gerade.", brett, loesung: { art: "geraden", geraden }, regeln: [{ r: "geraden.kerzen", falsch: falsch.length }], formeln: true, ablauf: { dauer: 3.6, wann: "geloest" },
    anzeige: [{ name: "Getroffen", wert: { m: "geraden.getroffen" }, einheit: `\u00a0von ${messungen.length}` }],
    tipps: [
      ["Nicht jede Reihe aus drei Punkten kann eine Kerze sein. Wohin muss ihre Gerade laufen?", "Eine Gerade trifft viele Messungen und ist trotzdem falsch. Was bleibt übrig, wenn du sie weglässt?", "Welche Gerade trifft am meisten Messungen? Versuch es einmal ohne sie."][level - 1],
      ["Such dir einen Punkt ganz am Rand. Durch welche zwei anderen Punkte kann seine Gerade gehen?", "Such eine Messung, durch die nur ein oder zwei passende Geraden gehen. Fang dort an.", "Such eine Messung, durch die nur eine passende Gerade geht. Sie ist falsch, oder die Gerade stimmt."][level - 1],
      level === 3 ? `Falsch ist die Messung bei ${ort(falsch[0])}.` : `Die Messungen ${ort([a, b])} und ${ort([c, d])} gehören zur selben Kerze.`,
    ],
    weg: [
      { titel: "Mit wenig Auswahl anfangen", text: "Durch drei Messungen passt schnell eine Gerade. Fang bei einer Messung an, durch die nur eine oder zwei fallende Geraden mit weiteren Messungen gehen, und prüfe, ob der Rest aufgeht." },
      ...geraden.map((g, i) => { const t = ggt(g[2] - g[0], g[3] - g[1]), r = Math.abs(g[2] - g[0]) / t; return { titel: `Kerze ${FARBEN[i][0]}`, text: `${messungen.filter((m) => aufGerade(g, m)).map(ort).join(", ").replace(/, (?=[^,]*$)/, " und ")}: immer ${r} nach rechts, ${Math.abs(g[3] - g[1]) / t} nach unten.` }; }),
      ...(falsch.length ? [{ titel: "Übrig", text: `${ort(falsch[0])} liegt auf keiner der vier Geraden. Diese Messung ist falsch.` }] : []),
    ],
    ueberraschung: ["Durch zwei Messungen geht immer eine Gerade. Erst die dritte zeigt, ob man richtig liegt.", `Eine Gerade geht sogar durch ${falle === 4 ? "vier" : falle} Messungen und gehört trotzdem zu keiner Kerze.`, "Wer zuerst die Gerade mit den meisten Messungen legt, findet diese vier Kerzen nie."][level - 1],
  });
}

export const kerzenbild = raetselBlock("knobel-lin-ausreisser", erzeuge);
