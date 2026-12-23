// Physik Jahrgang 10, Kapitel 4 „Energieübertragung in Kreisprozessen“ nach KATALOG-JG09-10.md (4.1 bis 4.8).
// Fachlich: p · V = const (Boyle-Mariotte), p/T = const (Amontons), V/T = const (Gay-Lussac), p · V/T = const, Temperaturen in Kelvin.
// ΔE = p · ΔV (Kompression: das Gas nimmt Energie auf), η_max = 1 − T_kalt/T_warm.
// Nicht aufgenommen: Druck in Flüssigkeiten, Dieselmotor, Wärmepumpe, Brennstoffzelle.
// Hausregeln: Gründe als Denkfragen, nie „verloren“ oder „verbraucht“, jede Szene trägt ihre eigene richtige Antwort.
import type { BlockDef, Content, GroesseGap, Level, Rng, Step } from "../types";
import { einheitUmrechnen } from "../physik/rechenformate";
import { messreihe } from "../physik/messreihe";
import { koerbe, type KorbKarte } from "./phy5-kit";
import { ordnen, tabelle, zuordnen } from "../physik/formatkit";
import { block, deutsch, F, fragen, G, pick, rechne, sample, schritt, wahl, zahlFeld, type Frage, type Gen, type Hilfsmittel } from "./phy8-kit";

const WTR: Hilfsmittel = { 1: "none", 2: "wtr", 3: "wtr" };
type Werk = (rng: Rng) => Gen;

/** falsche Option mit Grund */
const WG = (text: string, grund: string) => ({ text, grund });
const T = (...parts: string[]): Content => ({ t: "text", parts });
const r3 = (x: number) => Number(x.toPrecision(3));
const block3 = (id: string, werke: [Werk, Werk, Werk], tools?: Hilfsmittel): BlockDef => block(id, (level: Level, rng: Rng) => werke[level - 1]!(rng), tools);
const pool2 = (pool: readonly Frage[]): Werk => (rng) => fragen(pool, rng, 2);

/** typische Fehlwerte mit Denkfrage an die Größenfelder eines Schritts hängen; Werte nahe der Lösung oder doppelte fallen weg */
type Fehlwert = [wert: number, frage: string];
function mitFehlern(st: Step, je: (gap: GroesseGap, index: number) => Fehlwert[]): Step {
  let index = 0;
  return {
    ...st,
    content: st.content.map((c) => {
      if (c.t !== "groesse") return c;
      const gap = c.draw;
      const tol = Math.max(gap.absTolerance ?? 0, Math.abs(gap.answer) * (gap.relTolerance ?? 0.01)) * 1.5;
      const fehler = [...(gap.fehler ?? [])];
      for (const [wert, frage] of je(gap, index++)) {
        if (!Number.isFinite(wert) || Math.abs(wert - gap.answer) <= tol) continue;
        if (fehler.some((f) => Math.abs(f.value - wert) <= 1e-6 * Math.abs(wert))) continue;
        fehler.push({ value: Number(wert.toPrecision(6)), message: frage });
      }
      return fehler.length ? { ...c, draw: { ...gap, fehler } } : c;
    }),
  };
}
const ZEHNER = "Du liegst um eine oder mehrere Zehnerstellen daneben. Welcher Umrechnungsfaktor gehört zu den beiden Einheiten?";
const zehner = (a: number): Fehlwert[] => [10, 0.1, 100, 0.01, 1000, 0.001, 10000, 0.0001].map((f) => [a * f, ZEHNER]);
/** geschütztes Leerzeichen zwischen Name und Formelzeichen, sonst klebt beides im Feld aneinander */
const beschriftungMitAbstand = (st: Step): Step => ({
  ...st,
  content: st.content.map((c) => (c.t === "groesse" && c.draw.label ? { ...c, draw: { ...c.draw, label: c.draw.label.replace(/ \$/, "\u00a0$") } } : c)),
});
/** Umrechnungsfelder bekommen den Zehnerfehler, das Ergebnisfeld des letzten Rechenschritts die übergebenen Fehlwerte */
function rechenFehler(gen: Gen, ergebnis: (a: number) => Fehlwert[]): Gen {
  const felder = gen.steps.map((st) => st.content.some((c) => c.t === "groesse"));
  const letzte = felder.lastIndexOf(true);
  return {
    ...gen,
    steps: gen.steps.map(beschriftungMitAbstand).map((st, i) => (!felder[i] ? st : mitFehlern(st, (gap) => (i === letzte ? [...ergebnis(gap.answer), ...zehner(gap.answer)] : zehner(gap.answer))))),
  };
}

/** Einschätzung nach der Rechnung: was geschieht, wenn sich eine Größe ändert? */
interface Einschaetzung { frage: string; richtig: string; falsch: [string, string][]; hint: string; weg: string }
const einschaetzen = (rng: Rng, gen: Gen, liste: readonly Einschaetzung[]): Gen => {
  const e = pick(rng, liste);
  return { ...gen, steps: [...gen.steps, schritt(e.frage, [wahl(rng, e.richtig, e.falsch.map(([t, g]) => WG(t, g)))], e.hint, e.weg)] };
};

// ---------------------------------------------------------------------------
// 4.1 Teilchenmodell, Gasdruck und Temperaturskalen

const BESCHREIBUNG = {
  fest: "Die Teilchen schwingen an festen Plätzen.",
  fluessig: "Die Teilchen liegen dicht und verschieben sich gegeneinander.",
  gas: "Die Teilchen fliegen weit voneinander entfernt frei umher.",
} as const;
type Zustand = keyof typeof BESCHREIBUNG;
const ZUSTAND_SZENEN: { s: string; z: Zustand }[] = [
  { s: "Helium füllt einen Luftballon.", z: "gas" }, { s: "Luft ist in einem Fahrradreifen eingeschlossen.", z: "gas" },
  { s: "Wasserdampf steigt über einem Kochtopf auf.", z: "gas" }, { s: "Wasser steht in einem Glas.", z: "fluessig" },
  { s: "Öl liegt in einer Pfanne.", z: "fluessig" }, { s: "Ein Eiswürfel liegt im Gefrierfach.", z: "fest" },
  { s: "Ein Eisennagel liegt auf dem Tisch.", z: "fest" }, { s: "Saft wird in eine Flasche gefüllt.", z: "fluessig" },
];
const ZUSTAND_GRUND: Record<Zustand, string> = {
  fest: "Hat der Stoff eine feste Form, die er auch ohne Gefäß behält?",
  fluessig: "Bildet der Stoff eine Oberfläche und passt sich nur dem unteren Teil des Gefäßes an?",
  gas: "Füllt der Stoff jedes Gefäß ganz aus, und lässt er sich leicht zusammendrücken?",
};
/** Teilchenlagen im Gefäß (10 × 8 Einheiten) */
const LAGEN: Record<Zustand, [number, number][]> = {
  fest: [0, 1, 2, 3].flatMap((reihe) => [0, 1, 2, 3, 4, 5].map((spalte) => [2.5 + spalte, 0.6 + reihe] as [number, number])),
  fluessig: [[0.6, 0.6], [1.7, 0.7], [2.7, 0.55], [3.8, 0.75], [4.9, 0.6], [6.0, 0.7], [7.0, 0.55], [8.2, 0.75], [9.35, 0.6], [1.1, 1.65], [2.25, 1.55], [3.25, 1.75], [4.35, 1.6], [5.45, 1.7], [6.55, 1.55], [7.65, 1.75], [8.85, 1.6], [0.6, 2.65], [1.75, 2.55], [3.9, 2.7], [5.0, 2.55], [6.15, 2.75], [8.3, 2.6], [9.35, 2.55]],
  gas: [[1.2, 1.1], [4.1, 2.3], [8.4, 0.9], [2.0, 5.2], [6.3, 4.3], [9.0, 5.9], [4.6, 6.9], [7.0, 2.2]],
};
const teilchenBild = (z: Zustand): Content => ({
  t: "sketch", width: 10, height: 8, alt: "Teilchenbild in einem Gefäß",
  items: [
    { k: "poly", points: [[0, 8], [0, 0], [10, 0], [10, 8]], open: true },
    ...LAGEN[z].map((center) => ({ k: "circle" as const, center, r: 0.4, fill: true })),
  ],
});
const teilchenEinzel1 = (rng: Rng, sz: (typeof ZUSTAND_SZENEN)[number]): Gen => {
  const zustaende = sample(rng, ["fest", "fluessig", "gas"] as const, 3);
  const namen = ["Bild A", "Bild B", "Bild C"];
  const auswahl: Content = {
    t: "choice", options: namen, answer: [zustaende.indexOf(sz.z)], cards: zustaende.map(teilchenBild),
    mistakes: zustaende.flatMap((z, option) => (z === sz.z ? [] : [{ option, message: ZUSTAND_GRUND[sz.z] }])),
  };
  return {
    intro: [T(sz.s)],
    steps: [schritt("Welches Teilchenbild passt?", [auswahl], "Ist der Stoff fest, flüssig oder gasförmig?", `Der Stoff ist ${sz.z === "gas" ? "gasförmig" : sz.z === "fest" ? "fest" : "flüssig"}. ${BESCHREIBUNG[sz.z]}`)],
    context: `teilchen 1 ${sz.s}`,
  };
};
const zweiSzenen = <S extends { s: string }>(vorrat: readonly S[], einzel: (rng: Rng, sz: S) => Gen, tag: string): Werk => (rng) => {
  const [a, b] = sample(rng, vorrat, 2) as [S, S];
  const ga = einzel(rng, a), gb = einzel(rng, b);
  const vorspann = (g: Gen) => (g.intro ?? []).map((c) => (c.t === "text" ? c.parts.filter((p): p is string => typeof p === "string").join(" ") : "")).join(" ").trim();
  const mit = (g: Gen) => g.steps.map((st, i) => (i === 0 ? { ...st, instruction: `${vorspann(g)} ${st.instruction}`.trim() } : st));
  return { intro: [], steps: [...mit(ga), ...mit(gb)], context: `${tag} ${ga.context ?? a.s}|${gb.context ?? b.s}` };
};
const teilchenS1 = zweiSzenen(ZUSTAND_SZENEN, teilchenEinzel1, "teilchen 1");

const TEMP_SZENEN: { s: string; r: "schneller" | "langsamer" | "gleich" }[] = [
  { s: "Ein Gas wird von 20 °C auf 80 °C erwärmt.", r: "schneller" }, { s: "Ein Gas wird von 50 °C auf 10 °C abgekühlt.", r: "langsamer" },
  { s: "Ein Ballon liegt in der Sonne und wird warm.", r: "schneller" }, { s: "Ein Ballon wird in den Kühlschrank gelegt.", r: "langsamer" },
  { s: "Die Luft in einem Reifen kühlt nachts ab.", r: "langsamer" }, { s: "Eine verschlossene Flasche steht auf der warmen Heizung.", r: "schneller" },
  { s: "Ein Gas wird zusammengedrückt, seine Temperatur bleibt dabei gleich.", r: "gleich" }, { s: "Ein Gas strömt in ein größeres Gefäß, seine Temperatur bleibt gleich.", r: "gleich" },
];
const TEMP_TEXT = { schneller: "Die Teilchen werden im Mittel schneller.", langsamer: "Die Teilchen werden im Mittel langsamer.", gleich: "Die Teilchen bleiben im Mittel gleich schnell." } as const;
const teilchenEinzel2 = (rng: Rng, sz: (typeof TEMP_SZENEN)[number]): Gen => {
  const grund = { schneller: "Steigt hier die Temperatur?", langsamer: "Sinkt hier die Temperatur?", gleich: "Ändert sich hier die Temperatur?" } as const;
  return {
    intro: [T(sz.s)],
    steps: [schritt("Wie ändert sich die Bewegung der Teilchen?", [wahl(rng, TEMP_TEXT[sz.r], (Object.keys(TEMP_TEXT) as (keyof typeof TEMP_TEXT)[]).filter((k) => k !== sz.r).map((k) => WG(TEMP_TEXT[k], grund[k])))], "Je höher die Temperatur, desto … bewegen sich die Teilchen. Was geschieht hier mit der Temperatur?", `Die Temperatur gibt an, wie schnell sich die Teilchen im Mittel bewegen. ${TEMP_TEXT[sz.r]}`)],
    context: `teilchen 2 ${sz.s}`,
  };
};
const teilchenS2 = zweiSzenen(TEMP_SZENEN, teilchenEinzel2, "teilchen 2");

const ZUSTAND_KARTEN: KorbKarte[] = [
  { text: "die Teilchen schwingen an festen Plätzen", korb: 0 }, { text: "der Stoff behält seine Form", korb: 0 }, { text: "die Teilchen sind regelmäßig angeordnet", korb: 0 },
  { text: "die Teilchen verschieben sich gegeneinander", korb: 1 }, { text: "der Stoff bildet eine Oberfläche und füllt das Gefäß nur unten", korb: 1 }, { text: "die Teilchen liegen dicht, aber ungeordnet", korb: 1 },
  { text: "die Teilchen fliegen frei umher", korb: 2 }, { text: "der Stoff füllt das ganze Gefäß", korb: 2 }, { text: "der Stoff lässt sich leicht zusammendrücken", korb: 2 },
];
const teilchenS3: Werk = (rng) => {
  const k = koerbe(rng, ["Festkörper", "Flüssigkeit", "Gas"], ZUSTAND_KARTEN, 6);
  return {
    intro: [T("Ordne jede Eigenschaft dem passenden Zustand zu.")],
    steps: [schritt("Ordne zu.", [k], "Wie viel Platz haben die Teilchen, und wie frei bewegen sie sich?", "Im Festkörper schwingen die Teilchen an festen Plätzen, in der Flüssigkeit verschieben sie sich dicht an dicht, im Gas fliegen sie frei umher.")],
    context: `teilchen 3 ${k.left.join("|")}`,
  };
};

const DRUCK_LUECKE: Frage[] = [
  { frage: "Ergänze: „Gasdruck entsteht, weil die Teilchen … an die Gefäßwand stoßen.“", richtig: "ständig", falsch: [WG("nie", "Ohne Stöße gäbe es keinen Druck. Was tun die Teilchen an der Wand?"), WG("nur beim Erwärmen", "Auch ein kaltes Gas übt Druck aus. Wann stoßen die Teilchen an die Wand?")], hint: "Was tun die Teilchen eines Gases an der Gefäßwand?", erklaerung: "Die Teilchen stoßen ständig an die Wand. Die vielen Stöße ergeben den Gasdruck." },
  { frage: "Ergänze: „Der Druck steigt, wenn die Teilchen … an die Wand stoßen.“", richtig: "häufiger", falsch: [WG("seltener", "Weniger Stöße bedeuten weniger Kraft auf die Wand. Was folgt dann für den Druck?"), WG("langsamer", "Langsamere Teilchen stoßen schwächer. Steigt dann der Druck?")], hint: "Mehr Stöße auf die Wand bedeuten …?", erklaerung: "Stoßen die Teilchen häufiger an die Wand, wirkt mehr Kraft auf jede Fläche. Der Druck steigt." },
  { frage: "Ergänze: „Bei höherer Temperatur stoßen die Teilchen … und häufiger an die Wand.“", richtig: "heftiger", falsch: [WG("sanfter", "Bei höherer Temperatur sind die Teilchen schneller. Wie stoßen sie dann?"), WG("seltener", "Schnellere Teilchen erreichen die Wand öfter. Passt „seltener“ dazu?")], hint: "Wie schnell sind die Teilchen bei höherer Temperatur?", erklaerung: "Bei höherer Temperatur sind die Teilchen schneller. Sie stoßen heftiger und häufiger an die Wand." },
  { frage: "Ergänze: „Wird das Volumen kleiner, treffen die Teilchen … auf die Wand.“", richtig: "öfter", falsch: [WG("seltener", "Die Teilchen haben weniger Platz. Wie oft erreichen sie dann die Wand?"), WG("gleich oft", "Der Weg bis zur Wand wird kürzer. Ändert sich dann die Zahl der Stöße?")], hint: "Wie weit ist der Weg bis zur Wand, wenn das Gefäß kleiner ist?", erklaerung: "Im kleineren Volumen ist der Weg zur Wand kürzer. Die Teilchen treffen öfter auf die Wand, der Druck steigt." },
  { frage: "Ergänze: „Mehr Teilchen im selben Gefäß bedeuten … Stöße auf die Wand.“", richtig: "mehr", falsch: [WG("weniger", "Mehr Teilchen können öfter an die Wand stoßen. Weniger oder mehr Stöße?"), WG("gleich viele", "Jedes Teilchen stößt an die Wand. Was ändern zusätzliche Teilchen?")], hint: "Wovon hängt ab, wie oft die Wand getroffen wird?", erklaerung: "Mehr Teilchen stoßen insgesamt öfter an die Wand. Der Druck steigt." },
  { frage: "Ergänze: „Der Druck ist die Kraft der Stöße je …“", richtig: "Fläche", falsch: [WG("Teilchen", "Was steht in p = F : A im Nenner?"), WG("Sekunde", "Druck hat die Einheit N/m². Worauf bezieht sich die Kraft?")], hint: "Wie lautet die Formel für den Druck?", erklaerung: "Der Druck ist Kraft je Fläche: p = F : A." },
  { frage: "Ergänze: „Wenn fast keine Teilchen mehr an die Wand stoßen, ist der Druck …“", richtig: "fast 0 Pa", falsch: [WG("sehr groß", "Der Druck entsteht durch Stöße. Wie groß ist er ohne Stöße?"), WG("so groß wie der Luftdruck", "Der Luftdruck entsteht durch viele Stöße. Wie ist es, wenn fast keine stattfinden?")], hint: "Wodurch entsteht der Gasdruck?", erklaerung: "Ohne Stöße gibt es keinen Gasdruck. In einem fast leeren Raum ist der Druck fast 0 Pa." },
  { frage: "Ergänze: „Stoßen die Teilchen seltener an die Wand, wird der Druck …“", richtig: "kleiner", falsch: [WG("größer", "Weniger Stöße bedeuten weniger Kraft auf die Wand. Größer oder kleiner?"), WG("gleich", "Die Zahl der Stöße ändert sich. Bleibt der Druck dann gleich?")], hint: "Was bedeuten weniger Stöße für die Kraft auf die Wand?", erklaerung: "Weniger Stöße bedeuten weniger Kraft auf jede Fläche. Der Druck wird kleiner." },
];

const DRUCK_SZENEN: { s: string; r: "steigt" | "sinkt" | "gleich" }[] = [
  { s: "Eine verschlossene Flasche wird in der Sonne warm.", r: "steigt" }, { s: "Der Kolben einer zugehaltenen Luftpumpe wird hineingedrückt.", r: "steigt" },
  { s: "In einen Fußball wird mehr Luft gepumpt.", r: "steigt" }, { s: "Ein verschlossenes Glas kühlt im Kühlschrank ab.", r: "sinkt" },
  { s: "Der Kolben einer zugehaltenen Spritze wird herausgezogen, die Temperatur bleibt gleich.", r: "sinkt" }, { s: "Aus einem Reifen entweicht Luft.", r: "sinkt" },
  { s: "Eine verschlossene Flasche wird vom Tisch auf den Boden gestellt, ihre Temperatur bleibt gleich.", r: "gleich" }, { s: "Ein verschlossener Ballon liegt stundenlang im gleich warmen Zimmer.", r: "gleich" },
];
const DRUCK_KOERBE = ["Der Druck steigt.", "Der Druck sinkt.", "Der Druck bleibt gleich."];
const DRUCK_FRAGE = [
  "Stoßen die Teilchen dort wirklich häufiger oder heftiger an die Wand?",
  "Stoßen die Teilchen dort wirklich seltener oder schwächer an die Wand?",
  "Ändern sich dort Temperatur, Volumen oder Teilchenzahl?",
];
const DRUCK_KARTEN: KorbKarte[] = DRUCK_SZENEN.map((sz) => ({ text: sz.s, korb: { steigt: 0, sinkt: 1, gleich: 2 }[sz.r] }));
const druckS2: Werk = (rng) => {
  const fehler = Object.fromEntries(DRUCK_KARTEN.map((c) => [c.text, (gewaehlt: string) => DRUCK_FRAGE[DRUCK_KOERBE.indexOf(gewaehlt)]!]));
  const k = koerbe(rng, DRUCK_KOERBE, DRUCK_KARTEN, 5, fehler);
  return {
    intro: [T("Jede Karte beschreibt, was mit einem Gas geschieht.")],
    steps: [schritt("Ordne jeder Karte zu, wie sich der Gasdruck ändert.", [k], "Ändern sich Temperatur, Volumen oder Teilchenzahl? Was bedeutet das für die Stöße an die Wand?", "Der Druck steigt, wenn die Teilchen häufiger oder heftiger an die Wand stoßen. Er sinkt, wenn sie seltener oder schwächer stoßen. Ändern sich Temperatur, Volumen und Teilchenzahl nicht, bleibt er gleich.")],
    context: `druck 2 ${k.left.join("|")}`,
  };
};

/** Wortlaut einer Druckänderung um den Faktor f; null, wenn sich f nicht genau benennen lässt */
const DRUCK_WORT: [number, string][] = [[1 / 12, "ein Zwölftel"], [1 / 8, "ein Achtel"], [1 / 6, "ein Sechstel"], [1 / 4, "ein Viertel"], [1 / 3, "ein Drittel"], [1 / 2, "die Hälfte"], [2 / 3, "zwei Drittel"], [3 / 4, "drei Viertel"]];
const faktorText = (f: number): string | null => {
  if (Math.abs(f - 1) < 1e-9) return "Der Druck bleibt gleich.";
  if (f > 1) {
    if (Math.abs(f * 100 - Math.round(f * 100)) > 1e-6) return null;
    return Math.abs(f - 2) < 1e-9 ? "Der Druck wird doppelt so groß." : `Der Druck wird ${deutsch(r3(f))}-mal so groß.`;
  }
  const wort = DRUCK_WORT.find(([w]) => Math.abs(w - f) < 1e-9)?.[1];
  return wort ? `Der Druck sinkt auf ${wort}.` : null;
};
const aenderung = (was: string, f: number) => (f === 1 ? "" : `${was} ${f === 2 ? "verdoppelt sich" : f === 3 ? "verdreifacht sich" : f === 4 ? "vervierfacht sich" : "halbiert sich"}`);
/** alle Kombinationen (Temperatur, Volumen, Teilchenzahl) mit mindestens zwei Änderungen, nach dem Druckfaktor gruppiert */
const DRUCK_KOMBIS = (() => {
  const gruppen = new Map<string, [number, number, number][]>();
  for (const fT of [1, 2, 0.5, 3]) for (const fV of [1, 2, 0.5, 4, 3]) for (const fN of [1, 2, 0.5]) {
    const text = faktorText((fT * fN) / fV);
    if (!text || [fT, fV, fN].filter((x) => x !== 1).length < 2) continue;
    gruppen.set(text, [...(gruppen.get(text) ?? []), [fT, fV, fN]]);
  }
  return [...gruppen.values()];
})();
const druckS3: Werk = (rng) => {
  for (;;) {
    const [fT, fV, fN] = pick(rng, pick(rng, DRUCK_KOMBIS));
    const f = (fT * fN) / fV;
    const richtig = faktorText(f)!;
    const kandidaten: [number, string][] = [
      [fT * fN * fV, "Wie wirkt ein größeres Volumen auf die Stöße an die Wand? Steht V im Zähler oder im Nenner?"],
      [fN / fV, "Hast du auch berücksichtigt, wie sich die Temperatur ändert?"],
      [fT / fV, "Hast du auch berücksichtigt, wie sich die Teilchenzahl ändert?"],
      [1 / f, "Prüfe jede Änderung einzeln: Werden die Stöße an die Wand dadurch mehr oder weniger?"],
      [fT * fN, "Hast du auch berücksichtigt, wie sich das Volumen ändert?"],
    ];
    const falsch: { text: string; grund: string }[] = [];
    for (const [wert, grund] of kandidaten) {
      const text = faktorText(wert);
      if (text && text !== richtig && !falsch.some((x) => x.text === text)) falsch.push(WG(text, grund));
    }
    if (falsch.length < 2) continue;
    const teile = [aenderung("die Kelvin-Temperatur", fT), aenderung("das Volumen", fV), aenderung("die Teilchenzahl", fN)].filter(Boolean);
    return {
      intro: [T(`In einem Gefäß mit Kolben und Ventil ändern sich mehrere Größen zugleich: ${teile.join(", ")}. Alles, was nicht genannt ist, bleibt gleich.`)],
      steps: [schritt("Wie ändert sich der Druck?", [wahl(rng, richtig, falsch.slice(0, 2))], "Überlege für jede Änderung einzeln: Stoßen die Teilchen dann öfter, heftiger oder seltener an die Wand?", `Faktor ${deutsch(fT)} für die Temperatur, ${deutsch(fN)} für die Teilchenzahl, geteilt durch ${deutsch(fV)} für das Volumen.
${richtig}`)],
      context: `druck 3 ${fT} ${fV} ${fN}`,
    };
  }
};

const C_ZU_K = [
  { s: "Wasser siedet bei 100 °C.", c: 100 }, { s: "Wasser gefriert bei 0 °C.", c: 0 }, { s: "An einem Sommertag sind es 32 °C.", c: 32 },
  { s: "In einer Winternacht sind es −12 °C.", c: -12 }, { s: "Im Kühlschrank sind es 5 °C.", c: 5 }, { s: "Ein Backofen heizt auf 220 °C.", c: 220 },
  { s: "Ein Gefrierschrank kühlt auf −18 °C.", c: -18 }, { s: "Der Mensch hat etwa 37 °C.", c: 37 }, { s: "Im Klassenzimmer sind es 21 °C.", c: 21 }, { s: "Trockeneis hat −78 °C.", c: -78 },
];
const K_ZU_C = [
  { s: "Flüssiger Stickstoff siedet bei 77 K.", k: 77 }, { s: "Die Luft im Zimmer hat 293 K.", k: 293 }, { s: "Wasser siedet bei 373 K.", k: 373 },
  { s: "Ein Backofen hat 473 K.", k: 473 }, { s: "Trockeneis hat 195 K.", k: 195 }, { s: "Im Kühlschrank sind es 278 K.", k: 278 },
  { s: "Eine Winternacht hat 263 K.", k: 263 }, { s: "Ein heißer Tee hat 343 K.", k: 343 }, { s: "Eine Kerzenflamme hat etwa 1673 K.", k: 1673 }, { s: "Ein Gas im Versuch hat 310 K.", k: 310 },
];
const skalenS1: Werk = (rng) => {
  const [d, e] = sample(rng, C_ZU_K, 2) as [typeof C_ZU_K[number], typeof C_ZU_K[number]];
  const feld = (c: number, n: string) => zahlFeld(c + 273, "K", { tolerance: 0.5, label: `$T_${n} =$`, fehler: [{ wert: c - 273, frage: "Du hast 273 abgezogen. Ist die Kelvin-Zahl größer oder kleiner als die Celsius-Zahl?" }, { wert: c, frage: "Das ist noch die Celsius-Zahl. Wo liegt der Nullpunkt der Kelvin-Skala?" }, { wert: 273 - c, frage: "Prüfe das Vorzeichen: Liegt diese Temperatur über oder unter 0 °C?" }] });
  return {
    intro: [T(`${d.s} ${e.s}`)],
    steps: [schritt("Gib beide Temperaturen in Kelvin an.", [feld(d.c, "1"), feld(e.c, "2")], "Wie viel Kelvin sind 0 °C?", `T_1 = ${deutsch(d.c)} + 273 = ${deutsch(d.c + 273)} K\nT_2 = ${deutsch(e.c)} + 273 = ${deutsch(e.c + 273)} K`)],
    context: `skala 1 ${d.c} ${e.c}`,
  };
};
const skalenS2: Werk = (rng) => {
  const [d, e] = sample(rng, K_ZU_C, 2) as [typeof K_ZU_C[number], typeof K_ZU_C[number]];
  const feld = (k: number, n: string) => zahlFeld(k - 273, "°C", { tolerance: 0.5, label: `$\\vartheta_${n} =$`, fehler: [{ wert: k + 273, frage: "Du hast 273 addiert. Ist die Celsius-Zahl größer oder kleiner als die Kelvin-Zahl?" }, { wert: k, frage: "Das ist noch die Kelvin-Zahl. Um wie viel sind die Skalen verschoben?" }, { wert: 273 - k, frage: "Du hast in der falschen Reihenfolge abgezogen. Liegt die Temperatur über oder unter 273 K?" }] });
  return {
    intro: [T(`${d.s} ${e.s}`)],
    steps: [schritt("Gib beide Temperaturen in Grad Celsius an.", [feld(d.k, "1"), feld(e.k, "2")], "Wie viel Grad Celsius sind 273 K?", `ϑ_1 = ${deutsch(d.k)} − 273 = ${deutsch(d.k - 273)} °C\nϑ_2 = ${deutsch(e.k)} − 273 = ${deutsch(e.k - 273)} °C`)],
    context: `skala 2 ${d.k} ${e.k}`,
  };
};
const skalenS3: Werk = (rng) => {
  const a = pick(rng, [-30, -20, -15, -10, -5, 0, 5, 10]);
  const b = pick(rng, [20, 25, 30, 40, 60, 80, 100]);
  const kalt = rng() < 0.5;
  const [von, nach] = kalt ? [b, a] : [a, b];
  const diff = Math.abs(b - a);
  return {
    intro: [T(`Ein Gas wird von ${deutsch(von)} °C auf ${deutsch(nach)} °C ${kalt ? "abgekühlt" : "erwärmt"}.`)],
    steps: [
      schritt("Um wie viel Kelvin ändert sich die Temperatur?", [zahlFeld(diff, "K", { tolerance: 0.5, label: "$\\Delta T =$", fehler: [{ wert: Math.abs(Math.abs(b) - Math.abs(a)), frage: "Hast du das Minuszeichen beachtet? Zähle die Grad von der einen zur anderen Temperatur." }, { wert: diff + 273, frage: "Ein Temperaturunterschied von 1 °C ist 1 K. Muss man beim Unterschied 273 addieren?" }] })], "Ein Temperaturunterschied von 1 °C ist genau 1 K.", `ΔT = ${deutsch(Math.max(a, b))} °C − (${deutsch(Math.min(a, b))} °C) = ${deutsch(diff)} K`),
      schritt("Welche Kelvin-Temperatur hat das Gas am Ende?", [zahlFeld(nach + 273, "K", { tolerance: 0.5, label: "$T =$", fehler: [{ wert: nach - 273, frage: "Du hast 273 abgezogen. Ist die Kelvin-Zahl größer oder kleiner als die Celsius-Zahl?" }, { wert: nach, frage: "Das ist noch die Celsius-Zahl. Wo liegt der Nullpunkt der Kelvin-Skala?" }] })], `Wie viel Kelvin sind ${deutsch(nach)} °C?`, `T = ${deutsch(nach)} + 273 = ${deutsch(nach + 273)} K`),
    ],
    context: `skala 3 ${von} ${nach}`,
  };
};

// ---------------------------------------------------------------------------
// 4.2 Eine Gleichung für den Druck

const DRUCK_FA = [
  { s: "Eine Kiste drückt mit 600 N auf eine Fläche von 0,25 m².", f: 600, a: 0.25 },
  { s: "Ein Schrank drückt mit 1200 N auf eine Fläche von 0,4 m².", f: 1200, a: 0.4 },
  { s: "Ein Mensch drückt mit 700 N auf seine Schuhsohlen mit zusammen 0,05 m².", f: 700, a: 0.05 },
  { s: "Ein Mensch mit Schneeschuhen drückt mit 700 N auf 0,35 m² Schnee.", f: 700, a: 0.35 },
  { s: "Ein Auto drückt mit 12 000 N auf die Aufstandsflächen der Reifen von zusammen 0,08 m².", f: 12000, a: 0.08 },
  { s: "Ein Ziegelstein drückt mit 25 N auf eine Fläche von 0,02 m².", f: 25, a: 0.02 },
  { s: "Ein Elefant drückt mit 50 000 N auf seine Fußsohlen mit zusammen 0,5 m².", f: 50000, a: 0.5 },
  { s: "Ein Sessel drückt mit 400 N auf seine vier Füße mit zusammen 0,01 m².", f: 400, a: 0.01 },
  { s: "Ein Rucksack drückt mit 90 N auf eine Fläche von 0,06 m².", f: 90, a: 0.06 },
  { s: "Ein Klavier drückt mit 2500 N auf Rollen mit zusammen 0,005 m².", f: 2500, a: 0.005 },
];
const druckBerechnenS1: Werk = (rng) => {
  const roh = pick(rng, DRUCK_FA);
  const fak = pick(rng, [0.8, 1, 1.2]);
  const d = { ...roh, f: Math.round(roh.f * fak), s: roh.s.replace(/mit [\d ]+ N/, `mit ${deutsch(Math.round(roh.f * fak))} N`) };
  const gen = rechne({
    kontext: `druck 1 ${d.f} ${d.a}`,
    aufgabe: `${d.s} Wie groß ist der Druck?`,
    gegeben: [G("F", "Kraft", d.f, "N"), G("A", "Fläche", d.a, "m²")],
    gesucht: ["p", "Druck", "Pa"],
    formel: F("p = F / A", "F/A", ["p", "F", "A"], [
      { gleichung: "p = F · A", grund: "Eine größere Fläche verteilt die Kraft. Wird der Druck dann größer?" },
      { gleichung: "p = A / F", grund: "Eine größere Kraft drückt stärker. Passt das, wenn F im Nenner steht?" },
    ], undefined, "Wie viel Kraft kommt auf einen Quadratmeter?"),
    antwort: "Der Druck beträgt {wert}.",
    antwortsatz: false,
    zusammen: true,
  }, 1, rng);
  return einschaetzen(rng, rechenFehler(gen, () => [
    [d.f * d.a, "Du hast multipliziert. Wird der Druck auf einer größeren Fläche größer oder kleiner?"],
    [d.a / d.f, "Du hast die Fläche durch die Kraft geteilt. Welche Einheit muss herauskommen?"],
  ]), DRUCK_EINSCHAETZEN);
};
const DRUCK_EINSCHAETZEN: Einschaetzung[] = [
  { frage: "Dieselbe Kraft wirkt nun auf die doppelte Fläche. Wie ändert sich der Druck?", richtig: "Er halbiert sich.", falsch: [["Er verdoppelt sich.", "Die Kraft verteilt sich auf mehr Fläche. Kommt dann je Quadratmeter mehr oder weniger an?"], ["Er bleibt gleich.", "In p = F : A steht die Fläche. Ändert sie sich?"]], hint: "Wie viel Kraft kommt jetzt auf jeden Quadratmeter?", weg: "p = F : A. Die doppelte Fläche bedeutet den halben Druck." },
  { frage: "Dieselbe Kraft wirkt nun auf die halbe Fläche. Wie ändert sich der Druck?", richtig: "Er verdoppelt sich.", falsch: [["Er halbiert sich.", "Die Kraft drängt sich auf weniger Fläche. Kommt dann je Quadratmeter mehr oder weniger an?"], ["Er bleibt gleich.", "In p = F : A steht die Fläche. Ändert sie sich?"]], hint: "Wie viel Kraft kommt jetzt auf jeden Quadratmeter?", weg: "p = F : A. Die halbe Fläche bedeutet den doppelten Druck." },
  { frage: "Die Kraft wird dreimal so groß, die Fläche bleibt gleich. Wie ändert sich der Druck?", richtig: "Er wird dreimal so groß.", falsch: [["Er sinkt auf ein Drittel.", "Mehr Kraft auf derselben Fläche: Drückt das stärker oder schwächer?"], ["Er bleibt gleich.", "In p = F : A steht die Kraft. Ändert sie sich?"]], hint: "Wo steht die Kraft in der Formel?", weg: "p = F : A. Die dreifache Kraft bedeutet den dreifachen Druck." },
  { frage: "Kraft und Fläche werden beide doppelt so groß. Wie ändert sich der Druck?", richtig: "Er bleibt gleich.", falsch: [["Er verdoppelt sich.", "Auch die Fläche wird größer. Was bewirkt das für sich allein?"], ["Er wird viermal so groß.", "Teilst oder multiplizierst du die beiden Größen in p = F : A?"]], hint: "Rechne F : A mit den doppelten Werten.", weg: "p = F : A. Zähler und Nenner werden verdoppelt, der Quotient bleibt gleich." },
];
/** die Formelwahl entfällt, wenn nur die Grundformel passt */
const ohneFormelwahl = (gen: Gen): Gen => ({ ...gen, steps: gen.steps.filter((st) => !st.instruction.startsWith("Welche Formel")) });
const druckBerechnenS2: Werk = (rng) => {
  const nachF = rng() < 0.5;
  const A_cm2 = pick(rng, [5, 8, 10, 12, 20, 25, 40, 50]);
  const p = pick(rng, [200000, 300000, 400000, 500000, 800000]);
  const Fk = (p * A_cm2) / 10000;
  const a = A_cm2 / 10000;
  if (nachF) {
    return ohneFormelwahl(rechenFehler(rechne({
      kontext: `druck 2 F ${A_cm2} ${p}`,
      aufgabe: `Auf einen Kolben mit ${deutsch(A_cm2)} cm² Fläche wirkt ein Druck von ${deutsch(p)} Pa. Wie groß ist die Kraft auf den Kolben?`,
      gegeben: [G("p", "Druck", p, "Pa"), G("A", "Fläche", A_cm2, "cm²")],
      gesucht: ["F", "Kraft", "N"],
      formel: F("p = F / A", "F/A", ["p", "F", "A"], [], "p*A"),
      antwort: "Die Kraft beträgt {wert}.",
      zusammen: true,
    }, 2, rng), () => [
      [p * A_cm2, "Du hast die Fläche in cm² eingesetzt. Zu welcher Flächeneinheit gehört Pascal?"],
      [p / a, "Du hast geteilt. Wird die Kraft auf einer größeren Fläche größer oder kleiner?"],
    ]));
  }
  return ohneFormelwahl(rechenFehler(rechne({
    kontext: `druck 2 A ${A_cm2} ${p}`,
    aufgabe: `Ein Kolben überträgt ${deutsch(Fk / 1000)} kN bei einem Druck von ${deutsch(p)} Pa. Wie groß ist die Kolbenfläche?`,
    gegeben: [G("F", "Kraft", Fk / 1000, "kN"), G("p", "Druck", p, "Pa")],
    gesucht: ["A", "Fläche", "m²"],
    formel: F("p = F / A", "F/A", ["p", "F", "A"], [], "F/p"),
    antwort: "Die Fläche beträgt {wert}.",
    zusammen: true,
  }, 2, rng), () => [
    [p / Fk, "Du hast den Druck durch die Kraft geteilt. Braucht man bei größerer Kraft mehr oder weniger Fläche?"],
    [p * Fk, "Du hast multipliziert. Wird bei größerem Druck mehr oder weniger Fläche gebraucht?"],
  ]));
};
const STEHEN = [
  { s: "Ein Mädchen steht auf einem Bein, die Sohle hat", m: [45, 50, 55], a: [140, 150, 160] },
  { s: "Ein Junge steht auf Zehenspitzen beider Füße, die Auflagefläche ist zusammen", m: [50, 60, 65], a: [40, 50, 60] },
  { s: "Eine Kiste steht auf dem Boden, ihre Grundfläche ist", m: [20, 30, 40], a: [1200, 1600, 2000] },
  { s: "Eine Person steht auf Skiern, die Auflagefläche ist zusammen", m: [60, 70, 80], a: [2500, 3000, 3500] },
  { s: "Ein Hocker steht auf drei Beinen, die Auflagefläche ist zusammen", m: [5, 6, 8], a: [6, 9, 12] },
];
const druckBerechnenS3: Werk = (rng) => {
  const sz = pick(rng, STEHEN);
  const m = pick(rng, sz.m);
  const a = pick(rng, sz.a);
  return rechenFehler(rechne({
    kontext: `druck 3 ${sz.s.slice(0, 12)} ${m} ${a}`,
    aufgabe: `${sz.s} ${deutsch(a)} cm². Die Masse beträgt ${deutsch(m)} kg, g = 9,81 N/kg. Wie groß ist der Druck auf den Boden?`,
    gegeben: [G("m", "Masse", m, "kg"), G("g", "Ortsfaktor", 9.81, "N/kg"), G("A", "Fläche", a, "cm²")],
    gesucht: ["p", "Druck", "Pa"],
    formel: F("p = m · g / A", "m*g/A", ["p", "m", "g", "A"], [
      { gleichung: "p = m / A", grund: "Der Druck ist Kraft je Fläche. Ist die Masse schon eine Kraft?" },
      { gleichung: "p = A / (m · g)", grund: "Eine größere Gewichtskraft drückt stärker. Passt das, wenn sie im Nenner steht?" },
    ], undefined, "Die Kraft ist die Gewichtskraft m · g."),
    antwort: "Der Druck beträgt {wert}.",
    zusammen: true,
  }, 3, rng), () => [
    [(m * 9.81) / a, "Du hast die Fläche in cm² eingesetzt. Zu welcher Flächeneinheit gehört Pascal?"],
    [m / (a / 10000), "Die Masse ist noch keine Kraft. Mit welcher Kraft drückt der Körper auf den Boden?"],
    [m * 9.81 * (a / 10000), "Du hast mit der Fläche multipliziert. Verteilt eine größere Fläche die Kraft besser oder schlechter?"],
  ]);
};

const umrechnenFehler = (gen: Gen, frage: string): Gen => ({ ...gen, steps: gen.steps.map((st) => mitFehlern(st, (gap) => [10, 0.1, 100, 0.01, 1000, 0.001, 10000, 0.0001].map((f) => [gap.answer * f, frage] as Fehlwert))) });
const einheitFrage = (a: string, b: string) => `Prüfe den Faktor zwischen ${a} und ${b}. Wird die Zahl beim Umrechnen größer oder kleiner?`;
const druckEinheitenS1: Werk = (rng) => {
  const hPa = pick(rng, [980, 995, 1005, 1013, 1020, 1030, 850, 700, 500, 300]);
  const rueck = rng() < 0.5;
  return umrechnenFehler(einheitUmrechnen({ stufe: 1, wert: rueck ? hPa * 100 : hPa, von: rueck ? "Pa" : "hPa", nach: rueck ? "hPa" : "Pa", symbol: "p" }, rng), einheitFrage("hPa", "Pa"));
};
/** Drücke in verschiedenen Einheiten, Wert in Pa zum Ordnen */
const DRUCK_WERTE: [string, number][] = [
  ["300 hPa", 30000], ["80 kPa", 80000], ["0,9 bar", 90000], ["1013 hPa", 101300], ["150 000 Pa", 150000], ["2 bar", 200000],
  ["250 kPa", 250000], ["4000 hPa", 400000], ["6 bar", 600000], ["20 000 Pa", 20000], ["700 kPa", 700000], ["0,5 bar", 50000],
];
const druckEinheitenS2: Werk = (rng) => {
  const bar = pick(rng, [1.5, 2, 2.2, 2.5, 3, 3.5, 4, 6, 8]);
  const ziel = pick(rng, ["kPa", "hPa", "Pa"] as const);
  const faktor = { kPa: 100, hPa: 1000, Pa: 100000 }[ziel];
  const rueck = rng() < 0.5;
  const um = umrechnenFehler(einheitUmrechnen({ stufe: 2, wert: rueck ? bar * faktor : bar, von: rueck ? ziel : "bar", nach: rueck ? "bar" : ziel, symbol: "p" }, rng), einheitFrage("bar", ziel));
  const werte = sample(rng, DRUCK_WERTE, 4).sort((a, b) => a[1] - b[1]);
  const ordnung = schritt("Ordne die Drücke vom kleinsten zum größten.", [ordnen(rng, werte.map((w) => w[0]), "vom kleinsten zum größten Druck")], "Rechne alle Werte in dieselbe Einheit um. 1 bar sind 1000 hPa.", werte.map(([t, pa]) => (t.endsWith(" Pa") ? t : `${t} = ${deutsch(pa, 6)} Pa`)).join("\n"));
  return { ...um, steps: [...um.steps, ordnung] };
};
const DRUCK_GROESSEN = [
  { links: "Luftdruck auf Meereshöhe", rechts: "etwa 1000 hPa" }, { links: "Luftdruck auf der Zugspitze", rechts: "etwa 700 hPa" },
  { links: "Autoreifen (Überdruck)", rechts: "etwa 2,5 bar" }, { links: "Rennradreifen (Überdruck)", rechts: "etwa 8 bar" },
  { links: "Pressluftflasche beim Tauchen", rechts: "etwa 200 bar" }, { links: "fast leerer Raum im Labor", rechts: "fast 0 Pa" },
  { links: "Luftdruck in 10 km Flughöhe", rechts: "etwa 260 hPa" }, { links: "Gesamtdruck in 10 m Wassertiefe", rechts: "etwa 2 bar" },
];
const druckEinheitenS3: Werk = (rng) => {
  const paare = sample(rng, DRUCK_GROESSEN, 4);
  return {
    intro: [T("Ordne jedem Beispiel den passenden Druck zu.")],
    steps: [schritt("Ordne zu.", [zuordnen(rng, paare)], "Beginne mit dem Luftdruck: etwa 1 bar. Was ist deutlich größer, was kleiner?", paare.map((p) => `${p.links}: ${p.rechts}`).join("\n"))],
    context: `druck-einheiten 3 ${paare.map((p) => p.links.slice(0, 8)).join("|")}`,
  };
};

type Lage = "ueber" | "unter" | "gleich";
const LAGE_TEXT: Record<Lage, string> = { ueber: "Überdruck.", unter: "Unterdruck.", gleich: "Genau der Luftdruck." };
const LAGE_SZENEN: { s: string; z: Lage }[] = [
  { s: "Innen in einem prall aufgepumpten Fahrradreifen.", z: "ueber" },
  { s: "Innen in einer geschüttelten, noch verschlossenen Sprudelflasche.", z: "ueber" },
  { s: "In der Luft in einem Fußball, der hart aufgepumpt ist.", z: "ueber" },
  { s: "Unter einem Saugnapf, der fest an der Fliese hält.", z: "unter" },
  { s: "In einem Einmachglas, das heiß verschlossen wurde und abgekühlt ist.", z: "unter" },
  { s: "In einer zugehaltenen Spritze, deren Kolben herausgezogen wird.", z: "unter" },
  { s: "In einer offenen, leeren Trinkflasche auf dem Tisch.", z: "gleich" },
  { s: "In einem Fahrradreifen, dessen Ventil schon lange offen ist.", z: "gleich" },
  { s: "In einem Zimmer bei weit geöffnetem Fenster, ohne Wind.", z: "gleich" },
];
const LAGE_GRUND: Record<Lage, string> = {
  ueber: "Müsste die Luft dort hinausdrängen, sobald man eine Öffnung schafft?",
  unter: "Würde von außen Luft hineinströmen, sobald man eine Öffnung schafft?",
  gleich: "Ist dieser Raum mit der Umgebung verbunden, sodass sich die Drücke ausgleichen?",
};
const lageEinzel = (rng: Rng, d: (typeof LAGE_SZENEN)[number]): Gen => ({
  intro: [T(d.s)],
  steps: [schritt("Herrscht dort Überdruck, Unterdruck oder genau der Luftdruck?", [wahl(rng, LAGE_TEXT[d.z], (["ueber", "unter", "gleich"] as const).filter((z) => z !== d.z).map((z) => WG(LAGE_TEXT[z], LAGE_GRUND[d.z])))], "Was würde geschehen, wenn man dort eine kleine Öffnung schafft?", d.z === "ueber" ? "Die Luft drängt hinaus: Der Druck ist größer als der Luftdruck." : d.z === "unter" ? "Luft strömt von außen hinein: Der Druck ist kleiner als der Luftdruck." : "Der Raum ist mit der Umgebung verbunden: Die Drücke sind gleich.")],
  context: `ueberdruck 1 ${d.s}`,
});
const ueberS1 = zweiSzenen(LAGE_SZENEN, lageEinzel, "ueberdruck 1");
const ueberS2: Werk = (rng) => {
  const grob = rng() < 0.4;
  const teil = grob ? 0.5 : 0.2;
  const max = grob ? 10 : 4;
  const wert = Number((teil * (2 + Math.floor(rng() * (max / teil - 3)))).toFixed(1));
  const ganz = Math.floor(wert + 1e-9);
  const striche = Math.round((wert - ganz) / teil);
  const geraet: Content = { t: "skala", geraet: { art: "zeiger", einheit: "bar", bereiche: [{ max, teile: 20, zahlenJe: grob ? 4 : 5 }], bereich: 0, wert }, caption: "Manometer (Überdruck)" };
  return {
    intro: [T(`Das Bild zeigt das Manometer ${grob ? "einer Standpumpe für Rennräder" : "an einem Kompressor"}.`)],
    steps: [schritt("Welchen Überdruck zeigt das Manometer?", [geraet, zahlFeld(wert, "bar", { label: "$p_{ü} =$", tolerance: teil / 2, fehler: [{ wert: ganz + striche * 0.1, frage: "Prüfe, wie viel bar ein kleiner Teilstrich wert ist. Zähle die Striche zwischen zwei Zahlen." }, { wert: ganz + striche, frage: "Ein kleiner Teilstrich ist weniger als 1 bar. Wie viel ist er wert?" }] })], "Wie viele kleine Teilstriche liegen zwischen zwei Zahlen?", `Ein Teilstrich ist ${deutsch(teil)} bar. Der Zeiger steht bei ${deutsch(wert)} bar.`)],
    context: `ueberdruck 2 ${grob} ${wert}`,
  };
};
const ueberS3: Werk = (rng) => {
  const art = pick(rng, ["ueber", "unter", "anzeige"] as const);
  const luft = pick(rng, [0.96, 0.98, 1.0, 1.02]);
  const frage = (intro: string, anweisung: string, wert: number, label: string, fehler: { wert: number; frage: string }[], hint: string, weg: string, ctx: string): Gen => ({
    intro: [T(intro)],
    steps: [schritt(anweisung, [zahlFeld(wert, "bar", { label, tolerance: 0.011, fehler })], hint, weg)],
    context: `ueberdruck 3 ${ctx}`,
  });
  if (art === "ueber") {
    const anz = pick(rng, [1.2, 1.5, 1.8, 2.0, 2.2, 2.5, 3.0, 3.5]);
    const abs = r3(anz + luft);
    return frage(`Das Manometer am Autoreifen zeigt ${deutsch(anz)} bar Überdruck. Der Luftdruck beträgt ${deutsch(luft)} bar.`, "Wie groß ist der Druck im Reifen insgesamt (absoluter Druck)?", abs, "$p =$", [{ wert: anz, frage: "Das ist nur der Überdruck. Welcher Druck wirkt zusätzlich schon ohne Aufpumpen?" }, { wert: r3(anz - luft), frage: "Ist der Druck im Reifen kleiner als der Überdruck? Muss man den Luftdruck abziehen oder addieren?" }], "Das Manometer zeigt nur, um wie viel der Druck größer ist als der Luftdruck.", `p = ${deutsch(anz)} bar + ${deutsch(luft)} bar = ${deutsch(abs)} bar`, `ueber ${anz} ${luft}`);
  }
  if (art === "unter") {
    const u = pick(rng, [0.1, 0.2, 0.3, 0.4, 0.5, 0.6]);
    const abs = r3(luft - u);
    return frage(`In einem Vakuumbeutel herrscht ${deutsch(u)} bar Unterdruck. Der Luftdruck beträgt ${deutsch(luft)} bar.`, "Wie groß ist der Druck im Beutel insgesamt (absoluter Druck)?", abs, "$p =$", [{ wert: r3(luft + u), frage: "Du hast addiert. Ist der Druck bei Unterdruck größer oder kleiner als der Luftdruck?" }, { wert: u, frage: "Das ist nur der Unterschied zum Luftdruck. Wie viel Druck bleibt im Beutel?" }], "Unterdruck bedeutet: Der Druck ist kleiner als der Luftdruck.", `p = ${deutsch(luft)} bar − ${deutsch(u)} bar = ${deutsch(abs)} bar`, `unter ${u} ${luft}`);
  }
  const d = pick(rng, [-0.6, -0.4, -0.3, -0.2, 0.5, 1.2, 1.8, 2.4]);
  const abs = r3(luft + d);
  return frage(`In einem Behälter herrscht ein absoluter Druck von ${deutsch(abs)} bar. Der Luftdruck beträgt ${deutsch(luft)} bar, ein Unterdruck wird negativ angezeigt.`, "Was zeigt ein Manometer, das gegen den Luftdruck misst?", r3(d), "$p_{ü} =$", [{ wert: r3(-d), frage: "Prüfe das Vorzeichen: Ist der Druck im Behälter größer oder kleiner als der Luftdruck?" }, { wert: r3(abs + luft), frage: "Du hast addiert. Das Manometer zeigt nur den Unterschied zum Luftdruck." }, { wert: abs, frage: "Das ist der absolute Druck. Was zeigt das Manometer, wenn innen genau der Luftdruck herrscht?" }], "Das Manometer zeigt den Unterschied zum Luftdruck.", `p_ü = ${deutsch(abs)} bar − ${deutsch(luft)} bar = ${deutsch(r3(d))} bar`, `anzeige ${d} ${luft}`);
};

const KOLBEN = [
  { s: "Auf einen Kolben mit 0,02 m² wirkt ein Druck von", p: [200000, 300000, 400000, 500000] },
  { s: "Auf den Kolben einer Hebebühne mit 0,05 m² wirkt ein Druck von", p: [400000, 600000, 800000, 1000000] },
  { s: "Auf die Tür einer Taucherglocke mit 1,2 m² wirkt ein Überdruck von", p: [50000, 100000, 150000, 200000] },
  { s: "Auf einen Spritzenkolben mit 0,0004 m² wirkt ein Überdruck von", p: [50000, 100000, 200000, 150000] },
  { s: "Auf den Kolben eines Wagenhebers mit 0,003 m² wirkt ein Druck von", p: [2000000, 3000000, 4000000] },
  { s: "Auf ein Fenster mit 1,5 m² wirkt bei Sturm ein Überdruck von", p: [500, 1000, 1500] },
];
const kraftS1: Werk = (rng) => {
  const k = pick(rng, KOLBEN);
  const p = pick(rng, k.p);
  const A = Number(k.s.match(/(\d+(,\d+)?) m²/)![1]!.replace(",", "."));
  const gen = rechne({
    kontext: `kraft 1 ${k.s.slice(0, 14)} ${p}`,
    aufgabe: `${k.s} ${deutsch(p)} Pa. Wie groß ist die Kraft?`,
    gegeben: [G("p", "Druck", p, "Pa"), G("A", "Fläche", A, "m²")],
    gesucht: ["F", "Kraft", "N"],
    formel: F("F = p · A", "p*A", ["F", "p", "A"], [
      { gleichung: "F = p / A", grund: "Auf eine größere Fläche wirkt bei gleichem Druck mehr Kraft. Passt das, wenn A im Nenner steht?" },
      { gleichung: "F = A / p", grund: "Bei größerem Druck wird die Kraft größer. Passt das, wenn p im Nenner steht?" },
    ], undefined, "Druck ist Kraft je Fläche. Wie viel Kraft kommt dann auf die ganze Fläche?"),
    antwort: "Die Kraft beträgt {wert}.",
    antwortsatz: false,
    zusammen: true,
  }, 1, rng);
  return einschaetzen(rng, rechenFehler(gen, () => [
    [p / A, "Du hast durch die Fläche geteilt. Wirkt auf eine größere Fläche mehr oder weniger Kraft?"],
    [A / p, "Du hast die Fläche durch den Druck geteilt. Welche Einheit muss herauskommen?"],
  ]), KRAFT_EINSCHAETZEN);
};
const KRAFT_EINSCHAETZEN: Einschaetzung[] = [
  { frage: "Der Druck bleibt gleich, die Fläche wird doppelt so groß. Wie ändert sich die Kraft?", richtig: "Sie verdoppelt sich.", falsch: [["Sie halbiert sich.", "Auf jeden Quadratmeter wirkt gleich viel. Was bewirken mehr Quadratmeter?"], ["Sie bleibt gleich.", "In F = p · A steht die Fläche. Ändert sie sich?"]], hint: "Wie viel Kraft kommt auf jeden Quadratmeter, und wie viele sind es?", weg: "F = p · A. Die doppelte Fläche bedeutet die doppelte Kraft." },
  { frage: "Die Fläche bleibt gleich, der Druck sinkt auf die Hälfte. Wie ändert sich die Kraft?", richtig: "Sie halbiert sich.", falsch: [["Sie verdoppelt sich.", "Jeder Quadratmeter bekommt weniger ab. Wird die Kraft dann größer?"], ["Sie bleibt gleich.", "In F = p · A steht der Druck. Ändert er sich?"]], hint: "Wo steht der Druck in der Formel?", weg: "F = p · A. Der halbe Druck bedeutet die halbe Kraft." },
  { frage: "Der Druck bleibt gleich, die Fläche wird dreimal so groß. Wie ändert sich die Kraft?", richtig: "Sie wird dreimal so groß.", falsch: [["Sie sinkt auf ein Drittel.", "Wirkt auf eine größere Fläche mehr oder weniger Kraft?"], ["Sie bleibt gleich.", "In F = p · A steht die Fläche. Ändert sie sich?"]], hint: "Wie oft passt die alte Fläche in die neue?", weg: "F = p · A. Die dreifache Fläche bedeutet die dreifache Kraft." },
  { frage: "Der Druck wird doppelt so groß, die Fläche halb so groß. Wie ändert sich die Kraft?", richtig: "Sie bleibt gleich.", falsch: [["Sie verdoppelt sich.", "Auch die Fläche ändert sich. Was bewirkt das für sich allein?"], ["Sie halbiert sich.", "Auch der Druck ändert sich. Was bewirkt das für sich allein?"]], hint: "Rechne p · A mit den neuen Werten.", weg: "F = p · A. Faktor 2 und Faktor 0,5 heben sich auf." },
];
const kraftS2: Werk = (rng) => {
  const innen = pick(rng, [50000, 60000, 70000, 80000]);
  const aussen = pick(rng, [100000, 101000, 102000]);
  const A = pick(rng, [30, 40, 50, 60, 80]);
  const a = A / 10000;
  return rechenFehler(rechne({
    kontext: `kraft 2 ${innen} ${aussen} ${A}`,
    aufgabe: `In einem Einmachglas herrschen nach dem Abkühlen ${deutsch(innen, 6)} Pa, außen ${deutsch(aussen, 6)} Pa. Der Deckel hat ${deutsch(A)} cm². Mit welcher Kraft wird der Deckel insgesamt angedrückt?`,
    gegeben: [G("p_a", "Druck außen", aussen, "Pa"), G("p_i", "Druck innen", innen, "Pa"), G("A", "Fläche", A, "cm²")],
    gesucht: ["F", "Kraft", "N"],
    formel: F("F = (p_a − p_i) · A", "(p_a - p_i)*A", ["F", "p_a", "p_i", "A"], [
      { gleichung: "F = p_a · A", grund: "Von innen drückt auch noch Luft gegen den Deckel. Wird das berücksichtigt?" },
      { gleichung: "F = (p_a + p_i) · A", grund: "Innen und außen drücken in entgegengesetzte Richtungen. Darf man die Drücke dann addieren?" },
    ], undefined, "Welcher Druckunterschied wirkt auf den Deckel?"),
    antwort: "Der Deckel wird mit {wert} angedrückt.",
    zusammen: true,
  }, 2, rng), () => [
    [aussen * a, "Von innen drückt auch noch Gas gegen den Deckel. Hast du das berücksichtigt?"],
    [(aussen + innen) * a, "Innen und außen drücken in entgegengesetzte Richtungen. Darf man die Drücke addieren?"],
    [(aussen - innen) * A, "Du hast die Fläche in cm² eingesetzt. Zu welcher Flächeneinheit gehört Pascal?"],
  ]);
};
const kraftS3: Werk = (rng) => {
  const A = pick(rng, [10, 20, 25, 40, 50]);
  const pu = pick(rng, [20000, 40000, 50000, 80000, 100000]);
  const a = A / 10000;
  return rechenFehler(rechne({
    kontext: `kraft 3 ${A} ${pu}`,
    aufgabe: `Ein Kolben mit ${deutsch(A)} cm² Fläche schließt ein Gas mit ${deutsch(pu)} Pa Überdruck ein. Auf den Kolben wird ein Gewichtsstück gelegt. Welche Masse muss es haben, damit der Kolben in Ruhe bleibt? g = 9,81 N/kg.`,
    gegeben: [G("p", "Überdruck", pu, "Pa"), G("A", "Fläche", A, "cm²"), G("g", "Ortsfaktor", 9.81, "N/kg")],
    gesucht: ["m", "Masse", "kg"],
    formel: F("m = p · A / g", "p*A/g", ["m", "p", "A", "g"], [
      { gleichung: "m = p · A · g", grund: "Gewichtskraft und Druckkraft müssen gleich groß sein. Steht g dann im Zähler oder im Nenner?" },
      { gleichung: "m = p / (A · g)", grund: "Eine größere Kolbenfläche trägt bei gleichem Druck mehr. Passt das, wenn A im Nenner steht?" },
    ], undefined, "Welche zwei Kräfte sind im Gleichgewicht gleich groß?"),
    antwort: "Das Gewichtsstück muss {wert} haben.",
    zusammen: true,
  }, 3, rng), () => [
    [pu * a, "Das ist die Kraft in Newton. Welche Masse hat diese Gewichtskraft?"],
    [pu * a * 9.81, "Du hast mit g multipliziert. Wie kommt man von der Gewichtskraft zur Masse?"],
    [(pu * A) / 9.81, "Du hast die Fläche in cm² eingesetzt. Zu welcher Flächeneinheit gehört Pascal?"],
  ]);
};

// ---------------------------------------------------------------------------
// 4.3 Die absolute Temperatur

const NULL_L1: (Frage & { gruppe: string })[] = [
  { gruppe: "celsius", frage: "Bei welcher Temperatur liegt der absolute Nullpunkt?", richtig: "Bei −273 °C.", falsch: [WG("Bei 0 °C.", "Bei 0 °C gefriert Wasser. Bewegen sich dort die Teilchen noch?"), WG("Bei −100 °C.", "Trockeneis ist schon −78 °C kalt, flüssiger Stickstoff −196 °C. Ist bei −100 °C Schluss?")], hint: "Wie viel Grad Celsius entsprechen 0 K?", erklaerung: "Der absolute Nullpunkt liegt bei −273 °C, das sind 0 K." },
  { gruppe: "kelvin", frage: "Welcher Kelvin-Wert gehört zum absoluten Nullpunkt?", richtig: "0 K", falsch: [WG("273 K", "273 K sind 0 °C. Ist das der tiefste mögliche Wert?"), WG("−273 K", "Die Kelvin-Skala beginnt am tiefsten Punkt. Gibt es negative Kelvin-Werte?")], hint: "Wo beginnt die Kelvin-Skala?", erklaerung: "Die Kelvin-Skala beginnt am absoluten Nullpunkt: 0 K." },
  { gruppe: "celsius", frage: "Ergänze: „Kälter als … kann kein Körper werden.“", richtig: "−273 °C", falsch: [WG("0 °C", "Es gibt viel kältere Stoffe als Eis. Was ist die tiefste mögliche Temperatur?"), WG("−1000 °C", "Unterhalb von −273 °C gibt es keine Temperatur. Warum?")], hint: "Was geschieht mit der Teilchenbewegung beim Abkühlen?", erklaerung: "Bei −273 °C ruhen die Teilchen fast. Langsamer geht es nicht, also auch nicht kälter." },
  { gruppe: "kelvin", frage: "Gibt es negative Temperaturen in Kelvin?", richtig: "Nein, die Skala beginnt bei 0 K.", falsch: [WG("Ja, wie bei Celsius gibt es Minusgrade.", "Die Kelvin-Skala beginnt am absoluten Nullpunkt. Kann es darunter etwas geben?"), WG("Ja, wenn man nur stark genug kühlt.", "Beim Kühlen werden die Teilchen langsamer. Kann etwas noch langsamer sein als in Ruhe?")], hint: "Wo beginnt die Kelvin-Skala?", erklaerung: "Die Kelvin-Skala beginnt am absoluten Nullpunkt. Negative Kelvin-Werte gibt es nicht." },
  { gruppe: "schritt", frage: "Wie groß ist ein Temperaturschritt von 1 K im Vergleich zu 1 °C?", richtig: "Genau gleich groß.", falsch: [WG("273-mal so groß.", "Die Skalen sind nur verschoben, nicht gestreckt. Wie groß sind die Schritte dann?"), WG("Halb so groß.", "Von 0 °C bis 100 °C sind es 273 K bis 373 K. Wie viele Kelvin sind das?")], hint: "Wie viele Kelvin liegen zwischen 273 K und 373 K?", erklaerung: "Beide Skalen haben gleich große Schritte. Sie sind nur um 273 verschoben." },
  { gruppe: "druck", frage: "Ergänze: „Bei 0 K ist der Gasdruck …“", richtig: "0 Pa", falsch: [WG("so groß wie der Luftdruck", "Woher kommt der Gasdruck? Gibt es bei 0 K noch Stöße?"), WG("am größten", "Bei tiefer Temperatur stoßen die Teilchen schwächer. Am größten?")], hint: "Woher kommt der Gasdruck?", erklaerung: "Bei 0 K stoßen die Teilchen nicht mehr an die Wand. Der Gasdruck wäre 0 Pa." },
  { gruppe: "ruhe", frage: "Worauf beruht der Nullpunkt der Kelvin-Skala?", richtig: "Auf dem Ruhen der Teilchen.", falsch: [WG("Auf dem Gefrierpunkt des Wassers.", "Der Gefrierpunkt des Wassers ist der Nullpunkt der Celsius-Skala. Was ist bei 0 K besonders?"), WG("Auf dem Siedepunkt des Wassers.", "Bei 100 °C siedet Wasser. Was ist bei 0 K besonders?")], hint: "Was geschieht mit den Teilchen bei 0 K?", erklaerung: "Der Nullpunkt der Kelvin-Skala ist die tiefste mögliche Temperatur. Dort ruhen die Teilchen." },
  { gruppe: "rechnen", frage: "Flüssiger Stickstoff hat −196 °C. Wie viele Kelvin sind das?", richtig: "77 K", falsch: [WG("469 K", "Du hast 273 zu 196 addiert. Liegt flüssiger Stickstoff über oder unter 0 °C?"), WG("−196 K", "Negative Kelvin-Werte gibt es nicht. Wie rechnet man um?")], hint: "Rechne T = ϑ + 273.", erklaerung: "T = −196 + 273 = 77 K." },
];
/** zwei Fragen, deren Antworten sich nicht gegenseitig verraten */
const nullS1: Werk = (rng) => {
  const [a, b] = sample(rng, [...new Set(NULL_L1.map((f) => f.gruppe))], 2) as [string, string];
  const je = [a, b].map((g) => pick(rng, NULL_L1.filter((f) => f.gruppe === g)));
  return fragen(je, rng, 2);
};
const NULL_L2: Frage[] = [
  { frage: "Wie bewegen sich die Teilchen eines Gases bei 0 K?", richtig: "Sie bewegen sich nicht mehr.", falsch: [WG("Sie fliegen sehr schnell.", "Je tiefer die Temperatur, desto langsamer die Teilchen. Was gilt beim tiefsten Wert?"), WG("Sie werden kleiner und kleiner.", "Die Teilchen behalten ihre Größe. Was geschieht mit ihrer Bewegung?")], hint: "Was bedeutet die Temperatur für die Bewegung der Teilchen?", erklaerung: "Bei 0 K ruhen die Teilchen. Langsamer geht es nicht." },
  { frage: "Ein Gas wird von 300 K auf 150 K abgekühlt. Was geschieht mit den Teilchen?", richtig: "Sie werden langsamer.", falsch: [WG("Sie bleiben gleich schnell.", "Die Temperatur sinkt. Was bedeutet das für die Bewegung der Teilchen?"), WG("Sie stehen still.", "150 K sind noch weit über 0 K. Stehen die Teilchen dann schon still?")], hint: "Was bedeutet eine tiefere Temperatur für die Teilchen?", erklaerung: "Die Teilchen werden langsamer, bewegen sich aber noch. Still stünden sie erst bei 0 K." },
  { frage: "Warum kann ein Körper nicht kälter als 0 K werden?", richtig: "Langsamer als Stillstand geht nicht.", falsch: [WG("Weil Thermometer nicht tiefer reichen.", "Es geht nicht um das Messgerät. Was geschieht mit den Teilchen bei 0 K?"), WG("Weil dort alles gefriert.", "Gefrieren gibt es schon bei viel höheren Temperaturen. Was ist bei 0 K besonders?")], hint: "Was tun die Teilchen bei 0 K?", erklaerung: "Bei 0 K ruhen die Teilchen. Eine noch geringere Bewegung gibt es nicht." },
  { frage: "Bei welcher Temperatur bewegen sich die Teilchen eines Gases am schnellsten?", richtig: "Bei 400 K.", falsch: [WG("Bei 100 °C.", "100 °C sind 373 K. Ist das mehr oder weniger als 400 K?"), WG("Bei 50 K.", "50 K liegen nahe am Nullpunkt. Sind die Teilchen dort schnell?")], hint: "Rechne beide Temperaturen in Kelvin und vergleiche.", erklaerung: "100 °C sind 373 K. Bei 400 K sind die Teilchen also am schnellsten." },
  { frage: "Ein Gas nähert sich dem absoluten Nullpunkt. Was geschieht mit dem Druck bei gleichem Volumen?", richtig: "Er geht gegen 0 Pa.", falsch: [WG("Er steigt stark an.", "Die Teilchen werden langsamer. Stoßen sie dann heftiger an die Wand?"), WG("Er bleibt gleich.", "Die Stöße werden immer schwächer. Kann der Druck gleich bleiben?")], hint: "Wie stoßen langsame Teilchen an die Wand?", erklaerung: "Die Teilchen werden immer langsamer und stoßen immer schwächer. Der Druck geht gegen 0 Pa." },
  { frage: "Ein Gas wird im Labor auf 3 K abgekühlt. Was gilt für seine Teilchen?", richtig: "Sie bewegen sich sehr langsam.", falsch: [WG("Sie bewegen sich gar nicht.", "3 K sind etwas mehr als 0 K. Stehen sie dann ganz still?"), WG("Sie bewegen sich sehr schnell.", "3 K sind sehr kalt. Was bedeutet das für die Bewegung?")], hint: "Wie nah liegt 3 K am Nullpunkt?", erklaerung: "3 K liegen knapp über dem Nullpunkt. Die Teilchen bewegen sich sehr langsam, aber nicht gar nicht." },
  { frage: "Was misst die Temperatur im Teilchenmodell?", richtig: "Wie schnell sich die Teilchen bewegen.", falsch: [WG("Wie viele Teilchen das Gas enthält.", "Ein großer und ein kleiner Eimer Wasser können gleich warm sein. Worauf kommt es an?"), WG("Wie groß die einzelnen Teilchen sind.", "Beim Erwärmen werden die Teilchen nicht größer. Was ändert sich?")], hint: "Was ändert sich an den Teilchen, wenn ein Gas wärmer wird?", erklaerung: "Die Temperatur gibt an, wie schnell sich die Teilchen im Mittel bewegen." },
  { frage: "Ein Gas hat 0 °C. Bewegen sich seine Teilchen?", richtig: "Ja, 0 °C sind 273 K.", falsch: [WG("Nein, bei 0 °C ruhen sie.", "0 °C ist der Gefrierpunkt von Wasser, nicht der absolute Nullpunkt. Wie viel Kelvin sind das?"), WG("Nein, das Gas gefriert dort.", "Luft ist bei 0 °C noch gasförmig. Wie viel Kelvin sind 0 °C?")], hint: "Wie viel Kelvin sind 0 °C?", erklaerung: "0 °C sind 273 K, weit über dem Nullpunkt. Die Teilchen bewegen sich lebhaft." },
];
const NULL_L3: Frage[] = [
  { frage: "Warum rechnet man in den Gasgesetzen mit Kelvin statt mit Celsius?", richtig: "Nur dann ist ¤p¤ proportional zu ¤T¤.", falsch: [WG("Weil man in Kelvin genauer messen kann.", "Beide Skalen haben gleich große Schritte. Was ist bei Kelvin am Nullpunkt besonders?"), WG("Weil nur Kelvin gleich große Schritte hat.", "Ein Kelvin ist genauso groß wie ein Grad Celsius. Wo liegt der Unterschied?")], hint: "Wo liegt der Nullpunkt der Kelvin-Skala, und was ist dort der Druck?", erklaerung: "Bei 0 K ist der Druck 0 Pa. Nur in Kelvin geht die Gerade durch den Ursprung, p ist proportional zu T." },
  { frage: "Ein Gas wird bei gleichem Volumen von 20 °C auf 40 °C erwärmt. Verdoppelt sich der Druck?", richtig: "Nein, denn die Kelvin-Temperatur steigt nur von 293 K auf 313 K.", falsch: [WG("Ja, denn die Celsius-Temperatur verdoppelt sich von 20 °C auf 40 °C.", "Rechne in Kelvin. Verdoppelt sich die Temperatur wirklich?"), WG("Ja, denn auch in Kelvin verdoppelt sich die Temperatur ungefähr.", "Rechne 313 : 293. Ist das ungefähr 2?")], hint: "Rechne beide Temperaturen in Kelvin um.", erklaerung: "In Kelvin steigt die Temperatur nur von 293 K auf 313 K, also um etwa 7 %. So steigt auch der Druck." },
  { frage: "Im p-ϑ-Diagramm (Temperatur in °C) ist die Messreihe eine Gerade. Wo schneidet sie die Temperaturachse?", richtig: "Bei etwa −273 °C.", falsch: [WG("Bei 0 °C.", "Bei 0 °C hat ein Gas noch Druck. Wo wäre der Druck null?"), WG("Sie schneidet die Achse nie.", "Verlängere die Gerade nach links. Wo erreicht der Druck null?")], hint: "Bei welcher Temperatur wäre der Gasdruck null?", erklaerung: "Verlängert man die Gerade, erreicht der Druck bei etwa −273 °C den Wert 0 Pa. Das ist der absolute Nullpunkt." },
  { frage: "Was zeigt eine Ursprungsgerade im p-T-Diagramm (T in Kelvin)?", richtig: "p und T sind proportional.", falsch: [WG("p und T sind antiproportional.", "Steigt oder fällt die Gerade? Was bedeutet das?"), WG("p ist unabhängig von T.", "Dann wäre die Linie waagerecht. Ist sie das?")], hint: "Was bedeutet eine Ursprungsgerade für zwei Größen?", erklaerung: "Eine Ursprungsgerade heißt: Verdoppelt sich T, verdoppelt sich p. Die Größen sind proportional." },
  { frage: "Jemand sagt: „Bei 10 °C ist es doppelt so warm wie bei 5 °C.“ Was ist falsch?", richtig: "In Kelvin sind es 283 K und 278 K.", falsch: [WG("Nichts, die Aussage stimmt so.", "Rechne in Kelvin. Ist 283 K das Doppelte von 278 K?"), WG("Es ist sogar viermal so warm.", "Rechne in Kelvin. Wie groß ist das Verhältnis wirklich?")], hint: "Ein Verhältnis von Temperaturen ergibt nur in Kelvin einen Sinn.", erklaerung: "In Kelvin sind es 283 K und 278 K. Der Unterschied beträgt nur knapp 2 %." },
  { frage: "Warum ist die Kelvin-Skala für die Physik zweckmäßig?", richtig: "Ihr Nullpunkt ist der tiefste mögliche Wert.", falsch: [WG("Ihre Schritte sind kleiner als bei Celsius.", "Ein Kelvin ist so groß wie ein Grad Celsius. Was ist der Vorteil?"), WG("Wasser siedet bei genau 100 K.", "Wasser siedet bei 373 K. Was ist der Vorteil der Kelvin-Skala?")], hint: "Was ist bei 0 K besonders?", erklaerung: "Der Nullpunkt der Kelvin-Skala ist der absolute Nullpunkt. So werden Verhältnisse von Temperaturen sinnvoll." },
  { frage: "Ein Gas hat bei 300 K einen Druck von 100 kPa. Bei welcher Temperatur hätte es 200 kPa (gleiches Volumen)?", richtig: "Bei 600 K.", falsch: [WG("Bei 600 °C.", "Verdoppeln muss man die Kelvin-Temperatur. Sind 600 °C das Doppelte von 300 K?"), WG("Bei 150 K.", "Bei höherer Temperatur steigt der Druck. Muss die Temperatur dann sinken?")], hint: "Verdoppelt sich der Druck, wenn sich die Kelvin-Temperatur verdoppelt?", erklaerung: "p ist proportional zu T in Kelvin. Doppelter Druck braucht 600 K." },
  { frage: "Gilt „Doppelte Temperatur, doppelter Druck“ auch in Celsius?", richtig: "Nein, nur in Kelvin.", falsch: [WG("Ja, in jeder Skala.", "Rechne 10 °C und 20 °C in Kelvin um. Verdoppelt sich die Temperatur dann?"), WG("Nur über 100 °C.", "Auch 200 °C und 400 °C sind in Kelvin nicht doppelt. Rechne nach.")], hint: "Rechne 10 °C und 20 °C in Kelvin um.", erklaerung: "Die Proportionalität gilt nur für die Kelvin-Temperatur, weil nur dort bei 0 der Druck 0 ist." },
];

const ORDNEN_TEMP: [text: string, kelvin: number][] = [
  ["−196 °C", 77], ["50 K", 50], ["−150 °C", 123], ["150 K", 150], ["200 K", 200], ["−20 °C", 253], ["0 °C", 273],
  ["20 °C", 293], ["300 K", 300], ["100 °C", 373], ["450 K", 450], ["250 °C", 523], ["600 K", 600],
];
/** vier Temperaturen in beiden Skalen; wer nur die Zahlen vergleicht, ordnet falsch */
const nullS2: Werk = (rng) => {
  let wahlT: [string, number][] = [];
  for (;;) {
    wahlT = sample(rng, ORDNEN_TEMP, 4).sort((a, b) => a[1] - b[1]);
    const zahl = wahlT.map(([t]) => Number(t.split(" ")[0]!.replace("−", "-")));
    const celsius = wahlT.filter(([t]) => t.endsWith("°C")).length;
    if (celsius === 2 && wahlT.every((w, i) => i === 0 || w[1] - wahlT[i - 1]![1] >= 25) && zahl.some((z, i) => i > 0 && z < zahl[i - 1]!)) break;
  }
  const frage = fragen(NULL_L2.filter((f) => !f.frage.includes("am schnellsten")), rng, 1);
  const weg = wahlT.map(([t, k]) => (t.endsWith("K") ? `${t} bleibt ${k} K.` : `${t} sind ${k} K.`)).join("\n");
  return {
    intro: [T("Dasselbe Gas hat nacheinander verschiedene Temperaturen.")],
    steps: [
      schritt("Ordne die Temperaturen: Beginne mit den langsamsten Teilchen.", [ordnen(rng, wahlT.map(([t]) => t), "von den langsamsten zu den schnellsten Teilchen")], "Vergleiche nicht die Zahlen allein. Welche Angaben stehen in derselben Skala?", weg),
      ...frage.steps,
    ],
    context: `null 2 ${wahlT.map(([t]) => t).join("|")} ${frage.context}`,
  };
};

type Modell = "proportional" | "linear" | "quadratisch" | "antiproportional" | "exponentiell";
const KURZ: Record<Modell, string> = {
  proportional: "proportional (Ursprungsgerade)", linear: "Gerade, nicht durch den Ursprung", quadratisch: "proportional zum Quadrat",
  antiproportional: "antiproportional", exponentiell: "stets mit gleichem Faktor",
};
const modellVon = (option: string): Modell => (option.includes("antiproportional") ? "antiproportional" : option.includes("vervierfacht") ? "quadratisch"
  : option.includes("Ursprungsgeraden") ? "proportional" : option.includes("Faktor") ? "exponentiell" : "linear");
/** Schritte einer Messreihe mit kurzen Auswahltexten, eigenen Rückmeldungen und Tipps */
function messSchritte(steps: Step[], o: { gruende: Record<Modell, string>; linTipp?: string; deutungTipp: string }): Step[] {
  return steps.map((st, i) => {
    let neu = st;
    const content = st.content.map((c) => {
      if (c.t !== "choice" || !c.options.some((x) => x.includes("Ursprungsgeraden"))) return c;
      const arten = c.options.map(modellVon);
      return { ...c, options: arten.map((m) => KURZ[m]), mistakes: (c.mistakes ?? []).map((f) => ({ ...f, message: o.gruende[arten[f.option]!] })) };
    });
    neu = { ...neu, content };
    if (o.linTipp && st.instruction.startsWith("Die Punkte liegen nicht auf einer Geraden")) neu = { ...neu, hint: o.linTipp };
    if (i === steps.length - 1) neu = { ...neu, hint: o.deutungTipp };
    return neu;
  });
}

const amontonsS1: Werk = (rng) => {
  const k = pick(rng, [0.2, 0.25, 0.3, 0.4, 0.5, 0.6]);
  const ts = pick(rng, [[200, 250, 300, 350], [250, 300, 350, 400], [280, 320, 360, 400], [300, 350, 400, 450]]);
  const luecke = pick(rng, [1, 2, 3]);
  const ps = ts.map((t) => r3(k * t));
  const rows = ts.map((t, i) => [[`${deutsch(t)}`], [i === luecke ? "?" : `${deutsch(ps[i]!)}`]]);
  return {
    intro: [T("Ein Gas wird in einem fest verschlossenen Gefäß erwärmt. Das Volumen bleibt gleich.")],
    steps: [
      schritt("Wie groß ist der Quotient p/T in der ersten Zeile?", [tabelle(["$T$ in $\\mathsf{K}$", "$p$ in $\\mathsf{kPa}$"], rows, false), zahlFeld(k, "kPa/K", { label: "$\\frac{p}{T} =$", relTolerance: 0.02, fehler: [{ wert: 1 / k, frage: "Du hast T/p gerechnet. Was steht im Quotienten oben?" }] })], "Teile den Druck durch die Temperatur.", `${deutsch(ps[0]!)} kPa : ${deutsch(ts[0]!)} K = ${deutsch(k)} kPa/K`),
      schritt(`Der Quotient ist in jeder Zeile gleich. Welcher Druck fehlt bei ${deutsch(ts[luecke]!)} K?`, [zahlFeld(ps[luecke]!, "kPa", { label: "$p =$", relTolerance: 0.02 })], "p = Quotient mal T.", `p = ${deutsch(k)} kPa/K · ${deutsch(ts[luecke]!)} K = ${deutsch(ps[luecke]!)} kPa`),
    ],
    context: `amontons 1 ${k} ${ts[0]} ${luecke}`,
  };
};
const AMONTONS_SZ = [
  { s: "Ein Autoreifen hat morgens bei 280 K einen Druck von", p: [300, 320, 340], t1: 280, t2: [300, 310, 320] },
  { s: "Eine Spraydose mit Druckluft als Treibgas hat bei 293 K einen Druck von", p: [500, 600, 700], t1: 293, t2: [323, 333, 343] },
  { s: "Der Druckluftkessel einer Werkstatt hat bei 290 K einen Druck von", p: [800, 900, 1000], t1: 290, t2: [260, 270, 310] },
  { s: "Eine leere Glasflasche wird bei 363 K dicht verschlossen. Die trockene Luft darin hat dann einen Druck von", p: [100, 105], t1: 363, t2: [293, 300, 280] },
];
const amontonsS2: Werk = (rng) => {
  const sz = pick(rng, AMONTONS_SZ);
  const p1 = pick(rng, sz.p);
  const t2 = pick(rng, sz.t2);
  return rechenFehler(rechne({
    kontext: `amontons 2 ${sz.t1} ${p1} ${t2}`,
    aufgabe: `${sz.s} ${deutsch(p1)} kPa. Das Volumen bleibt gleich. Wie groß ist der Druck bei ${deutsch(t2)} K?`,
    gegeben: [G("p_1", "Druck vorher", p1, "kPa"), G("T_1", "Temperatur vorher", sz.t1, "K"), G("T_2", "Temperatur nachher", t2, "K")],
    gesucht: ["p_2", "Druck nachher", "kPa"],
    formel: F("p_2 = p_1 · T_2 / T_1", "p_1*T_2/T_1", ["p_2", "p_1", "T_1", "T_2"], [
      { gleichung: "p_2 = p_1 · T_1 / T_2", grund: "Bei höherer Temperatur steigt der Druck. Passt das, wenn T_2 im Nenner steht?" },
      { gleichung: "p_2 = p_1 + T_2 − T_1", grund: "Druck und Temperatur sind proportional. Darf man dann Kelvin zu Kilopascal addieren?" },
    ], undefined, "p/T ist bei gleichem Volumen konstant."),
    antwort: "Der Druck beträgt {wert}.",
    zusammen: true,
  }, 2, rng), () => [
    [(p1 * sz.t1) / t2, "Du hast den Kehrwert des Temperaturverhältnisses benutzt. Steigt oder sinkt der Druck beim Erwärmen?"],
    [(p1 * (t2 - 273)) / (sz.t1 - 273), "Du hast mit Celsius-Werten gerechnet. Auf welcher Skala sind p und T proportional?"],
  ]);
};
/** nur Reihen, deren Werte genau auf dem Achsenraster liegen (Rasterschritt 1, 2 oder 5 mal Zehnerpotenz, höchstens 38 Kästchen) */
function aufRaster(ys: readonly number[]): boolean {
  const ymax = Math.max(...ys);
  const stufen = [1, 2, 5, 10, 20, 50, 100, 200, 500];
  let i = stufen.reduce((best, s, j) => (Math.abs(Math.log(s / (ymax / 20))) < Math.abs(Math.log(stufen[best]! / (ymax / 20))) ? j : best), 0);
  while ((ymax * 1.08) / stufen[i]! > 38) i++;
  return ys.every((y) => Math.abs(y / stufen[i]! - Math.round(y / stufen[i]!)) < 1e-9);
}
const AMONTONS_REIHEN: [number, number[]][] = [0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75, 0.8].flatMap((k) =>
  [[280, 300, 320, 340, 360, 380], [260, 280, 300, 320, 340, 360], [240, 260, 280, 300, 320, 340], [220, 240, 260, 280, 300, 320], [200, 220, 240, 260, 280, 300], [200, 240, 280, 320, 360, 400], [200, 250, 300, 350, 400, 450], [250, 300, 350, 400, 450, 500]]
    .filter((xs) => aufRaster(xs.map((x) => k * x))).map((xs) => [k, xs] as [number, number[]]));
const AMONTONS_ORT = [
  "Ein Gas wird in einem fest verschlossenen Gefäß erwärmt",
  "Trockene Luft in einer dicht verschlossenen Stahlflasche wird langsam erwärmt",
  "Helium in einem festen Metallbehälter wird Schritt für Schritt erwärmt",
];
interface Deutung { frage: string; richtig: string; falsch: { text: string; grund: string }[]; tipp: string }
const AMONTONS_DEUTUNG: Deutung[] = [
  { frage: "Was zeigt die Ursprungsgerade?", richtig: "$p$ ist proportional zur Kelvin-Temperatur $T$.", falsch: [WG("$p$ ist antiproportional zu $T$.", "Die Gerade steigt. Wird $p$ bei höherem $T$ kleiner?"), WG("$p$ ist proportional zur Celsius-Temperatur.", "Bei 0 °C hat das Gas noch Druck. Bei welcher Temperatur ist der Druck 0?")], tipp: "Bei welcher Temperatur auf der waagerechten Achse würde die Gerade den Druck 0 erreichen?" },
  { frage: "Die Kelvin-Temperatur wird verdoppelt. Was folgt aus der Geraden für den Druck?", richtig: "Er wird doppelt so groß.", falsch: [WG("Er wird halb so groß.", "Die Gerade steigt. Wird der Druck beim Erwärmen kleiner?"), WG("Er bleibt gleich.", "Die Gerade steigt. Kann der Druck bei doppelter Temperatur gleich bleiben?")], tipp: "Lies an der Geraden den Druck bei einer Temperatur und bei der doppelten ab." },
  { frage: "Was sagt die Steigung der Geraden aus?", richtig: "Wie stark $p$ je Kelvin steigt.", falsch: [WG("Wie stark $T$ je Kilopascal steigt.", "Was steht im Zähler und was im Nenner der Steigung?"), WG("Wie groß $p$ bei $T$ = 0 K ist.", "Die Steigung beschreibt eine Änderung. Wo liest man den Druck bei 0 K ab?")], tipp: "Was steht an der senkrechten und was an der waagerechten Achse?" },
  { frage: "Wie groß wäre der Druck nach der Geraden bei 0 K?", richtig: "Er wäre 0 kPa.", falsch: [WG("So groß wie beim ersten Messwert.", "Die Gerade fällt nach links weiter. Wo endet sie bei 0 K?"), WG("So groß wie der Luftdruck.", "Verlängere die Gerade nach links. Welchen Punkt an den Achsen erreicht sie?")], tipp: "Verlängere die Gerade nach links. Wo schneidet sie die senkrechte Achse?" },
];
const amontonsS3: Werk = (rng) => {
  const [k, xs] = pick(rng, AMONTONS_REIHEN);
  const ort = pick(rng, AMONTONS_ORT);
  const d = pick(rng, AMONTONS_DEUTUNG);
  const a = messreihe({
    aufgabe: `${ort}, das Volumen bleibt gleich. Gemessen werden die Kelvin-Temperatur und der Druck.`,
    stufe: 3,
    x: { symbol: "T", name: "Temperatur", einheit: "K" },
    y: { symbol: "p", name: "Druck", einheit: "kPa" },
    xs,
    modell: "proportional",
    params: [k],
    rauschen: 0.004,
    steigung: { einheit: "kPa/K", symbol: "k" },
    deutung: { frage: d.frage, richtig: d.richtig, falsch: d.falsch },
  }, rng);
  return {
    intro: a.intro,
    steps: messSchritte(a.steps, {
      gruende: {
        proportional: "",
        linear: "Teile p durch T in zwei weit entfernten Zeilen. Sind die Quotienten verschieden?",
        quadratisch: "Vergleiche zwei Zeilen: Wächst p viel stärker als T?",
        antiproportional: "Wird p in der Tabelle kleiner, wenn T größer wird?",
        exponentiell: "Schau auf die Abstände von p bei gleichen Schritten von T. Ändern sie sich stark?",
      },
      deutungTipp: d.tipp,
    }),
    context: `amontons 3 ${k} ${xs[0]} ${xs[5]} ${ort.slice(0, 8)} ${AMONTONS_DEUTUNG.indexOf(d)}`,
  };
};

// ---------------------------------------------------------------------------
// 4.4 Das allgemeine Gasgesetz

const vFaktorText = (f: number) => (f === 2 ? "verdoppelt" : f === 3 ? "verdreifacht" : f === 4 ? "vervierfacht" : f === 0.5 ? "halbiert" : f === 1 / 3 ? "auf ein Drittel verkleinert" : "geviertelt");
const boyleS1: Werk = (rng) => {
  const fV = pick(rng, [2, 3, 4, 0.5, 1 / 3, 0.25]);
  const p1 = pick(rng, [80, 100, 120, 150, 200]);
  const wer = pick(rng, ["In einer zugehaltenen Spritze", "In einer zugehaltenen Luftpumpe", "In einem Zylinder mit beweglichem Kolben"]);
  const p2 = r3(p1 / fV);
  const o = (p: number) => `${deutsch(p)} kPa`;
  return {
    intro: [T(`${wer} hat die Luft einen Druck von ${deutsch(p1)} kPa. Das Volumen wird ${vFaktorText(fV)}, die Temperatur bleibt gleich.`)],
    steps: [schritt("Wie groß ist der Druck danach?", [wahl(rng, o(p2), [
      WG(o(r3(p1 * fV)), "Bei kleinerem Volumen stoßen die Teilchen öfter an die Wand. Passt deine Richtung dazu?"),
      WG(o(p1), "Das Volumen ändert sich. Bleibt dann die Zahl der Stöße an die Wand gleich?"),
    ])], "Bei gleicher Temperatur gilt p · V = konstant.", `p · V bleibt gleich: Das Volumen wird ${vFaktorText(fV)}, also ändert sich der Druck umgekehrt auf ${o(p2)}.`)],
    context: `boyle 1 ${fV} ${p1} ${wer.slice(0, 10)}`,
  };
};
const boyleS2: Werk = (rng) => {
  const p1 = pick(rng, [100, 120, 150, 200, 250]);
  const v1 = pick(rng, [2, 3, 4, 5, 6]);
  const v2 = pick(rng, [1, 1.5, 2.5, 8, 10].filter((v) => v !== v1));
  const nachV = rng() < 0.5;
  if (nachV) {
    const p2 = r3((p1 * v1) / v2);
    return rechenFehler(rechne({
      kontext: `boyle 2 V ${p1} ${v1} ${v2}`,
      aufgabe: `Ein Gas hat bei ${deutsch(v1)} L einen Druck von ${deutsch(p1)} kPa. Bei gleicher Temperatur ändert sich der Druck auf ${deutsch(p2)} kPa. Wie groß ist das Volumen jetzt?`,
      gegeben: [G("p_1", "Druck vorher", p1, "kPa"), G("V_1", "Volumen vorher", v1, "L"), G("p_2", "Druck nachher", p2, "kPa")],
      gesucht: ["V_2", "Volumen nachher", "L"],
      formel: F("V_2 = p_1 · V_1 / p_2", "p_1*V_1/p_2", ["V_2", "p_1", "V_1", "p_2"], [
        { gleichung: "V_2 = p_2 · V_1 / p_1", grund: "Bei größerem Druck wird das Volumen kleiner. Passt das, wenn p_2 im Zähler steht?" },
        { gleichung: "V_2 = V_1 + p_1 − p_2", grund: "p · V ist konstant. Darf man Liter und Kilopascal addieren?" },
      ], undefined, "Was bleibt bei gleicher Temperatur gleich, wenn sich Druck und Volumen ändern?"),
      antwort: "Das Volumen beträgt {wert}.",
      zusammen: true,
    }, 2, rng), () => [[(p2 * v1) / p1, "Du hast das Druckverhältnis umgedreht. Wird das Volumen bei größerem Druck größer oder kleiner?"]]);
  }
  return rechenFehler(rechne({
    kontext: `boyle 2 p ${p1} ${v1} ${v2}`,
    aufgabe: `Ein Gas hat bei ${deutsch(v1)} L einen Druck von ${deutsch(p1)} kPa. Bei gleicher Temperatur ändert sich das Volumen auf ${deutsch(v2)} L. Wie groß ist der Druck jetzt?`,
    gegeben: [G("p_1", "Druck vorher", p1, "kPa"), G("V_1", "Volumen vorher", v1, "L"), G("V_2", "Volumen nachher", v2, "L")],
    gesucht: ["p_2", "Druck nachher", "kPa"],
    formel: F("p_2 = p_1 · V_1 / V_2", "p_1*V_1/V_2", ["p_2", "p_1", "V_1", "V_2"], [
      { gleichung: "p_2 = p_1 · V_2 / V_1", grund: "Bei kleinerem Volumen wird der Druck größer. Passt das, wenn V_2 im Zähler steht?" },
      { gleichung: "p_2 = p_1 + V_1 − V_2", grund: "p · V ist konstant. Darf man Kilopascal und Liter addieren?" },
    ], undefined, "Was bleibt bei gleicher Temperatur gleich, wenn sich Druck und Volumen ändern?"),
    antwort: "Der Druck beträgt {wert}.",
    zusammen: true,
  }, 2, rng), () => [[(p1 * v2) / v1, "Du hast das Volumenverhältnis umgedreht. Wird der Druck bei größerem Volumen größer oder kleiner?"]]);
};
/** k · 1/V liegt für alle Messstellen genau auf dem Achsenraster; V beginnt bei 1 L, damit die Ursprungsgerade im 1/V-Diagramm einen Anfasser hat */
const BOYLE_REIHEN: [number, number[]][] = [120, 180, 240, 300, 360, 480, 600, 720, 960, 1200].flatMap((k) =>
  [[1, 1.5, 2, 3, 4, 6], [1, 2, 3, 4, 6, 8], [1, 1.5, 2, 3, 5], [1, 2, 3, 4, 5, 6], [1, 2, 4, 5, 8]]
    .filter((xs) => aufRaster(xs.map((x) => k / x))).map((xs) => [k, xs] as [number, number[]]));
const BOYLE_ORT = [
  "Luft in einem Zylinder mit beweglichem Kolben",
  "Helium in einem Versuchszylinder mit Kolben",
  "Trockene Luft in einem großen Messzylinder mit Kolben",
];
const BOYLE_DEUTUNG: Deutung[] = [
  { frage: "Was bedeutet die Steigung der Geraden im p-1/V-Diagramm?", richtig: "Sie ist das konstante Produkt $p \\cdot V$.", falsch: [WG("Sie ist der Druck, wenn das Volumen null ist.", "Kann man das Gas auf das Volumen null zusammendrücken? Was wird aus $p$, wenn $V$ sehr klein wird?"), WG("Sie zeigt, dass $p$ proportional zu $V$ ist.", "Wird der Druck bei größerem Volumen größer oder kleiner?")], tipp: "Was steht an den Achsen? Rechne $p$ geteilt durch $\\frac{1}{V}$." },
  { frage: "Das Volumen wird halbiert. Was folgt aus der Messung für den Druck?", richtig: "Er wird doppelt so groß.", falsch: [WG("Er wird halb so groß.", "Vergleiche zwei Zeilen: Wird der Druck bei kleinerem Volumen kleiner?"), WG("Er bleibt gleich.", "Die Teilchen haben weniger Platz. Bleibt die Zahl der Stöße an die Wand gleich?")], tipp: "Suche in der Tabelle zwei Zeilen, bei denen das eine Volumen halb so groß ist wie das andere." },
  { frage: "Was ergibt $p \\cdot V$ in den Zeilen der Tabelle?", richtig: "Jedes Mal etwa denselben Wert.", falsch: [WG("Bei kleinerem $V$ einen größeren Wert.", "Rechne das Produkt für die erste und die letzte Zeile aus. Wie verschieden sind die Werte?"), WG("Bei größerem $V$ einen größeren Wert.", "Der Druck sinkt, wenn das Volumen wächst. Was folgt dann für das Produkt?")], tipp: "Rechne das Produkt für die erste und die letzte Zeile aus." },
  { frage: "Das Volumen wird auf ein Drittel verkleinert. Wie ändert sich der Druck?", richtig: "Er wird dreimal so groß.", falsch: [WG("Er sinkt auf ein Drittel.", "Bei kleinerem Volumen treffen die Teilchen öfter auf die Wand. Sinkt dann der Druck?"), WG("Er steigt um 3 kPa.", "Vergleiche zwei Zeilen der Tabelle: Wird der Druck um einen festen Betrag größer?")], tipp: "Vergleiche in der Tabelle zwei Zeilen, deren Volumen sich um den Faktor 3 unterscheiden." },
];
const boyleS3: Werk = (rng) => {
  const [k, xs] = pick(rng, BOYLE_REIHEN);
  const ort = pick(rng, BOYLE_ORT);
  const d = pick(rng, BOYLE_DEUTUNG);
  const a = messreihe({
    aufgabe: `${ort} wird langsam zusammengedrückt, die Temperatur bleibt gleich. Gemessen werden Volumen und Druck.`,
    stufe: 3,
    x: { symbol: "V", name: "Volumen", einheit: "L" },
    y: { symbol: "p", name: "Druck", einheit: "kPa" },
    xs,
    modell: "antiproportional",
    params: [k],
    rauschen: 0.004,
    steigung: { einheit: "kPa·L", symbol: "k" },
    deutung: { frage: d.frage, richtig: d.richtig, falsch: d.falsch },
  }, rng);
  return {
    intro: a.intro,
    steps: messSchritte(a.steps, {
      gruende: {
        proportional: "Wird p in der Tabelle größer, wenn V größer wird?",
        linear: "Liegen die Punkte auf einer Geraden? Vergleiche die Abnahme von p am Anfang und am Ende.",
        quadratisch: "Wird p in der Tabelle mit wachsendem V größer oder kleiner?",
        antiproportional: "",
        exponentiell: "Rechne p · V in zwei Zeilen aus. Was fällt dir auf?",
      },
      linTipp: "Wird V doppelt so groß, was geschieht mit p? Welche neue Größe aus V würde sich dann so ändern wie p?",
      deutungTipp: d.tipp,
    }),
    context: `boyle 3 ${k} ${xs.join(",")} ${ort.slice(0, 8)} ${BOYLE_DEUTUNG.indexOf(d)}`,
  };
};

/** Temperaturpaare in K und °C mit verschiedenen Volumenfaktoren (verdoppeln, 1,5-fach, wenig mehr, kleiner) */
const GAY_PAARE: { einheit: "K" | "°C"; t1: number; t2: number }[] = [
  { einheit: "K", t1: 200, t2: 400 }, { einheit: "K", t1: 250, t2: 500 }, { einheit: "K", t1: 200, t2: 300 }, { einheit: "K", t1: 300, t2: 450 },
  { einheit: "K", t1: 400, t2: 300 }, { einheit: "K", t1: 500, t2: 250 },
  { einheit: "°C", t1: 27, t2: 327 }, { einheit: "°C", t1: -23, t2: 227 }, { einheit: "°C", t1: 27, t2: 177 }, { einheit: "°C", t1: 127, t2: 27 },
  { einheit: "°C", t1: 20, t2: 40 }, { einheit: "°C", t1: 10, t2: 20 }, { einheit: "°C", t1: 25, t2: 50 }, { einheit: "°C", t1: 15, t2: 45 },
];
const malSoGross = (f: number) => (Math.abs(f - 1) < 1e-9 ? "Es bleibt gleich groß." : `Es wird ${deutsch(Number(f.toFixed(2)))}-mal so groß.`);
const gayS1: Werk = (rng) => {
  const v1 = pick(rng, [2, 3, 4, 5, 6]);
  const d = pick(rng, GAY_PAARE);
  const zk = (t: number) => (d.einheit === "K" ? t : t + 273);
  const k1 = zk(d.t1), k2 = zk(d.t2), f = k2 / k1;
  const dabei = f > 1 ? "beim Erwärmen" : "beim Abkühlen";
  const falsch: { text: string; grund: string }[] = [];
  const dazu = (wert: number, grund: string) => {
    const text = malSoGross(wert);
    if (wert > 0 && text !== malSoGross(f) && !falsch.some((x) => x.text === text)) falsch.push(WG(text, grund));
  };
  if (d.einheit === "°C" && d.t1 > 0 && d.t2 > 0) dazu(d.t2 / d.t1, `Du hast die Celsius-Zahlen verglichen. Wie viel Kelvin sind ${deutsch(d.t1)} °C und ${deutsch(d.t2)} °C?`);
  dazu(1 / f, `Wird das Gas ${dabei} größer oder kleiner? Prüfe, welche Temperatur im Zähler steht.`);
  dazu(1, "Die Temperatur ändert sich, der Druck bleibt gleich. Kann das Volumen gleich bleiben?");
  return {
    intro: [T(`Ein Gas hat bei ${deutsch(d.t1)} ${d.einheit} ein Volumen von ${deutsch(v1)} L. Bei gleichem Druck ändert sich die Temperatur auf ${deutsch(d.t2)} ${d.einheit}.`)],
    steps: [schritt("Wie ändert sich das Volumen?", [wahl(rng, malSoGross(f), falsch.slice(0, 2))], "Zu welcher Temperatur ist das Volumen proportional? Teile die neue durch die alte.", `In Kelvin ändert sich die Temperatur von ${deutsch(k1)} K auf ${deutsch(k2)} K.\n$V$ ändert sich ${dabei} mit dem Faktor ${deutsch(k2)} : ${deutsch(k1)}, also etwa ${deutsch(Number(f.toFixed(2)))}.`)],
    context: `gay 1 ${d.einheit} ${d.t1} ${d.t2} ${v1}`,
  };
};
const gayS2: Werk = (rng) => {
  const v1 = pick(rng, [2, 2.5, 3, 4, 5]);
  const c1 = pick(rng, [0, 10, 20, 27]);
  const c2 = pick(rng, [-20, 50, 77, 100, 127].filter((c) => c !== c1));
  const t1 = c1 + 273, t2 = c2 + 273;
  const umrechnen = schritt("Rechne beide Temperaturen in Kelvin um.", [
    zahlFeld(t1, "K", { tolerance: 0.5, label: "$T_1 =$", fehler: [{ wert: c1 - 273, frage: "Du hast 273 abgezogen. Ist die Kelvin-Zahl größer oder kleiner?" }] }),
    zahlFeld(t2, "K", { tolerance: 0.5, label: "$T_2 =$", fehler: [{ wert: c2 - 273, frage: "Du hast 273 abgezogen. Ist die Kelvin-Zahl größer oder kleiner?" }] }),
  ], "Wie viel Kelvin sind 0 °C?", `T_1 = ${deutsch(c1)} + 273 = ${deutsch(t1)} K\nT_2 = ${deutsch(c2)} + 273 = ${deutsch(t2)} K`);
  const basis = rechne({
    kontext: `gay 2 ${v1} ${c1} ${c2}`,
    aufgabe: `Ein Gas hat bei ${deutsch(c1)} °C ein Volumen von ${deutsch(v1)} L. Bei gleichem Druck ändert sich die Temperatur auf ${deutsch(c2)} °C. Wie groß ist das Volumen jetzt?`,
    gegeben: [G("V_1", "Volumen vorher", v1, "L"), G("T_1", "Temperatur vorher", t1, "K"), G("T_2", "Temperatur nachher", t2, "K")],
    gesucht: ["V_2", "Volumen nachher", "L"],
    formel: F("V_2 = V_1 · T_2 / T_1", "V_1*T_2/T_1", ["V_2", "V_1", "T_1", "T_2"], [
      { gleichung: "V_2 = V_1 · T_1 / T_2", grund: "Bei höherer Temperatur dehnt sich das Gas aus. Passt das, wenn T_2 im Nenner steht?" },
      { gleichung: "V_2 = V_1 + T_2 − T_1", grund: "V ist proportional zu T. Darf man Liter und Kelvin addieren?" },
    ], undefined, "Bei gleichem Druck ist V/T konstant."),
    antwort: "Das Volumen beträgt {wert}.",
    zusammen: true,
  }, 2, rng);
  const gerechnet = rechenFehler(basis, () => [
    [(v1 * t1) / t2, "Du hast das Temperaturverhältnis umgedreht. Dehnt sich das Gas beim Erwärmen aus?"],
    [c1 !== 0 ? (v1 * c2) / c1 : NaN, "Du hast mit Celsius-Werten gerechnet. Auf welcher Skala ist V zu T proportional?"],
  ]);
  return { intro: basis.intro, steps: [umrechnen, ...gerechnet.steps], context: `gay 2 ${v1} ${c1} ${c2}` };
};
/** Celsius-Temperaturen mit runden Kelvin-Werten: V = c · T liegt ohne Rundung auf einer Geraden durch (−273 | 0) */
const GAY_TEMP = [-23, 27, 77, 127, 177, 227];
const GAY_DEUTUNG: { frage: string; richtig: string; falsch: [string, string][]; tipp: string }[] = [
  { frage: "Jemand sagt: „Bei 0 °C ist die Temperatur $0$. Also muss auch das Volumen $0$ sein.“ Was stimmt?", richtig: "0 °C liegt weit über dem tiefsten Punkt.", falsch: [["Die Messung bei 0 °C ist zu ungenau.", "Die Gerade passt gut zu allen Punkten. Was bedeutet der Nullpunkt der Celsius-Skala?"], ["Bei 0 °C wird das Gas sofort flüssig.", "Luft bleibt bei 0 °C gasförmig. Ist 0 °C die tiefste Temperatur?"]], tipp: "Ist 0 °C die tiefste mögliche Temperatur? Schau, wo die Gerade links endet." },
  { frage: "Wozu ist das Volumen proportional?", richtig: "Zur Temperatur in Kelvin.", falsch: [["Zur Temperatur in Grad Celsius.", "Geht die Gerade im Diagramm durch den Ursprung?"], ["Zum Kehrwert der Temperatur.", "Wird das Volumen beim Erwärmen größer oder kleiner?"]], tipp: "Eine Proportionalität zeigt sich als Gerade durch den Ursprung. Auf welcher Temperaturskala geht sie durch null?" },
  { frage: "Was bedeutet der Schnittpunkt der Geraden mit der ϑ-Achse?", richtig: "Dort beginnt die Kelvin-Skala.", falsch: [["Dort beginnt die Celsius-Skala.", "Bei welcher Temperatur liegt der Nullpunkt der Celsius-Skala?"], ["Dort gefriert das Wasser.", "Lies am Schnittpunkt ab: Liegt er bei 0 °C?"]], tipp: "Welche Temperatur liest du am Schnittpunkt ab? Welche Skala hat dort ihre Null?" },
  { frage: "Man verschiebt die ϑ-Achse, sodass am Schnittpunkt die Null steht. Was gilt dann?", richtig: "Die Gerade geht durch den Ursprung.", falsch: [["Die Gerade wird dabei waagerecht.", "Verschieben ändert die Lage, aber auch die Steigung?"], ["Die Gerade wird dabei zur Hyperbel.", "Ändert eine neue Beschriftung der Achse die Form der Kurve?"]], tipp: "Stell dir vor, die Null der waagerechten Achse liegt am Schnittpunkt. Wo geht die Gerade dann durch?" },
];
const gayS3: Werk = (rng) => {
  const c = pick(rng, [0.006, 0.008, 0.01, 0.012]);
  const weg = pick(rng, GAY_TEMP);
  const temps = GAY_TEMP.filter((t) => t !== weg);
  const vol = (t: number) => Number((c * (t + 273)).toFixed(2));
  const punkte = temps.map((t) => [t, vol(t)] as [number, number]);
  const b = c * 273;
  const yMax = Math.ceil(vol(227) + 0.5);
  const diagramm = (extra: Record<string, unknown>): Content => ({ t: "coord", xMin: -300, xMax: 250, xStep: 25, xLabelEvery: 100, yMin: 0, yMax, yStep: 0.5, yLabelEvery: 1, xLabel: "$ϑ$ in °C", yLabel: "$V$ in L", grid: true, dots: punkte, ...extra }) as Content;
  const werte = tabelle(["$ϑ$ in $\\mathsf{°C}$", "$V$ in $\\mathsf{L}$"], punkte.map(([t, v]) => [[deutsch(t).replace("-", "−")], [deutsch(v)]]), false);
  const gerade = `${c}*x+${b.toFixed(6)}`;
  const d = pick(rng, GAY_DEUTUNG);
  return {
    intro: [T("Ein Gas wird bei gleichem Druck erwärmt. Gemessen werden die Celsius-Temperatur und das Volumen.")],
    steps: [
      schritt("Zeichne die Ausgleichsgerade und verlängere sie bis zur waagerechten Achse.", [werte, diagramm({ draw: [{ gap: "curve", kind: "line", answer: { m: c, b: Number(b.toFixed(6)) }, snap: 0.04, snapY: 0.002, band: { at: [-273, 227], tol: Number((15 * c).toFixed(3)) } }] })], "Die Gerade soll durch alle Messpunkte gehen. Setze P und Q möglichst weit auseinander.", "Die Gerade geht durch die Messpunkte und trifft links die ϑ-Achse bei etwa −273 °C."),
      schritt("Bei welcher Temperatur wäre das Volumen null? Lies an der Geraden ab.", [diagramm({ graphs: [{ fn: gerade }] }), zahlFeld(-273, "°C", { label: "$ϑ_0 =$", tolerance: 16, fehler: [{ wert: 273, frage: "Prüfe das Vorzeichen: Liegt der Schnittpunkt links oder rechts von der Null?" }, { wert: 0, frage: "Bei 0 °C hat das Gas noch Volumen. Wo erreicht die Gerade die Höhe null?" }] })], "Suche die Stelle, an der die Gerade die waagerechte Achse trifft.", "Die Gerade schneidet die ϑ-Achse bei etwa −273 °C. Das ist der absolute Nullpunkt."),
      schritt("Welches Volumen hat das Gas bei 0 °C? Lies an der Geraden ab.", [diagramm({ graphs: [{ fn: gerade }] }), zahlFeld(Number(b.toFixed(2)), "L", { label: "$V_0 =$", tolerance: 0.25 })], "Suche auf der waagerechten Achse die Null und gehe senkrecht bis zur Geraden.", `Bei 0 °C liest man etwa ${deutsch(Number(b.toFixed(1)))} L ab.`),
      schritt(d.frage, [wahl(rng, d.richtig, d.falsch.map(([t, g]) => WG(t, g)))], d.tipp, `${d.richtig} Die Kelvin-Temperatur zählt ab etwa −273 °C.`),
    ],
    context: `gay 3 ${c} ${weg} ${GAY_DEUTUNG.indexOf(d)}`,
  };
};

/** f = Faktor der zusätzlich geänderten Größe; er wird nie gleich dem Faktor aus dem ersten Schritt gewählt */
type Weiter = Einschaetzung & { f: number };
const WIRD: Record<number, string> = { 2: "verdoppelt", 0.5: "halbiert", 3: "verdreifacht" };
const ANTWORT: Record<number, (er: string) => string> = { 2: (er) => `${er} verdoppelt sich.`, 0.5: (er) => `${er} halbiert sich.`, 3: (er) => `${er} wird dreimal so groß.` };
const UMGEKEHRT: Record<number, (er: string) => string> = { 2: (er) => `${er} halbiert sich.`, 0.5: (er) => `${er} verdoppelt sich.`, 3: (er) => `${er} sinkt auf ein Drittel.` };
const weitere = (o: { frage: (wird: string) => string; er: "Er" | "Es"; gegen: boolean; falschRichtung: string; falschGleich: string; hint: string; weg: (f: number) => string }): Weiter[] =>
  [2, 0.5, 3].map((f) => ({
    f,
    frage: o.frage(WIRD[f]!),
    richtig: (o.gegen ? UMGEKEHRT : ANTWORT)[f]!(o.er),
    falsch: [[(o.gegen ? ANTWORT : UMGEKEHRT)[f]!(o.er), o.falschRichtung], [`${o.er} bleibt gleich.`, o.falschGleich]],
    hint: o.hint,
    weg: o.weg(f),
  }));
const ALLG_EINSCHAETZEN: Record<"T" | "p" | "V", Weiter[]> = {
  T: weitere({ frage: (w) => `Jetzt wird das Volumen bei gleicher Temperatur ${w}. Wie ändert sich der Druck?`, er: "Er", gegen: true, falschRichtung: "Mit mehr Platz treffen die Teilchen die Wand seltener, mit weniger Platz öfter. Passt deine Richtung dazu?", falschGleich: "Die Wege zur Wand ändern sich. Bleibt die Zahl der Stöße gleich?", hint: "Wie oft treffen die Teilchen jetzt auf die Wand?", weg: (f) => `Das Produkt aus $p$ und $V$ bleibt gleich. ${f === 0.5 ? "Halbes Volumen, doppelter Druck." : f === 2 ? "Doppeltes Volumen, halber Druck." : "Dreifaches Volumen, ein Drittel des Drucks."}` }),
  p: weitere({ frage: (w) => `Jetzt wird die Kelvin-Temperatur bei gleichem Druck ${w}. Wie ändert sich das Volumen?`, er: "Es", gegen: false, falschRichtung: "Dehnt sich ein Gas beim Erwärmen aus oder zieht es sich zusammen?", falschGleich: "Der Druck soll gleich bleiben, die Teilchen ändern ihr Tempo. Kann $V$ gleich bleiben?", hint: "Was muss bei gleichem Druck gleich bleiben?", weg: (f) => `$V$ geteilt durch $T$ bleibt gleich. ${f === 0.5 ? "Halbes $T$, halbes $V$." : f === 2 ? "Doppeltes $T$, doppeltes $V$." : "Dreifaches $T$, dreifaches $V$."}` }),
  V: weitere({ frage: (w) => `Jetzt wird die Kelvin-Temperatur bei gleichem Volumen ${w}. Wie ändert sich der Druck?`, er: "Er", gegen: false, falschRichtung: "Schnellere Teilchen stoßen heftiger, langsamere schwächer. Passt deine Richtung dazu?", falschGleich: "Die Teilchen ändern ihr Tempo. Bleiben die Stöße gleich?", hint: "Wie stoßen die Teilchen jetzt an die Wand?", weg: (f) => `$p$ geteilt durch $T$ bleibt gleich. ${f === 0.5 ? "Halbes $T$, halber Druck." : f === 2 ? "Doppeltes $T$, doppelter Druck." : "Dreifaches $T$, dreifacher Druck."}` }),
};
const andere = (art: "T" | "p" | "V", faktor: number) => ALLG_EINSCHAETZEN[art].filter((e) => Math.abs(e.f - faktor) > 1e-9);
const allgS1: Werk = (rng) => {
  const art = pick(rng, ["T", "p", "V"] as const);
  const p1 = pick(rng, [100, 150, 200]), v1 = pick(rng, [2, 3, 4]), t1 = pick(rng, [280, 300, 320]);
  if (art === "T") {
    const v2 = pick(rng, [1.5, 5, 6, 8]);
    const gen = rechne({
      kontext: `allg 1 T ${p1} ${v1} ${v2}`,
      aufgabe: `Ein Gas hat bei ${deutsch(v1)} L einen Druck von ${deutsch(p1)} kPa. Bei gleicher Temperatur ändert sich das Volumen auf ${deutsch(v2)} L. Wie groß ist der Druck jetzt?`,
      gegeben: [G("p_1", "Druck vorher", p1, "kPa"), G("V_1", "Volumen vorher", v1, "L"), G("V_2", "Volumen nachher", v2, "L")],
      gesucht: ["p_2", "Druck nachher", "kPa"],
      formel: F("p_2 = p_1 · V_1 / V_2", "p_1*V_1/V_2", ["p_2", "p_1", "V_1", "V_2"], [], undefined, "Bleibt T gleich, ist p · V konstant."),
      antwort: "Der Druck beträgt {wert}.",
      antwortsatz: false,
      zusammen: true,
    }, 1, rng);
    return einschaetzen(rng, rechenFehler(gen, () => [[(p1 * v2) / v1, "Du hast das Volumenverhältnis umgedreht. Wird der Druck bei größerem Volumen größer oder kleiner?"]]), andere("T", v2 / v1));
  }
  if (art === "p") {
    const t2 = pick(rng, [350, 400, 450, 240]);
    const gen = rechne({
      kontext: `allg 1 p ${v1} ${t1} ${t2}`,
      aufgabe: `Ein Gas hat bei ${deutsch(t1)} K ein Volumen von ${deutsch(v1)} L. Der Druck bleibt gleich, die Temperatur ändert sich auf ${deutsch(t2)} K. Wie groß ist das Volumen jetzt?`,
      gegeben: [G("V_1", "Volumen vorher", v1, "L"), G("T_1", "Temperatur vorher", t1, "K"), G("T_2", "Temperatur nachher", t2, "K")],
      gesucht: ["V_2", "Volumen nachher", "L"],
      formel: F("V_2 = V_1 · T_2 / T_1", "V_1*T_2/T_1", ["V_2", "V_1", "T_1", "T_2"], [], undefined, "Bleibt p gleich, ist V/T konstant."),
      antwort: "Das Volumen beträgt {wert}.",
      antwortsatz: false,
      zusammen: true,
    }, 1, rng);
    return einschaetzen(rng, rechenFehler(gen, () => [[(v1 * t1) / t2, "Du hast das Temperaturverhältnis umgedreht. Dehnt sich das Gas beim Erwärmen aus?"]]), andere("p", t2 / t1));
  }
  const t2 = pick(rng, [350, 400, 360, 250]);
  const gen = rechne({
    kontext: `allg 1 V ${p1} ${t1} ${t2}`,
    aufgabe: `Ein Gas in einem festen Behälter hat bei ${deutsch(t1)} K einen Druck von ${deutsch(p1)} kPa. Die Temperatur ändert sich auf ${deutsch(t2)} K. Wie groß ist der Druck jetzt?`,
    gegeben: [G("p_1", "Druck vorher", p1, "kPa"), G("T_1", "Temperatur vorher", t1, "K"), G("T_2", "Temperatur nachher", t2, "K")],
    gesucht: ["p_2", "Druck nachher", "kPa"],
    formel: F("p_2 = p_1 · T_2 / T_1", "p_1*T_2/T_1", ["p_2", "p_1", "T_1", "T_2"], [], undefined, "Bleibt V gleich, ist p/T konstant."),
    antwort: "Der Druck beträgt {wert}.",
    antwortsatz: false,
    zusammen: true,
  }, 1, rng);
  return einschaetzen(rng, rechenFehler(gen, () => [[(p1 * t1) / t2, "Du hast das Temperaturverhältnis umgedreht. Steigt der Druck beim Erwärmen?"]]), andere("V", t2 / t1));
};
const allgS2: Werk = (rng) => {
  const p1 = pick(rng, [100, 120, 150, 200]), v1 = pick(rng, [2, 3, 4, 5]), t1 = pick(rng, [280, 300, 320]);
  const v2 = pick(rng, [1, 1.5, 2.5, 6].filter((v) => v !== v1)), t2 = pick(rng, [350, 400, 450, 260]);
  return rechenFehler(rechne({
    kontext: `allg 2 ${p1} ${v1} ${t1} ${v2} ${t2}`,
    aufgabe: `Ein Gas hat ${deutsch(p1)} kPa, ${deutsch(v1)} L und ${deutsch(t1)} K. Danach hat es ${deutsch(v2)} L und ${deutsch(t2)} K. Wie groß ist der Druck jetzt?`,
    gegeben: [G("p_1", "Druck vorher", p1, "kPa"), G("V_1", "Volumen vorher", v1, "L"), G("T_1", "Temperatur vorher", t1, "K"), G("V_2", "Volumen nachher", v2, "L"), G("T_2", "Temperatur nachher", t2, "K")],
    gesucht: ["p_2", "Druck nachher", "kPa"],
    formel: F("p_2 = p_1 · V_1 · T_2 / (V_2 · T_1)", "p_1*V_1*T_2/(V_2*T_1)", ["p_2", "p_1", "V_1", "T_1", "V_2", "T_2"], [
      { gleichung: "p_2 = p_1 · V_2 · T_2 / (V_1 · T_1)", grund: "Bei kleinerem Volumen steigt der Druck. Passt das, wenn V_2 im Zähler steht?" },
      { gleichung: "p_2 = p_1 · V_1 · T_1 / (V_2 · T_2)", grund: "Bei höherer Temperatur steigt der Druck. Passt das, wenn T_2 im Nenner steht?" },
    ], undefined, "Welcher Ausdruck aus Druck, Volumen und Temperatur bleibt bei einer festen Gasmenge gleich?"),
    antwort: "Der Druck beträgt {wert}.",
    zusammen: true,
  }, 2, rng), () => [
    [(p1 * v2 * t2) / (v1 * t1), "Du hast das Volumenverhältnis umgedreht. Wird der Druck bei kleinerem Volumen größer?"],
    [(p1 * v1 * t1) / (v2 * t2), "Du hast das Temperaturverhältnis umgedreht. Steigt der Druck beim Erwärmen?"],
    [(p1 * v1) / v2, "Hast du auch die Änderung der Temperatur berücksichtigt?"],
    [(p1 * t2) / t1, "Hast du auch die Änderung des Volumens berücksichtigt?"],
  ]);
};
/** Szenen mit zwei geänderten Größen: gesucht ist der Druck oder das Volumen */
interface Anwendung {
  id: string; gesucht: "p_2" | "V_2"; einheitV: string;
  text: (v: { p1: number; v1: number; p2: number; v2: number; c1: number; c2: number }) => string;
  p1: number[]; v1: number[]; p2: number[]; v2: number[]; c1: number[]; c2: number[];
}
const ANWENDUNG: Anwendung[] = [
  { id: "blase", gesucht: "V_2", einheitV: "cm³", p1: [200, 300, 400], v1: [2, 3, 4, 5], p2: [100], v2: [0], c1: [4, 5, 7], c2: [15, 18, 20],
    text: (v) => `Eine Luftblase hat tief im See ${deutsch(v.v1)}\u00a0cm³ bei ${deutsch(v.p1)}\u00a0kPa und ${deutsch(v.c1)}\u00a0°C. Oben herrschen ${deutsch(v.p2)}\u00a0kPa und ${deutsch(v.c2)}\u00a0°C. Wie groß ist ihr Volumen dort?` },
  { id: "ballon", gesucht: "V_2", einheitV: "m³", p1: [100], v1: [2, 3, 4, 5], p2: [40, 50, 60], v2: [0], c1: [15, 17, 20], c2: [-20, -25, -30],
    text: (v) => `Ein Wetterballon hat am Boden ${deutsch(v.v1)}\u00a0m³ bei ${deutsch(v.p1)}\u00a0kPa und ${deutsch(v.c1)}\u00a0°C. In der Höhe herrschen ${deutsch(v.p2)}\u00a0kPa und ${deutsch(v.c2)}\u00a0°C. Wie groß ist sein Volumen dort?` },
  { id: "pumpe", gesucht: "p_2", einheitV: "cm³", p1: [100], v1: [300, 360, 400], p2: [0], v2: [100, 120, 150], c1: [20], c2: [40, 50, 60],
    text: (v) => `In einer Luftpumpe sind ${deutsch(v.v1)}\u00a0cm³ Luft bei ${deutsch(v.p1)}\u00a0kPa und ${deutsch(v.c1)}\u00a0°C. Beim Zusammendrücken auf ${deutsch(v.v2)}\u00a0cm³ erwärmt sie sich auf ${deutsch(v.c2)}\u00a0°C. Wie groß ist der Druck jetzt?` },
  { id: "reifen", gesucht: "p_2", einheitV: "L", p1: [300, 320, 340, 360], v1: [30], p2: [0], v2: [31], c1: [5, 7, 10], c2: [35, 40, 45],
    text: (v) => `Ein Autoreifen hat ${deutsch(v.v1)}\u00a0L Luft bei ${deutsch(v.p1)}\u00a0kPa (absolut) und ${deutsch(v.c1)}\u00a0°C. Nach langer Fahrt sind es ${deutsch(v.v2)}\u00a0L und ${deutsch(v.c2)}\u00a0°C. Wie groß ist der Druck jetzt?` },
];
const allgS3: Werk = (rng) => {
  const sz = pick(rng, ANWENDUNG);
  const w = { p1: pick(rng, sz.p1), v1: pick(rng, sz.v1), p2: pick(rng, sz.p2), v2: pick(rng, sz.v2), c1: pick(rng, sz.c1), c2: pick(rng, sz.c2) };
  const t1 = w.c1 + 273, t2 = w.c2 + 273;
  const kelvinFehler = (c: number): Fehlwert[] => [[c, "Das ist noch die Celsius-Zahl. Wo liegt der Nullpunkt der Kelvin-Skala?"], [c - 273, "Du hast 273 abgezogen. Ist die Kelvin-Zahl größer oder kleiner?"]];
  const umrechnen = mitFehlern(schritt("Rechne beide Temperaturen in Kelvin um.", [
    zahlFeld(t1, "K", { tolerance: 0.5, label: "$T_1 =$" }), zahlFeld(t2, "K", { tolerance: 0.5, label: "$T_2 =$" }),
  ], "Wie viel Kelvin sind 0 °C?", `T_1 = ${deutsch(w.c1)} + 273 = ${deutsch(t1)} K\nT_2 = ${deutsch(w.c2)} + 273 = ${deutsch(t2)} K`), (_, i) => kelvinFehler(i === 0 ? w.c1 : w.c2));
  const druck = sz.gesucht === "p_2";
  const andere = druck ? G("V_2", "Volumen nachher", w.v2, sz.einheitV) : G("p_2", "Druck nachher", w.p2, "kPa");
  const x = druck ? w.v2 : w.p2;
  const ergebnis = (w.p1 * w.v1 * t2) / (x * t1);
  const rechts = `p_1*V_1*T_2/(${andere.symbol}*T_1)`;
  const basis = rechne({
    kontext: `allg 3 ${sz.id} ${w.p1} ${w.v1} ${x} ${w.c1} ${w.c2}`,
    aufgabe: sz.text(w),
    gegeben: [G("p_1", "Druck vorher", w.p1, "kPa"), G("V_1", "Volumen vorher", w.v1, sz.einheitV), G("T_1", "Temperatur vorher", t1, "K"), andere, G("T_2", "Temperatur nachher", t2, "K")],
    gesucht: druck ? ["p_2", "Druck nachher", "kPa"] : ["V_2", "Volumen nachher", sz.einheitV],
    formel: F(`${sz.gesucht} = p_1 · V_1 · T_2 / (${andere.symbol} · T_1)`, rechts, [sz.gesucht, "p_1", "V_1", "T_1", andere.symbol, "T_2"], [
      { gleichung: `${sz.gesucht} = p_1 · V_1 · T_1 / (${andere.symbol} · T_2)`, grund: "Wird ein Gas erwärmt, wachsen Druck oder Volumen. Passt das, wenn T_2 im Nenner steht?" },
      { gleichung: `${sz.gesucht} = ${andere.symbol} · T_2 / (p_1 · V_1 · T_1)`, grund: "Prüfe die Einheit: Kommt dabei die gesuchte Größe heraus?" },
    ], undefined, "Welcher Ausdruck aus Druck, Volumen und Temperatur bleibt bei einer festen Gasmenge gleich?"),
    antwort: druck ? "Der Druck beträgt {wert}." : "Das Volumen beträgt {wert}.",
    zusammen: true,
  }, 3, rng);
  const gerechnet = rechenFehler(basis, () => [
    [(w.p1 * w.v1 * t1) / (x * t2), "Du hast das Temperaturverhältnis umgedreht. Was bewirkt das Erwärmen oder Abkühlen allein?"],
    [(w.p1 * w.v1 * w.c2) / (x * w.c1), "Du hast mit Celsius-Werten gerechnet. Welche Skala braucht das Gasgesetz?"],
    [(w.p1 * w.v1) / x, "Hast du auch die Änderung der Temperatur berücksichtigt?"],
    [(ergebnis * x) / (druck ? w.v1 : w.p1), "Du hast eine der beiden Änderungen ausgelassen. Welche Größen ändern sich alle?"],
  ]);
  return { intro: basis.intro, steps: [umrechnen, ...gerechnet.steps], context: `allg 3 ${sz.id} ${w.p1} ${w.v1} ${x} ${w.c1} ${w.c2}` };
};

/** Diagramme: eine Zustandsänderung in einem der drei Diagramme */
type Prozess = "isotherm" | "isochor" | "isobar";
type Dia = "pV" | "pT" | "VT";
const DIA_NAME: Record<Dia, string> = { pV: "p-V-Diagramm (V nach rechts, p nach oben)", pT: "p-T-Diagramm (T nach rechts, p nach oben)", VT: "V-T-Diagramm (T nach rechts, V nach oben)" };
const FORM: Record<Prozess, Record<Dia, string>> = {
  isotherm: { pV: "eine Hyperbel", pT: "eine senkrechte Linie", VT: "eine senkrechte Linie" },
  isochor: { pV: "eine senkrechte Linie", pT: "eine Ursprungsgerade", VT: "eine waagerechte Linie" },
  isobar: { pV: "eine waagerechte Linie", pT: "eine waagerechte Linie", VT: "eine Ursprungsgerade" },
};
const PROZESS_TEXT: Record<Prozess, string> = { isotherm: "isotherm: $T$ bleibt gleich", isochor: "isochor: $V$ bleibt gleich", isobar: "isobar: $p$ bleibt gleich" };
const diagrammS1: Werk = (rng) => {
  const pr = pick(rng, ["isotherm", "isochor", "isobar"] as const);
  const k = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9]);
  const graph: Content = pr === "isotherm"
    ? { t: "coord", xMin: 0, xMax: 8, yMin: 0, yMax: 8, xStep: 2, yStep: 2, xLabel: "$V$ in L", yLabel: "$p$ in 100 kPa", grid: true, graphs: [{ fn: `${k * 2}/x`, domain: [0.5, 8] }] }
    : pr === "isochor"
      ? { t: "coord", xMin: 0, xMax: 8, yMin: 0, yMax: 8, xStep: 2, yStep: 2, xLabel: "$T$ in 100 K", yLabel: "$p$ in 100 kPa", grid: true, graphs: [{ fn: `${k / 4}*x`, domain: [0, 8] }] }
      : { t: "coord", xMin: 0, xMax: 8, yMin: 0, yMax: 8, xStep: 2, yStep: 2, xLabel: "$T$ in 100 K", yLabel: "$V$ in L", grid: true, graphs: [{ fn: `${k / 4}*x`, domain: [0, 8] }] };
  const grund: Record<Prozess, string> = {
    isotherm: "Bei gleicher Temperatur ist $p \\cdot V$ konstant. Welche Kurve ergibt das im p-V-Diagramm?",
    isochor: "Bei gleichem Volumen ist $p$ proportional zu $T$. Welches Diagramm zeigt p und T?",
    isobar: "Bei gleichem Druck ist $V$ proportional zu $T$. Welches Diagramm zeigt V und T?",
  };
  return {
    intro: [T("Das Diagramm zeigt eine Zustandsänderung eines Gases.")],
    steps: [schritt("Welche Zustandsänderung ist dargestellt?", [graph, wahl(rng, PROZESS_TEXT[pr], (["isotherm", "isochor", "isobar"] as const).filter((x) => x !== pr).map((x) => WG(PROZESS_TEXT[x], grund[x])))], "Welche Größen stehen an den Achsen? Welche dritte Größe bleibt dann gleich?", `Achsen und Form passen zu „${PROZESS_TEXT[pr]}“.`)],
    context: `diagramm 1 ${pr} ${k}`,
  };
};
type Form = "hyperbel" | "ursprung" | "senkrecht" | "waagerecht";
const FORM_ART: Record<string, Form> = { "eine Hyperbel": "hyperbel", "eine Ursprungsgerade": "ursprung", "eine senkrechte Linie": "senkrecht", "eine waagerechte Linie": "waagerecht" };
const ACHSEN: Record<Dia, [string, string]> = { pV: ["$V$", "$p$"], pT: ["$T$", "$p$"], VT: ["$T$", "$V$"] };
/** raster = Wert je Kästchen; die Karten nutzen grobe Kästchen, damit die Achsennamen lesbar bleiben */
const diaBild = (dia: Dia, form: Form, k: number, raster = 2): Content => {
  const [x, y] = ACHSEN[dia];
  const linie = form === "hyperbel" ? { graphs: [{ fn: `${k * 2}/x`, domain: [0.5, 8] as [number, number] }] }
    : form === "ursprung" ? { graphs: [{ fn: `${k / 4}*x`, domain: [0, 8] as [number, number] }] }
      : form === "senkrecht" ? { vlines: [{ x: k, solid: true }] } : { hlines: [{ y: k, solid: true }] };
  return { t: "coord", xMin: 0, xMax: 8, yMin: 0, yMax: 8, xStep: raster, yStep: raster, xLabelEvery: 4, yLabelEvery: 4, xLabel: x, yLabel: y, ...linie };
};
const diagrammS2: Werk = (rng) => {
  const pr = pick(rng, ["isotherm", "isochor", "isobar"] as const);
  // nur Übertragungen, bei denen sich die Form ändert: sonst führt bloßes Abschreiben des Bildes zum Ziel
  const paare = (["pV", "pT", "VT"] as const).flatMap((a) => (["pV", "pT", "VT"] as const).filter((b) => FORM[pr][a] !== FORM[pr][b]).map((b) => [a, b] as [Dia, Dia]));
  const [von, nach] = pick(rng, paare);
  const k = pick(rng, [3, 4, 5, 6]);
  const richtig = FORM_ART[FORM[pr][nach]]!;
  const formen = sample(rng, [richtig, ...sample(rng, (["hyperbel", "ursprung", "senkrecht", "waagerecht"] as const).filter((f) => f !== richtig), 2)], 3) as Form[];
  const kurz = (d: Dia) => DIA_NAME[d].split(" (")[0]!;
  const auswahl: Content = {
    t: "choice", options: ["A", "B", "C"], answer: [formen.indexOf(richtig)], cards: formen.map((f) => diaBild(nach, f, k, 4)),
    mistakes: formen.flatMap((f, option) => (f === richtig ? [] : [{ option, message: `Welche Größe bleibt bei dieser Zustandsänderung gleich? Liegt sie im ${kurz(nach)} auf einer Achse?` }])),
  };
  return {
    intro: [T(`Das erste Bild zeigt eine Zustandsänderung im ${kurz(von)}.`)],
    steps: [schritt(`Welches Bild zeigt dieselbe Änderung im ${kurz(nach)}?`, [diaBild(von, FORM_ART[FORM[pr][von]]!, k), auswahl], `Lies ab, welche Größe im ${kurz(von)} gleich bleibt. Wie sieht das im ${kurz(nach)} aus?`, `${PROZESS_TEXT[pr]}. Im ${kurz(nach)} ergibt das ${FORM[pr][nach]}.`)],
    context: `diagramm 2 ${pr} ${von} ${nach} ${k}`,
  };
};
const ZUSTAND_TEXT = {
  "V+": "Bei gleichem Volumen steigt der Druck: Das Gas wird erwärmt.",
  "V-": "Bei gleichem Volumen sinkt der Druck: Das Gas wird abgekühlt.",
  "p+": "Bei gleichem Druck wächst das Volumen: Das Gas wird erwärmt.",
  "p-": "Bei gleichem Druck sinkt das Volumen: Das Gas wird abgekühlt.",
} as const;
const diagrammS3: Werk = (rng) => {
  const art = pick(rng, ["V+", "V-", "p+", "p-"] as const);
  const [a1, a2] = sample(rng, [1.5, 2, 3, 4, 5, 6, 6.5], 2).sort((x, y) => x - y) as [number, number];
  const fest = pick(rng, [2, 3, 4, 5, 6]);
  const von: [number, number] = art === "V+" ? [fest, a1] : art === "V-" ? [fest, a2] : art === "p+" ? [a1, fest] : [a2, fest];
  const nach: [number, number] = art === "V+" ? [fest, a2] : art === "V-" ? [fest, a1] : art === "p+" ? [a2, fest] : [a1, fest];
  const graph: Content = { t: "coord", xMin: 0, xMax: 8, yMin: 0, yMax: 8, xStep: 2, yStep: 2, xLabel: "$V$ in L", yLabel: "$p$ in 100 kPa", grid: true, lines: [{ points: [von, nach], arrow: true }], points: [{ at: von, label: "A", place: "w" }, { at: nach, label: "B", place: "e" }] };
  const andere = (Object.keys(ZUSTAND_TEXT) as (keyof typeof ZUSTAND_TEXT)[]).filter((x) => x !== art);
  return {
    intro: [T("Das p-V-Diagramm zeigt, wie sich der Zustand eines Gases von A nach B ändert.")],
    steps: [schritt("Was geschieht von A nach B?", [graph, wahl(rng, ZUSTAND_TEXT[art], sample(rng, andere, 2).map((x) => WG(ZUSTAND_TEXT[x], "Welche Größe bleibt im Diagramm gleich, und welche ändert sich in welche Richtung?")))], "Lies ab: Bleibt $V$ gleich oder $p$? Wird die andere Größe größer oder kleiner?", ZUSTAND_TEXT[art])],
    context: `diagramm 3 ${art} ${a1} ${a2} ${fest}`,
  };
};

const IDEAL_KARTEN: KorbKarte[] = [
  { text: "Die Teilchen haben kein eigenes Volumen.", korb: 0 }, { text: "Zwischen den Teilchen wirken keine Anziehungskräfte.", korb: 0 }, { text: "Die Gasgesetze gelten genau.", korb: 0 },
  { text: "Die Teilchen nehmen selbst etwas Platz ein.", korb: 1 }, { text: "Die Teilchen ziehen sich etwas an.", korb: 1 }, { text: "Bei großem Druck weicht $p \\cdot V$ vom konstanten Wert ab.", korb: 1 },
  { text: "Es wird bei tiefer Temperatur flüssig.", korb: 1 },
];
const idealS1: Werk = (rng) => {
  const k = koerbe(rng, ["ideales Gas (Modell)", "reales Gas"], IDEAL_KARTEN, 5);
  return {
    intro: [T("Ordne jede Aussage dem idealen Gas (Modell) oder einem realen Gas zu.")],
    steps: [schritt("Ordne zu.", [k], "Was vernachlässigt das Modell des idealen Gases?", "Das ideale Gas ist ein Modell: Die Teilchen haben kein Volumen und ziehen sich nicht an. Reale Gase weichen davon ab.")],
    context: `ideal 1 ${k.left.join("|")}`,
  };
};
const IDEAL_L2: Frage[] = [
  { frage: "Wann beschreibt das Modell des idealen Gases ein reales Gas gut?", richtig: "Bei kleinem Druck und hoher Temperatur.", falsch: [WG("Bei sehr großem Druck und großer Dichte.", "Bei großem Druck sind die Teilchen dicht gedrängt. Spielt ihr eigenes Volumen dann eine Rolle?"), WG("Kurz bevor sich das Gas verflüssigt.", "Kurz vor dem Verflüssigen ziehen sich die Teilchen merklich an. Passt das zum Modell?")], hint: "Wann sind die Teilchen weit voneinander entfernt und schnell?", erklaerung: "Bei kleinem Druck sind die Abstände groß, bei hoher Temperatur spielt die Anziehung kaum eine Rolle. Dann passt das Modell gut." },
  { frage: "Luft im Zimmer (20 °C, 1 bar): Passt das Modell des idealen Gases?", richtig: "Ja, sehr gut.", falsch: [WG("Nein, gar nicht.", "Die Luftteilchen sind bei 1 bar weit voneinander entfernt. Spielen ihr Volumen und ihre Anziehung dann eine Rolle?"), WG("Nein, Luft ist ein Gemisch.", "Auch die Teilchen eines Gemischs sind weit voneinander entfernt. Worauf kommt es an?")], hint: "Wie groß sind die Abstände der Teilchen bei 1 bar?", erklaerung: "Bei Zimmertemperatur und 1 bar sind die Abstände groß. Luft verhält sich fast wie ein ideales Gas." },
  { frage: "Gas in einer Pressluftflasche mit 200 bar: Was gilt?", richtig: "Es weicht merklich vom Modell ab.", falsch: [WG("Es verhält sich genau ideal.", "Bei 200 bar sind die Teilchen dicht gedrängt. Spielt ihr eigenes Volumen dann noch keine Rolle?"), WG("Es ist schon flüssig.", "Luft bleibt bei Zimmertemperatur auch bei 200 bar gasförmig. Was ändert sich aber?")], hint: "Wie dicht sind die Teilchen bei 200 bar?", erklaerung: "Bei sehr großem Druck nehmen die Teilchen einen merklichen Teil des Volumens ein. Das Modell passt dann nicht mehr genau." },
  { frage: "Warum passt das Modell kurz vor dem Verflüssigen eines Gases schlecht?", richtig: "Die Anziehung wird wichtig.", falsch: [WG("Die Teilchen werden schneller.", "Kurz vor dem Verflüssigen ist es kalt. Sind die Teilchen dann schnell?"), WG("Die Teilchen werden größer.", "Die Teilchen ändern ihre Größe nicht. Was hält sie in einer Flüssigkeit zusammen?")], hint: "Was hält die Teilchen in einer Flüssigkeit zusammen?", erklaerung: "Kurz vor dem Verflüssigen ziehen sich die langsamen Teilchen merklich an. Das Modell vernachlässigt das." },
  { frage: "Was vernachlässigt das Modell des idealen Gases?", richtig: "Eigenvolumen und Anziehung der Teilchen.", falsch: [WG("Die ungeordnete Bewegung der Teilchen.", "Die Bewegung erzeugt den Druck. Kann das Modell sie weglassen?"), WG("Die Stöße der Teilchen an die Gefäßwand.", "Die Stöße erzeugen den Druck. Kann das Modell sie weglassen?")], hint: "Was unterscheidet echte Teilchen von Punkten, die sich nicht beeinflussen?", erklaerung: "Im Modell sind die Teilchen Punkte ohne Volumen, die sich nicht anziehen." },
  { frage: "Helium im Luftballon: Passt das Modell des idealen Gases?", richtig: "Ja, sehr gut.", falsch: [WG("Nein, Helium ist zu leicht.", "Es kommt nicht auf die Masse an. Wie weit sind die Teilchen im Ballon voneinander entfernt?"), WG("Nur unter 0 °C.", "Kälter wird das Modell eher schlechter. Wann passt es gut?")], hint: "Wie dicht sind die Teilchen in einem Luftballon?", erklaerung: "Im Ballon ist der Druck nur wenig größer als der Luftdruck. Helium verhält sich fast ideal." },
  { frage: "Wasserdampf kurz über 100 °C bei 1 bar: Was gilt?", richtig: "Er weicht etwas vom Modell ab.", falsch: [WG("Er verhält sich genau ideal.", "Er steht kurz vor dem Verflüssigen. Spielt die Anziehung dann eine Rolle?"), WG("Er ist schon ein Festkörper.", "Über 100 °C ist Wasser bei 1 bar gasförmig. Was spielt aber kurz vor dem Kondensieren eine Rolle?")], hint: "Wie nah ist der Dampf am Verflüssigen?", erklaerung: "Kurz vor dem Kondensieren ziehen sich die Teilchen merklich an. Das Modell passt nur ungefähr." },
  { frage: "Was ist ein ideales Gas?", richtig: "Ein Modell, kein wirklicher Stoff.", falsch: [WG("Ein besonders reines Gas aus dem Labor.", "Auch reine Gase haben Teilchen mit Volumen. Gibt es ein Gas, dessen Teilchen kein Volumen haben?"), WG("Luft bei 0 °C.", "Luft verhält sich oft fast ideal. Ist sie deshalb das Modell selbst?")], hint: "Gibt es Teilchen ohne eigenes Volumen?", erklaerung: "Das ideale Gas ist ein Modell. Reale Gase verhalten sich unter günstigen Bedingungen fast so." },
];
const idealS3: Werk = (rng) => {
  const k = pick(rng, [150, 180, 200, 240, 300, 360]);
  const ps = pick(rng, [[1, 50, 100, 200, 300], [1, 20, 50, 100, 200]]);
  const abw = pick(rng, [[1, 0.99, 0.97, 0.95, 0.93], [1, 1.0, 1.02, 1.06, 1.1]]);
  const rows = ps.map((p, i) => [[`${deutsch(p)}`], [`${deutsch(r3((k * abw[i]!) / p))}`], [`${deutsch(r3(k * abw[i]!))}`]]);
  const groesser = abw[4]! > 1;
  return {
    intro: [T("Ein reales Gas wird bei gleicher Temperatur immer stärker zusammengedrückt. Die Tabelle zeigt Druck, Volumen und das Produkt $p \\cdot V$.")],
    steps: [
      schritt("Wie verhält sich das Produkt $p \\cdot V$ bei großem Druck?", [tabelle(["$p$ in $\\mathsf{bar}$", "$V$ in $\\mathsf{L}$", "$p \\cdot V$ in $\\mathsf{bar \\cdot L}$"], rows, false), wahl(rng, groesser ? "Es wird größer." : "Es wird kleiner.", [
        WG(groesser ? "Es wird kleiner." : "Es wird größer.", "Vergleiche die letzte Spalte von oben nach unten. In welche Richtung ändern sich die Werte?"),
        WG("Es bleibt genau gleich.", "Vergleiche den ersten und den letzten Wert der letzten Spalte. Sind sie gleich?"),
      ])], "Vergleiche die Werte der letzten Spalte von oben nach unten.", `Bei kleinem Druck ist $p \\cdot V$ fast konstant, bei großem Druck ${groesser ? "wächst" : "sinkt"} es.`),
      schritt("Was ist der Grund für die Abweichung?", [wahl(rng, groesser ? "Die Teilchen nehmen selbst Platz ein." : "Die Teilchen ziehen sich gegenseitig an.", [
        WG(groesser ? "Die Teilchen ziehen sich gegenseitig an." : "Die Teilchen nehmen selbst Platz ein.", groesser ? "Anziehung würde das Gas leichter zusammendrücken lassen. Wird $p \\cdot V$ dann größer?" : "Wenn die Teilchen Platz einnehmen, lässt sich das Gas schwerer zusammendrücken. Wird $p \\cdot V$ dann kleiner?"),
        WG("Die Messung ist falsch.", "Bei kleinem Druck passen die Werte gut. Gibt es eine physikalische Erklärung für die Abweichung bei großem Druck?"),
      ])], "Was vernachlässigt das Modell des idealen Gases?", groesser ? "Bei großem Druck nimmt das Eigenvolumen der Teilchen einen merklichen Teil ein. Das Gas lässt sich schwerer zusammendrücken, $p \\cdot V$ wird größer." : "Die Anziehung der Teilchen lässt das Gas leichter zusammendrücken. $p \\cdot V$ wird kleiner."),
    ],
    context: `ideal 3 ${k} ${groesser} ${ps[1]}`,
  };
};

const TREPPE_KARTEN: KorbKarte[] = [
  { text: "der Luftdruck", korb: 0 }, { text: "die Höhe über dem Erdgeschoss", korb: 0 },
  { text: "der Drucksensor im Tablet", korb: 1 }, { text: "ein Maßband für die Stufenhöhe", korb: 1 },
  { text: "die Temperatur im Treppenhaus", korb: 2 }, { text: "die Lage des Tablets (nicht schwenken)", korb: 2 },
  { text: "der Druck in jedem Stockwerk", korb: 0 }, { text: "eine Barometer-App auf dem Handy", korb: 1 }, { text: "ein Zollstock", korb: 1 },
  { text: "geschlossene Fenster (kein Durchzug)", korb: 2 }, { text: "das Gerät nicht anhauchen", korb: 2 },
];
const SENSOR_KARTEN = ["der Drucksensor im Tablet", "eine Barometer-App auf dem Handy"];
const treppeS1: Werk = (rng) => {
  let k = koerbe(rng, ["wird gemessen", "Messgerät", "soll gleich bleiben"], TREPPE_KARTEN, 6);
  while (!k.left.some((c) => SENSOR_KARTEN.includes(c as string))) k = koerbe(rng, ["wird gemessen", "Messgerät", "soll gleich bleiben"], TREPPE_KARTEN, 6);
  return {
    intro: [T("Im Treppenhaus wird gemessen, wie der Luftdruck mit der Höhe abnimmt.")],
    steps: [schritt("Ordne zu.", [k], "Was misst man, womit misst man, und was darf das Ergebnis nicht verfälschen?", "Gemessen werden Luftdruck und Höhe, mit Drucksensor und Maßband. Temperatur und Lage des Tablets sollen gleich bleiben.")],
    context: `treppe 1 ${k.left.join("|")}`,
  };
};
const treppeS2: Werk = (rng) => {
  const p0 = pick(rng, [995, 1002, 1008, 1013, 1020]);
  const s = pick(rng, [0.11, 0.12, 0.125]);
  const hs = pick(rng, [[3, 6, 9, 12, 15], [4, 8, 12, 16, 20], [3, 6, 9, 12, 15, 18]]);
  const a = messreihe({
    aufgabe: "Trage nun die Druckabnahme D gegenüber dem Erdgeschoss über der Höhe h auf.",
    stufe: 2,
    x: { symbol: "h", name: "Höhe", einheit: "m" },
    y: { symbol: "D", name: "Druckabnahme", einheit: "hPa" },
    xs: hs,
    modell: "proportional",
    params: [s],
    rauschen: 0.02,
    steigung: { einheit: "hPa/m", symbol: "k" },
    deutung: {
      frage: "Was gibt die Steigung an?",
      richtig: "Die Druckabnahme je Meter Höhe.",
      falsch: [
        { text: "Den Luftdruck im Erdgeschoss.", grund: "Welche Einheit hat die Steigung? Ist das die Einheit eines Drucks?" },
        { text: "Die Höhe je Hektopascal Druck.", grund: "Was steht im Zähler und was im Nenner der Steigung?" },
      ],
    },
  }, rng);
  // Drücke mit einer Nachkommastelle, aus genau denselben Werten wie im Diagramm
  const punkte = a.punkte.map(([h, dp]) => [h, Number(dp.toFixed(1))] as const);
  const gesamt = punkte[punkte.length - 1]![1];
  const zeig = (x: number) => x.toFixed(1).replace(".", ",");
  const zeilen = [[0, 0] as const, ...punkte].map(([h, dp]) => [[deutsch(h)], [zeig(p0 - dp)]]);
  const abnahme = schritt("Um wie viel hPa nimmt der Druck vom Erdgeschoss bis ganz oben ab?", [
    tabelle(["Höhe in m", "Druck in hPa"], zeilen, false),
    zahlFeld(gesamt, "hPa", { label: "$D =$", tolerance: 0.05, fehler: [{ wert: -gesamt, frage: "Gefragt ist, um wie viel der Druck abnimmt. Gib den Betrag ohne Vorzeichen an." }, { wert: Number((p0 - gesamt).toFixed(1)), frage: "Das ist der Druck ganz oben. Um wie viel ist er kleiner als unten?" }] }),
  ], "Vergleiche den Druck in der ersten und in der letzten Zeile.", `D = ${zeig(p0)} hPa − ${zeig(p0 - gesamt)} hPa = ${zeig(gesamt)} hPa`);
  return {
    intro: [T("Die Tabelle zeigt Messwerte aus dem Treppenhaus. D ist die Druckabnahme gegenüber dem Erdgeschoss.")],
    steps: [abnahme, ...messSchritte(a.steps, {
      gruende: {
        proportional: "",
        linear: "Teile D durch h in zwei weit entfernten Zeilen. Sind die Quotienten deutlich verschieden?",
        quadratisch: "Vergleiche zwei Zeilen: Wächst D viel stärker als h?",
        antiproportional: "Wird D in der Tabelle kleiner, wenn h größer wird?",
        exponentiell: "Schau auf die Abstände von D bei gleichen Schritten von h. Ändern sie sich stark?",
      },
      deutungTipp: "Welche Einheit hat die Steigung? Lies sie als „so viel je …“.",
    })],
    context: `treppe 2 ${p0} ${s} ${hs[0]} ${hs.length}`,
  };
};
const TREPPE_DEUTUNG: { frage: string; richtig: string; falsch: [string, string][]; weg: string; tipp: string }[] = [
  { frage: "Darf man mit derselben Abnahme je Meter die Höhe eines 5000 m hohen Bergs berechnen?", richtig: "Nein, die Luft wird oben dünner.", falsch: [["Ja, die Luft ist oben gleich dicht.", "Was geschieht mit der Dichte der Luft, wenn man immer höher steigt?"], ["Ja, wenn man sehr genau misst.", "Genaues Messen ändert den Zusammenhang nicht. Gilt er auch in großer Höhe?"]], weg: "Die gleichmäßige Abnahme gilt nur für kleine Höhenunterschiede. Oben ist die Luft dünner, der Druck nimmt je Meter weniger ab.", tipp: "Ist die Luft in 5000 m Höhe noch so dicht wie unten?" },
  { frage: "Warum nimmt der Druck nach oben ab?", richtig: "Über dir liegt weniger Luft.", falsch: [["Oben ist die Schwerkraft fort.", "Auch in 100 m Höhe fällt ein Ball. Was liegt über dir?"], ["Oben sind die Teilchen größer.", "Ändert sich die Größe der Teilchen mit der Höhe? Was liegt über dir?"]], weg: "Der Luftdruck entsteht durch die Luft darüber. Weiter oben ist weniger Luft darüber.", tipp: "Woher kommt der Luftdruck? Was befindet sich über dir?" },
  { frage: "Du misst im Keller statt im Erdgeschoss. Was zeigt der Sensor?", richtig: "Etwas mehr Druck als oben.", falsch: [["Etwas weniger Druck als oben.", "Liegt im Keller mehr oder weniger Luft über dir?"], ["Genau denselben Druck wie oben.", "Der Druck ändert sich mit der Höhe. Ist der Keller gleich hoch?"]], weg: "Unten liegt mehr Luft darüber, der Druck ist etwas größer.", tipp: "Liegt der Keller höher oder tiefer als das Erdgeschoss, und wie viel Luft ist dann über dir?" },
  { frage: "Warum misst man nicht während eines Gewitters mit starkem Wind?", richtig: "Der Luftdruck ändert sich dabei.", falsch: [["Der Sensor misst nur drinnen.", "Der Sensor misst auch draußen. Was ändert sich beim Wetterwechsel?"], ["Das Maßband wird dann länger.", "Kann Wind ein Maßband verlängern? Denke an den Druck."]], weg: "Beim Wetterwechsel ändert sich der Luftdruck selbst. Dann sieht man nicht nur die Wirkung der Höhe.", tipp: "Was ändert sich bei einem Gewitter an der Luft, auch ohne dass du die Höhe wechselst?" },
  { frage: "Zwei Gruppen messen an verschiedenen Tagen. Was kann verschieden sein?", richtig: "Der Druck im Erdgeschoss.", falsch: [["Die Höhe der Stockwerke.", "Ändert sich die Höhe eines Stockwerks von Tag zu Tag?"], ["Die Einheit Hektopascal.", "Eine Einheit ist fest vereinbart. Was hängt vom Wetter ab?"]], weg: "Der Luftdruck hängt vom Wetter ab. Die Abnahme je Meter bleibt fast gleich.", tipp: "Was hängt vom Wetter ab, und was ist an einem Gebäude fest?" },
  { frage: "Was zeigt der Sensor, wenn du auf derselben Treppenstufe stehen bleibst?", richtig: "Fast immer denselben Wert.", falsch: [["Einen stetig sinkenden Wert.", "Ändert sich deine Höhe, wenn du stehen bleibst?"], ["Einen Wert, der auf null sinkt.", "Verschwindet die Luft über dir, wenn du stehen bleibst?"]], weg: "Die Höhe bleibt gleich, also auch der Druck, bis auf kleine Schwankungen.", tipp: "Ändert sich beim Stehenbleiben die Höhe oder die Luft über dir?" },
  { frage: "Warum hält man das Tablet beim Messen still?", richtig: "Bewegte Luft stört den Sensor.", falsch: [["Sonst wird das Tablet schwerer.", "Ändert Bewegen die Masse? Denke an die Luft am Sensor."], ["Sonst ändert sich die Höhe nicht.", "Die Höhe soll an jedem Messpunkt fest sein. Was stört noch?"]], weg: "Schwenken bewegt die Luft am Sensor und ändert kurz den angezeigten Druck.", tipp: "Was macht bewegte Luft direkt am Sensor?" },
  { frage: "Wie kann man die Messung im Treppenhaus verbessern?", richtig: "Jeden Wert mehrmals messen.", falsch: [["Nur einen Wert ganz oben messen.", "Kann ein einzelner Wert Messfehler zeigen?"], ["Die Fenster weit aufmachen.", "Durchzug ändert den Druck am Sensor. Hilft das?"]], weg: "Mehrere Messungen und ein Mittelwert verringern zufällige Abweichungen.", tipp: "Wie gleicht man zufällige Abweichungen einer einzelnen Messung aus?" },
];
const treppeS3: Werk = (rng) => {
  const s = pick(rng, [0.11, 0.12, 0.125]);
  const dp = pick(rng, [5, 6, 8, 9, 10, 12, 15, 18]);
  const h = r3(dp / s);
  const d = pick(rng, TREPPE_DEUTUNG);
  return {
    intro: [T(`Im Treppenhaus nimmt der Luftdruck um ${deutsch(s)} hPa je Meter ab.`)],
    steps: [
      schritt(`Ein Aussichtsturm: Oben zeigt der Sensor ${deutsch(dp)} hPa weniger als unten. Wie hoch ist der Turm etwa?`, [zahlFeld(h, "m", { label: "$h =$", relTolerance: 0.03, fehler: [{ wert: r3(dp * s), frage: "Du hast multipliziert. Wie viele Meter gehören zu 1 hPa Druckabnahme?" }, { wert: r3(s / dp), frage: "Du hast die Abnahme je Meter durch die Druckabnahme geteilt. Wie oft passt die Abnahme je Meter in die ganze Abnahme?" }] })], "Wie viele Meter gehören zu 1 hPa Druckabnahme?", `h = ${deutsch(dp)} hPa : ${deutsch(s)} hPa/m ≈ ${deutsch(h)} m`),
      schritt(d.frage, [wahl(rng, d.richtig, d.falsch.map(([t, g]) => WG(t, g)))], d.tipp, d.weg),
    ],
    context: `treppe 3 ${s} ${dp} ${TREPPE_DEUTUNG.indexOf(d)}`,
  };
};

// ---------------------------------------------------------------------------
// 4.5 Energie und Druck

const ISOBAR_SZ: { s: string; kompr: boolean }[] = [
  { s: "Ein Kolben wird bei gleichem Druck in den Zylinder geschoben und drückt das Gas zusammen.", kompr: true },
  { s: "Ein Gas schiebt bei gleichem Druck einen Kolben aus dem Zylinder heraus.", kompr: false },
  { s: "Ein Gas wird erwärmt, dehnt sich bei gleichem Druck aus und hebt dabei den Kolben.", kompr: false },
  { s: "Ein Gas wird abgekühlt, zieht sich bei gleichem Druck zusammen und der Kolben sinkt ein.", kompr: true },
  { s: "Unter einem beschwerten, frei beweglichen Kolben steht ein Gas. Der Kolben steigt langsam.", kompr: false },
  { s: "Unter einem beschwerten, frei beweglichen Kolben steht ein Gas. Der Kolben sinkt langsam.", kompr: true },
  { s: "Ein Gas wird im Zylinder erhitzt, und der Kolben wandert bei gleichem Druck nach außen.", kompr: false },
  { s: "Der Zylinder mit einem Gas steht in Eiswasser, und der Kolben rutscht bei gleichem Druck nach innen.", kompr: true },
];
const ISOBAR_FEST = [
  "Ein Kolben ist festgeklemmt, das Gas im Zylinder wird erwärmt und sein Druck steigt.",
  "Ein Kolben ist festgeklemmt, das Gas im Zylinder wird abgekühlt und sein Druck sinkt.",
  "Ein Gas in einer starren Stahlflasche wird von der Sonne erwärmt, sein Druck steigt.",
  "Ein Zylinder mit verriegeltem Kolben wird in Eiswasser gestellt, der Druck im Gas sinkt.",
];
const KEINE_ENERGIE = "Über den Kolben oder die Wand wird keine Energie durch Schieben übertragen.";
const isobarFest = (rng: Rng, s: string): Gen => ({
  intro: [T(s)],
  steps: [schritt("Was geschieht am Kolben oder an der Wand?", [wahl(rng, KEINE_ENERGIE, [
    WG("Über den Kolben oder die Wand gelangt durch Schieben Energie in das Gas.", "Der Druck ändert sich zwar. Ändert sich aber auch das Volumen?"),
    WG("Über den Kolben oder die Wand gibt das Gas durch Schieben Energie ab.", "Der Druck ändert sich zwar. Bewegt das Gas dabei etwas?"),
  ])], "Bewegt sich etwas? Ändert sich das Volumen des Gases?", "Nichts bewegt sich, das Volumen bleibt gleich: ΔV = 0. Darum wird durch Schieben keine Energie übertragen.")],
  context: `isobar 1 ${s}`,
});
const isobarEinzel = (rng: Rng, sz: (typeof ISOBAR_SZ)[number]): Gen => {
  const rauf = "Über den Kolben gelangt Energie in das Gas.", ab = "Über den Kolben gibt das Gas Energie ab.";
  return {
    intro: [T(sz.s)],
    steps: [schritt("Was geschieht am Kolben oder an der Wand?", [wahl(rng, sz.kompr ? rauf : ab, [
      WG(sz.kompr ? ab : rauf, sz.kompr ? "Bewegt sich der Kolben ins Gas hinein oder heraus? Wer schiebt dann wen?" : "Bewegt sich der Kolben aus dem Zylinder heraus oder hinein? Wer schiebt dann wen?"),
      WG(KEINE_ENERGIE, "Der Kolben bewegt sich, während Druck auf ihn wirkt. Wird dann Energie übertragen?"),
    ])], "Wird das Gas zusammengedrückt, oder schiebt es selbst den Kolben weg?", sz.kompr ? "Der Kolben schiebt das Gas zusammen. Dabei gelangt über den Kolben Energie in das Gas: ΔE = p · ΔV." : "Das Gas schiebt den Kolben weg. Dabei gibt es über den Kolben Energie ab: ΔE = p · ΔV.")],
    context: `isobar 1 ${sz.s}`,
  };
};
/** eine bewegte Szene, dazu in etwa der Hälfte der Fälle eine mit festem Volumen; die Reihenfolge ist zufällig */
const isobarS1: Werk = (rng) => {
  const [a, b] = sample(rng, ISOBAR_SZ, 2) as [(typeof ISOBAR_SZ)[number], (typeof ISOBAR_SZ)[number]];
  const fest = rng() < 0.5 ? pick(rng, ISOBAR_FEST) : null;
  const paar = [a.s, fest ?? b.s];
  if (rng() < 0.5) paar.reverse();
  const einzeln = (szene: { s: string }) => (szene.s === fest ? isobarFest(rng, szene.s) : isobarEinzel(rng, ISOBAR_SZ.find((x) => x.s === szene.s)!));
  return zweiSzenen(paar.map((x) => ({ s: x })), (_, szene) => einzeln(szene), "isobar 1")(rng);
};
const isobarS2: Werk = (rng) => {
  const p = pick(rng, [1, 1.2, 1.5, 2, 2.5]);
  const dv = pick(rng, [0.2, 0.4, 0.5, 0.8, 1.5]);
  const kompr = rng() < 0.5;
  const pa = r3(p * 100000), m3 = r3(dv / 1000), E = r3(pa * m3);
  const um = (wert: number, von: string, nach: string, symbol: string, hint: string): Step => {
    const st = einheitUmrechnen({ stufe: 2, wert, von, nach, symbol }, rng).steps[0]!;
    return mitFehlern({ ...st, hint }, (gap) => zehner(gap.answer));
  };
  return {
    intro: [T(`Ein Gas wird bei einem gleichbleibenden Druck von ${deutsch(p)}\u00a0bar um ${deutsch(dv)}\u00a0L ${kompr ? "zusammengedrückt" : "ausgedehnt"}.`)],
    steps: [
      um(p, "bar", "Pa", "p", "1 bar sind 100 000 Pa. Wird die Zahl in Pa größer oder kleiner?"),
      um(dv, "L", "m³", "ΔV", "1 m³ sind 1000 L. Wird die Zahl in m³ größer oder kleiner?"),
      schritt("Wie viel Energie wird über den Kolben übertragen?", [zahlFeld(E, "J", { label: "$\\Delta E =$", relTolerance: 0.01, fehler: [{ wert: r3(p * dv), frage: "Mit bar und L kommt noch kein Joule heraus. Welche Werte hast du gerade umgerechnet?" }, { wert: r3(p * m3), frage: "Hier steht p noch in bar. Welchen Wert in Pa hast du vorhin ausgerechnet?" }, ...zehner(E).slice(0, 2).map(([wert, frage]) => ({ wert, frage }))] })], "ΔE = p · ΔV. Setze die umgerechneten Werte in Pa und m³ ein.", `ΔE = ${deutsch(pa, 6)} Pa · ${deutsch(m3)} m³ = ${deutsch(E)} J`),
    ],
    context: `isobar 2 ${p} ${dv} ${kompr}`,
  };
};
/** Überdruck, Volumen und Masse so gekoppelt, dass die Hubhöhe zwischen 2 cm und 50 cm liegt und die Kolbenfläche m · g : Δp zwischen 10 cm² und 300 cm² */
const HUB_FAELLE = [110, 120, 130, 150].flatMap((p) => [0.2, 0.3, 0.5, 0.8, 1, 1.5].flatMap((dv) => [5, 10, 15, 20, 25].map((m) => ({ p, dv, m }))))
  .filter(({ p, dv, m }) => {
    const h = ((p - 100) * dv) / (m * 9.81) * 100, flaeche = (m * 9.81) / ((p - 100) * 1000) * 10000;
    return h >= 2 && h <= 50 && flaeche >= 10 && flaeche <= 300;
  });
const isobarS3: Werk = (rng) => {
  const { p, dv, m } = pick(rng, HUB_FAELLE);
  const E = r3((p - 100) * dv);
  const h = r3((E / (m * 9.81)) * 100);
  return {
    intro: [T(`Unter einem leichten Kolben mit einem Gewichtsstück von ${deutsch(m)}\u00a0kg dehnt sich ein Gas um ${deutsch(dv)}\u00a0L aus. Sein Druck bleibt bei ${deutsch(p)}\u00a0kPa, der Luftdruck außen ist 100\u00a0kPa. Reibung spielt keine Rolle, g = 9,81 N/kg.`)],
    steps: [
      schritt("Wie viel Energie erhält das Gewichtsstück?", [zahlFeld(E, "J", { label: "$E =$", relTolerance: 0.02, fehler: [{ wert: r3(p * dv), frage: "Die Luft draußen drückt von oben auf den Kolben. Welcher Teil des Drucks hebt das Gewichtsstück?" }] })], "Gegen die Außenluft muss das Gas ohnehin schieben. Welcher Druck bleibt für das Gewichtsstück?", `Für das Gewichtsstück bleibt der Druck ${deutsch(p)} kPa − 100 kPa = ${deutsch(p - 100)} kPa.\nE = ${deutsch(p - 100)} kPa · ${deutsch(dv)} L = ${deutsch(E)} J`),
      schritt("Wie hoch wird das Gewichtsstück gehoben?", [zahlFeld(h, "cm", { label: "$h =$", relTolerance: 0.03, fehler: [{ wert: r3((E / m) * 100), frage: "Hast du die Gewichtskraft m · g benutzt oder nur die Masse?" }, { wert: r3(((p * dv) / (m * 9.81)) * 100), frage: "Welche Energie erhält das Gewichtsstück wirklich? Prüfe den ersten Schritt." }] })], "Die Energie steckt danach als Höhenenergie im Gewichtsstück: E = m · g · h.", `h = ${deutsch(E)} J : (${deutsch(m)} kg · 9,81 N/kg) ≈ ${deutsch(r3(h / 100))} m = ${deutsch(h)} cm`),
    ],
    context: `isobar 3 ${p} ${dv} ${m}`,
  };
};

const vpBasis = (extra: Partial<Extract<Content, { t: "coord" }>>): Content => ({ t: "coord", xMin: 0, xMax: 6, xStep: 0.5, xLabelEvery: 1, yMin: 0, yMax: 300, yStep: 25, yLabelEvery: 50, xLabel: "$V$ in L", yLabel: "$p$ in kPa", grid: true, ...extra } as Content);
const flaecheS1: Werk = (rng) => {
  const p = pick(rng, [100, 150, 200, 250]);
  const v1 = pick(rng, [1, 1.5, 2]);
  const v2 = pick(rng, [3, 4, 4.5, 5]);
  const E = p * (v2 - v1);
  const graph = vpBasis({ yStep: 50, yLabelEvery: 100, lines: [{ points: [[v1, p], [v2, p]], dots: true }], polygons: [{ points: [[v1, 0], [v2, 0], [v2, p], [v1, p]] }] });
  return {
    intro: [T("Ein Gas dehnt sich bei gleichem Druck aus.")],
    steps: [schritt("Wie viel Energie gibt das Gas ab?", [graph, zahlFeld(E, "J", { label: "$\\Delta E =$", relTolerance: 0.02, fehler: [{ wert: p * v2, frage: "Wo beginnt die Fläche auf der V-Achse? Bei 0 L war das Gas nie." }] })], "Die Fläche unter der Linie ist ein Rechteck. Lies Breite und Höhe ab. 1 kPa · 1 L sind 1 J.", `ΔE = ${deutsch(p)} kPa · (${deutsch(v2)} L − ${deutsch(v1)} L) = ${deutsch(E)} J`)],
    context: `flaeche 1 ${p} ${v1} ${v2}`,
  };
};
const flaecheS2: Werk = (rng) => {
  const v1 = pick(rng, [1, 1.5, 2]);
  const v2 = pick(rng, [4, 4.5, 5]);
  const p1 = pick(rng, [200, 250, 300]);
  const p2 = pick(rng, [50, 100, 150]);
  const E = ((p1 + p2) / 2) * (v2 - v1);
  const graph = vpBasis({ yMax: 350, yStep: 50, yLabelEvery: 100, lines: [{ points: [[v1, p1], [v2, p2]], dots: true }], polygons: [{ points: [[v1, 0], [v2, 0], [v2, p2], [v1, p1]] }] });
  return {
    intro: [T("Ein Gas dehnt sich aus, dabei sinkt der Druck gleichmäßig.")],
    steps: [schritt("Wie viel Energie gibt das Gas ab?", [graph, zahlFeld(E, "J", { label: "$\\Delta E =$", relTolerance: 0.02, fehler: [{ wert: p1 * (v2 - v1), frage: "Das wäre ein Rechteck bis zum Anfangsdruck. Bleibt der Druck so hoch?" }, { wert: p2 * (v2 - v1), frage: "Das wäre ein Rechteck bis zum Enddruck. Was ist mit dem Dreieck darüber?" }] })], "Die Fläche unter der Linie ist ein Trapez. Rechne mit dem mittleren Druck mal der Volumenänderung.", `ΔE = (${deutsch(p1)} kPa + ${deutsch(p2)} kPa) : 2 · ${deutsch(v2 - v1)} L = ${deutsch(E)} J`)],
    context: `flaeche 2 ${v1} ${v2} ${p1} ${p2}`,
  };
};
const flaecheS3: Werk = (rng) => {
  const hoch = pick(rng, [25, 50]);
  const k = pick(rng, [150, 200, 250, 300]) * (hoch / 25);
  const v1 = pick(rng, [1, 1.5, 2]);
  const v2 = pick(rng, [4, 4.5, 5, 5.5, 6]);
  const E = r3(k * Math.log(v2 / v1));
  const kasten = hoch / 2;
  const graph = vpBasis({ yMax: 12 * hoch, yStep: hoch, yLabelEvery: 2 * hoch, graphs: [{ fn: `${k}/x`, domain: [0.7, 6] }], areas: [{ fn: `${k}/x`, from: v1, to: v2 }] });
  const felder = (st: Step, werte: Fehlwert[]) => mitFehlern(st, () => werte);
  return {
    intro: [T("Ein Gas dehnt sich bei gleicher Temperatur aus.")],
    steps: [
      felder(schritt("Wie viel Energie steht für ein Kästchen?", [zahlFeld(kasten, "J", { label: "$E =$", relTolerance: 0.01 }), graph], "Lies an den Achsen ab, wie breit und wie hoch ein Kästchen ist. 1 kPa · 1 L sind 1 J.", `0,5 L · ${hoch} kPa = ${deutsch(kasten)} J`), [[hoch, "Das ist die Höhe des Kästchens. Wie breit ist es?"], [hoch * 2, "Prüfe die Breite: Wie viele Kästchen passen zwischen 0 L und 1 L?"]]),
      felder(schritt("Schätze die Energie, die das Gas abgibt, durch Kästchenzählen.", [zahlFeld(E, "J", { label: "$\\Delta E =$", relTolerance: 0.12 }), graph], "Zähle die ganzen Kästchen unter der Kurve und fasse angeschnittene zu ganzen zusammen.", `Die Fläche unter der Kurve entspricht etwa ${deutsch(E)} J, also etwa ${deutsch(Math.round(E / kasten))} Kästchen.`), [[Math.round(E / kasten), "Das ist die Zahl der Kästchen. Wie viel Energie steht für jedes?"], [(k / v1) * (v2 - v1), "Das wäre ein Rechteck mit dem Anfangsdruck. Bleibt der Druck so hoch?"], [(k / v2) * (v2 - v1), "Das wäre ein Rechteck mit dem Enddruck. Was liegt zwischen diesem Rechteck und der Kurve?"]]),
    ],
    context: `flaeche 3 ${k} ${v1} ${v2} ${hoch}`,
  };
};

/** Punkte auf der Hyperbel p = k/V für Vielecke */
const bogen = (k: number, von: number, bis: number): [number, number][] => Array.from({ length: 13 }, (_, i) => { const v = von + ((bis - von) * i) / 12; return [r3(v), r3(k / v)]; });
const isothermS1: Werk = (rng) => {
  const p1 = pick(rng, [50, 75, 100, 125, 150]);
  const v1 = pick(rng, [3, 4, 5, 6]);
  const zusammen = rng() < 0.5;
  const v2 = v1 / 2, p2 = 2 * p1, k = p1 * v1;
  const bild = (extra: Partial<Extract<Content, { t: "coord" }>>): Content => vpBasis({ xMax: 7, xStep: 1, yMax: p2 + 100, yStep: 50, yLabelEvery: 100, graphs: [{ fn: `${k}/x`, domain: [v2 * 0.75, v1 + 0.5] }], points: [{ at: [v1, p1], label: "A" }, { at: [v2, p2], label: "B" }], ...extra });
  const karten = [
    { c: bild({ polygons: [{ points: [[v2, 0], [v1, 0], ...bogen(k, v1, v2)] }] }), grund: "" },
    { c: bild({ polygons: [{ points: [[v2, 0], [v1, 0], [v1, p2], [v2, p2]] }] }), grund: "Diese Fläche rechnet die ganze Zeit mit dem größten Druck. Ist der Druck immer so hoch?" },
    { c: bild({ polygons: [{ points: [[0, p1], ...bogen(k, v1, v2), [0, p2]] }] }), grund: "ΔE = p · ΔV. Auf welcher Achse ändert sich das Volumen? Zu welcher Achse gehört dann die Fläche?" },
  ];
  const misch = sample(rng, karten, 3);
  const auswahl: Content = { t: "choice", options: ["Bild 1", "Bild 2", "Bild 3"], cards: misch.map((x) => x.c), answer: [misch.findIndex((x) => !x.grund)], mistakes: misch.flatMap((x, option) => (x.grund ? [{ option, message: x.grund }] : [])) };
  return {
    intro: [T(zusammen ? "Ein Gas wird bei gleicher Temperatur von A nach B zusammengedrückt." : "Ein Gas dehnt sich bei gleicher Temperatur von B nach A aus.")],
    steps: [schritt("Welche gefärbte Fläche gibt die übertragene Energie an?", [auswahl], "ΔE = p · ΔV. Welche Fläche gehört zu allen kleinen Volumenschritten zwischen A und B?", "Die Energie entspricht der Fläche unter der Kurve zwischen den beiden Volumen, bis hinunter zur V-Achse.")],
    context: `isotherm 1 ${p1} ${v1} ${zusammen}`,
  };
};
const isothermS2: Werk = (rng) => {
  const p1 = pick(rng, [50, 100, 150, 200]);
  const v1 = pick(rng, [3, 4, 5, 6]);
  const hoch = rng() < 0.5;
  const v2 = v1 / 2, pB = hoch ? 2 * p1 : p1;
  const E = pB * (v1 - v2);
  const graph = vpBasis({ xMax: 7, xStep: 0.25, yMax: 450, yStep: 50, yLabelEvery: 100, graphs: [{ fn: `${p1 * v1}/x`, label: "A", domain: [v2, v1] }], lines: [{ points: [[v2, pB], [v1, pB]], label: "B", color: "coral", dots: true }] });
  const richtig = hoch ? "Bei Vorgang B." : "Bei Vorgang A.";
  return {
    intro: [T(`A: Ein Gas wird bei gleicher Temperatur zusammengedrückt. B: ${hoch ? "Ein Gas mit höherem Anfangsdruck" : "Dasselbe Gas"} wird bei gleichem Druck um dasselbe Volumen zusammengedrückt.`)],
    steps: [
      schritt("Bei welchem Vorgang wird mehr Energie über den Kolben übertragen?", [wahl(rng, richtig, [
        WG(hoch ? "Bei Vorgang A." : "Bei Vorgang B.", "Vergleiche, welche Linie höher verläuft. Unter welcher liegt dann mehr Fläche?"),
        WG("Bei beiden gleich viel.", "Die Linien verlaufen verschieden hoch. Sind dann die Flächen darunter gleich groß?"),
      ]), graph], "Vergleiche die Flächen unter A und B zwischen denselben Volumen.", `Linie ${hoch ? "B" : "A"} verläuft höher. Die Fläche darunter ist größer.`),
      schritt("Wie viel Energie wird bei Vorgang B übertragen?", [zahlFeld(E, "J", { label: "$\\Delta E_B =$", relTolerance: 0.02, fehler: [{ wert: pB * v1, frage: "Die Fläche beginnt nicht bei 0 L. Um wie viel Liter ändert sich das Volumen?" }, { wert: (hoch ? p1 : 2 * p1) * (v1 - v2), frage: "Auf welcher Höhe liegt die Linie B im Diagramm?" }] }), graph], "Die Fläche unter B ist ein Rechteck. Lies Höhe und Breite ab. 1 kPa · 1 L sind 1 J.", `ΔE_B = ${deutsch(pB)} kPa · ${deutsch(v1 - v2)} L = ${deutsch(E)} J`),
    ],
    context: `isotherm 2 ${p1} ${v1} ${hoch}`,
  };
};
const isothermS3: Werk = (rng) => {
  const p1 = pick(rng, [100, 125, 150, 175, 200]);
  const v1 = pick(rng, [2, 3, 4, 5, 6]);
  const v2 = v1 / 2, k = p1 * v1;
  const E = r3(k * Math.log(2));
  const graph = vpBasis({ xMax: 7, yMax: 2 * p1 + 50, yLabelEvery: 100, graphs: [{ fn: `${k}/x`, domain: [v2, v1] }], areas: [{ fn: `${k}/x`, from: v2, to: v1 }] });
  return {
    intro: [T("Ein Gas wird bei gleicher Temperatur auf die Hälfte zusammengedrückt. Ein Kästchen ist 0,5 L breit und 25 kPa hoch.")],
    steps: [
      schritt("Schätze die Energie, die über den Kolben in das Gas gelangt.", [zahlFeld(E, "J", { label: "$\\Delta E =$", relTolerance: 0.1, fehler: [{ wert: p1 * (v1 - v2), frage: "Das wäre ein Rechteck mit dem Anfangsdruck. Bleibt der Druck so niedrig?" }, { wert: 2 * p1 * (v1 - v2), frage: "Das wäre ein Rechteck mit dem Enddruck. Ist der Druck die ganze Zeit so hoch?" }] }), graph], "Zähle die Kästchen unter der Kurve. Ein Kästchen bedeutet 0,5 L mal 25 kPa.", `Die Fläche unter der Kurve sind etwa ${deutsch(Math.round(E / 12.5))} Kästchen zu je 12,5 J, also etwa ${deutsch(E)} J.`),
      schritt("Die Temperatur bleibt gleich. Wie viel Energie gibt das Gas dabei als Wärme an die Umgebung ab?", [wahl(rng, "So viel, wie hineinkommt.", [
        WG("Gar keine, das Gas speichert sie.", "Bliebe die Energie im Gas, was geschähe dann mit seiner Temperatur?"),
        WG("Doppelt so viel, wie hineinkommt.", "Gäbe das Gas mehr ab, als hineinkommt: Bliebe seine Temperatur dann gleich?"),
      ])], "Was müsste mit der Temperatur geschehen, wenn Energie im Gas bliebe?", "Die Temperatur bleibt gleich. Darum gibt das Gas so viel Energie als Wärme ab, wie über den Kolben hineinkommt."),
    ],
    context: `isotherm 3 ${p1} ${v1}`,
  };
};

// ---------------------------------------------------------------------------
// 4.6 Der Stirlingmotor

const STIRLING_TEILE = [
  { links: "Arbeitskolben", rechts: "wird vom Gas bewegt und treibt das Schwungrad an" },
  { links: "Verdränger", rechts: "schiebt das Gas zwischen heißer und kalter Seite hin und her" },
  { links: "heiße Seite", rechts: "führt dem Gas Energie zu" },
  { links: "kalte Seite", rechts: "nimmt Energie vom Gas auf" },
  { links: "Schwungrad", rechts: "hält die Bewegung zwischen den Takten in Gang" },
  { links: "Pleuelstangen", rechts: "verbinden die Kolben mit dem Schwungrad" },
  { links: "Zylinder", rechts: "schließt das Gas dicht ein" },
];
const stirlingAufbauS1: Werk = (rng) => {
  const paare = sample(rng, STIRLING_TEILE, 4);
  return {
    intro: [T("Ordne jedem Bauteil des Stirlingmotors seine Aufgabe zu.")],
    steps: [schritt("Ordne zu.", [zuordnen(rng, paare)], "Welches Teil bewegt sich, welches heizt oder kühlt?", paare.map((p) => `${p.links}: ${p.rechts}`).join("\n"))],
    context: `stirling 1 ${paare.map((p) => p.links).join("|")}`,
  };
};
const TAKTE = [
  "Der Verdränger schiebt das Gas auf die heiße Seite, es wird erwärmt.",
  "Das heiße Gas dehnt sich aus und drückt den Arbeitskolben heraus.",
  "Der Verdränger schiebt das Gas auf die kalte Seite, es kühlt ab.",
  "Der Arbeitskolben drückt das abgekühlte Gas zusammen.",
];
const TAKT_FRAGEN = [
  { f: "In welchem Takt gibt das Gas Energie an den Arbeitskolben ab?", r: 1, hint: "Bei welchem Takt bewegt das Gas den Kolben von sich weg?" },
  { f: "In welchem Takt steigt die Temperatur des Gases?", r: 0, hint: "Wodurch wird das Gas wärmer?" },
  { f: "In welchem Takt sinkt die Temperatur des Gases?", r: 2, hint: "Wodurch wird das Gas kälter?" },
  { f: "In welchem Takt muss der Kolben Arbeit am Gas verrichten?", r: 3, hint: "Wann muss von außen geschoben werden?" },
  { f: "In welchem Takt wird das Volumen des Gases kleiner?", r: 3, hint: "In welchem Takt bekommt das Gas weniger Platz?" },
  { f: "In welchem Takt wird das Volumen des Gases größer?", r: 1, hint: "In welchem Takt bekommt das Gas mehr Platz?" },
  { f: "In welchem Takt steigt der Druck, während das Volumen fast gleich bleibt?", r: 0, hint: "Wodurch steigt der Druck eines eingeschlossenen Gases bei festem Volumen?" },
  { f: "In welchem Takt sinkt der Druck, während das Volumen fast gleich bleibt?", r: 2, hint: "Wodurch sinkt der Druck eines eingeschlossenen Gases bei festem Volumen?" },
];
const TAKT_GRUND = [
  "Hier wird das Gas heißer, der Arbeitskolben bewegt sich dabei kaum. Passt das zur Frage?",
  "Hier wird der Raum für das Gas größer, der Kolben wandert nach außen. Passt das zur Frage?",
  "Hier wird das Gas kälter, der Arbeitskolben bewegt sich dabei kaum. Passt das zur Frage?",
  "Hier wird der Raum für das kalte Gas kleiner. Passt das zur Frage?",
];
const stirlingAufbauS2: Werk = (rng) => {
  const start = pick(rng, [0, 1, 2, 3]);
  const liste = [...TAKTE.slice(start), ...TAKTE.slice(0, start)];
  const f = pick(rng, TAKT_FRAGEN);
  return {
    intro: [T(`Bringe die vier Takte des Stirlingmotors in die richtige Reihenfolge. Beginne mit: „${liste[0]}“`)],
    steps: [
      schritt("Ordne die Takte.", [ordnen(rng, liste, "in der Reihenfolge des Umlaufs")], "Was muss geschehen, damit das Gas den Kolben herausdrücken kann? Was danach, damit es sich wieder zusammendrücken lässt?", liste.map((x, i) => `${i + 1}. ${x}`).join("\n")),
      schritt(f.f, [wahl(rng, TAKTE[f.r]!, TAKTE.flatMap((t, i) => (i === f.r ? [] : [WG(t, TAKT_GRUND[i]!)])))], f.hint, `Gemeint ist: ${TAKTE[f.r]}`),
    ],
    context: `stirling 2 ${start} ${f.f}`,
  };
};
const STIRLING_WIRKUNG: Frage[] = [
  { frage: "Die heiße Seite eines Stirlingmotors wird stärker geheizt. Was geschieht?", richtig: "Er gibt je Umlauf mehr Energie ab.", falsch: [WG("Er läuft langsamer, weil er überhitzt.", "Der Temperaturunterschied wird größer. Treibt das den Motor schwächer an?"), WG("Nichts, die Temperatur spielt keine Rolle.", "Das heiße Gas dehnt sich stärker aus. Ändert das die Arbeit am Kolben?")], hint: "Wie hängt die Nutzenergie vom Temperaturunterschied ab?", erklaerung: "Ein größerer Temperaturunterschied lässt das Gas stärker arbeiten. Der Motor gibt je Umlauf mehr Energie ab." },
  { frage: "Heiße und kalte Seite haben dieselbe Temperatur. Was geschieht?", richtig: "Der Motor läuft nicht.", falsch: [WG("Er läuft besonders ruhig.", "Ohne Temperaturunterschied dehnt sich das Gas nicht stärker aus als es zusammengedrückt wird. Kann er dann laufen?"), WG("Er läuft mit voller Kraft.", "Woher käme der Antrieb ohne Temperaturunterschied?")], hint: "Was treibt den Stirlingmotor an?", erklaerung: "Ohne Temperaturunterschied gibt es keine Nutzenergie. Der Motor läuft nicht." },
  { frage: "Die kalte Seite wird mit Eiswasser zusätzlich gekühlt. Was geschieht?", richtig: "Er gibt je Umlauf mehr Energie ab.", falsch: [WG("Er läuft langsamer, weil das Gas kalt ist.", "Der Temperaturunterschied wird größer. Ist das schlecht für den Motor?"), WG("Er bleibt stehen, weil Kälte bremst.", "Kühlen vergrößert den Temperaturunterschied. Bleibt er dann stehen?")], hint: "Wie ändert sich der Temperaturunterschied?", erklaerung: "Auch das Kühlen der kalten Seite vergrößert den Temperaturunterschied. Der Motor gibt mehr Energie ab." },
  { frage: "Ohne Kühlung wird die kalte Seite allmählich warm. Was geschieht?", richtig: "Der Motor wird langsamer.", falsch: [WG("Er wird nach und nach immer schneller.", "Der Temperaturunterschied wird kleiner. Treibt das den Motor stärker an?"), WG("Es ändert sich nichts.", "Der Temperaturunterschied ändert sich. Bleibt die Nutzenergie dann gleich?")], hint: "Was geschieht mit dem Temperaturunterschied?", erklaerung: "Wird die kalte Seite warm, schrumpft der Temperaturunterschied. Der Motor gibt weniger Energie ab und wird langsamer." },
  { frage: "Wozu braucht der Stirlingmotor den Verdränger?", richtig: "Er schiebt das Gas zwischen heiß und kalt.", falsch: [WG("Er zündet den Brennstoff im Zylinder.", "Beim Stirlingmotor wird nichts im Zylinder gezündet. Wohin muss das Gas abwechselnd?"), WG("Er treibt anstelle des Kolbens das Schwungrad an.", "Das übernimmt der Arbeitskolben. Was macht der Verdränger mit dem Gas?")], hint: "Wohin muss das Gas abwechselnd, damit es warm und kalt wird?", erklaerung: "Der Verdränger schiebt das Gas abwechselnd auf die heiße und die kalte Seite." },
  { frage: "Warum braucht ein Stirlingmotor eine kalte Seite?", richtig: "Damit das Gas abkühlt und sich zusammendrücken lässt.", falsch: [WG("Damit der Motor bei der großen Hitze nicht zu schmelzen beginnt.", "Es geht um den Kreisprozess. Was muss mit dem Gas geschehen, bevor es wieder zusammengedrückt wird?"), WG("Damit man den Motor oben anfassen kann.", "Ohne kalte Seite gäbe es keinen Temperaturunterschied. Läuft der Motor dann?")], hint: "Wann lässt sich ein Gas leichter zusammendrücken, heiß oder kalt?", erklaerung: "Das abgekühlte Gas hat einen kleineren Druck und lässt sich mit weniger Energie zusammendrücken. Die Differenz ist die Nutzenergie." },
  { frage: "Ein Stirlingmotor läuft auf einer Tasse Tee. Der Tee kühlt ab. Was geschieht?", richtig: "Der Motor wird langsamer.", falsch: [WG("Er läuft gleich schnell weiter.", "Der Temperaturunterschied zur Luft ändert sich. Bleibt die Nutzenergie dann gleich?"), WG("Er läuft immer schneller.", "Wird der Unterschied zur Luft beim Abkühlen größer oder kleiner?")], hint: "Wie ändert sich der Temperaturunterschied zwischen unten und oben?", erklaerung: "Mit dem abkühlenden Tee schrumpft der Temperaturunterschied. Der Motor wird langsamer und bleibt schließlich stehen." },
  { frage: "Ein Stirlingmotor steht mit der kalten Seite auf Eis, oben ist Zimmerluft. Läuft er?", richtig: "Ja, oben ist dann die warme Seite.", falsch: [WG("Nein, ohne eine Flamme darunter läuft er nie.", "Braucht der Motor eine Flamme oder einen Temperaturunterschied?"), WG("Nein, Eis kann nichts antreiben.", "Gibt es zwischen Eis und Zimmerluft einen Temperaturunterschied?")], hint: "Was braucht der Stirlingmotor: eine Flamme oder etwas anderes?", erklaerung: "Zwischen Zimmerluft und Eis gibt es einen Temperaturunterschied. Die Luft ist die heiße, das Eis die kalte Seite." },
];

/** Kreisprozess zwischen den Isothermen p · V = kw (heiß) und p · V = kk (kalt) von 1 L bis v2 */
const ecken = (kw: number, kk: number, v2: number): [number, number][] => [[1, kw], [v2, kw / v2], [v2, kk / v2], [1, kk]];
const kreisBild = (kw: number, kk: number, v2: number, extra: Partial<Extract<Content, { t: "coord" }>> = {}, punkte = true): Content => vpBasis({
  xMax: 5, yMax: Math.ceil((kw + 50) / 100) * 100, yStep: 50, yLabelEvery: 100,
  graphs: [{ fn: `${kw}/x`, domain: [1, v2], color: "accent" }, { fn: `${kk}/x`, domain: [1, v2], color: "accent" }],
  lines: [{ points: [[v2, kw / v2], [v2, kk / v2]] }, { points: [[1, kk], [1, kw]] }],
  ...(punkte ? { points: ecken(kw, kk, v2).map((at, i) => ({ at, label: `${i + 1}`, place: (["ne", "ne", "se", "sw"] as const)[i]! })) } : {}),
  ...extra,
});
const PUNKT_FRAGEN = [
  { f: "den Zustand mit dem größten Druck", r: 0 }, { f: "den Zustand mit dem kleinsten Druck", r: 2 },
  { f: "den Zustand mit großem Volumen und hoher Temperatur", r: 1 }, { f: "den Zustand mit kleinem Volumen und tiefer Temperatur", r: 3 },
  { f: "den Zustand, in dem die Erwärmung bei gleichem Volumen beginnt", r: 3 }, { f: "den Zustand, in dem das kalte Zusammendrücken beginnt", r: 2 },
];
const stirlingKreisS1: Werk = (rng) => {
  const v2 = pick(rng, [2, 4]), [kw, kk] = pick(rng, [[400, 200], [600, 200], [600, 400], [800, 200], [800, 400]] as const);
  const frage = pick(rng, PUNKT_FRAGEN);
  const orte = ecken(kw, kk, v2);
  const graph = kreisBild(kw, kk, v2, { place: [{ gap: "gridpoint", label: "M", answer: orte[frage.r]!, mistakes: orte.flatMap((at, i) => (i === frage.r ? [] : [{ at, message: "Lies an diesem Punkt Volumen und Druck ab. Liegt er auf der oberen oder der unteren Kurve?" }])) }] });
  return {
    intro: [T("Kreisprozess eines Stirlingmotors, Umlauf 1 → 2 → 3 → 4: Die obere Kurve ist heiß, die untere kalt.")],
    steps: [schritt(`Setze den Punkt M auf ${frage.f}.`, [graph], "Lies für jeden Eckpunkt Volumen und Druck ab. Welche Kurve gehört zur heißen Temperatur?", `Gesucht ist Punkt ${frage.r + 1}.`)],
    context: `stirlingkreis 1 ${v2} ${kw} ${kk} ${frage.f}`,
  };
};
const SCHRITTE = [
  { von: 0, art: "Das Volumen wird größer, die Temperatur bleibt gleich.", energie: "Wärme wird zugeführt." },
  { von: 1, art: "Das Volumen bleibt gleich, der Druck sinkt.", energie: "Wärme wird abgeführt." },
  { von: 2, art: "Das Volumen wird kleiner, die Temperatur bleibt gleich.", energie: "Wärme wird abgeführt." },
  { von: 3, art: "Das Volumen bleibt gleich, der Druck steigt.", energie: "Wärme wird zugeführt." },
] as const;
const SCHRITT_GRUND = [
  "Bei diesem Schritt liefe der Zustand auf der oberen Kurve nach rechts. Ist das der farbige Weg?",
  "Bei diesem Schritt liefe der Zustand senkrecht nach unten. Ist das der farbige Weg?",
  "Bei diesem Schritt liefe der Zustand auf der unteren Kurve nach links. Ist das der farbige Weg?",
  "Bei diesem Schritt liefe der Zustand senkrecht nach oben. Ist das der farbige Weg?",
];
const stirlingKreisS2: Werk = (rng) => {
  const s = pick(rng, SCHRITTE);
  const v2 = pick(rng, [2, 4]), kw = pick(rng, [400, 500, 600]), kk = pick(rng, [200, 300]);
  const orte = ecken(kw, kk, v2);
  const nach = (s.von + 1) % 4;
  const farbe = (i: number) => (s.von === i ? ("coral" as const) : ("accent" as const));
  const farbig = {
    graphs: [{ fn: `${kw}/x`, domain: [1, v2] as [number, number], color: farbe(0) }, { fn: `${kk}/x`, domain: [1, v2] as [number, number], color: farbe(2) }],
    lines: [{ points: [orte[1]!, orte[2]!], color: farbe(1), arrow: s.von === 1 }, { points: [orte[3]!, orte[0]!], color: farbe(3), arrow: s.von === 3 }],
  };
  const graph = kreisBild(kw, kk, v2, { ...farbig, xStep: 0.25 });
  return {
    intro: [T(`Im Stirling-Kreisprozess ist der Schritt ${s.von + 1} → ${nach + 1} farbig markiert.`)],
    steps: [
      schritt("Was geschieht in diesem Schritt mit dem Gas?", [wahl(rng, s.art, SCHRITTE.flatMap((x, i) => (x === s ? [] : [WG(x.art, SCHRITT_GRUND[i]!)]))), graph], "Ändert sich entlang des Schritts das Volumen? Liegt er auf einer Kurve oder führt er von Kurve zu Kurve?", s.art),
      schritt("Was geschieht dabei mit der Wärme?", [wahl(rng, s.energie, [
        WG(s.energie === "Wärme wird zugeführt." ? "Wärme wird abgeführt." : "Wärme wird zugeführt.", "Überlege: Ändert sich die Temperatur, und gibt das Gas Energie am Kolben ab oder nimmt es welche auf?"),
        WG("Es wird keine Wärme übertragen.", "Die Temperatur ändert sich, oder über den Kolben wird Energie übertragen. Geht das hier ohne Wärme?"),
      ])], "Was geschieht mit Temperatur und Volumen? Woher käme die Energie dafür, oder wohin geht sie?", s.energie === "Wärme wird zugeführt." ? "In diesem Schritt nimmt das Gas Wärme von der heißen Seite auf." : "In diesem Schritt gibt das Gas Wärme an die kalte Seite ab."),
    ],
    context: `stirlingkreis 2 ${s.von} ${v2} ${kw} ${kk}`,
  };
};
/** [kw, kk, v2]: alle Eckdrücke liegen auf dem 50-kPa-Raster */
const ZEICHNEN_FAELLE = [
  ...[[400, 200], [400, 300], [500, 200], [500, 300], [500, 400], [600, 200], [600, 300], [600, 400], [700, 300], [700, 500], [800, 200], [800, 300], [800, 400], [800, 600]].map(([a, b]) => [a!, b!, 2] as const),
  ...[[400, 200], [600, 200], [600, 400], [800, 200], [800, 400], [800, 600]].map(([a, b]) => [a!, b!, 4] as const),
];
const stirlingKreisS3: Werk = (rng) => {
  const [kw, kk, v2] = pick(rng, ZEICHNEN_FAELLE);
  const orte = ecken(kw, kk, v2);
  const graph = vpBasis({
    xMax: 5, yMax: kw + 50, yStep: 50, yLabelEvery: 100, points: [{ at: orte[0]!, label: "1" }], connect: "open",
    place: [1, 2, 3].map((i) => ({ gap: "gridpoint" as const, label: `${i + 1}`, answer: orte[i]! })),
  });
  return {
    intro: [T(`Zustand 1: ${deutsch(kw)} kPa bei 1 L. Das Gas dehnt sich bei gleicher Temperatur auf ${deutsch(v2)} L aus und kühlt dann bei gleichem Volumen auf ${deutsch(kk / v2)} kPa ab. Danach wird es bei gleicher Temperatur auf 1 L zusammengedrückt.`)],
    steps: [schritt("Setze die Zustände 2, 3 und 4.", [graph], "Bei gleicher Temperatur gilt: p · V bleibt gleich. Welches Produkt hat Zustand 1?", `Zustand 2: ${deutsch(v2)} L und ${deutsch(kw / v2)} kPa\nZustand 3: ${deutsch(v2)} L und ${deutsch(kk / v2)} kPa\nZustand 4: 1 L und ${deutsch(kk)} kPa`)],
    context: `stirlingkreis 3 ${kw} ${kk} ${v2}`,
  };
};

const flaecheStirlingS1: Werk = (rng) => {
  const v2 = pick(rng, [2, 4]), kw = pick(rng, [400, 500, 600]), kk = pick(rng, [150, 200, 250, 300]);
  const bild = (extra: Partial<Extract<Content, { t: "coord" }>>): Content => kreisBild(kw, kk, v2, extra, false);
  const karten = [
    { c: bild({ areas: [{ fn: `${kw}/x`, g: `${kk}/x`, from: 1, to: v2 }] }), grund: "" },
    { c: bild({ areas: [{ fn: `${kw}/x`, from: 1, to: v2 }] }), grund: "Diese Fläche zeigt, was das heiße Gas beim Ausdehnen abgibt. Was muss man beim Zusammendrücken wieder hineinstecken?" },
    { c: bild({ areas: [{ fn: `${kk}/x`, from: 1, to: v2 }] }), grund: "Diese Fläche zeigt die Energie beim kalten Zusammendrücken. Ist das der Gewinn des Umlaufs?" },
  ];
  const misch = sample(rng, karten, 3);
  const auswahl: Content = { t: "choice", options: ["Bild 1", "Bild 2", "Bild 3"], cards: misch.map((x) => x.c), answer: [misch.findIndex((x) => !x.grund)], mistakes: misch.flatMap((x, option) => (x.grund ? [{ option, message: x.grund }] : [])) };
  return {
    intro: [T("Ein Stirlingmotor durchläuft seinen Kreisprozess.")],
    steps: [schritt("Welche gefärbte Fläche ist die Nutzenergie je Umlauf?", [auswahl], "Was gibt das Gas beim Ausdehnen ab, und was nimmt es beim Zusammendrücken auf?", "Beim Ausdehnen gibt das Gas die Fläche unter der oberen Kurve ab, beim Zusammendrücken nimmt es die Fläche unter der unteren auf. Netto bleibt die eingeschlossene Fläche.")],
    context: `stirlingflaeche 1 ${v2} ${kw} ${kk}`,
  };
};
type Aenderung = "heisser" | "weniger-heiss" | "kaelter" | "waermer" | "mehr-hub" | "weniger-hub";
const AENDERUNG: Record<Aenderung, { text: string; grund: string }> = {
  heisser: { text: "Die heiße Seite ist heißer.", grund: "Dann läge die obere gestrichelte Kurve höher. Tut sie das?" },
  "weniger-heiss": { text: "Die heiße Seite ist weniger heiß.", grund: "Dann läge die obere gestrichelte Kurve tiefer. Tut sie das?" },
  kaelter: { text: "Die kalte Seite ist kälter.", grund: "Dann läge die untere gestrichelte Kurve tiefer. Tut sie das?" },
  waermer: { text: "Die kalte Seite ist wärmer.", grund: "Dann läge die untere gestrichelte Kurve höher. Tut sie das?" },
  "mehr-hub": { text: "Das Volumen ändert sich stärker.", grund: "Dann reichte der gestrichelte Kreisprozess weiter nach rechts. Tut er das?" },
  "weniger-hub": { text: "Das Volumen ändert sich weniger.", grund: "Dann endete der gestrichelte Kreisprozess weiter links. Tut er das?" },
};
const flaecheStirlingS2: Werk = (rng) => {
  const kw = pick(rng, [400, 450, 500]), kk = 200, v2 = pick(rng, [3, 3.5]);
  const art = pick(rng, Object.keys(AENDERUNG) as Aenderung[]);
  const b = {
    kw: kw + (art === "heisser" ? 150 : art === "weniger-heiss" ? -100 : 0),
    kk: kk + (art === "waermer" ? 100 : art === "kaelter" ? -100 : 0),
    v2: v2 + (art === "mehr-hub" ? 1.5 : art === "weniger-hub" ? -1 : 0),
  };
  const mehr = (b.kw - b.kk) * Math.log(b.v2) > (kw - kk) * Math.log(v2);
  // Namen an die Kurven, die sich unterscheiden, sonst verdeckt B den Namen von A
  const unten = art === "kaelter" || art === "waermer";
  const name = (n: string, hier: boolean) => (unten === hier ? { label: n } : {});
  const graph = vpBasis({
    xMax: 5.5, xStep: 0.25, yMax: 700, yStep: 50, yLabelEvery: 100,
    graphs: [{ fn: `${kw}/x`, ...name("A", false), domain: [1, v2], color: "accent" }, { fn: `${kk}/x`, ...name("A", true), domain: [1, v2], color: "accent" }, { fn: `${b.kw}/x`, ...name("B", false), domain: [1, b.v2], dashed: true, color: "coral" }, { fn: `${b.kk}/x`, ...name("B", true), domain: [1, b.v2], dashed: true, color: "coral" }],
    lines: [{ points: [[1, kk], [1, kw]] }, { points: [[v2, kk / v2], [v2, kw / v2]] }, { points: [[1, b.kk], [1, b.kw]], dashed: true, color: "coral" }, { points: [[b.v2, b.kk / b.v2], [b.v2, b.kw / b.v2]], dashed: true, color: "coral" }],
  });
  return {
    intro: [T("Kreisprozess A ist durchgezogen, Kreisprozess B gestrichelt gezeichnet.")],
    steps: [
      schritt("Welcher Kreisprozess liefert je Umlauf mehr Nutzenergie?", [wahl(rng, mehr ? "B." : "A.", [WG(mehr ? "A." : "B.", "Vergleiche die eingeschlossenen Flächen. Welche ist größer?"), WG("Beide gleich viel.", "Sind die beiden eingeschlossenen Flächen wirklich gleich groß?")]), graph], "Was bedeutet die eingeschlossene Fläche?", `Kreisprozess ${mehr ? "B" : "A"} schließt die größere Fläche ein.`),
      schritt("Was ist bei B anders als bei A?", [wahl(rng, AENDERUNG[art].text, sample(rng, (Object.keys(AENDERUNG) as Aenderung[]).filter((k) => k !== art), 3).map((k) => WG(AENDERUNG[k].text, AENDERUNG[k].grund)))], "Vergleiche zuerst die oberen Kurven, dann die unteren, dann die rechten Ränder.", AENDERUNG[art].text),
    ],
    context: `stirlingflaeche 2 ${kw} ${v2} ${art}`,
  };
};
const flaecheStirlingS3: Werk = (rng) => {
  const v2 = pick(rng, [3, 3.5, 4]);
  const kw = pick(rng, [400, 450, 500]), kk = pick(rng, [150, 200, 250]);
  const E = r3((kw - kk) * Math.log(v2));
  const graph: Content = { t: "coord", xMin: 0, xMax: 5, xStep: 0.5, xLabelEvery: 1, yMin: 0, yMax: 550, yStep: 50, yLabelEvery: 100, xLabel: "$V$ in L", yLabel: "$p$ in kPa", grid: true,
    graphs: [{ fn: `${kw}/x`, domain: [1, v2], color: "accent" }, { fn: `${kk}/x`, domain: [1, v2], color: "accent" }],
    areas: [{ fn: `${kw}/x`, g: `${kk}/x`, from: 1, to: v2 }],
    lines: [{ points: [[v2, kw / v2], [v2, kk / v2]] }, { points: [[1, kk], [1, kw]] }] };
  return {
    intro: [T("Das Diagramm zeigt den Kreisprozess eines Stirlingmotors. Ein Kästchen ist 0,5 L breit und 50 kPa hoch, das entspricht 25 J.")],
    steps: [schritt("Schätze die Nutzenergie je Umlauf durch Kästchenzählen.", [zahlFeld(E, "J", { label: "$E =$", relTolerance: 0.15 }), graph], "Zähle die Kästchen in der eingeschlossenen Fläche und fasse angeschnittene zusammen.", `Die eingeschlossene Fläche entspricht etwa ${deutsch(E)} J, also etwa ${deutsch(Math.round(E / 25))} Kästchen.`)],
    context: `stirlingflaeche 3 ${v2} ${kw} ${kk}`,
  };
};

const bilanzBild = (qzu: number, w: number, verdeckt: 0 | 1 | -1) => ({
  eingang: { name: "heiße Seite", art: "thermisch" as const }, werte: true, einheit: "J" as const,
  baender: [{ name: "Schwungrad", wert: w, art: "bewegung" as const, ...(verdeckt === 0 ? { verdeckt: true } : {}) }, { name: "kalte Seite", wert: r3(qzu - w), art: "thermisch" as const, umgebung: true, ...(verdeckt === 1 ? { verdeckt: true } : {}) }],
});
const stirlingBilanzS1: Werk = (rng) => {
  const qzu = pick(rng, [300, 400, 500, 600, 800, 1000]);
  const w = r3(qzu * pick(rng, [0.1, 0.15, 0.2, 0.25, 0.3]));
  const gesucht = rng() < 0.5 ? 0 : 1;
  const ab = r3(qzu - w);
  return {
    intro: [T("Das Energieflussbild zeigt einen Umlauf eines Stirlingmotors.")],
    steps: [schritt(gesucht === 1 ? "Wie viel Energie geht je Umlauf an die kalte Seite?" : "Wie viel Nutzenergie erhält das Schwungrad je Umlauf?", [{ t: "sankey", draw: { gap: "sankey", modus: "zahl", bild: bilanzBild(qzu, w, gesucht) } }], "Alles, was hineinfließt, kommt auch wieder heraus.", gesucht === 1 ? `Q_ab = ${deutsch(qzu)} J − ${deutsch(w)} J = ${deutsch(ab)} J` : `W = ${deutsch(qzu)} J − ${deutsch(ab)} J = ${deutsch(w)} J`)],
    context: `stirlingbilanz 1 ${qzu} ${w} ${gesucht}`,
  };
};
const stirlingBilanzS2: Werk = (rng) => {
  const qzu = pick(rng, [300, 400, 500, 600, 800, 1000]);
  const anteil = pick(rng, [0.1, 0.15, 0.2, 0.25, 0.3]);
  const w = r3(qzu * anteil), ab = r3(qzu - w), eta = r3(anteil * 100);
  return {
    intro: [T("Das Energieflussbild zeigt einen Umlauf eines Stirlingmotors.")],
    steps: [
      schritt("Wie groß ist die Nutzenergie je Umlauf?", [{ t: "sankey", bild: bilanzBild(qzu, w, 0) }, zahlFeld(w, "J", { label: "$W =$", relTolerance: 0.01, fehler: [{ wert: r3(qzu + ab), frage: "Kann der Motor mehr abgeben, als er aufnimmt?" }] })], "Was bleibt von der aufgenommenen Energie übrig, wenn ein Teil an die kalte Seite geht?", `W = ${deutsch(qzu)} J − ${deutsch(ab)} J = ${deutsch(w)} J`),
      schritt("Wie groß ist der Wirkungsgrad des Motors?", [zahlFeld(eta, "%", { label: "$\\eta =$", relTolerance: 0.02, fehler: [{ wert: r3(100 - eta), frage: "Das ist der Anteil, der an die kalte Seite geht. Welcher Anteil wird genutzt?" }] })], "Wirkungsgrad heißt: genutzte Energie durch zugeführte Energie.", `η = ${deutsch(w)} J : ${deutsch(qzu)} J = ${deutsch(eta)} %`),
    ],
    context: `stirlingbilanz 2 ${qzu} ${anteil}`,
  };
};
const stirlingBilanzS3: Werk = (rng) => {
  const P = pick(rng, [2, 3, 5, 6, 10]);
  const f = pick(rng, [2, 4, 5, 8]);
  return rechne({
    kontext: `stirlingbilanz 3 ${P} ${f}`,
    aufgabe: `Ein Modell-Stirlingmotor gibt eine Leistung von ${deutsch(P)} W ab und dreht sich ${deutsch(f)}-mal je Sekunde. Wie viel Nutzenergie gibt er je Umlauf ab?`,
    gegeben: [G("P", "Leistung", P, "W"), G("f", "Umläufe je Sekunde", f, "Hz")],
    gesucht: ["W", "Nutzenergie je Umlauf", "J"],
    formel: F("W = P / f", "P/f", ["W", "P", "f"], [
      { gleichung: "W = P · f", grund: "Je mehr Umläufe je Sekunde, desto weniger Energie bleibt für jeden. Passt das, wenn f im Zähler steht?" },
      { gleichung: "W = f / P", grund: "Bei größerer Leistung gibt der Motor je Umlauf mehr ab. Passt das, wenn P im Nenner steht?" },
    ], undefined, "Die Leistung ist die Energie je Sekunde. Auf wie viele Umläufe verteilt sie sich?"),
    antwort: "Je Umlauf gibt er {wert} ab.",
    zusammen: true,
  }, 3, rng);
};

/** gruppe: Maschinen mit verwechselbaren Wärmesenken, je Aufgabe höchstens eine davon */
const MASCHINEN: { m: string; quelle: string; senke: string; gruppe?: string }[] = [
  { m: "kleiner Stirlingmotor auf dem Frühstückstisch", quelle: "der heiße Tee in der Tasse darunter", senke: "die Zimmerluft an der oberen Platte" },
  { m: "Pkw auf der Landstraße", quelle: "das verbrennende Gemisch im Zylinder", senke: "Abgas und Kühlwasser" },
  { m: "Dampfkraftwerk neben einem Tagebau", quelle: "das Kohlefeuer unter dem Kessel", senke: "die Luft im Kühlturm", gruppe: "kraftwerk" },
  { m: "Kraftwerk mit Uran-Brennstäben", quelle: "die Kernspaltung im Reaktor", senke: "das Wasser des Flusses", gruppe: "kraftwerk" },
  { m: "Stirlingmotor in einer Anlage in der Wüste", quelle: "das mit einem Spiegel gebündelte Sonnenlicht", senke: "die Kühlrippen im Wind", gruppe: "luftkuehlung" },
  { m: "Geothermiekraftwerk", quelle: "das heiße Gestein in der Tiefe", senke: "die Luftkühler neben der Anlage", gruppe: "luftkuehlung" },
  { m: "Stirlinggenerator für eine Raumsonde", quelle: "der Zerfall eines radioaktiven Stoffs", senke: "die Abstrahlflächen zum Weltraum" },
  { m: "alter Dampfer auf hoher See", quelle: "das Holzfeuer im Feuerraum", senke: "das Meerwasser im Kondensator" },
];
const maschinenPaare = (rng: Rng, was: "quelle" | "senke"): Werk => () => {
  const paare: typeof MASCHINEN = [];
  for (const m of sample(rng, MASCHINEN, MASCHINEN.length)) {
    if (paare.length < 4 && !paare.some((p) => m.gruppe && p.gruppe === m.gruppe)) paare.push(m);
  }
  const name = was === "quelle" ? "Wärmequelle" : "Wärmesenke";
  return {
    intro: [T(`Ordne jeder Maschine ihre ${name} zu.`)],
    steps: [schritt("Ordne zu.", [zuordnen(rng, paare.map((p) => ({ links: p.m, rechts: p[was], grund: was === "quelle" ? "Woher bekommt diese Maschine ihre Wärme?" : "Wo gibt diese Maschine die ungenutzte Wärme ab?" })))], was === "quelle" ? "An der Wärmequelle wird dem Arbeitsgas Energie zugeführt." : "An der Wärmesenke gibt die Maschine den ungenutzten Teil der Wärme ab.", paare.map((p) => `${p.m}: ${p[was]}`).join("\n"))],
    context: `maschinen ${was} ${paare.map((p) => p.m).join("|")}`,
  };
};
const maschinenS1: Werk = (rng) => maschinenPaare(rng, "quelle")(rng);
const maschinenS2: Werk = (rng) => maschinenPaare(rng, "senke")(rng);
const MASCHINEN_KARTEN: KorbKarte[] = [
  { text: "dasselbe Gas bleibt eingeschlossen", korb: 0 }, { text: "die Wärme kommt von außen durch die Wand", korb: 0 }, { text: "läuft auch mit Sonnenlicht oder Abwärme", korb: 0 }, { text: "reagiert träge, wenn man schneller fahren will", korb: 0 },
  { text: "das Gemisch verbrennt im Zylinder", korb: 1 }, { text: "nach jedem Umlauf wird Abgas ausgestoßen", korb: 1 }, { text: "braucht einen Zündfunken", korb: 1 }, { text: "frische Luft wird angesaugt", korb: 1 },
  { text: "gibt einen Teil der Wärme an eine kalte Seite ab", korb: 2 }, { text: "wandelt nie die ganze Wärme in Bewegung um", korb: 2 }, { text: "nach dem Umlauf beginnt der Ablauf von vorn", korb: 2 }, { text: "braucht einen Temperaturunterschied", korb: 2 },
];
const maschinenS3: Werk = (rng) => {
  const k = koerbe(rng, ["nur Stirlingmotor", "nur Benzinmotor", "beide"], MASCHINEN_KARTEN, 6);
  return {
    intro: [T("Vergleiche den Stirlingmotor mit dem Benzinmotor.")],
    steps: [schritt("Ordne jede Aussage zu.", [k], "Wo entsteht bei jedem der beiden Motoren die Wärme? Was haben alle Wärmekraftmaschinen gemeinsam?", "Der Stirlingmotor wird von außen beheizt und behält sein Gas. Beim Benzinmotor brennt das Gemisch innen. Beide brauchen eine kalte Seite.")],
    context: `maschinen 3 ${k.left.join("|")}`,
  };
};

// ---------------------------------------------------------------------------
// 4.7 Der thermodynamische Wirkungsgrad

const etaMaxS1: Werk = (rng) => {
  const tk = pick(rng, [280, 290, 300, 310, 320]);
  const tw = pick(rng, [500, 600, 700, 800, 900]);
  const eta = r3((1 - tk / tw) * 100);
  return {
    intro: [T(`Eine Wärmekraftmaschine arbeitet zwischen ${deutsch(tw)} K auf der heißen und ${deutsch(tk)} K auf der kalten Seite.`)],
    steps: [schritt("Wie groß ist der höchstmögliche Wirkungsgrad?", [zahlFeld(eta, "%", { label: "$\\eta_{max} =$", relTolerance: 0.02, fehler: [{ wert: r3((tk / tw) * 100), frage: "Das ist T_kalt : T_warm. Welcher Anteil bleibt für die Nutzenergie übrig?" }, { wert: r3((1 - tw / tk) * 100), frage: "Ein Wirkungsgrad ist nie negativ. Welche Temperatur gehört in den Nenner?" }] })], "η_max = 1 − T_kalt : T_warm, Temperaturen in Kelvin.", `η_max = 1 − ${deutsch(tk)} K : ${deutsch(tw)} K = ${deutsch(eta)} %`)],
    context: `etamax 1 ${tk} ${tw}`,
  };
};
const ETA_ORTE = [
  { s: "Ein Kohlekraftwerk erzeugt Dampf mit", w: [500, 550, 600], k: [20, 30, 40], kalt: "das Kühlwasser hat" },
  { s: "Ein Modell-Stirlingmotor steht auf einer Herdplatte mit", w: [150, 200, 250], k: [20, 25], kalt: "die Luft hat" },
  { s: "Ein Stirlingmotor sitzt auf einer Tasse Tee mit", w: [70, 80, 90], k: [15, 20, 25], kalt: "die Luft hat" },
  { s: "Ein Gaskraftwerk arbeitet mit Verbrennungsgasen von", w: [1100, 1200, 1300], k: [30, 40], kalt: "die Umgebung hat" },
];
const etaMaxS2: Werk = (rng) => {
  const o = pick(rng, ETA_ORTE);
  const cw = pick(rng, o.w), ck = pick(rng, o.k);
  const tw = cw + 273, tk = ck + 273;
  const eta = r3((1 - tk / tw) * 100);
  return {
    intro: [T(`${o.s} ${deutsch(cw)} °C, ${o.kalt} ${deutsch(ck)} °C.`)],
    steps: [
      schritt("Rechne beide Temperaturen in Kelvin um.", [zahlFeld(tw, "K", { tolerance: 0.5, label: "$T_{warm} =$" }), zahlFeld(tk, "K", { tolerance: 0.5, label: "$T_{kalt} =$" })], "Wie viel Kelvin sind 0 °C?", `T_warm = ${deutsch(cw)} + 273 = ${deutsch(tw)} K\nT_kalt = ${deutsch(ck)} + 273 = ${deutsch(tk)} K`),
      schritt("Wie groß ist der höchstmögliche Wirkungsgrad?", [zahlFeld(eta, "%", { label: "$\\eta_{max} =$", relTolerance: 0.02, fehler: [{ wert: r3((1 - ck / cw) * 100), frage: "Du hast mit Celsius gerechnet. Gilt die Formel für Celsius-Temperaturen?" }] })], "η_max = 1 − T_kalt : T_warm mit den Kelvin-Temperaturen.", `η_max = 1 − ${deutsch(tk)} K : ${deutsch(tw)} K = ${deutsch(eta)} %`),
    ],
    context: `etamax 2 ${o.s.slice(0, 12)} ${cw} ${ck}`,
  };
};
const etaMaxS3: Werk = (rng) => {
  const tk = pick(rng, [280, 300, 320]);
  const eta = pick(rng, [40, 50, 60, 25]);
  const nachTw = rng() < 0.5;
  if (nachTw) {
    return rechne({
      kontext: `etamax 3 w ${tk} ${eta}`,
      aufgabe: `Eine Wärmekraftmaschine gibt Wärme bei ${deutsch(tk)} K ab. Ihr höchstmöglicher Wirkungsgrad soll mindestens ${deutsch(eta)} % betragen. Wie heiß muss die heiße Seite mindestens sein?`,
      gegeben: [G("T_k", "kalte Temperatur", tk, "K"), G("η", "Wirkungsgrad", eta / 100, "")],
      gesucht: ["T_w", "heiße Temperatur", "K"],
      formel: F("T_w = T_k / (1 − η)", "T_k/(1 - η)", ["T_w", "T_k", "η"], [
        { gleichung: "T_w = T_k · (1 − η)", grund: "Die heiße Seite muss heißer sein als die kalte. Wird T_w mit diesem Term größer als T_k?" },
        { gleichung: "T_w = T_k / η", grund: "Stelle 1 − T_k : T_w = η Schritt für Schritt um. Steht im Nenner η oder 1 − η?" },
      ], undefined, "Was steht auf der anderen Seite, wenn du η = 1 − T_k : T_w nach dem Bruch umstellst?"),
      antwort: "Die heiße Seite muss mindestens {wert} haben.",
      zusammen: true,
    }, 3, rng);
  }
  const tw = pick(rng, [600, 800, 900]);
  return rechne({
    kontext: `etamax 3 k ${tw} ${eta}`,
    aufgabe: `Eine Wärmekraftmaschine hat eine heiße Seite mit ${deutsch(tw)} K. Ihr höchstmöglicher Wirkungsgrad beträgt ${deutsch(eta)} %. Welche Temperatur hat die kalte Seite?`,
    gegeben: [G("T_w", "heiße Temperatur", tw, "K"), G("η", "Wirkungsgrad", eta / 100, "")],
    gesucht: ["T_k", "kalte Temperatur", "K"],
    formel: F("T_k = T_w · (1 − η)", "T_w*(1 - η)", ["T_k", "T_w", "η"], [
      { gleichung: "T_k = T_w / (1 − η)", grund: "Die kalte Seite muss kälter sein als die heiße. Wird T_k mit diesem Term kleiner als T_w?" },
      { gleichung: "T_k = T_w · η", grund: "Stelle 1 − T_k : T_w = η Schritt für Schritt um. Bleibt η oder 1 − η stehen?" },
    ], undefined, "Was steht auf der anderen Seite, wenn du η = 1 − T_k : T_w nach dem Bruch umstellst?"),
    antwort: "Die kalte Seite hat {wert}.",
    zusammen: true,
  }, 3, rng);
};

const GRENZE_L1: Frage[] = [
  { frage: "Warum kann keine Wärmekraftmaschine einen Wirkungsgrad von 100 % haben?", richtig: "Sie muss Wärme an eine kalte Seite abgeben.", falsch: [WG("Weil die Technik bis heute noch nicht gut genug ist.", "Auch eine perfekte Maschine braucht eine kalte Seite. Was folgt daraus für den Wirkungsgrad?"), WG("Weil Energie verschwindet.", "Energie bleibt erhalten. Wohin fließt der nicht genutzte Teil?")], hint: "Was braucht jede Wärmekraftmaschine außer der heißen Seite?", erklaerung: "Jede Wärmekraftmaschine gibt einen Teil der Wärme an die kalte Seite ab. Deshalb ist η immer kleiner als 100 %." },
  { frage: "Was müsste gelten, damit η_max = 100 % wäre?", richtig: "Die kalte Seite müsste 0 K haben.", falsch: [WG("Die heiße Seite müsste 100 °C haben.", "Setze in η_max = 1 − T_kalt : T_warm ein. Wann wird der Bruch null?"), WG("Beide Seiten müssten gleich warm sein.", "Dann wäre T_kalt : T_warm = 1. Wie groß wäre dann η_max?")], hint: "Wann wird T_kalt : T_warm null?", erklaerung: "η_max = 100 % hieße T_kalt : T_warm = 0, also T_kalt = 0 K. Das ist nicht erreichbar." },
  { frage: "Wovon hängt der höchstmögliche Wirkungsgrad einer Wärmekraftmaschine ab?", richtig: "Nur von den beiden Temperaturen.", falsch: [WG("Von der Größe der Maschine.", "In η_max = 1 − T_kalt : T_warm kommt keine Größe vor. Wovon hängt es ab?"), WG("Von der Art des verwendeten Brennstoffs.", "Der Brennstoff bestimmt nur, wie heiß es wird. Welche Größen stehen in der Formel?")], hint: "Welche Größen stehen in η_max = 1 − T_kalt : T_warm?", erklaerung: "Der höchstmögliche Wirkungsgrad hängt nur von der heißen und der kalten Temperatur ab." },
  { frage: "Eine Firma wirbt mit einem Motor mit 100 % Wirkungsgrad. Was sagst du?", richtig: "Das ist unmöglich.", falsch: [WG("Das ist möglich, wenn er gut geölt ist.", "Auch ohne Reibung braucht er eine kalte Seite. Was folgt daraus?"), WG("Das ist bei Elektromotoren normal.", "Auch Elektromotoren werden warm. Erreichen sie 100 %?")], hint: "Kann eine Maschine alle Energie nutzen?", erklaerung: "Kein Motor erreicht 100 %. Wärmekraftmaschinen sind dazu noch durch η_max begrenzt." },
  { frage: "Was gibt η_max an?", richtig: "Den Wirkungsgrad einer idealen Maschine.", falsch: [WG("Den Wirkungsgrad jeder echten Maschine im Betrieb.", "Echte Maschinen haben Reibung und geben zusätzlich Wärme ab. Erreichen sie das Maximum?"), WG("Den kleinstmöglichen Wirkungsgrad.", "„max“ steht für Maximum. Was gibt η_max an?")], hint: "Wofür steht „max“?", erklaerung: "η_max ist der Wirkungsgrad, den eine ideale Maschine ohne Reibung erreichen würde. Echte Maschinen liegen darunter." },
  { frage: "Die heiße Seite eines Kraftwerks wird immer heißer. Wird η_max dann 100 %?", richtig: "Nein, er nähert sich nur an.", falsch: [WG("Ja, bei sehr hoher Temperatur.", "T_kalt : T_warm wird klein. Wird der Bruch aber jemals null?"), WG("Ja, ab der doppelten Temperatur.", "Berechne T_kalt : T_warm, wenn T_warm doppelt so groß ist. Ist das null?")], hint: "Kann T_kalt : T_warm null werden, wenn T_warm immer größer wird?", erklaerung: "T_kalt : T_warm wird immer kleiner, aber nie null. η_max bleibt unter 100 %." },
  { frage: "Zwei Kraftwerke haben dieselben Temperaturen. Was gilt für ihr η_max?", richtig: "Beide haben dasselbe Maximum.", falsch: [WG("Das größere hat ein höheres Maximum.", "Kommt in η_max = 1 − T_kalt : T_warm die Größe vor?"), WG("Das neuere hat ein höheres Maximum.", "Kommt in η_max = 1 − T_kalt : T_warm das Baujahr vor?")], hint: "Welche Größen stehen in der Formel für η_max?", erklaerung: "η_max hängt nur von den beiden Temperaturen ab. Größe und Alter spielen für das Maximum keine Rolle." },
  { frage: "Was geschieht mit dem Teil der Wärme, der nicht genutzt wird?", richtig: "Er geht an die kalte Seite.", falsch: [WG("Er wird vernichtet.", "Energie wird nicht vernichtet. Wohin fließt sie?"), WG("Er bleibt für immer in der Maschine.", "Dann würde die Maschine immer heißer. Wohin fließt die Wärme?")], hint: "Wohin fließt Wärme von allein?", erklaerung: "Der nicht genutzte Teil fließt an die kalte Seite, zum Beispiel an Kühlwasser oder Luft." },
];
/** Maschinen mit Temperaturen in K; die höchstmöglichen Wirkungsgrade liegen je mindestens 9 Prozentpunkte auseinander */
const GRENZ_MASCHINEN = [
  { m: "Stirlingmotor auf einer Teetasse", w: 350, k: 295 }, { m: "Stirlingmotor an der Abwärme eines Ofens", w: 390, k: 290 },
  { m: "alte Dampflok", w: 470, k: 300 }, { m: "Kernkraftwerk", w: 560, k: 300 }, { m: "Stirlingmotor mit Hohlspiegel", w: 680, k: 300 },
  { m: "modernes Kohlekraftwerk", w: 880, k: 300 }, { m: "Gasturbine eines Kraftwerks", w: 1500, k: 330 },
];
const grenzeS2: Werk = (rng) => {
  const [eine, ...vier] = sample(rng, GRENZ_MASCHINEN, 5) as [(typeof GRENZ_MASCHINEN)[number], ...(typeof GRENZ_MASCHINEN)[number][]];
  const eta = (x: { w: number; k: number }) => (1 - x.k / x.w) * 100;
  const sortiert = [...vier].sort((a, b) => eta(a) - eta(b));
  const karte = (x: (typeof GRENZ_MASCHINEN)[number]) => `${x.m} (${deutsch(x.w)} K und ${deutsch(x.k)} K)`;
  const richtig = Math.round(eta(eine) / 5) * 5;
  const falsch: [number, string][] = [];
  const nimm = (x: number, grund?: string) => {
    if (falsch.length >= 3 || [richtig, ...falsch.map((f) => f[0])].some((y) => Math.abs(x - y) < 12)) return;
    falsch.push([x, grund ?? (x < richtig ? "Das ist zu wenig. Wie groß ist T_kalt : T_warm wirklich, und was bleibt bis 1 übrig?" : "Das ist zu viel. Welcher Anteil T_kalt : T_warm muss von 1 abgezogen werden?")]);
  };
  nimm(Math.round((eine.k / eine.w) * 20) * 5, "Das ist ungefähr T_kalt : T_warm. Ist damit die Rechnung schon fertig?");
  nimm(95, "Das wäre fast alles. Hast du berücksichtigt, wie warm die kalte Seite ist?");
  for (const x of sample(rng, [5, 25, 45, 65, 80], 5)) nimm(x);
  return {
    intro: [T("Jede Maschine arbeitet zwischen den angegebenen Temperaturen.")],
    steps: [
      schritt("Ordne nach dem höchstmöglichen Wirkungsgrad, den kleinsten zuerst.", [ordnen(rng, sortiert.map(karte), "vom kleinsten zum größten höchstmöglichen Wirkungsgrad")], "Vergleiche bei jeder Maschine, welcher Bruchteil der heißen Temperatur die kalte ist.", sortiert.map((x) => `${x.m}: η_max ≈ ${deutsch(Math.round(eta(x)))} %`).join("\n")),
      schritt(`Eine weitere Maschine: ${karte(eine)}. Wie groß ist ihr höchstmöglicher Wirkungsgrad ungefähr?`, [wahl(rng, `etwa ${richtig} %`, falsch.map(([x, grund]) => WG(`etwa ${x} %`, grund)))], "Überschlage mit η_max = 1 − T_kalt : T_warm.", `η_max = 1 − ${deutsch(eine.k)} K : ${deutsch(eine.w)} K ≈ ${deutsch(Math.round(eta(eine)))} %`),
    ],
    context: `grenze 2 ${vier.map((x) => x.m).join("|")} ${eine.m}`,
  };
};
/** beide Vorschläge: entweder genau gleich gut oder mindestens 1 Prozentpunkt auseinander; die kalte Seite bleibt bei mindestens 240 K */
const VORSCHLAEGE = (() => {
  const alle = [280, 290, 300, 310, 320, 350].flatMap((tk) => [400, 500, 600, 700, 800].flatMap((tw) => [10, 20, 30, 40, 50, 60, 100, 150, 200, 300].flatMap((dw) => [10, 20, 30, 40, 50, 60].map((dk) => {
    const e1 = (1 - tk / (tw + dw)) * 100, e2 = (1 - (tk - dk) / tw) * 100;
    return { tk, tw, dw, dk, e1, e2, gleich: dk * (tw + dw) === tk * dw };
  })))).filter((x) => x.tk - x.dk >= 240);
  const deutlich = alle.filter((x) => Math.abs(x.e1 - x.e2) >= 1);
  return {
    gleich: alle.filter((x) => x.gleich),
    heiss: deutlich.filter((x) => x.e1 > x.e2),
    // gleich große Änderungen und solche, bei denen trotz größerer Zahl auf der heißen Seite die kalte gewinnt
    kaltGleichGross: deutlich.filter((x) => x.e2 > x.e1 && x.dw === x.dk),
    kaltKleiner: deutlich.filter((x) => x.e2 > x.e1 && x.dw > x.dk),
  };
})();
const grenzeS3: Werk = (rng) => {
  const wurf = rng();
  const vorrat = wurf < 0.4 ? VORSCHLAEGE.heiss : wurf < 0.6 ? VORSCHLAEGE.kaltGleichGross : wurf < 0.8 ? VORSCHLAEGE.kaltKleiner : VORSCHLAEGE.gleich;
  const { tk, tw, dw, dk, e1, e2, gleich } = pick(rng, vorrat);
  const tW = `Die heiße Seite um ${deutsch(dw)} K erhöhen.`, tK = `Die kalte Seite um ${deutsch(dk)} K senken.`, beide = "Beide bringen gleich viel.";
  const richtig = gleich ? beide : e1 > e2 ? tW : tK;
  const weg = `A: η_max = 1 − ${deutsch(tk)} K : ${deutsch(tw + dw)} K ≈ ${deutsch(r3(e1))} %\nB: η_max = 1 − ${deutsch(tk - dk)} K : ${deutsch(tw)} K ≈ ${deutsch(r3(e2))} %`;
  const rechnung = schritt("Wie groß ist der höchstmögliche Wirkungsgrad bei jedem Vorschlag?", [zahlFeld(r3(e1), "%", { label: "$\\eta_{A} =$", relTolerance: 0.01 }), zahlFeld(r3(e2), "%", { label: "$\\eta_{B} =$", relTolerance: 0.01 })], "Bei jedem Vorschlag ändert sich nur eine der beiden Temperaturen. η_max = 1 − T_kalt : T_warm.", weg);
  return {
    intro: [T(`Eine Wärmekraftmaschine arbeitet zwischen ${deutsch(tw)} K und ${deutsch(tk)} K. Vorschlag A: die heiße Seite um ${deutsch(dw)} K erhöhen. Vorschlag B: die kalte Seite um ${deutsch(dk)} K senken.`)],
    steps: [
      mitFehlern(rechnung, (_, i) => [
        [i === 0 ? e2 : e1, "Das gehört zum anderen Vorschlag. Welche Temperatur ändert sich hier?"],
        [(1 - tk / tw) * 100, "So groß ist der Wirkungsgrad ohne Änderung. Welche Temperatur ändert der Vorschlag?"],
        [i === 0 ? (tk / (tw + dw)) * 100 : ((tk - dk) / tw) * 100, "Das ist T_kalt : T_warm. Welcher Anteil bleibt für die Nutzenergie übrig?"],
      ]),
      schritt("Welcher Vorschlag bringt mehr?", [wahl(rng, richtig, [tW, tK, beide].filter((x) => x !== richtig).map((x) => WG(x, x === beide ? "Vergleiche deine beiden Ergebnisse. Sind sie wirklich gleich?" : "Vergleiche deine beiden Ergebnisse. Welches ist größer?")))], "Vergleiche die beiden Wirkungsgrade.", `${weg}\n${dw === dk ? "Bei gleich großer Änderung bringt das Senken der kalten Seite mehr." : richtig}`),
    ],
    context: `grenze 3 ${tk} ${tw} ${dw} ${dk}`,
  };
};

const realS1: Werk = (rng) => {
  const tk = pick(rng, [280, 290, 300]);
  const tw = pick(rng, [500, 600, 700, 800]);
  const emax = r3((1 - tk / tw) * 100);
  const moeglich = rng() < 0.5;
  const behauptet = moeglich ? Math.max(5, Math.round(emax * 0.6)) : Math.round(emax + 10);
  return {
    intro: [T(`Ein Hersteller gibt für eine Maschine zwischen ${deutsch(tw)} K und ${deutsch(tk)} K einen Wirkungsgrad von ${deutsch(behauptet)} % an.`)],
    steps: [
      schritt("Wie groß ist der höchstmögliche Wirkungsgrad?", [zahlFeld(emax, "%", { label: "$\\eta_{max} =$", relTolerance: 0.02 })], "η_max = 1 − T_kalt : T_warm.", `η_max = 1 − ${deutsch(tk)} K : ${deutsch(tw)} K = ${deutsch(emax)} %`),
      schritt("Ist die Angabe des Herstellers möglich?", [wahl(rng, moeglich ? "Ja, sie liegt unter dem Maximum." : "Nein, sie liegt über dem Maximum.", [
        WG(moeglich ? "Nein, sie liegt über dem Maximum." : "Ja, sie liegt unter dem Maximum.", `Vergleiche ${deutsch(behauptet)} % mit deinem Ergebnis. Was ist größer?`),
      ])], "Kann eine echte Maschine besser sein als die ideale?", moeglich ? `${deutsch(behauptet)} % liegt unter ${deutsch(emax)} %. Das ist möglich.` : `${deutsch(behauptet)} % liegt über ${deutsch(emax)} %. Das kann keine Maschine erreichen.`),
    ],
    context: `real 1 ${tk} ${tw} ${moeglich}`,
  };
};
const realS2: Werk = (rng) => {
  const tk = pick(rng, [290, 300, 320]);
  const tw = pick(rng, [500, 600, 800, 900, 1000]);
  const anteil = pick(rng, [0.4, 0.5, 0.6, 0.7]);
  const emax = r3((1 - tk / tw) * 100);
  const real = r3(emax * anteil);
  const erg = r3((real / emax) * 100);
  return {
    intro: [T(`Ein Kraftwerk arbeitet zwischen ${deutsch(tw)} K und ${deutsch(tk)} K. Tatsächlich erreicht es ${deutsch(real)} % Wirkungsgrad.`)],
    steps: [
      schritt("Wie groß ist der höchstmögliche Wirkungsgrad?", [zahlFeld(emax, "%", { label: "$\\eta_{max} =$", relTolerance: 0.01 })], "η_max = 1 − T_kalt : T_warm.", `η_max = 1 − ${deutsch(tk)} K : ${deutsch(tw)} K = ${deutsch(emax)} %`),
      schritt("Wie viel Prozent des Maximums erreicht das Kraftwerk?", [zahlFeld(erg, "%", { label: "Anteil =", relTolerance: 0.02, fehler: [{ wert: r3(emax - real), frage: "Das ist der Unterschied in Prozentpunkten. Gefragt ist der Anteil am Maximum." }] })], "Teile den realen Wirkungsgrad durch den höchstmöglichen.", `${deutsch(real)} % : ${deutsch(emax)} % ≈ ${deutsch(erg)} %`),
    ],
    context: `real 2 ${tk} ${tw} ${anteil}`,
  };
};
const REAL_L3: Frage[] = [
  { frage: "Warum erreicht ein echter Motor nicht den höchstmöglichen Wirkungsgrad?", richtig: "Reibung und Wärmeleitung geben Wärme ab.", falsch: [WG("Weil das Maximum falsch berechnet ist.", "Das Maximum gilt für eine ideale Maschine. Was hat ein echter Motor zusätzlich?"), WG("Weil sein Brennstoff zu wenig Energie hat.", "Die Energie des Brennstoffs steckt schon in der Wärme. Was gibt ein echter Motor zusätzlich ab?")], hint: "Was hat ein echter Motor, das eine ideale Maschine nicht hat?", erklaerung: "Reibung in Lagern und am Kolben sowie Wärmeleitung durch die Wände geben zusätzlich Energie an die Umgebung ab." },
  { frage: "Die Zylinderwände eines Motors werden heiß. Was bedeutet das für den Wirkungsgrad?", richtig: "Er sinkt, Wärme fließt ungenutzt nach außen.", falsch: [WG("Er steigt, der Motor arbeitet stärker.", "Die Wärme fließt durch die Wand nach außen. Wird sie dabei genutzt?"), WG("Das spielt für den Wirkungsgrad keine Rolle.", "Die Wärme in den Wänden fehlt dem Gas. Ändert das den Wirkungsgrad?")], hint: "Wird die Wärme in den Wänden genutzt?", erklaerung: "Wärme, die durch die Wände nach außen fließt, treibt den Kolben nicht an. Der Wirkungsgrad sinkt." },
  { frage: "Ein Kolben reibt am Zylinder. Was geschieht mit dieser Energie?", richtig: "Sie wird zu thermischer Energie der Umgebung.", falsch: [WG("Sie wird im Kolben für den nächsten Takt gespeichert.", "Reibung erwärmt Kolben und Zylinder. Wird die Energie dann gespeichert?"), WG("Sie erhöht die Nutzenergie des Motors.", "Reibung bremst den Kolben. Kann das die Nutzenergie erhöhen?")], hint: "Was bewirkt Reibung?", erklaerung: "Reibung wandelt Bewegungsenergie in thermische Energie um, die an die Umgebung abgegeben wird." },
  { frage: "Wie kann man den realen Wirkungsgrad näher an das Maximum bringen?", richtig: "Reibung verringern und Wände dämmen.", falsch: [WG("Die kalte Seite heizen.", "Dann sinkt schon das Maximum. Was verringert die zusätzliche Wärmeabgabe?"), WG("Den Motor möglichst schnell laufen lassen.", "Schnelleres Laufen erhöht eher die Reibung. Was hilft wirklich?")], hint: "Was verursacht den Abstand zwischen realem und maximalem Wirkungsgrad?", erklaerung: "Weniger Reibung und gut gedämmte Wände lassen weniger Wärme ungenutzt nach außen fließen." },
  { frage: "Ein Auspuff stößt heiße Abgase aus. Was bedeutet das?", richtig: "Ein Teil der Wärme geht ungenutzt nach außen.", falsch: [WG("Der Motor nutzt die Wärme vollständig.", "Die Abgase sind noch heiß. Wird diese Energie im Motor genutzt?"), WG("Die heißen Abgase dienen nur dazu, den Motor zu kühlen.", "Die Abgase tragen Energie fort. Wird sie für den Antrieb genutzt?")], hint: "Wird die Wärme der heißen Abgase im Motor genutzt?", erklaerung: "Die heißen Abgase tragen Energie fort, die nicht genutzt wird. Das ist ein Teil der Wärme an die kalte Seite." },
  { frage: "Ein Motor wird gut geschmiert. Was ändert sich?", richtig: "Sein realer Wirkungsgrad steigt etwas.", falsch: [WG("Sein η_max wird dadurch größer.", "Kommt Reibung in der Formel für η_max vor?"), WG("Sein realer Wirkungsgrad erreicht dann 100 %.", "Die Maschine gibt weiter Wärme an die kalte Seite ab. Kann sie dann alles nutzen?")], hint: "Was bewirkt das Schmieren an den Lagern und Kolben?", erklaerung: "Weniger Reibung heißt: Weniger Energie wird nebenbei zu Wärme. Das Maximum bleibt gleich." },
  { frage: "Ein Kraftwerk erreicht real 40 %, sein η_max ist 65 %. Was bedeutet das?", richtig: "Ein Teil fehlt durch Reibung und Wärmeleitung.", falsch: [WG("Die restlichen 60 % verschwinden.", "Energie verschwindet nicht. Wohin fließt sie?"), WG("Das höchstmögliche η_max wurde hier falsch berechnet.", "Gilt das Maximum für eine echte oder für eine ideale Maschine?")], hint: "Für welche Maschine gilt η_max?", erklaerung: "Ideal wären 65 % möglich. Reibung und Wärmeleitung senken den realen Wert auf 40 %, der Rest fließt als Wärme ab." },
  { frage: "Worauf weist ein großer Abstand zwischen realem Wirkungsgrad und η_max hin?", richtig: "Auf viel Reibung und Wärmeabgabe.", falsch: [WG("Auf einen zu großen Temperaturunterschied.", "Ein großer Temperaturunterschied erhöht das Maximum. Woran liegt der Abstand?"), WG("Auf einen Rechenfehler beim Maximum.", "Das Maximum folgt allein aus den Temperaturen. Woran liegt der Abstand?")], hint: "Was senkt den realen Wirkungsgrad unter das Maximum?", erklaerung: "Je mehr Reibung und Wärmeleitung, desto weiter liegt der reale Wirkungsgrad unter dem Maximum." },
];

// ---------------------------------------------------------------------------
// 4.8 Energieversorgung heute und morgen

const PERP_KARTEN: KorbKarte[] = [
  { text: "Windrad, das bei Wind Strom erzeugt", korb: 0 }, { text: "Uhr, die von einer Feder angetrieben wird, die man aufzieht", korb: 0 }, { text: "Taschenrechner mit Solarzelle im Licht", korb: 0 },
  { text: "Wasserrad in einem Bach", korb: 0 }, { text: "Stirlingmotor auf heißem Tee", korb: 0 }, { text: "Auto, dessen Generator beim Bremsen den Akku lädt und das sonst Strom tankt", korb: 0 },
  { text: "Rad mit Magneten, das ewig eine Lampe versorgt", korb: 1 }, { text: "Elektromotor, der sich mit seinem eigenen Generator versorgt", korb: 1 }, { text: "Pumpe, die ihr eigenes Wasserrad mit Wasser speist und noch eine Mühle antreibt", korb: 1 },
  { text: "Lampe, die die Solarzelle beleuchtet, von der sie ihren Strom bekommt", korb: 1 }, { text: "Fahrrad, dessen Dynamo den eigenen Antriebsmotor allein versorgt", korb: 1 }, { text: "Schiff, das mit einer Wasserschraube den Strom für seinen eigenen Antrieb erzeugt", korb: 1 },
];
const perpS1: Werk = (rng) => {
  const k = koerbe(rng, ["kann funktionieren", "kann nicht funktionieren"], PERP_KARTEN, 6);
  return {
    intro: [T("Ein Erfinder stellt seine Maschinen vor.")],
    steps: [schritt("Ordne jede Maschine ein.", [k], "Woher bekommt jede Maschine ihre Energie?", "Eine Maschine kann nur funktionieren, wenn sie von außen Energie bekommt. Wer sich selbst versorgen soll, gibt ständig Energie als Wärme ab und bleibt stehen.")],
    context: `perpetuum 1 ${k.left.join("|")}`,
  };
};
const PERP_L2: Frage[] = [
  { frage: "Warum bleibt jede Maschine ohne Energiezufuhr irgendwann stehen?", richtig: "Durch Reibung wird Energie entwertet.", falsch: [WG("Weil die Energie dabei vernichtet wird.", "Energie bleibt erhalten. Was geschieht mit ihr durch Reibung?"), WG("Weil sich die Energie mit der Zeit abnutzt.", "Maschinen werden nicht müde. Was geschieht mit der Energie durch Reibung?")], hint: "Was geschieht mit der Energie durch Reibung?", erklaerung: "Durch Reibung fließt Energie als Wärme in die Umgebung. Dort ist sie entwertet und treibt die Maschine nicht mehr an." },
  { frage: "Eine Maschine soll mehr Energie abgeben, als sie aufnimmt. Welchem Gesetz widerspricht das?", richtig: "Der Energieerhaltung.", falsch: [WG("Dem Gesetz von Boyle-Mariotte.", "Das Gesetz betrifft Druck und Volumen von Gasen. Welches Gesetz sagt, dass Energie nicht entsteht?"), WG("Keinem, das ist möglich.", "Woher käme die zusätzliche Energie?")], hint: "Kann Energie aus dem Nichts entstehen?", erklaerung: "Energie entsteht nicht aus dem Nichts. Eine Maschine kann nicht mehr abgeben, als sie aufnimmt." },
  { frage: "Eine Maschine soll die Wärme der Umgebungsluft vollständig in Bewegung umwandeln. Warum geht das nicht?", richtig: "Es fehlt eine kältere Seite.", falsch: [WG("Weil die Luft keine Energie hat.", "Die Luft hat thermische Energie. Was braucht eine Wärmekraftmaschine aber außerdem?"), WG("Weil das die Energieerhaltung verletzt.", "Die Energie wäre ja vorhanden. Was fehlt einer Wärmekraftmaschine hier?")], hint: "Was braucht eine Wärmekraftmaschine außer einer Wärmequelle?", erklaerung: "Ohne kältere Seite kann keine Wärmekraftmaschine Wärme in Bewegung umwandeln. Die Energie der Umgebungsluft ist entwertet." },
  { frage: "Ein Pendel schwingt im luftleeren Raum sehr lange. Ist es ein Perpetuum mobile?", richtig: "Nein, die Reibung am Aufhängepunkt bremst es.", falsch: [WG("Ja, es schwingt ewig.", "Ohne Luft fällt der Luftwiderstand weg. Berührt das Pendel trotzdem noch etwas?"), WG("Ja, es liefert ständig Energie.", "Würde man ihm Energie entnehmen, würde es langsamer. Liefert es dann ständig Energie?")], hint: "Was berührt das Pendel auch ohne Luft?", erklaerung: "Am Aufhängepunkt reibt das Pendel auch ohne Luft. Seine Energie wird nach und nach entwertet, und es bleibt irgendwann stehen." },
  { frage: "Was unterscheidet „Energieerhaltung“ und „Energieentwertung“ beim Perpetuum mobile?", richtig: "Die Menge bleibt, die Nutzbarkeit sinkt.", falsch: [WG("Die Menge sinkt, die Nutzbarkeit bleibt.", "Energie bleibt immer erhalten. Was ändert sich durch Reibung?"), WG("Beides heißt dasselbe.", "Die Menge bleibt gleich. Was ändert sich trotzdem?")], hint: "Ändert sich die Menge der Energie? Ändert sich ihre Nutzbarkeit?", erklaerung: "Die Energiemenge bleibt erhalten, aber durch Reibung wird sie entwertet. Darum läuft keine Maschine ewig." },
  { frage: "Ein Kreisel läuft auf einer glatten Platte lange, wird aber langsamer. Warum?", richtig: "Reibung entwertet nach und nach Energie.", falsch: [WG("Seine Energie wird dabei vernichtet.", "Energie bleibt erhalten. Wohin fließt sie durch Reibung?"), WG("Schon das Drehen allein kostet Energie.", "Braucht eine Drehung ohne Reibung neue Energie?")], hint: "Was berührt der Kreisel beim Drehen?", erklaerung: "An der Spitze und an der Luft reibt der Kreisel. Dabei wird seine Bewegungsenergie zu Wärme und ist entwertet." },
  { frage: "Ein Motor treibt einen Generator, der den Motor und eine Lampe versorgt. Woran scheitert das zuerst?", richtig: "Die Lampe braucht Energie, die fehlt.", falsch: [WG("Der Strom fließt in die falsche Richtung.", "Die Richtung lässt sich richtig bauen. Woher käme die Energie für die Lampe?"), WG("Die Lampe ist für den Motor zu hell.", "Es geht um die Energiebilanz. Kann der Motor mehr abgeben, als er bekommt?")], hint: "Vergleiche, was in den Kreis hineingeht und was herauskommt.", erklaerung: "Die Lampe gibt Energie ab, ohne dass neue hineinkommt. Das widerspricht der Energieerhaltung." },
  { frage: "Ein Erfinder sagt, seine Maschine laufe 100 Jahre ohne Energiezufuhr, weil sie fast keine Reibung habe. Was ist das Problem?", richtig: "Fast keine Reibung ist nicht keine Reibung.", falsch: [WG("Kein Problem, wenig Reibung reicht dafür.", "Auch kleine Reibung entwertet ständig Energie. Was geschieht über lange Zeit?"), WG("100 Jahre sind für einen sicheren Beweis zu kurz.", "Es geht nicht um die Dauer. Was geschieht durch kleine Reibung?")], hint: "Was geschieht durch kleine Reibung über lange Zeit?", erklaerung: "Auch kleine Reibung entwertet ständig Energie. Ohne Zufuhr wird die Maschine immer langsamer." },
];
const PERP_L3: Frage[] = [
  { frage: "Ein Schiff soll mit einer Wasserschraube den Strom für seinen eigenen Antrieb erzeugen. Was sagst du?", richtig: "Es wird langsamer und bleibt stehen.", falsch: [WG("Es fährt dann ohne Ende immer weiter.", "Die Wasserschraube bremst das Schiff. Kann der Antrieb daraus mehr gewinnen, als er braucht?"), WG("Es wird immer schneller.", "Woher käme die zusätzliche Energie?")], hint: "Woher bekommt die Wasserschraube ihre Energie?", erklaerung: "Die Wasserschraube nimmt dem Schiff Bewegungsenergie. Daraus kommt weniger zurück, als der Antrieb braucht." },
  { frage: "Mia: „Ein Kühlschrank macht kalt, das Kalte treibt einen Stirlingmotor, der den Kühlschrank antreibt.“ Ben: „Das bleibt stehen.“ Wer hat recht?", richtig: "Ben.", falsch: [WG("Mia.", "Der Kühlschrank braucht Energie, der Stirlingmotor gibt höchstens einen Teil zurück. Kann das reichen?"), WG("Beide.", "Entweder läuft es oder nicht. Wer hat recht?")], hint: "Kann der Stirlingmotor so viel Energie zurückgeben, wie der Kühlschrank braucht?", erklaerung: "Der Stirlingmotor liefert weniger Energie, als der Kühlschrank braucht. Die Anlage bleibt stehen." },
  { frage: "Ein Erfinder verbindet Solarzelle und Lampe so, dass die Lampe die Solarzelle beleuchtet. Läuft das ewig?", richtig: "Nein, die Lampe erlischt.", falsch: [WG("Ja, das Licht läuft im Kreis.", "Solarzelle und Lampe haben Wirkungsgrade unter 100 %. Bleibt genug Energie übrig?"), WG("Ja, wenn die Solarzelle groß genug ist.", "Auch eine große Solarzelle wandelt nur einen Teil um. Reicht das für die Lampe?")], hint: "Haben Solarzelle und Lampe einen Wirkungsgrad von 100 %?", erklaerung: "Bei jeder Umwandlung wird ein Teil entwertet. Die Lampe bekommt immer weniger Energie und erlischt." },
  { frage: "Wie prüfst du am schnellsten, ob eine Maschine ein Perpetuum mobile sein soll?", richtig: "Suche, woher sie ihre Energie bekommt.", falsch: [WG("Prüfe, ob alle ihre Teile gut geschmiert sind.", "Auch gut geschmierte Teile reiben ein wenig. Was braucht jede Maschine, die Energie abgibt?"), WG("Miss, wie schnell sie sich dreht.", "Die Drehzahl sagt nicht, woher die Energie kommt. Was braucht jede Maschine?")], hint: "Was braucht jede Maschine, die Energie abgibt?", erklaerung: "Findest du keine Energiequelle, kann die Maschine auf Dauer keine Energie abgeben." },
  { frage: "Ein Uhrwerk wird durch Schwankungen der Lufttemperatur aufgezogen und läuft jahrelang. Ist das ein Perpetuum mobile?", richtig: "Nein, es nutzt Energie aus der Umgebung.", falsch: [WG("Ja, es läuft ohne Energiezufuhr.", "Die Temperaturschwankungen liefern Energie. Läuft es dann ohne Zufuhr?"), WG("Ja, weil es jahrelang ganz von allein läuft.", "Es kommt nicht auf die Dauer an. Woher kommt die Energie?")], hint: "Woher kommt die Energie für das Aufziehen?", erklaerung: "Die Uhr nutzt Energie aus den Temperaturschwankungen der Umgebung. Sie hat also eine Energiequelle." },
  { frage: "Ein Brunnen soll sein Wasser selbst hochheben und dabei noch ein Rad treiben. Was fehlt?", richtig: "Eine Energiequelle von außen.", falsch: [WG("Ein viel größeres Becken ganz unten.", "Ein größeres Becken speichert nur. Woher käme die Energie zum Heben?"), WG("Ein leichteres Wasserrad.", "Auch ein leichtes Rad hat Reibung. Woher käme der Ersatz?")], hint: "Was kostet es, Wasser hochzuheben?", erklaerung: "Zum Heben braucht man so viel Energie, wie das fallende Wasser abgibt. Für das Rad bliebe nichts, und Reibung kommt dazu." },
  { frage: "Eine Uhr mit Gewichtsantrieb läuft eine Woche, dann zieht man sie auf. Ist sie ein Perpetuum mobile?", richtig: "Nein, beim Aufziehen kommt Energie hinein.", falsch: [WG("Ja, weil sie so viele Tage am Stück läuft.", "Es kommt nicht auf die Dauer an. Woher kommt die Energie?"), WG("Ja, weil kein Strom nötig ist.", "Auch ohne Strom kann Energie zugeführt werden. Was geschieht beim Aufziehen?")], hint: "Was geschieht beim Aufziehen mit den Gewichten?", erklaerung: "Beim Aufziehen werden die Gewichte gehoben und bekommen Höhenenergie. Die Uhr hat eine Energiequelle." },
  { frage: "Warum werden Patente für ein Perpetuum mobile grundsätzlich abgelehnt?", richtig: "Es widerspricht der Energieerhaltung.", falsch: [WG("Weil der Bau viel zu teuer wäre.", "Es geht um Physik, nicht um Kosten. Welchem Gesetz widerspricht es?"), WG("Weil es für Menschen zu gefährlich wäre.", "Es geht um Physik. Welchem Gesetz widerspricht es?")], hint: "Welchem Gesetz widerspricht eine Maschine, die ohne Zufuhr Energie abgibt?", erklaerung: "Eine Maschine, die ohne Zufuhr Energie abgibt, widerspricht der Energieerhaltung. Sie kann nicht funktionieren." },
];

/** gerade Anteile, damit man sie an der Achse ablesen kann; „Sonstige“ mindestens 2 */
const mix = (rng: Rng) => {
  for (;;) {
    const wind = pick(rng, [24, 26, 28, 30, 32]), solar = pick(rng, [10, 12, 14]), bio = pick(rng, [6, 8]), wasser = 4;
    const kohle = pick(rng, [16, 18, 20, 22]), gas = pick(rng, [12, 14, 16]);
    const rest = 100 - wind - solar - bio - wasser - kohle - gas;
    if (rest >= 2) return { wind, solar, bio, wasser, kohle, gas, rest };
  }
};
const balken = (title: string, daten: readonly (readonly [string, number])[], max: number): Content => ({ t: "bars", orientation: "horizontal", title, labels: daten.map((d) => d[0]), values: daten.map((d) => d[1]), axisStep: 2, max, unit: "%" });
const mixDaten = (m: ReturnType<typeof mix>) => [["Wind", m.wind], ["Sonne", m.solar], ["Biomasse", m.bio], ["Wasserkraft", m.wasser], ["Kohle", m.kohle], ["Erdgas", m.gas], ["Sonstige", m.rest]] as const;
const MIX_TITEL = "Anteile an der Stromerzeugung (Beispielwerte)";
const versorgungS1: Werk = (rng) => {
  const m = mix(rng);
  const ern = m.wind + m.solar + m.bio + m.wasser;
  return {
    intro: [],
    steps: [schritt("Wie groß ist der Anteil der erneuerbaren Energien zusammen?", [balken(MIX_TITEL, mixDaten(m), 36), zahlFeld(ern, "%", { label: "Anteil =", tolerance: 0.5, fehler: [{ wert: m.wind + m.solar, frage: "Wind und Sonne sind erneuerbar. Welche Energieträger im Diagramm sind es noch?" }] })], "Welche Energieträger im Diagramm sind erneuerbar?", `Wind, Sonne, Biomasse und Wasserkraft:\n${m.wind} % + ${m.solar} % + ${m.bio} % + ${m.wasser} % = ${ern} %`)],
    context: `versorgung 1 ${m.wind} ${m.solar} ${m.bio} ${m.kohle} ${m.gas}`,
  };
};
const versorgungS2: Werk = (rng) => {
  const a = { wind: pick(rng, [16, 18, 20]), solar: pick(rng, [4, 6, 8]), kohle: pick(rng, [36, 38, 40]) };
  const dWind = pick(rng, [4, 6, 8, 10, 12]), dSolar = pick(rng, [4, 6, 8, 10, 12]);
  const b = { wind: a.wind + dWind, solar: a.solar + dSolar, kohle: a.kohle - pick(rng, [14, 16, 20]) };
  const beide = "Bei beiden um gleich viele.";
  const richtig = dWind === dSolar ? beide : dWind > dSolar ? "Wind." : "Sonne.";
  const daten = (x: typeof a) => [["Wind", x.wind], ["Sonne", x.solar], ["Kohle", x.kohle]] as const;
  return {
    intro: [{ t: "figrow", phoneCols: 1, items: [{ content: balken("Vor zehn Jahren", daten(a), 40), label: "Beispielwerte" }, { content: balken("Heute", daten(b), 40), label: "Beispielwerte" }] }],
    steps: [
      schritt("Um wie viele Prozentpunkte ist der Anteil der Kohle gesunken?", [{ t: "text", parts: ["Abnahme: ", { gap: "number", answer: a.kohle - b.kohle, unit: "Prozentpunkte" }] }], "Lies beide Anteile ab und ziehe den heutigen vom früheren ab.", `${a.kohle} % − ${b.kohle} % = ${a.kohle - b.kohle} Prozentpunkte`),
      schritt("Bei welchem Energieträger ist der Anteil um mehr Prozentpunkte gestiegen?", [wahl(rng, richtig, ["Wind.", "Sonne.", beide].filter((x) => x !== richtig).map((x) => WG(x, x === beide ? "Berechne für beide die Zunahme. Sind die Werte gleich?" : "Lies für beide den früheren und den heutigen Anteil ab. Wie viele Prozentpunkte sind jeweils dazugekommen?")))], "Berechne die Zunahme in Prozentpunkten für Wind und für Sonne.", `Wind: +${dWind} Prozentpunkte\nSonne: +${dSolar} Prozentpunkte`),
    ],
    context: `versorgung 2 ${a.wind} ${b.wind} ${a.solar} ${b.solar} ${a.kohle} ${b.kohle}`,
  };
};
const versorgungS3: Werk = (rng) => {
  const m = mix(rng);
  const P = pick(rng, [50, 60, 70]);
  const [x, y] = sample(rng, mixDaten(m).slice(0, 6), 2) as [readonly [string, number], readonly [string, number]];
  if (x[1] === y[1]) return versorgungS3(rng);
  const [gross, klein] = x[1] > y[1] ? [x, y] : [y, x];
  const d = r3((P * (gross[1] - klein[1])) / 100);
  return {
    intro: [T(`Im Mittel werden ${deutsch(P)} GW elektrische Leistung erzeugt.`)],
    steps: [schritt(`Wie viel mehr Leistung liefert ${gross[0]} als ${klein[0]}?`, [balken(MIX_TITEL, mixDaten(m), 36), zahlFeld(d, "GW", { label: "$\\Delta P =$", relTolerance: 0.01, fehler: [{ wert: r3((P * gross[1]) / 100), frage: `Das ist die ganze Leistung von ${gross[0]}. Gefragt ist der Unterschied.` }, { wert: r3((P * (gross[1] + klein[1])) / 100), frage: "Du hast die beiden zusammengezählt. Gefragt ist der Unterschied." }, { wert: gross[1] - klein[1], frage: "Das ist der Unterschied in Prozentpunkten. Wie viel Leistung ist das?" }] })], "Lies beide Anteile ab. Welcher Teil der Gesamtleistung ist der Unterschied?", `${gross[1]} % − ${klein[1]} % = ${gross[1] - klein[1]} %\nΔP = ${deutsch(P)} GW · ${deutsch((gross[1] - klein[1]) / 100)} = ${deutsch(d)} GW`)],
    context: `versorgung 3 ${P} ${gross[0]} ${gross[1]} ${klein[0]} ${klein[1]}`,
  };
};

const KWK_KARTEN: KorbKarte[] = [
  { text: "Strom für das Netz", korb: 0 }, { text: "warmes Wasser für die Heizung", korb: 0 }, { text: "Wärme für warmes Duschwasser", korb: 0 },
  { text: "Wärme, die über den Schornstein entweicht", korb: 1 }, { text: "Wärme, die das Gehäuse an die Kellerluft abgibt", korb: 1 }, { text: "Schall des Motors", korb: 1 },
  { text: "Strom für die Pumpen im eigenen Haus", korb: 0 }, { text: "Wärme für eine Fußbodenheizung", korb: 0 }, { text: "warme Abgase hinter dem Wärmetauscher", korb: 1 },
];
const kwkS1: Werk = (rng) => {
  const k = koerbe(rng, ["wird genutzt", "bleibt ungenutzt"], KWK_KARTEN, 6);
  return {
    intro: [T("Ein Blockheizkraftwerk im Keller verbrennt Erdgas in einem Motor, der einen Generator antreibt. Ordne die Energieflüsse zu.")],
    steps: [schritt("Ordne zu.", [k], "Was davon wird noch gebraucht?", "Genutzt werden Strom und Wärme für Heizung und Warmwasser. Ungenutzt bleiben Abwärme über Schornstein und Gehäuse sowie Schall.")],
    context: `kwk 1 ${k.left.join("|")}`,
  };
};
const kwkS2: Werk = (rng) => {
  const zu = pick(rng, [200, 400, 500, 1000]);
  const s = pick(rng, [0.25, 0.3, 0.35]), w = pick(rng, [0.5, 0.55, 0.6]);
  const strom = r3(zu * s), waerme = r3(zu * w);
  const eta = r3((s + w) * 100);
  return {
    intro: [T(`Ein Blockheizkraftwerk bekommt mit dem Erdgas ${deutsch(zu)} kW zugeführt. Es liefert ${deutsch(strom)} kW elektrische Leistung und ${deutsch(waerme)} kW Wärme für die Heizung.`)],
    steps: [
      schritt("Wie groß ist der elektrische Wirkungsgrad allein?", [zahlFeld(r3(s * 100), "%", { label: "$\\eta_{el} =$", relTolerance: 0.02 })], "Teile die elektrische Leistung durch die zugeführte.", `η_el = ${deutsch(strom)} kW : ${deutsch(zu)} kW = ${deutsch(r3(s * 100))} %`),
      schritt("Wie groß ist der Gesamtwirkungsgrad, wenn auch die Wärme genutzt wird?", [zahlFeld(eta, "%", { label: "$\\eta_{ges} =$", relTolerance: 0.02, fehler: [{ wert: r3(w * 100), frage: "Das ist nur der Anteil der Wärme. Was wird insgesamt genutzt?" }] })], "Genutzt werden Strom und Wärme zusammen.", `η_ges = (${deutsch(strom)} kW + ${deutsch(waerme)} kW) : ${deutsch(zu)} kW = ${deutsch(eta)} %`),
    ],
    context: `kwk 2 ${zu} ${s} ${w}`,
  };
};
const kwkS3: Werk = (rng) => {
  const s = pick(rng, [30, 33, 35, 38]), w = pick(rng, [48, 50, 52, 55]);
  const etaK = pick(rng, [0.38, 0.4, 0.45]), etaH = pick(rng, [0.9, 0.95]);
  const eine = (x: number) => Math.round(x * 10) / 10;
  const bK = eine(s / etaK), bH = eine(w / etaH);
  const summe = eine(bK + bH), spar = eine(summe - 100);
  return {
    intro: [T(`Ein Blockheizkraftwerk erzeugt aus 100 kWh Erdgas ${deutsch(s)} kWh Strom und ${deutsch(w)} kWh Wärme. Getrennt erzeugt man den Strom in einem Kraftwerk mit ${deutsch(etaK * 100)} % Wirkungsgrad und die Wärme in einem Heizkessel mit ${deutsch(etaH * 100)} %.`)],
    steps: [
      schritt(`Wie viel Erdgas braucht das Kraftwerk für ${deutsch(s)} kWh Strom?`, [zahlFeld(bK, "kWh", { label: "$E =$", relTolerance: 0.02, fehler: [{ wert: r3(s * etaK), frage: "Das Kraftwerk braucht mehr Erdgas, als es Strom liefert. Musst du mit dem Wirkungsgrad malnehmen oder durch ihn teilen?" }] })], "Zugeführte Energie = genutzte Energie : Wirkungsgrad.", `E = ${deutsch(s)} kWh : ${deutsch(etaK)} = ${deutsch(bK)} kWh`),
      schritt(`Wie viel Erdgas braucht der Heizkessel für ${deutsch(w)} kWh Wärme?`, [zahlFeld(bH, "kWh", { label: "$E =$", relTolerance: 0.02 })], "Zugeführte Energie = genutzte Energie : Wirkungsgrad.", `E = ${deutsch(w)} kWh : ${deutsch(etaH)} = ${deutsch(bH)} kWh`),
      schritt("Wie viel Erdgas spart das Blockheizkraftwerk gegenüber der getrennten Erzeugung?", [zahlFeld(spar, "kWh", { label: "Ersparnis =", relTolerance: 0.03 })], "Vergleiche den Erdgasbedarf beider Lösungen.", `Getrennt: ${deutsch(bK)} kWh + ${deutsch(bH)} kWh = ${deutsch(summe)} kWh\nErsparnis: ${deutsch(summe)} kWh − 100 kWh = ${deutsch(spar)} kWh`),
    ],
    context: `kwk 3 ${s} ${w} ${etaK} ${etaH}`,
  };
};

// ---------------------------------------------------------------------------
// Blöcke Kapitel 4

export const phy10KreisBlocks: BlockDef[] = [
  block3("teilchenmodell-gas", [teilchenS1, teilchenS2, teilchenS3]),
  block3("gasdruck-modell", [pool2(DRUCK_LUECKE), druckS2, druckS3]),
  block3("temperaturskalen-umrechnen", [skalenS1, skalenS2, skalenS3], WTR),
  block3("druck-berechnen", [druckBerechnenS1, druckBerechnenS2, druckBerechnenS3], WTR),
  block3("druck-einheiten", [druckEinheitenS1, druckEinheitenS2, druckEinheitenS3], WTR),
  block3("druck-ueberdruck", [ueberS1, ueberS2, ueberS3], WTR),
  block3("druck-kraft-flaeche", [kraftS1, kraftS2, kraftS3], WTR),
  block3("kelvin-nullpunkt", [nullS1, nullS2, pool2(NULL_L3)]),
  block3("gesetz-amontons", [amontonsS1, amontonsS2, amontonsS3], WTR),
  block3("gesetz-boyle-mariotte", [boyleS1, boyleS2, boyleS3], WTR),
  block3("gesetz-gay-lussac", [gayS1, gayS2, gayS3], WTR),
  block3("gasgesetz-allgemein", [allgS1, allgS2, allgS3], WTR),
  block3("gasgesetz-diagramme", [diagrammS1, diagrammS2, diagrammS3]),
  block3("gas-ideal-real", [idealS1, pool2(IDEAL_L2), idealS3]),
  block3("gas-messreihe-treppenhaus", [treppeS1, treppeS2, treppeS3], WTR),
  block3("gasenergie-isobar", [isobarS1, isobarS2, isobarS3], WTR),
  block3("gasenergie-flaeche", [flaecheS1, flaecheS2, flaecheS3], WTR),
  block3("gasenergie-isotherm", [isothermS1, isothermS2, isothermS3], WTR),
  block3("stirling-aufbau", [stirlingAufbauS1, stirlingAufbauS2, pool2(STIRLING_WIRKUNG)]),
  block3("stirling-kreisprozess", [stirlingKreisS1, stirlingKreisS2, stirlingKreisS3]),
  block3("stirling-flaeche-energie", [flaecheStirlingS1, flaecheStirlingS2, flaecheStirlingS3], WTR),
  block3("stirling-bilanz", [stirlingBilanzS1, stirlingBilanzS2, stirlingBilanzS3], WTR),
  block3("kreisprozess-maschinen", [maschinenS1, maschinenS2, maschinenS3]),
  block3("wirkungsgrad-max-berechnen", [etaMaxS1, etaMaxS2, etaMaxS3], WTR),
  block3("wirkungsgrad-grenze", [pool2(GRENZE_L1), grenzeS2, grenzeS3], WTR),
  block3("wirkungsgrad-real-ideal", [realS1, realS2, pool2(REAL_L3)], WTR),
  block3("perpetuum-mobile", [perpS1, pool2(PERP_L2), pool2(PERP_L3)]),
  block3("energieversorgung-heute", [versorgungS1, versorgungS2, versorgungS3], WTR),
  block3("kwk-bewerten", [kwkS1, kwkS2, kwkS3], WTR),
];
