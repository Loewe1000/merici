// Weiche des Kerns (packages/kern/src/ui/PraiseTeaser.tsx): Mitteilungen an Kinder auf der Startseite.
// Diese App hat keine (leere Fassung); Merici Physik zeigt die Nachprüfung von Freitext-Antworten.
export interface Mitteilung { id: string; text: string }

export function useMitteilungen(): { items: Mitteilung[]; gesehen: (id: string) => void } {
  return { items: [], gesehen: () => undefined };
}
