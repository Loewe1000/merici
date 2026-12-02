/**
 * Alle Einträge der neuen Bücher und Kapitel (Jahrgang 9 bis Q2), je Kapitel eine Datei in diesem Ordner. Die Reihenfolge
 * hier ist die Reihenfolge im Katalog. Ein neues Kapitel braucht seine Datei, einen Eintrag in dieser Liste und seinen
 * Platz in ../gliederung.ts.
 */
import type { Katalogeintrag } from "../katalog";
import { JG9_1_EINTRAEGE } from "./jg9-1-informatiksysteme";
import { JG9_2_EINTRAEGE } from "./jg9-2-algorithmen";
import { JG9_3_EINTRAEGE } from "./jg9-3-sensoren-aktoren";
import { JG10_1_EINTRAEGE } from "./jg10-1-algorithmen-vertiefen";
import { JG10_2_EINTRAEGE } from "./jg10-2-netzwerke-internet";
import { JG10_3_EINTRAEGE } from "./jg10-3-internet-datenschutz";
import { CODIER_1_NEU_EINTRAEGE } from "./codier-1-kodierungen-neu";
import { CODIER_2_EINTRAEGE } from "./codier-2-kryptologie";
import { CODIER_3_EINTRAEGE } from "./codier-3-textprogrammierung";
import { Q1_1_EINTRAEGE } from "./q1-1-datenanalyse-ki";
import { Q1_2_EINTRAEGE } from "./q1-2-datenbanken";
import { Q2_1_EINTRAEGE } from "./q2-1-automaten";
import { Q2_2_EINTRAEGE } from "./q2-2-oop";
import { Q2_3_EINTRAEGE } from "./q2-3-sortieren-datenstrukturen";

export const KAPITEL_EINTRAEGE: readonly Katalogeintrag[] = [
  ...JG9_1_EINTRAEGE,
  ...JG9_2_EINTRAEGE,
  ...JG9_3_EINTRAEGE,
  ...JG10_1_EINTRAEGE,
  ...JG10_2_EINTRAEGE,
  ...JG10_3_EINTRAEGE,
  ...CODIER_1_NEU_EINTRAEGE,
  ...CODIER_2_EINTRAEGE,
  ...CODIER_3_EINTRAEGE,
  ...Q1_1_EINTRAEGE,
  ...Q1_2_EINTRAEGE,
  ...Q2_1_EINTRAEGE,
  ...Q2_2_EINTRAEGE,
  ...Q2_3_EINTRAEGE,
];
