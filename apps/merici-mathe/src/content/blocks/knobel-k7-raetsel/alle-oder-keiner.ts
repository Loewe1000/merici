// knobel-zufall-tuer: Alle oder keiner. Vorher absprechen, wer welche Türen öffnet, damit möglichst oft alle ihren Namen finden.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { faelleVon, type TuerenBrett } from "@schule/luecken/src/content/knobel/art-tueren";
import type { Zelle } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** je Kind eine Zeile, je Tür ein Zeichen: x = Kreuz eines besten Plans, S = Schloss; dahinter die Zahl der guten Fälle, mehr geht nicht */
const PLAENE: Record<Level, string> = {
  1: ".Sx./..Sx/xx.S/xx.x:2 .x.x/xx.x/..x./x..S:2 ..Sx/.xx./xxx./x..S:2 x.S./..xx/.xSx/.x.x:2 Sxx./.xx./x.x./...x:2 .x../.Sx./x..x/xx.x:2 x.SS/.x../.Sxx/.xxx:2 .Sxx/x..x/.x.S/x..x:2 .Sx./x.S./.x.x/xx.x:2 xxx./..x./...x/xx.S:2 ..xx/xS.x/x.xS/.xS.:2 S..x/xSx./x.x./xx..:2 S.x./xx.S/.x.x/x..x:2 x.x./S.xx/.x../x..x:2 S..x/.xx./x.x./.xx.:2 .Sxx/.xSx/.x.x/x...:2 ...x/..xS/xx../xxx.:2 x.S./..x./Sx.x/.xxx:2 xxx./SS.x/xx../.xxS:3 xSS./.xxx/.xx./Sx.x:3 Sxx./Sxx./x.xx/S..x:2 xx../.xSx/S.xS/xx.x:3 xx.x/xS../.Sxx/.Sxx:2 Sx.x/Sxx./xS../.xxx:3 Sx.x/xS../Sxx./.xxx:3",
  2: ".xSx/.xSx/x.xS/x.x.:4 xSxS/x.xS/.x.x/.xSx:4 x.x./Sx.x/xSx./Sx.x:4 ..xx/.xxx/xxS./xxSS:4 .xxS/xSSx/.xx./x.Sx:4 x.x./x.x./Sx.x/.xSx:4 .xSx/x.x./.xSx/xSx.:4 .xx./.xx./xSSx/x..x:4 ..xx/xxS./.Sxx/xx.S:4 xSxx/x.xx/xSxx/.x..:6 xxx./xxxS/.S.x/xxx.:6 x.xx/.x../xSxx/xSxx:6 xx../xxx./SSxx/xSxx:5 .xS./xS.x/x..x/S.xS:2 xSxx/x.xx/.x.S/xSxx:6 xxSx/xx.x/S.x./xx.x:6 .xxS/S.Sx/x.S./.xx.:2 Sxx./x..x/xxxS/xSSx:4 xSxx/x.xx/.xS./xSxx:6 .Sx./xxS./.S.x/xxS.:2 xSS./.xxx/.xxx/.xxx:6 S..x/xS.S/Sxx./.xx.:2 .x../S.x./xSSx/x.Sx:2 .xSx/x.SS/..x./Sx.x:2 Sx.x/x.xS/.xxx/xSxS:4 xSx./.SSx/xxxS/xxx.:4 xS.S/.xx./.S.x/Sxx.:2 .x../x.Sx/..x./xSSx:2 x.xx/xSSx/.xSS/x.xx:4 xxSS/.xxx/xx.S/S.xx:4",
  3: "xx.Sx/xx.Sx/S.xx./S.xxS/xx..x:12 xSx.x/x.x.x/Sx.xS/.x.x./xSxSx:12 Sx.Sx/x.xx./x.xx./xSxx./Sx.Sx:12 SxSxx/.xxx./xSS../S.xxx/.xx.x:9 Sxxx./SxxxS/.xxx./x.SSx/x...x:12 S.x.x/xx.x./xSSx./.Sx.x/xxSx.:8 x.x.S/Sx.xx/Sx.xx/x.xSS/.x.xx:12 Sxxx./xS..x/.xxx./xS.Sx/SxxxS:12 SxSx./x...x/SxxxS/x.SSx/.xxx.:8 x.Sxx/SxxS./.xx.S/xS.xx/x..xx:12 x.x../Sx.xx/x.xSS/Sx.xS/.x.xx:8 Sx.xS/x.xSx/x.x.S/xSxSx/SxSx.:8 x.xS./S.Sxx/x.x.S/...xx/.xS.S:4 x.SxS/Sxx.S/.xx.x/xS.x./.xxSx:8 Sxxx./.xxxS/SxSx./x.SSx/x..Sx:8 ..xxx/xxS../SSxxx/S.xSx/xx.SS:8 .S.xx/Sxx../Sxx../xSSxx/x.Sxx:8 S.xxS/.x..S/xS.Sx/S.xx./x.S.x:4 SSx../xS.Sx/.x.xS/.xSxS/x.SSx:4 ..Sxx/.xx../SS.xx/xSS../.xx.S:4 xSx.S/SxS../.SSxx/...xx/x.x..:4 Sx.Sx/.SSx./x.x.S/xSx.S/Sx..x:4 .SSxx/x.xS./xSx.S/.xS.S/...xx:4 .xxSS/.SSxx/Sxx.S/x..../.SSxx:4 SxSx./x.SSx/.xxxS/S.xx./x..Sx:6 xSS.x/SxxxS/x.SSx/.Sxx./Sxx..:6 x.Sxx/S.Sxx/.xxS./Sxx.S/xS.xS:6 xSSx./.x..x/x.xx./.xSSx/xSxS.:6 xxx.S/SxxS./..Sxx/SS.xx/xxSS.:6 S.Sxx/.x.xx/.xSSx/xSx../xSxS.:6",
};

const NAMEN = ["Ada", "Ben", "Cleo", "Dino", "Emil"];
const und = (w: number[]) => `${w.slice(0, -1).join(", ")} und ${w.at(-1)}`;
function erzeuge(level: Level, rng: Rng): Draft {
  const [bild, gut] = pick(rng, PLAENE[level].split(" ")).split(":"), zeilen = bild.split("/"), n = zeilen.length, text = zeilen.join(""), beste = Number(gut), kreuze = [...text].map((z) => (z === "x" ? 1 : 0)), zusammen = kreuze.filter(Boolean).length;
  const brett: TuerenBrett = { art: "tueren", namen: NAMEN.slice(0, n), schloesser: [...text].flatMap((z, i): Zelle[] => (z === "S" ? [[i % n, Math.floor(i / n)]] : [])), ...(level === 1 ? { je: zeilen.map((z) => z.replace(/[^x]/g, "").length) } : { zusammen }) };
  const tueren = zeilen.map((z) => [...z].flatMap((c, i) => (c === "x" ? [i + 1] : []))), alle = faelleVon(n).length;
  // für den Tipp ein Kind mit mehreren Türen, aber nicht mit allen
  const kind = tueren.map((_, k) => k).sort((a, b) => { const w = (k: number) => (tueren[k].length === n ? 9 : Math.abs(tueren[k].length - 2)); return w(a) - w(b); })[0];
  return knobelAufgabe({
    frage: `Hinter den ${n === 4 ? "vier" : "fünf"} Türen hängen gemischt die Namen der Kinder. ${level === 1 ? "Kreuze an, wer welche Türen öffnet, sodass" : `Verteile ${zusammen} Kreuze so, dass`} möglichst oft alle ihren Namen finden.`,
    regelzeile: `${level === 1 ? "" : "Ein Kreuz heißt, das Kind öffnet diese Tür. "}Das Tor geht auf, wenn alle ihren Namen finden. Jedes Kind geht allein hinein.`,
    brett, formeln: true, ablauf: { dauer: 3 }, loesung: { art: "tueren", kreuze }, regeln: [{ r: "tueren.oft", beste, weiter: true }],
    anzeige: [...(level === 1 ? [] : [{ name: "Kreuze", wert: { m: "tueren.kreuze" }, ziel: zusammen }]), { name: `Gute Fälle von ${alle}`, wert: { m: "tueren.faelle" }, erst: "geprueft" as const, bisher: "gross" as const }],
    tipps: [
      level === 1 ? "Bleibt eine Tür immer zu? Dann geht das Tor nie auf." : level === 2 ? "Jede Tür braucht mindestens ein Kind. Wer bekommt mehr Türen, wer weniger?" : "Welche Kinder können eine Gruppe bilden, die genau unter sich bleibt?",
      level === 1 ? "Gib jedem Kind in Gedanken eine eigene Tür aus seinem Plan. Auf wie viele Arten geht das?" : "Öffnen zwei Kinder dieselben zwei Türen, passt das auf 2 Arten. Bei drei Kindern und drei Türen sind es 6.",
      `Bei einer besten Lösung öffnet ${NAMEN[kind]} ${tueren[kind].length === 1 ? `Tür ${tueren[kind][0]}` : `die Türen ${und(tueren[kind])}`}.`,
    ],
    weg: [
      ...(level === 1 ? [
        { titel: "Keine Tür vergessen", text: "Hinter jeder Tür hängt ein Name. Öffnet niemand diese Tür, findet ein Kind seinen Namen nie." },
        { titel: "Mit wenigen Türen anfangen", text: "Das Kind mit nur einer Tür legt fest, wo sein Name hängen muss. Die anderen richten sich danach." },
        { titel: "Arten zählen", text: "Zähle, auf wie viele Arten jedes Kind eine eigene Tür aus seinem Plan bekommt. Tausche Türen und zähle neu." },
      ] : [
        { titel: "Gruppen bilden", text: "Kinder, die dieselben Türen öffnen, bilden eine Gruppe. Sie braucht so viele Türen, wie sie Kinder hat." },
        { titel: "Arten malnehmen", text: `Zwei Kinder mit denselben zwei Türen passen auf 2 Arten, drei mit drei Türen auf 6. ${level === 3 ? "Vergleiche Aufteilungen wie 3 und 2 oder 2, 2 und 1:" : "Für zwei Paare gilt:"}`, rechnung: [level === 3 ? "6 · 2 = 12" : "2 · 2 = 4"] },
        { titel: "Schlösser beachten", text: "Verhindert ein Schloss eine Gruppe, lege andere Kinder zusammen oder lass eine Tür weg." },
      ]),
      { titel: "Bester Plan", text: `${tueren.map((t, k) => `${NAMEN[k]}: ${t.join(", ")}`).join("\n")}\nDas Tor geht in ${beste} von ${alle} Fällen auf.` },
    ],
    ueberraschung: level === 2 ? "Öffnet jedes Kind einfach zwei zufällige Türen, geht das Tor nur in 1 von 16 Fällen auf. Zwei feste Paare schaffen 1 von 6." : "Für ein einzelnes Kind ist es egal, welche Türen es öffnet. Nur die Absprache entscheidet.",
  });
}

export const alleOderKeiner = raetselBlock("knobel-zufall-tuer", erzeuge);
