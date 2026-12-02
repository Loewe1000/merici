// Selbsttest Beschriftungs-Doppelpunkt. Aufruf: npx tsx src/content/labelcolon.selftest.ts
import { splitLabelColon } from "./labelcolon";

let fails = 0;
const check = (name: string, ok: boolean, info?: unknown) => { if (!ok) { fails++; console.log(`FEHLER ${name}`, info ?? ""); } };

// [Text, Beschriftung, Rechnung] – wird getrennt
const split: [string, string, string][] = [
  ["x = −2: 2 · (4 − (−2)) = 2 · 6 = 12", "x = −2:", "2 · (4 − (−2)) = 2 · 6 = 12"],
  ["Für x = 3: 4 · 3 + 2 = 14", "Für x = 3:", "4 · 3 + 2 = 14"],
  ["Probe: 3 + 4 = 7", "Probe:", "3 + 4 = 7"],
  ["A: 1 · 5 + 2 = 7", "A:", "1 · 5 + 2 = 7"],
  ["Frühling: 2 : 2 = 1", "Frühling:", "2 : 2 = 1"],
  ["Zeile 2: 5 − 3 = 2", "Zeile 2:", "5 − 3 = 2"],
  ["Links: √(9 + 16) = 5", "Links:", "√(9 + 16) = 5"],
  ["Kapital am Jahresende: 1,2 € + 0,3 € = 1,5 €", "Kapital am Jahresende:", "1,2 € + 0,3 € = 1,5 €"],
  ["a = −1,5, b = 2: −1,5 − (2) = −3,5", "a = −1,5, b = 2:", "−1,5 − (2) = −3,5"],
  ["r = −2: (x + 2) · 3", "r = −2:", "(x + 2) · 3"],
  ["Quersumme von 24: 2 + 4 = 6", "Quersumme von 24:", "2 + 4 = 6"],
  ["Wie viele Zahlen sind es? Von 3 bis 8: 8 − 3 + 1 = 6 Zahlen.", "Wie viele Zahlen sind es? Von 3 bis 8:", "8 − 3 + 1 = 6 Zahlen."],
  ["Zeile 1: x + 2 = 5", "Zeile 1:", "x + 2 = 5"],
];
for (const [text, label, rest] of split) {
  const got = splitLabelColon(text);
  check(`trennt: ${text}`, got?.label === label && got.rest === rest, got);
}

// mit Lücken: Rechnung geht hinter dem Textstück weiter
const gap = splitLabelColon("y = 3: ", "4 · □ + 2 = □");
check("Lücken: y = 3:", gap?.label === "y = 3:" && gap.rest === "", gap);
const gap2 = splitLabelColon("Linke Seite: 3 · 2 + 1 = ", "□");
check("Lücken: Linke Seite", gap2?.label === "Linke Seite:" && gap2.rest.trim() === "3 · 2 + 1 =", gap2);

// bleibt unverändert
const keep: string[] = [
  "3 : 4 = 0,75",
  "Teile 12 : 4 und rechne weiter",
  "Um 12:30 Uhr gibt es 3 + 4 Gäste",
  "Verhältnis 3:4 und 5 + 1",
  "Tipp: Rechne zuerst die Klammer aus: 3 · (4 + 2)",
  "Tipp: Rechne zuerst 3 · 4",
  "Achtung: Punkt vor Strich",
  "z. B.: 3 + 4 = 7",
  "Zähler: 3",
  "Ganzes: 5",
  "Zuordnen: 1/2 → 50 %",
  "durch 3: ja",
  "p = 2,5: Abstand 2,5, Radius 2 → nein",
  "x = −4: 2-fache Nullstelle",
  "N ≤ x < 5: 12 %",
  "Insel 1: 3 Bananen, 2-mal gewürfelt → 5",
  "Wenn du rechnest, gilt (Hinweis: 3 + 4) hier",
  "Bruch = 1/2",
  "Ergebnis: der Wert ist 7",
  "**Einer:** 5 − 3 = 2",
];
for (const text of keep) check(`bleibt: ${text}`, splitLabelColon(text) === null, splitLabelColon(text));
check("bleibt (Lücke allein): Ergebnis: □", splitLabelColon("Ergebnis: ", "□") === null);

if (fails) { console.log(`${fails} Fehler`); process.exit(1); }
console.log("labelcolon: alles in Ordnung");
