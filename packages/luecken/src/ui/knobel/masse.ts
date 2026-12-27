// Am Handy im Hochformat bekommt das Brett so viel Höhe, dass Karten, Kästchen, Punkte und Knöpfe groß genug bleiben (dann lieber ein Stück scrollen).
import type { CSSProperties } from "react";
import { nurKnoepfe, type Brett } from "../../content/knobel";
import { bildHoehe, handyHoehe } from "./ansichten";
import "./weitere-ansichten";
import { lampenMasse, randPlatz } from "./FaerbenTeile";
import { kartenMasse, schmalesBrett } from "./KartenAnsicht";

/** Höhe am Handy (Breite 340 bis 400 px) für Zahlenbretter, nach Bild */
const ZAHLEN: Record<string, number> = { maschine: 610, teich: 380, wuerfel: 400, folge: 460, automat: 670 };

/** Werte für bretter.css: --bb und --bh = Breite und Höhe in Einheiten, --bz = feste Höhe */
export function mindestMasse(brett: Brett, zettel = 0): CSSProperties | undefined {
  const eigene = handyHoehe(brett);
  if (eigene !== undefined) return hoehe(eigene);
  // Bruchfelder bzw. eigenes Bild über den Feldern: Felder und Tasten, dazu das Bild und der Zettel
  const bild = bildHoehe(brett);
  if (brett.art === "zahlen" && (brett.gruppen || bild !== undefined)) return hoehe((brett.felder.every((f) => nurKnoepfe(f) || f.fest !== undefined) ? 150 : 262) + (brett.gruppen?.some((g) => typeof g === "object" && "bruch" in g) ? 30 : 0) + (bild === undefined ? 0 : bild + 16) + (zettel ? 64 + Math.min(4, zettel) * 38 : 0));
  if (brett.art === "karten") {
    const m = kartenMasse(schmalesBrett(brett));
    return { "--bb": m.breite.toFixed(2), "--bh": m.hoehe.toFixed(2) } as CSSProperties;
  }
  if (brett.art === "zahlen") return { "--bz": `${(ZAHLEN[brett.bild?.art ?? ""] ?? 250) + (brett.bild?.art === "teich" && brett.felder[0].stell === "schalter" && (brett.felder[0].von ?? 0) < 0 ? 48 : 0)}px` } as CSSProperties;
  // Kästchen und Gitterpunkte: 44 px von einem zum nächsten, soweit die Breite reicht
  if (brett.art === "faerben" && brett.lampen) return hoehe((brett.zeilen + lampenMasse(brett).hoehe) * 46 + 8);
  if (brett.art === "faerben" && brett.farben === 1 && !brett.schilder) return hoehe((brett.zeilen + randPlatz(brett).unten) * 45 + (brett.rand || brett.reihen ? 8 : 0) + (brett.zeigt === "rechtecke" ? 64 : brett.kreuz || brett.wechsel ? 46 : 0));
  if (brett.art === "faerben" && brett.reihen && !brett.schilder) return hoehe((brett.zeilen + randPlatz(brett).unten) * 46 + 8 + 64);
  if (brett.art === "punkte" && !brett.wege) {
    const gitter = (brett.yMax + (brett.achsen ? 1.35 : 0.9)) * 44, sucht = brett.vierecke?.sucht?.length ?? 0;
    return hoehe(Math.max(gitter + ((brett.hoechstens ?? 0) > 1 ? 36 : 0), sucht * 47));
  }
  // Schatzkarte: so breit wie das Handy, darunter je zwei Orte eine Zeile
  if (brett.art === "punkte") return hoehe(((brett.yMax + 1.12) * 350) / (brett.xMax + 1.12) + Math.ceil((brett.fest?.length ?? 0) / 2) * 52 + 8);
  return undefined;
}
const hoehe = (px: number) => ({ "--bz": `${Math.ceil(px)}px` }) as CSSProperties;
