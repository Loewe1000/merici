// knobel-kons-schwerpunkt: Auf der Fingerspitze. Pappdreiecke finden, deren Schwerpunkt genau auf dem Finger liegt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { balanceName, dreieckName } from "@schule/luecken/src/content/knobel/art-balance";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { mitte, ort, type P, punkte } from "./gitterpunkte";

/** Finger, Punkte A, B, C … und die Dreiecke einer Lösung; die ersten zwei Buchstaben stehen in Tipp 3. + = es gibt auch Lösungen ohne dieses Paar */
const RAETSEL: Record<Level, string> = {
  1: `440512303237638097DEF+ 3510131532778295a3BCE 5404112331478184a4DEG+ 420121256065679093ADE 450210172330536195CDH 421320365662707490BCF
    4202213556618083a3ABH 44101551576582a0a3ADE 7512313555808395a7CFH 541531333557617794CDH 73132041447190a5a7CEH 521012163450558294BEH
    3202204562747780a1ABE 341220276366719092ACD 3511162340546680a4BCF 5302163341477195a3DEF 5520343642879094a6CDE 340107315053768094ABH
    3503111631375286a0CEF+ 5200172445748290a5AEF 52101427456086a0a3AEF 630520224057707691CGH 650013253352828795BGH 72061013268597a0a3CGH
    5407344260818386a1BCG 732141444670a0a5a7CEG 5200063134648792a0AEG 75010316212454a2a7CGH 7503061142445777a6DGH 6416214750627076a6AFH`,
  2: `6321346065779195a3a7ADHBCG+ 530322354070728497a1AFGBDH 531024316567708286a4AEGBDF+ 640106343662929496a0BFGCEH 530507123745507275a2DFGCEI+
    450327434761656792a6AFGBDE 631420263447707693a5AFIBGH 640725274156628295a3DEHCFI+ 52000204323454708290CGHDEI 62223042465067748290BGHDEI
    531216203560758387a4CDIBEG+ 620114224042758183a4CGHDEI 450104062730478287a4BDICFG+ 650320274345618385a7CGHDEI 33031027303554626697ADHBCG+
    532533404570748694a1CDFABI 620122264660778085a0AHIDEG 52122632404464727680AFIDEG 321216202440445260a0BCHAEF+ 531141454771739396a1BCFADI
    650417404347617387a5BGIEFH 7213334056608085a0a3BFIDEH 7504234147778095a1a7BGIDEH 6403202452578385a0a4AGIDEF 33000507132137419294EFGABI+
    33010307313553619295ABICDG 34061214405456768295ADFBCG 64042537455070859197DEICFG+ 45031125274257758397AFGBDI+ 52031022405660909396BEGAFH`,
  3: `32000412203640445280AGHDEFBCI 530432344055577085a0BFGCDHAEI 652743475163678597a5AEICDHBFG 62104250546670829094BDHAGICEF 7423354780879295a0a7AFICDGBEH
    6514163457778497a2a4BEHCDIAFG 43101214353751668082BFGCDHAEI 521620244044607292a0BEHADICFG 44062024264046668286AEIBFGCDH 32000204202440527274CFGAEHBDI
    45011317374157657797CEHBFGADI 744755606772808795a3BFGAEICDH 53133034515557727491BFGAEICDH 55072747515367718587BEHCDFAGI 622240426064668084a0AEIBFGCDH
    5401052530567681a5a7AEHBFGCDI 35030715273143475587BFHDEGACI 35030711232747556775AFGCEHBDI 55061326576275778297BFGCDHAEI 5517212437415787a4a7CDHBFGAEI
    42002022244460626482BDIAGHCEF 550711354347758387a7AFGBEICDH 32000412202444526072BDIAFGCEH 63202242557577909294AEIBFGCDH 430104212436417284a4ADICEGBFH
    33000204303537606267AFHBDICEG 43010422305156727477CDIBEHAFG 520020234056607396a0BDHAEICFG 6507264663678386a2a5AFICDGBEH 65040626678287a2a4a7CDGBEIAFH`,
};

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, RAETSEL[level].split(/\s+/)), [finger, ...liste] = punkte(eintrag.replace(/[A-I+]+$/, "")), namen = /[A-I]+/.exec(eintrag)![0], mehrere = eintrag.endsWith("+");
  const gruppen = Array.from({ length: level }, (_, k) => [...namen.slice(3 * k, 3 * k + 3)].map((n) => n.charCodeAt(0) - 65)), [x, y] = [...namen.slice(0, 2)].sort();
  // Beispiel für den Weg: die Ecke, die am weitesten vom Finger weg ist
  const weit = gruppen.flatMap((g) => g.map((i) => ({ i, g, d: Math.hypot(liste[i][0] - finger[0], liste[i][1] - finger[1]) }))).sort((a, b) => b.d - a.d)[0], andere = weit.g.filter((i) => i !== weit.i).sort((a, b) => a - b) as [number, number];
  const M = mitte(...(andere.map((i) => liste[i]) as [P, P])), beispiel = `Von ${balanceName(weit.i)} aus durch den Finger und noch halb so weit, das ist die Stelle ${ort(M)}. Genau dort liegt die Mitte von ${andere.map(balanceName).join(" und ")}.`, fertig = gruppen.map(dreieckName).sort();
  return knobelAufgabe({
    frage: ["Wähle drei Punkte als Ecken. Das Pappdreieck soll genau auf der Fingerspitze balancieren.", "Wähle zwei Pappdreiecke mit sechs verschiedenen Ecken. Beide sollen auf derselben Fingerspitze balancieren.", "Verteile alle neun Punkte auf drei Pappdreiecke. Alle drei sollen auf derselben Fingerspitze balancieren."][level - 1],
    brett: { art: "balance", xMax: 10, yMax: 7, finger, punkte: liste, dreiecke: level }, loesung: { art: "balance", gruppen }, regeln: [{ r: "balance.alle" }], formeln: true, ablauf: { dauer: [2, 3.2, 4][level - 1] },
    tipps: [
      ["Auf welche Seite kippt dein Dreieck? Dort liegt zu viel Pappe.", "Finde erst ein Dreieck, das balanciert. Bleibt für das zweite noch etwas übrig?", "Mancher Punkt passt nur in ein einziges Dreieck. Suche ihn zuerst."][level - 1],
      ["Wähle eine Ecke. Gegenüber, halb so weit vom Finger, liegt die Mitte der beiden anderen.", "Von einer Ecke durch den Finger und noch halb so weit: Dort liegt die Mitte der beiden anderen Ecken.", "Beginne mit der Ecke, die am weitesten vom Finger weg ist. Gegenüber, halb so weit, liegt die Mitte ihrer beiden Partner."][level - 1],
      `${mehrere ? "Bei einer Lösung gehören die" : "Die"} Punkte ${x} und ${y} ${mehrere ? "" : "gehören "}zum selben Dreieck.`,
    ],
    weg: [
      { titel: level === 1 ? "Eine Ecke wählen" : "Mit einer Ecke anfangen", text: beispiel },
      ...(level === 1 ? [{ titel: "Passt es nicht?", text: "Gibt es zu einer Ecke kein Paar mit dieser Mitte, gehört sie nicht dazu. Dann ist die nächste dran." }]
        : level === 2 ? [{ titel: "Weitersuchen", text: "So findet man alle Dreiecke, die balancieren. Davon braucht man zwei ohne gemeinsame Ecke." }]
          : [{ titel: "Aufpassen", text: "Manche Dreiecke balancieren auch, nehmen aber anderen Punkten den Partner weg. Bleibt am Ende eins übrig, das kippt, muss man ein früheres tauschen." }]),
      { titel: "Lösung", text: level === 1 ? `Das Dreieck ${fertig[0]} balanciert.` : `Zusammen passen ${fertig.join(", ").replace(/, (?=[^,]*$)/, " und ")}.` },
    ],
    ueberraschung: ["Der Finger teilt jede Linie von einer Ecke zur Mitte der Gegenseite im Verhältnis 2 zu 1.", "Legst du beide Dreiecke übereinander, balancieren sie zusammen immer noch.", "Alle neun Punkte zusammen haben ihren Schwerpunkt auch genau auf dem Finger."][level - 1],
  });
}

export const fingerspitze = raetselBlock("knobel-kons-schwerpunkt", erzeuge);
