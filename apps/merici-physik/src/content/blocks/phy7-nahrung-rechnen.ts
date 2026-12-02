// Physik 7, Abschnitt 1.7: nahrung-portion (Energie der Portion berechnen). Dreisatz mit glatten Zahlen in einer Tabelle: 100 g, Zwischenschritt, Portion.
// Alle Zahlen sind ganz (kJ und g sind Vielfache von 10). Stufe 3: Mahlzeit aus drei Zutaten mit Summe.
import type { BlockDef, Mistake, Rng } from "../types";
import { step, tabelle, zahlGap } from "../physik/formatkit";
import { aufgabe, block, pick, type Gen } from "./phy5-kit";
import { gj, zahlText } from "./phy7-joule-kit";
import { massenBloecke, zehnerStreifen } from "./phy7-nahrung-bild";
import { kjText, LEBENSMITTEL, lebensmittel, portionKj, portionRechnung } from "./phy7-nahrung-kit";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const kjMath = (x: number) => gj(x, "kJ");

type Fehler = { value: number; message: string; tag: string; code: string };
const kjLuecke = (antwort: number, fehler: Fehler[]) => {
  const mistakes: Mistake[] = fehler.filter((f) => f.value !== antwort && f.value > 0 && Number.isFinite(f.value)).filter((f, i, all) => all.findIndex((g) => g.value === f.value) === i).map((f) => ({ value: f.value, message: f.message, tag: f.tag, code: f.code }));
  return zahlGap(antwort, { unit: "kJ", ...(mistakes.length ? { mistakes } : {}) });
};

/** typische Fehler bei der Umrechnung von 100 g auf g Gramm */
function umrechnungsfehler(kj100: number, g: number): Fehler[] {
  const f = g / 100;
  const richtig = kj100 * f;
  const out: Fehler[] = [
    { value: kj100, message: "Das ist der Wert für 100 g. Die Portion hat eine andere Masse.", tag: "Wert für 100 g genommen", code: "nahrung.hundert-genommen" },
    { value: Number((kj100 / f).toPrecision(10)), message: f < 1 ? "Du hast durch den Anteil geteilt. Wiegt die Portion weniger als 100 g, hat sie auch weniger Energie." : "Du hast durch den Faktor geteilt. Wiegt die Portion mehr als 100 g, hat sie auch mehr Energie.", tag: "geteilt statt multipliziert", code: "nahrung.geteilt-statt-mal" },
    { value: Number((kj100 + g).toPrecision(10)), message: "Du hast die Masse zur Energie addiert. Die Energie wächst im gleichen Verhältnis wie die Masse, sie wird nicht um die Masse größer.", tag: "Masse addiert", code: "nahrung.masse-addiert" },
    { value: Number((kj100 * g).toPrecision(10)), message: "Du hast die Zahl für 100 g mit der Masse mal genommen. Teile noch durch 100: So viele 100 g sind es.", tag: "durch 100 vergessen", code: "nahrung.hundert-vergessen" },
  ];
  return out.filter((x) => x.value !== richtig);
}

// ---------------------------------------------------------------------------
// Stufe 1: 100 g → 50 g, 200 g, 300 g, 500 g

const MASSEN1 = [50, 200, 300, 400, 500];
function portionEins(rng: Rng): Gen {
  const l = pick(rng, LEBENSMITTEL);
  const g = pick(rng, MASSEN1);
  const kj = portionKj(l, g);
  const gap = kjLuecke(kj, umrechnungsfehler(l.kj, g));
  const tab = tabelle(["Masse", "Energie"], [[["100 g"], [kjText(l.kj)]], [[`${zahlText(g)} g`], [gap]]], true);
  const s = step(`Wie viel Energie haben ${zahlText(g)} g ${l.name}? Ergänze die Zahl in der Tabelle.`, [massenBloecke(g), tab],
    g < 100 ? "Von 100 g auf die Hälfte: Auch die Energie wird halbiert." : "Wie oft passen 100 g in die neue Masse? Mit dieser Zahl rechnest du die Energie mal.",
    g < 100 ? `${zahlText(g)} g sind die Hälfte von 100 g:\n${kjMath(l.kj)} : 2 = ${kjMath(kj)}` : `${zahlText(g)} g sind ${zahlText(g / 100)}-mal 100 g:\n${kjMath(l.kj)} · ${zahlText(g / 100)} = ${kjMath(kj)}`);
  return aufgabe(`In 100 g ${l.name} stecken ${kjMath(l.kj)}.`, [s], `portion 1 ${l.id} ${g}`);
}

// ---------------------------------------------------------------------------
// Stufe 2: Bruchteile über 10 g

const MASSEN2 = [20, 30, 40, 60, 70, 80, 90, 120, 150, 250];
function portionZwei(rng: Rng): Gen {
  const l = pick(rng, LEBENSMITTEL);
  const g = pick(rng, MASSEN2);
  const kj10 = l.kj / 10;
  const kj = portionKj(l, g);
  const luecke10 = kjLuecke(kj10, [{ value: l.kj, message: "Das ist der Wert für 100 g. Für 10 g musst du durch 10 teilen.", tag: "Wert für 100 g genommen", code: "nahrung.hundert-genommen" }, { value: l.kj * 10, message: "Du hast mit 10 multipliziert. 10 g sind weniger als 100 g, also muss die Energie kleiner werden.", tag: "mal statt durch", code: "nahrung.geteilt-statt-mal" }]);
  const lueckeP = kjLuecke(kj, [...umrechnungsfehler(l.kj, g), { value: kj10, message: "Das ist der Wert für 10 g. Du brauchst ihn so oft, wie 10 g in die Portion passen.", tag: "Zwischenwert stehengelassen", code: "nahrung.zwischenwert" }]);
  const tab = tabelle(["Masse", "Energie"], [[["100 g"], [kjText(l.kj)]], [["10 g"], [luecke10]], [[`${zahlText(g)} g`], [lueckeP]]], true);
  const s = step(`Wie viel Energie haben ${zahlText(g)} g ${l.name}? Rechne über 10 g und ergänze die Tabelle.`, [zehnerStreifen(g), tab],
    "Erst von 100 g auf 10 g: Wie viele 10 g passen in 100 g? Dann von 10 g auf die gesuchte Masse: Wie viele 10 g passen hinein?",
    `10 g sind der zehnte Teil von 100 g:\n${kjMath(l.kj)} : 10 = ${kjMath(kj10)}\n${zahlText(g)} g sind ${zahlText(g / 10)}-mal 10 g:\n${kjMath(kj10)} · ${zahlText(g / 10)} = ${kjMath(kj)}`);
  return aufgabe(`In 100 g ${l.name} stecken ${kjMath(l.kj)}.`, [s], `portion 2 ${l.id} ${g}`);
}

// ---------------------------------------------------------------------------
// Stufe 3: Mahlzeit aus drei Zutaten

/** Zutat mit den Portionsmassen in g, die in einer Mahlzeit vorkommen können */
interface Zutat { id: string; massen: number[] }
const z = (id: string, ...massen: number[]): Zutat => ({ id, massen });
/** Mahlzeiten: je drei Gruppen, aus jeder kommt eine Zutat. So entstehen nur Kombinationen, die man wirklich isst. */
const MAHLZEITEN: { name: string; gruppen: Zutat[][] }[] = [
  { name: "Frühstück mit Brot", gruppen: [[z("broetchen", 60, 120), z("vollkornbrot", 50, 100)], [z("butter", 10, 20), z("kaese", 30, 60), z("honig", 20, 30)], [z("milch", 200, 300), z("oejuice", 200, 300), z("apfel", 150, 200), z("banane", 120, 240)]] },
  { name: "Müsli zum Frühstück", gruppen: [[z("haferflocken", 40, 60)], [z("joghurt", 150, 250), z("milch", 200, 300)], [z("apfel", 150, 200), z("banane", 120, 240)]] },
  { name: "Mittagessen", gruppen: [[z("nudeln", 200, 250), z("reis", 150, 200), z("kartoffel", 200, 300)], [z("ei", 60, 120), z("kaese", 30, 60)], [z("karotte", 70, 140), z("tomate", 100, 200)]] },
];

function portionDrei(rng: Rng): Gen {
  for (let versuch = 0; versuch < 50; versuch++) {
    const mz = pick(rng, MAHLZEITEN);
    const gewaehlt = mz.gruppen.map((gr) => pick(rng, gr));
    const teile = gewaehlt.map((zt) => { const l = lebensmittel(zt.id); const g = pick(rng, zt.massen); return { l, g, kj: portionKj(l, g) }; });
    if (teile.some((t) => (t.l.kj * t.g) % 100 !== 0)) continue;
    const summe = teile.reduce((sum, t) => sum + t.kj, 0);
    const zeilen = teile.map((t) => [[cap(t.l.name)], [kjText(t.l.kj)], [`${zahlText(t.g)} g`], [kjLuecke(t.kj, umrechnungsfehler(t.l.kj, t.g))]]);
    const summenLuecke = kjLuecke(summe, [
      { value: teile.reduce((sum, t) => sum + t.l.kj, 0), message: "Du hast die Werte je 100 g addiert. Addiere die Energie der Portionen.", tag: "100-g-Werte addiert", code: "nahrung.hundert-addiert" },
      { value: Math.max(...teile.map((t) => t.kj)), message: "Das ist nur die größte Zutat. Die Mahlzeit besteht aus allen drei.", tag: "nur eine Zutat", code: "nahrung.nur-eine-zutat" },
    ]);
    const tab = tabelle(["Zutat", "Energie je 100 g", "Masse", "Energie der Portion"], [...zeilen, [["Mahlzeit insgesamt"], [""], [""], [summenLuecke]]] as never, true);
    const st = step("Berechne die Energie jeder Zutat und dann die der ganzen Mahlzeit. Ergänze die Tabelle.", [tab],
      "Rechne erst jede Zutat einzeln: Energie je 100 g mal Masse, geteilt durch 100 g. Am Ende addierst du die drei Ergebnisse.",
      `${teile.map((t) => `${cap(t.l.name)}:\n${portionRechnung(t.l, t.g)}`).join("\n")}\nZusammen:\n${teile.map((t) => kjMath(t.kj)).join(" + ")} = ${kjMath(summe)}`);
    return aufgabe(`Du isst ein ${mz.name === "Mittagessen" ? "Mittagessen" : mz.name === "Müsli zum Frühstück" ? "Müsli" : "Frühstück"} aus drei Zutaten.`, [st], `portion 3 ${teile.map((t) => `${t.l.id}${t.g}`).join(" ")}`);
  }
  throw new Error("nahrung-portion: keine Mahlzeit gefunden");
}

export const nahrungPortion: BlockDef = block("nahrung-portion", (level, rng) => (level === 1 ? portionEins(rng) : level === 2 ? portionZwei(rng) : portionDrei(rng)));
