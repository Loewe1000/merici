// Meldet das Fluss-Brett für Nim an. Der gemeinsame Spielbereich meldet beim Laden sein einfaches Brett an, darum wird er
// hier zuerst geladen und das Mathe-Brett danach angemeldet (überschreibt das alte).
import "@schule/kern/src/ui/spiele/SpielBereich";
import { registriereSpielUi } from "@schule/kern/src/ui/spiele/registry";
import { NimFluss } from "./NimFluss";
import { NimVorschau } from "./zug-vorschauen";

registriereSpielUi("nim-zahlenstrahl", { brett: NimFluss as never, vorschau: NimVorschau });
