// Karte „− deine Zahl“: zieht ab, womit das Kind angefangen hat
import type { AufdruckProps } from "./ansichten";
import "./rechenreihe.css";

export default function EigenezahlAufdruck(_: AufdruckProps) { return <span className="knb-aufdruck"><b>−</b><i>deine</i><i>Zahl</i></span>; }
