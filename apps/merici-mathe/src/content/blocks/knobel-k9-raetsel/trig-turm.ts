// knobel-trig-turm: Wo stand die Kamera? Auf einer Karte die Stelle finden, von der aus ein Foto von Türmen gemacht wurde.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type FotoBrett, type FotoStand, type FotoTurm, nimmAuf, type Aufnahme } from "@schule/luecken/src/content/knobel/art-foto";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock, shuffle } from "../util-knobel5";
import { ort, type P, ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { eintraege, spiegelung } from "./fassungen";

/** Kamera, dann je Turm x, y und Höhe in 10 m; in Stufe 3 am Schluss der fehlende Turm */
const RAETSEL: Record<Level, string> = {
  1: `04755373404 94821373104 a3674325703 84462213761 23012925503 a6015871822 15372865423 01854201252 83911074412 24813402031 05272765414 80422563a11 75314045a23 22031462a64
    83074672203 a6802771133 04755222373 76055a33106 40575222844 95712a31323 24955604573 87a32513034 51932431873 24422573935 04251202804 14835473504 a4862355604 84004961462
    87a52216705 86a22a51233 13574845312 13261752a03 92053302a51 a3901452103 13061a63712 97712a41043`,
  2: `44815105412741 60434924044 70136948916 86702274901 33172144453 52771042371 54331622353 40a31163521 30501645363 45164322521 56063511823 51323273722 41546a36706
    81a26736a53 35053015334 95821664641 41041913461 31107677237 36128171442 63846516a16 74662501322 64a22a68563 77523251924 82a64a31903 31926472906 42232264306 75541564833
    21645241715 52674014032 66361604325 94364876a78 42664348848 a2655423a03 56871702854 95575a75535 54671234252`,
  3: `84273602921004 83203672951074 27032061a34513 04804202161673 26022a24471503 a4961802473204 23072803351a74 a4961204802473 94702373861104 87034513a61a32 a3911872274403
    83203751a72074 20a44011563042 94a21373104702 20a44011042563 81573054a21a52 87034a61a32513 14021302773904 03874111272603 21a54052021573 81601a52573054 23a74803151472
    13051703974372 04161804202673 24321002873a04 27513061a34032 26a24022471503 80044a11a42563 13703051974372 84273602761004 86a51503024a22 93772303a51174 86024a51a22503
    a3911403872274 14302773021904 80044a11563a42`,
};

/** kleinste ganze Striche mit demselben Verhältnis wie die scheinbaren Höhen */
function striche(gross: readonly number[]): number[] {
  const klein = Math.min(...gross);
  for (let k = 1; k <= 6; k++) { const s = gross.map((g) => (g / klein) * k); if (s.every((x) => Math.abs(x - Math.round(x)) < 1e-9)) return s.map(Math.round); }
  throw new Error("Foto ohne ganze Striche");
}

function erzeuge(level: Level, rng: Rng): Draft {
  const z = ziffern(pick(rng, eintraege(RAETSEL[level]))), um = spiegelung(rng, 10, 7), kamera = um(z.slice(0, 2));
  const da = Array.from({ length: (z.length - 2) / 3 }, (_, i): FotoTurm => ({ bei: um(z.slice(3 * i + 2, 3 * i + 4)), hoehe: z[3 * i + 4] })), fehlt = level === 3 ? da.pop()! : null;
  const tuerme = shuffle(rng, da), alle = [...tuerme, ...(fehlt ? [fehlt] : [])], foto = nimmAuf(kamera, alle) as Aufnahme, hoch = striche(foto.gross);
  const brett: FotoBrett = { art: "foto", xMax: 10, yMax: 7, tuerme, bild: foto.reihe.map((n) => ({ turm: n, striche: hoch[n] })), namen: level > 1, ...(fehlt ? { fehlt: fehlt.hoehe } : {}) };
  const loesung: FotoStand = { art: "foto", kamera, turm: fehlt ? fehlt.bei : null };
  const name = (i: number) => `Turm ${"ABCD"[i]}`, weit = (p: P, q: readonly number[]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  // Verhältnis der Entfernungen: echte Höhe durch Höhe im Foto, gekürzt
  const teiler = (a: number, b: number): number => (b ? teiler(b, a % b) : a), paar = (i: number, j: number) => { const a = alle[i].hoehe * hoch[j], b = alle[j].hoehe * hoch[i], g = teiler(a, b); return [a / g, b / g]; };
  const verschieden = [[0, 1], [0, 2], [1, 2]].find(([i, j]) => paar(i, j)[0] !== paar(i, j)[1]), [i, j] = verschieden ?? [0, 1], [a, b] = paar(i, j);
  const verhaeltnis = a === b ? `${name(i)} und ${name(j)} sind gleich weit weg.` : `Die Entfernungen zu ${name(i)} und ${name(j)} verhalten sich wie ${a} zu ${b}.`;
  return knobelAufgabe({
    frage: ["Auf dem Foto sehen alle drei Türme gleich hoch aus. Wo stand die Kamera?", "Von welchem Punkt der Karte wurde dieses Foto gemacht?", `Auf dem Foto sehen alle vier Türme gleich hoch aus, aber der Turm mit ${(fehlt?.hoehe ?? 0) * 10} m fehlt auf der Karte. Setze die Kamera und den Turm.`][level - 1],
    regelzeile: level === 3 ? "Die Kamera und der Turm stehen auf Gitterpunkten. Verdeckte Türme gelten nicht." : "Die Kamera steht auf einem Gitterpunkt am Boden.",
    brett, loesung, formeln: true, ablauf: { dauer: 1.8 },
    regeln: [{ r: "foto.zusehen" }, ...(level > 1 ? [{ r: "foto.reihe" }] : []), { r: "foto.hoehen" }],
    tipps: [
      ["Ein hoher Turm sieht aus der Ferne kleiner aus. Zu welchem Turm muss die Kamera am nächsten stehen?", "Welche Türme stehen im Foto weiter links? Das schließt schon viele Stellen aus.", "Den fehlenden Turm kannst du erst am Schluss setzen. Was verraten die drei anderen?"][level - 1],
      ["Ist ein Turm doppelt so hoch, muss er doppelt so weit weg sein. Vergleiche so die Entfernungen.", "Teile die echte Höhe durch die Höhe im Foto. So erfährst du, welcher Turm wie viel mal so weit weg ist.", "Finde zuerst die Kamera. Dann kennst du die Entfernung des vierten Turms, das Foto verrät die Richtung."][level - 1],
      level === 3 ? `Bei der Lösung steht die Kamera bei ${ort(kamera)}.` : `Bei der Lösung steht die Kamera bei x = ${kamera[0]}.`,
    ],
    weg: [
      { titel: "Was im Foto zählt", text: "Ein Turm wirkt so hoch wie seine Höhe geteilt durch seine Entfernung. Das ist der Tangens des Winkels zur Spitze." },
      { titel: "Zwei Türme vergleichen", text: verhaeltnis },
      { titel: "Die Kamera", text: `Der dritte Turm${level === 2 ? " und die Reihenfolge" : ""} ${level === 2 ? "wählen" : "wählt"} daraus die richtige Stelle aus:`, rechnung: [ort(kamera)] },
      ...(fehlt ? [{ titel: "Der vierte Turm", text: `Er ist ${fmt(Math.round(weit(kamera, fehlt.bei) * 10) / 10)} Kästchen von der Kamera weg und steht im Foto zwischen den richtigen Nachbarn:`, rechnung: [ort(fehlt.bei as P)] }] : []),
    ],
    ueberraschung: ["Für zwei verschieden hohe Türme allein liegen alle passenden Stellen auf einem Kreis.", "Im Foto zählt nur Höhe durch Entfernung, also der Tangens des Winkels zur Spitze.", "Aus einem einzigen Foto lässt sich so ein verschwundener Turm wiederfinden."][level - 1],
  });
}

export const trigTurm = raetselBlock("knobel-trig-turm", erzeuge);
