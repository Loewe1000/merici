// Zahlenfeld als Knopf mit Beschriftung darüber, für eigene Formen des Zahlenbretts: antippen wählt es für das Ziffernpult, ein festes Feld hat ein Schloss.
import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import type { StandVon, ZahlenBrett } from "../../content/knobel";
import type { Feldwahl } from "./ZahlenPult";
import "./werteknopf.css";

/** vor, nach = Zeichen vor und hinter der Zahl; titel = kleine Beschriftung darüber; frei = darf man es gerade antippen? */
export function Werteknopf({ brett, stand, feld, wahl, frei, titel, vor, nach, markiert, klasse = "", children }: { brett: ZahlenBrett; stand: StandVon<ZahlenBrett>; feld: number; wahl: Feldwahl; frei: boolean; titel?: ReactNode; vor?: ReactNode; nach?: ReactNode; markiert?: boolean; klasse?: string; /** statt der Zahl, z. B. ein Bruch */ children?: ReactNode }) {
  const f = brett.felder[feld], text = stand.texte[feld], fest = f.fest !== undefined, name = `${f.titel ?? f.name}: ${text || "leer"}${f.einheit && text ? ` ${f.einheit}` : ""}${fest ? ", fest" : ""}`;
  const inhalt = <>{titel && <small>{titel}</small>}<span className="wert">{children ?? <>{vor}<b className={text ? "" : "leer"}>{text || "?"}</b>{nach}</>}</span>{fest && <Lock aria-hidden="true" />}</>;
  const alle = `knb-werteknopf ${klasse}${markiert ? " markiert" : ""}`;
  return fest || !frei ? <span className={`${alle}${fest ? " fest" : ""}`} role="img" aria-label={name}>{inhalt}</span>
    : <button type="button" className={alle + (wahl.aktiv === feld ? " aktiv" : "")} aria-pressed={wahl.aktiv === feld} aria-label={name} onClick={() => wahl.waehle(feld)} data-keep-enter>{inhalt}</button>;
}
