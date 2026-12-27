// knobel-parkett: Der Kranz. Regelmäßige Vielecke lückenlos rund um eine Fliese legen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { FLIESEN, innenwinkel } from "@schule/luecken/src/content/knobel/art-kranz";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** Mitte : Fliesen an den Seiten : in den Ecken danach (0 = leer) : was übrig bleibt (c = Zwölfeck); ! = nur ein Kranz (bis auf Drehen und Spiegeln) */
const KRAENZE: Record<Level, string[]> = {
  1: "3:344:c6c:! 3:346:c46:! 3:3cc:404:! 3:44c:633:! 3:466:434:! 3:4cc:303:! 4:3334:cc66:! 4:3336:cc44:! 4:3344:c646:! 4:3346:c634:! 4:336c:c403:! 4:3434:6666:! 4:3436:6644:! 4:343c:6633:! 4:3444:6446:! 4:3464:6336:! 4:346c:6303:! 4:363c:4433:! 4:3646:4334:! 4:36c6:4004:! 4:3c3c:3333:! 4:4446:4433:! 4:4646:3333:! 4:46c6:3003:!".split(" "),
  2: "6:333334:666644:! 6:333344:666434:! 6:333434:664444: 6:333436:664433: 6:333444:664334:! 6:3334c4:664004:! 6:334344:644434:! 6:334366:644303:! 6:334436:643433:! 6:334444:643334: 6:3344c4:643004:! 6:3434c4:444004:! 6:343636:443333:! 6:343666:443003:! 6:344366:434303:! 6:344436:433433:! 6:3444c4:433004: 6:34c436:400433:! 6:44444c:333300:! 6:444c4c:330000:".split(" "),
  3: "6:333344:666434:46c 6:3334c4:664004:58c! 6:333434:664444:556 6:343636:443333:55c! 6:344436:433433:38c! 6:334366:644303:68c! 6:343666:443003:56c! 6:333334:666644:48c 6:344366:434303:35c! 6:3434c4:444004:568! 6:333444:664334:56c 6:44444c:333300:3cc! 6:334344:644434:58c! 6:333344:666434:568 6:3334c4:664004:588! 6:334334:644644:58c 6:343636:443333:5cc! 6:344436:433433:55c! 6:334366:644303:36c! 6:343666:443003:6cc! 6:333334:666644:568! 6:344366:434303:46c 4:3434:6666:68c! 4:4646:3333:335! 4:3344:c646:58c! 4:3334:cc66:5cc! 4:3336:cc44:458! 4:363c:4433:458! 4:343c:6633:558! 4:3434:6666:56c!".split(" "),
};
const ZAHL = ["", "eine", "zwei", "drei", "vier"];

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, KRAENZE[level]), [m, s, e, r] = eintrag.replace("!", "").split(":"), zahlen = (t: string) => [...t].map((z) => parseInt(z, 36)), mitte = Number(m), seiten = zahlen(s), ecken = zahlen(e), rest = zahlen(r);
  const vorrat = [...seiten, ...ecken, ...rest].filter(Boolean).sort((a, b) => a - b), eine = eintrag.endsWith("!"), fehlt = 360 - innenwinkel(mitte), drumherum = [...seiten, ...ecken].filter(Boolean);
  const fremd = vorrat.includes(5) || (mitte === 6 && vorrat.includes(8)), dreiecke = mitte === 6 && seiten.some((n, i) => n === 3 && seiten[(i + 1) % mitte] === 3);
  // Tipp 3: seltene Fliese in einer Ecke, sonst an einer Seite; in Stufe 3 eine übrige, die sonst passen könnte
  const selten = (liste: readonly number[]) => [...liste].filter(Boolean).sort((a, b) => drumherum.filter((n) => n === a).length - drumherum.filter((n) => n === b).length || b - a)[0];
  const inEcke = ecken.some(Boolean), bleibt = [...rest].sort((a, b) => Number(drumherum.includes(b)) - Number(drumherum.includes(a)) || b - a)[0];
  const muster = [...new Set(seiten.map((n, i) => { const [a, b] = [n, seiten[(i + 1) % mitte]].sort((p, q) => p - q); return `${a},${b},${ecken[i]}`; }))].map((k) => k.split(",").map(Number));
  return knobelAufgabe({
    frage: level === 3
      ? `Lege einen Kranz rund um das ${FLIESEN[mitte]}, ohne Lücke und ohne Überlappung. Genau ${ZAHL[rest.length]} Fliesen bleiben übrig.`
      : `Lege alle ${vorrat.length} Fliesen rund um das ${FLIESEN[mitte]}. Es darf keine Lücke bleiben und nichts überlappen.`,
    regelzeile: "In jede Ecke kommt höchstens eine Fliese.",
    brett: { art: "kranz", mitte, vorrat }, formeln: true, ablauf: { dauer: 1.5 }, loesung: { art: "kranz", seiten, ecken },
    regeln: [{ r: "kranz.ueberlappt" }, { r: "kranz.luecke" }, { r: "kranz.rest", ziel: rest.length }],
    tipps: [
      level === 1 ? "Sieh dir nur eine Ecke der mittleren Fliese an." : level === 2 ? "Welche Fliesen können sich an einer Ecke treffen?" : fremd ? "Welche Sorte passt nirgends? Lege sie weg." : "Schreibe alle Eckmuster auf, die 360° ergeben.",
      level === 1 ? "Rund um jede Ecke sind es zusammen 360°." : level === 3 ? "Beginne mit der Sorte, für die es wenige Eckmuster gibt." : dreiecke ? "Zwei Dreiecke nebeneinander brauchen ein Sechseck in der Ecke." : `Um jede Ecke fehlen ${fehlt}°.`,
      level === 3 ? `${eine ? `Ein ${FLIESEN[bleibt]} bleibt` : `Bei einer Lösung bleibt ein ${FLIESEN[bleibt]}`} übrig.`
        : eine ? `Ein ${FLIESEN[selten(inEcke ? ecken : seiten)]} kommt ${inEcke ? "in eine Ecke" : "an eine Seite"}.` : `Bei einer Lösung kommt ein ${FLIESEN[selten(inEcke ? ecken : seiten)]} ${inEcke ? "in eine Ecke" : "an eine Seite"}.`,
    ],
    weg: [
      { titel: "Eine Ecke ansehen", text: `Das ${FLIESEN[mitte]} in der Mitte hat an jeder Ecke ${innenwinkel(mitte)}°. Es fehlen ${fehlt}°.`, rechnung: [`360° − ${innenwinkel(mitte)}° = ${fehlt}°`] },
      { titel: "Was passt zusammen?", text: muster.map(([a, b, c]) => { const paar = a === b ? `Zweimal ${FLIESEN[a]}` : `${FLIESEN[a]} und ${FLIESEN[b]}`, frei = fehlt - innenwinkel(a) - innenwinkel(b); return c ? `${paar} nebeneinander: Es bleiben ${frei}° für ein ${FLIESEN[c]}.` : `${paar} nebeneinander füllen die Ecke ganz.`; }).join(" ") },
      { titel: "Reihum legen", text: `Jede Fliese an einer Seite gehört zu zwei Ecken. So geht es an den Seiten reihum auf: ${seiten.map((n) => FLIESEN[n]).join(", ")}.${rest.length ? ` Übrig bleiben ${rest.map((n) => FLIESEN[n]).join(", ")}.` : ""}` },
    ],
    ueberraschung: "Um ein regelmäßiges Fünfeck gelingt das mit diesen Sorten nie.",
  });
}

export const kranz = raetselBlock("knobel-parkett", erzeuge);
