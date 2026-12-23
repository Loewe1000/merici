/** Musterprogramme zu Treibgut: nur für Tests und Demo-Daten, nie in der Oberfläche der Kinder. */
import { fromCode } from "../course/code.ts";
import type { Program } from "../course/engine.ts";
import { FREIE_AUFGABE } from "./aufgabe.ts";
import type { RoboterId } from "./welt.ts";

/** Schreibt „elif“ (gibt es in den Kursen nicht) als „else:“ mit einem neuen „if“ darunter. */
export function ohneElif(code: string): string {
  const zeilen = code.split("\n");
  for (let i = 0; i < zeilen.length; i++) {
    const m = /^( *)elif (.*)$/.exec(zeilen[i]);
    if (!m) continue;
    const tief = m[1].length;
    let ende = i + 1;
    while (ende < zeilen.length && (/^ *$/.test(zeilen[ende]) || /^ */.exec(zeilen[ende])![0].length > tief || (/^ */.exec(zeilen[ende])![0].length === tief && /^ *(elif|else)\b/.test(zeilen[ende])))) ende++;
    const rest = zeilen.slice(i, ende).map((z) => (z.trim() ? `    ${z}` : z));
    rest[0] = `${m[1]}    if ${m[2]}`;
    zeilen.splice(i, ende - i, `${m[1]}else:`, ...rest);
  }
  return zeilen.join("\n");
}
export const lies = (code: string): Program => fromCode(ohneElif(code), "python", FREIE_AUFGABE);

const FAHRE = `def fahre_zu(z):
    while bahn() < z:
        runter()
    while bahn() > z:
        hoch()
`;
const treff = (spalte: number) => `def treffpunkt():
    b = fass_bahn()
    r = fass_richtung()
    for i in range(0, ${spalte} - fass_spalte()):
        b += r
        if b == 0:
            r = 1
        if b == 4:
            r = -1
    return b
def abstand(a, b):
    if a > b:
        return a - b
    return b - a
`;
/** In jeder Runde: Was ist auf einer Bahn erreichbar, die n Bahnen entfernt ist und in n Takten etwas bringt? */
const SCHAUEN = (kiste: boolean) => `def fange():
    b = bahn()
    if kommt("Flasche", b, 0):
        kescher()
    elif kommt("Holz", b, 0) or kommt("Fass", b, 0)${kiste ? ' or kommt("Kiste", b, 0)' : ""}:
        greife()
    else:
        warte()
def beste_bahn():
    b = bahn()
    for n in range(${kiste ? "0, 4" : "0, 2"}):
        for s in range(-1, 2, 2):
            z = b + s * n
            if z >= 0 and z <= 4:
${kiste ? '                if kommt("Kiste", z, n):\n                    return z\n' : ""}                if n < 2 and kommt("Flasche", z, n):
                    return z
    if kommt("Holz", b, 0):
        return b
    if b < 2:
        return b + 1
    if b > 2:
        return b - 1
    return b
def arbeite():
    z = beste_bahn()
    if z > bahn():
        runter()
    elif z < bahn():
        hoch()
    else:
        fange()
`;
const MEISTER = (spalte: number, kiste: boolean) => `${treff(spalte)}${SCHAUEN(kiste)}while True:
    s = fass_spalte()
    if s < 0:
        arbeite()
    else:
        z = treffpunkt()
        rest = ${spalte} - s
        weg = abstand(z, bahn())
        if rest > weg + 2:
            arbeite()
        elif z > bahn():
            runter()
        elif z < bahn():
            hoch()
        else:
            fange()
`;
const HALBIEREN = `def knacke():
    von = 1
    bis = hoechste_zahl()
    fertig = 0
    while fertig == 0:
        mitte = (von + bis - (von + bis) % 2) / 2
        probiere(mitte)
        if ist_offen():
            fertig = 1
        elif zu_klein():
            von = mitte + 1
        else:
            bis = mitte - 1
`;
const VORLESEN = `def ausschreiben(kurz):
    lang = ""
    for i in range(0, laenge_von(kurz), 2):
        for k in range(0, zahl_aus_text(teiltext(kurz, i, i + 1))):
            lang = lang + teiltext(kurz, i + 1, i + 2)
    return lang
`;
const BAUEN = `def teil_bauen(teil):
    zutaten = rezept(teil)
    for i in range(0, laenge_von(zutaten)):
        z = zutaten[i]
        if laenge_von(rezept(z)) > 0:
            teil_bauen(z)
    for i in range(0, laenge_von(zutaten)):
        while vorrat(zutaten[i]) < 2 and laenge_von(rezept(zutaten[i])) == 0:
            warte()
    baue(teil)
`;

const M = {
  holz: { roboter: "steg", name: "Nur Holz", code: "while True:\n    greife()\n" },
  uhr: { roboter: "steg", name: "Mit der Uhr", code: "while True:\n    if uhr() % 5 == 0:\n        kescher()\n    else:\n        greife()\n" },
  fernrohr: { roboter: "steg", name: "Mit dem Fernrohr", code: `${SCHAUEN(false)}while True:\n    arbeite()\n` },
  hinterher: { roboter: "steg", name: "Fässern hinterher", code: "while True:\n    if fass_spalte() >= 0 and bahn() < fass_bahn():\n        runter()\n    elif fass_spalte() >= 0 and bahn() > fass_bahn():\n        hoch()\n    else:\n        greife()\n" },
  meister: { roboter: "steg", name: "Alles auf einmal", code: MEISTER(9, false) },
  kisten: { roboter: "steg", name: "Mit Kisten", code: MEISTER(9, true) },
  oben: { roboter: "steg2", name: "Holz und Flaschen oben", code: `${FAHRE}fahre_zu(1)\nwhile True:\n    if kommt("Flasche", bahn(), 0):\n        kescher()\n    elif kommt("Holz", bahn(), 0):\n        greife()\n    elif bahn() == 1 and kommt("Holz", 2, 1):\n        runter()\n    elif bahn() == 2 and kommt("Holz", 1, 1):\n        hoch()\n    else:\n        warte()\n` },
  zaehlen: { roboter: "werkbank", name: "Durchzählen", code: "n = 0\nwhile True:\n    if kisten() > 0:\n        n += 1\n        probiere(n)\n        if ist_offen() or n == 100:\n            n = 0\n    else:\n        warte()\n" },
  halbieren: { roboter: "werkbank", name: "Halbieren", code: `${HALBIEREN}while True:\n    if kisten() > 0:\n        knacke()\n    else:\n        warte()\n` },
  vorleser: { roboter: "werkbank", name: "Kisten und Zettel", code: `${HALBIEREN}${VORLESEN}while True:\n    if post() > 0:\n        lies_vor(ausschreiben(zettel()))\n    elif kisten() > 0:\n        knacke()\n    else:\n        warte()\n` },
  baumeister: { roboter: "werkbank", name: "Nur bauen", code: `${BAUEN}while True:\n    if vorrat("Holz") > 30 and vorrat("Messing") > 4:\n        teil_bauen(bestellung())\n    else:\n        warte()\n` },
  allesWerkbank: { roboter: "werkbank", name: "Die ganze Werkbank", code: `${HALBIEREN}${VORLESEN}${BAUEN}while True:\n    if kisten() > 0:\n        knacke()\n    elif post() > 0:\n        lies_vor(ausschreiben(zettel()))\n    elif vorrat("Holz") > 40 and vorrat("Messing") > 5:\n        teil_bauen(bestellung())\n    else:\n        warte()\n` },
  herumfahren: { roboter: "floss", name: "Selten besuchte zuerst", code: "besuche = []\nfor i in range(0, 24):\n    besuche.append(0)\nwhile True:\n    n = nachbarn(ort())\n    wahl = n[0]\n    for i in range(0, laenge_von(n)):\n        if besuche[n[i]] < besuche[wahl]:\n            wahl = n[i]\n    besuche[wahl] = besuche[wahl] + 1\n    fahre(wahl)\n" },
  kuerzester: { roboter: "floss", name: "Kürzester Weg", code: `def entfernungen(start):
    weit = []
    for i in range(0, 24):
        weit.append(99)
    weit[start] = 0
    warten = [start]
    vorn = 0
    while vorn < laenge_von(warten):
        p = warten[vorn]
        vorn += 1
        n = nachbarn(p)
        for i in range(0, laenge_von(n)):
            if weit[n[i]] == 99:
                weit[n[i]] = weit[p] + 1
                warten.append(n[i])
    return weit
while True:
    weit = entfernungen(ziel())
    n = nachbarn(ort())
    wahl = n[0]
    for i in range(0, laenge_von(n)):
        if weit[n[i]] < weit[wahl]:
            wahl = n[i]
    fahre(wahl)
` },
} satisfies Record<string, { roboter: RoboterId; name: string; code: string }>;
export type MusterName = keyof typeof M;
export const MUSTER = Object.fromEntries(Object.entries(M).map(([k, m]) => [k, { ...m, code: ohneElif(m.code) }])) as Record<MusterName, { roboter: RoboterId; name: string; code: string }>;
