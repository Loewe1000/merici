// knobel-bruchmauer: Die Bruchmauer. Reihen aus Bruchsteinen, jede genau 1 lang, und nirgends zwei Fugen übereinander.
import { bruch, bruchText, knobelAufgabe } from "@schule/luecken/src/content/knobel";
import type { WandBrett, WandStand } from "@schule/luecken/src/content/knobel/art-wand";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { aufzaehlung } from "../knobel-k5-raetsel/suche-c";

/** „Nenner: Reihe / Reihe / Reihe + übrige Steine“, Steine in Teilen des gemeinsamen Nenners; die Reihen sind eine Lösung */
const liste = (text: string) => text.split("|").map((s) => {
  const [nenner, alles] = s.split(":"), [reihen, rest = ""] = alles.split("+"), zahlen = (t: string) => t.trim().split(/\s+/).filter(Boolean).map(Number);
  return { nenner: Number(nenner), reihen: reihen.split("/").map(zahlen), rest: zahlen(rest) };
});
const DREI = liste(`12: 2 2 5 3 / 5 7 / 7 5 | 30: 5 15 10 / 6 15 9 / 15 15 | 10: 2 4 4 / 3 2 5 / 4 4 2 | 12: 2 6 4 / 3 6 3 / 6 6 | 10: 2 2 4 2 / 3 2 5 / 6 4
  | 10: 2 2 6 / 3 5 2 / 5 5 | 9: 2 2 5 / 3 4 2 / 5 4 | 20: 3 4 8 5 / 4 8 8 / 8 12 | 12: 2 3 3 4 / 3 6 3 / 6 6 | 9: 2 2 2 3 / 3 4 2 / 5 4
  | 6: 1 1 3 1 / 3 3 / 4 2 | 10: 2 5 3 / 3 3 4 / 5 5 | 8: 1 2 3 2 / 2 2 4 / 5 3 | 6: 1 1 4 / 3 2 1 / 4 2 | 12: 2 5 5 / 4 4 4 / 5 4 3
  | 6: 1 2 3 / 2 3 1 / 4 2 | 12: 2 5 5 / 3 5 4 / 5 7 | 8: 1 3 4 / 2 3 3 / 3 5 | 20: 3 5 12 / 5 10 5 / 10 10 | 12: 2 3 7 / 3 6 3 / 6 6
  | 12: 2 2 4 4 / 5 7 / 6 4 2 | 20: 3 12 5 / 4 4 12 / 12 4 4 | 8: 1 1 1 5 / 4 2 2 / 5 3 | 10: 2 2 3 3 / 3 3 4 / 5 5 | 8: 1 1 3 3 / 3 5 / 4 4
  | 10: 2 2 3 3 / 5 5 / 6 2 2 | 8: 1 1 3 3 / 3 3 2 / 4 4 | 8: 1 1 4 2 / 3 2 3 / 4 4 | 20: 4 10 6 / 5 10 5 / 10 10 | 8: 1 2 1 4 / 2 4 2 / 5 3
  | 12: 3 6 3 / 4 3 5 / 6 6 | 10: 2 2 4 2 / 3 4 3 / 6 4 | 8: 1 3 2 2 / 3 5 / 5 3 | 12: 2 5 5 / 4 2 6 / 5 5 2 | 24: 3 12 9 / 4 12 8 / 12 12
  | 12: 2 2 3 5 / 5 7 / 8 2 2 | 12: 2 2 3 5 / 3 5 4 / 5 7 | 10: 2 4 4 / 3 4 3 / 4 6 | 9: 2 2 3 2 / 3 3 3 / 5 4`);
const VIER = liste(`30: 5 6 9 10 / 6 15 9 / 9 9 12 / 15 15 | 24: 3 6 6 9 / 6 12 6 / 8 16 / 12 9 3 | 24: 3 4 9 8 / 6 6 12 / 9 9 6 / 15 9 | 8: 1 3 4 / 2 4 2 / 3 4 1 / 5 3
  | 18: 3 6 9 / 4 4 4 6 / 6 8 4 / 10 8 | 20: 4 4 6 6 / 5 10 5 / 6 10 4 / 10 10 | 20: 3 4 8 5 / 5 12 3 / 8 12 / 12 8 | 10: 2 2 6 / 3 4 3 / 5 5 / 6 2 2
  | 30: 5 5 10 10 / 6 15 9 / 9 15 6 / 15 15 | 18: 3 3 6 6 / 4 3 3 8 / 8 10 / 9 9 | 12: 2 2 6 2 / 3 6 3 / 5 3 4 / 6 6 | 12: 2 4 6 / 4 6 2 / 5 2 5 / 8 4
  | 24: 3 6 9 6 / 6 15 3 / 8 6 10 / 15 9 | 24: 3 3 9 9 / 4 10 10 / 9 12 3 / 12 12 | 30: 5 5 15 5 / 6 15 9 / 15 15 / 20 10
  | 24: 3 9 6 6 / 6 8 10 / 9 15 / 15 9 | 24: 3 4 8 9 / 4 4 12 4 / 12 12 / 16 8 | 18: 3 9 6 / 4 6 8 / 6 9 3 / 9 9 | 20: 4 5 5 6 / 5 10 5 / 6 10 4 / 10 10
  | 30: 6 6 9 9 / 9 15 6 / 10 10 10 / 15 15 | 24: 3 6 9 6 / 6 9 9 / 8 16 / 12 9 3 | 36: 8 8 8 12 / 9 9 18 / 12 16 8 / 20 16
  | 12: 2 2 6 2 / 3 4 5 / 6 6 / 8 4 | 12: 2 2 8 / 5 2 5 / 6 4 2 / 8 4 | 20: 3 4 8 5 / 6 8 6 / 8 12 / 12 8 | 36: 6 9 9 12 / 8 12 16 / 9 18 9 / 18 18
  | 12: 2 6 4 / 3 4 5 / 4 6 2 / 6 6 | 20: 3 4 8 5 / 4 12 4 / 8 12 / 12 8 | 18: 4 4 4 6 / 6 8 4 / 9 9 / 10 8 | 8: 1 2 3 2 / 2 5 1 / 4 4 / 5 3
  | 20: 4 4 6 6 / 5 10 5 / 6 6 8 / 10 10 | 30: 5 15 10 / 6 15 9 / 9 9 12 / 15 15 | 20: 3 4 5 8 / 4 12 4 / 5 12 3 / 8 12
  | 24: 3 3 9 9 / 8 16 / 9 12 3 / 12 12 | 30: 5 6 10 9 / 10 20 / 15 10 5 / 20 10 | 30: 5 5 20 / 6 6 9 9 / 9 15 6 / 15 15
  | 12: 2 3 3 4 / 3 4 5 / 4 5 3 / 6 6 | 20: 4 4 8 4 / 5 4 5 6 / 10 10 / 12 8 | 30: 5 6 9 10 / 6 15 9 / 9 15 6 / 15 15 | 20: 3 6 6 5 / 4 8 8 / 6 8 6 / 8 12
  | 30: 5 5 15 5 / 6 5 10 9 / 15 15 / 20 10 | 36: 6 9 9 12 / 8 8 20 / 9 18 9 / 18 18 | 30: 5 10 15 / 6 5 10 9 / 10 15 5 / 20 10
  | 20: 3 5 12 / 4 10 6 / 5 10 5 / 10 10 | 18: 3 3 6 6 / 4 6 8 / 8 10 / 9 6 3`);
const UEBRIG = liste(`10: 2 2 4 2 / 3 4 3 / 5 5 / 6 4 + 4 2 | 30: 6 6 9 9 / 9 15 6 / 10 20 / 15 15 + 20 9 | 18: 4 4 4 6 / 6 8 4 / 9 9 / 10 8 + 9 6
  | 24: 3 3 15 3 / 9 15 / 12 6 6 / 15 9 + 16 6 | 24: 4 8 12 / 8 12 4 / 9 15 / 16 8 + 8 6 4 | 20: 3 3 8 6 / 4 12 4 / 8 12 / 12 8 + 10 8
  | 10: 2 6 2 / 3 2 5 / 4 6 / 6 4 + 4 4 2 | 30: 5 10 15 / 9 9 12 / 10 15 5 / 20 10 + 10 5 | 24: 3 9 12 / 6 15 3 / 9 15 / 15 9 + 9 8
  | 20: 3 4 5 8 / 5 10 5 / 8 12 / 10 10 + 5 3 | 10: 2 3 5 / 3 5 2 / 4 3 3 / 6 4 + 2 2 | 18: 3 9 6 / 4 6 8 / 6 9 3 / 9 9 + 10 3
  | 20: 4 10 6 / 5 10 5 / 6 6 8 / 10 10 + 5 4 | 24: 3 9 12 / 6 15 3 / 9 15 / 15 9 + 16 9 | 24: 3 3 12 6 / 9 15 / 12 9 3 / 15 9 + 15 4
  | 36: 6 9 9 12 / 9 18 9 / 16 20 / 18 18 + 8 8 | 24: 3 6 9 6 / 6 15 3 / 12 12 / 15 9 + 16 15 | 12: 2 4 6 / 4 6 2 / 5 2 5 / 8 4 + 4 2
  | 24: 3 3 15 3 / 9 15 / 12 6 6 / 15 9 + 15 10 | 36: 6 18 12 / 12 18 6 / 16 20 / 18 18 + 12 9 6 | 24: 3 3 9 9 / 4 12 8 / 9 15 / 12 12 + 12 3
  | 10: 2 5 3 / 3 5 2 / 4 6 / 5 5 + 6 3 3 | 30: 5 15 10 / 6 15 9 / 9 9 12 / 15 15 + 10 9 | 10: 2 3 3 2 / 3 4 3 / 4 6 / 6 4 + 6 2
  | 30: 5 20 5 / 6 5 10 9 / 10 20 / 20 10 + 10 9 | 24: 6 9 9 / 8 6 10 / 9 9 6 / 12 12 + 6 4 | 8: 1 1 4 2 / 3 5 / 4 3 1 / 5 3 + 3 1
  | 24: 4 8 12 / 8 12 4 / 9 15 / 16 8 + 10 4 4 | 24: 3 12 9 / 4 12 8 / 9 9 6 / 12 12 + 10 4 | 10: 2 2 6 / 3 4 3 / 5 5 / 6 2 2 + 5 5
  | 12: 2 2 6 2 / 5 2 5 / 6 6 / 8 4 + 4 4 | 20: 3 12 5 / 4 12 4 / 8 12 / 12 8 + 5 4 4 | 20: 3 4 8 5 / 5 12 3 / 8 12 / 12 8 + 10 4
  | 10: 2 3 5 / 3 5 2 / 4 3 3 / 6 4 + 5 5 | 20: 3 3 8 6 / 4 12 4 / 8 12 / 12 8 + 5 4 | 8: 1 3 4 / 2 5 1 / 3 5 / 5 3 + 5 3
  | 24: 4 8 12 / 6 8 10 / 8 12 4 / 16 8 + 4 3 | 30: 5 15 10 / 6 15 9 / 10 20 / 15 15 + 10 10 | 30: 6 6 9 9 / 9 15 6 / 10 20 / 15 15 + 15 5
  | 20: 4 4 6 6 / 6 10 4 / 10 10 / 12 8 + 10 3 | 30: 6 6 9 9 / 9 15 6 / 10 20 / 15 15 + 6 5 | 30: 5 5 15 5 / 6 15 9 / 15 15 / 20 10 + 12 10
  | 30: 5 6 10 9 / 10 15 5 / 15 15 / 20 10 + 10 9 | 20: 3 4 8 5 / 4 12 4 / 8 12 / 12 8 + 8 | 20: 3 4 8 5 / 5 12 3 / 8 12 / 12 8 + 8 4`);
const TEILE: Record<number, string> = { 6: "Sechsteln", 8: "Achteln", 9: "Neunteln", 10: "Zehnteln", 12: "Zwölfteln", 18: "Achtzehnteln", 20: "Zwanzigsteln", 24: "Vierundzwanzigsteln", 30: "Dreißigsteln", 36: "Sechsunddreißigsteln" };

function erzeuge(level: Level, rng: Rng): Draft {
  const { nenner, reihen, rest } = pick(rng, level === 1 ? DREI : level === 2 ? VIER : UEBRIG), alle = [...reihen.flat(), ...rest].sort((a, b) => b - a), stein = (z: number) => bruchText(bruch(z, nenner));
  const brett: WandBrett = { art: "wand", steine: alle.map(stein), reihen: reihen.length, jeReihe: 4, ...(rest.length ? { rest: true as const } : {}) };
  const frei = alle.map((_, i) => i), loesung: WandStand = { art: "wand", faecher: reihen.map((r) => r.map((z) => frei.splice(frei.findIndex((i) => alle[i] === z), 1)[0])) };
  const lange = reihen.reduce((a, b) => (b.length > a.length ? b : a)), fugen = reihen.map((r) => r.slice(0, -1).map((_, i) => r.slice(0, i + 1).reduce((a, b) => a + b, 0)));
  const halbe = nenner % 2 === 0 && alle.includes(nenner / 2);
  return knobelAufgabe({
    frage: `${level === 1 ? "Baue aus allen Steinen drei Reihen" : level === 2 ? "Baue aus allen Steinen vier Reihen" : "Baue vier Reihen"}, jede genau 1 lang. Nirgends dürfen zwei Fugen übereinander liegen.${level === 3 ? " Einige Steine bleiben übrig." : ""}`,
    brett, loesung, formeln: true,
    regeln: [{ r: "wand.laenge" }, { r: "wand.versetzt" }],
    regelzeile: "Eine Fuge ist der Spalt zwischen zwei Steinen. Auch weiter oben oder unten darf keine an derselben Stelle sein.",
    ablauf: { dauer: 1.9 },
    tipps: [
      level === 1 ? "Welche Steine ergeben zusammen genau 1? Fang mit den größten an." : level === 2 ? "Leg zuerst die Steine, die nur zu wenigen anderen passen." : "Zähle alle Steine zusammen. Wie viel ist das mehr als vier Reihen? Genau so viel bleibt übrig.",
      level === 1 ? "Stimmen die Längen, dann vertausche Steine innerhalb einer Reihe." : halbe ? "Nur eine Reihe darf genau in der Mitte eine Fuge haben. Wohin müssen dann die Hälften?" : `Schreib die Fugen in ${TEILE[nenner]} auf. Welche Stelle ist doppelt?`,
      `Bei einer Lösung heißt eine Reihe ${lange.map(stein).join(" + ")}.`,
    ],
    weg: [
      { titel: "Gleicher Nenner", text: `In ${TEILE[nenner]} sind die Steine ${aufzaehlung(alle)} lang. Jede Reihe braucht ${nenner}.` },
      { titel: "Reihen mit der richtigen Länge", text: `Zum Beispiel so${rest.length ? `, übrig ${rest.length === 1 ? "bleibt" : "bleiben"} ${aufzaehlung(rest)}` : ""}:`, rechnung: reihen.map((r) => `${r.join(" + ")} = ${nenner}`) },
      { titel: "Fugen vergleichen", text: `Umdrehen und Vertauschen ändert die Länge nicht, nur die Fugen. In dieser Reihenfolge liegen sie bei ${fugen.map((f) => f.join(", ")).join("; ")} ${TEILE[nenner]}. Keine Stelle kommt zweimal vor.` },
    ],
    ...(level === 2 ? { ueberraschung: "Darum versetzen auch echte Maurer die Steine: Entlang einer geraden Fuge reißt eine Mauer zuerst." }
      : { ueberraschungen: [{ text: "Kein Mörtel nötig: Deine {1} Fugen liegen an {1} verschiedenen Stellen.", werte: [{ m: "wand.fugen" }] }] }),
  });
}

export const bruchmauer = raetselBlock("knobel-bruchmauer", erzeuge);
