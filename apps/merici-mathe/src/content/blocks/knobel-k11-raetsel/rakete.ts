// knobel-k11-rakete: Weich gelandet. Wie oft das Triebwerk an ist, legt das Tempo am Ende fest, wann es an ist, die Höhe. Am Stern zählt auch das Tempo.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { flug, type FlugbahnBrett } from "@schule/luecken/src/content/knobel/art-flugbahn";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// Sekunden, Tempo : 10 + 4, Starthöhe : 5, Plattform : 5, dann je Stern Sekunde und Höhe : 5 (ab 10 Buchstaben)
const OHNE = eintraege(`660k 6280 62g0 660c 844k 8480 6600 6244 844c 8448 660g 6240 62c0 8440 6604 84g0 844g 62o0 6608 660o 62k0 7507 7510 750f 7709 73f0 73b0 770d 71t0 770t 82mg 84ma 82ci 648i 86oe 64ig 82ki 82i0
  6460 6428 828i 86ge 8606 8624 842m 64g2 86e8 82a0 6424 64e4 84o4 82gi 84o0 82m0 648m 82e0
  64eg 86km 66ks 75kn 64gi 64i8 7543 64ke 64eo 64ki 64ci 73e7 75gr 62g8 6482 84gs 758j 66co 662e 77en 82a4 6442 6486 8408 62ia 84i6 73k5 666e 752h
  73a7 8286 840c 66em 664k 64c6 842e 6420 752l 738d 736b 82ic 75c3 62i2 6406 6402 646g 62kc 64is 86a4 848k 770h 8242 84g4 644i`);
const STERNE = eintraege(`84g03962 84c03953 84og4o6k 84gg2c59 860m396i 848g2a6i 84c43562 842a355b 84442868 84og3h6e 84oo2s5v 84o03f64 84c02a53 862o264a 84gc2i4k 86ak4g6i 84gg3n6k 84ma3n5h 84ei4m6k 84k84g6c 84ma4k6e
  848k4i6m 86064668 86ig4i6e 84c43d66 86ek3n6m 86oe2s4o 866c3f6e 844g2259 84ok2q6o 828i246e 82a02644 84k82g4a 86ki3p6m 846a2448 84i64g6a 82i03957 82oe2i5d 84em4e6i 848o2a4e 82e42866 84844662
  86ca3f68 84403757 86io2o4s 848k4g6i 84ma2k5h 842e2448 86gm3l5n 82ki2e6e 84ia2g6c 84m22k4g 84g03h64 84m62i55 84cg2a6i 844g3b5d 866o3f5l 84gg4o6k 84o84e6a 84am3d5j
  86g62k6a 842i396g 84im3f6i 860a3d6c 866s2c6o 848k3b5d 860a245b 8448466a 84mq3p5r 84k82m4i 842a3366 848g2a4e 868a2e5h 84o43l5d 84gk3d5d 84go2k5n
  82ms3j6o 866o3h6q 840k4e6i 84kg3h5f 86ag4g6e 84em2i6k 84e63f68 84im3j6k 840s396o 846e2846 82m43d57 82ac3759 84o03h59 84ma3f6c 86ca2g5h 846i3d6k
  82ki2g6k 86g63j5d 84ai285f 82ga2a68 84co2e4g 844k266g 84am286i 86eo3j6q 86oq4q6o 86ki2o6m 868e4a6c 864m2e5n 86204864 84c8486a 82o22e60 86eo3j5l
  862o2c4m 828a3366 86ao2g5p 86cq2g5j 864a2846 824a4468`);
const HALB = eintraege(`850n265f 84802855 83o53g5c 852b3556 84m42i4d 85gl2m5p 852d366b 854l265f 850d386b 858j2a6g 854j284a 83k53a67 83o72i5e 844g336c 83e13655 856h496d 860k4f6h 864e286c 84ck3j6m 84oc4l6g 852h3b6j
  84me2l6c 83i13a65 850d2269 84k83h5d 844o3b6k 83m72i6b 85i94i6c 86oe2s6i 83k32g58 846e395f 842a486c 850f396d 85en4k6l 84ka4f6d 82ac2343 82o63e68 74ma2l5d 83kd4a6a 83in2f6k 84ma4h6d 8428476a
  852d246b 82i62e5b 83o73k6a 85c94h6d 752b3659 85ob2o6f 84g83i6b 862m4d6i 82ga4a68 84g43e68 85gn2k6p 84g42f67 854h276d 85kn3s5s 83md4e6b 84o82n5f 86ak2e5g 84og4l6i
  84a62845 84go2i6n 85gb3j5i 848g3d5e 84o62k67 85ab3b59 74kk3n5n 848i295f 84om3s6p 83gd2g6f 82642245 748a2648 85en3i5j 84662647 7529274b 858l3f5j
  85ob4m6f 85ej3d5g 83gr2g4m 84ee2d6c 85od2r6h 82c02543 85i72i5b 846e2a6g 85a73e6b 83m52g67 85cn2i5m 86eq3p5s 85id2l4i 842a4167 862i2749 82o23e63
  84kk3m5j 85cp4g6l 83kd4g6d 84ec3f6d 83il2f5h 862s3g5o 86cs2i5r 74kc2j4f 84a03663 84g62d4b 84ik2k4l 82ka4968 84482466 840c4468 82m42c47 860e276b
  84kk2h6j 838j285c 756b3a5d 75ap2g5o 854d266c 84mi4j6g`);

/** alle Schaltfolgen, die weich landen */
export function landungen(b: FlugbahnBrett): number[][] {
  let folgen: number[][] = [[]];
  for (let i = 0; i < b.sekunden; i++) {
    const stern = b.sterne.find(([t]) => t === i + 1);
    folgen = folgen.flatMap((f) => Array.from({ length: b.stufen }, (_, s) => [...f, s])).filter((f) => { const { hoehe, tempo } = flug(b, f), h = hoehe[i + 1]; return h >= 0 && (!stern || h === stern[1]) && Math.abs(tempo[i + 1]) <= 10 * (b.sekunden - i - 1); });
  }
  return folgen.filter((f) => flug(b, f).hoehe[b.sekunden] === b.plattform);
}

function erzeuge(level: Level, rng: Rng): Draft {
  const z = [...pick(rng, level === 1 ? OHNE : level === 2 ? STERNE : HALB)].map((x) => parseInt(x, 36));
  const brett: FlugbahnBrett = { art: "flugbahn", sekunden: z[0], tempo: 10 * (z[1] - 4), hoehe: 5 * z[2], plattform: 5 * z[3], sterne: Array.from({ length: (z.length - 4) / 2 }, (_, i): [number, number] => [z[2 * i + 4], 5 * z[2 * i + 5]]), stufen: level === 3 ? 3 : 2, ...(level === 1 ? { tacho: true as const } : {}) };
  const alle = landungen(brett), eigen = pick(rng, alle), stand = (schub: number[]) => ({ art: "flugbahn" as const, schub }), an = eigen.filter(Boolean).length, erster = brett.sterne[0]?.[0] ?? 0;
  const amStern = (f: number[]) => { const v = flug(brett, f).tempo[erster]; return `hat die Rakete am ersten Stern ${v ? `${Math.abs(v)} m/s nach ${v > 0 ? "oben" : "unten"}` : "das Tempo 0"}.`; };
  const satz = (f: number[]) => (level === 1 ? `ist das Triebwerk in Sekunde ${f.findIndex(Boolean) + 1} zum ersten Mal an, insgesamt ${an}-mal.` : amStern(f)), drei = tippDrei(alle, eigen, stand, (f) => `In jeder Lösung ${satz(f)}`, (f) => `Bei einer Lösung ${satz(f)}`);
  const { tempo, hoehe } = flug(brett, eigen), reihe = (l: number[]) => l.slice(1).map((n) => fmt(n)).join("; ");
  return knobelAufgabe({
    frage: level === 1 ? `Schalte das Triebwerk Sekunde für Sekunde an oder aus. Nach ${brett.sekunden} Sekunden soll die Rakete genau auf der Plattform stehen.` : `Schalte das Triebwerk so, dass die Rakete beide Sterne einsammelt und nach ${brett.sekunden} Sekunden auf der Plattform steht.`,
    regelzeile: level === 3 ? "Aus: Das Tempo nach oben sinkt in dieser Sekunde um 10 m/s. Halb: Es bleibt. Voll: Es wächst um 10 m/s." : "Aus: Das Tempo nach oben sinkt in dieser Sekunde um 10 m/s. An: Es wächst um 10 m/s.",
    brett, regeln: [{ r: "flugbahn.landung" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 4 },
    tipps: [
      level === 1 ? "Am Ende muss das Tempo 0 sein. Wie viele Sekunden muss das Triebwerk dafür an sein?" : "Zerlege den Flug an den Sternen. Welche Höhe muss jedes Stück gewinnen oder verlieren?",
      level === 1 ? "Du kennst die Zahl der Sekunden mit Triebwerk. Tausche ein Aus mit einem An und vergleiche, wie sich die Höhe am Ende ändert." : "Wichtig ist nicht nur, wo die Rakete am Stern ist, sondern auch, wie schnell. Probiere dort verschiedene Tempos und rechne von der Plattform zurück.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      level === 1 ? { titel: "Wie oft", text: `Das Tempo ändert sich jede Sekunde um 10 m/s. Damit es am Ende 0 ist, muss das Triebwerk ${an}-mal an und ${brett.sekunden - an}-mal aus sein.` } : { titel: "Höhe je Sekunde", text: "Jede Sekunde ändert die Höhe um das mittlere Tempo dieser Sekunde." },
      { titel: level === 1 ? "Wann" : "Von beiden Seiten", text: level === 1 ? "In jeder Sekunde steigt die Rakete um das mittlere Tempo dieser Sekunde. Früher angeschaltet hebt das Triebwerk sie also weiter." : "Von der Plattform rückwärts und vom Start vorwärts bleiben für das Tempo am Stern nur wenige Werte. Probiere sie der Reihe nach." },
      { titel: "Tempo nach jeder Sekunde in m/s", text: "So geht es auf.", rechnung: [reihe(tempo)] },
      { titel: "Höhe nach jeder Sekunde in m", text: "Daraus ergibt sich die Bahn.", rechnung: [reihe(hoehe)] },
    ],
    ueberraschung: level === 1 ? "Früh anschalten hilft viel, spät wenig: Eine Sekunde früher bringt am Ende genau 20 m mehr Höhe." : level === 2 ? "Jede Landung braucht hier gleich viel Treibstoff. Nur der Zeitpunkt entscheidet, wo die Rakete ankommt." : "Halber Schub kostet halb so viel. Darum braucht jede Landung hier gleich viel Treibstoff.",
  });
}
export const rakete = raetselBlock("knobel-k11-rakete", erzeuge);
