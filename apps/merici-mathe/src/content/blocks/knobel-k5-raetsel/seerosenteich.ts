// knobel-rech-seerose: Seerosen so einsetzen, dass der Teich am letzten Abend genau voll ist.
import { einstellung, knobelAufgabe, seerosen, teichBrett } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { auswahlen, merke, reihe } from "./suche";

const abends = (faktor: number, tage: readonly number[]) => seerosen(faktor, tage), summe = (z: readonly number[]) => z.reduce((a, b) => a + b, 0);
/** aus einem Bereich alles, was genau ziel Blätter am letzten Abend ergibt */
const nachZiel = (faktor: number, einstellungen: number[][]) => { const m = new Map<number, number[][]>(); for (const t of einstellungen) { const z = abends(faktor, t).at(-1)!; m.set(z, [...(m.get(z) ?? []), t]); } return m; };

/** Stufe 1: 2 bis 4 Blätter an fünf Tagen; jede Zahl geht auf genau eine Weise. 10 und 12 sind zu schnell gefunden. */
export const TEICH1 = merke(() => [...nachZiel(2, auswahlen([0, 1], 5))].filter(([ziel, [t]]) => ziel >= 9 && ziel <= 30 && ziel !== 10 && ziel !== 12 && summe(t) >= 2 && summe(t) <= 4).map(([ziel, [tage]]) => ({ ziel, tage })));
/** Stufe 3: Ziele ab 41, bei denen man mindestens zweimal abschneidet; auch hier genau eine Weise */
export const TEICH3 = merke(() => [...nachZiel(3, auswahlen([-1, 0, 1], 5))].filter(([ziel, [t]]) => ziel >= 41 && t.filter((x) => x < 0).length >= 2).map(([ziel, [tage]]) => ({ ziel, tage })));
/** alle Arten, so viele Blätter auf sieben Tage zu verteilen */
const verteilungen = (blaetter: number, tage = 7): number[][] => (tage === 1 ? [[blaetter]] : Array.from({ length: blaetter + 1 }, (_, i) => i).flatMap((i) => verteilungen(blaetter - i, tage - 1).map((r) => [i, ...r])));
/** Stufe 2: 4 oder 5 Blätter, 2 bis 4 Lösungen, und mit mindestens zwei Blättern weniger ginge es auch */
export const TEICH2 = merke(() => [4, 5].flatMap((blaetter) => [...nachZiel(2, verteilungen(blaetter))].map(([ziel, loesungen]) => ({ ziel, blaetter, loesungen, sparsam: ziel.toString(2).replaceAll("0", "").length }))
  .filter((a) => a.ziel >= 20 && a.ziel <= 98 && a.loesungen.length >= 2 && a.loesungen.length <= 4 && a.sparsam <= blaetter - 2)));

const wort = (n: number) => ["kein", "ein", "zwei", "drei", "vier", "fünf"][n] ?? String(n), blatt = (n: number) => `${n} ${n === 1 ? "Blatt" : "Blätter"}`;
const tageText = (tage: readonly number[], was: number) => reihe(tage.flatMap((t, i) => (t === was ? [`${i + 1}.`] : [])));

function blattOderKeins(rng: Rng): Draft {
  const { ziel, tage } = pick(rng, TEICH1()), a = abends(2, tage), gerade = ziel % 2 === 0, frueher = a.slice(0, 3).filter((x) => x > 0).reverse();
  return knobelAufgabe({
    ...teichBrett({ tage: 5, ziel, art: "blatt" }),
    frage: `Jede Nacht verdoppeln sich alle Blätter im Teich. An jedem Tag darfst du ein neues Blatt einsetzen oder keins. Am Abend des 5. Tages sollen es genau ${ziel} Blätter sein.`,
    loesung: einstellung(...tage),
    tipps: [
      "Setze nur ein Blatt am 1. Tag ein. Wie viele werden daraus? Und wenn du es erst am 3. Tag einsetzt?",
      `Denke vom letzten Abend rückwärts. ${ziel} ist ${gerade ? "gerade" : "ungerade"}. Musst du am 5. Tag ein Blatt einsetzen?`,
      `Am Abend des 4. Tages sind es ${a[3]} Blätter.`,
    ],
    weg: [
      { titel: "Rückwärts denken", text: gerade ? `${ziel} ist gerade, also kam am 5. Tag kein Blatt dazu. Am Abend vorher war es die Hälfte, also ${a[3]}.` : `${ziel} ist ungerade, also kam am 5. Tag ein Blatt dazu. Davor waren es ${ziel - 1}, am Abend vorher ${a[3]}.` },
      { titel: "Weiter zurück", text: `An den Abenden davor waren es ${reihe(frueher)}. Neue Blätter kommen also am ${tageText(tage, 1)} Tag dazu.` },
    ],
    ueberraschung: `Einen Abend vorher waren es erst ${a[3]} Blätter. ${gerade ? "Genau" : "Fast"} die Hälfte des Teichs füllt sich in der letzten Nacht.`,
  });
}

function vorrat(rng: Rng): Draft {
  const { ziel, blaetter, loesungen, sparsam } = pick(rng, TEICH2()), tage = loesungen[0];
  const tipp = (t: number[]) => { const i = t.findIndex((x) => x > 0); return `${loesungen.length > 1 ? "Bei einer Lösung" : `Am ${i + 1}. Tag`} ${t[i] === 1 ? "kommt" : "kommen"} ${loesungen.length > 1 ? `am ${i + 1}. Tag ` : ""}${t[i] === 1 ? "ein Blatt" : `${wort(t[i])} Blätter`} in den Teich${i ? ", vorher keins" : ""}.`; };
  return knobelAufgabe({
    ...teichBrett({ tage: 7, ziel, art: "vorrat", blaetter }),
    frage: `Jede Nacht verdoppeln sich alle Blätter im Teich. Setze alle ${wort(blaetter)} Blätter ein, auch mehrere an einem Tag. Am Abend des 7. Tages sollen es genau ${ziel} Blätter sein.`,
    loesung: einstellung(...tage),
    tipps: [`Schaffst du die ${ziel} erst einmal mit weniger Blättern? Dann hast du einen Anfang.`, "Ein Blatt an einem Tag bringt genauso viel wie zwei Blätter am Tag danach.", tipp(tage)],
    tippJeLoesung: loesungen.map((t) => ({ loesung: einstellung(...t), tipp: tipp(t) })),
    weg: [
      { titel: "Was ein Blatt bringt", text: "Aus einem Blatt werden bis zum 7. Abend 64, 32, 16, 8, 4, 2 oder 1. Je später es kommt, desto weniger." },
      { titel: "Zusammensetzen", text: `Mit ${wort(blaetter)} Blättern geht es zum Beispiel so.`, rechnung: [`${tage.flatMap((n, i) => Array<number>(n).fill(2 ** (6 - i))).join(" + ")} = ${ziel}`] },
    ],
    ueberraschung: sparsam === 1 ? "Eigentlich hätte ein einziges Blatt gereicht." : `Eigentlich hätten ${wort(sparsam)} Blätter gereicht.`,
  });
}

function schneiden(rng: Rng): Draft {
  const { ziel, tage } = pick(rng, TEICH3()), a = abends(3, tage), drei = 3 * a[3], tat = (t: number) => (t === 1 ? "ein Blatt einsetzen" : t === -1 ? "ein Blatt abschneiden" : "nichts tun");
  return knobelAufgabe({
    ...teichBrett({ tage: 5, ziel, faktor: 3, art: "schneiden" }),
    frage: `Diese Seerosen verdreifachen sich jede Nacht. An jedem Tag darfst du ein Blatt einsetzen, ein Blatt abschneiden oder nichts tun. Am Abend des 5. Tages sollen es genau ${ziel} Blätter sein.`,
    loesung: einstellung(...tage),
    tipps: [
      "Wie viele werden aus einem einzigen Blatt vom 1. Tag? Und wie viele fehlen am Ende, wenn du am 2. Tag eins abschneidest?",
      tage[4] === 0 ? `Denke rückwärts. ${ziel} kann man durch 3 teilen. Was heißt das für den 5. Tag?`
        : `Denke rückwärts. Am Morgen des 5. Tages ist die Blattzahl durch 3 teilbar, denn alles hat sich gerade verdreifacht. Welche solche Zahl liegt direkt neben ${ziel}?`,
      `Am Abend des 4. Tages sind es ${a[3]} Blätter.`,
    ],
    weg: [
      { titel: "Rückwärts denken", text: tage[4] === 0 ? `${ziel} ist durch 3 teilbar. Also am 5. Tag nichts tun, vorher waren es ${a[3]}.` : `Neben ${ziel} liegt ${drei}, das ist durch 3 teilbar. Also am 5. Tag ${tat(tage[4])}, vorher waren es ${a[3]}.` },
      { titel: "Weiter zurück", text: `Genauso geht es Tag für Tag. An den Abenden davor waren es ${reihe([a[2], a[1], a[0]])}.` },
      { titel: "Vorwärts", text: `Eingesetzt wird am ${tageText(tage, 1)} Tag, abgeschnitten am ${tageText(tage, -1)} Tag. Am Ende sind es ${blatt(ziel)}.` },
    ],
    ueberraschung: "So geht jede Blattzahl von 1 bis 121, und jede auf genau eine Weise.",
  });
}

export const seerosenteich = raetselBlock("knobel-rech-seerose", (level: Level, rng: Rng) => (level === 1 ? blattOderKeins(rng) : level === 2 ? vorrat(rng) : schneiden(rng)));
