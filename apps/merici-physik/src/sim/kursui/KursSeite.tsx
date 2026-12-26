// Seiten der Simulations-Kurse für Kinder: #/kurs (Liste), #/kurs/<id> (Übersicht mit Kapiteln und Leveln), #/kurs/<id>/<level> (Level),
// #/kurs/<id>/<kapitel> (Übersicht an der Stelle des Kapitels).
import { Fragment, lazy, Suspense, useState } from "react";
import { ArrowRight, BookOpen, Check, FlaskConical, History, Lock, Ruler } from "lucide-react";
import { Loading } from "@schule/kern/src/ui/common";
import type { MeldendePerson } from "@schule/kern/src/ui/useKursMelden";
import { leaveToPlan } from "@schule/kern/src/ui/returnTo";
import { RichText } from "../../ui/content/richText";
import { istErklaer, istSpiel, istVersuch, pflichtLevel } from "../kern/kurs";
import { kursEintrag, kurseDesJahrgangs, type KursEintrag } from "../kurse";
import { useKursJahrgang } from "../../ui/jahrgang";
import { DazuUeben, useNaechsterKurs } from "./Verknuepfung";
import { kapitelFortschritt, naechstesOffenes } from "./fortschritt";
import { fortschrittSpeicher } from "./speicher";
import { ersterMessauftrag, kapitelGeschafft, kursGeschafft, wiederholFragen } from "./rotfaden";
import type { KursZugang } from "./api";
import { filterJahrgang, laborOffen, LABOR_GESPERRT_TEXT, kursSichtbar, levelFreigegeben, levelOffen, offeneKapitel, sichtbareKapitel, sperrText, GESPERRT_TEXT } from "./freigabe";
import { useKurse } from "./useKurse";
import { PlanWeg, useKapitelStelle } from "@schule/kurse/src/ui/planWeg";
import { KursBild } from "./KursBild";
import "./kursui.css";

/** Nummer jedes Levels im ganzen Kurs (über alle Kapitel gezählt, auch bei Leveln, die für das Kind gerade ausgeblendet sind) */
export const levelNummern = (kurs: KursEintrag): Map<string, number> => new Map(kurs.kapitel.flatMap((k) => k.level).map((l, i) => [l.id, i + 1] as const));

const LevelAnsicht = lazy(() => import("./LevelAnsicht").then((m) => ({ default: m.LevelAnsicht })));
const ErklaerAnsicht = lazy(() => import("./ErklaerAnsicht").then((m) => ({ default: m.ErklaerAnsicht })));
const SpielAnsicht = lazy(() => import("./SpielAnsicht").then((m) => ({ default: m.SpielAnsicht })));
const KursLabor = lazy(() => import("./KursLabor").then((m) => ({ default: m.KursLabor })));
const Wiederholen = lazy(() => import("./Wiederholen").then((m) => ({ default: m.Wiederholen })));

/** `grades`: Klassenstufen des Kindes; Kursliste nur für den gewählten Jahrgang. null (Lehrkraft, Gast): alle Kurse */
/** Lehrkraft kam über „Ausprobieren“ von ihrer Kursseite (packages/kurse TeacherCourses, Schlüssel KURS_HERKUNFT): dorthin führt „Kurse“ */
const lehrkraftHerkunft = (): string | null => { try { const h = sessionStorage.getItem("kurse.herkunft"); return h && h.startsWith("#/") ? h : null; } catch { return null; } };

/** Pfad oben: „Kurse“ führt Kinder zur Kursliste, Lehrkräfte zurück auf ihre Kursseite (im Verlauf zurück, mit Scrollstelle und geöffnetem Kurs) */
function KurseLink({ lehrkraft }: { lehrkraft: boolean }) {
  const herkunft = lehrkraft ? lehrkraftHerkunft() : null;
  if (!herkunft) return <a href="#/kurs">Kurse</a>;
  return <a href={herkunft} onClick={(e) => { e.preventDefault(); leaveToPlan(herkunft); }}>Kurse</a>;
}

/** Lehrkraft in der Kinderansicht: sagt, dass dies die Vorschau ist, und führt zurück zu den eigenen Kursen */
function VorschauHinweis() {
  const herkunft = lehrkraftHerkunft() ?? "#/lehrkraft/kurse";
  return (
    <div className="kurs-vorschau" role="note">
      <span>Vorschau: So sehen die Kinder diesen Kurs. Alle Level sind für dich offen.</span>
      <a className="kurs-vorschau-ende" href={herkunft} onClick={(e) => { e.preventDefault(); leaveToPlan(herkunft); }}>Vorschau beenden</a>
    </div>
  );
}

export function KursSeite({ kurs, level, grades = null, lehrkraft = false }: { kurs?: string; level?: string; grades?: readonly number[] | null; /** angemeldete Lehrkraft (Vorschau) */ lehrkraft?: boolean }) {
  const { laedt, zugang } = useKurse();
  const jahrgang = useKursJahrgang(grades);
  if (laedt) {
    // Titel sofort zeigen (der Kurs ist aus der Adresse bekannt), damit beim Wechsel in die Vorschau nicht eine leere Seite steht
    const frueh = kurs ? kursEintrag(kurs) : null;
    return <main className="page kurs-seite">{frueh && !level && <header className="kurs-kopf"><h1>{frueh.titel}</h1></header>}<Loading /></main>;
  }
  if (!kurs) return <Kursliste zugang={zugang} jahrgang={jahrgang} eigene={grades ?? []} />;
  const eintrag = kursEintrag(kurs);
  if (!eintrag) {
    return (
      <main className="page narrow">
        <h1>Kurs nicht gefunden</h1>
        <p><a href="#/kurs">Zur Kursliste</a></p>
      </main>
    );
  }
  if (!kursSichtbar(zugang, eintrag)) {
    return (
      <main className="page narrow">
        <h1>{eintrag.titel}</h1>
        <p className="kurs-leer">{GESPERRT_TEXT}</p>
        <p><a href="#/kurs">Zur Kursliste</a></p>
      </main>
    );
  }
  if (!level || eintrag.kapitel.some((k) => k.id === level)) return <Uebersicht kurs={eintrag} kapitel={level} zugang={zugang} lehrkraft={lehrkraft} />;
  const person: MeldendePerson = lehrkraft ? "lehrkraft" : grades ? "kind" : "gast";
  if (level === "labor" && eintrag.sim) {
    if (!laborOffen(zugang, eintrag.id) && !lehrkraft) {
      return (
        <main className="page narrow">
          <h1>Freies Experimentieren</h1>
          <p className="kurs-leer">{LABOR_GESPERRT_TEXT}</p>
          <p><a href={`#/kurs/${eintrag.id}`}>Zurück zum Kurs</a></p>
        </main>
      );
    }
    return <Suspense fallback={<Loading />}><KursLabor person={person} kurs={eintrag} vorschau={lehrkraft} /></Suspense>;
  }
  if (level === "wiederholen") return <Suspense fallback={<Loading />}><Wiederholen person={person} key={eintrag.id} kurs={eintrag} kapitel={sichtbareKapitel(zugang, eintrag)} offen={(id) => levelOffen(zugang, id)} /></Suspense>;
  const kapitel = eintrag.kapitel.find((k) => k.level.some((l) => l.id === level));
  const lev = kapitel?.level.find((l) => l.id === level);
  if (!kapitel || !lev || !levelFreigegeben(zugang, lev.id)) {
    return (
      <main className="page narrow">
        <h1>{kapitel && lev ? lev.titel : "Level nicht gefunden"}</h1>
        {kapitel && lev && <p className="kurs-leer">{GESPERRT_TEXT}</p>}
        <p><a href={`#/kurs/${eintrag.id}`}>Zurück zum Kurs</a></p>
      </main>
    );
  }
  if (!levelOffen(zugang, lev.id)) {
    return (
      <main className="page narrow">
        <h1>{lev.titel}</h1>
        <p className="kurs-leer">{sperrText(zugang, lev.id)}</p>
        <p><a href={`#/kurs/${eintrag.id}`}>Zurück zum Kurs</a></p>
      </main>
    );
  }
  // „Nächstes Level“ nur unter den Leveln, die jetzt offen sind
  const fuerLevel: KursEintrag = { ...eintrag, kapitel: offeneKapitel(zugang, eintrag) };
  if (istErklaer(lev)) return <Suspense fallback={<Loading />}><ErklaerAnsicht person={person} key={lev.id} kurs={fuerLevel} kapitel={kapitel} level={lev} nummer={levelNummern(eintrag).get(lev.id)} vorschau={lehrkraft} /></Suspense>;
  // ohne key: Beim nächsten Level bleibt das Spiel geladen und tauscht nur seinen Inhalt
  if (istSpiel(lev)) return <Suspense fallback={<Loading />}><SpielAnsicht person={person} kurs={fuerLevel} level={lev} nummer={levelNummern(eintrag).get(lev.id) ?? 1} /></Suspense>;
  return <Suspense fallback={<Loading />}><LevelAnsicht person={person} key={lev.id} kurs={fuerLevel} kapitel={kapitel} level={lev} nummer={levelNummern(eintrag).get(lev.id)} vorschau={lehrkraft} /></Suspense>;
}

function Kursliste({ zugang, jahrgang, eigene }: { zugang: KursZugang | null; jahrgang: number | null; eigene: readonly number[] }) {
  const speicher = fortschrittSpeicher();
  const kurse = kurseDesJahrgangs(filterJahrgang(zugang, jahrgang)).filter((k) => kursSichtbar(zugang, k) && sichtbareKapitel(zugang, k).length + (k.kapitel.length === 0 ? 1 : 0) > 0);
  if (kurse.length === 0) {
    return (
      <main className="page kurs-seite">
        <header className="kurs-kopf"><h1>Simulations-Kurse</h1></header>
        <p className="kurs-leer">Deine Lehrkraft hat noch keinen Kurs für dich freigegeben. Sobald es so weit ist, findest du ihn hier.</p>
        <p><a href="#/">Zurück zur Startseite</a></p>
      </main>
    );
  }
  // Jahrgänge in Unterrichtsfolge, der eigene zuerst
  const jahrgaenge = [...new Set(kurse.map((k) => k.jahrgang))].sort((a, b) => Number(eigene.includes(b)) - Number(eigene.includes(a)) || a - b);
  const karte = (k: KursEintrag) => {
    const level = sichtbareKapitel(zugang, k).flatMap((c) => pflichtLevel(c.level));
    const stand = speicher.lesen(k.id);
    const geschafft = level.filter((l) => stand[l.id]?.geschafft).length;
    const leer = level.length === 0;
    return (
      <li key={k.id}>
        <a className={"kurs-karte" + (leer ? " leer" : "")} href={`#/kurs/${k.id}`} aria-disabled={leer || undefined}>
          <KursBild id={k.id} className="kurs-karte-bild" />
          <span className="kurs-karte-titel">{k.titel}</span>
          <span className="kurs-karte-meta">{leer ? "Kommt bald" : `${geschafft} von ${level.length} Leveln geschafft${k.platzhalter ? " (Kurs wächst noch)" : ""}`}</span>
          {!leer && <progress max={level.length} value={geschafft} aria-label="Fortschritt im Kurs" />}
        </a>
      </li>
    );
  };
  return (
    <main className="page kurs-seite">
      <header className="kurs-kopf">
        <h1>Simulations-Kurse</h1>
        <p>Experimentiere an virtuellen Versuchen und löse die Aufgaben Schritt für Schritt.</p>
        {jahrgaenge.length > 1 && (
          <nav className="kurs-sprung" aria-label="Zum Jahrgang springen">
            {jahrgaenge.map((j) => <button key={j} type="button" className="button secondary small" onClick={() => document.getElementById(`jg-${j}`)?.scrollIntoView({ block: "start" })}>Jahrgang {j}</button>)}
          </nav>
        )}
      </header>
      {jahrgaenge.map((j) => {
        const imJahrgang = kurse.filter((k) => k.jahrgang === j);
        return (
          <section key={j} className="kurs-jahrgang" aria-labelledby={`jg-${j}`}>
            <h2 id={`jg-${j}`}>Jahrgang {j}</h2>
            {[...new Set(imJahrgang.map((k) => k.gebiet))].map((gebiet) => (
              <Fragment key={gebiet}>
                <h3>{gebiet}</h3>
                <ul className="kurs-liste">{imJahrgang.filter((k) => k.gebiet === gebiet).map(karte)}</ul>
              </Fragment>
            ))}
          </section>
        );
      })}
      <p><a href="#/">Zurück zur Startseite</a></p>
    </main>
  );
}

/** Einleitung des Kurses: auf dem Handy auf zwei Zeilen gekürzt, „Mehr“ klappt sie auf (der Knopf „Los geht’s“ bleibt oben) */
function KursBeschreibung({ text }: { text: string }) {
  const [auf, setAuf] = useState(false);
  return (
    <div className="kurs-beschreibung-box">
      <p className={"kurs-beschreibung" + (auf ? "" : " klemmt")}><RichText text={text} /></p>
      <button type="button" className="link-button kurs-mehr" aria-expanded={auf} onClick={() => setAuf(!auf)}>{auf ? "Weniger" : "Mehr"}</button>
    </div>
  );
}

function Uebersicht({ kurs, kapitel, zugang, lehrkraft }: { kurs: KursEintrag; /** dorthin springen */ kapitel?: string; zugang: KursZugang | null; lehrkraft: boolean }) {
  useKapitelStelle(kapitel ? `kap-${kapitel}` : null);
  const stand = fortschrittSpeicher().lesen(kurs.id);
  const kapitelListe = sichtbareKapitel(zugang, kurs);
  const weiter = naechstesOffenes(offeneKapitel(zugang, kurs), stand);
  const nummern = levelNummern(kurs);
  const alleLevel = kapitelListe.flatMap((k) => pflichtLevel(k.level));
  const gesamt = alleLevel.length;
  const geschafftGesamt = alleLevel.filter((l) => stand[l.id]?.geschafft).length;
  const messen = ersterMessauftrag(offeneKapitel(zugang, kurs));
  const wiederholen = kurs.kapitel.some((k) => k.fazit) || wiederholFragen(kapitelListe).length > 0;
  const beantwortet = kursGeschafft(kurs.kapitel, stand);
  const folgekurs = useNaechsterKurs(kurs);
  const danach = beantwortet ? folgekurs : null;
  const alleFertig = gesamt > 0 && geschafftGesamt === gesamt;
  const frei = kurs.sim !== null && (laborOffen(zugang, kurs.id) || lehrkraft);
  return (
    <main className="page kurs-seite">
      <PlanWeg kursId={kurs.id} />
      <nav className="breadcrumb" aria-label="Pfad"><KurseLink lehrkraft={lehrkraft} /><span className="crumb-sep" aria-hidden="true">›</span><span aria-current="page">{kurs.titel}</span></nav>
      {lehrkraft && <VorschauHinweis />}
      <header className="kurs-kopf kurs-kopf-bild">
        <KursBild id={kurs.id} className="kurs-kopf-vorschau" />
        <h1>{kurs.titel}</h1>
        {kurs.leitfrage
          ? <p className="kurs-leitfrage"><RichText text={kurs.leitfrage} /></p>
          : kurs.beschreibung && !beantwortet && <KursBeschreibung text={kurs.beschreibung} />}
        {/* Fazite und die Antwort auf die Leitfrage stehen am Kapitelende im Level und unter „Wiederholen“, nicht noch einmal hier */}
        {alleFertig && <p className="kurs-schon"><Check size={18} aria-hidden="true" /> Kurs geschafft</p>}
        {gesamt > 0 && !alleFertig && (
          <div className="kurs-gesamt">
            <progress max={gesamt} value={geschafftGesamt} aria-label="Fortschritt im ganzen Kurs" />
            <span>{geschafftGesamt} von {gesamt} Level geschafft</span>
          </div>
        )}
        {(weiter || danach || messen || wiederholen || frei) && (
          <div className="kurs-aktionen">
            {weiter && <a className="button primary" href={`#/kurs/${kurs.id}/${weiter.levelId}`}>{Object.keys(stand).length ? "Weiter" : "Los geht’s"} <ArrowRight size={20} aria-hidden="true" /></a>}
            {danach && <a className={"button " + (weiter ? "secondary" : "primary")} href={`#/kurs/${danach.id}`} aria-label={`Nächster Kurs: ${danach.titel}`}>Nächster Kurs <ArrowRight size={20} aria-hidden="true" /></a>}
            {messen && <a className="button secondary" href={`#/kurs/${kurs.id}/${messen}`}><Ruler size={18} aria-hidden="true" /> Selbst messen</a>}
            {wiederholen && <a className={"button " + (weiter || danach ? "secondary" : "primary")} href={`#/kurs/${kurs.id}/wiederholen`}><History size={18} aria-hidden="true" /> Wiederholen</a>}
            {frei && <a className="button ghost" href={`#/kurs/${kurs.id}/labor`}><FlaskConical size={18} aria-hidden="true" /> Frei experimentieren</a>}
            {lehrkraft && kurs.sim !== null && <span className="kurs-aktionen-hinweis">Freies Experimentieren für Kinder: erst nach Freischaltung</span>}
          </div>
        )}
        {!weiter && !alleFertig && kapitelListe.length > 0 && <p className="kurs-schon"><Check size={18} aria-hidden="true" /> Mach weiter, sobald die nächsten Level offen sind.</p>}
      </header>
      {kapitelListe.length === 0 && <p className="kurs-leer">Dieser Kurs kommt bald.</p>}
      {kapitelListe.map((k) => {
        const f = kapitelFortschritt(k, stand);
        // geschafft ist ein Kapitel erst mit allen Leveln (auch denen, die gerade nicht freigegeben sind)
        const fertig = kapitelGeschafft(kurs.kapitel.find((c) => c.id === k.id)!, stand);
        return (
          <section key={k.id} className="kurs-kapitel" aria-labelledby={`kap-${k.id}`}>
            <div className="kurs-kapitel-kopf">
              <h2 id={`kap-${k.id}`}>{k.titel}</h2>
              <span className="kurs-kapitel-rechts">
                {k.niveau === "eA" && <span className="kurs-ea">erhöhtes Niveau</span>}
                {(fertig || lehrkraft) && <DazuUeben kapitel={k} kurz />}
                <span className="kurs-zaehler">{f.geschafft} von {f.gesamt}</span>
              </span>
              {k.frage && !fertig && <p className="kurs-kapitelfrage"><RichText text={k.frage} /></p>}
            </div>
            <ol className="kurs-levels">
              {k.level.map((l, i) => {
                const s = stand[l.id];
                const naechstes = weiter?.levelId === l.id;
                if (!levelOffen(zugang, l.id)) {
                  return (
                    <li key={l.id}>
                      <div className="kurs-level-kachel gesperrt" aria-disabled="true">
                        <span className="kurs-level-nr" aria-hidden="true"><Lock size={18} /></span>
                        <span className="kurs-level-text">
                          <span className="kurs-level-titel">{l.titel}{l.zusatz && <span className="kurs-freiwillig">freiwillig</span>}</span>
                          <span className="kurs-level-sperre">{sperrText(zugang, l.id)}</span>
                        </span>
                      </div>
                    </li>
                  );
                }
                return (
                  <li key={l.id}>
                    <a className={"kurs-level-kachel" + (istErklaer(l) ? " erklaeren" : "") + (s?.geschafft ? " fertig" : "") + (naechstes ? " naechstes" : "")} href={`#/kurs/${kurs.id}/${l.id}`}>
                      <span className="kurs-level-nr" aria-hidden="true">{s?.geschafft ? <Check size={20} /> : nummern.get(l.id) ?? i + 1}</span>
                      <span className="kurs-level-text">
                        <span className="kurs-level-titel">{l.titel}{l.zusatz && <span className="kurs-freiwillig">freiwillig</span>}{s?.geschafft && <span className="visually-hidden"> (geschafft)</span>}{istErklaer(l) && <><BookOpen size={16} aria-hidden="true" className="kurs-art-icon" /><span className="visually-hidden"> (Erklär-Level)</span></>}{istVersuch(l) && l.messauftrag && <><Ruler size={16} aria-hidden="true" className="kurs-art-icon" /><span className="visually-hidden"> (Messauftrag)</span></>}</span>
                      </span>
                      {naechstes && <span className="kurs-weiter" aria-hidden="true">Weiter <ArrowRight size={16} /></span>}
                    </a>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </main>
  );
}
