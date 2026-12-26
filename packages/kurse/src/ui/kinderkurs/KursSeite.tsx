// Kursseiten der Kinder: #/kurs (Liste), #/kurs/<id> (Kapitel und Level), #/kurs/<id>/<level> (Level),
// #/kurs/<id>/<kapitel> (Übersicht an der Stelle des Kapitels).
// Die App gibt ihre Kurse und je Kurs die Ansicht des Levels mit; Freigaben, Fortschritt und Wege macht diese Seite.
import { Suspense, type ComponentType, type ReactNode } from "react";
import { ArrowRight, Check, Lock } from "lucide-react";
import { Loading } from "@schule/kern/src/ui/common";
import type { MeldendePerson } from "@schule/kern/src/ui/useKursMelden";
import { leaveToPlan } from "@schule/kern/src/ui/returnTo";
import { folgeLevel, fortschritt, GESPERRT_TEXT, levelFreigegeben, levelOffen, naechstesOffenes, offeneKapitel, sichtbareKapitel, sichtbareKurse, sperrText, type KinderKurs, type KursStand, type KursZugang, type LevelStand } from "./kurs";
import { schreibeStand } from "./speicher";
import { useKurse } from "./useKurse";
import { PlanWeg, useKapitelStelle } from "../planWeg";
import { KursBild } from "./KursBild";
import { vorschauWerte } from "../vorschauWerte";
import "./kinderkurs.css";

export interface LevelAnsichtProps {
  kurs: KinderKurs;
  levelId: string;
  /** Stand des Levels ändern (bezieht sich auf das Level, das gerade offen ist) */
  aendere(aenderung: (alt: LevelStand) => Partial<LevelStand>): void;
  /** nächstes offenes Level oder null am Ende */
  folge: string | null;
  /** öffnet ein Level des Kurses, ohne Angabe die Übersicht */
  oeffne(levelId?: string): void;
  /** von der Lehrkraft festgelegte Einstellungen des Kurses: id → Wert; in ihrer Vorschau die der gewählten Klasse */
  einstellungen?: Readonly<Record<string, string>>;
  /** wer hier spielt, für den Hinweis bei „Fehler melden“ */
  person: MeldendePerson;
}
/** Kurs und Level für „Fehler melden“ */
export function meldeStelle(kurs: KinderKurs, levelId?: string) {
  const level = kurs.kapitel.flatMap((k) => k.level).find((l) => l.id === levelId);
  return { id: kurs.id, titel: kurs.titel, ...(level ? { level: { id: level.id, titel: level.titel } } : {}) };
}
export type LevelAnsichten = Readonly<Record<string, ComponentType<LevelAnsichtProps>>>;

export interface KursExtraProps { kurs: KinderKurs; /** Adresse der Kursübersicht */ zurueck: string; person: MeldendePerson }
/** Zusatz neben den Leveln, je Kurs höchstens einer: Karte in der Übersicht und eigene Seite unter #/kurs/<kurs>/<id> */
export interface KursExtra { id: string; titel: string; text: string; Ansicht: ComponentType<KursExtraProps> }

const adresse = (kurs: string, level?: string) => `#/kurs/${encodeURIComponent(kurs)}${level ? "/" + encodeURIComponent(level) : ""}`;

/** Lehrkraft kam über „Ausprobieren“ von ihrer Kursseite (teacher-course/TeacherCourses, KURS_HERKUNFT): Dorthin geht es zurück */
function herkunft(): string {
  try { const h = sessionStorage.getItem("kurse.herkunft"); if (h?.startsWith("#/")) return h; } catch { /* privates Fenster */ }
  return "#/lehrkraft/kurse";
}
const zurHerkunft = (e: { preventDefault(): void }) => { e.preventDefault(); leaveToPlan(herkunft()); };

export function KursSeite({ kurse, ansichten, extras = {}, kurs: kursId, level, jahrgaenge = null, lehrkraft = false }: {
  kurse: readonly KinderKurs[];
  ansichten: LevelAnsichten;
  extras?: Readonly<Record<string, KursExtra>>;
  kurs?: string;
  level?: string;
  /** Klassenstufen des Kindes; null (Lehrkraft, Gast): alle Kurse */
  jahrgaenge?: readonly number[] | null;
  /** angemeldete Lehrkraft: Vorschau */
  lehrkraft?: boolean;
}) {
  const { laedt, zugang, stand } = useKurse();
  const kurs = kurse.find((k) => k.id === kursId);
  if (kursId && !kurs) return <Hinweis titel="Kurs nicht gefunden" zurueck="#/kurs" />;
  if (laedt) return <main className="page kikurs-seite">{kurs && !level && <h1>{kurs.titel}</h1>}<Loading /></main>;
  if (!kurs) return <Kursliste kurse={sichtbareKurse(zugang, kurse, jahrgaenge)} zugang={zugang} stand={stand} />;
  if (sichtbareKapitel(zugang, kurs).length === 0) return <Hinweis titel={kurs.titel} text={GESPERRT_TEXT} zurueck="#/kurs" />;
  const extra = extras[kurs.id];
  const person = lehrkraft ? "lehrkraft" : jahrgaenge ? "kind" : "gast";
  if (!level || kurs.kapitel.some((k) => k.id === level)) return <Uebersicht kurs={kurs} stelle={level} zugang={zugang} stand={stand} lehrkraft={lehrkraft} extra={extra} />;
  if (extra?.id === level) return <Suspense fallback={<Loading />}><extra.Ansicht kurs={kurs} zurueck={adresse(kurs.id)} person={person} /></Suspense>;

  const gemeint = kurs.kapitel.flatMap((k) => k.level).find((l) => l.id === level);
  const Ansicht = ansichten[kurs.id];
  if (!gemeint || !Ansicht) return <Hinweis titel="Level nicht gefunden" zurueck={adresse(kurs.id)} />;
  if (!levelOffen(zugang, level)) return <Hinweis titel={gemeint.titel} text={levelFreigegeben(zugang, level) ? sperrText(zugang, level) : GESPERRT_TEXT} zurueck={adresse(kurs.id)} />;
  // ohne key: Beim nächsten Level bleibt ein Spiel geladen und tauscht nur seinen Inhalt
  return (
    <Suspense fallback={<Loading />}>
      <Ansicht
        kurs={kurs}
        levelId={level}
        aendere={(aenderung) => schreibeStand(level, aenderung)}
        folge={folgeLevel(offeneKapitel(zugang, kurs), level)}
        einstellungen={lehrkraft ? vorschauWerte(kurs.id) : zugang?.settings?.[kurs.id]}
        person={person}
        oeffne={(id) => { location.hash = adresse(kurs.id, id); }}
      />
    </Suspense>
  );
}

function Hinweis({ titel, text, zurueck }: { titel: string; text?: string; zurueck: string }) {
  return (
    <main className="page narrow">
      <h1>{titel}</h1>
      {text && <p>{text}</p>}
      <p><a href={zurueck}>{zurueck === "#/kurs" ? "Zu den Kursen" : "Zurück zum Kurs"}</a></p>
    </main>
  );
}

function Balken({ geschafft, gesamt }: { geschafft: number; gesamt: number }) {
  return (
    <span className="kikurs-balken">
      <progress max={gesamt} value={geschafft} aria-hidden="true" />
      <span>{geschafft} von {gesamt} geschafft</span>
    </span>
  );
}

function Kursliste({ kurse, zugang, stand }: { kurse: KinderKurs[]; zugang: KursZugang | null; stand: KursStand }) {
  return (
    <main className="page kikurs-seite">
      <h1>Kurse</h1>
      {kurse.length === 0 && <p>Deine Lehrkraft hat noch keinen Kurs für dich freigegeben.</p>}
      <ul className="kikurs-liste">
        {kurse.map((k) => (
          <li key={k.id}>
            <a className="kikurs-karte" href={adresse(k.id)}>
              <KursBild kurs={k} />
              <strong>{k.titel}</strong>
              <Balken {...fortschritt(sichtbareKapitel(zugang, k), stand)} />
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}

function Uebersicht({ kurs, stelle, zugang, stand, lehrkraft, extra }: { kurs: KinderKurs; /** Kapitel, zu dem die Seite springt */ stelle?: string; zugang: KursZugang | null; stand: KursStand; lehrkraft: boolean; extra?: KursExtra }) {
  useKapitelStelle(stelle ? `kapitel-${stelle}` : null);
  const kapitel = sichtbareKapitel(zugang, kurs);
  const weiter = naechstesOffenes(offeneKapitel(zugang, kurs), stand);
  const gesamt = fortschritt(kapitel, stand);
  const fertig = gesamt.geschafft === gesamt.gesamt;
  // Nummern im ganzen Kurs, auch wenn einzelne Level gerade nicht freigegeben sind
  const nummern = new Map(kurs.kapitel.flatMap((k) => k.level).map((l, i) => [l.id, i + 1]));
  return (
    <main className="page kikurs-seite">
      <PlanWeg kursId={kurs.id} />
      <nav className="breadcrumb" aria-label="Pfad">
        {lehrkraft ? <a href={herkunft()} onClick={zurHerkunft}>Kurse</a> : <a href="#/kurs">Kurse</a>}
        <span className="crumb-sep" aria-hidden="true">›</span><span aria-current="page">{kurs.titel}</span>
      </nav>
      {lehrkraft && (
        <p className="kikurs-vorschau" role="note">
          <span>Vorschau: So sehen die Kinder diesen Kurs. Für dich sind alle Level offen.</span>
          <a href={herkunft()} onClick={zurHerkunft}>Vorschau beenden</a>
        </p>
      )}
      <header className="kikurs-kopf">
        <div>
          <h1>{kurs.titel}</h1>
          {kurs.beschreibung && <p>{kurs.beschreibung}</p>}
          <Balken {...gesamt} />
          {weiter
            ? <a className="button primary" href={adresse(kurs.id, weiter)}>{gesamt.geschafft ? "Weiter" : "Los geht’s"} <ArrowRight size={20} aria-hidden="true" /></a>
            : <p className="kikurs-fertig"><Check size={18} aria-hidden="true" /> {fertig ? "Du hast alles geschafft, was offen ist." : "Mach weiter, sobald die nächsten Level offen sind."}</p>}
        </div>
        <KursBild kurs={kurs} />
      </header>
      {extra && (
        <a className="kikurs-karte kikurs-extra" href={adresse(kurs.id, extra.id)}>
          <span><strong>{extra.titel}</strong>{extra.text}</span>
          <ArrowRight size={22} aria-hidden="true" />
        </a>
      )}
      {kapitel.map((k) => (
        <section key={k.id} aria-labelledby={`kapitel-${k.id}`}>
          <h2 id={`kapitel-${k.id}`}>{k.titel}</h2>
          {k.frage && <p className="kikurs-frage">{k.frage}</p>}
          <ol className="kikurs-level">
            {k.level.map((l) => {
              const geschafft = !!stand.get(l.id)?.geschafft;
              const offen = levelOffen(zugang, l.id);
              const inhalt: ReactNode = (
                <>
                  <span className="kikurs-nr" aria-hidden="true">{!offen ? <Lock size={18} /> : geschafft ? <Check size={20} /> : nummern.get(l.id)}</span>
                  <span>{l.titel}{l.zusatz && <small>freiwillig</small>}{geschafft && <span className="visually-hidden"> (geschafft)</span>}{!offen && <small>{sperrText(zugang, l.id)}</small>}</span>
                </>
              );
              return (
                <li key={l.id}>
                  {offen
                    ? <a className={(geschafft ? "fertig" : "") + (weiter === l.id ? " dran" : "")} href={adresse(kurs.id, l.id)}>{inhalt}</a>
                    : <span className="zu">{inhalt}</span>}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </main>
  );
}
