// Meldung aus einem Kurs oder Spiel: statt der Aufgabe stehen Kurs und Level mit Link zum Ausprobieren und die Angaben zum Nachstellen.
import { ExternalLink } from "lucide-react";
import { GERAET_LABEL, kursLink, type ReportKurs } from "../../shared/reports";
import "./kurs-stelle.css";

export function KursStelle({ kurs, route, kurz = false }: { kurs: ReportKurs; route?: string; /** Kinderansicht: nur Kurs und Level */ kurz?: boolean }) {
  const angaben: [string, string | undefined][] = [
    [kurs.art === "spiel" ? "Spiel" : "Kurs", kurs.titel],
    ["Level", kurs.level?.titel],
    ...(kurz ? [] : [
      ["Gerät", kurs.geraet && GERAET_LABEL[kurs.geraet]],
      ["Fenster", kurs.fenster && `${kurs.fenster.w} × ${kurs.fenster.h}`],
      ["Version", kurs.version],
    ] as [string, string | undefined][]),
  ];
  return (
    <section className="kurs-stelle" aria-label="Gemeldete Stelle">
      <dl>{angaben.map(([name, wert]) => wert && <div key={name}><dt>{name}</dt><dd>{wert}</dd></div>)}</dl>
      {!kurz && kurs.stand && (
        <div className="kurs-stelle-stand">
          <p>{kurs.art === "spiel" ? "Spielstand" : "Stand"} beim Melden</p>
          <pre>{kurs.stand}</pre>
        </div>
      )}
      <a className="button secondary small" href={kursLink(kurs, route)}><ExternalLink size={18} aria-hidden="true" /> {kurz ? (kurs.level ? "Level öffnen" : "Öffnen") : "Ausprobieren"}</a>
    </section>
  );
}
