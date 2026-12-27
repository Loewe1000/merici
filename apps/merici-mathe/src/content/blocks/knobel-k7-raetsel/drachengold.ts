// knobel-proz-spar: Das Drachengold. Je Jahr einen Drachen wählen, höchstens ein- oder zweimal wechseln und genug Gold bekommen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { DRACHEN, drachenWege, gelungen, goldVerlauf, type DrachenBrett } from "@schule/luecken/src/content/knobel/art-drachen";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";

/** je Drache eine Zeile, je Jahr ein Zeichen (Basis 36: Prozent durch 10 plus 5, also 5 = 0 %, 3 = frisst 20 %), dahinter das Ziel in Talern */
const TABELLEN: Record<Level, string> = {
  1: "fb76/aa6f/a7b9:7000 f5b7/b6ad/afda:8600 dab5/ff67/f899:6400 f868/7999/bdb7:6400 aa5b/57fa/5a7d:5400 ba97/98aa/fa77:5800 f8f6/7bba/af98:7600 5aad/6a7d/b99f:6000 d75f/f755/6ab7:5100 6f97/88ff/badd:8800 6f97/f6f8/8f7f:8800 a87b/7bf9/7baa:6100 56bd/f89f/59a9:6500 77a7/b78a/5a98:3700 777f/8778/b5d6:3800 af8a/9faa/b5f8:7200 7a9f/6fab/ad96:7500 5f97/86ad/7f85:5600 f6f7/d7af/8a7a:7200 77ab/8b97/77b6:4600 6f65/676d/77bb:4300 7b97/a5f7/8ada:5100 6da9/a995/d8bb:5900 7999/5f9f/fa77:8400 76bf/7f9f/df75:10000 6d9a/59a8/9689:4100 7f78/a655/a55b:4600 97f7/a8bd/f677:6300 a77f/9ba9/f7a7:6700 af6f/d56f/ffb6:12500",
  2: "a796f/66f6a/559f6:10000 d569f/677f9/59a59:10500 99dda/aa5aa/6f67f:14500 fa877/b898a/af5db:12000 a995a/756aa/f5ff6:12500 ad77a/f7ff6/b7aaa:16000 67baa/f658a/a75f6:8600 fb79a/8fb59/fa7f5:13000 6afaa/a6f6f/a87fa:13500 7aaa7/78888/75f6f:8100 ada57/7ff5f/f8f9a:16500 9a56f/f5bf7/6bb5f:13000 8a7f6/7f7a7/9ada8:9800 5d6aa/adf6f/df59b:16000 a9af5/75faa/f5f87:12500 576f6/aa67a/6f57a:7400 799ad/f5f77/79aa7:11000 5aaab/759a7/b6f6b:8600 5faa8/f7fd5/f7ad9:15000 a5aa6/fa67a/5f5aa:10000 aadf5/aa7b8/6df9a:12000 979fa/5ff8d/7d7af:16500 89aa9/9aa78/77f6f:9400 f9d86/79da5/7fa6a:11000 9aaf5/87f77/d8a77:9700 d5fbb/8a5f7/aaa8d:13500 97f59/5db7a/a8a7a:7700 65f87/d6a89/a6af5:8300 76aaa/ff66f/a8f6b:18000 a5f6f/ff757/58aaa:18000",
  3: "f767f7/da484f/d68aab/f3f79a:17000 4f707a/577faf/93daad/89af78:20000 5ff700/8aaf6d/8b7b9f/0afbba:23000 f990aa/7f4fd7/b7ad73/aa97fa:22000 9f85f0/7baa79/7b899d/bb0b59:15500 ffa86b/5a3a88/8ff3a7/47877d:21000 b96d87/5366af/f3d77d/da387a:16000 9bbfa6/5fab6d/a8ff3f/f0d80f:27000 f3d8a6/b7b5fa/5a80dd/b3667a:14000 b89707/d76f45/3f6695/7f7585:7900 0fab6b/f73f3f/f788a6/faa695:21000 f5f39a/806f39/5af8a9/fa99d7:18000 dfba56/86a85f/60af3f/df389a:24000 f378f5/68f983/f56f56/74d65b:15000 ad47a8/7f0ad7/d0765d/a75a5f:11500 5a7bfa/4f6fa7/5d3ffa/57a3af:16000 b665ba/ff0d77/9f06f5/9774f5:11500 f6fbd4/f5ff55/709fa0/997ba5:14500 76fa0f/7a7a57/5f8753/97773f:8700 0ff958/764ff3/77af76/667d5b:15000 bf775a/87506f/6fd46f/98f09d:13000 f7d09d/af838f/787567/d5a05f:11000 da48dd/7f07a6/a77575/8f0f59:13000 655f7f/f0fad7/a3aff7/877939:16500 7675d9/a56a98/f0f3ff/f07ad8:12500 bb85f7/7b787b/ff0f39/f7a4f7:15500 897b76/6af5a7/f0ff4f/7774f8:18500 fa8754/9afd0d/5ff54d/5a8769:17000 a78a58/d78f0d/b7fa06/7f9a46:10500 78a7bf/f0f48f/84ad78/a67788:14000",
};

const faktor = (p: number): string => fmt((100 + p) / 100);
function erzeuge(level: Level, rng: Rng): Draft {
  const [zeilen, ziel] = pick(rng, TABELLEN[level].split(" ")).split(":"), tabelle = zeilen.split("/").map((z) => [...z].map((c) => (parseInt(c, 36) - 5) * 10));
  const brett: DrachenBrett = { art: "drachen", tabelle, start: 1000, ziel: Number(ziel), wechsel: level === 1 ? 1 : 2 }, jahre = tabelle[0].length;
  const ende = (w: number[]) => goldVerlauf(brett, w).at(-1)!, summe = (w: number[]) => w.reduce((s, d, j) => s + tabelle[d - 1][j], 0);
  const wege = drachenWege(brett), loesungen = wege.filter((w) => gelungen(brett, w)).sort((v, w) => ende(w) - ende(v)), bester = loesungen[0], beste = ende(bester);
  const meiste = Math.max(...wege.map(summe)), werteSumme = [...new Set(wege.filter((w) => summe(w) === meiste).map(ende))], wertSumme = Math.max(...werteSumme);
  const tipp3 = (w: number[]): string => {
    if (level === 1) return `Bei einer Lösung hütet im ersten Jahr Drache ${DRACHEN[w[0] - 1]} das Gold.`;
    if (level === 2) return `Bei einer Lösung ist es im ersten Jahr Drache ${DRACHEN[w[0] - 1]}, im letzten ${DRACHEN[w[jahre - 1] - 1]}.`;
    const nach = w.slice(1).flatMap((d, j) => (d !== w[j] ? [`nach dem ${j + 1}.`] : []));
    return `Bei einer Lösung wechselst du ${nach.length === 1 ? "nur " : ""}${nach.join(" und ")} Jahr.`;
  };
  return knobelAufgabe({
    frage: `Jedes Jahr vermehrt ein Drache dein Gold ${level === 3 ? "oder frisst davon" : "um seinen Prozentsatz"}. Mach aus 1000 Talern in ${jahre} Jahren mindestens ${fmt(brett.ziel)}.`,
    regelzeile: `Du darfst den Drachen höchstens ${brett.wechsel === 1 ? "einmal" : "zweimal"} wechseln.`,
    brett, formeln: true, ablauf: { dauer: level === 1 ? 2.8 : 3.4 }, loesung: { art: "drachen", wahl: bester },
    regeln: [{ r: "drachen.wechsel" }, { r: "drachen.gold" }],
    verlauf: { titel: "Zuletzt geprüft", hoechstens: 3, zeile: { m: "drachen.gold" }, erst: "geprueft" },
    tipps: [
      level === 1 ? "Suche die Jahre, in denen sich ein Drache besonders lohnt." : level === 2 ? "Vergleiche zwei Wege, die fast gleich gut aussehen." : "Ein schlechtes Jahr kann sich lohnen, wenn du dadurch nicht wechselst.",
      level === 1 ? "Lege zuerst das Jahr für den Wechsel fest." : level === 2 ? "Rechne mit Faktoren. Plus 100 % heißt mal 2, plus 50 % mal 1,5." : "Vergleiche ganze Abschnitte mit Faktoren. Frisst 20 % heißt mal 0,8.",
      tipp3(bester),
    ],
    tippJeLoesung: loesungen.map((w) => ({ loesung: { art: "drachen", wahl: w }, tipp: tipp3(w) })),
    weg: [
      { titel: "Faktoren statt Prozente", text: `Aus jedem Prozentsatz wird ein Faktor. ${level === 3 ? "Frisst ein Drache 20 %, bleibt das 0,8-Fache." : "Plus 50 % heißt mal 1,5, zweimal hintereinander also mal 2,25."}` },
      { titel: "Wechsel gut setzen", text: `Mit ${brett.wechsel === 1 ? "einem Wechsel" : "zwei Wechseln"} bleibst du mehrere Jahre bei einem Drachen. Vergleiche darum ganze Abschnitte.` },
      { titel: "Bester Weg", text: `${bester.map((d) => DRACHEN[d - 1]).join(", ")}. Am Ende sind es:`, rechnung: [`1000 · ${bester.map((d, j) => faktor(tabelle[d - 1][j])).join(" · ")} ${bester.reduce((g, d, j) => g * (10 + tabelle[d - 1][j] / 10), 1000) % 10 ** jahre === 0 ? "=" : "≈"} ${fmt(beste)}`] },
    ],
    ueberraschungen: [
      { text: `Das meiste, was geht, sind ${fmt(beste)} Taler.`, wenn: [{ r: "drachen.nichtDasMeiste", beste }] },
      { text: level === 1 ? "Ob ein gutes Jahr früh oder spät kommt, ist für das Ende egal." : werteSumme.length === 1 ? `Der Weg mit der größten Prozentsumme bringt nur ${fmt(wertSumme)} Taler.` : `Die Wege mit der größten Prozentsumme bringen höchstens ${fmt(wertSumme)} Taler.` },
    ],
  });
}

export const drachengold = raetselBlock("knobel-proz-spar", erzeuge);
