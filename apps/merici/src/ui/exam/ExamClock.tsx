// Restzeit des Tests. Es zählt die Uhr des Servers: aus deadline und now (beide Server-Zeit) wird einmal der Abstand zur eigenen Uhr
// bestimmt, danach läuft nur noch die Differenz. Am Ende wird onEnd genau einmal gerufen.
import { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";

const pad = (value: number) => String(value).padStart(2, "0");

export function formatRest(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}

export function ExamClock({ deadline, now, onEnd }: { deadline: string; now: string; onEnd: () => void }) {
  // Abstand Server-Uhr zu eigener Uhr, einmal beim Laden
  const offset = useRef(Date.parse(now) - Date.now());
  const end = Date.parse(deadline);
  const left = () => end - (Date.now() + offset.current);
  const [rest, setRest] = useState(left);
  const ended = useRef(false);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;

  useEffect(() => {
    const tick = () => {
      const value = left();
      setRest(value);
      if (value <= 0 && !ended.current) { ended.current = true; endRef.current(); }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    // Tablet war im Ruhezustand: beim Zurückkommen sofort neu rechnen
    const visible = () => { if (document.visibilityState === "visible") tick(); };
    document.addEventListener("visibilitychange", visible);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", visible); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const low = rest <= 5 * 60 * 1000;
  return (
    <span className={"exam-clock" + (low ? " low" : "")} role="timer" aria-label={`Restzeit ${formatRest(rest)}`}>
      <Clock size={18} aria-hidden="true" /> <span className="exam-clock-time">{formatRest(rest)}</span>
    </span>
  );
}
