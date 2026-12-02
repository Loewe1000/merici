/**
 * Generatoren für CK3 „Groß und klein in ASCII“ (ck3-ascii-schreiben) und CK4 „Dreimal gesendet“ (ck4-dreifach-lesen,
 * ein echter Wiederholungscode). Kodierung, keine Verschlüsselung: Die Tafel ist öffentlich, der Wiederholungscode
 * macht eine Nachricht nur sicherer gegen Störungen. Die Rückmeldung steht in ckNeuHilfe.ts.
 */
import type { AufgabeT } from "./aufgaben";
import type { Katalogeintrag } from "./katalog";
import { ASCII_KLEIN_ZEICHEN, asciiNummer } from "./tafeln";
import { CODE_WOERTER } from "./weitereGeneratoren";
import { zufall } from "./zufall";

const GROSS = (w: string) => w;
const KLEIN = (w: string) => w.toLowerCase();
const ERSTER = (w: string) => w[0] + w.slice(1).toLowerCase();

/** CK3 · T: Zeichen mit der ASCII-Tafel in Nummern codieren, große und kleine Buchstaben (nur dezimal). */
export function ck3AsciiSchreiben(seed: number): AufgabeT {
  const z = zufall(seed);
  const basis = z.pick(CODE_WOERTER.filter((w) => w.length >= 3 && w.length <= 5));
  // Meist groß am Anfang und sonst klein (wie ein Wort im Satz), manchmal nur klein oder nur groß: Der Unterschied ist der Kern
  const form = z.pick([ERSTER, ERSTER, ERSTER, KLEIN, GROSS]);
  const wort = form(basis);
  const nummern = [...wort].map(asciiNummer);
  const antwort = nummern.join(" ");
  const rahmen = z.pick([
    `Nutrotto will „${wort}“ so speichern, wie es ein Computer tut.`,
    `Nutrotto schickt „${wort}“ an den Computer in der Hütte.`,
    `Der Computer soll „${wort}“ speichern. Er kennt nur Nummern.`,
  ]);
  const ersterKlein = ASCII_KLEIN_ZEICHEN.includes(wort[0]);
  const gemischt = wort !== wort.toUpperCase() && wort !== wort.toLowerCase();
  const formSatz = gemischt
    ? `Der erste Buchstabe ist groß, die anderen sind klein.`
    : ersterKlein
      ? "Alle Buchstaben sind klein. Sie stehen in der zweiten Zeile der Tafel."
      : "Alle Buchstaben sind groß. Sie stehen in der ersten Zeile der Tafel.";
  return {
    id: "ck3-ascii-schreiben",
    seed,
    format: "T",
    station: "Codeknacker",
    kompetenz: "CK3",
    titel: "Groß und klein in ASCII",
    auftrag: `${rahmen} Schreibe zu jedem Buchstaben die ASCII-Nummer. Setze zwischen die Nummern ein Leerzeichen.`,
    tipps: [
      "Suche jeden Buchstaben in der Tafel. Achte darauf, ob er groß oder klein geschrieben ist.",
      `${formSatz} Der erste Buchstabe ist ${wort[0]}.`,
      `Das Wort hat ${wort.length} Buchstaben, also ${wort.length} Nummern. Gleiche Buchstaben haben gleiche Nummern.`,
    ],
    erklaerung: "Große und kleine Buchstaben haben verschiedene Nummern: Das kleine a liegt genau 32 hinter dem großen A.",
    reiz: [{ art: "text", text: `Wort: ${wort}` }],
    eingabe: { label: "Die Nummern", platzhalter: "z. B. 72 97", art: "text" },
    erwartet: [antwort],
    tafel: "asciiKlein",
    tafelOffen: true,
    hinweis: "Suche jeden Buchstaben in der Tafel und achte auf groß und klein.",
  };
}

/** Jedes Bit dreimal (aus 1 wird 111, aus 0 wird 000), die Gruppen durch ein Leerzeichen getrennt */
export const dreifach = (bits: string): string[] => [...bits].map((b) => b.repeat(3));

/** CK4 · T: Ein Wiederholungscode, jedes Bit dreimal. Pro gestörter Gruppe kippt genau ein Zeichen, die Mehrheit entscheidet. */
export function ck4DreifachLesen(seed: number): AufgabeT {
  const z = zufall(seed);
  const n = z.int(4, 6);
  for (let versuch = 0; ; versuch++) {
    const bits = Array.from({ length: n }, () => String(z.int(0, 1))).join("");
    if (!bits.includes("0") || !bits.includes("1")) continue;
    const gruppen = dreifach(bits);
    const anzahl = z.int(1, 2);
    const gestoert = z.mischen(Array.from({ length: n }, (_, i) => i)).slice(0, anzahl);
    const empfangen = gruppen.map((g, i) => {
      if (!gestoert.includes(i)) return g;
      const k = z.int(0, 2);
      return [...g].map((c, j) => (j === k ? (c === "1" ? "0" : "1") : c)).join("");
    });
    // „Immer das erste Zeichen jeder Gruppe“ darf nicht zufällig stimmen. Mit fest vielen Versuchen bleibt es deterministisch
    const ersteBits = empfangen.map((g) => g[0]).join("");
    if (ersteBits === bits && versuch < 200) continue;
    const text = empfangen.join(" ");
    const rahmen = z.pick([
      "Nutrotto funkt mit einer wackeligen Taschenlampe.",
      "Nutrotto blinkt über den Fluss, aber der Wind wackelt an der Lampe.",
      "Nutrottos Funkgerät hat einen Wackelkontakt.",
    ]);
    return {
      id: "ck4-dreifach-lesen",
      seed,
      format: "T",
      station: "Codeknacker",
      kompetenz: "CK4",
      titel: "Dreimal gesendet",
      auftrag: `${rahmen} Tippe die Bits, die Nutrotto gemeint hat.`,
      regel: {
        titel: "So wird gesendet:",
        schritte: [
          "Damit nichts verloren geht, blinkt Nutrotto jedes Bit dreimal: aus 1 wird 111, aus 0 wird 000.",
          "Manchmal kommt ein Blinken falsch an.",
          "Nimm bei jeder Dreiergruppe das Bit, das mindestens zweimal vorkommt.",
        ],
      },
      tipps: [
        "Jede Gruppe aus drei Zeichen steht für ein einziges Bit.",
        "Sind alle drei Zeichen gleich, ist die Sache klar. Ist eins anders, wurde es beim Funken gestört. Das Bit, das zweimal vorkommt, hat gewonnen.",
        `Es sind ${n} Gruppen, also tippst du ${n} Bits. In ${anzahl === 1 ? "1 Gruppe ist" : `${anzahl} Gruppen sind`} Zeichen gestört.`,
      ],
      erklaerung: "In jeder Dreiergruppe gilt das Bit, das mindestens zweimal vorkommt. So wird eine einzelne Störung überstimmt, dafür ist der Code dreimal so lang.",
      reiz: [{ art: "text", text: `Empfangen: ${text}` }],
      eingabe: { label: "Die Bits", platzhalter: "", art: "text" },
      erwartet: [bits],
      hinweis: "Nimm bei jeder Dreiergruppe das Bit, das mindestens zweimal vorkommt.",
    };
  }
}

export const ASCII_FEHLER_EINTRAEGE: readonly Katalogeintrag[] = [
  { id: "ck3-ascii-schreiben", format: "T", kompetenz: "CK3", station: "Codeknacker", titel: "Groß und klein in ASCII", generator: ck3AsciiSchreiben },
  { id: "ck4-dreifach-lesen", format: "T", kompetenz: "CK4", station: "Codeknacker", titel: "Dreimal gesendet", generator: ck4DreifachLesen },
];
