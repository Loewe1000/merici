import { Lightbulb, RotateCcw, Signpost } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Button, LinkButton } from "./ds";
import { localizeText } from "../../course/commandNames";
import { useCommandLanguage } from "../../course/useCommandLanguage";
import { figurText } from "../../course/figur";
import { useFigur } from "../../course/useFigur";

const ADVICE =
  /^(Zeile \d+: )?(Prüfe|Prüf|Setze|Gehe|Geh|Sammle|Hole|Benutz|Baue|Stelle|Schaue|Schau|Versuche|Nutze|Lies|Lade|Ergänze|Achte|Denke|Vergleiche|Beginne|Starte|Wähle|Ändere|Entferne|Lösche|Schreibe|Verwende|Rechne|Zähle|Fahre|Melde|Gib |Kontrolliere|Überlege|Probiere)/;

/** Trennt die Meldung der Engine in den Befund und das, was als Nächstes zu tun ist (Sätze im Imperativ). */
export function splitFeedback(message: string): {
  finding: string;
  advice: string;
} {
  const sentences = message
    .split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ„"(])/)
    .map((part) => part.trim())
    .filter(Boolean);
  const finding: string[] = [];
  const advice: string[] = [];
  for (const sentence of sentences)
    (ADVICE.test(sentence) ? advice : finding).push(sentence);
  if (!finding.length) return { finding: advice.join(" "), advice: "" };
  return { finding: finding.join(" "), advice: advice.join(" ") };
}

/** Der Satz zum Befund (wahrscheinlichste Ursache zuerst), „So kommst du weiter“ und der Rest unter „Warum?“. */
export function cardParts(message: string) {
  // „Außerdem: Die Aufgabe verlangt …“ ist kein Grund für diesen Fehler, sondern ein eigenes Ziel: separat zeigen.
  let also = "";
  message = message.replace(/\s*Außerdem: Die Aufgabe verlangt ([^.]*?(?:\([^)]*\))?[^.]*)\./, (_all, what: string) => {
    also = `Nutze ${what} in deinem Programm.`;
    return "";
  });
  const { finding, advice } = splitFeedback(message);
  const split = (text: string) =>
    text
      .split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ„"(])/)
      .map((part) => part.trim())
      .filter(Boolean);
  const [main, ...moreFinding] = split(finding);
  const [next, ...moreAdvice] = split(advice);
  return {
    main: main ?? "",
    next: next ?? "",
    why: [...moreFinding, ...moreAdvice].join(" "),
    also,
  };
}

/**
 * Ein fester Kartenplatz zwischen Aufgabenkarte und Editor mit Live-Region. Es steht immer nur EINE Karte darin:
 * Rückmeldung, Tipp, Verständnisfrage oder Vorschlag.
 */
export function FeedbackLive({ children }: { children: ReactNode }) {
  return (
    <div className="st-slot" role="status" aria-live="polite">
      {children}
    </div>
  );
}

/** Auf dem Handy rückt die Karte bei Bedarf ins Bild (deckt die Welt nicht). */
function useReveal() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || !window.matchMedia?.("(max-width: 999px)").matches) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView?.({
      block: "nearest",
      behavior: calm ? "auto" : "smooth",
    });
  }, []);
  return ref;
}

/** „Noch ein Versuch“ (oder „Das Programm lässt sich noch nicht starten“) mit einem Satz, Weg weiter, Warum? */
export function FeedbackCard({
  head = "Noch ein Versuch",
  message,
  children,
}: {
  head?: string;
  message: string;
  children?: ReactNode;
}) {
  const ref = useReveal();
  const figur = useFigur();
  // Meldungen der Engine nennen die Figur als „Nutrotto“ und ihre Pronomen als Platzhalter.
  const { main, next, why, also } = cardParts(figurText(message, figur));
  return (
    <div ref={ref} className="st-fb feedback-error">
      <p className="st-fb__head">
        <RotateCcw size={16} strokeWidth={2.6} aria-hidden="true" />
        <span>{head}</span>
      </p>
      <p className="st-fb__msg">{main}</p>
      {next && (
        <div className="st-fb__next">
          <Signpost size={18} aria-hidden="true" />
          <div>
            <span className="st-fb__label">So kommst du weiter</span>
            <span>{next}</span>
          </div>
        </div>
      )}
      {why && (
        <details className="st-fb__why">
          <summary>Warum?</summary>
          <p>{why}</p>
        </details>
      )}
      {also && (
        <p className="st-fb__also">
          <strong>Noch ein Ziel der Aufgabe:</strong> {also}
        </p>
      )}
      {children}
    </div>
  );
}

/** Tipp 1 von 3: ersetzt die Rückmeldung; „Nächster Tipp“ ist der Hauptknopf der Karte. */
export function TipCard({
  tips,
  level,
  onNext,
  onClose,
}: {
  tips: string[];
  level: number;
  onNext: () => void;
  onClose: () => void;
}) {
  const ref = useReveal();
  const names = useCommandLanguage();
  const figur = useFigur();
  const at = Math.min(level, tips.length);
  return (
    <div ref={ref} className="st-fb st-tip" role="region" aria-label="Tipp">
      <p className="st-fb__head">
        <Lightbulb size={16} strokeWidth={2.6} aria-hidden="true" />
        <span>
          Tipp {at} von {tips.length}
        </span>
      </p>
      <p className="st-fb__msg" aria-live="polite">
        {figurText(localizeText(tips[at - 1] ?? "", names), figur)}
      </p>
      <div className="st-actions">
        {level < tips.length && (
          <Button variant="secondary" size="small" onClick={onNext}>
            Nächster Tipp
          </Button>
        )}
        <LinkButton onClick={onClose}>Tipps schließen</LinkButton>
      </div>
    </div>
  );
}
