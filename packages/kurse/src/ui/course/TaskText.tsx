import { localizeText } from "../../course/commandNames";
import { useCommandLanguage } from "../../course/useCommandLanguage";
import { figurText } from "../../course/figur";
import { useFigur } from "../../course/useFigur";

/**
 * Aufgabentext; die Karte kürzt ihn auf drei Zeilen und bietet „Mehr“ an, der Text bleibt vollständig im Dokument.
 * Nennt ein Text einen Befehl mit Klammer (`vorwaerts()`), erscheint er in der gewählten Befehlssprache.
 */
export default function TaskText({ text }: { text: string }) {
  const names = useCommandLanguage();
  const figur = useFigur();
  return <span className="task-main">{figurText(localizeText(text, names), figur)}</span>;
}
