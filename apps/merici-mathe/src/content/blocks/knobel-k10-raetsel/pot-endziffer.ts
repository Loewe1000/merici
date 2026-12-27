// knobel-pot-endziffer: Abgerissen. Von einer Potenz sind nur die letzten Ziffern übrig (Stufe 2: Anfang und Ende), gesucht ist die Grundzahl.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { abrissPasst, endeVon, type AbrissAngabe, potenz, potenzZeile, ziffernDer } from "@schule/luecken/src/content/knobel/form-abriss";
import type { Level, Rng } from "../../types";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { type Draft, pick, raetselBlock, retry } from "../util-knobel5";

/** Stufe 1: Hochzahl und Ende. Ohne Enden bequemer kleiner Quadrate und ohne Enden, die selbst Lösung sind */
const ENDEN = "2:21 2:24 2:29 2:41 2:44 2:56 2:61 2:69 2:84 2:89 2:96 3:28 3:32 3:36 3:44 3:48 3:52 3:56 3:68 3:72 3:84 3:88 3:92 3:96 3:13 3:37 3:57 3:87 3:63".split(" ");
/** Stufe 3: alle Enden mit einer oder zwei Lösungen, die nicht selbst Lösung sind */
const SELBST = "83 84 09 87 03 24 79 07 73 04 69 17 33 64 39 37 63 44 29 47 53 59 67 13 19 77 23 97".split(" ");
const bereich = (von: number, bis: number) => Array.from({ length: bis - von + 1 }, (_, i) => von + i);
const alleZu = (a: AbrissAngabe, von: number, bis: number) => bereich(von, bis).filter((n) => abrissPasst(a, n));
const oder = (l: readonly (string | number)[], wort = "oder") => (l.length > 1 ? `${l.slice(0, -1).join(", ")} ${wort} ${l.at(-1)}` : String(l[0]));
const einmal = <T>(l: readonly T[]) => [...new Set(l)];
/** „177, 381, 382“ oder „820 bis 824“ */
const laeufe = (l: readonly number[]): string[] => { const out: number[][] = []; for (const n of l) { const da = out.at(-1); if (da && da.at(-1) === n - 1) da.push(n); else out.push([n]); } return out.flatMap((r) => (r.length > 2 ? [`${r[0]} bis ${r.at(-1)}`] : r.map(String))); };

function erzeuge(level: Level, rng: Rng): Draft {
  let a: AbrissAngabe, alle: number[], n: number;
  if (level === 2) [a, alle, n] = retry(() => {
    // dreistellige Zahl hoch 3; das Ende soll nicht schon das Ende der Zahl sein und keine 0 oder 5 am Schluss haben
    const zahl = 102 + Math.floor(rng() * 898), z = String(zahl ** 3), angabe = { hoch: 3 as const, anfang: z.slice(0, 2), ende: z.slice(-2) }, da = alleZu(angabe, 100, 999);
    return zahl % 5 && z.slice(-2) !== String(zahl).slice(-2) && da.length <= 2 ? [angabe, da, zahl] as const : null;
  }) as [AbrissAngabe, number[], number];
  else { const [hoch, ende] = level === 1 ? pick(rng, ENDEN).split(":") : ["", pick(rng, SELBST)]; a = { hoch: level === 1 ? (Number(hoch) as 2 | 3) : "selbst", ende }; alle = alleZu(a, 10, 99); n = pick(rng, alle); }
  const stand = (z: number) => ({ art: "zahlen" as const, texte: [String(z)] }), stellen = level === 2 ? 3 : 2;
  const basis = {
    brett: { art: "zahlen" as const, form: "abriss" as const, abriss: a, felder: [{ name: "n", titel: "Deine Zahl", stellen, von: 10 ** (stellen - 1), bis: 10 ** stellen - 1 }] },
    regeln: [{ r: "abriss.passt" }], formeln: true, ablauf: { dauer: 2.4 }, loesung: stand(n),
    verlauf: { titel: "Geprüft", hoechstens: 12, zeile: { m: "abriss.zeile" }, erst: "geprueft" as const },
  };
  if (level === 1) {
    const letzte = einmal(alle.map((z) => z % 10)).sort((x, y) => x - y);
    return knobelAufgabe({
      ...basis,
      frage: `Vom Zettel ist nur das Ende übrig: …\u202f${a.ende}. Hier stand eine zweistellige Zahl hoch ${a.hoch}. Welche könnte es sein?`,
      regelzeile: "Nach dem Prüfen siehst du die ganze Potenz deiner Zahl.",
      tipps: [a.hoch === 2 ? "Schreib auf, womit die Quadratzahlen von 1² bis 9² enden. Welche Ziffern kommen infrage?" : "Ändere nur die vorderste Ziffer deiner Zahl. Was bleibt am Ende der Potenz gleich?", "Nimm dir nur die letzte Ziffer vor. Erst wenn sie stimmt, kommt die Ziffer davor dran.", `Die letzte Ziffer deiner Zahl ist ${oder(letzte)}.`],
      weg: [
        { titel: "Von hinten", text: "Für das Ende einer Potenz zählt nur das Ende der Zahl. Also sucht man von hinten, Ziffer für Ziffer." },
        { titel: "Letzte Ziffer", text: `Auf ${a.ende[1]} endet die Potenz nur, wenn die Zahl auf ${oder(letzte)} endet.` },
        { titel: "Ziffer davor", text: `Mit der Ziffer davor bleiben übrig: ${oder(alle)}.` },
        { titel: "Zum Beispiel", text: "Das Ende passt", rechnung: [potenzZeile(a, n)] },
      ],
      ueberraschungen: [{ text: `Auch 1{1} und 50{1} enden hoch ${a.hoch} auf ${a.ende}. Alles, was weiter vorn steht, ist dem Ende egal.`, werte: [{ m: "abriss.zahl" }] }],
    });
  }
  if (level === 2) {
    const enden = einmal(alleZu({ hoch: 3, ende: a.ende }, 100, 199).map((z) => String(z).slice(-2))), vorn = bereich(100, 999).filter((z) => String(z ** 3).startsWith(a.anfang!)), t = tippDrei(alle, n, stand, (z) => `Die Zahl endet auf ${String(z).slice(-2)}.`, (z) => `Bei einer Lösung endet die Zahl auf ${String(z).slice(-2)}.`);
    return knobelAufgabe({
      ...basis, ...t.mehr,
      frage: `Auf dem Zettel stand eine dreistellige Zahl hoch 3. In der Mitte ist er verbrannt: ${a.anfang} … ${a.ende}. Welche Zahl könnte es sein?`,
      regelzeile: "Niemand weiß, wie viele Ziffern in der Mitte fehlen.",
      tipps: ["Das Ende der Potenz verrät etwas über deine Zahl, der Anfang auch. Mit welchem Stück kommst du weiter?", "Zwei Zahlen, die gleich aufhören, haben auch Potenzen, die gleich aufhören. Und die ganze Potenz kann sieben, acht oder neun Stellen haben.", t.tipp],
      weg: [
        { titel: "Von hinten", text: `Ziffer für Ziffer. Auf ${a.ende} führen nur Zahlen, die so enden: ${oder(enden)}.` },
        { titel: "Von vorn", text: `Mit ${a.anfang} beginnt die Potenz nur bei diesen Zahlen: ${oder(laeufe(vorn))}.` },
        { titel: "Zusammen", text: "Beides passt", rechnung: alle.map((z) => potenzZeile(a, z)) },
      ],
      ueberraschung: "Vorn und hinten hatten nichts miteinander zu tun. Erst zusammen haben sie die Zahl verraten.",
    });
  }
  const reihe = bereich(10, 99).filter((z) => ziffernDer(a, z)[1] === a.ende[1]), t = tippDrei(alle, n, stand, (z) => `Die Zahl selbst endet auf ${z % 10}.`, (z) => `Bei einer Lösung endet die Zahl selbst auf ${z % 10}.`);
  return knobelAufgabe({
    ...basis, ...t.mehr,
    frage: `Vom Zettel ist nur das Ende übrig: …\u202f${a.ende}. Hier stand eine zweistellige Zahl hoch sich selbst. Welche könnte es sein?`,
    regelzeile: "Hoch sich selbst heißt zum Beispiel 12¹². Nach dem Prüfen siehst du die letzten zwei Ziffern deiner Potenz.",
    tipps: ["Schreib die letzten Ziffern von 3, 3², 3³, 3⁴ und so weiter auf. Nach wie vielen Schritten geht es von vorn los?", "Kümmer dich zuerst nur um die letzte Ziffer der Potenz. Die Endziffer deiner Zahl legt fest, welche Ziffern vorkommen, die Hochzahl, welche davon an der Reihe ist.", t.tipp],
    weg: [
      { titel: "Es wiederholt sich", text: "Die letzte Ziffer einer Potenz hängt nur von der letzten Ziffer der Grundzahl ab, und sie wiederholt sich spätestens alle vier Schritte. Bei 3 zum Beispiel", rechnung: [bereich(1, 8).map((e) => endeVon(3, e, 1)).join(", ")] },
      { titel: "Letzte Ziffer", text: `Auf ${a.ende[1]} am Ende führen nur diese Zahlen: ${oder(reihe, "und")}.` },
      { titel: "Probieren", text: `Von diesen probiert man eine nach der anderen. Es passt ${oder(alle.map((z) => potenz(a, z)))}.` },
    ],
    ueberraschungen: [{ text: "Die ganze Potenz hätte {1} Stellen. Für ihr Ende musstest du sie nie ausrechnen.", werte: [{ m: "abriss.stellen" }] }],
  });
}
export const potEndziffer = raetselBlock("knobel-pot-endziffer", erzeuge);
