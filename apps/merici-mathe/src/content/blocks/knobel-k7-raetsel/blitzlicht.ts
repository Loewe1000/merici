// knobel-gl-alter: Blitzlicht. Jedes Jahr ein Foto, es blitzt, wenn das Alter der Mutter (des Opas) ein Vielfaches vom Alter des Kindes ist.
import { knobelAufgabe, type ZahlenBrett } from "@schule/luecken/src/content/knobel";
import { blitze, blitzFotos } from "@schule/luecken/src/content/knobel/form-film";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „8:5,25“: 8 Fotos, Kind 5, Mutter 25 (Stufe 3: dazu der Opa und wie viele Alter jede Reihe allein zulässt). Die Ringe folgen daraus. */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => { const [fotos, alter, allein = ""] = e.split(":"); return { fotos: +fotos, alter: alter.split(",").map(Number), allein: allein.split(",").map(Number) }; });
const EINS = liste(`8:5,25 8:6,36 10:8,48 8:4,40 12:3,35 12:7,35 12:5,29 10:4,34 10:3,30 8:4,36 12:3,42 8:4,24 10:8,40 12:8,38 10:6,34 10:7,37 12:5,40 10:7,47 12:8,32 12:3,23 12:8,44 8:5,41 8:7,31
  12:3,38 8:7,43 12:4,39 12:3,31 8:4,28 8:5,45 10:5,33`);
const ZWEI = liste(`12:2,32 10:2,38 12:4,40 12:3,39 10:2,42 10:3,27 10:9,45 12:5,45 14:6,36 10:3,43 14:3,23 10:4,24 14:5,29 12:4,28 14:7,47 14:2,22 14:2,30 12:4,34 12:3,33 14:3,31 10:2,26 14:4,32
  14:3,35 14:4,36`);
const DREI = liste(`12:8,32,72:4,2 12:4,39,79:2,3 14:8,32,72:3,2 10:2,35,57:2,3 14:3,36,58:2,3 12:2,41,77:2,3 14:8,48,78:2,4 12:9,49,79:2,5 10:8,48,68:3,2 12:4,36,56:4,2 10:3,38,58:2,3 14:3,38,78:2,2
  12:3,42,78:2,5 12:8,48,78:3,4 12:5,40,68:3,2 14:8,40,64:2,4 10:8,48,78:3,4 12:2,28,67:2,3 12:2,41,67:2,3 10:8,32,68:4,2 12:2,35,57:2,3 14:7,31,71:2,3 12:2,29,68:2,2
  10:3,31,67:2,6 14:3,42,69:2,3 10:8,40,80:2,2 14:2,41,68:2,2 10:3,24,48:4,3 10:5,40,68:3,2 10:3,36,69:2,3`);

const reihe = (z: readonly number[]) => `${z.slice(0, -1).join(", ")} und ${z.at(-1)}`;
const NAMEN = ["Kind", "Mutter", "Opa"], VON = [1, 21, 41], BIS = [15, 55, 95];

function erzeuge(level: Level, rng: Rng): Draft {
  const { fotos, alter, allein } = pick(rng, level === 1 ? EINS : level === 2 ? ZWEI : DREI), [kind, mutter, opa] = alter;
  const film = { fotos, ringe: [] as number[][], abstand: [20, 40] as [number, number] };
  const brett: ZahlenBrett = {
    art: "zahlen", form: "film", film,
    felder: alter.map((a, i) => ({ name: NAMEN[i], titel: NAMEN[i], einheit: "Jahre", stellen: 2, ...(level === 1 && i === 0 ? { fest: String(a) } : { stell: "beides" as const, von: VON[i], bis: BIS[i] }) })),
  };
  const loesung = { art: "zahlen" as const, texte: alter.map(String) }, wie = blitze(brett, loesung)!;
  film.ringe = wie.map(blitzFotos);
  const oben = film.ringe[0], teiler = oben.map((f) => kind + f - 1), d = mutter - kind, letzter = oben.at(-1)!;
  const teilt = "Der Altersunterschied bleibt gleich. Es blitzt genau dann, wenn das Alter des Kindes ihn ohne Rest teilt.", schluss = { titel: "Die Mutter", text: "Auf Foto 1 ist sie", rechnung: [`${kind} + ${d} = ${mutter}`] };
  const basis = {
    brett, loesung, formeln: true, ablauf: { dauer: 3.8 }, regeln: [{ r: "film.blitze" }],
    verlauf: { titel: "Schon probiert", hoechstens: 3, zeile: { m: "film.zeile" }, erst: "geprueft" as const },
  };
  if (level < 3) return knobelAufgabe({
    ...basis,
    frage: `Es blitzt, wenn das Alter der Mutter ein Vielfaches vom Alter des Kindes ist. ${level === 1 ? "Wie alt ist sie" : "Wie alt sind beide"} auf Foto\u00a01, wenn es genau auf den umrandeten Fotos blitzt?`,
    regelzeile: "Jedes Jahr gibt es ein Foto. Die Mutter ist 20 bis 40 Jahre älter.",
    tipps: level === 1
      ? ["Wie alt ist das Kind auf den umrandeten Fotos? Und was bleibt auf allen Fotos gleich?", "Der Altersunterschied bleibt immer gleich. Ist die Mutter 4-mal so alt, ist er genau 3-mal das Alter des Kindes.", `Auf Foto ${letzter} ist die Mutter ${wie[0][letzter - 1]}-mal so alt wie das Kind.`]
      : ["Wie viele Jahre liegen zwischen den umrandeten Fotos? Und was bleibt auf allen Fotos gleich?", "Der Altersunterschied bleibt immer gleich. Es blitzt genau dann, wenn das Alter des Kindes ihn ohne Rest teilt.", `Auf Foto 1 ist das Kind ${kind}.`],
    weg: level === 1
      ? [{ titel: "Wann blitzt es?", text: teilt }, { titel: "Das Kind auf den umrandeten Fotos", text: `Dort ist es ${reihe(teiler)}.` }, { titel: "Der Unterschied", text: `Diese Zahlen müssen ihn teilen, die Zahlen auf den anderen Fotos nicht. Zwischen 20 und 40 geht nur ${d}.` }, schluss]
      : [{ titel: "Wann blitzt es?", text: teilt }, { titel: "Das Kind durchprobieren", text: `Für das Kind auf Foto 1 probiert man 1, 2, 3 und so weiter. Mit ${kind} am Anfang ist es auf den umrandeten Fotos ${reihe(teiler)}.` }, { titel: "Der Unterschied", text: `Alle diese Zahlen teilen ${d}, die Zahlen auf den anderen Fotos nicht.` }, schluss],
    ueberraschung: `Beim Blitzen ist das Kind ${reihe(teiler)}. Lauter Teiler von ${d}, dem Altersunterschied.`,
  });
  const unten = film.ringe[1].map((f) => kind + f - 1), e = opa - kind;
  return knobelAufgabe({
    ...basis,
    frage: "Es blitzt, wenn das Alter der Mutter oder des Opas ein Vielfaches vom Alter des Kindes ist. Wie alt sind alle auf Foto\u00a01, wenn es genau an den umrandeten Stellen blitzt?",
    regelzeile: "Jedes Jahr gibt es ein Foto. Die Mutter ist 20 bis 40 Jahre älter als das Kind, der Opa 20 bis 40 Jahre älter als sie.",
    tipps: ["Schau erst nur auf eine Reihe. Welche Alter des Kindes passen dazu?", "Es blitzt, wenn das Alter des Kindes den Altersunterschied ohne Rest teilt. Das Kind muss zu beiden Reihen passen.", `Auf Foto 1 ist das Kind ${kind}.`],
    weg: [
      { titel: "Wann blitzt es?", text: teilt },
      { titel: "Das Kind", text: `Die obere Reihe allein passt noch zu ${allein[0]} verschiedenen Altern des Kindes, die untere zu ${allein[1]}. Zu beiden passt nur ${kind}.` },
      { titel: "Die Mutter", text: `Beim Blitzen oben ist das Kind ${reihe(teiler)}. Der Unterschied ist ${d}, denn alle diese Zahlen teilen ihn.`, rechnung: [`${kind} + ${d} = ${mutter}`] },
      { titel: "Der Opa", text: `Beim Blitzen unten ist das Kind ${reihe(unten)}. Der Unterschied ist ${e}.`, rechnung: [`${kind} + ${e} = ${opa}`] },
    ],
    ueberraschung: `Wo das Alter des Kindes beide Unterschiede teilt, ${d} und ${e}, blitzt es oben und unten zugleich.`,
  });
}

export const blitzlicht = raetselBlock("knobel-gl-alter", erzeuge);
