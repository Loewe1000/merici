// Gemeinsames Gerüst der Mathe-Einzelspiele: Runden zählen, Fehler zählen, Rückmeldung zeigen, am Ende onFertig melden.
// Jedes Spiel entscheidet selbst, was eine Runde ist; das Gerüst sorgt dafür, dass alle Spiele gleich aussehen und sich
// gleich anfühlen (Kopfzeile „Runde 3 von 5“, Herzen für erlaubte Fehler, Rückmeldezeile mit fester Höhe).
//
//   const r = useRunden({ runden: 5, fehler: 3, onFertig });
//   r.richtig("Genau, 3/4 = 0,75.")   → nächste Runde (nach kurzer Pause) oder geschafft
//   r.falsch("3/4 ist mehr als die Hälfte.")  → ein Herz weniger; ohne Herzen: nicht geschafft
//   <RundenKopf r={r} />  <Rueckmeldung r={r} />
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Heart, Lightbulb, X } from "lucide-react";
import { ImSpielKopf } from "@schule/kern/src/ui/spiele/kopfSlot";
import { RichText } from "../../ui/content/richText";
import "./spiele-mathe.css";

export interface RundenOptionen {
  /** Anzahl Runden bis „geschafft“ */
  runden: number;
  /** erlaubte Fehler (Herzen): so viele Fehler gehen, der nächste beendet das Spiel; 0 = beliebig viele */
  fehler: number;
  onFertig: (geschafft: boolean) => void;
  /** Pause nach einer richtigen Runde, bevor die nächste kommt (ms) */
  pause?: number;
}

export interface Runden {
  /** aktuelle Runde, ab 0 */
  runde: number;
  runden: number;
  fehler: number;
  fehlerMax: number;
  /** Rückmeldung der letzten Aktion */
  meldung: { art: "gut" | "falsch" | "info"; text: string } | null;
  /** Runde ist gelöst und wartet auf die nächste (Eingaben sperren) */
  wartet: boolean;
  vorbei: boolean;
  richtig: (text?: string) => void;
  falsch: (text: string) => void;
  /** Hinweis ohne Wertung */
  info: (text: string) => void;
  /** Zwischenerfolg (grün), die Runde läuft weiter (z. B. ein richtiger Teilschritt) */
  gut: (text: string) => void;
  /** daneben (rot), kostet aber kein Herz: für Eingaben, die man beliebig oft wiederholen darf */
  daneben: (text: string) => void;
  /** Spiel sofort beenden (z. B. eigenes Ziel erreicht) */
  beenden: (geschafft: boolean) => void;
}

export function useRunden({ runden, fehler: fehlerMax, onFertig, pause = 1100 }: RundenOptionen): Runden {
  const [runde, setRunde] = useState(0);
  const [fehler, setFehler] = useState(0);
  const [meldung, setMeldung] = useState<Runden["meldung"]>(null);
  const [wartet, setWartet] = useState(false);
  const [vorbei, setVorbei] = useState(false);
  const fertig = useRef(onFertig);
  fertig.current = onFertig;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const beenden = useCallback((geschafft: boolean) => {
    setVorbei(true);
    setWartet(true);
    fertig.current(geschafft);
  }, []);

  const richtig = useCallback((text?: string) => {
    if (vorbei || wartet) return;
    setMeldung({ art: "gut", text: text ?? "Richtig!" });
    if (runde + 1 >= runden) { beenden(true); return; }
    setWartet(true);
    timer.current = setTimeout(() => { setRunde((r) => r + 1); setWartet(false); setMeldung(null); }, pause);
  }, [vorbei, wartet, runde, runden, beenden, pause]);

  const falsch = useCallback((text: string) => {
    if (vorbei || wartet) return;
    setMeldung({ art: "falsch", text });
    // „höchstens n Fehler“: n Fehler sind erlaubt, der (n+1)-te beendet das Spiel
    if (fehlerMax > 0 && fehler + 1 > fehlerMax) { setFehler(fehler + 1); beenden(false); return; }
    setFehler((f) => f + 1);
  }, [vorbei, wartet, fehler, fehlerMax, beenden]);

  const info = useCallback((text: string) => setMeldung({ art: "info", text }), []);
  const gut = useCallback((text: string) => setMeldung({ art: "gut", text }), []);
  const daneben = useCallback((text: string) => setMeldung({ art: "falsch", text }), []);

  return { runde, runden, fehler, fehlerMax, meldung, wartet, vorbei, richtig, falsch, info, gut, daneben, beenden };
}

/** Runde x von n und Herzen für die erlaubten Fehler; im Spielrahmen rechts in der Kopfzeile (ImSpielKopf), sonst an Ort und Stelle */
export function RundenKopf({ r, extra }: { r: Runden; extra?: ReactNode }) {
  return (
    <ImSpielKopf>
      <span className="sm-kopf">
        {extra}
        {r.runden > 1 && <span className="sm-runde" aria-label={`Runde ${Math.min(r.runde + 1, r.runden)} von ${r.runden}`}>Runde {Math.min(r.runde + 1, r.runden)}/{r.runden}</span>}
        {r.fehlerMax > 0 && (
          <span className="sm-herzen" aria-label={r.fehler >= r.fehlerMax ? "kein Fehler mehr erlaubt" : `noch ${r.fehlerMax - r.fehler} Fehler erlaubt`}>
            {Array.from({ length: r.fehlerMax }, (_, i) => <Heart key={i} size={20} aria-hidden="true" className={i < r.fehlerMax - r.fehler ? "voll" : "leer"} />)}
          </span>
        )}
      </span>
    </ImSpielKopf>
  );
}

/** Rückmeldezeile mit fester Mindesthöhe (kein Springen): leer ohne Fläche, Lob grün mit Haken, Fehler rot mit Kreuz, Hinweis grau.
 *  Text darf $…$-Formeln enthalten */
export function Rueckmeldung({ r }: { r: Runden }) {
  const art = r.meldung?.art;
  return (
    <p className={"sm-meldung" + (art ? " " + art : "")} role="status" aria-live="polite">
      {art === "gut" && <Check size={20} strokeWidth={3} aria-hidden="true" className="sm-meldung-ic" />}
      {art === "falsch" && <X size={20} strokeWidth={3} aria-hidden="true" className="sm-meldung-ic" />}
      {r.meldung ? <span><RichText text={r.meldung.text} /></span> : " "}
    </p>
  );
}

/** Auftragskarte einer Runde: der Auftrag in einem kurzen Satz (fett), optional eine Zeile Angaben darunter und rechts eine kleine
 *  Kennzahl des Spiels (Schritte, Budget, Punkte). Gleiche Optik in allen Spielen; keine Dauer-Anleitung hier hinein. */
export function Auftrag({ children, angaben, kennzahl }: { children: ReactNode; angaben?: ReactNode; kennzahl?: ReactNode }) {
  return (
    <div className="sm-auftrag">
      <div className="sm-auftrag-text">
        <p className="sm-auftrag-satz">{children}</p>
        {angaben && <div className="sm-auftrag-angaben">{angaben}</div>}
      </div>
      {kennzahl && <span className="sm-kennzahl">{kennzahl}</span>}
    </div>
  );
}

/** Knopfleiste unter dem Spielfeld: Nebenaktionen links (ruhig), die Hauptaktion (gefüllt) als letztes Kind rechts */
export function Knopfleiste({ children }: { children: ReactNode }) {
  return <div className="sm-leiste">{children}</div>;
}

/** Aufklappbarer Tipp unter der Knopfleiste (gleiche Optik in allen Spielen): Knopf „Tipp“ (oder eigener Titel), darunter der Text */
export function Tipp({ titel = "Tipp", offen, children }: { titel?: string; offen?: boolean; children: ReactNode }) {
  return (
    <details className="sm-tipp" open={offen}>
      <summary><Lightbulb size={18} aria-hidden="true" /> {titel}</summary>
      <div className="sm-tipp-text">{children}</div>
    </details>
  );
}

/** Zahl so zeigen wie die App: Komma, Minuszeichen, Tausender mit schmalem Abstand */
export function zahl(n: number, stellen?: number): string {
  const s = stellen == null ? String(Math.round(n * 1e9) / 1e9) : n.toFixed(stellen);
  const [ganz, rest] = s.replace("-", "").split(".");
  const g = ganz.length > 4 ? ganz.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : ganz;
  return (n < 0 ? "−" : "") + g + (rest ? "," + rest : "");
}

/** Eingabe des Kindes als Zahl lesen (Komma oder Punkt, Minus als − oder -); null = keine Zahl */
export function leseZahl(text: string): number | null {
  const t = text.trim().replace(/\s| /g, "").replace("−", "-").replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

/** Zufall mit Startwert (für nachvollziehbare Runden in Tests); im Spiel reicht Math.random */
export function zufall(seed = Math.floor(Math.random() * 2 ** 31)): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ganzZufall = (rnd: () => number, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
export function mischen<T>(rnd: () => number, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
