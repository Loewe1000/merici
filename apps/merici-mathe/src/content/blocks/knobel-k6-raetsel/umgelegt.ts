// knobel-achsen-zaehlen: Umgelegt. Wenige Hölzchen umlegen, bis die Figur genau die verlangte Symmetrie hat.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { platzWorte, symmetrie, type Achse, type StaebeBrett } from "@schule/luecken/src/content/knobel/art-staebe";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** 4 × 4 Punkte. Plätze der Hölzchen : diese kommen weg : dorthin : Zahl der Achsen und Teil der Drehung (1 keine, 2 halbe, 4 viertel); ! = einzige Lösung */
const FIGUREN: Record<Level, string[]> = {
  1: "0348cegi:0:2:11 125dfh:5:7:11 1257deij:5:8:02! 01357deh:0:i:22! 01467cegh:g:3:11 45hijn:h:8:11 1458di:d:e:02 3467agil:a:d:22! 367chl:c:4:11 78fhjm:m:2:11 01267deh:0:i:02 457fhj:7:d:22 346gikl:k:7:11! 467aghklm:7:i:11 278ehi:8:f:02! 345dfhij:3:e:22! 478dhijl:h:5:11 01345dhi:0:e:11 145ehi:1:f:02 245efhij:2:d:22 348hin:3:b:11! 79abilmn:9:8:11 467hlm:4:g:02 678abhilm:b:4:22! 78abfhjn:f:l:11! 467bdgikm:b:3:11! 128dei:2:j:02! 4aehil:e:m:22! 01236deg:0:k:11 03467cegh:0:i:11 457dhijmn:4:e:02 013467di:i:h:22! 45adfhijl:a:n:11! 57behijm:e:8:11! 3478dh:d:i:02 13457dehm:m:i:22! 34689agkm:6:i:11 23467cdei:2:g:11! 578hin:5:m:02! 2457ehim:m:f:22!".split(" "),
  2: "346deghikm:km:1c:02 013678cghi:38:de:22 3456cdfghi:5f:1e:02! 0124578fhl:0l:dj:22! 1789ehikl:8l:3g:02 24578dfhlm:lm:1j:22 0457defh:0e:2j:02 0145dfhi:01:ej:22! 0127defhi:0f:46:02 4578adjm:4d:il:22 01357cdfhi:0c:eg:02 45678efh:68:2i:22 34679bhlmn:bn:ag:02! 0346bcegim:0b:7k:22 3458achimn:3c:7b:02 234567dei:26:1h:22! 3689aghilm:3g:45:02 578bfhim:fh:4a:22 3469eghikm:3e:7l:02 167cdghilm:lm:0e:22! 145dfijn:in:8h:02! 469cghkl:cg:7i:22 34578abgjm:3g:il:02 34567ahkm:5a:ce:22! 45defhijl:4d:7m:02 3467bceilm:bl:gk:22! 034567chj:06:1e:02 145dehjn:1n:fi:22 36789aehik:8e:4l:02! 48fhijlm:4f:7n:22 457abehil:eh:39:02 4679abhk:bk:3l:22 45678fhklm:6k:ej:02 24578defij:45:1h:22 0458defhjm:0d:7l:02 5678abjl:6b:im:22 468bdhijmn:6d:7l:02! 3478egi:3g:5m:22 034678dhin:06:cm:02 345bghjlmn:3g:ai:22!".split(" "),
  3: "1567adeghijl:el:4m:04! 3478abcijlmn:3c:5h:44! 0145ehim:0m:8f:04! 34579afghikl:5f:6m:44! 01578ehi:07:4f:04! 012457cdeghi:25:36:44! 479bhklm:bk:6g:04! 123478efghij:3g:5d:44! 134567adehjm:3e:gi:04! 13578abdejlm:7b:6g:44! 78aehilm:el:5n:04 4568abehijmn:6e:7l:44! 467deghl:6l:03:04 24578abeijmn:2e:hl:44! 1478aeil:1a:3h:04! 12578dfhijln:ln:4e:44! 2578dehi:8h:4j:04! 34578defhlmn:fn:6i:44! 245ehijm:hm:7d:04! 4679cdghiklm:cd:3a:44! 4567efhi:67:18:04 3456789eghil:9g:dm:44! 3478abdeghil:bd:1j:04! 5789abehjlmn:9e:4i:44! 478behin:bn:3l:04! 34678adghikm:8d:9l:44! 12458eij:18:7d:04 0134cdeghilm:lm:67:44! 678dhimn:6d:5a:04 03679acghilm:0c:4k:44! 67eghilm:ei:49:04! 01578defhijm:0m:24:44! 67dehikm:ek:45:04! 134679adghim:1d:kl:44! 4679bilm:69:8j:04 278efhjn:en:1d:44! 67aghklm:gm:3i:04 45789abfhijl:9f:mn:44! 348cdhin:8n:16:04! 34679deghikl:de:am:44!".split(" "),
};
const ZIEL: Record<string, string> = {
  11: "genau eine Symmetrieachse hat", 22: "genau zwei Symmetrieachsen hat", 44: "genau vier Symmetrieachsen hat",
  "02": "nach einer halben Drehung gleich aussieht, aber keine Symmetrieachse hat", "04": "nach einer Vierteldrehung gleich aussieht, aber keine Symmetrieachse hat",
};
const SATZ: Record<string, string> = {
  22: "Wer zwei Achsen hat, sieht auch nach einer halben Drehung gleich aus.", 44: "Mehr als vier Achsen gehen auf dem Punktefeld nicht.",
  "02": "Die Figur hat keine Achse und ist trotzdem symmetrisch.", "04": "Vier gleiche Lagen und trotzdem keine einzige Achse.",
};
const ACHSE: Record<Achse, string> = { senkrecht: "senkrecht", waagerecht: "waagerecht", steigend: "schräg nach oben", fallend: "schräg nach unten" };

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, FIGUREN[level]), [figur, raus, rein, ziel] = eintrag.replace("!", "").split(":"), lies = (s: string) => [...s].map((z) => parseInt(z, 36)), hoelzer = lies(figur), weg = lies(raus), hin = lies(rein);
  const achsen = Number(ziel[0]), dreht = Number(ziel[1]) as 1 | 2 | 4, dreh = achsen === 0, eine = eintrag.endsWith("!");
  const brett: StaebeBrett = { art: "staebe", spalten: 4, zeilen: 4, hoelzer, umlegen: weg.length, zeigt: { achsen: true, ...(dreh ? { dreht: dreht as 2 | 4 } : {}) } };
  const fertig = [...hoelzer.filter((h) => !weg.includes(h)), ...hin].sort((a, b) => a - b), gefunden = symmetrie(brett, fertig), worte = (n: number) => platzWorte(brett, n), n = weg.length;
  return knobelAufgabe({
    frage: `Lege ${n === 1 ? "ein" : `höchstens ${n}`} Hölzchen um, sodass die Figur ${ZIEL[ziel]}.`,
    regelzeile: `Alle Hölzchen sollen zusammenhängen.${ziel === "02" ? " Nach einer Vierteldrehung soll die Figur anders aussehen." : ""}`,
    brett, formeln: true, ablauf: { dauer: dreh ? 2.4 : 1.6 }, loesung: { art: "staebe", hoelzer: fertig }, regeln: [{ r: "staebe.zusammen" }, { r: "staebe.symmetrie", achsen, dreht }],
    tipps: [
      level === 3 ? "Suche zuerst die Mitte der fertigen Figur." : "Suche eine Stelle, um die herum schon fast alles passt.",
      level === 3 ? "Jedes Hölzchen kommt viermal vor, immer eine Vierteldrehung weiter." : dreh ? "Drehe in Gedanken um einen Punkt. Welches Hölzchen trifft auf keines?" : "Welches Hölzchen hat keinen Partner auf der anderen Seite?",
      `${eine ? "Du legst" : "Bei einer Lösung legst du"} ${worte(weg[0])} um.`,
    ],
    weg: [
      dreh
        ? { titel: "Den Drehpunkt suchen", text: `Es gibt einen Punkt, um den sich die Figur fast schon ${dreht === 4 ? "eine Vierteldrehung" : "eine halbe Drehung"} weit drehen lässt, ohne dass sich etwas ändert.` }
        : { titel: achsen === 1 ? "Eine Achse suchen" : "Die Mitte suchen", text: achsen === 1 ? `Eine Achse, die ${ACHSE[gefunden.achsen[0]]} läuft, passt schon fast.` : `Fast alles liegt schon gleichmäßig um eine Mitte. ${achsen === 4 ? "Durch sie laufen am Ende eine waagerechte, eine senkrechte und zwei schräge Achsen." : `Durch sie laufen am Ende zwei Achsen, ${gefunden.achsen.map((a) => ACHSE[a]).join(" und ")}.`}` },
      { titel: "Was passt nicht dazu?", text: `Dazu ${weg.length === 1 ? "passt" : "passen"} ${weg.map(worte).join(" und ")} nicht.` },
      { titel: "Was fehlt?", text: `${hin.length === 1 ? "Ein Platz ist" : "Zwei Plätze sind"} noch leer: ${hin.map((h) => worte(h).replace("das ", "").replace("e Hölzchen", "")).join(" und ")}.` },
    ],
    ueberraschung: SATZ[ziel] ?? (n === 1 ? "Ein einziges Hölzchen macht hier den Unterschied zwischen schief und symmetrisch." : "Zwei Hölzchen machen hier den Unterschied zwischen schief und symmetrisch."),
  });
}

export const umgelegt = raetselBlock("knobel-achsen-zaehlen", erzeuge);
