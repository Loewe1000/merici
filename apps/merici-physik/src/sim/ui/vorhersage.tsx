// Vorhersage-Phase: Solange das Kind seine Vorhersage noch nicht festgelegt hat, darf die Anzeige nichts verraten (Formeln, Zusammenhänge, Hilfs-Knöpfe, Erklärsätze).
// Der Player stellt die Phase hier bereit und setzt `data-vorhersage` auf sein Wurzelelement; sim.css blendet alles aus, was die Klasse `nach-vorhersage` trägt.
// Panels nutzen `useVorhersage()`, wenn sie eine Zeile in der Vorhersage anders (ohne Formel) darstellen müssen. Außerhalb von Vorhersage-Leveln ist der Wert immer false.
import { createContext, useContext } from "react";

export const VorhersageKontext = createContext(false);

export function useVorhersage(): boolean {
  return useContext(VorhersageKontext);
}
