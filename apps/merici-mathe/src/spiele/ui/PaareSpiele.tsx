// Die drei Memory-Spiele (Einzelspiele): Bruch-Memory (Kl. 5/7), Darstellungs-Memory (Kl. 7/1), Gleichungs-Memory (Kl. 8/1).
// Jedes Spiel erzeugt bei jedem Start neue Karten; die Rahmen (Stufenwahl, Sterne, „Nochmal“) macht SoloBereich.
import { useMemo } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { bruchMemory } from "../paare-bruch";
import { gleichungsMemory } from "../paare-gleichung";
import { zuordnungsMemory } from "../paare-zuordnung";
import { Paare } from "./Paare";
import { zufall } from "./runden";

export function BruchMemory({ stufe, onFertig }: SoloProps) {
  const aufgabe = useMemo(() => bruchMemory(stufe, zufall()), [stufe]);
  return <Paare aufgabe={aufgabe} onFertig={onFertig} einheit={stufe === 3 ? "Gruppen" : "Paare"} />;
}

export function DarstellungsMemory({ stufe, onFertig }: SoloProps) {
  const aufgabe = useMemo(() => zuordnungsMemory(stufe, zufall()), [stufe]);
  return <Paare aufgabe={aufgabe} onFertig={onFertig} einheit="Gruppen" />;
}

export function GleichungsMemory({ stufe, onFertig }: SoloProps) {
  const aufgabe = useMemo(() => gleichungsMemory(stufe, zufall()), [stufe]);
  return <Paare aufgabe={aufgabe} onFertig={onFertig} einheit="Gruppen" />;
}
