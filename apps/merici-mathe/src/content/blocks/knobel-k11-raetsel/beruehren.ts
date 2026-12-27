// knobel-k11-beruehren: Nur berühren. Gleitet eine Parabel an einer Geraden entlang, wandert ihr Scheitel parallel zu ihr. Aus dem Suchen in der Fläche wird
// ein Suchen auf Linien. Aus jedem Eintrag werden vier Fassungen: gespiegelt an der y-Achse und an y = 1 (dann tauschen oben und unten offen).
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { beruehrt, FELD, geradenTerm, gleitTerm, type GleitenBrett } from "@schule/luecken/src/content/knobel/art-gleiten";
import { ortText } from "@schule/luecken/src/content/knobel/art-lenken";
import type { Zelle } from "@schule/luecken/src/content/knobel/typen";
import type { Level, Rng } from "../../types";
import { type Draft, coin, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// je Gerade y = mx + n zwei Zeichen: m + 3 und n + 17 (ab 10 Buchstaben)
const FUENF = eintraege(`1e1i2h3i5a 1n3j4e4g5b 2a3f4c4i5a 1l2i3d3h59 191d2e3d5h 2d3c3g4h5k 1b1h2g3j4h 1g2a3e4a4g 1h3j4f595d 1h2b2j3f4h 1i3c4c4f5a 191h2g3d59 1d2a3h4e5d 1f2k3j4g4i 2b3h4f4l5b 2a2e3e4g5e
  1e2a3c4e5a 1b2c3h5f5l 2i3h4i5f5h 1b2e3f3j4m 1h2g3d4i5l 1i2g3c4e5e 2d2f3h4h4j 1d1p3h4a4g 1f1h2g3d4c 192b3h4l5h 1g1k2k3i5c
  1i3c3i4f4h 1c1o2m3i3k`);
const SIEBEN = eintraege(`2c2o3f3l4k5f5l 2b2n3d3l4d5b5n 1q2d3e3i4h5a5i 1r2n3h3l4i4l5h 1b1f2e2g3f3j4q 2d3g3k4h4k5g5m 1g2p3g3k4d4h5g 1d1p2e2m3l4a4m 1k1q2j2n3g4b4n 191p2d2l3f4j5d 192j3j4h4l5j5l
  1i2i3g3k4l4o5o 1i2e2i3e3k4c4o 2c2o3g4i4m5i5o 1f2g2k3j4c4k5n 1g2h3g3k4d4g5e 1f1n2h3h3l4n5b 1e1m2g2k3g3k4e 1l2p3j3n4f4n5p 2b2n3d3j4d4h5h 1f2g3f3n4c4i5f 2i3i3m4g4j5c5i
  1q2e2m3g3k4k5e 1l2c2k3l4k4o5l 2c2o3c3i4a4e5c 1k2c2k3i3m4m4q
  1j2d2l3e4h4j5f 191i2d2g3f4f4i 1c2l3f3g4f595c 1h1i3k3l4k4o5h`);
const ACHT = eintraege(`1b1k2i2k3e3h4e5f 1m2a3c3i4d4f5a5g 1k2c3g3i4b4e4m5c 191f2i3f3h4a4i5b 1c2b2f3i4f4j5k5q 1a2e2g3e3g4i5a5k 1m2j2m3e3j4e4g5g 1d2b2l3j4d4h595h
  1j2i2k3g3j4a5b5f 1h2a2h2j3e3j4j5g 191l2c2e3d3h4a4c 1c1l2e3f3h4c4i5j 1b2d3e3h4b4j5f5m 1b1j2a2e3d3f4a4e 191j2d2j3j4d5d5p 1d2e3j4g4i5d5h5n 1q2b2e2n3i4k4n5k
  2b2h2k3i4e4h4j5h 1c2b2e3h4c4i4l5g 1b2e3e3h4e4h595i 1d1h2f3f3j4b4j4l 1j2a2j3c4d4f5a5g 1b1e1o2f2m3i4b4h
  1a2d2e3d3i4d5a5i 1e2a2h3i4c4i5e5g 1k2l3b3e4d4h5d5e 1a1e2c2h3d4d4h5b 1g1n2c3g3l4g5b5f 1c1h2h3i3k4h5d5i 1a2f2g3d4e4m5c5d 1b1e2h3i3l4h4j5g 1b1g2h3d3i4d4j5i 191j2b3f3l4f4h5f 1a2f2o3f3m4i4j5l 1g1i2f2j3e3k5a5g 1e1h2h2k3k4h5d5e 191b2c3e4e4f5b5e`);

/** alle Lösungen; gleich geöffnete Parabeln dürfen tauschen, das zählt nur einmal */
export function loesungen(parabeln: readonly number[], geraden: readonly (readonly number[])[]): Zelle[][] {
  const voll = 2 ** geraden.length - 1, out: Zelle[][] = [];
  const lagen = [1, -1].map((o) => { const da: { p: Zelle; m: number }[] = []; for (let d = FELD.xMin; d <= FELD.xMax; d++) for (let e = FELD.yMin; e <= FELD.yMax; e++) { const m = geraden.reduce((s, g, i) => (beruehrt(o, [d, e], g) ? s | (1 << i) : s), 0); if (m) da.push({ p: [d, e], m }); } return da; });
  const weiter = (i: number, ab: number, maske: number, w: Zelle[]) => {
    if (i === parabeln.length) { if (maske === voll) out.push(w); return; }
    // die erste offene Gerade muss jemand berühren: ohne Reihenfolge der gleich geöffneten Parabeln
    const da = lagen[parabeln[i] > 0 ? 0 : 1];
    for (let k = parabeln[i] === parabeln[i - 1] ? ab : 0; k < da.length; k++) if (i < parabeln.length - 1 || (maske | da[k].m) === voll) weiter(i + 1, k, maske | da[k].m, [...w, da[k].p]);
  };
  weiter(0, 0, 0, []);
  return out;
}
const WORT = ["", "", "zwei", "drei", "", "fünf", "", "sieben", "acht"];

function erzeuge(level: Level, rng: Rng): Draft {
  const e = pick(rng, level === 1 ? FUENF : level === 2 ? SIEBEN : ACHT), z = [...e].map((x) => parseInt(x, 36)), quer = coin(rng) ? -1 : 1, wurf = coin(rng);
  // die Gerade y = 0 läge unsichtbar auf der x-Achse: 3h ist y = 0, 3j wird es beim Spiegeln an y = 1
  const waagerecht: string[] = e.match(/../g) ?? [], kopf = waagerecht.includes("3h") || (wurf && !waagerecht.includes("3j"));
  const geraden = Array.from({ length: z.length / 2 }, (_, i): [number, number] => { const m = quer * (z[2 * i] - 3), n = z[2 * i + 1] - 17; return kopf ? [-m || 0, 2 - n || 0] : [m || 0, n]; }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const o: 1 | -1 = kopf ? -1 : 1, parabeln: (1 | -1)[] = level === 1 ? [o, o] : level === 2 ? [1, -1] : [o, o, o];
  const brett: GleitenBrett = { art: "gleiten", parabeln, geraden, start: level === 3 ? [[-5, 1], [0, 1], [5, 1]] : [[-4, 1], [4, 1]] };
  const alle = loesungen(parabeln, geraden), eigen = pick(rng, alle), stand = (scheitel: Zelle[]) => ({ art: "gleiten" as const, scheitel }), nr = Math.floor(rng() * parabeln.length);
  // ein Scheitel, der in jeder Lösung vorkommt, sonst „Bei einer Lösung …“
  const fest = eigen.findIndex((p, i) => alle.every((l) => l.some((q, k) => parabeln[k] === parabeln[i] && q.join() === p.join()))), i = alle.length === 1 ? nr : fest < 0 ? 0 : fest;
  const art = (k: number) => (level === 2 ? `Die nach ${parabeln[k] > 0 ? "oben" : "unten"} offene Parabel` : "Eine Parabel"), sagt = (l: Zelle[]) => `${art(i)} hat ihren Scheitel bei ${ortText(fest < 0 ? l[i] : eigen[i])}.`;
  const drei = tippDrei(alle, eigen, stand, sagt, (l) => `Bei einer Lösung hat eine Parabel ihren Scheitel bei ${ortText(l[0])}.`);
  const an = (k: number) => geraden.filter((g) => beruehrt(parabeln[k], eigen[k], g)).map(geradenTerm);
  return knobelAufgabe({
    frage: `Schiebe die ${WORT[parabeln.length]} Parabeln so, dass jede der ${WORT[geraden.length]} Geraden von mindestens einer Parabel berührt wird.`,
    regelzeile: "Berühren heißt: genau ein gemeinsamer Punkt. Eine Parabel darf andere Geraden dabei schneiden.",
    brett, regeln: [{ r: "gleiten.alle" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 3 },
    tipps: [
      "Schiebe eine Parabel an eine einzige Gerade. Wohin kannst du sie weiterschieben, ohne dass sie die Gerade loslässt?",
      "Der Scheitel darf parallel zur berührten Geraden wandern. Lass die Parabel so gleiten, bis sie noch eine zweite und dritte berührt.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Entlanggleiten", text: "Berührt eine Parabel eine Gerade, dann kann ihr Scheitel parallel zu dieser Geraden wandern und sie berührt weiter. So gleitet sie an der ersten Geraden entlang bis zur nächsten." },
      { titel: "Wo der Scheitel liegt", text: `Berührt die Parabel die Gerade y = mx + n, dann liegt ihr Scheitel auf ${level === 2 ? "einer dieser Geraden" : "dieser Geraden"}.`, rechnung: level === 2 ? ["nach oben offen: y = mx + n + m²", "nach unten offen: y = mx + n − m²"] : [`y = mx + n ${o > 0 ? "+" : "−"} m²`] },
      ...eigen.map((p, k) => ({ titel: `Scheitel ${ortText(p)}`, text: `Diese Parabel berührt ${an(k).length} Geraden.`, rechnung: [gleitTerm(parabeln[k], p), `berührt: ${an(k).join("; ")}`] })),
    ],
    ueberraschung: level === 1 ? "Alle Parabeln dieser Form, die eine bestimmte Gerade berühren, haben ihre Scheitel auf einer Parallelen zu ihr." : level === 2 ? "An einer schrägen Geraden wandern beide Scheitel auf Parallelen, der eine darüber, der andere darunter." : "Wo sich zwei dieser Parallelen kreuzen, berührt die Parabel gleich zwei Geraden. Es genügt also, die Kreuzungen abzusuchen.",
  });
}
export const beruehren = raetselBlock("knobel-k11-beruehren", erzeuge);
