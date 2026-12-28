// knobel-fair-wuerfel: Sichere Sache. Einzelne Lose sind billiger als ihr Erwartungswert. Wer sie so zusammenstellt, dass keine Zahl zu kurz kommt, gewinnt
// bei jedem Wurf.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { einsatz, gewinne, losName, losText, type LoseBrett, loseLoesungen, treffer } from "@schule/luecken/src/content/knobel/art-lose";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";

// Je Los die Augenzahlen, am Ende der Preis. Der Generator vertauscht Augenzahlen und Reihenfolge, die Lösungen sucht er selbst.
const LISTE = [
  "122 231 361 1242 1353 2342 2452|132 351 1263 1452 2352 3462 3562|131 341 461 561 2453 3562 4562|231 262 1243 1452 2562 3452 12464|142 161 241 352 362 461 14563|151 231 1232 1263 1363 3462|142 151 2452 3452 3462 24563 34562|132 241 561 1262 2452 4563 12453|231 252 341 351 1242 4562 12354|351 361 1363 1462 2362 2462 4563|122 152 351 1363 1452 3452 24563|161 341 361 1342 2353 12364 14563|361 452 561 1232 1362 2352 12352|141 251 462 1243 1362 1452 4562|232 241 461 1353 2352 3452 13453|141 162 262 352 1262 2362 3462|341 1252 1343 1562 2352 13464 14564|162 1232 2352 2453 3462 3562 13563|231 242 561 1463 2342 4562 12454|141 161 562 1453 2352 2453 24562|151 461 562 1363 2352 3462|242 362 451 1352 3453 3462 12342|132 141 361 1233 1462 2452 3462|261 1342 1463 2462 4563 14562 23564|1262 1343 1463 2362 3562 12454 13563|132 242 561 1252 1452 2343 3452|121 131 142 561 1252 1452|141 242 561 1252 1362 1463 2462|141 241 451 461 2343 2352 3452|161 451 1262 1363 1463 2362 3462",
  "453 1232 2462 2562 12464|342 463 1252 3562 12355|242 461 1363 2353 12563|121 132 143 2463 3562|161 561 2453 3453 23563|161 1243 1264 2363 3452|141 353 452 2363 12563|1253 1343 1363 2342 3562|351 1263 1454 2342 3462|131 143 151 2562 3463|1252 1362 2454 4562 13453|242 352 1362 2364 14563|122 353 3462 3562 24563|461 1354 2352 2562 12453|241 1254 1342 1563 2362|122 461 1452 3563 13453|122 231 1462 4563 12453|361 1244 1453 2452 3464|131 1263 1453 2562 3453|362 1243 1252 2452 4562|251 1344 1364 1563 3462|163 352 563 1242 3462|131 2463 3454 3562 12353|241 1343 1563 2464 3562|231 1352 1452 3564 13463|252 362 1342 1362 2462|351 452 462 1264 12343|453 562 1232 1462 2363|231 1453 1463 3462 4563|161 1234 1254 2342 3453",
  "131 142 1452 2353 3564|451 1233 1264 2463 14563|123 141 231 2452 2564|233 1364 2352 3454 12353|462 1462 2344 2562 3452|122 343 1252 2562 12344|151 242 2564 12563 23453|1254 1262 1452 3563 14563|1242 2352 2463 3462 23453|1254 1262 1342 1464 13564|561 1464 2352 2563 12453|151 463 12464 24563 34564|122 361 3462 13453 23465|141 241 2344 3452 4562|342 561 1363 2562 34564|131 1243 1364 3453 12353|251 341 1354 3562 13453|1342 2453 2462 4563 13464|141 361 1462 2463 13565|341 1243 1352 3464 4562|1234 1262 2454 12464 13463|351 2343 3453 3462 13564|561 1234 1363 3452 3564|363 2464 3564 4562 13563|161 1463 2354 3564 4562|121 142 2344 3464 23453|1243 1463 4562 13463 14564|151 252 361 452 562|151 233 351 1253 1464|261 1234 1362 1454 3463",
].map((s) => s.split("|"));
const MAL = ["", "einmal", "zweimal", "dreimal"], GRENZEN = [[0, 1], [0, 3], [-2, 2]];

function erzeuge(level: Level, rng: Rng): Draft {
  const augen = shuffle(rng, [1, 2, 3, 4, 5, 6]), [von, bis] = GRENZEN[level - 1];
  const lose = shuffle(rng, pick(rng, LISTE[level - 1]).split(" ")).map((s) => { const z = ziffern(s); return { zahlen: z.slice(0, -1).map((a) => augen[a - 1]).sort((a, b) => a - b), preis: z.at(-1)! }; });
  const brett: LoseBrett = { art: "lose", lose, auszahlung: 6, von, bis }, alle = loseLoesungen(brett), stueck = (l: number[]) => l.reduce((s, n) => s + Math.abs(n), 0), eigen = alle.reduce((a, b) => (stueck(b) < stueck(a) ? b : a));
  const satz = (wo: string, i: number, n: number) => (level === 1 ? `Zu ${wo} Lösung gehört das Los ${losName(lose[i])}.` : `Bei ${wo} Lösung ${n < 0 ? "verkaufst" : "kaufst"} du das Los ${losName(lose[i])} ${MAL[Math.abs(n)]}.`);
  // ein Los, das in allen Lösungen gleich oft vorkommt, sonst zu jeder Lösung ihr häufigstes
  const fest = lose.findIndex((_, i) => eigen[i] !== 0 && alle.every((l) => l[i] === eigen[i])), viel = (l: number[]) => l.reduce((a, n, i) => (Math.abs(n) > Math.abs(l[a]) ? i : a), 0);
  const drei = tippDrei(alle, eigen, (zahl) => ({ art: "lose", zahl }), (l) => (fest < 0 ? l.join() : satz(alle.length > 1 ? "jeder" : "der", fest, l[fest])), (l) => satz("einer", viel(l), l[viel(l)]));
  const zeilen = lose.flatMap((l, i) => (eigen[i] ? [level === 1 ? `Los ${losName(l)} für ${l.preis} €` : `${losText(l, eigen[i])}, je ${l.preis} €`] : [])), preis = einsatz(brett, eigen), g = gewinne(brett, eigen);
  return knobelAufgabe({
    frage: `Ein Los bringt 6 €, wenn die gewürfelte Zahl darauf steht. ${level === 3 ? "Kaufe und verkaufe" : "Kaufe"} Lose, sodass du bei jeder Zahl Gewinn machst.`,
    regelzeile: ["Jedes Los gibt es nur einmal.", "Jedes Los gibt es bis zu dreimal. Der Preis gilt je Los.", "Wer ein Los verkauft, bekommt den Preis und zahlt die 6 €. Jedes Los bis zu zweimal."][level - 1],
    brett, regeln: [{ r: "lose.sicher" }], loesung: { art: "lose", zahl: eigen }, formeln: true, ablauf: { dauer: 3.6 },
    tipps: [
      "Ein Los mit drei Zahlen bringt im Mittel 3 €. Vergleiche das mit dem Preis, auch bei den anderen Losen.",
      ["Günstige Lose allein reichen nicht. Auf deinen Losen darf keine Zahl fehlen, und möglichst wenige sollen doppelt sein.", "Jede Zahl darf mehrmals vorkommen. Keine soll seltener vorkommen als die anderen, zum Beispiel jede zweimal.",
        "Verkaufe, was zu teuer ist, und kaufe, was zu billig ist. Dann gleiche aus, bis alle sechs Zahlen etwa gleich gut wegkommen."][level - 1],
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Was ein Los wert ist", text: "Jede Zahl auf einem Los bringt mit Wahrscheinlichkeit $\\frac{1}{6}$ die 6 €, im Mittel also 1 €. Ein Los ist so viel wert, wie Zahlen darauf stehen." },
      { titel: "Ausgleichen", text: `Im Mittel gewinnen genügt nicht, jede Zahl muss oft genug vorkommen.${alle.length > 1 ? " Eine Lösung ist:" : " So geht es:"}`, rechnung: zeilen },
      { titel: "Probe", text: `Du ${preis < 0 ? `bekommst ${-preis}` : `bezahlst ${preis}`} €. Von den Losen mit 1 bis 6 hast du ${level === 3 ? "(verkaufte abgezogen) " : ""}der Reihe nach so viele:`, rechnung: [[1, 2, 3, 4, 5, 6].map((a) => String(treffer(brett, eigen, a)).replace("-", "−")).join(", ")] },
      { titel: "Gewinn", text: "Mit 6 € je Los und nach Abzug des Preises bleibt bei 1 bis 6:", rechnung: [g.map((x) => `${x} €`).join(", ")] },
    ],
    ueberraschung: ["Dein Gewinn ist sicher, auch wenn der Würfel gezinkt ist.", "Kein Los schafft das allein, jedes verliert bei mindestens zwei Zahlen. Erst zusammen sind sie sicher.", "An der Börse heißt so ein sicherer Gewinn Arbitrage. Dort hält er meist nicht lange, weil alle zugreifen."][level - 1],
  });
}
export const sichereSache = raetselBlock("knobel-fair-wuerfel", erzeuge);
