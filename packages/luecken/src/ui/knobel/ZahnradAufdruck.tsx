// Karte „Zahnrad“: ein Rad mit so vielen Zähnen, wie daraufsteht; größere Räder sind auch auf der Karte größer.
import type { AufdruckProps } from "./ansichten";
import { zahnradPfad } from "./zahnrad";
import "./getriebe.css";

export default function ZahnradAufdruck({ karte }: AufdruckProps) {
  const z = karte.wert ?? 12, r = 27 + (z / 48) * 15;
  return <><svg className="kb-radkarte" viewBox="-50 -50 100 100" aria-hidden="true"><path d={zahnradPfad(z, r / (z + 1.5))} /></svg><span className="knb-aufdruck">{karte.text}</span></>;
}
