// knobel-kreis-seil: Die Rennbahn. Eine Bahn für zwei Autos ziehen: Der Unterschied der Spuren hängt nur davon ab, wie oft sich die Bahn im Kreis dreht.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type RennbahnBrett, vorsprung } from "@schule/luecken/src/content/knobel/art-rennbahn";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";
import { zahlwort } from "./fassungen";

/** Start : Bäume : Fahnen (je Spalte und Zeile ab 0) : Linkskurven minus Rechtskurven durch 4 : eine Lösung als Schritte (r, l, o = nach oben, u) : Feld mit einer Brücke */
const RAETSEL: Record<Level, string> = {
  1: `22:0442:31:0:rollloruur:11 21:33:1020:0:rolluulorr:11 22:34:2324:0:rululooolurr:12 22:0410:1330:0:rooluluulorr:12 21:40:00:0:rulloolurr:11 21:13:2230:0:rroluullor:31
    22:43:1030:0:roolulloruur:11 21:2440:14:0:rullluurooor:12 24:000420:3234:0:roorulllur:33 33:20:1340:0:roloorullluurr:31 31:33:4042:0:rollluurrruullooor:22
    11:004142:22:0:rroluullor:21 23:3040:0002:0:rolllooruuur:12 24:114244:21:0:roloorulluur:22 22:11:43:0:ruurolllor:33 20:044042:3133:0:ruluurolloor:22
    33:2034:1421:0:rololuuulorr:23 12:0144:14:0:rroluuulloor:22 24:12:3140:0:roooorulluulur:31 23:022442:13:0:rolluulorr:13 13:00:2030:0:rooorullluur:21
    32:0140:22:0:rollloruur:21 32:3344:41:0:rollloruur:21 33:32:03:0:rullloolurrr:13 12:23:1321:0:roolurruuullolor:21 10:2141:02:0:rruullluroolor:12
    34:33:04:0:roollluulorrur:13 34:020433:14:0:roollloruulurr:22 30:0311:43:0:ruluurolloor:32 14:133340:02:0:rooorullluur:22 24:014042:11:0:roolloruulur:22
    24:2243:3132:0:rooollloruuuur:11`,
  2: `11:041434:2023:2:ruurrroolluroollllur:41 43:1441:12:2:rooolllluurroluurr:22 21:0324:43:-2:rrruuulloorullloor:33 31:02:2433:-2:rruulloruullooor:43
    41:4354:00:-2:rulllloruullooorrrur:22 22:0414:4153:-2:rruloorruuulllolor:32 43:0203:42:-2:rulllloooorrruulloruur:32 21:01020444:12:-2:rruulloruullooor:33
    13:3050:24:-2:roorrruulloruullllor:43 13:3233:2253:2:rurrroooolllluurolluur:11 33:505254:00:-2:rulllloooorrruulloruur:22 32:33:0144:-2:ruullllooorruulorr:22
    13:1134:42:2:rrroolluroollluuur:31 42:1020:43:2:rollllluurroluurrrolor:13 11:0340:4152:2:ruuurrroolluroololllur:42 31:0244:2242:-2:ruulloruullooorr:33
    11:43:3041:2:ruuurrrooolluroollllur:41 32:01031014:33:2:rollluurrrrooollluur:21 21:3034:0250:-2:rroruuulllloruullooorr:23 41:0223:00:-2:ruuullllooolorrruulorr:31
    23:2030:0003:2:rroollloluuuurrroollur:33 32:01041424:41:2:rroolllluuurrroollur:42 23:43:0103:-2:roorulllloorrrrruuuulllllorr:32
    40:00013133:13:-2:ruuuullllloorrulooorrr:12 43:1122:14:2:roolluroolllluuuurrror:41 12:004143:21:2:rroluuurrroooollllulur:22 12:3154:20:2:ruurroolurrooollllluur:43
    22:132340:42:-2:rruloorruuullllloorr:32 42:113141:14:2:roollllluuuurroolurror:23 12:3150:4042:2:ruurrroollurooolllluur:42 44:0232:1011:2:roooolllluuurrroolluuurr:23
    41:0212:2230:-2:ruuulloorullooorur:33`,
  3: `10:03:32:-3:rrrruulloruullloorulloor:42 14:10:54:3:rrrroolluroollluurolluur:42 34:23:53:3:rrooolluroolllluurroluuurr:41 10:40:41:-3:rrurruuulloorullloorulloor:33
    44:01:23:3:roolluroollluurolluurrrr:42 30:21:41:-3:rruulloruuulllloorrulooorr:42 40:44:51:-3:ruulloruulllloorruloorrr:42 40:03:24:-3:ruuulloruulllooorulloorrrr:43
    44:33:01:3:roooolluurolllluurroluurrr:31 23:1424:51:3:rrroolluroolllluurroluur:41 20:31:04:-3:rrruuulloruullllooorruloor:43 23:1424:34:3:rroluurroooollllluurroluur:33
    30:04:31:-3:rruulloruulllloorruloorr:42 40:233353:10:-3:ruulloruuullllooorruloorrr:42 14:4154:40:3:rrroolurrooolllluuurolluur:43 11:50:51:-3:rrrruulloruullloorulloor:43
    21:01:24:-3:rrruulloruulllloorruloor:43 34:14:43:3:rroollurooolllluurroluurur:42 44:0043::3:roooolluurolllluurroluurrr:31 31:102050::-3:rruulloruulllloorruloorr:43
    10:3141:21:-3:rrrruuuulloorullloorulloor:33 13:0433::3:rurrrooolluroollluurolluur:41 20:3453:32:-3:rrruulloruulllloorruloor:42 23:0454::3:rrroolluroolllluurroluur:41
    24:51:33:3:rrroolluroolllluurroluur:42 30:1333:52:-3:rruulloruuullllooorruloorr:42 33:21:20:3:rroolluroolllluuuurroolurr:41 14:1033::3:rrrroooolluurollluurolluur:31
    24:102051:43:3:rrroolluroolllluurroluur:42 24:1044:01:3:rorrooolluurolllluurroluur:31 41:11:12:-3:ruulloruullloorullooorrrur:43 20:51:12:-3:rruuulorruulllllooorruloor:42`,
};
const SCHRITT: Record<string, [number, number]> = { r: [1, 0], l: [-1, 0], o: [0, -1], u: [0, 1] };

function erzeuge(level: Level, rng: Rng): Draft {
  const [s, baeume, fahnen, dreht, schritte, tipp] = pick(rng, RAETSEL[level].split(/\s+/)).split(":"), spalten = level === 1 ? 5 : 6, zeilen = 5, quer = coin(rng), hoch = coin(rng);
  const nr = ([x, y]: readonly number[]) => (hoch ? zeilen - 1 - y : y) * spalten + (quer ? spalten - 1 - x : x), orte = (t: string) => (t.match(/../g) ?? []).map((p) => nr([...p].map(Number))).sort((a, b) => a - b);
  let ort = [...s].map(Number);
  const weg = [nr(ort), ...[...schritte].map((z) => { ort = [ort[0] + SCHRITT[z][0], ort[1] + SCHRITT[z][1]]; return nr(ort); })];
  // seitlich gespiegelt führe der Pfeil nach links: dann rückwärts fahren, der Unterschied bleibt; oben und unten vertauscht wechselt das Vorzeichen
  if (quer) weg.reverse();
  const kreise = Number(dreht) * (hoch ? -1 : 1) || 0, brett: RennbahnBrett = { art: "rennbahn", spalten, zeilen, start: weg[0], baeume: orte(baeume), fahnen: orte(fahnen), kreise, tippfeld: orte(tipp)[0] };
  const vorbei = ["", " an der Fahne vorbei", " an beiden Fahnen vorbei", " an allen Fahnen vorbei"][brett.fahnen.length], [wer, gegen] = kreise > 0 ? ["Rot", "Blau"] : ["Blau", "Rot"], um = Math.abs(kreise);
  return knobelAufgabe({
    frage: `Ziehe eine Rennbahn vom Start${vorbei} zurück zum Start. ${kreise ? `${wer} soll genau ${vorsprung(kreise)} weiter fahren als ${gegen}.` : "Beide Autos sollen gleich weit fahren."}`,
    regelzeile: `Jedes Feld nur einmal. Nur geradeaus darf die Bahn sich selbst kreuzen.${level === 1 ? "" : " Die Spuren liegen 10 cm auseinander."}`,
    brett, loesung: { art: "rennbahn", weg }, formeln: true, ablauf: { dauer: 3 },
    anzeige: [{ name: "Rot", wert: { m: "rennbahn.laenge", spur: 0 }, erst: "geprueft" }, { name: "Blau", wert: { m: "rennbahn.laenge", spur: 1 }, erst: "geprueft" }],
    regeln: [{ r: "rennbahn.fahnen" }, { r: "rennbahn.vorsprung" }],
    tipps: [
      ["Ziehe zwei ganz verschiedene Ringe und vergleiche. Was bleibt gleich?", "Wie viel weiter fährt ein Auto bei einem einfachen Ring? Vergleiche mit deinem Ziel.", "Teile dein Ziel durch 62,8 cm. So oft muss sich die Bahn im Kreis drehen."][level - 1],
      ["In einer Linkskurve gewinnt die rechte Spur, in einer Rechtskurve die linke. Du brauchst von beiden gleich viele.", "Die Bahn muss sich zweimal in dieselbe Richtung herumdrehen. Lege einen kleinen Kreis in einen großen.", "Du brauchst mehrere Schleifen, die sich alle in dieselbe Richtung drehen. Jede kleine Schleife braucht nur 2 × 2 Felder."][level - 1],
      "Bei einer Lösung liegt auf dem markierten Feld eine Brücke.",
    ],
    weg: level === 1 ? [
      { titel: "Ein Ring", text: "Ein Ring dreht sich einmal ganz herum. Eine Spur ist immer außen." },
      { titel: "Kurve für Kurve", text: "Außen ist der Radius 25 cm, innen 15 cm. Je Viertelkurve macht das", rechnung: ["π/2 · 10 cm ≈ 15,7 cm"] },
      { titel: "Eine Acht", text: "Eine Acht mit einer Brücke hat gleich viele Links- und Rechtskurven. Dann gleicht sich alles aus." },
    ] : [
      { titel: "Ein Ring", text: "Vier Kurven in dieselbe Richtung bringen einen Vorsprung von", rechnung: ["2π · 10 cm ≈ 62,8 cm"] },
      { titel: "Wie oft herum?", text: `Gesucht ist das ${um === 2 ? "Doppelte" : "Dreifache"}. Die Bahn muss sich also ${zahlwort(um)}mal in dieselbe Richtung drehen${wer === "Rot" ? ", und zwar links herum, denn dann ist Rot außen" : ", und zwar rechts herum, denn dann ist Blau außen"}.` },
      { titel: "Schleifen", text: `Statt abzubiegen, fährt man geradeaus weiter und macht eine kleine Schleife zurück über die eigene Bahn. Jede solche Schleife bringt einen Kreis dazu und kostet eine Brücke. Hier ${um === 2 ? "reicht eine" : "reichen zwei"}.` },
    ],
    ueberraschung: ["Auf jeder Bahn ohne Brücke fährt das äußere Auto 62,8 cm weiter.", "Selbst auf einer Bahn rund um die Erde wäre die äußere Spur nur 62,8 cm länger.", "Ob die Kurven eng oder weit sind, ist egal. Es zählt nur, wie oft sich das Auto im Kreis dreht."][level - 1],
  });
}

export const kreisSeil = raetselBlock("knobel-kreis-seil", erzeuge);
