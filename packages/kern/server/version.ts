// Gibt es eine neuere Version? (Verwaltung › Version, Routen in version-routes.ts)
// Quelle sind die Releases „stabil-<Datum>“ auf GitHub, die .github/workflows/image-stabil.yml jede Woche anlegt. Jedes trägt
// eine unsichtbare Zeile <!-- merici-version {"rev":"…","commitAt":"…"} --> und die Liste der Änderungen („- …“).
// Verglichen wird mit der eigenen Version aus build-info.json (packages/kern/build-info.ts): Steht die eigene Version unter
// den Releases, zählen die neueren; sonst (Kanal „neu“, selbst gebaut) entscheidet die Commit-Zeit.
// Den Stand des Aktualisierers (apps/merici-alle/aktualisierer) liest status() aus data/aktualisierer/status.json.
// Kein Personenbezug: der Server fragt GitHub nur nach den Releases, ohne Daten der Schule.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { AktualisiererStand, StabilVersion, VersionsStand } from "../src/shared/version.ts";

export interface EigeneVersion { rev: string; commitAt: string | null; deployedAt: string | null; quelle: "image" | "andere" }

/** höchstens so viele Änderungen in der Antwort */
const MAX_AENDERUNGEN = 80;

/** Eigene Version aus apps/<app>/build-info.json (im Image vom Build geschrieben); ohne Datei aus git wie der Versionsvermerk */
export function eigeneVersion(appDir: string, ausGit: () => { rev: string; commitAt: string | null; deployedAt: string | null }): EigeneVersion {
  const file = join(appDir, "build-info.json");
  if (existsSync(file)) {
    try {
      const d = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
      if (typeof d.rev === "string" && d.rev) {
        return {
          rev: d.rev,
          commitAt: typeof d.commitAt === "string" && d.commitAt ? d.commitAt : null,
          deployedAt: typeof d.deployedAt === "string" && d.deployedAt ? d.deployedAt : null,
          quelle: d.quelle === "image" ? "image" : "andere",
        };
      }
    } catch { /* unlesbar: wie ohne Datei */ }
  }
  return { ...ausGit(), quelle: "andere" };
}

interface GithubRelease { tag_name?: unknown; html_url?: unknown; published_at?: unknown; body?: unknown; draft?: unknown; prerelease?: unknown }

/** Releases „stabil-…“ aus der Antwort von GitHub, neueste zuerst; andere und unlesbare werden übergangen */
export function leseReleases(daten: unknown): StabilVersion[] {
  if (!Array.isArray(daten)) return [];
  const out: StabilVersion[] = [];
  for (const r of daten as GithubRelease[]) {
    if (!r || typeof r.tag_name !== "string" || !r.tag_name.startsWith("stabil-") || r.draft || r.prerelease) continue;
    const body = typeof r.body === "string" ? r.body : "";
    const m = /<!--\s*merici-version\s+(\{.*?\})\s*-->/.exec(body);
    if (!m) continue;
    let meta: { rev?: unknown; commitAt?: unknown };
    try { meta = JSON.parse(m[1]) as typeof meta; } catch { continue; }
    if (typeof meta.rev !== "string" || !/^[0-9a-f]{7,40}$/.test(meta.rev)) continue;
    const aenderungen = body.split(/\r?\n/).filter((z) => z.startsWith("- ")).map((z) => z.slice(2).trim()).filter(Boolean);
    out.push({
      tag: r.tag_name,
      rev: meta.rev.slice(0, 7),
      commitAt: typeof meta.commitAt === "string" ? meta.commitAt : null,
      datum: typeof r.published_at === "string" ? r.published_at : null,
      url: typeof r.html_url === "string" && r.html_url.startsWith("https://github.com/") ? r.html_url : null,
      aenderungen,
    });
  }
  const zeit = (v: StabilVersion) => Date.parse(v.commitAt ?? v.datum ?? "") || 0;
  return out.sort((a, b) => zeit(b) - zeit(a));
}

/** Vergleich der eigenen Version mit den stabilen Releases */
export function vergleiche(eigen: Pick<EigeneVersion, "rev" | "commitAt">, releases: readonly StabilVersion[]): Pick<VersionsStand, "stand" | "neueste" | "neuer" | "aenderungen"> {
  const neueste = releases[0] ?? null;
  if (!neueste) return { stand: "unbekannt", neueste: null, neuer: 0, aenderungen: [] };
  const rev = eigen.rev.replace(/\+$/, "").slice(0, 7);
  const idx = releases.findIndex((r) => r.rev === rev);
  let neuer: StabilVersion[];
  if (idx >= 0) {
    neuer = releases.slice(0, idx);
  } else {
    const eigeneZeit = Date.parse(eigen.commitAt ?? "");
    if (!eigeneZeit) return { stand: "unbekannt", neueste, neuer: 0, aenderungen: [] };
    neuer = releases.filter((r) => (Date.parse(r.commitAt ?? "") || 0) > eigeneZeit);
  }
  if (neuer.length === 0) return { stand: "aktuell", neueste, neuer: 0, aenderungen: [] };
  const aenderungen = [...new Set(neuer.flatMap((r) => r.aenderungen))].slice(0, MAX_AENDERUNGEN);
  return { stand: "neuer", neueste, neuer: neuer.length, aenderungen };
}

/** Stand des Aktualisierers aus data/aktualisierer/status.json (neben der Datenbank); null, wenn es keinen gibt */
export function aktualisiererStand(databasePath: string): AktualisiererStand | null {
  const file = join(dirname(databasePath), "aktualisierer", "status.json");
  if (!existsSync(file)) return null;
  try {
    const d = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
    const s = (k: string) => (typeof d[k] === "string" ? (d[k] as string) : "");
    const ergebnisse = ["aktuell", "aktualisiert", "zurueckgesetzt", "uebersprungen", "fehler", "aus", "bereit"] as const;
    const ergebnis = ergebnisse.find((e) => e === d.ergebnis) ?? "fehler";
    return { zeit: s("zeit") || null, ergebnis, meldung: s("meldung"), vorher: s("vorher"), nachher: s("nachher"), naechster: s("naechster") };
  } catch {
    return null;
  }
}

/** Original-Repository (Releases „stabil-…“) */
export const STANDARD_QUELLE = "https://github.com/Loewe1000/merici";

/** „besitzer/name“ aus „besitzer/name“ oder „https://github.com/besitzer/name“ */
export function repoAus(quelle: string): string {
  return quelle.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "").replace(/\/+$/, "");
}

export interface ReleaseQuelle { repo: string; fetch?: typeof fetch; timeoutMs?: number }

/** Releases von GitHub holen (öffentliche API, ohne Anmeldung; 60 Anfragen je Stunde und Adresse reichen weit) */
export async function holeReleases({ repo, fetch: f = fetch, timeoutMs = 8000 }: ReleaseQuelle): Promise<StabilVersion[]> {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error(`UPDATE_QUELLE „${repo}“ ist kein Repository (Besitzer/Name).`);
  const res = await f(`https://api.github.com/repos/${repo}/releases?per_page=30`, {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "Merici-Versionspruefung" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`GitHub antwortet mit ${res.status}.`);
  return leseReleases(await res.json());
}

/** Zwischenspeicher je Prozess: Erfolg 12 Stunden, Fehler 1 Stunde; „Jetzt prüfen“ höchstens einmal pro Minute */
export function releaseCache(quelle: ReleaseQuelle, jetzt: () => number = Date.now) {
  let eintrag: { zeit: number; releases: StabilVersion[] | null; fehler: string | null } | null = null;
  let laufend: Promise<void> | null = null;
  const gueltig = () => eintrag && jetzt() - eintrag.zeit < (eintrag.fehler ? 3_600_000 : 12 * 3_600_000);
  return async function hole(erzwingen = false): Promise<{ releases: StabilVersion[] | null; fehler: string | null; geprueft: string | null }> {
    const frisch = eintrag && jetzt() - eintrag.zeit < 60_000;
    if (!gueltig() || (erzwingen && !frisch)) {
      laufend ??= (async () => {
        try { eintrag = { zeit: jetzt(), releases: await holeReleases(quelle), fehler: null }; }
        catch (error) { eintrag = { zeit: jetzt(), releases: eintrag?.releases ?? null, fehler: (error as Error).message || "GitHub nicht erreichbar." }; }
        finally { laufend = null; }
      })();
      await laufend;
    }
    return { releases: eintrag?.releases ?? null, fehler: eintrag?.fehler ?? null, geprueft: eintrag ? new Date(eintrag.zeit).toISOString() : null };
  };
}
