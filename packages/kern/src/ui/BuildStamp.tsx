import "./build-stamp.css";

// Kleiner Versionsvermerk (Kontomenü der Lehrkraft): welcher Stand gerade läuft.
// Die Werte setzt Vite beim Bauen ein (define __BUILD_INFO__ in apps/<app>/vite.config.ts, Quelle: packages/kern/build-info.ts):
// auf dem Server aus build-info.json (schreibt das Deploy-Skript), lokal direkt aus git.
export interface BuildInfo {
  /** kurze Commit-ID, lokal mit „+“, wenn es nicht committete Änderungen gibt */
  rev: string;
  /** Zeit des Commits (ISO) */
  commitAt: string | null;
  /** Zeit des Deploys (ISO), lokal null */
  deployedAt: string | null;
}

declare const __BUILD_INFO__: BuildInfo | undefined;

export const buildInfo: BuildInfo | null = typeof __BUILD_INFO__ !== "undefined" ? __BUILD_INFO__ : null;

const when = (iso: string | null): string => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("de-DE", { day: "numeric", month: "numeric", year: "2-digit", hour: "2-digit", minute: "2-digit" });
};

/** „Stand 7.11.26, 14:32 · a164a87“ (lokal: „Lokal · a164a87+“); Tooltip mit Commit- und Deploy-Zeit */
export function BuildStamp({ className }: { className?: string }) {
  if (!buildInfo) return null;
  const deployed = when(buildInfo.deployedAt);
  const commit = when(buildInfo.commitAt);
  const title = [`Commit ${buildInfo.rev}`, commit && `vom ${commit}`, deployed && `, online seit ${deployed}`].filter(Boolean).join(" ");
  return (
    <span className={"build-stamp" + (className ? " " + className : "")} title={title}>
      {deployed ? `Stand ${deployed}` : "Lokal"} · <code>{buildInfo.rev}</code>
    </span>
  );
}
