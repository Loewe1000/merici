// Gemeinsame Siegerehrung für den Beamer (Team-Challenge und Klasse gegen Klasse): Vollbild, Countdown 3, 2, 1, dann wachsen die
// Balken nacheinander von 0 auf den Endwert (letzter Platz zuerst, der Sieger zuletzt), zum Schluss Sieger-Banner mit Konfetti.
// Nur Team- bzw. Klassenwerte, nie Kinder. Jede Zeile bekommt eine anerkennende Angabe, niemand wird als Verlierer bezeichnet.
// Mit prefers-reduced-motion: Countdown ja, Balken stehen sofort da, kein bewegtes Konfetti.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { RotateCcw, Trophy, X } from "lucide-react";
import { useAnimatedNumber } from "./challengeLive";
import "./siegerehrung.css";

export interface CeremonyEntry {
  id: string;
  name: string;
  /** Teamfarbe als CSS-Wert, z. B. var(--team-0) */
  color: string;
  icon?: ReactNode;
  /** Platz (Gleichstand teilt den Platz) */
  rank: number;
  /** Endwert und seine Darstellung (Zahl läuft von 0 hoch) */
  value: number;
  format(n: number): string;
  /** Balkenlänge im Endzustand, 0 bis 1 */
  fraction: number;
  /** anerkennende Zeile, z. B. „340 Aufgaben geschafft, 3 Tagessiege“ */
  praise: string;
}

const prefersReduced = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const COUNT_START = 3;
const STEP_MS = 1000;
const GROW_MS = 1400;
const GROW_WINNER_MS = 2400;
const CONFETTI = Array.from({ length: 18 }, (_, i) => i);
const CONFETTI_COLORS = ["var(--star)", "var(--accent-2)", "var(--accent)", "var(--chart)", "var(--good)"];

/** Zahl, die nach `go` von 0 auf den Endwert läuft */
function CeremonyNumber({ go, value, format, ms }: { go: boolean; value: number; format(n: number): string; ms: number }) {
  const animated = useAnimatedNumber(go ? value : 0, ms);
  return <span className="sg-num">{format(animated)}</span>;
}

/**
 * `entries` bester Platz zuerst. `winnerIds` sind die Sieger (bei Gleichstand mehrere), `banner` die Siegerzeile.
 * Esc und × schließen (Esc kommt vom <dialog>).
 */
export function Siegerehrung({ title, entries, winnerIds, banner, bannerSub, onClose, onDone }: { title: string; entries: CeremonyEntry[]; winnerIds: string[]; banner: string; bannerSub?: string; onClose: () => void; /** die Ehrung ist bis zum Ende gelaufen (Banner steht; mit reduzierter Bewegung sofort nach dem Countdown); bei „Noch einmal“ erneut */ onDone?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [opener] = useState(() => (typeof document !== "undefined" ? document.activeElement as HTMLElement | null : null));
  const [count, setCount] = useState(COUNT_START);
  const [revealed, setRevealed] = useState(0);
  const [done, setDone] = useState(false);
  const [round, setRound] = useState(0);
  const n = entries.length;

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
      if (opener && opener !== document.body && opener.isConnected) opener.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => { if (done) doneRef.current?.(); }, [done]);

  // Ablauf: Countdown, dann je Platz (von hinten) ein Balken, zuletzt das Banner
  useEffect(() => {
    setCount(COUNT_START);
    setRevealed(0);
    setDone(false);
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => { timers.push(window.setTimeout(fn, ms)); };
    let t = 0;
    for (let c = COUNT_START - 1; c >= 0; c--) { t += STEP_MS; at(t, () => setCount(c)); }
    t += 300;
    if (prefersReduced()) {
      at(t, () => setRevealed(n));
      at(t + 1200, () => setDone(true));
    } else {
      for (let k = 1; k <= n; k++) {
        const step = k;
        at(t, () => setRevealed(step));
        t += k === n ? GROW_WINNER_MS + 500 : GROW_MS + 300;
      }
      at(t, () => setDone(true));
    }
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [n, round]);

  const winners = entries.filter((entry) => winnerIds.includes(entry.id));
  return (
    <dialog ref={ref} className="sg" aria-label={title} onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <div className="sg-inner">
        <header className="sg-head">
          <h2 className="sg-title">{title}</h2>
          <button type="button" className="sg-close" aria-label="Siegerehrung schließen" onClick={onClose}><X size={32} aria-hidden="true" /></button>
        </header>

        <div className={"sg-banner" + (done ? " on" : "")} aria-hidden={!done}>
          <Trophy className="sg-banner-icon" size={64} aria-hidden="true" />
          <div className="sg-banner-text">
            <p className="sg-banner-big">{banner}</p>
            {bannerSub && <p className="sg-banner-sub">{bannerSub}</p>}
          </div>
        </div>
        {done && <p className="visually-hidden" role="status">{banner}{bannerSub ? ". " + bannerSub : ""}</p>}

        <ol className="sg-rows">
          {entries.map((entry, index) => {
            const show = revealed >= n - index;
            const isWinner = winners.some((w) => w.id === entry.id);
            const reduced = prefersReduced();
            const ms = reduced ? 0 : index === 0 ? GROW_WINNER_MS : GROW_MS;
            return (
              <li key={entry.id} className={"sg-row" + (show ? " shown" : "") + (done && isWinner ? " winner" : "")} style={{ ["--tc" as string]: entry.color } as CSSProperties}>
                <span className="sg-rank">{entry.rank}.</span>
                <span className="sg-who">
                  <span className="sg-name">{entry.icon}<span>{entry.name}</span></span>
                  <span className="sg-praise">{entry.praise}</span>
                </span>
                <span className="sg-track" role="img" aria-label={`${entry.name}: ${entry.format(entry.value)}`}>
                  <span className="sg-fill" style={{ width: show ? `${Math.max(0, Math.min(1, entry.fraction)) * 100}%` : "0%", transitionDuration: `${ms}ms` }} />
                </span>
                <CeremonyNumber go={show} value={entry.value} format={entry.format} ms={ms} />
              </li>
            );
          })}
        </ol>

        <div className="sg-foot">{done && <button type="button" className="button secondary sg-again" onClick={() => setRound((r) => r + 1)}><RotateCcw size={22} aria-hidden="true" /> Noch einmal</button>}</div>

        {count > 0 && (
          <div className="sg-count" aria-hidden="true">
            <span key={count} className="sg-count-num">{count}</span>
          </div>
        )}
        {count > 0 && <p className="visually-hidden" role="status">Siegerehrung startet in {count}</p>}

        {done && winners.length > 0 && (
          <div className="sg-confetti" aria-hidden="true">
            {CONFETTI.map((i) => (
              <span key={i + ":" + round} className="sg-piece" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${((i * 13) % 20) / 10}s`, animationDuration: `${3 + (i % 5) * 0.6}s`, background: CONFETTI_COLORS[i % CONFETTI_COLORS.length], ["--rot" as string]: `${(i * 53) % 360}deg`, ["--sway" as string]: `${(i % 2 ? 1 : -1) * (20 + (i % 4) * 12)}px` } as CSSProperties} />
            ))}
          </div>
        )}
      </div>
    </dialog>
  );
}
