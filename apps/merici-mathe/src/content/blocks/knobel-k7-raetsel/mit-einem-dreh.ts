// knobel-zufall-folge: Mit einem Dreh. Ein Glücksrad beschriften, sodass der Rahmen jede mögliche Folge genau einmal zeigt.
import { type DrehradBrett, type DrehradStand } from "@schule/luecken/src/content/knobel/art-drehrad";
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „Z....K..:ZZZKZKKK:3,5“: feste Felder, eine Lösung, Nummern der Felder im dritten Tipp */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => { const [fest, muster, felder] = e.split(":"); return { fest, muster, felder: felder.split(",").map(Number) }; });
const DREI = liste(`Z....K..:ZZZKZKKK:3,5 ...KK...:ZZZKKKZK:2,3 Z..Z....:ZZKZKKKZ:5,8 .....K.Z:KZZZKKKZ:3,7 .....ZZ.:KKZKZZZK:4,5 ....Z.Z.:ZKKKZKZZ:2,6 .Z...Z.Z:KZKKKZZZ:1,3 .K....ZZ:ZKZKKKZZ:1,5
  K.....KZ:KZZZKKKZ:2,4 K..Z..Z.:KKZZZKZK:3,6 K....Z..:KZKKKZZZ:5,7 ...K..ZK:ZZZKKKZK:1,2 ..Z..ZZ.:KKZKZZZK:4,5 ....Z.K.:KZKZZZKK:2,4 K....Z.K:KKZKZZZK:3,7 ..KZ...Z:ZZKZKKKZ:1,6
  .ZZ....K:ZZZKZKKK:5,7 ...K.Z.Z:KZKKKZZZ:1,3 .K..Z.K.:ZKZZZKKK:6,8 ...K.Z.K:ZKKKZZZK:1,2 .KK..Z..:ZKKKZZZK:4,5 ..Z...Z.:ZKZKKKZZ:1,8 ...KK.Z.:ZKZKKKZZ:1,2 ...Z...K:KZZZKZKK:1,5
  .....ZK.:KZKZZZKK:5,8 K.....K.:KZZZKKKZ:3,5 ..KZ....:ZZKZKKKZ:5,8 ..K..K..:ZKKKZKZZ:4,5`);
const FARBEN = liste(`B...B...B:BRRGBGGRB:2,8 ..BB....G:RGBBRRBGG:1,6 .R.G...B.:GRRGBBRBG:7,9 ..B..R.B.:GGBGRRBBR:2,4 .GG.....R:BGGRGBBRR:7,8 B...R..B.:BGGRRGBBR:3,6 .R...B..B:GRRGGBBRB:4,7
  ..R.G...G:RBRRGGBBG:1,8 ..B..G..B:GBBRGGRRB:2,5 B.....BB.:BRRGGRBBG:2,3 ..G...BB.:BRGGRRBBG:1,5 .R..G..G.:BRRBGGRGB:3,7 ...R.B.R.:GBBRRBGRG:2,9 ..BR..R..:GBBRBGRRG:8,9
  ......RGB:RRBBGGRGB:1,3 ..R..GR..:BBRRBGRGG:8,9 ....GG.B.:GRRBGGBBR:2,9 .RB.....R:GRBGGBBRR:4,8 .GB....R.:BGBBRGGRR:6,9 ..G.RR...:RGGBRRBBG:7,9 ....G.BB.:RBRRGGBBG:4,9
  BR.B.....:BRRBBGGRG:7,8 ..B.R.B..:GRBRRGBBG:1,4 B.R....R.:BGRRGGBRB:7,9 .G...R..B:GGBRGRRBB:4,7 ..B...BG.:RRBBRGBGG:1,9 .BG...G..:RBGGRRGBB:4,8 ..BB..R..:BRBBGGRRG:5,6
  BB......G:BBRRBGGRG:7,8 ..R...G.B:GGRRBRGBB:4,6`);
const VIER = liste(`K.Z.K....K......:KKZKKZZKZKZZZZKK:7,13,15 Z.........KZZ.Z.:ZZKKZKZKKKKZZZZK:5,7,9 .K....K..Z....Z.:KKKKZKKZZZZKZKZZ:3,11,14 KZ.Z....Z.......:KZKZKKKKZZZZKZZK:7,10,11
  Z..ZZ.....K..Z..:ZKKZZKKKKZKZZZZK:6,7,10 .ZZ.ZK...K......:KZZZZKZZKKKKZKZK:7,14,15 .K....Z..Z.Z..K.:KKKKZZZZKZKZZKKZ:3,6,14 .K..Z.......Z.KZ:KKKKZKZZKKZZZZKZ:4,7,11
  K..KKZ..Z.......:KKZKKZZZZKZKZZKK:2,10,15 ...Z...Z..K..Z..:KKKZKKZZZZKZKZZK:7,12,13 ....Z.Z.Z...Z...:KZZKZKZZZZKKZKKK:3,6,8 .KK.K.......K.K.:ZKKKKZKKZZZZKZKZ:1,4,11
  ........KKZ.K...:ZKZKZZKKKKZKKZZZ:1,8,14 Z..K.Z....Z..K..:ZKKKKZZKZZZZKKZK:3,8,13 K......K.ZZ.Z...:KKZKZKKKKZZKZZZZ:2,12,14 .Z....K.Z....K.Z:ZZKZKKKKZKZZKKZZ:4,6,10
  .Z..K..K..Z....K:ZZZZKZKKZKZZKKKK:7,12,15 ZZZ......Z..Z...:ZZZKZKKKKZKZZKKZ:5,6,7 ...K..Z.K.KZ....:KZKKZZZZKZKZZKKK:6,8,10 ..Z.Z..Z.....K.Z:KKZZZZKZKKKKZKZZ:1,7,10
  Z.........ZZK..Z:ZKKZKKKKZZZZKZKZ:3,8,9 .Z...ZK......K..:ZZZZKZKKZKZZKKKK:1,3,15 K.ZZ.K...Z......:KZZZZKZKZZKKKKZK:5,8,14 .....Z.KZ....Z.K:KKZZKZKKZKZZZZKK:4,7,15
  ...KZ.....ZK.Z..:ZKZKZZKKKKZKKZZZ:1,9,16 ..Z...K.K....KK.:KKZZZZKZKZZKKKKZ:1,2,11 Z..Z.KZ.....Z...:ZZZZKKZKKKKZZKZK:14,15,16 ...Z..Z...Z...K.:KZKZZKZKKZZZZKKK:8,9,16
  ..ZZ......ZZ....:KKZZKKZKZZZZKZKK:1,6,14 ....Z..K...K..K.:ZZZKZZKKKKZKZKKZ:9,10,13`);

/** alle Räder zu den festen Feldern: Feld für Feld, sobald ein Fenster voll ist, darf es noch nicht da gewesen sein */
export function alleRaeder({ fest, zeichen, fenster }: Pick<DrehradBrett, "fest" | "zeichen" | "fenster">): string[] {
  const n = fest.length, aus: string[] = [];
  const weiter = (bisher: string, da: ReadonlySet<string>) => {
    if (bisher.length === n) {
      const rund = bisher + bisher.slice(0, fenster - 1), alle = new Set(da);
      for (let i = n - fenster + 1; i < n; i++) alle.add(rund.slice(i, i + fenster));
      if (alle.size === n) aus.push(bisher);
      return;
    }
    for (const z of fest[bisher.length] === "." ? zeichen : fest[bisher.length]) {
      const neu = bisher + z, folge = neu.slice(-fenster);
      if (neu.length < fenster) weiter(neu, da); else if (!da.has(folge)) weiter(neu, new Set([...da, folge]));
    }
  };
  weiter("", new Set());
  return aus;
}
const FARBE: Record<string, string> = { R: "rot", G: "gelb", B: "blau" }, stand = (felder: string): DrehradStand => ({ art: "drehrad", felder });
const lies = (rad: string) => [...rad].map((z) => FARBE[z]).join(", ");

function erzeuge(level: Level, rng: Rng): Draft {
  const { fest, muster, felder } = pick(rng, level === 1 ? DREI : level === 2 ? FARBEN : VIER), bunt = level === 2;
  const brett: DrehradBrett = { art: "drehrad", fenster: [3, 2, 4][level - 1], zeichen: bunt ? "RGB" : "KZ", fest, ...(bunt ? { farben: ["Rot", "Gelb", "Blau"] } : {}) };
  const loesungen = alleRaeder(brett), sag = (rad: string) => { const t = felder.map((f) => (bunt ? `Feld ${f} ${FARBE[rad[f - 1]]}` : `in Feld ${f} ein ${rad[f - 1]}`)); const was = `${t.slice(0, -1).join(", ")} und ${t.at(-1)}`; return loesungen.length > 1 ? `Bei einer Lösung ${bunt ? "ist" : "steht"} ${was}.` : `Es ${bunt ? "ist" : "steht"} ${was}.`; };
  const basis = { brett, loesung: stand(muster), formeln: true, ablauf: { dauer: 2.6, wann: "geloest" as const }, regeln: [{ r: "drehrad.folgen" }], tippJeLoesung: loesungen.map((l) => ({ loesung: stand(l), tipp: sag(l) })) };
  const rad = { titel: loesungen.length > 1 ? `Eine von ${loesungen.length} Lösungen` : "Die Lösung", text: `Von Feld 1 an im Uhrzeigersinn: ${bunt ? lies(muster) : [...muster].join(" ")}.` };
  if (level === 2) return knobelAufgabe({
    ...basis, frage: "Das Rad wird gedreht, der Rahmen zeigt zwei Felder. Färbe die Felder rot, gelb oder blau, sodass alle neun Farbpaare gleich wahrscheinlich sind.",
    regelzeile: "Rot Blau und Blau Rot sind zwei verschiedene Paare.",
    tipps: ["Es gibt neun Stellen und neun Farbpaare. Wie oft darf jedes vorkommen?", "Jede Farbe braucht drei Felder, zwei davon nebeneinander. Setze zuerst Rot Rot, Gelb Gelb und Blau Blau.", sag(muster)],
    weg: [
      { titel: "Neun Stellen, neun Paare", text: "Jedes Paar kommt genau einmal vor. Darum kommt jede Farbe dreimal vor." },
      { titel: "Erst die Doppel", text: "Von jeder Farbe stehen zwei Felder nebeneinander und eins allein. Die drei Doppel legt man zuerst, passend zu den festen Feldern." },
      { titel: "Dann die einzelnen", text: "Die einzelnen Felder kommen so dazwischen, dass kein Paar in derselben Reihenfolge zweimal vorkommt." },
      rad,
    ],
    ueberraschung: "Ein Dreh ersetzt zwei Drehs an einem Rad mit drei Farben.",
  });
  return knobelAufgabe({
    ...basis, frage: `Das Rad wird gedreht, der Rahmen zeigt ${level === 1 ? "drei" : "vier"} Felder. Beschrifte die Felder mit K oder Z, sodass alle ${level === 1 ? "acht" : 16} Folgen gleich wahrscheinlich sind.`,
    tipps: level === 1
      ? ["Es gibt acht Stellen und acht Folgen. Wie oft darf jede vorkommen?", "Setze zuerst KKK und ZZZ. Links und rechts davon muss jeweils der andere Buchstabe stehen.", sag(muster)]
      : ["Es gibt 16 Stellen und 16 Folgen. Jede kommt also genau einmal vor.", "Setze zuerst KKKK und ZZZZ. Geh dann Feld für Feld weiter und achte auf doppelte Folgen.", sag(muster)],
    weg: [
      { titel: "Jede genau einmal", text: level === 1 ? "Es gibt acht Stellen und acht Folgen. Darum stehen auf dem Rad vier K und vier Z." : "Es gibt 16 Stellen und 16 Folgen. Darum stehen auf dem Rad acht K und acht Z." },
      { titel: "Die langen zuerst", text: `${level === 1 ? "KKK und ZZZ" : "KKKK und ZZZZ"} brauchen am meisten Platz. Daneben steht jeweils der andere Buchstabe.` },
      { titel: "Den Rest füllen", text: level === 1 ? "Es bleiben ein K und ein Z. Dafür gibt es nur wenige Möglichkeiten." : "Man geht Feld für Feld weiter. Taucht eine Folge doppelt auf, geht man zurück zum letzten freien Feld." },
      rad,
    ],
    ueberraschung: `Ein Dreh ersetzt ${level === 1 ? "drei" : "vier"} Würfe mit einer Münze.`,
  });
}

export const mitEinemDreh = raetselBlock("knobel-zufall-folge", erzeuge);
