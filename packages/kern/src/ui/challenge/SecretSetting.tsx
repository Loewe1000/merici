// Einstellung „Geheime Phase“ für „Neue Challenge“, „Challenge bearbeiten“ und die Duell-Dialoge (nur solange sie noch nicht läuft).
// Ein- und Ausschalten übernimmt der Dialog (Satz mit x bzw. Chip „+ Geheime Phase“), hier stehen nur die Felder.
// Ab einer vollen Stunde sehen Kinder den Stand nicht mehr (eingefroren), gezählt wird weiter; der Tagessieger wird am nächsten Morgen aufgelöst.
import { Segment } from "../controls";
import type { ChallengeSettings } from "../../shared/challenge-types";
import { DEFAULT_REVEAL_HOUR } from "./secretPhase";
import { Pair, Sub } from "./FormLine";

export interface SecretForm { on: boolean; from: string; days: "every" | "last"; reveal: string }

/** Vorbelegung: aus den Einstellungen (Bearbeiten) bzw. Standard aus, 2 Stunden vor Ende des Zeitfensters */
export const secretFormOf = (settings: Partial<ChallengeSettings> | undefined, toHour: number): SecretForm => ({
  on: settings?.secretFromHour !== undefined,
  from: String(settings?.secretFromHour ?? Math.max(1, toHour - 2)),
  days: settings?.secretDays ?? "every",
  reveal: String(settings?.revealHour ?? DEFAULT_REVEAL_HOUR),
});

/** Einstellungen fürs Anlegen/Ändern; error = Hinweis für den Dialog */
export function secretSettings(form: SecretForm, fromHour: number, toHour: number): { settings: Pick<ChallengeSettings, "secretFromHour" | "secretDays" | "revealHour"> | null; error?: string } {
  if (!form.on) return { settings: null };
  const from = Math.round(Number(form.from));
  const reveal = Math.round(Number(form.reveal));
  if (!Number.isFinite(from) || form.from === "" || from <= fromHour || from >= toHour) return { settings: null, error: `Die geheime Phase beginnt zwischen ${fromHour + 1} und ${toHour - 1} Uhr, also innerhalb des Zeitfensters.` };
  if (!Number.isFinite(reveal) || form.reveal === "" || reveal < 0 || reveal > 23) return { settings: null, error: "Die Auflösung braucht eine volle Stunde von 0 bis 23 Uhr." };
  return { settings: { secretFromHour: from, secretDays: form.days, revealHour: reveal } };
}

/**
 * Felder der geheimen Phase (Uhrzeit, Wann, Auflösung). `onlyLast`: Klasse gegen Klasse, die geheime Phase gibt es nur am letzten Abend
 * (keine Wahl „Wann“); `revealHint` ersetzt den Hinweis zur Auflösung.
 */
export function SecretFields({ form, onChange, fromHour, toHour, onlyLast = false, revealHint }: {
  form: SecretForm; onChange(next: SecretForm): void; fromHour: number; toHour: number; onlyLast?: boolean; revealHint?: string;
}) {
  const set = (patch: Partial<SecretForm>) => onChange({ ...form, ...patch });
  return (
    <>
      <Pair>
        <Sub as="label" caption="Geheim ab (volle Stunde, Uhr)">
          <input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={fromHour + 1} max={toHour - 1} value={form.from} onChange={(event) => set({ from: event.target.value })} />
          <span className="muted tch-hint">Zwischen {fromHour + 1} und {toHour - 1} Uhr.</span>
        </Sub>
        {onlyLast ? <span /> : (
          <Sub caption="Wann">
            <Segment<"every" | "last"> size="sm" wide aria-label="Wann geheim" value={form.days} onChange={(days) => set({ days })} options={[{ value: "every", label: "Jeden Abend" }, { value: "last", label: "Nur am letzten Abend" }]} />
          </Sub>
        )}
      </Pair>
      <Pair>
        <Sub as="label" caption="Auflösung am nächsten Morgen um (Uhr)">
          <input className="tch-num" type="number" inputMode="numeric" enterKeyHint="done" min={0} max={onlyLast ? 12 : 23} value={form.reveal} onChange={(event) => set({ reveal: event.target.value })} />
          <span className="muted tch-hint">{revealHint ?? "Du kannst vorher in der Klasse am Beamer auflösen."}</span>
        </Sub>
        <span />
      </Pair>
    </>
  );
}
