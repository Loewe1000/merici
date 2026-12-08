import mericiIcon from "./bilder/merici-icon.svg";
import "./merici-mark.css";

// Zeichen der Plattform Merici (Quelle: branding/merici-icon.svg), z. B. bei „Fach wechseln“ und unter der Anmeldung.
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
