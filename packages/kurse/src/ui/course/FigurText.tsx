import { figurText } from "../../course/figur";
import { useFigur } from "../../course/useFigur";

/**
 * Ein Text, der die Figur nennt (Nutrotto oder Nutrina, mit Pronomen-Platzhaltern wie {er}); rendert neu, wenn die Figur
 * wechselt. Für Attribute (aria-label, title) `useFigur()` und `figurText` verwenden.
 */
export default function FigurText({ children }: { children: string }) {
  const figur = useFigur();
  return <>{figurText(children, figur)}</>;
}
