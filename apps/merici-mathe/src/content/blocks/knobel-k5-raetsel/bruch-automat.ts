// knobel-dezimal-periode: Der Bruch-Automat. Einen Bruch einstellen, dessen Kommazahl hinten so aussieht wie gesucht.
import { automatBrett, dezimalText, dezimalzahl, einstellung, knobelAufgabe, liegtZwischen } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { gross, zahlwort, zehntel } from "./suche-c";

type Bruch = [number, number];
/** alle Brüche im Bereich, kleinster Nenner zuerst */
function brueche(bisNenner: number, von: string, bis: string, passt: (vor: string, periode: string) => boolean): Bruch[] {
  const out: Bruch[] = [];
  for (let n = 2; n <= bisNenner; n++) for (let z = 1; z <= 99; z++) { if (!liegtZwischen(z, n, von, bis)) continue; const d = dezimalzahl(z, n)!; if (passt(d.vor, d.periode)) out.push([z, n]); }
  return out;
}
const komma = ([z, n]: Bruch): string => dezimalText(dezimalzahl(z, n)!);
const b = ([z, n]: Bruch): string => `${z}/${n}`;

/** Zehntelstücke von 0 bis 2 mit 2 oder 3 Stellen, ohne die Bereiche, in denen ein Viertel reicht */
const BEREICHE = Array.from({ length: 20 }, (_, i) => i).flatMap((i) => [2, 3].filter((s) => !(s === 2 && [2, 7].includes(i % 10))).map((stellen) => ({ von: zehntel(i), bis: zehntel(i + 1), stellen })));
function hoertAuf(rng: Rng): Draft {
  const { von, bis, stellen } = pick(rng, BEREICHE), loesungen = brueche(40, von, bis, (vor, periode) => !periode && vor.length === stellen), muster = loesungen[0], zehner = 10 ** stellen, zahl = komma(muster);
  const oben = muster[0] * (zehner / muster[1]), tipp = ([, n]: Bruch) => `Mit dem Nenner ${n} geht es.`;
  return knobelAufgabe({
    ...automatBrett({ stellen, von, bis }), loesung: einstellung(...muster),
    frage: `Stelle einen Bruch ein, dessen Kommazahl zwischen ${von} und ${bis} liegt und genau ${zahlwort(stellen)} Stellen nach dem Komma hat. Der Nenner darf höchstens 40 sein.`,
    tipps: ["Stelle verschiedene Nenner ein. Bei welchen hört die Zahl auf, bei welchen nicht?", `Fang hinten an und denk dir eine passende Kommazahl aus. Schreib sie als Bruch mit dem Nenner ${fmt(zehner)} und kürze.`, tipp(muster)],
    weg: [
      { titel: "Nenner ausprobieren", text: "Bei Nennern wie 4, 8, 20 oder 25 hört die Zahl auf. Bei 3, 7 oder 9 hört sie nicht auf." },
      { titel: "Von hinten", text: `Nimm eine passende Kommazahl, zum Beispiel ${zahl}. Schreib sie als Bruch und kürze.`, rechnung: [`${zahl} = ${oben}/${zehner}`, `${oben}/${zehner} = ${b(muster)}`] },
    ],
    ueberraschung: "Schau dir 1/2, 1/4, 1/8 und 1/16 im Automaten an. Mit jedem Verdoppeln kommt eine Stelle dazu.", weiterspielen: true,
  });
}

/** 3 und 6 fehlen, weil 1/3 und 2/3 zu bekannt sind */
const ENDLOS = [1, 2, 4, 5, 7, 8].flatMap((ziffer) => [["0", "0,5"], ["0,5", "1"], ["1", "1,5"], ["1,5", "2"]].map(([von, bis]) => ({ ziffer: String(ziffer), von, bis })));
function eineZiffer(rng: Rng): Draft {
  const { ziffer, von, bis } = pick(rng, ENDLOS), loesungen = brueche(50, von, bis, (_, periode) => periode === ziffer), muster = loesungen[0];
  return knobelAufgabe({
    ...automatBrett({ gruppe: ziffer, von, bis }, { nenner: 50 }), loesung: einstellung(...muster),
    frage: `Stelle einen Bruch ein, bei dem irgendwann nur noch die ${ziffer} kommt, ohne Ende. Die Zahl soll zwischen ${von} und ${bis} liegen.`,
    tipps: ["Lass den Zähler auf 1 und verändere nur den Nenner. Bei welchen Nennern kommt am Ende immer dieselbe Ziffer?", "Besondere Nenner sind 9, 18, 36 und 45. Bleib bei einem davon und verändere den Zähler.", `Mit dem Nenner ${muster[1]} geht es.`],
    weg: [
      { titel: "Ein besonderer Nenner", text: `Der Automat zeigt bei 1/${muster[1]} die Zahl ${komma([1, muster[1]])} Hier wiederholt sich eine Ziffer.` },
      { titel: "Den Zähler verändern", text: `Bleib bei ${muster[1]} und mach den Zähler größer. Bei ${b(muster)} kommt ${komma(muster)} Hinten steht immer die ${ziffer}, und die Zahl liegt zwischen ${von} und ${bis}.` },
    ],
    ueberraschung: "Nur mit der Ziffer 9 klappt das nie. Eigentlich müsste 9/9 die Zahl 0,999… sein. 9/9 ist aber 1, und beides ist dieselbe Zahl.", weiterspielen: true,
  });
}

/** Zifferngruppen; mit Stern soll die Zahl zwischen 1 und 2 liegen */
const GRUPPEN = "29 47 48 23 27 46 13 14 16 34* 69* 28* 49* 13* 05 07 02 08 575 604 569 503 611 692 298 958 516 003 011 045".split(" ");
function imKreis(rng: Rng): Draft {
  const wahl = pick(rng, GRUPPEN), gruppe = wahl.replace("*", ""), zwischen = wahl.endsWith("*"), k = gruppe.length, neunen = 10 ** k - 1, eins: Bruch = [1, neunen], muster: Bruch = [Number(gruppe) + (zwischen ? neunen : 0), neunen];
  return knobelAufgabe({
    ...automatBrett({ gruppe, ...(zwischen ? { von: "1", bis: "2" } : {}) }, { zaehler: 999, nenner: 999, strahl: false }), loesung: einstellung(...muster),
    frage: `Stelle einen Bruch ein, bei dem irgendwann immer wieder ${gruppe} kommt, ohne Ende.${zwischen ? " Die Zahl soll zwischen 1 und 2 liegen." : ""}`,
    tipps: [`Bei der 9 wiederholt sich eine Ziffer. Welcher Nenner könnte für ${zahlwort(k)} Ziffern zuständig sein?`, "Probiere als Nenner Zahlen, in denen nur Neunen stehen. Fang mit dem Zähler 1 an.", `Der Nenner ${neunen} geht.${zwischen ? ` Der Zähler ist dann größer als ${neunen}.` : ""}`],
    weg: [
      { titel: "Lauter Neunen", text: `Bei 1/${neunen} zeigt der Automat ${komma(eins)} ${gross(zahlwort(k))} Ziffern laufen im Kreis.` },
      { titel: "Den Zähler einsetzen", text: `Mit ${Number(gruppe)} oben kommt ${komma([Number(gruppe), neunen])} ${zwischen ? `Für eine Zahl zwischen 1 und 2 kommt noch ein Ganzes dazu, also ${neunen} mehr im Zähler. ${b(muster)} ist ${komma(muster)}` : `Es kommt immer wieder ${gruppe}.`}` },
    ],
    ueberraschung: k === 2 ? "Stelle einmal 1/11 ein. Auch dort laufen zwei Ziffern im Kreis, denn 9 mal 11 ist 99." : "Stelle 1/27 ein und dann 1/37. Der eine Bruch zeigt immer wieder 037, der andere 027. Denn 27 mal 37 ist 999.", weiterspielen: true,
  });
}

export const bruchAutomat = raetselBlock("knobel-dezimal-periode", (level: Level, rng: Rng) => (level === 1 ? hoertAuf(rng) : level === 2 ? eineZiffer(rng) : imKreis(rng)));
