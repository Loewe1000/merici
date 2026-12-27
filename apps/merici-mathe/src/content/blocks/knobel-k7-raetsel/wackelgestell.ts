// knobel-kong-reichen: Es wackelt noch. Querstreben in ein Gestell setzen, bis es starr ist.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { loseTeile, type GestellBrett } from "@schule/luecken/src/content/knobel/art-gestell";
import type { Zelle } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** Reihen von oben: F Fenster, # Strebe. Stufe 1: + neue Streben einer Lösung. Stufe 2: Anfang und eine Lösung. Stufe 3: eine Lösung */
const GESTELLE: Record<Level, string> = {
  1: "##+./F+F./+FFF/.#.# FF+F/#+F./.#+#/.#F. +F../.+#./FFF+/#.## +.FF/F+F./##F./#.+# F#.F/+##+/.#../+FFF +..F/.#.F/FF++/###F ..#+/+F.F/+F.F/###F ++#./F.##/+FFF/F#.. +.+./#.F./+.FF/##F# +FF+/+##F/#..F/..#F +FF./+FF./..F#/##+# +#F./.#F./F#F#/F++. +F../#F#./.F##/++.F +##+/.#.F/F+FF/F#.. FF+./#+##/+F../#F.. +##./.#.#/FFF+/F+.. F.+#/+.F#/.#.#/F+FF .#F#/##+./+.F./+FFF +#+#/.#../F#../F+FF .##+/##.F/F+.F/+..F #.+#/+FF./+FF./.#F# ++#./+FFF/FF##/..#. +..F/#.#F/.##+/+FFF +#+./+FFF/F.F#/.#.# +F#./.+##/F+FF/...# F+.F/F#.+/+#../F##. FF.#/F+FF/++##/...# .F##/++F./+FF./#F.# ##.F/.##F/+F.+/+..F F+FF/F##+/+#../.#..",
  2: "###F./#.#.#/F#.F#/FF.F.:###F./#..#./F#.F#/FF.F# ###../.###./FFF.F/FF##.:###.#/..##./FFF#F/FF.#. ##.##/..FF#/##.#F/.FFF.:.#.##/..FF#/###.F/#FFF. #F#F./.F.#F/#F##./F.##.:#F#F./.F.#F/#F.#./F##.# ###FF/F.#FF/###.F/#....:..#FF/F.#FF/####F/#...# ##.F#/.##../###.F/F.FFF:##.F#/.#.../#.##F/F#FFF .F..#/.#FFF/#F#.#/#.#F#:.F..#/.#FFF/.F.##/###F# .#F#./F..##/F#FF#/F#.#.:#.F#./F..##/F#FF#/F##.. F..../.#FF./#FF##/##F##:F##../.#FF./.FF.#/##F## ##FF#/.##F./.F..F/.##F#:##FF#/..#F./.F##F/.##F. .FF../F#F##/.#..#/##FF#:.FF#./F.F##/.##../##FF# ###.#/F##F./##.../FF.FF:#.#.#/F.#F./##.#./FF#FF #.F../####F/..FFF/#F##.:#.F../.##.F/.#FFF/#F### #F..#/.F.##/#F.F#/F.F##:#F..#/.F.##/.F#F#/F#F.# FF..#/F#F##/F#..#/..F##:FF..#/F.F#./F##.#/#.F## .#.F#/F#..#/##.##/.FFFF:.##F#/F...#/#..##/#FFFF #.##F/#FF#F/.F#F./#..#.:.###F/#FF.F/.F#F#/#..#. F.F../##F##/##.FF/#.F.#:F.F.#/.#F##/.##FF/#.F.# ..FFF/#.##F/.###F/#F#..:.#FFF/#...F/.###F/#F#.# ..##./F.###/#FF.F/FF##.:.##../F.###/#FF#F/FF#.. ..F../.FFFF/#####/#.#F#:.#F../#FFFF/##.##/#.#F. F#FFF/#..../##..#/##FF#:F#FFF/#.#../##.##/#.FF. ###F./..#.F/###FF/.F.#F:###F#/..##F/.#.FF/.F.#F #..FF/#F#F#/#F#../#.#.F:##.FF/#F#F#/.F#../#..#F",
  3: "#F#F/F#.#/##../.F## #.#F/##FF/.F##/F#.# .#F#/F##./#F.#/#F#F #.#F/F.##/F#F#/##.F #.#F/F#F#/.##./#.F# #.#F/##FF/.#.#/F.## .##./##FF/#F.#/.F## ##FF/#.#./FF##/.#F# .F##/##FF/#F#./.#F# F#.#/##.F/#.#./FF## ##../.F##/F##F/#FF# #.#./F#F#/F##./#F.# ##FF/.F##/#..#/.##F F##F/.#.#/#F#./#F.# ##F./.F##/#F#F/F#.# F.##/#F#F/.#.#/##.F .##./F#.#/#F#F/#F.# .#.#/##F./#F#F/.F## .##./#.F#/#.#F/F#F# F##./F#F#/#F.#/#.#F #F#F/F#F#/F##./#..# .F##/#.F#/F##F/##.F F#F#/..##/##F./#.#F .#.#/#.#./FF##/##FF",
};

function erzeuge(level: Level, rng: Rng): Draft {
  const bilder = pick(rng, GESTELLE[level].split(" ")).split(":").map((b) => b.split("/")), spalten = bilder[0][0].length, zeilen = bilder[0].length;
  const wo = (bild: string[], zeichen: string): Zelle[] => [...bild.join("")].flatMap((z, i): Zelle[] => (z === zeichen ? [[i % spalten, Math.floor(i / spalten)]] : []));
  const brett: GestellBrett = { art: "gestell", spalten, zeilen, fenster: wo(bilder[0], "F"), ...(level === 1 ? { fest: wo(bilder[0], "#") } : level === 2 ? { start: wo(bilder[0], "#") } : { bruch: true as const }) };
  const streben = [...bilder.at(-1)!.join("")].map((z) => (z === "#" || z === "+" ? 1 : 0));
  const ort = ([x, y]: Zelle) => `Reihe ${y + 1}, Feld ${x + 1} von links`;
  const tipp3 = (): string => {
    if (level === 1) return `Bei einer Lösung kommt eine Strebe in ${ort(wo(bilder[0], "+")[1])}.`;
    if (level === 3) { const felder = streben.slice(0, spalten).flatMap((s, i) => (s ? [i + 1] : [])); return `Bei einer Lösung liegen in Reihe 1 Streben in den Feldern ${felder.join(" und ")}, sonst keine.`; }
    // eine Strebe, die in der Lösung fehlt und ohne die nichts zusätzlich lose wird
    const anfang = [...bilder[0].join("")].map((z) => (z === "#" ? 1 : 0)), lose = loseTeile(brett, anfang).anzahl;
    const i = anfang.findIndex((s, k) => s && !streben[k] && loseTeile(brett, anfang.map((q, j) => (j === k ? 0 : q))).anzahl === lose);
    return `Die Strebe in ${ort([i % spalten, Math.floor(i / spalten)])} ist überflüssig. Sie darf weg.`;
  };
  return knobelAufgabe({
    frage: level === 1 ? "Vier Streben sitzen fest, trotzdem lässt sich das Gestell schief drücken. Setze drei dazu, sodass nichts mehr wackelt."
      : level === 2 ? "Acht Streben stecken schon, trotzdem wackelt das Gestell. Versetze zwei Streben so, dass es hält."
        : "Setze acht Streben so ein, dass nichts wackelt. Auch wenn irgendeine davon bricht, soll das Gestell noch halten.",
    regelzeile: "In die Fenster passt keine Strebe.",
    brett, formeln: true, ablauf: { dauer: level === 3 ? 3.9 : 2 }, loesung: { art: "gestell", streben },
    regeln: [
      level === 1 ? { r: "gestell.anzahl", anzahl: 3, neu: true } : { r: "gestell.anzahl", anzahl: 8 },
      ...(level === 2 ? [{ r: "gestell.versetzt", hoechstens: 2 }] : []), { r: "gestell.starr" }, ...(level === 3 ? [{ r: "gestell.sicher" }] : []),
    ],
    anzeige: [
      level === 1 ? { name: "Neue Streben", wert: { m: "gestell.streben", neu: true }, ziel: 3 } : { name: "Streben", wert: { m: "gestell.streben" }, ziel: 8 },
      ...(level === 2 ? [{ name: "Versetzt", wert: { m: "gestell.versetzt" }, ziel: "höchstens 2" }] : []),
    ],
    tipps: [
      level === 1 ? "Drücke in Gedanken seitlich gegen das Gestell. Welche Reihe oder Spalte bleibt schief?" : level === 2 ? "Schau beim Wackeln hin: Welche Reihen und Spalten kippen zusammen?" : "Welche Strebe darf brechen? Suche eine Reihe, die nur an einer Strebe hängt.",
      level === 1 ? "Eine Strebe verbindet ihre ganze Reihe mit ihrer ganzen Spalte. Am Ende müssen alle Reihen und Spalten verbunden sein."
        : level === 2 ? "Sitzen vier Streben auf den Ecken eines Rechtecks, ist eine davon überflüssig." : "Jede Reihe und jede Spalte braucht genau zwei Streben. Achte darauf, dass keine zwei getrennten Blöcke entstehen.",
      tipp3(),
    ],
    weg: level === 1
      ? [
        { titel: "Beim Wackeln hinsehen", text: "Eine Strebe hält ihre Reihe und ihre Spalte zusammen. Was zusammen kippt, gehört schon zu einem Teil." },
        { titel: "Lose Teile verbinden", text: "Die vier festen Streben lassen vier lose Teile übrig. Drei neue Streben müssen sie zu einem verbinden." },
        { titel: "Nichts verschenken", text: "Eine Strebe zwischen einer Reihe und einer Spalte desselben Teils ändert nichts." },
      ]
      : level === 2
        ? [
          { titel: "Lose Teile finden", text: "Beim Wackeln kippen Reihen und Spalten gemeinsam, die über Streben verbunden sind. Hier sind es drei lose Teile." },
          { titel: "Überflüssige Streben", text: "Läuft man von Strebe zu Strebe abwechselnd in der Reihe und in der Spalte und kommt wieder an, ist eine Strebe dieses Rundwegs überflüssig." },
          { titel: "Versetzen", text: "Setze sie dorthin, wo sie zwei lose Teile verbindet. Zweimal, dann hält das Gestell." },
        ]
        : [
          { titel: "Zählen", text: "Reihen und Spalten sind zusammen acht. Jede braucht zwei Streben, und jede Strebe zählt für eine Reihe und eine Spalte. Das sind genau acht Streben." },
          { titel: "Rundweg", text: "Laufe von Strebe zu Strebe, abwechselnd in der Reihe und in der Spalte. Der Rundweg muss alle acht treffen, sonst gibt es zwei getrennte Blöcke." },
        ],
    ueberraschung: level === 1 ? "Mit sieben Streben hält das ganze Gestell. Mit sechs geht es nie." : level === 2 ? "Bleibt auch nur eine Reihe leer, helfen selbst Streben in allen anderen Feldern nicht." : "Sieben Streben halten das Gestell. Erst die achte macht es sicher.",
  });
}

export const wackelgestell = raetselBlock("knobel-kong-reichen", erzeuge);
