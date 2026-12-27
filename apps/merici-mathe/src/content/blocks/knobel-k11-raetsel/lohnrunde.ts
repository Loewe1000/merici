// Knobelaufgabe „Die Lohnrunde“ (knobel-k11-durchschnitt): Ein Chef will mehr für sich und braucht für jeden Vorschlag einen Median der Lohnänderungen
// über 0. Wer auf 0 gefallen ist, stimmt schon für 1 Taler zu: Man lässt zuerst die Abteilung leer ausgehen, deren Stimmen man später billig braucht.
// Je Eintrag Köpfe, Löhne, Lohn des Chefs, Ziel, Löhne nach jeder Runde einer Lösung und in Stufe 3 die geschützte Abteilung (Nummer).
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { aenderungen, chefLohn, type LohnrundenBrett, type LohnrundenStand } from "@schule/luecken/src/content/knobel/art-lohnrunden";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock, sample, shuffle } from "../util-knobel5";

const LISTE = [
  "452-313-6-17-420.031.102 232-255-6-28-360.071.102 245-251-3-18-302.013.120 436-312-4-15-023.104.210 366-411-5-14-022.130.201 465-132-3-18-240.051.102 245-511-5-12-022.103.210 346-131-2-7-202.013.120 434-233-4-22-304.410.021 355-232-4-22-043.150.201 524-422-3-21-530.601.012 465-311-6-13-022.130.201 443-331-3-18-402.510.021 265-331-3-15-402.013.120 643-213-6-17-320.401.012 445-122-6-15-203.014.120 234-433-5-24-044.105.210 364-123-5-16-230.041.102 645-231-5-18-302.410.021 335-323-3-22-404.015.120 546-312-5-19-023.104.210 366-421-3-18-032.140.201 434-252-3-23-303.410.021 636-142-6-21-203.310.021 223-313-3-13-404.015.120 223-535-4-28-606.017.120 625-223-5-21-330.401.012 533-342-3-25-450.501.012",
  "3453-3132-2-25-4040.5101.0012 4623-3151-5-26-4200.5011.0120 3354-5113-5-29-6020.7101.0210 6124-2115-2-29-3020.4100.0211 2425-3141-2-16-4002.5110.0021 6421-3143-4-29-4200.5001.0112 5224-4131-4-27-5200.0311.1020 6342-1125-2-19-2200.0311.1002 2214-4532-6-29-5003.0014.1120 2263-5111-6-18-6020.0130.1201 2533-4311-6-26-0420.1031.2100 1253-2421-2-18-0530.1040.2101 4122-5422-2-28-6030.7100.0211 2513-3352-5-30-4400.0510.1021 1514-2521-3-29-3600.0710.1021 3622-2153-6-25-3200.0310.1021 5226-2113-6-28-0204.1310.0021 3361-5221-2-28-6030.0041.1102 2265-4312-5-25-5020.6101.0210 3136-3232-6-30-4003.0104.1210 4223-2331-6-21-3400.0511.1020 4223-2541-3-24-3600.0711.1020 2353-1341-3-28-0450.1501.2010 4115-1124-4-24-0205.0016.1120 1341-1342-3-25-2050.0061.1102 5161-1412-4-13-0520.0031.1102 6151-1345-2-28-2400.3001.0112",
  "4326-4151-5-26-5102.0113.1220-1 3523-3351-3-21-3402.3510.4021-0 1224-4515-3-31-0616.1017.2120-2 2214-3155-3-24-3206.3017.4120-0 2533-3152-4-20-0262.1302.2013-3 2513-1354-6-31-1405.1510.2021-0 1235-4312-3-16-0413.1014.2120-2 6124-1551-4-17-2061.3101.0212-3 5321-2114-6-15-3120.4101.0212-1 4252-4113-2-16-0223.1304.0015-3 1134-2413-5-17-3014.0115.1220-2 2353-5133-2-20-0243.1053.2104-3 6342-3312-2-21-4013.5110.0221-2 1242-4344-3-25-0355.1360.2401-1 4263-1431-6-25-2041.0151.1202-3 1336-4152-6-29-0163.1104.2210-1 2234-2333-6-19-3034.0135.1240-2 1462-5125-6-19-0235.1045.2106-3 4335-2521-4-21-3022.4130.0041-2 3262-3125-5-20-3230.3041.4102-0 4113-3534-6-20-4604.5014.0125-3 1413-4454-2-21-5504.0614.1025-3 4232-4521-2-21-5022.6120.0231-2 2452-2313-2-16-2024.3105.4010-0 5226-1552-3-24-1603.1014.2120-0 5433-1412-4-20-2510.0621.1030-2 1145-3513-5-21-4014.0115.1220-2 2425-4141-5-16-5102.0113.1220-1",
];
const NAMEN = ["Lager", "Büro", "Verkauf", "Technik", "Küche", "Versand"], RUNDEN = 3;

function erzeuge(level: Level, rng: Rng): Draft {
  const [k, l, chef, ziel, plan, schutz] = pick(rng, LISTE[level - 1].split(" ")).split("-"), ziffern = (t: string) => [...t].map(Number), n = k.length;
  // Abteilungen in anderer Reihenfolge und mit anderen Namen
  const reihe = shuffle(rng, ziffern(k).map((_, i) => i)), um = (t: string) => { const z = ziffern(t); return reihe.map((i) => z[i]); }, azubis = schutz === undefined ? -1 : reihe.indexOf(Number(schutz));
  const koepfe = um(k), loehne = um(l), namen = sample(rng, NAMEN, n).map((w, i) => (i === azubis ? "Azubis" : w)), alle = koepfe.reduce((a, b) => a + b, 0);
  const brett: LohnrundenBrett = { art: "lohnrunden", namen, koepfe, loehne, kasse: Number(chef) + koepfe.reduce((a, x, i) => a + x * loehne[i], 0), ziel: Number(ziel), runden: RUNDEN, ...(azubis >= 0 ? { schutz: azubis } : {}) };
  // sobald das Ziel erreicht ist, ist Schluss
  const ganz = plan.split(".").map(um), bis = ganz.findIndex((r) => chefLohn(brett, r) >= brett.ziel) + 1, runden = ganz.slice(0, bis);
  const loesung: LohnrundenStand = { art: "lohnrunden", runden, vorschlag: runden[bis - 1], wahl: 1 }, liste = (r: number[]) => r.map((x, i) => `${namen[i]} ${x}`).join(", ");
  return knobelAufgabe({
    frage: `Du bist der Chef. Bringe deinen eigenen Lohn in höchstens drei Lohnrunden auf mindestens ${ziel} Taler.`,
    regelzeile: `Jede Runde verteilst du alle ${brett.kasse} Taler neu, der Rest gehört dir. Deine ${alle} Leute nehmen an, wenn der Median ihrer Lohnänderungen über 0 liegt.${azubis >= 0 ? " Azubis nie kürzen." : ""}`,
    brett, regeln: [{ r: "lohnrunden.ziel" }], loesung, formeln: true, ablauf: { dauer: 3.2 },
    tipps: [
      `Es sind ${alle} Leute. Wie viele davon müssen mehr bekommen, und wie viel mehr reicht?`,
      level === 1 ? "Wer nichts hat, ist schon mit 1 Taler zufrieden. Überlege vom Ende her, wessen Stimmen du in der letzten Runde brauchst." : level === 2 ? "Wer nichts hat, ist schon mit 1 Taler zufrieden. Wer geht in Runde 2 leer aus, damit er in Runde 3 billig ist?" : "Die Azubis kannst du nie auf 0 setzen, jede Erhöhung für sie bleibt dir. Bezahle ihre Stimmen also so selten wie möglich.",
      `Bei einer Lösung sind die Löhne nach Runde 1:\n${liste(runden[0])}`,
    ],
    weg: [
      { titel: "Wer zustimmen muss", text: `Der Median ist über 0, wenn mindestens ${(alle + 1) / 2} von ${alle} Leuten mehr bekommen. 1 Taler mehr reicht. Alle anderen dürfen verlieren.` },
      { titel: "Der Einfall", text: "Wer in einer Runde auf 0 fällt, stimmt später schon für 1 Taler zu. Darum lohnt es sich, eine Abteilung erst leer ausgehen zu lassen und danach mit wenig zurückzuholen." },
      ...runden.map((r, i) => ({ titel: `Runde ${i + 1}`, text: `So sind die Löhne danach:\n${liste(r)}\n${aenderungen(brett, i ? runden[i - 1] : loehne, r).filter((p) => p.um > 0).length} von ${alle} bekommen mehr. Dein Lohn ist jetzt ${chefLohn(brett, r)} Taler.` })),
    ],
    ueberraschungen: [{ text: ["In jeder Runde lag der Median der Lohnänderungen über 0. Zusammen haben die Leute trotzdem {1} von {2} Talern verloren.", "Jedes Mal war die Mehrheit zufrieden, und zusammen haben die Leute {1} von {2} Talern verloren. Der Median sieht nur, wie viele gewinnen, nicht wie viel die anderen verlieren.", "Der Mittelwert der Lohnänderungen hätte es verraten: Zusammen haben die Leute {1} von {2} Talern verloren, obwohl der Median immer über 0 lag."][level - 1], werte: [{ m: "lohnrunden.verlust" }, { m: "lohnrunden.vorher" }] }],
  });
}

export const lohnrunde = raetselBlock("knobel-k11-durchschnitt", erzeuge);
