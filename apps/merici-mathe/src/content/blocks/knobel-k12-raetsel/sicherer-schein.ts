// knobel-bin-lotto: Der sichere Schein. Bei jeder möglichen Ziehung soll einer der Scheine genug Richtige haben.
// Fassungen: die Zahlen beliebig umbenennen und die Scheine mischen. Es gibt viele Lösungen, eine steht in der Liste.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type LottoscheinBrett, treffer, ziehungen } from "@schule/luecken/src/content/knobel/art-lottoschein";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { reihung, zahlwort } from "../knobel-k10-raetsel/fassungen";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// gezogene Zahlen, verlangte Richtige, dann je Schein eine Reihe: x Kreuz, X Kreuz steht fest, . frei, - gesperrt
const LISTEN = [
  eintraege("32X.x..x/.x.xx. 32X..x.xx./.xx.x..x 53xxx.../...xXx 53.x.x.x.X/x.x.x.x. 42.xx..xX../x...x..xx 63xXx....x./...xxxx.. 32...xX.xxx/xxx.xx... 53x.Xxx..x./.x.x.xx.x 32...xxx/XxX... 32...XxXx./xxx....x 53..Xx.x/xX..x. 53..xX.xx./xx..X..x 42x....xxx./.x.XX...x 63xx..X.x../..x..X.xx 32X.Xxxx.../.xx...xxx 53.xX.xx.x./X..x..xxx 32XX.x../..x.xx 32.xxx...x/X...xxX. 53x..x.X/.xX.x. 53..Xxx.X./xx...x.x 42.Xx.../x..x../....xx 22x..xXx/xxx.x./.xxx.x 42x..x...x/.x..Xx../..x...xx 54xx.X.x/.xx.xx/x.xxx. 43x...xxxx/xxxx.x../..xXx.xx 42x.x.../...X.x/.x..X. 22xxxx../x.x.xx/.X.Xxx 42xx.X..../.....xxx/.Xx.x... 54x.xXx./xx.x.x/.xX.xx 43.XX.xxx./xx.x.x.x/x.xxx.x."),
  eintraege("32xx.x.../..Xxx../....xxX/xxx.... 43xx...xx/xXxx.../xxx.x../...xxxX 42.-...xxx/X..xx.../xxx..... 52xX....../..-...xx/..xx..../....xx.. 32.xx.../...x.X/xx..../x.x.../....xx/..-xx. 22xXx../xx-.x/xx.x./..xxx 22xX..xx/..xxxx/xxxx.- 32..xxX../xxx..../.-..xxx/xx.x... 43...Xxxx/xx...xx/xxx.x-./xxxx... 42xxx.-.../.....xXx/x..xx... 52......xx/..x.x.../xx....../..-X.x.. 32-..xx./x.X.../...x.x/xx..../.xx.../....xx 22.-xxx/xx.X./xxx../xx..x 22..xXxx/xxxx../xx.-xx 32xxx..../....xxx/..xxx../xx.X..- 43..-xxxx/xxxX.../xx...xX/xxx.x.. 42-...xxx./xxx....-/x..x...X 52..-...xx/....xx../Xx....../.-xx.... 32.xx.../x-x.../...x.x/....xX/xx..../-..xx. 22xx..X/xx-x-/xxx../..xxx 22xx..xx/XxxX../..Xxxx 32....xxx/xx.x-../xxx...-/..xXx.. 43xx...Xx/...xXxx/xxxx.../Xxx.x.. 42Xxx...../.....xxx/x-.xx..- 52......xx/....Xx../xx....../..Xx.... 32...Xx-/x.x.../...x.x/xx..../-xx.../....xx 22x..xX/.xx.x/xxx../-xxx- 22..xxxX/xxxx../xx..xX 32..xxx../xxx..../Xx.x.../.-.-xxx 43...xxxx/xxX.x../xx.-.xx/xxXx..."),
  eintraege("32....-xXx/xxx...../..xxx.../xx..x.../xx-x.... 43xxx.x.../xx...xx./xXxx.-../...xx.xx/..x..xxx/...xxx.x 33x..xxx/xxx..x/xxxx.-/..xXxx/xxx.X./.x.xxx 22..xxX./xxx.../x...xx/xx.x.-/.x..xx/..xx.x 43xxx-../..xxx./x...xX/.x..xx/xx-x../..xx.x 22xxxx..../xx..xx../..xx-.xx/..Xxxx../xx....xx/.-..xxxx 22...xxxx/-.Xx.xx/Xxxx.../xxx.x../xx...xx 32xx.x..../xxx...../-..-.Xxx/..xxx.../xx..x... 43..x..xxx/xxX.x.../...xxx.x/xxxx..../Xx...xx./..-xx.xx 33xxxx../.x.xxx/xxx..x/..xxxx/xxx.x./x--Xxx 22xxx.../..xxx./.X..xx/xx.x../x.-.xx/..xX.x 43xxX.../..xxx./x...xx/-x..xx/xx.x../..xx.X 22xx..xx../.-xxxx../xx....xx/....xxxX/xxxX..../..xx..xx 22xx...xx/xxxx.../xxx.X../..xx.xX/...xXxx 32.....Xxx/xxx...../..xXx.../xx..x.../xx-x.... 43..X..xxx/xxx.x..-/xx...xX./...xxx.x/...xx.xx/xxxx.... 33xxx..x/..xxxx/.X.xxX/x..xXx/xxx.x./xxxx.. 22Xx.x../..xxx./x...xx/..xx.x/.x--xx/xxx... 43Xx.x.-/..xx.x/Xxx.../.x..xx/..xxx./x...xx 22xx....xx/..xxxx../...x.xxx/..X-x.xx/xxxx..../xx..xx.. 22xxxx.../...xxxx/Xxx.x../-.xx.xx/xx...xx 32.....xxx/xx..x.../xX.x..../xxx....-/..xxx... 43xx-..xx./xxx.x.../..x..xXx/...xx.xx/xxxx-.../...xxx.x 33x..xXx/xXx..x/xxxx../.-xxxx/xxx.x./.x.xxx 22..xxx./X...xx/..xX.X/xxx.../xx.x../.x..xx 43xxx.../..xx.X/x...xx/.x..xx/..xxx./xx.X.. 22..xxxx../xx....xx/xx..xx../xxxx..../-.xx-.xx/....xXxx 22.-.xxxx/xxxx.../xxX-x../..xx.xx/xx...xx 32xxx....-/.....xxx/xx..x.../..xxx.../Xx.x-... 43xxxx..../xxX-x.../...Xxx.x/...xx.xx/..x..xxx/xx...xx."),
];

function erzeuge(level: Level, rng: Rng): Draft {
  const roh = pick(rng, LISTEN[level - 1]), gezogen = Number(roh[0]), richtige = Number(roh[1]), alt = shuffle(rng, roh.slice(2).split("/")), zahlen = alt[0].length, neu = shuffle(rng, [...Array(zahlen).keys()]);
  const scheine = alt.map((s) => neu.map((i) => s[i]).join("")), kreuz = scheine.map((s) => [...s].flatMap((z, i) => ("xX".includes(z) ? [i + 1] : []))), je = kreuz[0].length, n = scheine.length;
  const brett: LottoscheinBrett = { art: "lottoschein", zahlen, je, gezogen, richtige, fest: scheine.map((s) => [...s].map((z) => (z === "X" ? "x" : z === "-" ? "-" : ".")).join("")) }, kreuze = scheine.flatMap((s) => [...s].map((z) => ("xX".includes(z) ? 1 : 0)));
  const ohne = kreuz.flatMap((a, i) => kreuz.flatMap((b, j) => (i < j && !a.some((z) => b.includes(z)) ? [[i + 1, j + 1]] : []))), alleOhne = ohne.length === (n * (n - 1)) / 2, fehlt = Array.from({ length: zahlen }, (_, z) => kreuz.filter((k) => !k.includes(z + 1)).length).every((q) => q < 2);
  // Tipp 3: der Schein, auf dem am meisten noch frei ist
  const offen = scheine.map((s) => [...s].filter((z) => z === "x").length), nr = offen.indexOf(Math.max(...offen)), zuege = ziehungen(zahlen, gezogen), faengt = zuege.filter((z) => treffer(zahlen, kreuze, 0, z) >= richtige).length, vor = scheine.join("").replace(/[^X-]/g, "").length;
  const teilen = alleOhne ? "alle" : level > 1 && ohne.length ? "zwei" : level === 1 && fehlt ? "fehlt" : "wenig", rest = n * je < zahlen ? " und den Rest" : "";
  return knobelAufgabe({
    frage: `Fülle ${zahlwort(n)} Scheine aus, sodass es bei jeder Ziehung von ${zahlwort(gezogen)} Zahlen einen Schein mit mindestens ${zahlwort(richtige)} Richtigen gibt.`,
    regelzeile: `Gezogen wird aus den Zahlen 1 bis ${zahlen}. Jeder Schein hat genau ${zahlwort(je)} Kreuze${vor > 2 ? ", einige Felder sind fest" : ""}.`,
    brett, regeln: [{ r: "lottoschein.sicher" }], loesung: { art: "lottoschein", kreuze }, formeln: true, ablauf: { dauer: 4 },
    tipps: [
      "Denke an die schlimmste Ziehung: Bei welchen Zahlen sehen alle Scheine zugleich schlecht aus?",
      { alle: "Scheine ohne gemeinsame Zahl bilden Gruppen. Wie können sich die gezogenen Zahlen auf die Gruppen verteilen?", zwei: "Zwei Scheine ohne gemeinsame Zahl bilden Gruppen. Wie können sich die gezogenen Zahlen auf die Gruppen verteilen?", fehlt: "Achte darauf, welche Zahlen auf einem Schein fehlen. Was auf dem einen fehlt, sollte auf den anderen stehen.", wenig: "Jeder Schein fängt gleich viele Ziehungen auf. Lass die Scheine sich möglichst wenig überschneiden." }[teilen],
      `Bei einer Lösung stehen auf Schein\u00a0${nr + 1} die Zahlen ${reihung(kreuz[nr])}.`,
    ],
    weg: [
      { titel: "Schlimmste Ziehung", text: `Es gibt ${zuege.length} mögliche Ziehungen. Keine darf durchrutschen.` },
      { titel: "Aufteilen", text: { alle: `Die Scheine haben keine Zahl gemeinsam. Die gezogenen Zahlen müssen sich auf diese Gruppen${rest} verteilen, da können nicht alle Gruppen zugleich schwach vertreten sein.`, zwei: `Die Scheine ${ohne[0]?.join(" und ")} haben keine Zahl gemeinsam. Die gezogenen Zahlen müssen sich auf diese beiden Gruppen${2 * je < zahlen ? " und den Rest" : ""} verteilen. Die übrigen Scheine kümmern sich um die Ziehungen, die dabei durchrutschen.`, fehlt: "Auf jedem Schein fehlen andere Zahlen. Eine Ziehung kann deshalb nicht alle Scheine zugleich verfehlen.", wenig: "Die Scheine überschneiden sich so wenig wie möglich. So fängt fast jeder andere Ziehungen auf." }[teilen] },
      { titel: "Eine Lösung", text: kreuz.map((k, i) => `Schein ${i + 1}: ${k.join(", ")}`).join("\n") },
    ],
    ueberraschung: [`Ein Schein allein fängt nur ${faengt} der ${zuege.length} Ziehungen auf. Zusammen entgeht deinen Scheinen keine einzige.`, "Im Mittel hat jeder Schein gleich viele Richtige, egal was du ankreuzt. Dein System ändert nur, wie sie sich verteilen.", "Mehr Richtige im Mittel bringt kein System. Deines hat sie nur so verteilt, dass nie alle Scheine zugleich leer ausgehen."][level - 1],
  });
}
export const sichererSchein = raetselBlock("knobel-bin-lotto", erzeuge);
