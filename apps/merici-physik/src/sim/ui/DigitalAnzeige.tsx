// Digitalanzeige im Bedienfeld: dasselbe Bild wie am Gerät in der 3D-Szene, groß genug zum Ablesen. Der Text kommt fertig aus kern/geraete `anzeigeText`.
import "./sim.css";

export function DigitalAnzeige({ name, wert, einheit, zusatz }: {
  /** Name des Geräts („Zählgerät“, „Waage“) */
  name: string;
  /** Anzeige als Text mit Dezimalkomma; null: nichts gemessen (Striche) oder Bereich überschritten (`zusatz` sagt es) */
  wert: string | null;
  einheit: string;
  /** kurzer Hinweis darunter („Torzeit 10 s“, „Messbereich überschritten“) */
  zusatz?: string;
}) {
  return (
    <figure className="sim-digital">
      <figcaption>{name}</figcaption>
      <output aria-label={`${name}: ${wert === null ? "keine Anzeige" : `${wert} ${einheit}`}`}>
        <b>{wert ?? "– – –"}</b> <span>{einheit}</span>
      </output>
      {zusatz && <p>{zusatz}</p>}
    </figure>
  );
}
