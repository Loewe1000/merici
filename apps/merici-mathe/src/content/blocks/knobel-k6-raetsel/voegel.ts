// knobel-zwischen: Vögel auf der Stange. Nach jeder Landung soll in jedem der gleich langen Teile genau ein Vogel sitzen, und wer sitzt, bleibt sitzen.
import { knobelAufgabe, type StandVon, type ZahlenBrett } from "@schule/luecken/src/content/knobel";
import { ersterFehler, grenze } from "@schule/luecken/src/content/knobel/form-stange";
import type { Level, Rng } from "../../types";
import { aufzaehlung } from "../knobel-k5-raetsel/suche-c";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „6 3* 9 1“: Plätze der Vögel in der Reihenfolge der Landung (Zehntel bzw. Hundertstel), * = steht fest */
const liste = (text: string) => text.split("|").map((e) => { const teile = e.trim().split(/\s+/); return { muster: teile.map((t) => parseInt(t, 10)), fest: teile.map((t) => t.endsWith("*")) }; });
const VIER = liste(`6 3* 9 1 | 8 4* 2 6 | 3 6* 9 2 | 4 7* 2 8 | 9 4 1* 6 | 4 9 2* 6 | 6 1 8* 4 | 2 6 9* 4 | 9 3 6 1* | 3 8 6 2* | 2 9 6 3* | 1 6 8 4* | 1 8 4 6* | 8 4 2 7* | 7 4 1 8* |
  2 7 4 9* | 8 1* 6* 3 | 1 8* 6 3* | 1* 6 9* 3 | 8 2* 4 6* | 8* 2 6 4* | 2 6 9* 3* | 3 6* 8 1* | 6 3 9* 2* | 1 8* 4 7* | 1* 6 8* 3 | 4 8 1* 6* | 7 4* 1 9* | 2 9 4* 7* |
  2* 8 4 6* | 4 7* 2* 8 | 9 2 6* 3* | 6 1 8* 3* | 1 7 4* 9* | 6 2* 8* 3 | 4* 7 1 8* | 3 6* 8 2* | 2 9* 4* 7 | 2* 6 8* 3 | 4 8 2* 6*`);
const FUENF = liste(`37 88* 10 52* 78 | 71 41* 10 84* 30 | 10 51* 90 35* 78 | 90 35* 10 64* 45 | 37 96* 10 59* 78 | 30 96* 55 14* 78 | 30 93* 55 12* 64 | 30 82* 64 13* 45 |
  71 48* 23 88* 10 | 71 47* 23 94* 10 | 71 12* 37 87* 55 | 90 16* 45 63* 37 | 30 54* 78 11* 90 | 71 7* 45 95* 37 | 10 88* 64 33* 55 | 10 54* 90 34* 64 |
  30 58* 90 18* 71 | 71 42* 10 89* 37 | 10 94* 37 55* 64 | 78 18* 37 58* 90 | 90 49* 23 66* 10 | 64 17* 90 45* 30 | 10 76* 55 27* 90 | 10 82* 64 43* 30 |
  71 9* 45 92* 30 | 10 52* 90 37* 71 | 10 93* 64 27* 55 | 90 48* 10 68* 37 | 71 36* 10 85* 45 | 71 46* 23 92* 10`);
const SECHS = liste(`30 57* 92 13* 71 45 | 9 79* 55 27* 92 37 | 30 56* 92 4* 71 37 | 71 5* 45 88* 23 64 | 92 24* 45 73* 9 55 | 92 7* 45 66* 30 78 | 92 4* 37 69* 55 30 |
  92 15* 37 57* 71 30 | 30 85* 55 5* 78 37 | 71 23* 45 89* 9 55 | 92 11* 45 62* 30 71 | 71 34* 18 89* 55 9 | 71 42* 9 96* 23 55 | 71 34* 9 94* 55 30 |
  9 76* 37 59* 92 23 | 30 55* 78 6* 92 37 | 9 83* 64 44* 23 92 | 71 11* 45 95* 23 55 | 9 56* 92 31* 78 45 | 71 39* 9 89* 55 18 | 92 36* 9 74* 55 30 |
  9 65* 82 28* 45 92 | 9 59* 92 29* 78 37 | 92 17* 37 72* 55 9 | 71 34* 18 86* 55 9 | 92 34* 9 73* 55 30 | 9 89* 55 36* 71 30 | 71 11* 37 93* 55 18 |
  71 14* 37 93* 55 23 | 71 48* 9 85* 30 64`);

/** alle Lösungen auf Zehnteln */
function alleZehntel(muster: readonly number[], fest: readonly boolean[]): number[][] {
  let bisher: number[][] = [[]];
  muster.forEach((m, i) => { bisher = bisher.flatMap((b) => (fest[i] ? [m] : [1, 2, 3, 4, 5, 6, 7, 8, 9]).map((p) => [...b, p]).filter((b2) => !ersterFehler(b2, 10))); });
  return bisher;
}
const TEIL = ["", "", "jeder Hälfte", "jedem Drittel", "jedem Viertel", "Fünftel", "Sechstel"], ZAHL = ["", "", "", "", "Vier", "Fünf", "Sechs"];

function erzeuge(level: Level, rng: Rng): Draft {
  const { muster, fest } = pick(rng, level === 1 ? VIER : level === 2 ? FUENF : SECHS), n = muster.length, schritte = level === 1 ? 10 : 100, komma = level === 1 ? 1 : 2;
  const text = (p: number) => `0,${String(p).padStart(komma, "0")}`, stand = (l: readonly number[]): StandVon<ZahlenBrett> => ({ art: "zahlen", texte: l.map(text) });
  const brett: ZahlenBrett = { art: "zahlen", form: "stange", felder: muster.map((p, i) => ({ name: `v${i + 1}`, titel: `${i + 1}. Vogel`, komma, vorn: "0,", ...(fest[i] ? { fest: text(p) } : { von: 1 / schritte, bis: 1 - 1 / schritte }) })) };
  const loesungen = level === 1 ? alleZehntel(muster, fest) : [muster], dritter = [2, 1, 0].find((i) => !fest[i])!;
  const verrat = (l: readonly number[]): string => (level === 1 ? `Bei einer Lösung sitzt der ${dritter + 1}. Vogel bei ${text(l[dritter])}.` : level === 2 ? `Bei einer Lösung sitzt der 1. Vogel bei ${text(l[0])}.` : `Bei einer Lösung sitzt der 1. Vogel bei ${text(l[0])} und der 3. bei ${text(l[2])}.`);
  const teilVon = (p: number, k: number) => Math.floor((p * k) / schritte), belegt = [...new Set(muster.filter((_, i) => fest[i]).map((p) => teilVon(p, n) + 1))].sort((a, b) => a - b);
  const landung = muster.flatMap((p, i) => {
    if (fest[i]) return [];
    const k = i + 1, t = teilVon(p, k), satz = k === 1 ? `Er muss mit dem 2. Vogel die Hälften teilen: ${muster[1] * 2 < schritte ? "links sitzt der 2., also kommt er nach rechts" : "rechts sitzt der 2., also kommt er nach links"}.` : `In Runde ${k} fehlt noch einer zwischen ${grenze(t, k)} und ${grenze(t + 1, k)}.`;
    return [{ titel: `${k}. Vogel`, text: `${satz} ${text(p)} passt${k < n ? " auch in allen späteren Runden" : ""}.` }];
  });
  return knobelAufgabe({
    brett, loesung: stand(muster), regeln: [{ r: "stange.runden" }], formeln: true, ablauf: { dauer: 3 },
    frage: level === 1 ? "Vier Vögel landen nacheinander. Sitzen zwei da, soll in jeder Hälfte einer sein, bei dreien in jedem Drittel, bei vieren in jedem Viertel."
      : `${ZAHL[n]} Vögel landen nacheinander. Sitzen zwei da, soll in ${TEIL[2]} einer sein, bei dreien in ${TEIL[3]}, und so weiter bis zum ${TEIL[n]}.`,
    regelzeile: "Wer sitzt, bleibt. Auf einer Grenze sitzt keiner.",
    tipps: [
      ...(level === 1 ? ["Schau zuerst auf das Ende. Wo könnten vier Vögel sitzen, damit in jedem Viertel einer ist?", "1/3 ist ungefähr 0,33 und 2/3 ungefähr 0,67. Welche deiner vier Plätze liegen in verschiedenen Dritteln?"] as const
        : level === 2 ? ["Such zuerst fünf Plätze für die letzte Runde. Zwei kennst du schon.", "Prüfe diese fünf Plätze an den Vierteln. Wer teilt sich ein Viertel? Einer davon landet zuletzt."] as const
          : ["Teile die Stange in Sechstel. In welchen sitzt schon jemand?", "Fang mit den kleinen Teilen an. Prüfe zuerst Sechstel und Fünftel, dann die großen Teile."] as const),
      verrat(muster),
    ],
    ...(level === 1 ? { tippJeLoesung: loesungen.map((l) => ({ loesung: stand(l), tipp: verrat(l) })) } : {}),
    weg: [
      { titel: "Vom Ende her", text: `In der letzten Runde braucht jedes ${["", "", "", "", "Viertel", "Fünftel", "Sechstel"][n]} einen Vogel. ${belegt.length === 1 ? `Das ${belegt[0]}. ist` : `Das ${aufzaehlung(belegt.map((b) => `${b}.`))} sind`} schon besetzt.` },
      ...landung,
    ],
    ueberraschung: "Mit 17 Vögeln klappt es noch. Mit 18 geht es nie, egal wie man sie setzt.",
  });
}

export const voegel = raetselBlock("knobel-zwischen", erzeuge);
