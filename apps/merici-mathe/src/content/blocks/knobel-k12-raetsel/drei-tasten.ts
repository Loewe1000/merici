// knobel-qint-stamm: Drei Tasten. Aus einer Funktion wird mit Ableiten, Stammfunktion ohne Konstante und „mal x“ eine andere. Kein Knopf nimmt mit einer Zahl mal,
// der neue Faktor entsteht allein daraus, in welcher Höhe man hinauf und hinunter geht. Gespeichert sind Start, Ziel und kürzeste Zahl der Tipper
// („Hochzahl:Faktor“, Summanden mit Komma); alle Wege dazu werden beim Erzeugen gesucht. Start und Ziel dürfen mit derselben Zahl malgenommen werden.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { druecke, funktionTex, gleicheFunktion, type Summand, TASTEN, type TastenBrett, tastenLauf } from "@schule/luecken/src/content/knobel/art-tasten";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

const EINER = eintraege(`1:1>1:4>4 2:1>3:5>5 5:3>6:10>5 4:5>5:3>5 3:4>6:5>5 1:1>1:3>4 1:2>2:9>5 3:5>6:7>5 4:1>4:12>4 4:5>5:16>5 4:5>5:12>5 1:1>3:2>4 4:1>4:16>4 1:3>5:1>4
  3:1>1:12>4 3:1>4:12>5 3:1>3:6>4 0:2>4:1>4 5:1>6:25>5 4:3>6:2>4 2:3>5:5>5 3:4>6:3>5 4:1>5:3>5 1:3>4:2>5 4:1>5:20>5 3:5>6:6>5 4:1>5:25>5 5:3>6:28>5
  4:5>6:4>4 3:2>5:3>4 3:1>5:4>4 4:5>5:7>5 2:3>3:5>5 2:4>6:1>4 5:1>6:30>5 1:2>4:3>5 2:3>5:4>5 3:4>4:25>5 2:1>2:9>4 1:1>0:4>5 2:2>4:1>4 3:4>4:15>5
  3:1>4:9>5 0:1>1:3>5 3:2>4:1>5 2:3>3:20>5 5:1>5:25>4 2:1>3:9>5 4:1>5:7>5 1:1>2:4>5 2:4>4:3>4 2:1>1:12>5 2:4>5:5>5 4:1>4:25>4 2:3>4:2>4 1:3>3:4>4
  5:1>5:7>4 3:1>1:18>4 0:2>2:3>4 2:4>4:5>4`);
const WEG = eintraege(`0:3,3:1>3:5>6 1:3,2:1>0:12>6 0:2,3:1>4:4>5 0:1,2:1>1:8>5 2:3,3:1>2:3>5 0:3,3:2>3:8>4 0:2,2:1>2:6>4 1:1,2:3>0:24>6 0:1,4:3>4:18>6 2:2,3:1>2:3>5
  1:1,2:2>1:12>5 0:1,3:1>2:18>5 0:2,2:3>3:9>5 0:3,3:1>2:18>5 1:2,4:3>4:15>6 0:2,2:1>2:18>6 0:1,1:3>3:1>4 1:5,3:2>3:16>6 0:3,2:1>1:12>5 0:5,3:2>3:16>6
  1:5,2:2>0:16>6 0:1,2:2>2:16>6 1:1,2:2>0:16>6 0:2,1:3>3:4>6 1:1,3:2>2:24>5 2:3,3:2>1:12>4 0:1,2:3>1:24>5 0:5,4:3>4:18>6 1:1,3:2>3:16>6 1:3,3:2>2:24>5
  0:2,4:1>5:5>5 3:1,4:1>2:12>6 0:3,2:1>2:8>6 3:2,4:1>2:12>6 1:5,2:3>2:3>4 0:5,3:2>3:24>4 1:2,3:1>3:8>6 0:5,3:2>3:10>6 1:1,2:3>4:2>6 2:1,3:1>1:24>6
  0:5,2:2>2:6>4 0:5,2:3>3:4>5 0:4,1:2>3:1>4 1:2,4:1>4:16>6 0:2,2:4>4:3>6 0:3,2:2>2:12>4 0:2,3:1>3:8>6 0:3,2:2>2:6>4 1:2,3:3>3:12>6 0:1,4:1>4:20>4
  1:5,2:1>2:1>4 0:2,3:3>3:12>4 0:2,2:3>3:4>5 0:1,4:1>5:5>5 0:2,1:3>4:1>5 0:5,3:2>4:8>5 0:2,4:1>4:5>4 0:1,3:3>3:12>4 0:1,3:2>3:24>4 0:1,4:3>5:15>5`);
const MEHRERE = eintraege(`0:3,1:1,2:1>1:9,2:8,3:15>7 1:1,2:1>1:3,2:16>8 0:2,3:4>2:16,5:35>8 0:1,1:1,3:1>1:8,3:24>8 1:3,2:1>1:12,2:10>8 2:3,3:1>3:9,4:8>7 0:1,2:1,3:2>3:9,4:32>7
  0:1,1:2,2:2>1:18,2:32>8 0:2,1:1,3:1>1:12,3:30>8 0:2,2:1,3:1>2:3,3:8>6 0:2,2:1,3:1>2:4,3:5>6 0:1,2:2,3:1>1:3,3:30,4:24>7 0:1,2:3,3:1>2:24,3:15>6
  1:1,2:3,3:1>2:27,3:16>8 0:3,2:1>1:9,3:15>7 1:2,2:2,3:1>3:6,4:4>7 2:3,3:1>2:27,3:32>8 1:1,2:1,3:3>2:3,3:24>6 0:1,1:1,2:3>3:6,4:40>8
  0:1,1:2,3:1>1:16,3:24>8 0:1,1:1,2:1>1:12,2:20>8 0:1,1:1,3:2>3:6,5:15>8 0:1,1:1,2:3>2:6,3:6,4:20>6 0:2,1:1>1:6,2:8>7 1:1,2:1>1:12,2:40>8
  0:2,1:1,3:1>1:9,3:25>8 0:2,2:1,3:1>2:8,3:15>6 0:2,1:2,3:2>2:12,3:12,5:15>6 2:2,3:1>2:6,3:8>6 0:2,2:1,3:2>2:4,3:10>6 0:2,1:2,2:1>1:6,2:16>8
  0:1,2:3,3:1>2:27,3:16>6 0:1,1:2,2:2>0:6,1:32>7 0:2,2:1,3:2>2:4,3:20>8 1:2,2:1,3:2>2:4,3:20>8 0:2,2:1,3:2>2:10,3:36>8 1:2,2:2,3:1>3:6,4:8>7
  0:1,2:2,3:1>2:6,3:16>8 0:1,1:1,2:3>1:4,2:27>6 0:1,2:2>2:18,4:25>8 0:2,1:2,2:1>2:8,3:9>7 1:1,2:3,3:1>2:27,3:32>8 0:2,1:2,2:1>1:6,2:16,3:15>7
  1:2,2:2,3:1>2:18,3:32>8 1:3,2:1,3:1>2:8,3:15>8 0:1,1:3,2:1>1:36,2:40>8 0:2,2:2,3:1>2:40,3:30>8 0:1,1:2,3:1>1:6,3:15>6 0:1,1:2,3:1>1:6,3:5>6
  0:1,2:1,3:2>3:3,4:16>7 1:1,2:2,3:1>1:3,2:16,3:15>6 0:1,1:2,2:1>1:6,2:8>6 1:2,2:1>2:16,3:15>7 0:4,2:2>3:24,5:5>7 0:2,2:2>3:12,5:5>7 1:1,2:2>0:3,1:32>7
  1:3,2:1,3:1>1:9,2:8,3:15>6 0:1,1:3,3:1>1:12,3:16>6 1:1,2:1,3:2>3:3,4:8>7 0:4,2:2>3:24,5:15>7`);
const funktion = (text: string, mal: number): Summand[] => text.split(",").map((s) => { const [h, z] = s.split(":").map(Number); return [h, z * mal, 1]; });
const groesste = (f: readonly Summand[]) => Math.max(...f.map(([, z]) => z)), oben = (f: readonly Summand[]) => f[f.length - 1][0];

/** alle Wege mit höchstens so vielen Tippern */
export function wege(start: readonly Summand[], ziel: readonly Summand[], hoechstens: number): number[][] {
  const out: number[][] = [], w: number[] = [];
  const weiter = (f: readonly Summand[]) => {
    if (w.length && gleicheFunktion(f, ziel)) { out.push([...w]); return; }
    const rest = hoechstens - w.length;
    if (!rest || f.length < ziel.length || Math.abs(oben(f) - oben(ziel)) > rest) return;
    for (const k of [0, 1, 2]) { w.push(k); weiter(druecke(f, k)); w.pop(); }
  };
  weiter(start);
  return out;
}
const tex = (k: number) => `$${TASTEN[k].tex}$`, folge = (w: readonly number[]) => w.map(tex).join(", dann ");

function erzeuge(level: Level, rng: Rng): Draft {
  const [von, nach, tipper] = pick(rng, level === 1 ? EINER : level === 2 ? WEG : MEHRERE).split(">");
  const mal = pick(rng, [1, 2, 3, 4].filter((m) => m === 1 || (groesste(funktion(nach, m)) <= [30, 24, 40][level - 1] && groesste(funktion(von, m)) <= 6)));
  const start = funktion(von, mal), ziel = funktion(nach, mal), hoechstens = Number(tipper), brett: TastenBrett = { art: "tasten", start, ziel, hoechstens };
  const loesungen = wege(start, ziel, hoechstens), eigen = pick(rng, loesungen), stand = (w: number[]) => ({ art: "tasten" as const, schritte: w }), lauf = tastenLauf(start, eigen), weniger = start.length - ziel.length;
  const vorn = level === 3 ? 3 : 2, drei = tippDrei(loesungen, eigen, stand, (w) => `Jede Lösung beginnt mit ${folge(w.slice(0, vorn))}.`, (w) => `Eine Lösung beginnt mit ${folge(w.slice(0, vorn))}.`);
  return knobelAufgabe({
    frage: `Verwandle $${funktionTex(start)}$ in $${funktionTex(ziel)}$. Du hast höchstens ${hoechstens} Schritte.`,
    regelzeile: "Die Stammfunktion kommt immer ohne Konstante.",
    brett, regeln: [{ r: "tasten.ziel" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: Math.min(4, (6 + 5 * hoechstens) / 10) },
    tipps: [
      level === 1 ? `Tippe erst ${tex(2)}, dann ${tex(0)}. Fang neu an und tippe erst ${tex(1)}, dann ${tex(0)}. Was ist anders?`
        : level === 2 ? "Ein Summand muss verschwinden. Mit welcher Taste geht das, und bei welchem Summanden zuerst?"
          : `${weniger ? "Ein Summand muss verschwinden. " : ""}Die Summanden brauchen am Ende verschiedene Faktoren. Welche Taste behandelt sie verschieden, welche gleich?`,
      level === 1 ? "Ableiten bringt die Hochzahl als Faktor nach vorn, die Stammfunktion teilt durch die neue Hochzahl. In welcher Höhe entsteht also welcher Faktor?"
        : level === 2 ? "Ein konstanter Summand überlebt das Ableiten nicht. Danach musst du wieder hinauf, ohne den Rest zu verderben."
          : `Schreib zu jedem Summanden auf, welcher Faktor beim Hinauf und beim Hinunter entsteht. Erst ${tex(1)}, dann ${tex(0)} hebt sich auf, erst ${tex(2)}, dann ${tex(0)} nicht.`,
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Hinauf und hinunter", text: `Nach oben führen zwei Tasten. ${tex(2)} lässt den Faktor stehen, ${tex(1)} teilt durch die neue Hochzahl. Nach unten führt nur ${tex(0)}, dabei kommt die Hochzahl als Faktor dazu.` },
      ...(weniger ? [{ titel: "Verschwinden", text: "Ein Summand verschwindet, wenn man ihn als Konstante ableitet." }] : []),
      { titel: "Schritt für Schritt", text: "Über dem Pfeil steht die Taste.", rechnung: eigen.map((k, i) => `$${funktionTex(lauf[i])} \\;\\xrightarrow{\\;${TASTEN[k].tex}\\;}\\; ${funktionTex(lauf[i + 1])}$`) },
    ],
    ueberraschung: level === 1 ? "Keine Taste nimmt mit einer Zahl mal. Der neue Faktor entsteht allein aus Hochzahlen."
      : level === 2 ? "Ableiten vergisst die Konstante, und keine Stammfunktion holt sie zurück. Genau das steckt hinter dem $+\\,c$."
        : `Für jede Funktion $f$ gilt: Erst ${tex(2)}, dann ${tex(0)} ergibt immer genau $f$ mehr als erst ${tex(0)}, dann ${tex(2)}. Das ist die Produktregel.`,
  });
}
export const dreiTasten = raetselBlock("knobel-qint-stamm", erzeuge);
