// knobel-k11-gehege: Auf gleicher Höhe. Zwei oder drei Leute steigen auf denselben Berg und sind dabei immer gleich hoch. Wer weiterkommen will, muss auch zurück.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type BergpaarBrett, type BergpaarStand, halte, kuerzester, ortText } from "@schule/luecken/src/content/knobel/art-bergpaar";
import type { Level, Rng } from "../../types";
import { merke } from "../knobel-k5-raetsel/suche";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";

/** Höhen der Hoch- und Tiefpunkte; Startpunkte; Ziele. Ab 10 mit Buchstaben. */
const RAETSEL: Record<Level, string> = {
  1: `
    040614050:08:33, 032504240:08:33, 021403130:08:33, 050326240:08:55, 031405130:08:55, 050516130:08:55, 031406140:08:55, 010526050:08:55,
    030205120:08:55, 021604150:08:33, 053416340:08:55, 031206120:08:55, 010403020:08:33, 041315230:08:55, 041524240:08:33, 051426240:08:55,
    042516240:08:55, 032603250:08:33, 032623140:08:33, 053436250:08:55, 021613050:08:33, 032306050:08:55, 042605250:08:33, 030205040:08:55,
    043506350:08:55, 051506130:08:55, 031612040:08:33, 052436340:08:55, 054516450:08:55, 021615040:08:33, 050406340:08:55, 041315040:08:55,
    051536340:08:55, 020602140:08:33, 030214120:08:55, 030326130:08:55, 040315130:08:55, 021216150:08:55, 050436240:08:55, 041603150:08:33,
    032603040:08:33, 021503120:08:33, 042614250:08:33, 042306130:08:55, 032413230:08:33`,
  2: `
    010105340:08:13, 010202130:08:42, 010203020:08:24, 01021215140:0a:35, 010214010:08:71, 010214120:08:73, 01021413120:0a:68, 010303140:08:24,
    010304250:08:42, 010323050:08:53, 010435040:08:73, 010501030:08:51, 010534010:08:71, 020105010:08:42, 02030412130:0a:24, 020502020:08:51,
    021205240:08:31, 02140101050:0a:75, 021412020:08:57, 030305030:08:24, 031315130:08:13, 03142313020:0a:62, 031434250:08:53, 032324130:08:42,
    041304150:08:15, 042523240:08:62, 043414050:08:53, 050203230:08:42, 051314010:08:42, 053423240:08:73`,
  3: `
    02043615350:0a2:555, 02153403020:0a8:333, 01031304120:0a2:777, 032613050:086:333, 03253645040:0a8:555, 032524040:086:333, 020405120:082:555,
    03140425230:0a4:777, 04363405230:0a6:333, 06240102050:0a4:111, 050316140:082:555, 04042435130:0a2:777, 03262301040:0a6:333, 03241202130:0a6:333,
    03251413020:0a8:333, 03032413120:0a2:555, 040516130:082:555, 050406240:082:555, 05230103140:0a4:111, 031503040:086:333, 03163413050:0a8:333,
    03161503240:0a6:333, 032605030:086:333, 01040202030:0a6:333, 01050203140:0a6:333, 050416130:082:555, 031514040:086:333, 050536340:082:555,
    032625050:086:333, 03243513040:0a8:555, 03041624230:0a2:555, 01051623050:0a2:555, 04010623020:0a8:555, 02031504340:0a2:555, 05021406340:0a2:777,
    021602050:086:333, 030315120:082:555, 040315230:082:555, 021615050:086:333, 02021603250:0a2:555, 02142303120:0a6:333, 050436140:082:555,
    01052536340:0a2:777, 021613040:086:333, 01021403020:0a6:555`,
};
const NAMEN = ["Lea", "Ben", "Tom"];
const weg = merke((json: string) => kuerzester(JSON.parse(json) as BergpaarBrett));

function erzeuge(level: Level, rng: Rng): Draft {
  const [h, s, z] = pick(rng, RAETSEL[level].trim().split(/,\s+/)).split(":").map(ziffern), quer = coin(rng), n = h.length - 1;
  // gespiegelt tauschen Lea und Ben die Seiten, Lea startet immer links
  const seite = (l: number[]) => { const m = l.map((i) => (quer ? n - i : i)); return quer ? [m[1], m[0], ...m.slice(2)] : m; }, start = seite(s), ziel = seite(z);
  const brett: BergpaarBrett = { art: "bergpaar", hoehen: quer ? [...h].reverse() : h, leute: start.map((x, i) => ({ name: NAMEN[i], start: x, ziel: ziel[i] })) };
  const zuege = weg(JSON.stringify(brett)), loesung: BergpaarStand = { art: "bergpaar", zuege }, orte = halte(brett, zuege)!, k = Math.floor(zuege.length / 2) + 1;
  const wo = (i: number) => orte[i].map((o, p) => `${NAMEN[p]} ${ortText(brett.hoehen, o)}`);
  return knobelAufgabe({
    frage: level === 1 ? "Lea startet links, Ben rechts. Beide müssen in jedem Moment gleich hoch sein. Bringe sie zusammen auf den Gipfel."
      : level === 2 ? "Lea startet links, Ben rechts. Beide müssen in jedem Moment gleich hoch sein. Bringe beide zugleich zu ihrer Fahne."
        : "Lea startet links, Ben rechts, Tom unten im Tal. Alle drei sind in jedem Moment gleich hoch. Bringe sie zusammen auf den Gipfel.",
    regelzeile: "Tippe auf einen Pfeil, die anderen gehen passend mit. Alle halten an, sobald jemand auf einem Hoch- oder Tiefpunkt steht.",
    brett, regeln: [{ r: "bergpaar.oben" }], loesung, formeln: true, ablauf: { dauer: 1.6, wann: "geloest" },
    tipps: [
      level === 1 ? "Was kann Lea noch tun, wenn sie auf einem Hochpunkt steht? Und was muss Ben dann tun?"
        : level === 2 ? "An den meisten Halten gibt es nur einen neuen Weg. Wo haben die beiden wirklich eine Wahl?" : "Steht einer auf einem Hochpunkt, müssen alle drei abwärts. Wer kann dabei weitergehen, wer muss umkehren?",
      level === 1 ? "Umkehren gehört dazu, auch mehrmals. Geh nur nie den Zug zurück, den du gerade gemacht hast."
        : level === 2 ? "Merke dir die Halte, an denen beide auf Hochpunkten oder beide in Tiefpunkten stehen. Dort verzweigt sich der Weg. Probiere von dort alle Richtungen."
          : "Schau zuerst auf Tom: Er kann gleich nach links oder nach rechts. Geh nur nie den Zug zurück, den du gerade gemacht hast.",
      `Auf einem kürzesten Weg stehen sie nach ${k} Zügen so: ${wo(k).join(", ")}.`,
    ],
    weg: [
      { titel: "Was am Halt möglich ist", text: "Auf einem Hochpunkt geht es für alle nur abwärts weiter, in einem Tiefpunkt nur aufwärts. Wer auf einem Hang steht, muss dann oft umkehren." },
      { titel: "Nie den letzten Zug zurück", text: "Wähle an jedem Halt den Zug, der nicht zurückführt. Verzweigt sich der Weg, probiere eine Richtung nach der anderen." },
      { titel: "Ein kürzester Weg", text: orte.slice(1).map((_, i) => `Zug ${i + 1}: ${wo(i + 1).join(", ")}`).join("\n") },
    ],
    ueberraschungen: [{
      text: `Deine Züge: {1}. Der kürzeste Weg hat ${zuege.length}. ${level === 1 ? "Das klappt bei jedem Berg, solange kein Tal tiefer liegt als die beiden Startpunkte."
        : level === 2 ? "Auch die Seiten tauschen geht: Erst oben treffen, dann geht jeder den Weg des anderen zurück." : "Mit zehn Leuten ginge es auch, wenn alle ganz unten starten."}`,
      werte: [{ m: "bergpaar.zuege" }],
    }],
  });
}

export const aufGleicherHoehe = raetselBlock("knobel-k11-gehege", erzeuge);
