// knobel-teil-wer-bin-ich: Karten mit Aussagen sortieren die Zahlen 1 bis 100 aus. Legen, wegnehmen, ordnen.
import { aussage, knobelAufgabe, legung, reihenfolgeBrett, siebBrett, uebrigeZahlen, wegnehmBrett } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { aufzaehlung, gruppen, reihenfolgen } from "./suche-c";

/** Kurzform der Karten: t6 durch 6 teilbar, n4 nicht durch 4 teilbar, >50, <40, q9 Quersumme, e5 Einerziffer, p Primzahl, k Quadratzahl, z zwei gleiche Ziffern */
const WORTE: Record<string, (n: string) => string> = {
  t: (n) => `durch ${n} teilbar`, n: (n) => `nicht durch ${n} teilbar`, ">": (n) => `größer als ${n}`, "<": (n) => `kleiner als ${n}`,
  q: (n) => `Quersumme ${n}`, e: (n) => `Einerziffer ${n}`, p: () => "Primzahl", k: () => "Quadratzahl", z: () => "zwei gleiche Ziffern",
};
const lies = (kurz: string): string[] => kurz.split(" ").map((c) => WORTE[c[0]](c.slice(1)));
const liste = (text: string): string[] => text.trim().split(/\s*\|\s*/);

/** Stufe 1: zwei der sechs Karten lassen genau eine Zahl übrig (ein oder zwei Paare) */
const PAARE = liste(`q9 n2 n3 t10 >80 k | n4 t9 n3 q7 <40 z | t6 q13 n2 >20 z t3 | k t5 q16 t4 t6 >50 | n3 q15 t6 <80 t4 k | n3 t10 q8 k >50 n2
  | t5 n2 >30 q7 t3 p | q14 t6 >30 t9 k n3 | p t9 <20 q9 t5 t3 | t3 z n2 q3 t9 <80 | n4 p >30 n3 t4 q2 | q11 t4 t9 t2 <50 z | n2 t3 t4 >60 p q7
  | t6 n5 q10 t5 p >20 | t9 n4 z <60 n3 q5 | k t3 t9 q16 >30 t4 | t10 t4 n2 p >70 q4 | p t6 q6 t2 >80 n5 | t3 >80 q3 t6 t2 k | >60 q16 n2 t2 k t9
  | t3 p >20 t4 q5 t6 | n3 n2 t5 p <50 q12 | t5 n3 k <30 t6 q5 | k >70 q11 n5 n3 t10`);
/** Stufe 2: alle sieben Karten stimmen für eine Zahl, drei davon genügen */
const SIEBEN = liste(`>20 t6 t4 >50 t9 t2 t3 | t6 >30 t2 t5 <80 t10 t4 | n4 >30 t3 n2 t5 <70 t9 | t9 n4 t2 <30 n5 t3 <40 | t2 t6 t10 >50 >70 t3 n4
  | <70 <50 t3 n4 t6 t2 t10 | t2 t4 <40 t10 t5 n3 <60 | t2 t6 <20 t4 <70 t3 n5 | t9 >20 t3 e9 >30 n2 n5 | <20 n2 e9 n5 n3 n4 <40 | e6 t2 t4 n5 n3 <50 <20
  | >60 n4 n2 n5 e3 t3 >70 | >30 n5 n2 n4 >80 t3 e7 | e9 n4 n5 >20 >80 n2 n3 | >50 t4 e2 n3 n5 >80 t2 | >60 >80 n3 n5 t2 t4 e8 | t5 e5 <20 n4 n2 <70 t3
  | >70 n5 n4 t2 >50 n3 e6 | t2 n3 n4 >80 n5 >50 e4 | >30 e2 t3 t6 t2 >20 n4 | n3 e7 n4 n5 >80 n2 >20 | e5 t5 >50 n4 t3 n2 >40 | n5 n2 >40 n3 e3 n4 >80
  | n4 n3 e8 n5 t2 >80 >30 | t3 e4 t2 n5 t6 >80 >30 | <20 n2 n5 e3 n3 n4 <30 | n2 <40 n4 <30 t3 e1 n5`);
/** Stufe 3: sechs Karten, 6 bis 40 Reihenfolgen, in denen jede noch etwas wegnimmt */
const SECHS = liste(`t2 >80 >50 t6 t4 e6 | t9 <60 t3 <50 e5 t5 | t6 t4 >30 e8 <60 t2 | e2 t4 t6 <40 t3 <70 | t2 e6 >30 <40 t6 t4 | t9 n4 t2 <30 t6 <20
  | t10 >60 t9 t6 >30 t2 | n4 t2 t9 <40 <20 t6 | n5 t4 t3 <20 <60 t6 | >30 t10 >20 k t5 t4 | k <80 t4 t3 >30 t9 | t10 t2 t4 <70 t6 >40 | t6 <80 t4 e2 t3 <30
  | t2 t6 e2 >60 t9 >30 | >60 t4 t2 t3 >80 e6 | t5 t9 >20 >60 t2 t6 | e6 >30 t4 t9 t2 <60 | t6 >50 t9 >60 t4 n5 | n5 t2 <30 t6 <20 t9 | <30 <80 t6 t4 t2 e4
  | t3 n4 t5 <50 t9 >30 | t9 <60 t5 t3 e5 <70 | n3 t5 t10 <30 t4 <40 | t6 >60 t2 t4 >70 e2 | t5 t9 >60 t6 >70 t2 | t2 <70 t9 e4 t3 <60 | <70 t6 >20 t10 t3 t4
  | t4 >30 t10 <80 t5 t6 | >20 t6 <60 t3 t4 e8 | <50 t3 t4 <80 e8 t6`);

const zahlen = (karten: readonly string[]): number[] => uebrigeZahlen(karten.map((k) => aussage(k).aussage!));
/** Alle Zahlen, die zu a passen, passen auch zu b: Neben a nimmt b nichts mehr weg */
const stecktIn = (b: string, a: string): boolean => a !== b && zahlen([a, b]).length === zahlen([a]).length;
const zitat = (karten: readonly string[]): string => aufzaehlung(karten.map((k) => `„${k}“`));

function zweiKarten(karten: string[]): Draft {
  const paare = gruppen(karten.length, 2).map((g) => g.map((i) => karten[i - 1])).filter((p) => zahlen(p).length === 1);
  const immer = karten.find((k) => paare.every((p) => p.includes(k)) && (paare.length > 1 || zahlen([k]).length === Math.max(...paare[0].map((q) => zahlen([q]).length))));
  const b = siebBrett({ aussagen: karten }), verrat = (p: string[]) => (immer ? `Die Karte „${immer}“ gehört dazu.` : `In einer Lösung gehört die Karte „${p[0]}“ dazu.`);
  const [wenig, viel] = [...paare[0]].sort((x, y) => zahlen([x]).length - zahlen([y]).length);
  return knobelAufgabe({
    ...b, frage: "Lege zwei Karten so, dass von den Zahlen 1 bis 100 genau eine übrig bleibt.", loesung: legung(b.brett, paare[0]),
    tipps: ["Lege eine Karte allein. Bei welcher bleiben nur wenige Zahlen übrig?", "Behalte eine Karte, die viel wegnimmt, und probiere alle anderen dazu.", verrat(paare[0])],
    // beide Reihenfolgen: Auf welchem Platz eine Karte liegt, ist egal
    tippJeLoesung: paare.flatMap((p) => [p, [p[1], p[0]]].map((liegt) => ({ loesung: legung(b.brett, liegt), tipp: verrat(p) }))),
    weg: [
      { titel: "Eine strenge Karte", text: `„${wenig}“ lässt nur ${zahlen([wenig]).length} Zahlen übrig. Das ist ein guter Anfang.` },
      { titel: "Alle anderen dazu", text: `Mit „${viel}“ daneben bleibt nur die ${zahlen(paare[0])[0]} übrig.` },
    ],
    ueberraschung: "Zwei Karten haben 99 Zahlen aussortiert.",
  });
}

function siebenKarten(karten: string[]): Draft {
  const ziel = zahlen(karten)[0], loesungen = gruppen(karten.length, 3).map((g) => g.map((i) => karten[i - 1])).filter((p) => zahlen(p).length === 1);
  const liegen = loesungen[0], b = wegnehmBrett({ aussagen: karten, ziel }), stand = (p: string[]) => legung(b.brett, karten.map((k) => (p.includes(k) ? k : null)));
  const immer = karten.filter((k) => loesungen.every((p) => p.includes(k)));
  // die Karte, die am meisten wegnimmt, bleibt in jeder Lösung liegen (oder in einer)
  const streng = (auswahl: string[]) => [...auswahl].sort((x, y) => zahlen([x]).length - zahlen([y]).length)[0];
  const verrat = (p: string[]) => (immer.length ? `Die Karte „${streng(immer)}“ bleibt liegen.` : `In einer Lösung bleibt die Karte „${streng(p)}“ liegen.`);
  const doppelt = karten.filter((k) => !liegen.includes(k)).flatMap((k) => { const a = liegen.find((l) => stecktIn(k, l)); return a ? [`„${k}“ steckt schon in „${a}“.`] : []; });
  return knobelAufgabe({
    ...b, frage: `Alle sieben Karten stimmen für die ${ziel}, und nur die ${ziel} ist übrig. Nimm vier Karten weg, sodass am Ende immer noch nur die ${ziel} übrig ist.`, loesung: stand(liegen),
    tipps: [
      "Nimm eine Karte weg. Kommt keine Zahl dazu, war sie überflüssig.",
      "Manche Karte steckt schon in einer anderen. Durch 9 teilbar heißt zum Beispiel immer auch durch 3 teilbar.",
      verrat(liegen),
    ],
    tippJeLoesung: loesungen.map((p) => ({ loesung: stand(p), tipp: verrat(p) })),
    weg: [
      { titel: "Überflüssiges suchen", text: ["Nimm eine Karte weg. Kommt keine Zahl dazu, war sie überflüssig.", ...doppelt].join(" ") },
      { titel: "Drei bleiben", text: `Es genügen ${zitat(liegen)}. Nur die ${ziel} passt zu allen drei.` },
    ],
    ueberraschung: karten.includes("durch 9 teilbar") && karten.includes("durch 3 teilbar") ? "Durch 9 teilbar heißt immer auch durch 3 teilbar. Solche Karten helfen nebeneinander nicht." : `Drei Karten genügen, um die ${ziel} unter hundert Zahlen zu finden.`,
  });
}

/** Paar „eng vor weit“ für den ersten Tipp: lieber mit Teilbarkeit, sonst mit größer und kleiner */
const engesPaar = (karten: string[]): [string, string] => {
  const paare = karten.flatMap((a) => karten.filter((b) => stecktIn(b, a)).map((b): [string, string] => [a, b]));
  const art = (wort: string) => paare.find(([a, b]) => a.startsWith(wort) && b.startsWith(wort));
  return art("durch") ?? art("größer") ?? art("kleiner") ?? paare[0];
};

function sechsKarten(karten: string[]): Draft {
  const uebrig = new Map<string, number>([["", 100]]);
  const wieViele = (p: readonly string[]) => { const k = [...p].sort().join("|"); if (!uebrig.has(k)) uebrig.set(k, zahlen(p).length); return uebrig.get(k)!; };
  const loesungen = reihenfolgen(karten, karten.length, (p) => wieViele(p) < wieViele(p.slice(0, -1)));
  const reihe = loesungen[0], ziel = zahlen(karten)[0], b = reihenfolgeBrett({ aussagen: karten }), [eng, weit] = engesPaar(karten);
  return knobelAufgabe({
    ...b, frage: "Lege alle sechs Karten in eine Reihe. Jede Karte muss noch mindestens eine Zahl wegnehmen.", loesung: legung(b.brett, reihe),
    tipps: [
      `Leg „${eng}“ vor „${weit}“. Was nimmt die zweite Karte noch weg?`,
      "Karten, die nur wenig wegnehmen, gehören nach vorn. Die strengen kommen zum Schluss.",
      `In einer Lösung liegen vorn „${reihe[0]}“ und „${reihe[1]}“, ganz hinten liegt „${reihe[5]}“.`,
    ],
    weg: [
      { titel: "Wer muss vor wem", text: `„${weit}“ muss vor „${eng}“ liegen. Andersherum nimmt „${weit}“ nichts mehr weg.` },
      { titel: "Die strengen ans Ende", text: `Schieb die übrigen Karten so, dass für die letzte noch etwas übrig ist. Zum Beispiel: ${zitat(reihe)}.` },
      { titel: "Nachzählen", text: `Übrig sind nacheinander ${aufzaehlung(reihe.map((_, i) => wieViele(reihe.slice(0, i + 1))))}. Jede Karte hat etwas weggenommen.` },
    ],
    ueberraschung: `Dieselben Karten, andere Reihenfolge: Am Ende ist immer die ${ziel} übrig. Aber nur in ${loesungen.length} von 720 Reihenfolgen hat jede Karte etwas zu tun.`,
  });
}

const erzeuge = (level: Level, rng: Rng): Draft => (level === 1 ? zweiKarten(lies(pick(rng, PAARE))) : level === 2 ? siebenKarten(lies(pick(rng, SIEBEN))) : sechsKarten(lies(pick(rng, SECHS))));

export const werBinIch = raetselBlock("knobel-teil-wer-bin-ich", erzeuge);
