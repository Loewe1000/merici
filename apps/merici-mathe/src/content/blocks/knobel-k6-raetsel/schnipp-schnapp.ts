// knobel-falten-schneiden: Schnipp, schnapp. Ein gefaltetes Blatt einschneiden, sodass es aufgeklappt die verlangten Löcher oder Teile hat.
import { knobelAufgabe, type Zelle } from "@schule/luecken/src/content/knobel";
import { imBlatt, kaestchenOrt, klappeAuf, type FaltBrett } from "@schule/luecken/src/content/knobel/art-faltblatt";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** Spalten und Zeilen des gefalteten Blatts : verlangte Zahl : eine Lösung (Spalte, Zeile) : Kästchen mit Stern; ! = einzige Lösung */
const BLAETTER: Record<Level, string[]> = {
  1: "44:3:001333: 44:6:111232:202130 54:3:1343:213040 54:5:1243:233342 54:6:301123: 44:3:3133:010230 53:4:004021: 54:8:1131: 54:6:4112:2223 54:6:301133:03122342 43:4:002102: 53:6:1141: 53:6:2141:001220 53:3:2242:00010210 53:5:214142: 43:4:003112:0221 53:3:111242:01102141 44:4:203213:021230 44:3:3133:00202130 44:4:3113:1222 43:5:113132:00021020 53:3:2242:0002 44:6:110323: 43:6:1131:0121! 53:4:001131:022132 44:3:011333:1023 44:6:1113:3132 53:6:003112:01202122 43:2:003012:20212231 53:4:3102:00122130 53:5:2142:102030 53:4:4122:113142 43:3:101232:00112031 44:5:1233: 53:6:401132: 43:3:1232:0230! 43:2:203012:0022 53:5:2142:000140 54:8:003112: 43:5:1132:0122! 54:3:2343:03213340 43:3:201232: 43:5:113132:10202122 54:5:312243:00234142 54:8:1232:132240 44:6:1123: 53:3:122242: 54:8:113132:000113 44:5:311333:02031011 53:5:210242:11123140".split(" "),
  2: "44:4:110313:00122223! 44:4:022203:000111! 44:4:110313:0022! 44:5:001333: 44:5:110333:12132223! 44:5:112333:000312! 44:9:111333:! 44:9:111333:010222! 44:9:111333:020322! 44:4:00011113: 44:4:00012203:1123 44:4:00011113:2223! 44:5:00011333: 44:5:11031333:000123! 44:5:00011333:1122! 55:8:112304:1424 55:8:000113:142433 55:8:110333:00121424 55:12:113314: 55:12:113314:0413 55:12:113314:0012! 55:9:221444: 55:9:221444:03112334 55:9:221444:2434 55:16:111333:! 55:16:111333:0234! 55:16:111333:001444! 55:13:111344:! 55:13:111344:12243334! 55:13:111344:012223! 55:8:12330414: 55:8:11122224:00041314 55:8:12220424:033334 55:4:02233304:00031422! 55:4:12221333:000423 55:4:02220323:00121333 55:5:02142444:00041322 55:12:00011333: 55:12:11123314:00021324! 55:12:11133314:002223 55:9:11042444: 55:9:11331444:011322 55:9:22032444:1112 55:13:11133444:1223 55:13:11133344:022224 55:13:11133344:010214".split(" "),
  3: "54:2:324223:002033 53:7:100112:0241! 53:11:2040113122:0130 54:9:3021413233:00011023 54:6:2141123223:3042 54:3:120323:023031 54:3:403142:031341 53:6:0020114132:10213142 53:4:01411232:213142! 44:13:1001211203:2330! 53:9:1030014112:1121 54:13:1030012112:00113241 53:11:0020110222:01303141! 53:5:002011:021021 44:13:1001211203:22313233 53:7:100112:20314142! 53:9:1030014132:11213142 54:13:1030012112:00112233 44:4:11022233:011230 53:5:304132:01022021! 44:5:002011:02102332 44:5:201102:03101330 53:9:00201102:2230! 54:8:2040314243:001230 54:7:0011022223:12133042 53:10:2011312242:21303240! 54:7:30214132:021020 53:11:2040113122:001021 54:4:22421333: 53:7:100112:! 44:6:02221333: 53:13:1030214132:111220! 53:8:20403142:! 54:2:413223:03132233 44:8:2011022233:00032132 53:2:314122:01203240! 53:8:1030013142:00022041 54:6:30413243: 53:7:00201112:0142 54:5:204031:101122 53:11:10012112:! 44:7:2031220313:01021132 54:7:11022213:324041 44:8:1001112233:02031232 53:4:21411232:10203031 54:6:30413243:0242! 54:8:3041322343: 53:13:1001211232:1141! 44:11:2011022213:01032332 44:2:03132333:10212232! 44:6:20312233:03101332! 53:4:304142:02123140! 54:9:3021413223:00011031 54:13:1001211203:02132241 53:7:10110222:01203042 54:9:2001113122:00103042 44:9:1030210212:012032 44:10:1102221333:".split(" "),
};
const zellen = (s: string): Zelle[] => (s.match(/../g) ?? []).map((p): Zelle => [Number(p[0]), Number(p[1])]);
const loch = (n: number): string => (n === 1 ? "1 Loch" : `${n} Löcher`);

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, BLAETTER[level]), [masse, zahl, weg, stern] = eintrag.replace("!", "").split(":"), ziel = Number(zahl), schnitte = zellen(weg), heil = zellen(stern);
  const brett: FaltBrett = { art: "faltblatt", spalten: Number(masse[0]), zeilen: Number(masse[1]), ...(level === 2 ? { dreimal: true as const } : {}), schnitte: schnitte.length, ...(heil.length ? { heil } : {}), zaehlt: level === 3 ? "teile" : "loecher" };
  const nummer = ([x, y]: Zelle) => y * brett.spalten + x, eine = eintrag.endsWith("!"), einzeln = (z: Zelle) => klappeAuf(brett, [nummer(z)]).loecher.length, n = schnitte.length;
  // Tipp 3 nennt das Kästchen, das am meisten verrät: in Stufe 1 und 2 das mit den meisten Löchern
  const genannt = level === 3 ? schnitte[0] : [...schnitte].sort((a, b) => einzeln(b) - einzeln(a))[0], je = schnitte.map(einzeln).sort((a, b) => b - a), summe = je.reduce((a, b) => a + b, 0);
  const frei = Array.from({ length: brett.spalten * brett.zeilen }, (_, k): Zelle => [k % brett.spalten, Math.floor(k / brett.spalten)]).filter(([x, y]) => imBlatt(brett, x, y)), mitten = frei.some((z) => einzeln(z) === (level === 2 ? 8 : 4));
  const teile = klappeAuf(brett, schnitte.map(nummer)).teile.map((t) => t.length).sort((a, b) => b - a);
  return knobelAufgabe({
    frage: `${level === 2 ? "Das Blatt ist dreimal gefaltet." : "Das Blatt ist zweimal gefaltet."} ${level === 3
      ? `Schneide höchstens ${n} Kästchen aus, sodass es aufgeklappt in genau ${ziel} Teile zerfällt.`
      : `Schneide genau ${n} Kästchen aus, sodass es aufgeklappt genau ${loch(ziel)} hat und ganz bleibt.`}${heil.length ? " Kästchen mit Stern bleiben drin." : ""}`,
    regelzeile: level === 3 ? "Teile, die sich nur an einer Ecke berühren, sind getrennt." : "Eine Kerbe am Papierrand ist kein Loch. Löcher, die sich an einer Ecke berühren, sind ein Loch.",
    brett, formeln: true, ablauf: { dauer: level === 2 ? 2.4 : 1.8 }, loesung: { art: "faltblatt", weg: schnitte.map(nummer).sort((a, b) => a - b) },
    regeln: level === 3 ? [{ r: "falten.teile", ziel }] : [{ r: "falten.loecher", ziel }, { r: "falten.ganz" }, { r: "falten.schnitte", ziel: n }],
    tipps: [
      level === 1 ? "Schneide ein Kästchen an der Falte und prüfe. Wie viele Löcher werden daraus?" : level === 2 ? "Jetzt gibt es auch eine schräge Falte." : "Ein Teil fällt ab, wenn rundherum nichts mehr hält.",
      level === 1 ? "Mitten im Papier werden 4 Löcher daraus, an einer Falte 2." : level === 2 ? (mitten ? "Mitten im Dreieck werden 8 Löcher daraus, an einer Falte 4." : "An einer Falte werden 4 Löcher daraus, in der Spitze nur 1.") : "Abgeschnittene Ecken zählen vierfach. Teile an einer Falte zählen doppelt.",
      `${eine ? "Du schneidest" : "Bei einer Lösung schneidest du"} ${kaestchenOrt(brett, genannt)} aus.`,
    ],
    weg: level === 3
      ? [
        { titel: "Vom Papierrand zur Falte denken", text: "Was am Papierrand abgeschnitten wird, gibt es aufgeklappt viermal. Liegt das Teil an einer Falte, sind je zwei davon eins." },
        { titel: "Eine Lösung", text: `Schneide so: ${schnitte.map((z) => kaestchenOrt(brett, z)).join(", ")}. Aufgeklappt entstehen ${ziel} Teile, das größte hat ${teile[0]} Kästchen.` },
      ]
      : [
        { titel: "Was wird aus einem Kästchen?", text: level === 1 ? "Mitten im Papier entstehen 4 Löcher, an einer Falte 2, in der gefalteten Ecke 1. Am Papierrand entsteht nur eine Kerbe." : "Mitten im Dreieck entstehen 8 Löcher, an einer Falte 4, in der Spitze 1. Am Papierrand entsteht nur eine Kerbe." },
        {
          titel: "Eine Lösung", text: `Schneide so: ${schnitte.map((z) => kaestchenOrt(brett, z)).join(", ")}.${summe === ziel ? "" : ` Einzeln wären es ${loch(summe)}. Ausschnitte, die sich berühren, auch nur an einer Ecke, werden aber zu einem, und am Rand wird aus einem Loch eine Kerbe.`}`,
          ...(summe === ziel ? { rechnung: [`${je.join(" + ")} = ${ziel}`] } : {}),
        },
      ],
    ueberraschung: level === 2 ? "Ein einziger Schnitt durch acht Lagen macht bis zu acht Löcher." : `Aus ${n} Kästchen sind aufgeklappt ${4 * n} geworden.`,
  });
}

export const schnippSchnapp = raetselBlock("knobel-falten-schneiden", erzeuge);
