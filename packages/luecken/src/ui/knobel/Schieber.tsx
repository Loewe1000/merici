// Zeile unter dem Feld für das gewählte Stück: ein Schritt nach links oder rechts, dazwischen wo es steht, dahinter wegnehmen. Kommt als mehr in MitFuss.
import type { ReactNode } from "react";
import "./schieber.css";

export function Schieber({ name, links, rechts, weg, children }: { /** „Fähnchen bei 5“, zum Vorlesen */ name: string; links: (() => void) | null; rechts: (() => void) | null; weg?: () => void; children: ReactNode }) {
  const pfeil = (tun: (() => void) | null, wohin: string, d: string) => <button type="button" data-keep-enter disabled={!tun} aria-label={`${name}, ein Schritt nach ${wohin}`} onClick={() => tun?.()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg></button>;
  return (
    <div className="knb-schieber" role="group" aria-label={name}>
      {pfeil(links, "links", "M15 5L8 12L15 19")}
      <span className="wo">{children}</span>
      {pfeil(rechts, "rechts", "M9 5L16 12L9 19")}
      {weg && <button type="button" className="weg" data-keep-enter aria-label={`${name} wegnehmen`} onClick={weg}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18" /></svg></button>}
    </div>
  );
}
