// Energiearten für Energieflussdiagramme (t: "flow") und weitere Physik-Darstellungen: ausgeschriebene Namen laut Unterricht
// (docs/physik/MATERIAL-ENERGIE-7.md, Abschnitt 2), Symbole und Farben.
// Symbole und Akzentfarben (ENERGIE_AKZENT) aus dem Projekt Energiemaschine (gleicher Autor), src/energie-icons.js; Kernenergie
// und die dunkle Fassung der Farben sind hier ergänzt. Die Farben der Darstellung stehen als CSS-Variablen --en-<Art> in
// src/ui/content/flow.css (hell und dunkel); die Werte hier sind die helle Fassung für Exporte ohne Stylesheet.
import type { EnergyForm } from "../types";

export interface EnergyInfo {
  id: EnergyForm;
  /** ausgeschriebener Name wie im Unterricht („thermische Energie“) – so steht er an Pfeilen und in Auswahllisten */
  name: string;
  /** Akzentfarbe (hell) */
  accent: string;
  /** Linien des Symbols (24 × 24, Strich, kein Füllen) */
  icon: string;
}

export const ENERGIEN: Record<EnergyForm, EnergyInfo> = {
  bewegung: { id: "bewegung", name: "Bewegungsenergie", accent: "#267894", icon: '<path d="M3 12h18m-6-6 6 6-6 6M3 6h5M3 18h5"/>' },
  hoehe: { id: "hoehe", name: "Höhenenergie", accent: "#5c69a3", icon: '<path d="M3 21h18M6 17V4m-3 3 3-3 3 3"/><rect x="13" y="4" width="7" height="7" rx="1"/><path d="M16.5 15v2m0 2v2"/>' },
  spann: { id: "spann", name: "Spannenergie", accent: "#78609f", icon: '<path d="M2 12h3l2-7 3 14 3-14 3 14 3-7h3M2 8v8M22 8v8"/>' },
  strahlung: { id: "strahlung", name: "Strahlungsenergie", accent: "#ad7020", icon: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>' },
  thermisch: { id: "thermisch", name: "thermische Energie", accent: "#b24e42", icon: '<path d="M10 14.5V5a3 3 0 0 1 6 0v9.5a5 5 0 1 1-6 0Z"/><path d="M13 8v9"/><circle cx="13" cy="18" r="1.5"/><path d="M5 6h2M5 10h2"/>' },
  elektrisch: { id: "elektrisch", name: "elektrische Energie", accent: "#9a741b", icon: '<path d="m14 2-9 12h6l-1 8 9-12h-6z"/>' },
  chemisch: { id: "chemisch", name: "chemische Energie", accent: "#5b7d38", icon: '<path d="m8 8 7 2m-7 0 3 7m5-4-2 4"/><circle cx="5" cy="8" r="3"/><circle cx="18" cy="11" r="3"/><circle cx="12" cy="20" r="2"/>' },
  schall: { id: "schall", name: "Schallenergie", accent: "#a24f80", icon: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>' },
  // nur als Wort (Energieartenübersicht), kein Gerät erzeugt sie in den Aufgaben
  kern: { id: "kern", name: "Kernenergie", accent: "#5f6b73", icon: '<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>' },
};

/** alle Energiearten in der Reihenfolge der Übersicht im Unterricht */
export const ENERGY_FORMS = Object.keys(ENERGIEN) as EnergyForm[];

const BY_NAME = new Map<string, EnergyForm>(ENERGY_FORMS.map((form) => [ENERGIEN[form].name.toLowerCase(), form]));

/** ausgeschriebener Name einer Energieart */
export const energyName = (form: EnergyForm): string => ENERGIEN[form].name;

/** Energieart zu einem ausgeschriebenen Namen („Elektrische Energie“ wie „elektrische Energie“); sonst null */
export const energyOfName = (name: string): EnergyForm | null => BY_NAME.get(name.trim().toLowerCase()) ?? null;

/** ist das eine Energieart (Kennung)? */
export const isEnergyForm = (value: unknown): value is EnergyForm => typeof value === "string" && value in ENERGIEN;

/** Wort für „keine Energie an die Umgebung“ in der Mehrfachauswahl */
export const NO_ENERGY = "keine";
