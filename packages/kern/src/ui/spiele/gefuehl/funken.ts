// Funken (kleine Punkte, die auseinanderfliegen). Reines DOM mit CSS-Animation; bei „weniger Bewegung“ passiert nichts.
import "./gefuehl.css";

export function wenigBewegung(): boolean {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
}

const FARBEN = ["var(--good, #2e9e5b)", "var(--star, #e8a800)", "var(--accent, #2f6fb3)"];

/** Funken an einer Stelle des Fensters (x, y wie clientX/clientY) oder in der Mitte eines Elements */
export function funken(wo: { x: number; y: number } | Element, { anzahl = 14, weite = 70, farben = FARBEN }: { anzahl?: number; weite?: number; farben?: string[] } = {}) {
  if (typeof document === "undefined" || wenigBewegung()) return;
  let x: number, y: number;
  if (wo instanceof Element) { const r = wo.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; } else ({ x, y } = wo);
  const kiste = document.createElement("div");
  kiste.className = "sg-funken";
  kiste.setAttribute("aria-hidden", "true");
  kiste.style.left = `${x}px`;
  kiste.style.top = `${y}px`;
  for (let i = 0; i < anzahl; i++) {
    const f = document.createElement("i");
    const w = (i / anzahl) * Math.PI * 2 + Math.random() * 0.6;
    const d = weite * (0.55 + Math.random() * 0.6);
    f.style.setProperty("--dx", `${Math.cos(w) * d}px`);
    f.style.setProperty("--dy", `${Math.sin(w) * d}px`);
    f.style.background = farben[i % farben.length];
    kiste.appendChild(f);
  }
  document.body.appendChild(kiste);
  setTimeout(() => kiste.remove(), 800);
}
