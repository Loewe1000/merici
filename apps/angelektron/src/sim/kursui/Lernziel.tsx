// Lernziel mit dem Anforderungsniveau als lesbarem Schild („Niveau erhöht“) statt des Kürzels „(eA)“ am Satzende
import { RichText } from "../../ui/content/richText";
import { niveauTeilen } from "./niveau";

export function Lernziel({ text }: { text: string }) {
  const t = niveauTeilen(text);
  return (
    <p className="kurs-lernziel">
      <strong>Lernziel:</strong> <RichText text={t.text} />
      {t.niveau && <> <span className="kurs-niveau">{t.niveau}</span></>}
    </p>
  );
}
