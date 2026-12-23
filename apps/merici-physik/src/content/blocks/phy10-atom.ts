// Physik Jahrgang 10, Kapitel 3 „Atom- und Kernphysik“ nach KATALOG-JG09-10.md (Abschnitte 3.1 bis 3.6).
// Fachlich: Kern etwa 10⁻¹⁴ m, Atom etwa 10⁻¹⁰ m; N = A − Z; α: A − 4, Z − 2; β⁻: Z + 1; γ: nur Energie; nach n Halbwertszeiten (1/2)ⁿ;
// A = Zerfälle je Sekunde (Bq); D = E/m (Gy), H = w · D (Sv) mit w = 20 für α, 1 für β und γ.
// Nicht aufgenommen: Lorentzkraft (Ablenkung im Magnetfeld nur qualitativ), Massendefekt quantitativ, Zerfallsgesetz mit e-Funktion.
// Hausregeln: Gründe als Denkfragen, nie „verloren“ oder „verbraucht“, jede Szene trägt ihre eigene richtige Antwort, Werte aus echten Nukliddaten.
import type { BlockDef, Content, Level, NumberGap, Rng, SketchContent, SketchItem } from "../types";
import { nuklidTex, tochter, zerfallReihe, type Nuklid, type ZerfallArt } from "../physik/kernformate";
import { koerbe, type KorbKarte } from "./phy5-kit";
import { ordnen, selectGap, zahlGap, zuordnen, type ZahlFehler } from "../physik/formatkit";
import { block, deutsch, F, fragen, G, pick, rechne, sample, schritt, shuffled, wahl, zahlFeld, type Frage, type Gen, type Hilfsmittel } from "./phy8-kit";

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
interface Wahlszene<K extends string> { s: string; r: K; w?: string; g?: Partial<Record<string, string>> }
const optionenSzene = <K extends string>(frage: string, texte: Record<K, string>, gruende: Record<K, string>, hint: string, erklaerung: (sz: Wahlszene<K>) => string) =>
  (rng: Rng, sz: Wahlszene<K>): Gen => ({
    intro: [T(sz.s)],
    steps: [schritt(frage, [wahl(rng, texte[sz.r], (Object.keys(texte) as K[]).filter((k) => k !== sz.r).map((k) => WG(texte[k], sz.g?.[k] ?? gruende[k])))], hint, erklaerung(sz))],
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

/** reine Zahl ohne Einheit (Ziffernfeld); Fehlerwerte gleich der Lösung oder doppelt fallen weg */
const anzahl = (label: string, answer: number, fehler: ZahlFehler[] = [], extra: Partial<NumberGap> = {}, nach = ""): Content => {
  // Kommazahlen als Fehlerwert nur, wenn das Feld selbst ein Komma erlaubt
  const f = fehler.filter((x, i) => (Number.isInteger(x.wert) || !Number.isInteger(answer)) && Math.abs(x.wert - answer) > 1e-9 && fehler.findIndex((y) => Math.abs(y.wert - x.wert) < 1e-9) === i);
  return { t: "text", parts: [`${label} `, zahlGap(answer, { ...extra, fehler: f }), ...(nach ? [` ${nach}`] : [])] };
};
/** Ladung in Elementarladungen: Vorzeichentaste immer da, damit sie nichts verrät */
const ladung = (answer: number, fehler: ZahlFehler[] = []): Content => {
  const f = fehler.filter((x, i) => x.wert !== answer && fehler.findIndex((y) => y.wert === x.wert) === i);
  return { t: "text", parts: ["Ladung = ", zahlGap(answer, { signed: true, fehler: f }), " $e$"] };
};
/** Fehlerwerte, die der Antwort eines Felds im selben Schritt gleichen, fallen weg */
const ohne = (antworten: number[], fehler: ZahlFehler[]): ZahlFehler[] => fehler.filter((f) => !antworten.includes(f.wert));
const skizze = (width: number, height: number, items: SketchItem[], alt: string): SketchContent => ({ t: "sketch", width, height, items, alt });

// ---------------------------------------------------------------------------
// 3.1 Der Aufbau des Atoms

const KERN_HUELLE: Karte[] = [
  K("Proton", 0, "Wo sitzen die positiv geladenen Teilchen?"), K("Neutron", 0, "Wo sitzen die ungeladenen Teilchen?"), K("fast die gesamte Masse des Atoms", 0, "Wo sitzen die schweren Teilchen?"),
  K("positive Ladung des Atoms", 0, "Welcher Teil des Atoms ist positiv geladen?"), K("Nukleonen", 0, "Nukleonen heißen auch Kernbausteine. Wo sind sie?"),
  K("Elektron", 1, "Wo bewegen sich die leichten, negativ geladenen Teilchen?"), K("fast der gesamte Raum des Atoms", 1, "Der Kern ist winzig. Was füllt den Rest des Atoms?"),
  K("negative Ladung des Atoms", 1, "Welcher Teil des Atoms ist negativ geladen?"), K("Teilchen, die bei der Ionisation entfernt werden", 1, "Welche Teilchen sind am leichtesten aus dem Atom zu lösen?"),
];
const atomS1 = korbAufgabe(["Kern", "Hülle"], KERN_HUELLE, 6, "Gehört es zum Atomkern oder zur Atomhülle?", "Welche Teilchen sind schwer, welche leicht? Wo sitzt jedes von ihnen?",
  "Der Kern besteht aus Protonen und Neutronen und enthält fast die ganze Masse. Die Hülle aus Elektronen füllt fast den ganzen Raum.", "atom 1");
const atomS2: Werk = (rng) => {
  // Kerne höchstens etwa 1,5 · 10⁻¹⁴ m, Atome 1 bis 5 · 10⁻¹⁰ m, Verhältnis zwischen 10⁴ und 10⁵
  const paare = [1, 1.5, 2, 2.5, 3, 4, 5].flatMap((ka) => [0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5].filter((kk) => ka / kk >= 1 && ka / kk <= 10).map((kk) => [ka, kk] as const));
  const [ka, kk] = pick(rng, paare);
  const f = r3((ka * 1e-10) / (kk * 1e-14));
  const mal = (x: number) => (x === 1 ? "" : `${deutsch(x)} · `);
  // der zweite Schritt wechselt: Kern im Modell schätzen, Masse, Versuch mit einer dünnen Folie
  const art = pick(rng, ["modell", "masse", "folie"] as const);
  const D = pick(rng, [20, 50, 100, 200]);
  const d = r3((D * 1000) / f);
  const folgerung =
    art === "modell"
      ? schritt(`Stell dir das Atom ${D} m groß vor. Wie groß wäre dann der Kern?`, [zahlFeld(d, "mm", { label: "Kerndurchmesser", relTolerance: 0.02, fehler: [{ wert: r3(D / f), frage: "Das ist der Wert in Metern. Gefragt sind Millimeter." }, { wert: r3(d / 10), frage: "Prüfe die Umrechnung: Wie viele Millimeter hat ein Meter?" }] })],
          "Wie oft passt der Kern nebeneinander in das Atom? Dieser Faktor gilt auch im Modell.", `${D} m : ${deutsch(f)} ≈ ${deutsch(d)} mm`)
      : art === "masse"
        ? schritt("Wo steckt fast die ganze Masse dieses Atoms?", [wahl(rng, "in dem winzigen Kern", [
            WG("gleichmäßig im ganzen Atom verteilt", "Welche Teilchen sind schwer, und wo sitzen sie?"),
            WG("in der Hülle, weil sie fast den ganzen Raum füllt", "Viel Raum heißt nicht viel Masse. Wie schwer ist ein Elektron gegenüber einem Proton?"),
          ])], "Welche Teilchen sind schwer, und wo sitzen sie?", "Protonen und Neutronen sind viel schwerer als Elektronen. Deshalb steckt fast die ganze Masse in dem winzigen Kern.")
        : schritt("Viele α-Teilchen treffen auf eine sehr dünne Folie aus solchen Atomen. Was erwartest du?", [wahl(rng, "Fast alle fliegen nahezu geradeaus hindurch.", [
            WG("Die meisten prallen zurück.", `Der Kern ist ${deutsch(f)}-mal kleiner als das Atom. Wie oft trifft ein Teilchen dann genau auf einen Kern?`),
            WG("Alle bleiben an der Oberfläche stecken.", "Wie viel vom Atom ist mit dem Kern ausgefüllt? Was hält die Teilchen im übrigen Raum auf?"),
          ])], "Wie viel Platz nimmt der Kern im Atom ein, und wie oft wird er deshalb getroffen?", "Der Kern ist winzig, das Atom fast leer. Nur selten kommt ein α-Teilchen einem Kern so nahe, dass es stark abgelenkt wird.");
  return {
    intro: [T(`Ein Atom hat einen Durchmesser von $${mal(ka)}10^{-10}$ m, sein Kern einen Durchmesser von $${mal(kk)}10^{-14}$ m.`)],
    steps: [
      schritt("Wie viel mal so groß ist der Durchmesser des Atoms wie der des Kerns?", [anzahl("Faktor =", f, [{ wert: r3(ka / kk), frage: "Hast du die Zehnerpotenzen mitgerechnet? Welche Hochzahl ergibt 10⁻¹⁰ : 10⁻¹⁴?" }, { wert: r3(f / 100), frage: "Prüfe die Hochzahl: Von −10 bis −14 sind es wie viele Schritte?" }], { relTolerance: 0.01, decimal: true })],
        "Teile zuerst die Zahlen vor den Zehnerpotenzen, dann die Zehnerpotenzen. Welche Hochzahl bleibt?", `${deutsch(ka)} : ${deutsch(kk)} · 10⁴ ≈ ${deutsch(f)}`),
      folgerung,
    ],
    context: `atom 2 ${ka} ${kk} ${art}${art === "modell" ? ` ${D}` : ""}`,
  };
};
const KERNMODELLE = [
  { s: "einer Stecknadelspitze mit 0,8 mm Durchmesser", kern: 0.0008 }, { s: "einem Stecknadelkopf mit 1 mm Durchmesser", kern: 0.001 }, { s: "einem Reiskorn mit 2 mm Durchmesser", kern: 0.002 },
  { s: "einem Pfefferkorn mit 4 mm Durchmesser", kern: 0.004 }, { s: "einer Erbse mit 5 mm Durchmesser", kern: 0.005 }, { s: "einem Kirschkern mit 8 mm Durchmesser", kern: 0.008 },
  { s: "einer Murmel mit 1 cm Durchmesser", kern: 0.01 }, { s: "einer Walnuss mit 4 cm Durchmesser", kern: 0.04 }, { s: "einem Tischtennisball mit 4 cm Durchmesser", kern: 0.04 },
  { s: "einem Tennisball mit 6,5 cm Durchmesser", kern: 0.065 }, { s: "einer Orange mit 8 cm Durchmesser", kern: 0.08 }, { s: "einer Grapefruit mit 10 cm Durchmesser", kern: 0.1 }, { s: "einem Fußball mit 22 cm Durchmesser", kern: 0.22 },
] as const;
const VERGLEICH = [
  { nom: "ein Klassenzimmer", dat: "einem Klassenzimmer", von: 7, bis: 13 }, { nom: "ein Fußballfeld", dat: "einem Fußballfeld", von: 75, bis: 130 },
  { nom: "ein ganzer Stadtteil", dat: "einem ganzen Stadtteil", von: 750, bis: 1500 }, { nom: "eine ganze Stadt", dat: "einer ganzen Stadt", von: 4000, bis: 25000 },
] as const;
// nur Kombinationen, deren Ergebnis klar in eine Klasse fällt
const MASSSTAB = KERNMODELLE.flatMap((m) => [10000, 20000, 50000, 100000].flatMap((fak) => {
  const atom = r3(m.kern * fak);
  const v = VERGLEICH.find((x) => atom >= x.von && atom <= x.bis);
  return v ? [{ m, fak, atom, v }] : [];
}));
const atomS3: Werk = (rng) => {
  const { m, fak, atom, v } = pick(rng, MASSSTAB);
  const o = (x: number) => (x >= 1000 ? `${deutsch(r3(x / 1000))} km` : x >= 1 ? `${deutsch(r3(x))} m` : x >= 0.01 ? `${deutsch(r3(x * 100))} cm` : `${deutsch(r3(x * 1000))} mm`);
  return {
    intro: [T(`In einem Modell wird der Atomkern zu ${m.s} vergrößert. Das Atom ist ${deutsch(fak)}-mal so groß wie der Kern.`)],
    steps: [
      schritt("Wie groß wäre das Atom im Modell?", [zahlFeld(atom, "m", { label: "Durchmesser =", relTolerance: 0.02, fehler: [{ wert: r3(m.kern / fak), frage: "Das Atom ist größer als der Kern. Musst du dann teilen?" }] })],
        "Was heißt „so viel mal so groß“ für die Rechnung?", `${o(m.kern)} · ${deutsch(fak)} = ${o(atom)}`),
      schritt("Welcher Vergleich passt zur Größe des Atoms im Modell?", [wahl(rng, v.nom, VERGLEICH.filter((x) => x !== v).map((x) => WG(x.nom, `Vergleiche mit deinem Ergebnis von ${o(atom)}. Passt die Größe?`)))],
        "Wie groß ist ungefähr ein Klassenzimmer, ein Fußballfeld, eine Stadt?", `${o(atom)} entspricht etwa der Größe von ${v.dat}.`),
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
        anzahl("Protonen:", n.Z, ohne([n.Z, N], [{ wert: n.A, frage: "Die Massenzahl zählt Protonen und Neutronen zusammen. Welche Zahl gibt nur die Protonen an?" }])),
        anzahl("Neutronen:", N, ohne([n.Z, N], [{ wert: n.A, frage: "Die Massenzahl enthält auch die Protonen. Was musst du abziehen?" }, { wert: n.A + n.Z, frage: "Die Neutronen sind ein Teil der Massenzahl. Musst du addieren oder subtrahieren?" }])),
        anzahl("Elektronen:", n.Z, ohne([n.Z, N], [{ wert: n.A, frage: "Elektronen sitzen in der Hülle. Welche Teilchen im Kern gleichen sie aus?" }])),
      ], "Welche Zahl nennt, wie viele Protonen im Kern sitzen? Was zählt die Massenzahl?", `Protonen: Z = ${n.Z}\nNeutronen: N = A − Z = ${n.A} − ${n.Z} = ${N}\nElektronen: so viele wie Protonen, also ${n.Z}`),
    ],
    context: `baustein 2 ${n.name}`,
  };
};

const EL_KLEIN = ["", "Wasserstoff", "Helium", "Lithium", "Beryllium", "Bor", "Kohlenstoff", "Stickstoff", "Sauerstoff", "Fluor", "Neon", "Natrium", "Magnesium", "Aluminium", "Silicium"];
/** reale kleine Atome und Ionen: Protonen, Neutronen, Ladung */
const TEILCHENBILDER: readonly (readonly [number, number, number])[] = [
  [1, 1, 0], [1, 2, 0], [2, 1, 0], [2, 2, 0], [3, 3, 0], [3, 4, 0], [3, 4, 1], [4, 5, 0], [4, 5, 2], [5, 5, 0], [5, 6, 0], [6, 6, 0], [6, 7, 0], [6, 8, 0], [7, 7, 0], [7, 8, 0], [7, 7, -3],
  [8, 8, 0], [8, 8, -2], [8, 10, 0], [9, 10, 0], [9, 10, -1], [10, 10, 0], [10, 12, 0], [11, 12, 0], [11, 12, 1], [12, 12, 0], [12, 12, 2], [13, 14, 0], [13, 14, 3],
];
/** Atommodell: Kern aus Protonen (Plus) und Neutronen (grau), Elektronen (Minus) auf Bahnen. Zeichen als Striche, damit sie im Teilchen bleiben. */
const atomBild = (rng: Rng, Z: number, N: number, q: number): SketchContent => {
  const kern = shuffled(rng, [...Array.from({ length: Z }, () => "p"), ...Array.from({ length: N }, () => "n")]);
  const lagen = kern.map((_, i) => { const r = 0.55 * Math.sqrt(i + 0.2), a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a)] as const; });
  const kernRand = Math.max(...lagen.map(([x, y]) => Math.hypot(x, y))) + 0.4;
  const schalen: number[] = [];
  let rest = Z - q;
  for (const platz of [2, 8, 8]) { if (rest > 0) { schalen.push(Math.min(platz, rest)); rest -= platz; } }
  const radius = (i: number) => r2(kernRand + 1 + i * 1.1);
  const m = r2(radius(Math.max(0, schalen.length - 1)) + 0.6);
  const zeichen = (x: number, y: number, plus: boolean): SketchItem[] => [
    { k: "line", from: [r2(x - 0.2), y], to: [r2(x + 0.2), y] },
    ...(plus ? [{ k: "line", from: [x, r2(y - 0.2)], to: [x, r2(y + 0.2)] } as SketchItem] : []),
  ];
  const items: SketchItem[] = [];
  kern.forEach((art, i) => {
    const x = r2(m + lagen[i]![0]), y = r2(m + lagen[i]![1]);
    items.push({ k: "circle", center: [x, y], r: 0.38, fill: art === "p" ? "coral" : "muted" }, ...(art === "p" ? zeichen(x, y, true) : []));
  });
  schalen.forEach((n, schale) => {
    const R = radius(schale);
    // Bahn als Bögen zwischen den Elektronen: kein Strich läuft durch ein Minus
    const luecke = r2((Math.asin(0.5 / R) * 180) / Math.PI);
    for (let i = 0; i < n; i++) {
      const von = (360 * i) / n + (schale * 0.4 * 180) / Math.PI;
      items.push({ k: "arc", center: [m, m], r: R, from: r2(von + luecke), to: r2(von + 360 / n - luecke), dashed: true, color: "muted" });
    }
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n + schale * 0.4;
      const x = r2(m + R * Math.cos(a)), y = r2(m + R * Math.sin(a));
      items.push({ k: "circle", center: [x, y], r: 0.38, fill: true }, ...zeichen(x, y, false));
    }
  });
  return skizze(r2(2 * m), r2(2 * m), items, `Atommodell mit ${Z} Protonen (Plus), ${N} Neutronen (grau) im Kern und ${Z - q} Elektronen (Minus) auf Bahnen`);
};
const bausteinS3: Werk = (rng) => {
  const [Z, N, q] = pick(rng, TEILCHENBILDER);
  const A = Z + N, e = Z - q, el = EL_KLEIN[Z]!;
  const nah = [Z - 1, Z + 1, Z + 2, Z - 2].filter((z) => z >= 1 && z <= 14).slice(0, 3);
  return {
    intro: [T("Im Modell trägt jedes Proton ein Plus, jedes Elektron ein Minus. Neutronen sind grau."), atomBild(rng, Z, N, q), tab(["Ordnungszahl", ...["1", "2", "3", "4", "5", "6", "7"]], [["Element", ...[1, 2, 3, 4, 5, 6, 7].map((z) => EL_KLEIN[z]!)]]), tab(["Ordnungszahl", ...["8", "9", "10", "11", "12", "13", "14"]], [["Element", ...[8, 9, 10, 11, 12, 13, 14].map((z) => EL_KLEIN[z]!)]])],
    steps: [
      schritt("Zähle im Bild: Wie groß sind Massenzahl und Ordnungszahl?", [
        anzahl("$A =$", A, ohne([A, Z], [{ wert: N, frage: "Die Massenzahl zählt alle Teilchen im Kern. Welche fehlen noch?" }, { wert: A + e, frage: "Gehören die Elektronen zum Kern?" }])),
        anzahl("$Z =$", Z, ohne([A, Z], [{ wert: N, frage: "Die Ordnungszahl zählt nur eine Teilchensorte im Kern. Welche trägt ein Plus?" }, { wert: e, frage: "Die Ordnungszahl zählt Teilchen im Kern, nicht in der Hülle." }])),
      ], "Welche Teilchen liegen im Kern, und welche Sorte legt das Element fest?", `Im Kern ${Z === 1 ? "ist 1 Proton" : `sind ${Z} Protonen`} und ${N === 1 ? "1 Neutron" : `${N} Neutronen`}: A = ${A}, Z = ${Z}.`),
      schritt("Welche Ladung hat das Teilchen insgesamt?", [ladung(q, [{ wert: -q, frage: "Protonen sind positiv, Elektronen negativ. Welche Sorte ist in der Überzahl?" }, { wert: Z, frage: "Auch die Elektronen tragen Ladung. Was bleibt übrig, wenn du sie abziehst?" }])],
        "Zähle Plus und Minus. Welche Sorte bleibt übrig?", `${Z === 1 ? "1 Proton" : `${Z} Protonen`} und ${e === 1 ? "1 Elektron" : `${e} Elektronen`}: Ladung ${q === 0 ? "0" : q > 0 ? `+${q}` : `−${-q}`}.`),
      schritt("Welches Element ist es?", [{ t: "text", parts: ["Element: ", selectGap(rng, el, nah.map((z) => ({ text: EL_KLEIN[z]!, grund: "Zähle die Protonen und suche die Ordnungszahl in der Tabelle." })))] }],
        "Welche Teilchenzahl entscheidet über das Element?", `${Z === 1 ? "1 Proton" : `${Z} Protonen`}: ${el}.`),
    ],
    context: `baustein 3 ${Z} ${N} ${q}`,
  };
};

/** übliche Ionen: Element, Protonen, Ladung */
const IONEN: readonly (readonly [string, number, number])[] = [
  ["Lithium", 3, 1], ["Natrium", 11, 1], ["Kalium", 19, 1], ["Rubidium", 37, 1], ["Beryllium", 4, 2], ["Magnesium", 12, 2], ["Calcium", 20, 2], ["Strontium", 38, 2], ["Barium", 56, 2],
  ["Aluminium", 13, 3], ["Fluor", 9, -1], ["Chlor", 17, -1], ["Brom", 35, -1], ["Iod", 53, -1], ["Sauerstoff", 8, -2], ["Schwefel", 16, -2], ["Selen", 34, -2], ["Stickstoff", 7, -3], ["Phosphor", 15, -3], ["Eisen", 26, 3], ["Zink", 30, 2],
];
const ionS1: Werk = (rng) => {
  const schritte = sample(rng, IONEN, 2).map(([el, Z, d]) => {
    const e = Z - d;
    return schritt(`Ein Teilchen ${el} hat ${Z} Protonen und ${e} Elektronen. Welche Ladung hat es, in Elementarladungen?`, [ladung(d, [{ wert: -d, frage: "Protonen sind positiv, Elektronen negativ. Welche Sorte ist in der Überzahl?" }, { wert: Z, frage: "Auch die Elektronen tragen Ladung. Was bleibt übrig, wenn du sie abziehst?" }])],
      "Welche Teilchen sind positiv, welche negativ? Welche Sorte bleibt übrig?", `${Z} − ${e} = ${d > 0 ? `+${d}` : `−${-d}`}`);
  });
  return { intro: [], steps: schritte, context: `ion 1 ${schritte.map((s) => s.instruction.slice(14, 70)).join("|")}` };
};
type Ion = "pos" | "neg" | "neutral";
const ION_SZENEN: Wahlszene<Ion>[] = [
  { s: "Ein Natrium-Atom gibt ein Elektron ab.", r: "pos" }, { s: "Ein Chlor-Atom nimmt ein Elektron auf.", r: "neg" },
  { s: "Ein Magnesium-Atom gibt zwei Elektronen ab.", r: "pos" }, { s: "Ein Sauerstoff-Atom nimmt zwei Elektronen auf.", r: "neg" },
  { s: "α-Strahlung schlägt aus einem Stickstoff-Atom der Luft ein Elektron heraus.", r: "pos" },
  { s: "Ein Atom gibt kein Elektron ab und nimmt keines auf, es wird nur schneller.", r: "neutral" },
  { s: "Ein Fluor-Atom fängt ein freies Elektron ein.", r: "neg" }, { s: "UV-Licht löst aus einem Zink-Atom ein Elektron heraus.", r: "pos" },
  { s: "Ein Argon-Atom wird erwärmt, ohne dass ein Elektron austritt.", r: "neutral" },
];
const ionS2 = zweiSzenen(ION_SZENEN, optionenSzene<Ion>("Was entsteht?",
  { pos: "ein positives Ion", neg: "ein negatives Ion", neutral: "ein neutrales Atom" },
  { pos: "Fehlen dem Teilchen danach Elektronen?", neg: "Hat das Teilchen danach zusätzliche Elektronen?", neutral: "Ändert sich hier die Zahl der Elektronen?" },
  "Ändert sich die Zahl der Elektronen? Welche Ladung überwiegt danach?",
  (sz) => (sz.r === "neutral" ? "Die Zahl der Elektronen bleibt gleich, das Atom bleibt neutral." : sz.r === "pos" ? "Es fehlen Elektronen, die Protonen überwiegen: ein positives Ion." : "Es sind zusätzliche Elektronen da: ein negatives Ion.")), "ion 2");
const ION_POOL: Frage[] = [
  { frage: "Was bedeutet es, dass eine Strahlung „ionisierend“ ist?", richtig: "Sie schlägt Elektronen aus Atomen.", falsch: [WG("Sie kann Atomkerne in zwei Teile spalten.", "Dafür braucht man meist Neutronen. Was macht ionisierende Strahlung mit der Hülle?"), WG("Sie macht Stoffe radioaktiv.", "Ein bestrahlter Stoff wird dadurch meist nicht selbst radioaktiv. Was geschieht mit seinen Atomen?")], hint: "Woher kommt der Name? Überlege, was ein Ion ist und wie es entsteht.", erklaerung: "Ionisierende Strahlung hat genug Energie, um Elektronen aus Atomen herauszuschlagen. Die Atome werden zu Ionen." },
  { frage: "Ein Metalldraht wird so stark erhitzt, dass er glüht. Was geschieht an seiner Oberfläche?", richtig: "Elektronen treten aus dem Metall aus.", falsch: [WG("Protonen treten aus dem Metall aus.", "Protonen sitzen fest im Kern. Welche Teilchen sind leicht beweglich?"), WG("Neutronen werden frei.", "Neutronen sitzen im Kern. Reicht die Wärme, um den Kern zu verändern?")], hint: "Welche Teilchen im Metall sitzen fest, und welche können sich bewegen?", erklaerung: "Beim glühelektrischen Effekt bekommen Elektronen im heißen Metall so viel Energie, dass sie austreten." },
  { frage: "Warum entlädt sich ein geladenes Elektroskop, wenn ein radioaktiver Stoff in der Nähe ist?", richtig: "Die Strahlung macht die Luft leitend.", falsch: [WG("Die Strahlung zieht die Ladung magnetisch ab.", "Die Strahlung erzeugt in der Luft geladene Teilchen. Was können diese tun?"), WG("Der Stoff ist selbst geladen.", "Auch ein ungeladener radioaktiver Stoff entlädt das Elektroskop. Was macht die Strahlung mit der Luft?")], hint: "Die Ladung muss irgendwohin. Was liegt zwischen Elektroskop und Umgebung, und was macht die Strahlung damit?", erklaerung: "Die Strahlung erzeugt in der Luft Ionen und freie Elektronen. Die Luft leitet, die Ladung fließt ab." },
  { frage: "Wodurch unterscheidet sich ein Natrium-Ion von einem Natrium-Atom?", richtig: "durch die Zahl der Elektronen", falsch: [WG("durch die Zahl der Protonen", "Mit anderer Protonenzahl wäre es ein anderes Element. Was ändert sich beim Ion?"), WG("durch die Zahl der Neutronen", "Andere Neutronenzahl ergibt ein anderes Isotop. Was ändert sich beim Ion?")], hint: "Vergleiche Kern und Hülle: Was legt das Element fest, und was die Ladung?", erklaerung: "Ion und Atom haben gleich viele Protonen und Neutronen. Sie unterscheiden sich nur in der Zahl der Elektronen." },
  { frage: "Warum ist ionisierende Strahlung für Lebewesen gefährlich?", richtig: "Sie kann Moleküle in Zellen schädigen.", falsch: [WG("Sie macht Lebewesen radioaktiv.", "Die Strahlung wirkt auf die Moleküle in den Zellen. Was geschieht mit ihnen?"), WG("Sie erwärmt den Körper sehr stark.", "Die Energie reicht meist nicht für eine spürbare Erwärmung. Was macht sie stattdessen in den Zellen?")], hint: "Zellen bestehen aus Molekülen. Was hält deren Atome zusammen?", erklaerung: "Werden Elektronen aus Molekülen geschlagen, können chemische Bindungen brechen. So können zum Beispiel Erbanlagen geschädigt werden." },
  { frage: "In einer Glühkathode werden Elektronen frei. Wozu braucht man dort die hohe Temperatur?", richtig: "Die Elektronen brauchen Energie zum Austreten.", falsch: [WG("Die Atomkerne des Metalls müssen zerfallen.", "Die Kerne bleiben unverändert. Was brauchen die Elektronen, um das Metall zu verlassen?"), WG("Das Metall soll schmelzen.", "Das Metall bleibt fest. Was brauchen die Elektronen?")], hint: "Was gibt die Wärme den Teilchen im Metall, und wer hält sie dort fest?", erklaerung: "Die Wärme gibt den Elektronen Energie. Erst mit genug Energie können sie das Metall verlassen." },
];
ION_POOL.push(
  { frage: "Ein isolierter Metalldraht glüht und Elektronen treten aus. Keine Elektronen fließen nach. Wie ist der Draht danach geladen?", richtig: "positiv", falsch: [WG("negativ", "Elektronen verlassen den Draht. Welche Ladungen bleiben dann in der Überzahl zurück?"), WG("Er bleibt ungeladen.", "Die ausgetretenen Elektronen nehmen negative Ladung mit. Was bleibt im Draht?")], hint: "Zähle in Gedanken die positiven und negativen Ladungen vorher und nachher.", erklaerung: "Der Draht gibt negative Ladung ab, also überwiegen die positiven Protonen. Er ist positiv geladen." },
  { frage: "Warum leitet Luft nach einer Bestrahlung besser, obwohl sie vorher kaum leitet?", richtig: "Es gibt jetzt bewegliche Ladungsträger.", falsch: [WG("Die Luft wird dabei sehr heiß.", "Die Energie reicht für eine spürbare Erwärmung nicht. Was entsteht stattdessen in der Luft?"), WG("Die Atome bekommen mehr Protonen.", "Die Protonen sitzen fest im Kern. Was wird aus den Atomen gelöst?")], hint: "Was braucht ein Stoff, damit Strom fließen kann? Was ändert die Strahlung daran?", erklaerung: "Die Strahlung erzeugt freie Elektronen und Ionen. Sie können sich bewegen und Ladung transportieren." },
);
const ionS3 = pool2(ION_POOL);

// ---------------------------------------------------------------------------
// 3.2 Der Atomkern hat eine Struktur

const nuklidS1: Werk = (rng) => {
  const [a, b] = sample(rng, ND, 2) as [Nd, Nd];
  const schritt1 = (n: Nd) => schritt(`Lies am Symbol ${ntex(n)} ab: Wie groß sind Massenzahl und Ordnungszahl?`, [
    anzahl("$A =$", n.A, ohne([n.A, n.Z], [{ wert: n.A - n.Z, frage: "Das wären nur die Neutronen. Welche Zahl im Symbol zählt alle Teilchen?" }, { wert: n.A + n.Z, frage: "Du brauchst nicht zu rechnen. Welche Zahl im Symbol ist die Massenzahl?" }])),
    anzahl("$Z =$", n.Z, ohne([n.A, n.Z], [{ wert: n.A - n.Z, frage: "Das wären die Neutronen. Welche Zahl im Symbol nennt die Protonen?" }, { wert: n.A + n.Z, frage: "Du brauchst nicht zu rechnen. Welche Zahl im Symbol ist die Ordnungszahl?" }])),
  ], "Welche der beiden Zahlen zählt alle Teilchen im Kern, und welche nur die Protonen?", `A = ${n.A}, Z = ${n.Z}`);
  return { intro: [], steps: [schritt1(a), schritt1(b)], context: `nuklid 1 ${a.name} ${b.name}` };
};
const nuklidS2: Werk = (rng) => {
  const [a, b] = sample(rng, ND.filter((x) => x.A > 3), 2) as [Nd, Nd];
  const s = (n: Nd) => schritt(`Wie viele Neutronen hat der Kern ${ntex(n)}?`, [anzahl("$N =$", n.A - n.Z, [{ wert: n.A + n.Z, frage: "Die Massenzahl enthält Protonen und Neutronen. Musst du addieren oder abziehen?" }, { wert: n.A, frage: "Die Massenzahl zählt auch die Protonen mit. Was musst du abziehen?" }])],
    "Welche Teilchen zählt die Massenzahl, und welche davon sind keine Neutronen?", `N = ${n.A} − ${n.Z} = ${n.A - n.Z}`);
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
      schritt("Wie groß ist die Massenzahl?", [anzahl("$A =$", n.A, [{ wert: N, frage: "Die Massenzahl zählt alle Nukleonen. Gehören die Protonen nicht auch dazu?" }])], "Welche Teilchen sitzen im Kern, und welche davon zählen mit?", `A = ${n.Z} + ${N} = ${n.A}`),
      schritt("Welches Symbol gehört zu dem Kern?", [wahl(rng, opt(n.A, n.Z), falsch)], "Welche Zahl gehört nach oben, welche nach unten? Denke daran, was jede zählt.", `Mit ${n.Z} Protonen ist es ${n.name.split("-")[0]}: ${ntex(n)}`),
    ],
    context: `nuklid 3 ${n.name}`,
  };
};

const ISO_GRUPPEN = [
  { el: "Wasserstoff", Z: 1, A: [1, 2, 3] }, { el: "Helium", Z: 2, A: [3, 4, 6] }, { el: "Kohlenstoff", Z: 6, A: [11, 12, 13, 14] }, { el: "Sauerstoff", Z: 8, A: [15, 16, 17, 18] },
  { el: "Neon", Z: 10, A: [20, 21, 22] }, { el: "Silicium", Z: 14, A: [28, 29, 30] }, { el: "Schwefel", Z: 16, A: [32, 33, 34] }, { el: "Calcium", Z: 20, A: [40, 42, 43, 44] },
  { el: "Eisen", Z: 26, A: [54, 56, 57, 58] }, { el: "Kalium", Z: 19, A: [39, 40, 41] }, { el: "Uran", Z: 92, A: [233, 234, 235, 238] }, { el: "Caesium", Z: 55, A: [133, 134, 137] },
  { el: "Iod", Z: 53, A: [125, 127, 129, 131] }, { el: "Cobalt", Z: 27, A: [57, 59, 60] },
] as const;
/** Paare mit gleicher Massenzahl, aber verschiedenen Elementen (nur existierende Nuklide) */
const GLEICHE_A: readonly (readonly [Nuklid, Nuklid])[] = [
  [{ A: 3, Z: 1 }, { A: 3, Z: 2 }], [{ A: 14, Z: 6 }, { A: 14, Z: 7 }], [{ A: 40, Z: 19 }, { A: 40, Z: 20 }], [{ A: 40, Z: 18 }, { A: 40, Z: 20 }], [{ A: 90, Z: 38 }, { A: 90, Z: 39 }],
  [{ A: 60, Z: 27 }, { A: 60, Z: 28 }], [{ A: 137, Z: 55 }, { A: 137, Z: 56 }], [{ A: 24, Z: 11 }, { A: 24, Z: 12 }], [{ A: 58, Z: 26 }, { A: 58, Z: 28 }],
];
/** Paare mit verschiedener Ordnungszahl und verschiedener Massenzahl */
const VERSCHIEDEN: readonly (readonly [Nuklid, Nuklid])[] = [
  [{ A: 12, Z: 6 }, { A: 16, Z: 8 }], [{ A: 4, Z: 2 }, { A: 7, Z: 3 }], [{ A: 23, Z: 11 }, { A: 24, Z: 12 }], [{ A: 14, Z: 7 }, { A: 13, Z: 6 }], [{ A: 39, Z: 19 }, { A: 42, Z: 20 }],
  [{ A: 235, Z: 92 }, { A: 239, Z: 94 }], [{ A: 59, Z: 27 }, { A: 58, Z: 28 }], [{ A: 127, Z: 53 }, { A: 133, Z: 55 }], [{ A: 88, Z: 38 }, { A: 89, Z: 39 }],
];
const isoS1: Werk = (rng) => {
  const schritte = sample(rng, ["iso", "nachbar", "gleichA"] as const, 2).map((art) => {
    const g = pick(rng, ISO_GRUPPEN);
    const [a1, a2] = sample(rng, [...g.A], 2) as [number, number];
    const [p, q]: readonly [Nuklid, Nuklid] = art === "iso" ? [{ A: a1, Z: g.Z }, { A: a2, Z: g.Z }] : pick(rng, art === "gleichA" ? GLEICHE_A : VERSCHIEDEN);
    const texte = { iso: "Isotope desselben Elements", nachbar: "verschiedene Elemente, verschiedene Massenzahl", gleichA: "verschiedene Elemente, gleiche Massenzahl" };
    const gruende = { iso: "Isotope haben dieselbe Ordnungszahl. Sieh dir die unteren Zahlen an.", nachbar: "Vergleiche unten die Ordnungszahlen und oben die Massenzahlen. Stimmt beides so?", gleichA: "Vergleiche unten die Ordnungszahlen und oben die Massenzahlen. Stimmt beides so?" };
    const erkl = art === "iso" ? `Gleiche Ordnungszahl ${p.Z}, verschiedene Massenzahl: Isotope von ${g.el}.` : art === "nachbar" ? "Die Ordnungszahlen und die Massenzahlen sind verschieden: verschiedene Elemente." : "Gleiche Massenzahl, aber verschiedene Ordnungszahlen: verschiedene Elemente.";
    return schritt(`Vergleiche ${ntex(p)} und ${ntex(q)}. Was sind diese beiden Kerne?`, [wahl(rng, texte[art], (Object.keys(texte) as (keyof typeof texte)[]).filter((x) => x !== art).map((x) => WG(texte[x], gruende[x])))],
      "Vergleiche zuerst die Zahlen unten, dann die Zahlen oben. Was sagen sie jeweils?", erkl);
  });
  return { intro: [], steps: schritte, context: `iso 1 ${schritte.map((s) => s.instruction.slice(10, 80)).join("|")}` };
};
const isoS2: Werk = (rng) => {
  const g = pick(rng, ISO_GRUPPEN);
  const As = sample(rng, [...g.A], 3).sort((a, b) => a - b);
  const frageA = pick(rng, As);
  return {
    intro: [T(`Die Kerne ${As.map((A) => ntex({ A, Z: g.Z })).join(", ")} sind Isotope von ${g.el}.`)],
    steps: [
      schritt("Trage für jedes Isotop die Zahl der Protonen und Neutronen ein.", [{ t: "table", head: [["Kern"], ["Protonen"], ["Neutronen"]], rowHeads: false, rows: As.map((A) => [
        [`${g.el}-${A}`],
        [zahlGap(g.Z, { fehler: ohne(As.flatMap((x) => [g.Z, x - g.Z]), [{ wert: A, frage: "Die Massenzahl zählt alle Nukleonen. Welche Zahl steht unten am Symbol?" }]) })],
        [zahlGap(A - g.Z, { fehler: ohne(As.flatMap((x) => [g.Z, x - g.Z]), [{ wert: A, frage: "Die Massenzahl enthält auch die Protonen. Was musst du abziehen?" }, { wert: A + g.Z, frage: "Addierst du gerade, was du abziehen müsstest?" }]) })],
      ]) }], "Welche Zahl am Symbol bleibt bei Isotopen gleich? Was zählt die obere Zahl?", As.map((A) => `${g.el}-${A}: ${g.Z} Protonen, ${A - g.Z} Neutronen`).join("\n")),
      schritt("Was haben alle drei Isotope gemeinsam?", [wahl(rng, "die Zahl der Protonen", [WG("die Zahl der Nukleonen", "Die Massenzahlen sind verschieden. Was ist bei allen gleich?"), WG("die Zahl der Neutronen", "Schau in deine Tabelle: Sind die Neutronenzahlen gleich?")])],
        "Was bestimmt, welches Element ein Kern ist?", `Alle Isotope von ${g.el} haben ${g.Z} Protonen. Sie unterscheiden sich in der Zahl der Neutronen.`),
      schritt(`Wie viele Elektronen hat ein neutrales Atom ${g.el}-${frageA}?`, [anzahl("Elektronen:", g.Z, [{ wert: frageA - g.Z, frage: "Das ist die Zahl der Neutronen. Welche Teilchen gleichen die Elektronen aus?" }, { wert: frageA, frage: "Die Massenzahl zählt die Teilchen im Kern. Wie viele Elektronen braucht ein neutrales Atom?" }])],
        "Welche Ladungen müssen sich in einem neutralen Atom ausgleichen?", `${g.el} hat ${g.Z} Protonen, also ${g.Z} Elektronen. Die Neutronenzahl spielt dafür keine Rolle.`),
    ],
    context: `iso 2 ${g.el} ${As.join(",")} ${frageA}`,
  };
};
/** Ausschnitte der Nuklidkarte der leichten Elemente: Schlüssel „Z,N“, Zerfallsart (s = stabil) */
type Fz = "s" | "β⁻" | "β⁺";
const reihe = (Z: number, von: number, arten: string): [string, Fz][] => arten.split(" ").map((a, i) => [`${Z},${von + i}`, (a === "s" ? "s" : a === "-" ? "β⁻" : "β⁺") as Fz]);
const KARTE_LEICHT = new Map<string, Fz>([
  ...reihe(1, 0, "s s -"), ...reihe(2, 1, "s s"), ["2,4", "β⁻"], ["2,6", "β⁻"], ...reihe(3, 3, "s s - -"), ...reihe(4, 5, "s - - -"), ...reihe(5, 3, "+"), ...reihe(5, 5, "s s - -"),
  ...reihe(6, 3, "+ + + s s - - -"), ...reihe(7, 5, "+ + s s - -"), ...reihe(8, 5, "+ + + s s s - -"), ...reihe(9, 8, "+ + s -"), ...reihe(10, 8, "+ + s s s -"),
]);
const EL_KARTE = ["", "Wasserstoff", "Helium", "Lithium", "Beryllium", "Bor", "Kohlenstoff", "Stickstoff", "Sauerstoff", "Fluor", "Neon"];
const AUSSCHNITTE = [
  { z0: 1, n0: 0 }, { z0: 3, n0: 2 }, { z0: 4, n0: 4 }, { z0: 5, n0: 5 }, { z0: 6, n0: 6 }, { z0: 7, n0: 7 }, { z0: 8, n0: 6 }, { z0: 7, n0: 5 },
] as const;
const isoS3: Werk = (rng) => {
  const { z0, n0 } = pick(rng, AUSSCHNITTE);
  const zs = [z0, z0 + 1, z0 + 2, z0 + 3], ns = Array.from({ length: 6 }, (_, i) => n0 + i);
  const belegt = zs.flatMap((Z) => ns.filter((N) => KARTE_LEICHT.has(`${Z},${N}`)).map((N) => ({ Z, N, art: KARTE_LEICHT.get(`${Z},${N}`)! })));
  const [a, b] = sample(rng, belegt, 2) as [(typeof belegt)[number], (typeof belegt)[number]];
  const items: SketchItem[] = [];
  zs.forEach((Z, j) => items.push({ k: "text", at: [1, 1.2 + j * 1.2 + 0.6], text: `Z = ${Z}` }));
  ns.forEach((N, i) => items.push({ k: "text", at: [2.2 + i * 1.7 + 0.85, 0.6], text: `N = ${N}` }));
  zs.forEach((Z, j) => ns.forEach((N, i) => {
    const art = KARTE_LEICHT.get(`${Z},${N}`);
    items.push({ k: "rect", at: [2.2 + i * 1.7, 1.2 + j * 1.2], w: 1.7, h: 1.2, color: "muted" });
    if (art) items.push({ k: "text", at: [2.2 + i * 1.7 + 0.85, 1.2 + j * 1.2 + 0.6], text: art === "s" ? "stabil" : art });
  }));
  const bild = skizze(12.6, 6.4, items, `Ausschnitt der Nuklidkarte: ${belegt.map((x) => `Z ${x.Z} N ${x.N} ${x.art === "s" ? "stabil" : x.art}`).join(", ")}`);
  const texte: Record<Fz, string> = { s: "stabil", "β⁻": "radioaktiv, β⁻-Strahler", "β⁺": "radioaktiv, β⁺-Strahler" };
  const paar = [a, b].flatMap((n) => {
    const el = EL_KARTE[n.Z]!, A = n.Z + n.N;
    return [
      schritt(`Gesucht ist ${el}-${A} mit $Z = ${n.Z}$. Wie viele Neutronen hat der Kern?`, [anzahl("$N =$", n.N, [{ wert: A, frage: "Die Massenzahl zählt auch die Protonen. Was musst du abziehen?" }, { wert: A + n.Z, frage: "Die Neutronen sind ein Teil der Massenzahl. Addieren oder abziehen?" }, { wert: n.Z, frage: "Das ist die Protonenzahl. Wie viele Teilchen im Kern bleiben übrig?" }])],
        "Welche Teilchen zählt die Massenzahl, und wie viele davon sind Protonen?", `N = ${A} − ${n.Z} = ${n.N}`),
      schritt(`Suche ${el}-${A} in der Karte. Was steht dort?`, [wahl(rng, texte[n.art], (Object.keys(texte) as Fz[]).filter((x) => x !== n.art).map((x) => WG(texte[x], "Suche das Feld in der Zeile mit deinem Z und der Spalte mit deinem N. Was steht genau dort?")))],
        "Welche Zeile gehört zu Z, welche Spalte zu N?", `Zeile Z = ${n.Z}, Spalte N = ${n.N}: ${texte[n.art]}.`),
    ];
  });
  return { intro: [T("Ausschnitt aus der Nuklidkarte:"), bild], steps: paar, context: `iso 3 ${z0},${n0} ${a.Z},${a.N} ${b.Z},${b.N}` };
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
const kraftS1 = korbAufgabe(["richtig", "falsch"], KERNKRAFT_KARTEN, 6, "Stimmt die Aussage über den Atomkern?", "Welche Teilchen sind geladen? Und wie weit reicht die Kraft, die den Kern zusammenhält?",
  "Die Kernkraft zieht Protonen und Neutronen an, wirkt aber nur auf sehr kurze Abstände. Dort ist sie stärker als die elektrische Abstoßung der Protonen.", "kraft 1");
type Kraft = "kern" | "elektrisch" | "keine";
const KRAFT_SZENEN: Wahlszene<Kraft>[] = [
  { s: "Zwei Protonen liegen im Kern direkt nebeneinander.", r: "kern" }, { s: "Zwei Protonen sind so weit voneinander entfernt wie zwei Atome im Kristall.", r: "elektrisch" },
  { s: "Ein Proton und ein Neutron liegen im Kern direkt nebeneinander.", r: "kern" }, { s: "Zwei Protonen liegen an entgegengesetzten Seiten eines großen Urankerns.", r: "elektrisch" },
  { s: "Zwei Neutronen liegen im Kern direkt nebeneinander.", r: "kern" }, { s: "Ein Proton fliegt in großem Abstand an einem Atomkern vorbei.", r: "elektrisch" },
  { s: "Ein α-Teilchen ist noch weit von einem Goldkern entfernt.", r: "elektrisch" }, { s: "Zwei Neutronen sind so weit voneinander entfernt wie zwei Atome im Kristall.", r: "keine" },
  { s: "Ein Proton und ein Neutron sind so weit voneinander entfernt wie Kern und Hülle.", r: "keine" }, { s: "Ein Neutron fliegt weit entfernt an einem Proton vorbei.", r: "keine" },
  { s: "Ein Neutron ist noch weit von einem Goldkern entfernt.", r: "keine" }, { s: "Zwei Protonen sind einen Atomdurchmesser voneinander entfernt.", r: "elektrisch" },
];
const kraftS2 = zweiSzenen(KRAFT_SZENEN, optionenSzene<Kraft>("Welche Wechselwirkung überwiegt zwischen den Teilchen?",
  { kern: "die anziehende Kernkraft", elektrisch: "die elektrische Abstoßung", keine: "keine nennenswerte Kraft" },
  { kern: "Die Kernkraft wirkt nur über sehr kurze Abstände. Sind die Teilchen hier so nah beieinander?", elektrisch: "Die elektrische Kraft wirkt nur zwischen geladenen Teilchen. Sind hier beide geladen?", keine: "Prüfe beide Kräfte: Wie nah sind die Teilchen, und sind sie geladen?" },
  "Wie groß ist der Abstand? Und welche der beiden Teilchen sind geladen?",
  (sz) => (sz.r === "kern" ? "Die Teilchen liegen direkt nebeneinander. Dort ist die Kernkraft viel stärker als jede elektrische Abstoßung." : sz.r === "elektrisch" ? "Der Abstand ist größer als die Reichweite der Kernkraft. Beide sind positiv geladen, also wirkt die elektrische Abstoßung." : "Der Abstand ist größer als die Reichweite der Kernkraft, und ein Neutron ist ungeladen. Es wirkt keine nennenswerte Kraft.")), "kraft 2");
const STABIL_POOL: Frage[] = [
  { frage: "Warum sind sehr große Kerne wie Uran instabil?", richtig: "Die Abstoßung der Protonen überwiegt.", falsch: [WG("Große Kerne haben keine Neutronen mehr.", "Uran-238 hat sogar 146 Neutronen. Was wird mit vielen Protonen schwierig?"), WG("Die Kernkraft wirkt in großen Kernen gar nicht.", "Die Kernkraft wirkt auch dort, aber nur zwischen Nachbarn. Was wirkt zwischen allen Protonen?")], hint: "Welche Kräfte spürt ein Proton, und von wie vielen Nachbarn jeweils?", erklaerung: "Jedes Nukleon spürt die Kernkraft nur von seinen Nachbarn, aber die Abstoßung aller Protonen. In großen Kernen gewinnt die Abstoßung, der Kern wird instabil." },
  { frage: "Warum haben schwere Kerne mehr Neutronen als Protonen?", richtig: "Neutronen ziehen an, ohne abzustoßen.", falsch: [WG("Neutronen stoßen die Protonen ab.", "Neutronen sind ungeladen. Wie wirken sie auf die Protonen?"), WG("Neutronen sind leichter als Protonen.", "Beide sind etwa gleich schwer. Was bringen Neutronen dem Kern?")], hint: "Vergleiche Proton und Neutron: Welche Kräfte spürt jedes von beiden?", erklaerung: "Neutronen tragen zur anziehenden Kernkraft bei, stoßen aber nicht elektrisch ab. Sie halten schwere Kerne zusammen." },
  { frage: "Was hält zwei Protonen im Heliumkern zusammen, obwohl sie sich abstoßen?", richtig: "die Kernkraft", falsch: [WG("die Gewichtskraft", "Die Gewichtskraft zwischen zwei Protonen ist winzig. Welche Kraft wirkt stark auf kurze Abstände?"), WG("die magnetische Kraft", "Das ist nicht die Kraft, die Kerne zusammenhält. Welche Kraft wirkt nur im Kern?")], hint: "Geh die Kräfte durch, die du kennst. Welche ist bei so kleinen Teilchen und Abständen groß genug?", erklaerung: "Die Kernkraft ist auf kurze Abstände stärker als die elektrische Abstoßung und hält den Kern zusammen." },
  { frage: "Welcher Kern ist eher stabil?", richtig: "ein kleiner Kern mit gleich vielen Protonen und Neutronen", falsch: [WG("ein sehr großer Kern mit über 90 Protonen", "Viele Protonen stoßen sich stark ab. Ist so ein Kern stabil?"), WG("ein kleiner Kern mit viel mehr Neutronen als Protonen", "Zu viele Neutronen machen einen Kern instabil. Welcher Kern ist ausgeglichen?")], hint: "Denke an beide Kräfte: Was passiert bei sehr vielen Protonen, was bei einem Überschuss an Neutronen?", erklaerung: "Leichte Kerne sind stabil, wenn Protonen und Neutronen etwa gleich viele sind, zum Beispiel Kohlenstoff-12 oder Sauerstoff-16." },
  { frage: "Was geschieht mit der elektrischen Abstoßung, wenn ein Kern mehr Protonen bekommt?", richtig: "Sie wird insgesamt größer.", falsch: [WG("Sie bleibt gleich, weil die Kernkraft sie aufhebt.", "Jedes neue Proton stößt alle anderen ab. Ändert die Kernkraft daran etwas?"), WG("Sie wird kleiner, weil mehr Teilchen Platz brauchen.", "Gleiche Ladungen stoßen sich ab. Werden es mit mehr Protonen mehr oder weniger Abstoßungen?")], hint: "Welche Protonen spüren sich gegenseitig: nur Nachbarn oder auch weit entfernte?", erklaerung: "Jedes Proton stößt alle anderen ab. Mit mehr Protonen wächst die Abstoßung stark." },
  { frage: "Ein großer Kern bekommt zusätzliche Neutronen. Warum kann er dadurch stabiler werden?", richtig: "Neutronen verstärken die Anziehung, ohne abzustoßen.", falsch: [WG("Neutronen neutralisieren die Ladung der Protonen.", "Die Protonen bleiben geladen. Was bringen die Neutronen an Kraft mit?"), WG("Neutronen machen den Kern kleiner.", "Mehr Teilchen brauchen mehr Platz. Welche Kraft bringen Neutronen mit?")], hint: "Welche Kräfte spüren Neutronen, welche nicht?", erklaerung: "Neutronen ziehen sich und die Protonen durch die Kernkraft an, stoßen aber nicht elektrisch ab." },
];
STABIL_POOL.push(
  { frage: "Bei welchen Kernen ist das Verhältnis von Protonen zu Neutronen am ausgeglichensten stabil?", richtig: "bei leichten Kernen wie Sauerstoff-16", falsch: [WG("bei sehr schweren Kernen wie Uran-238", "Uran hat viel mehr Neutronen als Protonen. Welche Kerne haben gleich viele?"), WG("bei Kernen ganz ohne Neutronen", "Ohne Neutronen stoßen sich die Protonen nur ab. Welche Kerne sind ausgeglichen?")], hint: "Schreib zu einigen leichten und schweren Kernen die Zahlen Z und N nebeneinander.", erklaerung: "Leichte Kerne haben etwa gleich viele Protonen und Neutronen. Schwere Kerne brauchen mehr Neutronen." },
);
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
  K("kommt durch Papier, aber nicht durch einige Millimeter Aluminium", 1, "Welche Strahlung liegt bei der Reichweite in der Mitte?"),
  K("ist elektromagnetische Strahlung wie Licht", 2, "Welche Strahlung besteht nicht aus Teilchen mit Masse?"), K("ist ungeladen", 2, "Welche Strahlung wird in einem elektrischen Feld nicht abgelenkt?"),
  K("wird auch von dickem Blei nur geschwächt", 2, "Welche Strahlung durchdringt Stoffe am besten?"),
];
const artenS1 = korbAufgabe(["α-Strahlung", "β⁻-Strahlung", "γ-Strahlung"], STRAHL_EIG2, 6, "Ordne jede Eigenschaft der passenden Strahlungsart zu.",
  "Welche Strahlung besteht aus Teilchen, welche Ladung haben diese, und welche kommt am weitesten?", STRAHL_EIGENSCHAFT.map((p) => `${p.links}: ${p.rechts}`).join("\n"), "arten 1");
type Strahl = "alpha" | "beta" | "gamma";
const STRAHL_TEXT: Record<Strahl, string> = { alpha: "α-Strahlung", beta: "β⁻-Strahlung", gamma: "γ-Strahlung" };
const REICHWEITE_SZENEN: (Wahlszene<Strahl> & { w: string })[] = [
  { s: "Die Strahlung wird schon von einem Blatt Papier fast vollständig gestoppt.", r: "alpha", w: "Schon Papier stoppt sie, das gilt nur für α-Strahlung." },
  { s: "Die Strahlung kommt durch Papier, aber nicht durch 5 mm Aluminium.", r: "beta", w: "Papier hält sie nicht auf, wenige Millimeter Aluminium aber schon." },
  { s: "Die Strahlung kommt durch 5 mm Aluminium und wird erst von mehreren Zentimetern Blei deutlich geschwächt.", r: "gamma", w: "Sie geht durch Aluminium und braucht dickes Blei." },
  { s: "Die Strahlung reicht in Luft nur etwa 5 cm weit.", r: "alpha", w: "Eine Reichweite von wenigen Zentimetern in Luft hat nur α-Strahlung." },
  { s: "Die Strahlung reicht in Luft einige Meter weit und wird von der Hand weitgehend gestoppt.", r: "beta", w: "Einige Meter in Luft und in der Hand gestoppt: Das passt zu schnellen Elektronen." },
  { s: "Die Strahlung ist auch hinter einer Betonwand noch messbar.", r: "gamma", w: "Durch eine Wand kommt nur die durchdringendste Strahlung." },
  { s: "Die Strahlung kommt nicht durch die oberste Hautschicht.", r: "alpha", w: "Die Haut ist dünn und stoppt nur α-Strahlung schon ganz." },
  { s: "Die Strahlung durchdringt eine dünne Holzplatte fast ohne Schwächung.", r: "gamma", w: "So wenig geschwächt wird nur γ-Strahlung." },
  { s: "Eine 1 cm dicke Plexiglasplatte hält die Strahlung zurück, eine Folie aus Papier nicht.", r: "beta", w: "Papier lässt sie durch, eine dicke Kunststoffplatte nicht mehr: β⁻-Strahlung." },
];
const artenS2 = zweiSzenen(REICHWEITE_SZENEN, (rng: Rng, sz: (typeof REICHWEITE_SZENEN)[number]) => optionenSzene<Strahl>("Um welche Strahlungsart handelt es sich?", STRAHL_TEXT,
  { alpha: "α-Strahlung wird schon von Papier gestoppt. Passt die Reichweite?", beta: "β⁻-Strahlung kommt durch Papier, aber nicht durch einige Millimeter Aluminium. Passt das?", gamma: "γ-Strahlung durchdringt sogar Aluminium und wird erst von Blei geschwächt. Passt das?" },
  "Vergleiche die drei Strahlungen: Welche kommt am kürzesten, welche am weitesten?", (x) => `${sz.w} Das ist ${STRAHL_TEXT[x.r]}.`)(rng, sz), "arten 2");
/** Balken der Zählraten hinter den Abschirmungen, gestrichelt die Nullrate */
const zaehlBalken = (namen: string[], werte: number[], n0: number): SketchContent => {
  const h = (w: number) => r2((5 * w) / Math.max(...werte));
  const items: SketchItem[] = [{ k: "line", from: [0.5, 1], to: [12.5, 1] }, { k: "line", from: [0.5, 1 + h(n0)], to: [12.5, 1 + h(n0)], dashed: true, color: "muted" }];
  werte.forEach((w, i) => {
    const x = 1 + i * 3;
    items.push({ k: "rect", at: [x, 1], w: 1.8, h: h(w), fill: true });
    items.push({ k: "text", at: [x + 0.9, 1.45 + h(w)], text: deutsch(w) });
    items.push({ k: "text", at: [x + 0.9, 0.45], text: namen[i]! });
  });
  return skizze(13, 7, items, `Balkendiagramm der Zählraten in Impulsen pro Minute: ${namen.map((n, i) => `${n} ${werte[i]}`).join(", ")}. Nullrate ${n0}, gestrichelt.`);
};
const artenS3: Werk = (rng) => {
  const art = pick(rng, ["alpha", "beta", "gamma", "alphaGamma", "betaGamma"] as const);
  const n0 = pick(rng, [20, 25, 30]);
  const ohne = pick(rng, [400, 500, 600, 800]);
  const rauschen = () => pick(rng, [-2, 0, 2]);
  // 5 cm Blei lassen von γ nur noch etwa 7 % durch
  const hinterBlei = (alu: number) => n0 + Math.round((alu - n0) * 0.07);
  const gammaAnteil = Math.round(ohne * 0.4);
  const papier = art === "alpha" ? n0 + pick(rng, [0, 2]) : art === "alphaGamma" ? gammaAnteil : Math.round(ohne * pick(rng, [0.95, 0.97]));
  const alu = art === "alpha" ? n0 : art === "beta" ? n0 + pick(rng, [2, 3]) : art === "betaGamma" ? Math.round(ohne * 0.35) : Math.round(papier * 0.92) + rauschen();
  const blei = art === "gamma" || art === "alphaGamma" || art === "betaGamma" ? hinterBlei(alu) : n0;
  const texte: Record<typeof art, string> = { alpha: "nur α-Strahlung", beta: "nur β⁻-Strahlung", gamma: "nur γ-Strahlung", alphaGamma: "α- und γ-Strahlung", betaGamma: "β⁻- und γ-Strahlung" };
  const nenntAlpha = (x: typeof art) => x === "alpha" || x === "alphaGamma";
  const nenntBeta = (x: typeof art) => x === "beta" || x === "betaGamma";
  const nenntGamma = (x: typeof art) => x === "gamma" || x === "alphaGamma" || x === "betaGamma";
  const grund = (x: typeof art) => nenntGamma(x) !== nenntGamma(art)
    ? "Vergleiche die Balken hinter Aluminium und hinter Blei mit der Nullrate. Bleibt dort noch etwas übrig?"
    : nenntAlpha(x) !== nenntAlpha(art)
      ? "Sieh dir den Schritt von ohne Abschirmung zu Papier an. Sinkt die Zählrate dort stark?"
      : nenntBeta(x) !== nenntBeta(art) ? "Sieh dir den Schritt von Papier zu Aluminium an. Sinkt die Zählrate dort stark?" : "Gehe die Balken der Reihe nach durch.";
  const falsch = (Object.keys(texte) as (typeof art)[]).filter((x) => x !== art);
  return {
    intro: [T(`Vor einem Präparat wird die Zählrate in Impulsen pro Minute mit verschiedenen Abschirmungen gemessen. Gestrichelt ist die Nullrate (${n0}).`),
      zaehlBalken(["keine", "Papier", "5 mm Alu", "5 cm Blei"], [ohne, papier, alu, blei], n0)],
    steps: [schritt("Welche Strahlung sendet das Präparat aus?", [wahl(rng, texte[art], sample(rng, falsch, 3).map((x) => WG(texte[x], grund(x))))],
      "Bei welchem Material sinkt der Balken stark, und bis wohin? Vergleiche mit der gestrichelten Linie.",
      art === "alpha" ? "Schon hinter Papier ist nur noch die Nullrate übrig: nur α-Strahlung." : art === "beta" ? "Papier ändert kaum etwas, hinter Aluminium bleibt nur die Nullrate: nur β⁻-Strahlung." : art === "gamma" ? "Papier und Aluminium ändern wenig, erst Blei schwächt deutlich: nur γ-Strahlung." : art === "alphaGamma" ? "Papier stoppt einen großen Teil (α), Aluminium kaum mehr, Blei schwächt den Rest stark (γ)." : "Papier ändert kaum etwas, Aluminium stoppt einen großen Teil (β⁻), Blei schwächt den Rest stark (γ).")],
    context: `arten 3 ${art} ${n0} ${ohne}`,
  };
};

type Abschirm = "papier" | "alu" | "blei";
const ABSCHIRM_TEXT: Record<Abschirm, string> = { papier: "ein Blatt Papier", alu: "einige Millimeter Aluminium", blei: "mehrere Zentimeter Blei" };
const ABSCHIRM_SZENEN: Wahlszene<Abschirm>[] = [
  { s: "Ein Präparat sendet nur α-Strahlung aus.", r: "papier" }, { s: "Ein Präparat sendet nur β⁻-Strahlung aus.", r: "alu" }, { s: "Ein Präparat sendet γ-Strahlung aus.", r: "blei" },
  { s: "Polonium-210 sendet so gut wie nur α-Strahlung aus.", r: "papier" }, { s: "Strontium-90 ist ein reiner β⁻-Strahler.", r: "alu" }, { s: "Cobalt-60 sendet neben β⁻- auch γ-Strahlung aus.", r: "blei" },
  { s: "Ein Präparat sendet α- und β⁻-Strahlung aus.", r: "alu" }, { s: "Ein Präparat sendet α- und γ-Strahlung aus.", r: "blei" },
];
const abschirmFalsch = (r: Abschirm, gewaehlt: Abschirm): string => {
  if (gewaehlt === "papier") return "Papier stoppt nur α-Strahlung. Sendet das Präparat auch etwas anderes aus?";
  if (gewaehlt === "alu") return r === "papier" ? "Das würde reichen. Gefragt ist, was mindestens nötig ist." : "Aluminium stoppt α- und β⁻-Strahlung, aber nicht γ. Passt das?";
  return "Das würde gehen, ist aber mehr als nötig. Welche Strahlung muss überhaupt gestoppt werden?";
};
const abschS1 = zweiSzenen(ABSCHIRM_SZENEN, (rng: Rng, sz: Wahlszene<Abschirm>): Gen => ({
  intro: [T(sz.s)],
  steps: [schritt("Was reicht mindestens aus, um die Strahlung abzuschirmen?",
    [wahl(rng, ABSCHIRM_TEXT[sz.r], (Object.keys(ABSCHIRM_TEXT) as Abschirm[]).filter((k) => k !== sz.r).map((k) => WG(ABSCHIRM_TEXT[k], abschirmFalsch(sz.r, k))))],
    "Welche Strahlung des Präparats kommt am weitesten? Was hält gerade diese auf?",
    sz.r === "papier" ? "α-Strahlung wird schon von Papier gestoppt." : sz.r === "alu" ? "β⁻-Strahlung wird von einigen Millimetern Aluminium gestoppt, α erst recht." : "γ-Strahlung wird erst von dickem Blei deutlich geschwächt.")],
  context: `Was reicht mindes ${sz.s}`,
}), "absch 1");
const abschS2: Werk = (rng) => {
  const n0 = pick(rng, [20, 30, 40]);
  const gesamt = pick(rng, [600, 800, 1000, 1200]);
  const netto = gesamt - n0;
  const halb = pick(rng, [0.8, 1, 1.2, 1.4]);
  const bild: Content = { t: "coord", xMin: 0, xMax: 4, xStep: 0.2, xLabelEvery: 1, yMin: 0, yMax: gesamt + 100, yStep: 50, yLabelEvery: 200, xLabel: "Bleidicke in cm", yLabel: "Impulse pro Minute", grid: true, graphs: [{ fn: `${n0}+${netto}*exp(-${Number((Math.LN2 / halb).toPrecision(6))}*x)`, domain: [0, 4] }] };
  return {
    intro: [T(`Vor ein γ-Präparat werden Bleiplatten gestellt. Die Nullrate beträgt ${n0} Impulse pro Minute.`), bild],
    steps: [
      schritt("Lies ab: Welche Zählrate kommt nur vom Präparat, wenn kein Blei davor steht?", [anzahl("Impulse pro Minute =", netto, [{ wert: gesamt, frage: "Darin steckt noch die Nullrate. Was musst du abziehen?" }], { tolerance: 12 })], "Wo beginnt die Kurve? Was steckt in diesem Wert mit drin?", `Die Kurve beginnt bei ${gesamt}. ${gesamt} − ${n0} = ${netto}`),
      schritt("Lies ab: Bei welcher Bleidicke ist die Zählrate des Präparats auf die Hälfte gesunken?", [zahlFeld(halb, "cm", { label: "$d =$", tolerance: 0.1, fehler: [{ wert: r2(2 * halb), frage: "Hier ist vom Präparat schon nur noch ein Viertel übrig. Wo ist es die Hälfte?" }] })],
        "Die Nullrate zählt nicht mit. Welcher Wert auf der Hochachse gehört zur halben Zählrate des Präparats?", `Die Hälfte von ${netto} ist ${deutsch(netto / 2)}, mit Nullrate ${deutsch(netto / 2 + n0)}. Die Kurve erreicht das bei etwa ${deutsch(halb)} cm.`),
      schritt("Was zeigt die Messreihe?", [wahl(rng, "Blei schwächt γ-Strahlung, stoppt sie aber nie ganz.", [
        WG("Schon wenige Millimeter Blei stoppen γ-Strahlung ganz.", "Schau dir den Anfang der Kurve an. Ist die Zählrate dort schon bei der Nullrate?"),
        WG("Doppelte Halbwertsdicke stoppt die Strahlung vollständig.", `Was ist bei ${deutsch(2 * halb)} cm Blei noch übrig?`),
      ])], "Wird die Kurve jemals ganz bis zur Nullrate reichen?", "Jede weitere gleich dicke Schicht halbiert die Zählrate des Präparats, sie wird aber nie ganz null. Blei schwächt γ-Strahlung nur."),
    ],
    context: `absch 2 ${n0} ${gesamt} ${halb}`,
  };
};
const ABSCHIRM_POOL: Frage[] = [
  { frage: "Ein Labor lagert ein Cobalt-60-Präparat (β⁻ und γ). Welche Abschirmung ist am sinnvollsten?", richtig: "ein dicker Bleibehälter", falsch: [WG("eine Kiste aus Pappe", "Pappe stoppt nur α-Strahlung. Was sendet Cobalt-60 aus?"), WG("eine dünne Aluminiumdose", "Aluminium stoppt β⁻, aber nicht γ. Reicht das?")], hint: "Welche Strahlung des Präparats kommt am weitesten?", erklaerung: "Cobalt-60 sendet γ-Strahlung aus. Dafür braucht man einen dicken Bleibehälter." },
  { frage: "Warum braucht man für einen reinen α-Strahler außerhalb des Körpers kaum Abschirmung?", richtig: "Die Strahlung kommt nicht durch die oberste Hautschicht.", falsch: [WG("α-Strahlung ist ungefährlich.", "Gelangt ein α-Strahler in den Körper, ist er sehr gefährlich. Warum ist er außen harmlos?"), WG("α-Strahlung wird von Luft gar nicht gebremst.", "In Luft reicht α-Strahlung nur wenige Zentimeter. Was stoppt sie schon?")], hint: "Vergleiche die Reichweite dieser Strahlung mit dem, was zwischen Quelle und Körperinnerem liegt.", erklaerung: "α-Strahlung wird schon von der obersten Hautschicht gestoppt. Gefährlich wird sie, wenn der Stoff eingeatmet oder geschluckt wird." },
  { frage: "Welche Abschirmung stoppt β⁻-Strahlung sicher?", richtig: "eine Plexiglasplatte von 1 cm", falsch: [WG("ein Blatt Papier", "Papier stoppt nur α-Strahlung. Wie weit kommt β⁻-Strahlung?"), WG("nichts, β⁻-Strahlung kommt überall durch", "β⁻-Strahlung wird von wenigen Millimetern fester Stoffe gestoppt. Was reicht?")], hint: "Ordne die drei Strahlungen nach ihrer Reichweite. Wo liegt diese?", erklaerung: "Schon 1 cm Plexiglas stoppt β⁻-Strahlung sicher." },
  { frage: "Warum stellt man einen γ-Strahler hinter dicke Betonwände?", richtig: "Beton schwächt γ-Strahlung, je dicker, desto mehr.", falsch: [WG("Beton stoppt γ-Strahlung schon nach 1 mm.", "γ-Strahlung durchdringt Stoffe sehr gut. Wie dick muss die Wand sein?"), WG("Beton macht γ-Strahlung zu α-Strahlung.", "Die Strahlungsart ändert sich nicht. Was macht die Wand mit der Strahlung?")], hint: "Was geschieht mit der Zählrate hinter immer dickeren Schichten?", erklaerung: "γ-Strahlung wird durch dicke Schichten geschwächt. Je dicker die Wand, desto weniger kommt hindurch." },
  { frage: "Ein Präparat soll mit möglichst wenig Material abgeschirmt werden. Es sendet nur β⁻-Strahlung aus. Was wählst du?", richtig: "5 mm Aluminium", falsch: [WG("eine Bleiwand von 10 cm Dicke", "Das würde gehen, ist aber viel mehr als nötig. Was reicht für β⁻?"), WG("eine dünne Folie aus Papier", "Papier stoppt β⁻-Strahlung nicht. Was braucht man?")], hint: "Wie weit kommt diese Strahlung durch feste Stoffe? Nötig ist nur etwas mehr.", erklaerung: "Für β⁻-Strahlung reichen wenige Millimeter Aluminium. Blei wäre unnötig viel." },
  { frage: "Warum tragen Ärztinnen beim Röntgen eine Bleischürze?", richtig: "Blei schwächt die Röntgenstrahlung stark.", falsch: [WG("Blei zieht die Strahlung magnetisch an.", "Blei ist nicht magnetisch. Was macht Blei mit durchdringender Strahlung?"), WG("Die Schürze kühlt den Körper.", "Wärme ist hier nicht das Problem. Wovor schützt die Schürze?")], hint: "Mit welcher der drei Strahlungsarten ist Röntgenstrahlung verwandt, und was hilft dagegen?", erklaerung: "Röntgenstrahlung ist durchdringend wie γ-Strahlung. Blei schwächt sie stark, deshalb schützt die Bleischürze." },
];
ABSCHIRM_POOL.push(
  { frage: "Eine Quelle sendet α-Strahlung aus und soll in der Schule gezeigt werden. Welcher Schutz ist trotzdem wichtig?", richtig: "Den Stoff nicht einatmen oder verschlucken.", falsch: [WG("Eine meterdicke Bleiwand aufstellen.", "Welche Strahlung muss die Wand stoppen, und reicht dafür nicht viel weniger?"), WG("Gar nichts, α-Strahlung ist harmlos.", "Außen ist sie harmlos. Was passiert, wenn der Stoff in den Körper gelangt?")], hint: "Auf welchen Wegen kann ein Stoff in den Körper gelangen, und was schützt ihn dann noch?", erklaerung: "Außerhalb des Körpers stoppt schon die Haut die α-Strahlung. Gelangt der Stoff in den Körper, trifft sie die Zellen direkt." },
  { frage: "Warum hilft Abstand bei radioaktiven Quellen?", richtig: "Die Strahlung verteilt sich auf eine größere Fläche.", falsch: [WG("Die Strahlung wird mit der Zeit kälter.", "Strahlung hat keine Temperatur. Was geschieht mit der Fläche, die sie trifft, wenn du weiter weg bist?"), WG("Die Quelle strahlt schwächer, wenn man weggeht.", "Die Quelle ändert sich nicht. Was ändert sich für den Körper?")], hint: "Stell dir eine Lampe vor: Was passiert mit ihrem Licht in größerer Entfernung?", erklaerung: "Die Strahlung breitet sich aus und trifft in größerem Abstand eine größere Fläche. Auf den Körper entfällt dann weniger." },
);
const abschS3 = pool2(ABSCHIRM_POOL);

type Ablenk = "minus" | "plus" | "gerade";
/** Kondensatorplatten: oben und unten, `plusOben` legt fest, welche positiv ist */
const platten = (plusOben: boolean): SketchItem[] => [
  { k: "rect", at: [3.5, 7], w: 6, h: 0.5, fill: true }, { k: "rect", at: [3.5, 0.5], w: 6, h: 0.5, fill: true },
  { k: "text", at: [6.5, 8], text: plusOben ? "Platte +" : "Platte −" }, { k: "text", at: [6.5, 0], text: plusOben ? "Platte −" : "Platte +" },
  { k: "rect", at: [0, 3.5], w: 1.6, h: 1, fill: "muted" }, { k: "text", at: [0.8, 2.9], text: "Quelle" },
];
/** Bahn: gerade bis zu den Platten, darin gekrümmt; dy > 0 nach oben */
const bahn = (dy: number): SketchItem[] => [
  { k: "line", from: [1.6, 4], to: [3.5, 4], thick: true },
  { k: "curve", through: [[3.5, 4], [6.5, r2(4 + dy / 4)], [9.5, r2(4 + dy)]], parabola: true, thick: true },
  { k: "line", from: [9.5, r2(4 + dy)], to: [10.8, r2(4 + dy * 1.43)], thick: true, arrow: true },
];
const ABLENK_SZENEN: (Wahlszene<Ablenk> & { name: string })[] = [
  { s: "α-Strahlung fliegt zwischen zwei geladenen Platten hindurch.", r: "minus", name: "α-Strahlung" }, { s: "β⁻-Strahlung fliegt zwischen zwei geladenen Platten hindurch.", r: "plus", name: "β⁻-Strahlung" },
  { s: "γ-Strahlung fliegt zwischen zwei geladenen Platten hindurch.", r: "gerade", name: "γ-Strahlung" }, { s: "Ein Strahl aus Heliumkernen fliegt zwischen zwei geladenen Platten hindurch.", r: "minus", name: "Heliumkerne" },
  { s: "Ein Strahl schneller Elektronen fliegt zwischen zwei geladenen Platten hindurch.", r: "plus", name: "Elektronen" }, { s: "Röntgenstrahlung fliegt zwischen zwei geladenen Platten hindurch.", r: "gerade", name: "Röntgenstrahlung" },
];
const ablenkS1 = zweiSzenen(ABLENK_SZENEN, (rng: Rng, sz: (typeof ABLENK_SZENEN)[number]): Gen => {
  const plusOben = pick(rng, [true, false]);
  const zuPlus = plusOben ? 1 : -1;
  // zur positiven Platte (leichte Elektronen) sichtbar stärker gekrümmt als zur negativen (schwere Heliumkerne)
  const wege: Record<Ablenk, number> = { plus: zuPlus > 0 ? 2.6 : -2.6, minus: zuPlus > 0 ? -1.3 : 1.3, gerade: 0 };
  const gruende: Record<Ablenk, string> = { minus: "Zur negativen Platte werden positive Teilchen gezogen. Ist diese Strahlung positiv geladen?", plus: "Zur positiven Platte werden negative Teilchen gezogen. Ist diese Strahlung negativ geladen?", gerade: "Nur ungeladene Strahlung fliegt geradeaus. Ist diese Strahlung ungeladen?" };
  const folge = shuffled(rng, ["minus", "plus", "gerade"] as Ablenk[]);
  return {
    intro: [T(sz.s)],
    steps: [schritt("Welches Bild zeigt den Weg der Strahlung?", [{
      t: "choice", options: ["Bild A", "Bild B", "Bild C"], answer: [folge.indexOf(sz.r)],
      cards: folge.map((k) => skizze(12, 9, [...platten(plusOben), ...bahn(wege[k])], `Weg ${k === "gerade" ? "geradeaus" : wege[k] > 0 ? "nach oben" : "nach unten"}, ${plusOben ? "oben die positive" : "oben die negative"} Platte`)),
      mistakes: folge.flatMap((k, option) => (k === sz.r ? [] : [{ option, message: gruende[k] }])),
    }], "Welche Ladung trägt die Strahlung? Welche Platte zieht diese Ladung an?",
    sz.r === "gerade" ? "Die Strahlung ist ungeladen und wird nicht abgelenkt." : sz.r === "minus" ? "Die Teilchen sind positiv und werden zur negativen Platte gezogen." : "Die Teilchen sind negativ und werden zur positiven Platte gezogen.")],
    context: `Was geschieht mit ${sz.s} ${plusOben ? "o" : "u"}`,
  };
}, "ablenk 1");
const ABLENK_POOL: Frage[] = [
  { frage: "α- und β⁻-Strahlung fliegen durch dasselbe Magnetfeld. Was beobachtest du?", richtig: "in entgegengesetzte Richtungen", falsch: [WG("in dieselbe Richtung, aber verschieden stark", "α-Teilchen sind positiv, β⁻-Teilchen negativ. Was folgt daraus für die Richtung?"), WG("Keine von beiden wird im Feld abgelenkt.", "Geladene Teilchen werden im Magnetfeld abgelenkt. Sind beide geladen?")], hint: "Schreib zu jeder der beiden Strahlungen auf, aus welchen Teilchen sie besteht.", erklaerung: "α-Teilchen sind positiv, β⁻-Teilchen negativ. Im selben Feld werden sie in entgegengesetzte Richtungen abgelenkt." },
  { frage: "Warum wird β⁻-Strahlung im Feld viel stärker abgelenkt als α-Strahlung?", richtig: "Elektronen sind viel leichter.", falsch: [WG("Elektronen haben mehr Ladung als α-Teilchen.", "Ein α-Teilchen hat sogar doppelt so viel Ladung. Was ist bei Elektronen viel kleiner?"), WG("Elektronen sind ungeladene Teilchen.", "Dann würden sie gar nicht abgelenkt. Welche Ladung haben sie?")], hint: "Vergleiche die Teilchen der beiden Strahlungen: Ladung und Aufbau.", erklaerung: "Ein Elektron ist etwa 7000-mal leichter als ein Heliumkern. Es lässt sich viel leichter aus der Bahn bringen." },
  { frage: "Ein Strahl wird im elektrischen Feld nicht abgelenkt. Was folgt daraus?", richtig: "Die Strahlung ist ungeladen.", falsch: [WG("Die Strahlung ist positiv.", "Positive Teilchen werden zur negativen Platte gezogen. Was bedeutet es, wenn nichts passiert?"), WG("Die Strahlung ist sehr schwer.", "Auch schwere geladene Teilchen werden etwas abgelenkt. Was bedeutet gar keine Ablenkung?")], hint: "Worauf übt ein elektrisches Feld eine Kraft aus?", erklaerung: "Nur ungeladene Strahlung wie γ-Strahlung wird im elektrischen Feld nicht abgelenkt." },
  { frage: "Wie kann man mit einem Feld α-, β⁻- und γ-Strahlung voneinander trennen?", richtig: "Die drei werden verschieden abgelenkt.", falsch: [WG("Alle drei werden gleich abgelenkt.", "Die drei Strahlungen haben verschiedene Ladungen. Werden sie dann gleich abgelenkt?"), WG("Das Feld stoppt zwei der drei Strahlungen.", "Ein Feld stoppt keine Strahlung, es lenkt sie ab. Wie?")], hint: "Notiere zu jeder der drei Strahlungen Ladung und Masse. Was bewirkt das im Feld?", erklaerung: "α (positiv) wird in die eine Richtung, β⁻ (negativ) stärker in die andere Richtung abgelenkt, γ (ungeladen) fliegt geradeaus." },
  { frage: "Warum wird γ-Strahlung im Magnetfeld nicht abgelenkt?", richtig: "Sie ist ungeladen.", falsch: [WG("Sie ist zu schnell.", "Auch schnelle geladene Teilchen werden abgelenkt. Was fehlt der γ-Strahlung?"), WG("Sie ist zu schwer.", "γ-Strahlung hat keine Masse wie Teilchen. Was fehlt ihr für eine Ablenkung?")], hint: "Welche Eigenschaft muss etwas haben, damit ein Magnetfeld daran ziehen kann?", erklaerung: "Ein Magnetfeld lenkt nur bewegte Ladungen ab. γ-Strahlung ist ungeladen und fliegt geradeaus." },
  { frage: "Ein Strahl wird in einem elektrischen Feld zur negativen Platte gebogen. Was folgt daraus?", richtig: "Die Teilchen sind positiv geladen.", falsch: [WG("Die Teilchen sind negativ geladen.", "Negative Teilchen werden von der negativen Platte abgestoßen. Wohin würden sie fliegen?"), WG("Die Teilchen sind ungeladen.", "Ungeladene Teilchen werden gar nicht abgelenkt. Was folgt aus einer Ablenkung?")], hint: "Welche Ladungen ziehen sich an, welche stoßen sich ab?", erklaerung: "Die negative Platte zieht positive Teilchen an. Der Strahl besteht aus positiven Teilchen, zum Beispiel α-Teilchen." },
];
ABLENK_POOL.push(
  { frage: "Zwei Protonen und zwei Elektronen fliegen mit gleicher Geschwindigkeit durch dasselbe Feld. Welche Bahn ist stärker gekrümmt?", richtig: "die Bahn der Elektronen", falsch: [WG("die Bahn der Protonen", "Ein Proton ist viel schwerer als ein Elektron. Welches lässt sich leichter aus der Bahn bringen?"), WG("beide gleich stark", "Die Kraft ist gleich groß, die Massen sind es nicht. Wer wird stärker abgelenkt?")], hint: "Was ist bei beiden Teilchensorten gleich groß, und worin unterscheiden sie sich stark?", erklaerung: "Elektronen sind viel leichter als Protonen. Bei gleicher Kraft werden sie stärker abgelenkt." },
  { frage: "Ein Strahl besteht aus α- und γ-Strahlung. Wie sieht er nach den Platten aus?", richtig: "ein Teil geradeaus, ein Teil abgelenkt", falsch: [WG("beide Teile nach derselben Seite abgelenkt", "γ-Strahlung trägt keine Ladung. Was macht das Feld mit ihr?"), WG("beide Teile bleiben unabgelenkt", "Heliumkerne sind positiv geladen. Spürt α-Strahlung das Feld?")], hint: "Prüfe jede der beiden Strahlungen einzeln: Trägt sie Ladung?", erklaerung: "α-Strahlung ist geladen und wird abgelenkt, γ-Strahlung ist ungeladen und fliegt geradeaus." },
);
const ablenkS2 = pool2(ABLENK_POOL);
type Spur = "alpha" | "beta" | "gamma";
const SPUR_TEXT: Record<Spur, string> = { alpha: "α-Strahlung", beta: "β⁻-Strahlung", gamma: "γ-Strahlung" };
// immer mindestens zwei Spuren, damit auch die Stärke der Ablenkung verglichen werden muss
const SPUR_SAETZE: Spur[][] = [["alpha", "beta"], ["alpha", "gamma"], ["beta", "gamma"], ["alpha", "beta", "gamma"]];
const ablenkS3: Werk = (rng) => {
  const satz = pick(rng, SPUR_SAETZE);
  const plusOben = pick(rng, [true, false]);
  // Buchstaben zufällig, damit Bild und Lösung nicht an festen Plätzen hängen
  const spuren = shuffled(rng, satz);
  const zuPlus = plusOben ? 1 : -1;
  const dy: Record<Spur, number> = { alpha: -zuPlus * 1.3, beta: zuPlus * 2.6, gamma: 0 };
  const items: SketchItem[] = [...platten(plusOben)];
  spuren.forEach((a, i) => {
    items.push(...bahn(dy[a]));
    items.push({ k: "text", at: [11.4, r2(4 + dy[a] * 1.43)], text: "ABC"[i]!, bold: true });
  });
  const bild = skizze(12, 9, items, `Spuren zwischen zwei Platten, ${plusOben ? "oben die positive" : "oben die negative"}: ${spuren.map((a, i) => `${"ABC"[i]} ${dy[a] === 0 ? "geradeaus" : dy[a] > 0 ? "nach oben" : "nach unten"}${Math.abs(dy[a]) > 2 ? " stark" : dy[a] === 0 ? "" : " schwach"}`).join(", ")}`);
  const gruende: Record<Spur, string> = {
    alpha: "α-Teilchen sind positiv und schwer. Passen Richtung und Stärke der Ablenkung?",
    beta: "β⁻-Teilchen sind negativ und leicht. Passen Richtung und Stärke der Ablenkung?",
    gamma: "γ-Strahlung ist ungeladen. Geht diese Spur geradeaus?",
  };
  return {
    intro: [T("Ein Präparat strahlt zwischen zwei geladene Platten. Du siehst die Spuren der Strahlung."), bild],
    steps: [schritt("Welche Strahlung gehört zu jeder Spur?", spuren.map((a, i): Content => ({ t: "text", parts: [`Spur ${"ABC"[i]}: `, selectGap(rng, SPUR_TEXT[a], (Object.keys(SPUR_TEXT) as Spur[]).filter((x) => x !== a).map((x) => ({ text: SPUR_TEXT[x], grund: gruende[x] })))] })),
      "Richtung: Zu welcher Platte biegt die Spur, und was folgt daraus für die Ladung? Stärke: Welches Teilchen ist leichter?",
      spuren.map((a, i) => `Spur ${"ABC"[i]}: ${SPUR_TEXT[a]}, ${a === "gamma" ? "ungeladen, geradeaus" : a === "alpha" ? "positiv und schwer, schwach zur negativen Platte" : "negativ und leicht, stark zur positiven Platte"}`).join("\n"))],
    context: `ablenk 3 ${plusOben ? "o" : "u"} ${spuren.join(",")}`,
  };
};

const ZUFALL_POOL1: Frage[] = [
  { frage: "Was geschieht, wenn α-Strahlung durch Luft fliegt?", richtig: "Sie schlägt Elektronen aus Molekülen.", falsch: [WG("Sie färbt die Luft sichtbar ein.", "Die Strahlung ist unsichtbar. Was macht sie mit den Atomen der Luft?"), WG("Sie fliegt ohne Wirkung hindurch.", "α-Strahlung wird in Luft nach wenigen Zentimetern gestoppt. Wohin geht ihre Energie?")], hint: "Die Strahlung wird dabei langsamer. An wen gibt sie ihre Energie ab, und was bewirkt das dort?", erklaerung: "α-Teilchen schlagen auf ihrem Weg Elektronen aus den Luftmolekülen. Dabei geben sie ihre Energie schnell ab." },
  { frage: "Welche Strahlung ionisiert auf jedem Zentimeter am stärksten?", richtig: "α-Strahlung", falsch: [WG("γ-Strahlung", "γ-Strahlung kommt am weitesten. Gibt sie ihre Energie dann schnell oder langsam ab?"), WG("β⁻-Strahlung", "β⁻ kommt weiter als α. Welche gibt ihre Energie auf kürzestem Weg ab?")], hint: "Ordne die drei Strahlungen nach ihrer Reichweite. Was sagt das darüber, wo die Energie bleibt?", erklaerung: "α-Strahlung ionisiert am stärksten. Deshalb gibt sie ihre Energie schon nach wenigen Zentimetern Luft ab." },
  { frage: "Warum ist die Reichweite von α-Strahlung so klein?", richtig: "Sie ionisiert stark und gibt Energie schnell ab.", falsch: [WG("α-Teilchen sind zu langsam, um zu fliegen.", "α-Teilchen sind sehr schnell. Wohin geht ihre Energie?"), WG("α-Strahlung zerfällt in der Luft.", "Heliumkerne sind stabil. Was passiert mit ihrer Energie?")], hint: "Unterwegs gibt das Teilchen Bewegungsenergie ab. Wofür wird sie gebraucht?", erklaerung: "Ein α-Teilchen ionisiert sehr viele Moleküle auf kurzer Strecke. Es gibt seine Energie schnell ab und kommt nicht weit." },
  { frage: "Warum hinterlässt Strahlung in einer Nebelkammer Spuren?", richtig: "An den gebildeten Ionen kondensieren Tröpfchen.", falsch: [WG("Die Strahlung leuchtet selbst.", "Die Strahlung ist unsichtbar. Was macht sie sichtbar?"), WG("Die Strahlung erhitzt die Luft zum Glühen.", "Die Energie reicht dafür nicht. Woran bilden sich die Tröpfchen?")], hint: "Wie entsteht ein Kondensstreifen? Überlege, was die Strahlung auf ihrem Weg zurücklässt.", erklaerung: "Die Strahlung erzeugt entlang ihres Wegs Ionen. Daran kondensieren Tröpfchen, und der Weg wird als Nebelspur sichtbar." },
  { frage: "Welche Strahlung ionisiert auf jedem Zentimeter am wenigsten?", richtig: "γ-Strahlung", falsch: [WG("α-Strahlung", "α-Strahlung wird schon nach wenigen Zentimetern Luft gestoppt. Ionisiert sie dann wenig oder viel?"), WG("β⁻-Strahlung", "β⁻ ionisiert weniger als α, aber mehr als eine andere Strahlung. Welche?")], hint: "Ordne die drei Strahlungen nach ihrer Reichweite. Was bedeutet eine große Reichweite für die Energieabgabe?", erklaerung: "γ-Strahlung ionisiert am schwächsten. Deshalb durchdringt sie Stoffe so gut." },
  { frage: "Was entsteht in Luft, durch die β⁻-Strahlung fliegt?", richtig: "Ionen und freie Elektronen", falsch: [WG("neue radioaktive Atomkerne", "Die Strahlung verändert die Hülle, nicht die Kerne der Luft. Was entsteht?"), WG("nur negativ geladene Ionen", "Wird ein Elektron herausgeschlagen, bleibt ein positives Ion zurück. Was entsteht also?")], hint: "Aus einem Molekül wird beim Treffer etwas herausgeschlagen. Was liegt danach vor?", erklaerung: "Die Strahlung schlägt Elektronen aus Molekülen. Es entstehen positive Ionen und freie Elektronen." },
];
ZUFALL_POOL1.push(
  { frage: "Warum entlädt sich ein geladenes Elektroskop schneller, wenn ein α-Strahler nah daran liegt?", richtig: "Die Luft wird leitend.", falsch: [WG("Der Strahler zieht die Ladung magnetisch ab.", "Ein Magnet ist nicht im Spiel. Was entsteht in der Luft durch die Strahlung?"), WG("Die α-Teilchen vernichten die Ladung.", "Ladung kann nicht verschwinden. Was entsteht in der Luft, das Ladung transportiert?")], hint: "Was geschieht mit den Luftmolekülen, die von der Strahlung getroffen werden?", erklaerung: "Die Strahlung ionisiert die Luft. Die Ionen transportieren Ladung, das Elektroskop entlädt sich." },
  { frage: "Was passiert mit dem Atom, aus dem ionisierende Strahlung ein Elektron herausschlägt?", richtig: "Es bleibt ein positives Ion zurück.", falsch: [WG("Es wird zu einem anderen Element.", "Das Element legt die Protonenzahl fest. Ändert sie sich hier?"), WG("Es bleibt neutral.", "Ein Elektron fehlt jetzt. Sind dann noch gleich viele Plus- wie Minusladungen da?")], hint: "Vergleiche die Zahl der Protonen mit der Zahl der Elektronen danach.", erklaerung: "Fehlt ein Elektron, überwiegen die Protonen: ein positives Ion." },
);
const zufallS1 = pool2(ZUFALL_POOL1);
const zufallS2: Werk = (rng) => {
  const mittel = pick(rng, [40, 50, 60, 80, 100]);
  const werte = Array.from({ length: 5 }, () => mittel + pick(rng, [-8, -6, -5, -3, -2, 0, 2, 3, 5, 6, 8]));
  const m = r2(werte.reduce((a, b) => a + b, 0) / werte.length);
  return {
    intro: [T("Ein Zählrohr misst fünfmal je eine Minute lang vor demselben Präparat."), tab(["Messung", "1", "2", "3", "4", "5"], [["Impulse", ...werte.map(String)]])],
    steps: [
      schritt("Berechne den Mittelwert der Impulse pro Minute.", [anzahl("Mittelwert =", m, [{ wert: werte[0]!, frage: "Das ist nur die erste Messung. Wie bildest du den Mittelwert aus allen fünf?" }], { decimal: true, tolerance: 0.05 })], "Addiere alle Werte und teile durch die Anzahl.", `(${werte.join(" + ")}) : 5 = ${deutsch(m)}`),
      schritt("Warum sind die fünf Messwerte verschieden, obwohl sich nichts geändert hat?", [wahl(rng, "Die Zerfälle geschehen zufällig.", [
        WG("Das Zählrohr ist kaputt.", "Auch ein einwandfreies Zählrohr zeigt Schwankungen. Was ist beim Zerfall einzelner Kerne nicht vorhersagbar?"),
        WG("Das Präparat wird zwischen den Messungen stärker.", "Die Messungen dauern nur Minuten. Ändert sich das Präparat so schnell?"),
      ])], "Kann man vorhersagen, wann ein einzelner Kern zerfällt?", "Der Zerfall eines einzelnen Kerns ist zufällig. Deshalb schwankt die Zahl der Zerfälle in einer Minute. Der Mittelwert ist verlässlicher als eine einzelne Messung."),
    ],
    context: `zufall 2 ${werte.join(",")}`,
  };
};
const ZUFALL_POOL3: Frage[] = [
  { frage: "Ein Präparat enthält eine Million gleiche radioaktive Kerne. Was kann man vorhersagen?", richtig: "wie viele davon ungefähr in einer Stunde zerfallen", falsch: [WG("welcher Kern als Nächstes zerfällt", "Der Zerfall eines einzelnen Kerns ist zufällig. Was lässt sich bei vielen Kernen vorhersagen?"), WG("die genaue Sekunde jedes einzelnen Zerfalls", "Einzelne Zeitpunkte sind zufällig. Was ist bei sehr vielen Kernen trotzdem vorhersagbar?")], hint: "Denk an viele Würfel: Was weißt du vorher über einen einzelnen, was über alle zusammen?", erklaerung: "Für einen einzelnen Kern ist der Zeitpunkt zufällig. Bei sehr vielen Kernen kann man den zerfallenden Anteil gut vorhersagen." },
  { frage: "Ein einzelner Radon-Kern existiert schon seit 10 Tagen. Wann zerfällt er?", richtig: "Das lässt sich nicht vorhersagen.", falsch: [WG("sofort, weil er schon alt ist", "Ein Kern altert nicht. Wird er mit der Zeit wahrscheinlicher zerfallen?"), WG("nie mehr, weil er so lange gehalten hat", "Jeder radioaktive Kern kann jederzeit zerfallen. Kann man das ausschließen?")], hint: "Werden Atomkerne älter wie Menschen?", erklaerung: "Ein Kern altert nicht. Der Zeitpunkt seines Zerfalls ist zufällig und lässt sich nicht vorhersagen." },
  { frage: "Warum misst man die Zählrate eines Präparats lieber 10 Minuten lang als 10 Sekunden?", richtig: "Zufällige Schwankungen gleichen sich aus.", falsch: [WG("In 10 Sekunden zerfällt das Präparat ganz.", "Die meisten Präparate halten viel länger. Warum ist eine lange Messung trotzdem besser?"), WG("Das Zählrohr muss erst warm werden.", "Ein Zählrohr braucht keine Aufwärmzeit. Was gleicht sich bei langer Messung aus?")], hint: "Was passiert mit einem zufälligen Ausreißer, wenn du viel länger zählst?", erklaerung: "In langer Messzeit werden viele Zerfälle gezählt. Zufällige Schwankungen gleichen sich aus, der Wert wird genauer." },
  { frage: "Aus 1000 Würfeln werden in jeder Runde die Sechsen entfernt. Was kann man vorhersagen?", richtig: "dass in jeder Runde etwa ein Sechstel wegfällt", falsch: [WG("welcher Würfel in Runde 3 eine Sechs zeigt", "Ein einzelner Wurf ist zufällig. Was ist bei vielen Würfeln vorhersagbar?"), WG("dass nach 6 Runden alle Würfel weg sind", "In jeder Runde fällt nur ein Teil der übrigen weg. Sind nach 6 Runden alle weg?")], hint: "Was gilt für einen einzelnen Würfel, was für sehr viele?", erklaerung: "Für einen Würfel ist das Ergebnis zufällig. Bei vielen Würfeln fällt in jeder Runde etwa ein Sechstel der übrigen weg, wie beim radioaktiven Zerfall." },
  { frage: "Zwei Zählrohre messen dasselbe Präparat gleichzeitig eine Minute lang. Warum zeigen sie oft verschiedene Zahlen?", richtig: "Jedes Rohr trifft zufällig andere Zerfälle.", falsch: [WG("Eines der Rohre ist sicher kaputt.", "Auch zwei gute Rohre zeigen Unterschiede. Was ist bei Zerfällen nicht vorhersagbar?"), WG("Das Präparat strahlt für jedes Rohr anders stark.", "Die Quelle ist dieselbe. Was ist an den einzelnen Zerfällen zufällig?")], hint: "Treffen beide Rohre dieselbe Strahlung? Denk daran, wie ein einzelner Kern zerfällt.", erklaerung: "Welche Zerfälle ein Rohr treffen und wann sie geschehen, ist zufällig. Deshalb schwanken die Zahlen." },
  { frage: "Ein Zählrohr zeigt bei einer Messung einen ungewöhnlich hohen Wert. Was tust du am besten?", richtig: "die Messung mehrmals wiederholen", falsch: [WG("den Wert streichen und weitermachen", "Zufällige Schwankungen sind normal. Wie findest du heraus, ob der Wert untypisch war?"), WG("den hohen Wert als richtig nehmen", "Eine einzelne Messung kann zufällig hoch sein. Was macht das Ergebnis verlässlicher?")], hint: "Woran erkennst du, ob ein Wert nur zufällig abweicht?", erklaerung: "Mit vielen Messungen gleichen sich Zufälle aus. Der Mittelwert ist verlässlicher." },
  { frage: "Kann man den Zerfall eines Kerns durch Erhitzen beschleunigen?", richtig: "Nein, Temperatur ändert den Zerfall nicht.", falsch: [WG("Ja, Wärme beschleunigt jeden Zerfall.", "Der Zerfall findet im Kern statt. Erreicht die Wärme der Hülle den Kern?"), WG("Ja, aber nur bei γ-Strahlern.", "Auch bei γ-Strahlern ändert sich durch Wärme nichts. Warum nicht?")], hint: "Wo im Atom wirkt die Wärme, und wo findet der Zerfall statt?", erklaerung: "Der Zerfall findet im Kern statt. Temperatur, Druck und chemische Bindung ändern daran nichts." },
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
      schritt("Ordne jeder Zerfallsart ihre Änderung zu.", [zuordnen(rng, paare)], "Welche Teilchen verlassen den Kern bei jedem Zerfall, oder ändern sich darin?", paare.map((p) => `${p.links}: ${p.rechts}`).join("\n")),
      schritt(`${n.name} (Ordnungszahl ${n.Z}) ist ein ${ART_TEXT[n.art]}. Wie groß sind Massenzahl und Ordnungszahl des Tochterkerns?`, [
        anzahl("$A =$", t.A, n.art === "alpha"
          ? [{ wert: n.A - 2, frage: "Woraus besteht ein Heliumkern? Zähle alle Nukleonen." }, { wert: n.A, frage: "Verlässt ein Heliumkern den Kern, kann die Massenzahl dann gleich bleiben?" }]
          : [{ wert: n.A + 1, frage: "Ein Neutron wird zum Proton. Ändert sich die Zahl der Nukleonen?" }, { wert: n.A - 1, frage: "Das Elektron zählt nicht zu den Nukleonen. Was geschieht im Kern mit ihrer Zahl?" }]),
        anzahl("$Z =$", t.Z, [{ wert: n.Z, frage: "Was ändert sich bei diesem Zerfall an den Protonen?" }, { wert: n.art === "alpha" ? n.Z - 4 : n.Z - 1, frage: "Überlege, wie sich die Zahl der Protonen ändert: Wird sie größer oder kleiner, und um wie viel?" }]),
      ], n.art === "alpha" ? "Was steckt in einem Heliumkern?" : "Beim β⁻-Zerfall wird ein Neutron zu einem anderen Teilchen. Zu welchem?", `${n.art === "alpha" ? `A: ${n.A} − 4 = ${t.A}` : `A bleibt ${t.A}`}\nZ: ${n.Z} ${n.art === "alpha" ? "− 2" : "+ 1"} = ${t.Z}`),
    ],
    context: `entsteh 2 ${paare.map((p) => p.links).join("|")} ${n.name}`,
  };
};
const ENTSTEH_POOL3: Frage[] = [
  { frage: "Woher kommt das Elektron, das beim β⁻-Zerfall den Kern verlässt?", richtig: "aus einem Neutron, das zum Proton wird", falsch: [WG("aus der Atomhülle", "Die β⁻-Strahlung kommt aus dem Kern. Wie kann dort ein Elektron entstehen?"), WG("Es saß schon vorher fest im Kern.", "Im Kern gibt es keine Elektronen. Was wandelt sich um?")], hint: "Welche Teilchen sitzen im Kern, und was kann aus einem davon werden?", erklaerung: "Beim β⁻-Zerfall wandelt sich ein Neutron in ein Proton und ein Elektron um. Das Elektron wird ausgesandt." },
  { frage: "Was ändert sich am Kern, wenn er γ-Strahlung abgibt?", richtig: "Nur seine Energie wird kleiner.", falsch: [WG("Er gibt zwei Protonen ab.", "Das wäre ein α-Zerfall. Was trägt γ-Strahlung fort?"), WG("Er wird zu einem anderen Element.", "Dafür müsste sich die Protonenzahl ändern. Ändert sie sich bei γ-Strahlung?")], hint: "Zähle nach: Verlassen dabei Teilchen mit Masse oder Ladung den Kern?", erklaerung: "Bei γ-Strahlung bleiben alle Teilchen im Kern. Der Kern gibt nur Energie ab." },
  { frage: "Warum wird aus Radium beim α-Zerfall ein anderes Element?", richtig: "Es gibt zwei Protonen ab.", falsch: [WG("Es gibt zwei Elektronen ab.", "Elektronen bestimmen nicht das Element. Was bestimmt es?"), WG("Es gewinnt zwei Neutronen.", "Beim α-Zerfall gibt der Kern Teilchen ab. Welche bestimmen das Element?")], hint: "Wodurch ist festgelegt, welches Element ein Kern ist?", erklaerung: "Beim α-Zerfall gibt der Kern zwei Protonen ab. Die Ordnungszahl sinkt um 2, es entsteht ein anderes Element." },
  { frage: "Ein Kern sendet ein Positron aus (β⁺-Zerfall). Was ist im Kern geschehen?", richtig: "Ein Proton wurde zum Neutron.", falsch: [WG("Ein Neutron wurde zum Proton.", "Dann wäre ein Elektron ausgesandt worden. Was wird bei positiver Ladung ausgesandt?"), WG("Ein Elektron wurde zum Proton.", "Im Kern gibt es keine Elektronen. Was wandelt sich um?")], hint: "Ein Positron ist positiv. Welches Kernteilchen kann diese Ladung abgeben?", erklaerung: "Beim β⁺-Zerfall wird ein Proton zu einem Neutron und einem Positron. Die Ordnungszahl sinkt um 1." },
  { frage: "Warum ändert sich beim β⁻-Zerfall die Massenzahl nicht?", richtig: "Die Zahl der Nukleonen bleibt gleich.", falsch: [WG("Weil das Elektron sehr schwer ist.", "Ein Elektron ist sehr leicht. Was geschieht mit der Zahl der Nukleonen?"), WG("Weil der Kern gar nichts abgibt.", "Der Kern gibt ein Elektron ab. Ändert das die Zahl der Nukleonen?")], hint: "Was zählt die Massenzahl, und was wird bei diesem Zerfall aus dem Neutron?", erklaerung: "Beim β⁻-Zerfall wird ein Neutron zum Proton. Beide sind Nukleonen, ihre Gesamtzahl und damit die Massenzahl bleibt gleich." },
  { frage: "Nach einem α-Zerfall gibt der Tochterkern oft noch γ-Strahlung ab. Warum?", richtig: "Er ist noch angeregt und gibt Energie ab.", falsch: [WG("Er zerfällt noch einmal in Heliumkerne.", "γ-Strahlung trägt keine Teilchen fort. Was gibt der Kern ab?"), WG("Er nimmt Elektronen aus der Hülle auf.", "Das würde keine γ-Strahlung erzeugen. Was hat der Kern zu viel?")], hint: "Was kann ein Kern kurz nach einem Zerfall noch zu viel haben?", erklaerung: "Der Tochterkern ist oft noch angeregt. Er gibt die überschüssige Energie als γ-Strahlung ab." },
];
ENTSTEH_POOL3.push(
  { frage: "Ein Kern sendet ein α-Teilchen aus. Wie sieht der neue Kern aus?", richtig: "zwei Protonen und zwei Neutronen weniger", falsch: [WG("zwei Elektronen weniger in der Hülle", "α-Strahlung kommt aus dem Kern. Welche Teilchen nimmt ein Heliumkern mit?"), WG("vier Protonen weniger", "Ein Heliumkern besteht nicht nur aus Protonen. Woraus besteht er?")], hint: "Woraus besteht das ausgesandte Teilchen?", erklaerung: "Ein α-Teilchen ist ein Heliumkern aus zwei Protonen und zwei Neutronen." },
  { frage: "Welche Zerfallsart ändert weder Massenzahl noch Ordnungszahl?", richtig: "die Abgabe von γ-Strahlung", falsch: [WG("der α-Zerfall", "Beim α-Zerfall verlässt ein Heliumkern den Kern. Was passiert mit den Zahlen?"), WG("der β⁻-Zerfall", "Beim β⁻-Zerfall wird ein Neutron zum Proton. Welche Zahl ändert sich?")], hint: "Geh die Zerfallsarten durch: Was nimmt jede aus dem Kern mit?", erklaerung: "γ-Strahlung trägt nur Energie fort, die Zahlen im Kern bleiben." },
);
const entstehS3 = pool2(ENTSTEH_POOL3);

const ZAEHL_TEILE = [
  { id: "fenster", name: "Glimmerfenster", aufgabe: "lässt auch α-Strahlung hinein" },
  { id: "rohr", name: "Metallrohr (Minuspol)", aufgabe: "äußere Elektrode" },
  { id: "draht", name: "Draht in der Mitte (Pluspol)", aufgabe: "innere Elektrode" },
  { id: "gas", name: "Gasfüllung", aufgabe: "wird ionisiert" },
  { id: "quelle", name: "Spannungsquelle", aufgabe: "liefert etwa 500 V" },
  { id: "zaehler", name: "Zähler", aufgabe: "zählt die Impulse" },
] as const;
type TeilId = (typeof ZAEHL_TEILE)[number]["id"];
/** Stelle, an die der Buchstabe des Teils gesetzt wird, und das Ende seiner Zeigerlinie */
const ZEIGER: Record<TeilId, { text: [number, number]; ziel: [number, number] }> = {
  fenster: { text: [0.4, 6.8], ziel: [1.9, 5] }, rohr: { text: [5, 7.4], ziel: [5, 6] }, draht: { text: [6.8, 7.4], ziel: [6.8, 4.5] },
  gas: { text: [3.2, 1.2], ziel: [3.4, 3.7] }, quelle: { text: [11.4, 1.2], ziel: [10.6, 2.2] }, zaehler: { text: [13, 6.4], ziel: [12.4, 5.3] },
};
const rohrBild = (buchstaben: Partial<Record<TeilId, string>>): SketchContent => {
  const items: SketchItem[] = [
    { k: "rect", at: [2, 3], w: 6, h: 3, fill: false },
    { k: "line", from: [2, 3], to: [2, 6], thick: true, color: "coral" },
    { k: "line", from: [2.8, 4.5], to: [8, 4.5], thick: true },
    { k: "line", from: [8, 4.5], to: [10.6, 4.5] },
    { k: "line", from: [10.6, 4.5], to: [10.6, 2.8] },
    { k: "circle", center: [10.6, 2.2], r: 0.6 }, { k: "text", at: [10.6, 2.2], text: "U" },
    { k: "line", from: [10.6, 1.6], to: [10.6, 0.6] }, { k: "line", from: [10.6, 0.6], to: [6.8, 0.6] }, { k: "line", from: [6.8, 0.6], to: [6.8, 3] },
    { k: "line", from: [10.6, 4.5], to: [11.6, 4.5] }, { k: "rect", at: [11.6, 3.9], w: 1.6, h: 1.4 }, { k: "text", at: [12.4, 4.6], text: "123" },
    { k: "mark", at: [3.6, 3.7], hollow: true }, { k: "mark", at: [4.6, 5.3], hollow: true }, { k: "mark", at: [5.6, 3.6], hollow: true }, { k: "mark", at: [6.6, 5.2], hollow: true },
  ];
  for (const t of ZAEHL_TEILE) {
    const b = buchstaben[t.id];
    if (!b) continue;
    const { text: at, ziel } = ZEIGER[t.id];
    items.push({ k: "line", from: at, to: ziel, color: "muted" }, { k: "circle", center: at, r: 0.45, fill: "muted" }, { k: "text", at, text: b, bold: true });
  }
  return skizze(14, 8, items, `Skizze eines Zählrohrs mit den Zeichen ${Object.values(buchstaben).join(", ")}`);
};
const zaehlS1: Werk = (rng) => {
  const teile = sample(rng, ZAEHL_TEILE, 4);
  const orte = Object.fromEntries(teile.map((t, i) => [t.id, "ABCD"[i]!])) as Partial<Record<TeilId, string>>;
  return {
    intro: [T("Die Skizze zeigt ein Geiger-Müller-Zählrohr."), rohrBild(orte)],
    steps: [schritt("Ordne jedem Buchstaben das passende Bauteil zu.", [zuordnen(rng, teile.map((t, i) => ({ links: `Buchstabe ${"ABCD"[i]}`, rechts: t.name, grund: "Folge der Zeigerlinie: Wo endet sie, im Gas, am Draht, an der Wand oder im Stromkreis?" })))],
      "Folge jeder Linie bis zu ihrem Ende. Was liegt dort?", teile.map((t, i) => `${"ABCD"[i]}: ${t.name}, ${t.aufgabe}`).join("\n"))],
    context: `zaehl 1 ${teile.map((t) => t.id).join("|")}`,
  };
};
const ZAEHL_ABLAUF = ["Strahlung dringt durch das Fenster ins Rohr", "Sie ionisiert Gasatome, es entstehen freie Elektronen", "Die Elektronen werden zum Draht hin beschleunigt", "Sie ionisieren weitere Atome, eine Elektronenlawine entsteht", "Ein kurzer Stromstoß wird als Impuls gezählt"];
const ZAEHL_NACH: Frage[] = [
  { frage: "Wozu braucht das Zählrohr die hohe Spannung?", richtig: "Damit eine Lawine entsteht.", falsch: [WG("Damit das Rohr leuchtet.", "Das Rohr leuchtet nicht. Was müssen die Elektronen bekommen, um weitere Atome zu ionisieren?"), WG("Damit die Strahlung entsteht.", "Die Strahlung kommt vom Präparat. Wozu braucht man im Rohr die Spannung?")], hint: "Wie groß wäre der Strom, wenn nur die zuerst gelösten Elektronen am Draht ankämen?", erklaerung: "Die Hochspannung beschleunigt die Elektronen so stark, dass sie weitere Atome ionisieren. Die Lawine ergibt einen messbaren Impuls." },
  { frage: "Was zählt das Zählrohr?", richtig: "einzelne ionisierende Ereignisse", falsch: [WG("die Energie der Strahlung", "Ein Zählrohr gibt für jedes Ereignis den gleichen Impuls. Was misst es dann?"), WG("die Zahl der Kerne im Präparat", "Das Rohr sieht nur Strahlung, die hineinkommt. Was zählt es?")], hint: "Sehen die Impulse verschieden aus? Überlege, wodurch jeder einzelne ausgelöst wird.", erklaerung: "Jedes Teilchen, das im Rohr ionisiert, erzeugt einen Impuls. Das Zählrohr zählt diese Ereignisse." },
  { frage: "Warum zählt das Zählrohr auch ohne Präparat einige Impulse?", richtig: "Natürliche Strahlung ist immer da.", falsch: [WG("Es zählt seine eigenen Fehler.", "Die Impulse kommen von echter Strahlung. Woher kommt sie ohne Präparat?"), WG("Das Rohr ist selbst radioaktiv.", "Das Rohr ist kaum radioaktiv. Woher kommt die Strahlung?")], hint: "Was liegt auch ohne Präparat rund um das Rohr?", erklaerung: "Natürliche Strahlung aus Boden, Luft und Weltall ist immer da. Sie ergibt die Nullrate." },
  { frage: "Warum hat das Zählrohr vorn ein sehr dünnes Fenster?", richtig: "Damit α-Strahlung hineinkommt.", falsch: [WG("Damit man in das Rohr hineinsehen kann.", "Im Rohr gibt es nichts zu sehen. Welche Strahlung würde an einer dicken Wand scheitern?"), WG("Damit das Gas entweichen kann.", "Das Gas soll im Rohr bleiben. Wofür muss das Fenster dünn sein?")], hint: "Welche der drei Strahlungen kommt am schlechtesten durch eine Wand?", erklaerung: "α-Strahlung wird schon von Papier gestoppt. Nur durch ein sehr dünnes Fenster gelangt sie ins Rohr." },
  { frage: "Warum zählt ein Zählrohr nicht jedes Teilchen, das es trifft?", richtig: "Nach jedem Impuls braucht es Pause.", falsch: [WG("Es zählt nur γ-Strahlung.", "Es zählt auch α- und β-Strahlung. Warum fehlen bei hohen Zählraten Impulse?"), WG("Es zählt nur jedes zweite Teilchen.", "Es gibt keine solche Regel. Was geschieht direkt nach einem Impuls?")], hint: "Was geschieht im Gas direkt nach einem Impuls?", erklaerung: "Nach jedem Impuls ist das Rohr für eine kurze Totzeit unempfindlich. Bei sehr hohen Zählraten fehlen deshalb Impulse." },
];
const zaehlS2 = reiheAufgabe(ZAEHL_ABLAUF, "So entsteht im Zählrohr ein Impuls.", "vom ersten zum letzten Schritt", "Womit beginnt alles, und was wird am Ende gezählt?", "Die Strahlung ionisiert das Gas, die Hochspannung erzeugt eine Lawine, der Stromstoß wird gezählt.", "zaehl 2", 4, ZAEHL_NACH);
const zaehlS3: Werk = (rng) => {
  const n0 = pick(rng, [18, 20, 24, 25, 30]);
  const t = pick(rng, [2, 5, 10]);
  const gesamt = pick(rng, [300, 450, 600, 800, 1200]) * t / 2;
  const roh = r2(gesamt / t);
  const netto = r2(roh - n0);
  return {
    intro: [T(`Vor einem Präparat zählt ein Zählrohr in ${t} Minuten ${deutsch(gesamt)} Impulse. Ohne Präparat beträgt die Nullrate ${n0} Impulse pro Minute.`)],
    steps: [
      schritt("Wie groß ist die gemessene Zählrate in Impulsen pro Minute?", [anzahl("Impulse pro Minute =", roh, [{ wert: gesamt, frage: "Das sind alle Impulse in mehreren Minuten. Wie viele sind es in einer Minute?" }], { decimal: true, tolerance: 0.05 })], "Teile die Zahl der Impulse durch die Messzeit.", `${deutsch(gesamt)} : ${t} min = ${deutsch(roh)} pro Minute`),
      schritt("Welche Zählrate kommt nur vom Präparat?", [anzahl("Impulse pro Minute =", netto, [{ wert: r2(roh + n0), frage: "Die Nullrate ist in der Messung schon enthalten. Musst du sie addieren oder abziehen?" }], { decimal: true, tolerance: 0.05 })], "Ziehe die Nullrate ab.", `${deutsch(roh)} − ${n0} = ${deutsch(netto)} pro Minute`),
    ],
    context: `zaehl 3 ${n0} ${t} ${gesamt}`,
  };
};

const SPEKTRUM = ["Infrarot", "sichtbares Licht", "UV-Strahlung", "Röntgenstrahlung", "γ-Strahlung"];
const VERWANDT_NACH: Frage[] = [
  { frage: "Was haben Licht, UV-, Röntgen- und γ-Strahlung gemeinsam?", richtig: "Alle sind elektromagnetisch.", falsch: [WG("Alle bestehen aus Elektronen.", "Elektronen sind β⁻-Strahlung. Woraus besteht Licht?"), WG("Alle entstehen im Atomkern.", "Licht entsteht in der Atomhülle. Was ist allen gemeinsam?")], hint: "Denke an die Art der Strahlung, nicht an den Ort, an dem sie entsteht.", erklaerung: "Alle sind elektromagnetische Strahlung. Sie unterscheiden sich in der Energie." },
  { frage: "Welche dieser Strahlungen ist ionisierend?", richtig: "Röntgenstrahlung", falsch: [WG("sichtbares Licht einer Lampe", "Licht hat zu wenig Energie, um Elektronen herauszuschlagen. Welche Strahlung hat mehr?"), WG("Infrarot", "Infrarot erwärmt nur. Welche Strahlung kann Elektronen herausschlagen?")], hint: "Welche dieser Strahlungen hat genug Energie, um ein Elektron aus einem Atom zu lösen?", erklaerung: "Röntgenstrahlung hat genug Energie, um Elektronen aus Atomen zu schlagen. Licht und Infrarot nicht." },
  { frage: "Wodurch unterscheiden sich UV- und γ-Strahlung vor allem?", richtig: "durch ihre Energie", falsch: [WG("durch ihre Ladung", "Beide sind ungeladen. Was ist bei γ viel größer?"), WG("durch ihre Masse", "Beide haben keine Masse wie Teilchen. Was ist verschieden?")], hint: "Vergleiche, wie weit beide in Stoffe eindringen. Woran kann das liegen?", erklaerung: "UV- und γ-Strahlung sind elektromagnetische Strahlung, γ hat aber viel mehr Energie." },
  { frage: "Welche Strahlung hat die kleinste Energie?", richtig: "Infrarot", falsch: [WG("UV-Strahlung", "UV kann Sonnenbrand verursachen. Welche Strahlung erwärmt nur?"), WG("sichtbares Licht", "Licht hat mehr Energie als eine Strahlung, die man nur als Wärme spürt. Welche?")], hint: "Ordne die Strahlungen danach, was sie mit der Haut anrichten können.", erklaerung: "Infrarotstrahlung hat die kleinste Energie der genannten Strahlungen. Man spürt sie als Wärme." },
  { frage: "Woher stammt die Energie der γ-Strahlung?", richtig: "aus dem Atomkern", falsch: [WG("aus der Atomhülle", "Licht und UV kommen aus der Hülle. Woher kommt die viel energiereichere γ-Strahlung?"), WG("aus der Sonne", "γ-Strahlung kommt aus radioaktiven Kernen. Wo entsteht sie?")], hint: "Bei welchen Stoffen misst man diese Strahlung, und was verändert sich in deren Atomen?", erklaerung: "γ-Strahlung entsteht, wenn ein angeregter Atomkern Energie abgibt." },
];
const verwandtS1 = reiheAufgabe(SPEKTRUM, "Licht und seine unsichtbaren Verwandten unterscheiden sich in der Energie.", "von der kleinsten zur größten Energie", "Welche Strahlung wärmt nur? Welche kommt sogar durch Blei?", "Die Energie steigt von Infrarot über Licht, UV und Röntgen bis zur γ-Strahlung.", "verwandt 1", 4, VERWANDT_NACH);
const ENTSTEHUNG: Karte[] = [
  K("Eine Neonlampe leuchtet rot.", 0, "In der Lampe werden Atome angeregt. Welcher Teil des Atoms nimmt dabei Energie auf?"),
  K("Eine Natriumdampflampe leuchtet gelb.", 0, "In der Lampe stoßen Teilchen an Atome. Bleiben die Atome dieselben Elemente?"),
  K("Eine Leuchtdiode leuchtet grün.", 0, "Eine Leuchtdiode leuchtet nur, solange Strom fließt. Was bewegt sich beim Strom?"),
  K("Eine Höhensonne bräunt die Haut.", 0, "Die Lampe strahlt nur, solange sie eingeschaltet ist. Werden dabei Atomkerne verändert?"),
  K("In einer Röntgenröhre prallen schnelle Teilchen auf eine Metallplatte.", 0, "Woraus besteht der Strahl in der Röhre, und was geschieht beim Aufprall mit seiner Energie?"),
  K("Ein Gerät am Flughafen durchleuchtet Koffer, solange es eingeschaltet ist.", 0, "Die Strahlung lässt sich abschalten. Kann man den Zerfall von Kernen abschalten?"),
  K("Weiße Wäsche leuchtet unter Schwarzlicht.", 0, "Das Leuchten hört sofort auf, wenn die Lampe ausgeht. Werden dabei Atomkerne verändert?"),
  K("Nach einem α-Zerfall gibt der neue Kern überschüssige Energie ab.", 1, "Lies genau: Wer gibt hier die Energie ab?"),
  K("Ein Präparat mit Technetium-99m strahlt im Körper eines Patienten.", 1, "Das m steht für einen angeregten Zustand. Er lässt sich nicht abschalten."),
  K("Ein Präparat mit Cobalt-60 tötet Keime auf Operationsbesteck ab.", 1, "Cobalt-60 ist radioaktiv und strahlt ohne Stromanschluss. Wo im Atom läuft das ab?"),
  K("Caesium-137 im Waldboden sendet durchdringende Strahlung aus.", 1, "Caesium-137 ist radioaktiv. Wo im Atom läuft ein Zerfall ab?"),
  K("Kalium-40 im Körper zerfällt und setzt dabei Energie als Strahlung frei.", 1, "Lies genau: Was passiert hier mit dem Kalium-40?"),
];
const verwandtS2 = korbAufgabe(["entsteht durch Elektronen", "entsteht im Atomkern"], ENTSTEHUNG, 5, "Wodurch entsteht die Strahlung bei diesen Vorgängen: durch Elektronen (in der Hülle oder beim Abbremsen) oder im Atomkern?", "Ändert sich bei diesem Vorgang etwas im Kern oder nur bei den Elektronen?",
  "Licht und UV entstehen in der Hülle, Röntgenstrahlung beim Abbremsen oder Springen von Elektronen. γ-Strahlung kommt aus angeregten Atomkernen.", "verwandt 2");
const WIRKUNG_POOL: Frage[] = [
  { frage: "Warum kann UV-Strahlung Sonnenbrand verursachen, sichtbares Licht aber nicht?", richtig: "UV hat mehr Energie.", falsch: [WG("UV-Strahlung ist heller.", "UV ist unsichtbar. Was ist bei UV größer als bei Licht?"), WG("UV-Strahlung ist wärmer.", "Wärme spürt man eher bei Infrarot. Was ist bei UV größer?")], hint: "Wovon hängt ab, ob Strahlung Moleküle in der Haut verändern kann?", erklaerung: "UV-Strahlung hat mehr Energie als Licht und kann Moleküle in der Haut schädigen." },
  { frage: "Welche Strahlung dringt am tiefsten in den Körper ein?", richtig: "γ-Strahlung", falsch: [WG("UV-Strahlung", "UV dringt nur in die oberste Hautschicht. Welche Strahlung ist am durchdringendsten?"), WG("sichtbares Licht", "Licht kommt nur wenig in die Haut. Welche Strahlung durchdringt den Körper?")], hint: "Welche Schutzschicht braucht man gegen jede der genannten Strahlungen?", erklaerung: "γ-Strahlung durchdringt den Körper fast vollständig. Sie kann überall im Körper Zellen schädigen." },
  { frage: "Warum schützt eine Sonnencreme vor UV, aber nicht vor Röntgenstrahlung?", richtig: "Röntgenstrahlung geht hindurch.", falsch: [WG("Röntgenstrahlung ist ungefährlich.", "Röntgenstrahlung ist ionisierend. Warum hilft die Creme nicht?"), WG("Sonnencreme zieht Röntgenstrahlung an.", "Die Creme zieht nichts an. Wie dick müsste eine Schutzschicht für Röntgen sein?")], hint: "Vergleiche, was die beiden Strahlungen aufhält.", erklaerung: "Röntgenstrahlung ist viel energiereicher und durchdringt eine dünne Cremeschicht. Dafür braucht man Blei." },
  { frage: "Welche Strahlung nutzt man, um Knochenbrüche sichtbar zu machen?", richtig: "Röntgenstrahlung", falsch: [WG("Infrarotstrahlung", "Infrarot kommt nicht durch den Körper. Welche Strahlung durchdringt Weichteile, aber nicht Knochen?"), WG("UV-Strahlung", "UV kommt kaum durch die Haut. Welche Strahlung durchdringt den Körper?")], hint: "Was muss die Strahlung bei Haut und Muskeln tun, und was beim Knochen?", erklaerung: "Röntgenstrahlung durchdringt Weichteile gut, Knochen schwächen sie stärker. So werden Knochen sichtbar." },
  { frage: "Warum ist Infrarotstrahlung nicht ionisierend?", richtig: "Ihre Energie reicht nicht aus.", falsch: [WG("Weil sie aus dem Atomkern kommt.", "Infrarot entsteht nicht im Kern. Woran liegt es, dass sie nicht ionisiert?"), WG("Weil sie Stoffe gar nicht erreicht.", "Infrarot erwärmt Stoffe, erreicht sie also. Was fehlt ihr zum Ionisieren?")], hint: "Was ist nötig, um ein Elektron aus einem Atom zu lösen?", erklaerung: "Infrarotstrahlung hat zu wenig Energie, um Elektronen herauszuschlagen. Sie erwärmt Stoffe nur." },
  { frage: "Was haben Röntgen- und γ-Strahlung in ihrer Wirkung auf den Körper gemeinsam?", richtig: "Beide durchdringen den Körper und ionisieren.", falsch: [WG("Beide werden von der Haut gestoppt.", "Mit Röntgenstrahlung sieht man Knochen. Wird sie dann von der Haut gestoppt?"), WG("Beide erwärmen nur, ohne zu ionisieren.", "Beide haben sehr viel Energie. Was können sie in Zellen anrichten?")], hint: "Beide kommen an derselben Stelle der Reihe nach Energie vor. Was folgt daraus für ihre Wirkung?", erklaerung: "Röntgen- und γ-Strahlung durchdringen den Körper und ionisieren dabei. Beide können Zellen schädigen." },
];
WIRKUNG_POOL.push(
  { frage: "Warum werden im Krankenhaus Instrumente mit γ-Strahlung keimfrei gemacht?", richtig: "Sie durchdringt die Verpackung und schädigt Keime.", falsch: [WG("Sie erhitzt die Instrumente stark.", "γ-Strahlung wird vor allem durch Ionisieren wirksam. Was geschieht dadurch mit Zellen?"), WG("Sie macht die Instrumente radioaktiv.", "Ein bestrahlter Stoff wird dadurch nicht radioaktiv. Was passiert mit den Keimen?")], hint: "Die Instrumente sind verpackt. Welche zwei Eigenschaften braucht die Strahlung dann?", erklaerung: "γ-Strahlung kommt durch die Verpackung und ionisiert in den Keimen, die dadurch absterben." },
  { frage: "Warum sollte man sich vor langem Sonnenbad schützen?", richtig: "UV-Strahlung kann die Erbanlagen der Haut schädigen.", falsch: [WG("Sichtbares Licht macht die Haut radioaktiv.", "Licht macht nichts radioaktiv. Welche unsichtbare Strahlung der Sonne ist gemeint?"), WG("Infrarot ionisiert die Haut.", "Infrarot wärmt nur. Welche Strahlung hat mehr Energie?")], hint: "Welche Strahlung der Sonne hat die größte Energie?", erklaerung: "UV-Strahlung hat genug Energie, um Moleküle in Hautzellen zu verändern." },
);
const verwandtS3 = pool2(WIRKUNG_POOL);

// ---------------------------------------------------------------------------
// 3.4 Radioaktiver Zerfall


const ALPHA_MUTTER: Nuklid[] = [{ A: 238, Z: 92 }, { A: 235, Z: 92 }, { A: 226, Z: 88 }, { A: 222, Z: 86 }, { A: 210, Z: 84 }, { A: 239, Z: 94 }, { A: 230, Z: 90 }, { A: 218, Z: 84 }, { A: 234, Z: 92 }, { A: 212, Z: 83 },
  { A: 232, Z: 90 }, { A: 238, Z: 94 }, { A: 240, Z: 94 }, { A: 241, Z: 95 }, { A: 243, Z: 95 }, { A: 237, Z: 93 }, { A: 236, Z: 92 }, { A: 231, Z: 91 }, { A: 225, Z: 89 }, { A: 228, Z: 90 }, { A: 224, Z: 88 }, { A: 220, Z: 86 }, { A: 216, Z: 84 }, { A: 214, Z: 84 }];
const BETA_MUTTER: Nuklid[] = [{ A: 14, Z: 6 }, { A: 3, Z: 1 }, { A: 60, Z: 27 }, { A: 90, Z: 38 }, { A: 131, Z: 53 }, { A: 137, Z: 55 }, { A: 40, Z: 19 }, { A: 24, Z: 11 }, { A: 214, Z: 82 }, { A: 234, Z: 90 }];
/** reine Anzahl: Zahlenfeld ohne Einheit (Ziffernfeld); Fehlerwerte gleich der Lösung oder doppelt fallen weg */
const anz = (label: string, answer: number, fehler: ZahlFehler[] = []): Content => {
  // Kommazahlen als Fehlerwert nur, wenn das Feld selbst ein Komma erlaubt
  const f = fehler.filter((x, i) => (Number.isInteger(x.wert) || !Number.isInteger(answer)) && Math.abs(x.wert - answer) > 1e-9 && fehler.findIndex((y) => Math.abs(y.wert - x.wert) < 1e-9) === i);
  return { t: "text", parts: [`${label} `, zahlGap(answer, { fehler: f })] };
};
/** Elementnamen zu den Ordnungszahlen, die in diesem Kapitelteil vorkommen */
const ELEMENT: Record<number, string> = {
  1: "Wasserstoff", 2: "Helium", 5: "Bor", 6: "Kohlenstoff", 7: "Stickstoff", 8: "Sauerstoff", 9: "Fluor", 10: "Neon", 11: "Natrium", 12: "Magnesium",
  18: "Argon", 19: "Kalium", 20: "Calcium", 27: "Cobalt", 28: "Nickel", 37: "Rubidium", 38: "Strontium", 39: "Yttrium", 40: "Zirconium", 52: "Tellur", 53: "Iod", 54: "Xenon",
  55: "Caesium", 56: "Barium", 57: "Lanthan", 78: "Platin", 79: "Gold", 80: "Quecksilber", 81: "Thallium", 82: "Blei", 83: "Bismut", 84: "Polonium", 85: "Astat", 86: "Radon",
  87: "Francium", 88: "Radium", 89: "Actinium", 90: "Thorium", 91: "Protactinium", 92: "Uran", 93: "Neptunium", 94: "Plutonium", 95: "Americium",
};
/** Ausschnitt aus dem Periodensystem zum Nachschlagen (nach Ordnungszahl, bis zu drei Spaltenpaare) */
const elementTab = (zs: number[]): Content => {
  const liste = [...new Set(zs)].filter((z) => ELEMENT[z]).sort((x, y) => x - y);
  const spalten = Math.min(3, liste.length);
  const zeilen = Math.ceil(liste.length / spalten);
  const kopf = Array.from({ length: spalten }, () => ["Ordnungszahl", "Element"]).flat();
  const rows = Array.from({ length: zeilen }, (_, r) => Array.from({ length: spalten }, (_, s) => { const z = liste[s * zeilen + r]; return z ? [String(z), ELEMENT[z]!] : ["", ""]; }).flat());
  return tab(kopf, rows);
};
const bereich = (von: number, bis: number) => Array.from({ length: bis - von + 1 }, (_, i) => von + i);
/** Element-Auswahl: das richtige und drei Nachbarn */
const elementFeld = (rng: Rng, Z: number): Content => {
  const nah = Object.keys(ELEMENT).map(Number).filter((z) => z !== Z).sort((x, y) => Math.abs(x - Z) - Math.abs(y - Z)).slice(0, 3);
  return { t: "text", parts: ["Element: ", selectGap(rng, ELEMENT[Z]!, nah.map((z) => ({ text: ELEMENT[z]!, grund: "Welche Ordnungszahl hat dein Kern? Suche sie in der Tabelle." })))] };
};
/** zwei Szenen mit verschiedener Lösung als zwei Teilaufgaben */
const zweiVerschieden = <K extends string>(vorrat: readonly Wahlszene<K>[], einzel: (rng: Rng, sz: Wahlszene<K>) => Gen, tag: string): Werk => (rng) => {
  const a = pick(rng, vorrat);
  const b = pick(rng, vorrat.filter((x) => x.r !== a.r));
  const teile = [a, b].map((sz) => {
    const g = einzel(rng, sz);
    return { g, step: { ...g.steps[0]!, instruction: `${sz.s} ${g.steps[0]!.instruction}` } };
  });
  return { intro: [], steps: teile.map((t) => t.step), context: `${tag} ${teile[0]!.g.context}|${teile[1]!.g.context}` };
};

type Teilchen = { dA: number; dZ: number; name: string; tex: string };
const TEIL: Record<ZerfallArt, Teilchen> = {
  alpha: { dA: -4, dZ: -2, name: "α-Zerfall", tex: "{}^{4}_{2}\\mathsf{He}" },
  "beta-": { dA: 0, dZ: 1, name: "β⁻-Zerfall", tex: "{}^{\\,0}_{-1}\\mathsf{e}" },
  "beta+": { dA: 0, dZ: -1, name: "β⁺-Zerfall", tex: "{}^{\\,0}_{+1}\\mathsf{e}" },
  gamma: { dA: 0, dZ: 0, name: "γ-Zerfall", tex: "\\gamma" },
};

/** Tochterkern eintragen: Massenzahl und Ordnungszahl */
const tochterFelder = (m: Nuklid, t: Nuklid, art: ZerfallArt): Content[] => [
  anz("Massenzahl:", t.A, art === "alpha"
    ? [{ wert: m.A, frage: "Gibt der Kern bei diesem Zerfall Nukleonen ab? Rechne nach." }, { wert: m.A - 2, frage: "Ein Heliumkern hat die Massenzahl 4." }]
    : ohne([t.Z], [m.A - 1, m.A + 1].map((wert) => ({ wert, frage: `Ändert sich die Zahl der Nukleonen, wenn ein ${art === "beta+" ? "Positron" : "Elektron"} den Kern verlässt?` })))),
  anz("Ordnungszahl:", t.Z, [{ wert: m.Z, frage: "Was trägt das ausgesandte Teilchen an Ladung fort?" }, { wert: m.Z - (t.Z - m.Z), frage: "Prüfe das Vorzeichen: Die Summe der unteren Zahlen rechts muss die linke Zahl ergeben." }]),
];

const gleichungS1: Werk = (rng) => {
  const m = pick(rng, ALPHA_MUTTER);
  const t = tochter(m, "alpha");
  const gl = `$${nuklidTex(m)}\\;\\rightarrow\\;?\\;+\\;${TEIL.alpha.tex}$`;
  return {
    intro: [T("Ein Kern sendet ein α-Teilchen aus."), T(gl)],
    steps: [
      schritt("Ergänze den Tochterkern. Beide Seiten der Gleichung müssen gleich viele Nukleonen und gleich viel Ladung haben.", tochterFelder(m, t, "alpha"),
        "Was steht oben und unten beim Heliumkern? Rechne die Zahlen links und rechts gleich.", `Massenzahl: ${m.A} − 4 = ${t.A}\nOrdnungszahl: ${m.Z} − 2 = ${t.Z}`),
      schritt("Welches Element ist der Tochterkern? Schlage in der Tabelle nach.", [elementTab(bereich(80, 95)), elementFeld(rng, t.Z)],
        "Die Ordnungszahl ist die Zahl der Protonen. Jedes Element hat eine eigene.", `Ordnungszahl ${t.Z}: ${ELEMENT[t.Z]}.\n$${nuklidTex(m)}\\;\\rightarrow\\;${nuklidTex(t)}\\;+\\;${TEIL.alpha.tex}$`),
    ],
    context: `gleichung 1 ${m.A} ${m.Z}`,
  };
};

const BETA_PLUS_MUTTER: Nuklid[] = [{ A: 11, Z: 6 }, { A: 13, Z: 7 }, { A: 15, Z: 8 }, { A: 18, Z: 9 }, { A: 22, Z: 11 }, { A: 21, Z: 11 }];
const GAMMA_MUTTER: Nuklid[] = [{ A: 60, Z: 28 }, { A: 137, Z: 56 }, { A: 24, Z: 12 }, { A: 208, Z: 82 }, { A: 40, Z: 18 }, { A: 131, Z: 54 }];
const gleichungS2: Werk = (rng) => {
  const artB = pick(rng, ["beta-", "beta-", "beta+"] as const);
  const m = pick(rng, artB === "beta-" ? BETA_MUTTER : BETA_PLUS_MUTTER);
  const t = tochter(m, artB);
  const artC = pick(rng, ["alpha", "beta-", "beta+", "gamma"] as const);
  const n = pick(rng, (artC === "alpha" ? ALPHA_MUTTER : artC === "beta-" ? BETA_MUTTER : artC === "beta+" ? BETA_PLUS_MUTTER : GAMMA_MUTTER).filter((x) => x.Z !== m.Z));
  const u = tochter(n, artC);
  const gl1 = `$${nuklidTex(m)}\\;\\rightarrow\\;?\\;+\\;${TEIL[artB].tex}$`;
  const gl2 = `$${nuklidTex(n)}\\;\\rightarrow\\;${nuklidTex(u)}\\;+\\;?$`;
  const GRUND: Record<ZerfallArt, string> = {
    alpha: "Vergleiche die Massenzahlen links und rechts: Fehlen vier Nukleonen?",
    "beta-": "Vergleiche die Ordnungszahlen: Ist sie um 1 größer geworden?",
    "beta+": "Vergleiche die Ordnungszahlen: Ist sie um 1 kleiner geworden?",
    gamma: "Haben sich Massenzahl oder Ordnungszahl geändert?",
  };
  return {
    intro: [],
    steps: [
      schritt(`Ein Kern zerfällt durch ${TEIL[artB].name}. Ergänze den Tochterkern und sein Element.`,
        [{ t: "text", parts: [gl1] }, elementTab(bereich(m.Z - 2, m.Z + 2)), ...tochterFelder(m, t, artB), elementFeld(rng, t.Z)],
        "Welche Zahl ändert sich, wenn ein Elektron oder Positron den Kern verlässt?",
        `${artB === "beta-" ? "Ein Neutron wird zum Proton." : "Ein Proton wird zum Neutron."}\n$${nuklidTex(m)}\\;\\rightarrow\\;${nuklidTex(t)}\\;+\\;${TEIL[artB].tex}$`),
      schritt("Bei dieser Umwandlung fehlt das ausgesandte Teilchen. Welcher Zerfall ist es?",
        [{ t: "text", parts: [gl2] }, wahl(rng, TEIL[artC].name, (Object.keys(TEIL) as ZerfallArt[]).filter((x) => x !== artC).map((x) => WG(TEIL[x].name, GRUND[x])))],
        "Wie ändern sich Massenzahl und Ordnungszahl von links nach rechts?",
        `Massenzahl: ${n.A} → ${u.A}, Ordnungszahl: ${n.Z} → ${u.Z}. Ausgesandt wird $${TEIL[artC].tex}$: ${TEIL[artC].name}.`),
    ],
    context: `gleichung 2 ${m.A} ${m.Z} ${artB} ${n.A} ${n.Z} ${artC}`,
  };
};

const URAN_REIHE: { n: Nuklid; name: string; art: ZerfallArt | "stabil" }[] = [
  { n: { A: 238, Z: 92 }, name: "Uran-238", art: "alpha" }, { n: { A: 234, Z: 90 }, name: "Thorium-234", art: "beta-" }, { n: { A: 234, Z: 91 }, name: "Protactinium-234", art: "beta-" },
  { n: { A: 234, Z: 92 }, name: "Uran-234", art: "alpha" }, { n: { A: 230, Z: 90 }, name: "Thorium-230", art: "alpha" }, { n: { A: 226, Z: 88 }, name: "Radium-226", art: "alpha" },
  { n: { A: 222, Z: 86 }, name: "Radon-222", art: "alpha" }, { n: { A: 218, Z: 84 }, name: "Polonium-218", art: "alpha" }, { n: { A: 214, Z: 82 }, name: "Blei-214", art: "beta-" },
  { n: { A: 214, Z: 83 }, name: "Bismut-214", art: "beta-" }, { n: { A: 214, Z: 84 }, name: "Polonium-214", art: "alpha" }, { n: { A: 210, Z: 82 }, name: "Blei-210", art: "beta-" },
  { n: { A: 210, Z: 83 }, name: "Bismut-210", art: "beta-" }, { n: { A: 210, Z: 84 }, name: "Polonium-210", art: "alpha" }, { n: { A: 206, Z: 82 }, name: "Blei-206", art: "stabil" },
];
/** Glieder ab dem Startkern: [Massenzahl, Ordnungszahl, Name, Zerfall] */
const gliederVon = (glieder: readonly (readonly [number, number, string, ZerfallArt | "stabil"])[]) => glieder.map(([A, Z, name, art]) => ({ n: { A, Z }, name, art }));
const ZERFALLSREIHEN = [
  { name: "Uran-Radium-Reihe", glieder: URAN_REIHE },
  { name: "Thorium-Reihe", glieder: gliederVon([
    [232, 90, "Thorium-232", "alpha"], [228, 88, "Radium-228", "beta-"], [228, 89, "Actinium-228", "beta-"], [228, 90, "Thorium-228", "alpha"], [224, 88, "Radium-224", "alpha"],
    [220, 86, "Radon-220", "alpha"], [216, 84, "Polonium-216", "alpha"], [212, 82, "Blei-212", "beta-"], [212, 83, "Bismut-212", "beta-"], [212, 84, "Polonium-212", "alpha"], [208, 82, "Blei-208", "stabil"]]) },
  { name: "Uran-Actinium-Reihe", glieder: gliederVon([
    [235, 92, "Uran-235", "alpha"], [231, 90, "Thorium-231", "beta-"], [231, 91, "Protactinium-231", "alpha"], [227, 89, "Actinium-227", "beta-"], [227, 90, "Thorium-227", "alpha"],
    [223, 88, "Radium-223", "alpha"], [219, 86, "Radon-219", "alpha"], [215, 84, "Polonium-215", "alpha"], [211, 82, "Blei-211", "beta-"], [211, 83, "Bismut-211", "alpha"], [207, 81, "Thallium-207", "beta-"], [207, 82, "Blei-207", "stabil"]]) },
];
/** alle Stücke mit n Zerfällen hintereinander */
const stuecke = (n: number) => ZERFALLSREIHEN.flatMap(({ name, glieder }) => glieder.slice(n).map((_, i) => ({ name, i, teil: glieder.slice(i, i + n + 1) })));
/** drei Zerfälle hintereinander aus den natürlichen Reihen */
const KETTEN: { start: Nuklid; folge: ZerfallArt[] }[] = stuecke(3).map(({ teil }) => ({ start: teil[0]!.n, folge: teil.slice(0, 3).map((x) => x.art as ZerfallArt) }));
const gleichungS3: Werk = (rng) => {
  const k = pick(rng, KETTEN);
  const kerne = k.folge.reduce<Nuklid[]>((liste, art) => [...liste, tochter(liste[liste.length - 1]!, art)], [k.start]);
  const ende = kerne[kerne.length - 1]!;
  const m = k.start, t = kerne[1]!;
  const na = k.folge.filter((x) => x === "alpha").length, nb = k.folge.length - na;
  const zerfaelle = (n: number, art: string) => (n === 0 ? "" : n === 1 ? `einen ${art}-Zerfall` : `${["zwei", "drei"][n - 2]} ${art}-Zerfälle`);
  const teile = [zerfaelle(na, "α"), zerfaelle(nb, "β⁻")].filter(Boolean).join(" und ");
  return {
    intro: [T(`Ein unbekannter Kern hat sich durch ${teile} in ${ELEMENT[ende.Z]}-${ende.A} $${nuklidTex(ende)}$ umgewandelt.`), elementTab(bereich(ende.Z - 2, Math.min(95, ende.Z + 8)))],
    steps: [
      schritt("Rechne rückwärts: Welcher Kern war am Anfang da?",
        [anz("Massenzahl:", m.A, [{ wert: ende.A - 4 * na, frage: "Am Anfang war der Kern schwerer als am Ende. Musst du addieren oder abziehen?" }, { wert: ende.A, frage: "Welche der Zerfälle ändern die Massenzahl?" }]),
          anz("Ordnungszahl:", m.Z, [{ wert: ende.Z + 2 * na, frage: "Auch die β⁻-Zerfälle ändern die Ordnungszahl. Hast du sie mitgerechnet?" }, { wert: ende.Z - 2 * na + nb, frage: "Du gehst rückwärts: Jede Regel wird umgekehrt." }]),
          elementFeld(rng, m.Z)],
        "Was bewirkt jeder Zerfall mit A und Z? Rückwärts wirkt er umgekehrt.",
        `A = ${ende.A} + ${na} · 4 = ${m.A}\nZ = ${ende.Z} + ${na} · 2 − ${nb} = ${m.Z}\nDer Ausgangskern ist ${ELEMENT[m.Z]}-${m.A}.`),
      schritt(`Die Reihenfolge war: ${k.folge.map((x) => (x === "alpha" ? "α" : "β⁻")).join(", ")}. Stelle die Gleichung des ersten Zerfalls auf: Welcher Kern entsteht dabei?`,
        [{ t: "text", parts: [`$${nuklidTex(m)}\\;\\rightarrow\\;?\\;+\\;${TEIL[k.folge[0]!].tex}$`] }, ...tochterFelder(m, t, k.folge[0]!)],
        "Beide Seiten der Gleichung müssen gleich viele Nukleonen und gleich viel Ladung haben.",
        `$${nuklidTex(m)}\\;\\rightarrow\\;${nuklidTex(t)}\\;+\\;${TEIL[k.folge[0]!].tex}$`),
    ],
    context: `gleichung 3 ${k.start.A} ${k.start.Z} ${k.folge.join(",")}`,
  };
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
  return tab(["$Z$ \\ $N$", ...ns.map(String)], zs.map((z) => [String(z), ...ns.map((n) => { const c = karte.find((x) => x.Z === z && x.N === n); return c ? zellText(c) : ""; })]));
};
/** Kopf der Nuklidkarte */
const KARTE_INTRO = "Ausschnitt aus der Nuklidkarte (Zeilen: Protonenzahl $Z$, Spalten: Neutronenzahl $N$):";
const EL_NAME: Record<string, string> = { B: "Bor", C: "Kohlenstoff", N: "Stickstoff", O: "Sauerstoff", Ne: "Neon", Na: "Natrium", Mg: "Magnesium" };
const karteS1: Werk = (rng) => {
  const ki = Math.floor(rng() * KARTEN.length);
  const karte = KARTEN[ki]!;
  const [c] = sample(rng, karte, 1) as [Zelle];
  const nachbarn = karte.filter((x) => x !== c && (Math.abs(x.Z - c.Z) + Math.abs(x.N - c.N) === 1 || (x.Z === c.N && x.N === c.Z))).slice(0, 2);
  const falsch = (nachbarn.length >= 2 ? nachbarn : sample(rng, karte.filter((x) => x !== c), 2)).map((x) => WG(x.name, `${x.name} hat ${x.Z} Protonen und ${x.N} Neutronen. Gesucht sind ${c.Z} und ${c.N}.`));
  const z = pick(rng, [...new Set(karte.map((x) => x.Z))]);
  const zeile = karte.filter((x) => x.Z === z);
  const el = EL_NAME[zeile[0]!.name.split("-")[0]!]!;
  const stabil = rng() < 0.5;
  const n = zeile.filter((x) => (x.art === "stabil") === stabil).length;
  return {
    intro: [T(KARTE_INTRO), kartenTabelle(karte)],
    steps: [
      schritt(`Welches Nuklid hat ${c.Z} Protonen und ${c.N} Neutronen?`, [wahl(rng, c.name, falsch)], "Gehe in die Zeile der Protonenzahl und in die Spalte der Neutronenzahl.", `Zeile Z = ${c.Z}, Spalte N = ${c.N}: ${c.name}.`),
      schritt(`Wie viele ${stabil ? "stabile" : "radioaktive"} Nuklide von ${el} zeigt der Ausschnitt?`, [anz("Anzahl:", n, [{ wert: zeile.length, frage: "Zählst du alle Nuklide der Zeile mit? Achte darauf, was in jedem Feld steht." }, { wert: zeile.length - n, frage: stabil ? "Das sind die Nuklide, die zerfallen. Gefragt sind die stabilen." : "Das sind die stabilen Nuklide. Gefragt sind die, die zerfallen." }])],
        `Suche die Zeile von ${el} und lies jedes Feld: Steht dort „stabil“ oder eine Zerfallsart?`, zeile.map(zellText).join("\n")),
    ],
    context: `karte 1 ${ki} ${c.name} ${z} ${stabil}`,
  };
};
const karteS2: Werk = (rng) => {
  const ki = Math.floor(rng() * KARTEN.length);
  const karte = KARTEN[ki]!;
  const radio = karte.filter((x) => x.art !== "stabil");
  const c = pick(rng, radio);
  const teilchen = { "beta-": "ein Elektron", "beta+": "ein Positron", alpha: "einen Heliumkern", stabil: "nichts" } as const;
  const [zahlT, einheit] = c.T!.split(" ") as [string, string];
  const T0 = Number(zahlT.replace(",", "."));
  const k = pick(rng, [{ n: 2, text: "ein Viertel" }, { n: 3, text: "ein Achtel" }]);
  const t = r3(k.n * T0);
  return {
    intro: [T(KARTE_INTRO), kartenTabelle(karte)],
    steps: [
      schritt(`Welches Teilchen sendet ein Kern ${c.name} beim Zerfall aus?`, [wahl(rng, teilchen[c.art], (["beta-", "beta+", "alpha"] as Art[]).filter((a) => a !== c.art).map((a) => WG(teilchen[a], `Welches Zeichen steht im Feld von ${c.name}, und was bedeutet es?`)))],
        `Suche ${c.name} in der Karte und lies die Zerfallsart.`, `Im Feld von ${c.name} steht ${c.art === "beta-" ? "β⁻" : "β⁺"}: Der Kern sendet ${teilchen[c.art]} aus.`),
      schritt(`Nach welcher Zeit ist von den Kernen ${c.name} nur noch ${k.text} übrig?`, [zahlFeld(t, einheit, { label: "$t =$", relTolerance: 0.01, fehler: [{ wert: T0, frage: "Nach einer Halbwertszeit ist noch die Hälfte da. Wie oft muss halbiert werden?" }, { wert: r3(T0 * 2 ** k.n), frage: "Die Halbwertszeit wird nicht mit dem Nenner des Bruchs malgenommen. Wie oft halbierst du?" }] })],
        "Lies die Halbwertszeit im Feld ab. Wie oft halbierst du bis zu diesem Anteil?", `${c.name}: Halbwertszeit ${c.T}.\n${k.n} · ${deutsch(T0)} ${einheit} = ${deutsch(t)} ${einheit}`),
    ],
    context: `karte 2 ${ki} ${c.name} ${k.n}`,
  };
};
const karteS3: Werk = (rng) => {
  const ki = Math.floor(rng() * KARTEN.length);
  const karte = KARTEN[ki]!;
  const ziele = (c: Zelle) => karte.find((y) => y.Z === c.Z + (c.art === "beta-" ? 1 : -1) && y.N === c.N + (c.art === "beta-" ? -1 : 1));
  const radio = karte.filter((x) => x.art !== "stabil" && ziele(x));
  const steps = sample(rng, radio, 2).map((c) => {
    const ziel = ziele(c)!;
    const falsch = karte.filter((y) => y !== ziel && y !== c && Math.abs(y.Z - c.Z) <= 1 && Math.abs(y.N - c.N) <= 1).slice(0, 3);
    return schritt(`Ein Kern ${c.name} zerfällt. Welche Protonenzahl und Neutronenzahl hat der Tochterkern, und welches Nuklid ist er?`,
      [anz("$Z =$", ziel.Z, [{ wert: c.Z, frage: "Ändert sich beim Zerfall die Protonenzahl? Lies die Zerfallsart im Feld." }, { wert: c.Z - (ziel.Z - c.Z), frage: "In welche Richtung ändert sich die Protonenzahl bei dieser Zerfallsart?" }]),
        anz("$N =$", ziel.N, [{ wert: c.N, frage: "Ein Teilchen im Kern wandelt sich um. Was geschieht mit der Neutronenzahl?" }, { wert: c.N - (ziel.N - c.N), frage: "Wird aus einem Neutron ein Proton oder umgekehrt?" }]),
        { t: "text", parts: ["Nuklid: ", selectGap(rng, ziel.name, falsch.map((y) => ({ text: y.name, grund: "Suche die Zeile mit deiner Protonenzahl und die Spalte mit deiner Neutronenzahl." })))] }],
      `Lies im Feld von ${c.name} die Zerfallsart. Welches Teilchen im Kern wandelt sich um?`,
      `${c.name} zerfällt durch ${c.art === "beta-" ? "β⁻" : "β⁺"}-Zerfall: ${c.art === "beta-" ? "Ein Neutron wird zum Proton." : "Ein Proton wird zum Neutron."}\nZ = ${ziel.Z}, N = ${ziel.N}: ${ziel.name}`);
  });
  return { intro: [T(KARTE_INTRO), kartenTabelle(karte)], steps, context: `karte 3 ${ki} ${steps.map((s) => s.instruction.slice(9, 16)).join("|")}` };
};

const reiheS1: Werk = (rng) => {
  const steps = sample(rng, URAN_REIHE.slice(0, -1).map((_, i) => i), 2).sort((a, b) => a - b).map((i) => {
    const c = URAN_REIHE[i]!, d = URAN_REIHE[i + 1]!;
    const art = c.art as ZerfallArt;
    const { A, Z } = c.n;
    // falsche Kerne mit derselben Massenzahl wie der richtige: allein das Ablesen der Massenzahl genügt nicht
    const falsch = art === "alpha"
      ? [WG(ntex({ A: A - 4, Z: Z - 1 }), "Um wie viel sinkt Z, wenn ein Heliumkern den Kern verlässt?"), WG(ntex({ A: A - 4, Z: Z - 4 }), "Wie viele Protonen hat ein Heliumkern?"), WG(ntex({ A: A - 2, Z: Z - 2 }), "Wie viele Nukleonen hat ein Heliumkern?")]
      : [WG(ntex({ A, Z: Z - 1 }), "Beim β⁻-Zerfall wird ein Neutron zum Proton. Wird Z dann größer oder kleiner?"), WG(ntex({ A, Z: Z + 2 }), "Wie viele Protonen entstehen beim β⁻-Zerfall?"), WG(ntex({ A: A - 4, Z: Z + 1 }), "Gibt der Kern beim β⁻-Zerfall Nukleonen ab?")];
    return schritt(`In der Uran-Radium-Reihe zerfällt ${c.name} ${ntex(c.n)} durch ${art === "alpha" ? "α" : "β⁻"}-Zerfall. Welcher Kern entsteht?`, [wahl(rng, ntex(d.n), falsch)],
      art === "alpha" ? "Was trägt ein Heliumkern an Nukleonen und Ladung fort?" : "Was wird beim β⁻-Zerfall im Kern aus einem Neutron?", `${ntex(c.n)} → ${ntex(d.n)} (${d.name})`);
  });
  return { intro: [], steps, context: `reihe 1 ${steps.map((s) => s.instruction.slice(32, 50)).join("|")}` };
};
const STUECKE4 = stuecke(4);
const reiheS2: Werk = (rng) => {
  const { name, i, teil } = pick(rng, STUECKE4);
  const folge = teil.slice(0, 4).map((x) => x.art as ZerfallArt);
  const a = zerfallReihe({ start: teil[0]!.n, folge }, rng);
  const zs = teil.map((x) => x.n.Z);
  const tafel = elementTab(bereich(Math.min(...zs) - 2, Math.min(95, Math.max(...zs) + 2)));
  return { intro: [T(`Ein Stück der ${name} beginnt bei ${teil[0]!.name}.`), ...a.intro, tafel], steps: a.steps, context: `reihe 2 ${name} ${i}` };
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
      schritt("Wie viele α-Zerfälle gibt es in der Reihe?", [anz("α-Zerfälle:", na, [{ wert: r.m.A - r.t.A, frage: "Das ist die Abnahme der Massenzahl. Um wie viel sinkt sie bei einem einzigen α-Zerfall?" }, { wert: (r.m.A - r.t.A) / 2, frage: "Wie viele Nukleonen trägt ein Heliumkern fort?" }, { wert: (r.m.Z - r.t.Z) / 2, frage: "Die β⁻-Zerfälle ändern Z auch. Welche Zahl ändert sich nur durch α-Zerfälle?" }])],
        "Nur der α-Zerfall ändert die Massenzahl, jedes Mal um 4.", `(${r.m.A} − ${r.t.A}) : 4 = ${na}`),
      schritt("Wie viele β⁻-Zerfälle gibt es in der Reihe?", [anz("β⁻-Zerfälle:", nb, [{ wert: r.m.Z - r.t.Z, frage: "Die α-Zerfälle senken die Ordnungszahl schon stark. Wie viele β⁻-Zerfälle müssen sie wieder anheben?" }, { wert: na, frage: "Die Anzahl der β⁻-Zerfälle folgt aus der Ordnungszahl. Wo steht Z nach allen α-Zerfällen?" }, { wert: 2 * na, frage: "Das ist die Abnahme von Z durch die α-Zerfälle. Wie viel davon gleichen die β⁻-Zerfälle aus?" }])],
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
    return schritt(`${h.s} hat eine Halbwertszeit von ${deutsch(h.T)} ${h.ed}. Wie viel Prozent der Kerne sind nach ${deutsch(t)} ${h.ed} noch nicht zerfallen?`, [anzahl("Anteil =", p, [{ wert: Math.max(0, 100 - 50 * n), frage: "Die Kerne nehmen nicht gleichmäßig ab. Was geschieht in jeder Halbwertszeit mit dem Rest?" }, { wert: r2(100 - 100 / 2 ** n), frage: "Das ist der zerfallene Anteil. Gefragt ist der Rest." }, { wert: r2(100 / n), frage: "Du hast durch die Zahl der Halbwertszeiten geteilt. Was geschieht in jeder Halbwertszeit?" }, { wert: r2(100 / 2 ** (n + 1)), frage: "Du hast einmal zu oft halbiert. Wie viele Halbwertszeiten sind vergangen?" }, { wert: r2(100 / 2 ** (n - 1)), frage: "Hier fehlt noch eine Halbierung." }], { tolerance: 0.01 }, "%")],
      "Wie viele Halbwertszeiten sind vergangen? In jeder halbiert sich der Rest.", `Nach ${deutsch(t)} ${h.ed} ${n > 1 ? `sind ${n} Halbwertszeiten` : "ist 1 Halbwertszeit"} vergangen. Übrig ist ${ANTEIL_TEXT(n)}: ${deutsch(p)} %.`);
  });
  return { intro: [], steps, context: `hwz 1 ${steps.map((s) => s.instruction.slice(0, 40)).join("|")}` };
};
const hwzS2: Werk = (rng) => {
  const h = pick(rng, HWZ);
  const n = pick(rng, [2, 3, 4, 5]);
  const m0 = pick(rng, [8, 16, 32, 64, 80, 96, 128]); // Nanogramm
  const m = r3(m0 / 2 ** n);
  const t = r3(n * h.T);
  return {
    intro: [T(`Eine Probe enthält ${m0} ng ${h.s}. Die Halbwertszeit beträgt ${deutsch(h.T)} ${h.eh}.`)],
    steps: [
      schritt(`Wie viele Halbwertszeiten sind nach ${deutsch(t)} ${h.ed} vergangen?`, [anz("Anzahl:", n, [{ wert: t, frage: "Das ist die Zeit. Wie oft passt die Halbwertszeit hinein?" }, { wert: n + 1, frage: "Zähle noch einmal: Wie oft passt die Halbwertszeit in die Zeit?" }, { wert: n - 1, frage: "Zähle noch einmal: Wie oft passt die Halbwertszeit in die Zeit?" }])], "Teile die Zeit durch die Halbwertszeit.", `${deutsch(t)} : ${deutsch(h.T)} = ${n}`),
      schritt(`Wie viel ${h.s} ist dann noch vorhanden?`, [zahlFeld(m, "ng", { label: "$m =$", relTolerance: 0.01, fehler: [{ wert: r3(m0 / (2 * n)), frage: "Du hast durch 2 · n geteilt. In jeder Halbwertszeit halbiert sich aber der Rest. Wie oft wird halbiert?" }, { wert: r3(m0 - m0 / 2 ** n), frage: "Das ist die zerfallene Menge. Wie viel ist noch da?" }] })],
        "In jeder Halbwertszeit halbiert sich die vorhandene Menge.", `${m0} ng ${Array(n).fill(": 2").join(" ")} = ${deutsch(m)} ng`),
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
      schritt("Wie viele Halbwertszeiten sind dafür nötig?", [anz("Anzahl:", n, [{ wert: Math.round(100 / p), frage: "Das ist der Kehrwert des Anteils. Wie oft musst du 100 % halbieren?" }, { wert: n - 1, frage: "Halbiere noch weiter, bis du genau beim Anteil bist." }, { wert: n + 1, frage: "Du hast einmal zu oft halbiert." }])], "Halbiere 100 % so oft, bis du beim Anteil ankommst.", `100 % → ${[...Array(n)].map((_, i) => `${deutsch(r2(100 / 2 ** (i + 1)))} %`).join(" → ")}: ${n} Halbwertszeiten`),
      schritt("Wie lange muss das Präparat gelagert werden?", [zahlFeld(t, h.e, { label: "$t =$", relTolerance: 0.01, fehler: [{ wert: h.T, frage: "Das ist eine einzige Halbwertszeit. Wie viele brauchst du?" }] })], "Multipliziere die Anzahl mit der Halbwertszeit.", `t = ${n} · ${deutsch(h.T)} ${h.eh} = ${deutsch(t)} ${h.eh}`),
    ],
    context: `hwz 3 ${h.s} ${n}`,
  };
};

const abklingBild = (a0: number, T: number, tmax: number, step: number, ystep: number, extra: Partial<Extract<Content, { t: "coord" }>> = {}): Content =>
  ({ t: "coord", xMin: 0, xMax: tmax, xStep: step, yMin: 0, yMax: Math.ceil((a0 * 1.1) / ystep) * ystep, yStep: ystep, xLabel: "t in min", yLabel: "A in Bq", grid: true, graphs: [{ fn: `${a0}*exp(-${r3(Math.LN2 / T)}*x)`, domain: [0, tmax] }], ...extra }) as Content;
const abklingS1: Werk = (rng) => {
  const th = pick(rng, [2, 3, 4, 6, 8, 10]); // liegt immer auf einer Gitterlinie
  const a0 = pick(rng, [400, 600, 800, 1000, 1200]);
  const tmax = th * 4;
  const st = th <= 4 ? 1 : 2;
  const ys = a0 >= 1000 ? 100 : 50;
  return {
    intro: [T(`Die Kurve zeigt, wie die Aktivität eines radioaktiven Präparats abnimmt.`), abklingBild(a0, th, tmax, st, ys)],
    steps: [
      schritt("Lies die Anfangsaktivität ab.", [zahlFeld(a0, "Bq", { label: "$A_0 =$", tolerance: ys / 2 })], "Wo beginnt die Kurve bei t = 0?", `Die Kurve beginnt bei ${deutsch(a0)} Bq.`),
      schritt("Lies die Halbwertszeit ab.", [zahlFeld(th, "min", { label: "$T_{1/2} =$", tolerance: 0.5, fehler: [{ wert: 2 * th, frage: "Hier ist die Aktivität schon auf ein Viertel gesunken. Wann ist es die Hälfte?" }] })], `Wann ist die Aktivität auf die Hälfte, also ${deutsch(a0 / 2)} Bq, gesunken?`, `Bei ${th} min ist die Aktivität auf ${deutsch(a0 / 2)} Bq gesunken.`),
    ],
    context: `abkling 1 ${th} ${a0}`,
  };
};
const abklingS2: Werk = (rng) => {
  const th = pick(rng, [2, 3, 4, 6]);
  const a0 = pick(rng, [640, 800, 960, 1120, 1280, 1440, 1600]);
  const ts = [0, 1, 2, 3, 4].map((k) => k * th);
  const werte = ts.map((t) => a0 * 0.5 ** (t / th));
  const step = a0 / 16;
  const tMess = 1.5 * th;
  const aMess = r3(a0 * 0.5 ** 1.5);
  const achsen = { xMin: 0, xMax: 4 * th, xStep: 1, xLabelEvery: th === 6 ? 3 : th, yMin: 0, yMax: a0 + 2 * step, yStep: step, yLabelEvery: 4, xLabel: "t in min", yLabel: "A in Bq" };
  const punkte = [1, 2, 3].map((k) => ({ gap: "gridpoint" as const, label: `P${"₀₁₂₃"[k]}`, answer: [ts[k]!, werte[k]!] as [number, number] }));
  const tabelle = tab(["t in min", ...ts.map(String)], [["A in Bq", ...werte.map((w) => deutsch(w))]]);
  return {
    intro: [T("Die Aktivität einer Probe wurde regelmäßig gemessen."), tabelle],
    steps: [
      schritt(`Trage die Messwerte bei ${th} min, ${2 * th} min und ${3 * th} min als Punkte P₁, P₂ und P₃ ein.`,
        [{ t: "coord", ...achsen, dots: [[0, a0], [4 * th, werte[4]!]], place: punkte } as Content],
        "Suche zuerst die Zeit auf der waagerechten Achse, dann die Aktivität auf der senkrechten.", `P₁ (${th} | ${deutsch(werte[1]!)}), P₂ (${2 * th} | ${deutsch(werte[2]!)}), P₃ (${3 * th} | ${deutsch(werte[3]!)})`),
      schritt(`Zeichne die Abklingkurve durch die Messpunkte. Setze den linken Punkt auf den Anfangswert und den zweiten auf den Messwert bei ${2 * th} min.`,
        [{ t: "coord", ...achsen, dots: ts.map((t, i) => [t, werte[i]!]), draw: [{ gap: "curve", kind: "exp", achsenAsymptote: true, answer: { a: a0, b: 0.5 ** (1 / th), c: 0 }, bAt: 2 * th, fitTo: { points: ts.map((t, i) => [t, werte[i]!] as [number, number]), maxWorse: r3(a0 * 0.02) } }] } as Content],
        "Die Kurve beginnt beim ersten Messwert. Der zweite Punkt liegt genau auf einem Messpunkt.", `A bei (0 | ${deutsch(a0)}), B bei (${2 * th} | ${deutsch(werte[2]!)}).`),
      schritt(`Lies an der Kurve ab: Wie groß ist die Aktivität nach ${tMess} min?`,
        [{ t: "coord", ...achsen, graphs: [{ fn: `${a0}*exp(-${Number((Math.LN2 / th).toPrecision(6))}*x)`, domain: [0, 4 * th] }] } as Content,
          zahlFeld(aMess, "Bq", { label: "$A =$", tolerance: step * 0.3, fehler: [{ wert: (werte[1]! + werte[2]!) / 2, frage: "Die Kurve ist gekrümmt. Liegt der Wert wirklich genau in der Mitte zwischen den beiden Messwerten?" }] })],
        `Gehe bei ${tMess} min senkrecht zur Kurve und dann waagerecht zur Achse.`, `Bei ${tMess} min liest du etwa ${deutsch(aMess)} Bq ab.`),
    ],
    context: `abkling 2 ${th} ${a0}`,
  };
};
const abklingS3: Werk = (rng) => {
  const th = pick(rng, [2, 3, 4, 5, 6]);
  const n0 = pick(rng, [20, 25, 30, 40]);
  const r0 = pick(rng, [640, 800, 960, 1280]);
  const ts = [0, 1, 2, 3, 4].map((k) => k * th);
  const rauschen = ts.map((_, i) => (i === 0 ? 1 : pick(rng, [0.95, 0.97, 1, 1.03, 1.05])));
  const netto = ts.map((t, i) => Math.round(r0 * 0.5 ** (t / th) * rauschen[i]!));
  const roh = netto.map((w) => w + n0);
  const step = r0 / 16;
  const achsen = { xMin: 0, xMax: 4 * th, xStep: 1, xLabelEvery: th, yMin: 0, yMax: r0 + 2 * step, yStep: step, yLabelEvery: 4, xLabel: "t in min", yLabel: "Zählrate in min⁻¹" };
  const pts = ts.map((t, i) => [t, netto[i]!] as [number, number]);
  const fn = `${r0}*exp(-${Number((Math.LN2 / th).toPrecision(6))}*x)`;
  return {
    intro: [T(`Ein Zählrohr misst die Zählrate eines Präparats in Impulsen je Minute. Die Nullrate beträgt ${n0} Impulse pro Minute.`), tab(["t in min", ...ts.map(String)], [["Zählrate in $\\mathsf{min}^{-1}$", ...roh.map((w) => deutsch(w))]])],
    steps: [
      schritt("Berechne die Zählrate, die vom Präparat stammt, zu Beginn und bei der zweiten Messung.",
        [anz("bei 0 min:", netto[0]!, [{ wert: roh[0]!, frage: "Darin steckt noch die Nullrate. Was musst du abziehen?" }, { wert: roh[0]! + n0, frage: "Die Nullrate steckt schon im Messwert. Addieren oder abziehen?" }]),
          anz(`bei ${th} min:`, netto[1]!, [{ wert: roh[1]!, frage: "Darin steckt noch die Nullrate. Was musst du abziehen?" }, { wert: roh[1]! + n0, frage: "Die Nullrate steckt schon im Messwert. Addieren oder abziehen?" }])],
        "Welcher Teil jeder Messung stammt nicht vom Präparat?", `${deutsch(roh[0]!)} − ${n0} = ${deutsch(netto[0]!)}\n${deutsch(roh[1]!)} − ${n0} = ${deutsch(netto[1]!)}`),
      schritt("Im Diagramm stehen die Zählraten ohne Nullrate. Zeichne die passende Abklingkurve. Die Messwerte streuen etwas.",
        [{ t: "coord", ...achsen, dots: pts, draw: [{ gap: "curve", kind: "exp", achsenAsymptote: true, answer: { a: r0, b: 0.5 ** (1 / th), c: 0 }, bAt: 2 * th, fitTo: { points: pts, maxWorse: r3(r0 * 0.03) } }] } as Content],
        "Die Kurve muss nicht jeden Punkt treffen. Etwa gleich viele Punkte dürfen über und unter ihr liegen.", `Eine passende Kurve beginnt bei etwa ${deutsch(r0)} und liegt bei ${2 * th} min bei etwa ${deutsch(r0 / 4)}.`),
      schritt("Lies an der Kurve ab: Wie groß ist die Halbwertszeit?",
        [{ t: "coord", ...achsen, dots: pts, graphs: [{ fn, domain: [0, 4 * th] }] } as Content,
          zahlFeld(th, "min", { label: "$T_{1/2} =$", tolerance: Math.max(0.5, th * 0.12), fehler: [{ wert: 2 * th, frage: "Hier ist schon nur noch ein Viertel da. Wann ist es erst die Hälfte?" }] })],
        "Wann ist die Zählrate nur noch halb so groß wie am Anfang?", `Die Hälfte von ${deutsch(r0)} ist ${deutsch(r0 / 2)}. Die Kurve erreicht sie bei etwa ${th} min.`),
      schritt("Welches Modell beschreibt die Abnahme?",
        [wahl(rng, "In gleichen Zeiten sinkt die Rate um denselben Faktor.", [
          WG("In gleichen Zeiten sinkt die Rate um denselben Betrag.", "Vergleiche die Abnahme am Anfang und am Ende. Ist sie gleich groß?"),
          WG("Die Rate ist umgekehrt proportional zur Messzeit.", "Zu Beginn ist t = 0. Wäre die Rate dann ein fester Wert?"),
        ])], "Vergleiche, was in jeder Halbwertszeit mit der Zählrate geschieht.", "In jeder Halbwertszeit halbiert sich die Zählrate: Sie sinkt in gleichen Zeiten um denselben Faktor. Das ist exponentiell."),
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
  const g = rechne({
    kontext: `akt 1 ${a} ${t} ${probe.slice(0, 12)}`,
    aufgabe: `${probe} zerfallen in ${t} s insgesamt ${deutsch(a * t)} Kerne. Wie groß ist die Aktivität?`,
    gegeben: [G("N", "Zahl der Zerfälle", a * t, ""), G("t", "Zeit", t, "s")],
    gesucht: ["A", "Aktivität", "Bq"], formel: fAkt(), antwort: "Die Aktivität beträgt {wert}.", antwortsatz: false, zusammen: true,
  }, 1, rng);
  const deutung = schritt(`Was bedeutet eine Aktivität von ${a} Bq?`, [wahl(rng, `In jeder Sekunde zerfallen ${a} Kerne.`, [
    WG(`In der Probe sind noch ${a} Kerne übrig.`, "Becquerel zählt Zerfälle, nicht Kerne. Was passiert in jeder Sekunde?"),
    WG(`Nach ${a} Sekunden ist die Probe zerfallen.`, "Die Einheit Bq ist eins durch Sekunde. Was wird darin gezählt?"),
  ])], "Was zählt die Einheit Becquerel?", `1 Bq bedeutet ein Zerfall in einer Sekunde. Bei ${a} Bq zerfallen ${a} Kerne in jeder Sekunde.`);
  return { ...g, steps: [...g.steps, deutung] };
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
      "Wie viele Halbwertszeiten sind vergangen? Die Aktivität halbiert sich jedes Mal.", `Nach ${deutsch(t)} ${h.ed} ${n > 1 ? `sind ${n} Halbwertszeiten` : "ist 1 Halbwertszeit"} vergangen.\n${deutsch(a0)} Bq : ${2 ** n} = ${deutsch(a)} Bq`),
      schritt("Warum sinkt die Aktivität im gleichen Maß wie die Zahl der Kerne?", [wahl(rng, "Weniger Kerne ergeben weniger Zerfälle je Sekunde.", [
        WG("Die übrig gebliebenen Kerne werden immer langsamer.", "Kerne altern nicht. Was bedeutet es, wenn weniger Kerne da sind?"),
        WG("Jeder einzelne Kern zerfällt jetzt viel seltener.", "Ändert sich für einen einzelnen Kern die Wahrscheinlichkeit zu zerfallen?"),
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
  const art = pick(rng, ["anteil", "weiter", "naeher"] as const);
  const k = pick(rng, [20, 50, 100]);
  const rein = r3(roh - n0);
  const folge = art === "anteil"
    ? schritt(`Das Zählrohr erfasst nur jeden ${k}. Zerfall der Probe. Wie groß ist die Aktivität der Probe?`, [zahlFeld(r3(rein * k), "Bq", { label: "$A =$", relTolerance: 0.01, fehler: [{ wert: r3(rein / k), frage: "Die Probe hat mehr Zerfälle, als das Zählrohr erfasst. Musst du teilen oder malnehmen?" }, { wert: rein, frage: "Das ist nur der erfasste Teil. Wie viele Zerfälle gehören zu jedem gezählten Impuls?" }, { wert: r3(roh * k), frage: "Darin steckt noch die Nullrate. Kommt sie von der Probe?" }] })],
      "Wie viele Zerfälle gehören zu einem gezählten Impuls?", `A = ${k} · ${deutsch(rein)} Bq = ${deutsch(r3(rein * k))} Bq`)
    : schritt(`Nun wird das Zählrohr ${art === "weiter" ? "weiter von der Probe weg" : "näher an die Probe"} gestellt. Was passiert mit der Zählrate und mit der Aktivität?`, [wahl(rng, `Die Zählrate ${art === "weiter" ? "sinkt" : "steigt"}, die Aktivität bleibt gleich.`, [
      WG(`Die Zählrate und die Aktivität ${art === "weiter" ? "sinken" : "steigen"}.`, "Die Aktivität zählt die Zerfälle in der Probe. Ändert sich an der Probe etwas, wenn du das Zählrohr verschiebst?"),
      WG("Die Zählrate und die Aktivität bleiben gleich.", "Die Strahlung fliegt in alle Richtungen. Trifft bei jedem Abstand derselbe Teil das Zählrohr?"),
      WG(`Die Zählrate bleibt gleich, die Aktivität ${art === "weiter" ? "sinkt" : "steigt"}.`, "Welche der beiden Größen hängt davon ab, wo das Zählrohr steht?"),
    ])], "Welche Größe gehört zur Probe allein, und welche hängt auch vom Zählrohr ab?", `Die Aktivität gehört zur Probe und bleibt gleich. ${art === "weiter" ? "Weiter weg trifft ein kleinerer" : "Näher dran trifft ein größerer"} Teil der Strahlung das Zählrohr, deshalb ${art === "weiter" ? "sinkt" : "steigt"} die Zählrate.`);
  return {
    intro: [T(`Ein Zählrohr zählt vor einer Probe in ${t} s ${deutsch(N)} Impulse. Ohne Probe zählt es ${deutsch(n0)} Impulse pro Sekunde.`)],
    steps: [
      schritt("Wie groß ist die gemessene Zählrate in Impulsen pro Sekunde?", [anz("Zählrate in Impulsen pro Sekunde:", roh, [{ wert: N, frage: "Das sind alle Impulse. Wie viele davon kommen in einer Sekunde?" }, { wert: r3(t / N), frage: "Welche Zahl teilst du durch welche? Gesucht sind Impulse je Sekunde." }])], "Impulse geteilt durch Zeit.", `${deutsch(N)} : ${t} = ${deutsch(roh)} Impulse pro Sekunde`),
      schritt("Welche Zählrate stammt von der Probe?", [anz("Zählrate in Impulsen pro Sekunde:", r3(roh - n0), [{ wert: r3(roh + n0), frage: "Die Nullrate steckt schon in der Messung. Musst du sie addieren oder abziehen?" }, { wert: roh, frage: "Darin steckt noch die Nullrate." }])], "Ziehe die Nullrate ab.", `${deutsch(roh)} − ${deutsch(n0)} = ${deutsch(r3(roh - n0))} Impulse pro Sekunde`),
      folge,
    ],
    context: `akt 3 ${n0} ${t} ${netto} ${art}${art === "anteil" ? ` ${k}` : ""}`,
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
  const t = f.n * a.T; // nicht runden: 5 · 24 100 = 120 500
  const einheit = a.e === "Tage" ? "d" : "a";
  return {
    intro: [T(`${a.s} hat eine Halbwertszeit von ${deutsch(a.T)} ${a.ed}. Wie lange muss ein Abfall mit ${a.s} lagern, bis nur noch ${f.text} der Kerne übrig ist?`)],
    steps: [
      schritt("Wie viele Halbwertszeiten sind dafür nötig?", [anz("Anzahl:", f.n, [{ wert: 2 ** f.n, frage: "Das ist der Nenner des Bruchs. Wie oft musst du halbieren, um dorthin zu kommen?" }, { wert: f.n - 1, frage: "Halbiere noch einmal nach: Bist du schon beim gesuchten Anteil?" }, { wert: f.n + 1, frage: "Du hast einmal zu oft halbiert." }])],
        "Halbiere so lange, bis du beim gesuchten Anteil bist.", `${f.n}-mal halbieren ergibt 1/${2 ** f.n}.`),
      schritt("Wie lange dauert das?", [zahlFeld(t, einheit, { label: "$t =$", relTolerance: 0.001, fehler: [{ wert: a.T, frage: "Das ist eine einzige Halbwertszeit. Wie viele brauchst du?" }, { wert: (f.n - 1) * a.T, frage: "Eine Halbwertszeit fehlt noch." }, { wert: a.T * 2 ** f.n, frage: "Nimm die Zahl der Halbwertszeiten, nicht den Nenner des Bruchs." }] })], "Multipliziere die Anzahl mit der Halbwertszeit.", `${f.n} · ${deutsch(a.T)} ${a.e} = ${deutsch(t)} ${a.e}`),
    ],
    context: `abfall 1 ${a.s} ${f.n}`,
  };
};
const ABFALL_POOL2: Frage[] = [
  { frage: "Gleich viele Kerne von Iod-131 (8 Tage) und Caesium-137 (30 Jahre) liegen vor. Welches Präparat hat heute die größere Aktivität?", richtig: "Iod-131", falsch: [WG("Caesium-137", "Je kürzer die Halbwertszeit, desto mehr Kerne zerfallen in jeder Sekunde. Welches zerfällt schneller?"), WG("beide gleich", "Die Halbwertszeiten sind sehr verschieden. Zerfallen dann gleich viele Kerne je Sekunde?")], hint: "Was sagt die Halbwertszeit darüber, wie viele Kerne in jeder Sekunde zerfallen?", erklaerung: "Iod-131 zerfällt viel schneller. Bei gleich vielen Kernen ist seine Aktivität viel größer, dafür ist es nach wenigen Monaten fast verschwunden." },
  { frage: "Plutonium-239 hat eine Halbwertszeit von 24 100 Jahren. Warum reicht es nicht, ein Lager dafür 500 Jahre lang zu sichern?", richtig: "Dann ist noch fast alles davon da.", falsch: [WG("Dann ist erst die Hälfte davon da.", "Die Hälfte ist nach einer Halbwertszeit übrig. Ist nach 500 Jahren schon eine vergangen?"), WG("Danach zerfällt es viel schneller.", "Ändert sich die Halbwertszeit mit dem Alter des Abfalls?")], hint: "Vergleiche 500 Jahre mit der Halbwertszeit.", erklaerung: "500 Jahre sind nur ein kleiner Teil einer Halbwertszeit. Fast alle Plutoniumkerne sind dann noch vorhanden." },
  { frage: "Warum ist ein Nuklid mit sehr kurzer Halbwertszeit kurz nach der Entstehung besonders gefährlich?", richtig: "Seine Aktivität ist sehr groß.", falsch: [WG("Jeder Zerfall liefert viel mehr Energie.", "Die Halbwertszeit sagt nichts über die Energie je Zerfall. Was sagt sie über die Zerfälle je Sekunde?"), WG("Es bleiben besonders viele Kerne übrig.", "Eine kurze Halbwertszeit heißt, dass es schnell zerfällt. Was bedeutet das für die Aktivität?")], hint: "Viele Zerfälle in kurzer Zeit bedeuten …?", erklaerung: "Eine kurze Halbwertszeit heißt viele Zerfälle je Sekunde. Am Anfang ist die Aktivität deshalb sehr groß." },
  { frage: "Nach wie vielen Jahren ist Strontium-90 (29 Jahre) auf ein Viertel abgeklungen?", richtig: "nach 58 Jahren", falsch: [WG("nach 116 Jahren", "Ein Viertel ist nach zwei Halbwertszeiten erreicht. Wie viele Jahre sind das?"), WG("nach 87 Jahren", "Nach drei Halbwertszeiten ist es ein Achtel. Wann ist es ein Viertel?")], hint: "Wie oft muss man halbieren, bis ein Viertel übrig ist?", erklaerung: "Ein Viertel ist nach 2 Halbwertszeiten erreicht: 2 · 29 Jahre = 58 Jahre." },
  { frage: "Ein Abfall enthält gleich viele Kerne von Cobalt-60 (5,3 Jahre) und Americium-241 (432 Jahre). Welches Nuklid bestimmt die Strahlung in 100 Jahren?", richtig: "Americium-241", falsch: [WG("Cobalt-60", "Nach 100 Jahren sind fast 19 Halbwertszeiten von Cobalt-60 vergangen. Wie viel ist dann noch da?"), WG("beide gleich", "Die Halbwertszeiten sind sehr verschieden. Ist nach 100 Jahren von beiden gleich viel übrig?")], hint: "Wie viele Halbwertszeiten sind nach 100 Jahren jeweils vergangen?", erklaerung: "Cobalt-60 ist nach 100 Jahren fast vollständig zerfallen. Americium-241 hat kaum ein Viertel seiner Halbwertszeit hinter sich und bestimmt die Strahlung." },
  { frage: "Ein Abfall mit Iod-131 (Halbwertszeit 8 Tage) lagert 80 Tage. Was gilt dann?", richtig: "Es ist fast nichts mehr davon da.", falsch: [WG("Es ist noch ein Zehntel davon da.", "In jeder Halbwertszeit halbiert sich der Rest. Wie oft wird in 80 Tagen halbiert?"), WG("Es ist noch die Hälfte davon da.", "Die Hälfte ist nach 8 Tagen übrig. Wie viele Halbwertszeiten sind in 80 Tagen vergangen?")], hint: "Wie viele Halbwertszeiten passen in 80 Tage?", erklaerung: "80 Tage sind 10 Halbwertszeiten. Es bleibt nur etwa ein Tausendstel übrig." },
  { frage: "Zwei Lager enthalten gleich viele radioaktive Kerne: eines ein Nuklid mit 2 Jahren Halbwertszeit, das andere eines mit 200 Jahren. Welches muss länger gesichert werden?", richtig: "das mit 200 Jahren Halbwertszeit", falsch: [WG("das mit 2 Jahren Halbwertszeit", "Dieses Nuklid strahlt am Anfang stärker. Wie lange bleibt von ihm viel übrig?"), WG("beide gleich lang", "Die Kerne zerfallen verschieden schnell. Wann ist von jedem Nuklid nur noch wenig da?")], hint: "Wann ist von jedem der beiden Nuklide nur noch ein Achtel übrig?", erklaerung: "Mit 2 Jahren Halbwertszeit ist nach wenigen Jahrzehnten kaum noch etwas da, mit 200 Jahren erst nach vielen Jahrhunderten." },
];
const abfallS2 = pool2(ABFALL_POOL2);
const ABFALL_KURZ = [{ s: "Caesium-137", T: 30 }, { s: "Strontium-90", T: 29 }, { s: "Cobalt-60", T: 5.3 }] as const;
const ABFALL_LANG = [{ s: "Plutonium-239", T: 24100 }, { s: "Technetium-99", T: 211000 }] as const;
const abfallS3: Werk = (rng) => {
  const kurz = pick(rng, ABFALL_KURZ);
  const lang = pick(rng, ABFALL_LANG);
  const n = pick(rng, [4, 5, 6, 7, 10]);
  const rest = pick(rng, [1, 2, 3, 5]);
  const n0 = rest * 2 ** n;
  const t = r3(n * kurz.T);
  return {
    intro: [T(`Ein Abfall enthält ${deutsch(n0)} Millionen Kerne ${kurz.s} (Halbwertszeit ${deutsch(kurz.T)} Jahre) und ebenso viele Kerne ${lang.s} (Halbwertszeit ${deutsch(lang.T)} Jahre). Er soll ${deutsch(t)} Jahre lang gelagert werden.`)],
    steps: [
      schritt(`Wie viele Halbwertszeiten von ${kurz.s} sind dann vergangen?`, [anz("Anzahl:", n, [{ wert: t, frage: "Das ist die Lagerzeit in Jahren. Wie oft passt die Halbwertszeit hinein?" }, { wert: n - 1, frage: "Zähle noch einmal: Wie oft passt die Halbwertszeit in die Lagerzeit?" }, { wert: n + 1, frage: "Zähle noch einmal: Wie oft passt die Halbwertszeit in die Lagerzeit?" }])],
        "Teile die Lagerzeit durch die Halbwertszeit.", `${deutsch(t)} : ${deutsch(kurz.T)} = ${n}`),
      schritt(`Wie viele Kerne ${kurz.s} sind dann noch übrig?`, [anzahl("Kerne in Millionen:", rest, [{ wert: r3(n0 / (2 * n)), frage: "Du hast durch 2 · n geteilt. Was geschieht in jeder Halbwertszeit mit dem Rest?" }, { wert: n0 - rest, frage: "Das sind die zerfallenen Kerne. Wie viele sind noch da?" }, { wert: rest * 2, frage: "Hier fehlt noch eine Halbierung." }])],
        "Halbiere die Zahl der Kerne für jede Halbwertszeit einmal.", `${deutsch(n0)} Millionen : ${2 ** n} = ${rest} Millionen`),
      schritt("Jemand sagt: „Danach kann man das Lager öffnen.“ Welche Antwort lässt sich mit den Halbwertszeiten begründen?", [wahl(rng, `Nein, von ${lang.s} ist noch fast alles da.`, [
        WG(`Ja, von ${kurz.s} ist nur noch wenig übrig.`, "Im Abfall steckt noch ein zweites Nuklid. Gilt das für dieses auch?"),
        WG(`Ja, von ${lang.s} ist dann ebenso wenig übrig.`, "Vergleiche die beiden Halbwertszeiten. Zerfallen beide Nuklide gleich schnell?"),
        WG(`Nein, von ${kurz.s} ist noch fast alles da.`, "Schau auf dein Ergebnis: Wie viele dieser Kerne sind noch übrig?"),
      ])], "Prüfe beide Nuklide einzeln: Wie viele Halbwertszeiten sind jeweils vergangen?", `${deutsch(t)} Jahre sind für ${lang.s} viel weniger als eine Halbwertszeit. Fast alle diese Kerne sind noch da, das Lager muss verschlossen bleiben.`),
    ],
    context: `abfall 3 ${kurz.s} ${lang.s} ${n} ${rest}`,
  };
};

// ---------------------------------------------------------------------------
// 3.5 Strahlenschäden und Strahlenschutz

const DOSIS_PAARE = [
  { links: "Energiedosis", rechts: "Gray (Gy)" }, { links: "Äquivalentdosis", rechts: "Sievert (Sv)" }, { links: "Aktivität", rechts: "Becquerel (Bq)" },
  { links: "absorbierte Energie", rechts: "Joule (J)" }, { links: "Halbwertszeit", rechts: "Sekunde, Tag oder Jahr" },
  { links: "Dosisleistung", rechts: "Mikrosievert pro Stunde" }, { links: "Bewertungsfaktor", rechts: "ohne Einheit" }, { links: "Zählrate", rechts: "Impulse pro Minute" },
  { links: "Masse des Gewebes", rechts: "Kilogramm (kg)" }, { links: "Reichweite", rechts: "Zentimeter oder Meter" },
];
/** Energiedosis und Äquivalentdosis sind immer dabei */
const dosisBegrS1: Werk = (rng) => {
  const paare = shuffled(rng, [...DOSIS_PAARE.slice(0, 2), ...sample(rng, DOSIS_PAARE.slice(2), 2)]);
  return {
    intro: [T("Ordne jeder Größe ihre Einheit zu.")],
    steps: [schritt("Ordne jede Karte links der passenden Karte rechts zu.", [zuordnen(rng, paare)], "Welche Größe berücksichtigt die Art der Strahlung? Welche Einheit steckt hinter Energie je Masse?", `${paare.map((p) => `${p.links}: ${p.rechts}`).join("\n")}\n$1\\,\\mathsf{Gy} = 1\\,\\mathsf{J/kg}$. Die Äquivalentdosis in Sv berücksichtigt die Art der Strahlung.`)],
    context: `dosisbegr 1 ${paare.map((p) => p.links).join("|")}`,
  };
};
const DOSIS_POOL2: Frage[] = [
  { frage: "Was gibt die Energiedosis an?", richtig: "die absorbierte Energie je Kilogramm", falsch: [WG("die Zahl der Zerfälle je Sekunde", "Das ist die Aktivität. Was misst die Energiedosis?"), WG("die gesamte Energie des Präparats", "Die Dosis bezieht sich auf den bestrahlten Körper. Was wird je Kilogramm gemessen?")], hint: "Worauf bezieht sich die Dosis: auf die Quelle oder auf den bestrahlten Körper?", erklaerung: "Die Energiedosis ist die vom Körper aufgenommene Energie je Kilogramm: $1\\,\\mathsf{Gy} = 1\\,\\mathsf{J/kg}$." },
  { frage: "Warum braucht man neben der Energiedosis noch die Äquivalentdosis?", richtig: "Strahlungsarten schädigen verschieden stark.", falsch: [WG("Die Energiedosis gilt nur für γ-Strahlung.", "Die Energiedosis gibt es für jede Strahlung. Was berücksichtigt sie nicht?"), WG("α-Strahlung überträgt immer mehr Energie.", "Zwei Strahlungen können gleich viel Energie abgeben. Was ist trotzdem verschieden?")], hint: "Was kann bei α und γ verschieden sein, obwohl die aufgenommene Energie gleich ist?", erklaerung: "α-Strahlung schädigt bei gleicher absorbierter Energie etwa 20-mal stärker als γ-Strahlung. Die Äquivalentdosis berücksichtigt das mit dem Bewertungsfaktor." },
  { frage: "Was bedeutet der Bewertungsfaktor 20 für α-Strahlung?", richtig: "Bei gleicher Energiedosis schädigt sie 20-mal stärker.", falsch: [WG("Sie überträgt 20-mal mehr Energie als γ-Strahlung.", "Der Faktor bezieht sich auf die Wirkung bei gleicher Energie. Was ist 20-mal größer?"), WG("Sie reicht in Luft 20-mal so weit wie γ-Strahlung.", "α-Strahlung hat eine kleine Reichweite. Was ist 20-mal größer?")], hint: "H = w · D", erklaerung: "Bei gleicher Energiedosis ist die biologische Wirkung von α-Strahlung 20-mal so groß wie die von γ-Strahlung." },
  { frage: "1 Gy γ-Strahlung und 1 Gy α-Strahlung treffen ein Gewebe. Welche Äquivalentdosis ist größer?", richtig: "die der α-Strahlung", falsch: [WG("die der γ-Strahlung", "γ hat den Bewertungsfaktor 1, α den Faktor 20. Welche Äquivalentdosis ist größer?"), WG("beide gleich", "Die Energiedosis ist gleich, aber die Bewertungsfaktoren nicht. Sind die Äquivalentdosen dann gleich?")], hint: "Wie hängt die Äquivalentdosis von der Strahlungsart ab?", erklaerung: "γ: H = 1 · 1 Gy = 1 Sv. α: H = 20 · 1 Gy = 20 Sv. Die α-Strahlung hat die 20-fache Äquivalentdosis." },
  { frage: "Was unterscheidet die Aktivität von der Dosis?", richtig: "Aktivität: Quelle, Dosis: bestrahlter Körper", falsch: [WG("Beide sind dasselbe.", "Die Einheiten Bq und Gy sind verschieden. Was beschreibt jede Größe?"), WG("Dosis: Quelle, Aktivität: bestrahlter Körper", "Die Aktivität zählt Zerfälle in der Quelle. Was beschreibt dann die Dosis?")], hint: "Was wird mit jeder der beiden Größen beschrieben: was das Präparat tut oder was beim Menschen ankommt?", erklaerung: "Die Aktivität zählt die Zerfälle in der Quelle. Die Dosis gibt an, wie viel Energie ein bestrahlter Körper aufnimmt." },
  { frage: "Ein Kind (20 kg) und ein Erwachsener (80 kg) nehmen mit dem ganzen Körper gleich viel Strahlungsenergie auf. Wer erhält die größere Energiedosis?", richtig: "das Kind", falsch: [WG("der Erwachsene", "Die Dosis ist Energie je Kilogramm. Auf wie viele Kilogramm verteilt sich die Energie?"), WG("beide die gleiche", "Die Energie ist gleich. Ist auch die Energie je Kilogramm gleich?")], hint: "Was geschieht mit derselben Energie, wenn sie sich auf mehr Kilogramm verteilt?", erklaerung: "$D = \\frac{E}{m}$: Bei gleicher Energie ist die Dosis bei kleinerer Masse größer." },
  { frage: "Was bedeutet eine Dosisleistung von 2 Mikrosievert pro Stunde?", richtig: "So viel Dosis kommt in jeder Stunde hinzu.", falsch: [WG("So groß ist die Dosis, egal wie lange man bleibt.", "Achte auf „pro Stunde“. Was passiert, wenn du zwei Stunden bleibst?"), WG("So viele Kerne zerfallen in jeder Stunde.", "Zerfälle zählt die Aktivität. Welche Einheit steht hier?")], hint: "Was bedeutet „pro Stunde“ bei einer Geschwindigkeit?", erklaerung: "Die Dosisleistung sagt, wie schnell die Dosis wächst: in jeder Stunde um 2 Mikrosievert." },
];
const dosisBegrS2 = pool2(DOSIS_POOL2);
const DOSIS_POOL3: Frage[] = [
  { frage: "Warum kann man aus einer Äquivalentdosis nicht sicher vorhersagen, ob ein bestimmter Mensch erkrankt?", richtig: "Schäden treten zufällig auf.", falsch: [WG("Die Äquivalentdosis ist immer falsch gemessen.", "Die Messung kann genau sein. Was lässt sich trotzdem nicht vorhersagen?"), WG("Strahlung wirkt bei jedem Menschen gleich.", "Menschen reagieren verschieden, und Schäden entstehen zufällig. Was folgt daraus?")], hint: "Wird jede bestrahlte Zelle geschädigt?", erklaerung: "Bei kleinen Dosen treten Schäden zufällig auf. Die Dosis gibt nur ein Risiko an, keine sichere Vorhersage für einen einzelnen Menschen." },
  { frage: "Wofür steht ein Bewertungsfaktor von etwa 10 für Neutronen?", richtig: "Neutronen schädigen mehr als γ und weniger als α.", falsch: [WG("Neutronen schädigen Gewebe nicht, auch bei großer Dosis.", "Dann wäre der Faktor 0. Was bedeutet ein Faktor zwischen 1 und 20?"), WG("Neutronen schädigen am stärksten von allen Arten.", "α hat den Faktor 20. Wo liegen Neutronen mit 10?")], hint: "Vergleiche mit γ (1) und α (20).", erklaerung: "Der Faktor 10 liegt zwischen 1 (γ) und 20 (α). Neutronen schädigen stärker als γ, aber schwächer als α." },
  { frage: "Warum ist ein α-Strahler im Körper viel gefährlicher als außerhalb?", richtig: "Er trifft dort direkt Zellen.", falsch: [WG("Im Körper wird er zum γ-Strahler.", "Die Strahlungsart ändert sich nicht. Warum ist sie im Körper gefährlich?"), WG("Außerhalb hat er keine Aktivität.", "Die Aktivität ist überall gleich. Was stoppt die α-Strahlung außerhalb?")], hint: "Wie weit kommt α-Strahlung, und was liegt zwischen der Quelle und den lebenden Zellen?", erklaerung: "Außen stoppt die tote oberste Hautschicht die α-Strahlung. Im Körper trifft sie lebende Zellen und schädigt sie mit dem Faktor 20." },
  { frage: "Lukas sagt: „Unter 1 mSv ist Strahlung völlig ungefährlich.“ Was stimmt?", richtig: "Auch kleine Dosen bergen Risiko.", falsch: [WG("Lukas hat recht, das ist sicher.", "Es gibt keine Dosis, unter der sicher nichts geschieht. Was gilt für kleine Dosen?"), WG("Schon 1 mSv ist tödlich.", "Wir bekommen jedes Jahr etwa 2 mSv aus der Natur. Kann 1 mSv dann tödlich sein?")], hint: "Wie viel Strahlung bekommt jeder Mensch jedes Jahr aus der Natur?", erklaerung: "Auch kleine Dosen haben ein sehr kleines Risiko. Wir bekommen jedes Jahr etwa 2 mSv aus der Natur, das Risiko ist klein, aber nicht null." },
  { frage: "Warum gibt es Grenzwerte für die Strahlenbelastung beruflich strahlenexponierter Menschen?", richtig: "Damit das Risiko klein bleibt.", falsch: [WG("Weil unter dem Grenzwert sicher nichts passiert.", "Auch unter dem Grenzwert ist das Risiko nicht null. Wozu dient der Grenzwert dann?"), WG("Weil über dem Grenzwert sicher Krebs entsteht.", "Auch über dem Grenzwert erkrankt nicht jeder. Wozu dient der Grenzwert?")], hint: "Ein Grenzwert ist eine Abmachung, wie viel Risiko man in Kauf nimmt.", erklaerung: "Grenzwerte begrenzen das zusätzliche Risiko auf ein kleines, gesellschaftlich festgelegtes Maß. Sie sind keine scharfe Grenze zwischen sicher und gefährlich." },
  { frage: "Warum hängt die Wirkung einer Dosis auch davon ab, welches Organ getroffen wird?", richtig: "Organe sind verschieden empfindlich.", falsch: [WG("Weil Organe verschieden schwer sind.", "Die Dosis bezieht sich schon auf die Masse. Was ist zwischen Organen noch verschieden?"), WG("Weil Strahlung nur Knochen trifft.", "Strahlung trifft jedes Gewebe auf ihrem Weg. Warum wirkt sie verschieden?")], hint: "Die Dosis ist schon auf die Masse bezogen. Was kann zwischen zwei Organen trotzdem verschieden sein?", erklaerung: "Organe mit vielen sich teilenden Zellen, etwa das Knochenmark, sind empfindlicher als andere. Deshalb zählt auch, welches Organ getroffen wird." },
  { frage: "Eine Person erhält 2 mSv bei einer einzigen Untersuchung, eine andere 2 mSv verteilt über ein Jahr. Was gilt für die Äquivalentdosis?", richtig: "Sie ist bei beiden gleich groß.", falsch: [WG("Auf einmal ist sie größer.", "Die Dosis zählt alles zusammen, was ankommt. Spielt die Dauer dabei eine Rolle?"), WG("Über ein Jahr ist sie größer.", "Ein Jahr ist länger. Ist deshalb insgesamt mehr Energie angekommen?")], hint: "Zählt die Äquivalentdosis, wie schnell etwas ankommt, oder wie viel insgesamt?", erklaerung: "Beide haben 2 mSv erhalten. Wie schnell das geschah, beschreibt die Dosisleistung." },
];
const dosisBegrS3 = pool2(DOSIS_POOL3);
const fD = () => F("D = E / m", "E/m", ["D", "E", "m"], [
  { gleichung: "D = E · m", grund: "Dieselbe Energie verteilt sich in einem schwereren Körper auf mehr Kilogramm. Passt das, wenn m im Zähler steht?" },
  { gleichung: "D = m / E", grund: "Mehr absorbierte Energie bedeutet eine größere Dosis. Passt das, wenn E im Nenner steht?" },
], undefined, "Die Energiedosis ist die Energie je Kilogramm.");
const dosisS1: Werk = (rng) => {
  const m = pick(rng, [0.5, 2, 5, 20, 50, 70]);
  const d = pick(rng, [0.001, 0.002, 0.005, 0.01, 0.02]);
  const e = r3(d * m);
  const g = rechne({
    kontext: `dosis 1 ${m} ${d}`,
    aufgabe: `Ein Gewebe mit der Masse ${deutsch(m)} kg nimmt durch Strahlung die Energie ${deutsch(e * 1000)} mJ auf. Wie groß ist die Energiedosis?`,
    gegeben: [G("E", "absorbierte Energie", r3(e * 1000), "mJ"), G("m", "Masse", m, "kg")],
    gesucht: ["D", "Energiedosis", "mGy", { units: ["Gy", "mGy", "J/kg"] }], formel: fD(), antwort: "Die Energiedosis beträgt {wert}.", antwortsatz: false, zusammen: true,
  }, 1, rng);
  const mgy = r3(d * 1000);
  const deutung = schritt(`Was bedeutet eine Energiedosis von ${deutsch(mgy)} mGy?`, [wahl(rng, `Jedes Kilogramm Gewebe nimmt ${deutsch(mgy)} mJ auf.`, [
    WG(`Jedes Gramm Gewebe nimmt ${deutsch(mgy)} mJ auf.`, "Worauf bezieht sich die Einheit Gray: auf ein Gramm oder ein Kilogramm?"),
    WG(`Je Sekunde nimmt das Gewebe ${deutsch(mgy)} mJ auf.`, "Kommt in der Einheit Gray eine Zeit vor?"),
  ])], "Was steckt hinter der Einheit Gray?", `$1\\,\\mathsf{Gy} = 1\\,\\mathsf{J/kg}$. ${deutsch(mgy)} mGy bedeuten: Jedes Kilogramm nimmt ${deutsch(mgy)} mJ auf.`);
  return { ...g, steps: [...g.steps, deutung] };
};
const W_FAKTOR = { "α-Strahlung": 20, "β⁻-Strahlung": 1, "γ-Strahlung": 1, "Neutronenstrahlung": 10 } as const;
const dosisS2: Werk = (rng) => {
  const art = pick(rng, ["α-Strahlung", "Neutronenstrahlung"] as const);
  const w = W_FAKTOR[art];
  const andere = w === 20 ? 10 : 20;
  const d = pick(rng, [0.1, 0.2, 0.5, 1, 2, 5]);
  const h = r3(w * d);
  const rueck = pick(rng, [false, true]);
  const faktoren = "Bewertungsfaktoren: α 20, Neutronen 10, β⁻ und γ 1.";
  return {
    intro: [T(rueck ? `Ein Gewebe erhält durch ${art} eine Äquivalentdosis von ${deutsch(h)} mSv. ${faktoren}` : `Ein Gewebe erhält durch ${art} eine Energiedosis von ${deutsch(d)} mGy. ${faktoren}`)],
    steps: [rueck
      ? schritt("Wie groß ist die Energiedosis?", [zahlFeld(d, "mGy", { label: "$D =$", relTolerance: 0.01, units: ["mGy", "Gy", "µGy"], fehler: [{ wert: h, frage: `Hast du den Bewertungsfaktor für ${art} berücksichtigt?` }, { wert: r3(h * w), frage: "Die Energiedosis ist hier kleiner als die Zahl vor der Einheit Sievert. Musst du malnehmen oder teilen?" }, { wert: r3(h / andere), frage: `Der Faktor ${andere} gehört zu einer anderen Strahlung. Welcher gilt für ${art}?` }] })],
        "Stelle H = w · D nach D um.", `D = H : w = ${deutsch(h)} mSv : ${w} = ${deutsch(d)} mGy`)
      : schritt("Wie groß ist die Äquivalentdosis?", [zahlFeld(h, "mSv", { label: "$H =$", relTolerance: 0.01, units: ["mSv", "Sv", "µSv"], fehler: [{ wert: d, frage: `Hast du den Bewertungsfaktor für ${art} berücksichtigt?` }, { wert: r3(d / w), frage: "Mit dem Bewertungsfaktor wird multipliziert, nicht geteilt." }, { wert: r3(w + d), frage: "Faktor und Dosis werden nicht addiert. Wie verknüpft die Formel sie?" }, { wert: r3(andere * d), frage: `Der Faktor ${andere} gehört zu einer anderen Strahlung. Welcher gilt für ${art}?` }] })],
        "H = w · D", `H = ${w} · ${deutsch(d)} mGy = ${deutsch(h)} mSv`)],
    context: `dosis 2 ${art} ${d}${rueck ? " rueck" : ""}`,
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
      schritt("Wie groß ist die Äquivalentdosis der α-Strahlung?", [zahlFeld(r3(da * 20), "mSv", { label: "$H_\\alpha =$", relTolerance: 0.01, fehler: [{ wert: da, frage: "Für α-Strahlung gilt der Bewertungsfaktor 20. Hast du ihn verwendet?" }, { wert: r3(da / 20), frage: "Mit dem Faktor wird multipliziert, nicht geteilt." }] })], "H = w · D", `H_α = 20 · ${deutsch(da)} mGy = ${deutsch(r3(da * 20))} mSv`),
      schritt("Wie groß ist die gesamte Äquivalentdosis?", [zahlFeld(h, "mSv", { label: "$H =$", relTolerance: 0.01, fehler: [{ wert: r3(dg + da + db), frage: "Du hast die Energiedosen addiert. Jede Strahlung muss zuerst mit ihrem Faktor bewertet werden." }, { wert: r3(da * 20), frage: "Das ist nur der Beitrag der α-Strahlung. Welche Strahlungen treffen das Gewebe noch?" }, { wert: r3(20 * (dg + da + db)), frage: "Der Faktor 20 gilt nur für α-Strahlung. Welche Faktoren haben γ und β⁻?" }] })],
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
const BELAST_LISTE = [["Röntgenaufnahme eines Zahns", "0,01"], ["Flug von Frankfurt nach New York", "0,05"], ["kosmische Strahlung in einem Jahr", "0,3"], ["Radon in einem Jahr", "1,1"], ["Computertomographie des Bauchs", "10"]] as const;
const BELAST_NACH: Frage[] = [
  { frage: "Welche Quelle bestrahlt jeden Menschen ständig von innen?", richtig: "Kalium-40 im Körper", falsch: [WG("Röntgengeräte in der Klinik", "Ein Röntgengerät wirkt nur während der Aufnahme. Was steckt dauerhaft in deinem Körper?"), WG("die Strahlung aus dem Weltall", "Sie kommt von außen. Was steckt dauerhaft in deinem Körper?")], hint: "Was nimmst du jeden Tag mit dem Essen auf?", erklaerung: "Mit der Nahrung gelangt Kalium in den Körper. Ein kleiner Teil davon ist das radioaktive Kalium-40." },
  { frage: "Warum bekommt eine Pilotin mehr Strahlung als jemand am Boden?", richtig: "Oben ist kosmische Strahlung stärker.", falsch: [WG("Im Flugzeug gibt es viel mehr Radon.", "Radon kommt aus dem Boden. Was ist in großer Höhe stärker?"), WG("Flugzeuge sind radioaktiv.", "Flugzeuge strahlen nicht. Woher kommt die zusätzliche Strahlung?")], hint: "Was liegt zwischen dem Weltall und dir, und wie viel davon ist in 10 km Höhe noch über dir?", erklaerung: "In 10 km Höhe schirmt viel weniger Luft die kosmische Strahlung ab. Die Dosis ist dort deutlich höher." },
  { frage: "Alle natürlichen Quellen zusammen bringen etwa 2 mSv im Jahr. Wie vielen Jahren entspricht eine Computertomographie mit 10 mSv?", richtig: "etwa 5 Jahren", falsch: [WG("etwa 1 Jahr", "Vergleiche die beiden Dosen: Wie oft passt die eine in die andere?"), WG("etwa 20 Jahren", "Vergleiche die beiden Dosen: Wie oft passt die eine in die andere?")], hint: "Wie oft passt die Jahresdosis in die Dosis der Untersuchung?", erklaerung: "10 mSv : 2 mSv = 5. Eine CT entspricht etwa fünf Jahren natürlicher Strahlung." },
  { frage: "Woher kommt der größte Teil der zivilisatorischen Strahlenbelastung in Deutschland?", richtig: "aus der Medizin", falsch: [WG("aus Kernkraftwerken", "Kernkraftwerke tragen im Normalbetrieb kaum bei. Welche Anwendung bringt viel mehr?"), WG("aus Handystrahlung", "Handys senden keine ionisierende Strahlung. Woher kommt die zivilisatorische Dosis?")], hint: "Welche Untersuchungen nutzen Röntgenstrahlung?", erklaerung: "Röntgenaufnahmen und vor allem CT-Untersuchungen machen den größten Teil der zivilisatorischen Strahlenbelastung aus." },
  { frage: "Warum ist die Radonbelastung nicht überall gleich?", richtig: "Sie hängt vom Boden ab.", falsch: [WG("Radon gibt es nur in Städten.", "Radon kommt aus dem Boden. Wovon hängt ab, wie viel in ein Haus gelangt?"), WG("Radon kommt aus dem Weltall.", "Radon ist ein Gas aus dem Boden. Wovon hängt die Menge ab?")], hint: "Woraus kommt Radon, und ist das überall gleich?", erklaerung: "Radon entsteht im Gestein. Je nach Boden, Keller und Lüftung gelangt unterschiedlich viel in die Häuser." },
];
const belastS2: Werk = (rng) => {
  const idx = sample(rng, BELAST_LISTE.map((_, i) => i), 4).sort((a, b) => a - b);
  const teil = idx.map((i) => BELAST_LISTE[i]!);
  const extra = fragen(BELAST_NACH, rng, 1);
  return {
    intro: [T("Ordne die Strahlenbelastungen nach ihrer Größe.")],
    steps: [
      schritt("Bringe die Karten in die richtige Reihenfolge.", [ordnen(rng, teil.map(([n]) => n), "von der kleinsten zur größten Dosis")], "Überlege: Welche Belastung dauert kurz und trifft nur eine Stelle? Welche wirkt das ganze Jahr oder auf den ganzen Körper?",
        `${teil.map(([n, w], i) => `${i + 1}. ${n}: etwa ${w} mSv`).join("\n")}\nEine Zahnaufnahme ist sehr wenig, eine CT bringt viel mehr als ein ganzes Jahr natürlicher Strahlung.`),
      ...extra.steps,
    ],
    context: `belast 2 ${idx.join("")} ${extra.context}`,
  };
};
const belastS3: Werk = (rng) => {
  const radon = pick(rng, [1.1, 1.2, 1.5, 2]);
  const kosm = pick(rng, [0.3, 0.4]);
  const boden = pick(rng, [0.3, 0.4, 0.5]);
  const nahr = 0.3;
  const med = pick(rng, [0.6, 1, 1.5, 2, 3]);
  const summe = r2(radon + kosm + boden + nahr + med);
  return {
    intro: [T("Die Tabelle zeigt die Strahlenbelastung einer Person in einem Jahr."), tab(["Quelle", "Dosis in mSv"], [["Radon", deutsch(radon)], ["kosmische Strahlung", deutsch(kosm)], ["Boden und Gestein", deutsch(boden)], ["Nahrung", deutsch(nahr)], ["Medizin", deutsch(med)]])],
    steps: [
      schritt("Wie groß ist die gesamte Jahresdosis?", [zahlFeld(summe, "mSv", { label: "$H =$", tolerance: 0.01 })], "Addiere alle Beiträge.", `${[radon, kosm, boden, nahr, med].map((x) => deutsch(x)).join(" + ")} = ${deutsch(summe)} mSv`),
      schritt("Welcher Anteil der Jahresdosis ist natürlichen Ursprungs?", [zahlFeld(Math.round(((summe - med) / summe) * 100), "%", { label: "Anteil =", tolerance: 1, fehler: [{ wert: Math.round((med / summe) * 100), frage: "Das ist der Anteil der Medizin. Gefragt ist der natürliche Anteil." }, { wert: 100, frage: "Gehört die Medizin zu den natürlichen Quellen?" }] })], "Natürlich sind alle Quellen außer der Medizin.", `${deutsch(r2(summe - med))} mSv : ${deutsch(summe)} mSv ≈ ${Math.round(((summe - med) / summe) * 100)} %`),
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
type Massn = "abstand" | "papier" | "blei" | "nicht_essen" | "lueften";
const MASSN_SZENEN: Wahlszene<Massn>[] = [
  { s: "Auf dem Tisch liegt ein α-strahlendes Pulver in einem offenen Gefäß.", r: "nicht_essen" }, { s: "Ein starkes Cobalt-60-Präparat (γ) wird dauerhaft gelagert.", r: "blei" },
  { s: "Im Keller eines Hauses sammelt sich Radon, ein α-strahlendes Gas.", r: "lueften", g: { nicht_essen: "Richtig gedacht, Radon wird eingeatmet. Aber wie erreichst du im Keller, dass weniger davon in der Luft ist?" } }, { s: "Eine Ärztin steht oft neben einem Röntgengerät.", r: "blei" },
  { s: "Ein kleines Schulpräparat soll aus dem Schrank geholt werden.", r: "abstand" }, { s: "Ein starkes γ-Präparat steht den ganzen Tag neben einem Arbeitsplatz.", r: "blei" },
  { s: "Beim Arbeiten mit offenen radioaktiven Stoffen entsteht feiner Staub.", r: "nicht_essen" }, { s: "Ein kleines Präparat soll in einen anderen Behälter umgesetzt werden.", r: "abstand" },
];
const massnEinzel = optionenSzene<Massn>("Welche Maßnahme ist hier am wichtigsten?",
  { abstand: "mit einer Zange anfassen", papier: "ein Blatt Papier dazwischen halten", blei: "eine dicke Bleiabschirmung", nicht_essen: "den Stoff nicht einatmen oder schlucken", lueften: "den Raum gründlich lüften" },
  { abstand: "Der Abstand hilft immer. Gibt es hier eine Gefahr, die wichtiger ist?", papier: "Papier stoppt nur α-Strahlung von außen. Reicht das hier?", blei: "Blei braucht man gegen γ- und Röntgenstrahlung. Gibt es die hier, und steht man ihr dauernd gegenüber?", nicht_essen: "α-Strahler sind vor allem im Körper gefährlich. Geht es hier um einen Stoff, den man aufnehmen kann?", lueften: "Lüften bringt ein Gas aus dem Raum. Gibt es hier ein Gas, das sich ansammelt?" },
  "Welche Strahlung geht von der Quelle aus, und wie gelangt sie zu dir?",
  (sz) => ({ abstand: "Mit der Zange vergrößerst du den Abstand zu deiner Hand deutlich.", papier: "Papier stoppt α-Strahlung von außen.", blei: "Gegen γ- und Röntgenstrahlung schützt eine dicke Bleiabschirmung.", nicht_essen: "α-Strahlung kommt nicht durch die Haut. Gefährlich wird sie, wenn der Stoff eingeatmet oder geschluckt wird.", lueften: "Radon ist ein Gas. Gründliches Lüften bringt es aus dem Keller, dann atmest du viel weniger davon ein." })[sz.r]);
const schutzS2 = zweiVerschieden(MASSN_SZENEN, massnEinzel, "schutz 2");
type JD = "kleiner" | "groesser" | "unsicher";
const JD_SZENEN: Wahlszene<JD>[] = [
  { s: "Du stellst eine dicke Bleiplatte vor das γ-Präparat und bleibst nur halb so lange.", r: "kleiner" },
  { s: "Du gehst näher an das Präparat heran und bleibst doppelt so lange.", r: "groesser" },
  { s: "Du nimmst ein schwächeres Präparat und stehst weiter entfernt.", r: "kleiner" },
  { s: "Du nimmst ein stärkeres Präparat und gehst näher heran.", r: "groesser" },
  { s: "Du bleibst länger beim Präparat, stehst dafür aber weiter weg.", r: "unsicher" },
  { s: "Du stellst eine Bleiplatte auf und nimmst zugleich ein stärkeres Präparat.", r: "unsicher" },
  { s: "Du bist kürzer beim Präparat, stehst dafür aber näher.", r: "unsicher" },
  { s: "Du nimmst ein schwächeres Präparat, bleibst dafür aber länger.", r: "unsicher" },
  { s: "Du gehst weiter weg und bist nur halb so lange da.", r: "kleiner" },
  { s: "Du nimmst ein stärkeres Präparat und bleibst länger.", r: "groesser" },
];
const schutzS3 = zweiVerschieden(JD_SZENEN, optionenSzene<JD>("Was lässt sich über deine Dosis sicher sagen?", { kleiner: "Sie wird sicher kleiner.", groesser: "Sie wird sicher größer.", unsicher: "Das lässt sich so nicht sagen." },
  { kleiner: "Prüfe beide Änderungen einzeln. Verringern wirklich beide die Dosis?", groesser: "Prüfe beide Änderungen einzeln. Vergrößern wirklich beide die Dosis?", unsicher: "Prüfe beide Änderungen einzeln. Wirken sie in dieselbe Richtung?" },
  "Was bewirkt jede der beiden Änderungen für sich: mehr oder weniger Dosis?", (sz) => ({ kleiner: "Beide Änderungen verringern die Dosis.", groesser: "Beide Änderungen erhöhen die Dosis.", unsicher: "Eine Änderung verringert die Dosis, die andere erhöht sie. Ohne Zahlen weiß man nicht, welche stärker wirkt." })[sz.r]), "schutz 3");

const MEDIZIN = [
  { links: "Röntgenaufnahme", rechts: "macht Knochenbrüche sichtbar" }, { links: "Szintigraphie", rechts: "ein schwach radioaktiver Stoff zeigt, wie ein Organ arbeitet" },
  { links: "Strahlentherapie", rechts: "zerstört gezielt Tumorzellen" }, { links: "Computertomographie", rechts: "liefert Schnittbilder des Körpers" },
  { links: "Iod-131-Therapie", rechts: "bestrahlt die Schilddrüse von innen" }, { links: "PET mit Fluor-18", rechts: "zeigt Stellen mit hohem Zuckerverbrauch im Gewebe" },
  { links: "Knochendichtemessung", rechts: "zeigt mit wenig Röntgenstrahlung, wie fest ein Knochen ist" }, { links: "Sterilisation von Spritzen", rechts: "macht medizinisches Gerät mit γ-Strahlung keimfrei" },
];
const medS1 = paarAufgabe(MEDIZIN, "Ordne jedem Verfahren seine Aufgabe in der Medizin zu.", "Wird ein Bild gemacht oder Gewebe zerstört?", "Diagnose macht Bilder, die Therapie zerstört kranke Zellen.", "med 1");
const NUTZEN_RISIKO: Karte[] = [
  K("Ein Knochenbruch wird sicher erkannt.", 0, "Was geschieht dabei mit der Gesundheit des Menschen?"), K("Ein Tumor wird verkleinert.", 0, "Was geschieht dabei mit der Gesundheit des Menschen?"),
  K("Eine Krankheit wird früh entdeckt.", 0, "Was geschieht dabei mit der Gesundheit des Menschen?"), K("Die Operation wird besser geplant.", 0, "Was geschieht dabei mit der Gesundheit des Menschen?"),
  K("Auch gesunde Zellen können geschädigt werden.", 1, "Was geschieht dabei mit gesundem Gewebe?"), K("Das Krebsrisiko steigt ein wenig.", 1, "Was geschieht dabei mit gesundem Gewebe?"),
  K("Die Dosis einer CT entspricht mehreren Jahren natürlicher Strahlung.", 1, "Was bedeutet eine große Dosis für den Körper?"),
];
const medS2 = korbAufgabe(["Nutzen", "Risiko"], NUTZEN_RISIKO, 5, "Ist die Aussage ein Nutzen oder ein Risiko der Strahlung in der Medizin?", "Hilft die Aussage dem Menschen, oder beschreibt sie eine mögliche Schädigung?",
  "Strahlung hilft bei Diagnose und Therapie. Sie kann aber auch gesunde Zellen schädigen. Ärztinnen wägen Nutzen und Risiko ab.", "med 2");
const MED_POOL: Frage[] = [
  { frage: "Eine Patientin fragt: „Warum macht man überhaupt Röntgenaufnahmen, wenn Strahlung schädlich ist?“ Was antwortest du?", richtig: "Der Nutzen überwiegt das kleine Risiko.", falsch: [WG("Röntgenstrahlung ist völlig harmlos.", "Röntgenstrahlung ist ionisierend. Warum nimmt man sie trotzdem?"), WG("Die Strahlung ist sofort weg und schadet nie.", "Kann ionisierende Strahlung Zellen verändern, während sie durch den Körper geht?")], hint: "Was gewinnt man, was riskiert man?", erklaerung: "Eine Röntgenaufnahme hat eine kleine Dosis. Der Nutzen, etwa einen Bruch richtig zu behandeln, ist meist viel größer als das kleine Risiko." },
  { frage: "Warum nutzt man für die Szintigraphie Nuklide mit kurzer Halbwertszeit?", richtig: "Die Strahlung klingt schnell ab.", falsch: [WG("Ihre Strahlung ist besonders energiereich.", "Die Halbwertszeit sagt nichts über die Energie je Zerfall. Was sagt sie über die Dauer?"), WG("Sie bleiben für immer im Körper.", "Mit kurzer Halbwertszeit ist das Nuklid bald zerfallen. Was folgt daraus für die Dosis?")], hint: "Was bedeutet eine kurze Halbwertszeit für die Dauer der Bestrahlung?", erklaerung: "Ein Nuklid wie Technetium-99m (6 h) liefert genug Strahlung für das Bild und ist nach wenigen Tagen fast vollständig zerfallen." },
  { frage: "Warum dreht sich das Bestrahlungsgerät bei einer Strahlentherapie um die Patientin herum?", richtig: "So bekommt der Tumor viel, das Gewebe wenig Dosis.", falsch: [WG("So bekommt jede Stelle die volle Dosis.", "Gesundes Gewebe soll geschont werden. Wo überlagern sich die Strahlen?"), WG("So wird die Patientin weniger radioaktiv.", "Durch Bestrahlung von außen wird niemand radioaktiv. Wo soll die Strahlung zusammenkommen?")], hint: "Aus vielen Richtungen treffen sich die Strahlen in einem Punkt.", erklaerung: "Die Strahlen kommen aus vielen Richtungen und treffen sich im Tumor. Dort ist die Dosis groß, das gesunde Gewebe bekommt jeweils wenig." },
  { frage: "Warum sollen Schwangere Röntgenaufnahmen möglichst vermeiden?", richtig: "Das Ungeborene ist empfindlicher.", falsch: [WG("Röntgenstrahlung macht das Kind radioaktiv.", "Durch Röntgenstrahlung wird niemand radioaktiv. Warum ist Vorsicht trotzdem wichtig?"), WG("Schwangere bekommen eine größere Dosis.", "Die Dosis hängt vom Gerät ab. Wer ist besonders empfindlich?")], hint: "Welche Zellen teilen sich besonders oft?", erklaerung: "Beim ungeborenen Kind teilen sich Zellen sehr häufig. Es ist deshalb besonders strahlenempfindlich." },
  { frage: "Warum bekommt man bei einer Szintigraphie keinen reinen α-Strahler?", richtig: "Die Strahlung käme nicht heraus.", falsch: [WG("α-Strahlung schädigt die Zellen kaum.", "α-Strahlung hat den Bewertungsfaktor 20. Und wie weit kommt sie im Gewebe?"), WG("α-Strahlung geht ungehindert durch den Körper.", "Schon ein Blatt Papier hält α-Strahlung auf. Erreicht sie dann das Messgerät?")], hint: "Das Messgerät steht außerhalb des Körpers.", erklaerung: "α-Strahlung kommt nicht durch das Gewebe nach außen und würde im Körper nur schaden. Man nutzt γ-Strahler wie Technetium-99m." },
  { frage: "Warum ist eine CT-Untersuchung nicht für jeden kleinen Verdacht sinnvoll?", richtig: "Ihre Dosis ist recht groß.", falsch: [WG("Weil CT-Bilder ungenau sind.", "CT-Bilder sind sehr genau. Was spricht trotzdem gegen eine CT bei jedem Verdacht?"), WG("Weil der Körper danach wochenlang strahlt.", "Wird ein Mensch durch Röntgenstrahlung radioaktiv? Was spricht dann gegen eine unnötige CT?")], hint: "Wie groß ist die Dosis einer CT im Vergleich zu einer Röntgenaufnahme?", erklaerung: "Eine CT hat eine viel größere Dosis als eine einfache Röntgenaufnahme. Sie lohnt sich, wenn der Nutzen das Risiko klar übersteigt." },
  { frage: "Warum geht das Personal beim Röntgen aus dem Raum, die untersuchte Person aber nicht?", richtig: "Das Personal wäre sehr oft bestrahlt.", falsch: [WG("Der untersuchten Person schadet die Strahlung nicht.", "Die Strahlung ist auch für sie ionisierend. Was unterscheidet sie vom Personal?"), WG("Die untersuchte Person schirmt die Strahlung ab.", "Die Strahlung soll ja durch den Körper gehen. Wie oft ist das Personal bei Aufnahmen dabei?")], hint: "Wie oft im Jahr ist jede der beiden bei einer Aufnahme dabei?", erklaerung: "Die untersuchte Person hat von ihrer Aufnahme einen Nutzen. Das Personal wäre bei sehr vielen Aufnahmen dabei, die Dosen würden sich addieren." },
];
const medS3 = pool2(MED_POOL);

type Gef = "a" | "b";
const gefS1: Werk = (rng) => {
  const VERGLEICHE: { a: string; b: string; r: Gef; e: string }[] = [
    { a: "ein α-Strahler in 1 m Entfernung", b: "derselbe α-Strahler eingeatmet in der Lunge", r: "b", e: "Außen stoppt Luft und Haut die α-Strahlung. In der Lunge trifft sie direkt lebende Zellen." },
    { a: "ein γ-Präparat in 1 m Entfernung", b: "dasselbe γ-Präparat in 5 m Entfernung", r: "a", e: "Je näher, desto mehr Strahlung trifft den Körper." },
    { a: "ein γ-Präparat ohne Abschirmung", b: "dasselbe γ-Präparat hinter 10 cm Blei", r: "a", e: "Blei schwächt die γ-Strahlung deutlich." },
    { a: "neben jemandem sitzen, der gestern geröntgt wurde", b: "selbst ohne Schutz neben dem laufenden Röntgengerät stehen", r: "b", e: "Wer geröntgt wurde, strahlt danach nicht. Neben dem laufenden Gerät trifft dich Streustrahlung." },
    { a: "ein Präparat mit 1000 Bq", b: "ein gleichartiges Präparat mit 100 000 Bq", r: "b", e: "Größere Aktivität bedeutet mehr Zerfälle und mehr Strahlung." },
    { a: "ein β⁻-Strahler hinter 1 cm Plexiglas", b: "derselbe β⁻-Strahler ohne Abschirmung auf der Haut", r: "b", e: "Plexiglas stoppt β⁻-Strahlung, auf der Haut trifft sie das Gewebe direkt." },
    { a: "eine Stunde neben einem γ-Präparat stehen", b: "eine Minute im gleichen Abstand neben demselben Präparat stehen", r: "a", e: "Je länger der Aufenthalt, desto größer die Dosis." },
  ];
  const GRUND = ["Wo ist der Abstand zur Quelle größer, oder gelangt der Stoff sogar in den Körper?", "Vergleiche den Abstand: Wer bekommt mehr Strahlung ab?", "Was liegt zwischen dir und der Quelle?", "Sendet ein Mensch nach einer Röntgenaufnahme selbst Strahlung aus?", "Welches Präparat hat mehr Zerfälle in jeder Sekunde?", "Wird die Strahlung bis zur Haut abgefangen?", "Der Abstand ist gleich. Was ist bei A und B sonst verschieden?"];
  const steps = sample(rng, VERGLEICHE, 2).map((v) => {
    const falsch = v.r === "a" ? 1 : 0;
    const wahlKnoten: Content = { t: "choice", options: [`A: ${v.a}`, `B: ${v.b}`], answer: [v.r === "a" ? 0 : 1], mistakes: [{ option: falsch, message: GRUND[VERGLEICHE.indexOf(v)]! }] };
    return schritt("Was ist gefährlicher?", [wahlKnoten], "Abstand, Abschirmung, Zeit, Aktivität: Was ist bei A und B verschieden?", v.e);
  });
  return { intro: [], steps, context: `gef 1 ${steps.map((s) => (s.content[0] as { options: string[] }).options[0]!.slice(3, 30)).join("|")}` };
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
  { frage: "Was kann die Physik zur Frage „Ist diese Strahlenbelastung zumutbar?“ beitragen?", richtig: "Sie liefert Dosis und Risiko.", falsch: [WG("Die Physik beantwortet die Frage allein.", "Ob ein Risiko zumutbar ist, hängt auch von Werten ab. Was kann die Physik liefern?"), WG("Die Physik legt die Zumutbarkeit fest.", "Zumutbarkeit ist eine Wertfrage. Was liefert die Physik dazu?")], hint: "Was ist messbar, was muss abgewogen werden?", erklaerung: "Die Physik liefert Dosis und Risiko. Ob ein Risiko zumutbar ist, ist eine Abwägung von Nutzen, Risiko und Werten." },
  { frage: "Warum sind die Folgen eines Unfalls mit radioaktiven Stoffen schwer vorherzusagen?", richtig: "Die Dosen sind sehr verschieden.", falsch: [WG("Weil radioaktive Stoffe nicht strahlen.", "Die Stoffe strahlen. Warum lassen sich die Folgen trotzdem schwer vorhersagen?"), WG("Weil Strahlung jeden gleich trifft.", "Wind, Regen und Abstand verteilen die Stoffe ungleich. Was folgt daraus?")], hint: "Wind und Regen verteilen die Stoffe ungleich.", erklaerung: "Wie viel Strahlung jemand abbekommt, hängt von Wind, Regen, Abstand und Aufenthaltsdauer ab. Dazu kommt, dass Schäden zufällig auftreten." },
  { frage: "Ein Zeitungsartikel schreibt: „Strahlung ist immer tödlich.“ Was stimmt?", richtig: "Es kommt auf die Dosis an.", falsch: [WG("Der Artikel hat recht.", "Wir sind ständig natürlicher Strahlung ausgesetzt. Ist sie dann tödlich?"), WG("Strahlung ist nie gefährlich.", "Sehr große Dosen führen zur Strahlenkrankheit. Ist Strahlung dann nie gefährlich?")], hint: "Wie viel Strahlung bekommt jeder Mensch jedes Jahr aus der Natur?", erklaerung: "Kleine Dosen wie die natürliche Strahlung haben ein sehr kleines Risiko, sehr große Dosen können tödlich sein. Es kommt auf die Dosis an." },
  { frage: "Nach einem Unfall darf man durch einen belasteten Wald spazieren, soll aber keine Pilze von dort essen. Warum?", richtig: "Gegessene Stoffe strahlen im Körper weiter.", falsch: [WG("Beim Kochen werden die Pilze noch radioaktiver.", "Kochen verändert keine Atomkerne. Was passiert, wenn der Stoff in den Körper gelangt?"), WG("Beim Spaziergang strahlt der Boden nicht.", "Der belastete Boden strahlt auch beim Spaziergang. Was ist beim Essen anders?")], hint: "Wie lange bist du dem Stoff ausgesetzt, wenn du vorbeigehst, und wie lange, wenn du ihn isst?", erklaerung: "Beim Spaziergang endet die Bestrahlung, wenn du gehst. Gegessene radioaktive Stoffe bleiben eine Zeit im Körper und bestrahlen dort Zellen." },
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
      schritt("Welche Massenzahl hat das fehlende Bruchstück?", [anz("$A =$", ziel.A, [{ wert: 235 - bekannt.A, frage: "Links steht auch noch ein Neutron, rechts stehen weitere Neutronen. Hast du alle Nukleonen gezählt?" }, { wert: 236 - bekannt.A, frage: `Rechts entstehen auch noch ${s.n} Neutronen. Hast du sie abgezogen?` }])],
        "Links und rechts müssen gleich viele Nukleonen stehen.", `235 + 1 = ${bekannt.A} + A + ${s.n}, also A = ${ziel.A}`),
      schritt("Welche Ordnungszahl hat es?", [anz("$Z =$", ziel.Z, [{ wert: 92 - bekannt.Z + 1, frage: "Neutronen haben die Ordnungszahl 0. Zählen sie bei der Ladung mit?" }, { wert: bekannt.Z, frage: "Das ist die Ordnungszahl des bekannten Bruchstücks. Wie viele Protonen bleiben für das andere?" }])],
        "Links und rechts muss die Ladung gleich sein. Neutronen tragen keine Ladung.", `92 = ${bekannt.Z} + Z, also Z = ${ziel.Z}: ${ntex(ziel)}`),
    ],
    context: `spalt 2 ${s.a.A} ${fehlt}`,
  };
};
const ENERGIE_POOL: Frage[] = [
  { frage: "Wie viel Energie wird bei einer Spaltung etwa frei, verglichen mit einer chemischen Reaktion eines Atoms?", richtig: "millionenfach mehr", falsch: [WG("etwa gleich viel", "Kernkräfte sind viel stärker als chemische Bindungen. Ist die Energie dann gleich?"), WG("etwa zehnmal so viel Energie", "Der Unterschied ist viel größer. 1 g Uran ersetzt fast 3 t Kohle.")], hint: "1 g Uran-235 liefert so viel Energie wie fast 3 Tonnen Kohle.", erklaerung: "Bei einer Spaltung werden etwa 200 MeV frei, bei der Verbrennung eines Kohlenstoffatoms nur wenige eV. Das ist etwa zehnmillionenmal so viel." },
  { frage: "Warum wird bei der Spaltung schwerer Kerne Energie frei?", richtig: "Die Bruchstücke sind fester gebunden als der Urankern.", falsch: [WG("Die Bruchstücke sind schwerer als der Urankern.", "Die Bruchstücke wiegen zusammen etwas weniger. Was bedeutet eine festere Bindung?"), WG("Das Neutron bringt die Energie mit.", "Ein langsames Neutron bringt sehr wenig Energie. Woher kommt die große Energie?")], hint: "Vergleiche, wie fest der Urankern und die beiden Bruchstücke zusammenhalten.", erklaerung: "Mittelschwere Kerne sind fester gebunden als sehr schwere. Bei der Spaltung wird die Differenz als Energie frei." },
  { frage: "Warum stoßen sich die beiden Bruchstücke nach der Spaltung stark ab?", richtig: "Beide sind stark positiv geladen.", falsch: [WG("Die Kernkraft stößt sie voneinander ab.", "Die Kernkraft zieht an und reicht nur sehr kurz. Welche Kraft wirkt zwischen den vielen Protonen?"), WG("Die freien Neutronen drücken sie auseinander.", "Die wenigen Neutronen sind viel leichter als die Bruchstücke. Was wirkt zwischen den vielen Protonen?")], hint: "Wie viele Protonen hat jedes Bruchstück?", erklaerung: "Jedes Bruchstück hat Dutzende Protonen. Sobald sie getrennt sind, stoßen sie sich elektrisch ab und fliegen auseinander." },
  { frage: "In welcher Form wird der größte Teil der Spaltenergie zuerst frei?", richtig: "als Bewegungsenergie", falsch: [WG("als Licht", "Im Brennstab leuchtet es nicht. Was fliegt nach der Spaltung schnell auseinander?"), WG("als elektrische Energie", "Elektrische Energie entsteht erst im Generator. Was geschieht direkt bei der Spaltung?")], hint: "Was fliegt nach der Spaltung schnell auseinander?", erklaerung: "Die Bruchstücke fliegen mit großer Geschwindigkeit auseinander. Der größte Teil der Energie steckt in ihrer Bewegung." },
  { frage: "Warum bremst man die Neutronen im Reaktor ab?", richtig: "Langsame werden leichter eingefangen.", falsch: [WG("Schnelle Neutronen haben keine Energie.", "Schnelle Neutronen haben sogar mehr Bewegungsenergie. Warum spalten sie Uran-235 trotzdem schlechter?"), WG("Langsame Neutronen sind schwerer.", "Die Masse ist gleich. Was ist bei langsamen Neutronen anders?")], hint: "Ein langsames Neutron bleibt länger in der Nähe des Kerns.", erklaerung: "Langsame Neutronen werden von Uran-235 viel leichter eingefangen. Deshalb bremst man sie mit einem Moderator ab." },
  { frage: "Wie viel Masse haben die Bruchstücke und Neutronen zusammen im Vergleich zu Uran-235 und Neutron vorher?", richtig: "etwas weniger", falsch: [WG("genau gleich viel", "Die Zahl der Nukleonen bleibt gleich, aber es wird Energie frei. Was bedeutet das für die Masse?"), WG("etwas mehr", "Wenn Energie frei wird, kann die Masse dann größer werden?")], hint: "Energie und Masse hängen zusammen.", erklaerung: "Die Bruchstücke wiegen zusammen etwas weniger. Dieser kleine Massenunterschied entspricht der frei werdenden Energie." },
  { frage: "Warum erzeugt ein Brennstab auch nach dem Abschalten des Reaktors noch Wärme?", richtig: "Die Spaltprodukte zerfallen weiter.", falsch: [WG("Die Kettenreaktion läuft unverändert weiter.", "Beim Abschalten fangen die Steuerstäbe die Neutronen ein. Was lässt sich aber nicht abschalten?"), WG("Das Uran verbrennt langsam nach.", "Im Brennstab brennt nichts. Woher stammt die Energie nach dem Abschalten?")], hint: "Welche Kerne entstehen bei der Spaltung, und sind sie stabil?", erklaerung: "Die Spaltprodukte sind meist radioaktiv. Ihre Zerfälle lassen sich nicht abschalten und liefern noch lange Wärme. Deshalb muss weiter gekühlt werden." },
];
const spaltS3 = pool2(ENERGIE_POOL);
const KETTE_POOL1: Frage[] = [
  { frage: "Was ist eine Kettenreaktion?", richtig: "Neutronen aus Spaltungen lösen weitere Spaltungen aus.", falsch: [WG("Uran zerfällt von selbst in einer Reihe.", "Das ist eine Zerfallsreihe. Was löst bei der Kettenreaktion jede neue Spaltung aus?"), WG("Ein Kern wird mehrmals hintereinander gespalten.", "Ein gespaltener Kern ist danach in Bruchstücken. Was trifft die nächsten Kerne?")], hint: "Was wird bei jeder Spaltung frei, und was kann es auslösen?", erklaerung: "Bei jeder Spaltung werden Neutronen frei. Treffen sie weitere Urankerne, werden diese gespalten: eine Kettenreaktion." },
  { frage: "Was geschieht bei einer unkontrollierten Kettenreaktion?", richtig: "Die Zahl der Spaltungen wächst sehr schnell.", falsch: [WG("Die Spaltungen hören sofort auf.", "Jede Spaltung setzt 2 bis 3 Neutronen frei. Was passiert mit der Zahl der Spaltungen?"), WG("Die Zahl der Spaltungen bleibt gleich.", "Gleich bleibt sie nur, wenn je Spaltung genau ein Neutron weiterwirkt. Was geschieht ohne Steuerung?")], hint: "Jede Spaltung setzt mehr als ein Neutron frei.", erklaerung: "Ohne Steuerung löst jede Spaltung mehrere neue aus. Die Zahl der Spaltungen wächst in kürzester Zeit gewaltig." },
  { frage: "Was ist in einem Kernkraftwerk das Ziel?", richtig: "Je Spaltung soll genau ein Neutron eine neue Spaltung auslösen.", falsch: [WG("Möglichst viele Neutronen sollen neue Spaltungen auslösen.", "Dann würde die Reaktion außer Kontrolle geraten. Wie viele Neutronen sollen weiterwirken?"), WG("Kein Neutron soll eine neue Spaltung auslösen.", "Dann würde die Reaktion aufhören. Wie bleibt sie gleichmäßig?")], hint: "Die Leistung soll gleich bleiben.", erklaerung: "Für eine gleichmäßige Leistung soll im Mittel genau ein Neutron je Spaltung eine neue Spaltung auslösen." },
  { frage: "Was ist die kritische Masse?", richtig: "die Mindestmenge Uran für eine Kettenreaktion", falsch: [WG("die Masse eines einzelnen Urankerns", "Ein einzelner Kern reicht nicht. Worauf kommt es an?"), WG("die Masse der Brennstäbe nach dem Betrieb", "Es geht um eine Bedingung für die Kettenreaktion. Welche?")], hint: "Bei zu wenig Uran fliegen die meisten Neutronen hinaus.", erklaerung: "In einer zu kleinen Menge Uran entweichen zu viele Neutronen. Erst ab der kritischen Masse kann sich eine Kettenreaktion selbst erhalten." },
  { frage: "Wozu dient der Moderator im Reaktor?", richtig: "Er bremst die schnellen Neutronen ab.", falsch: [WG("Er fängt alle Neutronen ein.", "Das tun die Steuerstäbe. Was macht der Moderator mit den Neutronen?"), WG("Er kühlt das Uran, damit es nicht spaltet.", "Die Spaltung soll stattfinden. Wofür braucht man langsame Neutronen?")], hint: "Uran-235 wird von langsamen Neutronen viel leichter gespalten.", erklaerung: "Der Moderator, meist Wasser, bremst die schnellen Neutronen ab. Langsame Neutronen spalten Uran-235 viel leichter." },
  { frage: "Woraus bestehen Steuerstäbe?", richtig: "aus einem Stoff, der Neutronen einfängt", falsch: [WG("aus Uran, das zusätzliche Neutronen liefert", "Steuerstäbe sollen die Reaktion bremsen können. Was müssen sie dann mit Neutronen tun?"), WG("aus Blei, das γ-Strahlung abschirmt", "Steuerstäbe wirken auf Neutronen. Was müssen sie mit ihnen tun?")], hint: "Mit den Steuerstäben regelt man die Zahl der Neutronen.", erklaerung: "Steuerstäbe enthalten Stoffe wie Bor oder Cadmium, die Neutronen einfangen. Je tiefer sie stecken, desto weniger Spaltungen." },
  { frage: "Warum läuft in einem Stück Natururan von selbst keine große Kettenreaktion ab?", richtig: "Es enthält nur wenig Uran-235.", falsch: [WG("Bei der Spaltung entstehen keine Neutronen.", "Bei der Spaltung von Uran-235 werden zwei bis drei Neutronen frei. Woran kann es sonst liegen?"), WG("Uran ist gar nicht radioaktiv.", "Uran ist radioaktiv. Lässt sich jeder Urankern gleich gut spalten?")], hint: "Woraus besteht Natururan, und lässt sich jeder dieser Kerne gleich gut spalten?", erklaerung: "Natururan besteht zu über 99 % aus Uran-238, nur etwa 0,7 % sind Uran-235. Zu wenige Neutronen treffen auf leicht spaltbare Kerne." },
];
const ketteS1 = pool2(KETTE_POOL1);
type Steuer = "weniger" | "mehr" | "gleich";
const STEUER_SZENEN: Wahlszene<Steuer>[] = [
  { s: "Die Steuerstäbe werden tiefer in den Reaktor gefahren.", r: "weniger" }, { s: "Die Steuerstäbe werden ein Stück herausgezogen.", r: "mehr" },
  { s: "Bei einer Störung fallen alle Steuerstäbe in den Reaktor.", r: "weniger" }, { s: "Der Moderator fehlt, die Neutronen bleiben schnell.", r: "weniger" },
  { s: "Die Steuerstäbe bleiben, wo sie sind, und der Reaktor läuft gleichmäßig.", r: "gleich" }, { s: "Das Kühlwasser, das auch als Moderator dient, verdampft teilweise.", r: "weniger" },
  { s: "Ein Steuerstab wird ganz aus dem Reaktor gezogen.", r: "mehr" }, { s: "Die Neutronen werden wieder durch Wasser abgebremst, das vorher fehlte.", r: "mehr" },
  { s: "Je Spaltung löst seit Stunden im Mittel genau ein Neutron eine neue aus.", r: "gleich" },
];
const STEUER_WEG: Record<string, string> = {
  "Die Steuerstäbe werden tiefer in den Reaktor gefahren.": "Tiefer steckende Steuerstäbe fangen mehr Neutronen ein. Die Zahl der Spaltungen nimmt ab.",
  "Die Steuerstäbe werden ein Stück herausgezogen.": "Die Steuerstäbe fangen weniger Neutronen ein. Die Zahl der Spaltungen nimmt zu.",
  "Bei einer Störung fallen alle Steuerstäbe in den Reaktor.": "Die Steuerstäbe fangen sehr viele Neutronen ein. Die Zahl der Spaltungen nimmt stark ab.",
  "Der Moderator fehlt, die Neutronen bleiben schnell.": "Schnelle Neutronen spalten Uran-235 nur selten. Die Zahl der Spaltungen nimmt ab.",
  "Die Steuerstäbe bleiben, wo sie sind, und der Reaktor läuft gleichmäßig.": "An den Neutronen ändert sich nichts. Die Zahl der Spaltungen bleibt gleich.",
  "Das Kühlwasser, das auch als Moderator dient, verdampft teilweise.": "Mit weniger Wasser werden weniger Neutronen abgebremst. Die Zahl der Spaltungen nimmt ab.",
  "Ein Steuerstab wird ganz aus dem Reaktor gezogen.": "Es werden weniger Neutronen eingefangen. Die Zahl der Spaltungen nimmt zu.",
  "Die Neutronen werden wieder durch Wasser abgebremst, das vorher fehlte.": "Langsame Neutronen spalten Uran-235 viel häufiger. Die Zahl der Spaltungen nimmt zu.",
  "Je Spaltung löst seit Stunden im Mittel genau ein Neutron eine neue aus.": "Jede Spaltung wird genau durch eine neue ersetzt. Die Zahl der Spaltungen bleibt gleich.",
};
const ketteS2 = zweiVerschieden(STEUER_SZENEN, optionenSzene<Steuer>("Wie ändert sich die Zahl der Spaltungen je Sekunde?", { weniger: "Sie wird kleiner.", mehr: "Sie wird größer.", gleich: "Sie bleibt gleich." },
  { weniger: "Steuerstäbe fangen Neutronen ein, schnelle Neutronen spalten selten. Gibt es hier weniger wirksame Neutronen?", mehr: "Gibt es hier mehr Neutronen, die Uran spalten können?", gleich: "Ändert sich hier etwas an den Neutronen?" },
  "Was geschieht mit den Neutronen, die Uran-235 spalten können: Werden es mehr, weniger oder gleich viele?",
  (sz) => STEUER_WEG[sz.s]!), "kette 2");
const ketteS3: Werk = (rng) => {
  const k = pick(rng, [0.5, 1, 1.5, 2, 3]);
  const s0 = k < 1 ? pick(rng, [64, 128, 256, 512]) : k === 1 ? pick(rng, [50, 100, 200, 400]) : k === 1.5 ? pick(rng, [8, 16, 24, 32]) : pick(rng, [1, 2, 4, 5]);
  const werte = [1, 2, 3, 4].map((g) => s0 * k ** (g - 1));
  const satz = k < 1 ? "Im Mittel löst nur jede zweite Spaltung eine neue Spaltung aus." : k === 1 ? "Jede Spaltung löst im Mittel genau eine neue Spaltung aus." : `Jede Spaltung löst im Mittel ${deutsch(k)} neue Spaltungen aus.`;
  const verlauf = { kleiner: "Sie nimmt ab, die Reaktion erlischt.", gleich: "Sie bleibt gleich, der Reaktor läuft stabil.", groesser: "Sie wächst immer schneller an." };
  const richtig = k < 1 ? "kleiner" : k === 1 ? "gleich" : "groesser";
  const feld = (g: number) => anz(`Generation ${g}:`, werte[g - 1]!, ohne(werte.slice(1), [k < 1 ? { wert: s0, frage: "Nicht jede Spaltung löst eine neue aus. Werden es dann gleich viele bleiben?" } : { wert: s0 + (g - 1) * k, frage: "Die Zahl wird nicht um gleich viele größer. Womit multiplizierst du in jeder Generation?" }, { wert: s0 * k ** g, frage: "Bis Generation n wird einmal weniger multipliziert, als n angibt." }]));
  return {
    intro: [T(`${satz} In Generation 1 gibt es ${s0 === 1 ? "eine Spaltung" : `${s0} Spaltungen`}.`)],
    steps: [
      schritt("Wie viele Spaltungen gibt es in den Generationen 2 bis 4?", [feld(2), feld(3), feld(4)],
        "Wie viele neue Spaltungen entstehen aus jeder vorhandenen?", `${werte.map((w) => deutsch(w)).join(" → ")}`),
      schritt("Wie entwickelt sich die Zahl der Spaltungen, wenn es so weitergeht?",
        [wahl(rng, verlauf[richtig], (Object.keys(verlauf) as (keyof typeof verlauf)[]).filter((x) => x !== richtig).map((x) => WG(verlauf[x], "Vergleiche deine Zahlen von Generation zu Generation.")))],
        "Vergleiche deine Zahlen: Werden sie größer, kleiner oder bleiben sie gleich?", k > 1 ? "Die Zahl vervielfacht sich in jeder Generation. Deshalb braucht ein Reaktor Steuerstäbe." : k === 1 ? "Jede Generation ist gleich groß. So soll ein Reaktor laufen." : "Jede Generation ist nur halb so groß: Die Kettenreaktion hört auf."),
    ],
    context: `kette 3 ${k} ${s0}`,
  };
};

const KKW_KETTEN = [
  { karten: ["Reaktor", "Dampferzeuger", "Turbine", "Generator", "Stromnetz"], auftrag: "Bringe die Bauteile des Kernkraftwerks in die richtige Reihenfolge.", richtung: "vom Reaktor zum Netz", tipp: "Wo wird zuerst Wärme frei, und was bringt der Dampf in Bewegung?", weg: "Im Reaktor wird Wärme frei, damit entsteht Dampf. Er dreht die Turbine, die den Generator antreibt." },
  { karten: ["Kernenergie", "thermische Energie", "Bewegungsenergie", "elektrische Energie"], auftrag: "Bringe die Energieformen im Kernkraftwerk in die richtige Reihenfolge.", richtung: "von der Quelle zum Netz", tipp: "Welche Energie steckt am Anfang im Uran, und welche liefert der Generator?", weg: "Die Kernenergie wird zu thermischer Energie, diese zu Bewegungsenergie der Turbine und dann im Generator zu elektrischer Energie." },
  { karten: ["Reaktor", "Dampferzeuger", "Turbine", "Kondensator", "Kühlturm"], auftrag: "Verfolge die thermische Energie, die nicht ins Netz geht: Bringe die Stationen in die richtige Reihenfolge.", richtung: "vom Reaktor zur Umgebung", tipp: "Was geschieht mit dem Dampf, nachdem er die Turbine gedreht hat?", weg: "Im Reaktor wird Wärme frei, damit entsteht Dampf. Nach der Turbine wird er im Kondensator wieder zu Wasser, die Wärme geht über den Kühlturm an die Umgebung." },
] as const;
const KKW_NACH: Frage[] = [
  { frage: "Welcher Teil eines Kernkraftwerks unterscheidet sich von einem Kohlekraftwerk?", richtig: "der Reaktor", falsch: [WG("der Generator", "Auch ein Kohlekraftwerk hat einen Generator. Was erzeugt im Kernkraftwerk die Wärme?"), WG("die Turbine", "Auch ein Kohlekraftwerk hat eine Dampfturbine. Was ist anders?")], hint: "Was erhitzt das Wasser?", erklaerung: "Turbine, Generator und Kühlturm gibt es auch im Kohlekraftwerk. Nur die Wärmequelle ist anders: Kernspaltung statt Verbrennung." },
  { frage: "Wozu braucht ein Kernkraftwerk einen Kühlturm?", richtig: "Er gibt thermische Energie an die Umgebung ab.", falsch: [WG("Er kühlt den Reaktor, damit keine Spaltung stattfindet.", "Die Spaltung soll ja stattfinden. Was muss nach der Turbine mit dem Dampf geschehen?"), WG("Er erzeugt elektrische Energie.", "Elektrische Energie liefert der Generator. Wozu dient der Kühlturm?")], hint: "Der Dampf muss nach der Turbine wieder zu Wasser werden.", erklaerung: "Nach der Turbine muss der Dampf kondensieren. Dabei wird viel thermische Energie über den Kühlturm an die Umgebung abgegeben." },
  { frage: "Warum hat ein Kernkraftwerk nur etwa 33 % Wirkungsgrad?", richtig: "Viel geht über den Kühlturm.", falsch: [WG("Weil Uran schlecht spaltet.", "Die Spaltung liefert viel Energie. Wo geht der größte Teil hin?"), WG("Weil der Generator nur ein Drittel umwandelt.", "Generatoren haben etwa 98 % Wirkungsgrad. Wo geht der große Rest hin?")], hint: "Wo wird die meiste thermische Energie abgegeben?", erklaerung: "Etwa zwei Drittel der Energie gehen als thermische Energie über den Kühlturm an die Umgebung. Das ist eine Grenze jeder Dampfturbine." },
  { frage: "Welche Energieform hat der Dampf, bevor er auf die Turbine trifft?", richtig: "thermische Energie", falsch: [WG("elektrische Energie", "Elektrische Energie entsteht erst im Generator. Was steckt im heißen Dampf?"), WG("Kernenergie", "Die Kernenergie wurde im Reaktor schon umgewandelt. Was steckt im heißen Dampf?")], hint: "Der Dampf ist heiß und steht unter hohem Druck.", erklaerung: "Der heiße Dampf trägt thermische Energie. Die Turbine wandelt sie in Bewegungsenergie um." },
  { frage: "Was ist die Aufgabe des Generators im Kraftwerk?", richtig: "Er erzeugt elektrische Energie.", falsch: [WG("Er spaltet die Urankerne.", "Das geschieht im Reaktor. Was macht der Generator mit der drehenden Welle?"), WG("Er erhitzt das Wasser.", "Das Wasser wird im Reaktor erhitzt. Was macht der Generator?")], hint: "Der Generator hängt an der Welle der Turbine.", erklaerung: "Die Turbine dreht den Generator. Er wandelt die Bewegungsenergie in elektrische Energie um." },
];
const kkwS1: Werk = (rng) => {
  const ki = Math.floor(rng() * KKW_KETTEN.length);
  const k = KKW_KETTEN[ki]!;
  const extra = fragen(KKW_NACH, rng, 1);
  // vier der Karten, in ihrer richtigen Folge
  const karten = sample(rng, k.karten.map((_, i) => i), 4).sort((a, b) => a - b).map((i) => k.karten[i]!);
  return {
    intro: [T(k.auftrag)],
    steps: [schritt("Bringe die Karten in die richtige Reihenfolge.", [ordnen(rng, karten, k.richtung)], k.tipp, `${karten.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n${k.weg}`), ...extra.steps],
    context: `kkw 1 ${ki} ${karten.join("|")} ${extra.context}`,
  };
};
const flussBild = (netz: number): Content => ({ t: "sankey", kompakt: true, bild: { eingang: { name: "Reaktor" }, werte: false, baender: [{ name: "Netz", wert: netz }, { name: "Kühlturm", wert: 100 - netz, umgebung: true }] } });
const kkwS2: Werk = (rng) => {
  const p = pick(rng, [2500, 2800, 3000, 3200, 3600, 4000]);
  const eta = pick(rng, [0.3, 0.32, 0.35, 0.37]);
  const pel = Math.round(p * eta);
  const pab = p - pel;
  const netz = Math.round(eta * 100);
  const bilder = shuffled(rng, [
    { netz, grund: "" },
    { netz: 100 - netz, grund: "Welches Band ist hier breiter? Vergleiche mit deinen beiden Leistungen." },
    { netz: 50, grund: "Hier sind beide Bänder gleich breit. Sind deine beiden Leistungen gleich?" },
    { netz: pick(rng, [10, 12, 15]), grund: "Hier geht nur ein winziger Teil ins Netz. Wie groß ist die Netzleistung im Vergleich zur Abwärme?" },
  ]);
  return {
    intro: [T(`Im Reaktor eines Kernkraftwerks werden ${deutsch(p)} MW thermische Leistung frei. Ins Netz gehen ${deutsch(pel)} MW elektrische Leistung.`)],
    steps: [
      schritt("Wie groß ist die Abwärmeleistung, die über den Kühlturm abgegeben wird?", [zahlFeld(pab, "MW", { label: "$P_\\mathrm{ab} =$", relTolerance: 0.001, fehler: [{ wert: pel, frage: "Das ist die elektrische Leistung. Wie viel bleibt für den Kühlturm?" }, { wert: p + pel, frage: "Die Leistung am Netz ist ein Teil der Leistung im Reaktor. Addieren oder abziehen?" }] })], "Was im Reaktor frei wird, geht ins Netz oder als Abwärme an die Umgebung.", `${deutsch(p)} MW − ${deutsch(pel)} MW = ${deutsch(pab)} MW`),
      schritt("Welches Energieflussbild gehört zu diesem Kraftwerk?", [{ t: "choice", options: ["A", "B", "C", "D"], cards: bilder.map((b) => flussBild(b.netz)), answer: [bilder.findIndex((b) => !b.grund)], mistakes: bilder.flatMap((b, option) => (b.grund ? [{ option, message: b.grund }] : [])) }],
        "Die Breite eines Bandes zeigt, wie groß die Leistung ist.", `${deutsch(pab)} MW gehen über den Kühlturm, ${deutsch(pel)} MW ins Netz. Das Band zum Kühlturm ist das breitere.`),
    ],
    context: `kkw 2 ${p} ${eta}`,
  };
};
const kkwS3: Werk = (rng) => {
  const p = pick(rng, [2500, 2800, 3000, 3200, 3600, 4000]);
  const eta = pick(rng, [0.3, 0.32, 0.35, 0.36]);
  const pel = Math.round(p * eta);
  const pab = p - pel;
  const proz = Math.round(eta * 100);
  return {
    intro: [T(`Ein Kernkraftwerk gibt ${deutsch(pel)} MW elektrische Leistung ab. Sein Wirkungsgrad beträgt ${proz} %.`)],
    steps: [
      schritt("Wie groß ist die thermische Leistung, die im Reaktor frei wird?", [zahlFeld(p, "MW", { label: "Leistung im Reaktor $P_\\mathrm{R} =$", relTolerance: 0.005, fehler: [{ wert: r3(pel * eta), frage: "Die Reaktorleistung ist größer als die elektrische. Musst du dann mit dem Wirkungsgrad malnehmen?" }, { wert: r3(pel * (1 + eta)), frage: "Der Wirkungsgrad sagt, welcher Anteil der Reaktorleistung ins Netz geht. Welche Größe ist also das Ganze?" }] })],
        "Der Wirkungsgrad ist der Anteil der Reaktorleistung, der ins Netz geht. Wie heißt die Formel?", `$\\eta = \\frac{P_\\mathrm{el}}{P_\\mathrm{R}}$\n$P_\\mathrm{R} = \\frac{P_\\mathrm{el}}{\\eta}$\n${deutsch(pel)} MW : ${deutsch(eta)} = ${deutsch(p)} MW`),
      schritt("Wie groß ist die Abwärmeleistung am Kühlturm?", [zahlFeld(pab, "MW", { label: "$P_\\mathrm{ab} =$", relTolerance: 0.005, fehler: [{ wert: p + pel, frage: "Die elektrische Leistung ist ein Teil der Reaktorleistung. Addieren oder abziehen?" }, { wert: pel, frage: "Das ist die elektrische Leistung. Was bleibt von der Reaktorleistung übrig?" }] })],
        "Was nicht ins Netz geht, wird als Abwärme abgegeben.", `${deutsch(p)} MW − ${deutsch(pel)} MW = ${deutsch(pab)} MW`),
    ],
    context: `kkw 3 ${p} ${eta}`,
  };
};
const SACH_WERT: Karte[] = [
  K("Ein Kernkraftwerk erzeugt im Betrieb kaum Kohlenstoffdioxid.", 0, "Wie könnte man das nachprüfen: mit einem Gerät, mit Daten oder gar nicht?"), K("Uran-235 hat eine Halbwertszeit von 700 Millionen Jahren.", 0, "Wie könnte man das nachprüfen: mit einem Gerät, mit Daten oder gar nicht?"),
  K("Abgebrannte Brennstäbe strahlen Hunderttausende Jahre.", 0, "Wie könnte man das nachprüfen: mit einem Gerät, mit Daten oder gar nicht?"), K("Ein Kernkraftwerk hat etwa 33 % Wirkungsgrad.", 0, "Wie könnte man das nachprüfen: mit einem Gerät, mit Daten oder gar nicht?"),
  K("Das Risiko eines Unfalls ist für die Gesellschaft nicht hinnehmbar.", 1, "Ist „hinnehmbar“ eine Messgröße oder eine Bewertung?"), K("Wir dürfen späteren Generationen keinen Abfall hinterlassen.", 1, "Ist „dürfen“ eine Frage der Messung oder der Werte?"),
  K("Klimaschutz ist wichtiger als das Risiko der Kernenergie.", 1, "Ist „wichtiger“ eine Messgröße oder eine Bewertung?"), K("Strom sollte für alle bezahlbar bleiben.", 1, "Ist „sollte“ eine Messung oder eine Bewertung?"),
];
const gesS1 = korbAufgabe(["Sachaussage", "Wertaussage"], SACH_WERT, 6, "Ist die Aussage eine Sachaussage, die man prüfen kann, oder eine Wertaussage?", "Lässt sich die Aussage messen oder berechnen? Oder steckt ein „sollte“, „darf“ oder „wichtiger“ darin?",
  "Sachaussagen lassen sich messen oder berechnen. Wertaussagen beruhen auf Abwägungen und Werten.", "ges 1");
const CHANCE_RISIKO: Karte[] = [
  K("kaum Kohlenstoffdioxid im Betrieb", 0, "Was bewirkt das für das Klima?"), K("große Leistung auf kleiner Fläche", 0, "Was bringt das für die Versorgung mit Energie?"),
  K("liefert Strom unabhängig vom Wetter", 0, "Was bringt das für die Versorgung mit Energie?"), K("wenig Brennstoff für viel Energie", 0, "Was bringt das für die Versorgung mit Energie?"),
  K("radioaktiver Abfall muss sehr lange gelagert werden", 1, "Was könnte dadurch Menschen oder Umwelt geschehen?"), K("schwere Unfälle sind selten, aber möglich", 1, "Was könnte dadurch Menschen oder Umwelt geschehen?"),
  K("Uranabbau belastet die Umwelt", 1, "Was könnte dadurch Menschen oder Umwelt geschehen?"), K("Kernmaterial könnte missbraucht werden", 1, "Was könnte dadurch Menschen oder Umwelt geschehen?"),
];
const gesS2 = korbAufgabe(["Chance", "Risiko"], CHANCE_RISIKO, 6, "Ist die Aussage eine Chance oder ein Risiko der Kernenergie?", "Hilft die Aussage, oder beschreibt sie eine Gefahr?",
  "Kernenergie liefert viel Energie mit wenig Kohlenstoffdioxid. Abfall, Unfallgefahr und Uranabbau sind Risiken.", "ges 2");
const GES_POOL3: Frage[] = [
  { frage: "Lena sagt: „Die Physik beweist, dass Kernenergie gut ist.“ Was stimmt?", richtig: "Physik liefert Fakten, nicht Werte.", falsch: [WG("Lena hat recht.", "Ob etwas „gut“ ist, lässt sich nicht messen. Was kann die Physik liefern?"), WG("Die Physik beweist, dass Kernenergie schlecht ist.", "Auch „schlecht“ lässt sich nicht messen. Was kann die Physik liefern?")], hint: "Kann man „gut“ messen?", erklaerung: "Die Physik liefert Fakten wie Wirkungsgrad, Halbwertszeit und Risiko. Ob Kernenergie genutzt werden soll, ist eine Abwägung von Werten." },
  { frage: "Zwei Fachleute kennen dieselben Messwerte, entscheiden sich aber verschieden. Wie ist das möglich?", richtig: "Sie gewichten Klima, Risiko und Kosten verschieden.", falsch: [WG("Einer von beiden rechnet falsch.", "Beide kennen dieselben Werte. Woran kann es sonst liegen?"), WG("Messwerte haben keinen Einfluss auf Entscheidungen.", "Die Werte sind wichtig. Was kommt bei der Entscheidung noch hinzu?")], hint: "Was ist dem einen wichtiger als dem anderen?", erklaerung: "Bei gleichen Fakten können Menschen verschieden entscheiden, weil sie Klima, Risiko und Kosten unterschiedlich gewichten." },
  { frage: "Welche Frage kann die Physik allein beantworten?", richtig: "Wie lange strahlt ein bestimmter Abfall?", falsch: [WG("Soll Deutschland neue Kernkraftwerke bauen?", "Das hängt auch von Werten und Kosten ab. Welche Frage lässt sich allein durch Messen beantworten?"), WG("Ist das Risiko eines Unfalls zumutbar?", "„Zumutbar“ ist eine Bewertung. Welche Frage lässt sich messen?")], hint: "Welche Frage lässt sich durch Messen oder Rechnen beantworten?", erklaerung: "Wie lange ein Abfall strahlt, folgt aus der Halbwertszeit. Ob man Kraftwerke bauen soll, ist eine gesellschaftliche Entscheidung." },
  { frage: "Warum ist die Frage nach einem Endlager nicht nur eine Frage der Physik?", richtig: "Es geht auch um Verantwortung.", falsch: [WG("Weil Physik nichts über Strahlung weiß.", "Die Physik weiß viel über Strahlung. Was kommt bei der Frage noch hinzu?"), WG("Weil der Abfall nicht strahlt.", "Der Abfall strahlt sehr lange. Was macht die Frage über die Physik hinaus schwierig?")], hint: "Wer muss mit dem Lager leben?", erklaerung: "Die Physik sagt, wie lange der Abfall strahlt. Ob und wo man ihn lagert, ist auch eine Frage der Verantwortung für künftige Generationen." },
  { frage: "Deutschland hat den Ausstieg aus der Kernenergie beschlossen, andere Länder bauen neue Kraftwerke. Was zeigt das?", richtig: "Gleiche Physik, andere Entscheidung.", falsch: [WG("Die Physik ist in jedem Land anders.", "Die Naturgesetze sind überall gleich. Woran liegen die verschiedenen Entscheidungen?"), WG("Eines der Länder kennt die Physik nicht.", "Die Fakten sind bekannt. Was unterscheidet die Entscheidungen?")], hint: "Sind die Naturgesetze in jedem Land gleich?", erklaerung: "Die Physik ist überall gleich. Länder gewichten Klima, Risiko, Kosten und Versorgung verschieden und entscheiden deshalb unterschiedlich." },
  { frage: "Welche Aussage ist eine Wertaussage?", richtig: "Das Risiko eines Unfalls ist zu groß.", falsch: [WG("Ein Kernkraftwerk erzeugt im Betrieb kaum Kohlenstoffdioxid.", "Das lässt sich messen. Welche Aussage enthält eine Bewertung?"), WG("Uran-238 hat eine Halbwertszeit von 4,5 Milliarden Jahren.", "Das lässt sich messen. Welche Aussage enthält eine Bewertung?")], hint: "Welche Aussage kannst du mit keinem Messgerät prüfen?", erklaerung: "Ob ein Risiko zu groß ist, hängt von Werten ab. Messwerte allein entscheiden das nicht." },
  { frage: "Welche Angabe hilft, das Risiko zweier Arten der Stromerzeugung sachlich zu vergleichen?", richtig: "Todesfälle je erzeugter Energiemenge", falsch: [WG("Beliebtheit der beiden Arten in Umfragen", "Beliebtheit ist eine Meinung. Welche Angabe zählt die Schäden selbst?"), WG("Bekanntheit des schlimmsten Unfalls", "Bekanntheit sagt nichts darüber, wie oft etwas passiert. Welche Angabe zählt die Schäden?")], hint: "Wie wird ein Vergleich fair, wenn die eine Art viel mehr Strom liefert als die andere?", erklaerung: "Bezieht man die Schäden auf die erzeugte Energie, kann man verschiedene Kraftwerke vergleichen. Die Bewertung bleibt eine Abwägung." },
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
