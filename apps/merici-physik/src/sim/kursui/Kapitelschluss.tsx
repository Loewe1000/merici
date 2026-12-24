// Am Ende eines Kapitels (nach dem geschafften letzten Level): Fazit, nach den letzten Kapiteln die Antwort auf die Leitfrage, und die nächste Frage.
import { RichText } from "../../ui/content/richText";
import { kursEintrag, type KursEintrag } from "../kurse";
import { kapitelSchluss } from "./rotfaden";
import { DazuUeben, NaechsterKurs } from "./Verknuepfung";
import "./kursui.css";

export function Kapitelschluss({ kurs, levelId }: { kurs: KursEintrag; levelId: string }) {
  // der ganze Kurs, nicht nur die für das Kind offenen Level: sonst wäre das letzte offene Level scheinbar das Ende
  const voll = kursEintrag(kurs.id) ?? kurs;
  const s = kapitelSchluss(voll.kapitel, levelId);
  if (!s) return null;
  const antwort = s.antwort ? voll.antwort : undefined;
  const kapitel = voll.kapitel.find((k) => k.level.some((l) => l.id === levelId));
  if (!s.fazit && !antwort && !s.naechste && !kapitel?.uebung && !voll.danach) return null;
  return (
    <div className="kurs-schluss">
      {s.fazit && <p><strong>Das weißt du jetzt:</strong> <RichText text={s.fazit} /></p>}
      {antwort && (
        <div className="kurs-antwort">
          {voll.leitfrage && <p className="kurs-antwort-frage"><RichText text={voll.leitfrage} /></p>}
          <p><RichText text={antwort} /></p>
        </div>
      )}
      {kapitel && <DazuUeben kapitel={kapitel} />}
      {!s.naechste && <NaechsterKurs kurs={voll} />}
      {s.naechste && <p><strong>{s.naechste.erhoeht ? "Weiter mit erhöhtem Niveau:" : "Als Nächstes:"}</strong> <RichText text={s.naechste.frage} /></p>}
    </div>
  );
}
