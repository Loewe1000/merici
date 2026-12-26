// Kurse für Kinder: Welten nach Bereich → Kapitel → Level-Kacheln (Merici-Oberfläche, nicht Nutrottos eigene).
import { TREIBGUT_TASK } from "../../course/universes/treibgutTasks";
import { Check, ChevronRight, Lock, Sparkles, EyeOff } from "lucide-react";
import { Crumbs } from "@schule/kern/src/ui/layout";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { bereichInfo, BEREICHE } from "../../course/areas";
import { href } from "@app/src/ui/router";
import { useCourseData } from "./courseStore";
import { cardsOfArea, chapterLabel, worldCards, type ChapterRow, type LevelTile, type WorldCard } from "./model";
import { useFigur } from "../../course/useFigur";
import { figurText } from "../../course/figur";
import "./courses.css";

function Bar({ value, total }: { value: number; total: number }) {
  return <span className="meter course-meter" aria-hidden="true"><span style={{ width: (total ? Math.round((value / total) * 100) : 0) + "%" }} /></span>;
}

/** „Pflicht 3 von 5 geschafft · freiwillig 1“; Welten ohne Pflicht: „2 von 6 geschafft“ */
const standText = (card: { pflichtDone: number; pflicht: number; done: number; total: number }, anwenden: boolean) => {
  if (anwenden || card.pflicht === 0) return `${card.done} von ${card.total} geschafft`;
  const kuer = Math.max(0, card.done - card.pflichtDone);
  return `Pflicht ${card.pflichtDone} von ${card.pflicht} geschafft${card.total > card.pflicht ? ` · freiwillig ${kuer}` : ""}`;
};

function WorldCardView({ card }: { card: WorldCard }) {
  const anwenden = card.area === "anwenden";
  const body = (
    <>
      <span className="course-card__pic" aria-hidden="true"><img src={card.image} alt="" loading="lazy" decoding="async" /></span>
      <span className="course-card__body">
        <span className="course-card__title" lang="de">{card.title}</span>
        <span className="course-card__text">{card.tagline}</span>
        {card.playable ? (
          <span className="course-card__stand">
            <Bar value={anwenden || card.pflicht === 0 ? card.done : card.pflichtDone} total={anwenden || card.pflicht === 0 ? card.total : card.pflicht} />
            <span>{standText(card, anwenden)}</span>
          </span>
        ) : (
          <span className="tag course-soon"><Sparkles size={12} aria-hidden="true" /> kommt bald</span>
        )}
      </span>
      {card.playable && <ChevronRight className="chapter-chevron" size={22} aria-hidden="true" />}
    </>
  );
  return card.playable
    ? <a className="course-card" href={card.id === "treibgut" ? href.kursLevel(TREIBGUT_TASK) : card.id === "burg" ? href.kurseKapitel("burg", "welt-burg") : href.kurseWelt(card.id)}>{body}</a>
    : <div className="course-card is-soon" aria-disabled="true">{body}</div>;
}

export function CoursesPage({ userId }: { userId: string }) {
  const { catalog, standing, error, reload } = useCourseData(userId);
  useFigur();
  return (
    <main className="page" id="main">
      <header className="course-head">
        <h1 className="page-title">Kurse</h1>
        <p className="muted">Programmieren in Nutrottos Welten, Schritt für Schritt.</p>
        <p className="level-legend muted"><span className="tag level-mark pflicht">Pflicht</span> brauchst du zum Weitermachen, <span className="tag level-mark kuer">freiwillig</span> kannst du zusätzlich lösen.</p>
      </header>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!catalog || !standing ? (!error && <Loading />) : <Areas catalog={catalog} standing={standing} />}
    </main>
  );
}

function Areas({ catalog, standing }: { catalog: NonNullable<ReturnType<typeof useCourseData>["catalog"]>; standing: NonNullable<ReturnType<typeof useCourseData>["standing"]> }) {
  const cards = worldCards(catalog, standing);
  if (cards.length === 0) {
    return <p className="muted">Deine Lehrkraft hat noch keinen Kurs für dich freigegeben.</p>;
  }
  return (
    <>
      {BEREICHE.map((area) => {
        const list = cardsOfArea(cards, area.id);
        if (list.length === 0) return null;
        return (
          <section className="section" key={area.id} aria-labelledby={`area-${area.id}`}>
            <div>
              <h2 id={`area-${area.id}`} className="kid-h2">{area.label}</h2>
              <p className="muted course-area-text">{bereichInfo(area.id).kurz}</p>
            </div>
            <div className="course-grid">{list.map((card) => <WorldCardView key={card.id} card={card} />)}</div>
          </section>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------- Kapitel einer Welt

function ChapterTileView({ world, row }: { world: WorldCard; row: ChapterRow }) {
  const anwenden = world.area === "anwenden";
  const body = (
    <>
      <span className="chapter-number" aria-hidden="true">{row.number}</span>
      <span className="chapter-text">
        <span className="chapter-title" lang="de">{row.chapter.title}</span>
        <span className="chapter-sub">{row.chapter.description}</span>
        {row.playable ? (
          <span className="course-card__stand">
            <Bar value={anwenden || row.pflicht === 0 ? row.done : row.pflichtDone} total={anwenden || row.pflicht === 0 ? row.total : row.pflicht} />
            <span>{standText(row, anwenden)}</span>
          </span>
        ) : <span className="tag course-soon"><Sparkles size={12} aria-hidden="true" /> kommt bald</span>}
      </span>
      {row.playable && <ChevronRight className="chapter-chevron" size={22} aria-hidden="true" />}
    </>
  );
  return row.playable
    ? <a className={"chapter-tile" + (row.open ? "" : " muted-tile")} href={href.kurseKapitel(world.id, row.chapter.id)}>{body}</a>
    : <div className="chapter-tile muted-tile" aria-disabled="true">{body}</div>;
}

export function WorldPage({ userId, world }: { userId: string; world: string }) {
  const { catalog, standing, error, reload } = useCourseData(userId);
  useFigur();
  const card = catalog && standing ? worldCards(catalog, standing).find((item) => item.id === world) : undefined;
  return (
    <main className="page" id="main">
      <Crumbs items={[{ label: "Kurse", href: href.kurse() }, { label: card?.title ?? "…" }]} />
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!catalog || !standing ? (!error && <Loading />) : !card ? (
        <NotAvailable text="Diesen Kurs hat deine Lehrkraft noch nicht freigegeben." />
      ) : (
        <>
          <header className="course-head">
            <h1 className="page-title">{card.title}</h1>
            <p className="muted">{card.tagline}</p>
            <p className="course-card__stand">
              <Bar value={card.area === "anwenden" || card.pflicht === 0 ? card.done : card.pflichtDone} total={card.area === "anwenden" || card.pflicht === 0 ? card.total : card.pflicht} />
              <span>{standText(card, card.area === "anwenden")}</span>
            </p>
          </header>
          <div className="chapter-grid">{card.chapters.map((row) => <ChapterTileView key={row.chapter.id} world={card} row={row} />)}</div>
        </>
      )}
    </main>
  );
}

// ---------------------------------------------------------------- Level-Kacheln

/** Was eine Knobelaufgabe ist (Hinweis beim Darüberfahren und in der Legende) */
const KNOBEL_TEXT = "Knobelaufgabe: besonders knifflig, freiwillig";

function LevelTileView({ tile }: { tile: LevelTile }) {
  const { task, state } = tile;
  const figur = useFigur();
  const mark = task.knobel ? "Knobelaufgabe" : tile.pflicht ? "Pflicht" : "freiwillig";
  const markClass = tile.pflicht ? "pflicht" : "kuer";
  const content = (
    <>
      <span className={`level-number${state.kind === "done" ? " is-done" : ""}`} aria-hidden="true">
        {state.kind === "done" ? <Check size={22} strokeWidth={3} /> : state.kind === "locked" ? <Lock size={18} /> : tile.number}
      </span>
      <span className="level-text">
        <span className="level-title">{figurText(task.title, figur)}</span>
        <span className="level-sub">{figurText(task.concept, figur)}</span>
        {state.kind === "locked" && <span className="level-reason"><Lock size={13} strokeWidth={2.6} aria-hidden="true" /> {state.text}</span>}
        {state.kind === "soon" && <span className="level-reason">Kommt bald</span>}
        {tile.abgewaehlt && <span className="level-reason"><EyeOff size={13} strokeWidth={2.6} aria-hidden="true" /> Abgewählt, die Kinder sehen es nicht</span>}
      </span>
      <span className="level-marks">
        {state.kind === "done"
          ? <span className="tag free">geschafft</span>
          : <span className={`tag level-mark ${markClass}`} title={task.knobel ? KNOBEL_TEXT : undefined}>{task.knobel ? "★ Knobelaufgabe" : mark}</span>}
      </span>
    </>
  );
  const label = `${task.title}, ${mark}${state.kind === "done" ? ", geschafft" : state.kind === "locked" ? ", gesperrt: " + state.text : state.kind === "soon" ? ", kommt bald" : ""}${tile.abgewaehlt ? ", abgewählt" : ""}`;
  return state.kind === "open" || state.kind === "done"
    ? <a className={`level-tile ${state.kind}`} href={href.kursLevel(task.id)} aria-label={label}>{content}</a>
    : <div className={`level-tile ${state.kind}`} aria-label={label} aria-disabled="true">{content}</div>;
}

export function ChapterPage({ userId, world, chapterId }: { userId: string; world: string; chapterId: string }) {
  const { catalog, standing, error, reload } = useCourseData(userId);
  useFigur();
  const card = catalog && standing ? worldCards(catalog, standing).find((item) => item.id === world) : undefined;
  const row = card?.chapters.find((item) => item.chapter.id === chapterId);
  return (
    <main className="page" id="main">
      <Crumbs items={[{ label: "Kurse", href: href.kurse() }, { label: card?.title ?? "…", href: card ? href.kurseWelt(card.id) : undefined }, { label: row ? chapterLabel(row.chapter) : "…" }]} />
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!catalog || !standing ? (!error && <Loading />) : !card || !row ? (
        <NotAvailable text="Dieses Kapitel hat deine Lehrkraft noch nicht freigegeben." />
      ) : (
        <>
          <header className="course-head">
            <h1 className="page-title">{row.chapter.title}</h1>
            <p className="muted">{figurText(row.chapter.description, "nutrotto")}</p>
            <p className="course-card__stand">
              <Bar value={row.pflichtDone} total={row.pflicht} />
              <span>{standText(row, card.area === "anwenden")}</span>
            </p>
            <p className="level-legend muted"><span className="tag level-mark pflicht">Pflicht</span> brauchst du für den nächsten Schritt · <span className="tag level-mark kuer">freiwillig</span> kannst du zusätzlich lösen{row.tiles.some((tile) => tile.task.knobel) && <> · <span className="tag level-mark kuer">★ Knobelaufgabe</span> besonders knifflig, freiwillig</>}</p>
          </header>
          <div className="level-grid">{row.tiles.map((tile) => <LevelTileView key={tile.task.id} tile={tile} />)}</div>
        </>
      )}
    </main>
  );
}

function NotAvailable({ text }: { text: string }) {
  return (
    <div className="empty">
      <p>{text}</p>
      <a className="button secondary" href={href.kurse()}>Zu den Kursen</a>
    </div>
  );
}
