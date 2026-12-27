// knobel-kuchen: einen Blechkuchen mit geraden Schnitten so teilen, dass alle bestellten Stücke dabei sind.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { bruch, bruchLesen, bruchText, mal, plus, type Bruch } from "@schule/luecken/src/content/knobel/bruch";
import { abschnitte, kuchenZuordnung, type KuchenBrett, type KuchenSchnitte } from "@schule/luecken/src/content/knobel/art-kuchen";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";
import { reihe } from "../knobel-k5-raetsel/suche";

/** „Breite x Höhe : senkrechte | waagerechte Schnitte : Bestellungen“ in Randmarken; = am Ende: quadratisches Blech, Breite und Höhe sind vertauschbar */
export const KUCHEN: Record<Level, string> = {
  1: `12x10:2|2:2/3,1/6,2/15,1/30 12x10:2|4:1/2,1/3,1/10,1/15 12x10:3|2:3/5,1/5,3/20,1/20 12x10:3|3:21/40,9/40,7/40,3/40 12x10:3|4:9/20,3/10,3/20,1/10
    12x10:4|2:8/15,4/15,2/15,1/15 12x10:4|3:7/15,7/30,1/5,1/10 12x10:4|4:2/5,4/15,1/5,2/15 12x10:5|4:7/20,1/4,7/30,1/6 10x8:2|3:1/2,3/10,1/8,3/40
    10x8:4|3:3/8,1/4,9/40,3/20 12x8:2|2:5/8,5/24,1/8,1/24 12x8:3|2:9/16,3/16,3/16,1/16 12x8:3|3:15/32,9/32,5/32,3/32 12x8:4|2:1/2,1/4,1/6,1/12
    12x8:4|3:5/12,1/4,5/24,1/8 10x10:2|2:16/25,4/25,4/25,1/25= 10x10:2|4:12/25,8/25,3/25,2/25= 10x10:4|4:9/25,6/25,6/25,4/25= 12x6:2|2:5/9,5/18,1/9,1/18
    12x6:4|2:4/9,2/9,2/9,1/9 12x6:5|2:7/18,5/18,7/36,5/36 12x12:2|2:25/36,5/36,5/36,1/36=`,
  2: `12x8:3,9|5:5/16,3/16,5/32,3/32 12x8:3,6|2:3/8,3/16,1/8,1/16 12x10:3,6|4:3/10,1/5,3/20,1/10 12x8:8,10|2:1/2,1/6,1/8,1/24 10x8:3,6|2:3/10,9/40,1/10,3/40
    12x10:3,9|8:2/5,1/5,1/10,1/20 12x10:4,9|2:4/15,1/5,1/15,1/20 12x10:2,5|2:1/5,2/15,1/20,1/30 12x10:5,9|7:7/24,7/30,1/8,1/10
    12x10:3,6|7:7/20,7/40,3/20,3/40 12x10:6,10|8:2/5,2/15,1/10,1/30 12x10:2,6|6:3/10,1/5,1/10,1/15 12x10:5,8|4:1/4,1/5,1/6,2/15
    12x10:5,7|2:1/3,2/15,1/12,1/30 12x10:2,7|4:1/4,1/6,1/10,1/15 10x8:2,6|3:1/4,3/20,1/8,3/40 12x10:3,8|8:1/3,1/5,1/12,1/20 12x10:3,7|7:7/24,7/40,1/8,3/40
    12x10:3,7|3:7/30,7/40,1/10,3/40 12x10:6,8|2:4/15,2/15,1/15,1/30 12x10:5,8|8:1/3,4/15,1/12,1/15 10x8:2,6|6:3/10,3/20,1/10,1/20
    12x10:3,8|4:1/5,3/20,2/15,1/10 12x10:6,8|6:1/5,2/15,1/10,1/15 12x10:3,5|6:7/20,7/30,1/10,1/15 12x10:3,7|4:1/4,1/6,3/20,1/10`,
  3: `12x10:5,10|2,8:1/4,1/10,1/12,1/12,1/30 12x10:3,6|2,7:3/20,1/10,3/40,1/20,1/20 12x10:2,4|3,8:1/5,2/15,1/20,1/30,1/30
    12x10:4,10|3,6:1/5,3/20,3/20,1/15,1/20 12x8:3,6|3,5:3/16,3/16,1/8,3/32,1/16 12x10:2,6|4,6:2/15,1/10,1/15,1/15,1/30
    12x10:8,10|2,7:1/3,1/5,1/12,1/12,1/20 12x10:7,9|4,7:7/40,1/10,3/40,1/15,1/20 12x10:3,5|3,6:7/30,1/10,3/40,1/15,1/20
    12x8:3,9|3,5:3/16,1/8,3/32,1/16,1/16 12x10:4,6|4,8:1/5,2/15,1/15,1/15,1/30 12x10:4,9|3,7:1/6,1/8,1/10,1/10,3/40 12x10:4,9|6,8:1/4,3/20,1/12,1/12,1/20
    12x8:2,10|2,6:1/3,1/6,1/12,1/12,1/24 12x10:2,7|2,5:1/8,1/12,1/12,1/20,1/30 12x8:6,9|3,6:3/16,1/8,3/32,3/32,1/16 12x8:2,10|2,4:1/3,1/6,1/12,1/24,1/24
    12x10:2,10|3,7:4/15,1/5,1/15,1/20,1/20 12x10:3,8|6,8:1/5,3/20,1/12,1/15,1/20 12x8:2,4|3,5:1/4,1/6,1/16,1/16,1/24 12x10:5,8|3,7:1/6,2/15,1/10,1/10,3/40
    12x10:3,7|4,6:1/6,2/15,1/10,1/12,1/15 12x10:6,9|2,8:3/10,3/20,1/10,1/10,1/20 12x10:4,10|2,4:3/10,1/10,1/10,1/15,1/30
    12x10:5,9|3,6:1/6,2/15,1/8,1/8,1/10 12x8:2,4|3,6:1/4,1/4,1/6,1/16,1/24 12x10:3,6|2,7:1/4,1/8,1/10,1/20,1/20 12x10:2,4|2,7:1/3,2/15,1/12,1/12,1/30
    12x8:8,10|4,6:1/3,1/6,1/6,1/12,1/24 12x8:8,10|3,5:1/4,1/6,1/16,1/24,1/24 12x10:5,10|2,5:5/24,1/8,1/12,1/12,1/30 12x10:8,10|2,5:1/3,2/15,1/12,1/20,1/30
    12x10:3,9|6,8:3/10,3/20,1/10,1/20,1/20`,
};

/** Startlage der Schnitte: gleichmäßig verteilt; ist das schon eine Lösung, rücken sie weiter */
function anfang(brett: Omit<KuchenBrett, "start">, laengs: number, quer: number): KuchenSchnitte {
  const verteilt = (n: number, l: number, um: number) => Array.from({ length: n }, (_, i) => Math.round((l * (i + 1)) / (n + 1)) + um);
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1], [2, 0], [0, 2]]) {
    const start = { laengs: verteilt(laengs, brett.breite, a), quer: verteilt(quer, brett.hoehe, b) };
    if (kuchenZuordnung({ ...brett, start }, start).includes(null)) return start;
  }
  throw new Error("Kuchen: keine Startlage");
}
const gleich = (a: Bruch, b: Bruch) => a[0] === b[0] && a[1] === b[1];

function erzeuge(level: Level, rng: Rng): Draft {
  const [masse, muster, liste] = pick(rng, KUCHEN[level].split(/\s+/)).split(":"), [breite, hoehe] = masse.split("x").map(Number), vertauschbar = liste.endsWith("=");
  const [l, q] = muster.split("|").map((t) => t.split(",").map(Number)), bestellt = liste.replace("=", "").split(",");
  const laengs = coin(rng) ? l : l.map((x) => breite - x).reverse(), quer = coin(rng) ? q : q.map((x) => hoehe - x).reverse();
  const ohne = { art: "kuchen" as const, breite, hoehe, bestellt }, brett: KuchenBrett = { ...ohne, start: anfang(ohne, laengs.length, quer.length) };
  const B = abschnitte(laengs, breite).map((x) => bruch(x, breite)).sort((a, b) => b[0] / b[1] - a[0] / a[1]), H = abschnitte(quer, hoehe).map((x) => bruch(x, hoehe)).sort((a, b) => b[0] / b[1] - a[0] / a[1]);
  const t = (b: Bruch) => bruchText(b), malText = (a: Bruch, b: Bruch) => `${t(a)} · ${t(b)} = ${t(mal(a, b))}`, plusText = (a: Bruch, b: Bruch) => `${t(a)} + ${t(b)} = ${t(plus(a, b))}`, zu = (a: Bruch, b: Bruch) => { const v = bruch(a[0] * b[1], a[1] * b[0]); return `${v[0]} zu ${v[1]}`; };
  // vier bestellte Stücke aus zwei Spalten und zwei Reihen
  const vier = (() => {
    for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) for (const [m, n] of [[0, 1], [0, 2], [1, 2]]) {
      if (!B[j] || !H[n]) continue;
      const rest = bestellt.map((b) => bruchLesen(b)!), alle = [mal(B[i], H[m]), mal(B[i], H[n]), mal(B[j], H[m]), mal(B[j], H[n])];
      if (alle.every((s) => { const k = rest.findIndex((r) => gleich(r, s)); if (k < 0) return false; rest.splice(k, 1); return true; })) return { b: [B[i], B[j]], h: [H[m], H[n]], s: alle, rest };
    }
    throw new Error("Kuchen: zwei Spalten fehlen");
  })();
  const { b, h, s, rest } = vier, fuenft = rest[0] && B.flatMap((x) => H.map((y) => [x, y])).find(([x, y]) => gleich(mal(x, y), rest[0]) && !(b.some((z) => gleich(z, x)) && h.some((z) => gleich(z, y))));
  const teilt = (xs: Bruch[]) => reihe(xs.map(t));
  const grund = { brett, regeln: [{ r: "kuchen.bestellungen" }], loesung: { art: "kuchen" as const, laengs, quer }, formeln: true, regelzeile: "Alle Brüche meinen den ganzen Kuchen.", ablauf: { dauer: 3 } };
  if (level === 1) return knobelAufgabe({
    ...grund,
    frage: "Schneide den Kuchen einmal senkrecht und einmal waagerecht. Es soll genau die bestellten Stücke geben.",
    tipps: [
      "Welche Stücke liegen übereinander und bilden zusammen einen Streifen?",
      "Zähle zwei Bestellungen zusammen, die nebeneinander oder übereinander liegen. Das ist die Höhe oder Breite eines Streifens.",
      `${vertauschbar ? "Bei einer Lösung teilt der senkrechte Schnitt" : "Der senkrechte Schnitt teilt"} die Breite in ${teilt(B)}.`,
    ],
    weg: [
      { titel: "Ein Streifen", text: `Die Stücke ${t(s[0])} und ${t(s[1])} liegen übereinander und bilden einen Streifen. Er nimmt ${t(b[0])} der Breite ein.`, rechnung: [plusText(s[0], s[1])] },
      { titel: "Waagerechter Schnitt", text: `In diesem Streifen nimmt das Stück ${t(s[0])} genau ${t(h[0])} der Höhe ein.`, rechnung: [malText(b[0], h[0])] },
      { titel: "Probe", text: "Die beiden Stücke im anderen Streifen passen auch.", rechnung: [malText(b[1], h[0]), malText(b[1], h[1])] },
    ],
    ueberraschung: `Dieselben Stücke gibt es mit ${vertauschbar && !gleich(B[0], H[0]) ? "acht" : "vier"} verschiedenen Schnittlagen.`,
  });
  if (level === 2) return knobelAufgabe({
    ...grund,
    frage: "Schneide den Kuchen zweimal senkrecht und einmal waagerecht. Alle bestellten Stücke sollen dabei sein.",
    tipps: [
      "Je zwei Bestellungen liegen in einer Spalte übereinander. Welche könnten zusammengehören?",
      "Ist ein Stück doppelt so groß wie das andere in seiner Spalte, dann ist das in jeder Spalte so. Mit jedem anderen Vielfachen geht es genauso.",
      `Der waagerechte Schnitt teilt die Höhe in ${teilt(H)}.`,
    ],
    weg: [
      { titel: "Paare", text: `${t(s[0])} und ${t(s[1])} stehen im Verhältnis ${zu(s[0], s[1])}, ${t(s[2])} und ${t(s[3])} auch.` },
      { titel: "Waagerechter Schnitt", text: `Also teilt er die Höhe im Verhältnis ${zu(s[0], s[1])}, das sind ${teilt(h)}.` },
      { titel: "Streifen", text: "Die Paare ergeben zusammen die Breiten von zwei Streifen.", rechnung: [plusText(s[0], s[1]), plusText(s[2], s[3])] },
    ],
    ueberraschung: "Der waagerechte Schnitt teilt jede Spalte im gleichen Verhältnis.",
  });
  return knobelAufgabe({
    ...grund,
    frage: "Schneide den Kuchen zweimal senkrecht und zweimal waagerecht. Alle bestellten Stücke sollen dabei sein.",
    tipps: [
      "Ist in einer Spalte das obere Stück doppelt so groß wie das untere, dann auch in jeder anderen Spalte.",
      "Suche zwei Paare von Bestellungen, bei denen das eine Stück gleich viel mal so groß ist wie das andere. Fang mit diesen vier Stücken an.",
      `Die Breite ist in ${teilt(B)} geteilt.`,
    ],
    weg: [
      { titel: "Zwei Reihen", text: `${t(s[0])} und ${t(s[1])} stehen im Verhältnis ${zu(s[0], s[1])}, ${t(s[2])} und ${t(s[3])} auch.` },
      { titel: "Zwei Spalten", text: `${t(s[0])} und ${t(s[2])} stehen im Verhältnis ${zu(s[0], s[2])}, ${t(s[1])} und ${t(s[3])} auch.` },
      { titel: "Breiten und Höhen", text: `Die Breiten ${teilt(b)} und die Höhen ${teilt(h)} passen dazu.`, rechnung: [malText(b[0], h[0]), malText(b[0], h[1]), malText(b[1], h[0]), malText(b[1], h[1])] },
      ...(fuenft ? [{ titel: "Das fünfte Stück", text: `Auch das übrige Stück ${t(rest[0])} ist dabei.`, rechnung: [malText(fuenft[0], fuenft[1])] }] : []),
    ],
    ueberraschung: "In jeder Reihe stehen die Stücke im gleichen Verhältnis.",
  });
}

export const kuchen = raetselBlock("knobel-kuchen", erzeuge);
