// knobel-viereck-steckbrief: ein Viereck Ecke für Ecke verwandeln, und nach jedem Zug muss es symmetrisch sein.
import { knobelAufgabe, type Zelle } from "@schule/luecken/src/content/knobel";
import { eckenWeg, symmetrieachsen, type EckenzugBrett } from "@schule/luecken/src/content/knobel/art-eckenzug";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";

/** „Viereck : Umriss : Züge“ auf den Punkten von 0 bis 4; Zug = Nummer der Ecke, neuer Platz. + am Ende: mehrere kürzeste Wege */
export const VERWANDLUNGEN: Record<Level, string> = {
  1: `23043431:22344001:001.340.122+ 22341301:12132340:123.312.040+ 22344001:13233101:213.123.031+ 10044331:22434021:122.340.021+
    12344231:02342230:330.022.202+ 20112431:22012041:222.141.301+ 12132340:23043431:131.304.034+ 00033330:00124421:112.321.244+
    03204324:13243321:121.233.013+ 13334011:00404431:144.300.031+ 00033321:03443011:330.244.011+ 00122230:03333044:103.233.044+
    10031443:03143311:323.011.333+ 22343101:12042331:004.123.312+ 32132140:10044340:243.010.104+ 03143311:10031443:223.310.243+
    00041140:00133331:233.113.331+ 12344230:02334231:133.331.002+ 12042340:22340401:322.234.001+ 23043431:22341301:001.313.122+
    10044331:10132140:140.313.221+ 12333011:22034430:003.122.344+ 10044340:13433121:131.313.021+ 00033321:12442111:011.112.244+
    03333044:00122230:300.012.122+ 03332111:00124421:012.300.144+ 12223404:13344001:001.113.340+ 00041140:13443111:044.331.113+
    32042131:13434021:113.043.340+ 00123321:00031130:330.103.211+ 22034430:00033321:200.321.033+ 00141141:32442311:044.123.332+
    13334011:00134404:144.300.204+ 32134340:32042131:221.104.331+ 10044331:10133240:113.340.232+ 00142241:23441411:211.044.323+
    12442111:00032221:322.100.003+ 32132140:10224313:210.043.322+ 10133240:10224304:122.243.304+ 13233101:04344001:134.040.204+`,
  2: `00124421:22031130:222.103.011.330+ 32132140:10044331:331.210.043.104+ 10134340:32042131:021.331.232.104+ 00143341:32442311:044.211.323.132+
    22143341:00324423:123.332.044.200+ 02134211:10221442:222.114.310.042+ 32042131:10404331:122.210.043.140+ 10221442:02133211:302.011.213.132+
    10021442:02134211:322.211.013.342+ 00124421:00031130:233.330.103.211+ 32132140:10224304:043.210.304.122+ 22343101:12042340:004.312.123.240+
    22344001:12042331:004.231.123.312+ 12132340:22343101:331.001.234.122+ 10224340:32042131:021.331.232.104+ 12442111:00033330:300.133.003.230+
    22034430:12442111:211.312.121.044+ 10134331:32042140:021.232.304.140+ 00324423:33141141:011.233.141.314+ 00323323:22144441:022.244.141.314+
    00323323:00143341:011.141.314.000+ 03333044:00124421:300.212.021.144+ 32042140:10224313:113.243.010.322+ 00124421:22034430:222.103.330.044+
    03333044:12442111:311.221.012.144+ 22034430:00124421:200.112.321.044+ 10404331:32042131:113.232.021.104+ 32042140:10134304:113.010.243.304+
    00034430:00124421:233.112.321.244+ 22343101:12132340:213.123.312.040+`,
  3: `00143341:00033330:011.103.330.000+ 10021422:10031423:011.103.323.010+ 12032433:12334230:021.112.342.233.030+ 04444011:02042440:231.124.302.240
    00014241:00141141:103.244.114.211 32231120:02142311:202.311.114.023+ 13203324:03204324:122.043.203.120+ 10012231:10021422:213.322.102.214
    10231401:10012231:141.212.131.222+ 33342401:22341301:312.022.213.301+ 12031433:42034433:123.244.042.103+ 00104401:00324423:233.132.323.244+
    42200134:10023442:212.130.202.110 22420420:02222404:040.124.302.022+ 00142011:03142311:112.003.223.114+ 00124421:00434434:011.343.134.000+
    13433101:43040140:134.240.004.143+ 23112031:23142034:222.114.334.220+ 00034441:03334111:330.011.233.341+ 00424424:00134431:011.313.131.000+
    23142034:23112031:222.331.111.220+ 23012041:23042044:222.104.344.220+ 04143121:23042144:132.240.123.244 22344001:02014041:004.143.002.141
    04303141:03041431:240.103.314.231+ 32132140:03131440:322.203.014.340+ 10134304:13340401:140.234.001.113+ 00120442:12344230:322.030.234.342+
    32042131:12042331:340.212.023.331+ 10044331:10201404:340.234.320.214 32112041:02203224:023.332.102.024+ 22012441:22032443:020.103.343.022+
    22032443:00224024:221.340.100.224+ 02134231:42342331:133.012.134.023+ 10221301:10013241:121.214.141.232+ 12012031:43200124:023.341.024.343+
    22012041:22032043:024.103.343.022+ 03443011:12442111:122.221.012.144+ 42230120:42342331:212.331.134.223+ 02442240:10021422:032.114.310.002+`,
};
const MAX = 4, punkt = (p: Zelle) => `(${p[0]} | ${p[1]})`;

/** Name der Form mit „ein“ und ohne */
function form(ecken: Zelle[]): { ein: string; name: string } {
  const [a, b, c, d] = ecken, q = (u: Zelle, v: Zelle) => (u[0] - v[0]) ** 2 + (u[1] - v[1]) ** 2, seiten = [q(a, b), q(b, c), q(c, d), q(d, a)], gleich = new Set(seiten).size === 1, diagonalen = q(a, c) === q(b, d);
  const mitte = a[0] + c[0] === b[0] + d[0] && a[1] + c[1] === b[1] + d[1], dreh = (u: Zelle, v: Zelle, w: Zelle) => Math.sign((v[0] - u[0]) * (w[1] - v[1]) - (v[1] - u[1]) * (w[0] - v[0]));
  const sinn = [dreh(a, b, c), dreh(b, c, d), dreh(c, d, a), dreh(d, a, b)], hohl = new Set(sinn).size > 1;
  if (gleich && diagonalen) return { ein: "ein Quadrat", name: "Quadrat" };
  if (gleich) return { ein: "eine Raute", name: "Raute" };
  if (mitte && diagonalen) return { ein: "ein Rechteck", name: "Rechteck" };
  if (mitte) return { ein: "ein Parallelogramm", name: "Parallelogramm" };
  if (hohl) return { ein: "ein Drachen mit einspringender Ecke", name: "Drachen" };
  return (seiten[0] === seiten[1] && seiten[2] === seiten[3]) || (seiten[1] === seiten[2] && seiten[3] === seiten[0]) ? { ein: "ein Drachen", name: "Drachen" } : { ein: "ein gleichschenkliges Trapez", name: "Trapez" };
}

function erzeuge(level: Level, rng: Rng): Draft {
  const [vorn, ziel, zugText] = pick(rng, VERWANDLUNGEN[level].split(/\s+/)).split(":"), mehrere = zugText.endsWith("+"), um = coin(rng), auf = coin(rng), quer = coin(rng);
  const lege = (x: number, y: number): Zelle => { const u = um ? MAX - x : x, v = auf ? MAX - y : y; return quer ? [v, u] : [u, v]; }, vier = (t: string) => t.match(/../g)!.map((p) => lege(Number(p[0]), Number(p[1])));
  const zuege = zugText.replace("+", "").split(".").map((t): [number, number, number] => [Number(t[0]), ...lege(Number(t[1]), Number(t[2]))]), n = zuege.length;
  const brett: EckenzugBrett = { art: "eckenzug", max: MAX, start: vier(vorn), umriss: vier(ziel), zuege: n, ...(level === 3 ? { halb: true } : {}), tipp: zuege[0] };
  const weg = eckenWeg(brett, zuege), formen = weg.map(form), gleich = (p: Zelle, q: Zelle) => p[0] === q[0] && p[1] === q[1], zurueck = weg[0].some((p, i) => gleich(p, weg[n][i]) && weg.some((e) => !gleich(e[i], p)));
  return knobelAufgabe({
    frage: level === 3 ? `Nur zwei Ecken liegen falsch. Trotzdem brauchst du ${n} Züge. Nach jedem Zug muss das Viereck eine Symmetrieachse haben oder nach einer halben Drehung gleich aussehen.`
      : `Versetze immer nur eine Ecke, bis das Viereck auf dem Umriss liegt. Nach jedem Zug muss es eine Symmetrieachse haben. Du hast ${n} Züge.`,
    brett, regeln: [{ r: "eckenzug.amZiel" }], loesung: { art: "eckenzug", zuege }, formeln: true, ablauf: { dauer: Math.min(4, 0.8 * n) },
    tipps: [
      level === 1 ? "Eine Achse kann durch zwei Ecken gehen oder mitten durch zwei Seiten. Sie darf auch schräg sein." : level === 2 ? "Welche Ecken dürfen bei deinem Viereck wandern, ohne dass die Achse verschwindet?" : "Auch ein Parallelogramm ist erlaubt.",
      level === 1 ? "Probiere eine andere Reihenfolge. Welche Ecke darf zuerst weg?" : level === 2 ? "Denke auch rückwärts: Aus welcher Form könnte der Umriss entstanden sein?" : zurueck ? "Eine Ecke, die schon richtig liegt, darf kurz weg." : "Es ist egal, welche Ecke am Ende wo liegt.",
      `${mehrere ? "Bei einer Lösung wandert zuerst die" : "Zuerst wandert die"} Ecke bei ${punkt(brett.start[zuege[0][0]])}, so wie der Pfeil zeigt.`,
    ],
    weg: [
      { titel: "Am Anfang", text: `Das Viereck ist ${formen[0].ein}.` },
      ...zuege.map(([i, x, y], k) => {
        const achsen = symmetrieachsen(weg[k + 1]).length;
        return { titel: `Zug ${k + 1}`, text: `${punkt(weg[k][i])} wandert nach ${punkt([x, y])}. Jetzt ist es ${formen[k + 1].ein}${achsen > 1 ? ` mit ${achsen === 2 ? "zwei" : "vier"} Achsen` : achsen === 0 ? ". Eine Achse hat es nicht, aber es sieht nach einer halben Drehung gleich aus" : ""}.` };
      }),
    ],
    ueberraschung: level === 3 ? "Zwei Ecken lagen falsch, und zwei Züge hätten nie gereicht." : "Alle Vierecke mit einer Symmetrieachse sind Drachen oder gleichschenklige Trapeze. Auch Quadrat, Raute und Rechteck gehören dazu.",
  });
}

export const viereckVerwandeln = raetselBlock("knobel-viereck-steckbrief", erzeuge);
