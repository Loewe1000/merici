// knobel-erwartung-gleich: Um jeden Euro. Faire Spiele lassen den Mittelwert stehen und machen die Varianz größer. Rückwärts geht es leichter: Die Säule,
// die zuletzt gespielt hat, ist im Ziel leer.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { bilder, type Runde, type SaeulenspielBrett, varianz, varianzText } from "@schule/luecken/src/content/knobel/art-saeulenspiel";
import { formatNumber } from "@schule/luecken/src/content/check";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// Je Eintrag eine Lösung, das Ziel folgt daraus. Stufe 1 und 2: Säule für Säule um 1 €, Stufe 1 davor die Zahl der Säulen und der Leute (g = 16, o = 24).
// Stufe 3: abwechselnd Säule und Einsatz. Der Generator spiegelt.
const LISTE = [
  eintraege(`7g34523 7g32134 7g3214532 7g34534 7g3232 7g3212 7g3234 7g345232 7g32432514 7g345234 7g34534534 7g32432 7g3213213 7g3214342 7g342343541 7g32432351 7g345343 7g321321 7g3423235 7o321434 7o32432 7o324324
    7o3243243 9g432145 9g4321 9g45675 9g456732 9g432143 9g432132 9g4321543`),
  eintraege(`432135654765 432132565 43235657 43213567 4321325654 43215467 4354326576 43215436547 4354324367 432154365476 4321543216547 43215435 4321543267 43235654765 43215465 43543265767 43215454656 4321543213256
    4321543657657 432154326576 432154325 432154365767 43254356 4354324324657 4321543236576 43215432167 43215432654 435432432167 435432436 432154546543`),
  eintraege(`4132115231 4152321171 4221112261 4152314122 4221617152 422261425232 4131412252 4151422261 4222614222 4131214252 422111624262 422111226171 42226151416271 422241617162 41312151326242 42226242211131
    42226142215262 422111624221 42213211624131 42211161715262 4221113251 42226171614221 42211121617152 413151412261 42226142523162 415141315261 422111326152 42226242617152 42211131214162 413121425271`),
];
/** Aufzählung in kurzen Zeilen für den Lösungsweg */
const zeilen = (w: string[], trenner: string, je = 5) => Array.from({ length: Math.ceil(w.length / je) }, (_, i) => w.slice(je * i, je * i + je).join(trenner));

function erzeuge(level: Level, rng: Rng): Draft {
  const z = ziffern(pick(rng, LISTE[level - 1])), [saeulen, leute] = level === 1 ? z.splice(0, 2) : [9, 16], start = (saeulen - 1) / 2, um = coin(rng);
  const zuege: Runde[] = (level === 3 ? z.flatMap((k, i) => (i % 2 ? [] : [[k, z[i + 1]] as Runde])) : z.map((k) => [k, 1] as Runde)).map(([k, e]) => [um ? saeulen - 1 - k : k, e]);
  const roh: SaeulenspielBrett = { art: "saeulenspiel", saeulen, leute, start, ziel: [], einsaetze: level === 3 ? [1, 2] : [1], ...(level === 3 ? { runden: zuege.length } : {}) }, film = bilder(roh, zuege)!, brett = { ...roh, ziel: film.at(-1)! };
  const [k, e] = zuege.at(-1)!, viele = film.at(-2)![k], v = varianz(brett, brett.ziel), spieler = v * leute;
  return knobelAufgabe({
    frage: level === 3 ? `${leute} Leute haben je ${start} €. In jeder Runde spielen alle einer Säule um 1 € oder um 2 €, die Hälfte gewinnt. Erreiche das graue Bild in höchstens ${zuege.length} Runden.`
      : `${leute} Leute haben je ${start} €. Tippst du auf eine Säule, spielen dort alle um 1 €: Die Hälfte gewinnt, die andere Hälfte verliert. Erreiche das graue Bild.`,
    regelzeile: "Eine Säule mit ungerader Anzahl kann nicht spielen. Niemand darf links oder rechts aus dem Bild fallen.",
    brett, regeln: [{ r: "saeulenspiel.bild" }], loesung: { art: "saeulenspiel", zuege }, formeln: true, ablauf: { dauer: 3.8, wann: "geloest" },
    tipps: [
      level === 3 ? "Bei doppeltem Einsatz wächst die Varianz viermal so stark. Vergleiche mit der Varianz im grauen Bild." : "Die Varianz wächst bei jedem Spiel und wird nie wieder kleiner. Vergleiche sie mit der im grauen Bild.",
      `Denke rückwärts: Die Säule, die zuletzt gespielt hat, ist im grauen Bild leer. ${level === 3 ? "Suche eine leere Säule und den passenden Einsatz." : "Links und rechts davon stehen genug Leute."}`,
      `Bei einer Lösung spielen zuletzt ${viele} Leute mit ${k} € um ${e} €.`,
    ],
    weg: [
      { titel: "Was bleibt, was wächst", text: `Jedes Spiel ist fair, der Mittelwert bleibt ${start} €. Die Varianz wächst mit jeder Runde, bis sie ${varianzText(v)} erreicht. Bei der Reihenfolge unten ist sie nacheinander:`, rechnung: zeilen(film.map((bild) => varianzText(varianz(brett, bild))), "; ") },
      { titel: "Rückwärts", text: `Wer zuletzt gespielt hat, steht nicht mehr in seiner Säule. Hier kann das die Säule bei ${k} € sein: Von beiden Seiten ${viele === 2 ? "geht je eine Person" : `gehen je ${viele / 2} Leute`} dorthin zurück. So kommst du Runde für Runde zum Anfang.` },
      { titel: "Reihenfolge", text: "Zum Beispiel spielen nacheinander die Säulen:", rechnung: zeilen(zuege.map(([a, b]) => (level === 3 ? `${a} € um ${b} €` : `${a} €`)), ", ", level === 3 ? 3 : 5) },
    ],
    ueberraschung: [`Im Mittel hat immer noch jeder ${start} €. Faire Spiele ändern nur die Streuung.`, `In jeder Lösung wird genau ${formatNumber(spieler)}-mal um 1 € gespielt, wenn man jede Person einzeln zählt. Das legt die Varianz fest.`,
      "Ein Spiel um 2 € macht die Varianz um so viel größer wie vier Spiele derselben Leute um 1 €."][level - 1],
  });
}
export const umJedenEuro = raetselBlock("knobel-erwartung-gleich", erzeuge);
