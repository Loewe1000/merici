// knobel-zuo-tabellen: Die Raupen. Raupen auf Blätter setzen, sodass zu einer bestimmten Zeit alles gefressen ist. Schlafen ist erlaubt.
import { knobelAufgabe, type StandVon, type ZahlenBrett } from "@schule/luecken/src/content/knobel";
import { minutenText, raupenLauf } from "@schule/luecken/src/content/knobel/form-raupen";
import { bruch } from "@schule/luecken/src/content/knobel/bruch";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „60,60:3:45*=12/20“: Minuten für eine Raupe allein, 3 Raupen, Ziel 45 Minuten (Stufe 3: Takt), * = mehrere Lösungen, je Zeitpunkt die Raupen auf den Blättern */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => {
  const [vorn, plan] = e.split("="), [blaetter, raupen, zeit] = vorn.split(":");
  return { blaetter: blaetter.split(",").map(Number), raupen: +raupen, zeit: parseInt(zeit, 10), mehrere: zeit.endsWith("*"), plan: plan.split("/").map((z) => [...z].map(Number)) };
});
const ZWEI = liste(`60,60:3:45*=12/20 20,20:3:15*=12/20 20,40:3:25=21/02 20,60:3:35=21/02 20,80:3:40*=11/03 20,80:3:45=21/02 20,90:3:45=12/02 20,120:3:65=21/02 30,40:3:25=12/20 30,80:3:40=12/02
  30,90:3:50=11/03 30,120:3:60*=11/03 40,40:3:30*=12/20 40,60:3:35=12/20 40,80:3:50=21/02 40,90:3:45=12/02 40,90:3:55=21/02 40,120:3:70=21/02 60,80:3:50=12/20 60,80:3:55=21/02
  60,90:3:70=11/03 60,120:3:75=21/02 80,80:3:60*=12/20 80,90:3:80=12/10 80,90:3:65=21/02 80,120:3:70=12/20 90,120:3:100=11/03 90,120:3:75=12/20 120,120:3:90*=12/20`);
const DREI = liste(`60,60,120:3:95*=021/002/300 60,80,90:3:120*=011/001/200 80,80,120:3:105*=012/120/200 30,80,90:3:70*=021/102/100 40,40,120:3:70*=003/120/200 80,90,120:3:155*=012/020/100
  30,80,120:3:85*=012/020/200 40,80,90:3:120*=011/101/100 40,90,120:3:175*=001/210/020 40,120,120:3:95*=012/120/200 80,90,120:3:180*=011/003/100 80,80,90:3:95*=012/110/300
  40,80,80:3:90*=002/210/020 80,90,90:3:120*=003/110/010 90,90,120:3:110*=012/110/300 40,60,90:3:65*=003/120/200 30,80,80:3:85*=201/011/030 80,80,80:3:90*=012/120/200
  40,90,120:3:100*=012/110/100 40,40,80:3:90*=010/201/002 40,40,90:3:60*=021/102/100 80,120,120:3:190*=001/120/200 90,120,120:3:140*=003/110/030 40,80,120:3:85*=012/120/200
  40,60,120:3:115*=021/002/100 30,120,120:3:125*=201/011/030 40,40,80:3:65*=120/201/002 40,40,60:3:75*=010/102/200 60,60,80:3:115*=010/201/002 60,80,120:3:175*=001/210/020
  60,80,90:3:95*=002/120/200 90,90,120:3:145*=011/003/200 60,80,120:3:90*=003/120/200 80,80,120:3:130*=011/102/200 40,120,120:3:105*=201/012/020 30,80,120:3:105=011/102/200
  40,40,60:3:65*=011/102/200 80,120,120:3:115*=012/120/200 30,40,120:3:65*=003/120/200 30,40,80:3:65*=002/120/200`);
const TAKT = liste(`20,40,120:3:20*=021/102/003 40,40,80:3:20*=020/201/003 50,50,100:3:25*=020/201/003 40,60,120:4:20*=030/202/004 20,20,120:3:20*=011/102/003 60,80,100:4:20*=040/301/004
  60,60,120:4:20*=031/301/004 20,30,70:4:10*=031/202/004 20,20,40:3:10*=020/201/003 30,30,120:4:15*=022/202/004 30,30,60:4:10*=031/301/004 40,100,100:4:20*=202/013/040
  30,60,90:4:15*=040/202/004 20,40,80:3:20*=020/101/003 20,40,100:3:20*=020/102/003 20,20,100:4:20*=010/101/004 20,20,50:3:10*=021/201/003 20,40,50:4:10*=040/201/004
  20,60,120:4:20*=030/102/004 20,20,80:4:10*=022/202/004 40,60,80:3:20*=030/201/003 20,30,40:3:10*=030/201/003 20,20,70:4:10*=021/202/004 20,30,60:4:10*=030/202/004
  20,80,100:4:20*=040/101/004 20,80,120:4:20*=040/102/004 40,80,120:4:20*=040/202/004 40,80,100:4:20*=040/201/004 20,100,120:4:20*=103/013/040 60,90,120:3:30*=030/201/003
  40,40,100:3:20*=021/201/003 30,120,120:3:30*=102/012/030 30,60,120:3:30*=020/101/003 30,30,50:4:10*=030/301/004 30,40,50:4:10*=040/301/004 20,100,100:4:20*=102/013/040
  20,60,80:3:20*=030/101/003 20,40,60:4:10*=040/202/004 60,60,100:4:20*=030/301/004 20,80,80:3:20*=102/012/030`);

const WORT = ["null", "eine", "zwei", "drei", "vier"], gross = (s: string) => s[0].toUpperCase() + s.slice(1);
const reihe = (z: readonly (number | string)[]) => `${z.slice(0, -1).join(", ")} und ${z.at(-1)}`;

function erzeuge(level: Level, rng: Rng): Draft {
  const e = pick(rng, level === 1 ? ZWEI : level === 2 ? DREI : TAKT), { blaetter, raupen, zeit, mehrere, plan } = e, summe = blaetter.reduce((a, b) => a + b, 0);
  const lauf = raupenLauf({ blaetter, raupen }, plan), offen = lauf.zeilen.filter((z) => z.dauer);
  const brett: ZahlenBrett = {
    art: "zahlen", form: "raupen", raupen: { blaetter, raupen },
    felder: plan.flatMap((_, z) => blaetter.map((_, i) => ({ name: `z${z + 1}b${i + 1}`, titel: `Blatt ${i + 1}`, stell: "stufen" as const, stellen: 1, von: 0, bis: raupen }))),
  };
  const loesung: StandVon<ZahlenBrett> = { art: "zahlen", texte: plan.flat().map(String) };
  const anfang = "Auf jedem Blatt steht, wie viele Minuten eine Raupe allein daran frisst.";
  const plaene = offen.map((z, i) => `${["Am Anfang", "Danach", "Zum Schluss"][i === offen.length - 1 && i > 0 ? 2 : i]}: ${reihe(z.werte.map((w, k) => (z.leer[k] ? "leer" : w)))}.`).join(" ");
  const abschnitte = { titel: `${mehrere ? "Ein" : "Der"} Plan`, text: `So viele Raupen sitzen auf den Blättern. ${plaene} Die Abschnitte dauern in Minuten:`, rechnung: [`${offen.map((z) => minutenText(z.dauer!)).join(" + ")} = ${minutenText(lauf.ende)}`] };
  return knobelAufgabe({
    brett, loesung, formeln: true, ablauf: { dauer: 3.6 },
    frage: level < 3 ? `${anfang} Setze die ${raupen} Raupen so, dass nach genau ${zeit} Minuten alles weg ist.` : `${anfang} Setze die ${raupen} Raupen so, dass alle ${zeit} Minuten genau ein Blatt leer wird.`,
    regelzeile: "Alle fressen gleich schnell, Schlafen ist erlaubt. Jede Raupe bleibt auf ihrem Blatt, bis es leer ist.",
    regeln: [level < 3 ? { r: "raupen.zeit", ziel: zeit } : { r: "raupen.takt", takt: zeit }],
    verlauf: { titel: "Schon probiert", hoechstens: 3, zeile: level < 3 ? { m: "raupen.zeile" } : { m: "raupen.zeile", takt: true }, erst: "geprueft" },
    tipps: [
      level === 1 ? "Schau, wie lange eine, zwei oder drei Raupen an einem Blatt fressen." : level === 2 ? "Fressen alle drei die ganze Zeit, geht es schneller. Wie viel schneller?" : `Schau, wie viel eine Raupe in ${zeit} Minuten schafft.`,
      level === 1 ? "Zähle Raupen mal Minuten. Zusammen müssen die Blätter herauskommen." : level === 2 ? "Zähle Raupen mal Minuten. So siehst du, wie viel geschlafen wird." : "Denk rückwärts. Was muss vom letzten Blatt am Ende übrig sein?",
      `${mehrere ? "Bei einer Lösung sitzen am Anfang" : "Am Anfang sitzen"} auf den Blättern ${reihe(plan[0])} Raupen.`,
    ],
    weg: level < 3
      ? [
        { titel: "So viel ist zu fressen", text: "Eine Raupe allein braucht für alle Blätter so viele Minuten:", rechnung: [`${blaetter.join(" + ")} = ${summe}`] },
        { titel: "So viel könnten sie schaffen", text: `${gross(WORT[raupen])} Raupen kommen in ${zeit} Minuten auf`, rechnung: [`${raupen} · ${zeit} = ${raupen * zeit}`] },
        { titel: "So viel wird geschlafen", text: "Den Unterschied verschlafen sie, zusammen gerechnet:", rechnung: [`${raupen * zeit} − ${summe} = ${raupen * zeit - summe}`] },
        abschnitte,
      ]
      : [
        { titel: "In Portionen denken", text: `In ${zeit} Minuten schafft eine Raupe eine Portion von ${zeit}. So viele Portionen haben die Blätter:`, rechnung: blaetter.filter((b, i) => blaetter.indexOf(b) === i).map((b) => `${b} : ${zeit} = ${b / zeit}`) },
        { titel: "Vom Ende her", text: `Im letzten Abschnitt fressen höchstens ${WORT[raupen]} Raupen am letzten Blatt. Mehr als ${WORT[raupen]} Portionen dürfen dann nicht übrig sein.` },
        abschnitte,
      ],
    ...(level === 1 ? { ueberraschung: `Schneller als ${minutenText(bruch(summe, raupen))} Minuten geht es nie, auch nicht mit dem besten Plan.` } : level === 2 ? { ueberraschung: `Drei Raupen ohne Schlaf brauchen nur ${minutenText(bruch(summe, raupen))} Minuten, egal in welcher Reihenfolge.` } : {}),
  });
}

export const raupen = raetselBlock("knobel-zuo-tabellen", erzeuge);
