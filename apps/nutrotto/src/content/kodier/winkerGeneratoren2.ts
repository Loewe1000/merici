/**
 * Winkeralphabet, Welle 2: „Welche Reihe ist das?“ (Z) und „Welcher Buchstabe?“ (S).
 * Beide Übungen lesen die Figuren über die Arme einzeln, mit offener Tafel.
 */
import type { AufgabeS, AufgabeZ } from "./aufgaben";
import { ARM_NAMEN, BUCHSTABEN, WINKER, winkerBuchstabe, type Winkerpaar } from "./codes";
import type { Katalogeintrag } from "./katalog";
import { WINKER_REIHEN_TIPP } from "./winkerHilfe";
import { zufall, type Zufall } from "./zufall";

type Seite = 0 | 1;
interface Aussage {
  seite: Seite;
  stellung: number;
}

const SEITE_NAME = ["links", "rechts"] as const;
const satz = (a: Aussage): string => `Der Arm ${SEITE_NAME[a.seite]} im Bild zeigt ${ARM_NAMEN[a.stellung]}.`;
const trifft = (b: string, a: Aussage): boolean => WINKER[b][a.seite] === a.stellung;

/** Alle Aussagen, die mindestens zwei Buchstaben treffen (sonst wäre die Zuordnung zu leicht). */
const AUSSAGEN: readonly Aussage[] = ([0, 1] as const).flatMap((seite) =>
  [0, 1, 2, 3, 4, 5, 6, 7]
    .map((stellung) => ({ seite, stellung }))
    .filter((a) => BUCHSTABEN.filter((b) => trifft(b, a)).length >= 2),
);

/** Vier Aussagen und zu jeder ein Buchstabe, der genau diese Aussage der vier erfüllt. */
function ziehe(z: Zufall): { aussage: Aussage; buchstabe: string }[] | undefined {
  const vier = z.auswahl(AUSSAGEN, 4);
  const ergebnis: { aussage: Aussage; buchstabe: string }[] = [];
  for (const aussage of vier) {
    const kandidaten = BUCHSTABEN.filter(
      (b) => trifft(b, aussage) && vier.every((a) => a === aussage || !trifft(b, a)) && !ergebnis.some((e) => e.buchstabe === b),
    );
    if (!kandidaten.length) return undefined;
    ergebnis.push({ aussage, buchstabe: z.pick(kandidaten) });
  }
  return ergebnis;
}

const RAHMEN_REIHEN = [
  "Nutrotto hat Figurenkarten und Satzkarten durcheinandergebracht.",
  "Auf dem Gipfel ist der Wind durch Nutrottos Karten gefahren.",
  "Nutrotto hat seine Winkerkarten und Satzkarten vom Tisch gewischt.",
];

/** ZC2 · Z: Jedem Satz über einen Arm die Figur zuordnen, die genau zu diesem Satz passt. */
export function zc2WinkerReihen(seed: number): AufgabeZ {
  const z = zufall(seed);
  let paare = ziehe(z);
  for (let versuch = 0; !paare && versuch < 200; versuch++) paare = ziehe(z);
  if (!paare) throw new Error("zc2-winker-reihen: keine passende Auswahl");
  const links = z.mischen(paare.map((p, i) => ({ id: `f${i}`, anzeige: { art: "winker" as const, folge: [WINKER[p.buchstabe]] as const }, p })));
  const rechts = z.mischen(paare.map((p, i) => ({ id: `s${i}`, anzeige: { art: "text" as const, text: satz(p.aussage) } })));
  const index = new Map(paare.map((p, i) => [p.buchstabe, i]));
  return {
    id: "zc2-winker-reihen",
    seed,
    format: "Z",
    station: "Zeichencodes",
    kompetenz: "ZC2",
    titel: "Welche Reihe ist das?",
    auftrag: `${z.pick(RAHMEN_REIHEN)} Ordne jeder Figur den passenden Satz zu.`,
    regel: { titel: "So geht es:", schritte: ["Jeder Satz beschreibt nur einen Arm der Figur.", "Der andere Arm darf irgendwie stehen.", "Zu jeder Figur passt genau ein Satz."] },
    tipps: [
      "Jeder Satz beschreibt nur einen Arm. Der andere Arm der Figur darf irgendwie stehen.",
      "Nimm eine Figur. Lies ihren Arm links im Bild und suche einen Satz dazu. Passt keiner, lies ihren Arm rechts im Bild.",
      "Passen zwei Sätze zu einer Figur, hast du einen Arm falsch gelesen. In dieser Aufgabe passt zu jeder Figur genau ein Satz.",
    ],
    erklaerung: "Jeder Satz beschreibt nur einen Arm. Der andere Arm darf irgendwie stehen.",
    links: links.map(({ id, anzeige }) => ({ id, anzeige })),
    rechts,
    loesung: Object.fromEntries(links.map(({ id, p }) => [id, `s${index.get(p.buchstabe)}`])),
    tafel: "winker",
    tafelOffen: true,
    hinweis: "Lies bei jedem Satz zuerst, welcher Arm gemeint ist, der Arm links im Bild oder der Arm rechts im Bild. Schau dann nur auf diesen Arm der Figur.",
  };
}

/** Kleinster Abstand zweier Armstellungen auf dem Kreis der 8 Stellungen (Schritte zu 45 Grad). */
const abstand = (a: number, b: number): number => {
  const d = Math.abs(a - b) % 8;
  return Math.min(d, 8 - d);
};

const RAHMEN_WAEHLEN = [
  "Nutrotto winkt dir ein einzelnes Zeichen zu.",
  "Vom Gipfel winkt dir Nutrotto ein einzelnes Zeichen.",
  "Nutrotto zeigt dir von weitem ein Zeichen.",
];

/** ZC2 · S: Eine einzelne Figur lesen, mit Ablenkern „gespiegelt“ und „ein Arm stimmt“. */
export function zc2WinkerWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const ziel = z.pick(BUCHSTABEN);
  const [zl, zr] = WINKER[ziel];
  const andere = BUCHSTABEN.filter((b) => b !== ziel);

  const spiegel = zl !== zr ? winkerBuchstabe(zr, zl) : undefined;
  const gleichLinks = z.mischen(andere.filter((b) => WINKER[b][0] === zl && WINKER[b][1] !== zr && b !== spiegel));
  const gleichRechts = z.mischen(andere.filter((b) => WINKER[b][1] === zr && WINKER[b][0] !== zl && b !== spiegel));

  type Ablenker = { buchstabe: string; art: "spiegel" | "links" | "rechts" | "weit" };
  const gewaehlt: Ablenker[] = [];
  if (spiegel) gewaehlt.push({ buchstabe: spiegel, art: "spiegel" });
  if (gleichLinks.length) gewaehlt.push({ buchstabe: gleichLinks.shift()!, art: "links" });
  if (gleichRechts.length) gewaehlt.push({ buchstabe: gleichRechts.shift()!, art: "rechts" });
  // Fehlende Plätze: zuerst weitere Buchstaben mit einem passenden Arm, dann die mit dem kleinsten Abstand
  const rest = [
    ...gleichLinks.map((b): Ablenker => ({ buchstabe: b, art: "links" })),
    ...gleichRechts.map((b): Ablenker => ({ buchstabe: b, art: "rechts" })),
  ];
  while (gewaehlt.length < 3 && rest.length) gewaehlt.push(rest.shift()!);
  if (gewaehlt.length < 3) {
    const naechste = andere
      .filter((b) => !gewaehlt.some((g) => g.buchstabe === b))
      .map((b) => ({ b, d: abstand(WINKER[b][0], zl) + abstand(WINKER[b][1], zr), r: z.next() }))
      .sort((x, y) => x.d - y.d || x.r - y.r);
    for (const n of naechste) {
      if (gewaehlt.length >= 3) break;
      gewaehlt.push({ buchstabe: n.b, art: "weit" });
    }
  }

  const hinweisFuer = (a: Ablenker): { hinweis: string; fehlercode: string } => {
    const [l, r]: Winkerpaar = WINKER[a.buchstabe];
    if (a.art === "spiegel")
      return {
        hinweis: "Bei diesem Buchstaben stehen links und rechts im Bild genau andersherum. Schau noch einmal, welcher Arm wo ist.",
        fehlercode: "winker-gespiegelt",
      };
    // Die Art kann durch Auffüllen von der Beschreibung abweichen: nach den Armen entscheiden
    if (l === zl && r !== zr)
      return { hinweis: "Bei diesem Buchstaben stimmt der Arm links im Bild, der Arm rechts im Bild steht anders.", fehlercode: "winker-ein-arm" };
    if (r === zr && l !== zl)
      return { hinweis: "Bei diesem Buchstaben stimmt der Arm rechts im Bild, der Arm links im Bild steht anders.", fehlercode: "winker-ein-arm" };
    return {
      hinweis: "Bei diesem Buchstaben stimmt keiner der beiden Arme. Lies beide Arme einzeln und suche sie auf der Tafel.",
      fehlercode: "antwort-falsch",
    };
  };

  const optionen = z.mischen([
    { id: ziel, anzeige: { art: "text" as const, text: ziel }, text: ziel },
    ...gewaehlt.map((a) => ({ id: a.buchstabe, anzeige: { art: "text" as const, text: a.buchstabe }, text: a.buchstabe, ...hinweisFuer(a) })),
  ]);
  return {
    id: "zc2-winker-waehlen",
    seed,
    format: "S",
    station: "Zeichencodes",
    kompetenz: "ZC2",
    titel: "Welcher Buchstabe?",
    auftrag: `${z.pick(RAHMEN_WAEHLEN)} Welcher Buchstabe ist das? Die Tafel hilft dir.`,
    tipps: [
      "Schau zuerst auf den Arm links im Bild, dann auf den Arm rechts im Bild.",
      WINKER_REIHEN_TIPP,
      "Bei einigen Antworten stimmt ein Arm schon. Gleich ist ein Arm, entscheidend ist der andere.",
    ],
    erklaerung: spiegel ? `Vertauschst du links und rechts, liest du ${spiegel}.` : "Die Tafel hat Reihen: In einer Reihe bleibt ein Arm gleich, der andere wandert Schritt für Schritt.",
    reiz: { art: "winker", folge: [WINKER[ziel]] },
    optionen,
    richtig: ziel,
    tafel: "winker",
    tafelOffen: true,
    hinweis: "Lies beide Arme einzeln und suche das Paar auf der Tafel. Achte auf die Antworten, die fast passen.",
  };
}

export const WINKER2_EINTRAEGE: readonly Katalogeintrag[] = [
  { id: "zc2-winker-reihen", format: "Z", kompetenz: "ZC2", station: "Zeichencodes", titel: "Welche Reihe ist das?", generator: zc2WinkerReihen },
  { id: "zc2-winker-waehlen", format: "S", kompetenz: "ZC2", station: "Zeichencodes", titel: "Welcher Buchstabe?", generator: zc2WinkerWaehlen },
];
