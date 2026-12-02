// Physik Jahrgang 10, Kapitel 3 „Atom- und Kernphysik“ nach KATALOG-JG09-10.md (Abschnitte 3.1 bis 3.6).
// Fachlich: Kern etwa 10⁻¹⁴ m, Atom etwa 10⁻¹⁰ m; N = A − Z; α: A − 4, Z − 2; β⁻: Z + 1; γ: nur Energie; nach n Halbwertszeiten (1/2)ⁿ;
// A = Zerfälle je Sekunde (Bq); D = E/m (Gy), H = w · D (Sv) mit w = 20 für α, 1 für β und γ.
// Nicht aufgenommen: Lorentzkraft (Ablenkung im Magnetfeld nur qualitativ), Massendefekt quantitativ, Zerfallsgesetz mit e-Funktion.
// Hausregeln: Gründe als Denkfragen, nie „verloren“ oder „verbraucht“, jede Szene trägt ihre eigene richtige Antwort, Werte aus echten Nukliddaten.
import type { BlockDef, Content, Level, Rng } from "../types";
import { nuklidTex, tochter, zerfallGleichung, zerfallReihe, type Nuklid, type ZerfallArt } from "../physik/kernformate";
import { koerbe, type KorbKarte } from "./phy5-kit";
import { ordnen, zuordnen } from "../physik/formatkit";
import { block, deutsch, F, fragen, G, pick, rechne, sample, schritt, wahl, zahlFeld, type Frage, type Gen, type Hilfsmittel } from "./phy8-kit";

const WTR: Hilfsmittel = { 1: "none", 2: "wtr", 3: "wtr" };
type Werk = (rng: Rng) => Gen;

const WG = (text: string, grund: string) => ({ text, grund });
const T = (...parts: string[]): Content => ({ t: "text", parts });
const tab = (head: string[], rows: string[][]): Content => ({ t: "table", head: head.map((h) => [h]), rows: rows.map((r) => r.map((c) => [c])), rowHeads: false });
const r2 = (x: number) => Math.round(x * 100) / 100;
const r3 = (x: number) => Number(x.toPrecision(3));
const block3 = (id: string, werke: [Werk, Werk, Werk], tools?: Hilfsmittel): BlockDef => block(id, (level: Level, rng: Rng) => werke[level - 1]!(rng), tools);
const pool2 = (pool: readonly Frage[]): Werk => (rng) => fragen(pool, rng, 2);

const zweiSzenen = <S extends { s: string }>(vorrat: readonly S[], einzel: (rng: Rng, sz: S) => Gen, tag: string): Werk => (rng) => {
  const [a, b] = sample(rng, vorrat, 2) as [S, S];
  const ga = einzel(rng, a), gb = einzel(rng, b);
  const vorspann = (g: Gen) => (g.intro ?? []).map((c) => (c.t === "text" ? c.parts.filter((p): p is string => typeof p === "string").join(" ") : "")).join(" ").trim();
  const mit = (g: Gen) => g.steps.map((st, i) => (i === 0 ? { ...st, instruction: `${vorspann(g)} ${st.instruction}`.trim(), content: [...(g.intro ?? []).filter((c) => c.t !== "text"), ...st.content] } : st));
  return { intro: [], steps: [...mit(ga), ...mit(gb)], context: `${tag} ${ga.context ?? a.s}|${gb.context ?? b.s}` };
};
interface Wahlszene<K extends string> { s: string; r: K; w?: string }
const optionenSzene = <K extends string>(frage: string, texte: Record<K, string>, gruende: Record<K, string>, hint: string, erklaerung: (sz: Wahlszene<K>) => string) =>
  (rng: Rng, sz: Wahlszene<K>): Gen => ({
    intro: [T(sz.s)],
    steps: [schritt(frage, [wahl(rng, texte[sz.r], (Object.keys(texte) as K[]).filter((k) => k !== sz.r).map((k) => WG(texte[k], gruende[k])))], hint, erklaerung(sz))],
    context: `${frage.slice(0, 16)} ${sz.s}`,
  });
interface Karte extends KorbKarte { f?: string }
const K = (text: string, korb: number, f?: string): Karte => ({ text, korb, ...(f ? { f } : {}) });
const korbAufgabe = (namen: string[], karten: readonly Karte[], n: number, intro: string, hint: string, erklaerung: string, tag: string): Werk => (rng) => {
  const fehler = Object.fromEntries(karten.filter((k) => k.f).map((k) => [k.text, k.f!]));
  const m = koerbe(rng, namen, karten, n, fehler);
  return { intro: [T(intro)], steps: [schritt("Ziehe jede Karte in die passende Kategorie.", [m], hint, erklaerung, { keyInstruction: "Ziehe jede Karte in den passenden Korb." })], context: `${tag} ${m.left.join("|")}` };
};
const paarAufgabe = (vorrat: readonly { links: string; rechts: string }[], intro: string, hint: string, schluss: string, tag: string, n = 4): Werk => (rng) => {
  const paare = sample(rng, vorrat, n);
  return {
    intro: [T(intro)],
    steps: [schritt("Ordne jede Karte links der passenden Karte rechts zu.", [zuordnen(rng, paare)], hint, `${paare.map((p) => `${p.links}: ${p.rechts}`).join("\n")}\n${schluss}`)],
    context: `${tag} ${paare.map((p) => p.links).join("|")}`,
  };
};
const reiheAufgabe = (liste: readonly string[], intro: string, richtung: string, hint: string, schluss: string, tag: string, n = 4, nachfrage: readonly Frage[] = []): Werk => (rng) => {
  const idx = sample(rng, liste.map((_, i) => i), Math.min(n, liste.length)).sort((a, b) => a - b);
  const teil = idx.map((i) => liste[i]!);
  const extra = nachfrage.length ? fragen(nachfrage, rng, 1) : null;
  return {
    intro: [T(intro)],
    steps: [schritt("Bringe die Karten in die richtige Reihenfolge.", [ordnen(rng, teil, richtung)], hint, `${teil.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n${schluss}`), ...(extra?.steps ?? [])],
    context: `${tag} ${idx.join("")} ${extra?.context ?? ""}`,
  };
};

/** Nukliddaten (gerundete Werte der Nuklidkarte) */
type Art = "stabil" | "alpha" | "beta-" | "beta+";
interface Nd { A: number; Z: number; name: string; art: Art; T?: string }
const ND: Nd[] = [
  { A: 1, Z: 1, name: "Wasserstoff-1", art: "stabil" }, { A: 2, Z: 1, name: "Wasserstoff-2", art: "stabil" }, { A: 3, Z: 1, name: "Wasserstoff-3", art: "beta-", T: "12,3 a" },
  { A: 4, Z: 2, name: "Helium-4", art: "stabil" }, { A: 12, Z: 6, name: "Kohlenstoff-12", art: "stabil" }, { A: 13, Z: 6, name: "Kohlenstoff-13", art: "stabil" },
  { A: 14, Z: 6, name: "Kohlenstoff-14", art: "beta-", T: "5730 a" }, { A: 14, Z: 7, name: "Stickstoff-14", art: "stabil" }, { A: 16, Z: 8, name: "Sauerstoff-16", art: "stabil" },
  { A: 18, Z: 9, name: "Fluor-18", art: "beta+", T: "110 min" }, { A: 22, Z: 11, name: "Natrium-22", art: "beta+", T: "2,6 a" }, { A: 23, Z: 11, name: "Natrium-23", art: "stabil" },
  { A: 24, Z: 11, name: "Natrium-24", art: "beta-", T: "15 h" }, { A: 39, Z: 19, name: "Kalium-39", art: "stabil" }, { A: 40, Z: 19, name: "Kalium-40", art: "beta-", T: "1,3 Mrd. a" },
  { A: 59, Z: 27, name: "Cobalt-59", art: "stabil" }, { A: 60, Z: 27, name: "Cobalt-60", art: "beta-", T: "5,3 a" }, { A: 88, Z: 38, name: "Strontium-88", art: "stabil" },
  { A: 90, Z: 38, name: "Strontium-90", art: "beta-", T: "28,8 a" }, { A: 127, Z: 53, name: "Iod-127", art: "stabil" }, { A: 131, Z: 53, name: "Iod-131", art: "beta-", T: "8,0 d" },
  { A: 133, Z: 55, name: "Caesium-133", art: "stabil" }, { A: 137, Z: 55, name: "Caesium-137", art: "beta-", T: "30,2 a" }, { A: 206, Z: 82, name: "Blei-206", art: "stabil" },
  { A: 210, Z: 84, name: "Polonium-210", art: "alpha", T: "138 d" }, { A: 222, Z: 86, name: "Radon-222", art: "alpha", T: "3,8 d" }, { A: 226, Z: 88, name: "Radium-226", art: "alpha", T: "1600 a" },
  { A: 235, Z: 92, name: "Uran-235", art: "alpha", T: "700 Mio. a" }, { A: 238, Z: 92, name: "Uran-238", art: "alpha", T: "4,5 Mrd. a" }, { A: 239, Z: 94, name: "Plutonium-239", art: "alpha", T: "24 100 a" },
];
const ntex = (n: Nuklid) => `$${nuklidTex(n)}$`;
const ART_TEXT: Record<Art, string> = { stabil: "stabil", alpha: "α-Strahler", "beta-": "β⁻-Strahler", "beta+": "β⁺-Strahler" };

// ---------------------------------------------------------------------------
// 3.1 Der Aufbau des Atoms

const KERN_HUELLE: Karte[] = [
  K("Proton", 0, "Wo sitzen die positiv geladenen Teilchen?"), K("Neutron", 0, "Wo sitzen die ungeladenen Teilchen?"), K("fast die gesamte Masse des Atoms", 0, "Wo sitzen die schweren Teilchen?"),
  K("positive Ladung des Atoms", 0, "Welcher Teil des Atoms ist positiv geladen?"), K("Nukleonen", 0, "Nukleonen heißen auch Kernbausteine. Wo sind sie?"),
  K("Elektron", 1, "Wo bewegen sich die leichten, negativ geladenen Teilchen?"), K("fast der gesamte Raum des Atoms", 1, "Der Kern ist winzig. Was füllt den Rest des Atoms?"),
  K("negative Ladung des Atoms", 1, "Welcher Teil des Atoms ist negativ geladen?"), K("Teilchen, die bei der Ionisation entfernt werden", 1, "Welche Teilchen sind am leichtesten aus dem Atom zu lösen?"),
];
const atomS1 = korbAufgabe(["Kern", "Hülle"], KERN_HUELLE, 6, "Gehört es zum Atomkern oder zur Atomhülle?", "Im Kern sitzen die schweren Teilchen, in der Hülle die leichten Elektronen.",
  "Der Kern besteht aus Protonen und Neutronen und enthält fast die ganze Masse. Die Hülle aus Elektronen füllt fast den ganzen Raum.", "atom 1");
const atomS2: Werk = (rng) => {
  const ka = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5]);
  const kk = pick(rng, [1, 1.5, 2, 2.5, 3, 4, 5]);
  const f = r3((ka * 1e-10) / (kk * 1e-14));
  const feld = (x: number) => (x === 1 ? "" : `${deutsch(x)} · `);
  return {
    intro: [T(`Ein Atom hat einen Durchmesser von $${feld(ka)}10^{-10}$ m, sein Kern einen Durchmesser von $${feld(kk)}10^{-14}$ m.`.replace("$ · 10", "$10"))],
    steps: [
      schritt("Wie viel mal so groß ist der Durchmesser des Atoms wie der des Kerns?", [zahlFeld(f, "", { label: "Faktor =", relTolerance: 0.01, fehler: [{ wert: r3(f / 10000 * 1e-4), frage: "Teile die Zehnerpotenzen: 10⁻¹⁰ : 10⁻¹⁴. Welche Hochzahl ergibt das?" }, { wert: r3(ka / kk), frage: "Hast du die Zehnerpotenzen mitgerechnet? 10⁻¹⁰ : 10⁻¹⁴ ergibt 10⁴." }] })],
        "Teile die Zahlen vor den Zehnerpotenzen und teile die Zehnerpotenzen getrennt: 10⁻¹⁰ : 10⁻¹⁴ = 10⁴.", `${deutsch(ka)} : ${deutsch(kk)} · 10⁴ ≈ ${deutsch(f)}`),
      schritt("Was folgt daraus für den Aufbau des Atoms?", [wahl(rng, "Das Atom ist fast leer.", [
        WG("Der Kern füllt das Atom fast ganz aus.", `Der Kern ist ${deutsch(f)}-mal kleiner als das Atom. Wie viel Platz bleibt dann?`),
        WG("Kern und Hülle sind etwa gleich groß.", "Vergleiche die beiden Durchmesser. Sind sie ähnlich?"),
      ])], "Wie viel Platz nimmt der Kern im Atom ein?", "Der Kern ist winzig im Vergleich zum Atom. Das Atom besteht fast nur aus leerem Raum, in dem sich die Elektronen bewegen."),
    ],
    context: `atom 2 ${ka} ${kk}`,
  };
};
const MODELLE = [
  { s: "einer Erbse mit 5 mm Durchmesser", kern: 0.005 }, { s: "einem Tennisball mit 6,5 cm Durchmesser", kern: 0.065 }, { s: "einer Murmel mit 1 cm Durchmesser", kern: 0.01 },
  { s: "einem Fußball mit 22 cm Durchmesser", kern: 0.22 }, { s: "einem Stecknadelkopf mit 1 mm Durchmesser", kern: 0.001 }, { s: "einem Kirschkern mit 8 mm Durchmesser", kern: 0.008 },
] as const;
const atomS3: Werk = (rng) => {
  const m = pick(rng, MODELLE);
  const fak = pick(rng, [10000, 20000, 50000, 100000]);
  const atom = m.kern * fak;
  const o = (x: number) => (x >= 1000 ? `${deutsch(r3(x / 1000))} km` : x >= 1 ? `${deutsch(r3(x))} m` : `${deutsch(r3(x * 100))} cm`);
  const vergleich = atom < 15 ? "ein Klassenzimmer" : atom < 120 ? "ein Fußballfeld" : atom < 1500 ? "ein ganzer Stadtteil" : "eine ganze Stadt";
  const falsch = ["ein Klassenzimmer", "ein Fußballfeld", "ein ganzer Stadtteil", "eine ganze Stadt"].filter((x) => x !== vergleich);
  return {
    intro: [T(`In einem Modell wird der Atomkern zu ${m.s} vergrößert. Das Atom ist ${deutsch(fak)}-mal so groß wie der Kern.`)],
    steps: [
      schritt("Wie groß wäre das Atom im Modell?", [zahlFeld(r3(atom), "m", { label: "Durchmesser =", relTolerance: 0.02, fehler: [{ wert: r3(m.kern / fak), frage: "Das Atom ist größer als der Kern. Musst du dann teilen?" }] })],
        "Multipliziere den Durchmesser des Kerns mit dem Faktor.", `${o(m.kern)} · ${deutsch(fak)} = ${o(atom)}`),
      schritt("Welcher Vergleich passt zur Größe des Atoms im Modell?", [wahl(rng, vergleich, falsch.map((x) => WG(x, `Vergleiche mit deinem Ergebnis von ${o(atom)}. Passt die Größe?`)))],
        "Wie groß ist ein Klassenzimmer, ein Fußballfeld, eine Stadt?", `${o(atom)} entspricht etwa der Größe von ${vergleich.replace(/^ein /, "einem ").replace(/^eine /, "einer ").replace("ganzer", "ganzen").replace("ganze", "ganzen")}.`),
    ],
    context: `atom 3 ${m.s} ${fak}`,
  };
};

const TEILCHEN_LADUNG = [
  { links: "Proton", rechts: "positiv geladen, im Kern" }, { links: "Neutron", rechts: "ungeladen, im Kern" }, { links: "Elektron", rechts: "negativ geladen, in der Hülle" },
  { links: "Atomkern", rechts: "positiv geladen, winzig und schwer" }, { links: "neutrales Atom", rechts: "gleich viele Protonen wie Elektronen" },
  { links: "positives Ion", rechts: "weniger Elektronen als Protonen" }, { links: "negatives Ion", rechts: "mehr Elektronen als Protonen" },
];
const bausteinS1 = paarAufgabe(TEILCHEN_LADUNG, "Ordne jedem Teilchen seine Ladung und seinen Ort zu.", "Welche Teilchen sind geladen, welche nicht? Wo sitzen sie?", "Protonen und Neutronen bilden den Kern, Elektronen die Hülle.", "baustein 1");
const bausteinS2: Werk = (rng) => {
  const n = pick(rng, ND.filter((x) => x.A > 4));
  const N = n.A - n.Z;
  const el = n.name.split("-")[0]!;
  return {
    intro: [T(`Ein Atom ${el} hat die Massenzahl ${n.A} und die Ordnungszahl ${n.Z}.`)],
    steps: [
      schritt("Wie viele Protonen, Neutronen und Elektronen hat das neutrale Atom?", [
        zahlFeld(n.Z, "", { label: "Protonen:", tolerance: 0, fehler: [{ wert: n.A, frage: "Die Massenzahl zählt Protonen und Neutronen zusammen. Welche Zahl gibt nur die Protonen an?" }] }),
        zahlFeld(N, "", { label: "Neutronen:", tolerance: 0, fehler: [{ wert: n.A, frage: "Die Massenzahl enthält auch die Protonen. Was musst du abziehen?" }, { wert: n.A + n.Z, frage: "Die Neutronen sind ein Teil der Massenzahl. Musst du addieren oder subtrahieren?" }] }),
        zahlFeld(n.Z, "", { label: "Elektronen:", tolerance: 0, fehler: [{ wert: N, frage: "Ein neutrales Atom hat gleich viele negative wie positive Ladungen. Welche Teilchen sind positiv?" }] }),
      ], "Die Ordnungszahl Z ist die Zahl der Protonen. Die Massenzahl A zählt Protonen und Neutronen.", `Protonen: Z = ${n.Z}\nNeutronen: N = A − Z = ${n.A} − ${n.Z} = ${N}\nElektronen: so viele wie Protonen, also ${n.Z}`),
    ],
    context: `baustein 2 ${n.name}`,
  };
};
const bausteinS3: Werk = (rng) => {
  const schritte = [0, 1].map(() => {
    const n = pick(rng, ND.filter((x) => x.Z > 2));
    const d = pick(rng, [0, 0, 1, 2, -1, -2]);
    const e = n.Z - d;
    const el = n.name.split("-")[0]!;
    const texte: Record<string, string> = { neutral: "Es ist ein neutrales Atom.", pos: `Es ist ein positives Ion.`, neg: `Es ist ein negatives Ion.` };
    const k = d === 0 ? "neutral" : d > 0 ? "pos" : "neg";
    const gruende: Record<string, string> = { neutral: "Sind wirklich gleich viele positive und negative Ladungen vorhanden?", pos: "Ein positives Ion hat weniger Elektronen als Protonen. Ist das hier so?", neg: "Ein negatives Ion hat mehr Elektronen als Protonen. Ist das hier so?" };
    return schritt(`Ein Teilchen ${el} hat ${n.Z} Protonen, ${n.A - n.Z} Neutronen und ${e} Elektronen. Was ist es?`, [wahl(rng, texte[k]!, Object.keys(texte).filter((x) => x !== k).map((x) => WG(texte[x]!, gruende[x]!)))],
      "Vergleiche die Zahl der Protonen mit der Zahl der Elektronen. Die Neutronen sind ungeladen.", d === 0 ? `${n.Z} Protonen und ${e} Elektronen: Die Ladungen gleichen sich aus.` : `${n.Z} Protonen und ${e} Elektronen: ${d > 0 ? `${d} positive Ladung${d > 1 ? "en" : ""} bleibt` : `${-d} negative Ladung${d < -1 ? "en" : ""} bleibt`} übrig.`.replace("Ladungen bleibt", "Ladungen bleiben"));
  });
  return { intro: [], steps: schritte, context: `baustein 3 ${schritte.map((s) => s.instruction.slice(12, 70)).join("|")}` };
};

const ionS1: Werk = (rng) => {
  const schritte = [0, 1].map(() => {
    const n = pick(rng, ND.filter((x) => x.Z > 2 && x.art === "stabil"));
    const d = pick(rng, [1, 2, 3, -1, -2]);
    const e = n.Z - d;
    const el = n.name.split("-")[0]!;
    return schritt(`Ein Teilchen ${el} hat ${n.Z} Protonen und ${e} Elektronen. Welche Ladung hat es, in Elementarladungen?`, [zahlFeld(d, "", { label: "Ladung =", tolerance: 0, fehler: [{ wert: -d, frage: "Protonen sind positiv, Elektronen negativ. Welche Sorte ist in der Überzahl?" }, { wert: n.Z, frage: "Auch die Elektronen tragen Ladung. Was bleibt übrig, wenn du sie abziehst?" }] })],
      "Ladung = Zahl der Protonen − Zahl der Elektronen. Ein Minuszeichen bedeutet negativ.", `${n.Z} − ${e} = ${d > 0 ? `+${d}` : `−${-d}`}`);
  });
  return { intro: [], steps: schritte, context: `ion 1 ${schritte.map((s) => s.instruction.slice(14, 70)).join("|")}` };
};
type Ion = "pos" | "neg" | "neutral";
const ION_SZENEN: Wahlszene<Ion>[] = [
  { s: "Ein Natrium-Atom gibt ein Elektron ab.", r: "pos" }, { s: "Ein Chlor-Atom nimmt ein Elektron auf.", r: "neg" },
  { s: "Ein Magnesium-Atom gibt zwei Elektronen ab.", r: "pos" }, { s: "Ein Sauerstoff-Atom nimmt zwei Elektronen auf.", r: "neg" },
  { s: "α-Strahlung schlägt aus einem Stickstoff-Atom der Luft ein Elektron heraus.", r: "pos" },
  { s: "Ein Atom gibt kein Elektron ab und nimmt keines auf, es wird nur schneller.", r: "neutral" },
  { s: "Ein Fluor-Atom fängt ein freies Elektron ein.", r: "neg" }, { s: "Aus einem glühenden Draht tritt ein Elektron aus. Betrachte das Atom, das zurückbleibt.", r: "pos" },
  { s: "Ein Argon-Atom wird erwärmt, ohne dass ein Elektron austritt.", r: "neutral" },
];
const ionS2 = zweiSzenen(ION_SZENEN, optionenSzene<Ion>("Was entsteht?",
  { pos: "ein positives Ion", neg: "ein negatives Ion", neutral: "ein neutrales Atom" },
  { pos: "Fehlen dem Teilchen danach Elektronen?", neg: "Hat das Teilchen danach zusätzliche Elektronen?", neutral: "Ändert sich hier die Zahl der Elektronen?" },
  "Ändert sich die Zahl der Elektronen? Fehlen Elektronen, überwiegen die positiven Protonen.",
  (sz) => (sz.r === "neutral" ? "Die Zahl der Elektronen bleibt gleich, das Atom bleibt neutral." : sz.r === "pos" ? "Es fehlen Elektronen, die Protonen überwiegen: ein positives Ion." : "Es sind zusätzliche Elektronen da: ein negatives Ion.")), "ion 2");
const ION_POOL: Frage[] = [
  { frage: "Was bedeutet es, dass eine Strahlung „ionisierend“ ist?", richtig: "Sie schlägt Elektronen aus Atomen.", falsch: [WG("Sie kann Atomkerne in zwei Teile spalten.", "Dafür braucht man meist Neutronen. Was macht ionisierende Strahlung mit der Hülle?"), WG("Sie macht Stoffe radioaktiv.", "Ein bestrahlter Stoff wird dadurch meist nicht selbst radioaktiv. Was geschieht mit seinen Atomen?")], hint: "Ein Ion ist ein geladenes Atom. Wie wird ein Atom geladen?", erklaerung: "Ionisierende Strahlung hat genug Energie, um Elektronen aus Atomen herauszuschlagen. Die Atome werden zu Ionen." },
  { frage: "Ein Metalldraht wird so stark erhitzt, dass er glüht. Was geschieht an seiner Oberfläche?", richtig: "Elektronen treten aus dem Metall aus.", falsch: [WG("Protonen treten aus dem Metall aus.", "Protonen sitzen fest im Kern. Welche Teilchen sind leicht beweglich?"), WG("Neutronen werden frei.", "Neutronen sitzen im Kern. Reicht die Wärme, um den Kern zu verändern?")], hint: "Welche Teilchen im Metall sind frei beweglich und können bei hoher Energie austreten?", erklaerung: "Beim glühelektrischen Effekt bekommen Elektronen im heißen Metall so viel Energie, dass sie austreten." },
  { frage: "Warum entlädt sich ein geladenes Elektroskop, wenn ein radioaktiver Stoff in der Nähe ist?", richtig: "Die Strahlung macht die Luft leitend.", falsch: [WG("Die Strahlung zieht die Ladung magnetisch ab.", "Die Strahlung erzeugt in der Luft geladene Teilchen. Was können diese tun?"), WG("Der Stoff ist selbst geladen.", "Auch ein ungeladener radioaktiver Stoff entlädt das Elektroskop. Was macht die Strahlung mit der Luft?")], hint: "Was entsteht in der Luft, wenn Elektronen aus Atomen geschlagen werden?", erklaerung: "Die Strahlung erzeugt in der Luft Ionen und freie Elektronen. Die Luft leitet, die Ladung fließt ab." },
  { frage: "Wodurch unterscheidet sich ein Natrium-Ion von einem Natrium-Atom?", richtig: "durch die Zahl der Elektronen", falsch: [WG("durch die Zahl der Protonen", "Mit anderer Protonenzahl wäre es ein anderes Element. Was ändert sich beim Ion?"), WG("durch die Zahl der Neutronen", "Andere Neutronenzahl ergibt ein anderes Isotop. Was ändert sich beim Ion?")], hint: "Ein Ion bleibt dasselbe Element.", erklaerung: "Ion und Atom haben gleich viele Protonen und Neutronen. Sie unterscheiden sich nur in der Zahl der Elektronen." },
  { frage: "Warum ist ionisierende Strahlung für Lebewesen gefährlich?", richtig: "Sie kann Moleküle in Zellen schädigen.", falsch: [WG("Sie macht Lebewesen radioaktiv.", "Die Strahlung wirkt auf die Moleküle in den Zellen. Was geschieht mit ihnen?"), WG("Sie erwärmt den Körper sehr stark.", "Die Energie reicht meist nicht für eine spürbare Erwärmung. Was macht sie stattdessen in den Zellen?")], hint: "Was passiert mit einem Molekül, wenn Elektronen herausgeschlagen werden?", erklaerung: "Werden Elektronen aus Molekülen geschlagen, können chemische Bindungen brechen. So können zum Beispiel Erbanlagen geschädigt werden." },
  { frage: "In einer Glühkathode werden Elektronen frei. Wozu braucht man dort die hohe Temperatur?", richtig: "Die Elektronen brauchen Energie zum Austreten.", falsch: [WG("Die Atomkerne des Metalls müssen zerfallen.", "Die Kerne bleiben unverändert. Was brauchen die Elektronen, um das Metall zu verlassen?"), WG("Das Metall soll schmelzen.", "Das Metall bleibt fest. Was brauchen die Elektronen?")], hint: "Was gibt die Wärme den Elektronen?", erklaerung: "Die Wärme gibt den Elektronen Energie. Erst mit genug Energie können sie das Metall verlassen." },
];
const ionS3 = pool2(ION_POOL);

// ---------------------------------------------------------------------------
// 3.2 Der Atomkern hat eine Struktur

const nuklidS1: Werk = (rng) => {
  const [a, b] = sample(rng, ND, 2) as [Nd, Nd];
  const schritt1 = (n: Nd) => schritt(`Lies am Symbol ${ntex(n)} ab: Wie groß sind Massenzahl und Ordnungszahl?`, [
    zahlFeld(n.A, "", { label: "$A =$", tolerance: 0, fehler: [{ wert: n.Z, frage: "Die Ordnungszahl steht unten. Welche Zahl steht oben?" }] }),
    zahlFeld(n.Z, "", { label: "$Z =$", tolerance: 0, fehler: [{ wert: n.A, frage: "Die Massenzahl steht oben. Welche Zahl steht unten?" }] }),
  ], "Oben links steht die Massenzahl, unten links die Ordnungszahl.", `A = ${n.A}, Z = ${n.Z}`);
  return { intro: [], steps: [schritt1(a), schritt1(b)], context: `nuklid 1 ${a.name} ${b.name}` };
};
const nuklidS2: Werk = (rng) => {
  const [a, b] = sample(rng, ND.filter((x) => x.A > 3), 2) as [Nd, Nd];
  const s = (n: Nd) => schritt(`Wie viele Neutronen hat der Kern ${ntex(n)}?`, [zahlFeld(n.A - n.Z, "", { label: "$N =$", tolerance: 0, fehler: [{ wert: n.A + n.Z, frage: "Die Massenzahl enthält Protonen und Neutronen. Musst du addieren oder abziehen?" }, { wert: n.A, frage: "Die Massenzahl zählt auch die Protonen mit. Was musst du abziehen?" }] })],
    "N = A − Z", `N = ${n.A} − ${n.Z} = ${n.A - n.Z}`);
  return { intro: [], steps: [s(a), s(b)], context: `nuklid 2 ${a.name} ${b.name}` };
};
const nuklidS3: Werk = (rng) => {
  const n = pick(rng, ND.filter((x) => x.A > 3));
  const N = n.A - n.Z;
  const opt = (A: number, Z: number) => `$${nuklidTex({ A, Z })}$`;
  const falsch = [
    WG(opt(N, n.Z), "Oben steht die Zahl aller Nukleonen, nicht nur die der Neutronen. Wie viele Nukleonen sind es?"),
    WG(opt(n.A, n.Z < 94 ? n.Z + 1 : n.Z - 1), "Unten steht die Zahl der Protonen. Wie viele Protonen hat der Kern?"),
  ];
  return {
    intro: [T(`Ein Kern besteht aus ${n.Z} Protonen und ${N} Neutronen.`)],
    steps: [
      schritt("Wie groß ist die Massenzahl?", [zahlFeld(n.A, "", { label: "$A =$", tolerance: 0, fehler: [{ wert: N, frage: "Die Massenzahl zählt alle Nukleonen. Gehören die Protonen nicht auch dazu?" }] })], "Die Massenzahl ist die Zahl aller Nukleonen.", `A = ${n.Z} + ${N} = ${n.A}`),
      schritt("Welches Symbol gehört zu dem Kern?", [wahl(rng, opt(n.A, n.Z), falsch)], "Das Element folgt aus der Protonenzahl. Oben steht A, unten Z.", `Mit ${n.Z} Protonen ist es ${n.name.split("-")[0]}: ${ntex(n)}`),
    ],
    context: `nuklid 3 ${n.name}`,
  };
};

const ISO_GRUPPEN = [
  { el: "Wasserstoff", Z: 1, A: [1, 2, 3] }, { el: "Kohlenstoff", Z: 6, A: [12, 13, 14] }, { el: "Natrium", Z: 11, A: [22, 23, 24] },
  { el: "Kalium", Z: 19, A: [39, 40, 41] }, { el: "Uran", Z: 92, A: [234, 235, 238] }, { el: "Caesium", Z: 55, A: [133, 134, 137] },
  { el: "Iod", Z: 53, A: [125, 127, 131] }, { el: "Cobalt", Z: 27, A: [57, 59, 60] },
] as const;
const isoS1: Werk = (rng) => {
  const schritte = [0, 1].map(() => {
    const g = pick(rng, ISO_GRUPPEN);
    const [a1, a2] = sample(rng, [...g.A], 2) as [number, number];
    const art = pick(rng, ["iso", "nachbar", "gleichA"] as const);
    const p = { A: a1, Z: g.Z };
    const q = art === "iso" ? { A: a2, Z: g.Z } : art === "nachbar" ? { A: a2, Z: g.Z + 1 } : { A: a1, Z: g.Z + 1 };
    const texte: Record<string, string> = { iso: "Isotope desselben Elements", nachbar: "Kerne von zwei verschiedenen Elementen", gleichA: "gleiche Massenzahl, verschiedene Elemente" };
    const k = art;
    const gruende: Record<string, string> = { iso: "Isotope haben dieselbe Ordnungszahl. Ist das hier so?", nachbar: "Haben beide Kerne wirklich verschiedene Ordnungszahlen?", gleichA: "Stimmen hier die Massenzahlen wirklich überein?" };
    return schritt(`Vergleiche ${ntex(p)} und ${ntex(q)}. Was sind diese beiden Kerne?`, [wahl(rng, texte[k]!, Object.keys(texte).filter((x) => x !== k).map((x) => WG(texte[x]!, gruende[x]!)))],
      "Vergleiche zuerst die Ordnungszahlen unten, dann die Massenzahlen oben.", art === "iso" ? `Gleiche Ordnungszahl ${g.Z}, verschiedene Massenzahl: Isotope von ${g.el}.` : art === "nachbar" ? "Die Ordnungszahlen sind verschieden: verschiedene Elemente." : "Gleiche Massenzahl, aber verschiedene Ordnungszahlen: verschiedene Elemente.");
  });
  return { intro: [], steps: schritte, context: `iso 1 ${schritte.map((s) => s.instruction.slice(10, 70)).join("|")}` };
};
const isoS2: Werk = (rng) => {
  const g = pick(rng, ISO_GRUPPEN);
  const kerne = g.A.map((A) => ({ A, Z: g.Z }));
  const liste = [...kerne].sort((a, b) => a.A - b.A).map((k) => `${g.el}-${k.A} mit ${k.A - k.Z} Neutronen`);
  const ord = ordnen(rng, liste, "nach der Neutronenzahl, die kleinste zuerst");
  return {
    intro: [T(`Die drei Kerne ${kerne.map((k) => ntex(k)).join(", ")} sind Isotope von ${g.el}.`)],
    steps: [
      schritt("Ordne die Isotope nach der Zahl ihrer Neutronen.", [ord], "Berechne für jedes Isotop N = A − Z.", liste.join("\n")),
      schritt("Was haben alle drei Isotope gemeinsam?", [wahl(rng, `${g.Z} Protonen`, [WG(`${g.A[0]} Nukleonen`, "Die Massenzahlen sind verschieden. Was ist bei allen gleich?"), WG(`${g.A[0] - g.Z} Neutronen`, "Die Neutronenzahlen sind verschieden. Was ist bei allen gleich?")])],
        "Was bestimmt, welches Element ein Kern ist?", `Alle Isotope von ${g.el} haben ${g.Z} Protonen. Sie unterscheiden sich in der Zahl der Neutronen.`),
      ((A: number) => schritt(`Wie viele Elektronen hat ein neutrales Atom ${g.el}-${A}?`, [zahlFeld(g.Z, "", { label: "Elektronen:", tolerance: 0, fehler: [{ wert: A - g.Z, frage: "Das ist die Zahl der Neutronen. Wie viele Elektronen gleichen die Protonen aus?" }, { wert: A, frage: "Die Massenzahl zählt die Nukleonen im Kern. Wie viele Elektronen braucht ein neutrales Atom?" }] })],
        "Ein neutrales Atom hat so viele Elektronen wie Protonen.", `${g.el} hat ${g.Z} Protonen, also ${g.Z} Elektronen. Die Neutronenzahl spielt dafür keine Rolle.`))(pick(rng, [...g.A])),
    ],
    context: `iso 2 ${g.el} ${ord.items.join("")}`,
  };
};
const isoS3: Werk = (rng) => {
  const kandidaten = ND.filter((x) => ND.some((y) => y.Z === x.Z && y.A !== x.A));
  const [a, b] = sample(rng, kandidaten, 2) as [Nd, Nd];
  const texte: Record<Art, string> = { stabil: "stabil", alpha: "radioaktiv, α-Strahler", "beta-": "radioaktiv, β⁻-Strahler", "beta+": "radioaktiv, β⁺-Strahler" };
  const s = (n: Nd) => schritt(`Ist ${n.name} stabil oder radioaktiv?`, [wahl(rng, texte[n.art], sample(rng, (Object.keys(texte) as Art[]).filter((x) => x !== n.art), 2).map((x) => WG(texte[x], `Suche ${n.name} in der Tabelle. Was steht in der Spalte für die Zerfallsart?`)))],
    "Suche das Isotop in der Tabelle.", `${n.name}: ${n.art === "stabil" ? "stabil" : ART_TEXT[n.art]}${n.T ? `, Halbwertszeit ${n.T}` : ""}.`);
  const zeilen = ND.filter((x) => x.Z === a.Z || x.Z === b.Z).map((x) => [x.name, ntex(x), ART_TEXT[x.art], x.T ?? "keine"]);
  return { intro: [T("Ausschnitt aus der Nuklidkarte:"), tab(["Isotop", "Symbol", "Zerfallsart", "Halbwertszeit"], zeilen)], steps: [s(a), s(b)], context: `iso 3 ${a.name} ${b.name}` };
};

const KERNKRAFT_KARTEN: Karte[] = [
  K("Die Kernkraft hält Protonen und Neutronen zusammen.", 0, "Was hält den Kern trotz der Abstoßung der Protonen zusammen?"),
  K("Die Kernkraft wirkt nur über sehr kurze Abstände.", 0, "Reicht die Kernkraft über das ganze Atom oder nur zum Nachbarn im Kern?"),
  K("Protonen stoßen sich elektrisch ab.", 0, "Welche Ladung haben Protonen? Was tun gleiche Ladungen?"),
  K("Die Kernkraft wirkt auch zwischen Neutronen.", 0, "Wirkt die Kernkraft nur zwischen geladenen Teilchen?"),
  K("Auf kurze Abstände ist die Kernkraft stärker als die elektrische Abstoßung.", 0, "Warum fliegt der Kern sonst nicht auseinander?"),
  K("Die Kernkraft wirkt nur zwischen Protonen.", 1, "Auch Neutronen werden im Kern festgehalten. Wodurch?"),
  K("Die Kernkraft reicht bis zu den Elektronen der Hülle.", 1, "Die Kernkraft hat eine sehr kurze Reichweite. Reicht sie bis zur Hülle?"),
  K("Neutronen stoßen sich elektrisch ab.", 1, "Neutronen sind ungeladen. Können sie sich elektrisch abstoßen?"),
  K("Die Kernkraft ist eine Form der Gewichtskraft.", 1, "Die Gewichtskraft wäre viel zu schwach. Was für eine Kraft ist die Kernkraft?"),
];
const kraftS1 = korbAufgabe(["richtig", "falsch"], KERNKRAFT_KARTEN, 6, "Stimmt die Aussage über den Atomkern?", "Die Kernkraft zieht alle Nukleonen an, aber nur auf sehr kurze Abstände. Die Protonen stoßen sich elektrisch ab.",
  "Die Kernkraft zieht Protonen und Neutronen an, wirkt aber nur auf sehr kurze Abstände. Dort ist sie stärker als die elektrische Abstoßung der Protonen.", "kraft 1");
type Kraft = "kern" | "elektrisch" | "beide";
const KRAFT_SZENEN: Wahlszene<Kraft>[] = [
  { s: "Zwei Protonen liegen im Kern direkt nebeneinander.", r: "kern" }, { s: "Zwei Protonen sind so weit voneinander entfernt wie zwei Atome im Kristall.", r: "elektrisch" },
  { s: "Ein Proton und ein Neutron liegen im Kern direkt nebeneinander.", r: "kern" }, { s: "Zwei Protonen liegen an entgegengesetzten Seiten eines großen Urankerns.", r: "elektrisch" },
  { s: "Ein Neutron und ein Neutron liegen im Kern direkt nebeneinander.", r: "kern" }, { s: "Ein Proton fliegt in großem Abstand an einem Atomkern vorbei.", r: "elektrisch" },
  { s: "Ein α-Teilchen ist noch weit von einem Goldkern entfernt.", r: "elektrisch" },
];
const kraftS2 = zweiSzenen(KRAFT_SZENEN, optionenSzene<Kraft>("Welche Kraft überwiegt zwischen den Teilchen?",
  { kern: "die anziehende Kernkraft", elektrisch: "die elektrische Abstoßung", beide: "beide sind genau gleich stark" },
  { kern: "Die Kernkraft wirkt nur über sehr kurze Abstände. Sind die Teilchen hier so nah beieinander?", elektrisch: "Die elektrische Kraft wirkt nur zwischen geladenen Teilchen und reicht weit. Ist hier mehr als ein Teilchen geladen, und sind sie weit entfernt?", beide: "Kernkraft und elektrische Kraft hängen ganz verschieden vom Abstand ab. Wären sie dann zufällig genau gleich?" },
  "Wie groß ist der Abstand? Die Kernkraft wirkt nur zwischen direkten Nachbarn im Kern.",
  (sz) => (sz.r === "kern" ? "Die Teilchen liegen direkt nebeneinander. Dort ist die Kernkraft viel stärker als jede elektrische Abstoßung." : "Der Abstand ist größer als die Reichweite der Kernkraft. Es wirkt nur noch die elektrische Abstoßung zwischen den positiven Ladungen.")), "kraft 2");
const STABIL_POOL: Frage[] = [
  { frage: "Warum sind sehr große Kerne wie Uran instabil?", richtig: "Die Abstoßung der Protonen überwiegt.", falsch: [WG("Große Kerne haben keine Neutronen mehr.", "Uran-238 hat sogar 146 Neutronen. Was wird mit vielen Protonen schwierig?"), WG("Die Kernkraft wirkt in großen Kernen gar nicht.", "Die Kernkraft wirkt auch dort, aber nur zwischen Nachbarn. Was wirkt zwischen allen Protonen?")], hint: "Die Kernkraft wirkt nur zwischen Nachbarn, die elektrische Abstoßung zwischen allen Protonen.", erklaerung: "Jedes Nukleon spürt die Kernkraft nur von seinen Nachbarn, aber die Abstoßung aller Protonen. In großen Kernen gewinnt die Abstoßung, der Kern wird instabil." },
  { frage: "Warum haben schwere Kerne mehr Neutronen als Protonen?", richtig: "Neutronen ziehen an, ohne abzustoßen.", falsch: [WG("Neutronen stoßen die Protonen ab.", "Neutronen sind ungeladen. Wie wirken sie auf die Protonen?"), WG("Neutronen sind leichter als Protonen.", "Beide sind etwa gleich schwer. Was bringen Neutronen dem Kern?")], hint: "Neutronen sind ungeladen, nehmen aber an der Kernkraft teil.", erklaerung: "Neutronen tragen zur anziehenden Kernkraft bei, stoßen aber nicht elektrisch ab. Sie halten schwere Kerne zusammen." },
  { frage: "Was hält zwei Protonen im Heliumkern zusammen, obwohl sie sich abstoßen?", richtig: "die Kernkraft", falsch: [WG("die Gewichtskraft", "Die Gewichtskraft zwischen zwei Protonen ist winzig. Welche Kraft wirkt stark auf kurze Abstände?"), WG("die magnetische Kraft", "Das ist nicht die Kraft, die Kerne zusammenhält. Welche Kraft wirkt nur im Kern?")], hint: "Welche Kraft wirkt nur im Kern und ist dort sehr stark?", erklaerung: "Die Kernkraft ist auf kurze Abstände stärker als die elektrische Abstoßung und hält den Kern zusammen." },
  { frage: "Welcher Kern ist eher stabil?", richtig: "ein kleiner Kern mit gleich vielen Protonen und Neutronen", falsch: [WG("ein sehr großer Kern mit über 90 Protonen", "Viele Protonen stoßen sich stark ab. Ist so ein Kern stabil?"), WG("ein kleiner Kern mit viel mehr Neutronen als Protonen", "Zu viele Neutronen machen einen Kern instabil. Welcher Kern ist ausgeglichen?")], hint: "Bei leichten Kernen ist das Verhältnis von Protonen zu Neutronen etwa 1 : 1.", erklaerung: "Leichte Kerne sind stabil, wenn Protonen und Neutronen etwa gleich viele sind, zum Beispiel Kohlenstoff-12 oder Sauerstoff-16." },
  { frage: "Was ist das schwerste stabile Element?", richtig: "Blei", falsch: [WG("Uran", "Uran ist radioaktiv. Welches Element ist das Ende der Zerfallsreihen?"), WG("Eisen", "Eisen ist stabil, aber es gibt schwerere stabile Elemente. Wo enden die Zerfallsreihen?")], hint: "Die natürlichen Zerfallsreihen enden bei einem stabilen Element.", erklaerung: "Blei ist das schwerste Element mit stabilen Kernen. Die Zerfallsreihen von Uran und Thorium enden bei Blei." },
  { frage: "Warum zerfallen Kerne mit zu vielen Neutronen durch β⁻-Zerfall?", richtig: "Ein Neutron wird zum Proton.", falsch: [WG("Ein Proton wird zum Neutron.", "Dann hätte der Kern noch mehr Neutronen. Was muss sich ändern?"), WG("Der Kern gibt einen Heliumkern ab.", "Das ist der α-Zerfall schwerer Kerne. Wie wird ein Neutronenüberschuss abgebaut?")], hint: "Der Kern hat zu viele Neutronen. Was müsste sich ändern?", erklaerung: "Beim β⁻-Zerfall wird ein Neutron zum Proton. Der Neutronenüberschuss wird kleiner, der Kern stabiler." },
];
const kraftS3 = pool2(STABIL_POOL);

// ---------------------------------------------------------------------------
// 3.3 Ionisierende Strahlung

const STRAHL_EIGENSCHAFT = [
  { links: "α-Strahlung", rechts: "Heliumkerne, zweifach positiv, schon von Papier gestoppt" },
  { links: "β⁻-Strahlung", rechts: "schnelle Elektronen, negativ, von wenigen Millimetern Aluminium gestoppt" },
  { links: "γ-Strahlung", rechts: "energiereiche elektromagnetische Strahlung, ungeladen, von dickem Blei geschwächt" },
];
const STRAHL_EIG2: Karte[] = [
  K("besteht aus Heliumkernen", 0, "Welche Strahlung besteht aus zwei Protonen und zwei Neutronen?"), K("ist zweifach positiv geladen", 0, "Ein Heliumkern hat zwei Protonen. Welche Strahlung ist das?"),
  K("wird schon von einem Blatt Papier gestoppt", 0, "Welche Strahlung hat die kleinste Reichweite?"), K("reicht in Luft nur wenige Zentimeter", 0, "Welche Strahlung ionisiert so stark, dass sie schnell ihre Energie abgibt?"),
  K("besteht aus schnellen Elektronen", 1, "Welche Strahlung besteht aus Elektronen?"), K("ist negativ geladen", 1, "Welche Strahlung trägt negative Ladung?"),
  K("wird von wenigen Millimetern Aluminium gestoppt", 1, "Welche Strahlung kommt durch Papier, aber nicht durch Aluminium?"),
  K("ist elektromagnetische Strahlung wie Licht", 2, "Welche Strahlung besteht nicht aus Teilchen mit Masse?"), K("ist ungeladen", 2, "Welche Strahlung wird in einem elektrischen Feld nicht abgelenkt?"),
  K("wird auch von dickem Blei nur geschwächt", 2, "Welche Strahlung durchdringt Stoffe am besten?"),
];
const artenS1 = korbAufgabe(["α-Strahlung", "β⁻-Strahlung", "γ-Strahlung"], STRAHL_EIG2, 6, "Ordne jede Eigenschaft der passenden Strahlungsart zu.",
  "α sind Heliumkerne, β⁻ Elektronen, γ elektromagnetische Strahlung.", STRAHL_EIGENSCHAFT.map((p) => `${p.links}: ${p.rechts}`).join("\n"), "arten 1");
type Strahl = "alpha" | "beta" | "gamma";
const STRAHL_TEXT: Record<Strahl, string> = { alpha: "α-Strahlung", beta: "β⁻-Strahlung", gamma: "γ-Strahlung" };
const REICHWEITE_SZENEN: Wahlszene<Strahl>[] = [
  { s: "Die Strahlung wird schon von einem Blatt Papier fast vollständig gestoppt.", r: "alpha" }, { s: "Die Strahlung kommt durch Papier, aber nicht durch 5 mm Aluminium.", r: "beta" },
  { s: "Die Strahlung kommt durch 5 mm Aluminium und wird erst von mehreren Zentimetern Blei deutlich geschwächt.", r: "gamma" },
  { s: "Die Strahlung reicht in Luft nur etwa 5 cm weit.", r: "alpha" }, { s: "Die Strahlung reicht in Luft einige Meter weit und wird von der Hand weitgehend gestoppt.", r: "beta" },
  { s: "Die Strahlung ist auch hinter einer Betonwand noch messbar.", r: "gamma" }, { s: "Die Strahlung kommt nicht durch die oberste Hautschicht.", r: "alpha" },
];
const artenS2 = zweiSzenen(REICHWEITE_SZENEN, optionenSzene<Strahl>("Um welche Strahlungsart handelt es sich?", STRAHL_TEXT,
  { alpha: "α-Strahlung wird schon von Papier gestoppt. Passt die Reichweite?", beta: "β⁻-Strahlung kommt durch Papier, aber nicht durch einige Millimeter Aluminium. Passt das?", gamma: "γ-Strahlung durchdringt sogar Aluminium und wird erst von Blei geschwächt. Passt das?" },
  "Ordne nach der Reichweite: α die kleinste, γ die größte.", (sz) => `Das ist ${STRAHL_TEXT[sz.r]}.`), "arten 2");
const artenS3: Werk = (rng) => {
  const art = pick(rng, ["alpha", "beta", "gamma", "alphaGamma", "betaGamma"] as const);
  const n0 = pick(rng, [20, 25, 30]);
  const ohne = pick(rng, [400, 500, 600, 800]);
  const papier = art === "alpha" ? n0 + pick(rng, [0, 2]) : art === "alphaGamma" ? Math.round(ohne * 0.4) : Math.round(ohne * pick(rng, [0.95, 0.97]));
  const alu = art === "alpha" ? n0 : art === "beta" ? n0 + pick(rng, [2, 3]) : art === "betaGamma" ? Math.round(ohne * 0.35) : Math.round(papier * 0.92);
  const blei = art === "gamma" || art === "alphaGamma" || art === "betaGamma" ? Math.round(alu * 0.4) : n0;
  const texte: Record<typeof art, string> = { alpha: "nur α-Strahlung", beta: "nur β⁻-Strahlung", gamma: "nur γ-Strahlung", alphaGamma: "α- und γ-Strahlung", betaGamma: "β⁻- und γ-Strahlung" };
  const falsch = (Object.keys(texte) as (typeof art)[]).filter((x) => x !== art);
  return {
    intro: [T(`Vor einem Präparat wird die Zählrate mit verschiedenen Abschirmungen gemessen. Die Nullrate ohne Präparat beträgt ${n0} Impulse pro Minute.`),
      tab(["Abschirmung", "Zählrate in Impulse pro Minute"], [["keine", deutsch(ohne)], ["Papier", deutsch(papier)], ["5 mm Aluminium", deutsch(alu)], ["5 cm Blei", deutsch(blei)]])],
    steps: [schritt("Welche Strahlung sendet das Präparat aus?", [wahl(rng, texte[art], sample(rng, falsch, 3).map((x) => WG(texte[x], "Gehe die Zeilen von oben nach unten durch: Wo sinkt die Zählrate deutlich, und wo ist nur noch die Nullrate übrig?")))],
      "Wo sinkt die Zählrate stark? Papier stoppt α, Aluminium stoppt β⁻, Blei schwächt γ. Die Nullrate bleibt immer.",
      art === "alpha" ? "Schon hinter Papier ist nur noch die Nullrate übrig: nur α-Strahlung." : art === "beta" ? "Papier ändert kaum etwas, hinter Aluminium bleibt nur die Nullrate: nur β⁻-Strahlung." : art === "gamma" ? "Papier und Aluminium ändern wenig, erst Blei schwächt deutlich: nur γ-Strahlung." : art === "alphaGamma" ? "Papier stoppt einen großen Teil (α), Aluminium kaum mehr, Blei schwächt den Rest (γ)." : "Papier ändert kaum etwas, Aluminium stoppt einen großen Teil (β⁻), Blei schwächt den Rest (γ).")],
    context: `arten 3 ${art} ${n0} ${ohne}`,
  };
};

type Abschirm = "papier" | "alu" | "blei";
const ABSCHIRM_TEXT: Record<Abschirm, string> = { papier: "ein Blatt Papier", alu: "einige Millimeter Aluminium", blei: "mehrere Zentimeter Blei" };
const ABSCHIRM_SZENEN: Wahlszene<Abschirm>[] = [
  { s: "Ein Präparat sendet nur α-Strahlung aus.", r: "papier" }, { s: "Ein Präparat sendet nur β⁻-Strahlung aus.", r: "alu" }, { s: "Ein Präparat sendet γ-Strahlung aus.", r: "blei" },
  { s: "Polonium-210 ist ein reiner α-Strahler.", r: "papier" }, { s: "Strontium-90 ist ein reiner β⁻-Strahler.", r: "alu" }, { s: "Cobalt-60 sendet neben β⁻- auch γ-Strahlung aus.", r: "blei" },
  { s: "Americium-241 in einem Rauchmelder sendet vor allem α-Strahlung aus.", r: "papier" },
];
const abschS1 = zweiSzenen(ABSCHIRM_SZENEN, optionenSzene<Abschirm>("Was reicht mindestens aus, um die Strahlung abzuschirmen?", ABSCHIRM_TEXT,
  { papier: "Papier stoppt nur α-Strahlung. Sendet das Präparat nur α-Strahlung aus?", alu: "Aluminium stoppt α- und β⁻-Strahlung, aber nicht γ. Passt das?", blei: "Blei braucht man für γ-Strahlung. Sendet das Präparat γ-Strahlung aus?" },
  "Welche Strahlung kommt am weitesten? Die Abschirmung muss die durchdringendste Strahlung des Präparats stoppen.",
  (sz) => (sz.r === "papier" ? "α-Strahlung wird schon von Papier gestoppt." : sz.r === "alu" ? "β⁻-Strahlung wird von einigen Millimetern Aluminium gestoppt." : "γ-Strahlung wird erst von dickem Blei deutlich geschwächt.")), "absch 1");
const abschS2: Werk = (rng) => {
  const n0 = pick(rng, [15, 20, 25]);
  const i0 = pick(rng, [800, 1000, 1200]);
  const halb = pick(rng, [1, 1.2, 1.5]);
  const ds = [0, 1, 2, 3, 4].map((x) => x * halb);
  const werte = ds.map((d) => Math.round(i0 * 0.5 ** (d / halb) + n0));
  return {
    intro: [T(`Vor ein γ-Präparat werden Bleiplatten gestellt. Die Nullrate beträgt ${n0} Impulse pro Minute.`), tab(["Bleidicke in cm", ...ds.map((d) => deutsch(d))], [["Zählrate in 1/min", ...werte.map((w) => deutsch(w))]])],
    steps: [
      schritt("Welche Zählrate kommt nur vom Präparat, wenn kein Blei davor steht?", [zahlFeld(i0, "", { label: "Zählrate in 1/min =", tolerance: 0.5, fehler: [{ wert: werte[0]!, frage: "Darin steckt noch die Nullrate. Was musst du abziehen?" }] })], "Ziehe die Nullrate ab.", `${deutsch(werte[0]!)} − ${n0} = ${deutsch(i0)}`),
      schritt("Bei welcher Bleidicke ist die Zählrate des Präparats auf die Hälfte gesunken?", [zahlFeld(halb, "cm", { label: "$d =$", tolerance: 0.05, fehler: [{ wert: 2 * halb, frage: "Hier ist schon nur noch ein Viertel übrig. Wo ist es die Hälfte?" }] })],
        "Ziehe in jeder Spalte die Nullrate ab und suche die Hälfte des Anfangswerts.", `Bei ${deutsch(halb)} cm Blei sind es ${deutsch(Math.round(i0 / 2))} + ${n0} = ${deutsch(werte[1]!)} Impulse pro Minute.`),
      schritt("Was zeigt die Messreihe?", [wahl(rng, "Blei schwächt γ-Strahlung, stoppt sie aber nie ganz.", [
        WG("Schon wenige Millimeter Blei stoppen γ-Strahlung ganz.", "Schau dir die letzte Spalte an. Ist die Zählrate dort schon bei der Nullrate?"),
        WG("Doppelte Bleidicke stoppt die Strahlung vollständig.", `Was ist bei ${deutsch(2 * halb)} cm Blei noch übrig?`),
      ])], "Wird die Zählrate des Präparats jemals ganz null?", "Jede weitere Schicht halbiert die Zählrate, sie wird aber nie ganz null. Blei schwächt γ-Strahlung nur."),
    ],
    context: `absch 2 ${n0} ${i0} ${halb}`,
  };
};
const ABSCHIRM_POOL: Frage[] = [
  { frage: "Ein Labor lagert ein Cobalt-60-Präparat (β⁻ und γ). Welche Abschirmung ist am sinnvollsten?", richtig: "ein dicker Bleibehälter", falsch: [WG("eine Kiste aus Pappe", "Pappe stoppt nur α-Strahlung. Was sendet Cobalt-60 aus?"), WG("eine dünne Aluminiumdose", "Aluminium stoppt β⁻, aber nicht γ. Reicht das?")], hint: "Welche Strahlung des Präparats kommt am weitesten?", erklaerung: "Cobalt-60 sendet γ-Strahlung aus. Dafür braucht man einen dicken Bleibehälter." },
  { frage: "Warum braucht man für einen reinen α-Strahler außerhalb des Körpers kaum Abschirmung?", richtig: "Die Strahlung kommt nicht durch die oberste Hautschicht.", falsch: [WG("α-Strahlung ist ungefährlich.", "Gelangt ein α-Strahler in den Körper, ist er sehr gefährlich. Warum ist er außen harmlos?"), WG("α-Strahlung wird von Luft gar nicht gebremst.", "In Luft reicht α-Strahlung nur wenige Zentimeter. Was stoppt sie schon?")], hint: "Wie weit kommt α-Strahlung?", erklaerung: "α-Strahlung wird schon von der obersten Hautschicht gestoppt. Gefährlich wird sie, wenn der Stoff eingeatmet oder geschluckt wird." },
  { frage: "Welche Abschirmung stoppt β⁻-Strahlung sicher?", richtig: "eine Plexiglasplatte von 1 cm", falsch: [WG("ein Blatt Papier", "Papier stoppt nur α-Strahlung. Wie weit kommt β⁻-Strahlung?"), WG("nichts, β⁻-Strahlung kommt überall durch", "β⁻-Strahlung wird von wenigen Millimetern fester Stoffe gestoppt. Was reicht?")], hint: "β⁻-Strahlung wird von wenigen Millimetern Aluminium gestoppt.", erklaerung: "Schon 1 cm Plexiglas stoppt β⁻-Strahlung sicher." },
  { frage: "Warum stellt man einen γ-Strahler hinter dicke Betonwände?", richtig: "Beton schwächt γ-Strahlung, je dicker, desto mehr.", falsch: [WG("Beton stoppt γ-Strahlung schon nach 1 mm.", "γ-Strahlung durchdringt Stoffe sehr gut. Wie dick muss die Wand sein?"), WG("Beton macht γ-Strahlung zu α-Strahlung.", "Die Strahlungsart ändert sich nicht. Was macht die Wand mit der Strahlung?")], hint: "γ-Strahlung wird geschwächt, aber nicht vollständig gestoppt.", erklaerung: "γ-Strahlung wird durch dicke Schichten geschwächt. Je dicker die Wand, desto weniger kommt hindurch." },
  { frage: "Ein Präparat soll mit möglichst wenig Material abgeschirmt werden. Es sendet nur β⁻-Strahlung aus. Was wählst du?", richtig: "5 mm Aluminium", falsch: [WG("eine Bleiwand von 10 cm Dicke", "Das würde gehen, ist aber viel mehr als nötig. Was reicht für β⁻?"), WG("eine dünne Folie aus Papier", "Papier stoppt β⁻-Strahlung nicht. Was braucht man?")], hint: "Was stoppt β⁻-Strahlung gerade sicher?", erklaerung: "Für β⁻-Strahlung reichen wenige Millimeter Aluminium. Blei wäre unnötig viel." },
  { frage: "Warum tragen Ärztinnen beim Röntgen eine Bleischürze?", richtig: "Blei schwächt die Röntgenstrahlung stark.", falsch: [WG("Blei zieht die Strahlung magnetisch an.", "Blei ist nicht magnetisch. Was macht Blei mit durchdringender Strahlung?"), WG("Die Schürze kühlt den Körper.", "Wärme ist hier nicht das Problem. Wovor schützt die Schürze?")], hint: "Röntgenstrahlung ist ähnlich durchdringend wie γ-Strahlung.", erklaerung: "Röntgenstrahlung ist durchdringend wie γ-Strahlung. Blei schwächt sie stark, deshalb schützt die Bleischürze." },
];
const abschS3 = pool2(ABSCHIRM_POOL);

type Ablenk = "minus" | "plus" | "gerade";
const ABLENK_SZENEN: Wahlszene<Ablenk>[] = [
  { s: "α-Strahlung fliegt zwischen zwei geladenen Platten hindurch.", r: "minus" }, { s: "β⁻-Strahlung fliegt zwischen zwei geladenen Platten hindurch.", r: "plus" },
  { s: "γ-Strahlung fliegt zwischen zwei geladenen Platten hindurch.", r: "gerade" }, { s: "Ein Strahl aus Heliumkernen fliegt zwischen zwei geladenen Platten hindurch.", r: "minus" },
  { s: "Ein Strahl schneller Elektronen fliegt zwischen zwei geladenen Platten hindurch.", r: "plus" }, { s: "Röntgenstrahlung fliegt zwischen zwei geladenen Platten hindurch.", r: "gerade" },
];
const ablenkS1 = zweiSzenen(ABLENK_SZENEN, optionenSzene<Ablenk>("Was geschieht mit dem Strahl?",
  { minus: "Er wird zur negativen Platte abgelenkt.", plus: "Er wird zur positiven Platte abgelenkt.", gerade: "Er fliegt unabgelenkt geradeaus." },
  { minus: "Zur negativen Platte werden positive Teilchen gezogen. Ist die Strahlung positiv geladen?", plus: "Zur positiven Platte werden negative Teilchen gezogen. Ist die Strahlung negativ geladen?", gerade: "Nur ungeladene Strahlung fliegt geradeaus. Ist diese Strahlung ungeladen?" },
  "Welche Ladung trägt die Strahlung? Ungleiche Ladungen ziehen sich an.",
  (sz) => (sz.r === "gerade" ? "Die Strahlung ist ungeladen und wird nicht abgelenkt." : sz.r === "minus" ? "Die Teilchen sind positiv und werden zur negativen Platte gezogen." : "Die Teilchen sind negativ und werden zur positiven Platte gezogen.")), "ablenk 1");
const ABLENK_POOL: Frage[] = [
  { frage: "α- und β⁻-Strahlung fliegen durch dasselbe Magnetfeld. Was beobachtest du?", richtig: "in entgegengesetzte Richtungen", falsch: [WG("in dieselbe Richtung, aber verschieden stark", "α-Teilchen sind positiv, β⁻-Teilchen negativ. Was folgt daraus für die Richtung?"), WG("Keine von beiden wird im Feld abgelenkt.", "Geladene Teilchen werden im Magnetfeld abgelenkt. Sind beide geladen?")], hint: "Die beiden Strahlungen haben entgegengesetzte Ladungen.", erklaerung: "α-Teilchen sind positiv, β⁻-Teilchen negativ. Im selben Feld werden sie in entgegengesetzte Richtungen abgelenkt." },
  { frage: "Warum wird β⁻-Strahlung im Feld viel stärker abgelenkt als α-Strahlung?", richtig: "Elektronen sind viel leichter.", falsch: [WG("Elektronen haben mehr Ladung als α-Teilchen.", "Ein α-Teilchen hat sogar doppelt so viel Ladung. Was ist bei Elektronen viel kleiner?"), WG("Elektronen sind ungeladene Teilchen.", "Dann würden sie gar nicht abgelenkt. Welche Ladung haben sie?")], hint: "Ein leichter Körper lässt sich leichter aus der Bahn bringen.", erklaerung: "Ein Elektron ist etwa 7000-mal leichter als ein Heliumkern. Es lässt sich viel leichter aus der Bahn bringen." },
  { frage: "Ein Strahl wird im elektrischen Feld nicht abgelenkt. Was folgt daraus?", richtig: "Die Strahlung ist ungeladen.", falsch: [WG("Die Strahlung ist positiv.", "Positive Teilchen werden zur negativen Platte gezogen. Was bedeutet es, wenn nichts passiert?"), WG("Die Strahlung ist sehr schwer.", "Auch schwere geladene Teilchen werden etwas abgelenkt. Was bedeutet gar keine Ablenkung?")], hint: "Welche Teilchen spüren kein elektrisches Feld?", erklaerung: "Nur ungeladene Strahlung wie γ-Strahlung wird im elektrischen Feld nicht abgelenkt." },
  { frage: "Wie kann man mit einem Feld α-, β⁻- und γ-Strahlung voneinander trennen?", richtig: "Die drei werden verschieden abgelenkt.", falsch: [WG("Alle drei werden gleich abgelenkt.", "Die drei Strahlungen haben verschiedene Ladungen. Werden sie dann gleich abgelenkt?"), WG("Das Feld stoppt zwei der drei Strahlungen.", "Ein Feld stoppt keine Strahlung, es lenkt sie ab. Wie?")], hint: "Welche Ladung hat jede der drei Strahlungen?", erklaerung: "α (positiv) wird in die eine Richtung, β⁻ (negativ) stärker in die andere Richtung abgelenkt, γ (ungeladen) fliegt geradeaus." },
  { frage: "Warum wird γ-Strahlung im Magnetfeld nicht abgelenkt?", richtig: "Sie ist ungeladen.", falsch: [WG("Sie ist zu schnell.", "Auch schnelle geladene Teilchen werden abgelenkt. Was fehlt der γ-Strahlung?"), WG("Sie ist zu schwer.", "γ-Strahlung hat keine Masse wie Teilchen. Was fehlt ihr für eine Ablenkung?")], hint: "Welche Teilchen spürt ein Magnetfeld?", erklaerung: "Ein Magnetfeld lenkt nur bewegte Ladungen ab. γ-Strahlung ist ungeladen und fliegt geradeaus." },
  { frage: "Ein Strahl wird in einem elektrischen Feld zur negativen Platte gebogen. Was folgt daraus?", richtig: "Die Teilchen sind positiv geladen.", falsch: [WG("Die Teilchen sind negativ geladen.", "Negative Teilchen werden von der negativen Platte abgestoßen. Wohin würden sie fliegen?"), WG("Die Teilchen sind ungeladen.", "Ungeladene Teilchen werden gar nicht abgelenkt. Was folgt aus einer Ablenkung?")], hint: "Ungleiche Ladungen ziehen sich an.", erklaerung: "Die negative Platte zieht positive Teilchen an. Der Strahl besteht aus positiven Teilchen, zum Beispiel α-Teilchen." },
];
const ablenkS2 = pool2(ABLENK_POOL);
type Bild = "schwachMinus" | "starkPlus" | "gerade" | "drei" | "betaGamma" | "alphaGamma";
const ablenkS3: Werk = (rng) => {
  const steps = sample(rng, ["schwachMinus", "starkPlus", "gerade", "drei", "betaGamma", "alphaGamma"] as Bild[], 2).map((b) => {
    const text = { schwachMinus: "Der Strahl wird schwach zur negativen Platte abgelenkt.", starkPlus: "Der Strahl wird stark zur positiven Platte abgelenkt.", gerade: "Der Strahl fliegt unabgelenkt geradeaus.", drei: "Der Strahl teilt sich in drei Teile: einer schwach zur negativen Platte, einer stark zur positiven Platte, einer geradeaus.", betaGamma: "Der Strahl teilt sich in zwei Teile: einer stark zur positiven Platte, einer geradeaus.", alphaGamma: "Der Strahl teilt sich in zwei Teile: einer schwach zur negativen Platte, einer geradeaus." }[b];
    const texte: Record<Bild, string> = { schwachMinus: "nur α-Strahlung", starkPlus: "nur β⁻-Strahlung", gerade: "nur γ-Strahlung", drei: "alle drei Arten", betaGamma: "β⁻- und γ-Strahlung", alphaGamma: "α- und γ-Strahlung" };
    return schritt(`Ein Präparat strahlt zwischen zwei geladene Platten. ${text} Welche Strahlung sendet es aus?`, [wahl(rng, texte[b], sample(rng, (Object.keys(texte) as Bild[]).filter((x) => x !== b), 3).map((x) => WG(texte[x], "Achte auf Richtung und Stärke der Ablenkung: Welche Ladung und welche Masse passen dazu?")))],
      "Richtung: Welche Ladung? Stärke: schweres oder leichtes Teilchen?", { schwachMinus: "Positiv und schwer: α-Strahlung.", starkPlus: "Negativ und leicht: β⁻-Strahlung.", gerade: "Ungeladen: γ-Strahlung.", drei: "Alle drei Arten: α schwach zur negativen, β⁻ stark zur positiven Platte, γ geradeaus.", betaGamma: "Stark zur positiven Platte: β⁻, geradeaus: γ.", alphaGamma: "Schwach zur negativen Platte: α, geradeaus: γ." }[b]);
  });
  return { intro: [], steps, context: `ablenk 3 ${steps.map((s) => s.instruction.slice(65, 100)).join("|")}` };
};

const ZUFALL_POOL1: Frage[] = [
  { frage: "Was geschieht, wenn α-Strahlung durch Luft fliegt?", richtig: "Sie schlägt Elektronen aus Molekülen.", falsch: [WG("Sie färbt die Luft sichtbar ein.", "Die Strahlung ist unsichtbar. Was macht sie mit den Atomen der Luft?"), WG("Sie fliegt ohne Wirkung hindurch.", "α-Strahlung wird in Luft nach wenigen Zentimetern gestoppt. Wohin geht ihre Energie?")], hint: "Ionisierende Strahlung gibt ihre Energie an Atome ab. Was passiert dabei?", erklaerung: "α-Teilchen schlagen auf ihrem Weg Elektronen aus den Luftmolekülen. Dabei geben sie ihre Energie schnell ab." },
  { frage: "Welche Strahlung ionisiert auf jedem Zentimeter am stärksten?", richtig: "α-Strahlung", falsch: [WG("γ-Strahlung", "γ-Strahlung kommt am weitesten. Gibt sie ihre Energie dann schnell oder langsam ab?"), WG("β⁻-Strahlung", "β⁻ kommt weiter als α. Welche gibt ihre Energie auf kürzestem Weg ab?")], hint: "Je stärker eine Strahlung ionisiert, desto schneller gibt sie ihre Energie ab.", erklaerung: "α-Strahlung ionisiert am stärksten. Deshalb gibt sie ihre Energie schon nach wenigen Zentimetern Luft ab." },
  { frage: "Warum ist die Reichweite von α-Strahlung so klein?", richtig: "Sie ionisiert stark und gibt Energie schnell ab.", falsch: [WG("α-Teilchen sind zu langsam, um zu fliegen.", "α-Teilchen sind sehr schnell. Wohin geht ihre Energie?"), WG("α-Strahlung zerfällt in der Luft.", "Heliumkerne sind stabil. Was passiert mit ihrer Energie?")], hint: "Jede Ionisation kostet Energie.", erklaerung: "Ein α-Teilchen ionisiert sehr viele Moleküle auf kurzer Strecke. Es gibt seine Energie schnell ab und kommt nicht weit." },
  { frage: "Warum hinterlässt Strahlung in einer Nebelkammer Spuren?", richtig: "An den gebildeten Ionen kondensieren Tröpfchen.", falsch: [WG("Die Strahlung leuchtet selbst.", "Die Strahlung ist unsichtbar. Was macht sie sichtbar?"), WG("Die Strahlung erhitzt die Luft zum Glühen.", "Die Energie reicht dafür nicht. Woran bilden sich die Tröpfchen?")], hint: "Was entsteht entlang des Wegs der Strahlung?", erklaerung: "Die Strahlung erzeugt entlang ihres Wegs Ionen. Daran kondensieren Tröpfchen, und der Weg wird als Nebelspur sichtbar." },
  { frage: "Welche Strahlung ionisiert auf jedem Zentimeter am wenigsten?", richtig: "γ-Strahlung", falsch: [WG("α-Strahlung", "α-Strahlung wird schon nach wenigen Zentimetern Luft gestoppt. Ionisiert sie dann wenig oder viel?"), WG("β⁻-Strahlung", "β⁻ ionisiert weniger als α, aber mehr als eine andere Strahlung. Welche?")], hint: "Die Strahlung mit der größten Reichweite gibt ihre Energie am langsamsten ab.", erklaerung: "γ-Strahlung ionisiert am schwächsten. Deshalb durchdringt sie Stoffe so gut." },
  { frage: "Was entsteht in Luft, durch die β⁻-Strahlung fliegt?", richtig: "Ionen und freie Elektronen", falsch: [WG("neue radioaktive Atomkerne", "Die Strahlung verändert die Hülle, nicht die Kerne der Luft. Was entsteht?"), WG("nur negativ geladene Ionen", "Wird ein Elektron herausgeschlagen, bleibt ein positives Ion zurück. Was entsteht also?")], hint: "Was bleibt zurück, wenn ein Elektron aus einem Atom geschlagen wird?", erklaerung: "Die Strahlung schlägt Elektronen aus Molekülen. Es entstehen positive Ionen und freie Elektronen." },
];
const zufallS1 = pool2(ZUFALL_POOL1);
const zufallS2: Werk = (rng) => {
  const mittel = pick(rng, [40, 50, 60, 80, 100]);
  const werte = Array.from({ length: 5 }, () => mittel + pick(rng, [-8, -6, -5, -3, -2, 0, 2, 3, 5, 6, 8]));
  const m = r2(werte.reduce((a, b) => a + b, 0) / werte.length);
  return {
    intro: [T("Ein Zählrohr misst fünfmal je eine Minute lang vor demselben Präparat."), tab(["Messung", "1", "2", "3", "4", "5"], [["Impulse", ...werte.map(String)]])],
    steps: [
      schritt("Berechne den Mittelwert der Impulse pro Minute.", [zahlFeld(m, "", { label: "Mittelwert =", tolerance: 0.05, fehler: [{ wert: werte[0]!, frage: "Das ist nur die erste Messung. Wie bildest du den Mittelwert aus allen fünf?" }] })], "Addiere alle Werte und teile durch die Anzahl.", `(${werte.join(" + ")}) : 5 = ${deutsch(m)}`),
      schritt("Warum sind die fünf Messwerte verschieden, obwohl sich nichts geändert hat?", [wahl(rng, "Die Zerfälle geschehen zufällig.", [
        WG("Das Zählrohr ist kaputt.", "Auch ein einwandfreies Zählrohr zeigt Schwankungen. Was ist beim Zerfall einzelner Kerne nicht vorhersagbar?"),
        WG("Das Präparat wird zwischen den Messungen stärker.", "Die Messungen dauern nur Minuten. Ändert sich das Präparat so schnell?"),
      ])], "Kann man vorhersagen, wann ein einzelner Kern zerfällt?", "Der Zerfall eines einzelnen Kerns ist zufällig. Deshalb schwankt die Zahl der Zerfälle in einer Minute. Der Mittelwert ist verlässlicher als eine einzelne Messung."),
    ],
    context: `zufall 2 ${werte.join(",")}`,
  };
};
const ZUFALL_POOL3: Frage[] = [
  { frage: "Ein Präparat enthält eine Million Iod-131-Kerne. Was kann man vorhersagen?", richtig: "Nach 8 Tagen sind etwa die Hälfte zerfallen.", falsch: [WG("welcher Kern als Nächstes zerfällt", "Der Zerfall eines einzelnen Kerns ist zufällig. Was lässt sich bei vielen Kernen vorhersagen?"), WG("dass alle Kerne nach 16 Tagen zerfallen sind", "Nach zwei Halbwertszeiten ist noch ein Viertel übrig. Sind dann alle zerfallen?")], hint: "Bei vielen Kernen kann man Anteile vorhersagen, bei einem einzelnen nicht.", erklaerung: "Für einen einzelnen Kern ist der Zeitpunkt zufällig. Bei sehr vielen Kernen ist nach einer Halbwertszeit (8 Tage) etwa die Hälfte zerfallen." },
  { frage: "Ein einzelner Radon-Kern existiert schon seit 10 Tagen. Wann zerfällt er?", richtig: "Das lässt sich nicht vorhersagen.", falsch: [WG("sofort, weil er schon alt ist", "Ein Kern altert nicht. Wird er mit der Zeit wahrscheinlicher zerfallen?"), WG("nie mehr, weil er so lange gehalten hat", "Jeder radioaktive Kern kann jederzeit zerfallen. Kann man das ausschließen?")], hint: "Kerne altern nicht. Die Wahrscheinlichkeit bleibt immer gleich.", erklaerung: "Ein Kern altert nicht. Der Zeitpunkt seines Zerfalls ist zufällig und lässt sich nicht vorhersagen." },
  { frage: "Warum misst man die Zählrate eines Präparats lieber 10 Minuten lang als 10 Sekunden?", richtig: "Zufällige Schwankungen gleichen sich aus.", falsch: [WG("In 10 Sekunden zerfällt das Präparat ganz.", "Die meisten Präparate halten viel länger. Warum ist eine lange Messung trotzdem besser?"), WG("Das Zählrohr muss erst warm werden.", "Ein Zählrohr braucht keine Aufwärmzeit. Was gleicht sich bei langer Messung aus?")], hint: "Bei vielen Zerfällen gleichen sich Zufälle aus.", erklaerung: "In langer Messzeit werden viele Zerfälle gezählt. Zufällige Schwankungen gleichen sich aus, der Wert wird genauer." },
  { frage: "Aus 1000 Würfeln werden in jeder Runde die Sechsen entfernt. Was kann man vorhersagen?", richtig: "dass in jeder Runde etwa ein Sechstel wegfällt", falsch: [WG("welcher Würfel in Runde 3 eine Sechs zeigt", "Ein einzelner Wurf ist zufällig. Was ist bei vielen Würfeln vorhersagbar?"), WG("dass nach 6 Runden alle Würfel weg sind", "In jeder Runde fällt nur ein Teil der übrigen weg. Sind nach 6 Runden alle weg?")], hint: "Was gilt für einen einzelnen Würfel, was für sehr viele?", erklaerung: "Für einen Würfel ist das Ergebnis zufällig. Bei vielen Würfeln fällt in jeder Runde etwa ein Sechstel der übrigen weg, wie beim radioaktiven Zerfall." },
  { frage: "Zwei Präparate desselben Nuklids sind verschieden groß. Was ist bei beiden gleich?", richtig: "die Halbwertszeit", falsch: [WG("die Aktivität", "Das größere Präparat hat mehr Kerne. Zerfallen dann gleich viele je Sekunde?"), WG("die Zahl der Kerne", "Die Präparate sind verschieden groß. Haben sie dann gleich viele Kerne?")], hint: "Welche Größen hängen von der Zahl der Kerne ab, welche nicht?", erklaerung: "Die Halbwertszeit ist eine Eigenschaft des Nuklids. Sie ist bei großen und kleinen Präparaten gleich." },
  { frage: "Kann man den Zerfall eines Kerns durch Erhitzen beschleunigen?", richtig: "Nein, Temperatur ändert den Zerfall nicht.", falsch: [WG("Ja, Wärme beschleunigt jeden Zerfall.", "Der Zerfall findet im Kern statt. Erreicht die Wärme der Hülle den Kern?"), WG("Ja, aber nur bei γ-Strahlern.", "Auch bei γ-Strahlern ändert sich durch Wärme nichts. Warum nicht?")], hint: "Wärme bewegt Atome und Elektronen. Wirkt sie bis in den Kern?", erklaerung: "Der Zerfall findet im Kern statt. Temperatur, Druck und chemische Bindung ändern daran nichts." },
];
const zufallS3 = pool2(ZUFALL_POOL3);

type Entsteh = "alpha" | "beta" | "gamma";
const ENTSTEH_SZENEN: Wahlszene<Entsteh>[] = [
  { s: "Ein schwerer Kern gibt zwei Protonen und zwei Neutronen gemeinsam ab.", r: "alpha" }, { s: "Im Kern wandelt sich ein Neutron in ein Proton um, ein Elektron fliegt heraus.", r: "beta" },
  { s: "Ein angeregter Kern gibt überschüssige Energie ab, ohne dass sich seine Teilchen ändern.", r: "gamma" }, { s: "Radium-226 wird zu Radon-222.", r: "alpha" },
  { s: "Kohlenstoff-14 wird zu Stickstoff-14.", r: "beta" }, { s: "Nach einem β⁻-Zerfall ist der Tochterkern noch angeregt und gibt Energie ab.", r: "gamma" },
  { s: "Uran-238 wird zu Thorium-234.", r: "alpha" }, { s: "Strontium-90 wird zu Yttrium-90.", r: "beta" },
];
const entstehS1 = zweiSzenen(ENTSTEH_SZENEN, optionenSzene<Entsteh>("Welche Strahlung entsteht dabei?", { alpha: "α-Strahlung", beta: "β⁻-Strahlung", gamma: "γ-Strahlung" },
  { alpha: "α-Strahlung besteht aus Heliumkernen. Gibt der Kern hier zwei Protonen und zwei Neutronen ab?", beta: "β⁻-Strahlung entsteht, wenn ein Neutron zum Proton wird. Steigt hier die Ordnungszahl um 1?", gamma: "γ-Strahlung trägt nur Energie. Bleiben hier alle Teilchen im Kern gleich?" },
  "Was ändert sich am Kern: Massenzahl, Ordnungszahl oder nur die Energie?", (sz) => ({ alpha: "Der Kern gibt einen Heliumkern ab: α-Strahlung.", beta: "Ein Neutron wird zum Proton, ein Elektron wird ausgesandt: β⁻-Strahlung.", gamma: "Der Kern gibt nur Energie ab: γ-Strahlung." })[sz.r]), "entsteh 1");
const AENDERUNG = [
  { links: "α-Zerfall", rechts: "Massenzahl − 4, Ordnungszahl − 2" }, { links: "β⁻-Zerfall", rechts: "Massenzahl gleich, Ordnungszahl + 1" },
  { links: "γ-Strahlung", rechts: "Massenzahl und Ordnungszahl bleiben gleich" }, { links: "β⁺-Zerfall", rechts: "Massenzahl gleich, Ordnungszahl − 1" },
];
const entstehS2: Werk = (rng) => {
  const paare = sample(rng, AENDERUNG, 3);
  const n = pick(rng, ND.filter((x) => x.art === "alpha" || x.art === "beta-"));
  const t = tochter(n, n.art as ZerfallArt);
  return {
    intro: [T("Beim Zerfall ändern sich Massenzahl und Ordnungszahl auf typische Weise.")],
    steps: [
      schritt("Ordne jeder Zerfallsart ihre Änderung zu.", [zuordnen(rng, paare)], "Ein Heliumkern hat 4 Nukleonen, davon 2 Protonen. Beim β⁻-Zerfall wird ein Neutron zum Proton.", paare.map((p) => `${p.links}: ${p.rechts}`).join("\n")),
      schritt(`${n.name} ist ein ${ART_TEXT[n.art]}. Welche Massenzahl hat der Tochterkern?`, [zahlFeld(t.A, "", { label: "$A =$", tolerance: 0, fehler: [{ wert: n.A, frage: "Beim α-Zerfall verlässt ein Heliumkern den Kern. Bleibt die Massenzahl dann gleich?" }, { wert: n.A - 2, frage: "Ein Heliumkern hat 4 Nukleonen, nicht 2." }] })],
        n.art === "alpha" ? "Ein Heliumkern hat 4 Nukleonen." : "Beim β⁻-Zerfall wird ein Neutron zum Proton. Ändert sich die Zahl der Nukleonen?", `${n.A} ${n.art === "alpha" ? "− 4" : "+ 0"} = ${t.A}`),
    ],
    context: `entsteh 2 ${paare.map((p) => p.links).join("|")} ${n.name}`,
  };
};
const ENTSTEH_POOL3: Frage[] = [
  { frage: "Woher kommt das Elektron, das beim β⁻-Zerfall den Kern verlässt?", richtig: "aus einem Neutron, das zum Proton wird", falsch: [WG("aus der Atomhülle", "Die β⁻-Strahlung kommt aus dem Kern. Wie kann dort ein Elektron entstehen?"), WG("Es saß schon vorher fest im Kern.", "Im Kern gibt es keine Elektronen. Was wandelt sich um?")], hint: "Im Kern gibt es keine Elektronen. Was wandelt sich dort um?", erklaerung: "Beim β⁻-Zerfall wandelt sich ein Neutron in ein Proton und ein Elektron um. Das Elektron wird ausgesandt." },
  { frage: "Was ändert sich am Kern, wenn er γ-Strahlung abgibt?", richtig: "Nur seine Energie wird kleiner.", falsch: [WG("Er gibt zwei Protonen ab.", "Das wäre ein α-Zerfall. Was trägt γ-Strahlung fort?"), WG("Er wird zu einem anderen Element.", "Dafür müsste sich die Protonenzahl ändern. Ändert sie sich bei γ-Strahlung?")], hint: "γ-Strahlung trägt weder Masse noch Ladung.", erklaerung: "Bei γ-Strahlung bleiben alle Teilchen im Kern. Der Kern gibt nur Energie ab." },
  { frage: "Warum wird aus Radium beim α-Zerfall ein anderes Element?", richtig: "Es gibt zwei Protonen ab.", falsch: [WG("Es gibt zwei Elektronen ab.", "Elektronen bestimmen nicht das Element. Was bestimmt es?"), WG("Es gewinnt zwei Neutronen.", "Beim α-Zerfall gibt der Kern Teilchen ab. Welche bestimmen das Element?")], hint: "Das Element ist durch die Zahl der Protonen festgelegt.", erklaerung: "Beim α-Zerfall gibt der Kern zwei Protonen ab. Die Ordnungszahl sinkt um 2, es entsteht ein anderes Element." },
  { frage: "Ein Kern sendet ein Positron aus (β⁺-Zerfall). Was ist im Kern geschehen?", richtig: "Ein Proton wurde zum Neutron.", falsch: [WG("Ein Neutron wurde zum Proton.", "Dann wäre ein Elektron ausgesandt worden. Was wird bei positiver Ladung ausgesandt?"), WG("Ein Elektron wurde zum Proton.", "Im Kern gibt es keine Elektronen. Was wandelt sich um?")], hint: "Ein Positron ist positiv. Welche Ladung gibt der Kern ab?", erklaerung: "Beim β⁺-Zerfall wird ein Proton zu einem Neutron und einem Positron. Die Ordnungszahl sinkt um 1." },
  { frage: "Warum ändert sich beim β⁻-Zerfall die Massenzahl nicht?", richtig: "Die Zahl der Nukleonen bleibt gleich.", falsch: [WG("Weil das Elektron sehr schwer ist.", "Ein Elektron ist sehr leicht. Was geschieht mit der Zahl der Nukleonen?"), WG("Weil der Kern gar nichts abgibt.", "Der Kern gibt ein Elektron ab. Ändert das die Zahl der Nukleonen?")], hint: "Protonen und Neutronen sind beide Nukleonen.", erklaerung: "Beim β⁻-Zerfall wird ein Neutron zum Proton. Beide sind Nukleonen, ihre Gesamtzahl und damit die Massenzahl bleibt gleich." },
  { frage: "Nach einem α-Zerfall gibt der Tochterkern oft noch γ-Strahlung ab. Warum?", richtig: "Er ist noch angeregt und gibt Energie ab.", falsch: [WG("Er zerfällt noch einmal in Heliumkerne.", "γ-Strahlung trägt keine Teilchen fort. Was gibt der Kern ab?"), WG("Er nimmt Elektronen aus der Hülle auf.", "Das würde keine γ-Strahlung erzeugen. Was hat der Kern zu viel?")], hint: "Nach dem Zerfall hat der Tochterkern oft zu viel Energie.", erklaerung: "Der Tochterkern ist oft noch angeregt. Er gibt die überschüssige Energie als γ-Strahlung ab." },
];
const entstehS3 = pool2(ENTSTEH_POOL3);

const ZAEHL_TEILE = [
  { links: "Metallrohr", rechts: "äußere Elektrode, mit dem Minuspol verbunden" }, { links: "dünner Draht in der Mitte", rechts: "innere Elektrode, mit dem Pluspol verbunden" },
  { links: "Gasfüllung", rechts: "wird von der Strahlung ionisiert" }, { links: "dünnes Glimmerfenster", rechts: "lässt auch α- und β-Strahlung hinein" },
  { links: "Hochspannung von etwa 500 V", rechts: "beschleunigt die Elektronen zum Draht" }, { links: "Zählgerät mit Lautsprecher", rechts: "zählt die Impulse und macht sie hörbar" },
  { links: "Löschgas in der Füllung", rechts: "beendet die Lawine schnell für den nächsten Impuls" }, { links: "Totzeit nach jedem Impuls", rechts: "kurze Zeit, in der das Rohr nichts zählen kann" },
];
const zaehlS1 = paarAufgabe(ZAEHL_TEILE, "Ordne jedem Teil des Geiger-Müller-Zählrohrs seine Aufgabe zu.", "Wo kommt die Strahlung hinein, was wird ionisiert, wer sammelt die Ladungen?", "Strahlung ionisiert das Gas, die Hochspannung erzeugt daraus einen messbaren Impuls.", "zaehl 1");
const ZAEHL_ABLAUF = ["Strahlung dringt durch das Fenster ins Rohr", "Sie ionisiert Gasatome, es entstehen freie Elektronen", "Die Elektronen werden zum Draht hin beschleunigt", "Sie ionisieren weitere Atome, eine Elektronenlawine entsteht", "Ein kurzer Stromstoß wird als Impuls gezählt"];
const ZAEHL_NACH: Frage[] = [
  { frage: "Wozu braucht das Zählrohr die hohe Spannung?", richtig: "Damit eine Lawine entsteht.", falsch: [WG("Damit das Rohr leuchtet.", "Das Rohr leuchtet nicht. Was müssen die Elektronen bekommen, um weitere Atome zu ionisieren?"), WG("Damit die Strahlung entsteht.", "Die Strahlung kommt vom Präparat. Wozu braucht man im Rohr die Spannung?")], hint: "Ein einzelnes Elektron wäre zu wenig für einen messbaren Strom.", erklaerung: "Die Hochspannung beschleunigt die Elektronen so stark, dass sie weitere Atome ionisieren. Die Lawine ergibt einen messbaren Impuls." },
  { frage: "Was zählt das Zählrohr?", richtig: "einzelne ionisierende Ereignisse", falsch: [WG("die Energie der Strahlung", "Ein Zählrohr gibt für jedes Ereignis den gleichen Impuls. Was misst es dann?"), WG("die Zahl der Kerne im Präparat", "Das Rohr sieht nur Strahlung, die hineinkommt. Was zählt es?")], hint: "Jeder Impuls entspricht einem Teilchen, das Gas ionisiert hat.", erklaerung: "Jedes Teilchen, das im Rohr ionisiert, erzeugt einen Impuls. Das Zählrohr zählt diese Ereignisse." },
  { frage: "Warum zählt das Zählrohr auch ohne Präparat einige Impulse?", richtig: "Natürliche Strahlung ist immer da.", falsch: [WG("Es zählt seine eigenen Fehler.", "Die Impulse kommen von echter Strahlung. Woher kommt sie ohne Präparat?"), WG("Das Rohr ist selbst radioaktiv.", "Das Rohr ist kaum radioaktiv. Woher kommt die Strahlung?")], hint: "Strahlung kommt aus dem Boden, der Luft und dem Weltall.", erklaerung: "Natürliche Strahlung aus Boden, Luft und Weltall ist immer da. Sie ergibt die Nullrate." },
  { frage: "Warum hat das Zählrohr vorn ein sehr dünnes Fenster?", richtig: "Damit α-Strahlung hineinkommt.", falsch: [WG("Damit man in das Rohr hineinsehen kann.", "Im Rohr gibt es nichts zu sehen. Welche Strahlung würde an einer dicken Wand scheitern?"), WG("Damit das Gas entweichen kann.", "Das Gas soll im Rohr bleiben. Wofür muss das Fenster dünn sein?")], hint: "Welche Strahlung wird schon von dünnen Schichten gestoppt?", erklaerung: "α-Strahlung wird schon von Papier gestoppt. Nur durch ein sehr dünnes Fenster gelangt sie ins Rohr." },
  { frage: "Warum zählt ein Zählrohr nicht jedes Teilchen, das es trifft?", richtig: "Nach jedem Impuls braucht es Pause.", falsch: [WG("Es zählt nur γ-Strahlung.", "Es zählt auch α- und β-Strahlung. Warum fehlen bei hohen Zählraten Impulse?"), WG("Es zählt nur jedes zweite Teilchen.", "Es gibt keine solche Regel. Was geschieht direkt nach einem Impuls?")], hint: "Was muss nach einer Elektronenlawine erst wieder geschehen?", erklaerung: "Nach jedem Impuls ist das Rohr für eine kurze Totzeit unempfindlich. Bei sehr hohen Zählraten fehlen deshalb Impulse." },
];
const zaehlS2 = reiheAufgabe(ZAEHL_ABLAUF, "Wie entsteht im Zählrohr ein Impuls? Bringe die Schritte in die richtige Reihenfolge.", "vom ersten zum letzten Schritt", "Womit beginnt alles, und was wird am Ende gezählt?", "Die Strahlung ionisiert das Gas, die Hochspannung erzeugt eine Lawine, der Stromstoß wird gezählt.", "zaehl 2", 4, ZAEHL_NACH);
const zaehlS3: Werk = (rng) => {
  const n0 = pick(rng, [18, 20, 24, 25, 30]);
  const t = pick(rng, [2, 5, 10]);
  const gesamt = pick(rng, [300, 450, 600, 800, 1200]) * t / 2;
  const roh = r2(gesamt / t);
  const netto = r2(roh - n0);
  return {
    intro: [T(`Vor einem Präparat zählt ein Zählrohr in ${t} Minuten ${deutsch(gesamt)} Impulse. Ohne Präparat beträgt die Nullrate ${n0} Impulse pro Minute.`)],
    steps: [
      schritt("Wie groß ist die gemessene Zählrate in Impulsen pro Minute?", [zahlFeld(roh, "", { label: "Zählrate in 1/min =", tolerance: 0.05, fehler: [{ wert: gesamt, frage: "Das sind alle Impulse in mehreren Minuten. Wie viele sind es in einer Minute?" }] })], "Teile die Zahl der Impulse durch die Messzeit.", `${deutsch(gesamt)} : ${t} min = ${deutsch(roh)} pro Minute`),
      schritt("Welche Zählrate kommt nur vom Präparat?", [zahlFeld(netto, "", { label: "Zählrate in 1/min =", tolerance: 0.05, fehler: [{ wert: r2(roh + n0), frage: "Die Nullrate ist in der Messung schon enthalten. Musst du sie addieren oder abziehen?" }] })], "Ziehe die Nullrate ab.", `${deutsch(roh)} − ${n0} = ${deutsch(netto)} pro Minute`),
    ],
    context: `zaehl 3 ${n0} ${t} ${gesamt}`,
  };
};

const SPEKTRUM = ["Infrarot", "sichtbares Licht", "UV-Strahlung", "Röntgenstrahlung", "γ-Strahlung"];
const VERWANDT_NACH: Frage[] = [
  { frage: "Was haben Licht, UV-, Röntgen- und γ-Strahlung gemeinsam?", richtig: "Alle sind elektromagnetisch.", falsch: [WG("Alle bestehen aus Elektronen.", "Elektronen sind β⁻-Strahlung. Woraus besteht Licht?"), WG("Alle entstehen im Atomkern.", "Licht entsteht in der Atomhülle. Was ist allen gemeinsam?")], hint: "Licht ist eine Welle aus elektrischem und magnetischem Feld.", erklaerung: "Alle sind elektromagnetische Strahlung. Sie unterscheiden sich in der Energie." },
  { frage: "Welche dieser Strahlungen ist ionisierend?", richtig: "Röntgenstrahlung", falsch: [WG("sichtbares Licht einer Lampe", "Licht hat zu wenig Energie, um Elektronen herauszuschlagen. Welche Strahlung hat mehr?"), WG("Infrarot", "Infrarot erwärmt nur. Welche Strahlung kann Elektronen herausschlagen?")], hint: "Je größer die Energie, desto eher wird ionisiert.", erklaerung: "Röntgenstrahlung hat genug Energie, um Elektronen aus Atomen zu schlagen. Licht und Infrarot nicht." },
  { frage: "Wodurch unterscheiden sich UV- und γ-Strahlung vor allem?", richtig: "durch ihre Energie", falsch: [WG("durch ihre Ladung", "Beide sind ungeladen. Was ist bei γ viel größer?"), WG("durch ihre Masse", "Beide haben keine Masse wie Teilchen. Was ist verschieden?")], hint: "Beide sind elektromagnetische Strahlung.", erklaerung: "UV- und γ-Strahlung sind elektromagnetische Strahlung, γ hat aber viel mehr Energie." },
  { frage: "Welche Strahlung hat die kleinste Energie?", richtig: "Infrarot", falsch: [WG("UV-Strahlung", "UV kann Sonnenbrand verursachen. Welche Strahlung erwärmt nur?"), WG("sichtbares Licht", "Licht hat mehr Energie als eine Strahlung, die man nur als Wärme spürt. Welche?")], hint: "Welche Strahlung spürt man nur als Wärme?", erklaerung: "Infrarotstrahlung hat die kleinste Energie der genannten Strahlungen. Man spürt sie als Wärme." },
  { frage: "Woher stammt die Energie der γ-Strahlung?", richtig: "aus dem Atomkern", falsch: [WG("aus der Atomhülle", "Licht und UV kommen aus der Hülle. Woher kommt die viel energiereichere γ-Strahlung?"), WG("aus der Sonne", "γ-Strahlung kommt aus radioaktiven Kernen. Wo entsteht sie?")], hint: "γ-Strahlung entsteht bei Kernumwandlungen.", erklaerung: "γ-Strahlung entsteht, wenn ein angeregter Atomkern Energie abgibt." },
];
const verwandtS1 = reiheAufgabe(SPEKTRUM, "Ordne die Strahlungen nach ihrer Energie.", "von der kleinsten zur größten Energie", "Welche Strahlung erwärmt nur, welche durchdringt sogar Blei kaum gestoppt?", "Die Energie steigt von Infrarot über Licht, UV und Röntgen bis zur γ-Strahlung.", "verwandt 1", 4, VERWANDT_NACH);
const ENTSTEHUNG: Karte[] = [
  K("sichtbares Licht einer Leuchtstoffröhre", 0, "Licht entsteht, wenn Elektronen in der Hülle auf eine niedrigere Bahn springen."), K("UV-Strahlung einer Höhensonne", 0, "Auch UV-Strahlung entsteht bei Sprüngen der Elektronen in der Hülle."),
  K("Röntgenstrahlung in der Röntgenröhre", 0, "Röntgenstrahlung entsteht, wenn schnelle Elektronen abgebremst werden oder in inneren Schalen der Hülle springen."),
  K("rotes Licht einer Neonlampe", 0, "Woher kommt das Licht einer Leuchtröhre?"),
  K("γ-Strahlung von Cobalt-60", 1, "γ-Strahlung entsteht, wenn ein angeregter Kern Energie abgibt."), K("γ-Strahlung nach einem α-Zerfall", 1, "Nach dem Zerfall ist der Tochterkern oft noch angeregt."),
  K("γ-Strahlung von Technetium-99m in der Medizin", 1, "Das m steht für einen angeregten Kern."),
];
const verwandtS2 = korbAufgabe(["entsteht in der Atomhülle", "entsteht im Atomkern"], ENTSTEHUNG, 5, "Wo entsteht die Strahlung?", "Licht, UV und Röntgen entstehen bei Elektronen, γ-Strahlung im Kern.",
  "Licht, UV und Röntgenstrahlung entstehen in der Hülle bzw. durch Elektronen. γ-Strahlung kommt aus angeregten Atomkernen.", "verwandt 2");
const WIRKUNG_POOL: Frage[] = [
  { frage: "Warum kann UV-Strahlung Sonnenbrand verursachen, sichtbares Licht aber nicht?", richtig: "UV hat mehr Energie.", falsch: [WG("UV-Strahlung ist heller.", "UV ist unsichtbar. Was ist bei UV größer als bei Licht?"), WG("UV-Strahlung ist wärmer.", "Wärme spürt man eher bei Infrarot. Was ist bei UV größer?")], hint: "Wovon hängt ab, ob Strahlung Moleküle in der Haut schädigt?", erklaerung: "UV-Strahlung hat mehr Energie als Licht und kann Moleküle in der Haut schädigen." },
  { frage: "Welche Strahlung dringt am tiefsten in den Körper ein?", richtig: "γ-Strahlung", falsch: [WG("UV-Strahlung", "UV dringt nur in die oberste Hautschicht. Welche Strahlung ist am durchdringendsten?"), WG("sichtbares Licht", "Licht kommt nur wenig in die Haut. Welche Strahlung durchdringt den Körper?")], hint: "Welche Strahlung wird erst von dickem Blei geschwächt?", erklaerung: "γ-Strahlung durchdringt den Körper fast vollständig. Sie kann überall im Körper Zellen schädigen." },
  { frage: "Warum schützt eine Sonnencreme vor UV, aber nicht vor Röntgenstrahlung?", richtig: "Röntgenstrahlung geht hindurch.", falsch: [WG("Röntgenstrahlung ist ungefährlich.", "Röntgenstrahlung ist ionisierend. Warum hilft die Creme nicht?"), WG("Sonnencreme zieht Röntgenstrahlung an.", "Die Creme zieht nichts an. Wie dick müsste eine Schutzschicht für Röntgen sein?")], hint: "Wie durchdringend ist Röntgenstrahlung?", erklaerung: "Röntgenstrahlung ist viel energiereicher und durchdringt eine dünne Cremeschicht. Dafür braucht man Blei." },
  { frage: "Welche Strahlung nutzt man, um Knochenbrüche sichtbar zu machen?", richtig: "Röntgenstrahlung", falsch: [WG("Infrarotstrahlung", "Infrarot kommt nicht durch den Körper. Welche Strahlung durchdringt Weichteile, aber nicht Knochen?"), WG("UV-Strahlung", "UV kommt kaum durch die Haut. Welche Strahlung durchdringt den Körper?")], hint: "Die Strahlung muss Weichteile durchdringen, von Knochen aber stärker geschwächt werden.", erklaerung: "Röntgenstrahlung durchdringt Weichteile gut, Knochen schwächen sie stärker. So werden Knochen sichtbar." },
  { frage: "Warum ist Infrarotstrahlung nicht ionisierend?", richtig: "Ihre Energie reicht nicht aus.", falsch: [WG("Weil sie aus dem Atomkern kommt.", "Infrarot entsteht nicht im Kern. Woran liegt es, dass sie nicht ionisiert?"), WG("Weil sie Stoffe gar nicht erreicht.", "Infrarot erwärmt Stoffe, erreicht sie also. Was fehlt ihr zum Ionisieren?")], hint: "Ionisieren braucht eine Mindestenergie.", erklaerung: "Infrarotstrahlung hat zu wenig Energie, um Elektronen herauszuschlagen. Sie erwärmt Stoffe nur." },
  { frage: "Was haben Röntgen- und γ-Strahlung in ihrer Wirkung auf den Körper gemeinsam?", richtig: "Beide durchdringen den Körper und ionisieren.", falsch: [WG("Beide werden von der Haut gestoppt.", "Mit Röntgenstrahlung sieht man Knochen. Wird sie dann von der Haut gestoppt?"), WG("Beide erwärmen nur, ohne zu ionisieren.", "Beide haben sehr viel Energie. Was können sie in Zellen anrichten?")], hint: "Mit beiden Strahlungen kann man durch den Körper hindurch messen.", erklaerung: "Röntgen- und γ-Strahlung durchdringen den Körper und ionisieren dabei. Beide können Zellen schädigen." },
];
const verwandtS3 = pool2(WIRKUNG_POOL);

// ---------------------------------------------------------------------------
// 3.4 Radioaktiver Zerfall

const ALPHA_MUTTER: Nuklid[] = [{ A: 238, Z: 92 }, { A: 235, Z: 92 }, { A: 226, Z: 88 }, { A: 222, Z: 86 }, { A: 210, Z: 84 }, { A: 239, Z: 94 }, { A: 230, Z: 90 }, { A: 218, Z: 84 }, { A: 234, Z: 92 }, { A: 212, Z: 83 }];
const BETA_MUTTER: Nuklid[] = [{ A: 14, Z: 6 }, { A: 3, Z: 1 }, { A: 60, Z: 27 }, { A: 90, Z: 38 }, { A: 131, Z: 53 }, { A: 137, Z: 55 }, { A: 40, Z: 19 }, { A: 24, Z: 11 }, { A: 214, Z: 82 }, { A: 234, Z: 90 }];
const gleichungAufgabe = (stufe: Level, liste: Nuklid[], art: ZerfallArt, tag: string): Werk => (rng) => {
  const m = pick(rng, liste);
  const a = zerfallGleichung({ stufe, mutter: m, art }, rng);
  return { intro: a.intro, steps: a.steps, context: `${tag} ${m.A} ${m.Z}` };
};
const gleichungS1 = gleichungAufgabe(1, ALPHA_MUTTER, "alpha", "gleichung 1");
const gleichungS2 = gleichungAufgabe(2, BETA_MUTTER, "beta-", "gleichung 2");
const KETTEN: { start: Nuklid; folge: ZerfallArt[] }[] = [
  { start: { A: 238, Z: 92 }, folge: ["alpha", "beta-", "beta-"] }, { start: { A: 234, Z: 92 }, folge: ["alpha", "alpha", "alpha"] },
  { start: { A: 226, Z: 88 }, folge: ["alpha", "alpha", "alpha"] }, { start: { A: 218, Z: 84 }, folge: ["alpha", "beta-", "beta-"] },
  { start: { A: 214, Z: 82 }, folge: ["beta-", "beta-", "alpha"] }, { start: { A: 210, Z: 82 }, folge: ["beta-", "beta-", "alpha"] },
  { start: { A: 232, Z: 90 }, folge: ["alpha", "beta-", "beta-"] }, { start: { A: 228, Z: 90 }, folge: ["alpha", "alpha", "alpha"] },
  { start: { A: 235, Z: 92 }, folge: ["alpha", "beta-", "alpha"] }, { start: { A: 222, Z: 86 }, folge: ["alpha", "alpha", "beta-"] },
];
const gleichungS3: Werk = (rng) => {
  const k = pick(rng, KETTEN);
  const a = zerfallReihe(k, rng);
  return { intro: a.intro, steps: a.steps, context: `gleichung 3 ${k.start.A} ${k.folge.join(",")}` };
};

/** Ausschnitte der Nuklidkarte: [Z, N, Name, Zerfall, Halbwertszeit] */
type Zelle = { Z: number; N: number; name: string; art: Art; T?: string };
const KARTEN: Zelle[][] = [
  [
    { Z: 5, N: 5, name: "B-10", art: "stabil" }, { Z: 5, N: 6, name: "B-11", art: "stabil" }, { Z: 5, N: 7, name: "B-12", art: "beta-", T: "20 ms" },
    { Z: 6, N: 5, name: "C-11", art: "beta+", T: "20 min" }, { Z: 6, N: 6, name: "C-12", art: "stabil" }, { Z: 6, N: 7, name: "C-13", art: "stabil" }, { Z: 6, N: 8, name: "C-14", art: "beta-", T: "5730 a" }, { Z: 6, N: 9, name: "C-15", art: "beta-", T: "2,4 s" },
    { Z: 7, N: 6, name: "N-13", art: "beta+", T: "10 min" }, { Z: 7, N: 7, name: "N-14", art: "stabil" }, { Z: 7, N: 8, name: "N-15", art: "stabil" }, { Z: 7, N: 9, name: "N-16", art: "beta-", T: "7,1 s" },
    { Z: 8, N: 7, name: "O-15", art: "beta+", T: "2,0 min" }, { Z: 8, N: 8, name: "O-16", art: "stabil" }, { Z: 8, N: 9, name: "O-17", art: "stabil" },
  ],
  [
    { Z: 10, N: 10, name: "Ne-20", art: "stabil" }, { Z: 10, N: 11, name: "Ne-21", art: "stabil" }, { Z: 10, N: 12, name: "Ne-22", art: "stabil" }, { Z: 10, N: 13, name: "Ne-23", art: "beta-", T: "37 s" },
    { Z: 11, N: 10, name: "Na-21", art: "beta+", T: "22 s" }, { Z: 11, N: 11, name: "Na-22", art: "beta+", T: "2,6 a" }, { Z: 11, N: 12, name: "Na-23", art: "stabil" }, { Z: 11, N: 13, name: "Na-24", art: "beta-", T: "15 h" },
    { Z: 12, N: 11, name: "Mg-23", art: "beta+", T: "11 s" }, { Z: 12, N: 12, name: "Mg-24", art: "stabil" }, { Z: 12, N: 13, name: "Mg-25", art: "stabil" }, { Z: 12, N: 14, name: "Mg-26", art: "stabil" }, { Z: 12, N: 15, name: "Mg-27", art: "beta-", T: "9,5 min" },
  ],
];
const zellText = (c: Zelle) => (c.art === "stabil" ? `${c.name} stabil` : `${c.name} ${c.art === "beta-" ? "$\\beta^-$" : "$\\beta^+$"} ${c.T}`);
const kartenTabelle = (karte: Zelle[]): Content => {
  const zs = [...new Set(karte.map((c) => c.Z))].sort((a, b) => b - a);
  const ns = [...new Set(karte.map((c) => c.N))].sort((a, b) => a - b);
  return tab(["Z \\ N", ...ns.map(String)], zs.map((z) => [String(z), ...ns.map((n) => { const c = karte.find((x) => x.Z === z && x.N === n); return c ? zellText(c) : ""; })]));
};
const karteS1: Werk = (rng) => {
  const ki = Math.floor(rng() * KARTEN.length);
  const karte = KARTEN[ki]!;
  const [c, d] = sample(rng, karte, 2) as [Zelle, Zelle];
  const nachbarn = karte.filter((x) => x !== c && (Math.abs(x.Z - c.Z) + Math.abs(x.N - c.N) === 1 || (x.Z === c.N && x.N === c.Z))).slice(0, 2);
  const falsch = (nachbarn.length >= 2 ? nachbarn : sample(rng, karte.filter((x) => x !== c), 2)).map((x) => WG(x.name, `${x.name} hat ${x.Z} Protonen und ${x.N} Neutronen. Gesucht sind ${c.Z} und ${c.N}.`));
  const istStabil = d.art === "stabil";
  return {
    intro: [T("Ausschnitt aus der Nuklidkarte (Zeilen: Protonenzahl Z, Spalten: Neutronenzahl N):"), kartenTabelle(karte)],
    steps: [
      schritt(`Welches Nuklid hat ${c.Z} Protonen und ${c.N} Neutronen?`, [wahl(rng, c.name, falsch)], "Gehe in die Zeile der Protonenzahl und in die Spalte der Neutronenzahl.", `Zeile Z = ${c.Z}, Spalte N = ${c.N}: ${c.name}.`),
      schritt(`Ist ${d.name} stabil?`, [wahl(rng, istStabil ? "Ja, es ist stabil." : "Nein, es zerfällt.", [WG(istStabil ? "Nein, es zerfällt." : "Ja, es ist stabil.", `Was steht im Feld von ${d.name}?`)])], `Suche ${d.name} in der Karte. Steht dort „stabil“ oder eine Zerfallsart?`, `${zellText(d)}.`),
    ],
    context: `karte 1 ${ki} ${c.name} ${d.name}`,
  };
};
const karteS2: Werk = (rng) => {
  const ki = Math.floor(rng() * KARTEN.length);
  const karte = KARTEN[ki]!;
  const radio = karte.filter((x) => x.art !== "stabil");
  const [c] = sample(rng, radio, 1) as [Zelle];
  const artText = (a: Art) => (a === "beta-" ? "β⁻-Zerfall" : a === "beta+" ? "β⁺-Zerfall" : a === "alpha" ? "α-Zerfall" : "stabil");
  const tFalsch = sample(rng, radio.filter((x) => x.T !== c.T), 2).map((x) => WG(x.T!, `${x.T} gehört zu ${x.name}. Was steht bei ${c.name}?`));
  return {
    intro: [T("Ausschnitt aus der Nuklidkarte (Zeilen: Protonenzahl Z, Spalten: Neutronenzahl N):"), kartenTabelle(karte)],
    steps: [
      schritt(`Wie zerfällt ${c.name}?`, [wahl(rng, artText(c.art), (["beta-", "beta+", "alpha"] as Art[]).filter((a) => a !== c.art).map((a) => WG(artText(a), `Was steht im Feld von ${c.name}?`)))], `Suche ${c.name} in der Karte.`, `${zellText(c)}: ${artText(c.art)}.`),
      schritt(`Wie groß ist die Halbwertszeit von ${c.name}?`, [wahl(rng, c.T!, tFalsch)], `Die Halbwertszeit steht im Feld von ${c.name}.`, `${c.name}: ${c.T}.`),
    ],
    context: `karte 2 ${ki} ${c.name}`,
  };
};
const karteS3: Werk = (rng) => {
  const ki = Math.floor(rng() * KARTEN.length);
  const karte = KARTEN[ki]!;
  const radio = karte.filter((x) => x.art !== "stabil" && karte.some((y) => y.Z === x.Z + (x.art === "beta-" ? 1 : -1) && y.N === x.N + (x.art === "beta-" ? -1 : 1)));
  const steps = sample(rng, radio, 2).map((c) => {
    const ziel = karte.find((y) => y.Z === c.Z + (c.art === "beta-" ? 1 : -1) && y.N === c.N + (c.art === "beta-" ? -1 : 1))!;
    const falsch = karte.filter((y) => y !== ziel && y !== c && Math.abs(y.Z - c.Z) <= 1 && Math.abs(y.N - c.N) <= 1).slice(0, 2).map((y) => WG(y.name, c.art === "beta-" ? "Beim β⁻-Zerfall wird ein Neutron zum Proton: eine Zeile nach oben, eine Spalte nach links. Landest du dort?" : "Beim β⁺-Zerfall wird ein Proton zum Neutron: eine Zeile nach unten, eine Spalte nach rechts. Landest du dort?"));
    return schritt(`${c.name} zerfällt durch ${c.art === "beta-" ? "β⁻" : "β⁺"}-Zerfall. Welches Nuklid entsteht?`, [wahl(rng, ziel.name, falsch.length ? falsch : [WG(c.name, "Der Kern wandelt sich um. Bleibt er dasselbe Nuklid?")])],
      c.art === "beta-" ? "Ein Neutron wird zum Proton: Z wird um 1 größer, N um 1 kleiner." : "Ein Proton wird zum Neutron: Z wird um 1 kleiner, N um 1 größer.", `${c.name} → ${ziel.name} (${ziel.art === "stabil" ? "stabil" : "radioaktiv"})`);
  });
  return { intro: [T("Ausschnitt aus der Nuklidkarte (Zeilen: Protonenzahl Z, Spalten: Neutronenzahl N):"), kartenTabelle(karte)], steps, context: `karte 3 ${ki} ${steps.map((s) => s.instruction.slice(0, 6)).join("|")}` };
};

const URAN_REIHE: { n: Nuklid; name: string; art: ZerfallArt | "stabil" }[] = [
  { n: { A: 238, Z: 92 }, name: "Uran-238", art: "alpha" }, { n: { A: 234, Z: 90 }, name: "Thorium-234", art: "beta-" }, { n: { A: 234, Z: 91 }, name: "Protactinium-234", art: "beta-" },
  { n: { A: 234, Z: 92 }, name: "Uran-234", art: "alpha" }, { n: { A: 230, Z: 90 }, name: "Thorium-230", art: "alpha" }, { n: { A: 226, Z: 88 }, name: "Radium-226", art: "alpha" },
  { n: { A: 222, Z: 86 }, name: "Radon-222", art: "alpha" }, { n: { A: 218, Z: 84 }, name: "Polonium-218", art: "alpha" }, { n: { A: 214, Z: 82 }, name: "Blei-214", art: "beta-" },
  { n: { A: 214, Z: 83 }, name: "Bismut-214", art: "beta-" }, { n: { A: 214, Z: 84 }, name: "Polonium-214", art: "alpha" }, { n: { A: 210, Z: 82 }, name: "Blei-210", art: "beta-" },
  { n: { A: 210, Z: 83 }, name: "Bismut-210", art: "beta-" }, { n: { A: 210, Z: 84 }, name: "Polonium-210", art: "alpha" }, { n: { A: 206, Z: 82 }, name: "Blei-206", art: "stabil" },
];
const reiheS1: Werk = (rng) => {
  const steps = sample(rng, URAN_REIHE.slice(0, -1).map((_, i) => i), 2).sort((a, b) => a - b).map((i) => {
    const c = URAN_REIHE[i]!, d = URAN_REIHE[i + 1]!;
    const art = c.art as ZerfallArt;
    const andere = art === "alpha" ? tochter(c.n, "beta-") : tochter(c.n, "alpha");
    const falsch = [WG(ntex(andere), art === "alpha" ? "Das wäre ein β⁻-Zerfall. Was ändert sich beim α-Zerfall?" : "Das wäre ein α-Zerfall. Was ändert sich beim β⁻-Zerfall?"),
      WG(ntex({ A: c.n.A, Z: c.n.Z - 1 }), "Beim β⁻-Zerfall steigt die Ordnungszahl, beim α-Zerfall sinkt sie um 2. Passt diese Änderung zu einer der beiden?")];
    return schritt(`In der Uran-Radium-Reihe zerfällt ${c.name} ${ntex(c.n)} durch ${art === "alpha" ? "α" : "β⁻"}-Zerfall. Welcher Kern entsteht?`, [wahl(rng, ntex(d.n), falsch)],
      art === "alpha" ? "α: Massenzahl − 4, Ordnungszahl − 2." : "β⁻: Massenzahl gleich, Ordnungszahl + 1.", `${ntex(c.n)} → ${ntex(d.n)} (${d.name})`);
  });
  return { intro: [], steps, context: `reihe 1 ${steps.map((s) => s.instruction.slice(32, 50)).join("|")}` };
};
const reiheS2: Werk = (rng) => {
  const i = Math.floor(rng() * (URAN_REIHE.length - 4));
  const folge = URAN_REIHE.slice(i, i + 4).map((x) => x.art as ZerfallArt);
  const a = zerfallReihe({ start: URAN_REIHE[i]!.n, folge }, rng);
  return { intro: [T(`Ein Stück der Uran-Radium-Reihe beginnt bei ${URAN_REIHE[i]!.name}.`), ...a.intro], steps: a.steps, context: `reihe 2 ${i}` };
};
const REIHEN = [
  { s: "Uran-238", m: { A: 238, Z: 92 }, e: "Blei-206", t: { A: 206, Z: 82 } }, { s: "Thorium-232", m: { A: 232, Z: 90 }, e: "Blei-208", t: { A: 208, Z: 82 } },
  { s: "Uran-235", m: { A: 235, Z: 92 }, e: "Blei-207", t: { A: 207, Z: 82 } }, { s: "Radium-226", m: { A: 226, Z: 88 }, e: "Blei-206", t: { A: 206, Z: 82 } },
  { s: "Radon-222", m: { A: 222, Z: 86 }, e: "Blei-206", t: { A: 206, Z: 82 } }, { s: "Thorium-230", m: { A: 230, Z: 90 }, e: "Blei-206", t: { A: 206, Z: 82 } },
  { s: "Uran-234", m: { A: 234, Z: 92 }, e: "Blei-206", t: { A: 206, Z: 82 } }, { s: "Radium-228", m: { A: 228, Z: 88 }, e: "Blei-208", t: { A: 208, Z: 82 } },
  { s: "Thorium-234", m: { A: 234, Z: 90 }, e: "Blei-206", t: { A: 206, Z: 82 } }, { s: "Protactinium-234", m: { A: 234, Z: 91 }, e: "Blei-206", t: { A: 206, Z: 82 } },
  { s: "Radium-224", m: { A: 224, Z: 88 }, e: "Blei-208", t: { A: 208, Z: 82 } }, { s: "Radon-220", m: { A: 220, Z: 86 }, e: "Blei-208", t: { A: 208, Z: 82 } },
  { s: "Actinium-227", m: { A: 227, Z: 89 }, e: "Blei-207", t: { A: 207, Z: 82 } }, { s: "Plutonium-239", m: { A: 239, Z: 94 }, e: "Blei-207", t: { A: 207, Z: 82 } },
  { s: "Neptunium-237", m: { A: 237, Z: 93 }, e: "Bismut-209", t: { A: 209, Z: 83 } }, { s: "Polonium-218", m: { A: 218, Z: 84 }, e: "Blei-206", t: { A: 206, Z: 82 } },
  { s: "Bismut-214", m: { A: 214, Z: 83 }, e: "Blei-206", t: { A: 206, Z: 82 } }, { s: "Blei-210", m: { A: 210, Z: 82 }, e: "Blei-206", t: { A: 206, Z: 82 } },
  { s: "Thorium-228", m: { A: 228, Z: 90 }, e: "Blei-208", t: { A: 208, Z: 82 } }, { s: "Radium-223", m: { A: 223, Z: 88 }, e: "Blei-207", t: { A: 207, Z: 82 } },
] as const;
const reiheS3: Werk = (rng) => {
  const r = pick(rng, REIHEN);
  const na = (r.m.A - r.t.A) / 4;
  const nb = r.t.Z - (r.m.Z - 2 * na);
  return {
    intro: [T(`Die Zerfallsreihe von ${r.s} ${ntex(r.m)} endet beim stabilen Kern ${r.e} ${ntex(r.t)}. Dazwischen gibt es nur α- und β⁻-Zerfälle.`)],
    steps: [
      schritt("Wie viele α-Zerfälle gibt es in der Reihe?", [zahlFeld(na, "", { label: "α-Zerfälle:", tolerance: 0, fehler: [{ wert: r.m.A - r.t.A, frage: "Das ist die Abnahme der Massenzahl. Um wie viel sinkt sie bei einem einzigen α-Zerfall?" }] })],
        "Nur der α-Zerfall ändert die Massenzahl, jedes Mal um 4.", `(${r.m.A} − ${r.t.A}) : 4 = ${na}`),
      schritt("Wie viele β⁻-Zerfälle gibt es in der Reihe?", [zahlFeld(nb, "", { label: "β⁻-Zerfälle:", tolerance: 0, fehler: [{ wert: r.m.Z - r.t.Z, frage: "Die α-Zerfälle senken die Ordnungszahl schon stark. Wie viele β⁻-Zerfälle müssen sie wieder anheben?" }] })],
        "Jeder α-Zerfall senkt Z um 2, jeder β⁻-Zerfall hebt Z um 1. Wo landet Z nach allen α-Zerfällen?", `Nach ${na} α-Zerfällen: Z = ${r.m.Z} − ${2 * na} = ${r.m.Z - 2 * na}. Bis ${r.t.Z} fehlen ${nb}: ${nb} β⁻-Zerfälle.`),
    ],
    context: `reihe 3 ${r.s}`,
  };
};

const HWZ = [
  { s: "Iod-131", T: 8, e: "d", eh: "Tage", ed: "Tagen" }, { s: "Radon-222", T: 3.8, e: "d", eh: "Tage", ed: "Tagen" }, { s: "Fluor-18", T: 110, e: "min", eh: "Minuten", ed: "Minuten" }, { s: "Natrium-24", T: 15, e: "h", eh: "Stunden", ed: "Stunden" },
  { s: "Cobalt-60", T: 5.3, e: "a", eh: "Jahre", ed: "Jahren" }, { s: "Caesium-137", T: 30, e: "a", eh: "Jahre", ed: "Jahren" }, { s: "Polonium-210", T: 138, e: "d", eh: "Tage", ed: "Tagen" }, { s: "Technetium-99m", T: 6, e: "h", eh: "Stunden", ed: "Stunden" },
] as const;
const ANTEIL_TEXT = (n: number) => ["", "die Hälfte", "ein Viertel", "ein Achtel", "ein Sechzehntel", "ein Zweiunddreißigstel"][n]!;
const hwzS1: Werk = (rng) => {
  const steps = sample(rng, [1, 2, 3, 4], 2).map((n) => {
    const h = pick(rng, HWZ);
    const t = r3(n * h.T);
    const p = r2(100 / 2 ** n);
    return schritt(`${h.s} hat eine Halbwertszeit von ${deutsch(h.T)} ${h.ed}. Welcher Anteil der Kerne ist nach ${deutsch(t)} ${h.ed} noch nicht zerfallen?`, [zahlFeld(p, "%", { label: "Anteil =", tolerance: 0.01, fehler: [{ wert: Math.max(0, 100 - 50 * n), frage: "Die Kerne nehmen nicht gleichmäßig ab. Was geschieht in jeder Halbwertszeit mit dem Rest?" }, { wert: r2(100 - 100 / 2 ** n), frage: "Das ist der zerfallene Anteil. Gefragt ist der Rest." }] })],
      "Wie viele Halbwertszeiten sind vergangen? In jeder halbiert sich der Rest.", `${deutsch(t)} ${h.eh} sind ${n} Halbwertszeit${n > 1 ? "en" : ""}. Übrig ist ${ANTEIL_TEXT(n)}: ${deutsch(p)} %.`);
  });
  return { intro: [], steps, context: `hwz 1 ${steps.map((s) => s.instruction.slice(0, 40)).join("|")}` };
};
const hwzS2: Werk = (rng) => {
  const h = pick(rng, HWZ);
  const n = pick(rng, [2, 3, 4, 5]);
  const m0 = pick(rng, [8, 16, 32, 64, 80, 96, 128]);
  const m = r3(m0 / 2 ** n);
  const t = r3(n * h.T);
  return {
    intro: [T(`Eine Probe enthält ${m0} mg ${h.s}. Die Halbwertszeit beträgt ${deutsch(h.T)} ${h.eh}.`)],
    steps: [
      schritt(`Wie viele Halbwertszeiten sind nach ${deutsch(t)} ${h.ed} vergangen?`, [zahlFeld(n, "", { label: "Anzahl =", tolerance: 0 })], "Teile die Zeit durch die Halbwertszeit.", `${deutsch(t)} : ${deutsch(h.T)} = ${n}`),
      schritt(`Wie viel ${h.s} ist dann noch vorhanden?`, [zahlFeld(m, "mg", { label: "$m =$", relTolerance: 0.01, fehler: [{ wert: r3(m0 / (2 * n)), frage: "Du hast durch 2 · n geteilt. In jeder Halbwertszeit halbiert sich aber der Rest. Wie oft wird halbiert?" }, { wert: r3(m0 - m0 / 2 ** n), frage: "Das ist die zerfallene Menge. Wie viel ist noch da?" }] })],
        "In jeder Halbwertszeit halbiert sich die vorhandene Menge.", `${m0} mg ${Array(n).fill(": 2").join(" ")} = ${deutsch(m)} mg`),
    ],
    context: `hwz 2 ${h.s} ${n} ${m0}`,
  };
};
const hwzS3: Werk = (rng) => {
  const h = pick(rng, HWZ);
  const n = pick(rng, [3, 4, 5]);
  const p = r2(100 / 2 ** n);
  const t = r3(n * h.T);
  return {
    intro: [T(`${h.s} hat eine Halbwertszeit von ${deutsch(h.T)} ${h.ed}. Ein Präparat soll gelagert werden, bis nur noch ${deutsch(p)} % der Kerne übrig sind.`)],
    steps: [
      schritt("Wie viele Halbwertszeiten sind dafür nötig?", [zahlFeld(n, "", { label: "Anzahl =", tolerance: 0, fehler: [{ wert: Math.round(100 / p), frage: "Das ist der Kehrwert des Anteils. Wie oft musst du 100 % halbieren?" }] })], "Halbiere 100 % so oft, bis du beim Anteil ankommst.", `100 % → ${[...Array(n)].map((_, i) => `${deutsch(r2(100 / 2 ** (i + 1)))} %`).join(" → ")}: ${n} Halbwertszeiten`),
      schritt("Wie lange muss das Präparat gelagert werden?", [zahlFeld(t, h.e, { label: "$t =$", relTolerance: 0.01, fehler: [{ wert: h.T, frage: "Das ist eine einzige Halbwertszeit. Wie viele brauchst du?" }] })], "Multipliziere die Anzahl mit der Halbwertszeit.", `t = ${n} · ${deutsch(h.T)} ${h.eh} = ${deutsch(t)} ${h.eh}`),
    ],
    context: `hwz 3 ${h.s} ${n}`,
  };
};

const abklingBild = (a0: number, T: number, tmax: number, step: number, ystep: number, extra: Partial<Extract<Content, { t: "coord" }>> = {}): Content =>
  ({ t: "coord", xMin: 0, xMax: tmax, xStep: step, yMin: 0, yMax: Math.ceil((a0 * 1.1) / ystep) * ystep, yStep: ystep, xLabel: "t in min", yLabel: "A in Bq", grid: true, graphs: [{ fn: `${a0}*exp(-${r3(Math.LN2 / T)}*x)`, domain: [0, tmax] }], ...extra }) as Content;
const abklingS1: Werk = (rng) => {
  const th = pick(rng, [2, 3, 4, 5, 6, 8, 10]);
  const a0 = pick(rng, [400, 600, 800, 1000, 1200]);
  const tmax = th * 4;
  const st = th <= 4 ? 1 : 2;
  const ys = a0 >= 1000 ? 100 : 50;
  return {
    intro: [T(`Die Kurve zeigt, wie die Aktivität eines radioaktiven Präparats abnimmt.`), abklingBild(a0, th, tmax, st, ys)],
    steps: [
      schritt("Lies die Anfangsaktivität ab.", [zahlFeld(a0, "Bq", { label: "$A_0 =$", tolerance: ys / 2 })], "Wo beginnt die Kurve bei t = 0?", `Die Kurve beginnt bei ${deutsch(a0)} Bq.`),
      schritt("Lies die Halbwertszeit ab.", [zahlFeld(th, "min", { label: "$T_{1/2} =$", tolerance: st / 2, fehler: [{ wert: 2 * th, frage: "Hier ist die Aktivität schon auf ein Viertel gesunken. Wann ist es die Hälfte?" }] })], `Wann ist die Aktivität auf die Hälfte, also ${deutsch(a0 / 2)} Bq, gesunken?`, `Bei ${th} min ist die Aktivität auf ${deutsch(a0 / 2)} Bq gesunken.`),
    ],
    context: `abkling 1 ${th} ${a0}`,
  };
};
const abklingS2: Werk = (rng) => {
  const th = pick(rng, [2, 3, 4, 5]);
  const a0 = pick(rng, [640, 800, 960, 1280, 1600]);
  const ts = [0, 1, 2, 3, 4].map((k) => k * th);
  const werte = ts.map((t) => Math.round(a0 * 0.5 ** (t / th)));
  return {
    intro: [T("Die Aktivität einer Probe wurde regelmäßig gemessen."), tab(["t in min", ...ts.map(String)], [["A in Bq", ...werte.map((w) => deutsch(w))]])],
    steps: [
      schritt("Bestimme aus der Tabelle die Halbwertszeit.", [zahlFeld(th, "min", { label: "$T_{1/2} =$", tolerance: 0, fehler: [{ wert: ts[ts.length - 1]!, frage: "Das ist die ganze Messzeit. Nach welcher Zeit ist die Aktivität erstmals halbiert?" }] })], "Nach welcher Zeit ist die Aktivität jeweils halbiert?", `Von ${deutsch(werte[0]!)} Bq auf ${deutsch(werte[1]!)} Bq dauert es ${th} min.`),
      schritt(`Welche Aktivität erwartest du nach ${5 * th} min?`, [zahlFeld(Math.round(werte[4]! / 2), "Bq", { label: "$A =$", tolerance: 1, fehler: [{ wert: werte[4]! - (werte[3]! - werte[4]!), frage: "Die Aktivität nimmt nicht jedes Mal um denselben Betrag ab. Was geschieht in jeder Halbwertszeit?" }] })],
        "Eine weitere Halbwertszeit halbiert den letzten Wert.", `${deutsch(werte[4]!)} Bq : 2 = ${deutsch(Math.round(werte[4]! / 2))} Bq`),
      schritt("Wie sieht der Graph der Messwerte aus?", [wahl(rng, "Er fällt erst steil, dann immer flacher.", [
        WG("Er fällt gleichmäßig wie eine Gerade.", "Vergleiche, um wie viel Bq die Aktivität in jedem Abschnitt sinkt. Ist das immer gleich viel?"),
        WG("Er fällt erst flach, dann immer steiler.", "Wann sinkt die Aktivität um die meisten Becquerel: am Anfang oder am Ende?"),
      ])], "Um wie viel sinkt die Aktivität am Anfang, um wie viel am Ende?", "In jeder Halbwertszeit halbiert sich die Aktivität. Am Anfang sinkt sie um viele Becquerel, später um immer weniger: Der Graph fällt erst steil, dann flach."),
    ],
    context: `abkling 2 ${th} ${a0}`,
  };
};
const abklingS3: Werk = (rng) => {
  const th = pick(rng, [2, 3, 4, 5, 6]);
  const n0 = pick(rng, [20, 25, 30, 40]);
  const r0 = pick(rng, [640, 800, 960, 1280]);
  const ts = [0, 1, 2, 3].map((k) => k * th);
  const roh = ts.map((t) => Math.round(r0 * 0.5 ** (t / th)) + n0);
  return {
    intro: [T(`Ein Zählrohr misst die Zählrate eines Präparats. Die Nullrate beträgt ${n0} Impulse pro Minute.`), tab(["t in min", ...ts.map(String)], [["Zählrate in 1/min", ...roh.map((w) => deutsch(w))]])],
    steps: [
      schritt("Berechne die Zählrate des Präparats zu Beginn und bei der zweiten Messung.", [
        zahlFeld(r0, "", { label: `bei 0 min:`, tolerance: 0.5, fehler: [{ wert: roh[0]!, frage: "Darin steckt noch die Nullrate. Was musst du abziehen?" }] }),
        zahlFeld(roh[1]! - n0, "", { label: `bei ${th} min:`, tolerance: 0.5, fehler: [{ wert: roh[1]!, frage: "Darin steckt noch die Nullrate. Was musst du abziehen?" }] }),
      ], "Ziehe von jeder Messung die Nullrate ab.", `${deutsch(roh[0]!)} − ${n0} = ${deutsch(r0)}\n${deutsch(roh[1]!)} − ${n0} = ${deutsch(roh[1]! - n0)}`),
      schritt("Wie groß ist die Halbwertszeit?", [zahlFeld(th, "min", { label: "$T_{1/2} =$", tolerance: 0, fehler: [{ wert: 2 * th, frage: "Mit den korrigierten Werten halbiert sich die Zählrate schneller. Wann ist sie zum ersten Mal halbiert?" }] })],
        "Nach welcher Zeit hat sich die korrigierte Zählrate halbiert?", `${deutsch(r0)} → ${deutsch(roh[1]! - n0)}: halbiert nach ${th} min.`),
      schritt("Warum muss die Nullrate vor der Auswertung abgezogen werden?", [wahl(rng, "Sonst wirkt die Halbwertszeit zu lang.", [
        WG("Sonst wirkt die Halbwertszeit zu kurz.", "Die Nullrate ist immer dabei und sinkt nicht. Sinkt die gemessene Zählrate dann schneller oder langsamer?"),
        WG("Die Nullrate ändert die Halbwertszeit nicht.", "Halbiert sich die rohe Zählrate in derselben Zeit wie die korrigierte? Rechne nach."),
      ])], "Halbiert sich die rohe Zählrate genauso schnell wie die korrigierte?", "Die Nullrate bleibt immer gleich. Ohne Abzug sinkt die gemessene Zählrate langsamer, die Halbwertszeit wirkt zu lang."),
    ],
    context: `abkling 3 ${th} ${n0} ${r0}`,
  };
};

const fAkt = () => F("A = N / t", "N/t", ["A", "N", "t"], [
  { gleichung: "A = N · t", grund: "In längerer Zeit gibt es bei gleicher Aktivität mehr Zerfälle. Passt das, wenn t im Zähler steht?" },
  { gleichung: "A = t / N", grund: "Mehr Zerfälle in derselben Zeit bedeuten eine größere Aktivität. Passt das, wenn N im Nenner steht?" },
], undefined, "Die Aktivität gibt an, wie viele Kerne in einer Sekunde zerfallen.");
const aktS1: Werk = (rng) => {
  const a = pick(rng, [20, 50, 80, 120, 200, 250, 400]);
  const t = pick(rng, [10, 20, 30, 60]);
  const probe = pick(rng, ["In einer Gesteinsprobe", "In einem Schulpräparat", "In einer Bodenprobe", "In einer Probe Kaliumsalz"]);
  return rechne({
    kontext: `akt 1 ${a} ${t} ${probe.slice(0, 12)}`,
    aufgabe: `${probe} zerfallen in ${t} s insgesamt ${deutsch(a * t)} Kerne. Wie groß ist die Aktivität?`,
    gegeben: [G("N", "Zahl der Zerfälle", a * t, ""), G("t", "Zeit", t, "s")],
    gesucht: ["A", "Aktivität", "Bq"], formel: fAkt(), antwort: "Die Aktivität beträgt {wert}.",
  }, 1, rng);
};
const aktS2: Werk = (rng) => {
  const h = pick(rng, HWZ);
  const a0 = pick(rng, [800, 1200, 1600, 2000, 4000, 6400]);
  const n = pick(rng, [1, 2, 3, 4]);
  const a = r3(a0 / 2 ** n);
  const t = r3(n * h.T);
  return {
    intro: [T(`Ein Präparat mit ${h.s} (Halbwertszeit ${deutsch(h.T)} ${h.eh}) hat heute eine Aktivität von ${deutsch(a0)} Bq.`)],
    steps: [schritt(`Welche Aktivität hat es nach ${deutsch(t)} ${h.ed}?`, [zahlFeld(a, "Bq", { label: "$A =$", relTolerance: 0.01, fehler: [{ wert: r3(a0 - a0 / 2 ** n), frage: "Das ist die Abnahme. Welche Aktivität bleibt übrig?" }, { wert: r3(a0 / (2 * n)), frage: "Die Aktivität halbiert sich in jeder Halbwertszeit. Wie oft wird halbiert?" }] })],
      "Wie viele Halbwertszeiten sind vergangen? Die Aktivität halbiert sich jedes Mal.", `${deutsch(t)} ${h.eh} sind ${n} Halbwertszeit${n > 1 ? "en" : ""}: ${deutsch(a0)} Bq : ${2 ** n} = ${deutsch(a)} Bq`),
      schritt("Warum sinkt die Aktivität im gleichen Maß wie die Zahl der Kerne?", [wahl(rng, "Weniger Kerne zerfallen seltener.", [
        WG("Die übrigen Kerne werden langsamer.", "Kerne altern nicht. Was bedeutet es, wenn weniger Kerne da sind?"),
        WG("Die Aktivität sinkt gar nicht.", `Vergleiche deine Rechnung: Ist die Aktivität gleich geblieben?`),
      ])], "Jeder Kern zerfällt mit derselben Wahrscheinlichkeit. Was ändert sich, wenn nur noch halb so viele da sind?", "Jeder vorhandene Kern zerfällt mit derselben Wahrscheinlichkeit. Halb so viele Kerne ergeben halb so viele Zerfälle je Sekunde."),
    ],
    context: `akt 2 ${h.s} ${a0} ${n}`,
  };
};
const aktS3: Werk = (rng) => {
  const n0 = pick(rng, [0.3, 0.4, 0.5]);
  const t = pick(rng, [60, 100, 120, 200]);
  const netto = pick(rng, [2, 3, 5, 8, 10]);
  const N = Math.round((netto + n0) * t);
  const roh = r3(N / t);
  return {
    intro: [T(`Ein Zählrohr zählt vor einer Probe in ${t} s ${deutsch(N)} Impulse. Ohne Probe zählt es ${deutsch(n0)} Impulse pro Sekunde.`)],
    steps: [
      schritt("Wie groß ist die gemessene Zählrate?", [zahlFeld(roh, "1/s", { label: "Zählrate =", relTolerance: 0.01, units: ["1/s", "Bq"] })], "Impulse geteilt durch Zeit.", `${deutsch(N)} : ${t} s = ${deutsch(roh)} pro Sekunde`),
      schritt("Welche Zählrate stammt von der Probe?", [zahlFeld(r3(roh - n0), "1/s", { label: "Zählrate =", relTolerance: 0.02, units: ["1/s", "Bq"], fehler: [{ wert: r3(roh + n0), frage: "Die Nullrate steckt schon in der Messung. Musst du sie addieren oder abziehen?" }] })], "Ziehe die Nullrate ab.", `${deutsch(roh)} − ${deutsch(n0)} = ${deutsch(r3(roh - n0))} pro Sekunde`),
      schritt("Ist die tatsächliche Aktivität der Probe größer, kleiner oder gleich der berechneten Zählrate?", [wahl(rng, "größer", [
        WG("kleiner", "Das Zählrohr erfasst nur die Strahlung, die in sein Fenster fliegt. Zählt es dann zu viele oder zu wenige Zerfälle?"),
        WG("gleich", "Die Strahlung fliegt in alle Richtungen. Trifft alles das Zählrohr?"),
      ])], "Trifft jede Strahlung das Zählrohr?", "Die Strahlung fliegt in alle Richtungen, das Zählrohr erfasst nur einen kleinen Teil. Die tatsächliche Aktivität ist größer als die Zählrate."),
    ],
    context: `akt 3 ${n0} ${t} ${netto}`,
  };
};

const ABFALL = [
  { s: "Caesium-137", T: 30, e: "Jahre", ed: "Jahren" }, { s: "Strontium-90", T: 29, e: "Jahre", ed: "Jahren" }, { s: "Plutonium-239", T: 24100, e: "Jahre", ed: "Jahren" }, { s: "Iod-131", T: 8, e: "Tage", ed: "Tagen" },
  { s: "Cobalt-60", T: 5.3, e: "Jahre", ed: "Jahren" }, { s: "Technetium-99", T: 211000, e: "Jahre", ed: "Jahren" }, { s: "Americium-241", T: 432, e: "Jahre", ed: "Jahren" },
] as const;
const ABFALL_ANTEIL = [{ n: 3, text: "ein Achtel" }, { n: 4, text: "ein Sechzehntel" }, { n: 5, text: "ein Zweiunddreißigstel" }, { n: 10, text: "etwa ein Tausendstel (genau 1/1024)" }] as const;
const abfallS1: Werk = (rng) => {
  const a = pick(rng, ABFALL);
  const f = pick(rng, ABFALL_ANTEIL);
  const t = r3(f.n * a.T);
  return {
    intro: [T(`${a.s} hat eine Halbwertszeit von ${deutsch(a.T)} ${a.ed}. Wie lange muss ein Abfall mit ${a.s} lagern, bis nur noch ${f.text} der Kerne übrig ist?`)],
    steps: [
      schritt("Wie viele Halbwertszeiten sind dafür nötig?", [zahlFeld(f.n, "", { label: "Anzahl =", tolerance: 0, fehler: [{ wert: 2 ** f.n, frage: "Das ist der Nenner des Bruchs. Wie oft musst du halbieren, um dorthin zu kommen?" }] })],
        "Halbiere so lange, bis du beim gesuchten Anteil bist.", `${f.n}-mal halbieren ergibt 1/${2 ** f.n}.`),
      schritt("Wie lange dauert das?", [zahlFeld(t, "", { label: `Zeit in ${a.ed} =`, relTolerance: 0.01, fehler: [{ wert: a.T, frage: "Das ist eine einzige Halbwertszeit. Wie viele brauchst du?" }] })], "Multipliziere die Anzahl mit der Halbwertszeit.", `${f.n} · ${deutsch(a.T)} ${a.e} = ${deutsch(t)} ${a.e}`),
    ],
    context: `abfall 1 ${a.s} ${f.n}`,
  };
};
const ABFALL_POOL2: Frage[] = [
  { frage: "Gleich viele Kerne von Iod-131 (8 Tage) und Caesium-137 (30 Jahre) liegen vor. Welches Präparat hat heute die größere Aktivität?", richtig: "Iod-131", falsch: [WG("Caesium-137", "Je kürzer die Halbwertszeit, desto mehr Kerne zerfallen in jeder Sekunde. Welches zerfällt schneller?"), WG("beide gleich", "Die Halbwertszeiten sind sehr verschieden. Zerfallen dann gleich viele Kerne je Sekunde?")], hint: "Kurze Halbwertszeit heißt: Viele Kerne zerfallen schnell.", erklaerung: "Iod-131 zerfällt viel schneller. Bei gleich vielen Kernen ist seine Aktivität viel größer, dafür ist es nach wenigen Monaten fast verschwunden." },
  { frage: "Welches Nuklid ist für ein Endlager das größere Langzeitproblem?", richtig: "Plutonium-239 (24 100 a)", falsch: [WG("Iod-131 (8 d)", "Nach 80 Tagen ist davon nur noch ein Tausendstel übrig. Muss man es lange lagern?"), WG("Cobalt-60 (5,3 a)", "Nach 53 Jahren ist Cobalt-60 fast verschwunden. Welches strahlt Zehntausende Jahre?")], hint: "Welches Nuklid ist auch nach Tausenden Jahren noch da?", erklaerung: "Plutonium-239 strahlt wegen seiner langen Halbwertszeit Hunderttausende Jahre. Es muss sehr lange sicher gelagert werden." },
  { frage: "Warum ist ein Nuklid mit sehr kurzer Halbwertszeit kurz nach der Entstehung besonders gefährlich?", richtig: "Seine Aktivität ist sehr groß.", falsch: [WG("Es ist besonders schwer und dicht.", "Die Masse spielt keine Rolle. Was bedeutet eine kurze Halbwertszeit für die Zerfälle je Sekunde?"), WG("Es zerfällt überhaupt nie.", "Eine kurze Halbwertszeit heißt, dass es schnell zerfällt. Was bedeutet das für die Aktivität?")], hint: "Viele Zerfälle in kurzer Zeit bedeuten …?", erklaerung: "Eine kurze Halbwertszeit heißt viele Zerfälle je Sekunde. Am Anfang ist die Aktivität deshalb sehr groß." },
  { frage: "Nach wie vielen Jahren ist Strontium-90 (29 Jahre) auf ein Viertel abgeklungen?", richtig: "nach 58 Jahren", falsch: [WG("nach 116 Jahren", "Ein Viertel ist nach zwei Halbwertszeiten erreicht. Wie viele Jahre sind das?"), WG("nach 87 Jahren", "Nach drei Halbwertszeiten ist es ein Achtel. Wann ist es ein Viertel?")], hint: "Ein Viertel entspricht zwei Halbwertszeiten.", erklaerung: "Ein Viertel ist nach 2 Halbwertszeiten erreicht: 2 · 29 Jahre = 58 Jahre." },
  { frage: "Ein Abfall enthält Cobalt-60 (5,3 Jahre) und Americium-241 (432 Jahre). Welches Nuklid bestimmt die Strahlung in 100 Jahren?", richtig: "Americium-241", falsch: [WG("Cobalt-60", "Nach 100 Jahren sind fast 19 Halbwertszeiten von Cobalt-60 vergangen. Wie viel ist dann noch da?"), WG("beide gleich", "Die Halbwertszeiten sind sehr verschieden. Ist nach 100 Jahren von beiden gleich viel übrig?")], hint: "Wie viele Halbwertszeiten sind nach 100 Jahren jeweils vergangen?", erklaerung: "Cobalt-60 ist nach 100 Jahren fast vollständig zerfallen. Americium-241 hat kaum ein Viertel seiner Halbwertszeit hinter sich und bestimmt die Strahlung." },
];
const abfallS2 = pool2(ABFALL_POOL2);
const ABFALL_ARG: Karte[] = [
  K("Tiefe Gesteinsschichten sind seit Millionen Jahren stabil.", 0, "Ist ein stabiles Gestein gut oder schlecht für ein Lager?"), K("Im Salz oder Ton kann kaum Wasser an den Abfall gelangen.", 0, "Ist es gut, wenn kein Wasser den Abfall erreicht?"),
  K("Ein tiefes Lager schützt vor Unfällen an der Oberfläche.", 0, "Ist Schutz vor Unfällen ein Vorteil?"), K("Die Abfälle werden in dicke Behälter eingeschlossen.", 0, "Hilft ein dicker Behälter oder schadet er?"),
  K("Niemand kann sicher vorhersagen, was in 100 000 Jahren geschieht.", 1, "Ist eine unsichere Zukunft ein Vorteil?"), K("Spätere Generationen müssen ein Lager überwachen, das sie nicht gebaut haben.", 1, "Ist eine Last für spätere Generationen ein Vorteil?"),
  K("Behälter können über sehr lange Zeit rosten.", 1, "Ist Rost an den Behältern ein Vorteil?"), K("Ein geeigneter Standort ist schwer zu finden.", 1, "Erleichtert das die Lagerung?"),
];
const abfallS3 = korbAufgabe(["spricht für ein tiefes Endlager", "ist eine Schwierigkeit"], ABFALL_ARG, 6, "Ordne die Aussagen zur Lagerung von radioaktivem Abfall.",
  "Hilft die Aussage, den Abfall sicher zu lagern, oder macht sie es schwierig?", "Tiefe, stabile Gesteinsschichten schützen gut. Schwierig sind die sehr langen Zeiträume, die man nicht sicher überblicken kann.", "abfall 3");

// ---------------------------------------------------------------------------
// 3.5 Strahlenschäden und Strahlenschutz

const DOSIS_PAARE = [
  { links: "Energiedosis", rechts: "Gray (Gy)" }, { links: "Äquivalentdosis", rechts: "Sievert (Sv)" }, { links: "Aktivität", rechts: "Becquerel (Bq)" },
  { links: "absorbierte Energie", rechts: "Joule (J)" }, { links: "Halbwertszeit", rechts: "Sekunde, Tag oder Jahr" },
  { links: "Dosisleistung", rechts: "Mikrosievert pro Stunde (µSv/h)" }, { links: "Bewertungsfaktor", rechts: "ohne Einheit" }, { links: "Zählrate", rechts: "Impulse pro Minute" },
];
const dosisBegrS1 = paarAufgabe(DOSIS_PAARE, "Ordne jeder Größe ihre Einheit zu.", "Gray für die Energie je Kilogramm, Sievert für die biologische Wirkung.", "1 Gy = 1 J/kg. Die Äquivalentdosis in Sv berücksichtigt die Art der Strahlung.", "dosisbegr 1");
const DOSIS_POOL2: Frage[] = [
  { frage: "Was gibt die Energiedosis an?", richtig: "die absorbierte Energie je Kilogramm", falsch: [WG("die Zahl der Zerfälle je Sekunde", "Das ist die Aktivität. Was misst die Energiedosis?"), WG("die gesamte Energie des Präparats", "Die Dosis bezieht sich auf den bestrahlten Körper. Was wird je Kilogramm gemessen?")], hint: "D = E : m", erklaerung: "Die Energiedosis ist die vom Körper aufgenommene Energie je Kilogramm: 1 Gy = 1 J/kg." },
  { frage: "Warum braucht man neben der Energiedosis noch die Äquivalentdosis?", richtig: "Strahlungsarten schädigen verschieden stark.", falsch: [WG("Die Energiedosis ist immer null.", "Die Energiedosis kann groß sein. Was berücksichtigt sie nicht?"), WG("Die Äquivalentdosis misst die Aktivität.", "Die Aktivität hat die Einheit Bq. Was berücksichtigt die Äquivalentdosis?")], hint: "Bei gleicher Energie schädigt α-Strahlung im Körper viel stärker als γ-Strahlung.", erklaerung: "α-Strahlung schädigt bei gleicher absorbierter Energie etwa 20-mal stärker als γ-Strahlung. Die Äquivalentdosis berücksichtigt das mit dem Bewertungsfaktor." },
  { frage: "Was bedeutet der Bewertungsfaktor 20 für α-Strahlung?", richtig: "Sie schädigt 20-mal stärker als γ.", falsch: [WG("Sie hat 20-mal mehr Energie als γ.", "Der Faktor bezieht sich auf die Wirkung bei gleicher Energie. Was ist 20-mal größer?"), WG("Sie reicht 20-mal so weit wie γ.", "α-Strahlung hat eine kleine Reichweite. Was ist 20-mal größer?")], hint: "H = w · D", erklaerung: "Bei gleicher Energiedosis ist die biologische Wirkung von α-Strahlung 20-mal so groß wie die von γ-Strahlung." },
  { frage: "1 Gy γ-Strahlung und 1 Gy α-Strahlung treffen ein Gewebe. Welche Äquivalentdosis ist größer?", richtig: "die der α-Strahlung", falsch: [WG("die der γ-Strahlung", "γ hat den Bewertungsfaktor 1, α den Faktor 20. Welche Äquivalentdosis ist größer?"), WG("beide gleich", "Die Energiedosis ist gleich, aber die Bewertungsfaktoren nicht. Sind die Äquivalentdosen dann gleich?")], hint: "H = w · D mit w = 20 für α und w = 1 für γ.", erklaerung: "γ: H = 1 · 1 Gy = 1 Sv. α: H = 20 · 1 Gy = 20 Sv. Die α-Strahlung hat die 20-fache Äquivalentdosis." },
  { frage: "Was unterscheidet die Aktivität von der Dosis?", richtig: "Aktivität: Quelle, Dosis: bestrahlter Körper", falsch: [WG("Beide sind dasselbe.", "Die Einheiten Bq und Gy sind verschieden. Was beschreibt jede Größe?"), WG("Dosis: Quelle, Aktivität: bestrahlter Körper", "Die Aktivität zählt Zerfälle in der Quelle. Was beschreibt dann die Dosis?")], hint: "Becquerel zählt Zerfälle, Gray misst aufgenommene Energie.", erklaerung: "Die Aktivität zählt die Zerfälle in der Quelle. Die Dosis gibt an, wie viel Energie ein bestrahlter Körper aufnimmt." },
];
const dosisBegrS2 = pool2(DOSIS_POOL2);
const DOSIS_POOL3: Frage[] = [
  { frage: "Warum kann man aus einer Äquivalentdosis nicht sicher vorhersagen, ob ein bestimmter Mensch erkrankt?", richtig: "Schäden treten zufällig auf.", falsch: [WG("Die Äquivalentdosis ist immer falsch gemessen.", "Die Messung kann genau sein. Was lässt sich trotzdem nicht vorhersagen?"), WG("Strahlung wirkt bei jedem Menschen gleich.", "Menschen reagieren verschieden, und Schäden entstehen zufällig. Was folgt daraus?")], hint: "Wird jede bestrahlte Zelle geschädigt?", erklaerung: "Bei kleinen Dosen treten Schäden zufällig auf. Die Dosis gibt nur ein Risiko an, keine sichere Vorhersage für einen einzelnen Menschen." },
  { frage: "Wofür steht ein Bewertungsfaktor von etwa 10 für Neutronen?", richtig: "stärker als γ, schwächer als α", falsch: [WG("Neutronen schädigen das Gewebe gar nicht.", "Dann wäre der Faktor 0. Was bedeutet ein Faktor zwischen 1 und 20?"), WG("Neutronen schädigen am stärksten von allen Arten.", "α hat den Faktor 20. Wo liegen Neutronen mit 10?")], hint: "Vergleiche mit γ (1) und α (20).", erklaerung: "Der Faktor 10 liegt zwischen 1 (γ) und 20 (α). Neutronen schädigen stärker als γ, aber schwächer als α." },
  { frage: "Warum ist ein α-Strahler im Körper viel gefährlicher als außerhalb?", richtig: "Er trifft dort direkt Zellen.", falsch: [WG("Im Körper wird er zum γ-Strahler.", "Die Strahlungsart ändert sich nicht. Warum ist sie im Körper gefährlich?"), WG("Außerhalb hat er keine Aktivität.", "Die Aktivität ist überall gleich. Was stoppt die α-Strahlung außerhalb?")], hint: "Außen stoppt die oberste Hautschicht α-Strahlung.", erklaerung: "Außen stoppt die tote oberste Hautschicht die α-Strahlung. Im Körper trifft sie lebende Zellen und schädigt sie mit dem Faktor 20." },
  { frage: "Lukas sagt: „Unter 1 mSv ist Strahlung völlig ungefährlich.“ Was stimmt?", richtig: "Auch kleine Dosen bergen Risiko.", falsch: [WG("Lukas hat recht, das ist sicher.", "Es gibt keine Dosis, unter der sicher nichts geschieht. Was gilt für kleine Dosen?"), WG("Schon 1 mSv ist tödlich.", "Wir bekommen jedes Jahr etwa 2 mSv aus der Natur. Kann 1 mSv dann tödlich sein?")], hint: "Wie viel Strahlung bekommt jeder Mensch jedes Jahr aus der Natur?", erklaerung: "Auch kleine Dosen haben ein sehr kleines Risiko. Wir bekommen jedes Jahr etwa 2 mSv aus der Natur, das Risiko ist klein, aber nicht null." },
  { frage: "Warum gibt es Grenzwerte für die Strahlenbelastung beruflich strahlenexponierter Menschen?", richtig: "Damit das Risiko klein bleibt.", falsch: [WG("Weil unter dem Grenzwert sicher nichts passiert.", "Auch unter dem Grenzwert ist das Risiko nicht null. Wozu dient der Grenzwert dann?"), WG("Weil über dem Grenzwert sicher Krebs entsteht.", "Auch über dem Grenzwert erkrankt nicht jeder. Wozu dient der Grenzwert?")], hint: "Ein Grenzwert ist eine Abmachung, wie viel Risiko man in Kauf nimmt.", erklaerung: "Grenzwerte begrenzen das zusätzliche Risiko auf ein kleines, gesellschaftlich festgelegtes Maß. Sie sind keine scharfe Grenze zwischen sicher und gefährlich." },
  { frage: "Warum hängt die Wirkung einer Dosis auch davon ab, welches Organ getroffen wird?", richtig: "Organe sind verschieden empfindlich.", falsch: [WG("Weil Organe verschieden schwer sind.", "Die Dosis bezieht sich schon auf die Masse. Was ist zwischen Organen noch verschieden?"), WG("Weil Strahlung nur Knochen trifft.", "Strahlung trifft jedes Gewebe auf ihrem Weg. Warum wirkt sie verschieden?")], hint: "Zellen, die sich oft teilen, sind empfindlicher.", erklaerung: "Organe mit vielen sich teilenden Zellen, etwa das Knochenmark, sind empfindlicher als andere. Deshalb zählt auch, welches Organ getroffen wird." },
];
const dosisBegrS3 = pool2(DOSIS_POOL3);
const fD = () => F("D = E / m", "E/m", ["D", "E", "m"], [
  { gleichung: "D = E · m", grund: "Dieselbe Energie verteilt sich in einem schwereren Körper auf mehr Kilogramm. Passt das, wenn m im Zähler steht?" },
  { gleichung: "D = m / E", grund: "Mehr absorbierte Energie bedeutet eine größere Dosis. Passt das, wenn E im Nenner steht?" },
], undefined, "Die Energiedosis ist die Energie je Kilogramm.");
const dosisS1: Werk = (rng) => {
  const m = pick(rng, [0.5, 1, 2, 5, 20, 50, 70]);
  const d = pick(rng, [0.001, 0.002, 0.005, 0.01, 0.02]);
  const e = r3(d * m);
  return rechne({
    kontext: `dosis 1 ${m} ${d}`,
    aufgabe: `Ein Gewebe mit der Masse ${deutsch(m)} kg nimmt durch Strahlung die Energie ${deutsch(e * 1000)} mJ auf. Wie groß ist die Energiedosis?`,
    gegeben: [G("E", "absorbierte Energie", r3(e * 1000), "mJ"), G("m", "Masse", m, "kg")],
    gesucht: ["D", "Energiedosis", "mGy", { units: ["Gy", "mGy", "J/kg"] }], formel: fD(), antwort: "Die Energiedosis beträgt {wert}.",
  }, 1, rng);
};
const W_FAKTOR = { "α-Strahlung": 20, "β⁻-Strahlung": 1, "γ-Strahlung": 1, "Neutronenstrahlung": 10 } as const;
const dosisS2: Werk = (rng) => {
  const art = pick(rng, Object.keys(W_FAKTOR) as (keyof typeof W_FAKTOR)[]);
  const w = W_FAKTOR[art];
  const d = pick(rng, [0.1, 0.2, 0.5, 1, 2, 5]);
  const h = r3(w * d);
  return {
    intro: [T(`Ein Gewebe erhält durch ${art} eine Energiedosis von ${deutsch(d)} mGy. Bewertungsfaktoren: α 20, Neutronen 10, β⁻ und γ 1.`)],
    steps: [schritt("Wie groß ist die Äquivalentdosis?", [zahlFeld(h, "mSv", { label: "$H =$", relTolerance: 0.01, units: ["mSv", "Sv", "µSv"], fehler: [...(w !== 1 ? [{ wert: d, frage: `Hast du den Bewertungsfaktor für ${art} berücksichtigt?` }] : [{ wert: 20 * d, frage: `Der Faktor 20 gilt für α-Strahlung. Welcher gilt für ${art}?` }]), { wert: r3(d / w), frage: "Mit dem Bewertungsfaktor wird multipliziert, nicht geteilt." }] })],
      "H = w · D", `H = ${w} · ${deutsch(d)} mGy = ${deutsch(h)} mSv`)],
    context: `dosis 2 ${art} ${d}`,
  };
};
const dosisS3: Werk = (rng) => {
  const dg = pick(rng, [0.5, 1, 2, 3]);
  const da = pick(rng, [0.05, 0.1, 0.2]);
  const db = pick(rng, [0.2, 0.5, 1]);
  const h = r3(dg * 1 + da * 20 + db * 1);
  return {
    intro: [T(`Ein Gewebe erhält ${deutsch(dg)} mGy durch γ-Strahlung, ${deutsch(da)} mGy durch α-Strahlung und ${deutsch(db)} mGy durch β⁻-Strahlung. Bewertungsfaktoren: α 20, β⁻ und γ 1.`)],
    steps: [
      schritt("Wie groß ist die Äquivalentdosis der α-Strahlung?", [zahlFeld(r3(da * 20), "mSv", { label: "$H_\\alpha =$", relTolerance: 0.01, fehler: [{ wert: da, frage: "Für α-Strahlung gilt der Bewertungsfaktor 20. Hast du ihn verwendet?" }] })], "H = w · D", `H_α = 20 · ${deutsch(da)} mGy = ${deutsch(r3(da * 20))} mSv`),
      schritt("Wie groß ist die gesamte Äquivalentdosis?", [zahlFeld(h, "mSv", { label: "$H =$", relTolerance: 0.01, fehler: [{ wert: r3(dg + da + db), frage: "Du hast die Energiedosen addiert. Jede Strahlung muss zuerst mit ihrem Faktor bewertet werden." }] })],
        "Bewerte jede Strahlung mit ihrem Faktor und addiere dann.", `H = ${deutsch(dg)} mSv + ${deutsch(r3(da * 20))} mSv + ${deutsch(db)} mSv = ${deutsch(h)} mSv`),
    ],
    context: `dosis 3 ${dg} ${da} ${db}`,
  };
};

const QUELLEN_B: Karte[] = [
  K("Radon in der Atemluft", 0, "Radon kommt aus dem Boden. Hat der Mensch es gemacht?"), K("kosmische Strahlung aus dem Weltall", 0, "Die Strahlung kommt aus dem All. Hat der Mensch sie gemacht?"),
  K("Kalium-40 in Lebensmitteln", 0, "Kalium-40 kommt in der Natur vor. Hat der Mensch es gemacht?"), K("Strahlung aus Gestein und Boden", 0, "Gestein strahlt von Natur aus. Hat der Mensch das gemacht?"),
  K("Röntgenaufnahme beim Zahnarzt", 1, "Wer hat das Röntgengerät gebaut?"), K("Computertomographie im Krankenhaus", 1, "Ist das eine Quelle aus der Natur oder aus der Technik?"),
  K("Fallout früherer Atomwaffentests", 1, "Wer hat die Atomwaffen getestet?"), K("Szintigraphie mit Technetium-99m", 1, "Wird das Präparat in der Medizin künstlich eingesetzt?"),
];
const belastS1 = korbAufgabe(["natürlich", "zivilisatorisch"], QUELLEN_B, 6, "Ist die Strahlenquelle natürlich oder vom Menschen gemacht?", "Gäbe es die Quelle auch ohne Menschen?",
  "Natürliche Quellen sind Radon, kosmische Strahlung, Gestein und Nahrung. Zivilisatorische Quellen sind vor allem Medizin und frühere Atomwaffentests.", "belast 1");
const BELAST_LISTE = ["Röntgenaufnahme eines Zahns (etwa 0,01 mSv)", "Flug von Frankfurt nach New York (etwa 0,05 mSv)", "kosmische Strahlung in einem Jahr (etwa 0,3 mSv)", "Radon in einem Jahr (etwa 1,1 mSv)", "Computertomographie des Bauchs (etwa 10 mSv)"];
const BELAST_NACH: Frage[] = [
  { frage: "Welche natürliche Quelle trägt in Deutschland am meisten zur Strahlenbelastung bei?", richtig: "Radon in der Atemluft", falsch: [WG("kosmische Strahlung", "Kosmische Strahlung bringt etwa 0,3 mSv im Jahr. Welche Quelle liegt bei etwa 1,1 mSv?"), WG("Kalium-40 in der Nahrung", "Die Nahrung bringt etwa 0,3 mSv im Jahr. Welche Quelle bringt mehr?")], hint: "Radon ist ein Gas, das aus dem Boden in Häuser gelangt.", erklaerung: "Radon aus dem Boden bringt im Mittel etwa 1,1 mSv im Jahr, mehr als jede andere natürliche Quelle." },
  { frage: "Warum bekommt eine Pilotin mehr Strahlung als jemand am Boden?", richtig: "Oben ist kosmische Strahlung stärker.", falsch: [WG("Im Flugzeug gibt es viel mehr Radon.", "Radon kommt aus dem Boden. Was ist in großer Höhe stärker?"), WG("Flugzeuge sind radioaktiv.", "Flugzeuge strahlen nicht. Woher kommt die zusätzliche Strahlung?")], hint: "Am Boden schirmt die Lufthülle das Weltall ab.", erklaerung: "In 10 km Höhe schirmt viel weniger Luft die kosmische Strahlung ab. Die Dosis ist dort deutlich höher." },
  { frage: "Welche Quelle bringt die größte einzelne Dosis?", richtig: "eine Computertomographie", falsch: [WG("ein Flug nach New York", "Ein Flug bringt etwa 0,05 mSv. Wie viel bringt eine CT?"), WG("eine Zahnröntgenaufnahme", "Eine Zahnaufnahme bringt etwa 0,01 mSv. Was bringt viel mehr?")], hint: "Vergleiche die Werte in Millisievert.", erklaerung: "Eine CT des Bauchs bringt etwa 10 mSv, so viel wie mehrere Jahre natürlicher Strahlung." },
  { frage: "Woher kommt der größte Teil der zivilisatorischen Strahlenbelastung in Deutschland?", richtig: "aus der Medizin", falsch: [WG("aus Kernkraftwerken", "Kernkraftwerke tragen im Normalbetrieb kaum bei. Welche Anwendung bringt viel mehr?"), WG("aus Handystrahlung", "Handys senden keine ionisierende Strahlung. Woher kommt die zivilisatorische Dosis?")], hint: "Welche Untersuchungen nutzen Röntgenstrahlung?", erklaerung: "Röntgenaufnahmen und vor allem CT-Untersuchungen machen den größten Teil der zivilisatorischen Strahlenbelastung aus." },
  { frage: "Warum ist die Radonbelastung nicht überall gleich?", richtig: "Sie hängt vom Boden ab.", falsch: [WG("Radon gibt es nur in Städten.", "Radon kommt aus dem Boden. Wovon hängt ab, wie viel in ein Haus gelangt?"), WG("Radon kommt aus dem Weltall.", "Radon ist ein Gas aus dem Boden. Wovon hängt die Menge ab?")], hint: "Radon entsteht im Gestein.", erklaerung: "Radon entsteht im Gestein. Je nach Boden, Keller und Lüftung gelangt unterschiedlich viel in die Häuser." },
];
const belastS2 = reiheAufgabe(BELAST_LISTE, "Ordne die Strahlenbelastungen nach ihrer Größe.", "von der kleinsten zur größten Dosis", "Vergleiche die Werte in Millisievert.", "Eine Zahnaufnahme ist sehr wenig, eine CT bringt viel mehr als ein ganzes Jahr natürlicher Strahlung.", "belast 2", 4, BELAST_NACH);
const belastS3: Werk = (rng) => {
  const radon = pick(rng, [1.1, 1.2, 1.5, 2]);
  const kosm = pick(rng, [0.3, 0.4]);
  const boden = pick(rng, [0.3, 0.4, 0.5]);
  const nahr = 0.3;
  const med = pick(rng, [0, 0.02, 0.05, 1, 10]);
  const summe = r2(radon + kosm + boden + nahr + med);
  return {
    intro: [T("Die Tabelle zeigt die Strahlenbelastung einer Person in einem Jahr."), tab(["Quelle", "Dosis in mSv"], [["Radon", deutsch(radon)], ["kosmische Strahlung", deutsch(kosm)], ["Boden und Gestein", deutsch(boden)], ["Nahrung", deutsch(nahr)], ["Medizin", deutsch(med)]])],
    steps: [
      schritt("Wie groß ist die gesamte Jahresdosis?", [zahlFeld(summe, "mSv", { label: "$H =$", tolerance: 0.01 })], "Addiere alle Beiträge.", `${[radon, kosm, boden, nahr, med].map((x) => deutsch(x)).join(" + ")} = ${deutsch(summe)} mSv`),
      schritt("Welcher Anteil der Jahresdosis ist natürlichen Ursprungs?", [zahlFeld(Math.round(((summe - med) / summe) * 100), "%", { label: "Anteil =", tolerance: 1 })], "Natürlich sind alle Quellen außer der Medizin.", `${deutsch(r2(summe - med))} mSv : ${deutsch(summe)} mSv ≈ ${Math.round(((summe - med) / summe) * 100)} %`),
    ],
    context: `belast 3 ${radon} ${kosm} ${boden} ${med}`,
  };
};

const REGELN = [
  { links: "Abstand halten", rechts: "das Präparat nur mit einer langen Zange anfassen" }, { links: "Abschirmen", rechts: "das Präparat in einem Bleibehälter aufbewahren" },
  { links: "Aufenthaltsdauer kurz halten", rechts: "den Versuch zügig durchführen und dann wegräumen" }, { links: "Aktivität klein halten", rechts: "nur ein schwaches Schulpräparat verwenden" },
  { links: "Aufnahme in den Körper vermeiden", rechts: "im Labor nicht essen und trinken" },
  { links: "Dosimeter tragen", rechts: "die erhaltene Dosis laufend überwachen" }, { links: "Präparat wegschließen", rechts: "Unbefugte von der Quelle fernhalten" },
];
const schutzS1 = paarAufgabe(REGELN, "Ordne jeder Regel des Strahlenschutzes ein passendes Beispiel zu.", "Abstand, Abschirmung, Zeit, Aktivität: Was tut das Beispiel?", "Abstand, Abschirmung, kurze Zeit und kleine Aktivität verringern die Dosis.", "schutz 1");
type Massn = "abstand" | "papier" | "blei" | "nicht_essen";
const MASSN_SZENEN: Wahlszene<Massn>[] = [
  { s: "Im Labor liegt ein reiner α-Strahler in einem offenen Gefäß.", r: "nicht_essen" }, { s: "Ein Cobalt-60-Präparat (γ) wird für einen Versuch aufgebaut.", r: "blei" },
  { s: "Im Keller eines Hauses sammelt sich Radon, ein α-strahlendes Gas.", r: "nicht_essen" }, { s: "Eine Ärztin arbeitet neben einem Röntgengerät.", r: "blei" },
  { s: "Ein Schulpräparat soll aus dem Schrank geholt werden.", r: "abstand" }, { s: "Eine Firma nutzt ein starkes γ-Präparat zur Prüfung von Schweißnähten.", r: "blei" },
];
const schutzS2 = zweiSzenen(MASSN_SZENEN, optionenSzene<Massn>("Welche Maßnahme ist hier am wichtigsten?",
  { abstand: "mit einer Zange anfassen", papier: "ein Blatt Papier dazwischen halten", blei: "eine dicke Bleiabschirmung", nicht_essen: "den Stoff nicht einatmen oder schlucken" },
  { abstand: "Der Abstand hilft immer. Gibt es hier eine Gefahr, die wichtiger ist?", papier: "Papier stoppt nur α-Strahlung von außen. Reicht das hier?", blei: "Blei braucht man gegen γ- und Röntgenstrahlung. Gibt es die hier?", nicht_essen: "α-Strahler sind vor allem im Körper gefährlich. Geht es hier um einen α-Strahler, der in den Körper gelangen kann?" },
  "Welche Strahlung geht von der Quelle aus, und wie gelangt sie zu dir?",
  (sz) => ({ abstand: "Mit der Zange vergrößerst du den Abstand zu deiner Hand deutlich.", papier: "Papier stoppt α-Strahlung von außen.", blei: "Gegen γ- und Röntgenstrahlung schützt eine dicke Bleiabschirmung.", nicht_essen: "α-Strahlung kommt nicht durch die Haut. Gefährlich wird sie, wenn der Stoff eingeatmet oder geschluckt wird." })[sz.r]), "schutz 2");
type JD = "kleiner" | "groesser" | "gleich";
const JD_SZENEN: Wahlszene<JD>[] = [
  { s: "Du gehst von einem γ-Präparat einen Meter weiter weg.", r: "kleiner" }, { s: "Du bleibst doppelt so lange neben dem Präparat.", r: "groesser" },
  { s: "Du stellst eine dicke Bleiplatte zwischen dich und das Präparat.", r: "kleiner" }, { s: "Statt eines schwachen wird ein stärkeres Präparat verwendet.", r: "groesser" },
  { s: "Du stehst gleich lange im gleichen Abstand, nur das Licht im Raum wird heller.", r: "gleich" }, { s: "Du verkürzt den Versuch auf die Hälfte der Zeit.", r: "kleiner" },
  { s: "Du hältst das Präparat in der Hand statt mit einer Zange.", r: "groesser" },
];
const schutzS3 = zweiSzenen(JD_SZENEN, optionenSzene<JD>("Wie ändert sich die Dosis, die du erhältst?", { kleiner: "Die Dosis wird kleiner.", groesser: "Die Dosis wird größer.", gleich: "Die Dosis bleibt gleich." },
  { kleiner: "Kommst du hier weniger lange, weniger nah oder weniger ungeschützt mit Strahlung in Kontakt?", groesser: "Kommst du hier länger, näher oder stärker mit Strahlung in Kontakt?", gleich: "Ändert sich hier Abstand, Zeit, Abschirmung oder Aktivität?" },
  "Abstand, Abschirmung, Zeit und Aktivität: Was ändert sich hier?", (sz) => ({ kleiner: "Mehr Abstand, Abschirmung oder kürzere Zeit verringern die Dosis.", groesser: "Weniger Abstand, längere Zeit oder größere Aktivität erhöhen die Dosis.", gleich: "Abstand, Zeit, Abschirmung und Aktivität bleiben gleich, also auch die Dosis." })[sz.r]), "schutz 3");

const MEDIZIN = [
  { links: "Röntgenaufnahme", rechts: "macht Knochenbrüche sichtbar" }, { links: "Szintigraphie", rechts: "ein schwach radioaktiver Stoff zeigt, wie ein Organ arbeitet" },
  { links: "Strahlentherapie", rechts: "zerstört gezielt Tumorzellen" }, { links: "Computertomographie", rechts: "liefert Schnittbilder des Körpers" },
  { links: "Iod-131-Therapie", rechts: "bestrahlt die Schilddrüse von innen" }, { links: "PET mit Fluor-18", rechts: "zeigt Stellen mit hohem Zuckerverbrauch im Gewebe" },
  { links: "Bestrahlung von Lebensmitteln", rechts: "tötet Keime ab, ohne das Essen radioaktiv zu machen" }, { links: "Sterilisation von Spritzen", rechts: "macht medizinisches Gerät mit γ-Strahlung keimfrei" },
];
const medS1 = paarAufgabe(MEDIZIN, "Ordne jedem Verfahren seine Aufgabe in der Medizin zu.", "Wird ein Bild gemacht oder Gewebe zerstört?", "Diagnose macht Bilder, die Therapie zerstört kranke Zellen.", "med 1");
const NUTZEN_RISIKO: Karte[] = [
  K("Ein Knochenbruch wird sicher erkannt.", 0, "Hilft das dem Menschen?"), K("Ein Tumor wird verkleinert.", 0, "Hilft das dem Menschen?"),
  K("Eine Krankheit wird früh entdeckt.", 0, "Hilft das dem Menschen?"), K("Die Operation wird besser geplant.", 0, "Hilft das dem Menschen?"),
  K("Auch gesunde Zellen können geschädigt werden.", 1, "Ist das ein Nutzen?"), K("Das Krebsrisiko steigt ein wenig.", 1, "Ist das ein Nutzen?"),
  K("Die Dosis einer CT entspricht mehreren Jahren natürlicher Strahlung.", 1, "Ist eine hohe Dosis ein Nutzen?"),
];
const medS2 = korbAufgabe(["Nutzen", "Risiko"], NUTZEN_RISIKO, 5, "Ist die Aussage ein Nutzen oder ein Risiko der Strahlung in der Medizin?", "Hilft die Aussage dem Menschen, oder beschreibt sie eine mögliche Schädigung?",
  "Strahlung hilft bei Diagnose und Therapie. Sie kann aber auch gesunde Zellen schädigen. Ärztinnen wägen Nutzen und Risiko ab.", "med 2");
const MED_POOL: Frage[] = [
  { frage: "Eine Patientin fragt: „Warum macht man überhaupt Röntgenaufnahmen, wenn Strahlung schädlich ist?“ Was antwortest du?", richtig: "Der Nutzen überwiegt das kleine Risiko.", falsch: [WG("Röntgenstrahlung ist völlig harmlos.", "Röntgenstrahlung ist ionisierend. Warum nimmt man sie trotzdem?"), WG("Man röntgt nur, wenn es nichts kostet.", "Es geht nicht ums Geld. Was wird gegeneinander abgewogen?")], hint: "Was gewinnt man, was riskiert man?", erklaerung: "Eine Röntgenaufnahme hat eine kleine Dosis. Der Nutzen, etwa einen Bruch richtig zu behandeln, ist meist viel größer als das kleine Risiko." },
  { frage: "Warum nutzt man für die Szintigraphie Nuklide mit kurzer Halbwertszeit?", richtig: "Die Strahlung klingt schnell ab.", falsch: [WG("Sie strahlen gar nicht.", "Für ein Bild braucht man Strahlung. Warum ist eine kurze Halbwertszeit gut?"), WG("Sie bleiben für immer im Körper.", "Mit kurzer Halbwertszeit ist das Nuklid bald zerfallen. Was folgt daraus für die Dosis?")], hint: "Was bedeutet eine kurze Halbwertszeit für die Dauer der Bestrahlung?", erklaerung: "Ein Nuklid wie Technetium-99m (6 h) liefert genug Strahlung für das Bild und ist nach wenigen Tagen fast vollständig zerfallen." },
  { frage: "Warum dreht sich das Bestrahlungsgerät bei einer Strahlentherapie um die Patientin herum?", richtig: "So trifft die volle Dosis nur den Tumor.", falsch: [WG("Damit das Gerät nicht heiß wird.", "Es geht um die Patientin. Wo soll die Strahlung zusammenkommen?"), WG("Damit mehr gesundes Gewebe getroffen wird.", "Gesundes Gewebe soll geschont werden. Wo überlagern sich die Strahlen?")], hint: "Aus vielen Richtungen treffen sich die Strahlen in einem Punkt.", erklaerung: "Die Strahlen kommen aus vielen Richtungen und treffen sich im Tumor. Dort ist die Dosis groß, das gesunde Gewebe bekommt jeweils wenig." },
  { frage: "Warum sollen Schwangere Röntgenaufnahmen möglichst vermeiden?", richtig: "Das Ungeborene ist empfindlicher.", falsch: [WG("Röntgenstrahlung macht das Kind radioaktiv.", "Durch Röntgenstrahlung wird niemand radioaktiv. Warum ist Vorsicht trotzdem wichtig?"), WG("Schwangere bekommen eine größere Dosis.", "Die Dosis hängt vom Gerät ab. Wer ist besonders empfindlich?")], hint: "Welche Zellen teilen sich besonders oft?", erklaerung: "Beim ungeborenen Kind teilen sich Zellen sehr häufig. Es ist deshalb besonders strahlenempfindlich." },
  { frage: "Warum bekommt man bei einer Szintigraphie keinen reinen α-Strahler?", richtig: "Die Strahlung käme nicht heraus.", falsch: [WG("α-Strahler sind zu teuer.", "Es geht um die Physik. Wie weit kommt α-Strahlung im Gewebe?"), WG("α-Strahlung macht zu schöne Bilder.", "Für ein Bild muss die Strahlung den Körper verlassen. Schafft α-Strahlung das?")], hint: "Das Messgerät steht außerhalb des Körpers.", erklaerung: "α-Strahlung kommt nicht durch das Gewebe nach außen und würde im Körper nur schaden. Man nutzt γ-Strahler wie Technetium-99m." },
  { frage: "Warum ist eine CT-Untersuchung nicht für jeden kleinen Verdacht sinnvoll?", richtig: "Ihre Dosis ist recht groß.", falsch: [WG("Weil CT-Bilder ungenau sind.", "CT-Bilder sind sehr genau. Was spricht trotzdem gegen eine CT bei jedem Verdacht?"), WG("Weil eine CT keine Strahlung nutzt.", "Eine CT nutzt Röntgenstrahlung. Was folgt daraus?")], hint: "Wie groß ist die Dosis einer CT im Vergleich zu einer Röntgenaufnahme?", erklaerung: "Eine CT hat eine viel größere Dosis als eine einfache Röntgenaufnahme. Sie lohnt sich, wenn der Nutzen das Risiko klar übersteigt." },
];
const medS3 = pool2(MED_POOL);

type Gef = "a" | "b";
const gefS1: Werk = (rng) => {
  const VERGLEICHE: { a: string; b: string; r: Gef; e: string }[] = [
    { a: "ein α-Strahler in 1 m Entfernung", b: "derselbe α-Strahler eingeatmet in der Lunge", r: "b", e: "Außen stoppt Luft und Haut die α-Strahlung. In der Lunge trifft sie direkt lebende Zellen." },
    { a: "ein γ-Präparat in 1 m Entfernung", b: "dasselbe γ-Präparat in 5 m Entfernung", r: "a", e: "Je näher, desto mehr Strahlung trifft den Körper." },
    { a: "ein γ-Präparat ohne Abschirmung", b: "dasselbe γ-Präparat hinter 10 cm Blei", r: "a", e: "Blei schwächt die γ-Strahlung deutlich." },
    { a: "10 Minuten neben einem Präparat", b: "1 Minute neben demselben Präparat", r: "a", e: "Die Dosis wächst mit der Zeit." },
    { a: "ein Präparat mit 1000 Bq", b: "ein gleichartiges Präparat mit 100 000 Bq", r: "b", e: "Größere Aktivität bedeutet mehr Zerfälle und mehr Strahlung." },
    { a: "ein β⁻-Strahler hinter 1 cm Plexiglas", b: "derselbe β⁻-Strahler ohne Abschirmung auf der Haut", r: "b", e: "Plexiglas stoppt β⁻-Strahlung, auf der Haut trifft sie das Gewebe direkt." },
  ];
  const steps = sample(rng, VERGLEICHE, 2).map((v) => {
    const ka = v.a[0]!.toUpperCase() + v.a.slice(1), kb = v.b[0]!.toUpperCase() + v.b.slice(1);
    return schritt(`Was ist gefährlicher: A) ${v.a} oder B) ${v.b}?`, [wahl(rng, v.r === "a" ? `A: ${ka}` : `B: ${kb}`, [WG(v.r === "a" ? `B: ${kb}` : `A: ${ka}`, "Vergleiche Abstand, Zeit, Abschirmung, Aktivität und ob die Strahlung in den Körper gelangt.")])], "Abstand, Abschirmung, Zeit, Aktivität: Was ist bei A und B verschieden?", v.e);
  });
  return { intro: [], steps, context: `gef 1 ${steps.map((s) => s.instruction.slice(26, 60)).join("|")}` };
};
const GEF_KARTEN: Karte[] = [
  K("Strahlung kann Erbanlagen in Zellen schädigen.", 0, "Kann ionisierende Strahlung Moleküle in Zellen verändern?"), K("Je größer die Dosis, desto größer das Risiko einer Erkrankung.", 0, "Was bedeutet mehr Dosis für das Risiko?"),
  K("Eine sehr große Dosis in kurzer Zeit führt zur Strahlenkrankheit.", 0, "Was passiert bei sehr großen Dosen?"), K("Auch kleine Dosen haben ein kleines Risiko.", 0, "Gibt es eine Dosis, unter der sicher nichts passiert?"),
  K("Wer bestrahlt wurde, strahlt danach selbst.", 1, "Wird ein Mensch durch Bestrahlung radioaktiv?"), K("Strahlung unter 1 mSv ist völlig ohne Risiko.", 1, "Ist das Risiko bei kleiner Dosis wirklich null?"),
  K("Jede Dosis führt sicher zu Krebs.", 1, "Wir bekommen jedes Jahr Strahlung aus der Natur. Werden alle krank?"), K("α-Strahler sind auch im Körper harmlos.", 1, "Was geschieht, wenn α-Strahlung direkt auf Zellen trifft?"),
];
const gefS2 = korbAufgabe(["stimmt", "stimmt nicht"], GEF_KARTEN, 6, "Prüfe jede Aussage zur Gefährdung durch Strahlung.", "Strahlung schädigt mit einer Wahrscheinlichkeit, die mit der Dosis wächst.",
  "Strahlung kann Zellen schädigen. Das Risiko wächst mit der Dosis, ist aber auch bei kleinen Dosen nicht null. Bestrahlte Menschen werden nicht selbst radioaktiv.", "gef 2");
const GEF_POOL3: Frage[] = [
  { frage: "Warum kann man nicht sagen, ab welcher Dosis ein bestimmter Mensch sicher Krebs bekommt?", richtig: "Strahlenschäden treten zufällig auf.", falsch: [WG("Weil Strahlung keinen Krebs verursacht.", "Strahlung erhöht das Krebsrisiko. Warum ist der Einzelfall trotzdem nicht vorhersagbar?"), WG("Weil man Dosen nicht messen kann.", "Dosen lassen sich messen. Was ist trotzdem nicht vorhersagbar?")], hint: "Trifft die Strahlung bei jedem Menschen dieselbe Stelle in derselben Zelle?", erklaerung: "Ob eine Zelle so geschädigt wird, dass Krebs entsteht, ist Zufall. Man kann nur eine Wahrscheinlichkeit angeben." },
  { frage: "Eine Studie zeigt: Bei 100 mSv steigt das Krebsrisiko um etwa 0,5 %. Was folgt für eine einzelne Person?", richtig: "Ihr Risiko ist etwas größer.", falsch: [WG("Sie wird sicher krank.", "0,5 % sind ein kleiner Anteil. Wird dann jeder krank?"), WG("Sie kann gar nicht krank werden.", "Das Risiko steigt doch. Kann man eine Erkrankung dann ausschließen?")], hint: "Was bedeutet eine Wahrscheinlichkeit für den Einzelfall?", erklaerung: "Ein höheres Risiko heißt nicht, dass jemand sicher krank wird. Es bedeutet nur, dass unter vielen Menschen mehr erkranken." },
  { frage: "Warum vergleicht man zusätzliche Dosen gern mit der natürlichen Strahlung von etwa 2 mSv im Jahr?", richtig: "So kann man die Größe einer Dosis einordnen.", falsch: [WG("Weil natürliche Strahlung gar nicht wirkt.", "Auch natürliche Strahlung hat ein kleines Risiko. Wozu hilft der Vergleich?"), WG("Weil künstliche Strahlung anders wirkt.", "Bei gleicher Äquivalentdosis wirkt die Strahlung gleich. Wozu hilft der Vergleich?")], hint: "Was ist leichter zu verstehen: „0,05 mSv“ oder „so viel wie eine Woche natürliche Strahlung“?", erklaerung: "Der Vergleich mit der natürlichen Strahlung hilft, eine Dosis einzuordnen. Bei gleicher Äquivalentdosis wirkt künstliche Strahlung genauso wie natürliche." },
  { frage: "Was kann die Physik zur Frage „Ist diese Strahlenbelastung zumutbar?“ beitragen?", richtig: "Sie liefert Dosis und Risiko.", falsch: [WG("Die Physik beantwortet die Frage allein.", "Ob ein Risiko zumutbar ist, hängt auch von Werten ab. Was kann die Physik liefern?"), WG("Die Physik kann gar nichts beitragen.", "Ohne Messung der Dosis kann man nichts bewerten. Was liefert die Physik?")], hint: "Was ist messbar, was muss abgewogen werden?", erklaerung: "Die Physik liefert Dosis und Risiko. Ob ein Risiko zumutbar ist, ist eine Abwägung von Nutzen, Risiko und Werten." },
  { frage: "Warum sind die Folgen eines Unfalls mit radioaktiven Stoffen schwer vorherzusagen?", richtig: "Die Dosen sind sehr verschieden.", falsch: [WG("Weil radioaktive Stoffe nicht strahlen.", "Die Stoffe strahlen. Warum lassen sich die Folgen trotzdem schwer vorhersagen?"), WG("Weil Strahlung jeden gleich trifft.", "Wind, Regen und Abstand verteilen die Stoffe ungleich. Was folgt daraus?")], hint: "Wind und Regen verteilen die Stoffe ungleich.", erklaerung: "Wie viel Strahlung jemand abbekommt, hängt von Wind, Regen, Abstand und Aufenthaltsdauer ab. Dazu kommt, dass Schäden zufällig auftreten." },
  { frage: "Ein Zeitungsartikel schreibt: „Strahlung ist immer tödlich.“ Was stimmt?", richtig: "Es kommt auf die Dosis an.", falsch: [WG("Der Artikel hat recht.", "Wir sind ständig natürlicher Strahlung ausgesetzt. Ist sie dann tödlich?"), WG("Strahlung ist nie gefährlich.", "Sehr große Dosen führen zur Strahlenkrankheit. Ist Strahlung dann nie gefährlich?")], hint: "Wie viel Strahlung bekommt jeder Mensch jedes Jahr aus der Natur?", erklaerung: "Kleine Dosen wie die natürliche Strahlung haben ein sehr kleines Risiko, sehr große Dosen können tödlich sein. Es kommt auf die Dosis an." },
];
const gefS3 = pool2(GEF_POOL3);

// ---------------------------------------------------------------------------
// 3.6 Kernenergie

const SPALT_ABLAUF = ["Ein langsames Neutron trifft einen Uran-235-Kern", "Der Kern nimmt das Neutron auf und wird zu Uran-236", "Der Kern verformt sich und schwingt", "Der Kern zerfällt in zwei mittelschwere Bruchstücke", "Zwei bis drei schnelle Neutronen werden frei, die Bruchstücke fliegen mit großer Bewegungsenergie auseinander"];
const SPALT_NACH: Frage[] = [
  { frage: "Woher kommt die frei werdende Energie bei der Kernspaltung?", richtig: "aus der Kernenergie des Urankerns", falsch: [WG("aus dem auftreffenden Neutron", "Ein langsames Neutron bringt fast keine Energie mit. Woher stammt die große Energie?"), WG("aus der Verbrennung des Urans", "Bei der Spaltung verbrennt nichts. Was wird umgewandelt?")], hint: "Ein langsames Neutron bringt sehr wenig Energie mit.", erklaerung: "Die Energie stammt aus dem Urankern. Die Bruchstücke sind fester gebunden, die Differenz wird als Bewegungsenergie der Bruchstücke frei." },
  { frage: "Was geschieht mit der Bewegungsenergie der Bruchstücke im Reaktor?", richtig: "Sie wird zu thermischer Energie des Brennstabs.", falsch: [WG("Sie wird direkt zu elektrischer Energie.", "Die Bruchstücke werden im Brennstab abgebremst. Was entsteht dabei?"), WG("Sie wird wieder zu Uran.", "Die Bruchstücke werden nicht wieder zu Uran. Was geschieht beim Abbremsen?")], hint: "Die Bruchstücke werden nach wenigen Mikrometern abgebremst.", erklaerung: "Die Bruchstücke werden im Brennstab abgebremst. Ihre Bewegungsenergie wird zu thermischer Energie." },
  { frage: "Warum sind die frei werdenden Neutronen wichtig?", richtig: "Sie können weitere Kerne spalten.", falsch: [WG("Sie halten den Kern zusammen.", "Die Neutronen haben den Kern verlassen. Was können sie bei anderen Kernen bewirken?"), WG("Sie werden zu Elektronen.", "Neutronen werden nicht zu Elektronen. Was können sie bei anderen Urankernen tun?")], hint: "Was hat die erste Spaltung ausgelöst?", erklaerung: "Die frei werdenden Neutronen können weitere Urankerne spalten. So kann eine Kettenreaktion entstehen." },
  { frage: "Wie viele Neutronen werden bei einer Spaltung von Uran-235 meist frei?", richtig: "zwei bis drei", falsch: [WG("genau eines", "Dann könnte keine Kettenreaktion wachsen. Wie viele werden wirklich frei?"), WG("etwa hundert", "So viele Neutronen gibt ein Kern nicht ab. Wie viele sind es?")], hint: "Für eine Kettenreaktion braucht man mehr als ein Neutron je Spaltung.", erklaerung: "Bei einer Spaltung werden meist zwei bis drei schnelle Neutronen frei." },
  { frage: "Was sind die Spaltprodukte?", richtig: "zwei mittelschwere, meist radioaktive Kerne", falsch: [WG("zwei Heliumkerne", "Heliumkerne entstehen beim α-Zerfall. Wie groß sind die Bruchstücke einer Spaltung?"), WG("zwei neue Urankerne", "Der Urankern wird geteilt. Können die Teile dann wieder Uran sein?")], hint: "Der Urankern wird etwa in zwei Hälften geteilt.", erklaerung: "Der Urankern zerbricht in zwei mittelschwere Kerne wie Barium und Krypton. Diese sind meist radioaktiv." },
];
const spaltS1 = reiheAufgabe(SPALT_ABLAUF, "Bringe die Schritte der Kernspaltung in die richtige Reihenfolge.", "vom ersten zum letzten Schritt", "Womit beginnt die Spaltung, und was wird am Ende frei?", "Ein Neutron löst die Spaltung aus, am Ende entstehen zwei Bruchstücke und neue Neutronen.", "spalt 1", 4, SPALT_NACH);
const SPALTUNGEN = [
  { a: { A: 141, Z: 56 }, b: { A: 92, Z: 36 }, n: 3 }, { a: { A: 140, Z: 54 }, b: { A: 94, Z: 38 }, n: 2 }, { a: { A: 137, Z: 55 }, b: { A: 96, Z: 37 }, n: 3 },
  { a: { A: 134, Z: 52 }, b: { A: 100, Z: 40 }, n: 2 }, { a: { A: 147, Z: 57 }, b: { A: 87, Z: 35 }, n: 2 }, { a: { A: 131, Z: 53 }, b: { A: 102, Z: 39 }, n: 3 },
  { a: { A: 144, Z: 56 }, b: { A: 89, Z: 36 }, n: 3 }, { a: { A: 139, Z: 54 }, b: { A: 95, Z: 38 }, n: 2 }, { a: { A: 146, Z: 58 }, b: { A: 87, Z: 34 }, n: 3 },
  { a: { A: 133, Z: 51 }, b: { A: 99, Z: 41 }, n: 4 },
] as const;
const spaltS2: Werk = (rng) => {
  const s = pick(rng, SPALTUNGEN);
  const fehlt = pick(rng, ["a", "b"] as const);
  const bekannt = fehlt === "a" ? s.b : s.a, ziel = fehlt === "a" ? s.a : s.b;
  const gl = `$${nuklidTex({ A: 235, Z: 92 })} + {}^{1}_{0}\\mathsf{n} \\rightarrow ${fehlt === "a" ? "?" : nuklidTex(s.a)} + ${fehlt === "b" ? "?" : nuklidTex(s.b)} + ${s.n}\\,{}^{1}_{0}\\mathsf{n}$`;
  return {
    intro: [T(`Bei einer Kernspaltung entstehen ${s.n} Neutronen. Ergänze das fehlende Bruchstück.`), T(gl)],
    steps: [
      schritt("Welche Massenzahl hat das fehlende Bruchstück?", [zahlFeld(ziel.A, "", { label: "$A =$", tolerance: 0, fehler: [{ wert: 235 - bekannt.A, frage: "Links steht auch noch ein Neutron, rechts stehen weitere Neutronen. Hast du alle Nukleonen gezählt?" }, { wert: 236 - bekannt.A, frage: `Rechts entstehen auch noch ${s.n} Neutronen. Hast du sie abgezogen?` }] })],
        "Links und rechts müssen gleich viele Nukleonen stehen.", `235 + 1 = ${bekannt.A} + A + ${s.n}, also A = ${ziel.A}`),
      schritt("Welche Ordnungszahl hat es?", [zahlFeld(ziel.Z, "", { label: "$Z =$", tolerance: 0, fehler: [{ wert: 92 - bekannt.Z + 1, frage: "Neutronen haben die Ordnungszahl 0. Zählen sie bei der Ladung mit?" }] })],
        "Links und rechts muss die Ladung gleich sein. Neutronen tragen keine Ladung.", `92 = ${bekannt.Z} + Z, also Z = ${ziel.Z}: ${ntex(ziel)}`),
    ],
    context: `spalt 2 ${s.a.A} ${fehlt}`,
  };
};
const ENERGIE_POOL: Frage[] = [
  { frage: "Wie viel Energie wird bei einer Spaltung etwa frei, verglichen mit einer chemischen Reaktion eines Atoms?", richtig: "millionenfach mehr", falsch: [WG("etwa gleich viel", "Kernkräfte sind viel stärker als chemische Bindungen. Ist die Energie dann gleich?"), WG("etwa zehnmal so viel Energie", "Der Unterschied ist viel größer. 1 g Uran ersetzt fast 3 t Kohle.")], hint: "1 g Uran-235 liefert so viel Energie wie fast 3 Tonnen Kohle.", erklaerung: "Bei einer Spaltung werden etwa 200 MeV frei, bei der Verbrennung eines Kohlenstoffatoms nur wenige eV. Das ist etwa zehnmillionenmal so viel." },
  { frage: "Warum wird bei der Spaltung schwerer Kerne Energie frei?", richtig: "Die Bruchstücke sind fester gebunden als der Urankern.", falsch: [WG("Die Bruchstücke sind schwerer als der Urankern.", "Die Bruchstücke wiegen zusammen etwas weniger. Was bedeutet eine festere Bindung?"), WG("Das Neutron bringt die Energie mit.", "Ein langsames Neutron bringt sehr wenig Energie. Woher kommt die große Energie?")], hint: "Mittelschwere Kerne sind am festesten gebunden.", erklaerung: "Mittelschwere Kerne sind fester gebunden als sehr schwere. Bei der Spaltung wird die Differenz als Energie frei." },
  { frage: "Warum stoßen sich die beiden Bruchstücke nach der Spaltung stark ab?", richtig: "Beide sind stark positiv geladen.", falsch: [WG("Beide sind ungeladen.", "Die Bruchstücke enthalten viele Protonen. Welche Ladung haben sie?"), WG("Sie ziehen sich durch die Kernkraft an.", "Die Kernkraft reicht nur sehr kurz. Welche Kraft wirkt über größere Abstände?")], hint: "Wie viele Protonen hat jedes Bruchstück?", erklaerung: "Jedes Bruchstück hat Dutzende Protonen. Sobald sie getrennt sind, stoßen sie sich elektrisch ab und fliegen auseinander." },
  { frage: "In welcher Form wird der größte Teil der Spaltenergie zuerst frei?", richtig: "als Bewegungsenergie", falsch: [WG("als Licht", "Im Brennstab leuchtet es nicht. Was fliegt nach der Spaltung schnell auseinander?"), WG("als elektrische Energie", "Elektrische Energie entsteht erst im Generator. Was geschieht direkt bei der Spaltung?")], hint: "Was fliegt nach der Spaltung schnell auseinander?", erklaerung: "Die Bruchstücke fliegen mit großer Geschwindigkeit auseinander. Der größte Teil der Energie steckt in ihrer Bewegung." },
  { frage: "Warum muss das Neutron für die Spaltung von Uran-235 langsam sein?", richtig: "Sie werden leichter eingefangen.", falsch: [WG("Schnelle Neutronen haben keine Energie.", "Schnelle Neutronen haben sogar mehr Bewegungsenergie. Warum spalten sie Uran-235 trotzdem schlechter?"), WG("Langsame Neutronen sind schwerer.", "Die Masse ist gleich. Was ist bei langsamen Neutronen anders?")], hint: "Ein langsames Neutron bleibt länger in der Nähe des Kerns.", erklaerung: "Langsame Neutronen werden von Uran-235 viel leichter eingefangen. Deshalb bremst man sie mit einem Moderator ab." },
  { frage: "Wie viel Masse haben die Bruchstücke und Neutronen zusammen im Vergleich zu Uran-235 und Neutron vorher?", richtig: "etwas weniger", falsch: [WG("genau gleich viel", "Die Zahl der Nukleonen bleibt gleich, aber es wird Energie frei. Was bedeutet das für die Masse?"), WG("etwas mehr", "Wenn Energie frei wird, kann die Masse dann größer werden?")], hint: "Energie und Masse hängen zusammen.", erklaerung: "Die Bruchstücke wiegen zusammen etwas weniger. Dieser kleine Massenunterschied entspricht der frei werdenden Energie." },
];
const spaltS3 = pool2(ENERGIE_POOL);
const KETTE_POOL1: Frage[] = [
  { frage: "Was ist eine Kettenreaktion?", richtig: "Neutronen aus Spaltungen lösen weitere Spaltungen aus.", falsch: [WG("Uran zerfällt von selbst in einer Reihe.", "Das ist eine Zerfallsreihe. Was löst bei der Kettenreaktion jede neue Spaltung aus?"), WG("Ein Kern wird mehrmals hintereinander gespalten.", "Ein gespaltener Kern ist danach in Bruchstücken. Was trifft die nächsten Kerne?")], hint: "Was wird bei jeder Spaltung frei, und was kann es auslösen?", erklaerung: "Bei jeder Spaltung werden Neutronen frei. Treffen sie weitere Urankerne, werden diese gespalten: eine Kettenreaktion." },
  { frage: "Was geschieht bei einer unkontrollierten Kettenreaktion?", richtig: "Die Zahl der Spaltungen wächst sehr schnell.", falsch: [WG("Die Spaltungen hören sofort auf.", "Jede Spaltung setzt 2 bis 3 Neutronen frei. Was passiert mit der Zahl der Spaltungen?"), WG("Die Zahl der Spaltungen bleibt gleich.", "Gleich bleibt sie nur, wenn je Spaltung genau ein Neutron weiterwirkt. Was geschieht ohne Steuerung?")], hint: "Jede Spaltung setzt mehr als ein Neutron frei.", erklaerung: "Ohne Steuerung löst jede Spaltung mehrere neue aus. Die Zahl der Spaltungen wächst in kürzester Zeit gewaltig." },
  { frage: "Was ist in einem Kernkraftwerk das Ziel?", richtig: "Je Spaltung soll genau ein Neutron eine neue Spaltung auslösen.", falsch: [WG("Möglichst viele Neutronen sollen neue Spaltungen auslösen.", "Dann würde die Reaktion außer Kontrolle geraten. Wie viele Neutronen sollen weiterwirken?"), WG("Kein Neutron soll eine neue Spaltung auslösen.", "Dann würde die Reaktion aufhören. Wie bleibt sie gleichmäßig?")], hint: "Die Leistung soll gleich bleiben.", erklaerung: "Für eine gleichmäßige Leistung soll im Mittel genau ein Neutron je Spaltung eine neue Spaltung auslösen." },
  { frage: "Was ist die kritische Masse?", richtig: "die Mindestmenge Uran für eine Kettenreaktion", falsch: [WG("die Masse eines einzelnen Urankerns", "Ein einzelner Kern reicht nicht. Worauf kommt es an?"), WG("die Masse der Brennstäbe nach dem Betrieb", "Es geht um eine Bedingung für die Kettenreaktion. Welche?")], hint: "Bei zu wenig Uran fliegen die meisten Neutronen hinaus.", erklaerung: "In einer zu kleinen Menge Uran entweichen zu viele Neutronen. Erst ab der kritischen Masse kann sich eine Kettenreaktion selbst erhalten." },
  { frage: "Wozu dient der Moderator im Reaktor?", richtig: "Er bremst die schnellen Neutronen ab.", falsch: [WG("Er fängt alle Neutronen ein.", "Das tun die Steuerstäbe. Was macht der Moderator mit den Neutronen?"), WG("Er kühlt das Uran, damit es nicht spaltet.", "Die Spaltung soll stattfinden. Wofür braucht man langsame Neutronen?")], hint: "Uran-235 wird von langsamen Neutronen viel leichter gespalten.", erklaerung: "Der Moderator, meist Wasser, bremst die schnellen Neutronen ab. Langsame Neutronen spalten Uran-235 viel leichter." },
  { frage: "Woraus bestehen Steuerstäbe?", richtig: "aus einem Stoff, der Neutronen einfängt", falsch: [WG("aus Uran, das zusätzliche Neutronen liefert", "Steuerstäbe sollen die Reaktion bremsen können. Was müssen sie dann mit Neutronen tun?"), WG("aus Blei, das γ-Strahlung abschirmt", "Steuerstäbe wirken auf Neutronen. Was müssen sie mit ihnen tun?")], hint: "Mit den Steuerstäben regelt man die Zahl der Neutronen.", erklaerung: "Steuerstäbe enthalten Stoffe wie Bor oder Cadmium, die Neutronen einfangen. Je tiefer sie stecken, desto weniger Spaltungen." },
];
const ketteS1 = pool2(KETTE_POOL1);
type Steuer = "weniger" | "mehr" | "gleich";
const STEUER_SZENEN: Wahlszene<Steuer>[] = [
  { s: "Die Steuerstäbe werden tiefer in den Reaktor gefahren.", r: "weniger" }, { s: "Die Steuerstäbe werden ein Stück herausgezogen.", r: "mehr" },
  { s: "Bei einer Störung fallen alle Steuerstäbe in den Reaktor.", r: "weniger" }, { s: "Der Moderator fehlt, die Neutronen bleiben schnell.", r: "weniger" },
  { s: "Die Steuerstäbe bleiben, wo sie sind, und der Reaktor läuft gleichmäßig.", r: "gleich" }, { s: "Das Kühlwasser, das auch als Moderator dient, verdampft teilweise.", r: "weniger" },
];
const ketteS2 = zweiSzenen(STEUER_SZENEN, optionenSzene<Steuer>("Wie ändert sich die Zahl der Spaltungen je Sekunde?", { weniger: "Sie wird kleiner.", mehr: "Sie wird größer.", gleich: "Sie bleibt gleich." },
  { weniger: "Steuerstäbe fangen Neutronen ein, schnelle Neutronen spalten selten. Gibt es hier weniger wirksame Neutronen?", mehr: "Gibt es hier mehr Neutronen, die Uran spalten können?", gleich: "Ändert sich hier etwas an den Neutronen?" },
  "Steuerstäbe fangen Neutronen ein. Der Moderator bremst Neutronen, damit sie Uran-235 spalten können.",
  (sz) => ({ weniger: "Es stehen weniger langsame Neutronen für Spaltungen zur Verfügung. Die Zahl der Spaltungen nimmt ab.", mehr: "Die Steuerstäbe fangen weniger Neutronen ein. Die Zahl der Spaltungen nimmt zu.", gleich: "Nichts ändert sich an den Neutronen. Die Zahl der Spaltungen bleibt gleich." })[sz.r]), "kette 2");
const ketteS3: Werk = (rng) => {
  const k = pick(rng, [2, 3]);
  const n = pick(rng, k === 2 ? [3, 4, 5, 6, 7, 8, 10] : [3, 4, 5, 6, 7]);
  const s0 = pick(rng, [1, 2, 4]);
  const sp = s0 * k ** (n - 1);
  return {
    intro: [T(`Jede Spaltung setzt ${k} Neutronen frei, und jedes davon spaltet einen neuen Kern. In Generation 1 gibt es ${s0 === 1 ? "eine Spaltung" : `${s0} Spaltungen`}.`)],
    steps: [
      schritt(`Wie viele Spaltungen gibt es in Generation ${n}?`, [zahlFeld(sp, "", { label: "Spaltungen:", tolerance: 0, fehler: [{ wert: s0 * k * n, frage: "Die Zahl wächst nicht um gleich viele, sie vervielfacht sich. Womit multiplizierst du in jeder Generation?" }, { wert: s0 * k ** n, frage: "Von Generation 1 bis Generation n wird einmal weniger multipliziert, als n angibt. Wie oft also?" }] })],
        `In jeder Generation werden es ${k}-mal so viele.`, `${[...Array(n)].map((_, i) => s0 * k ** i).join(" → ")}: ${deutsch(sp)} Spaltungen`),
      schritt("Was zeigt die Rechnung?", [wahl(rng, "Ohne Steuerung wächst sie sehr schnell.", [
        WG("Die Zahl der Spaltungen wächst gleichmäßig.", "Vergleiche die Zunahme von Generation zu Generation. Ist sie immer gleich groß?"),
        WG("Nach wenigen Generationen hört die Reaktion auf.", "Die Zahl wird immer größer. Hört sie dann auf?"),
      ])], "Wie verändert sich die Zunahme von Generation zu Generation?", "Die Zahl vervielfacht sich in jeder Generation. Deshalb braucht ein Reaktor Steuerstäbe."),
    ],
    context: `kette 3 ${k} ${n} ${s0}`,
  };
};
const KKW_KETTE = ["Kernenergie im Uran", "thermische Energie im Reaktor", "Dampf treibt die Turbine an", "Generator", "elektrische Energie im Netz"];
const KKW_NACH: Frage[] = [
  { frage: "Welcher Teil eines Kernkraftwerks unterscheidet sich von einem Kohlekraftwerk?", richtig: "der Reaktor", falsch: [WG("der Generator", "Auch ein Kohlekraftwerk hat einen Generator. Was erzeugt im Kernkraftwerk die Wärme?"), WG("die Turbine", "Auch ein Kohlekraftwerk hat eine Dampfturbine. Was ist anders?")], hint: "Was erhitzt das Wasser?", erklaerung: "Turbine, Generator und Kühlturm gibt es auch im Kohlekraftwerk. Nur die Wärmequelle ist anders: Kernspaltung statt Verbrennung." },
  { frage: "Wozu braucht ein Kernkraftwerk einen Kühlturm?", richtig: "Er gibt thermische Energie an die Umgebung ab.", falsch: [WG("Er kühlt den Reaktor, damit keine Spaltung stattfindet.", "Die Spaltung soll ja stattfinden. Was muss nach der Turbine mit dem Dampf geschehen?"), WG("Er erzeugt elektrische Energie.", "Elektrische Energie liefert der Generator. Wozu dient der Kühlturm?")], hint: "Der Dampf muss nach der Turbine wieder zu Wasser werden.", erklaerung: "Nach der Turbine muss der Dampf kondensieren. Dabei wird viel thermische Energie über den Kühlturm an die Umgebung abgegeben." },
  { frage: "Warum hat ein Kernkraftwerk nur etwa 33 % Wirkungsgrad?", richtig: "Viel geht über den Kühlturm.", falsch: [WG("Weil Uran schlecht spaltet.", "Die Spaltung liefert viel Energie. Wo geht der größte Teil hin?"), WG("Weil der Generator nur ein Drittel umwandelt.", "Generatoren haben etwa 98 % Wirkungsgrad. Wo geht der große Rest hin?")], hint: "Wo wird die meiste thermische Energie abgegeben?", erklaerung: "Etwa zwei Drittel der Energie gehen als thermische Energie über den Kühlturm an die Umgebung. Das ist eine Grenze jeder Dampfturbine." },
  { frage: "Welche Energieform hat der Dampf, bevor er auf die Turbine trifft?", richtig: "thermische Energie", falsch: [WG("elektrische Energie", "Elektrische Energie entsteht erst im Generator. Was steckt im heißen Dampf?"), WG("Kernenergie", "Die Kernenergie wurde im Reaktor schon umgewandelt. Was steckt im heißen Dampf?")], hint: "Der Dampf ist heiß und steht unter hohem Druck.", erklaerung: "Der heiße Dampf trägt thermische Energie. Die Turbine wandelt sie in Bewegungsenergie um." },
  { frage: "Was ist die Aufgabe des Generators im Kraftwerk?", richtig: "Er erzeugt elektrische Energie.", falsch: [WG("Er spaltet die Urankerne.", "Das geschieht im Reaktor. Was macht der Generator mit der drehenden Welle?"), WG("Er erhitzt das Wasser.", "Das Wasser wird im Reaktor erhitzt. Was macht der Generator?")], hint: "Der Generator hängt an der Welle der Turbine.", erklaerung: "Die Turbine dreht den Generator. Er wandelt die Bewegungsenergie in elektrische Energie um." },
];
const kkwS1 = reiheAufgabe(KKW_KETTE, "Bringe die Stationen im Kernkraftwerk in die richtige Reihenfolge.", "von der Kernenergie zum Netz", "Womit beginnt alles, und was kommt im Netz an?", "Kernenergie wird zu thermischer Energie, der Dampf treibt Turbine und Generator an.", "kkw 1", 4, KKW_NACH);
const kkwS2: Werk = (rng) => {
  const p = pick(rng, [2500, 2800, 3000, 3200, 3600, 3900, 4000]);
  const eta = pick(rng, [0.32, 0.33, 0.34, 0.35]);
  const pel = Math.round(p * eta);
  const pth = p - pel;
  return {
    intro: [T(`Im Reaktor eines Kernkraftwerks werden ${deutsch(p)} MW thermische Leistung frei. Ins Netz gehen ${deutsch(pel)} MW elektrische Leistung.`)],
    steps: [
      schritt("Mit welcher Leistung wird thermische Energie über den Kühlturm abgegeben?", [zahlFeld(pth, "MW", { label: "$P_\\mathrm{th} =$", tolerance: 0.5, fehler: [{ wert: pel, frage: "Das ist die elektrische Leistung. Wie viel bleibt für den Kühlturm?" }] })], "Aufgenommen = elektrisch + thermisch", `${deutsch(p)} MW − ${deutsch(pel)} MW = ${deutsch(pth)} MW`),
      schritt("Wie verhalten sich die Pfeile im Energieflussdiagramm?", [wahl(rng, "Der Kühlturm-Pfeil ist doppelt so breit.", [
        WG("Der Pfeil zum Netz ist der breiteste von beiden.", "Vergleiche deine Werte: Welche Leistung ist größer?"),
        WG("Beide Pfeile sind gleich breit.", "Vergleiche deine Werte: Sind beide Leistungen gleich?"),
      ])], "Die Breite der Pfeile entspricht der Leistung.", `${deutsch(pth)} MW gehen über den Kühlturm, ${deutsch(pel)} MW ins Netz. Der Pfeil zum Kühlturm ist etwa doppelt so breit.`),
    ],
    context: `kkw 2 ${p} ${eta}`,
  };
};
const fEta = () => F("η = P_el / P_th", "P_el/P_th", ["η", "P_el", "P_th"], [
  { gleichung: "η = P_th / P_el", grund: "Ein Wirkungsgrad ist nie größer als 100 %. Welche Leistung gehört dann in den Zähler?" },
  { gleichung: "η = P_el · P_th", grund: "Der Wirkungsgrad ist ein Anteil. Ergibt ein Produkt zweier Leistungen einen Anteil?" },
], undefined, "Der Wirkungsgrad ist der Anteil, der als elektrische Energie ins Netz geht.");
const kkwS3: Werk = (rng) => {
  const p = pick(rng, [2500, 2800, 3000, 3200, 3600, 3900, 4000]);
  const eta = pick(rng, [0.32, 0.33, 0.34, 0.35]);
  const pel = Math.round(p * eta);
  return rechne({
    kontext: `kkw 3 ${p} ${eta}`,
    aufgabe: `Ein Kernkraftwerk setzt im Reaktor ${deutsch(p)} MW thermische Leistung frei und gibt ${deutsch(pel)} MW elektrische Leistung ab. Wie groß ist der Wirkungsgrad?`,
    gegeben: [G("P_el", "elektrische Leistung", pel, "MW"), G("P_th", "thermische Leistung im Reaktor", p, "MW")],
    gesucht: ["η", "Wirkungsgrad", "%"], formel: fEta(), antwort: "Der Wirkungsgrad beträgt {wert}.",
  }, 3, rng);
};
const SACH_WERT: Karte[] = [
  K("Ein Kernkraftwerk erzeugt im Betrieb kaum Kohlenstoffdioxid.", 0, "Lässt sich das messen?"), K("Uran-235 hat eine Halbwertszeit von 700 Millionen Jahren.", 0, "Lässt sich das messen?"),
  K("Abgebrannte Brennstäbe strahlen Hunderttausende Jahre.", 0, "Lässt sich das messen oder berechnen?"), K("Ein Kernkraftwerk hat etwa 33 % Wirkungsgrad.", 0, "Lässt sich das messen?"),
  K("Das Risiko eines Unfalls ist für die Gesellschaft nicht hinnehmbar.", 1, "Ist „hinnehmbar“ eine Messgröße oder eine Bewertung?"), K("Wir dürfen späteren Generationen keinen Abfall hinterlassen.", 1, "Ist „dürfen“ eine Frage der Messung oder der Werte?"),
  K("Klimaschutz ist wichtiger als das Risiko der Kernenergie.", 1, "Ist „wichtiger“ eine Messgröße oder eine Bewertung?"), K("Strom sollte für alle bezahlbar bleiben.", 1, "Ist „sollte“ eine Messung oder eine Bewertung?"),
];
const gesS1 = korbAufgabe(["Sachaussage", "Wertaussage"], SACH_WERT, 6, "Ist die Aussage eine Sachaussage, die man prüfen kann, oder eine Wertaussage?", "Lässt sich die Aussage messen oder berechnen? Oder steckt ein „sollte“, „darf“ oder „wichtiger“ darin?",
  "Sachaussagen lassen sich messen oder berechnen. Wertaussagen beruhen auf Abwägungen und Werten.", "ges 1");
const CHANCE_RISIKO: Karte[] = [
  K("kaum Kohlenstoffdioxid im Betrieb", 0, "Ist das gut für das Klima?"), K("große Leistung auf kleiner Fläche", 0, "Ist das ein Vorteil?"),
  K("liefert Strom unabhängig vom Wetter", 0, "Ist das ein Vorteil?"), K("wenig Brennstoff für viel Energie", 0, "Ist das ein Vorteil?"),
  K("radioaktiver Abfall muss sehr lange gelagert werden", 1, "Ist das eine Chance?"), K("schwere Unfälle sind selten, aber möglich", 1, "Ist das eine Chance?"),
  K("Uranabbau belastet die Umwelt", 1, "Ist das eine Chance?"), K("Kernmaterial könnte missbraucht werden", 1, "Ist das eine Chance?"),
];
const gesS2 = korbAufgabe(["Chance", "Risiko"], CHANCE_RISIKO, 6, "Ist die Aussage eine Chance oder ein Risiko der Kernenergie?", "Hilft die Aussage, oder beschreibt sie eine Gefahr?",
  "Kernenergie liefert viel Energie mit wenig Kohlenstoffdioxid. Abfall, Unfallgefahr und Uranabbau sind Risiken.", "ges 2");
const GES_POOL3: Frage[] = [
  { frage: "Lena sagt: „Die Physik beweist, dass Kernenergie gut ist.“ Was stimmt?", richtig: "Physik liefert Fakten, nicht Werte.", falsch: [WG("Lena hat recht.", "Ob etwas „gut“ ist, lässt sich nicht messen. Was kann die Physik liefern?"), WG("Die Physik beweist, dass Kernenergie schlecht ist.", "Auch „schlecht“ lässt sich nicht messen. Was kann die Physik liefern?")], hint: "Kann man „gut“ messen?", erklaerung: "Die Physik liefert Fakten wie Wirkungsgrad, Halbwertszeit und Risiko. Ob Kernenergie genutzt werden soll, ist eine Abwägung von Werten." },
  { frage: "Zwei Fachleute kennen dieselben Messwerte, entscheiden sich aber verschieden. Wie ist das möglich?", richtig: "Sie gewichten Klima, Risiko und Kosten verschieden.", falsch: [WG("Einer von beiden rechnet falsch.", "Beide kennen dieselben Werte. Woran kann es sonst liegen?"), WG("Messwerte haben keinen Einfluss auf Entscheidungen.", "Die Werte sind wichtig. Was kommt bei der Entscheidung noch hinzu?")], hint: "Was ist dem einen wichtiger als dem anderen?", erklaerung: "Bei gleichen Fakten können Menschen verschieden entscheiden, weil sie Klima, Risiko und Kosten unterschiedlich gewichten." },
  { frage: "Welche Frage kann die Physik allein beantworten?", richtig: "Wie lange strahlt ein bestimmter Abfall?", falsch: [WG("Soll Deutschland neue Kernkraftwerke bauen?", "Das hängt auch von Werten und Kosten ab. Welche Frage lässt sich allein durch Messen beantworten?"), WG("Ist das Risiko eines Unfalls zumutbar?", "„Zumutbar“ ist eine Bewertung. Welche Frage lässt sich messen?")], hint: "Welche Frage lässt sich durch Messen oder Rechnen beantworten?", erklaerung: "Wie lange ein Abfall strahlt, folgt aus der Halbwertszeit. Ob man Kraftwerke bauen soll, ist eine gesellschaftliche Entscheidung." },
  { frage: "Warum ist die Frage nach einem Endlager nicht nur eine Frage der Physik?", richtig: "Es geht auch um Verantwortung.", falsch: [WG("Weil Physik nichts über Strahlung weiß.", "Die Physik weiß viel über Strahlung. Was kommt bei der Frage noch hinzu?"), WG("Weil der Abfall nicht strahlt.", "Der Abfall strahlt sehr lange. Was macht die Frage über die Physik hinaus schwierig?")], hint: "Wer muss mit dem Lager leben?", erklaerung: "Die Physik sagt, wie lange der Abfall strahlt. Ob und wo man ihn lagert, ist auch eine Frage der Verantwortung für künftige Generationen." },
  { frage: "Deutschland hat den Ausstieg aus der Kernenergie beschlossen, andere Länder bauen neue Kraftwerke. Was zeigt das?", richtig: "Gleiche Physik, andere Entscheidung.", falsch: [WG("Die Physik ist in jedem Land anders.", "Die Naturgesetze sind überall gleich. Woran liegen die verschiedenen Entscheidungen?"), WG("Eines der Länder kennt die Physik nicht.", "Die Fakten sind bekannt. Was unterscheidet die Entscheidungen?")], hint: "Sind die Naturgesetze in jedem Land gleich?", erklaerung: "Die Physik ist überall gleich. Länder gewichten Klima, Risiko, Kosten und Versorgung verschieden und entscheiden deshalb unterschiedlich." },
  { frage: "Welche Aussage ist eine Wertaussage?", richtig: "Das Risiko eines Unfalls ist zu groß.", falsch: [WG("Ein Kernkraftwerk erzeugt im Betrieb kaum Kohlenstoffdioxid.", "Das lässt sich messen. Welche Aussage enthält eine Bewertung?"), WG("Uran-238 hat eine Halbwertszeit von 4,5 Milliarden Jahren.", "Das lässt sich messen. Welche Aussage enthält eine Bewertung?")], hint: "„Zu groß“ ist eine Bewertung.", erklaerung: "Ob ein Risiko zu groß ist, hängt von Werten ab. Messwerte allein entscheiden das nicht." },
];
const gesS3 = pool2(GES_POOL3);

// ---------------------------------------------------------------------------

export const phy10AtomBlocks: BlockDef[] = [
  block3("atom-kern-huelle", [atomS1, atomS2, atomS3], WTR),
  block3("atom-bausteine", [bausteinS1, bausteinS2, bausteinS3]),
  block3("atom-ionisation", [ionS1, ionS2, ionS3]),
  block3("nuklid-schreibweise", [nuklidS1, nuklidS2, nuklidS3]),
  block3("nuklid-isotop", [isoS1, isoS2, isoS3]),
  block3("kernkraft-stabilitaet", [kraftS1, kraftS2, kraftS3]),
  block3("strahlung-arten", [artenS1, artenS2, artenS3]),
  block3("strahlung-abschirmung", [abschS1, abschS2, abschS3]),
  block3("strahlung-ablenkung", [ablenkS1, ablenkS2, ablenkS3]),
  block3("strahlung-ionisation-zufall", [zufallS1, zufallS2, zufallS3], WTR),
  block3("strahlung-entstehung", [entstehS1, entstehS2, entstehS3]),
  block3("zaehlrohr-aufbau", [zaehlS1, zaehlS2, zaehlS3], WTR),
  block3("strahlung-verwandtschaft", [verwandtS1, verwandtS2, verwandtS3]),
  block3("zerfall-gleichung", [gleichungS1, gleichungS2, gleichungS3]),
  block3("nuklidkarte-lesen", [karteS1, karteS2, karteS3]),
  block3("zerfallsreihe", [reiheS1, reiheS2, reiheS3]),
  block3("halbwertszeit-anteil", [hwzS1, hwzS2, hwzS3], WTR),
  block3("abklingkurve", [abklingS1, abklingS2, abklingS3], WTR),
  block3("aktivitaet-berechnen", [aktS1, aktS2, aktS3], WTR),
  block3("zerfall-abfall-bewerten", [abfallS1, abfallS2, abfallS3], WTR),
  block3("dosis-begriffe", [dosisBegrS1, dosisBegrS2, dosisBegrS3]),
  block3("dosis-berechnen", [dosisS1, dosisS2, dosisS3], WTR),
  block3("strahlenbelastung-einordnen", [belastS1, belastS2, belastS3], WTR),
  block3("strahlenschutz-regeln", [schutzS1, schutzS2, schutzS3]),
  block3("strahlung-wirkung-medizin", [medS1, medS2, medS3]),
  block3("strahlung-gefaehrdung", [gefS1, gefS2, gefS3]),
  block3("kernspaltung-ablauf", [spaltS1, spaltS2, spaltS3]),
  block3("kettenreaktion", [ketteS1, ketteS2, ketteS3], WTR),
  block3("kernkraftwerk-energiekette", [kkwS1, kkwS2, kkwS3], WTR),
  block3("kernenergie-gesellschaft", [gesS1, gesS2, gesS3]),
];
