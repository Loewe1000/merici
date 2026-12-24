// Beschreibung des Röntgengeräts für den Baukasten: Regler, Messspalten, Auswertungen, Status, Kennzahlen.
import type { Fit } from "@schule/luecken/src/content/fit";
import type { AuswertungDef, MessErgebnis, ReglerDef, SimDef, SpaltenDef, Zeile } from "../kern/typen";
import { ANODEN, KRISTALLE, NAT, START, TH_MAX, TH_MIN, aufgenommenBis, grenzwellenlaenge, normalisiere } from "./physik";

const versteckt = (id: string, name: string, min = 0, max = 1e6, schritt = 0): ReglerDef => ({ id, art: "regler", name, min, max, ...(schritt ? { schritt } : {}), versteckt: true });

export const RX_REGLER: ReglerDef[] = [
  { id: "theta", art: "regler", name: "Kristallwinkel (Zählrohr steht beim doppelten Winkel)", kurz: "Winkel", symbol: "θ", einheit: "°", min: TH_MIN, max: TH_MAX, schritt: 0.1, stellen: 2, gruppe: "haupt" },
  { id: "U", art: "regler", name: "Röhrenspannung", kurz: "Spannung", symbol: "U", einheit: "kV", faktor: 0.001, min: 5000, max: 35000, schritt: 500, stellen: 1, gruppe: "haupt" },
  { id: "I", art: "regler", name: "Röhrenstrom", kurz: "Strom", symbol: "I", einheit: "mA", faktor: 1000, min: 0, max: 0.001, schritt: 5e-5, stellen: 2, gruppe: "haupt" },
  { id: "anode", art: "wahl", name: "Anode der Röhre", gruppe: "haupt", optionen: [{ wert: 0, name: "Molybdän" }, { wert: 1, name: "Kupfer" }] },
  { id: "kristall", art: "wahl", name: "Kristall", gruppe: "haupt", optionen: [{ wert: 0, name: "LiF" }, { wert: 1, name: "NaCl" }, { wert: 2, name: "Kristall X" }] },
  { id: "tor", art: "wahl", name: "Torzeit je Winkel", gruppe: "haupt", optionen: [{ wert: 1, name: "1 s" }, { wert: 3, name: "3 s" }, { wert: 10, name: "10 s" }] },
  { id: "linie", art: "wahl", name: "Welche Spitze misst du?", kurz: "Spitze", gruppe: "haupt", wenn: { id: "protokoll", in: [2] }, optionen: [{ wert: 0, name: "große" }, { wert: 1, name: "kleine" }] },
  { id: "ordnung", art: "wahl", name: "Ordnung n der Spitze", gruppe: "haupt", wenn: { id: "protokoll", in: [1, 2] }, optionen: [{ wert: 1, name: "1" }, { wert: 2, name: "2" }, { wert: 3, name: "3" }] },
  versteckt("protokoll", "Art der Messtabelle"),
  versteckt("marke", "Ablesemarke", TH_MIN, TH_MAX, 0.05),
  versteckt("fenster", "Ausschnitt"),
  versteckt("lauf", "Messlauf"),
  versteckt("zl", "Zählung wiederholen"),
  versteckt("ohneScan", "Aufnahme abgeschaltet"),
  ...["sU", "sI", "sA", "sK", "sT", "sB", "mU", "mI", "mA", "mK", "mT", "mB"].map((id) => versteckt(id, "Speicher des Spektrums")),
];

const N: SpaltenDef = { id: "n", symbol: "n", name: "Ordnung", einheit: "", faktor: 1, stellen: 0 };
const TH: SpaltenDef = { id: "th", symbol: "θ", tex: "\\theta", name: "Winkel an der Marke", einheit: "°", faktor: 1, stellen: 2 };
const LAM: SpaltenDef = { id: "lam", symbol: "λ", tex: "\\lambda", name: "bekannte Wellenlänge der Spitze", einheit: "pm", faktor: 1e12, stellen: 1 };
const UU: SpaltenDef = { id: "U", symbol: "U", name: "Röhrenspannung", einheit: "kV", faktor: 0.001, stellen: 1 };
const SPALTEN: Record<number, SpaltenDef[]> = { 0: [N, TH], 1: [N, TH], 2: [N, LAM, TH], 3: [UU, TH] };

const sinGrad = (grad: number) => Math.sin((grad * Math.PI) / 180);
const zuWenig = (text: string) => ({ fehler: text });
const gleich = (zeilen: readonly Zeile[], id: string) => zeilen.every((z) => Math.abs(z.werte[id]! - zeilen[0]!.werte[id]!) <= 1e-15);

const auswertungen: AuswertungDef[] = [
  {
    id: "lambda",
    titel: "Winkel gegen Ordnung",
    hinweis: "Aufgetragen ist $\\sin(\\theta)$ über der Ordnung $n$.",
    x: { symbol: "n", einheit: "", faktor: 1 },
    y: { symbol: "sin(θ)", tex: "\\sin(\\theta)", einheit: "", faktor: 1 },
    modell: "proportional",
    konstant: ["d"],
    punkte: (zeilen) => zeilen.map((z) => [z.werte.n!, sinGrad(z.werte.th!)] as [number, number]),
    ergebnis: (fit: Fit, zeilen) => (gleich(zeilen, "n") ? zuWenig("Miss die Spitze in verschiedenen Ordnungen.") : { symbol: "λ", name: "Wellenlänge", wert: 2 * zeilen[0]!.werte.d! * fit.params[0]!, einheit: "m", anzeige: { einheit: "pm", faktor: 1e12 } }),
  },
  {
    id: "d",
    titel: "Netzebenenabstand",
    hinweis: "Aufgetragen ist $n \\cdot \\lambda$ über $\\sin(\\theta)$.",
    x: { symbol: "sin(θ)", tex: "\\sin(\\theta)", einheit: "", faktor: 1 },
    y: { symbol: "nλ", tex: "n \\cdot \\lambda", einheit: "pm", faktor: 1e12 },
    steigungEinheit: "pm",
    modell: "proportional",
    konstant: ["d"],
    punkte: (zeilen) => zeilen.map((z) => [sinGrad(z.werte.th!), z.werte.n! * z.werte.lam!] as [number, number]),
    ergebnis: (fit: Fit) => ({ symbol: "d", name: "Netzebenenabstand", wert: fit.params[0]! / 2, einheit: "m", anzeige: { einheit: "pm", faktor: 1e12 } }),
  },
  {
    id: "h",
    titel: "Grenzwellenlänge gegen 1/U",
    hinweis: "Aus jeder Marke berechnet die Auswertung mit $d$ deines Kristalls die Grenzwellenlänge $\\lambda_{g}$. Aufgetragen ist sie über $\\frac{1}{U}$. Einheit der Steigung: $1\\,\\mathsf{pm \\cdot kV} = 10^{-12}\\,\\mathsf{m} \\cdot 10^{3}\\,\\mathsf{V} = 10^{-9}\\,\\mathsf{V \\cdot m}$.",
    x: { symbol: "1/U", tex: "\\frac{1}{U}", einheit: "1/kV", faktor: 1000 },
    y: { symbol: "λg", tex: "\\lambda_{g}", einheit: "pm", faktor: 1e12 },
    steigungEinheit: "pm·kV",
    modell: "proportional",
    punkte: (zeilen) => zeilen.map((z) => [1 / z.werte.U!, 2 * z.werte.d! * sinGrad(z.werte.th!)] as [number, number]),
    ergebnis: (fit: Fit, zeilen) => (gleich(zeilen, "U") ? zuWenig("Miss bei verschiedenen Spannungen.") : { symbol: "h", name: "plancksches Wirkungsquantum", wert: (fit.params[0]! * NAT.e) / NAT.c, einheit: "J·s", anzeige: { einheit: "10⁻³⁴ Js", faktor: 1e34 } }),
  },
];

const PASSEND: Record<number, string> = { 1: "lambda", 2: "d", 3: "h" };

export const ROENTGEN: SimDef = {
  id: "roentgen",
  titel: "Schul-Röntgengerät",
  kuerzel: "S18",
  regler: RX_REGLER,
  spalten: SPALTEN[0]!,
  spaltenFuer: (zs) => SPALTEN[normalisiere(zs).protokoll]!,
  ansichten: [{ id: "aufbau", name: "Gerät" }, { id: "oben", name: "Von oben" }, { id: "gonio", name: "Kristall" }],
  auswertungen,
  auswertungGilt: (id, zs) => id === PASSEND[normalisiere(zs).protokoll],
  messbar: (zs) => normalisiere(zs).protokoll !== 0,
  start: START,
  normalisiere: (z) => ({ ...normalisiere(z) }),
  messen(zs): MessErgebnis {
    const z = normalisiere(zs);
    const bis = aufgenommenBis(z);
    if (bis < z.marke) return { ok: false, grund: "Nimm zuerst das Spektrum mit diesen Einstellungen auf, mindestens bis zu deiner Marke." };
    const d = KRISTALLE[z.kristall]!.d, a = ANODEN[z.anode]!;
    if (z.protokoll === 3) return { ok: true, werte: { U: z.U, th: z.marke, d } };
    if (z.protokoll === 2) return { ok: true, werte: { n: z.ordnung, lam: z.linie === 0 ? a.kAlpha : a.kBeta, th: z.marke, d } };
    return { ok: true, werte: { n: z.ordnung, th: z.marke, d } };
  },
  doppelt: (zs, tab, m) => {
    const z = normalisiere(zs);
    const schon = tab.zeilen.some((r) => (z.protokoll === 3 ? r.werte.U === m.U && r.werte.d === m.d : r.werte.n === m.n && r.werte.lam === m.lam && r.werte.d === m.d));
    return schon ? (z.protokoll === 3 ? "Zu dieser Spannung steht schon eine Zeile in der Tabelle." : "Diese Spitze in dieser Ordnung steht schon in der Tabelle.") : null;
  },
  kennzahlen: (zs) => {
    const z = normalisiere(zs);
    return { U: z.U, I: z.I, theta: z.theta, anode: z.anode, kristall: z.kristall, lambdaGrenz: grenzwellenlaenge(z.U), scanBis: aufgenommenBis(z) };
  },
  datenFuer: (zs) => {
    const z = normalisiere(zs);
    return {
      titel: "Gerätedaten anzeigen",
      absaetze: [
        "Netzebenenabstände: LiF $d = 201{,}4\\,\\mathsf{pm}$, NaCl $d = 282{,}0\\,\\mathsf{pm}$. ($1\\,\\mathsf{pm} = 10^{-12}\\,\\mathsf{m}$)",
        "Elementarladung $e = 1{,}602 \\cdot 10^{-19}\\,\\mathsf{C}$, Lichtgeschwindigkeit $c = 2{,}998 \\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$.",
        ...(z.protokoll === 2 ? ["Bekannte Linien, große und kleine Spitze: Molybdän $71{,}1\\,\\mathsf{pm}$ und $63{,}1\\,\\mathsf{pm}$, Kupfer $154{,}2\\,\\mathsf{pm}$ und $139{,}2\\,\\mathsf{pm}$."] : []),
      ],
    };
  },
  erklaerung: {
    titel: "Die Geräte",
    absaetze: [
      "Die **Röntgenröhre** schickt Strahlung durch den **Kollimator**, ein Metallrohr mit schmalen Spalten: So entsteht ein dünnes Bündel.",
      "Der **Kristall** sitzt auf dem **Goniometer**, einem Drehtisch mit Winkelskala. Drehst du den Kristall um $\\theta$, schwenkt das **Zählrohr** um $2\\theta$ mit.",
      "Die Tür aus **Bleiglas** hält die Strahlung im Gerät. Ein Schalter trennt die Spannung, sobald du sie öffnest.",
    ],
  },
  status: (zs) => {
    const z = normalisiere(zs);
    const s = `Röntgengerät mit ${ANODEN[z.anode]!.name}-Anode und ${KRISTALLE[z.kristall]!.name}.`;
    return z.I === 0 ? `${s} Der Röhrenstrom ist null, es kommt keine Strahlung.` : `${s} Die Röhre ist an.`;
  },
};
