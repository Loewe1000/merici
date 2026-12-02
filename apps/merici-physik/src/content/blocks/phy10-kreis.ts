// Physik Jahrgang 10, Kapitel 4 „Energieübertragung in Kreisprozessen“ nach KATALOG-JG09-10.md (4.1 bis 4.8).
// Fachlich: p · V = const (Boyle-Mariotte), p/T = const (Amontons), V/T = const (Gay-Lussac), p · V/T = const, Temperaturen in Kelvin.
// ΔE = p · ΔV (Kompression: das Gas nimmt Energie auf), η_max = 1 − T_kalt/T_warm.
// Nicht aufgenommen: Druck in Flüssigkeiten, Dieselmotor, Wärmepumpe, Brennstoffzelle.
// Hausregeln: Gründe als Denkfragen, nie „verloren“ oder „verbraucht“, jede Szene trägt ihre eigene richtige Antwort.
import type { BlockDef, Content, Level, Rng } from "../types";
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
const teilchenEinzel1 = (rng: Rng, sz: (typeof ZUSTAND_SZENEN)[number]): Gen => {
  const falsch = (Object.keys(BESCHREIBUNG) as Zustand[]).filter((z) => z !== sz.z).map((z) => WG(BESCHREIBUNG[z], ZUSTAND_GRUND[z]));
  return {
    intro: [T(sz.s)],
    steps: [schritt("Welche Beschreibung der Teilchen passt?", [wahl(rng, BESCHREIBUNG[sz.z], falsch)], "Ist der Stoff fest, flüssig oder gasförmig?", `Der Stoff ist ${sz.z === "gas" ? "gasförmig" : sz.z === "fest" ? "fest" : "flüssig"}. ${BESCHREIBUNG[sz.z]}`)],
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
const DRUCK_TEXT = { steigt: "Der Druck steigt.", sinkt: "Der Druck sinkt.", gleich: "Der Druck bleibt gleich." } as const;
const druckEinzel2 = (rng: Rng, sz: (typeof DRUCK_SZENEN)[number]): Gen => {
  const grund = { steigt: "Stoßen die Teilchen hier wirklich häufiger oder heftiger an die Wand?", sinkt: "Stoßen die Teilchen hier wirklich seltener oder schwächer an die Wand?", gleich: "Ändern sich hier Temperatur, Volumen oder Teilchenzahl?" } as const;
  return {
    intro: [T(sz.s)],
    steps: [schritt("Wie ändert sich der Gasdruck?", [wahl(rng, DRUCK_TEXT[sz.r], (Object.keys(DRUCK_TEXT) as (keyof typeof DRUCK_TEXT)[]).filter((k) => k !== sz.r).map((k) => WG(DRUCK_TEXT[k], grund[k])))], "Ändern sich Temperatur, Volumen oder Teilchenzahl? Was bedeutet das für die Stöße an die Wand?", `${DRUCK_TEXT[sz.r]} ${sz.r === "gleich" ? "Temperatur, Volumen und Teilchenzahl bleiben gleich, also auch die Stöße an die Wand." : sz.r === "steigt" ? "Die Teilchen stoßen häufiger oder heftiger an die Wand." : "Die Teilchen stoßen seltener oder schwächer an die Wand."}`)],
    context: `druck 2 ${sz.s}`,
  };
};
const druckS2 = zweiSzenen(DRUCK_SZENEN, druckEinzel2, "druck 2");

const faktorText = (f: number): string => {
  if (Math.abs(f - 1) < 1e-9) return "Der Druck bleibt gleich.";
  if (f > 1) return f === 2 ? "Der Druck wird doppelt so groß." : `Der Druck wird ${deutsch(r3(f))}-mal so groß.`;
  const n = Math.round(1 / f);
  const wort: Record<number, string> = { 2: "die Hälfte", 3: "ein Drittel", 4: "ein Viertel", 6: "ein Sechstel", 8: "ein Achtel", 9: "ein Neuntel", 12: "ein Zwölftel" };
  return `Der Druck sinkt auf ${wort[n] ?? `1/${n}`}.`;
};
const aenderung = (was: string, f: number) => (f === 1 ? "" : `${was} ${f === 2 ? "verdoppelt sich" : f === 3 ? "verdreifacht sich" : f === 4 ? "vervierfacht sich" : f === 0.5 ? "halbiert sich" : "sinkt auf ein Drittel"}`);
const druckS3: Werk = (rng) => {
  for (;;) {
    const fT = pick(rng, [1, 2, 0.5, 3]);
    const fV = pick(rng, [1, 2, 0.5, 4, 3]);
    const fN = pick(rng, [1, 1, 2]);
    if ([fT, fV, fN].filter((x) => x !== 1).length < 2) continue;
    const f = (fT * fN) / fV;
    const a1 = fT * fN * fV, a2 = fN / fV, a3 = fT / fV;
    const optionen = [...new Set([f, a1, a2, a3].map((x) => faktorText(x)))];
    if (optionen.length < 3 || optionen[0] !== faktorText(f)) continue;
    const teile = [aenderung("die Kelvin-Temperatur", fT), aenderung("das Volumen", fV), aenderung("die Teilchenzahl", fN)].filter(Boolean);
    const falsch = [
      faktorText(a1) !== faktorText(f) ? WG(faktorText(a1), "Wie wirkt ein größeres Volumen auf die Stöße an die Wand? Steht V im Zähler oder im Nenner?") : null,
      faktorText(a2) !== faktorText(f) && faktorText(a2) !== faktorText(a1) ? WG(faktorText(a2), "Hast du auch berücksichtigt, wie sich die Temperatur ändert?") : null,
      faktorText(a3) !== faktorText(f) && faktorText(a3) !== faktorText(a1) && faktorText(a3) !== faktorText(a2) ? WG(faktorText(a3), "Hast du auch berücksichtigt, wie sich die Teilchenzahl ändert?") : null,
    ].filter((x): x is { text: string; grund: string } => x !== null).slice(0, 2);
    if (falsch.length < 2) continue;
    return {
      intro: [T(`In einem verschlossenen Gefäß ändern sich mehrere Größen zugleich: ${teile.join(", ")}.`)],
      steps: [schritt("Wie ändert sich der Druck?", [wahl(rng, faktorText(f), falsch)], "Der Druck ist proportional zur Kelvin-Temperatur und zur Teilchenzahl und antiproportional zum Volumen. Wende die Faktoren nacheinander an.", `Faktor ${deutsch(fT)} für die Temperatur, ${deutsch(fN)} für die Teilchenzahl, geteilt durch ${deutsch(fV)} für das Volumen: ${deutsch(r3(f))}. ${faktorText(f)}`)],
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
  const feld = (c: number, n: string) => zahlFeld(c + 273, "K", { tolerance: 0.5, label: `$T_${n} =$`, fehler: [{ wert: c - 273, frage: "Du hast 273 abgezogen. Ist die Kelvin-Zahl größer oder kleiner als die Celsius-Zahl?" }] });
  return {
    intro: [T(`${d.s} ${e.s}`)],
    steps: [schritt("Gib beide Temperaturen in Kelvin an.", [feld(d.c, "1"), feld(e.c, "2")], "Wie viel Kelvin sind 0 °C?", `T_1 = ${deutsch(d.c)} + 273 = ${deutsch(d.c + 273)} K\nT_2 = ${deutsch(e.c)} + 273 = ${deutsch(e.c + 273)} K`)],
    context: `skala 1 ${d.c} ${e.c}`,
  };
};
const skalenS2: Werk = (rng) => {
  const [d, e] = sample(rng, K_ZU_C, 2) as [typeof K_ZU_C[number], typeof K_ZU_C[number]];
  const feld = (k: number, n: string) => zahlFeld(k - 273, "°C", { tolerance: 0.5, label: `$\\vartheta_${n} =$`, fehler: [{ wert: k + 273, frage: "Du hast 273 addiert. Ist die Celsius-Zahl größer oder kleiner als die Kelvin-Zahl?" }] });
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
      schritt("Welche Kelvin-Temperatur hat das Gas am Ende?", [zahlFeld(nach + 273, "K", { tolerance: 0.5, label: "$T =$" })], `Wie viel Kelvin sind ${deutsch(nach)} °C?`, `T = ${deutsch(nach)} + 273 = ${deutsch(nach + 273)} K`),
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
  return rechne({
    kontext: `druck 1 ${d.f} ${d.a}`,
    aufgabe: `${d.s} Wie groß ist der Druck?`,
    gegeben: [G("F", "Kraft", d.f, "N"), G("A", "Fläche", d.a, "m²")],
    gesucht: ["p", "Druck", "Pa"],
    formel: F("p = F / A", "F/A", ["p", "F", "A"], [
      { gleichung: "p = F · A", grund: "Eine größere Fläche verteilt die Kraft. Wird der Druck dann größer?" },
      { gleichung: "p = A / F", grund: "Eine größere Kraft drückt stärker. Passt das, wenn F im Nenner steht?" },
    ], undefined, "Wie viel Kraft kommt auf einen Quadratmeter?"),
    antwort: "Der Druck beträgt {wert}.",
    antwortsatz: true,
    zusammen: true,
  }, 1, rng);
};
const druckBerechnenS2: Werk = (rng) => {
  const nachF = rng() < 0.5;
  const A_cm2 = pick(rng, [5, 8, 10, 12, 20, 25, 40, 50]);
  const p = pick(rng, [200000, 300000, 400000, 500000, 800000]);
  const Fk = (p * A_cm2) / 10000;
  if (nachF) {
    return rechne({
      kontext: `druck 2 F ${A_cm2} ${p}`,
      aufgabe: `Auf einen Kolben mit ${deutsch(A_cm2)} cm² Fläche wirkt ein Druck von ${deutsch(p)} Pa. Wie groß ist die Kraft auf den Kolben?`,
      gegeben: [G("p", "Druck", p, "Pa"), G("A", "Fläche", A_cm2, "cm²")],
      gesucht: ["F", "Kraft", "N"],
      formel: F("p = F / A", "F/A", ["p", "F", "A"], [
        { gleichung: "F = p / A", grund: "Eine größere Fläche bekommt bei gleichem Druck mehr Kraft ab. Passt das, wenn A im Nenner steht?" },
        { gleichung: "F = A / p", grund: "Bei größerem Druck wird die Kraft größer. Passt das, wenn p im Nenner steht?" },
      ], "p*A", "Wird die Kraft größer oder kleiner, wenn der Druck oder die Fläche wächst?"),
      antwort: "Die Kraft beträgt {wert}.",
      zusammen: true,
    }, 2, rng);
  }
  return rechne({
    kontext: `druck 2 A ${A_cm2} ${p}`,
    aufgabe: `Ein Kolben überträgt ${deutsch(Fk / 1000)} kN bei einem Druck von ${deutsch(p)} Pa. Wie groß ist die Kolbenfläche in cm²?`,
    gegeben: [G("F", "Kraft", Fk / 1000, "kN"), G("p", "Druck", p, "Pa")],
    gesucht: ["A", "Fläche", "cm²"],
    formel: F("p = F / A", "F/A", ["p", "F", "A"], [
      { gleichung: "A = F · p", grund: "Bei größerem Druck reicht eine kleinere Fläche. Passt das, wenn p im Zähler steht?" },
      { gleichung: "A = p / F", grund: "Bei größerer Kraft braucht man mehr Fläche. Passt das, wenn F im Nenner steht?" },
    ], "F/p", "Braucht man bei größerer Kraft mehr oder weniger Fläche? Und bei größerem Druck?"),
    antwort: "Die Fläche beträgt {wert}.",
    zusammen: true,
  }, 2, rng);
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
  return rechne({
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
  }, 3, rng);
};

const druckEinheitenS1: Werk = (rng) => {
  const hPa = pick(rng, [980, 995, 1005, 1013, 1020, 1030, 850, 700, 500, 300]);
  const rueck = rng() < 0.5;
  return einheitUmrechnen({ stufe: 1, wert: rueck ? hPa * 100 : hPa, von: rueck ? "Pa" : "hPa", nach: rueck ? "hPa" : "Pa", symbol: "p" }, rng);
};
const druckEinheitenS2: Werk = (rng) => {
  const bar = pick(rng, [1.5, 2, 2.2, 2.5, 3, 3.5, 4, 6, 8]);
  const ziel = pick(rng, ["kPa", "hPa", "Pa"] as const);
  const faktor = { kPa: 100, hPa: 1000, Pa: 100000 }[ziel];
  const rueck = rng() < 0.5;
  return einheitUmrechnen({ stufe: 2, wert: rueck ? bar * faktor : bar, von: rueck ? ziel : "bar", nach: rueck ? "bar" : ziel, symbol: "p" }, rng);
};
const DRUCK_GROESSEN = [
  { links: "Luftdruck auf Meereshöhe", rechts: "etwa 1000 hPa" }, { links: "Luftdruck auf der Zugspitze", rechts: "etwa 700 hPa" },
  { links: "Autoreifen (Überdruck)", rechts: "etwa 2,5 bar" }, { links: "Rennradreifen (Überdruck)", rechts: "etwa 8 bar" },
  { links: "Pressluftflasche beim Tauchen", rechts: "etwa 200 bar" }, { links: "fast leerer Raum im Labor", rechts: "fast 0 Pa" },
  { links: "Luftdruck in 10 km Flughöhe", rechts: "etwa 260 hPa" }, { links: "Druck in 10 m Wassertiefe", rechts: "etwa 2 bar" },
];
const druckEinheitenS3: Werk = (rng) => {
  const paare = sample(rng, DRUCK_GROESSEN, 4);
  return {
    intro: [T("Ordne jedem Beispiel den passenden Druck zu.")],
    steps: [schritt("Ordne zu.", [zuordnen(rng, paare)], "Beginne mit dem Luftdruck: etwa 1 bar. Was ist deutlich größer, was kleiner?", paare.map((p) => `${p.links}: ${p.rechts}`).join("\n"))],
    context: `druck-einheiten 3 ${paare.map((p) => p.links.slice(0, 8)).join("|")}`,
  };
};

const MANO = [
  { wo: "Am Fahrradreifen", wert: 3.5 }, { wo: "An einer Spritze, deren Öffnung zugehalten und deren Kolben herausgezogen wird,", wert: -0.4 },
  { wo: "An einem Einmachglas nach dem Abkühlen", wert: -0.3 }, { wo: "An einer Sprudelflasche", wert: 2.5 },
  { wo: "Am Fußball", wert: 0.8 }, { wo: "Am Schlauch eines laufenden Staubsaugers", wert: -0.2 },
  { wo: "An einer aufgepumpten Luftmatratze", wert: 0.1 }, { wo: "An einem Vakuumbeutel", wert: -0.7 },
];
const ueberEinzel = (rng: Rng, d: (typeof MANO)[number] & { s: string }): Gen => {
  const ueber = d.wert > 0;
  return {
    intro: [T(`Ein Manometer zeigt den Druck im Vergleich zum Luftdruck. ${d.wo} zeigt es ${deutsch(d.wert)} bar.`)],
    steps: [schritt("Herrscht dort Überdruck oder Unterdruck?", [wahl(rng, ueber ? "Überdruck." : "Unterdruck.", [
      WG(ueber ? "Unterdruck." : "Überdruck.", `Das Manometer zeigt ${ueber ? "einen positiven" : "einen negativen"} Wert. Ist der Druck dann größer oder kleiner als der Luftdruck?`),
      WG("Genau der Luftdruck.", "Beim Luftdruck zeigt das Manometer 0 bar. Was zeigt es hier?"),
    ])], "Was zeigt das Manometer, wenn innen genau der Luftdruck herrscht?", ueber ? "Ein positiver Wert heißt: Der Druck ist größer als der Luftdruck, es herrscht Überdruck." : "Ein negativer Wert heißt: Der Druck ist kleiner als der Luftdruck, es herrscht Unterdruck.")],
    context: `ueberdruck 1 ${d.wo.slice(0, 16)}`,
  };
};
const ueberS1 = zweiSzenen(MANO.map((m) => ({ ...m, s: "" })), ueberEinzel, "ueberdruck 1");
const ueberS2: Werk = (rng) => {
  const grob = rng() < 0.4;
  const teil = grob ? 0.5 : 0.2;
  const max = grob ? 10 : 4;
  const wert = Number((teil * (2 + Math.floor(rng() * (max / teil - 3)))).toFixed(1));
  const skala: Content = { t: "coord", xMin: 0, xMax: max, xStep: teil, xLabelEvery: grob ? 2 : 1, yMin: 0, yMax: 1, yStep: 1, xLabel: "Überdruck in bar", yLabel: " ", vlines: [{ x: wert, label: "Zeiger", solid: true }] };
  return {
    intro: [T(`Das Bild zeigt die Skala ${grob ? "einer Standpumpe für Rennräder" : "eines Reifenmanometers"} mit dem Zeiger.`)],
    steps: [schritt("Welchen Überdruck zeigt das Manometer?", [skala, zahlFeld(wert, "bar", { label: "$p_{ü} =$", tolerance: teil / 2 })], "Wie viel bar ist ein kleiner Teilstrich wert?", `Ein Teilstrich ist ${deutsch(teil)} bar. Der Zeiger steht bei ${deutsch(wert)} bar.`)],
    context: `ueberdruck 2 ${grob} ${wert}`,
  };
};
const ueberS3: Werk = (rng) => {
  const anz = pick(rng, [1.2, 1.5, 1.8, 2.0, 2.2, 2.5, 3.0, 3.5]);
  const luft = pick(rng, [0.95, 1.0, 1.02]);
  const abs = r3(anz + luft);
  return {
    intro: [T(`Das Manometer am Autoreifen zeigt ${deutsch(anz)} bar Überdruck. Der Luftdruck beträgt ${deutsch(luft)} bar.`)],
    steps: [schritt("Wie groß ist der Druck im Reifen insgesamt (absoluter Druck)?", [zahlFeld(abs, "bar", { label: "$p =$", relTolerance: 0.01, fehler: [{ wert: anz, frage: "Das ist nur der Überdruck. Welcher Druck wirkt zusätzlich schon ohne Aufpumpen?" }, { wert: r3(anz - luft), frage: "Ist der Druck im Reifen kleiner als der Überdruck? Muss man den Luftdruck abziehen oder addieren?" }] })], "Das Manometer zeigt nur, um wie viel der Druck größer ist als der Luftdruck.", `p = ${deutsch(anz)} bar + ${deutsch(luft)} bar = ${deutsch(abs)} bar`)],
    context: `ueberdruck 3 ${anz} ${luft}`,
  };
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
  return rechne({
    kontext: `kraft 1 ${k.s.slice(0, 14)} ${p}`,
    aufgabe: `${k.s} ${deutsch(p)} Pa. Wie groß ist die Kraft?`,
    gegeben: [G("p", "Druck", p, "Pa"), G("A", "Fläche", A, "m²")],
    gesucht: ["F", "Kraft", "N"],
    formel: F("F = p · A", "p*A", ["F", "p", "A"], [
      { gleichung: "F = p / A", grund: "Auf eine größere Fläche wirkt bei gleichem Druck mehr Kraft. Passt das, wenn A im Nenner steht?" },
      { gleichung: "F = A / p", grund: "Bei größerem Druck wird die Kraft größer. Passt das, wenn p im Nenner steht?" },
    ], undefined, "Druck ist Kraft je Fläche. Wie viel Kraft kommt dann auf die ganze Fläche?"),
    antwort: "Die Kraft beträgt {wert}.",
    antwortsatz: true,
    zusammen: true,
  }, 1, rng);
};
const kraftS2: Werk = (rng) => {
  const innen = pick(rng, [500, 600, 700, 800]);
  const aussen = pick(rng, [1000, 1010, 1020]);
  const A = pick(rng, [30, 40, 50, 60, 80]);
  return rechne({
    kontext: `kraft 2 ${innen} ${aussen} ${A}`,
    aufgabe: `In einem Einmachglas herrschen nach dem Abkühlen ${deutsch(innen)} hPa, außen ${deutsch(aussen)} hPa. Der Deckel hat ${deutsch(A)} cm². Mit welcher Kraft wird der Deckel insgesamt angedrückt?`,
    gegeben: [G("p_a", "Druck außen", aussen, "hPa"), G("p_i", "Druck innen", innen, "hPa"), G("A", "Fläche", A, "cm²")],
    gesucht: ["F", "Kraft", "N"],
    formel: F("F = (p_a − p_i) · A", "(p_a - p_i)*A", ["F", "p_a", "p_i", "A"], [
      { gleichung: "F = p_a · A", grund: "Von innen drückt auch noch Luft gegen den Deckel. Wird das berücksichtigt?" },
      { gleichung: "F = (p_a + p_i) · A", grund: "Innen und außen drücken in entgegengesetzte Richtungen. Darf man die Drücke dann addieren?" },
    ], undefined, "Welcher Druckunterschied wirkt auf den Deckel?"),
    antwort: "Der Deckel wird mit {wert} angedrückt.",
    zusammen: true,
  }, 2, rng);
};
const kraftS3: Werk = (rng) => {
  const A = pick(rng, [10, 20, 25, 40, 50]);
  const pu = pick(rng, [20000, 40000, 50000, 80000, 100000]);
  return rechne({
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
  }, 3, rng);
};

// ---------------------------------------------------------------------------
// 4.3 Die absolute Temperatur

const NULL_L1: Frage[] = [
  { frage: "Bei welcher Temperatur liegt der absolute Nullpunkt?", richtig: "Bei −273 °C.", falsch: [WG("Bei 0 °C.", "Bei 0 °C gefriert Wasser. Bewegen sich dort die Teilchen noch?"), WG("Bei −100 °C.", "Trockeneis ist schon −78 °C kalt, flüssiger Stickstoff −196 °C. Ist bei −100 °C Schluss?")], hint: "Wie viel Grad Celsius entsprechen 0 K?", erklaerung: "Der absolute Nullpunkt liegt bei −273 °C, das sind 0 K." },
  { frage: "Welcher Kelvin-Wert gehört zum absoluten Nullpunkt?", richtig: "0 K", falsch: [WG("273 K", "273 K sind 0 °C. Ist das der tiefste mögliche Wert?"), WG("−273 K", "Die Kelvin-Skala beginnt am tiefsten Punkt. Gibt es negative Kelvin-Werte?")], hint: "Wo beginnt die Kelvin-Skala?", erklaerung: "Die Kelvin-Skala beginnt am absoluten Nullpunkt: 0 K." },
  { frage: "Ergänze: „Kälter als … kann kein Körper werden.“", richtig: "−273 °C", falsch: [WG("0 °C", "Es gibt viel kältere Stoffe als Eis. Was ist die tiefste mögliche Temperatur?"), WG("−1000 °C", "Unterhalb von −273 °C gibt es keine Temperatur. Warum?")], hint: "Was geschieht mit der Teilchenbewegung beim Abkühlen?", erklaerung: "Bei −273 °C ruhen die Teilchen fast. Langsamer geht es nicht, also auch nicht kälter." },
  { frage: "Gibt es negative Temperaturen in Kelvin?", richtig: "Nein, die Skala beginnt bei 0 K.", falsch: [WG("Ja, wie bei Celsius gibt es Minusgrade.", "Die Kelvin-Skala beginnt am absoluten Nullpunkt. Kann es darunter etwas geben?"), WG("Ja, im Weltraum ist es unter 0 K.", "Auch der Weltraum hat etwa 3 K. Ist das negativ?")], hint: "Wo beginnt die Kelvin-Skala?", erklaerung: "Die Kelvin-Skala beginnt am absoluten Nullpunkt. Negative Kelvin-Werte gibt es nicht." },
  { frage: "Wie groß ist ein Temperaturschritt von 1 K im Vergleich zu 1 °C?", richtig: "Genau gleich groß.", falsch: [WG("273-mal so groß.", "Die Skalen sind nur verschoben, nicht gestreckt. Wie groß sind die Schritte dann?"), WG("Halb so groß.", "Von 0 °C bis 100 °C sind es 273 K bis 373 K. Wie viele Kelvin sind das?")], hint: "Wie viele Kelvin liegen zwischen 273 K und 373 K?", erklaerung: "Beide Skalen haben gleich große Schritte. Sie sind nur um 273 verschoben." },
  { frage: "Ergänze: „Bei 0 K ist der Gasdruck …“", richtig: "0 Pa", falsch: [WG("so groß wie der Luftdruck", "Woher kommt der Gasdruck? Gibt es bei 0 K noch Stöße?"), WG("am größten", "Bei tiefer Temperatur stoßen die Teilchen schwächer. Am größten?")], hint: "Woher kommt der Gasdruck?", erklaerung: "Bei 0 K stoßen die Teilchen nicht mehr an die Wand. Der Gasdruck wäre 0 Pa." },
  { frage: "Worauf beruht der Nullpunkt der Kelvin-Skala?", richtig: "Auf dem Ruhen der Teilchen.", falsch: [WG("Auf dem Gefrierpunkt des Wassers.", "Der Gefrierpunkt des Wassers ist der Nullpunkt der Celsius-Skala. Was ist bei 0 K besonders?"), WG("Auf dem Siedepunkt des Wassers.", "Bei 100 °C siedet Wasser. Was ist bei 0 K besonders?")], hint: "Was geschieht mit den Teilchen bei 0 K?", erklaerung: "Der Nullpunkt der Kelvin-Skala ist die tiefste mögliche Temperatur. Dort ruhen die Teilchen." },
  { frage: "Flüssiger Stickstoff hat −196 °C. Wie viele Kelvin sind das?", richtig: "77 K", falsch: [WG("469 K", "Du hast 273 zu 196 addiert. Liegt flüssiger Stickstoff über oder unter 0 °C?"), WG("−196 K", "Negative Kelvin-Werte gibt es nicht. Wie rechnet man um?")], hint: "Rechne T = ϑ + 273.", erklaerung: "T = −196 + 273 = 77 K." },
];
const NULL_L2: Frage[] = [
  { frage: "Wie bewegen sich die Teilchen eines Gases bei 0 K?", richtig: "Sie bewegen sich nicht mehr.", falsch: [WG("Sie fliegen sehr schnell.", "Je tiefer die Temperatur, desto langsamer die Teilchen. Was gilt beim tiefsten Wert?"), WG("Sie verschwinden.", "Die Teilchen bleiben da. Was geschieht mit ihrer Bewegung?")], hint: "Was bedeutet die Temperatur für die Bewegung der Teilchen?", erklaerung: "Bei 0 K ruhen die Teilchen. Langsamer geht es nicht." },
  { frage: "Ein Gas wird von 300 K auf 150 K abgekühlt. Was geschieht mit den Teilchen?", richtig: "Sie werden langsamer.", falsch: [WG("Sie bleiben gleich schnell.", "Die Temperatur sinkt. Was bedeutet das für die Bewegung der Teilchen?"), WG("Sie stehen still.", "150 K sind noch weit über 0 K. Stehen die Teilchen dann schon still?")], hint: "Was bedeutet eine tiefere Temperatur für die Teilchen?", erklaerung: "Die Teilchen werden langsamer, bewegen sich aber noch. Still stünden sie erst bei 0 K." },
  { frage: "Warum kann ein Körper nicht kälter als 0 K werden?", richtig: "Langsamer als Stillstand geht nicht.", falsch: [WG("Weil Thermometer nicht tiefer reichen.", "Es geht nicht um das Messgerät. Was geschieht mit den Teilchen bei 0 K?"), WG("Weil dort alles gefriert.", "Gefrieren gibt es schon bei viel höheren Temperaturen. Was ist bei 0 K besonders?")], hint: "Was tun die Teilchen bei 0 K?", erklaerung: "Bei 0 K ruhen die Teilchen. Eine noch geringere Bewegung gibt es nicht." },
  { frage: "Bei welcher Temperatur bewegen sich die Teilchen eines Gases schneller?", richtig: "Bei 400 K.", falsch: [WG("Bei 100 °C.", "100 °C sind 373 K. Ist das mehr oder weniger als 400 K?"), WG("Bei 50 K.", "50 K liegen nahe am Nullpunkt. Sind die Teilchen dort schnell?")], hint: "Rechne beide Temperaturen in Kelvin und vergleiche.", erklaerung: "100 °C sind 373 K. Bei 400 K sind die Teilchen also am schnellsten." },
  { frage: "Ein Gas nähert sich dem absoluten Nullpunkt. Was geschieht mit dem Druck bei gleichem Volumen?", richtig: "Er geht gegen 0 Pa.", falsch: [WG("Er steigt stark an.", "Die Teilchen werden langsamer. Stoßen sie dann heftiger an die Wand?"), WG("Er bleibt gleich.", "Die Stöße werden immer schwächer. Kann der Druck gleich bleiben?")], hint: "Wie stoßen langsame Teilchen an die Wand?", erklaerung: "Die Teilchen werden immer langsamer und stoßen immer schwächer. Der Druck geht gegen 0 Pa." },
  { frage: "Im Weltraum zwischen den Sternen ist es etwa 3 K kalt. Was gilt für die Teilchen dort?", richtig: "Sie bewegen sich sehr langsam.", falsch: [WG("Sie bewegen sich gar nicht.", "3 K sind etwas mehr als 0 K. Stehen sie dann ganz still?"), WG("Sie bewegen sich sehr schnell.", "3 K sind sehr kalt. Was bedeutet das für die Bewegung?")], hint: "Wie nah liegt 3 K am Nullpunkt?", erklaerung: "3 K liegen knapp über dem Nullpunkt. Die Teilchen bewegen sich sehr langsam, aber nicht gar nicht." },
  { frage: "Was misst die Temperatur im Teilchenmodell?", richtig: "Wie schnell sich die Teilchen bewegen.", falsch: [WG("Wie viele Teilchen das Gas enthält.", "Ein großer und ein kleiner Eimer Wasser können gleich warm sein. Worauf kommt es an?"), WG("Wie groß die einzelnen Teilchen sind.", "Beim Erwärmen werden die Teilchen nicht größer. Was ändert sich?")], hint: "Was ändert sich an den Teilchen, wenn ein Gas wärmer wird?", erklaerung: "Die Temperatur gibt an, wie schnell sich die Teilchen im Mittel bewegen." },
  { frage: "Ein Gas hat 0 °C. Bewegen sich seine Teilchen?", richtig: "Ja, 0 °C sind 273 K.", falsch: [WG("Nein, bei 0 °C ruhen sie.", "0 °C ist der Gefrierpunkt von Wasser, nicht der absolute Nullpunkt. Wie viel Kelvin sind das?"), WG("Nein, das Gas gefriert dort.", "Luft ist bei 0 °C noch gasförmig. Wie viel Kelvin sind 0 °C?")], hint: "Wie viel Kelvin sind 0 °C?", erklaerung: "0 °C sind 273 K, weit über dem Nullpunkt. Die Teilchen bewegen sich lebhaft." },
];
const NULL_L3: Frage[] = [
  { frage: "Warum rechnet man in den Gasgesetzen mit Kelvin statt mit Celsius?", richtig: "Nur dann ist ¤p¤ proportional zu ¤T¤.", falsch: [WG("Weil man in Kelvin genauer messen kann.", "Beide Skalen haben gleich große Schritte. Was ist bei Kelvin am Nullpunkt besonders?"), WG("Weil die Celsius-Skala veraltet ist.", "Celsius ist im Alltag üblich. Was ist mathematisch der Vorteil von Kelvin?")], hint: "Wo liegt der Nullpunkt der Kelvin-Skala, und was ist dort der Druck?", erklaerung: "Bei 0 K ist der Druck 0 Pa. Nur in Kelvin geht die Gerade durch den Ursprung, p ist proportional zu T." },
  { frage: "Ein Gas wird bei gleichem Volumen von 20 °C auf 40 °C erwärmt. Verdoppelt sich der Druck?", richtig: "Nein, nur von 293 K auf 313 K.", falsch: [WG("Ja, die Temperatur verdoppelt sich.", "Rechne in Kelvin. Verdoppelt sich die Temperatur wirklich?"), WG("Ja, aber nur ungefähr.", "Rechne 313 : 293. Ist das ungefähr 2?")], hint: "Rechne beide Temperaturen in Kelvin um.", erklaerung: "In Kelvin steigt die Temperatur nur von 293 K auf 313 K, also um etwa 7 %. So steigt auch der Druck." },
  { frage: "Im p-ϑ-Diagramm (Temperatur in °C) ist die Messreihe eine Gerade. Wo schneidet sie die Temperaturachse?", richtig: "Bei etwa −273 °C.", falsch: [WG("Bei 0 °C.", "Bei 0 °C hat ein Gas noch Druck. Wo wäre der Druck null?"), WG("Sie schneidet die Achse nie.", "Verlängere die Gerade nach links. Wo erreicht der Druck null?")], hint: "Bei welcher Temperatur wäre der Gasdruck null?", erklaerung: "Verlängert man die Gerade, erreicht der Druck bei etwa −273 °C den Wert 0 Pa. Das ist der absolute Nullpunkt." },
  { frage: "Was zeigt eine Ursprungsgerade im p-T-Diagramm (T in Kelvin)?", richtig: "p und T sind proportional.", falsch: [WG("p und T sind antiproportional.", "Steigt oder fällt die Gerade? Was bedeutet das?"), WG("p ist unabhängig von T.", "Dann wäre die Linie waagerecht. Ist sie das?")], hint: "Was bedeutet eine Ursprungsgerade für zwei Größen?", erklaerung: "Eine Ursprungsgerade heißt: Verdoppelt sich T, verdoppelt sich p. Die Größen sind proportional." },
  { frage: "Jemand sagt: „Bei 10 °C ist es doppelt so warm wie bei 5 °C.“ Was ist falsch?", richtig: "In Kelvin sind es 283 K und 278 K.", falsch: [WG("Nichts, die Aussage stimmt so.", "Rechne in Kelvin. Ist 283 K das Doppelte von 278 K?"), WG("Es ist sogar viermal so warm.", "Rechne in Kelvin. Wie groß ist das Verhältnis wirklich?")], hint: "Ein Verhältnis von Temperaturen ergibt nur in Kelvin einen Sinn.", erklaerung: "In Kelvin sind es 283 K und 278 K. Der Unterschied beträgt nur knapp 2 %." },
  { frage: "Warum ist die Kelvin-Skala für die Physik zweckmäßig?", richtig: "Ihr Nullpunkt ist der tiefste mögliche Wert.", falsch: [WG("Ihre Schritte sind kleiner als bei Celsius.", "Ein Kelvin ist so groß wie ein Grad Celsius. Was ist der Vorteil?"), WG("Wasser siedet bei genau 100 K.", "Wasser siedet bei 373 K. Was ist der Vorteil der Kelvin-Skala?")], hint: "Was ist bei 0 K besonders?", erklaerung: "Der Nullpunkt der Kelvin-Skala ist der absolute Nullpunkt. So werden Verhältnisse von Temperaturen sinnvoll." },
  { frage: "Ein Gas hat bei 300 K einen Druck von 100 kPa. Bei welcher Temperatur hätte es 200 kPa (gleiches Volumen)?", richtig: "Bei 600 K.", falsch: [WG("Bei 600 °C.", "Verdoppeln muss man die Kelvin-Temperatur. Sind 600 °C das Doppelte von 300 K?"), WG("Bei 150 K.", "Bei höherer Temperatur steigt der Druck. Muss die Temperatur dann sinken?")], hint: "Verdoppelt sich der Druck, wenn sich die Kelvin-Temperatur verdoppelt?", erklaerung: "p ist proportional zu T in Kelvin. Doppelter Druck braucht 600 K." },
  { frage: "Gilt „Doppelte Temperatur, doppelter Druck“ auch in Celsius?", richtig: "Nein, nur in Kelvin.", falsch: [WG("Ja, in jeder Skala.", "Rechne 10 °C und 20 °C in Kelvin um. Verdoppelt sich die Temperatur dann?"), WG("Nur über 100 °C.", "Auch 200 °C und 400 °C sind in Kelvin nicht doppelt. Rechne nach.")], hint: "Rechne 10 °C und 20 °C in Kelvin um.", erklaerung: "Die Proportionalität gilt nur für die Kelvin-Temperatur, weil nur dort bei 0 der Druck 0 ist." },
];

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
  { s: "Eine Spraydose hat bei 293 K einen Druck von", p: [500, 600, 700], t1: 293, t2: [323, 333, 343] },
  { s: "Eine Gasflasche hat bei 290 K einen Druck von", p: [1000, 1200, 1500], t1: 290, t2: [260, 270, 310] },
  { s: "Ein verschlossenes Einmachglas hat bei 363 K einen Druck von", p: [100, 105], t1: 363, t2: [293, 300, 280] },
];
const amontonsS2: Werk = (rng) => {
  const sz = pick(rng, AMONTONS_SZ);
  const p1 = pick(rng, sz.p);
  const t2 = pick(rng, sz.t2);
  return rechne({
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
  }, 2, rng);
};
const amontonsS3: Werk = (rng) => {
  const [k, xs] = pick(rng, [0.25, 0.28, 0.3, 0.35].flatMap((kk) => [[280, 300, 320, 340, 360, 380], [260, 280, 300, 320, 340, 360]].map((x) => [kk, x] as const)).concat([[0.28, [250, 270, 290, 310, 330, 350]], [0.3, [250, 270, 290, 310, 330, 350]], [0.32, [280, 300, 320, 340, 360, 380]], [0.32, [250, 270, 290, 310, 330, 350]]] as const));
  const a = messreihe({
    aufgabe: "Ein Gas wird in einem fest verschlossenen Gefäß erwärmt, das Volumen bleibt gleich. Gemessen werden die Kelvin-Temperatur und der Druck.",
    stufe: 3,
    x: { symbol: "T", name: "Temperatur", einheit: "K" },
    y: { symbol: "p", name: "Druck", einheit: "kPa" },
    xs,
    modell: "proportional",
    params: [k],
    rauschen: 0.01,
    steigung: { einheit: "kPa/K", symbol: "k" },
    deutung: {
      frage: "Was zeigt die Ursprungsgerade?",
      richtig: "$p$ ist proportional zur Kelvin-Temperatur $T$.",
      falsch: [
        { text: "$p$ ist antiproportional zu $T$.", grund: "Die Gerade steigt. Wird p bei höherem T kleiner?" },
        { text: "$p$ ist proportional zur Celsius-Temperatur.", grund: "Bei 0 °C hat das Gas noch Druck. Bei welcher Temperatur ist der Druck 0?" },
      ],
    },
  }, rng);
  return { intro: a.intro, steps: a.steps, context: `amontons 3 ${k} ${xs[0]}` };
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
    return rechne({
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
    }, 2, rng);
  }
  return rechne({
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
  }, 2, rng);
};
const boyleS3: Werk = (rng) => {
  const k = pick(rng, [200, 240, 300, 360, 400]);
  const a = messreihe({
    aufgabe: "Luft in einer zugehaltenen Spritze wird langsam zusammengedrückt, die Temperatur bleibt gleich. Gemessen werden Volumen und Druck.",
    stufe: 3,
    x: { symbol: "V", name: "Volumen", einheit: "L" },
    y: { symbol: "p", name: "Druck", einheit: "kPa" },
    xs: [1, 1.5, 2, 2.5, 3, 4],
    modell: "antiproportional",
    params: [k],
    rauschen: 0.015,
    steigung: { einheit: "kPa·L", symbol: "k" },
    deutung: {
      frage: "Was bedeutet die Steigung der Geraden im p-1/V-Diagramm?",
      richtig: "Sie ist das konstante Produkt $p \\cdot V$.",
      falsch: [
        { text: "Sie ist der Druck bei 1 L.", grund: "Bei 1 L ist p · V zufällig so groß wie p. Gilt das auch für die anderen Messpunkte?" },
        { text: "Sie zeigt, dass $p$ proportional zu $V$ ist.", grund: "Wird der Druck bei größerem Volumen größer oder kleiner?" },
      ],
    },
  }, rng);
  return { intro: a.intro, steps: a.steps, context: `boyle 3 ${k}` };
};

const gayS1: Werk = (rng) => {
  const kelvin = rng() < 0.5;
  const v1 = pick(rng, [2, 3, 4, 5, 6]);
  if (kelvin) {
    const t1 = pick(rng, [200, 250, 300, 350]);
    return {
      intro: [T(`Ein Gas hat bei ${deutsch(t1)} K ein Volumen von ${deutsch(v1)} L. Bei gleichem Druck wird es auf ${deutsch(2 * t1)} K erwärmt.`)],
      steps: [schritt("Wie ändert sich das Volumen?", [wahl(rng, "Es wird doppelt so groß.", [
        WG("Es wird etwas größer, aber nicht doppelt.", "Hier sind die Temperaturen in Kelvin angegeben. Verdoppelt sich die Kelvin-Temperatur?"),
        WG("Es wird beim Erwärmen halb so groß.", "Beim Erwärmen dehnt sich ein Gas aus. Größer oder kleiner?"),
      ])], "Bei gleichem Druck ist V proportional zur Kelvin-Temperatur.", `Die Kelvin-Temperatur verdoppelt sich, also auch das Volumen: ${deutsch(2 * v1)} L.`)],
      context: `gay 1 K ${t1} ${v1}`,
    };
  }
  const c1 = pick(rng, [10, 15, 20, 25, 30]);
  return {
    intro: [T(`Ein Gas hat bei ${deutsch(c1)} °C ein Volumen von ${deutsch(v1)} L. Bei gleichem Druck wird es auf ${deutsch(2 * c1)} °C erwärmt.`)],
    steps: [schritt("Wie ändert sich das Volumen?", [wahl(rng, "Es wird etwas größer, aber nicht doppelt.", [
      WG("Es wird genau doppelt so groß wie vorher.", `Rechne in Kelvin: ${deutsch(c1 + 273)} K und ${deutsch(2 * c1 + 273)} K. Verdoppelt sich die Kelvin-Temperatur?`),
      WG("Es wird beim Erwärmen halb so groß.", "Beim Erwärmen dehnt sich ein Gas aus. Größer oder kleiner?"),
    ])], "Das Volumen ist proportional zur Kelvin-Temperatur. Rechne beide Temperaturen in Kelvin um.", `In Kelvin steigt die Temperatur nur von ${deutsch(c1 + 273)} K auf ${deutsch(2 * c1 + 273)} K. Das Volumen wächst um etwa ${deutsch(r3((c1 / (c1 + 273)) * 100))} %.`)],
    context: `gay 1 C ${c1} ${v1}`,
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
  return { intro: basis.intro, steps: [umrechnen, ...basis.steps], context: `gay 2 ${v1} ${c1} ${c2}` };
};
const gayS3: Werk = (rng) => {
  const v0 = pick(rng, [2, 2.5, 3, 4]);
  const a = messreihe({
    aufgabe: "Ein Gas wird bei gleichem Druck erwärmt. Gemessen werden die Celsius-Temperatur und das Volumen.",
    stufe: 2,
    x: { symbol: "T", name: "Temperatur", einheit: "°C" },
    y: { symbol: "V", name: "Volumen", einheit: "L" },
    xs: [0, 50, 100, 150, 200, 250],
    modell: "linear",
    params: [v0 / 273, v0],
    rauschen: 0.01,
    steigung: { einheit: "L/°C", symbol: "m" },
    deutung: {
      frage: "Warum geht die Gerade nicht durch den Ursprung?",
      richtig: "Bei 0 °C hat das Gas noch ein Volumen.",
      falsch: [
        { text: "Weil die Messung bei 0 °C ungenau ist.", grund: "Alle Punkte liegen gut auf einer Geraden. Was hat das Gas bei 0 °C?" },
        { text: "Weil das Gas bei 0 °C flüssig wird.", grund: "Luft bleibt bei 0 °C gasförmig. Welches Volumen hat sie dort?" },
      ],
    },
  }, rng);
  const null_ = schritt("Verlängere die Gerade nach links. Bei welcher Temperatur wäre das Volumen null?", [zahlFeld(-273, "°C", { label: "$\\vartheta =$", tolerance: 20 })], "Wo schneidet die verlängerte Gerade die Temperaturachse? Rechne mit dem Achsenabschnitt und der Steigung.", `ϑ = −Achsenabschnitt : Steigung ≈ −${deutsch(v0)} L : ${deutsch(r3(v0 / 273))} L/°C ≈ −273 °C. Das ist der absolute Nullpunkt.`);
  return { intro: a.intro, steps: [...a.steps, null_], context: `gay 3 ${v0}` };
};

const allgS1: Werk = (rng) => {
  const art = pick(rng, ["T", "p", "V"] as const);
  const p1 = pick(rng, [100, 150, 200]), v1 = pick(rng, [2, 3, 4]), t1 = pick(rng, [280, 300, 320]);
  if (art === "T") return boyleS2(rng);
  if (art === "p") {
    const t2 = pick(rng, [350, 400, 450, 240]);
    return rechne({
      kontext: `allg 1 p ${v1} ${t1} ${t2}`,
      aufgabe: `Ein Gas hat bei ${deutsch(t1)} K ein Volumen von ${deutsch(v1)} L. Der Druck bleibt gleich, die Temperatur ändert sich auf ${deutsch(t2)} K. Wie groß ist das Volumen jetzt?`,
      gegeben: [G("V_1", "Volumen vorher", v1, "L"), G("T_1", "Temperatur vorher", t1, "K"), G("T_2", "Temperatur nachher", t2, "K")],
      gesucht: ["V_2", "Volumen nachher", "L"],
      formel: F("V_2 = V_1 · T_2 / T_1", "V_1*T_2/T_1", ["V_2", "V_1", "T_1", "T_2"], [
        { gleichung: "V_2 = V_1 · T_1 / T_2", grund: "Bei höherer Temperatur dehnt sich das Gas aus. Passt das, wenn T_2 im Nenner steht?" },
        { gleichung: "V_2 = V_1 · T_2 · T_1", grund: "Prüfe die Einheit: Kommt dabei ein Volumen heraus?" },
      ], undefined, "Bleibt p gleich, ist V/T konstant."),
      antwort: "Das Volumen beträgt {wert}.",
      zusammen: true,
    }, 1, rng);
  }
  const t2 = pick(rng, [350, 400, 360, 250]);
  return rechne({
    kontext: `allg 1 V ${p1} ${t1} ${t2}`,
    aufgabe: `Ein Gas in einem festen Behälter hat bei ${deutsch(t1)} K einen Druck von ${deutsch(p1)} kPa. Die Temperatur ändert sich auf ${deutsch(t2)} K. Wie groß ist der Druck jetzt?`,
    gegeben: [G("p_1", "Druck vorher", p1, "kPa"), G("T_1", "Temperatur vorher", t1, "K"), G("T_2", "Temperatur nachher", t2, "K")],
    gesucht: ["p_2", "Druck nachher", "kPa"],
    formel: F("p_2 = p_1 · T_2 / T_1", "p_1*T_2/T_1", ["p_2", "p_1", "T_1", "T_2"], [
      { gleichung: "p_2 = p_1 · T_1 / T_2", grund: "Bei höherer Temperatur steigt der Druck. Passt das, wenn T_2 im Nenner steht?" },
      { gleichung: "p_2 = p_1 · T_2 · T_1", grund: "Prüfe die Einheit: Kommt dabei ein Druck heraus?" },
    ], undefined, "Bleibt V gleich, ist p/T konstant."),
    antwort: "Der Druck beträgt {wert}.",
    zusammen: true,
  }, 1, rng);
};
const allgS2: Werk = (rng) => {
  const p1 = pick(rng, [100, 120, 150, 200]), v1 = pick(rng, [2, 3, 4, 5]), t1 = pick(rng, [280, 300, 320]);
  const v2 = pick(rng, [1, 1.5, 2.5, 6].filter((v) => v !== v1)), t2 = pick(rng, [350, 400, 450, 260]);
  return rechne({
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
  }, 2, rng);
};
const ANWENDUNG = [
  { s: "Ein Autoreifen hat bei 5 °C einen absoluten Druck von", c1: 5, p: [300, 320, 340, 360], c2: [25, 35, 40, 45], frage: "Wie groß ist der Druck nach einer langen Fahrt bei", fest: "Das Volumen des Reifens bleibt fast gleich." },
  { s: "Eine Spraydose hat bei 20 °C einen Druck von", c1: 20, p: [450, 500, 550, 600], c2: [40, 50, 60, 70], frage: "Wie groß ist der Druck, wenn die Dose im Auto auf", fest: "Das Volumen der Dose bleibt gleich." },
  { s: "Eine Gasflasche für den Campingkocher hat bei 25 °C einen Druck von", c1: 25, p: [650, 700, 750, 800], c2: [-10, -5, 0, 5], frage: "Wie groß ist der Druck in einer kalten Nacht bei", fest: "Das Volumen der Flasche bleibt gleich." },
];
const allgS3: Werk = (rng) => {
  const sz = pick(rng, ANWENDUNG);
  const p1 = pick(rng, sz.p), c2 = pick(rng, sz.c2);
  const t1 = sz.c1 + 273, t2 = c2 + 273;
  const umrechnen = schritt("Rechne beide Temperaturen in Kelvin um.", [
    zahlFeld(t1, "K", { tolerance: 0.5, label: "$T_1 =$" }), zahlFeld(t2, "K", { tolerance: 0.5, label: "$T_2 =$" }),
  ], "Wie viel Kelvin sind 0 °C?", `T_1 = ${deutsch(t1)} K\nT_2 = ${deutsch(t2)} K`);
  const basis = rechne({
    kontext: `allg 3 ${sz.c1} ${p1} ${c2}`,
    aufgabe: `${sz.s} ${deutsch(p1)} kPa. ${sz.fest} ${sz.frage} ${deutsch(c2)} °C?`,
    gegeben: [G("p_1", "Druck vorher", p1, "kPa"), G("T_1", "Temperatur vorher", t1, "K"), G("T_2", "Temperatur nachher", t2, "K")],
    gesucht: ["p_2", "Druck nachher", "kPa"],
    formel: F("p_2 = p_1 · T_2 / T_1", "p_1*T_2/T_1", ["p_2", "p_1", "T_1", "T_2"], [
      { gleichung: "p_2 = p_1 · T_1 / T_2", grund: "Bei höherer Temperatur steigt der Druck. Passt das, wenn T_2 im Nenner steht?" },
      { gleichung: "p_2 = p_1 · (T_2 − T_1)", grund: "Druck und Temperatur sind proportional. Kommt es auf den Unterschied oder auf das Verhältnis an?" },
    ], undefined, "Das Volumen bleibt gleich, also ist p/T konstant."),
    antwort: "Der Druck beträgt {wert}.",
    zusammen: true,
  }, 3, rng);
  return { intro: basis.intro, steps: [umrechnen, ...basis.steps], context: `allg 3 ${sz.c1} ${p1} ${c2}` };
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
const PROZESS_TEXT: Record<Prozess, string> = { isotherm: "isotherm: T bleibt gleich", isochor: "isochor: V bleibt gleich", isobar: "isobar: p bleibt gleich" };
const diagrammS1: Werk = (rng) => {
  const pr = pick(rng, ["isotherm", "isochor", "isobar"] as const);
  const k = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9]);
  const graph: Content = pr === "isotherm"
    ? { t: "coord", xMin: 0, xMax: 8, yMin: 0, yMax: 8, xLabel: "V in L", yLabel: "p in 100 kPa", grid: true, graphs: [{ fn: `${k * 2}/x`, domain: [0.5, 8] }] }
    : pr === "isochor"
      ? { t: "coord", xMin: 0, xMax: 8, yMin: 0, yMax: 8, xLabel: "T in 100 K", yLabel: "p in 100 kPa", grid: true, graphs: [{ fn: `${k / 4}*x`, domain: [0, 8] }] }
      : { t: "coord", xMin: 0, xMax: 8, yMin: 0, yMax: 8, xLabel: "T in 100 K", yLabel: "V in L", grid: true, graphs: [{ fn: `${k / 4}*x`, domain: [0, 8] }] };
  const grund: Record<Prozess, string> = {
    isotherm: "Bei gleicher Temperatur gilt p · V = konstant. Welche Kurve ergibt das im p-V-Diagramm?",
    isochor: "Bei gleichem Volumen ist p proportional zu T. Welches Diagramm zeigt p und T?",
    isobar: "Bei gleichem Druck ist V proportional zu T. Welches Diagramm zeigt V und T?",
  };
  return {
    intro: [T("Das Diagramm zeigt eine Zustandsänderung eines Gases.")],
    steps: [schritt("Welche Zustandsänderung ist dargestellt?", [graph, wahl(rng, PROZESS_TEXT[pr], (["isotherm", "isochor", "isobar"] as const).filter((x) => x !== pr).map((x) => WG(PROZESS_TEXT[x], grund[x])))], "Welche Größen stehen an den Achsen? Welche dritte Größe bleibt dann gleich?", `Achsen und Form passen zu „${PROZESS_TEXT[pr]}“.`)],
    context: `diagramm 1 ${pr} ${k}`,
  };
};
const diagrammS2: Werk = (rng) => {
  const pr = pick(rng, ["isotherm", "isochor", "isobar"] as const);
  const [von, nach] = sample(rng, ["pV", "pT", "VT"] as const, 2) as [Dia, Dia];
  const formen = ["eine Hyperbel", "eine Ursprungsgerade", "eine senkrechte Linie", "eine waagerechte Linie"];
  const richtig = FORM[pr][nach];
  const falsch = sample(rng, formen.filter((f) => f !== richtig), 2).map((f) => WG(`${f.charAt(0).toUpperCase()}${f.slice(1)}.`, `Welche Größe bleibt bei dieser Zustandsänderung gleich? Wie sieht das im ${DIA_NAME[nach].split(" (")[0]} aus?`));
  return {
    intro: [T(`Im ${DIA_NAME[von]} ist eine Zustandsänderung ${FORM[pr][von]}. Es ist eine ${pr === "isotherm" ? "isotherme" : pr === "isochor" ? "isochore" : "isobare"} Zustandsänderung.`)],
    steps: [schritt(`Wie sieht dieselbe Zustandsänderung im ${DIA_NAME[nach]} aus?`, [wahl(rng, `${richtig.charAt(0).toUpperCase()}${richtig.slice(1)}.`, falsch)], `Welche Größe bleibt gleich? Liegt sie im ${DIA_NAME[nach].split(" (")[0]} auf einer Achse?`, `${PROZESS_TEXT[pr]}. Im ${DIA_NAME[nach]} ergibt das ${richtig}.`)],
    context: `diagramm 2 ${pr} ${von} ${nach}`,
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
  const graph: Content = { t: "coord", xMin: 0, xMax: 8, yMin: 0, yMax: 8, xLabel: "V in L", yLabel: "p in 100 kPa", grid: true, lines: [{ points: [von, nach], arrow: true }], points: [{ at: von, label: "A", place: "w" }, { at: nach, label: "B", place: "e" }] };
  const andere = (Object.keys(ZUSTAND_TEXT) as (keyof typeof ZUSTAND_TEXT)[]).filter((x) => x !== art);
  return {
    intro: [T("Das p-V-Diagramm zeigt, wie sich der Zustand eines Gases von A nach B ändert.")],
    steps: [schritt("Was geschieht von A nach B?", [graph, wahl(rng, ZUSTAND_TEXT[art], sample(rng, andere, 2).map((x) => WG(ZUSTAND_TEXT[x], "Welche Größe bleibt im Diagramm gleich, und welche ändert sich in welche Richtung?")))], "Lies ab: Bleibt V gleich oder p? Wird die andere Größe größer oder kleiner?", ZUSTAND_TEXT[art])],
    context: `diagramm 3 ${art} ${a1} ${a2} ${fest}`,
  };
};

const IDEAL_KARTEN: KorbKarte[] = [
  { text: "Die Teilchen haben kein eigenes Volumen.", korb: 0 }, { text: "Zwischen den Teilchen wirken keine Anziehungskräfte.", korb: 0 }, { text: "Die Gasgesetze gelten genau.", korb: 0 },
  { text: "Die Teilchen nehmen selbst etwas Platz ein.", korb: 1 }, { text: "Die Teilchen ziehen sich etwas an.", korb: 1 }, { text: "Bei großem Druck weicht p · V vom konstanten Wert ab.", korb: 1 },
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
  { frage: "Wann beschreibt das Modell des idealen Gases ein reales Gas gut?", richtig: "Bei kleinem Druck und hoher Temperatur.", falsch: [WG("Bei sehr großem Druck.", "Bei großem Druck sind die Teilchen dicht gedrängt. Spielt ihr eigenes Volumen dann eine Rolle?"), WG("Kurz vor dem Verflüssigen.", "Kurz vor dem Verflüssigen ziehen sich die Teilchen merklich an. Passt das zum Modell?")], hint: "Wann sind die Teilchen weit voneinander entfernt und schnell?", erklaerung: "Bei kleinem Druck sind die Abstände groß, bei hoher Temperatur spielt die Anziehung kaum eine Rolle. Dann passt das Modell gut." },
  { frage: "Luft im Zimmer (20 °C, 1 bar): Passt das Modell des idealen Gases?", richtig: "Ja, sehr gut.", falsch: [WG("Nein, gar nicht.", "Die Luftteilchen sind bei 1 bar weit voneinander entfernt. Spielen ihr Volumen und ihre Anziehung dann eine Rolle?"), WG("Nur bei Sauerstoff.", "Auch Stickstoff verhält sich bei diesen Bedingungen wie ein ideales Gas. Worauf kommt es an?")], hint: "Wie groß sind die Abstände der Teilchen bei 1 bar?", erklaerung: "Bei Zimmertemperatur und 1 bar sind die Abstände groß. Luft verhält sich fast wie ein ideales Gas." },
  { frage: "Gas in einer Pressluftflasche mit 200 bar: Was gilt?", richtig: "Es weicht merklich vom Modell ab.", falsch: [WG("Es verhält sich genau ideal.", "Bei 200 bar sind die Teilchen dicht gedrängt. Spielt ihr eigenes Volumen dann noch keine Rolle?"), WG("Es ist schon flüssig.", "Luft bleibt bei Zimmertemperatur auch bei 200 bar gasförmig. Was ändert sich aber?")], hint: "Wie dicht sind die Teilchen bei 200 bar?", erklaerung: "Bei sehr großem Druck nehmen die Teilchen einen merklichen Teil des Volumens ein. Das Modell passt dann nicht mehr genau." },
  { frage: "Warum passt das Modell kurz vor dem Verflüssigen eines Gases schlecht?", richtig: "Die Anziehung wird wichtig.", falsch: [WG("Die Teilchen werden schneller.", "Kurz vor dem Verflüssigen ist es kalt. Sind die Teilchen dann schnell?"), WG("Die Teilchen verschwinden.", "Die Teilchen bleiben erhalten. Was hält sie in einer Flüssigkeit zusammen?")], hint: "Was hält die Teilchen in einer Flüssigkeit zusammen?", erklaerung: "Kurz vor dem Verflüssigen ziehen sich die langsamen Teilchen merklich an. Das Modell vernachlässigt das." },
  { frage: "Was vernachlässigt das Modell des idealen Gases?", richtig: "Eigenvolumen und Anziehung der Teilchen.", falsch: [WG("Die Bewegung der Teilchen.", "Die Bewegung erzeugt den Druck. Kann das Modell sie weglassen?"), WG("Die Stöße an die Wand.", "Die Stöße erzeugen den Druck. Kann das Modell sie weglassen?")], hint: "Was unterscheidet echte Teilchen von Punkten, die sich nicht beeinflussen?", erklaerung: "Im Modell sind die Teilchen Punkte ohne Volumen, die sich nicht anziehen." },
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
    intro: [T("Ein reales Gas wird bei gleicher Temperatur immer stärker zusammengedrückt. Die Tabelle zeigt Druck, Volumen und das Produkt p · V.")],
    steps: [
      schritt("Wie verhält sich das Produkt p · V bei großem Druck?", [tabelle(["p in bar", "V in L", "p · V in bar · L"], rows, false), wahl(rng, groesser ? "Es wird größer." : "Es wird kleiner.", [
        WG(groesser ? "Es wird kleiner." : "Es wird größer.", "Vergleiche die letzte Spalte von oben nach unten. In welche Richtung ändern sich die Werte?"),
        WG("Es bleibt genau gleich.", "Vergleiche den ersten und den letzten Wert der letzten Spalte. Sind sie gleich?"),
      ])], "Vergleiche die Werte der letzten Spalte von oben nach unten.", `Bei kleinem Druck ist p · V fast konstant, bei großem Druck ${groesser ? "wächst" : "sinkt"} es.`),
      schritt("Was ist der Grund für die Abweichung?", [wahl(rng, groesser ? "Die Teilchen nehmen selbst Platz ein." : "Die Teilchen ziehen sich an.", [
        WG(groesser ? "Die Teilchen ziehen sich an." : "Die Teilchen nehmen selbst Platz ein.", groesser ? "Anziehung würde das Gas leichter zusammendrücken lassen. Wird p · V dann größer?" : "Wenn die Teilchen Platz einnehmen, lässt sich das Gas schwerer zusammendrücken. Wird p · V dann kleiner?"),
        WG("Die Messung ist falsch.", "Bei kleinem Druck passen die Werte gut. Gibt es eine physikalische Erklärung für die Abweichung bei großem Druck?"),
      ])], "Was vernachlässigt das Modell des idealen Gases?", groesser ? "Bei großem Druck nimmt das Eigenvolumen der Teilchen einen merklichen Teil ein. Das Gas lässt sich schwerer zusammendrücken, p · V wird größer." : "Die Anziehung der Teilchen lässt das Gas leichter zusammendrücken. p · V wird kleiner."),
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
const treppeS1: Werk = (rng) => {
  const k = koerbe(rng, ["wird gemessen", "Messgerät", "soll gleich bleiben"], TREPPE_KARTEN, 6);
  return {
    intro: [T("Im Treppenhaus wird gemessen, wie der Luftdruck mit der Höhe abnimmt.")],
    steps: [schritt("Ordne zu.", [k], "Was misst man, womit misst man, und was darf das Ergebnis nicht verfälschen?", "Gemessen werden Luftdruck und Höhe, mit Drucksensor und Maßband. Temperatur und Lage des Tablets sollen gleich bleiben.")],
    context: `treppe 1 ${k.left.join("|")}`,
  };
};
const treppeDaten = (rng: Rng) => {
  const p0 = pick(rng, [995, 1002, 1008, 1013, 1020]);
  const s = pick(rng, [0.11, 0.12, 0.125]);
  const hs = pick(rng, [[0, 3, 6, 9, 12], [0, 4, 8, 12, 16], [0, 3, 6, 9, 12, 15]]);
  const ps = hs.map((h, i) => Number((p0 - s * h + (i % 2 === 0 ? 0 : 0.05)).toFixed(1)));
  return { p0, s, hs, ps };
};
const treppeS2: Werk = (rng) => {
  const d = treppeDaten(rng);
  const n = d.hs.length - 1;
  const m = Number(((d.ps[n]! - d.ps[0]!) / d.hs[n]!).toFixed(3));
  return {
    intro: [T("Die Tabelle zeigt die Messwerte aus dem Treppenhaus.")],
    steps: [
      schritt("Um wie viel hPa ändert sich der Druck vom Erdgeschoss bis ganz oben?", [tabelle(["Höhe in m", "Druck in hPa"], d.hs.map((h, i) => [[`${deutsch(h)}`], [`${deutsch(d.ps[i]!)}`]]), false), zahlFeld(r3(d.ps[n]! - d.ps[0]!), "hPa", { label: "$\\Delta p =$", tolerance: 0.05 })], "Ziehe den Druck unten vom Druck oben ab. Wird er größer oder kleiner?", `Δp = ${deutsch(d.ps[n]!)} hPa − ${deutsch(d.ps[0]!)} hPa = ${deutsch(r3(d.ps[n]! - d.ps[0]!))} hPa`),
      schritt("Wie groß ist die Steigung der Ausgleichsgeraden in hPa pro Meter?", [zahlFeld(m, "hPa/m", { label: "$m =$", tolerance: 0.01 })], "Teile die Druckänderung durch den Höhenunterschied.", `m = ${deutsch(r3(d.ps[n]! - d.ps[0]!))} hPa : ${deutsch(d.hs[n]!)} m ≈ ${deutsch(m)} hPa/m`),
    ],
    context: `treppe 2 ${d.p0} ${d.s} ${d.hs.length}`,
  };
};
const treppeS3: Werk = (rng) => {
  const s = pick(rng, [0.11, 0.12, 0.125]);
  const dp = pick(rng, [5, 6, 8, 9, 10, 12, 15, 18]);
  const h = r3(dp / s);
  return {
    intro: [T(`Im Treppenhaus nimmt der Luftdruck um ${deutsch(s)} hPa je Meter ab.`)],
    steps: [
      schritt(`Ein Aussichtsturm: Oben zeigt der Sensor ${deutsch(dp)} hPa weniger als unten. Wie hoch ist der Turm etwa?`, [zahlFeld(h, "m", { label: "$h =$", relTolerance: 0.03, fehler: [{ wert: r3(dp * s), frage: "Du hast multipliziert. Wie viele Meter gehören zu 1 hPa Druckabnahme?" }] })], "Wie viele Meter gehören zu 1 hPa Druckabnahme?", `h = ${deutsch(dp)} hPa : ${deutsch(s)} hPa/m ≈ ${deutsch(h)} m`),
      schritt("Darf man mit derselben Geraden die Höhe eines 5000 m hohen Bergs berechnen?", [wahl(rng, "Nein, nach oben nimmt der Druck immer langsamer ab.", [
        WG("Ja, der Druck nimmt überall gleich schnell ab.", "Die Luft wird nach oben dünner. Nimmt der Druck dann je Meter noch gleich stark ab?"),
        WG("Ja, wenn man die Steigung genauer misst.", "Genaues Messen ändert nicht den Zusammenhang. Ist er in großer Höhe noch linear?"),
      ])], "Die Luft wird nach oben dünner. Was bedeutet das für die Druckabnahme je Meter?", "Die Gerade gilt nur für kleine Höhenunterschiede. In großer Höhe ist die Luft dünner, der Druck nimmt je Meter weniger ab."),
    ],
    context: `treppe 3 ${s} ${dp}`,
  };
};

// ---------------------------------------------------------------------------
// 4.5 Energie und Druck

const ISOBAR_SZ: { s: string; kompr: boolean }[] = [
  { s: "Ein Kolben drückt das Gas in einem Zylinder bei gleichem Druck zusammen.", kompr: true },
  { s: "Ein Gas schiebt einen Kolben bei gleichem Druck nach außen.", kompr: false },
  { s: "Ein Gas wird bei gleichem Druck erwärmt und dehnt sich aus.", kompr: false },
  { s: "Ein Gas wird bei gleichem Druck abgekühlt und zieht sich zusammen.", kompr: true },
  { s: "Die Luft in einer Fahrradpumpe wird beim Pumpen zusammengedrückt.", kompr: true },
  { s: "Das heiße Gas im Zylinder drückt den Arbeitskolben eines Motors heraus.", kompr: false },
  { s: "Ein Ballon wird in der Sonne warm und dehnt sich aus.", kompr: false },
  { s: "Eine Spritze mit zugehaltener Öffnung wird zusammengeschoben.", kompr: true },
];
const isobarEinzel = (rng: Rng, sz: (typeof ISOBAR_SZ)[number]): Gen => {
  const rauf = "Das Gas nimmt Energie auf.", ab = "Das Gas gibt Energie ab.";
  return {
    intro: [T(sz.s)],
    steps: [schritt("Wie wird dabei Energie übertragen?", [wahl(rng, sz.kompr ? rauf : ab, [
      WG(sz.kompr ? ab : rauf, sz.kompr ? "Wird das Gas zusammengedrückt? Wer schiebt dann wen?" : "Dehnt sich das Gas aus? Wer schiebt dann wen?"),
      WG("Es wird keine Energie übertragen.", "Das Volumen ändert sich, während Druck herrscht. Wird dann Energie übertragen?"),
    ])], "Wird das Gas zusammengedrückt, oder schiebt es selbst etwas weg?", sz.kompr ? "Beim Zusammendrücken wird Energie auf das Gas übertragen: ΔE = p · ΔV." : "Dehnt sich das Gas aus, schiebt es etwas weg und gibt dabei Energie ab: ΔE = p · ΔV.")],
    context: `isobar 1 ${sz.s.slice(0, 20)}`,
  };
};
const isobarS1 = zweiSzenen(ISOBAR_SZ, isobarEinzel, "isobar 1");
const isobarS2: Werk = (rng) => {
  const p = pick(rng, [1, 1.2, 1.5, 2, 2.5]);
  const dv = pick(rng, [0.2, 0.4, 0.5, 0.8, 1.5]);
  const kompr = rng() < 0.5;
  return rechne({
    kontext: `isobar 2 ${p} ${dv} ${kompr}`,
    aufgabe: `Ein Gas wird bei einem gleichbleibenden Druck von ${deutsch(p)} bar um ${deutsch(dv)} L ${kompr ? "zusammengedrückt" : "ausgedehnt"}. Wie viel Energie wird dabei übertragen?`,
    gegeben: [G("p", "Druck", p, "bar"), G("ΔV", "Volumenänderung", dv, "L")],
    gesucht: ["ΔE", "Energie", "J"],
    formel: F("ΔE = p · ΔV", "p*ΔV", ["ΔE", "p", "ΔV"], [
      { gleichung: "ΔE = p / ΔV", grund: "Je größer die Volumenänderung, desto mehr Energie. Passt das, wenn ΔV im Nenner steht?" },
      { gleichung: "ΔE = ΔV / p", grund: "Bei größerem Druck wird mehr Energie übertragen. Passt das, wenn p im Nenner steht?" },
    ], undefined, "Rechne in Pa und m³, dann erhältst du Joule."),
    antwort: "Es werden {wert} übertragen.",
    zusammen: true,
  }, 2, rng);
};
const isobarS3: Werk = (rng) => {
  const p = pick(rng, [110, 120, 130, 150]);
  const dv = pick(rng, [0.5, 1, 1.5, 2]);
  const m = pick(rng, [2, 5, 10, 20]);
  const E = r3(p * dv);
  const h = r3(E / (m * 9.81));
  return {
    intro: [T(`Ein erwärmtes Gas dehnt sich bei gleichem Druck von ${deutsch(p)} kPa um ${deutsch(dv)} L aus und hebt dabei über einen Kolben ein Gewichtsstück mit ${deutsch(m)} kg an. Reibung spielt keine Rolle, g = 9,81 N/kg.`)],
    steps: [
      schritt("Wie viel Energie gibt das Gas ab?", [zahlFeld(E, "J", { label: "$\\Delta E =$", relTolerance: 0.02, fehler: [{ wert: p * dv * 1000, frage: "Prüfe die Einheiten: 1 kPa · 1 L sind 1 J. Hast du zu viel umgerechnet?" }] })], "ΔE = p · ΔV. Wie viele Joule sind 1 kPa · 1 L?", `ΔE = ${deutsch(p)} kPa · ${deutsch(dv)} L = ${deutsch(E)} J`),
      schritt("Wie hoch wird das Gewichtsstück gehoben?", [zahlFeld(h, "m", { label: "$h =$", relTolerance: 0.03, fehler: [{ wert: r3(E / m), frage: "Hast du die Gewichtskraft m · g benutzt oder nur die Masse?" }] })], "Die Energie steckt danach als Höhenenergie im Gewichtsstück: ΔE = m · g · h.", `h = ${deutsch(E)} J : (${deutsch(m)} kg · 9,81 N/kg) ≈ ${deutsch(h)} m`),
    ],
    context: `isobar 3 ${p} ${dv} ${m}`,
  };
};

const vpBasis = (extra: Partial<Extract<Content, { t: "coord" }>>): Content => ({ t: "coord", xMin: 0, xMax: 6, xStep: 0.5, xLabelEvery: 1, yMin: 0, yMax: 300, yStep: 25, yLabelEvery: 50, xLabel: "V in L", yLabel: "p in kPa", grid: true, ...extra } as Content);
const flaecheS1: Werk = (rng) => {
  const p = pick(rng, [100, 150, 200, 250]);
  const v1 = pick(rng, [1, 1.5, 2]);
  const v2 = pick(rng, [3, 4, 4.5, 5]);
  const E = p * (v2 - v1);
  const graph = vpBasis({ lines: [{ points: [[v1, p], [v2, p]], dots: true }], polygons: [{ points: [[v1, 0], [v2, 0], [v2, p], [v1, p]] }] });
  return {
    intro: [T(`Ein Gas dehnt sich bei gleichem Druck von ${deutsch(v1)} L auf ${deutsch(v2)} L aus.`)],
    steps: [schritt("Wie viel Energie gibt das Gas ab? Bestimme die Fläche unter der Linie.", [graph, zahlFeld(E, "J", { label: "$\\Delta E =$", relTolerance: 0.02 })], "Die Fläche ist ein Rechteck: Breite mal Höhe. 1 kPa · 1 L sind 1 J.", `ΔE = ${deutsch(p)} kPa · (${deutsch(v2)} L − ${deutsch(v1)} L) = ${deutsch(E)} J`)],
    context: `flaeche 1 ${p} ${v1} ${v2}`,
  };
};
const flaecheS2: Werk = (rng) => {
  const v1 = pick(rng, [1, 1.5, 2]);
  const v2 = pick(rng, [4, 4.5, 5]);
  const p1 = pick(rng, [200, 250, 300]);
  const p2 = pick(rng, [50, 100, 150]);
  const E = ((p1 + p2) / 2) * (v2 - v1);
  const graph = vpBasis({ lines: [{ points: [[v1, p1], [v2, p2]], dots: true }], polygons: [{ points: [[v1, 0], [v2, 0], [v2, p2], [v1, p1]] }] });
  return {
    intro: [T(`Ein Gas dehnt sich von ${deutsch(v1)} L auf ${deutsch(v2)} L aus. Dabei sinkt der Druck gleichmäßig von ${deutsch(p1)} kPa auf ${deutsch(p2)} kPa.`)],
    steps: [schritt("Wie viel Energie gibt das Gas ab? Bestimme die Fläche unter der Linie.", [graph, zahlFeld(E, "J", { label: "$\\Delta E =$", relTolerance: 0.02, fehler: [{ wert: p1 * (v2 - v1), frage: "Das wäre ein Rechteck bis zum Anfangsdruck. Bleibt der Druck so hoch?" }, { wert: p2 * (v2 - v1), frage: "Das wäre ein Rechteck bis zum Enddruck. Was ist mit dem Dreieck darüber?" }] })], "Die Fläche ist ein Trapez. Rechne mit dem mittleren Druck mal der Volumenänderung.", `ΔE = (${deutsch(p1)} kPa + ${deutsch(p2)} kPa) : 2 · ${deutsch(v2 - v1)} L = ${deutsch(E)} J`)],
    context: `flaeche 2 ${v1} ${v2} ${p1} ${p2}`,
  };
};
const flaecheS3: Werk = (rng) => {
  const k = pick(rng, [150, 200, 250, 300]);
  const v1 = pick(rng, [1, 1.5, 2]);
  const v2 = pick(rng, [4, 4.5, 5, 5.5, 6]);
  const E = r3(k * Math.log(v2 / v1));
  const graph = vpBasis({ graphs: [{ fn: `${k}/x`, domain: [0.7, 6] }], areas: [{ fn: `${k}/x`, from: v1, to: v2 }] });
  return {
    intro: [T(`Ein Gas dehnt sich bei gleicher Temperatur von ${deutsch(v1)} L auf ${deutsch(v2)} L aus. Ein Kästchen im Diagramm ist 0,5 L breit und 25 kPa hoch.`)],
    steps: [
      schritt("Wie viel Energie steht für ein Kästchen?", [zahlFeld(12.5, "J", { label: "$E =$", relTolerance: 0.01 })], "Breite mal Höhe eines Kästchens. 1 kPa · 1 L sind 1 J.", "0,5 L · 25 kPa = 12,5 J"),
      schritt("Schätze die Energie, die das Gas abgibt, durch Kästchenzählen.", [graph, zahlFeld(E, "J", { label: "$\\Delta E =$", relTolerance: 0.12 })], "Zähle die ganzen Kästchen unter der Kurve und fasse angeschnittene zu ganzen zusammen.", `Die Fläche unter der Kurve entspricht etwa ${deutsch(E)} J, also etwa ${deutsch(Math.round(E / 12.5))} Kästchen.`),
    ],
    context: `flaeche 3 ${k} ${v1} ${v2}`,
  };
};

const ISOTHERM_L1: Frage[] = [
  { frage: "Ein Gas wird bei gleicher Temperatur zusammengedrückt. Welche Größe im p-V-Diagramm gibt die übertragene Energie an?", richtig: "Die Fläche unter der Kurve.", falsch: [WG("Der Druck am Ende.", "Ein Druck allein ist keine Energie. Was ergibt p mal ΔV im Diagramm?"), WG("Die Steigung der Kurve.", "Die Steigung ist eine Änderung des Drucks. Was ergibt p mal ΔV im Diagramm?")], hint: "ΔE = p · ΔV. Was ist p mal ΔV im p-V-Diagramm?", erklaerung: "Die übertragene Energie entspricht der Fläche unter der Kurve zwischen Anfangs- und Endvolumen." },
  { frage: "Zwischen welchen Grenzen liegt die Fläche, die die Energie beim Zusammendrücken angibt?", richtig: "Zwischen Anfangs- und Endvolumen.", falsch: [WG("Zwischen 0 L und dem Endvolumen.", "Das Gas wird nur vom Anfangs- bis zum Endvolumen zusammengedrückt. Zählt der Bereich davor mit?"), WG("Zwischen Anfangs- und Enddruck auf der p-Achse.", "Die Energie ist p · ΔV. Welche Größe ändert sich auf der waagerechten Achse?")], hint: "Über welchen Bereich ändert sich das Volumen?", erklaerung: "Die Fläche reicht vom Anfangs- bis zum Endvolumen, unter der Kurve bis zur V-Achse." },
  { frage: "Warum ist die Kurve bei gleicher Temperatur keine waagerechte Linie?", richtig: "Der Druck steigt beim Zusammendrücken.", falsch: [WG("Der Druck bleibt beim Zusammendrücken gleich.", "Bei kleinerem Volumen stoßen die Teilchen öfter an die Wand. Bleibt der Druck dann gleich?"), WG("Die Temperatur steigt stark.", "Die Temperatur bleibt laut Aufgabe gleich. Was ändert sich?")], hint: "Was gilt bei gleicher Temperatur für p · V?", erklaerung: "Bei gleicher Temperatur gilt p · V = konstant. Wird V kleiner, steigt p. Die Kurve ist eine Hyperbel." },
  { frage: "Beim langsamen Zusammendrücken bei gleicher Temperatur nimmt das Gas Energie auf. Warum wird es trotzdem nicht wärmer?", richtig: "Es gibt Energie an die Umgebung ab.", falsch: [WG("Es nimmt gar keine Energie auf.", "Der Kolben schiebt das Gas zusammen. Wird dabei Energie übertragen?"), WG("Die Energie wird vernichtet.", "Energie wird nicht vernichtet. Wohin fließt sie?")], hint: "Was geschieht, wenn das Gas etwas wärmer ist als die Umgebung?", erklaerung: "Die zugeführte Energie fließt beim langsamen Zusammendrücken als Wärme an die Umgebung. Die Temperatur bleibt gleich." },
  { frage: "Wie ist die Fläche unter einer Hyperbel am einfachsten zu bestimmen?", richtig: "Durch Kästchenzählen.", falsch: [WG("Mit der Rechteckformel aus Anfangsdruck und ΔV.", "Der Druck ändert sich ständig. Ist die Fläche dann ein Rechteck?"), WG("Sie lässt sich gar nicht bestimmen.", "Jede Fläche im Diagramm lässt sich abschätzen. Wie geht das ohne Formel?")], hint: "Wie bestimmt man eine krumme Fläche ohne Formel?", erklaerung: "Man zählt die Kästchen unter der Kurve und rechnet mit der Energie je Kästchen." },
  { frage: "Was gibt eine größere Fläche unter der Kurve an?", richtig: "Mehr übertragene Energie.", falsch: [WG("Einen größeren Enddruck.", "Der Enddruck ist ein Punkt der Kurve. Was misst die Fläche?"), WG("Eine höhere Temperatur.", "Die Temperatur bleibt hier gleich. Was misst die Fläche?")], hint: "Was misst die Fläche unter der Kurve im p-V-Diagramm?", erklaerung: "Die Fläche unter der Kurve ist die übertragene Energie. Größere Fläche heißt mehr Energie." },
];
const isothermS2: Werk = (rng) => {
  const p1 = pick(rng, [80, 100, 120, 150, 200]);
  const v1 = pick(rng, [3, 4, 5, 6]);
  const art = pick(rng, ["anfang", "ende"] as const);
  const p2 = 2 * p1;
  return {
    intro: [T(`Ein Gas mit ${deutsch(p1)} kPa wird von ${deutsch(v1)} L auf ${deutsch(v1 / 2)} L zusammengedrückt: einmal bei gleicher Temperatur (der Druck steigt auf ${deutsch(p2)} kPa), einmal bei gleichem Druck von ${deutsch(art === "anfang" ? p1 : p2)} kPa.`)],
    steps: [schritt("Bei welchem Vorgang wird mehr Energie übertragen?", [wahl(rng, art === "anfang" ? "Bei gleicher Temperatur." : "Bei gleichem Druck.", [
      WG(art === "anfang" ? "Bei gleichem Druck." : "Bei gleicher Temperatur.", art === "anfang" ? "Bei gleicher Temperatur steigt der Druck über den Anfangsdruck. Wo liegt dann die Kurve im Vergleich zur waagerechten Linie?" : "Bei gleicher Temperatur bleibt der Druck unter dem Enddruck. Wo liegt dann die Kurve im Vergleich zur waagerechten Linie?"),
      WG("Bei beiden gleich viel.", "Die Kurven verlaufen verschieden hoch. Sind dann die Flächen darunter gleich groß?"),
    ])], "Vergleiche die Flächen unter den beiden Linien zwischen denselben Volumen.", art === "anfang" ? `Bei gleicher Temperatur steigt der Druck von ${deutsch(p1)} kPa auf ${deutsch(p2)} kPa, liegt also über der waagerechten Linie bei ${deutsch(p1)} kPa. Die Fläche ist größer.` : `Bei gleicher Temperatur liegt der Druck bis zum Schluss unter ${deutsch(p2)} kPa. Die waagerechte Linie bei ${deutsch(p2)} kPa umschließt die größere Fläche.`)],
    context: `isotherm 2 ${p1} ${v1} ${art}`,
  };
};
const isothermS3: Werk = (rng) => {
  const p1 = pick(rng, [80, 100, 120, 150, 200, 250]);
  const v1 = pick(rng, [2, 3, 4, 5, 6]);
  const E = r3(p1 * v1 * Math.log(2));
  const o = (x: number) => `Etwa ${deutsch(r3(x))} J.`;
  return {
    intro: [T(`Ein Gas mit ${deutsch(p1)} kPa und ${deutsch(v1)} L wird bei gleicher Temperatur auf die Hälfte zusammengedrückt. Der Druck steigt dabei auf ${deutsch(2 * p1)} kPa.`)],
    steps: [schritt("Welche Schätzung für die übertragene Energie ist am besten?", [wahl(rng, o(E), [
      WG(o(p1 * v1 * 0.5), "Das wäre die Fläche bei gleichbleibendem Anfangsdruck. Bleibt der Druck so niedrig?"),
      WG(o(p1 * v1), "Das wäre die Fläche bei gleichbleibendem Enddruck. Ist der Druck die ganze Zeit so hoch?"),
    ])], "Die Fläche liegt zwischen dem Rechteck mit dem Anfangsdruck und dem Rechteck mit dem Enddruck.", `Die Fläche unter der Hyperbel liegt zwischen ${deutsch(r3(p1 * v1 * 0.5))} J und ${deutsch(r3(p1 * v1))} J, genauer bei etwa ${deutsch(E)} J.`)],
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
  { f: "In welchem Takt gibt das Gas Energie an den Arbeitskolben ab?", r: 1, grund: "In welchem Takt schiebt das Gas den Kolben heraus?" },
  { f: "In welchem Takt nimmt das Gas Wärme von der heißen Seite auf?", r: 0, grund: "Wann ist das Gas auf der heißen Seite und wird erwärmt?" },
  { f: "In welchem Takt gibt das Gas Wärme an die kalte Seite ab?", r: 2, grund: "Wann ist das Gas auf der kalten Seite und kühlt ab?" },
  { f: "In welchem Takt muss Energie in das Gas gesteckt werden?", r: 3, grund: "Wann wird das Gas vom Kolben zusammengedrückt?" },
  { f: "Nach welchem Takt hat das Gas sein kleinstes Volumen?", r: 3, grund: "In welchem Takt wird das Gas zusammengedrückt?" },
  { f: "Nach welchem Takt hat das Gas sein größtes Volumen?", r: 1, grund: "In welchem Takt dehnt sich das Gas aus?" },
];
const stirlingAufbauS2: Werk = (rng) => {
  const start = pick(rng, [0, 1, 2, 3]);
  const liste = [...TAKTE.slice(start), ...TAKTE.slice(0, start)];
  return {
    intro: [T(`Bringe die vier Takte des Stirlingmotors in die richtige Reihenfolge. Beginne mit: „${liste[0]}“`)],
    steps: [
      schritt("Ordne die Takte.", [ordnen(rng, liste, "in der Reihenfolge des Umlaufs")], "Was muss geschehen, damit das Gas den Kolben herausdrücken kann? Was danach, damit es sich wieder zusammendrücken lässt?", liste.map((s, i) => `${i + 1}. ${s}`).join("\n")),
      (() => { const f = pick(rng, TAKT_FRAGEN); return schritt(f.f, [wahl(rng, TAKTE[f.r]!, TAKTE.filter((_, i) => i !== f.r).map((t) => WG(t, f.grund)))], f.grund, `Gemeint ist: ${TAKTE[f.r]}`); })(),
    ],
    context: `stirling 2 ${start}`,
  };
};
const STIRLING_WIRKUNG: Frage[] = [
  { frage: "Die heiße Seite eines Stirlingmotors wird stärker geheizt. Was geschieht?", richtig: "Er gibt je Umlauf mehr Energie ab.", falsch: [WG("Er läuft langsamer, weil er überhitzt.", "Der Temperaturunterschied wird größer. Treibt das den Motor schwächer an?"), WG("Nichts, die Temperatur spielt keine Rolle.", "Das heiße Gas dehnt sich stärker aus. Ändert das die Arbeit am Kolben?")], hint: "Wie hängt die Nutzenergie vom Temperaturunterschied ab?", erklaerung: "Ein größerer Temperaturunterschied lässt das Gas stärker arbeiten. Der Motor gibt je Umlauf mehr Energie ab." },
  { frage: "Heiße und kalte Seite haben dieselbe Temperatur. Was geschieht?", richtig: "Der Motor läuft nicht.", falsch: [WG("Er läuft besonders ruhig.", "Ohne Temperaturunterschied dehnt sich das Gas nicht stärker aus als es zusammengedrückt wird. Kann er dann laufen?"), WG("Er läuft mit voller Kraft.", "Woher käme der Antrieb ohne Temperaturunterschied?")], hint: "Was treibt den Stirlingmotor an?", erklaerung: "Ohne Temperaturunterschied gibt es keine Nutzenergie. Der Motor läuft nicht." },
  { frage: "Die kalte Seite wird mit Eiswasser zusätzlich gekühlt. Was geschieht?", richtig: "Er gibt je Umlauf mehr Energie ab.", falsch: [WG("Er läuft langsamer, weil das Gas kalt ist.", "Der Temperaturunterschied wird größer. Ist das schlecht für den Motor?"), WG("Er bleibt stehen, weil Kälte bremst.", "Kühlen vergrößert den Temperaturunterschied. Bleibt er dann stehen?")], hint: "Wie ändert sich der Temperaturunterschied?", erklaerung: "Auch das Kühlen der kalten Seite vergrößert den Temperaturunterschied. Der Motor gibt mehr Energie ab." },
  { frage: "Ohne Kühlung wird die kalte Seite allmählich warm. Was geschieht?", richtig: "Der Motor wird langsamer.", falsch: [WG("Er wird schneller.", "Der Temperaturunterschied wird kleiner. Treibt das den Motor stärker an?"), WG("Es ändert sich nichts.", "Der Temperaturunterschied ändert sich. Bleibt die Nutzenergie dann gleich?")], hint: "Was geschieht mit dem Temperaturunterschied?", erklaerung: "Wird die kalte Seite warm, schrumpft der Temperaturunterschied. Der Motor gibt weniger Energie ab und wird langsamer." },
  { frage: "Wozu braucht der Stirlingmotor den Verdränger?", richtig: "Er schiebt das Gas zwischen heiß und kalt.", falsch: [WG("Er zündet den Brennstoff im Zylinder.", "Beim Stirlingmotor wird nichts im Zylinder gezündet. Wohin muss das Gas abwechselnd?"), WG("Er treibt das Schwungrad direkt an.", "Das übernimmt der Arbeitskolben. Was macht der Verdränger mit dem Gas?")], hint: "Wohin muss das Gas abwechselnd, damit es warm und kalt wird?", erklaerung: "Der Verdränger schiebt das Gas abwechselnd auf die heiße und die kalte Seite." },
  { frage: "Warum braucht ein Stirlingmotor eine kalte Seite?", richtig: "Damit das Gas abkühlt und sich zusammendrücken lässt.", falsch: [WG("Damit der Motor bei der Hitze nicht schmilzt.", "Es geht um den Kreisprozess. Was muss mit dem Gas geschehen, bevor es wieder zusammengedrückt wird?"), WG("Damit man den Motor oben anfassen kann.", "Ohne kalte Seite gäbe es keinen Temperaturunterschied. Läuft der Motor dann?")], hint: "Wann lässt sich ein Gas leichter zusammendrücken, heiß oder kalt?", erklaerung: "Das abgekühlte Gas hat einen kleineren Druck und lässt sich mit weniger Energie zusammendrücken. Die Differenz ist die Nutzenergie." },
];

const stirlingKreisS1: Werk = (rng) => {
  const v1 = 1, v2 = pick(rng, [3, 4]);
  const kw = pick(rng, [400, 500]), kk = pick(rng, [200, 250]);
  const graph: Content = { t: "coord", xMin: 0, xMax: 5, xStep: 0.5, xLabelEvery: 1, yMin: 0, yMax: 550, yStep: 50, yLabelEvery: 100, xLabel: "V in L", yLabel: "p in kPa", grid: true,
    graphs: [{ fn: `${kw}/x`, domain: [v1, v2] }, { fn: `${kk}/x`, domain: [v1, v2] }],
    lines: [{ points: [[v2, kw / v2], [v2, kk / v2]] }, { points: [[v1, kk / v1], [v1, kw / v1]] }],
    points: [{ at: [v1, kw / v1], label: "1", place: "ne" }, { at: [v2, kw / v2], label: "2", place: "ne" }, { at: [v2, kk / v2], label: "3", place: "se" }, { at: [v1, kk / v1], label: "4", place: "w" }] };
  const frage = pick(rng, [
    { f: "In welchem Punkt ist der Druck am größten?", r: "1" }, { f: "In welchem Punkt ist der Druck am kleinsten?", r: "3" },
    { f: "In welchem Punkt ist das Volumen groß und die Temperatur hoch?", r: "2" }, { f: "In welchem Punkt ist das Volumen klein und die Temperatur tief?", r: "4" },
  ]);
  return {
    intro: [T("Das Diagramm zeigt den Kreisprozess eines idealen Stirlingmotors. Die obere Kurve gehört zur heißen, die untere zur kalten Temperatur.")],
    steps: [schritt(frage.f, [graph, wahl(rng, `Punkt ${frage.r}`, ["1", "2", "3", "4"].filter((x) => x !== frage.r).map((x) => WG(`Punkt ${x}`, "Lies am Punkt ab: Wie groß sind Volumen und Druck? Liegt er auf der heißen oder der kalten Kurve?")))], "Lies für jeden Punkt Volumen und Druck ab. Die obere Kurve ist die heiße.", `Gesucht ist Punkt ${frage.r}.`)],
    context: `stirlingkreis 1 ${v2} ${kw} ${kk} ${frage.r}`,
  };
};
const SCHRITTE = [
  { von: "1", nach: "2", art: "isotherm", energie: "zugeführt", text: "Das heiße Gas dehnt sich bei gleicher Temperatur aus." },
  { von: "2", nach: "3", art: "isochor", energie: "abgeführt", text: "Das Gas kühlt bei gleichem Volumen ab." },
  { von: "3", nach: "4", art: "isotherm", energie: "abgeführt", text: "Das kalte Gas wird bei gleicher Temperatur zusammengedrückt." },
  { von: "4", nach: "1", art: "isochor", energie: "zugeführt", text: "Das Gas wird bei gleichem Volumen erwärmt." },
] as const;
const stirlingKreisS2: Werk = (rng) => {
  const s = pick(rng, SCHRITTE);
  const v1 = pick(rng, [1, 1.5]), v2 = pick(rng, [3, 4]), tw = pick(rng, [500, 600, 700]), tk = pick(rng, [300, 350]);
  const zahlen = { "12": `Das Volumen wächst von ${deutsch(v1)} L auf ${deutsch(v2)} L, die Temperatur bleibt bei ${deutsch(tw)} K.`, "23": `Die Temperatur sinkt von ${deutsch(tw)} K auf ${deutsch(tk)} K, das Volumen bleibt bei ${deutsch(v2)} L.`, "34": `Das Volumen sinkt von ${deutsch(v2)} L auf ${deutsch(v1)} L, die Temperatur bleibt bei ${deutsch(tk)} K.`, "41": `Die Temperatur steigt von ${deutsch(tk)} K auf ${deutsch(tw)} K, das Volumen bleibt bei ${deutsch(v1)} L.` } as const;
  const art = { isotherm: "Isotherm: Die Temperatur bleibt gleich.", isochor: "Isochor: Das Volumen bleibt gleich.", isobar: "Isobar: Der Druck bleibt gleich." } as const;
  return {
    intro: [T(`Im idealen Stirling-Kreisprozess (1 → 2 → 3 → 4 → 1) betrachtest du den Schritt ${s.von} → ${s.nach}. ${zahlen[`${s.von}${s.nach}` as keyof typeof zahlen]}`)],
    steps: [
      schritt("Wie heißt diese Zustandsänderung?", [wahl(rng, art[s.art], (Object.keys(art) as (keyof typeof art)[]).filter((k) => k !== s.art).map((k) => WG(art[k], "Welche Größe bleibt laut Beschreibung gleich?")))], "Welche Größe bleibt in diesem Schritt gleich?", art[s.art]),
      schritt("Wird dem Gas in diesem Schritt Wärme zugeführt oder abgeführt?", [wahl(rng, s.energie === "zugeführt" ? "Zugeführt." : "Abgeführt.", [
        WG(s.energie === "zugeführt" ? "Abgeführt." : "Zugeführt.", "Wird das Gas erwärmt oder abgekühlt, oder dehnt es sich bei hoher Temperatur aus?"),
      ])], "Dehnt sich das Gas heiß aus oder wird es erwärmt, braucht es Energie. Kühlt es ab oder wird kalt zusammengedrückt, gibt es Energie ab.", s.energie === "zugeführt" ? "In diesem Schritt nimmt das Gas Wärme von der heißen Seite auf." : "In diesem Schritt gibt das Gas Wärme an die kalte Seite ab.")],
    context: `stirlingkreis 2 ${s.von}${s.nach} ${v1} ${v2} ${tw} ${tk}`,
  };
};
const STIRLING_KREIS_L3: Frage[] = [
  { frage: "Aus welchen Zustandsänderungen besteht der ideale Stirling-Kreisprozess?", richtig: "Zwei isothermen und zwei isochoren.", falsch: [WG("Vier isobaren.", "Im Diagramm gibt es senkrechte Linien. Welche Größe bleibt dort gleich?"), WG("Zwei isobaren und zwei isochoren.", "Die gekrümmten Kurven im Diagramm sind Hyperbeln. Welche Zustandsänderung ist das?")], hint: "Welche Form haben die vier Linien im p-V-Diagramm?", erklaerung: "Zwei Hyperbeln (isotherm, heiß und kalt) und zwei senkrechte Linien (isochor) bilden den Kreisprozess." },
  { frage: "In welche Richtung wird der Kreisprozess eines Stirlingmotors im p-V-Diagramm durchlaufen?", richtig: "Im Uhrzeigersinn.", falsch: [WG("Gegen den Uhrzeigersinn.", "Bei hohem Druck dehnt sich das Gas aus, bei niedrigem wird es zusammengedrückt. Welche Richtung ergibt das?"), WG("Die Richtung ist egal.", "Nur in einer Richtung gibt der Motor Energie ab. Welche ist es?")], hint: "Wann dehnt sich das Gas aus, bei hohem oder bei niedrigem Druck?", erklaerung: "Das Gas dehnt sich bei hohem Druck aus und wird bei niedrigem zusammengedrückt: Umlauf im Uhrzeigersinn." },
  { frage: "Wie verlaufen die beiden isochoren Schritte im p-V-Diagramm?", richtig: "Als senkrechte Linien.", falsch: [WG("Als waagerechte Linien.", "Waagerecht hieße: Der Druck bleibt gleich. Was bleibt bei isochor gleich?"), WG("Als Hyperbeln.", "Hyperbeln gehören zu gleicher Temperatur. Was bleibt bei isochor gleich?")], hint: "Was bleibt bei einer isochoren Zustandsänderung gleich?", erklaerung: "Isochor heißt: Das Volumen bleibt gleich. Im p-V-Diagramm ist das eine senkrechte Linie." },
  { frage: "Warum liegt die heiße Isotherme im p-V-Diagramm über der kalten?", richtig: "Heißes Gas hat bei gleichem Volumen mehr Druck.", falsch: [WG("Heißes Gas hat weniger Volumen.", "Vergleiche bei gleichem Volumen. Welches Gas hat den größeren Druck?"), WG("Das ist reiner Zufall.", "p · V ist proportional zu T. Was folgt für die heiße Kurve?")], hint: "Was gilt bei gleichem Volumen für p und T?", erklaerung: "Bei gleichem Volumen ist p proportional zu T. Die heiße Kurve liegt deshalb höher." },
  { frage: "Was entspricht im p-V-Diagramm der Nutzenergie je Umlauf?", richtig: "Die vom Kreisprozess eingeschlossene Fläche.", falsch: [WG("Die Fläche unter der heißen Kurve.", "Beim Zusammendrücken muss wieder Energie hineingesteckt werden. Was bleibt netto übrig?"), WG("Der höchste Druck.", "Ein Druck ist keine Energie. Welche Fläche zählt?")], hint: "Was bleibt übrig, wenn man die Energie fürs Zusammendrücken abzieht?", erklaerung: "Die Fläche unter der heißen Kurve minus die Fläche unter der kalten ist die eingeschlossene Fläche: die Nutzenergie je Umlauf." },
  { frage: "Bei welchem Schritt gibt das Gas Energie über den Arbeitskolben ab?", richtig: "Beim Ausdehnen auf der heißen Seite.", falsch: [WG("Beim Zusammendrücken auf der kalten Seite.", "Beim Zusammendrücken schiebt der Kolben das Gas. Gibt das Gas dann Energie ab oder nimmt es welche auf?"), WG("Beim Erwärmen bei gleichem Volumen.", "Ändert sich dabei das Volumen? Wird dann der Kolben bewegt?")], hint: "Wann schiebt das Gas den Kolben heraus?", erklaerung: "Beim Ausdehnen auf der heißen Seite drückt das Gas den Kolben heraus und gibt Energie ab." },
];

const FLAECHE_L1: Frage[] = [
  { frage: "Was gibt die vom Kreisprozess eingeschlossene Fläche im p-V-Diagramm an?", richtig: "Die Nutzenergie je Umlauf.", falsch: [WG("Die Temperatur des Gases.", "Eine Fläche im p-V-Diagramm ist Druck mal Volumen. Welche Größe ergibt das?"), WG("Den höchsten Druck.", "Ein Druck ist ein Punkt im Diagramm. Was misst eine Fläche?")], hint: "Was ergibt Druck mal Volumen?", erklaerung: "Die eingeschlossene Fläche ist die Energie, die das Gas je Umlauf netto abgibt: die Nutzenergie." },
  { frage: "Warum ist die Nutzenergie nur die eingeschlossene Fläche und nicht die ganze Fläche unter der oberen Kurve?", richtig: "Beim Zusammendrücken muss Energie hineingesteckt werden.", falsch: [WG("Weil das Gas beim Zusammendrücken Energie abgibt.", "Gibt das Gas beim Zusammendrücken Energie ab, oder muss man sie hineinstecken?"), WG("Weil unter der unteren Kurve keine Energie steckt.", "Auch beim Zusammendrücken wird Energie übertragen. In welche Richtung?")], hint: "Was geschieht beim Zusammendrücken mit der Energie?", erklaerung: "Beim Ausdehnen gibt das Gas die Fläche unter der oberen Kurve ab, beim Zusammendrücken nimmt es die Fläche unter der unteren auf. Netto bleibt die eingeschlossene Fläche." },
  { frage: "Eine Fläche im p-V-Diagramm hat die Einheit kPa · L. Welche Größe ist das?", richtig: "Eine Energie in Joule.", falsch: [WG("Ein Druck in Pascal.", "Druck mal Volumen ist nicht wieder ein Druck. Was ergibt N/m² mal m³?"), WG("Eine Leistung in Watt.", "Leistung ist Energie je Zeit. Kommt hier eine Zeit vor?")], hint: "Was ergibt N/m² mal m³?", erklaerung: "1 kPa · 1 L = 1000 N/m² · 0,001 m³ = 1 N · m = 1 J. Die Fläche ist eine Energie." },
  { frage: "Ein Kreisprozess wird gegen den Uhrzeigersinn durchlaufen. Was gilt dann?", richtig: "Die Maschine nimmt netto Energie auf.", falsch: [WG("Sie gibt netto Energie ab.", "Dann wird bei hohem Druck zusammengedrückt und bei niedrigem ausgedehnt. Wer steckt mehr Energie hinein?"), WG("Nichts, die Richtung spielt keine Rolle.", "Die Umlaufrichtung entscheidet, ob beim Ausdehnen oder beim Zusammendrücken mehr Energie übertragen wird. Welche Richtung ist es hier?")], hint: "Wird bei hohem Druck ausgedehnt oder zusammengedrückt?", erklaerung: "Gegen den Uhrzeigersinn wird bei hohem Druck zusammengedrückt. Die Maschine nimmt netto Energie auf, statt welche abzugeben." },
  { frage: "Zwei Stirlingmotoren durchlaufen Kreisprozesse. Bei Motor A ist die eingeschlossene Fläche größer. Was folgt?", richtig: "Motor A gibt je Umlauf mehr Energie ab.", falsch: [WG("Motor B gibt je Umlauf mehr Energie ab.", "Was gibt die eingeschlossene Fläche an?"), WG("Beide geben gleich viel ab.", "Die Flächen sind verschieden. Was bedeutet das?")], hint: "Welche Größe kannst du an der eingeschlossenen Fläche ablesen?", erklaerung: "Die eingeschlossene Fläche ist die Nutzenergie je Umlauf. Bei Motor A ist sie größer." },
  { frage: "Bei einem Kreisprozess lägen Hin- und Rückweg genau aufeinander. Was folgt?", richtig: "Der Motor gibt keine Nutzenergie ab.", falsch: [WG("Er gibt besonders viel Nutzenergie ab.", "Was bleibt übrig, wenn Ausdehnen und Zusammendrücken gleich viel Energie übertragen?"), WG("Er läuft besonders schnell und ruhig.", "Ohne Nutzenergie: Woher käme der Antrieb?")], hint: "Wie groß ist die eingeschlossene Fläche, wenn beide Wege aufeinanderliegen?", erklaerung: "Ohne eingeschlossene Fläche gibt das Gas beim Ausdehnen genauso viel ab, wie es beim Zusammendrücken aufnimmt. Es bleibt keine Nutzenergie." },
];
const flaecheStirlingS1 = pool2(FLAECHE_L1);
const FLAECHE_AENDERUNG: { s: string; r: "größer" | "kleiner" }[] = [
  { s: "Die heiße Seite wird heißer, die kalte bleibt gleich.", r: "größer" }, { s: "Die kalte Seite wird kälter, die heiße bleibt gleich.", r: "größer" },
  { s: "Die kalte Seite erwärmt sich, die heiße bleibt gleich.", r: "kleiner" }, { s: "Die Flamme unter der heißen Seite wird kleiner gestellt.", r: "kleiner" },
  { s: "Der Kolben bewegt sich weiter, das Volumen ändert sich stärker.", r: "größer" }, { s: "Der Kolbenhub wird verkürzt, das Volumen ändert sich weniger.", r: "kleiner" },
  { s: "Die heiße Seite wird heißer und die kalte Seite kälter.", r: "größer" }, { s: "Heiße und kalte Seite nähern sich in der Temperatur an.", r: "kleiner" },
];
const flaecheStirlingEinzel = (rng: Rng, sz: (typeof FLAECHE_AENDERUNG)[number]): Gen => {
  const txt = { größer: "Die eingeschlossene Fläche wird größer.", kleiner: "Die eingeschlossene Fläche wird kleiner." } as const;
  return {
    intro: [T(`Bei einem Stirlingmotor ändert sich etwas: ${sz.s}`)],
    steps: [schritt("Wie ändert sich die eingeschlossene Fläche im p-V-Diagramm?", [wahl(rng, txt[sz.r], [
      WG(txt[sz.r === "größer" ? "kleiner" : "größer"], "Rücken die beiden Kurven auseinander oder zusammen? Wird der Bereich zwischen den Volumen breiter oder schmaler?"),
      WG("Sie bleibt gleich.", "Ändert sich der Temperaturunterschied oder die Volumenänderung? Was folgt für die Fläche?"),
    ])], "Größerer Temperaturunterschied: Die Kurven rücken auseinander. Größere Volumenänderung: Die Fläche wird breiter.", `${txt[sz.r]} Damit gibt der Motor je Umlauf ${sz.r === "größer" ? "mehr" : "weniger"} Energie ab.`)],
    context: `stirlingflaeche 2 ${sz.s.slice(0, 20)}`,
  };
};
const flaecheStirlingS2 = zweiSzenen(FLAECHE_AENDERUNG, flaecheStirlingEinzel, "stirlingflaeche 2");
const flaecheStirlingS3: Werk = (rng) => {
  const v2 = pick(rng, [3, 3.5, 4]);
  const kw = pick(rng, [400, 450, 500]), kk = pick(rng, [150, 200, 250]);
  const E = r3((kw - kk) * Math.log(v2));
  const graph: Content = { t: "coord", xMin: 0, xMax: 5, xStep: 0.5, xLabelEvery: 1, yMin: 0, yMax: 550, yStep: 50, yLabelEvery: 100, xLabel: "V in L", yLabel: "p in kPa", grid: true,
    graphs: [{ fn: `${kw}/x`, domain: [1, v2] }, { fn: `${kk}/x`, domain: [1, v2] }],
    areas: [{ fn: `${kw}/x`, g: `${kk}/x`, from: 1, to: v2 }],
    lines: [{ points: [[v2, kw / v2], [v2, kk / v2]] }, { points: [[1, kk], [1, kw]] }] };
  return {
    intro: [T("Das Diagramm zeigt den Kreisprozess eines Stirlingmotors. Ein Kästchen ist 0,5 L breit und 50 kPa hoch, das entspricht 25 J.")],
    steps: [schritt("Schätze die Nutzenergie je Umlauf durch Kästchenzählen.", [graph, zahlFeld(E, "J", { label: "$E =$", relTolerance: 0.15 })], "Zähle die Kästchen in der eingeschlossenen Fläche und fasse angeschnittene zusammen.", `Die eingeschlossene Fläche entspricht etwa ${deutsch(E)} J, also etwa ${deutsch(Math.round(E / 25))} Kästchen.`)],
    context: `stirlingflaeche 3 ${v2} ${kw} ${kk}`,
  };
};

const stirlingBilanzS1: Werk = (rng) => {
  const qzu = pick(rng, [300, 400, 500, 600, 800, 1000]);
  const anteil = pick(rng, [0.1, 0.15, 0.2, 0.25, 0.3]);
  const w = r3(qzu * anteil);
  return {
    intro: [T(`Im Energieflussdiagramm eines Stirlingmotors fließen je Umlauf ${deutsch(qzu)} J von der heißen Seite hinein. Der Pfeil zum Schwungrad zeigt ${deutsch(w)} J Nutzenergie.`)],
    steps: [schritt("Wie viel Energie gibt der Motor je Umlauf an die kalte Seite ab?", [zahlFeld(r3(qzu - w), "J", { label: "$Q_{ab} =$", relTolerance: 0.01, fehler: [{ wert: qzu + w, frage: "Kann mehr herausfließen, als hineinfließt?" }] })], "Alles, was hineinfließt, kommt auch wieder heraus.", `Q_ab = ${deutsch(qzu)} J − ${deutsch(w)} J = ${deutsch(r3(qzu - w))} J`)],
    context: `stirlingbilanz 1 ${qzu} ${anteil}`,
  };
};
const stirlingBilanzS2: Werk = (rng) => {
  const qzu = pick(rng, [300, 400, 500, 600, 800, 1000]);
  const qab = r3(qzu * pick(rng, [0.7, 0.75, 0.8, 0.85, 0.9]));
  return rechne({
    kontext: `stirlingbilanz 2 ${qzu} ${qab}`,
    aufgabe: `Ein Stirlingmotor nimmt je Umlauf ${deutsch(qzu)} J an der heißen Seite auf und gibt ${deutsch(qab)} J an der kalten Seite ab. Wie groß ist die Nutzenergie je Umlauf?`,
    gegeben: [G("Q_zu", "aufgenommene Energie", qzu, "J"), G("Q_ab", "abgegebene Energie", qab, "J")],
    gesucht: ["W", "Nutzenergie", "J"],
    formel: F("W = Q_zu − Q_ab", "Q_zu - Q_ab", ["W", "Q_zu", "Q_ab"], [
      { gleichung: "W = Q_zu + Q_ab", grund: "Kann der Motor mehr abgeben, als er aufnimmt?" },
      { gleichung: "W = Q_ab − Q_zu", grund: "Das ergibt einen negativen Wert. Was bleibt übrig, wenn man das Abgegebene vom Aufgenommenen abzieht?" },
    ], undefined, "Was bleibt von der aufgenommenen Energie übrig?"),
    antwort: "Die Nutzenergie beträgt {wert}.",
    antwortsatz: false,
    zusammen: true,
  }, 2, rng);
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

const MASCHINEN_L1: Frage[] = [
  { frage: "Wo wird beim Stirlingmotor die Energie zugeführt?", richtig: "Von außen an der heißen Seite.", falsch: [WG("Durch Verbrennung im Zylinder.", "Beim Stirlingmotor bleibt das Gas eingeschlossen. Wird darin etwas verbrannt?"), WG("Durch Strom aus der Steckdose.", "Der Stirlingmotor ist eine Wärmekraftmaschine. Woher kommt die Wärme?")], hint: "Bleibt das Gas im Stirlingmotor eingeschlossen?", erklaerung: "Der Stirlingmotor wird von außen beheizt. Das Gas bleibt eingeschlossen." },
  { frage: "Wo wird beim Benzinmotor die Energie zugeführt?", richtig: "Durch Verbrennung im Zylinder.", falsch: [WG("Von außen durch eine Flamme.", "Im Benzinmotor zündet eine Zündkerze. Wo brennt das Gemisch?"), WG("Durch Strom aus der Batterie.", "Die Batterie liefert nur den Zündfunken. Woher kommt die Energie für den Antrieb?")], hint: "Wo zündet die Zündkerze das Gemisch?", erklaerung: "Im Benzinmotor verbrennt das Gemisch im Zylinder selbst." },
  { frage: "Wo wird bei der Dampfturbine eines Kraftwerks die Energie zugeführt?", richtig: "Im Kessel, der Wasser zu Dampf macht.", falsch: [WG("In der Turbine selbst durch Verbrennung.", "In der Turbine strömt nur Dampf. Wo wird er erzeugt?"), WG("Durch Strom aus dem Netz.", "Das Kraftwerk soll Strom erzeugen. Woher kommt die Wärme?")], hint: "Wo entsteht der Dampf?", erklaerung: "Im Kessel wird Wasser von außen erhitzt und zu Dampf. Der Dampf treibt die Turbine." },
  { frage: "Welche Maschine arbeitet mit einem eingeschlossenen Gas, das immer wieder verwendet wird?", richtig: "Der Stirlingmotor.", falsch: [WG("Der Benzinmotor.", "Beim Benzinmotor wird das Abgas ausgestoßen. Bleibt das Gas eingeschlossen?"), WG("Die Gasturbine.", "Die Gasturbine saugt Luft an und stößt Abgas aus. Bleibt das Gas eingeschlossen?")], hint: "Bei welcher Maschine wird kein Abgas ausgestoßen?", erklaerung: "Beim Stirlingmotor bleibt dasselbe Gas eingeschlossen und durchläuft den Kreisprozess immer wieder." },
  { frage: "Was haben Stirlingmotor, Benzinmotor und Dampfturbine gemeinsam?", richtig: "Sie geben einen Teil der Wärme an eine kalte Seite ab.", falsch: [WG("Sie wandeln die ganze Wärme in Bewegung um.", "Keine Wärmekraftmaschine schafft das. Wohin geht ein Teil der Energie?"), WG("Sie brauchen alle Benzin.", "Ein Stirlingmotor läuft auch mit einer Kerze. Was ist allen gemeinsam?")], hint: "Kann eine Wärmekraftmaschine die ganze Wärme nutzen?", erklaerung: "Alle Wärmekraftmaschinen nehmen Wärme auf, geben einen Teil als Nutzenergie ab und den Rest an eine kalte Seite." },
  { frage: "Warum nennt man die Abläufe in Wärmekraftmaschinen Kreisprozesse?", richtig: "Das Gas erreicht wieder den Anfangszustand.", falsch: [WG("Weil sich das Schwungrad im Kreis dreht.", "Ein Rad dreht sich auch bei anderen Maschinen. Was geschieht mit dem Gas?"), WG("Weil das Gas im Kreis durch Rohre strömt.", "Beim Benzinmotor strömt das Gas nicht im Kreis. Was geschieht mit seinem Zustand?")], hint: "Was geschieht mit dem Zustand des Gases nach einem Umlauf?", erklaerung: "Nach jedem Umlauf hat das Gas wieder denselben Druck, dasselbe Volumen und dieselbe Temperatur." },
];
const MASCHINEN_L2: Frage[] = [
  { frage: "Was ist beim Benzinmotor die Wärmesenke?", richtig: "Abgas und Kühlwasser.", falsch: [WG("Die Zündkerze im Zylinder.", "Die Zündkerze zündet nur. Wohin geht die Wärme, die nicht genutzt wird?"), WG("Der Tank mit dem Benzin.", "Aus dem Tank kommt der Kraftstoff. Wohin geht die übrige Wärme?")], hint: "Wohin geht die Wärme, die nicht in Bewegung umgesetzt wird?", erklaerung: "Die nicht genutzte Wärme geht mit dem Abgas und über das Kühlwasser an die Umgebung." },
  { frage: "Was ist bei einem Kohlekraftwerk die Wärmequelle?", richtig: "Die Verbrennung der Kohle im Kessel.", falsch: [WG("Der Kühlturm.", "Im Kühlturm wird Wärme abgegeben. Wo wird sie zugeführt?"), WG("Der Generator.", "Der Generator erzeugt Strom aus Bewegung. Woher kommt die Wärme?")], hint: "Wo wird Energie zugeführt?", erklaerung: "Im Kessel verbrennt Kohle und erhitzt das Wasser. Das ist die Wärmequelle." },
  { frage: "Was ist bei einem Kohlekraftwerk die Wärmesenke?", richtig: "Der Kühlturm mit dem Kühlwasser.", falsch: [WG("Der Kessel mit dem Dampf.", "Im Kessel wird Wärme zugeführt. Wo wird sie abgegeben?"), WG("Die Stromleitung zum Haus.", "Durch die Leitung fließt die Nutzenergie. Wo wird die übrige Wärme abgegeben?")], hint: "Wo wird die nicht genutzte Wärme abgegeben?", erklaerung: "Im Kühlturm wird der Dampf abgekühlt. Dort geht die nicht genutzte Wärme an die Umgebung." },
  { frage: "Was ist bei einem Stirlingmotor auf einer Tasse heißem Tee die Wärmequelle?", richtig: "Der heiße Tee.", falsch: [WG("Die Luft über dem Motor.", "Die Luft ist kälter als der Tee. Welche Seite ist heiß?"), WG("Das Schwungrad.", "Das Schwungrad bewegt sich nur. Woher kommt die Wärme?")], hint: "Welche Seite des Motors ist heiß?", erklaerung: "Der heiße Tee erwärmt die untere Platte. Er ist die Wärmequelle, die Luft oben die Wärmesenke." },
  { frage: "Was ist bei einem Stirlingmotor auf einer Tasse heißem Tee die Wärmesenke?", richtig: "Die kühlere Luft oben.", falsch: [WG("Der heiße Tee unten.", "Der Tee ist heiß und liefert Wärme. Wohin wird die übrige Wärme abgegeben?"), WG("Die warme Tasse.", "Die Tasse ist so warm wie der Tee. Wo ist es kälter?")], hint: "Wo ist es kälter als am Tee?", erklaerung: "Die obere Platte gibt Wärme an die kühlere Luft ab. Die Luft ist die Wärmesenke." },
  { frage: "Warum braucht jede Wärmekraftmaschine eine Wärmesenke?", richtig: "Ohne Temperaturunterschied gibt es keine Nutzenergie.", falsch: [WG("Damit sie nicht zu heiß wird und dabei schmilzt.", "Es geht nicht um Schutz. Was treibt eine Wärmekraftmaschine an?"), WG("Sie braucht keine, wenn sie gut genug gebaut ist.", "Ohne kalte Seite gäbe es keinen Temperaturunterschied. Läuft sie dann?")], hint: "Was treibt eine Wärmekraftmaschine an?", erklaerung: "Nur zwischen einer heißen und einer kalten Seite kann eine Wärmekraftmaschine Nutzenergie abgeben." },
];
const MASCHINEN_L3: Frage[] = [
  { frage: "Welchen Vorteil hat der Stirlingmotor gegenüber dem Benzinmotor?", richtig: "Er läuft mit jeder Wärmequelle.", falsch: [WG("Er hat einen Wirkungsgrad von 100 %.", "Auch der Stirlingmotor braucht eine kalte Seite. Kann er dann alles nutzen?"), WG("Er braucht keine kalte Seite.", "Ohne Temperaturunterschied läuft er nicht. Was ist sein Vorteil?")], hint: "Womit kann man einen Stirlingmotor beheizen?", erklaerung: "Der Stirlingmotor wird von außen beheizt. Er läuft mit Sonne, Holz, Abwärme oder Gas." },
  { frage: "Welchen Nachteil hat der Stirlingmotor gegenüber dem Benzinmotor?", richtig: "Er reagiert träge auf Lastwechsel.", falsch: [WG("Er braucht besonders viel Benzin.", "Ein Stirlingmotor braucht gar kein Benzin. Wo liegt der Nachteil?"), WG("Er kann nicht laufen.", "Stirlingmotoren laufen. Wo liegt der Nachteil im Auto?")], hint: "Wie schnell lässt sich die Heizung von außen ändern?", erklaerung: "Die Wärme muss erst durch die Wand. Der Motor kann nicht schnell beschleunigen, deshalb taugt er kaum fürs Auto." },
  { frage: "Warum hat eine Dampfturbine im Kraftwerk einen höheren Wirkungsgrad als ein Modell-Stirlingmotor auf einer Teetasse?", richtig: "Der Temperaturunterschied ist viel größer.", falsch: [WG("Die Turbine ist viel größer als das Modell.", "Es kommt nicht auf die Größe an. Wie heiß ist der Dampf, wie heiß der Tee?"), WG("Wasserdampf enthält mehr Energie als Luft.", "Es kommt auf die Temperaturen an. Wie heiß ist der Dampf, wie heiß der Tee?")], hint: "Wie heiß ist der Dampf im Kraftwerk, wie heiß der Tee?", erklaerung: "Der Dampf ist über 500 °C heiß, der Tee nur etwa 80 °C. Ein größerer Temperaturunterschied erlaubt einen höheren Wirkungsgrad." },
  { frage: "Welche Maschine stößt kein Abgas aus dem Arbeitsraum aus?", richtig: "Der Stirlingmotor.", falsch: [WG("Der Benzinmotor.", "Der Benzinmotor stößt nach jedem Takt Abgas aus. Welche Maschine behält ihr Gas?"), WG("Die Gasturbine.", "Die Gasturbine bläst heißes Abgas aus. Welche Maschine behält ihr Gas?")], hint: "Bei welcher Maschine bleibt das Arbeitsgas eingeschlossen?", erklaerung: "Im Stirlingmotor bleibt das Arbeitsgas eingeschlossen. Abgas entsteht höchstens in der äußeren Flamme." },
  { frage: "Was ist bei allen Wärmekraftmaschinen gleich?", richtig: "Sie geben Wärme an eine kalte Seite ab.", falsch: [WG("Sie verbrennen den Brennstoff im Zylinder.", "Der Stirlingmotor und die Dampfturbine werden von außen beheizt. Was ist trotzdem gleich?"), WG("Sie nutzen die ganze Wärme.", "Keine Wärmekraftmaschine schafft das. Was ist allen gemeinsam?")], hint: "Kann eine Wärmekraftmaschine die ganze Wärme nutzen?", erklaerung: "Alle Wärmekraftmaschinen geben einen Teil der aufgenommenen Wärme an eine kalte Seite ab." },
  { frage: "Ein Stirlingmotor soll Abwärme eines Fabrikschornsteins nutzen. Ist das sinnvoll?", richtig: "Ja, er braucht nur einen Temperaturunterschied.", falsch: [WG("Nein, er braucht Benzin.", "Der Stirlingmotor wird von außen beheizt. Kann er dann auch Abwärme nutzen?"), WG("Nein, Abwärme hat keine Energie.", "Heiße Abluft hat thermische Energie. Was braucht der Stirlingmotor?")], hint: "Womit kann man einen Stirlingmotor beheizen?", erklaerung: "Der Stirlingmotor braucht nur eine heiße und eine kalte Seite. Er kann auch Abwärme nutzen." },
];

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
      aufgabe: `Eine Wärmekraftmaschine gibt Wärme bei ${deutsch(tk)} K ab. Sie soll höchstens einen Wirkungsgrad von ${deutsch(eta)} % erreichen können. Wie heiß muss die heiße Seite mindestens sein?`,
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
  { frage: "Warum kann keine Wärmekraftmaschine einen Wirkungsgrad von 100 % haben?", richtig: "Sie muss Wärme an eine kalte Seite abgeben.", falsch: [WG("Weil die Technik noch nicht gut genug ist.", "Auch eine perfekte Maschine braucht eine kalte Seite. Was folgt daraus für den Wirkungsgrad?"), WG("Weil Energie verschwindet.", "Energie bleibt erhalten. Wohin fließt der nicht genutzte Teil?")], hint: "Was braucht jede Wärmekraftmaschine außer der heißen Seite?", erklaerung: "Jede Wärmekraftmaschine gibt einen Teil der Wärme an die kalte Seite ab. Deshalb ist η immer kleiner als 100 %." },
  { frage: "Was müsste gelten, damit η_max = 100 % wäre?", richtig: "Die kalte Seite müsste 0 K haben.", falsch: [WG("Die heiße Seite müsste 100 °C haben.", "Setze in η_max = 1 − T_kalt : T_warm ein. Wann wird der Bruch null?"), WG("Beide Seiten müssten gleich warm sein.", "Dann wäre T_kalt : T_warm = 1. Wie groß wäre dann η_max?")], hint: "Wann wird T_kalt : T_warm null?", erklaerung: "η_max = 100 % hieße T_kalt : T_warm = 0, also T_kalt = 0 K. Das ist nicht erreichbar." },
  { frage: "Wovon hängt der höchstmögliche Wirkungsgrad einer Wärmekraftmaschine ab?", richtig: "Nur von den beiden Temperaturen.", falsch: [WG("Von der Größe der Maschine.", "In η_max = 1 − T_kalt : T_warm kommt keine Größe vor. Wovon hängt es ab?"), WG("Vom Brennstoff.", "Der Brennstoff bestimmt nur, wie heiß es wird. Welche Größen stehen in der Formel?")], hint: "Welche Größen stehen in η_max = 1 − T_kalt : T_warm?", erklaerung: "Der höchstmögliche Wirkungsgrad hängt nur von der heißen und der kalten Temperatur ab." },
  { frage: "Eine Firma wirbt mit einem Motor mit 100 % Wirkungsgrad. Was sagst du?", richtig: "Das ist unmöglich.", falsch: [WG("Das ist möglich, wenn er gut geölt ist.", "Auch ohne Reibung braucht er eine kalte Seite. Was folgt daraus?"), WG("Das ist bei Elektromotoren normal.", "Auch Elektromotoren werden warm. Erreichen sie 100 %?")], hint: "Kann eine Maschine alle Energie nutzen?", erklaerung: "Kein Motor erreicht 100 %. Wärmekraftmaschinen sind dazu noch durch η_max begrenzt." },
  { frage: "Was gibt η_max an?", richtig: "Den Wirkungsgrad einer idealen Maschine.", falsch: [WG("Den Wirkungsgrad jeder echten Maschine.", "Echte Maschinen haben Reibung und geben zusätzlich Wärme ab. Erreichen sie das Maximum?"), WG("Den kleinstmöglichen Wirkungsgrad.", "„max“ steht für Maximum. Was gibt η_max an?")], hint: "Wofür steht „max“?", erklaerung: "η_max ist der Wirkungsgrad, den eine ideale Maschine ohne Reibung erreichen würde. Echte Maschinen liegen darunter." },
  { frage: "Was geschieht mit dem Teil der Wärme, der nicht genutzt wird?", richtig: "Er geht an die kalte Seite.", falsch: [WG("Er wird vernichtet.", "Energie wird nicht vernichtet. Wohin fließt sie?"), WG("Er bleibt in der Maschine.", "Dann würde die Maschine immer heißer. Wohin fließt die Wärme?")], hint: "Wohin fließt Wärme von allein?", erklaerung: "Der nicht genutzte Teil fließt an die kalte Seite, zum Beispiel an Kühlwasser oder Luft." },
];
const GROESSEN_ETA = [
  { m: "ein modernes Kohlekraftwerk", r: "etwa 40 %" }, { m: "ein Automotor", r: "etwa 25 %" },
  { m: "ein Modell-Stirlingmotor auf einer Teetasse", r: "unter 5 %" }, { m: "ein Gas-und-Dampf-Kraftwerk", r: "etwa 60 %" },
  { m: "eine alte Dampflok", r: "etwa 10 %" }, { m: "ein Kernkraftwerk", r: "etwa 33 %" },
];
const grenzeEinzel = (rng: Rng, g: (typeof GROESSEN_ETA)[number]): Gen => {
  return {
    intro: [T(`${g.m.charAt(0).toUpperCase()}${g.m.slice(1)}.`)],
    steps: [schritt("Welcher reale Wirkungsgrad passt ungefähr?", [wahl(rng, g.r, sample(rng, GROESSEN_ETA.filter((x) => x.r !== g.r), 3).map((x) => WG(x.r, "Wie groß ist der Temperaturunterschied bei dieser Maschine? Passt dieser Wert dazu?")))], "Je größer der Temperaturunterschied, desto größer kann der Wirkungsgrad sein.", `${g.m.charAt(0).toUpperCase()}${g.m.slice(1)}: ${g.r}.`)],
    context: `grenze 2 ${g.m}`,
  };
};
const grenzeS2 = zweiSzenen(GROESSEN_ETA.map((g) => ({ ...g, s: g.m })), grenzeEinzel, "grenze 2");
const grenzeS3: Werk = (rng) => {
  const tk = pick(rng, [290, 300, 310]);
  const tw = pick(rng, [600, 700, 800]);
  const dw = pick(rng, [50, 100]);
  const dk = pick(rng, [10, 20]);
  const eta = (a: number, b: number) => r3((1 - a / b) * 100);
  const e1 = eta(tk, tw + dw), e2 = eta(tk - dk, tw);
  const besser = e1 > e2 ? "warm" : "kalt";
  const tW = `Die heiße Seite um ${deutsch(dw)} K erhöhen.`, tK = `Die kalte Seite um ${deutsch(dk)} K senken.`;
  return {
    intro: [T(`Eine Wärmekraftmaschine arbeitet zwischen ${deutsch(tw)} K und ${deutsch(tk)} K. Zwei Vorschläge sollen den höchstmöglichen Wirkungsgrad steigern.`)],
    steps: [schritt("Welcher Vorschlag bringt mehr? Rechne beide nach.", [wahl(rng, besser === "warm" ? tW : tK, [
      WG(besser === "warm" ? tK : tW, "Berechne η_max für beide Vorschläge mit η = 1 − T_kalt : T_warm und vergleiche."),
      WG("Beide bringen gleich viel.", "Berechne η_max für beide Vorschläge. Sind die Ergebnisse gleich?"),
    ])], "Berechne η_max = 1 − T_kalt : T_warm für beide Fälle.", `Heiße Seite höher: η_max = ${deutsch(e1)} %. Kalte Seite tiefer: η_max = ${deutsch(e2)} %.`)],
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
  const emax = pick(rng, [40, 50, 60, 64, 70]);
  const anteil = pick(rng, [0.4, 0.5, 0.6, 0.7]);
  const real = r3(emax * anteil);
  return {
    intro: [T(`Ein Kraftwerk könnte höchstens ${deutsch(emax)} % erreichen. Tatsächlich erreicht es ${deutsch(real)} %.`)],
    steps: [schritt("Wie viel Prozent des Maximums erreicht das Kraftwerk?", [zahlFeld(r3(anteil * 100), "%", { label: "Anteil =", relTolerance: 0.02, fehler: [{ wert: r3(emax - real), frage: "Das ist der Unterschied in Prozentpunkten. Gefragt ist der Anteil: realer Wert durch Maximum." }] })], "Teile den realen Wirkungsgrad durch den höchstmöglichen.", `${deutsch(real)} % : ${deutsch(emax)} % = ${deutsch(r3(anteil * 100))} %`)],
    context: `real 2 ${emax} ${anteil}`,
  };
};
const REAL_L3: Frage[] = [
  { frage: "Warum erreicht ein echter Motor nicht den höchstmöglichen Wirkungsgrad?", richtig: "Reibung und Wärmeleitung geben Wärme ab.", falsch: [WG("Weil das Maximum falsch berechnet ist.", "Das Maximum gilt für eine ideale Maschine. Was hat ein echter Motor zusätzlich?"), WG("Weil sein Brennstoff zu wenig Energie hat.", "Die Energie des Brennstoffs steckt schon in der Wärme. Was gibt ein echter Motor zusätzlich ab?")], hint: "Was hat ein echter Motor, das eine ideale Maschine nicht hat?", erklaerung: "Reibung in Lagern und am Kolben sowie Wärmeleitung durch die Wände geben zusätzlich Energie an die Umgebung ab." },
  { frage: "Die Zylinderwände eines Motors werden heiß. Was bedeutet das für den Wirkungsgrad?", richtig: "Er sinkt, Wärme fließt ungenutzt nach außen.", falsch: [WG("Er steigt, der Motor arbeitet stärker.", "Die Wärme fließt durch die Wand nach außen. Wird sie dabei genutzt?"), WG("Das spielt für den Wirkungsgrad keine Rolle.", "Die Wärme in den Wänden fehlt dem Gas. Ändert das den Wirkungsgrad?")], hint: "Wird die Wärme in den Wänden genutzt?", erklaerung: "Wärme, die durch die Wände nach außen fließt, treibt den Kolben nicht an. Der Wirkungsgrad sinkt." },
  { frage: "Ein Kolben reibt am Zylinder. Was geschieht mit dieser Energie?", richtig: "Sie wird zu thermischer Energie der Umgebung.", falsch: [WG("Sie wird im Kolben für später gespeichert.", "Reibung erwärmt Kolben und Zylinder. Wird die Energie dann gespeichert?"), WG("Sie erhöht die Nutzenergie des Motors.", "Reibung bremst den Kolben. Kann das die Nutzenergie erhöhen?")], hint: "Was bewirkt Reibung?", erklaerung: "Reibung wandelt Bewegungsenergie in thermische Energie um, die an die Umgebung abgegeben wird." },
  { frage: "Wie kann man den realen Wirkungsgrad näher an das Maximum bringen?", richtig: "Reibung verringern und Wände dämmen.", falsch: [WG("Die kalte Seite heizen.", "Dann sinkt schon das Maximum. Was verringert die zusätzliche Wärmeabgabe?"), WG("Den Motor schneller laufen lassen.", "Schnelleres Laufen erhöht eher die Reibung. Was hilft wirklich?")], hint: "Was verursacht den Abstand zwischen realem und maximalem Wirkungsgrad?", erklaerung: "Weniger Reibung und gut gedämmte Wände lassen weniger Wärme ungenutzt nach außen fließen." },
  { frage: "Ein Auspuff stößt heiße Abgase aus. Was bedeutet das?", richtig: "Ein Teil der Wärme geht ungenutzt nach außen.", falsch: [WG("Der Motor nutzt die Wärme vollständig.", "Die Abgase sind noch heiß. Wird diese Energie im Motor genutzt?"), WG("Die heißen Abgase kühlen nur den Motor.", "Die Abgase tragen Energie fort. Wird sie für den Antrieb genutzt?")], hint: "Wird die Wärme der heißen Abgase im Motor genutzt?", erklaerung: "Die heißen Abgase tragen Energie fort, die nicht genutzt wird. Das ist ein Teil der Wärme an die kalte Seite." },
  { frage: "Worauf weist ein großer Abstand zwischen realem Wirkungsgrad und η_max hin?", richtig: "Auf viel Reibung und Wärmeabgabe.", falsch: [WG("Auf einen zu großen Temperaturunterschied.", "Ein großer Temperaturunterschied erhöht das Maximum. Woran liegt der Abstand?"), WG("Auf einen Rechenfehler beim Maximum.", "Das Maximum folgt allein aus den Temperaturen. Woran liegt der Abstand?")], hint: "Was senkt den realen Wirkungsgrad unter das Maximum?", erklaerung: "Je mehr Reibung und Wärmeleitung, desto weiter liegt der reale Wirkungsgrad unter dem Maximum." },
];

// ---------------------------------------------------------------------------
// 4.8 Energieversorgung heute und morgen

const PERP_L1: Frage[] = [
  { frage: "Ein Rad mit Magneten soll sich ewig von allein drehen und dabei eine Lampe versorgen. Was gilt?", richtig: "Es funktioniert nicht.", falsch: [WG("Es funktioniert, Magnete liefern Energie.", "Ein Magnet zieht an, aber er wird dabei nicht leer. Woher käme die Energie für die Lampe?"), WG("Es funktioniert, wenn das Rad schwer genug ist.", "Ein schweres Rad speichert nur Energie. Woher käme ständig neue?")], hint: "Woher käme die Energie für die Lampe?", erklaerung: "Ohne Energiezufuhr kann das Rad keine Energie abgeben. Ein Perpetuum mobile funktioniert nicht." },
  { frage: "Ein Elektromotor treibt einen Generator an, der den Motor mit Strom versorgt. Läuft das ewig?", richtig: "Nein, es bleibt stehen.", falsch: [WG("Ja, der Strom läuft im Kreis.", "Motor und Generator werden warm. Woher käme der Ersatz für diese Energie?"), WG("Ja, wenn man ihn anschubst.", "Ein Schubs gibt nur einmal Energie. Was geschieht mit ihr durch Reibung?")], hint: "Werden Motor und Generator beim Laufen warm?", erklaerung: "Bei jedem Umlauf fließt Energie als Wärme in die Umgebung. Ohne Zufuhr bleibt die Anlage stehen." },
  { frage: "Eine Pumpe pumpt Wasser hoch, das herabfließend ein Wasserrad antreibt, das die Pumpe antreibt. Was gilt?", richtig: "Es bleibt stehen.", falsch: [WG("Es läuft ewig.", "Pumpe und Rad haben Reibung. Woher käme der Ersatz für die abgegebene Wärme?"), WG("Es läuft immer schneller.", "Woher käme die zusätzliche Energie?")], hint: "Gibt es bei Pumpe und Wasserrad Reibung?", erklaerung: "Durch Reibung fließt ständig Energie in die Umgebung. Ohne Zufuhr bleibt die Anlage stehen." },
  { frage: "Welche dieser Maschinen kann funktionieren?", richtig: "Ein Windrad, das bei Wind Strom erzeugt.", falsch: [WG("Ein Rad, das sich ohne Antrieb ewig dreht.", "Woher käme die Energie, die durch Reibung abfließt?"), WG("Ein Motor, der seinen eigenen Strom erzeugt.", "Kann ein Motor mehr Energie abgeben, als er aufnimmt?")], hint: "Bei welcher Maschine gibt es eine Energiequelle?", erklaerung: "Das Windrad bekommt Energie vom Wind. Die anderen Maschinen haben keine Energiequelle." },
  { frage: "Ein Auto soll mit einem Generator an der Achse seinen Akku beim Fahren immer wieder voll laden. Was gilt?", richtig: "Es fährt dadurch nicht dauerhaft weiter.", falsch: [WG("Es fährt dann ewig, ohne je zu laden.", "Der Generator bremst das Auto. Woher kommt die Energie für den Generator?"), WG("Es wird mit der Zeit immer schneller.", "Woher käme die zusätzliche Energie?")], hint: "Woher bekommt der Generator seine Energie?", erklaerung: "Der Generator nimmt dem Auto Bewegungsenergie weg. Es kommt weniger heraus, als hineingeht." },
  { frage: "Was ist ein Perpetuum mobile?", richtig: "Eine Maschine, die ohne Energiezufuhr ewig läuft.", falsch: [WG("Eine Maschine, die besonders wenig Energie braucht.", "Sparsame Maschinen brauchen trotzdem Energie. Was behauptet ein Perpetuum mobile?"), WG("Eine Maschine, die nur mit Sonnenlicht läuft.", "Solarzellen bekommen Energie von der Sonne. Was behauptet ein Perpetuum mobile?")], hint: "Was heißt „perpetuum“? Es bedeutet „immerwährend“.", erklaerung: "Ein Perpetuum mobile soll ohne Energiezufuhr ewig laufen und dabei sogar Energie abgeben. Das ist unmöglich." },
];
const PERP_L2: Frage[] = [
  { frage: "Warum bleibt jede Maschine ohne Energiezufuhr irgendwann stehen?", richtig: "Durch Reibung wird Energie entwertet.", falsch: [WG("Weil die Energie dabei vernichtet wird.", "Energie bleibt erhalten. Was geschieht mit ihr durch Reibung?"), WG("Weil sich die Energie mit der Zeit abnutzt.", "Maschinen werden nicht müde. Was geschieht mit der Energie durch Reibung?")], hint: "Was geschieht mit der Energie durch Reibung?", erklaerung: "Durch Reibung fließt Energie als Wärme in die Umgebung. Dort ist sie entwertet und treibt die Maschine nicht mehr an." },
  { frage: "Eine Maschine soll mehr Energie abgeben, als sie aufnimmt. Welchem Gesetz widerspricht das?", richtig: "Der Energieerhaltung.", falsch: [WG("Dem Gesetz von Boyle-Mariotte.", "Das Gesetz betrifft Druck und Volumen von Gasen. Welches Gesetz sagt, dass Energie nicht entsteht?"), WG("Keinem, das ist möglich.", "Woher käme die zusätzliche Energie?")], hint: "Kann Energie aus dem Nichts entstehen?", erklaerung: "Energie entsteht nicht aus dem Nichts. Eine Maschine kann nicht mehr abgeben, als sie aufnimmt." },
  { frage: "Eine Maschine soll die Wärme der Umgebungsluft vollständig in Bewegung umwandeln. Warum geht das nicht?", richtig: "Es fehlt eine kältere Seite.", falsch: [WG("Weil die Luft keine Energie hat.", "Die Luft hat thermische Energie. Was braucht eine Wärmekraftmaschine aber außerdem?"), WG("Weil das die Energieerhaltung verletzt.", "Die Energie wäre ja vorhanden. Was fehlt einer Wärmekraftmaschine hier?")], hint: "Was braucht eine Wärmekraftmaschine außer einer Wärmequelle?", erklaerung: "Ohne kältere Seite kann keine Wärmekraftmaschine Wärme in Bewegung umwandeln. Die Energie der Umgebungsluft ist entwertet." },
  { frage: "Ein Pendel schwingt im luftleeren Raum sehr lange. Ist es ein Perpetuum mobile?", richtig: "Nein, es gibt keine Energie ab.", falsch: [WG("Ja, es schwingt ewig.", "Selbst in luftleerem Raum gibt es Reibung an der Aufhängung. Und könnte man ihm Energie entnehmen, ohne es zu bremsen?"), WG("Ja, es liefert ständig Energie.", "Würde man ihm Energie entnehmen, würde es langsamer. Liefert es dann ständig Energie?")], hint: "Kann man dem Pendel Energie entnehmen, ohne dass es langsamer wird?", erklaerung: "Das Pendel behält nur seine Energie, solange man keine entnimmt. Es liefert keine Energie und bleibt durch Reibung irgendwann stehen." },
  { frage: "Was unterscheidet „Energieerhaltung“ und „Energieentwertung“ beim Perpetuum mobile?", richtig: "Die Menge bleibt, die Nutzbarkeit sinkt.", falsch: [WG("Die Menge sinkt, die Nutzbarkeit bleibt.", "Energie bleibt immer erhalten. Was ändert sich durch Reibung?"), WG("Beides heißt dasselbe.", "Die Menge bleibt gleich. Was ändert sich trotzdem?")], hint: "Ändert sich die Menge der Energie? Ändert sich ihre Nutzbarkeit?", erklaerung: "Die Energiemenge bleibt erhalten, aber durch Reibung wird sie entwertet. Darum läuft keine Maschine ewig." },
  { frage: "Ein Erfinder sagt, seine Maschine laufe 100 Jahre ohne Energiezufuhr, weil sie fast keine Reibung habe. Was ist das Problem?", richtig: "Fast keine Reibung ist nicht keine Reibung.", falsch: [WG("Kein Problem, wenig Reibung reicht dafür.", "Auch kleine Reibung entwertet ständig Energie. Was geschieht über lange Zeit?"), WG("100 Jahre sind für einen Beweis zu kurz.", "Es geht nicht um die Dauer. Was geschieht durch kleine Reibung?")], hint: "Was geschieht durch kleine Reibung über lange Zeit?", erklaerung: "Auch kleine Reibung entwertet ständig Energie. Ohne Zufuhr wird die Maschine immer langsamer." },
];
const PERP_L3: Frage[] = [
  { frage: "Ein Erfinder will ein Schiff mit einem Segel antreiben, das von einem Ventilator an Bord angeblasen wird. Was sagst du?", richtig: "Es bewegt sich so nicht vorwärts.", falsch: [WG("Es fährt schnell, der Wind ist stark.", "Der Ventilator stößt sich am Schiff ab, der Wind drückt aufs Segel. Was bleibt insgesamt?"), WG("Es fährt ewig ohne Energie.", "Der Ventilator braucht Strom. Woher kommt er?")], hint: "Der Ventilator schiebt sich nach hinten, der Wind schiebt das Segel nach vorn. Was bleibt?", erklaerung: "Die Kräfte am Schiff heben sich auf. Außerdem braucht der Ventilator Energie, die nirgends herkommt." },
  { frage: "Mia: „Ein Kühlschrank macht kalt, das Kalte treibt einen Stirlingmotor, der den Kühlschrank antreibt.“ Ben: „Das bleibt stehen.“ Wer hat recht?", richtig: "Ben.", falsch: [WG("Mia.", "Der Kühlschrank braucht Energie, der Stirlingmotor gibt höchstens einen Teil zurück. Kann das reichen?"), WG("Beide.", "Entweder läuft es oder nicht. Wer hat recht?")], hint: "Kann der Stirlingmotor so viel Energie zurückgeben, wie der Kühlschrank braucht?", erklaerung: "Der Stirlingmotor liefert weniger Energie, als der Kühlschrank braucht. Die Anlage bleibt stehen." },
  { frage: "Ein Erfinder verbindet Solarzelle und Lampe so, dass die Lampe die Solarzelle beleuchtet. Läuft das ewig?", richtig: "Nein, die Lampe erlischt.", falsch: [WG("Ja, das Licht läuft im Kreis.", "Solarzelle und Lampe haben Wirkungsgrade unter 100 %. Bleibt genug Energie übrig?"), WG("Ja, wenn die Solarzelle groß genug ist.", "Auch eine große Solarzelle wandelt nur einen Teil um. Reicht das für die Lampe?")], hint: "Haben Solarzelle und Lampe einen Wirkungsgrad von 100 %?", erklaerung: "Bei jeder Umwandlung wird ein Teil entwertet. Die Lampe bekommt immer weniger Energie und erlischt." },
  { frage: "Wie prüfst du am schnellsten, ob eine Maschine ein Perpetuum mobile sein soll?", richtig: "Suche, woher sie ihre Energie bekommt.", falsch: [WG("Zähle, wie viele Zahnräder sie hat.", "Die Zahl der Teile sagt nichts über die Energie. Was braucht jede Maschine?"), WG("Miss, wie schnell sie sich dreht.", "Die Masse sagt nichts über die Energie. Was braucht jede Maschine?")], hint: "Was braucht jede Maschine, die Energie abgibt?", erklaerung: "Findest du keine Energiequelle, kann die Maschine auf Dauer keine Energie abgeben." },
  { frage: "Ein Uhrwerk wird durch Schwankungen der Lufttemperatur aufgezogen und läuft jahrelang. Ist das ein Perpetuum mobile?", richtig: "Nein, es nutzt Energie aus der Umgebung.", falsch: [WG("Ja, es läuft ohne Energiezufuhr.", "Die Temperaturschwankungen liefern Energie. Läuft es dann ohne Zufuhr?"), WG("Ja, weil es jahrelang von allein läuft.", "Es kommt nicht auf die Dauer an. Woher kommt die Energie?")], hint: "Woher kommt die Energie für das Aufziehen?", erklaerung: "Die Uhr nutzt Energie aus den Temperaturschwankungen der Umgebung. Sie hat also eine Energiequelle." },
  { frage: "Warum werden Patente für ein Perpetuum mobile grundsätzlich abgelehnt?", richtig: "Es widerspricht der Energieerhaltung.", falsch: [WG("Weil der Bau viel zu teuer wäre.", "Es geht um Physik, nicht um Kosten. Welchem Gesetz widerspricht es?"), WG("Weil es für Menschen zu gefährlich wäre.", "Es geht um Physik. Welchem Gesetz widerspricht es?")], hint: "Welchem Gesetz widerspricht eine Maschine, die ohne Zufuhr Energie abgibt?", erklaerung: "Eine Maschine, die ohne Zufuhr Energie abgibt, widerspricht der Energieerhaltung. Sie kann nicht funktionieren." },
];

const mix = (rng: Rng) => {
  const wind = pick(rng, [26, 28, 30, 32, 34]), solar = pick(rng, [10, 12, 14, 16]), bio = pick(rng, [7, 8, 9]), wasser = pick(rng, [3, 4]);
  const kohle = pick(rng, [16, 18, 20, 22]), gas = pick(rng, [12, 14, 16]);
  const rest = 100 - wind - solar - bio - wasser - kohle - gas;
  return { wind, solar, bio, wasser, kohle, gas, rest };
};
const versorgungS1: Werk = (rng) => {
  const m = mix(rng);
  const ern = m.wind + m.solar + m.bio + m.wasser;
  const rows = [["Wind", m.wind], ["Sonne", m.solar], ["Biomasse", m.bio], ["Wasserkraft", m.wasser], ["Kohle", m.kohle], ["Erdgas", m.gas], ["Sonstige", m.rest]] as const;
  return {
    intro: [T("Die Tabelle zeigt gerundete Beispielwerte für die Anteile der Energieträger an der Stromerzeugung in einem Jahr.")],
    steps: [schritt("Wie groß ist der Anteil der erneuerbaren Energien zusammen?", [tabelle(["Energieträger", "Anteil in %"], rows.map(([n, a]) => [[n], [`${a}`]]), false), zahlFeld(ern, "%", { label: "Anteil =", tolerance: 0.5, fehler: [{ wert: m.wind + m.solar, frage: "Wind und Sonne sind erneuerbar. Welche Energieträger in der Tabelle sind es noch?" }] })], "Welche Energieträger in der Tabelle sind erneuerbar?", `Wind, Sonne, Biomasse und Wasserkraft: ${m.wind} % + ${m.solar} % + ${m.bio} % + ${m.wasser} % = ${ern} %`)],
    context: `versorgung 1 ${m.wind} ${m.solar} ${m.kohle}`,
  };
};
const versorgungS2: Werk = (rng) => {
  const a = { wind: pick(rng, [16, 18, 20]), solar: pick(rng, [5, 6, 7]), kohle: pick(rng, [36, 40, 42]) };
  const b = { wind: a.wind + pick(rng, [8, 10, 12]), solar: a.solar + pick(rng, [4, 6, 8]), kohle: a.kohle - pick(rng, [14, 16, 20]) };
  const aend = { wind: b.wind - a.wind, solar: b.solar - a.solar };
  const groesser = aend.wind > aend.solar ? "Wind" : aend.wind < aend.solar ? "Sonne" : null;
  if (!groesser) return versorgungS2(rng);
  return {
    intro: [T(`Gerundete Beispielwerte: Vor zehn Jahren kamen ${a.wind} % des Stroms aus Wind, ${a.solar} % aus Sonne und ${a.kohle} % aus Kohle. Heute sind es ${b.wind} %, ${b.solar} % und ${b.kohle} %.`)],
    steps: [
      schritt("Um wie viele Prozentpunkte ist der Anteil der Kohle gesunken?", [zahlFeld(a.kohle - b.kohle, "%", { label: "Änderung =", tolerance: 0.5 })], "Ziehe den heutigen Anteil vom früheren ab.", `${a.kohle} % − ${b.kohle} % = ${a.kohle - b.kohle} Prozentpunkte`),
      schritt("Welcher Anteil ist stärker gewachsen?", [wahl(rng, `${groesser}.`, [WG(`${groesser === "Wind" ? "Sonne" : "Wind"}.`, "Berechne für beide die Zunahme in Prozentpunkten und vergleiche."), WG("Beide gleich stark.", "Berechne für beide die Zunahme. Sind die Werte gleich?")])], "Berechne die Zunahme in Prozentpunkten für Wind und für Sonne.", `Wind: +${aend.wind} Prozentpunkte, Sonne: +${aend.solar} Prozentpunkte.`),
    ],
    context: `versorgung 2 ${a.wind} ${b.wind} ${a.solar} ${b.solar} ${a.kohle}`,
  };
};
const versorgungS3: Werk = (rng) => {
  const P = pick(rng, [50, 55, 60, 65]);
  const anteil = pick(rng, [12, 20, 25, 30, 35]);
  const quelle = pick(rng, ["Windenergie", "Sonnenenergie", "Erdgas", "Kohle"]);
  const x = r3((P * anteil) / 100);
  return {
    intro: [T(`In einem Land werden im Mittel ${deutsch(P)} GW elektrische Leistung gebraucht. ${quelle} hat daran einen Anteil von ${deutsch(anteil)} %.`)],
    steps: [schritt(`Welche mittlere Leistung liefert ${quelle}?`, [zahlFeld(x, "GW", { label: "$P =$", relTolerance: 0.01, fehler: [{ wert: r3(P * anteil), frage: "Hast du die Prozentangabe durch 100 geteilt?" }] })], `Wie viel sind ${deutsch(anteil)} % von ${deutsch(P)} GW?`, `${deutsch(anteil)} % von ${deutsch(P)} GW: ${deutsch(P)} GW · ${deutsch(anteil / 100)} = ${deutsch(x)} GW`)],
    context: `versorgung 3 ${P} ${anteil} ${quelle}`,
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
    steps: [schritt("Ordne zu.", [k], "Was davon hat ein Nutzen für die Bewohner?", "Genutzt werden Strom und Wärme für Heizung und Warmwasser. Ungenutzt bleiben Abwärme über Schornstein und Gehäuse sowie Schall.")],
    context: `kwk 1 ${k.left.join("|")}`,
  };
};
const kwkS2: Werk = (rng) => {
  const zu = pick(rng, [100, 200, 500, 1000]);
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
  const bK = r3(s / etaK), bH = r3(w / etaH);
  const summe = r3(bK + bH);
  return {
    intro: [T(`Ein Blockheizkraftwerk erzeugt aus 100 kWh Erdgas ${deutsch(s)} kWh Strom und ${deutsch(w)} kWh Wärme. Getrennt erzeugt man den Strom in einem Kraftwerk mit ${deutsch(etaK * 100)} % Wirkungsgrad und die Wärme in einem Heizkessel mit ${deutsch(etaH * 100)} %.`)],
    steps: [
      schritt(`Wie viel Erdgas braucht das Kraftwerk für ${deutsch(s)} kWh Strom?`, [zahlFeld(bK, "kWh", { label: "$E =$", relTolerance: 0.02, fehler: [{ wert: r3(s * etaK), frage: "Das Kraftwerk braucht mehr Erdgas, als es Strom liefert. Musst du mit dem Wirkungsgrad malnehmen oder durch ihn teilen?" }] })], "Zugeführte Energie = genutzte Energie : Wirkungsgrad.", `E = ${deutsch(s)} kWh : ${deutsch(etaK)} = ${deutsch(bK)} kWh`),
      schritt(`Wie viel Erdgas braucht der Heizkessel für ${deutsch(w)} kWh Wärme?`, [zahlFeld(bH, "kWh", { label: "$E =$", relTolerance: 0.02 })], "Zugeführte Energie = genutzte Energie : Wirkungsgrad.", `E = ${deutsch(w)} kWh : ${deutsch(etaH)} = ${deutsch(bH)} kWh`),
      schritt("Wie viel Erdgas spart das Blockheizkraftwerk gegenüber der getrennten Erzeugung?", [zahlFeld(r3(summe - 100), "kWh", { label: "Ersparnis =", relTolerance: 0.03 })], "Vergleiche den Erdgasbedarf beider Lösungen.", `Getrennt: ${deutsch(bK)} kWh + ${deutsch(bH)} kWh = ${deutsch(summe)} kWh. Gespart werden ${deutsch(r3(summe - 100))} kWh.`),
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
  block3("kelvin-nullpunkt", [pool2(NULL_L1), pool2(NULL_L2), pool2(NULL_L3)]),
  block3("gesetz-amontons", [amontonsS1, amontonsS2, amontonsS3], WTR),
  block3("gesetz-boyle-mariotte", [boyleS1, boyleS2, boyleS3], WTR),
  block3("gesetz-gay-lussac", [gayS1, gayS2, gayS3], WTR),
  block3("gasgesetz-allgemein", [allgS1, allgS2, allgS3], WTR),
  block3("gasgesetz-diagramme", [diagrammS1, diagrammS2, diagrammS3]),
  block3("gas-ideal-real", [idealS1, pool2(IDEAL_L2), idealS3]),
  block3("gas-messreihe-treppenhaus", [treppeS1, treppeS2, treppeS3], WTR),
  block3("gasenergie-isobar", [isobarS1, isobarS2, isobarS3], WTR),
  block3("gasenergie-flaeche", [flaecheS1, flaecheS2, flaecheS3], WTR),
  block3("gasenergie-isotherm", [pool2(ISOTHERM_L1), isothermS2, isothermS3], WTR),
  block3("stirling-aufbau", [stirlingAufbauS1, stirlingAufbauS2, pool2(STIRLING_WIRKUNG)]),
  block3("stirling-kreisprozess", [stirlingKreisS1, stirlingKreisS2, pool2(STIRLING_KREIS_L3)]),
  block3("stirling-flaeche-energie", [flaecheStirlingS1, flaecheStirlingS2, flaecheStirlingS3], WTR),
  block3("stirling-bilanz", [stirlingBilanzS1, stirlingBilanzS2, stirlingBilanzS3], WTR),
  block3("kreisprozess-maschinen", [pool2(MASCHINEN_L1), pool2(MASCHINEN_L2), pool2(MASCHINEN_L3)]),
  block3("wirkungsgrad-max-berechnen", [etaMaxS1, etaMaxS2, etaMaxS3], WTR),
  block3("wirkungsgrad-grenze", [pool2(GRENZE_L1), grenzeS2, grenzeS3], WTR),
  block3("wirkungsgrad-real-ideal", [realS1, realS2, pool2(REAL_L3)], WTR),
  block3("perpetuum-mobile", [pool2(PERP_L1), pool2(PERP_L2), pool2(PERP_L3)]),
  block3("energieversorgung-heute", [versorgungS1, versorgungS2, versorgungS3], WTR),
  block3("kwk-bewerten", [kwkS1, kwkS2, kwkS3], WTR),
];
