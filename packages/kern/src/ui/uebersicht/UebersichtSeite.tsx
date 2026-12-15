// „Alle Fächer“ für Klassenlehrkräfte und Plattform-Admins (#/lehrkraft/alle-faecher, Paket 11): Auswahl der eigenen Klassen und Einzelkinder, darunter
// die Klassenansicht und die Kindansicht über alle Fächer. Der Eintrag im Menü erscheint nur, wenn der Server etwas zu zeigen hat (useUebersichtVerfuegbar).
import { useEffect, useState } from "react";
import type { MeineUebersicht } from "../../shared/kennzahlen";
import { kontoSitzungAktiv, kontoUebersichtAktiv } from "../../api-basis";
import { fehlerArt, uebersichtApi } from "../../uebersicht-api";
import { Clock, Lock, Users } from "lucide-react";
import { ErrorBox, Loading } from "../common";
import { Empty, PageHead } from "../layout";
import { Anmeldehinweis } from "./Anmeldehinweis";
import { BogenSeite } from "./Bogen";
import { ElternabendSeite } from "./Elternabend";
import { KindGesamtAnsicht } from "./KindGesamt";
import { KlasseGesamtAnsicht } from "./KlasseGesamt";
import { SchuleGesamtAnsicht } from "./SchuleGesamt";
import { zielAusTeil } from "./adressen";
import { UebersichtQuelleRahmen, uebersichtName, useUebersichtQuelle, type UebersichtQuelle } from "../quellen";
import { useUebersichtInVerwaltung } from "../verwaltung/umleitung";
import { Seite } from "./Seite";
import { fachName } from "../../shared/konto-types";
import { fehlerText, kinderText, klasseUnterzeile, klassenAnzeige, sortiereKlassen } from "./text";
import "./uebersicht.css";

/** Soll der Menüeintrag „Alle Fächer“ erscheinen? Nur mit Konto-Sitzung und Übersicht an; danach fragt der Server (Klassenleitung, Einzelkind oder Admin). */
export function useUebersichtVerfuegbar(): boolean {
  const an = kontoSitzungAktiv() && kontoUebersichtAktiv();
  const [ja, setJa] = useState(false);
  useEffect(() => {
    if (!an) return;
    const abbruch = new AbortController();
    uebersichtApi.meine(abbruch.signal)
      .then((m) => setJa(!!m && (m.admin || m.schulzahlen || m.klassen.length > 0 || m.einzelkinder.length > 0)))
      // frische Anmeldung fehlt: Der Eintrag bleibt, die Seite erklärt den Weg
      .catch((e) => setJa(fehlerArt(e) === "anmeldung"));
    return () => abbruch.abort();
  }, [an]);
  return an && ja;
}

function Auswahl() {
  const quelle = useUebersichtQuelle();
  const { api: quelleApi, href: uebersichtHref, meinKonto } = quelle;
  // in der Verwaltung an der Wurzel führt der Link zu „Mein Zugang“
  const kontoName = meinKonto === "#/konto" ? "Mein Konto" : "Mein Zugang";
  const [meine, setMeine] = useState<MeineUebersicht | null | undefined>(undefined);
  const [fehler, setFehler] = useState<ReturnType<typeof fehlerArt> | null>(null);
  useEffect(() => {
    const abbruch = new AbortController();
    quelleApi.meine(abbruch.signal, true).then(setMeine).catch((e) => { if (!(e instanceof DOMException)) setFehler(fehlerArt(e)); });
    return () => abbruch.abort();
  }, [quelleApi]);
  const kopf = <PageHead title={uebersichtName(quelle)} crumbs={quelle.verwaltung ? [quelle.verwaltung.wurzel] : undefined} meta="Eine Klasse über Mathe, Physik, Informatik und Musik zusammen ansehen." />;
  if (fehler === "anmeldung") return <Seite>{kopf}<Anmeldehinweis /></Seite>;
  if (fehler) return <Seite>{kopf}<ErrorBox message={fehlerText(fehler)} /></Seite>;
  if (meine === undefined) return <Seite>{kopf}<Loading /></Seite>;
  if (meine && meine.antragOffen && !meine.admin && !meine.schulzahlen && meine.klassen.length === 0 && meine.einzelkinder.length === 0) {
    return (
      <Seite>
        {kopf}
        <Empty icon={<Clock size={28} />} title="Der Antrag ist eingegangen." text="Sobald er bestätigt ist, erscheint die Klasse hier. Der Stand steht in jedem Fach in „Mein Konto“.">
          <a className="button secondary" href={meinKonto}>Zu {kontoName}</a>
        </Empty>
      </Seite>
    );
  }
  if (meine === null) {
    return (
      <Seite>
        {kopf}
        <Empty icon={<Users size={28} />} title="Diese Ansicht ist für Klassenleitungen." text="Die Klassenleitung lässt sich in jedem Fach in „Mein Konto“ beantragen.">
          <a className="button secondary" href={meinKonto}>Zu {kontoName}</a>
        </Empty>
      </Seite>
    );
  }
  const klassen = sortiereKlassen(meine.klassen.map((k) => ({ ...k, anzeige: klassenAnzeige(k.name, k.jahrgang) })));
  return (
    <Seite>
      {kopf}
      <section aria-labelledby="ue-l-klassen">
        <h2 id="ue-l-klassen" className="ue-h2 ue-kopf-abstand">Klassen</h2>
        {meine.admin && <p className="ue-klein ue-admin-hinweis ue-kopf-abstand" role="note"><Lock size={14} aria-hidden="true" /> Als Admin sehen Sie alle Klassen. Jeder Aufruf wird protokolliert.</p>}
        {klassen.length === 0 ? <p className="muted">Keine Klassen mit bestätigter Klassenleitung.</p> : (
          <ul className="ue-auswahl">{klassen.map((k) => (
            <li key={k.gruppenKey}>
              <a className="ue-auswahl-knopf" href={uebersichtHref.klasse(k.gruppenKey)}>
                <strong>{k.anzeige}</strong>
                {/* Fachmarken zeigen, in welchen Fächern die Klasse Kinder hat (nur eigene Klassen; Admins bekommen die Fächer nicht mitgeliefert) */}
                {k.faecher && k.faecher.length > 0 ? (
                  <>
                    {typeof k.kinder === "number" && <span className="ue-klein">{kinderText(k.kinder)}</span>}
                    <span className="ue-fachmarken" aria-label={`Fächer: ${k.faecher.map(fachName).join(", ")}`}>
                      {k.faecher.map((f) => <span key={f} className="ue-fachmarke" aria-hidden="true">{fachName(f)}</span>)}
                    </span>
                  </>
                ) : klasseUnterzeile(k) ? <span className="ue-klein">{klasseUnterzeile(k)}</span> : null}
              </a>
            </li>
          ))}</ul>
        )}
        {meine.antragOffen && <p className="ue-klein ue-kopf-abstand" role="note">Ein eigener Antrag ist noch offen. Der Stand steht in jedem Fach in „Mein Konto“.</p>}
      </section>
      {meine.einzelkinder.length > 0 && (
        <section aria-labelledby="ue-l-kinder">
          <h2 id="ue-l-kinder" className="ue-h2 ue-kopf-abstand">Einzelne Kinder</h2>
          <ul className="ue-auswahl">{meine.einzelkinder.map((c) => <li key={c.personId}><a className="ue-auswahl-knopf" href={uebersichtHref.kind(c.personId)}><strong>{c.name ?? "Kind"}</strong></a></li>)}</ul>
        </section>
      )}
      {(meine.schulzahlen || meine.admin) && (
        <section aria-labelledby="ue-l-schule">
          <h2 id="ue-l-schule" className="ue-h2 ue-kopf-abstand">Schule</h2>
          <ul className="ue-auswahl"><li><a className="ue-auswahl-knopf" href={uebersichtHref.schule()}><strong>Schulübersicht</strong><span className="ue-klein">Nur Zahlen, ganze Schule</span></a></li></ul>
        </section>
      )}
    </Seite>
  );
}

/** Die zuletzt geöffnete Klasse: Das Kind, das man aus ihr öffnet, hat den Rückweg „Klasse“ in der Brotkrume (die Adresse des Kindes nennt sie nicht) */
let zuletztKlasse: string | null = null;

/**
 * Seite der Route „alleFaecher“: `teil` ist der Rest des Pfades hinter „alle-faecher“. Ohne `quelle` (im Fach) leitet sie Personen mit Konto-Sitzung in
 * die Verwaltung an der Wurzel um, wenn es sie gibt.
 */
export function UebersichtSeite({ teil, quelle }: { teil: readonly string[]; quelle?: UebersichtQuelle }) {
  if (!quelle) return <UebersichtImFach teil={teil} />;
  return <UebersichtQuelleRahmen quelle={quelle}><UebersichtInhalt teil={teil} /></UebersichtQuelleRahmen>;
}

function UebersichtImFach({ teil }: { teil: readonly string[] }) {
  // bis zur Entscheidung nichts laden: Die Ansichten stehen sonst doppelt im Zugriffsprotokoll
  return useUebersichtInVerwaltung() ? <Seite><Loading /></Seite> : <UebersichtInhalt teil={teil} />;
}

function UebersichtInhalt({ teil }: { teil: readonly string[] }) {
  const ziel = zielAusTeil(teil, !!useUebersichtQuelle().verwaltung);
  switch (ziel.art) {
    case "schule": zuletztKlasse = null; return <SchuleGesamtAnsicht />;
    case "klasse": zuletztKlasse = ziel.gruppenKey; return <KlasseGesamtAnsicht key={ziel.gruppenKey} gruppenKey={ziel.gruppenKey} />;
    case "bogen": zuletztKlasse = ziel.gruppenKey; return <BogenSeite key={`${ziel.gruppenKey} ${ziel.schluessel ?? ""}`} gruppenKey={ziel.gruppenKey} schluessel={ziel.schluessel} />;
    case "elternabend": zuletztKlasse = ziel.gruppenKey; return <ElternabendSeite key={ziel.gruppenKey} gruppenKey={ziel.gruppenKey} />;
    case "kind": return <KindGesamtAnsicht key={ziel.personId} personId={ziel.personId} nurFach={null} rueckKlasse={zuletztKlasse} />;
    case "kind-fach": return <KindGesamtAnsicht key={ziel.fach + ziel.userId} personId={null} nurFach={{ fach: ziel.fach, userId: ziel.userId }} rueckKlasse={zuletztKlasse} />;
    default: zuletztKlasse = null; return <Auswahl />;
  }
}
