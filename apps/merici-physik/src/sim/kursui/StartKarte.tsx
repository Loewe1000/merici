// Einstieg in die Simulations-Kurse auf der Kind-Startseite: Karte „Simulations-Kurse“ mit „Weiter üben“ und Eintrag „Kurse“ in der Navigation.
// Beide erscheinen nur, wenn das Kind mindestens einen Kurs sehen darf (Freigaben vom Server). Wird nachgeladen (lazy), weil die Kursdaten groß sind.
import { ArrowRight } from "lucide-react";
import { kurseDesJahrgangs, type KursEintrag } from "../kurse";
import { useKursJahrgang } from "../../ui/jahrgang";
import { naechstesOffenes } from "./fortschritt";
import { filterJahrgang, kursSichtbar, offeneKapitel, sichtbareKapitel } from "./freigabe";
import { fortschrittSpeicher } from "./speicher";
import { useKurse } from "./useKurse";
import { KursBild } from "./KursBild";

interface Einstieg { sichtbar: KursEintrag[]; weiter: { kurs: KursEintrag; levelId: string; begonnen: boolean } | null }

function einstieg(zugang: Parameters<typeof kursSichtbar>[0], jahrgang: number | null): Einstieg {
  const speicher = fortschrittSpeicher();
  const sichtbar = kurseDesJahrgangs(filterJahrgang(zugang, jahrgang)).filter((k) => kursSichtbar(zugang, k) && sichtbareKapitel(zugang, k).some((c) => c.level.length > 0));
  let erster: Einstieg["weiter"] = null;
  for (const kurs of sichtbar) {
    const stand = speicher.lesen(kurs.id);
    const begonnen = Object.keys(stand).length > 0;
    const offen = naechstesOffenes(offeneKapitel(zugang, kurs), stand);
    if (!offen) continue;
    if (begonnen) return { sichtbar, weiter: { kurs, levelId: offen.levelId, begonnen: true } };
    erster ??= { kurs, levelId: offen.levelId, begonnen: false };
  }
  return { sichtbar, weiter: erster };
}

/** Für angemeldete Kinder mit Freigaben; sonst nichts (Gäste, Fehler, nichts freigegeben). Nur Kurse des Jahrgangs, den das Kind unter „Frei üben“ gewählt hat (sonst der seiner Klasse) */
function useEinstieg(grades: readonly number[]): Einstieg | null {
  const { laedt, zugang } = useKurse();
  const jahrgang = useKursJahrgang(grades);
  if (laedt || !zugang) return null;
  const e = einstieg(zugang, jahrgang);
  return e.sichtbar.length > 0 ? e : null;
}

export function KursStartKarte({ grades }: { grades: readonly number[] }) {
  const e = useEinstieg(grades);
  if (!e) return null;
  const anzahl = e.sichtbar.length;
  return (
    <section className="section" aria-labelledby="simkurs-heading">
      <h2 id="simkurs-heading" className="kid-h2">Simulations-Kurse</h2>
      <div className="kurs-start">
        <KursBild id={(e.weiter?.kurs ?? e.sichtbar[0]!).id} className="kurs-start-bild" />
        <div className="kurs-start-text">
          <strong>{e.weiter?.begonnen ? e.weiter.kurs.titel : "Experimentiere an virtuellen Versuchen"}</strong>
          <span>{anzahl === 1 ? "Ein Kurs wartet auf dich." : `${anzahl} Kurse warten auf dich.`}</span>
        </div>
        <div className="kurs-start-knoepfe">
          {e.weiter?.begonnen && <a className="button primary" href={`#/kurs/${e.weiter.kurs.id}/${e.weiter.levelId}`}>Weiter üben <ArrowRight size={18} aria-hidden="true" /></a>}
          <a className={"button " + (e.weiter?.begonnen ? "secondary" : "primary")} href="#/kurs">{e.weiter?.begonnen ? "Alle Kurse" : "Zu den Kursen"}</a>
        </div>
      </div>
    </section>
  );
}

/** Navigationseintrag „Kurse“ (gleiche Bedingung wie die Karte) */
export function KursNavLink({ grades, aktiv = false }: { grades: readonly number[]; aktiv?: boolean }) {
  const e = useEinstieg(grades);
  if (!e) return null;
  return <a className={"nav-link" + (aktiv ? " active" : "")} href="#/kurs" aria-current={aktiv ? "page" : undefined}>Kurse</a>;
}
