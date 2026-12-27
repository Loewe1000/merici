// knobel-zufall-urne: Vorn und doch hinten. Beutel füllen, sodass Ida links und rechts die bessere Chance hat, nach dem Zusammenkippen aber Tom.
import { knobelAufgabe, type ZahlenBrett } from "@schule/luecken/src/content/knobel";
import { beutelNamen, chance, type Kugeln, zusammen } from "@schule/luecken/src/content/knobel/form-beutel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „25.41.15.72:3“: rot und weiß in Idas Beutel links, rechts, Toms links, rechts bei einer Lösung. Dahinter Stufe 1 der offene Beutel, Stufe 2 der Beutel im dritten Tipp, Stufe 3 der gefüllte und der im Tipp; * = mehrere Lösungen */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => { const [beutel, dazu] = e.split(":"); return { beutel: beutel.split(".").map((b): Kugeln => [+b[0], +b[1]]), dazu: [...dazu.replace("*", "")].map(Number), mehrere: dazu.endsWith("*") }; });
const EINER = liste(`25.41.15.72:3 41.25.72.15:2 15.52.16.73:3 41.34.62.23:2 43.15.65.16:2 24.31.25.73:3 22.25.45.13:2 25.11.14.45:3 11.25.67.16:2 42.15.74.16:2 21.13.74.16:2 51.23.72.12:2
  15.32.16.54:3 34.51.12.41:3 32.34.75.12:2 42.24.74.13:2 11.23.67.12:2 31.23.73.13:2 24.41.13.62:3 52.25.73.14:2 43.51.11.41:3 23.21.24.74:3 14.31.15.52:3 11.24.67.14:2
  23.52.12.73:3 11.13.56.15:2 34.32.12.75:3 52.24.73.13:2 51.25.72.14:2 25.33.13.56:3`);
const ZWEI = liste(`12.11.01.56:2 21.13.53.03:3* 25.21.01.64:2 21.15.74.01:3 14.41.03.62:2* 52.24.63.02:3* 24.32.01.54:2 25.41.02.52:2* 21.14.43.01:3 34.42.12.53:2* 21.16.43.02:3* 16.52.01.63:2
  11.14.56.01:3 51.23.62.01:3 41.23.62.12:3* 11.15.34.03:3* 24.31.01.73:2 16.22.01.34:2 14.31.03.52:2* 31.16.73.03:3* 12.21.01.64:2 15.51.02.62:2* 43.16.44.02:3* 14.32.02.75:2*
  14.33.01.45:2 15.22.01.34:2 32.15.65.01:3 15.31.01.52:2 16.41.01.72:2 14.22.02.45:2*`);
const DREI = liste(`13.41.01.42:12* 41.13.52.01:03* 11.14.35.01:13* 34.10.12.31:21* 34.41.01.31:10* 10.53.41.11:23* 13.10.14.42:20* 10.13.52.14:31* 41.24.31.01:03* 13.21.01.43:13* 21.13.43.01:03*
  10.34.31.12:30* 25.10.13.31:23* 24.10.14.41:23* 31.25.21.01:03* 31.13.52.01:03* 43.20.11.41:31* 10.24.31.14:31* 10.24.32.13:30* 14.11.01.35:02* 23.31.01.42:12* 25.31.01.21:12*
  10.12.52.13:32* 12.10.13.52:23* 10.35.21.12:31 21.14.22.01:02 43.10.11.31:32 13.11.01.45:01 11.14.23.01:12 10.54.31.11:20`);

const NAMEN: [string, string] = ["Ida", "Tom"], BEUTEL = beutelNamen(NAMEN);
const ZIEL = "Links und rechts soll Ida die bessere Chance auf Rot haben, nach dem Zusammenkippen aber Tom.";
const NAME = "Das kommt auch in echten Statistiken vor. Man nennt es Simpson-Paradoxon.";
const GROSS = "Beim Zusammenkippen zählt der volle Beutel mehr als der fast leere.";

function erzeuge(level: Level, rng: Rng): Draft {
  const { beutel, dazu, mehrere } = pick(rng, level === 1 ? EINER : level === 2 ? ZWEI : DREI), offen = [0, 1, 2, 3].filter((i) => (level === 1 ? i === dazu[0] : level === 2 ? i > 1 : i !== dazu[0]));
  const vorrat = [0, 1].map((f) => offen.reduce((a, i) => a + beutel[i][f], 0)) as [number, number];
  const brett: ZahlenBrett = {
    art: "zahlen", form: "beutel", beutel: { namen: NAMEN, ...(level === 1 ? {} : { vorrat }) },
    felder: beutel.flatMap((b, i) => (["rot", "weiß"] as const).map((farbe, f) => ({ name: `b${i + 1}${farbe[0]}`, titel: `${BEUTEL[i]}, ${farbe}`, stell: "stufen" as const, stellen: 2, von: 0, ...(offen.includes(i) ? { bis: level === 1 ? 8 : vorrat[f] } : { bis: b[f], fest: String(b[f]) }) }))),
  };
  const [ida, tom] = zusammen(beutel).map((b) => chance(b)!), bei = (viele: boolean) => (mehrere ? `Bei einer Lösung ${viele ? "liegen" : "liegt"} in ` : "In "), dort = (viele: boolean) => (mehrere ? "" : viele ? " liegen" : " liegt");
  const probe = { titel: "Zusammengekippt", text: `Dann hat Ida ${ida} und Tom ${tom}. Tom liegt vorn.` }, seiten = `Links hat Ida ${chance(beutel[0])} und Tom ${chance(beutel[2])}, rechts Ida ${chance(beutel[1])} und Tom ${chance(beutel[3])}.`;
  const basis = {
    brett, loesung: { art: "zahlen" as const, texte: beutel.flat().map(String) }, formeln: true, ablauf: { dauer: 3 }, regeln: [{ r: "beutel.vergleich" }],
    regelzeile: "Zusammenkippen: Jeder schüttet seine zwei Beutel in eine Schüssel.",
  };
  if (level === 1) {
    const o = dazu[0], [rot, weiss] = beutel[o];
    return knobelAufgabe({
      ...basis, frage: `${ZIEL} Fülle Toms leeren Beutel.`,
      tipps: ["Wie groß darf Toms Chance in diesem Beutel höchstens sein?", "Bleib knapp unter Idas Chance. Fülle dann mehr Kugeln ein, ohne die Chance stark zu ändern.", `Mit ${rot} roten Kugeln in diesem Beutel gibt es eine Lösung.`],
      weg: [
        { titel: "Die Grenze", text: `Ida hat auf dieser Seite ${chance(beutel[o - 2])}. Toms Chance muss kleiner bleiben, aber nur knapp.` },
        { titel: "Den Beutel voll machen", text: `Mit wenigen Kugeln liegt Tom am Ende hinten. Mit mehr Kugeln klappt es zum Beispiel bei ${rot} roten und ${weiss} ${weiss === 1 ? "weißen Kugel" : "weißen Kugeln"}, das ist ${chance(beutel[o])}.` },
        probe,
      ],
      ueberraschung: GROSS,
    });
  }
  if (level === 2) {
    const i = dazu[0], n = beutel[i][0] + beutel[i][1], viele = n !== 1, voll = i === 2 ? "Rechts" : "Links";
    return knobelAufgabe({
      ...basis, frage: `${ZIEL} Verteile Toms Kugeln.`,
      tipps: ["Auf welcher Seite hat Ida viel Rot? Dort hat auch Tom Platz für viele rote Kugeln.", "Mache Toms Beutel sehr verschieden groß. Einer darf fast leer sein.", `${bei(viele)}${BEUTEL[i]}${dort(viele)} nur ${n} ${viele ? "Kugeln" : "Kugel"}.`],
      weg: [
        { titel: "Ein Beutel wird groß", text: `${voll} hat Ida die höhere Chance. Dort darf auch Tom viele rote Kugeln haben.` },
        { titel: "Knapp darunter", text: `Weiße Kugeln kommen dazu, bis Tom auch dort knapp hinten liegt. Der Rest kommt in den anderen Beutel. ${seiten}` },
        probe,
      ],
      ueberraschung: NAME,
    });
  }
  const [r, w] = beutel[dazu[1]], nur = !r || !w, viele = !nur || r + w > 1;
  return knobelAufgabe({
    ...basis, frage: `${ZIEL} Verteile die übrigen Kugeln auf die drei leeren Beutel.`,
    tipps: ["Welcher Beutel soll groß werden, welcher fast leer?", "Eine Seite hat viel Rot, die andere wenig. Tom braucht die meisten Kugeln auf der roten Seite, Ida auf der anderen.", `${bei(viele)}${BEUTEL[dazu[1]]}${dort(viele)} ${nur ? `nur ${r + w} ${r ? "rote" : "weiße"}` : `${r} rote und ${w} weiße`} ${(nur ? r + w : w) === 1 ? "Kugel" : "Kugeln"}.`],
    weg: [
      { titel: "Rote und weiße Seite", text: `${chance(beutel[0])!} und ${chance(beutel[1])!} sind hier Idas Chancen. Eine Seite wird rot, die andere weiß.` },
      { titel: "Verschieden groß", text: "Tom bekommt auf der roten Seite viele Kugeln und auf der weißen wenige. Bei Ida ist es umgekehrt." },
      { titel: "Nachbessern", text: `Auf jeder Seite tauscht man Kugeln, bis Ida knapp vorn liegt. ${seiten}` },
      probe,
    ],
    ueberraschung: "Mit weniger als 9 Kugeln in allen vier Beuteln geht dieses Kunststück nie.",
  });
}

export const beutel = raetselBlock("knobel-zufall-urne", erzeuge);
