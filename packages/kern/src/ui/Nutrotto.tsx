// Nutrotto – das Schulmaskottchen (ein Nutria, weiße Zähne) als schlichte SVG-Figur. Ruhige Bewegung: atmen, blinzeln, Schwanz wippen;
// „wave“ winkt kurz (Loben). Ohne Bewegung bei prefers-reduced-motion. Auftritt nur an wenigen Stellen (Loben-Karte,
// Wochenziel, Rundenende) und nicht ab Klasse 9 (showNutrotto). Sprüche loben das Vorgehen, nie die Person.
import type { ReactNode } from "react";
import type { User } from "@app/src/shared/api-types";
import "./nutrotto.css";
import { profil } from "../shared/profil";

export type NutrottoMood = "calm" | "happy" | "wave";

let currentUser: Pick<User, "role" | "grades"> | null = null;
/** angemeldete Person merken (App.tsx), damit tief liegende Ansichten (Rundenende) ohne Durchreichen fragen können */
export function rememberNutrottoUser(user: Pick<User, "role" | "grades"> | null) { currentUser = user; }

/** Nutrotto nur bis Jahrgang 8 (ab Klasse 9: zu kindlich) und nur, wenn das Kind ihn nicht ausgeblendet hat */
export function showNutrotto(user: Pick<User, "role" | "grades"> | null | undefined = currentUser): boolean {
  if (!user || user.role !== "student") return false;
  try { if (localStorage.getItem(`${profil.storage.dash}.nutrotto`) === "aus") return false; } catch { /* privat: Standard */ }
  const grades = user.grades ?? [];
  return !grades.length || Math.min(...grades) <= 8;
}

/** Karten ohne Illustration: Schüler:innen ab Jahrgang 9 bekommen eine schlichte Karte */
export function plainCards(user: Pick<User, "role" | "grades"> | null | undefined = currentUser): boolean {
  if (!user || user.role !== "student") return false;
  const grades = user.grades ?? [];
  return grades.length > 0 && Math.min(...grades) >= 9;
}

export function setNutrottoVisible(visible: boolean) {
  try { if (visible) localStorage.removeItem(`${profil.storage.dash}.nutrotto`); else localStorage.setItem(`${profil.storage.dash}.nutrotto`, "aus"); } catch { /* egal */ }
}

export function Nutrotto({ size = 96, mood = "calm", still = false, className = "" }: { size?: number; mood?: NutrottoMood; still?: boolean; className?: string }) {
  return (
    <svg
      className={`nutrotto nt-${mood}${still ? " nt-still" : ""} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label="Nutrotto, das Nutria"
    >
      <g className="nt-tail">
        <path d="M86 98 C104 101 114 92 115 78" fill="none" stroke="var(--nt-dark)" strokeWidth="7" strokeLinecap="round" />
      </g>
      <g className="nt-body">
        <ellipse cx="60" cy="84" rx="32" ry="27" fill="var(--nt-fur)" />
        <ellipse cx="60" cy="90" rx="20" ry="17" fill="var(--nt-belly)" />
        <ellipse cx="45" cy="109" rx="10" ry="4.5" fill="var(--nt-dark)" />
        <ellipse cx="75" cy="109" rx="10" ry="4.5" fill="var(--nt-dark)" />
        <ellipse cx="50" cy="81" rx="6" ry="4.2" fill="var(--nt-dark)" />
        {mood !== "wave" && <ellipse cx="70" cy="81" rx="6" ry="4.2" fill="var(--nt-dark)" />}
        <g className="nt-head">
          <circle cx="37" cy="31" r="7" fill="var(--nt-dark)" />
          <circle cx="37" cy="31" r="3.4" fill="var(--nt-belly)" />
          <circle cx="83" cy="31" r="7" fill="var(--nt-dark)" />
          <circle cx="83" cy="31" r="3.4" fill="var(--nt-belly)" />
          <ellipse cx="60" cy="50" rx="29" ry="25" fill="var(--nt-fur)" />
          <circle cx="41" cy="58" r="4.5" fill="var(--nt-cheek)" opacity=".45" />
          <circle cx="79" cy="58" r="4.5" fill="var(--nt-cheek)" opacity=".45" />
          <ellipse cx="60" cy="60" rx="15" ry="11" fill="var(--nt-muzzle)" />
          <g className="nt-eyes">
            <circle cx="48" cy="45" r="3.8" fill="var(--nt-eye)" />
            <circle cx="72" cy="45" r="3.8" fill="var(--nt-eye)" />
            <circle cx="49.3" cy="43.7" r="1.2" fill="#fff" />
            <circle cx="73.3" cy="43.7" r="1.2" fill="#fff" />
          </g>
          <ellipse cx="60" cy="53.5" rx="5.5" ry="3.6" fill="var(--nt-eye)" />
          <path d="M54 61.5 Q60 66 66 61.5" fill="none" stroke="var(--nt-eye)" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="56.4" y="62.6" width="7.2" height="7.6" rx="1.6" fill="var(--nt-teeth)" stroke="var(--nt-tooth-line)" strokeWidth=".8" />
          <path d="M60 63 V69.8" stroke="var(--nt-tooth-line)" strokeWidth=".8" />
          <g className="nt-whiskers" stroke="var(--nt-dark)" strokeWidth="1.1" strokeLinecap="round">
            <path d="M47 58 L29 55" /><path d="M47 61 L30 63" />
            <path d="M73 58 L91 55" /><path d="M73 61 L90 63" />
          </g>
        </g>
        {mood === "wave" && (
          <g className="nt-paw">
            <path d="M84 80 Q95 72 98 60" fill="none" stroke="var(--nt-fur)" strokeWidth="9" strokeLinecap="round" />
            <ellipse cx="98.5" cy="57" rx="5.5" ry="5" fill="var(--nt-dark)" />
          </g>
        )}
      </g>
    </svg>
  );
}

/** Nutrotto mit Sprechblase (kurzer Satz) */
export function NutrottoSays({ children, mood = "happy", size = 72 }: { children: ReactNode; mood?: NutrottoMood; size?: number }) {
  return (
    <div className="nt-says">
      <Nutrotto size={size} mood={mood} />
      <p className="nt-bubble">{children}</p>
    </div>
  );
}
