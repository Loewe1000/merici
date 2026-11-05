// Einstufung der Hilfsmittel je Übung und Stufe (ohne Eintrag = ohne Hilfsmittel; bei Objekten fehlende Stufe = ohne).
// Quelle der Wahrheit für src/content/tools.ts. Beim Anlegen einer neuen Übung mit Taschenrechner-Bedarf hier eintragen;
// der Selbsttest (lint.selftest.ts) meldet Widersprüche zwischen Aufgabentext und Einstufung.
import type { ToolEntry } from "@schule/luecken/src/content/tools";
import { PHY12_TOOLS } from "./jg12-tools";

export const TOOLS_TABLE: Record<string, ToolEntry> = { ...PHY12_TOOLS };
