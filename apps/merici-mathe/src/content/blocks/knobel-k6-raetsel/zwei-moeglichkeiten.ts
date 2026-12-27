// knobel-zwei-moeglichkeiten: ein Dreieck zerschneiden, bis nur noch gleichschenklige Dreiecke da sind.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { dreiecksteile, type Dreiecksschnitt, type DreieckBrett } from "@schule/luecken/src/content/knobel/art-dreieck";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";
import { reihe } from "../knobel-k5-raetsel/suche";

/** „Winkel : Schnitte“, jeder Schnitt als Nummer des Teils, Ecke, Grad (siehe art-dreieck); + am Ende: mehrere Lösungen */
export const DREIECKE: Record<Level, string> = {
  1: `31,56,93:0,2,31 32,37,111:0,2,74 25,50,105:0,2,25 37,69,74:0,1,32 19,38,123:0,2,19 21,69,90:0,2,21 31,62,87:0,2,31 17,34,129:0,2,17 33,57,90:0,2,33
    21,63,96:0,1,42 38,66,76:0,1,28 22,66,92:0,1,44 24,48,108:0,2,24 43,47,90:0,2,43 24,39,117:0,2,78 21,42,117:0,2,21 29,58,93:0,2,29 35,40,105:0,2,35
    41,57,82:0,1,16 30,60,90:0,2,30 23,67,90:0,2,23 33,48,99:0,2,33 26,52,102:0,2,26 20,40,120:0,2,20+ 37,53,90:0,2,37 16,48,116:0,1,32 40,60,80:0,1,20
    40,50,90:0,2,40 22,44,114:0,2,22 39,63,78:0,1,24 25,65,90:0,2,25 32,64,84:0,2,32 18,36,126:0,2,18 28,62,90:0,2,28 23,46,111:0,2,23 27,72,81:0,2,27
    28,68,84:0,2,28 18,72,90:0,2,18 28,38,114:0,2,76 16,41,123:0,2,82`,
  2: `36,63,81:0,1,27;0,1,54+ 28,34,118:0,2,28;1,0,56+ 28,59,93:0,1,31;0,1,62 19,45,116:0,2,71;0,2,71 33,45,102:0,2,57;0,2,57 38,64,78:0,1,26;0,1,52
    25,30,125:0,2,50;0,2,80 24,52,104:0,2,78;1,1,76 24,63,93:0,2,39;0,2,39 44,51,85:0,2,34;0,2,34+ 25,40,115:0,2,25;1,0,50+ 48,60,72:0,1,36;1,1,84
    41,66,73:0,2,16;0,2,82 34,45,101:0,2,56;0,2,56 30,35,115:0,2,75;1,1,35 24,42,114:0,2,24;1,0,48+ 19,66,95:0,2,19;1,2,28+ 48,56,76:0,2,48;1,1,68
    16,58,106:0,2,16;1,0,32+ 48,54,78:0,2,24;0,2,24 48,58,74:0,2,16;0,1,32 39,68,73:0,2,39;1,1,44 40,45,95:0,2,50;0,2,50 22,34,124:0,2,22;1,0,68+
    51,56,73:0,2,17;0,1,34 17,44,119:0,2,17;1,0,34+ 16,37,127:0,2,16;1,0,74+ 47,57,76:0,0,19;0,1,38 45,65,70:0,1,20;0,2,20+ 48,64,68:0,2,16;0,1,32
    42,45,93:0,2,48;0,2,48 22,56,102:0,1,34;0,1,68 38,48,94:0,2,28;0,2,76 23,42,115:0,2,46;0,2,88 38,57,85:0,2,19;0,2,19+ 17,78,85:0,2,17;1,2,44+
    46,65,69:0,1,42;1,1,88 32,42,106:0,2,37;0,2,37+ 45,64,71:0,1,19;0,2,19+ 28,31,121:0,2,28;1,0,62+`,
  3: `29,38,113:0,2,61;0,2,61;1,1,38 39,55,86:0,2,51;0,2,51;1,1,55+ 40,49,91:0,2,50;0,2,50;1,1,49 33,39,108:0,2,57;0,2,57;1,1,39
    43,46,91:0,2,47;0,2,47;1,1,46+ 31,73,76:0,2,59;0,2,59;1,1,73+ 39,69,72:0,2,51;0,2,51;1,1,69+ 29,74,77:0,2,61;0,2,61;1,1,74+
    31,66,83:0,2,59;0,2,59;1,1,66+ 30,61,89:0,2,60;0,2,60;1,1,61+ 44,60,76:0,2,46;0,2,46;1,1,60+ 34,65,81:0,2,56;0,2,56;1,1,65+
    30,33,117:0,2,60;0,2,60;1,1,33 32,53,95:0,2,58;0,2,58;1,1,53+ 32,63,85:0,2,58;0,2,58;1,1,63+ 35,60,85:0,2,55;0,2,55;1,1,60+
    37,59,84:0,2,53;0,2,53;1,1,59+ 42,67,71:0,2,48;0,2,48;1,1,67+ 31,44,105:0,2,59;0,2,59;1,1,44 35,64,81:0,2,55;0,2,55;1,1,64+
    30,69,81:0,2,60;0,2,60;1,1,69+ 40,44,96:0,2,50;0,2,50;1,1,44 41,62,77:0,2,49;0,2,49;1,1,62+ 34,47,99:0,2,56;0,2,56;1,1,47
    31,40,109:0,2,59;0,2,59;1,1,40 41,63,76:0,2,49;0,2,49;1,1,63+ 42,65,73:0,2,48;0,2,48;1,1,65+ 29,54,97:0,2,61;0,2,61;1,1,54
    39,60,81:0,2,51;0,2,51;1,1,60+ 34,52,94:0,2,56;0,2,56;1,1,52+ 37,58,85:0,2,53;0,2,53;1,1,58+ 50,56,74:0,2,40;0,2,40;1,1,56+
    52,62,66:0,2,38;0,2,38;1,1,62+ 51,58,71:0,2,39;0,2,39;1,1,58+ 48,57,75:0,2,42;0,2,42;1,1,57+ 41,58,81:0,2,49;0,2,49;1,1,58+
    36,59,85:0,2,54;0,2,54;1,1,59+ 36,62,82:0,2,54;0,2,54;1,1,62+ 38,65,77:0,2,52;0,2,52;1,1,65+ 29,36,115:0,2,61;0,2,61;1,1,36`,
};
const winkel = (w: readonly number[]) => reihe(w.map((x) => `${x}°`));

function erzeuge(level: Level, rng: Rng): Draft {
  const [ecken, text] = pick(rng, DREIECKE[level].split(/\s+/)).split(":"), mehrere = text.endsWith("+"), w = ecken.split(",").map(Number) as DreieckBrett["winkel"];
  const roh = text.replace("+", "").split(";").map((s) => s.split(",").map(Number) as Dreiecksschnitt);
  // Spiegeln: A und B tauschen die Plätze; dabei wechseln in jedem Teil die Rollen der Ecken, darum die Schnitte über die Winkel neu suchen
  const um = coin(rng), brett: DreieckBrett = { art: "dreieck", winkel: um ? [w[1], w[0], w[2]] : w, hoechstens: roh.length }, schnitte = um ? gespiegelt(brett, w, roh) : roh;
  const stationen = schnitte.map((_, i) => dreiecksteile(brett, schnitte.slice(0, i))!), nach = (i: number) => { const t = dreiecksteile(brett, schnitte.slice(0, i + 1))!; return [t[schnitte[i][0]].winkel, t.at(-1)!.winkel]; };
  const geteilt = (i: number) => stationen[i][schnitte[i][0]].winkel[schnitte[i][1]], n = schnitte.length, bei = mehrere ? "Bei einer Lösung" : "", halb = (i: number) => `${schnitte[i][2]}° und ${geteilt(i) - schnitte[i][2]}°`;
  return knobelAufgabe({
    frage: n === 1 ? "Zerschneide das Dreieck mit einem geraden Schnitt in zwei gleichschenklige Dreiecke." : `Zerschneide das Dreieck mit höchstens ${n === 2 ? "zwei" : "drei"} Schnitten in lauter gleichschenklige Dreiecke.`,
    regelzeile: "Jeder Schnitt geht von einer Ecke zur Seite gegenüber. Tippe zuerst den Winkel an, den er teilt.",
    brett, regeln: [{ r: "dreieck.gleichschenklig" }], loesung: { art: "dreieck", schnitte }, formeln: true, ablauf: { dauer: 1.2 + 0.5 * n },
    tipps: level === 1 ? [
      "Gleichschenklig heißt: Zwei Winkel sind gleich groß.", "Hole einen Winkel des Dreiecks an eine andere Ecke.",
      `${mehrere ? "Bei einer Lösung schneidest du" : "Schneide"} von der Ecke mit ${geteilt(0)}° aus.`,
    ] : level === 2 ? [
      "Ein Teil darf nach dem ersten Schnitt noch schief sein.", "Schneide zuerst ein gleichschenkliges Dreieck ab. Dann sieh dir den Rest an.",
      `${bei ? `${bei} beginnt der` : "Der"} erste Schnitt${bei ? "" : " beginnt"} an der Ecke mit ${geteilt(0)}°.`,
    ] : [
      "Welche Dreiecke lassen sich immer in zwei gleichschenklige zerschneiden?", "Rechtwinklige Dreiecke sind leicht. Mach dir zuerst zwei davon.",
      `Bei einer Lösung schneidest du von ${geteilt(0)}° aus senkrecht zur Gegenseite.`,
    ],
    weg: [
      ...schnitte.map((_, i) => {
        const [a, b] = nach(i), schenkel = (x: readonly number[]) => new Set(x).size < 3, recht = level === 3 && i === 0, [d, e] = [a[2], b[1]];
        return {
          titel: n === 1 ? "Schnitt" : `Schnitt ${i + 1}`,
          text: `Er teilt ${geteilt(i)}° in ${halb(i)}. ${recht ? "So steht er senkrecht auf der Gegenseite, und es entstehen zwei rechtwinklige Dreiecke." : `Die Teile haben ${winkel(a)} sowie ${winkel(b)}.${schenkel(a) && schenkel(b) ? " Beide sind gleichschenklig." : schenkel(a) || schenkel(b) ? " Eines davon ist schon gleichschenklig." : ""}`}`,
          ...(i === 0 ? { rechnung: [`180° − ${a[0]}° − ${a[1]}° = ${d}°`, `180° − ${b[0]}° − ${b[2]}° = ${e}°`] } : {}),
        };
      }),
      { titel: "Warum das klappt", text: level === 3 ? "In einem rechtwinkligen Dreieck holt man die beiden spitzen Winkel an die Ecke mit 90°. Schon sind beide Teile gleichschenklig." : "Man trägt einen Winkel, den es schon gibt, an einer anderen Ecke noch einmal ab. Dann ist ein Teil gleichschenklig, und man prüft den Rest." },
    ],
    ueberraschung: level === 3 ? "Mit drei Schnitten geht das bei jedem Dreieck, das es gibt." : "Das klappt nicht bei jedem Dreieck. Deins gehört dazu.",
  });
}
/** dieselben Schnitte im gespiegelten Dreieck: Ecken 0 und 1 des ganzen Dreiecks sind vertauscht, jedes Teil hat seine Ecken in neuer Reihenfolge */
function gespiegelt(brett: DreieckBrett, w: DreieckBrett["winkel"], roh: readonly Dreiecksschnitt[]): Dreiecksschnitt[] {
  // je altes Teil: Nummer im neuen Bild und wo seine Ecken liegen
  let bilder: { teil: number; ecke: [number, number, number] }[] = [{ teil: 0, ecke: [1, 0, 2] }];
  const neu: Dreiecksschnitt[] = [];
  for (const [t, k, grad] of roh) {
    const bild = bilder[t], ganz = dreiecksteile({ ...brett, winkel: w }, roh.slice(0, neu.length))![t].winkel[k];
    // im Spiegelbild läuft es andersherum: der erste Teil des alten Schnitts ist der zweite des neuen
    neu.push([bild.teil, bild.ecke[k], ganz - grad]);
    const letzte = neu.length;
    // altes Teil t = [P, Q, D] liegt im neuen Bild als [P, D, R'], das angehängte [P, D, R] als [P, Q', D]
    bilder = [...bilder.map((b, i) => (i === t ? { teil: letzte, ecke: [0, 2, 1] as [number, number, number] } : b)), { teil: bild.teil, ecke: [0, 2, 1] }];
  }
  return neu;
}

export const zweiMoeglichkeiten = raetselBlock("knobel-zwei-moeglichkeiten", erzeuge);
