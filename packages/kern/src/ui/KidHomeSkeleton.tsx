// Graue Flächen für die Startseite der Kinder (Begrüßung, Wochenziel, nächster Schritt, Hausaufgaben), bis alle Daten da sind.
// Die Begrüßung mit dem Namen steht schon echt da; alles andere erscheint danach zusammen (Skeleton.tsx). Für Tests, Challenges und
// Duelle stehen so viele Flächen da, wie beim letzten Laden auf diesem Gerät kamen (homeCards.ts), damit die Seite danach nicht springt.
import { Sk, SkLines, SkRow } from "./Skeleton";
import { lastHomeCardShape } from "./challenge/homeCards";
import "./weekgoal.css";

// ungefähre Höhen der echten Karten (Test, Challenge einzeln bzw. kompakt, Duell)
const CARD_H = { exam: 109, challenge: 280, challengeCompact: 163, duel: 272 };

function CardBlock({ n, h }: { n: number; h: number }) {
  if (n === 0) return null;
  return <div aria-hidden="true" style={{ display: "flex", flexDirection: "column", gap: 12, margin: "0 0 20px" }}>{Array.from({ length: n }, (_, i) => <Sk key={i} h={h} style={{ borderRadius: 16 }} />)}</div>;
}

/**
 * Platzhalter einer Kartenart, solange GET /api/home-cards noch keine Antwort hat (die Startseite wurde nach 3 Sekunden ohne Karten
 * freigegeben): so viele Flächen wie beim letzten Laden, damit die Seite beim Eintreffen der Karten nicht springt.
 */
export function HomeCardPlaceholders({ kind }: { kind: "exams" | "challenges" | "duels" }) {
  const n = lastHomeCardShape()[kind];
  const h = kind === "exams" ? CARD_H.exam : kind === "duels" ? CARD_H.duel : n > 1 ? CARD_H.challengeCompact : CARD_H.challenge;
  return <CardBlock n={n} h={h} />;
}

export function KidHomeSkeleton({ name, userId }: { name: string; userId?: string }) {
  const cards = lastHomeCardShape(userId);
  return (
    <main className="page kid-page" role="status" aria-label="Wird geladen">
      <div className="kid-hello with-goal">
        <div className="kid-hello-left">
          <div className="kid-hello-head">
            <div className="kid-hello-text">
              <h1 className="hello">Hallo {name}!</h1>
              <Sk w="min(100%, 22rem)" h={16} />
            </div>
          </div>
          {/* Zeilen unter der Begrüßung (Hausaufgaben offen, Runden diese Woche): gleiche Höhe wie die echten (hello-facts) */}
          <div aria-hidden="true" style={{ display: "grid", gap: 6, marginTop: 4 }}><Sk w="min(100%, 16rem)" h={25} /><Sk w="min(100%, 13rem)" h={25} /></div>
        </div>
        <Sk h={133} style={{ borderRadius: 16 }} />
      </div>
      <CardBlock n={cards.exams} h={CARD_H.exam} />
      <CardBlock n={cards.challenges} h={cards.challenges > 1 ? CARD_H.challengeCompact : CARD_H.challenge} />
      <CardBlock n={cards.duels} h={CARD_H.duel} />
      <section className="section" aria-hidden="true">
        <h2 className="kid-h2">Dein nächster Schritt</h2>
        <Sk h={150} style={{ borderRadius: 16 }} />
      </section>
      <section className="section" aria-hidden="true">
        <Sk w={140} h={22} style={{ marginBottom: 12 }} />
        <div style={{ display: "grid", gap: 14 }}><SkRow size={36} /><SkRow size={36} /><SkLines n={2} /></div>
      </section>
    </main>
  );
}
