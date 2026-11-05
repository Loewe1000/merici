// Beispiele für das Anteilmodell (t: "share") – Entwickler-Vorschau (#/dev, Abschnitt „Anteilmodell“) und Selbsttest.
// Eigene Aufgaben nach den Funden aus der Darstellungs-Runde (Paket C). Reine Daten.
import type { Content, FracInline, NumberGap, SelectGap, Step } from "@app/src/content";
import type { SampleSpec } from "./devSamples";

const num = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => ({ gap: "number", answer, ...extra });
const sel = (options: string[], answer: number): SelectGap => ({ gap: "select", options, answer });
const frac = (...v: (number | NumberGap)[]): FracInline => (v.length === 3 ? { frac: { whole: v[0], num: v[1], den: v[2] } } : { frac: { num: v[0], den: v[1] } });
const step = (instruction: string, content: Content[], hint: string, explanation: string, extra: Partial<Step> = {}): Step => ({ instruction, content, hint, explanation, ...extra });

// Farben je Stoff in allen Mischungen gleich: Wasser blau, Sirup lila, Saft gelb.
// Mischung 1 : 5 – Stufe 1: Balken ohne Teilung (Teilzahl nicht ablesbar), Lösungsweg mit geteiltem Balken
const MIX_PARTS: SampleSpec = {
  name: "Anteilmodell: Mischung 1 : 5 (Balken)",
  intro: [{ t: "text", parts: ["Holunderschorle wird aus Holundersirup und Wasser im Verhältnis 1\u00a0:\u00a05 gemischt."] }],
  steps: [step(
    "Wie viele gleich große Teile hat die Mischung insgesamt?",
    [
      { t: "share", shape: "bar", wholes: [{ segs: [{ n: 1, color: "purple", label: "Sirup" }, { n: 5, color: "blue", label: "Wasser" }] }] },
      { t: "text", parts: ["Die Mischung hat ", num(6), " gleich große Teile."] },
      { t: "text", parts: ["Der Sirup ist ", frac(num(1), num(6)), " der Mischung."] },
    ],
    "Zähle Sirup und Wasser zusammen.",
    "1 + 5 = 6 Teile; Sirup 1/6, Wasser 5/6.",
    {
      worked: [
        { title: "Teile zählen", text: "Ein Teil Sirup und fünf Teile Wasser.", calc: ["1 + 5 = 6"], show: [{ t: "share", shape: "bar", wholes: [{ parts: 6, segs: [{ n: 1, color: "purple", text: "1/6", label: "Sirup" }, { n: 5, color: "blue", text: "5/6", label: "Wasser" }] }] }] },
        { title: "Anteil", text: "Der Sirup ist ein Teil von sechs.", calc: ["1/6"] },
      ],
    },
  )],
};

// Mischung 9 l im Verhältnis 2 : 1 – Gesamtmenge als Klammer; Teilstriche und Liter erst im Lösungsweg
const MIX_AMOUNT: SampleSpec = {
  name: "Anteilmodell: 9 l Farbe im Verhältnis 2 : 1",
  intro: [{ t: "text", parts: ["Tim möchte 9\u00a0l grüne Farbe aus Gelb und Blau im Verhältnis 2\u00a0:\u00a01 mischen."] }],
  steps: [step(
    "Wie viel Liter Blau braucht er?",
    [
      { t: "share", shape: "bar", wholes: [{ segs: [{ n: 2, color: "yellow", label: "Gelb" }, { n: 1, color: "blue", label: "Blau" }], braces: [{ label: "9 l" }] }] },
      { t: "text", parts: ["Blau: ", num(3, { unit: "l" })] },
    ],
    "2 Teile Gelb und 1 Teil Blau: Wie viele Teile sind es zusammen?",
    "9 l : 3 = 3 l pro Teil, Blau ist 1 Teil.",
    {
      worked: [
        // jedes der drei Teile trägt „3 l“ (ein Teil = 3 l), darunter Gelb 2 Teile = 6 l und Blau 1 Teil = 3 l
        { title: "Ein Teil", text: "2\u00a0+\u00a01 = 3\u00a0Teile; 9\u00a0l verteilen sich auf 3\u00a0gleiche Teile.", calc: ["9 l : 3 = 3 l"], show: [{ t: "share", shape: "bar", wholes: [{ parts: 3, segs: [{ n: 2, color: "yellow", unitText: "3 l", label: "Gelb" }, { n: 1, color: "blue", unitText: "3 l", label: "Blau" }], braces: [{ label: "9 l" }, { from: 0, to: 2, label: "6 l", side: "bottom" }, { from: 2, to: 3, label: "3 l", side: "bottom" }] }] }] },
      ],
    },
  )],
};

// Verhältnis ablesen: das Bild trägt die Information (Text verrät sie nicht), Teilung erst im Lösungsweg
const MIX_RATIO: SampleSpec = {
  name: "Anteilmodell: Apfelschorle (Verhältnis ablesen)",
  intro: [{ t: "text", parts: ["Apfelschorle wird nach diesem Rezept gemischt."] }],
  steps: [step(
    "Gib das Mischungsverhältnis an.",
    [
      { t: "share", shape: "bar", wholes: [{ segs: [{ n: 1, color: "yellow", label: "Apfelsaft" }, { n: 2, color: "blue", label: "Wasser" }] }] },
      { t: "text", parts: ["Apfelsaft : Wasser = ", num(1), "\u00a0:\u00a0", num(2)] },
    ],
    "Wie oft passt das Apfelsaft-Stück in das Wasser-Stück?",
    "Das Wasser ist doppelt so lang: 1\u00a0:\u00a02.",
    {
      worked: [
        // das Wasser-Stück in zwei Apfelsaft-Längen geteilt: jedes Teil trägt „1“, die Klammer zählt sie
        { title: "Abtragen", text: "Das Apfelsaft-Stück passt genau zweimal in das Wasser-Stück: 1\u00a0Teil Apfelsaft, 2\u00a0Teile Wasser.", calc: ["1 : 2"], show: [{ t: "share", shape: "bar", wholes: [{ parts: 3, segs: [{ n: 1, color: "yellow", unitText: "1", label: "Apfelsaft" }, { n: 2, color: "blue", unitText: "1", label: "Wasser" }], braces: [{ from: 1, to: 3, label: "2 Teile", side: "bottom" }] }] }] },
      ],
    },
  )],
};

// Brüche vergleichen: Lernziel ist das Vergleichen über den gleichen Nenner. Gleich lange, gefüllte Balken würden den
// größten Bruch verraten – sie stehen deshalb erst im Lösungsweg (Kontrolle am Bild), die Aufgabe zeigt nur die Brüche.
const COMPARE: SampleSpec = {
  name: "Anteilmodell: Brüche vergleichen (Balken untereinander)",
  steps: [step(
    "Mache die Brüche gleichnamig (Nenner 120). Welcher Bruch ist am größten?",
    [
      { t: "text", parts: [frac(3, 5), " = ", frac(num(72), 120)] },
      { t: "text", parts: [frac(2, 3), " = ", frac(num(80), 120)] },
      { t: "text", parts: [frac(5, 8), " = ", frac(num(75), 120)] },
      { t: "text", parts: ["Der größte Bruch ist ", sel(["3/5", "2/3", "5/8"], 1), "."] },
    ],
    "120 : 5 = 24, also 3/5 = (3 · 24)/120. Genauso mit 3 und 8.",
    "3/5 = 72/120, 2/3 = 80/120, 5/8 = 75/120 – also ist 2/3 am größten.",
    {
      worked: [
        { title: "Gleicher Nenner", text: "Mit dem Nenner 120 lassen sich die Brüche direkt vergleichen.", calc: ["3/5 = 72/120", "2/3 = 80/120", "5/8 = 75/120"] },
        { title: "Kontrolle am Balken", text: "Gleich lange Balken: Bei 2/3 reicht das Grün am weitesten.", show: [{ t: "share", shape: "bar", wholes: [
          { label: "3/5", parts: 5, segs: [{ n: 3, color: "green" }] },
          { label: "2/3", parts: 3, segs: [{ n: 2, color: "green" }] },
          { label: "5/8", parts: 8, segs: [{ n: 5, color: "green" }] },
        ] }] },
      ],
    },
  )],
};

// Teilen: 3 Pizzen auf 2 Personen (ungeteilt), Lösungsweg mit geteilten Pizzen
const SHARE_PIZZA: SampleSpec = {
  name: "Anteilmodell: 3 Pizzen auf 2 Freunde",
  intro: [{ t: "text", parts: ["3 Pizzen werden gerecht auf 2 Freunde verteilt."] }],
  steps: [step(
    "Wie viel bekommt jede Person?",
    [
      { t: "share", shape: "circle", wholes: [{ look: "pizza" }, { look: "pizza" }, { look: "pizza" }], recipients: ["Ole", "Hanna"] },
      { t: "text", parts: ["Jede Person bekommt ", frac(num(1, { optional: true }), num(1), num(2)), " Pizzen."] },
      { t: "text", parts: ["Bruch oder gemischte Zahl – beides zählt."] },
    ],
    "Teile jede Pizza in der Mitte.",
    "3 : 2 = 3/2 = 1 1/2 Pizzen (beides gilt).",
    {
      worked: [
        { title: "Eine Pizza je Person", text: "Jede Person bekommt eine ganze Pizza, die dritte teilen sie.", show: [{ t: "share", shape: "circle", wholes: [{ look: "pizza", segs: [{ n: 1, color: "blue", label: "Ole" }] }, { look: "pizza", segs: [{ n: 1, color: "green", label: "Hanna" }] }, { look: "pizza", parts: 2, segs: [{ n: 1, color: "blue", label: "Ole" }, { n: 1, color: "green", label: "Hanna" }] }], recipients: ["Ole", "Hanna"] }] },
      ],
    },
  )],
};

// Wassermelone: Bild ungeteilt mit den drei Empfängern; im Lösungsweg dieselbe Melone, geteilt und eingefärbt
const MELON: SampleSpec = {
  name: "Anteilmodell: Wassermelone teilen",
  intro: [{ t: "text", parts: ["Eine Wassermelone wird ganz aufgeteilt. Ole und Hanna bekommen gleich viel, jeweils doppelt so viel wie Mila."] }],
  steps: [step(
    "In wie viele gleich große Teile musst du die Melone teilen?",
    [
      { t: "share", shape: "circle", wholes: [{ look: "melone" }], recipients: ["Ole", "Hanna", "Mila"] },
      { t: "text", parts: ["Die Melone hat ", num(5), " Teile."] },
      { t: "text", parts: ["Mila bekommt ", frac(num(1), num(5)), "."] },
    ],
    "Mila bekommt 1 Teil, Ole und Hanna je 2.",
    "2 + 2 + 1 = 5 Teile.",
    {
      worked: [
        { title: "Teile zuordnen", text: "Mila 1 Teil, Ole und Hanna je 2 Teile.", calc: ["2 + 2 + 1 = 5"], show: [{ t: "share", shape: "circle", wholes: [{ look: "melone", parts: 5, segs: [{ n: 2, color: "blue", text: "2/5", label: "Ole" }, { n: 2, color: "coral", text: "2/5", label: "Hanna" }, { n: 1, color: "green", text: "1/5", label: "Mila" }] }] }] },
      ],
    },
  )],
};

// Beet (Rechteck): ungeteilt in der Aufgabe, Lösungsweg mit Streifen
const BED: SampleSpec = {
  name: "Anteilmodell: Beet im Schulgarten",
  intro: [{ t: "text", parts: ["Ein Beet im Schulgarten wird ganz aufgeteilt. Ole bekommt doppelt so viel wie Ella."] }],
  steps: [step(
    "Welchen Anteil des Beets bekommt Ella?",
    [
      { t: "share", shape: "rect", wholes: [{ look: "beet" }] },
      { t: "text", parts: ["Ella: ", frac(num(1), num(3)), " des Beets"] },
    ],
    "Ella bekommt 1 Teil, Ole 2 Teile.",
    "1 + 2 = 3 Teile, Ella 1/3.",
    {
      worked: [
        { title: "Beet teilen", text: "Drei gleiche Teile: ein Teil Ella, zwei Teile Ole.", show: [{ t: "share", shape: "rect", wholes: [{ look: "beet", parts: 3, segs: [{ n: 1, color: "green", text: "1/3", label: "Ella" }, { n: 2, color: "blue", text: "2/3", label: "Ole" }] }] }] },
      ],
    },
  )],
};

// Lasagne: Rest als Bruch (Raster 4 × 3 auf dem Bild der Auflaufform) – Aufgabe nur die 12 Stücke, Gegessenes erst im Lösungsweg gefärbt
const LASAGNE: SampleSpec = {
  name: "Anteilmodell: Lasagne in 12 Stücken",
  intro: [{ t: "text", parts: ["Eine Auflaufform Lasagne wird in 12 gleich große Stücke geschnitten. Ole isst 2 Stücke, Ella 3 Stücke."] }],
  steps: [step(
    "Welcher Bruchteil der Lasagne ist noch übrig?",
    [
      { t: "share", shape: "rect", wholes: [{ cols: 4, rows: 3, look: "lasagne" }] },
      { t: "text", parts: ["Übrig: ", frac(num(7), num(12))] },
    ],
    "Wie viele Stücke sind gegessen, wie viele noch da?",
    "2 + 3 = 5 Stücke gegessen, 12 − 5 = 7 übrig, also 7/12.",
    {
      worked: [
        { title: "Gegessenes färben", text: "5 von 12 Stücken sind gegessen, 7 sind noch da.", calc: ["2 + 3 = 5", "12 − 5 = 7", "Übrig: 7/12"], show: [{ t: "share", shape: "rect", wholes: [{ cols: 4, rows: 3, look: "lasagne", segs: [{ n: 2, color: "blue", label: "Ole" }, { n: 3, color: "coral", label: "Ella" }] }] }] },
      ],
    },
  )],
};

// Regalbrett: maßstäblich (common); in der Aufgabe stehen die Kisten einzeln, aneinandergereiht erst im Lösungsweg
const SHELF: SampleSpec = {
  name: "Anteilmodell: Regalbrett und Kisten",
  intro: [{ t: "text", parts: ["Ein Regalbrett ist 2 m lang. Noah möchte drei Kisten nebeneinanderstellen: 1\u00a01/8\u00a0m, 1/2\u00a0m und 1/2\u00a0m breit."] }],
  steps: [step(
    "Passen die drei Kisten auf das Brett?",
    [
      { t: "share", shape: "bar", common: true, wholes: [
        { label: "Brett", total: 2, braces: [{ label: "2 m" }] },
        { label: "Kiste 1", total: 1.125, segs: [{ n: 1.125, color: "yellow", text: "1 1/8 m" }] },
        { label: "Kiste 2", total: 0.5, segs: [{ n: 0.5, color: "blue", text: "1/2 m" }] },
        { label: "Kiste 3", total: 0.5, segs: [{ n: 0.5, color: "blue", text: "1/2 m" }] },
      ] },
      { t: "text", parts: ["Die Kisten sind zusammen ", frac(num(2, { optional: true }), num(1), num(8)), " m breit."] },
      { t: "text", parts: ["Passen sie? ", sel(["ja", "nein"], 1)] },
    ],
    "Addiere die Breiten: 1/2 m = 4/8 m.",
    "1 1/8 + 1/2 + 1/2 = 2 1/8 m > 2 m, sie passen nicht.",
    {
      worked: [
        { title: "Nebeneinander", text: "Die Kisten zusammen sind 1/8 m länger als das Brett.", calc: ["1 1/8 + 4/8 + 4/8 = 1 9/8 = 2 1/8", "2 1/8 m > 2 m"], show: [{ t: "share", shape: "bar", common: true, wholes: [
          { label: "Brett", total: 2, braces: [{ label: "2 m" }] },
          { label: "Kisten", total: 2.125, segs: [{ n: 1.125, color: "yellow", text: "1 1/8 m" }, { n: 0.5, color: "blue", text: "1/2 m" }, { n: 0.5, color: "blue", text: "1/2 m" }], braces: [{ label: "2 1/8 m", side: "bottom" }] },
        ] }] },
      ],
    },
  )],
};

// Kuchen: 8 Stücke, 3 gegessen – nur die 5 übrigen Stücke als Bild, die gegessenen fehlen
const CAKE: SampleSpec = {
  name: "Anteilmodell: Kuchen in 8 Stücken",
  intro: [{ t: "text", parts: ["Ein Schokoladenkuchen wird in 8 gleich große Stücke geschnitten. 3 Stücke sind schon gegessen."] }],
  steps: [step(
    "Welcher Anteil des Kuchens ist noch übrig?",
    [
      { t: "share", shape: "circle", wholes: [{ look: "kuchen", lookRest: true, parts: 8, segs: [{ n: 5 }] }] },
      { t: "text", parts: ["Übrig: ", frac(num(5), num(8)), " des Kuchens"] },
    ],
    "Zähle die Stücke, die noch da sind.",
    "8 − 3 = 5 Stücke, also 5/8.",
  )],
};
// Bruch von Bruch: Aufgabe zeigt nur die Drittel (Zeilenlinie ausgeblendet), das Halbieren erst im Lösungsweg
const FRAC_OF_FRAC: SampleSpec = {
  name: "Anteilmodell: Bruch von Bruch (Raster)",
  steps: [
    step(
      "Von dem blauen Drittel nimmst du die Hälfte. Wie viel vom Ganzen ist das?",
      [
        { t: "share", shape: "rect", wholes: [{ cols: 3, rows: 2, hide: "rows", bands: [{ dir: "col", n: 1, color: "blue", label: "1/3" }] }] },
        { t: "text", parts: [frac(1, 2), " von ", frac(1, 3), " = ", frac(num(1), num(6))] },
      ],
      "Teile jedes Drittel noch einmal in der Mitte.",
      "Das Raster hat 6 Felder, eines ist doppelt gefärbt: 1/6.",
      {
        worked: [
          { title: "Raster", text: "Spalten für Drittel, Zeilen für Hälften: 3 · 2 = 6 Felder, eines ist doppelt gefärbt.", calc: ["1/2 · 1/3 = 1/6"], show: [{ t: "share", shape: "rect", wholes: [{ cols: 3, rows: 2, bands: [{ dir: "col", n: 1, color: "blue", label: "1/3" }, { dir: "row", n: 1, color: "coral", label: "1/2" }] }] }] },
        ],
      },
    ),
  ],
};

// Rest einer Pizza teilen: Kreis ohne Trennlinien, Lösungsweg mit Teilung
const PIZZA_REST: SampleSpec = {
  name: "Anteilmodell: Rest der Pizza teilen",
  intro: [{ t: "text", parts: ["Von einer Pizza ist noch 3/4 übrig. 2 Kinder teilen den Rest gerecht."] }],
  steps: [step(
    "Welchen Anteil der ganzen Pizza bekommt jedes Kind?",
    [
      { t: "share", shape: "circle", wholes: [{ look: "pizza", lookRest: true, segs: [{ n: 3, color: "yellow" }], total: 4 }], recipients: ["Kind 1", "Kind 2"] },
      { t: "text", parts: ["Jedes Kind: ", frac(num(3), num(8)), " der Pizza"] },
    ],
    "Teile jedes Viertel in der Mitte.",
    "3/4 : 2 = 3/8.",
    {
      worked: [
        { title: "Rest halbieren", text: "Jedes Viertel in zwei Achtel teilen; die 6 Achtel auf 2 Kinder verteilen.", calc: ["3/4 : 2 = 3/8"], show: [{ t: "share", shape: "circle", wholes: [{ parts: 8, segs: [{ n: 3, color: "blue", text: "3/8", label: "Kind 1" }, { n: 3, color: "coral", text: "3/8", label: "Kind 2" }] }] }] },
      ],
    },
  )],
};

// Geschenkband: Strecke mit Schleifen und offenem Rest; Meter-Skala erst im Lösungsweg (sonst ablesbar)
const RIBBON: SampleSpec = {
  name: "Anteilmodell: Geschenkband (Strecke)",
  intro: [{ t: "text", parts: ["Eine Rolle Geschenkband ist 5 m lang. Noah bindet 3 Schleifen mit je 3/4 m Band."] }],
  steps: [step(
    "Wie viel Band bleibt übrig?",
    [
      { t: "share", shape: "line", wholes: [{ total: 5, segs: [{ n: 0.75, color: "green" }, { n: 0.75, color: "green" }, { n: 0.75, color: "green" }, { n: 2.75, open: true, text: "?" }], braces: [{ label: "5 m" }, { from: 0, to: 0.75, label: "3/4 m", side: "bottom" }] }] },
      { t: "text", parts: ["Rest: ", frac(num(2, { optional: true }), num(3), num(4)), " m"] },
    ],
    "3 · 3/4 m = 9/4 m = 2 1/4 m.",
    "5 m − 2 1/4 m = 2 3/4 m.",
    {
      worked: [
        { title: "Abziehen", text: "Die drei Schleifen reichen bis 2 1/4 m, der Rest bis 5 m.", calc: ["3 · 3/4 m = 2 1/4 m", "5 m − 2 1/4 m = 2 3/4 m"], show: [{ t: "share", shape: "line", wholes: [{ total: 5, segs: [{ n: 0.75, color: "green" }, { n: 0.75, color: "green" }, { n: 0.75, color: "green" }, { n: 2.75, open: true }], braces: [{ from: 2.25, to: 5, label: "2 3/4 m" }], marks: [{ at: 0, label: "0" }, { at: 2.25, label: "2 1/4" }, { at: 5, label: "5 m" }] }] }] },
      ],
    },
  )],
};

// Strecke in Stücke teilen: erste Runde vorgegeben, weiter abtragen; alle Runden im Lösungsweg
const RIBBON_DIV: SampleSpec = {
  name: "Anteilmodell: Spendenlauf (leere Strecke)",
  intro: [{ t: "text", parts: ["Beim Spendenlauf sind 6 km zu laufen, eine Runde ist 1 1/2 km lang."] }],
  steps: [step(
    "Wie viele Runden sind es?",
    [
      { t: "share", shape: "line", wholes: [{ total: 6, segs: [{ n: 1.5, color: "green" }], braces: [{ from: 0, to: 1.5, label: "1 Runde" }], marks: [{ at: 0, label: "0" }, { at: 6, label: "6 km" }] }] },
      { t: "text", parts: ["Runden: ", num(4)] },
    ],
    "Wie oft passt 1 1/2 km in 6 km?",
    "6 : 1 1/2 = 4.",
    {
      worked: [
        { title: "Runden abtragen", text: "Trage 1 1/2 km immer wieder ab.", calc: ["6 : 1 1/2 = 4"], show: [{ t: "share", shape: "line", wholes: [{ total: 6, parts: 4, segs: [{ n: 1.5, color: "green" }, { n: 1.5, color: "blue" }, { n: 1.5, color: "green" }, { n: 1.5, color: "blue" }], marks: [{ at: 0, label: "0" }, { at: 1.5, label: "1 1/2" }, { at: 3, label: "3" }, { at: 4.5, label: "4 1/2" }, { at: 6, label: "6 km" }] }] }] },
      ],
    },
  )],
};

// Film: Zeitbalken in Viertel, Teil gefärbt, ohne Minuten
const FILM: SampleSpec = {
  name: "Anteilmodell: Film (3/4 vorbei)",
  intro: [{ t: "text", parts: ["Ein Film dauert 60 min. 3/4 des Films sind schon vorbei."] }],
  steps: [step(
    "Wie lange läuft der Film schon?",
    [
      { t: "share", shape: "bar", wholes: [{ parts: 4, segs: [{ n: 3, color: "blue" }], braces: [{ label: "60 min" }] }] },
      { t: "text", parts: ["Der Film läuft schon ", num(45, { unit: "min" }), "."] },
    ],
    "60 min : 4 = 15 min je Viertel.",
    "3 · 15 min = 45 min.",
  )],
};

// Streckenbalken für Gleichungen: Anteile und Rest, Länge x unbekannt
const ROUTE: SampleSpec = {
  name: "Anteilmodell: Strecke in Anteilen (Gleichung)",
  intro: [{ t: "text", parts: ["Am 1. Tag fährt eine Gruppe 1/2 der Strecke, am 2. Tag 1/5 der Strecke. Übrig bleiben 9 km."] }],
  steps: [step(
    "Wie lang ist die ganze Strecke?",
    [
      { t: "share", shape: "bar", wholes: [{ total: 10, segs: [{ n: 5, color: "green", text: "1/2", label: "1. Tag" }, { n: 2, color: "blue", text: "1/5", label: "2. Tag" }, { n: 3, open: true, text: "9 km", label: "Rest" }], braces: [{ label: "ganze Strecke x", side: "bottom" }] }] },
      { t: "text", parts: ["x = ", num(30, { unit: "km" })] },
    ],
    "Welcher Anteil der Strecke ist der Rest?",
    "Rest: 1 − 1/2 − 1/5 = 3/10; 3/10 · x = 9, also x = 30.",
    {
      worked: [
        { title: "In Zehntel teilen", text: "1/2 = 5/10 und 1/5 = 2/10; der Rest sind 3/10 der Strecke.", calc: ["1 − 5/10 − 2/10 = 3/10", "3/10 · x = 9 km", "1/10 · x = 3 km, x = 30 km"], show: [{ t: "share", shape: "bar", wholes: [{ total: 10, parts: 10, segs: [{ n: 5, color: "green", text: "5/10", label: "1. Tag" }, { n: 2, color: "blue", text: "2/10", label: "2. Tag" }, { n: 3, open: true, text: "3/10", label: "9 km" }], braces: [{ label: "x = 30 km", side: "bottom" }] }] }] },
      ],
    },
  )],
};

// Streckenbalken mit drei Anteilen und kleinem Rest
const ROUTE3: SampleSpec = {
  name: "Anteilmodell: drei Etappen und Rest",
  intro: [{ t: "text", parts: ["Familie Kaya fährt mit dem Auto in den Urlaub. Bis zur Mittagspause schafft sie 1/4 der Strecke, bis zur Rast weitere 1/3 der Strecke, bis zum Kaffee weitere 2/5 der Strecke. Dann sind es noch 3 km."] }],
  steps: [step(
    "Wie lang ist die Strecke?",
    [
      { t: "share", shape: "bar", wholes: [{ total: 60, segs: [{ n: 15, color: "green", text: "1/4", label: "Mittag" }, { n: 20, color: "yellow", text: "1/3", label: "Rast" }, { n: 24, color: "blue", text: "2/5", label: "Kaffee" }, { n: 1, open: true, label: "3 km" }], braces: [{ label: "ganze Strecke x", side: "bottom" }] }] },
      { t: "text", parts: ["x = ", num(180, { unit: "km" })] },
    ],
    "Bringe die drei Anteile auf den Nenner 60 und addiere sie.",
    "1/4 + 1/3 + 2/5 = 59/60; Rest 1/60 · x = 3 km, also x = 180 km.",
    {
      worked: [
        { title: "Anteile addieren", text: "Gemeinsamer Nenner 60.", calc: ["1/4 + 1/3 + 2/5 = 15/60 + 20/60 + 24/60 = 59/60"] },
        { title: "Rest", text: "Der Rest ist 1/60 der Strecke, das sind 3 km.", calc: ["1 − 59/60 = 1/60", "1/60 · x = 3 km", "x = 60 · 3 km = 180 km"] },
      ],
    },
  )],
};

export const SHARE_SAMPLE_SPECS: SampleSpec[] = [MIX_PARTS, MIX_AMOUNT, MIX_RATIO, COMPARE, SHARE_PIZZA, MELON, BED, LASAGNE, SHELF, FRAC_OF_FRAC, CAKE, PIZZA_REST, RIBBON, RIBBON_DIV, FILM, ROUTE, ROUTE3];
