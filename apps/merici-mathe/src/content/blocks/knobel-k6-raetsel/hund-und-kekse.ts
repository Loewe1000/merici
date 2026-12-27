// knobel-plaetzchen: Der Hund und die Kekse. Jedes Kind gibt erst dem Hund etwas ab und nimmt dann einen Bruchteil vom Rest. Wie viele waren es?
import { knobelAufgabe, type StandVon, type ZahlenBrett } from "@schule/luecken/src/content/knobel";
import { keksKette, teilName, type DoseAngabe } from "@schule/luecken/src/content/knobel/form-dose";
import type { Level, Rng } from "../../types";
import { aufzaehlung } from "../knobel-k5-raetsel/suche-c";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „1:2,5@40“: ein Keks für den Hund, erst die Hälfte, dann ein Fünftel, gesucht im Bereich 40 bis 70 */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => { const [hund, teile, ab] = e.split(/[:@]/); return { hund: +hund, teile: teile.split(",").map(Number), ab: Number(ab ?? 0) }; });
const ZWEI = liste(`3:4,2@40 3:5,5@50 1:5,5@40 1:4,4@50 2:3,5@50 1:2,5@40 2:5,5@40 2:3,5@60 2:5,5@50 3:5,5@40 2:4,4@50 3:3,5@50 1:4,5@50 2:4,5@50 2:5,5@60 3:5,3@50 1:3,3@30 1:2,5@60
  1:5,3@40 1:3,5@60 2:2,5@50 1:3,5@30 2:2,5@40 3:3,3@40 1:2,4@60 1:4,5@60 2:4,4@60 1:4,2@30 3:3,3@60 2:5,3@60 3:3,5@40 3:4,5@40 2:5,3@40 3:5,5@30 3:5,3@60 2:2,5@60
  3:4,4@50 3:4,4@30 3:2,5@30 2:4,5@30 2:4,5@60 1:5,3@50 3:3,5@30 3:3,3@50 2:5,3@50`);
const DREI = liste(`1:2,2,4 1:2,2,5 1:2,4,4 1:2,5,5 1:3,3,3 1:3,5,5 1:4,2,4 1:4,2,5 1:4,4,2 1:4,4,4 1:4,5,5 1:5,3,5 1:5,5,3 2:2,2,2 2:2,2,3 2:2,2,4 2:2,2,5 2:2,3,3 2:2,3,4 2:2,3,5
  2:2,4,2 2:2,4,4 2:2,4,5 2:2,5,3 2:2,5,5 2:3,2,4 2:3,2,5 2:3,3,3 2:3,3,5 2:3,4,5 2:3,5,5 2:4,2,2 2:4,2,4 2:4,2,5 2:4,4,2 2:4,4,4 2:4,4,5 2:4,5,5 2:5,2,5 2:5,3,3
  2:5,3,5`);
const MORGEN = liste(`1:2,2,3 1:2,2,5 1:2,3,5 1:2,5,3 1:2,5,5 1:3,3,5 1:3,5,3 1:3,5,5 1:4,2,5 1:4,4,4 1:4,5,3 1:5,3,5 1:5,5,3 1:5,5,5 2:2,2,3 2:2,2,5 2:2,3,3 2:2,3,5 2:2,5,3 2:2,5,5
  2:3,2,5 2:3,3,3 2:3,3,5 2:3,5,3 2:3,5,5 2:4,2,4 2:4,2,5 2:4,4,4 2:4,5,5 2:5,2,5 2:5,3,2 2:5,3,3 2:5,3,5 2:5,5,3 2:5,5,5`);

/** alle passenden Anfangszahlen bis zu dieser Grenze */
export const passende = (d: DoseAngabe, bis: number): number[] => Array.from({ length: bis }, (_, i) => i + 1).filter((n) => !keksKette(n, d).grund);
const stand = (n: number): StandVon<ZahlenBrett> => ({ art: "zahlen", texte: [String(n)] });
const REST = ["", "", "die Hälfte", "zwei Drittel", "drei Viertel", "vier Fünftel"];

function erzeuge(level: Level, rng: Rng): Draft {
  const { hund, teile, ab } = pick(rng, level === 1 ? ZWEI : level === 2 ? DREI : MORGEN), dose: DoseAngabe = { hund, teile, ...(level === 3 ? { morgen: 3 } : {}) };
  const alle = passende(dose, 700), abstand = alle[1] - alle[0], loesungen = level === 1 ? alle.filter((n) => n >= ab && n <= ab + 30) : [alle[0]], muster = loesungen[0], kette = keksKette(muster, dose).staende, rest = kette[kette.length - 1];
  const verrat = (n: number): string => { const k = keksKette(n, dose).staende, r = k[k.length - 1]; return level === 1 ? `Bei ${loesungen.length > 1 ? "einer" : "der"} Lösung bleiben am Ende ${r} Kekse übrig.` : level === 2 ? `Am Ende ${r === 1 ? "bleibt 1 Keks" : `bleiben ${r} Kekse`} übrig.` : `Am Morgen sind ${r} Kekse übrig.`; };
  const letzter = teile[teile.length - 1], rueck = (n: number) => { const k = [...keksKette(n, dose).staende].reverse(); return k.slice(1).map((x, i) => (i % 2 ? `${k[i]} + ${hund} = ${x}` : `${k[i]}${teile[teile.length - 1 - i / 2] === 2 ? "" : ` : ${teile[teile.length - 1 - i / 2] - 1}`} · ${teile[teile.length - 1 - i / 2]} = ${x}`)); };
  const reste = [1, 2, 3].map((k) => k * (letzter - 1)), kleinste = keksKette(alle[0], dose).staende, K = (n: number) => (n === 1 ? "1 Keks" : `${n} Keksen`), erster = level === 3 && letzter !== 4 ? 3 * (letzter - 1) : letzter - 1;
  return knobelAufgabe({
    brett: { art: "zahlen", form: "dose", dose, felder: [{ name: "n", titel: "Kekse in der Dose", stellen: 3, von: 1, bis: 999 }] }, loesung: stand(muster), ablauf: { dauer: level === 1 ? 3 : 4 }, formeln: true,
    regeln: [{ r: "dose.gehtAuf" }, level === 1 ? { r: "dose.bereich", von: ab, bis: ab + 30 } : { r: "bestes", wert: { m: "dose.anfang" }, richtung: "klein", ziel: muster, name: "Die Zahl der Kekse", satz: "Alles geht auf. Es geht mit weniger Keksen." }],
    frage: level === 1 ? `In der Dose lagen ${ab} bis ${ab + 30} Kekse. Zwei Kinder kommen nacheinander, kein Keks zerbricht. Wie viele können es gewesen sein?`
      : level === 2 ? "Drei Kinder kommen nacheinander an die Dose, kein Keks zerbricht. Wie viele Kekse waren es mindestens?"
        : "Drei Kinder kommen nachts an die Dose, eins nach dem anderen. Am Morgen teilen sie den Rest gerecht. Kein Keks zerbricht. Wie viele waren es mindestens?",
    regelzeile: `Jedes Kind gibt erst dem Hund ${hund === 1 ? "einen Keks" : `${hund} Kekse`}, dann nimmt es seinen Teil vom Rest. Am Ende ist noch etwas da.`,
    verlauf: { titel: "Deine Versuche", hoechstens: 4, zeile: { m: "dose.zeile" }, erst: "geprueft" },
    tipps: [
      ...(level === 1 ? ["Suche erst irgendeine Zahl, die aufgeht, auch eine kleine.", "Fang hinten an: Wie viele Kekse können nach dem zweiten Kind übrig sein? Rechne zurück."] as const
        : level === 2 ? ["Wie viele Kekse können nach dem dritten Kind übrig sein?", "Rechne von dort zurück. Geht es nicht auf, nimm den nächsten Rest."] as const
          : ["Welche Bedingungen gelten für den Rest am Morgen?", "Der Rest ist durch 3 teilbar und passt zum letzten Kind. Rechne von mehreren solchen Resten zurück."] as const),
      verrat(muster),
    ],
    ...(loesungen.length > 1 ? { tippJeLoesung: loesungen.map((n) => ({ loesung: stand(n), tipp: verrat(n) })) } : {}),
    weg: [
      { titel: "Vom Ende her", text: `Nimmt das letzte Kind ${teilName(letzter)}, bleiben ${REST[letzter]} übrig. ${level === 3 ? `Der Rest ist also durch ${letzter - 1 === 1 || letzter === 4 ? "3" : `${letzter - 1} und durch 3`} teilbar.` : `Das können ${aufzaehlung(reste)} Kekse sein und so weiter.`}` },
      ...(level === 1
        ? [{ titel: "Die kleinste Zahl", text: `Mit ${K(kleinste[kleinste.length - 1])} am Ende geht es zurück bis ${alle[0]}:`, rechnung: rueck(alle[0]) }, { titel: "In den Bereich", text: `Die nächsten passenden Zahlen liegen immer ${abstand} weiter. ${loesungen.length === 1 ? `Im Bereich liegt nur ${muster}` : `Im Bereich liegen ${aufzaehlung(loesungen)}`}.` }]
        : [{ titel: "Zurückrechnen", text: `${rest === erster ? "Schon der kleinste Rest passt" : "Kleinere Reste gehen unterwegs nicht auf"}. Mit ${K(rest)} klappt es:`, rechnung: rueck(muster) }]),
      ...(level === 1 ? [] : [{ titel: "Antwort", text: `Es waren mindestens ${muster} Kekse.` }]),
    ],
    ueberraschung: `Passende Zahlen kommen regelmäßig: Die nächste ist hier immer um ${abstand} größer.`,
  });
}

export const hundUndKekse = raetselBlock("knobel-plaetzchen", erzeuge);
