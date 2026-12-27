// knobel-k11-scheitel: Schwer zu lenken. b schiebt den Scheitel auf einem Bogen, fest bleibt nur der Schnittpunkt mit der y-Achse. Wer jeder Münze ihr
// b und ihr c zuordnet, macht aus dem krummen Weg einen Stadtplan. Zugzahl und Reihenfolgen rechnet der Generator selbst aus.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type Knopf, KNOEPFE, lenkEinwand, type LenkenBrett, lenkWeg, muenzenZug, nachKnopf, ortText, parabelTerm } from "@schule/luecken/src/content/knobel/art-lenken";
import type { Zelle } from "@schule/luecken/src/content/knobel/typen";
import type { Level, Rng } from "../../types";
import { type Draft, coin, fmt, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// b : 2 + 4, c + 10, dann je Punkt x + 4 und y + 6 (ab 10 Buchstaben): zwei Münzen, vier Münzen, drei Münzen und drei Dornen
const ZWEI = eintraege(`5e5a3c 2j826a 5c3444 5h1368 1j734a 5c3856 6k3c17 1d766c 2h796c 2a615a 5c1348 3f473a 1e263a 3f5914 5f734b 695720 6a5748 2b3965 683463 3h2914 7d4c5b 7e733b 2k7884 696336 3a4924 596656 575347
  355362 1d2539 3b4a25 5e724a 6a6437 2c3a66 375564 5b3343 565246 2a3864 6a3665 2g786b 5g744c 3e4639 3e5813 6b5922 3g5a15 3g483b 5d3545 6i3a15 2i8169 7d723a 3f2712 5f1166 585448 394823 695647
  2j7783 5c583a`);
const VIER = eintraege(`5c724c6448 4d66765a38 4f6c287669 4b20356249 2f4b376670 6h3c604846 5c74662373 294b662867 1g015b143b 2i62536071 2912382556 2a36567167 1f61705b59 7j5a5c113a 3g253a5c67 4957383420 7h2948263c
  58264b3832 1n6c805c4b 2i4b663a6c 3f72116615 8k38271429 6i613b4828 4b365a2a27 3g394c4873 3a66385957 375471485a 5e745a4758 3b67395a58 2a13392657 7i595b1039 2935557066 57254a3731 1h025c153c
  4a35592926 3f384b4772 7g2847253b 1f005a133a 4c2136634a 2g4964386a 5b714b6347 3e374a4671 4e67775b39 2811372455 5f755b4859 8m3a29162b 5d73594657 1g62715c5a 4b593a3622 2j63546172 3e71106514
  385572495b 6j623c4929 6h603a4727 3f24395b66 3e23385a65`);
const DORNEN = eintraege(`5h67384a52462c 4b725a49180c39 3g386511685169 3c67374a23776b 5e114521611463 2d217061365082 3f004b2c321c61 7e3661456a3708 393140214a338c 49654a55377778 5e5254455a116a 6a5549375c0a2c
  5b626655457b88 495a645776603c 4b492513214026 5e74667673128c 6f5868653b805c 4d33564787393b 7g2211265a885c 5e27734b04173a 1g4c28126c018b 59545638572b31 7f5637396c3127 5f662664695606
  2e5a5549561338 59261222116427 6b6357461b592b 4c5341458a037c 2g55646205656a 5c57612479875a 6d6257237a5a39 4f2666116b7b3b 3b63372357591a 2c46226215663a 5a545833018c36 3763464828643b
  6b4332375a7039 3c37643b362a6c 2h5a5c25261538 4c576335286256 5b59667116381b 57656352396114 4d2337282c7829 59556258656a07 4b434132753329 5g62555a697b77 4d3521582a331a 3g11592568583b
  1h76726b645b48 4a637167048177 3a433462696c63 3c5925660a3129 4e465721552938 4e277159132b39 6a484a65307769 1f4935461a676b`);

/** kürzester Weg über alle Münzen, bei dem Münze zuerst die erste ist; null = gibt es nicht */
export function kuerzester(b: Omit<LenkenBrett, "zuege">, zuerst: number): string | null {
  const voll = 2 ** b.muenzen.length - 1, da = ([u, v]: Zelle, [p, q]: readonly number[]) => p === -2 * u && q === v + u * u;
  const nimm = (l: readonly number[], maske: number) => b.muenzen.reduce((m, p, i) => (da(p, l) ? m | (1 << i) : m), maske);
  let front: { l: [number, number]; m: number; w: string }[] = [{ l: b.start, m: 0, w: "" }];
  const war = new Set<number>();
  while (front.length) {
    const neu: typeof front = [];
    for (const { l, m, w } of front) for (const k of KNOEPFE) {
      const z = nachKnopf(l, k);
      if (lenkEinwand(b, z)) continue;
      const maske = nimm(z, m), nr = ((z[0] + 8) * 64 + z[1] + 12) * 16 + maske;
      if (war.has(nr) || (m === 0 && maske !== 0 && maske !== 1 << zuerst)) continue;
      if (maske === voll) return w + k;
      war.add(nr); neu.push({ l: z, m: maske, w: w + k });
    }
    front = neu;
  }
  return null;
}
const WORT: Record<Knopf, string> = { "<": "b − 2", ">": "b + 2", "-": "c − 1", "+": "c + 1" };
/** „2-mal b − 2, 1-mal c + 1“ */
const knopfText = (w: string) => (w.match(/(.)\1*/g) ?? []).map((g) => `${g.length}-mal ${WORT[g[0] as Knopf]}`).join(", ");
/** „y = 3 + 2b“ usw.: Paare, die ein Dorn verbietet */
const verbot = ([u, v]: Zelle) => { const n = v - u * u; return u === 0 ? `c = ${fmt(n)}` : `c = ${n ? `${fmt(n)} ${u > 0 ? "−" : "+"} ` : u > 0 ? "−" : ""}${Math.abs(u) === 1 ? "" : `${Math.abs(u)} · `}b`; };

function erzeuge(level: Level, rng: Rng): Draft {
  const z = [...pick(rng, level === 1 ? ZWEI : level === 2 ? VIER : DORNEN)].map((x) => parseInt(x, 36)), um = coin(rng) ? -1 : 1;
  const punkte = Array.from({ length: z.length / 2 - 1 }, (_, i): Zelle => [um * (z[2 * i + 2] - 4) || 0, z[2 * i + 3] - 6]), anzahl = level === 1 ? 2 : level === 2 ? 4 : 3;
  const grund = { art: "lenken" as const, start: [um * 2 * (z[0] - 4) || 0, z[1] - 10] as [number, number], muenzen: punkte.slice(0, anzahl), ...(level === 3 ? { dornen: punkte.slice(anzahl) } : {}) };
  const wege = grund.muenzen.map((_, i) => kuerzester(grund, i)).filter((w): w is string => w !== null), kurz = Math.min(...wege.map((w) => w.length)), brett: LenkenBrett = { ...grund, zuege: kurz + (level === 1 ? 2 : 1) };
  // je erste Münze ein Weg, der ins Zuglimit passt; die Musterlösung ist einer der kürzesten
  const alle = wege.filter((w) => w.length <= brett.zuege), eigen = pick(rng, alle.filter((w) => w.length === kurz)), stand = (zuege: string) => ({ art: "lenken" as const, zuege });
  const folge = (w: string) => { const wann = muenzenZug(brett, lenkWeg(brett, w)!); return brett.muenzen.map((_, i) => i).sort((a, b) => wann[a] - wann[b]).map((i) => brett.muenzen[i]); };
  const c = ([u, v]: Zelle) => v + u * u, erste = (w: string) => { const m = folge(w)[0]; return `kommt zuerst die Münze ${ortText(m)}, dafür ist c = ${fmt(c(m))}.`; };
  const letzte = pick(rng, brett.muenzen), drei = level === 1 ? { tipp: `Für die Münze ${ortText(letzte)} brauchst du c = ${fmt(c(letzte))}.`, mehr: {} } : tippDrei(alle, eigen, stand, (w) => `In jeder Lösung ${erste(w)}`, (w) => `Bei einer Lösung ${erste(w)}`);
  return knobelAufgabe({
    frage: `Lenke den Scheitel der Parabel in höchstens ${brett.zuege} Zügen über ${level === 1 ? "beide" : level === 2 ? "alle vier" : "alle drei"} Münzen.${level === 3 ? " Kein Dorn darf jemals auf der Parabel liegen." : ""}`,
    regelzeile: "Jeder Knopf ändert $b$ oder $c$ in $f(x) = x^2 + bx + c$. Der Scheitel muss im Bild bleiben.",
    brett, regeln: [{ r: "lenken.muenzen" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 3.6 },
    tipps: [
      level === 1 ? "Drücke mehrmals nur b + 2 oder b − 2. Auf was für einer Linie läuft der Scheitel, und welcher Punkt der Parabel bleibt fest?" : level === 2 ? "Welche Münze liegt wirklich am nächsten? Zähle Züge, nicht Kästchen." : "Welcher Punkt der Parabel bleibt fest, wenn du nur b änderst? Und welche Dornen kommen dir dabei in die Quere?",
      level === 1 ? "Zu jeder Münze gehört genau ein Wert von c. Stimmt er, dann läuft der Scheitel mit b genau über die Münze." : level === 2 ? "Rechne zu jeder Münze b und c aus. Dann ist der Weg von Münze zu Münze leicht zu zählen, und du kannst die beste Reihenfolge suchen." : "Rechne zu jeder Münze das passende b und c aus. Ein Dorn verbietet bestimmte Paare aus b und c, du musst um sie herum.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Was die Knöpfe tun", text: "b ändert den Schnittpunkt mit der y-Achse nicht. Der Scheitel läuft dabei auf einem Bogen, mit c schiebst du ihn nach oben oder unten." },
      { titel: "b und c je Münze", text: "Zu einer Münze (u | v) gehören b = −2u und c = v + u².", rechnung: brett.muenzen.map((m) => `${ortText(m)}: b = ${fmt(-2 * m[0] || 0)}, c = ${fmt(c(m))}`) },
      ...(brett.dornen ? [{ titel: "Dornen", text: "Ein Dorn (u | v) liegt auf der Parabel, wenn u² + b · u + c = v ist. Diese Werte sind verboten.", rechnung: brett.dornen.map((d) => `${ortText(d)}: ${verbot(d)}`) }] : []),
      { titel: "Reihenfolge", text: `Diese Reihenfolge passt: ${folge(eigen).map(ortText).join(", dann ")}.` },
      { titel: "Züge", text: `Vom Start f(x) = ${parabelTerm(brett.start)} aus: ${knopfText(eigen)}. Das sind ${eigen.length} Züge.` },
    ],
    ueberraschung: level === 1 ? "Änderst du nur $b$, läuft der Scheitel selbst auf einer Parabel, und zwar auf $y = c - x^2$." : level === 2 ? "In einem Plan mit $b$ nach rechts und $c$ nach oben ist jeder Zug ein gerader Schritt. Krumm ist nur das Bild." : "Jeder Dorn sperrt im Plan aus $b$ und $c$ eine ganze Gerade. Darum hilft nur ein Umweg.",
  });
}
export const scheitelLenken = raetselBlock("knobel-k11-scheitel", erzeuge);
