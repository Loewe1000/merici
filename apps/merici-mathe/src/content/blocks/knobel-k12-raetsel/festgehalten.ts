// knobel-kugel-beruehrt: Festgehalten. Eine glatte Kugel rutscht in jede Richtung, die mit keinem Finger einen spitzen Winkel bildet.
// Fassungen: Koordinatenachsen vertauschen und spiegeln (48); die Buchstaben laufen von oben nach unten.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { freieRichtung, type GriffBrett, griffLoesungen, STELLENNAMEN } from "@schule/luecken/src/content/knobel/art-griff";
import { kreuz, mal3, gleich3, ortText, skalar, spat, type V3 } from "@schule/luecken/src/content/knobel/raum";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { eintraege } from "../knobel-k9-raetsel/fassungen";
import { reihung } from "../knobel-k10-raetsel/fassungen";
import { raumlage, raumpunkte, vektorTex } from "./raumlage";

// Stellen auf der Kugel mit Radius 3, jede Koordinate um 3 erhöht
const STELLEN = [
  eintraege(`336215514303112152141211251411 125145255455545633152121141330 145255154363633552121141251411 545154633152512552211411451541
    336255455525554303363251451521 125145215525154514141211411330 336545554363512552141521541330 336125145455545514033303512521
    336415114303633512552411451521 255545363633512552121141451330 145215525114303633512121211330 255455525545154554033633451330
    336145255455514363633512251451 514554033303152512251411451521 125145255455154363633121451541 125145154554033363112152552211
    125145255455554363633552121541 336145255525545554152512552541 336255455525514033303112121141 455514633121251411451521541330
    125145215415545114303211411330 336525033303112121211411521541 255455545514363512552141541330 145455525154514554633251451330
    336145455545114154033303112251 455545154033363552141411451330 455154363112552121141251521541 336125145114033303512121251411
    255415455545554363633152512552 125145255554363152552211451330`),
  eintraege(`125145455545154152512251521541330 125415525114033363633552141411541 336125215455154633112552121141541 125415545514033633512121251451521
    336145255525514303363152141411521 336215255415455525033633112552251 125145215154554633112152552121211 125255154303363152512552211521541
    125255455525554033303552251411521 145215415525554303633512141451541 525114154033363112512121251411541 125145525545554033363112512451521
    336415514554552121211251411451330 336255415455154633112512251541330 336125145255525114303152512211451 545114154514303363552251521541330
    336125145215415455152121251411541 455514554303633152552251411521330 415525154554033363633552211411451 125145255525545363633141451541330
    336255525514033152141211251411541 145215525114033512552141411451330 125145554303152512552411521541330 125215255415525554303152411451330
    415455525545154514554033512552451 145154514033633112512121211251451 215255415525114514554552211541330 125525154514554303363112552211541
    145255455114633152552121411521541 154554033303152512552121141251411`),
  eintraege(`336125145255455525303112152552251521 336125145415455525154514363112512251 336125145455525545114512552121451330 125145114514554112152512141211541330
    125145255415545114514363512552251541 336125455525554033633512121141411451 336125145455525545114514554363211411 336125255455154033112152121451521541
    336215114154633552121211251521541330 125145255415545154363633512121141251 336125215455545154512552121251451521 336125215415545154033152121141411451
    255525545114154514552251411451521330 525545114363112152512552141211251521 125145215255525545554512211251411451 215255455154303112152121211251521330
    336125255455545154033633112411451541 336455114033112152512552121211411541 145215154514363152552211411521541330 336215455114514363112152121141451541
    255415525545114514303363152121521330 336125415545154512552121211251451330 255415455525114033552121251411521330 215415455554112512552121141411451330
    125215455514633112552121251411541330 336125415545514554303633152121141251 215415545154554033363112152512251330 145455525114154514033363633152512251
    336125255114514303363152552251451541 125145415455514303363633152512211451`),
];
const namen = (l: readonly number[]) => reihung(l.map((i) => STELLENNAMEN[i]));

/** zwei Finger genau gegenüber oder drei, die sich in einer Ebene mit der Mitte ausgleichen */
function gruppe(l: readonly number[], p: readonly V3[]): number[] | null {
  for (const i of l) for (const j of l) if (i < j && gleich3(p[i], mal3(p[j], -1))) return [i, j];
  for (const i of l) for (const j of l) for (const k of l) if (i < j && j < k && spat(p[i], p[j], p[k]) === 0) { const n = kreuz(p[i], p[j]), s = [[i, j], [j, k], [k, i]].map(([a, b]) => skalar(n, kreuz(p[a], p[b]))); if (s.every((x) => x > 0)) return [i, j, k]; }
  return null;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const lage = raumlage(rng, -3, 3), stellen = raumpunkte(pick(rng, STELLEN[level - 1]), 3).map(lage).sort((a, b) => b[2] - a[2] || a[0] - b[0] || a[1] - b[1]), finger = level + 3;
  const brett: GriffBrett = { art: "griff", stellen, finger, ...(level === 2 ? { dazu: "noetig" } : level === 3 ? { dazu: "sicher" } : {}) }, alle = griffLoesungen(brett), eigen = pick(rng, alle);
  const immer = eigen.filter((i) => alle.every((l) => l.includes(i))), so = level === 3 ? 3 : 2, stand = (l: number[]) => ({ art: "griff" as const, finger: l });
  const einer = (l: number[]) => `Bei einer Lösung sitzen Finger bei ${namen([...l].sort((a, b) => alle.filter((m) => m.includes(a)).length - alle.filter((m) => m.includes(b)).length).slice(0, so).sort((a, b) => a - b))}.`;
  const eins = `${alle.length > 1 ? "Eine" : "Die"} Lösung ist ${namen(eigen)}`, weg = (): { titel: string; text: string; rechnung?: string[] }[] => {
    if (level === 1) {
      const [a, b, c, d] = eigen.map((i) => stellen[i]), roh = [spat(b, c, d), -spat(a, c, d), spat(a, b, d), -spat(a, b, c)], t = Math.abs(roh.reduce((x, y) => { while (y) [x, y] = [y, x % y]; return x; })), k = roh.map((x) => Math.abs(x / t));
      return [
        { titel: "Wohin rutscht sie?", text: "Die Kugel kann in eine Richtung v wegrutschen, wenn v mit keinem Finger einen spitzen Winkel bildet. Dann ist jedes Skalarprodukt aus v und einem Fingerpunkt höchstens 0." },
        { titel: "Ausgleich", text: "Sie sitzt fest, wenn sich die Finger gegenseitig ausgleichen: Der Nullvektor ist eine Summe aus positiven Vielfachen aller vier Ortsvektoren, und die vier liegen nicht in einer gemeinsamen Ebene." },
        { titel: alle.length > 1 ? "Eine Lösung" : "Die Lösung", text: `${eins}:`, rechnung: [`$${eigen.map((i, j) => `${k[j] > 1 ? `${k[j]}\\cdot` : ""}${vektorTex(stellen[i])}`).join("+")}=${vektorTex([0, 0, 0])}$`] },
        { titel: "Was das heißt", text: "Zu jeder Richtung v bildet dann mindestens ein Finger einen spitzen Winkel und hält dagegen." },
      ];
    }
    if (level === 2) {
      const g = gruppe(eigen, stellen)!, rest = eigen.filter((i) => !g.includes(i)), v = freieRichtung(eigen.filter((i) => i !== rest[0]).map((i) => stellen[i]))!;
      return [
        { titel: "Vier genügen meist", text: "Vier Finger genügen meist. Soll der fünfte trotzdem nötig sein, dürfen keine vier von ihnen allein halten." },
        { titel: "Zuerst eine Richtung sperren", text: "Das gelingt, wenn sich schon zwei oder drei Finger ausgleichen und nur noch in den übrigen Richtungen Halt fehlt." },
        { titel: alle.length > 1 ? "Eine Lösung" : "Die Lösung", text: `${eins}. ${namen(g)} ${g.length === 2 ? "liegen sich genau gegenüber" : "liegen mit der Mitte in einer Ebene und halten die Kugel darin fest"}.` },
        { titel: "Der Rest", text: `Die anderen, ${namen(rest)}, sperren den Rest. Nimmst du einen weg, zum Beispiel ${STELLENNAMEN[rest[0]]}, rutscht die Kugel in diese Richtung.`, rechnung: [`$${vektorTex(v)}$`] },
      ];
    }
    const oben = eigen.filter((i) => stellen[i][2] > 0), unten = eigen.filter((i) => stellen[i][2] < 0);
    return [
      { titel: "Immer zwei", text: "Rutscht die Kugel in Richtung v, muss ein Finger dagegenhalten, der mit v einen spitzen Winkel bildet. Darf einer loslassen, braucht es in jede Richtung mindestens zwei solche Finger." },
      { titel: "Lücken suchen", text: "Such deshalb zu jedem Finger die Richtung, die er allein sperrt. Dort fehlt noch einer." },
      { titel: alle.length > 1 ? "Eine Lösung" : "Die Lösung", text: `${eins}:\n${eigen.map((i) => STELLENNAMEN[i] + ortText(stellen[i])).join("\n")}` },
      { titel: "Probe mit einer Achse", text: `Nach oben halten ${namen(oben)}, nach unten ${namen(unten)} dagegen.` },
    ];
  };
  return knobelAufgabe({
    frage: ["Halte die glatte Kugel mit vier Fingern fest. Sie darf in keine Richtung wegrutschen können.", "Halte die glatte Kugel mit fünf Fingern fest, von denen keiner überflüssig ist: Lässt irgendeiner los, kann sie wegrutschen.", "Halte die glatte Kugel mit sechs Fingern so fest, dass sie auch dann nicht wegrutschen kann, wenn irgendeiner loslässt."][level - 1],
    regelzeile: "Die Kugel hat den Radius 3 um den Ursprung. Finger dürfen nur an die markierten Stellen.",
    brett, regeln: [{ r: "griff.haelt" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: level === 1 ? 3 : 4 },
    tipps: [
      ["Stell dir vor, die Kugel rutscht in eine Richtung. Welche Finger halten dagegen, welche nicht?", "Vier Finger halten meistens schon allein. Wie müssen fünf sitzen, damit keine vier davon genügen?", "In jede Richtung müssen mindestens zwei Finger dagegenhalten. Warum?"][level - 1],
      ["Drei Finger lassen immer eine Richtung frei. Der vierte muss etwa gegenüber von ihrer Mitte sitzen. Skalarprodukte zeigen, ob er dagegenhält.", "Such zwei Finger, die sich genau gegenüberliegen, oder drei, die mit der Mitte in einer Ebene liegen. Die übrigen halten dann nur noch quer dazu.", "Teile die Kugel in Gedanken durch die Mitte, egal wie schräg. Auf jeder Hälfte müssen zwei Finger sitzen, Finger genau auf dem Schnitt zählen nicht."][level - 1],
      immer.length >= so ? `Bei ${alle.length > 1 ? "jeder" : "der"} Lösung sitzen Finger bei ${namen(immer.slice(0, so))}.` : einer(eigen),
    ],
    ...(immer.length >= so ? {} : { tippJeLoesung: alle.map((l) => ({ loesung: stand(l), tipp: einer(l) })) }),
    weg: weg(),
    ueberraschung: ["Mit drei Fingern geht es nie: Sie lassen immer eine Richtung frei, egal wo sie sitzen.", "Sogar sechs Finger ohne einen überflüssigen gibt es, nämlich drei Paare genau gegenüber. Mehr als sechs gehen nie.", "Mit fünf Fingern wäre das unmöglich. Sechs ist das Mindeste, wenn einer loslassen darf."][level - 1],
  });
}
export const festgehalten = raetselBlock("knobel-kugel-beruehrt", erzeuge);
