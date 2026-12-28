// knobel-abstand-seiten: Die Glasscheibe. Die Vögel müssen nicht auf derselben Seite sitzen: Sobald man sie auf zwei Seiten verteilt, geht die Scheibe durch die Mitten
// ihrer Verbindungsstrecken. Bei vier Vögeln gibt es dafür genau sieben Aufteilungen. Alles wird frisch gewürfelt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { abstand, ebenen, type GlasscheibeBrett, GITTER, gleichWeit, type Lage, seite, VOGEL, weit } from "@schule/luecken/src/content/knobel/art-glasscheibe";
import { inEinerEbene, skalar, type V3 } from "@schule/luecken/src/content/knobel/raum";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, sample, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { ebeneTex } from "./ebene-tex";
import { oft } from "./oft";

const gerade = ({ e }: Lage): boolean => e.n.filter((x) => x === 0).length === 2, ZAHL = ["vier", "fünf", "sechs"];
function versuch(level: Level, rng: Rng, anzahl: number): { voegel: V3[]; scheiben: Lage[] } | null {
  const voegel = sample(rng, GITTER, anzahl), [a, b, c] = voegel;
  if (voegel.slice(3).every((p) => inEinerEbene(a, b, c, p)) || voegel.some((p, i) => voegel.slice(0, i).some((q) => p.reduce((s, x, k) => s + Math.abs(x - q[k]), 0) < 2))) return null;
  const scheiben = ebenen().filter(({ e }) => gleichWeit(e, voegel)), wahlen = scheiben.reduce((s, l) => s + l.wahlen, 0);
  const gut = level === 1 ? scheiben.length > 2 && wahlen >= 30 && !scheiben.some(gerade) : level === 2 ? scheiben.length > 0 && scheiben.length < 3 && wahlen <= 60 && !scheiben.some(gerade) : scheiben.length === 7 && scheiben.filter(gerade).length < 3;
  return gut ? { voegel, scheiben } : null;
}
/** Buchstaben der beiden Seiten, die kleinere Gruppe zuerst */
function gruppen({ e }: Lage, voegel: readonly V3[]): [string[], string[]] {
  const plus = voegel.flatMap((p, i) => (seite(e, p) > 0 ? [VOGEL[i]] : [])), minus = voegel.flatMap((p, i) => (seite(e, p) < 0 ? [VOGEL[i]] : []));
  return plus.length < minus.length || (plus.length === minus.length && plus[0] === "A") ? [plus, minus] : [minus, plus];
}
const und = (l: readonly string[]): string => (l.length > 1 ? `${l.slice(0, -1).join(", ")} und ${l.at(-1)}` : l[0]);
const trennung = (g: [string[], string[]]): string => (!g[0].length ? "sitzen alle Vögel auf derselben Seite." : g[0].length === 1 ? `sitzt Vogel ${g[0][0]} allein auf seiner Seite.` : `sitzen ${und(g[0])} auf der einen Seite und ${und(g[1])} auf der anderen.`);

function erzeuge(level: Level, rng: Rng): Draft {
  const anzahl = level === 2 ? pick(rng, [5, 5, 6]) : 4, { voegel, scheiben } = oft(() => versuch(level, rng, anzahl)), reihe = shuffle(rng, scheiben), eigen = reihe[0];
  const brett: GlasscheibeBrett = { art: "glasscheibe", voegel, ...(level === 3 ? { alle: scheiben.length } : {}) }, stand = (l: Lage) => ({ art: "glasscheibe" as const, punkte: l.halter });
  const g = gruppen(eigen, voegel), w = abstand(eigen.e, voegel[0]), nn = skalar(eigen.e.n, eigen.e.n), oben = Math.abs(seite(eigen.e, voegel[0]));
  const drei = tippDrei(scheiben, eigen, stand, (l) => `Bei ${scheiben.length > 1 ? "jeder" : "der"} Lösung ${trennung(gruppen(l, voegel))}`, (l) => `Bei einer Lösung ${trennung(gruppen(l, voegel))}`);
  return knobelAufgabe({
    frage: level === 3 ? "Finde alle Glasscheiben, von denen die vier Vögel gleich weit entfernt sind." : `Stell eine Glasscheibe auf, von der alle ${ZAHL[anzahl - 4]} Vögel gleich weit entfernt sind.`,
    regelzeile: "Drei Punkte halten die Scheibe, sie reicht in alle Richtungen weiter. Kein Vogel darf in der Scheibe sitzen.",
    brett, regeln: level === 3 ? [{ r: "glasscheibe.gleich" }, { r: "glasscheibe.alle", weiter: true }] : [{ r: "glasscheibe.gleich" }],
    loesung: level === 3 ? { ...stand(eigen), gefunden: reihe.slice(1).map((l) => l.halter) } : stand(eigen), formeln: true, ablauf: { dauer: 3.8 },
    tipps: [
      "Die Vögel dürfen auf beiden Seiten der Scheibe sitzen. Welche Aufteilungen sind möglich?",
      "Sitzen zwei Vögel auf verschiedenen Seiten, dann geht die Scheibe durch die Mitte zwischen ihnen. Sitzen sie auf derselben Seite, ist ihre Strecke parallel zur Scheibe.",
      level === 3 ? "Es gibt zwei Sorten: Ein Vogel ist allein auf seiner Seite, oder es sitzen zwei gegen zwei. Bei drei Scheiben sitzen zwei gegen zwei." : drei.tipp,
    ], ...(level === 3 ? {} : drei.mehr),
    weg: [
      { titel: "Bedingung", text: "Zwei Vögel sind gleich weit von einer Ebene entfernt, wenn die Ebene parallel zu ihrer Strecke ist oder durch deren Mitte geht." },
      ...(level === 3 ? [
        { titel: "Aufteilen", text: "Teile die Vögel in zwei Gruppen. Einer gegen drei geht viermal, zwei gegen zwei dreimal. Zu jeder Aufteilung gehört genau eine Scheibe." },
        { titel: "Alle Scheiben", text: "Das sind die Ebenen, jede mit ihrer Aufteilung.", rechnung: [...scheiben].sort((a, b) => gruppen(a, voegel)[0].length - gruppen(b, voegel)[0].length).map((l) => `$${ebeneTex(l.e)}\\quad\\text{(${gruppen(l, voegel).map((x) => x.join(", ")).join(" gegen ")})}$`) },
      ] : [
        { titel: "Aufteilen", text: g[0].length ? `Teile die Vögel in zwei Gruppen. Die Scheibe geht durch die Mitten aller Strecken von einer Gruppe zur anderen. Hier passt die Aufteilung ${und(g[0])} gegen ${und(g[1])}.` : "Hier liegen alle Vögel in einer Ebene. Die Scheibe steht parallel dazu." },
        { titel: "Scheibe", text: "Sie geht durch diese drei Punkte und hat diese Gleichung.", rechnung: [`$${eigen.halter.map((p) => `(${p.join(" \\mid ")})`).join(";\\ \\ ")}$`, `$${ebeneTex(eigen.e)}$`] },
        { titel: "Kontrolle", text: "So weit ist jeder Vogel entfernt.", rechnung: [`$${nn === 1 ? oben : `\\frac{${oben}}{\\sqrt{${nn}}} ${Number.isInteger(w) ? "=" : "\\approx"} ${weit(w).replace(",", "{,}")}`}$`] },
      ]),
    ],
    ueberraschung: level === 1 ? "Auf einer einzigen Seite können die vier hier nie alle gleich weit weg sitzen. Die Scheibe muss immer zwischen ihnen stehen."
      : level === 2 ? `Für vier Vögel gibt es immer solche Scheiben. Bei ${ZAHL[anzahl - 4]} ist es Glück: In diesem Gitter gibt es genau ${scheiben.length === 1 ? "eine" : "zwei"}.`
      : "Es sind genau 7. Bei vier Punkten, die nicht in einer Ebene liegen, ist das immer so: viermal drei gegen einen, dreimal zwei gegen zwei.",
  });
}
export const glasscheibe = raetselBlock("knobel-abstand-seiten", erzeuge);
