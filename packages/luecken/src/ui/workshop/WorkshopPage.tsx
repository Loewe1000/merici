// Aufgaben-Werkstatt (Lehrkräfte mit Recht „Aufgaben-Autor:in“, „Aufgaben-Moderation“, „Themen-Moderation“ und Admins):
// Übersicht der Übungen (meine · zur Freigabe · freigegeben · zurückgezogen) und der Weg zum Editor.
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronRight, FilePlus2, FlaskConical, Hammer, MessageSquare, TriangleAlert, Type } from "lucide-react";
import { locateBlock } from "@app/src/content";
import type { User, WorkshopBlockSummary } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { Dialog, ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { Empty, Hint, PageHead } from "@schule/kern/src/ui/layout";
import { href, navigate } from "@app/src/ui/router";
import { BlockPickerDialog } from "@app/src/ui/BlockPicker";
import { StatusChip, TestChip } from "./chips";
import { SectionPicker } from "./SectionPicker";
import { WorkshopEditor } from "./WorkshopEditor";
import { exampleTemplate, exampleTexts, placeText, similarTitles, versionText, whenText } from "./util";
import { GuideDialog, GuideLink } from "./Guide";
import { useFormulaNotation } from "./notationPref";
import { convertTemplate } from "../../content/workshop/notation";
import "./workshop.css";

function workshopRights(user: User) {
  const has = (right: string) => !!user.isAdmin || !!user.rights?.includes(right as never);
  return { admin: !!user.isAdmin, author: has("author"), moderator: has("moderator"), topics: has("topics") };
}

export function WorkshopPage({ user, blockId }: { user: User; blockId: string | null }) {
  if (blockId) return <WorkshopEditor key={blockId} user={user} blockId={blockId} />;
  return <WorkshopList user={user} />;
}

function Row({ item, showOwner, openable, mine = false, also }: { item: WorkshopBlockSummary; showOwner: boolean; openable: boolean; /** eigene Übung in einer Liste mit allen: kennzeichnen */ mine?: boolean; /** Hinweis, dass die Übung auch in einer anderen Liste steht */ also?: string }) {
  const body = (
    <>
      <span className="ws-row-main">
        <strong className="ws-row-title">{item.title || "(ohne Titel)"}</strong>
        <span className="ws-row-place muted small-print">
          {item.replaces ? "ersetzt eingebaute Übung · " : ""}{placeText(item.sectionId)}
        </span>
      </span>
      <span className="ws-row-meta">
        <StatusChip status={item.status} />
        <TestChip ok={item.testOk} />
        <span className="ws-ver small-print muted">{versionText(item)}</span>
        {showOwner && item.ownerName && <span className="small-print muted">{item.ownerName}</span>}
        {mine && <span className="ws-chip">eigene</span>}
        {also && <span className="small-print muted">{also}</span>}
        {item.commentCount > 0 && <span className="small-print muted ws-comments"><MessageSquare size={14} aria-hidden="true" /> {item.commentCount} Kommentar{item.commentCount === 1 ? "" : "e"}</span>}
        {!!item.newReports && <span className="ws-chip st-draft ws-new-reports" title="Neue Meldungen „Ergibt keinen Sinn?“ zu dieser Übung">{item.newReports} neue Meldung{item.newReports === 1 ? "" : "en"}</span>}
        <span className="small-print muted">{whenText(item.updatedAt)}</span>
      </span>
      {openable ? <ChevronRight size={18} aria-hidden="true" className="ws-row-go" /> : <span />}
    </>
  );
  return (
    <li>
      {openable
        ? <a className="ws-row" href={href.teacherWorkshop(item.id)}>{body}</a>
        : <div className="ws-row closed" title="Den Inhalt eines Entwurfs sehen nur die Autor:in und die Aufgaben-Moderation.">{body}</div>}
    </li>
  );
}

function Section({ title, items, showOwner, empty, openable, ownId }: { title: string; items: WorkshopBlockSummary[]; showOwner: boolean; empty?: string; openable: (item: WorkshopBlockSummary) => boolean; ownId?: string }) {
  if (!items.length && !empty) return null;
  return (
    <section className="ws-section">
      <h2 className="ws-section-title">{title} <span className="muted ws-section-count">{items.length}</span></h2>
      {items.length ? <ul className="ws-list">{items.map((item) => <Row key={item.id} item={item} showOwner={showOwner} openable={openable(item)} mine={!!ownId && item.ownerId === ownId} />)}</ul> : <p className="muted ws-empty">{empty}</p>}
    </section>
  );
}

function WorkshopList({ user }: { user: User }) {
  const rights = workshopRights(user);
  const [items, setItems] = useState<WorkshopBlockSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [guide, setGuide] = useState(false);
  const load = useCallback(() => {
    setError(null);
    api.workshopBlocks().then(setItems).catch((err) => setError(errorMessage(err)));
  }, []);
  useEffect(load, [load]);

  const lists = useMemo(() => {
    const all = items ?? [];
    const mine = all.filter((item) => item.ownerId === user.id);
    const others = all.filter((item) => item.ownerId !== user.id);
    return {
      mine,
      submitted: others.filter((item) => item.status === "submitted"),
      /** Moderation: alle eingereichten, auch die eigenen (mit Kennzeichen) */
      submittedAll: all.filter((item) => item.status === "submitted"),
      published: others.filter((item) => item.status === "published"),
      drafts: others.filter((item) => item.status === "draft"),
      archived: others.filter((item) => item.status === "archived"),
    };
  }, [items, user.id]);
  const moderating = rights.moderator;
  /** Moderation und Admin sehen alle; Themen-Moderation sieht in der Liste auch Entwürfe, öffnen darf sie nur freigegebene */
  const watching = moderating || rights.topics;
  const openable = (item: WorkshopBlockSummary) => rights.admin || moderating || item.ownerId === user.id || (rights.topics && item.publishedVersion !== null);
  const canCreate = rights.author || rights.admin;
  const newReports = (items ?? []).reduce((sum, item) => sum + (item.newReports ?? 0), 0);
  const reportBlocks = (items ?? []).filter((item) => item.newReports).length;

  return (
    <main className="page teacher-page ws-page page--wide">
      <PageHead
        title="Werkstatt"
        meta="Eigene Übungen bauen, prüfen und für alle freigeben, ohne Programmieren."
        actions={(
          <>
            <GuideLink onOpen={() => setGuide(true)} />
            {/* Moderation/Admin: feste Texte eingebauter Übungen korrigieren (ohne den Generator anzufassen) */}
            {moderating && <a className="button secondary" href="#/lehrkraft/texte"><Type size={20} aria-hidden="true" /> Texte eingebauter Übungen</a>}
            {canCreate && !!items?.length && <button type="button" className="button primary" onClick={() => setCreating(true)}><FilePlus2 size={20} aria-hidden="true" /> Neue Übung</button>}
          </>
        )}
      />
      {error && <ErrorBox message={error} onRetry={load} />}
      {!items && !error && <Loading />}
      {items && newReports > 0 && (
        <div className="notice notice-info" role="status">
          <p><strong>{newReports} neue Meldung{newReports === 1 ? "" : "en"}</strong> („Ergibt keinen Sinn?“) zu {reportBlocks === 1 ? "einer Übung" : `${reportBlocks} Übungen`}. Sie sind in der Liste markiert. Öffne die Übung und lies den Reiter „Meldungen“.</p>
        </div>
      )}
      {items && (
        <>
          {!items.length && (
            <Empty icon={<Hammer size={28} aria-hidden="true" />} title="Noch keine Übungen in der Werkstatt" text={canCreate ? "So kommst du zu deiner ersten Übung:" : "Sobald Übungen eingereicht werden, erscheinen sie hier."}>
              {canCreate && (
                <>
                  <ol className="ws-start-steps">
                    <li><strong>Anlegen:</strong> „Neue Übung“ mit dem Start „Leer“. Die Anleitung führt dich Schritt für Schritt. Zum Anschauen und Abwandeln gibt es außerdem das Beispiel ({exampleTexts.name}).</li>
                    <li><strong>Bearbeiten und testen:</strong> Texte, Zahlen und Antworten ändern, mit „Testen“ prüfen lassen.</li>
                    <li><strong>Einreichen:</strong> Die Moderation prüft die Übung und gibt sie für alle Schüler:innen frei.</li>
                  </ol>
                  <div className="ws-start-actions">
                    <button type="button" className="button primary" onClick={() => setCreating(true)}><FilePlus2 size={20} aria-hidden="true" /> Neue Übung</button>
                  </div>
                </>
              )}
            </Empty>
          )}
          {(canCreate || lists.mine.length > 0) && items.length > 0 && (
            <Section title="Meine Übungen" items={moderating ? lists.mine.filter((item) => item.status !== "submitted") : lists.mine} showOwner={false} empty={moderating && lists.mine.length ? "Deine eingereichten Übungen stehen unter „Zur Freigabe eingereicht“." : "Du hast noch keine eigene Übung."} openable={openable} />
          )}
          {watching && items.length > 0 && (
            <>
              {moderating && <Section title="Zur Freigabe eingereicht" items={lists.submittedAll} showOwner ownId={user.id} empty="Nichts zur Freigabe eingereicht." openable={openable} />}
              <Section title="Freigegeben" items={lists.published} showOwner openable={openable} />
              <Section title="Entwürfe anderer" items={lists.drafts} showOwner openable={openable} />
              {!moderating && <Section title="Eingereicht" items={lists.submitted} showOwner openable={openable} />}
              <Section title="Zurückgezogen" items={lists.archived} showOwner openable={openable} />
            </>
          )}
          {!watching && items.length > 0 && !lists.mine.length && <Hint>Hier erscheinen deine Übungen. Freigegeben werden sie von der Aufgaben-Moderation.</Hint>}
        </>
      )}
      {creating && <NewBlockDialog user={user} onClose={() => setCreating(false)} onCreated={(id) => navigate(href.teacherWorkshop(id))} />}
      {guide && <GuideDialog onClose={() => setGuide(false)} />}
    </main>
  );
}

// ---------------------------------------------------------------------------
// Neue Übung

type Start = "blank" | "example" | "builtin";

function NewBlockDialog({ user, onClose, onCreated }: { user: User; onClose: () => void; onCreated: (id: string) => void }) {
  const admin = !!user.isAdmin;
  const [title, setTitle] = useState("");
  const [sectionId, setSectionId] = useState<string | null>(null);
  const [start, setStart] = useState<Start>("example");
  const [builtinId, setBuiltinId] = useState<string | null>(null);
  /** bewusst nicht vorausgewählt: Ersetzen betrifft alle Kinder und Zuweisungen */
  const [replaces, setReplaces] = useState(false);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Fehler am jeweiligen Feld */
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; section?: string; builtin?: string }>({});
  const [own, setOwn] = useState<WorkshopBlockSummary[]>([]);
  const builtin = builtinId ? locateBlock(builtinId) : undefined;
  const notation = useFormulaNotation();

  // eigene Übungen für den Hinweis auf ähnliche Titel im selben Abschnitt
  useEffect(() => { api.workshopBlocks().then(setOwn).catch(() => undefined); }, []);

  const targetSection = start === "builtin" ? (builtin?.section.id ?? null) : sectionId;
  const similar = useMemo(
    () => similarTitles(title, targetSection, own.filter((item) => item.sectionId === targetSection).map((item) => item.title)),
    [title, targetSection, own],
  );

  const choose = (id: string) => {
    const found = locateBlock(id);
    setBuiltinId(id);
    setFieldErrors((current) => ({ ...current, builtin: undefined }));
    if (found) { setSectionId(found.section.id); if (!title.trim()) setTitle(found.block.title); }
  };

  /** Eingaben prüfen und die Fehler am Feld zeigen */
  function validate(): boolean {
    const errors: typeof fieldErrors = {};
    if (!title.trim()) errors.title = `Bitte gib einen Titel ein, z. B. „${exampleTexts.title}“.`;
    if (start === "builtin" && !builtin) errors.builtin = "Wähle die eingebaute Übung, mit der du beginnen möchtest.";
    if (start !== "builtin" && !sectionId) errors.section = "Wähle den Abschnitt im Katalog, in dem die Übung stehen soll.";
    setFieldErrors(errors);
    return !Object.keys(errors).length;
  }

  async function submit() {
    if (busy || !validate()) return;
    setBusy(true);
    setError(null);
    try {
      const name = title.trim();
      let created;
      if (start === "builtin" && builtin) {
        created = await api.createWorkshopBlock({ title: name, fromBuiltin: builtin.block.id, ...(replaces ? { replace: true } : { sectionId: builtin.section.id }) });
      } else if (start === "example") {
        let template = exampleTemplate(name);
        // Voreinstellung der Lehrkraft (Profil): Typst-Vorlagen starten umgewandelt
        if (notation === "typst") { try { template = convertTemplate(template, "typst"); } catch { /* bleibt TeX */ } }
        created = await api.createWorkshopBlock({ title: name, sectionId: sectionId!, template });
      } else {
        // das Gerüst legt der Server an, bei Typst-Voreinstellung gleich in dieser Schreibweise
        created = await api.createWorkshopBlock({ title: name, sectionId: sectionId!, ...(notation === "typst" ? { notation } : {}) });
      }
      onCreated(created.id);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const choices: { id: Start; label: string; text: string }[] = [
    { id: "example", label: `Beispiel (${exampleTexts.name})`, text: "Eine fertige Übung zum Abwandeln." },
    { id: "blank", label: "Leer", text: "Ein leerer Schritt. Zufallswerte, Felder und Texte setzt du selbst." },
    ...(admin ? [{ id: "builtin" as const, label: "Aus eingebauter Übung", text: "Beginnt bei Titel, Stufen und Platz einer vorhandenen Übung." }] : []),
  ];

  return (
    <Dialog
      title="Neue Übung"
      onClose={onClose}
      actions={(
        <>
          <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
          <button type="button" className="button primary" disabled={busy} onClick={() => void submit()}>{busy ? "Wird angelegt …" : "Anlegen"}</button>
        </>
      )}
    >
      <form className="form" onSubmit={(event) => { event.preventDefault(); void submit(); }} noValidate>
        <label className="field">
          <span>Titel (als Handlung)</span>
          <input value={title} aria-invalid={!!fieldErrors.title} onChange={(event) => { setTitle(event.target.value); if (fieldErrors.title) setFieldErrors((current) => ({ ...current, title: undefined })); }} placeholder="z. B. Prozentwerte im Alltag berechnen" autoFocus />
          {fieldErrors.title && <span className="ws-field-error" role="alert">{fieldErrors.title}</span>}
        </label>
        <fieldset className="field">
          <legend>Start</legend>
          <div className="ws-starts" role="radiogroup" aria-label="Start">
            {choices.map((choice) => (
              <button key={choice.id} type="button" role="radio" aria-checked={start === choice.id} className={"ws-start" + (start === choice.id ? " on" : "")} onClick={() => { setStart(choice.id); setFieldErrors({}); }}>
                <strong>{choice.label}</strong>
                <span className="small-print muted">{choice.text}</span>
              </button>
            ))}
          </div>
        </fieldset>
        {start === "builtin" ? (
          <div className="field">
            <span>Eingebaute Übung</span>
            <div className="ws-builtin">
              <button type="button" className="button secondary" onClick={() => setPicking(true)}><FlaskConical size={18} aria-hidden="true" /> {builtin ? "Andere wählen" : "Übung wählen"}</button>
              {builtin && <span><strong>{builtin.block.title}</strong><br /><span className="muted small-print">{placeText(builtin.section.id)}</span></span>}
            </div>
            {fieldErrors.builtin && <span className="ws-field-error" role="alert">{fieldErrors.builtin}</span>}
            {builtin && (
              <div className="notice notice-warn ws-builtin-warn" role="note">
                <TriangleAlert size={20} aria-hidden="true" />
                <p>Übernommen werden nur <strong>feste Beispielwerte</strong>, je Stufe eine Aufgabe. Den <strong>Zufall musst du selbst einbauen</strong>, oder den KI-Assistenten darum bitten.</p>
              </div>
            )}
            {builtin && (
              <label className="ws-check">
                <input type="checkbox" checked={replaces} onChange={(event) => setReplaces(event.target.checked)} />
                <span>
                  ersetzt die eingebaute Übung
                  {replaces && <span className="small-print muted ws-check-note"> Fortschritt und Zuweisungen bleiben erhalten, weil die Übung dieselbe ID behält. Zum Freigeben verlangt der Prüflauf mindestens 5 verschiedene Aufgaben je Stufe. Ohne eingebauten Zufall geht das nicht.</span>}
                </span>
              </label>
            )}
          </div>
        ) : (
          <div className="field">
            <span>Platz im Katalog</span>
            <SectionPicker value={sectionId} onChange={(id) => { setSectionId(id); setFieldErrors((current) => ({ ...current, section: undefined })); }} error={fieldErrors.section} />
          </div>
        )}
        {similar.length > 0 && (
          <div className="notice notice-info ws-similar" role="status">
            <p>In diesem Abschnitt gibt es schon eine ähnliche Übung: {similar.map((item, index) => <span key={item}>{index ? ", " : ""}<strong>„{item}“</strong></span>)}. Vielleicht passt die vorhandene schon?</p>
          </div>
        )}
        {error && <ErrorBox message={error} />}
      </form>
      {picking && <BlockPickerDialog title="Eingebaute Übung wählen" selected={builtinId ? [builtinId] : []} max={1} onChange={(ids) => ids[0] && choose(ids[0])} onClose={() => setPicking(false)} />}
    </Dialog>
  );
}
