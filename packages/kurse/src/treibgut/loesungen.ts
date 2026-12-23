/** Treibgut: eine Lösung je Auftrag. Nur für Tests und Demo-Daten, nie in der Oberfläche der Kinder. */
import { ENTFERNUNGEN } from "./auftraege.ts";
import { ohneElif } from "./muster.ts";

const AUSFLUG = `for _ in range(40):
    if kommt("Flasche", 3, 1):
        runter()
        fische()
        hoch()
    elif ist_da("Holz"):
        greife()
    else:
        warte(1)
`;
const jolle = (schleife: string) => `${schleife}
    if ist_da("Flasche"):
        fische()
    elif ist_da("Holz"):
        greife()
    elif kommt("Flasche", 3, 1):
        runter()
        fische()
        hoch()
    elif kommt("Flasche", 1, 1):
        hoch()
        fische()
        runter()
    elif kommt("Holz", 3, 1):
        runter()
        greife()
        hoch()
    elif kommt("Holz", 1, 1):
        hoch()
        greife()
        runter()
    else:
        warte(1)
`;
const FAHRE = `def fahre_zu_Bahn(b):
    while bahn() < b:
        runter()
    while bahn() > b:
        hoch()
`;
const RECHNE = `b = fass_bahn()
r = fass_richtung()
for i in range(0, fass_takte()):
    b += r
    if b == 0:
        r = 1
    if b == 4:
        r = -1
`;
const TREFF = `def Treffpunkt():
${RECHNE.replace(/^(?=.)/gm, "    ")}    return b
`;
const FASS = (ziel: string, aussen = "for _ in range(4):", warte = "warte(1)") => `${aussen}
    while fass_takte() < 0:
        ${warte}
    fahre_zu_Bahn(${ziel})
    while fass_takte() > 0:
        ${warte}
    greife()
`;
const NEBENBEI = `if ist_da("Holz"):
            greife()
        else:
            warte(1)`;
/** Arbeitet rund um die Bahn, auf der der Greifer gerade steht */
const FANGE = (kiste: boolean) => `def fange():
    if ist_da("Flasche"):
        fische()
    elif ist_da("Holz") or ist_da("Fass")${kiste ? ' or ist_da("Kiste")' : ""}:
        greife()
    else:
        warte(1)
def beste_Bahn():
    b = bahn()
    for n in range(${kiste ? "0, 5" : "0, 4"}):
        for s in range(-1, 2, 2):
            z = b + s * n
            if z >= 0 and z <= 4:
                if ${kiste ? 'kommt("Kiste", z, n) or ' : ""}kommt("Flasche", z, n) or kommt("Holz", z, n):
                    return z
    if b < 2:
        return b + 1
    if b > 2:
        return b - 1
    return b
def arbeite():
    z = beste_Bahn()
    if z > bahn():
        runter()
    elif z < bahn():
        hoch()
    else:
        fange()
`;
export const ALLES = (kiste: boolean) => `${TREFF}${FANGE(kiste)}def Abstand(a, b):
    if a > b:
        return a - b
    return b - a
while True:
    t = fass_takte()
    if t < 0:
        arbeite()
    else:
        z = Treffpunkt()
        if t > Abstand(z, bahn()) + 2:
            arbeite()
        elif z > bahn():
            runter()
        elif z < bahn():
            hoch()
        else:
            fange()
`;
export const OBEN = `${FAHRE}fahre_zu_Bahn(1)
while True:
    if ist_da("Flasche"):
        fische()
    elif ist_da("Holz"):
        greife()
    elif bahn() == 1 and (kommt("Holz", 0, 1) or kommt("Flasche", 0, 1)):
        hoch()
    elif bahn() == 0 and (kommt("Holz", 1, 1) or kommt("Flasche", 1, 1)):
        runter()
    else:
        warte(1)
`;
const HALBIEREN = (mitte: string, schritt: string) => `def knacke():
    n = ${mitte}
    schritt = ${schritt}
    probiere(n)
    while not ist_offen():
        if zu_klein():
            n = n + schritt
        else:
            n = n - schritt
        schritt = schritt / 2
        probiere(n)
`;
const IMMER = HALBIEREN("(hoechste_zahl() + 1) / 2", "n / 2");
const RUFE = `while kisten() > 0:
    knacke()
`;
const PAAR = `def ausgeschrieben(kurz):
    lang = ""
    for i in range(0, laenge_von(kurz), 2):
        for _ in range(zahl_aus_text(teiltext(kurz, i, i + 1))):
            lang = lang + teiltext(kurz, i + 1, i + 2)
    return lang
`;
const KOMPLETT = `def baue_komplett(teil):
    zutaten = rezept(teil)
    if laenge_von(zutaten) > 0:
        for i in range(0, laenge_von(zutaten)):
            baue_komplett(zutaten[i])
        baue(teil)
`;
const KUERZESTER = (plaetze: number) => `${ENTFERNUNGEN.replace("12", String(plaetze))}while True:
    weit = Entfernungen_ab_X(ziel())
    n = nachbarn(ort())
    wahl = n[0]
    for i in range(0, laenge_von(n)):
        if weit[n[i]] < weit[wahl]:
            wahl = n[i]
    fahre(wahl)
`;
/** Lagerarbeit im freien Fluss: Kisten, Zettel und Teile */
export const WERKBANK = `${IMMER}${PAAR}${KOMPLETT}while True:
    if kisten() > 0:
        knacke()
    elif post() > 0:
        lies_vor(ausgeschrieben(zettel()))
    elif vorrat("Holz") > 40 and vorrat("Messing") > 5:
        baue_komplett(bestellung())
    else:
        warte(1)
`;
export const FLOSS = KUERZESTER(24);

const L: Record<string, string> = {
  "start-1": "greife()\ngreife()\ngreife()",
  "start-2": "greife()\nwarte(1)\ngreife()\ngreife()\nwarte(2)\ngreife()",
  "schienen-1": "greife()\nrunter()\ngreife()\ngreife()",
  "schienen-2": "greife()\nhoch()\ngreife()\nhoch()\ngreife()\nrunter()\ngreife()",
  "schienen-3": "runter()\ngreife()\ngreife()\nrunter()\ngreife()\ngreife()",
  "kescher-1": "greife()\nfische()\nfische()\ngreife()",
  "kescher-2": "fische()\nhoch()\ngreife()\nwarte(1)\nfische()\nrunter()\nrunter()\ngreife()",
  "schleife-1": "for _ in range(12):\n    greife()",
  "schleife-2": "for _ in range(5):\n    greife()\n    warte(1)\n    fische()",
  "schleife-3": "for _ in range(6):\n    greife()\nrunter()\nfor _ in range(5):\n    fische()",
  "schleife-4": "for _ in range(5):\n    greife()\n    hoch()\n    fische()\n    runter()",
  "schleife-5": "for _ in range(4):\n    for _ in range(3):\n        greife()\n    warte(1)",
  "zaehler-1": "for i in range(1, 6):\n    warte(i)\n    greife()",
  "zaehler-2": "for i in range(8, 0, -2):\n    warte(i)\n    fische()",
  "zaehler-3": "for i in range(1, 5):\n    for _ in range(i):\n        greife()\n    warte(1)",
  "auge-1": "while ist_da(\"Holz\"):\n    greife()\nfische()",
  "auge-2": "while not ist_da(\"Holz\"):\n    warte(1)\ngreife()",
  "auge-3": "for _ in range(5):\n    while not ist_da(\"Holz\"):\n        warte(1)\n    greife()",
  "weiche-1": "for _ in range(8):\n    if ist_da(\"Flasche\"):\n        fische()\n    else:\n        greife()\n    warte(1)",
  "weiche-2": "for _ in range(12):\n    if ist_da(\"Holz\"):\n        greife()\n    elif ist_da(\"Flasche\"):\n        fische()\n    else:\n        warte(1)",
  "weiche-3": "for _ in range(4):\n    if ist_da(\"Flasche\"):\n        fische()\n        runter()\n        greife()\n        hoch()\n    else:\n        greife()\n        hoch()\n        greife()\n        runter()",
  "fernrohr-1": "for _ in range(5):\n    if kommt(\"Holz\", 1, 1):\n        hoch()\n        greife()\n        runter()\n    else:\n        runter()\n        greife()\n        hoch()",
  "fernrohr-2": AUSFLUG,
  "fernrohr-3": "for _ in range(40):\n    if kommt(\"Flasche\", 0, 2):\n        hoch()\n        hoch()\n        fische()\n        runter()\n        runter()\n    elif kommt(\"Flasche\", 3, 1):\n        runter()\n        fische()\n        hoch()\n    elif ist_da(\"Holz\"):\n        greife()\n    else:\n        warte(1)",
  "merker-1": "anzahl = 0\nfor _ in range(12):\n    if ist_da(\"Flasche\"):\n        fische()\n        anzahl += 1\n    else:\n        warte(1)\nausgeben(anzahl)",
  "merker-2": "anzahl = 0\nwhile ist_da(\"Holz\"):\n    greife()\n    anzahl += 1\nrunter()\nfor _ in range(anzahl):\n    fische()",
  "merker-3": "stuecke = 0\nwhile stuecke < 5:\n    if ist_da(\"Holz\"):\n        greife()\n        stuecke += 1\n    elif ist_da(\"Flasche\"):\n        fische()\n        stuecke += 1\n    else:\n        warte(1)",
  "merker-4": "holz = 0\nflaschen = 0\nfor _ in range(16):\n    if ist_da(\"Holz\") and holz < 4:\n        greife()\n        holz += 1\n    elif ist_da(\"Flasche\") and flaschen < 3:\n        fische()\n        flaschen += 1\n    else:\n        warte(1)",
  "befehle-1": "def hole_Flasche_von_oben():\n    hoch()\n    hoch()\n    fische()\n    runter()\n    runter()\nhole_Flasche_von_oben()\ngreife()\ngreife()\nhole_Flasche_von_oben()\nwarte(3)\nhole_Flasche_von_oben()\ngreife()\nhole_Flasche_von_oben()",
  "befehle-2": "def lade_X_Stämme(n):\n    for _ in range(n):\n        greife()\n    warte(1)\nlade_X_Stämme(3)\nlade_X_Stämme(5)\nlade_X_Stämme(2)\nlade_X_Stämme(6)\nlade_X_Stämme(4)",
  "befehle-3": "while bahn() > 0:\n    hoch()\nfor _ in range(3):\n    greife()",
  "befehle-4": `${FAHRE}${[0, 2, 0, 4, 1, 3, 1, 4, 2].map((b) => `fahre_zu_Bahn(${b})\ngreife()`).join("\n")}`,
  "befehle-5": `${FAHRE}def hole_X_Stämme_von_Bahn(n, b):\n    fahre_zu_Bahn(b)\n    for _ in range(n):\n        greife()\n${[[3, 0], [2, 4], [4, 1], [2, 3], [3, 0]].map(([n, b]) => `hole_X_Stämme_von_Bahn(${n}, ${b})`).join("\n")}`,
  "befehle-6": jolle("for _ in range(40):"),
  "jolle-1": jolle("while True:"),
  "haken-1": `${FAHRE}${FASS("fass_bahn()")}`,
  "haken-2": "ausgeben(fass_bahn() + fass_richtung() * fass_takte())",
  "haken-3": `${RECHNE}ausgeben(b)`,
  "haken-4": `${FAHRE}${TREFF}${FASS("Treffpunkt()")}`,
  "haken-5": `${FAHRE}${TREFF}${FASS("Treffpunkt()", "while True:", NEBENBEI)}`,
  "uhr-1": "for _ in range(20):\n    if uhr() % 5 == 0:\n        warte(1)\n    else:\n        greife()",
  "uhr-2": "for _ in range(20):\n    if uhr() % 4 == 0:\n        warte(1)\n    elif ist_da(\"Flasche\"):\n        fische()\n    else:\n        greife()",
  "steg2-1": OBEN,
  "werkbank-1": "n = 1\nwhile kisten() > 0:\n    probiere(n)\n    if ist_offen():\n        n = 1\n    else:\n        n += 1",
  "werkbank-2": "while kisten() > 0:\n    n = 5\n    probiere(n)\n    while zu_klein():\n        n += 5\n        probiere(n)\n    while not ist_offen():\n        n += -1\n        probiere(n)",
  "werkbank-3": HALBIEREN("8", "4") + RUFE,
  "werkbank-4": HALBIEREN("32", "16") + RUFE,
  "tresor-1": IMMER + RUFE,
  "zettel-1": "while post() > 0:\n    lies_vor(teiltext(zettel(), 1, 2))",
  "zettel-2": "while post() > 0:\n    z = zettel()\n    lang = \"\"\n    for _ in range(zahl_aus_text(teiltext(z, 0, 1))):\n        lang = lang + teiltext(z, 1, 2)\n    lies_vor(lang)",
  "zettel-3": `${PAAR}while post() > 0:\n    lies_vor(ausgeschrieben(zettel()))`,
  "saege-1": "baue(\"Brett\")\nbaue(\"Brett\")\nbaue(\"Nagel\")\nbaue(\"Wand\")",
  "saege-2": "zutaten = rezept(bestellung())\nfor i in range(0, laenge_von(zutaten)):\n    baue(zutaten[i])\nbaue(bestellung())",
  "saege-3": "for _ in range(4):\n    zutaten = rezept(bestellung())\n    for i in range(0, laenge_von(zutaten)):\n        if laenge_von(rezept(zutaten[i])) > 0:\n            baue(zutaten[i])\n    baue(bestellung())",
  "saege-4": `${KOMPLETT}for _ in range(2):\n    baue_komplett(bestellung())`,
  "floss-1": "while ort() != ziel():\n    if ziel() > ort():\n        fahre(ort() + 1)\n    else:\n        fahre(ort() - 1)",
  "floss-2": "vorher = -1\nwhile ort() != ziel():\n    n = nachbarn(ort())\n    wahl = n[0]\n    if wahl == vorher:\n        wahl = n[1]\n    vorher = ort()\n    fahre(wahl)",
  "floss-3": "besuche = []\nfor i in range(0, 12):\n    besuche.append(0)\nwhile True:\n    n = nachbarn(ort())\n    wahl = n[0]\n    for i in range(0, laenge_von(n)):\n        if besuche[n[i]] < besuche[wahl]:\n            wahl = n[i]\n    besuche[wahl] = besuche[wahl] + 1\n    fahre(wahl)",
  "floss-4": KUERZESTER(12),
  "seekarte-1": KUERZESTER(24),
};
export const LOESUNGEN: Record<string, string> = Object.fromEntries(Object.entries(L).map(([id, code]) => [id, ohneElif(code)]));
