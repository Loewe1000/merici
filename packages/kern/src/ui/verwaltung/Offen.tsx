// Startseite der Verwaltung an der Wurzel: Block „Offen“ über den Bereichen. Er nennt, was auf eine Entscheidung wartet, mit Zahl und Link: Fälle in
// „Konten“ (Zweifelsfälle, zweite Bestätigungen, Meldungen), Anträge auf Klassenleitung, Freigaben in „Rollen“ und Neues in den Fächern. Plattform-Admins
// sehen alles, Fach-Admins den Teil ihrer Fächer, alle anderen nichts. Ein Fach, das nicht antwortet, steht als Hinweis darüber und in den Zeilen als „nicht erreichbar“.
import { useEffect, useState } from "react";
import { ChevronRight, CircleCheck } from "lucide-react";
import { fachName } from "../../shared/konto-types";
import type { VerwaltungIch } from "../../shared/verwaltung-types";
import { verwaltungHref } from "./adressen";
import { rollenApi, VERWALTUNG_KONTO_QUELLE } from "./quelle";
import { AusfallHinweis } from "./Ausfall";
import { ausgefalleneFaecher, offeneZeilen, type OffeneZahlen } from "./offen-logik";

/** Zahl einer Quelle; null, wenn sie nicht antwortet (auch ohne frische Anmeldung) */
const zahl = (p: Promise<number>): Promise<number | null> => p.catch(() => null);

async function ladeZahlen(ich: VerwaltungIch): Promise<OffeneZahlen> {
  const { kontoAdmin, klassenleitung } = VERWALTUNG_KONTO_QUELLE;
  const mitAntraegen = ich.plattformAdmin && ich.menue.includes("klassenleitung");
  const [rollen, antraege, ...konten] = await Promise.all([
    zahl(rollenApi.matrix().then((m) => m.freigaben.length)),
    mitAntraegen ? zahl(klassenleitung.admin().then((d) => d?.antraege.length ?? 0)) : Promise.resolve(0),
    ...(ich.plattformAdmin ? [
      zahl(kontoAdmin.vorschlaege().then((s) => s.gesamt)),
      zahl(kontoAdmin.antraege().then((s) => s.gesamt)),
      zahl(kontoAdmin.freigaben().then((f) => f.length)),
    ] : []),
  ]);
  const bekannt = konten.filter((n): n is number => n !== null);
  return { konten: bekannt.length > 0 ? bekannt.reduce((a, b) => a + b, 0) : null, klassenleitung: antraege ?? null, rollen: rollen ?? null, vollstaendig: rollen !== null && antraege !== null && bekannt.length === konten.length };
}

export function Offen({ ich }: { ich: VerwaltungIch }) {
  const aus = ausgefalleneFaecher(ich);
  const zustaendig = ich.plattformAdmin || ich.faecher.some((f) => f.status === "ok" && f.admin);
  const [zahlen, setZahlen] = useState<OffeneZahlen | null>(null);
  useEffect(() => {
    if (!zustaendig) return;
    let weg = false;
    void ladeZahlen(ich).then((z) => { if (!weg) setZahlen(z); });
    return () => { weg = true; };
  }, [ich, zustaendig]);
  if (!zustaendig) return <AusfallHinweis faecher={aus} />;
  const zeilen = offeneZeilen(ich, zahlen);
  const ziel = { konten: verwaltungHref.konten(), klassenleitung: verwaltungHref.klassenleitung(), rollen: verwaltungHref.rollen(), faecher: verwaltungHref.faecher() };
  return (
    <section className="section admin-area vw-offen" aria-labelledby="vw-offen">
      <AusfallHinweis faecher={aus} folge={(n) => `Die Zahlen unten enthalten ${n} nicht.`} />
      <h2 id="vw-offen" className="section-title">Offen</h2>
      {zeilen.length > 0 && (
        <ul className="list">
          {zeilen.map((z) => (
            <li key={z.text} className="row compact">
              <span className="row-icon"><span className="vw-offen-zahl tabs-count">{z.zahl}</span></span>
              <span className="row-main">
                <a className="row-title row-link" href={"fach" in z.ziel ? verwaltungHref.fach(z.ziel.fach) : ziel[z.ziel.seite]}>{z.text}</a>
                {z.faecher && (z.faecher.length === 1 && !z.fehlt
                  ? <span className="row-meta">{fachName(z.faecher[0]!.fach)}</span>
                  : <span className="vw-offen-faecher">{z.faecher.map((f) => <a key={f.fach} href={verwaltungHref.fach(f.fach)}>{fachName(f.fach)} {f.zahl}</a>)}{z.fehlt?.map((f) => <span key={f} className="muted">{fachName(f)}: nicht erreichbar</span>)}</span>)}
              </span>
              <span className="row-status" />
              <ChevronRight size={18} aria-hidden="true" className="muted" />
            </li>
          ))}
        </ul>
      )}
      {!zahlen && zeilen.length === 0 && <p className="muted" role="status">Wird geladen …</p>}
      {zahlen && zeilen.length === 0 && (zahlen.vollstaendig
        ? <p className="muted vw-offen-leer"><CircleCheck size={18} aria-hidden="true" /> {aus.length > 0 ? "In den erreichbaren Fächern wartet nichts auf eine Entscheidung." : "Zurzeit wartet nichts auf eine Entscheidung."}</p>
        : <p className="muted">Die offenen Fälle lassen sich gerade nicht vollständig lesen. Die Bereiche darunter zeigen den Grund.</p>)}
    </section>
  );
}
