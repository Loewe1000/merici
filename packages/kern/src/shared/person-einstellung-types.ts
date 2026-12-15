// Einstellungen der Person für alle Fächer, je Fach abweichend (Plan einheitliche Anmeldung, Paket 17.5). Gemeinsam für Server
// (konto/person-einstellung.ts) und „Mein Konto“ (ui/KontoEinstellungen.tsx). Werte und Namen wie in den Einstellungen der Fächer.

/** Einstellungen, die für alle Fächer gelten und je Fach abweichen dürfen (Spaltennamen wie in user_prefs) */
export const PERSON_EINSTELLUNGEN = ["pad_layout", "text_font", "math_font", "formula_notation", "ton"] as const;
export type PersonEinstellung = (typeof PERSON_EINSTELLUNGEN)[number];
export const istPersonEinstellung = (wert: unknown): wert is PersonEinstellung => PERSON_EINSTELLUNGEN.includes(wert as PersonEinstellung);

/** Feldname in /api/me/prefs und am User (padLayout …) */
export const FELD_DER_EINSTELLUNG: Readonly<Record<PersonEinstellung, string>> = {
  pad_layout: "padLayout", text_font: "textFont", math_font: "mathFont", formula_notation: "formulaNotation", ton: "ton",
};

/** Gültige Werte je Einstellung (wie PAD_LAYOUTS, TEXT_FONTS, MATH_FONTS, FORMULA_NOTATIONS der Fächer) */
export const WERTE_DER_EINSTELLUNG: Readonly<Record<PersonEinstellung, readonly string[]>> = {
  pad_layout: ["block", "layers", "float"],
  text_font: ["standard", "dyslexic", "lexend"],
  math_font: ["fira", "ncm"],
  formula_notation: ["tex", "typst"],
  ton: ["an", "aus"],
};

/** Standard ohne eigene Wahl (wie in den Fächern) */
export const STANDARD_DER_EINSTELLUNG: Readonly<Record<PersonEinstellung, string>> = {
  pad_layout: "block", text_font: "standard", math_font: "fira", formula_notation: "typst", ton: "an",
};

/**
 * Fächer, in denen es die Einstellung gibt; fehlt ein Fach in der Liste, gibt es sie dort nicht. text_font gibt es überall. Bewusst hier und nicht
 * je App registriert: Jedes Fach läuft im gemeinsamen Container in einem eigenen Worker und muss für „Mein Konto“ und prefsGlobal auch wissen, was
 * es in den anderen Fächern gibt (wie FACH_NAMEN in konto-types.ts). Ton nur Informatik: Die Musik-Welt (packages/kurse, LevelPage und TaskScreen)
 * bindet nur Informatik ein; Physik nutzt aus @schule/kurse nur die Kursseiten der Lehrkräfte.
 */
export const FAECHER_DER_EINSTELLUNG: Readonly<Partial<Record<PersonEinstellung, readonly string[]>>> = {
  pad_layout: ["mathe", "physik"],
  math_font: ["mathe", "physik"],
  formula_notation: ["mathe", "physik"],
  // die Musik-Welt der Kurse (packages/kurse, musikAudio.ts)
  ton: ["informatik"],
};
/** Einstellungen nur für Lehrkräfte (Formelschreibweise der Werkstatt) */
export const NUR_LEHRKRAFT: readonly PersonEinstellung[] = ["formula_notation"];

/** Gibt es die Einstellung in diesem Fach für diese Rolle? */
export function einstellungImFach(s: PersonEinstellung, fach: string, rolle: "teacher" | "student"): boolean {
  if (NUR_LEHRKRAFT.includes(s) && rolle !== "teacher") return false;
  const faecher = FAECHER_DER_EINSTELLUNG[s];
  return !faecher || faecher.includes(fach);
}

/** Beschriftung in „Mein Konto“ */
export const NAME_DER_EINSTELLUNG: Readonly<Record<PersonEinstellung, string>> = {
  pad_layout: "Tastenfeld",
  text_font: "Schrift für Texte",
  math_font: "Formelschrift",
  formula_notation: "Formeln in der Werkstatt",
  ton: "Ton in der Musik-Welt",
};
export const NAMEN_DER_WERTE: Readonly<Record<PersonEinstellung, Readonly<Record<string, string>>>> = {
  pad_layout: { block: "Kompakt-Block", layers: "Zwei Ebenen", float: "Schwebend am Feld" },
  text_font: { standard: "Standard", dyslexic: "OpenDyslexic", lexend: "Lexend" },
  math_font: { fira: "Fira Math", ncm: "New Computer Modern Sans" },
  formula_notation: { tex: "TeX", typst: "Typst" },
  ton: { an: "an", aus: "aus" },
};

/** Abweichung eines Fachs: „wie-alle“ oder ein eigener Wert */
export type EinstellungFachWahl = "wie-alle" | string;

/** GET /api/konto/einstellungen: Einstellungen der Person für alle Fächer („Mein Konto“) */
export interface KontoEinstellungen {
  /** Fächer der Person mit Konto-Sitzung in fester Reihenfolge, `hier` = das antwortende Fach */
  faecher: { fach: string; name: string; hier: boolean }[];
  /** weitere Fächer der Person ohne Konto-Sitzung (dort gilt nur die Einstellung im Fach) */
  ohneKonto: { fach: string; name: string }[];
  zeilen: {
    schluessel: PersonEinstellung;
    label: string;
    werte: { value: string; label: string }[];
    /** Wert für alle Fächer, null = nicht festgelegt (dann gilt in jedem Fach dessen eigene Einstellung) */
    alle: string | null;
    /** Anzeige, solange `alle` null ist: der wirksame Wert im antwortenden Fach, mit dessen Abweichung (sonst der Standard) */
    standard: string;
    /** je Fach der Person: Abweichung, oder null, wenn es die Einstellung dort nicht gibt */
    faecher: Record<string, EinstellungFachWahl | null>;
  }[];
  /** wirksame Werte im antwortenden Fach und welche davon für alle Fächer gelten (für die Einstellungen auf diesem Gerät) */
  hier: { werte: Partial<Record<PersonEinstellung, string>>; global: PersonEinstellung[] };
}

/** PUT /api/konto/einstellungen: `fach` null = alle Fächer („wie-alle“ heißt dort: nicht festgelegt) */
export interface KontoEinstellungAenderung { schluessel: PersonEinstellung; fach: string | null; wert: EinstellungFachWahl }
