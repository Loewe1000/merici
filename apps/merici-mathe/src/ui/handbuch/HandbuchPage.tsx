// Seite „Handbuch“ (#/lehrkraft/handbuch): Übersicht, je Kapitel eine Seite und Suche. Der Text kommt fertig aus
// docs/handbuch/handbuch.typ (node docs/handbuch/bauen.mjs schreibt public/handbuch/inhalt.json), hier nur die Hülle.
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { PageHead } from "@schule/kern/src/ui/layout";
import type { ClassInfo, User } from "../../shared/api-types";
import { href, type ClassTab } from "../router";
import "./handbuch.css";

interface Abschnitt { id: string; titel: string }
interface Treffer { anker: string | null; titel: string; text: string }
interface Kapitel { id: string; nr: string; titel: string; kurz: string; html: string; abschnitte: Abschnitt[]; suche: Treffer[] }
interface Inhalt { stand: string; kapitel: Kapitel[] }

let geladen: Promise<Inhalt> | null = null;
function laden(): Promise<Inhalt> {
  geladen ??= fetch("/handbuch/inhalt.json").then((antwort) => {
    if (!antwort.ok) throw new Error("Das Handbuch konnte nicht geladen werden.");
    return antwort.json() as Promise<Inhalt>;
  }).catch((fehler: unknown) => { geladen = null; throw fehler; });
  return geladen;
}

const klein = (text: string) => text.toLocaleLowerCase("de");

interface Fund { kapitel: Kapitel; treffer: Treffer; ausschnitt: string }

function suchen(inhalt: Inhalt, frage: string): Fund[] {
  const woerter = klein(frage).split(/\s+/).filter((wort) => wort.length > 1);
  if (!woerter.length) return [];
  const funde: { fund: Fund; punkte: number }[] = [];
  for (const kapitel of inhalt.kapitel) {
    for (const treffer of kapitel.suche) {
      const titel = klein(treffer.titel);
      const text = klein(treffer.text);
      if (!woerter.every((wort) => titel.includes(wort) || text.includes(wort))) continue;
      const stelle = Math.max(0, text.indexOf(woerter[0]));
      const von = Math.max(0, stelle - 60);
      const ausschnitt = (von > 0 ? "… " : "") + treffer.text.slice(von, von + 170).trim() + (von + 170 < treffer.text.length ? " …" : "");
      funde.push({ fund: { kapitel, treffer, ausschnitt }, punkte: woerter.filter((wort) => titel.includes(wort)).length });
    }
  }
  return funde.sort((a, b) => b.punkte - a.punkte).slice(0, 30).map((eintrag) => eintrag.fund);
}

/** Suchwörter im Ausschnitt hervorheben */
function Markiert({ text, frage }: { text: string; frage: string }) {
  const woerter = frage.split(/\s+/).filter((wort) => wort.length > 1).map((wort) => wort.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!woerter.length) return <>{text}</>;
  const teile = text.split(new RegExp(`(${woerter.join("|")})`, "gi"));
  return <>{teile.map((teil, i) => (i % 2 ? <mark key={i}>{teil}</mark> : teil))}</>;
}

function Inhaltsverzeichnis({ inhalt, aktuell, aktiv, onWahl }: { inhalt: Inhalt; aktuell: Kapitel | null; aktiv: string | null; onWahl: () => void }) {
  return (
    <ol className="hb-toc">
      {inhalt.kapitel.map((kapitel) => {
        const offen = kapitel.id === aktuell?.id;
        return (
          <li key={kapitel.id}>
            <a className={"hb-toc-link" + (offen ? " aktiv" : "")} href={href.teacherHandbook(kapitel.id)} aria-current={offen ? "page" : undefined} onClick={onWahl}>
              <span className="hb-toc-nr">{kapitel.nr}</span>
              <span>{kapitel.titel}</span>
            </a>
            {offen && kapitel.abschnitte.length > 0 && (
              <ol className="hb-toc-unter">
                {kapitel.abschnitte.map((abschnitt) => (
                  <li key={abschnitt.id}>
                    <a className={aktiv === abschnitt.id ? "aktiv" : undefined} href={href.teacherHandbook(kapitel.id, abschnitt.id)} onClick={onWahl}>{abschnitt.titel}</a>
                  </li>
                ))}
              </ol>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Uebersicht({ inhalt }: { inhalt: Inhalt }) {
  return (
    <div className="hb-karten">
      {inhalt.kapitel.map((kapitel) => (
        <a key={kapitel.id} className="hb-karte" href={href.teacherHandbook(kapitel.id)}>
          <span className="hb-karte-nr">{kapitel.nr}</span>
          <strong>{kapitel.titel}</strong>
          {kapitel.kurz && <span className="hb-karte-kurz" dangerouslySetInnerHTML={{ __html: kapitel.kurz }} />}
        </a>
      ))}
    </div>
  );
}

function Suchergebnis({ funde, frage }: { funde: Fund[]; frage: string }) {
  if (!funde.length) return <p className="muted hb-leer">Zu „{frage}“ steht nichts im Handbuch.</p>;
  return (
    <ul className="hb-funde" aria-label="Suchergebnisse">
      {funde.map(({ kapitel, treffer, ausschnitt }) => (
        <li key={kapitel.id + (treffer.anker ?? "")}>
          <a href={href.teacherHandbook(kapitel.id, treffer.anker)}>
            <span className="hb-fund-ort">Kapitel {kapitel.nr}: {kapitel.titel}</span>
            <strong><Markiert text={treffer.titel} frage={frage} /></strong>
            <span className="hb-fund-text"><Markiert text={ausschnitt} frage={frage} /></span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Ziele der Links #zu("…") im Text: Seiten ohne Klasse */
const ZIELE: Record<string, { adresse: string; darf?: (user: User) => boolean }> = (() => {
  const werkstatt = (user: User) => !!user.isAdmin || !!user.rights?.some((recht) => recht === "author" || recht === "moderator" || recht === "topics");
  const pruefen = (user: User) => !!user.isAdmin || !!user.rights?.includes("review");
  return {
    start: { adresse: href.home() },
    klassen: { adresse: href.teacherClasses() },
    aufgaben: { adresse: href.teacherAssign() },
    serien: { adresse: href.teacherWorksheets() },
    tests: { adresse: href.teacherTests() },
    plaene: { adresse: href.teacherSheets() },
    challenges: { adresse: href.teacherChallenges() },
    touren: { adresse: href.teacherTours() },
    nachrichten: { adresse: href.myFeedback() },
    werkstatt: { adresse: href.teacherWorkshop(), darf: werkstatt },
    verwaltung: { adresse: href.teacherAdmin(), darf: (user) => !!user.isAdmin || !!user.mcp || pruefen(user) },
    pruefung: { adresse: href.teacherAdmin("pruefung"), darf: pruefen },
    postfach: { adresse: href.teacherAdmin("meldungen"), darf: (user) => !!user.isAdmin },
    mcp: { adresse: href.teacherAdmin("mcp"), darf: (user) => !!user.isAdmin || !!user.mcp },
    rollen: { adresse: href.teacherAdmin("rollen"), darf: (user) => !!user.isAdmin },
  };
})();

/** Seiten in einer Klasse: je Ziel die Adresse */
const KLASSEN_ZIELE: Record<string, (klasse: string) => string> = (() => {
  const reiter = (tab: ClassTab) => (klasse: string) => href.teacherClass(klasse, tab);
  return {
    ueberblick: reiter("uebersicht"), verteilt: reiter("aufgaben"), lernstand: reiter("lernstand"), fragen: reiter("fragen"), lob: reiter("lob"), einstellungen: reiter("einstellungen"),
    schuelerliste: (klasse) => href.lernstandKids(klasse),
    fehler: (klasse) => `${href.teacherClass(klasse, "lernstand")}/fehler`,
  };
})();

const NEUER_TAB = 'target="_blank" rel="noopener" title="Öffnet in einem neuen Tab"';

/** Links in die App einsetzen: mit Recht und passender Klasse ein Link in einen neuen Tab, sonst normaler Text */
function linksEinsetzen(html: string, user: User, klassen: ClassInfo[]): string {
  return html.replace(/<a class="zu" data-zu="([a-z]+)">([\s\S]*?)<\/a>/g, (_, ziel: string, text: string) => {
    const seite = ZIELE[ziel];
    if (seite) return seite.darf && !seite.darf(user) ? text : `<a class="zu" href="${seite.adresse}" ${NEUER_TAB}>${text}</a>`;
    const inKlasse = KLASSEN_ZIELE[ziel];
    if (!inKlasse || !klassen.length) return text;
    if (klassen.length === 1) return `<a class="zu" href="${inKlasse(klassen[0].id)}" ${NEUER_TAB}>${text}</a>`;
    return `<a class="zu" href="#" data-klasse-ziel="${ziel}" title="Klasse wählen, öffnet in einem neuen Tab">${text}</a>`;
  });
}

function KlassenWahl({ ziel, klassen, onClose }: { ziel: string; klassen: ClassInfo[]; onClose: () => void }) {
  const fenster = useRef<HTMLDialogElement>(null);
  useEffect(() => { fenster.current?.showModal(); }, []);
  const adresse = KLASSEN_ZIELE[ziel];
  return (
    <dialog ref={fenster} className="hb-wahl" aria-labelledby="hb-wahl-titel" onClose={onClose} onClick={(event) => { if (event.target === fenster.current) onClose(); }}>
      <div className="hb-wahl-kopf">
        <strong id="hb-wahl-titel">Welche Klasse?</strong>
        <button type="button" className="hb-wahl-zu" aria-label="Schließen" onClick={onClose}><X size={20} aria-hidden="true" /></button>
      </div>
      <ul>
        {klassen.map((klasse) => (
          <li key={klasse.id}><a href={adresse(klasse.id)} target="_blank" rel="noopener" onClick={onClose}>{klasse.name}</a></li>
        ))}
      </ul>
    </dialog>
  );
}

/** Abschnitt, der gerade oben im Fenster steht (für die Markierung in der Seitenleiste) */
function useAktiverAbschnitt(kapitel: Kapitel | null, flaeche: React.RefObject<HTMLElement | null>): string | null {
  const [aktiv, setAktiv] = useState<string | null>(null);
  useEffect(() => {
    setAktiv(null);
    const wurzel = flaeche.current;
    if (!kapitel || !wurzel) return;
    const titel = [...wurzel.querySelectorAll<HTMLElement>("h3[id]")];
    const pruefen = () => {
      let letzte: string | null = null;
      for (const element of titel) {
        if (element.getBoundingClientRect().top <= 120) letzte = element.id;
      }
      setAktiv(letzte);
    };
    pruefen();
    window.addEventListener("scroll", pruefen, { passive: true });
    return () => window.removeEventListener("scroll", pruefen);
  }, [kapitel, flaeche]);
  return aktiv;
}

function Grossbild({ html, onClose }: { html: string; onClose: () => void }) {
  const fenster = useRef<HTMLDialogElement>(null);
  useEffect(() => { fenster.current?.showModal(); }, []);
  return (
    <dialog ref={fenster} className="hb-gross" aria-label="Bild vergrößert" onClose={onClose} onClick={(event) => { if (event.target === fenster.current) onClose(); }}>
      <button type="button" className="hb-gross-zu" aria-label="Schließen" onClick={onClose}><X size={22} aria-hidden="true" /></button>
      <div className="hb-gross-bild" dangerouslySetInnerHTML={{ __html: html }} />
    </dialog>
  );
}

export function HandbuchPage({ chapter, anchor, user, classes }: { chapter: string | null; anchor: string | null; user: User; classes: ClassInfo[] | null }) {
  const [inhalt, setInhalt] = useState<Inhalt | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [frage, setFrage] = useState("");
  const [menueOffen, setMenueOffen] = useState(false);
  const [gross, setGross] = useState<string | null>(null);
  const [klassenZiel, setKlassenZiel] = useState<string | null>(null);
  const flaeche = useRef<HTMLElement>(null);

  const holen = () => { setFehler(null); laden().then(setInhalt).catch((grund: unknown) => setFehler(grund instanceof Error ? grund.message : "Das Handbuch konnte nicht geladen werden.")); };
  useEffect(holen, []);

  const index = inhalt && chapter ? inhalt.kapitel.findIndex((kapitel) => kapitel.id === chapter) : -1;
  const aktuell = inhalt && index >= 0 ? inhalt.kapitel[index] : null;
  const klassen = useMemo(() => classes ?? [], [classes]);
  const text = useMemo(() => (aktuell ? linksEinsetzen(aktuell.html, user, klassen) : ""), [aktuell, user, klassen]);
  const funde = useMemo(() => (inhalt ? suchen(inhalt, frage) : []), [inhalt, frage]);
  const sucht = frage.trim().length > 1;
  const aktiv = useAktiverAbschnitt(sucht ? null : aktuell, flaeche);

  // Beim Wechsel an den Anfang des Kapitels bzw. zum Abschnitt, eine laufende Suche endet mit dem Klick auf einen Treffer
  useEffect(() => { setFrage(""); setMenueOffen(false); }, [chapter, anchor]);
  useEffect(() => {
    if (!inhalt) return;
    const ziel = anchor ? document.getElementById(anchor) : null;
    if (ziel) ziel.scrollIntoView({ block: "start" });
    else window.scrollTo(0, 0);
  }, [inhalt, chapter, anchor]);

  if (fehler) return <main className="page teacher-page"><PageHead title="Handbuch" /><ErrorBox message={fehler} onRetry={holen} /></main>;
  if (!inhalt) return <main className="page teacher-page"><PageHead title="Handbuch" /><Loading /></main>;

  const vor = index > 0 ? inhalt.kapitel[index - 1] : null;
  const nach = index >= 0 && index + 1 < inhalt.kapitel.length ? inhalt.kapitel[index + 1] : null;

  return (
    <main className="page teacher-page page--wide hb">
      <PageHead
        title="Handbuch"
        meta={`So nutzt du Merici Mathe im Unterricht. Stand ${inhalt.stand}.`}
      />
      <div className="hb-rahmen">
        <nav className="hb-seite" aria-label="Handbuch">
          <label className="hb-suche">
            <Search size={18} aria-hidden="true" />
            <input type="search" value={frage} onChange={(event) => setFrage(event.target.value)} placeholder="Im Handbuch suchen" aria-label="Im Handbuch suchen" />
          </label>
          <button type="button" className="hb-menue-knopf" aria-expanded={menueOffen} onClick={() => setMenueOffen((offen) => !offen)}>
            <span>{aktuell ? `${aktuell.nr}. ${aktuell.titel}` : "Inhalt"}</span>
            <ChevronDown size={20} aria-hidden="true" />
          </button>
          <div className={"hb-menue" + (menueOffen ? " offen" : "")}>
            <a className={"hb-toc-link hb-toc-start" + (!aktuell ? " aktiv" : "")} href={href.teacherHandbook()} onClick={() => setMenueOffen(false)}>Übersicht</a>
            <Inhaltsverzeichnis inhalt={inhalt} aktuell={aktuell} aktiv={aktiv} onWahl={() => setMenueOffen(false)} />
          </div>
        </nav>

        <article
          ref={flaeche}
          className="hb-text"
          onClick={(event) => {
            const wahl = (event.target as Element).closest<HTMLElement>("[data-klasse-ziel]");
            if (wahl) { event.preventDefault(); setKlassenZiel(wahl.dataset.klasseZiel ?? null); return; }
            const bild = (event.target as Element).closest(".rahmenbild");
            if (bild) setGross(bild.outerHTML);
          }}
        >
          {sucht ? <Suchergebnis funde={funde} frage={frage.trim()} />
            : chapter && !aktuell ? <p className="muted hb-leer">Dieses Kapitel gibt es nicht. <a href={href.teacherHandbook()}>Zur Übersicht</a></p>
            : !aktuell ? <Uebersicht inhalt={inhalt} />
            : (
              <>
                <header className="hb-kopf">
                  <span className="hb-kopf-nr">Kapitel {aktuell.nr}</span>
                  <h2>{aktuell.titel}</h2>
                  {aktuell.kurz && <p dangerouslySetInnerHTML={{ __html: aktuell.kurz }} />}
                </header>
                <div className="hb-inhalt" dangerouslySetInnerHTML={{ __html: text }} />
                <nav className="hb-blaettern" aria-label="Kapitel blättern">
                  {vor ? <a href={href.teacherHandbook(vor.id)}><ChevronLeft size={20} aria-hidden="true" /><span><small>Zurück</small>{vor.titel}</span></a> : <span />}
                  {nach ? <a className="weiter" href={href.teacherHandbook(nach.id)}><span><small>Weiter</small>{nach.titel}</span><ChevronRight size={20} aria-hidden="true" /></a> : <span />}
                </nav>
              </>
            )}
        </article>
      </div>
      {gross && <Grossbild html={gross} onClose={() => setGross(null)} />}
      {klassenZiel && <KlassenWahl ziel={klassenZiel} klassen={klassen} onClose={() => setKlassenZiel(null)} />}
    </main>
  );
}
