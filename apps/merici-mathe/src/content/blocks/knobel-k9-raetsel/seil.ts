// knobel-pyth-seil: Das Seil mit Knoten. Ein Ring aus gleich langen Stücken um rote Pflöcke, der ohne schräge Seite zu kurz ist oder zu viel einschließt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { kaestchen, seiten, type SeilringBrett } from "@schule/luecken/src/content/knobel/art-seilring";
import { ganzeWurzel, laengenQuadrat } from "@schule/luecken/src/content/knobel/laengen";
import type { Level, Rng } from "../../types";
import { ort, type P, punkte } from "../knobel-k7-raetsel/gitterpunkte";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { eintraege, spiegelung } from "./fassungen";

/** Zahl der Stücke, Fläche (ab Stufe 2), rote Pflöcke (Stufe 1 drei, sonst zwei), Ecken einer Lösung */
const RAETSEL: Record<Level, string> = {
  1: `c448183448184 c556181515581 e51848650528684 c467274467276 c456582458285 c5574815565648481 c061343030643 e0011450001114543 c2354662343446466
    c323566323666 e011254010212145411 e011536010313163635 e02064302064342 e11255511155521 e35406030356160 e35658235728285 g0004510004145150
    g4671864546868171 e0221550102125521 e21356121253561 g002136000236311110 e253450242535335350 e134566131545466623 g15515614165651 g04303604063630
    g567480545666648480 g2063842050846463 g043361030424613133 g233280222343803032 g20338020234380`,
  2: `c486735262638386 c436130212133336 c404430441432324 e5000400101121203004 e404520441515232332324 c3856251616272738385 c3205220303141425254
    e406540643535434352526 e432803252516160804333 e5858155818373748485 e5450606434434354546 c3735636737464655556 e5136213505161623233 e5257624343376565525
    c400030034242303 c484534363648486 c3130000342423131202 e405210313122220303105 c484554582846465 c441441541442425 e5854545828373748485
    c3502112222131305013 c453565373728256 c3431414515242433334 c3421313505141423233 e5252121313242415125 e5327232424353527235 c3635050847473636252
    e42033011110202232334344 e45043245051616242433334 e44053213130404252536364 e406350643535434352526`,
  3: `e403400305314140 e456823656827273 g5103600013536461210 g5056305061653636225 e5266623243435252666 e5041000011112020430 e450833050516162828373
    e5246513144445652223 e414560304242535365613 e401250002121323253534 e424560304242535365613 e461845051858373726260 e5313501111222213135
    g3025602031356544445 g3004500101145252434 g3136003041451616023 g3306520303165454454 e461833050516162828373 g6015101022223131451 g5012501111246262535
    e432631011313242436320 g3153005061614403031 e435422425353343425250 g520512021515262638340 g5136213145152626023 g3357215162663737235
    g5125102044151501312 g5617540606151857574 g3114500101145252434 g3044203044142525013 g43265113132755554 g3325520215556663230`,
};

const spanne = (l: readonly number[]) => Math.max(...l) - Math.min(...l);

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, eintraege(RAETSEL[level])), laenge = parseInt(eintrag[0], 36), k = level === 1 ? 1 : 2, soll = Number(eintrag[1]), alle = punkte(eintrag.slice(k)).map(spiegelung(rng, 8, 6)), n = level === 1 ? 3 : 2;
  const pfloecke = alle.slice(0, n), ring: P[] = alle.slice(n), brett: SeilringBrett = { art: "seilring", xMax: 8, yMax: 6, laenge, pfloecke, ...(level > 1 ? { flaeche: true as const } : {}) };
  // ohne schräge Seite: mindestens so viele Stücke (Stufe 1) und mindestens so viele Kästchen
  const gerade = 2 * (spanne(pfloecke.map((p) => p[0])) + spanne(pfloecke.map((p) => p[1]))), kleinste = laenge / 2 - 1;
  const [von, bis] = seiten(ring).find(([a, b]) => a[0] !== b[0] && a[1] !== b[1]) as [P, P], schraeg = ganzeWurzel(laengenQuadrat(von, bis))!, flaeche = { m: "seilring.flaeche" };
  return knobelAufgabe({
    frage: level === 1 ? `Spanne das Seil um alle drei roten Pflöcke. Es ist ein Ring aus ${laenge} gleich langen Stücken.` : `Das Seil ist ein Ring aus ${laenge} gleich langen Stücken. Spanne es um beide roten Pflöcke, sodass es ${level === 2 ? "genau" : "höchstens"} ${soll} Kästchen einschließt.`,
    regelzeile: "Ein Stück ist ein Kästchen lang. Das Seil berührt alle roten Pflöcke, aber nicht sich selbst.",
    brett, formeln: true, ablauf: { dauer: 3.2 }, loesung: { art: "seilring", ecken: ring, zu: true },
    regeln: [{ r: "seilring.gespannt" }, ...(level === 1 ? [] : [{ r: level === 2 ? "soll" : "hoechstens", wert: flaeche, ziel: soll, satz: `Du schließt {ist} Kästchen ein. ${level === 2 ? "Gesucht sind" : "Erlaubt sind höchstens"} {soll}.` }])],
    anzeige: [...(level === 1 ? [] : [{ name: "Kästchen", wert: flaeche, ziel: level === 2 ? soll : `bis ${soll}` }]), { name: "Länge", wert: { m: "seilring.laenge" }, ziel: laenge, erst: "geprueft" as const }],
    tipps: [
      ["Probiere erst nur waagerechte und senkrechte Seiten. Wie viele Stücke fehlen dir?", "Probiere erst nur waagerechte und senkrechte Seiten. Wie klein wird die Fläche höchstens?", "Dein Ring muss schmal werden. Welche beiden langen Seiten könnten nebeneinander laufen?"][level - 1],
      ["Schräg ist kürzer. Welche schräge Seite ist genau eine ganze Zahl von Stücken lang? Denke an 3, 4 und 5.", "Du brauchst eine schräge Seite, die genau auf ganze Stücke passt. Denke an 3, 4 und 5.", "Klapp eine Ecke nach innen. Das ändert die Fläche, aber nicht die Länge."][level - 1],
      level === 2 ? `Bei einer Lösung liegt eine Ecke bei ${ort(von)}. Dort beginnt eine schräge Seite, die ${schraeg} lang ist.` : `Bei einer Lösung läuft eine schräge Seite von ${ort(von)} nach ${ort(bis)}.`,
    ],
    weg: [
      level === 1 ? { titel: "Ohne schräge Seite", text: `Nur waagerecht und senkrecht braucht das Seil um diese Pflöcke mindestens ${gerade} Stücke. Es hat aber nur ${laenge}.` }
        : { titel: "Ohne schräge Seite", text: `Nur mit waagerechten und senkrechten Seiten schließt ein Ring aus ${laenge} Stücken mindestens ${kleinste} Kästchen ein. Das ist zu viel.` },
      { titel: "Die schräge Seite", text: "Eine Seite mit 3 zur Seite und 4 nach oben oder unten kostet 5 statt 7 Stücke und passt genau auf die Knoten.", rechnung: ["√(3² + 4²) = 5"] },
      level === 1 ? { titel: "Rest verteilen", text: "Die schräge Seite kommt zwischen zwei Pflöcke. Mit den übrigen Stücken holt man den dritten Pflock." } : { titel: "Ecken nach innen", text: "Klappt man eine Ecke nach innen, bleibt die Länge gleich, und die Fläche wird kleiner. So geht es weiter, bis sie passt." },
      { titel: "Eine Lösung", text: `Die Ecken liegen bei ${ring.map(ort).join(", ")}.${level === 1 ? "" : ` Eingeschlossen sind ${kaestchen(ring)} Kästchen.`}` },
    ],
    ...(level === 3 ? { ueberraschungen: [{ text: `Dein Ring schließt {1} Kästchen ein. Als Quadrat${laenge % 4 ? " oder fast als Quadrat" : ""} hätte dasselbe Seil Platz für ${Math.floor(laenge / 4) * Math.ceil(laenge / 4)}.`, werte: [flaeche] }] }
      : { ueberraschung: level === 1 ? `Nur mit waagerechten und senkrechten Seiten bräuchte das Seil hier mindestens ${gerade} Stücke.` : `Nur mit waagerechten und senkrechten Seiten schließt ein Ring aus ${laenge} Stücken immer mindestens ${kleinste} Kästchen ein.` }),
  });
}

export const seil = raetselBlock("knobel-pyth-seil", erzeuge);
