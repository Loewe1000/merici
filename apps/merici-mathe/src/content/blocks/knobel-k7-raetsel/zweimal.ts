// knobel-kong-zweimal: Fast ein Zwilling. Zwei Seiten und ein Winkel gleich, und doch nicht deckungsgleich.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import type { SetzenBrett } from "@schule/luecken/src/content/knobel/art-setzen";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { BRETT, ort, punkte } from "./gitterpunkte";

/**
 * Stufe 1: A, B, C und eine Lösung für B, dann die Ecke, um die geschwenkt wird, die Ecke mit dem gemeinsamen Winkel, die Koordinate für Tipp 3.
 * Stufe 2: das blaue Dreieck, P, Q, eine Lösung für R, Koordinate für Tipp 3. Stufe 3: A, C, eine Lösung für B und D, Ecke des Strahls.
 */
const RAETSEL: Record<Level, string> = {
  1: `34555053ACx 82322012CAx 70517362ACx 56233112CAy 6436a696ACy 74a23242ACy 62552575ACx 90204160CAx 67273147CAx 5652a150CAy a5875396CAy 14015645ACx
    30549072ACy 8186a482CAy 6265a192ACx 21250627CAy 22448266CAy 77739475CAy 61404342ACy 73553264CAx 27210223CAx 36315335CAx 16567396CAx 45144132ACx
    6536a696ACy 77225255CAx 04216532ACx 80539571CAx 81514631CAx 94773366ACx`,
  2: `350221726684y 265641507560x 351116a26090x 164456649676x 340220736784x 2451119397a6y 064414a28681x 521002618582x 155323965462x 055537967374x
    141150a59194x 140030507464y 320050616693y 065703569141x 422124669687x 13272096a2a3y 065634656093y 170310a36474x 070321967030x 033136825572y
    254641537774x 364321a55461y 060327a26052x 144137516723y 3306279581a3y 052335959283y 373354a47696x 472621945786y 003205a05072x 355752936575y`,
  3: `45776585A 05634585A 05525456C 17341513A 45a66626C 20432224A 41944345A 23707274C 12951416A 22544262A 12715292A 31955515C 11949290C 30945414C 54827494A
    469273a0A 67805326C 23623445A 11857667C 57905214C 47523416C 65718293C 44937557C 61765432C 62a37180A 31566574C 30556473C 53a77441C 058456a7A 06743360A`,
};
const NUR_MASSE = "Es zählen nur die Maße, nicht die Lage.";

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, RAETSEL[level].split(/\s+/)), zeichen = level === 1 ? 8 : level === 2 ? 12 : 8, p = punkte(eintrag.slice(0, zeichen)), rest = eintrag.slice(zeichen);
  const grund = { formeln: true, ablauf: { dauer: 3.6 } } as const;
  if (level === 3) {
    const [a, c, b, d] = p, vonA = rest === "A", andere = vonA ? "C" : "A";
    return knobelAufgabe({
      ...grund, frage: "Setze B und D. Im Dreieck ADC sollen zwei Seiten und ein Winkel so groß sein wie im Dreieck ABC. Trotzdem soll ADC den doppelten Flächeninhalt haben.", regelzeile: `${NUR_MASSE} Die Seite AC gehört zu beiden.`,
      brett: { ...BRETT, zeigt: "zwilling", fest: [{ bei: a, name: "A" }, { bei: c, name: "C" }], setze: [{ name: "B" }, { name: "D" }], dreiecke: [["A", "B", "C"], ["A", "D", "C"]] } satisfies SetzenBrett,
      loesung: { art: "setzen", punkte: [b, d] }, regeln: [{ r: "setzen.zwilling", doppelt: true }],
      tipps: [
        "Eine Seite ist schon gemeinsam. Welcher Winkel und welche zweite Seite könnten es auch sein?",
        `Setze B und D auf einen Strahl von ${rest} aus, D doppelt so weit weg wie B. Drehe den Strahl, bis beide gleich weit von ${andere} weg sind.`,
        `Bei einer Lösung liegt B bei ${ort(b)}.`,
      ],
      weg: [
        { titel: "Den Winkel sichern", text: `B und D liegen auf einer Linie, die bei ${rest} beginnt. Dann ist der Winkel bei ${rest} in beiden Dreiecken derselbe.` },
        { titel: "Doppelt so groß", text: `D ist doppelt so weit von ${rest} weg wie B. Damit ist auch die Fläche doppelt so groß.` },
        { titel: "Die zweite Seite", text: `${andere} muss gleich weit von B und D weg sein. ${andere} liegt also auf der Mittelsenkrechten von BD. Das passt zum Beispiel für B${ort(b)} und D${ort(d)}.` },
      ],
      ueberraschung: "Zwei Seiten und ein Winkel stimmen überein, und trotzdem ist ein Dreieck doppelt so groß.",
    });
  }
  const x = rest.at(-1) === "x", loesung = p.at(-1)!, wert = `die ${x ? "x" : "y"}-Koordinate ${loesung[x ? 0 : 1]}`;
  if (level === 1) {
    const [a, b, c] = p, [um, winkel] = rest;
    return knobelAufgabe({
      ...grund, frage: "Versetze die Ecke B. Zwei Seiten und ein Winkel sollen so groß sein wie im blauen Dreieck. Deckungsgleich darf es trotzdem nicht sein.", regelzeile: NUR_MASSE,
      brett: { ...BRETT, zeigt: "zwilling", fest: [{ bei: a, name: "A" }, { bei: c, name: "C" }], setze: [{ name: "B", start: b }], dreiecke: [[a, b, c], ["A", "B", "C"]] } satisfies SetzenBrett,
      loesung: { art: "setzen", punkte: [loesung] }, regeln: [{ r: "setzen.zwilling" }],
      tipps: [
        "Gespiegelt ist es wieder deckungsgleich. Welche Seite kannst du schwenken, ohne ihre Länge zu ändern?",
        `Der Winkel bei ${winkel} soll bleiben. Schwenke die Seite ${um}B um ${um}, bis B den Schenkel noch einmal trifft.`,
        `Bei einer Lösung hat die neue Ecke ${wert}.`,
      ],
      weg: [
        { titel: "Eine Seite ist schon da", text: "Die Seite AC gehört zu beiden Dreiecken." },
        { titel: "Den Winkel behalten", text: `Der Winkel bei ${winkel} bleibt gleich, wenn B auf der Linie von ${winkel} durch das alte B bleibt.` },
        { titel: "Die Seite schwenken", text: `Die Seite ${um}B bleibt gleich lang, wenn man sie um ${um} schwenkt. Sie trifft die Linie noch einmal bei ${ort(loesung)}.` },
      ],
      ueberraschung: "Zwei Seiten und der Winkel dazwischen legen ein Dreieck fest. Liegt der Winkel woanders, kann es ein zweites geben.",
    });
  }
  const [e, f, g, P, Q] = p;
  return knobelAufgabe({
    ...grund, frage: "Setze R. Im Dreieck PQR sollen zwei Seiten und ein Winkel so groß sein wie im blauen Dreieck. Deckungsgleich darf es trotzdem nicht sein.", regelzeile: NUR_MASSE,
    brett: { ...BRETT, zeigt: "zwilling", fest: [{ bei: P, name: "P" }, { bei: Q, name: "Q" }], setze: [{ name: "R" }], dreiecke: [[e, f, g], ["P", "Q", "R"]] } satisfies SetzenBrett,
    loesung: { art: "setzen", punkte: [loesung] }, regeln: [{ r: "setzen.zwilling" }],
    tipps: [
      "Zu welcher blauen Seite passt PQ? Zähle die Kästchen quer und hoch.",
      "Baue im Kopf erst den Zwilling auf PQ. Lass dann einen Winkel stehen und schwenke die Seite gegenüber.",
      `Bei einer Lösung hat R ${wert}.`,
    ],
    weg: [
      { titel: "Die passende Seite", text: "PQ ist genau so lang wie eine blaue Seite. Das sieht man an den Kästchen quer und hoch." },
      { titel: "Erst der Zwilling", text: "Auf PQ lässt sich das blaue Dreieck deckungsgleich nachbauen. Das ist noch nicht die Lösung, aber der Anfang." },
      { titel: "Dann schwenken", text: `Ein Winkel bleibt stehen, die Seite gegenüber schwenkt, bis sie den Schenkel ein zweites Mal trifft. Eine Lösung ist R${ort(loesung)}.` },
    ],
    ueberraschung: "Liegt der Winkel der längeren der beiden Seiten gegenüber, gibt es kein zweites Dreieck. Dann sind alle deckungsgleich.",
  });
}

export const zweimal = raetselBlock("knobel-kong-zweimal", erzeuge);
