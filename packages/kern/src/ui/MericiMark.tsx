import mericiIcon from "./bilder/merici-icon.svg";
import "./merici-mark.css";

// Zeichen der Plattform Merici (Quelle: branding/merici-icon.svg), z. B. unter der Anmeldung (im Menü der Lehrkraft steht bei „Fach wechseln“ ein Strichsymbol wie bei allen Einträgen).
// Die Fächer behalten ihr eigenes Logo (Profil der App).
export function MericiMark({ size = 18 }: { size?: number }) {
  return <img className="merici-mark" src={mericiIcon} width={size} height={size} alt="" aria-hidden="true" />;
}

/** Kleine Zeile „Merici“ mit Zeichen, unter der Anmeldung */
export function MericiZeile() {
  return (
    <p className="merici-zeile">
      <MericiMark size={20} />
      <span>Merici · Mathe, Physik, Informatik, Musik</span>
    </p>
  );
}
