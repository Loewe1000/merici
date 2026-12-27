// knobel-wurzel-zwischen: Nächster Halt. Ein Zug auf einem Rundkurs von 1 m, jede Fahrt √k m; die Fehler zweier Versuche lassen sich addieren.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { abweichung, cm, fahrten, haltSatz } from "@schule/luecken/src/content/knobel/form-zug";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

const zahlen = (text: string) => text.trim().split(/\s+/).map(Number);
/** Zahl unter der Wurzel; geprüft: 2 bis 4 Lösungen bis 99 (Stufe 1), 2 bis 5 bis 999 (Stufe 2), die kleinste ab 15 bzw. 102, kein Halt an der Grenze */
const GROB = zahlen(`2 3 5 6 7 8 10 11 12 13 14 18 19 20 22 23 28 30 31 32 33 40 44 45 46 52 53 54 57 59 61 67 70 72 76 77 85 88 89 90 92 94 97 99 101 106 107 108 109 110 111 113 114 115 118 120 122 124 126 127
  128 133 134 135 137 139 143 145 149 153 154 155 157 159 161 163 166 168 170 172 174 175 177 178 183 184 187 190 191 193 195 197 199`);
const GENAU = zahlen(`2 3 5 6 7 8 10 11 14 19 20 21 22 23 27 28 29 31 32 33 35 37 39 40 41 44 45 46 48 50 55 57 60 61 63 65 67 68 69 73 75 76 78 80 82 84 86 87 88 92 93 95 99 101 105 106 108 109 112 115 116 119
  123 127 130 133 134 136 138 139 140 142 146 148 150 151 152 153 154 157 158 159 161 166 167 171 172 174 176 180 184 185 186 188 190 191 192 194 198 200 202 204 205 206 209 211 214 215 219
  220 222 228`);
/** Zahl unter der Wurzel und Brücke in cm: 8 bis 11 Lösungen bis 999, die kleinste ab 40 */
const BRUECKE = `2.20 2.55 2.75 3.60 3.65 3.75 5.45 5.70 5.75 6.20 6.30 6.55 7.30 7.45 7.70 8.50 8.70 8.75 10.50 10.55 10.70 11.20 11.25 11.30 12.45 12.55 12.65 13.30 13.60 13.70 14.30 14.60 14.65 15.20
  15.25 15.40 17.50 17.65 18.20 18.30 18.35 19.50 19.55 19.75 20.60 20.65 20.70 21.35 21.55 21.60 22.20 22.30 23.20 23.40 23.50 24.65 24.75 26.65 26.70 26.75 27.50 27.60 27.70 28.40 28.65
  29.20 29.30 29.45 31.40 31.45 31.75 32.50 32.70 32.75 33.35 33.60 33.75 34.35 34.70 35.30 35.45 35.55 37.20 37.45 37.70 38.40 38.55 39.30 39.50 39.75 40.20 40.40 40.55 41.35 41.55 41.75
  42.30 42.55 43.45 43.55 43.60 44.25 44.35 44.75 45.30 45.40 45.60 46.40 46.45 46.70 47.35 47.65 47.75 48.25 48.60 48.75 50.30 50.40 50.45 51.35 51.65 51.75 52.20 52.25 52.75 53.25 53.45
  53.70 54.30 54.60 54.75 55.30 55.45 55.60 56.30 56.65 56.75 58.25 58.45 58.50 59.40 59.50 59.55 60.20 60.30 60.55`.trim().split(/\s+/).map((e) => e.split(".").map(Number));

interface Schritt { n: number; a: number; b: number }
/** Kette aus Summen: immer die beste Zahl „zu weit“ und die beste „zu kurz“ addieren, bis der Halt passt */
function kette(k: number, erlaubt: number): Schritt[] {
  const out: Schritt[] = [];
  let weit = 0, kurz = 0;
  for (let n = 1; !weit || !kurz; n++) { const d = abweichung(k, n); if (d > 0 && (!weit || d < abweichung(k, weit))) { weit = n; out.push({ n, a: 0, b: 0 }); } if (d < 0 && (!kurz || d > abweichung(k, kurz))) { kurz = n; out.push({ n, a: 0, b: 0 }); } }
  for (;;) { const n = weit + kurz, d = abweichung(k, n); out.push({ n, a: Math.min(weit, kurz), b: Math.max(weit, kurz) }); if (Math.abs(d) <= erlaubt) return out; if (d > 0) weit = n; else kurz = n; }
}
/** erst grob in die Nähe der Brücke, dann in kleinen Schritten: möglichst wenige Schritte */
function plan(k: number, ziel: number, erlaubt: number): { grob: number; fein: number; mal: number } {
  const passt = (n: number) => Math.abs(abweichung(k, n, ziel)) <= erlaubt;
  let beste = { grob: 0, fein: 0, mal: 99 };
  for (let grob = 1; grob <= 20; grob++) for (let fein = 8; fein <= 60; fein++) {
    const g = Math.abs(abweichung(k, grob, ziel)), f = Math.abs(abweichung(k, fein));
    if (g < 1 || g > 10 || f < 0.4 || f >= 4) continue;
    for (let mal = 2; mal <= 5; mal++) if (passt(grob + mal * fein)) { if (mal < beste.mal || (mal === beste.mal && grob + mal * fein < beste.grob + mal * beste.fein)) beste = { grob, fein, mal }; break; }
  }
  return beste;
}
const fehler = (k: number, n: number) => { const d = abweichung(k, n); return `${fahrten(n)}, ${d < 0 ? `es fehlen ${cm(d)} cm` : `${cm(d)} cm zu weit`}`; };

function erzeuge(level: Level, rng: Rng): Draft {
  const [k, ziel] = level === 3 ? pick(rng, BRUECKE) : [pick(rng, level === 1 ? GROB : GENAU), 0], erlaubt = [2, 0.2, 0.5][level - 1], bis = level === 1 ? 99 : 999, zug = { k, ziel, erlaubt }, ort = ziel ? "der Brücke" : "dem Bahnhof";
  const basis = {
    frage: `Der Rundkurs ist 1 m lang, jede Fahrt genau √${k} m. Nach wie vielen Fahrten hält der Zug höchstens ${["2 cm", "0,2 cm", "0,5 cm"][level - 1]} neben ${ort}?`,
    regelzeile: `Er startet am Bahnhof${ziel ? `, die Brücke kommt ${ziel} cm danach` : ""}. Erlaubt sind 1 bis ${bis} Fahrten.`,
    brett: { art: "zahlen" as const, form: "zug" as const, zug, felder: [{ name: "n", titel: "Fahrten", stellen: String(bis).length, von: 1, bis }] },
    regeln: [{ r: "zug.haelt", weiter: true as const }], formeln: true, ablauf: { dauer: 3.6 },
    verlauf: { titel: ziel ? "cm ab Bahnhof" : "Geprüft, in cm", hoechstens: 8, zeile: { m: "zug.zeile" }, erst: "geprueft" as const },
  };
  if (level === 3) {
    const { grob, fein, mal } = plan(k, ziel, erlaubt), n = grob + mal * fein, d = abweichung(k, fein);
    return knobelAufgabe({
      ...basis, loesung: { art: "zahlen", texte: [String(n)] },
      tipps: ["Erst grob, dann fein. Mit wenigen Fahrten kommst du in die Nähe der Brücke. Wie rückst du von dort nur ein kleines Stück weiter?", "Such eine Zahl von Fahrten, nach der der Zug fast wieder am Bahnhof steht. Zählst du sie dazu, verschiebt sich der Halt nur um dieses kleine Stück.", `Fang mit ${fahrten(grob)} an und nimm immer wieder ${fein} dazu.`],
      weg: [
        { titel: "Grob", text: haltSatz(zug, grob) },
        { titel: "Fein", text: `${fein} Fahrten bringen den Zug nur ${cm(d)} cm ${d < 0 ? "zurück" : "vor"}, der Rest sind ganze Runden.` },
        { titel: "Zusammen", text: `Also ${mal}-mal ${fein} Fahrten dazu`, rechnung: [`${grob} + ${mal} · ${fein} = ${n}`] },
        { titel: "Der Halt", text: haltSatz(zug, n) },
      ],
      ueberraschung: "Der Zug kommt an jede Stelle der Strecke so nah heran, wie du willst. Zweimal genau gleich hält er trotzdem nie.",
    });
  }
  const folge = kette(k, erlaubt), ende = folge[folge.length - 1], paar = folge.find((s) => s.a && s.n !== ende.n && [s.a, s.b].every((n) => Math.abs(abweichung(k, n)) < (level === 1 ? 16 : 4)))!, beste = folge.slice(0, -1).slice(-4).map((s) => s.n);
  const satz = (n: number, erst: boolean) => { const d = abweichung(k, n); return `${erst ? "Bei " : "bei "}${erst ? fahrten(n) : n} ${d < 0 ? `fehlen ${cm(d)} cm` : `ist er ${cm(d)} cm zu weit`}`; };
  const breite = level === 1 ? 5 : 12, ab = Math.max(1, ende.n - 1 - Math.floor(rng() * (breite - 2)));
  return knobelAufgabe({
    ...basis, loesung: { art: "zahlen", texte: [String(ende.n)] },
    tipps: ["Merk dir Zahlen, bei denen der Zug schon nah dran ist. Mal fehlt ein Stück, mal ist er ein Stück zu weit.", `Zu weit und zu kurz heben sich auf. ${satz(paar.a, true)}, ${satz(paar.b, false)}. Was passiert bei ${paar.a} + ${paar.b} Fahrten?`, `Eine Lösung liegt zwischen ${ab} und ${ab + breite}.`],
    weg: [
      { titel: "Was zählt", text: `Es zählt nur, was bei n · √${k} nach dem Komma steht. Ganze Runden ändern nichts.` },
      { titel: "Die besten Zahlen", text: "Probiere kleine Zahlen und schreib die besten auf", rechnung: [...new Set([...beste, ende.a, ende.b])].sort((x, y) => x - y).map((n) => fehler(k, n)) },
      { titel: "Fehler addieren", text: "Die Fehler von zwei Zahlen darfst du addieren", rechnung: [`${ende.a} + ${ende.b} = ${ende.n}`] },
      { titel: "Der Halt", text: haltSatz(zug, ende.n) },
    ],
    ...(level === 1 ? { ueberraschung: `Genau am Bahnhof hält der Zug nie wieder, auch nicht nach einer Million Fahrten. √${k} lässt sich nicht als Bruch schreiben.` }
      : { ueberraschungen: [{ text: `Der Bruch {1}/{2} ist fast genau √${k}. Mit Brüchen kommst du beliebig nah heran, aber nie ganz.`, werte: [{ m: "zug.runden" }, { m: "zug.fahrten" }] }] }),
  });
}
export const zug = raetselBlock("knobel-wurzel-zwischen", erzeuge);
