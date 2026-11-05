import type { ReactNode } from "react";

export type TagTone = "neutral" | "free" | "soon" | "past" | "count" | "kuer";

/**
 * Marke (Chip) für Zustände mit Text, z. B. „Termin Do 15.10.“, „frei“, „morgen fällig“.
 * soon = Warnton (bald fällig), past = gestrichelt (vorbei). Höchstens 3 Marken je Zeile.
 */
export function Tag({ tone = "neutral", icon, title, children }: { tone?: TagTone; icon?: ReactNode; /** Erklärung beim Darüberfahren */ title?: string; children: ReactNode }) {
  return <span className={"ui-tag" + (tone === "neutral" ? "" : ` ui-tag--${tone}`)} title={title}>{icon}{children}</span>;
}

/** Rundes Zähl-Etikett (Menü, Nav) oder – ohne count – ein Punkt für „neu vorhanden“. */
export function Badge({ count, label }: { count?: number | null; /** Screenreader-Text, z. B. „3 neue Meldungen“ */ label?: string }) {
  if (count == null) return <span className="ui-dot" role="img" aria-label={label ?? "neu"} />;
  return <span className="ui-badge" aria-label={label}>{count}</span>;
}
