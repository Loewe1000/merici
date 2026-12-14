// „Alle Fächer“ für Klassenlehrkräfte und Plattform-Admins (#/lehrkraft/alle-faecher, Paket 11): Auswahl der eigenen Klassen und Einzelkinder, darunter
// die Klassenansicht und die Kindansicht über alle Fächer. Der Eintrag im Menü erscheint nur, wenn der Server etwas zu zeigen hat (useUebersichtVerfuegbar).
import { useEffect, useState } from "react";
import { fachName } from "../../shared/konto-types";
import type { MeineUebersicht } from "../../shared/kennzahlen";
import { kontoSitzungAktiv, kontoUebersichtAktiv } from "../../api-basis";
import { fehlerArt, uebersichtApi } from "../../uebersicht-api";
import { ErrorBox, Loading } from "../common";
import { PageHead } from "../layout";
import { Anmeldehinweis } from "./Anmeldehinweis";
import { KindGesamtAnsicht } from "./KindGesamt";
import { KlasseGesamtAnsicht } from "./KlasseGesamt";
import { SchuleGesamtAnsicht } from "./SchuleGesamt";
import { uebersichtHref, zielAusTeil } from "./adressen";
import { fehlerText } from "./text";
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
  const [meine, setMeine] = useState<MeineUebersicht | null | undefined>(undefined);
  const [fehler, setFehler] = useState<ReturnType<typeof fehlerArt> | null>(null);
  useEffect(() => {
    const abbruch = new AbortController();
    uebersichtApi.meine(abbruch.signal).then(setMeine).catch((e) => { if (!(e instanceof DOMException)) setFehler(fehlerArt(e)); });
    return () => abbruch.abort();
  }, []);
  const kopf = <PageHead title="Alle Fächer" meta="Klassen und Kinder über Mathe, Physik, Informatik und Musik hinweg" />;
  if (fehler === "anmeldung") return <div className="ue-seite">{kopf}<Anmeldehinweis /></div>;
  if (fehler) return <div className="ue-seite">{kopf}<ErrorBox message={fehlerText(fehler)} /></div>;
  if (meine === undefined) return <div className="ue-seite">{kopf}<Loading /></div>;
  if (meine === null) return <div className="ue-seite">{kopf}<p className="muted">Für diese Ansicht fehlt die Berechtigung. Sie gehört zur Klassenleitung (in „Mein Konto“ beantragen) und zu den Plattform-Admins.</p></div>;
  return (
    <div className="ue-seite">
      {kopf}
      <section aria-labelledby="ue-l-klassen">
        <h2 id="ue-l-klassen" className="ue-h2">Klassen</h2>
        {meine.klassen.length === 0 ? <p className="muted">Keine Klassen mit bestätigter Klassenleitung.</p> : (
          <ul className="ue-auswahl">{meine.klassen.map((k) => <li key={k.gruppenKey}><a className="ue-auswahl-knopf" href={uebersichtHref.klasse(k.gruppenKey)}>{k.name}{k.jahrgang ? <span className="ue-klein"> Jahrgang {k.jahrgang}</span> : null}</a></li>)}</ul>
        )}
      </section>
      {meine.einzelkinder.length > 0 && (
        <section aria-labelledby="ue-l-kinder">
          <h2 id="ue-l-kinder" className="ue-h2">Einzelne Kinder</h2>
          <ul className="ue-auswahl">{meine.einzelkinder.map((c) => <li key={c.personId}><a className="ue-auswahl-knopf" href={uebersichtHref.kind(c.personId)}>{c.name ?? "Kind"}</a></li>)}</ul>
        </section>
      )}
      {(meine.schulzahlen || meine.admin) && (
        <section aria-labelledby="ue-l-schule">
          <h2 id="ue-l-schule" className="ue-h2">Schule</h2>
          <ul className="ue-auswahl"><li><a className="ue-auswahl-knopf" href={uebersichtHref.schule()}>Schulübersicht</a></li></ul>
        </section>
      )}
      {meine.admin && <p className="muted ue-klein">Als Plattform-Admin sind alle Klassen erreichbar. Jeder Aufruf steht im Zugriffsprotokoll, ohne Inhalte.</p>}
      <p className="muted ue-klein">Fächer im Einsatz dieser Installation: {meine.faecher.map(fachName).join(", ")}.</p>
    </div>
  );
}

/** Die zuletzt geöffnete Klasse: Das Kind, das man aus ihr öffnet, hat den Rückweg „Klasse“ in der Brotkrume (die Adresse des Kindes nennt sie nicht) */
let zuletztKlasse: string | null = null;

/** Seite der Route „alleFaecher“: `teil` ist der Rest des Pfades hinter „alle-faecher“ */
export function UebersichtSeite({ teil }: { teil: readonly string[] }) {
  const ziel = zielAusTeil(teil);
  switch (ziel.art) {
    case "schule": zuletztKlasse = null; return <SchuleGesamtAnsicht />;
    case "klasse": zuletztKlasse = ziel.gruppenKey; return <KlasseGesamtAnsicht key={ziel.gruppenKey} gruppenKey={ziel.gruppenKey} />;
    case "kind": return <KindGesamtAnsicht key={ziel.personId} personId={ziel.personId} nurFach={null} rueckKlasse={zuletztKlasse} />;
    case "kind-fach": return <KindGesamtAnsicht key={ziel.fach + ziel.userId} personId={null} nurFach={{ fach: ziel.fach, userId: ziel.userId }} rueckKlasse={zuletztKlasse} />;
    default: zuletztKlasse = null; return <Auswahl />;
  }
}
