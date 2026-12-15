// Startseite der Verwaltung an der Wurzel: Block „Offen“ über den Bereichen. Er nennt, was auf eine Entscheidung wartet, mit Zahl und Link: Fälle in
// „Konten“ (Anträge auf Klassenleitung, Zweifelsfälle, zweite Bestätigungen, Meldungen), Freigaben in „Rollen“ und Neues in den Fächern. Plattform-Admins
// sehen alles, Fach-Admins den Teil ihrer Fächer, alle anderen nichts. Eine Quelle, die nicht antwortet, fehlt einfach; die Seite selbst zeigt den Grund.
import { useEffect, useState } from "react";
import { ChevronRight, CircleCheck } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import type { VerwaltungIch } from "../../shared/verwaltung-types";
import { verwaltungHref } from "./adressen";
import { rollenApi, VERWALTUNG_KONTO_QUELLE } from "./quelle";
import { offeneZeilen, type OffeneZahlen } from "./offen-logik";

/** Zahl einer Quelle; null, wenn sie nicht antwortet (auch ohne frische Anmeldung) */
const zahl = (p: Promise<number>): Promise<number | null> => p.catch(() => null);

async function ladeZahlen(ich: VerwaltungIch): Promise<OffeneZahlen> {
  const { kontoAdmin, klassenleitung } = VERWALTUNG_KONTO_QUELLE;
  const [rollen, ...konten] = await Promise.all([
    zahl(rollenApi.matrix().then((m) => m.freigaben.length)),
    ...(ich.plattformAdmin ? [
      zahl(kontoAdmin.vorschlaege().then((s) => s.gesamt)),
      zahl(kontoAdmin.antraege().then((s) => s.gesamt)),
      zahl(kontoAdmin.freigaben().then((f) => f.length)),
      ...(ich.menue.includes("klassenleitung") ? [zahl(klassenleitung.admin().then((d) => d?.antraege.length ?? 0))] : []),
    ] : []),
  ]);
  const bekannt = konten.filter((n): n is number => n !== null);
  return { konten: bekannt.length > 0 ? bekannt.reduce((a, b) => a + b, 0) : null, rollen: rollen ?? null, vollstaendig: rollen !== null && bekannt.length === konten.length };
}

export function Offen({ ich }: { ich: VerwaltungIch }) {
  const zustaendig = ich.plattformAdmin || ich.faecher.some((f) => f.status === "ok" && f.admin);
  const [zahlen, setZahlen] = useState<OffeneZahlen | null>(null);
  useEffect(() => {
    if (!zustaendig) return;
    let weg = false;
    void ladeZahlen(ich).then((z) => { if (!weg) setZahlen(z); });
    return () => { weg = true; };
  }, [ich, zustaendig]);
  if (!zustaendig) return null;
  const zeilen = offeneZeilen(ich, zahlen, fachName);
  const ziel = { konten: verwaltungHref.konten(), rollen: verwaltungHref.rollen(), faecher: verwaltungHref.faecher() };
  return (
    <section className="section admin-area vw-offen" aria-labelledby="vw-offen">
      <h2 id="vw-offen" className="section-title">Offen</h2>
      {zeilen.length > 0 && (
        <ul className="list">
          {zeilen.map((z) => (
            <li key={z.text} className="row compact">
              <span className="row-icon"><span className="vw-offen-zahl tabs-count">{z.zahl}</span></span>
              <span className="row-main">
                <a className="row-title row-link" href={"fach" in z.ziel ? verwaltungHref.fach(z.ziel.fach) : ziel[z.ziel.seite]}>{z.text}</a>
                {z.meta && <span className="row-meta">{z.meta}</span>}
              </span>
              <span className="row-status" />
              <ChevronRight size={18} aria-hidden="true" className="muted" />
            </li>
          ))}
        </ul>
      )}
      {!zahlen && zeilen.length === 0 && <p className="muted" role="status">Wird geladen …</p>}
      {zahlen && zeilen.length === 0 && (zahlen.vollstaendig
        ? <p className="muted vw-offen-leer"><CircleCheck size={18} aria-hidden="true" /> Zurzeit wartet nichts auf eine Entscheidung.</p>
        : <p className="muted">Die offenen Fälle lassen sich gerade nicht vollständig lesen. Die Bereiche darunter zeigen den Grund.</p>)}
    </section>
  );
}
