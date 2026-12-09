/**
 * Eingabe „Note setzen“ für Finger und Stift.
 *
 * Ablauf: Tippen und Halten irgendwo im Notensystem zeigt eine Geisternote auf der nächsten Linie oder dem
 * nächsten Zwischenraum. Beim Finger liegt sie um `versatz` Pixel über dem Berührpunkt, damit der Finger sie
 * nicht verdeckt; beim Stift und bei der Maus liegt sie genau unter der Spitze. Erst das Loslassen setzt die
 * Note. Ein kurzes Antippen ohne Ziehen setzt die Note genau dort, wo der Finger war (ohne Versatz), denn eine
 * Geisternote war dabei nie zu sehen. Danach lässt sich die Note mit „höher“ und „tiefer“ stufenweise
 * verschieben, mit ♯ und ♭ verändern oder erneut ziehen (das Vorzeichen bleibt dabei erhalten).
 *
 * Die Berührfläche reicht unten um `versatz` über das gezeichnete System hinaus, damit auch tiefe Töne mit
 * Versatz erreichbar sind. Ein Stift übernimmt, auch wenn schon ein Finger (oder der Handballen) aufliegt.
 */
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { geometrie, Notensystem, type NotenKopf } from "./Notensystem.tsx";
import { vzSpalten } from "./vorzeichnung.ts";
import { lageText, positionVon, tonAn, tonName, type Schluessel, type Ton, type Vorzeichen } from "./tonhoehe.ts";

export { lageText };

export interface NoteSetzenProps {
  schluessel: Schluessel;
  abstand: number;
  /** Abstand der Geisternote über dem Finger in Pixeln (nur bei Berührung, nicht bei Stift oder Maus). */
  versatz: number;
  minPos: number;
  maxPos: number;
  wert: Ton | null;
  onWert: (t: Ton | null) => void;
  /** Rückmeldung nach dem Prüfen: ersetzt die Darstellung des Werts. */
  rueckmeldung?: NotenKopf[] | null;
  /**
   * Feste Noten, immer sichtbar (auch in der Rückmeldung), nicht änderbar; die gesetzte Note steht in derselben Spalte.
   * Die Spalten der Vorzeichen werden für feste und gesetzte Noten zusammen bei jeder Eingabe neu berechnet.
   */
  feste?: NotenKopf[];
  deaktiviert?: boolean;
  vorzeichenKnoepfe?: boolean;
  /**
   * Notenname über dem System: „nie“ (Standard, für Aufgaben: der Name würde die Lösung verraten),
   * „nachSetzen“ (zum freien Erkunden) oder „immer“ (auch schon beim Ziehen).
   */
  nameZeigen?: "nie" | "nachSetzen" | "immer";
  /** Klang: kurz = beim Ziehen über eine neue Stufe, lang = beim Setzen. */
  onTon?: (t: Ton, art: "kurz" | "lang") => void;
  /** Für die Testseite: letzter Zeigertyp und Druck. */
  onZeiger?: (info: { typ: string; druck: number }) => void;
  breiteInAbstaenden?: number;
}

/** Grenzen, unter denen eine Berührung als Antippen gilt. */
const TIPP_MS = 250;
const TIPP_PX = 10;

interface Zug {
  id: number;
  typ: string;
  t0: number;
  x0: number;
  y0: number;
  pos: number;
  fx: number;
  fy: number;
}

/** Feste Noten vor die eigenen setzen; Vorzeichenspalten (nebeneinanderliegende Vorzeichen) gemeinsam vergeben */
function mitFesten(feste: NotenKopf[] | undefined, eigene: NotenKopf[], schluessel: Schluessel): NotenKopf[] {
  if (!feste?.length) return eigene;
  const alle = [...feste, ...eigene];
  const spalten = vzSpalten(alle.map((k) => k.ton), schluessel);
  return alle.map((k, i) => ({ ...k, vzSpalte: k.vzSpalte ?? spalten[i] }));
}

export function NoteSetzen(p: NoteSetzenProps) {
  const g = geometrie({ abstand: p.abstand, schluessel: p.schluessel, minPos: p.minPos, maxPos: p.maxPos, breiteInAbstaenden: p.breiteInAbstaenden });
  const [zieh, setZieh] = useState<Zug | null>(null);
  const svgBox = useRef<HTMLDivElement>(null);
  const zug = useRef<Zug | null>(null);

  const klemme = (pos: number) => Math.min(p.maxPos, Math.max(p.minPos, pos));
  const vz = p.wert?.vz ?? 0;

  const lese = (e: PointerEvent<HTMLDivElement>, mitVersatz = true) => {
    const r = svgBox.current!.getBoundingClientRect();
    const fx = e.clientX - r.left;
    const fy = e.clientY - r.top;
    const versatz = mitVersatz && e.pointerType === "touch" ? p.versatz : 0;
    return { pos: klemme(g.posVon(fy - versatz)), fx, fy };
  };

  const setze = (z: Zug | null) => {
    zug.current = z;
    setZieh(z);
  };

  const runter = (e: PointerEvent<HTMLDivElement>) => {
    if (p.deaktiviert) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const laufend = zug.current;
    // ein Stift verdrängt einen aufliegenden Finger, sonst zählt nur der erste Zeiger
    if (laufend && !(e.pointerType === "pen" && laufend.typ === "touch")) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ohne Fangen geht es auch, nur das Ziehen über den Rand hinaus endet dann früher */
    }
    const z = { ...lese(e), id: e.pointerId, typ: e.pointerType, t0: e.timeStamp, x0: e.clientX, y0: e.clientY };
    setze(z);
    p.onZeiger?.({ typ: e.pointerType, druck: e.pressure });
    p.onTon?.(tonAn(z.pos, p.schluessel, vz), "kurz");
  };

  const bewegen = (e: PointerEvent<HTMLDivElement>) => {
    const alt = zug.current;
    if (!alt || alt.id !== e.pointerId) return;
    const z = { ...alt, ...lese(e) };
    if (z.pos !== alt.pos) p.onTon?.(tonAn(z.pos, p.schluessel, vz), "kurz");
    setze(z);
  };

  const hoch = (e: PointerEvent<HTMLDivElement>) => {
    const alt = zug.current;
    if (!alt || alt.id !== e.pointerId) return;
    const kurz = e.timeStamp - alt.t0 < TIPP_MS && Math.hypot(e.clientX - alt.x0, e.clientY - alt.y0) < TIPP_PX;
    const { pos } = lese(e, !kurz);
    setze(null);
    const t = tonAn(pos, p.schluessel, vz);
    p.onWert(t);
    p.onTon?.(t, "lang");
  };

  const abbruch = (e: PointerEvent<HTMLDivElement>) => {
    if (zug.current?.id !== e.pointerId) return;
    setze(null);
  };

  const verschiebe = (stufen: number) => {
    const pos = p.wert ? klemme(positionVon(p.wert, p.schluessel) + stufen) : klemme(4);
    const t = tonAn(pos, p.schluessel, vz);
    p.onWert(t);
    p.onTon?.(t, "lang");
  };

  const vorzeichen = (neu: Vorzeichen) => {
    if (!p.wert) return;
    const t = { ...p.wert, vz: neu };
    p.onWert(t);
    p.onTon?.(t, "lang");
  };

  const taste = (e: KeyboardEvent<HTMLDivElement>) => {
    if (p.deaktiviert) return;
    if (e.key === "ArrowUp") verschiebe(1);
    else if (e.key === "ArrowDown") verschiebe(-1);
    else return;
    e.preventDefault();
  };

  const geist = zieh ? tonAn(zieh.pos, p.schluessel, vz) : null;
  const eigene: NotenKopf[] = p.rueckmeldung ?? (geist ? [{ ton: geist, art: "geist" }] : p.wert ? [{ ton: p.wert }] : []);
  const noten = mitFesten(p.feste, eigene, p.schluessel);
  const anzeige = geist ?? p.wert;
  const reserve = Math.max(0, p.versatz);
  const nameZeigen = p.nameZeigen ?? "nie";

  return (
    <div className="noten-setzen">
      {nameZeigen !== "nie" && (
        <div className="noten-live" aria-live="polite">
          {anzeige && (nameZeigen === "immer" || !geist) ? tonName(anzeige) : "\u00a0"}
        </div>
      )}
      <div
        ref={svgBox}
        className={"noten-flaeche" + (p.deaktiviert ? " ist-aus" : "")}
        onPointerDown={runter}
        onPointerMove={bewegen}
        onPointerUp={hoch}
        onPointerCancel={abbruch}
        onLostPointerCapture={abbruch}
        onKeyDown={taste}
        tabIndex={p.deaktiviert ? -1 : 0}
        role="slider"
        aria-label="Notensystem: Note setzen"
        aria-valuemin={p.minPos}
        aria-valuemax={p.maxPos}
        aria-valuenow={p.wert ? positionVon(p.wert, p.schluessel) : undefined}
        aria-valuetext={p.wert ? (nameZeigen === "nie" ? lageText(positionVon(p.wert, p.schluessel)) : tonName(p.wert)) : "noch keine Note"}
        style={{ width: g.breite, height: g.hoehe + (p.deaktiviert ? 0 : reserve) }}
      >
        <Notensystem g={g} schluessel={p.schluessel} noten={noten} markierung={zieh?.pos ?? null}>
          {zieh && zieh.typ === "touch" && p.versatz > 0 && (
            <g pointerEvents="none">
              <line x1={zieh.fx} y1={zieh.fy} x2={g.notenX} y2={g.yVon(zieh.pos)} stroke="var(--noten-geist, #2f6fdf)" strokeWidth={1} strokeDasharray="3 4" opacity={0.5} />
              <circle cx={zieh.fx} cy={zieh.fy} r={g.abstand * 0.9} fill="var(--noten-geist, #2f6fdf)" opacity={0.12} />
            </g>
          )}
        </Notensystem>
      </div>
      {!p.deaktiviert && (
        <div className="noten-knoepfe">
          <button type="button" onClick={() => verschiebe(1)} aria-label="Note eine Stufe höher">
            ▲ höher
          </button>
          <button type="button" onClick={() => verschiebe(-1)} aria-label="Note eine Stufe tiefer">
            ▼ tiefer
          </button>
          {p.vorzeichenKnoepfe && (
            <>
              <button type="button" onClick={() => vorzeichen(vz === 1 ? 0 : 1)} disabled={!p.wert} aria-pressed={vz === 1} aria-label="Erhöhen (Kreuz)">
                <span className="noten-glyph-knopf">{""}</span>
              </button>
              <button type="button" onClick={() => vorzeichen(vz === -1 ? 0 : -1)} disabled={!p.wert} aria-pressed={vz === -1} aria-label="Erniedrigen (b-Vorzeichen)">
                <span className="noten-glyph-knopf">{""}</span>
              </button>
            </>
          )}
          <button type="button" onClick={() => p.onWert(null)} disabled={!p.wert}>
            Löschen
          </button>
        </div>
      )}
    </div>
  );
}
