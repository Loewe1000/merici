import { Lightbulb, RotateCcw, Signpost } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Button, LinkButton } from "./ds";
import { localizeText } from "../../course/commandNames";
import { useCommandLanguage } from "../../course/useCommandLanguage";
import { figurText } from "../../course/figur";
import { useFigur } from "../../course/useFigur";

/** Anfänge der Aufforderungen in den Meldungen von Engine und Welten. */
const ADVICE_VERBS = [
  "Achte", "Ändere", "Antworte", "Baue", "Beantworte", "Bearbeite", "Bediene", "Beende", "Beginne", "Benutze",
  "Definiere", "Denke", "Drehe", "Entferne", "Ergänze", "Ersetze", "Fahre", "Fange", "Fasse", "Flieg", "Fliege",
  "Fordere", "Geh", "Gehe", "Gib", "Hänge", "Hole", "Höre", "Iss", "Kontrolliere", "Lade", "Lass", "Lege",
  "Leite", "Lenke", "Lies", "Löse", "Lösche", "Markiere", "Melde", "Merke", "Nenne", "Nimm", "Nutze", "Plane",
  "Probiere", "Prüf", "Prüfe", "Räume", "Rechne", "Rücke", "Rufe", "Sammle", "Schau", "Schaue", "Schicke",
  "Schreibe", "Schwenke", "Sende", "Senke", "Setze", "Starte", "Stell", "Stelle(?! \\d)", "Steuere", "Trage",
  "Überlege", "Urteile", "Verarbeite", "Verbinde", "Vergleiche", "Verlasse", "Vertausche", "Versuche",
  "Verwende", "Wähle", "Weise", "Wiederhole", "Zähle", "Zeige",
];
const ADVICE = new RegExp(`^(Zeile \\d+: )?(${ADVICE_VERBS.join("|")})(?![a-zäöüß])`);
/** Satzgrenze (ein Satz darf mit einer Zahl beginnen), aber nicht nach „z. B.“, „d. h.“, „bzw.“ oder einer Ordnungszahl („Der 2. Wert“). */
const SENTENCE =
  /(?<=[.!?])(?<!\b[zd]\.)(?<!\b(?:z\. B|d\. h|bzw)\.)(?<!\b(?:[Dd]er|[Dd]ie|[Dd]as|[Dd]en|[Dd]em|[Dd]es|[Ii]m|[Aa]m|[Bb]eim|[Vv]om|[Zz]um|[Zz]ur) \d{1,3}\.)\s+(?=[A-ZÄÖÜ0-9„"(])/;
/** Eine bloße Zählung („3 von 4 Linien stimmen.“) nennt noch keine Ursache; die steht im Satz danach. */
const TALLY = /^(?:Nur )?\d+ von \d+ \S+ (?:stimmt|stimmen|ist richtig|sind richtig)(?: nicht)?\.$/;
/** Ein Satz, der mit einer Zahl beginnt und zum Befund davor gehört (eine weitere Zählung „5 von 13 …“ nicht). */
const DETAIL = /^\d(?!\d* von \d)/;
/**
 * Trennt in Sätze. Zusammen bleiben eine bloße Zählung mit der Ursache danach, „Ausgegeben: …“ mit „Erwartet …“ und ein Befund
 * mit seiner Zahl danach. Nach einer Aufforderung steht die Zahl für sich.
 */
function sentencesOf(text: string) {
  const sentences: string[] = [];
  for (const raw of text.split(SENTENCE)) {
    const part = raw.trim();
    if (!part) continue;
    const last = sentences.at(-1);
    const outputPair = last?.startsWith("Ausgegeben:") && part.startsWith("Erwartet");
    if (last && !ADVICE.test(last) && (outputPair || DETAIL.test(part) || (TALLY.test(last) && !ADVICE.test(part))))
      sentences[sentences.length - 1] = `${last} ${part}`;
    else sentences.push(part);
  }
  return sentences;
}
/** Der Zählsatz der Engine („3 von 7 Welten gelöst.“): klein unter dem Hauptsatz. */
const COUNT =
  /\s*(Deine Welt klappt, .*? noch nicht \(\d+ von \d+ Welten gelöst\)\.|\d+ von \d+ (?:Test)?[Ww]elten gelöst\.)/;

/** Trennt die Meldung der Engine in den Befund und das, was als Nächstes zu tun ist (Sätze im Imperativ). */
function splitFeedback(message: string) {
  const finding: string[] = [];
  const advice: string[] = [];
  for (const sentence of sentencesOf(message))
    (ADVICE.test(sentence) ? advice : finding).push(sentence);
  return finding.length ? { finding, advice } : { finding: advice, advice: [] };
}

/** Der Satz zum Befund (wahrscheinlichste Ursache zuerst), „So kommst du weiter“, die Zählung der Welten und der Rest unter „Warum?“. */
export function cardParts(message: string) {
  // „Außerdem: Die Aufgabe verlangt …“ ist kein Grund für diesen Fehler, sondern ein eigenes Ziel: separat zeigen.
  let also = "";
  message = message.replace(/\s*Außerdem: Die Aufgabe verlangt ([^.]*?(?:\([^)]*\))?[^.]*)\./, (_all, what: string) => {
    also = `Nutze ${what} in deinem Programm.`;
    return "";
  });
  let count = "";
  message = message.replace(COUNT, (_all, sentence: string) => {
    count = sentence;
    return "";
  });
  // Die Sätze nicht neu zusammensetzen: sonst hinge eine Zahl nach einer Aufforderung wieder am Befund davor.
  const { finding, advice } = splitFeedback(message);
  const [main, ...moreFinding] = finding;
  const [next, ...moreAdvice] = advice;
  return {
    main: main ?? "",
    next: next ?? "",
    why: [...moreFinding, ...moreAdvice].join(" "),
    also,
    count,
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
  const { main, next, why, also, count } = cardParts(figurText(message, figur));
  return (
    <div ref={ref} className="st-fb feedback-error">
      <p className="st-fb__head">
        <RotateCcw size={16} strokeWidth={2.6} aria-hidden="true" />
        <span>{head}</span>
      </p>
      <p className="st-fb__msg">{main}</p>
      {count && <p className="ui-meta st-fb__count">{count}</p>}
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
