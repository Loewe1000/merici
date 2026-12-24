// Wege aus einem Kurs heraus: „Dazu üben“ führt zum passenden Abschnitt im Aufgaben-Katalog (KursKapitel.uebung), „Nächster Kurs“ zum Folgekurs (KursEintrag.danach).
// Beides ist ein Angebot und zählt nicht zum Fortschritt. Kinder sehen nur, was sie auch öffnen dürfen. Der Weg zurück: KapitelKurse.tsx.
import { ArrowRight, PencilLine } from "lucide-react";
import { useFrei } from "@schule/kern/src/ui/freiRegel";
import { books, isReady } from "../../content";
import { href } from "../../ui/router";
import type { KursKapitel } from "../kern/kurs";
import { kursEintrag, type KursEintrag } from "../kurse";
import { kursSichtbar, offeneKapitel } from "./freigabe";
import { useKurse } from "./useKurse";
import "./kursui.css";

export function DazuUeben({ kapitel, kurz = false }: { kapitel: Pick<KursKapitel, "uebung">; /** nur „Üben“ (Kopfzeile eines Kapitels in der Übersicht) */ kurz?: boolean }) {
  const frei = useFrei("student"); // für Lehrkräfte gibt es keine Regel, dann ist alles frei
  if (!kapitel.uebung) return null;
  for (const buch of books) for (const c of buch.chapters) for (const s of c.sections) {
    if (s.id !== kapitel.uebung) continue;
    if (!frei.kapitel(buch.grade, c.number) || !s.blocks.some((b) => isReady(b.id))) return null;
    if (kurz) return <a className="kurs-ueben" href={href.chapter(c.id, s.id)} aria-label={`Üben: ${s.title}`}><PencilLine size={16} aria-hidden="true" /> Üben</a>;
    return <p className="kurs-verknuepfung"><a href={href.chapter(c.id, s.id)}><PencilLine size={18} aria-hidden="true" /> Dazu üben: {s.title}</a></p>;
  }
  return null;
}

/** Folgekurs, wenn das Kind ihn öffnen darf; sonst null */
export function useNaechsterKurs(kurs: KursEintrag): KursEintrag | null {
  const { laedt, zugang } = useKurse();
  const nach = kurs.danach ? kursEintrag(kurs.danach) : undefined;
  if (!nach || laedt || !kursSichtbar(zugang, nach) || offeneKapitel(zugang, nach).length === 0) return null;
  return nach;
}

export function NaechsterKurs({ kurs }: { kurs: KursEintrag }) {
  const nach = useNaechsterKurs(kurs);
  if (!nach) return null;
  return <p className="kurs-verknuepfung"><a href={href.kurs(nach.id)}>Nächster Kurs: {nach.titel} <ArrowRight size={18} aria-hidden="true" /></a></p>;
}
