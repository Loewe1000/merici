// Klasse 7 · Kapitel 2 Prozent- und Zinsrechnung
// 2.1 Grundbegriffe · 2.2 Prozentwert · 2.3 Grundwert · 2.4 Prozentsatz · Streifzug Prozentuale Veränderungen
// 2.5 Zinsrechnung · Streifzug Zinseszins. Siehe docs/AUFGABEN-LEITFADEN.md.
//
// Intern ganzzahlig: Geld in Cent, Prozentsätze in Zehnteln (pt = p · 10) bzw. als ganze Zahl.
// Zinsen werden kaufmännisch auf Cent gerundet (ab 5 an der dritten Stelle nach dem Komma wird aufgerundet, so im Unterricht).
// Jahreszinsen, keine Monats-/Tageszinsen (Buch S. 59–62).

import type { BlockDef } from "../types";
import { block } from "./f7-k2-basis";
import { begriffe, anteilFigur, bequemeSaetze, ueberschlag, plausibel, jeDesto } from "./f7-k2-grundbegriffe";
import { prozentwertDreisatz, prozentwertFormel, prozentwertKopf, prozentwertSach, prozentwertMehrere } from "./f7-k2-prozentwert";
import { grundwertDreisatz, grundwertFormel, grundwertKopf, grundwertSach, grundwertFehler } from "./f7-k2-grundwert";
import { prozentsatzDreisatz, prozentsatzFormel, prozentsatzBruch, prozentsatzEinheiten, prozentsatzSach, prozentsatzVergleichen } from "./f7-k2-prozentsatz";
import { umAuf, neuerWert, veraendProzentsatz, ursprungswert, nacheinander } from "./f7-k2-veraenderung";
import { neuerWertDreisatz, neuerWertFormel, veraendProzentsatzDreisatz, veraendProzentsatzFormel, ursprungswertDreisatz, ursprungswertFormel } from "./f7-k2-veraenderung-verfahren";
import { zinsBegriffe, jahreszinsen, zinssatz, zinsKapital, kontostand, angebote } from "./f7-k2-zins";
import { jahreszinsenDreisatz, jahreszinsenFormel, zinssatzDreisatz, zinssatzFormel, kapitalDreisatz, kapitalFormel } from "./f7-k2-zins-verfahren";
import { zzTabelle, zzFaktor, zzVerdopplung } from "./f7-k2-zinseszins";
import { darstellungen, faktor } from "./f7-k2-darstellung-faktor";

// ===========================================================================

export const f7ProzentBlocks: BlockDef[] = [
  block("pgrund-begriffe", begriffe),
  block("pgrund-anteil-figur", anteilFigur),
  block("pgrund-bequeme-saetze", bequemeSaetze),
  block("pgrund-darstellungen", darstellungen),
  block("pgrund-ueberschlag", ueberschlag),
  block("pgrund-plausibel", plausibel),
  block("pgrund-je-desto", jeDesto),
  block("prozentwert-dreisatz", prozentwertDreisatz),
  block("prozentwert-formel", prozentwertFormel),
  block("prozentwert-kopf", prozentwertKopf),
  block("prozentwert-sachaufgabe", prozentwertSach),
  block("prozentwert-mehrere", prozentwertMehrere),
  block("grundwert-dreisatz", grundwertDreisatz),
  block("grundwert-formel", grundwertFormel),
  block("grundwert-kopf", grundwertKopf),
  block("grundwert-sachaufgabe", grundwertSach),
  block("grundwert-fehler", grundwertFehler),
  block("prozentsatz-dreisatz", prozentsatzDreisatz),
  block("prozentsatz-formel", prozentsatzFormel),
  block("prozentsatz-bruch", prozentsatzBruch),
  block("prozentsatz-einheiten", prozentsatzEinheiten),
  block("prozentsatz-sachaufgabe", prozentsatzSach),
  block("prozentsatz-vergleichen", prozentsatzVergleichen),
  block("pveraend-um-auf", umAuf),
  block("pveraend-faktor", faktor),
  block("pveraend-neuer-wert", neuerWert),
  block("pveraend-neuer-wert-dreisatz", neuerWertDreisatz),
  block("pveraend-neuer-wert-formel", neuerWertFormel),
  block("pveraend-prozentsatz", veraendProzentsatz),
  block("pveraend-prozentsatz-dreisatz", veraendProzentsatzDreisatz),
  block("pveraend-prozentsatz-formel", veraendProzentsatzFormel),
  block("pveraend-ursprungswert", ursprungswert),
  block("pveraend-ursprungswert-dreisatz", ursprungswertDreisatz),
  block("pveraend-ursprungswert-formel", ursprungswertFormel),
  block("pveraend-nacheinander", nacheinander),
  block("zins-begriffe", zinsBegriffe),
  block("zins-jahreszinsen", jahreszinsen),
  block("zins-jahreszinsen-dreisatz", jahreszinsenDreisatz),
  block("zins-jahreszinsen-formel", jahreszinsenFormel),
  block("zins-zinssatz", zinssatz),
  block("zins-zinssatz-dreisatz", zinssatzDreisatz),
  block("zins-zinssatz-formel", zinssatzFormel),
  block("zins-kapital", zinsKapital),
  block("zins-kapital-dreisatz", kapitalDreisatz),
  block("zins-kapital-formel", kapitalFormel),
  block("zins-kontostand", kontostand),
  block("zins-angebote-vergleichen", angebote),
  block("zinseszins-tabelle", zzTabelle),
  block("zinseszins-faktor", zzFaktor),
  block("zinseszins-verdopplung", zzVerdopplung),
];
