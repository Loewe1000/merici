// knobel-rundungsfalle: Die ungenaue Waage. Sie rundet jede Summe auf Zehntel, gesucht sind genaue Gewichte zu allen Anzeigen. Rechnung in Hundertsteln.
import { knobelAufgabe, type StandVon, type ZahlenBrett } from "@schule/luecken/src/content/knobel";
import { STEINE, wiegungenVon, zehntelText, zeigtAn } from "@schule/luecken/src/content/knobel/form-steinwaage";
import type { Level, Rng } from "../../types";
import { aufzaehlung } from "../knobel-k5-raetsel/suche-c";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** Nur die Musterlösung in Hundertsteln; k bzw. w = zwei Kugeln bzw. zwei Würfel auf dem Zettel. Alle Anzeigen folgen daraus. */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => ({ muster: e.split(/[,kw]/).filter(Boolean).map(Number), paar: e.includes("w") ? 1 : 0 }));
const ZWEI = liste(`64w41 64w31 62k33 58k26 68k26 45w39 18k36 38k16 62k23 28k16 58k66 62k53 74w21 34w41 64w71 35w19 25w19 54w21 48k46 44w31 72k73 15w39 28k36 55w39 54w51 22k43 34w21
  38k56 28k56 72k63 22k53 54w41 32k73 34w71 72k33 24w71 25w59 22k23 38k46 45w69 42k23 15w69 48k56 35w29 62k63 65w29 35w59 65w49`);
const DREI = liste(`38,58,38 42,72,34 48,25,58 48,38,28 18,48,25 18,48,18 62,22,62 22,42,64 42,52,42 38,48,55 42,42,72 62,52,62 55,68,28 62,72,42 58,25,58 55,48,38 42,52,72 52,22,22
  68,58,38 24,52,72 62,34,22 38,18,18 18,15,68 38,38,55 62,32,42 44,52,52 18,48,55 18,18,38 58,38,38 58,28,18 44,42,32 52,74,72 42,62,54 35,58,38 34,62,42 62,54,22
  72,24,52 42,62,62 32,32,32 28,25,38 32,22,62 62,32,64 68,68,68 48,68,18 68,48,18 35,68,28 72,62,72 58,68,68`);
const OHNE = liste(`48,38,57 18,58,37 18,38,57 32,61,52 18,28,67 48,38,27 18,28,47 68,28,57 68,18,47 68,58,17 58,48,67 68,18,27 38,58,67 28,68,37 62,11,32 68,38,57 38,18,27 32,51,12
  38,68,47 18,58,27 52,61,32 42,51,62 58,28,17 62,21,32 38,28,17 32,51,62 38,28,67 32,51,42 22,51,62 12,51,42 22,61,12 42,31,62 68,58,27 58,18,27 18,48,57 12,61,32
  52,61,22 62,31,22 12,31,22 12,51,32 22,41,52 62,51,42 42,61,32 22,61,32 62,41,12`);

const kg = (h: number): string => `${Math.floor(h / 100)},${String(h % 100).padStart(2, "0")}`;
const DER = ["die Kugel", "der Würfel", "der Kegel"], DOPPELT = ["Zwei Kugeln", "Zwei Würfel"], PAARE = [[1, 1, 0], [0, 1, 1], [1, 0, 1]], ALLE = [1, 1, 1];
const stand = (g: readonly number[]): StandVon<ZahlenBrett> => ({ art: "zahlen", texte: g.map(kg) });

function erzeuge(level: Level, rng: Rng): Draft {
  const { muster, paar } = pick(rng, level === 1 ? ZWEI : level === 2 ? DREI : OHNE), einzeln = muster.map((g) => zeigtAn([1], [g]));
  const wiegungen = level === 1 ? [[1, 1], paar ? [0, 2] : [2, 0]] : [...PAARE, ALLE], anzeige = wiegungen.map((w) => zeigtAn(w, muster));
  const brett: ZahlenBrett = {
    art: "zahlen", form: "steinwaage", steinwaage: { ...(level < 3 ? { allein: einzeln } : {}), wiegungen, anzeige },
    felder: muster.map((_, i) => ({ name: STEINE[i].toLowerCase(), titel: STEINE[i], komma: 2, vorn: "0,", von: 0.01, bis: 0.99 })), start: level < 3 ? einzeln.map((z) => kg(z * 10)) : muster.map(() => "0,50"),
  };
  // alle Lösungen: Stein für Stein, eine Wiegung zählt, sobald alle ihre Steine feststehen
  const zeilen = wiegungenVon(brett), letzter = (w: readonly number[]) => w.reduce((a, n, i) => (n ? i : a), 0);
  let loesungen: number[][] = [[]];
  muster.forEach((_, i) => {
    const jetzt = zeilen.filter((z) => letzter(z.steine) === i), von = level < 3 ? einzeln[i] * 10 - 5 : 1, bis = level < 3 ? einzeln[i] * 10 + 4 : 99;
    loesungen = loesungen.flatMap((l) => { const out: number[][] = []; for (let g = von; g <= bis; g++) { const neu = [...l, g]; if (jetzt.every((z) => zeigtAn(z.steine.slice(0, i + 1), neu) === z.soll)) out.push(neu); } return out; });
  });
  const summe = (w: readonly number[]) => w.reduce((s, n, i) => s + n * einzeln[i], 0), ab = wiegungen.map((w, i) => anzeige[i] - summe(w)), hoch = level === 3 ? anzeige[0] + anzeige[1] + anzeige[2] < 2 * anzeige[3] === false : ab.some((x) => x > 0);
  const auffaellig = level === 2 ? [0, 1, 2].filter((i) => ab[i] !== 0) : [], gemeinsam = [0, 1, 2].find((i) => auffaellig.length === 2 && auffaellig.every((p) => PAARE[p][i])) ?? 0, alleDrei = level === 2 && !auffaellig.length;
  const wiegt = (i: number, g: readonly number[]) => `wiegt ${DER[i]} ${kg(g[i])} kg`, verrat = (g: readonly number[]): string => `Bei einer Lösung ${level === 3 ? `${wiegt(0, g)} und ${DER[1]} ${kg(g[1])} kg` : wiegt(gemeinsam, g)}.`;
  const rechnung = wiegungen.map((w) => { const teile = w.flatMap((n, i) => Array.from({ length: n }, () => muster[i])); return `${teile.map(kg).join(" + ")} = ${kg(teile.reduce((a, b) => a + b, 0))}`; });
  const ungefaehr = [anzeige[3] - anzeige[1], anzeige[3] - anzeige[2], anzeige[3] - anzeige[0]];
  const grenze = (z: number, oben: boolean) => z * 10 + (oben ? 4 : -5);
  return knobelAufgabe({
    brett, loesung: stand(muster), regeln: [{ r: "steinwaage.anzeigen" }], formeln: true, ablauf: { dauer: level === 2 ? 4 : 3 },
    frage: level === 1 ? "Finde Gewichte für Kugel und Würfel, bei denen alle Anzeigen stimmen. Die Waage zeigt nur Zehntel an."
      : level === 2 ? "Finde Gewichte für die drei Steine, bei denen alle Anzeigen stimmen. Die Waage zeigt nur Zehntel an."
        : "Kein Stein lag allein auf der Waage. Finde Gewichte für die drei Steine, bei denen alle vier Anzeigen stimmen.",
    regelzeile: "Die Waage rundet das genaue Gewicht auf eine Stelle nach dem Komma.",
    tipps: [
      ...(level === 1 ? [`Welche Gewichte zeigt die Waage als ${zehntelText(einzeln[0])} an? Schreib das kleinste und das größte auf.`, `Beide zusammen zeigen ${hoch ? "mehr" : "weniger"} als die Summe, ${DOPPELT[paar].toLowerCase().replace(/kugeln|würfel/, (x) => x[0].toUpperCase() + x.slice(1))} nicht. Welcher Stein darf stärker abweichen?`] as const
        : alleDrei ? [`Je zwei Steine passen zur Summe. Erst alle drei zeigen ${hoch ? "mehr" : "weniger"}.`, `Mach alle drei Steine ein wenig ${hoch ? "schwerer" : "leichter"} als angezeigt, aber keinen zu stark.`] as const
          : level === 2 ? ["Bei welchen zwei Steinen passt die Anzeige nicht zur Summe?", `Ein Stein kommt in beiden auffälligen Paaren vor. Er ist fast so ${hoch ? "schwer" : "leicht"}, wie seine Anzeige erlaubt.`] as const
            : ["Alle drei zusammen, davon zwei weg: Was bleibt übrig?", "Bestimme so ungefähr jeden Stein. Verändere dann um wenige Hundertstel."] as const),
      verrat(muster),
    ],
    tippJeLoesung: loesungen.map((l) => ({ loesung: stand(l), tipp: verrat(l) })),
    weg: level === 1
      ? [
        { titel: "Beide zusammen", text: `Sie ${hoch ? "müssen mindestens" : "dürfen höchstens"} ${kg(grenze(anzeige[0], !hoch))} kg wiegen. Also sind beide etwas ${hoch ? "schwerer" : "leichter"} als angezeigt.` },
        { titel: DOPPELT[paar], text: `Sie ${hoch ? "dürfen höchstens" : "müssen mindestens"} ${kg(grenze(anzeige[1], hoch))} kg wiegen. Also wiegt ${DER[paar]} ${hoch ? "höchstens" : "mindestens"} ${kg(hoch ? Math.floor(grenze(anzeige[1], true) / 2) : Math.ceil(grenze(anzeige[1], false) / 2))} kg.` },
        { titel: "Eine Lösung", text: `${aufzaehlung(muster.map((g) => `${kg(g)} kg`))} passen zu allen Anzeigen.`, rechnung },
      ]
      : level === 2
        ? [
          alleDrei ? { titel: "Kleine Reste", text: hoch ? "Alle drei zusammen müssen mindestens 0,05 kg schwerer sein als angezeigt. Das teilen sich drei Steine." : "Alle drei zusammen müssen mindestens 0,06 kg leichter sein als angezeigt. Das teilen sich drei Steine." } : { titel: "Der gemeinsame Stein", text: `${DER[gemeinsam][0].toUpperCase()}${DER[gemeinsam].slice(1)} steckt in beiden auffälligen Paaren und ist fast so ${hoch ? "schwer" : "leicht"}, wie die Anzeige erlaubt.` },
          { titel: alleDrei ? "Je zwei" : "Die anderen beiden", text: alleDrei ? `Je zwei dürfen zusammen höchstens ${hoch ? "0,04 kg schwerer" : "0,05 kg leichter"} sein. Also bekommt jeder Stein nur ein wenig.` : "Sie weichen nur wenig von ihrer Anzeige ab, sonst stimmt ihr eigenes Paar nicht." },
          { titel: "Eine Lösung", text: `${aufzaehlung(muster.map((g) => `${kg(g)} kg`))} passen zu allen Anzeigen.`, rechnung },
        ]
        : [
          { titel: "Ungefähr", text: "Alle drei minus ein Paar ergibt ungefähr den dritten Stein, der Reihe nach Kegel, Kugel und Würfel:", rechnung: [2, 0, 1].map((i) => { const p = [1, 2, 0][i]; return `${zehntelText(anzeige[3])} − ${zehntelText(anzeige[p])} = ${zehntelText(ungefaehr[i])}`; }) },
          { titel: "Anpassen", text: hoch ? "Damit wären die Paare zu leicht. Also sind alle etwas schwerer, zusammen aber nicht zu viel." : "Damit wären die Paare zu schwer. Also sind alle etwas leichter, zusammen aber nicht zu viel." },
          { titel: "Eine Lösung", text: `${aufzaehlung(muster.map((g) => `${kg(g)} kg`))} passen zu allen Anzeigen.`, rechnung },
        ],
    ueberraschung: alleDrei ? "Zu zweit stimmt die Summe, zu dritt nicht: Kleine Reste sammeln sich an." : level === 3 ? "In den drei Paaren kommt jeder Stein zweimal vor. Trotzdem ergeben die Anzeigen nicht das Doppelte." : "Die Waage ist nicht kaputt. Sie rundet erst das Ergebnis, nicht jeden Stein.",
  });
}

export const ungenaueWaage = raetselBlock("knobel-rundungsfalle", erzeuge);
