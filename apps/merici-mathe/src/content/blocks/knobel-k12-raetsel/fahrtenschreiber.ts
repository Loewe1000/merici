// knobel-qint-weg: Der Fahrtenschreiber. Die Fläche unter der Tempokurve zwischen zwei Halten ist der Weg, und auf dem Plan passt nur eine Fahrt.
// Fassungen: Plan spiegeln, ohne bekannten Start auch die ganze Fahrt rückwärts.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { etappen, type FahrtenschreiberBrett, frei, laenge, METER, punktText, quer } from "@schule/luecken/src/content/knobel/art-fahrtenschreiber";
import type { Zelle } from "@schule/luecken/src/content/knobel/typen";
import type { Level, Rng } from "../../types";
import { type Draft, coin, pick, raetselBlock } from "../util-knobel5";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// senkrechte Straßen, waagerechte Straßen, fehlende Stücke (Nummer, Nummer, w = nach rechts, s = nach oben), Ecken der Tempokurve (Zeit bis z = 35, Tempo), Start
const MIT_START = eintraege(`01358.0245.02w11w30w.0012225061718092a2b0e1f0.15 123458.0246.01s40w.0012425061718093c3d0e2g2j0.44 04568.1246.01w01s31w32w.001323304270a2d2e0f3g3h0.64
  012347.0346.02w31w.003240618092a2b0c1h1i0.24 014568.0235.21w52s.0031516091a0d2e0f2h2i0.52 023578.01456.11w22w31w42s.00123240518091d1g0h1k1l0.84
  01457.0146.02w13w31s.0011316093a0b1e1f0g2h0.46 02357.1246.10s12w21s32w.00122230527083b0e1f0.04 13458.0156.03w30s32w32s.00115180b1c0d2e0f2i2l0.11
  12468.1246.20w22w30s41s.001141507390a1d1e0g2j2l0.44 134678.01245.21w42w43s53s.00114052627081d1e0g3i3k0.34 02457.1256.11s30w.002340516170a3b0c1e1h0.45
  02347.02345.02s31s42s.0012526081a0c2e0h1l1m0.74 124578.0236.01s41w.002240518190a1e1h0i2l2m0.22 02368.0246.01w11s20s32w.001141506181b0d2f2h0i2k2l0.82
  01367.12456.03s30s43s.002242607292c0d1h1k0l2m0.75 023467.02345.12w20w52s53s.00224051a1b0c1f0g2j2k0.45 14568.12346.20s24w33w.0021407191a0d2f2g0h2i2l0.64
  023567.01346.20w20s33w.0021405262708290a2g2h0.23 013568.01235.01w10w12s13w.00132330627280b2c0e1g0.82 013568.0346.12s30s42w.00113160718190a2d2e0f2h2k0.33
  01578.01245.01s10w.0032728092a0d1e0f2g2h0.71 013468.01246.01s20w31s.00122230417091b1d0e2i2l0.31 124568.1356.10w12s30s40w.00123260728290c2d0f1h0.65
  13468.0356.22s31s.0013233042627082b2e0f1i1j0.43 013468.02456.40s44w.00327280b1c0d2e2f0h2j0.06 01237.02345.00s21w31w41s.001232406181a0d2e0h2k2l0.33
  125678.1356.20w22s30s42w.0011617091b1d0e2f0i2k2l0.83 124578.1356.12s40s41w.0011405490a2d2e0f4g4h0.76 01247.1256.12w21w30s41s.00115180b1c0d3e3f0g2k2l0.15`);
const OHNE_START = eintraege(`02678.01246.03w22s24w30w32w.001240536370a1b0e2f0g2j2m0 13678.01346.00w04w10w11w43s.00125260728290b1d0e2f0h2j2l0 01468.01235.02w13w33s.00122031607191c0d2g2h0i3l0
  01368.12456.11w22s23s.002340526270a1b0c2f2g0h1k1l0 014678.12356.11s22w31s43w52s.0021405161708292a0d2e2f0g2l2m0
  01568.01356.10w20w31s32w32s40s.001242506383b0c1d1e0f1h1k0l2m0 034567.12456.00w02s32s40s43w50s.001222304353607280b3d3e0f1j1m0
  01378.01245.01s10w13w20s23s31s.001222506282b0e1f0h1j0k2l2m0 13578.02346.01w11s12w22s32w.0011405363708292a0b2c0d2i2j0
  02568.02346.02w02s10s11w12w22s.00122031617082b0c2g2h0i3l0 12368.01256.02s04w12w31w31s.001121305282a0b2c2d0f1h1j0k3l3m0
  123468.01256.01w03w10w30s52s.002140618092a2b0d3f3h0i3l0 01238.01346.03w04w11w22s34w.001140526091b1c0d3e3f0g3j3k0 01378.01256.20s23w33s.00122053607292a0b1e1f0i2l2m0
  034678.02345.00w10w11w22s33s41s.0012203242506282b0c2d2g0h1k0 13578.01345.12s13w22s33w34w.0013233043708292a0c1e0h3j3k0
  123568.01345.02s24w32w34w.00127280a2c0d2e0f2g2h0i3j3k0 13678.12346.12w12s40s.001242506292c0e2g0h2i2j0k3l3m0 013568.01345.12w23w24w33s41w.002232506190a3c3f0g2h2i0j2k2l0
  01357.13456.01w22w24w31s.001323304272a0b1c1d0f1h1j0k2l0 04567.12356.14w30w41s43s.001141506390c2d0e2f0g2k2l0 02458.01256.00s10s11s13s20s.003140638091b1e0f1g1h0i2l2m0
  02567.01345.03s10w12w24w30s31w.0013233061708292a0d2e2f0i2l2m0 13678.01346.01s21w22s24w32w.003240526093b3c0e1g1i0j2l2m0
  023578.01236.12s13w14w23s31s41w.003140538390a1d0g2i2j0k3l3m0 012458.01456.20s30w31w31s42s44w.001140526083a3c0f3g0h2i2j0 12368.03456.10s12s31s.00124270a2b0c2d0e3f3g0j3l3m0
  012578.01346.11w11s30s31s.0021405171a0c2e2g0h3k0l2m0 012378.01346.00w21w22s31s.0012425061718092a0c2d2f0g1i1l0 03568.01346.00w01s03w20s22s33w.00122043638092a0b3c3d0g1i1j0`);
const OHNE_MASSSTAB = eintraege(`024568.01346.11s12w33w42w42s.0022324053637081b0c2e0f1g1h0i2j0 123568.01345.12s13w23s33w33s50s.003140527290a1b1e0g1i0j2m0n1o0
  023678.13456.22w23s50s.0013203252608292a0b1c0d1e1h0i2j2n0 024678.03456.01w22s40s.00122260718091a0b1c1f0g2h2i0k2n0
  012357.01256.10s11w23s32w52s53s.00223240718190a2b0c1d0e1h1i0k2n0 013578.01235.21s42s50s.001120627092a2c0e1g0h1i0k2l0 034567.02356.21w34w43w.0021407282a0b2d0e1f0h3j0k2m2n0
  034568.01456.14w22s40s41w44w51s.00123052607290a3b3c0d1h1i0j1k0 134678.01346.02w23s30s41w51s53s.00112051617082b0c1f0g2h0k2l2m0
  124568.02456.02s11s12s31s40s44w.00132041607282c0e1g1i0j1k0l1m1n0 135678.02346.00w40s51s.00123042526091a0b1c1d0e1f0i2j2l0
  125678.01236.01w02w22s31w.00132051617092b2c0d2f2g0h2j2l0p2q0 124578.01245.00w20w20s21w23s.00112032526071a1d0e1f0g1h0i1k1l0
  012357.02346.01s03s12w12s34w43s.0022325062708190a1b1c0f1g1h0k3l0 013578.01256.04w20s21w41s51s.0021416091a1b0c2d2f0i1j0k2l2o0p1q0
  013457.01456.01w02s03s13s22s23w.00124062728091b1e0f1g0j1k0l2n2o0 123568.12346.01s14w32s33s40w41w.001140516092b0c2d2e0f1g0h2k0
  035678.01236.00s02s10s43w.004250617092a0b1c0d2e2i0k1m1o0 012467.01256.01w02s11s13w30w52s.001240536091a0b1c0e1h1j0k1n0
  035678.01245.11s30w42w.001141708190a2b2c0d2e2g0h2i0k1m0 134678.02345.02w10s11s23w23s.0011516091a0b3c3d0e2f0h2i0k1m1o0
  034578.02456.03s11w11s32w42s50s.001120326072b0e1f0h1i1k0n2o0 023678.03456.02w23s40s.00124051607180b1d1e0f2g2i0j1m0
  123568.01456.01w10w40s44w.0011316071b1c0d1g0h1i0j3k0l1m0 012357.01256.21w24w34w42w42s53s.002240518091a1b0c2d2f0h1j1l0m1n0
  124578.02456.12w12s22s30w41s44w.0011203140518190a2c2e0f1g1h0k1m1n0 023468.01345.13s20s34w42w51s.0011405290b1d0e1f0h2i2j0k2l2m0
  015678.01235.02w14w22w31w31s.001240718091a0b1c0e3g0h1k1l0 013467.01345.01w14w23w24w32w44w.0012304150627082c0d1e1h0k2l0
  012348.02356.31s32s33w.002230617180a2b2d0g1i1j0l2m2n0o2p2q0`);

/** alle Fahrten, die zur Kurve passen */
export function fahrten(b: FahrtenschreiberBrett): number[][] {
  const f = etappen(b.tempo).map((e) => e.flaeche), n = b.xs.length * b.ys.length, out: number[][] = [];
  const weiter = (w: number[]) => {
    const i = w.length - 1, l = w[i], erste = i ? laenge(b, w[0], w[1]) : 0;
    if (i === f.length) { out.push(w); return; }
    for (let k = 0; k < n; k++) if ((!i || quer(b, w[i - 1], l) !== quer(b, l, k)) && (b.meter ? laenge(b, l, k) * b.meter === f[i] * METER : !i || laenge(b, l, k) * f[0] === erste * f[i]) && frei(b, l, k)) weiter([...w, k]);
  };
  (b.start === undefined ? Array.from({ length: n }, (_, k) => k) : [b.start]).forEach((k) => weiter([k]));
  return out;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const [x, y, luecken, kurve, s] = pick(rng, level === 1 ? MIT_START : level === 2 ? OHNE_START : OHNE_MASSSTAB).split("."), um = coin(rng), hoch = coin(rng), zurueck = level > 1 && coin(rng);
  const spiegle = (l: number[], an: boolean, max: number) => (an ? l.map((n) => max - n).reverse() : l), xs = spiegle([...x].map(Number), um, 8), ys = spiegle([...y].map(Number), hoch, 6), paare = kurve.match(/../g)!.map(([t, v]): Zelle => [parseInt(t, 36), Number(v)]), ende = paare.at(-1)![0];
  const fehlt = (luecken.match(/.../g) ?? []).map(([a, b, r]) => `${um ? xs.length - 1 - +a - (r === "w" ? 1 : 0) : a}${hoch ? ys.length - 1 - +b - (r === "s" ? 1 : 0) : b}${r}`);
  const brett: FahrtenschreiberBrett = { art: "fahrtenschreiber", xs, ys, fehlt, tempo: zurueck ? paare.map(([t, v]): Zelle => [ende - t, v]).reverse() : paare, ...(s ? { start: ys.indexOf(hoch ? 6 - +s[1] : +s[1]) * xs.length + xs.indexOf(um ? 8 - +s[0] : +s[0]) } : {}), ...(level < 3 ? { meter: 100 } : {}) };
  const weg = fahrten(brett)[0], wege = etappen(brett.tempo).map((e) => e.flaeche * METER), lang = Math.max(...wege), i = wege.indexOf(lang), meter = wege[0] / laenge(brett, weg[0], weg[1]);
  return knobelAufgabe({
    frage: level === 1 ? "Der Fahrtenschreiber hat das Tempo eines Autos aufgezeichnet. Zeichne seine Fahrt ab S in den Plan." : level === 2 ? "Der Fahrtenschreiber hat das Tempo eines Autos aufgezeichnet. Wo ist es losgefahren und wohin? Zeichne die Fahrt in den Plan." : "Auf diesem Plan fehlt der Maßstab, und niemand weiß, wo das Auto losgefahren ist. Zeichne die Fahrt in den Plan.",
    regelzeile: `Das Auto hält bei jedem Abbiegen und sonst nie.${level < 3 ? " Ein Kästchen im Plan ist 100 m breit." : ""}`,
    brett, regeln: [{ r: "fahrtenschreiber.biegt" }, { r: "fahrtenschreiber.laenge" }], loesung: { art: "fahrtenschreiber", weg }, formeln: true, ablauf: { dauer: 4 },
    tipps: [
      "Lange unterwegs heißt nicht weit gefahren. Wo steckt im Tempobild der Weg?",
      level === 1 ? "Bestimme den Weg zwischen je zwei Halten und verfolge dann alle Möglichkeiten auf dem Plan. Vergiss links und rechts nicht." : level === 2 ? "Bestimme alle Wege zwischen den Halten. Suche dann den seltensten auf dem Plan und verfolge die Fahrt von dort in beide Richtungen." : "Den Maßstab brauchst du nicht. Vergleiche die Wege miteinander: Welcher ist doppelt oder dreimal so lang wie ein anderer?",
      level === 1 ? `Das Auto hält zuerst bei ${punktText(brett, weg[1])}.` : `${wege.filter((w) => w === lang).length === 1 ? "Der längste Weg" : "Ein besonders langer Weg"}, Etappe ${i + 1}, führt von ${punktText(brett, weg[i])} nach ${punktText(brett, weg[i + 1])}.`,
    ],
    weg: [
      { titel: "Weg im Tempobild", text: "Die Fläche unter der Tempokurve zwischen zwei Halten ist der gefahrene Weg. Ein Kästchen ist dort 10 s breit und 5 m/s hoch, das sind 50 m." },
      { titel: "Etappen", text: wege.map((w, k) => `Etappe ${k + 1} ist ${w} m lang.`).join("\n") },
      { titel: "Auf dem Plan", text: `Es passt nur eine Fahrt${level === 3 ? `, ein Kästchen im Plan ist dann ${meter} m breit` : ""}. Sie führt über:\n${weg.map((k) => punktText(brett, k)).join(", ")}` },
    ],
    ueberraschung: level === 1 ? "Das Tempo allein hat genügt. Eine Karte und die Fläche unter einer Kurve verraten den Ort." : level === 2 ? `Von ${xs.length * ys.length} Kreuzungen kam nur eine als Start infrage, verraten hat sie die Fläche unter der Kurve.` : `Den Maßstab hast du nebenbei gefunden: Ein Kästchen ist hier ${meter} m breit.`,
  });
}
export const fahrtenschreiber = raetselBlock("knobel-qint-weg", erzeuge);
