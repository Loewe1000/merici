// Kleine Klänge aus WebAudio (keine Dateien). Standardmäßig AUS; das Kind schaltet sie im Kopf des Spiels an.
import { useSyncExternalStore } from "react";
import { profil } from "../../../shared/profil";

export type Klang = "plopp" | "treffer" | "daneben" | "fanfare" | "schade";

const schluessel = () => `${profil.storage.dot}.spiel-ton`;
const hoerer = new Set<() => void>();
let gemerkt: boolean | null = null;

export function tonAn(): boolean {
  if (gemerkt === null) { try { gemerkt = localStorage.getItem(schluessel()) === "an"; } catch { gemerkt = false; } }
  return gemerkt;
}

export function setzeTon(an: boolean) {
  gemerkt = an;
  try { localStorage.setItem(schluessel(), an ? "an" : "aus"); } catch { /* ohne Speicher gilt es bis zum Neuladen */ }
  hoerer.forEach((h) => h());
  if (an) klang("plopp");
}

export function useTon(): [boolean, (an: boolean) => void] {
  const an = useSyncExternalStore((h) => { hoerer.add(h); return () => { hoerer.delete(h); }; }, tonAn, () => false);
  return [an, setzeTon];
}

let ctx: AudioContext | null = null;

/** Nach einem Tipp aufrufen: Safari startet den Ton nur aus einer Berührung heraus */
export function weckeTon() {
  if (!tonAn()) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
  } catch { /* ohne Ton weiterspielen */ }
}

// [Frequenz Hz, Start s, Dauer s]
const NOTEN: Record<Klang, [number, number, number][]> = {
  plopp: [[420, 0, 0.08]],
  treffer: [[660, 0, 0.1], [880, 0.08, 0.16]],
  daneben: [[220, 0, 0.14], [180, 0.1, 0.18]],
  fanfare: [[523, 0, 0.14], [659, 0.13, 0.14], [784, 0.26, 0.14], [1047, 0.4, 0.45]],
  schade: [[392, 0, 0.2], [330, 0.2, 0.35]],
};

export function klang(art: Klang) {
  if (!tonAn()) return;
  weckeTon();
  if (!ctx) return;
  for (const [f, start, dauer] of NOTEN[art]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + start;
    o.type = "triangle";
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.14, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + dauer + 0.02);
  }
}
