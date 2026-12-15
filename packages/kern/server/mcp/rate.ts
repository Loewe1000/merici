// Ratenbegrenzung der MCP-Zugänge, für den Zugang eines Fachs (mcp/access.ts) und den für alle Fächer (mcp/gesamt.ts). Ohne Abhängigkeiten.

/** Anfragen je Schlüssel und Minute */
export const REQUESTS_PER_MINUTE = 120;

/** Gleitendes Fenster je Schlüssel (im Speicher; nach einem Neustart beginnt es neu) */
export class RateLimiter {
  private hits = new Map<string, number[]>();
  constructor(private limit = REQUESTS_PER_MINUTE, private windowMs = 60_000) {}

  /** true = erlaubt (und gezählt) */
  take(key: string, now = Date.now()): boolean {
    const list = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (list.length >= this.limit) {
      this.hits.set(key, list);
      return false;
    }
    list.push(now);
    this.hits.set(key, list);
    if (this.hits.size > 1000) for (const [k, v] of this.hits) if (!v.some((t) => now - t < this.windowMs)) this.hits.delete(k);
    return true;
  }
}
