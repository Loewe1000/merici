// Loben-Karten, Kind: eine Karte groß öffnen (mit freiwilligem „Danke“) und das Archiv „Alle meine Lob-Karten“ mit allen Karten.
// Geöffnet zählt erst das Antippen (POST …/open), nicht das Wegklicken.
import { useEffect, useState, type CSSProperties } from "react";
import { Award, Heart } from "lucide-react";
import { plainCards } from "./Nutrotto";
import { praiseCardText, type PraiseCard } from "@app/src/shared/praise";
import { Dialog, Loading } from "./common";
import { dayText, PraiseCardView, praiseApi } from "./Praise";
import "./praise.css";

/** Karte groß; beim Aufmachen wird sie als geöffnet gemeldet, „Danke“ ist ein einzelner Tipp ohne Pflicht */
export function PraiseOpenDialog({ card, anim = false, plain, onClose, onChange }: { card: PraiseCard; anim?: boolean; plain?: boolean; onClose: () => void; onChange: (next: PraiseCard) => void }) {
  const [thanked, setThanked] = useState(card.thanked);
  useEffect(() => {
    if (card.opened) return;
    const now = new Date().toISOString();
    void praiseApi.open(card.id).catch(() => undefined);
    onChange({ ...card, opened: true, seen: true, openedAt: now });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.id]);
  const thank = () => {
    setThanked(true);
    void praiseApi.thanks(card.id).catch(() => undefined);
    onChange({ ...card, opened: true, seen: true, thanked: true, thankedAt: new Date().toISOString() });
    onClose();
  };
  // ein Schließweg: das X oben; „Danke sagen“ schickt und schließt
  return (
    <Dialog
      title={card.from ? `Lob von ${card.from}` : "Lob"}
      onClose={onClose}
      className="praise-dialog"
      actions={thanked
        ? <span className="praise-thanked"><Heart size={18} aria-hidden="true" /> Danke geschickt</span>
        : <button type="button" className="button primary" data-autofocus onClick={thank}><Heart size={18} aria-hidden="true" /> Danke sagen</button>}
    >
      <PraiseCardView card={card} big anim={anim} plain={plain} />
    </Dialog>
  );
}

/** dunkle Motive: helle Schrift (wie PraiseCardView) */
const DARK = new Set(["sterne"]);

/** Archiv „Alle meine Lob-Karten“: alle Karten, Antippen öffnet groß. `cards` kann schon geladen sein. */
export function PraiseArchive({ cards: initial, onClose, onChange }: { cards?: PraiseCard[]; onClose: () => void; onChange?: (next: PraiseCard) => void }) {
  const [cards, setCards] = useState<PraiseCard[] | null>(initial ?? null);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { if (!initial) praiseApi.mine().then(setCards).catch(() => setCards([])); }, [initial]);
  const current = cards?.find((c) => c.id === open);
  const plain = plainCards();
  return (
    <>
      <Dialog title="Alle meine Lob-Karten" onClose={onClose} className="praise-archive">
        {!cards && <Loading />}
        {cards && cards.length === 0 && <p className="muted">Noch keine Karten.</p>}
        {cards && cards.length > 0 && (
          <PraiseShelf cards={cards} plain={plain} onOpen={setOpen} />
        )}
      </Dialog>
      {current && <PraiseOpenDialog key={current.id} card={current} onClose={() => setOpen(null)} onChange={(next) => { onChange?.(next); setCards((list) => list?.map((c) => (c.id === next.id ? next : c)) ?? list); }} />}
    </>
  );
}

/** Kartenregal: kleine Karten wie die große (Motiv als Bild, Text auf Milchglas; ab Kl. 9 schlicht) */
export function PraiseShelf({ cards, plain = plainCards(), onOpen }: { cards: readonly PraiseCard[]; plain?: boolean; onOpen: (id: string) => void }) {
  return (
    <ul className={"praise-shelf" + (plain ? " plain" : "")}>
      {cards.map((c) => (
        <li key={c.id}>
          {/* kleine Karte wie die große: Motiv als Bild, Text auf Milchglas (ab Kl. 9 schlicht) */}
          <button type="button" className={"praise-mini" + (DARK.has(c.motif) && !plain ? " on-dark" : "")} style={plain ? undefined : { "--praise-img": `url(/lob/${c.motif}.webp)` } as CSSProperties} onClick={() => onOpen(c.id)}>
            <span className="praise-mini-top">
              <span className="praise-mini-day"><Award size={14} aria-hidden="true" /> {dayText(c.createdAt)}</span>
              {!c.opened && <span className="praise-new">neu</span>}
              {c.thanked && <Heart size={15} aria-label="Danke gesagt" className="praise-mini-heart" />}
            </span>
            <span className="praise-mini-glass">
              <span className="praise-mini-text">{praiseCardText(c) ? `„${praiseCardText(c)}“` : "Lob"}</span>
              {c.from && <small>von {c.from}</small>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
