// knobel-geo-vierter-punkt: möglichst viele Punkte setzen, ohne dass vier davon ein Quadrat bilden (auch kein schiefes).
import { knobelAufgabe, type Zelle } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, raetselBlock, sample } from "../util-knobel5";
import { bilder, punkteIn, punktText, ziehe } from "./felder";
import { reihe } from "./suche";

/** Bild: X fester Punkt, o Punkt einer Lösung, . leer. Oberste Zeile = größtes y. */
export const GITTER: Record<Level, string[]> = {
  1: bilder(`.oo./o..X/.o../oXoX ooX./..X./..oo/oo.X o.o./..oX/Xo.X/o..o oX../.o.o/ooX./X..o ..X./o.Xo/Xo../.ooo ..oo/.X../XoXo/o.o. ooXX/X.o./o..o/...o o.o./XX.o/.X.o/o..o Xo.X/o.oX/...o/.o.o
    oX../.X.o/.ooX/o.o. Xoo./...X/.ooX/o..o .Xoo/oX../..o./oX.o o.oo/o.o./oX.X/...X Xo.o/..oX/oXo./o... ooX./.o../.oX./o.oX ooX./o.../oo../o.XX o..X/oooo/.o.X/.X.. XXX./o..o/.o../.ooo
    .oXo/X.../o.oX/o.o. XooX/...o/..o./Xoo. o..X/o.oo/.X../.ooX ...o/Xo.o/o..o/X.Xo .Xo./o.../ooXo/o..X X..o/oo../o.Xo/X.o. .o.o/o.Xo/X.X./o..o X..o/oXoo/..X./..oo ooXo/o.../oX../.oX.
    o..o/.Xo./XX../.ooo o.oo/ooX./o.../.XX. .o.o/..oo/XoX./X..o .Xoo/X.X./o..o/..oo o.oX/o.../oo.o/X.X. ..oo/..X./X..o/oooX o.oX/ooo./o..X/..X. o.X./oo.o/.X.X/o..o XooX/.o../.oo./oX..
    ..Xo/Xo.o/o..o/X..o .ooX/X.../ooo./..Xo .o.o/oXoo/X.../X..o oXo./...X/.X.o/ooo.`),
  2: bilder(`.ooX/oX../o.../oooo oo../.oXX/oo.o/o..o oo.o/.oX./..oo/oXo. oooX/..o./..oo/Xoo. .X.o/Xo.o/o.oo/o..o ooX./o..X/.o.o/o.oo oXo./o..o/.oo./oX.o oX.X/o.o./o..o/.ooo ..oo/oXo./X.oo/o..o
    .o.o/o.oX/o.o./oX.o oXoo/o.X./o.../.ooo o.X./.oo./X..o/oooo .X.o/.Xo./o..o/oooo ooo./o.oo/..X./Xo.o .ooo/o..X/.o../Xooo .o.o/o..o/o.oo/XX.o oo../o.o./o.oo/Xo.X o.o./.oo./o..o/oXoX
    .o.X/oooo/o..o/oX.. ..oo/X..o/o.o./Xooo o..o/o..o/ooXo/o.X. oo.o/X.o./o.oo/.o.X .o.o/Xoo./o..X/.ooo .ooo/X.../ooX./o.oo o.oo/oo.o/.o.o/X.X. oooo/..o./oX../.Xoo o.oo/Xoo./o.../.oXo
    o..o/oX.o/o.oX/o.o. Xo.X/.oo./o.oo/o.o. oo../o..o/oXoX/.o.o`),
  3: bilder(`ooXo./o.X../..o.X/.ooo./oo..o .oX.o/..o.o/.o.oo/o...o/ooX.X o.Xoo/X...o/oo.o./o.o.X/o.o.. .oo.o/oo.oo/....o/X.oXo/..X.o o.X.o/ooXoo/.o..o/oX.../o.o.. o.ooo/ooo../.o.../.oX.o/..XoX
    XX.o./.X..o/.oo.o/.o.oo/oo.o. ooooo/.o.X./o..oX/oo.../.o.X. .o.oX/..o.o/oXo.o/..X../oo.oo XoX../o..Xo/o..o./o..oo/oo..o o...o/Xoo.X/o.ooo/..o../oo.X. o.ooo/...o./o..Xo/.oXo./oX.o.
    .o..o/X..oX/o...o/o..oX/ooo.o .ooXo/o...X/Xo.../.o.../ooooo .oX../oX.oo/.o..o/ooo.X/o...o oXo.o/.o..o/o..oo/Xooo./X.... ooo.o/..oXo/..o../oXXo./.o..o o.oXo/.o..X/o..o./.o.oX/oo.o.
    ...oo/.oo.o/oo..X/o..o./X.Xoo ooo../X..../oo.X./o.oXo/o.o.o oo.../o..oo/ooo.X/.X..o/oo..X oo.oo/.ooo./..o../X...X/ooXo. oX..o/o...X/oooo./o...o/.Xo.o o..oo/o...o/o...X/ooo.o/o.XX.
    o...X/o.o.o/oooX./o..oo/..Xo. o.o../oX..X/..X.o/o.o.o/oooo. oo.../o...o/X...X/o.ooo/ooo.X .o..o/o.o.o/o.ooo/..X../oX.Xo .oXo./o...o/o.o.o/XoooX/....o o.ooo/.oo.o/..o../oX..o/..XXo
    oo..o/.ooX./oX.Xo/o...o/oo... oooo./.o.o./oX..o/....X/oo.oX o.ooo/ooo.X/.o.../.oo../..XoX o.o.X/o..Xo/..o../X.ooo/ooo.. oXo../....o/oo..o/.oo.o/oo.XX o..o./o.oXX/oo..X/..o../.oooo
    ...oo/o..o./ooooo/o.X.X/o...X ..o.o/Xooo./...oo/..oX./oXo.o ..Xo./oo..X/..o../Xoo.o/o.ooo oo.oo/X...o/X..oX/o.o../.oo.o`),
};

// Quadrate zeigt das Brett erst beim Prüfen: liefen sie beim Setzen mit, wäre das Rätsel fast blind lösbar.
const PUNKTE = { m: "punkte", alle: true };

function erzeuge(level: Level, rng: Rng): Draft {
  const bild = ziehe(rng, GITTER[level]), m = bild.length - 1, fest = punkteIn(bild, "X"), dazu = punkteIn(bild, "o"), leer = punkteIn(bild, ".");
  const n = fest.length + dazu.length, innen = ([x, y]: Zelle) => x > 0 && y > 0 && x < m && y < m;
  const innenBelegt = [...fest, ...dazu].filter(innen).length, innenLeer = leer.filter(innen);
  // Tipp 3 nennt leere Stellen, zuerst im Inneren: dort gehen die meisten Quadrate durch
  const zeigLeer = [...sample(rng, innenLeer, innenLeer.length), ...sample(rng, leer.filter((p) => !innen(p)), leer.length - innenLeer.length)].slice(0, Math.max(2, level)).map(punktText);
  const quadrate = level === 3 ? 50 : 20, da = "Kein Quadrat. Es sind {ist} Punkte, gesucht sind {soll}.";
  return knobelAufgabe({
    frage: `Setze weitere Punkte, bis es ${fmt(n)} sind. Nirgends dürfen vier Punkte ein Quadrat bilden.`,
    regelzeile: "Auch schiefe Quadrate zählen.",
    brett: { art: "punkte", xMax: m, yMax: m, gitter: "punkte", achsen: "zahlen", fest: fest.map((bei) => ({ bei })) },
    regeln: [{ r: "keinViereck", name: "quadrat" }, { r: level === 3 ? "mindestens" : "soll", wert: PUNKTE, ziel: n, satz: da }],
    anzeige: [{ name: "Punkte", wert: PUNKTE, ziel: n }],
    loesung: { art: "punkte", punkte: dazu },
    tipps: [
      level === 1 ? "Drehe den Kopf. Ein Quadrat kann auch auf der Spitze stehen." : level === 2 ? "Schau auf die vier Ecken des Gitters. Können alle vier belegt sein?" : `Am Ende bleiben nur ${fmt(leer.length)} Stellen leer. Wähle sie bewusst.`,
      level === 1 ? "Suche drei Ecken eines Quadrats. Die vierte Stelle muss leer bleiben." : level === 2 ? "Steckst du fest, nimm zwei Punkte weg und nicht nur einen. Lass zuerst in der Mitte Stellen frei." : "Belege zuerst den Rand fast ganz. Im Inneren bleibt dann viel leer.",
      `Eine Lösung lässt ${reihe(zeigLeer)} leer.`,
    ],
    weg: [
      { titel: "Quadrate sehen", text: `In diesem Gitter stecken ${quadrate} Quadrate, gerade und schiefe. Von jedem muss mindestens eine Ecke leer bleiben.` },
      { titel: "Leere Stellen wählen", text: `Gut ist eine leere Stelle, die in vielen Quadraten steckt. In dieser Lösung bleiben ${reihe(leer.map(punktText))} leer.` },
      { titel: "Rand und Mitte", text: `Am Rand liegen hier ${n - innenBelegt} Punkte, im Inneren nur ${innenBelegt}. Schließt sich doch ein Quadrat, nimm eine Ecke weg, die in mehreren Quadraten steckt.` },
    ],
    ...(level === 3 ? {
      ueberraschungen: [
        { text: "Das sind sogar 15 Punkte. Mehr geht nicht.", wenn: [{ r: "mindestens", wert: PUNKTE, ziel: 15 }] },
        { text: "Höchstens gehen 6 Punkte bei 3 mal 3, 10 bei 4 mal 4 und 15 bei 5 mal 5. Fällt dir etwas auf?" },
      ],
    } : { ueberraschung: level === 1 ? "In diesem Gitter stecken 20 Quadrate, 6 davon sind schief." : "Mit 11 Punkten geht es nicht mehr. Dann entsteht immer ein Quadrat." }),
  });
}

export const keinQuadrat = raetselBlock("knobel-geo-vierter-punkt", erzeuge);
