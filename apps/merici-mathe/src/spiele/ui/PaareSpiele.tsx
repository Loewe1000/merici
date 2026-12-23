// Die drei Memory-Spiele (Einzelspiele): Bruch-Memory (Kl. 5/7, Leuchtturm), Darstellungs-Memory (Kl. 7/1, Sternenhimmel),
// Gleichungs-Memory (Kl. 8/1, Schatztruhe). Welt und Startbild werden unten angemeldet.
// Jedes Spiel erzeugt bei jedem Start neue Karten; die Rahmen (Stufenwahl, Sterne, „Nochmal“) macht SoloBereich.
import { useMemo, useState } from "react";
import { registriereSpielUi, type SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { bruchMemory } from "../paare-bruch";
import { gleichungsMemory } from "../paare-gleichung";
import { zuordnungsMemory } from "../paare-zuordnung";
import type { PaareAufgabe } from "../paare";
import { Paare } from "./Paare";
import { BruchVorschau, DarstellungsVorschau, GleichungsVorschau, type BuehnenArt } from "./PaareBuehne";
import { zufall } from "./runden";

/** Neue Karten je Start, Revanche und Wechsel zwischen allein und zu zweit */
function Memory({ stufe, onFertig, erzeuge, art, einheit }: SoloProps & { erzeuge: (stufe: 1 | 2 | 3, r: () => number) => PaareAufgabe; art: BuehnenArt; einheit: string }) {
  const [nr, setNr] = useState(0);
  const [duell, setDuell] = useState(false);
  const aufgabe = useMemo(() => erzeuge(stufe, zufall()), [stufe, nr, duell]);
  return <Paare key={`${nr}-${duell}`} aufgabe={aufgabe} art={art} stufe={stufe} einheit={einheit} onFertig={onFertig} duell={duell} onDuell={setDuell} onNeu={() => setNr((n) => n + 1)} />;
}

export const BruchMemory = (p: SoloProps) => <Memory {...p} erzeuge={bruchMemory} art="turm" einheit={p.stufe === 3 ? "Gruppen" : "Paare"} />;
export const DarstellungsMemory = (p: SoloProps) => <Memory {...p} erzeuge={zuordnungsMemory} art="himmel" einheit="Gruppen" />;
export const GleichungsMemory = (p: SoloProps) => <Memory {...p} erzeuge={gleichungsMemory} art="tresor" einheit="Gruppen" />;

registriereSpielUi("bruch-memory", { welt: "meer", vorschau: BruchVorschau });
registriereSpielUi("darstellungs-memory", { welt: "weltraum", vorschau: DarstellungsVorschau });
registriereSpielUi("gleichungs-memory", { welt: "werkstatt", vorschau: GleichungsVorschau });
