// knobel-ebene-bauen: Vier sind zu viel. 27 Gitterpunkte, nirgends dürfen vier gesetzte in einer Ebene liegen, auch in keiner schrägen.
// Fassungen: Koordinatenachsen vertauschen und spiegeln (48).
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { geordnet, gitterLoesungen, nummer, type RaumgitterBrett } from "@schule/luecken/src/content/knobel/art-raumgitter";
import { ortText, type V3 } from "@schule/luecken/src/content/knobel/raum";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { eintraege } from "../knobel-k9-raetsel/fassungen";
import { raumlage, raumpunkte } from "./raumlage";

// feste Punkte, je drei Ziffern
const FEST = [
  eintraege(`010120200201 011100112200 011012120221 012022120211 012100201211 002011101222 011021120220 120122201212 001121210221 011112120122 101110122201
    010021102122 101122201202 001122200211 000110121202 001011101202 022101202211 001011100202 011112200222 020122210222 011021110221 001101210222
    000021022102 012100101222 012110122221 001112122210 122201211220 100122201220 011122202220 012100212220`),
  eintraege(`110202211 021102201 022101202 102120221 020110201 001202220 012112200 012020220 021220222 010011021 120200201 120211221 012210211 002210222 011022101
    101102220 002201221 000120202 102112220 022121210 010102122 011022100 102201211 012200202 001010201 100201211 021211221 100112122 020221222 010102210`),
  eintraege(`001020122210 010102200221 002010122220 000021102210 020122202210 000012120222 101112202211 011012020202 002100112212 011101102210 021210211222
    101200211221 021100121220 011012120201 001101122211 022112200221 012020202211 112120121200 002011021101 001011022200 101112202210 011021100220
    001112120121 010110200211 010022102121 001112120212 011101112122 020100101112 012101112202 011021100112`),
];

function erzeuge(level: Level, rng: Rng): Draft {
  const lage = raumlage(rng, 0, 2), fest = geordnet(raumpunkte(pick(rng, FEST[level - 1])).map(lage)), brett: RaumgitterBrett = { art: "raumgitter", fest, dazu: level === 1 ? 3 : 4 };
  const alle = gitterLoesungen(brett), eigen = pick(rng, alle), stand = (punkte: V3[]) => ({ art: "raumgitter" as const, punkte });
  // liegt ein Punkt in jeder Lösung, nennt Tipp 3 ihn; sonst je Lösung den, der in den wenigsten anderen vorkommt
  const oft = (p: V3) => alle.filter((l) => l.some((q) => nummer(q) === nummer(p))).length, immer = eigen.find((p) => oft(p) === alle.length), selten = (l: V3[]) => [...l].sort((a, b) => oft(a) - oft(b))[0];
  const einer = (l: V3[]) => `Bei einer Lösung sitzt ein Punkt bei ${ortText(selten(l))}.`, schicht = [0, 1, 2].map((h) => [...fest, ...eigen].filter((p) => p[2] === h).length);
  return knobelAufgabe({
    frage: `Setze noch ${level === 1 ? "drei" : "vier"} Punkte ins Gitter, sodass nirgends vier der ${level === 3 ? "acht" : "sieben"} Punkte in einer gemeinsamen Ebene liegen.`,
    regelzeile: "Die Punkte dürfen auch im Inneren und auf den Seitenflächen sitzen. Prüfen darfst du nach jedem Punkt.",
    brett, regeln: [{ r: "raumgitter.ebene" }, { r: "raumgitter.anzahl", weiter: true }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 3.6, wann: "entschieden" },
    tipps: [
      "Zähle die Punkte in jeder Schicht. Wie viele verträgt eine Schicht höchstens? Es gibt Schichten in drei Richtungen.",
      level === 3 ? "Acht Punkte in drei Schichten zu höchstens drei: In jeder der drei Richtungen müssen es 3, 3 und 2 sein. Wo fehlen noch Punkte?" : "Nimm je drei vorhandene Punkte. Alles, was in ihrer Ebene liegt, ist gesperrt. Streiche so die freien Plätze.",
      immer ? `Bei ${alle.length > 1 ? "jeder" : "der"} Lösung sitzt ein Punkt bei ${ortText(immer)}.` : einer(eigen),
    ],
    ...(immer ? {} : { tippJeLoesung: alle.map((l) => ({ loesung: stand(l), tipp: einer(l) })) }),
    weg: [
      { titel: "Schichten", text: "Jede Schicht ist selbst eine Ebene. Also darf keine Schicht mehr als drei Punkte haben, in keiner der drei Richtungen." },
      { titel: "Schräge Ebenen", text: "Je drei Punkte sperren außerdem alle Plätze in ihrer Ebene, auch in schrägen. So bleiben nur wenige Plätze übrig." },
      { titel: alle.length > 1 ? "Eine Lösung" : "Die Lösung", text: eigen.map(ortText).join("\n") },
      { titel: "Nachzählen", text: `Von unten nach oben liegen dann in den Schichten:\n${schicht.map((n, h) => `${n} ${n === 1 ? "Punkt" : "Punkte"} bei $x_3=${h}$`).join("\n")}` },
    ],
    ueberraschung: level === 1 ? "Im ganzen Gitter gibt es nur 880 solche Siebenergruppen. Mit neun Punkten gibt es keine einzige." : level === 2 ? "Sieben ist fast das Ende: Acht Punkte gehen noch auf 16 Arten, neun nie." : "Mehr geht nicht: Neun Punkte ohne gemeinsame Ebene von vier davon gibt es in diesem Gitter nicht.",
  });
}
export const vierSindZuViel = raetselBlock("knobel-ebene-bauen", erzeuge);
