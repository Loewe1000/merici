/**
 * CK4 · S: „Welche Prüfziffer passt?“ (ck4-pruefziffer-waehlen). Eine Prüfziffer ist die letzte Ziffer einer Nummer und
 * hängt von den anderen Ziffern ab. Verträgt sich eine Nummer nicht mit ihrer Prüfziffer, hat sich jemand vertippt.
 * Kodierung, keine Verschlüsselung: Das Verfahren steht offen im Auftrag, jeder kann es nachrechnen.
 *
 * Zwei Verfahren, beide einfach (nur Addieren):
 * - "quersumme": Die Prüfziffer ist die letzte Ziffer der Quersumme.
 * - "ergaenzen": Die Prüfziffer ergänzt die Quersumme bis zum nächsten Vielfachen von 10.
 * Jede falsche Option kennt ihren Denkfehler (eigener Hinweis, eigener Fehlercode, Stichworte in zusammenfassung.ts).
 */
import type { AufgabeS } from "./aufgaben";
import type { Katalogeintrag } from "./katalog";
import { zufall } from "./zufall";

export const PRUEFZIFFER_ID = "ck4-pruefziffer-waehlen";

type Verfahren = "quersumme" | "ergaenzen";

const summe = (ziffern: readonly number[]): number => ziffern.reduce((a, b) => a + b, 0);

/** Die Prüfziffer zu einer Quersumme */
const pruefziffer = (verfahren: Verfahren, quersumme: number): number =>
  verfahren === "quersumme" ? quersumme % 10 : (10 - (quersumme % 10)) % 10;

const RAHMEN = [
  "Nutrotto scannt eine Kiste im Lager.",
  "Nutrotto zieht einen Leihausweis durch den Leser der Bücherei.",
  "Nutrotto tippt die Nummer eines Pakets in den Computer.",
  "Nutrotto liest die Nummer von einer Eintrittskarte ab.",
] as const;

const schreibeSumme = (ziffern: readonly number[]): string => `${ziffern.join(" + ")} = ${summe(ziffern)}`;

export function ck4PruefzifferWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const verfahren: Verfahren = z.pick(["quersumme", "ergaenzen"] as const);
  const rahmen = z.pick(RAHMEN);

  for (;;) {
    const n = z.int(5, 6);
    const ziffern = Array.from({ length: n }, (_, i) => (i === 0 ? z.int(1, 9) : z.int(0, 9)));
    const s = summe(ziffern);
    const soll = pruefziffer(verfahren, s);
    // Die Ablenker müssen sich vom Soll unterscheiden: Bei "quersumme" ist die ganze Quersumme zweistellig,
    // bei "ergaenzen" ist die Einerstelle der Summe weder 0 noch 5 (sonst wäre sie schon die Lösung)
    if (verfahren === "quersumme" && s < 10) continue;
    if (verfahren === "ergaenzen" && (s % 10 === 0 || s % 10 === 5)) continue;

    // Ziffer vergessen: eine Ziffer (nicht 0) fehlt in der Summe
    const weg = z.pick(ziffern.map((d, i) => [d, i] as const).filter(([d]) => d !== 0));
    const vergessen = pruefziffer(verfahren, s - weg[0]);
    // Rechenfehler: die Summe ist um 1 bis 3 daneben (Übertrag oder Zählfehler)
    const abweichung = z.pick([-3, -2, -1, 1, 2, 3]);
    const falschGerechnet = pruefziffer(verfahren, s + abweichung);
    const dritte = verfahren === "quersumme" ? String(s) : String(s % 10);

    const texte = [String(soll), dritte, String(vergessen), String(falschGerechnet)];
    if (new Set(texte).size !== 4) continue;

    const nummer = ziffern.join(" ");
    const regel = {
      titel: "So entsteht die Prüfziffer:",
      schritte: [
        "Addiere alle Ziffern der Nummer. Das ist die Quersumme.",
        verfahren === "quersumme"
          ? "Die Prüfziffer ist die letzte Ziffer der Quersumme."
          : "Die Prüfziffer ergänzt die Quersumme bis zur nächsten vollen Zehn.",
      ],
    };
    const optionen = [
      { text: texte[0] },
      {
        text: texte[1],
        hinweis:
          verfahren === "quersumme"
            ? "Das ist die ganze Quersumme. Eine Prüfziffer ist nur eine einzige Ziffer. Nimm von der Quersumme nur die letzte Ziffer."
            : "Das ist nur die letzte Ziffer der Quersumme. Die Prüfziffer ergänzt die Quersumme bis zur nächsten vollen Zehn. Wie viel fehlt bis dahin?",
        fehlercode: verfahren === "quersumme" ? "pz-ganze-quersumme" : "pz-nicht-ergaenzt",
      },
      {
        text: texte[2],
        hinweis: `Bei dieser Ziffer fehlt eine Ziffer in deiner Summe. Die Nummer hat ${n} Ziffern. Zähle nach, ob du alle ${n} addiert hast.`,
        fehlercode: "pz-ziffer-vergessen",
      },
      {
        text: texte[3],
        hinweis: "Die Summe stimmt nicht ganz. Rechne die Addition noch einmal Schritt für Schritt nach, am besten von links nach rechts.",
        fehlercode: "pz-rechenfehler",
      },
    ];
    const gemischt = z.mischen(optionen);

    const erklaerung =
      verfahren === "quersumme"
        ? `Zuerst die Quersumme:\n${schreibeSumme(ziffern)}\nDavon zählt nur die letzte Ziffer. Bei einem Tippfehler passt die Prüfziffer meist nicht mehr.`
        : `Zuerst die Quersumme:\n${schreibeSumme(ziffern)}\nBis zur nächsten vollen Zehn fehlt:\n${s - (s % 10) + 10} − ${s} = ${soll}\nBei einem Tippfehler passt die Prüfziffer meist nicht mehr.`;

    return {
      id: PRUEFZIFFER_ID,
      seed,
      format: "S",
      station: "Codeknacker",
      kompetenz: "CK4",
      titel: "Welche Prüfziffer passt?",
      auftrag: `${rahmen} Am Ende der Nummer fehlt die Prüfziffer. Welche gehört dazu?`,
      regel,
      tipps: [
        "Rechne zuerst die Quersumme. Addiere dazu alle Ziffern der Nummer.",
        `Die Nummer hat ${n} Ziffern. Addiere alle ${n}, am besten von links nach rechts. Fange mit ${ziffern[0]} + ${ziffern[1]} an.`,
        verfahren === "quersumme"
          ? "Wenn die Quersumme zweistellig ist, brauchst du nur ihre Einerstelle, also die Ziffer ganz rechts."
          : "Schau auf die Einerstelle der Quersumme. Wie viel fehlt bis zur nächsten vollen Zehn?",
      ],
      erklaerung,
      reiz: { art: "text", text: `Nummer: ${nummer} ?` },
      optionen: gemischt.map((o, i) => ({
        id: `o${i}`,
        anzeige: { art: "text" as const, text: o.text },
        text: o.text,
        ...("hinweis" in o ? { hinweis: o.hinweis, fehlercode: o.fehlercode } : {}),
      })),
      richtig: `o${gemischt.indexOf(optionen[0])}`,
    };
  }
}

export const PRUEFZIFFER_EINTRAEGE: readonly Katalogeintrag[] = [
  { id: PRUEFZIFFER_ID, format: "S", kompetenz: "CK4", station: "Codeknacker", titel: "Welche Prüfziffer passt?", generator: ck4PruefzifferWaehlen, reihenfolge: 6 },
];
