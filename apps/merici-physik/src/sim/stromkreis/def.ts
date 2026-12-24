// Beschreibung des Stromkreis-Labors für den Baukasten: Schalter, vier Plätze, Ansicht, Werte. Gebaut wird auf der Bühne (panel.tsx, szene.ts);
// die Regler hier sind derselbe Zustand für Tastatur und Bildschirmleser.
import type { ReglerDef, SimDef } from "../kern/typen";
import { GAS, HOEHE, K, PLAETZE, REAL, START, helligkeit, kennzahlen, lampen, loese, normalisiere, type StromZustand } from "./physik";

export const MODELLE = [{ wert: REAL, name: "Wirklichkeit" }, { wert: GAS, name: "Elektronengas" }, { wert: HOEHE, name: "Höhe" }];
const TEILE = [{ wert: 0, name: "leer" }, { wert: 1, name: "Draht" }, { wert: 2, name: "Lampe" }, { wert: 3, name: "Widerstand" }];

/** Vier Entwürfe zum Vergleichen, dazu das bisherige Bild */
export const DESIGNS = [
  { wert: 1, name: "Draufsicht", text: "3D von oben, ohne Perspektive. Bei „Höhe“ kippt der Blick." },
  { wert: 2, name: "Röhrenbild", text: "Flache Zeichnung. Farbe und Dichte zeigen den Druck." },
  { wert: 3, name: "Lebender Schaltplan", text: "Der Schaltplan selbst zeigt Druck und Elektronen." },
  { wert: 4, name: "Stufenbild", text: "Weiter oben im Bild heißt höherer Druck." },
  { wert: 0, name: "Bisher", text: "Das bisherige Schrägbild zum Vergleich." },
];

export const STROM_REGLER: ReglerDef[] = [
  { id: "schalter", art: "schalter", name: "Schalter", an: "geschlossen", aus: "offen", gruppe: "haupt" },
  ...PLAETZE.map((p): ReglerDef => ({ id: `platz${p}`, art: "wahl", name: `Platz ${p}`, optionen: TEILE, gruppe: "haupt" })),
  { id: "modell", art: "wahl", name: "Ansicht des Stromkreises", kurz: "Ansicht", optionen: MODELLE, gruppe: "zusatz" },
  { id: "werte", art: "schalter", name: "Zahlenwerte", an: "an", aus: "aus", gruppe: "zusatz" },
  { id: "oben", art: "wahl", name: "Oben liegt in der Höhenansicht", kurz: "Oben liegt", optionen: [{ wert: 0, name: "Minuspol (Druck der Elektronen)" }, { wert: 1, name: "Pluspol (Potenzial)" }], gruppe: "zusatz", wenn: { id: "modell", in: [HOEHE] } },
  { id: "modelle", art: "regler", name: "Erlaubte Ansichten", min: 1, max: 7, schritt: 1, versteckt: true },
  { id: "design", art: "regler", name: "Entwurf der Darstellung", min: 0, max: 4, schritt: 1, versteckt: true },
];

export function statusText(z: StromZustand): string {
  const e = loese(z);
  if (e.kurzschluss) return "Kurzschluss: Die Sicherung hat ausgelöst.";
  if (!z.schalter) return "Der Schalter ist offen. Es fließt kein Strom.";
  const l = lampen(z);
  if (e.iGesamt === 0) return "Der Kreis ist nicht geschlossen.";
  if (!l.length) return "Es fließt Strom, aber keine Lampe ist eingebaut.";
  const wort = (p: number) => { const h = helligkeit(p); return h === 0 ? "dunkel" : h < 0.25 ? "schwach" : h < 0.8 ? "mittel" : "hell"; };
  return `Lampen: ${l.map((p) => `Platz ${p} ${wort(e.platz[p].p)}`).join(", ")}.`;
}

export const STROMKREIS: SimDef = {
  id: "stromkreis",
  titel: "Stromkreis-Labor",
  kuerzel: "S31",
  regler: STROM_REGLER,
  spalten: [],
  ansichten: [{ id: "aufbau", name: "Schräg" }, { id: "seite", name: "Von vorn" }, { id: "oben", name: "Von oben" }],
  // Nur das bisherige Schrägbild hat wählbare Blickrichtungen
  ansichtenFuer: (z) => (normalisiere(z).design === 0 ? STROMKREIS.ansichten : [{ id: "fest", name: "Fest" }]),
  messbar: () => false,
  auswertungen: [],
  start: START,
  normalisiere,
  messen: () => ({ ok: false, grund: "Hier gibt es keine Messtabelle." }),
  kennzahlen: (z) => kennzahlen(normalisiere(z)),
  status: (z) => statusText(normalisiere(z)),
  daten: {
    titel: "Bauteile und Vereinfachungen",
    absaetze: [
      `Die Batterie hält zwischen ihren Polen immer $${K.U}\\ \\mathsf{V}$, egal wie viel Strom fließt. Eine echte Batterie lässt bei großem Strom etwas nach.`,
      `Die Lampe hat hier immer $${K.rLampe}\\ \\mathsf{\\Omega}$. Bei einer echten Glühlampe wächst der Widerstand, wenn sie heißer wird. Der Widerstand hat $${K.rWiderstand}\\ \\mathsf{\\Omega}$.`,
      `Bei mehr als $${K.iSicherung}\\ \\mathsf{A}$ trennt die Sicherung im Batteriekasten.`,
    ],
  },
  erklaerung: {
    titel: "Was die Ansichten zeigen",
    absaetze: [
      "Elektronengas: Die Elektronen füllen alle Leitungen wie ein Gas. Am Minuspol ist der elektrische Druck hoch (rot, dicht), am Pluspol niedrig (blau, dünn). Der Druckunterschied treibt die Elektronen durch die Lampe.",
      "Grenze: In einem echten Draht ist das Innere überall gleich dicht. Der Überschuss sitzt nur an der Oberfläche und ist winzig.",
      "Höhe: Die Höhe zeigt den elektrischen Druck. Die Spannung ist der Höhenunterschied zwischen zwei Stellen.",
      "Grenze: Die Elektronen rollen nicht wirklich bergab und werden nicht schneller. Sie stoßen überall an und geben ihre Energie ab.",
    ],
  },
};
