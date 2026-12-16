// Hinweis „Physik ist gerade nicht erreichbar.“: auf allen Seiten der Verwaltung mit Daten der Fächer gleich gestaltet (Startseite, Fach-Verwaltung,
// Rollen, Mein Zugang, Konten, Klassen und Kinder). `folge` sagt, was das für die Zahlen oder Knöpfe darunter heißt, mit den Namen der Fächer.
import { CloudOff } from "lucide-react";
import { aufzaehlung } from "../../shared/aufzaehlung";
import { fachName } from "../../shared/konto-types";
import "./ausfall.css";

export const ausfallText = (faecher: readonly string[]): string =>
  `${aufzaehlung(faecher.map(fachName))} ${faecher.length === 1 ? "ist" : "sind"} gerade nicht erreichbar.`;

export function AusfallHinweis({ faecher, folge, neuLaden }: { faecher: readonly string[]; folge?: (namen: string) => string; /** Knopf „Neu laden“ */ neuLaden?: () => void }) {
  if (faecher.length === 0) return null;
  return (
    <div className="notice vw-ausfall" role="status">
      <CloudOff size={20} aria-hidden="true" />
      <p><strong>{ausfallText(faecher)}</strong>{folge ? ` ${folge(aufzaehlung(faecher.map(fachName)))}` : ""}</p>
      {neuLaden && <button type="button" className="button small secondary" onClick={neuLaden}>Neu laden</button>}
    </div>
  );
}
