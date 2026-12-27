// knobel-gl-saft: An der Saftbar. Umgießen, sodass sich der Saft im Zielglas jedes Mal verdoppelt, bis alles gleich voll oder ein Glas leer ist.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { glasName, saftLauf, verdopple } from "@schule/luecken/src/content/knobel/art-verdoppeln";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { merke, reihe, zahlwort } from "../knobel-k5-raetsel/suche";

/** Becher am Anfang, dann die Schritte einer Musterlösung („AC“ = von A nach C). Kürzer geht es in keinem Rätsel */
const LISTEN = [`10 10 4 AC BA AB | 5 11 8 BA AB BA | 10 11 3 BC AC CA | 13 6 5 AC CB BC | 8 13 3 BC BC CB | 5 12 7 CA AC BC | 12 1 11 CB CB AB | 2 16 6 BA BC CA | 10
  13 1 BC AC BC | 17 5 2 AB BC AC | 14 7 3 BC AC CB | 7 6 11 CA AB BC | 13 7 4 AB BA AC | 17 3 4 AB AB BC | 8 7 9 CB BC BC | 1 14 9 CA BA BA | 7 15 2 BA
  AC AC | 8 1 15 CB CB CB | 4 18 2 BA BC BC | 5 10 9 CA AC BA AB | 4 15 5 BA BC CB BC | 9 11 4 AC BA AB BA | 5 3 16 AB BA CA CB | 17 6 1 AB AC AC BC | 7
  16 1 AC AC BA BC | 3 2 19 CA AB CA CB | 1 18 5 BA BC CA BA | 10 7 7 AB CA BA AC | 13 2 9 AC CA CB CB | 4 19 1 BA BC BC BC | 2 20 2 BA BA BC BC`, `3 2 19 8 CA AB CA CB | 16 6 4 6 AB AD BA DC | 12 3 12 5 DB BD AB CD | 2 6 20 4 BA CA CB CD | 4 15 4 9 BD DA DB BC | 10 5 13 4 AD CB BA AB | 4 2 15 11
  DA CD DB DB | 9 7 10 6 AB BD CA DA | 10 1 6 15 DB AB DC CB | 16 6 9 1 AB CD AD BD | 15 2 3 12 AC CB AB DC | 5 7 14 6 BA AB CD DB | 9 7 15 1 AD CB BD
  BD | 10 16 1 5 DC AC BC BD | 2 4 17 9 CD DA DA DB | 12 10 7 3 CD AC BD DB | 12 1 15 4 AD CB CB CB | 3 2 16 11 CB DA CA AB | 9 8 3 12 AC BA CB AB DC |
  9 20 1 2 AC BC BC BD BD | 20 6 5 1 AB AC AD CD BD | 2 1 13 16 CA CB CB DA DB | 9 18 2 3 AC AD BA BD DC | 2 11 1 18 BA BC DA DC DC | 8 21 1 2 BC BC BC
  BD BD | 13 7 3 9 AC BC DB AB CB | 15 5 2 10 AB AC BC DB BD | 10 1 19 2 AD CB CB CB CD | 3 15 8 6 BA CA DC AC BD | 1 5 15 11 BA DB CD DA DA | 5 20 3 4
  AC BA BA BC CD | 1 17 3 11 BA BA DC BC CA | 1 7 6 18 BA BA DA DC CB | 1 11 13 7 BA BA CD DC CA | 6 21 1 4 AC BA AC BC BD | 20 3 7 2 AB AC AD CB BD`, `24 2 9 CB CB AB AB | 17 10 4 AC AC CA AB | 19 12 5 AC AC BA AB | 27 1 11 CB CB AB BC | 11 22 7 AC BC CA AB | 20 3 13 CB CB BC BC | 14 24 1 BC AC AC AC
  | 2 24 5 BC CA BA AC | 13 22 4 AC BC CA AC BC | 22 6 7 AB AB CA BA AB | 3 22 14 BA CA BA AC AC | 15 11 7 BC AC CA CA AB | 5 26 8 CA BC AC CA AC | 15
  13 7 AB BA CA BA AB | 16 10 13 AB CA BA AB AB | 17 5 13 AB CB BA AB AB | 16 18 5 AC AC CB BA AC | 16 5 9 AB AC BA CA AB | 20 8 9 AB AC BA CA AC | 11
  14 8 AC CA CA AC BC | 11 17 7 AC BC CA CA AC | 19 13 7 AB BA BA AB AB | 5 20 14 BA CA AC BC AC | 8 3 12 AB BA CA AB BC | 20 2 9 AB CB AB BC AC | 11 16
  4 AC CA BA AC BC | 11 3 25 AB AB CA BA AB | 9 2 16 CA AC CB CB BC | 9 5 25 AB CB BA CA AB | 8 20 5 AC BA CA AC AC | 18 11 4 AB BA BA AB AB BC | 13 9 5
  AB BA BA AB BC AC | 21 5 13 AB AB CA BA AB AB | 8 18 13 BA AB CA BA AB AB`].map((l) => l.split("|").map((e) => e.trim().split(/\s+/)));

/** alle Schrittfolgen bis zum Ziel: erster Schritt und Füllung vor dem letzten */
const loesungen = merke((anfang: string, plaetze: number, leer: boolean): { erster: string; davor: string }[] => {
  const out: { erster: string; davor: string }[] = [], fertig = (g: readonly number[]) => (leer ? g.includes(0) : g.every((m) => m === g[0]));
  const geh = (g: number[], n: number, erster: string) => {
    for (let von = 0; von < g.length; von++) for (let nach = 0; nach < g.length; nach++) {
      const neu = verdopple(g, [von, nach]), e = erster || `${glasName(von)} nach ${glasName(nach)}`;
      if (neu && fertig(neu)) out.push({ erster: e, davor: reihe(g) }); else if (neu && n > 1) geh(neu, n - 1, e);
    }
  };
  geh(anfang.split(" ").map(Number), plaetze, "");
  return out;
});

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, LISTEN[level - 1]), glaeser = eintrag.filter((t) => /\d/.test(t)).map(Number), schritte = eintrag.filter((t) => /[A-D]/.test(t)).map((s) => [...s].map((b) => b.charCodeAt(0) - 65) as [number, number]);
  const leer = level === 3, plaetze = schritte.length, brett = { art: "verdoppeln" as const, glaeser, plaetze }, lauf = saftLauf(brett, schritte), davor = lauf[plaetze - 1], alle = loesungen(glaeser.join(" "), plaetze, leer), folge = schritte.map((s) => s.map(glasName).join(" nach ")).join(", ");
  const summe = glaeser.reduce((a, b) => a + b, 0), stand = (g: readonly number[]) => reihe(g), erster = schritte[0].map(glasName).join(" nach ");
  return knobelAufgabe({
    frage: leer ? `Gieße höchstens ${plaetze}-mal um, bis ein Glas ganz leer ist.` : `Gieße höchstens ${plaetze}-mal um, bis in allen ${zahlwort(glaeser.length)} Gläsern gleich viel Saft ist.`,
    regelzeile: "Gieße immer genau so viel um, dass sich der Saft im anderen Glas verdoppelt.",
    brett, regeln: [{ r: leer ? "verdoppeln.leer" : "verdoppeln.gleich" }], loesung: { art: "verdoppeln", schritte }, formeln: true, ablauf: { dauer: Math.min(4, 0.6 + 0.8 * schritte.length), wann: "geloest" },
    tipps: leer
      ? ["Wann wird ein Glas beim Umgießen ganz leer? Schau dabei auf das andere Glas.", "Zwei Gläser müssen vorher gleich voll sein. Denk von dort aus rückwärts.", alle.every((l) => l.erster === erster) ? `Gieße zuerst von ${erster}.` : `Bei einer Lösung gießt du zuerst von ${erster}.`]
      : ["Wie viel Saft muss am Ende in jedem Glas sein?", "Denk rückwärts. Vor dem letzten Umgießen war ein Glas nur halb so voll. Wohin kam die andere Hälfte?", `${alle.every((l) => l.davor === stand(davor)) ? "Vor" : "Bei einer Lösung sind es vor"} dem letzten Umgießen${alle.every((l) => l.davor === stand(davor)) ? " sind es" : ""} ${stand(davor)} Becher.`],
    weg: leer
      ? [{ titel: "Wann ein Glas leer wird", text: "Ein Glas wird nur leer, wenn im anderen genauso viel ist. Vor dem letzten Umgießen sind es", rechnung: [stand(davor)] }, { titel: "Rückwärts denken", text: "Von dort geht es rückwärts. Das sind die Füllungen vom Anfang bis dahin", rechnung: lauf.slice(0, -1).map(stand) }, { titel: "Umgießen", text: `Gieße der Reihe nach von ${folge}.` }]
      : [{ titel: "Das Ziel", text: `Zusammen sind es ${summe} Becher, am Ende also ${summe / glaeser.length} in jedem Glas.` }, { titel: "Rückwärts denken", text: "Rückwärts wird ein Glas halbiert, und die Hälfte kommt ins andere zurück. Das sind die Füllungen vom Ende bis zum Anfang", rechnung: [...lauf].reverse().map(stand) }, { titel: "Umgießen", text: `Gieße der Reihe nach von ${folge}.` }],
    ueberraschung: leer ? "Mit drei Gläsern geht das immer, egal wie viele ganze Becher am Anfang drin sind. Manchmal dauert es nur länger." : "Jetzt kommst du nicht mehr zurück. Beim nächsten Umgießen wäre ein Glas leer.",
  });
}

export const saft = raetselBlock("knobel-gl-saft", erzeuge);
