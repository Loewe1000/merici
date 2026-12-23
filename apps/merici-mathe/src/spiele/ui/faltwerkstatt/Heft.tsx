// Sammelheft: die 11 Würfelnetze. Jedes richtig erkannte oder selbst gebaute Netz wird eingeklebt (bleibt auf dem Gerät).
import { alleWuerfelNetze, felderVon, KOERPER_NAME, RUNDEN, type Koerper } from "../../faltwerkstatt";
import { FARBEN } from "./marken";

const KEY = "merici-faltwerkstatt-netze";

export function leseHeft(): string[] {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(x) ? alleWuerfelNetze().filter((f) => x.includes(f)) : [];
  } catch { return []; }
}

/** neuer Stand des Hefts; dieselbe Liste, wenn das Netz schon drin ist */
export function merkeNetz(heft: string[], form: string): string[] {
  if (heft.includes(form)) return heft;
  const stand = [...heft, form];
  try { localStorage.setItem(KEY, JSON.stringify(stand)); } catch { /* ohne Speicher gilt das Heft bis zum Neuladen */ }
  return stand;
}

export function Heft({ gefunden, neu }: { gefunden: string[]; neu: string | null }) {
  const alle = alleWuerfelNetze();
  return (
    <section className="fw-heft" aria-label="Sammelheft">
      <p>{gefunden.length === alle.length ? "Sammelheft voll: Du hast alle 11 Würfelnetze!" : `Sammelheft: ${gefunden.length} von ${alle.length} Würfelnetzen`}</p>
      <ul>
        {alle.map((form) => {
          const da = gefunden.includes(form);
          const felder = felderVon(form);
          const b = Math.max(...felder.map((f) => f[0])) + 1, h = Math.max(...felder.map((f) => f[1])) + 1;
          return (
            <li key={form} className={da ? (neu === form ? "da neu" : "da") : ""}>
              {da ? (
                <svg viewBox={`${b / 2 - 2.6} ${h / 2 - 1.9} 5.2 3.8`} role="img" aria-label="gefundenes Würfelnetz">
                  {felder.map(([x, y], i) => <rect key={i} x={x} y={y} width="1" height="1" fill={FARBEN[i]} stroke="#33261a" strokeWidth="0.09" />)}
                </svg>
              ) : "?"}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Schrägbilder der gefalteten Körper */
const BILDER: Record<Koerper, { d: string; farbe: string }[]> = {
  wuerfel: [{ d: "M8 14h22v22H8z", farbe: FARBEN[0] }, { d: "M8 14l10-9h22l-10 9z", farbe: FARBEN[5] }, { d: "M30 14l10-9v22l-10 9z", farbe: FARBEN[1] }],
  quader: [{ d: "M4 18h28v18H4z", farbe: FARBEN[2] }, { d: "M4 18l10-9h28l-10 9z", farbe: FARBEN[5] }, { d: "M32 18l10-9v18l-10 9z", farbe: FARBEN[4] }],
  pyramide: [{ d: "M5 34h26L24 4z", farbe: FARBEN[0] }, { d: "M31 34l12-9L24 4z", farbe: FARBEN[3] }],
  prisma: [{ d: "M4 35h18L13 17z", farbe: FARBEN[5] }, { d: "M13 17l20-10 9 18-20 10z", farbe: FARBEN[1] }],
};

/** Regal der Stufen 2 und 3: jeder richtig gefaltete Körper wird hineingestellt */
export function Regal({ koerper }: { koerper: Koerper[] }) {
  return (
    <section className="fw-heft fw-regal" aria-label="Regal">
      <p>Dein Regal: {koerper.length} von {RUNDEN} Körpern</p>
      <ul>
        {Array.from({ length: RUNDEN }, (_, i) => {
          const k = koerper[i];
          return (
            <li key={i} className={k ? (i === koerper.length - 1 ? "da neu" : "da") : ""}>
              {k ? (
                <svg viewBox="0 0 46 40" role="img" aria-label={KOERPER_NAME[k].der}>
                  {BILDER[k].map((f) => <path key={f.d} d={f.d} fill={f.farbe} stroke="#33261a" strokeWidth="1.6" strokeLinejoin="round" />)}
                </svg>
              ) : "?"}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
