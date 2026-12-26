// Neue Tage fürs Zufallslevel. Damit keine Lieblingsanlage fast immer reicht, wird zuerst gewürfelt, wie die beste Anlage aussehen soll.
import { wuerfel } from "../../spielwerk/zufall.js";
import { LIEBLING, rechnet } from "./kinder.js";
import { bestes, istHund, rangliste, rechne, tafel, KOFFER } from "./regeln.js";

const QUOTEN = {
    bello: [[80, 10], [80, 20], [70, 20], [70, 10], [90, 20]],
    mimi: [[90, 40], [100, 50], [90, 30], [100, 40], [100, 60]],
    otto: [[50, 0], [60, 10], [50, 10], [40, 0]],
    rosi: [[10, 60], [10, 70], [20, 80], [10, 80], [0, 60]],
  },
  PREISE = [[10, 2], [10, 3], [10, 4], [20, 4], [20, 5], [20, 6], [20, 8], [20, 8]],
  // Bauweisen: Wo steht der zweite Hund, und wird im anderen Ast aufgemacht?
  BAU = ["ein Hund bellt", "ein Hund still", "hinter bellt", "hinter still", "hinter bellt", "hinter still", "beide"];

export function bauweise(an) {
  const b = istHund(an.b),
    s = istHund(an.s);
  if (b && s) return "beide";
  if (b) return "hinter bellt";
  if (s) return "hinter still";
  return an.b === "auf" && an.s === "zu" ? "ein Hund bellt" : an.s === "auf" && an.b === "zu" ? "ein Hund still" : "eine Sorte";
}

/** { lohn, auf, nase, strafe, zwei, geheim, gestern, hunde, tage, ziel, best } */
export function neueLage(saat) {
  const z = wuerfel(saat),
    // Hinter „beide“ gibt es wenige gute Tage, darum würde sonst sehr lange gesucht
    wunsch = z.wahl(BAU),
    allein = wunsch.startsWith("ein Hund"), // nur an diesen Tagen darf ein Hund genügen
    liebling = z.zahl() < 0.15; // ab und zu darf auch eine Lieblingsanlage passen, sonst wäre das selbst ein Hinweis
  let not = null;
  for (let i = 0; i < 4000; i++) {
    const [lohn, auf] = z.wahl(PREISE),
      namen = z.mische(Object.keys(QUOTEN)).slice(0, 3),
      geheim = z.zahl() < 0.4,
      lage = {
        lohn, auf, nase: 1, zwei: true, strafe: z.wahl([0, 0, 5, 10]), geheim,
        hunde: Object.fromEntries(namen.map((n) => [n, z.wahl(QUOTEN[n])])),
        tage: [{ kaese: 100 * z.ganz(1, 5) }],
      },
      tag = { ...lage, kaese: lage.tage[0].kaese },
      { wert: best, anlage } = bestes(tag);
    if (best < 200 || (i < 2500 && bauweise(anlage) !== wunsch)) continue;
    const l = rangliste(tag),
      ziel = rundesZiel(best),
      gute = l.filter((x) => x.wert >= ziel).length,
      lieb = Object.values(LIEBLING).some((f) => rechne(tag, f(tag)).summe >= ziel);
    if (!allein && bestes({ ...tag, zwei: false }).wert >= ziel) continue;
    if (gute > 4 || (lieb && !liebling)) continue;
    if (geheim) {
      // Der Hund von gestern muss die Käsezahl verraten: aus den Funden oder aus der Zahl der verbellten Koffer
      const hund = z.wahl(namen),
        [p, q] = lage.hunde[hund];
      if (p === q || p === 0 || p === 100) continue;
      lage.gestern = { hund, funde: z.zahl() < 0.5 };
    }
    lage.ziel = ziel;
    lage.best = best;
    not ??= lage;
    if (rechne(tag, rechnet(tag)).summe >= ziel || z.zahl() < 0.25) return lage;
  }
  return not;
}
/** glatte Zahl knapp unter dem Bestwert */
export function rundesZiel(best) {
  const schritt = best < 600 ? 10 : best < 2000 ? 50 : 100;
  return Math.floor((best * 0.955) / schritt) * schritt;
}
/** Aushang von gestern: eine Tafel mit Lücken */
export function aushang(lage, tag) {
  const g = lage.gestern;
  if (!g) return null;
  const t = tafel(tag.hunde[g.hund], tag.kaese, KOFFER - tag.kaese),
    b = t.bk + t.ba;
  return { hund: g.hund, bk: g.funde ? t.bk : null, ba: g.funde ? t.ba : null, b, sk: null, sa: null, s: KOFFER - b };
}
