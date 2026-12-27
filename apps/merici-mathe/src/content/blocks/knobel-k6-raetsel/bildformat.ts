// knobel-bildformat: eine Kästchenwand lückenlos mit Fotos behängen, die alle dasselbe Format haben.
import { knobelAufgabe, type RegelAngabe } from "@schule/luecken/src/content/knobel";
import { format, groesse, passtHin, type Rechteck, type RechteckeBrett } from "@schule/luecken/src/content/knobel/art-rechtecke";
import type { Level, Rng } from "../../types";
import { coin, type Draft, fmt, pick, raetselBlock } from "../util-knobel5";

/** „Spalten Zeilen f Fenster : Fotos“, jedes Rechteck als x, y, Breite, Höhe; + am Ende: Die Wand geht auch in einem anderen Format auf */
export const WAENDE: Record<Level, string> = {
  1: `65f2221:0024.2042.4221.2342.0421 85f2012:0024.3042.7012.2263.0421 85f0012:1042.5012.6024.0263.6421 64f1012:0012.2024.4024.0212.1212
    88f2021:0024.4021.6021.2163.0484 64f0122:0021.2024.4024.0321 64f2022:0024.4024.2212.3212 65f2022:0012.1012.4012.5012.0263
    64f1112:0021.2024.4024.0112.0321 84f1032:0012.4024.6024.0242 76f2222:0024.2012.3012.4036.0442 84f2021:0024.4021.6021.2163 87f0021:2063.0112.1112.0384
    66f0023:2042.2221.4221.0363 86f3123:0036.3021.5036.3412.4412 65f0221:0042.4024.2221.0342.4421 54f0032:3024.0212.1212.2212
    64f2012:0024.3024.5012.2212.5212 88f0212:0042.4048.1236.0412.0612 85f3012:0024.2012.4042.2263.0421 85f0022:2063.0221.0342.4342
    84f2023:0024.4024.6024.2321 84f2122:0024.2021.4024.6024.2321 85f1012:0012.2063.0221.0342.4342 86f2021:0012.1012.4042.2121.0284
    86f1121:0012.1021.3042.7012.0284 88f3212:0036.3012.4048.3412.0642 76f1022:0012.3012.4036.0224.2224 65f1032:0012.4012.5012.0263
    66f1022:0012.3036.0224.2212.2412 65f1022:0012.3012.4012.5012.0263 55f0013:1024.3024.0312.1421.3421 74f1023:0012.3024.5024.0212.1321
    66f0122:0021.2042.2221.4221.0363 86f1022:0012.3042.7012.0284 74f2012:0024.3024.5024.2212 87f0221:0012.1012.2063.0384 88f0023:2048.6024.0324.6424.0721`,
  2: `64f1021:0012.3012.4024.1121.0242 65f2021:0024.4024.2124.0421.4421 66f0021:2024.4024.0124.2442.0521 66f0121:0021.2024.4024.0224.2442
    66f2221:0024.2042.4224.2321.0442 66f0012:1042.5012.0224.2224.4224 66f1012:0012.2024.4024.0224.2442 66f2212:0024.2042.3212.4224.0442
    66f1222:0042.4024.0212.3212.0442.4412.5412 66f2122:0024.2021.4024.2321.0442.4412.5412 66f0232:0042.4024.3212.0442.4412.5412
    66f2023:0024.4024.2321.0442.4412.5412 74f0112:0021.2024.4024.6012.1112.6212.0321 84f1021:0012.3042.7012.1121.0242.4242
    84f3021:0024.2012.5012.6024.3121.2242 84f0112:0021.2024.4024.6024.1112.0321 84f1112:0021.2024.4024.6024.0112.0321 84f0122:0021.2024.4024.6024.0321
    86f1222:0042.4024.6024.0212.3212.0442.4442 86f2122:0024.2021.4024.6024.2321.0442.4442 86f0232:0042.4024.6024.3212.0442.4442
    86f1232:0042.4024.6024.0212.0442.4442 86f2232:0024.2042.6024.5212.0442.4442 86f2023:0024.4024.6024.2321.0442.4442 86f2123:0024.2021.4024.6024.0442.4442
    87f2121:0024.2021.4042.2263.0421.0542.4542 87f2012:0024.3042.7012.2263.0421.0542.4542 87f3012:0024.2012.4042.2263.0421.0542.4542
    87f2022:0024.4042.2263.0421.0542.4542 87f3022:0036.5036.3224.0621.2621.4621.6621 87f3122:0021.2021.4021.6021.0136.5136.3324
    88f0121:0021.2036.5036.0224.0642.4642 88f0221:0042.4042.2236.5236.0324.0721 88f2121:0024.2021.4042.2236.5236.0424 88f3021:0036.5036.3124.3521.0642.4642
    88f3121:0036.3021.5036.3224.0642.4642 88f3221:0042.4042.0236.5236.3324.3721 88f3321:0042.4042.0236.3221.5236.3424 88f0312:0063.6024.1342.5312.6424.0563
    88f1012:0012.2036.5036.0224.0642.4642 88f1212:0042.4042.0212.2236.5236.0424 88f1312:0063.6024.0312.2342.6424.0563 88f2012:0024.3042.7012.2236.5236.0424
    88f2312:0024.2063.3342.7312.0424.2563 88f3312:0024.2063.2312.4342.0424.2563 88f0022:2036.5036.0224.0642.4642 88f0222:0042.4042.2236.5236.0424
    88f0322:0063.6024.2342.6424.0563 88f2022:0024.4042.2236.5236.0424 88f2322:0024.2063.4342.0424.2563 88f3022:0036.5036.3224.0642.4642
    88f3222:0042.4042.0236.5236.3424 88f0332:0063.6024.3312.4312.5312.6424.0563 88f1332:0063.6024.0312.4312.5312.6424.0563
    88f3023:0036.5036.3312.4312.3521.0642.4642 88f3123:0036.3021.5036.3412.4412.0642.4642`,
  3: `43:0042.0221.2221 54:0024.2024.4012.4212 63:0062.0231.3231 64:0063.0321.2321.4321 64:0062.0231.3231.0331.3331 65:0063.0342.4312.5312+ 66:0046.4023.4323
    73:0062.6013.0231.3231 74:0024.2024.4024.6012.6212 76:0036.3024.5024.3442+ 76:0036.3036.6012.6212.6412+ 83:0082.0241.4241 83:0063.6012.7012.6221
    83:0062.6013.7013.0231.3231 84:0063.6024.0321.2321.4321+ 85:0082.0282.0441.4441 85:0084.0421.2421.4421.6421 86:0084.0442.4442
    87:0084.0463.6412.7412.6621+ 94:0084.8012.8212+ 94:0093.0331.3331.6331 95:0093.0362.6331.6431 97:0093.0393.0631.3631.6631 98:0068.6034.6434
    98:0096.0632.3632.6632 98:0093.0393.0662.6631.6731`,
};

const ANZAHL = { m: "rechtecke.anzahl" }, LANG_KURZ: RegelAngabe = { r: "rechtecke.format", lang: 2, kurz: 1, satz: "Das Foto {ist} ist nicht doppelt so lang wie breit." };
const inhalt = ([, , b, h]: Rechteck) => b * h;

function erzeuge(level: Level, rng: Rng): Draft {
  const [wand, bilder] = pick(rng, WAENDE[level].split(/\s+/)).split(":"), lies = (t: string) => [...t].map(Number) as Rechteck, [masse, fensterText] = wand.split("f");
  let spalten = Number(masse[0]), zeilen = Number(masse[1]);
  // Wand spiegeln und drehen; mehr als 7 Kästchen liegen immer übereinander, damit sie am Handy groß genug bleiben
  const quer = Math.max(spalten, zeilen) > 7 ? spalten > zeilen : coin(rng), um = coin(rng), auf = coin(rng);
  const lege = ([x, y, b, h]: Rechteck): Rechteck => { const u = um ? spalten - x - b : x, v = auf ? zeilen - y - h : y; return quer ? [v, u, h, b] : [u, v, b, h]; };
  const fotos = bilder.replace("+", "").split(".").map((t) => lege(lies(t))), fenster = fensterText ? [lege(lies(fensterText))] : [];
  if (quer) [spalten, zeilen] = [zeilen, spalten];
  const brett: RechteckeBrett = { art: "rechtecke", spalten, zeilen, ...(fenster.length ? { fenster } : {}) };
  const n = fotos.length, frei = fotos.reduce((s, r) => s + inhalt(r), 0), groessen = fotos.map(inhalt).sort((a, b) => b - a), summe = `${groessen.join(" + ")} = ${frei}`;
  const gross = fotos.reduce((a, b) => (inhalt(b) > inhalt(a) ? b : a)), klein = fotos.reduce((a, b) => (inhalt(b) < inhalt(a) ? b : a));
  const genau: RegelAngabe = { r: "soll", wert: ANZAHL, ziel: n, satz: "Du hast {ist} Fotos aufgehängt. Es sollen genau {soll} sein.", name: "Fotos" };
  const gemeinsam = { brett, loesung: { art: "rechtecke" as const, rechtecke: fotos }, formeln: true, ablauf: { dauer: 2.4 } };
  if (level === 3) {
    const [a, b] = format(gross), breit = gross[2] === spalten, hoch = gross[3] === zeilen, rand = fotos.some((r) => r[2] === spalten || r[3] === zeilen);
    return knobelAufgabe({
      ...gemeinsam,
      frage: `Fülle die Wand ohne Lücke mit genau ${fmt(n)} Fotos im selben Format, aber nicht alle gleich groß. Quadrate sind nicht erlaubt.`,
      regelzeile: "Quer und hoch zählt als dasselbe Format.",
      regeln: [genau, { r: "rechtecke.keinQuadrat" }, { r: "rechtecke.gleichesFormat" }, { r: "rechtecke.verschiedeneGroessen" }],
      anzeige: [{ name: "Fotos", wert: ANZAHL, ziel: n }],
      tipps: [
        "Die kleinen Fotos sind das große in klein, vielleicht gedreht. Probiere ein großes und sieh dir den Rest an.",
        rand ? "Bei einer Lösung reicht ein Foto ganz von Rand zu Rand." : "Fang in einer Ecke mit dem größten Foto an.",
        `Bei einer Lösung ist ein Foto ${groesse(gross)} Kästchen groß.`,
      ],
      weg: [
        { titel: "Großes Foto", text: `Das größte Foto ist ${groesse(gross)} Kästchen groß.${breit || hoch ? ` Es geht über die ganze ${breit ? "Breite" : "Höhe"} der Wand.` : ""}` },
        { titel: "Rest", text: `In den Rest passen kleinere Fotos, zum Beispiel ${groesse(klein)}.` },
        { titel: "Format", text: `Bei jedem Foto ist die lange Seite zur kurzen wie ${a} zu ${b}. Also haben alle dasselbe Format.` },
      ],
      ...(bilder.endsWith("+") ? { ueberraschung: "Diese Wand geht auch mit einem anderen Format. Findest du es?", weiterspielen: true } : { ueberraschung: `Auf diesen Kästchen geht es mit ${fmt(n)} Fotos nur im Format ${a} : ${b}.` }),
    });
  }
  const passend = [4, 3, 2, 1].find((k) => [[2 * k, k], [k, 2 * k]].some(([b, h]) => Array.from({ length: spalten * zeilen }, (_, i) => passtHin(brett, [], [i % spalten, Math.floor(i / spalten), b, h])).some(Boolean)))!;
  const amEck = fotos.filter(([x, y, b, h]) => (x === 0 || x + b === spalten) && (y === 0 || y + h === zeilen)).sort((a, b) => inhalt(b) - inhalt(a))[0] ?? gross;
  return knobelAufgabe({
    ...gemeinsam,
    frage: level === 1 ? `Fülle die Wand ohne Lücke mit genau ${fmt(n)} Fotos. Jedes Foto ist doppelt so lang wie breit, quer oder hoch.` : "Fülle die Wand ohne Lücke mit möglichst wenigen Fotos. Jedes Foto ist doppelt so lang wie breit, quer oder hoch.",
    ...(fenster.length ? { regelzeile: "Das Fenster bleibt frei." } : {}),
    regeln: [LANG_KURZ, level === 1 ? genau : { r: "bestes", wert: ANZAHL, ziel: n, richtung: "klein", satz: "Die Wand ist voll, du hast {ist} Fotos. Es geht mit weniger." }],
    anzeige: [{ name: "Fotos", wert: ANZAHL, ...(level === 1 ? { ziel: n } : {}) }],
    tipps: level === 1 ? [
      "Das Format gibt es in vielen Größen. Fang mit einem großen Foto an.",
      `Die Wand hat ${fmt(frei)} Kästchen. Welche ${fmt(n)} Fotos haben zusammen genau so viele?`,
      `Bei einer Lösung hängt in einer Ecke ein Foto ${groesse(amEck)}.`,
    ] : [
      "Das größte Foto, das passt, ist nicht immer das beste.",
      `Fotos haben 2, 8, 18 oder 32 Kästchen. Welche wenigen ergeben zusammen ${fmt(frei)}?`,
      `Bei einer besten Lösung ist das größte Foto ${groesse(gross)}.`,
    ],
    weg: [
      { titel: "Größen", text: "Ein Foto 2 × 1 hat 2 Kästchen, 4 × 2 hat 8, 6 × 3 hat 18 und 8 × 4 hat 32." },
      ...(level === 2 ? [{ titel: "Zu groß", text: `Ein Foto ${2 * passend} × ${passend} passt noch an die Wand. Um es herum bleiben aber Lücken, für die man viele kleine Fotos braucht.` }] : []),
      { titel: "Aufteilen", text: `Die Wand hat ${fmt(frei)} freie Kästchen. Mit ${fmt(n)} Fotos geht es so.`, rechnung: [summe] },
      { titel: "Aufhängen", text: `Die großen Fotos hängen zuerst${fenster.length ? ", um das Fenster herum" : ""}. Die kleinen füllen den Rest.` },
    ],
    ueberraschung: level === 1 ? `Mit lauter kleinen Fotos wären es ${fmt(frei / 2)} gewesen.` : "Das größte Foto, das an diese Wand passt, kommt in keiner besten Lösung vor.",
  });
}

export const bildformat = raetselBlock("knobel-bildformat", erzeuge);
