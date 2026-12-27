// knobel-exp-72: Nebel auf der Bühne. Zu sechs Zeiten Nebelstöße verteilen, dazwischen verschwindet immer derselbe Anteil; der Nebel soll eine Stunde lang
// weder zu dünn noch zu dicht sein.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { faktor, type NebelAngabe, verlaufVon, verstoss } from "@schule/luecken/src/content/knobel/form-nebel";
import type { Level, Rng } from "../../types";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** was nach 10 Minuten bleibt in % (w = √0,5) : Stärke je Stoß : von-bis : Pausen (1 = Minute 10) : feste Zahl von Stößen. Nie geht es auf, wenn man nach dem Anfang jedes
 *  Mal gleich viele Stöße nimmt */
const LISTEN = [`50:80:60-260:4 50:40:40-160:35: 50:100:50-300:35: 50:60:30-180:14: 50:60:30-185:15 50:50:75-315:5 50:60:105-420:4 50:100:100-400:14: 50:40:40-185:35
  50:60:30-180:13: 50:60:45-205:5 50:60:90-360:4: 50:60:45-200:5 50:80:140-560:5: 50:50:75-310:4 50:80:100-500:35: 50:40:40-200:15 50:100:50-320:14
  50:80:80-320:13: 50:60:60-290:25 50:100:75-300:3: 50:100:75-340:2: 50:20:20-100:15 50:40:30-135:3: 50:20:20-90:14: 50:20:15-75:5: 50:60:45-200:4:
  50:40:40-180:25: 50:50:50-225:35: 50:20:25-100:3:`, `70:100:300-660:35: 70:100:300-900:3:12 60:100:150-450:2:9 80:80:240-530:13:9 75:40:40-120:1:4 80:40:80-240:13:6 70:40:120-265:5:12 75:50:125-375:13:9
  75:50:75-165:2: 60:100:200-600:3:12 60:100:200-600:5:12 60:80:200-600:2:15 80:40:60-110:2: 80:20:70-125:2:10 75:100:350-770:35:12 70:40:60-180:13:
  75:40:110-200:4 75:60:150-375:13:9 80:20:20-55:5:4 75:40:80-175:35: 80:100:250-625:3:7 80:100:100-250:3: 80:80:160-480:15:6 60:80:200-600:4:15
  75:20:60-110:4: 70:80:240-720:5:12 70:100:250-750:3:10 80:40:60-130:15: 60:20:15-60:4:8 80:100:250-625:35:7`, `w:60:150-450:5:10 w:40:100-300:3:16 w:100:200-600:1:13 w:80:200-500:3:14 w:50:150-450:35:12 w:60:210-460::13 w:80:280-700:3:19 w:80:160-480:5:12
  w:20:40-120:2:8 w:60:210-630::13 w:20:60-150:35:12 w:60:180-395:3:12 w:100:300-750:35:14 w:40:120-300:3:16 w:60:180-450:2:16 w:20:40-90:2:9
  w:60:180-540::20 w:60:120-300:2:8 w:20:45-110:14:10 w:50:150-330:2:15 w:20:40-90:2:8 w:100:200-600:14:13 w:20:70-210:5:20 w:40:140-250::14
  w:100:300-660:3:12 w:80:280-505::14 w:100:350-700::13 w:80:200-500:35:12 w:20:30-75:2:8 w:60:150-375:5:10`].map((t) => t.split(/\s+/));
const WORT = ["kein Stoß", "ein Stoß", "zwei Stöße", "drei Stöße", "vier Stöße", "fünf Stöße"];
const summe = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);

/** alle Verteilungen, die passen; bricht beim ersten Verstoß ab */
function loesungen(n: NebelAngabe, pausen: readonly number[], hoechstens: number): number[][] {
  const out: number[][] = [];
  const weiter = (l: number[]) => {
    const v = l.length ? verstoss(n, l) : null;
    if (v) return;
    if (l.length === 6) { if (!n.gesamt || summe(l) === n.gesamt) out.push(l); return; }
    for (let s = 0; s <= (pausen.includes(l.length) ? 0 : hoechstens); s++) weiter([...l, s]);
  };
  weiter([]);
  return out;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const [bleibt, stoss, grenzen, sperre, gesamt] = pick(rng, LISTEN[level - 1]).split(":"), [min, max] = grenzen.split("-").map(Number), pausen = [...sperre].map(Number), hoechstens = level === 1 ? 4 : 5;
  // dieselbe Aufgabe mit einem anderen Stoß: beide Grenzen wachsen mit, die Lösungen bleiben
  const s = pick(rng, [20, 40, 50, 60, 80, 100, 120].filter((x) => (min * x) % (5 * Number(stoss)) === 0 && (max * x) % (5 * Number(stoss)) === 0)), k = s / Number(stoss);
  const n: NebelAngabe = { bleibt: bleibt === "w" ? "wurzel" : Number(bleibt) / 100, stoss: s, min: min * k, max: max * k, ...(gesamt ? { gesamt: Number(gesamt) } : {}) }, q = faktor(n), text = bleibt === "50" ? "1/2" : bleibt === "w" ? "0,707" : String(n.bleibt).replace(".", ",");
  const alle = loesungen(n, pausen, hoechstens), l = pick(rng, alle), zeigt = pausen.includes(4) ? 3 : 4, stand = (z: readonly number[]) => ({ art: "zahlen" as const, texte: z.map(String) });
  const teil = (z: readonly number[]) => `am Anfang ${WORT[z[0]]} und in Minute ${zeigt * 10} ${WORT[z[zeigt]]}`, t = tippDrei(alle, l, stand, (z) => `Es sind ${teil(z)}.`, (z) => `Bei einer Lösung sind es ${teil(z)}.`);
  const nachPause = Math.ceil(n.min / (q * q) - 1e-9), jedesMal = Math.ceil(n.min / q - 1e-9), rund = (x: number) => String(Math.round(x));
  const zeilen = verlaufVon(n, l).map((z, i) => (i === 6 ? `Minute 60: ${rund(z.vor)}` : l[i] ? `Minute ${z.minute}: ${rund(z.vor)} + ${l[i]} · ${s} = ${rund(z.nach)}` : `Minute ${z.minute}: ${rund(z.vor)}`));
  return knobelAufgabe({
    frage: `Unter ${n.min} sieht man die Laser nicht, über ${n.max} piept der Rauchmelder. Halte den Nebel ${n.gesamt ? `mit genau ${n.gesamt} Stößen ` : ""}eine Stunde lang dazwischen.`,
    regelzeile: `Ein Stoß bringt ${s}. ${level === 1 ? "Alle 10 Minuten halbiert sich der Nebel." : level === 2 ? `Nach 10 Minuten sind noch ${bleibt}\u00a0% des Nebels da.` : "Der Nebel halbiert sich alle 20 Minuten, nicht alle 10."}${pausen.length ? ` In Minute ${pausen.map((p) => p * 10).join(" und ")} ist Pause.` : ""}`,
    brett: { art: "zahlen", form: "nebel", nebel: n, felder: l.map((_, i) => ({ name: `m${i * 10}`, titel: `Minute ${i * 10}`, stell: "stufen" as const, von: 0, bis: hoechstens, stellen: 1, ...(pausen.includes(i) ? { fest: "0" } : {}) })) },
    regeln: [...(n.gesamt ? [{ r: "nebel.gesamt" }] : []), { r: "nebel.band" }], formeln: true, ablauf: { dauer: 3.6 }, loesung: stand(l),
    tipps: [
      level === 3 ? "Nach 20 Minuten ist noch die Hälfte da. Wie viel ist es wohl nach 10 Minuten? Drei Viertel sind es nicht." : "Wie stark muss der Nebel direkt nach einem Stoß sein, damit er 10 Minuten später noch reicht?",
      `${level === 3 ? "Gesucht ist der Faktor, der zweimal angewendet 0,5 ergibt. Er heißt √0,5, das ist etwa 0,707. " : ""}${pausen.length ? `Vor einer Pause muss der Nebel ${level === 3 ? "" : "20 Minuten reichen. Er muss also "}mindestens ${nachPause} stark sein.` : `Direkt nach jedem der sechs Zeitpunkte muss der Nebel mindestens ${jedesMal} stark sein.`}`,
      t.tipp,
    ],
    ...t.mehr,
    weg: [
      { titel: "Der Faktor", text: level === 3 ? "Alle 10 Minuten wird mit 0,707 malgenommen. Zweimal nacheinander ergibt das die Hälfte." : `Alle 10 Minuten wird mit ${text} malgenommen.`, ...(level === 3 ? { rechnung: ["0,707 · 0,707 ≈ 0,5"] } : {}) },
      { titel: "Rückwärts denken", text: pausen.length ? `Vor einer Pause muss der Nebel für 20 Minuten reichen, also mindestens ${nachPause} stark sein. Sonst genügen ${jedesMal}.` : `Nach jedem Zeitpunkt müssen es mindestens ${jedesMal} sein, damit 10 Minuten später noch ${n.min} da sind.` },
      { titel: "Zeit für Zeit", text: `Gerundet, alles zwischen ${n.min} und ${n.max}`, rechnung: zeilen },
    ],
    ueberraschung: ["Bei immer gleich vielen Stößen würde der Nebel nicht endlos dichter.", "Am Ende ersetzt jeder Stoß nur noch, was in der Zwischenzeit verschwunden ist.", "Nach 10 Minuten fehlt nicht etwa ein Viertel. Es fehlen fast 30\u00a0%."][level - 1],
  });
}
export const exp72 = raetselBlock("knobel-exp-72", erzeuge);
