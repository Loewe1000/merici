// Fehlerkarte nach dem 1. Fehlversuch – direkt unter der Aufgabe, mit Pfeil zum Feld (KINDER-SPEC §2.4):
// Kopf „Noch ein Versuch“ (kein Prüfungston), der Satz zum Fehler (bei mehreren Feldern mit demselben Fehler EIN Satz),
// darunter immer sichtbar „So kommst du weiter“ (next, sonst der Tipp; optional mit Bild) und „Warum?“ zum Aufklappen
// (Stichwort, why, Regel). Nichts davon verrät die Lösung.
import { useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { Check, ChevronDown, Image as ImageIcon, Info, RotateCcw, Signpost } from "lucide-react";
import { kitSlots } from "./slots";

export interface CardDetail {
  message: string;
  why?: string;
  tag?: string;
  rule?: string;
  next?: string;
  nextShow?: readonly unknown[];
  /** eigene Eingabe als Text (falls darstellbar) */
  own?: string;
  /** eigener Term roh (wie im Eingabefeld gesetzt: Wurzel, Bruch) für „Deine … stimmt noch nicht.“ */
  ownTerm?: { text: string; exp: boolean; stack: boolean };
  /** die ganze Zeile mit den eigenen Eingaben (gemeintes Feld hervorgehoben), sonst nur own */
  line?: ReactNode;
  /** eigene Eingabe neutral statt koralle zeigen (Mehrfachauswahl) */
  neutral?: boolean;
}

export function FeedbackCard({ detail, same = 0, others, follow = 0, othersTappable, open, onToggle, anchor, group, cardRef, label, remark = false, stale = false }: {
  /** Anmerkung („Stimmt, aber …“) statt Fehler: gelb, Feld nicht koralle markiert */
  remark?: boolean;
  /** Kopfzeile (Standard „Noch ein Versuch“; nach dem 2. Fehlversuch „Auch noch nicht richtig“) */
  label?: string;
  /** Eingabe seitdem geändert: die Rückmeldung gilt der alten Eingabe und wird abgeblendet */
  stale?: boolean;
  detail: CardDetail;
  /** so viele Felder haben DENSELBEN Fehler (≥ 2 = zusammengefasst) */
  same?: number;
  /** weitere falsche Felder mit einem anderen Fehler */
  others: number;
  /** Folgefehler (schriftliches Rechnen): so viele Felder sind nur wegen eines früheren Fehlers anders – Anmerkung, kostet keinen Versuch */
  follow?: number;
  /** lässt sich auf eines der anderen Felder tippen, um dessen Karte zu sehen? */
  othersTappable: boolean;
  open: boolean;
  onToggle: () => void;
  /** Feld, auf das der Pfeil zeigt */
  anchor: () => Element | null;
  /** alle Felder mit demselben Fehler (werden mit hervorgehoben) */
  group?: () => Element[];
  cardRef?: Ref<HTMLDivElement>;
}): ReactNode {
  const { Text, FormulaBlock, Content, Term } = kitSlots();
  const own = useRef<HTMLDivElement | null>(null);
  const [picture, setPicture] = useState(false);
  const canOpen = !!(detail.why || detail.rule);

  // Pfeil über dem Feld (x relativ zur Karte), bei Größenänderungen neu
  useLayoutEffect(() => {
    const card = own.current;
    if (!card) return;
    let marked: Element[] = [];
    const place = () => {
      const field = anchor();
      const all = [...new Set([...(field ? [field] : []), ...(group?.() ?? [])])];
      if (all.length !== marked.length || all.some((element, index) => element !== marked[index])) {
        for (const element of marked) element.classList.remove("fb-target");
        if (!remark) for (const element of all) element.classList.add("fb-target");
        marked = all;
      }
      if (!field) { card.style.removeProperty("--cx"); card.classList.add("no-arrow"); return; }
      const a = field.getBoundingClientRect();
      const b = card.getBoundingClientRect();
      if (a.width === 0 && a.height === 0) { card.classList.add("no-arrow"); return; }
      card.classList.remove("no-arrow");
      card.style.setProperty("--cx", `${Math.round(Math.min(b.width - 28, Math.max(28, a.left + a.width / 2 - b.left)))}px`);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(card);
    window.addEventListener("resize", place);
    return () => { observer.disconnect(); window.removeEventListener("resize", place); for (const element of marked) element.classList.remove("fb-target"); };
  });

  // ohne Zahl: die Anzahl falscher Felder verrät schon, wie viel noch zu tun ist
  const moreText = others === 1 ? "Noch ein anderes Feld stimmt nicht" : "Noch andere Felder stimmen nicht";
  return (
    <FormulaBlock texts={[detail.message, detail.next, detail.why, detail.rule]}>
    <div
      ref={(element) => {
        own.current = element;
        if (typeof cardRef === "function") cardRef(element);
        else if (cardRef) (cardRef as { current: HTMLDivElement | null }).current = element;
      }}
      className={"fb-card" + (remark ? " fb-remark" : "") + (stale ? " fb-stale" : "") + (open ? " open" : "")}
      role="status"
      aria-live="polite"
    >
      <div className="fb-head">
        <div className="fb-st">{remark ? <Info size={15} strokeWidth={2.6} aria-hidden="true" /> : <RotateCcw size={15} strokeWidth={2.6} aria-hidden="true" />} {label ?? (remark ? "Hinweis" : "Noch ein Versuch")}</div>
        <div className="fb-msg">{detail.ownTerm && detail.message === `Deine ${detail.own} stimmt noch nicht.`
          ? <>Deine <span className="fb-term"><Term text={detail.ownTerm.text} exp={detail.ownTerm.exp} stack={detail.ownTerm.stack} /></span> stimmt noch nicht.</>
          : <Text text={detail.message} formulas />}</div>
        {same >= 2 && others === 0 && <div className="fb-more">Derselbe Fehler steckt auch noch an anderer Stelle.</div>}
        {others > 0 && <div className="fb-more">{moreText}{othersTappable ? ". Tippe darauf." : "."}</div>}
        {follow > 0 && <div className="fb-more">{follow === 1 ? "Ein weiteres Feld baut auf diesem Fehler auf (Folgefehler)." : "Weitere Felder bauen auf diesem Fehler auf (Folgefehler)."} Rechne sie danach noch einmal.</div>}
      </div>
      {(detail.next || detail.nextShow?.length) && (
        <div className="fb-next">
          <Signpost size={18} aria-hidden="true" className="fb-next-ic" />
          <div className="fb-next-txt">
            <span className="fb-next-label">So kommst du weiter</span>
            {detail.next && <span><Text text={detail.next} formulas /></span>}
          </div>
        </div>
      )}
      {picture && detail.nextShow && detail.nextShow.length > 0 && <div className="fb-pic"><Content content={detail.nextShow} /></div>}
      {(canOpen || detail.nextShow?.length) && (
        <div className="fb-actions">
          {detail.nextShow && detail.nextShow.length > 0 && (
            <button type="button" className="fb-link" aria-expanded={picture} onClick={() => setPicture((value) => !value)} data-keep-enter>
              <ImageIcon size={18} aria-hidden="true" /> Bild
            </button>
          )}
          {canOpen && (
            <button type="button" className="fb-why" aria-expanded={open} onClick={onToggle} data-keep-enter>
              Warum? <ChevronDown size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
      {open && canOpen && (
        <div className="fb-parts">
          {detail.tag && <span className="fb-tag">{detail.tag}</span>}
          {detail.why && <p><Text text={detail.why} formulas /></p>}
          {detail.rule && <div className="fb-rule"><Text text={detail.rule} formulas /></div>}
        </div>
      )}
    </div>
    </FormulaBlock>
  );
}

/**
 * Kurze Anmerkung direkt unter dem Feld, mit Spitze zum Feld (wie die Fehlerkarte, nur leiser): „Stimmt – aber fasse
 * noch zusammen.“, „Lass die Null am Anfang weg.“ bzw. nach dem Lösen ein Hinweis zur Schreibweise. Holt sich beim
 * Erscheinen ins Bild (das Feld darüber bleibt sichtbar).
 */
export function FieldNote({ text, tone, why, whyOpen, onWhy, anchor }: {
  text: string;
  /** remark = Anmerkung (gelb), ok = richtig, mit Hinweis (grün) */
  tone: "remark" | "ok";
  why?: boolean;
  whyOpen?: boolean;
  onWhy?: () => void;
  anchor: () => Element | null;
}): ReactNode {
  const { Text } = kitSlots();
  const own = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const note = own.current;
    if (!note) return;
    const place = () => {
      const field = anchor();
      const a = field?.getBoundingClientRect();
      const b = note.getBoundingClientRect();
      if (!a || (a.width === 0 && a.height === 0)) { note.classList.add("no-arrow"); return; }
      note.classList.remove("no-arrow");
      // Notiz unter das Feld rücken (so weit es die Breite erlaubt), Spitze über die Mitte des Felds
      const parent = note.parentElement?.getBoundingClientRect() ?? b;
      note.style.marginLeft = "0px";
      const natural = note.getBoundingClientRect();
      const pad = natural.left - parent.left;
      const shift = Math.max(0, Math.min(a.left - natural.left - 4, parent.right - pad - natural.right));
      note.style.marginLeft = `${Math.round(shift)}px`;
      const nb = note.getBoundingClientRect();
      note.style.setProperty("--cx", `${Math.round(Math.min(nb.width - 20, Math.max(20, a.left + Math.min(a.width / 2, 40) - nb.left)))}px`);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(note);
    window.addEventListener("resize", place);
    return () => { observer.disconnect(); window.removeEventListener("resize", place); };
  });
  useLayoutEffect(() => {
    const note = own.current;
    if (!note) return;
    const timer = window.setTimeout(() => note.scrollIntoView({ block: "nearest", behavior: "smooth" }), 80);
    return () => window.clearTimeout(timer);
  }, [text]);
  const Icon = tone === "ok" ? Check : Info;
  return (
    <div ref={own} className={"field-note tone-" + tone} role="status" aria-live="polite">
      <Icon size={18} strokeWidth={2.6} aria-hidden="true" className="field-note-ic" />
      <span className="field-note-text"><Text text={text} formulas /></span>
      {why && onWhy && (
        <button type="button" className="fb-why field-note-why" aria-expanded={!!whyOpen} onClick={onWhy} data-keep-enter>
          Warum? <ChevronDown size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
