// Höchstmenge je Kind und Tag (Team-Challenge, Anlegen und Bearbeiten): Zahl oder „ohne Grenze“. Leeres Feld = Standard
// (doppeltes Tagesziel je Kind). Schützt davor, dass sich einzelne Kinder am letzten Abend durchüben.
// Ein- und Ausschalten übernimmt der Dialog (Satz mit x bzw. Chip „+ Höchstmenge“, form.off), hier steht nur das Feld.

export interface CapForm { text: string; off: boolean }

/** Wert für die Anfrage: undefined = Standard, null = ohne Grenze, sonst die Zahl */
export function capValue(form: CapForm, fallback: number): number | null | undefined {
  if (form.off) return null;
  const n = Math.round(Number(form.text.replace(",", ".")));
  if (!form.text.trim() || !Number.isFinite(n)) return undefined;
  return Math.min(10_000, Math.max(1, n || fallback));
}

import { useId } from "react";

export function CapField({ form, onChange, unitWord, standard }: { form: CapForm; onChange: (form: CapForm) => void; unitWord: string; /** Standardwert (doppeltes Tagesziel je Kind) */ standard: number }) {
  const hintId = useId();
  return (
    <label className="tch-cap-field">
      <input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={1} max={10000} value={form.text} placeholder={String(standard)} onChange={(event) => onChange({ ...form, text: event.target.value })} aria-label={`Höchstmenge je Kind und Tag (${unitWord})`} aria-describedby={hintId} />
      <span id={hintId} className="muted tch-hint">{unitWord} je Kind und Tag{form.text.trim() ? "" : ` (Standard: doppeltes Tagesziel, also ${standard})`}</span>
    </label>
  );
}
