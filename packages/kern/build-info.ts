// Versionsangaben für den Build (vite.config.ts der Apps → define __BUILD_INFO__, angezeigt von src/ui/BuildStamp.tsx).
// Auf dem Server gibt es kein .git: dort schreibt das Deploy-Skript apps/<app>/build-info.json. Lokal kommt alles aus git.
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface BuildInfo { rev: string; commitAt: string | null; deployedAt: string | null }

const git = (cmd: string, cwd: string): string => execSync(`git ${cmd}`, { cwd, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();

export function readBuildInfo(appDir: string): BuildInfo {
  const file = join(appDir, "build-info.json");
  if (existsSync(file)) {
    try {
      const data = JSON.parse(readFileSync(file, "utf8")) as Partial<BuildInfo>;
      if (data.rev) return { rev: String(data.rev), commitAt: data.commitAt ?? null, deployedAt: data.deployedAt ?? null };
    } catch { /* unlesbar: wie ohne Datei */ }
  }
  try {
    const rev = git("rev-parse --short HEAD", appDir);
    const dirty = git("status --porcelain --untracked-files=no", appDir) !== "";
    return { rev: rev + (dirty ? "+" : ""), commitAt: git("log -1 --format=%cI", appDir) || null, deployedAt: null };
  } catch {
    return { rev: "unbekannt", commitAt: null, deployedAt: null };
  }
}
