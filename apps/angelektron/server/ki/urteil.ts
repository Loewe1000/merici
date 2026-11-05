// Urteil über eine Freitext-Antwort „Nenne ein Gerät“: Vorfilter → feste Liste → Wissensbasis → KI. Nie „offen“ fürs Kind.
// Die Wissensbasis (Datenbank) und der KI-Anbieter werden hereingereicht, dieser Baustein kennt keine Datenbank.
import type { EnergyForm } from "../../src/content/types.ts";
import { bereinige, vorfilter, TEXT_NICHT_PRUEFBAR, TEXT_OFFEN_LEHRKRAFT, TEXT_OFFEN_MEHRDEUTIG, TEXT_UNPLAUSIBEL } from "../../src/content/physik/freitext-vorfilter.ts";
import { datenVon, findeGeraet, geraetVonKennung, lebensmittelDaten, normalisiere, offenerFall, pruefeFrageDaten, textPasstNicht, type Frage, type GeraetDaten, type Pruefung } from "../../src/content/physik/geraete-wissen.ts";
import type { KiAnbieter, KiEinordnung } from "./anbieter.ts";

export interface Ruling {
  v: "richtig" | "falsch" | "offen";
  src: "liste" | "wissen" | "ki" | "lehrkraft" | "auswahl";
  text?: string;
  kennung?: string;
}

/** Eintrag der Wissensbasis auf dem Server (von der Lehrkraft bestätigte Einordnung eines Namens) */
export interface WissenEintrag {
  kennung?: string;
  istGeraet: boolean;
  eingang: EnergyForm | null;
  ziel: EnergyForm[];
  umgebung: EnergyForm[];
  speicher?: EnergyForm;
}

export interface UrteilHilfen {
  /** Suche in der Wissensbasis; `schluessel` ist normalisiere(name) */
  wissen?: (schluessel: string, name: string) => WissenEintrag | null | Promise<WissenEintrag | null>;
  ki?: KiAnbieter;
  /** normalisiertes Wort, zu dem das Kind beim letzten Versuch schon den Plausibilitätshinweis bekam */
  unplausibelVorher?: string | null;
  /** nur für das Prüfskript: Liste und Wissensbasis überspringen, um die KI allein zu messen */
  ohneListe?: boolean;
}

export interface Urteil {
  /** null, wenn nur ein Hinweis kommt (kein Versuch) */
  ruling: Ruling | null;
  /** Hinweis ohne Urteil (Form, Satz, unplausibles Wort beim ersten Mal) */
  hinweis?: string;
  /** zählt als Versuch? (Hinweise zählen nicht) */
  zaehlt: boolean;
  /** normalisiertes Wort, das als unplausibel gemeldet wurde; der Aufrufer reicht es beim nächsten Versuch zurück */
  unplausibel?: string;
  /** kein Urteil, aber die Lehrkraft soll den Eintrag sehen (KI aus, Ausfall oder unbrauchbare Antwort) */
  fuerLehrkraft?: boolean;
  /** Einordnung der KI, wenn eine gefragt wurde (zum Speichern/Protokollieren) */
  einordnung?: KiEinordnung;
}

const DATEN_ZU_RULING = (p: Pruefung, src: Ruling["src"], kennung?: string): Ruling =>
  ({ v: p.richtig ? "richtig" : "falsch", src, text: p.text, ...(kennung ? { kennung } : {}) });

function wissenZuDaten(w: WissenEintrag, name: string): GeraetDaten {
  const g = w.kennung ? geraetVonKennung(w.kennung) : null;
  return g ? datenVon(g) : { name, eingang: w.eingang, ziel: w.ziel, umgebung: w.umgebung, speicher: w.speicher };
}

function kiZuDaten(e: KiEinordnung, name: string): GeraetDaten {
  return { name, eingang: e.eingang ?? null, ziel: e.ziel ?? [], umgebung: e.umgebung ?? [], ...(e.speicher ? { speicher: e.speicher } : {}) };
}

export async function beurteile(eingabe: string, frage: Frage, hilfen: UrteilHilfen = {}): Promise<Urteil> {
  const name = bereinige(eingabe);
  const treffer = hilfen.ohneListe ? null : findeGeraet(name);

  // 0. Lebensmittel: Speicher für chemische Energie (wie auf dem Gerät des Kindes)
  const essen = treffer || hilfen.ohneListe ? null : lebensmittelDaten(name);
  if (essen) return { ruling: DATEN_ZU_RULING(pruefeFrageDaten(frage, essen), "liste"), zaehlt: true };

  // 1. Vorfilter (Liste zählt als „bekannt“: dann keine Plausibilitäts- und Abweisprüfung)
  const vf = vorfilter(name, () => treffer !== null);
  if (!vf.ok) {
    if (vf.code === "kein_geraet") return { ruling: { v: "falsch", src: "liste", text: textPasstNicht(frage) }, zaehlt: true };
    if (vf.code === "unplausibel") {
      const schluessel = normalisiere(name);
      // zweites Mal dasselbe Wort: weiter zur KI, aber nicht mehr über die Liste
      if (!hilfen.unplausibelVorher || hilfen.unplausibelVorher !== schluessel) return { ruling: null, hinweis: vf.text, zaehlt: false, unplausibel: schluessel };
    } else {
      return { ruling: null, hinweis: vf.text, zaehlt: false };
    }
  }

  // 1b. offene Fälle (mehrdeutiger Name, Grenzfall des Modells): kein Urteil, die Lehrkraft sieht den Eintrag, für das Kind kein Versuch
  const offen = hilfen.ohneListe ? null : offenerFall(name, frage);
  if (offen) return { ruling: null, hinweis: offen.art === "mehrdeutig" ? TEXT_OFFEN_MEHRDEUTIG : TEXT_OFFEN_LEHRKRAFT, zaehlt: false, fuerLehrkraft: true };

  // 2. feste Liste
  if (treffer) {
    const g = geraetVonKennung(treffer.kennung);
    if (g) return { ruling: DATEN_ZU_RULING(pruefeFrageDaten(frage, datenVon(g)), "liste", g.id), zaehlt: true };
  }

  // 3. Wissensbasis
  if (!hilfen.ohneListe && hilfen.wissen) {
    const w = await hilfen.wissen(normalisiere(name), name);
    if (w) {
      if (!w.istGeraet) return { ruling: { v: "falsch", src: "wissen", text: textPasstNicht(frage), kennung: w.kennung }, zaehlt: true };
      return { ruling: DATEN_ZU_RULING(pruefeFrageDaten(frage, wissenZuDaten(w, name)), "wissen", w.kennung), zaehlt: true };
    }
  }

  // 4. KI für alles Unbekannte (Geräte und Speicher). Das Kind bekommt immer sofort eine Rückmeldung: jede vollständige Antwort
  //    wird gewertet (unsichere stehen für die Lehrkraft zum Nachprüfen bereit); ohne brauchbare Antwort kommt ein Hinweis, der
  //    nicht als Versuch zählt, und der Eintrag landet trotzdem bei der Lehrkraft.
  const ohneAntwort = (einordnung?: KiEinordnung): Urteil => ({ ruling: null, hinweis: TEXT_NICHT_PRUEFBAR, zaehlt: false, fuerLehrkraft: true, ...(einordnung ? { einordnung } : {}) });
  if (!hilfen.ki) return ohneAntwort();
  let einordnung: KiEinordnung;
  try {
    einordnung = await hilfen.ki.einordnen(name);
  } catch {
    return ohneAntwort();
  }
  if (einordnung.status !== "ok" || einordnung.istGeraet === undefined) return ohneAntwort(einordnung);
  // Buchstabensalat: nur der Hinweis, keine fachliche Erklärung zu Unsinn (kein Versuch; ein erneutes Tippen führt wieder hierher)
  if (einordnung.keinWort && !einordnung.istGeraet) return { ruling: null, hinweis: TEXT_UNPLAUSIBEL, zaehlt: false, einordnung };
  // mehrdeutiger Name, oder bei einer Speicherfrage ein Ding, das die Energie nur in einem bestimmten Zustand hat (hochgehobene Murmel): offen für die Lehrkraft
  if (einordnung.offenGrund === "mehrdeutig") return { ruling: null, hinweis: TEXT_OFFEN_MEHRDEUTIG, zaehlt: false, fuerLehrkraft: true, einordnung };
  if (einordnung.offenGrund === "zustand" && frage.art === "speicher") return { ruling: null, hinweis: TEXT_OFFEN_LEHRKRAFT, zaehlt: false, fuerLehrkraft: true, einordnung };
  if (!einordnung.istGeraet) return { ruling: { v: "falsch", src: "ki", text: textPasstNicht(frage) }, zaehlt: true, einordnung };
  const daten = kiZuDaten(einordnung, name);
  if (daten.speicher === undefined && (!daten.eingang || !daten.ziel.length)) return ohneAntwort(einordnung);
  return { ruling: DATEN_ZU_RULING(pruefeFrageDaten(frage, daten), "ki"), zaehlt: true, einordnung };
}
