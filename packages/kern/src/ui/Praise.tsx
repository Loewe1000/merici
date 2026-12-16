// Loben-Karten (server/praise.ts): Kinder sehen neue Karten als ruhige Umschlag-Karte (PraiseTeaser), alle im Archiv (PraiseArchive), die neuesten
// unter „Mein Fortschritt“ (PraiseList). Lehrkräfte schicken sie von der Seite des Kindes (PraiseDialog) oder im Stapel
// (PraiseBatchDialog); die Übersicht der Klasse ist PraiseOverview. Text ruhig; ungeöffnete Karten zählen am Profilknopf mit
// (Wunsch Lehrkraft 25.10.: Lob und Antworten sichtbarer).
import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Award, Pencil, RefreshCw, Send } from "lucide-react";
import { apiRequest, errorMessage } from "@app/src/api";
import { wdDate } from "@schule/kern/src/shared/lessons";
import { composePraise, praiseCardText, praiseFirstName, type PraiseCard, type PraiseInfo, type PraiseOverviewRow, type PraiseQueue, type PraiseReason, type PraiseTemplates } from "@app/src/shared/praise";
import { Dialog, ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { PraiseArchive, PraiseOpenDialog, PraiseShelf } from "@schule/kern/src/ui/PraiseArchive";
import { PraiseTemplatesDialog } from "@schule/kern/src/ui/PraiseTemplates";
import { Nutrotto, plainCards, showNutrotto } from "@schule/kern/src/ui/Nutrotto";
import "@schule/kern/src/ui/praise.css";
import { profil } from "@schule/kern/src/shared/profil";
import { activityPraiseHead } from "@schule/kern/src/ui/activities";
import { useUngespeichert } from "./ungespeichert";

const enc = encodeURIComponent;
const PRAISE_CHANGED = `${profil.storage.dash}-praise-changed`;
/** Lehrkraft hat eine Karte geschickt oder zurückgezogen (detail = classId): Listen mit „Lob fällig“ laden neu */
const PRAISE_SENT = `${profil.storage.dash}-praise-sent`;
const sentIn = <T,>(classId: string) => (result: T) => { window.dispatchEvent(new CustomEvent(PRAISE_SENT, { detail: classId })); return result; };

/** Anzahl ungeöffneter Lob-Karten (Kind) für Profilknopf und Menü – lädt bei Routenwechsel und nach dem Öffnen neu */
export function usePraiseFresh(routeKey: string): number {
  const [count, setCount] = useState(0);
  const load = useCallback(() => { void praiseApi.mine().then((list) => setCount(list.filter((c) => !c.opened).length)).catch(() => { /* Zähler ist nur ein Extra */ }); }, []);
  useEffect(() => { load(); }, [load, routeKey]);
  useEffect(() => {
    window.addEventListener(PRAISE_CHANGED, load);
    return () => window.removeEventListener(PRAISE_CHANGED, load);
  }, [load]);
  return count;
}

/** nach geschicktem oder zurückgezogenem Lob in dieser Klasse `reload` aufrufen */
export function useOnPraiseSent(classId: string, reload: () => void) {
  useEffect(() => {
    const on = (e: Event) => { if ((e as CustomEvent<string>).detail === classId) reload(); };
    window.addEventListener(PRAISE_SENT, on);
    return () => window.removeEventListener(PRAISE_SENT, on);
  }, [classId, reload]);
}

export const praiseApi = {
  mine: () => apiRequest<PraiseCard[]>("GET", "/api/me/praise").then(uniqueCards),
  // geöffnet: Zähler am Profilknopf und „Neu für dich“ nachführen (usePraiseFresh)
  open: (id: string) => apiRequest<{ ok: true }>("POST", `/api/me/praise/${enc(id)}/open`).then((result) => { window.dispatchEvent(new Event(PRAISE_CHANGED)); return result; }),
  thanks: (id: string) => apiRequest<{ ok: true }>("POST", `/api/me/praise/${enc(id)}/thanks`),
  overview: (classId: string, days = 90) => apiRequest<PraiseOverviewRow[]>("GET", `/api/classes/${enc(classId)}/praise?days=${days}`),
  queue: (classId: string) => apiRequest<PraiseQueue>("GET", `/api/classes/${enc(classId)}/praise/queue`),
  withdraw: (classId: string, id: string) => apiRequest<{ ok: true }>("DELETE", `/api/classes/${enc(classId)}/praise/${enc(id)}`).then(sentIn<{ ok: true }>(classId)),
  info: (classId: string, studentId: string) => apiRequest<PraiseInfo>("GET", `/api/classes/${enc(classId)}/students/${enc(studentId)}/praise`),
  send: (classId: string, studentId: string, body: { blockIds?: string[]; message?: string; templateIds?: string[] }) =>
    apiRequest<PraiseCard>("POST", `/api/classes/${enc(classId)}/students/${enc(studentId)}/praise`, body).then(sentIn<PraiseCard>(classId)),
};

/** Gleiche Karte (gleicher Text und Anlass, gleicher Tag) nur einmal; ungeöffnete bleiben, wenn es eine gibt */
export function uniqueCards(list: PraiseCard[]): PraiseCard[] {
  const seen = new Map<string, PraiseCard>();
  for (const c of list) {
    const key = [c.from, c.message ?? "", c.reasons.map((r) => r.blockId + r.kind).join(","), c.createdAt.slice(0, 10)].join("|");
    const had = seen.get(key);
    if (!had) seen.set(key, c);
    else if (had.opened && !c.opened) seen.set(key, c);
  }
  return list.filter((c) => [...seen.values()].includes(c));
}

/** „Di 27.10.“ – Datum mit Wochentag (aus einem ISO-Zeitpunkt, lokaler Tag) */
export const dayText = (iso: string) => { const d = new Date(iso); return wdDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`); };

/** dunkle Motive bekommen helle Schrift */
const DARK_MOTIF = new Set(["sterne"]);

/** Die Karte: das Bild füllt die ganze Karte, der Text liegt unten auf Milchglas, Nutrotto rechts daneben (bis Kl. 8; ab Kl. 9 schlicht ohne Bild) */
export function PraiseCardView({ card, big = false, plain = plainCards(), mascot = !plain && showNutrotto(), anim = false }: { card: PraiseCard; big?: boolean; /** schlichte Karte ohne Illustration (ab Kl. 9) */ plain?: boolean; mascot?: boolean; anim?: boolean }) {
  const text = praiseCardText(card);
  const tone = plain ? " on-plain" : DARK_MOTIF.has(card.motif) ? " on-dark" : " on-light";
  return (
    <article className={`praise-card${tone}${plain ? " plain" : ""}${big ? " big" : ""}${mascot ? " with-nt" : ""}${anim && !plain ? " open-anim" : ""}`} style={plain ? undefined : { "--praise-img": `url(/lob/${card.motif}.webp)` } as CSSProperties}>
      <div className="praise-over">
        <p className="praise-kicker"><Award size={16} aria-hidden="true" /> {big ? dayText(card.createdAt) : <>Lob{card.from ? ` von ${card.from}` : ""} · {dayText(card.createdAt)}</>}</p>
        {text && <p className="praise-message">„{text}“</p>}
      </div>
      {mascot && <Nutrotto size={big ? 96 : 64} mood={big ? "wave" : "calm"} className="praise-nt" />}
    </article>
  );
}

/** Eigene Lob-Karten laden (null = noch nicht da; bei einem Fehler leer), damit die Seite sie zusammen mit ihren übrigen Daten zeigen kann */
/** Lob-Karten des angemeldeten Kindes; enabled = false (Vorschau der Lehrkraft): leer, ohne Abruf */
export function useMyPraise(enabled = true): PraiseCard[] | null {
  const [cards, setCards] = useState<PraiseCard[] | null>(enabled ? null : []);
  useEffect(() => {
    if (!enabled) { setCards([]); return; }
    let alive = true;
    praiseApi.mine().then((list) => { if (alive) setCards(list); }).catch(() => { if (alive) setCards([]); });
    return () => { alive = false; };
  }, [enabled]);
  return cards;
}

/** Kind: frühere Karten (Mein Fortschritt) – die neuesten sechs, dazu der Link ins Archiv */
export function PraiseList({ wrap = (list) => list, preload }: { wrap?: (list: ReactNode) => ReactNode; /** schon geladene Karten (die Seite wartet damit auf alles zugleich, nichts rutscht nach); ohne: lädt selbst */ preload?: PraiseCard[] }) {
  const [cards, setCards] = useState<PraiseCard[] | null>(preload ?? null);
  const [archive, setArchive] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { if (preload === undefined) praiseApi.mine().then(setCards).catch(() => setCards([])); }, [preload]);
  // ohne Karten gibt es den Abschnitt gar nicht
  if (!cards?.length) return null;
  const change = (next: PraiseCard) => setCards((list) => list?.map((c) => (c.id === next.id ? next : c)) ?? list);
  const current = cards.find((c) => c.id === open);
  return (
    <>
      {wrap(
        <>
          <PraiseShelf cards={cards.slice(0, 2)} onOpen={setOpen} />
          {cards.length > 2 && <button type="button" className="button secondary small praise-archive-link" onClick={() => setArchive(true)}>Alle ansehen ({cards.length})</button>}
        </>,
      )}
      {current && <PraiseOpenDialog key={current.id} card={current} plain={plainCards()} onClose={() => setOpen(null)} onChange={change} />}
      {archive && <PraiseArchive cards={cards} onChange={change} onClose={() => setArchive(false)} />}
    </>
  );
}

const pl = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Ein Anlass in der Auswahl: Grund, bei „sicher“/„besser“ die Übungen zum Aufklappen (nur zur Info) */
export function PraiseReasonText({ r }: { r: PraiseReason }) {
  const titles = r.titles ?? [];
  const head = activityPraiseHead(r) ?? (r.kind === "sicher" && titles.length ? `${pl(r.count ?? titles.length, "Übung", "Übungen")} jetzt sicher`
    : r.kind === "besser" && titles.length ? `Bei ${pl(r.count ?? titles.length, "Übung", "Übungen")} deutlich besser geworden`
    : r.kind === "tage" ? `An ${r.days ?? "mehreren"} von 7 Tagen geübt`
    : r.kind === "aufgaben" ? `${r.tasks ?? "Viele"} Aufgaben in 7 Tagen geübt`
    : r.kind === "trend" ? "Positiver Trend"
    : r.kind === "streak" ? `Wochenziel seit ${r.weeks ?? "mehreren"} Wochen erreicht`
    : r.kind === "fleiss" ? "Viel geübt" : r.title);
  const sub = r.kind === "trend" ? r.title : r.kind === "sicher" && !titles.length ? "jetzt sicher" : r.kind === "besser" && !titles.length ? "deutlich besser geworden" : r.kind === "fleiss" ? r.title : "";
  return (
    <span className="praise-reason">
      <b>{head}</b>
      {sub && <small className="muted">{sub}</small>}
      {titles.length > 0 && <details className="praise-reason-list"><summary className="muted">Welche Übungen</summary><ul>{titles.map((t) => <li key={t}>{t}</li>)}</ul></details>}
    </span>
  );
}

/** Vorlagen der Lehrkraft laden und nach dem Bearbeiten neu setzen */
export function useTemplatesDialog(initial: PraiseTemplates | null) {
  const [templates, setTemplates] = useState<PraiseTemplates | null>(initial);
  useEffect(() => { if (initial) setTemplates(initial); }, [initial]);
  const [open, setOpen] = useState(false);
  const dialog = open ? <PraiseTemplatesDialog onClose={() => setOpen(false)} onSaved={(set) => setTemplates(set.templates)} /> : null;
  const button = <button type="button" className="praise-quiet-link" onClick={() => setOpen(true)}><Pencil size={14} aria-hidden="true" /> Vorlagen bearbeiten …</button>;
  return { templates, dialog, button };
}

/** Lehrkraft: Lob schicken (Anlässe aus „Loben“ vorausgewählt, kurzer Satz optional) */
export function PraiseDialog({ classId, studentId, name, onClose }: { classId: string; studentId: string; name: string; onClose: () => void }) {
  const [info, setInfo] = useState<PraiseInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  // eigener Text der Lehrkraft; solange sie nicht getippt hat (null), steht der Standardsatz aus den Anlässen im Feld
  const [custom, setCustom] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<PraiseCard | null>(null);
  useUngespeichert(!sent && !!custom?.trim());
  // „anderer Satz“ dreht die Auswahl der Vorlagen weiter; der Start ist zufällig
  const [shift, setShift] = useState(() => Math.floor(Math.random() * 1000));
  const tpl = useTemplatesDialog(info?.templates ?? null);
  const load = useCallback(() => {
    setError(null);
    praiseApi.info(classId, studentId).then((data) => { setInfo(data); setPicked(new Set(data.reasons.map((r) => r.blockId))); }).catch((err) => setError(errorMessage(err)));
  }, [classId, studentId]);
  useEffect(load, [load]);
  const send = async () => {
    setBusy(true);
    setError(null);
    try { setSent(await praiseApi.send(classId, studentId, { blockIds: [...picked], message: message.trim() || undefined, templateIds: composed.used })); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };
  const composed = tpl.templates && info
    ? composePraise({ reasons: info.reasons.filter((r) => picked.has(r.blockId)), templates: tpl.templates, name: praiseFirstName(name), avoid: info.recentTemplateIds, shift })
    : { text: "", used: [] as string[] };
  const message = custom ?? composed.text;
  const setMessage = (text: string) => setCustom(text.slice(0, 280));
  const empty = !picked.size && !message.trim();
  return (
    <Dialog
      title="Lob schicken"
      subtitle={name}
      onClose={onClose}
      className="praise-send"
      actions={sent
        ? <button type="button" className="button primary" data-autofocus onClick={onClose}>Fertig</button>
        : <button type="button" className="button primary" disabled={busy || empty || !info} onClick={() => void send()}><Send size={18} aria-hidden="true" /> Schicken</button>}
    >
      {error && <ErrorBox message={error} />}
      {!info && !error && <Loading />}
      {sent && <><p className="calm-note">Geschickt. {name.split(" ")[0]} sieht die Karte beim nächsten Öffnen der App.</p><PraiseCardView card={sent} /></>}
      {info && !sent && (
        <div className="praise-form">
          {info.reasons.length > 0 ? (
            <fieldset className="praise-pick">
              <legend>Anlass (aus „Lob passt“)</legend>
              {info.reasons.map((r) => (
                <label key={r.blockId} className="check-row">
                  <input type="checkbox" checked={picked.has(r.blockId)} onChange={(e) => setPicked((s) => { const n = new Set(s); if (e.target.checked) n.add(r.blockId); else n.delete(r.blockId); return n; })} />
                  <PraiseReasonText r={r} />
                </label>
              ))}
            </fieldset>
          ) : <p className="muted">Gerade gibt es keinen Anlass aus „Lob passt“. Ein persönlicher Satz geht immer.</p>}
          <label className="field">
            <span className="praise-snippets-head">
              <span>Satz auf der Karte (du kannst ihn ändern)</span>
              <span className="praise-tpl-tools">
                {info.reasons.length > 0 && <button type="button" className="praise-quiet-link" onClick={() => { setCustom(null); setShift((n) => n + 1); }}><RefreshCw size={14} aria-hidden="true" /> Anderer Satz</button>}
                {tpl.button}
              </span>
            </span>
            <textarea className="plain" value={message} maxLength={280} rows={3} placeholder="z. B. Du bist drangeblieben, das sieht man!" onChange={(e) => setMessage(e.target.value)} />
            <small className="muted">{message.length}/280 · Lob für das Vorgehen wirkt besser als „Du bist schlau“.</small>
          </label>
          {info.sent.length > 0 && <p className="muted small-print">Zuletzt geschickt: {dayText(info.sent[0].createdAt)}{info.sent[0].opened ? " (geöffnet)" : " (noch nicht geöffnet)"}</p>}
        </div>
      )}
      {tpl.dialog}
    </Dialog>
  );
}
