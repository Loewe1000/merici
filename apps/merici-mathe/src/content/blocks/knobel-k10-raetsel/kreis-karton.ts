// knobel-kreis-karton: Die Münze rollt. Münzen so zusammenlegen, dass eine lose Münze genau richtig oft herumkommt; gezählt wird in Dritteldrehungen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { BREIT, drehText, rolle, type RollmuenzeBrett } from "@schule/luecken/src/content/knobel/art-rollmuenze";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";
import { zahlwort } from "./fassungen";

/** Plätze mit je zwei Ziffern: Platz und Reihe von 0 bis 6 (0 und 6 = Rand), Reihe von unten, die geraden Reihen liegen einen halben Platz weiter rechts. Feste Münzen : eine Lösung : Kaugummi : Drehungen : Plätze für Tipp 3 */
const RAETSEL: Record<Level, string> = {
  1: `5355:424344:::43 5153:324142:::41 5355:31324344:::43 3443:313233:::32 4454:324353:::43 2223:111321:::13 3454:334344:::43 53:31324142:::41 13:11122122:::21
    43:21223132:::31 1321:111222:::12 23:11121321:::13 2445:233334:::33 52:31414251:::42 32:11212231:::22 12:11212232:::22 24:12212223:::22 1333:121422:::14 14:11121323:::13
    42:21313241:::32 44:32414243:::42 45:32333443:::34 41:12212231:::22 35:22232433:::24 31:11212232:::22 55:42434453:::44 25:12131423:::14 15:12131423:::14 11:21223132:::31
    2124:122223:::22 2543:243334:::33 3134:223233:::32`,
  2: `313442:1221234143:33:5:23 5153:1121314152:24:6:31 355155:2433424344:34:6:42 253353:2432344243::5:34 2335:2122243234:33:5:24 4245:3132414344:24:5:41 3454:42434453::4:44
    1321:11122223::4:22 1233:11212223::4:22 4244:32414353::4:43 314354:3241425153::5:42 1433:12132223:06:4:22 3442:2122233243:33:5:23 2224:12212333::4:23 1434:22232433::4:24
    2332:12212231:03:4:22 223541:2324313233::5:31 1422:12132123::4:21 1214:13212223::4:22 3341:21223132:63:4:31 2242:21313241::4:32 2343:22313233:00:4:32 2545:24333435::4:34
    455153:3141424454:33:6:42 2144:2232334253:43:5:33 1123:12212231:43:4:22 3135:1221232433:22:5:23 2452:2223324243:33:5:32 4452:2131415153:24:6:41 313455:2233414245:32:6:41
    1225:2223243243:33:5:24 415355:2231334254:32:6:33`,
  3: `354451:2434525354:32:6:2454 212455:1223344445:32:6:1245 234452:2232334253:3640:5:2253 143441:2223243132:36:5:2232 313354:3241424353:1250:5:3253
    123234:2131334251:1422:6:2151 132452:1434424353:22:6:1453 234354:2433344553:0144:5:2453 223455:2132424453:0643:6:2153 233152:1213224151:0643:6:1251
    153345:131423253435:3151:5:1335 224254:3132414353:45:5:3153 124255:233334434453:3136:6:2353 152123:1214222433:03:5:1233 213344:2231324143:1335:5:2243
    143454:244243445152:5360:6:2452 132135:121422232433:4265:5:1233 111341:122122233132:35:5:1232 133344:1222314143:32:6:1243 313353:324143455455:1244:6:3255
    233544:1221313334:0122:6:1234 313543:1422233234:24:5:1434 142134:121322232533:24:5:1233 144354:2324333444:0621:5:2344 213353:2243455455:44:6:2255
    313542:223233344143:66:5:2243 234452:223233424353:0411:5:2253 124452:232433354353:34:6:2353 143345:2332344253:4350:6:2353 212353:123133414243:0506:5:1243
    132234:1232424453:43:6:1253 124354:223132415253:4250:6:2253`,
};

function erzeuge(level: Level, rng: Rng): Draft {
  const [fest, muster, gummi, zahl, tipp] = pick(rng, RAETSEL[level].split(/\s+/)).split(":"), quer = coin(rng), hoch = coin(rng);
  const orte = (t: string) => (t.match(/../g) ?? []).map((p) => { const [x, y] = [...p].map(Number); return (hoch ? y : BREIT - 1 - y) * BREIT + (quer ? BREIT - 1 - x : x); }).sort((a, b) => a - b);
  const liegt = orte(muster), kaugummi = orte(gummi), drehungen = zahl ? Number(zahl) : undefined, tippfelder = orte(tipp), versatz = quer ? 1 : 0;
  const brett: RollmuenzeBrett = { art: "rollmuenze", versatz, fest: orte(fest), kaugummi, dazu: liegt.length, ...(drehungen ? { drehungen } : {}), tippfelder };
  const n = brett.fest.length + liegt.length, schritte = rolle([...brett.fest, ...liegt], versatz, kaugummi).schritte.length, kette = 2 * n + 4;
  return knobelAufgabe({
    frage: `Lege noch ${zahlwort(liegt.length)} Münzen dazu, sodass alle zusammenhängen. ${level === 1 ? "Eine lose Münze rollt einmal außen herum. Danach soll ihr Kopf wieder gerade stehen." : `Eine lose Münze soll sich genau ${drehungen}-mal drehen, wenn sie einmal außen herum rollt.`}`,
    regelzeile: `Alle Münzen sind gleich groß, und keine rutscht.${kaugummi.length ? " Auf Kaugummi darf keine Münze liegen oder rollen." : ""}`,
    brett, loesung: { art: "rollmuenze", liegt }, formeln: true, ablauf: { dauer: 4 },
    anzeige: [{ name: "Drehungen", wert: { m: "rollmuenze.drehungen" }, erst: "geprueft" }],
    regeln: [{ r: "rollmuenze.zusammen" }, { r: "rollmuenze.frei" }, { r: "rollmuenze.drehungen" }],
    tipps: [
      ["Lass die Münze einmal rollen. An welchen Stellen dreht sie sich lange, wo springt sie nur weiter?", "Vergleiche drei Münzen in einer Reihe mit drei im Dreieck. Was kostet weniger Drehungen?", "Verbinde zuerst die festen Münzen so sparsam wie möglich. Wie viele Münzen bleiben übrig?"][level - 1],
      ["Schiebe die Münzen dichter zusammen oder ziehe sie auseinander. Zähle, wie viele Drehungen dazukommen.", "Jedes Dreieck aus drei Münzen spart eine Dritteldrehung. Auch eine Nische, in die die Münze nicht hineinkommt, spart etwas.", "Rechne in Dritteln: Jede angehängte Münze kostet zwei, jedes neue Dreieck spart eins."][level - 1],
      `Bei einer Lösung liegt auf ${tippfelder.length > 1 ? "beiden markierten Plätzen" : "dem markierten Platz"} eine Münze.`,
    ],
    weg: [
      { titel: "Ein Bogen", text: "Die Mitte der rollenden Münze läuft auf Bögen mit dem doppelten Münzradius. Ein Bogen von 60° ist deshalb eine Dritteldrehung." },
      { titel: "Kette", text: `Eine Kette ohne Dreiecke und enge Nischen aus ${n} Münzen braucht 2 · ${n} + 4 Drittel, das sind ${drehText(kette)} Drehungen.` },
      { titel: "Hier", text: schritte === kette ? `Gebraucht werden genau ${drehText(schritte)} Drehungen, also liegt keine Münze im Dreieck.` : `Gesucht ${level === 1 ? "ist eine ganze Zahl, zum Beispiel" : "sind"} ${drehText(schritte)} Drehungen. Dafür müssen Dreiecke und Nischen ${kette - schritte === 1 ? "ein Drittel" : `${zahlwort(kette - schritte)} Drittel`} sparen.` },
    ],
    ueberraschung: ["Rollt eine Münze um eine einzige andere, dreht sie sich dabei zweimal, nicht einmal.", "Sieben Münzen in einer Reihe ergeben 6 Drehungen, dicht zusammengeschoben nur noch 4.", "Drei Münzen im Dreieck ergeben genau 3 Drehungen, drei in einer Reihe etwas mehr."][level - 1],
  });
}

export const kreisKarton = raetselBlock("knobel-kreis-karton", erzeuge);
