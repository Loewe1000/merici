// Verwaltung an der Wurzel → „Schuljahr“ (Paket 18.5): was zum Wechsel des Schuljahres offen ist, je Punkt ein Satz und der Link zur Seite, auf der man es
// erledigt. Nur lesend (GET /api/verwaltung/schuljahr), nur Plattform-Admins. Gedruckt erscheint dieselbe Liste ohne Links und Knöpfe.
import { useEffect, useState } from "react";
import { ChevronRight, CircleAlert, CircleCheck, CircleHelp, Printer } from "lucide-react";
import type { SchuljahrPunkt, SchuljahrStand } from "../../shared/verwaltung-types";
import { klassenName } from "../AdminKlassenleitung";
import { datumVoll } from "../uebersicht/text";
import { ErrorBox, Loading } from "../common";
import { schuljahrLaden } from "./quelle";
import { geordnet, linkText, punktSatz, PUNKT_TITEL, PUNKT_ZIEL, schuljahrName, STAND_TEXT } from "./schuljahr-text";

const SYMBOL: Record<SchuljahrPunkt["stand"], typeof CircleCheck> = { offen: CircleAlert, "nicht-pruefbar": CircleHelp, erledigt: CircleCheck };

/** Die Liste allein (exportiert für Tests) */
export function SchuljahrListe({ stand, heute = Date.now() }: { stand: SchuljahrStand; /** Tag der Abfrage (ms), steht als „Stand“ auch im Druck */ heute?: number }) {
  const punkte = geordnet(stand.punkte);
  const offen = punkte.filter((p) => p.stand === "offen").length;
  const erledigt = punkte.filter((p) => p.stand === "erledigt");
  const liste = (teil: readonly SchuljahrPunkt[]) => teil.length > 0 && (
      <ul className="list">
        {teil.map((p) => {
          const Symbol = SYMBOL[p.stand];
          const ziel = PUNKT_ZIEL[p.schluessel];
          return (
            <li key={p.schluessel} className={`row compact vw-sj-punkt vw-sj-${p.stand}`}>
              <span className="row-icon"><Symbol size={20} aria-hidden="true" /></span>
              <span className="row-main">
                <span className="row-title">{PUNKT_TITEL[p.schluessel]}{p.stand !== "erledigt" && <> <span className="vw-sj-stand">{STAND_TEXT[p.stand]}</span></>}</span>
                <span className="row-meta">{punktSatz(p, stand)}</span>
                {p.klassen && p.klassen.length > 0 && <span className="row-meta">{p.klassen.map(klassenName).join(", ")}</span>}
              </span>
              <a className="vw-sj-link no-print" href={ziel.href}>{linkText(p)}<ChevronRight size={16} aria-hidden="true" /></a>
            </li>
          );
        })}
      </ul>
  );
  return (
    <section className="section vw-schuljahr" aria-labelledby="vw-schuljahr">
      <p className="vw-sj-druckkopf">Merici Verwaltung, Schuljahr {schuljahrName(stand.schuljahr)}, gedruckt am {datumVoll(Date.now())}</p>
      <h2 id="vw-schuljahr" className="section-title">{schuljahrName(stand.schuljahr)}</h2>
      <p className="muted">
        <strong className="vw-sj-summe">{offen === 0 ? "Kein Punkt ist offen." : offen === 1 ? "Ein Punkt ist offen." : `${offen} Punkte sind offen.`}</strong> Stand: {datumVoll(heute)}. Klassen und Versetzung kommen aus dem Schulkonto, hier ist dafür nichts zu tun.
      </p>
      {liste(punkte.filter((p) => p.stand !== "erledigt"))}
      {erledigt.length > 0 && <><h3 className="vw-sj-titel">Erledigt</h3>{liste(erledigt)}</>}
    </section>
  );
}

export function SchuljahrSeite() {
  const [stand, setStand] = useState<SchuljahrStand | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [runde, setRunde] = useState(0);
  useEffect(() => {
    let weg = false;
    schuljahrLaden()
      .then((d) => { if (!weg) { setStand(d); setFehler(null); } })
      .catch((e: unknown) => { if (!weg) setFehler(e instanceof Error ? e.message : "Der Stand ist gerade nicht lesbar."); });
    return () => { weg = true; };
  }, [runde]);
  if (fehler) return <ErrorBox message={fehler} onRetry={() => setRunde((n) => n + 1)} />;
  if (!stand) return <Loading />;
  return (
    <>
      <SchuljahrListe stand={stand} />
      <p className="no-print"><button type="button" className="button small secondary" onClick={() => window.print()}><Printer size={16} aria-hidden="true" /> Drucken</button></p>
    </>
  );
}
