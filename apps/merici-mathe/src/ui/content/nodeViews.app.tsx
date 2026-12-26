// Darstellungen für Inhaltsknoten, die nur dieses Fach kennt: in Mathe das Knobelbrett.
import { registerFachAnsicht } from "@schule/luecken/src/ui/content/fachAnsicht";
import { knobelKnoten } from "@schule/luecken/src/ui/knobel/anmelden";

registerFachAnsicht({ knoten: knobelKnoten });
