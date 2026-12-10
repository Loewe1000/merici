// Notenreihe für die Antwortarten H (Halbtonschritte markieren) und V (Vorzeichen setzen) einer Kette: acht Noten nebeneinander,
// darunter Nummer (H) oder Name (V); die Lücken (H) oder die Noten (V) sind antippbar. Reine Anzeige und Eingabe, geprüft wird in pruefen.ts.
import type { KeyboardEvent } from "react";
import { geometrie, Notensystem, type NotenKopf } from "@schule/noten/src/Notensystem";
import { positionVon, tonName, type Schluessel, type Ton, type Vorzeichen } from "@schule/noten/src/tonhoehe";
import { ABSTAND } from "./AnzeigeBild";

const S = ABSTAND;
/** Platz vor der ersten Note und je Note (Linienabstände), wie NotenBild bei mehreren Noten */
const VOR = 7;
const SCHRITT = 4.6;

function geometrieFuer(schluessel: Schluessel, toene: readonly Ton[]) {
  const pos = toene.map((t) => positionVon(t, schluessel));
  const g = geometrie({ abstand: S, schluessel, minPos: Math.min(-2, ...pos), maxPos: Math.max(8, ...pos), breiteInAbstaenden: VOR + SCHRITT * toene.length });
  return { g, pos, x: (i: number) => S * (VOR + SCHRITT * i) };
}

const taste = (aktion: () => void) => (e: KeyboardEvent<SVGElement>) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  aktion();
};

/** Häkchen (✓) oder Kreuz (✗) in einem Kreis: Form und Farbe zusammen */
function Zeichen({ x, y, art }: { x: number; y: number; art: "markiert" | "richtig" | "falsch" | "loesung" | "angebot" }) {
  const farbe = art === "richtig" || art === "loesung" ? "var(--noten-richtig)" : art === "falsch" ? "var(--noten-falsch)" : "var(--noten-geist)";
  const r = S * 0.95;
  if (art === "angebot") {
    // noch nicht markiert: heller Kreis mit Plus, damit die Stelle als Fläche zum Antippen erkennbar ist
    return (
      <g pointerEvents="none" data-zeichen={art}>
        <circle cx={x} cy={y} r={r} fill="var(--surface-2, #eef1ef)" stroke="var(--line-strong, #aab4ae)" strokeWidth={1.5} />
        <text x={x} y={y + r * 0.45} textAnchor="middle" fontSize={r * 1.3} fontWeight={600} fill="var(--ink-soft, #55605a)">+</text>
      </g>
    );
  }
  return (
    <g pointerEvents="none" data-zeichen={art}>
      <circle cx={x} cy={y} r={r} fill="var(--surface, #fff)" stroke={farbe} strokeWidth={2} strokeDasharray={art === "loesung" ? "3 2" : undefined} />
      <text x={x} y={y + r * 0.42} textAnchor="middle" fontSize={r * 1.25} fontWeight={700} fill={farbe}>
        {art === "falsch" ? "✗" : "✓"}
      </text>
    </g>
  );
}

export interface ReiheHProps {
  schluessel: Schluessel;
  toene: readonly Ton[];
  /** markierte Lücken (k liegt zwischen Ton k + 1 und k + 2) */
  markiert: readonly number[];
  onToggle?: (k: number) => void;
  /** nach dem Prüfen: Stand je markierter Lücke */
  stand?: Readonly<Record<number, "richtig" | "falsch">>;
  /** nach dem Prüfen: die richtigen Lücken (zeigt die fehlenden gestrichelt) */
  loesung?: readonly number[];
  beschreibung?: string;
}

/** Halbtonschritte markieren: Die Lücken zwischen den Noten sind antippbar, die Töne sind von 1 an nummeriert */
export function ReiheH({ schluessel, toene, markiert, onToggle, stand, loesung, beschreibung }: ReiheHProps) {
  const { g, x } = geometrieFuer(schluessel, toene);
  const noten: NotenKopf[] = toene.map((ton, i) => ({ ton, dx: x(i) / S - g.notenX / S, beschriftung: String(i + 1) }));
  const fest = !onToggle;
  return (
    <div className="mu-bild mu-reihe" data-art="h">
      <Notensystem g={g} schluessel={schluessel} noten={noten} beschreibung={beschreibung ?? `Notensystem mit ${toene.length} Noten, die Lücken zwischen den Noten sind antippbar`}>
        {Array.from({ length: toene.length - 1 }, (_, k) => {
          const an = markiert.includes(k);
          const cx = (x(k) + x(k + 1)) / 2;
          // in der Reihe der Nummern unter dem System, zwischen den Nummern der beiden Noten (wie das Häkchen auf dem Arbeitsblatt)
          const cy = g.yVon(0) + 1.25 * S;
          const art = an ? (stand?.[k] ?? "markiert") : loesung?.includes(k) ? "loesung" : fest ? null : "angebot";
          return (
            <g key={k} className="mu-reihe__luecke" data-an={an ? "ja" : "nein"}>
              {!fest && <line x1={cx} x2={cx} y1={g.yVon(8) - S * 0.2} y2={g.yVon(0) + S * 0.2} stroke="var(--noten-geist)" strokeWidth={1.5} strokeDasharray="2 4" opacity={an ? 0 : 0.6} pointerEvents="none" />}
              {art && <Zeichen x={cx} y={cy} art={art} />}
              {!fest && (
                <rect
                  x={cx - S * 1.6}
                  y={0}
                  width={S * 3.2}
                  height={g.hoehe}
                  fill="transparent"
                  className="mu-reihe__flaeche"
                  role="button"
                  tabIndex={0}
                  aria-pressed={an}
                  aria-label={`Halbtonschritt zwischen Ton ${k + 1} und Ton ${k + 2}: ${an ? "markiert" : "nicht markiert"}`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onToggle(k);
                  }}
                  onKeyDown={taste(() => onToggle(k))}
                />
              )}
            </g>
          );
        })}
      </Notensystem>
    </div>
  );
}

export interface ReiheVProps {
  schluessel: Schluessel;
  /** Stammtöne ohne Vorzeichen */
  toene: readonly Ton[];
  /** Vorzeichen je Ton (0 = ohne, 1 = ♯, −1 = ♭) */
  zeichen: readonly number[];
  /** antippen schaltet das Zeichen weiter; ohne: nur Anzeige */
  onTippe?: (i: number) => void;
  /** nach dem Prüfen: Stand je Ton */
  stand?: Readonly<Record<number, "richtig" | "falsch">>;
  beschreibung?: string;
}

/** Nächstes Zeichen beim Antippen: ohne, ♯, ♭, wieder ohne */
export const naechstesZeichen = (z: number): Vorzeichen => (z === 0 ? 1 : z === 1 ? -1 : 0);

const ZEICHEN_WORT: Record<number, string> = { 0: "ohne Zeichen", 1: "mit Kreuz", [-1]: "mit b" };

/** Vorzeichen setzen: Jede Note ist antippbar und schaltet ohne, ♯, ♭ weiter; darunter steht ihr Name, wie er jetzt lautet */
export function ReiheV({ schluessel, toene, zeichen, onTippe, stand, beschreibung }: ReiheVProps) {
  const mit = toene.map((t, i) => ({ ...t, vz: (zeichen[i] ?? 0) as Vorzeichen }));
  const { g, x } = geometrieFuer(schluessel, mit);
  const noten: NotenKopf[] = mit.map((ton, i) => ({
    ton,
    dx: x(i) / S - g.notenX / S,
    beschriftung: tonName(ton),
    art: stand?.[i] ?? "normal",
  }));
  return (
    <div className="mu-bild mu-reihe" data-art="v">
      <Notensystem g={g} schluessel={schluessel} noten={noten} beschreibung={beschreibung ?? `Notensystem mit ${toene.length} Noten, jede ist antippbar`}>
        {onTippe &&
          mit.map((t, i) => (
            <rect
              key={i}
              x={x(i) - S * 1.9}
              y={0}
              width={S * 3.8}
              height={g.hoehe}
              fill="transparent"
              className="mu-reihe__flaeche mu-reihe__flaeche--note"
              rx={S * 0.9}
              stroke="var(--line-strong, #b6bfb9)"
              strokeWidth={1.5}
              role="button"
              tabIndex={0}
              aria-label={`${i + 1}. Ton ${tonName({ ...t, vz: 0 })}: ${ZEICHEN_WORT[zeichen[i] ?? 0]}, antippen zum Weiterschalten`}
              onPointerDown={(e) => {
                e.preventDefault();
                onTippe(i);
              }}
              onKeyDown={taste(() => onTippe(i))}
            />
          ))}
      </Notensystem>
    </div>
  );
}
