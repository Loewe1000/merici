// „Neu für dich“ auf der Kind-Startseite: kein Popup, sondern ruhige Umschlag-Karten – „Lob von <Lehrkraft>“ (Antippen öffnet
// die Karte → „geöffnet“) und neue Antworten auf eigene Rückmeldungen (→ „Meine Rückmeldungen“). Alte Lob-Karten stehen im
// Archiv. Kl. 5–7: kleine Öffnen-Animation, ab Kl. 9 schlichte Karte (ohne Illustration und Nutrotto).
import { useEffect, useState } from "react";
import { Info, Mail, MessageCircle } from "lucide-react";
import type { MyReport } from "@app/src/shared/api-types";
import type { PraiseCard } from "@app/src/shared/praise";
import { api } from "@app/src/api";
import { href } from "@app/src/ui/router";
import { useMitteilungen } from "@app/src/ui/mitteilungen.app";
import { praiseApi } from "./Praise";
import { PraiseOpenDialog } from "./PraiseArchive";
import "./praise.css";

type Age = "klein" | "mittel" | "gross";
const ageOf = (grades?: readonly number[] | null): Age => {
  const g = grades?.length ? Math.min(...grades) : 8;
  return g <= 7 ? "klein" : g >= 9 ? "gross" : "mittel";
};

export function PraiseTeaser({ grades }: { grades?: readonly number[] | null }) {
  const [cards, setCards] = useState<PraiseCard[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [answers, setAnswers] = useState<MyReport[]>([]);
  // Mitteilungen der App (Weiche mitteilungen.app): z. B. nachgeprüfte Freitext-Antworten; Merici Mathe und Merici Informatik haben keine
  const notices = useMitteilungen();
  useEffect(() => {
    let alive = true;
    praiseApi.mine().then((list) => { if (alive) setCards(list); }).catch(() => { /* still: nächstes Mal */ });
    // neue Antworten bzw. „Passt es jetzt?“ – gelesen wird auf „Meine Rückmeldungen“
    api.myReports().then((list) => { if (alive) setAnswers(list.reports.filter((r) => r.unread || r.retestPending)); }).catch(() => { /* nur ein Extra */ });
    return () => { alive = false; };
  }, []);
  const age = ageOf(grades);
  const fresh = cards?.filter((c) => !c.opened) ?? [];
  const first = fresh[0];
  const current = cards?.find((c) => c.id === open);
  const change = (next: PraiseCard) => setCards((list) => list?.map((c) => (c.id === next.id ? next : c)) ?? list);
  const names = [...new Set(fresh.map((c) => c.from).filter(Boolean))];
  if (!first && answers.length === 0 && notices.items.length === 0) return null;
  const neu = <span className="praise-new" aria-label="neu">neu</span>;
  // schlichte Zeilen wie „3 Hausaufgaben offen“ darüber – keine Karten, damit der Kopf der Startseite ruhig bleibt
  return (
    <>
      <ul className={`hello-facts kid-news age-${age}`} aria-label="Neu für dich">
        {first && (
          <li>
            <Mail size={18} aria-hidden="true" />
            <button type="button" className="kid-news-link" onClick={() => setOpen(first.id)}>
              {names.length === 1 ? `Lob von ${names[0]}` : "Lob von deiner Lehrkraft"}{fresh.length > 1 ? ` (${fresh.length})` : ""}
            </button>
            {neu}
          </li>
        )}
        {notices.items.slice(0, 3).map((item) => (
          <li key={item.id} className="kid-notice">
            <Info size={18} aria-hidden="true" />
            <span className="kid-notice-text">{item.text}</span>
            <button type="button" className="kid-news-link" onClick={() => notices.gesehen(item.id)}>Gelesen</button>
          </li>
        ))}
        {answers.length > 0 && (
          <li>
            <MessageCircle size={18} aria-hidden="true" />
            <a className="kid-news-link" href={href.myFeedback()}>
              {answers.length > 1 ? `${answers.length} neue Antworten auf deine Rückmeldungen` : answers[0].unread ? "Neue Antwort auf deine Rückmeldung" : "Passt es jetzt? Probier die Aufgabe noch einmal"}
            </a>
            {neu}
          </li>
        )}
      </ul>
      {current && <PraiseOpenDialog key={current.id} card={current} plain={age === "gross"} anim={age === "klein"} onClose={() => setOpen(null)} onChange={change} />}
    </>
  );
}
